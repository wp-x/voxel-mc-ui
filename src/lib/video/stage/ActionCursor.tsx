import React, { useEffect, useMemo } from "react";
import { MC_HIGHLIGHT_COLORS, PixelIcon } from "../../core";
import type { CustomIconName, HighlightColor, McBaseProps, MotionTimelineProps } from "../../core";
import { useDirectorScene } from "../director/DirectorSceneContext";
import {
  compileSplineSegments,
  evalQuadBezier,
  evaluateCursorTimeline,
  type KinematicWaypoint,
} from "../director/kinematics";
import { useVideoStage } from "./VideoStage";

export interface ActionCursorWaypoint extends KinematicWaypoint {
  frame: number;
  /** Horizontal position in percent of parent stage (0..100). */
  xPercent: number;
  /** Vertical position in percent of parent stage (0..100). */
  yPercent: number;
  /** Triggers crisp press squash + stationary rebound dwell + expanding pixel shockwave ring. */
  click?: boolean;
  /** Optional short action callout tag next to the cursor (e.g. "点击授权"). */
  label?: string;
  accent?: HighlightColor;
}

export interface ActionCursorProps extends MotionTimelineProps, McBaseProps {
  waypoints: ActionCursorWaypoint[];
  size?: number;
  variant?: "pointer" | "sword" | "gauntlet" | "wand";
  /** Renders subtle spline trajectory guide line (useful for proof & walkthrough modes). */
  showSplineGuide?: boolean;
  /** Optional actor identifier when multiple cursors coexist in a scene. */
  cursorId?: string;
}

/**
 * Deterministic kinematic pixel demonstration cursor for video UI walkthroughs.
 * Features:
 * - Ergonomic Fitts'-law spline arcs (`camber` + interactive `apexOffset` drag override)
 * - Tangential velocity bank tilt & click rebound dwell lock
 * - 2nd-order damped pendulum physics for carried inventory items/cards (`carry`)
 * - Automatic non-destructive binding to `DirectorPatchSpec` via `DirectorSceneContext`
 */
export const ActionCursor: React.FC<ActionCursorProps> = ({
  waypoints,
  size = 54,
  variant = "pointer",
  showSplineGuide = false,
  cursorId = "primary",
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const directorScene = useDirectorScene();
  const fps = fpsProp ?? stage.fps;
  const f = controlledFrame ?? stage.frame;

  // Apply stable IDs + merge non-destructive DirectorPatch waypoint overrides when present
  const resolvedWaypoints = useMemo<KinematicWaypoint[]>(() => {
    const wpOverrides = directorScene?.override?.cursorWaypoints;
    return waypoints.map((wp, idx) => {
      const id = wp.id ?? `wp-${idx}`;
      const ov = wpOverrides?.[id];
      if (!ov) return { ...wp, id };
      return {
        ...wp,
        id,
        xPercent: ov.xPercent ?? wp.xPercent,
        yPercent: ov.yPercent ?? wp.yPercent,
        apexOffset: ov.apexOffset ?? wp.apexOffset,
        label: ov.label ?? wp.label,
      };
    });
  }, [waypoints, directorScene?.override?.cursorWaypoints]);

  // Report resolved scene waypoints up to Director Stage Manipulator for direct canvas curve handles
  useEffect(() => {
    if (directorScene?.onReportWaypoints && resolvedWaypoints.length > 0) {
      directorScene.onReportWaypoints(directorScene.sceneId, resolvedWaypoints);
    }
  }, [directorScene, resolvedWaypoints]);

  const segments = useMemo(
    () => (showSplineGuide ? compileSplineSegments(resolvedWaypoints, fps) : []),
    [showSplineGuide, resolvedWaypoints, fps]
  );

  const state = evaluateCursorTimeline(resolvedWaypoints, f, fps, staticMode);
  if (!state.visible) return null;

  const rippleColor = MC_HIGHLIGHT_COLORS[state.rippleAccent].color;
  const rippleAlpha = state.rippleProgress > 0 ? Math.max(0, 1 - state.rippleProgress) : 0;
  const rippleSize = size * (0.65 + state.rippleProgress * 1.95);
  const activeVariant = state.carriedPayload?.active ? "gauntlet" : variant;

  return (
    <>
      {showSplineGuide && segments.length > 0 && (
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: 41,
          }}
        >
          {segments.map((seg) => {
            const pts: string[] = [];
            for (let k = 0; k <= 24; k++) {
              const [px, py] = evalQuadBezier(seg.p0, seg.control, seg.p1, k / 24);
              pts.push(`${px.toFixed(2)},${py.toFixed(2)}`);
            }
            return (
              <polyline
                key={`${seg.fromId}-${seg.toId}`}
                points={pts.join(" ")}
                fill="none"
                stroke="#6BFFEC"
                strokeWidth="0.35"
                strokeDasharray="1.2 1.1"
                opacity={0.55}
              />
            );
          })}
        </svg>
      )}

      <div
        aria-hidden="true"
        data-mc-component="ActionCursor"
        data-mc-cursor-id={cursorId}
        className={className}
        style={{
          position: "absolute",
          left: `${state.xPercent.toFixed(3)}%`,
          top: `${state.yPercent.toFixed(3)}%`,
          zIndex: 42,
          pointerEvents: "none",
          opacity: state.opacity,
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

        {/* Suspended carried item slot with 2nd-order damped pendulum swing (anchored cleanly below gauntlet wrist) */}
        {state.carriedPayload && (
          <div
            style={{
              position: "absolute",
              left: -10,
              top: Math.round(size * 0.96),
              transformOrigin: "26px -10px",
              transform: `rotate(${state.carriedPayload.swingDeg.toFixed(2)}deg) scale(${(1 + state.carriedPayload.dropBounce).toFixed(3)})`,
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: "7px 14px",
              background: "rgba(15, 24, 27, 0.96)",
              border: "3px solid #4EE89B",
              boxShadow: "inset 0 0 0 2px #0A1011, 4px 6px 0 rgba(0, 0, 0, 0.65)",
              whiteSpace: "nowrap",
            }}
          >
            {state.carriedPayload.icon && (
              <PixelIcon name={state.carriedPayload.icon as CustomIconName} size={28} />
            )}
            {state.carriedPayload.label && (
              <span
                style={{
                  color: "#F4F9F7",
                  fontSize: stage.isPortrait ? 21 : 17.5,
                  fontWeight: 900,
                }}
              >
                {state.carriedPayload.label}
              </span>
            )}
          </div>
        )}

        {/* Pixel pointer SVG with velocity bank tilt + click compression */}
        <div
          style={{
            transformOrigin: "4px 4px",
            transform: `rotate(${state.bankDeg.toFixed(2)}deg) scale(${state.pressScale.toFixed(3)})`,
            filter: "drop-shadow(3px 5px 0 rgba(0, 0, 0, 0.58))",
          }}
        >
          {activeVariant === "sword" ? (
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
          ) : activeVariant === "gauntlet" ? (
            <svg
              width={size}
              height={size}
              viewBox="0 0 20 20"
              shapeRendering="crispEdges"
              style={{ display: "block" }}
            >
              <rect x="4" y="3" width="12" height="12" fill="#0A1011" />
              <rect x="5" y="4" width="10" height="9" fill="#FFD54F" />
              <rect x="5" y="4" width="2" height="4" fill="#FFF3C4" />
              <rect x="8" y="4" width="2" height="4" fill="#FFF3C4" />
              <rect x="11" y="4" width="2" height="4" fill="#FFF3C4" />
              <rect x="5" y="13" width="10" height="3" fill="#4EE89B" />
              <rect x="4" y="15" width="12" height="2" fill="#0A1011" />
            </svg>
          ) : activeVariant === "wand" ? (
            <svg
              width={size}
              height={size}
              viewBox="0 0 18 18"
              shapeRendering="crispEdges"
              style={{ display: "block" }}
            >
              <rect x="1" y="1" width="5" height="5" fill="#FF5252" />
              <rect x="2" y="2" width="3" height="3" fill="#FFE082" />
              <rect x="5" y="5" width="3" height="3" fill="#8D6E63" />
              <rect x="8" y="8" width="3" height="3" fill="#6D4C41" />
              <rect x="11" y="11" width="4" height="4" fill="#4E342E" />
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

        {/* Optional compact action tag (shifts cleanly to upper-right when carrying a suspended payload) */}
        {state.activeLabel && (
          <div
            style={{
              position: "absolute",
              left: state.carriedPayload ? Math.round(size * 0.94) : Math.round(size * 0.72),
              top: state.carriedPayload ? -10 : Math.round(size * 0.62),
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
            {state.activeLabel}
          </div>
        )}
      </div>
    </>
  );
};
