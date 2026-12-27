import React from "react";
import {
  PixelIcon,
  easeInOutQuad,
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

export type FlywheelNodeTone =
  | "emerald"
  | "gold"
  | "diamond"
  | "amethyst"
  | "redstone";

export interface FlywheelNode {
  id: string;
  step: string;
  label: string;
  detail: string;
  icon?: CustomIconName;
  tone?: FlywheelNodeTone;
}

export interface CausalFlywheelSceneProps
  extends MotionTimelineProps,
    McBaseProps {
  title: string;
  subtitle?: string;
  coreTitle: string;
  coreMetric: string;
  coreIcon?: CustomIconName;
  nodes: FlywheelNode[];
  loopBadge?: string;
}

interface ToneSpec {
  accentDark: string;
  accentLight: string;
  badgeBg: string;
  badgeText: string;
  glow: string;
  softBgDark: string;
  softBgLight: string;
  borderDark: string;
  borderLight: string;
}

const TONE_MAP: Record<FlywheelNodeTone, ToneSpec> = {
  emerald: {
    accentDark: "#4EE89B",
    accentLight: "#0D7A49",
    badgeBg: "#4EE89B",
    badgeText: "#052214",
    glow: "rgba(78, 232, 155, 0.44)",
    softBgDark: "rgba(18, 42, 33, 0.94)",
    softBgLight: "rgba(234, 249, 240, 0.96)",
    borderDark: "#2E8A5E",
    borderLight: "#168052",
  },
  gold: {
    accentDark: "#FFD54F",
    accentLight: "#9F6506",
    badgeBg: "#FFD54F",
    badgeText: "#1F1402",
    glow: "rgba(255, 213, 79, 0.44)",
    softBgDark: "rgba(42, 34, 18, 0.94)",
    softBgLight: "rgba(254, 247, 226, 0.97)",
    borderDark: "#B58720",
    borderLight: "#B8780E",
  },
  diamond: {
    accentDark: "#6BFFEC",
    accentLight: "#0C6E7C",
    badgeBg: "#6BFFEC",
    badgeText: "#042024",
    glow: "rgba(107, 255, 236, 0.42)",
    softBgDark: "rgba(16, 39, 44, 0.94)",
    softBgLight: "rgba(232, 248, 250, 0.97)",
    borderDark: "#2A8C96",
    borderLight: "#127A89",
  },
  amethyst: {
    accentDark: "#C59BFF",
    accentLight: "#6535B8",
    badgeBg: "#C59BFF",
    badgeText: "#170A2B",
    glow: "rgba(197, 155, 255, 0.44)",
    softBgDark: "rgba(35, 24, 54, 0.94)",
    softBgLight: "rgba(244, 238, 255, 0.97)",
    borderDark: "#7F53C9",
    borderLight: "#6D3DC2",
  },
  redstone: {
    accentDark: "#FF7875",
    accentLight: "#B62B29",
    badgeBg: "#EF5350",
    badgeText: "#FFFFFF",
    glow: "rgba(239, 83, 80, 0.44)",
    softBgDark: "rgba(48, 20, 22, 0.94)",
    softBgLight: "rgba(254, 238, 238, 0.97)",
    borderDark: "#B83B39",
    borderLight: "#C23331",
  },
};

const DEFAULT_TONES: readonly FlywheelNodeTone[] = [
  "diamond",
  "gold",
  "emerald",
  "amethyst",
];

const DEFAULT_ICONS: readonly CustomIconName[] = [
  "site_bolt_fast",
  "site_chart_growth",
  "craft_emerald_gem",
  "site_globe_network",
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function parseMetricTarget(raw: string): {
  target: number;
  suffix: string;
  isNumeric: boolean;
} {
  const m = raw.trim().match(/^([0-9]+(?:\.[0-9]+)?)\s*(×|x|X|%|倍)?$/);
  if (!m) {
    return { target: 3.8, suffix: "×", isNumeric: false };
  }
  const parsed = Number.parseFloat(m[1]);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { target: 3.8, suffix: "×", isNumeric: false };
  }
  return {
    target: parsed,
    suffix: m[2] === "x" || m[2] === "X" ? "×" : (m[2] ?? "×"),
    isNumeric: true,
  };
}

/**
 * Generates crisp stepped-pixel octagonal gear path (12 blocky mechanical teeth)
 * centered at (cx, cy).
 */
function buildPixelGearPath(
  cx: number,
  cy: number,
  teeth: number,
  outerR: number,
  innerR: number
): string {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.24;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.7;
    const p = (r: number, a: number) =>
      `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
    pts.push(
      `${i === 0 ? "M" : "L"}${p(innerR, a0)}`,
      `L${p(innerR, a1)}`,
      `L${p(outerR, a2)}`,
      `L${p(outerR, a3)}`,
      `L${p(innerR, a4)}`
    );
  }
  return `${pts.join(" ")} Z`;
}

/**
 * Museum-grade Causal Flywheel & Positive Feedback Loop Explainer Scene.
 * Designed for business models, economics, growth loops, habit cycles, and systems thinking.
 * Supports true full-height 16:9 AND native vertical 9:16 layouts, dual light/dark themes,
 * and 100% deterministic (frame, fps) animation.
 */
export const CausalFlywheelScene: React.FC<CausalFlywheelSceneProps> = ({
  title,
  subtitle,
  coreTitle,
  coreMetric,
  coreIcon = "dev_ai_spark_core",
  nodes,
  loopBadge = "正向复利闭环 · 持续加速",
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

  // Normalize to 4 clockwise nodes (gracefully handles any input length <= 4 or > 4)
  const slotNodes: FlywheelNode[] = Array.from({ length: 4 }, (_, i) => {
    const src = nodes[i];
    if (src) return src;
    return {
      id: `slot-${i + 1}`,
      step: `0${i + 1}`,
      label: `环节 ${i + 1}`,
      detail: "正向因果驱动输入",
      icon: DEFAULT_ICONS[i],
      tone: DEFAULT_TONES[i],
    };
  });

  // Deterministic timeline (14f stagger per node, loop closes at frame 68)
  const firstNodeFrame = 8;
  const stagger = 14;
  const nodeIgniteFrames = [
    firstNodeFrame,
    firstNodeFrame + stagger,
    firstNodeFrame + stagger * 2,
    firstNodeFrame + stagger * 3,
  ];
  const loopCloseFrame = nodeIgniteFrames[3] + 18; // frame 68

  const activeNodeCount = staticMode
    ? 4
    : nodeIgniteFrames.filter((nf) => f >= nf).length;
  const loopClosed = staticMode || f >= loopCloseFrame;
  const loopSurgeT = staticMode
    ? 1
    : loopClosed
      ? easeOutCubic(clamp01((f - loopCloseFrame) / 18))
      : 0;

  // Pure deterministic accelerating angular displacement (monotonically accelerating!)
  const sec = Math.max(0, f) / Math.max(1, fps);
  const accelRamp = Math.min(sec, 2.4);
  const postCloseSec = Math.max(0, sec - 2.4);
  const outerGearDeg = staticMode
    ? 22.5
    : sec * 24 + accelRamp * accelRamp * 22 + postCloseSec * 124;
  const innerGearDeg = -outerGearDeg * 1.48;

  // Live RPM & Compound Multiplier telemetry
  const metricInfo = parseMetricTarget(coreMetric);
  const accelProgress = staticMode
    ? 1
    : easeInOutQuad(clamp01((f - firstNodeFrame) / (loopCloseFrame + 10 - firstNodeFrame)));
  const liveMultiplier = 1.0 + (metricInfo.target - 1.0) * accelProgress;
  const liveRpm = Math.round(58 + 262 * accelProgress);

  const headerPop = staticMode
    ? 1
    : evaluateSpring({
        frame: Math.max(0, f - 1),
        fps,
        damping: 16,
        stiffness: 220,
        mass: 0.72,
      });

  const badgePop = staticMode
    ? 1
    : loopClosed
      ? evaluateSpring({
          frame: Math.max(0, f - loopCloseFrame),
          fps,
          damping: 12,
          stiffness: 240,
          mass: 0.7,
        })
      : 0;

  const corePulse = staticMode
    ? 0.55
    : 0.5 + 0.5 * Math.sin(sec * (loopClosed ? 6.5 : 3.2));

  // Theme-adaptive color tokens
  const surfaceBg = isLight ? "rgba(252, 247, 236, 0.94)" : "rgba(13, 21, 24, 0.88)";
  const surfaceBorder = isLight ? "#4A3924" : "var(--mc-plaque-border)";
  const surfaceInset = isLight
    ? "inset 2px 2px 0 rgba(255,255,255,0.72), 0 5px 0 rgba(61,46,30,0.22)"
    : "inset 2px 2px 0 rgba(255,255,255,0.08), 0 6px 0 rgba(6,10,12,0.72)";
  const titleColor = isLight ? "#241A0F" : "#F4F9F7";
  const subtitleColor = isLight ? "#5E4D38" : "#B5CBC5";
  const mutedTrack = isLight ? "rgba(92, 72, 46, 0.2)" : "rgba(154, 181, 179, 0.2)";
  const surgePrimary = isLight ? "#0E7F4E" : "#4EE89B";
  const surgeGold = isLight ? "#B57609" : "#FFD54F";
  const gearOuterFill = isLight ? "#4F3F2B" : "#1C2D31";
  const gearOuterStroke = isLight ? "#2A1F12" : "#070D0F";
  const gearToothHighlight = isLight ? "#C7963B" : "#466262";
  const gearInnerFill = isLight ? "#3B2E1E" : "#121E22";

  // Conduit progress between consecutive nodes: 0->1, 1->2, 2->3, 3->0
  const conduitProgress = [0, 1, 2, 3].map((i) => {
    if (staticMode) return 1;
    const startF = nodeIgniteFrames[i] + 6;
    const endF = i < 3 ? nodeIgniteFrames[i + 1] : loopCloseFrame;
    return easeOutCubic(clamp01((f - startF) / Math.max(1, endF - startF)));
  });

  // Traveling energy packet normalized position along each conduit (continuous loop once active)
  const packetPhase = (i: number) => {
    if (staticMode) return 0.56;
    if (conduitProgress[i] <= 0.02) return -1;
    if (conduitProgress[i] < 1) return conduitProgress[i];
    const speed = loopClosed ? 1.15 : 0.58;
    return ((sec * speed + i * 0.25) % 1 + 1) % 1;
  };

  // Precomputed gear SVG paths (size 300 in 16:9, 240 in 9:16 — rendered in 300x300 viewBox)
  const outerGearPath = buildPixelGearPath(150, 150, 12, 144, 118);
  const innerGearPath = buildPixelGearPath(150, 150, 8, 96, 80);

  const renderNodeCard = (
    node: FlywheelNode,
    idx: number,
    compact = false
  ) => {
    const toneKey = node.tone ?? DEFAULT_TONES[idx % DEFAULT_TONES.length];
    const tone = TONE_MAP[toneKey];
    const igniteF = nodeIgniteFrames[idx];
    const ignited = staticMode || f >= igniteF;
    const pop = staticMode
      ? 1
      : ignited
        ? evaluateSpring({
            frame: Math.max(0, f - igniteF),
            fps,
            damping: 13.5,
            stiffness: 225,
            mass: 0.72,
          })
        : 0;

    const accent = isLight ? tone.accentLight : tone.accentDark;
    const cardBg = ignited
      ? isLight
        ? tone.softBgLight
        : tone.softBgDark
      : isLight
        ? "rgba(244, 237, 223, 0.72)"
        : "rgba(18, 27, 30, 0.64)";
    const activeBorder = loopClosed
      ? surgePrimary
      : ignited
        ? isLight
          ? tone.borderLight
          : tone.borderDark
        : isLight
          ? "rgba(92, 72, 46, 0.34)"
          : "rgba(154, 181, 179, 0.26)";
    const outerFrame = isLight ? "#2E2215" : "#080E10";
    const cardTitleColor = isLight ? "#22180E" : "#F4F9F7";
    const cardDetailColor = isLight ? "#4E3E2B" : "#C7DAD4";

    const notchClip =
      "polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)";

    return (
      <div
        key={node.id}
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          opacity: ignited ? 0.2 + 0.8 * Math.min(1, pop * 1.35) : 0.44,
          transform: `translateY(${((1 - pop) * (ignited ? 14 : 6)).toFixed(1)}px) scale(${(0.95 + pop * 0.05).toFixed(3)})`,
          zIndex: 4,
        }}
      >
        <div
          style={{
            position: "relative",
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: compact ? 8 : isPortrait ? 10 : 12,
            padding: compact
              ? "14px 14px"
              : isPortrait
                ? "16px 20px"
                : "18px 22px",
            boxSizing: "border-box",
            background: cardBg,
            clipPath: notchClip,
            border: `4px solid ${outerFrame}`,
            boxShadow: ignited
              ? `inset 0 0 0 3px ${activeBorder}, 0 0 ${loopClosed ? 26 : 16}px ${loopClosed ? "rgba(78,232,155,0.34)" : tone.glow}`
              : `inset 0 0 0 2px ${activeBorder}`,
          }}
        >
          {/* Top corner rivets */}
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              top: 7,
              left: 7,
              width: 6,
              height: 6,
              background: ignited ? accent : mutedTrack,
            }}
          />
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              top: 7,
              right: 7,
              width: 6,
              height: 6,
              background: ignited ? accent : mutedTrack,
            }}
          />

          {/* Top Row: Step Pill + Icon + Live Ignition Chip */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: compact ? 8 : 12, minWidth: 0 }}>
              <span
                style={{
                  flexShrink: 0,
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: compact ? 16 : isPortrait ? 20 : 18,
                  fontWeight: 900,
                  padding: compact ? "3px 8px" : "4px 11px",
                  background: ignited ? tone.badgeBg : mutedTrack,
                  color: ignited ? tone.badgeText : cardDetailColor,
                  border: `2px solid ${outerFrame}`,
                  letterSpacing: "0.04em",
                }}
              >
                {node.step}
              </span>
              <div
                style={{
                  flexShrink: 0,
                  width: compact ? 42 : isPortrait ? 50 : 48,
                  height: compact ? 42 : isPortrait ? 50 : 48,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: isLight
                    ? "rgba(61, 46, 30, 0.08)"
                    : "rgba(6, 12, 14, 0.72)",
                  border: `2px solid ${activeBorder}`,
                }}
              >
                <PixelIcon
                  name={node.icon ?? DEFAULT_ICONS[idx % DEFAULT_ICONS.length]}
                  size={compact ? 30 : isPortrait ? 36 : 34}
                />
              </div>
              {!compact && (
                <div
                  style={{
                    fontSize: isPortrait ? 28 : 26,
                    fontWeight: 900,
                    color: cardTitleColor,
                    lineHeight: 1.2,
                    letterSpacing: "0.01em",
                  }}
                >
                  {node.label}
                </div>
              )}
            </div>

            <span
              style={{
                flexShrink: 0,
                fontFamily: "var(--mc-font-mono)",
                fontSize: compact ? 13 : 15,
                fontWeight: 900,
                padding: compact ? "3px 7px" : "4px 10px",
                background: loopClosed
                  ? isLight
                    ? "rgba(14, 127, 78, 0.14)"
                    : "rgba(78, 232, 155, 0.18)"
                  : ignited
                    ? isLight
                      ? "rgba(181, 118, 9, 0.14)"
                      : "rgba(255, 213, 79, 0.15)"
                    : "transparent",
                color: loopClosed ? surgePrimary : ignited ? accent : cardDetailColor,
                border: `2px solid ${loopClosed ? surgePrimary : ignited ? activeBorder : mutedTrack}`,
              }}
            >
              {loopClosed ? "⚡ SURGE" : ignited ? "● ON" : "○ IDLE"}
            </span>
          </div>

          {compact && (
            <div
              style={{
                fontSize: 24,
                fontWeight: 900,
                color: cardTitleColor,
                lineHeight: 1.2,
              }}
            >
              {node.label}
            </div>
          )}

          {/* Detail Copy */}
          <div
            style={{
              fontSize: compact ? 19 : isPortrait ? 22 : 20,
              fontWeight: 700,
              lineHeight: 1.42,
              color: cardDetailColor,
              flex: 1,
              display: "flex",
              alignItems: "center",
            }}
          >
            {node.detail}
          </div>

          {/* Bottom Energy Flux Meter */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              paddingTop: 6,
              borderTop: `2px dashed ${isLight ? "rgba(92,72,46,0.22)" : "rgba(154,181,179,0.18)"}`,
            }}
          >
            <div
              style={{
                flex: 1,
                display: "grid",
                gridTemplateColumns: "repeat(8, 1fr)",
                gap: 4,
              }}
            >
              {Array.from({ length: 8 }, (_, seg) => {
                const segFill = loopClosed
                  ? 8
                  : ignited
                    ? Math.max(3, Math.round(conduitProgress[idx] * 8))
                    : 0;
                const lit = seg < segFill;
                return (
                  <span
                    key={seg}
                    style={{
                      height: compact ? 7 : 9,
                      background: lit
                        ? loopClosed
                          ? surgePrimary
                          : accent
                        : mutedTrack,
                      border: `1px solid ${outerFrame}`,
                    }}
                  />
                );
              })}
            </div>
            <span
              style={{
                fontFamily: "var(--mc-font-mono)",
                fontSize: compact ? 13 : 14,
                fontWeight: 900,
                color: loopClosed ? surgePrimary : accent,
              }}
            >
              {idx < 3 ? `→ 0${idx + 2}` : "↺ 01"}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderCentralReactor = (gearSize: number) => {
    const corePlaqueSize = Math.round(gearSize * 0.56);
    return (
      <div
        style={{
          position: "relative",
          width: gearSize,
          height: gearSize,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 6,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Ambient radial surge glow behind the flywheel */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: -26,
            borderRadius: "50%",
            background: loopClosed
              ? `radial-gradient(circle, rgba(78,232,155,${(0.32 + corePulse * 0.16).toFixed(2)}) 0%, rgba(255,213,79,0.16) 46%, transparent 72%)`
              : `radial-gradient(circle, rgba(255,213,79,${(0.14 + activeNodeCount * 0.05).toFixed(2)}) 0%, transparent 70%)`,
            pointerEvents: "none",
          }}
        />

        {/* Rotating Mechanical Voxel Flywheel Gear SVG */}
        <svg
          width={gearSize}
          height={gearSize}
          viewBox="0 0 300 300"
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            overflow: "visible",
            filter: isLight
              ? "drop-shadow(0 8px 14px rgba(48, 34, 16, 0.28))"
              : "drop-shadow(0 12px 22px rgba(0, 0, 0, 0.62))",
          }}
        >
          {/* Outer segmented charging halo (4 quadrant arcs matching the 4 nodes) */}
          {[0, 1, 2, 3].map((q) => {
            const qIgnited = staticMode || f >= nodeIgniteFrames[q];
            const startAngle = -135 + q * 90;
            const endAngle = startAngle + 76;
            const rad = (deg: number) => (deg * Math.PI) / 180;
            const r = 156;
            const x1 = 150 + r * Math.cos(rad(startAngle));
            const y1 = 150 + r * Math.sin(rad(startAngle));
            const x2 = 150 + r * Math.cos(rad(endAngle));
            const y2 = 150 + r * Math.sin(rad(endAngle));
            const arcColor = loopClosed
              ? surgePrimary
              : qIgnited
                ? surgeGold
                : mutedTrack;
            return (
              <path
                key={q}
                d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`}
                fill="none"
                stroke={arcColor}
                strokeWidth={qIgnited ? 7 : 4}
                strokeLinecap="square"
                opacity={qIgnited ? 0.95 : 0.45}
              />
            );
          })}

          {/* Primary 12-tooth Stepped Pixel Gear (accelerating clockwise) */}
          <g transform={`rotate(${outerGearDeg.toFixed(2)} 150 150)`}>
            <path
              d={outerGearPath}
              fill={gearOuterFill}
              stroke={gearOuterStroke}
              strokeWidth={5}
              strokeLinejoin="miter"
            />
            {/* Metallic inner bevel track */}
            <circle
              cx={150}
              cy={150}
              r={106}
              fill="none"
              stroke={loopClosed ? surgePrimary : gearToothHighlight}
              strokeWidth={4}
              strokeDasharray="16 8"
            />
            {/* 8 Mechanical Voxel Rivets around gear rim */}
            {Array.from({ length: 8 }, (_, rIdx) => {
              const a = (rIdx * Math.PI) / 4;
              const rx = 150 + Math.cos(a) * 110;
              const ry = 150 + Math.sin(a) * 110;
              return (
                <rect
                  key={rIdx}
                  x={rx - 5}
                  y={ry - 5}
                  width={10}
                  height={10}
                  fill={loopClosed ? "#FFD54F" : gearToothHighlight}
                  stroke={gearOuterStroke}
                  strokeWidth={2}
                />
              );
            })}
          </g>

          {/* Counter-Rotating Inner Ratchet Gear */}
          <g transform={`rotate(${innerGearDeg.toFixed(2)} 150 150)`}>
            <path
              d={innerGearPath}
              fill={gearInnerFill}
              stroke={loopClosed ? surgeGold : gearToothHighlight}
              strokeWidth={3.5}
            />
            <circle
              cx={150}
              cy={150}
              r={68}
              fill="none"
              stroke={loopClosed ? surgePrimary : surgeGold}
              strokeWidth={2.5}
              strokeDasharray="8 6"
              opacity={0.75}
            />
          </g>
        </svg>

        {/* Stationary Elevated Core Plaque (translateZ(24px)) */}
        <div
          style={{
            position: "relative",
            width: corePlaqueSize,
            height: corePlaqueSize,
            transform: `translateZ(24px) scale(${(1 + loopSurgeT * 0.04 + corePulse * 0.015).toFixed(3)})`,
            zIndex: 8,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <GildedOctagonPanel
            chamfer={16}
            marquee={loopClosed}
            crownGems={loopClosed}
            staticMode={staticMode}
            accentColor={loopClosed ? "#4EE89B" : "#FFD54F"}
            width={corePlaqueSize}
            height={corePlaqueSize}
            padding={isPortrait ? "10px 8px" : "14px 12px"}
            style={{
              boxSizing: "border-box",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                flex: 1,
                width: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                gap: isPortrait ? 4 : 6,
              }}
            >
              <PixelIcon name={coreIcon} size={isPortrait ? 40 : 50} />
              <div
                style={{
                  fontFamily: "var(--mc-font-numeral)",
                  fontVariantNumeric: "tabular-nums",
                  fontSize: isPortrait ? 26 : 32,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  color: loopClosed ? surgePrimary : surgeGold,
                  textShadow: isLight
                    ? "none"
                    : "0 0 14px rgba(78, 232, 155, 0.45), 2px 2px 0 #071011",
                }}
              >
                {coreMetric}
              </div>
              <div
                style={{
                  fontSize: isPortrait ? 15 : 17,
                  fontWeight: 900,
                  color: titleColor,
                  lineHeight: 1.15,
                  maxWidth: "92%",
                }}
              >
                {coreTitle}
              </div>
            </div>
          </GildedOctagonPanel>
        </div>

        {/* Loop Closure Particle Burst Celebration */}
        {loopClosed && (
          <ParticleBurst
            triggerKey={`flywheel-surge-${title}`}
            frame={f - loopCloseFrame}
            fps={fps}
            staticMode={staticMode}
            count={24}
            spread={gearSize * 0.62}
            durationFrames={34}
            particleSize={9}
            colorPalette={["#4EE89B", "#FFD54F", "#6BFFEC", "#FFFFFF"]}
          />
        )}
      </div>
    );
  };

  // SVG Conduits for 16:9 (viewBox 1000 x 560) and 9:16 (viewBox 900 x 800)
  const renderLandscapeConduits = () => {
    // 4 clockwise bridge paths around the 340px center reactor opening:
    // 0->1 (top left to top right), 1->2 (right down), 2->3 (bottom right to bottom left), 3->0 (left up)
    const bridges = [
      { x1: 375, y1: 120, x2: 625, y2: 120, arrow: "612,110 628,120 612,130" },
      { x1: 790, y1: 245, x2: 790, y2: 315, arrow: "780,302 790,318 800,302" },
      { x1: 625, y1: 440, x2: 375, y2: 440, arrow: "388,430 372,440 388,450" },
      { x1: 210, y1: 315, x2: 210, y2: 245, arrow: "200,258 210,242 220,258" },
    ];
    // 4 radial feeder spokes pointing into central reactor at (500, 280)
    const spokes = [
      { x1: 350, y1: 185, x2: 430, y2: 235 },
      { x1: 650, y1: 185, x2: 570, y2: 235 },
      { x1: 650, y1: 375, x2: 570, y2: 325 },
      { x1: 350, y1: 375, x2: 430, y2: 325 },
    ];

    return (
      <svg
        viewBox="0 0 1000 560"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          zIndex: 2,
          overflow: "visible",
        }}
      >
        {/* Outer clockwise conduit tracks + live energized beams + traveling pixel energy packets */}
        {bridges.map((b, idx) => {
          const p = conduitProgress[idx];
          const pkt = packetPhase(idx);
          const tone = TONE_MAP[slotNodes[idx].tone ?? DEFAULT_TONES[idx]];
          const beamColor = loopClosed
            ? surgePrimary
            : isLight
              ? tone.accentLight
              : tone.accentDark;
          const cx = b.x1 + (b.x2 - b.x1) * p;
          const cy = b.y1 + (b.y2 - b.y1) * p;
          const px = b.x1 + (b.x2 - b.x1) * pkt;
          const py = b.y1 + (b.y2 - b.y1) * pkt;
          return (
            <g key={idx}>
              {/* Base recessed conduit rail */}
              <line
                x1={b.x1}
                y1={b.y1}
                x2={b.x2}
                y2={b.y2}
                stroke={isLight ? "#2E2215" : "#070D0F"}
                strokeWidth={14}
                strokeLinecap="square"
              />
              <line
                x1={b.x1}
                y1={b.y1}
                x2={b.x2}
                y2={b.y2}
                stroke={mutedTrack}
                strokeWidth={8}
                strokeLinecap="square"
              />
              {/* Active energy fill */}
              {p > 0.01 && (
                <line
                  x1={b.x1}
                  y1={b.y1}
                  x2={cx}
                  y2={cy}
                  stroke={beamColor}
                  strokeWidth={8}
                  strokeLinecap="square"
                />
              )}
              {/* Directional pixel arrowhead */}
              <polygon
                points={b.arrow}
                fill={p >= 0.92 ? beamColor : mutedTrack}
                stroke={isLight ? "#2E2215" : "#070D0F"}
                strokeWidth={2}
              />
              {/* Traveling glowing pixel energy packet */}
              {pkt >= 0 && (
                <rect
                  x={px - 8}
                  y={py - 8}
                  width={16}
                  height={16}
                  fill="#FFFFFF"
                  stroke={beamColor}
                  strokeWidth={4}
                />
              )}
            </g>
          );
        })}

        {/* Radial power spokes feeding the central flywheel core */}
        {spokes.map((s, idx) => {
          const lit = staticMode || f >= nodeIgniteFrames[idx];
          const tone = TONE_MAP[slotNodes[idx].tone ?? DEFAULT_TONES[idx]];
          const col = loopClosed
            ? surgeGold
            : isLight
              ? tone.accentLight
              : tone.accentDark;
          return (
            <line
              key={idx}
              x1={s.x1}
              y1={s.y1}
              x2={s.x2}
              y2={s.y2}
              stroke={lit ? col : mutedTrack}
              strokeWidth={lit ? 5 : 3}
              strokeDasharray="10 8"
              opacity={lit ? 0.88 : 0.35}
            />
          );
        })}
      </svg>
    );
  };

  const renderPortraitConduits = () => {
    // Clockwise diamond perimeter connecting Top (Node 1) -> Right (Node 2) -> Bottom (Node 3) -> Left (Node 4) -> Top (Node 1)
    const bridges = [
      { x1: 680, y1: 185, x2: 755, y2: 265, arrow: "742,262 760,270 755,250" },
      { x1: 755, y1: 535, x2: 680, y2: 615, arrow: "692,616 674,620 682,602" },
      { x1: 220, y1: 615, x2: 145, y2: 535, arrow: "158,538 140,530 146,550" },
      { x1: 145, y1: 265, x2: 220, y2: 185, arrow: "208,184 226,180 218,198" },
    ];
    return (
      <svg
        viewBox="0 0 900 800"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          zIndex: 2,
          overflow: "visible",
        }}
      >
        {bridges.map((b, idx) => {
          const p = conduitProgress[idx];
          const pkt = packetPhase(idx);
          const tone = TONE_MAP[slotNodes[idx].tone ?? DEFAULT_TONES[idx]];
          const beamColor = loopClosed
            ? surgePrimary
            : isLight
              ? tone.accentLight
              : tone.accentDark;
          const cx = b.x1 + (b.x2 - b.x1) * p;
          const cy = b.y1 + (b.y2 - b.y1) * p;
          const px = b.x1 + (b.x2 - b.x1) * pkt;
          const py = b.y1 + (b.y2 - b.y1) * pkt;
          return (
            <g key={idx}>
              <line
                x1={b.x1}
                y1={b.y1}
                x2={b.x2}
                y2={b.y2}
                stroke={isLight ? "#2E2215" : "#070D0F"}
                strokeWidth={14}
              />
              <line
                x1={b.x1}
                y1={b.y1}
                x2={b.x2}
                y2={b.y2}
                stroke={mutedTrack}
                strokeWidth={8}
              />
              {p > 0.01 && (
                <line
                  x1={b.x1}
                  y1={b.y1}
                  x2={cx}
                  y2={cy}
                  stroke={beamColor}
                  strokeWidth={8}
                />
              )}
              <polygon
                points={b.arrow}
                fill={p >= 0.9 ? beamColor : mutedTrack}
                stroke={isLight ? "#2E2215" : "#070D0F"}
                strokeWidth={2}
              />
              {pkt >= 0 && (
                <rect
                  x={px - 8}
                  y={py - 8}
                  width={16}
                  height={16}
                  fill="#FFFFFF"
                  stroke={beamColor}
                  strokeWidth={4}
                />
              )}
            </g>
          );
        })}
      </svg>
    );
  };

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
      {/* Top Header Bar */}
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
          border: `3px solid ${surfaceBorder}`,
          boxShadow: surfaceInset,
          boxSizing: "border-box",
          opacity: Math.min(1, headerPop * 1.4),
          transform: `translateY(${((1 - headerPop) * -12).toFixed(1)}px)`,
        }}
      >
        {/* Left: Badge + Title */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
          <div
            style={{
              flexShrink: 0,
              width: isPortrait ? 52 : 46,
              height: isPortrait ? 52 : 46,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: isLight ? "rgba(181, 118, 9, 0.14)" : "rgba(255, 213, 79, 0.14)",
              border: `2px solid ${surgeGold}`,
            }}
          >
            <PixelIcon name="site_gear_settings" size={isPortrait ? 36 : 32} />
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
                  color: "#FFD54F",
                  border: "2px solid #FFD54F",
                }}
              >
                CAUSAL FLYWHEEL
              </span>
              {subtitle && !isPortrait && (
                <span
                  style={{
                    fontSize: 17,
                    fontWeight: 700,
                    color: subtitleColor,
                  }}
                >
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

        {/* Right: Live Accelerating Multiplier & RPM Telemetry */}
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: isPortrait ? "space-between" : "flex-end",
            gap: 12,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: isPortrait ? "8px 14px" : "8px 16px",
              background: isLight ? "#EFE5CE" : "#091114",
              border: `2px solid ${loopClosed ? surgePrimary : surfaceBorder}`,
            }}
          >
            <span
              style={{
                fontFamily: "var(--mc-font-mono)",
                fontSize: isPortrait ? 16 : 14,
                fontWeight: 800,
                color: subtitleColor,
              }}
            >
              RPM
            </span>
            <span
              style={{
                fontFamily: "var(--mc-font-numeral)",
                fontVariantNumeric: "tabular-nums",
                fontSize: isPortrait ? 26 : 24,
                fontWeight: 900,
                color: loopClosed ? surgePrimary : surgeGold,
              }}
            >
              {liveRpm}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: isPortrait ? "8px 16px" : "8px 18px",
              background: loopClosed ? "#4EE89B" : "#FFD54F",
              color: "#0A140E",
              border: "3px solid #0A1011",
              boxShadow: loopClosed
                ? "0 0 18px rgba(78, 232, 155, 0.52)"
                : "0 0 12px rgba(255, 213, 79, 0.35)",
            }}
          >
            <span
              style={{
                fontFamily: "var(--mc-font-mono)",
                fontSize: isPortrait ? 16 : 14,
                fontWeight: 900,
              }}
            >
              {loopClosed ? "⚡ COMPOUND" : "GAIN"}
            </span>
            <span
              style={{
                fontFamily: "var(--mc-font-numeral)",
                fontVariantNumeric: "tabular-nums",
                fontSize: isPortrait ? 28 : 26,
                fontWeight: 900,
              }}
            >
              {liveMultiplier.toFixed(1)}
              {metricInfo.suffix}
            </span>
          </div>
        </div>
      </div>

      {/* Main Flywheel Arena */}
      <div
        style={{
          position: "relative",
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {!isPortrait ? (
          /* 16:9 Spacious 3-Column x 2-Row Grid with Dedicated 340px Central Reactor Opening */
          <div
            style={{
              position: "relative",
              flex: 1,
              minHeight: 0,
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr) 340px minmax(0, 1fr)",
              gridTemplateRows: "minmax(0, 1fr) minmax(0, 1fr)",
              gap: "24px 28px",
              alignItems: "stretch",
            }}
          >
            {renderLandscapeConduits()}

            {/* Top-Left: Node 1 */}
            <div style={{ gridColumn: 1, gridRow: 1, minHeight: 0, display: "flex" }}>
              {renderNodeCard(slotNodes[0], 0)}
            </div>

            {/* Center Span: Spinning Mechanical Voxel Flywheel Reactor */}
            <div
              style={{
                gridColumn: 2,
                gridRow: "1 / span 2",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: 0,
              }}
            >
              {renderCentralReactor(312)}
            </div>

            {/* Top-Right: Node 2 */}
            <div style={{ gridColumn: 3, gridRow: 1, minHeight: 0, display: "flex" }}>
              {renderNodeCard(slotNodes[1], 1)}
            </div>

            {/* Bottom-Left: Node 4 (completes clockwise loop back into Node 1!) */}
            <div style={{ gridColumn: 1, gridRow: 2, minHeight: 0, display: "flex" }}>
              {renderNodeCard(slotNodes[3], 3)}
            </div>

            {/* Bottom-Right: Node 3 */}
            <div style={{ gridColumn: 3, gridRow: 2, minHeight: 0, display: "flex" }}>
              {renderNodeCard(slotNodes[2], 2)}
            </div>
          </div>
        ) : (
          /* 9:16 Native Vertical Diamond Flow: Top (1) -> Mid (4 | Reactor | 2) -> Bottom (3) */
          <div
            style={{
              position: "relative",
              flex: 1,
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 18,
            }}
          >
            {renderPortraitConduits()}

            {/* Top Node 1 */}
            <div style={{ flex: "0 0 auto", minHeight: 190, display: "flex" }}>
              {renderNodeCard(slotNodes[0], 0)}
            </div>

            {/* Middle Row: Node 4 (Left) | Spinning Gear Reactor (Center) | Node 2 (Right) */}
            <div
              style={{
                flex: 1,
                minHeight: 280,
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) 256px minmax(0, 1fr)",
                gap: 14,
                alignItems: "center",
              }}
            >
              <div style={{ height: "100%", maxHeight: 330, display: "flex" }}>
                {renderNodeCard(slotNodes[3], 3, true)}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {renderCentralReactor(246)}
              </div>
              <div style={{ height: "100%", maxHeight: 330, display: "flex" }}>
                {renderNodeCard(slotNodes[1], 1, true)}
              </div>
            </div>

            {/* Bottom Node 3 */}
            <div style={{ flex: "0 0 auto", minHeight: 190, display: "flex" }}>
              {renderNodeCard(slotNodes[2], 2)}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Loop Closure Dock / Surge Banner */}
      <div
        style={{
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          padding: isPortrait ? "14px 20px" : "10px 22px",
          background: loopClosed
            ? isLight
              ? "linear-gradient(90deg, rgba(14,127,78,0.16) 0%, rgba(255,213,79,0.22) 50%, rgba(14,127,78,0.16) 100%)"
              : "linear-gradient(90deg, rgba(14,48,34,0.95) 0%, rgba(44,38,14,0.95) 50%, rgba(14,48,34,0.95) 100%)"
            : surfaceBg,
          border: `3px solid ${loopClosed ? surgePrimary : surfaceBorder}`,
          boxShadow: loopClosed
            ? "0 0 24px rgba(78, 232, 155, 0.32), inset 0 0 0 2px rgba(255,213,79,0.38)"
            : surfaceInset,
          transform: loopClosed
            ? `scale(${(0.96 + badgePop * 0.04).toFixed(3)})`
            : "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
          <span
            style={{
              fontFamily: "var(--mc-font-mono)",
              fontSize: isPortrait ? 18 : 16,
              fontWeight: 900,
              padding: "4px 12px",
              background: loopClosed ? "#4EE89B" : "#FFD54F",
              color: "#08140E",
              border: "2px solid #0A1011",
              whiteSpace: "nowrap",
            }}
          >
            {loopClosed ? "✓ LOOP CLOSED" : `SYNC ${activeNodeCount}/4`}
          </span>
          <span
            style={{
              fontSize: isPortrait ? 24 : 22,
              fontWeight: 900,
              color: loopClosed ? (isLight ? "#0B5E38" : "#6FF7B4") : titleColor,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {loopClosed
              ? loopBadge
              : `正在串联第 ${Math.min(4, activeNodeCount + 1)} 环因果节点...`}
          </span>
        </div>

        {/* 4-Stage Loop Status Pills */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          {slotNodes.map((n, i) => {
            const on = staticMode || f >= nodeIgniteFrames[i];
            return (
              <span
                key={n.id}
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: isPortrait ? 16 : 15,
                  fontWeight: 900,
                  padding: "4px 9px",
                  background: loopClosed
                    ? "#4EE89B"
                    : on
                      ? "#FFD54F"
                      : mutedTrack,
                  color: on || loopClosed ? "#09140E" : subtitleColor,
                  border: `2px solid ${isLight ? "#2E2215" : "#0A1011"}`,
                }}
              >
                {n.step}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};
