import React, { useEffect, useMemo, useRef } from "react";
import {
  HighlightText,
  MC_RARITY_SPECS,
  PixelIcon,
  clampInterpolate,
  computeLootDropPhysics,
  easeOutCubic,
  evaluateSpring,
  useMcClock,
  useMcUi,
} from "../core";
import type {
  BuiltInIconName,
  LootDropPhysicsState,
  McBaseProps,
  MotionTimelineProps,
  RarityTier,
  TextSegment,
} from "../core";
import {
  CornerRivets,
  MarqueeBorderOverlay,
  chamferClip,
  hashSeed,
  seededRandom,
} from "./shared";
import { PixelSparkles } from "./PixelSparkles";

export interface LootDropCardProps extends MotionTimelineProps, McBaseProps {
  icon: BuiltInIconName;
  rarity?: RarityTier;
  badge?: string;
  categoryLabel?: string;
  segments: TextSegment[];
  accent?: string;
  accentSecondary?: string;
  replayKey?: number | string;
  speedScale?: number;
  enableAudio?: boolean;
  onPhaseChange?: (phase: LootDropPhysicsState["phase"]) => void;
  showDebugBadge?: boolean;
  maxWidth?: number | string;
}

const PHASE_LABELS: Record<LootDropPhysicsState["phase"], string> = {
  hidden: "待机 Hidden",
  toss: "抛起 Toss",
  plunge: "坠落 Plunge",
  bounce1: "回弹① Squash",
  bounce2: "回弹② Bounce",
  bounce3: "微落③ Settle",
  idle: "悬浮 Idle",
};

interface BurstSparkSpec {
  angle: number;
  speed: number;
  size: number;
  colorIdx: number;
  isDiamond: boolean;
}

export const LootDropCard: React.FC<LootDropCardProps> = ({
  icon,
  rarity = "rare",
  badge,
  categoryLabel,
  segments,
  accent,
  accentSecondary,
  replayKey = 0,
  speedScale = 1,
  enableAudio = false,
  onPhaseChange,
  showDebugBadge = false,
  maxWidth = 460,
  frame: controlledFrame,
  fps = 60,
  staticMode = false,
  className,
  style,
}) => {
  const { reducedMotion, playSound } = useMcUi();
  const effectiveStatic = staticMode || (reducedMotion && controlledFrame === undefined);

  const { frame } = useMcClock({
    frame: controlledFrame,
    fps,
    staticMode: effectiveStatic,
    speedScale,
    resetKey: replayKey,
    maxFrames: 36000,
    settledFrame: 78,
  });

  const physics = computeLootDropPhysics(frame);
  const lastPhaseRef = useRef<LootDropPhysicsState["phase"] | null>(null);
  const playedAudioKeyRef = useRef<number | string | null>(null);

  // Audio cue on toss in live mode
  useEffect(() => {
    if (!enableAudio || effectiveStatic || controlledFrame !== undefined) return;
    if (playedAudioKeyRef.current === replayKey) return;
    playedAudioKeyRef.current = replayKey;
    playSound("loot_drop");
  }, [enableAudio, effectiveStatic, controlledFrame, replayKey, playSound]);

  // Phase change callback
  useEffect(() => {
    if (lastPhaseRef.current !== physics.phase) {
      lastPhaseRef.current = physics.phase;
      onPhaseChange?.(physics.phase);
    }
  }, [physics.phase, onPhaseChange]);

  const spec = MC_RARITY_SPECS[rarity];
  const mainAccent = accent ?? spec.color;
  const secondaryAccent = accentSecondary ?? (rarity === "hidden" ? "#A978F8" : "#FFF8C8");
  const hasMarquee = Boolean(spec.marquee);
  const sparkleColor =
    rarity === "hidden"
      ? "purple-gold"
      : rarity === "uncommon"
        ? "green"
        : rarity === "rare"
          ? "cyan"
          : "gold";

  // Ground elliptical shadow responds inversely to vertical height
  const heightNorm = Math.max(0, Math.min(1, -physics.dy / 76));
  const shadowScaleX = (1.06 - heightNorm * 0.56) * physics.scaleX;
  const shadowScaleY = 1 - heightNorm * 0.35;
  const shadowOpacity =
    physics.phase === "hidden" ? 0 : Math.max(0.18, 0.72 - heightNorm * 0.48);

  // Impact occurs at localFrame = 14
  const impactLocal = frame - 14;
  const beamProgress = clampInterpolate(impactLocal, [0, 8], [0, 1]);
  const beamBreath =
    impactLocal > 8 ? 0.72 + 0.18 * Math.sin(((impactLocal - 8) / 26) * Math.PI) : beamProgress;
  const beamOpacity = impactLocal < 0 ? 0 : beamBreath;

  // Radiant cross-star impact flash (14..28)
  const flashOpacity =
    impactLocal >= 0 && impactLocal <= 16
      ? impactLocal < 3
        ? impactLocal / 3
        : 1 - (impactLocal - 3) / 13
      : 0;
  const flashScale = clampInterpolate(impactLocal, [0, 16], [0.4, 2.05]);

  // Shockwave ring expansion (14..34)
  const ringProgress = clampInterpolate(impactLocal, [0, 20], [0, 1]);
  const ringOpacity = impactLocal >= 0 && impactLocal <= 20 ? 1 - easeOutCubic(ringProgress) : 0;

  // 24 deterministic radial pixel burst sparks (14..48)
  const sparkSpecs = useMemo<BurstSparkSpec[]>(() => {
    const seed = hashSeed(`${icon}-${rarity}-${replayKey}`);
    return Array.from({ length: 24 }, (_, i) => {
      const r1 = seededRandom(seed, i * 4 + 0);
      const r2 = seededRandom(seed, i * 4 + 1);
      const r3 = seededRandom(seed, i * 4 + 2);
      const r4 = seededRandom(seed, i * 4 + 3);
      return {
        angle: (i / 24) * Math.PI * 2 + (r1 - 0.5) * 0.25,
        speed: 52 + r2 * 76,
        size: 4 + r3 * 5,
        colorIdx: i % 3,
        isDiamond: r4 > 0.5,
      };
    });
  }, [icon, rarity, replayKey]);

  const sparkColors = [mainAccent, secondaryAccent, "#FFFFFF"];
  const sparkT = clampInterpolate(impactLocal, [0, 34], [0, 1]);
  const sparkEased = easeOutCubic(sparkT);
  const sparkAlpha =
    impactLocal >= 0 && impactLocal <= 34
      ? sparkT < 0.12
        ? sparkT / 0.12
        : 1 - (sparkT - 0.12) / 0.88
      : 0;

  // 6 ascending pixel motes inside the loot beam
  const motes = useMemo(() => {
    const seed = hashSeed(`motes-${rarity}`);
    return Array.from({ length: 6 }, (_, i) => ({
      xOffset: (seededRandom(seed, i * 3 + 0) - 0.5) * 56,
      phase: seededRandom(seed, i * 3 + 1) * 60,
      speed: 0.75 + seededRandom(seed, i * 3 + 2) * 0.65,
      size: 4 + (i % 3) * 2,
    }));
  }, [rarity]);

  // Octagonal gilded collector card unfurl (starts at frame 17)
  const cardSpring = effectiveStatic
    ? 1
    : evaluateSpring({
        frame: Math.max(0, frame - 17),
        fps: 60,
        damping: 14,
        stiffness: 225,
        mass: 0.74,
      });
  const cardOpacity = frame < 17 ? 0 : Math.min(1, (frame - 17) / 6);
  const cardScaleX = 0.28 + 0.72 * cardSpring;
  const cardScaleY = 0.72 + 0.28 * cardSpring;
  const cardTranslateY = 18 * (1 - cardSpring);

  // Diagonal specular sheen sweep (first pass 32..62, then periodic in live idle)
  const sheenCycle = effectiveStatic ? -1 : impactLocal >= 18 ? (impactLocal - 18) % 210 : -1;
  const sheenProgress = sheenCycle >= 0 && sheenCycle <= 34 ? sheenCycle / 34 : -1;

  const badgeText = badge ?? spec.label;
  const topLabel = categoryLabel ?? (rarity === "hidden" ? "隐藏典藏掉落" : "物理掉落典藏");

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        maxWidth,
        margin: "0 auto",
        padding: "16px 12px 18px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        userSelect: "none",
        ...style,
      }}
    >
      {/* Optional Motion Lab debug pill */}
      {showDebugBadge && (
        <div
          style={{
            position: "absolute",
            top: 8,
            right: 8,
            zIndex: 40,
            padding: "3px 8px",
            fontSize: 11,
            fontFamily: "var(--mc-font-mono)",
            fontWeight: 700,
            color: mainAccent,
            background: "rgba(10, 16, 17, 0.9)",
            border: `2px solid ${mainAccent}`,
            boxShadow: "2px 2px 0 #000",
            letterSpacing: "0.02em",
          }}
        >
          f{Math.round(frame)} · {PHASE_LABELS[physics.phase]}
        </div>
      )}

      {/* Upper physics stage: loot beam, motes, icon drop, impact FX, ground shadow */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: 158,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          paddingBottom: 22,
          overflow: "visible",
        }}
      >
        {/* Luminous vertical colored loot beam */}
        {beamOpacity > 0.01 && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              bottom: 18,
              left: "50%",
              width: 92,
              height: `${Math.round(140 * Math.max(0.2, beamProgress))}px`,
              transform: "translateX(-50%)",
              background: `linear-gradient(0deg, ${mainAccent}66 0%, ${secondaryAccent}33 48%, transparent 100%)`,
              filter: "blur(2px)",
              opacity: beamOpacity,
              pointerEvents: "none",
              zIndex: 2,
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: "0 26px",
                background: `linear-gradient(0deg, ${mainAccent}B8 0%, ${secondaryAccent}55 55%, transparent 100%)`,
              }}
            />
          </div>
        )}

        {/* 6 ascending pixel motes inside beam */}
        {beamOpacity > 0.05 &&
          motes.map((m, idx) => {
            const cycle = ((Math.max(0, impactLocal) * m.speed + m.phase) % 60) / 60;
            const yPos = cycle * 124;
            const alpha = Math.sin(cycle * Math.PI) * beamOpacity;
            return (
              <span
                key={idx}
                aria-hidden="true"
                style={{
                  position: "absolute",
                  bottom: 24 + yPos,
                  left: `calc(50% + ${m.xOffset}px)`,
                  width: m.size,
                  height: m.size,
                  background: idx % 2 === 0 ? "#FFFFFF" : mainAccent,
                  boxShadow: `0 0 8px ${mainAccent}`,
                  opacity: alpha,
                  pointerEvents: "none",
                  zIndex: 5,
                }}
              />
            );
          })}

        {/* Expanding shockwave ring on bounce1 impact */}
        {ringOpacity > 0.01 && (
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              bottom: 10,
              left: "50%",
              width: 140,
              height: 44,
              borderRadius: "50%",
              border: `3px solid ${mainAccent}`,
              boxShadow: `0 0 14px ${mainAccent}, inset 0 0 10px ${secondaryAccent}88`,
              transform: `translateX(-50%) scale(${0.28 + easeOutCubic(ringProgress) * 1.15})`,
              opacity: ringOpacity,
              pointerEvents: "none",
              zIndex: 6,
            }}
          />
        )}

        {/* Radiant impact cross-star flash */}
        {flashOpacity > 0.01 && (
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              bottom: 26,
              left: "50%",
              width: 112,
              height: 112,
              transform: `translate(-50%, 50%) scale(${flashScale})`,
              opacity: flashOpacity,
              pointerEvents: "none",
              zIndex: 14,
            }}
          >
            <svg viewBox="0 0 64 64" width="100%" height="100%" style={{ overflow: "visible" }}>
              <rect x="29" y="0" width="6" height="64" fill="#FFFFFF" />
              <rect x="0" y="29" width="64" height="6" fill="#FFFFFF" />
              <rect
                x="24"
                y="24"
                width="16"
                height="16"
                transform="rotate(45 32 32)"
                fill={mainAccent}
              />
              <rect
                x="27"
                y="27"
                width="10"
                height="10"
                transform="rotate(45 32 32)"
                fill="#FFFFFF"
              />
            </svg>
          </span>
        )}

        {/* 24 deterministic radial pixel burst sparks on impact */}
        {sparkAlpha > 0.01 && (
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              bottom: 34,
              left: "50%",
              width: 0,
              height: 0,
              pointerEvents: "none",
              zIndex: 15,
            }}
          >
            {sparkSpecs.map((sp, i) => {
              const dist = sparkEased * sp.speed;
              const x = Math.cos(sp.angle) * dist;
              const y = Math.sin(sp.angle) * dist * 0.78 + sparkT * sparkT * 28;
              const col = sparkColors[sp.colorIdx];
              return (
                <span
                  key={i}
                  style={{
                    position: "absolute",
                    width: sp.size,
                    height: sp.size,
                    left: -sp.size / 2,
                    top: -sp.size / 2,
                    background: col,
                    boxShadow: `0 0 6px ${col}, 1px 1px 0 #000`,
                    opacity: sparkAlpha,
                    transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${sp.isDiamond ? 45 : 0}deg) scale(${(1 - sparkT * 0.65).toFixed(2)})`,
                  }}
                />
              );
            })}
          </span>
        )}

        {/* Ground elliptical shadow scaling dynamically with height */}
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            bottom: 14,
            left: "50%",
            width: 82,
            height: 20,
            borderRadius: "50%",
            background: "radial-gradient(ellipse at center, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 74%)",
            transform: `translateX(-50%) scale(${shadowScaleX.toFixed(3)}, ${shadowScaleY.toFixed(3)})`,
            opacity: shadowOpacity,
            pointerEvents: "none",
            zIndex: 4,
          }}
        />

        {/* Dropping physical loot relic icon with squash, stretch, tilt */}
        <div
          style={{
            position: "relative",
            zIndex: 10,
            width: 84,
            height: 84,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transformOrigin: "center bottom",
            opacity: physics.opacity,
            transform: `translate3d(0, ${physics.dy.toFixed(2)}px, 0) scale(${physics.scaleX.toFixed(3)}, ${physics.scaleY.toFixed(3)}) rotate(${physics.rotateDeg.toFixed(2)}deg)`,
            willChange: "transform, opacity",
          }}
        >
          {/* Ambient aura behind icon */}
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: -8,
              borderRadius: "50%",
              background: `radial-gradient(circle, ${mainAccent}66 0%, transparent 70%)`,
              pointerEvents: "none",
            }}
          />
          <PixelIcon
            name={icon}
            size={74}
            color={mainAccent}
            style={{
              filter: `drop-shadow(0 0 12px ${mainAccent}AA) drop-shadow(0 5px 0 rgba(0,0,0,0.65))`,
            }}
          />
          {impactLocal >= 6 && (
            <PixelSparkles
              color={sparkleColor}
              count={4}
              size={11}
              seed={`loot-icon-${icon}`}
              frame={effectiveStatic ? undefined : frame}
              staticMode={effectiveStatic}
              style={{ inset: -12 }}
            />
          )}
        </div>
      </div>

      {/* Octagonal Gilded Collector Card unfurling underneath */}
      <div
        style={{
          position: "relative",
          width: "100%",
          opacity: cardOpacity,
          transformOrigin: "top center",
          transform: `translate3d(0, ${cardTranslateY.toFixed(2)}px, 0) scale(${cardScaleX.toFixed(3)}, ${cardScaleY.toFixed(3)})`,
          filter: `drop-shadow(0 10px 18px rgba(0,0,0,0.6)) drop-shadow(0 0 14px ${spec.glow})`,
          zIndex: 12,
        }}
      >
        {/* Outer dark ink chamfered shell */}
        <div
          style={{
            position: "relative",
            padding: 3,
            background: "#0A0E0F",
            clipPath: chamferClip(12),
          }}
        >
          {/* Mid gilded bevel rim */}
          <div
            style={{
              position: "relative",
              padding: 2,
              background: hasMarquee
                ? `linear-gradient(135deg, #FFD54F 0%, ${secondaryAccent} 50%, #FFD54F 100%)`
                : `linear-gradient(180deg, #FFF8D8 0%, ${mainAccent} 45%, #7A5F24 100%)`,
              clipPath: chamferClip(10),
            }}
          >
            {/* Inner collector surface */}
            <div
              style={{
                position: "relative",
                padding: "16px 20px 18px",
                background:
                  rarity === "hidden"
                    ? "linear-gradient(180deg, rgba(39, 25, 60, 0.98) 0%, rgba(18, 12, 28, 0.99) 100%)"
                    : "linear-gradient(180deg, rgba(36, 32, 23, 0.98) 0%, rgba(16, 21, 21, 0.99) 100%)",
                clipPath: chamferClip(9),
                overflow: "hidden",
              }}
            >
              {/* Diagonal specular sheen sweep */}
              {sheenProgress >= 0 && (
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    top: -20,
                    bottom: -20,
                    width: "36%",
                    left: `${-40 + sheenProgress * 185}%`,
                    background:
                      "linear-gradient(90deg, transparent 0%, rgba(255,250,220,0.28) 50%, transparent 100%)",
                    transform: "skewX(-22deg)",
                    pointerEvents: "none",
                    zIndex: 6,
                  }}
                />
              )}

              {/* Subtle top ambient highlight */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: "0 0 auto 0",
                  height: 36,
                  background: `linear-gradient(180deg, ${mainAccent}22 0%, transparent 100%)`,
                  pointerEvents: "none",
                }}
              />

              {/* Header row: category label + rarity badge */}
              <div
                style={{
                  position: "relative",
                  zIndex: 3,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  marginBottom: 10,
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                    color: secondaryAccent,
                    textShadow: "1px 1px 0 #000",
                  }}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      background: mainAccent,
                      transform: "rotate(45deg)",
                      boxShadow: `0 0 6px ${mainAccent}`,
                    }}
                  />
                  {topLabel}
                </span>

                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    padding: "2px 9px",
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: "0.04em",
                    color: spec.color,
                    background: spec.bg,
                    border: `2px solid ${spec.border}`,
                    boxShadow: `0 0 8px ${spec.glow}, 2px 2px 0 #0A0E0F`,
                  }}
                >
                  {badgeText}
                </span>
              </div>

              {/* Collector body highlight text */}
              <div
                style={{
                  position: "relative",
                  zIndex: 3,
                  fontSize: 15,
                  lineHeight: 1.65,
                  color: "var(--mc-text-primary, #F4F9F7)",
                  textShadow: "1px 1px 0 #0A0E0F",
                }}
              >
                <HighlightText segments={segments} />
              </div>

              {/* Decorative crown diamond divider */}
              <div
                aria-hidden="true"
                style={{
                  position: "relative",
                  zIndex: 3,
                  marginTop: 12,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    flex: 1,
                    height: 2,
                    background: `linear-gradient(90deg, transparent 0%, ${mainAccent}AA 100%)`,
                  }}
                />
                <span
                  style={{
                    width: 8,
                    height: 8,
                    background: "#FFF8D8",
                    border: `2px solid ${mainAccent}`,
                    transform: "rotate(45deg)",
                    boxShadow: `0 0 8px ${mainAccent}`,
                  }}
                />
                <span
                  style={{
                    flex: 1,
                    height: 2,
                    background: `linear-gradient(90deg, ${mainAccent}AA 0%, transparent 100%)`,
                  }}
                />
              </div>

              <CornerRivets
                colorHi={rarity === "hidden" ? "#F2DBFF" : "#FFF8D8"}
                colorLo={rarity === "hidden" ? "#A978F8" : "#B58D2E"}
                offset={8}
                size={4}
              />
            </div>
          </div>
        </div>

        {/* Animated 4fps dashed marquee border for legendary & hidden tiers */}
        {hasMarquee && (
          <MarqueeBorderOverlay
            variant={rarity === "legendary" ? "legendary" : "hidden"}
            phaseFrame={controlledFrame !== undefined ? frame : undefined}
            inset={-3}
            radius={6}
            strokeWidth={3}
            animated={!effectiveStatic}
          />
        )}
      </div>
    </div>
  );
};
