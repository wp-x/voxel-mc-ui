import React from "react";
import { PixelIcon, easeInOutQuad, easeOutCubic, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { useVideoStage } from "../stage/VideoStage";

export interface Voxel3DChartBar {
  id: string;
  label: string;
  sublabel?: string;
  value: number;
  maxValue?: number;
  tone?: "emerald" | "gold" | "diamond" | "redstone" | "amethyst";
  icon?: CustomIconName;
  highlight?: boolean;
}

export interface Voxel3DChartSceneProps extends MotionTimelineProps, McBaseProps {
  title: string;
  subtitle?: string;
  unit?: string;
  /** Uniform scale max across all 3D voxel towers (always starts from 0). */
  scaleMax?: number;
  bars: Voxel3DChartBar[];
  /** Footnote / honest data disclaimer (e.g. "示意数据 · 同仓库 10 次实测均值"). */
  footnote?: string;
  /** Optional KPI callout cards along the bottom rim. */
  highlights?: Array<{ value: string; label: string; tone?: "emerald" | "gold" | "diamond" }>;
  /** Frame when brick extrusion starts (allows seamless landing after morph-hammer handoff). */
  growStartFrame?: number;
  /** Starting isometric pitch/yaw matching MorphHammerStage's voxel-bricks landing pose. */
  initialPitchDeg?: number;
  initialYawDeg?: number;
  /** Target yaw after continuous 3D orbit sweep. */
  orbitEndYawDeg?: number;
}

interface TonePalette {
  top: string;
  topInner: string;
  front: string;
  frontDark: string;
  right: string;
  left: string;
  edge: string;
  glow: string;
  badgeBg: string;
  badgeText: string;
  lightText: string;
  darkText: string;
}

const TONE_PALETTES: Record<NonNullable<Voxel3DChartBar["tone"]>, TonePalette> = {
  emerald: {
    top: "#7BF7B8",
    topInner: "#B7FCD7",
    front: "#36C97D",
    frontDark: "#24995D",
    right: "#1B7A4A",
    left: "#2BB06C",
    edge: "#092417",
    glow: "rgba(78, 232, 155, 0.48)",
    badgeBg: "#4EE89B",
    badgeText: "#052214",
    lightText: "#0E6B42",
    darkText: "#6FF7B4",
  },
  gold: {
    top: "#FFE57F",
    topInner: "#FFF3BF",
    front: "#F0B938",
    frontDark: "#C78B1A",
    right: "#9E6A0F",
    left: "#DCA126",
    edge: "#2A1B04",
    glow: "rgba(255, 213, 79, 0.44)",
    badgeBg: "#FFD54F",
    badgeText: "#231703",
    lightText: "#9E6706",
    darkText: "#FFE082",
  },
  diamond: {
    top: "#9BF7FF",
    topInner: "#D4FCFF",
    front: "#4ED8E0",
    frontDark: "#2AA7B5",
    right: "#1D7F8C",
    left: "#38BFC9",
    edge: "#072024",
    glow: "rgba(107, 255, 236, 0.42)",
    badgeBg: "#6BFFEC",
    badgeText: "#062023",
    lightText: "#0E6E78",
    darkText: "#80FFF0",
  },
  redstone: {
    top: "#FF8A88",
    topInner: "#FFC1BF",
    front: "#E64A47",
    frontDark: "#B83230",
    right: "#8F2220",
    left: "#CF3D3B",
    edge: "#290808",
    glow: "rgba(239, 83, 80, 0.42)",
    badgeBg: "#EF5350",
    badgeText: "#FFFFFF",
    lightText: "#B72C2A",
    darkText: "#FF8F8C",
  },
  amethyst: {
    top: "#D9B8FF",
    topInner: "#EFE0FF",
    front: "#9F6DF2",
    frontDark: "#7949C9",
    right: "#5C33A3",
    left: "#8B5BE0",
    edge: "#1B0C33",
    glow: "rgba(169, 120, 248, 0.44)",
    badgeBg: "#A978F8",
    badgeText: "#FFFFFF",
    lightText: "#5B32A3",
    darkText: "#D4B3FF",
  },
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * True 6-Face CSS-3D Isometric Voxel Column Chart (`voxel-3d-chart`).
 *
 * Designed to receive flat voxel foundation pads (e.g. handed off from `MorphHammerStage`'s
 * `voxel-bricks` bridge) and extrude them layer-by-layer upward along `+Z` into real 3D
 * six-face Voxel prisms while an orbiting isometric camera sweeps around the towers.
 * Zero external WebGL dependencies — crisp hardware-accelerated pixel geometry on ANGLE GPU.
 */
export const Voxel3DChartScene: React.FC<Voxel3DChartSceneProps> = ({
  title,
  subtitle,
  unit = "%",
  scaleMax,
  bars,
  footnote,
  highlights,
  growStartFrame = 8,
  initialPitchDeg = 54,
  initialYawDeg = -24,
  orbitEndYawDeg,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? 110 : (controlledFrame ?? stage.frame);
  const isLight = stage.isLightTheme;

  const computedMax =
    scaleMax ?? Math.max(100, ...bars.map((b) => Math.max(b.value, b.maxValue ?? 0)));

  const sortedVals = [...bars].map((b) => b.value).sort((a, b) => b - a);
  const leadDelta = sortedVals.length >= 2 ? Math.round(sortedVals[0] - sortedVals[1]) : 0;
  const topBar = bars.reduce((best, cur) => (cur.value > best.value ? cur : best), bars[0]);
  const championIdx = Math.max(
    0,
    bars.findIndex((b) => Boolean(b.highlight || b.id === topBar?.id))
  );

  // Continuous 3D isometric orbit camera:
  // Starts at exact MorphHammer landing angle (initialPitchDeg / initialYawDeg),
  // holds steady as bricks begin erupting, then gracefully orbits across the 3D diorama
  // so viewers see the front, right, AND left voxel faces turn in real space with >= 28px air gap!
  const resolvedOrbitEndYaw = orbitEndYawDeg ?? (stage.isPortrait ? 18 : 14);
  const orbitT = staticMode ? 0.62 : easeInOutQuad(Math.max(0, Math.min(1, (f - 10) / 108)));
  const tableRx = lerp(initialPitchDeg, initialPitchDeg - (stage.isPortrait ? 7 : 6), orbitT);
  const tableRz = lerp(initialYawDeg, resolvedOrbitEndYaw, orbitT);

  // Orbit-synced elevation shift keeps >= 30px clear air gap on BOTH top crown & bottom corners
  const baseTableShiftY = stage.isPortrait
    ? lerp(84, 122, orbitT)
    : lerp(30, 62, orbitT);

  // 3D AE Hero Push-In scale as towers erupt into view
  const heroPushT = staticMode
    ? 1
    : easeOutCubic(Math.min(1, Math.max(0, (f - growStartFrame) / 56)));
  const heroScale = lerp(1.0, 1.025, heroPushT);

  // Damped AE Camera Impact Micro-Shake when champion column locks in (age ~ 22..36)
  const champLockFrame = growStartFrame + championIdx * 10 + 22;
  const lockDt = f - champLockFrame;
  const lockShakeActive = !staticMode && lockDt >= 0 && lockDt <= 14;
  const lockDecay = lockShakeActive ? Math.exp(-lockDt * 0.28) : 0;
  const impactShakeY = lockShakeActive ? Math.sin(lockDt * 2.55) * 4.0 * lockDecay : 0;
  const impactRollDeg = lockShakeActive ? Math.cos(lockDt * 2.2) * 1.2 * lockDecay : 0;
  const impactFlashAlpha =
    !staticMode && lockDt >= 0 && lockDt <= 12
      ? Math.max(0, 1 - lockDt / 12) * 0.42
      : 0;

  const tableShiftY = baseTableShiftY + impactShakeY;

  const headerPop = staticMode
    ? 1
    : evaluateSpring({ frame: Math.max(0, f - 2), fps, damping: 16, stiffness: 215, mass: 0.72 });

  const deltaDelay = growStartFrame + bars.length * 10 + 18;
  const deltaPop = staticMode
    ? 1
    : f >= deltaDelay
      ? evaluateSpring({ frame: f - deltaDelay, fps, damping: 13, stiffness: 245, mass: 0.68 })
      : 0;

  // Dimensions tuned for portrait (9:16) vs landscape (16:9), synced pixel-exact with MorphHammerStage
  const colCount = Math.max(1, bars.length);
  const prismW = stage.isPortrait
    ? colCount <= 3
      ? 146
      : 112
    : colCount <= 3
      ? 172
      : 140;
  const prismD = prismW;
  const colGap = stage.isPortrait
    ? colCount <= 3
      ? 72
      : 44
    : colCount <= 3
      ? 112
      : 82;
  const maxTowerH = stage.isPortrait ? 410 : 192;
  const brickPitch = stage.isPortrait ? 34 : 28;
  const boardLipH = stage.isPortrait ? 24 : 18;

  const boardPadX = stage.isPortrait ? 64 : 110;
  const boardPadY = stage.isPortrait ? 92 : 68;
  const boardW = colCount * prismW + (colCount - 1) * colGap + boardPadX * 2;
  const boardD = prismD + boardPadY * 2;

  const boardSurface = isLight ? "#ECE4D0" : "#131F22";
  const boardRim = isLight ? "#BFA982" : "#294145";
  const boardLip = isLight ? "#7A6343" : "#070E10";
  const gridColor = isLight ? "rgba(92, 72, 46, 0.14)" : "rgba(107, 255, 236, 0.12)";
  const wallBg = isLight ? "rgba(255, 250, 238, 0.56)" : "rgba(12, 22, 26, 0.54)";
  const wallLine = isLight ? "rgba(92, 72, 46, 0.22)" : "rgba(107, 255, 236, 0.22)";

  // Dynamic sun shading based on orbit yaw (sun sits upper-front-left)
  const rightLit = 0.72 + Math.max(0, -tableRz / 40) * 0.28;
  const leftLit = 0.72 + Math.max(0, tableRz / 40) * 0.28;

  const renderVoxelColumn = (bar: Voxel3DChartBar, idx: number) => {
    const palette = TONE_PALETTES[bar.tone ?? (idx === 0 ? "emerald" : "gold")];
    const isChampion = Boolean(bar.highlight || bar.id === topBar?.id);
    const barDelay = growStartFrame + idx * 10;
    const age = Math.max(0, f - barDelay);

    // Weighty Minecraft-block extrusion curve with crisp overshoot settle
    const growRaw = staticMode
      ? 1
      : age <= 0
        ? 0
        : evaluateSpring({
            frame: age,
            fps,
            damping: isChampion ? 13.5 : 15.5,
            stiffness: isChampion ? 118 : 132,
            mass: 1.05,
          });
    const growClamped = Math.max(0, Math.min(1.06, growRaw));
    const ratio = Math.max(0.08, Math.min(1, bar.value / computedMax));
    const targetH = Math.max(54, Math.round(ratio * maxTowerH));
    // Always start as a 16px foundation voxel pad on the floor (matches MorphHammer handoff!)
    const basePadH = 16;
    const currentH = Math.max(basePadH, Math.round(basePadH + (targetH - basePadH) * growClamped));
    const displayVal = Math.round(bar.value * Math.min(1, growClamped));

    const cx = boardPadX + idx * (prismW + colGap) + prismW / 2;
    const cy = boardPadY + prismD / 2;

    // Floating holographic crown & value pop once tower reaches ~70%
    const crownPop = staticMode
      ? 1
      : age > 12
        ? evaluateSpring({ frame: age - 12, fps, damping: 12, stiffness: 220, mass: 0.7 })
        : 0;
    const bobZ = staticMode ? 0 : Math.sin((f + idx * 11) * 0.14) * 5;
    const sparkAge = age - 22;
    const sparkActive = isChampion && !staticMode && sparkAge >= 0 && sparkAge <= 28;
    const shockT = isChampion && !staticMode && sparkAge >= 0 && sparkAge <= 26
      ? easeOutCubic(sparkAge / 26)
      : -1;
    const energySparksVisible = isChampion && (staticMode || age > 16);
    const floatingSparks = energySparksVisible
      ? [
          { angle: 0.35, radius: prismW * 0.62, speed: 0.022, phase: 0.0, size: 8, color: "#4EE89B" },
          { angle: 1.45, radius: prismW * 0.68, speed: 0.019, phase: 0.28, size: 7, color: "#FFD54F" },
          { angle: 2.55, radius: prismW * 0.6, speed: 0.025, phase: 0.52, size: 9, color: "#6BFFEC" },
          { angle: 3.65, radius: prismW * 0.66, speed: 0.021, phase: 0.74, size: 6, color: "#4EE89B" },
          { angle: 4.8, radius: prismW * 0.64, speed: 0.018, phase: 0.15, size: 8, color: "#FFD54F" },
          { angle: 5.7, radius: prismW * 0.7, speed: 0.024, phase: 0.63, size: 7, color: "#B7FCD7" },
        ]
      : [];

    // Horizontal brick course lines so the prism looks stacked out of discrete voxel bricks
    const brickGradientV = `repeating-linear-gradient(
      0deg,
      rgba(0,0,0,0.22) 0px,
      rgba(0,0,0,0.22) 2px,
      rgba(255,255,255,0.14) 2px,
      rgba(255,255,255,0.14) 4px,
      transparent 4px,
      transparent ${brickPitch}px
    )`;
    const brickGradientH = `repeating-linear-gradient(
      90deg,
      rgba(0,0,0,0.24) 0px,
      rgba(0,0,0,0.24) 2px,
      rgba(255,255,255,0.1) 2px,
      rgba(255,255,255,0.1) 4px,
      transparent 4px,
      transparent ${brickPitch}px
    )`;

    return (
      <div
        key={bar.id}
        style={{
          position: "absolute",
          left: cx - prismW / 2,
          top: cy - prismD / 2,
          width: prismW,
          height: prismD,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Floor contact shadow & energy pad glow */}
        <div
          style={{
            position: "absolute",
            inset: -14,
            background: isChampion
              ? `radial-gradient(circle, ${palette.glow} 0%, transparent 72%)`
              : "radial-gradient(circle, rgba(0,0,0,0.34) 0%, transparent 72%)",
            transform: "translateZ(1px)",
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: -6,
            border: `2px solid ${isChampion ? palette.badgeBg : "rgba(154,181,179,0.28)"}`,
            background: "rgba(0,0,0,0.22)",
            transform: "translateZ(2px)",
            pointerEvents: "none",
          }}
        />

        {/* Expanding glowing emerald/gold voxel shockwave rings around champion basepad on lock-in */}
        {shockT >= 0 && (
          <>
            <div
              style={{
                position: "absolute",
                inset: -8,
                border: "4px solid #4EE89B",
                boxShadow: "0 0 22px rgba(78,232,155,0.85), inset 0 0 14px rgba(78,232,155,0.45)",
                transform: `translateZ(3px) scale(${(0.95 + shockT * 1.15).toFixed(3)})`,
                opacity: Math.max(0, (1 - shockT) * 0.95),
                pointerEvents: "none",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: -4,
                border: "3px solid #FFD54F",
                boxShadow: "0 0 18px rgba(255,213,79,0.8)",
                transform: `translateZ(4px) scale(${(0.9 + Math.max(0, shockT - 0.12) * 0.92).toFixed(3)})`,
                opacity: Math.max(0, (1 - shockT) * 0.85),
                pointerEvents: "none",
              }}
            />
          </>
        )}

        {/* Rising glowing pixel energy cubes/sparks floating upward along +Z around champion pillar */}
        {floatingSparks.map((sp, spIdx) => {
          const cycle = staticMode
            ? (sp.phase + 0.35) % 1
            : (Math.max(0, age - 16) * sp.speed + sp.phase) % 1;
          const theta = sp.angle + (staticMode ? 0 : f * 0.015 * (spIdx % 2 === 0 ? 1 : -1));
          const sx = prismW / 2 + Math.cos(theta) * sp.radius;
          const sy = prismD / 2 + Math.sin(theta) * (sp.radius * 0.85);
          const sz = 18 + cycle * (currentH + 46);
          const fadeIn = Math.min(1, cycle / 0.18);
          const fadeOut = Math.min(1, (1 - cycle) / 0.24);
          const spAlpha = fadeIn * fadeOut * 0.92;
          return (
            <div
              key={`spark-${spIdx}`}
              style={{
                position: "absolute",
                left: sx - sp.size / 2,
                top: sy - sp.size / 2,
                width: sp.size,
                height: sp.size,
                transform: `translateZ(${sz.toFixed(1)}px) rotateZ(${(-tableRz).toFixed(2)}deg) rotateX(${(-tableRx).toFixed(2)}deg)`,
                background: sp.color,
                border: "1.5px solid #081A12",
                boxShadow: `0 0 10px ${sp.color}`,
                opacity: spAlpha,
                pointerEvents: "none",
              }}
            />
          );
        })}

        {/* BACK FACE (y = 0, facing -Y) */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: -currentH,
            width: prismW,
            height: currentH,
            transformOrigin: "50% 100%",
            transform: "rotateX(-90deg)",
            backgroundColor: palette.right,
            backgroundImage: brickGradientV,
            border: `2px solid ${palette.edge}`,
            boxSizing: "border-box",
            backfaceVisibility: "visible",
          }}
        />

        {/* LEFT FACE (x = 0, facing -X) */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: currentH,
            height: prismD,
            transformOrigin: "0% 50%",
            transform: "rotateY(-90deg)",
            backgroundColor: palette.left,
            backgroundImage: `${brickGradientH}, linear-gradient(90deg, ${palette.frontDark} 0%, ${palette.left} 100%)`,
            border: `2px solid ${palette.edge}`,
            boxSizing: "border-box",
            filter: `brightness(${leftLit.toFixed(2)})`,
            backfaceVisibility: "visible",
          }}
        />

        {/* RIGHT FACE (x = W, facing +X) */}
        <div
          style={{
            position: "absolute",
            left: prismW,
            top: 0,
            width: currentH,
            height: prismD,
            transformOrigin: "0% 50%",
            transform: "rotateY(-90deg)",
            backgroundColor: palette.right,
            backgroundImage: `${brickGradientH}, linear-gradient(90deg, rgba(0,0,0,0.24) 0%, transparent 100%)`,
            border: `2px solid ${palette.edge}`,
            boxSizing: "border-box",
            filter: `brightness(${rightLit.toFixed(2)})`,
            backfaceVisibility: "visible",
          }}
        />

        {/* FRONT FACE (y = D, facing +Y) */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: prismD - currentH,
            width: prismW,
            height: currentH,
            transformOrigin: "50% 100%",
            transform: "rotateX(-90deg)",
            backgroundColor: palette.front,
            backgroundImage: `${brickGradientV}, linear-gradient(180deg, ${palette.front} 0%, ${palette.frontDark} 100%)`,
            border: `3px solid ${palette.edge}`,
            boxShadow: `inset 4px 4px 0 rgba(255,255,255,0.28), inset -4px -4px 0 rgba(0,0,0,0.22)`,
            boxSizing: "border-box",
            overflow: "hidden",
            backfaceVisibility: "visible",
          }}
        >
          {/* Specular vertical sheen stripe on front voxel face */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(110deg, transparent 22%, rgba(255,255,255,0.22) 34%, transparent 48%)",
              pointerEvents: "none",
            }}
          />
        </div>

        {/* TOP FACE (z = currentH, sunlit bevel cap!) */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: prismW,
            height: prismD,
            transform: `translateZ(${currentH}px)`,
            backgroundColor: palette.top,
            backgroundImage: `linear-gradient(135deg, ${palette.topInner} 0%, ${palette.top} 55%, ${palette.front} 100%)`,
            border: `3px solid ${palette.edge}`,
            boxShadow: `inset 4px 4px 0 rgba(255,255,255,0.6), inset -4px -4px 0 rgba(0,0,0,0.18)${
              isChampion ? `, 0 0 28px ${palette.glow}` : ""
            }`,
            boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* Inner carved voxel rune frame on the top cap */}
          <div
            style={{
              width: "66%",
              height: "66%",
              border: `2px solid rgba(255,255,255,0.48)`,
              background: "rgba(255,255,255,0.12)",
            }}
          />
        </div>

        {/* BILLBOARD FLOATING ICON + GIANT VALUE hovering above the rising 3D tower top */}
        <div
          style={{
            position: "absolute",
            left: prismW / 2,
            top: prismD / 2,
            transformStyle: "preserve-3d",
            transform: `translateZ(${(currentH + 26 + bobZ).toFixed(1)}px) rotateZ(${(-tableRz).toFixed(2)}deg) rotateX(${(-tableRx).toFixed(2)}deg)`,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              transform: `translate(-50%, -100%) scale(${(0.7 + crownPop * 0.3).toFixed(3)})`,
              opacity: Math.min(1, crownPop * 1.4),
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 6,
              position: "relative",
            }}
          >
            {sparkActive && (
              <ParticleBurst
                triggerKey={`champ-${bar.id}`}
                count={18}
                spread={115}
                colorPalette={["#FFD54F", "#4EE89B", "#6BFFEC", "#FFFFFF"]}
                frame={sparkAge}
                fps={fps}
              />
            )}
            {bar.icon && (
              <div
                style={{
                  filter: isChampion
                    ? "drop-shadow(0 6px 14px rgba(255,213,79,0.75))"
                    : "drop-shadow(0 5px 8px rgba(0,0,0,0.45))",
                }}
              >
                <PixelIcon
                  name={bar.icon}
                  size={stage.isPortrait ? (isChampion ? 64 : 48) : isChampion ? 56 : 44}
                />
              </div>
            )}
            <div
              style={{
                padding: stage.isPortrait
                  ? isChampion
                    ? "6px 18px"
                    : "4px 14px"
                  : isChampion
                    ? "5px 16px"
                    : "4px 12px",
                background: isChampion
                  ? palette.badgeBg
                  : isLight
                    ? "rgba(255, 250, 238, 0.96)"
                    : "rgba(10, 17, 20, 0.94)",
                border: `3px solid ${isChampion ? "#0A1214" : palette.front}`,
                boxShadow: "0 6px 0 rgba(0,0,0,0.45)",
                fontFamily: "var(--mc-font-mono)",
                fontSize: stage.isPortrait ? (isChampion ? 46 : 36) : isChampion ? 38 : 32,
                fontWeight: 900,
                lineHeight: 1.05,
                color: isChampion
                  ? palette.badgeText
                  : isLight
                    ? palette.lightText
                    : palette.darkText,
                whiteSpace: "nowrap",
              }}
            >
              {displayVal}
              {unit}
            </div>
          </div>
        </div>

        {/* FLOOR FRONT NAMEPLATE sitting cleanly on the 3D table apron in front of each column */}
        <div
          style={{
            position: "absolute",
            left: prismW / 2 - (prismW + (stage.isPortrait ? 40 : 32)) / 2,
            top: prismD + (stage.isPortrait ? 14 : 10),
            width: prismW + (stage.isPortrait ? 40 : 32),
            transform: "translateZ(4px)",
            textAlign: "center",
            padding: stage.isPortrait ? "8px 10px" : "6px 8px",
            background: isChampion
              ? isLight
                ? "rgba(232, 250, 241, 0.96)"
                : "rgba(16, 48, 36, 0.94)"
              : isLight
                ? "rgba(255, 250, 238, 0.92)"
                : "rgba(15, 24, 27, 0.9)",
            border: `2.5px solid ${isChampion ? palette.front : boardRim}`,
            boxShadow: "0 4px 0 rgba(0,0,0,0.28)",
          }}
        >
          <div
            style={{
              fontSize: stage.isPortrait ? 20 : 17,
              fontWeight: 900,
              color: isLight ? "#1E160D" : "#F3F8F6",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {bar.label}
          </div>
          {bar.sublabel && (
            <div
              style={{
                marginTop: 2,
                fontSize: stage.isPortrait ? 15 : 13,
                fontWeight: 800,
                color: isChampion
                  ? isLight
                    ? palette.lightText
                    : palette.darkText
                  : isLight
                    ? "#6E5A3C"
                    : "#9AB5B3",
                whiteSpace: "nowrap",
              }}
            >
              {bar.sublabel}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        alignItems: "center",
        padding: stage.isPortrait ? "10px 6px" : "6px 12px",
        gap: stage.isPortrait ? 12 : 8,
        position: "relative",
        transformStyle: "preserve-3d",
        ...style,
      }}
    >
      {/* Top Title + Champion Delta Pill */}
      <div
        style={{
          width: "100%",
          display: "flex",
          flexDirection: stage.isPortrait ? "column" : "row",
          alignItems: "center",
          justifyContent: stage.isPortrait ? "center" : "space-between",
          gap: stage.isPortrait ? 10 : 18,
          opacity: Math.min(1, headerPop * 1.4),
          transform: `translateY(${((1 - headerPop) * -14).toFixed(1)}px)`,
          zIndex: 4,
        }}
      >
        <div style={{ textAlign: stage.isPortrait ? "center" : "left" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 4,
            }}
          >
            <span
              style={{
                fontFamily: "var(--mc-font-mono)",
                fontSize: stage.isPortrait ? 15 : 14,
                fontWeight: 900,
                letterSpacing: "0.08em",
                padding: "3px 10px",
                background: isLight ? "#1E1810" : "#4EE89B",
                color: isLight ? "#FFD54F" : "#072115",
                border: "2px solid #0A1011",
              }}
            >
              3D VOXEL BENCHMARK
            </span>
          </div>
          <div
            style={{
              fontSize: stage.isPortrait ? 44 : 36,
              fontWeight: 900,
              lineHeight: 1.12,
              color: isLight ? "#1E160D" : "#F5FAF8",
              textShadow: isLight ? "none" : "0 3px 0 #080E10",
            }}
          >
            {title}
          </div>
          {subtitle && (
            <div
              style={{
                marginTop: 4,
                fontSize: stage.isPortrait ? 20 : 17,
                fontWeight: 700,
                color: isLight ? "#6B573A" : "#A2BDBB",
              }}
            >
              {subtitle}
            </div>
          )}
        </div>

        {leadDelta > 0 && (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: stage.isPortrait ? "10px 22px" : "10px 20px",
              background: "linear-gradient(180deg, #FFE082 0%, #F0B429 100%)",
              color: "#221602",
              border: "3px solid #1C1304",
              boxShadow: "0 5px 0 #1C1304, 0 12px 24px rgba(255,213,79,0.28)",
              fontSize: stage.isPortrait ? 24 : 21,
              fontWeight: 900,
              transform: `scale(${(0.75 + deltaPop * 0.25).toFixed(3)})`,
              opacity: Math.min(1, deltaPop * 1.4),
              whiteSpace: "nowrap",
            }}
          >
            <PixelIcon name="badge_trophy_gold" size={stage.isPortrait ? 32 : 28} />
            <span>
              冠军领先 +{leadDelta}
              {unit}
            </span>
          </div>
        )}
      </div>

      {/* TRUE 3D ISOMETRIC VOXEL DIORAMA STAGE */}
      <div
        style={{
          flex: 1,
          width: "100%",
          minHeight: 0,
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          perspective: stage.isPortrait ? 1750 : 1950,
          perspectiveOrigin: "50% 42%",
          overflow: "visible",
          transform: impactRollDeg !== 0 ? `rotate(${impactRollDeg.toFixed(2)}deg)` : undefined,
        }}
      >
        {/* Ambient spotlight pool behind diorama (pulses softly on champion lock-in!) */}
        <div
          style={{
            position: "absolute",
            width: stage.isPortrait ? 760 : 980,
            height: stage.isPortrait ? 480 : 380,
            background: isLight
              ? "radial-gradient(ellipse at 50% 56%, rgba(78, 232, 155, 0.22) 0%, rgba(255, 213, 79, 0.14) 42%, transparent 72%)"
              : "radial-gradient(ellipse at 50% 56%, rgba(78, 232, 155, 0.24) 0%, rgba(107, 255, 236, 0.12) 45%, transparent 74%)",
            pointerEvents: "none",
          }}
        />
        {impactFlashAlpha > 0.01 && (
          <div
            style={{
              position: "absolute",
              width: stage.isPortrait ? 780 : 1060,
              height: stage.isPortrait ? 520 : 420,
              background:
                "radial-gradient(ellipse at 42% 52%, rgba(78, 232, 155, 0.45) 0%, rgba(255, 213, 79, 0.26) 44%, transparent 72%)",
              opacity: impactFlashAlpha,
              pointerEvents: "none",
            }}
          />
        )}

        {/* Orbiting 3D Isometric Voxel Floor Table */}
        <div
          style={{
            position: "relative",
            width: boardW,
            height: boardD,
            transformStyle: "preserve-3d",
            transform: `translateY(${tableShiftY.toFixed(1)}px) scale3d(${heroScale.toFixed(4)}, ${heroScale.toFixed(4)}, ${heroScale.toFixed(4)}) rotateX(${tableRx.toFixed(2)}deg) rotateZ(${tableRz.toFixed(2)}deg)`,
          }}
        >
          {/* Diorama Floor Top Surface + Blueprint Pixel Grid */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: boardSurface,
              backgroundImage: `
                linear-gradient(to right, ${gridColor} 2px, transparent 2px),
                linear-gradient(to bottom, ${gridColor} 2px, transparent 2px)
              `,
              backgroundSize: "48px 48px",
              border: `4px solid ${boardRim}`,
              boxShadow: `inset 0 0 40px rgba(0,0,0,${isLight ? 0.08 : 0.42}), 0 28px 60px rgba(0,0,0,${isLight ? 0.22 : 0.6})`,
            }}
          />

          {/* Thick Extruded Voxel Diorama Baseplate Front Lip */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: boardD,
              width: boardW,
              height: boardLipH,
              transformOrigin: "50% 0%",
              transform: "rotateX(-90deg)",
              background: boardLip,
              border: `2px solid ${boardRim}`,
              boxSizing: "border-box",
            }}
          />
          {/* Thick Extruded Right Lip */}
          <div
            style={{
              position: "absolute",
              left: boardW,
              top: 0,
              width: boardLipH,
              height: boardD,
              transformOrigin: "0% 50%",
              transform: "rotateY(90deg)",
              background: boardLip,
              border: `2px solid ${boardRim}`,
              boxSizing: "border-box",
              filter: "brightness(0.8)",
            }}
          />
          {/* Thick Extruded Left Lip */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: boardLipH,
              height: boardD,
              transformOrigin: "0% 50%",
              transform: "rotateY(90deg)",
              background: boardLip,
              border: `2px solid ${boardRim}`,
              boxSizing: "border-box",
              filter: "brightness(0.9)",
            }}
          />

          {/* Holographic 3D Calibration Back-Wall (y = 0, rises along +Z!) */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: -(maxTowerH + 24),
              width: boardW,
              height: maxTowerH + 24,
              transformOrigin: "50% 100%",
              transform: "rotateX(-90deg)",
              background: `linear-gradient(180deg, transparent 0%, ${wallBg} 100%)`,
              borderBottom: `3px solid ${boardRim}`,
              pointerEvents: "none",
            }}
          >
            {[100, 50].map((pct) => (
              <div
                key={pct}
                style={{
                  position: "absolute",
                  left: 16,
                  right: 16,
                  bottom: Math.round((pct / 100) * maxTowerH),
                  borderTop: `2px dashed ${wallLine}`,
                  display: "flex",
                  justifyContent: "flex-end",
                  paddingTop: 4,
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 14,
                    fontWeight: 800,
                    color: isLight ? "#8C7656" : "#67918E",
                  }}
                >
                  GRID {pct}%
                </span>
              </div>
            ))}
          </div>

          {/* Render all true 6-face 3D Voxel Columns */}
          {bars.map(renderVoxelColumn)}
        </div>
      </div>

      {/* Bottom Metric Strip & Footnote */}
      <div
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: stage.isPortrait ? 10 : 8,
          zIndex: 4,
        }}
      >
        {highlights && highlights.length > 0 && (
          <div
            style={{
              width: "100%",
              display: "grid",
              gridTemplateColumns: `repeat(${highlights.length}, minmax(0, 1fr))`,
              gap: stage.isPortrait ? 12 : 16,
              opacity: Math.min(1, deltaPop * 1.4),
              transform: `translateY(${((1 - deltaPop) * 14).toFixed(1)}px)`,
            }}
          >
            {highlights.map((h, i) => {
              const p = TONE_PALETTES[h.tone ?? "emerald"];
              return (
                <div
                  key={`${h.label}-${i}`}
                  style={{
                    padding: stage.isPortrait ? "14px 12px" : "10px 16px",
                    background: isLight ? "#FDF9EE" : "#0D171A",
                    border: `2.5px solid ${isLight ? "#C8B692" : "rgba(154,181,179,0.28)"}`,
                    borderTop: `4px solid ${p.front}`,
                    boxShadow: "0 4px 0 rgba(0,0,0,0.24)",
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: stage.isPortrait ? 30 : 26,
                      fontWeight: 900,
                      color: isLight ? p.lightText : p.darkText,
                      lineHeight: 1.1,
                    }}
                  >
                    {h.value}
                  </div>
                  <div
                    style={{
                      marginTop: 4,
                      fontSize: stage.isPortrait ? 16 : 14,
                      fontWeight: 800,
                      color: isLight ? "#5E4B32" : "#B4C9C7",
                    }}
                  >
                    {h.label}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {footnote && (
          <div
            style={{
              fontFamily: "var(--mc-font-mono)",
              fontSize: stage.isPortrait ? 15 : 14,
              fontWeight: 700,
              color: isLight ? "#7A684C" : "#7F9B99",
              textAlign: "center",
            }}
          >
            {footnote}
          </div>
        )}
      </div>
    </div>
  );
};
