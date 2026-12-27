import React from "react";
import { PixelIcon, easeInOutQuad, easeOutCubic, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { useVideoStage } from "../stage/VideoStage";

export type AnatomyLayerTone = "emerald" | "diamond" | "gold" | "amethyst" | "redstone";

export interface AnatomyLayer {
  id: string;
  label: string;
  spec: string;
  metric?: string;
  icon?: CustomIconName;
  tone?: AnatomyLayerTone;
  highlight?: boolean;
}

export interface AnatomyCutawaySceneProps extends MotionTimelineProps, McBaseProps {
  title: string;
  subtitle?: string;
  badge?: string;
  layers: AnatomyLayer[];
  coreThesis?: string;
  explodeStartFrame?: number;
}

interface LayerPalette {
  top: string;
  topInner: string;
  front: string;
  frontDark: string;
  right: string;
  left: string;
  edge: string;
  glow: string;
  beam: string;
  badgeBg: string;
  badgeText: string;
  lightText: string;
  darkText: string;
  lightCardTint: string;
  darkCardTint: string;
}

const LAYER_PALETTES: Record<AnatomyLayerTone, LayerPalette> = {
  diamond: {
    top: "#8AF3FF",
    topInner: "#CCF9FF",
    front: "#3DC8D4",
    frontDark: "#2495A3",
    right: "#196F7A",
    left: "#2FAFB9",
    edge: "#061D21",
    glow: "rgba(107, 255, 236, 0.56)",
    beam: "#6BFFEC",
    badgeBg: "#6BFFEC",
    badgeText: "#052024",
    lightText: "#0C6973",
    darkText: "#7CF9EC",
    lightCardTint: "rgba(107, 255, 236, 0.14)",
    darkCardTint: "rgba(107, 255, 236, 0.12)",
  },
  emerald: {
    top: "#7BF7B8",
    topInner: "#BDFCD9",
    front: "#36C97D",
    frontDark: "#22965A",
    right: "#197546",
    left: "#2BAE6B",
    edge: "#082114",
    glow: "rgba(78, 232, 155, 0.56)",
    beam: "#4EE89B",
    badgeBg: "#4EE89B",
    badgeText: "#052214",
    lightText: "#0D6A40",
    darkText: "#6FF7B4",
    lightCardTint: "rgba(78, 232, 155, 0.14)",
    darkCardTint: "rgba(78, 232, 155, 0.12)",
  },
  gold: {
    top: "#FFE57F",
    topInner: "#FFF3C2",
    front: "#EDB636",
    frontDark: "#C48918",
    right: "#99670E",
    left: "#D99F24",
    edge: "#291A04",
    glow: "rgba(255, 213, 79, 0.54)",
    beam: "#FFD54F",
    badgeBg: "#FFD54F",
    badgeText: "#231703",
    lightText: "#9B6404",
    darkText: "#FFE082",
    lightCardTint: "rgba(255, 213, 79, 0.16)",
    darkCardTint: "rgba(255, 213, 79, 0.12)",
  },
  amethyst: {
    top: "#D9B8FF",
    topInner: "#EFE0FF",
    front: "#9F6DF2",
    frontDark: "#7848C7",
    right: "#5B32A1",
    left: "#8B5BE0",
    edge: "#1B0C33",
    glow: "rgba(197, 155, 255, 0.54)",
    beam: "#C59BFF",
    badgeBg: "#C59BFF",
    badgeText: "#180B2E",
    lightText: "#5B32A3",
    darkText: "#D8BCFF",
    lightCardTint: "rgba(169, 120, 248, 0.14)",
    darkCardTint: "rgba(169, 120, 248, 0.13)",
  },
  redstone: {
    top: "#FF8F8D",
    topInner: "#FFC6C4",
    front: "#E64A47",
    frontDark: "#B83230",
    right: "#8C211F",
    left: "#CF3D3B",
    edge: "#290808",
    glow: "rgba(239, 83, 80, 0.54)",
    beam: "#FF6B68",
    badgeBg: "#EF5350",
    badgeText: "#FFFFFF",
    lightText: "#B42A28",
    darkText: "#FF928F",
    lightCardTint: "rgba(239, 83, 80, 0.12)",
    darkCardTint: "rgba(239, 83, 80, 0.14)",
  },
};

const DEFAULT_TONES: AnatomyLayerTone[] = ["diamond", "emerald", "gold", "amethyst", "redstone"];
const DEFAULT_ICONS: CustomIconName[] = [
  "dev_ai_spark_core",
  "dev_cpu_chip",
  "dev_database_stack",
  "block_stone_brick",
  "craft_redstone_dust",
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * 3D Isometric Exploded Voxel Anatomy Cutaway Scene (`anatomy-cutaway`).
 *
 * Visually separates 3–4 extruded CSS-3D Voxel strata slabs upward along `+Z` with spring overshoot
 * while a volumetric laser data-beam shoots through the central core, synchronized with telemetry
 * callout cards and an optional gilded core thesis banner.
 */
export const AnatomyCutawayScene: React.FC<AnatomyCutawaySceneProps> = ({
  title,
  subtitle,
  badge = "ANATOMY CUTAWAY",
  layers,
  coreThesis,
  explodeStartFrame = 12,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const isLight = stage.isLightTheme;
  const isPortrait = stage.isPortrait;

  const safeLayers = layers.slice(0, 5);
  const count = Math.max(1, safeLayers.length);

  // Settled frame ensures all layers, connectors, and thesis strip are fully expanded in staticMode.
  const allExplodedFrame = explodeStartFrame + count * 9 + 28;
  const f = staticMode ? allExplodedFrame + 24 : (controlledFrame ?? stage.frame);

  // Header entrance
  const headerPop = staticMode
    ? 1
    : evaluateSpring({ frame: Math.max(0, f - 1), fps, damping: 16, stiffness: 220, mass: 0.72 });

  // Subtle deterministic camera parallax drift around isometric angle
  const orbitT = staticMode
    ? 0.65
    : easeInOutQuad(Math.max(0, Math.min(1, (f - explodeStartFrame) / 88)));
  const isoRx = lerp(54, 51, orbitT);
  const isoRz = lerp(-31, -26, orbitT);

  // Dimensions carefully proportioned so 3 or 4 slabs fit cleanly without clipping in 16:9 AND 9:16
  const isDense = count >= 4;
  const slabW = isPortrait ? (isDense ? 236 : 264) : isDense ? 276 : 304;
  const slabD = slabW;
  const slabH = isPortrait ? 20 : 24;
  const compactGap = isPortrait ? 16 : 18;
  const expandedGap = isPortrait ? (isDense ? 66 : 82) : isDense ? 74 : 92;

  // Compute each layer's deterministic explosion progress (bottom slab anchors first, upper slabs lift up)
  const layerStates = safeLayers.map((layer, idx) => {
    // idx=0 is TOP layer (highest Z), idx=count-1 is BOTTOM base layer (lowest Z)
    const rankFromBottom = count - 1 - idx;
    const startF = explodeStartFrame + rankFromBottom * 8;
    const age = Math.max(0, f - startF);
    const explodeSpring = staticMode
      ? 1
      : age <= 0
        ? 0
        : evaluateSpring({
            frame: age,
            fps,
            damping: 12.5,
            stiffness: 158,
            mass: 0.88,
          });
    const explodeClamped = Math.max(0, Math.min(1.08, explodeSpring));
    const cardPop = staticMode
      ? 1
      : age <= 3
        ? 0
        : evaluateSpring({
            frame: Math.max(0, age - 3),
            fps,
            damping: 14,
            stiffness: 225,
            mass: 0.72,
          });
    const currentGap = lerp(compactGap, expandedGap, explodeClamped);
    const zPos = rankFromBottom * currentGap;
    const tone = layer.tone ?? DEFAULT_TONES[idx % DEFAULT_TONES.length];
    const palette = LAYER_PALETTES[tone];
    const isHighlighted = Boolean(layer.highlight);
    const lockFrame = startF + 18;
    const locked = staticMode || f >= lockFrame;

    return {
      layer,
      idx,
      rankFromBottom,
      startF,
      age,
      explodeClamped,
      cardPop,
      zPos,
      tone,
      palette,
      isHighlighted,
      lockFrame,
      locked,
    };
  });

  // Overall explosion ratio for HUD readout & laser beam extension
  const avgExplode =
    layerStates.reduce((acc, s) => acc + Math.min(1, s.explodeClamped), 0) / Math.max(1, count);
  const topSlabZ = layerStates[0]?.zPos ?? 0;
  const currentAvgGapPx = Math.round(lerp(compactGap, expandedGap, avgExplode));

  // Central laser beam shoots up smoothly as layers separate
  const beamRevealT = staticMode
    ? 1
    : easeOutCubic(Math.max(0, Math.min(1, (f - explodeStartFrame) / 30)));
  const beamFullHeight = topSlabZ + slabH + (isPortrait ? 86 : 98);
  const beamCurrentHeight = Math.max(24, Math.round(beamFullHeight * beamRevealT));

  // Highlighted layer palette drives core laser hue (falls back to diamond cyan)
  const highlightedState = layerStates.find((s) => s.isHighlighted);
  const beamAccent = highlightedState ? highlightedState.palette.beam : "#6BFFEC";
  const pulse = staticMode ? 0.65 : 0.5 + 0.5 * Math.sin((f / Math.max(1, fps)) * 5.2);

  // Thesis strip pops in right after top slab locks
  const thesisStart = explodeStartFrame + (count - 1) * 8 + 16;
  const thesisPop = staticMode
    ? 1
    : f >= thesisStart
      ? evaluateSpring({ frame: f - thesisStart, fps, damping: 14, stiffness: 230, mass: 0.72 })
      : 0;

  // Center the 3D stack vertically based on current stack height
  const stackCenterShiftY = isPortrait
    ? lerp(34, isDense ? 82 : 70, avgExplode)
    : lerp(28, isDense ? 86 : 74, avgExplode);

  // Surface colors tuned for dual theme perfection
  const bayBg = isLight
    ? "linear-gradient(180deg, rgba(250, 244, 230, 0.88) 0%, rgba(238, 227, 204, 0.92) 100%)"
    : "linear-gradient(180deg, rgba(10, 19, 23, 0.86) 0%, rgba(7, 13, 16, 0.94) 100%)";
  const bayBorder = isLight ? "#BFA982" : "rgba(107, 255, 236, 0.28)";
  const bayGrid = isLight ? "rgba(92, 72, 46, 0.09)" : "rgba(107, 255, 236, 0.08)";
  const cardBaseBg = isLight ? "rgba(253, 249, 239, 0.96)" : "rgba(12, 21, 25, 0.92)";
  const cardBorderMuted = isLight ? "#CBB896" : "rgba(154, 181, 179, 0.28)";
  const primaryInk = isLight ? "#1E160D" : "#F5FAF8";
  const secondaryInk = isLight ? "#5B4830" : "#B5CECC";
  const mutedInk = isLight ? "#7A664A" : "#7E9D9B";

  // Deterministic rising voxel data packets along the vertical central laser beam
  const beamPackets = [
    { phase: 0.0, speed: 0.032, size: isPortrait ? 10 : 12 },
    { phase: 0.26, speed: 0.032, size: isPortrait ? 8 : 10 },
    { phase: 0.52, speed: 0.032, size: isPortrait ? 10 : 12 },
    { phase: 0.78, speed: 0.032, size: isPortrait ? 8 : 10 },
  ];

  // Render slabs bottom-to-top in DOM order so painter's order matches 3D Z cleanly
  const slabsBottomToTop = [...layerStates].reverse();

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
        gap: isPortrait ? 14 : 14,
        position: "relative",
        overflow: "hidden",
        ...style,
      }}
    >
      {/* TOP HEADER */}
      <div
        style={{
          flexShrink: 0,
          display: "flex",
          flexDirection: isPortrait ? "column" : "row",
          alignItems: isPortrait ? "flex-start" : "center",
          justifyContent: "space-between",
          gap: isPortrait ? 10 : 16,
          padding: isPortrait ? "10px 14px" : "10px 20px",
          background: isLight ? "rgba(252, 246, 234, 0.92)" : "rgba(10, 17, 20, 0.78)",
          border: `3px solid ${isLight ? "#BDA57B" : "rgba(107, 255, 236, 0.34)"}`,
          boxShadow: isLight
            ? "inset 2px 2px 0 rgba(255,255,255,0.75), 0 5px 0 rgba(61,46,30,0.18)"
            : "inset 2px 2px 0 rgba(255,255,255,0.08), 0 6px 0 rgba(4,8,10,0.65)",
          opacity: Math.min(1, headerPop * 1.4),
          transform: `translateY(${((1 - headerPop) * -12).toFixed(1)}px)`,
          boxSizing: "border-box",
          zIndex: 5,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: isPortrait ? 14 : 16, minWidth: 0, flex: 1 }}>
          <div
            style={{
              flexShrink: 0,
              width: isPortrait ? 58 : 56,
              height: isPortrait ? 58 : 56,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: isLight ? "#EFE3C9" : "#13262B",
              border: `3px solid ${isLight ? "#8C7046" : "#6BFFEC"}`,
              boxShadow: isLight ? "inset 2px 2px 0 rgba(255,255,255,0.7)" : "0 0 14px rgba(107,255,236,0.28)",
            }}
          >
            <PixelIcon name="dev_cpu_chip" size={isPortrait ? 40 : 38} />
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 3 }}>
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: isPortrait ? 16 : 14,
                  fontWeight: 900,
                  letterSpacing: "0.09em",
                  padding: "3px 10px",
                  background: isLight ? "#1E160D" : "#6BFFEC",
                  color: isLight ? "#FFE082" : "#052024",
                  border: "2px solid #0A1011",
                }}
              >
                {badge}
              </span>
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: isPortrait ? 16 : 14,
                  fontWeight: 800,
                  color: isLight ? "#8A6D43" : "#7EA8A6",
                }}
              >
                {count} STRATA · ISO 52°
              </span>
            </div>

            <div
              style={{
                fontSize: isPortrait ? 38 : 36,
                fontWeight: 900,
                lineHeight: 1.12,
                color: primaryInk,
                textShadow: isLight ? "none" : "0 3px 0 #070C0E",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {title}
            </div>
            {subtitle && (
              <div
                style={{
                  marginTop: 2,
                  fontSize: isPortrait ? 21 : 17,
                  fontWeight: 700,
                  color: secondaryInk,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {subtitle}
              </div>
            )}
          </div>
        </div>

        {/* Live Z-Axis Separation Readout Pill */}
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            gap: 10,
            alignSelf: isPortrait ? "stretch" : "center",
            justifyContent: isPortrait ? "space-between" : "flex-end",
          }}
        >
          <div
            style={{
              padding: isPortrait ? "6px 14px" : "8px 14px",
              background: isLight ? "#F3E8D2" : "rgba(18, 33, 38, 0.9)",
              border: `2.5px solid ${isLight ? "#B59C72" : "rgba(107, 255, 236, 0.42)"}`,
              fontFamily: "var(--mc-font-mono)",
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <span style={{ fontSize: isPortrait ? 16 : 14, fontWeight: 800, color: mutedInk }}>
              Z-GAP
            </span>
            <span
              style={{
                fontSize: isPortrait ? 22 : 20,
                fontWeight: 900,
                color: isLight ? "#0C6973" : "#6BFFEC",
              }}
            >
              +{currentAvgGapPx}px
            </span>
          </div>

          <div
            style={{
              padding: isPortrait ? "6px 14px" : "8px 14px",
              background: avgExplode >= 0.92 ? "#4EE89B" : "#FFD54F",
              color: "#071E14",
              border: "2.5px solid #0A1011",
              fontFamily: "var(--mc-font-mono)",
              fontSize: isPortrait ? 18 : 16,
              fontWeight: 900,
              whiteSpace: "nowrap",
            }}
          >
            {avgExplode >= 0.92 ? "● EXPLODED" : "▲ SEPARATING"}
          </div>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: isPortrait ? "flex" : "grid",
          flexDirection: isPortrait ? "column" : undefined,
          gridTemplateColumns: isPortrait ? undefined : "minmax(0, 52%) minmax(0, 48%)",
          gap: isPortrait ? 14 : 24,
          alignItems: "stretch",
        }}
      >
        {/* 3D ISOMETRIC EXPLODED VOXEL STACK BAY */}
        <div
          style={{
            position: "relative",
            height: isPortrait ? (coreThesis ? 452 : 498) : "100%",
            flexShrink: isPortrait ? 0 : undefined,
            minHeight: 0,
            background: bayBg,
            border: `3px solid ${bayBorder}`,
            boxShadow: isLight
              ? "inset 0 0 32px rgba(122, 99, 67, 0.10), 0 6px 0 rgba(61, 46, 30, 0.14)"
              : "inset 0 0 44px rgba(0, 0, 0, 0.55), 0 8px 0 rgba(4, 8, 10, 0.65)",
            backgroundImage: `linear-gradient(${bayGrid} 2px, transparent 2px), linear-gradient(90deg, ${bayGrid} 2px, transparent 2px)`,
            backgroundSize: "36px 36px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            perspective: 1600,
            perspectiveOrigin: "50% 46%",
            overflow: "hidden",
            boxSizing: "border-box",
          }}
        >
          {/* Ambient radial core glow pool */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              width: isPortrait ? 520 : 580,
              height: isPortrait ? 340 : 420,
              background: isLight
                ? `radial-gradient(ellipse at 50% 54%, ${highlightedState ? highlightedState.palette.glow.replace("0.56", "0.22").replace("0.54", "0.22") : "rgba(107, 255, 236, 0.2)"} 0%, transparent 72%)`
                : `radial-gradient(ellipse at 50% 54%, ${highlightedState ? highlightedState.palette.glow.replace("0.56", "0.26").replace("0.54", "0.26") : "rgba(107, 255, 236, 0.22)"} 0%, transparent 72%)`,
              pointerEvents: "none",
            }}
          />

          {/* Blueprint corner reticle tags */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              top: 12,
              left: 14,
              fontFamily: "var(--mc-font-mono)",
              fontSize: 13,
              fontWeight: 900,
              letterSpacing: "0.08em",
              color: mutedInk,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                background: beamAccent,
                border: "1.5px solid #0A1011",
                boxShadow: `0 0 8px ${beamAccent}`,
              }}
            />
            CORE AXIS · +Z EXPLOSION
          </div>

          {/* Left-edge Z-Elevation Scale Ruler */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 16,
              top: 46,
              bottom: 26,
              width: 34,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              borderLeft: `2px dashed ${isLight ? "rgba(122,99,67,0.38)" : "rgba(107,255,236,0.3)"}`,
              paddingLeft: 8,
              pointerEvents: "none",
            }}
          >
            {layerStates.map((st) => (
              <div
                key={`ruler-${st.layer.id}`}
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 13,
                  fontWeight: 900,
                  color: st.isHighlighted
                    ? isLight
                      ? st.palette.lightText
                      : st.palette.darkText
                    : mutedInk,
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <span>L{st.idx + 1}</span>
              </div>
            ))}
          </div>

          {/* TRUE CSS-3D ISOMETRIC EXPLODED VOXEL STACK */}
          <div
            style={{
              position: "relative",
              width: slabW,
              height: slabD,
              transformStyle: "preserve-3d",
              transform: `translateY(${stackCenterShiftY.toFixed(1)}px) rotateX(${isoRx.toFixed(2)}deg) rotateZ(${isoRz.toFixed(2)}deg)`,
            }}
          >
            {/* Base Pedestal Blueprint Shadow Pad (z = -18px) */}
            <div
              style={{
                position: "absolute",
                inset: -26,
                transform: "translateZ(-18px)",
                background: isLight
                  ? "radial-gradient(circle, rgba(61,46,30,0.22) 0%, rgba(61,46,30,0.06) 58%, transparent 76%)"
                  : "radial-gradient(circle, rgba(0,0,0,0.72) 0%, rgba(107,255,236,0.08) 58%, transparent 76%)",
                border: `2px dashed ${isLight ? "rgba(122,99,67,0.42)" : "rgba(107,255,236,0.34)"}`,
                pointerEvents: "none",
              }}
            />

            {/* Glowing Base Emitter Socket at (W/2, D/2, Z = -14px) */}
            <div
              style={{
                position: "absolute",
                left: slabW / 2 - 24,
                top: slabD / 2 - 24,
                width: 48,
                height: 48,
                transform: "translateZ(-14px)",
                background: `radial-gradient(circle, ${beamAccent} 0%, transparent 72%)`,
                border: `2px solid ${beamAccent}`,
                boxShadow: `0 0 22px ${beamAccent}`,
                pointerEvents: "none",
              }}
            />

            {/* VOLUMETRIC VERTICAL LASER DATA-BEAM (2 crossed 3D vertical planes + rising voxel packets) */}
            <div
              style={{
                position: "absolute",
                left: slabW / 2,
                top: slabD / 2,
                width: 0,
                height: 0,
                transformStyle: "preserve-3d",
                transform: "translateZ(-14px)",
                pointerEvents: "none",
              }}
            >
              {/* Laser Plane A */}
              <div
                style={{
                  position: "absolute",
                  left: -7,
                  top: -(beamCurrentHeight + 14),
                  width: 14,
                  height: beamCurrentHeight + 14,
                  transformOrigin: "50% 100%",
                  transform: "rotateX(-90deg)",
                  background: `linear-gradient(180deg, rgba(255,255,255,0.95) 0%, ${beamAccent} 35%, ${beamAccent} 85%, transparent 100%)`,
                  boxShadow: `0 0 ${(18 + pulse * 14).toFixed(0)}px ${beamAccent}`,
                  opacity: 0.92,
                }}
              />
              {/* Laser Plane B (perpendicular cross plane for full 3D volumetric core) */}
              <div
                style={{
                  position: "absolute",
                  left: -7,
                  top: -(beamCurrentHeight + 14),
                  width: 14,
                  height: beamCurrentHeight + 14,
                  transformOrigin: "50% 100%",
                  transform: "rotateX(-90deg) rotateY(90deg)",
                  background: `linear-gradient(180deg, rgba(255,255,255,0.95) 0%, ${beamAccent} 35%, ${beamAccent} 85%, transparent 100%)`,
                  boxShadow: `0 0 ${(18 + pulse * 14).toFixed(0)}px ${beamAccent}`,
                  opacity: 0.88,
                }}
              />
              {/* Rising deterministic glowing voxel data packets along +Z */}
              {beamPackets.map((pkt, pIdx) => {
                const cycle = staticMode
                  ? (pkt.phase + 0.18) % 1
                  : (Math.max(0, f - explodeStartFrame) * pkt.speed + pkt.phase) % 1;
                const pktZ = 6 + cycle * beamCurrentHeight;
                const pktAlpha = Math.min(1, cycle / 0.12) * Math.min(1, (1 - cycle) / 0.16);
                return (
                  <div
                    key={`pkt-${pIdx}`}
                    style={{
                      position: "absolute",
                      left: -pkt.size / 2,
                      top: -pkt.size / 2,
                      width: pkt.size,
                      height: pkt.size,
                      transform: `translateZ(${pktZ.toFixed(1)}px) rotateZ(${(-isoRz).toFixed(2)}deg) rotateX(${(-isoRx).toFixed(2)}deg)`,
                      background: "#FFFFFF",
                      border: `2px solid ${beamAccent}`,
                      boxShadow: `0 0 14px ${beamAccent}`,
                      opacity: beamRevealT * pktAlpha,
                    }}
                  />
                );
              })}
            </div>

            {/* 3D EXTRUDED VOXEL STRATA SLABS (Bottom-to-Top) */}
            {slabsBottomToTop.map((st) => {
              const { layer, idx, zPos, palette, isHighlighted, lockFrame } = st;
              const sparkAge = f - lockFrame;
              const showBurst = isHighlighted && !staticMode && sparkAge >= 0 && sparkAge <= 28;
              const rimPulseGlow = isHighlighted
                ? `0 0 ${(26 + pulse * 20).toFixed(0)}px ${palette.glow}, inset 0 0 18px rgba(255,255,255,0.32)`
                : `0 12px 24px rgba(0,0,0,${isLight ? 0.22 : 0.45})`;

              return (
                <div
                  key={layer.id}
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    width: slabW,
                    height: slabD,
                    transformStyle: "preserve-3d",
                    transform: `translateZ(${zPos.toFixed(1)}px)`,
                  }}
                >
                  {/* Pulsing outer holographic halo ring around highlighted slab */}
                  {isHighlighted && (
                    <div
                      style={{
                        position: "absolute",
                        inset: -14,
                        transform: `translateZ(${(slabH * 0.5).toFixed(1)}px) scale(${(1 + pulse * 0.035).toFixed(3)})`,
                        border: `3.5px solid ${palette.beam}`,
                        boxShadow: `0 0 ${(22 + pulse * 18).toFixed(0)}px ${palette.glow}, inset 0 0 18px ${palette.glow}`,
                        opacity: 0.72 + pulse * 0.28,
                        pointerEvents: "none",
                      }}
                    />
                  )}

                  {/* BACK LIP (y = 0) */}
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: -slabH,
                      width: slabW,
                      height: slabH,
                      transformOrigin: "50% 100%",
                      transform: "rotateX(-90deg)",
                      background: palette.right,
                      border: `2px solid ${palette.edge}`,
                      boxSizing: "border-box",
                    }}
                  />

                  {/* LEFT LIP (x = 0) */}
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      width: slabH,
                      height: slabD,
                      transformOrigin: "0% 50%",
                      transform: "rotateY(-90deg)",
                      background: `linear-gradient(90deg, ${palette.frontDark} 0%, ${palette.left} 100%)`,
                      border: `2px solid ${palette.edge}`,
                      boxSizing: "border-box",
                    }}
                  />

                  {/* RIGHT EXTRUDED THICKNESS LIP (x = slabW, visible in isometric view) */}
                  <div
                    style={{
                      position: "absolute",
                      left: slabW,
                      top: 0,
                      width: slabH,
                      height: slabD,
                      transformOrigin: "0% 50%",
                      transform: "rotateY(-90deg)",
                      backgroundColor: palette.right,
                      backgroundImage:
                        "repeating-linear-gradient(180deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 2px, transparent 2px, transparent 32px)",
                      border: `2.5px solid ${palette.edge}`,
                      boxShadow: "inset 2px 0 0 rgba(255,255,255,0.16)",
                      boxSizing: "border-box",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "space-evenly",
                    }}
                  >
                    {[0, 1, 2].map((led) => (
                      <span
                        key={led}
                        style={{
                          width: 6,
                          height: 12,
                          background: isHighlighted ? "#FFFFFF" : palette.top,
                          border: `1px solid ${palette.edge}`,
                          opacity: isHighlighted ? 0.95 : 0.65,
                        }}
                      />
                    ))}
                  </div>

                  {/* FRONT EXTRUDED THICKNESS LIP (y = slabD, sunlit primary vertical lip) */}
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: slabD - slabH,
                      width: slabW,
                      height: slabH,
                      transformOrigin: "50% 100%",
                      transform: "rotateX(-90deg)",
                      backgroundColor: palette.front,
                      backgroundImage: `linear-gradient(180deg, ${palette.front} 0%, ${palette.frontDark} 100%), repeating-linear-gradient(90deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 2px, transparent 2px, transparent 36px)`,
                      border: `3px solid ${palette.edge}`,
                      boxShadow:
                        "inset 3px 3px 0 rgba(255,255,255,0.34), inset -3px -3px 0 rgba(0,0,0,0.24)",
                      boxSizing: "border-box",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "0 18px",
                    }}
                  >
                    <div style={{ display: "flex", gap: 8 }}>
                      {[0, 1, 2, 3].map((pin) => (
                        <span
                          key={pin}
                          style={{
                            width: 14,
                            height: 6,
                            background: isHighlighted ? "#FFFFFF" : palette.topInner,
                            border: `1.5px solid ${palette.edge}`,
                            boxShadow: isHighlighted ? `0 0 8px ${palette.beam}` : "none",
                          }}
                        />
                      ))}
                    </div>
                    <span
                      style={{
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: 12,
                        fontWeight: 900,
                        color: palette.edge,
                        background: palette.topInner,
                        padding: "0 6px",
                        border: `1.5px solid ${palette.edge}`,
                      }}
                    >
                      0{idx + 1}
                    </span>
                  </div>

                  {/* TOP BEVELED FACE (z = slabH) */}
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      width: slabW,
                      height: slabD,
                      transform: `translateZ(${slabH}px)`,
                      backgroundColor: palette.top,
                      backgroundImage: `linear-gradient(135deg, ${palette.topInner} 0%, ${palette.top} 52%, ${palette.front} 100%)`,
                      border: `3.5px solid ${isHighlighted ? "#FFFFFF" : palette.edge}`,
                      boxShadow: `inset 4px 4px 0 rgba(255,255,255,0.62), inset -4px -4px 0 rgba(0,0,0,0.18), ${rimPulseGlow}`,
                      boxSizing: "border-box",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {/* Carved Voxel Circuit Inner Frame */}
                    <div
                      style={{
                        position: "absolute",
                        inset: 14,
                        border: `2px solid rgba(255,255,255,${isHighlighted ? 0.85 : 0.45})`,
                        backgroundImage:
                          "linear-gradient(rgba(0,0,0,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.08) 1px, transparent 1px)",
                        backgroundSize: "24px 24px",
                        pointerEvents: "none",
                      }}
                    />

                    {/* Corner Layer Tag etched into slab top */}
                    <div
                      style={{
                        position: "absolute",
                        top: 20,
                        left: 20,
                        padding: "3px 8px",
                        background: palette.edge,
                        color: palette.topInner,
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: 14,
                        fontWeight: 900,
                        border: `1.5px solid ${palette.topInner}`,
                      }}
                    >
                      L0{idx + 1}
                    </div>

                    {/* Central Laser Beam Core Aperture Ring */}
                    <div
                      style={{
                        width: 58,
                        height: 58,
                        background: "rgba(6, 16, 19, 0.82)",
                        border: `3px solid ${beamAccent}`,
                        boxShadow: `0 0 ${(16 + pulse * 10).toFixed(0)}px ${beamAccent}, inset 0 0 12px ${beamAccent}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        position: "relative",
                      }}
                    >
                      <div
                        style={{
                          width: 22,
                          height: 22,
                          background: "#FFFFFF",
                          boxShadow: `0 0 16px ${beamAccent}`,
                        }}
                      />
                      {showBurst && (
                        <ParticleBurst
                          triggerKey={`anat-burst-${layer.id}`}
                          frame={sparkAge}
                          fps={fps}
                          count={16}
                          spread={110}
                          durationFrames={28}
                          particleSize={8}
                          colorPalette={[palette.beam, "#FFFFFF", "#FFD54F"]}
                        />
                      )}
                    </div>

                    {/* Corner metric chip etched on bottom-right of slab */}
                    {layer.metric && (
                      <div
                        style={{
                          position: "absolute",
                          bottom: 20,
                          right: 20,
                          padding: "3px 9px",
                          background: "rgba(8, 16, 18, 0.84)",
                          color: palette.topInner,
                          fontFamily: "var(--mc-font-mono)",
                          fontSize: 14,
                          fontWeight: 900,
                          border: `2px solid ${palette.topInner}`,
                          maxWidth: slabW * 0.56,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {layer.metric}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SYNCHRONIZED CALLOUT TELEMETRY CARDS */}
        <div
          style={{
            flex: isPortrait ? 1 : undefined,
            height: isPortrait ? undefined : "100%",
            minHeight: 0,
            display: "grid",
            gridTemplateRows: `repeat(${count}, minmax(0, 1fr))`,
            gap: isPortrait ? 10 : isDense ? 12 : 16,
            position: "relative",
          }}
        >
          {layerStates.map((st) => {
            const { layer, idx, cardPop, explodeClamped, palette, isHighlighted } = st;
            const connectorT = staticMode ? 1 : Math.max(0, Math.min(1, explodeClamped));
            const iconName = layer.icon ?? DEFAULT_ICONS[idx % DEFAULT_ICONS.length];
            const accentText = isLight ? palette.lightText : palette.darkText;

            return (
              <div
                key={`card-${layer.id}`}
                style={{
                  display: "grid",
                  gridTemplateColumns: isPortrait ? "1fr" : "44px minmax(0, 1fr)",
                  alignItems: "center",
                  minHeight: 0,
                  height: "100%",
                  opacity: Math.max(0.18, Math.min(1, cardPop * 1.35)),
                  transform: `translateX(${((1 - cardPop) * 26).toFixed(1)}px) scale(${(0.96 + cardPop * 0.04).toFixed(3)})`,
                }}
              >
                {/* Horizontal Laser Connector Bar linking 3D stack -> Callout Card (16:9) */}
                {!isPortrait && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: "relative",
                      height: 20,
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    {/* Glowing Diamond Junction Node */}
                    <div
                      style={{
                        width: 14,
                        height: 14,
                        background: isHighlighted ? "#FFFFFF" : palette.beam,
                        border: "2.5px solid #0A1011",
                        transform: "rotate(45deg)",
                        boxShadow: `0 0 12px ${palette.glow}`,
                        flexShrink: 0,
                        zIndex: 2,
                      }}
                    />
                    {/* Animated Laser Bar */}
                    <div
                      style={{
                        flex: 1,
                        height: 6,
                        marginLeft: -2,
                        background: isLight ? "rgba(61,46,30,0.16)" : "rgba(154,181,179,0.18)",
                        borderTop: "1.5px solid #0A1011",
                        borderBottom: "1.5px solid #0A1011",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.round(connectorT * 100)}%`,
                          height: "100%",
                          background: isHighlighted
                            ? `linear-gradient(90deg, #FFFFFF 0%, ${palette.beam} 100%)`
                            : palette.front,
                          boxShadow: `0 0 10px ${palette.glow}`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Sculpted Telemetry Callout Card */}
                <div
                  style={{
                    position: "relative",
                    height: "100%",
                    minHeight: 0,
                    boxSizing: "border-box",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: isPortrait ? 14 : 16,
                    padding: isPortrait
                      ? isDense
                        ? "10px 16px"
                        : "14px 18px"
                      : isDense
                        ? "10px 18px"
                        : "14px 22px",
                    background: isHighlighted
                      ? isLight
                        ? `linear-gradient(90deg, ${palette.lightCardTint} 0%, rgba(255,251,242,0.98) 100%)`
                        : `linear-gradient(90deg, ${palette.darkCardTint} 0%, rgba(12,24,28,0.96) 100%)`
                      : cardBaseBg,
                    border: `3px solid ${isHighlighted ? palette.front : cardBorderMuted}`,
                    borderLeft: `8px solid ${palette.front}`,
                    boxShadow: isHighlighted
                      ? `0 0 22px ${palette.glow.replace("0.56", "0.32").replace("0.54", "0.32")}, 0 5px 0 rgba(0,0,0,0.34)`
                      : isLight
                        ? "inset 2px 2px 0 rgba(255,255,255,0.85), 0 4px 0 rgba(61,46,30,0.14)"
                        : "inset 2px 2px 0 rgba(255,255,255,0.06), 0 5px 0 rgba(4,8,10,0.55)",
                    overflow: "hidden",
                  }}
                >
                  {/* Left: Icon Slot + Layer Title & Technical Spec */}
                  <div style={{ display: "flex", alignItems: "center", gap: isPortrait ? 14 : 16, minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        flexShrink: 0,
                        width: isPortrait ? (isDense ? 52 : 58) : isDense ? 52 : 58,
                        height: isPortrait ? (isDense ? 52 : 58) : isDense ? 52 : 58,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: isLight ? "rgba(61,46,30,0.08)" : "rgba(6,12,15,0.82)",
                        border: `2.5px solid ${palette.front}`,
                        boxShadow: isHighlighted ? `0 0 12px ${palette.glow}` : "none",
                      }}
                    >
                      <PixelIcon
                        name={iconName}
                        size={isPortrait ? (isDense ? 36 : 42) : isDense ? 36 : 42}
                      />
                    </div>

                    <div style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", gap: isDense ? 3 : 5 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                        <span
                          style={{
                            flexShrink: 0,
                            fontFamily: "var(--mc-font-mono)",
                            fontSize: isPortrait ? 16 : 15,
                            fontWeight: 900,
                            padding: "1px 7px",
                            background: palette.badgeBg,
                            color: palette.badgeText,
                            border: "2px solid #0A1011",
                          }}
                        >
                          0{idx + 1}
                        </span>
                        <span
                          style={{
                            fontSize: isPortrait ? (isDense ? 24 : 27) : isDense ? 23 : 26,
                            fontWeight: 900,
                            color: primaryInk,
                            lineHeight: 1.15,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {layer.label}
                        </span>
                        {isHighlighted && (
                          <span
                            style={{
                              flexShrink: 0,
                              fontFamily: "var(--mc-font-mono)",
                              fontSize: isPortrait ? 14 : 13,
                              fontWeight: 900,
                              padding: "2px 8px",
                              background: isLight ? "#1E160D" : palette.badgeBg,
                              color: isLight ? "#FFE082" : palette.badgeText,
                              border: "2px solid #0A1011",
                            }}
                          >
                            ★ CORE
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          fontSize: isPortrait ? (isDense ? 19 : 21) : isDense ? 17 : 19,
                          fontWeight: 700,
                          color: secondaryInk,
                          lineHeight: 1.25,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {layer.spec}
                      </div>
                    </div>
                  </div>

                  {/* Right: Bold Monospace Metric Pill */}
                  {layer.metric && (
                    <div
                      style={{
                        flexShrink: 0,
                        padding: isPortrait ? "7px 14px" : "8px 14px",
                        background: isHighlighted
                          ? palette.badgeBg
                          : isLight
                            ? "rgba(61,46,30,0.08)"
                            : "rgba(6, 13, 16, 0.88)",
                        border: `2.5px solid ${isHighlighted ? "#0A1011" : palette.front}`,
                        boxShadow: isHighlighted ? "0 3px 0 #0A1011" : "none",
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: isPortrait ? (isDense ? 20 : 22) : isDense ? 19 : 21,
                        fontWeight: 900,
                        color: isHighlighted ? palette.badgeText : accentText,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {layer.metric}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* BOTTOM CORE THESIS GILDED BANNER */}
      {coreThesis && (
        <div
          style={{
            flexShrink: 0,
            opacity: Math.min(1, thesisPop * 1.4),
            transform: `translateY(${((1 - thesisPop) * 14).toFixed(1)}px) scale(${(0.97 + thesisPop * 0.03).toFixed(3)})`,
            zIndex: 5,
          }}
        >
          <GildedOctagonPanel
            chamfer={10}
            staticMode={staticMode}
            accentColor={beamAccent}
            padding={isPortrait ? "14px 20px" : "12px 24px"}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0, flex: 1 }}>
                <span
                  style={{
                    flexShrink: 0,
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: isPortrait ? 18 : 16,
                    fontWeight: 900,
                    padding: "4px 12px",
                    background: "#FFD54F",
                    color: "#221602",
                    border: "2.5px solid #0A1011",
                  }}
                >
                  核心机制
                </span>
                <span
                  style={{
                    fontSize: isPortrait ? 23 : 22,
                    fontWeight: 900,
                    color: isLight ? "#22180C" : "#F5FAF8",
                    lineHeight: 1.25,
                  }}
                >
                  {coreThesis}
                </span>
              </div>
              <PixelIcon name="sparkle" size={isPortrait ? 28 : 26} color={isLight ? "#B87314" : "#FFE082"} />
            </div>
          </GildedOctagonPanel>
        </div>
      )}
    </div>
  );
};
