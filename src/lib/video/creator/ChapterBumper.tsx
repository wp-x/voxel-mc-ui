import React from "react";
import { MC_RARITY_SPECS, PixelIcon, computeShoulderBumpPhysics, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps, RarityTier } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { PixelSparkles } from "../../feedback/PixelSparkles";
import { HeroCrestMedallion } from "../../hud/HeroCrestMedallion";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { useVideoStage } from "../stage/VideoStage";

export interface ChapterBumperProps extends MotionTimelineProps, McBaseProps {
  chapterNumber: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  icon?: CustomIconName;
  steps?: string[];
  activeStepIndex?: number;
  rarity?: RarityTier;
  bumpFrame?: number;
}

/**
 * Video-scale chapter bumper powered by VoxelMC's signature four-beat shoulder-bump physics.
 */
export const ChapterBumper: React.FC<ChapterBumperProps> = ({
  chapterNumber,
  eyebrow = "SECTION · 实测章节",
  title,
  subtitle,
  icon = "hud_star",
  steps = [],
  activeStepIndex = 0,
  rarity = "legendary",
  bumpFrame = 16,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? 60 : (controlledFrame ?? stage.frame);
  const bump = computeShoulderBumpPhysics(f - bumpFrame, fps);
  const spec = MC_RARITY_SPECS[rarity];
  const enter = evaluateSpring({ frame: f, fps, damping: 14, stiffness: 220, mass: 0.72 });

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: stage.isPortrait ? 44 : 40,
        ...style,
      }}
    >
      <PixelSparkles
        color={rarity === "hidden" ? "purple-gold" : "gold"}
        count={10}
        size={16}
        frame={f}
        fps={fps}
        seed={`chapter-${chapterNumber}`}
      />
      {/* Shoulder-bump Medallion + Title Panel */}
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: stage.isPortrait ? "column" : "row",
          alignItems: "center",
          justifyContent: "center",
          gap: stage.isPortrait ? 32 : 34,
          width: "100%",
          maxWidth: stage.isPortrait ? 900 : 1480,
          opacity: Math.min(1, enter * 1.6),
        }}
      >
        <div
          style={{
            position: "relative",
            flexShrink: 0,
            transform: stage.isPortrait
              ? `scale(${(0.7 + enter * 0.3).toFixed(3)})`
              : `translateX(${((1 - bump.nudgeProgress) * 160).toFixed(1)}px)`,
          }}
        >
          <ParticleBurst
            triggerKey="chapter-bump"
            frame={f - bumpFrame}
            fps={fps}
            count={20}
            spread={180}
            durationFrames={32}
            particleSize={10}
            colorPalette={["#FFD54F", "#6BFFEC", "#C59BFF", "#FFFFFF"]}
          />
          <HeroCrestMedallion
            badgeValue={chapterNumber}
            badgeUnit="章"
            size={stage.isPortrait ? 196 : 186}
            accent={spec.color}
            isFinale={rarity === "hidden" || rarity === "legendary"}
            bumpFlash={bump.bumpFlash}
            scaleX={bump.crestScaleX}
            scaleY={bump.crestScaleY}
            rotateDeg={bump.crestRotateDeg}
          />
        </div>

        <div
          style={{
            flex: 1,
            width: stage.isPortrait ? "100%" : undefined,
            maxWidth: stage.isPortrait ? 860 : 1080,
            opacity: Math.min(1, bump.plaquePop * 1.4),
            transform: `translateX(${bump.plaqueTranslateX.toFixed(1)}px) scaleX(${bump.plaqueScaleX.toFixed(3)}) scaleY(${bump.plaqueScaleY.toFixed(3)})`,
            transformOrigin: stage.isPortrait ? "center top" : "left center",
          }}
        >
          <GildedOctagonPanel
            chamfer={16}
            crownGems
            marquee={rarity === "hidden" || rarity === "legendary"}
            staticMode={staticMode}
            accentColor={spec.color}
            padding={stage.isPortrait ? "44px 40px" : "42px 54px"}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
              <PixelIcon name={icon} size={stage.isPortrait ? 40 : 34} />
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: stage.isPortrait ? 28 : 24,
                  fontWeight: 900,
                  letterSpacing: "0.14em",
                  color: "var(--mc-accent)",
                }}
              >
                {eyebrow}
              </span>
            </div>

            <div
              style={{
                fontSize: stage.isPortrait ? 66 : 68,
                fontWeight: 900,
                lineHeight: 1.16,
                letterSpacing: "0.01em",
                color: "var(--mc-text-primary)",
                textShadow: "var(--mc-text-shadow-lg)",
              }}
            >
              {title}
            </div>

            {subtitle && (
              <div
                style={{
                  marginTop: 18,
                  fontSize: stage.isPortrait ? 32 : 28,
                  fontWeight: 700,
                  lineHeight: 1.45,
                  color: "var(--mc-text-secondary)",
                }}
              >
                {subtitle}
              </div>
            )}
          </GildedOctagonPanel>
        </div>
      </div>

      {/* Optional Chapter Progress Rail */}
      {steps.length > 0 && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "center",
            gap: stage.isPortrait ? 14 : 18,
            maxWidth: stage.isPortrait ? 860 : 1480,
            opacity: Math.min(1, Math.max(0, (f - bumpFrame - 10) / 14)),
          }}
        >
          {steps.map((step, idx) => {
            const done = idx < activeStepIndex;
            const active = idx === activeStepIndex;
            return (
              <React.Fragment key={step}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 10,
                    padding: stage.isPortrait ? "10px 20px" : "10px 22px",
                    background: active
                      ? "var(--mc-accent)"
                      : done
                        ? "rgba(78, 232, 155, 0.22)"
                        : "var(--mc-card-bg)",
                    color: active
                      ? "var(--mc-text-on-accent)"
                      : done
                        ? "var(--mc-green)"
                        : "var(--mc-text-muted)",
                    border: `3px solid ${active ? "#0A1011" : done ? "var(--mc-green)" : "var(--mc-card-border-outer)"}`,
                    boxShadow: "var(--mc-shadow-sm)",
                    fontSize: stage.isPortrait ? 24 : 22,
                    fontWeight: 900,
                  }}
                >
                  <span style={{ fontFamily: "var(--mc-font-mono)" }}>
                    {done ? "✓" : `0${idx + 1}`}
                  </span>
                  <span>{step}</span>
                </div>
                {!stage.isPortrait && idx < steps.length - 1 && (
                  <span
                    style={{
                      width: 28,
                      height: 4,
                      background: done ? "var(--mc-green)" : "var(--mc-divider)",
                    }}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
};
