import { easeInOutQuad, easeOutCubic } from "../core";

export type VideoAspectRatio = "16:9" | "9:16" | "4:3" | "1:1";

export interface VideoAspectSpec {
  width: number;
  height: number;
  safeBottomRatio: number;
  safeRightRatio: number;
  contentPadding: number;
  label: string;
}

export const VIDEO_ASPECT_SPECS: Record<VideoAspectRatio, VideoAspectSpec> = {
  "16:9": {
    width: 1920,
    height: 1080,
    safeBottomRatio: 0.11,
    safeRightRatio: 0.03,
    contentPadding: 48,
    label: "16:9 横屏长视频",
  },
  "9:16": {
    width: 1080,
    height: 1920,
    safeBottomRatio: 0.125,
    safeRightRatio: 0.065,
    contentPadding: 36,
    label: "9:16 竖屏短视频",
  },
  "4:3": {
    width: 1440,
    height: 1080,
    safeBottomRatio: 0.2,
    safeRightRatio: 0.04,
    contentPadding: 48,
    label: "4:3 经典画幅",
  },
  "1:1": {
    width: 1080,
    height: 1080,
    safeBottomRatio: 0.22,
    safeRightRatio: 0.04,
    contentPadding: 44,
    label: "1:1 方形帖文",
  },
};

export interface VideoStageContextValue {
  aspectRatio: VideoAspectRatio;
  isPortrait: boolean;
  isLightTheme: boolean;
  stageRootEl: HTMLDivElement | null;
  width: number;
  height: number;
  safeBottomPx: number;
  safeRightPx: number;
  frame: number;
  fps: number;
  staticMode: boolean;
}

export interface TypedTextState {
  visibleText: string;
  isTyping: boolean;
  isDone: boolean;
  progress: number;
}

/**
 * Pure deterministic typewriter slicer. Handles CJK & surrogate pairs safely.
 */
export function getTypedText(
  text: string,
  localFrame: number,
  fps: number,
  charsPerSec = 18,
  startFrame = 0
): TypedTextState {
  const chars = Array.from(text);
  if (chars.length === 0) {
    return { visibleText: "", isTyping: false, isDone: true, progress: 1 };
  }
  const elapsedFrames = localFrame - startFrame;
  if (elapsedFrames <= 0) {
    return { visibleText: "", isTyping: false, isDone: false, progress: 0 };
  }
  const elapsedSec = elapsedFrames / Math.max(1, fps);
  const count = Math.min(chars.length, Math.floor(elapsedSec * Math.max(1, charsPerSec)));
  const progress = count / chars.length;
  return {
    visibleText: chars.slice(0, count).join(""),
    isTyping: count > 0 && count < chars.length,
    isDone: count >= chars.length,
    progress,
  };
}

/** Deterministic block-caret blink driven strictly by frame and fps. */
export function isCaretVisible(frame: number, fps: number): boolean {
  const period = Math.max(1, Math.round(fps * 0.42));
  return Math.floor(Math.max(0, frame) / period) % 2 === 0;
}

/** Deterministic 4fps marquee stepping value (0..3) derived strictly from frame and fps. */
export function getMarqueeStepOffset(frame: number, fps: number, stepPx = 11): number {
  const stepIndex = Math.floor((Math.max(0, frame) / Math.max(1, fps)) * 4);
  return -(stepIndex % 4) * stepPx;
}

/** Formats a frame number as MM:SS:FF timecode. */
export function formatTimecode(frame: number, fps: number): string {
  const safeFps = Math.max(1, Math.round(fps));
  const totalFrames = Math.max(0, Math.floor(frame));
  const ff = totalFrames % safeFps;
  const totalSec = Math.floor(totalFrames / safeFps);
  const ss = totalSec % 60;
  const mm = Math.floor(totalSec / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(mm)}:${pad(ss)}:${pad(ff)}`;
}

export interface KeyframePoint {
  frame: number;
  value: number;
  ease?: "linear" | "outCubic" | "inOutQuad";
}

/**
 * Pure keyframe interpolator with selectable segment easing.
 */
export function interpolateKeyframes(frame: number, points: KeyframePoint[]): number {
  if (points.length === 0) return 0;
  if (points.length === 1 || frame <= points[0].frame) return points[0].value;
  const last = points[points.length - 1];
  if (frame >= last.frame) return last.value;

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const span = b.frame - a.frame;
      if (span <= 0) return b.value;
      const rawT = Math.max(0, Math.min(1, (frame - a.frame) / span));
      const easedT =
        b.ease === "outCubic"
          ? easeOutCubic(rawT)
          : b.ease === "inOutQuad"
            ? easeInOutQuad(rawT)
            : rawT;
      return a.value + (b.value - a.value) * easedT;
    }
  }
  return last.value;
}

/** Splits `[highlighted]` bracket segments into typed highlight tokens for video copy. */
export function parseBracketSegments(
  input: string,
  accentColor: "gold" | "cyan" | "green" | "pink" | "purple" = "gold"
): Array<{ text: string; highlight?: boolean; color?: "gold" | "cyan" | "green" | "pink" | "purple" }> {
  const parts: Array<{ text: string; highlight?: boolean; color?: "gold" | "cyan" | "green" | "pink" | "purple" }> = [];
  const regex = /\[([^\]]+)\]/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: input.slice(lastIndex, match.index) });
    }
    parts.push({ text: match[1], highlight: true, color: accentColor });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < input.length) {
    parts.push({ text: input.slice(lastIndex) });
  }
  return parts;
}
