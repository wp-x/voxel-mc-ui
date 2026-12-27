import React from "react";
import { MC_HIGHLIGHT_COLORS, PixelIcon, easeOutCubic, evaluateSpring } from "../../core";
import type { CustomIconName, HighlightColor, McBaseProps, MotionTimelineProps } from "../../core";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { PixelCardFrame } from "../../surfaces/PixelCardFrame";
import { useVideoStage } from "../stage/VideoStage";

export interface DiffLineItem {
  kind: "add" | "del" | "ctx";
  text: string;
}

export interface DiffSummaryCard {
  icon?: CustomIconName;
  title: string;
  detail: string;
}

export interface DiffToOutcomeSceneProps extends MotionTimelineProps, McBaseProps {
  filename: string;
  diffLines: DiffLineItem[];
  collapseFrame?: number;
  summaryCards: DiffSummaryCard[];
  testsPassed?: { current: number; total: number };
  previewBlocks?: Array<{ label: string; accent: HighlightColor }>;
}

/**
 * Code-change explainer scene:
 * Phase 1 scrolls raw diff fast to convey engineering scale (explicit light ink on dark inset).
 * Phase 2 collapses diff into 3 human-readable outcome plaques + live test pass counter.
 */
export const DiffToOutcomeScene: React.FC<DiffToOutcomeSceneProps> = ({
  filename,
  diffLines,
  collapseFrame = 56,
  summaryCards,
  testsPassed = { current: 248, total: 248 },
  previewBlocks = [],
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? collapseFrame + 48 : (controlledFrame ?? stage.frame);

  const isOutcome = f >= collapseFrame || staticMode;
  const scrollRatio = Math.max(0, Math.min(1, f / Math.max(1, collapseFrame)));
  const scrollPx = Math.round(scrollRatio * Math.max(0, diffLines.length * 46 - 300));
  const outcomePop = isOutcome
    ? evaluateSpring({ frame: Math.max(0, f - collapseFrame), fps, damping: 14, stiffness: 215, mass: 0.74 })
    : 0;
  const countProgress = isOutcome ? easeOutCubic(Math.min(1, (f - collapseFrame) / 34)) : 0;
  const displayPass = Math.round(testsPassed.current * (staticMode ? 1 : countProgress));

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        gap: stage.isPortrait ? 28 : 30,
        ...style,
      }}
    >
      {!isOutcome ? (
        <div style={{ width: "100%", maxWidth: stage.isPortrait ? 920 : 1480 }}>
          <PixelCardFrame
            mode="standard"
            padding={0}
            header={
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <PixelIcon name="code" size={28} color="var(--mc-cyan)" />
                  <span style={{ fontFamily: "var(--mc-font-mono)", fontSize: stage.isPortrait ? 24 : 23, fontWeight: 900 }}>
                    {filename}
                  </span>
                </div>
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: stage.isPortrait ? 20 : 19,
                    fontWeight: 900,
                    color: "#4EE89B",
                    background: "#0B1914",
                    padding: "4px 12px",
                    border: "2px solid #4EE89B",
                  }}
                >
                  DIFF · {diffLines.length} LINES
                </span>
              </div>
            }
          >
            {/* Dark diff waterfall window */}
            <div
              style={{
                position: "relative",
                height: stage.isPortrait ? 660 : 520,
                background: "#090F11",
                color: "#F4F9F7",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  transform: `translateY(-${scrollPx}px)`,
                  padding: "20px 26px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                }}
              >
                {diffLines.map((line, i) => {
                  const bg =
                    line.kind === "add"
                      ? "rgba(78, 232, 155, 0.14)"
                      : line.kind === "del"
                        ? "rgba(239, 83, 80, 0.14)"
                        : "transparent";
                  const fg =
                    line.kind === "add"
                      ? "#6FF7B4"
                      : line.kind === "del"
                        ? "#FF8F8C"
                        : "#A7B8B5";
                  const sign = line.kind === "add" ? "+" : line.kind === "del" ? "-" : " ";
                  return (
                    <div
                      key={i}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "56px 28px minmax(0, 1fr)",
                        alignItems: "center",
                        padding: "5px 12px",
                        background: bg,
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: stage.isPortrait ? 22 : 24,
                        fontWeight: 700,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        color: fg,
                      }}
                    >
                      <span style={{ color: "#5E7370" }}>{String(i + 1).padStart(3, "0")}</span>
                      <span>{sign}</span>
                      <span>{line.text}</span>
                    </div>
                  );
                })}
              </div>
              <div
                style={{
                  position: "absolute",
                  bottom: 24,
                  left: "50%",
                  transform: "translateX(-50%)",
                  padding: "10px 26px",
                  background: "#FFD54F",
                  color: "#141004",
                  border: "4px solid #0A1011",
                  fontSize: stage.isPortrait ? 26 : 24,
                  fontWeight: 900,
                }}
              >
                没人愿意逐行看 Diff → 正在浓缩成结论
              </div>
            </div>
          </PixelCardFrame>
        </div>
      ) : (
        <div
          style={{
            width: "100%",
            maxWidth: stage.isPortrait ? 920 : 1500,
            display: "flex",
            flexDirection: "column",
            gap: stage.isPortrait ? 26 : 28,
            opacity: Math.min(1, outcomePop * 1.4),
            transform: `translateY(${((1 - outcomePop) * 32).toFixed(1)}px) scale(${(0.95 + outcomePop * 0.05).toFixed(3)})`,
          }}
        >
          {/* Header with huge test-pass counter */}
          <GildedOctagonPanel
            chamfer={14}
            crownGems
            accentColor="#4EE89B"
            staticMode={staticMode}
            padding={stage.isPortrait ? "26px 28px" : "24px 38px"}
          >
            <div
              style={{
                display: "flex",
                flexDirection: stage.isPortrait ? "column" : "row",
                alignItems: stage.isPortrait ? "flex-start" : "center",
                justifyContent: "space-between",
                gap: 20,
              }}
            >
              <div>
                <div style={{ fontFamily: "var(--mc-font-mono)", fontSize: stage.isPortrait ? 20 : 18, color: "var(--mc-green)", fontWeight: 900 }}>
                  改动已验证 · VERIFIED OUTCOME
                </div>
                <div style={{ fontSize: stage.isPortrait ? 40 : 42, fontWeight: 900, color: "var(--mc-text-primary)", marginTop: 6 }}>
                  {filename}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                <span
                  style={{
                    fontFamily: "var(--mc-font-numeral)",
                    fontVariantNumeric: "tabular-nums",
                    fontSize: stage.isPortrait ? 72 : 80,
                    fontWeight: 900,
                    lineHeight: 1,
                    color: "var(--mc-green)",
                    textShadow: "0 0 24px rgba(78,232,155,0.4)",
                  }}
                >
                  {displayPass}
                </span>
                <span
                  style={{
                    fontFamily: "var(--mc-font-numeral)",
                    fontSize: stage.isPortrait ? 30 : 32,
                    fontWeight: 900,
                    color: "var(--mc-text-secondary)",
                  }}
                >
                  / {testsPassed.total} PASS
                </span>
              </div>
            </div>
          </GildedOctagonPanel>

          {/* 3 Human-Readable Outcome Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: stage.isPortrait ? "1fr" : `repeat(${Math.min(3, summaryCards.length)}, minmax(0, 1fr))`,
              gap: stage.isPortrait ? 18 : 22,
            }}
          >
            {summaryCards.map((card, idx) => {
              const cp = evaluateSpring({
                frame: Math.max(0, f - collapseFrame - idx * 5),
                fps,
                damping: 14,
                stiffness: 225,
                mass: 0.72,
              });
              return (
                <div
                  key={card.title}
                  style={{
                    opacity: Math.min(1, cp * 1.4),
                    transform: `translateY(${((1 - cp) * 20).toFixed(1)}px)`,
                  }}
                >
                  <PixelCardFrame mode="emerald" padding={stage.isPortrait ? "22px 24px" : "26px 26px"} style={{ height: "100%" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                      <PixelIcon name={card.icon ?? "check"} size={36} />
                      <span style={{ fontSize: stage.isPortrait ? 28 : 26, fontWeight: 900, color: "#F4F9F7" }}>
                        {card.title}
                      </span>
                    </div>
                    <div style={{ fontSize: stage.isPortrait ? 24 : 22, lineHeight: 1.45, color: "#CBE5D7", fontWeight: 700 }}>
                      {card.detail}
                    </div>
                  </PixelCardFrame>
                </div>
              );
            })}
          </div>

          {/* Optional mini block-assembled output preview strip */}
          {previewBlocks.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 14, justifyContent: "center" }}>
              {previewBlocks.map((blk) => {
                const c = MC_HIGHLIGHT_COLORS[blk.accent].color;
                return (
                  <span
                    key={blk.label}
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: stage.isPortrait ? 22 : 20,
                      fontWeight: 900,
                      padding: "8px 18px",
                      background: "var(--mc-bg-sunken)",
                      color: c,
                      border: `3px solid ${c}`,
                    }}
                  >
                    ■ {blk.label}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
