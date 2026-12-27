import React, { useId, useRef } from "react";
import { useMcUi } from "../core";
import { buildOctagonPoints, useElementSize } from "./hooks";

export interface GildedOctagonPanelProps {
  /** Octagon chamfer size in px (default 12). */
  chamfer?: number;
  /** Switches inner gilded border to an animated 4fps dashed marquee. */
  marquee?: boolean;
  /** Renders sculpted diamond crown gems at top and bottom center edges. */
  crownGems?: boolean;
  /** Increment/change this key to replay a diagonal specular sheen sweep. */
  sheenKey?: string | number;
  /** Disables idle/sheen/marquee animations for deterministic capture. */
  staticMode?: boolean;
  /** Accent tint for the crown gems and optional marquee secondary dash. */
  accentColor?: string;
  width?: number | string;
  height?: number | string;
  aspectRatio?: string | number;
  padding?: string | number;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  ariaLabel?: string;
}

const CrownGem: React.FC<{ cx: number; cy: number; color: string }> = ({
  cx,
  cy,
  color,
}) => (
  <g transform={`translate(${cx}, ${cy})`}>
    {/* Outer obsidian seat */}
    <polygon points="0,-9 9,0 0,9 -9,0" fill="#0A0E0F" />
    {/* Gold bezel */}
    <polygon points="0,-7 7,0 0,7 -7,0" fill="#FFD54F" />
    {/* Gem facet */}
    <polygon points="0,-4.5 4.5,0 0,4.5 -4.5,0" fill={color} />
    {/* Specular top-left glint */}
    <polygon points="0,-4.5 0,0 -4.5,0" fill="#FFF8D8" fillOpacity={0.72} />
    <rect x={-1} y={-2.5} width={1.8} height={1.8} fill="#FFFFFF" />
  </g>
);

/**
 * Sculpted Octagonal Beveled Gilded Collector Panel.
 * Features obsidian chamfer frame, dark gold-slate interior gradient, top specular metallic rim,
 * 4 corner gilded rivets, optional top/bottom diamond crown gems, and diagonal sheen sweep.
 */
export const GildedOctagonPanel: React.FC<GildedOctagonPanelProps> = ({
  chamfer = 12,
  marquee = false,
  crownGems = false,
  sheenKey,
  staticMode = false,
  accentColor = "#FFD54F",
  width,
  height,
  aspectRatio,
  padding = "22px 24px",
  className,
  style,
  children,
  ariaLabel,
}) => {
  const { reducedMotion } = useMcUi();
  const uid = useId().replace(/:/g, "");
  const panelRef = useRef<HTMLDivElement | null>(null);
  const { width: w, height: h } = useElementSize(panelRef);

  const freezeMotion = staticMode || reducedMotion;
  const safeC = Math.max(4, chamfer);
  const clipPoly = `polygon(${safeC}px 0, calc(100% - ${safeC}px) 0, 100% ${safeC}px, 100% calc(100% - ${safeC}px), calc(100% - ${safeC}px) 100%, ${safeC}px 100%, 0 calc(100% - ${safeC}px), 0 ${safeC}px)`;

  const outerPoints = w > 0 && h > 0 ? buildOctagonPoints(w, h, safeC, 1) : "";
  const facePoints = w > 0 && h > 0 ? buildOctagonPoints(w, h, safeC, 3.5) : "";
  const goldBorderPoints = w > 0 && h > 0 ? buildOctagonPoints(w, h, safeC, 6.5) : "";
  const innerLinePoints = w > 0 && h > 0 ? buildOctagonPoints(w, h, safeC, 10) : "";

  const rOff = Math.max(10, Math.round(safeC + 4));
  const rivets =
    w > 48 && h > 48
      ? [
          { x: rOff, y: rOff },
          { x: w - rOff, y: rOff },
          { x: rOff, y: h - rOff },
          { x: w - rOff, y: h - rOff },
        ]
      : [];

  return (
    <div
      ref={panelRef}
      role={ariaLabel ? "region" : undefined}
      aria-label={ariaLabel}
      className={className}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        width,
        height,
        aspectRatio,
        padding,
        color: "var(--mc-text-primary, #f4f9f7)",
        fontFamily: "var(--mc-font-pixel)",
        background: w === 0 ? "var(--mc-gilded-bg-bot, rgba(18, 22, 22, 0.98))" : "transparent",
        filter:
          "drop-shadow(0 10px 18px rgba(0, 0, 0, 0.65)) drop-shadow(0 0 12px rgba(255, 213, 79, 0.14))",
        ...style,
      }}
    >
      {marquee && (
        <style>{`
          @keyframes mc-gilded-marquee-${uid} {
            to { stroke-dashoffset: -36; }
          }
        `}</style>
      )}

      {/* Sculpted Octagon SVG Frame */}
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
            overflow: "visible",
            display: "block",
          }}
        >
          <defs>
            <linearGradient id={`gilded-bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--mc-gilded-bg-top, rgba(34, 30, 22, 0.97))" />
              <stop offset="100%" stopColor="var(--mc-gilded-bg-bot, rgba(18, 22, 22, 0.98))" />
            </linearGradient>
            <linearGradient id={`gilded-rim-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--mc-gilded-rim, #FFF8D8)" />
              <stop offset="40%" stopColor="#FFD54F" />
              <stop offset="78%" stopColor="#B8861E" />
              <stop offset="100%" stopColor="#FFE98A" />
            </linearGradient>
            <radialGradient id={`gilded-glow-${uid}`} cx="50%" cy="18%" r="70%">
              <stop offset="0%" stopColor="rgba(255, 213, 79, 0.16)" />
              <stop offset="100%" stopColor="rgba(255, 213, 79, 0)" />
            </radialGradient>
          </defs>

          {/* Outer obsidian chamfer frame */}
          <polygon
            points={outerPoints}
            fill="#0A0E0F"
            stroke="#0A0E0F"
            strokeWidth={2}
          />

          {/* Metallic gold-bevel under-edge */}
          <polygon
            points={facePoints}
            fill={`url(#gilded-bg-${uid})`}
            stroke={`url(#gilded-rim-${uid})`}
            strokeWidth={2.5}
          />

          {/* Warm radial interior highlight */}
          <polygon points={facePoints} fill={`url(#gilded-glow-${uid})`} />

          {/* Top specular metallic rim */}
          <line
            x1={safeC + 6}
            y1={4.5}
            x2={w - safeC - 6}
            y2={4.5}
            stroke="var(--mc-gilded-rim, #FFF8D8)"
            strokeWidth={1.6}
            strokeOpacity={0.92}
          />

          {/* Inner gilded frame (solid or animated dashed marquee) */}
          {marquee ? (
            <>
              <polygon
                points={goldBorderPoints}
                fill="none"
                stroke="#4A340A"
                strokeWidth={2}
              />
              <polygon
                points={goldBorderPoints}
                fill="none"
                stroke={accentColor}
                strokeWidth={2}
                strokeDasharray="10 8"
                style={{
                  animation: freezeMotion
                    ? "none"
                    : `mc-gilded-marquee-${uid} 1.2s steps(6, end) infinite`,
                }}
              />
            </>
          ) : (
            <polygon
              points={goldBorderPoints}
              fill="none"
              stroke="#FFD54F"
              strokeWidth={1.5}
              strokeOpacity={0.85}
            />
          )}

          {/* Delicate secondary hairline */}
          <polygon
            points={innerLinePoints}
            fill="none"
            stroke="rgba(255, 248, 216, 0.22)"
            strokeWidth={1}
          />

          {/* 4 corner gilded rivets */}
          {rivets.map((r, i) => (
            <g key={i} transform={`translate(${r.x}, ${r.y})`}>
              <rect x={-3.5} y={-3.5} width={7} height={7} fill="#0A0E0F" />
              <rect x={-2.5} y={-2.5} width={5} height={5} fill="#B8861E" />
              <rect x={-2} y={-2} width={3.5} height={3.5} fill="#FFD54F" />
              <rect x={-2} y={-2} width={1.5} height={1.5} fill="#FFF8D8" />
            </g>
          ))}

          {/* Optional top & bottom center diamond crown gems */}
          {crownGems && w > 64 && (
            <>
              <CrownGem cx={w / 2} cy={4} color={accentColor} />
              <CrownGem cx={w / 2} cy={h - 4} color={accentColor} />
            </>
          )}
        </svg>
      )}

      {/* Optional diagonal specular sheen sweep (HTML layer clipped to octagon) */}
      {sheenKey !== undefined && !freezeMotion && (
        <div
          key={String(sheenKey)}
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 3,
            clipPath: clipPoly,
            overflow: "hidden",
            pointerEvents: "none",
            zIndex: 2,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: "-30%",
              bottom: "-30%",
              left: 0,
              width: "36%",
              background:
                "linear-gradient(90deg, rgba(255,248,216,0) 0%, rgba(255,248,216,0.22) 50%, rgba(255,248,216,0) 100%)",
              animation: "mc-sheen-sweep 860ms cubic-bezier(0.22, 1, 0.36, 1) forwards",
            }}
          />
        </div>
      )}

      {/* Inner Content Container clipped to octagon */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          flex: 1,
          clipPath: clipPoly,
        }}
      >
        {children}
      </div>
    </div>
  );
};
