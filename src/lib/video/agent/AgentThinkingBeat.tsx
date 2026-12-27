import React from "react";
import { PixelIcon, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps } from "../../core";
import { PixelPlaque } from "../../surfaces/PixelPlaque";
import { useVideoStage } from "../stage/VideoStage";

export interface ThoughtNodeItem {
  id: string;
  icon?: CustomIconName;
  text: string;
  revealFrame?: number;
}

export interface AgentThinkingBeatProps extends MotionTimelineProps, McBaseProps {
  modelLabel?: string;
  thoughtNodes?: ThoughtNodeItem[];
  targetDurationSec?: number;
  targetTokens?: number;
  durationFrames?: number;
}

/**
 * Quiet, high-impact reasoning beat between prompt dispatch and tool execution.
 * Avoids noisy spinners: uses a sculpted pulsing pixel core and sequential thought plaques.
 */
export const AgentThinkingBeat: React.FC<AgentThinkingBeatProps> = ({
  modelLabel = "深度推理规划中",
  thoughtNodes = [],
  targetDurationSec = 3.2,
  targetTokens = 1480,
  durationFrames = 90,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? durationFrames : (controlledFrame ?? stage.frame);
  const progress = Math.max(0, Math.min(1, f / Math.max(1, durationFrames)));

  const pulse = staticMode ? 1 : 0.88 + 0.12 * Math.sin((f / fps) * 6.5);
  const ringStep = Math.floor((f / Math.max(1, fps)) * 4) % 4;
  const curSec = (targetDurationSec * progress).toFixed(1);
  const curTokens = Math.round(targetTokens * progress);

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
        gap: stage.isPortrait ? 44 : 38,
        ...style,
      }}
    >
      {/* Central Sculpted Thinking Core */}
      <div
        style={{
          position: "relative",
          width: stage.isPortrait ? 280 : 250,
          height: stage.isPortrait ? 280 : 250,
          display: "grid",
          placeItems: "center",
        }}
      >
        {[0, 1, 2].map((ring) => {
          const ringSize = (stage.isPortrait ? 186 : 168) + ring * 44;
          const active = ringStep === ring || staticMode;
          return (
            <div
              key={ring}
              aria-hidden="true"
              style={{
                position: "absolute",
                width: ringSize,
                height: ringSize,
                border: `${active ? 5 : 3}px solid ${active ? "#C59BFF" : "rgba(197, 155, 255, 0.3)"}`,
                clipPath:
                  "polygon(22px 0, calc(100% - 22px) 0, 100% 22px, 100% calc(100% - 22px), calc(100% - 22px) 100%, 22px 100%, 0 calc(100% - 22px), 0 22px)",
                transform: `scale(${(active ? 1.03 : 0.98).toFixed(3)})`,
                boxShadow: active ? "0 0 28px rgba(197, 155, 255, 0.42)" : "none",
              }}
            />
          );
        })}

        <div
          style={{
            width: stage.isPortrait ? 148 : 134,
            height: stage.isPortrait ? 148 : 134,
            background: "linear-gradient(180deg, #4B346C 0%, #27193C 100%)",
            border: "5px solid #FFD54F",
            boxShadow: "0 0 34px rgba(197, 155, 255, 0.55), var(--mc-shadow-md)",
            display: "grid",
            placeItems: "center",
            clipPath:
              "polygon(18px 0, calc(100% - 18px) 0, 100% 18px, 100% calc(100% - 18px), calc(100% - 18px) 100%, 18px 100%, 0 calc(100% - 18px), 0 18px)",
            transform: `scale(${pulse.toFixed(3)})`,
          }}
        >
          <PixelIcon name="dev_ai_spark_core" size={stage.isPortrait ? 86 : 78} />
        </div>
      </div>

      {/* Telemetry Readout */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <div
          style={{
            fontSize: stage.isPortrait ? 46 : 44,
            fontWeight: 900,
            color: "var(--mc-text-primary)",
            textShadow: "var(--mc-text-shadow-md)",
          }}
        >
          {modelLabel}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap", justifyContent: "center" }}>
          <span
            style={{
              fontFamily: "var(--mc-font-numeral)",
              fontVariantNumeric: "tabular-nums",
              fontSize: stage.isPortrait ? 28 : 24,
              fontWeight: 900,
              padding: "6px 18px",
              background: "#1B1528",
              color: "#FFD54F",
              border: "3px solid #C59BFF",
            }}
          >
            思考耗时 {curSec}s
          </span>
          <span
            style={{
              fontFamily: "var(--mc-font-numeral)",
              fontVariantNumeric: "tabular-nums",
              fontSize: stage.isPortrait ? 28 : 24,
              fontWeight: 900,
              padding: "6px 18px",
              background: "#101B1E",
              color: "#6BFFEC",
              border: "3px solid #5AC8FA",
            }}
          >
            {curTokens.toLocaleString()} tokens
          </span>
        </div>
      </div>

      {/* Sequential Thought Plaques */}
      {thoughtNodes.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: stage.isPortrait
              ? "1fr"
              : `repeat(${Math.min(3, thoughtNodes.length)}, minmax(0, 1fr))`,
            gap: stage.isPortrait ? 18 : 22,
            width: "100%",
            maxWidth: stage.isPortrait ? 840 : 1420,
          }}
        >
          {thoughtNodes.map((node, idx) => {
            const at = node.revealFrame ?? idx * 20;
            const pop = evaluateSpring({
              frame: Math.max(0, f - at),
              fps,
              damping: 14,
              stiffness: 220,
              mass: 0.72,
            });
            const visible = f >= at || staticMode;
            return (
              <div
                key={node.id}
                style={{
                  opacity: visible ? Math.min(1, pop * 1.4) : 0.14,
                  transform: `translateY(${visible ? ((1 - pop) * 18).toFixed(1) : 14}px)`,
                }}
              >
                <PixelPlaque
                  chamfer={8}
                  padding={stage.isPortrait ? "18px 22px" : "18px 24px"}
                  accentColor={visible ? "#C59BFF" : undefined}
                  style={{ width: "100%", boxSizing: "border-box" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 14, width: "100%" }}>
                    <PixelIcon name={node.icon ?? "alchemy_rune_stone"} size={stage.isPortrait ? 38 : 34} />
                    <span
                      style={{
                        fontSize: stage.isPortrait ? 26 : 23,
                        fontWeight: 800,
                        color: "var(--mc-text-primary)",
                      }}
                    >
                      {node.text}
                    </span>
                  </div>
                </PixelPlaque>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
