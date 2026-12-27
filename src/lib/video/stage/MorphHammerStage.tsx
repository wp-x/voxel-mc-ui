import React, { useMemo, useRef } from "react";
import {
  PixelIcon,
  easeInOutQuad,
  easeOutCubic,
  evaluateSpring,
} from "../../core";
import { useElementSize } from "../../surfaces/hooks";
import type { CustomIconName, RarityTier } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { ItemSlot } from "../../hud/ItemSlot";
import { useVideoStage } from "./VideoStage";
import { Voxel3DSlab } from "./Voxel3DSlab";

export type MorphHammerKind =
  | "skill-rack"
  | "emerald-patch"
  | "energy-bar"
  | "voxel-bricks"
  | "crown-emblem"
  | "gear-core"
  | "dossier-seal";

export interface MorphHammerSpec {
  kind: MorphHammerKind;
  /** Short HUD callout shown on the morph hammer during handoff. */
  label?: string;
  /** Primary glow / material accent for the morph bridge. */
  accentColor?: string;
  /** Optional text payload (e.g. code patch line or energy bar label). */
  codeText?: string;
  /** Optional filename badge for `emerald-patch` morph header (e.g. "webhook.ts"). */
  fileLabel?: string;
  /** Optional custom icon names for slot / emblem morphs. */
  icons?: CustomIconName[];
  /** Number of voxel foundation cubes for `voxel-bricks` morph (matches target Voxel3DChartScene bars). */
  brickCount?: 3 | 4;
}

export interface MorphHammerSceneItem {
  id: string;
  sceneType: string;
  durationFrames: number;
  accentColor?: string;
  preferredHeight?: number;
  /** Local frames that trigger an AE damped impact camera shake + micro zoom-kick. */
  shakeFrames?: number[];
  /** When true, renders the scene directly in open 3D studio space (ideal for Voxel3DChartScene). */
  frameless?: boolean;
  /** Outgoing visual hammer bridging this scene into the next scene. */
  outHammer?: MorphHammerSpec;
  render: (localFrame: number, durationFrames: number) => React.ReactNode;
}

export interface MorphHammerStageProps {
  scenes: MorphHammerSceneItem[];
  /** Number of frames for each shared visual-hammer morph bridge. Default 26. */
  bridgeFrames?: number;
  className?: string;
  style?: React.CSSProperties;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOutSine(t: number): number {
  const x = clamp01(t);
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

function easeInCubic(t: number): number {
  const x = clamp01(t);
  return x * x * x;
}

function easeOutQuart(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 4);
}

function easeInOutQuint(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

/**
 * Automatically infers the highest-causality physical Visual Hammer between two adjacent scenes
 * whenever an explicit `morphHammer` spec is omitted.
 */
export function inferMorphHammer(
  fromType: string,
  toType: string,
  accentColor = "#4EE89B"
): MorphHammerSpec {
  if (toType === "voxel-3d-chart" || toType === "measured-bars") {
    return {
      kind: "voxel-bricks",
      label: "VOXEL GROWTH",
      accentColor: "#4EE89B",
    };
  }
  if (toType === "causal-flywheel" || toType === "anatomy-cutaway") {
    return {
      kind: "gear-core",
      label: toType === "anatomy-cutaway" ? "CORE CUTAWAY" : "FLYWHEEL IGNITE",
      accentColor: toType === "anatomy-cutaway" ? "#6BFFEC" : "#4EE89B",
      icons: [toType === "anatomy-cutaway" ? "dev_cpu_chip" : "dev_ai_spark_core"],
    };
  }
  if (toType === "funnel-flow") {
    return {
      kind: "energy-bar",
      label: "EFFICIENCY FUNNEL",
      accentColor: "#FFD54F",
    };
  }
  if (
    fromType === "evidence-dossier" ||
    fromType === "timeline-chronicle" ||
    fromType === "matrix-quadrant"
  ) {
    return {
      kind: "dossier-seal",
      label: "VERDICT LOCKED",
      accentColor: "#FFD54F",
      icons: ["site_shield_verified"],
    };
  }
  if (fromType === "workspace-simulation" && toType === "terminal-session") {
    return {
      kind: "skill-rack",
      label: "SKILL RACK ➔ TTY",
      accentColor: "#FFD54F",
    };
  }
  if (fromType === "terminal-session" && toType === "code-editor") {
    return {
      kind: "emerald-patch",
      label: "PATCH LOCK",
      codeText: "+ jwt.verify(raw, SECRET)",
      accentColor: "#4EE89B",
    };
  }
  if (
    (fromType === "code-editor" || fromType === "terminal-session") &&
    toType === "tool-circuit"
  ) {
    return {
      kind: "energy-bar",
      label: "32/32 PASS ➔ CIRCUIT BUS",
      accentColor: "#4EE89B",
    };
  }
  return {
    kind: "crown-emblem",
    label: "SCENE HANDOFF",
    accentColor,
  };
}

/**
 * Self-measuring fitted 3D plinth for `morph-hammer` scenes so zero scenes ever clip or leave dead gaps.
 * In 16:9 landscape, renders a true 16:9 inner stage (`1536 × 864`) inside a `1576 × 904` carved plinth.
 */
const FittedMorphPlinth: React.FC<{
  contentWidth: number;
  maxSafeHeight: number;
  preferredHeight?: number;
  plinthPad?: number;
  accentColor: string;
  isLightTheme: boolean;
  camRy: number;
  frameless?: boolean;
  children: React.ReactNode;
}> = ({
  contentWidth,
  maxSafeHeight,
  preferredHeight,
  plinthPad = 26,
  accentColor,
  isLightTheme,
  camRy,
  frameless = false,
  children,
}) => {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const measured = useElementSize(innerRef, {
    width: contentWidth,
    height: preferredHeight ?? Math.round(maxSafeHeight * 0.86),
  });

  if (frameless) {
    return (
      <div
        style={{
          width: contentWidth,
          height: maxSafeHeight,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          transformStyle: "preserve-3d",
        }}
      >
        {children}
      </div>
    );
  }

  const naturalH = Math.max(240, preferredHeight ? Math.max(preferredHeight, measured.height) : measured.height);
  const fitScale = naturalH > maxSafeHeight ? maxSafeHeight / naturalH : 1;
  const fittedInnerH = Math.round(naturalH * fitScale);
  const pad = plinthPad;
  const outerW = contentWidth + pad * 2;
  const outerH = fittedInnerH + pad * 2;
  // Voxel3DSlab (platform) applies an internal 26px padding; offset cleanly to hit exact `plinthPad` visually.
  const slabPaddingOffset = pad - 26;

  return (
    <div
      style={{
        width: outerW,
        height: outerH,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transformStyle: "preserve-3d",
      }}
    >
      <Voxel3DSlab
        camRy={camRy}
        depth={20}
        variant="platform"
        accentColor={accentColor}
        isLightTheme={isLightTheme}
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: contentWidth,
            height: fittedInnerH,
            margin: slabPaddingOffset,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transformStyle: "preserve-3d",
          }}
        >
          <div
            ref={innerRef}
            style={{
              width: contentWidth,
              height: preferredHeight ? preferredHeight : undefined,
              minHeight: preferredHeight ? preferredHeight : undefined,
              boxSizing: "border-box",
              display: "flex",
              flexDirection: "column",
              transform: fitScale < 0.999 ? `scale(${fitScale.toFixed(4)})` : undefined,
              transformOrigin: "center center",
              transformStyle: "preserve-3d",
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
 * Physical 3D Voxel Cube primitive used by the `voxel-bricks` morph hammer as it slams into frame,
 * aligns horizontally, and folds onto the 3D isometric floor to grow into `Voxel3DChartScene`.
 */
const MorphVoxelCube: React.FC<{
  size: number;
  height: number;
  top: string;
  front: string;
  right: string;
  left: string;
  edge: string;
  glow: string;
}> = ({ size, height, top, front, right, left, edge, glow }) => (
  <div
    style={{
      position: "relative",
      width: size,
      height: size,
      transformStyle: "preserve-3d",
    }}
  >
    {/* Glow pad under cube */}
    <div
      style={{
        position: "absolute",
        inset: -16,
        background: `radial-gradient(circle, ${glow} 0%, transparent 72%)`,
        transform: "translateZ(1px)",
      }}
    />
    {/* Front face */}
    <div
      style={{
        position: "absolute",
        left: 0,
        top: size - height,
        width: size,
        height,
        transformOrigin: "50% 100%",
        transform: "rotateX(-90deg)",
        background: front,
        border: `3px solid ${edge}`,
        boxSizing: "border-box",
      }}
    />
    {/* Right face */}
    <div
      style={{
        position: "absolute",
        left: size,
        top: 0,
        width: height,
        height: size,
        transformOrigin: "0% 50%",
        transform: "rotateY(-90deg)",
        background: right,
        border: `3px solid ${edge}`,
        boxSizing: "border-box",
      }}
    />
    {/* Left face */}
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: height,
        height: size,
        transformOrigin: "0% 50%",
        transform: "rotateY(-90deg)",
        background: left,
        border: `3px solid ${edge}`,
        boxSizing: "border-box",
      }}
    />
    {/* Top face */}
    <div
      style={{
        position: "absolute",
        inset: 0,
        transform: `translateZ(${height}px)`,
        background: top,
        border: `3px solid ${edge}`,
        boxShadow: `inset 4px 4px 0 rgba(255,255,255,0.55), 0 0 24px ${glow}`,
        boxSizing: "border-box",
      }}
    />
  </div>
);

/**
 * Isolated 2D-composited AE Morph Chamber backdrop with radial kinetic speed-lines
 * and directional pixel shockwave flash peaking at `t ∈ [0.45, 0.55]` when BOTH
 * outgoing & incoming scenes are strictly at `opacity: 0`.
 */
const MorphChamberBackdrop: React.FC<{
  t: number;
  kind: MorphHammerKind;
  accentColor: string;
  isLightTheme: boolean;
}> = ({ t, kind, accentColor, isLightTheme }) => {
  const isVoxel = kind === "voxel-bricks";
  const chamberIn = easeOutCubic(clamp01((t - 0.18) / 0.18));
  const chamberOut = 1 - easeInOutQuad(clamp01((t - (isVoxel ? 0.66 : 0.62)) / 0.18));
  const chamberAlpha = chamberIn * chamberOut;

  // Crisp kinetic speed-lines & directional shockwave flash across apex `t ∈ [0.35, 0.65]`
  const apexProgress = clamp01((t - 0.35) / 0.30);
  const apexBell = t >= 0.35 && t <= 0.65 ? Math.sin(apexProgress * Math.PI) : 0;
  const peakBoost = t >= 0.43 && t <= 0.57 ? Math.sin(clamp01((t - 0.43) / 0.14) * Math.PI) : 0;

  if (chamberAlpha <= 0.005 && apexBell <= 0.005) return null;

  const rayCount = 24;
  const palette = [accentColor, "#4EE89B", "#FFD54F", "#6BFFEC"];
  const shockScale = lerp(0.32, 1.58, easeOutQuart(apexProgress));
  const slashOffset = lerp(-62, 62, easeInOutQuint(apexProgress));

  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {/* Isolated studio pocket backdrop ensuring 100% contrast & zero scene ghosting at apex */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: chamberAlpha * (isLightTheme ? 0.84 : 0.9),
          background: isLightTheme
            ? `radial-gradient(circle at 50% 48%, ${accentColor}38 0%, rgba(244, 236, 217, 0.94) 56%, rgba(232, 220, 194, 0.98) 100%)`
            : `radial-gradient(circle at 50% 48%, ${accentColor}36 0%, rgba(9, 17, 20, 0.95) 54%, rgba(5, 10, 12, 0.98) 100%)`,
        }}
      />

      {/* Crisp pixel-blueprint grid flash inside the morph pocket */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: chamberAlpha * (0.28 + peakBoost * 0.24),
          backgroundImage: `
            linear-gradient(to right, ${isLightTheme ? "rgba(74,57,39,0.16)" : `${accentColor}26`} 2px, transparent 2px),
            linear-gradient(to bottom, ${isLightTheme ? "rgba(74,57,39,0.16)" : `${accentColor}26`} 2px, transparent 2px)
          `,
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(circle at 50% 50%, #000 22%, transparent 78%)",
          WebkitMaskImage: "radial-gradient(circle at 50% 50%, #000 22%, transparent 78%)",
        }}
      />

      {/* Radial Kinetic Speed-Lines (peaking t ∈ [0.45, 0.55]) */}
      {apexBell > 0.01 && (
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            inset: 0,
            opacity: apexBell * (isLightTheme ? 0.72 : 0.88),
          }}
        >
          {Array.from({ length: rayCount }).map((_, idx) => {
            const angle = (idx / rayCount) * Math.PI * 2 + 0.13;
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const rInner = lerp(155, 290, apexProgress) + (idx % 3) * 28;
            const rOuter = 540 + (idx % 2) * 95;
            const stroke = idx % 5 === 0 ? "#FFFFFF" : palette[idx % palette.length];
            const width = idx % 3 === 0 ? 5.5 : 3;
            return (
              <line
                key={idx}
                x1={500 + cos * rInner}
                y1={500 + sin * rInner}
                x2={500 + cos * rOuter}
                y2={500 + sin * rOuter}
                stroke={stroke}
                strokeWidth={width}
                strokeLinecap="square"
                opacity={idx % 2 === 0 ? 0.92 : 0.64}
              />
            );
          })}
        </svg>
      )}

      {/* Expanding Voxel Shockwave Frame + Directional Energy Slash */}
      {apexBell > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* Outer pixel shockwave square */}
          <div
            style={{
              width: 440,
              height: 440,
              border: `5px solid ${accentColor}`,
              boxShadow: `0 0 42px ${accentColor}AA, inset 0 0 32px ${accentColor}55`,
              opacity: apexBell * 0.85,
              transform: `scale(${shockScale.toFixed(3)}) rotate(${(apexProgress * 18 - 9).toFixed(1)}deg)`,
            }}
          />
          {/* Inner golden counter-rotating shockwave diamond */}
          <div
            style={{
              position: "absolute",
              width: 310,
              height: 310,
              border: "4px solid #FFD54F",
              boxShadow: "0 0 30px rgba(255,213,79,0.7)",
              opacity: peakBoost * 0.82,
              transform: `scale(${(shockScale * 0.86).toFixed(3)}) rotate(${(45 - apexProgress * 24).toFixed(1)}deg)`,
            }}
          />
          {/* Crisp directional whip-slash highlight */}
          <div
            style={{
              position: "absolute",
              width: "140%",
              height: 76,
              background: `linear-gradient(90deg, transparent 10%, ${accentColor}44 38%, rgba(255,255,255,0.42) 50%, #FFD54F44 62%, transparent 90%)`,
              opacity: peakBoost * (isLightTheme ? 0.55 : 0.72),
              transform: `translateY(${slashOffset.toFixed(1)}px) rotate(-11deg)`,
            }}
          />
        </div>
      )}
    </div>
  );
};

/**
 * Isolated Full-Impact AE Visual-Hammer Overlay (`zIndex: 40`, separate from the scene's
 * `preserve-3d` root so tilted scene cards can NEVER Z-fight or slice through morph elements).
 *
 * - Standard hammers run inside `t ∈ [0.22, 0.78]` (peaking while both scenes are at `opacity: 0`).
 * - `voxel-bricks` runs inside `t ∈ [0.22, 0.84]`, slamming cubes in overhead (`rx: 0`),
 *   violently pitching down to `rx: 54°, rz: -24°` by `t = 0.74`, and handing off cleanly
 *   as `Voxel3DChartScene` fades in over `t ∈ [0.74, 0.96]` at the exact same pose!
 */
const HeroMorphOverlay: React.FC<{
  hammer: MorphHammerSpec;
  t: number;
  fps: number;
  bridgeFrames: number;
  centerOffsetY: number;
  isPortrait: boolean;
  isLightTheme: boolean;
}> = ({ hammer, t, fps, bridgeFrames, centerOffsetY, isPortrait, isLightTheme }) => {
  const accent = hammer.accentColor ?? "#4EE89B";

  // 4) VOXEL BRICKS -> OVERHEAD SLAM + VIOLENT PITCH-DOWN TO EXACT `Voxel3DChartScene` POSE (`t ∈ [0.22, 0.84]`)
  if (hammer.kind === "voxel-bricks") {
    if (t < 0.22 || t > 0.84) return null;

    const slamT = clamp01((t - 0.22) / 0.12); // 0.22..0.34: huge cubes slam into center frame
    const foldT = easeInOutQuint(clamp01((t - 0.34) / 0.40)); // 0.34..0.74: violent AE camera pitch-down to 54° / -24°
    const handoffFadeOut = 1 - easeInOutQuad(clamp01((t - 0.74) / 0.10)); // 0.74..0.84: clean pixel-synced handoff
    const alpha = easeOutCubic(slamT) * handoffFadeOut;

    if (alpha <= 0.005) return null;

    const slamPop = evaluateSpring({
      frame: Math.max(0, (t - 0.22) * bridgeFrames),
      fps,
      damping: 12,
      stiffness: 260,
      mass: 0.68,
    });
    const slamScale = lerp(0.54, 1.0, clamp01(slamPop)) + Math.sin(slamT * Math.PI) * 0.08;

    // Exact landing angles & vertical shift synced with `Voxel3DChartScene` (`rx: 54`, `rz: -24`):
    // With `paddingTop: centerOffsetY * 2` (+14 in 16:9, +34 in 9:16), `targetShiftY` lands at
    // exact `screenCenterY + 41px` (16:9) and `screenCenterY + 117px` (9:16).
    const tableRx = lerp(0, 54, foldT);
    const tableRz = lerp(0, -24, foldT);
    const targetShiftY = isPortrait ? 83 : 27;
    const shiftY = lerp(isPortrait ? 12 : 8, targetShiftY, foldT);

    const count = hammer.brickCount ?? 3;
    const cubeSize = count >= 4 ? (isPortrait ? 112 : 140) : isPortrait ? 146 : 172;
    const cubeGap = count >= 4 ? (isPortrait ? 44 : 82) : isPortrait ? 72 : 112;
    // Cubes slam in as glowing 64px blocks, then lock down to exact 16px foundation pads by t = 0.74
    const cubeH = Math.round(lerp(64, 16, foldT));
    const gridAlpha = easeOutCubic(clamp01((t - 0.40) / 0.30));
    const spreadScale = lerp(0.62, 1, easeOutCubic(clamp01((t - 0.24) / 0.42)));
    const hoverLift = Math.sin(clamp01((t - 0.22) / 0.52) * Math.PI) * (isPortrait ? 42 : 34);

    const bricks = [
      {
        id: "b1",
        top: "#7BF7B8",
        front: "#36C97D",
        right: "#1B7A4A",
        left: "#2BB06C",
        edge: "#092417",
        glow: "rgba(78, 232, 155, 0.64)",
      },
      ...(count >= 4
        ? [
            {
              id: "b2-diamond",
              top: "#9BF7FF",
              front: "#4ED8E0",
              right: "#1D7F8C",
              left: "#38BFC9",
              edge: "#072024",
              glow: "rgba(107, 255, 236, 0.56)",
            },
          ]
        : []),
      {
        id: "b2",
        top: "#FFE57F",
        front: "#F0B938",
        right: "#9E6A0F",
        left: "#DCA126",
        edge: "#2A1B04",
        glow: "rgba(255, 213, 79, 0.56)",
      },
      {
        id: "b3",
        top: "#FF8A88",
        front: "#E64A47",
        right: "#8F2220",
        left: "#CF3D3B",
        edge: "#290808",
        glow: "rgba(239, 83, 80, 0.54)",
      },
    ];

    const boardPadX = isPortrait ? 64 : 110;
    const boardPadY = isPortrait ? 92 : 68;
    const boardW = bricks.length * cubeSize + (bricks.length - 1) * cubeGap + boardPadX * 2;
    const boardD = cubeSize + boardPadY * 2;

    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          paddingTop: centerOffsetY > 0 ? centerOffsetY * 2 : 0,
          paddingBottom: centerOffsetY < 0 ? -centerOffsetY * 2 : 0,
          perspective: isPortrait ? 1750 : 1950,
          perspectiveOrigin: "50% 42%",
          pointerEvents: "none",
          opacity: alpha,
        }}
      >
        <div
          style={{
            position: "relative",
            width: boardW,
            height: boardD,
            transformStyle: "preserve-3d",
            transform: `translateY(${shiftY.toFixed(1)}px) scale(${lerp(slamScale, 1, foldT).toFixed(4)}) rotateX(${tableRx.toFixed(2)}deg) rotateZ(${tableRz.toFixed(2)}deg)`,
          }}
        >
          {/* Emerging 3D Blueprint Diorama Floor Table */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              opacity: gridAlpha,
              transform: `scale(${(0.72 + gridAlpha * 0.28).toFixed(3)})`,
              backgroundColor: isLightTheme ? "rgba(236,228,208,0.92)" : "rgba(19,31,34,0.92)",
              backgroundImage: `
                linear-gradient(to right, ${isLightTheme ? "rgba(92,72,46,0.16)" : "rgba(107,255,236,0.14)"} 2px, transparent 2px),
                linear-gradient(to bottom, ${isLightTheme ? "rgba(92,72,46,0.16)" : "rgba(107,255,236,0.14)"} 2px, transparent 2px)
              `,
              backgroundSize: "48px 48px",
              border: `4px solid ${isLightTheme ? "#BFA982" : "#294145"}`,
              boxShadow: "0 24px 60px rgba(0,0,0,0.48)",
            }}
          />

          {/* 3-4 Physical Voxel Cubes slamming & spreading into exact foundation slots */}
          {bricks.map((b, idx) => {
            const targetCx = boardPadX + idx * (cubeSize + cubeGap) + cubeSize / 2;
            const centerX = boardW / 2;
            const midOffset = idx - (bricks.length - 1) / 2;
            const cx = lerp(centerX + midOffset * (cubeSize * 0.82), targetCx, spreadScale);
            const cy = boardPadY + cubeSize / 2;

            return (
              <div
                key={b.id}
                style={{
                  position: "absolute",
                  left: cx - cubeSize / 2,
                  top: cy - cubeSize / 2,
                  transformStyle: "preserve-3d",
                  transform: `translateZ(${hoverLift.toFixed(1)}px)`,
                }}
              >
                <MorphVoxelCube
                  size={cubeSize}
                  height={cubeH}
                  top={b.top}
                  front={b.front}
                  right={b.right}
                  left={b.left}
                  edge={b.edge}
                  glow={b.glow}
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Standard hammers run strictly inside `t ∈ [0.22, 0.78]` inside the isolated Morph Chamber!
  if (t < 0.22 || t > 0.78) return null;

  const ht = clamp01((t - 0.22) / 0.56);
  const enterAlpha = easeOutCubic(clamp01(ht / 0.18));
  const exitAlpha = 1 - easeInOutQuad(clamp01((ht - 0.80) / 0.20));
  const alpha = enterAlpha * exitAlpha;
  if (alpha <= 0.005) return null;

  const morphEase = easeInOutQuint(clamp01((ht - 0.10) / 0.74));
  const entrySpring = evaluateSpring({
    frame: Math.max(0, (t - 0.22) * bridgeFrames),
    fps,
    damping: 13,
    stiffness: 270,
    mass: 0.65,
  });
  const exitBlast = easeInCubic(clamp01((ht - 0.80) / 0.20));
  const chamberScale = lerp(0.62, 1.0, clamp01(entrySpring)) * lerp(1.0, 1.24, exitBlast);
  const popZ = Math.sin(ht * Math.PI) * 90;

  // 1) SKILL RACK -> TERMINAL PIPELINE
  if (hammer.kind === "skill-rack") {
    const slots: Array<{ label: string; icon: CustomIconName; rarity: RarityTier }> = [
      { label: "读规范", icon: hammer.icons?.[0] ?? "map_scroll", rarity: "epic" },
      { label: "扫代码", icon: hammer.icons?.[1] ?? "alchemy_tome_enchanted", rarity: "legendary" },
      { label: "接工具", icon: hammer.icons?.[2] ?? "dev_puzzle_plugin", rarity: "epic" },
      { label: "跑测试", icon: hammer.icons?.[3] ?? "badge_trophy_gold", rarity: "legendary" },
    ];
    const slot4Pop = evaluateSpring({
      frame: Math.max(0, (ht - 0.28) * bridgeFrames * 0.62),
      fps,
      damping: 12,
      stiffness: 250,
      mass: 0.68,
    });
    const rackY = lerp(isPortrait ? -30 : -18, isPortrait ? -135 : -72, morphEase);
    const drawerH = lerp(0, isPortrait ? 360 : 250, easeOutCubic(clamp01((ht - 0.36) / 0.44)));

    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          perspective: 1800,
          pointerEvents: "none",
          opacity: alpha,
        }}
      >
        <div
          style={{
            transform: `translate3d(0, ${rackY.toFixed(1)}px, ${popZ.toFixed(1)}px) rotateX(${(Math.sin(ht * Math.PI) * 9).toFixed(2)}deg) scale(${chamberScale.toFixed(3)})`,
            transformStyle: "preserve-3d",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 18,
          }}
        >
          {/* Floating hammer badge */}
          <div
            style={{
              padding: "6px 18px",
              background: "#121D1F",
              border: `2.5px solid ${accent}`,
              color: accent,
              fontFamily: "var(--mc-font-mono)",
              fontSize: 16,
              fontWeight: 900,
              letterSpacing: "0.08em",
              boxShadow: `0 0 24px ${accent}55`,
            }}
          >
            ⚡ {hammer.label ?? "SKILL RACK ➔ TTY"}
          </div>

          {/* 3 -> 4 ItemSlot Cartridge Rail */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: isPortrait ? 20 : 26,
              padding: isPortrait ? "20px 26px" : "18px 28px",
              background: isLightTheme ? "rgba(253, 248, 236, 0.98)" : "rgba(11, 20, 23, 0.98)",
              border: `3.5px solid ${accent}`,
              boxShadow: `0 14px 0 rgba(0,0,0,0.42), 0 0 42px ${accent}55`,
              position: "relative",
            }}
          >
            {ht >= 0.28 && ht <= 0.85 && (
              <ParticleBurst
                triggerKey="skill-rack-4th"
                count={14}
                spread={88}
                colorPalette={["#FFD54F", "#4EE89B", "#6BFFEC"]}
                frame={Math.round((ht - 0.28) * 24)}
                fps={fps}
                style={{ left: "82%", top: "50%" }}
              />
            )}
            {slots.map((s, idx) => {
              const isFourth = idx === 3;
              const sScale = isFourth ? clamp01(slot4Pop) : 1;
              return (
                <div
                  key={s.label}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    transform: `scale(${(isFourth ? 0.35 + sScale * 0.65 : 1).toFixed(3)})`,
                    opacity: isFourth ? Math.min(1, sScale * 1.4) : 1,
                  }}
                >
                  <ItemSlot
                    size={isPortrait ? 86 : 82}
                    selected
                    showTooltipOnHover={false}
                    item={{ id: s.label, name: s.label, icon: s.icon, rarity: s.rarity }}
                  />
                  <span
                    style={{
                      fontSize: 17,
                      fontWeight: 900,
                      color: isLightTheme ? "#2B2114" : "#EBF5F2",
                    }}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Unfolding CRT Terminal Blueprint Drawer */}
          {drawerH > 4 && (
            <div
              style={{
                width: isPortrait ? 680 : 780,
                height: drawerH,
                background: "rgba(7, 13, 15, 0.95)",
                border: "3px solid rgba(78, 232, 155, 0.62)",
                boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
                padding: "18px 24px",
                boxSizing: "border-box",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <div
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 22,
                  fontWeight: 900,
                  color: "#4EE89B",
                }}
              >
                &gt; claude /review --slots=4
              </div>
              <div style={{ height: 14, width: "68%", background: "rgba(78,232,155,0.22)" }} />
              <div style={{ height: 14, width: "52%", background: "rgba(107,255,236,0.18)" }} />
              <div style={{ height: 14, width: "80%", background: "rgba(255,213,79,0.16)" }} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2) EMERALD PATCH -> CODE EDITOR FOCUS
  if (hammer.kind === "emerald-patch") {
    const bankRy = Math.sin(ht * Math.PI) * -12;
    const scaleX = lerp(0.94, 1.06, morphEase) * chamberScale;
    const frameExpand = easeOutCubic(clamp01((ht - 0.30) / 0.48));
    const gutterH = lerp(0, isPortrait ? 165 : 130, frameExpand);

    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          perspective: 1800,
          pointerEvents: "none",
          opacity: alpha,
        }}
      >
        <div
          style={{
            transform: `translate3d(0, ${lerp(28, -8, morphEase).toFixed(1)}px, ${popZ.toFixed(1)}px) rotateY(${bankRy.toFixed(2)}deg) scale(${scaleX.toFixed(3)})`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: isPortrait ? 780 : 960,
          }}
        >
          {/* Upper expanding IDE context */}
          {gutterH > 4 && (
            <div
              style={{
                width: "100%",
                height: gutterH,
                background: "rgba(9, 16, 18, 0.94)",
                borderTop: "3px solid rgba(78,232,155,0.55)",
                borderLeft: "3px solid rgba(78,232,155,0.55)",
                borderRight: "3px solid rgba(78,232,155,0.55)",
                padding: "16px 24px",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                overflow: "hidden",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontFamily: "var(--mc-font-mono)", fontSize: 18, fontWeight: 900, color: "#6BFFEC" }}>
                  {hammer.fileLabel ?? "token.ts"}
                </span>
                <span
                  style={{
                    padding: "4px 12px",
                    background: "#4EE89B",
                    color: "#052214",
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 15,
                    fontWeight: 900,
                  }}
                >
                  ⚡ AUTOPILOT
                </span>
              </div>
              <div style={{ height: 12, width: "62%", background: "rgba(255,255,255,0.12)" }} />
            </div>
          )}

          {/* HERO VISUAL HAMMER: Glowing Emerald Patch Line */}
          <div
            style={{
              width: "100%",
              padding: isPortrait ? "24px 26px" : "22px 28px",
              background: "linear-gradient(90deg, rgba(16, 62, 42, 0.98) 0%, rgba(12, 34, 28, 0.98) 100%)",
              border: "4px solid #4EE89B",
              boxShadow: "0 14px 0 #071A12, 0 0 46px rgba(78,232,155,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              boxSizing: "border-box",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
              <PixelIcon name="site_shield_verified" size={38} />
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: isPortrait ? 27 : 26,
                  fontWeight: 900,
                  color: "#7BF7B8",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {hammer.codeText ?? "+ jwt.verify(raw, SECRET)"}
              </span>
            </div>
            <span
              style={{
                padding: "6px 14px",
                background: "#4EE89B",
                color: "#062115",
                fontFamily: "var(--mc-font-mono)",
                fontSize: 18,
                fontWeight: 900,
                border: "2px solid #081A12",
                flexShrink: 0,
              }}
            >
              LOCKED
            </span>
          </div>

          {/* Lower expanding IDE context */}
          {gutterH > 4 && (
            <div
              style={{
                width: "100%",
                height: Math.round(gutterH * 0.85),
                background: "rgba(9, 16, 18, 0.94)",
                borderBottom: "3px solid rgba(78,232,155,0.55)",
                borderLeft: "3px solid rgba(78,232,155,0.55)",
                borderRight: "3px solid rgba(78,232,155,0.55)",
                padding: "16px 24px",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                gap: 12,
                overflow: "hidden",
              }}
            >
              <div style={{ height: 12, width: "44%", background: "rgba(255,255,255,0.12)" }} />
              <div style={{ height: 12, width: "74%", background: "rgba(78,232,155,0.18)" }} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // 3) ENERGY BAR -> 90° ROTATING CIRCUIT BUS SPINE
  if (hammer.kind === "energy-bar") {
    const spinDeg = isPortrait ? lerp(0, 90, morphEase) : lerp(-14, 0, morphEase);
    const barW = lerp(isPortrait ? 580 : 640, isPortrait ? 680 : 940, morphEase);
    const pulseX = ((ht * 210) % 100).toFixed(1);
    const hubPop = easeOutCubic(clamp01((ht - 0.34) / 0.36));

    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          perspective: 1800,
          pointerEvents: "none",
          opacity: alpha,
        }}
      >
        <div
          style={{
            position: "relative",
            transform: `translate3d(0, ${lerp(isPortrait ? 140 : 80, 0, morphEase).toFixed(1)}px, ${popZ.toFixed(1)}px) scale(${chamberScale.toFixed(3)})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transformStyle: "preserve-3d",
          }}
        >
          {/* Rotating emerald energy spine */}
          <div
            style={{
              width: barW,
              height: 46,
              transform: `rotateZ(${spinDeg.toFixed(2)}deg)`,
              background: "linear-gradient(90deg, #175C3B 0%, #4EE89B 50%, #175C3B 100%)",
              border: "4px solid #081C13",
              boxShadow: "0 0 42px rgba(78,232,155,0.7), inset 0 4px 0 rgba(255,255,255,0.45)",
              position: "relative",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-around",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: `${pulseX}%`,
                width: 96,
                background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.78), transparent)",
              }}
            />
            {[0, 1, 2].map((dot) => (
              <div
                key={dot}
                style={{
                  width: 18,
                  height: 18,
                  background: "#FFD54F",
                  border: "2.5px solid #1C1304",
                  boxShadow: "0 0 12px #FFD54F",
                }}
              />
            ))}
          </div>

          {/* Emerging Hub / Funnel Ring */}
          {hubPop > 0.02 && (
            <div
              style={{
                position: "absolute",
                top: isPortrait ? -380 : -118,
                padding: "14px 28px",
                background: "#0B1618",
                border: `3.5px solid ${hammer.label && !hammer.label.includes("CIRCUIT") ? accent : "#A978F8"}`,
                boxShadow: `0 10px 0 #05090B, 0 0 36px ${hammer.label && !hammer.label.includes("CIRCUIT") ? `${accent}99` : "rgba(169,120,248,0.6)"}`,
                display: "flex",
                alignItems: "center",
                gap: 12,
                transform: `scale(${(0.5 + hubPop * 0.5).toFixed(3)})`,
                opacity: hubPop,
              }}
            >
              <PixelIcon
                name={hammer.icons?.[0] ?? "dev_ai_spark_core"}
                size={38}
              />
              <span style={{ fontSize: 24, fontWeight: 900, color: "#FFFFFF" }}>
                {hammer.label && !hammer.label.includes("CIRCUIT")
                  ? hammer.label
                  : "Claude 主脑"}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5) GEAR CORE -> SPINNING MECHANICAL VOXEL GEAR + ENERGY HALO (Flywheel / Anatomy handoffs)
  if (hammer.kind === "gear-core") {
    const outerSpin = lerp(-24, 216, morphEase);
    const innerSpin = lerp(32, -310, morphEase);
    const haloScale = lerp(0.74, 1.18, easeOutCubic(clamp01(ht / 0.72)));
    const gearPx = isPortrait ? 310 : 340;
    const gearTeeth = (teeth: number, outerR: number, innerR: number) => {
      const pts: string[] = [];
      const step = (Math.PI * 2) / teeth;
      for (let i = 0; i < teeth; i++) {
        const a0 = i * step;
        const p = (r: number, a: number) =>
          `${(150 + Math.cos(a) * r).toFixed(1)},${(150 + Math.sin(a) * r).toFixed(1)}`;
        pts.push(
          `${i === 0 ? "M" : "L"}${p(innerR, a0)}`,
          `L${p(innerR, a0 + step * 0.16)}`,
          `L${p(outerR, a0 + step * 0.24)}`,
          `L${p(outerR, a0 + step * 0.62)}`,
          `L${p(innerR, a0 + step * 0.70)}`
        );
      }
      return `${pts.join(" ")} Z`;
    };
    const outerPath = gearTeeth(12, 142, 114);
    const innerPath = gearTeeth(8, 92, 74);

    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          perspective: 1800,
          pointerEvents: "none",
          opacity: alpha,
        }}
      >
        <div
          style={{
            position: "relative",
            transform: `translateZ(${popZ.toFixed(1)}px) scale(${chamberScale.toFixed(3)})`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 18,
          }}
        >
          {/* Top Telemetry Pill */}
          <div
            style={{
              padding: "7px 20px",
              background: "#0B1618",
              border: `3px solid ${accent}`,
              color: accent,
              fontFamily: "var(--mc-font-mono)",
              fontSize: isPortrait ? 18 : 17,
              fontWeight: 900,
              letterSpacing: "0.09em",
              boxShadow: `0 6px 0 #050A0C, 0 0 28px ${accent}66`,
            }}
          >
            ⚙ {hammer.label ?? "GEAR CORE ➔ ENGINE"}
          </div>

          {/* Spinning Mechanical Gear Assembly + Energy Halo */}
          <div
            style={{
              position: "relative",
              width: gearPx,
              height: gearPx,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {/* Expanding Energy Halo Ring */}
            <div
              style={{
                position: "absolute",
                inset: -24,
                borderRadius: "50%",
                border: `4px dashed ${accent}`,
                boxShadow: `0 0 44px ${accent}88, inset 0 0 36px ${accent}44`,
                transform: `scale(${haloScale.toFixed(3)}) rotate(${(outerSpin * 0.35).toFixed(1)}deg)`,
                opacity: 0.72 + Math.sin(ht * Math.PI) * 0.28,
              }}
            />

            {ht >= 0.30 && ht <= 0.88 && (
              <ParticleBurst
                triggerKey="gear-core-ignite"
                count={18}
                spread={138}
                colorPalette={[accent, "#FFD54F", "#6BFFEC", "#FFFFFF"]}
                frame={Math.round((ht - 0.30) * 26)}
                fps={fps}
              />
            )}

            <svg
              width={gearPx}
              height={gearPx}
              viewBox="0 0 300 300"
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                overflow: "visible",
                filter: `drop-shadow(0 12px 24px rgba(0,0,0,0.55)) drop-shadow(0 0 18px ${accent}66)`,
              }}
            >
              {/* 4 Charging Quadrant Energy Arcs */}
              {[0, 1, 2, 3].map((q) => {
                const startA = (-130 + q * 90) * (Math.PI / 180);
                const endA = (-58 + q * 90) * (Math.PI / 180);
                const r = 156;
                return (
                  <path
                    key={q}
                    d={`M ${(150 + r * Math.cos(startA)).toFixed(1)} ${(150 + r * Math.sin(startA)).toFixed(1)} A ${r} ${r} 0 0 1 ${(150 + r * Math.cos(endA)).toFixed(1)} ${(150 + r * Math.sin(endA)).toFixed(1)}`}
                    fill="none"
                    stroke={q % 2 === 0 ? accent : "#FFD54F"}
                    strokeWidth={7}
                    strokeLinecap="square"
                  />
                );
              })}

              {/* Outer 12-tooth Stepped Voxel Gear */}
              <g transform={`rotate(${outerSpin.toFixed(1)} 150 150)`}>
                <path
                  d={outerPath}
                  fill={isLightTheme ? "#3D2E1E" : "#15262A"}
                  stroke="#060C0E"
                  strokeWidth={5}
                />
                <circle
                  cx={150}
                  cy={150}
                  r={104}
                  fill="none"
                  stroke={accent}
                  strokeWidth={4}
                  strokeDasharray="16 8"
                />
              </g>

              {/* Inner Counter-Rotating Ratchet Gear */}
              <g transform={`rotate(${innerSpin.toFixed(1)} 150 150)`}>
                <path
                  d={innerPath}
                  fill={isLightTheme ? "#2B2014" : "#0D1A1D"}
                  stroke="#FFD54F"
                  strokeWidth={3.5}
                />
              </g>
            </svg>

            {/* Stationary Glowing Core Emblem */}
            <div
              style={{
                position: "relative",
                width: isPortrait ? 124 : 136,
                height: isPortrait ? 124 : 136,
                background: "linear-gradient(145deg, #162B2F 0%, #091316 100%)",
                border: `4px solid ${accent}`,
                boxShadow: `0 0 34px ${accent}88, inset 0 0 18px ${accent}33`,
                clipPath:
                  "polygon(16px 0, calc(100% - 16px) 0, 100% 16px, 100% calc(100% - 16px), calc(100% - 16px) 100%, 16px 100%, 0 calc(100% - 16px), 0 16px)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
              }}
            >
              <PixelIcon name={hammer.icons?.[0] ?? "dev_ai_spark_core"} size={isPortrait ? 58 : 64} />
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 13,
                  fontWeight: 900,
                  color: "#FFD54F",
                  letterSpacing: "0.08em",
                }}
              >
                CORE SYNC
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 6) DOSSIER SEAL -> SLAMMING GILDED/EMERALD SEAL + REDSTONE CLUE THREADS
  if (hammer.kind === "dossier-seal") {
    const threadT = easeOutCubic(clamp01(ht / 0.36));
    const slamAge = Math.max(0, ht - 0.24);
    const slamDone = ht >= 0.24;
    const slamProgress = clamp01(slamAge / 0.14);
    const recoilSpring = evaluateSpring({
      frame: Math.max(0, (slamAge - 0.12) * bridgeFrames * 0.72),
      fps,
      damping: 11,
      stiffness: 290,
      mass: 0.65,
    });
    const sealScale = !slamDone
      ? 2.2
      : slamProgress < 1
        ? lerp(2.15, 0.92, slamProgress * slamProgress)
        : lerp(0.92, 1.0, clamp01(recoilSpring));
    const sealRot = !slamDone
      ? -18
      : slamProgress < 1
        ? lerp(-18, -5.5, slamProgress * slamProgress)
        : -5.5;
    const sealOpacity = slamDone ? Math.min(1, slamProgress * 2.4) : 0;
    const sealW = isPortrait ? 640 : 760;
    const sealH = isPortrait ? 380 : 340;
    const pins = [
      { x: 64, y: 54 },
      { x: sealW - 64, y: 58 },
      { x: 76, y: sealH - 54 },
      { x: sealW - 76, y: sealH - 58 },
    ];

    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          perspective: 1800,
          pointerEvents: "none",
          opacity: alpha,
        }}
      >
        <div
          style={{
            position: "relative",
            width: sealW,
            height: sealH,
            transform: `translateZ(${popZ.toFixed(1)}px) scale(${chamberScale.toFixed(3)})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* Redstone Clue Thread Web snapping taut from 4 corner pushpins */}
          <svg
            width={sealW}
            height={sealH}
            viewBox={`0 0 ${sealW} ${sealH}`}
            aria-hidden="true"
            style={{ position: "absolute", inset: 0, overflow: "visible" }}
          >
            {pins.map((pin, idx) => {
              const cx = sealW / 2;
              const cy = sealH / 2;
              const x2 = lerp(pin.x, cx, threadT);
              const y2 = lerp(pin.y, cy, threadT);
              return (
                <g key={idx}>
                  <line
                    x1={pin.x}
                    y1={pin.y}
                    x2={x2}
                    y2={y2}
                    stroke="#EF5350"
                    strokeWidth={4.5}
                    strokeDasharray="12 6"
                    opacity={0.92}
                  />
                  <line
                    x1={pin.x}
                    y1={pin.y}
                    x2={x2}
                    y2={y2}
                    stroke="#FF9B99"
                    strokeWidth={1.8}
                    opacity={0.85}
                  />
                  <rect
                    x={pin.x - 9}
                    y={pin.y - 9}
                    width={18}
                    height={18}
                    fill={idx % 2 === 0 ? "#FFD54F" : "#EF5350"}
                    stroke="#0A1011"
                    strokeWidth={3}
                  />
                </g>
              );
            })}
          </svg>

          {ht >= 0.34 && ht <= 0.90 && (
            <ParticleBurst
              triggerKey="dossier-seal-slam"
              count={22}
              spread={164}
              colorPalette={[accent, "#FFD54F", "#EF5350", "#4EE89B"]}
              frame={Math.round((ht - 0.34) * 26)}
              fps={fps}
            />
          )}

          {/* Physical Slamming Gilded/Emerald Dossier Seal */}
          <div
            style={{
              position: "relative",
              opacity: sealOpacity,
              transform: `rotate(${sealRot.toFixed(1)}deg) scale(${sealScale.toFixed(3)})`,
              padding: isPortrait ? "24px 36px" : "24px 44px",
              background: isLightTheme
                ? "linear-gradient(145deg, rgba(255,252,242,0.98) 0%, rgba(244,234,211,0.98) 100%)"
                : "linear-gradient(145deg, rgba(16,28,31,0.98) 0%, rgba(9,16,18,0.98) 100%)",
              border: `6px solid ${accent}`,
              boxShadow: `0 0 0 4px #0A1011, 0 16px 0 rgba(5,9,11,0.72), 0 0 48px ${accent}88, inset 0 0 24px ${accent}33`,
              clipPath:
                "polygon(14px 0, calc(100% - 14px) 0, 100% 14px, 100% calc(100% - 14px), calc(100% - 14px) 100%, 14px 100%, 0 calc(100% - 14px), 0 14px)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                paddingBottom: 6,
                borderBottom: `2.5px dashed ${accent}`,
                width: "100%",
                justifyContent: "center",
                fontFamily: "var(--mc-font-mono)",
                fontSize: isPortrait ? 17 : 16,
                fontWeight: 900,
                letterSpacing: "0.14em",
                color: "#FFD54F",
              }}
            >
              <PixelIcon name={hammer.icons?.[0] ?? "site_shield_verified"} size={28} />
              <span>{hammer.codeText ?? "OFFICIAL DOSSIER SEAL"}</span>
            </div>
            <div
              style={{
                fontSize: isPortrait ? 38 : 42,
                fontWeight: 900,
                letterSpacing: "0.06em",
                color: isLightTheme ? "#1F160C" : "#FFFFFF",
                textShadow: isLightTheme ? "none" : `0 0 18px ${accent}88, 3px 3px 0 #070C0E`,
                whiteSpace: "nowrap",
              }}
            >
              {hammer.label ?? "VERDICT LOCKED"}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 7) CROWN EMBLEM (Universal Gilded Voxel Crest Spin)
  const spinY = lerp(0, 360, morphEase);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        perspective: 1800,
        pointerEvents: "none",
        opacity: alpha,
      }}
    >
      <div
        style={{
          transform: `translateZ(${popZ.toFixed(1)}px) rotateY(${spinY.toFixed(1)}deg) scale(${(chamberScale * (0.82 + Math.sin(ht * Math.PI) * 0.28)).toFixed(3)})`,
          padding: 26,
          background: "linear-gradient(145deg, #272011 0%, #0E1517 100%)",
          border: `4px solid ${accent}`,
          boxShadow: `0 12px 0 #070B0C, 0 0 48px ${accent}66`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
        }}
      >
        <PixelIcon name={hammer.icons?.[0] ?? "badge_crown_royal"} size={72} />
        {hammer.label && (
          <span
            style={{
              fontFamily: "var(--mc-font-mono)",
              fontSize: 16,
              fontWeight: 900,
              color: accent,
              letterSpacing: "0.08em",
            }}
          >
            {hammer.label}
          </span>
        )}
      </div>
    </div>
  );
};

/**
 * Shared Visual-Hammer Morphing Director (`cameraMode: "morph-hammer"`).
 *
 * Enforces strict 3-phase temporal & compositing separation (ZERO 3D Z-clipping):
 * - Phase 1 (`t ∈ [0.00, 0.36]`): Outgoing scene AE whip-dive into hammer (`scale 1.0 → 2.35`, `tz 0 → +480px`, `rz 0 → -5.5°`, radial blur `0 → 5px`, `opacity → 0` by `t = 0.36`).
 * - Phase 2 (`t ∈ [0.22, 0.78]` / `[0.22, 0.84]` for `voxel-bricks`): Isolated 2D-composited AE Morph Chamber (`isolation: "isolate"`, `zIndex: 40`) with kinetic speed-lines & shockwave flash peaking at `t ∈ [0.45, 0.55]` while both scenes are at `opacity: 0`.
 * - Phase 3 (`t ∈ [0.64, 1.00]` / `[0.74, 0.96]` for `voxel-bricks`): Incoming scene AE whip-pullback slam (`scale 1.42 → 0.985 → 1.0`, `rx 12° → 0°`, `rz +4.5° → 0°`, micro-shake at `t = 0.86`).
 */
export const MorphHammerStage: React.FC<MorphHammerStageProps> = ({
  scenes,
  bridgeFrames = 26,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const f = stage.frame;
  const isLight = stage.isLightTheme;

  const schedule = useMemo(() => {
    let cursor = 0;
    return scenes.map((sc, idx) => {
      const start = cursor;
      const dur = Math.max(1, sc.durationFrames);
      const end = start + dur;
      cursor = end;
      return { scene: sc, index: idx, start, end, dur };
    });
  }, [scenes]);

  if (schedule.length === 0) return null;

  const totalFrames = schedule[schedule.length - 1].end;
  const clampedFrame = Math.max(0, Math.min(totalFrames - 1, f));

  // Locate primary active scene
  let activeIdx = schedule.length - 1;
  for (let i = 0; i < schedule.length; i++) {
    if (clampedFrame < schedule[i].end) {
      activeIdx = i;
      break;
    }
  }

  // Visual-Hammer Morph Bridge window (`bridgeFrames = 26`: 11f pre-boundary + 15f post-boundary)
  const preBridge = Math.floor(bridgeFrames * 0.43);
  const postBridge = bridgeFrames - preBridge;

  let activeBridge: {
    fromIdx: number;
    toIdx: number;
    t: number;
    hammer: MorphHammerSpec;
  } | null = null;

  for (let i = 0; i < schedule.length - 1; i++) {
    const boundary = schedule[i].end;
    const bStart = boundary - preBridge;
    const bEnd = boundary + postBridge;
    if (clampedFrame >= bStart && clampedFrame <= bEnd) {
      const t = clamp01((clampedFrame - bStart) / Math.max(1, bridgeFrames));
      const fromItem = schedule[i].scene;
      const toItem = schedule[i + 1].scene;
      const hammer =
        fromItem.outHammer ??
        inferMorphHammer(fromItem.sceneType, toItem.sceneType, toItem.accentColor ?? "#4EE89B");
      activeBridge = { fromIdx: i, toIdx: i + 1, t, hammer };
      break;
    }
  }

  // True 16:9 inner stage in landscape (`1536 × 864`, plinth `1576 × 904`) & sharp portrait auto-fit in 9:16
  const contentWidth = stage.isPortrait ? 912 : 1536;
  const maxSafeHeight = stage.isPortrait ? 1310 : 864;
  const plinthPad = stage.isPortrait ? 26 : 20;
  const centerOffsetY = stage.isPortrait ? 34 : 14;

  const activeAccent = activeBridge
    ? activeBridge.hammer.accentColor ?? "#4EE89B"
    : schedule[activeIdx].scene.accentColor ?? "#4EE89B";

  // Ambient studio colors matching biome theme
  const bgStyle: React.CSSProperties = isLight
    ? {
        background: `
          radial-gradient(ellipse at 50% 38%, ${activeAccent}22 0%, transparent 58%),
          linear-gradient(180deg, #F6EFE0 0%, #EAE0C8 100%)
        `,
      }
    : {
        background: `
          radial-gradient(ellipse at 50% 38%, ${activeAccent}24 0%, transparent 56%),
          radial-gradient(ellipse at 18% 82%, rgba(169,120,248,0.12) 0%, transparent 48%),
          linear-gradient(180deg, #091214 0%, #0D181B 52%, #070E10 100%)
        `,
      };

  const renderSceneLayer = (idx: number, role: "solo" | "outgoing" | "incoming", bridgeT = 0) => {
    const entry = schedule[idx];
    const localF = Math.max(0, Math.min(entry.dur - 1, clampedFrame - entry.start));
    const sign = idx % 2 === 0 ? 1 : -1;
    const hasNext = idx < schedule.length - 1;
    const isFrameless = Boolean(entry.scene.frameless);

    // 3-Beat AE Camera Curve for active scene:
    // Beat 1 (0..14f): Slam arrival settle (for opening scene or post-bridge settle)
    // Beat 2 (14f..coilStart): Dynamic mid-scene kinetic drift + subtle zoom-in punch (+4.5..5.2%)
    // Beat 3 (last 10f before bridge): Pre-whip anticipation coil (-3.5% pullback + counter-wind)
    const coilStart = hasNext ? Math.max(18, entry.dur - preBridge - 10) : entry.dur + 10;
    const midSpan = Math.max(1, (hasNext ? coilStart : entry.dur - 1) - 14);
    const midT = easeInOutSine(clamp01((localF - 14) / midSpan));

    let soloTx = 0;
    let soloTy = 0;
    let soloTz = 0;
    let soloRx = 0;
    let soloRy = 0;
    let soloRz = 0;
    let soloZoom = 1;

    if (!isFrameless) {
      soloRx = lerp(4.6, 1.5, midT);
      soloRy = lerp(-5.8 * sign, 5.2 * sign, midT);
      soloRz = lerp(-0.9 * sign, 0.85 * sign, midT);
      soloZoom = stage.isPortrait ? lerp(0.972, 1.016, midT) : lerp(0.982, 1.032, midT);

      // Beat 1: Opening scene slam arrival settle (`0..14f`, outside bridge)
      if (role === "solo" && localF < 14 && !stage.staticMode) {
        const arriveT = clamp01(localF / 14);
        const settleScale =
          arriveT < 0.62
            ? lerp(1.14, 0.986, easeOutQuart(arriveT / 0.62))
            : lerp(0.986, soloZoom, easeInOutSine((arriveT - 0.62) / 0.38));
        soloZoom = settleScale;
        soloRx = lerp(9.5, soloRx, easeOutCubic(arriveT));
        soloRz = lerp(2.4 * sign, soloRz, easeOutCubic(arriveT));
      }

      // Beat 3: Pre-whip anticipation coil (`last 10f` right before whip-diving into Visual Hammer)
      if (hasNext && localF >= coilStart && !stage.staticMode) {
        const coilT = easeInOutSine(clamp01((localF - coilStart) / 10));
        soloZoom -= 0.035 * coilT;
        soloTz -= 28 * coilT;
        soloRz += 1.8 * coilT;
      }
    }

    // Beat 2b: Micro camera shake + subtle impact zoom-kick synced to `shakeFrames`
    if (!stage.staticMode && entry.scene.shakeFrames && role === "solo") {
      for (const sf of entry.scene.shakeFrames) {
        const dt = localF - sf;
        if (dt >= 0 && dt <= 10) {
          const decay = Math.exp(-dt * 0.38);
          soloTx += Math.sin(dt * 3.4) * 9 * decay;
          soloTy += Math.cos(dt * 4.1) * 6.5 * decay;
          soloRz += Math.sin(dt * 3.8) * 1.1 * decay;
          if (!isFrameless) {
            soloZoom += Math.sin(Math.min(Math.PI, dt * 0.72)) * 0.016 * decay;
          }
        }
      }
    }

    let opacity = 1;
    let tx = soloTx;
    let ty = soloTy;
    let tz = soloTz;
    let rx = soloRx;
    let ry = soloRy;
    let rz = soloRz;
    let scale = soloZoom;
    let blurPx = 0;

    if (role === "outgoing") {
      // Phase 1 (`t ∈ [0.00, 0.36]`): Explosive AE 3D camera push-through / whip-dive INTO hammer
      if (bridgeT >= 0.36) return null;
      const outT = clamp01(bridgeT / 0.36);
      const whipOut = easeInCubic(outT);
      opacity = 1 - easeInOutQuad(clamp01((outT - 0.12) / 0.88));
      scale = lerp(soloZoom, 2.35, whipOut);
      tz = lerp(soloTz, 480, whipOut);
      rz = lerp(soloRz, -5.5, whipOut);
      rx = lerp(soloRx, soloRx - 4, whipOut);
      blurPx = lerp(0, 5, whipOut);
    } else if (role === "incoming") {
      const isVoxelHandoff = activeBridge?.hammer.kind === "voxel-bricks";
      if (isVoxelHandoff) {
        // `Voxel3DChartScene` fades in cleanly over `t ∈ [0.74, 0.96]` at the EXACT SAME 3D pose!
        if (bridgeT < 0.74) return null;
        const inT = clamp01((bridgeT - 0.74) / 0.22);
        opacity = easeOutCubic(inT);
        tx = 0;
        ty = 0;
        tz = 0;
        rx = 0;
        ry = 0;
        rz = 0;
        scale = 1;
      } else {
        // Phase 3 (`t ∈ [0.64, 1.00]`): Explosive AE Whip-Pullback Slam with damped spring settle + micro-shake at `t = 0.86`
        if (bridgeT < 0.64) return null;
        const inT = clamp01((bridgeT - 0.64) / 0.36);
        opacity = easeOutCubic(clamp01(inT / 0.42));
        // Damped spring settle: `1.42 -> 0.985 (at t=0.86 / inT=0.61) -> soloZoom`
        scale =
          inT < 0.61
            ? lerp(1.42, 0.985, easeOutQuart(inT / 0.61))
            : lerp(0.985, soloZoom, easeInOutSine((inT - 0.61) / 0.39));
        rx = lerp(12, soloRx, easeOutCubic(inT));
        rz = lerp(4.5, soloRz, easeOutCubic(inT));
        tz = lerp(120, soloTz, easeOutCubic(inT));
        blurPx = lerp(3.2, 0, easeOutCubic(clamp01(inT / 0.48)));

        // Crisp impact micro-shake firing at `t = 0.86`
        if (bridgeT >= 0.85 && !stage.staticMode) {
          const dt = Math.max(0, (bridgeT - 0.86) * bridgeFrames);
          if (dt <= 5) {
            const decay = Math.exp(-dt * 0.56);
            tx += Math.sin(dt * 4.4) * 8.5 * decay;
            ty += Math.cos(dt * 5.0) * 6 * decay;
          }
        }
      }
    }

    if (opacity <= 0.005) return null;

    return (
      <div
        key={`morph-scene-${entry.scene.id}-${role}`}
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          paddingTop: centerOffsetY > 0 ? centerOffsetY * 2 : 0,
          paddingBottom: centerOffsetY < 0 ? -centerOffsetY * 2 : 0,
          opacity,
          filter: blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
          transformStyle: "preserve-3d",
          transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
          zIndex: role === "incoming" ? 20 : 15,
        }}
      >
        <FittedMorphPlinth
          contentWidth={contentWidth}
          maxSafeHeight={maxSafeHeight}
          preferredHeight={entry.scene.preferredHeight}
          plinthPad={plinthPad}
          accentColor={entry.scene.accentColor ?? "#4EE89B"}
          isLightTheme={isLight}
          camRy={ry}
          frameless={isFrameless}
        >
          {entry.scene.render(localF, entry.dur)}
        </FittedMorphPlinth>
      </div>
    );
  };

  return (
    <div
      className={className}
      data-mc-director-mode="morph-hammer"
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        ...bgStyle,
        ...style,
      }}
    >
      {/* Continuous Ambient 3D Voxel Floor Grid */}
      <div
        style={{
          position: "absolute",
          left: "-30%",
          right: "-30%",
          bottom: "-38%",
          height: "80%",
          zIndex: 1,
          transform: `rotateX(68deg) translateY(${((clampedFrame * 1.4) % 64).toFixed(1)}px)`,
          transformOrigin: "50% 100%",
          backgroundImage: `
            linear-gradient(to right, ${isLight ? "rgba(110,88,54,0.12)" : "rgba(78,232,155,0.09)"} 2px, transparent 2px),
            linear-gradient(to bottom, ${isLight ? "rgba(110,88,54,0.12)" : "rgba(78,232,155,0.09)"} 2px, transparent 2px)
          `,
          backgroundSize: "64px 64px",
          maskImage: "linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.85) 55%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.85) 55%, transparent 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Isolated 3D Scene Stage (zIndex: 10, strictly separated from Morph Chamber!) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 10,
          isolation: "isolate",
          perspective: stage.isPortrait ? 1900 : 2100,
          perspectiveOrigin: "50% 48%",
        }}
      >
        {activeBridge ? (
          <>
            {renderSceneLayer(activeBridge.fromIdx, "outgoing", activeBridge.t)}
            {renderSceneLayer(activeBridge.toIdx, "incoming", activeBridge.t)}
          </>
        ) : (
          renderSceneLayer(activeIdx, "solo")
        )}
      </div>

      {/* Isolated 2D-Composited Full-Impact AE Morph Chamber (`isolation: "isolate"`, `zIndex: 40`) */}
      {activeBridge && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 40,
            isolation: "isolate",
            pointerEvents: "none",
          }}
        >
          <MorphChamberBackdrop
            t={activeBridge.t}
            kind={activeBridge.hammer.kind}
            accentColor={activeAccent}
            isLightTheme={isLight}
          />
          <HeroMorphOverlay
            hammer={activeBridge.hammer}
            t={activeBridge.t}
            fps={stage.fps}
            bridgeFrames={bridgeFrames}
            centerOffsetY={centerOffsetY}
            isPortrait={stage.isPortrait}
            isLightTheme={isLight}
          />
        </div>
      )}

      {/* Subtle Bottom Progress Pip Rail (safely inside frame above caption zone) */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: stage.isPortrait ? 196 : 22,
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: 10,
          zIndex: 50,
          pointerEvents: "none",
        }}
      >
        {schedule.map((item, i) => {
          const isCurrent = activeBridge ? i === activeBridge.toIdx : i === activeIdx;
          const isPast = i < (activeBridge ? activeBridge.toIdx : activeIdx);
          return (
            <div
              key={item.scene.id}
              style={{
                width: isCurrent ? 34 : 12,
                height: 8,
                background: isCurrent
                  ? activeAccent
                  : isPast
                    ? isLight
                      ? "#8E7550"
                      : "rgba(154,181,179,0.55)"
                    : isLight
                      ? "rgba(110,88,54,0.22)"
                      : "rgba(154,181,179,0.2)",
                border: `1.5px solid ${isLight ? "#3E2F20" : "#070D0F"}`,
                boxShadow: isCurrent ? `0 0 12px ${activeAccent}88` : "none",
              }}
            />
          );
        })}
      </div>
    </div>
  );
};
