import React, { useMemo } from "react";
import { useMcClock, useMcUi } from "../core";
import type { McBaseProps, MotionTimelineProps } from "../core";
import { hashSeed, seededRandom } from "./shared";

export type SparkleColorScheme = "gold" | "cyan" | "purple-gold" | "green";

export interface PixelSparklesProps extends MotionTimelineProps, McBaseProps {
  color?: SparkleColorScheme;
  count?: number;
  size?: number;
  seed?: string | number;
}

const SPARKLE_PALETTES: Record<SparkleColorScheme, string[]> = {
  gold: ["#FFF8C8", "#FFD54F", "#FFB300"],
  cyan: ["#E4FFF9", "#6BFFEC", "#29D8C8"],
  "purple-gold": ["#F0D8FF", "#FFD54F", "#A978F8", "#FFF8C8"],
  green: ["#E2FFEE", "#5AF0A4", "#FFE066"],
};

interface SparkleSpec {
  leftPct: number;
  topPct: number;
  scale: number;
  phase: number;
  speed: number;
  color: string;
}

const PixelDiamondGlyph: React.FC<{ size: number; color: string; opacity: number; scale: number }> = ({
  size,
  color,
  opacity,
  scale,
}) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 9 9"
    style={{
      display: "block",
      opacity,
      transform: `scale(${scale})`,
      filter: `drop-shadow(0 0 ${Math.max(2, Math.round(size * 0.35))}px ${color})`,
      willChange: "transform, opacity",
    }}
  >
    {/* Crisp 4-point pixel diamond */}
    <rect x="4" y="0" width="1" height="9" fill={color} />
    <rect x="0" y="4" width="9" height="1" fill={color} />
    <rect x="3" y="3" width="3" height="3" fill={color} />
    <rect x="4" y="4" width="1" height="1" fill="#FFFFFF" />
  </svg>
);

export const PixelSparkles: React.FC<PixelSparklesProps> = ({
  color = "gold",
  count = 5,
  size = 12,
  seed = "voxel-sparkles",
  frame: controlledFrame,
  fps = 60,
  staticMode = false,
  className,
  style,
}) => {
  const { reducedMotion } = useMcUi();
  const effectiveStatic = staticMode || (reducedMotion && controlledFrame === undefined);

  const { frame } = useMcClock({
    frame: controlledFrame,
    fps,
    staticMode: effectiveStatic,
    maxFrames: 36000,
    settledFrame: 42,
  });

  const specs = useMemo<SparkleSpec[]>(() => {
    const palette = SPARKLE_PALETTES[color];
    const baseSeed = hashSeed(seed);
    return Array.from({ length: Math.max(0, count) }, (_, i) => {
      const r1 = seededRandom(baseSeed, i * 5 + 0);
      const r2 = seededRandom(baseSeed, i * 5 + 1);
      const r3 = seededRandom(baseSeed, i * 5 + 2);
      const r4 = seededRandom(baseSeed, i * 5 + 3);
      const r5 = seededRandom(baseSeed, i * 5 + 4);
      // Evenly spread horizontally with deterministic jitter so sparkles frame their parent nicely
      const spreadX = count <= 1 ? 50 : 6 + (i / (count - 1)) * 88;
      const jitterX = (r1 - 0.5) * Math.min(18, 60 / Math.max(1, count));
      return {
        leftPct: Math.max(4, Math.min(96, spreadX + jitterX)),
        topPct: 10 + r2 * 80,
        scale: 0.65 + r3 * 0.65,
        phase: r4 * Math.PI * 2,
        speed: 0.05 + r5 * 0.055,
        color: palette[i % palette.length],
      };
    });
  }, [color, count, seed]);

  return (
    <span
      aria-hidden="true"
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "visible",
        ...style,
      }}
    >
      {specs.map((spec, idx) => {
        const wave = effectiveStatic
          ? 0.55 + 0.45 * Math.sin(idx * 1.7 + 0.5)
          : 0.5 + 0.5 * Math.sin(frame * spec.speed + spec.phase);
        const opacity = 0.2 + 0.8 * wave;
        const scale = spec.scale * (0.48 + 0.62 * wave);

        return (
          <span
            key={idx}
            style={{
              position: "absolute",
              left: `${spec.leftPct}%`,
              top: `${spec.topPct}%`,
              transform: "translate(-50%, -50%)",
              pointerEvents: "none",
            }}
          >
            <PixelDiamondGlyph
              size={size}
              color={spec.color}
              opacity={opacity}
              scale={scale}
            />
          </span>
        );
      })}
    </span>
  );
};
