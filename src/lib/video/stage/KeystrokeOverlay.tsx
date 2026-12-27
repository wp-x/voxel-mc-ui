import React from "react";
import { MC_HIGHLIGHT_COLORS, evaluateSpring } from "../../core";
import type { HighlightColor, McBaseProps, MotionTimelineProps } from "../../core";
import { useVideoStage } from "./VideoStage";

export interface KeystrokeCue {
  frame: number;
  holdFrames?: number;
  keys: string[];
  label?: string;
  accent?: HighlightColor;
}

export interface KeystrokeOverlayProps extends MotionTimelineProps, McBaseProps {
  cues: KeystrokeCue[];
  position?: "top-right" | "bottom-left" | "bottom-right";
}

/**
 * Oversized beveled stone keycap overlay synced to deterministic video frames.
 * Keycaps physically depress during the first 6 frames of each cue.
 */
export const KeystrokeOverlay: React.FC<KeystrokeOverlayProps> = ({
  cues,
  position = "bottom-right",
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? (cues[0]?.frame ?? 0) + 10 : (controlledFrame ?? stage.frame);

  const active = cues.find((cue) => {
    const hold = cue.holdFrames ?? Math.round(fps * 1.4);
    return f >= cue.frame && f <= cue.frame + hold;
  });

  if (!active) return null;

  const dt = f - active.frame;
  const pop = evaluateSpring({
    frame: dt,
    fps,
    damping: 14,
    stiffness: 260,
    mass: 0.65,
  });
  const pressed = dt < 6;
  const accentHex = MC_HIGHLIGHT_COLORS[active.accent ?? "gold"].color;
  const hold = active.holdFrames ?? Math.round(fps * 1.4);
  const fadeOut = dt > hold - 8 ? Math.max(0, (hold - dt) / 8) : 1;

  const posStyle: React.CSSProperties =
    position === "top-right"
      ? { top: 44, right: 44 }
      : position === "bottom-left"
        ? { bottom: stage.safeBottomPx + 24, left: 48 }
        : {
            bottom: stage.safeBottomPx + 24,
            right: stage.isPortrait ? stage.safeRightPx + 28 : 48,
          };

  return (
    <div
      className={className}
      style={{
        position: "absolute",
        zIndex: 44,
        pointerEvents: "none",
        display: "inline-flex",
        alignItems: "center",
        gap: 14,
        padding: "12px 18px",
        background: "rgba(18, 24, 26, 0.94)",
        border: "4px solid #0A1011",
        boxShadow: `inset 0 0 0 2px ${accentHex}, 4px 5px 0 #0A1011`,
        opacity: Math.min(1, pop * 1.4) * fadeOut,
        transform: `translateY(${((1 - pop) * 18).toFixed(1)}px) scale(${(0.92 + pop * 0.08).toFixed(3)})`,
        ...posStyle,
        ...style,
      }}
    >
      <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
        {active.keys.map((k, idx) => (
          <React.Fragment key={`${k}-${idx}`}>
            {idx > 0 && (
              <span style={{ color: "#8EA5A1", fontSize: 22, fontWeight: 900 }}>+</span>
            )}
            <kbd
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: stage.isPortrait ? 58 : 52,
                height: stage.isPortrait ? 58 : 52,
                padding: "0 14px",
                fontFamily: "var(--mc-font-mono)",
                fontSize: stage.isPortrait ? 28 : 25,
                fontWeight: 900,
                color: pressed ? "#141004" : "#F4F9F7",
                background: pressed
                  ? accentHex
                  : "linear-gradient(180deg, #626A6E 0%, #43494C 100%)",
                border: "3px solid #0A1011",
                boxShadow: pressed
                  ? "inset 3px 3px 0 rgba(0,0,0,0.28)"
                  : "inset 3px 3px 0 rgba(255,255,255,0.28), inset -3px -3px 0 #262A2C, 0 4px 0 #0A1011",
                transform: pressed ? "translateY(3px)" : "translateY(0)",
              }}
            >
              {k}
            </kbd>
          </React.Fragment>
        ))}
      </div>
      {active.label && (
        <span
          style={{
            fontSize: stage.isPortrait ? 26 : 22,
            fontWeight: 900,
            color: accentHex,
            letterSpacing: "0.03em",
            whiteSpace: "nowrap",
          }}
        >
          {active.label}
        </span>
      )}
    </div>
  );
};
