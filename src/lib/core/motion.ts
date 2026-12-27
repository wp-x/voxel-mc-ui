import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MotionTimelineProps, SpringConfig } from "./types";

/** SSR-safe layout effect: avoids React warnings during Node.js renderToString / Next.js SSR. */
export const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Clamp and linearly interpolate value from [inMin, inMax] -> [outMin, outMax].
 */
export function clampInterpolate(
  value: number,
  input: [number, number],
  output: [number, number]
): number {
  const [inMin, inMax] = input;
  const [outMin, outMax] = output;
  if (inMax === inMin) return outMax;
  const t = Math.max(0, Math.min(1, (value - inMin) / (inMax - inMin)));
  return outMin + (outMax - outMin) * t;
}

export function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export function easeOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) * (1 - c);
}

export function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

/**
 * Zero-dependency analytical damped harmonic spring evaluator (compatible with 60fps Web & Remotion frames).
 */
export function evaluateSpring({
  frame,
  fps = 60,
  damping = 14,
  stiffness = 220,
  mass = 0.72,
}: {
  frame: number;
  fps?: number;
} & SpringConfig): number {
  if (frame <= 0) return 0;
  const t = frame / fps;
  const m = Math.max(0.05, mass);
  const k = Math.max(1, stiffness);
  const c = Math.max(0, damping);

  const w0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));

  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * w0 * t);
    return 1 - decay * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
  }
  if (Math.abs(zeta - 1) < 1e-4) {
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  }
  const sqrtTerm = Math.sqrt(zeta * zeta - 1);
  const r1 = -w0 * (zeta - sqrtTerm);
  const r2 = -w0 * (zeta + sqrtTerm);
  const A = r2 / (r2 - r1);
  const B = -r1 / (r2 - r1);
  return 1 - (A * Math.exp(r1 * t) + B * Math.exp(r2 * t));
}

export interface LootDropPhysicsState {
  dy: number;
  scaleX: number;
  scaleY: number;
  rotateDeg: number;
  opacity: number;
  phase: "hidden" | "toss" | "plunge" | "bounce1" | "bounce2" | "bounce3" | "idle";
}

/**
 * Signature 6-phase RPG physical loot drop curve:
 * - f < 0: hidden
 * - 0..4: crisp chest-pop upward toss
 * - 4..14: gravity plunge with vertical stretch
 * - 14..24: bounce #1 (peak -36px) with impact squash (scaleX +22%, scaleY -18%)
 * - 24..32: bounce #2 (peak -14px)
 * - 32..38: bounce #3 micro-settle (peak -5px)
 * - 38+: gentle floating RPG hover idle
 */
export function computeLootDropPhysics(localFrame: number): LootDropPhysicsState {
  if (localFrame < 0) {
    return {
      dy: -60,
      scaleX: 0.35,
      scaleY: 0.35,
      rotateDeg: -10,
      opacity: 0,
      phase: "hidden",
    };
  }
  if (localFrame < 4) {
    const t = localFrame / 4;
    const dy = -48 - 28 * Math.sin(t * (Math.PI / 2));
    return {
      dy,
      scaleX: 0.55 + 0.5 * t,
      scaleY: 0.55 + 0.5 * t,
      rotateDeg: -12 + 6 * t,
      opacity: Math.min(1, t * 2.4),
      phase: "toss",
    };
  }
  if (localFrame < 14) {
    const t = (localFrame - 4) / 10;
    const dy = -76 * (1 - t * t);
    const stretch = 0.1 * t;
    return {
      dy,
      scaleX: 1 - stretch * 0.6,
      scaleY: 1 + stretch,
      rotateDeg: -6 * (1 - t),
      opacity: 1,
      phase: "plunge",
    };
  }
  if (localFrame < 24) {
    const t = (localFrame - 14) / 10;
    const dy = -36 * 4 * t * (1 - t);
    const squash = localFrame < 17 ? Math.sin(((localFrame - 14) / 3) * Math.PI) : 0;
    return {
      dy,
      scaleX: 1 + squash * 0.22,
      scaleY: 1 - squash * 0.18,
      rotateDeg: Math.sin(t * Math.PI) * 5,
      opacity: 1,
      phase: "bounce1",
    };
  }
  if (localFrame < 32) {
    const t = (localFrame - 24) / 8;
    const dy = -14 * 4 * t * (1 - t);
    const squash = localFrame < 26 ? Math.sin(((localFrame - 24) / 2) * Math.PI) : 0;
    return {
      dy,
      scaleX: 1 + squash * 0.1,
      scaleY: 1 - squash * 0.08,
      rotateDeg: -Math.sin(t * Math.PI) * 2.5,
      opacity: 1,
      phase: "bounce2",
    };
  }
  if (localFrame < 38) {
    const t = (localFrame - 32) / 6;
    const dy = -5 * 4 * t * (1 - t);
    return { dy, scaleX: 1, scaleY: 1, rotateDeg: 0, opacity: 1, phase: "bounce3" };
  }
  const hover = Math.sin(((localFrame - 38) / 28) * Math.PI) * 5.2;
  return {
    dy: hover - 3,
    scaleX: 1,
    scaleY: 1,
    rotateDeg: Math.sin(((localFrame - 38) / 56) * Math.PI) * 1.4,
    opacity: 1,
    phase: "idle",
  };
}

export interface ShoulderBumpPhysicsState {
  nudgeProgress: number;
  crestScaleX: number;
  crestScaleY: number;
  crestRotateDeg: number;
  bumpFlash: number;
  plaquePop: number;
  plaqueScaleX: number;
  plaqueScaleY: number;
  plaqueTranslateX: number;
}

/**
 * Signature Four-Beat Shoulder-Bump choreography physics:
 * Achievement Plaque bursts open from right-center and playfully bumps/squeezes
 * the centered Hero Crest leftward with 16% horizontal squash, -11deg damped recoil, and flash.
 */
export function computeShoulderBumpPhysics(
  localFrameAfterUnlock: number,
  fps = 60
): ShoulderBumpPhysicsState {
  if (localFrameAfterUnlock < 0) {
    return {
      nudgeProgress: 0,
      crestScaleX: 1,
      crestScaleY: 1,
      crestRotateDeg: 0,
      bumpFlash: 0,
      plaquePop: 0,
      plaqueScaleX: 0.22,
      plaqueScaleY: 0.76,
      plaqueTranslateX: 90,
    };
  }

  const nudgeProgress =
    localFrameAfterUnlock < 2
      ? 0
      : evaluateSpring({
          frame: localFrameAfterUnlock - 2,
          fps,
          damping: 10,
          stiffness: 215,
          mass: 0.78,
        });

  const bumpImpulse =
    localFrameAfterUnlock >= 2 && localFrameAfterUnlock <= 18
      ? Math.sin(((localFrameAfterUnlock - 2) / 16) * Math.PI)
      : 0;

  const crestScaleX = 1 - bumpImpulse * 0.16;
  const crestScaleY = 1 + bumpImpulse * 0.14;
  const crestRotateDeg =
    localFrameAfterUnlock >= 2 && localFrameAfterUnlock <= 30
      ? -11 *
        Math.sin(((localFrameAfterUnlock - 2) / 14) * Math.PI) *
        Math.exp(-(localFrameAfterUnlock - 2) * 0.11)
      : 0;

  const bumpFlash =
    localFrameAfterUnlock >= 2 && localFrameAfterUnlock <= 14
      ? Math.max(
          0,
          localFrameAfterUnlock < 5
            ? 0.9 + ((localFrameAfterUnlock - 2) / 3) * 0.1
            : 1 - (localFrameAfterUnlock - 5) / 9
        )
      : 0;

  const plaquePop = evaluateSpring({
    frame: localFrameAfterUnlock,
    fps,
    damping: 12,
    stiffness: 255,
    mass: 0.72,
  });

  return {
    nudgeProgress,
    crestScaleX,
    crestScaleY,
    crestRotateDeg,
    bumpFlash,
    plaquePop,
    plaqueScaleX: 0.22 + 0.78 * plaquePop,
    plaqueScaleY: 0.76 + 0.24 * plaquePop,
    plaqueTranslateX: 90 * (1 - plaquePop),
  };
}

/**
 * Dual-mode clock hook:
 * - Controlled mode: returns passed `frame` directly (deterministic for Remotion/scrubbers).
 * - Live mode: ticks smoothly via requestAnimationFrame at `fps`, resetting when `resetKey` changes.
 */
export function useMcClock(
  props: MotionTimelineProps & {
    active?: boolean;
    speedScale?: number;
    maxFrames?: number;
    resetKey?: string | number;
    settledFrame?: number;
  } = {}
): { frame: number; fps: number } {
  const {
    frame: controlledFrame,
    fps = 60,
    staticMode = false,
    active = true,
    speedScale = 1,
    maxFrames = 600,
    resetKey = 0,
    settledFrame = 120,
  } = props;

  const [liveFrame, setLiveFrame] = useState(0);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (controlledFrame !== undefined || staticMode || !active) {
      return;
    }
    startRef.current = null;
    setLiveFrame(0);
    let rafId = 0;

    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now;
      const elapsedSec = ((now - startRef.current) / 1000) * speedScale;
      const f = elapsedSec * fps;
      setLiveFrame(Math.min(maxFrames, f));
      if (f < maxFrames) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [controlledFrame, staticMode, active, fps, speedScale, maxFrames, resetKey]);

  if (staticMode) return { frame: settledFrame, fps };
  if (controlledFrame !== undefined) return { frame: controlledFrame, fps };
  return { frame: liveFrame, fps };
}

/**
 * Smoothly springs a numeric value from its previous state toward `target` for Web UI states.
 */
export function useSpringValue(
  target: number,
  config: SpringConfig = { damping: 16, stiffness: 220, mass: 0.72 }
): number {
  const [value, setValue] = useState(target);
  const currentRef = useRef(target);
  const velocityRef = useRef(0);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    const m = Math.max(0.05, config.mass ?? 0.72);
    const k = config.stiffness ?? 220;
    const c = config.damping ?? 16;

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - lastTime) / 1000);
      lastTime = now;
      let x = currentRef.current;
      let v = velocityRef.current;
      const subSteps = 4;
      const subDt = dt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        const force = -k * (x - target) - c * v;
        const acc = force / m;
        v += acc * subDt;
        x += v * subDt;
      }
      currentRef.current = x;
      velocityRef.current = v;

      if (Math.abs(x - target) < 0.001 && Math.abs(v) < 0.001) {
        currentRef.current = target;
        velocityRef.current = 0;
        setValue(target);
        return;
      }
      setValue(x);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, config.damping, config.stiffness, config.mass]);

  return value;
}
