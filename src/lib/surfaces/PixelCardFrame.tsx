import React, { useId, useRef, useState } from "react";
import { useMcUi } from "../core";
import type { SurfaceMode } from "../core";
import { useElementSize } from "./hooks";

export interface PixelCardFrameProps {
  mode?: SurfaceMode;
  header?: React.ReactNode;
  badge?: React.ReactNode;
  footer?: React.ReactNode;
  interactive?: boolean;
  /** Shows a diagonal specular sheen sweep when hovered or explicitly true. */
  sheen?: boolean;
  padding?: string | number;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  ariaLabel?: string;
}

interface ModePalette {
  bg: string;
  outer: string;
  inner: string;
  mid: string;
  rivet: string;
  headerBg: string;
  divider: string;
  glow: string;
  marquee?: boolean;
}

const MODE_PALETTES: Record<SurfaceMode, ModePalette> = {
  standard: {
    bg: "var(--mc-card-bg, rgba(28, 36, 30, 0.96))",
    outer: "var(--mc-card-border-outer, #0C100D)",
    inner: "var(--mc-card-border-inner, #DCE5D8)",
    mid: "var(--mc-card-border-mid, #4E5E52)",
    rivet: "#DCE5D8",
    headerBg: "rgba(255, 255, 255, 0.035)",
    divider: "rgba(220, 229, 216, 0.18)",
    glow: "rgba(0, 0, 0, 0)",
  },
  hidden: {
    bg: "var(--mc-hidden-bg, rgba(26, 22, 34, 0.96))",
    outer: "var(--mc-hidden-border, #100D18)",
    inner: "#FFD54F",
    mid: "#6A47A6",
    rivet: "#FFD54F",
    headerBg: "rgba(169, 120, 248, 0.11)",
    divider: "rgba(197, 155, 255, 0.28)",
    glow: "rgba(169, 120, 248, 0.34)",
    marquee: true,
  },
  gilded: {
    bg: "linear-gradient(180deg, rgba(36, 31, 22, 0.97) 0%, rgba(20, 22, 20, 0.98) 100%)",
    outer: "#0A0E0F",
    inner: "#FFD54F",
    mid: "#7D5F1A",
    rivet: "#FFF8D8",
    headerBg: "rgba(255, 213, 79, 0.09)",
    divider: "rgba(255, 213, 79, 0.28)",
    glow: "rgba(255, 213, 79, 0.24)",
  },
  emerald: {
    bg: "linear-gradient(180deg, rgba(20, 40, 32, 0.97) 0%, rgba(12, 25, 20, 0.98) 100%)",
    outer: "#07140D",
    inner: "#4EE89B",
    mid: "#1E6644",
    rivet: "#B5FCE0",
    headerBg: "rgba(78, 232, 155, 0.08)",
    divider: "rgba(78, 232, 155, 0.26)",
    glow: "rgba(78, 232, 155, 0.26)",
  },
  redstone: {
    bg: "linear-gradient(180deg, rgba(42, 20, 22, 0.97) 0%, rgba(24, 12, 14, 0.98) 100%)",
    outer: "#18080A",
    inner: "#EF5350",
    mid: "#7A2524",
    rivet: "#FFB4B2",
    headerBg: "rgba(239, 83, 80, 0.09)",
    divider: "rgba(239, 83, 80, 0.28)",
    glow: "rgba(239, 83, 80, 0.26)",
  },
};

const CORNER_TRANSFORMS = [
  { key: "tl", pos: { top: 0, left: 0 } as React.CSSProperties, t: undefined },
  { key: "tr", pos: { top: 0, right: 0 } as React.CSSProperties, t: "scale(-1, 1)" },
  { key: "bl", pos: { bottom: 0, left: 0 } as React.CSSProperties, t: "scale(1, -1)" },
  { key: "br", pos: { bottom: 0, right: 0 } as React.CSSProperties, t: "scale(-1, -1)" },
];

const NOTCH_CLIP_PATH =
  "polygon(10px 0, calc(100% - 10px) 0, calc(100% - 10px) 4px, calc(100% - 4px) 4px, calc(100% - 4px) 10px, 100% 10px, 100% calc(100% - 10px), calc(100% - 4px) calc(100% - 10px), calc(100% - 4px) calc(100% - 4px), calc(100% - 10px) calc(100% - 4px), calc(100% - 10px) 100%, 10px 100%, 10px calc(100% - 4px), 4px calc(100% - 4px), 4px calc(100% - 10px), 0 calc(100% - 10px), 0 10px, 4px 10px, 4px 4px, 10px 4px)";

function buildNotchedPath(w: number, h: number, inset: number): string {
  const n = 10;
  const s = 4;
  const x0 = inset;
  const y0 = inset;
  const x1 = w - inset;
  const y1 = h - inset;
  const r = (v: number) => Number(v.toFixed(1));
  return [
    `M ${r(x0 + n)} ${r(y0)}`,
    `H ${r(x1 - n)}`,
    `V ${r(y0 + s)}`,
    `H ${r(x1 - s)}`,
    `V ${r(y0 + n)}`,
    `H ${r(x1)}`,
    `V ${r(y1 - n)}`,
    `H ${r(x1 - s)}`,
    `V ${r(y1 - s)}`,
    `H ${r(x1 - n)}`,
    `V ${r(y1)}`,
    `H ${r(x0 + n)}`,
    `V ${r(y1 - s)}`,
    `H ${r(x0 + s)}`,
    `V ${r(y1 - n)}`,
    `H ${r(x0)}`,
    `V ${r(y0 + n)}`,
    `H ${r(x0 + s)}`,
    `V ${r(y0 + s)}`,
    `H ${r(x0 + n)}`,
    "Z",
  ].join(" ");
}

/**
 * Olive-Charcoal Notched-Corner Double-Line Card with 10x10px stepped pixel corners.
 * Supports all 5 SurfaceModes: standard, hidden (4fps gold/purple marquee), gilded, emerald, redstone.
 */
export const PixelCardFrame: React.FC<PixelCardFrameProps> = ({
  mode = "standard",
  header,
  badge,
  footer,
  interactive,
  sheen = false,
  padding = "16px 18px",
  onClick,
  disabled = false,
  className,
  style,
  children,
  ariaLabel,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const uid = useId().replace(/:/g, "");
  const cardRef = useRef<HTMLDivElement | null>(null);
  const { width: w, height: h } = useElementSize(cardRef);

  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);

  const palette = MODE_PALETTES[mode];
  const isInteractive = (interactive ?? Boolean(onClick)) && !disabled;
  const isInteractiveElement = interactive ?? Boolean(onClick);
  const showSheen = !reducedMotion && (sheen || (isInteractive && hovered));

  const handleMouseEnter = () => {
    if (!isInteractive) return;
    setHovered(true);
    playSound("hover");
  };

  const handleMouseLeave = () => {
    setHovered(false);
    setPressed(false);
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (!isInteractive) return;
    playSound("click");
    onClick?.(event);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (!isInteractive) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setPressed(true);
    }
  };

  const handleKeyUp = (event: React.KeyboardEvent<HTMLElement>) => {
    if (!isInteractive) return;
    if (event.key === "Enter" || event.key === " ") {
      setPressed(false);
      playSound("click");
      onClick?.(event as unknown as React.MouseEvent<HTMLElement>);
    }
  };

  const marqueePath = w > 28 && h > 28 ? buildNotchedPath(w, h, 5.5) : "";

  const wrapperStyle: React.CSSProperties = {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    clipPath: NOTCH_CLIP_PATH,
    background: palette.bg,
    color: "var(--mc-text-primary, #f4f9f7)",
    fontFamily: "var(--mc-font-pixel)",
    cursor: isInteractive ? "pointer" : disabled ? "not-allowed" : "default",
    opacity: disabled ? 0.58 : 1,
    transform: pressed
      ? "translateY(1px) scale(0.988)"
      : isInteractive && hovered
        ? "translateY(-2px)"
        : "translateY(0)",
    filter:
      isInteractive && hovered
        ? `drop-shadow(0 8px 12px rgba(0,0,0,0.56)) drop-shadow(0 0 12px ${palette.glow})`
        : palette.marquee
          ? `drop-shadow(0 6px 10px rgba(0,0,0,0.58)) drop-shadow(0 0 10px ${palette.glow})`
          : "drop-shadow(0 5px 0 rgba(8, 12, 10, 0.72))",
    boxShadow: palette.marquee
      ? "inset 0 0 22px rgba(169, 120, 248, 0.28)"
      : `inset 0 0 16px ${palette.glow}`,
    transition: reducedMotion
      ? "none"
      : "transform 150ms cubic-bezier(0.22, 1, 0.36, 1), filter 180ms ease, opacity 140ms ease",
    overflow: "hidden",
    ...style,
  };

  const combinedClass = [
    isInteractiveElement ? "mc-focusable" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={cardRef}
      role={isInteractiveElement ? "button" : ariaLabel ? "region" : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      aria-disabled={isInteractiveElement && disabled ? true : undefined}
      aria-label={ariaLabel}
      className={combinedClass || undefined}
      style={wrapperStyle}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onPointerDown={() => isInteractive && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onClick={isInteractiveElement ? handleClick : undefined}
      onKeyDown={isInteractiveElement ? handleKeyDown : undefined}
      onKeyUp={isInteractiveElement ? handleKeyUp : undefined}
    >
      {/* Inline scoped keyframes for crisp 4fps hidden marquee stepping */}
      {palette.marquee && (
        <style>{`
          @keyframes mc-card-marquee-gold-${uid} {
            0%, 49% { stroke-dashoffset: 0; opacity: 1; }
            50%, 100% { stroke-dashoffset: -22; opacity: 0.92; }
          }
          @keyframes mc-card-marquee-purple-${uid} {
            0%, 49% { stroke-dashoffset: -11; opacity: 0.92; }
            50%, 100% { stroke-dashoffset: -33; opacity: 1; }
          }
        `}</style>
      )}

      {/* Outer 4px obsidian border edges */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          zIndex: 3,
          border: `4px solid ${palette.outer}`,
          boxSizing: "border-box",
        }}
      />

      {/* Mid bevel frame (2px) */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 4,
          pointerEvents: "none",
          zIndex: 3,
          border: `2px solid ${palette.mid}`,
          boxSizing: "border-box",
        }}
      />

      {/* Inner bright line (for non-marquee modes) */}
      {!palette.marquee && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 6,
            pointerEvents: "none",
            zIndex: 3,
            border: `2px solid ${palette.inner}`,
            opacity: isInteractive && hovered ? 1 : 0.9,
            boxSizing: "border-box",
          }}
        />
      )}

      {/* Hidden mode: 4fps alternating gold/purple marquee dashed border */}
      {palette.marquee && w > 28 && h > 28 && (
        <svg
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: 4,
          }}
        >
          <path
            d={marqueePath}
            fill="none"
            stroke="#24163b"
            strokeWidth={3}
          />
          <path
            d={marqueePath}
            fill="none"
            stroke="#A978F8"
            strokeWidth={2.5}
            strokeDasharray="11 11"
            strokeDashoffset={-11}
            style={{
              animation: reducedMotion
                ? "none"
                : `mc-card-marquee-purple-${uid} 1s steps(4, end) infinite`,
            }}
          />
          <path
            d={marqueePath}
            fill="none"
            stroke="#FFD54F"
            strokeWidth={2.5}
            strokeDasharray="11 11"
            style={{
              animation: reducedMotion
                ? "none"
                : `mc-card-marquee-gold-${uid} 1s steps(4, end) infinite`,
            }}
          />
        </svg>
      )}

      {/* 4 Authentic 10x10px Stepped Pixel Corner Accents */}
      {CORNER_TRANSFORMS.map(({ key, pos, t }) => (
        <svg
          key={key}
          width={14}
          height={14}
          viewBox="0 0 14 14"
          aria-hidden="true"
          style={{
            position: "absolute",
            ...pos,
            transform: t,
            pointerEvents: "none",
            zIndex: 5,
            display: "block",
          }}
        >
          {/* Stepped obsidian corner fill */}
          <path
            d="M0 0H10V4H4V10H0V0Z"
            fill={palette.outer}
          />
          {/* Inner mid-bevel notch corner */}
          <path
            d="M10 4H14V6H6V14H4V10H10V4Z"
            fill={palette.mid}
          />
          {/* Bright stepped corner accent dot */}
          <path
            d="M10 6H14V8H8V14H6V10H10V6Z"
            fill={palette.inner}
          />
          {/* Inset pixel rivet dot */}
          <rect
            x={10}
            y={10}
            width={2.5}
            height={2.5}
            fill={palette.rivet}
          />
        </svg>
      ))}

      {/* Optional diagonal specular sheen sweep */}
      {showSheen && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            zIndex: 2,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: "-30%",
              bottom: "-30%",
              left: 0,
              width: "42%",
              background:
                "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,248,216,0.22) 50%, rgba(255,255,255,0) 100%)",
              animation: "mc-sheen-sweep 780ms cubic-bezier(0.22, 1, 0.36, 1) forwards",
            }}
          />
        </div>
      )}

      {/* Content Layer */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          flex: 1,
          margin: 8,
        }}
      >
        {(header !== undefined || badge !== undefined) && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              padding: "10px 14px",
              background: palette.headerBg,
              borderBottom: `2px solid ${palette.divider}`,
              fontWeight: 700,
              fontSize: 14,
              letterSpacing: "0.02em",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
              {header}
            </div>
            {badge !== undefined && (
              <div style={{ flexShrink: 0, display: "flex", alignItems: "center" }}>
                {badge}
              </div>
            )}
          </div>
        )}

        <div
          style={{
            padding,
            flex: 1,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {children}
        </div>

        {footer !== undefined && (
          <div
            style={{
              padding: "9px 14px",
              background: "rgba(0, 0, 0, 0.2)",
              borderTop: `2px solid ${palette.divider}`,
              fontSize: 12,
              color: "var(--mc-text-secondary, #c9d8d3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
