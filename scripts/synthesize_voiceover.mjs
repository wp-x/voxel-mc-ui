#!/usr/bin/env node
/**
 * VoxelMC UI — IndexTTS2 Voiceover Synthesis + Frame-Exact Duration Sync + Sidechain-Ducked BGM Master Mixer
 *
 * Usage:
 *   node scripts/synthesize_voiceover.mjs
 *   node scripts/synthesize_voiceover.mjs --presets science-explainer,business-commentary --bgm-vol 0.26 --atempo 1.12
 *   node scripts/synthesize_voiceover.mjs --force
 *
 * Pipeline per preset:
 *   1. Read INDEXTTS2_URL from --endpoint, process.env, or .env.local (auto-follows 301/302/307/308 redirects) -> <baseUrl>
 *   2. Synthesize each scene's `voiceover` via POST <baseUrl>/api/v1/tts/stream-tts (SHA-256 cached on text + atempo)
 *   3. Master each speech clip via FFmpeg (highpass, lowpass, silence trim, atempo, compressor, -15 LUFS loudnorm) -> 44.1kHz mono WAV
 *   4. Measure exact clip duration via ffprobe and lock frame-exact scene `durationFrames`
 *   5. Mix Voiceover + Speech-Ducked Grooving BGM + Tactile Voxel SFX into public/sfx/<presetId>.wav
 *   6. Write/merge frame-exact timing manifest to public/voiceovers/manifest.json
 */

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DEFAULT_PRESETS = [
  "director-showcase",
  "science-explainer",
  "business-commentary",
  "explainer-short",
  "morph-hammer-review",
  "morph-hammer-short",
];

const MANIFEST_ENDPOINT_LABEL = "env:INDEXTTS2_URL";

const DEFAULT_BGM_VOL = 0.26;
const DEFAULT_ATEMPO = 1.12;
const DEFAULT_VOICE_DUCK_DEPTH = 0.42;
const DEFAULT_UI_VOL = 0.42;
const DEFAULT_SFX_VOL = 0.56;
const START_OFFSET_SEC = 0.16;
const TAIL_PAD_SEC = 0.48;
const LAST_SCENE_TAIL_PAD_SEC = 0.95;

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const voiceoverRootDir = path.join(rootDir, "public/voiceovers");
const sfxDir = path.join(rootDir, "public/sfx");
const manifestPath = path.join(voiceoverRootDir, "manifest.json");
const cachePath = path.join(voiceoverRootDir, ".cache.json");

function loadDotEnvFiles() {
  for (const name of [".env.local", ".env"]) {
    const filePath = path.join(rootDir, name);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

loadDotEnvFiles();

function parseCliArgs(argv) {
  const opts = {
    presets: DEFAULT_PRESETS,
    endpoint: "",
    force: false,
    bgmVol: DEFAULT_BGM_VOL,
    atempo: DEFAULT_ATEMPO,
    voiceDuckDepth: DEFAULT_VOICE_DUCK_DEPTH,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      opts.help = true;
    } else if (arg === "--force") {
      opts.force = true;
    } else if (arg === "--endpoint" && argv[i + 1]) {
      opts.endpoint = argv[++i].trim();
    } else if (arg.startsWith("--endpoint=")) {
      opts.endpoint = arg.slice("--endpoint=".length).trim();
    } else if (arg === "--presets" && argv[i + 1]) {
      opts.presets = argv[++i]
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg.startsWith("--presets=")) {
      opts.presets = arg
        .slice("--presets=".length)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg === "--bgm-vol" && argv[i + 1]) {
      opts.bgmVol = Number(argv[++i]);
    } else if (arg.startsWith("--bgm-vol=")) {
      opts.bgmVol = Number(arg.slice("--bgm-vol=".length));
    } else if (arg === "--atempo" && argv[i + 1]) {
      opts.atempo = Number(argv[++i]);
    } else if (arg.startsWith("--atempo=")) {
      opts.atempo = Number(arg.slice("--atempo=".length));
    } else if (arg === "--voice-duck" && argv[i + 1]) {
      opts.voiceDuckDepth = Number(argv[++i]);
    } else if (arg.startsWith("--voice-duck=")) {
      opts.voiceDuckDepth = Number(arg.slice("--voice-duck=".length));
    }
  }

  if (!Number.isFinite(opts.bgmVol) || opts.bgmVol < 0 || opts.bgmVol > 1) {
    throw new Error(`Invalid --bgm-vol value: ${opts.bgmVol} (expected 0..1)`);
  }
  if (!Number.isFinite(opts.atempo) || opts.atempo < 0.5 || opts.atempo > 2.0) {
    throw new Error(`Invalid --atempo value: ${opts.atempo} (expected 0.5..2.0)`);
  }
  if (!Number.isFinite(opts.voiceDuckDepth) || opts.voiceDuckDepth < 0 || opts.voiceDuckDepth > 0.75) {
    throw new Error(`Invalid --voice-duck value: ${opts.voiceDuckDepth} (expected 0..0.75)`);
  }
  return opts;
}

function printHelp() {
  console.log(`Usage:
  node scripts/synthesize_voiceover.mjs [options]

Options:
  --endpoint <url>         IndexTTS2 server URL (or set INDEXTTS2_URL in .env.local)
  --presets <id1,id2,...>  Comma-separated preset IDs (default: ${DEFAULT_PRESETS.join(",")})
  --force                  Bypass SHA-256 cache and re-synthesize all voiceover clips
  --bgm-vol <0..1>         BGM mix level under voiceover (default: ${DEFAULT_BGM_VOL})
  --atempo <0.5..2.0>      FFmpeg speech tempo multiplier (default: ${DEFAULT_ATEMPO})
  --voice-duck <0..0.75>   Speech-aware BGM sidechain duck depth (default: ${DEFAULT_VOICE_DUCK_DEPTH})
  --help, -h               Show this help text`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadJsonSafe(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    }
  } catch (err) {
    console.warn(`[warn] Could not parse ${path.relative(rootDir, filePath)}: ${err.message}`);
  }
  return fallback;
}

function saveJsonPretty(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

function ensureInitialManifestPlaceholder(atempo) {
  if (!fs.existsSync(manifestPath)) {
    saveJsonPretty(manifestPath, {
      generatedAt: "",
      endpoint: MANIFEST_ENDPOINT_LABEL,
      atempo,
      presets: {},
    });
  }
}

function computeCacheKey(text, atempo) {
  return crypto
    .createHash("sha256")
    .update(`${text}\n@atempo=${atempo.toFixed(4)}`)
    .digest("hex");
}

async function resolveIndexTtsBaseUrl(cliEndpoint) {
  const configured = (cliEndpoint || process.env.INDEXTTS2_URL || "").trim().replace(/\/+$/, "");
  if (!configured) {
    throw new Error(
      `Missing IndexTTS2 endpoint. Set INDEXTTS2_URL in .env.local (see .env.example) or pass --endpoint <url>.`
    );
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(configured, {
      method: "GET",
      redirect: "manual",
      signal: controller.signal,
    });
    clearTimeout(timer);

    const location = res.headers.get("location");
    if (
      location &&
      (res.status === 301 || res.status === 302 || res.status === 307 || res.status === 308)
    ) {
      const resolved = new URL(location, configured).toString().replace(/\/+$/, "");
      console.log(`[tts] Resolved redirect (${res.status}) -> ${resolved}`);
      return resolved;
    }

    return configured;
  } catch (err) {
    console.warn(`[tts] Redirect probe failed (${err.message}); using configured endpoint directly.`);
    return configured;
  }
}

async function synthesizeRawWav(baseUrl, text, maxAttempts = 3) {
  const endpoint = `${baseUrl}/api/v1/tts/stream-tts`;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 90000);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          verbose: false,
          buffer_size: 25,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status} ${res.statusText}: ${errBody.slice(0, 240)}`);
      }

      const wavBytes = new Uint8Array(await res.arrayBuffer());
      if (wavBytes.byteLength <= 44) {
        throw new Error(`Received truncated WAV (${wavBytes.byteLength} bytes)`);
      }
      const header = String.fromCharCode(wavBytes[0], wavBytes[1], wavBytes[2], wavBytes[3]);
      if (header !== "RIFF") {
        throw new Error(`Expected RIFF WAV header, got "${header}"`);
      }
      return wavBytes;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        const delayMs = 800 * attempt;
        console.warn(`[tts] Attempt ${attempt}/${maxAttempts} failed (${err.message}); retrying in ${delayMs}ms...`);
        await sleep(delayMs);
      }
    }
  }

  throw new Error(`IndexTTS2 synthesis failed after ${maxAttempts} attempts: ${lastError?.message || lastError}`);
}

function masterVoiceoverWav(rawWavBytes, outWavPath, atempo) {
  fs.mkdirSync(path.dirname(outWavPath), { recursive: true });
  const tmpRawPath = path.join(
    os.tmpdir(),
    `voxel-tts-raw-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}.wav`
  );
  const filterChain = [
    "highpass=f=85",
    "lowpass=f=11500",
    "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.05",
    "areverse",
    "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.06",
    "areverse",
    `atempo=${atempo}`,
    "acompressor=threshold=-18dB:ratio=3:attack=8:release=120",
    "loudnorm=I=-15:TP=-1.5:LRA=7",
  ].join(",");

  try {
    fs.writeFileSync(tmpRawPath, rawWavBytes);
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        tmpRawPath,
        "-af",
        filterChain,
        "-ar",
        "44100",
        "-ac",
        "1",
        "-c:a",
        "pcm_s16le",
        outWavPath,
      ],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
  } finally {
    if (fs.existsSync(tmpRawPath)) {
      try {
        fs.unlinkSync(tmpRawPath);
      } catch {
        // ignore temp cleanup failure
      }
    }
  }
}

function probeDurationSec(wavPath) {
  const out = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      wavPath,
    ],
    { encoding: "utf8" }
  ).trim();
  const duration = Number.parseFloat(out);
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`ffprobe returned invalid duration "${out}" for ${wavPath}`);
  }
  return duration;
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  ensureInitialManifestPlaceholder(opts.atempo);

  const distVideoPath = path.join(rootDir, "dist-lib/video.js");
  if (!fs.existsSync(distVideoPath)) {
    throw new Error(
      `Missing ${path.relative(rootDir, distVideoPath)}. Run "pnpm build:lib" before synthesizing voiceovers.`
    );
  }

  const videoMod = await import(pathToFileURL(distVideoPath).href);
  if (
    typeof videoMod.mixStoryboardSoundtrackToWav !== "function" ||
    typeof videoMod.decodeWavToMono44100 !== "function"
  ) {
    throw new Error(
      `dist-lib/video.js is outdated (missing decodeWavToMono44100 or mixStoryboardSoundtrackToWav). Run "pnpm build:lib" first.`
    );
  }

  const existingManifest = loadJsonSafe(manifestPath, {
    generatedAt: "",
    endpoint: MANIFEST_ENDPOINT_LABEL,
    atempo: opts.atempo,
    presets: {},
  });
  const cache = loadJsonSafe(cachePath, {});

  fs.mkdirSync(voiceoverRootDir, { recursive: true });
  fs.mkdirSync(sfxDir, { recursive: true });

  // Resolve INDEXTTS2_URL lazily once on first uncached synthesis call (so cached re-mixes stay instant & offline-safe)
  let resolvedBaseUrl = null;
  const getBaseUrl = async () => {
    if (!resolvedBaseUrl) {
      resolvedBaseUrl = await resolveIndexTtsBaseUrl(opts.endpoint);
    }
    return resolvedBaseUrl;
  };

  const updatedPresets = { ...(existingManifest.presets || {}) };
  let totalSynthesized = 0;
  let totalCached = 0;

  for (const presetId of opts.presets) {
    const storyboard = videoMod.VOXEL_VIDEO_PRESETS?.[presetId];
    if (!storyboard) {
      console.warn(`[skip] Preset "${presetId}" not found in VOXEL_VIDEO_PRESETS.`);
      continue;
    }

    const fps = storyboard.fps || 30;
    const bgmStyle = videoMod.resolveStoryboardBgmStyle(storyboard);
    const presetDir = path.join(voiceoverRootDir, presetId);
    fs.mkdirSync(presetDir, { recursive: true });

    console.log(`\n=== [${presetId}] (${storyboard.scenes.length} scenes, ${fps}fps, bgm=${bgmStyle}) ===`);

    const syncedScenes = [];
    const manifestScenes = [];
    const voiceSegments = [];
    let frameCursor = 0;

    for (let idx = 0; idx < storyboard.scenes.length; idx++) {
      const scene = storyboard.scenes[idx];
      const isLastScene = idx === storyboard.scenes.length - 1;
      const text = typeof scene.voiceover === "string" ? scene.voiceover.trim() : "";

      if (!text) {
        const durationFrames = Math.max(1, scene.durationFrames);
        syncedScenes.push({ ...scene, durationFrames });
        manifestScenes.push({
          id: scene.id,
          voiceover: "",
          wavPath: "",
          voiceDurationSec: 0,
          startOffsetSec: 0,
          durationFrames,
        });
        frameCursor += durationFrames;
        console.log(`  [${idx + 1}/${storyboard.scenes.length}] ${scene.id}: (no voiceover) -> ${durationFrames}f`);
        continue;
      }

      const relWavPath = `voiceovers/${presetId}/${scene.id}.wav`;
      const absWavPath = path.join(rootDir, "public", relWavPath);
      const cacheEntryId = `${presetId}/${scene.id}`;
      const cacheHash = computeCacheKey(text, opts.atempo);

      const canReuse =
        !opts.force &&
        fs.existsSync(absWavPath) &&
        cache[cacheEntryId] &&
        cache[cacheEntryId].hash === cacheHash;

      if (canReuse) {
        totalCached++;
      } else {
        const t0 = Date.now();
        const baseUrl = await getBaseUrl();
        const rawWavBytes = await synthesizeRawWav(baseUrl, text, 3);
        masterVoiceoverWav(rawWavBytes, absWavPath, opts.atempo);
        cache[cacheEntryId] = {
          hash: cacheHash,
          text,
          atempo: opts.atempo,
          updatedAt: new Date().toISOString(),
        };
        saveJsonPretty(cachePath, cache);
        totalSynthesized++;
        const elapsedSec = ((Date.now() - t0) / 1000).toFixed(2);
        console.log(`  [tts] Synthesized & mastered ${relWavPath} in ${elapsedSec}s`);
      }

      const voiceDurationSec = probeDurationSec(absWavPath);
      const tailPadSec = isLastScene ? LAST_SCENE_TAIL_PAD_SEC : TAIL_PAD_SEC;
      const syncedFrames = Math.max(
        scene.durationFrames,
        Math.ceil((START_OFFSET_SEC + voiceDurationSec + tailPadSec) * fps)
      );

      const wavBytes = new Uint8Array(fs.readFileSync(absWavPath));
      const samples = videoMod.decodeWavToMono44100(wavBytes);
      const sceneStartSec = frameCursor / fps;

      voiceSegments.push({
        startSec: sceneStartSec + START_OFFSET_SEC,
        samples,
        gain: 1.0,
      });

      syncedScenes.push({
        ...scene,
        durationFrames: syncedFrames,
      });

      manifestScenes.push({
        id: scene.id,
        voiceover: text,
        wavPath: relWavPath,
        voiceDurationSec: Number(voiceDurationSec.toFixed(2)),
        startOffsetSec: START_OFFSET_SEC,
        durationFrames: syncedFrames,
      });

      console.log(
        `  [${idx + 1}/${storyboard.scenes.length}] ${scene.id}: ${canReuse ? "cached" : "fresh"} | speech=${voiceDurationSec.toFixed(2)}s | frames=${scene.durationFrames}->${syncedFrames}f (${(syncedFrames / fps).toFixed(2)}s)`
      );

      frameCursor += syncedFrames;
    }

    const syncedStoryboard = {
      ...storyboard,
      scenes: syncedScenes,
    };

    const presetPatch =
      presetId === "director-showcase" ? videoMod.DEFAULT_DIRECTOR_SHOWCASE_PATCH : null;

    const masterWav = videoMod.mixStoryboardSoundtrackToWav(syncedStoryboard, {
      patch: presetPatch,
      bgmStyle,
      bgmVolume: opts.bgmVol,
      voiceDuckDepth: opts.voiceDuckDepth,
      uiVolume: DEFAULT_UI_VOL,
      sfxVolume: DEFAULT_SFX_VOL,
      voiceSegments,
    });

    const outSfxPath = path.join(sfxDir, `${presetId}.wav`);
    fs.writeFileSync(outSfxPath, masterWav);

    updatedPresets[presetId] = {
      bgmStyle,
      bgmVolume: opts.bgmVol,
      totalFrames: frameCursor,
      scenes: manifestScenes,
    };

    console.log(
      `  -> Mixed ${path.relative(rootDir, outSfxPath)} [total=${frameCursor}f / ${(frameCursor / fps).toFixed(2)}s, ${voiceSegments.length} voice clips, bgmVol=${opts.bgmVol}, duck=${opts.voiceDuckDepth}, ${(masterWav.byteLength / 1024).toFixed(1)} KB]`
    );
  }

  const nextManifest = {
    generatedAt: new Date().toISOString(),
    endpoint: MANIFEST_ENDPOINT_LABEL,
    atempo: opts.atempo,
    presets: updatedPresets,
  };
  saveJsonPretty(manifestPath, nextManifest);

  console.log(
    `\nDone! Wrote ${path.relative(rootDir, manifestPath)} (${Object.keys(updatedPresets).length} presets total; ${totalSynthesized} synthesized, ${totalCached} cached).`
  );
}

main().catch((err) => {
  console.error(`\n[error] ${err?.stack || err}`);
  process.exit(1);
});
