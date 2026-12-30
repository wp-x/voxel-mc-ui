import React, { useMemo, useState } from "react";
import { evaluateSpring } from "../../core";
import type { BiomeThemeId, McBaseProps, MotionTimelineProps } from "../../core";
import { extractStoryboardAudioCues } from "../catalog";
import type { StoryboardSceneSpec, VoxelVideoStoryboard } from "../catalog";
import { ChapterBumper } from "../creator/ChapterBumper";
import { ConceptReframeCard } from "../creator/ConceptReframeCard";
import { PresenterFrame } from "../creator/PresenterFrame";
import { SpotlightLoupe } from "../creator/SpotlightLoupe";
import { DirectorSceneProvider } from "../director/DirectorSceneContext";
import type { KinematicWaypoint } from "../director/kinematics";
import {
  applyDirectorPatch,
  type DirectorPatchSpec,
  type SceneDirectorOverride,
} from "../director/patchProtocol";
import { ActionCursor } from "../stage/ActionCursor";
import { CameraWorld3D } from "../stage/CameraWorld3D";
import type { World3DSceneItem } from "../stage/CameraWorld3D";
import { MorphHammerStage } from "../stage/MorphHammerStage";
import type { MorphHammerSceneItem } from "../stage/MorphHammerStage";
import { SceneSequence } from "../stage/SceneSequence";
import type { VideoSceneItem } from "../stage/SceneSequence";
import { VideoCameraRig } from "../stage/VideoCameraRig";
import { VideoStage } from "../stage/VideoStage";
import type { VideoAspectRatio } from "../types";
import { AgentComposerScene } from "./AgentComposerScene";
import { AgentThinkingBeat } from "./AgentThinkingBeat";
import { ApprovalGateScene } from "./ApprovalGateScene";
import { ArenaDuelScene } from "./ArenaDuelScene";
import { BeforeAfterWipeScene } from "./BeforeAfterWipeScene";
import { CodeEditorScene } from "./CodeEditorScene";
import { DiffToOutcomeScene } from "./DiffToOutcomeScene";
import { MeasuredBarsScene } from "./MeasuredBarsScene";
import { Voxel3DChartScene } from "./Voxel3DChartScene";
import { SubagentChorusScene } from "./SubagentChorusScene";
import { TerminalSessionScene } from "./TerminalSessionScene";
import { ToolCircuitTrace } from "./ToolCircuitTrace";
import { WorkspaceSimulationScene } from "./WorkspaceSimulationScene";
import { AnatomyCutawayScene } from "../explainer/AnatomyCutawayScene";
import { CausalFlywheelScene } from "../explainer/CausalFlywheelScene";
import { EvidenceDossierScene } from "../explainer/EvidenceDossierScene";
import { FunnelFlowScene } from "../explainer/FunnelFlowScene";
import { MatrixQuadrantScene } from "../explainer/MatrixQuadrantScene";
import { TimelineChronicleScene } from "../explainer/TimelineChronicleScene";

export interface StoryboardPlayerProps extends MotionTimelineProps, McBaseProps {
  storyboard: VoxelVideoStoryboard;
  /** Optional non-destructive DirectorPatchSpec (cursor bends, 3D rig offsets, loupes, scene trims). */
  patch?: DirectorPatchSpec | null;
  /** Override storyboard aspect ratio dynamically (e.g. preview 16:9 & 9:16 side-by-side). */
  aspectRatio?: VideoAspectRatio;
  /** Override storyboard theme dynamically. */
  theme?: BiomeThemeId;
  /** Override 3D one-take world camera, visual-hammer morph engine, or classic 2D sequence mode. */
  cameraMode?: "world-3d" | "morph-hammer" | "sequence";
  showSafeZone?: boolean;
  /** Override presenter overlay visibility. */
  showPresenter?: boolean;
  /** Renders scene voiceover narration inside the reserved bottom subtitle safe zone. */
  showSubtitles?: boolean;
  enableLiveAudio?: boolean;
  loop?: boolean;
  paused?: boolean;
  fixedViewport?: boolean;
  onFrameChange?: (frame: number) => void;
  /** Internal inspector hook receiving resolved cursor waypoints from mounted scenes. */
  onReportSceneWaypoints?: (sceneId: string, waypoints: KinematicWaypoint[]) => void;
}

function renderSceneContent(
  spec: StoryboardSceneSpec,
  localFrame: number,
  durationFrames: number,
  fps: number,
  staticMode: boolean
): React.ReactNode {
  const common = { frame: localFrame, fps, staticMode };

  switch (spec.type) {
    case "chapter-bumper":
      return <ChapterBumper {...(spec.props as React.ComponentProps<typeof ChapterBumper>)} {...common} />;
    case "concept-reframe":
      return <ConceptReframeCard {...(spec.props as React.ComponentProps<typeof ConceptReframeCard>)} {...common} />;
    case "workspace-simulation":
      return <WorkspaceSimulationScene {...(spec.props as React.ComponentProps<typeof WorkspaceSimulationScene>)} {...common} />;
    case "terminal-session":
      return <TerminalSessionScene {...(spec.props as React.ComponentProps<typeof TerminalSessionScene>)} {...common} />;
    case "code-editor":
      return <CodeEditorScene {...(spec.props as React.ComponentProps<typeof CodeEditorScene>)} {...common} />;
    case "agent-composer":
      return <AgentComposerScene {...(spec.props as React.ComponentProps<typeof AgentComposerScene>)} {...common} />;
    case "agent-thinking":
      return <AgentThinkingBeat {...(spec.props as React.ComponentProps<typeof AgentThinkingBeat>)} durationFrames={durationFrames} {...common} />;
    case "tool-circuit":
      return <ToolCircuitTrace {...(spec.props as React.ComponentProps<typeof ToolCircuitTrace>)} {...common} />;
    case "approval-gate":
      return <ApprovalGateScene {...(spec.props as React.ComponentProps<typeof ApprovalGateScene>)} {...common} />;
    case "subagent-chorus":
      return <SubagentChorusScene {...(spec.props as React.ComponentProps<typeof SubagentChorusScene>)} {...common} />;
    case "diff-to-outcome":
      return <DiffToOutcomeScene {...(spec.props as React.ComponentProps<typeof DiffToOutcomeScene>)} {...common} />;
    case "arena-duel":
      return <ArenaDuelScene {...(spec.props as React.ComponentProps<typeof ArenaDuelScene>)} {...common} />;
    case "measured-bars":
      return <MeasuredBarsScene {...(spec.props as React.ComponentProps<typeof MeasuredBarsScene>)} {...common} />;
    case "voxel-3d-chart":
      return <Voxel3DChartScene {...(spec.props as React.ComponentProps<typeof Voxel3DChartScene>)} {...common} />;
    case "before-after-wipe":
      return <BeforeAfterWipeScene {...(spec.props as React.ComponentProps<typeof BeforeAfterWipeScene>)} {...common} />;
    case "anatomy-cutaway":
      return <AnatomyCutawayScene {...(spec.props as React.ComponentProps<typeof AnatomyCutawayScene>)} {...common} />;
    case "funnel-flow":
      return <FunnelFlowScene {...(spec.props as React.ComponentProps<typeof FunnelFlowScene>)} {...common} />;
    case "timeline-chronicle":
      return <TimelineChronicleScene {...(spec.props as React.ComponentProps<typeof TimelineChronicleScene>)} {...common} />;
    case "evidence-dossier":
      return <EvidenceDossierScene {...(spec.props as React.ComponentProps<typeof EvidenceDossierScene>)} {...common} />;
    case "causal-flywheel":
      return <CausalFlywheelScene {...(spec.props as React.ComponentProps<typeof CausalFlywheelScene>)} {...common} />;
    case "matrix-quadrant":
      return <MatrixQuadrantScene {...(spec.props as React.ComponentProps<typeof MatrixQuadrantScene>)} {...common} />;
  }
}

function wrapSceneWithDirectorOverrides(
  spec: StoryboardSceneSpec,
  sceneStartFrame: number,
  localFrame: number,
  durationFrames: number,
  fps: number,
  staticMode: boolean,
  override?: SceneDirectorOverride,
  onReportWaypoints?: (sceneId: string, waypoints: KinematicWaypoint[]) => void
): React.ReactNode {
  const coreNode = renderSceneContent(spec, localFrame, durationFrames, fps, staticMode);
  const loupe = override?.focusLoupe;
  const customCursor = override?.customCursor;

  const decorated = (
    <div
      data-mc-component={spec.type}
      data-mc-slot={spec.id}
      style={{ position: "relative", width: "100%", height: "100%" }}
    >
      {loupe?.enabled ? (
        <SpotlightLoupe
          targetRect={{
            x: Math.max(2, Math.min(82, loupe.xPercent - 12)),
            y: Math.max(2, Math.min(80, loupe.yPercent - 12)),
            w: 24,
            h: 24,
          }}
          title={loupe.label || spec.label || "关键细节锁定"}
          revealFrame={6}
          frame={localFrame}
          fps={fps}
          staticMode={staticMode}
        >
          {coreNode}
        </SpotlightLoupe>
      ) : (
        coreNode
      )}
      {customCursor && customCursor.waypoints.length > 0 && (
        <ActionCursor
          cursorId={customCursor.id}
          variant={customCursor.variant}
          waypoints={customCursor.waypoints}
          frame={localFrame}
          fps={fps}
          staticMode={staticMode}
        />
      )}
    </div>
  );

  return (
    <DirectorSceneProvider
      value={{
        sceneId: spec.id,
        sceneStartFrame,
        sceneDurationFrames: durationFrames,
        override,
        onReportWaypoints,
      }}
    >
      {decorated}
    </DirectorSceneProvider>
  );
}

function renderSceneBody(
  spec: StoryboardSceneSpec,
  sceneStartFrame: number,
  localFrame: number,
  durationFrames: number,
  fps: number,
  staticMode: boolean,
  override?: SceneDirectorOverride,
  onReportWaypoints?: (sceneId: string, waypoints: KinematicWaypoint[]) => void
): React.ReactNode {
  return (
    <VideoCameraRig
      preset={spec.camera ?? "static"}
      durationFrames={durationFrames}
      shakeFrames={spec.cameraShakeFrames}
      rigOffset={override?.rigOffset}
      frame={localFrame}
      fps={fps}
      staticMode={staticMode}
    >
      {wrapSceneWithDirectorOverrides(
        spec,
        sceneStartFrame,
        localFrame,
        durationFrames,
        fps,
        staticMode,
        override,
        onReportWaypoints
      )}
    </VideoCameraRig>
  );
}

/**
 * End-to-end declarative JSON Storyboard player & headless render target.
 */
export const StoryboardPlayer: React.FC<StoryboardPlayerProps> = ({
  storyboard: rawStoryboard,
  patch,
  aspectRatio,
  theme,
  cameraMode,
  showSafeZone = false,
  showPresenter,
  showSubtitles,
  enableLiveAudio = false,
  loop = false,
  paused = false,
  fixedViewport = false,
  onFrameChange,
  onReportSceneWaypoints,
  frame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const storyboard = useMemo(
    () => (patch ? applyDirectorPatch(rawStoryboard, patch) : rawStoryboard),
    [rawStoryboard, patch]
  );
  const fps = fpsProp ?? storyboard.fps ?? 30;
  const activeAspect = aspectRatio ?? storyboard.aspectRatio;
  const activeTheme = theme ?? storyboard.theme;
  const activeCameraMode = cameraMode ?? storyboard.cameraMode ?? "world-3d";
  const isPortrait = activeAspect === "9:16";
  const presenterEnabled = showPresenter ?? Boolean(storyboard.presenter?.enabled);
  const subtitlesEnabled = showSubtitles ?? Boolean(storyboard.showSubtitles);

  const [trackedFrame, setTrackedFrame] = useState(0);
  const activeGlobalFrame = frame ?? trackedFrame;

  const audioCues = useMemo(
    () => extractStoryboardAudioCues(rawStoryboard, patch),
    [rawStoryboard, patch]
  );

  const sceneStartFrames = useMemo(() => {
    const starts: number[] = [];
    let acc = 0;
    for (const sc of storyboard.scenes) {
      starts.push(acc);
      acc += Math.max(1, sc.durationFrames);
    }
    return starts;
  }, [storyboard.scenes]);

  const activeSceneMeta = useMemo(() => {
    if (storyboard.scenes.length === 0) return null;
    let cursor = 0;
    for (let i = 0; i < storyboard.scenes.length; i++) {
      const sc = storyboard.scenes[i];
      const dur = Math.max(1, sc.durationFrames);
      if (activeGlobalFrame >= cursor && (activeGlobalFrame < cursor + dur || i === storyboard.scenes.length - 1)) {
        return { spec: sc, index: i, localFrame: Math.max(0, activeGlobalFrame - cursor) };
      }
      cursor += dur;
    }
    return { spec: storyboard.scenes[0], index: 0, localFrame: 0 };
  }, [storyboard.scenes, activeGlobalFrame]);

  const subtitleOverlay = useMemo(() => {
    if (!subtitlesEnabled || !activeSceneMeta || !activeSceneMeta.spec.voiceover) return null;
    const pop = staticMode
      ? 1
      : evaluateSpring({ frame: activeSceneMeta.localFrame, fps, damping: 18, stiffness: 240, mass: 0.65 });
    return (
      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: isPortrait ? 92 : 12,
          zIndex: 55,
          pointerEvents: "none",
          width: isPortrait ? "88%" : "auto",
          maxWidth: isPortrait ? "88%" : "84%",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          padding: isPortrait ? "12px 22px" : "8px 24px",
          background: isPortrait ? "rgba(9, 15, 18, 0.86)" : "rgba(9, 15, 18, 0.88)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
          color: "#F8FBF9",
          borderRadius: isPortrait ? 10 : 8,
          border: isPortrait
            ? "2px solid rgba(255, 213, 79, 0.42)"
            : "2px solid rgba(78, 232, 155, 0.36)",
          boxShadow: isPortrait
            ? "inset 0 2px 0 rgba(255, 213, 79, 0.72), 0 10px 24px rgba(0, 0, 0, 0.48)"
            : "inset 0 2px 0 rgba(255, 213, 79, 0.56), 0 6px 18px rgba(0, 0, 0, 0.44)",
          transform: `translateX(-50%) translateY(${((1 - pop) * 10).toFixed(1)}px)`,
          opacity: Math.min(1, pop * 1.45),
        }}
      >
        <span
          style={{
            fontSize: isPortrait ? 28 : 22,
            fontWeight: 800,
            lineHeight: isPortrait ? 1.34 : 1.32,
            letterSpacing: "0.02em",
            color: "#F8FBF9",
            textAlign: "center",
            textShadow: "0 2px 6px rgba(0, 0, 0, 0.72)",
            textWrap: "balance",
          }}
        >
          {activeSceneMeta.spec.voiceover}
        </span>
      </div>
    );
  }, [subtitlesEnabled, activeSceneMeta, isPortrait, fps, staticMode]);

  const sceneItems = useMemo<VideoSceneItem[]>(
    () =>
      storyboard.scenes.map((spec, idx) => ({
        id: spec.id,
        durationFrames: spec.durationFrames,
        transition: spec.transition,
        transitionFrames: spec.transitionFrames,
        render: (localFrame, durationFrames) =>
          renderSceneBody(
            spec,
            sceneStartFrames[idx] ?? 0,
            localFrame,
            durationFrames,
            fps,
            staticMode,
            patch?.sceneOverrides?.[spec.id],
            onReportSceneWaypoints
          ),
      })),
    [storyboard, sceneStartFrames, fps, staticMode, patch, onReportSceneWaypoints]
  );

  const world3DItems = useMemo<World3DSceneItem[]>(
    () =>
      storyboard.scenes.map((spec, idx) => {
        const accentColor =
          spec.type === "workspace-simulation" ||
          spec.type === "funnel-flow" ||
          spec.type === "timeline-chronicle"
            ? "rgba(255, 213, 79, 0.24)"
            : spec.type === "terminal-session" || spec.type === "anatomy-cutaway"
              ? "rgba(107, 255, 236, 0.24)"
              : spec.type === "code-editor" ||
                  spec.type === "tool-circuit" ||
                  spec.type === "causal-flywheel"
                ? "rgba(78, 232, 155, 0.24)"
                : spec.type === "evidence-dossier"
                  ? "rgba(239, 83, 80, 0.24)"
                  : spec.type === "arena-duel" ||
                      spec.type === "subagent-chorus" ||
                      spec.type === "matrix-quadrant"
                    ? "rgba(197, 155, 255, 0.26)"
                    : "rgba(255, 213, 79, 0.22)";

        const preferredHeight = isPortrait
          ? spec.type === "measured-bars" ||
            spec.type === "tool-circuit" ||
            spec.type === "voxel-3d-chart" ||
            spec.type === "anatomy-cutaway" ||
            spec.type === "causal-flywheel" ||
            spec.type === "matrix-quadrant" ||
            spec.type === "funnel-flow" ||
            spec.type === "timeline-chronicle" ||
            spec.type === "evidence-dossier"
            ? 1240
            : undefined
          : 856;

        return {
          id: spec.id,
          durationFrames: spec.durationFrames,
          shakeFrames: spec.cameraShakeFrames,
          accentColor,
          preferredHeight,
          render: (localFrame, durationFrames) =>
            renderSceneBody(
              spec,
              sceneStartFrames[idx] ?? 0,
              localFrame,
              durationFrames,
              fps,
              staticMode,
              patch?.sceneOverrides?.[spec.id],
              onReportSceneWaypoints
            ),
        };
      }),
    [storyboard, sceneStartFrames, fps, staticMode, isPortrait, patch, onReportSceneWaypoints]
  );

  const morphHammerItems = useMemo<MorphHammerSceneItem[]>(
    () =>
      storyboard.scenes.map((spec, idx) => {
        const accentColor =
          spec.type === "workspace-simulation" ||
          spec.type === "funnel-flow" ||
          spec.type === "timeline-chronicle"
            ? "#FFD54F"
            : spec.type === "terminal-session" || spec.type === "anatomy-cutaway"
              ? "#6BFFEC"
              : spec.type === "code-editor" ||
                  spec.type === "tool-circuit" ||
                  spec.type === "voxel-3d-chart" ||
                  spec.type === "causal-flywheel"
                ? "#4EE89B"
                : spec.type === "evidence-dossier"
                  ? "#EF5350"
                  : spec.type === "arena-duel" ||
                      spec.type === "subagent-chorus" ||
                      spec.type === "matrix-quadrant"
                    ? "#C59BFF"
                    : "#FFD54F";

        const isFrameless = spec.type === "voxel-3d-chart";
        const preferredHeight = isPortrait
          ? spec.type === "measured-bars" ||
            spec.type === "tool-circuit" ||
            spec.type === "anatomy-cutaway" ||
            spec.type === "causal-flywheel" ||
            spec.type === "matrix-quadrant" ||
            spec.type === "funnel-flow" ||
            spec.type === "timeline-chronicle" ||
            spec.type === "evidence-dossier"
            ? 1240
            : undefined
          : isFrameless
            ? undefined
            : 864;

        return {
          id: spec.id,
          sceneType: spec.type,
          durationFrames: spec.durationFrames,
          shakeFrames: spec.cameraShakeFrames,
          accentColor,
          preferredHeight,
          frameless: isFrameless,
          outHammer: spec.morphHammer,
          render: (localFrame, durationFrames) =>
            renderSceneBody(
              spec,
              sceneStartFrames[idx] ?? 0,
              localFrame,
              durationFrames,
              fps,
              staticMode,
              patch?.sceneOverrides?.[spec.id],
              onReportSceneWaypoints
            ),
        };
      }),
    [storyboard, sceneStartFrames, fps, staticMode, isPortrait, patch, onReportSceneWaypoints]
  );

  const sequenceEl = (
    <SceneSequence
      scenes={sceneItems}
      audioCues={audioCues}
      enableLiveAudio={enableLiveAudio}
      loop={loop}
      paused={paused}
      onFrameChange={(nextF) => {
        if (frame === undefined) setTrackedFrame(nextF);
        onFrameChange?.(nextF);
      }}
      frame={frame}
      fps={fps}
      staticMode={staticMode}
    />
  );

  const unifiedPortraitHeader = presenterEnabled && Boolean(storyboard.presenter) && isPortrait;
  const isWorld3D = activeCameraMode === "world-3d";
  const isMorphHammer = activeCameraMode === "morph-hammer";
  const isFullBleedDirector = isWorld3D || isMorphHammer;

  // In 3D director modes, float the persistent Presenter HUD cleanly in overlaySlot (un-tilted by 3D transforms!)
  const combinedOverlay = (
    <>
      {isFullBleedDirector && presenterEnabled && storyboard.presenter && (
        <div
          style={
            isPortrait
              ? {
                  position: "absolute",
                  top: 38,
                  left: 36,
                  right: 36,
                  zIndex: 35,
                  pointerEvents: "none",
                }
              : {
                  position: "absolute",
                  top: 20,
                  left: 24,
                  zIndex: 35,
                  pointerEvents: "none",
                  transform: "scale(0.86)",
                  transformOrigin: "top left",
                }
          }
        >
          <PresenterFrame
            layout={isPortrait ? "split" : "pip"}
            mode={storyboard.presenter.mode ?? "avatar"}
            name={storyboard.presenter.name}
            role={storyboard.presenter.role}
            seriesLabel={unifiedPortraitHeader ? storyboard.watermark?.label : undefined}
            sceneIndex={activeSceneMeta?.index ?? 0}
            totalScenes={storyboard.scenes.length}
            avatarIcon={storyboard.presenter.avatarIcon}
            mood={activeSceneMeta?.spec.presenterMood ?? "实测拆解"}
            speaking
            frame={activeGlobalFrame}
            fps={fps}
            staticMode={staticMode}
            style={isPortrait ? { height: "auto" } : { position: "relative", top: 0, left: 0 }}
          />
        </div>
      )}
      {subtitleOverlay}
    </>
  );

  return (
    <VideoStage
      aspectRatio={activeAspect}
      theme={activeTheme}
      backdrop={storyboard.backdrop ?? "voxel-grid"}
      showSafeZone={showSafeZone}
      fullBleed={isFullBleedDirector}
      watermark={unifiedPortraitHeader ? undefined : storyboard.watermark}
      fixedViewport={fixedViewport}
      overlaySlot={combinedOverlay}
      frame={frame}
      fps={fps}
      staticMode={staticMode}
      className={className}
      style={style}
    >
      {isMorphHammer ? (
        <MorphHammerStage scenes={morphHammerItems} />
      ) : isWorld3D ? (
        <CameraWorld3D
          scenes={world3DItems}
          audioCues={audioCues}
          enableLiveAudio={enableLiveAudio}
          loop={loop}
          paused={paused}
          opticalOffsetY={unifiedPortraitHeader ? 36 : 12}
          onFrameChange={(nextF) => {
            if (frame === undefined) setTrackedFrame(nextF);
            onFrameChange?.(nextF);
          }}
          frame={frame}
          fps={fps}
          staticMode={staticMode}
        />
      ) : presenterEnabled && storyboard.presenter ? (
        <PresenterFrame
          layout="split"
          mode={storyboard.presenter.mode ?? "avatar"}
          name={storyboard.presenter.name}
          role={storyboard.presenter.role}
          seriesLabel={unifiedPortraitHeader ? storyboard.watermark?.label : undefined}
          sceneIndex={activeSceneMeta?.index ?? 0}
          totalScenes={storyboard.scenes.length}
          avatarIcon={storyboard.presenter.avatarIcon}
          mood={activeSceneMeta?.spec.presenterMood ?? "实测拆解"}
          speaking
          frame={activeGlobalFrame}
          fps={fps}
          staticMode={staticMode}
        >
          {sequenceEl}
        </PresenterFrame>
      ) : (
        sequenceEl
      )}
    </VideoStage>
  );
};
