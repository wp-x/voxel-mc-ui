import React from "react";
import {
  MC_RARITY_SPECS,
  PixelIcon,
  useMcUi,
  type BuiltInIconName,
  type McBaseProps,
  type RarityTier,
} from "../core";

export type PixelBadgeVariant =
  | RarityTier
  | "neutral"
  | "info"
  | "success"
  | "warning"
  | "danger";

export interface PixelBadgeProps extends McBaseProps {
  variant?: PixelBadgeVariant;
  size?: "sm" | "md" | "lg";
  dot?: boolean;
  icon?: BuiltInIconName;
  pulse?: boolean;
  marquee?: boolean;
  children: React.ReactNode;
}

interface BadgeStyleSpec {
  color: string;
  bg: string;
  border: string;
  glow: string;
  defaultMarquee?: boolean;
}

const BADGE_VARIANTS: Record<PixelBadgeVariant, BadgeStyleSpec> = {
  common: {
    color: MC_RARITY_SPECS.common.color,
    bg: MC_RARITY_SPECS.common.bg,
    border: MC_RARITY_SPECS.common.border,
    glow: MC_RARITY_SPECS.common.glow,
  },
  uncommon: {
    color: MC_RARITY_SPECS.uncommon.color,
    bg: MC_RARITY_SPECS.uncommon.bg,
    border: MC_RARITY_SPECS.uncommon.border,
    glow: MC_RARITY_SPECS.uncommon.glow,
  },
  rare: {
    color: MC_RARITY_SPECS.rare.color,
    bg: MC_RARITY_SPECS.rare.bg,
    border: MC_RARITY_SPECS.rare.border,
    glow: MC_RARITY_SPECS.rare.glow,
  },
  epic: {
    color: MC_RARITY_SPECS.epic.color,
    bg: MC_RARITY_SPECS.epic.bg,
    border: MC_RARITY_SPECS.epic.border,
    glow: MC_RARITY_SPECS.epic.glow,
  },
  legendary: {
    color: MC_RARITY_SPECS.legendary.color,
    bg: MC_RARITY_SPECS.legendary.bg,
    border: MC_RARITY_SPECS.legendary.border,
    glow: MC_RARITY_SPECS.legendary.glow,
    defaultMarquee: true,
  },
  hidden: {
    color: MC_RARITY_SPECS.hidden.color,
    bg: MC_RARITY_SPECS.hidden.bg,
    border: MC_RARITY_SPECS.hidden.border,
    glow: MC_RARITY_SPECS.hidden.glow,
    defaultMarquee: true,
  },
  neutral: {
    color: "#DCE5E3",
    bg: "rgba(42, 54, 56, 0.92)",
    border: "#7B9694",
    glow: "rgba(123, 150, 148, 0.25)",
  },
  info: {
    color: "#6BFFEC",
    bg: "rgba(16, 48, 52, 0.92)",
    border: "#5CE1E6",
    glow: "rgba(92, 225, 230, 0.32)",
  },
  success: {
    color: "#5AF0A4",
    bg: "rgba(18, 48, 34, 0.92)",
    border: "#4EE89B",
    glow: "rgba(78, 232, 155, 0.32)",
  },
  warning: {
    color: "#FFD54F",
    bg: "rgba(56, 42, 14, 0.94)",
    border: "#FFAB40",
    glow: "rgba(255, 171, 64, 0.36)",
  },
  danger: {
    color: "#FF8A80",
    bg: "rgba(58, 20, 22, 0.94)",
    border: "#EF5350",
    glow: "rgba(239, 83, 80, 0.38)",
  },
};

const SIZE_MAP = {
  sm: { padding: "2px 6px", fontSize: 10, gap: 4, iconSize: 11, dotSize: 5 },
  md: { padding: "3px 9px", fontSize: 11, gap: 5, iconSize: 13, dotSize: 6 },
  lg: { padding: "4px 12px", fontSize: 13, gap: 6, iconSize: 15, dotSize: 7 },
} as const;

export const PixelBadge: React.FC<PixelBadgeProps> = ({
  variant = "neutral",
  size = "md",
  dot = false,
  icon,
  pulse = false,
  marquee,
  children,
  className,
  style,
}) => {
  const { reducedMotion } = useMcUi();
  const spec = BADGE_VARIANTS[variant];
  const dim = SIZE_MAP[size];
  const showMarquee = marquee ?? Boolean(spec.defaultMarquee);

  return (
    <span
      className={className}
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        gap: dim.gap,
        padding: dim.padding,
        fontSize: dim.fontSize,
        fontWeight: 800,
        lineHeight: 1.2,
        letterSpacing: 0.4,
        color: spec.color,
        background: spec.bg,
        border: showMarquee ? `2px dashed ${spec.border}` : `2px solid ${spec.border}`,
        boxShadow: `inset 1px 1px 0 rgba(255,255,255,0.18), 2px 2px 0 #0C100D${
          showMarquee || pulse ? `, 0 0 10px ${spec.glow}` : ""
        }`,
        textShadow: "var(--mc-text-shadow-sm)",
        whiteSpace: "nowrap",
        animation:
          !reducedMotion && (pulse || showMarquee)
            ? "mc-pulse-glow 1.2s steps(3) infinite"
            : "none",
        ...style,
      }}
    >
      {dot && (
        <span
          aria-hidden="true"
          style={{
            width: dim.dotSize,
            height: dim.dotSize,
            background: spec.color,
            boxShadow: `0 0 6px ${spec.color}`,
            flexShrink: 0,
          }}
        />
      )}
      {icon && <PixelIcon name={icon} size={dim.iconSize} color={spec.color} alt="" />}
      <span>{children}</span>
    </span>
  );
};
