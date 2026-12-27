import React, { useEffect, useId, useRef, useState } from "react";
import { PixelIcon, useMcUi } from "../core";

export interface PixelTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string | boolean;
  success?: string | boolean;
  showCount?: boolean;
  containerStyle?: React.CSSProperties;
}

export const PixelTextarea = React.forwardRef<HTMLTextAreaElement, PixelTextareaProps>(
  (
    {
      label,
      hint,
      error,
      success,
      showCount = true,
      maxLength,
      rows = 4,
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
    const textareaId = id ?? generatedId;
    const messageId = `${textareaId}-msg`;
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
                htmlFor={textareaId}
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
          <textarea
            ref={ref}
            id={textareaId}
            rows={rows}
            value={value}
            defaultValue={defaultValue}
            maxLength={maxLength}
            disabled={disabled}
            readOnly={readOnly}
            aria-invalid={hasError || undefined}
            aria-describedby={messageText ? messageId : undefined}
            onChange={(e) => {
              if (value === undefined) setUncontrolledVal(e.target.value);
              onChange?.(e);
            }}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            style={{
              display: "block",
              width: "100%",
              padding: "10px 12px",
              background: "transparent",
              border: "none",
              outline: "none",
              resize: "vertical",
              fontFamily: "var(--mc-font-pixel)",
              fontSize: 14,
              lineHeight: 1.55,
              color: disabled ? "#8ea5a1" : "var(--mc-text-primary)",
              caretColor: "var(--mc-gold)",
              ...style,
            }}
            {...rest}
          />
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

PixelTextarea.displayName = "PixelTextarea";
