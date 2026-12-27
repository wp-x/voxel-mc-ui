import React from "react";
import { PixelIcon, easeOutCubic, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { useVideoStage } from "../stage/VideoStage";

export type FunnelStageTone = "diamond" | "emerald" | "gold" | "redstone";

export interface FunnelStageItem {
  id: string;
  label: string;
  value: number;
  displayValue?: string;
  lossLabel?: string;
  icon?: CustomIconName;
  tone?: FunnelStageTone;
}

export interface FunnelFlowSceneProps extends MotionTimelineProps, McBaseProps {
  title: string;
  subtitle?: string;
  unit?: string;
  stages: FunnelStageItem[];
  verdictBadge?: string;
  verdictDetail?: string;
}

interface ChutePalette {
  top: string;
  mid: string;
  bot: string;
  bevelLight: string;
  bevelDark: string;
  edge: string;
  glow: string;
  badgeBg: string;
  badgeText: string;
  lightText: string;
  darkText: string;
  barText: string;
}

const CHUTE_PALETTES: Record<FunnelStageTone, ChutePalette> = {
  diamond: {
    top: "#74F2FA",
    mid: "#39C4D0",
    bot: "#1F8D9B",
    bevelLight: "#C8FCFF",
    bevelDark: "#145D68",
    edge: "#061D21",
    glow: "rgba(107, 255, 236, 0.52)",
    badgeBg: "#6BFFEC",
    badgeText: "#052024",
    lightText: "#0C6973",
    darkText: "#7CF9EC",
    barText: "#041C20",
  },
  emerald: {
    top: "#76F7B6",
    mid: "#33C47A",
    bot: "#1E8F56",
    bevelLight: "#C2FDDC",
    bevelDark: "#135D38",
    edge: "#072013",
    glow: "rgba(78, 232, 155, 0.52)",
    badgeBg: "#4EE89B",
    badgeText: "#052214",
    lightText: "#0D6A40",
    darkText: "#6FF7B4",
    barText: "#041E11",
  },
  gold: {
    top: "#FFE47A",
    mid: "#ECB434",
    bot: "#BE8214",
    bevelLight: "#FFF4C4",
    bevelDark: "#805509",
    edge: "#261803",
    glow: "rgba(255, 213, 79, 0.50)",
    badgeBg: "#FFD54F",
    badgeText: "#231703",
    lightText: "#996304",
    darkText: "#FFE082",
    barText: "#211502",
  },
  redstone: {
    top: "#FF8987",
    mid: "#E44A47",
    bot: "#B22F2D",
    bevelLight: "#FFC8C6",
    bevelDark: "#751B19",
    edge: "#260707",
    glow: "rgba(239, 83, 80, 0.54)",
    badgeBg: "#EF5350",
    badgeText: "#FFFFFF",
    lightText: "#B42A28",
    darkText: "#FF928F",
    barText: "#FFFFFF",
  },
};

const DEFAULT_TONES: FunnelStageTone[] = ["diamond", "emerald", "gold", "redstone"];
const DEFAULT_ICONS: CustomIconName[] = [
  "site_bolt_fast",
  "dev_cpu_chip",
  "craft_redstone_dust",
  "craft_emerald_gem",
];

function formatAnimatedNumeric(
  targetValue: number,
  progress: number,
  unit: string,
  displayValue?: string
): string {
  if (displayValue && progress >= 0.98) {
    return displayValue;
  }
  const hasDecimal = Math.abs(targetValue - Math.round(targetValue)) > 0.001;
  const current = targetValue * Math.max(0, Math.min(1, progress));
  const numStr = hasDecimal ? current.toFixed(1) : String(Math.round(current));
  return `${numStr}${unit}`;
}

/**
 * Stepped 3D-Beveled Voxel Funnel & Redstone Exhaust Loss Flow Scene (`funnel-flow`).
 *
 * Visualizes energy efficiency, compute utilization, conversion drop-off, or cost breakdown
 * via proportionally narrowing Voxel chute tiers, deterministic downward energy packets,
 * right-side glowing Redstone exhaust loss pipes, and a gilded verdict banner with ParticleBurst.
 */
export const FunnelFlowScene: React.FC<FunnelFlowSceneProps> = ({
  title,
  subtitle,
  unit = "%",
  stages,
  verdictBadge,
  verdictDetail,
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

  const safeStages = stages.slice(0, 5);
  const count = Math.max(1, safeStages.length);
  const isDense = count >= 4;

  const firstVal = Math.max(0.0001, safeStages[0]?.value ?? 100);
  const maxVal = Math.max(firstVal, ...safeStages.map((s) => s.value));
  const lastStage = safeStages[count - 1];
  const retentionPct = lastStage ? Math.round((lastStage.value / firstVal) * 100) : 0;

  // Deterministic timeline beats (14f stagger per tier)
  const stageStagger = 14;
  const baseStart = 8;
  const finalLockFrame = baseStart + (count - 1) * stageStagger + 16;
  const f = staticMode ? finalLockFrame + 28 : (controlledFrame ?? stage.frame);

  const headerPop = staticMode
    ? 1
    : evaluateSpring({ frame: Math.max(0, f - 1), fps, damping: 16, stiffness: 220, mass: 0.72 });

  const verdictPop = staticMode
    ? 1
    : f >= finalLockFrame
      ? evaluateSpring({ frame: f - finalLockFrame, fps, damping: 12.5, stiffness: 240, mass: 0.72 })
      : 0;
  const verdictSparkAge = f - finalLockFrame;
  const showVerdictBurst = !staticMode && verdictSparkAge >= 0 && verdictSparkAge <= 32;

  const primaryInk = isLight ? "#1E160D" : "#F5FAF8";
  const secondaryInk = isLight ? "#5B4830" : "#B4CECC";
  const mutedInk = isLight ? "#7A664A" : "#7E9D9B";
  const chamberBg = isLight
    ? "linear-gradient(180deg, rgba(250, 244, 230, 0.90) 0%, rgba(238, 227, 204, 0.92) 100%)"
    : "linear-gradient(180deg, rgba(10, 18, 21, 0.88) 0%, rgba(7, 13, 16, 0.95) 100%)";
  const chamberBorder = isLight ? "#BFA982" : "rgba(107, 255, 236, 0.28)";
  const chamberGrid = isLight ? "rgba(92, 72, 46, 0.08)" : "rgba(107, 255, 236, 0.07)";

  // Animated overall retention counter as final tier settles
  const retentionProgress = staticMode
    ? 1
    : easeOutCubic(Math.max(0, Math.min(1, (f - baseStart) / Math.max(1, finalLockFrame - baseStart))));
  const animatedRetention = Math.round(retentionPct * retentionProgress);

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
          gap: isPortrait ? 10 : 18,
          padding: isPortrait ? "10px 14px" : "10px 20px",
          background: isLight ? "rgba(252, 246, 234, 0.92)" : "rgba(10, 17, 20, 0.78)",
          border: `3px solid ${isLight ? "#BDA57B" : "rgba(255, 213, 79, 0.36)"}`,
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
              background: isLight ? "#EFE3C9" : "#1B1622",
              border: `3px solid ${isLight ? "#8C7046" : "#FFD54F"}`,
              boxShadow: isLight ? "inset 2px 2px 0 rgba(255,255,255,0.7)" : "0 0 14px rgba(255,213,79,0.28)",
            }}
          >
            <PixelIcon name="craft_redstone_dust" size={isPortrait ? 40 : 38} />
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 3 }}>
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: isPortrait ? 16 : 14,
                  fontWeight: 900,
                  letterSpacing: "0.09em",
                  padding: "3px 10px",
                  background: isLight ? "#1E160D" : "#FFD54F",
                  color: isLight ? "#FFE082" : "#211502",
                  border: "2px solid #0A1011",
                }}
              >
                EFFICIENCY FUNNEL
              </span>
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: isPortrait ? 16 : 14,
                  fontWeight: 800,
                  color: mutedInk,
                }}
              >
                {count} TIERS · LOSS TRACE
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

        {/* Right Efficiency Ratio Pill */}
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: isPortrait ? "8px 16px" : "10px 18px",
            background:
              retentionPct >= 40
                ? isLight
                  ? "#DFF7EA"
                  : "rgba(18, 52, 38, 0.92)"
                : isLight
                  ? "#FDECEC"
                  : "rgba(56, 18, 18, 0.92)",
            border: `3px solid ${retentionPct >= 40 ? "#4EE89B" : "#EF5350"}`,
            boxShadow: isLight ? "0 4px 0 rgba(61,46,30,0.16)" : "0 5px 0 rgba(4,8,10,0.6)",
            alignSelf: isPortrait ? "stretch" : "center",
            justifyContent: isPortrait ? "space-between" : "center",
          }}
        >
          <span
            style={{
              fontSize: isPortrait ? 20 : 18,
              fontWeight: 900,
              color: primaryInk,
            }}
          >
            最终留存
          </span>
          <span
            style={{
              fontFamily: "var(--mc-font-mono)",
              fontSize: isPortrait ? 30 : 28,
              fontWeight: 900,
              color:
                retentionPct >= 40
                  ? isLight
                    ? "#0D6A40"
                    : "#6FF7B4"
                  : isLight
                    ? "#B42A28"
                    : "#FF8F8C",
              lineHeight: 1,
            }}
          >
            {animatedRetention}%
          </span>
        </div>
      </div>

      {/* MAIN STEPPED VOXEL FUNNEL CHAMBER */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          position: "relative",
          background: chamberBg,
          border: `3px solid ${chamberBorder}`,
          backgroundImage: `linear-gradient(${chamberGrid} 2px, transparent 2px), linear-gradient(90deg, ${chamberGrid} 2px, transparent 2px)`,
          backgroundSize: "40px 40px",
          boxShadow: isLight
            ? "inset 0 0 28px rgba(122, 99, 67, 0.08), 0 6px 0 rgba(61, 46, 30, 0.14)"
            : "inset 0 0 40px rgba(0, 0, 0, 0.55), 0 8px 0 rgba(4, 8, 10, 0.65)",
          padding: isPortrait ? "16px 14px" : isDense ? "16px 24px" : "20px 28px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        {/* Subtle vertical center axis guideline behind chutes (16:9 left zone / 9:16 center) */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 16,
            bottom: 16,
            left: isPortrait ? "50%" : "31%",
            width: 2,
            borderLeft: `2px dashed ${isLight ? "rgba(122,99,67,0.24)" : "rgba(107,255,236,0.18)"}`,
            pointerEvents: "none",
          }}
        />

        {safeStages.map((item, idx) => {
          const isLast = idx === count - 1;
          const startF = baseStart + idx * stageStagger;
          const age = Math.max(0, f - startF);
          const active = staticMode || f >= startF;

          const barSpring = staticMode
            ? 1
            : age <= 0
              ? 0
              : evaluateSpring({ frame: age, fps, damping: 14, stiffness: 215, mass: 0.78 });
          const barScale = Math.max(0, Math.min(1.04, barSpring));

          const countT = staticMode ? 1 : easeOutCubic(Math.max(0, Math.min(1, age / 18)));
          const lossPop = staticMode
            ? 1
            : age <= 6
              ? 0
              : evaluateSpring({ frame: age - 6, fps, damping: 14, stiffness: 230, mass: 0.72 });

          const ratio = Math.max(0, Math.min(1, item.value / maxVal));
          // Monotonic visual width: guarantees unmistakable narrowing while always fitting Icon + Label + Value
          const visualWidthPct = Math.round((isPortrait ? 44 + 56 * ratio : 40 + 60 * ratio) * 10) / 10;
          const currentBarWidthPct = visualWidthPct * Math.max(0.16, Math.min(1, barScale));

          const tone = item.tone ?? DEFAULT_TONES[idx % DEFAULT_TONES.length];
          const palette = CHUTE_PALETTES[tone];
          const iconName = item.icon ?? DEFAULT_ICONS[idx % DEFAULT_ICONS.length];
          const displayText = formatAnimatedNumeric(item.value, countT, unit, item.displayValue);
          const nextItem = safeStages[idx + 1];
          const nextTone = nextItem
            ? nextItem.tone ?? DEFAULT_TONES[(idx + 1) % DEFAULT_TONES.length]
            : tone;
          const nextPalette = CHUTE_PALETTES[nextTone];

          // Deterministic energy packets flowing downward through the hopper connector
          const packets = [0.0, 0.33, 0.67];
          const exhaustPackets = [0.1, 0.58];
          const hasLoss = Boolean(item.lossLabel);

          return (
            <React.Fragment key={item.id}>
              {/* TIER ROW */}
              <div
                style={{
                  position: "relative",
                  flex: 1,
                  minHeight: 0,
                  display: isPortrait ? "flex" : "grid",
                  flexDirection: isPortrait ? "column" : undefined,
                  gridTemplateColumns: isPortrait ? undefined : "minmax(0, 62%) minmax(0, 38%)",
                  alignItems: "center",
                  gap: isPortrait ? 6 : 0,
                  opacity: active ? 1 : 0.25,
                  zIndex: 2,
                }}
              >
                {/* STEPPED 3D-BEVELED VOXEL CHUTE BAR CONTAINER */}
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    minHeight: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                  }}
                >
                  {/* Right-edge Redstone Exhaust Feeder Stub (connects right flank of bar to loss pipe in 16:9) */}
                  {!isPortrait && hasLoss && (
                    <div
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        left: `${(50 + visualWidthPct / 2 - 0.5).toFixed(1)}%`,
                        right: -4,
                        top: "50%",
                        height: 12,
                        transform: "translateY(-50%)",
                        background: isLight ? "#3B1818" : "#180A0A",
                        borderTop: "2.5px solid #0A1011",
                        borderBottom: "2.5px solid #0A1011",
                        overflow: "hidden",
                        opacity: Math.min(1, lossPop * 1.4),
                        zIndex: 1,
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.round(Math.min(1, lossPop) * 100)}%`,
                          height: "100%",
                          background: "linear-gradient(90deg, #EF5350 0%, #FF8F8C 100%)",
                          boxShadow: "0 0 12px rgba(239, 83, 80, 0.72)",
                        }}
                      />
                      {active &&
                        exhaustPackets.map((ph, eIdx) => {
                          const t = staticMode ? (ph + 0.25) % 1 : ((f * 0.045 + ph + idx * 0.17) % 1);
                          return (
                            <span
                              key={`ex-${eIdx}`}
                              style={{
                                position: "absolute",
                                left: `${(t * 92).toFixed(1)}%`,
                                top: 1,
                                width: 8,
                                height: 6,
                                background: "#FFF3B0",
                                boxShadow: "0 0 8px #FF8F8C",
                              }}
                            />
                          );
                        })}
                    </div>
                  )}

                  {/* THE 3D-BEVELED VOXEL CHUTE BAR */}
                  <div
                    style={{
                      position: "relative",
                      width: `${currentBarWidthPct.toFixed(1)}%`,
                      height: isPortrait ? (isDense ? 86 : 104) : isDense ? "86%" : "82%",
                      minHeight: isPortrait ? 78 : 74,
                      maxHeight: isPortrait ? 112 : 122,
                      boxSizing: "border-box",
                      background: `linear-gradient(180deg, ${palette.top} 0%, ${palette.mid} 46%, ${palette.bot} 100%)`,
                      border: `3.5px solid ${palette.edge}`,
                      boxShadow: `inset 4px 4px 0 ${palette.bevelLight}, inset -4px -5px 0 ${palette.bevelDark}, 0 8px 0 ${palette.edge}, 0 12px 24px ${palette.glow.replace("0.52", "0.26").replace("0.50", "0.24").replace("0.54", "0.26")}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: isPortrait ? 10 : 14,
                      padding: isPortrait ? "8px 14px" : "10px 18px",
                      zIndex: 2,
                      overflow: "hidden",
                    }}
                  >
                    {/* Subtle Voxel Brick Grid Overlay inside Chute */}
                    <div
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        inset: 0,
                        backgroundImage:
                          "repeating-linear-gradient(90deg, rgba(0,0,0,0.09) 0px, rgba(0,0,0,0.09) 2px, transparent 2px, transparent 44px)",
                        pointerEvents: "none",
                      }}
                    />

                    {/* Specular Diagonal Sheen */}
                    <div
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        inset: 0,
                        background:
                          "linear-gradient(112deg, transparent 16%, rgba(255,255,255,0.24) 28%, transparent 42%)",
                        pointerEvents: "none",
                      }}
                    />

                    {/* Left: Tier Badge + PixelIcon + Stage Label */}
                    <div
                      style={{
                        position: "relative",
                        zIndex: 1,
                        display: "flex",
                        alignItems: "center",
                        gap: isPortrait ? 10 : 12,
                        minWidth: 0,
                        flex: 1,
                      }}
                    >
                      <div
                        style={{
                          flexShrink: 0,
                          width: isPortrait ? 46 : isDense ? 46 : 52,
                          height: isPortrait ? 46 : isDense ? 46 : 52,
                          background: "rgba(8, 16, 18, 0.84)",
                          border: `2.5px solid ${palette.edge}`,
                          boxShadow: `inset 1.5px 1.5px 0 ${palette.bevelLight}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <PixelIcon
                          name={iconName}
                          size={isPortrait ? 32 : isDense ? 32 : 36}
                        />
                      </div>

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span
                            style={{
                              fontFamily: "var(--mc-font-mono)",
                              fontSize: isPortrait ? 14 : 13,
                              fontWeight: 900,
                              padding: "1px 6px",
                              background: "rgba(8, 16, 18, 0.86)",
                              color: palette.top,
                              border: `1.5px solid ${palette.edge}`,
                              flexShrink: 0,
                            }}
                          >
                            0{idx + 1}
                          </span>
                          <span
                            style={{
                              fontSize: isPortrait ? 23 : isDense ? 22 : 25,
                              fontWeight: 900,
                              color: palette.barText,
                              lineHeight: 1.15,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {item.label}
                          </span>
                        </div>

                        {/* 10-cell micro voxel proportion meter showing exact ratio */}
                        <div
                          aria-hidden="true"
                          style={{
                            marginTop: 5,
                            display: "grid",
                            gridTemplateColumns: "repeat(10, 1fr)",
                            gap: 3,
                            maxWidth: isPortrait ? 150 : 176,
                          }}
                        >
                          {Array.from({ length: 10 }, (_, cellIdx) => {
                            const lit = cellIdx < Math.max(1, Math.round(ratio * 10 * countT));
                            return (
                              <span
                                key={cellIdx}
                                style={{
                                  height: 6,
                                  background: lit ? "rgba(8, 16, 18, 0.82)" : "rgba(8, 16, 18, 0.22)",
                                  border: "1px solid rgba(8, 16, 18, 0.45)",
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Right: Bold Rolling Monospace Value Plaque */}
                    <div
                      style={{
                        position: "relative",
                        zIndex: 1,
                        flexShrink: 0,
                        padding: isPortrait ? "6px 12px" : "6px 14px",
                        background: "rgba(8, 15, 18, 0.90)",
                        border: `2.5px solid ${palette.edge}`,
                        boxShadow: `inset 1.5px 1.5px 0 ${palette.top}`,
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: isPortrait ? 26 : isDense ? 25 : 28,
                        fontWeight: 900,
                        color: palette.top,
                        lineHeight: 1.05,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {displayText}
                    </div>
                  </div>
                </div>

                {/* 16:9 RIGHT COLUMN: REDSTONE EXHAUST LOSS CALLOUT PIPES */}
                {!isPortrait && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      height: "100%",
                      paddingLeft: 14,
                      opacity: Math.min(1, lossPop * 1.4),
                      transform: `translateX(${((1 - lossPop) * 18).toFixed(1)}px)`,
                    }}
                  >
                    {hasLoss ? (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          width: "100%",
                          gap: 0,
                        }}
                      >
                        {/* Pipe Valve Joint */}
                        <div
                          aria-hidden="true"
                          style={{
                            flexShrink: 0,
                            width: 18,
                            height: 22,
                            background: "#EF5350",
                            border: "2.5px solid #0A1011",
                            boxShadow: "0 0 12px rgba(239, 83, 80, 0.65)",
                            marginLeft: -16,
                            zIndex: 3,
                          }}
                        />
                        {/* Redstone Exhaust Tag Card */}
                        <div
                          style={{
                            flex: 1,
                            minWidth: 0,
                            display: "flex",
                            alignItems: "center",
                            gap: 12,
                            padding: isDense ? "10px 16px" : "12px 18px",
                            background: isLight
                              ? "linear-gradient(90deg, rgba(254, 232, 232, 0.98) 0%, rgba(255, 246, 244, 0.98) 100%)"
                              : "linear-gradient(90deg, rgba(64, 18, 19, 0.95) 0%, rgba(28, 12, 14, 0.95) 100%)",
                            border: "3px solid #EF5350",
                            borderLeft: "6px solid #FF6B68",
                            boxShadow: isLight
                              ? "0 4px 0 rgba(180, 42, 40, 0.22)"
                              : "0 0 18px rgba(239, 83, 80, 0.28), 0 5px 0 rgba(8, 4, 4, 0.65)",
                          }}
                        >
                          <div
                            style={{
                              flexShrink: 0,
                              width: 34,
                              height: 34,
                              background: "#EF5350",
                              border: "2px solid #0A1011",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <PixelIcon name="warning" size={20} color="#FFFFFF" />
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                fontFamily: "var(--mc-font-mono)",
                                fontSize: 12,
                                fontWeight: 900,
                                letterSpacing: "0.08em",
                                color: isLight ? "#B42A28" : "#FF9C99",
                              }}
                            >
                              EXHAUST LOSS · 损耗分流
                            </div>
                            <div
                              style={{
                                marginTop: 2,
                                fontSize: isDense ? 20 : 22,
                                fontWeight: 900,
                                color: isLight ? "#7A1615" : "#FFE4E3",
                                lineHeight: 1.2,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {item.lossLabel}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Architectural Status Tag when a tier has no lossLabel (e.g. Raw Intake or Net Output) */
                      <div
                        style={{
                          width: "100%",
                          padding: isDense ? "10px 16px" : "12px 18px",
                          background: isLight
                            ? "rgba(255, 250, 238, 0.85)"
                            : "rgba(12, 22, 26, 0.78)",
                          border: `2.5px dashed ${idx === 0 ? palette.mid : "#4EE89B"}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 10,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <PixelIcon
                            name={idx === 0 ? "sparkle" : "check"}
                            size={22}
                            color={
                              idx === 0
                                ? isLight
                                  ? palette.lightText
                                  : palette.darkText
                                : isLight
                                  ? "#0D6A40"
                                  : "#6FF7B4"
                            }
                          />
                          <span
                            style={{
                              fontFamily: "var(--mc-font-mono)",
                              fontSize: 17,
                              fontWeight: 900,
                              color: primaryInk,
                            }}
                          >
                            {idx === 0 ? "全量基准输入" : "最终有效产出"}
                          </span>
                        </div>
                        <span
                          style={{
                            fontFamily: "var(--mc-font-mono)",
                            fontSize: 16,
                            fontWeight: 900,
                            padding: "3px 10px",
                            background: palette.badgeBg,
                            color: palette.badgeText,
                            border: "2px solid #0A1011",
                          }}
                        >
                          {idx === 0 ? "BASELINE" : "NET YIELD"}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* INTER-TIER HOPPER CHUTE CONDUIT + DETERMINISTIC FALLING ENERGY PACKETS (AND 9:16 LOSS BRANCH) */}
              {!isLast && (
                <div
                  style={{
                    position: "relative",
                    height: isPortrait ? (hasLoss ? 64 : 40) : isDense ? 26 : 34,
                    flexShrink: 0,
                    display: isPortrait ? "flex" : "grid",
                    gridTemplateColumns: isPortrait ? undefined : "minmax(0, 62%) minmax(0, 38%)",
                    alignItems: "center",
                    zIndex: 1,
                  }}
                >
                  {/* Vertical Hopper Neck with Streaming Glowing Energy Packets */}
                  <div
                    style={{
                      position: "relative",
                      width: isPortrait ? "100%" : "100%",
                      height: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {/* Sculpted Funnel Hopper Pipe */}
                    <div
                      style={{
                        position: "relative",
                        width: isPortrait ? 52 : 62,
                        height: "100%",
                        background: isLight
                          ? "rgba(61, 46, 30, 0.14)"
                          : "rgba(6, 13, 16, 0.85)",
                        borderLeft: `3px solid ${active ? palette.mid : chamberBorder}`,
                        borderRight: `3px solid ${active ? palette.mid : chamberBorder}`,
                        overflow: "hidden",
                        boxShadow: active ? `inset 0 0 14px ${palette.glow.replace("0.52", "0.28")}` : "none",
                      }}
                    >
                      {/* Center flow stream */}
                      <div
                        style={{
                          position: "absolute",
                          left: "50%",
                          top: 0,
                          bottom: 0,
                          width: 10,
                          transform: "translateX(-50%)",
                          background: active
                            ? `linear-gradient(180deg, ${palette.top} 0%, ${nextPalette.top} 100%)`
                            : "transparent",
                          opacity: 0.45,
                        }}
                      />
                      {/* Deterministic falling energy packets */}
                      {active &&
                        packets.map((phase, pIdx) => {
                          const cycle = staticMode
                            ? (phase + 0.25) % 1
                            : ((f * 0.055 + phase + idx * 0.21) % 1);
                          return (
                            <span
                              key={`drop-${pIdx}`}
                              style={{
                                position: "absolute",
                                left: pIdx % 2 === 0 ? "32%" : "56%",
                                top: `${(cycle * 84).toFixed(1)}%`,
                                width: 10,
                                height: 10,
                                background: "#FFFFFF",
                                border: `2px solid ${palette.mid}`,
                                boxShadow: `0 0 10px ${palette.top}`,
                              }}
                            />
                          );
                        })}
                    </div>

                    {/* 9:16 PORTRAIT RIGHT-SIDE REDSTONE EXHAUST LOSS PIPE BRANCH */}
                    {isPortrait && hasLoss && (
                      <div
                        style={{
                          position: "absolute",
                          left: "calc(50% + 26px)",
                          right: 4,
                          top: "50%",
                          transform: `translateY(-50%) translateX(${((1 - lossPop) * 16).toFixed(1)}px)`,
                          opacity: Math.min(1, lossPop * 1.4),
                          display: "flex",
                          alignItems: "center",
                        }}
                      >
                        {/* Horizontal Redstone Pipe Stub */}
                        <div
                          aria-hidden="true"
                          style={{
                            width: 26,
                            height: 10,
                            flexShrink: 0,
                            background: "linear-gradient(90deg, #EF5350 0%, #FF8F8C 100%)",
                            borderTop: "2px solid #0A1011",
                            borderBottom: "2px solid #0A1011",
                            boxShadow: "0 0 10px rgba(239, 83, 80, 0.65)",
                          }}
                        />
                        {/* Portrait Redstone Leak Pill */}
                        <div
                          style={{
                            flex: 1,
                            minWidth: 0,
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            padding: "7px 12px",
                            background: isLight
                              ? "rgba(254, 232, 232, 0.98)"
                              : "rgba(62, 16, 18, 0.96)",
                            border: "2.5px solid #EF5350",
                            boxShadow: "0 3px 0 rgba(0, 0, 0, 0.35)",
                          }}
                        >
                          <PixelIcon name="warning" size={18} color="#EF5350" />
                          <span
                            style={{
                              fontSize: 19,
                              fontWeight: 900,
                              color: isLight ? "#7A1615" : "#FFE4E3",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {item.lossLabel}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 9:16 PORTRAIT: If LAST stage also carries a lossLabel, render compact leak pill right beneath */}
              {isPortrait && isLast && hasLoss && (
                <div
                  style={{
                    marginTop: 6,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: Math.min(1, lossPop * 1.4),
                  }}
                >
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "6px 14px",
                      background: isLight ? "rgba(254, 232, 232, 0.98)" : "rgba(62, 16, 18, 0.96)",
                      border: "2.5px solid #EF5350",
                    }}
                  >
                    <PixelIcon name="warning" size={18} color="#EF5350" />
                    <span
                      style={{
                        fontSize: 19,
                        fontWeight: 900,
                        color: isLight ? "#7A1615" : "#FFE4E3",
                      }}
                    >
                      {item.lossLabel}
                    </span>
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* BOTTOM GILDED YIELD VERDICT BANNER (pops with ParticleBurst when final stage locks!) */}
      {(verdictBadge || verdictDetail) && (
        <div
          style={{
            position: "relative",
            flexShrink: 0,
            opacity: Math.min(1, verdictPop * 1.4),
            transform: `translateY(${((1 - verdictPop) * 16).toFixed(1)}px) scale(${(0.95 + verdictPop * 0.05).toFixed(3)})`,
            zIndex: 6,
          }}
        >
          {showVerdictBurst && (
            <ParticleBurst
              triggerKey={`funnel-verdict-${count}`}
              frame={verdictSparkAge}
              fps={fps}
              count={22}
              spread={165}
              durationFrames={32}
              particleSize={9}
              colorPalette={["#FFD54F", "#4EE89B", "#6BFFEC", "#FFFFFF"]}
            />
          )}

          <GildedOctagonPanel
            chamfer={10}
            crownGems={!isPortrait}
            staticMode={staticMode}
            accentColor="#FFD54F"
            padding={isPortrait ? "14px 20px" : "12px 24px"}
          >
            <div
              style={{
                display: "flex",
                flexDirection: isPortrait ? "column" : "row",
                alignItems: isPortrait ? "flex-start" : "center",
                justifyContent: "space-between",
                gap: isPortrait ? 8 : 18,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0, flex: 1 }}>
                <PixelIcon name="badge_trophy_gold" size={isPortrait ? 38 : 34} />
                {verdictBadge && (
                  <span
                    style={{
                      flexShrink: 0,
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: isPortrait ? 21 : 19,
                      fontWeight: 900,
                      padding: "5px 14px",
                      background: "#FFD54F",
                      color: "#221602",
                      border: "2.5px solid #0A1011",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {verdictBadge}
                  </span>
                )}
                {verdictDetail && (
                  <span
                    style={{
                      fontSize: isPortrait ? 22 : 21,
                      fontWeight: 900,
                      color: isLight ? "#22180C" : "#F5FAF8",
                      lineHeight: 1.25,
                    }}
                  >
                    {verdictDetail}
                  </span>
                )}
              </div>

              {!isPortrait && (
                <span
                  style={{
                    flexShrink: 0,
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 17,
                    fontWeight: 900,
                    padding: "5px 12px",
                    background: isLight ? "#1E160D" : "rgba(78, 232, 155, 0.16)",
                    color: isLight ? "#FFE082" : "#6FF7B4",
                    border: `2px solid ${isLight ? "#0A1011" : "#4EE89B"}`,
                  }}
                >
                  YIELD {retentionPct}%
                </span>
              )}
            </div>
          </GildedOctagonPanel>
        </div>
      )}
    </div>
  );
};
