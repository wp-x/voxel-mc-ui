import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { easeInOutQuad, useMcClock, useMcUi } from "../../core";
import type { McBaseProps, MotionTimelineProps, VideoAudioCue } from "../../core";
import { CloudVeilTransition } from "../../feedback/CloudVeilTransition";
import { PixelShutterWipe } from "../../feedback/PixelShutterWipe";
import { useVideoStage } from "./VideoStage";

export type SceneTransitionKind =
  | "cut"
  | "push"
  | "zoom"
  | "scanline"
  | "shutter"
  | "cloud"
  | "dither";

export interface VideoSceneItem {
  id: string;
  durationFrames: number;
  transition?: SceneTransitionKind;
  transitionFrames?: number;
  render: (localFrame: number, durationFrames: number) => React.ReactNode;
}

export interface PixelDitherWipeProps extends MotionTimelineProps, McBaseProps {
  durationFrames?: number;
  accentColor?: string;
}

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

/**
 * Deterministic 4x4 Bayer ordered-dither pixel wipe driven purely by `frame`.
 */
export const PixelDitherWipe: React.FC<PixelDitherWipeProps> = ({
  durationFrames = 18,
  accentColor = "var(--mc-accent)",
  frame: controlledFrame,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const f = staticMode ? durationFrames * 0.5 : (controlledFrame ?? stage.frame);
  if (f < 0 || f >= durationFrames) return null;

  const progress = f / Math.max(1, durationFrames);
  // 0 -> 1 (cover) -> 0 (uncover)
  const density = progress <= 0.5 ? progress * 2 : (1 - progress) * 2;
  const cols = stage.isPortrait ? 18 : 32;
  const rows = stage.isPortrait ? 32 : 18;
  const solidBg = stage.isLightTheme ? "#231C15" : "#0A1011";

  return (
    <div
      aria-hidden="true"
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 90,
        pointerEvents: "none",
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
        ...style,
      }}
    >
      {Array.from({ length: cols * rows }, (_, idx) => {
        const x = idx % cols;
        const y = Math.floor(idx / cols);
        const threshold = (BAYER_4X4[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
        const solid = density >= threshold;
        const isEdge = solid && Math.abs(density - threshold) < 0.09;
        return (
          <span
            key={idx}
            style={{
              background: isEdge ? accentColor : solid ? solidBg : "transparent",
              opacity: solid ? 1 : 0,
            }}
          />
        );
      })}
    </div>
  );
};

export interface SceneSequenceProps extends MotionTimelineProps, McBaseProps {
  scenes: VideoSceneItem[];
  audioCues?: VideoAudioCue[];
  enableLiveAudio?: boolean;
  loop?: boolean;
  paused?: boolean;
  onFrameChange?: (frame: number) => void;
}

/**
 * Multi-scene deterministic video sequencer with frame-accurate transitions and optional live SFX playback.
 */
export const SceneSequence: React.FC<SceneSequenceProps> = ({
  scenes,
  audioCues = [],
  enableLiveAudio = false,
  loop = false,
  paused = false,
  onFrameChange,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const { playSound } = useMcUi();
  const fps = fpsProp ?? stage.fps;
  const totalFrames = scenes.reduce((sum, s) => sum + Math.max(1, s.durationFrames), 0);

  const clock = useMcClock({
    frame: controlledFrame,
    fps,
    staticMode: staticMode || stage.staticMode,
    active: !paused && controlledFrame === undefined,
    maxFrames: Math.max(1, totalFrames),
    settledFrame: 0,
  });

  const rawFrame = clock.frame;
  const currentFrame = loop && totalFrames > 0 ? rawFrame % totalFrames : Math.min(rawFrame, Math.max(0, totalFrames - 1));
  const prevFrameRef = useRef<number>(-1);

  useEffect(() => {
    onFrameChange?.(Math.floor(currentFrame));
  }, [currentFrame, onFrameChange]);

  useEffect(() => {
    if (!enableLiveAudio || staticMode || stage.staticMode || paused) {
      prevFrameRef.current = currentFrame;
      return;
    }
    const prev = prevFrameRef.current;
    prevFrameRef.current = currentFrame;
    if (prev < 0 || currentFrame <= prev) return;
    for (const cue of audioCues) {
      if (cue.frame > prev && cue.frame <= currentFrame) {
        playSound(cue.sound, cue.channel);
      }
    }
  }, [currentFrame, audioCues, enableLiveAudio, staticMode, stage.staticMode, paused, playSound]);

  if (scenes.length === 0) return null;

  let cursor = 0;
  let activeScene = scenes[0];
  let activeStart = 0;
  let activeIndex = 0;

  for (let i = 0; i < scenes.length; i++) {
    const dur = Math.max(1, scenes[i].durationFrames);
    if (currentFrame >= cursor && (currentFrame < cursor + dur || i === scenes.length - 1)) {
      activeScene = scenes[i];
      activeStart = cursor;
      activeIndex = i;
      break;
    }
    cursor += dur;
  }

  const localFrame = Math.max(0, currentFrame - activeStart);

  // Check for smooth overlapping spatial transitions ("push" | "zoom" | "scanline")
  let spatialOverlap: React.ReactNode = null;
  let wipeOverlay: React.ReactNode = null;
  let boundary = 0;

  for (let i = 0; i < scenes.length - 1; i++) {
    const prevDur = Math.max(1, scenes[i].durationFrames);
    boundary += prevDur;
    const prevScene = scenes[i];
    const nextScene = scenes[i + 1];
    const kind = nextScene.transition ?? "cut";
    if (kind === "cut") continue;

    if (kind === "push" || kind === "zoom" || kind === "scanline") {
      const tFrames = nextScene.transitionFrames ?? (kind === "scanline" ? 18 : 14);
      const dist = currentFrame - boundary;
      if (dist >= 0 && dist < tFrames) {
        const p = easeInOutQuad(dist / Math.max(1, tFrames));
        const outLocalFrame = prevDur + dist;
        const inLocalFrame = dist;
        const outNode = prevScene.render(outLocalFrame, prevDur);
        const inNode = nextScene.render(inLocalFrame, Math.max(1, nextScene.durationFrames));

        if (kind === "push") {
          const outAlpha = Math.max(0, 1 - p * 1.75);
          const inAlpha = Math.min(1, Math.max(0, (p - 0.08) * 1.45));
          spatialOverlap = (
            <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
              {outAlpha > 0.01 && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    opacity: outAlpha,
                    transform: `translateY(${(-108 * p).toFixed(1)}%) scale(${(1 - 0.06 * p).toFixed(3)})`,
                    willChange: "transform, opacity",
                  }}
                >
                  {outNode}
                </div>
              )}
              {inAlpha > 0.01 && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    opacity: inAlpha,
                    transform: `translateY(${(104 * (1 - p)).toFixed(1)}%)`,
                    willChange: "transform, opacity",
                  }}
                >
                  {inNode}
                </div>
              )}
            </div>
          );
        } else if (kind === "zoom") {
          const outAlpha = Math.max(0, 1 - p / 0.46);
          const inP = Math.max(0, Math.min(1, (p - 0.42) / 0.58));
          const inAlpha = Math.min(1, inP * 1.6);
          spatialOverlap = (
            <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
              {outAlpha > 0.01 && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    opacity: outAlpha,
                    transform: `scale(${(1 + 0.18 * p).toFixed(3)})`,
                    willChange: "transform, opacity",
                  }}
                >
                  {outNode}
                </div>
              )}
              {inAlpha > 0.01 && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    opacity: inAlpha,
                    transform: `scale(${(0.86 + 0.14 * inP).toFixed(3)})`,
                    willChange: "transform, opacity",
                  }}
                >
                  {inNode}
                </div>
              )}
            </div>
          );
        } else {
          // scanline sweep
          spatialOverlap = (
            <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
              <div style={{ position: "absolute", inset: 0 }}>{outNode}</div>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  clipPath: stage.isPortrait
                    ? `inset(0 0 ${((1 - p) * 100).toFixed(2)}% 0)`
                    : `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`,
                }}
              >
                {inNode}
              </div>
              <div
                aria-hidden="true"
                style={
                  stage.isPortrait
                    ? {
                        position: "absolute",
                        left: 0,
                        right: 0,
                        top: `${(p * 100).toFixed(2)}%`,
                        height: 6,
                        background: "#FFD54F",
                        boxShadow: "0 0 22px rgba(255, 213, 79, 0.92)",
                        transform: "translateY(-50%)",
                        zIndex: 10,
                      }
                    : {
                        position: "absolute",
                        top: 0,
                        bottom: 0,
                        left: `${(p * 100).toFixed(2)}%`,
                        width: 6,
                        background: "#FFD54F",
                        boxShadow: "0 0 22px rgba(255, 213, 79, 0.92)",
                        transform: "translateX(-50%)",
                        zIndex: 10,
                      }
                }
              />
            </div>
          );
        }
        break;
      }
      continue;
    }

    // Full-canvas portal wipes ("shutter" | "cloud" | "dither")
    const tFrames = nextScene.transitionFrames ?? (kind === "cloud" ? 26 : 18);
    const half = tFrames / 2;
    const dist = currentFrame - (boundary - half);
    if (dist >= 0 && dist < tFrames) {
      if (kind === "shutter") {
        wipeOverlay = (
          <PixelShutterWipe
            frame={dist}
            durationFrames={tFrames}
            fullScreen={false}
          />
        );
      } else if (kind === "cloud") {
        wipeOverlay = (
          <CloudVeilTransition
            frame={dist}
            durationFrames={tFrames}
            fullScreen={false}
            enableAudio={false}
          />
        );
      } else if (kind === "dither") {
        wipeOverlay = (
          <PixelDitherWipe
            frame={dist}
            durationFrames={tFrames}
          />
        );
      }
      break;
    }
  }

  const portalWipe =
    wipeOverlay && stage.stageRootEl
      ? createPortal(
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 42,
              pointerEvents: "none",
              overflow: "hidden",
            }}
          >
            {wipeOverlay}
          </div>,
          stage.stageRootEl
        )
      : null;

  return (
    <div
      data-mc-scene-id={activeScene.id}
      data-mc-scene-index={activeIndex}
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      {spatialOverlap ?? activeScene.render(localFrame, Math.max(1, activeScene.durationFrames))}
      {portalWipe ?? (!stage.stageRootEl ? wipeOverlay : null)}
    </div>
  );
};
