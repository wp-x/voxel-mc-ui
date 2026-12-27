import React from "react";
import { PixelIcon, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps } from "../../core";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { ActionCursor } from "../stage/ActionCursor";
import { useVideoStage } from "../stage/VideoStage";
import { getTypedText, isCaretVisible } from "../types";

export interface ComposerContextChip {
  label: string;
  kind: "file" | "mcp" | "skill" | "image";
  icon?: CustomIconName;
  enterFrame?: number;
}

export interface AgentComposerSceneProps extends MotionTimelineProps, McBaseProps {
  agentName?: string;
  modelLabel?: string;
  thinkingMode?: boolean;
  contextChips?: ComposerContextChip[];
  promptText: string;
  typeStartFrame?: number;
  charsPerSec?: number;
  sendFrame?: number;
  statusAfterSend?: string;
}

const CHIP_META: Record<
  ComposerContextChip["kind"],
  { color: string; bg: string; tag: string; defaultIcon: CustomIconName }
> = {
  file: { color: "#5AC8FA", bg: "rgba(90, 200, 250, 0.16)", tag: "@FILE", defaultIcon: "file" },
  mcp: { color: "#C59BFF", bg: "rgba(197, 155, 255, 0.18)", tag: "MCP", defaultIcon: "dev_puzzle_plugin" },
  skill: { color: "#FFD54F", bg: "rgba(255, 213, 79, 0.18)", tag: "SKILL", defaultIcon: "alchemy_tome_enchanted" },
  image: { color: "#4EE89B", bg: "rgba(78, 232, 155, 0.16)", tag: "IMG", defaultIcon: "social_camera_pixel" },
};

/**
 * Figurative Prompt & Context Rune Injection scene.
 * Chips physically drop into rune slots before the command types and dispatches via pixel cursor.
 */
export const AgentComposerScene: React.FC<AgentComposerSceneProps> = ({
  agentName = "Claude Code",
  modelLabel = "Opus 4.6 · MAX",
  thinkingMode = true,
  contextChips = [],
  promptText,
  typeStartFrame = 18,
  charsPerSec = 18,
  sendFrame = 86,
  statusAfterSend = "已挂载 3 项上下文并派发 Agent 执行",
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? sendFrame + 16 : (controlledFrame ?? stage.frame);

  const windowPop = evaluateSpring({
    frame: f,
    fps,
    damping: 15,
    stiffness: 195,
    mass: 0.78,
  });

  const typed = getTypedText(promptText, f, fps, charsPerSec, typeStartFrame);
  const caretOn = isCaretVisible(f, fps) && f < sendFrame;
  const sent = f >= sendFrame || staticMode;
  const sendBounce = sent
    ? evaluateSpring({ frame: Math.max(0, f - sendFrame), fps, damping: 12, stiffness: 250, mass: 0.7 })
    : 0;
  const btnPress = f >= sendFrame - 2 && f <= sendFrame + 5 && !staticMode;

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
        gap: stage.isPortrait ? 30 : 28,
        ...style,
      }}
    >
      {/* Top Status Eyebrow */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "10px 24px",
          background: "var(--mc-plaque-mid)",
          border: "4px solid var(--mc-plaque-border)",
          boxShadow: "inset 2px 2px 0 var(--mc-plaque-bevel-light), var(--mc-shadow-sm)",
        }}
      >
        <PixelIcon name="dev_ai_spark_core" size={stage.isPortrait ? 36 : 32} />
        <span
          style={{
            fontSize: stage.isPortrait ? 28 : 24,
            fontWeight: 900,
            color: "var(--mc-text-primary)",
          }}
        >
          {agentName}
        </span>
        <span
          style={{
            fontFamily: "var(--mc-font-mono)",
            fontSize: stage.isPortrait ? 22 : 19,
            fontWeight: 900,
            padding: "4px 12px",
            background: thinkingMode ? "#4B346C" : "#0A1011",
            color: thinkingMode ? "#FFD54F" : "#6BFFEC",
            border: `2px solid ${thinkingMode ? "#C59BFF" : "#6BFFEC"}`,
          }}
        >
          {thinkingMode ? `✦ ${modelLabel}` : modelLabel}
        </span>
      </div>

      {/* Main Composer Console */}
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: stage.isPortrait ? 920 : 1460,
          opacity: Math.min(1, windowPop * 1.4),
          transform: `translateY(${((1 - windowPop) * 32).toFixed(1)}px) scale(${(0.95 + windowPop * 0.05).toFixed(3)})`,
        }}
      >
        <GildedOctagonPanel
          chamfer={16}
          crownGems={thinkingMode}
          marquee={thinkingMode}
          staticMode={staticMode}
          accentColor={sent ? "#4EE89B" : thinkingMode ? "#C59BFF" : "#FFD54F"}
          padding={stage.isPortrait ? "34px 32px" : "36px 46px"}
        >
          {/* Context Rune Slots */}
          {contextChips.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <div
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: stage.isPortrait ? 20 : 18,
                  fontWeight: 800,
                  color: "var(--mc-text-muted)",
                  letterSpacing: "0.08em",
                  marginBottom: 14,
                }}
              >
                上下文物品槽 · CONTEXT RUNES ({contextChips.length})
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: stage.isPortrait ? 14 : 16 }}>
                {contextChips.map((chip, idx) => {
                  const enterAt = chip.enterFrame ?? idx * 7;
                  const chipPop = evaluateSpring({
                    frame: Math.max(0, f - enterAt),
                    fps,
                    damping: 12,
                    stiffness: 250,
                    mass: 0.68,
                  });
                  const meta = CHIP_META[chip.kind];
                  return (
                    <div
                      key={`${chip.label}-${idx}`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 12,
                        padding: stage.isPortrait ? "10px 18px" : "10px 20px",
                        background: "#0B1113",
                        border: `3px solid ${meta.color}`,
                        boxShadow: `inset 0 0 12px ${meta.bg}, 3px 3px 0 #0A1011`,
                        opacity: f >= enterAt || staticMode ? Math.min(1, chipPop * 1.6) : 0,
                        transform: `translateY(${((1 - chipPop) * -22).toFixed(1)}px) scale(${(0.76 + chipPop * 0.24).toFixed(3)})`,
                      }}
                    >
                      <PixelIcon name={chip.icon ?? meta.defaultIcon} size={stage.isPortrait ? 34 : 30} />
                      <span
                        style={{
                          fontFamily: "var(--mc-font-mono)",
                          fontSize: stage.isPortrait ? 18 : 15,
                          fontWeight: 900,
                          color: meta.color,
                          padding: "2px 6px",
                          background: meta.bg,
                        }}
                      >
                        {meta.tag}
                      </span>
                      <span
                        style={{
                          fontFamily: "var(--mc-font-mono)",
                          fontSize: stage.isPortrait ? 24 : 21,
                          fontWeight: 800,
                          color: "#F4F9F7",
                        }}
                      >
                        {chip.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recessed Dark Obsidian Prompt Box (explicit light ink for daylight themes!) */}
          <div
            style={{
              position: "relative",
              minHeight: stage.isPortrait ? 260 : 196,
              padding: stage.isPortrait ? "28px 28px" : "30px 36px",
              background: "#090F11",
              color: "#F4F9F7",
              border: `4px solid ${sent ? "#4EE89B" : "#1D2A2E"}`,
              boxShadow: sent
                ? "inset 3px 3px 0 #040809, 0 0 24px rgba(78, 232, 155, 0.28)"
                : "inset 4px 4px 0 #040809, inset -2px -2px 0 rgba(154, 181, 179, 0.16)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 24,
            }}
          >
            <div
              style={{
                fontSize: stage.isPortrait ? 40 : 42,
                fontWeight: 800,
                lineHeight: 1.42,
                color: "#F4F9F7",
                minHeight: stage.isPortrait ? 112 : 96,
              }}
            >
              <span style={{ color: "#4EE89B", fontFamily: "var(--mc-font-mono)", marginRight: 14 }}>
                ❯
              </span>
              {typed.visibleText}
              {caretOn && (
                <span
                  aria-hidden="true"
                  style={{
                    display: "inline-block",
                    width: 18,
                    height: 40,
                    background: "#FFD54F",
                    marginLeft: 6,
                    verticalAlign: "text-bottom",
                  }}
                />
              )}
            </div>

            {/* Bottom Controls Bar */}
            <div
              style={{
                display: "flex",
                flexDirection: stage.isPortrait ? "column" : "row",
                alignItems: stage.isPortrait ? "stretch" : "center",
                justifyContent: "space-between",
                gap: 16,
                paddingTop: 18,
                borderTop: "2px solid rgba(154, 181, 179, 0.22)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: stage.isPortrait ? 20 : 18,
                    fontWeight: 800,
                    padding: "6px 14px",
                    background: thinkingMode ? "rgba(197, 155, 255, 0.2)" : "rgba(255,255,255,0.06)",
                    color: thinkingMode ? "#C59BFF" : "#8EA5A1",
                    border: `2px solid ${thinkingMode ? "#C59BFF" : "#384A4E"}`,
                  }}
                >
                  {thinkingMode ? "深度思考: ON" : "标准模式"}
                </span>
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: stage.isPortrait ? 20 : 18,
                    color: "#8EA5A1",
                    fontWeight: 700,
                  }}
                >
                  权限: 按步确认
                </span>
              </div>

              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 12,
                  padding: stage.isPortrait ? "16px 32px" : "14px 30px",
                  background: sent
                    ? "linear-gradient(180deg, #4EE89B 0%, #24B870 100%)"
                    : "linear-gradient(180deg, #FFD54F 0%, #E0A81C 100%)",
                  color: "#0A140E",
                  border: "4px solid #0A1011",
                  boxShadow: btnPress
                    ? "inset 3px 3px 0 rgba(0,0,0,0.28)"
                    : "inset 3px 3px 0 rgba(255,255,255,0.45), inset -3px -3px 0 rgba(0,0,0,0.24), 0 5px 0 #0A1011",
                  transform: btnPress ? "translateY(3px)" : "translateY(0)",
                  fontSize: stage.isPortrait ? 28 : 24,
                  fontWeight: 900,
                }}
              >
                <PixelIcon name={sent ? "check" : "play"} size={stage.isPortrait ? 28 : 24} color="#0A140E" />
                <span>{sent ? "已派发执行" : "执行指令 ⏎"}</span>
              </div>
            </div>
          </div>

          {/* Dispatched Confirmation Strip */}
          {sent && (
            <div
              style={{
                marginTop: 22,
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "14px 22px",
                background: "rgba(78, 232, 155, 0.16)",
                border: "3px solid #4EE89B",
                opacity: Math.min(1, sendBounce * 1.4),
                transform: `translateY(${((1 - sendBounce) * 14).toFixed(1)}px)`,
              }}
            >
              <PixelIcon name="dev_rocket_launch" size={32} />
              <span
                style={{
                  fontSize: stage.isPortrait ? 26 : 23,
                  fontWeight: 900,
                  color: "var(--mc-green)",
                }}
              >
                {statusAfterSend}
              </span>
            </div>
          )}
        </GildedOctagonPanel>
      </div>

      {/* Animated Demonstration Cursor clicking the Send Button corner cleanly */}
      <ActionCursor
        frame={f}
        fps={fps}
        waypoints={
          stage.isPortrait
            ? [
                { frame: Math.max(8, sendFrame - 28), xPercent: 32, yPercent: 56 },
                { frame: sendFrame, xPercent: 74, yPercent: 60, click: true, label: "发送指令", accent: "green" },
              ]
            : [
                { frame: Math.max(8, sendFrame - 28), xPercent: 50, yPercent: 48 },
                { frame: sendFrame, xPercent: 86, yPercent: 66, click: true, label: "派发 Agent", accent: "green" },
              ]
        }
      />
    </div>
  );
};
