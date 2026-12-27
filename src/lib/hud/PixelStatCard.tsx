import React, { useState } from "react";
import {
  MC_RARITY_SPECS,
  PixelIcon,
  useMcUi,
  useSpringValue,
  type BuiltInIconName,
  type McBaseProps,
  type RarityTier,
} from "../core";

export interface PixelStatCardProps extends McBaseProps {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  formatValue?: (n: number) => string;
  icon?: BuiltInIconName;
  accent?: string;
  delta?: number | string;
  deltaLabel?: string;
  deltaDirection?: "up" | "down" | "neutral";
  sparkline?: number[];
  rarity?: RarityTier;
  subtitle?: string;
  onClick?: () => void;
}

const CHAMFER_MD =
  "polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px)";

export const PixelStatCard: React.FC<PixelStatCardProps> = ({
  label,
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  formatValue,
  icon,
  accent,
  delta,
  deltaLabel,
  deltaDirection,
  sparkline,
  rarity,
  subtitle,
  onClick,
  className,
  style,
}) => {
  const { reducedMotion, playSound } = useMcUi();
  const [hovered, setHovered] = useState(false);

  const animatedVal = useSpringValue(value, { damping: 16, stiffness: 195, mass: 0.74 });
  const displayRaw = reducedMotion ? value : animatedVal;
  const formatted = formatValue
    ? formatValue(displayRaw)
    : displayRaw.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });

  const raritySpec = rarity ? MC_RARITY_SPECS[rarity] : null;
  const resolvedAccent = accent ?? raritySpec?.color ?? "var(--mc-accent, #FFD859)";

  // Infer trend direction
  const inferredDir: "up" | "down" | "neutral" =
    deltaDirection ??
    (typeof delta === "number"
      ? delta > 0
        ? "up"
        : delta < 0
          ? "down"
          : "neutral"
      : typeof delta === "string"
        ? delta.trim().startsWith("+")
          ? "up"
          : delta.trim().startsWith("-")
            ? "down"
            : "neutral"
        : "neutral");

  const deltaColor =
    inferredDir === "up" ? "#5AF0A4" : inferredDir === "down" ? "#FF8A80" : "#CFD8DC";
  const deltaBg =
    inferredDir === "up"
      ? "rgba(22, 62, 42, 0.9)"
      : inferredDir === "down"
        ? "rgba(68, 22, 24, 0.9)"
        : "rgba(44, 56, 58, 0.9)";
  const deltaArrow = inferredDir === "up" ? "▲" : inferredDir === "down" ? "▼" : "◆";
  const deltaText =
    typeof delta === "number" ? `${delta > 0 ? "+" : ""}${delta}%` : delta;

  // Sparkline bars normalization
  const maxSpark = sparkline && sparkline.length > 0 ? Math.max(...sparkline, 1) : 1;
  const minSpark = sparkline && sparkline.length > 0 ? Math.min(...sparkline, 0) : 0;
  const sparkSpan = Math.max(1, maxSpark - minSpark);

  const Tag = onClick ? "button" : "div";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      className={onClick ? `mc-focusable${className ? ` ${className}` : ""}` : className}
      onClick={
        onClick
          ? () => {
              playSound("click");
              onClick();
            }
          : undefined
      }
      onMouseEnter={() => {
        setHovered(true);
        if (onClick) playSound("hover");
      }}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative",
        display: "block",
        width: "100%",
        textAlign: "left",
        padding: 3,
        border: "none",
        font: "inherit",
        color: "inherit",
        background: "#0A0E0F",
        clipPath: CHAMFER_MD,
        cursor: onClick ? "pointer" : "default",
        transform: onClick && hovered && !reducedMotion ? "translateY(-2px)" : "none",
        transition: reducedMotion ? "none" : "transform 110ms ease",
        filter: "drop-shadow(0 5px 8px rgba(0, 0, 0, 0.52))",
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          clipPath: CHAMFER_MD,
          padding: "14px 16px",
          background: raritySpec
            ? `linear-gradient(180deg, ${raritySpec.bg} 0%, rgba(16, 24, 24, 0.98) 100%)`
            : "linear-gradient(180deg, rgba(46, 62, 62, 0.96) 0%, rgba(26, 38, 38, 0.98) 100%)",
          boxShadow: raritySpec
            ? `inset 2px 2px 0 ${raritySpec.border}, inset -2px -2px 0 rgba(0,0,0,0.45), inset 0 0 18px ${raritySpec.glow}`
            : `inset 2px 2px 0 var(--mc-plaque-bevel-light), inset -2px -2px 0 var(--mc-plaque-bevel-dark)`,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        {/* Top gold/accent hairline */}
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 0,
            left: 10,
            right: 10,
            height: 2,
            background: `linear-gradient(90deg, transparent, ${resolvedAccent}, transparent)`,
            opacity: 0.78,
            pointerEvents: "none",
          }}
        />

        {/* Header row: Label + Icon Medallion */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 800,
                color: "var(--mc-text-secondary)",
                textShadow: "var(--mc-text-shadow-sm)",
                letterSpacing: 0.3,
              }}
            >
              {label}
            </span>
            {subtitle && (
              <span
                style={{
                  fontSize: 11,
                  color: "var(--mc-text-muted)",
                  lineHeight: 1.2,
                }}
              >
                {subtitle}
              </span>
            )}
          </div>

          {icon && (
            <span
              aria-hidden="true"
              style={{
                width: 40,
                height: 40,
                flexShrink: 0,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                background: "rgba(12, 20, 22, 0.75)",
                border: `2px solid ${resolvedAccent}`,
                boxShadow: `inset 1px 1px 0 rgba(255,255,255,0.22), 0 0 10px color-mix(in srgb, ${resolvedAccent} 22%, transparent)`,
              }}
            >
              <PixelIcon name={icon} size={24} alt="" />
            </span>
          )}
        </div>

        {/* Main Value + Delta Pill */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div
            style={{
              fontFamily: "var(--mc-font-numeral)",
              fontWeight: 900,
              fontSize: 28,
              lineHeight: 1.05,
              color: "var(--mc-text-primary)",
              textShadow: `0 0 10px color-mix(in srgb, ${resolvedAccent} 28%, transparent), 2px 2px 0 #0A0E0F`,
            }}
          >
            {prefix && (
              <span style={{ fontSize: 18, color: resolvedAccent, marginRight: 2 }}>{prefix}</span>
            )}
            {formatted}
            {suffix && (
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 800,
                  color: "var(--mc-text-secondary)",
                  marginLeft: 3,
                }}
              >
                {suffix}
              </span>
            )}
          </div>

          {deltaText !== undefined && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 3,
                  padding: "2px 7px",
                  fontFamily: "var(--mc-font-numeral)",
                  fontSize: 11,
                  fontWeight: 900,
                  color: deltaColor,
                  background: deltaBg,
                  border: `1.5px solid ${deltaColor}`,
                  boxShadow: "1px 1px 0 #0A0E0F",
                  lineHeight: 1.2,
                  whiteSpace: "nowrap",
                }}
              >
                <span>{deltaText}</span>
                <span style={{ fontSize: 9 }}>{deltaArrow}</span>
              </span>
              {deltaLabel && (
                <span style={{ fontSize: 10, color: "var(--mc-text-muted)", whiteSpace: "nowrap" }}>
                  {deltaLabel}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Optional Pixel Mini Sparkline Bar Chart */}
        {sparkline && sparkline.length > 0 && (
          <div
            aria-hidden="true"
            style={{
              display: "flex",
              alignItems: "flex-end",
              gap: 3,
              height: 30,
              paddingTop: 4,
              borderTop: "1px dashed rgba(154, 181, 179, 0.2)",
            }}
          >
            {sparkline.map((pt, idx) => {
              const pct = Math.max(14, Math.round(((pt - minSpark) / sparkSpan) * 100));
              const isLast = idx === sparkline.length - 1;
              return (
                <span
                  key={idx}
                  style={{
                    flex: 1,
                    height: `${pct}%`,
                    background: isLast
                      ? resolvedAccent
                      : `linear-gradient(180deg, color-mix(in srgb, ${resolvedAccent} 68%, transparent) 0%, color-mix(in srgb, ${resolvedAccent} 26%, transparent) 100%)`,
                    border: "1px solid rgba(10, 16, 17, 0.7)",
                    boxShadow: isLast
                      ? `0 0 8px color-mix(in srgb, ${resolvedAccent} 55%, transparent)`
                      : "none",
                    transition: reducedMotion ? "none" : "height 220ms ease",
                  }}
                />
              );
            })}
          </div>
        )}
      </div>
    </Tag>
  );
};
