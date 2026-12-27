import React, { useEffect, useMemo, useRef, useState } from "react";
import { easeOutCubic, useMcUi } from "../core";
import type { McBaseProps, MotionTimelineProps } from "../core";
import { hashSeed, seededRandom } from "./shared";

export interface ParticleBurstProps extends MotionTimelineProps, McBaseProps {
  triggerKey: number | string;
  colorPalette?: string[];
  count?: number;
  spread?: number;
  durationFrames?: number;
  gravity?: number;
  particleSize?: number;
  fireOnMount?: boolean;
}

const DEFAULT_PALETTE = ["#FFD54F", "#FFF8C8", "#6BFFEC", "#C59BFF", "#5AF0A4"];

interface SparkParticle {
  angle: number;
  speed: number;
  size: number;
  color: string;
  isDiamond: boolean;
  spin: number;
}

export const ParticleBurst: React.FC<ParticleBurstProps> = ({
  triggerKey,
  colorPalette = DEFAULT_PALETTE,
  count = 18,
  spread = 96,
  durationFrames = 38,
  gravity = 32,
  particleSize = 6,
  fireOnMount = false,
  frame: controlledFrame,
  fps = 60,
  staticMode = false,
  className,
  style,
}) => {
  const { reducedMotion } = useMcUi();
  const [liveFrame, setLiveFrame] = useState<number>(-1);
  const mountedRef = useRef(false);
  const prevKeyRef = useRef<number | string>(triggerKey);

  useEffect(() => {
    if (controlledFrame !== undefined || staticMode || reducedMotion) return;

    const isFirst = !mountedRef.current;
    mountedRef.current = true;

    const keyChanged = prevKeyRef.current !== triggerKey;
    prevKeyRef.current = triggerKey;

    if (isFirst && !fireOnMount) {
      return;
    }
    if (!isFirst && !keyChanged) {
      return;
    }

    let rafId = 0;
    const start = performance.now();
    setLiveFrame(0);

    const tick = (now: number) => {
      const f = ((now - start) / 1000) * fps;
      if (f >= durationFrames) {
        setLiveFrame(-1);
        return;
      }
      setLiveFrame(f);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [triggerKey, controlledFrame, staticMode, reducedMotion, fps, durationFrames, fireOnMount]);

  const activeFrame = staticMode
    ? durationFrames * 0.42
    : controlledFrame !== undefined
      ? controlledFrame
      : liveFrame;

  const particles = useMemo<SparkParticle[]>(() => {
    const seed = hashSeed(triggerKey);
    const palette = colorPalette.length > 0 ? colorPalette : DEFAULT_PALETTE;
    return Array.from({ length: Math.max(0, count) }, (_, i) => {
      const r1 = seededRandom(seed, i * 4 + 0);
      const r2 = seededRandom(seed, i * 4 + 1);
      const r3 = seededRandom(seed, i * 4 + 2);
      const r4 = seededRandom(seed, i * 4 + 3);
      const baseAngle = (i / Math.max(1, count)) * Math.PI * 2;
      return {
        angle: baseAngle + (r1 - 0.5) * 0.35,
        speed: 0.45 + r2 * 0.72,
        size: particleSize * (0.65 + r3 * 0.75),
        color: palette[i % palette.length],
        isDiamond: r4 > 0.45,
        spin: (r1 - 0.5) * 180,
      };
    });
  }, [triggerKey, colorPalette, count, particleSize]);

  if (reducedMotion && controlledFrame === undefined && !staticMode) {
    return null;
  }

  if (activeFrame < 0 || activeFrame >= durationFrames) {
    return null;
  }

  const progress = Math.max(0, Math.min(1, activeFrame / durationFrames));
  const eased = easeOutCubic(progress);
  const opacity = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;

  return (
    <span
      aria-hidden="true"
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "visible",
        zIndex: 30,
        ...style,
      }}
    >
      <span
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 0,
          height: 0,
        }}
      >
        {particles.map((p, idx) => {
          const dist = eased * spread * p.speed;
          const x = Math.cos(p.angle) * dist;
          const y = Math.sin(p.angle) * dist + progress * progress * gravity;
          const scale = Math.max(0.1, 1 - progress * 0.72);
          const rot = p.isDiamond ? 45 + progress * p.spin : progress * p.spin;
          return (
            <span
              key={idx}
              style={{
                position: "absolute",
                width: p.size,
                height: p.size,
                left: -p.size / 2,
                top: -p.size / 2,
                backgroundColor: p.color,
                boxShadow: `0 0 6px ${p.color}, 1px 1px 0 #0A1011`,
                opacity: Math.max(0, Math.min(1, opacity)),
                transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(2)})`,
                willChange: "transform, opacity",
              }}
            />
          );
        })}
      </span>
    </span>
  );
};
