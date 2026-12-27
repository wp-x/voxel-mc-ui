import React, { useEffect, useId, useRef, useState } from "react";
import { useMcUi, useSpringValue } from "../core";
import type { McBaseProps } from "../core";

export type PixelSwitchAccent = "redstone" | "emerald" | "gold" | "amethyst";

export interface PixelSwitchProps extends McBaseProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: string;
  accent?: PixelSwitchAccent;
  disabled?: boolean;
  id?: string;
}

const ACCENT_SPECS: Record<
  PixelSwitchAccent,
  { track: string; knob: string; hi: string; lo: string; glow: string; spark: string }
> = {
  redstone: {
    track: "linear-gradient(180deg, #5f1d1b 0%, #8f2a27 100%)",
    knob: "linear-gradient(180deg, #ff706b 0%, #d43733 100%)",
    hi: "#ffc2c0",
    lo: "#5c1412",
    glow: "0 0 14px var(--mc-redstone-glow)",
    spark: "#ff9e9b",
  },
  emerald: {
    track: "linear-gradient(180deg, #174931 0%, #246e4b 100%)",
    knob: "linear-gradient(180deg, #6cf0a9 0%, #2fa569 100%)",
    hi: "#c4fce0",
    lo: "#114d2f",
    glow: "0 0 14px rgba(78, 232, 155, 0.52)",
    spark: "#6bffec",
  },
  gold: {
    track: "linear-gradient(180deg, #523b10 0%, #825d17 100%)",
    knob: "linear-gradient(180deg, #ffe37d 0%, #d99b1e 100%)",
    hi: "#fff7cc",
    lo: "#6b4809",
    glow: "0 0 14px rgba(255, 213, 79, 0.55)",
    spark: "#fff099",
  },
  amethyst: {
    track: "linear-gradient(180deg, #351f57 0%, #56328c 100%)",
    knob: "linear-gradient(180deg, #c59bff 0%, #884de0 100%)",
    hi: "#ebdcff",
    lo: "#381a69",
    glow: "0 0 14px rgba(169, 120, 248, 0.58)",
    spark: "#ffd54f",
  },
};

const SPARKS = [
  { dx: -12, dy: -16 },
  { dx: 0, dy: -20 },
  { dx: 12, dy: -14 },
  { dx: 16, dy: 4 },
];

export const PixelSwitch: React.FC<PixelSwitchProps> = ({
  checked,
  defaultChecked = false,
  onChange,
  label,
  description,
  accent = "redstone",
  disabled = false,
  id,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const [uncontrolled, setUncontrolled] = useState(defaultChecked);
  const [hovered, setHovered] = useState(false);
  const [bursting, setBursting] = useState(false);
  const [burstAnim, setBurstAnim] = useState(false);
  const burstTimerRef = useRef<number | null>(null);

  const isChecked = checked !== undefined ? checked : uncontrolled;
  const spec = ACCENT_SPECS[accent];

  const knobX = useSpringValue(isChecked ? 24 : 0, {
    damping: reducedMotion ? 40 : 14,
    stiffness: reducedMotion ? 900 : 320,
    mass: 0.62,
  });

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
    };
  }, []);

  const triggerBurst = () => {
    if (reducedMotion) return;
    setBurstAnim(false);
    setBursting(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setBurstAnim(true));
    });
    if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => {
      setBursting(false);
      setBurstAnim(false);
    }, 360);
  };

  const handleToggle = () => {
    if (disabled) return;
    const next = !isChecked;
    if (checked === undefined) setUncontrolled(next);
    playSound(next ? "toggle_on" : "toggle_off");
    if (next) triggerBurst();
    onChange?.(next);
  };

  return (
    <div
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        opacity: disabled ? 0.54 : 1,
        ...style,
      }}
    >
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={isChecked}
        disabled={disabled}
        className="mc-focusable"
        onMouseEnter={() => {
          if (!disabled) {
            setHovered(true);
            playSound("hover");
          }
        }}
        onMouseLeave={() => setHovered(false)}
        onClick={handleToggle}
        style={{
          position: "relative",
          width: 52,
          height: 28,
          padding: 0,
          flexShrink: 0,
          background: isChecked
            ? spec.track
            : "linear-gradient(180deg, #0b1214 0%, #172326 100%)",
          border: `2px solid ${hovered && !disabled ? "var(--mc-gold)" : "var(--mc-stone-border)"}`,
          boxShadow: isChecked
            ? `inset 2px 2px 0 rgba(0,0,0,0.45), ${spec.glow}`
            : "inset 3px 3px 0 #060a0b, inset -1px -1px 0 rgba(154,181,179,0.25)",
          cursor: disabled ? "not-allowed" : "pointer",
          transition: reducedMotion ? "none" : "background 140ms ease, box-shadow 140ms ease",
        }}
      >
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 2,
            left: 2,
            width: 20,
            height: 20,
            transform: `translateX(${reducedMotion ? (isChecked ? 24 : 0) : knobX}px)`,
            background: isChecked
              ? spec.knob
              : "linear-gradient(180deg, var(--mc-stone-top) 0%, var(--mc-stone-bot) 100%)",
            border: "2px solid #0e1414",
            boxShadow: isChecked
              ? `inset 2px 2px 0 ${spec.hi}, inset -2px -2px 0 ${spec.lo}`
              : "inset 2px 2px 0 var(--mc-stone-bevel-hi), inset -2px -2px 0 var(--mc-stone-bevel-lo)",
          }}
        >
          <span
            style={{
              position: "absolute",
              inset: 4,
              background: isChecked ? "#fff8e1" : "#565a5c",
              opacity: isChecked ? 0.85 : 0.6,
            }}
          />
        </span>

        {bursting && (
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              right: 8,
              top: "50%",
              pointerEvents: "none",
            }}
          >
            {SPARKS.map((s, idx) => (
              <span
                key={idx}
                style={{
                  position: "absolute",
                  width: idx % 2 === 0 ? 5 : 4,
                  height: idx % 2 === 0 ? 5 : 4,
                  background: spec.spark,
                  boxShadow: `0 0 6px ${spec.spark}`,
                  transform: burstAnim
                    ? `translate(${s.dx}px, ${s.dy}px) rotate(45deg) scale(0.1)`
                    : "translate(0, 0) rotate(45deg) scale(1)",
                  opacity: burstAnim ? 0 : 1,
                  transition: "transform 300ms ease-out, opacity 300ms ease-out",
                }}
              />
            ))}
          </span>
        )}
      </button>

      {(label || description) && (
        <label
          htmlFor={switchId}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 2,
            cursor: disabled ? "not-allowed" : "pointer",
            userSelect: "none",
          }}
        >
          {label && (
            <span
              style={{
                fontFamily: "var(--mc-font-pixel)",
                fontSize: 14,
                fontWeight: 600,
                color: "var(--mc-text-primary)",
                textShadow: "var(--mc-text-shadow-sm)",
              }}
            >
              {label}
            </span>
          )}
          {description && (
            <span
              style={{
                fontFamily: "var(--mc-font-pixel)",
                fontSize: 12,
                color: "var(--mc-text-muted)",
              }}
            >
              {description}
            </span>
          )}
        </label>
      )}
    </div>
  );
};
