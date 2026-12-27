import React from "react";
import { useMcUi } from "../core";
import type { McBaseProps } from "../core";

export interface PixelSkeletonProps extends McBaseProps {
  variant?: "rect" | "text" | "circle" | "card";
  width?: number | string;
  height?: number | string;
  lines?: number;
  animated?: boolean;
}

export const PixelSkeleton: React.FC<PixelSkeletonProps> = ({
  variant = "rect",
  width,
  height,
  lines = 3,
  animated = true,
  className,
  style,
}) => {
  const { reducedMotion } = useMcUi();
  const shouldAnimate = animated && !reducedMotion;

  const blockStyle = (w?: number | string, h?: number | string): React.CSSProperties => ({
    width: w ?? "100%",
    height: h ?? 16,
    backgroundImage:
      "linear-gradient(90deg, #1E2C2C 0%, #2C3F3F 28%, #425E5C 50%, #2C3F3F 72%, #1E2C2C 100%)",
    backgroundSize: "240% 100%",
    border: "2px solid #0C100D",
    boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.08), inset -1px -1px 0 rgba(0,0,0,0.35)",
    animation: shouldAnimate ? "mc-skeleton-step 1.2s steps(6, end) infinite" : undefined,
  });

  if (variant === "text") {
    return (
      <div
        role="status"
        aria-label="加载中"
        aria-busy="true"
        className={className}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 8,
          width: width ?? "100%",
          ...style,
        }}
      >
        {Array.from({ length: Math.max(1, lines) }, (_, idx) => {
          const isLast = idx === lines - 1 && lines > 1;
          return (
            <div
              key={idx}
              style={{
                ...blockStyle(isLast ? "64%" : "100%", height ?? 14),
                animationDelay: shouldAnimate ? `${idx * 120}ms` : undefined,
              }}
            />
          );
        })}
      </div>
    );
  }

  if (variant === "circle") {
    const dim = width ?? height ?? 44;
    return (
      <div
        role="status"
        aria-label="加载中"
        aria-busy="true"
        className={className}
        style={{
          ...blockStyle(dim, dim),
          clipPath:
            "polygon(25% 0%, 75% 0%, 100% 25%, 100% 75%, 75% 100%, 25% 100%, 0% 75%, 0% 25%)",
          ...style,
        }}
      />
    );
  }

  if (variant === "card") {
    return (
      <div
        role="status"
        aria-label="加载中"
        aria-busy="true"
        className={className}
        style={{
          width: width ?? "100%",
          minHeight: height ?? 116,
          padding: 14,
          background: "rgba(24, 34, 32, 0.94)",
          border: "3px solid #0C100D",
          boxShadow: "inset 2px 2px 0 #465B56, inset -2px -2px 0 #1A2422, 3px 3px 0 #0C100D",
          display: "flex",
          flexDirection: "column",
          gap: 12,
          ...style,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={blockStyle(44, 44)} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={blockStyle("55%", 14)} />
            <div style={blockStyle("82%", 12)} />
          </div>
        </div>
        <div style={blockStyle("100%", 12)} />
        <div style={blockStyle("72%", 12)} />
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label="加载中"
      aria-busy="true"
      className={className}
      style={{
        ...blockStyle(width ?? "100%", height ?? 48),
        ...style,
      }}
    />
  );
};
