import React from "react";
import { MC_ICON_PATHS } from "../core";
import type { BuiltInIconName, SurfaceMode } from "../core";
import { PixelIcon } from "../core";

/**
 * Deterministic 0..1 pseudo-random helper keyed by integer index and seed.
 */
export function seededRandom(seed: number, index: number): number {
  const x = Math.sin((seed + 1) * 12.9898 + (index + 1) * 78.233) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Turn any string or number key into a stable integer seed.
 */
export function hashSeed(input: string | number): number {
  const str = String(input);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0) % 100000;
}

/**
 * 45-degree octagonal chamfer clip-path helper matching VoxelMC material specs.
 */
export function chamferClip(size = 8): string {
  return `polygon(${size}px 0, calc(100% - ${size}px) 0, 100% ${size}px, 100% calc(100% - ${size}px), calc(100% - ${size}px) 100%, ${size}px 100%, 0 calc(100% - ${size}px), 0 ${size}px)`;
}

/**
 * Surface styling presets mapping VoxelMC's 5 core materials to inline styles.
 */
export function getSurfacePalette(mode: SurfaceMode = "standard") {
  switch (mode) {
    case "hidden":
      return {
        outerBg: "var(--mc-hidden-border, #100D18)",
        bg: "linear-gradient(180deg, rgba(38, 26, 56, 0.98) 0%, rgba(22, 16, 34, 0.98) 100%)",
        innerBorder: "#FFD54F",
        midBorder: "#A978F8",
        accent: "#C59BFF",
        accentSecondary: "#FFD54F",
        glow: "rgba(169, 120, 248, 0.42)",
        rivetHi: "#FFF099",
        rivetLo: "#A978F8",
        sparkle: "purple-gold" as const,
      };
    case "gilded":
      return {
        outerBg: "#0A0E0F",
        bg: "linear-gradient(180deg, rgba(40, 34, 24, 0.98) 0%, rgba(20, 23, 22, 0.99) 100%)",
        innerBorder: "#FFD54F",
        midBorder: "#FFF8D8",
        accent: "#FFD54F",
        accentSecondary: "#FFF099",
        glow: "rgba(255, 213, 79, 0.34)",
        rivetHi: "#FFF8D8",
        rivetLo: "#C99A2E",
        sparkle: "gold" as const,
      };
    case "emerald":
      return {
        outerBg: "#091410",
        bg: "linear-gradient(180deg, rgba(24, 52, 41, 0.98) 0%, rgba(15, 32, 26, 0.98) 100%)",
        innerBorder: "#5AF0A4",
        midBorder: "#2E8A63",
        accent: "#4EE89B",
        accentSecondary: "#FFE066",
        glow: "rgba(78, 232, 155, 0.32)",
        rivetHi: "#B6FFD8",
        rivetLo: "#2D9B6A",
        sparkle: "green" as const,
      };
    case "redstone":
      return {
        outerBg: "#170A0B",
        bg: "linear-gradient(180deg, rgba(58, 24, 26, 0.98) 0%, rgba(32, 14, 15, 0.98) 100%)",
        innerBorder: "#FF8A80",
        midBorder: "#B73836",
        accent: "#EF5350",
        accentSecondary: "#FFD54F",
        glow: "rgba(239, 83, 80, 0.38)",
        rivetHi: "#FFCDD2",
        rivetLo: "#C62828",
        sparkle: "gold" as const,
      };
    case "standard":
    default:
      return {
        outerBg: "var(--mc-card-border-outer, #0C100D)",
        bg: "linear-gradient(180deg, rgba(36, 48, 42, 0.97) 0%, rgba(22, 30, 26, 0.98) 100%)",
        innerBorder: "var(--mc-card-border-inner, #DCE5D8)",
        midBorder: "var(--mc-card-border-mid, #4E5E52)",
        accent: "var(--mc-accent, #FFD859)",
        accentSecondary: "var(--mc-accent-secondary, #FFF099)",
        glow: "var(--mc-accent-glow, rgba(255, 213, 79, 0.25))",
        rivetHi: "#E6EFE5",
        rivetLo: "#6A7D72",
        sparkle: "gold" as const,
      };
  }
}

/**
 * 4-corner pixel rivets for octagonal plaques and gilded panels.
 */
export const CornerRivets: React.FC<{
  colorHi?: string;
  colorLo?: string;
  offset?: number;
  size?: number;
}> = ({ colorHi = "#FFF8D8", colorLo = "#8A7A50", offset = 7, size = 4 }) => {
  const base: React.CSSProperties = {
    position: "absolute",
    width: size,
    height: size,
    background: colorHi,
    boxShadow: `1px 1px 0 ${colorLo}, 0 0 0 1px rgba(0,0,0,0.65)`,
    pointerEvents: "none",
    zIndex: 4,
  };
  return (
    <>
      <span style={{ ...base, top: offset, left: offset }} />
      <span style={{ ...base, top: offset, right: offset }} />
      <span style={{ ...base, bottom: offset, left: offset }} />
      <span style={{ ...base, bottom: offset, right: offset }} />
    </>
  );
};

/**
 * Animated 4fps stepped purple-gold marquee dashed border for hidden & legendary tiers.
 */
export const MarqueeBorderOverlay: React.FC<{
  variant?: "hidden" | "legendary";
  phaseFrame?: number;
  inset?: number;
  radius?: number;
  strokeWidth?: number;
  animated?: boolean;
}> = ({
  variant = "hidden",
  phaseFrame,
  inset = 2,
  radius = 4,
  strokeWidth = 3,
  animated = true,
}) => {
  const primary = variant === "legendary" ? "#FFD54F" : "#FFD54F";
  const secondary = variant === "legendary" ? "#FF9E2C" : "#A978F8";
  const steppedOffset =
    phaseFrame !== undefined ? -Math.floor(phaseFrame / 15) * 11 : 0;

  return (
    <svg
      aria-hidden="true"
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      style={{
        position: "absolute",
        inset,
        width: `calc(100% - ${inset * 2}px)`,
        height: `calc(100% - ${inset * 2}px)`,
        pointerEvents: "none",
        zIndex: 5,
        overflow: "visible",
      }}
    >
      <rect
        x="1"
        y="1"
        width="calc(100% - 2px)"
        height="calc(100% - 2px)"
        rx={radius}
        fill="none"
        stroke={secondary}
        strokeWidth={strokeWidth}
        strokeDasharray="11 11"
        strokeDashoffset={phaseFrame !== undefined ? steppedOffset : 0}
        style={
          phaseFrame === undefined && animated
            ? { animation: "mc-marquee-dash 1.0s steps(4, end) infinite" }
            : undefined
        }
      />
      <rect
        x="1"
        y="1"
        width="calc(100% - 2px)"
        height="calc(100% - 2px)"
        rx={radius}
        fill="none"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeDasharray="11 11"
        strokeDashoffset={phaseFrame !== undefined ? steppedOffset + 11 : 11}
        style={
          phaseFrame === undefined && animated
            ? { animation: "mc-marquee-dash 1.0s steps(4, end) infinite reverse" }
            : undefined
        }
      />
    </svg>
  );
};

/**
 * Square silver-beveled RPG icon slot used across AchievementToast, QuestTriggerCard, etc.
 */
export const SilverIconSlot: React.FC<{
  icon: BuiltInIconName;
  size?: number;
  iconSize?: number;
  iconColor?: string;
  accentGlow?: string;
  hiddenMode?: boolean;
  style?: React.CSSProperties;
}> = ({
  icon,
  size = 48,
  iconSize,
  iconColor = "#FFD54F",
  accentGlow,
  hiddenMode = false,
  style,
}) => {
  const inner = iconSize ?? Math.round(size * 0.64);
  const isPng = icon in MC_ICON_PATHS;
  return (
    <div
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: hiddenMode
          ? "linear-gradient(145deg, #3A2756 0%, #1F1530 100%)"
          : "linear-gradient(145deg, #434E4C 0%, #262E2C 100%)",
        border: "2px solid #0C100D",
        boxShadow: hiddenMode
          ? `inset 2px 2px 0 #E6D2FF, inset -2px -2px 0 #6C4BA0, 0 0 12px ${accentGlow ?? "rgba(169,120,248,0.45)"}`
          : `inset 2px 2px 0 #DCE5D8, inset -2px -2px 0 #6A7673${accentGlow ? `, 0 0 10px ${accentGlow}` : ""}`,
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 3,
          border: hiddenMode ? "1px solid rgba(255,213,79,0.55)" : "1px solid rgba(255,255,255,0.2)",
          pointerEvents: "none",
        }}
      />
      <PixelIcon
        name={icon}
        size={inner}
        color={isPng ? undefined : iconColor}
        style={{
          filter: hiddenMode
            ? "drop-shadow(0 0 6px rgba(197, 155, 255, 0.7))"
            : "drop-shadow(0 2px 0 rgba(0,0,0,0.65))",
        }}
      />
    </div>
  );
};
