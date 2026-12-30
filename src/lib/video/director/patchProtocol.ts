/**
 * Headless Director Kernel — Non-Destructive Director Override Patch Protocol
 *
 * Strictly isolates AI-authored storyboard specifications from human visual fine-tuning.
 * Keyed by stable semantic IDs (`sceneId`, `waypointId`), never fragile array indices,
 * so AI agents can rewrite copy, reorder scenes, or add beats without wiping human adjustments.
 */

import type { BiomeThemeId, HighlightColor } from "../../core/types";
import type { VideoBgmStyle } from "../audio/voxelBeatEngine";
import type { StoryboardSceneSpec, VoxelVideoStoryboard } from "../catalog";
import type { MorphHammerKind } from "../stage/MorphHammerStage";
import type { CameraRigPreset } from "../stage/VideoCameraRig";
import type { VideoAspectRatio } from "../types";
import type { KinematicWaypoint } from "./kinematics";

export interface CursorWaypointOverride {
  xPercent?: number;
  yPercent?: number;
  /** Relative midpoint bend offset in stage percentage units [dxPercent, dyPercent]. */
  apexOffset?: [number, number];
  label?: string;
}

export interface CameraRigOffset {
  /** Horizontal offset in logical stage pixels (-600..600). */
  x?: number;
  /** Vertical offset in logical stage pixels (-600..600). */
  y?: number;
  /** Multiplicative zoom factor (0.6..1.8). */
  scale?: number;
  /** 3D pitch offset in degrees (-35..35). */
  rotateX?: number;
  /** 3D yaw offset in degrees (-35..35). */
  rotateY?: number;
  /** 2D roll offset in degrees (-25..25). */
  rotateZ?: number;
}

export interface SceneLoupeOverride {
  enabled: boolean;
  /** Target center X in stage percentage (0..100). */
  xPercent: number;
  /** Target center Y in stage percentage (0..100). */
  yPercent: number;
  /** Loupe diameter in logical pixels (default 280). */
  size?: number;
  label?: string;
  accent?: HighlightColor;
}

export interface DirectorCursorActorSpec {
  id: string;
  variant?: "pointer" | "sword" | "gauntlet" | "wand";
  waypoints: Array<KinematicWaypoint & { id: string }>;
}

export interface SceneDirectorOverride {
  /** Non-destructive duration trim/extension in frames. */
  durationFrames?: number;
  /** Override camera rig preset for this scene. */
  cameraPreset?: CameraRigPreset;
  /** Continuous 3D/2D camera framing offset layered on top of the scene rig. */
  rigOffset?: CameraRigOffset;
  /** Outgoing MorphHammer handoff kind override. */
  morphHammerKind?: MorphHammerKind;
  /** Optional interactive SpotlightLoupe injected over this scene at exact stage % coordinates. */
  focusLoupe?: SceneLoupeOverride;
  /** Override spoken subtitle / voiceover caption without editing base storyboard. */
  voiceover?: string;
  /** Keyed by stable waypoint ID (e.g. "wp-0", "wp-send"). */
  cursorWaypoints?: Record<string, CursorWaypointOverride>;
  /** Optional director-injected custom cursor choreography track on any scene! */
  customCursor?: DirectorCursorActorSpec;
  /** Relative scene SFX gain multiplier (0..1.5, 0 = mute scene cues). */
  sfxGain?: number;
}

export interface DirectorPatchSpec {
  schemaVersion: 1;
  storyboardId: string;
  updatedAt?: string;
  globalOverrides?: {
    aspectRatio?: VideoAspectRatio;
    theme?: BiomeThemeId;
    cameraMode?: "world-3d" | "morph-hammer" | "sequence";
    showPresenter?: boolean;
    showSubtitles?: boolean;
    bgmStyle?: VideoBgmStyle;
    bgmVolume?: number;
    /** Non-destructive timeline In/Out range markers (inclusive frame indices). */
    inFrame?: number;
    outFrame?: number;
  };
  /** Keyed by stable `StoryboardSceneSpec.id`. */
  sceneOverrides: Record<string, SceneDirectorOverride>;
}

export function createEmptyDirectorPatch(storyboardId: string): DirectorPatchSpec {
  return {
    schemaVersion: 1,
    storyboardId,
    sceneOverrides: {},
  };
}

export function hasActiveDirectorOverrides(patch?: DirectorPatchSpec | null): boolean {
  if (!patch) return false;
  if (patch.globalOverrides && Object.values(patch.globalOverrides).some((v) => v !== undefined)) {
    return true;
  }
  return Object.values(patch.sceneOverrides ?? {}).some((sc) =>
    Object.values(sc).some((v) => {
      if (v === undefined) return false;
      if (typeof v === "object" && v !== null) return Object.keys(v).length > 0;
      return true;
    })
  );
}

/**
 * Resolves a base `VoxelVideoStoryboard` + `DirectorPatchSpec` into an effective storyboard
 * without mutating either input. Any orphaned scene IDs in `patch` are preserved in the patch
 * file (never silently deleted) and reported via `findOrphanedPatchTargets`.
 */
export function applyDirectorPatch(
  base: VoxelVideoStoryboard,
  patch?: DirectorPatchSpec | null
): VoxelVideoStoryboard {
  if (!patch) return base;

  const g = patch.globalOverrides ?? {};
  const nextScenes: StoryboardSceneSpec[] = base.scenes.map((scene) => {
    const ov = patch.sceneOverrides?.[scene.id];
    if (!ov) return scene;

    const nextHammer =
      ov.morphHammerKind !== undefined
        ? {
            ...(scene.morphHammer ?? { kind: ov.morphHammerKind }),
            kind: ov.morphHammerKind,
          }
        : scene.morphHammer;

    return {
      ...scene,
      durationFrames:
        ov.durationFrames !== undefined
          ? Math.max(12, Math.round(ov.durationFrames))
          : scene.durationFrames,
      camera: ov.cameraPreset ?? scene.camera,
      morphHammer: nextHammer,
      voiceover: ov.voiceover !== undefined ? ov.voiceover : scene.voiceover,
    };
  });

  return {
    ...base,
    aspectRatio: g.aspectRatio ?? base.aspectRatio,
    theme: g.theme ?? base.theme,
    cameraMode: g.cameraMode ?? base.cameraMode,
    showSubtitles: g.showSubtitles ?? base.showSubtitles,
    presenter: base.presenter
      ? {
          ...base.presenter,
          enabled: g.showPresenter ?? base.presenter.enabled,
        }
      : base.presenter,
    audio:
      g.bgmStyle !== undefined || g.bgmVolume !== undefined
        ? {
            ...base.audio,
            bgmStyle: g.bgmStyle ?? base.audio?.bgmStyle,
            bgmVolume: g.bgmVolume ?? base.audio?.bgmVolume,
          }
        : base.audio,
    scenes: nextScenes,
  };
}

export type DirectorPatchMutation =
  | {
      type: "set-global";
      payload: Partial<NonNullable<DirectorPatchSpec["globalOverrides"]>>;
    }
  | {
      type: "set-scene";
      sceneId: string;
      payload: Partial<SceneDirectorOverride>;
    }
  | {
      type: "set-waypoint";
      sceneId: string;
      waypointId: string;
      payload: CursorWaypointOverride;
    }
  | {
      type: "reset-waypoint";
      sceneId: string;
      waypointId: string;
    }
  | {
      type: "reset-scene";
      sceneId: string;
    }
  | {
      type: "reset-all";
    };

/**
 * Pure immutable reducer applying a single fine-tuning mutation onto a `DirectorPatchSpec`,
 * returning both the new patch and a concise human-readable audit summary for TakeHistory.
 */
export function mutateDirectorPatch(
  current: DirectorPatchSpec,
  mutation: DirectorPatchMutation
): { patch: DirectorPatchSpec; summary: string } {
  const next: DirectorPatchSpec = JSON.parse(JSON.stringify(current));
  next.updatedAt = new Date().toISOString();

  switch (mutation.type) {
    case "set-global": {
      next.globalOverrides = {
        ...(next.globalOverrides ?? {}),
        ...mutation.payload,
      };
      const keys = Object.keys(mutation.payload).join(", ");
      return { patch: next, summary: `更新全局导演参数 (${keys})` };
    }
    case "set-scene": {
      const prev = next.sceneOverrides[mutation.sceneId] ?? {};
      next.sceneOverrides[mutation.sceneId] = {
        ...prev,
        ...mutation.payload,
        rigOffset:
          mutation.payload.rigOffset !== undefined
            ? { ...(prev.rigOffset ?? {}), ...mutation.payload.rigOffset }
            : prev.rigOffset,
      };
      const keys = Object.keys(mutation.payload).join(", ");
      return { patch: next, summary: `精修分镜 [${mutation.sceneId}] · ${keys}` };
    }
    case "set-waypoint": {
      const prevScene = next.sceneOverrides[mutation.sceneId] ?? {};
      const prevWps = prevScene.cursorWaypoints ?? {};
      const mergedWp: CursorWaypointOverride = {
        ...(prevWps[mutation.waypointId] ?? {}),
        ...mutation.payload,
      };
      next.sceneOverrides[mutation.sceneId] = {
        ...prevScene,
        cursorWaypoints: {
          ...prevWps,
          [mutation.waypointId]: mergedWp,
        },
      };
      return {
        patch: next,
        summary: `调整轨迹锚点 [${mutation.sceneId}/${mutation.waypointId}]`,
      };
    }
    case "reset-waypoint": {
      const prevScene = next.sceneOverrides[mutation.sceneId];
      if (prevScene?.cursorWaypoints) {
        delete prevScene.cursorWaypoints[mutation.waypointId];
        if (Object.keys(prevScene.cursorWaypoints).length === 0) {
          delete prevScene.cursorWaypoints;
        }
      }
      return {
        patch: next,
        summary: `重置轨迹锚点 [${mutation.sceneId}/${mutation.waypointId}]`,
      };
    }
    case "reset-scene": {
      delete next.sceneOverrides[mutation.sceneId];
      return { patch: next, summary: `恢复分镜 [${mutation.sceneId}] 默认参数` };
    }
    case "reset-all": {
      return {
        patch: createEmptyDirectorPatch(current.storyboardId),
        summary: "清空全部手动精修补丁，恢复 AI 基线",
      };
    }
  }
}

/**
 * Generates a compact human-override manifest that AI coding agents can read before modifying
 * a storyboard so they preserve human-tuned scene IDs and waypoint anchors.
 */
export function summarizeDirectorPatch(
  base: VoxelVideoStoryboard,
  patch?: DirectorPatchSpec | null
): string[] {
  if (!patch || !hasActiveDirectorOverrides(patch)) return [];
  const lines: string[] = [];
  const g = patch.globalOverrides;
  if (g) {
    if (g.aspectRatio) lines.push(`全局画幅覆盖: ${g.aspectRatio}`);
    if (g.theme) lines.push(`全局主题覆盖: ${g.theme}`);
    if (g.cameraMode) lines.push(`全局导演机位: ${g.cameraMode}`);
    if (g.bgmStyle) lines.push(`全局配乐覆盖: ${g.bgmStyle}`);
    if (g.inFrame !== undefined || g.outFrame !== undefined) {
      lines.push(`审片区间 I/O: [${g.inFrame ?? 0} .. ${g.outFrame ?? "END"}]`);
    }
  }

  const baseSceneIds = new Set(base.scenes.map((s) => s.id));
  for (const [sceneId, ov] of Object.entries(patch.sceneOverrides)) {
    const missing = !baseSceneIds.has(sceneId) ? " (⚠ 基线未匹配此 ID，已保护留存)" : "";
    const parts: string[] = [];
    if (ov.durationFrames !== undefined) parts.push(`时长=${ov.durationFrames}f`);
    if (ov.cameraPreset) parts.push(`运镜=${ov.cameraPreset}`);
    if (ov.morphHammerKind) parts.push(`视觉锤=${ov.morphHammerKind}`);
    if (ov.rigOffset && Object.keys(ov.rigOffset).length > 0) {
      const r = ov.rigOffset;
      parts.push(
        `3D机位偏置(x:${r.x ?? 0}, y:${r.y ?? 0}, s:${(r.scale ?? 1).toFixed(2)}, rx:${r.rotateX ?? 0}°, ry:${r.rotateY ?? 0}°)`
      );
    }
    if (ov.focusLoupe?.enabled) {
      parts.push(
        `聚光放大镜(${ov.focusLoupe.xPercent.toFixed(1)}%, ${ov.focusLoupe.yPercent.toFixed(1)}%)`
      );
    }
    if (ov.customCursor) {
      parts.push(`自定义导演指针(${ov.customCursor.waypoints.length} 锚点)`);
    }
    const wpCount = Object.keys(ov.cursorWaypoints ?? {}).length;
    if (wpCount > 0) parts.push(`手调轨迹点×${wpCount}`);
    if (ov.sfxGain !== undefined) parts.push(`SFX增益=${Math.round(ov.sfxGain * 100)}%`);
    if (parts.length > 0) {
      lines.push(`分镜 [${sceneId}]${missing}: ${parts.join(" · ")}`);
    }
  }

  return lines;
}
