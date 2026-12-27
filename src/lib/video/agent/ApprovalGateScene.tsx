import React from "react";
import { PixelIcon, evaluateSpring } from "../../core";
import type { McBaseProps, MotionTimelineProps } from "../../core";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { KeystrokeOverlay } from "../stage/KeystrokeOverlay";
import { useVideoStage } from "../stage/VideoStage";

export interface ApprovalGateSceneProps extends MotionTimelineProps, McBaseProps {
  variant?: "permission-card" | "autopilot-lever";
  title?: string;
  command?: string;
  riskLevel?: "safe" | "warning" | "high";
  options?: string[];
  selectedOptionIndex?: number;
  decisionFrame?: number;
  decisionKey?: string;
  /** Used by variant="autopilot-lever" */
  modes?: string[];
  fromModeIndex?: number;
  toModeIndex?: number;
  spawnedTasks?: string[];
}

/**
 * Human-in-the-Loop approval gate or Autopilot lever scene.
 * Dark terminal inset uses explicit light text so it remains ultra-crisp on parchment/sandstone themes.
 */
export const ApprovalGateScene: React.FC<ApprovalGateSceneProps> = ({
  variant = "permission-card",
  title = "高风险命令等待人工确认",
  command = "pnpm test --run && git push origin feat/video-v4",
  riskLevel = "warning",
  options = ["1. 仅放行本次", "2. 本会话允许", "3. 拒绝执行"],
  selectedOptionIndex = 0,
  decisionFrame = 44,
  decisionKey = "⏎ Enter",
  modes = ["步步询问", "自动巡航"],
  fromModeIndex = 0,
  toModeIndex = 1,
  spawnedTasks = ["单测回归", "类型检查", "文档同步", "产物构建"],
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? decisionFrame + 24 : (controlledFrame ?? stage.frame);
  const enter = evaluateSpring({ frame: f, fps, damping: 14, stiffness: 215, mass: 0.74 });
  const decided = f >= decisionFrame || staticMode;
  const stampPop = decided
    ? evaluateSpring({ frame: Math.max(0, f - decisionFrame), fps, damping: 11, stiffness: 260, mass: 0.68 })
    : 0;

  if (variant === "autopilot-lever") {
    const knobProgress = evaluateSpring({
      frame: Math.max(0, f - decisionFrame + 6),
      fps,
      damping: 13,
      stiffness: 220,
      mass: 0.75,
    });
    const modeIdx = knobProgress > 0.5 ? toModeIndex : fromModeIndex;

    return (
      <div
        className={className}
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: stage.isPortrait ? 40 : 36,
          ...style,
        }}
      >
        <div
          style={{
            fontSize: stage.isPortrait ? 48 : 50,
            fontWeight: 900,
            color: "var(--mc-text-primary)",
            textShadow: "var(--mc-text-shadow-md)",
          }}
        >
          {title}
        </div>

        {/* Big Beveled Lever Switch */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: stage.isPortrait ? 20 : 34,
            padding: stage.isPortrait ? "24px 28px" : "26px 40px",
            background: "var(--mc-plaque-mid)",
            border: "5px solid var(--mc-plaque-border)",
            boxShadow: "inset 2px 2px 0 var(--mc-plaque-bevel-light), var(--mc-shadow-md)",
          }}
        >
          <span
            style={{
              fontSize: stage.isPortrait ? 32 : 34,
              fontWeight: 900,
              color: modeIdx === 0 ? "var(--mc-gold)" : "var(--mc-text-muted)",
            }}
          >
            {modes[0] ?? "手动"}
          </span>

          <div
            style={{
              position: "relative",
              width: stage.isPortrait ? 190 : 210,
              height: 82,
              background: decided ? "#1D7A4C" : "#3E2626",
              border: "5px solid #0A1011",
              boxShadow: "inset 4px 4px 0 rgba(0,0,0,0.4)",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 6,
                left: 6 + knobProgress * ((stage.isPortrait ? 190 : 210) - 82),
                width: 60,
                height: 60,
                background: decided ? "#4EE89B" : "#EF5350",
                border: "4px solid #0A1011",
                boxShadow: "inset 3px 3px 0 rgba(255,255,255,0.45), 0 0 22px rgba(78,232,155,0.5)",
              }}
            />
          </div>

          <span
            style={{
              fontSize: stage.isPortrait ? 32 : 34,
              fontWeight: 900,
              color: modeIdx === 1 ? "var(--mc-green)" : "var(--mc-text-muted)",
            }}
          >
            {modes[1] ?? "自动"}
          </span>
        </div>

        {/* Fanned-out Task Chips */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: stage.isPortrait ? "repeat(2, 1fr)" : `repeat(${Math.min(4, spawnedTasks.length)}, 1fr)`,
            gap: 18,
            width: "100%",
            maxWidth: stage.isPortrait ? 860 : 1320,
          }}
        >
          {spawnedTasks.map((task, idx) => {
            const tp = evaluateSpring({
              frame: Math.max(0, f - decisionFrame - idx * 4),
              fps,
              damping: 13,
              stiffness: 230,
              mass: 0.7,
            });
            return (
              <div
                key={task}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                  padding: "18px 20px",
                  background: "var(--mc-card-bg)",
                  border: "4px solid #4EE89B",
                  boxShadow: "var(--mc-shadow-sm)",
                  fontSize: stage.isPortrait ? 26 : 24,
                  fontWeight: 900,
                  color: "var(--mc-text-primary)",
                  opacity: decided ? Math.min(1, tp * 1.4) : 0.18,
                  transform: `translateY(${((1 - tp) * 28).toFixed(1)}px) scale(${(0.86 + tp * 0.14).toFixed(3)})`,
                }}
              >
                <PixelIcon name="check" size={26} color="var(--mc-green)" />
                <span>{task}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const riskMeta =
    riskLevel === "high"
      ? { color: "#EF5350", label: "HIGH RISK" }
      : riskLevel === "safe"
        ? { color: "#4EE89B", label: "SAFE" }
        : { color: "#FFD54F", label: "CONFIRM" };

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: stage.isPortrait ? 900 : 1380,
          opacity: Math.min(1, enter * 1.4),
          transform: `translateY(${((1 - enter) * 26).toFixed(1)}px) scale(${(0.95 + enter * 0.05).toFixed(3)})`,
        }}
      >
        <GildedOctagonPanel
          chamfer={16}
          crownGems
          staticMode={staticMode}
          accentColor={decided ? "#4EE89B" : riskMeta.color}
          padding={stage.isPortrait ? "34px 32px" : "36px 46px"}
        >
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 14, marginBottom: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <PixelIcon name={decided ? "site_shield_verified" : "padlock"} size={stage.isPortrait ? 46 : 42} />
              <span style={{ fontSize: stage.isPortrait ? 38 : 36, fontWeight: 900, color: "var(--mc-text-primary)" }}>
                {title}
              </span>
            </div>
            <span
              style={{
                fontFamily: "var(--mc-font-mono)",
                fontSize: stage.isPortrait ? 22 : 19,
                fontWeight: 900,
                padding: "6px 14px",
                background: decided ? "#4EE89B" : riskMeta.color,
                color: "#0A140E",
                border: "3px solid #0A1011",
              }}
            >
              {decided ? "APPROVED" : riskMeta.label}
            </span>
          </div>

          {/* Dark Terminal Command Inset (explicit light colors for daylight themes!) */}
          <div
            style={{
              padding: stage.isPortrait ? "26px 26px" : "28px 34px",
              background: "#090F11",
              color: "#F4F9F7",
              border: `4px solid ${decided ? "#4EE89B" : riskMeta.color}`,
              boxShadow: "inset 3px 3px 0 #040809",
              fontFamily: "var(--mc-font-mono)",
              fontSize: stage.isPortrait ? 28 : 30,
              fontWeight: 700,
              lineHeight: 1.5,
              wordBreak: "break-word",
              marginBottom: 28,
            }}
          >
            <span style={{ color: "#4EE89B", marginRight: 14 }}>$</span>
            {command}
          </div>

          {/* Options Row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: stage.isPortrait ? "1fr" : `repeat(${options.length}, minmax(0, 1fr))`,
              gap: 16,
            }}
          >
            {options.map((opt, idx) => {
              const isSelected = idx === selectedOptionIndex;
              return (
                <div
                  key={opt}
                  style={{
                    padding: stage.isPortrait ? "18px 22px" : "18px 24px",
                    textAlign: "center",
                    fontSize: stage.isPortrait ? 26 : 23,
                    fontWeight: 900,
                    background: isSelected
                      ? decided
                        ? "linear-gradient(180deg, #4EE89B 0%, #24B870 100%)"
                        : "linear-gradient(180deg, #FFD54F 0%, #E0A81C 100%)"
                      : "var(--mc-stone-mid)",
                    color: isSelected ? "#0A140E" : "#FFFFFF",
                    border: `4px solid ${isSelected ? "#0A1011" : "#222628"}`,
                    boxShadow: isSelected
                      ? "inset 3px 3px 0 rgba(255,255,255,0.45), 0 4px 0 #0A1011"
                      : "inset 2px 2px 0 rgba(255,255,255,0.22), inset -2px -2px 0 rgba(0,0,0,0.3)",
                    transform: isSelected && decided ? "scale(1.03)" : "none",
                  }}
                >
                  {isSelected && decided ? "✓ " : ""}
                  {opt}
                </div>
              );
            })}
          </div>
        </GildedOctagonPanel>

        {/* Big Emerald APPROVED Stamp */}
        {decided && (
          <div
            style={{
              position: "absolute",
              right: stage.isPortrait ? 24 : 36,
              top: stage.isPortrait ? -42 : -46,
              padding: "12px 28px",
              background: "#4EE89B",
              color: "#062115",
              border: "5px solid #0A1011",
              boxShadow: "0 0 30px rgba(78,232,155,0.58), 5px 6px 0 #0A1011",
              fontSize: stage.isPortrait ? 30 : 28,
              fontWeight: 900,
              letterSpacing: "0.06em",
              transform: `rotate(-6deg) scale(${(1.4 - Math.min(1, stampPop) * 0.4).toFixed(3)})`,
              opacity: Math.min(1, stampPop * 1.5),
            }}
          >
            ✓ 已授权放行
          </div>
        )}
      </div>

      {/* Physical Keycap Press Feedback placed cleanly below the card */}
      <KeystrokeOverlay
        frame={f}
        fps={fps}
        position="bottom-right"
        style={{
          bottom: stage.isPortrait ? 20 : 12,
          right: stage.isPortrait ? 12 : 24,
        }}
        cues={[
          {
            frame: Math.max(0, decisionFrame - 4),
            holdFrames: Math.round(fps * 1.2),
            keys: [decisionKey],
            label: "授权放行",
            accent: "green",
          },
        ]}
      />
    </div>
  );
};
