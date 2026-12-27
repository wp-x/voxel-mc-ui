import React, { useEffect, useRef } from "react";
import { useMcUi } from "../core";
import type { McBaseProps } from "../core";

export interface SegmentedLoadingBarProps extends McBaseProps {
  segments?: number;
  value?: number;
  stepped?: boolean;
  label?: string;
  showPercent?: boolean;
  animated?: boolean;
  size?: "sm" | "md" | "lg";
  accent?: string;
  enableTickSound?: boolean;
}

const SIZE_MAP = {
  sm: { height: 14, gap: 2, pad: 3, fontSize: 11.5 },
  md: { height: 22, gap: 3, pad: 4, fontSize: 12.5 },
  lg: { height: 30, gap: 4, pad: 5, fontSize: 13.5 },
};

export const SegmentedLoadingBar: React.FC<SegmentedLoadingBarProps> = ({
  segments = 18,
  value = 0,
  stepped = true,
  label,
  showPercent = true,
  animated = true,
  size = "md",
  accent,
  enableTickSound = false,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const count = Math.max(1, Math.round(segments));
  const clamped = Math.max(0, Math.min(100, value));
  const exactFilled = (clamped / 100) * count;
  const discreteFilled = Math.floor(exactFilled + 1e-6);

  const prevStepRef = useRef(discreteFilled);
  useEffect(() => {
    if (!enableTickSound) {
      prevStepRef.current = discreteFilled;
      return;
    }
    if (discreteFilled > prevStepRef.current) {
      playSound("tick");
    }
    prevStepRef.current = discreteFilled;
  }, [discreteFilled, enableTickSound, playSound]);

  const dim = SIZE_MAP[size];
  const barColor = accent ?? "var(--mc-green, #4EE89B)";

  return (
    <div
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 6,
        width: "100%",
        ...style,
      }}
    >
      {(label || showPercent) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            fontSize: dim.fontSize,
            fontWeight: 800,
            color: "var(--mc-text-primary, #F4F9F7)",
            textShadow: "1px 1px 0 #0A1011",
          }}
        >
          <span>{label ?? ""}</span>
          {showPercent && (
            <span
              style={{
                fontFamily: "var(--mc-font-numeral)",
                color: clamped >= 100 ? "#FFD54F" : "var(--mc-text-secondary, #C9D8D3)",
                letterSpacing: "0.04em",
              }}
            >
              {Math.round(clamped)}%
            </span>
          )}
        </div>
      )}

      {/* Classic Minecraft beveled stone trough */}
      <div
        role="progressbar"
        aria-label={label ?? "加载进度"}
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        style={{
          display: "flex",
          alignItems: "stretch",
          gap: dim.gap,
          padding: dim.pad,
          height: dim.height + dim.pad * 2 + 6,
          background: "linear-gradient(180deg, #1E2122 0%, #2A2E30 100%)",
          border: "3px solid var(--mc-stone-border, #121416)",
          boxShadow:
            "inset 3px 3px 0 #0D0F10, inset -3px -3px 0 #626668, 2px 2px 0 rgba(0,0,0,0.45)",
        }}
      >
        {Array.from({ length: count }, (_, idx) => {
          const isFull = idx < discreteFilled;
          const partial = !stepped && idx === discreteFilled ? exactFilled - discreteFilled : 0;
          const isLeading =
            idx === discreteFilled - 1 || (!stepped && partial > 0 && idx === discreteFilled);
          const fillRatio = isFull ? 1 : partial;

          return (
            <div
              key={idx}
              style={{
                position: "relative",
                flex: 1,
                height: "100%",
                background: "#121516",
                border: "1px solid #090B0C",
                overflow: "hidden",
              }}
            >
              {fillRatio > 0 && (
                <div
                  style={{
                    width: `${(fillRatio * 100).toFixed(1)}%`,
                    height: "100%",
                    background: `linear-gradient(180deg, #FFFFFF44 0%, ${barColor} 28%, ${barColor} 78%, rgba(0,0,0,0.34) 100%)`,
                    boxShadow:
                      isLeading && animated && !reducedMotion
                        ? `inset 0 0 8px #FFFFFF, 0 0 8px ${barColor}`
                        : "inset 1px 1px 0 rgba(255,255,255,0.45), inset -1px -1px 0 rgba(0,0,0,0.28)",
                    animation:
                      isLeading && animated && !reducedMotion && clamped > 0 && clamped < 100
                        ? "mc-pulse-glow 0.9s ease-in-out infinite"
                        : undefined,
                    transition: reducedMotion ? "none" : "width 120ms steps(4, end)",
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
