#!/usr/bin/env node
/**
 * VoxelMC UI v4.2 — Zero-Dependency Local Director Workstation Server (`pnpm studio`)
 *
 * Pure Node.js built-in HTTP server powering:
 *   1. Non-destructive `.director-workspace/` persistence (`patch.json`, `takes`, `pins`)
 *   2. Content-addressed `takeHash` verification before export
 *   3. Live NDJSON streaming MP4 export directly from the browser UI (auto-selecting
 *      FFmpeg H.265/H.264 when installed, or Zero-FFmpeg Chrome WebCodecs + pure-TS MIT MP4 muxer!)
 */

import { execFileSync, execSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { hasLocalFfmpeg, renderVoxelVideo } from "./render_video.mjs";

function loadDotEnv() {
  for (const name of [".env.local", ".env"]) {
    const fp = path.join(process.cwd(), name);
    if (!fs.existsSync(fp)) continue;
    for (const line of fs.readFileSync(fp, "utf8").split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const eq = t.indexOf("=");
      if (eq <= 0) continue;
      const k = t.slice(0, eq).trim();
      let v = t.slice(eq + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (!(k in process.env)) process.env[k] = v;
    }
  }
}
loadDotEnv();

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
  ".mp4": "video/mp4",
  ".wav": "audio/wav",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

const rootDir = process.cwd();
const distDir = path.join(rootDir, "dist");
const publicDir = path.join(rootDir, "public");
const outDir = path.join(rootDir, "out");
const workspaceDir = path.join(rootDir, ".director-workspace");

function isSubpathOf(parentDir, targetPath) {
  const rel = path.relative(path.resolve(parentDir), path.resolve(targetPath));
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

function isLocalhostOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  return /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin);
}

function streamFileWithRange(req, res, filePath, contentType, extraHeaders = {}) {
  const stat = fs.statSync(filePath);
  const size = stat.size;
  const range = req.headers.range;

  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match) {
      const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2] || 0));
      const end = match[2] && match[1] ? Math.min(size - 1, Number(match[2])) : size - 1;
      if (start <= end && start < size) {
        res.writeHead(206, {
          "Content-Type": contentType,
          "Accept-Ranges": "bytes",
          "Content-Range": `bytes ${start}-${end}/${size}`,
          "Content-Length": end - start + 1,
          ...extraHeaders,
        });
        if (req.method === "HEAD") return res.end();
        const stream = fs.createReadStream(filePath, { start, end });
        res.once("close", () => stream.destroy());
        stream.pipe(res);
        return;
      }
    }
    res.writeHead(416, { "Content-Range": `bytes */${size}` });
    return res.end();
  }

  res.writeHead(200, {
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "Content-Length": size,
    ...extraHeaders,
  });
  if (req.method === "HEAD") return res.end();
  const stream = fs.createReadStream(filePath);
  res.once("close", () => stream.destroy());
  stream.pipe(res);
}

if (!fs.existsSync(path.join(distDir, "index.html"))) {
  console.log("[VoxelMC Studio] Building workbench UI (pnpm build)...");
  execSync("pnpm build", { stdio: "inherit", cwd: rootDir });
}
if (!fs.existsSync(path.join(rootDir, "dist-lib", "video.js"))) {
  console.log("[VoxelMC Studio] Building director kernel library (pnpm build:lib)...");
  execSync("pnpm build:lib", { stdio: "inherit", cwd: rootDir });
}

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(workspaceDir, { recursive: true });

async function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) throw new Error("Request payload too large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

function atomicWriteJson(filePath, data) {
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
  fs.renameSync(tmp, filePath);
}

let activeExporting = false;
const requestedPort = Number(process.env.PORT || 4399);

const server = http.createServer(async (req, res) => {
  const host = req.headers.host || "";
  if (!/^127\.0\.0\.1(:\d+)?$|^localhost(:\d+)?$/i.test(host) || !isLocalhostOrigin(req)) {
    res.writeHead(403, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Localhost access only" }));
    return;
  }

  if (req.method === "POST") {
    const ct = String(req.headers["content-type"] || "");
    if (!ct.toLowerCase().includes("application/json")) {
      res.writeHead(415, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "Content-Type application/json required" }));
      return;
    }
  }

  let urlPath = "/";
  try {
    urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Malformed URL");
    return;
  }

  if (req.method === "GET" && urlPath === "/api/director/status") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(
      JSON.stringify({
        online: true,
        hasFfmpeg: hasLocalFfmpeg(),
        workspaceDir: ".director-workspace",
      })
    );
    return;
  }

  if (req.method === "POST" && urlPath === "/api/director/save") {
    try {
      const body = await readJsonBody(req);
      const safeId = String(body.presetId || "custom").replace(/[^a-zA-Z0-9_-]/g, "_");
      if (body.state) {
        atomicWriteJson(path.join(workspaceDir, `${safeId}.workspace.json`), body.state);
        if (body.state.patch) {
          atomicWriteJson(path.join(workspaceDir, `${safeId}.patch.json`), body.state.patch);
        }
      }
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true }));
    } catch (err) {
      res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
    }
    return;
  }

  // Live Browser One-Click IndexTTS2 Synthesis & Frame-Exact Sync for Any Custom User Project!
  if (req.method === "POST" && urlPath === "/api/director/tts") {
    try {
      const body = await readJsonBody(req);
      const sb = body.storyboard;
      const patch = body.patch || null;
      const safeProjectId = String(body.projectId || sb?.id || "custom").replace(/[^a-zA-Z0-9_-]/g, "_");
      if (!sb || !Array.isArray(sb.scenes)) {
        throw new Error("缺少有效的 storyboard.scenes");
      }
      const rawEndpoint = (process.env.INDEXTTS2_URL || "").trim().replace(/\/+$/, "");
      if (!rawEndpoint) {
        throw new Error("未配置 INDEXTTS2_URL，请先在 .env.local 中填写你的 IndexTTS2 服务地址");
      }

      // Resolve 301/302/307/308 redirect once
      let baseUrl = rawEndpoint;
      try {
        const probe = await fetch(rawEndpoint, { method: "GET", redirect: "manual" });
        const loc = probe.headers.get("location");
        if (loc && [301, 302, 307, 308].includes(probe.status)) {
          baseUrl = new URL(loc, rawEndpoint).toString().replace(/\/+$/, "");
        }
      } catch {
        // use rawEndpoint directly
      }

      const videoMod = await import(pathToFileURL(path.join(rootDir, "dist-lib", "video.js")).href);
      const projVoiceDir = path.join(workspaceDir, "audio", safeProjectId);
      fs.mkdirSync(projVoiceDir, { recursive: true });

      const fps = sb.fps || 30;
      const atempo = 1.12;
      const startOffsetSec = 0.16;
      const syncedScenes = [];
      const voiceSegments = [];
      let frameCursor = 0;

      for (let i = 0; i < sb.scenes.length; i++) {
        const scene = sb.scenes[i];
        const isLast = i === sb.scenes.length - 1;
        const text = typeof scene.voiceover === "string" ? scene.voiceover.trim() : "";
        if (!text) {
          const dur = Math.max(12, scene.durationFrames || 90);
          syncedScenes.push({ id: scene.id, durationFrames: dur });
          frameCursor += dur;
          continue;
        }

        const safeSceneId = String(scene.id || `s${i}`).replace(/[^a-zA-Z0-9_-]/g, "_");
        const textHash = crypto.createHash("sha256").update(`${text}@${atempo}`).digest("hex").slice(0, 16);
        const clipWavPath = path.join(projVoiceDir, `${safeSceneId}-${textHash}.wav`);

        if (!fs.existsSync(clipWavPath)) {
          const ttsRes = await fetch(`${baseUrl}/api/v1/tts/stream-tts`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, verbose: false, buffer_size: 25 }),
          });
          if (!ttsRes.ok) {
            throw new Error(`IndexTTS2 HTTP ${ttsRes.status}`);
          }
          const rawBytes = new Uint8Array(await ttsRes.arrayBuffer());
          if (hasLocalFfmpeg()) {
            const tmpRaw = path.join(os.tmpdir(), `vc-tts-${process.pid}-${Date.now()}.wav`);
            fs.writeFileSync(tmpRaw, rawBytes);
            try {
              execFileSync(
                "ffmpeg",
                [
                  "-y", "-hide_banner", "-loglevel", "error",
                  "-i", tmpRaw,
                  "-af", `highpass=f=85,lowpass=f=11500,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.06,areverse,atempo=${atempo},acompressor=threshold=-18dB:ratio=3:attack=8:release=120,loudnorm=I=-15:TP=-1.5:LRA=7`,
                  "-ar", "44100", "-ac", "1", "-c:a", "pcm_s16le",
                  clipWavPath,
                ],
                { stdio: "ignore" }
              );
            } finally {
              fs.rmSync(tmpRaw, { force: true });
            }
          } else {
            fs.writeFileSync(clipWavPath, rawBytes);
          }
        }

        const wavBytes = new Uint8Array(fs.readFileSync(clipWavPath));
        const monoSamples = videoMod.decodeWavToMono44100(wavBytes);
        const speechSec = monoSamples.length / 44100;
        const tailPad = isLast ? 0.92 : 0.46;
        const durFrames = Math.max(24, Math.ceil((startOffsetSec + speechSec + tailPad) * fps));

        voiceSegments.push({
          startSec: frameCursor / fps + startOffsetSec,
          samples: monoSamples,
          gain: 1.0,
        });
        syncedScenes.push({ id: scene.id, durationFrames: durFrames, speechSec: Number(speechSec.toFixed(2)) });
        frameCursor += durFrames;
      }

      const updatedSb = {
        ...sb,
        scenes: sb.scenes.map((sc, idx) => ({
          ...sc,
          durationFrames: syncedScenes[idx].durationFrames,
        })),
      };
      const masterWav = videoMod.mixStoryboardSoundtrackToWav(updatedSb, {
        patch,
        bgmStyle: videoMod.resolveStoryboardBgmStyle(updatedSb),
        bgmVolume: 0.26,
        voiceDuckDepth: 0.42,
        uiVolume: 0.42,
        sfxVolume: 0.56,
        voiceSegments,
      });
      const masterFile = `${safeProjectId}-master.wav`;
      fs.writeFileSync(path.join(projVoiceDir, masterFile), masterWav);

      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          ok: true,
          totalFrames: frameCursor,
          scenes: syncedScenes,
          audioUrl: `/workspace-audio/${encodeURIComponent(safeProjectId)}/${encodeURIComponent(masterFile)}`,
        })
      );
    } catch (err) {
      res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
    }
    return;
  }

  // Stream custom project synthesized master WAV audio with HTTP Range support
  if (req.method === "GET" && urlPath.startsWith("/workspace-audio/")) {
    const parts = urlPath.replace(/^\/workspace-audio\//, "").split("/");
    if (parts.length === 2) {
      const safeProj = parts[0].replace(/[^a-zA-Z0-9_-]/g, "_");
      const safeFile = path.basename(parts[1]).replace(/[^a-zA-Z0-9._-]/g, "_");
      const target = path.join(workspaceDir, "audio", safeProj, safeFile);
      if (isSubpathOf(workspaceDir, target) && fs.existsSync(target) && fs.statSync(target).isFile()) {
        return streamFileWithRange(req, res, target, "audio/wav");
      }
    }
    res.writeHead(404);
    res.end("Audio not found");
    return;
  }

  if (req.method === "POST" && urlPath === "/api/director/export") {
    if (activeExporting) {
      res.writeHead(409, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "已有导出任务正在运行，请稍候" }));
      return;
    }
    activeExporting = true;
    res.writeHead(200, {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    });
    const sendLine = (obj) => {
      if (!res.destroyed) res.write(JSON.stringify(obj) + "\n");
    };

    try {
      const body = await readJsonBody(req);
      const safeId = String(body.storyboard?.id || "export").replace(/[^a-zA-Z0-9_-]/g, "_");
      const safeProjectId = String(body.projectId || safeId).replace(/[^a-zA-Z0-9_-]/g, "_");
      const customMasterWav = path.join(
        workspaceDir,
        "audio",
        safeProjectId,
        `${safeProjectId}-master.wav`
      );
      const hashShort = String(body.takeHash || "live").replace(/[^a-zA-Z0-9]/g, "").slice(0, 6) || "live";
      const safeRes = String(body.resolution || "1080p").replace(/[^a-zA-Z0-9]/g, "");
      const safeStart = Number.isFinite(Number(body.startFrame)) ? Math.max(0, Math.floor(Number(body.startFrame))) : 0;
      const safeEnd = Number.isFinite(Number(body.endFrame)) ? Math.max(0, Math.floor(Number(body.endFrame))) : "end";
      const filename = `${safeId}-${safeRes}-f${safeStart}-${safeEnd}-${hashShort}.mp4`;
      const outPath = path.join(outDir, filename);

      const result = await renderVoxelVideo(
        {
          rootDir,
          storyboardObject: body.storyboard,
          patchObject: body.patch,
          customWavPath: fs.existsSync(customMasterWav) ? customMasterWav : undefined,
          confirmHash: body.takeHash,
          startFrame: body.startFrame,
          endFrame: body.endFrame,
          resolution: body.resolution || "1080p",
          silent: body.includeAudio === false,
          engine: body.engine || "auto",
          codec: "h264", // maximum browser & OS QuickTime compatibility
          out: outPath,
        },
        (evt) => sendLine(evt)
      );

      sendLine({
        progress: 100,
        engine: result.engine,
        downloadUrl: `/out/${encodeURIComponent(filename)}`,
      });
    } catch (err) {
      sendLine({ error: err instanceof Error ? err.message : String(err) });
    } finally {
      activeExporting = false;
      res.end();
    }
    return;
  }

  // Serve finished MP4 exports from /out/* with HTTP Range support
  if (req.method === "GET" && urlPath.startsWith("/out/")) {
    const baseName = path.basename(urlPath).replace(/[^a-zA-Z0-9._-]/g, "_");
    const file = path.join(outDir, baseName);
    if (!isSubpathOf(outDir, file) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    return streamFileWithRange(req, res, file, "video/mp4", {
      "Content-Disposition": `attachment; filename="${baseName}"`,
    });
  }

  // Serve static assets: prefer live `public/` for media/voiceovers/demos, otherwise `dist/`
  const relClean = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const pubCandidate = path.resolve(publicDir, relClean);
  const distCandidate = path.resolve(distDir, relClean);

  let filePath = distCandidate;
  if (
    relClean !== "index.html" &&
    isSubpathOf(publicDir, pubCandidate) &&
    fs.existsSync(pubCandidate) &&
    fs.statSync(pubCandidate).isFile()
  ) {
    filePath = pubCandidate;
  } else if (
    !isSubpathOf(distDir, filePath) ||
    !fs.existsSync(filePath) ||
    fs.statSync(filePath).isDirectory()
  ) {
    filePath = path.join(distDir, "index.html");
  }
  const ext = path.extname(filePath).toLowerCase();
  return streamFileWithRange(req, res, filePath, MIME_TYPES[ext] || "application/octet-stream");
});

server.listen(requestedPort, "127.0.0.1", () => {
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : requestedPort;
  console.log(`\n🎬 VoxelCut 独立全屏剪辑台已启动: http://127.0.0.1:${port}/?studio=1`);
  console.log(`   (组件库与成品样片展示页入口: http://127.0.0.1:${port}/#videostudio)`);
  console.log(
    `   渲染双擎状态: ${hasLocalFfmpeg() ? "FFmpeg H.265/H.264 + WebCodecs MIT 双擎就绪" : "零 FFmpeg 模式 (自动启用 Chrome WebCodecs + 纯 TS MIT MP4 封装器)"}\n`
  );
});
