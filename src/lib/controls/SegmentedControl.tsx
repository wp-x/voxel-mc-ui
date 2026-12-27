import React, { useCallback, useEffect, useRef, useState } from "react";
import { PixelIcon, useIsomorphicLayoutEffect, useMcUi } from "../core";
import type { BuiltInIconName, ControlSize, McBaseProps } from "../core";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
  icon?: BuiltInIconName;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> extends McBaseProps {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: ControlSize;
  accent?: "gold" | "plaque" | "emerald" | "amethyst";
  fullWidth?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}

const SIZE_STYLES: Record<ControlSize, { height: number; padX: number; fontSize: number; icon: number }> = {
  sm: { height: 28, padX: 10, fontSize: 12, icon: 14 },
  md: { height: 34, padX: 14, fontSize: 13, icon: 16 },
  lg: { height: 42, padX: 18, fontSize: 14, icon: 18 },
  xl: { height: 48, padX: 22, fontSize: 15, icon: 20 },
};

const THUMB_PALETTES = {
  gold: {
    bg: "linear-gradient(180deg, #ffd859 0%, #df9e1e 100%)",
    hi: "#fff2b3",
    lo: "#85550a",
    text: "#1a1203",
    textShadow: "1px 1px 0 rgba(255,244,194,0.45)",
  },
  plaque: {
    bg: "linear-gradient(180deg, #567777 0%, #3d5656 100%)",
    hi: "#9ab5b3",
    lo: "#1e2e2e",
    text: "#ffffff",
    textShadow: "1px 1px 0 #0e1616",
  },
  emerald: {
    bg: "linear-gradient(180deg, #54d48e 0%, #2a965f 100%)",
    hi: "#b5f8d4",
    lo: "#114d2f",
    text: "#ffffff",
    textShadow: "1px 1px 0 #0a2e1b",
  },
  amethyst: {
    bg: "linear-gradient(180deg, #b584ff 0%, #7d45cf 100%)",
    hi: "#e3d1ff",
    lo: "#3c1c6e",
    text: "#ffffff",
    textShadow: "1px 1px 0 #230f42",
  },
};

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  size = "md",
  accent = "plaque",
  fullWidth = false,
  disabled = false,
  ariaLabel = "分段切换",
  className,
  style,
}: SegmentedControlProps<T>): React.ReactElement {
  const { playSound, reducedMotion } = useMcUi();
  const trackRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [thumbRect, setThumbRect] = useState<{ left: number; width: number }>({ left: 0, width: 0 });
  const [ready, setReady] = useState(false);
  const [animateThumb, setAnimateThumb] = useState(false);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );

  const measure = useCallback(() => {
    const btn = itemRefs.current[selectedIndex];
    const track = trackRef.current;
    if (!btn || !track) return;
    const left = btn.offsetLeft;
    const width = btn.offsetWidth;
    setThumbRect((prev) =>
      prev.left === left && prev.width === width ? prev : { left, width }
    );
    if (width > 0) {
      setReady(true);
    }
  }, [selectedIndex]);

  useIsomorphicLayoutEffect(() => {
    measure();
  }, [measure, options.length, size, fullWidth]);

  useEffect(() => {
    const track = trackRef.current;
    let observer: ResizeObserver | undefined;
    if (track && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => measure());
      observer.observe(track);
      itemRefs.current.forEach((btn) => {
        if (btn) observer?.observe(btn);
      });
    }
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure, options.length]);

  const sz = SIZE_STYLES[size];
  const pal = THUMB_PALETTES[accent];

  const handleSelect = (opt: SegmentedOption<T>) => {
    if (disabled || opt.disabled || opt.value === value) return;
    playSound("tick");
    setAnimateThumb(true);
    onChange(opt.value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const enabledIndices = options
      .map((opt, idx) => (opt.disabled ? -1 : idx))
      .filter((idx) => idx >= 0);
    if (enabledIndices.length === 0) return;

    const currentPos = enabledIndices.indexOf(selectedIndex);
    let targetIndex: number | null = null;

    if (e.key === "ArrowRight") {
      e.preventDefault();
      targetIndex = enabledIndices[(currentPos + 1) % enabledIndices.length];
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      targetIndex =
        enabledIndices[(currentPos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (e.key === "Home") {
      e.preventDefault();
      targetIndex = enabledIndices[0];
    } else if (e.key === "End") {
      e.preventDefault();
      targetIndex = enabledIndices[enabledIndices.length - 1];
    }

    if (targetIndex !== null) {
      const next = options[targetIndex];
      if (next && next.value !== value) {
        playSound("tick");
        setAnimateThumb(true);
        onChange(next.value);
      }
      itemRefs.current[targetIndex]?.focus();
    }
  };

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      className={className}
      onKeyDown={handleKeyDown}
      style={{
        position: "relative",
        display: fullWidth ? "flex" : "inline-flex",
        width: fullWidth ? "100%" : undefined,
        alignItems: "center",
        padding: 3,
        gap: 2,
        background: "var(--mc-bg-sunken)",
        border: "3px solid var(--mc-stone-border)",
        boxShadow:
          "inset 3px 3px 0 #050809, inset -2px -2px 0 rgba(123, 150, 148, 0.25)",
        opacity: disabled ? 0.56 : 1,
        userSelect: "none",
        ...style,
      }}
    >
      {ready && thumbRect.width > 0 && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 3,
            bottom: 3,
            left: 0,
            width: thumbRect.width,
            transform: `translate3d(${thumbRect.left}px, 0, 0)`,
            transition:
              animateThumb && !reducedMotion
                ? "transform 180ms cubic-bezier(0.22, 1, 0.36, 1), width 180ms cubic-bezier(0.22, 1, 0.36, 1)"
                : "none",
            background: pal.bg,
            border: "2px solid #0e1414",
            boxShadow: `inset 2px 2px 0 ${pal.hi}, inset -2px -2px 0 ${pal.lo}`,
            pointerEvents: "none",
            zIndex: 0,
          }}
        />
      )}

      {options.map((opt, idx) => {
        const isSelected = opt.value === value;
        const isOptDisabled = disabled || Boolean(opt.disabled);
        return (
          <button
            key={opt.value}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isSelected}
            tabIndex={isSelected ? 0 : -1}
            disabled={isOptDisabled}
            className="mc-focusable"
            onClick={() => handleSelect(opt)}
            onMouseEnter={() => {
              if (!isOptDisabled && !isSelected) playSound("hover");
            }}
            style={{
              position: "relative",
              zIndex: 1,
              flex: fullWidth ? 1 : undefined,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              height: sz.height,
              padding: `0 ${sz.padX}px`,
              background: "transparent",
              border: "none",
              fontFamily: "var(--mc-font-pixel)",
              fontSize: sz.fontSize,
              fontWeight: isSelected ? 700 : 500,
              color: isSelected
                ? pal.text
                : isOptDisabled
                  ? "#5f6e6b"
                  : "var(--mc-text-secondary)",
              textShadow: isSelected ? pal.textShadow : "1px 1px 0 #050809",
              cursor: isOptDisabled ? "not-allowed" : "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {opt.icon && (
              <PixelIcon
                name={opt.icon}
                size={sz.icon}
                color={isSelected ? pal.text : "currentColor"}
              />
            )}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
