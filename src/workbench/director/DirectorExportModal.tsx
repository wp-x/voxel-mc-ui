import React, { useMemo, useState } from "react";
import {
  McStoneButton,
  PixelBadge,
  PixelModal,
  SegmentedControl,
  VIDEO_ASPECT_SPECS,
  applyDirectorPatch,
  formatTakeBadge,
  formatTimecode,
  mixStoryboardSoundtrackToWav,
  type DirectorPatchSpec,
  type TakeSnapshot,
  type VoxelVideoStoryboard,
} from "../../lib";

export interface DirectorExportModalProps {
  open: boolean;
  onClose: () => void;
  projectId?: string;
  storyboard: VoxelVideoStoryboard;
  patch: DirectorPatchSpec;
  headTake: TakeSnapshot;
  totalFrames: number;
  fps: number;
  inFrame?: number;
  outFrame?: number;
  studioOnline: boolean;
  onNotify: (title: string, subtitle?: string) => void;
}

type ResolutionKey = "720p" | "1080p" | "1440p" | "4k";

function resolveOutputDimensions(aspectRatio: VoxelVideoStoryboard["aspectRatio"], res: ResolutionKey): { width: number; height: number } {
  const base = VIDEO_ASPECT_SPECS[aspectRatio];
  const shortSide = res === "720p" ? 720 : res === "1440p" ? 1440 : res === "4k" ? 2160 : 1080;
  if (base.width >= base.height) {
    const h = shortSide;
    const w = Math.round((h * base.width) / base.height / 2) * 2;
    return { width: w, height: h };
  }
  const w = shortSide;
  const h = Math.round((w * base.height) / base.width / 2) * 2;
  return { width: w, height: h };
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

/**
 * Generates a 100% self-contained, zero-CDN standalone Proof HTML file (`Proof-Txx.html`)
 * that any client/collaborator can open via `file://` to scrub scenes, listen to the exact
 * stereo BGM + spatial foley WAV, inspect voiceover timing, and write semantic Stage-Pin notes!
 */
function buildStandaloneProofHtml(params: {
  effectiveStoryboard: VoxelVideoStoryboard;
  patch: DirectorPatchSpec;
  headTake: TakeSnapshot;
  wavBase64: string;
  startFrame: number;
  endFrame: number;
}): string {
  const { effectiveStoryboard, patch, headTake, wavBase64, startFrame, endFrame } = params;
  const safeJson = (obj: unknown) =>
    JSON.stringify(obj).replace(/</g, "\\u003c");
  const escapeHtml = (s: string) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(effectiveStoryboard.title)} · ${formatTakeBadge(headTake.takeNumber)} (${headTake.takeHash.slice(0, 6)}) · VoxelMC 离线审片单页</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: ui-monospace, SFMono-Regular, Menlo, system-ui, sans-serif; background: #080E10; color: #F4F9F7; display: flex; flex-direction: column; min-height: 100vh; }
  header { padding: 14px 20px; background: #101B1E; border-bottom: 3px solid #263B40; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
  .badge { padding: 4px 10px; background: #1A2D2A; border: 2px solid #4EE89B; color: #4EE89B; font-weight: 900; font-size: 12px; }
  .gold { border-color: #FFD54F; color: #FFD54F; background: #262112; }
  main { flex: 1; display: grid; grid-template-columns: 1fr 340px; gap: 16px; padding: 16px; }
  @media (max-width: 960px) { main { grid-template-columns: 1fr; } }
  .stage-box { background: #0C1518; border: 3px solid #283F45; padding: 16px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
  canvas { max-width: 100%; max-height: 66vh; border: 3px solid #FFD54F; background: #060A0C; cursor: crosshair; }
  .controls { width: 100%; display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  button { background: #1B2C30; color: #F4F9F7; border: 2px solid #4EE89B; padding: 7px 14px; font-weight: 900; font-family: inherit; cursor: pointer; }
  button:hover { background: #243C41; }
  button.primary { background: #FFD54F; color: #0A1011; border-color: #0A1011; }
  input[type="range"] { width: 100%; accent-color: #FFD54F; }
  .panel { background: #101B1E; border: 3px solid #263B40; padding: 14px; display: flex; flex-direction: column; gap: 10px; max-height: 84vh; overflow-y: auto; }
  .pin { padding: 10px; background: #091113; border: 2px solid #2E484E; font-size: 12px; display: flex; flex-direction: column; gap: 4px; }
</style>
</head>
<body>
<header>
  <div class="row">
    <strong style="font-size:16px">🎬 ${escapeHtml(effectiveStoryboard.title)}</strong>
    <span class="badge gold">${formatTakeBadge(headTake.takeNumber)} · ${headTake.takeHash}</span>
    <span class="badge">${effectiveStoryboard.aspectRatio} · ${effectiveStoryboard.fps} FPS · F${startFrame}–F${endFrame}</span>
  </div>
  <div class="row">
    <button id="copyTicketBtn" class="primary">📋 复制审片返修工单</button>
  </div>
</header>
<main>
  <div class="stage-box">
    <canvas id="stageCanvas"></canvas>
    <div class="controls">
      <div class="row">
        <button id="playBtn" class="primary">▶ 播放有声审片</button>
        <button id="prevBtn">◀ -1f</button>
        <button id="nextBtn">+1f ▶</button>
        <span id="tcLabel" class="badge">00:00:00</span>
        <span style="font-size:12px;color:#9AB5B3">提示：在画布上单击即可在该帧打点写修改批注</span>
      </div>
      <input id="scrubber" type="range" min="${startFrame}" max="${endFrame}" value="${startFrame}" />
      <div id="sceneBar" class="row"></div>
    </div>
  </div>
  <aside class="panel">
    <strong style="color:#FFD54F">📌 离线帧钉批注栏</strong>
    <div id="pinList" style="display:flex;flex-direction:column;gap:8px"></div>
  </aside>
</main>
<script>
const STORYBOARD = ${safeJson(effectiveStoryboard)};
const PATCH = ${safeJson(patch)};
const TAKE = ${safeJson({ takeNumber: headTake.takeNumber, takeHash: headTake.takeHash })};
const WAV_B64 = "${wavBase64}";
const FPS = STORYBOARD.fps || 30;
const START_F = ${startFrame};
const END_F = ${endFrame};

const isPortrait = STORYBOARD.aspectRatio === "9:16";
const canvas = document.getElementById("stageCanvas");
canvas.width = isPortrait ? 540 : 960;
canvas.height = isPortrait ? 960 : 540;
const ctx = canvas.getContext("2d");

// Decode embedded WAV into Blob URL for frame-synced playback
const bin = atob(WAV_B64);
const wavBytes = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) wavBytes[i] = bin.charCodeAt(i);
const audio = new Audio(URL.createObjectURL(new Blob([wavBytes], { type: "audio/wav" })));

const spans = [];
let acc = 0;
for (let i = 0; i < STORYBOARD.scenes.length; i++) {
  const s = STORYBOARD.scenes[i];
  const d = Math.max(1, s.durationFrames);
  spans.push({ index: i, id: s.id, type: s.type, label: s.label || s.type, voiceover: s.voiceover || "", props: s.props || {}, start: acc, end: acc + d, dur: d });
  acc += d;
}

let frame = START_F;
let playing = false;
const pins = [];

function pad(n) { return String(n).padStart(2, "0"); }
function tc(f) {
  const s = Math.floor(f / FPS);
  return pad(Math.floor(s / 60)) + ":" + pad(s % 60) + ":" + pad(f % FPS);
}

function drawFrame(f) {
  const sp = spans.find(s => f >= s.start && f < s.end) || spans[spans.length - 1];
  const lf = Math.max(0, f - sp.start);
  const prog = Math.min(1, lf / Math.max(1, sp.dur));

  ctx.fillStyle = STORYBOARD.theme === "parchment" || STORYBOARD.theme === "sandstone" ? "#F5ECD8" : "#0B1417";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Voxel grid
  ctx.strokeStyle = STORYBOARD.theme === "parchment" ? "rgba(61,46,30,0.12)" : "rgba(107,255,236,0.1)";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  for (let y = 0; y < canvas.height; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }

  // Plinth card
  const padX = 36, padY = 42;
  ctx.fillStyle = STORYBOARD.theme === "parchment" ? "#FFFDF7" : "#122024";
  ctx.fillRect(padX, padY, canvas.width - padX * 2, canvas.height - padY * 2 - 60);
  ctx.strokeStyle = "#4EE89B";
  ctx.lineWidth = 3;
  ctx.strokeRect(padX, padY, canvas.width - padX * 2, canvas.height - padY * 2 - 60);

  // Scene header & progress bar
  ctx.fillStyle = "#FFD54F";
  ctx.font = "900 18px ui-monospace, monospace";
  ctx.fillText("SCENE 0" + (sp.index + 1) + " · " + sp.label + " [" + sp.type + "]", padX + 20, padY + 36);
  ctx.fillStyle = "#1E343A";
  ctx.fillRect(padX + 20, padY + 50, canvas.width - padX * 2 - 40, 10);
  ctx.fillStyle = "#4EE89B";
  ctx.fillRect(padX + 20, padY + 50, (canvas.width - padX * 2 - 40) * prog, 10);

  // Key props summary
  ctx.fillStyle = STORYBOARD.theme === "parchment" ? "#2A2015" : "#D9ECEA";
  ctx.font = "700 15px system-ui, sans-serif";
  const entries = Object.entries(sp.props).slice(0, 6);
  let py = padY + 92;
  for (const [k, v] of entries) {
    const valStr = typeof v === "string" ? v : JSON.stringify(v).slice(0, 58);
    ctx.fillText("▸ " + k + ": " + valStr, padX + 24, py);
    py += 28;
  }

  // Voiceover subtitle band
  if (sp.voiceover) {
    ctx.fillStyle = "rgba(8, 14, 17, 0.9)";
    ctx.fillRect(24, canvas.height - 76, canvas.width - 48, 52);
    ctx.strokeStyle = "#FFD54F";
    ctx.lineWidth = 2;
    ctx.strokeRect(24, canvas.height - 76, canvas.width - 48, 52);
    ctx.fillStyle = "#FFF8E1";
    ctx.font = "800 15px system-ui, sans-serif";
    ctx.fillText(sp.voiceover.slice(0, 44), 38, canvas.height - 44);
  }

  // Draw pins on current frame
  for (const p of pins) {
    if (Math.abs(p.frame - f) <= 4) {
      const px = (p.xPct / 100) * canvas.width;
      const py2 = (p.yPct / 100) * canvas.height;
      ctx.strokeStyle = "#FF5252";
      ctx.lineWidth = 3;
      ctx.strokeRect(px - 22, py2 - 22, 44, 44);
    }
  }

  document.getElementById("tcLabel").textContent = tc(f) + " · F" + f;
  document.getElementById("scrubber").value = String(f);
}

function renderPins() {
  const box = document.getElementById("pinList");
  box.textContent = "";
  if (!pins.length) {
    const empty = document.createElement("div");
    empty.style.color = "#7FA09E";
    empty.style.fontSize = "12px";
    empty.textContent = "暂无批注。暂停后点击左侧画面任意位置即可添加帧钉批注。";
    box.appendChild(empty);
    return;
  }
  pins.forEach((p, idx) => {
    const d = document.createElement("div");
    d.className = "pin";
    const h = document.createElement("strong");
    h.style.color = "#6BFFEC";
    h.style.cursor = "pointer";
    h.textContent = "#" + (idx + 1) + " @ " + tc(p.frame) + " [" + p.sceneId + "]";
    const sp = document.createElement("span");
    sp.textContent = p.note;
    d.appendChild(h);
    d.appendChild(sp);
    d.onclick = () => { playing = false; audio.pause(); frame = p.frame; drawFrame(frame); };
    box.appendChild(d);
  });
}

spans.forEach((sp, i) => {
  const b = document.createElement("button");
  b.textContent = "0" + (i + 1) + " " + sp.label;
  b.onclick = () => { frame = Math.max(START_F, Math.min(END_F, sp.start)); audio.currentTime = frame / FPS; drawFrame(frame); };
  document.getElementById("sceneBar").appendChild(b);
});

canvas.onclick = (e) => {
  playing = false; audio.pause();
  document.getElementById("playBtn").textContent = "▶ 播放有声审片";
  const r = canvas.getBoundingClientRect();
  const xPct = (((e.clientX - r.left) / r.width) * 100).toFixed(1);
  const yPct = (((e.clientY - r.top) / r.height) * 100).toFixed(1);
  const sp = spans.find(s => frame >= s.start && frame < s.end) || spans[0];
  const note = prompt("输入第 " + frame + " 帧 [" + sp.id + "] (" + xPct + "%, " + yPct + "%) 的修改意见：");
  if (note && note.trim()) {
    pins.push({ frame, xPct: Number(xPct), yPct: Number(yPct), sceneId: sp.id, sceneType: sp.type, note: note.trim() });
    renderPins();
    drawFrame(frame);
  }
};

document.getElementById("scrubber").oninput = (e) => {
  playing = false; audio.pause();
  document.getElementById("playBtn").textContent = "▶ 播放有声审片";
  frame = Number(e.target.value);
  drawFrame(frame);
};
document.getElementById("prevBtn").onclick = () => { playing = false; audio.pause(); frame = Math.max(START_F, frame - 1); drawFrame(frame); };
document.getElementById("nextBtn").onclick = () => { playing = false; audio.pause(); frame = Math.min(END_F, frame + 1); drawFrame(frame); };
document.getElementById("playBtn").onclick = () => {
  playing = !playing;
  document.getElementById("playBtn").textContent = playing ? "⏸ 暂停" : "▶ 播放有声审片";
  if (playing) {
    audio.currentTime = frame / FPS;
    audio.play().catch(() => {});
    const tick = () => {
      if (!playing) return;
      frame = Math.round(audio.currentTime * FPS);
      if (frame > END_F) { frame = START_F; audio.currentTime = START_F / FPS; }
      drawFrame(frame);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } else {
    audio.pause();
  }
};

document.getElementById("copyTicketBtn").onclick = async () => {
  const lines = ["# VoxelMC 离线审片返修工单 · " + STORYBOARD.title + " (T0" + TAKE.takeNumber + "·" + TAKE.takeHash + ")"];
  pins.forEach((p, i) => lines.push((i + 1) + ". [" + tc(p.frame) + " / F" + p.frame + "] Scene[" + p.sceneId + ":" + p.sceneType + "] @(" + p.xPct + "%," + p.yPct + "%): " + p.note));
  const text = lines.join("\\n");
  try { await navigator.clipboard.writeText(text); alert("已复制返修工单到剪贴板！"); }
  catch { prompt("请手动复制返修工单：", text); }
};

renderPins();
drawFrame(frame);
</script>
</body>
</html>`;
}

export const DirectorExportModal: React.FC<DirectorExportModalProps> = ({
  open,
  onClose,
  projectId,
  storyboard,
  patch,
  headTake,
  totalFrames,
  fps,
  inFrame,
  outFrame,
  studioOnline,
  onNotify,
}) => {
  const [resolution, setResolution] = useState<ResolutionKey>("1080p");
  const [scope, setScope] = useState<"full" | "range">(
    inFrame !== undefined || outFrame !== undefined ? "range" : "full"
  );
  const [includeAudio, setIncludeAudio] = useState(true);
  const [engine, setEngine] = useState<"auto" | "webcodecs" | "ffmpeg">("auto");
  const [exporting, setExporting] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [downloadHref, setDownloadHref] = useState<{ url: string; filename: string } | null>(null);

  const effective = useMemo(
    () => applyDirectorPatch(storyboard, patch),
    [storyboard, patch]
  );

  const startFrame = scope === "range" ? (inFrame ?? 0) : 0;
  const endFrame = scope === "range" ? (outFrame ?? totalFrames - 1) : totalFrames - 1;
  const frameCount = Math.max(1, endFrame - startFrame + 1);
  const dims = resolveOutputDimensions(effective.aspectRatio, resolution);

  const handleDownloadStandaloneProof = () => {
    const wavBytes = mixStoryboardSoundtrackToWav(storyboard, {
      patch,
      durationSec: totalFrames / fps,
      bgmVolume: 0.58,
      uiVolume: 0.56,
      sfxVolume: 0.82,
    });
    const html = buildStandaloneProofHtml({
      effectiveStoryboard: effective,
      patch,
      headTake,
      wavBase64: uint8ToBase64(wavBytes),
      startFrame,
      endFrame,
    });
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const filename = `Proof-${effective.id}-${formatTakeBadge(headTake.takeNumber)}-${headTake.takeHash.slice(0, 6)}.html`;
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify(
      `已导出独立离线审片单页：${filename}`,
      "内嵌完整配乐音效与帧钉批注器，双击即可离线播放审片并复制 AI 返修工单"
    );
  };

  const handleDownloadStoryboardBundle = () => {
    const payload = {
      takeHash: headTake.takeHash,
      takeNumber: headTake.takeNumber,
      storyboard,
      patch,
      effectiveStoryboard: effective,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const filename = `${effective.id}-${formatTakeBadge(headTake.takeNumber)}-${headTake.takeHash.slice(0, 6)}.director.json`;
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify(`已下载锁版工程包：${filename}`, "可直接喂给 scripts/render_video.mjs 或 Remotion GPU 渲染");
  };

  const handleStudioDirectExport = async () => {
    if (!studioOnline || exporting) return;
    setExporting(true);
    setProgressPct(1);
    setDownloadHref(null);
    setStatusMsg("正在校验版本指纹并启动无头合成器…");

    try {
      const res = await fetch("/api/director/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          takeHash: headTake.takeHash,
          storyboard,
          patch,
          startFrame,
          endFrame,
          resolution,
          includeAudio,
          engine,
        }),
      });
      if (!res.ok || !res.body) {
        const errJson = await res.json().catch(() => ({ error: "无法连接本机导演服务" }));
        throw new Error(errJson.error || `HTTP ${res.status}`);
      }

      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "";
      let finishedFile = "";
      let usedEngine = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += value;
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const msg = JSON.parse(line);
          if (msg.error) throw new Error(msg.error);
          if (typeof msg.progress === "number") setProgressPct(msg.progress);
          if (msg.status) setStatusMsg(msg.status);
          if (msg.downloadUrl) {
            finishedFile = msg.downloadUrl;
            usedEngine = msg.engine || "auto";
          }
        }
      }

      if (!finishedFile) throw new Error("渲染流未返回成品文件路径");
      const filename = finishedFile.split("/").pop() || `${effective.id}.mp4`;
      setProgressPct(100);
      setStatusMsg(`导出完成 (${usedEngine}) · 已保存至 out/${filename}`);
      setDownloadHref({ url: finishedFile, filename });
      onNotify(`MP4 成片导出完成：${filename}`, `版本指纹 ${headTake.takeHash.slice(0, 6)} 已校验锁定`);
    } catch (err) {
      setStatusMsg(`导出中断：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setExporting(false);
    }
  };

  const cliCommand = `# 方式 A：通用开源本机直出（自动优先 FFmpeg H.265，无 FFmpeg 时自动降级至 Chrome WebCodecs + 纯 TS MIT MP4 封装器！）
node scripts/render_video.mjs --preset ${storyboard.id} --resolution ${resolution} --range ${startFrame}:${endFrame} --engine ${engine} --confirm ${headTake.takeHash}${includeAudio ? "" : " --silent"} --out out/${effective.id}-${formatTakeBadge(headTake.takeNumber)}.mp4

# 方式 B：启动本机交互式导演工作站服务（支持网页端一键流式直出 MP4 与自动落盘留版）
pnpm studio`;

  return (
    <PixelModal
      open={open}
      size="lg"
      onClose={() => {
        if (!exporting) onClose();
      }}
      title={`交付与多引擎导出 · ${effective.title}`}
    >
      <div className="wb-stack" style={{ gap: 14 }}>
        <div className="wb-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <PixelBadge variant="legendary" size="sm" marquee={false}>
            已锁定版本 {formatTakeBadge(headTake.takeNumber)} · 指纹 {headTake.takeHash}
          </PixelBadge>
          <PixelBadge variant={studioOnline ? "success" : "info"} size="sm" marquee={false}>
            {studioOnline ? "● 本机导演服务已连接 (可网页直出 MP4)" : "○ 纯静态网页模式 (可直出离线审片 HTML)"}
          </PixelBadge>
        </div>

        {/* Spec Selectors */}
        <div className="wb-row" style={{ gap: 10, flexWrap: "wrap", justifyContent: "space-between" }}>
          <SegmentedControl<ResolutionKey>
            size="sm"
            accent="gold"
            value={resolution}
            onChange={setResolution}
            options={[
              { value: "720p", label: "720p" },
              { value: "1080p", label: "1080p" },
              { value: "1440p", label: "1440p" },
              { value: "4k", label: "4K" },
            ]}
          />

          <SegmentedControl<"full" | "range">
            size="sm"
            accent="emerald"
            value={scope}
            onChange={setScope}
            options={[
              { value: "full", label: `全片 (${totalFrames}f)` },
              {
                value: "range",
                label: `I/O 区间 (${formatTimecode(inFrame ?? 0, fps)}–${formatTimecode(outFrame ?? totalFrames - 1, fps)})`,
              },
            ]}
          />

          <SegmentedControl<"on" | "off">
            size="sm"
            value={includeAudio ? "on" : "off"}
            onChange={(v) => setIncludeAudio(v === "on")}
            options={[
              { value: "on", label: "立体声配乐+拟音" },
              { value: "off", label: "静音纯画" },
            ]}
          />
        </div>

        <div className="wb-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <span style={{ fontSize: 12, fontFamily: "var(--mc-font-mono)", color: "var(--mc-text-secondary)" }}>
            输出规格：{dims.width} × {dims.height} · {fps} FPS · {(frameCount / fps).toFixed(2)}s（共 {frameCount} 帧，零辅助线污染）
          </span>
          <SegmentedControl<"auto" | "webcodecs" | "ffmpeg">
            size="sm"
            value={engine}
            onChange={setEngine}
            options={[
              { value: "auto", label: "智能双擎" },
              { value: "webcodecs", label: "零FFmpeg WebCodecs" },
              { value: "ffmpeg", label: "FFmpeg H.265" },
            ]}
          />
        </div>

        {/* Action Buttons */}
        <div className="wb-row" style={{ gap: 10, flexWrap: "wrap" }}>
          <McStoneButton
            size="md"
            variant="gold"
            leftIcon="play"
            disabled={!studioOnline || exporting}
            label={
              exporting
                ? `正在渲染 ${progressPct}%...`
                : studioOnline
                  ? "立即在本机导出 MP4"
                  : "网页直出 MP4 (需运行 pnpm studio)"
            }
            onClick={handleStudioDirectExport}
          />
          <McStoneButton
            size="md"
            variant="emerald"
            label="下载独立离线审片单页 (.html)"
            onClick={handleDownloadStandaloneProof}
          />
          <McStoneButton
            size="md"
            variant="plaque"
            leftIcon="copy"
            label="导出锁版工程 JSON"
            onClick={handleDownloadStoryboardBundle}
          />
        </div>

        {(exporting || statusMsg) && (
          <div
            style={{
              padding: 10,
              background: "var(--mc-bg-sunken)",
              border: "2px solid var(--mc-accent)",
              fontSize: 12,
              fontFamily: "var(--mc-font-mono)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
            }}
          >
            <span>{statusMsg}</span>
            {downloadHref && (
              <a
                href={downloadHref.url}
                download={downloadHref.filename}
                style={{ color: "#FFD54F", fontWeight: 900 }}
              >
                点击下载 MP4 ↗
              </a>
            )}
          </div>
        )}

        <pre
          style={{
            margin: 0,
            padding: 12,
            background: "#080E10",
            border: "2px solid #23383D",
            color: "#A8D5D1",
            fontFamily: "var(--mc-font-mono)",
            fontSize: 11.5,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            lineHeight: 1.55,
          }}
        >
          {cliCommand}
        </pre>
      </div>
    </PixelModal>
  );
};
