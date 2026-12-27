import React, { useState } from "react";
import { PixelIcon, useMcUi } from "../core";
import type { BuiltInIconName, ControlSize } from "../core";

export type PixelIconButtonVariant = "plaque" | "stone" | "gold" | "hidden";

export interface PixelIconButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  icon: BuiltInIconName;
  label?: string;
  badge?: number | string;
  active?: boolean;
  size?: ControlSize;
  variant?: PixelIconButtonVariant;
  ariaLabel: string;
}

const SIZE_MAP: Record<ControlSize, { box: number; icon: number; labelSize: number; badgeFont: number }> = {
  sm: { box: 34, icon: 18, labelSize: 10, badgeFont: 9 },
  md: { box: 42, icon: 24, labelSize: 11, badgeFont: 10 },
  lg: { box: 52, icon: 28, labelSize: 12, badgeFont: 11 },
  xl: { box: 62, icon: 34, labelSize: 13, badgeFont: 12 },
};

const VARIANT_MAP: Record<
  PixelIconButtonVariant,
  {
    bg: string;
    bgHover: string;
    bgActive: string;
    hi: string;
    lo: string;
    border: string;
    text: string;
    glow: string;
    chamfer?: boolean;
  }
> = {
  plaque: {
    bg: "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 55%, var(--mc-plaque-bot) 100%)",
    bgHover: "linear-gradient(180deg, #5a7d7d 0%, #466565 55%, #375252 100%)",
    bgActive: "linear-gradient(180deg, #253636 0%, #304747 100%)",
    hi: "var(--mc-plaque-bevel-light)",
    lo: "var(--mc-plaque-bevel-dark)",
    border: "var(--mc-plaque-border)",
    text: "var(--mc-text-primary)",
    glow: "0 0 12px var(--mc-accent-glow)",
    chamfer: true,
  },
  stone: {
    bg: "linear-gradient(180deg, var(--mc-stone-top) 0%, var(--mc-stone-mid) 55%, var(--mc-stone-bot) 100%)",
    bgHover: "linear-gradient(180deg, var(--mc-stone-hover-top) 0%, var(--mc-stone-hover-bot) 100%)",
    bgActive: "linear-gradient(180deg, #686c6e 0%, #838789 100%)",
    hi: "var(--mc-stone-bevel-hi)",
    lo: "var(--mc-stone-bevel-lo)",
    border: "var(--mc-stone-border)",
    text: "#ffffff",
    glow: "0 0 12px rgba(255, 255, 255, 0.25)",
  },
  gold: {
    bg: "linear-gradient(180deg, #ffd859 0%, #e0a524 55%, #bd8214 100%)",
    bgHover: "linear-gradient(180deg, #ffe78a 0%, #f2b938 100%)",
    bgActive: "linear-gradient(180deg, #9d680e 0%, #c78b1b 100%)",
    hi: "#fff4c2",
    lo: "#754b08",
    border: "#1d1404",
    text: "#ffd859",
    glow: "0 0 14px rgba(255, 213, 79, 0.45)",
    chamfer: true,
  },
  hidden: {
    bg: "linear-gradient(180deg, #4b346c 0%, #382553 55%, #27193c 100%)",
    bgHover: "linear-gradient(180deg, #5e4386 0%, #463067 100%)",
    bgActive: "linear-gradient(180deg, #211433 0%, #31204b 100%)",
    hi: "#d3b5ff",
    lo: "#1b102c",
    border: "#ffd54f",
    text: "#e9d8ff",
    glow: "0 0 16px rgba(169, 120, 248, 0.55)",
    chamfer: true,
  },
};

export const PixelIconButton = React.forwardRef<HTMLButtonElement, PixelIconButtonProps>(
  (
    {
      icon,
      label,
      badge,
      active = false,
      size = "md",
      variant = "plaque",
      ariaLabel,
      disabled = false,
      onClick,
      onMouseEnter,
      onMouseLeave,
      onMouseDown,
      onMouseUp,
      style,
      className,
      type = "button",
      ...rest
    },
    ref
  ) => {
    const { playSound, reducedMotion } = useMcUi();
    const [hovered, setHovered] = useState(false);
    const [pressed, setPressed] = useState(false);

    const sz = SIZE_MAP[size];
    const pal = VARIANT_MAP[variant];
    const isPressed = !disabled && (pressed || active);

    const hasBadge = badge !== undefined && badge !== null && badge !== "";
    const badgeText =
      typeof badge === "number" && badge > 99 ? "99+" : String(badge ?? "");

    const buttonBoxStyle: React.CSSProperties = {
      position: "relative",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: sz.box,
      height: sz.box,
      padding: 0,
      background: isPressed ? pal.bgActive : hovered && !disabled ? pal.bgHover : pal.bg,
      border: `2px solid ${active ? "var(--mc-gold)" : pal.border}`,
      clipPath: pal.chamfer
        ? "polygon(5px 0, calc(100% - 5px) 0, 100% 5px, 100% calc(100% - 5px), calc(100% - 5px) 100%, 5px 100%, 0 calc(100% - 5px), 0 5px)"
        : undefined,
      boxShadow: isPressed
        ? `inset -2px -2px 0 ${pal.hi}, inset 2px 2px 0 ${pal.lo}, ${active ? pal.glow : "0 1px 0 rgba(0,0,0,0.75)"}`
        : `inset 2px 2px 0 ${hovered && !disabled ? "#ffffff" : pal.hi}, inset -2px -2px 0 ${pal.lo}, 0 3px 0 rgba(10,16,17,0.82)${hovered && !disabled ? `, ${pal.glow}` : ""}`,
      transform: disabled
        ? "translateY(0)"
        : pressed
          ? "translateY(2px)"
          : hovered
            ? "translateY(-1px)"
            : "translateY(0)",
      cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.5 : 1,
      filter: disabled ? "grayscale(0.5)" : undefined,
      transition: reducedMotion
        ? "none"
        : "transform 90ms steps(2, end), background 120ms ease, box-shadow 120ms ease",
    };

    return (
      <div
        className={className}
        style={{
          display: "inline-flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 4,
          position: "relative",
          ...style,
        }}
      >
        <div style={{ position: "relative", display: "inline-flex" }}>
          <button
            ref={ref}
            type={type}
            disabled={disabled}
            aria-label={ariaLabel}
            aria-pressed={active}
            className="mc-focusable"
            style={buttonBoxStyle}
            onMouseEnter={(e) => {
              if (!disabled) {
                setHovered(true);
                playSound("hover");
              }
              onMouseEnter?.(e);
            }}
            onMouseLeave={(e) => {
              setHovered(false);
              setPressed(false);
              onMouseLeave?.(e);
            }}
            onMouseDown={(e) => {
              if (!disabled) setPressed(true);
              onMouseDown?.(e);
            }}
            onMouseUp={(e) => {
              setPressed(false);
              onMouseUp?.(e);
            }}
            onClick={(e) => {
              if (disabled) {
                e.preventDefault();
                return;
              }
              playSound("click");
              onClick?.(e);
            }}
            {...rest}
          >
            <PixelIcon
              name={icon}
              size={sz.icon}
              color={variant === "gold" ? "#1d1404" : pal.text}
            />
          </button>

          {hasBadge && (
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                top: -5,
                right: -6,
                minWidth: 18,
                height: 18,
                padding: "0 4px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "var(--mc-font-numeral)",
                fontSize: sz.badgeFont,
                fontWeight: 800,
                lineHeight: 1,
                color: "#ffffff",
                background: "var(--mc-redstone)",
                border: "2px solid #120606",
                boxShadow: "inset 1px 1px 0 #ff9e9b, 1px 2px 0 rgba(0,0,0,0.7)",
                pointerEvents: "none",
              }}
            >
              {badgeText}
            </span>
          )}
        </div>

        {label && (
          <span
            style={{
              fontFamily: "var(--mc-font-pixel)",
              fontSize: sz.labelSize,
              fontWeight: active ? 700 : 500,
              lineHeight: 1.1,
              color: active ? "var(--mc-gold)" : "var(--mc-text-secondary)",
              textShadow: "var(--mc-text-shadow-sm)",
              whiteSpace: "nowrap",
              userSelect: "none",
            }}
          >
            {label}
          </span>
        )}
      </div>
    );
  }
);

PixelIconButton.displayName = "PixelIconButton";
