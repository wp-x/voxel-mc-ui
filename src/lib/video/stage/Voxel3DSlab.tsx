import React from "react";
import type { McBaseProps } from "../../core";

export interface Voxel3DSlabProps extends McBaseProps {
  /** Current 3D camera Y-rotation in degrees so the specular highlight moves dynamically with camera motion. */
  camRy?: number;
  /** Physical Z separation in pixels (default 20). */
  depth?: number;
  /** Accent glow color radiating softly from under the 3D plinth. */
  accentColor?: string;
  /**
   * "platform" renders a carved Voxel 3D stone plinth floating beneath the station with
   * extruded bottom thickness, corner gold anchor rivets, and dynamic lighting.
   * "slab" renders a solid extruded rear bevel chassis for boxed windows.
   */
  variant?: "platform" | "slab";
  /** Light theme flag to tune plinth & shadow tone for parchment/sandstone vs dark themes. */
  isLightTheme?: boolean;
  children?: React.ReactNode;
}

/**
 * Physical 3D Voxel plinth / extruded slab wrapper with true Z-layer depth and dynamic specular sheen.
 */
export const Voxel3DSlab: React.FC<Voxel3DSlabProps> = ({
  camRy = 0,
  depth = 20,
  accentColor,
  variant = "platform",
  isLightTheme = false,
  className,
  style,
  children,
}) => {
  const sheenAngle = 118 + camRy * 2.8;
  const rivetColor = isLightTheme ? "#D99B16" : "#FFD54F";
  const glowColor = accentColor ?? (isLightTheme ? "rgba(217, 155, 22, 0.22)" : "rgba(107, 255, 236, 0.20)");

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        transformStyle: "preserve-3d",
        ...style,
      }}
    >
      {/* Mood-reactive ambient floor aura directly underneath the plinth */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: "-6% -6% -10% -6%",
          transform: `translateZ(${-depth * 2.1}px)`,
          background: `radial-gradient(ellipse at 50% 52%, ${glowColor} 0%, transparent 72%)`,
          filter: "blur(32px)",
          pointerEvents: "none",
        }}
      />

      {variant === "slab" ? (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: -6,
            transform: `translateZ(${-depth}px)`,
            background: isLightTheme
              ? "linear-gradient(145deg, #5C4731 0%, #2D2218 100%)"
              : "linear-gradient(145deg, #223236 0%, #091012 100%)",
            border: `3px solid ${isLightTheme ? "#1E160F" : "#05090A"}`,
            pointerEvents: "none",
          }}
        />
      ) : (
        /* Solid Carved Voxel 3D Plinth Deck hugging content with uniform padding */
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            transform: `translateZ(${-depth}px)`,
            background: isLightTheme
              ? "linear-gradient(165deg, rgba(255, 251, 240, 0.92) 0%, rgba(242, 233, 212, 0.88) 100%)"
              : "linear-gradient(165deg, rgba(26, 40, 44, 0.88) 0%, rgba(11, 18, 21, 0.92) 100%)",
            border: isLightTheme
              ? "4px solid #4A3927"
              : "4px solid rgba(107, 255, 236, 0.28)",
            boxShadow: isLightTheme
              ? "inset 3px 3px 0 rgba(255,255,255,0.75), inset -3px -3px 0 rgba(74,57,39,0.22), 0 14px 0 #3E2F20, 0 18px 0 #1C140C, 0 36px 70px rgba(48, 34, 18, 0.26)"
              : "inset 3px 3px 0 rgba(255,255,255,0.12), inset -3px -3px 0 rgba(0,0,0,0.45), 0 14px 0 #091114, 0 18px 0 #040708, 0 42px 84px rgba(0, 0, 0, 0.78)",
            pointerEvents: "none",
          }}
        >
          {/* 4 corner pixel anchor rivets on the 3D plinth */}
          {[
            { top: -7, left: -7 },
            { top: -7, right: -7 },
            { bottom: -7, left: -7 },
            { bottom: -7, right: -7 },
          ].map((pos, idx) => (
            <span
              key={idx}
              style={{
                position: "absolute",
                ...pos,
                width: 14,
                height: 14,
                background: rivetColor,
                border: "2.5px solid #0A1011",
                boxShadow: "inset 1px 1px 0 #FFF8D8",
              }}
            />
          ))}
        </div>
      )}

      {/* Main foreground station plane (preserves 3D so child elements can pop out along +Z!) */}
      <div
        style={{
          position: "relative",
          width: "100%",
          transform: "translateZ(0px)",
          transformStyle: "preserve-3d",
          padding: variant === "platform" ? 26 : 0,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {children}

        {/* Subtle dynamic specular sheen driven by camera Y-angle */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background: isLightTheme
              ? `linear-gradient(${sheenAngle.toFixed(1)}deg, rgba(255, 253, 244, 0.14) 0%, rgba(255, 253, 244, 0.0) 36%)`
              : `linear-gradient(${sheenAngle.toFixed(1)}deg, rgba(255, 255, 255, 0.065) 0%, rgba(255, 255, 255, 0.0) 38%)`,
            zIndex: 25,
          }}
        />
      </div>
    </div>
  );
};
