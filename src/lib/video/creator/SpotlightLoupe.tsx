import React from "react";
import { PixelIcon, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps } from "../../core";
import { PixelCardFrame } from "../../surfaces/PixelCardFrame";
import { useVideoStage } from "../stage/VideoStage";

export interface SpotlightLoupeProps extends MotionTimelineProps, McBaseProps {
  /** Highlight region coordinates in percentages (0..100) relative to the wrapped evidence canvas. */
  targetRect: { x: number; y: number; w: number; h: number };
  eyebrow?: string;
  title: string;
  metric?: string;
  description?: string;
  icon?: CustomIconName;
  revealFrame?: number;
  calloutSide?: "left" | "right" | "top" | "bottom";
  children?: React.ReactNode;
}

/**
 * Spotlight evidence loupe: dims surrounding context while locking a notched pixel selection frame
 * and stepped leader-line callout onto one key UI region or number.
 */
export const SpotlightLoupe: React.FC<SpotlightLoupeProps> = ({
  targetRect,
  eyebrow = "KEY EVIDENCE · 关键细节",
  title,
  metric,
  description,
  icon = "search",
  revealFrame = 12,
  calloutSide,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
  children,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? revealFrame + 36 : (controlledFrame ?? stage.frame);

  const lock = evaluateSpring({
    frame: Math.max(0, f - revealFrame),
    fps,
    damping: 14,
    stiffness: 210,
    mass: 0.72,
  });

  const scrimOpacity = Math.min(0.68, lock * 0.68);
  const pulse = staticMode ? 1 : 0.78 + 0.22 * Math.sin((f / fps) * 6);

  const side =
    calloutSide ??
    (stage.isPortrait
      ? targetRect.y > 50
        ? "top"
        : "bottom"
      : targetRect.x + targetRect.w / 2 < 52
        ? "right"
        : "left");

  const cardStyle: React.CSSProperties =
    side === "right"
      ? {
          left: `${Math.min(62, targetRect.x + targetRect.w + 4)}%`,
          top: `${Math.max(10, Math.min(66, targetRect.y))}%`,
          width: stage.isPortrait ? "88%" : 440,
        }
      : side === "left"
        ? {
            right: `${Math.min(62, 100 - targetRect.x + 4)}%`,
            top: `${Math.max(10, Math.min(66, targetRect.y))}%`,
            width: stage.isPortrait ? "88%" : 440,
          }
        : side === "top"
          ? {
              left: "50%",
              bottom: `${Math.min(82, 100 - targetRect.y + 5)}%`,
              transform: `translateX(-50%) scale(${(0.9 + lock * 0.1).toFixed(3)})`,
              width: stage.isPortrait ? "92%" : 580,
            }
          : {
              left: "50%",
              top: `${Math.min(68, targetRect.y + targetRect.h + 5)}%`,
              transform: `translateX(-50%) scale(${(0.9 + lock * 0.1).toFixed(3)})`,
              width: stage.isPortrait ? "92%" : 580,
            };

  const tLeft = targetRect.x;
  const tTop = targetRect.y;
  const tRight = 100 - (targetRect.x + targetRect.w);
  const tBottom = 100 - (targetRect.y + targetRect.h);

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        ...style,
      }}
    >
      {/* Underlying evidence UI */}
      <div style={{ width: "100%", height: "100%" }}>{children}</div>

      {/* 4-rect surround dim mask leaving target crystal clear */}
      {scrimOpacity > 0.01 && (
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 10 }}>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: `${tTop}%`, background: `rgba(8, 12, 14, ${scrimOpacity.toFixed(3)})` }} />
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: `${Math.max(0, tBottom)}%`, background: `rgba(8, 12, 14, ${scrimOpacity.toFixed(3)})` }} />
          <div style={{ position: "absolute", top: `${tTop}%`, height: `${targetRect.h}%`, left: 0, width: `${tLeft}%`, background: `rgba(8, 12, 14, ${scrimOpacity.toFixed(3)})` }} />
          <div style={{ position: "absolute", top: `${tTop}%`, height: `${targetRect.h}%`, right: 0, width: `${Math.max(0, tRight)}%`, background: `rgba(8, 12, 14, ${scrimOpacity.toFixed(3)})` }} />
        </div>
      )}

      {/* Notched golden highlight reticle */}
      {lock > 0.02 && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: `${targetRect.x}%`,
            top: `${targetRect.y}%`,
            width: `${targetRect.w}%`,
            height: `${targetRect.h}%`,
            border: "5px solid var(--mc-accent)",
            boxShadow: `0 0 0 4px #0A1011, 0 0 ${Math.round(28 * pulse)}px var(--mc-accent-glow)`,
            zIndex: 12,
            pointerEvents: "none",
            transform: `scale(${(1.06 - lock * 0.06).toFixed(3)})`,
            opacity: Math.min(1, lock * 1.4),
          }}
        />
      )}

      {/* Stepped pixel callout card */}
      {lock > 0.08 && (
        <div
          style={{
            position: "absolute",
            zIndex: 16,
            opacity: Math.min(1, lock * 1.3),
            transform:
              side === "left" || side === "right"
                ? `translateY(${((1 - lock) * 18).toFixed(1)}px)`
                : undefined,
            ...cardStyle,
          }}
        >
          <PixelCardFrame
            mode="gilded"
            padding={stage.isPortrait ? "24px 26px" : "22px 26px"}
            header={
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <PixelIcon name={icon} size={26} color="var(--mc-accent)" />
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: stage.isPortrait ? 20 : 17,
                    fontWeight: 900,
                    color: "var(--mc-accent)",
                  }}
                >
                  {eyebrow}
                </span>
              </div>
            }
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {metric && (
                <div
                  style={{
                    fontFamily: "var(--mc-font-numeral)",
                    fontSize: stage.isPortrait ? 58 : 54,
                    fontWeight: 900,
                    lineHeight: 1,
                    color: "var(--mc-gold)",
                  }}
                >
                  {metric}
                </div>
              )}
              <div
                style={{
                  fontSize: stage.isPortrait ? 32 : 28,
                  fontWeight: 900,
                  lineHeight: 1.25,
                  color: "var(--mc-text-primary)",
                }}
              >
                {title}
              </div>
              {description && (
                <div
                  style={{
                    fontSize: stage.isPortrait ? 24 : 21,
                    fontWeight: 600,
                    lineHeight: 1.45,
                    color: "var(--mc-text-secondary)",
                  }}
                >
                  {description}
                </div>
              )}
            </div>
          </PixelCardFrame>
        </div>
      )}
    </div>
  );
};
