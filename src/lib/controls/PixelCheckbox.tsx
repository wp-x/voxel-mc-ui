import React, { useEffect, useId, useRef, useState } from "react";
import { PixelIcon, useMcUi, useSpringValue } from "../core";
import type { McBaseProps } from "../core";

export interface PixelCheckboxProps extends McBaseProps {
  checked?: boolean;
  defaultChecked?: boolean;
  indeterminate?: boolean;
  onChange?: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: string;
  disabled?: boolean;
  error?: string | boolean;
  id?: string;
}

export const PixelCheckbox: React.FC<PixelCheckboxProps> = ({
  checked,
  defaultChecked = false,
  indeterminate = false,
  onChange,
  label,
  description,
  disabled = false,
  error,
  id,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const inputRef = useRef<HTMLInputElement>(null);
  const [uncontrolled, setUncontrolled] = useState(defaultChecked);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const isChecked = checked !== undefined ? checked : uncontrolled;
  const hasError = Boolean(error);
  const glyphTarget = isChecked || indeterminate ? 1 : 0;

  const glyphScale = useSpringValue(glyphTarget, {
    damping: reducedMotion ? 40 : 12,
    stiffness: reducedMotion ? 900 : 320,
    mass: 0.55,
  });

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  const handleToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const next = e.target.checked;
    if (checked === undefined) setUncontrolled(next);
    playSound(next ? "toggle_on" : "toggle_off");
    onChange?.(next);
  };

  const boxBorder = hasError
    ? "var(--mc-redstone)"
    : isChecked || indeterminate
      ? "var(--mc-gold)"
      : hovered && !disabled
        ? "var(--mc-plaque-bevel-light)"
        : "var(--mc-stone-border)";

  return (
    <div
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 4,
        ...style,
      }}
    >
      <label
        htmlFor={inputId}
        onMouseEnter={() => {
          if (!disabled) {
            setHovered(true);
            playSound("hover");
          }
        }}
        onMouseLeave={() => setHovered(false)}
        style={{
          display: "inline-flex",
          alignItems: "flex-start",
          gap: 10,
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.55 : 1,
          userSelect: "none",
        }}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="checkbox"
          checked={isChecked}
          disabled={disabled}
          aria-checked={indeterminate ? "mixed" : isChecked}
          aria-invalid={hasError || undefined}
          onChange={handleToggle}
          onFocus={(e) => {
            try {
              setFocused(e.currentTarget.matches(":focus-visible"));
            } catch {
              setFocused(true);
            }
          }}
          onBlur={() => setFocused(false)}
          style={{
            position: "absolute",
            opacity: 0,
            width: 1,
            height: 1,
            margin: 0,
            pointerEvents: "none",
          }}
        />

        <span
          aria-hidden="true"
          style={{
            position: "relative",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 22,
            height: 22,
            marginTop: 1,
            flexShrink: 0,
            background:
              isChecked || indeterminate
                ? "linear-gradient(180deg, #3c6b53 0%, #264d3b 100%)"
                : "linear-gradient(180deg, #0d1517 0%, #162226 100%)",
            border: `2px solid ${boxBorder}`,
            outline: focused ? "3px dashed #FFD54F" : "none",
            outlineOffset: focused ? 2 : 0,
            boxShadow: hasError
              ? "inset 2px 2px 0 #090e0f, 0 0 10px var(--mc-redstone-glow)"
              : isChecked || indeterminate
                ? "inset 2px 2px 0 rgba(126,244,184,0.4), inset -2px -2px 0 rgba(10,30,20,0.8)"
                : "inset 3px 3px 0 #080c0d, inset -1px -1px 0 rgba(154,181,179,0.22)",
            transition: reducedMotion ? "none" : "background 120ms ease, border-color 120ms ease",
          }}
        >
          {indeterminate ? (
            <span
              style={{
                width: 10,
                height: 4,
                background: "var(--mc-gold)",
                boxShadow: "0 0 6px rgba(255, 213, 79, 0.5)",
                transform: `scale(${reducedMotion ? 1 : glyphScale})`,
              }}
            />
          ) : (
            <span
              style={{
                display: "inline-flex",
                transform: `scale(${reducedMotion ? (isChecked ? 1 : 0) : Math.max(0, glyphScale)})`,
                opacity: isChecked ? 1 : Math.max(0, glyphScale),
              }}
            >
              <PixelIcon name="check" size={14} color="var(--mc-gold)" />
            </span>
          )}
        </span>

        {(label || description) && (
          <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {label && (
              <span
                style={{
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: 14,
                  fontWeight: 600,
                  lineHeight: 1.35,
                  color: hasError ? "#ff8a80" : "var(--mc-text-primary)",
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
                  lineHeight: 1.4,
                  color: "var(--mc-text-muted)",
                }}
              >
                {description}
              </span>
            )}
          </span>
        )}
      </label>

      {typeof error === "string" && (
        <span
          role="alert"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            marginLeft: 32,
            fontSize: 12,
            color: "#ff8a80",
          }}
        >
          <PixelIcon name="warning" size={12} color="var(--mc-redstone)" />
          <span>{error}</span>
        </span>
      )}
    </div>
  );
};
