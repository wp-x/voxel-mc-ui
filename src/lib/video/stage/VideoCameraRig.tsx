import React from "react";
import { easeInOutQuad, evaluateSpring, useMcClock, useMcUi } from "../../core";
import type { McBaseProps, MotionTimelineProps } from "../../core";
import type { CameraRigOffset } from "../director/patchProtocol";
import { interpolateKeyframes } from "../types";
import { useVideoStage } from "./VideoStage";

export type CameraRigPreset =
  | "static"
  | "slow-push"
  | "pull-reveal"
  | "pan-right"
  | "perspective-glide"
  | "impact-punch"
  | "dolly-down"
  | "cinematic-pan";

export interface CameraKeyframe {
  frame: number;
  scale?: number;
  x?: number;
  y?: number;
  rotateX?: number;
  rotateY?: number;
  rotateZ?: number;
}

export interface VideoCameraRigProps extends MotionTimelineProps, McBaseProps {
  preset?: CameraRigPreset;
  durationFrames?: number;
  keyframes?: CameraKeyframe[];
  /** Smoothly zooms into a percentage coordinate region between startFrame and endFrame. */
  focusRect?: {
    xPercent: number;
    yPercent: number;
    scale: number;
    startFrame: number;
    endFrame?: number;
  };
  /** Frame timestamps where the camera emits a crisp micro impact shake. */
  shakeFrames?: number[];
  /** Optional non-destructive 3D/2D director framing offset layered on top of preset/keyframes. */
  rigOffset?: CameraRigOffset;
  children?: React.ReactNode;
}

/**
 * Deterministic 3D/2D camera rig for VoxelMC video scenes.
 * Supports slow push, pull reveal, steep 3D perspective glide, focus zoom, and impact shake.
 */
export const VideoCameraRig: React.FC<VideoCameraRigProps> = ({
  preset = "static",
  durationFrames = 150,
  keyframes,
  focusRect,
  shakeFrames = [],
  rigOffset,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
  children,
}) => {
  const stage = useVideoStage();
  const { reducedMotion } = useMcUi();
  const fps = fpsProp ?? stage.fps;
  const clock = useMcClock({
    frame: controlledFrame ?? stage.frame,
    fps,
    staticMode: staticMode || stage.staticMode,
    maxFrames: Math.max(durationFrames, 600),
  });

  const f = clock.frame;
  const progress = Math.max(0, Math.min(1, f / Math.max(1, durationFrames)));
  const eased = easeInOutQuad(progress);

  let scale = 1;
  let tx = 0;
  let ty = 0;
  let rotX = 0;
  let rotY = 0;
  let rotZ = 0;

  if (!reducedMotion && !staticMode && !stage.staticMode) {
    if (keyframes && keyframes.length > 0) {
      scale = interpolateKeyframes(
        f,
        keyframes.map((k) => ({ frame: k.frame, value: k.scale ?? 1, ease: "inOutQuad" }))
      );
      tx = interpolateKeyframes(
        f,
        keyframes.map((k) => ({ frame: k.frame, value: k.x ?? 0, ease: "inOutQuad" }))
      );
      ty = interpolateKeyframes(
        f,
        keyframes.map((k) => ({ frame: k.frame, value: k.y ?? 0, ease: "inOutQuad" }))
      );
      rotX = interpolateKeyframes(
        f,
        keyframes.map((k) => ({ frame: k.frame, value: k.rotateX ?? 0, ease: "inOutQuad" }))
      );
      rotY = interpolateKeyframes(
        f,
        keyframes.map((k) => ({ frame: k.frame, value: k.rotateY ?? 0, ease: "inOutQuad" }))
      );
      rotZ = interpolateKeyframes(
        f,
        keyframes.map((k) => ({ frame: k.frame, value: k.rotateZ ?? 0, ease: "inOutQuad" }))
      );
    } else {
      switch (preset) {
        case "slow-push":
          scale = 1 + eased * 0.045;
          break;
        case "pull-reveal":
          scale = 1.07 - easeInOutQuad(Math.min(1, progress * 1.4)) * 0.07;
          break;
        case "pan-right":
          scale = 1.04;
          tx = -22 + eased * 44;
          break;
        case "perspective-glide": {
          const glide = evaluateSpring({
            frame: f,
            fps,
            damping: 18,
            stiffness: 95,
            mass: 1.05,
          });
          const inv = Math.max(0, 1 - glide);
          scale = 1 + inv * 0.09 + eased * 0.02;
          rotX = inv * 12;
          rotY = inv * -8;
          ty = inv * 18;
          break;
        }
        case "impact-punch": {
          const pop = evaluateSpring({
            frame: f,
            fps,
            damping: 12,
            stiffness: 240,
            mass: 0.72,
          });
          scale = 0.94 + pop * 0.06;
          break;
        }
        case "dolly-down": {
          const topTy = stage.isPortrait ? 52 : 28;
          const botTy = stage.isPortrait ? -24 : -14;
          scale = interpolateKeyframes(f, [
            { frame: 0, value: 1.065 },
            { frame: Math.round(durationFrames * 0.26), value: 1.055, ease: "inOutQuad" },
            { frame: Math.round(durationFrames * 0.72), value: 1.028, ease: "inOutQuad" },
            { frame: durationFrames, value: 1.0, ease: "outCubic" },
          ]);
          ty = interpolateKeyframes(f, [
            { frame: 0, value: topTy },
            { frame: Math.round(durationFrames * 0.26), value: topTy * 0.85, ease: "inOutQuad" },
            { frame: Math.round(durationFrames * 0.72), value: botTy, ease: "inOutQuad" },
            { frame: durationFrames, value: 0, ease: "outCubic" },
          ]);
          break;
        }
        case "cinematic-pan": {
          scale = 1.05 - eased * 0.05;
          rotX = 4.2 * (1 - eased);
          rotY = (-3.2 + eased * 4.2) * (1 - eased * 0.35);
          ty = 16 * (1 - eased);
          break;
        }
        case "static":
        default:
          break;
      }
    }

    if (focusRect) {
      const enter = evaluateSpring({
        frame: Math.max(0, f - focusRect.startFrame),
        fps,
        damping: 16,
        stiffness: 180,
        mass: 0.8,
      });
      const exit =
        focusRect.endFrame !== undefined && f > focusRect.endFrame
          ? evaluateSpring({
              frame: f - focusRect.endFrame,
              fps,
              damping: 16,
              stiffness: 180,
              mass: 0.8,
            })
          : 0;
      const weight = Math.max(0, Math.min(1, enter - exit));
      scale *= 1 + (focusRect.scale - 1) * weight;
      tx += ((50 - focusRect.xPercent) / 100) * stage.width * 0.35 * weight;
      ty += ((50 - focusRect.yPercent) / 100) * stage.height * 0.35 * weight;
    }

    for (const sf of shakeFrames) {
      const dt = f - sf;
      if (dt >= 0 && dt <= 14) {
        const decay = Math.exp(-dt * 0.32);
        tx += Math.sin(dt * 2.8) * 10 * decay;
        ty += Math.cos(dt * 3.4) * 6 * decay;
      }
    }
  }

  if (rigOffset) {
    if (rigOffset.x) tx += rigOffset.x;
    if (rigOffset.y) ty += rigOffset.y;
    if (rigOffset.scale !== undefined && rigOffset.scale > 0) scale *= rigOffset.scale;
    if (rigOffset.rotateX) rotX += rigOffset.rotateX;
    if (rigOffset.rotateY) rotY += rigOffset.rotateY;
    if (rigOffset.rotateZ) rotZ += rigOffset.rotateZ;
  }

  // Lift Z clearance automatically when 3D pitch/yaw is active so edges never dip into negative Z behind parent Voxel3DSlab
  const radX = (Math.abs(rotX) * Math.PI) / 180;
  const radY = (Math.abs(rotY) * Math.PI) / 180;
  const zLift =
    radX > 0.001 || radY > 0.001
      ? Math.ceil(stage.width * 0.54 * Math.sin(radY) + stage.height * 0.54 * Math.sin(radX) + 6)
      : 0;

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        perspective: 1600,
        transformStyle: "preserve-3d",
        isolation: "isolate",
        ...style,
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          transformOrigin: "center center",
          transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, ${zLift}px) scale(${scale.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`,
          willChange: "transform",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {children}
      </div>
    </div>
  );
};
