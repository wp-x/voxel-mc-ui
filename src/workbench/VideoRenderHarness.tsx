import React, { useEffect, useState } from "react";
import {
  PRESET_CLAUDE_CODE_REVIEW,
  StoryboardPlayer,
  VOXEL_VIDEO_PRESETS,
} from "../lib";
import type { BiomeThemeId, VideoAspectRatio, VoxelVideoStoryboard } from "../lib";

interface RenderPayload {
  storyboard?: VoxelVideoStoryboard;
  preset?: string;
  aspectRatio?: VideoAspectRatio;
  theme?: BiomeThemeId;
  showSafeZone?: boolean;
  showPresenter?: boolean;
  showSubtitles?: boolean;
  fps?: number;
}

declare global {
  interface Window {
    __VOXEL_VIDEO_HARNESS__?: {
      setPayload: (payload: RenderPayload) => void;
      setFrame: (frame: number) => void;
      getMeta: () => {
        id: string;
        aspectRatio: VideoAspectRatio;
        theme: BiomeThemeId;
        fps: number;
        totalFrames: number;
        width: number;
        height: number;
        frame: number;
      };
    };
  }
}

export const VideoRenderHarness: React.FC = () => {
  const [payload, setPayloadState] = useState<RenderPayload>(() => {
    const params = new URLSearchParams(window.location.search);
    const presetKey = params.get("preset") ?? "claude-review";
    const aspect = params.get("aspect") as VideoAspectRatio | null;
    const theme = params.get("theme") as BiomeThemeId | null;
    const showSafeZone = params.get("safezone") === "1";
    const showPresenter =
      params.get("presenter") === "1"
        ? true
        : params.get("presenter") === "0"
          ? false
          : undefined;
    const showSubtitles =
      params.get("subtitles") === "1"
        ? true
        : params.get("subtitles") === "0"
          ? false
          : undefined;
    const fpsParam = Number(params.get("fps") ?? 0);
    return {
      preset: presetKey,
      aspectRatio: aspect ?? undefined,
      theme: theme ?? undefined,
      showSafeZone,
      showPresenter,
      showSubtitles,
      fps: fpsParam > 0 ? fpsParam : undefined,
    };
  });
  const [frame, setFrame] = useState(0);

  const storyboard =
    payload.storyboard ??
    (payload.preset ? VOXEL_VIDEO_PRESETS[payload.preset] : undefined) ??
    PRESET_CLAUDE_CODE_REVIEW;
  const aspectRatio = payload.aspectRatio ?? storyboard.aspectRatio;
  const theme = payload.theme ?? storyboard.theme;
  const fps = payload.fps ?? storyboard.fps ?? 30;
  const totalFrames = storyboard.scenes.reduce((s, sc) => s + Math.max(1, sc.durationFrames), 0);
  const width = aspectRatio === "9:16" ? 1080 : aspectRatio === "4:3" ? 1440 : 1920;
  const height = aspectRatio === "9:16" ? 1920 : 1080;

  useEffect(() => {
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.overflow = "hidden";
    document.body.style.background = "#000000";
  }, []);

  useEffect(() => {
    window.__VOXEL_VIDEO_HARNESS__ = {
      setPayload: (next) => {
        setPayloadState(next);
        setFrame(0);
      },
      setFrame: (f) => {
        setFrame(Math.max(0, f));
      },
      getMeta: () => ({
        id: storyboard.id,
        aspectRatio,
        theme,
        fps,
        totalFrames,
        width,
        height,
        frame,
      }),
    };
  }, [storyboard, aspectRatio, theme, fps, totalFrames, width, height, frame]);

  return (
    <div style={{ width, height, overflow: "hidden", margin: 0, padding: 0 }}>
      <StoryboardPlayer
        storyboard={storyboard}
        aspectRatio={aspectRatio}
        theme={theme}
        fps={fps}
        frame={frame}
        showSafeZone={Boolean(payload.showSafeZone)}
        showPresenter={payload.showPresenter}
        showSubtitles={payload.showSubtitles}
        fixedViewport
      />
    </div>
  );
};
