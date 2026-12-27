import React, { useState } from "react";
import { PixelIcon, useMcUi } from "../core";
import type { CustomIconName, McBaseProps } from "../core";

export interface StatusEffectItem {
  id: string;
  name: string;
  icon: CustomIconName;
  kind: "buff" | "debuff";
  remainingSec?: number;
  durationSec?: number;
  stacks?: number;
  description?: string;
}

export interface StatusEffectBarProps extends McBaseProps {
  effects: StatusEffectItem[];
  size?: number;
  orientation?: "horizontal" | "vertical";
  onEffectClick?: (effect: StatusEffectItem) => void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function formatTimer(sec: number): string {
  const s = Math.max(0, sec);
  if (s === 0) return "0s";
  if (s < 10) return `${s.toFixed(1)}s`;
  if (s < 60) return `0:${Math.ceil(s).toString().padStart(2, "0")}`;
  const mins = Math.floor(s / 60);
  const rem = Math.floor(s % 60);
  return `${mins}:${rem.toString().padStart(2, "0")}`;
}

/**
 * Generates a clockwise SVG sector path starting at 12 o'clock (-90deg),
 * covering `fraction` (0..1) of the circle with radius `r`.
 */
function buildClockwiseSectorPath(
  cx: number,
  cy: number,
  r: number,
  fraction: number
): string {
  const f = clamp(fraction, 0, 1);
  if (f <= 0.001) return "";
  if (f >= 0.999) {
    return `M ${cx - r} ${cy - r} H ${cx + r} V ${cy + r} H ${cx - r} Z`;
  }
  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + f * Math.PI * 2;
  const x0 = cx + r * Math.cos(startAngle);
  const y0 = cy + r * Math.sin(startAngle);
  const x1 = cx + r * Math.cos(endAngle);
  const y1 = cy + r * Math.sin(endAngle);
  const largeArc = f > 0.5 ? 1 : 0;
  return `M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x1.toFixed(
    2
  )} ${y1.toFixed(2)} Z`;
}

export const StatusEffectBar: React.FC<StatusEffectBarProps> = ({
  effects,
  size = 44,
  orientation = "horizontal",
  onEffectClick,
  className,
  style,
}) => {
  const { reducedMotion, playSound } = useMcUi();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (effects.length === 0) return null;

  const isVertical = orientation === "vertical";
  const iconSize = Math.max(16, Math.round(size * 0.58));
  const half = size / 2;
  const sweepRadius = size; // larger than half*sqrt(2) so corners fill completely

  return (
    <div
      role="list"
      aria-label="状态效果栏"
      className={className}
      style={{
        display: "inline-flex",
        flexDirection: isVertical ? "column" : "row",
        flexWrap: isVertical ? "nowrap" : "wrap",
        alignItems: "flex-start",
        gap: 8,
        fontFamily: "var(--mc-font-pixel)",
        ...style,
      }}
    >
      {effects.map((effect) => {
        const isBuff = effect.kind === "buff";
        const hasTimer = typeof effect.remainingSec === "number";
        const hasDuration =
          hasTimer && typeof effect.durationSec === "number" && effect.durationSec > 0;
        const remainingRatio = hasDuration
          ? clamp((effect.remainingSec ?? 0) / (effect.durationSec ?? 1), 0, 1)
          : 1;
        const elapsedRatio = hasDuration ? 1 - remainingRatio : 0;
        const isUrgent =
          hasTimer && (effect.remainingSec ?? 0) > 0 && (effect.remainingSec ?? 0) <= 5;
        const isHovered = hoveredId === effect.id;

        const sweepPath = hasDuration
          ? buildClockwiseSectorPath(half, half, sweepRadius, elapsedRatio)
          : "";
        const handAngle = -Math.PI / 2 + elapsedRatio * Math.PI * 2;
        const handX = half + sweepRadius * Math.cos(handAngle);
        const handY = half + sweepRadius * Math.sin(handAngle);

        const mainBorder = isBuff ? "#5CE1E6" : "#EF5350";
        const bevelHi = isBuff ? "#C2FFF6" : "#FFA5A2";
        const bevelLo = isBuff ? "#C99A2E" : "#7B1D1D";
        const slotBg = isBuff
          ? "linear-gradient(180deg, rgba(20, 52, 58, 0.96) 0%, rgba(12, 28, 34, 0.98) 100%)"
          : "linear-gradient(180deg, rgba(60, 18, 22, 0.96) 0%, rgba(30, 10, 14, 0.98) 100%)";

        const ariaLabel = [
          effect.name,
          isBuff ? "增益" : "减益",
          effect.stacks && effect.stacks > 1 ? `层数 ${effect.stacks}` : "",
          hasTimer ? `剩余 ${formatTimer(effect.remainingSec ?? 0)}` : "",
          effect.description ?? "",
        ]
          .filter(Boolean)
          .join("，");

        const slotInner = (
          <>
            {/* Icon */}
            <PixelIcon
              name={effect.icon}
              size={iconSize}
              color={isBuff ? "#6BFFEC" : "#FF8A80"}
            />

            {/* SVG clockwise sector cooldown sweep mask */}
            {hasDuration && elapsedRatio > 0.001 && (
              <svg
                aria-hidden="true"
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                style={{
                  position: "absolute",
                  inset: 0,
                  pointerEvents: "none",
                }}
              >
                <path d={sweepPath} fill="rgba(8, 12, 14, 0.64)" />
                {elapsedRatio < 0.995 && (
                  <line
                    x1={half}
                    y1={half}
                    x2={handX}
                    y2={handY}
                    stroke={isBuff ? "rgba(255, 213, 79, 0.85)" : "rgba(255, 138, 128, 0.85)"}
                    strokeWidth={1.5}
                  />
                )}
              </svg>
            )}

            {/* Urgent pulsing rim */}
            {isUrgent && !reducedMotion && (
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  border: `2px solid ${isBuff ? "#FFD54F" : "#FF5252"}`,
                  boxShadow: `inset 0 0 10px ${
                    isBuff ? "rgba(255, 213, 79, 0.55)" : "rgba(255, 82, 82, 0.65)"
                  }`,
                  pointerEvents: "none",
                  animation: "mc-pulse-glow 0.55s ease-in-out infinite",
                }}
              />
            )}

            {/* Gold corner rivet accent for buffs / crimson accent for debuffs */}
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                bottom: 2,
                left: 2,
                width: 4,
                height: 4,
                background: isBuff ? "var(--mc-gold)" : "#FF5252",
                boxShadow: "1px 1px 0 var(--mc-ink-black)",
                pointerEvents: "none",
              }}
            />

            {/* ×N stack count badge */}
            {effect.stacks !== undefined && effect.stacks > 1 && (
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  top: 1,
                  right: 2,
                  padding: "0 3px",
                  fontFamily: "var(--mc-font-numeral)",
                  fontVariantNumeric: "tabular-nums",
                  fontSize: 10,
                  lineHeight: 1.25,
                  fontWeight: 900,
                  color: "#FFF8D8",
                  background: "rgba(10, 14, 15, 0.86)",
                  border: "1px solid var(--mc-ink-black)",
                  textShadow: "1px 1px 0 #0A1011",
                  pointerEvents: "none",
                }}
              >
                ×{effect.stacks}
              </span>
            )}
          </>
        );

        const commonSlotStyle: React.CSSProperties = {
          position: "relative",
          width: size,
          height: size,
          padding: 0,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          background: slotBg,
          border: `2px solid ${mainBorder}`,
          boxShadow: `inset 2px 2px 0 ${bevelHi}, inset -2px -2px 0 ${bevelLo}, 0 0 0 2px var(--mc-ink-black), ${
            isHovered
              ? isBuff
                ? "0 0 12px rgba(92, 225, 230, 0.65)"
                : "0 0 12px rgba(239, 83, 80, 0.65)"
              : "var(--mc-shadow-sm)"
          }`,
          cursor: onEffectClick ? "pointer" : "default",
          transform: isHovered && !reducedMotion ? "translateY(-1px)" : "none",
          transition: reducedMotion ? "none" : "transform 120ms ease, box-shadow 140ms ease",
          appearance: "none",
        };

        return (
          <div
            key={effect.id}
            role="listitem"
            style={{
              position: "relative",
              display: "inline-flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 3,
            }}
            onMouseEnter={() => {
              setHoveredId(effect.id);
              if (onEffectClick) playSound("hover", "ui");
            }}
            onMouseLeave={() => setHoveredId((id) => (id === effect.id ? null : id))}
            onFocus={() => setHoveredId(effect.id)}
            onBlur={() => setHoveredId((id) => (id === effect.id ? null : id))}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setHoveredId(null);
              }
            }}
          >
            {onEffectClick ? (
              <button
                type="button"
                className="mc-focusable"
                aria-label={ariaLabel}
                onClick={() => {
                  playSound("click", "ui");
                  onEffectClick(effect);
                }}
                style={commonSlotStyle}
              >
                {slotInner}
              </button>
            ) : (
              <div
                tabIndex={0}
                className="mc-focusable"
                aria-label={ariaLabel}
                style={commonSlotStyle}
              >
                {slotInner}
              </div>
            )}

            {/* Timer label */}
            {hasTimer && (
              <span
                aria-hidden="true"
                style={{
                  fontFamily: "var(--mc-font-numeral)",
                  fontVariantNumeric: "tabular-nums",
                  fontSize: 10,
                  lineHeight: 1,
                  fontWeight: 800,
                  color: isUrgent
                    ? isBuff
                      ? "var(--mc-gold)"
                      : "#FF8A80"
                    : "var(--mc-text-secondary)",
                  textShadow: "var(--mc-text-shadow-sm)",
                  animation:
                    isUrgent && !reducedMotion
                      ? "mc-pulse-glow 0.55s ease-in-out infinite"
                      : undefined,
                }}
              >
                {formatTimer(effect.remainingSec ?? 0)}
              </span>
            )}

            {/* Crisp hover / focus tooltip */}
            {isHovered && (
              <div
                role="tooltip"
                style={{
                  position: "absolute",
                  zIndex: 60,
                  ...(isVertical
                    ? { left: "calc(100% + 10px)", top: 0 }
                    : { top: "calc(100% + 8px)", left: "50%", transform: "translateX(-50%)" }),
                  minWidth: 168,
                  maxWidth: 230,
                  padding: "8px 10px",
                  background: "var(--mc-card-bg)",
                  border: `2px solid ${mainBorder}`,
                  boxShadow:
                    "inset 0 0 0 1px var(--mc-card-border-mid), 0 0 0 2px var(--mc-card-border-outer), var(--mc-shadow-lg)",
                  pointerEvents: "none",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    marginBottom: effect.description || hasTimer ? 4 : 0,
                  }}
                >
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 900,
                      color: isBuff ? "var(--mc-cyan)" : "#FF8A80",
                      textShadow: "var(--mc-text-shadow-sm)",
                    }}
                  >
                    {effect.name}
                    {effect.stacks && effect.stacks > 1 && (
                      <span style={{ color: "var(--mc-gold)", marginLeft: 4 }}>
                        ×{effect.stacks}
                      </span>
                    )}
                  </span>
                  <span
                    style={{
                      fontSize: 9,
                      fontWeight: 800,
                      padding: "1px 4px",
                      color: isBuff ? "#0B1416" : "#FFF5F5",
                      background: isBuff ? "var(--mc-gold)" : "var(--mc-redstone)",
                      letterSpacing: "0.05em",
                      flexShrink: 0,
                    }}
                  >
                    {isBuff ? "BUFF" : "DEBUFF"}
                  </span>
                </div>

                {effect.description && (
                  <div
                    style={{
                      fontSize: 11,
                      lineHeight: 1.4,
                      color: "var(--mc-text-secondary)",
                      marginBottom: hasTimer ? 4 : 0,
                    }}
                  >
                    {effect.description}
                  </div>
                )}

                {hasTimer && (
                  <div
                    style={{
                      fontSize: 10,
                      fontFamily: "var(--mc-font-numeral)",
                      fontVariantNumeric: "tabular-nums",
                      color: isUrgent ? "var(--mc-gold)" : "var(--mc-text-muted)",
                    }}
                  >
                    剩余 {formatTimer(effect.remainingSec ?? 0)}
                    {hasDuration && ` / ${formatTimer(effect.durationSec ?? 0)}`}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
