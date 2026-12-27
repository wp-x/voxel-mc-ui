import React, { useId, useRef } from "react";
import { useMcUi } from "../core";
import type { McBaseProps } from "../core";

export interface PixelRadioOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  description?: string;
  disabled?: boolean;
}

export interface PixelRadioGroupProps<T extends string = string> extends McBaseProps {
  name?: string;
  label?: string;
  options: PixelRadioOption<T>[];
  value: T;
  onChange: (value: T) => void;
  orientation?: "vertical" | "horizontal";
  disabled?: boolean;
}

export function PixelRadioGroup<T extends string = string>({
  name,
  label,
  options,
  value,
  onChange,
  orientation = "vertical",
  disabled = false,
  className,
  style,
}: PixelRadioGroupProps<T>): React.ReactElement {
  const { playSound, reducedMotion } = useMcUi();
  const groupId = useId();
  const radioName = name ?? groupId;
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const enabled = options
      .map((opt, idx) => (opt.disabled ? -1 : idx))
      .filter((idx) => idx >= 0);
    if (enabled.length === 0) return;

    const pos = enabled.indexOf(selectedIndex);
    let target: number | null = null;

    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      target = enabled[(pos + 1) % enabled.length];
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      target = enabled[(pos - 1 + enabled.length) % enabled.length];
    } else if (e.key === "Home") {
      e.preventDefault();
      target = enabled[0];
    } else if (e.key === "End") {
      e.preventDefault();
      target = enabled[enabled.length - 1];
    }

    if (target !== null) {
      const opt = options[target];
      if (opt && opt.value !== value) {
        playSound("tick");
        onChange(opt.value);
      }
      itemRefs.current[target]?.focus();
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      data-name={radioName}
      onKeyDown={handleKeyDown}
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        ...style,
      }}
    >
      {label && (
        <span
          style={{
            fontFamily: "var(--mc-font-pixel)",
            fontSize: 13,
            fontWeight: 600,
            color: "var(--mc-text-secondary)",
            textShadow: "var(--mc-text-shadow-sm)",
          }}
        >
          {label}
        </span>
      )}

      <div
        style={{
          display: "flex",
          flexDirection: orientation === "horizontal" ? "row" : "column",
          flexWrap: orientation === "horizontal" ? "wrap" : "nowrap",
          gap: orientation === "horizontal" ? 18 : 10,
        }}
      >
        {options.map((opt, idx) => {
          const isSelected = opt.value === value;
          const isDisabled = disabled || Boolean(opt.disabled);

          return (
            <button
              key={opt.value}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              disabled={isDisabled}
              className="mc-focusable"
              onMouseEnter={() => {
                if (!isDisabled) playSound("hover");
              }}
              onClick={() => {
                if (isDisabled || isSelected) return;
                playSound("tick");
                onChange(opt.value);
              }}
              style={{
                display: "inline-flex",
                alignItems: "flex-start",
                gap: 10,
                padding: 0,
                background: "transparent",
                border: "none",
                textAlign: "left",
                cursor: isDisabled ? "not-allowed" : "pointer",
                opacity: isDisabled ? 0.52 : 1,
                userSelect: "none",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  position: "relative",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 20,
                  height: 20,
                  marginTop: 2,
                  flexShrink: 0,
                  transform: "rotate(45deg) scale(0.86)",
                  background: isSelected
                    ? "linear-gradient(135deg, #2b5962 0%, #163036 100%)"
                    : "linear-gradient(135deg, #0c1416 0%, #182528 100%)",
                  border: `2px solid ${isSelected ? "var(--mc-cyan)" : "var(--mc-stone-bevel-hi)"}`,
                  boxShadow: isSelected
                    ? "0 0 10px rgba(107, 255, 236, 0.55), inset 1px 1px 0 rgba(255,255,255,0.45)"
                    : "inset 2px 2px 0 #070b0c",
                  transition: reducedMotion
                    ? "none"
                    : "border-color 140ms ease, box-shadow 140ms ease",
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    background: isSelected ? "var(--mc-cyan)" : "transparent",
                    boxShadow: isSelected ? "0 0 8px #6bffec" : "none",
                    transform: isSelected ? "scale(1)" : "scale(0.1)",
                    transition: reducedMotion ? "none" : "transform 160ms cubic-bezier(0.34,1.56,0.64,1)",
                  }}
                />
              </span>

              <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <span
                  style={{
                    fontFamily: "var(--mc-font-pixel)",
                    fontSize: 14,
                    fontWeight: isSelected ? 700 : 500,
                    lineHeight: 1.35,
                    color: isSelected ? "var(--mc-cyan)" : "var(--mc-text-primary)",
                    textShadow: isSelected
                      ? "0 0 8px rgba(107,255,236,0.3), 1px 1px 0 #0a1011"
                      : "var(--mc-text-shadow-sm)",
                  }}
                >
                  {opt.label}
                </span>
                {opt.description && (
                  <span
                    style={{
                      fontFamily: "var(--mc-font-pixel)",
                      fontSize: 12,
                      lineHeight: 1.4,
                      color: "var(--mc-text-muted)",
                    }}
                  >
                    {opt.description}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
