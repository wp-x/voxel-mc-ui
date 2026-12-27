import React from "react";
import { MC_HIGHLIGHT_COLORS, PixelIcon, evaluateSpring } from "../../core";
import type { CustomIconName, HighlightColor, McBaseProps, MotionTimelineProps } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { PixelCardFrame } from "../../surfaces/PixelCardFrame";
import { useVideoStage } from "../stage/VideoStage";

export interface SubagentWorkerItem {
  id: string;
  role: string;
  avatarIcon?: CustomIconName;
  task: string;
  targetFile?: string;
  completeFrame: number;
  accent?: HighlightColor;
}

export interface SubagentChorusSceneProps extends MotionTimelineProps, McBaseProps {
  masterTask: string;
  workers: SubagentWorkerItem[];
  mergeFrame?: number;
  deliverable: {
    title: string;
    subtitle: string;
    icon?: CustomIconName;
    stats: Array<{ label: string; value: string }>;
  };
}

/**
 * Multi-Agent Swarm Chorus:
 * 1) Master task fans out to parallel worker cards ticking segmented progress bars.
 * 2) Once finished, all workers collapse toward center and synthesize into one gilded deliverable card.
 */
export const SubagentChorusScene: React.FC<SubagentChorusSceneProps> = ({
  masterTask,
  workers,
  mergeFrame = 78,
  deliverable,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? mergeFrame + 28 : (controlledFrame ?? stage.frame);

  const merging = f >= mergeFrame - 10;
  const collapse = merging
    ? evaluateSpring({ frame: Math.max(0, f - (mergeFrame - 10)), fps, damping: 16, stiffness: 190, mass: 0.8 })
    : 0;
  const showArtifact = f >= mergeFrame || staticMode;
  const artifactPop = showArtifact
    ? evaluateSpring({ frame: Math.max(0, f - mergeFrame), fps, damping: 12, stiffness: 235, mass: 0.72 })
    : 0;

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: stage.isPortrait ? 28 : 30,
        ...style,
      }}
    >
      {/* Master Task Banner */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: stage.isPortrait ? "14px 26px" : "14px 32px",
          background: "var(--mc-plaque-mid)",
          border: "4px solid var(--mc-plaque-border)",
          boxShadow: "inset 2px 2px 0 var(--mc-plaque-bevel-light), var(--mc-shadow-sm)",
          opacity: showArtifact ? 0.52 : 1,
        }}
      >
        <PixelIcon name="dev_git_branch" size={stage.isPortrait ? 34 : 32} />
        <span
          style={{
            fontSize: stage.isPortrait ? 28 : 26,
            fontWeight: 900,
            color: "var(--mc-text-primary)",
          }}
        >
          主任务：{masterTask}
        </span>
      </div>

      {/* Parallel Worker Grid (collapses on merge) */}
      {!showArtifact && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: stage.isPortrait ? "1fr" : "repeat(2, minmax(0, 1fr))",
            gap: stage.isPortrait ? 18 : 24,
            width: "100%",
            maxWidth: stage.isPortrait ? 900 : 1460,
            opacity: Math.max(0, 1 - collapse * 1.15),
            transform: `scale(${(1 - collapse * 0.24).toFixed(3)})`,
          }}
        >
          {workers.map((worker, idx) => {
            const startAt = idx * 6;
            const prog = Math.max(
              0,
              Math.min(1, (f - startAt) / Math.max(1, worker.completeFrame - startAt))
            );
            const done = f >= worker.completeFrame;
            const accent = MC_HIGHLIGHT_COLORS[worker.accent ?? "cyan"].color;
            const filledSegs = Math.round(prog * 12);

            return (
              <PixelCardFrame
                key={worker.id}
                mode={done ? "emerald" : "standard"}
                padding={stage.isPortrait ? "20px 22px" : "24px 28px"}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, marginBottom: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <PixelIcon name={worker.avatarIcon ?? "avatar_mage"} size={stage.isPortrait ? 48 : 52} />
                    <div>
                      <div style={{ fontSize: stage.isPortrait ? 26 : 26, fontWeight: 900, color: done ? "#F4F9F7" : "var(--mc-text-primary)" }}>
                        {worker.role}
                      </div>
                      {worker.targetFile && (
                        <div style={{ fontFamily: "var(--mc-font-mono)", fontSize: stage.isPortrait ? 18 : 17, color: done ? "#8AF7C2" : accent }}>
                          {worker.targetFile}
                        </div>
                      )}
                    </div>
                  </div>
                  <span
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: stage.isPortrait ? 20 : 18,
                      fontWeight: 900,
                      padding: "5px 12px",
                      background: done ? "#4EE89B" : "var(--mc-bg-sunken)",
                      color: done ? "#062115" : accent,
                      border: `2px solid ${done ? "#0A1011" : accent}`,
                    }}
                  >
                    {done ? "✓ DONE" : `${Math.round(prog * 100)}%`}
                  </span>
                </div>

                <div style={{ fontSize: stage.isPortrait ? 24 : 22, color: done ? "#CBE5D7" : "var(--mc-text-secondary)", fontWeight: 700, marginBottom: 16 }}>
                  {worker.task}
                </div>

                {/* Deterministic 12-segment pixel progress bar */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 5 }}>
                  {Array.from({ length: 12 }, (_, sIdx) => (
                    <span
                      key={sIdx}
                      style={{
                        height: stage.isPortrait ? 18 : 20,
                        background:
                          sIdx < filledSegs
                            ? done
                              ? "#4EE89B"
                              : accent
                            : "var(--mc-bg-sunken)",
                        border: "2px solid #0A1011",
                      }}
                    />
                  ))}
                </div>
              </PixelCardFrame>
            );
          })}
        </div>
      )}

      {/* Synthesized Deliverable Artifact */}
      {showArtifact && (
        <div
          style={{
            position: "relative",
            width: "100%",
            maxWidth: stage.isPortrait ? 900 : 1180,
            opacity: Math.min(1, artifactPop * 1.4),
            transform: `scale(${(0.76 + artifactPop * 0.24).toFixed(3)})`,
          }}
        >
          <ParticleBurst
            triggerKey={mergeFrame}
            frame={f - mergeFrame}
            fps={fps}
            count={22}
            spread={220}
            durationFrames={34}
            particleSize={11}
            colorPalette={["#FFD54F", "#4EE89B", "#6BFFEC", "#C59BFF"]}
          />
          <GildedOctagonPanel
            chamfer={18}
            crownGems
            marquee
            staticMode={staticMode}
            accentColor="#FFD54F"
            padding={stage.isPortrait ? "42px 36px" : "44px 56px"}
          >
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 22 }}>
              <PixelIcon name={deliverable.icon ?? "block_crafting_table"} size={stage.isPortrait ? 92 : 96} />
              <div
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: stage.isPortrait ? 22 : 20,
                  fontWeight: 900,
                  letterSpacing: "0.1em",
                  padding: "6px 18px",
                  background: "#4EE89B",
                  color: "#062115",
                  border: "3px solid #0A1011",
                }}
              >
                {workers.length} AGENT 并行合成完毕
              </div>
              <div
                style={{
                  fontSize: stage.isPortrait ? 52 : 54,
                  fontWeight: 900,
                  color: "var(--mc-text-primary)",
                  textShadow: "var(--mc-text-shadow-lg)",
                }}
              >
                {deliverable.title}
              </div>
              <div style={{ fontSize: stage.isPortrait ? 28 : 26, color: "var(--mc-text-secondary)", fontWeight: 700 }}>
                {deliverable.subtitle}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: stage.isPortrait
                    ? "1fr"
                    : `repeat(${Math.min(3, deliverable.stats.length)}, minmax(0, 1fr))`,
                  gap: 18,
                  width: "100%",
                  marginTop: 10,
                }}
              >
                {deliverable.stats.map((st) => (
                  <div
                    key={st.label}
                    style={{
                      padding: "18px 20px",
                      background: "var(--mc-bg-sunken)",
                      border: "3px solid var(--mc-accent)",
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "var(--mc-font-numeral)",
                        fontSize: stage.isPortrait ? 44 : 42,
                        fontWeight: 900,
                        color: "var(--mc-gold)",
                      }}
                    >
                      {st.value}
                    </div>
                    <div style={{ fontSize: stage.isPortrait ? 22 : 20, color: "var(--mc-text-secondary)", marginTop: 6, fontWeight: 800 }}>
                      {st.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </GildedOctagonPanel>
        </div>
      )}
    </div>
  );
};
