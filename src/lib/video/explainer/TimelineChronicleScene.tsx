import React from "react";
import { PixelIcon, easeInOutQuad, easeOutCubic, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps, RarityTier } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { ItemSlot } from "../../hud/ItemSlot";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { useVideoStage } from "../stage/VideoStage";

export type ChronicleTone = "gold" | "emerald" | "diamond" | "redstone" | "amethyst";

export interface TimelineMilestone {
  id: string;
  year: string;
  headline: string;
  detail: string;
  metric?: string;
  icon?: CustomIconName;
  tone?: ChronicleTone;
  turningPoint?: boolean;
}

export interface TimelineChronicleSceneProps extends MotionTimelineProps, McBaseProps {
  title: string;
  subtitle?: string;
  eraBadge?: string;
  milestones: TimelineMilestone[];
  climaxBanner?: string;
}

interface ToneSpec {
  main: string;
  bright: string;
  deep: string;
  softBg: string;
  badgeText: string;
  glow: string;
  rarity: RarityTier;
}

const DEFAULT_ERA_ICONS: CustomIconName[] = [
  "world_torch_flame",
  "craft_anvil_iron",
  "dev_rocket_launch",
  "badge_crown_royal",
];

function getToneSpec(tone: ChronicleTone | undefined, isLight: boolean): ToneSpec {
  const key = tone ?? "gold";
  if (isLight) {
    switch (key) {
      case "emerald":
        return {
          main: "#0F8A5F",
          bright: "#16A876",
          deep: "#0B533A",
          softBg: "rgba(15, 138, 95, 0.12)",
          badgeText: "#FFFFFF",
          glow: "rgba(15, 138, 95, 0.28)",
          rarity: "uncommon",
        };
      case "diamond":
        return {
          main: "#0E7490",
          bright: "#1394B6",
          deep: "#0A4B5E",
          softBg: "rgba(14, 116, 144, 0.12)",
          badgeText: "#FFFFFF",
          glow: "rgba(14, 116, 144, 0.28)",
          rarity: "rare",
        };
      case "redstone":
        return {
          main: "#C63632",
          bright: "#E04843",
          deep: "#7D1E1B",
          softBg: "rgba(198, 54, 50, 0.12)",
          badgeText: "#FFFFFF",
          glow: "rgba(198, 54, 50, 0.28)",
          rarity: "hidden",
        };
      case "amethyst":
        return {
          main: "#6D28D9",
          bright: "#8B5CF6",
          deep: "#44178C",
          softBg: "rgba(109, 40, 217, 0.12)",
          badgeText: "#FFFFFF",
          glow: "rgba(109, 40, 217, 0.28)",
          rarity: "epic",
        };
      case "gold":
      default:
        return {
          main: "#B87314",
          bright: "#D99226",
          deep: "#6E4208",
          softBg: "rgba(184, 115, 20, 0.14)",
          badgeText: "#FFFDF8",
          glow: "rgba(184, 115, 20, 0.30)",
          rarity: "legendary",
        };
    }
  }

  switch (key) {
    case "emerald":
      return {
        main: "#4EE89B",
        bright: "#8CFFC4",
        deep: "#123828",
        softBg: "rgba(78, 232, 155, 0.15)",
        badgeText: "#062115",
        glow: "rgba(78, 232, 155, 0.42)",
        rarity: "uncommon",
      };
    case "diamond":
      return {
        main: "#6BFFEC",
        bright: "#B3FFF6",
        deep: "#10353B",
        softBg: "rgba(107, 255, 236, 0.14)",
        badgeText: "#051F24",
        glow: "rgba(107, 255, 236, 0.42)",
        rarity: "rare",
      };
    case "redstone":
      return {
        main: "#EF5350",
        bright: "#FF9B99",
        deep: "#3E1416",
        softBg: "rgba(239, 83, 80, 0.17)",
        badgeText: "#FFFFFF",
        glow: "rgba(239, 83, 80, 0.44)",
        rarity: "hidden",
      };
    case "amethyst":
      return {
        main: "#C59BFF",
        bright: "#E4D1FF",
        deep: "#2E1B4B",
        softBg: "rgba(197, 155, 255, 0.16)",
        badgeText: "#160B29",
        glow: "rgba(197, 155, 255, 0.44)",
        rarity: "epic",
      };
    case "gold":
    default:
      return {
        main: "#FFD54F",
        bright: "#FFF2B2",
        deep: "#3B2B0E",
        softBg: "rgba(255, 213, 79, 0.16)",
        badgeText: "#181104",
        glow: "rgba(255, 213, 79, 0.45)",
        rarity: "legendary",
      };
  }
}

const CHAMFER_SM =
  "polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px)";
const CHAMFER_MD =
  "polygon(12px 0, calc(100% - 12px) 0, 100% 12px, 100% calc(100% - 12px), calc(100% - 12px) 100%, 12px 100%, 0 calc(100% - 12px), 0 12px)";

/**
 * 3D Voxel Era Chronicle Track for history, tech evolution, brand arcs, and event retrospectives.
 * Features a sweeping golden Redstone comet across a carved timeline rail that ignites each era
 * beacon and pops sculpted milestone pillars in 16:9 or stacked cards along a vertical spine in 9:16.
 */
export const TimelineChronicleScene: React.FC<TimelineChronicleSceneProps> = ({
  title,
  subtitle,
  eraBadge = "CHRONICLE RAIL",
  milestones,
  climaxBanner,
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

  const safeMilestones = milestones.slice(0, 5);
  const count = Math.max(1, safeMilestones.length);
  const firstIgnite = 12;
  const stepFrames = count >= 4 ? 18 : 22;
  const triggerFrames = safeMilestones.map((_, idx) => firstIgnite + idx * stepFrames);
  const lastTrigger = triggerFrames[count - 1] ?? firstIgnite;
  const climaxAt = lastTrigger + 12;
  const settledFrame = climaxAt + 20;
  const f = staticMode ? settledFrame : (controlledFrame ?? stage.frame);

  // Header entrance
  const headerPop = staticMode
    ? 1
    : evaluateSpring({ frame: f, fps, damping: 16, stiffness: 215, mass: 0.74 });

  // Continuous golden comet progress across segments [0 .. 1]
  let cometProgress = 0;
  if (staticMode) {
    cometProgress = 1;
  } else if (count === 1) {
    cometProgress = easeOutCubic(Math.max(0, Math.min(1, f / firstIgnite)));
  } else if (f <= firstIgnite) {
    cometProgress = 0;
  } else if (f >= lastTrigger) {
    cometProgress = 1;
  } else {
    const rawSpan = (f - firstIgnite) / stepFrames;
    const segIdx = Math.min(count - 2, Math.floor(rawSpan));
    const segLocal = easeInOutQuad(rawSpan - segIdx);
    cometProgress = (segIdx + segLocal) / (count - 1);
  }

  // Active era index & year readout
  let activeIndex = 0;
  for (let i = 0; i < count; i++) {
    if (staticMode || f >= triggerFrames[i]) {
      activeIndex = i;
    }
  }
  const activeMilestone = safeMilestones[activeIndex];
  const ignitedCount = staticMode
    ? count
    : triggerFrames.filter((tf) => f >= tf).length;
  const activeYearAge = staticMode ? 20 : Math.max(0, f - (triggerFrames[activeIndex] ?? 0));
  const yearBump = staticMode
    ? 1
    : evaluateSpring({ frame: activeYearAge, fps, damping: 12, stiffness: 260, mass: 0.65 });

  const climaxLocked = Boolean(climaxBanner) && (staticMode || f >= climaxAt);
  const climaxPop = climaxLocked
    ? staticMode
      ? 1
      : evaluateSpring({ frame: Math.max(0, f - climaxAt), fps, damping: 13, stiffness: 235, mass: 0.72 })
    : 0;

  const pulseWave = staticMode ? 0.55 : 0.5 + 0.5 * Math.sin((f / Math.max(1, fps)) * 5.2);

  // Theme-adaptive surface palette
  const inkBorder = isLight ? "#3D2E1E" : "#0A1011";
  const headerSurface = isLight
    ? "linear-gradient(180deg, rgba(251, 247, 238, 0.96) 0%, rgba(238, 227, 206, 0.96) 100%)"
    : "linear-gradient(180deg, rgba(24, 38, 40, 0.92) 0%, rgba(13, 22, 24, 0.94) 100%)";
  const trackTroughBg = isLight ? "#D7C6A7" : "#081012";
  const trackBevelInner = isLight ? "#B59E77" : "#1F3135";
  const cardSurfaceIdle = isLight
    ? "rgba(244, 236, 221, 0.78)"
    : "rgba(15, 24, 26, 0.72)";
  const cardSurfaceLit = isLight
    ? "linear-gradient(180deg, rgba(255, 252, 245, 0.98) 0%, rgba(245, 236, 218, 0.98) 100%)"
    : "linear-gradient(180deg, rgba(26, 38, 40, 0.96) 0%, rgba(14, 21, 23, 0.98) 100%)";
  const cardTextPrimary = isLight ? "#1F1914" : "#F4F9F7";
  const cardTextSecondary = isLight ? "#4B3E31" : "#C9D8D3";
  const cardTextMuted = isLight ? "#7A6A58" : "#8EA5A1";
  const goldBeamMain = isLight ? "#C87D0A" : "#FFD54F";
  const goldBeamBright = isLight ? "#F5B841" : "#FFF3B0";

  // Horizontal rail span in 16:9 from center of first column to center of last column
  const railInsetPct = count > 1 ? 50 / count : 50;
  const railSpanPct = Math.max(0, 100 - railInsetPct * 2);
  const cometLeftPct = railInsetPct + cometProgress * railSpanPct;

  const isFourCols = !isPortrait && count >= 4;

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
      {/* Top Chronicle Header */}
      <div
        style={{
          flexShrink: 0,
          display: "flex",
          flexDirection: isPortrait ? "column" : "row",
          alignItems: isPortrait ? "stretch" : "center",
          justifyContent: "space-between",
          gap: isPortrait ? 12 : 18,
          padding: isPortrait ? "16px 20px" : "14px 24px",
          background: headerSurface,
          border: `3px solid ${inkBorder}`,
          boxShadow: isLight
            ? "inset 2px 2px 0 rgba(255,255,255,0.85), 0 5px 0 rgba(61,46,30,0.22)"
            : "inset 2px 2px 0 rgba(255,255,255,0.09), 0 6px 0 rgba(8,12,10,0.7)",
          opacity: Math.min(1, headerPop * 1.4),
          transform: `translateY(${((1 - headerPop) * -14).toFixed(1)}px)`,
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: isPortrait ? 14 : 16, minWidth: 0 }}>
          <div
            style={{
              width: isPortrait ? 56 : 52,
              height: isPortrait ? 56 : 52,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: isLight ? "#EFE2C8" : "#111D20",
              border: `3px solid ${goldBeamMain}`,
              boxShadow: `inset 2px 2px 0 ${isLight ? "#FFFDF8" : "rgba(255,255,255,0.12)"}`,
            }}
          >
            <PixelIcon name="world_compass_gold" size={isPortrait ? 38 : 36} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: isPortrait ? 17 : 15,
                  fontWeight: 900,
                  letterSpacing: "0.08em",
                  padding: "3px 10px",
                  background: goldBeamMain,
                  color: isLight ? "#FFFDF8" : "#140E03",
                  border: `2px solid ${inkBorder}`,
                  flexShrink: 0,
                }}
              >
                {eraBadge}
              </span>
              {subtitle && (
                <span
                  style={{
                    fontSize: isPortrait ? 20 : 18,
                    fontWeight: 800,
                    color: cardTextMuted,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {subtitle}
                </span>
              )}
            </div>
            <div
              style={{
                fontSize: isPortrait ? 36 : 31,
                fontWeight: 900,
                lineHeight: 1.18,
                color: cardTextPrimary,
                textShadow: isLight ? "0 1px 0 rgba(255,255,255,0.85)" : "2px 2px 0 #091011",
                marginTop: 4,
                whiteSpace: isPortrait ? "normal" : "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {title}
            </div>
          </div>
        </div>

        {/* Live Active Year Counter Pill */}
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: isPortrait ? "space-between" : "flex-end",
            gap: 14,
            padding: isPortrait ? "10px 16px" : "8px 18px",
            background: isLight ? "#2A2117" : "#070D0F",
            border: `3px solid ${goldBeamMain}`,
            boxShadow: `0 0 ${Math.round(10 + pulseWave * 10)}px ${isLight ? "rgba(200,125,10,0.28)" : "rgba(255,213,79,0.34)"}`,
            clipPath: CHAMFER_SM,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <span
              style={{
                fontFamily: "var(--mc-font-mono)",
                fontSize: isPortrait ? 15 : 13,
                fontWeight: 900,
                letterSpacing: "0.08em",
                color: "#B4C7C3",
              }}
            >
              ACTIVE ERA · {Math.max(1, ignitedCount)}/{count}
            </span>
            <div style={{ display: "flex", gap: 5 }}>
              {safeMilestones.map((m, idx) => {
                const lit = staticMode || f >= triggerFrames[idx];
                const isCurrent = idx === activeIndex && lit;
                return (
                  <span
                    key={m.id}
                    style={{
                      width: isCurrent ? 22 : 12,
                      height: 7,
                      background: lit ? (m.turningPoint ? "#4EE89B" : "#FFD54F") : "#283638",
                      border: "1px solid #0A1011",
                    }}
                  />
                );
              })}
            </div>
          </div>
          <div
            style={{
              fontFamily: "var(--mc-font-numeral)",
              fontSize: isPortrait ? 36 : 34,
              fontWeight: 900,
              lineHeight: 1,
              color: activeMilestone?.turningPoint ? "#6FF7B4" : "#FFD54F",
              textShadow: "0 0 14px rgba(255, 213, 79, 0.45), 2px 2px 0 #090D0E",
              transform: `scale(${(0.92 + Math.min(1.12, yearBump) * 0.08).toFixed(3)})`,
              minWidth: isPortrait ? 104 : 96,
              textAlign: "right",
            }}
          >
            {activeMilestone?.year ?? "----"}
          </div>
        </div>
      </div>

      {/* Main Chronicle Area */}
      {isPortrait ? (
        /* Native 9:16 Vertical Glowing Spine + Stacked Era Cards */
        <div
          style={{
            position: "relative",
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 14,
          }}
        >
          {/* Continuous Vertical Carved Spine Channel */}
          {count > 1 && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: 41,
                top: `${(50 / count).toFixed(2)}%`,
                bottom: `${(50 / count).toFixed(2)}%`,
                width: 14,
                background: trackTroughBg,
                border: `3px solid ${inkBorder}`,
                boxShadow: `inset 2px 0 0 ${trackBevelInner}`,
                zIndex: 1,
              }}
            >
              {/* Sweeping Vertical Golden Beam */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: `${(cometProgress * 100).toFixed(2)}%`,
                  background: `linear-gradient(180deg, ${goldBeamMain} 0%, ${goldBeamBright} 85%, #FFFFFF 100%)`,
                  boxShadow: `0 0 18px ${isLight ? "rgba(200,125,10,0.45)" : "rgba(255,213,79,0.75)"}`,
                }}
              />
              {/* Traveling Comet Head */}
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: `${(cometProgress * 100).toFixed(2)}%`,
                  width: 22,
                  height: 22,
                  transform: "translate(-50%, -50%) rotate(45deg)",
                  background: "#FFFFFF",
                  border: `3px solid ${goldBeamMain}`,
                  boxShadow: `0 0 20px ${goldBeamMain}`,
                  zIndex: 4,
                }}
              />
            </div>
          )}

          {safeMilestones.map((ms, idx) => {
            const tFrame = triggerFrames[idx];
            const lit = staticMode || f >= tFrame;
            const age = Math.max(0, f - tFrame);
            const pop = lit
              ? staticMode
                ? 1
                : evaluateSpring({ frame: age, fps, damping: 13, stiffness: 235, mass: 0.72 })
              : 0;
            const tone = getToneSpec(ms.tone ?? (ms.turningPoint ? "emerald" : "gold"), isLight);
            const isTurning = Boolean(ms.turningPoint);
            const iconName = ms.icon ?? DEFAULT_ERA_ICONS[idx % DEFAULT_ERA_ICONS.length];

            return (
              <div
                key={ms.id}
                style={{
                  position: "relative",
                  flex: 1,
                  minHeight: 0,
                  display: "grid",
                  gridTemplateColumns: "96px 20px minmax(0, 1fr)",
                  alignItems: "center",
                  zIndex: isTurning ? 5 : 2,
                }}
              >
                {/* Left Vertical Beacon Socket */}
                <div
                  style={{
                    position: "relative",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 3,
                    transform: `scale(${(0.88 + pop * 0.12).toFixed(3)})`,
                  }}
                >
                  <ItemSlot
                    size={76}
                    selected={lit && (isTurning || idx === activeIndex)}
                    showTooltipOnHover={false}
                    item={{
                      id: ms.id,
                      name: ms.headline,
                      icon: iconName,
                      rarity: lit ? (isTurning ? "legendary" : tone.rarity) : "common",
                      enchanted: lit && isTurning,
                    }}
                  />
                </div>

                {/* Horizontal Conduit Bridge */}
                <div
                  aria-hidden="true"
                  style={{
                    height: 10,
                    background: lit ? tone.main : trackTroughBg,
                    borderTop: `2px solid ${inkBorder}`,
                    borderBottom: `2px solid ${inkBorder}`,
                    boxShadow: lit ? `0 0 12px ${tone.glow}` : "none",
                  }}
                />

                {/* Right Sculpted Era Card (outer wrapper keeps ParticleBurst unclipped) */}
                <div
                  style={{
                    position: "relative",
                    height: "100%",
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                    transform: `translateZ(${isTurning && lit ? 24 : 8}px) translateX(${((1 - pop) * 18).toFixed(1)}px)`,
                  }}
                >
                  {isTurning && lit && (
                    <ParticleBurst
                      triggerKey={`tp-portrait-${ms.id}`}
                      frame={age}
                      fps={fps}
                      count={18}
                      spread={160}
                      durationFrames={28}
                      particleSize={9}
                      colorPalette={[goldBeamMain, "#4EE89B", "#6BFFEC"]}
                    />
                  )}
                  <div
                    style={{
                      position: "relative",
                      flex: 1,
                      minHeight: 0,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: 8,
                      padding: "16px 20px",
                      background: lit
                        ? isTurning
                          ? isLight
                            ? "linear-gradient(135deg, #FFFDF5 0%, #F7EAD0 100%)"
                            : "linear-gradient(135deg, rgba(44, 38, 22, 0.98) 0%, rgba(16, 36, 30, 0.98) 100%)"
                          : cardSurfaceLit
                        : cardSurfaceIdle,
                      border: `${isTurning && lit ? 4 : 3}px solid ${lit ? (isTurning ? goldBeamMain : tone.main) : trackBevelInner}`,
                      boxShadow: lit
                        ? isTurning
                          ? `0 0 26px ${tone.glow}, 0 10px 22px rgba(0,0,0,${isLight ? "0.18" : "0.48"})`
                          : `0 6px 0 rgba(8,12,10,${isLight ? "0.18" : "0.62"})`
                        : "none",
                      clipPath: CHAMFER_MD,
                      opacity: lit ? Math.min(1, 0.35 + pop * 0.7) : 0.44,
                      boxSizing: "border-box",
                    }}
                  >

                  {/* Top Row: Year Plaque + Turning Point Flag + Metric Badge */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span
                        style={{
                          fontFamily: "var(--mc-font-numeral)",
                          fontSize: 24,
                          fontWeight: 900,
                          padding: "3px 12px",
                          background: lit ? tone.main : trackTroughBg,
                          color: lit ? tone.badgeText : cardTextMuted,
                          border: `2px solid ${inkBorder}`,
                        }}
                      >
                        {ms.year}
                      </span>
                      {isTurning && (
                        <span
                          style={{
                            fontFamily: "var(--mc-font-mono)",
                            fontSize: 17,
                            fontWeight: 900,
                            padding: "3px 10px",
                            background: isLight ? "#2A2117" : "#FFD54F",
                            color: isLight ? "#FFD54F" : "#181104",
                            border: `2px solid ${inkBorder}`,
                          }}
                        >
                          ★ 关键转折
                        </span>
                      )}
                    </div>

                    {ms.metric && (
                      <span
                        style={{
                          fontFamily: "var(--mc-font-mono)",
                          fontSize: 20,
                          fontWeight: 900,
                          color: lit ? tone.main : cardTextMuted,
                          background: lit ? tone.softBg : "transparent",
                          border: `2px solid ${lit ? tone.main : trackBevelInner}`,
                          padding: "3px 12px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {ms.metric}
                      </span>
                    )}
                  </div>

                  {/* Headline & Detail */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 5, minHeight: 0 }}>
                    <div
                      style={{
                        fontSize: 28,
                        fontWeight: 900,
                        lineHeight: 1.2,
                        color: lit ? cardTextPrimary : cardTextMuted,
                      }}
                    >
                      {ms.headline}
                    </div>
                    <div
                      style={{
                        fontSize: 22,
                        fontWeight: 700,
                        lineHeight: 1.38,
                        color: lit ? cardTextSecondary : cardTextMuted,
                      }}
                    >
                      {ms.detail}
                    </div>
                  </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Native 16:9 Upper Carved Voxel Chronicle Rail + Tall Sculpted Milestone Pillars */
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            gap: 0,
          }}
        >
          {/* Upper Horizontal Chronicle Rail Track + Beacons */}
          <div
            style={{
              position: "relative",
              flexShrink: 0,
              height: 178,
              display: "grid",
              gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
              gap: isFourCols ? 16 : 22,
              alignItems: "center",
              paddingTop: 4,
            }}
          >
            {/* Recessed Horizontal Voxel Track Channel */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: `${railInsetPct.toFixed(2)}%`,
                right: `${railInsetPct.toFixed(2)}%`,
                top: 98,
                height: 18,
                background: trackTroughBg,
                border: `3px solid ${inkBorder}`,
                boxShadow: isLight
                  ? "inset 0 3px 0 rgba(61,46,30,0.22), 0 3px 0 rgba(255,255,255,0.65)"
                  : "inset 0 3px 0 #040708, 0 3px 0 rgba(255,255,255,0.06)",
                zIndex: 1,
              }}
            >
              {/* Subtle pixel rail notch ruler */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backgroundImage: isLight
                    ? "repeating-linear-gradient(90deg, rgba(61,46,30,0.18) 0 2px, transparent 2px 24px)"
                    : "repeating-linear-gradient(90deg, rgba(154,181,179,0.2) 0 2px, transparent 2px 24px)",
                }}
              />
              {/* Glowing Sweeping Golden Redstone Beam */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: 0,
                  width: `${(cometProgress * 100).toFixed(2)}%`,
                  background: `linear-gradient(90deg, ${goldBeamMain} 0%, ${goldBeamBright} 86%, #FFFFFF 100%)`,
                  boxShadow: `0 0 22px ${isLight ? "rgba(200,125,10,0.52)" : "rgba(255,213,79,0.82)"}`,
                }}
              />
            </div>

            {/* Leading Golden Comet Head */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: `${cometLeftPct.toFixed(2)}%`,
                top: 107,
                width: 26,
                height: 26,
                transform: "translate(-50%, -50%) rotate(45deg)",
                background: "#FFFFFF",
                border: `4px solid ${goldBeamMain}`,
                boxShadow: `0 0 24px ${goldBeamMain}, 0 0 42px ${isLight ? "rgba(200,125,10,0.45)" : "rgba(255,213,79,0.75)"}`,
                zIndex: 4,
              }}
            />

            {/* Beacon Column Stations */}
            {safeMilestones.map((ms, idx) => {
              const tFrame = triggerFrames[idx];
              const lit = staticMode || f >= tFrame;
              const age = Math.max(0, f - tFrame);
              const pop = lit
                ? staticMode
                  ? 1
                  : evaluateSpring({ frame: age, fps, damping: 12, stiffness: 250, mass: 0.68 })
                : 0;
              const tone = getToneSpec(ms.tone ?? (ms.turningPoint ? "emerald" : "gold"), isLight);
              const isTurning = Boolean(ms.turningPoint);
              const iconName = ms.icon ?? DEFAULT_ERA_ICONS[idx % DEFAULT_ERA_ICONS.length];

              return (
                <div
                  key={`beacon-${ms.id}`}
                  style={{
                    position: "relative",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "flex-start",
                    zIndex: isTurning ? 6 : 3,
                  }}
                >
                  {/* Carved Year Stone Plaque */}
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "6px 18px",
                      background: lit
                        ? isTurning
                          ? isLight
                            ? "#2A2117"
                            : "linear-gradient(180deg, #FFD54F 0%, #D9A024 100%)"
                          : tone.main
                        : trackTroughBg,
                      color: lit
                        ? isTurning
                          ? isLight
                            ? "#FFD54F"
                            : "#181104"
                          : tone.badgeText
                        : cardTextMuted,
                      border: `3px solid ${inkBorder}`,
                      boxShadow: lit
                        ? `0 0 18px ${tone.glow}, 0 4px 0 ${inkBorder}`
                        : `0 3px 0 ${inkBorder}`,
                      clipPath: CHAMFER_SM,
                      fontFamily: "var(--mc-font-numeral)",
                      fontSize: isFourCols ? 24 : 26,
                      fontWeight: 900,
                      lineHeight: 1.05,
                      transform: `translateY(${((1 - pop) * -8).toFixed(1)}px) scale(${(0.9 + pop * 0.1).toFixed(3)})`,
                    }}
                  >
                    {isTurning && <span>★</span>}
                    <span>{ms.year}</span>
                  </div>

                  {/* Mini stem into ItemSlot */}
                  <div
                    aria-hidden="true"
                    style={{
                      width: 6,
                      height: 12,
                      background: lit ? tone.main : trackBevelInner,
                    }}
                  />

                  {/* Beacon ItemSlot perched directly on the Chronicle Rail */}
                  <div
                    style={{
                      position: "relative",
                      transform: `scale(${(0.86 + pop * 0.14).toFixed(3)})`,
                    }}
                  >
                    <ItemSlot
                      size={74}
                      selected={lit && (isTurning || idx === activeIndex)}
                      showTooltipOnHover={false}
                      item={{
                        id: ms.id,
                        name: ms.headline,
                        icon: iconName,
                        rarity: lit ? (isTurning ? "legendary" : tone.rarity) : "common",
                        enchanted: lit && isTurning,
                      }}
                    />
                  </div>

                  {/* Vertical Conduit Drop Pipe feeding straight into the Era Pillar below */}
                  <div
                    aria-hidden="true"
                    style={{
                      width: isTurning ? 12 : 10,
                      flex: 1,
                      minHeight: 24,
                      background: lit
                        ? `linear-gradient(180deg, ${goldBeamMain} 0%, ${tone.main} 100%)`
                        : trackTroughBg,
                      borderLeft: `2px solid ${inkBorder}`,
                      borderRight: `2px solid ${inkBorder}`,
                      boxShadow: lit ? `0 0 14px ${tone.glow}` : "none",
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Lower Sculpted Milestone Pillars (Full Remaining Height) */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: "grid",
              gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
              gap: isFourCols ? 16 : 22,
              alignItems: "stretch",
            }}
          >
            {safeMilestones.map((ms, idx) => {
              const tFrame = triggerFrames[idx];
              const lit = staticMode || f >= tFrame;
              const age = Math.max(0, f - tFrame);
              const pop = lit
                ? staticMode
                  ? 1
                  : evaluateSpring({ frame: age, fps, damping: 13, stiffness: 225, mass: 0.74 })
                : 0;
              const tone = getToneSpec(ms.tone ?? (ms.turningPoint ? "emerald" : "gold"), isLight);
              const isTurning = Boolean(ms.turningPoint);
              const barProgress = lit ? (staticMode ? 1 : easeOutCubic(Math.min(1, age / 20))) : 0;
              const filledSegments = Math.round(barProgress * 8);

              return (
                <div
                  key={`pillar-${ms.id}`}
                  style={{
                    position: "relative",
                    height: "100%",
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                    transform: `translateZ(${isTurning && lit ? 28 : 8}px) translateY(${((1 - pop) * 20).toFixed(1)}px) scale(${(0.95 + pop * 0.05).toFixed(3)})`,
                  }}
                >
                  {/* Turning Point Celebration Burst (unclipped outside chamfer frame) */}
                  {isTurning && lit && (
                    <ParticleBurst
                      triggerKey={`tp-land-${ms.id}`}
                      frame={age}
                      fps={fps}
                      count={22}
                      spread={175}
                      durationFrames={30}
                      particleSize={9}
                      colorPalette={[goldBeamMain, "#4EE89B", "#6BFFEC", "#FFFFFF"]}
                    />
                  )}

                  <div
                    style={{
                      position: "relative",
                      flex: 1,
                      minHeight: 0,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: 14,
                      padding: isFourCols ? "18px 18px 16px" : "22px 22px 18px",
                      background: lit
                        ? isTurning
                          ? isLight
                            ? "linear-gradient(180deg, #FFFDF5 0%, #F7E8C6 52%, #EFE0BE 100%)"
                            : "linear-gradient(180deg, rgba(46, 38, 20, 0.98) 0%, rgba(20, 36, 30, 0.98) 55%, rgba(12, 22, 20, 0.99) 100%)"
                          : cardSurfaceLit
                        : cardSurfaceIdle,
                      border: `${isTurning && lit ? 4 : 3}px solid ${
                        lit ? (isTurning ? goldBeamMain : tone.main) : trackBevelInner
                      }`,
                      boxShadow: lit
                        ? isTurning
                          ? `0 0 32px ${tone.glow}, inset 0 0 24px ${tone.softBg}, 0 14px 26px rgba(0,0,0,${isLight ? "0.18" : "0.52"})`
                          : `inset 2px 2px 0 ${isLight ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.08)"}, 0 8px 0 rgba(8,12,10,${isLight ? "0.18" : "0.65"})`
                        : "none",
                      clipPath: CHAMFER_MD,
                      opacity: lit ? Math.min(1, 0.35 + pop * 0.72) : 0.42,
                      boxSizing: "border-box",
                    }}
                  >

                  {/* Top Conduit Intake Socket + Era Index Row */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        paddingBottom: 10,
                        borderBottom: `2px solid ${lit ? (isLight ? "rgba(61,46,30,0.16)" : "rgba(255,255,255,0.12)") : "rgba(154,181,179,0.15)"}`,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "var(--mc-font-mono)",
                          fontSize: 16,
                          fontWeight: 900,
                          letterSpacing: "0.08em",
                          color: lit ? tone.main : cardTextMuted,
                        }}
                      >
                        ERA 0{idx + 1}
                      </span>

                      {isTurning ? (
                        <span
                          style={{
                            fontFamily: "var(--mc-font-mono)",
                            fontSize: 14,
                            fontWeight: 900,
                            padding: "3px 10px",
                            background: isLight ? "#2A2117" : "#FFD54F",
                            color: isLight ? "#FFD54F" : "#181104",
                            border: `2px solid ${inkBorder}`,
                          }}
                        >
                          ★ TURNING POINT
                        </span>
                      ) : (
                        <span
                          style={{
                            width: 12,
                            height: 12,
                            background: lit ? tone.main : trackBevelInner,
                            border: `2px solid ${inkBorder}`,
                            boxShadow: lit ? `0 0 10px ${tone.glow}` : "none",
                          }}
                        />
                      )}
                    </div>

                    {/* Headline */}
                    <div
                      style={{
                        fontSize: isFourCols ? 25 : 28,
                        fontWeight: 900,
                        lineHeight: 1.24,
                        color: lit ? cardTextPrimary : cardTextMuted,
                        textShadow: isLight ? "none" : "1px 1px 0 #070C0D",
                      }}
                    >
                      {ms.headline}
                    </div>

                    {/* Concise Narrative Detail */}
                    <div
                      style={{
                        fontSize: isFourCols ? 19 : 21,
                        fontWeight: 700,
                        lineHeight: 1.52,
                        color: lit ? cardTextSecondary : cardTextMuted,
                      }}
                    >
                      {ms.detail}
                    </div>
                  </div>

                  {/* Bottom Metric Plaque + Voxel Charge Bar */}
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                      paddingTop: 12,
                      borderTop: `2px dashed ${lit ? (isLight ? "rgba(61,46,30,0.2)" : "rgba(255,255,255,0.14)") : "rgba(154,181,179,0.15)"}`,
                    }}
                  >
                    {ms.metric && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                          padding: "8px 12px",
                          background: lit
                            ? isLight
                              ? tone.softBg
                              : "rgba(6, 11, 13, 0.72)"
                            : "rgba(0, 0, 0, 0.08)",
                          border: `2px solid ${lit ? tone.main : trackBevelInner}`,
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "var(--mc-font-mono)",
                            fontSize: 13,
                            fontWeight: 900,
                            color: lit ? cardTextMuted : cardTextMuted,
                            letterSpacing: "0.05em",
                          }}
                        >
                          KEY METRIC
                        </span>
                        <span
                          style={{
                            fontFamily: "var(--mc-font-numeral)",
                            fontSize: isFourCols ? 20 : 22,
                            fontWeight: 900,
                            color: lit ? tone.main : cardTextMuted,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {ms.metric}
                        </span>
                      </div>
                    )}

                    {/* Segmented Chronicle Charge Strip */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 5 }}>
                      {Array.from({ length: 8 }, (_, segIdx) => {
                        const segLit = lit && segIdx < filledSegments;
                        return (
                          <span
                            key={segIdx}
                            style={{
                              height: 10,
                              background: segLit
                                ? isTurning && segIdx >= 5
                                  ? goldBeamMain
                                  : tone.main
                                : isLight
                                  ? "rgba(61,46,30,0.14)"
                                  : "#162426",
                              border: `1.5px solid ${inkBorder}`,
                              boxShadow: segLit ? `0 0 8px ${tone.glow}` : "none",
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Climax Banner Gilded Strip */}
      {climaxBanner && (
        <div
          style={{
            position: "relative",
            flexShrink: 0,
            opacity: climaxLocked ? Math.min(1, 0.35 + climaxPop * 0.7) : 0.36,
            transform: climaxLocked
              ? `translateZ(26px) translateY(${((1 - climaxPop) * 14).toFixed(1)}px) scale(${(0.96 + climaxPop * 0.04).toFixed(3)})`
              : "none",
          }}
        >
          {climaxLocked && (
            <ParticleBurst
              triggerKey={`climax-${climaxAt}`}
              frame={Math.max(0, f - climaxAt)}
              fps={fps}
              count={20}
              spread={190}
              durationFrames={28}
              particleSize={9}
              colorPalette={[goldBeamMain, "#4EE89B", "#6BFFEC"]}
            />
          )}
          <GildedOctagonPanel
            chamfer={12}
            crownGems={climaxLocked}
            marquee={climaxLocked}
            staticMode={staticMode}
            accentColor={climaxLocked ? (isLight ? "#0F8A5F" : "#4EE89B") : goldBeamMain}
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
              <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
                <PixelIcon name="badge_trophy_gold" size={isPortrait ? 38 : 34} />
                <span
                  style={{
                    fontSize: isPortrait ? 25 : 23,
                    fontWeight: 900,
                    color: cardTextPrimary,
                    lineHeight: 1.25,
                  }}
                >
                  {climaxBanner}
                </span>
              </div>
              <span
                style={{
                  flexShrink: 0,
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: isPortrait ? 18 : 16,
                  fontWeight: 900,
                  padding: "5px 14px",
                  background: climaxLocked ? (isLight ? "#0F8A5F" : "#4EE89B") : trackTroughBg,
                  color: climaxLocked ? (isLight ? "#FFFFFF" : "#062115") : cardTextMuted,
                  border: `2px solid ${inkBorder}`,
                  whiteSpace: "nowrap",
                }}
              >
                {climaxLocked ? "✓ ERA COMPLETE" : "LOCKING..."}
              </span>
            </div>
          </GildedOctagonPanel>
        </div>
      )}
    </div>
  );
};
