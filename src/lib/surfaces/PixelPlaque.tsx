import React, { useId, useRef, useState } from "react";
import { useMcUi } from "../core";
import { buildOctagonPoints, useElementSize } from "./hooks";

export interface PixelPlaqueProps {
  /** 45-degree chamfer size in px (default 7). */
  chamfer?: number;
  /** Enables hover brightening, active bevel inversion, sound, and button semantics. */
  interactive?: boolean;
  /** Controlled pressed state override. */
  pressed?: boolean;
  /** Controlled hovered state override. */
  hovered?: boolean;
  /** White impact flash overlay intensity in range [0, 1]. */
  flash?: number;
  /** Optional accent color for the inner rim stroke and glow. */
  accentColor?: string;
  width?: number | string;
  height?: number | string;
  padding?: string | number;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  ariaLabel?: string;
  type?: "button" | "submit" | "reset";
}

/**
 * Signature Slate-Teal Octagonal Chamfered Plaque.
 * Uses ResizeObserver + SVG integer geometry so 45-degree chamfers stay razor-sharp
 * and undistorted at any responsive width/height.
 */
export const PixelPlaque: React.FC<PixelPlaqueProps> = ({
  chamfer = 7,
  interactive,
  pressed: pressedProp,
  hovered: hoveredProp,
  flash = 0,
  accentColor,
  width,
  height,
  padding = "10px 16px",
  onClick,
  disabled = false,
  className,
  style,
  children,
  ariaLabel,
  type = "button",
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const uid = useId().replace(/:/g, "");
  const containerRef = useRef<HTMLElement | null>(null);
  const { width: w, height: h } = useElementSize(containerRef);

  const [internalHovered, setInternalHovered] = useState(false);
  const [internalPressed, setInternalPressed] = useState(false);

  const isInteractive = (interactive ?? Boolean(onClick)) && !disabled;
  const isInteractiveElement = interactive ?? Boolean(onClick);
  const isHovered = hoveredProp ?? internalHovered;
  const isPressed = pressedProp ?? internalPressed;
  const clampedFlash = Math.max(0, Math.min(1, flash));

  const safeC = Math.max(0, chamfer);
  const clipPoly = `polygon(${safeC}px 0, calc(100% - ${safeC}px) 0, 100% ${safeC}px, 100% calc(100% - ${safeC}px), calc(100% - ${safeC}px) 100%, ${safeC}px 100%, 0 calc(100% - ${safeC}px), 0 ${safeC}px)`;

  const handleMouseEnter = () => {
    if (!isInteractive) return;
    setInternalHovered(true);
    playSound("hover");
  };

  const handleMouseLeave = () => {
    if (internalHovered) setInternalHovered(false);
    if (internalPressed) setInternalPressed(false);
  };

  const handlePointerDown = () => {
    if (!isInteractive) return;
    setInternalPressed(true);
  };

  const handlePointerUp = () => {
    if (internalPressed) setInternalPressed(false);
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (!isInteractive) return;
    playSound("click");
    onClick?.(event);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (!isInteractive) return;
    if (event.key === " " || event.key === "Enter") {
      setInternalPressed(true);
    }
  };

  const handleKeyUp = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === " " || event.key === "Enter") {
      setInternalPressed(false);
    }
  };

  const topLeftBevel = isPressed
    ? "var(--mc-plaque-bevel-dark, #203030)"
    : isHovered
      ? "#b9d4d2"
      : "var(--mc-plaque-bevel-light, #9AB5B3)";
  const bottomRightBevel = isPressed
    ? "var(--mc-plaque-bevel-light, #9AB5B3)"
    : "var(--mc-plaque-bevel-dark, #203030)";

  const outerPoints = w > 0 && h > 0 ? buildOctagonPoints(w, h, safeC, 0.75) : "";
  const facePoints = w > 0 && h > 0 ? buildOctagonPoints(w, h, safeC, 2.5) : "";
  const innerRimPoints = w > 0 && h > 0 ? buildOctagonPoints(w, h, safeC, 5.5) : "";

  const rivetOffset = Math.max(7, Math.round(safeC + 3));
  const rivetPositions =
    w > 34 && h > 30
      ? [
          { x: rivetOffset, y: rivetOffset },
          { x: w - rivetOffset - 3, y: rivetOffset },
          { x: rivetOffset, y: h - rivetOffset - 3 },
          { x: w - rivetOffset - 3, y: h - rivetOffset - 3 },
        ]
      : [];

  const innerC = Math.max(0, safeC - 1.04);
  const bInset = 3.2;
  const maxBC = w > 0 && h > 0 ? Math.min((w - bInset * 2) / 2, (h - bInset * 2) / 2) : innerC;
  const bc = Math.max(0, Math.min(innerC, maxBC));

  const sharedStyle: React.CSSProperties = {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width,
    height,
    padding,
    margin: 0,
    border: "none",
    background: w === 0 ? "var(--mc-plaque-mid, #395050)" : "transparent",
    clipPath: w === 0 ? clipPoly : undefined,
    color: "var(--mc-text-primary, #f4f9f7)",
    fontFamily: "var(--mc-font-pixel)",
    fontSize: "inherit",
    fontWeight: 700,
    lineHeight: 1.25,
    textAlign: "left",
    textShadow: "var(--mc-text-shadow-sm, 1px 1px 0 #0d120f)",
    cursor: isInteractive ? "pointer" : disabled ? "not-allowed" : "default",
    opacity: disabled ? 0.56 : 1,
    userSelect: isInteractive ? "none" : undefined,
    WebkitTapHighlightColor: "transparent",
    transform: isPressed
      ? "scale(0.95) translateY(1px)"
      : isHovered && isInteractive
        ? "translateY(-1px)"
        : "none",
    filter: isPressed
      ? "drop-shadow(1px 1px 0 #0a1011) brightness(0.94)"
      : isHovered && isInteractive
        ? `drop-shadow(2px 4px 0 #0a1011) brightness(1.13)${accentColor ? ` drop-shadow(0 0 8px ${accentColor}55)` : ""}`
        : "drop-shadow(2px 3px 0 #0a1011)",
    transition: reducedMotion
      ? "none"
      : "transform 110ms cubic-bezier(0.22, 1, 0.36, 1), filter 140ms ease, opacity 140ms ease",
    ...style,
  };

  const innerContent = (
    <>
      {w > 0 && h > 0 && (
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
            display: "block",
            overflow: "visible",
          }}
        >
          <defs>
            <linearGradient id={`plaque-bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--mc-plaque-top, #466262)" />
              <stop offset="52%" stopColor="var(--mc-plaque-mid, #395050)" />
              <stop offset="100%" stopColor="var(--mc-plaque-bot, #2F4444)" />
            </linearGradient>
          </defs>

          {/* Outer dark obsidian outline */}
          <polygon
            points={outerPoints}
            fill="var(--mc-plaque-border, #111919)"
            stroke="var(--mc-plaque-border, #111919)"
            strokeWidth={1.5}
          />

          {/* Main Slate-Teal gradient body */}
          <polygon points={facePoints} fill={`url(#plaque-bg-${uid})`} />

          {/* Top & left bevel highlight (or shadow when pressed) */}
          <polyline
            points={`${bInset},${h - bInset - bc} ${bInset},${bInset + bc} ${bInset + bc},${bInset} ${w - bInset - bc},${bInset} ${w - bInset},${bInset + bc}`}
            fill="none"
            stroke={topLeftBevel}
            strokeWidth={2}
            strokeLinecap="square"
            strokeLinejoin="miter"
          />

          {/* Bottom & right bevel shadow (or highlight when pressed) */}
          <polyline
            points={`${w - bInset},${bInset + bc} ${w - bInset},${h - bInset - bc} ${w - bInset - bc},${h - bInset} ${bInset + bc},${h - bInset} ${bInset},${h - bInset - bc}`}
            fill="none"
            stroke={bottomRightBevel}
            strokeWidth={2}
            strokeLinecap="square"
            strokeLinejoin="miter"
          />

          {/* Optional accent inner rim */}
          {accentColor && (
            <polygon
              points={innerRimPoints}
              fill="none"
              stroke={accentColor}
              strokeWidth={1.5}
              strokeOpacity={isHovered ? 0.95 : 0.72}
            />
          )}

          {/* Subtle top specular line */}
          <line
            x1={bInset + bc + 2}
            y1={bInset + 2}
            x2={w - bInset - bc - 2}
            y2={bInset + 2}
            stroke={isPressed ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.16)"}
            strokeWidth={1}
          />

          {/* 4 corner pixel rivets */}
          {rivetPositions.map((pos, idx) => (
            <g key={idx}>
              <rect
                x={pos.x}
                y={pos.y}
                width={3}
                height={3}
                fill="var(--mc-plaque-rivet-lo, #7B9694)"
              />
              <rect
                x={pos.x}
                y={pos.y}
                width={2}
                height={2}
                fill={
                  isHovered
                    ? "#d8eeec"
                    : "var(--mc-plaque-rivet-hi, #B4CECC)"
                }
              />
            </g>
          ))}

          {/* Flash overlay for impact / shoulder-bump choreography */}
          {clampedFlash > 0 && (
            <polygon
              points={facePoints}
              fill="#FFFFFF"
              fillOpacity={clampedFlash * 0.85}
            />
          )}
        </svg>
      )}

      <span
        style={{
          position: "relative",
          zIndex: 1,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          width: "100%",
          height: "100%",
        }}
      >
        {children}
      </span>
    </>
  );

  const combinedClass = [
    isInteractiveElement ? "mc-focusable" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  if (isInteractiveElement) {
    return (
      <button
        ref={(el) => {
          containerRef.current = el;
        }}
        type={type}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-pressed={pressedProp !== undefined ? pressedProp : undefined}
        className={combinedClass || undefined}
        style={sharedStyle}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
      >
        {innerContent}
      </button>
    );
  }

  return (
    <div
      ref={(el) => {
        containerRef.current = el;
      }}
      role={ariaLabel ? "region" : undefined}
      aria-label={ariaLabel}
      className={combinedClass || undefined}
      style={sharedStyle}
    >
      {innerContent}
    </div>
  );
};
