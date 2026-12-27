import React from "react";
import { HighlightText, PixelIcon, evaluateSpring } from "../../core";
import type {
  CustomIconName,
  HighlightColor,
  McBaseProps,
  MotionTimelineProps,
} from "../../core";
import { PixelPlaque } from "../../surfaces/PixelPlaque";
import { useVideoStage } from "../stage/VideoStage";
import { parseBracketSegments } from "../types";

export interface VideoLowerThirdProps extends MotionTimelineProps, McBaseProps {
  title: string;
  subtitle?: string;
  tag?: string;
  icon?: CustomIconName;
  accentColor?: HighlightColor;
  enterFrame?: number;
  exitFrame?: number;
}

/**
 * Broadcast-grade lower-third plaque positioned automatically above the subtitle safe zone.
 */
export const VideoLowerThird: React.FC<VideoLowerThirdProps> = ({
  title,
  subtitle,
  tag,
  icon = "hud_diamond",
  accentColor = "gold",
  enterFrame = 0,
  exitFrame,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? enterFrame + 24 : (controlledFrame ?? stage.frame);

  if (f < enterFrame && !staticMode) return null;
  if (exitFrame !== undefined && f > exitFrame + 16 && !staticMode) return null;

  const enter = evaluateSpring({
    frame: f - enterFrame,
    fps,
    damping: 14,
    stiffness: 230,
    mass: 0.72,
  });
  const exitProgress =
    exitFrame !== undefined && f > exitFrame
      ? Math.min(1, (f - exitFrame) / 14)
      : 0;
  const vis = Math.max(0, Math.min(1, enter * (1 - exitProgress)));

  return (
    <div
      className={className}
      style={{
        position: "absolute",
        left: stage.isPortrait ? 44 : 58,
        bottom: stage.safeBottomPx + (stage.isPortrait ? 28 : 24),
        maxWidth: stage.isPortrait ? 820 : 1120,
        zIndex: 36,
        opacity: vis,
        transform: `translateX(${((1 - enter + exitProgress) * -42).toFixed(1)}px)`,
        pointerEvents: "none",
        ...style,
      }}
    >
      <PixelPlaque chamfer={10} padding={stage.isPortrait ? "18px 26px" : "16px 28px"} accentColor="var(--mc-accent)">
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: stage.isPortrait ? 68 : 62,
              height: stage.isPortrait ? 68 : 62,
              display: "grid",
              placeItems: "center",
              background: "var(--mc-bg-sunken)",
              border: "3px solid var(--mc-accent)",
              flexShrink: 0,
            }}
          >
            <PixelIcon name={icon} size={stage.isPortrait ? 42 : 38} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              {tag && (
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: stage.isPortrait ? 20 : 17,
                    fontWeight: 900,
                    padding: "2px 10px",
                    background: "var(--mc-accent)",
                    color: "var(--mc-text-on-accent)",
                    border: "2px solid #0A1011",
                  }}
                >
                  {tag}
                </span>
              )}
              <span
                style={{
                  fontSize: stage.isPortrait ? 34 : 30,
                  fontWeight: 900,
                  color: "var(--mc-text-primary)",
                }}
              >
                <HighlightText segments={parseBracketSegments(title, accentColor)} />
              </span>
            </div>
            {subtitle && (
              <div
                style={{
                  fontSize: stage.isPortrait ? 24 : 21,
                  fontWeight: 700,
                  color: "var(--mc-text-secondary)",
                }}
              >
                {subtitle}
              </div>
            )}
          </div>
        </div>
      </PixelPlaque>
    </div>
  );
};
