import React, { useEffect, useRef, useState } from "react";
import { MC_SEASONAL_FRAMES, useMcUi } from "../core";
import type { SeasonalFrameTheme } from "../core";

export interface VoxelViewportFrameProps {
  theme: SeasonalFrameTheme;
  aspectRatio?: "16/9" | "4/3" | "1/1";
  /** Renders twinkling pixel stars around the outer frame edge. */
  showStars?: boolean;
  /** Renders 4-point diamond pixel sparkles at the 4 frame corners. */
  showSparkles?: boolean;
  /** Enables ambient seasonal glow behind the frame. */
  glow?: boolean;
  /** Holds the 12x7 pixel diagonal shutter wipe closed over the media slot. */
  shutterActive?: boolean;
  /** Changing this key triggers a 12x7 pixel diagonal shutter transition wipe. */
  transitionKey?: string | number;
  /** Freezes twinkling stars/sparkles and shutter transitions. */
  staticMode?: boolean;
  /** Optional caption rendered cleanly below the frame (zero occlusion). */
  caption?: React.ReactNode;
  width?: number | string;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

const SHUTTER_COLS = 12;
const SHUTTER_ROWS = 7;

/**
 * Calibrated from the actual alpha bounding box of all 4 seasonal frame PNGs:
 * Image size: 1536 x 1024
 * Transparent cutout hole: (288, 242) -> (1247, 781) = 960 x 540 (exact 16:9)
 */
const CUTOUT_LEFT_PCT = 18.75;
const CUTOUT_RIGHT_PCT = 18.75;
const CUTOUT_TOP_PCT = 23.6328;
const CUTOUT_BOTTOM_PCT = 23.6328;
const FRAME_TO_HOLE_RATIO = (540 / 960) * (1536 / 1024); // 0.84375

const THEME_ACCENTS: Record<
  SeasonalFrameTheme,
  { glow: string; sparkle: string; star: string; shutterA: string; shutterB: string }
> = {
  spring: {
    glow: "rgba(78, 232, 155, 0.36)",
    sparkle: "#A8FFD1",
    star: "#FFE066",
    shutterA: "#2A4A3C",
    shutterB: "#1C3229",
  },
  summer: {
    glow: "rgba(92, 225, 230, 0.38)",
    sparkle: "#98F5FF",
    star: "#FFF3A1",
    shutterA: "#244A58",
    shutterB: "#18333E",
  },
  autumn: {
    glow: "rgba(255, 171, 64, 0.4)",
    sparkle: "#FFE082",
    star: "#FFD54F",
    shutterA: "#583B24",
    shutterB: "#3D2717",
  },
  winter: {
    glow: "rgba(166, 224, 255, 0.4)",
    sparkle: "#E0F7FF",
    star: "#FFFFFF",
    shutterA: "#2B3F52",
    shutterB: "#1B2938",
  },
  vector: {
    glow: "rgba(255, 213, 79, 0.24)",
    sparkle: "#FFD54F",
    star: "#DCE5D8",
    shutterA: "#395050",
    shutterB: "#253636",
  },
};

const STAR_COORDS = [
  { top: "6%", left: "24%", size: 5, delay: "0s" },
  { top: "4%", left: "51%", size: 6, delay: "0.7s" },
  { top: "8%", right: "22%", size: 4, delay: "1.3s" },
  { bottom: "6%", left: "28%", size: 5, delay: "0.4s" },
  { bottom: "5%", right: "29%", size: 6, delay: "1.1s" },
  { top: "38%", left: "3%", size: 4, delay: "0.9s" },
  { top: "62%", right: "3%", size: 5, delay: "0.2s" },
];

const SPARKLE_CORNERS = [
  { key: "tl", style: { top: "14%", left: "11%" } as React.CSSProperties, delay: "0s" },
  { key: "tr", style: { top: "13%", right: "11%" } as React.CSSProperties, delay: "0.6s" },
  { key: "bl", style: { bottom: "13%", left: "11%" } as React.CSSProperties, delay: "1.1s" },
  { key: "br", style: { bottom: "14%", right: "11%" } as React.CSSProperties, delay: "0.35s" },
];

const SparkleSvg: React.FC<{ color: string; size?: number }> = ({ color, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M7 0h2v6h6v2H9v6H7V8H1V6h6V0z"
      fill={color}
    />
    <rect x={6} y={5} width={4} height={4} fill="#FFFFFF" />
  </svg>
);

const HOLE_ASPECT_NUMERIC: Record<"16/9" | "4/3" | "1/1", number> = {
  "16/9": 16 / 9,
  "4/3": 4 / 3,
  "1/1": 1,
};

/**
 * Decoupled seasonal sculpted stone viewport frame (16:9 / 4:3 / 1:1).
 * Uses purified transparent seasonal frame PNGs with zero occlusion of the inner media cutout,
 * plus a pure SVG carved stone "vector" theme and optional 12x7 pixel diagonal shutter wipe.
 */
export const VoxelViewportFrame: React.FC<VoxelViewportFrameProps> = ({
  theme,
  aspectRatio = "16/9",
  showStars = false,
  showSparkles = false,
  glow = true,
  shutterActive = false,
  transitionKey,
  staticMode = false,
  caption,
  width = "100%",
  className,
  style,
  children,
}) => {
  const { reducedMotion, resolveAsset } = useMcUi();
  const freezeMotion = staticMode || reducedMotion;
  const accent = THEME_ACCENTS[theme];

  const [wipeNonce, setWipeNonce] = useState(0);
  const [wiping, setWiping] = useState(false);
  const prevKeyRef = useRef<string | number | undefined>(transitionKey);

  useEffect(() => {
    if (transitionKey === undefined) return;
    if (prevKeyRef.current === transitionKey) return;
    prevKeyRef.current = transitionKey;
    if (freezeMotion) return;

    setWipeNonce((n) => n + 1);
    setWiping(true);
    const timer = window.setTimeout(() => setWiping(false), 680);
    return () => window.clearTimeout(timer);
  }, [transitionKey, freezeMotion]);

  const isVector = theme === "vector";
  const holeRatio = HOLE_ASPECT_NUMERIC[aspectRatio];
  const outerRatio = isVector ? holeRatio : holeRatio * FRAME_TO_HOLE_RATIO;

  const renderShutterOverlay = () => {
    if (!shutterActive && !wiping) return null;
    const cells: React.ReactNode[] = [];
    for (let r = 0; r < SHUTTER_ROWS; r++) {
      for (let c = 0; c < SHUTTER_COLS; c++) {
        const diag = c + r;
        const maxDiag = SHUTTER_COLS + SHUTTER_ROWS - 2;
        const delayMs = Math.round((diag / maxDiag) * 260);
        const bg = (r + c) % 2 === 0 ? accent.shutterA : accent.shutterB;
        cells.push(
          <div
            key={`${wipeNonce}-${r}-${c}`}
            style={{
              background: bg,
              borderTop: "1px solid rgba(255,255,255,0.12)",
              borderLeft: "1px solid rgba(255,255,255,0.08)",
              borderBottom: "1px solid rgba(0,0,0,0.4)",
              borderRight: "1px solid rgba(0,0,0,0.32)",
              transformOrigin: "center center",
              transform: shutterActive ? "scale(1)" : "scale(0)",
              opacity: shutterActive ? 1 : 0,
              animation:
                !shutterActive && wiping
                  ? `mc-voxel-shutter-wipe 360ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms both`
                  : undefined,
            }}
          />
        );
      }
    }

    return (
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 2,
          display: "grid",
          gridTemplateColumns: `repeat(${SHUTTER_COLS}, 1fr)`,
          gridTemplateRows: `repeat(${SHUTTER_ROWS}, 1fr)`,
          pointerEvents: "none",
        }}
      >
        {cells}
      </div>
    );
  };

  return (
    <div
      className={className}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width,
        ...style,
      }}
    >
      <style>{`
        @keyframes mc-voxel-shutter-wipe {
          0% { transform: scale(0); opacity: 0; }
          32% { transform: scale(1.03); opacity: 1; }
          52% { transform: scale(1.03); opacity: 1; }
          100% { transform: scale(0); opacity: 0; }
        }
        @keyframes mc-viewport-twinkle {
          0%, 100% { opacity: 0.32; transform: scale(0.75); }
          50% { opacity: 1; transform: scale(1.1); }
        }
      `}</style>

      {/* Main Frame Assembly */}
      <div
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: String(outerRatio),
          filter: glow
            ? `drop-shadow(0 12px 24px rgba(0, 0, 0, 0.6)) drop-shadow(0 0 18px ${accent.glow})`
            : "drop-shadow(0 10px 20px rgba(0, 0, 0, 0.55))",
        }}
      >
        {/* Ambient radial backlight */}
        {glow && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: isVector ? "-4%" : "8%",
              background: `radial-gradient(circle, ${accent.glow} 0%, transparent 72%)`,
              pointerEvents: "none",
              zIndex: 0,
            }}
          />
        )}

        {isVector ? (
          /* Pure SVG Carved Stone Vector Frame (exact aspect ratio, zero media occlusion) */
          <div
            style={{
              position: "relative",
              width: "100%",
              height: "100%",
              zIndex: 1,
              padding: 14,
              background:
                "linear-gradient(180deg, #546464 0%, #3d4b4b 52%, #2c3838 100%)",
              border: "4px solid #0E1414",
              boxShadow:
                "inset 3px 3px 0 #8BA2A0, inset -3px -3px 0 #1E2828",
              boxSizing: "border-box",
            }}
          >
            {/* Corner carved stone rivets */}
            {[
              { top: 4, left: 4 },
              { top: 4, right: 4 },
              { bottom: 4, left: 4 },
              { bottom: 4, right: 4 },
            ].map((pos, i) => (
              <div
                key={i}
                aria-hidden="true"
                style={{
                  position: "absolute",
                  ...pos,
                  width: 6,
                  height: 6,
                  background: "#FFD54F",
                  border: "1px solid #0E1414",
                  boxShadow: "inset 1px 1px 0 #FFF8D8",
                  pointerEvents: "none",
                  zIndex: 3,
                }}
              />
            ))}

            {/* Side chiseled joint ticks */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                backgroundImage:
                  "linear-gradient(90deg, transparent calc(25% - 1px), rgba(14,20,20,0.45) calc(25% - 1px), rgba(14,20,20,0.45) calc(25% + 1px), transparent calc(25% + 1px), transparent calc(75% - 1px), rgba(14,20,20,0.45) calc(75% - 1px), rgba(14,20,20,0.45) calc(75% + 1px), transparent calc(75% + 1px))",
                opacity: 0.65,
              }}
            />

            {/* Inner Viewport Cutout */}
            <div
              style={{
                position: "relative",
                width: "100%",
                height: "100%",
                overflow: "hidden",
                background: "#0B1416",
                border: "3px solid #0E1414",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.1)",
              }}
            >
              {children}
              {renderShutterOverlay()}
            </div>
          </div>
        ) : (
          /* Purified Transparent Seasonal Frame PNG */
          <>
            {/* Inner Media Viewport (aligned precisely with transparent cutout hole) */}
            <div
              style={{
                position: "absolute",
                left: `calc(${CUTOUT_LEFT_PCT}% - 1px)`,
                right: `calc(${CUTOUT_RIGHT_PCT}% - 1px)`,
                top: `calc(${CUTOUT_TOP_PCT}% - 1px)`,
                bottom: `calc(${CUTOUT_BOTTOM_PCT}% - 1px)`,
                overflow: "hidden",
                background: "#0B1416",
                zIndex: 1,
              }}
            >
              {children}
              {renderShutterOverlay()}
            </div>

            {/* Frame Overlay PNG (cutout area is 100% transparent) */}
            <img
              src={resolveAsset(MC_SEASONAL_FRAMES[theme])}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="mc-pixelated"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "fill",
                pointerEvents: "none",
                userSelect: "none",
                zIndex: 3,
                display: "block",
              }}
            />
          </>
        )}

        {/* Twinkling Pixel Stars around outer frame edge */}
        {showStars && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              zIndex: 4,
            }}
          >
            {STAR_COORDS.map((star, idx) => (
              <span
                key={idx}
                style={{
                  position: "absolute",
                  top: star.top,
                  left: star.left,
                  right: star.right,
                  bottom: star.bottom,
                  width: star.size,
                  height: star.size,
                  background: accent.star,
                  boxShadow: `0 0 6px ${accent.star}`,
                  animation: freezeMotion
                    ? "none"
                    : `mc-viewport-twinkle 2.4s ease-in-out ${star.delay} infinite`,
                }}
              />
            ))}
          </div>
        )}

        {/* 4-Point Diamond Pixel Sparkles at frame corners */}
        {showSparkles && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              zIndex: 4,
            }}
          >
            {SPARKLE_CORNERS.map((sp) => (
              <div
                key={sp.key}
                style={{
                  position: "absolute",
                  ...sp.style,
                  filter: `drop-shadow(0 0 5px ${accent.sparkle})`,
                  animation: freezeMotion
                    ? "none"
                    : `mc-viewport-twinkle 2.8s ease-in-out ${sp.delay} infinite`,
                }}
              >
                <SparkleSvg color={accent.sparkle} size={18} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Optional Caption Plaque cleanly below the frame */}
      {caption !== undefined && (
        <div
          style={{
            marginTop: isVector ? 12 : -6,
            position: "relative",
            zIndex: 5,
            padding: "6px 16px",
            background:
              "linear-gradient(180deg, var(--mc-plaque-top, #466262), var(--mc-plaque-bot, #2F4444))",
            border: "2px solid var(--mc-plaque-border, #111919)",
            boxShadow:
              "inset 1px 1px 0 var(--mc-plaque-bevel-light, #9AB5B3), inset -1px -1px 0 var(--mc-plaque-bevel-dark, #203030), 2px 3px 0 #0a1011",
            color: "var(--mc-text-primary, #f4f9f7)",
            fontFamily: "var(--mc-font-pixel)",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: "0.02em",
            textShadow: "var(--mc-text-shadow-sm, 1px 1px 0 #0d120f)",
            maxWidth: "90%",
            textAlign: "center",
          }}
        >
          {caption}
        </div>
      )}
    </div>
  );
};
