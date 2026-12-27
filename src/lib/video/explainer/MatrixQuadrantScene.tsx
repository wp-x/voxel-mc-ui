import React from "react";
import {
  PixelIcon,
  easeOutCubic,
  evaluateSpring,
} from "../../core";
import type {
  CustomIconName,
  McBaseProps,
  MotionTimelineProps,
} from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { useVideoStage } from "../stage/VideoStage";

export type MatrixPointTone =
  | "emerald"
  | "gold"
  | "diamond"
  | "redstone"
  | "amethyst";

export interface QuadrantPoint {
  id: string;
  label: string;
  sublabel?: string;
  /** Normalized horizontal coordinate in [12..88] percent (left -> right). */
  x: number;
  /** Normalized vertical coordinate in [12..88] percent (bottom -> top; 88 = high Y). */
  y: number;
  icon?: CustomIconName;
  tone?: MatrixPointTone;
  winner?: boolean;
}

export interface MatrixQuadrantSceneProps
  extends MotionTimelineProps,
    McBaseProps {
  title: string;
  subtitle?: string;
  xAxisLabel: string;
  yAxisLabel: string;
  quadrantLabels: [string, string, string, string];
  points: QuadrantPoint[];
  verdictBadge?: string;
}

interface TokenToneSpec {
  fill: string;
  badgeBg: string;
  badgeText: string;
  accentDark: string;
  accentLight: string;
  glow: string;
}

const TOKEN_TONES: Record<MatrixPointTone, TokenToneSpec> = {
  emerald: {
    fill: "#27B86D",
    badgeBg: "#4EE89B",
    badgeText: "#052214",
    accentDark: "#6FF7B4",
    accentLight: "#0D7A49",
    glow: "rgba(78, 232, 155, 0.52)",
  },
  gold: {
    fill: "#DDA124",
    badgeBg: "#FFD54F",
    badgeText: "#211502",
    accentDark: "#FFE082",
    accentLight: "#9E6406",
    glow: "rgba(255, 213, 79, 0.52)",
  },
  diamond: {
    fill: "#2FB8C4",
    badgeBg: "#6BFFEC",
    badgeText: "#042024",
    accentDark: "#80FFF0",
    accentLight: "#0C6E7C",
    glow: "rgba(107, 255, 236, 0.48)",
  },
  redstone: {
    fill: "#D84643",
    badgeBg: "#EF5350",
    badgeText: "#FFFFFF",
    accentDark: "#FF8F8C",
    accentLight: "#B62B29",
    glow: "rgba(239, 83, 80, 0.48)",
  },
  amethyst: {
    fill: "#8A59E0",
    badgeBg: "#C59BFF",
    badgeText: "#16092A",
    accentDark: "#D6B8FF",
    accentLight: "#6535B8",
    glow: "rgba(197, 155, 255, 0.48)",
  },
};

const DEFAULT_POINT_TONES: readonly MatrixPointTone[] = [
  "redstone",
  "diamond",
  "amethyst",
  "gold",
  "emerald",
];

const DEFAULT_POINT_ICONS: readonly CustomIconName[] = [
  "block_stone_brick",
  "dev_cpu_chip",
  "alchemy_rune_stone",
  "hud_coin",
  "badge_crown_royal",
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

/**
 * Museum-grade 2x2 Voxel Strategic Quadrant Matrix Scene.
 * Designed for competitive landscapes, tech selection, historical factions, and risk-return matrices.
 * Features animated sweeping axes, illuminated Top-Right Winner Zone, staggered physical voxel token drops,
 * radar target-lock rings, and dual 16:9 / 9:16 + light/dark theme support.
 */
export const MatrixQuadrantScene: React.FC<MatrixQuadrantSceneProps> = ({
  title,
  subtitle,
  xAxisLabel,
  yAxisLabel,
  quadrantLabels,
  points,
  verdictBadge = "★ 最优象限已锁定",
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? 120 : (controlledFrame ?? stage.frame);
  const isLight = stage.isLightTheme;
  const isPortrait = stage.isPortrait;

  // Identify winner token (explicit winner flag, else highest x+y score)
  const winnerIdx = (() => {
    const flagged = points.findIndex((p) => Boolean(p.winner));
    if (flagged >= 0) return flagged;
    let bestI = 0;
    let bestScore = -Infinity;
    points.forEach((p, idx) => {
      const score = p.x + p.y;
      if (score > bestScore) {
        bestScore = score;
        bestI = idx;
      }
    });
    return bestI;
  })();

  const winnerPoint = points[winnerIdx];

  // Drop schedule: non-winners drop first at 10f stagger, winner drops last for dramatic lock-in
  const dropOrderIds = [
    ...points.filter((_, i) => i !== winnerIdx).map((p) => p.id),
    ...(winnerPoint ? [winnerPoint.id] : []),
  ];
  const getDropFrame = (id: string) => {
    const order = Math.max(0, dropOrderIds.indexOf(id));
    return 18 + order * 10;
  };

  const winnerDropFrame = winnerPoint ? getDropFrame(winnerPoint.id) : 48;
  const winnerLockFrame = winnerDropFrame + 10;
  const winnerLocked = staticMode || f >= winnerLockFrame;

  // Deterministic timeline curves
  const headerPop = staticMode
    ? 1
    : evaluateSpring({
        frame: Math.max(0, f - 1),
        fps,
        damping: 16,
        stiffness: 220,
        mass: 0.72,
      });

  const axisProgress = staticMode ? 1 : easeOutCubic(clamp01((f - 4) / 20));
  const zoneGlowT = staticMode
    ? 1
    : winnerLocked
      ? easeOutCubic(clamp01((f - winnerLockFrame) / 16))
      : 0;
  const verdictPop = staticMode
    ? 1
    : winnerLocked
      ? evaluateSpring({
          frame: Math.max(0, f - winnerLockFrame),
          fps,
          damping: 12,
          stiffness: 245,
          mass: 0.7,
        })
      : 0;

  const sec = Math.max(0, f) / Math.max(1, fps);
  const radarPulse = staticMode ? 0.5 : 0.5 + 0.5 * Math.sin(sec * 5.2);
  const landedCount = staticMode
    ? points.length
    : points.filter((p) => f >= getDropFrame(p.id)).length;

  // Dual-theme palette
  const surfaceBg = isLight
    ? "rgba(252, 247, 236, 0.94)"
    : "rgba(13, 21, 24, 0.9)";
  const boardBg = isLight
    ? "linear-gradient(180deg, #FBF6E9 0%, #EFE5CE 100%)"
    : "linear-gradient(180deg, #0D181C 0%, #091215 100%)";
  const borderOuter = isLight ? "#3B2C1B" : "#070D0F";
  const borderMid = isLight ? "#8C7351" : "#354F52";
  const gridMajor = isLight
    ? "rgba(74, 57, 36, 0.14)"
    : "rgba(107, 255, 236, 0.12)";
  const gridMinor = isLight
    ? "rgba(74, 57, 36, 0.055)"
    : "rgba(107, 255, 236, 0.045)";
  const axisColor = isLight ? "#3B2C1B" : "#9AB5B3";
  const titleColor = isLight ? "#241A0F" : "#F4F9F7";
  const subtitleColor = isLight ? "#5E4D38" : "#B5CBC5";
  const emeraldAccent = isLight ? "#0E7A4B" : "#4EE89B";
  const goldAccent = isLight ? "#A86A08" : "#FFD54F";

  const [qTopLeft, qTopRight, qBottomLeft, qBottomRight] = quadrantLabels;

  const renderCoordinateBoard = () => (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: 0,
        boxSizing: "border-box",
        background: boardBg,
        border: `4px solid ${borderOuter}`,
        boxShadow: isLight
          ? "inset 0 0 0 3px #C9B591, 0 8px 0 rgba(59, 44, 27, 0.22)"
          : "inset 0 0 0 3px #284044, 0 10px 26px rgba(0, 0, 0, 0.56)",
        overflow: "hidden",
      }}
    >
      {/* Blueprint two-tier architectural voxel grid */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${gridMajor} 1.5px, transparent 1.5px), linear-gradient(90deg, ${gridMajor} 1.5px, transparent 1.5px), linear-gradient(${gridMinor} 1px, transparent 1px), linear-gradient(90deg, ${gridMinor} 1px, transparent 1px)`,
          backgroundSize: "64px 64px, 64px 64px, 16px 16px, 16px 16px",
          opacity: 0.35 + axisProgress * 0.65,
          pointerEvents: "none",
        }}
      />

      {/* Top-Right Winner Zone Illumination (lush emerald/gold diagonal hatch + corner brackets) */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          width: "50%",
          height: "50%",
          background: isLight
            ? `repeating-linear-gradient(-45deg, rgba(14,122,75,${(0.05 + zoneGlowT * 0.11).toFixed(3)}) 0 14px, rgba(217,155,38,${(0.03 + zoneGlowT * 0.08).toFixed(3)}) 14px 28px)`
            : `repeating-linear-gradient(-45deg, rgba(78,232,155,${(0.05 + zoneGlowT * 0.12).toFixed(3)}) 0 14px, rgba(255,213,79,${(0.03 + zoneGlowT * 0.07).toFixed(3)}) 14px 28px)`,
          borderLeft: `2px dashed ${winnerLocked ? emeraldAccent : "transparent"}`,
          borderBottom: `2px dashed ${winnerLocked ? emeraldAccent : "transparent"}`,
          boxShadow: winnerLocked
            ? isLight
              ? "inset 0 0 42px rgba(14, 122, 75, 0.14)"
              : "inset 0 0 54px rgba(78, 232, 155, 0.22)"
            : "none",
          pointerEvents: "none",
        }}
      >
        {/* Top-Right Winner Zone Gold Corner Bracket */}
        <div
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            width: 28,
            height: 28,
            borderTop: `4px solid ${winnerLocked ? goldAccent : borderMid}`,
            borderRight: `4px solid ${winnerLocked ? goldAccent : borderMid}`,
            opacity: 0.4 + zoneGlowT * 0.6,
          }}
        />
      </div>

      {/* Animated Sweeping X-Axis (Horizontal Center Line) */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 20,
          right: 20,
          top: "50%",
          height: 4,
          transform: "translateY(-50%)",
          pointerEvents: "none",
          zIndex: 2,
        }}
      >
        <div
          style={{
            width: `${(axisProgress * 100).toFixed(1)}%`,
            height: "100%",
            background: axisColor,
            boxShadow: isLight ? "none" : "0 0 10px rgba(154,181,179,0.4)",
            position: "relative",
          }}
        >
          {/* Right pixel arrowhead */}
          {axisProgress > 0.85 && (
            <div
              style={{
                position: "absolute",
                right: -6,
                top: -6,
                width: 0,
                height: 0,
                borderTop: "8px solid transparent",
                borderBottom: "8px solid transparent",
                borderLeft: `12px solid ${axisColor}`,
              }}
            />
          )}
        </div>
      </div>

      {/* Animated Sweeping Y-Axis (Vertical Center Line, bottom -> top) */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 20,
          bottom: 20,
          left: "50%",
          width: 4,
          transform: "translateX(-50%)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          pointerEvents: "none",
          zIndex: 2,
        }}
      >
        <div
          style={{
            width: "100%",
            height: `${(axisProgress * 100).toFixed(1)}%`,
            background: axisColor,
            boxShadow: isLight ? "none" : "0 0 10px rgba(154,181,179,0.4)",
            position: "relative",
          }}
        >
          {/* Top pixel arrowhead */}
          {axisProgress > 0.85 && (
            <div
              style={{
                position: "absolute",
                top: -6,
                left: -6,
                width: 0,
                height: 0,
                borderLeft: "8px solid transparent",
                borderRight: "8px solid transparent",
                borderBottom: `12px solid ${axisColor}`,
              }}
            />
          )}
        </div>
      </div>

      {/* Origin Center Pivot Nut */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 14,
          height: 14,
          transform: "translate(-50%, -50%)",
          background: goldAccent,
          border: `3px solid ${borderOuter}`,
          zIndex: 3,
          opacity: axisProgress,
        }}
      />

      {/* Axis Labels (Y-Axis Top Center, X-Axis Right Center) */}
      <div
        style={{
          position: "absolute",
          top: 14,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 4,
          padding: isPortrait ? "5px 14px" : "4px 12px",
          background: isLight ? "#2E2215" : "#0A1417",
          color: "#FFD54F",
          border: `2px solid ${isLight ? "#8C7351" : "#FFD54F"}`,
          fontFamily: "var(--mc-font-mono)",
          fontSize: isPortrait ? 18 : 15,
          fontWeight: 900,
          letterSpacing: "0.04em",
          whiteSpace: "nowrap",
          opacity: axisProgress,
        }}
      >
        ▲ {yAxisLabel}
      </div>

      <div
        style={{
          position: "absolute",
          right: 16,
          top: "50%",
          transform: "translateY(14px)",
          zIndex: 4,
          padding: isPortrait ? "5px 14px" : "4px 12px",
          background: isLight ? "#2E2215" : "#0A1417",
          color: "#6BFFEC",
          border: `2px solid ${isLight ? "#8C7351" : "#6BFFEC"}`,
          fontFamily: "var(--mc-font-mono)",
          fontSize: isPortrait ? 18 : 15,
          fontWeight: 900,
          letterSpacing: "0.04em",
          whiteSpace: "nowrap",
          opacity: axisProgress,
        }}
      >
        {xAxisLabel} ▶
      </div>

      {/* 4 Corner Quadrant Watermark Pills */}
      {[
        { label: qTopLeft, pos: { top: 14, left: 16 }, isWinnerZone: false },
        { label: qTopRight, pos: { top: 14, right: 16 }, isWinnerZone: true },
        { label: qBottomLeft, pos: { bottom: 14, left: 16 }, isWinnerZone: false },
        { label: qBottomRight, pos: { bottom: 14, right: 16 }, isWinnerZone: false },
      ].map((q, idx) => (
        <div
          key={idx}
          style={{
            position: "absolute",
            ...q.pos,
            zIndex: 3,
            padding: isPortrait ? "6px 14px" : "5px 12px",
            background: q.isWinnerZone
              ? winnerLocked
                ? isLight
                  ? "rgba(14, 122, 75, 0.92)"
                  : "rgba(78, 232, 155, 0.22)"
                : isLight
                  ? "rgba(255, 250, 238, 0.85)"
                  : "rgba(16, 30, 32, 0.82)"
              : isLight
                ? "rgba(255, 250, 238, 0.82)"
                : "rgba(12, 22, 26, 0.78)",
            border: `2px solid ${
              q.isWinnerZone && winnerLocked
                ? emeraldAccent
                : isLight
                  ? "rgba(92,72,46,0.34)"
                  : "rgba(154,181,179,0.28)"
            }`,
            color: q.isWinnerZone
              ? winnerLocked
                ? isLight
                  ? "#FFFFFF"
                  : "#6FF7B4"
                : emeraldAccent
              : subtitleColor,
            fontSize: isPortrait ? 19 : 16,
            fontWeight: 900,
            letterSpacing: "0.02em",
            opacity: 0.25 + axisProgress * 0.75,
            boxShadow:
              q.isWinnerZone && winnerLocked
                ? "0 0 18px rgba(78, 232, 155, 0.35)"
                : "none",
          }}
        >
          {q.isWinnerZone ? `★ ${q.label}` : q.label}
        </div>
      ))}

      {/* Winner Coordinate Guide Crosshairs projecting to X & Y axes */}
      {winnerPoint && winnerLocked && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: 3,
          }}
        >
          <line
            x1={clamp(winnerPoint.x, 12, 88)}
            y1={100 - clamp(winnerPoint.y, 12, 88)}
            x2={clamp(winnerPoint.x, 12, 88)}
            y2={50}
            stroke={emeraldAccent}
            strokeWidth={0.45}
            strokeDasharray="1.4 1.2"
            opacity={0.75 * zoneGlowT}
          />
          <line
            x1={50}
            y1={100 - clamp(winnerPoint.y, 12, 88)}
            x2={clamp(winnerPoint.x, 12, 88)}
            y2={100 - clamp(winnerPoint.y, 12, 88)}
            stroke={emeraldAccent}
            strokeWidth={0.45}
            strokeDasharray="1.4 1.2"
            opacity={0.75 * zoneGlowT}
          />
        </svg>
      )}

      {/* Physical Voxel Token Pins */}
      {points.map((pt, idx) => {
        const cx = clamp(pt.x, 12, 88);
        const cy = clamp(pt.y, 12, 88);
        const topPct = 100 - cy;
        const isWinner = idx === winnerIdx;
        const toneKey =
          pt.tone ??
          (isWinner ? "emerald" : DEFAULT_POINT_TONES[idx % DEFAULT_POINT_TONES.length]);
        const tone = TOKEN_TONES[toneKey];
        const dropF = getDropFrame(pt.id);
        const visible = staticMode || f >= dropF;

        const spring = staticMode
          ? 1
          : visible
            ? evaluateSpring({
                frame: Math.max(0, f - dropF),
                fps,
                damping: isWinner ? 11.5 : 13.5,
                stiffness: isWinner ? 235 : 220,
                mass: 0.75,
              })
            : 0;

        // Vertical plunge from above + subtle hover bob once settled
        const dropY = visible ? (1 - spring) * -46 : -64;
        const pinSize = isWinner
          ? isPortrait
            ? 68
            : 62
          : isPortrait
            ? 56
            : 50;

        // Smart floating nameplate alignment so labels never clip edges or corner watermarks
        const placeLabelBelow = topPct < 24 || isWinner;
        const alignRightEdge = cx > 72;
        const alignLeftEdge = cx < 26;

        const labelTransform = alignRightEdge
          ? "translateX(-82%)"
          : alignLeftEdge
            ? "translateX(-18%)"
            : "translateX(-50%)";

        return (
          <div
            key={pt.id}
            style={{
              position: "absolute",
              left: `${cx.toFixed(1)}%`,
              top: `${topPct.toFixed(1)}%`,
              transform: "translate(-50%, -50%)",
              zIndex: isWinner ? 12 : 7 + idx,
              opacity: visible ? Math.min(1, spring * 1.6) : 0,
              pointerEvents: "none",
            }}
          >
            {/* Winner Radar Target Lock Rings & Corner Reticles */}
            {isWinner && winnerLocked && (
              <>
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    width: pinSize + 36 + radarPulse * 14,
                    height: pinSize + 36 + radarPulse * 14,
                    transform: "translate(-50%, -50%)",
                    border: `3px dashed ${goldAccent}`,
                    opacity: 0.45 + radarPulse * 0.45,
                    boxShadow: `0 0 22px ${tone.glow}`,
                  }}
                />
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    width: pinSize + 18,
                    height: pinSize + 18,
                    transform: "translate(-50%, -50%)",
                    border: `3px solid ${emeraldAccent}`,
                    clipPath:
                      "polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)",
                  }}
                />
                <ParticleBurst
                  triggerKey={`matrix-winner-${pt.id}`}
                  frame={f - winnerLockFrame}
                  fps={fps}
                  staticMode={staticMode}
                  count={22}
                  spread={128}
                  durationFrames={32}
                  particleSize={9}
                  colorPalette={["#4EE89B", "#FFD54F", "#6BFFEC", "#FFFFFF"]}
                />
              </>
            )}

            {/* Contact Ground Shadow on the Coordinate Board */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: pinSize * 0.9,
                height: pinSize * 0.36,
                transform: `translate(-50%, ${Math.round(pinSize * 0.34)}px) scale(${(0.55 + Math.min(1, spring) * 0.45).toFixed(2)})`,
                background: isWinner
                  ? "radial-gradient(ellipse, rgba(78,232,155,0.45) 0%, transparent 72%)"
                  : "radial-gradient(ellipse, rgba(0,0,0,0.42) 0%, transparent 72%)",
              }}
            />

            {/* Voxel Token Plinth */}
            <div
              style={{
                position: "relative",
                width: pinSize,
                height: pinSize,
                transform: `translateY(${dropY.toFixed(1)}px) scale(${(0.76 + spring * 0.24).toFixed(3)})`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: isWinner
                  ? "linear-gradient(180deg, #1E4D38 0%, #0D291D 100%)"
                  : isLight
                    ? "#FFFDF7"
                    : "#162529",
                border: `4px solid ${borderOuter}`,
                boxShadow: isWinner
                  ? `inset 0 0 0 3px #FFD54F, 0 0 24px ${tone.glow}, 0 6px 0 ${borderOuter}`
                  : `inset 0 0 0 3px ${tone.badgeBg}, 0 5px 0 ${borderOuter}`,
                clipPath:
                  "polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px)",
              }}
            >
              <PixelIcon
                name={
                  pt.icon ??
                  DEFAULT_POINT_ICONS[idx % DEFAULT_POINT_ICONS.length]
                }
                size={Math.round(pinSize * 0.62)}
              />
            </div>

            {/* Crisp Floating Nameplate Pill */}
            <div
              style={{
                position: "absolute",
                left: "50%",
                ...(placeLabelBelow
                  ? { top: pinSize + 10 }
                  : { bottom: pinSize + 10 }),
                transform: labelTransform,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                padding: isWinner
                  ? isPortrait
                    ? "6px 14px"
                    : "5px 12px"
                  : isPortrait
                    ? "5px 12px"
                    : "4px 10px",
                background: isWinner
                  ? "#FFD54F"
                  : isLight
                    ? "rgba(255, 252, 244, 0.96)"
                    : "rgba(10, 18, 21, 0.94)",
                border: `3px solid ${isWinner ? "#0A1011" : tone.badgeBg}`,
                boxShadow: isWinner
                  ? "0 4px 0 #0A1011, 0 0 18px rgba(255, 213, 79, 0.5)"
                  : "0 4px 0 rgba(8, 12, 14, 0.55)",
                whiteSpace: "nowrap",
              }}
            >
              <span
                style={{
                  fontSize: isWinner
                    ? isPortrait
                      ? 22
                      : 19
                    : isPortrait
                      ? 20
                      : 17,
                  fontWeight: 900,
                  color: isWinner ? "#151003" : titleColor,
                  lineHeight: 1.15,
                }}
              >
                {isWinner ? `★ ${pt.label}` : pt.label}
              </span>
              {pt.sublabel && (
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: isPortrait ? 14 : 13,
                    fontWeight: 800,
                    color: isWinner
                      ? "#3B2804"
                      : isLight
                        ? tone.accentLight
                        : tone.accentDark,
                    marginTop: 2,
                  }}
                >
                  {pt.sublabel}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: isPortrait ? 18 : 16,
        boxSizing: "border-box",
        ...style,
      }}
    >
      {/* Top Header */}
      <div
        style={{
          flexShrink: 0,
          display: "flex",
          flexDirection: isPortrait ? "column" : "row",
          alignItems: isPortrait ? "stretch" : "center",
          justifyContent: "space-between",
          gap: isPortrait ? 12 : 16,
          padding: isPortrait ? "14px 18px" : "12px 22px",
          background: surfaceBg,
          border: `3px solid ${isLight ? "#4A3924" : "var(--mc-plaque-border)"}`,
          boxShadow: isLight
            ? "inset 2px 2px 0 rgba(255,255,255,0.72), 0 5px 0 rgba(61,46,30,0.22)"
            : "inset 2px 2px 0 rgba(255,255,255,0.08), 0 6px 0 rgba(6,10,12,0.72)",
          boxSizing: "border-box",
          opacity: Math.min(1, headerPop * 1.4),
          transform: `translateY(${((1 - headerPop) * -12).toFixed(1)}px)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
          <div
            style={{
              flexShrink: 0,
              width: isPortrait ? 52 : 46,
              height: isPortrait ? 52 : 46,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: isLight
                ? "rgba(14, 122, 75, 0.12)"
                : "rgba(78, 232, 155, 0.14)",
              border: `2px solid ${emeraldAccent}`,
            }}
          >
            <PixelIcon name="world_compass_gold" size={isPortrait ? 36 : 32} />
          </div>

          <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: isPortrait ? 16 : 14,
                  fontWeight: 900,
                  letterSpacing: "0.08em",
                  padding: "3px 10px",
                  background: isLight ? "#2E2215" : "#0A1214",
                  color: "#6BFFEC",
                  border: "2px solid #6BFFEC",
                }}
              >
                STRATEGY MATRIX
              </span>
              {subtitle && !isPortrait && (
                <span style={{ fontSize: 17, fontWeight: 700, color: subtitleColor }}>
                  {subtitle}
                </span>
              )}
            </div>
            <div
              style={{
                fontSize: isPortrait ? 36 : 30,
                fontWeight: 900,
                color: titleColor,
                lineHeight: 1.15,
                textShadow: isLight ? "none" : "var(--mc-text-shadow-md)",
              }}
            >
              {title}
            </div>
            {subtitle && isPortrait && (
              <div style={{ fontSize: 20, fontWeight: 700, color: subtitleColor }}>
                {subtitle}
              </div>
            )}
          </div>
        </div>

        {/* Right: Verdict Pill (pops when winner locks!) */}
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: isPortrait ? "flex-start" : "flex-end",
          }}
        >
          {winnerLocked ? (
            <div
              style={{
                padding: isPortrait ? "10px 18px" : "9px 18px",
                background: "#FFD54F",
                color: "#151003",
                border: "3px solid #0A1011",
                boxShadow: "0 0 22px rgba(255, 213, 79, 0.48), 3px 4px 0 #0A1011",
                fontSize: isPortrait ? 24 : 21,
                fontWeight: 900,
                transform: `scale(${(0.88 + verdictPop * 0.12).toFixed(3)})`,
                whiteSpace: "nowrap",
              }}
            >
              {verdictBadge}
            </div>
          ) : (
            <div
              style={{
                padding: isPortrait ? "8px 16px" : "8px 16px",
                background: isLight ? "#EFE5CE" : "#0B1518",
                color: subtitleColor,
                border: `2px solid ${borderMid}`,
                fontFamily: "var(--mc-font-mono)",
                fontSize: isPortrait ? 19 : 17,
                fontWeight: 900,
                whiteSpace: "nowrap",
              }}
            >
              PLOTTING · {landedCount}/{points.length}
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {!isPortrait ? (
        /* 16:9: 74% Commanding Coordinate Board + 26% Legend & Winner Takeaway Console */
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: "grid",
            gridTemplateColumns: "minmax(0, 74fr) minmax(0, 26fr)",
            gap: 20,
            alignItems: "stretch",
          }}
        >
          {/* Left 74%: Coordinate Board */}
          <div style={{ minHeight: 0, height: "100%" }}>
            {renderCoordinateBoard()}
          </div>

          {/* Right 26%: Legend & Winner Takeaway Panel */}
          <div
            style={{
              minHeight: 0,
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 14,
            }}
          >
            {/* Token Legend List */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: "flex",
                flexDirection: "column",
                gap: 10,
                padding: "16px 16px",
                boxSizing: "border-box",
                background: surfaceBg,
                border: `4px solid ${borderOuter}`,
                boxShadow: isLight
                  ? "inset 0 0 0 2px #C9B591, 0 6px 0 rgba(59,44,27,0.2)"
                  : "inset 0 0 0 2px #2B4549, 0 6px 0 rgba(6,10,12,0.7)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingBottom: 8,
                  borderBottom: `2px solid ${isLight ? "rgba(92,72,46,0.2)" : "rgba(154,181,179,0.2)"}`,
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 14,
                  fontWeight: 900,
                  color: subtitleColor,
                }}
              >
                <span>TOKEN INDEX</span>
                <span>
                  {landedCount}/{points.length}
                </span>
              </div>

              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-around",
                  gap: 8,
                }}
              >
                {points.map((pt, idx) => {
                  const isWinner = idx === winnerIdx;
                  const landed = staticMode || f >= getDropFrame(pt.id);
                  const toneKey =
                    pt.tone ??
                    (isWinner
                      ? "emerald"
                      : DEFAULT_POINT_TONES[idx % DEFAULT_POINT_TONES.length]);
                  const tone = TOKEN_TONES[toneKey];
                  const accent = isLight ? tone.accentLight : tone.accentDark;

                  return (
                    <div
                      key={pt.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        padding: "9px 11px",
                        background:
                          isWinner && winnerLocked
                            ? isLight
                              ? "rgba(14, 122, 75, 0.14)"
                              : "rgba(78, 232, 155, 0.16)"
                            : isLight
                              ? "rgba(239, 229, 206, 0.72)"
                              : "rgba(8, 16, 19, 0.65)",
                        border: `2px solid ${
                          isWinner && winnerLocked
                            ? emeraldAccent
                            : landed
                              ? tone.badgeBg
                              : "transparent"
                        }`,
                        opacity: landed ? 1 : 0.4,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
                        <PixelIcon
                          name={
                            pt.icon ??
                            DEFAULT_POINT_ICONS[idx % DEFAULT_POINT_ICONS.length]
                          }
                          size={28}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 18,
                              fontWeight: 900,
                              color: isWinner && winnerLocked ? emeraldAccent : titleColor,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {isWinner ? `★ ${pt.label}` : pt.label}
                          </div>
                          {pt.sublabel && (
                            <div
                              style={{
                                fontSize: 13,
                                fontWeight: 700,
                                color: subtitleColor,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {pt.sublabel}
                            </div>
                          )}
                        </div>
                      </div>
                      <span
                        style={{
                          flexShrink: 0,
                          fontFamily: "var(--mc-font-mono)",
                          fontSize: 13,
                          fontWeight: 900,
                          color: accent,
                        }}
                      >
                        {Math.round(pt.x)},{Math.round(pt.y)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Winner Takeaway Plaque */}
            {winnerPoint && (
              <div
                style={{
                  flexShrink: 0,
                  opacity: winnerLocked ? Math.min(1, verdictPop * 1.4) : 0.55,
                  transform: winnerLocked
                    ? `translateY(${((1 - verdictPop) * 10).toFixed(1)}px)`
                    : "none",
                }}
              >
                <GildedOctagonPanel
                  chamfer={12}
                  marquee={winnerLocked}
                  crownGems={winnerLocked}
                  staticMode={staticMode}
                  accentColor="#4EE89B"
                  padding="16px 18px"
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "var(--mc-font-mono)",
                          fontSize: 13,
                          fontWeight: 900,
                          color: goldAccent,
                          letterSpacing: "0.06em",
                        }}
                      >
                        WINNER ZONE
                      </span>
                      <span
                        style={{
                          fontFamily: "var(--mc-font-mono)",
                          fontSize: 13,
                          fontWeight: 900,
                          padding: "2px 8px",
                          background: "#4EE89B",
                          color: "#052214",
                          border: "2px solid #0A1011",
                        }}
                      >
                        {qTopRight}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <PixelIcon
                        name={winnerPoint.icon ?? "badge_crown_royal"}
                        size={36}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 22,
                            fontWeight: 900,
                            color: titleColor,
                            lineHeight: 1.15,
                          }}
                        >
                          {winnerPoint.label}
                        </div>
                        {winnerPoint.sublabel && (
                          <div
                            style={{
                              fontSize: 15,
                              fontWeight: 800,
                              color: emeraldAccent,
                              marginTop: 2,
                            }}
                          >
                            {winnerPoint.sublabel}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </GildedOctagonPanel>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* 9:16: Tall Square-ish Coordinate Board on Top (~760px) + Compact 2-Column Token Summary Dock Below */
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          {/* Top Tall Coordinate Board */}
          <div style={{ flex: "1 1 740px", minHeight: 620, maxHeight: 820 }}>
            {renderCoordinateBoard()}
          </div>

          {/* Bottom Compact 2-Column Token Summary Dock */}
          <div
            style={{
              flexShrink: 0,
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: 12,
            }}
          >
            {points.map((pt, idx) => {
              const isWinner = idx === winnerIdx;
              const landed = staticMode || f >= getDropFrame(pt.id);
              const toneKey =
                pt.tone ??
                (isWinner
                  ? "emerald"
                  : DEFAULT_POINT_TONES[idx % DEFAULT_POINT_TONES.length]);
              const tone = TOKEN_TONES[toneKey];
              const accent = isLight ? tone.accentLight : tone.accentDark;
              const spanFull = isWinner && points.length % 2 === 1;

              return (
                <div
                  key={pt.id}
                  style={{
                    gridColumn: spanFull ? "1 / -1" : undefined,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: isWinner ? "14px 18px" : "12px 14px",
                    background:
                      isWinner && winnerLocked
                        ? isLight
                          ? "rgba(254, 247, 224, 0.98)"
                          : "rgba(18, 44, 34, 0.96)"
                        : surfaceBg,
                    border: `3px solid ${
                      isWinner && winnerLocked
                        ? "#FFD54F"
                        : landed
                          ? tone.badgeBg
                          : borderMid
                    }`,
                    boxShadow:
                      isWinner && winnerLocked
                        ? "0 0 18px rgba(78, 232, 155, 0.35), 0 4px 0 #0A1011"
                        : "0 4px 0 rgba(8, 12, 14, 0.4)",
                    opacity: landed ? 1 : 0.42,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                    <PixelIcon
                      name={
                        pt.icon ??
                        DEFAULT_POINT_ICONS[idx % DEFAULT_POINT_ICONS.length]
                      }
                      size={isWinner ? 40 : 34}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: isWinner ? 25 : 22,
                          fontWeight: 900,
                          color: isWinner && winnerLocked ? emeraldAccent : titleColor,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {isWinner ? `★ ${pt.label}` : pt.label}
                      </div>
                      {pt.sublabel && (
                        <div
                          style={{
                            fontSize: 17,
                            fontWeight: 700,
                            color: subtitleColor,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {pt.sublabel}
                        </div>
                      )}
                    </div>
                  </div>
                  <span
                    style={{
                      flexShrink: 0,
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 17,
                      fontWeight: 900,
                      padding: "4px 9px",
                      background: isWinner && winnerLocked ? "#FFD54F" : isLight ? "#EFE5CE" : "#0A1417",
                      color: isWinner && winnerLocked ? "#151003" : accent,
                      border: `2px solid ${borderOuter}`,
                    }}
                  >
                    {isWinner && winnerLocked
                      ? qTopRight
                      : `${Math.round(pt.x)},${Math.round(pt.y)}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
