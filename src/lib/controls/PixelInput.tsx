import React, { useEffect, useId, useRef, useState } from "react";
import { PixelIcon, useMcUi } from "../core";
import type { BuiltInIconName, ControlSize } from "../core";

export interface PixelInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  hint?: string;
  error?: string | boolean;
  success?: string | boolean;
  leftIcon?: BuiltInIconName;
  rightSlot?: React.ReactNode;
  clearable?: boolean;
  onClear?: () => void;
  showCount?: boolean;
  size?: ControlSize;
  hotkeyHint?: string;
  containerStyle?: React.CSSProperties;
}

const SIZE_SPECS: Record<
  ControlSize,
  { height: number; padX: number; fontSize: number; icon: number }
> = {
  sm: { height: 32, padX: 10, fontSize: 12, icon: 15 },
  md: { height: 40, padX: 12, fontSize: 14, icon: 17 },
  lg: { height: 48, padX: 14, fontSize: 15, icon: 19 },
  xl: { height: 54, padX: 16, fontSize: 16, icon: 21 },
};

export const PixelInput = React.forwardRef<HTMLInputElement, PixelInputProps>(
  (
    {
      label,
      hint,
      error,
      success,
      leftIcon,
      rightSlot,
      clearable = false,
      onClear,
      showCount = false,
      maxLength,
      size = "md",
      hotkeyHint,
      disabled = false,
      readOnly = false,
      value,
      defaultValue,
      onChange,
      onFocus,
      onBlur,
      id,
      className,
      style,
      containerStyle,
      ...rest
    },
    ref
  ) => {
    const { playSound, reducedMotion } = useMcUi();
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const messageId = `${inputId}-msg`;
    const innerRef = useRef<HTMLInputElement | null>(null);
    const [focused, setFocused] = useState(false);
    const [hovered, setHovered] = useState(false);
    const [shaking, setShaking] = useState(false);
    const [uncontrolledVal, setUncontrolledVal] = useState(
      defaultValue !== undefined ? String(defaultValue) : ""
    );

    const hasError = Boolean(error);
    const hasSuccess = !hasError && Boolean(success);
    const prevErrorRef = useRef(hasError);

    const currentValue = value !== undefined ? String(value) : uncontrolledVal;
    const charCount = currentValue.length;

    useEffect(() => {
      if (hasError && !prevErrorRef.current) {
        playSound("error_buzz");
        if (!reducedMotion) {
          setShaking(true);
          const timer = window.setTimeout(() => setShaking(false), 420);
          prevErrorRef.current = hasError;
          return () => window.clearTimeout(timer);
        }
      }
      prevErrorRef.current = hasError;
      return undefined;
    }, [hasError, playSound, reducedMotion]);

    const setRefs = (el: HTMLInputElement | null) => {
      innerRef.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) ref.current = el;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (value === undefined) setUncontrolledVal(e.target.value);
      onChange?.(e);
    };

    const handleClear = () => {
      if (disabled || readOnly) return;
      playSound("click");
      if (value === undefined) setUncontrolledVal("");
      if (onClear) {
        onClear();
      } else if (onChange && innerRef.current) {
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          "value"
        )?.set;
        nativeInputValueSetter?.call(innerRef.current, "");
        const evt = new Event("input", { bubbles: true });
        innerRef.current.dispatchEvent(evt);
        onChange({
          target: innerRef.current,
          currentTarget: innerRef.current,
        } as React.ChangeEvent<HTMLInputElement>);
      }
      innerRef.current?.focus();
    };

    const sz = SIZE_SPECS[size];

    const borderColor = hasError
      ? "var(--mc-redstone)"
      : hasSuccess
        ? "var(--mc-green)"
        : focused
          ? "var(--mc-gold)"
          : hovered && !disabled
            ? "var(--mc-plaque-bevel-light)"
            : "var(--mc-stone-border)";

    const boxShadow = hasError
      ? "inset 3px 3px 0 #090e0f, inset -2px -2px 0 rgba(239,83,80,0.28), 0 0 12px var(--mc-redstone-glow)"
      : hasSuccess
        ? "inset 3px 3px 0 #090e0f, inset -2px -2px 0 rgba(78,232,155,0.25), 0 0 10px rgba(78,232,155,0.28)"
        : focused
          ? "inset 3px 3px 0 #090e0f, inset -2px -2px 0 rgba(123,150,148,0.28), 0 0 0 2px rgba(255,213,79,0.28)"
          : "inset 3px 3px 0 #090e0f, inset -2px -2px 0 rgba(123,150,148,0.22)";

    const messageText =
      typeof error === "string"
        ? error
        : typeof success === "string"
          ? success
          : hint;

    const messageColor = hasError
      ? "#ff8a80"
      : hasSuccess
        ? "var(--mc-green)"
        : "var(--mc-text-muted)";

    return (
      <div
        className={className}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 6,
          width: "100%",
          ...containerStyle,
        }}
      >
        {(label || showCount) && (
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
                htmlFor={inputId}
                style={{
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: 13,
                  fontWeight: 600,
                  color: hasError ? "#ff8a80" : "var(--mc-text-secondary)",
                  textShadow: "var(--mc-text-shadow-sm)",
                }}
              >
                {label}
              </label>
            )}
            {showCount && (
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 11,
                  color:
                    maxLength !== undefined && charCount >= maxLength
                      ? "var(--mc-gold)"
                      : "var(--mc-text-muted)",
                }}
              >
                {charCount}
                {maxLength !== undefined ? `/${maxLength}` : ""}
              </span>
            )}
          </div>
        )}

        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            gap: 8,
            height: sz.height,
            padding: `0 ${sz.padX}px`,
            background: disabled
              ? "rgba(18, 22, 23, 0.72)"
              : readOnly
                ? "rgba(22, 32, 34, 0.92)"
                : "linear-gradient(180deg, #0d1517 0%, #152124 100%)",
            border: `3px solid ${borderColor}`,
            boxShadow,
            outline: focused ? "2px dashed #FFD54F" : "none",
            outlineOffset: focused ? 2 : 0,
            opacity: disabled ? 0.56 : 1,
            transition: reducedMotion ? "none" : "border-color 140ms ease, box-shadow 140ms ease",
            animation: shaking ? "mc-error-shake 0.42s ease" : undefined,
          }}
        >
          {leftIcon && (
            <PixelIcon
              name={leftIcon}
              size={sz.icon}
              color={
                hasError
                  ? "var(--mc-redstone)"
                  : focused
                    ? "var(--mc-gold)"
                    : "var(--mc-text-muted)"
              }
            />
          )}

          <input
            ref={setRefs}
            id={inputId}
            value={value}
            defaultValue={defaultValue}
            maxLength={maxLength}
            disabled={disabled}
            readOnly={readOnly}
            aria-invalid={hasError || undefined}
            aria-describedby={messageText ? messageId : undefined}
            onChange={handleChange}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            style={{
              flex: 1,
              minWidth: 0,
              height: "100%",
              padding: 0,
              background: "transparent",
              border: "none",
              outline: "none",
              fontFamily: "var(--mc-font-pixel)",
              fontSize: sz.fontSize,
              color: disabled ? "#8ea5a1" : "var(--mc-text-primary)",
              caretColor: "var(--mc-gold)",
              ...style,
            }}
            {...rest}
          />

          {clearable && currentValue.length > 0 && !disabled && !readOnly && (
            <button
              type="button"
              aria-label="清除输入"
              onClick={handleClear}
              className="mc-focusable"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 20,
                height: 20,
                padding: 0,
                background: "rgba(70, 98, 98, 0.45)",
                border: "1px solid var(--mc-plaque-bevel-light)",
                color: "var(--mc-text-primary)",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <PixelIcon name="close" size={11} color="currentColor" />
            </button>
          )}

          {hotkeyHint && (
            <span
              aria-hidden="true"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "2px 6px",
                fontFamily: "var(--mc-font-mono)",
                fontSize: 11,
                fontWeight: 700,
                color: "var(--mc-text-secondary)",
                background: "rgba(38, 54, 54, 0.85)",
                border: "1px solid rgba(154, 181, 179, 0.55)",
                boxShadow: "inset 0 -1px 0 rgba(0, 0, 0, 0.6)",
                flexShrink: 0,
              }}
            >
              {hotkeyHint}
            </span>
          )}

          {rightSlot && (
            <span style={{ display: "inline-flex", alignItems: "center", flexShrink: 0 }}>
              {rightSlot}
            </span>
          )}
        </div>

        {messageText && (
          <div
            id={messageId}
            role={hasError ? "alert" : undefined}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              fontFamily: "var(--mc-font-pixel)",
              fontSize: 12,
              lineHeight: 1.3,
              color: messageColor,
            }}
          >
            {hasError && <PixelIcon name="warning" size={13} color="var(--mc-redstone)" />}
            {hasSuccess && <PixelIcon name="check" size={13} color="var(--mc-green)" />}
            <span>{messageText}</span>
          </div>
        )}
      </div>
    );
  }
);

PixelInput.displayName = "PixelInput";
