import React, { useCallback, useEffect, useRef, useState } from "react";
import { PixelIcon, useMcUi } from "../core";
import type { ControlSize, CustomIconName } from "../core";

export type McStoneButtonVariant =
  | "stone"
  | "emerald"
  | "gold"
  | "redstone"
  | "amethyst"
  | "plaque"
  | "ghost";

export interface McStoneButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color"> {
  label?: React.ReactNode;
  variant?: McStoneButtonVariant;
  size?: ControlSize;
  leftIcon?: CustomIconName;
  rightIcon?: CustomIconName;
  hotkey?: string;
  loading?: boolean;
  error?: boolean;
  fullWidth?: boolean;
  sparkleOnClick?: boolean;
  pressed?: boolean;
  hovered?: boolean;
  focused?: boolean;
}

interface VariantPalette {
  bgIdle: string;
  bgHover: string;
  bgActive: string;
  bevelHi: string;
  bevelHiHover: string;
  bevelLo: string;
  border: string;
  text: string;
  textShadow: string;
  sparkColor: string;
  glow?: string;
  chamfer?: boolean;
}

const VARIANT_PALETTES: Record<McStoneButtonVariant, VariantPalette> = {
  stone: {
    bgIdle: "linear-gradient(180deg, var(--mc-stone-top) 0%, var(--mc-stone-mid) 52%, var(--mc-stone-bot) 100%)",
    bgHover: "linear-gradient(180deg, var(--mc-stone-hover-top) 0%, #d4d8d5 52%, var(--mc-stone-hover-bot) 100%)",
    bgActive: "linear-gradient(180deg, #6b6f71 0%, #7d8183 55%, #8a8e90 100%)",
    bevelHi: "var(--mc-stone-bevel-hi)",
    bevelHiHover: "#ffffff",
    bevelLo: "var(--mc-stone-bevel-lo)",
    border: "var(--mc-stone-border)",
    text: "#ffffff",
    textShadow: "2px 2px 0 #1f2224",
    sparkColor: "#ffd54f",
  },
  emerald: {
    bgIdle: "linear-gradient(180deg, #54d48e 0%, #31a86c 52%, #248554 100%)",
    bgHover: "linear-gradient(180deg, #74ebb0 0%, #42c982 52%, #2fa066 100%)",
    bgActive: "linear-gradient(180deg, #1d6d45 0%, #278858 55%, #309f68 100%)",
    bevelHi: "#b4f9d3",
    bevelHiHover: "#e9fff3",
    bevelLo: "#124d2f",
    border: "#091b11",
    text: "#ffffff",
    textShadow: "2px 2px 0 #0a2e1b",
    sparkColor: "#6bffec",
    glow: "0 0 14px rgba(78, 232, 155, 0.34)",
  },
  gold: {
    bgIdle: "linear-gradient(180deg, #ffd859 0%, #e5a928 52%, #c98916 100%)",
    bgHover: "linear-gradient(180deg, #ffe78a 0%, #f5bd3a 52%, #db9b20 100%)",
    bgActive: "linear-gradient(180deg, #a87010 0%, #c88918 55%, #db9e24 100%)",
    bevelHi: "#fff3b8",
    bevelHiHover: "#fffdf0",
    bevelLo: "#7a4f09",
    border: "#1d1404",
    text: "#1d1404",
    textShadow: "1px 1px 0 rgba(255, 245, 196, 0.55)",
    sparkColor: "#fff099",
    glow: "0 0 14px rgba(255, 213, 79, 0.42)",
  },
  redstone: {
    bgIdle: "linear-gradient(180deg, #ef5c58 0%, #c93734 52%, #a22724 100%)",
    bgHover: "linear-gradient(180deg, #ff7c78 0%, #e04845 52%, #ba312e 100%)",
    bgActive: "linear-gradient(180deg, #801d1b 0%, #a22724 55%, #b83330 100%)",
    bevelHi: "#ffb3b0",
    bevelHiHover: "#ffe3e2",
    bevelLo: "#5c1412",
    border: "#1c0707",
    text: "#ffffff",
    textShadow: "2px 2px 0 #3a0b0a",
    sparkColor: "#ff9e9b",
    glow: "0 0 14px var(--mc-redstone-glow)",
  },
  amethyst: {
    bgIdle: "linear-gradient(180deg, #b584ff 0%, #8951db 52%, #6c38b8 100%)",
    bgHover: "linear-gradient(180deg, #cba7ff 0%, #9f6bef 52%, #7f49cc 100%)",
    bgActive: "linear-gradient(180deg, #522891 0%, #6b38b5 55%, #7e48cc 100%)",
    bevelHi: "#e4d1ff",
    bevelHiHover: "#f6efff",
    bevelLo: "#3b1b6d",
    border: "#130924",
    text: "#ffffff",
    textShadow: "2px 2px 0 #230f42",
    sparkColor: "#ffd54f",
    glow: "0 0 16px rgba(169, 120, 248, 0.44)",
  },
  plaque: {
    bgIdle: "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 52%, var(--mc-plaque-bot) 100%)",
    bgHover: "linear-gradient(180deg, #5a7c7c 0%, #486666 52%, #3a5555 100%)",
    bgActive: "linear-gradient(180deg, #243535 0%, #2f4545 55%, #395252 100%)",
    bevelHi: "var(--mc-plaque-bevel-light)",
    bevelHiHover: "#cfe5e3",
    bevelLo: "var(--mc-plaque-bevel-dark)",
    border: "var(--mc-plaque-border)",
    text: "var(--mc-text-primary)",
    textShadow: "2px 2px 0 #0d1515",
    sparkColor: "#6bffec",
    chamfer: true,
  },
  ghost: {
    bgIdle: "rgba(18, 28, 30, 0.25)",
    bgHover: "rgba(70, 98, 98, 0.36)",
    bgActive: "rgba(24, 38, 40, 0.56)",
    bevelHi: "rgba(154, 181, 179, 0.35)",
    bevelHiHover: "rgba(255, 213, 79, 0.7)",
    bevelLo: "rgba(10, 16, 17, 0.5)",
    border: "rgba(142, 165, 161, 0.48)",
    text: "var(--mc-text-primary)",
    textShadow: "1px 1px 0 #0a1011",
    sparkColor: "#ffd54f",
  },
};

const SIZE_SPECS: Record<
  ControlSize,
  {
    height: number;
    paddingX: number;
    fontSize: number;
    iconSize: number;
    gap: number;
    bevel: number;
    borderWidth: number;
    blockSize: number;
  }
> = {
  sm: {
    height: 32,
    paddingX: 12,
    fontSize: 12,
    iconSize: 15,
    gap: 6,
    bevel: 2,
    borderWidth: 2,
    blockSize: 5,
  },
  md: {
    height: 40,
    paddingX: 16,
    fontSize: 14,
    iconSize: 18,
    gap: 8,
    bevel: 3,
    borderWidth: 3,
    blockSize: 6,
  },
  lg: {
    height: 48,
    paddingX: 22,
    fontSize: 15,
    iconSize: 20,
    gap: 10,
    bevel: 4,
    borderWidth: 3,
    blockSize: 7,
  },
  xl: {
    height: 58,
    paddingX: 28,
    fontSize: 17,
    iconSize: 24,
    gap: 12,
    bevel: 4,
    borderWidth: 4,
    blockSize: 8,
  },
};

interface SparkParticle {
  id: number;
  dx: number;
  dy: number;
  size: number;
  color: string;
}

const SPARK_VECTORS = [
  { dx: -26, dy: -22 },
  { dx: 0, dy: -30 },
  { dx: 26, dy: -20 },
  { dx: -28, dy: 16 },
  { dx: 4, dy: 26 },
  { dx: 28, dy: 14 },
];

export const McStoneButton = React.forwardRef<HTMLButtonElement, McStoneButtonProps>(
  (
    {
      label,
      children,
      variant = "stone",
      size = "md",
      leftIcon,
      rightIcon,
      hotkey,
      loading = false,
      error = false,
      disabled = false,
      fullWidth = false,
      sparkleOnClick = false,
      pressed,
      hovered,
      focused,
      onClick,
      onMouseEnter,
      onMouseLeave,
      onMouseDown,
      onMouseUp,
      onFocus,
      onBlur,
      style,
      className,
      type = "button",
      ...rest
    },
    ref
  ) => {
    const { playSound, reducedMotion } = useMcUi();
    const [internalHover, setInternalHover] = useState(false);
    const [internalActive, setInternalActive] = useState(false);
    const [internalFocusVisible, setInternalFocusVisible] = useState(false);
    const [loadingStep, setLoadingStep] = useState(0);
    const [shaking, setShaking] = useState(false);
    const [sparks, setSparks] = useState<SparkParticle[]>([]);
    const [sparkActive, setSparkActive] = useState(false);
    const prevErrorRef = useRef(error);
    const sparkIdRef = useRef(0);
    const sparkTimerRef = useRef<number | null>(null);

    const isDisabled = disabled || loading;
    const isHovered = !isDisabled && (hovered ?? internalHover);
    const isActive = !isDisabled && (pressed ?? internalActive);
    const isFocused = focused ?? internalFocusVisible;

    const palette = VARIANT_PALETTES[variant];
    const sz = SIZE_SPECS[size];

    useEffect(() => {
      if (!loading) return;
      if (reducedMotion) {
        setLoadingStep(1);
        return;
      }
      const timer = window.setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % 3);
      }, 240);
      return () => window.clearInterval(timer);
    }, [loading, reducedMotion]);

    useEffect(() => {
      if (error && !prevErrorRef.current) {
        playSound("error_buzz");
        if (!reducedMotion) {
          setShaking(true);
          const timer = window.setTimeout(() => setShaking(false), 420);
          prevErrorRef.current = error;
          return () => window.clearTimeout(timer);
        }
      }
      prevErrorRef.current = error;
      return undefined;
    }, [error, playSound, reducedMotion]);

    useEffect(() => {
      return () => {
        if (sparkTimerRef.current !== null) {
          window.clearTimeout(sparkTimerRef.current);
        }
      };
    }, []);

    const triggerSparks = useCallback(() => {
      if (reducedMotion) return;
      const baseId = sparkIdRef.current + 1;
      sparkIdRef.current = baseId + SPARK_VECTORS.length;
      const next: SparkParticle[] = SPARK_VECTORS.map((vec, idx) => ({
        id: baseId + idx,
        dx: vec.dx,
        dy: vec.dy,
        size: idx % 2 === 0 ? 6 : 4,
        color: idx % 3 === 0 ? "#ffffff" : palette.sparkColor,
      }));
      setSparkActive(false);
      setSparks(next);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setSparkActive(true));
      });
      if (sparkTimerRef.current !== null) window.clearTimeout(sparkTimerRef.current);
      sparkTimerRef.current = window.setTimeout(() => {
        setSparks([]);
        setSparkActive(false);
      }, 420);
    }, [palette.sparkColor, reducedMotion]);

    const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!isDisabled) {
        setInternalHover(true);
        playSound("hover");
      }
      onMouseEnter?.(e);
    };

    const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
      setInternalHover(false);
      setInternalActive(false);
      onMouseLeave?.(e);
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!isDisabled) setInternalActive(true);
      onMouseDown?.(e);
    };

    const handleMouseUp = (e: React.MouseEvent<HTMLButtonElement>) => {
      setInternalActive(false);
      onMouseUp?.(e);
    };

    const handleFocus = (e: React.FocusEvent<HTMLButtonElement>) => {
      try {
        if (e.currentTarget.matches(":focus-visible")) {
          setInternalFocusVisible(true);
        }
      } catch {
        setInternalFocusVisible(true);
      }
      onFocus?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLButtonElement>) => {
      setInternalFocusVisible(false);
      onBlur?.(e);
    };

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (isDisabled) {
        e.preventDefault();
        return;
      }
      playSound("click");
      if (sparkleOnClick) triggerSparks();
      onClick?.(e);
    };

    const b = sz.bevel;
    const bevelShadow =
      variant === "ghost"
        ? isActive
          ? `inset 2px 2px 0 ${palette.bevelLo}, inset -1px -1px 0 ${palette.bevelHi}`
          : `inset 1px 1px 0 ${isHovered ? palette.bevelHiHover : palette.bevelHi}`
        : isActive
          ? `inset -${b}px -${b}px 0 ${palette.bevelHi}, inset ${b}px ${b}px 0 ${palette.bevelLo}`
          : `inset ${b}px ${b}px 0 ${isHovered ? palette.bevelHiHover : palette.bevelHi}, inset -${b}px -${b}px 0 ${palette.bevelLo}`;

    const dropShadow = isActive
      ? "0 1px 0 rgba(10, 16, 17, 0.85)"
      : isHovered
        ? `0 5px 0 rgba(10, 16, 17, 0.78)${palette.glow ? `, ${palette.glow}` : ""}`
        : "0 3px 0 rgba(10, 16, 17, 0.82)";

    const errorGlow = error ? ", 0 0 0 2px var(--mc-redstone), 0 0 14px var(--mc-redstone-glow)" : "";

    const translateY = isDisabled
      ? 0
      : isActive
        ? 2
        : isHovered
          ? -1
          : 0;

    const borderColor = error ? "var(--mc-redstone)" : palette.border;
    const content = children ?? label;
    const clipPath = palette.chamfer
      ? "polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)"
      : undefined;

    const buttonStyle: React.CSSProperties = {
      position: "relative",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: sz.gap,
      width: fullWidth ? "100%" : undefined,
      minHeight: sz.height,
      padding: `0 ${sz.paddingX}px`,
      fontFamily: "var(--mc-font-pixel)",
      fontSize: sz.fontSize,
      fontWeight: 700,
      letterSpacing: "0.02em",
      lineHeight: 1.1,
      color: isDisabled && !loading ? "#a6b0ad" : palette.text,
      textShadow: isDisabled && !loading ? "1px 1px 0 #181c1d" : palette.textShadow,
      background: isActive
        ? palette.bgActive
        : isHovered
          ? palette.bgHover
          : palette.bgIdle,
      border: `${sz.borderWidth}px solid ${borderColor}`,
      borderRadius: 0,
      clipPath,
      boxShadow: `${bevelShadow}, ${dropShadow}${errorGlow}`,
      transform: `translateY(${translateY}px)`,
      cursor: isDisabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.56 : 1,
      filter: disabled ? "grayscale(0.45)" : undefined,
      userSelect: "none",
      whiteSpace: "nowrap",
      outline: isFocused ? "3px dashed #FFD54F" : "none",
      outlineOffset: isFocused ? 3 : 0,
      transition: reducedMotion
        ? "none"
        : "transform 90ms steps(2, end), background 120ms ease, box-shadow 120ms ease, filter 120ms ease",
      animation: shaking ? "mc-error-shake 0.42s ease" : undefined,
      ...style,
    };

    const hotkeyBadgeStyle: React.CSSProperties = {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      minWidth: sz.fontSize + 6,
      height: sz.fontSize + 6,
      padding: "0 4px",
      marginLeft: 2,
      fontFamily: "var(--mc-font-mono)",
      fontSize: Math.max(10, sz.fontSize - 3),
      fontWeight: 700,
      lineHeight: 1,
      color: variant === "gold" ? "#ffe99e" : "#ffd54f",
      background: "rgba(10, 16, 17, 0.72)",
      border: "1px solid rgba(255, 213, 79, 0.65)",
      boxShadow: "inset 0 -1px 0 rgba(0, 0, 0, 0.5)",
      textShadow: "none",
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        aria-invalid={error || undefined}
        aria-pressed={pressed}
        className={`mc-focusable${className ? ` ${className}` : ""}`}
        style={buttonStyle}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onClick={handleClick}
        {...rest}
      >
        {loading ? (
          <span
            aria-label="加载中"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                style={{
                  width: sz.blockSize,
                  height: sz.blockSize,
                  background:
                    idx === loadingStep
                      ? variant === "gold"
                        ? "#1d1404"
                        : "#ffd54f"
                      : variant === "gold"
                        ? "rgba(29, 20, 4, 0.35)"
                        : "rgba(255, 255, 255, 0.38)",
                  boxShadow:
                    idx === loadingStep
                      ? "0 0 6px rgba(255, 213, 79, 0.85)"
                      : "none",
                  transform: idx === loadingStep ? "translateY(-2px)" : "translateY(0)",
                  transition: reducedMotion ? "none" : "transform 120ms steps(2, end), background 120ms steps(2, end)",
                }}
              />
            ))}
          </span>
        ) : (
          leftIcon && (
            <PixelIcon
              name={leftIcon}
              size={sz.iconSize}
              color={palette.text}
            />
          )
        )}

        {content !== undefined && content !== null && (
          <span style={{ display: "inline-flex", alignItems: "center" }}>
            {content}
          </span>
        )}

        {!loading && rightIcon && (
          <PixelIcon
            name={rightIcon}
            size={sz.iconSize}
            color={palette.text}
          />
        )}

        {hotkey && !loading && (
          <span style={hotkeyBadgeStyle} aria-hidden="true">
            {hotkey}
          </span>
        )}

        {sparks.length > 0 && (
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              overflow: "visible",
            }}
          >
            {sparks.map((s) => (
              <span
                key={s.id}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  width: s.size,
                  height: s.size,
                  background: s.color,
                  boxShadow: `0 0 6px ${s.color}`,
                  transform: sparkActive
                    ? `translate(calc(-50% + ${s.dx}px), calc(-50% + ${s.dy}px)) rotate(45deg) scale(0.15)`
                    : "translate(-50%, -50%) rotate(45deg) scale(1.1)",
                  opacity: sparkActive ? 0 : 1,
                  transition: "transform 360ms cubic-bezier(0.22, 1, 0.36, 1), opacity 360ms ease-out",
                }}
              />
            ))}
          </span>
        )}
      </button>
    );
  }
);

McStoneButton.displayName = "McStoneButton";
