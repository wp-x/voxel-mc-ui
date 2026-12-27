import React, { createContext, useContext, useRef, useState } from "react";
import { PixelIcon, useMcClock, useMcUi } from "../../core";
import type {
  BiomeThemeId,
  CustomIconName,
  McBaseProps,
  MotionTimelineProps,
} from "../../core";
import { useElementSize } from "../../surfaces/hooks";
import { VIDEO_ASPECT_SPECS } from "../types";
import type { VideoAspectRatio, VideoStageContextValue } from "../types";

const VideoStageContext = createContext<VideoStageContextValue>({
  aspectRatio: "16:9",
  isPortrait: false,
  isLightTheme: false,
  stageRootEl: null,
  width: 1920,
  height: 1080,
  safeBottomPx: 216,
  safeRightPx: 58,
  frame: 0,
  fps: 30,
  staticMode: false,
});

export function useVideoStage(): VideoStageContextValue {
  return useContext(VideoStageContext);
}

export interface VideoStageProps extends MotionTimelineProps, McBaseProps {
  aspectRatio?: VideoAspectRatio;
  /** Optional scoped theme override so video renders cleanly regardless of host page theme. */
  theme?: BiomeThemeId;
  backdrop?: "voxel-grid" | "ambient" | "obsidian" | "blueprint";
  /** Visualizes dashed subtitle & platform UI safe-zone overlays. */
  showSafeZone?: boolean;
  /** Reserves bottom/right padding automatically so cards never collide with captions or buttons. */
  reserveSafeZonePadding?: boolean;
  /** Disables inner safe-zone padding so full-bleed 3D worlds (CameraWorld3D) glide edge-to-edge without inner clipping. */
  fullBleed?: boolean;
  /** Override base outer padding on the logical canvas. */
  contentPadding?: number;
  /** Optional subtle creator watermark plaque positioned in the top-right safe area. */
  watermark?: { label: string; icon?: CustomIconName };
  /** Renders exact native pixel dimensions (scale=1) for headless 1080p/4K video capture. */
  fixedViewport?: boolean;
  /** Optional full-canvas overlay slot (e.g. broadcast subtitle band inside safe zone, un-tilted by camera). */
  overlaySlot?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Dual-aspect deterministic video canvas (`16:9` 1920x1080, `9:16` 1080x1920, `4:3`, `1:1`).
 * Automatically scales smoothly inside responsive Web pages while staying pixel-exact in headless capture.
 */
export const VideoStage: React.FC<VideoStageProps> = ({
  aspectRatio = "16:9",
  theme,
  backdrop = "voxel-grid",
  showSafeZone = false,
  reserveSafeZonePadding = true,
  fullBleed = false,
  contentPadding,
  watermark,
  fixedViewport = false,
  overlaySlot,
  frame: controlledFrame,
  fps = 30,
  staticMode = false,
  className,
  style,
  children,
}) => {
  const { theme: contextTheme } = useMcUi();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [stageRootEl, setStageRootEl] = useState<HTMLDivElement | null>(null);
  const measured = useElementSize(wrapperRef, { width: 960, height: 540 });
  const clock = useMcClock({
    frame: controlledFrame,
    fps,
    staticMode,
    maxFrames: 36000,
    settledFrame: 0,
  });

  const spec = VIDEO_ASPECT_SPECS[aspectRatio];
  const isPortrait = spec.height > spec.width;
  const activeTheme = theme ?? contextTheme;
  const isLightTheme = activeTheme === "parchment" || activeTheme === "sandstone";

  const safeBottomPx = Math.round(spec.height * spec.safeBottomRatio);
  const safeRightPx = Math.round(spec.width * spec.safeRightRatio);
  const pad = contentPadding ?? spec.contentPadding;

  const scale = fixedViewport
    ? 1
    : measured.width > 0
      ? Math.min(1, measured.width / spec.width)
      : 0.5;

  const gridLineColor = isLightTheme
    ? "rgba(61, 46, 30, 0.11)"
    : "rgba(154, 181, 179, 0.10)";
  const subGridLineColor = isLightTheme
    ? "rgba(61, 46, 30, 0.045)"
    : "rgba(154, 181, 179, 0.038)";
  const blueprintColor = isLightTheme
    ? "rgba(14, 116, 144, 0.14)"
    : "rgba(107, 255, 236, 0.12)";

  const backdropStyle: React.CSSProperties =
    backdrop === "obsidian"
      ? {
          background:
            "radial-gradient(circle at 50% 28%, rgba(70, 98, 98, 0.24), transparent 62%), #080d0e",
          color: "#f4f9f7",
        }
      : backdrop === "blueprint"
        ? {
            backgroundColor: isLightTheme ? "#eef4f4" : "#081318",
            backgroundImage: `linear-gradient(${blueprintColor} 1px, transparent 1px), linear-gradient(90deg, ${blueprintColor} 1px, transparent 1px)`,
            backgroundSize: "48px 48px",
          }
        : backdrop === "ambient"
          ? {
              background: "var(--mc-bg-ambient)",
            }
          : {
              backgroundImage: isLightTheme
                ? "radial-gradient(ellipse 72% 56% at 50% 42%, rgba(255, 249, 230, 0.92), transparent 72%), radial-gradient(circle at 18% 12%, rgba(217, 155, 38, 0.13), transparent 46%), radial-gradient(circle at 82% 86%, rgba(14, 116, 144, 0.10), transparent 52%), radial-gradient(ellipse 110% 100% at 50% 50%, transparent 56%, rgba(61, 46, 30, 0.12) 100%)"
                : "radial-gradient(ellipse 70% 56% at 50% 42%, rgba(107, 255, 236, 0.08), transparent 68%), radial-gradient(circle at 18% 12%, var(--mc-accent-glow), transparent 46%), radial-gradient(circle at 82% 76%, color-mix(in srgb, var(--mc-plaque-top) 38%, transparent), transparent 48%), radial-gradient(ellipse 110% 100% at 50% 50%, transparent 55%, rgba(0, 0, 0, 0.36) 100%)",
              backgroundColor: "var(--mc-bg-canvas)",
            };

  const ambientMotes = backdrop === "voxel-grid"
    ? [
        { xPct: 9, baseYPct: 82, speed: 0.018, size: 6, color: isLightTheme ? "rgba(217,155,38,0.48)" : "rgba(255,213,79,0.42)", phase: 0.4 },
        { xPct: 18, baseYPct: 38, speed: 0.014, size: 5, color: isLightTheme ? "rgba(14,116,144,0.34)" : "rgba(107,255,236,0.34)", phase: 1.9 },
        { xPct: 86, baseYPct: 72, speed: 0.016, size: 7, color: isLightTheme ? "rgba(217,155,38,0.42)" : "rgba(255,213,79,0.36)", phase: 3.1 },
        { xPct: 92, baseYPct: 28, speed: 0.012, size: 5, color: isLightTheme ? "rgba(78,180,126,0.38)" : "rgba(78,232,155,0.35)", phase: 4.5 },
        { xPct: 27, baseYPct: 66, speed: 0.011, size: 4, color: isLightTheme ? "rgba(61,46,30,0.22)" : "rgba(197,155,255,0.32)", phase: 2.3 },
        { xPct: 74, baseYPct: 48, speed: 0.015, size: 5, color: isLightTheme ? "rgba(14,116,144,0.28)" : "rgba(107,255,236,0.28)", phase: 0.9 },
        { xPct: 62, baseYPct: 88, speed: 0.013, size: 6, color: isLightTheme ? "rgba(217,155,38,0.36)" : "rgba(255,213,79,0.30)", phase: 5.2 },
        { xPct: 42, baseYPct: 22, speed: 0.010, size: 4, color: isLightTheme ? "rgba(78,180,126,0.30)" : "rgba(78,232,155,0.28)", phase: 3.8 },
      ]
    : [];

  const ctxValue: VideoStageContextValue = {
    aspectRatio,
    isPortrait,
    isLightTheme,
    stageRootEl,
    width: spec.width,
    height: spec.height,
    safeBottomPx,
    safeRightPx,
    frame: clock.frame,
    fps: clock.fps,
    staticMode,
  };

  return (
    <VideoStageContext.Provider value={ctxValue}>
      <div
        ref={wrapperRef}
        className={className}
        style={{
          position: "relative",
          width: fixedViewport ? spec.width : "100%",
          height: fixedViewport ? spec.height : Math.round(spec.height * scale),
          overflow: "hidden",
          ...style,
        }}
      >
        <div
          ref={setStageRootEl}
          data-mc-theme={activeTheme}
          data-mc-video-stage="true"
          data-mc-aspect={aspectRatio}
          style={{
            position: "relative",
            width: spec.width,
            height: spec.height,
            transformOrigin: "top left",
            transform: fixedViewport ? undefined : `scale(${scale})`,
            overflow: "hidden",
            fontFamily: "var(--mc-font-pixel)",
            color: "var(--mc-text-primary)",
            boxSizing: "border-box",
            ...backdropStyle,
          }}
        >
          {/* Center-masked two-tier architectural voxel studio grid */}
          {backdrop === "voxel-grid" && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                zIndex: 1,
                backgroundImage: `linear-gradient(${gridLineColor} 2px, transparent 2px), linear-gradient(90deg, ${gridLineColor} 2px, transparent 2px), linear-gradient(${subGridLineColor} 1px, transparent 1px), linear-gradient(90deg, ${subGridLineColor} 1px, transparent 1px)`,
                backgroundSize: "64px 64px, 64px 64px, 16px 16px, 16px 16px",
                maskImage: "radial-gradient(ellipse 78% 72% at 50% 46%, #000000 38%, transparent 96%)",
                WebkitMaskImage: "radial-gradient(ellipse 78% 72% at 50% 46%, #000000 38%, transparent 96%)",
              }}
            />
          )}

          {/* Deterministic drifting voxel ambient pixel motes */}
          {ambientMotes.length > 0 && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                zIndex: 1,
                overflow: "hidden",
              }}
            >
              {ambientMotes.map((m, idx) => {
                const sec = clock.frame / Math.max(1, clock.fps);
                const yPct = ((m.baseYPct - sec * m.speed * 100) % 108 + 108) % 108 - 4;
                const swayX = Math.sin(sec * 0.9 + m.phase) * 1.4;
                const twinkle = staticMode ? 0.65 : 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(sec * 2.1 + m.phase));
                return (
                  <span
                    key={idx}
                    style={{
                      position: "absolute",
                      left: `${(m.xPct + swayX).toFixed(2)}%`,
                      top: `${yPct.toFixed(2)}%`,
                      width: m.size,
                      height: m.size,
                      background: m.color,
                      opacity: twinkle,
                      border: "1px solid rgba(10, 16, 17, 0.14)",
                    }}
                  />
                );
              })}
            </div>
          )}

          {/* Subtle corner registration pixel brackets (landscape only so portrait stays clean) */}
          {!isPortrait && (
            <svg
              width={spec.width}
              height={spec.height}
              viewBox={`0 0 ${spec.width} ${spec.height}`}
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                zIndex: 2,
                opacity: isLightTheme ? 0.2 : 0.24,
              }}
            >
              {[
                `M 28 72 V 28 H 72`,
                `M ${spec.width - 72} 28 H ${spec.width - 28} V 72`,
                `M 28 ${spec.height - 72} V ${spec.height - 28} H 72`,
                `M ${spec.width - 72} ${spec.height - 28} H ${spec.width - 28} V ${spec.height - 72}`,
              ].map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill="none"
                  stroke="var(--mc-accent)"
                  strokeWidth={4}
                  strokeLinecap="square"
                />
              ))}
            </svg>
          )}

          {/* Main safe content area */}
          <div
            style={{
              position: "relative",
              zIndex: 3,
              width: "100%",
              height: "100%",
              boxSizing: "border-box",
              paddingTop: fullBleed ? 0 : watermark ? Math.max(pad, isPortrait ? 96 : 80) : pad,
              paddingLeft: fullBleed ? 0 : pad,
              paddingRight: fullBleed ? 0 : pad,
              paddingBottom: fullBleed ? 0 : reserveSafeZonePadding ? Math.max(pad, safeBottomPx) : pad,
              display: "flex",
              flexDirection: "column",
            }}
          >
            {children}
          </div>

          {/* Optional subtle creator watermark plaque */}
          {watermark && (
            <div
              style={{
                position: "absolute",
                top: 32,
                right: 36,
                zIndex: 12,
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 16px",
                background: isLightTheme
                  ? "rgba(251, 247, 238, 0.88)"
                  : "rgba(18, 28, 30, 0.82)",
                border: "3px solid var(--mc-card-border-outer)",
                boxShadow: "inset 1px 1px 0 var(--mc-plaque-bevel-light), var(--mc-shadow-sm)",
                color: "var(--mc-text-primary)",
                fontSize: isPortrait ? 24 : 20,
                fontWeight: 800,
                letterSpacing: "0.04em",
              }}
            >
              {watermark.icon && <PixelIcon name={watermark.icon} size={isPortrait ? 26 : 22} />}
              <span>{watermark.label}</span>
            </div>
          )}

          {/* Optional Safe-Zone Overlay Guide */}
          {overlaySlot && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                zIndex: 45,
              }}
            >
              {overlaySlot}
            </div>
          )}

          {showSafeZone && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                zIndex: 50,
              }}
            >
              {/* Complete 4-Sided Title & Action Safe Frame */}
              <div
                style={{
                  position: "absolute",
                  top: isPortrait ? 156 : 76,
                  left: isPortrait ? 40 : 88,
                  right: isPortrait ? 40 : 88,
                  bottom: safeBottomPx,
                  border: "4px dashed #4EE89B",
                  boxShadow: "inset 0 0 0 2px rgba(78, 232, 155, 0.2)",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    top: 10,
                    left: 12,
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: isPortrait ? 20 : 18,
                    fontWeight: 900,
                    color: "#062115",
                    background: "rgba(78, 232, 155, 0.92)",
                    padding: "4px 12px",
                    border: "2px solid #0A1011",
                  }}
                >
                  4-SIDED SAFE ACTION FRAME
                </span>
              </div>

              {/* Bottom subtitle band */}
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: safeBottomPx,
                  background:
                    "repeating-linear-gradient(-45deg, rgba(239,83,80,0.14) 0 18px, rgba(239,83,80,0.05) 18px 36px)",
                  borderTop: "4px dashed #EF5350",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: isPortrait ? 26 : 22,
                    fontWeight: 900,
                    letterSpacing: "0.08em",
                    color: "#FFFFFF",
                    background: "rgba(239, 83, 80, 0.92)",
                    padding: "8px 18px",
                    border: "3px solid #120808",
                  }}
                >
                  字幕避让安全区 · {Math.round(spec.safeBottomRatio * 100)}% ({safeBottomPx}px)
                </span>
              </div>

              {/* Right vertical platform chrome guard (only pronounced in portrait) */}
              {isPortrait && (
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    right: 0,
                    bottom: safeBottomPx,
                    width: safeRightPx,
                    background:
                      "repeating-linear-gradient(45deg, rgba(255,213,79,0.14) 0 14px, rgba(255,213,79,0.04) 14px 28px)",
                    borderLeft: "3px dashed #FFD54F",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <span
                    style={{
                      writingMode: "vertical-rl",
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 20,
                      fontWeight: 900,
                      letterSpacing: "0.14em",
                      color: "#141004",
                      background: "rgba(255, 213, 79, 0.92)",
                      padding: "14px 6px",
                      border: "2px solid #0A1011",
                    }}
                  >
                    右侧按钮区
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </VideoStageContext.Provider>
  );
};
