import React from "react";
import { MC_HIGHLIGHT_COLORS, easeInOutQuad, easeOutCubic } from "../../core";
import type { HighlightColor, McBaseProps, MotionTimelineProps } from "../../core";
import { useVideoStage } from "./VideoStage";

export interface ActionCursorWaypoint {
  frame: number;
  /** Horizontal position in percent of parent stage (0..100). */
  xPercent: number;
  /** Vertical position in percent of parent stage (0..100). */
  yPercent: number;
  /** Triggers crisp press squash + expanding pixel shockwave ring. */
  click?: boolean;
  /** Optional short action callout tag next to the cursor (e.g. "点击授权"). */
  label?: string;
  accent?: HighlightColor;
}

export interface ActionCursorProps extends MotionTimelineProps, McBaseProps {
  waypoints: ActionCursorWaypoint[];
  size?: number;
  variant?: "pointer" | "sword";
}

/**
 * Deterministic oversized pixel demonstration cursor for video UI walkthroughs.
 * High-contrast obsidian border guarantees crisp visibility on both dark & daylight themes.
 */
export const ActionCursor: React.FC<ActionCursorProps> = ({
  waypoints,
  size = 54,
  variant = "pointer",
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode
    ? (waypoints[waypoints.length - 1]?.frame ?? 0)
    : (controlledFrame ?? stage.frame);

  if (waypoints.length === 0) return null;

  const first = waypoints[0];
  if (f < first.frame - 12 && !staticMode) return null;

  let x = first.xPercent;
  let y = first.yPercent;
  let activeWp: ActionCursorWaypoint = first;
  let opacity = f < first.frame ? Math.max(0, (f - (first.frame - 12)) / 12) : 1;

  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    if (f >= a.frame && f <= b.frame) {
      const span = Math.max(1, b.frame - a.frame);
      const t = easeInOutQuad((f - a.frame) / span);
      x = a.xPercent + (b.xPercent - a.xPercent) * t;
      y = a.yPercent + (b.yPercent - a.yPercent) * t;
      activeWp = t > 0.65 ? b : a;
      break;
    }
    if (f > b.frame) {
      x = b.xPercent;
      y = b.yPercent;
      activeWp = b;
    }
  }

  let pressScale = 1;
  let clickRipple = 0;
  let rippleColor = MC_HIGHLIGHT_COLORS[activeWp.accent ?? "gold"].color;
  let activeLabel: string | undefined;

  for (const wp of waypoints) {
    if (!wp.click) continue;
    const dt = f - wp.frame;
    if (dt >= 0 && dt <= 7) {
      const squash = Math.sin((dt / 7) * Math.PI);
      pressScale = 1 - squash * 0.18;
    }
    if (dt >= 0 && dt <= 22) {
      clickRipple = easeOutCubic(dt / 22);
      rippleColor = MC_HIGHLIGHT_COLORS[wp.accent ?? "gold"].color;
      activeLabel = wp.label;
    }
  }

  if (!activeLabel && activeWp.label && Math.abs(f - activeWp.frame) <= Math.round(fps * 0.9)) {
    activeLabel = activeWp.label;
  }

  const rippleAlpha = clickRipple > 0 ? Math.max(0, 1 - clickRipple) : 0;
  const rippleSize = size * (0.65 + clickRipple * 1.9);

  return (
    <div
      aria-hidden="true"
      className={className}
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${y}%`,
        zIndex: 42,
        pointerEvents: "none",
        opacity,
        transform: "translate(-4px, -4px)",
        ...style,
      }}
    >
      {/* Expanding pixel square shockwave on click */}
      {rippleAlpha > 0.02 && (
        <div
          style={{
            position: "absolute",
            left: -rippleSize / 2 + 4,
            top: -rippleSize / 2 + 4,
            width: rippleSize,
            height: rippleSize,
            border: `4px solid ${rippleColor}`,
            boxShadow: `0 0 18px ${rippleColor}`,
            opacity: rippleAlpha,
            clipPath:
              "polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)",
          }}
        />
      )}

      {/* Pixel pointer SVG */}
      <div
        style={{
          transformOrigin: "4px 4px",
          transform: `scale(${pressScale.toFixed(3)})`,
          filter: "drop-shadow(3px 5px 0 rgba(0, 0, 0, 0.58))",
        }}
      >
        {variant === "sword" ? (
          <svg
            width={size}
            height={size}
            viewBox="0 0 16 16"
            shapeRendering="crispEdges"
            style={{ display: "block" }}
          >
            <rect x="0" y="0" width="3" height="3" fill="#0A1011" />
            <rect x="1" y="1" width="3" height="3" fill="#5AC8FA" />
            <rect x="3" y="3" width="3" height="3" fill="#6BFFEC" />
            <rect x="5" y="5" width="3" height="3" fill="#5AC8FA" />
            <rect x="7" y="4" width="2" height="6" fill="#0A1011" />
            <rect x="4" y="7" width="6" height="2" fill="#0A1011" />
            <rect x="8" y="8" width="4" height="4" fill="#FFD54F" />
            <rect x="11" y="11" width="3" height="3" fill="#8D6E63" />
          </svg>
        ) : (
          <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            shapeRendering="crispEdges"
            style={{ display: "block" }}
          >
            <path
              d="M2 2 L2 19 L7 14.5 L10.5 22 L14 20.5 L10.5 13.5 L17.5 13.5 Z"
              fill="#FFFFFF"
              stroke="#0A1011"
              strokeWidth="2.4"
              strokeLinejoin="miter"
            />
            <rect x="4.5" y="5.5" width="2.2" height="5" fill="#FFD54F" />
          </svg>
        )}
      </div>

      {/* Optional compact action tag */}
      {activeLabel && (
        <div
          style={{
            position: "absolute",
            left: Math.round(size * 0.72),
            top: Math.round(size * 0.62),
            whiteSpace: "nowrap",
            padding: "6px 14px",
            background: "#121B1D",
            color: "#FFD54F",
            border: "3px solid #0A1011",
            boxShadow: `inset 0 0 0 2px ${rippleColor}, 3px 3px 0 #0A1011`,
            fontSize: stage.isPortrait ? 24 : 20,
            fontWeight: 900,
            letterSpacing: "0.03em",
          }}
        >
          {activeLabel}
        </div>
      )}
    </div>
  );
};
