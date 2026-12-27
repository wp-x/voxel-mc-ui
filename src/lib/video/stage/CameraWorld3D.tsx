import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMcClock, useMcUi } from "../../core";
import type { McBaseProps, MotionTimelineProps, VideoAudioCue } from "../../core";
import { useElementSize } from "../../surfaces/hooks";
import { useVideoStage } from "./VideoStage";
import { Voxel3DSlab } from "./Voxel3DSlab";

export interface World3DCameraPose {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rz: number;
  zoom: number;
}

export interface World3DSceneItem {
  id: string;
  durationFrames: number;
  shakeFrames?: number[];
  /** Optional mood accent color for volumetric floor glow beneath this station. */
  accentColor?: string;
  /** Optional explicit design height hint (px) when a scene wants fixed full height (e.g. pillars/reactor). */
  preferredHeight?: number;
  render: (localFrame: number, durationFrames: number, camPose: World3DCameraPose) => React.ReactNode;
}

export interface CameraWorld3DProps extends MotionTimelineProps, McBaseProps {
  scenes: World3DSceneItem[];
  audioCues?: VideoAudioCue[];
  enableLiveAudio?: boolean;
  loop?: boolean;
  paused?: boolean;
  /** Number of frames for smooth continuous 3D camera flight between adjacent stations (default 24). */
  travelFrames?: number;
  /** Optional vertical optical center offset in pixels (e.g. to account for top HUD bar in 9:16). */
  opticalOffsetY?: number;
  onFrameChange?: (frame: number) => void;
}

function easeInOutQuint(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

function easeInOutSine(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface StationLayout {
  index: number;
  startFrame: number;
  endFrame: number;
  durationFrames: number;
  x: number;
  y: number;
  contentWidth: number;
  maxSafeHeight: number;
  preferredHeight?: number;
  sign: number;
  accentColor?: string;
}

/**
 * 3-Act Macro-to-Wide Cinema Camera Arc inside each station:
 * - Act 1 (0..26%): Macro arrival on upper action zone with steep 3D tilt (rx 18°, zoom 1.07)
 * - Act 2 (26..70%): Smooth causal tracking orbit moving across/down as output unfolds
 * - Act 3 (70..100%): Wide safe-frame hero settle (zoom 0.96, rx 5°) showing complete fitted plinth
 */
function getStationRestPose(
  st: StationLayout,
  progress01: number,
  isPortrait: boolean,
  measuredH: number
): World3DCameraPose {
  const s = st.sign;
  const p = Math.max(0, Math.min(1, progress01));

  // Act 1 -> Act 2 -> Act 3 curves
  const macroToMid = easeInOutSine(Math.min(1, p / 0.34));
  const midToWide = easeInOutSine(Math.max(0, Math.min(1, (p - 0.56) / 0.34)));
  const fullSweep = easeInOutSine(p);

  const rx = lerp(isPortrait ? 15.5 : 16, isPortrait ? 8 : 8, macroToMid) - midToWide * 3.4;
  const ry = lerp((isPortrait ? -9.2 : -11.5) * s, (isPortrait ? 6.5 : 7.5) * s, fullSweep);
  const rz = lerp(-1.4 * s, 0.6 * s, fullSweep);

  // Macro push-in early (kept strictly inside safe margins for both 9:16 & true 16:9 plinths), then pull-back settle
  const macroZoom = isPortrait ? 1.022 : 1.028;
  const midZoom = isPortrait ? 0.992 : 0.996;
  const settleZoom = isPortrait ? 0.962 : 0.962;
  const zoom =
    p < 0.52
      ? lerp(macroZoom, midZoom, easeInOutSine(p / 0.52))
      : lerp(midZoom, settleZoom, easeInOutSine((p - 0.52) / 0.48));

  // Causal focus tracking along Y (starts focused gently on upper prompt/header, tracks down to result, centers at settle)
  const trackAmp = Math.min(isPortrait ? 72 : 34, measuredH * 0.065);
  const yFollow =
    p < 0.32
      ? lerp(-trackAmp, -trackAmp * 0.35, easeInOutSine(p / 0.32))
      : p < 0.72
        ? lerp(-trackAmp * 0.35, trackAmp * 0.5, easeInOutSine((p - 0.32) / 0.4))
        : lerp(trackAmp * 0.5, 0, easeInOutSine((p - 0.72) / 0.28));

  return {
    x: st.x,
    y: st.y + yFollow,
    rx,
    ry,
    rz,
    zoom,
  };
}

/**
 * Self-measuring fitted station wrapper:
 * - Measures natural rendered content height (immune to CSS 3D scale via offsetHeight)
 * - Auto-scales down smoothly if content ever exceeds maxSafeHeight (ZERO top/bottom overflow ever!)
 * - Hugs the content tightly inside Voxel3DSlab with exact uniform 26px plinth padding
 * - Reports exact outer plinth height back to CameraWorld3D so floor highways plug right into the rim!
 */
const FittedStation3D: React.FC<{
  station: StationLayout;
  camRy: number;
  isLightTheme: boolean;
  opacity: number;
  onReportPlinthHeight: (index: number, plinthHeight: number) => void;
  children: React.ReactNode;
}> = ({ station, camRy, isLightTheme, opacity, onReportPlinthHeight, children }) => {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const measured = useElementSize(innerRef, {
    width: station.contentWidth,
    height: station.preferredHeight ?? Math.round(station.maxSafeHeight * 0.88),
  });

  const naturalH = Math.max(240, measured.height);
  const fitScale = naturalH > station.maxSafeHeight ? station.maxSafeHeight / naturalH : 1;
  const fittedInnerH = Math.round(naturalH * fitScale);
  const plinthPad = 26;
  const outerPlinthW = station.contentWidth + plinthPad * 2;
  const outerPlinthH = fittedInnerH + plinthPad * 2;

  useEffect(() => {
    onReportPlinthHeight(station.index, outerPlinthH);
  }, [station.index, outerPlinthH, onReportPlinthHeight]);

  return (
    <div
      data-mc-world-station-index={station.index}
      style={{
        position: "absolute",
        left: station.x - outerPlinthW / 2,
        top: station.y - outerPlinthH / 2,
        width: outerPlinthW,
        height: outerPlinthH,
        transformStyle: "preserve-3d",
        opacity,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Voxel3DSlab
        camRy={camRy}
        depth={20}
        variant="platform"
        accentColor={station.accentColor}
        isLightTheme={isLightTheme}
        style={{ height: outerPlinthH }}
      >
        <div
          style={{
            width: station.contentWidth,
            height: fittedInnerH,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transformStyle: "preserve-3d",
          }}
        >
          <div
            ref={innerRef}
            style={{
              width: station.contentWidth,
              height: station.preferredHeight ? station.preferredHeight : "auto",
              minHeight: station.preferredHeight ? station.preferredHeight : undefined,
              boxSizing: "border-box",
              transformOrigin: "center center",
              transform: fitScale < 0.998 ? `scale(${fitScale.toFixed(4)})` : undefined,
              transformStyle: "preserve-3d",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {children}
          </div>
        </div>
      </Voxel3DSlab>
    </div>
  );
};

/**
 * True One-Take 3D Infinite Canvas Camera Sequencer ("一镜丝滑到底 3D 无限画布运镜").
 * Every station dynamically fits inside its carved Voxel 3D plinth with uniform 26px padding
 * and guaranteed safe-frame bounds (zero clipping, zero loose gaps), connected by glowing
 * Redstone/Emerald floor highways anchored cleanly to each plinth's outer socket ports.
 */
export const CameraWorld3D: React.FC<CameraWorld3DProps> = ({
  scenes,
  audioCues = [],
  enableLiveAudio = false,
  loop = false,
  paused = false,
  travelFrames = 24,
  opticalOffsetY,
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
  const currentFrame =
    loop && totalFrames > 0
      ? rawFrame % totalFrames
      : Math.min(rawFrame, Math.max(0, totalFrames - 1));
  const prevFrameRef = useRef<number>(-1);

  const [plinthHeights, setPlinthHeights] = useState<Record<number, number>>({});
  const handleReportPlinthHeight = useCallback((index: number, h: number) => {
    setPlinthHeights((prev) => (prev[index] === h ? prev : { ...prev, [index]: h }));
  }, []);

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

  // Deterministic 3D coordinates for every station on the studio floor
  const stations = useMemo<StationLayout[]>(() => {
    let cursor = 0;
    const contentWidth = stage.isPortrait ? 924 : 1520;
    const maxSafeHeight = stage.isPortrait ? 1320 : 856;
    const spacingX = 2560;
    const spacingY = 2120;

    return scenes.map((sc, i) => {
      const dur = Math.max(1, sc.durationFrames);
      const start = cursor;
      cursor += dur;
      return {
        index: i,
        startFrame: start,
        endFrame: cursor,
        durationFrames: dur,
        x: stage.isPortrait ? (i % 2 === 0 ? -85 : 85) : i * spacingX,
        y: stage.isPortrait ? i * spacingY : (i % 2 === 0 ? 0 : -220),
        contentWidth,
        maxSafeHeight,
        preferredHeight: sc.preferredHeight ?? (stage.isPortrait ? undefined : 856),
        sign: i % 2 === 0 ? 1 : -1,
        accentColor: sc.accentColor,
      };
    });
  }, [scenes, stage.isPortrait]);

  if (stations.length === 0) return null;

  let activeIdx = stations.length - 1;
  for (let i = 0; i < stations.length; i++) {
    if (currentFrame < stations[i].endFrame) {
      activeIdx = i;
      break;
    }
  }

  const getOuterPlinthH = (st: StationLayout) =>
    plinthHeights[st.index] ?? ((st.preferredHeight ?? Math.round(st.maxSafeHeight * 0.88)) + 52);
  const getOuterPlinthW = (st: StationLayout) => st.contentWidth + 52;

  // Evaluate C1-smooth continuous 3D camera pose across macro-to-wide beats & drone flights
  const halfTravel = Math.max(6, Math.round(travelFrames / 2));
  let cam: World3DCameraPose | null = null;
  let travelPair: { from: StationLayout; to: StationLayout; t: number } | null = null;

  for (let i = 0; i < stations.length - 1; i++) {
    const a = stations[i];
    const b = stations[i + 1];
    const boundary = a.endFrame;
    const tStart = boundary - halfTravel;
    const tEnd = boundary + halfTravel;
    if (currentFrame >= tStart && currentFrame <= tEnd) {
      const t = (currentFrame - tStart) / Math.max(1, tEnd - tStart);
      const e = easeInOutQuint(t);
      const arc = Math.sin(Math.PI * t);

      const exitPose = getStationRestPose(
        a,
        (tStart - a.startFrame) / a.durationFrames,
        stage.isPortrait,
        getOuterPlinthH(a)
      );
      const entryPose = getStationRestPose(
        b,
        (tEnd - b.startFrame) / b.durationFrames,
        stage.isPortrait,
        getOuterPlinthH(b)
      );

      cam = {
        x: lerp(exitPose.x, entryPose.x, e),
        y: lerp(exitPose.y, entryPose.y, e),
        rx: lerp(exitPose.rx, entryPose.rx, e) + arc * (stage.isPortrait ? 19 : 21),
        ry: lerp(exitPose.ry, entryPose.ry, e) + arc * (10 * a.sign),
        rz: lerp(exitPose.rz, entryPose.rz, e) + arc * (-2.6 * a.sign),
        zoom: lerp(exitPose.zoom, entryPose.zoom, e) - arc * (stage.isPortrait ? 0.2 : 0.21),
      };
      travelPair = { from: a, to: b, t };
      break;
    }
  }

  if (!cam) {
    const cur = stations[activeIdx];
    const localProgress = (currentFrame - cur.startFrame) / cur.durationFrames;
    cam = getStationRestPose(cur, localProgress, stage.isPortrait, getOuterPlinthH(cur));
  }

  const activeSceneSpec = scenes[activeIdx];
  const activeLocalFrame = currentFrame - stations[activeIdx].startFrame;
  let shakeX = 0;
  let shakeY = 0;
  if (!staticMode && !stage.staticMode && activeSceneSpec.shakeFrames) {
    for (const sf of activeSceneSpec.shakeFrames) {
      const dt = activeLocalFrame - sf;
      if (dt >= 0 && dt <= 12) {
        const decay = Math.exp(-dt * 0.34);
        shakeX += Math.sin(dt * 3.1) * 7 * decay;
        shakeY += Math.cos(dt * 3.7) * 5 * decay;
      }
    }
  }

  const W = stage.width;
  const H = stage.height;
  const oy = opticalOffsetY ?? (stage.isPortrait ? 36 : 0);

  const worldTransform = `translate3d(${(W / 2 + shakeX).toFixed(2)}px, ${(H / 2 + oy + shakeY).toFixed(2)}px, 0px) rotateX(${cam.rx.toFixed(3)}deg) rotateY(${cam.ry.toFixed(3)}deg) rotateZ(${cam.rz.toFixed(3)}deg) scale(${cam.zoom.toFixed(4)}) translate3d(${(-cam.x).toFixed(2)}px, ${(-cam.y).toFixed(2)}px, 0px)`;

  const floorGridMajor = stage.isLightTheme
    ? "rgba(61, 46, 30, 0.13)"
    : "rgba(107, 255, 236, 0.11)";
  const floorGridMinor = stage.isLightTheme
    ? "rgba(61, 46, 30, 0.05)"
    : "rgba(154, 181, 179, 0.045)";

  const visibleStations = stations.filter((st) => Math.abs(st.index - activeIdx) <= 1);

  const floorSpan = 5600;
  const floorLeft = Math.floor(cam.x / 64) * 64 - floorSpan / 2;
  const floorTop = Math.floor(cam.y / 64) * 64 - floorSpan / 2;

  return (
    <div
      data-mc-camera-world-3d="true"
      data-mc-scene-id={activeSceneSpec.id}
      data-mc-scene-index={activeIdx}
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        perspective: 2200,
        perspectiveOrigin: "50% 48%",
        overflow: "visible",
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 0,
          height: 0,
          transformStyle: "preserve-3d",
          transformOrigin: "0 0",
          transform: worldTransform,
          willChange: "transform",
        }}
      >
        {/* Infinite 3D Studio Floor Grid */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: floorLeft,
            top: floorTop,
            width: floorSpan,
            height: floorSpan,
            transform: "translateZ(-42px)",
            backgroundImage: `linear-gradient(${floorGridMajor} 2px, transparent 2px), linear-gradient(90deg, ${floorGridMajor} 2px, transparent 2px), linear-gradient(${floorGridMinor} 1px, transparent 1px), linear-gradient(90deg, ${floorGridMinor} 1px, transparent 1px)`,
            backgroundSize: "128px 128px, 128px 128px, 32px 32px, 32px 32px",
            maskImage: "radial-gradient(ellipse 64% 64% at 50% 50%, #000000 32%, transparent 86%)",
            WebkitMaskImage: "radial-gradient(ellipse 64% 64% at 50% 50%, #000000 32%, transparent 86%)",
            pointerEvents: "none",
          }}
        />

        {/* Pixel-Exact Edge-Ported 3D Redstone/Emerald Floor Highways */}
        {stations.slice(0, -1).map((a, idx) => {
          const b = stations[idx + 1];
          if (Math.abs(idx - activeIdx) > 1 && Math.abs(idx + 1 - activeIdx) > 1) return null;

          const aW = getOuterPlinthW(a);
          const aH = getOuterPlinthH(a);
          const bW = getOuterPlinthW(b);
          const bH = getOuterPlinthH(b);

          const startX = stage.isPortrait ? a.x : a.x + aW / 2;
          const startY = stage.isPortrait ? a.y + aH / 2 : a.y;
          const endX = stage.isPortrait ? b.x : b.x - bW / 2;
          const endY = stage.isPortrait ? b.y - bH / 2 : b.y;

          const minX = Math.min(startX, endX) - 120;
          const minY = Math.min(startY, endY) - 120;
          const svgW = Math.abs(endX - startX) + 240;
          const svgH = Math.abs(endY - startY) + 240;

          const x1 = startX - minX;
          const y1 = startY - minY;
          const x2 = endX - minX;
          const y2 = endY - minY;
          const midX = (x1 + x2) / 2;
          const midY = (y1 + y2) / 2;

          const pathD = stage.isPortrait
            ? `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`
            : `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;

          const isTravelingThis = travelPair?.from.index === idx;
          const pulseT = isTravelingThis
            ? easeInOutQuint(travelPair!.t)
            : (currentFrame * 0.018 + idx * 0.37) % 1;

          let px = x1;
          let py = y1;
          if (stage.isPortrait) {
            if (pulseT < 0.4) {
              px = x1;
              py = lerp(y1, midY, pulseT / 0.4);
            } else if (pulseT < 0.6) {
              px = lerp(x1, x2, (pulseT - 0.4) / 0.2);
              py = midY;
            } else {
              px = x2;
              py = lerp(midY, y2, (pulseT - 0.6) / 0.4);
            }
          } else {
            if (pulseT < 0.4) {
              px = lerp(x1, midX, pulseT / 0.4);
              py = y1;
            } else if (pulseT < 0.6) {
              px = midX;
              py = lerp(y1, y2, (pulseT - 0.4) / 0.2);
            } else {
              px = lerp(midX, x2, (pulseT - 0.6) / 0.4);
              py = y2;
            }
          }

          return (
            <svg
              key={`highway-${idx}`}
              aria-hidden="true"
              width={svgW}
              height={svgH}
              viewBox={`0 0 ${svgW} ${svgH}`}
              style={{
                position: "absolute",
                left: minX,
                top: minY,
                transform: "translateZ(-32px)",
                overflow: "visible",
                pointerEvents: "none",
              }}
            >
              <path
                d={pathD}
                fill="none"
                stroke={stage.isLightTheme ? "#3A2C1E" : "#0A1416"}
                strokeWidth={22}
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
              <path
                d={pathD}
                fill="none"
                stroke={isTravelingThis ? "#FFD54F" : "#4EE89B"}
                strokeWidth={10}
                strokeLinecap="square"
                strokeLinejoin="miter"
                opacity={isTravelingThis ? 0.96 : 0.72}
              />
              {/* Edge Socket Ports */}
              <rect x={x1 - 12} y={y1 - 12} width={24} height={24} fill="#4EE89B" stroke="#0A1011" strokeWidth={4} />
              <rect x={x2 - 12} y={y2 - 12} width={24} height={24} fill="#4EE89B" stroke="#0A1011" strokeWidth={4} />
              {/* Center Golden Repeater */}
              <rect
                x={midX - 16}
                y={midY - 16}
                width={32}
                height={32}
                fill="#FFD54F"
                stroke="#0A1011"
                strokeWidth={5}
              />
              {/* Racing Glowing Energy Packet */}
              <rect
                x={px - 18}
                y={py - 18}
                width={36}
                height={36}
                fill="#FFFFFF"
                stroke={isTravelingThis ? "#FFD54F" : "#4EE89B"}
                strokeWidth={6}
              />
            </svg>
          );
        })}

        {/* Floating 3D Parallax Depth Cubes at +60px & -65px */}
        {visibleStations.map((st) => {
          const sec = currentFrame / Math.max(1, fps);
          const h = getOuterPlinthH(st);
          const w = getOuterPlinthW(st);
          const motes = [
            { dx: -w * 0.56, dy: -h * 0.34, dz: 62, s: 15, c: "#FFD54F" },
            { dx: w * 0.56, dy: h * 0.3, dz: 52, s: 13, c: "#4EE89B" },
            { dx: w * 0.52, dy: -h * 0.4, dz: -58, s: 18, c: "#6BFFEC" },
            { dx: -w * 0.52, dy: h * 0.38, dz: -66, s: 16, c: "#C59BFF" },
          ];
          return (
            <React.Fragment key={`motes-${st.index}`}>
              {motes.map((m, mi) => {
                const bobY = Math.sin(sec * 1.9 + st.index * 2 + mi * 1.5) * 16;
                return (
                  <div
                    key={mi}
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      left: st.x + m.dx,
                      top: st.y + m.dy + bobY,
                      width: m.s,
                      height: m.s,
                      transform: `translateZ(${m.dz}px)`,
                      background: m.c,
                      border: "2px solid #0A1011",
                      opacity: stage.isLightTheme ? 0.58 : 0.52,
                      boxShadow: `0 0 18px ${m.c}`,
                      pointerEvents: "none",
                    }}
                  />
                );
              })}
            </React.Fragment>
          );
        })}

        {/* Dynamically Fitted 3D Workstations */}
        {visibleStations.map((st) => {
          const sc = scenes[st.index];
          const localFrame =
            currentFrame < st.startFrame
              ? 0
              : currentFrame >= st.endFrame
                ? st.durationFrames - 1
                : currentFrame - st.startFrame;

          const isCurrent = st.index === activeIdx;
          const isInFlight =
            travelPair !== null &&
            (travelPair.from.index === st.index || travelPair.to.index === st.index);

          return (
            <FittedStation3D
              key={sc.id}
              station={st}
              camRy={cam!.ry}
              isLightTheme={stage.isLightTheme}
              opacity={isCurrent || isInFlight ? 1 : 0.38}
              onReportPlinthHeight={handleReportPlinthHeight}
            >
              {sc.render(localFrame, st.durationFrames, cam!)}
            </FittedStation3D>
          );
        })}
      </div>
    </div>
  );
};
