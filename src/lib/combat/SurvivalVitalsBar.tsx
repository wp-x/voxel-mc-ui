import React, { useEffect, useRef, useState } from "react";
import { PixelIcon, useMcUi } from "../core";
import type { McBaseProps } from "../core";

export interface SurvivalVitalsBarProps extends McBaseProps {
  hp: number;
  maxHp?: number;
  absorption?: number;
  armor?: number;
  maxArmor?: number;
  hunger?: number;
  maxHunger?: number;
  mana?: number;
  maxMana?: number;
  variant?: "hearts" | "bars";
  enableAudio?: boolean;
  showNumeric?: boolean;
  compact?: boolean;
}

type FeedbackState = "none" | "damage" | "heal";

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function formatNum(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace(/\.0$/, "");
}

interface DiscreteSlotProps {
  icon: "shield" | "hunger" | "mana";
  fill: "full" | "half" | "empty";
  size: number;
  tint: string;
}

const DiscreteIconSlot: React.FC<DiscreteSlotProps> = ({ icon, fill, size, tint }) => {
  return (
    <span
      style={{
        position: "relative",
        display: "inline-flex",
        width: size,
        height: size,
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      {/* Empty dimmed silhouette */}
      <PixelIcon
        name={icon}
        size={size}
        color="#2F3B3E"
        style={{ opacity: 0.34, filter: "grayscale(1) brightness(0.55)" }}
      />
      {fill !== "empty" && (
        <span
          style={{
            position: "absolute",
            inset: 0,
            overflow: "hidden",
            width: fill === "half" ? "50%" : "100%",
          }}
        >
          <PixelIcon name={icon} size={size} color={tint} />
        </span>
      )}
    </span>
  );
};

interface VitalBarRowProps {
  icon: "heart" | "shield" | "hunger" | "mana";
  label: string;
  value: number;
  max: number;
  bonus?: number;
  fillColor: string;
  fillColorTop: string;
  glowColor: string;
  compact: boolean;
  showNumeric: boolean;
  lowPulse?: boolean;
  reducedMotion?: boolean;
  trailRatio?: number;
}

const VitalBarRow: React.FC<VitalBarRowProps> = ({
  icon,
  label,
  value,
  max,
  bonus = 0,
  fillColor,
  fillColorTop,
  glowColor,
  compact,
  showNumeric,
  lowPulse = false,
  reducedMotion = false,
  trailRatio,
}) => {
  const safeMax = Math.max(1, max);
  const ratio = clamp(value / safeMax, 0, 1);
  const bonusRatio = bonus > 0 ? clamp(bonus / safeMax, 0, 0.5) : 0;
  const barHeight = compact ? 10 : 14;
  const iconSize = compact ? 15 : 18;

  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={value}
      aria-valuetext={
        bonus > 0
          ? `${formatNum(value)} / ${formatNum(safeMax)} (+${formatNum(bonus)} 护盾)`
          : `${formatNum(value)} / ${formatNum(safeMax)}`
      }
      style={{
        display: "flex",
        alignItems: "center",
        gap: compact ? 6 : 8,
        minWidth: compact ? 132 : 168,
        flex: "1 1 168px",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: iconSize + 6,
          height: iconSize + 6,
          background: "var(--mc-bg-sunken)",
          border: "2px solid var(--mc-ink-soft)",
          boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.12), var(--mc-shadow-sm)",
          flexShrink: 0,
        }}
        aria-hidden="true"
      >
        <PixelIcon name={icon} size={iconSize} color={fillColor} />
      </span>

      <div style={{ flex: 1, minWidth: 68, display: "flex", flexDirection: "column", gap: 2 }}>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            fontSize: compact ? 10 : 11,
            lineHeight: 1,
            letterSpacing: "0.04em",
            textShadow: "var(--mc-text-shadow-sm)",
          }}
        >
          <span
            style={{
              color: lowPulse ? "#FF8A80" : "var(--mc-text-secondary)",
              fontWeight: 700,
            }}
          >
            {label}
          </span>
          {showNumeric && (
            <span
              style={{
                fontFamily: "var(--mc-font-numeral)",
                fontVariantNumeric: "tabular-nums",
                fontWeight: 800,
                color: "var(--mc-text-primary)",
              }}
            >
              {formatNum(value)}/{formatNum(safeMax)}
              {bonus > 0 && (
                <span style={{ color: "var(--mc-gold)", marginLeft: 4 }}>
                  +{formatNum(bonus)}
                </span>
              )}
            </span>
          )}
        </div>

        <div
          style={{
            position: "relative",
            height: barHeight,
            background: "var(--mc-bg-sunken)",
            border: "2px solid var(--mc-ink-black)",
            boxShadow:
              "inset 0 2px 0 rgba(0,0,0,0.65), inset 0 -1px 0 rgba(255,255,255,0.08)",
            overflow: "hidden",
          }}
        >
          {/* Optional delayed white damage trail */}
          {typeof trailRatio === "number" && trailRatio > ratio && (
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                bottom: 0,
                width: `${clamp(trailRatio, 0, 1) * 100}%`,
                background: "rgba(255, 248, 216, 0.88)",
                transition: reducedMotion ? "none" : "width 380ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          )}

          {/* Active fill */}
          <div
            style={{
              position: "relative",
              height: "100%",
              width: `${ratio * 100}%`,
              background: `linear-gradient(180deg, ${fillColorTop} 0%, ${fillColor} 100%)`,
              boxShadow: `0 0 8px ${glowColor}`,
              transition: reducedMotion ? "none" : "width 140ms ease-out",
            }}
          >
            {/* Bevel highlight strip */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: 0,
                height: Math.max(2, Math.floor(barHeight * 0.28)),
                background: "rgba(255,255,255,0.34)",
              }}
            />
            {lowPulse && !reducedMotion && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "rgba(255, 255, 255, 0.32)",
                  animation: "mc-pulse-glow 0.85s ease-in-out infinite",
                }}
              />
            )}
          </div>

          {/* Golden absorption bonus overlay segment from right edge */}
          {bonusRatio > 0 && (
            <div
              style={{
                position: "absolute",
                right: 0,
                top: 0,
                bottom: 0,
                width: `${bonusRatio * 100}%`,
                background: "linear-gradient(180deg, #FFF099 0%, #FFD54F 100%)",
                borderLeft: "2px solid var(--mc-ink-black)",
                boxShadow: "0 0 8px rgba(255, 213, 79, 0.6)",
              }}
            />
          )}

          {/* Crisp segment notches (every 25%) */}
          {[25, 50, 75].map((pct) => (
            <div
              key={pct}
              style={{
                position: "absolute",
                left: `${pct}%`,
                top: 0,
                bottom: 0,
                width: 1,
                background: "rgba(10, 16, 17, 0.38)",
                pointerEvents: "none",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export const SurvivalVitalsBar: React.FC<SurvivalVitalsBarProps> = ({
  hp,
  maxHp = 20,
  absorption = 0,
  armor,
  maxArmor = 20,
  hunger,
  maxHunger = 20,
  mana,
  maxMana,
  variant = "hearts",
  enableAudio = true,
  showNumeric = true,
  compact = false,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();

  const safeMaxHp = Math.max(1, maxHp);
  const clampedHp = clamp(hp, 0, safeMaxHp);
  const clampedAbsorption = Math.max(0, absorption);
  const hpRatio = clampedHp / safeMaxHp;
  const isLowHp = hpRatio <= 0.25 && clampedHp > 0;

  const [feedback, setFeedback] = useState<FeedbackState>("none");
  const [shakeActive, setShakeActive] = useState(false);
  const [trailHp, setTrailHp] = useState(clampedHp);
  const prevHpRef = useRef<number>(clampedHp);
  const feedbackTimerRef = useRef<number | null>(null);
  const trailTimerRef = useRef<number | null>(null);
  const shakeRafRef = useRef<number | null>(null);

  useEffect(() => {
    const prev = prevHpRef.current;
    prevHpRef.current = clampedHp;

    if (clampedHp < prev) {
      setFeedback("damage");
      if (!reducedMotion) {
        // Re-trigger CSS keyframe cleanly without remounting the DOM (preserves trail transition)
        setShakeActive(false);
        if (shakeRafRef.current !== null) cancelAnimationFrame(shakeRafRef.current);
        shakeRafRef.current = requestAnimationFrame(() => {
          setShakeActive(true);
        });
      }
      if (enableAudio) {
        playSound("hit_impact", "sfx");
      }
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedback("none");
        setShakeActive(false);
      }, 280);

      if (reducedMotion) {
        setTrailHp(clampedHp);
      } else {
        if (trailTimerRef.current !== null) {
          window.clearTimeout(trailTimerRef.current);
        }
        trailTimerRef.current = window.setTimeout(() => {
          setTrailHp(clampedHp);
        }, 220);
      }
    } else if (clampedHp > prev) {
      setFeedback("heal");
      setTrailHp(clampedHp);
      if (enableAudio) {
        playSound("heal_chime", "sfx");
      }
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedback("none");
      }, 420);
    }
  }, [clampedHp, enableAudio, playSound, reducedMotion]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
      if (trailTimerRef.current !== null) window.clearTimeout(trailTimerRef.current);
      if (shakeRafRef.current !== null) cancelAnimationFrame(shakeRafRef.current);
    };
  }, []);

  const iconSize = compact ? 16 : 22;
  const gap = compact ? 2 : 3;

  // Smart scaling so huge RPG HP/mana pools stay crisp and compact in hearts mode
  const hpPerHeart = safeMaxHp > 40 ? safeMaxHp / 10 : 2;
  const totalHeartSlots = Math.ceil(safeMaxHp / hpPerHeart);
  const absSlots = clampedAbsorption > 0 ? Math.ceil(clampedAbsorption / hpPerHeart) : 0;

  const safeMaxArmor = Math.max(1, maxArmor);
  const clampedArmor = armor !== undefined ? clamp(armor, 0, safeMaxArmor) : undefined;
  const armorPerIcon = safeMaxArmor > 40 ? safeMaxArmor / 10 : 2;
  const armorSlots = clampedArmor !== undefined ? Math.ceil(safeMaxArmor / armorPerIcon) : 0;

  const safeMaxHunger = Math.max(1, maxHunger);
  const clampedHunger = hunger !== undefined ? clamp(hunger, 0, safeMaxHunger) : undefined;
  const hungerPerIcon = safeMaxHunger > 40 ? safeMaxHunger / 10 : 2;
  const hungerSlots = clampedHunger !== undefined ? Math.ceil(safeMaxHunger / hungerPerIcon) : 0;

  const safeMaxMana = Math.max(1, maxMana ?? 20);
  const clampedMana = mana !== undefined ? clamp(mana, 0, safeMaxMana) : undefined;
  const manaPerIcon = safeMaxMana > 20 ? safeMaxMana / 10 : 2;
  const manaSlots =
    clampedMana !== undefined ? Math.min(12, Math.max(1, Math.ceil(safeMaxMana / manaPerIcon))) : 0;

  const borderColor =
    feedback === "damage"
      ? "#FFFFFF"
      : feedback === "heal"
        ? "var(--mc-green)"
        : isLowHp
          ? "var(--mc-redstone)"
          : "var(--mc-plaque-bevel-light)";

  const outerShadow =
    feedback === "damage"
      ? "0 0 0 2px var(--mc-ink-black), 0 0 14px rgba(255,255,255,0.65), var(--mc-shadow-md)"
      : feedback === "heal"
        ? "0 0 0 2px var(--mc-ink-black), 0 0 16px rgba(78,232,155,0.58), var(--mc-shadow-md)"
        : isLowHp
          ? "0 0 0 2px var(--mc-ink-black), 0 0 14px var(--mc-redstone-glow), var(--mc-shadow-md)"
          : "0 0 0 2px var(--mc-ink-black), var(--mc-shadow-md)";

  return (
    <div
      role="region"
      aria-label="生存状态栏"
      className={className}
      style={{
        position: "relative",
        display: "inline-flex",
        flexDirection: "column",
        gap: compact ? 6 : 9,
        padding: compact ? "7px 10px" : "10px 14px",
        maxWidth: "100%",
        boxSizing: "border-box",
        fontFamily: "var(--mc-font-pixel)",
        color: "var(--mc-text-primary)",
        background:
          "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 52%, var(--mc-plaque-bot) 100%)",
        border: `2px solid ${borderColor}`,
        boxShadow: `inset 2px 2px 0 rgba(255,255,255,0.16), inset -2px -2px 0 var(--mc-plaque-bevel-dark), ${outerShadow}`,
        transition: reducedMotion
          ? "none"
          : "border-color 140ms ease, box-shadow 200ms ease",
        animation:
          shakeActive && !reducedMotion
            ? "mc-error-shake 260ms ease-out"
            : undefined,
        ...style,
      }}
    >
      {/* Subtle pulsing low-HP warning rim overlay */}
      {isLowHp && !reducedMotion && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: -2,
            border: "2px solid var(--mc-redstone)",
            boxShadow: "inset 0 0 14px rgba(239, 83, 80, 0.35), 0 0 12px var(--mc-redstone-glow)",
            pointerEvents: "none",
            animation: "mc-pulse-glow 0.85s ease-in-out infinite",
          }}
        />
      )}

      {variant === "hearts" ? (
        <>
          {/* Row 1: Armor & Hearts */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: compact ? 8 : 14,
            }}
          >
            {/* HP + Golden Absorption Hearts */}
            <div
              role="meter"
              aria-label="生命值"
              aria-valuemin={0}
              aria-valuemax={safeMaxHp}
              aria-valuenow={clampedHp}
              aria-valuetext={
                clampedAbsorption > 0
                  ? `${formatNum(clampedHp)} / ${formatNum(safeMaxHp)} (+${formatNum(clampedAbsorption)} 金色护盾)`
                  : `${formatNum(clampedHp)} / ${formatNum(safeMaxHp)}`
              }
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap,
                animation:
                  isLowHp && !reducedMotion
                    ? "mc-pulse-glow 0.85s ease-in-out infinite"
                    : undefined,
              }}
            >
              {Array.from({ length: totalHeartSlots }).map((_, idx) => {
                const rem = clampedHp - idx * hpPerHeart;
                const glyph =
                  rem >= hpPerHeart - 0.001
                    ? "heart"
                    : rem > 0.001
                      ? "heart-half"
                      : "heart-empty";
                return (
                  <PixelIcon
                    key={`hp-${idx}`}
                    name={glyph}
                    size={iconSize}
                    color={isLowHp ? "#FF5252" : "#EF5350"}
                  />
                );
              })}

              {/* Golden Absorption Shield Hearts */}
              {Array.from({ length: absSlots }).map((_, idx) => {
                const rem = clampedAbsorption - idx * hpPerHeart;
                const glyph = rem >= hpPerHeart - 0.001 ? "heart" : "heart-half";
                return (
                  <span
                    key={`abs-${idx}`}
                    style={{
                      display: "inline-flex",
                      filter: "drop-shadow(0 0 4px rgba(255, 213, 79, 0.72))",
                    }}
                  >
                    <PixelIcon name={glyph} size={iconSize} color="#FFD54F" />
                  </span>
                );
              })}

              {showNumeric && (
                <span
                  style={{
                    marginLeft: 6,
                    fontFamily: "var(--mc-font-numeral)",
                    fontVariantNumeric: "tabular-nums",
                    fontSize: compact ? 11 : 12,
                    fontWeight: 800,
                    color: isLowHp ? "#FF8A80" : "var(--mc-text-primary)",
                    textShadow: "var(--mc-text-shadow-sm)",
                  }}
                >
                  {formatNum(clampedHp)}/{formatNum(safeMaxHp)}
                  {clampedAbsorption > 0 && (
                    <span style={{ color: "var(--mc-gold)", marginLeft: 4 }}>
                      +{formatNum(clampedAbsorption)}
                    </span>
                  )}
                </span>
              )}
            </div>

            {/* Armor */}
            {clampedArmor !== undefined && (
              <div
                role="meter"
                aria-label="护甲值"
                aria-valuemin={0}
                aria-valuemax={safeMaxArmor}
                aria-valuenow={clampedArmor}
                aria-valuetext={`${formatNum(clampedArmor)} / ${formatNum(safeMaxArmor)}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap,
                }}
              >
                {Array.from({ length: armorSlots }).map((_, idx) => {
                  const rem = clampedArmor - idx * armorPerIcon;
                  const fill =
                    rem >= armorPerIcon - 0.001 ? "full" : rem > 0.001 ? "half" : "empty";
                  return (
                    <DiscreteIconSlot
                      key={`arm-${idx}`}
                      icon="shield"
                      fill={fill}
                      size={iconSize}
                      tint="#B4CECC"
                    />
                  );
                })}
                {showNumeric && (
                  <span
                    style={{
                      marginLeft: 6,
                      fontFamily: "var(--mc-font-numeral)",
                      fontVariantNumeric: "tabular-nums",
                      fontSize: compact ? 11 : 12,
                      fontWeight: 700,
                      color: "var(--mc-text-secondary)",
                      textShadow: "var(--mc-text-shadow-sm)",
                    }}
                  >
                    {formatNum(clampedArmor)}/{formatNum(safeMaxArmor)}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Row 2: Hunger & Mana (only if either provided) */}
          {(clampedHunger !== undefined || clampedMana !== undefined) && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: compact ? 8 : 14,
              }}
            >
              {clampedHunger !== undefined && (
                <div
                  role="meter"
                  aria-label="饥饿值"
                  aria-valuemin={0}
                  aria-valuemax={safeMaxHunger}
                  aria-valuenow={clampedHunger}
                  aria-valuetext={`${formatNum(clampedHunger)} / ${formatNum(safeMaxHunger)}`}
                  style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap }}
                >
                  {Array.from({ length: hungerSlots }).map((_, idx) => {
                    const rem = clampedHunger - idx * hungerPerIcon;
                    const fill =
                      rem >= hungerPerIcon - 0.001 ? "full" : rem > 0.001 ? "half" : "empty";
                    return (
                      <DiscreteIconSlot
                        key={`hun-${idx}`}
                        icon="hunger"
                        fill={fill}
                        size={iconSize}
                        tint="#D68A47"
                      />
                    );
                  })}
                  {showNumeric && (
                    <span
                      style={{
                        marginLeft: 6,
                        fontFamily: "var(--mc-font-numeral)",
                        fontVariantNumeric: "tabular-nums",
                        fontSize: compact ? 11 : 12,
                        fontWeight: 700,
                        color: "#FFD29D",
                        textShadow: "var(--mc-text-shadow-sm)",
                      }}
                    >
                      {formatNum(clampedHunger)}/{formatNum(safeMaxHunger)}
                    </span>
                  )}
                </div>
              )}

              {clampedMana !== undefined && (
                <div
                  role="meter"
                  aria-label="魔力值"
                  aria-valuemin={0}
                  aria-valuemax={safeMaxMana}
                  aria-valuenow={clampedMana}
                  aria-valuetext={`${formatNum(clampedMana)} / ${formatNum(safeMaxMana)}`}
                  style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap }}
                >
                  {Array.from({ length: manaSlots }).map((_, idx) => {
                    const rem = clampedMana - idx * manaPerIcon;
                    const fill =
                      rem >= manaPerIcon - 0.001 ? "full" : rem > 0.001 ? "half" : "empty";
                    return (
                      <DiscreteIconSlot
                        key={`mp-${idx}`}
                        icon="mana"
                        fill={fill}
                        size={iconSize}
                        tint="#5CE1E6"
                      />
                    );
                  })}
                  {showNumeric && (
                    <span
                      style={{
                        marginLeft: 6,
                        fontFamily: "var(--mc-font-numeral)",
                        fontVariantNumeric: "tabular-nums",
                        fontSize: compact ? 11 : 12,
                        fontWeight: 700,
                        color: "var(--mc-cyan)",
                        textShadow: "var(--mc-text-shadow-sm)",
                      }}
                    >
                      {formatNum(clampedMana)}/{formatNum(safeMaxMana)}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: compact ? 8 : 12,
            width: "100%",
          }}
        >
          <VitalBarRow
            icon="heart"
            label="HP 生命"
            value={clampedHp}
            max={safeMaxHp}
            bonus={clampedAbsorption}
            fillColor="#EF5350"
            fillColorTop="#FF8A80"
            glowColor="rgba(239, 83, 80, 0.45)"
            compact={compact}
            showNumeric={showNumeric}
            lowPulse={isLowHp}
            reducedMotion={reducedMotion}
            trailRatio={trailHp / safeMaxHp}
          />
          {clampedArmor !== undefined && (
            <VitalBarRow
              icon="shield"
              label="ARM 护甲"
              value={clampedArmor}
              max={safeMaxArmor}
              fillColor="#9AB5B3"
              fillColorTop="#D0E4E2"
              glowColor="rgba(154, 181, 179, 0.35)"
              compact={compact}
              showNumeric={showNumeric}
              reducedMotion={reducedMotion}
            />
          )}
          {clampedHunger !== undefined && (
            <VitalBarRow
              icon="hunger"
              label="FOD 饱食"
              value={clampedHunger}
              max={safeMaxHunger}
              fillColor="#D68A47"
              fillColorTop="#FFC278"
              glowColor="rgba(214, 138, 71, 0.4)"
              compact={compact}
              showNumeric={showNumeric}
              reducedMotion={reducedMotion}
            />
          )}
          {clampedMana !== undefined && (
            <VitalBarRow
              icon="mana"
              label="MP 魔力"
              value={clampedMana}
              max={safeMaxMana}
              fillColor="#26C6DA"
              fillColorTop="#80F2F7"
              glowColor="rgba(92, 225, 230, 0.48)"
              compact={compact}
              showNumeric={showNumeric}
              reducedMotion={reducedMotion}
            />
          )}
        </div>
      )}
    </div>
  );
};
