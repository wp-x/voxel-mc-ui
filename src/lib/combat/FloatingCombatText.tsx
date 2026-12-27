import React, { useEffect, useRef, useState } from "react";
import { easeOutCubic, easeOutQuad, useMcUi } from "../core";
import type { McBaseProps, MotionTimelineProps } from "../core";

export type CombatTextKind =
  | "normal"
  | "crit"
  | "heal"
  | "mana"
  | "xp"
  | "block"
  | "miss";

export interface CombatTextEvent {
  id: string | number;
  text: string;
  kind?: CombatTextKind;
  xPercent?: number;
  yPercent?: number;
  createdAtMs?: number;
  driftX?: number;
}

export interface FloatingCombatTextProps extends MotionTimelineProps, McBaseProps {
  events: CombatTextEvent[];
  durationMs?: number;
  children?: React.ReactNode;
}

function deterministicDrift(id: string | number): number {
  const s = String(id);
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) | 0;
  }
  const normalized = (Math.abs(hash) % 100) / 100; // 0..1
  return (normalized - 0.5) * 44; // -22..+22px
}

function computeCritScale(t: number): number {
  if (t < 0.14) {
    const p = t / 0.14;
    return 0.55 + (1.38 - 0.55) * easeOutCubic(p);
  }
  if (t < 0.3) {
    const p = (t - 0.14) / 0.16;
    return 1.38 - (1.38 - 1.12) * easeOutQuad(p);
  }
  return 1.12 - 0.08 * ((t - 0.3) / 0.7);
}

function computeNormalScale(t: number): number {
  if (t < 0.15) {
    return 0.65 + (1.08 - 0.65) * easeOutCubic(t / 0.15);
  }
  if (t < 0.28) {
    return 1.08 - 0.08 * ((t - 0.15) / 0.13);
  }
  return 1;
}

export const FloatingCombatText: React.FC<FloatingCombatTextProps> = ({
  events,
  durationMs = 1050,
  frame,
  fps = 60,
  staticMode = false,
  children,
  className,
  style,
}) => {
  const { reducedMotion } = useMcUi();
  const isControlled = frame !== undefined;

  const birthMapRef = useRef<Map<string | number, number>>(new Map());
  const [nowMs, setNowMs] = useState<number>(() =>
    typeof performance !== "undefined" ? performance.now() : Date.now()
  );

  // Register first-seen timestamps for events that omit createdAtMs
  useEffect(() => {
    const currentNow = typeof performance !== "undefined" ? performance.now() : Date.now();
    const map = birthMapRef.current;
    const aliveIds = new Set<string | number>();

    for (const ev of events) {
      aliveIds.add(ev.id);
      if (ev.createdAtMs === undefined && !map.has(ev.id)) {
        map.set(ev.id, currentNow);
      }
    }
    for (const key of Array.from(map.keys())) {
      if (!aliveIds.has(key)) {
        map.delete(key);
      }
    }
  }, [events]);

  // Run rAF only while live events remain active
  useEffect(() => {
    if (isControlled || staticMode || events.length === 0) return;

    let rafId = 0;
    const tick = () => {
      const current = typeof performance !== "undefined" ? performance.now() : Date.now();
      setNowMs(current);

      const hasActive = events.some((ev) => {
        const birth = ev.createdAtMs ?? birthMapRef.current.get(ev.id) ?? current;
        return current - birth < durationMs + 50;
      });
      if (hasActive) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [events, durationMs, isControlled, staticMode]);

  const effectiveNow = isControlled ? (frame / fps) * 1000 : nowMs;
  const safeDuration = Math.max(200, durationMs);

  const renderedItems = events
    .map((ev) => {
      const kind: CombatTextKind = ev.kind ?? "normal";
      const birth = ev.createdAtMs ?? birthMapRef.current.get(ev.id) ?? effectiveNow;

      let progress: number;
      if (staticMode) {
        progress = 0.24;
      } else {
        const ageMs = effectiveNow - birth;
        if (ageMs < 0 || ageMs > safeDuration) return null;
        progress = ageMs / safeDuration;
      }

      const drift = ev.driftX ?? deterministicDrift(ev.id);
      let dx = 0;
      let dy = 0;
      let scale = 1;
      let opacity = 1;

      if (reducedMotion || staticMode) {
        dx = drift * (staticMode ? 0.35 : 0.2);
        dy = kind === "crit" ? -32 : kind === "heal" || kind === "mana" || kind === "xp" ? -26 : -20;
        if (!staticMode) {
          opacity = progress > 0.7 ? 1 - (progress - 0.7) / 0.3 : Math.min(1, progress / 0.12);
        }
        scale = kind === "crit" ? 1.2 : 1;
      } else {
        opacity =
          progress < 0.08
            ? progress / 0.08
            : progress > 0.68
              ? Math.max(0, 1 - (progress - 0.68) / 0.32)
              : 1;

        if (kind === "crit") {
          dx = drift * easeOutQuad(progress);
          dy = -(260 * progress - 240 * progress * progress);
          scale = computeCritScale(progress);
        } else if (kind === "normal") {
          dx = drift * easeOutQuad(progress);
          dy = -(210 * progress - 210 * progress * progress);
          scale = computeNormalScale(progress);
        } else if (kind === "heal") {
          dx = drift * 0.28 * progress;
          dy = -56 * easeOutCubic(progress);
          scale = progress < 0.18 ? 0.8 + 0.26 * easeOutCubic(progress / 0.18) : 1.02;
        } else if (kind === "mana") {
          dx = drift * 0.25 * progress;
          dy = -52 * easeOutCubic(progress);
          scale = 0.96 + 0.08 * easeOutCubic(Math.min(1, progress / 0.2));
        } else if (kind === "xp") {
          dx = drift * 0.22 * progress;
          dy = -58 * easeOutCubic(progress);
          scale = computeNormalScale(progress);
        } else {
          // block / miss
          dx = drift * 0.5 * easeOutQuad(progress);
          dy = -34 * easeOutCubic(progress);
          scale = 0.92 + 0.08 * Math.min(1, progress / 0.16);
        }
      }

      const xPct = ev.xPercent ?? 50;
      const yPct = ev.yPercent ?? 50;

      const isTag = kind === "block" || kind === "miss";
      let color = "#F4F9F7";
      let fontSize = 20;
      let textShadow =
        "-1px -1px 0 #0A1011, 1px -1px 0 #0A1011, -1px 1px 0 #0A1011, 1px 1px 0 #0A1011, 2px 3px 0 #0A1011";

      if (kind === "crit") {
        color = "#FFE066";
        fontSize = 28;
        textShadow =
          "0 0 12px rgba(255, 82, 62, 0.82), -2px -2px 0 #5C0E10, 2px -2px 0 #5C0E10, -2px 2px 0 #5C0E10, 2px 2px 0 #5C0E10, 0 4px 0 #1E0406";
      } else if (kind === "heal") {
        color = "#5AF0A4";
        fontSize = 20;
        textShadow =
          "0 0 10px rgba(78, 232, 155, 0.6), -1px -1px 0 #082014, 1px -1px 0 #082014, -1px 1px 0 #082014, 1px 1px 0 #082014, 2px 2px 0 #082014";
      } else if (kind === "mana") {
        color = "#5CE1E6";
        fontSize = 19;
        textShadow =
          "0 0 10px rgba(92, 225, 230, 0.58), -1px -1px 0 #061A20, 1px -1px 0 #061A20, -1px 1px 0 #061A20, 1px 1px 0 #061A20, 2px 2px 0 #061A20";
      } else if (kind === "xp") {
        color = "#FFD54F";
        fontSize = 18;
        textShadow =
          "0 0 10px rgba(255, 213, 79, 0.55), -1px -1px 0 #1D1504, 1px -1px 0 #1D1504, -1px 1px 0 #1D1504, 1px 1px 0 #1D1504, 2px 2px 0 #1D1504";
      } else if (kind === "block") {
        color = "#DCE5D8";
        fontSize = 12;
        textShadow = "1px 1px 0 #0A1011";
      } else if (kind === "miss") {
        color = "#9AB0B4";
        fontSize = 12;
        textShadow = "1px 1px 0 #0A1011";
      }

      const sparkleSpread = 6 + progress * 10;

      return (
        <span
          key={ev.id}
          style={{
            position: "absolute",
            left: `${xPct}%`,
            top: `${yPct}%`,
            transform: `translate(-50%, -50%) translate3d(${dx.toFixed(1)}px, ${dy.toFixed(
              1
            )}px, 0) scale(${scale.toFixed(3)})`,
            opacity,
            whiteSpace: "nowrap",
            fontFamily: "var(--mc-font-numeral)",
            fontVariantNumeric: "tabular-nums",
            fontWeight: 900,
            fontSize,
            lineHeight: 1,
            letterSpacing: kind === "crit" ? "0.04em" : isTag ? "0.1em" : "0.01em",
            color,
            textShadow,
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            willChange: "transform, opacity",
            ...(isTag
              ? {
                  padding: "3px 7px",
                  fontFamily: "var(--mc-font-pixel)",
                  background: "rgba(14, 20, 22, 0.9)",
                  border: `2px solid ${kind === "block" ? "#8A9AA0" : "#5A6B6F"}`,
                  boxShadow: "2px 2px 0 #0A1011",
                  textTransform: "uppercase",
                }
              : {}),
          }}
        >
          {kind === "crit" && (
            <span
              aria-hidden="true"
              style={{
                fontSize: 15,
                color: "#FFF8D8",
                textShadow: "0 0 8px #FFD54F, 1px 1px 0 #4A0D10",
                transform: `translateX(${-sparkleSpread * 0.25}px) scale(${
                  0.85 + 0.35 * Math.sin(progress * Math.PI)
                })`,
              }}
            >
              ✦
            </span>
          )}
          <span>{ev.text}</span>
          {kind === "crit" && (
            <span
              aria-hidden="true"
              style={{
                fontSize: 15,
                color: "#FFF8D8",
                textShadow: "0 0 8px #FFD54F, 1px 1px 0 #4A0D10",
                transform: `translateX(${sparkleSpread * 0.25}px) scale(${
                  0.85 + 0.35 * Math.sin(progress * Math.PI)
                })`,
              }}
            >
              ✦
            </span>
          )}
        </span>
      );
    })
    .filter(Boolean);

  return (
    <div
      className={className}
      style={{
        position: "relative",
        overflow: "visible",
        pointerEvents: children ? undefined : "none",
        ...style,
      }}
    >
      {children}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          overflow: "visible",
          zIndex: 40,
        }}
      >
        {renderedItems}
      </div>
    </div>
  );
};
