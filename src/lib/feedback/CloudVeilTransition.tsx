import React, { useEffect, useRef, useState } from "react";
import { easeInOutQuad, useMcUi } from "../core";
import type { McBaseProps, MotionTimelineProps } from "../core";

export interface CloudVeilTransitionProps extends MotionTimelineProps, McBaseProps {
  /** Manual density override (0 = parted open, 1 = fully veiled). */
  density?: number;
  /** Increment/change to trigger an automatic cloud-parting transition. */
  triggerKey?: number | string;
  variant?: "standard" | "hidden";
  onMidpoint?: () => void;
  onComplete?: () => void;
  durationFrames?: number;
  fullScreen?: boolean;
  enableAudio?: boolean;
  fireOnMount?: boolean;
}

const CLOUD_VEIL_SRC = "/assets/fx/cloud_veil.png";

export const CloudVeilTransition: React.FC<CloudVeilTransitionProps> = ({
  density: controlledDensity,
  triggerKey = 0,
  variant = "standard",
  onMidpoint,
  onComplete,
  durationFrames = 64,
  fullScreen = false,
  enableAudio = true,
  fireOnMount = false,
  frame: controlledFrame,
  fps = 60,
  staticMode = false,
  className,
  style,
}) => {
  const { playSound, reducedMotion, resolveAsset } = useMcUi();
  const [liveFrame, setLiveFrame] = useState<number>(-1);
  const mountedRef = useRef(false);
  const prevKeyRef = useRef(triggerKey);
  const midpointFiredRef = useRef(false);

  useEffect(() => {
    if (
      controlledDensity !== undefined ||
      controlledFrame !== undefined ||
      staticMode ||
      reducedMotion
    ) {
      return;
    }

    const isFirst = !mountedRef.current;
    mountedRef.current = true;
    const keyChanged = prevKeyRef.current !== triggerKey;
    prevKeyRef.current = triggerKey;

    if (isFirst && !fireOnMount) return;
    if (!isFirst && !keyChanged) return;

    midpointFiredRef.current = false;
    setLiveFrame(0);
    if (enableAudio) {
      playSound("cloud_whoosh");
    }

    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const f = ((now - start) / 1000) * fps;
      if (f >= durationFrames * 0.5 && !midpointFiredRef.current) {
        midpointFiredRef.current = true;
        onMidpoint?.();
      }
      if (f >= durationFrames) {
        setLiveFrame(-1);
        onComplete?.();
        return;
      }
      setLiveFrame(f);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    triggerKey,
    controlledDensity,
    controlledFrame,
    staticMode,
    reducedMotion,
    fps,
    durationFrames,
    fireOnMount,
    enableAudio,
    playSound,
    onMidpoint,
    onComplete,
  ]);

  let density = 0;
  if (controlledDensity !== undefined) {
    density = Math.max(0, Math.min(1, controlledDensity));
  } else {
    const activeFrame = staticMode
      ? durationFrames * 0.5
      : controlledFrame !== undefined
        ? controlledFrame
        : liveFrame;
    if (activeFrame < 0 || activeFrame >= durationFrames) {
      return null;
    }
    const t = Math.max(0, Math.min(1, activeFrame / durationFrames));
    // Smooth swell to peak cloud cover at midpoint, then part outward
    density = t <= 0.5 ? easeInOutQuad(t * 2) : easeInOutQuad((1 - t) * 2);
  }

  if (density <= 0.01) {
    return null;
  }

  const partOffset = (1 - density) * 44; // percentage outward shift as clouds part
  const isHidden = variant === "hidden";

  const imgStyleBase: React.CSSProperties = {
    position: "absolute",
    top: "-10%",
    width: "92%",
    height: "120%",
    objectFit: "cover",
    pointerEvents: "none",
    maskImage: "linear-gradient(90deg, #000000 54%, transparent 98%)",
    WebkitMaskImage: "linear-gradient(90deg, #000000 54%, transparent 98%)",
    filter: isHidden
      ? "hue-rotate(242deg) saturate(1.4) brightness(0.92)"
      : "brightness(1.06) contrast(1.04)",
    willChange: "transform, opacity",
  };

  return (
    <div
      aria-hidden="true"
      className={className}
      style={{
        position: fullScreen ? "fixed" : "absolute",
        inset: 0,
        zIndex: 9380,
        pointerEvents: "none",
        overflow: "hidden",
        background: isHidden
          ? `rgba(28, 16, 48, ${(density * 0.42).toFixed(3)})`
          : `rgba(18, 30, 34, ${(density * 0.34).toFixed(3)})`,
        ...style,
      }}
    >
      {/* Left cloud bank parting left */}
      <img
        src={resolveAsset(CLOUD_VEIL_SRC)}
        alt=""
        draggable={false}
        style={{
          ...imgStyleBase,
          left: `${-16 - partOffset}%`,
          opacity: Math.min(1, density * 1.15),
          transform: `scale(${1 + (1 - density) * 0.12})`,
        }}
      />
      {/* Right cloud bank parting right (mirrored) */}
      <img
        src={resolveAsset(CLOUD_VEIL_SRC)}
        alt=""
        draggable={false}
        style={{
          ...imgStyleBase,
          right: `${-16 - partOffset}%`,
          opacity: Math.min(1, density * 1.15),
          transform: `scaleX(-1) scale(${1 + (1 - density) * 0.12})`,
        }}
      />
      {/* Soft center mist bridge at high density */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: isHidden
            ? "radial-gradient(circle at center, rgba(212,184,255,0.62) 0%, rgba(114,72,184,0.28) 55%, transparent 80%)"
            : "radial-gradient(circle at center, rgba(244,250,252,0.58) 0%, rgba(190,224,230,0.24) 55%, transparent 80%)",
          opacity: Math.max(0, (density - 0.18) / 0.82),
          pointerEvents: "none",
        }}
      />
    </div>
  );
};
