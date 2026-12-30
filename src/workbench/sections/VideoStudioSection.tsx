import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_DIRECTOR_SHOWCASE_PATCH,
  McStoneButton,
  PixelBadge,
  PixelCardFrame,
  PixelInput,
  SegmentedControl,
  StoryboardPlayer,
  VOXEL_VIDEO_CATALOG,
  VOXEL_VIDEO_PRESETS,
  applyDirectorPatch,
  commitTakeSnapshot,
  computeSoundtrackEnvelopes,
  computeTakeHash,
  createEmptyDirectorPatch,
  createTakeLedger,
  extractStoryboardAudioCues,
  formatTakeBadge,
  formatTimecode,
  mixStoryboardSoundtrackToWav,
  mutateDirectorPatch,
  restoreTakeFromLedger,
  useMcUi,
  usePixelToast,
  validateStoryboard,
  type BiomeThemeId,
  type CameraRigOffset,
  type CursorWaypointOverride,
  type DirectorPatchMutation,
  type DirectorPatchSpec,
  type KinematicWaypoint,
  type SemanticTargetDiagnostic,
  type StagePinIssue,
  type StageSelectionBox,
  type TakeLedger,
  type TakeSnapshot,
  type VideoAspectRatio,
  type VoxelVideoStoryboard,
} from "../../lib";
import { CodeSnippetBox } from "../CodeSnippetBox";
import { SectionHeader } from "../SectionHeader";
import { DirectorExportModal } from "../director/DirectorExportModal";
import { MultiTrackTimeline, type SceneTimelineSpan } from "../director/MultiTrackTimeline";
import { StageDirectManipulator, type StageInteractionMode } from "../director/StageDirectManipulator";
import { StagePinAndTakePanel } from "../director/StagePinAndTakePanel";
import {
  clearLiveDemoSync,
  readLiveDemoSync,
  subscribeLiveDemoSync,
  type LiveDemoSyncPayload,
} from "../../studio/liveDemoSync";

type PresetKey =
  | "director-showcase"
  | "science-explainer"
  | "business-commentary"
  | "explainer-short"
  | "morph-hammer-review"
  | "morph-hammer-short"
  | "claude-review"
  | "arena-benchmark"
  | "vertical-short";

interface VoicedDemoShowcase {
  id: string;
  title: string;
  tag: string;
  aspect: "16:9" | "9:16";
  mode: string;
  bgm: string;
  duration: string;
  mp4: string;
  poster: string;
  summary: string;
}

const VOICED_DEMO_SHOWCASES: VoicedDemoShowcase[] = [
  {
    id: "director-showcase-demo",
    title: "人机协同导演台实测 · 为什么 AI 视频不能一锤子买卖",
    tag: "16:9 导演内核实测",
    aspect: "16:9",
    mode: "morph-hammer",
    bgm: "tech-pulse 120 BPM",
    duration: "35.4s",
    mp4: "/demos/00-director-showcase-16x9.mp4",
    poster: "/demos/00-director-showcase-16x9.jpg",
    summary:
      "上下文注入 → 非破坏性补丁 + 二阶摆锤抓手轨迹 → DOM 语义帧钉返修卷宗 → 零 FFmpeg 双擎自愈封装 → 3D 交付效率柱阵 + IndexTTS2 实录配音",
  },
  {
    id: "science-gpu",
    title: "硬核科技科普 · GPU 算力与显存墙",
    tag: "16:9 暗夜视觉锤",
    aspect: "16:9",
    mode: "morph-hammer",
    bgm: "tech-pulse 120 BPM",
    duration: "37.7s",
    mp4: "/demos/01-science-gpu-16x9.mp4",
    poster: "/demos/01-science-gpu-16x9.jpg",
    summary: "3D 四层架构解剖爆炸 → 算力损耗漏斗 → 加速飞轮 → 四象限矩阵 → 3D 吞吐柱阵 + IndexTTS2 解说",
  },
  {
    id: "business-moat",
    title: "商业与历史深度解说 · 增长护城河",
    tag: "16:9 羊皮纸一镜到底",
    aspect: "16:9",
    mode: "world-3d",
    bgm: "editorial-groove 114 BPM",
    duration: "35.7s",
    mp4: "/demos/02-business-moat-16x9.mp4",
    poster: "/demos/02-business-moat-16x9.jpg",
    summary: "像素卷宗线索连线板 → 13 年时代演进长轴 → 竞争四象限 → 复利飞轮 → 3D 留存柱阵 + IndexTTS2 解说",
  },
  {
    id: "explainer-flywheel",
    title: "全领域爆款科普 · 飞轮效应（竖屏）",
    tag: "9:16 羊皮纸视觉锤",
    aspect: "9:16",
    mode: "morph-hammer",
    bgm: "editorial-groove 114 BPM",
    duration: "28.1s",
    mp4: "/demos/03-explainer-flywheel-9x16.mp4",
    poster: "/demos/03-explainer-flywheel-9x16.jpg",
    summary: "竖屏原生编排：卷宗档案 → 3D 三层解剖 → 机械飞轮 → 留存漏斗 → 体素块原地长高为真 3D 柱阵",
  },
  {
    id: "ai-review",
    title: "AI 深度评测 · Claude Code（横屏）",
    tag: "16:9 暗夜视觉锤",
    aspect: "16:9",
    mode: "morph-hammer",
    bgm: "tech-pulse 120 BPM",
    duration: "32.8s",
    mp4: "/demos/04-ai-review-morph-16x9.mp4",
    poster: "/demos/04-ai-review-morph-16x9.jpg",
    summary: "Skill 装备槽 → 黑曜石终端 CLI → IDE 自动巡航补丁 → 红石自愈电路 → 3D 实测柱阵",
  },
  {
    id: "ai-workflow",
    title: "AI 高手工作流（竖屏）",
    tag: "9:16 羊皮纸视觉锤",
    aspect: "9:16",
    mode: "morph-hammer",
    bgm: "editorial-groove 114 BPM",
    duration: "30.0s",
    mp4: "/demos/05-ai-workflow-morph-9x16.mp4",
    poster: "/demos/05-ai-workflow-morph-9x16.jpg",
    summary: "500 字小作文 vs Skill 装备槽 → 终端修复 → IDE 补丁 → 红石自愈 → 3D 通过率柱阵",
  },
];

const STUDIO_THEMES: Array<{ value: BiomeThemeId; label: string }> = [
  { value: "dawn", label: "☾ 通用晨光" },
  { value: "hidden", label: "☾ 紫金秘境" },
  { value: "parchment", label: "☀ 羊皮纸" },
  { value: "sandstone", label: "☀ 晴昼砂岩" },
];

interface PerPresetWorkspaceState {
  patch: DirectorPatchSpec;
  ledger: TakeLedger;
  pins: StagePinIssue[];
}

const STORAGE_PREFIX = "voxel-director-ws-v1:";

function loadWorkspaceState(storyboard: VoxelVideoStoryboard): PerPresetWorkspaceState {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_PREFIX + storyboard.id);
      if (raw) {
        const parsed = JSON.parse(raw) as PerPresetWorkspaceState;
        if (parsed?.patch && parsed?.ledger?.takes?.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupted local storage
    }
  }
  const patch =
    storyboard.id === "director-showcase"
      ? (JSON.parse(JSON.stringify(DEFAULT_DIRECTOR_SHOWCASE_PATCH)) as DirectorPatchSpec)
      : createEmptyDirectorPatch(storyboard.id);
  return {
    patch,
    ledger: createTakeLedger(storyboard, patch),
    pins: [],
  };
}

interface VoiceManifestData {
  presets?: Record<
    string,
    {
      scenes?: Array<{ id: string; durationFrames: number }>;
    }
  >;
}

export const VideoStudioSection: React.FC = () => {
  const { playSound, resolveAsset } = useMcUi();
  const { push } = usePixelToast();

  const [demoId, setDemoId] = useState<string>(VOICED_DEMO_SHOWCASES[0].id);
  const [presetKey, setPresetKey] = useState<PresetKey>("director-showcase");
  const [liveStudioDoc, setLiveStudioDoc] = useState<LiveDemoSyncPayload | null>(() =>
    readLiveDemoSync()
  );
  const [useLiveStudioFeed, setUseLiveStudioFeed] = useState<boolean>(() =>
    Boolean(readLiveDemoSync())
  );
  const [voiceManifest, setVoiceManifest] = useState<VoiceManifestData | null>(null);
  const rawPresetStoryboard: VoxelVideoStoryboard = VOXEL_VIDEO_PRESETS[presetKey];

  // Apply live VoxelCut Studio feed when active, otherwise frame-exact IndexTTS2 manifest durations
  const baseStoryboard = useMemo<VoxelVideoStoryboard>(() => {
    if (useLiveStudioFeed && liveStudioDoc) {
      return liveStudioDoc.storyboard;
    }
    const entry = voiceManifest?.presets?.[rawPresetStoryboard.id];
    if (!entry?.scenes?.length) return rawPresetStoryboard;
    const map = new Map(entry.scenes.map((s) => [s.id, s.durationFrames]));
    return {
      ...rawPresetStoryboard,
      scenes: rawPresetStoryboard.scenes.map((sc) => {
        const locked = map.get(sc.id);
        return locked && locked > 0 ? { ...sc, durationFrames: locked } : sc;
      }),
    };
  }, [useLiveStudioFeed, liveStudioDoc, rawPresetStoryboard, voiceManifest]);

  const [wsState, setWsState] = useState<PerPresetWorkspaceState>(() => {
    const synced = readLiveDemoSync();
    if (synced) {
      return { patch: synced.patch, ledger: synced.ledger, pins: synced.pins };
    }
    return loadWorkspaceState(VOXEL_VIDEO_PRESETS["director-showcase"]);
  });
  const [sceneWaypoints, setSceneWaypoints] = useState<Record<string, KinematicWaypoint[]>>({});
  const [selectedSegmentIdx, setSelectedSegmentIdx] = useState(0);
  const [interactionMode, setInteractionMode] = useState<StageInteractionMode>("preview");
  const [pendingPinDraft, setPendingPinDraft] = useState<{
    box: StageSelectionBox;
    semantic: SemanticTargetDiagnostic;
    note: string;
  } | null>(null);
  const [compareTake, setCompareTake] = useState<TakeSnapshot | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [studioOnline, setStudioOnline] = useState(false);

  const [showSafeZone, setShowSafeZone] = useState(false);
  const [liveAudio, setLiveAudio] = useState(false);
  const [masterVoiceTrackOn, setMasterVoiceTrackOn] = useState(false);
  const masterAudioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [frame, setFrame] = useState(0);
  const [speed, setSpeed] = useState<"1" | "0.5">("1");
  const [catalogFilter, setCatalogFilter] = useState<"all" | "explainer" | "agent" | "benchmark" | "creator">("all");

  const activeDemo =
    VOICED_DEMO_SHOWCASES.find((d) => d.id === demoId) ?? VOICED_DEMO_SHOWCASES[0];

  const { patch, ledger, pins } = wsState;
  const headTake = ledger.takes[ledger.takes.length - 1];

  // Probe local `pnpm studio` (`director_studio.mjs`) & load IndexTTS2 frame-sync manifest on mount
  useEffect(() => {
    let cancelled = false;
    fetch("/api/director/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.online) setStudioOnline(true);
      })
      .catch(() => {
        // running as pure static web page (vite dev or GitHub Pages)
      });
    fetch(resolveAsset("/voiceovers/manifest.json"), { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => {
        if (!cancelled && m?.presets) setVoiceManifest(m as VoiceManifestData);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [resolveAsset]);

  // Real-time cross-tab & storage sync from VoxelCut Standalone NLE Studio (`/?studio=1`)
  useEffect(() => {
    return subscribeLiveDemoSync((incoming) => {
      if (!incoming) {
        setLiveStudioDoc(null);
        setUseLiveStudioFeed(false);
        setWsState(loadWorkspaceState(VOXEL_VIDEO_PRESETS[presetKey]));
        return;
      }
      setLiveStudioDoc(incoming);
      setUseLiveStudioFeed(true);
      setWsState({
        patch: incoming.patch,
        ledger: incoming.ledger,
        pins: incoming.pins,
      });
      const nextEffective = applyDirectorPatch(incoming.storyboard, incoming.patch);
      const nextTotal = Math.max(
        1,
        nextEffective.scenes.reduce((s, sc) => s + Math.max(1, sc.durationFrames), 0)
      );
      setFrame((f) => (f >= nextTotal ? Math.max(0, nextTotal - 1) : f));
    });
  }, [presetKey]);

  // Persist non-destructive patch, Take history, and Stage-Pins to localStorage (and sync to local studio if online)
  const persistWorkspace = useCallback(
    (next: PerPresetWorkspaceState, presetId: string) => {
      setWsState(next);
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(STORAGE_PREFIX + presetId, JSON.stringify(next));
        } catch {
          // quota exceeded fallback ignored
        }
      }
      if (studioOnline) {
        fetch("/api/director/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ presetId, state: next }),
        }).catch(() => undefined);
      }
    },
    [studioOnline]
  );

  const effectiveStoryboard = useMemo(
    () => applyDirectorPatch(baseStoryboard, patch),
    [baseStoryboard, patch]
  );

  const aspectRatio = effectiveStoryboard.aspectRatio;
  const stageTheme = effectiveStoryboard.theme;
  const cameraMode = effectiveStoryboard.cameraMode ?? "world-3d";
  const showPresenter = Boolean(effectiveStoryboard.presenter?.enabled);
  const showSubtitles = Boolean(effectiveStoryboard.showSubtitles);
  const inFrame = patch.globalOverrides?.inFrame;
  const outFrame = patch.globalOverrides?.outFrame;

  const fps = effectiveStoryboard.fps || 30;
  const totalFrames = useMemo(
    () => effectiveStoryboard.scenes.reduce((sum, s) => sum + Math.max(1, s.durationFrames), 0),
    [effectiveStoryboard]
  );

  const audioCues = useMemo(
    () => extractStoryboardAudioCues(baseStoryboard, patch),
    [baseStoryboard, patch]
  );
  const envelopes = useMemo(
    () => computeSoundtrackEnvelopes(baseStoryboard, { patch, bucketCount: 160 }),
    [baseStoryboard, patch]
  );
  const issues = useMemo(() => validateStoryboard(effectiveStoryboard), [effectiveStoryboard]);

  const sceneSpans = useMemo<SceneTimelineSpan[]>(() => {
    let cursor = 0;
    return effectiveStoryboard.scenes.map((sc, index) => {
      const dur = Math.max(1, sc.durationFrames);
      const start = cursor;
      cursor += dur;
      return {
        id: sc.id,
        index,
        label: sc.label ?? sc.type,
        type: sc.type,
        start,
        end: cursor,
        durationFrames: dur,
        hasVoiceover: Boolean(sc.voiceover),
        cameraPreset: sc.camera ?? "static",
        hammerKind: sc.morphHammer?.kind,
      };
    });
  }, [effectiveStoryboard]);

  const activeSceneMeta =
    sceneSpans.find((s) => frame >= s.start && frame < s.end) ?? sceneSpans[0];
  const localFrameInScene = Math.max(0, frame - (activeSceneMeta?.start ?? 0));

  const applyPatchMutation = useCallback(
    (mutation: DirectorPatchMutation, commitTake = true) => {
      const { patch: nextPatch, summary } = mutateDirectorPatch(wsState.patch, mutation);
      if (!commitTake) {
        setWsState((prev) => ({ ...prev, patch: nextPatch }));
        return;
      }
      const { ledger: nextLedger } = commitTakeSnapshot(
        wsState.ledger,
        baseStoryboard,
        nextPatch,
        { label: summary, source: "human" }
      );
      persistWorkspace({ ...wsState, patch: nextPatch, ledger: nextLedger }, baseStoryboard.id);
    },
    [wsState, baseStoryboard, persistWorkspace]
  );

  const handleReportSceneWaypoints = useCallback(
    (sceneId: string, waypoints: KinematicWaypoint[]) => {
      setSceneWaypoints((prev) => {
        const existing = prev[sceneId];
        if (existing && JSON.stringify(existing) === JSON.stringify(waypoints)) return prev;
        return { ...prev, [sceneId]: waypoints };
      });
    },
    []
  );

  // Keep baseline T01 takeHash synchronized once async voiceover manifest durations arrive
  useEffect(() => {
    if (!voiceManifest) return;
    setWsState((prev) => {
      if (prev.ledger.takes.length === 1 && prev.ledger.takes[0].source === "baseline") {
        const expectedHash = computeTakeHash(baseStoryboard, prev.patch);
        if (prev.ledger.takes[0].takeHash !== expectedHash) {
          return {
            ...prev,
            ledger: {
              ...prev.ledger,
              takes: [
                {
                  ...prev.ledger.takes[0],
                  takeHash: expectedHash,
                  storyboard: JSON.parse(JSON.stringify(baseStoryboard)),
                },
              ],
            },
          };
        }
      }
      return prev;
    });
  }, [voiceManifest, baseStoryboard]);
  // Sync optional mastered IndexTTS2 voiceover + BGM WAV (`/sfx/<presetId>.wav`) to playhead
  useEffect(() => {
    const el = masterAudioRef.current;
    if (!el) return;
    if (!masterVoiceTrackOn || !playing) {
      el.pause();
      return;
    }
    el.playbackRate = Number(speed);
    const targetSec = frame / fps;
    if (Math.abs(el.currentTime - targetSec) > 0.28) {
      el.currentTime = targetSec;
    }
    el.play().catch(() => undefined);
  }, [masterVoiceTrackOn, playing, speed, presetKey, fps, frame]);
  // Deterministic preview clock respecting I/O loop range & spatial stereo audio cues
  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let lastNow = performance.now();
    const loopStart = inFrame ?? 0;
    const loopEnd = outFrame !== undefined ? Math.min(totalFrames - 1, outFrame) : totalFrames - 1;
    const spanLen = Math.max(1, loopEnd - loopStart + 1);
    let acc = Math.max(loopStart, Math.min(loopEnd, frame));

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;
      const prevF = Math.floor(acc);
      acc = loopStart + (((acc - loopStart) + dt * fps * Number(speed)) % spanLen);
      const nextF = Math.floor(acc);
      if (nextF !== prevF) {
        setFrame(nextF);
        if (liveAudio) {
          for (const cue of audioCues) {
            if (
              (nextF > prevF && cue.frame > prevF && cue.frame <= nextF) ||
              (nextF < prevF && (cue.frame > prevF || cue.frame <= nextF))
            ) {
              playSound(cue.sound, cue.channel);
            }
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, fps, speed, totalFrames, inFrame, outFrame, liveAudio, audioCues, playSound]);

  // NLE Keyboard Shortcuts (when focus is not inside text input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setPlaying(false);
        setFrame((f) => Math.max(0, f - (e.shiftKey ? 10 : 1)));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setPlaying(false);
        setFrame((f) => Math.min(totalFrames - 1, f + (e.shiftKey ? 10 : 1)));
      } else if (e.key === "i" || e.key === "I" || e.key === "[") {
        applyPatchMutation({ type: "set-global", payload: { inFrame: frame } });
      } else if (e.key === "o" || e.key === "O" || e.key === "]") {
        applyPatchMutation({ type: "set-global", payload: { outFrame: frame } });
      } else if (e.key === "x" || e.key === "X") {
        applyPatchMutation({
          type: "set-global",
          payload: { inFrame: undefined, outFrame: undefined },
        });
      } else if (e.key === "e" || e.key === "E") {
        setPlaying(false);
        setExportModalOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [frame, totalFrames, applyPatchMutation]);

  const switchPreset = (key: PresetKey) => {
    const nextStory = VOXEL_VIDEO_PRESETS[key];
    setUseLiveStudioFeed(false);
    setPresetKey(key);
    setWsState(loadWorkspaceState(nextStory));
    setSceneWaypoints({});
    setCompareTake(null);
    setPendingPinDraft(null);
    setFrame(0);
    setPlaying(true);
    playSound("quest_pop");
  };

  const handleDownloadWav = () => {
    const durationSec = totalFrames / fps;
    const wavBytes = mixStoryboardSoundtrackToWav(baseStoryboard, {
      patch,
      durationSec,
      bgmVolume: 0.62,
      uiVolume: 0.6,
      sfxVolume: 0.86,
    });
    const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${effectiveStoryboard.id}-${formatTakeBadge(headTake.takeNumber)}-soundtrack.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    playSound("achievement_chime");
    push({
      variant: "standard",
      title: `已导出立体声配乐：${effectiveStoryboard.id}-${formatTakeBadge(headTake.takeNumber)}-soundtrack.wav`,
      subtitle: `动感 BGM + 速度包络空间声像 ${audioCues.length} 枚拟音 · ${durationSec.toFixed(1)}s`,
      durationMs: 3000,
    });
  };

  const handleCopyJson = async () => {
    const text = JSON.stringify(effectiveStoryboard, null, 2);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored
    }
    playSound("toggle_on");
    push({
      variant: "standard",
      title: `已复制有效分镜 JSON (${formatTakeBadge(headTake.takeNumber)} · ${headTake.takeHash.slice(0, 6)})`,
      subtitle: "包含非破坏性精修结果，可直接交给 AI 或喂给 render_video.mjs",
      durationMs: 2600,
    });
  };

  const handleInjectCustomCursor = (sceneId: string) => {
    const span = sceneSpans.find((s) => s.id === sceneId);
    const dur = span?.durationFrames ?? 90;
    setPlaying(false);
    setInteractionMode("spline");
    applyPatchMutation({
      type: "set-scene",
      sceneId,
      payload: {
        customCursor: {
          id: `director-cursor-${sceneId}`,
          variant: "pointer",
          waypoints: [
            { id: "wp-0", frame: 8, xPercent: 22, yPercent: 68 },
            {
              id: "wp-1",
              frame: Math.min(dur - 12, 46),
              xPercent: 68,
              yPercent: 42,
              click: true,
              label: "关键焦点",
              accent: "gold",
            },
          ],
        },
      },
    });
    push({
      variant: "standard",
      title: "已注入可拖拽运动学指针",
      subtitle: "直接在舞台上拖动绿色起点、紫色弧度菱形与金色点击落点即可微调曲线",
      durationMs: 3000,
    });
  };

  const handleSavePinDraft = () => {
    if (!pendingPinDraft || !pendingPinDraft.note.trim() || !activeSceneMeta) return;
    const newPin: StagePinIssue = {
      id: `pin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      takeNumber: headTake.takeNumber,
      takeHash: headTake.takeHash,
      storyboardId: baseStoryboard.id,
      frame,
      fps,
      timecode: formatTimecode(frame, fps),
      sceneId: activeSceneMeta.id,
      sceneType: activeSceneMeta.type,
      sceneIndex: activeSceneMeta.index,
      localFrame: localFrameInScene,
      box: pendingPinDraft.box,
      note: pendingPinDraft.note.trim(),
      semantic: pendingPinDraft.semantic,
      createdAt: new Date().toISOString(),
    };
    persistWorkspace(
      { ...wsState, pins: [...wsState.pins, newPin] },
      baseStoryboard.id
    );
    setPendingPinDraft(null);
    playSound("click");
    push({
      variant: "standard",
      title: `已锚定语义帧钉 @ ${newPin.timecode}`,
      subtitle: newPin.semantic.breadcrumb,
      durationMs: 2600,
    });
  };

  const activeSceneWaypoints =
    patch.sceneOverrides[activeSceneMeta?.id ?? ""]?.customCursor?.waypoints ??
    sceneWaypoints[activeSceneMeta?.id ?? ""] ??
    [];

  const renderCmd = `# 1) 启动本机零依赖导演工作站服务（支持网页端直出 MP4 与自动落盘留版）
pnpm studio

# 2) 通用开源命令行直出（有 FFmpeg 自动走 H.265，无 FFmpeg 自动走 Chrome WebCodecs + 纯 TS MIT MP4 封装器！）
node scripts/render_video.mjs --preset ${presetKey} --confirm ${headTake.takeHash} --out out/${presetKey}-${formatTakeBadge(headTake.takeNumber)}.mp4

# 3) （可选）IndexTTS2 声画同步配音 + Remotion 显卡硬件编码直出
node scripts/synthesize_voiceover.mjs --presets ${presetKey}
pnpm --dir remotion-studio exec remotion render ScienceExplainer16x9 ../out/${presetKey}.mp4 --codec h265`;

  const filteredCatalog = VOXEL_VIDEO_CATALOG.filter(
    (entry) => catalogFilter === "all" || entry.category === catalogFilter
  );

  return (
    <div className="wb-stack" style={{ gap: 22 }}>
      <SectionHeader
        icon="social_video_clapper"
        eyebrow="11 · VIDEO MOTION & DIRECTOR WORKSTATION · v4.2"
        title="全领域视频演绎与有声成片展示工坊"
        description="本页为 VoxelMC UI 组件库内置的 21 套象形母版与 6 条实录有声成片 Demo 展示页。需要新建/导入自己的分镜工程、实时修改文案与数据、一键配音或剪辑导出成片，请进入下方独立全屏剪辑台。"
        badgeText="21 ARCHETYPES · DEMO GALLERY"
      />

      {/* Dedicated Standalone Full-Screen Editing Studio Entry Banner */}
      <PixelCardFrame mode="gilded">
        <div
          className="wb-row"
          style={{
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 4, maxWidth: 680 }}>
            <div style={{ fontWeight: 900, fontSize: 15, color: "var(--mc-accent)" }}>
              ✦ VoxelCut 独立全屏视频剪辑台（给创作者与开源用户独立使用）
            </div>
            <div style={{ fontSize: 12.5, color: "var(--mc-text-secondary)", lineHeight: 1.55 }}>
              脱离组件库文档目录，独占 100% 屏幕的专业四栏非编工作台：支持新建空白工程或克隆模板、自由增删排序 21 套分镜母版、在右侧表单实时改标题/数据/代码/口播词（修改内容通过跨标签页总线零延迟实时同步回本演示画面）、一键调用 IndexTTS2 配音锁帧与双擎直出 MP4。
            </div>
          </div>
          <div className="wb-row" style={{ gap: 8, flexWrap: "wrap" }}>
            <McStoneButton
              size="md"
              variant="emerald"
              leftIcon="play"
              label="并排新开独立剪辑台 (实时联动) ↗"
              onClick={() => {
                window.open(`${import.meta.env.BASE_URL}?studio=1`, "_blank");
              }}
            />
            <McStoneButton
              size="md"
              variant="gold"
              label="本页进入全屏剪辑台"
              onClick={() => {
                window.location.href = `${import.meta.env.BASE_URL}?studio=1`;
              }}
            />
          </div>
        </div>
      </PixelCardFrame>

      {/* 5 Finished Voiced Demo Video Theater */}
      <PixelCardFrame
        mode="gilded"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontWeight: 900, fontSize: 14 }}>
              🎬 有声成品样片放映厅（IndexTTS2 口播 + 侧链闪避动感 BGM + 1080p 渲染）
            </span>
            <div className="wb-row" style={{ gap: 6 }}>
              <PixelBadge variant="legendary" size="sm">
                {activeDemo.tag}
              </PixelBadge>
              <PixelBadge variant="info" size="sm">
                {activeDemo.bgm} · {activeDemo.duration}
              </PixelBadge>
            </div>
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 14 }}>
          <div className="wb-row" style={{ gap: 8, flexWrap: "wrap" }}>
            {VOICED_DEMO_SHOWCASES.map((demo) => {
              const isSelected = demo.id === activeDemo.id;
              return (
                <McStoneButton
                  key={demo.id}
                  size="sm"
                  variant={isSelected ? "emerald" : "stone"}
                  label={`${demo.title.split(" · ")[0]} (${demo.aspect})`}
                  onClick={() => {
                    setDemoId(demo.id);
                    playSound("click");
                  }}
                />
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
              padding: 16,
              background: "var(--mc-bg-sunken)",
              border: "2px solid var(--mc-border-subtle)",
            }}
          >
            <video
              key={activeDemo.id}
              src={resolveAsset(activeDemo.mp4)}
              poster={resolveAsset(activeDemo.poster)}
              controls
              playsInline
              preload="metadata"
              style={{
                width: "100%",
                maxWidth: activeDemo.aspect === "9:16" ? 360 : 960,
                maxHeight: activeDemo.aspect === "9:16" ? 640 : 540,
                background: "#070D0F",
                border: "3px solid var(--mc-card-border-outer)",
                boxShadow: "var(--mc-shadow-lg)",
                display: "block",
              }}
            />
            <div style={{ textAlign: "center", maxWidth: 820 }}>
              <div style={{ fontWeight: 900, fontSize: 14.5, color: "var(--mc-text-primary)" }}>
                {activeDemo.title}
              </div>
              <div style={{ marginTop: 4, fontSize: 12.5, color: "var(--mc-text-secondary)", lineHeight: 1.5 }}>
                {activeDemo.summary}
              </div>
            </div>
          </div>
        </div>
      </PixelCardFrame>

      {/* Live Interactive Director Control Workstation */}
      <PixelCardFrame
        mode="gilded"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontWeight: 900, fontSize: 13.5 }}>
              实时非破坏性导演工作站 · {effectiveStoryboard.title}
            </span>
            <div className="wb-row" style={{ gap: 6, flexWrap: "wrap" }}>
              {useLiveStudioFeed && liveStudioDoc && (
                <PixelBadge variant="success" size="sm" marquee={false}>
                  ⇄ 剪辑台实时联动中
                </PixelBadge>
              )}
              <PixelBadge variant="legendary" size="sm" marquee={false}>
                {formatTakeBadge(headTake.takeNumber)} · {headTake.takeHash.slice(0, 6)}
              </PixelBadge>
              <PixelBadge variant="info" size="sm" marquee={false}>
                {activeSceneMeta?.label} · {formatTimecode(frame, fps)}
              </PixelBadge>
              <PixelBadge variant={issues.length === 0 ? "success" : "warning"} size="sm" marquee={false}>
                {issues.length === 0 ? "校验 0 警告" : `${issues.length} 条提示`}
              </PixelBadge>
            </div>
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 14 }}>
          {/* Row 1: Live Studio Feed + All 9 Presets */}
          <div className="wb-row" style={{ gap: 6, flexWrap: "wrap" }}>
            {liveStudioDoc && (
              <>
                <McStoneButton
                  size="sm"
                  variant={useLiveStudioFeed ? "emerald" : "stone"}
                  label={`⚡ 剪辑台实时画面 · ${liveStudioDoc.storyboard.title.slice(0, 12)}`}
                  onClick={() => {
                    setUseLiveStudioFeed(true);
                    setWsState({
                      patch: liveStudioDoc.patch,
                      ledger: liveStudioDoc.ledger,
                      pins: liveStudioDoc.pins,
                    });
                    setFrame(0);
                    playSound("quest_pop");
                  }}
                />
                {useLiveStudioFeed && (
                  <McStoneButton
                    size="sm"
                    variant="redstone"
                    label="恢复官方默认样板"
                    onClick={() => {
                      clearLiveDemoSync();
                      setLiveStudioDoc(null);
                      setUseLiveStudioFeed(false);
                      setWsState(loadWorkspaceState(VOXEL_VIDEO_PRESETS[presetKey]));
                      setFrame(0);
                      playSound("click");
                    }}
                  />
                )}
              </>
            )}
            {(
              [
                ["director-showcase", "★ 导演台实测 16:9"],
                ["science-explainer", "硬核科普 16:9"],
                ["business-commentary", "商业解说 16:9"],
                ["explainer-short", "爆款科普 9:16"],
                ["morph-hammer-review", "AI 视觉锤 16:9"],
                ["morph-hammer-short", "AI 视觉锤 9:16"],
                ["claude-review", "AI 一镜到底 16:9"],
                ["vertical-short", "AI 一镜到底 9:16"],
                ["arena-benchmark", "双模型横评"],
              ] as Array<[PresetKey, string]>
            ).map(([k, lbl]) => (
              <McStoneButton
                key={k}
                size="sm"
                variant={!useLiveStudioFeed && presetKey === k ? "gold" : "stone"}
                label={lbl}
                onClick={() => switchPreset(k)}
              />
            ))}
          </div>

          {/* Row 2: Aspect + Theme + Director Mode + Stage Manipulation Mode */}
          <div className="wb-row" style={{ justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <SegmentedControl<VideoAspectRatio>
              size="sm"
              accent="emerald"
              value={aspectRatio}
              onChange={(v) => {
                applyPatchMutation({ type: "set-global", payload: { aspectRatio: v } });
                playSound("tick");
              }}
              options={[
                { value: "16:9", label: "16:9 横屏" },
                { value: "9:16", label: "9:16 竖屏" },
              ]}
            />

            <SegmentedControl<BiomeThemeId>
              size="sm"
              accent="amethyst"
              value={stageTheme}
              onChange={(t) => {
                applyPatchMutation({ type: "set-global", payload: { theme: t } });
                playSound("tick");
              }}
              options={STUDIO_THEMES}
            />

            <SegmentedControl<"morph-hammer" | "world-3d" | "sequence">
              size="sm"
              accent="gold"
              value={cameraMode}
              onChange={(m) => {
                applyPatchMutation({ type: "set-global", payload: { cameraMode: m } });
                playSound("tick");
              }}
              options={[
                { value: "morph-hammer", label: "AE 视觉锤" },
                { value: "world-3d", label: "3D 一镜到底" },
                { value: "sequence", label: "2D 切镜" },
              ]}
            />

            <SegmentedControl<StageInteractionMode>
              size="sm"
              accent="emerald"
              value={interactionMode}
              onChange={(nextMode) => {
                setInteractionMode(nextMode);
                if (nextMode !== "preview") setPlaying(false);
                playSound("tick");
              }}
              options={[
                { value: "preview", label: "▶ 纯净审片" },
                { value: "spline", label: "✦ 轨迹/聚光直拖" },
                { value: "pin", label: "📌 帧钉批注" },
              ]}
            />
          </div>

          {/* Row 3: Playback Toggles & Delivery Actions */}
          <div className="wb-row" style={{ justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div className="wb-row" style={{ gap: 8, flexWrap: "wrap" }}>
              <McStoneButton
                size="sm"
                variant={playing ? "gold" : "emerald"}
                leftIcon={playing ? "minus" : "play"}
                label={playing ? "暂停" : "播放"}
                onClick={() => {
                  setPlaying((p) => !p);
                  playSound("click");
                }}
              />
              <SegmentedControl<"1" | "0.5">
                size="sm"
                value={speed}
                onChange={setSpeed}
                options={[
                  { value: "1", label: "1×" },
                  { value: "0.5", label: "0.5×" },
                ]}
              />
              <McStoneButton
                size="sm"
                variant={showSafeZone ? "redstone" : "stone"}
                label={showSafeZone ? "安全区：开" : "安全区：关"}
                onClick={() => setShowSafeZone((v) => !v)}
              />
              <McStoneButton
                size="sm"
                variant={showPresenter ? "amethyst" : "stone"}
                label={showPresenter ? "博主挂件：开" : "博主挂件：关"}
                onClick={() =>
                  applyPatchMutation({
                    type: "set-global",
                    payload: { showPresenter: !showPresenter },
                  })
                }
              />
              <McStoneButton
                size="sm"
                variant={showSubtitles ? "gold" : "stone"}
                label={showSubtitles ? "成品字幕：开" : "成品字幕：关"}
                onClick={() =>
                  applyPatchMutation({
                    type: "set-global",
                    payload: { showSubtitles: !showSubtitles },
                  })
                }
              />
              <McStoneButton
                size="sm"
                variant={masterVoiceTrackOn ? "gold" : "stone"}
                leftIcon={masterVoiceTrackOn ? "volume-on" : "volume-off"}
                label={masterVoiceTrackOn ? "人声母带：开" : "人声母带：关"}
                onClick={() => {
                  const next = !masterVoiceTrackOn;
                  setMasterVoiceTrackOn(next);
                  if (next) setLiveAudio(false);
                  if (masterAudioRef.current) {
                    masterAudioRef.current.currentTime = frame / fps;
                  }
                }}
              />
              <McStoneButton
                size="sm"
                variant={liveAudio ? "emerald" : "stone"}
                leftIcon={liveAudio ? "volume-on" : "volume-off"}
                label={liveAudio ? "随帧音效：开" : "随帧音效：关"}
                onClick={() => {
                  const next = !liveAudio;
                  setLiveAudio(next);
                  if (next) setMasterVoiceTrackOn(false);
                }}
              />
              <audio
                ref={masterAudioRef}
                src={resolveAsset(
                  useLiveStudioFeed && liveStudioDoc?.customAudioUrl
                    ? liveStudioDoc.customAudioUrl
                    : `/sfx/${baseStoryboard.id}.wav`
                )}
                preload="none"
                style={{ display: "none" }}
              />
            </div>

            <div className="wb-row" style={{ gap: 8, flexWrap: "wrap" }}>
              <McStoneButton
                size="sm"
                variant="plaque"
                leftIcon="copy"
                label="复制分镜 JSON"
                onClick={handleCopyJson}
              />
              <McStoneButton
                size="sm"
                variant="stone"
                leftIcon="volume-on"
                label="导出配乐 WAV"
                onClick={handleDownloadWav}
              />
              <McStoneButton
                size="sm"
                variant="gold"
                label="🎬 导出 MP4 / 离线审片单页 (E)"
                onClick={() => {
                  setPlaying(false);
                  setExportModalOpen(true);
                  playSound("quest_pop");
                }}
              />
            </div>
          </div>

          {/* Stage Viewport (with optional Side-by-Side A/B Take Diff & Direct Stage Manipulator) */}
          <div
            className="wb-preview-stage"
            style={{
              display: "grid",
              gridTemplateColumns: compareTake ? "1fr 1fr" : "1fr",
              justifyItems: "center",
              alignItems: "center",
              gap: 16,
              padding: 18,
              background: "var(--mc-bg-sunken)",
            }}
          >
            {compareTake && (
              <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <PixelBadge variant="info" size="sm" marquee={false}>
                  历史对照版：{formatTakeBadge(compareTake.takeNumber)} · {compareTake.takeHash.slice(0, 6)}（同帧 F{frame}）
                </PixelBadge>
                <div
                  style={{
                    width: "100%",
                    maxWidth: aspectRatio === "9:16" ? 360 : 960,
                    border: "4px solid var(--mc-border-subtle)",
                    boxShadow: "var(--mc-shadow-lg)",
                    overflow: "hidden",
                  }}
                >
                  <StoryboardPlayer
                    storyboard={compareTake.storyboard}
                    patch={compareTake.patch}
                    showSafeZone={showSafeZone}
                    frame={frame}
                    fps={fps}
                  />
                </div>
              </div>
            )}

            <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              {compareTake && (
                <PixelBadge variant="legendary" size="sm" marquee={false}>
                  当前实时版：{formatTakeBadge(headTake.takeNumber)} · {headTake.takeHash.slice(0, 6)}（同帧 F{frame}）
                </PixelBadge>
              )}
              <div
                style={{
                  position: "relative",
                  width: "100%",
                  maxWidth: aspectRatio === "9:16" ? (compareTake ? 360 : 390) : 1080,
                  border: "4px solid var(--mc-card-border-outer)",
                  boxShadow: "var(--mc-shadow-lg)",
                  overflow: "hidden",
                }}
              >
                <StoryboardPlayer
                  storyboard={baseStoryboard}
                  patch={patch}
                  showSafeZone={showSafeZone}
                  frame={frame}
                  fps={fps}
                  onReportSceneWaypoints={handleReportSceneWaypoints}
                />
                {activeSceneMeta && (
                  <StageDirectManipulator
                    mode={interactionMode}
                    sceneId={activeSceneMeta.id}
                    sceneType={activeSceneMeta.type}
                    sceneIndex={activeSceneMeta.index}
                    localFrame={localFrameInScene}
                    fps={fps}
                    patch={patch}
                    activeWaypoints={activeSceneWaypoints}
                    selectedSegmentIndex={selectedSegmentIdx}
                    onSelectSegmentIndex={setSelectedSegmentIdx}
                    onCommitWaypointOverride={(
                      scId: string,
                      wpId: string,
                      ov: CursorWaypointOverride,
                      commit: boolean
                    ) => {
                      applyPatchMutation(
                        {
                          type: "set-waypoint",
                          sceneId: scId,
                          waypointId: wpId,
                          payload: ov,
                        },
                        commit
                      );
                    }}
                    onCommitLoupePosition={(
                      scId: string,
                      xPct: number,
                      yPct: number,
                      commit: boolean
                    ) => {
                      const prevLoupe = patch.sceneOverrides[scId]?.focusLoupe;
                      applyPatchMutation(
                        {
                          type: "set-scene",
                          sceneId: scId,
                          payload: {
                            focusLoupe: {
                              enabled: true,
                              xPercent: xPct,
                              yPercent: yPct,
                              label: prevLoupe?.label,
                            },
                          },
                        },
                        commit
                      );
                    }}
                    onStagePinDrafted={(box, semantic) => {
                      setPendingPinDraft({ box, semantic, note: "" });
                      playSound("tick");
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Inline Semantic Stage-Pin Composer when user selects a region */}
          {pendingPinDraft && (
            <div
              style={{
                padding: 12,
                background: "#162428",
                border: "3px solid #FFD54F",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div className="wb-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 900, color: "#6BFFEC", fontFamily: "var(--mc-font-mono)" }}>
                  📌 已嗅探组件节点：{pendingPinDraft.semantic.breadcrumb}
                </span>
                <span style={{ fontSize: 11.5, color: "#FFD54F", fontFamily: "var(--mc-font-mono)" }}>
                  @ {formatTimecode(frame, fps)} (F{frame})
                </span>
              </div>
              {pendingPinDraft.semantic.autoDiagnostics.length > 0 && (
                <div style={{ fontSize: 11.5, color: "#FF8A80", fontWeight: 800 }}>
                  ⚠ 自动版式诊断：{pendingPinDraft.semantic.autoDiagnostics.join("；")}
                </div>
              )}
              <div className="wb-row" style={{ gap: 8, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <PixelInput
                    value={pendingPinDraft.note}
                    placeholder="输入给 AI 的精确修改意见（例如：右侧损耗数字字号缩到 26px，避开底部安全区）..."
                    onChange={(e) =>
                      setPendingPinDraft({ ...pendingPinDraft, note: e.target.value })
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSavePinDraft();
                      if (e.key === "Escape") setPendingPinDraft(null);
                    }}
                  />
                </div>
                <McStoneButton
                  size="sm"
                  variant="emerald"
                  label="保存帧钉批注 (Enter)"
                  onClick={handleSavePinDraft}
                />
                <McStoneButton
                  size="sm"
                  variant="stone"
                  label="取消"
                  onClick={() => setPendingPinDraft(null)}
                />
              </div>
            </div>
          )}

          {/* Voxel 5-Material 4-Track Zoomable Timeline Sequencer */}
          <MultiTrackTimeline
            storyboard={effectiveStoryboard}
            patch={patch}
            envelopes={envelopes}
            sceneSpans={sceneSpans}
            sceneWaypoints={sceneWaypoints}
            pins={pins}
            frame={frame}
            totalFrames={totalFrames}
            fps={fps}
            inFrame={inFrame}
            outFrame={outFrame}
            onSeek={(nextF) => {
              setPlaying(false);
              setFrame(nextF);
            }}
            onSetRange={(nextIn, nextOut) => {
              applyPatchMutation({
                type: "set-global",
                payload: { inFrame: nextIn, outFrame: nextOut },
              });
            }}
            onTrimSceneDuration={(scId, nextDur) => {
              applyPatchMutation({
                type: "set-scene",
                sceneId: scId,
                payload: { durationFrames: nextDur },
              });
            }}
            onInjectCustomCursor={handleInjectCustomCursor}
            onSelectSplineSegment={(_, segIdx) => {
              setPlaying(false);
              setSelectedSegmentIdx(segIdx);
              setInteractionMode("spline");
            }}
          />

          {/* Semantic Stage-Pin Repair Queue + Non-Destructive Take History & Rig Inspector */}
          {activeSceneMeta && (
            <StagePinAndTakePanel
              storyboard={baseStoryboard}
              patch={patch}
              ledger={ledger}
              activeSceneId={activeSceneMeta.id}
              activeSceneLabel={activeSceneMeta.label}
              pins={pins}
              compareTake={compareTake}
              onSeek={(f) => {
                setPlaying(false);
                setFrame(f);
              }}
              onDeletePin={(pinId) => {
                persistWorkspace(
                  { ...wsState, pins: wsState.pins.filter((p) => p.id !== pinId) },
                  baseStoryboard.id
                );
              }}
              onToggleLoupe={(scId) => {
                const prev = patch.sceneOverrides[scId]?.focusLoupe;
                const nextOn = !prev?.enabled;
                if (nextOn) {
                  setPlaying(false);
                  setInteractionMode("spline");
                }
                applyPatchMutation({
                  type: "set-scene",
                  sceneId: scId,
                  payload: {
                    focusLoupe: {
                      enabled: nextOn,
                      xPercent: prev?.xPercent ?? 54,
                      yPercent: prev?.yPercent ?? 46,
                      label: prev?.label ?? activeSceneMeta.label,
                    },
                  },
                });
              }}
              onNudgeRig={(scId, delta: Partial<CameraRigOffset>) => {
                applyPatchMutation({
                  type: "set-scene",
                  sceneId: scId,
                  payload: { rigOffset: delta },
                });
              }}
              onResetScenePatch={(scId) => {
                applyPatchMutation({ type: "reset-scene", sceneId: scId });
                playSound("tick");
              }}
              onResetAllPatch={() => {
                applyPatchMutation({ type: "reset-all" });
                playSound("tick");
              }}
              onCompareTake={setCompareTake}
              onRestoreTake={(takeNumber) => {
                const { ledger: nextLedger, head } = restoreTakeFromLedger(ledger, takeNumber);
                persistWorkspace(
                  { ...wsState, patch: head.patch, ledger: nextLedger },
                  baseStoryboard.id
                );
                setCompareTake(null);
                playSound("unlock_chord");
                push({
                  variant: "standard",
                  title: `已恢复历史版本 → 生成 ${formatTakeBadge(head.takeNumber)}`,
                  subtitle: `指纹 ${head.takeHash.slice(0, 6)} · 旧版记录完整保留`,
                  durationMs: 2800,
                });
              }}
              onNotify={(title, subtitle) => {
                playSound("toggle_on");
                push({ variant: "standard", title, subtitle, durationMs: 2800 });
              }}
            />
          )}
        </div>
      </PixelCardFrame>

      {/* Universal Open-Source Export & Standalone Proof HTML Modal */}
      <DirectorExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        storyboard={baseStoryboard}
        patch={patch}
        headTake={headTake}
        totalFrames={totalFrames}
        fps={fps}
        inFrame={inFrame}
        outFrame={outFrame}
        studioOnline={studioOnline}
        onNotify={(title, subtitle) => {
          playSound("achievement_chime");
          push({ variant: "standard", title, subtitle, durationMs: 3200 });
        }}
      />

      {/* One-Command Voiced & Zero-FFmpeg MP4 Export Snippet */}
      <CodeSnippetBox
        title="开源全平台双擎渲染（零 FFmpeg WebCodecs 直出 / FFmpeg H.265 / Remotion GPU）"
        language="BASH"
        code={renderCmd}
      />

      {/* Agent Figurative Routing Catalog */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontWeight: 900, fontSize: 13.5 }}>
              Agent 全领域象形路由目录 · public/video-catalog.json（{VOXEL_VIDEO_CATALOG.length} 套母版）
            </span>
            <SegmentedControl<"all" | "explainer" | "agent" | "benchmark" | "creator">
              size="sm"
              value={catalogFilter}
              onChange={setCatalogFilter}
              options={[
                { value: "all", label: "全部 (21)" },
                { value: "explainer", label: "科普/解说 (6)" },
                { value: "agent", label: "Agent 还原 (9)" },
                { value: "benchmark", label: "3D/横评 (4)" },
                { value: "creator", label: "博主包装 (2)" },
              ]}
            />
          </div>
        }
      >
        <div className="wb-grid-auto-lg" style={{ gap: 14 }}>
          {filteredCatalog.map((entry) => (
            <div
              key={entry.type}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                padding: 14,
                background: "var(--mc-bg-sunken)",
                border: "2px solid var(--mc-card-border-outer)",
                boxShadow: "inset 1px 1px 0 var(--mc-divider)",
              }}
            >
              <div className="wb-row" style={{ justifyContent: "space-between" }}>
                <span style={{ fontWeight: 900, fontSize: 14, color: "var(--mc-text-primary)" }}>
                  {entry.title}
                </span>
                <PixelBadge
                  variant={
                    entry.category === "explainer"
                      ? "success"
                      : entry.category === "agent"
                        ? "epic"
                        : entry.category === "benchmark"
                          ? "legendary"
                          : "info"
                  }
                  size="sm"
                  marquee={false}
                >
                  {entry.category}
                </PixelBadge>
              </div>
              <div
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 11,
                  color: "var(--mc-accent)",
                }}
              >
                {entry.type} · {entry.componentName} · ~{entry.defaultDurationSec}s
              </div>
              <div style={{ fontSize: 12, color: "var(--mc-text-secondary)", lineHeight: 1.5 }}>
                <strong style={{ color: "var(--mc-text-primary)" }}>何时使用：</strong>
                {entry.narrativeIntent}
              </div>
              <div style={{ fontSize: 12, color: "var(--mc-text-secondary)", lineHeight: 1.5 }}>
                <strong style={{ color: "var(--mc-green)" }}>画面变化：</strong>
                {entry.visualChange}
              </div>
              <div style={{ fontSize: 11.5, color: "var(--mc-redstone)", lineHeight: 1.45 }}>
                <strong>避坑：</strong>
                {entry.antiPattern}
              </div>
            </div>
          ))}
        </div>
      </PixelCardFrame>
    </div>
  );
};
