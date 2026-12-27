import React, { useCallback, useEffect, useRef, useState } from "react";
import { PixelIcon, useMcUi } from "../core";
import type { ControlSize, McBaseProps } from "../core";

export interface PixelNumberStepperProps extends McBaseProps {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  label?: React.ReactNode;
  size?: ControlSize;
  disabled?: boolean;
  showMinMax?: boolean;
  id?: string;
  ariaLabel?: string;
}

const SIZE_MAP: Record<
  ControlSize,
  {
    height: number;
    btnWidth: number;
    minMaxWidth: number;
    fontSize: number;
    iconSize: number;
    readoutMinWidth: number;
    paddingX: number;
    bevel: number;
    border: number;
  }
> = {
  sm: {
    height: 32,
    btnWidth: 30,
    minMaxWidth: 38,
    fontSize: 12,
    iconSize: 12,
    readoutMinWidth: 64,
    paddingX: 8,
    bevel: 2,
    border: 2,
  },
  md: {
    height: 40,
    btnWidth: 38,
    minMaxWidth: 44,
    fontSize: 14,
    iconSize: 14,
    readoutMinWidth: 84,
    paddingX: 12,
    bevel: 3,
    border: 3,
  },
  lg: {
    height: 48,
    btnWidth: 46,
    minMaxWidth: 52,
    fontSize: 16,
    iconSize: 16,
    readoutMinWidth: 100,
    paddingX: 16,
    bevel: 3,
    border: 3,
  },
  xl: {
    height: 56,
    btnWidth: 54,
    minMaxWidth: 60,
    fontSize: 18,
    iconSize: 18,
    readoutMinWidth: 118,
    paddingX: 20,
    bevel: 4,
    border: 4,
  },
};

function getDecimalPlaces(num: number): number {
  const s = String(num);
  if (s.includes("e-")) {
    const exp = Number(s.split("e-")[1]);
    return Number.isFinite(exp) ? exp : 0;
  }
  const idx = s.indexOf(".");
  return idx === -1 ? 0 : s.length - idx - 1;
}

function clampAndRound(val: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, val));
  const decimals = Math.max(getDecimalPlaces(step), getDecimalPlaces(min), getDecimalPlaces(max));
  if (decimals === 0) return Math.round(clamped);
  const factor = Math.pow(10, Math.min(decimals, 6));
  return Math.round(clamped * factor) / factor;
}

export const PixelNumberStepper: React.FC<PixelNumberStepperProps> = ({
  value: controlledValue,
  defaultValue,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  unit,
  label,
  size = "md",
  disabled = false,
  showMinMax = false,
  id,
  ariaLabel,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const sz = SIZE_MAP[size];

  const [internalValue, setInternalValue] = useState<number>(() =>
    clampAndRound(defaultValue ?? min, min, max, step)
  );
  const currentValue = clampAndRound(controlledValue ?? internalValue, min, max, step);

  const [hoveredBtn, setHoveredBtn] = useState<"min" | "dec" | "inc" | "max" | null>(null);
  const [activeBtn, setActiveBtn] = useState<"min" | "dec" | "inc" | "max" | null>(null);

  const valueRef = useRef(currentValue);
  valueRef.current = currentValue;

  const holdDelayTimerRef = useRef<number | null>(null);
  const holdRepeatTimerRef = useRef<number | null>(null);
  const holdCountRef = useRef(0);
  const activeHoldDirRef = useRef<-1 | 1 | null>(null);
  const pointerHandledRef = useRef(false);

  const commitValue = useCallback(
    (nextRaw: number) => {
      const next = clampAndRound(nextRaw, min, max, step);
      if (next === valueRef.current) return false;
      valueRef.current = next;
      if (controlledValue === undefined) {
        setInternalValue(next);
      }
      onChange?.(next);
      playSound("tick");
      return true;
    },
    [controlledValue, max, min, onChange, playSound, step]
  );

  const stopHold = useCallback(() => {
    if (holdDelayTimerRef.current !== null) {
      window.clearTimeout(holdDelayTimerRef.current);
      holdDelayTimerRef.current = null;
    }
    if (holdRepeatTimerRef.current !== null) {
      window.clearTimeout(holdRepeatTimerRef.current);
      holdRepeatTimerRef.current = null;
    }
    activeHoldDirRef.current = null;
    holdCountRef.current = 0;
    setActiveBtn(null);
  }, []);

  useEffect(() => {
    return () => stopHold();
  }, [stopHold]);

  useEffect(() => {
    if (disabled) stopHold();
  }, [disabled, stopHold]);

  const commitValueRef = useRef(commitValue);
  commitValueRef.current = commitValue;

  const scheduleNextRepeat = useCallback(
    (dir: -1 | 1) => {
      if (activeHoldDirRef.current !== dir) return;
      const count = holdCountRef.current;
      // Accelerate smoothly from 130ms down to 55ms over ~10 ticks
      const interval = Math.max(55, Math.round(130 - count * 7.5));
      holdRepeatTimerRef.current = window.setTimeout(() => {
        if (activeHoldDirRef.current !== dir) return;
        const changed = commitValueRef.current(valueRef.current + dir * step);
        if (!changed) {
          stopHold();
          return;
        }
        holdCountRef.current += 1;
        scheduleNextRepeat(dir);
      }, interval);
    },
    [step, stopHold]
  );

  const startHold = useCallback(
    (dir: -1 | 1, btn: "dec" | "inc") => {
      if (disabled) return;
      const atEdge = dir === -1 ? valueRef.current <= min : valueRef.current >= max;
      if (atEdge) return;

      stopHold();
      pointerHandledRef.current = true;
      activeHoldDirRef.current = dir;
      holdCountRef.current = 0;
      setActiveBtn(btn);

      commitValueRef.current(valueRef.current + dir * step);

      // Repeat starts after 320ms delay, then accelerates 130ms -> 55ms
      holdDelayTimerRef.current = window.setTimeout(() => {
        if (activeHoldDirRef.current !== dir) return;
        const changed = commitValueRef.current(valueRef.current + dir * step);
        if (!changed) {
          stopHold();
          return;
        }
        holdCountRef.current = 1;
        scheduleNextRepeat(dir);
      }, 320);
    },
    [disabled, max, min, scheduleNextRepeat, step, stopHold]
  );

  const handleStepClick = (dir: -1 | 1) => {
    if (pointerHandledRef.current) {
      pointerHandledRef.current = false;
      return;
    }
    if (disabled) return;
    commitValue(currentValue + dir * step);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    switch (e.key) {
      case "ArrowUp":
        e.preventDefault();
        commitValue(currentValue + step);
        break;
      case "ArrowDown":
        e.preventDefault();
        commitValue(currentValue - step);
        break;
      case "Home":
        e.preventDefault();
        commitValue(min);
        break;
      case "End":
        e.preventDefault();
        commitValue(max);
        break;
      default:
        break;
    }
  };

  const atMin = currentValue <= min;
  const atMax = currentValue >= max;
  const b = sz.bevel;

  const makeStoneBtnStyle = (
    key: "min" | "dec" | "inc" | "max",
    btnDisabled: boolean,
    isMinMax = false
  ): React.CSSProperties => {
    const isHover = !btnDisabled && hoveredBtn === key;
    const isAct = !btnDisabled && activeBtn === key;
    return {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: isMinMax ? sz.minMaxWidth : sz.btnWidth,
      height: sz.height,
      padding: 0,
      fontFamily: isMinMax ? "var(--mc-font-mono)" : "var(--mc-font-pixel)",
      fontSize: isMinMax ? Math.max(10, sz.fontSize - 3) : sz.fontSize,
      fontWeight: 800,
      letterSpacing: isMinMax ? "0.04em" : undefined,
      color: btnDisabled ? "#7c8583" : isHover ? "#15191a" : "#ffffff",
      textShadow: btnDisabled
        ? "none"
        : isHover
          ? "1px 1px 0 rgba(255,255,255,0.45)"
          : "1px 1px 0 #1f2224",
      background: btnDisabled
        ? "linear-gradient(180deg, #5c6062 0%, #4d5153 100%)"
        : isAct
          ? "linear-gradient(180deg, #6b6f71 0%, #7d8183 55%, #8a8e90 100%)"
          : isHover
            ? "linear-gradient(180deg, var(--mc-stone-hover-top) 0%, #d4d8d5 52%, var(--mc-stone-hover-bot) 100%)"
            : "linear-gradient(180deg, var(--mc-stone-top) 0%, var(--mc-stone-mid) 52%, var(--mc-stone-bot) 100%)",
      border: "none",
      borderRadius: 0,
      boxShadow: isAct
        ? `inset -${b}px -${b}px 0 var(--mc-stone-bevel-hi), inset ${b}px ${b}px 0 var(--mc-stone-bevel-lo)`
        : `inset ${b}px ${b}px 0 ${isHover ? "#ffffff" : "var(--mc-stone-bevel-hi)"}, inset -${b}px -${b}px 0 var(--mc-stone-bevel-lo)`,
      cursor: btnDisabled ? "not-allowed" : "pointer",
      userSelect: "none",
      touchAction: "none",
      opacity: btnDisabled ? 0.65 : 1,
      transition: reducedMotion ? "none" : "background 100ms ease, color 100ms ease",
      flexShrink: 0,
    };
  };

  const decimals = Math.max(getDecimalPlaces(step), getDecimalPlaces(min), getDecimalPlaces(max));
  const formattedValue =
    decimals > 0 ? currentValue.toFixed(Math.min(decimals, 4)).replace(/\.?0+$/, "") : String(currentValue);

  const labelId = id ? `${id}-label` : undefined;

  return (
    <div
      className={className}
      style={{
        display: "inline-flex",
        flexDirection: "column",
        gap: 6,
        opacity: disabled ? 0.62 : 1,
        ...style,
      }}
    >
      {label !== undefined && label !== null && (
        <span
          id={labelId}
          style={{
            fontFamily: "var(--mc-font-pixel)",
            fontSize: Math.max(12, sz.fontSize - 1),
            fontWeight: 700,
            color: "var(--mc-text-secondary)",
            textShadow: "var(--mc-text-shadow-sm)",
          }}
        >
          {label}
        </span>
      )}

      <div
        id={id}
        role="spinbutton"
        tabIndex={disabled ? -1 : 0}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={currentValue}
        aria-valuetext={unit ? `${formattedValue} ${unit}` : formattedValue}
        aria-label={ariaLabel}
        aria-labelledby={!ariaLabel && labelId ? labelId : undefined}
        aria-disabled={disabled || undefined}
        onKeyDown={handleKeyDown}
        className="mc-focusable"
        style={{
          display: "inline-flex",
          alignItems: "stretch",
          border: `${sz.border}px solid var(--mc-stone-border)`,
          background: "var(--mc-bg-sunken)",
          boxShadow: "var(--mc-shadow-md)",
          borderRadius: 0,
          overflow: "hidden",
          userSelect: "none",
        }}
      >
        {showMinMax && (
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled || atMin}
            title={`设为最小值 (${min})`}
            aria-label="最小值"
            onMouseEnter={() => setHoveredBtn("min")}
            onMouseLeave={() => {
              setHoveredBtn(null);
              setActiveBtn(null);
            }}
            onPointerDown={() => !disabled && !atMin && setActiveBtn("min")}
            onPointerUp={() => setActiveBtn(null)}
            onClick={() => !disabled && commitValue(min)}
            style={{
              ...makeStoneBtnStyle("min", disabled || atMin, true),
              borderRight: "2px solid var(--mc-stone-border)",
            }}
          >
            MIN
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          disabled={disabled || atMin}
          aria-label="减少"
          onMouseEnter={() => setHoveredBtn("dec")}
          onMouseLeave={() => {
            setHoveredBtn(null);
            stopHold();
          }}
          onPointerDown={(e) => {
            if (e.button !== 0 && e.pointerType === "mouse") return;
            startHold(-1, "dec");
          }}
          onPointerUp={stopHold}
          onPointerCancel={stopHold}
          onClick={() => handleStepClick(-1)}
          style={{
            ...makeStoneBtnStyle("dec", disabled || atMin),
            borderRight: "2px solid var(--mc-stone-border)",
          }}
        >
          <PixelIcon
            name="minus"
            size={sz.iconSize}
            color={disabled || atMin ? "#7c8583" : hoveredBtn === "dec" ? "#15191a" : "#ffffff"}
          />
        </button>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            minWidth: sz.readoutMinWidth,
            height: sz.height,
            padding: `0 ${sz.paddingX}px`,
            background: "linear-gradient(180deg, #0b1113 0%, #111b1e 100%)",
            boxShadow: "inset 2px 2px 0 rgba(0, 0, 0, 0.72), inset -2px -2px 0 rgba(154, 181, 179, 0.14)",
            fontFamily: "var(--mc-font-mono)",
            fontSize: sz.fontSize,
            fontWeight: 800,
            fontVariantNumeric: "tabular-nums",
            color: disabled ? "var(--mc-text-muted)" : "var(--mc-gold)",
            textShadow: disabled ? "none" : "0 0 8px rgba(255, 213, 79, 0.35), 1px 1px 0 #0a0f10",
            whiteSpace: "nowrap",
          }}
        >
          <span>{formattedValue}</span>
          {unit && (
            <span
              style={{
                fontFamily: "var(--mc-font-pixel)",
                fontSize: Math.max(10, sz.fontSize - 2),
                fontWeight: 600,
                color: "var(--mc-text-muted)",
                textShadow: "none",
              }}
            >
              {unit}
            </span>
          )}
        </div>

        <button
          type="button"
          tabIndex={-1}
          disabled={disabled || atMax}
          aria-label="增加"
          onMouseEnter={() => setHoveredBtn("inc")}
          onMouseLeave={() => {
            setHoveredBtn(null);
            stopHold();
          }}
          onPointerDown={(e) => {
            if (e.button !== 0 && e.pointerType === "mouse") return;
            startHold(1, "inc");
          }}
          onPointerUp={stopHold}
          onPointerCancel={stopHold}
          onClick={() => handleStepClick(1)}
          style={{
            ...makeStoneBtnStyle("inc", disabled || atMax),
            borderLeft: "2px solid var(--mc-stone-border)",
          }}
        >
          <PixelIcon
            name="plus"
            size={sz.iconSize}
            color={disabled || atMax ? "#7c8583" : hoveredBtn === "inc" ? "#15191a" : "#ffffff"}
          />
        </button>

        {showMinMax && (
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled || atMax}
            title={`设为最大值 (${max})`}
            aria-label="最大值"
            onMouseEnter={() => setHoveredBtn("max")}
            onMouseLeave={() => {
              setHoveredBtn(null);
              setActiveBtn(null);
            }}
            onPointerDown={() => !disabled && !atMax && setActiveBtn("max")}
            onPointerUp={() => setActiveBtn(null)}
            onClick={() => !disabled && commitValue(max)}
            style={{
              ...makeStoneBtnStyle("max", disabled || atMax, true),
              borderLeft: "2px solid var(--mc-stone-border)",
            }}
          >
            MAX
          </button>
        )}
      </div>
    </div>
  );
};

PixelNumberStepper.displayName = "PixelNumberStepper";
