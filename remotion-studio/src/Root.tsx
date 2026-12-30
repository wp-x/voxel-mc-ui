import React, { useLayoutEffect, useRef } from "react";
import {
  Audio,
  Composition,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import rawVoiceManifest from "../../public/voiceovers/manifest.json";
import "../../src/lib/core/tokens.css";
import { McUiProvider } from "../../src/lib/core/McUiProvider";
import {
  DEFAULT_DIRECTOR_SHOWCASE_PATCH,
  PRESET_BUSINESS_COMMENTARY_16X9,
  PRESET_CLAUDE_CODE_REVIEW,
  PRESET_DIRECTOR_SHOWCASE_16X9,
  PRESET_EXPLAINER_SHORT_9X16,
  PRESET_MODEL_ARENA_BENCHMARK,
  PRESET_MORPH_HAMMER_REVIEW,
  PRESET_MORPH_HAMMER_SHORT,
  PRESET_SCIENCE_EXPLAINER_16X9,
  PRESET_VERTICAL_CREATOR_SHORT,
  StoryboardPlayer,
} from "../../src/lib/video";
import type { DirectorPatchSpec, VoxelVideoStoryboard } from "../../src/lib/video";

interface VoiceoverManifestScene {
  id: string;
  voiceover?: string;
  wavPath?: string;
  voiceDurationSec?: number;
  startOffsetSec?: number;
  durationFrames: number;
}

interface VoiceoverManifestPreset {
  bgmStyle?: string;
  bgmVolume?: number;
  totalFrames?: number;
  scenes: VoiceoverManifestScene[];
}

interface VoiceoverManifest {
  generatedAt?: string;
  endpoint?: string;
  atempo?: number;
  presets?: Record<string, VoiceoverManifestPreset>;
}

const voiceManifest = rawVoiceManifest as unknown as VoiceoverManifest;

/**
 * Pure helper that frame-locks a storyboard's per-scene `durationFrames`
 * to the exact IndexTTS2 synthesized narration timings in `public/voiceovers/manifest.json`.
 */
export function applyVoiceoverTiming(storyboard: VoxelVideoStoryboard): VoxelVideoStoryboard {
  const presetEntry = voiceManifest.presets?.[storyboard.id];
  if (!presetEntry || !Array.isArray(presetEntry.scenes) || presetEntry.scenes.length === 0) {
    return storyboard;
  }

  const sceneTimingById = new Map<string, VoiceoverManifestScene>();
  for (const scene of presetEntry.scenes) {
    if (scene && typeof scene.id === "string" && Number.isFinite(scene.durationFrames)) {
      sceneTimingById.set(scene.id, scene);
    }
  }

  if (sceneTimingById.size === 0) {
    return storyboard;
  }

  let changed = false;
  const syncedScenes = storyboard.scenes.map((scene) => {
    const manifestScene = sceneTimingById.get(scene.id);
    if (!manifestScene) return scene;
    const nextDuration = Math.max(1, Math.round(manifestScene.durationFrames));
    if (nextDuration === scene.durationFrames) return scene;
    changed = true;
    return {
      ...scene,
      durationFrames: nextDuration,
    };
  });

  if (!changed) {
    return storyboard;
  }

  return {
    ...storyboard,
    scenes: syncedScenes,
  };
}

interface StoryboardCompProps {
  storyboard: VoxelVideoStoryboard;
  patch?: DirectorPatchSpec;
  audioFile?: string;
  showSafeZone?: boolean;
  showSubtitles?: boolean;
}

const StoryboardComp: React.FC<StoryboardCompProps> = ({
  storyboard,
  patch,
  audioFile,
  showSafeZone = false,
  showSubtitles = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rootRef = useRef<HTMLDivElement>(null);

  // Guarantee every mounted pixel-art PNG icon is fully fetched & decoded before Remotion captures this frame.
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const pending = Array.from(el.querySelectorAll("img")).filter(
      (img) => !img.complete || img.naturalWidth === 0
    );
    if (pending.length === 0) return;

    const handle = delayRender(`voxel-mc-icons-f${frame}`, { timeoutInMilliseconds: 15000 });
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      continueRender(handle);
    };

    Promise.all(
      pending.map(
        (img) =>
          new Promise<void>((resolve) => {
            if (img.complete) {
              img.decode?.().catch(() => undefined).finally(resolve);
              return;
            }
            const onEnd = () => {
              img.removeEventListener("load", onEnd);
              img.removeEventListener("error", onEnd);
              img.decode?.().catch(() => undefined).finally(resolve);
            };
            img.addEventListener("load", onEnd);
            img.addEventListener("error", onEnd);
          })
      )
    ).then(finish);

    return () => {
      finish();
    };
  }, [frame]);

  return (
    <McUiProvider
      preset="video"
      theme={storyboard.theme}
      resolveAsset={(p) => {
        if (!p || /^(https?:|data:|blob:)/i.test(p)) return p;
        return staticFile(p.replace(/^\/+/, ""));
      }}
    >
      <div
        ref={rootRef}
        style={{ width: "100%", height: "100%", overflow: "hidden", background: "#000000" }}
      >
        <StoryboardPlayer
          storyboard={storyboard}
          patch={patch}
          frame={frame}
          fps={fps}
          showSafeZone={showSafeZone}
          showSubtitles={showSubtitles}
          fixedViewport
        />
        {audioFile && <Audio src={staticFile(audioFile)} />}
      </div>
    </McUiProvider>
  );
};

function calcFrames(sb: VoxelVideoStoryboard): number {
  return sb.scenes.reduce((sum, sc) => sum + Math.max(1, sc.durationFrames), 0);
}

const VOICED_DIRECTOR_SHOWCASE_16X9 = applyVoiceoverTiming(PRESET_DIRECTOR_SHOWCASE_16X9);
const VOICED_MORPH_HAMMER_SHORT = applyVoiceoverTiming(PRESET_MORPH_HAMMER_SHORT);
const VOICED_MORPH_HAMMER_REVIEW = applyVoiceoverTiming(PRESET_MORPH_HAMMER_REVIEW);
const VOICED_VERTICAL_CREATOR_SHORT = applyVoiceoverTiming(PRESET_VERTICAL_CREATOR_SHORT);
const VOICED_CLAUDE_CODE_REVIEW = applyVoiceoverTiming(PRESET_CLAUDE_CODE_REVIEW);
const VOICED_MODEL_ARENA_BENCHMARK = applyVoiceoverTiming(PRESET_MODEL_ARENA_BENCHMARK);
const VOICED_SCIENCE_EXPLAINER_16X9 = applyVoiceoverTiming(PRESET_SCIENCE_EXPLAINER_16X9);
const VOICED_BUSINESS_COMMENTARY_16X9 = applyVoiceoverTiming(PRESET_BUSINESS_COMMENTARY_16X9);
const VOICED_EXPLAINER_SHORT_9X16 = applyVoiceoverTiming(PRESET_EXPLAINER_SHORT_9X16);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="DirectorShowcase16x9"
        component={StoryboardComp as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={calcFrames(VOICED_DIRECTOR_SHOWCASE_16X9)}
        fps={VOICED_DIRECTOR_SHOWCASE_16X9.fps}
        width={1920}
        height={1080}
        defaultProps={{
          storyboard: VOICED_DIRECTOR_SHOWCASE_16X9,
          patch: DEFAULT_DIRECTOR_SHOWCASE_PATCH,
          audioFile: "sfx/director-showcase.wav",
          showSafeZone: false,
          showSubtitles: Boolean(VOICED_DIRECTOR_SHOWCASE_16X9.showSubtitles),
        }}
      />
      <Composition
        id="MorphHammerShort9x16"
        component={StoryboardComp as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={calcFrames(VOICED_MORPH_HAMMER_SHORT)}
        fps={VOICED_MORPH_HAMMER_SHORT.fps}
        width={1080}
        height={1920}
        defaultProps={{
          storyboard: VOICED_MORPH_HAMMER_SHORT,
          audioFile: "sfx/morph-hammer-short.wav",
          showSafeZone: false,
          showSubtitles: Boolean(VOICED_MORPH_HAMMER_SHORT.showSubtitles),
        }}
      />
      <Composition
        id="MorphHammerReview16x9"
        component={StoryboardComp as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={calcFrames(VOICED_MORPH_HAMMER_REVIEW)}
        fps={VOICED_MORPH_HAMMER_REVIEW.fps}
        width={1920}
        height={1080}
        defaultProps={{
          storyboard: VOICED_MORPH_HAMMER_REVIEW,
          audioFile: "sfx/morph-hammer-review.wav",
          showSafeZone: false,
          showSubtitles: Boolean(VOICED_MORPH_HAMMER_REVIEW.showSubtitles),
        }}
      />
      <Composition
        id="ClaudeWorkflow9x16"
        component={StoryboardComp as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={calcFrames(VOICED_VERTICAL_CREATOR_SHORT)}
        fps={VOICED_VERTICAL_CREATOR_SHORT.fps}
        width={1080}
        height={1920}
        defaultProps={{
          storyboard: VOICED_VERTICAL_CREATOR_SHORT,
          audioFile: "sfx/vertical-short.wav",
          showSafeZone: false,
          showSubtitles: Boolean(VOICED_VERTICAL_CREATOR_SHORT.showSubtitles),
        }}
      />
      <Composition
        id="ClaudeReview16x9"
        component={StoryboardComp as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={calcFrames(VOICED_CLAUDE_CODE_REVIEW)}
        fps={VOICED_CLAUDE_CODE_REVIEW.fps}
        width={1920}
        height={1080}
        defaultProps={{
          storyboard: VOICED_CLAUDE_CODE_REVIEW,
          audioFile: "sfx/claude-review.wav",
          showSafeZone: false,
          showSubtitles: Boolean(VOICED_CLAUDE_CODE_REVIEW.showSubtitles),
        }}
      />
      <Composition
        id="ArenaBenchmark16x9"
        component={StoryboardComp as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={calcFrames(VOICED_MODEL_ARENA_BENCHMARK)}
        fps={VOICED_MODEL_ARENA_BENCHMARK.fps}
        width={1920}
        height={1080}
        defaultProps={{
          storyboard: VOICED_MODEL_ARENA_BENCHMARK,
          audioFile: "sfx/arena-benchmark.wav",
          showSafeZone: false,
          showSubtitles: Boolean(VOICED_MODEL_ARENA_BENCHMARK.showSubtitles),
        }}
      />
      <Composition
        id="ScienceExplainer16x9"
        component={StoryboardComp as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={calcFrames(VOICED_SCIENCE_EXPLAINER_16X9)}
        fps={VOICED_SCIENCE_EXPLAINER_16X9.fps}
        width={1920}
        height={1080}
        defaultProps={{
          storyboard: VOICED_SCIENCE_EXPLAINER_16X9,
          audioFile: "sfx/science-explainer.wav",
          showSafeZone: false,
          showSubtitles: Boolean(VOICED_SCIENCE_EXPLAINER_16X9.showSubtitles),
        }}
      />
      <Composition
        id="BusinessCommentary16x9"
        component={StoryboardComp as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={calcFrames(VOICED_BUSINESS_COMMENTARY_16X9)}
        fps={VOICED_BUSINESS_COMMENTARY_16X9.fps}
        width={1920}
        height={1080}
        defaultProps={{
          storyboard: VOICED_BUSINESS_COMMENTARY_16X9,
          audioFile: "sfx/business-commentary.wav",
          showSafeZone: false,
          showSubtitles: Boolean(VOICED_BUSINESS_COMMENTARY_16X9.showSubtitles),
        }}
      />
      <Composition
        id="ExplainerShort9x16"
        component={StoryboardComp as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={calcFrames(VOICED_EXPLAINER_SHORT_9X16)}
        fps={VOICED_EXPLAINER_SHORT_9X16.fps}
        width={1080}
        height={1920}
        defaultProps={{
          storyboard: VOICED_EXPLAINER_SHORT_9X16,
          audioFile: "sfx/explainer-short.wav",
          showSafeZone: false,
          showSubtitles: Boolean(VOICED_EXPLAINER_SHORT_9X16.showSubtitles),
        }}
      />
    </>
  );
};
