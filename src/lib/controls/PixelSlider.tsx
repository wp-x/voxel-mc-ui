import React, { useCallback, useId, useRef, useState } from "react";
import { useMcUi } from "../core";
import type { McBaseProps } from "../core";

export interface PixelSliderProps extends McBaseProps {
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  label?: string;
  unit?: string;
  showTicks?: boolean;
  showValue?: boolean;
  accent?: "gold" | "emerald" | "cyan" | "redstone" | "amethyst";
  disabled?: boolean;
  formatValue?: (val: number) => string;
}

const ACCENT_FILL: Record<NonNullable<PixelSliderProps["accent"]>, string> = {
  gold: "linear-gradient(180deg, #ffe37d 0%, #d49419 100%)",
  emerald: "linear-gradient(180deg, #6cf0a9 0%, #2a9b62 100%)",
  cyan: "linear-gradient(180deg, #8df5ff 0%, #2fb2bd 100%)",
  redstone: "linear-gradient(180deg, #ff7975 0%, #c93330 100%)",
  amethyst: "linear-gradient(180deg, #c59bff 0%, #7d45cf 100%)",
};

export const PixelSlider: React.FC<PixelSliderProps> = ({
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue = min,
  onChange,
  label,
  unit = "",
  showTicks = true,
  showValue = true,
  accent = "gold",
  disabled = false,
  formatValue,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const sliderId = useId();
  const trackRef = useRef<HTMLDivElement>(null);
  const lastTickTimeRef = useRef(0);
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const rawValue = value !== undefined ? value : uncontrolled;
  const clamped = Math.max(min, Math.min(max, rawValue));
  const range = Math.max(0.0001, max - min);
  const pct = ((clamped - min) / range) * 100;

  const displayValue = formatValue ? formatValue(clamped) : `${clamped}${unit}`;

  const playThrottledTick = useCallback(() => {
    const now = performance.now();
    if (now - lastTickTimeRef.current > 45) {
      lastTickTimeRef.current = now;
      playSound("tick");
    }
  }, [playSound]);

  const snapValue = useCallback(
    (next: number) => {
      const snapped = Math.round((next - min) / step) * step + min;
      const decimals = step.toString().includes(".")
        ? step.toString().split(".")[1].length
        : 0;
      return Number(Math.max(min, Math.min(max, snapped)).toFixed(decimals));
    },
    [min, max, step]
  );

  const emitValue = useCallback(
    (next: number) => {
      const snapped = snapValue(next);
      if (snapped === clamped) return;
      if (value === undefined) setUncontrolled(snapped);
      playThrottledTick();
      onChange?.(snapped);
    },
    [snapValue, clamped, value, playThrottledTick, onChange]
  );

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      emitValue(min + ratio * range);
    },
    [min, range, emitValue]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || disabled) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const bigStep = step * 10;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      emitValue(clamped + (e.shiftKey ? bigStep : step));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      emitValue(clamped - (e.shiftKey ? bigStep : step));
    } else if (e.key === "Home") {
      e.preventDefault();
      emitValue(min);
    } else if (e.key === "End") {
      e.preventDefault();
      emitValue(max);
    }
  };

  // Compute discrete ticks (cap at 11 ticks for clarity)
  const rawSteps = Math.floor(range / step);
  const tickCount = showTicks ? Math.min(11, Math.max(2, rawSteps + 1)) : 0;
  const ticks = Array.from({ length: tickCount }, (_, i) => (i / (tickCount - 1)) * 100);

  const showBubble = dragging || hovered || focused;

  return (
    <div
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        width: "100%",
        opacity: disabled ? 0.52 : 1,
        userSelect: "none",
        ...style,
      }}
    >
      {(label || showValue) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          {label && (
            <label
              htmlFor={sliderId}
              style={{
                fontFamily: "var(--mc-font-pixel)",
                fontSize: 13,
                fontWeight: 600,
                color: "var(--mc-text-secondary)",
                textShadow: "var(--mc-text-shadow-sm)",
              }}
            >
              {label}
            </label>
          )}
          {showValue && (
            <span
              style={{
                fontFamily: "var(--mc-font-numeral)",
                fontSize: 13,
                fontWeight: 700,
                color: "var(--mc-gold)",
                textShadow: "var(--mc-text-shadow-sm)",
              }}
            >
              {displayValue}
            </span>
          )}
        </div>
      )}

      <div
        ref={trackRef}
        id={sliderId}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label ?? "滑块"}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={clamped}
        aria-valuetext={displayValue}
        aria-disabled={disabled || undefined}
        className="mc-focusable"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onMouseEnter={() => {
          if (!disabled) setHovered(true);
        }}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={handleKeyDown}
        style={{
          position: "relative",
          height: 28,
          display: "flex",
          alignItems: "center",
          cursor: disabled ? "not-allowed" : dragging ? "grabbing" : "pointer",
          touchAction: "none",
        }}
      >
        {/* Recessed stone trough */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 12,
            background: "linear-gradient(180deg, #0b1113 0%, #192427 100%)",
            border: "2px solid var(--mc-stone-border)",
            boxShadow:
              "inset 2px 2px 0 #050809, inset -1px -1px 0 rgba(154,181,179,0.22)",
          }}
        >
          {/* Filled active bar */}
          <div
            style={{
              height: "100%",
              width: `${pct}%`,
              background: ACCENT_FILL[accent],
              boxShadow: "inset 0 2px 0 rgba(255,255,255,0.45)",
            }}
          />

          {/* Tick marks */}
          {showTicks &&
            ticks.map((tPct, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: `${tPct}%`,
                  bottom: -6,
                  width: 2,
                  height: 4,
                  transform: "translateX(-50%)",
                  background:
                    tPct <= pct ? "var(--mc-gold)" : "rgba(154, 181, 179, 0.4)",
                  pointerEvents: "none",
                }}
              />
            ))}
        </div>

        {/* Beveled stone thumb */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: `${pct}%`,
            top: "50%",
            width: 18,
            height: 24,
            transform: `translate(-50%, -50%) scale(${dragging && !reducedMotion ? 1.08 : 1})`,
            background: dragging
              ? "linear-gradient(180deg, var(--mc-stone-hover-top) 0%, var(--mc-stone-hover-bot) 100%)"
              : "linear-gradient(180deg, var(--mc-stone-top) 0%, var(--mc-stone-bot) 100%)",
            border: `2px solid ${dragging || focused ? "var(--mc-gold)" : "var(--mc-stone-border)"}`,
            boxShadow:
              "inset 2px 2px 0 var(--mc-stone-bevel-hi), inset -2px -2px 0 var(--mc-stone-bevel-lo), 0 3px 0 rgba(0,0,0,0.65)",
            pointerEvents: "none",
            transition: reducedMotion ? "none" : "transform 80ms ease",
          }}
        >
          {/* Floating pixel value bubble */}
          {showBubble && !disabled && (
            <span
              style={{
                position: "absolute",
                left: "50%",
                bottom: "calc(100% + 8px)",
                transform: "translateX(-50%)",
                padding: "2px 6px",
                fontFamily: "var(--mc-font-mono)",
                fontSize: 11,
                fontWeight: 700,
                lineHeight: 1.2,
                color: "var(--mc-gold)",
                background: "rgba(12, 18, 20, 0.96)",
                border: "2px solid var(--mc-gold)",
                boxShadow: "2px 2px 0 #050809",
                whiteSpace: "nowrap",
              }}
            >
              {displayValue}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
