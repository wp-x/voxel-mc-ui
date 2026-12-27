import React from "react";
import { PixelIcon, easeOutCubic, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps, RarityTier } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { ItemSlot } from "../../hud/ItemSlot";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { useVideoStage } from "../stage/VideoStage";

export type DossierTone = "gold" | "emerald" | "redstone" | "diamond";

export interface DossierSubjectTag {
  label: string;
  value: string;
  tone?: DossierTone;
}

export interface DossierSubject {
  name: string;
  role: string;
  avatarIcon?: CustomIconName;
  tags: DossierSubjectTag[];
}

export interface DossierClue {
  id: string;
  tag: string;
  headline: string;
  detail: string;
  icon?: CustomIconName;
  tone?: DossierTone;
}

export interface EvidenceDossierSceneProps extends MotionTimelineProps, McBaseProps {
  caseCode?: string;
  title: string;
  subject: DossierSubject;
  clues: DossierClue[];
  verdictStamp: string;
  verdictTone?: "emerald" | "gold" | "redstone";
}

interface DossierPalette {
  main: string;
  bright: string;
  softBg: string;
  badgeText: string;
  glow: string;
  rarity: RarityTier;
}

const DEFAULT_CLUE_ICONS: CustomIconName[] = [
  "map_scroll",
  "world_key_dungeon",
  "site_shield_verified",
];

function getDossierPalette(tone: DossierTone | undefined, isLight: boolean): DossierPalette {
  const key = tone ?? "gold";
  if (isLight) {
    switch (key) {
      case "emerald":
        return {
          main: "#0F8A5F",
          bright: "#18AB78",
          softBg: "rgba(15, 138, 95, 0.12)",
          badgeText: "#FFFFFF",
          glow: "rgba(15, 138, 95, 0.28)",
          rarity: "uncommon",
        };
      case "redstone":
        return {
          main: "#C63632",
          bright: "#E44A45",
          softBg: "rgba(198, 54, 50, 0.12)",
          badgeText: "#FFFFFF",
          glow: "rgba(198, 54, 50, 0.30)",
          rarity: "hidden",
        };
      case "diamond":
        return {
          main: "#0E7490",
          bright: "#1595B8",
          softBg: "rgba(14, 116, 144, 0.12)",
          badgeText: "#FFFFFF",
          glow: "rgba(14, 116, 144, 0.28)",
          rarity: "rare",
        };
      case "gold":
      default:
        return {
          main: "#B87314",
          bright: "#DA9327",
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
        bright: "#8BFFC5",
        softBg: "rgba(78, 232, 155, 0.15)",
        badgeText: "#062115",
        glow: "rgba(78, 232, 155, 0.44)",
        rarity: "uncommon",
      };
    case "redstone":
      return {
        main: "#EF5350",
        bright: "#FF9B99",
        softBg: "rgba(239, 83, 80, 0.18)",
        badgeText: "#FFFFFF",
        glow: "rgba(239, 83, 80, 0.46)",
        rarity: "hidden",
      };
    case "diamond":
      return {
        main: "#6BFFEC",
        bright: "#B6FFF6",
        softBg: "rgba(107, 255, 236, 0.14)",
        badgeText: "#051F24",
        glow: "rgba(107, 255, 236, 0.42)",
        rarity: "rare",
      };
    case "gold":
    default:
      return {
        main: "#FFD54F",
        bright: "#FFF2B2",
        softBg: "rgba(255, 213, 79, 0.16)",
        badgeText: "#181104",
        glow: "rgba(255, 213, 79, 0.46)",
        rarity: "legendary",
      };
  }
}

const CHAMFER_SM =
  "polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px)";
const CHAMFER_MD =
  "polygon(12px 0, calc(100% - 12px) 0, 100% 12px, 100% calc(100% - 12px), calc(100% - 12px) 100%, 12px 100%, 0 calc(100% - 12px), 0 12px)";

/**
 * Voxel Detective & Intelligence Dossier Board for profiles, investigations, financial deep-dives,
 * and fact-checking explainers. Connects a Hero Subject Profile to pinned Evidence Clue Cards via
 * taut glowing investigation strings and slams down a physical angled Verdict Stamp at f ≈ 76.
 */
export const EvidenceDossierScene: React.FC<EvidenceDossierSceneProps> = ({
  caseCode = "CASE #042",
  title,
  subject,
  clues,
  verdictStamp,
  verdictTone = "emerald",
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

  const safeClues = clues.slice(0, 4);
  const clueCount = Math.max(1, safeClues.length);
  const clueStartBase = 16;
  const clueStagger = 16;
  const stringDrawFrames = 10;
  const clueTriggerFrames = safeClues.map((_, idx) => clueStartBase + idx * clueStagger);
  const stampFrame = Math.max(76, clueStartBase + clueCount * clueStagger + 12);
  const settledFrame = stampFrame + 24;
  const f = staticMode ? settledFrame : (controlledFrame ?? stage.frame);

  const boardPop = staticMode
    ? 1
    : evaluateSpring({ frame: f, fps, damping: 16, stiffness: 210, mass: 0.78 });

  const linkedCount = staticMode
    ? clueCount
    : clueTriggerFrames.filter((tf) => f >= tf + stringDrawFrames - 2).length;

  const verdictSpec = getDossierPalette(verdictTone, isLight);
  const stampActive = staticMode || f >= stampFrame;
  const stampAge = Math.max(0, f - stampFrame);

  // Heavy physical stamp slam physics
  let stampScale = 1;
  let stampTranslateY = 0;
  let stampRotate = -6.5;
  let stampOpacity = 0;
  let impactShakeX = 0;
  let impactShakeY = 0;

  if (staticMode) {
    stampOpacity = 1;
    stampScale = 1;
    stampTranslateY = 0;
    stampRotate = -6.5;
  } else if (stampActive) {
    if (stampAge < 5) {
      const t = stampAge / 5;
      const slam = t * t;
      stampOpacity = Math.min(1, t * 2.5);
      stampScale = 2.25 - 1.33 * slam;
      stampTranslateY = -44 * (1 - slam);
      stampRotate = -16 + 9.5 * slam;
    } else {
      const recoil = evaluateSpring({
        frame: stampAge - 5,
        fps,
        damping: 10,
        stiffness: 290,
        mass: 0.65,
      });
      stampOpacity = 1;
      stampScale = 0.92 + 0.08 * recoil;
      stampTranslateY = 0;
      stampRotate = -6.5;
    }

    if (stampAge >= 4 && stampAge <= 14) {
      const dt = stampAge - 4;
      const decay = Math.exp(-dt * 0.34);
      impactShakeX = Math.sin(dt * 3.1) * 5.5 * decay;
      impactShakeY = Math.cos(dt * 2.7) * 4 * decay;
    }
  }

  // Theme-adaptive surface palette
  const inkBorder = isLight ? "#3D2E1E" : "#0A1011";
  const textPrimary = isLight ? "#1F1914" : "#F4F9F7";
  const textSecondary = isLight ? "#4B3E31" : "#C9D8D3";
  const textMuted = isLight ? "#7A6A58" : "#8EA5A1";
  const plaqueBg = isLight
    ? "linear-gradient(180deg, rgba(255, 252, 244, 0.98) 0%, rgba(242, 232, 211, 0.98) 100%)"
    : "linear-gradient(180deg, rgba(22, 34, 36, 0.96) 0%, rgba(12, 20, 22, 0.98) 100%)";
  const clueCardBgLit = isLight
    ? "linear-gradient(180deg, rgba(255, 253, 248, 0.98) 0%, rgba(247, 239, 223, 0.98) 100%)"
    : "linear-gradient(180deg, rgba(25, 36, 38, 0.96) 0%, rgba(14, 22, 24, 0.98) 100%)";
  const clueCardBgIdle = isLight
    ? "rgba(237, 226, 204, 0.62)"
    : "rgba(12, 20, 22, 0.56)";
  const sunkenBg = isLight ? "#E6D8BE" : "#080F11";
  const dividerColor = isLight ? "rgba(61, 46, 30, 0.22)" : "rgba(154, 181, 179, 0.22)";
  const goldAccent = isLight ? "#B87314" : "#FFD54F";

  // Corkboard / Blueprint subtle inner board texture
  const boardTextureBg: React.CSSProperties = isLight
    ? {
        backgroundColor: "rgba(235, 222, 196, 0.42)",
        backgroundImage:
          "linear-gradient(rgba(98, 76, 48, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(98, 76, 48, 0.08) 1px, transparent 1px), radial-gradient(rgba(98, 76, 48, 0.14) 1.2px, transparent 1.2px)",
        backgroundSize: "32px 32px, 32px 32px, 16px 16px",
      }
    : {
        backgroundColor: "rgba(7, 13, 15, 0.52)",
        backgroundImage:
          "linear-gradient(rgba(107, 255, 236, 0.065) 1px, transparent 1px), linear-gradient(90deg, rgba(107, 255, 236, 0.065) 1px, transparent 1px), radial-gradient(rgba(255, 213, 79, 0.12) 1px, transparent 1px)",
        backgroundSize: "32px 32px, 32px 32px, 16px 16px",
      };

  const renderVerdictStamp = (compactPortrait: boolean) => {
    if (!stampActive) return null;
    const verdictIcon: CustomIconName =
      verdictTone === "redstone"
        ? "warning"
        : verdictTone === "gold"
          ? "badge_medal_valor"
          : "site_shield_verified";

    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
          zIndex: 20,
        }}
      >
        <div
          style={{
            position: "relative",
            display: "inline-flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            opacity: stampOpacity,
            transform: `translateY(${stampTranslateY.toFixed(1)}px) rotate(${stampRotate.toFixed(1)}deg) scale(${stampScale.toFixed(3)})`,
          }}
        >
          <ParticleBurst
            triggerKey={`verdict-slam-${stampFrame}`}
            frame={Math.max(0, stampAge - 3)}
            fps={fps}
            count={22}
            spread={175}
            durationFrames={30}
            particleSize={9}
            colorPalette={[verdictSpec.main, goldAccent, "#FFFFFF"]}
          />
          <div
            style={{
              padding: compactPortrait ? "12px 26px" : "10px 22px",
              background: isLight
                ? "rgba(255, 251, 240, 0.96)"
                : "rgba(10, 16, 18, 0.94)",
              border: `5px solid ${verdictSpec.main}`,
              boxShadow: `0 0 0 3px ${inkBorder}, 0 0 26px ${verdictSpec.glow}, inset 0 0 18px ${verdictSpec.softBg}`,
              clipPath: CHAMFER_SM,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 4,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontFamily: "var(--mc-font-mono)",
                fontSize: compactPortrait ? 16 : 13,
                fontWeight: 900,
                letterSpacing: "0.14em",
                color: verdictSpec.main,
                borderBottom: `2px dashed ${verdictSpec.main}`,
                paddingBottom: 3,
                width: "100%",
                justifyContent: "center",
              }}
            >
              <PixelIcon name={verdictIcon} size={compactPortrait ? 20 : 18} />
              <span>OFFICIAL VERDICT</span>
            </div>
            <div
              style={{
                fontSize: compactPortrait ? 38 : 32,
                fontWeight: 900,
                letterSpacing: "0.08em",
                lineHeight: 1.1,
                color: verdictSpec.main,
                textShadow: isLight ? "none" : `0 0 14px ${verdictSpec.glow}, 2px 2px 0 #070C0D`,
                whiteSpace: "nowrap",
              }}
            >
              {verdictStamp}
            </div>
          </div>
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
        display: "flex",
        alignItems: "stretch",
        justifyContent: "center",
        boxSizing: "border-box",
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          boxSizing: "border-box",
          opacity: Math.min(1, boardPop * 1.45),
          transform: `translateY(${((1 - boardPop) * 18).toFixed(1)}px) scale(${(0.96 + boardPop * 0.04).toFixed(3)})`,
        }}
      >
        <GildedOctagonPanel
          chamfer={16}
          crownGems
          marquee={stampActive}
          staticMode={staticMode}
          accentColor={stampActive ? verdictSpec.main : goldAccent}
          height="100%"
          padding={isPortrait ? "18px 20px" : "20px 26px"}
          style={{ boxSizing: "border-box" }}
        >
          {/* Top Dossier Header Bar */}
          <div
            style={{
              flexShrink: 0,
              display: "flex",
              flexDirection: isPortrait ? "column" : "row",
              alignItems: isPortrait ? "stretch" : "center",
              justifyContent: "space-between",
              gap: isPortrait ? 10 : 16,
              paddingBottom: isPortrait ? 12 : 14,
              marginBottom: isPortrait ? 14 : 16,
              borderBottom: `3px solid ${dividerColor}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
              <span
                style={{
                  flexShrink: 0,
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: isPortrait ? 19 : 17,
                  fontWeight: 900,
                  letterSpacing: "0.08em",
                  padding: "6px 14px",
                  background: isLight ? "#2A2117" : "#FFD54F",
                  color: isLight ? "#FFD54F" : "#181104",
                  border: `3px solid ${inkBorder}`,
                  boxShadow: "2px 2px 0 rgba(0,0,0,0.35)",
                }}
              >
                {caseCode}
              </span>
              <PixelIcon name="web_newspaper_press" size={isPortrait ? 38 : 36} />
              <div
                style={{
                  fontSize: isPortrait ? 34 : 30,
                  fontWeight: 900,
                  lineHeight: 1.18,
                  color: textPrimary,
                  textShadow: isLight ? "0 1px 0 rgba(255,255,255,0.85)" : "2px 2px 0 #091011",
                  whiteSpace: isPortrait ? "normal" : "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {title}
              </div>
            </div>

            {/* Live CLUES X/3 LINKED Indicator */}
            <div
              style={{
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: isPortrait ? "space-between" : "flex-end",
                gap: 12,
                padding: "7px 14px",
                background: sunkenBg,
                border: `3px solid ${linkedCount >= clueCount ? verdictSpec.main : goldAccent}`,
                boxShadow: linkedCount >= clueCount ? `0 0 14px ${verdictSpec.glow}` : "none",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {safeClues.map((cl, idx) => {
                  const isLinked = staticMode || f >= clueTriggerFrames[idx] + stringDrawFrames - 2;
                  const cTone = getDossierPalette(cl.tone, isLight);
                  return (
                    <span
                      key={cl.id}
                      style={{
                        width: 14,
                        height: 14,
                        background: isLinked ? cTone.main : isLight ? "#C5B598" : "#1D2C30",
                        border: `2px solid ${inkBorder}`,
                        boxShadow: isLinked ? `0 0 10px ${cTone.glow}` : "none",
                      }}
                    />
                  );
                })}
              </div>
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: isPortrait ? 19 : 17,
                  fontWeight: 900,
                  color: linkedCount >= clueCount ? verdictSpec.main : goldAccent,
                  whiteSpace: "nowrap",
                }}
              >
                CLUES {linkedCount}/{clueCount} LINKED
              </span>
            </div>
          </div>

          {/* Main Corkboard / Blueprint Workspace */}
          <div
            style={{
              position: "relative",
              flex: 1,
              minHeight: 0,
              padding: isPortrait ? "14px 14px" : "18px 20px",
              border: `3px solid ${inkBorder}`,
              boxShadow: isLight
                ? "inset 3px 3px 0 rgba(61,46,30,0.16)"
                : "inset 3px 3px 0 rgba(0,0,0,0.55)",
              display: "flex",
              flexDirection: "column",
              boxSizing: "border-box",
              ...boardTextureBg,
            }}
          >
            {isPortrait ? (
              /* Native 9:16 Vertical Investigation Dossier */
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 16,
                }}
              >
                {/* Top Compact Subject Profile Strip */}
                <div
                  style={{
                    flexShrink: 0,
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    padding: "16px 18px",
                    background: plaqueBg,
                    border: `3px solid ${goldAccent}`,
                    clipPath: CHAMFER_MD,
                    boxShadow: `0 6px 14px rgba(0,0,0,${isLight ? "0.14" : "0.42"})`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <ItemSlot
                      size={84}
                      selected
                      showTooltipOnHover={false}
                      item={{
                        id: subject.name,
                        name: subject.name,
                        icon: subject.avatarIcon ?? "avatar_scholar",
                        rarity: "legendary",
                      }}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontFamily: "var(--mc-font-mono)",
                          fontSize: 15,
                          fontWeight: 900,
                          color: goldAccent,
                          letterSpacing: "0.08em",
                        }}
                      >
                        SUBJECT DOSSIER
                      </div>
                      <div
                        style={{
                          fontSize: 32,
                          fontWeight: 900,
                          lineHeight: 1.15,
                          color: textPrimary,
                          marginTop: 2,
                        }}
                      >
                        {subject.name}
                      </div>
                      <div
                        style={{
                          fontSize: 21,
                          fontWeight: 800,
                          color: textSecondary,
                          marginTop: 2,
                        }}
                      >
                        {subject.role}
                      </div>
                    </div>
                  </div>

                  {/* Subject Key-Metric Tags */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: `repeat(${Math.min(3, Math.max(1, subject.tags.length))}, minmax(0, 1fr))`,
                      gap: 10,
                    }}
                  >
                    {subject.tags.slice(0, 3).map((tag) => {
                      const tSpec = getDossierPalette(tag.tone, isLight);
                      return (
                        <div
                          key={tag.label}
                          style={{
                            padding: "8px 10px",
                            background: sunkenBg,
                            border: `2px solid ${tSpec.main}`,
                            display: "flex",
                            flexDirection: "column",
                            gap: 2,
                          }}
                        >
                          <span
                            style={{
                              fontFamily: "var(--mc-font-mono)",
                              fontSize: 14,
                              fontWeight: 800,
                              color: textMuted,
                            }}
                          >
                            {tag.label}
                          </span>
                          <span
                            style={{
                              fontSize: 21,
                              fontWeight: 900,
                              color: tSpec.main,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {tag.value}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Middle Vertical Linked Clue Cards */}
                <div
                  style={{
                    position: "relative",
                    flex: 1,
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 14,
                    paddingLeft: 32,
                  }}
                >
                  {/* Vertical Investigation String Spine */}
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      left: 10,
                      top: -16,
                      bottom: 28,
                      width: 6,
                      background: isLight ? "rgba(61,46,30,0.2)" : "rgba(154,181,179,0.22)",
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        height: `${Math.min(100, Math.round((linkedCount / clueCount) * 100))}%`,
                        background: `linear-gradient(180deg, ${goldAccent} 0%, ${verdictSpec.main} 100%)`,
                        boxShadow: `0 0 12px ${verdictSpec.glow}`,
                      }}
                    />
                  </div>

                  {safeClues.map((clue, idx) => {
                    const tf = clueTriggerFrames[idx];
                    const active = staticMode || f >= tf;
                    const age = Math.max(0, f - tf);
                    const taut = staticMode ? 1 : easeOutCubic(Math.min(1, age / stringDrawFrames));
                    const pop = active
                      ? staticMode
                        ? 1
                        : evaluateSpring({ frame: age, fps, damping: 14, stiffness: 235, mass: 0.72 })
                      : 0;
                    const cSpec = getDossierPalette(clue.tone, isLight);
                    const cIcon = clue.icon ?? DEFAULT_CLUE_ICONS[idx % DEFAULT_CLUE_ICONS.length];

                    return (
                      <div
                        key={clue.id}
                        style={{
                          position: "relative",
                          flex: 1,
                          minHeight: 0,
                          display: "flex",
                          flexDirection: "column",
                        }}
                      >
                        {/* Horizontal string stub + pushpin (outside clipPath so never clipped) */}
                        <div
                          aria-hidden="true"
                          style={{
                            position: "absolute",
                            left: -22,
                            top: "50%",
                            width: Math.round(22 * taut),
                            height: 4,
                            transform: "translateY(-50%)",
                            background: cSpec.main,
                            boxShadow: active ? `0 0 10px ${cSpec.glow}` : "none",
                            zIndex: 3,
                          }}
                        />
                        <span
                          aria-hidden="true"
                          style={{
                            position: "absolute",
                            left: -26,
                            top: "50%",
                            width: 12,
                            height: 12,
                            transform: "translateY(-50%)",
                            background: active ? cSpec.main : textMuted,
                            border: `2px solid ${inkBorder}`,
                            zIndex: 4,
                          }}
                        />

                        <div
                          style={{
                            position: "relative",
                            flex: 1,
                            minHeight: 0,
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "center",
                            gap: 8,
                            padding: "14px 18px",
                            background: active ? clueCardBgLit : clueCardBgIdle,
                            border: `3px solid ${active ? cSpec.main : dividerColor}`,
                            clipPath: CHAMFER_SM,
                            opacity: active ? Math.min(1, 0.38 + pop * 0.65) : 0.42,
                            transform: `translateX(${((1 - pop) * 14).toFixed(1)}px)`,
                            boxSizing: "border-box",
                          }}
                        >

                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <PixelIcon name={cIcon} size={34} />
                            <span
                              style={{
                                fontFamily: "var(--mc-font-mono)",
                                fontSize: 18,
                                fontWeight: 900,
                                padding: "3px 10px",
                                background: active ? cSpec.main : sunkenBg,
                                color: active ? cSpec.badgeText : textMuted,
                                border: `2px solid ${inkBorder}`,
                              }}
                            >
                              0{idx + 1} · {clue.tag}
                            </span>
                          </div>
                          <span
                            style={{
                              fontFamily: "var(--mc-font-mono)",
                              fontSize: 16,
                              fontWeight: 900,
                              color: active ? cSpec.main : textMuted,
                            }}
                          >
                            {active ? "● LINKED" : "○ PENDING"}
                          </span>
                        </div>

                        <div style={{ fontSize: 26, fontWeight: 900, color: active ? textPrimary : textMuted, lineHeight: 1.2 }}>
                          {clue.headline}
                        </div>
                        <div style={{ fontSize: 21, fontWeight: 700, color: active ? textSecondary : textMuted, lineHeight: 1.36 }}>
                          {clue.detail}
                        </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Slamming Verdict Stamp Tray */}
                <div
                  style={{
                    flexShrink: 0,
                    minHeight: 112,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "10px 16px",
                    background: sunkenBg,
                    border: `3px dashed ${stampActive ? verdictSpec.main : dividerColor}`,
                    position: "relative",
                  }}
                >
                  {!stampActive && (
                    <span
                      style={{
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: 20,
                        fontWeight: 900,
                        letterSpacing: "0.1em",
                        color: textMuted,
                      }}
                    >
                      AWAITING VERDICT SEAL...
                    </span>
                  )}
                  {renderVerdictStamp(true)}
                </div>
              </div>
            ) : (
              /* Native 16:9 Dual-Column Corkboard: 38% Hero Subject Profile + SVG Investigation Strings + 62% Pinned Clue Cards */
              <div
                style={{
                  position: "relative",
                  flex: 1,
                  minHeight: 0,
                  display: "grid",
                  gridTemplateColumns: "38% 6% 56%",
                  alignItems: "stretch",
                }}
              >
                {/* SVG Investigation Link Strings Layer (aligned pin-to-pin across the 6% cord channel) */}
                <svg
                  viewBox="0 0 1000 600"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    pointerEvents: "none",
                    zIndex: 5,
                    overflow: "visible",
                  }}
                >
                  {safeClues.map((clue, idx) => {
                    const tf = clueTriggerFrames[idx];
                    const age = Math.max(0, f - tf);
                    const progress = staticMode
                      ? 1
                      : f < tf
                        ? 0
                        : easeOutCubic(Math.min(1, age / stringDrawFrames));
                    const cSpec = getDossierPalette(clue.tone ?? "gold", isLight);

                    // Left anchor cluster along the Subject Profile right border (x = 378)
                    const startX = 378;
                    const startY =
                      clueCount === 1
                        ? 300
                        : 215 + (idx / Math.max(1, clueCount - 1)) * 170;

                    // Right target center on each Clue Card left border (x = 442)
                    const endX = 442;
                    const endY = ((idx + 0.5) / clueCount) * 600;

                    // Subtle bow that snaps taut right as the string lands
                    const snapVib =
                      !staticMode && age >= stringDrawFrames && age <= stringDrawFrames + 12
                        ? Math.sin((age - stringDrawFrames) * 1.9) * 14 * Math.exp(-(age - stringDrawFrames) * 0.25)
                        : 0;
                    const curX = startX + (endX - startX) * progress;
                    const curY = startY + (endY - startY) * progress;
                    const midX = (startX + curX) / 2;
                    const midY = (startY + curY) / 2 + snapVib;

                    // Faint blueprint guide wire before linking
                    const guidePath = `M ${startX} ${startY} L ${endX} ${endY}`;
                    const livePath = `M ${startX} ${startY} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${curX.toFixed(1)} ${curY.toFixed(1)}`;

                    return (
                      <g key={`wire-${clue.id}`}>
                        <path
                          d={guidePath}
                          fill="none"
                          stroke={isLight ? "rgba(61,46,30,0.22)" : "rgba(154,181,179,0.22)"}
                          strokeWidth={2}
                          strokeDasharray="6 6"
                          vectorEffect="non-scaling-stroke"
                        />
                        {progress > 0 && (
                          <>
                            {/* Outer glowing energy cord */}
                            <path
                              d={livePath}
                              fill="none"
                              stroke={cSpec.main}
                              strokeWidth={6}
                              strokeOpacity={isLight ? 0.26 : 0.36}
                              vectorEffect="non-scaling-stroke"
                            />
                            {/* Crisp primary investigation string */}
                            <path
                              d={livePath}
                              fill="none"
                              stroke={cSpec.main}
                              strokeWidth={3}
                              vectorEffect="non-scaling-stroke"
                            />
                            {/* Specular core highlight */}
                            <path
                              d={livePath}
                              fill="none"
                              stroke={cSpec.bright}
                              strokeWidth={1.2}
                              strokeDasharray="10 8"
                              vectorEffect="non-scaling-stroke"
                            />
                          </>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Left 38%: Hero Subject Profile Plaque (outer wrapper keeps pins & stamp burst unclipped) */}
                <div
                  style={{
                    position: "relative",
                    height: "100%",
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                    transform: `translate(${impactShakeX.toFixed(1)}px, ${impactShakeY.toFixed(1)}px)`,
                    zIndex: 7,
                  }}
                >
                  {/* Brass Anchor Studs on Right Border (matching SVG startY) */}
                  {safeClues.map((clue, idx) => {
                    const isLit = staticMode || f >= clueTriggerFrames[idx];
                    const cSpec = getDossierPalette(clue.tone ?? "gold", isLight);
                    const topPct =
                      clueCount === 1
                        ? 50
                        : 35.8 + (idx / Math.max(1, clueCount - 1)) * 28.4;
                    return (
                      <span
                        key={`stud-${clue.id}`}
                        aria-hidden="true"
                        style={{
                          position: "absolute",
                          right: -7,
                          top: `${topPct.toFixed(1)}%`,
                          width: 15,
                          height: 15,
                          transform: "translateY(-50%)",
                          background: isLit ? cSpec.main : sunkenBg,
                          border: `2.5px solid ${inkBorder}`,
                          boxShadow: isLit ? `0 0 10px ${cSpec.glow}` : "none",
                          zIndex: 10,
                        }}
                      />
                    );
                  })}

                  <div
                    style={{
                      position: "relative",
                      flex: 1,
                      minHeight: 0,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: 14,
                      padding: "20px 22px",
                      background: plaqueBg,
                      border: `4px solid ${stampActive ? verdictSpec.main : goldAccent}`,
                      boxShadow: isLight
                        ? "inset 2px 2px 0 rgba(255,255,255,0.85), 0 8px 18px rgba(61,46,30,0.16)"
                        : "inset 2px 2px 0 rgba(255,255,255,0.08), 0 12px 26px rgba(0,0,0,0.48)",
                      clipPath: CHAMFER_MD,
                      boxSizing: "border-box",
                    }}
                  >

                  {/* Top Profile Classification Strip */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingBottom: 10,
                      borderBottom: `2px solid ${dividerColor}`,
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 14,
                      fontWeight: 900,
                      letterSpacing: "0.08em",
                    }}
                  >
                    <span style={{ color: goldAccent }}>SUBJECT PROFILE</span>
                    <span style={{ color: stampActive ? verdictSpec.main : textMuted }}>
                      {stampActive ? "● CLOSED" : "● ANALYZING"}
                    </span>
                  </div>

                  {/* Hero Avatar ItemSlot (96px) + Name & Role */}
                  <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                    <div
                      style={{
                        padding: 5,
                        background: sunkenBg,
                        border: `3px solid ${goldAccent}`,
                        boxShadow: `0 0 18px ${isLight ? "rgba(184,115,20,0.22)" : "rgba(255,213,79,0.28)"}`,
                        flexShrink: 0,
                      }}
                    >
                      <ItemSlot
                        size={96}
                        selected
                        showTooltipOnHover={false}
                        item={{
                          id: subject.name,
                          name: subject.name,
                          icon: subject.avatarIcon ?? "avatar_scholar",
                          rarity: "legendary",
                          enchanted: stampActive,
                        }}
                      />
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontSize: 32,
                          fontWeight: 900,
                          lineHeight: 1.18,
                          color: textPrimary,
                          textShadow: isLight ? "none" : "2px 2px 0 #070C0D",
                        }}
                      >
                        {subject.name}
                      </div>
                      <div
                        style={{
                          fontSize: 20,
                          fontWeight: 800,
                          lineHeight: 1.32,
                          color: textSecondary,
                          marginTop: 6,
                        }}
                      >
                        {subject.role}
                      </div>
                    </div>
                  </div>

                  {/* Structured Key-Metric Tags */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {subject.tags.slice(0, 3).map((tag) => {
                      const tSpec = getDossierPalette(tag.tone, isLight);
                      return (
                        <div
                          key={tag.label}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 12,
                            padding: "10px 14px",
                            background: sunkenBg,
                            borderLeft: `6px solid ${tSpec.main}`,
                            borderTop: `2px solid ${dividerColor}`,
                            borderRight: `2px solid ${dividerColor}`,
                            borderBottom: `2px solid ${dividerColor}`,
                          }}
                        >
                          <span
                            style={{
                              fontFamily: "var(--mc-font-mono)",
                              fontSize: 16,
                              fontWeight: 800,
                              color: textMuted,
                            }}
                          >
                            {tag.label}
                          </span>
                          <span
                            style={{
                              fontFamily: "var(--mc-font-numeral)",
                              fontSize: 21,
                              fontWeight: 900,
                              color: tSpec.main,
                              textAlign: "right",
                            }}
                          >
                            {tag.value}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Reserved Conclusion Stamp Zone (bottom of Subject Profile) */}
                  <div
                    style={{
                      position: "relative",
                      minHeight: 108,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "8px 10px",
                      background: isLight
                        ? "rgba(61, 46, 30, 0.05)"
                        : "rgba(5, 10, 12, 0.56)",
                      border: `2px dashed ${stampActive ? verdictSpec.main : dividerColor}`,
                    }}
                  >
                    {!stampActive && (
                      <span
                        style={{
                          fontFamily: "var(--mc-font-mono)",
                          fontSize: 16,
                          fontWeight: 900,
                          letterSpacing: "0.1em",
                          color: textMuted,
                        }}
                      >
                        VERDICT SEAL · PENDING
                      </span>
                    )}
                  </div>
                  </div>

                  {/* Unclipped Slamming Verdict Stamp anchored over the bottom seal tray */}
                  <div
                    style={{
                      position: "absolute",
                      left: 22,
                      right: 22,
                      bottom: 20,
                      height: 108,
                      pointerEvents: "none",
                      zIndex: 18,
                    }}
                  >
                    {renderVerdictStamp(false)}
                  </div>
                </div>

                {/* Middle 6% Cord Gutter Spacer */}
                <div aria-hidden="true" />

                {/* Right 56%: 3 Pinned Clue Cards Stacked Cleanly */}
                <div
                  style={{
                    height: "100%",
                    minHeight: 0,
                    display: "grid",
                    gridTemplateRows: `repeat(${clueCount}, minmax(0, 1fr))`,
                    gap: 16,
                    zIndex: 6,
                  }}
                >
                  {safeClues.map((clue, idx) => {
                    const tf = clueTriggerFrames[idx];
                    const linkLanded = tf + stringDrawFrames - 2;
                    const active = staticMode || f >= tf;
                    const landed = staticMode || f >= linkLanded;
                    const age = Math.max(0, f - linkLanded);
                    const pop = landed
                      ? staticMode
                        ? 1
                        : evaluateSpring({ frame: age, fps, damping: 13, stiffness: 240, mass: 0.72 })
                      : active
                        ? 0.28
                        : 0;
                    const cSpec = getDossierPalette(clue.tone ?? "gold", isLight);
                    const cIcon = clue.icon ?? DEFAULT_CLUE_ICONS[idx % DEFAULT_CLUE_ICONS.length];

                    return (
                      <div
                        key={clue.id}
                        style={{
                          position: "relative",
                          height: "100%",
                          minHeight: 0,
                          display: "flex",
                          flexDirection: "column",
                          transform: `translateZ(${landed ? 16 : 2}px) translateX(${((1 - pop) * 14).toFixed(1)}px) scale(${(0.97 + pop * 0.03).toFixed(3)})`,
                        }}
                      >
                        {/* Left-edge Brass Pushpin where the SVG cord snaps in (unclipped outside chamfer) */}
                        <span
                          aria-hidden="true"
                          style={{
                            position: "absolute",
                            left: -8,
                            top: "50%",
                            width: 16,
                            height: 16,
                            transform: "translateY(-50%)",
                            background: landed ? cSpec.main : sunkenBg,
                            border: `3px solid ${inkBorder}`,
                            boxShadow: landed ? `0 0 12px ${cSpec.glow}` : "none",
                            zIndex: 10,
                          }}
                        />

                        <div
                          style={{
                            position: "relative",
                            flex: 1,
                            minHeight: 0,
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            gap: 10,
                            padding: "16px 22px 16px 26px",
                            background: landed ? clueCardBgLit : clueCardBgIdle,
                            border: `3px solid ${landed ? cSpec.main : dividerColor}`,
                            boxShadow: landed
                              ? isLight
                                ? "inset 2px 2px 0 rgba(255,255,255,0.85), 0 6px 0 rgba(61,46,30,0.16)"
                                : `inset 2px 2px 0 rgba(255,255,255,0.06), 0 0 18px ${cSpec.softBg}, 0 6px 0 rgba(8,12,10,0.65)`
                              : "none",
                            clipPath: CHAMFER_SM,
                            opacity: landed ? Math.min(1, 0.4 + pop * 0.65) : 0.44,
                            boxSizing: "border-box",
                          }}
                        >

                        {/* Clue Header Row */}
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                            <span
                              style={{
                                fontFamily: "var(--mc-font-mono)",
                                fontSize: 16,
                                fontWeight: 900,
                                padding: "4px 12px",
                                background: landed ? cSpec.main : sunkenBg,
                                color: landed ? cSpec.badgeText : textMuted,
                                border: `2px solid ${inkBorder}`,
                                flexShrink: 0,
                              }}
                            >
                              CLUE 0{idx + 1} · {clue.tag}
                            </span>
                            <span
                              style={{
                                fontSize: 24,
                                fontWeight: 900,
                                color: landed ? textPrimary : textMuted,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {clue.headline}
                            </span>
                          </div>

                          <span
                            style={{
                              flexShrink: 0,
                              fontFamily: "var(--mc-font-mono)",
                              fontSize: 15,
                              fontWeight: 900,
                              padding: "4px 10px",
                              background: landed ? cSpec.softBg : "transparent",
                              color: landed ? cSpec.main : textMuted,
                              border: `2px solid ${landed ? cSpec.main : dividerColor}`,
                            }}
                          >
                            {landed ? "✓ LINKED" : "QUEUED"}
                          </span>
                        </div>

                        {/* Clue Evidence Body */}
                        <div style={{ display: "flex", alignItems: "center", gap: 16, flex: 1, minHeight: 0 }}>
                          <div
                            style={{
                              width: 58,
                              height: 58,
                              flexShrink: 0,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              background: sunkenBg,
                              border: `2.5px solid ${landed ? cSpec.main : dividerColor}`,
                            }}
                          >
                            <PixelIcon name={cIcon} size={38} />
                          </div>
                          <div
                            style={{
                              fontSize: 19,
                              fontWeight: 700,
                              lineHeight: 1.44,
                              color: landed ? textSecondary : textMuted,
                              flex: 1,
                              minWidth: 0,
                            }}
                          >
                            {clue.detail}
                          </div>
                        </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </GildedOctagonPanel>
      </div>
    </div>
  );
};
