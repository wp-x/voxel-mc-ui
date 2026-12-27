import React, { useEffect, useRef, useState } from "react";
import { clampInterpolate, useMcUi } from "../core";
import type { McBaseProps, MotionTimelineProps } from "../core";

export interface PixelShutterWipeProps extends MotionTimelineProps, McBaseProps {
  triggerKey?: number | string;
  variant?: "standard" | "hidden";
  onMidpoint?: () => void;
  onComplete?: () => void;
  durationFrames?: number;
  fullScreen?: boolean;
  fireOnMount?: boolean;
}

const COLS = 12;
const ROWS = 7;

export const PixelShutterWipe: React.FC<PixelShutterWipeProps> = ({
  triggerKey = 0,
  variant = "standard",
  onMidpoint,
  onComplete,
  durationFrames = 44,
  fullScreen = false,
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
  const prevKeyRef = useRef(triggerKey);
  const midpointFiredRef = useRef(false);

  useEffect(() => {
    if (controlledFrame !== undefined || staticMode || reducedMotion) return;

    const isFirst = !mountedRef.current;
    mountedRef.current = true;
    const keyChanged = prevKeyRef.current !== triggerKey;
    prevKeyRef.current = triggerKey;

    if (isFirst && !fireOnMount) return;
    if (!isFirst && !keyChanged) return;

    midpointFiredRef.current = false;
    setLiveFrame(0);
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
  }, [triggerKey, controlledFrame, staticMode, reducedMotion, fps, durationFrames, fireOnMount, onMidpoint, onComplete]);

  const activeFrame = staticMode
    ? durationFrames * 0.5
    : controlledFrame !== undefined
      ? controlledFrame
      : liveFrame;

  if (activeFrame < 0 || activeFrame >= durationFrames) {
    return null;
  }

  const progress = Math.max(0, Math.min(1, activeFrame / durationFrames));
  const isHidden = variant === "hidden";

  // Radiant center scan flash peaking sharply at midpoint (progress = 0.5)
  const flashAlpha = Math.max(0, 1 - Math.abs(progress - 0.5) / 0.14);

  return (
    <div
      aria-hidden="true"
      className={className}
      style={{
        position: fullScreen ? "fixed" : "absolute",
        inset: 0,
        zIndex: 9400,
        pointerEvents: "none",
        display: "grid",
        gridTemplateColumns: `repeat(${COLS}, 1fr)`,
        gridTemplateRows: `repeat(${ROWS}, 1fr)`,
        overflow: "hidden",
        ...style,
      }}
    >
      {Array.from({ length: COLS * ROWS }, (_, idx) => {
        const col = idx % COLS;
        const row = Math.floor(idx / COLS);
        const diag = (col + row) / (COLS - 1 + (ROWS - 1)); // 0..1

        // First half covers diagonally; second half unveils diagonally
        const cover = clampInterpolate(progress, [diag * 0.34, diag * 0.34 + 0.16], [0, 1]);
        const uncover = clampInterpolate(progress, [0.5 + diag * 0.34, 0.66 + diag * 0.34], [0, 1]);
        const scale = Math.max(0, cover - uncover);
        const isBorderTile = (col + row) % 3 === 0;

        return (
          <span
            key={idx}
            style={{
              width: "102%",
              height: "102%",
              background: isHidden
                ? isBorderTile
                  ? "linear-gradient(135deg, #4B2E7A 0%, #24143B 100%)"
                  : "linear-gradient(135deg, #2A1944 0%, #140B22 100%)"
                : isBorderTile
                  ? "linear-gradient(135deg, #3A5353 0%, #203030 100%)"
                  : "linear-gradient(135deg, #213131 0%, #0E1718 100%)",
              border: isHidden
                ? "1px solid rgba(255, 213, 79, 0.25)"
                : "1px solid rgba(154, 181, 179, 0.18)",
              transform: `scale(${scale.toFixed(3)})`,
              opacity: scale > 0.02 ? 1 : 0,
              willChange: "transform, opacity",
            }}
          />
        );
      })}

      {/* Radiant center scan flash at midpoint */}
      {flashAlpha > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: isHidden
              ? "linear-gradient(135deg, rgba(197,155,255,0.2) 0%, rgba(255,245,200,0.92) 50%, rgba(169,120,248,0.2) 100%)"
              : "linear-gradient(135deg, rgba(107,255,236,0.15) 0%, rgba(255,250,230,0.9) 50%, rgba(255,213,79,0.18) 100%)",
            opacity: flashAlpha,
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
};
