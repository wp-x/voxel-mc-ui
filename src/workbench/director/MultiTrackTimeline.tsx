import React, { useMemo, useRef, useState } from "react";
import {
  McStoneButton,
  PixelBadge,
  PixelIcon,
  compileSplineSegments,
  formatTimecode,
  type DirectorPatchSpec,
  type KinematicWaypoint,
  type SoundtrackEnvelopeSummary,
  type StagePinIssue,
  type VoxelVideoStoryboard,
} from "../../lib";

export interface SceneTimelineSpan {
  id: string;
  index: number;
  label: string;
  type: string;
  start: number;
  end: number;
  durationFrames: number;
  hasVoiceover: boolean;
  cameraPreset: string;
  hammerKind?: string;
}

export interface MultiTrackTimelineProps {
  storyboard: VoxelVideoStoryboard;
  patch: DirectorPatchSpec;
  envelopes: SoundtrackEnvelopeSummary;
  sceneSpans: SceneTimelineSpan[];
  sceneWaypoints: Record<string, KinematicWaypoint[]>;
  pins: StagePinIssue[];
  frame: number;
  totalFrames: number;
  fps: number;
  inFrame?: number;
  outFrame?: number;
  onSeek: (nextFrame: number) => void;
  onSetRange: (inFrame?: number, outFrame?: number) => void;
  onTrimSceneDuration: (sceneId: string, nextDurationFrames: number) => void;
  onInjectCustomCursor: (sceneId: string) => void;
  onSelectSplineSegment?: (sceneId: string, segmentIndex: number) => void;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

const SCENE_COLORS = [
  "#4EE89B",
  "#6BFFEC",
  "#FFD54F",
  "#C59BFF",
  "#FF9F5A",
  "#5AC8FA",
];

export const MultiTrackTimeline: React.FC<MultiTrackTimelineProps> = ({
  patch,
  envelopes,
  sceneSpans,
  sceneWaypoints,
  pins,
  frame,
  totalFrames,
  fps,
  inFrame,
  outFrame,
  onSeek,
  onSetRange,
  onTrimSceneDuration,
  onInjectCustomCursor,
  onSelectSplineSegment,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [originFrac, setOriginFrac] = useState(0);
  const [hoverInfo, setHoverInfo] = useState<string | null>(null);
  const [trimDrag, setTrimDrag] = useState<{
    sceneId: string;
    startClientX: number;
    initialDur: number;
  } | null>(null);

  const safeTotal = Math.max(1, totalFrames);
  const activeSpan =
    sceneSpans.find((s) => frame >= s.start && frame < s.end) ?? sceneSpans[0];

  const handleZoom = (nextZoom: number, anchorClientX?: number) => {
    const clamped = clamp(Number(nextZoom.toFixed(2)), 1, 16);
    if (clamped === zoom) return;
    const rect = viewportRef.current?.getBoundingClientRect();
    const anchorInView =
      rect && anchorClientX !== undefined
        ? clamp((anchorClientX - rect.left) / Math.max(1, rect.width), 0, 1)
        : clamp((frame / safeTotal - originFrac) * zoom, 0, 1);
    const nextOrigin = clamp(
      originFrac + anchorInView / zoom - anchorInView / clamped,
      0,
      Math.max(0, 1 - 1 / clamped)
    );
    setZoom(clamped);
    setOriginFrac(nextOrigin);
  };

  const handleWheel: React.WheelEventHandler<HTMLDivElement> = (e) => {
    if (!e.deltaX && !e.deltaY) return;
    e.preventDefault();
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect || rect.width < 10) return;

    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const nextOrigin = clamp(
        originFrac + dx / (rect.width * zoom),
        0,
        Math.max(0, 1 - 1 / zoom)
      );
      setOriginFrac(nextOrigin);
    } else {
      const factor = Math.exp(clamp(-e.deltaY * 0.0035, -0.45, 0.45));
      handleZoom(zoom * factor, e.clientX);
    }
  };

  const clientXToFrame = (clientX: number): number => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect || rect.width < 4) return frame;
    const viewRatio = clamp((clientX - rect.left) / rect.width, 0, 1);
    const globalRatio = originFrac + viewRatio / zoom;
    return clamp(Math.round(globalRatio * (safeTotal - 1)), 0, safeTotal - 1);
  };

  // Pre-compile cursor spline pills across all scenes
  const cursorPills = useMemo(() => {
    const list: Array<{
      sceneId: string;
      segIndex: number;
      startFrame: number;
      arriveFrame: number;
      dwellEndFrame: number;
      click: boolean;
      label: string;
    }> = [];
    for (const span of sceneSpans) {
      const customWps = patch.sceneOverrides[span.id]?.customCursor?.waypoints;
      const wps = customWps ?? sceneWaypoints[span.id] ?? [];
      if (wps.length < 2) continue;
      const segs = compileSplineSegments(wps, fps);
      for (const seg of segs) {
        list.push({
          sceneId: span.id,
          segIndex: seg.index,
          startFrame: span.start + seg.departFrame,
          arriveFrame: span.start + seg.arriveFrame,
          dwellEndFrame: Math.min(span.end, span.start + seg.dwellEndFrame),
          click: seg.click,
          label: seg.label || `轨迹 #${seg.index + 1}`,
        });
      }
    }
    return list;
  }, [sceneSpans, patch.sceneOverrides, sceneWaypoints, fps]);

  // Ruler ticks adaptive to zoom
  const rulerTicks = useMemo(() => {
    const approxStepSec = zoom >= 8 ? 0.5 : zoom >= 4 ? 1 : zoom >= 2 ? 2 : 5;
    const stepFrames = Math.max(1, Math.round(approxStepSec * fps));
    const ticks: number[] = [];
    for (let f = 0; f < safeTotal; f += stepFrames) {
      ticks.push(f);
    }
    if (ticks[ticks.length - 1] !== safeTotal - 1) {
      ticks.push(safeTotal - 1);
    }
    return ticks;
  }, [safeTotal, fps, zoom]);

  const playheadPct = (frame / Math.max(1, safeTotal - 1)) * 100;
  const hasRange = inFrame !== undefined || outFrame !== undefined;
  const rangeStart = inFrame ?? 0;
  const rangeEnd = outFrame ?? safeTotal - 1;

  return (
    <div
      data-mc-director-overlay="true"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        padding: 12,
        background: "#0B1315",
        border: "3px solid var(--mc-card-border-outer)",
        boxShadow: "inset 0 2px 0 rgba(0,0,0,0.65)",
      }}
      onPointerMove={(e) => {
        if (!trimDrag) return;
        const rect = viewportRef.current?.getBoundingClientRect();
        if (!rect || rect.width < 10) return;
        const pxPerFrame = (rect.width * zoom) / safeTotal;
        const deltaFrames = Math.round((e.clientX - trimDrag.startClientX) / Math.max(0.2, pxPerFrame));
        const nextDur = clamp(trimDrag.initialDur + deltaFrames, Math.round(fps * 1.2), Math.round(fps * 18));
        onTrimSceneDuration(trimDrag.sceneId, nextDur);
      }}
      onPointerUp={() => {
        if (trimDrag) setTrimDrag(null);
      }}
    >
      {/* Top Timeline Transport & Zoom Bar */}
      <div className="wb-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <div className="wb-row" style={{ gap: 6, flexWrap: "wrap" }}>
          <PixelBadge variant="legendary" size="sm" marquee={false}>
            {formatTimecode(frame, fps)} · F{frame}/{safeTotal - 1}
          </PixelBadge>
          <McStoneButton
            size="sm"
            variant="stone"
            label="◀ -1f"
            onClick={() => onSeek(clamp(frame - 1, 0, safeTotal - 1))}
          />
          <McStoneButton
            size="sm"
            variant="stone"
            label="+1f ▶"
            onClick={() => onSeek(clamp(frame + 1, 0, safeTotal - 1))}
          />
          <McStoneButton
            size="sm"
            variant={inFrame !== undefined ? "emerald" : "stone"}
            label={inFrame !== undefined ? `[ 入点 F${inFrame}` : "[ 设入点 (I)"}
            onClick={() =>
              onSetRange(frame, outFrame !== undefined && outFrame < frame ? undefined : outFrame)
            }
          />
          <McStoneButton
            size="sm"
            variant={outFrame !== undefined ? "emerald" : "stone"}
            label={outFrame !== undefined ? `出点 F${outFrame} ]` : "设出点 (O) ]"}
            onClick={() =>
              onSetRange(inFrame !== undefined && inFrame > frame ? 0 : inFrame, frame)
            }
          />
          {hasRange && (
            <McStoneButton
              size="sm"
              variant="redstone"
              label="清除区间 (X)"
              onClick={() => onSetRange(undefined, undefined)}
            />
          )}
        </div>

        <div className="wb-row" style={{ gap: 6, flexWrap: "wrap" }}>
          {hoverInfo && (
            <span
              style={{
                fontFamily: "var(--mc-font-mono)",
                fontSize: 11.5,
                color: "#6BFFEC",
                padding: "2px 8px",
                background: "#122024",
                border: "1px solid #29464D",
              }}
            >
              {hoverInfo}
            </span>
          )}
          {activeSpan &&
            !patch.sceneOverrides[activeSpan.id]?.customCursor &&
            (sceneWaypoints[activeSpan.id]?.length ?? 0) === 0 && (
              <McStoneButton
                size="sm"
                variant="amethyst"
                label={`+ 给 [${activeSpan.label}] 注入导演指针`}
                onClick={() => onInjectCustomCursor(activeSpan.id)}
              />
            )}
          <McStoneButton
            size="sm"
            variant="stone"
            label="－"
            onClick={() => handleZoom(zoom / 1.4)}
          />
          <McStoneButton
            size="sm"
            variant={zoom > 1.01 ? "gold" : "plaque"}
            label={`${zoom.toFixed(1)}× 全片`}
            onClick={() => {
              setZoom(1);
              setOriginFrac(0);
            }}
          />
          <McStoneButton
            size="sm"
            variant="stone"
            label="＋"
            onClick={() => handleZoom(zoom * 1.4)}
          />
        </div>
      </div>

      {/* Multi-Track Sequencer Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "118px 1fr", gap: 8, alignItems: "stretch" }}>
        {/* Left Track Headers */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 4,
            fontFamily: "var(--mc-font-mono)",
            fontSize: 11,
            fontWeight: 800,
            color: "#9AB5B3",
          }}
        >
          <div style={{ height: 22, display: "flex", alignItems: "center", gap: 5, paddingLeft: 6, color: "#FFD54F" }}>
            <PixelIcon name="vid_stopwatch" size={13} />
            <span>帧标尺 / 批注</span>
          </div>
          <div style={{ height: 34, display: "flex", alignItems: "center", gap: 5, paddingLeft: 6, background: "#111D20", border: "1px solid #22353A" }}>
            <PixelIcon name="social_video_clapper" size={13} />
            <span>母版 / 视觉锤</span>
          </div>
          <div style={{ height: 26, display: "flex", alignItems: "center", gap: 5, paddingLeft: 6, background: "#111D20", border: "1px solid #22353A" }}>
            <PixelIcon name="vid_timeline_cut" size={13} />
            <span>3D 运镜 / 聚光</span>
          </div>
          <div style={{ height: 28, display: "flex", alignItems: "center", gap: 5, paddingLeft: 6, background: "#111D20", border: "1px solid #22353A" }}>
            <PixelIcon name="pixel_cursor" size={13} />
            <span>指针弧线 / 点击</span>
          </div>
          <div style={{ height: 40, display: "flex", alignItems: "center", gap: 5, paddingLeft: 6, background: "#111D20", border: "1px solid #22353A" }}>
            <PixelIcon name="vid_microphone" size={13} />
            <span>BGM / 闪避 / SFX</span>
          </div>
        </div>

        {/* Right Zoomable Viewport */}
        <div
          ref={viewportRef}
          onWheel={handleWheel}
          style={{
            position: "relative",
            overflow: "hidden",
            background: "#070D0F",
            border: "2px solid #203237",
            userSelect: "none",
            cursor: "pointer",
          }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).dataset.noScrub === "true") return;
            onSeek(clientXToFrame(e.clientX));
          }}
          onPointerMove={(e) => {
            if (e.buttons === 1 && !trimDrag && (e.target as HTMLElement).dataset.noScrub !== "true") {
              onSeek(clientXToFrame(e.clientX));
            }
          }}
        >
          <div
            style={{
              position: "relative",
              width: `${(zoom * 100).toFixed(3)}%`,
              transform: `translateX(${(-originFrac * 100).toFixed(4)}%)`,
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
          >
            {/* Active I/O Loop Shading */}
            {hasRange && (
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: `${(rangeStart / safeTotal) * 100}%`,
                  width: `${((Math.max(rangeStart, rangeEnd) - rangeStart + 1) / safeTotal) * 100}%`,
                  background: "rgba(78, 232, 155, 0.09)",
                  borderLeft: "2px solid #4EE89B",
                  borderRight: "2px solid #4EE89B",
                  pointerEvents: "none",
                  zIndex: 8,
                }}
              />
            )}

            {/* Row 0: Frame Timecode Ruler + StagePin Markers */}
            <div style={{ position: "relative", height: 22, background: "#0E181B", borderBottom: "1px solid #203338" }}>
              {rulerTicks.map((tf) => (
                <div
                  key={tf}
                  style={{
                    position: "absolute",
                    left: `${(tf / Math.max(1, safeTotal - 1)) * 100}%`,
                    top: 0,
                    bottom: 0,
                    borderLeft: "1px solid rgba(154, 181, 179, 0.28)",
                    paddingLeft: 4,
                    fontSize: 10,
                    fontFamily: "var(--mc-font-mono)",
                    color: "#7E9E9C",
                    lineHeight: "22px",
                    pointerEvents: "none",
                  }}
                >
                  {formatTimecode(tf, fps)}
                </div>
              ))}
              {pins.map((pin) => (
                <button
                  key={pin.id}
                  type="button"
                  data-no-scrub="true"
                  title={`批注 @ ${pin.timecode}: ${pin.note}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSeek(pin.frame);
                  }}
                  style={{
                    position: "absolute",
                    left: `${(pin.frame / Math.max(1, safeTotal - 1)) * 100}%`,
                    top: 3,
                    transform: "translateX(-50%)",
                    width: 14,
                    height: 14,
                    background: "#EF5350",
                    border: "2px solid #FFF8E1",
                    padding: 0,
                    cursor: "pointer",
                    zIndex: 12,
                  }}
                />
              ))}
            </div>

            {/* Row 1: Scene Archetypes & Visual-Hammer Handoff Blocks + Edge Trim Handles */}
            <div style={{ position: "relative", height: 34, background: "#0B1316" }}>
              {sceneSpans.map((sc, idx) => {
                const leftPct = (sc.start / safeTotal) * 100;
                const widthPct = (sc.durationFrames / safeTotal) * 100;
                const color = SCENE_COLORS[idx % SCENE_COLORS.length];
                const isActive = activeSpan?.id === sc.id;
                const isTrimmed = patch.sceneOverrides[sc.id]?.durationFrames !== undefined;

                return (
                  <div
                    key={sc.id}
                    onMouseEnter={() =>
                      setHoverInfo(
                        `0${idx + 1} ${sc.label} [${sc.type}] · ${sc.durationFrames}f (${(sc.durationFrames / fps).toFixed(1)}s)${isTrimmed ? " · 已手调时长" : ""}`
                      )
                    }
                    onMouseLeave={() => setHoverInfo(null)}
                    style={{
                      position: "absolute",
                      left: `${leftPct}%`,
                      width: `${widthPct}%`,
                      top: 2,
                      bottom: 2,
                      background: isActive ? "rgba(78, 232, 155, 0.22)" : "rgba(24, 40, 45, 0.92)",
                      border: `2px solid ${isActive ? "#FFD54F" : color}`,
                      boxSizing: "border-box",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "0 10px 0 6px",
                      overflow: "hidden",
                    }}
                  >
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 900,
                        color: "#F4F9F7",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      0{idx + 1}·{sc.label}
                    </span>

                    {/* Right-edge non-destructive trim handle */}
                    <div
                      data-no-scrub="true"
                      title="拖动微调本幕帧时长（写入非破坏性 Patch）"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                        setTrimDrag({
                          sceneId: sc.id,
                          startClientX: e.clientX,
                          initialDur: sc.durationFrames,
                        });
                      }}
                      style={{
                        position: "absolute",
                        right: 0,
                        top: 0,
                        bottom: 0,
                        width: 7,
                        background: isTrimmed ? "#FFD54F" : "rgba(255,255,255,0.22)",
                        cursor: "ew-resize",
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Row 2: 3D Camera Rig & Spotlight Loupe Track */}
            <div style={{ position: "relative", height: 26, background: "#0A1114" }}>
              {sceneSpans.map((sc) => {
                const leftPct = (sc.start / safeTotal) * 100;
                const widthPct = (sc.durationFrames / safeTotal) * 100;
                const ov = patch.sceneOverrides[sc.id];
                const hasRigPatch = Boolean(ov?.rigOffset && Object.keys(ov.rigOffset).length > 0);
                const hasLoupe = Boolean(ov?.focusLoupe?.enabled);
                return (
                  <div
                    key={sc.id}
                    style={{
                      position: "absolute",
                      left: `${leftPct}%`,
                      width: `${widthPct}%`,
                      top: 2,
                      bottom: 2,
                      borderRight: "1px dashed #243A40",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      paddingLeft: 6,
                      overflow: "hidden",
                      fontSize: 10.5,
                      fontFamily: "var(--mc-font-mono)",
                      color: hasRigPatch ? "#FFD54F" : "#7FA6A3",
                    }}
                  >
                    <span>▸ {ov?.cameraPreset ?? sc.cameraPreset}</span>
                    {hasRigPatch && <span style={{ color: "#4EE89B" }}>[3D偏置]</span>}
                    {hasLoupe && <span style={{ color: "#FFD54F" }}>[聚光]</span>}
                  </div>
                );
              })}
            </div>

            {/* Row 3: Kinematic Cursor Spline Pills & Diamond Click Targets */}
            <div style={{ position: "relative", height: 28, background: "#0A1114" }}>
              {cursorPills.length === 0 && (
                <div
                  style={{
                    fontSize: 10.5,
                    color: "#5E7B79",
                    lineHeight: "28px",
                    paddingLeft: 8,
                    fontFamily: "var(--mc-font-mono)",
                  }}
                >
                  当前母版无显式指针（可点右上角「+ 注入导演指针」或切到 AI 工作流/Composer 母版手调弧线）
                </div>
              )}
              {cursorPills.map((pill) => {
                const leftPct = (pill.startFrame / safeTotal) * 100;
                const widthPct = Math.max(0.8, ((pill.dwellEndFrame - pill.startFrame) / safeTotal) * 100);
                const clickPct = (pill.arriveFrame / safeTotal) * 100;
                return (
                  <React.Fragment key={`${pill.sceneId}-${pill.segIndex}`}>
                    <div
                      data-no-scrub="true"
                      title={`${pill.label} (F${pill.startFrame}→F${pill.arriveFrame}) · 点击选中弧线控制点`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSeek(Math.round((pill.startFrame + pill.arriveFrame) / 2));
                        onSelectSplineSegment?.(pill.sceneId, pill.segIndex);
                      }}
                      onMouseEnter={() =>
                        setHoverInfo(`鼠标轨迹: ${pill.label} · F${pill.startFrame}–F${pill.arriveFrame}`)
                      }
                      onMouseLeave={() => setHoverInfo(null)}
                      style={{
                        position: "absolute",
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        top: 4,
                        bottom: 4,
                        background: "rgba(169, 120, 248, 0.32)",
                        border: "1.5px solid #C59BFF",
                        padding: "0 16px 0 6px",
                        fontSize: 10,
                        fontWeight: 800,
                        color: "#EFE6FF",
                        lineHeight: "18px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        cursor: "pointer",
                      }}
                    >
                      {pill.label}
                    </div>
                    {pill.click && (
                      <div
                        data-no-scrub="true"
                        title={`点击帧 @ F${pill.arriveFrame} (${pill.label})`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSeek(pill.arriveFrame);
                          onSelectSplineSegment?.(pill.sceneId, pill.segIndex);
                        }}
                        style={{
                          position: "absolute",
                          left: `${clickPct}%`,
                          top: 8,
                          width: 11,
                          height: 11,
                          background: "#FFD54F",
                          border: "2px solid #0A1011",
                          transform: "translateX(-50%) rotate(45deg)",
                          cursor: "pointer",
                          zIndex: 5,
                        }}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Row 4: Deterministic BGM Rhythm Bars + Ducking Dip + Spatial SFX Ticks */}
            <div style={{ position: "relative", height: 40, background: "#080F12", overflow: "hidden" }}>
              {/* BGM & Ducking Bars */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: "4px 0 2px 0",
                  display: "flex",
                  alignItems: "flex-end",
                  gap: 1,
                  pointerEvents: "none",
                }}
              >
                {envelopes.bgmBuckets.map((lvl, bIdx) => {
                  const duck = envelopes.duckBuckets[bIdx] ?? 0;
                  const effectiveLvl = lvl * (1 - duck);
                  return (
                    <div
                      key={bIdx}
                      style={{
                        flex: 1,
                        height: `${Math.max(10, Math.round(effectiveLvl * 92))}%`,
                        background:
                          duck > 0.18
                            ? "rgba(107, 255, 236, 0.26)"
                            : "rgba(78, 232, 155, 0.42)",
                      }}
                    />
                  );
                })}
              </div>

              {/* Spatial Stereo SFX Impulse Pins */}
              {envelopes.cues.map((cue, idx) => {
                const pct = (cue.frame / Math.max(1, safeTotal - 1)) * 100;
                const panTag =
                  cue.pan !== undefined && Math.abs(cue.pan) > 0.08
                    ? cue.pan < 0
                      ? "L"
                      : "R"
                    : "C";
                return (
                  <div
                    key={`${cue.frame}-${cue.sound}-${idx}`}
                    data-no-scrub="true"
                    onMouseEnter={() =>
                      setHoverInfo(
                        `SFX [${cue.sound}] ${cue.label ?? ""} @ F${cue.frame} · 声像 ${panTag}${cue.pan !== undefined ? `(${cue.pan})` : ""}`
                      )
                    }
                    onMouseLeave={() => setHoverInfo(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSeek(cue.frame);
                    }}
                    style={{
                      position: "absolute",
                      left: `${pct}%`,
                      top: 3,
                      width: 4,
                      height: 16,
                      background:
                        cue.channel === "sfx" ? "#FFD54F" : "#6BFFEC",
                      border: "1px solid #080E10",
                      transform: "translateX(-50%)",
                      cursor: "pointer",
                    }}
                  />
                );
              })}
            </div>

            {/* Golden Playhead Line */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: `${playheadPct}%`,
                width: 2,
                background: "#FFD54F",
                boxShadow: "0 0 8px rgba(255, 213, 79, 0.9)",
                transform: "translateX(-1px)",
                pointerEvents: "none",
                zIndex: 15,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: -5,
                  width: 12,
                  height: 10,
                  background: "#FFD54F",
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Scroll pan slider when zoomed in */}
      {zoom > 1.02 && (
        <input
          type="range"
          min={0}
          max={1000}
          value={Math.round((originFrac / Math.max(1e-4, 1 - 1 / zoom)) * 1000)}
          onChange={(e) => {
            const ratio = Number(e.target.value) / 1000;
            setOriginFrac(ratio * (1 - 1 / zoom));
          }}
          style={{ width: "100%", accentColor: "#FFD54F", height: 12 }}
        />
      )}
    </div>
  );
};
