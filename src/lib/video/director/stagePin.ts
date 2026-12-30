/**
 * Headless Director Kernel — Semantic Stage-Pin Annotation & AI Repair Ticket Protocol
 *
 * Unlike bitmap-only screen reviewers that can only draw dumb red boxes on dead pixels,
 * Stage-Pin inspects the live React / CSS-3D / Three.js scene tree inside the user's marquee
 * selection to automatically attach:
 *   1. Exact frame index, MM:SS:FF timecode, Take number, and content `takeHash`
 *   2. Active `sceneId`, `sceneType`, and local scene frame
 *   3. Sniffed semantic component breadcrumb (`data-mc-component`, `PixelIcon` asset name, text content)
 *   4. Automatic layout anomaly diagnostics (text truncation / overflow / safe-zone collision!)
 *   5. High-contrast composite visual dossier card (PNG) + structured Markdown/JSON AI Repair Ticket.
 */

import { formatTakeBadge } from "./takeHistory";

export interface StageSelectionBox {
  /** Left coordinate in logical stage percent (0..100). */
  xPercent: number;
  /** Top coordinate in logical stage percent (0..100). */
  yPercent: number;
  /** Width in logical stage percent (0.5..100). */
  widthPercent: number;
  /** Height in logical stage percent (0.5..100). */
  heightPercent: number;
}

export interface SemanticTargetDiagnostic {
  /** Component or semantic slot trail (e.g. "Scene[s2:funnel-flow] > GildedOctagonPanel > PixelBadge"). */
  breadcrumb: string;
  /** Visible text snippet inside the selected region (trimmed to 120 chars). */
  textSnippet?: string;
  /** Detected PixelIcon or sprite names inside the selection. */
  detectedIcons: string[];
  /** Automatic layout/readability warnings detected inside the box (overflow, safe-zone intrusion). */
  autoDiagnostics: string[];
}

export interface StagePinIssue {
  id: string;
  takeNumber: number;
  takeHash: string;
  storyboardId: string;
  /** Global timeline frame index (0-based). */
  frame: number;
  fps: number;
  timecode: string;
  sceneId: string;
  sceneType: string;
  sceneIndex: number;
  localFrame: number;
  box: StageSelectionBox;
  note: string;
  semantic: SemanticTargetDiagnostic;
  createdAt: string;
}

/**
 * Inspects a live DOM stage element (`[data-mc-video-stage="true"]`) within `box` (percentage coords)
 * and extracts semantic component breadcrumbs, icons, text snippets, and layout overflow diagnostics.
 * Gracefully returns baseline scene metadata in headless/non-DOM environments.
 */
export function inspectSemanticStageRegion(
  stageRootEl: HTMLElement | null,
  box: StageSelectionBox,
  sceneMeta: {
    sceneId: string;
    sceneType: string;
    sceneIndex: number;
    safeBottomRatio?: number;
  }
): SemanticTargetDiagnostic {
  const autoDiagnostics: string[] = [];
  const safeBottom = (sceneMeta.safeBottomRatio ?? 0.12) * 100;
  if (box.yPercent + box.heightPercent > 100 - safeBottom) {
    autoDiagnostics.push(
      `选区侵入底部字幕安全带 (${(box.yPercent + box.heightPercent).toFixed(1)}% > ${(100 - safeBottom).toFixed(1)}%)`
    );
  }

  const basePrefix = `Scene#${String(sceneMeta.sceneIndex + 1).padStart(2, "0")}[${sceneMeta.sceneId}:${sceneMeta.sceneType}]`;
  if (!stageRootEl || typeof window === "undefined") {
    return {
      breadcrumb: basePrefix,
      detectedIcons: [],
      autoDiagnostics,
    };
  }

  const stageRect = stageRootEl.getBoundingClientRect();
  if (stageRect.width < 4 || stageRect.height < 4) {
    return {
      breadcrumb: basePrefix,
      detectedIcons: [],
      autoDiagnostics,
    };
  }

  const selLeft = stageRect.left + (box.xPercent / 100) * stageRect.width;
  const selTop = stageRect.top + (box.yPercent / 100) * stageRect.height;
  const selRight = selLeft + (box.widthPercent / 100) * stageRect.width;
  const selBottom = selTop + (box.heightPercent / 100) * stageRect.height;

  const detectedIcons = new Set<string>();
  const componentTags = new Set<string>();
  const textChunks: string[] = [];
  let overflowCount = 0;

  const candidates = Array.from(stageRootEl.querySelectorAll<HTMLElement>("*"));
  for (const el of candidates) {
    if (el.dataset.mcDirectorOverlay === "true" || el.closest("[data-mc-director-overlay='true']")) {
      continue;
    }
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;

    // Intersection with user marquee selection
    const ix0 = Math.max(selLeft, r.left);
    const iy0 = Math.max(selTop, r.top);
    const ix1 = Math.min(selRight, r.right);
    const iy1 = Math.min(selBottom, r.bottom);
    if (ix1 <= ix0 || iy1 <= iy0) continue;

    const compAttr =
      el.dataset.mcComponent ||
      el.dataset.mcSlot ||
      el.dataset.mcCursorId ||
      (el.tagName === "IMG" ? el.getAttribute("alt") : null);
    if (compAttr) componentTags.add(compAttr);

    if (el.tagName === "IMG") {
      const src = el.getAttribute("src") || "";
      const iconMatch = src.match(/\/([a-z0-9_]+)\.(?:png|webp|svg)$/i);
      if (iconMatch?.[1]) detectedIcons.add(iconMatch[1]);
    }

    // Check leaf text nodes & detect horizontal/vertical text truncation
    if (el.children.length === 0) {
      const txt = (el.textContent || "").trim().replace(/\s+/g, " ");
      if (txt && txt.length <= 90 && !textChunks.includes(txt)) {
        textChunks.push(txt);
      }
      if (el.scrollWidth > el.clientWidth + 4 && el.clientWidth > 16) {
        overflowCount++;
      }
    }
  }

  if (overflowCount > 0) {
    autoDiagnostics.push(`检测到 ${overflowCount} 处文本横向挤压/溢出风险`);
  }

  const tagTrail = Array.from(componentTags).slice(0, 4);
  const breadcrumb =
    tagTrail.length > 0 ? `${basePrefix} > ${tagTrail.join(" > ")}` : basePrefix;
  const textSnippet =
    textChunks.length > 0 ? textChunks.slice(0, 3).join(" | ").slice(0, 120) : undefined;

  return {
    breadcrumb,
    textSnippet,
    detectedIcons: Array.from(detectedIcons).slice(0, 6),
    autoDiagnostics,
  };
}

/**
 * Formats selected `StagePinIssue` annotations into a surgical, decision-ready Markdown + JSON
 * AI Repair Ticket that Claude Code / Cursor / Codex / Antigravity can execute directly.
 */
export function formatStagePinsRepairBrief(
  pins: StagePinIssue[],
  projectTitle: string
): string {
  if (pins.length === 0) return "";
  const sorted = [...pins].sort((a, b) => a.frame - b.frame);
  const lines: string[] = [
    `# VoxelMC 导演台审片返修工单 · ${projectTitle}`,
    `> 共 ${sorted.length} 条空间语义定位批注（修改时请保持现有 scene.id 与手调 DirectorPatch 锚点 ID 不变）：`,
    "",
  ];

  sorted.forEach((pin, idx) => {
    lines.push(
      `### #${idx + 1} [${formatTakeBadge(pin.takeNumber)}·${pin.takeHash.slice(0, 6)}] ${pin.timecode} (全局第 ${pin.frame} 帧 / 分镜内第 ${pin.localFrame} 帧)`
    );
    lines.push(`- **定位节点**: \`${pin.semantic.breadcrumb}\``);
    lines.push(
      `- **画面选区**: \`x=${pin.box.xPercent.toFixed(1)}%, y=${pin.box.yPercent.toFixed(1)}%, w=${pin.box.widthPercent.toFixed(1)}%, h=${pin.box.heightPercent.toFixed(1)}%\``
    );
    if (pin.semantic.textSnippet) {
      lines.push(`- **命中文本**: "${pin.semantic.textSnippet}"`);
    }
    if (pin.semantic.detectedIcons.length > 0) {
      lines.push(`- **命中图标**: \`${pin.semantic.detectedIcons.join("`, `")}\``);
    }
    if (pin.semantic.autoDiagnostics.length > 0) {
      lines.push(`- **自动版式诊断**: ⚠ ${pin.semantic.autoDiagnostics.join("；")}`);
    }
    lines.push(`- **导演修改意见**: **${pin.note}**`);
    lines.push("");
  });

  return lines.join("\n").trim();
}

/**
 * Renders up to 4 Stage-Pin issues onto a crisp Voxel-styled 2x2 visual contact sheet `<canvas>`
 * (no external html2canvas required: draws exact stage coordinates, hit reticle, semantic trail,
 * auto-diagnostics, and director note in crisp high-DPI canvas2d for direct clipboard PNG paste).
 */
export function renderStagePinSheetCanvas(
  pins: StagePinIssue[],
  options: {
    projectTitle: string;
    aspectRatio: string;
  }
): HTMLCanvasElement {
  const page = pins.slice(0, 4);
  const cols = page.length <= 1 ? 1 : 2;
  const rows = page.length <= 2 ? 1 : 2;
  const cardW = 680;
  const cardH = 440;
  const gap = 20;
  const pad = 24;
  const headerH = 58;

  const canvas = document.createElement("canvas");
  canvas.width = pad * 2 + cols * cardW + (cols - 1) * gap;
  canvas.height = pad * 2 + headerH + rows * cardH + (rows - 1) * gap;

  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  // Obsidian studio sheet background
  ctx.fillStyle = "#0B1214";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#2A3E42";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

  // Header plaque
  ctx.fillStyle = "#FFD54F";
  ctx.font = "900 22px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`VOXEL DIRECTOR STAGE-PIN BRIEF · ${options.projectTitle}`, pad, pad + 26);
  ctx.fillStyle = "#8EB2B0";
  ctx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(
    `画幅 ${options.aspectRatio} · 共 ${page.length} 条语义帧钉批注 · 直接粘贴给 AI 即可按组件路径定位修改`,
    pad,
    pad + 48
  );

  const isPortrait = options.aspectRatio === "9:16";

  page.forEach((pin, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x0 = pad + col * (cardW + gap);
    const y0 = pad + headerH + row * (cardH + gap);

    // Card frame
    ctx.fillStyle = "#111C1F";
    ctx.fillRect(x0, y0, cardW, cardH);
    ctx.strokeStyle = "#4EE89B";
    ctx.lineWidth = 2;
    ctx.strokeRect(x0 + 1, y0 + 1, cardW - 2, cardH - 2);

    // Top bar inside card
    ctx.fillStyle = "#18282C";
    ctx.fillRect(x0 + 2, y0 + 2, cardW - 4, 42);
    ctx.fillStyle = "#4EE89B";
    ctx.font = "900 16px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(
      `#${idx + 1}  ${formatTakeBadge(pin.takeNumber)}·${pin.takeHash.slice(0, 6)}  @ ${pin.timecode} (f${pin.frame})`,
      x0 + 14,
      y0 + 28
    );
    ctx.fillStyle = "#FFD54F";
    ctx.font = "700 14px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(`${pin.sceneId} [${pin.sceneType}]`, x0 + cardW - 250, y0 + 28);

    // Left: Stage spatial radar minimap with exact selection reticle & safe zone
    const mapAreaW = 240;
    const mapAreaH = 260;
    const stageW = isPortrait ? 135 : 224;
    const stageH = isPortrait ? 240 : 126;
    const mx = x0 + 16 + Math.round((mapAreaW - stageW) / 2);
    const my = y0 + 60 + Math.round((mapAreaH - stageH) / 2);

    ctx.fillStyle = "#080E10";
    ctx.fillRect(mx, my, stageW, stageH);
    ctx.strokeStyle = "#3A555A";
    ctx.lineWidth = 2;
    ctx.strokeRect(mx, my, stageW, stageH);

    // Grid lines
    ctx.strokeStyle = "rgba(154, 181, 179, 0.14)";
    ctx.lineWidth = 1;
    for (let g = 1; g < 4; g++) {
      ctx.beginPath();
      ctx.moveTo(mx + (stageW * g) / 4, my);
      ctx.lineTo(mx + (stageW * g) / 4, my + stageH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx, my + (stageH * g) / 4);
      ctx.lineTo(mx + stageW, my + (stageH * g) / 4);
      ctx.stroke();
    }

    // Safe bottom zone line
    const safeY = my + stageH * 0.86;
    ctx.strokeStyle = "rgba(255, 213, 79, 0.45)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(mx, safeY);
    ctx.lineTo(mx + stageW, safeY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pin selection box reticle
    const bx = mx + (pin.box.xPercent / 100) * stageW;
    const by = my + (pin.box.yPercent / 100) * stageH;
    const bw = Math.max(8, (pin.box.widthPercent / 100) * stageW);
    const bh = Math.max(8, (pin.box.heightPercent / 100) * stageH);
    ctx.fillStyle = "rgba(239, 83, 80, 0.24)";
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = "#FF5252";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(bx, by, bw, bh);

    // Right: Semantic details & wrapped director note
    const rx = x0 + 272;
    let ry = y0 + 74;
    const maxTextW = cardW - 290;

    const drawWrapped = (text: string, color: string, font: string, maxLines = 3) => {
      ctx.fillStyle = color;
      ctx.font = font;
      const chars = Array.from(text);
      let line = "";
      let linesDrawn = 0;
      for (let c = 0; c < chars.length; c++) {
        const test = line + chars[c];
        if (ctx.measureText(test).width > maxTextW && line.length > 0) {
          ctx.fillText(line, rx, ry);
          ry += 22;
          linesDrawn++;
          line = chars[c];
          if (linesDrawn >= maxLines) {
            line = "";
            break;
          }
        } else {
          line = test;
        }
      }
      if (line && linesDrawn < maxLines) {
        ctx.fillText(line, rx, ry);
        ry += 24;
      }
    };

    drawWrapped(
      `节点: ${pin.semantic.breadcrumb}`,
      "#6BFFEC",
      "700 13.5px ui-monospace, SFMono-Regular, sans-serif",
      2
    );
    if (pin.semantic.textSnippet) {
      drawWrapped(
        `文本: "${pin.semantic.textSnippet}"`,
        "#B8D0CE",
        "500 13px sans-serif",
        2
      );
    }
    if (pin.semantic.autoDiagnostics.length > 0) {
      drawWrapped(
        `诊断: ⚠ ${pin.semantic.autoDiagnostics[0]}`,
        "#FF8A80",
        "700 13px sans-serif",
        2
      );
    }

    ry += 8;
    ctx.fillStyle = "#1B2E28";
    ctx.fillRect(rx - 8, ry - 18, maxTextW + 12, Math.max(88, y0 + cardH - ry - 12));
    ctx.strokeStyle = "#FFD54F";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rx - 8, ry - 18, maxTextW + 12, Math.max(88, y0 + cardH - ry - 12));
    ry += 4;
    drawWrapped(
      `修改意见: ${pin.note}`,
      "#FFF8E1",
      "800 15.5px sans-serif",
      5
    );
  });

  return canvas;
}
