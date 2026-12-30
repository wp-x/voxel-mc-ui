import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_DIRECTOR_SHOWCASE_PATCH,
  McStoneButton,
  PixelBadge,
  PixelIcon,
  PixelInput,
  SegmentedControl,
  StoryboardPlayer,
  VIDEO_ASPECT_SPECS,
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
  type StoryboardSceneSpec,
  type TakeLedger,
  type TakeSnapshot,
  type VideoAspectRatio,
  type VideoBgmStyle,
  type VideoCatalogEntry,
  type VoxelVideoStoryboard,
} from "../lib";
import { DirectorExportModal } from "../workbench/director/DirectorExportModal";
import { MultiTrackTimeline, type SceneTimelineSpan } from "../workbench/director/MultiTrackTimeline";
import {
  StageDirectManipulator,
  type StageInteractionMode,
} from "../workbench/director/StageDirectManipulator";
import { SceneInspectorPane } from "./SceneInspectorPane";
import { SceneOutlinerPane } from "./SceneOutlinerPane";
import { broadcastTransientDemoSync, publishLiveDemoSync } from "./liveDemoSync";

interface StudioProjectDocument {
  projectId: string;
  storyboard: VoxelVideoStoryboard;
  patch: DirectorPatchSpec;
  ledger: TakeLedger;
  pins: StagePinIssue[];
  customAudioUrl?: string;
}

const STUDIO_STORAGE_KEY = "voxelcut-standalone-project-v1";

function cloneDeep<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

function createProjectFromTemplate(templateKey: string, customProjectId?: string): StudioProjectDocument {
  const base = cloneDeep(
    VOXEL_VIDEO_PRESETS[templateKey] ?? VOXEL_VIDEO_PRESETS["director-showcase"]
  );
  const projectId = customProjectId ?? `proj-${templateKey}`;
  const patch =
    templateKey === "director-showcase"
      ? cloneDeep(DEFAULT_DIRECTOR_SHOWCASE_PATCH)
      : createEmptyDirectorPatch(base.id);
  patch.storyboardId = base.id;
  return {
    projectId,
    storyboard: base,
    patch,
    ledger: createTakeLedger(base, patch, projectId),
    pins: [],
    customAudioUrl: `/sfx/${templateKey}.wav`,
  };
}

function createBlankStarterProject(): StudioProjectDocument {
  const id = `my-video-${Date.now().toString(36).slice(-4)}`;
  const storyboard: VoxelVideoStoryboard = {
    id,
    title: "我的新建体素动画工程",
    description: "在左侧插入 21 种情景母版，在右侧实时修改文案与数据",
    aspectRatio: "16:9",
    theme: "dawn",
    fps: 30,
    backdrop: "obsidian",
    cameraMode: "morph-hammer",
    showSubtitles: true,
    watermark: { label: "VoxelCut Studio", icon: "social_video_clapper" },
    presenter: {
      enabled: true,
      mode: "avatar",
      name: "主讲人",
      role: "视频创作者",
      avatarIcon: "avatar_scholar",
    },
    scenes: [
      {
        id: "scene-1",
        type: "chapter-bumper",
        label: "开场标题",
        durationFrames: 96,
        camera: "impact-punch",
        cameraShakeFrames: [14],
        voiceover: "欢迎使用独立剪辑台，右侧修改任意文字，画面都会零延迟实时重绘。",
        morphHammer: {
          kind: "gear-core",
          label: "CORE EXPLAINER",
          accentColor: "#4EE89B",
        },
        props: {
          chapterNumber: "01",
          eyebrow: "VOXELCUT STUDIO · 独立工程",
          title: "右侧改字，画面秒变",
          subtitle: "支持 21 种象形母版自由拼装与一键配音出片",
          icon: "social_video_clapper",
          steps: ["选母版", "改文案", "调轨迹", "导出MP4"],
          activeStepIndex: 0,
          rarity: "legendary",
          bumpFrame: 12,
        },
      },
      {
        id: "scene-2",
        type: "voxel-3d-chart",
        label: "3D 数据对比",
        durationFrames: 120,
        cameraShakeFrames: [30],
        voiceover: "所有柱状图数值和标签都能在右侧表单直接增删改，不用手写代码。",
        props: {
          title: "三维立体数据对比演示",
          subtitle: "在右侧检视器可直接修改每根柱子的数值与名称",
          unit: "%",
          scaleMax: 100,
          growStartFrame: 10,
          initialPitchDeg: 54,
          initialYawDeg: -24,
          orbitEndYawDeg: 16,
          bars: [
            {
              id: "bar-1",
              label: "独立剪辑台",
              sublabel: "可视化实时改稿",
              value: 95,
              tone: "emerald",
              icon: "badge_crown_royal",
              highlight: true,
            },
            {
              id: "bar-2",
              label: "纯手改代码",
              sublabel: "反复编译预览",
              value: 48,
              tone: "gold",
              icon: "code",
            },
          ],
          highlights: [
            { value: "21 套", label: "内置象形母版", tone: "emerald" },
            { value: "0 延迟", label: "表单实时响应", tone: "gold" },
          ],
          footnote: "VoxelCut Standalone NLE Studio",
        },
      },
    ],
  };
  const patch = createEmptyDirectorPatch(id);
  return {
    projectId: id,
    storyboard,
    patch,
    ledger: createTakeLedger(storyboard, patch, id),
    pins: [],
  };
}

export const VoxelDirectorStudio: React.FC = () => {
  const { playSound, resolveAsset } = useMcUi();
  const { push } = usePixelToast();

  const [doc, setDoc] = useState<StudioProjectDocument>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(STUDIO_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as StudioProjectDocument;
          if (parsed?.storyboard?.scenes?.length > 0 && parsed?.ledger?.takes?.length > 0) {
            return parsed;
          }
        }
      } catch {
        // ignore
      }
    }
    return createProjectFromTemplate("director-showcase");
  });

  const [studioOnline, setStudioOnline] = useState(false);
  const [diskSavedStatus, setDiskSavedStatus] = useState<string>("浏览器实时缓存");
  const [synthesizingTts, setSynthesizingTts] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const [frame, setFrame] = useState(48);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<"1" | "0.5">("1");
  const [interactionMode, setInteractionMode] = useState<StageInteractionMode>("preview");
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [masterVoiceOn, setMasterVoiceOn] = useState(false);
  const [liveAudio, setLiveAudio] = useState(false);

  const [sceneWaypoints, setSceneWaypoints] = useState<Record<string, KinematicWaypoint[]>>({});
  const [selectedSegmentIdx, setSelectedSegmentIdx] = useState(0);
  const [compareTake, setCompareTake] = useState<TakeSnapshot | null>(null);
  const [pendingPinDraft, setPendingPinDraft] = useState<{
    box: StageSelectionBox;
    semantic: SemanticTargetDiagnostic;
    note: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const masterAudioRef = useRef<HTMLAudioElement | null>(null);
  const monitorBoxRef = useRef<HTMLDivElement | null>(null);
  const [monitorSize, setMonitorSize] = useState({ width: 960, height: 540 });

  // Measure center monitor viewport so 16:9 & 9:16 stages always fit 100% inside without page scrolling
  useLayoutEffect(() => {
    const el = monitorBoxRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 40 && r.height > 40) {
        setMonitorSize({ width: r.width, height: r.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Probe local `pnpm studio` backend + load IndexTTS2 manifest timing on initial template load
  useEffect(() => {
    let cancelled = false;
    fetch("/api/director/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.online) {
          setStudioOnline(true);
          setDiskSavedStatus("本机服务已连接 (.director-workspace)");
        }
      })
      .catch(() => undefined);

    fetch(resolveAsset("/voiceovers/manifest.json"), { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .then((manifest) => {
        if (cancelled || !manifest?.presets) return;
        setDoc((prev) => {
          const entry = manifest.presets[prev.storyboard.id];
          if (!entry?.scenes?.length) return prev;
          if (prev.ledger.takes.length !== 1 || prev.ledger.takes[0].source !== "baseline") {
            return prev;
          }
          const durMap = new Map<string, number>(
            entry.scenes.map((s: { id: string; durationFrames: number }) => [s.id, s.durationFrames])
          );
          const nextSb: VoxelVideoStoryboard = {
            ...prev.storyboard,
            scenes: prev.storyboard.scenes.map((sc) => {
              const d = durMap.get(sc.id);
              return d && d > 0 ? { ...sc, durationFrames: d } : sc;
            }),
          };
          const nextHash = computeTakeHash(nextSb, prev.patch);
          if (nextHash === prev.ledger.takes[0].takeHash) return prev;
          return {
            ...prev,
            storyboard: nextSb,
            ledger: {
              ...prev.ledger,
              takes: [
                {
                  ...prev.ledger.takes[0],
                  takeHash: nextHash,
                  storyboard: cloneDeep(nextSb),
                },
              ],
            },
          };
        });
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [resolveAsset]);

  const persistDocument = useCallback(
    (nextDoc: StudioProjectDocument) => {
      setDoc(nextDoc);
      publishLiveDemoSync({
        projectId: nextDoc.projectId,
        storyboard: nextDoc.storyboard,
        patch: nextDoc.patch,
        ledger: nextDoc.ledger,
        pins: nextDoc.pins,
        customAudioUrl: nextDoc.customAudioUrl,
        updatedAt: Date.now(),
      });
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(nextDoc));
        } catch {
          // ignore
        }
      }
      if (studioOnline) {
        fetch("/api/director/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            presetId: nextDoc.projectId,
            state: nextDoc,
          }),
        })
          .then((r) => {
            if (r.ok) {
              const head = nextDoc.ledger.takes[nextDoc.ledger.takes.length - 1];
              setDiskSavedStatus(
                `已自动落盘 · ${formatTakeBadge(head.takeNumber)} (${head.takeHash.slice(0, 6)})`
              );
            }
          })
          .catch(() => undefined);
      }
    },
    [studioOnline]
  );

  const { storyboard, patch, ledger, pins } = doc;
  const headTake = ledger.takes[ledger.takes.length - 1];

  const effectiveStoryboard = useMemo(
    () => applyDirectorPatch(storyboard, patch),
    [storyboard, patch]
  );

  const fps = effectiveStoryboard.fps || 30;
  const totalFrames = useMemo(
    () =>
      Math.max(
        1,
        effectiveStoryboard.scenes.reduce((s, sc) => s + Math.max(1, sc.durationFrames), 0)
      ),
    [effectiveStoryboard]
  );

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

  const activeSceneSpan =
    sceneSpans.find((s) => frame >= s.start && frame < s.end) ??
    sceneSpans[sceneSpans.length - 1] ??
    sceneSpans[0];
  const activeSceneIndex = activeSceneSpan?.index ?? 0;
  const activeEffectiveScene =
    effectiveStoryboard.scenes[activeSceneIndex] ?? effectiveStoryboard.scenes[0];
  const localFrameInScene = Math.max(0, frame - (activeSceneSpan?.start ?? 0));

  const inFrame = patch.globalOverrides?.inFrame;
  const outFrame = patch.globalOverrides?.outFrame;

  const audioCues = useMemo(
    () => extractStoryboardAudioCues(storyboard, patch),
    [storyboard, patch]
  );
  const envelopes = useMemo(
    () => computeSoundtrackEnvelopes(storyboard, { patch, bucketCount: 180 }),
    [storyboard, patch]
  );

  // Commit direct storyboard edit (copy, props, scene reorder/add/delete) into TakeLedger
  const commitStoryboardEdit = useCallback(
    (nextStoryboard: VoxelVideoStoryboard, summary: string, nextPatchOverride?: DirectorPatchSpec) => {
      const activePatch = nextPatchOverride ?? doc.patch;
      const { ledger: nextLedger } = commitTakeSnapshot(
        doc.ledger,
        nextStoryboard,
        activePatch,
        { label: summary, source: "human" }
      );
      persistDocument({
        ...doc,
        storyboard: nextStoryboard,
        patch: activePatch,
        ledger: nextLedger,
      });
    },
    [doc, persistDocument]
  );

  // Commit non-destructive DirectorPatch mutation (spline curves, 3D rig, loupe, I/O range)
  const applyPatchMutation = useCallback(
    (mutation: DirectorPatchMutation, commitTake = true) => {
      const { patch: nextPatch, summary } = mutateDirectorPatch(doc.patch, mutation);
      if (!commitTake) {
        setDoc((prev) => {
          const next = { ...prev, patch: nextPatch };
          broadcastTransientDemoSync({
            projectId: next.projectId,
            storyboard: next.storyboard,
            patch: next.patch,
            ledger: next.ledger,
            pins: next.pins,
            customAudioUrl: next.customAudioUrl,
            updatedAt: Date.now(),
          });
          return next;
        });
        return;
      }
      const { ledger: nextLedger } = commitTakeSnapshot(
        doc.ledger,
        doc.storyboard,
        nextPatch,
        { label: summary, source: "human" }
      );
      persistDocument({
        ...doc,
        patch: nextPatch,
        ledger: nextLedger,
      });
    },
    [doc, persistDocument]
  );

  // Deterministic Playback Clock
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

  // Master Voiceover + BGM Audio Sync
  useEffect(() => {
    const el = masterAudioRef.current;
    if (!el) return;
    if (!masterVoiceOn || !playing) {
      el.pause();
      return;
    }
    el.playbackRate = Number(speed);
    const targetSec = frame / fps;
    if (Math.abs(el.currentTime - targetSec) > 0.28) {
      el.currentTime = targetSec;
    }
    el.play().catch(() => undefined);
  }, [masterVoiceOn, playing, speed, frame, fps, doc.customAudioUrl]);

  // Keyboard NLE Shortcuts (Space, Left/Right, I/O/X, Cmd+Z Undo, E Export)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (doc.ledger.takes.length > 1) {
          const prevTakeNum = doc.ledger.takes[doc.ledger.takes.length - 2].takeNumber;
          const { ledger: nextLedger, head } = restoreTakeFromLedger(doc.ledger, prevTakeNum);
          persistDocument({
            ...doc,
            storyboard: head.storyboard,
            patch: head.patch,
            ledger: nextLedger,
          });
          push({ variant: "standard", title: `已回退至 ${formatTakeBadge(prevTakeNum)}`, durationMs: 1800 });
        }
        return;
      }

      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === "ArrowLeft") {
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
        applyPatchMutation({ type: "set-global", payload: { inFrame: undefined, outFrame: undefined } });
      } else if (e.key === "e" || e.key === "E") {
        setPlaying(false);
        setExportModalOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [frame, totalFrames, doc, applyPatchMutation, persistDocument, push]);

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

  // One-click IndexTTS2 Voiceover Synthesis & Frame-Exact Sync via local `director_studio.mjs`
  const handleTriggerTtsSync = async () => {
    if (!studioOnline || synthesizingTts) return;
    setSynthesizingTts(true);
    setPlaying(false);
    try {
      const res = await fetch("/api/director/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: doc.projectId,
          storyboard: effectiveStoryboard,
          patch,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      // Update scene durations in base storyboard to frame-locked TTS timings
      const durMap = new Map<string, number>(
        (data.scenes || []).map((s: { id: string; durationFrames: number }) => [s.id, s.durationFrames])
      );
      const nextSb: VoxelVideoStoryboard = {
        ...storyboard,
        scenes: storyboard.scenes.map((sc) => {
          const locked = durMap.get(sc.id);
          return locked && locked > 0 ? { ...sc, durationFrames: locked } : sc;
        }),
      };
      // Clear any manual duration overrides that would mask fresh TTS frame locks
      const cleanedPatch = cloneDeep(patch);
      for (const ov of Object.values(cleanedPatch.sceneOverrides)) {
        delete ov.durationFrames;
      }
      const { ledger: nextLedger } = commitTakeSnapshot(
        ledger,
        nextSb,
        cleanedPatch,
        { label: `IndexTTS2 配音合成与精确锁帧 (${data.totalFrames}f)`, source: "human" }
      );
      persistDocument({
        ...doc,
        storyboard: nextSb,
        patch: cleanedPatch,
        ledger: nextLedger,
        customAudioUrl: `${data.audioUrl}?t=${Date.now()}`,
      });
      setMasterVoiceOn(true);
      setLiveAudio(false);
      playSound("achievement_chime");
      push({
        variant: "standard",
        title: "IndexTTS2 全片配音与锁帧完成！",
        subtitle: `总长 ${(data.totalFrames / fps).toFixed(1)}s · 已自动开启「人声母带」同步播放`,
        durationMs: 3600,
      });
    } catch (err) {
      push({
        variant: "standard",
        title: "配音合成失败",
        subtitle: err instanceof Error ? err.message : String(err),
        durationMs: 4000,
      });
    } finally {
      setSynthesizingTts(false);
    }
  };

  // Compute exact pixel dimensions for the center stage box so 16:9, 9:16, 4:3 & 1:1 fit 100% inside the monitor!
  const aspectSpec = VIDEO_ASPECT_SPECS[effectiveStoryboard.aspectRatio];
  const stageRatio = aspectSpec.width / aspectSpec.height;
  const padX = 28;
  const padY = compareTake ? 48 : 24;
  const availW = Math.max(180, compareTake ? (monitorSize.width - padX - 18) / 2 : monitorSize.width - padX);
  const availH = Math.max(180, monitorSize.height - padY);
  const fittedStageW = Math.floor(Math.min(availW, availH * stageRatio));
  const fittedStageH = Math.floor(fittedStageW / stageRatio);

  const activeSceneWaypoints =
    patch.sceneOverrides[activeEffectiveScene.id]?.customCursor?.waypoints ??
    sceneWaypoints[activeEffectiveScene.id] ??
    [];

  const handleSavePinDraft = () => {
    if (!pendingPinDraft || !pendingPinDraft.note.trim()) return;
    const newPin: StagePinIssue = {
      id: `pin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      takeNumber: headTake.takeNumber,
      takeHash: headTake.takeHash,
      storyboardId: storyboard.id,
      frame,
      fps,
      timecode: formatTimecode(frame, fps),
      sceneId: activeEffectiveScene.id,
      sceneType: activeEffectiveScene.type,
      sceneIndex: activeSceneIndex,
      localFrame: localFrameInScene,
      box: pendingPinDraft.box,
      note: pendingPinDraft.note.trim(),
      semantic: pendingPinDraft.semantic,
      createdAt: new Date().toISOString(),
    };
    persistDocument({ ...doc, pins: [...doc.pins, newPin] });
    setPendingPinDraft(null);
    playSound("click");
    push({
      variant: "standard",
      title: `已保存帧钉批注 @ ${newPin.timecode}`,
      subtitle: newPin.semantic.breadcrumb,
      durationMs: 2400,
    });
  };

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
        display: "grid",
        gridTemplateRows: "52px minmax(0, 1fr) auto",
        background: "#070D0F",
        color: "#F4F9F7",
        fontFamily: "var(--mc-font-pixel)",
      }}
    >
      {/* 1. TOP NLE WORKSTATION BAR */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 14px",
          background: "#0F1A1E",
          borderBottom: "3px solid #243A40",
          gap: 10,
          overflowX: "auto",
        }}
      >
        {/* Left: Brand + Project Lifecycle */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, paddingRight: 6 }}>
            <PixelIcon name="social_video_clapper" size={22} />
            <strong style={{ fontSize: 15, color: "#FFD54F", letterSpacing: "0.02em" }}>
              VoxelCut 独立剪辑台
            </strong>
          </div>

          <McStoneButton
            size="sm"
            variant="emerald"
            label="+ 新建空白工程"
            onClick={() => {
              const blank = createBlankStarterProject();
              setSceneWaypoints({});
              setCompareTake(null);
              setFrame(42);
              setPlaying(false);
              persistDocument(blank);
              playSound("quest_pop");
              push({ variant: "standard", title: "已新建独立空白动画工程", durationMs: 2200 });
            }}
          />

          <select
            aria-label="从模板新建工程"
            value=""
            onChange={(e) => {
              const tpl = e.target.value;
              if (!tpl) return;
              const cloned = createProjectFromTemplate(
                tpl,
                `proj-${tpl}-${Date.now().toString(36).slice(-4)}`
              );
              setSceneWaypoints({});
              setCompareTake(null);
              setFrame(48);
              setPlaying(false);
              persistDocument(cloned);
              playSound("quest_pop");
              push({
                variant: "standard",
                title: `已基于模板 [${tpl}] 创建独立可编辑副本`,
                durationMs: 2400,
              });
            }}
            style={{
              padding: "5px 8px",
              background: "#15252A",
              border: "2px solid #2F4C54",
              color: "#D7ECEA",
              fontSize: 12,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            <option value="">从 9 套样板克隆新工程...</option>
            <option value="director-showcase">人机协同导演台实测 (16:9)</option>
            <option value="science-explainer">硬核科普 · GPU 显存墙 (16:9)</option>
            <option value="business-commentary">商业解说 · 增长护城河 (16:9)</option>
            <option value="explainer-short">爆款科普 · 飞轮效应 (9:16 竖屏)</option>
            <option value="morph-hammer-review">AI 评测 · Claude Code 视觉锤 (16:9)</option>
            <option value="morph-hammer-short">AI 高手工作流 (9:16 竖屏)</option>
            <option value="claude-review">AI 一镜到底 · 工程接管 (16:9)</option>
            <option value="vertical-short">AI 一镜到底 · 竖屏短视频 (9:16)</option>
            <option value="arena-benchmark">多模型同题竞速横评 (16:9)</option>
          </select>

          <McStoneButton
            size="sm"
            variant="stone"
            label="导入 JSON"
            onClick={() => fileInputRef.current?.click()}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: "none" }}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                const parsed = JSON.parse(await file.text());
                const sb: VoxelVideoStoryboard = parsed.storyboard ?? parsed;
                const pt: DirectorPatchSpec =
                  parsed.patch ?? createEmptyDirectorPatch(sb.id || "imported");
                const errs = validateStoryboard(sb).filter((i) => i.level === "error");
                if (errs.length > 0) throw new Error(errs[0].message);
                const pid = `import-${sb.id || "video"}-${Date.now().toString(36).slice(-4)}`;
                const imported: StudioProjectDocument = {
                  projectId: pid,
                  storyboard: sb,
                  patch: pt,
                  ledger: createTakeLedger(sb, pt, pid),
                  pins: [],
                };
                setSceneWaypoints({});
                setCompareTake(null);
                setFrame(0);
                persistDocument(imported);
                push({ variant: "standard", title: `已导入工程：${sb.title}`, durationMs: 2600 });
              } catch (err) {
                push({
                  variant: "standard",
                  title: "导入 JSON 失败",
                  subtitle: err instanceof Error ? err.message : String(err),
                  durationMs: 3500,
                });
              }
            }}
          />
        </div>

        {/* Center: Global Stage Format Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <SegmentedControl<VideoAspectRatio>
            size="sm"
            accent="emerald"
            value={effectiveStoryboard.aspectRatio}
            onChange={(v) => applyPatchMutation({ type: "set-global", payload: { aspectRatio: v } })}
            options={[
              { value: "16:9", label: "16:9" },
              { value: "9:16", label: "9:16" },
              { value: "4:3", label: "4:3" },
              { value: "1:1", label: "1:1" },
            ]}
          />

          <select
            aria-label="切换主题配色"
            value={effectiveStoryboard.theme}
            onChange={(e) =>
              applyPatchMutation({
                type: "set-global",
                payload: { theme: e.target.value as BiomeThemeId },
              })
            }
            style={{
              padding: "5px 8px",
              background: "#15252A",
              border: "2px solid #2F4C54",
              color: "#FFD54F",
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            <option value="dawn">暗夜 · 通用晨光</option>
            <option value="hidden">暗夜 · 紫金秘境</option>
            <option value="parchment">日间 · 羊皮纸</option>
            <option value="sandstone">日间 · 晴昼砂岩</option>
            <option value="spring">生态 · 春芽</option>
            <option value="summer">生态 · 盛夏</option>
            <option value="autumn">生态 · 金秋</option>
          </select>

          <SegmentedControl<"morph-hammer" | "world-3d" | "sequence">
            size="sm"
            accent="gold"
            value={effectiveStoryboard.cameraMode ?? "morph-hammer"}
            onChange={(m) => applyPatchMutation({ type: "set-global", payload: { cameraMode: m } })}
            options={[
              { value: "morph-hammer", label: "AE视觉锤" },
              { value: "world-3d", label: "3D一镜" },
              { value: "sequence", label: "2D切镜" },
            ]}
          />

          <select
            aria-label="切换背景配乐风格"
            value={effectiveStoryboard.audio?.bgmStyle ?? "tech-pulse"}
            onChange={(e) =>
              applyPatchMutation({
                type: "set-global",
                payload: { bgmStyle: e.target.value as VideoBgmStyle },
              })
            }
            style={{
              padding: "5px 8px",
              background: "#15252A",
              border: "2px solid #2F4C54",
              color: "#6BFFEC",
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            <option value="tech-pulse">配乐: 电子律动 120</option>
            <option value="editorial-groove">配乐: 叙事木琴 114</option>
            <option value="arena-hype">配乐: 竞技高能 126</option>
            <option value="minimal-focus">配乐: 极简留白 102</option>
            <option value="none">配乐: 无BGM</option>
          </select>
        </div>

        {/* Right: Save Status, Undo, TTS & Export */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <PixelBadge variant={studioOnline ? "success" : "info"} size="sm" marquee={false}>
            {diskSavedStatus}
          </PixelBadge>

          {ledger.takes.length > 1 && (
            <McStoneButton
              size="sm"
              variant="stone"
              label="↶ 撤销"
              onClick={() => {
                const prevNum = ledger.takes[ledger.takes.length - 2].takeNumber;
                const { ledger: nextLedger, head } = restoreTakeFromLedger(ledger, prevNum);
                persistDocument({
                  ...doc,
                  storyboard: head.storyboard,
                  patch: head.patch,
                  ledger: nextLedger,
                });
              }}
            />
          )}

          <McStoneButton
            size="sm"
            variant="gold"
            label="导出 MP4 / 审片单页 (E)"
            onClick={() => {
              setPlaying(false);
              setExportModalOpen(true);
            }}
          />

          <PixelBadge variant="info" size="sm" marquee={false}>
            ⇄ 实时同步演示页
          </PixelBadge>

          <a
            href={`${import.meta.env.BASE_URL}#videostudio`}
            style={{
              fontSize: 11.5,
              color: "#8DB0AE",
              textDecoration: "none",
              padding: "4px 8px",
              border: "1px solid #263D43",
              background: "#101B1F",
              whiteSpace: "nowrap",
            }}
          >
            组件库 Demo ↗
          </a>
        </div>
      </header>

      {/* 2. THREE-PANE MAIN EDITING WORKSPACE */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "268px minmax(0, 1fr) 376px",
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        {/* Left: Scene Bin & 21-Archetype Picker */}
        <SceneOutlinerPane
          projectTitle={storyboard.title}
          scenes={effectiveStoryboard.scenes}
          activeSceneIndex={activeSceneIndex}
          fps={fps}
          onChangeProjectTitle={(title) =>
            commitStoryboardEdit({ ...storyboard, title }, `修改工程标题为「${title}」`)
          }
          onSelectScene={(idx) => {
            const sp = sceneSpans[idx];
            if (sp) {
              setPlaying(false);
              setFrame(sp.start + Math.min(54, Math.floor(sp.durationFrames * 0.45)));
            }
          }}
          onInsertScene={(entry: VideoCatalogEntry, afterIdx: number) => {
            const newId = `${entry.type.split("-")[0]}-${Date.now().toString(36).slice(-4)}`;
            const newDur = Math.round(entry.defaultDurationSec * fps);
            const newScene: StoryboardSceneSpec = {
              id: newId,
              type: entry.type,
              label: entry.title,
              durationFrames: newDur,
              camera: "slow-push",
              voiceover: entry.narrativeIntent,
              props: cloneDeep(entry.defaultProps) as StoryboardSceneSpec["props"],
            };
            const nextScenes = [...storyboard.scenes];
            const insertPos = Math.max(0, Math.min(nextScenes.length, afterIdx + 1));
            nextScenes.splice(insertPos, 0, newScene);
            const insertedStart = nextScenes
              .slice(0, insertPos)
              .reduce((acc, sc) => acc + Math.max(1, sc.durationFrames), 0);
            setPlaying(false);
            setFrame(insertedStart + Math.min(54, Math.floor(newDur * 0.45)));
            commitStoryboardEdit(
              { ...storyboard, scenes: nextScenes },
              `插入新分镜 [${entry.title}]`
            );
            playSound("quest_pop");
          }}
          onDuplicateScene={(idx) => {
            const src = cloneDeep(storyboard.scenes[idx]);
            src.id = `${src.id}-copy-${Date.now().toString(36).slice(-3)}`;
            src.label = `${src.label ?? src.type} (副本)`;
            const nextScenes = [...storyboard.scenes];
            nextScenes.splice(idx + 1, 0, src);
            commitStoryboardEdit({ ...storyboard, scenes: nextScenes }, `复制分镜 [${src.label}]`);
            playSound("click");
          }}
          onMoveScene={(idx, dir) => {
            const target = idx + dir;
            if (target < 0 || target >= storyboard.scenes.length) return;
            const nextScenes = [...storyboard.scenes];
            const [moved] = nextScenes.splice(idx, 1);
            nextScenes.splice(target, 0, moved);
            commitStoryboardEdit(
              { ...storyboard, scenes: nextScenes },
              `移动分镜 [${moved.label ?? moved.id}]`
            );
          }}
          onDeleteScene={(idx) => {
            if (storyboard.scenes.length <= 1) return;
            const removed = storyboard.scenes[idx];
            const nextScenes = storyboard.scenes.filter((_, i) => i !== idx);
            setFrame(0);
            commitStoryboardEdit(
              { ...storyboard, scenes: nextScenes },
              `删除分镜 [${removed.label ?? removed.id}]`
            );
          }}
        />

        {/* Center: Full-Size Stage Monitor + Mode Bar */}
        <main
          style={{
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            background: "#060B0D",
            overflow: "hidden",
          }}
        >
          {/* Monitor Toolbar */}
          <div
            style={{
              padding: "7px 12px",
              background: "#0B1417",
              borderBottom: "2px solid #1C2E33",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <McStoneButton
                size="sm"
                variant={playing ? "gold" : "emerald"}
                leftIcon={playing ? "minus" : "play"}
                label={playing ? "暂停 (Space)" : "播放 (Space)"}
                onClick={() => setPlaying((p) => !p)}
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
              <SegmentedControl<StageInteractionMode>
                size="sm"
                accent="emerald"
                value={interactionMode}
                onChange={(m) => {
                  setInteractionMode(m);
                  if (m !== "preview") setPlaying(false);
                }}
                options={[
                  { value: "preview", label: "纯净监看" },
                  { value: "spline", label: "✦ 轨迹/聚光直拖" },
                  { value: "pin", label: "帧钉批注" },
                ]}
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <McStoneButton
                size="sm"
                variant={showSafeZone ? "redstone" : "stone"}
                label={showSafeZone ? "安全区:开" : "安全区:关"}
                onClick={() => setShowSafeZone((v) => !v)}
              />
              <McStoneButton
                size="sm"
                variant={effectiveStoryboard.showSubtitles ? "gold" : "stone"}
                label={effectiveStoryboard.showSubtitles ? "字幕:开" : "字幕:关"}
                onClick={() =>
                  applyPatchMutation({
                    type: "set-global",
                    payload: { showSubtitles: !effectiveStoryboard.showSubtitles },
                  })
                }
              />
              <McStoneButton
                size="sm"
                variant={masterVoiceOn ? "gold" : "stone"}
                leftIcon={masterVoiceOn ? "volume-on" : "volume-off"}
                label={masterVoiceOn ? "人声母带:开" : "人声母带:关"}
                onClick={() => {
                  const next = !masterVoiceOn;
                  setMasterVoiceOn(next);
                  if (next) setLiveAudio(false);
                  if (masterAudioRef.current) masterAudioRef.current.currentTime = frame / fps;
                }}
              />
              <McStoneButton
                size="sm"
                variant={liveAudio ? "emerald" : "stone"}
                leftIcon={liveAudio ? "volume-on" : "volume-off"}
                label={liveAudio ? "随帧音效:开" : "随帧音效:关"}
                onClick={() => {
                  const next = !liveAudio;
                  setLiveAudio(next);
                  if (next) setMasterVoiceOn(false);
                }}
              />
              <audio
                ref={masterAudioRef}
                src={resolveAsset(doc.customAudioUrl || `/sfx/${storyboard.id}.wav`)}
                preload="none"
                style={{ display: "none" }}
              />
            </div>
          </div>

          {/* Auto-Fitted Viewport Canvas Area (absolute inner layer prevents child size from inflating ResizeObserver box) */}
          <div
            ref={monitorBoxRef}
            style={{
              position: "relative",
              flex: 1,
              minHeight: 0,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 14,
                padding: 10,
                overflow: "hidden",
              }}
            >
              {compareTake && (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                  <PixelBadge variant="info" size="sm" marquee={false}>
                    历史对照：{formatTakeBadge(compareTake.takeNumber)} · {compareTake.takeHash.slice(0, 6)}
                  </PixelBadge>
                  <div
                    style={{
                      width: fittedStageW,
                      height: fittedStageH,
                      border: "3px solid #355259",
                      boxSizing: "content-box",
                      overflow: "hidden",
                    }}
                  >
                    <StoryboardPlayer
                      key={`cmp-${compareTake.storyboard.aspectRatio}-${fittedStageW}`}
                      storyboard={compareTake.storyboard}
                      patch={compareTake.patch}
                      showSafeZone={showSafeZone}
                      frame={frame}
                      fps={fps}
                    />
                  </div>
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                {compareTake && (
                  <PixelBadge variant="legendary" size="sm" marquee={false}>
                    当前实时：{formatTakeBadge(headTake.takeNumber)} · {headTake.takeHash.slice(0, 6)}
                  </PixelBadge>
                )}
                <div
                  style={{
                    position: "relative",
                    width: fittedStageW,
                    height: fittedStageH,
                    border: "3px solid #FFD54F",
                    boxSizing: "content-box",
                    boxShadow: "0 12px 36px rgba(0, 0, 0, 0.72)",
                    overflow: "hidden",
                  }}
                >
                  <StoryboardPlayer
                    key={`live-${effectiveStoryboard.aspectRatio}-${fittedStageW}`}
                    storyboard={storyboard}
                    patch={patch}
                    showSafeZone={showSafeZone}
                    frame={frame}
                    fps={fps}
                    onReportSceneWaypoints={handleReportSceneWaypoints}
                  />
                  <StageDirectManipulator
                    mode={interactionMode}
                    sceneId={activeEffectiveScene.id}
                    sceneType={activeEffectiveScene.type}
                    sceneIndex={activeSceneIndex}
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
                    ) =>
                      applyPatchMutation(
                        { type: "set-waypoint", sceneId: scId, waypointId: wpId, payload: ov },
                        commit
                      )
                    }
                    onCommitLoupePosition={(
                      scId: string,
                      xPct: number,
                      yPct: number,
                      commit: boolean
                    ) => {
                      const prevL = patch.sceneOverrides[scId]?.focusLoupe;
                      applyPatchMutation(
                        {
                          type: "set-scene",
                          sceneId: scId,
                          payload: {
                            focusLoupe: {
                              enabled: true,
                              xPercent: xPct,
                              yPercent: yPct,
                              label: prevL?.label,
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
                </div>
              </div>
            </div>
          </div>

          {/* Inline Stage-Pin Note Bar */}
          {pendingPinDraft && (
            <div
              style={{
                padding: "8px 12px",
                background: "#16262B",
                borderTop: "2px solid #FFD54F",
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <span style={{ fontSize: 11.5, fontWeight: 900, color: "#6BFFEC", fontFamily: "var(--mc-font-mono)" }}>
                {pendingPinDraft.semantic.breadcrumb}
              </span>
              <div style={{ flex: 1, minWidth: 200 }}>
                <PixelInput
                  value={pendingPinDraft.note}
                  placeholder="输入该区域的修改批注（回车保存）..."
                  onChange={(e) => setPendingPinDraft({ ...pendingPinDraft, note: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSavePinDraft();
                    if (e.key === "Escape") setPendingPinDraft(null);
                  }}
                />
              </div>
              <McStoneButton size="sm" variant="emerald" label="保存批注" onClick={handleSavePinDraft} />
              <McStoneButton size="sm" variant="stone" label="取消" onClick={() => setPendingPinDraft(null)} />
            </div>
          )}
        </main>

        {/* Right: Live Property Form, Camera Rig, JSON Source & Pins/Takes */}
        <SceneInspectorPane
          storyboard={storyboard}
          effectiveScene={activeEffectiveScene}
          sceneIndex={activeSceneIndex}
          patch={patch}
          ledger={ledger}
          pins={pins}
          compareTake={compareTake}
          fps={fps}
          studioOnline={studioOnline}
          synthesizingTts={synthesizingTts}
          onUpdateSceneSpec={(nextScene, summary) => {
            // Clear duration override in patch if user edited duration directly in inspector
            const nextPatch = cloneDeep(patch);
            if (
              nextPatch.sceneOverrides[nextScene.id]?.durationFrames !== undefined &&
              nextScene.durationFrames !== storyboard.scenes[activeSceneIndex]?.durationFrames
            ) {
              delete nextPatch.sceneOverrides[nextScene.id].durationFrames;
            }
            const nextScenes = storyboard.scenes.map((sc, i) =>
              i === activeSceneIndex ? nextScene : sc
            );
            commitStoryboardEdit({ ...storyboard, scenes: nextScenes }, summary, nextPatch);
          }}
          onReplaceFullStoryboard={(nextSb, summary) => commitStoryboardEdit(nextSb, summary)}
          onNudgeRig={(scId, delta: Partial<CameraRigOffset>) =>
            applyPatchMutation({ type: "set-scene", sceneId: scId, payload: { rigOffset: delta } })
          }
          onToggleLoupe={(scId, label) => {
            const prevL = patch.sceneOverrides[scId]?.focusLoupe;
            const isJustLabelEdit = prevL?.enabled && label !== undefined && label !== prevL.label;
            const nextEnabled = isJustLabelEdit ? true : !prevL?.enabled;
            if (nextEnabled) {
              setPlaying(false);
              setInteractionMode("spline");
            }
            applyPatchMutation({
              type: "set-scene",
              sceneId: scId,
              payload: {
                focusLoupe: {
                  enabled: nextEnabled,
                  xPercent: prevL?.xPercent ?? 52,
                  yPercent: prevL?.yPercent ?? 48,
                  label: label ?? prevL?.label ?? activeEffectiveScene.label,
                },
              },
            });
          }}
          onInjectOrRemoveCursor={(scId, enable) => {
            setPlaying(false);
            if (!enable) {
              applyPatchMutation({
                type: "set-scene",
                sceneId: scId,
                payload: { customCursor: undefined },
              });
              return;
            }
            setInteractionMode("spline");
            const dur = activeEffectiveScene.durationFrames;
            applyPatchMutation({
              type: "set-scene",
              sceneId: scId,
              payload: {
                customCursor: {
                  id: `cursor-${scId}`,
                  variant: "pointer",
                  waypoints: [
                    { id: "wp-0", frame: 8, xPercent: 22, yPercent: 70 },
                    {
                      id: "wp-1",
                      frame: Math.max(16, Math.min(dur - 12, 48)),
                      xPercent: 68,
                      yPercent: 44,
                      click: true,
                      label: "关键操作",
                      accent: "gold",
                    },
                  ],
                },
              },
            });
          }}
          onResetScenePatch={(scId) => applyPatchMutation({ type: "reset-scene", sceneId: scId })}
          onResetAllPatch={() => applyPatchMutation({ type: "reset-all" })}
          onTriggerTtsSync={handleTriggerTtsSync}
          onSeek={(f) => {
            setPlaying(false);
            setFrame(f);
          }}
          onDeletePin={(pinId) =>
            persistDocument({ ...doc, pins: doc.pins.filter((p) => p.id !== pinId) })
          }
          onCompareTake={setCompareTake}
          onRestoreTake={(num) => {
            const { ledger: nextLedger, head } = restoreTakeFromLedger(ledger, num);
            persistDocument({
              ...doc,
              storyboard: head.storyboard,
              patch: head.patch,
              ledger: nextLedger,
            });
            setCompareTake(null);
          }}
          onNotify={(title, subtitle) => {
            playSound("toggle_on");
            push({ variant: "standard", title, subtitle, durationMs: 2600 });
          }}
        />
      </div>

      {/* 3. BOTTOM FULL-WIDTH FOUR-TRACK SEQUENCER */}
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
        onSetRange={(nextIn, nextOut) =>
          applyPatchMutation({
            type: "set-global",
            payload: { inFrame: nextIn, outFrame: nextOut },
          })
        }
        onTrimSceneDuration={(scId, nextDur) =>
          applyPatchMutation({
            type: "set-scene",
            sceneId: scId,
            payload: { durationFrames: nextDur },
          })
        }
        onInjectCustomCursor={(scId) => {
          setPlaying(false);
          setInteractionMode("spline");
          const dur = activeEffectiveScene.durationFrames;
          applyPatchMutation({
            type: "set-scene",
            sceneId: scId,
            payload: {
              customCursor: {
                id: `cursor-${scId}`,
                variant: "pointer",
                waypoints: [
                  { id: "wp-0", frame: 8, xPercent: 22, yPercent: 70 },
                  {
                    id: "wp-1",
                    frame: Math.max(16, Math.min(dur - 12, 48)),
                    xPercent: 68,
                    yPercent: 44,
                    click: true,
                    label: "关键操作",
                    accent: "gold",
                  },
                ],
              },
            },
          });
        }}
        onSelectSplineSegment={(_, segIdx) => {
          setPlaying(false);
          setSelectedSegmentIdx(segIdx);
          setInteractionMode("spline");
        }}
      />

      {/* Export Modal */}
      <DirectorExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        projectId={doc.projectId}
        storyboard={storyboard}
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
    </div>
  );
};
