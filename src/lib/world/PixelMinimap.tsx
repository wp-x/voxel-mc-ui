import React, { useMemo, useState } from "react";
import { PixelIcon, useMcUi } from "../core";
import type { McBaseProps } from "../core";

export type MinimapMarkerKind = "quest" | "boss" | "ally" | "waypoint";

export interface MinimapMarker {
  id: string;
  label: string;
  kind: MinimapMarkerKind;
  /** X offset in blocks relative to player (+X = East). */
  x: number;
  /** Z offset in blocks relative to player (+Z = South, -Z = North). */
  z: number;
  color?: string;
}

export interface PixelMinimapProps extends McBaseProps {
  playerX: number;
  playerY?: number;
  playerZ: number;
  /** Heading in degrees (0 = North, 90 = East). */
  playerHeadingDeg?: number;
  biomeLabel?: string;
  markers?: MinimapMarker[];
  zoom?: number;
  onZoomChange?: (z: number) => void;
  variant?: "square" | "octagon";
  showRadarSweep?: boolean;
  size?: number;
  onMarkerClick?: (marker: MinimapMarker) => void;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;
const BASE_RANGE_BLOCKS = 64;

const MARKER_META: Record<MinimapMarkerKind, { color: string; label: string }> = {
  quest: { color: "#ffd54f", label: "任务" },
  boss: { color: "#ef5350", label: "首领" },
  ally: { color: "#4ee89b", label: "队友" },
  waypoint: { color: "#5ce1e6", label: "路标" },
};

const OCTAGON_CLIP =
  "polygon(22% 0%, 78% 0%, 100% 22%, 100% 78%, 78% 100%, 22% 100%, 0% 78%, 0% 22%)";

function clampZoom(z: number): number {
  return Math.round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z)) * 100) / 100;
}

export const PixelMinimap: React.FC<PixelMinimapProps> = ({
  playerX,
  playerY,
  playerZ,
  playerHeadingDeg = 0,
  biomeLabel,
  markers = [],
  zoom: controlledZoom,
  onZoomChange,
  variant = "octagon",
  showRadarSweep = true,
  size = 220,
  onMarkerClick,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const [internalZoom, setInternalZoom] = useState(1);
  const [hoveredMarkerId, setHoveredMarkerId] = useState<string | null>(null);
  const [hoveredZoomBtn, setHoveredZoomBtn] = useState<"in" | "out" | null>(null);

  const zoom = clampZoom(controlledZoom ?? internalZoom);
  const rangeBlocks = BASE_RANGE_BLOCKS / zoom;
  const radius = size / 2;
  const usableRadius = radius - 18;
  const pxPerBlock = usableRadius / rangeBlocks;

  const setZoom = (nextRaw: number) => {
    const next = clampZoom(nextRaw);
    if (next === zoom) return;
    if (controlledZoom === undefined) {
      setInternalZoom(next);
    }
    onZoomChange?.(next);
    playSound("tick");
  };

  // Shift chunk grid smoothly as player coordinates change
  const chunkSizePx = Math.max(18, Math.round(16 * pxPerBlock));
  const offsetX = ((-playerX % 16) + 16) % 16 * pxPerBlock;
  const offsetZ = ((-playerZ % 16) + 16) % 16 * pxPerBlock;

  const positionedMarkers = useMemo(() => {
    return markers.map((marker) => {
      const dist = Math.hypot(marker.x, marker.z);
      const rawDx = marker.x * pxPerBlock;
      const rawDy = marker.z * pxPerBlock;
      const rawLen = Math.hypot(rawDx, rawDy);
      const maxDistPx = usableRadius - 6;
      const clamped = rawLen > maxDistPx;
      const scale = clamped && rawLen > 0 ? maxDistPx / rawLen : 1;

      return {
        marker,
        distBlocks: Math.round(dist),
        left: radius + rawDx * scale,
        top: radius + rawDy * scale,
        clamped,
        color: marker.color ?? MARKER_META[marker.kind].color,
      };
    });
  }, [markers, pxPerBlock, radius, usableRadius]);

  const hoveredEntry = positionedMarkers.find((entry) => entry.marker.id === hoveredMarkerId) ?? null;
  const clipPath = variant === "octagon" ? OCTAGON_CLIP : undefined;

  const compassStyle = (isNorth = false): React.CSSProperties => ({
    position: "absolute",
    zIndex: 6,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: 18,
    height: 16,
    padding: "0 4px",
    fontFamily: "var(--mc-font-mono)",
    fontSize: 10,
    fontWeight: 800,
    lineHeight: 1,
    color: isNorth ? "#fff3f2" : "var(--mc-text-primary)",
    background: isNorth ? "rgba(186, 42, 40, 0.96)" : "rgba(18, 28, 30, 0.92)",
    border: isNorth ? "2px solid #ffb3b0" : "2px solid var(--mc-plaque-bevel-light)",
    boxShadow: isNorth ? "0 0 8px rgba(239, 83, 80, 0.5), var(--mc-shadow-sm)" : "var(--mc-shadow-sm)",
    pointerEvents: "none",
    userSelect: "none",
  });

  const zoomBtnStyle = (btn: "in" | "out", disabled: boolean): React.CSSProperties => ({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: 24,
    height: 24,
    padding: 0,
    background: disabled
      ? "rgba(40, 48, 50, 0.85)"
      : hoveredZoomBtn === btn
        ? "linear-gradient(180deg, var(--mc-stone-hover-top) 0%, var(--mc-stone-hover-bot) 100%)"
        : "linear-gradient(180deg, var(--mc-stone-top) 0%, var(--mc-stone-bot) 100%)",
    border: "2px solid var(--mc-stone-border)",
    borderRadius: 0,
    boxShadow: disabled
      ? "none"
      : "inset 1px 1px 0 var(--mc-stone-bevel-hi), inset -1px -1px 0 var(--mc-stone-bevel-lo), var(--mc-shadow-sm)",
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.55 : 1,
  });

  return (
    <div
      className={className}
      style={{
        position: "relative",
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        width: size + 24,
        userSelect: "none",
        ...style,
      }}
    >
      {/* Scoped keyframes for radar sweep */}
      <style>{`
        @keyframes mc-world-radar-sweep {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes mc-world-marker-pulse {
          0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.9; }
          50% { transform: translate(-50%, -50%) scale(1.25); opacity: 1; }
        }
      `}</style>

      {/* Radar Frame */}
      <div
        style={{
          position: "relative",
          width: size + 12,
          height: size + 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* Outer beveled frame */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, var(--mc-plaque-bevel-light) 0%, var(--mc-plaque-mid) 50%, var(--mc-plaque-bevel-dark) 100%)",
            clipPath,
            boxShadow: "0 0 0 3px var(--mc-plaque-border), var(--mc-shadow-lg)",
            border: variant === "square" ? "3px solid var(--mc-plaque-border)" : undefined,
          }}
        />

        {/* Map Viewport */}
        <div
          style={{
            position: "relative",
            width: size,
            height: size,
            clipPath,
            overflow: "hidden",
            background:
              "radial-gradient(circle at 50% 50%, #1c3a32 0%, #142b29 58%, #0d1d1f 100%)",
            border: variant === "square" ? "2px solid #0b1416" : undefined,
            boxShadow: "inset 0 0 24px rgba(0, 0, 0, 0.72)",
          }}
        >
          {/* Voxel terrain patches (scrolls with player coords) */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: -chunkSizePx,
              transform: `translate(${offsetX}px, ${offsetZ}px)`,
              backgroundImage: `
                linear-gradient(rgba(126, 198, 162, 0.12) 1px, transparent 1px),
                linear-gradient(90deg, rgba(126, 198, 162, 0.12) 1px, transparent 1px),
                radial-gradient(circle at 25% 25%, rgba(78, 232, 155, 0.08), transparent),
                conic-gradient(from 90deg at 2px 2px, rgba(36, 78, 60, 0.3) 90deg, transparent 0)
              `,
              backgroundSize: `${chunkSizePx}px ${chunkSizePx}px, ${chunkSizePx}px ${chunkSizePx}px, ${chunkSizePx * 2}px ${chunkSizePx * 2}px, ${Math.max(8, Math.round(chunkSizePx / 2))}px ${Math.max(8, Math.round(chunkSizePx / 2))}px`,
              pointerEvents: "none",
            }}
          />

          {/* Topographic pixel block silhouettes */}
          <svg
            aria-hidden="true"
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: 0.42 }}
          >
            <rect x={size * 0.14} y={size * 0.22} width={28} height={20} fill="#285844" />
            <rect x={size * 0.18} y={size * 0.18} width={14} height={14} fill="#367357" />
            <rect x={size * 0.62} y={size * 0.15} width={34} height={24} fill="#1f495e" />
            <rect x={size * 0.68} y={size * 0.22} width={22} height={14} fill="#2d647c" />
            <rect x={size * 0.58} y={size * 0.66} width={36} height={22} fill="#334c3a" />
            <rect x={size * 0.12} y={size * 0.62} width={24} height={28} fill="#3e3a2d" />
            {/* Range rings */}
            <circle
              cx={radius}
              cy={radius}
              r={usableRadius * 0.45}
              fill="none"
              stroke="rgba(154, 181, 179, 0.22)"
              strokeDasharray="4 4"
            />
            <circle
              cx={radius}
              cy={radius}
              r={usableRadius}
              fill="none"
              stroke="rgba(154, 181, 179, 0.28)"
            />
            {/* Crosshair axes */}
            <line
              x1={radius}
              y1={12}
              x2={radius}
              y2={size - 12}
              stroke="rgba(154, 181, 179, 0.14)"
            />
            <line
              x1={12}
              y1={radius}
              x2={size - 12}
              y2={radius}
              stroke="rgba(154, 181, 179, 0.14)"
            />
          </svg>

          {/* Subtle rotating conic radar sweep */}
          {showRadarSweep && !reducedMotion && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: -size * 0.15,
                background:
                  "conic-gradient(from 0deg, transparent 0deg, transparent 295deg, rgba(92, 225, 230, 0.08) 330deg, rgba(92, 225, 230, 0.28) 360deg)",
                animation: "mc-world-radar-sweep 4.5s linear infinite",
                pointerEvents: "none",
              }}
            />
          )}

          {/* Markers */}
          {positionedMarkers.map(({ marker, left, top, clamped, color }) => {
            const isHovered = hoveredMarkerId === marker.id;
            const isDiamond = marker.kind === "quest" || marker.kind === "waypoint";
            const isBoss = marker.kind === "boss";
            return (
              <button
                key={marker.id}
                type="button"
                aria-label={`${marker.label} (${Math.round(Math.hypot(marker.x, marker.z))}米)`}
                onMouseEnter={() => {
                  setHoveredMarkerId(marker.id);
                  playSound("hover");
                }}
                onMouseLeave={() => setHoveredMarkerId(null)}
                onFocus={() => setHoveredMarkerId(marker.id)}
                onBlur={() => setHoveredMarkerId(null)}
                onClick={() => {
                  playSound("click");
                  onMarkerClick?.(marker);
                }}
                className="mc-focusable"
                style={{
                  position: "absolute",
                  left,
                  top,
                  zIndex: isHovered ? 8 : 5,
                  width: isBoss ? 13 : 10,
                  height: isBoss ? 13 : 10,
                  padding: 0,
                  background: color,
                  border: `2px solid ${clamped ? "#ffffff" : "#0b1214"}`,
                  borderRadius: 0,
                  transform: `translate(-50%, -50%)${isDiamond ? " rotate(45deg)" : ""}`,
                  boxShadow: isHovered
                    ? `0 0 0 2px #fff, 0 0 12px ${color}`
                    : `0 0 8px ${color}`,
                  cursor: onMarkerClick ? "pointer" : "default",
                  opacity: clamped ? 0.86 : 1,
                  animation:
                    !reducedMotion && (isBoss || marker.kind === "quest")
                      ? "mc-world-marker-pulse 1.8s ease-in-out infinite"
                      : undefined,
                }}
              />
            );
          })}

          {/* Player chevron arrow */}
          <div
            aria-label={`玩家朝向 ${Math.round(playerHeadingDeg)}°`}
            style={{
              position: "absolute",
              left: radius,
              top: radius,
              zIndex: 6,
              transform: `translate(-50%, -50%) rotate(${playerHeadingDeg}deg)`,
              transformOrigin: "center center",
              pointerEvents: "none",
              transition: reducedMotion ? "none" : "transform 160ms ease-out",
            }}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M10 2L17 16L10 12.5L3 16L10 2Z"
                fill="#0a1011"
                stroke="#0a1011"
                strokeWidth="2.5"
                strokeLinejoin="miter"
              />
              <path d="M10 3.2L15.6 14.8L10 11.8L4.4 14.8L10 3.2Z" fill="#ffffff" />
              <path d="M10 3.2L15.6 14.8L10 11.8V3.2Z" fill="#ffd54f" />
            </svg>
          </div>

          {/* Scanline/vignette polish */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              boxShadow: "inset 0 0 18px rgba(0, 0, 0, 0.58)",
              pointerEvents: "none",
            }}
          />
        </div>

        {/* Cardinal Compass Pills */}
        <span style={{ ...compassStyle(true), top: -4, left: "50%", transform: "translateX(-50%)" }}>
          N
        </span>
        <span style={{ ...compassStyle(false), bottom: -4, left: "50%", transform: "translateX(-50%)" }}>
          S
        </span>
        <span style={{ ...compassStyle(false), left: -4, top: "50%", transform: "translateY(-50%)" }}>
          W
        </span>
        <span style={{ ...compassStyle(false), right: -4, top: "50%", transform: "translateY(-50%)" }}>
          E
        </span>

        {/* Zoom controls floating bottom-right */}
        <div
          style={{
            position: "absolute",
            right: -2,
            bottom: 2,
            zIndex: 9,
            display: "flex",
            flexDirection: "column",
            gap: 3,
          }}
        >
          <button
            type="button"
            disabled={zoom >= MAX_ZOOM}
            title="放大地图"
            aria-label="放大地图"
            onMouseEnter={() => setHoveredZoomBtn("in")}
            onMouseLeave={() => setHoveredZoomBtn(null)}
            onClick={() => setZoom(zoom + ZOOM_STEP)}
            style={zoomBtnStyle("in", zoom >= MAX_ZOOM)}
          >
            <PixelIcon
              name="plus"
              size={11}
              color={zoom >= MAX_ZOOM ? "#7c8583" : hoveredZoomBtn === "in" ? "#141a18" : "#fff"}
            />
          </button>
          <button
            type="button"
            disabled={zoom <= MIN_ZOOM}
            title="缩小地图"
            aria-label="缩小地图"
            onMouseEnter={() => setHoveredZoomBtn("out")}
            onMouseLeave={() => setHoveredZoomBtn(null)}
            onClick={() => setZoom(zoom - ZOOM_STEP)}
            style={zoomBtnStyle("out", zoom <= MIN_ZOOM)}
          >
            <PixelIcon
              name="minus"
              size={11}
              color={zoom <= MIN_ZOOM ? "#7c8583" : hoveredZoomBtn === "out" ? "#141a18" : "#fff"}
            />
          </button>
        </div>

        {/* Marker hover tooltip */}
        {hoveredEntry && (
          <div
            role="tooltip"
            style={{
              position: "absolute",
              left: Math.min(Math.max(56, hoveredEntry.left + 6), size - 44),
              top: Math.max(24, hoveredEntry.top - 10),
              transform: "translate(-50%, -100%)",
              zIndex: 12,
              padding: "4px 8px",
              background: "rgba(16, 1, 16, 0.96)",
              border: "2px solid #5000ff",
              boxShadow: "0 0 0 1px #0a000a, 3px 3px 0 rgba(0,0,0,0.65)",
              fontFamily: "var(--mc-font-pixel)",
              fontSize: 11,
              fontWeight: 700,
              color: hoveredEntry.color,
              whiteSpace: "nowrap",
              pointerEvents: "none",
            }}
          >
            <span>{hoveredEntry.marker.label}</span>
            <span
              style={{
                marginLeft: 6,
                fontFamily: "var(--mc-font-mono)",
                fontSize: 10,
                color: "var(--mc-text-secondary)",
              }}
            >
              {hoveredEntry.distBlocks}m
            </span>
          </div>
        )}
      </div>

      {/* Bottom Beveled X/Y/Z Coordinates & Biome Plaque */}
      <div
        style={{
          width: "100%",
          padding: "6px 10px",
          background:
            "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 52%, var(--mc-plaque-bot) 100%)",
          border: "2px solid var(--mc-plaque-border)",
          clipPath:
            "polygon(5px 0, calc(100% - 5px) 0, 100% 5px, 100% calc(100% - 5px), calc(100% - 5px) 100%, 5px 100%, 0 calc(100% - 5px), 0 5px)",
          boxShadow:
            "inset 2px 2px 0 var(--mc-plaque-bevel-light), inset -2px -2px 0 var(--mc-plaque-bevel-dark), var(--mc-shadow-md)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 3,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            fontFamily: "var(--mc-font-mono)",
            fontSize: 11,
            fontWeight: 700,
            fontVariantNumeric: "tabular-nums",
            color: "var(--mc-text-primary)",
            textShadow: "var(--mc-text-shadow-sm)",
          }}
        >
          <span>
            <span style={{ color: "#ff8a80" }}>X</span> {Math.round(playerX)}
          </span>
          {playerY !== undefined && (
            <span>
              <span style={{ color: "#5af0a4" }}>Y</span> {Math.round(playerY)}
            </span>
          )}
          <span>
            <span style={{ color: "#5ce1e6" }}>Z</span> {Math.round(playerZ)}
          </span>
        </div>

        {(biomeLabel || zoom !== 1) && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              fontFamily: "var(--mc-font-pixel)",
              fontSize: 10,
              color: "var(--mc-text-secondary)",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <PixelIcon name="compass" size={12} color="var(--mc-gold)" />
              <span>{biomeLabel ?? "未知群系"}</span>
            </span>
            <span style={{ fontFamily: "var(--mc-font-mono)", color: "var(--mc-gold)" }}>
              {zoom.toFixed(2).replace(/\.00$/, "")}x
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

PixelMinimap.displayName = "PixelMinimap";
