import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  PixelIcon,
  compileSplineSegments,
  evalQuadBezier,
  inspectSemanticStageRegion,
  type CursorWaypointOverride,
  type DirectorPatchSpec,
  type KinematicWaypoint,
  type StageSelectionBox,
  type SemanticTargetDiagnostic,
} from "../../lib";

export type StageInteractionMode = "preview" | "spline" | "pin";

export interface StageDirectManipulatorProps {
  mode: StageInteractionMode;
  sceneId: string;
  sceneType: string;
  sceneIndex: number;
  localFrame: number;
  fps: number;
  patch: DirectorPatchSpec;
  activeWaypoints: KinematicWaypoint[];
  selectedSegmentIndex: number;
  onSelectSegmentIndex: (index: number) => void;
  onCommitWaypointOverride: (
    sceneId: string,
    waypointId: string,
    override: CursorWaypointOverride,
    commitToHistory: boolean
  ) => void;
  onCommitLoupePosition: (
    sceneId: string,
    xPercent: number,
    yPercent: number,
    commitToHistory: boolean
  ) => void;
  onStagePinDrafted: (
    box: StageSelectionBox,
    semantic: SemanticTargetDiagnostic
  ) => void;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

interface SubStageBounds {
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

export const StageDirectManipulator: React.FC<StageDirectManipulatorProps> = ({
  mode,
  sceneId,
  sceneType,
  sceneIndex,
  localFrame,
  fps,
  patch,
  activeWaypoints,
  selectedSegmentIndex,
  onSelectSegmentIndex,
  onCommitWaypointOverride,
  onCommitLoupePosition,
  onStagePinDrafted,
}) => {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const slotBoxRef = useRef<HTMLDivElement | null>(null);
  const [slotBounds, setSlotBounds] = useState<SubStageBounds>({
    leftPct: 0,
    topPct: 0,
    widthPct: 100,
    heightPct: 100,
  });

  const [marquee, setMarquee] = useState<{
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null>(null);

  const [dragHandle, setDragHandle] = useState<
    | {
        kind: "waypoint";
        waypointId: string;
      }
    | {
        kind: "apex";
        waypointId: string;
        startPct: [number, number];
        initialApex: [number, number];
      }
    | {
        kind: "loupe";
      }
    | null
  >(null);

  // Measure exact inner 3D plinth `[data-mc-slot="${sceneId}"]` bounding rect so handles sit 1:1 on ActionCursor!
  useLayoutEffect(() => {
    if (mode === "preview") return;
    const overlayEl = overlayRef.current;
    if (!overlayEl) return;

    const measure = () => {
      const ovRect = overlayEl.getBoundingClientRect();
      if (ovRect.width < 8 || ovRect.height < 8) return;
      const slotEl = overlayEl.parentElement?.querySelector<HTMLElement>(
        `[data-mc-slot="${CSS.escape(sceneId)}"]`
      );
      if (!slotEl) {
        setSlotBounds({ leftPct: 0, topPct: 0, widthPct: 100, heightPct: 100 });
        return;
      }
      const sr = slotEl.getBoundingClientRect();
      if (sr.width < 16 || sr.height < 16) return;
      setSlotBounds({
        leftPct: ((sr.left - ovRect.left) / ovRect.width) * 100,
        topPct: ((sr.top - ovRect.top) / ovRect.height) * 100,
        widthPct: (sr.width / ovRect.width) * 100,
        heightPct: (sr.height / ovRect.height) * 100,
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(overlayEl);
    return () => ro.disconnect();
  }, [mode, sceneId, localFrame, patch]);

  const sceneOverride = patch.sceneOverrides[sceneId];
  const loupe = sceneOverride?.focusLoupe;

  const segments = useMemo(
    () => compileSplineSegments(activeWaypoints, fps),
    [activeWaypoints, fps]
  );

  const safeSegIndex = clamp(selectedSegmentIndex, 0, Math.max(0, segments.length - 1));
  const activeSeg = segments[safeSegIndex];

  if (mode === "preview") return null;

  /** Maps client pointer to outer stage [0..100%] (used for Stage-Pin marquee). */
  const clientToOuterPercent = (clientX: number, clientY: number): [number, number] => {
    const el = overlayRef.current;
    if (!el) return [50, 50];
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return [50, 50];
    return [
      clamp(((clientX - r.left) / r.width) * 100, 0, 100),
      clamp(((clientY - r.top) / r.height) * 100, 0, 100),
    ];
  };

  /** Maps client pointer to inner `[data-mc-slot]` [0..100%] (exact coordinate space of ActionCursor & SpotlightLoupe!). */
  const clientToSlotPercent = (clientX: number, clientY: number): [number, number] => {
    const el = slotBoxRef.current ?? overlayRef.current;
    if (!el) return [50, 50];
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return [50, 50];
    return [
      clamp(((clientX - r.left) / r.width) * 100, -15, 115),
      clamp(((clientY - r.top) / r.height) * 100, -15, 115),
    ];
  };

  return (
    <div
      ref={overlayRef}
      data-mc-director-overlay="true"
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 80,
        cursor: mode === "pin" ? "crosshair" : "default",
        userSelect: "none",
      }}
      onPointerDown={(e) => {
        if (mode !== "pin") return;
        const [x, y] = clientToOuterPercent(e.clientX, e.clientY);
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        setMarquee({ startX: x, startY: y, curX: x, curY: y });
      }}
      onPointerMove={(e) => {
        if (mode === "pin" && marquee) {
          const [x, y] = clientToOuterPercent(e.clientX, e.clientY);
          setMarquee({ ...marquee, curX: x, curY: y });
          return;
        }
        if (mode === "spline" && dragHandle) {
          const [x, y] = clientToSlotPercent(e.clientX, e.clientY);
          if (dragHandle.kind === "waypoint") {
            onCommitWaypointOverride(
              sceneId,
              dragHandle.waypointId,
              {
                xPercent: Number(clamp(x, -10, 110).toFixed(2)),
                yPercent: Number(clamp(y, -10, 110).toFixed(2)),
              },
              false
            );
          } else if (dragHandle.kind === "apex") {
            const dx = x - dragHandle.startPct[0];
            const dy = y - dragHandle.startPct[1];
            onCommitWaypointOverride(
              sceneId,
              dragHandle.waypointId,
              {
                apexOffset: [
                  Number(clamp(dragHandle.initialApex[0] + dx, -48, 48).toFixed(2)),
                  Number(clamp(dragHandle.initialApex[1] + dy, -48, 48).toFixed(2)),
                ],
              },
              false
            );
          } else if (dragHandle.kind === "loupe") {
            onCommitLoupePosition(
              sceneId,
              Number(clamp(x, 6, 94).toFixed(2)),
              Number(clamp(y, 6, 92).toFixed(2)),
              false
            );
          }
        }
      }}
      onPointerUp={(e) => {
        if (mode === "pin" && marquee) {
          const x0 = Math.min(marquee.startX, marquee.curX);
          const y0 = Math.min(marquee.startY, marquee.curY);
          const rawW = Math.abs(marquee.curX - marquee.startX);
          const rawH = Math.abs(marquee.curY - marquee.startY);
          const box: StageSelectionBox =
            rawW < 2 && rawH < 2
              ? {
                  xPercent: clamp(x0 - 9, 0, 82),
                  yPercent: clamp(y0 - 9, 0, 82),
                  widthPercent: 18,
                  heightPercent: 18,
                }
              : {
                  xPercent: x0,
                  yPercent: y0,
                  widthPercent: Math.max(3, rawW),
                  heightPercent: Math.max(3, rawH),
                };
          setMarquee(null);
          const stageEl =
            overlayRef.current?.parentElement?.querySelector<HTMLElement>(
              "[data-mc-video-stage='true']"
            ) ?? null;
          const semantic = inspectSemanticStageRegion(stageEl, box, {
            sceneId,
            sceneType,
            sceneIndex,
          });
          onStagePinDrafted(box, semantic);
          return;
        }

        if (mode === "spline" && dragHandle) {
          const [x, y] = clientToSlotPercent(e.clientX, e.clientY);
          if (dragHandle.kind === "waypoint") {
            onCommitWaypointOverride(
              sceneId,
              dragHandle.waypointId,
              {
                xPercent: Number(clamp(x, -10, 110).toFixed(2)),
                yPercent: Number(clamp(y, -10, 110).toFixed(2)),
              },
              true
            );
          } else if (dragHandle.kind === "apex") {
            const dx = x - dragHandle.startPct[0];
            const dy = y - dragHandle.startPct[1];
            onCommitWaypointOverride(
              sceneId,
              dragHandle.waypointId,
              {
                apexOffset: [
                  Number(clamp(dragHandle.initialApex[0] + dx, -48, 48).toFixed(2)),
                  Number(clamp(dragHandle.initialApex[1] + dy, -48, 48).toFixed(2)),
                ],
              },
              true
            );
          } else if (dragHandle.kind === "loupe") {
            onCommitLoupePosition(
              sceneId,
              Number(clamp(x, 6, 94).toFixed(2)),
              Number(clamp(y, 6, 92).toFixed(2)),
              true
            );
          }
          setDragHandle(null);
        }
      }}
    >
      {/* Top HUD Mode Banner */}
      <div
        style={{
          position: "absolute",
          top: 10,
          right: 10,
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          padding: "5px 10px",
          background: "rgba(10, 16, 18, 0.94)",
          border: `2px solid ${mode === "pin" ? "#EF5350" : "#4EE89B"}`,
          fontFamily: "var(--mc-font-mono)",
          fontSize: 11.5,
          fontWeight: 900,
          color: mode === "pin" ? "#FF8A80" : "#4EE89B",
          pointerEvents: "none",
        }}
      >
        <PixelIcon
          name={mode === "pin" ? "vid_target_bullseye" : "pixel_cursor"}
          size={14}
        />
        <span>
          {mode === "pin"
            ? "语义帧钉模式：在画面拖框或单击问题元素，自动嗅探 React 组件路径"
            : segments.length > 0
              ? "轨迹/聚光精修：拖动绿点(起点)、紫菱形(弧度)、金准星(落点) 或 聚光锚点"
              : "聚光/机位精修：可点下方「+ 注入导演指针」添加可拖拽弧线，或开启聚光放大镜"}
        </span>
      </div>

      {/* Live Marquee Box in Pin Mode */}
      {mode === "pin" && marquee && (
        <div
          style={{
            position: "absolute",
            left: `${Math.min(marquee.startX, marquee.curX)}%`,
            top: `${Math.min(marquee.startY, marquee.curY)}%`,
            width: `${Math.max(1, Math.abs(marquee.curX - marquee.startX))}%`,
            height: `${Math.max(1, Math.abs(marquee.curY - marquee.startY))}%`,
            border: "3px solid #FF5252",
            background: "rgba(239, 83, 80, 0.2)",
            boxShadow: "0 0 16px rgba(255, 82, 82, 0.6)",
            pointerEvents: "none",
          }}
        />
      )}

      {/* Inner Scene-Slot Aligned Coordinate Frame for 1:1 Handle & Spline Alignment */}
      {mode === "spline" && (
        <div
          ref={slotBoxRef}
          style={{
            position: "absolute",
            left: `${slotBounds.leftPct.toFixed(3)}%`,
            top: `${slotBounds.topPct.toFixed(3)}%`,
            width: `${slotBounds.widthPct.toFixed(3)}%`,
            height: `${slotBounds.heightPct.toFixed(3)}%`,
          }}
        >
          {segments.length > 0 && (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
                overflow: "visible",
              }}
            >
              {segments.map((seg, idx) => {
                const isSelected = idx === safeSegIndex;
                const pts: string[] = [];
                for (let k = 0; k <= 32; k++) {
                  const [px, py] = evalQuadBezier(seg.p0, seg.control, seg.p1, k / 32);
                  pts.push(`${px.toFixed(2)},${py.toFixed(2)}`);
                }
                const isPast = localFrame >= seg.arriveFrame;
                return (
                  <g key={`${seg.fromId}-${seg.toId}`}>
                    <polyline
                      points={pts.join(" ")}
                      fill="none"
                      stroke="#0A1011"
                      strokeWidth={isSelected ? "1.0" : "0.6"}
                      opacity={0.85}
                    />
                    <polyline
                      points={pts.join(" ")}
                      fill="none"
                      stroke={isSelected ? "#4EE89B" : isPast ? "#6BFFEC" : "#C59BFF"}
                      strokeWidth={isSelected ? "0.55" : "0.35"}
                      strokeDasharray={isPast ? undefined : "1.4 1.1"}
                    />
                  </g>
                );
              })}
            </svg>
          )}

          {activeSeg && (
            <>
              {/* Start Handle (P0 - Emerald Square) */}
              <button
                type="button"
                title={`拖动起点 (${activeSeg.fromId})`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                  setDragHandle({ kind: "waypoint", waypointId: activeSeg.fromId });
                }}
                style={{
                  position: "absolute",
                  left: `${clamp(activeSeg.p0[0], 0, 100)}%`,
                  top: `${clamp(activeSeg.p0[1], 0, 100)}%`,
                  width: 18,
                  height: 18,
                  transform: "translate(-50%, -50%)",
                  background: "#4EE89B",
                  border: "3px solid #0A1011",
                  boxShadow: "0 0 10px rgba(78,232,155,0.85)",
                  cursor: "grab",
                  padding: 0,
                }}
              />

              {/* Midpoint Apex Bend Handle (Amethyst Diamond) */}
              <button
                type="button"
                title="拖动调整手部弧线弯曲度 (Apex Bend)"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                  const [sx, sy] = clientToSlotPercent(e.clientX, e.clientY);
                  const targetWp = activeWaypoints[activeSeg.index + 1];
                  setDragHandle({
                    kind: "apex",
                    waypointId: activeSeg.toId,
                    startPct: [sx, sy],
                    initialApex: targetWp?.apexOffset ?? [0, 0],
                  });
                }}
                style={{
                  position: "absolute",
                  left: `${clamp(activeSeg.midpoint[0], 0, 100)}%`,
                  top: `${clamp(activeSeg.midpoint[1], 0, 100)}%`,
                  width: 18,
                  height: 18,
                  transform: "translate(-50%, -50%) rotate(45deg)",
                  background: "#C59BFF",
                  border: "3px solid #0A1011",
                  boxShadow: "0 0 12px rgba(197,155,255,0.9)",
                  cursor: "grab",
                  padding: 0,
                }}
              />

              {/* Target Landing Handle (P1 - Gold Reticle) */}
              <button
                type="button"
                title={`拖动落点 (${activeSeg.toId}${activeSeg.label ? ` · ${activeSeg.label}` : ""})`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                  setDragHandle({ kind: "waypoint", waypointId: activeSeg.toId });
                }}
                style={{
                  position: "absolute",
                  left: `${clamp(activeSeg.p1[0], 0, 100)}%`,
                  top: `${clamp(activeSeg.p1[1], 0, 100)}%`,
                  width: 22,
                  height: 22,
                  transform: "translate(-50%, -50%)",
                  background: "#FFD54F",
                  border: "3px solid #0A1011",
                  boxShadow: "0 0 12px rgba(255,213,79,0.95)",
                  cursor: "grab",
                  padding: 0,
                }}
              />
            </>
          )}

          {/* Spotlight Loupe Drag Handle */}
          {loupe?.enabled && (
            <button
              type="button"
              title="拖动调整局部聚光放大镜中心"
              onPointerDown={(e) => {
                e.stopPropagation();
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                setDragHandle({ kind: "loupe" });
              }}
              style={{
                position: "absolute",
                left: `${clamp(loupe.xPercent, 4, 96)}%`,
                top: `${clamp(loupe.yPercent, 4, 96)}%`,
                transform: "translate(-50%, -50%)",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "4px 10px",
                background: "#FFD54F",
                color: "#0A1011",
                border: "3px solid #0A1011",
                fontWeight: 900,
                fontSize: 11,
                cursor: "grab",
                boxShadow: "0 0 14px rgba(255, 213, 79, 0.85)",
              }}
            >
              <PixelIcon name="biz_magnifier_clue" size={14} />
              <span>聚光锚点</span>
            </button>
          )}
        </div>
      )}

      {/* Segment Switcher Bar anchored cleanly at bottom-left of outer viewport */}
      {mode === "spline" && segments.length > 1 && (
        <div
          style={{
            position: "absolute",
            bottom: 10,
            left: 10,
            display: "flex",
            gap: 6,
            background: "rgba(10, 16, 18, 0.92)",
            padding: "4px 8px",
            border: "2px solid #2A3F45",
          }}
        >
          {segments.map((s, idx) => (
            <button
              key={s.toId}
              type="button"
              onClick={() => onSelectSegmentIndex(idx)}
              style={{
                background: idx === safeSegIndex ? "#C59BFF" : "#162428",
                color: idx === safeSegIndex ? "#0A1011" : "#D6E6E4",
                border: "1px solid #0A1011",
                fontSize: 11,
                fontWeight: 900,
                padding: "2px 8px",
                cursor: "pointer",
              }}
            >
              段#{idx + 1} {s.label ?? ""}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
