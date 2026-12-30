#!/usr/bin/env node
/**
 * VoxelMC UI v4.2 — Universal Zero-Dependency Dual-Engine MP4 Video Renderer
 *
 * Supports two 100% MIT-clean deterministic rendering engines:
 *   1. `ffmpeg`    — Headless Chrome CDP compositor -> lossless pipe -> FFmpeg H.265 / H.264 + AAC
 *   2. `webcodecs` — Zero-FFmpeg fallback! Headless Chrome CDP compositor -> Chrome native WebCodecs
 *                    (`VideoEncoder` H.264 + `AudioEncoder` AAC/Opus) -> VoxelMC pure-TS `muxToIsoMp4`!
 *   3. `auto`      — Automatically uses `ffmpeg` when installed, or seamlessly falls back to `webcodecs`
 *                    so open-source users without FFmpeg/Remotion/Playwright/Python still export MP4s!
 *
 * Also supports non-destructive `--patch`, `--range start:end`, `--silent`, and `--confirm <takeHash>`.
 */

import { spawn, spawnSync, execSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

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

export function hasLocalFfmpeg() {
  try {
    const res = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return res.status === 0;
  } catch {
    return false;
  }
}

export function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error("Could not find Chrome/Chromium/Edge binary. Set CHROME_PATH env var.");
}

function isSubpathOf(parentDir, targetPath) {
  const rel = path.relative(path.resolve(parentDir), path.resolve(targetPath));
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

function startStaticServer(distDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      let urlPath = "/";
      try {
        urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      } catch {
        res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Malformed URL");
        return;
      }
      const relClean = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      let filePath = path.resolve(distDir, relClean);
      if (
        !isSubpathOf(distDir, filePath) ||
        !fs.existsSync(filePath) ||
        fs.statSync(filePath).isDirectory()
      ) {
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

/** Slices a 44-byte header 16-bit Stereo PCM WAV buffer strictly to [startFrame..endFrame] inclusive. */
function sliceStereoWavToFrameRange(wavBytes, startFrame, endFrame, fps) {
  const dv = new DataView(wavBytes.buffer, wavBytes.byteOffset, wavBytes.byteLength);
  const channels = dv.getUint16(22, true);
  const sampleRate = dv.getUint32(24, true);
  const bytesPerSampleFrame = channels * 2;
  const totalSampleFrames = Math.floor((wavBytes.byteLength - 44) / bytesPerSampleFrame);

  const s0 = Math.max(0, Math.min(totalSampleFrames, Math.round((startFrame / fps) * sampleRate)));
  const s1 = Math.max(s0 + 1, Math.min(totalSampleFrames, Math.round(((endFrame + 1) / fps) * sampleRate)));
  const slicedFrames = s1 - s0;
  const dataBytes = slicedFrames * bytesPerSampleFrame;

  const out = new Uint8Array(44 + dataBytes);
  out.set(wavBytes.subarray(0, 44), 0);
  const outDv = new DataView(out.buffer);
  outDv.setUint32(4, 36 + dataBytes, true);
  outDv.setUint32(40, dataBytes, true);
  out.set(
    wavBytes.subarray(44 + s0 * bytesPerSampleFrame, 44 + s1 * bytesPerSampleFrame),
    44
  );
  return out;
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

export async function renderVoxelVideo(options, onProgress) {
  const rootDir = options.rootDir || process.cwd();
  const distDir = path.join(rootDir, "dist");
  const videoLibPath = path.join(rootDir, "dist-lib", "video.js");

  if (!fs.existsSync(path.join(distDir, "index.html"))) {
    onProgress?.({ progress: 2, status: "正在构建工作台前端产物 (pnpm build)..." });
    execSync("pnpm build", { stdio: "inherit", cwd: rootDir });
  }
  if (!fs.existsSync(videoLibPath)) {
    onProgress?.({ progress: 4, status: "正在构建导演内核库 (pnpm build:lib)..." });
    execSync("pnpm build:lib", { stdio: "inherit", cwd: rootDir });
  }

  const videoMod = await import(pathToFileURL(videoLibPath).href);
  let baseStoryboard = options.storyboardObject;
  let patch = options.patchObject ?? null;

  if (!baseStoryboard) {
    if (options.storyboardPath) {
      const loaded = JSON.parse(fs.readFileSync(path.resolve(options.storyboardPath), "utf8"));
      // Support both plain VoxelVideoStoryboard JSON and exported `.director.json` bundles
      if (loaded.storyboard && loaded.patch) {
        baseStoryboard = loaded.storyboard;
        patch = patch ?? loaded.patch;
      } else {
        baseStoryboard = loaded;
      }
    } else {
      const presetKey = options.preset || "claude-review";
      baseStoryboard = videoMod.VOXEL_VIDEO_PRESETS[presetKey];
      if (!baseStoryboard) {
        throw new Error(
          `Unknown preset "${presetKey}". Available: ${Object.keys(videoMod.VOXEL_VIDEO_PRESETS).join(", ")}`
        );
      }
    }
  }

  if (!patch && options.patchPath) {
    patch = JSON.parse(fs.readFileSync(path.resolve(options.patchPath), "utf8"));
  }
  if (!patch && baseStoryboard.id === "director-showcase" && videoMod.DEFAULT_DIRECTOR_SHOWCASE_PATCH) {
    patch = videoMod.DEFAULT_DIRECTOR_SHOWCASE_PATCH;
  }

  // Automatically frame-lock baseline scene durations to `public/voiceovers/manifest.json` when available
  const manifestPath = path.join(rootDir, "public", "voiceovers", "manifest.json");
  let manifestEntry = null;
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      manifestEntry = manifest?.presets?.[baseStoryboard.id] ?? null;
      if (manifestEntry && Array.isArray(manifestEntry.scenes)) {
        const durMap = new Map(
          manifestEntry.scenes.map((s) => [s.id, Number(s.durationFrames)])
        );
        baseStoryboard = {
          ...baseStoryboard,
          scenes: baseStoryboard.scenes.map((sc) => {
            const locked = durMap.get(sc.id);
            return Number.isFinite(locked) && locked > 0
              ? { ...sc, durationFrames: Math.round(locked) }
              : sc;
          }),
        };
      }
    } catch {
      // ignore malformed manifest
    }
  }

  // Verify content-addressed TakeHash when `--confirm <takeHash>` is supplied
  const computedHash = videoMod.computeTakeHash(baseStoryboard, patch);
  if (options.confirmHash && options.confirmHash !== computedHash) {
    throw new Error(
      `版本指纹不匹配：当前内容指纹为 ${computedHash}，而请求确认指纹为 ${options.confirmHash}。请先刷新审阅最新版本后再导出。`
    );
  }

  const patchedStoryboard = patch
    ? videoMod.applyDirectorPatch(baseStoryboard, patch)
    : baseStoryboard;

  const aspectRatio = options.aspect || patchedStoryboard.aspectRatio || "16:9";
  const theme = options.theme || patchedStoryboard.theme || "dawn";
  const fps = Number(options.fps || patchedStoryboard.fps || 30);
  const resolution = String(options.resolution || "1080p").toLowerCase();
  const scaleFactor =
    resolution === "4k" ? 2 : resolution === "1440p" ? 4 / 3 : resolution === "720p" ? 2 / 3 : 1;

  const showSafeZone = options.safezone === "1" || options.safezone === true;
  const showPresenter =
    options.presenter === "1" || options.presenter === true
      ? true
      : options.presenter === "0" || options.presenter === false
        ? false
        : Boolean(patchedStoryboard.presenter?.enabled);
  const showSubtitles =
    options.subtitles === "1" || options.subtitles === true
      ? true
      : options.subtitles === "0" || options.subtitles === false
        ? false
        : Boolean(patchedStoryboard.showSubtitles);
  const silent = Boolean(options.silent);
  const useJpeg = options.jpeg === true || options.jpeg === "1";

  const logicalW =
    aspectRatio === "9:16" ? 1080 : aspectRatio === "4:3" ? 1440 : aspectRatio === "1:1" ? 1080 : 1920;
  const logicalH = aspectRatio === "9:16" ? 1920 : 1080;
  const outWidth = Math.round((logicalW * scaleFactor) / 2) * 2;
  const outHeight = Math.round((logicalH * scaleFactor) / 2) * 2;

  const totalFrames = patchedStoryboard.scenes.reduce(
    (s, sc) => s + Math.max(1, sc.durationFrames),
    0
  );

  let startFrame = options.startFrame ?? 0;
  let endFrame = options.endFrame ?? totalFrames - 1;
  if (typeof options.range === "string" && options.range.includes(":")) {
    const [rs, re] = options.range.split(":").map((n) => Number(n));
    if (Number.isFinite(rs)) startFrame = rs;
    if (Number.isFinite(re)) endFrame = re;
  }
  if (options.maxFrames) {
    endFrame = Math.min(endFrame, startFrame + Number(options.maxFrames) - 1);
  }
  startFrame = Math.max(0, Math.min(totalFrames - 1, Math.floor(startFrame)));
  endFrame = Math.max(startFrame, Math.min(totalFrames - 1, Math.floor(endFrame)));
  const renderFrameCount = endFrame - startFrame + 1;

  const requestedEngine = String(options.engine || "auto").toLowerCase();
  const ffmpegAvailable = hasLocalFfmpeg();
  const activeEngine =
    requestedEngine === "webcodecs"
      ? "webcodecs"
      : requestedEngine === "ffmpeg"
        ? (() => {
            if (!ffmpegAvailable) {
              throw new Error("未在 PATH 中检测到 ffmpeg，请改用 --engine auto 或 --engine webcodecs");
            }
            return "ffmpeg";
          })()
        : ffmpegAvailable
          ? "ffmpeg"
          : "webcodecs";

  const outPath = path.resolve(
    options.out ||
      path.join(
        rootDir,
        "out",
        `${patchedStoryboard.id}-${aspectRatio.replace(":", "x")}-${computedHash.slice(0, 6)}.mp4`
      )
  );
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const effectiveForAudio = { ...patchedStoryboard, aspectRatio, theme, fps };
  const cues = videoMod.extractStoryboardAudioCues(baseStoryboard, patch);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "voxel-mc-render-"));
  const wavPath = path.join(tmpDir, "audio.wav");
  let slicedWavBytes = null;

  if (!silent) {
    let fullWav = null;
    if (options.customWavPath && fs.existsSync(options.customWavPath)) {
      fullWav = new Uint8Array(fs.readFileSync(options.customWavPath));
    } else {
      // Load real IndexTTS2 mastered voiceover segments from public/voiceovers/<id>/<sceneId>.wav when present
      const voiceSegments = [];
      if (manifestEntry && Array.isArray(manifestEntry.scenes) && typeof videoMod.decodeWavToMono44100 === "function") {
        let cursorFrames = 0;
        for (const sc of patchedStoryboard.scenes) {
          const mScene = manifestEntry.scenes.find((ms) => ms.id === sc.id);
          if (mScene?.wavPath) {
            const absVoiceWav = path.join(rootDir, "public", mScene.wavPath);
            if (fs.existsSync(absVoiceWav)) {
              const vBytes = new Uint8Array(fs.readFileSync(absVoiceWav));
              voiceSegments.push({
                startSec: cursorFrames / fps + (mScene.startOffsetSec ?? 0.16),
                samples: videoMod.decodeWavToMono44100(vBytes),
                gain: 1.0,
              });
            }
          }
          cursorFrames += Math.max(1, sc.durationFrames);
        }
      }

      const hasRealVoice = voiceSegments.length > 0;
      const bgmStyle = options.bgm || videoMod.resolveStoryboardBgmStyle(effectiveForAudio);
      const bgmVolume =
        options.bgmVolume !== undefined
          ? Number(options.bgmVolume)
          : (effectiveForAudio.audio?.bgmVolume ?? (hasRealVoice ? 0.26 : 0.62));
      fullWav = videoMod.mixStoryboardSoundtrackToWav(baseStoryboard, {
        patch,
        durationSec: totalFrames / fps,
        bgmStyle,
        bgmVolume,
        uiVolume: hasRealVoice ? 0.42 : 0.6,
        sfxVolume: hasRealVoice ? 0.58 : 0.86,
        voiceSegments,
        voiceDuckDepth: 0.42,
      });
    }
    slicedWavBytes =
      startFrame === 0 && endFrame === totalFrames - 1
        ? fullWav
        : sliceStereoWavToFrameRange(fullWav, startFrame, endFrame, fps);
    fs.writeFileSync(wavPath, slicedWavBytes);
  }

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
      const timeout = setTimeout(
        () => reject(new Error("Timed out waiting for Chrome DevTools port")),
        12000
      );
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
      width: logicalW,
      height: logicalH,
      deviceScaleFactor: scaleFactor,
      mobile: aspectRatio === "9:16",
    });

    const targetUrl =
      options.url ||
      `http://127.0.0.1:${port}/?video-render=1&aspect=${encodeURIComponent(aspectRatio)}&theme=${encodeURIComponent(theme)}&fps=${fps}&safezone=${showSafeZone ? "1" : "0"}&presenter=${showPresenter ? "1" : "0"}&subtitles=${showSubtitles ? "1" : "0"}`;
    await cdp.send("Page.navigate", { url: targetUrl });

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

    // Push exact base storyboard + non-destructive DirectorPatch into harness
    await cdp.send("Runtime.evaluate", {
      expression: `window.__VOXEL_VIDEO_HARNESS__.setPayload(${JSON.stringify({
        storyboard: baseStoryboard,
        patch,
        aspectRatio,
        theme,
        fps,
        showSafeZone,
        showPresenter,
        showSubtitles,
      })});`,
    });
    await sleep(120);

    await cdp.send("Runtime.evaluate", {
      expression: "document.fonts ? document.fonts.ready.then(() => true) : true",
      awaitPromise: true,
    });
    await sleep(160);

    if (activeEngine === "webcodecs") {
      // Zero-FFmpeg Universal Engine: encode inside Chrome WebCodecs + pure-TS MIT muxToIsoMp4!
      const wavBase64 = slicedWavBytes ? Buffer.from(slicedWavBytes).toString("base64") : undefined;
      const initEval = await cdp.send("Runtime.evaluate", {
        expression: `window.__VOXEL_VIDEO_HARNESS__.initWebCodecsMp4(${JSON.stringify({
          width: outWidth,
          height: outHeight,
          fps,
          wavBase64,
        })})`,
        awaitPromise: true,
        returnByValue: true,
      });
      if (initEval.exceptionDetails) {
        throw new Error(
          `WebCodecs 初始化失败: ${initEval.exceptionDetails.exception?.description || initEval.exceptionDetails.text}`
        );
      }

      for (let idx = 0; idx < renderFrameCount; idx++) {
        const f = startFrame + idx;
        await cdp.send("Runtime.evaluate", {
          expression: `new Promise((r) => { window.__VOXEL_VIDEO_HARNESS__.setFrame(${f}); requestAnimationFrame(() => requestAnimationFrame(() => r(true))); })`,
          awaitPromise: true,
        });
        const shot = await cdp.send("Page.captureScreenshot", {
          format: "png",
          fromSurface: true,
        });
        const pushEval = await cdp.send("Runtime.evaluate", {
          expression: `window.__VOXEL_VIDEO_HARNESS__.pushPngFrameToWebCodecs(${JSON.stringify(shot.data)}, ${idx}, ${idx % Math.max(1, fps * 2) === 0})`,
          awaitPromise: true,
        });
        if (pushEval.exceptionDetails) {
          throw new Error(
            `WebCodecs 编码帧 ${f} 失败: ${pushEval.exceptionDetails.exception?.description || pushEval.exceptionDetails.text}`
          );
        }
        const pct = Math.min(98, Math.round(((idx + 1) / renderFrameCount) * 98));
        onProgress?.({
          progress: pct,
          frame: f,
          status: `正在渲染 (WebCodecs MIT 引擎) ${idx + 1}/${renderFrameCount} 帧 (${pct}%)`,
        });
      }

      onProgress?.({ progress: 99, status: "正在执行纯 TS ISO-BMFF (MP4) 快速封装..." });
      const finEval = await cdp.send("Runtime.evaluate", {
        expression: "window.__VOXEL_VIDEO_HARNESS__.finalizeWebCodecsMp4Base64()",
        awaitPromise: true,
        returnByValue: true,
      });
      if (finEval.exceptionDetails || typeof finEval.result?.value !== "string") {
        throw new Error(
          `MP4 封装失败: ${finEval.exceptionDetails?.exception?.description || "未返回有效数据"}`
        );
      }
      fs.writeFileSync(outPath, Buffer.from(finEval.result.value, "base64"));
    } else {
      // Broadcast FFmpeg Mastering Engine (H.265 / H.264)
      const codec = String(options.codec || "h265").toLowerCase();
      const videoCodecArgs =
        codec === "h265" || codec === "hevc"
          ? ["-c:v", "libx265", "-preset", "medium", "-crf", useJpeg ? "22" : "20", "-tag:v", "hvc1"]
          : ["-c:v", "libx264", "-preset", "medium", "-crf", useJpeg ? "18" : "16"];

      const ffmpegArgs = [
        "-y",
        "-f",
        "image2pipe",
        "-vcodec",
        useJpeg ? "mjpeg" : "png",
        "-framerate",
        String(fps),
        "-i",
        "pipe:0",
        ...(silent ? [] : ["-i", wavPath]),
        ...videoCodecArgs,
        "-pix_fmt",
        "yuv420p",
        ...(silent ? ["-an"] : ["-c:a", "aac", "-b:a", "192k", "-shortest"]),
        "-movflags",
        "+faststart",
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

      for (let idx = 0; idx < renderFrameCount; idx++) {
        const f = startFrame + idx;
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
        const pct = Math.min(98, Math.round(((idx + 1) / renderFrameCount) * 98));
        onProgress?.({
          progress: pct,
          frame: f,
          status: `正在渲染 (FFmpeg 母带引擎) ${idx + 1}/${renderFrameCount} 帧 (${pct}%)`,
        });
      }

      ffmpegProc.stdin.end();
      await new Promise((resolve, reject) => {
        ffmpegProc.once("exit", (code) => {
          if (code === 0) resolve();
          else reject(new Error(`FFmpeg exited with code ${code}: ${ffmpegErr.slice(-800)}`));
        });
      });
    }

    return {
      ok: true,
      engine: activeEngine,
      takeHash: computedHash,
      output: outPath,
      id: patchedStoryboard.id,
      aspectRatio,
      theme,
      width: outWidth,
      height: outHeight,
      fps,
      startFrame,
      endFrame,
      frames: renderFrameCount,
      durationSec: Number((renderFrameCount / fps).toFixed(2)),
      audioCues: silent ? 0 : cues.length,
    };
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

async function cliMain() {
  const args = parseArgs(process.argv.slice(2));
  const result = await renderVoxelVideo(
    {
      preset: args.preset,
      storyboardPath: args.storyboard,
      patchPath: args.patch,
      confirmHash: args.confirm,
      aspect: args.aspect,
      theme: args.theme,
      fps: args.fps,
      resolution: args.resolution,
      range: args.range,
      maxFrames: args["max-frames"],
      engine: args.engine,
      codec: args.codec,
      silent: args.silent === true || args.silent === "1",
      safezone: args.safezone,
      presenter: args.presenter,
      subtitles: args.subtitles,
      bgm: args.bgm,
      bgmVolume: args["bgm-vol"],
      jpeg: args.jpeg,
      out: args.out,
      url: args.url,
    },
    ({ progress, status }) => {
      if (progress % 10 === 0 || progress >= 98) {
        process.stdout.write(`\r  ${status}   `);
      }
    }
  );
  process.stdout.write("\n");
  console.log(JSON.stringify(result, null, 2));
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isDirectRun) {
  cliMain().catch((err) => {
    console.error("Render failed:", err);
    process.exit(1);
  });
}
