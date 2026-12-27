#!/usr/bin/env node
/**
 * VoxelMC UI v4.0 — Zero-dependency Deterministic MP4 Video Renderer
 *
 * Uses built-in Node.js http + native WebSocket CDP + local Google Chrome + FFmpeg
 * + VoxelMC's own deterministic procedural WAV audio mixer (`dist-lib/video.js`).
 *
 * Usage:
 *   node scripts/render_video.mjs --preset claude-review --aspect 16:9 --theme dawn --out out/claude.mp4
 *   node scripts/render_video.mjs --storyboard my-story.json --aspect 9:16 --theme parchment --resolution 1080p --out out/short.mp4
 */

import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        args[key] = next;
        i++;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error("Could not find Chrome/Chromium binary. Set CHROME_PATH env var.");
}

function startStaticServer(distDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      const safeRel = path.normalize(urlPath).replace(/^(\.\.(\/|\\|$))+/, "");
      let filePath = path.join(distDir, safeRel === "/" ? "index.html" : safeRel);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, "index.html");
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchJsonWithRetry(url, attempts = 40) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch (e) {
      lastErr = e;
    }
    await sleep(150);
  }
  throw lastErr || new Error(`Failed to fetch ${url}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
    this.ws.addEventListener("message", (evt) => {
      const msg = JSON.parse(typeof evt.data === "string" ? evt.data : evt.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // ignore close errors
    }
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const rootDir = process.cwd();
  const distDir = path.join(rootDir, "dist");
  const videoLibPath = path.join(rootDir, "dist-lib", "video.js");

  if (!fs.existsSync(path.join(distDir, "index.html"))) {
    console.log("dist/ not found, running pnpm build...");
    execSync("pnpm build", { stdio: "inherit", cwd: rootDir });
  }
  if (!fs.existsSync(videoLibPath)) {
    console.log("dist-lib/video.js not found, running pnpm build:lib...");
    execSync("pnpm build:lib", { stdio: "inherit", cwd: rootDir });
  }

  const videoMod = await import(pathToFileURL(videoLibPath).href);
  const presetKey = args.preset || "claude-review";
  let storyboard;
  if (args.storyboard) {
    storyboard = JSON.parse(fs.readFileSync(path.resolve(args.storyboard), "utf8"));
  } else {
    storyboard = videoMod.VOXEL_VIDEO_PRESETS[presetKey];
    if (!storyboard) {
      throw new Error(`Unknown preset "${presetKey}". Available: ${Object.keys(videoMod.VOXEL_VIDEO_PRESETS).join(", ")}`);
    }
  }

  const aspectRatio = args.aspect || storyboard.aspectRatio || "16:9";
  const theme = args.theme || storyboard.theme || "dawn";
  const fps = Number(args.fps || storyboard.fps || 30);
  const resolution = (args.resolution || "1080p").toLowerCase();
  const scaleFactor = resolution === "4k" ? 2 : 1;
  const showSafeZone = args.safezone === "1" || args.safezone === true;
  const showPresenter =
    args.presenter === "1" || args.presenter === true
      ? true
      : args.presenter === "0"
        ? false
        : Boolean(storyboard.presenter?.enabled);
  const showSubtitles =
    args.subtitles === "1" || args.subtitles === true
      ? true
      : args.subtitles === "0"
        ? false
        : Boolean(storyboard.showSubtitles);
  const useJpeg = args.jpeg === true || args.jpeg === "1";

  const width = aspectRatio === "9:16" ? 1080 : aspectRatio === "4:3" ? 1440 : aspectRatio === "1:1" ? 1080 : 1920;
  const height = aspectRatio === "9:16" ? 1920 : 1080;
  const totalFrames = storyboard.scenes.reduce((s, sc) => s + Math.max(1, sc.durationFrames), 0);
  const durationSec = totalFrames / fps;

  const outPath = path.resolve(args.out || path.join(rootDir, "out", `${storyboard.id}-${aspectRatio.replace(":", "x")}.mp4`));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  // Synthesize deterministic stereo beat-synced BGM + Voxel SFX WAV track
  const effectiveStoryboard = { ...storyboard, aspectRatio, theme, fps };
  const cues = videoMod.extractStoryboardAudioCues(effectiveStoryboard);
  const bgmStyle = args.bgm || videoMod.resolveStoryboardBgmStyle(effectiveStoryboard);
  const bgmVolume = args["bgm-vol"] !== undefined ? Number(args["bgm-vol"]) : (effectiveStoryboard.audio?.bgmVolume ?? 0.62);
  const wavBytes = videoMod.mixStoryboardSoundtrackToWav(effectiveStoryboard, {
    durationSec,
    bgmStyle,
    bgmVolume,
    uiVolume: 0.6,
    sfxVolume: 0.86,
  });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "voxel-mc-render-"));
  const wavPath = path.join(tmpDir, "audio.wav");
  fs.writeFileSync(wavPath, wavBytes);

  const { server, port } = await startStaticServer(distDir);
  const chromeBin = findChrome();
  const chromeProfile = path.join(tmpDir, "chrome-profile");
  const chromeArgs = [
    "--headless=new",
    "--disable-gpu-sandbox",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--disable-extensions",
    "--hide-scrollbars",
    "--mute-audio",
    `--user-data-dir=${chromeProfile}`,
    "--remote-debugging-port=0",
    "about:blank",
  ];

  let chromeProc;
  let cdp;
  let ffmpegProc;

  try {
    chromeProc = spawn(chromeBin, chromeArgs, { stdio: ["ignore", "pipe", "pipe"] });
    const devToolsPort = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Timed out waiting for Chrome DevTools port")), 12000);
      let stderrBuf = "";
      chromeProc.stderr.on("data", (chunk) => {
        stderrBuf += chunk.toString();
        const match = stderrBuf.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
        if (match) {
          clearTimeout(timeout);
          resolve(Number(match[1]));
        }
      });
      chromeProc.once("exit", (code) => {
        clearTimeout(timeout);
        reject(new Error(`Chrome exited early with code ${code}: ${stderrBuf}`));
      });
    });

    const targets = await fetchJsonWithRetry(`http://127.0.0.1:${devToolsPort}/json/list`);
    const pageTarget = targets.find((t) => t.type === "page") || targets[0];
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error("No debuggable Chrome page target found.");
    }

    cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: scaleFactor,
      mobile: aspectRatio === "9:16",
    });

    const targetUrl = args.url || `http://127.0.0.1:${port}/?video-render=1&preset=${encodeURIComponent(presetKey)}&aspect=${encodeURIComponent(aspectRatio)}&theme=${encodeURIComponent(theme)}&fps=${fps}&safezone=${showSafeZone ? "1" : "0"}&presenter=${showPresenter ? "1" : "0"}&subtitles=${showSubtitles ? "1" : "0"}`;
    await cdp.send("Page.navigate", { url: targetUrl });

    // Wait for harness mount
    let ready = false;
    for (let i = 0; i < 80; i++) {
      const evalRes = await cdp.send("Runtime.evaluate", {
        expression: "Boolean(window.__VOXEL_VIDEO_HARNESS__)",
        returnByValue: true,
      });
      if (evalRes.result?.value === true) {
        ready = true;
        break;
      }
      await sleep(100);
    }
    if (!ready) {
      throw new Error("VideoRenderHarness did not mount in time.");
    }

    // If custom storyboard JSON was supplied, push payload into harness
    if (args.storyboard) {
      await cdp.send("Runtime.evaluate", {
        expression: `window.__VOXEL_VIDEO_HARNESS__.setPayload(${JSON.stringify({
          storyboard: effectiveStoryboard,
          aspectRatio,
          theme,
          fps,
          showSafeZone,
          showPresenter,
          showSubtitles,
        })});`,
      });
      await sleep(120);
    }

    // Allow fonts & icons to settle
    await cdp.send("Runtime.evaluate", {
      expression: "document.fonts ? document.fonts.ready.then(() => true) : true",
      awaitPromise: true,
    });
    await sleep(180);

    // Spawn FFmpeg accepting lossless PNG (default) or JPEG image2pipe + WAV audio track
    const codec = String(args.codec || "h265").toLowerCase();
    const videoCodecArgs =
      codec === "h265" || codec === "hevc"
        ? ["-c:v", "libx265", "-preset", "medium", "-crf", useJpeg ? "22" : "20", "-tag:v", "hvc1"]
        : ["-c:v", "libx264", "-preset", "medium", "-crf", useJpeg ? "18" : "16"];

    const ffmpegArgs = [
      "-y",
      "-f", "image2pipe",
      "-vcodec", useJpeg ? "mjpeg" : "png",
      "-framerate", String(fps),
      "-i", "pipe:0",
      "-i", wavPath,
      ...videoCodecArgs,
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", "192k",
      "-shortest",
      "-movflags", "+faststart",
      outPath,
    ];
    ffmpegProc = spawn("ffmpeg", ffmpegArgs, { stdio: ["pipe", "ignore", "pipe"] });
    let ffmpegErr = "";
    ffmpegProc.stderr.on("data", (d) => {
      ffmpegErr += d.toString();
    });

    const writeFrame = (buf) =>
      new Promise((resolve, reject) => {
        if (!ffmpegProc.stdin.write(buf, (err) => (err ? reject(err) : undefined))) {
          ffmpegProc.stdin.once("drain", resolve);
        } else {
          resolve();
        }
      });

    const stepMax = args["max-frames"] ? Math.min(totalFrames, Number(args["max-frames"])) : totalFrames;
    console.log(`Rendering ${storyboard.id} (${width * scaleFactor}x${height * scaleFactor} @ ${fps}fps, ${stepMax} frames, theme=${theme}, cues=${cues.length})...`);

    for (let f = 0; f < stepMax; f++) {
      await cdp.send("Runtime.evaluate", {
        expression: `new Promise((r) => { window.__VOXEL_VIDEO_HARNESS__.setFrame(${f}); requestAnimationFrame(() => requestAnimationFrame(() => r(true))); })`,
        awaitPromise: true,
      });
      const shot = await cdp.send("Page.captureScreenshot", {
        format: useJpeg ? "jpeg" : "png",
        ...(useJpeg ? { quality: 94 } : {}),
        fromSurface: true,
      });
      await writeFrame(Buffer.from(shot.data, "base64"));
      if (f % 30 === 0 || f === stepMax - 1) {
        process.stdout.write(`\r  Frame ${f + 1}/${stepMax} (${Math.round(((f + 1) / stepMax) * 100)}%)`);
      }
    }
    process.stdout.write("\n");

    ffmpegProc.stdin.end();
    await new Promise((resolve, reject) => {
      ffmpegProc.once("exit", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`FFmpeg exited with code ${code}: ${ffmpegErr.slice(-800)}`));
      });
    });

    console.log(
      JSON.stringify(
        {
          ok: true,
          output: outPath,
          id: storyboard.id,
          aspectRatio,
          theme,
          width: width * scaleFactor,
          height: height * scaleFactor,
          fps,
          frames: stepMax,
          durationSec: Number((stepMax / fps).toFixed(2)),
          audioCues: cues.length,
        },
        null,
        2
      )
    );
  } finally {
    cdp?.close();
    if (chromeProc && !chromeProc.killed) chromeProc.kill("SIGKILL");
    server.close();
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup errors
    }
  }
}

main().catch((err) => {
  console.error("Render failed:", err);
  process.exit(1);
});
