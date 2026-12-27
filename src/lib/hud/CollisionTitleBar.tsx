import React, { useEffect, useRef, useState } from "react";
import {
  MC_SPRING_PRESETS,
  computeShoulderBumpPhysics,
  evaluateSpring,
  useIsomorphicLayoutEffect,
  useMcClock,
  useMcUi,
  type McBaseProps,
  type MotionTimelineProps,
} from "../core";
import { HeroCrestMedallion } from "./HeroCrestMedallion";

export interface CollisionTitleBarProps extends McBaseProps, MotionTimelineProps {
  badgeValue: string | number;
  badgeUnit?: string;
  prefixLabel?: string;
  title: string;
  subtitle?: string;
  accent?: string;
  accentSecondary?: string;
  isFinale?: boolean;
  unlocked?: boolean;
  unlockFrame?: number;
  replayKey?: string | number;
  speedScale?: number;
  crestSize?: number;
  compact?: boolean;
  soundOnUnlock?: boolean;
  onUnlockComplete?: () => void;
}

const PLAQUE_CHAMFER =
  "polygon(11px 0, calc(100% - 11px) 0, 100% 11px, 100% calc(100% - 11px), calc(100% - 11px) 100%, 11px 100%, 0 calc(100% - 11px), 0 11px)";

// 7 collision-seam pixel spark seeds (along vertical seam between crest & plaque)
const SEAM_SPARKS = [
  { vx: -34, vy: -52, size: 6 },
  { vx: 22, vy: -64, size: 7 },
  { vx: -20, vy: -22, size: 5 },
  { vx: 28, vy: -12, size: 6 },
  { vx: -30, vy: 28, size: 5 },
  { vx: 18, vy: 46, size: 7 },
  { vx: -12, vy: 58, size: 6 },
];

// 16 radial celebration spark seeds
const RADIAL_SPARKS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 + (i % 2 === 0 ? 0.08 : -0.05);
  const dist = 54 + (i % 3) * 26;
  const size = i % 4 === 0 ? 8 : i % 2 === 0 ? 6 : 4;
  return {
    angle,
    dist,
    size,
    hueIdx: i % 4,
  };
});

export const CollisionTitleBar: React.FC<CollisionTitleBarProps> = ({
  badgeValue,
  badgeUnit,
  prefixLabel,
  title,
  subtitle,
  accent,
  accentSecondary,
  isFinale = false,
  unlocked = true,
  unlockFrame = 28,
  replayKey = 0,
  speedScale = 1,
  crestSize = 98,
  compact = false,
  soundOnUnlock = true,
  onUnlockComplete,
  frame: controlledFrame,
  fps = 60,
  staticMode = false,
  className,
  style,
}) => {
  const { reducedMotion, playSound } = useMcUi();

  const resolvedAccent = accent ?? (isFinale ? "#C59BFF" : "var(--mc-accent, #FFD859)");
  const resolvedSecondary =
    accentSecondary ?? (isFinale ? "#FFD54F" : "var(--mc-accent-secondary, #FFF099)");

  const effectiveStatic = staticMode || reducedMotion;
  const isControlled = controlledFrame !== undefined;

  // Track live clock for Beat 1 (crest entry & idle) and unlock choreography
  const { frame: clockFrame } = useMcClock({
    frame: controlledFrame,
    fps,
    staticMode: effectiveStatic,
    active: true,
    speedScale,
    maxFrames: 900,
    resetKey: `${replayKey}-${unlocked ? "u" : "l"}`,
    settledFrame: unlocked ? unlockFrame + 120 : 120,
  });

  // Track unlock trigger frame in live mode so false->true transition starts bump immediately
  const prevUnlockedRef = useRef(unlocked);
  const [liveTransitionMode, setLiveTransitionMode] = useState(false);

  useEffect(() => {
    if (!isControlled && !prevUnlockedRef.current && unlocked) {
      setLiveTransitionMode(true);
    } else if (!unlocked) {
      setLiveTransitionMode(false);
    }
    prevUnlockedRef.current = unlocked;
  }, [unlocked, isControlled]);

  // Reset transition flag on explicit replayKey change
  useEffect(() => {
    setLiveTransitionMode(false);
  }, [replayKey]);

  const effectiveUnlockFrame = liveTransitionMode ? 0 : unlockFrame;

  const localAfterUnlock = effectiveStatic
    ? unlocked
      ? 120
      : -1
    : unlocked
      ? clockFrame - effectiveUnlockFrame
      : -1;

  // Crest initial pop-in (Beat 1)
  const crestPop = effectiveStatic
    ? 1
    : liveTransitionMode
      ? 1
      : evaluateSpring({
          frame: clockFrame,
          fps,
          ...MC_SPRING_PRESETS.heroPop,
        });

  // Gentle idle float while waiting before bump
  const idleFloatY =
    effectiveStatic || localAfterUnlock >= 0
      ? 0
      : Math.sin((clockFrame / fps) * Math.PI * 1.8) * 3.5;

  // Signature Four-Beat Shoulder-Bump physics
  const bump = computeShoulderBumpPhysics(localAfterUnlock, fps);

  // Trigger audio + callback once per unlock cycle
  const playedClickRef = useRef(false);
  const playedChimeRef = useRef(false);
  const firedCompleteRef = useRef(false);

  useEffect(() => {
    playedClickRef.current = false;
    playedChimeRef.current = false;
    firedCompleteRef.current = false;
  }, [replayKey, unlocked]);

  useEffect(() => {
    if (isControlled || effectiveStatic || !unlocked) return;
    if (soundOnUnlock && localAfterUnlock >= 0 && !playedClickRef.current) {
      playedClickRef.current = true;
      playSound("click");
    }
    if (soundOnUnlock && localAfterUnlock >= 5 && !playedChimeRef.current) {
      playedChimeRef.current = true;
      playSound("achievement_chime");
    }
    if (localAfterUnlock >= 42 && !firedCompleteRef.current) {
      firedCompleteRef.current = true;
      onUnlockComplete?.();
    }
  }, [isControlled, effectiveStatic, unlocked, soundOnUnlock, localAfterUnlock, playSound, onUnlockComplete]);

  // Measure container & plaque so crest starts mathematically dead-center and gets bumped left cleanly
  const containerRef = useRef<HTMLDivElement | null>(null);
  const plaqueMeasureRef = useRef<HTMLDivElement | null>(null);
  const [layout, setLayout] = useState<{ containerW: number; plaqueW: number }>({
    containerW: 680,
    plaqueW: 420,
  });

  useIsomorphicLayoutEffect(() => {
    const update = () => {
      const cw = containerRef.current?.clientWidth ?? 680;
      const pw = plaqueMeasureRef.current?.offsetWidth ?? Math.min(440, Math.max(180, cw - crestSize - 40));
      setLayout({ containerW: cw, plaqueW: pw });
    };
    update();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    if (plaqueMeasureRef.current) ro.observe(plaqueMeasureRef.current);
    return () => ro.disconnect();
  }, [title, subtitle, prefixLabel, crestSize, compact]);

  const gap = compact ? 10 : 14;
  // Adaptive crest scale on very narrow containers
  const effectiveCrestSize =
    layout.containerW < 340
      ? Math.max(64, Math.round(crestSize * 0.68))
      : layout.containerW < 480
        ? Math.max(76, Math.round(crestSize * 0.82))
        : compact
          ? Math.max(72, Math.round(crestSize * 0.84))
          : crestSize;

  // How far right the crest needs to sit so it's optically centered before unlock
  const maxPlaqueW = Math.max(140, layout.containerW - effectiveCrestSize - gap - 28);
  const measuredPlaqueW = Math.min(layout.plaqueW, maxPlaqueW);
  const centerShiftX = (measuredPlaqueW + gap) / 2;
  const crestTranslateX = centerShiftX * (1 - bump.nudgeProgress);

  // Specular sheen sweep across plaque & crest
  const sheenProgress =
    localAfterUnlock >= 10 && localAfterUnlock <= 44
      ? (localAfterUnlock - 10) / 34
      : undefined;

  // Collision-seam sparks (frames 2..28)
  const seamT =
    !effectiveStatic && localAfterUnlock >= 2 && localAfterUnlock <= 28
      ? (localAfterUnlock - 2) / 26
      : -1;

  // Radial celebration sparks (frames 4..36)
  const radialT =
    !effectiveStatic && localAfterUnlock >= 4 && localAfterUnlock <= 36
      ? (localAfterUnlock - 4) / 32
      : -1;

  const sparkColors = isFinale
    ? ["#FFFFFF", "#FFD54F", "#C59BFF", "#FF8AE2"]
    : ["#FFFFFF", resolvedSecondary, resolvedAccent, "#6BFFEC"];

  return (
    <div
      ref={containerRef}
      className={className}
      aria-live="polite"
      style={{
        position: "relative",
        width: "100%",
        minHeight: effectiveCrestSize + (compact ? 24 : 38),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: compact ? "10px 12px" : "16px 14px",
        overflow: "hidden",
        ...style,
      }}
    >
      {/* Side-by-side stage; crest shifts from dead-center to left edge via bump.nudgeProgress */}
      <div
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap,
          maxWidth: "100%",
        }}
      >
        {/* Hero Crest Medallion */}
        <div
          style={{
            position: "relative",
            zIndex: 3,
            flexShrink: 0,
            transform: `translate3d(${crestTranslateX.toFixed(2)}px, ${idleFloatY.toFixed(2)}px, 0) scale(${Math.max(0.01, crestPop).toFixed(4)})`,
          }}
        >
          <HeroCrestMedallion
            badgeValue={badgeValue}
            badgeUnit={badgeUnit}
            accent={resolvedAccent}
            accentSecondary={resolvedSecondary}
            isFinale={isFinale}
            size={effectiveCrestSize}
            bumpFlash={bump.bumpFlash}
            sheenProgress={sheenProgress}
            scaleX={bump.crestScaleX}
            scaleY={bump.crestScaleY}
            rotateDeg={bump.crestRotateDeg}
          />

          {/* 7 Collision-Seam Pixel Sparks on right seam edge */}
          {seamT >= 0 && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                right: -6,
                top: "50%",
                width: 0,
                height: 0,
                pointerEvents: "none",
                zIndex: 10,
              }}
            >
              {SEAM_SPARKS.map((sp, i) => {
                const ease = 1 - Math.pow(1 - seamT, 3);
                const sx = sp.vx * ease;
                const sy = sp.vy * ease + seamT * seamT * 22;
                const op = Math.max(0, 1 - seamT * 1.15);
                return (
                  <span
                    key={i}
                    style={{
                      position: "absolute",
                      left: sx,
                      top: sy,
                      width: sp.size,
                      height: sp.size,
                      background: sparkColors[i % sparkColors.length],
                      boxShadow: `0 0 8px ${sparkColors[i % sparkColors.length]}`,
                      opacity: op,
                      transform: `translate(-50%, -50%) scale(${(1 - seamT * 0.55).toFixed(2)})`,
                    }}
                  />
                );
              })}
            </div>
          )}

          {/* 16 Radial Celebration Sparks */}
          {radialT >= 0 && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 0,
                height: 0,
                pointerEvents: "none",
                zIndex: 8,
              }}
            >
              {RADIAL_SPARKS.map((sp, i) => {
                const ease = 1 - Math.pow(1 - radialT, 2.6);
                const x = Math.cos(sp.angle) * sp.dist * ease;
                const y = Math.sin(sp.angle) * sp.dist * ease;
                const op = Math.max(0, 1 - radialT * 1.1);
                const color = sparkColors[sp.hueIdx];
                return (
                  <span
                    key={i}
                    style={{
                      position: "absolute",
                      left: x,
                      top: y,
                      width: sp.size,
                      height: sp.size,
                      background: color,
                      boxShadow: `0 0 10px ${color}`,
                      opacity: op,
                      transform: `translate(-50%, -50%) rotate(45deg) scale(${(1 - radialT * 0.45).toFixed(2)})`,
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Right-side Beveled Achievement Plaque */}
        <div
          ref={plaqueMeasureRef}
          style={{
            position: "relative",
            zIndex: 2,
            minWidth: 0,
            maxWidth: maxPlaqueW,
            flexShrink: 1,
            opacity: localAfterUnlock < 0 ? 0 : Math.min(1, bump.plaquePop * 2.2),
            pointerEvents: localAfterUnlock < 0 ? "none" : "auto",
            transformOrigin: "left center",
            transform: `translate3d(${bump.plaqueTranslateX.toFixed(2)}px, 0, 0) scale(${bump.plaqueScaleX.toFixed(4)}, ${bump.plaqueScaleY.toFixed(4)})`,
            visibility: localAfterUnlock < 0 ? "hidden" : "visible",
          }}
        >
          {/* Outer ink shell */}
          <div
            style={{
              position: "relative",
              background: "#0A0E0F",
              padding: 3,
              clipPath: PLAQUE_CHAMFER,
              boxShadow: isFinale
                ? "0 0 24px rgba(169, 120, 248, 0.45), 0 8px 18px rgba(0, 0, 0, 0.65)"
                : "0 8px 18px rgba(0, 0, 0, 0.6)",
            }}
          >
            {/* Inner metallic beveled plaque */}
            <div
              style={{
                position: "relative",
                overflow: "hidden",
                clipPath: PLAQUE_CHAMFER,
                padding: compact ? "10px 18px 10px 16px" : "14px 26px 14px 22px",
                background: isFinale
                  ? "linear-gradient(180deg, #4B346C 0%, #33214E 55%, #231637 100%)"
                  : "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 52%, var(--mc-plaque-bot) 100%)",
                boxShadow: isFinale
                  ? "inset 2px 2px 0 #D8BFFF, inset -2px -2px 0 #1C1030, inset 0 0 18px rgba(255,213,79,0.22)"
                  : "inset 2px 2px 0 var(--mc-plaque-bevel-light), inset -2px -2px 0 var(--mc-plaque-bevel-dark)",
              }}
            >
              {/* Gold top accent hairline */}
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  top: 0,
                  left: 12,
                  right: 12,
                  height: 2,
                  background: `linear-gradient(90deg, transparent, ${resolvedSecondary}, transparent)`,
                  opacity: 0.9,
                  pointerEvents: "none",
                }}
              />

              {/* Corner rivets */}
              {[
                { top: 7, left: 7 },
                { top: 7, right: 7 },
                { bottom: 7, left: 7 },
                { bottom: 7, right: 7 },
              ].map((pos, idx) => (
                <span
                  key={idx}
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    width: 4,
                    height: 4,
                    background: isFinale ? "#FFD54F" : "var(--mc-plaque-rivet-hi)",
                    boxShadow: "1px 1px 0 rgba(0,0,0,0.55)",
                    pointerEvents: "none",
                    ...pos,
                  }}
                />
              ))}

              {/* Prefix eyebrow label */}
              {prefixLabel && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    marginBottom: 3,
                    fontSize: compact ? 10 : 11,
                    fontWeight: 900,
                    letterSpacing: 1.2,
                    color: resolvedSecondary,
                    textShadow: "1px 1px 0 #0A0E0F",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 6,
                      height: 6,
                      background: resolvedAccent,
                      transform: "rotate(45deg)",
                      boxShadow: `0 0 6px ${resolvedAccent}`,
                      flexShrink: 0,
                    }}
                  />
                  <span>{prefixLabel}</span>
                </div>
              )}

              {/* Title */}
              <div
                style={{
                  fontWeight: 900,
                  fontSize: compact ? 18 : layout.containerW < 420 ? 18 : 24,
                  lineHeight: 1.2,
                  color: "#FFFDF7",
                  textShadow: isFinale
                    ? "0 0 12px rgba(197,155,255,0.6), 3px 3px 0 #140B24"
                    : "2px 2px 0 #0C1414",
                  letterSpacing: 0.6,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {title}
              </div>

              {/* Optional subtitle */}
              {subtitle && (
                <div
                  style={{
                    marginTop: 3,
                    fontSize: compact ? 11 : 12,
                    fontWeight: 600,
                    color: "var(--mc-text-secondary)",
                    textShadow: "1px 1px 0 #0A0E0F",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {subtitle}
                </div>
              )}

              {/* Specular sheen sweep */}
              {sheenProgress !== undefined && (
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    top: "-30%",
                    bottom: "-30%",
                    left: `${-40 + sheenProgress * 180}%`,
                    width: "26%",
                    transform: "skewX(-22deg)",
                    background:
                      "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.52) 50%, transparent 100%)",
                    pointerEvents: "none",
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
