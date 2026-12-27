import React, { useEffect, useState } from "react";
import { useMcUi, type McBaseProps } from "../../core";

export interface ReadingProgressBarProps extends McBaseProps {
  /** Optional article container ref; falls back to full document scroll height. */
  targetRef?: React.RefObject<HTMLElement | null>;
  /** Bar positioning mode (`"fixed"` overlays viewport top, `"sticky"` sticks inside a scroll parent). */
  position?: "sticky" | "fixed";
  /** Offset from top edge. */
  top?: number | string;
  /** Track height in pixels. */
  height?: number;
  /** Number of segmented pixel notches overlaid across the track. */
  segments?: number;
  /** Show a crisp floating percentage pill aligned near the progress bar end. */
  showPercentage?: boolean;
  /** Accessible label for the progressbar landmark. */
  label?: string;
}

/**
 * SSR-safe top segmented pixel reading progress bar.
 * Tracks either a target article container via `targetRef` or overall `window` scroll progress.
 */
export const ReadingProgressBar: React.FC<ReadingProgressBarProps> = ({
  targetRef,
  position = "fixed",
  top = 0,
  height = 6,
  segments = 24,
  showPercentage = false,
  label = "阅读进度",
  className,
  style,
}) => {
  const { reducedMotion } = useMcUi();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const target = targetRef?.current;
      let ratio = 0;

      if (target) {
        const rect = target.getBoundingClientRect();
        const viewportH = window.innerHeight || document.documentElement.clientHeight || 1;
        const scrollable = Math.max(1, rect.height - viewportH * 0.55);
        const scrolled = -rect.top;
        ratio = scrolled / scrollable;
      } else {
        const scrollTop =
          window.scrollY ?? document.documentElement.scrollTop ?? 0;
        const docHeight =
          document.documentElement.scrollHeight -
          (window.innerHeight || document.documentElement.clientHeight || 0);
        ratio = docHeight > 0 ? scrollTop / docHeight : 0;
      }

      const clamped = Math.max(0, Math.min(1, ratio));
      setProgress(clamped);
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [targetRef]);

  const pct = Math.round(progress * 100);
  const resolvedTop = typeof top === "number" ? `${top}px` : top;
  const clampedSegments = Math.max(0, Math.min(60, Math.floor(segments)));

  return (
    <div
      className={className}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      style={{
        position,
        top: resolvedTop,
        left: 0,
        right: 0,
        zIndex: 800,
        pointerEvents: "none",
        ...style,
      }}
    >
      {/* Segmented Track */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height,
          background: "var(--mc-bg-sunken)",
          borderBottom: "1px solid var(--mc-divider)",
          overflow: "hidden",
        }}
      >
        {/* Active Progress Fill */}
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            width: `${progress * 100}%`,
            background:
              "linear-gradient(90deg, var(--mc-accent) 0%, var(--mc-accent-secondary) 100%)",
            boxShadow: "0 0 8px var(--mc-accent-glow)",
            transition: reducedMotion ? "none" : "width 80ms linear",
          }}
        />

        {/* Crisp Segmented Pixel Grid Overlay */}
        {clampedSegments > 1 && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              display: "grid",
              gridTemplateColumns: `repeat(${clampedSegments}, 1fr)`,
              pointerEvents: "none",
            }}
          >
            {Array.from({ length: clampedSegments }).map((_, idx) => (
              <span
                key={idx}
                style={{
                  borderRight:
                    idx < clampedSegments - 1
                      ? "1.5px solid var(--mc-bg-canvas)"
                      : "none",
                  opacity: 0.65,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Optional Percentage Pill */}
      {showPercentage && (
        <div
          style={{
            position: "absolute",
            top: height + 6,
            right: 16,
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "2px 8px",
            fontFamily: "var(--mc-font-numeral)",
            fontSize: 11,
            fontWeight: 800,
            lineHeight: 1.25,
            fontVariantNumeric: "tabular-nums",
            color: "var(--mc-text-primary)",
            background: "var(--mc-card-bg)",
            border: "1.5px solid var(--mc-card-border-outer)",
            boxShadow: "var(--mc-shadow-sm)",
            opacity: pct > 0 ? 1 : 0,
            transform: pct > 0 ? "translateY(0)" : "translateY(-4px)",
            transition: reducedMotion
              ? "none"
              : "opacity 160ms ease, transform 160ms ease",
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 5,
              height: 5,
              background: "var(--mc-accent)",
              transform: "rotate(45deg)",
            }}
          />
          <span>{pct}%</span>
        </div>
      )}
    </div>
  );
};
