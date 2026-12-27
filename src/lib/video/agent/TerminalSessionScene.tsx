import React from "react";
import { PixelIcon, easeOutCubic, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps, RarityTier } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { ItemSlot } from "../../hud/ItemSlot";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { useVideoStage } from "../stage/VideoStage";
import { getTypedText, isCaretVisible } from "../types";

export interface TerminalEntry {
  appearFrame: number;
  kind: "tool" | "info" | "diff-del" | "diff-add" | "error" | "test-pass";
  label?: string;
  text: string;
  badge?: string;
}

export interface TerminalSummaryFooter {
  appearFrame?: number;
  statusText: string;
  metricText?: string;
}

export interface TerminalSessionSceneProps extends MotionTimelineProps, McBaseProps {
  windowTitle?: string;
  shellBadge?: string;
  cwd?: string;
  gitBranch?: string;
  command: string;
  typeStartFrame?: number;
  charsPerSec?: number;
  enterFrame?: number;
  entries: TerminalEntry[];
  summaryFooter?: TerminalSummaryFooter;
}

const CRT_SCREEN_STYLE: React.CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(0deg, rgba(255,255,255,0.024) 0 2px, transparent 2px 4px)",
  backgroundColor: "#070C0E",
  color: "#F4F9F7",
  boxShadow: "inset 4px 4px 0 #030607, inset -2px -2px 0 rgba(154,181,179,0.12)",
};

const PIPELINE_STAGES: Array<{ label: string; icon: CustomIconName; rarity: RarityTier; matchKinds: TerminalEntry["kind"][] }> = [
  { label: "读规范", icon: "map_scroll", rarity: "epic", matchKinds: ["tool"] },
  { label: "扫代码", icon: "search", rarity: "rare", matchKinds: ["tool", "info"] },
  { label: "打补丁", icon: "site_shield_verified", rarity: "legendary", matchKinds: ["diff-del", "diff-add"] },
  { label: "跑测试", icon: "badge_trophy_gold", rarity: "legendary", matchKinds: ["test-pass"] },
];

function entryIcon(entry: TerminalEntry): CustomIconName {
  if (entry.kind === "diff-del") return "dev_bug_beetle";
  if (entry.kind === "diff-add") return "site_shield_verified";
  if (entry.kind === "test-pass") return "badge_trophy_gold";
  if (entry.kind === "error") return "warning";
  const lbl = `${entry.label ?? ""} ${entry.text}`.toLowerCase();
  if (lbl.includes("mcp") || lbl.includes("postgres") || lbl.includes("db")) return "dev_database_stack";
  if (lbl.includes("claude.md") || lbl.includes("rule")) return "map_scroll";
  if (lbl.includes("scan") || lbl.includes("grep")) return "search";
  return "code";
}

/**
 * Tactile VoxelMC Terminal Console.
 * Eliminates empty black voids by pairing a live recessed CRT stream with a 4-stage Voxel ItemSlot
 * pipeline rack and pre-slotted blueprint execution rows that illuminate in sequence.
 */
export const TerminalSessionScene: React.FC<TerminalSessionSceneProps> = ({
  windowTitle = "zsh — ~/payment-service",
  shellBadge = "claude-code · TTY",
  cwd = "~/payment-service",
  gitBranch = "main",
  command,
  typeStartFrame = 8,
  charsPerSec = 22,
  enterFrame = 42,
  entries,
  summaryFooter,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const maxEntryFrame = entries.reduce((m, e) => Math.max(m, e.appearFrame), enterFrame);
  const footerAt = summaryFooter?.appearFrame ?? maxEntryFrame + 12;
  const settled = Math.max(maxEntryFrame + 24, footerAt + 10);
  const f = staticMode ? settled : (controlledFrame ?? stage.frame);

  const windowPop = evaluateSpring({
    frame: f,
    fps,
    damping: 15,
    stiffness: 205,
    mass: 0.78,
  });

  const typed = getTypedText(command, f, fps, charsPerSec, typeStartFrame);
  const submitted = f >= enterFrame || staticMode;
  const caretOn = isCaretVisible(f, fps) && (!submitted || f < enterFrame + 4);
  const enterFlash = f >= enterFrame && f <= enterFrame + 8 && !staticMode;

  const showFooter = Boolean(summaryFooter) && (f >= footerAt || staticMode);
  const footerPop = showFooter
    ? evaluateSpring({ frame: Math.max(0, f - footerAt), fps, damping: 13, stiffness: 240, mass: 0.7 })
    : 0;

  const visibleCount = staticMode ? entries.length : entries.filter((e) => f >= e.appearFrame).length;
  const stageUnlocked = (idx: number): boolean => {
    if (staticMode || showFooter) return true;
    if (idx === 0) return visibleCount >= 1;
    if (idx === 1) return visibleCount >= 2;
    if (idx === 2) return entries.some((e) => e.kind === "diff-add" && f >= e.appearFrame);
    return entries.some((e) => e.kind === "test-pass" && f >= e.appearFrame);
  };

  const unlockedStagesCount = PIPELINE_STAGES.filter((_, i) => stageUnlocked(i)).length;

  const renderPipelineSlot = (st: (typeof PIPELINE_STAGES)[number], idx: number) => {
    const unlocked = stageUnlocked(idx);
    const activeColor = idx >= 2 ? "#4EE89B" : idx === 1 ? "#6BFFEC" : "#FFD54F";
    return (
      <div
        key={st.label}
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: stage.isPortrait ? 8 : 10,
          opacity: unlocked ? 1 : 0.42,
        }}
      >
        <ItemSlot
          size={stage.isPortrait ? 78 : 86}
          selected={unlocked}
          showTooltipOnHover={false}
          item={{
            id: st.label,
            name: st.label,
            icon: st.icon,
            rarity: unlocked ? st.rarity : "common",
          }}
        />
        <span
          style={{
            fontSize: stage.isPortrait ? 19 : 20,
            fontWeight: 900,
            color: unlocked ? activeColor : "var(--mc-text-muted)",
            whiteSpace: "nowrap",
          }}
        >
          {unlocked ? `✓ ${st.label}` : st.label}
        </span>
      </div>
    );
  };

  const renderEntryRow = (entry: TerminalEntry, idx: number) => {
    const visible = f >= entry.appearFrame || staticMode;
    const age = Math.max(0, f - entry.appearFrame);
    const pop = staticMode
      ? 1
      : evaluateSpring({ frame: age, fps, damping: 14, stiffness: 245, mass: 0.68 });
    const landscapeRowFlex: React.CSSProperties = stage.isPortrait ? {} : { flex: 1, minHeight: 0 };

    if (!visible) {
      // Clean pre-slotted blueprint row (eliminates giant empty black void!)
      return (
        <div
          key={`bp-${idx}`}
          style={{
            ...landscapeRowFlex,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: stage.isPortrait ? "16px 20px" : "16px 22px",
            background: "rgba(255,255,255,0.025)",
            border: "2px dashed rgba(154,181,179,0.22)",
            opacity: 0.45,
            boxSizing: "border-box",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <span style={{ color: "#6BFFEC", fontSize: stage.isPortrait ? 22 : 21, fontWeight: 900 }}>○</span>
            <span style={{ color: "#7F9693", fontSize: stage.isPortrait ? 21 : 21, fontWeight: 700 }}>
              {entry.label ? `${entry.label} · awaiting...` : `step 0${idx + 1} · pending...`}
            </span>
          </div>
          <span
            style={{
              width: stage.isPortrait ? 88 : 84,
              height: 14,
              background: "rgba(154,181,179,0.18)",
            }}
          />
        </div>
      );
    }

    if (entry.kind === "diff-del" || entry.kind === "diff-add") {
      const isAdd = entry.kind === "diff-add";
      return (
        <div
          key={`${entry.kind}-${idx}`}
          style={{
            ...landscapeRowFlex,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: stage.isPortrait ? "16px 20px" : "16px 22px",
            background: isAdd ? "rgba(78, 232, 155, 0.2)" : "rgba(239, 83, 80, 0.2)",
            borderLeft: `6px solid ${isAdd ? "#4EE89B" : "#EF5350"}`,
            borderTop: `2px solid ${isAdd ? "rgba(78,232,155,0.38)" : "rgba(239,83,80,0.38)"}`,
            borderRight: `2px solid ${isAdd ? "rgba(78,232,155,0.38)" : "rgba(239,83,80,0.38)"}`,
            borderBottom: `2px solid ${isAdd ? "rgba(78,232,155,0.38)" : "rgba(239,83,80,0.38)"}`,
            color: isAdd ? "#6FF7B4" : "#FF8F8C",
            fontSize: stage.isPortrait ? 23 : 23,
            fontWeight: 900,
            opacity: Math.min(1, pop * 1.45),
            transform: `translateX(${((1 - pop) * 16).toFixed(1)}px)`,
            boxSizing: "border-box",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0, overflow: "hidden" }}>
            <PixelIcon name={entryIcon(entry)} size={32} />
            <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {isAdd ? "+ " : "- "}{entry.text}
            </span>
          </div>
          {entry.badge && (
            <span
              style={{
                flexShrink: 0,
                fontSize: 18,
                fontWeight: 900,
                color: isAdd ? "#062115" : "#FFFFFF",
                background: isAdd ? "#4EE89B" : "#EF5350",
                padding: "4px 12px",
                border: "2px solid #0A1011",
              }}
            >
              {entry.badge}
            </span>
          )}
        </div>
      );
    }

    if (entry.kind === "test-pass") {
      const barT = staticMode ? 1 : easeOutCubic(Math.min(1, age / 20));
      const filledSegs = Math.round(barT * 12);
      return (
        <div
          key={`test-${idx}`}
          style={{
            ...landscapeRowFlex,
            display: "flex",
            flexDirection: stage.isPortrait ? "column" : "row",
            alignItems: stage.isPortrait ? "stretch" : "center",
            justifyContent: "space-between",
            gap: 14,
            padding: stage.isPortrait ? "18px 20px" : "16px 22px",
            background: "rgba(78, 232, 155, 0.16)",
            border: "3px solid #4EE89B",
            opacity: Math.min(1, pop * 1.45),
            transform: `translateY(${((1 - pop) * 10).toFixed(1)}px)`,
            boxSizing: "border-box",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <PixelIcon name="badge_trophy_gold" size={stage.isPortrait ? 36 : 34} />
            <span style={{ color: "#F4F9F7", fontSize: stage.isPortrait ? 25 : 23, fontWeight: 900 }}>
              {entry.text}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ display: "inline-flex", gap: 5, flex: stage.isPortrait ? 1 : undefined }}>
              {Array.from({ length: 12 }, (_, sIdx) => (
                <span
                  key={sIdx}
                  style={{
                    flex: stage.isPortrait ? 1 : undefined,
                    width: stage.isPortrait ? undefined : 18,
                    height: stage.isPortrait ? 22 : 20,
                    background: sIdx < filledSegs ? "#4EE89B" : "#182924",
                    border: "2px solid #0A1011",
                  }}
                />
              ))}
            </div>
            {entry.badge && (
              <span
                style={{
                  fontSize: 19,
                  fontWeight: 900,
                  color: "#062115",
                  background: "#4EE89B",
                  padding: "4px 12px",
                  border: "2px solid #0A1011",
                  flexShrink: 0,
                }}
              >
                {entry.badge}
              </span>
            )}
          </div>
        </div>
      );
    }

    if (entry.kind === "error") {
      return (
        <div
          key={`err-${idx}`}
          style={{
            ...landscapeRowFlex,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: stage.isPortrait ? "16px 20px" : "16px 22px",
            background: "rgba(239, 83, 80, 0.16)",
            border: "3px solid #EF5350",
            opacity: Math.min(1, pop * 1.4),
            boxSizing: "border-box",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
            <PixelIcon name="warning" size={30} />
            <span
              style={{
                color: "#FF8F8C",
                fontSize: 23,
                fontWeight: 900,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {entry.text}
            </span>
          </div>
          {entry.badge && (
            <span
              style={{
                flexShrink: 0,
                fontSize: 18,
                fontWeight: 900,
                color: "#FFFFFF",
                background: "#EF5350",
                padding: "4px 12px",
              }}
            >
              {entry.badge}
            </span>
          )}
        </div>
      );
    }

    // "tool" | "info"
    const isTool = entry.kind === "tool";
    const isDone = age >= 12 || staticMode;
    return (
      <div
        key={`${entry.kind}-${idx}`}
        style={{
          ...landscapeRowFlex,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          padding: stage.isPortrait ? "16px 20px" : "16px 22px",
          background: isTool ? "rgba(107, 255, 236, 0.08)" : "rgba(255,255,255,0.03)",
          borderLeft: isTool ? `6px solid ${isDone ? "#4EE89B" : "#6BFFEC"}` : "5px solid #35494F",
          borderTop: "2px solid rgba(154,181,179,0.16)",
          borderRight: "2px solid rgba(154,181,179,0.16)",
          borderBottom: "2px solid rgba(154,181,179,0.16)",
          opacity: Math.min(1, pop * 1.45),
          transform: `translateX(${((1 - pop) * 14).toFixed(1)}px)`,
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
          <PixelIcon name={entryIcon(entry)} size={32} />
          {entry.label && (
            <span
              style={{
                color: "#FFD54F",
                fontSize: 22,
                fontWeight: 900,
                flexShrink: 0,
              }}
            >
              {entry.label}
            </span>
          )}
          <span
            style={{
              color: "#F4F9F7",
              fontSize: 23,
              fontWeight: 800,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {entry.text}
          </span>
        </div>
        {entry.badge && (
          <span
            style={{
              flexShrink: 0,
              fontSize: 18,
              fontWeight: 900,
              color: isDone ? "#4EE89B" : "#6BFFEC",
              background: isDone ? "rgba(78,232,155,0.16)" : "rgba(107,255,236,0.14)",
              border: `2px solid ${isDone ? "#4EE89B" : "#6BFFEC"}`,
              padding: "4px 12px",
            }}
          >
            {isDone ? `✓ ${entry.badge}` : entry.badge}
          </span>
        )}
      </div>
    );
  };

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: stage.isPortrait ? "center" : "stretch",
        justifyContent: "center",
        boxSizing: "border-box",
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: stage.isPortrait ? undefined : "100%",
          maxWidth: stage.isPortrait ? 980 : "100%",
          display: stage.isPortrait ? undefined : "flex",
          flexDirection: stage.isPortrait ? undefined : "column",
          boxSizing: "border-box",
          opacity: Math.min(1, windowPop * 1.45),
          transform: `translateY(${((1 - windowPop) * 26).toFixed(1)}px) scale(${(0.95 + windowPop * 0.05).toFixed(3)})`,
        }}
      >
        <GildedOctagonPanel
          chamfer={16}
          crownGems
          marquee={showFooter}
          staticMode={staticMode}
          accentColor={showFooter ? "#4EE89B" : "#6BFFEC"}
          height={stage.isPortrait ? undefined : "100%"}
          padding={stage.isPortrait ? "24px 24px" : "24px 28px"}
          style={stage.isPortrait ? undefined : { boxSizing: "border-box" }}
        >
          {/* Console Top Header Bar */}
          <div
            style={{
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
              paddingBottom: stage.isPortrait ? 16 : 14,
              marginBottom: stage.isPortrait ? 18 : 16,
              borderBottom: "3px solid var(--mc-divider)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
              <PixelIcon name="dev_terminal_window" size={stage.isPortrait ? 44 : 46} />
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: stage.isPortrait ? 26 : 26,
                    fontWeight: 900,
                    color: "var(--mc-text-primary)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {windowTitle}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 4 }}>
                  <span style={{ fontFamily: "var(--mc-font-mono)", fontSize: 18, fontWeight: 900, color: "var(--mc-accent)" }}>
                    git:({gitBranch})
                  </span>
                  <span style={{ fontFamily: "var(--mc-font-mono)", fontSize: 18, fontWeight: 800, color: "var(--mc-text-muted)" }}>
                    {cwd}
                  </span>
                </div>
              </div>
            </div>

            <span
              style={{
                flexShrink: 0,
                fontFamily: "var(--mc-font-mono)",
                fontSize: stage.isPortrait ? 18 : 19,
                fontWeight: 900,
                color: "#062115",
                background: showFooter ? "#4EE89B" : "#6BFFEC",
                border: "3px solid #0A1011",
                padding: stage.isPortrait ? "6px 14px" : "8px 16px",
              }}
            >
              {showFooter ? "● DONE" : shellBadge}
            </span>
          </div>

          {stage.isPortrait ? (
            /* Native 9:16 3-Tier Vertical Console Tower */
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              {/* Upper Prompt Well */}
              <div
                style={{
                  ...CRT_SCREEN_STYLE,
                  padding: "24px 26px",
                  border: `4px solid ${submitted ? "#4EE89B" : "#223A40"}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 14,
                  fontFamily: "var(--mc-font-mono)",
                }}
              >
                <div
                  style={{
                    fontSize: 34,
                    fontWeight: 900,
                    lineHeight: 1.35,
                    color: "#F4F9F7",
                    wordBreak: "break-word",
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  <span style={{ color: "#6BFFEC", marginRight: 14 }}>❯</span>
                  <span>{staticMode ? command : typed.visibleText}</span>
                  {caretOn && (
                    <span
                      aria-hidden="true"
                      style={{
                        display: "inline-block",
                        width: 16,
                        height: 34,
                        background: "#FFD54F",
                        marginLeft: 6,
                        verticalAlign: "text-bottom",
                      }}
                    />
                  )}
                </div>
                <span
                  style={{
                    flexShrink: 0,
                    fontSize: 20,
                    fontWeight: 900,
                    padding: "8px 16px",
                    background: enterFlash ? "#FFD54F" : submitted ? "#4EE89B" : "#24363A",
                    color: submitted || enterFlash ? "#062115" : "#9AB5B3",
                    border: "3px solid #0A1011",
                  }}
                >
                  ⏎ RUN
                </span>
              </div>

              {/* Middle 4-Stage Voxel ItemSlot Pipeline Rack (floating in +Z 3D space!) */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto 1fr auto 1fr auto 1fr",
                  alignItems: "center",
                  gap: 6,
                  padding: "18px 16px",
                  background: "rgba(10, 16, 18, 0.78)",
                  border: "3px solid var(--mc-card-border-outer)",
                  boxShadow: "0 16px 28px rgba(0, 0, 0, 0.38)",
                  transform: "translateZ(26px)",
                }}
              >
                {PIPELINE_STAGES.map((st, idx) => (
                  <React.Fragment key={st.label}>
                    {renderPipelineSlot(st, idx)}
                    {idx < PIPELINE_STAGES.length - 1 && (
                      <div
                        aria-hidden="true"
                        style={{
                          height: 6,
                          width: "100%",
                          marginBottom: 26,
                          background: stageUnlocked(idx + 1) ? "#4EE89B" : "#2A393D",
                          border: "1.5px solid #0A1011",
                        }}
                      />
                    )}
                  </React.Fragment>
                ))}
              </div>

              {/* Lower Pre-slotted Obsidian Execution Feed */}
              <div
                style={{
                  ...CRT_SCREEN_STYLE,
                  padding: "22px 22px",
                  border: "4px solid #1C2E33",
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                  fontFamily: "var(--mc-font-mono)",
                }}
              >
                {entries.map((entry, idx) => renderEntryRow(entry, idx))}
              </div>

              {/* Bottom Trophy Summary Footer */}
              {showFooter && summaryFooter && (
                <div
                  style={{
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 14,
                    padding: "20px 26px",
                    background: "linear-gradient(180deg, #1B4A38 0%, #0F2B20 100%)",
                    border: "4px solid #4EE89B",
                    boxShadow: "0 0 28px rgba(78,232,155,0.32), 0 16px 28px rgba(0,0,0,0.45), 0 6px 0 #0A1011",
                    opacity: Math.min(1, footerPop * 1.4),
                    transform: `translateZ(32px) translateY(${((1 - footerPop) * 14).toFixed(1)}px)`,
                    fontFamily: "var(--mc-font-mono)",
                  }}
                >
                  <ParticleBurst
                    triggerKey={`term-done-${footerAt}`}
                    frame={f - footerAt}
                    fps={fps}
                    count={18}
                    spread={170}
                    durationFrames={28}
                    particleSize={10}
                    colorPalette={["#4EE89B", "#FFD54F", "#6BFFEC"]}
                  />
                  <span style={{ color: "#4EE89B", fontSize: 28, fontWeight: 900 }}>
                    {summaryFooter.statusText}
                  </span>
                  {summaryFooter.metricText && (
                    <span
                      style={{
                        color: "#062115",
                        background: "#FFD54F",
                        padding: "6px 16px",
                        border: "3px solid #0A1011",
                        fontSize: 22,
                        fontWeight: 900,
                      }}
                    >
                      {summaryFooter.metricText}
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Native 16:9 Dual-Pane Console (Full-Height Left Pipeline Inspector + Right CRT Stream) */
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: "grid",
                gridTemplateColumns: "364px minmax(0, 1fr)",
                gap: 26,
                alignItems: "stretch",
              }}
            >
              <div
                style={{
                  height: "100%",
                  minHeight: 0,
                  boxSizing: "border-box",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 20,
                  padding: "24px 22px",
                  background: "rgba(10, 16, 18, 0.56)",
                  border: "3px solid var(--mc-card-border-outer)",
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 19,
                      fontWeight: 900,
                      color: "var(--mc-accent)",
                      marginBottom: 20,
                      letterSpacing: "0.04em",
                    }}
                  >
                    AGENT PIPELINE · {visibleCount}/{entries.length}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px 16px" }}>
                    {PIPELINE_STAGES.map((st, idx) => renderPipelineSlot(st, idx))}
                  </div>
                </div>

                {/* Pipeline Telemetry Readout */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    padding: "16px 18px",
                    background: "rgba(7, 12, 14, 0.88)",
                    border: "2px solid #2A3C40",
                    fontFamily: "var(--mc-font-mono)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, fontWeight: 800 }}>
                    <span style={{ color: "#9AB5B3" }}>STAGES LOCKED</span>
                    <span style={{ color: "#6BFFEC", fontWeight: 900 }}>{unlockedStagesCount}/4</span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 5 }}>
                    {Array.from({ length: 8 }, (_, sIdx) => {
                      const lit = sIdx < unlockedStagesCount * 2;
                      return (
                        <span
                          key={sIdx}
                          style={{
                            height: 14,
                            background: lit ? (showFooter ? "#4EE89B" : "#6BFFEC") : "#162428",
                            border: "1.5px solid #0A1011",
                          }}
                        />
                      );
                    })}
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, fontWeight: 800 }}>
                    <span style={{ color: "#9AB5B3" }}>SELF-VERIFY</span>
                    <span style={{ color: showFooter ? "#4EE89B" : "#FFD54F", fontWeight: 900 }}>
                      {showFooter ? "PASSED" : "ACTIVE"}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    padding: "16px 18px",
                    background: "#070C0E",
                    border: `3px solid ${showFooter ? "#4EE89B" : "#2A3C40"}`,
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 18,
                    fontWeight: 900,
                    color: "#C9D8D3",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span>TTY AUTO</span>
                  <span style={{ color: showFooter ? "#4EE89B" : "#6BFFEC", fontWeight: 900 }}>
                    {showFooter ? "✓ VERIFIED" : "● LIVE"}
                  </span>
                </div>
              </div>

              <div
                style={{
                  height: "100%",
                  minHeight: 0,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 14,
                }}
              >
                {/* Prompt Well */}
                <div
                  style={{
                    ...CRT_SCREEN_STYLE,
                    flexShrink: 0,
                    padding: "18px 24px",
                    border: `4px solid ${submitted ? "#4EE89B" : "#223A40"}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 14,
                    fontFamily: "var(--mc-font-mono)",
                  }}
                >
                  <div
                    style={{
                      fontSize: 25,
                      fontWeight: 900,
                      color: "#F4F9F7",
                      flex: 1,
                      minWidth: 0,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    <span style={{ color: "#6BFFEC", marginRight: 12 }}>❯</span>
                    <span>{staticMode ? command : typed.visibleText}</span>
                    {caretOn && (
                      <span
                        aria-hidden="true"
                        style={{
                          display: "inline-block",
                          width: 14,
                          height: 26,
                          background: "#FFD54F",
                          marginLeft: 6,
                          verticalAlign: "text-bottom",
                        }}
                      />
                    )}
                  </div>
                  <span
                    style={{
                      flexShrink: 0,
                      fontSize: 20,
                      fontWeight: 900,
                      padding: "8px 16px",
                      background: enterFlash ? "#FFD54F" : submitted ? "#4EE89B" : "#24363A",
                      color: submitted || enterFlash ? "#062115" : "#9AB5B3",
                      border: "3px solid #0A1011",
                    }}
                  >
                    ⏎ RUN
                  </span>
                </div>

                {/* Pre-slotted Execution Feed */}
                <div
                  style={{
                    ...CRT_SCREEN_STYLE,
                    flex: 1,
                    minHeight: 0,
                    padding: "16px 20px",
                    border: "4px solid #1C2E33",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 10,
                    fontFamily: "var(--mc-font-mono)",
                    boxSizing: "border-box",
                  }}
                >
                  {entries.map((entry, idx) => renderEntryRow(entry, idx))}
                </div>

                {summaryFooter && (
                  <div
                    style={{
                      position: "relative",
                      flexShrink: 0,
                      minHeight: 76,
                      boxSizing: "border-box",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 14,
                      padding: "16px 26px",
                      background: showFooter
                        ? "linear-gradient(180deg, #1B4A38 0%, #0F2B20 100%)"
                        : "linear-gradient(180deg, #131E22 0%, #0B1214 100%)",
                      border: `4px solid ${showFooter ? "#4EE89B" : "#25393E"}`,
                      boxShadow: showFooter ? "0 0 24px rgba(78,232,155,0.28)" : "none",
                      opacity: showFooter ? Math.min(1, footerPop * 1.4) : 0.9,
                      fontFamily: "var(--mc-font-mono)",
                    }}
                  >
                    {showFooter ? (
                      <>
                        <ParticleBurst
                          triggerKey={`term-done-h-${footerAt}`}
                          frame={f - footerAt}
                          fps={fps}
                          count={16}
                          spread={150}
                          durationFrames={26}
                          particleSize={9}
                          colorPalette={["#4EE89B", "#FFD54F", "#6BFFEC"]}
                        />
                        <span style={{ color: "#4EE89B", fontSize: 26, fontWeight: 900 }}>
                          {summaryFooter.statusText}
                        </span>
                        {summaryFooter.metricText && (
                          <span
                            style={{
                              color: "#062115",
                              background: "#FFD54F",
                              padding: "6px 16px",
                              border: "3px solid #0A1011",
                              fontSize: 21,
                              fontWeight: 900,
                            }}
                          >
                            {summaryFooter.metricText}
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <span style={{ color: "#6BFFEC", fontSize: 22, fontWeight: 900 }}>
                          ◎ EXECUTING PIPELINE · {visibleCount}/{entries.length} STEPS
                        </span>
                        <span
                          style={{
                            color: "#FFD54F",
                            background: "rgba(255,213,79,0.12)",
                            padding: "6px 16px",
                            border: "2px solid #FFD54F",
                            fontSize: 18,
                            fontWeight: 900,
                          }}
                        >
                          AUTO-VERIFY ARMED
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </GildedOctagonPanel>
      </div>
    </div>
  );
};
