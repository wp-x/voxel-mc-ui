import React, { useCallback, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import {
  MC_SPRING_PRESETS,
  PixelIcon,
  evaluateSpring,
  useIsomorphicLayoutEffect,
  useMcClock,
  useMcUi,
  useSpringValue,
} from "../core";
import type { McBaseProps, MotionTimelineProps } from "../core";

export interface ConstellationNode {
  id: string;
  label: string;
  sublabel?: string;
  status?: "completed" | "active" | "locked";
  accentColor?: string;
}

export interface ConstellationTimelineProps extends McBaseProps, MotionTimelineProps {
  nodes: ConstellationNode[];
  activeIndex: number;
  onSelect?: (index: number, node: ConstellationNode) => void;
  orientation?: "horizontal" | "vertical";
  compact?: boolean;
  showProgressBar?: boolean;
  ariaLabel?: string;
}

const BEAM_GRADIENT_H = "linear-gradient(90deg, #4EE89B 0%, #5CE1E6 52%, #FFD54F 100%)";
const BEAM_GRADIENT_V = "linear-gradient(180deg, #4EE89B 0%, #5CE1E6 52%, #FFD54F 100%)";

export const ConstellationTimeline: React.FC<ConstellationTimelineProps> = ({
  nodes,
  activeIndex,
  onSelect,
  orientation = "horizontal",
  compact = false,
  showProgressBar = false,
  frame: controlledFrame,
  fps: propFps = 60,
  staticMode = false,
  className,
  style,
  ariaLabel = "星轨进度时间线",
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const [hoveredLockedId, setHoveredLockedId] = useState<string | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [railMetrics, setRailMetrics] = useState<{ start: number; span: number } | null>(null);

  const count = nodes.length;
  const safeActiveIndex = count === 0 ? 0 : Math.max(0, Math.min(count - 1, activeIndex));
  const targetRatio = count <= 1 ? (count === 1 ? 1 : 0) : safeActiveIndex / (count - 1);

  const isHorizontal = orientation === "horizontal";
  const diamondSize = compact ? 16 : 22;
  const hitSize = compact ? 30 : 38;
  const railThickness = compact ? 3 : 4;
  const progressPercent = count === 0 ? 0 : Math.round((targetRatio || 0) * 100);

  const measureRail = useCallback(() => {
    const trackEl = trackRef.current;
    const firstBtn = nodeRefs.current[0];
    const lastBtn = nodeRefs.current[count - 1];
    if (!trackEl || !firstBtn || !lastBtn || count < 2) {
      setRailMetrics(null);
      return;
    }
    const trackRect = trackEl.getBoundingClientRect();
    const firstRect = firstBtn.getBoundingClientRect();
    const lastRect = lastBtn.getBoundingClientRect();
    if (isHorizontal) {
      const start = firstRect.left + firstRect.width / 2 - trackRect.left;
      const end = lastRect.left + lastRect.width / 2 - trackRect.left;
      setRailMetrics({ start, span: Math.max(0, end - start) });
    } else {
      const start = firstRect.top + firstRect.height / 2 - trackRect.top;
      const end = lastRect.top + lastRect.height / 2 - trackRect.top;
      setRailMetrics({ start, span: Math.max(0, end - start) });
    }
  }, [count, isHorizontal]);

  useIsomorphicLayoutEffect(() => {
    measureRail();
  }, [measureRail, nodes, compact]);

  React.useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measureRail());
    observer.observe(trackEl);
    return () => observer.disconnect();
  }, [measureRail]);

  const effectiveStatic = staticMode || reducedMotion;

  // Dual-mode clock for active node spring pop & ring burst
  const { frame, fps } = useMcClock({
    frame: controlledFrame,
    fps: propFps,
    staticMode: effectiveStatic,
    active: !effectiveStatic,
    maxFrames: 90,
    resetKey: safeActiveIndex,
    settledFrame: 90,
  });

  // Live smooth spring for beam progress
  const liveSprungRatio = useSpringValue(targetRatio, {
    damping: 18,
    stiffness: 190,
    mass: 0.78,
  });

  const beamProgress = useMemo(() => {
    if (effectiveStatic) return targetRatio;
    if (controlledFrame !== undefined) {
      const s = evaluateSpring({
        frame: controlledFrame,
        fps: propFps,
        damping: 16,
        stiffness: 185,
        mass: 0.76,
      });
      return Math.max(0, Math.min(1, targetRatio * s));
    }
    return Math.max(0, Math.min(1, liveSprungRatio));
  }, [effectiveStatic, controlledFrame, propFps, targetRatio, liveSprungRatio]);

  // Active diamond spring scale & expanding ring burst
  const activePopScale = useMemo(() => {
    if (effectiveStatic) return 1.12;
    const s = evaluateSpring({
      frame,
      fps,
      ...MC_SPRING_PRESETS.nodeLock,
    });
    return 0.78 + 0.34 * s;
  }, [effectiveStatic, frame, fps]);

  const burstProgress = useMemo(() => {
    if (effectiveStatic) return 0;
    return Math.max(0, Math.min(1, frame / (fps * 0.65)));
  }, [effectiveStatic, frame, fps]);

  const completedCount = useMemo(() => {
    return nodes.filter((node, idx) => {
      if (node.status) return node.status === "completed";
      return idx < safeActiveIndex;
    }).length;
  }, [nodes, safeActiveIndex]);

  const handleNodeClick = useCallback(
    (index: number, node: ConstellationNode) => {
      if (node.status === "locked") return;
      if (index !== safeActiveIndex) {
        playSound("timeline_step");
      } else {
        playSound("tick");
      }
      onSelect?.(index, node);
    },
    [onSelect, playSound, safeActiveIndex]
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      const isHorizontal = orientation === "horizontal";
      let step = 0;
      if (isHorizontal) {
        if (event.key === "ArrowRight") step = 1;
        else if (event.key === "ArrowLeft") step = -1;
      } else {
        if (event.key === "ArrowDown") step = 1;
        else if (event.key === "ArrowUp") step = -1;
      }
      if (step === 0) return;

      event.preventDefault();
      let next = index + step;
      while (next >= 0 && next < count && nodes[next]?.status === "locked") {
        next += step;
      }
      if (next >= 0 && next < count) {
        nodeRefs.current[next]?.focus();
      }
    },
    [orientation, count, nodes]
  );

  if (count === 0) return null;

  return (
    <div
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: compact ? 10 : 14,
        fontFamily: "var(--mc-font-pixel)",
        ...style,
      }}
    >
      <nav
        aria-label={ariaLabel}
        style={{
          position: "relative",
          width: "100%",
          overflowX: isHorizontal ? "auto" : undefined,
          padding: isHorizontal
            ? compact
              ? "14px 16px 10px"
              : "22px 24px 14px"
            : "8px 4px",
        }}
      >
        <div
          ref={trackRef}
          style={{
            position: "relative",
            minWidth: isHorizontal && !compact && count > 6 ? count * 84 : undefined,
          }}
        >
          {/* Base stone track rail (outside <ol> for strict HTML list validity) */}
          {count > 1 && (
            <div
              aria-hidden="true"
              style={
                isHorizontal
                  ? {
                      position: "absolute",
                      top: hitSize / 2 - railThickness / 2,
                      left: railMetrics ? railMetrics.start : hitSize / 2,
                      width: railMetrics ? railMetrics.span : undefined,
                      right: railMetrics ? undefined : hitSize / 2,
                      height: railThickness,
                      background: "rgba(75, 78, 80, 0.55)",
                      borderTop: "1px solid #121416",
                      borderBottom: "1px solid #121416",
                      boxShadow: "inset 0 1px 0 rgba(0, 0, 0, 0.65)",
                      zIndex: 0,
                    }
                  : {
                      position: "absolute",
                      left: hitSize / 2 - railThickness / 2,
                      top: railMetrics ? railMetrics.start : hitSize / 2,
                      height: railMetrics ? railMetrics.span : undefined,
                      bottom: railMetrics ? undefined : hitSize / 2,
                      width: railThickness,
                      background: "rgba(75, 78, 80, 0.55)",
                      borderLeft: "1px solid #121416",
                      borderRight: "1px solid #121416",
                      boxShadow: "inset 1px 0 0 rgba(0, 0, 0, 0.65)",
                      zIndex: 0,
                    }
              }
            >
              {/* Animated gradient beam */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  ...(isHorizontal
                    ? {
                        height: "100%",
                        width: `${beamProgress * 100}%`,
                        background: BEAM_GRADIENT_H,
                      }
                    : {
                        width: "100%",
                        height: `${beamProgress * 100}%`,
                        background: BEAM_GRADIENT_V,
                      }),
                  boxShadow:
                    "0 0 10px rgba(92, 225, 230, 0.65), 0 0 18px rgba(255, 213, 79, 0.45)",
                }}
              />

              {/* Glowing beacon head trailing the beam tip */}
              {beamProgress > 0 && (
                <div
                  style={{
                    position: "absolute",
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: "#FFF4C2",
                    boxShadow: "0 0 12px 4px rgba(255, 213, 79, 0.85)",
                    ...(isHorizontal
                      ? {
                          left: `${beamProgress * 100}%`,
                          top: "50%",
                          transform: "translate(-50%, -50%)",
                        }
                      : {
                          top: `${beamProgress * 100}%`,
                          left: "50%",
                          transform: "translate(-50%, -50%)",
                        }),
                  }}
                />
              )}
            </div>
          )}

          <ol
            style={{
              position: "relative",
              listStyle: "none",
              margin: 0,
              padding: 0,
              display: "flex",
              flexDirection: isHorizontal ? "row" : "column",
              justifyContent: isHorizontal ? "space-between" : "flex-start",
              alignItems: isHorizontal ? "flex-start" : "stretch",
              gap: isHorizontal ? (compact ? 12 : 16) : compact ? 16 : 24,
            }}
          >

          {nodes.map((node, index) => {
            const isExplicitLocked = node.status === "locked";
            const isActive = index === safeActiveIndex && !isExplicitLocked;
            const visualStatus: "completed" | "active" | "locked" = isActive
              ? "active"
              : node.status ?? (index < safeActiveIndex ? "completed" : "locked");
            const isCompleted = visualStatus === "completed";
            const isMuted = visualStatus === "locked";

            const nodeAccent =
              node.accentColor ?? (isActive ? "var(--mc-accent)" : "#FFD54F");
            const isTooltipVisible = isExplicitLocked && hoveredLockedId === node.id;

            const diamondStyle: CSSProperties = {
              position: "relative",
              width: diamondSize,
              height: diamondSize,
              transform: `rotate(45deg) scale(${isActive ? activePopScale : 1})`,
              background: isActive
                ? `radial-gradient(circle at 35% 35%, #FFFFFF 0%, ${nodeAccent} 60%)`
                : isCompleted
                  ? "linear-gradient(135deg, #FFF2A6 0%, #FFD54F 52%, #C9911A 100%)"
                  : "linear-gradient(135deg, #63676A 0%, #44474A 60%, #2C2F32 100%)",
              border: isActive
                ? "2px solid #FFFDF0"
                : isCompleted
                  ? "2px solid #FFF4C2"
                  : "2px solid #202325",
              outline: "2px solid #0C100D",
              boxShadow: isActive
                ? `0 0 14px ${node.accentColor ?? "var(--mc-accent-glow)"}, 0 0 4px #FFFFFF`
                : isCompleted
                  ? "0 0 9px rgba(255, 213, 79, 0.55)"
                  : "inset 1px 1px 0 rgba(200, 204, 204, 0.25)",
              transition:
                effectiveStatic || controlledFrame !== undefined
                  ? "none"
                  : "box-shadow var(--mc-dur-fast) ease, background var(--mc-dur-fast) ease",
              zIndex: 2,
            };

            return (
              <li
                key={node.id}
                style={{
                  position: "relative",
                  zIndex: isActive ? 3 : 1,
                  display: "flex",
                  flexDirection: isHorizontal ? "column" : "row",
                  alignItems: "center",
                  gap: isHorizontal ? (compact ? 6 : 10) : 14,
                  flex: isHorizontal ? "0 0 auto" : undefined,
                  textAlign: isHorizontal ? "center" : "left",
                }}
              >
                {/* Node trigger */}
                <button
                  ref={(el) => {
                    nodeRefs.current[index] = el;
                  }}
                  type="button"
                  aria-current={isActive ? "step" : undefined}
                  aria-disabled={isExplicitLocked || undefined}
                  aria-label={`${node.label}${isExplicitLocked ? "（未解锁）" : ""}`}
                  className="mc-focusable"
                  onClick={() => handleNodeClick(index, node)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  onMouseEnter={() => {
                    if (isExplicitLocked) {
                      setHoveredLockedId(node.id);
                    } else if (!isActive) {
                      playSound("hover");
                    }
                  }}
                  onMouseLeave={() => {
                    if (isExplicitLocked) setHoveredLockedId(null);
                  }}
                  onFocus={() => {
                    if (isExplicitLocked) setHoveredLockedId(node.id);
                  }}
                  onBlur={() => {
                    if (isExplicitLocked) setHoveredLockedId(null);
                  }}
                  style={{
                    position: "relative",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: hitSize,
                    height: hitSize,
                    padding: 0,
                    background: "transparent",
                    border: "none",
                    cursor: isExplicitLocked ? "not-allowed" : "pointer",
                    flexShrink: 0,
                  }}
                >
                  {/* Active expanding diamond ring burst */}
                  {isActive && burstProgress < 1 && !effectiveStatic && (
                    <span
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        width: diamondSize + 4,
                        height: diamondSize + 4,
                        transform: `rotate(45deg) scale(${1 + burstProgress * 1.15})`,
                        border: `2px solid ${nodeAccent}`,
                        opacity: (1 - burstProgress) * 0.9,
                        boxShadow: `0 0 10px ${node.accentColor ?? "var(--mc-accent-glow)"}`,
                        pointerEvents: "none",
                      }}
                    />
                  )}

                  {/* Subtle resting halo on active node */}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        width: diamondSize + 10,
                        height: diamondSize + 10,
                        transform: "rotate(45deg)",
                        border: `1px solid ${nodeAccent}`,
                        opacity: 0.45,
                        pointerEvents: "none",
                      }}
                    />
                  )}

                  {/* Core diamond */}
                  <span style={diamondStyle}>
                    {isCompleted && !isActive && (
                      <span
                        aria-hidden="true"
                        style={{
                          position: "absolute",
                          inset: compact ? 3 : 5,
                          background: "#FFFBE0",
                          opacity: 0.85,
                        }}
                      />
                    )}
                    {isExplicitLocked && (
                      <span
                        aria-hidden="true"
                        style={{
                          position: "absolute",
                          inset: 0,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          transform: "rotate(-45deg)",
                        }}
                      >
                        <PixelIcon name="padlock" size={compact ? 10 : 12} />
                      </span>
                    )}
                  </span>

                  {/* Locked padlock micro-tooltip */}
                  {isTooltipVisible && (
                    <span
                      role="tooltip"
                      style={{
                        position: "absolute",
                        bottom: "calc(100% + 6px)",
                        left: "50%",
                        transform: "translateX(-50%)",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        padding: "3px 7px",
                        fontSize: 11,
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                        color: "var(--mc-text-secondary)",
                        background: "rgba(18, 22, 23, 0.96)",
                        border: "2px solid var(--mc-stone-bevel-lo)",
                        boxShadow: "var(--mc-shadow-sm)",
                        zIndex: 20,
                        pointerEvents: "none",
                      }}
                    >
                      <PixelIcon name="padlock" size={11} />
                      未解锁
                    </span>
                  )}
                </button>

                {/* Label & Sublabel */}
                {(!compact || !isHorizontal) && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 2,
                      maxWidth: isHorizontal ? 96 : undefined,
                      minWidth: 0,
                    }}
                  >
                    <span
                      style={{
                        fontSize: compact ? 11 : 12,
                        fontWeight: isActive ? 700 : 600,
                        color: isActive
                          ? nodeAccent
                          : isCompleted
                            ? "#FFE694"
                            : isMuted
                              ? "var(--mc-text-muted)"
                              : "var(--mc-text-secondary)",
                        textShadow: isActive ? "var(--mc-text-shadow-sm)" : "none",
                        lineHeight: 1.25,
                      }}
                    >
                      {node.label}
                    </span>
                    {node.sublabel && (
                      <span
                        style={{
                          fontSize: 11,
                          fontFamily: "var(--mc-font-numeral)",
                          color: isActive
                            ? "var(--mc-text-secondary)"
                            : "rgba(142, 165, 161, 0.72)",
                          lineHeight: 1.2,
                        }}
                      >
                        {node.sublabel}
                      </span>
                    )}
                  </div>
                )}
              </li>
            );
          })}
          </ol>
        </div>
      </nav>

      {/* Optional Progress Bar */}
      {showProgressBar && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "8px 12px",
            background: "rgba(14, 22, 24, 0.88)",
            border: "2px solid var(--mc-plaque-border)",
            boxShadow: "inset 0 0 0 1px rgba(154, 181, 179, 0.2)",
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "var(--mc-text-secondary)",
              fontFamily: "var(--mc-font-numeral)",
              fontVariantNumeric: "tabular-nums",
              whiteSpace: "nowrap",
            }}
          >
            节点 {safeActiveIndex + 1}/{count} · 已完成 {completedCount}
          </span>
          <div
            style={{
              position: "relative",
              flex: 1,
              height: 8,
              background: "#0a1012",
              border: "2px solid #203030",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${beamProgress * 100}%`,
                background: BEAM_GRADIENT_H,
                boxShadow: "0 0 8px rgba(92, 225, 230, 0.55)",
              }}
            />
          </div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "var(--mc-accent)",
              fontFamily: "var(--mc-font-numeral)",
              fontVariantNumeric: "tabular-nums",
              minWidth: 36,
              textAlign: "right",
            }}
          >
            {progressPercent}%
          </span>
        </div>
      )}
    </div>
  );
};
