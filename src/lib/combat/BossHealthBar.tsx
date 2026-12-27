import React, { useEffect, useRef, useState } from "react";
import { PixelIcon, useMcUi } from "../core";
import type { CustomIconName, McBaseProps } from "../core";

export interface BossStatusBadge {
  id: string;
  icon: CustomIconName;
  label: string;
  kind?: "buff" | "debuff";
}

export interface BossHealthBarProps extends McBaseProps {
  name: string;
  subtitle?: string;
  level?: number;
  hp: number;
  maxHp: number;
  shield?: number;
  maxShield?: number;
  phases?: number;
  enraged?: boolean;
  statuses?: BossStatusBadge[];
  enableAudio?: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function computePhaseIndex(hp: number, maxHp: number, phases: number): number {
  if (phases <= 1 || hp <= 0) return phases;
  const ratio = clamp(hp / maxHp, 0, 1);
  return clamp(phases - Math.ceil(ratio * phases) + 1, 1, phases);
}

export const BossHealthBar: React.FC<BossHealthBarProps> = ({
  name,
  subtitle,
  level,
  hp,
  maxHp,
  shield,
  maxShield,
  phases = 1,
  enraged = false,
  statuses,
  enableAudio = true,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();

  const safeMaxHp = Math.max(1, maxHp);
  const clampedHp = clamp(hp, 0, safeMaxHp);
  const safePhases = Math.max(1, Math.floor(phases));
  const hpRatio = clampedHp / safeMaxHp;
  const isDefeated = clampedHp <= 0;

  const hasShield = shield !== undefined && maxShield !== undefined && maxShield > 0;
  const clampedShield = hasShield ? clamp(shield, 0, maxShield) : 0;
  const shieldRatio = hasShield ? clampedShield / maxShield : 0;

  const currentPhase = computePhaseIndex(clampedHp, safeMaxHp, safePhases);

  // 260ms delayed damage ghost/trail bar
  const [trailHp, setTrailHp] = useState(clampedHp);
  const [hitFlash, setHitFlash] = useState(false);
  const [shakeActive, setShakeActive] = useState(false);

  const prevHpRef = useRef(clampedHp);
  const prevPhaseRef = useRef(currentPhase);
  const trailTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const shakeRafRef = useRef<number | null>(null);

  useEffect(() => {
    const prevHp = prevHpRef.current;
    const prevPhase = prevPhaseRef.current;
    prevHpRef.current = clampedHp;
    prevPhaseRef.current = currentPhase;

    const drop = prevHp - clampedHp;
    const justDefeated = prevHp > 0 && clampedHp <= 0;
    const crossedPhase = clampedHp > 0 && safePhases > 1 && currentPhase > prevPhase;

    if (drop > 0) {
      if (reducedMotion) {
        setTrailHp(clampedHp);
      } else {
        if (trailTimerRef.current !== null) {
          window.clearTimeout(trailTimerRef.current);
        }
        trailTimerRef.current = window.setTimeout(() => {
          setTrailHp(clampedHp);
        }, 260);
      }

      // Noticeable heavy hit (>= 5% maxHp)
      if (drop >= safeMaxHp * 0.05) {
        setHitFlash(true);
        if (!reducedMotion) {
          setShakeActive(false);
          if (shakeRafRef.current !== null) cancelAnimationFrame(shakeRafRef.current);
          shakeRafRef.current = requestAnimationFrame(() => {
            setShakeActive(true);
          });
        }
        if (flashTimerRef.current !== null) {
          window.clearTimeout(flashTimerRef.current);
        }
        flashTimerRef.current = window.setTimeout(() => {
          setHitFlash(false);
          setShakeActive(false);
        }, 280);
      }

      if (enableAudio) {
        if (justDefeated || crossedPhase) {
          playSound("crit_slash", "sfx");
        } else if (drop >= safeMaxHp * 0.05) {
          playSound("hit_impact", "sfx");
        }
      }
    } else if (drop < 0) {
      // Heal: immediately pull trail bar up
      if (trailTimerRef.current !== null) {
        window.clearTimeout(trailTimerRef.current);
      }
      setTrailHp(clampedHp);
    }
  }, [clampedHp, safeMaxHp, safePhases, currentPhase, enableAudio, playSound, reducedMotion]);

  useEffect(() => {
    return () => {
      if (trailTimerRef.current !== null) window.clearTimeout(trailTimerRef.current);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (shakeRafRef.current !== null) cancelAnimationFrame(shakeRafRef.current);
    };
  }, []);

  const trailRatio = clamp(Math.max(trailHp, clampedHp) / safeMaxHp, 0, 1);
  const showEnragedFrame = enraged && !isDefeated;

  const activeGradient = isDefeated
    ? "linear-gradient(180deg, #3A4042 0%, #262B2D 100%)"
    : enraged
      ? "linear-gradient(90deg, #C62828 0%, #D81B60 52%, #8E24AA 100%)"
      : "linear-gradient(90deg, #B71C1C 0%, #E53935 55%, #EC407A 100%)";

  const frameBorderColor = hitFlash
    ? "#FFFFFF"
    : isDefeated
      ? "#5A6568"
      : showEnragedFrame
        ? "var(--mc-hidden-gold)"
        : "var(--mc-gilded-border)";

  return (
    <section
      aria-label={
        isDefeated
          ? `Boss ${name} 已被讨伐`
          : `Boss ${name} 生命值 ${Math.round(clampedHp)} / ${Math.round(safeMaxHp)}${
              showEnragedFrame ? "，狂暴状态" : ""
            }`
      }
      className={className}
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 720,
        boxSizing: "border-box",
        padding: "12px 16px 14px",
        fontFamily: "var(--mc-font-pixel)",
        color: "var(--mc-text-primary)",
        background: isDefeated
          ? "linear-gradient(180deg, rgba(22, 26, 28, 0.94) 0%, rgba(12, 16, 17, 0.96) 100%)"
          : showEnragedFrame
            ? "linear-gradient(180deg, rgba(40, 20, 44, 0.96) 0%, rgba(20, 12, 24, 0.98) 100%)"
            : "linear-gradient(180deg, var(--mc-gilded-bg-top) 0%, var(--mc-gilded-bg-bot) 100%)",
        border: `2px solid ${frameBorderColor}`,
        boxShadow: hitFlash
          ? "0 0 0 3px var(--mc-ink-black), 0 0 22px rgba(255,255,255,0.7), var(--mc-shadow-lg)"
          : showEnragedFrame
            ? "0 0 0 3px var(--mc-ink-black), 0 0 24px rgba(169, 120, 248, 0.52), inset 0 0 18px rgba(239, 83, 80, 0.25), var(--mc-shadow-lg)"
            : "0 0 0 3px var(--mc-ink-black), inset 0 1px 0 rgba(255,248,216,0.28), var(--mc-shadow-lg)",
        animation:
          shakeActive && !reducedMotion
            ? "mc-error-shake 280ms ease-out"
            : undefined,
        transition: reducedMotion ? "none" : "border-color 140ms ease, box-shadow 220ms ease",
        ...style,
      }}
    >
      {/* Enraged 4fps purple-gold/crimson stepped marquee border overlay */}
      {showEnragedFrame && (
        <svg
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: -2,
            width: "calc(100% + 4px)",
            height: "calc(100% + 4px)",
            pointerEvents: "none",
            overflow: "hidden",
          }}
        >
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="none"
            stroke="#A978F8"
            strokeWidth="6"
            strokeDasharray="11 11"
            style={{
              animation: reducedMotion ? "none" : "mc-marquee-dash 1s steps(4, end) infinite",
            }}
          />
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="none"
            stroke="#FFD54F"
            strokeWidth="6"
            strokeDasharray="11 11"
            strokeDashoffset="11"
            style={{
              animation: reducedMotion ? "none" : "mc-marquee-dash 1s steps(4, end) infinite",
            }}
          />
        </svg>
      )}

      {/* Corner pixel rivets */}
      {[
        { top: 4, left: 4 },
        { top: 4, right: 4 },
        { bottom: 4, left: 4 },
        { bottom: 4, right: 4 },
      ].map((pos, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          style={{
            position: "absolute",
            ...pos,
            width: 5,
            height: 5,
            background: isDefeated
              ? "#5A6568"
              : showEnragedFrame
                ? "#FF8AE2"
                : "var(--mc-gold)",
            boxShadow: "1px 1px 0 var(--mc-ink-black)",
            pointerEvents: "none",
          }}
        />
      ))}

      {/* Header row */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 8,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, minWidth: 0 }}>
          {/* Title diamond accent */}
          <span
            aria-hidden="true"
            style={{
              width: 10,
              height: 10,
              transform: "rotate(45deg)",
              background: isDefeated
                ? "#5A6568"
                : showEnragedFrame
                  ? "#EF5350"
                  : "var(--mc-gold)",
              border: "2px solid var(--mc-ink-black)",
              boxShadow: showEnragedFrame ? "0 0 10px var(--mc-redstone-glow)" : undefined,
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: 16,
              fontWeight: 900,
              letterSpacing: "0.04em",
              color: isDefeated
                ? "var(--mc-text-muted)"
                : showEnragedFrame
                  ? "#FFE066"
                  : "var(--mc-text-primary)",
              textShadow: "var(--mc-text-shadow-md)",
            }}
          >
            {name}
          </span>

          {level !== undefined && (
            <span
              style={{
                padding: "2px 6px",
                fontSize: 11,
                fontWeight: 800,
                fontFamily: "var(--mc-font-numeral)",
                fontVariantNumeric: "tabular-nums",
                color: isDefeated ? "var(--mc-text-muted)" : "var(--mc-gold)",
                background: "var(--mc-bg-sunken)",
                border: "1px solid var(--mc-plaque-bevel-dark)",
              }}
            >
              LV.{level}
            </span>
          )}

          {showEnragedFrame && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "2px 7px",
                fontSize: 10,
                fontWeight: 900,
                letterSpacing: "0.08em",
                color: "#FFF8D8",
                background: "linear-gradient(180deg, #B71C1C 0%, #6A1B9A 100%)",
                border: "1px solid #FFD54F",
                boxShadow: "0 0 10px rgba(239, 83, 80, 0.55)",
                animation: reducedMotion ? "none" : "mc-pulse-glow 0.7s ease-in-out infinite",
              }}
            >
              狂暴
            </span>
          )}

          {subtitle && (
            <span
              style={{
                fontSize: 11,
                color: "var(--mc-text-muted)",
                textShadow: "var(--mc-text-shadow-sm)",
              }}
            >
              {subtitle}
            </span>
          )}
        </div>

        {/* Right: Status badges + phase & numeric */}
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
          {statuses && statuses.length > 0 && (
            <div
              role="list"
              aria-label="Boss 状态效果"
              style={{ display: "flex", alignItems: "center", gap: 4 }}
            >
              {statuses.map((st) => {
                const isDebuff = st.kind === "debuff";
                return (
                  <span
                    key={st.id}
                    role="listitem"
                    title={st.label}
                    aria-label={`${st.label} (${isDebuff ? "减益" : "增益"})`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 24,
                      height: 24,
                      background: isDebuff
                        ? "rgba(62, 16, 20, 0.92)"
                        : "rgba(18, 46, 52, 0.92)",
                      border: `2px solid ${isDebuff ? "#EF5350" : "#5CE1E6"}`,
                      boxShadow: "var(--mc-shadow-sm)",
                    }}
                  >
                    <PixelIcon
                      name={st.icon}
                      size={14}
                      color={isDebuff ? "#FF8A80" : "#6BFFEC"}
                    />
                  </span>
                );
              })}
            </div>
          )}

          {!isDefeated && safePhases > 1 && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                color: "var(--mc-text-secondary)",
                padding: "2px 6px",
                background: "var(--mc-bg-sunken)",
                border: "1px solid var(--mc-plaque-bevel-dark)",
              }}
            >
              P{currentPhase}/{safePhases}
            </span>
          )}

          <span
            style={{
              fontFamily: "var(--mc-font-numeral)",
              fontVariantNumeric: "tabular-nums",
              fontSize: 12,
              fontWeight: 900,
              color: isDefeated ? "var(--mc-text-muted)" : "var(--mc-text-primary)",
              textShadow: "var(--mc-text-shadow-sm)",
            }}
          >
            {Math.ceil(clampedHp).toLocaleString()} / {Math.ceil(safeMaxHp).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Shield overlay bar */}
      {hasShield && !isDefeated && (
        <div
          role="meter"
          aria-label={`${name} 护盾`}
          aria-valuemin={0}
          aria-valuemax={maxShield}
          aria-valuenow={clampedShield}
          style={{
            position: "relative",
            height: 7,
            marginBottom: 4,
            background: "var(--mc-bg-sunken)",
            border: "2px solid var(--mc-ink-black)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${shieldRatio * 100}%`,
              background: "linear-gradient(90deg, #26C6DA 0%, #6BFFEC 55%, #FFD54F 100%)",
              boxShadow: "0 0 8px rgba(107, 255, 236, 0.55)",
              transition: reducedMotion ? "none" : "width 140ms ease-out",
            }}
          />
        </div>
      )}

      {/* Main Boss HP Bar */}
      <div
        role="meter"
        aria-label={`${name} 生命条`}
        aria-valuemin={0}
        aria-valuemax={safeMaxHp}
        aria-valuenow={clampedHp}
        style={{
          position: "relative",
          height: 22,
          background: "#0B0D0F",
          border: `3px solid ${hitFlash ? "#FFFFFF" : "var(--mc-ink-black)"}`,
          boxShadow:
            "inset 0 3px 0 rgba(0,0,0,0.75), inset 0 -1px 0 rgba(255,255,255,0.12), 0 0 0 1px rgba(255,213,79,0.28)",
          overflow: "hidden",
        }}
      >
        {/* Delayed white/gold damage ghost trail bar */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: `${trailRatio * 100}%`,
            background:
              "linear-gradient(180deg, #FFFDF0 0%, #FFE082 55%, #FFD54F 100%)",
            boxShadow: "0 0 10px rgba(255, 213, 79, 0.5)",
            transition: reducedMotion
              ? "none"
              : "width 460ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />

        {/* Active crimson/magenta fill */}
        <div
          style={{
            position: "relative",
            height: "100%",
            width: `${hpRatio * 100}%`,
            background: activeGradient,
            boxShadow: isDefeated
              ? "none"
              : enraged
                ? "0 0 14px rgba(169, 120, 248, 0.65)"
                : "0 0 12px rgba(239, 83, 80, 0.5)",
            transition: reducedMotion ? "none" : "width 95ms ease-out",
          }}
        >
          {/* Glossy stepped top bevel */}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              height: 5,
              background: "rgba(255,255,255,0.3)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 4,
              background: "rgba(0,0,0,0.28)",
            }}
          />
          {/* Subtle sheen sweep when enraged */}
          {showEnragedFrame && !reducedMotion && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                width: "35%",
                background:
                  "linear-gradient(90deg, transparent, rgba(255,255,255,0.32), transparent)",
                animation: "mc-sheen-sweep 2.2s linear infinite",
              }}
            />
          )}
        </div>

        {/* White hit impact flash */}
        {hitFlash && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(255, 255, 255, 0.45)",
              pointerEvents: "none",
            }}
          />
        )}

        {/* Phase divider ticks */}
        {safePhases > 1 &&
          Array.from({ length: safePhases - 1 }).map((_, idx) => {
            const pct = ((idx + 1) / safePhases) * 100;
            return (
              <div
                key={`phase-${idx}`}
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: `${pct}%`,
                  top: 0,
                  bottom: 0,
                  width: 3,
                  marginLeft: -1.5,
                  background: "#0A1011",
                  boxShadow: "0 0 0 1px rgba(255, 213, 79, 0.55)",
                  pointerEvents: "none",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    top: -2,
                    left: "50%",
                    transform: "translateX(-50%) rotate(45deg)",
                    width: 6,
                    height: 6,
                    background: "var(--mc-gold)",
                    border: "1px solid var(--mc-ink-black)",
                  }}
                />
              </div>
            );
          })}

        {/* Defeated stamp overlay */}
        {isDefeated && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              background: "rgba(10, 14, 15, 0.72)",
              fontSize: 12,
              fontWeight: 900,
              letterSpacing: "0.18em",
              color: "var(--mc-gold)",
              textShadow: "var(--mc-text-shadow-md)",
            }}
          >
            <span style={{ opacity: 0.65 }}>◆</span>
            <span>DEFEATED · 已讨伐</span>
            <span style={{ opacity: 0.65 }}>◆</span>
          </div>
        )}
      </div>

      {/* Bottom shield numeric hint when shield present */}
      {hasShield && !isDefeated && (
        <div
          style={{
            marginTop: 5,
            display: "flex",
            justifyContent: "space-between",
            fontSize: 10,
            color: "var(--mc-cyan)",
            fontFamily: "var(--mc-font-numeral)",
            fontVariantNumeric: "tabular-nums",
            textShadow: "var(--mc-text-shadow-sm)",
          }}
        >
          <span>护盾值 SHIELD</span>
          <span>
            {Math.ceil(clampedShield).toLocaleString()} / {Math.ceil(maxShield).toLocaleString()}
          </span>
        </div>
      )}
    </section>
  );
};
