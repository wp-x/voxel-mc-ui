import React, { useCallback, useEffect, useRef, useState } from "react";
import { PixelIcon, useMcUi } from "../core";
import type { ControlSize, McBaseProps } from "../core";

export interface KeybindRecorderProps extends McBaseProps {
  value?: string;
  defaultValue?: string;
  onChange?: (keybind: string) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  conflictLabel?: string;
  allowUnbind?: boolean;
  placeholder?: string;
  size?: ControlSize;
  disabled?: boolean;
  onRecordingChange?: (recording: boolean) => void;
}

const SIZE_MAP: Record<
  ControlSize,
  { height: number; fontSize: number; iconSize: number; paddingX: number; border: number }
> = {
  sm: { height: 32, fontSize: 12, iconSize: 14, paddingX: 10, border: 2 },
  md: { height: 40, fontSize: 13, iconSize: 16, paddingX: 14, border: 3 },
  lg: { height: 46, fontSize: 14, iconSize: 18, paddingX: 18, border: 3 },
  xl: { height: 54, fontSize: 16, iconSize: 20, paddingX: 22, border: 4 },
};

const MODIFIER_KEYS = new Set(["Control", "Shift", "Alt", "Meta", "OS"]);

function normalizeKeyLabel(e: KeyboardEvent): string {
  const { code, key } = e;
  if (code === "Space" || key === " ") return "Space";
  if (code.startsWith("Key") && code.length === 4) {
    return code.slice(3).toUpperCase();
  }
  if (code.startsWith("Digit") && code.length === 6) {
    return code.slice(5);
  }
  if (code.startsWith("Numpad")) {
    return `Num${code.slice(6)}`;
  }
  if (/^F([1-9]|1[0-9]|2[0-4])$/.test(key)) {
    return key;
  }
  if (key.startsWith("Arrow")) return key;
  if (key === "Tab" || key === "Enter" || key === "Backspace" || key === "Delete" || key === "Insert") {
    return key;
  }
  if (key === "Home" || key === "End" || key === "PageUp" || key === "PageDown") {
    return key;
  }
  if (key === "CapsLock") return "CapsLock";
  if (key === "Minus" || code === "Minus") return "-";
  if (code === "Equal") return "=";
  if (code === "BracketLeft") return "[";
  if (code === "BracketRight") return "]";
  if (code === "Backslash") return "\\";
  if (code === "Semicolon") return ";";
  if (code === "Quote") return "'";
  if (code === "Comma") return ",";
  if (code === "Period") return ".";
  if (code === "Slash") return "/";
  if (code === "Backquote") return "`";
  return key.length === 1 ? key.toUpperCase() : key;
}

function formatKeyCombo(raw: string): string {
  if (!raw) return "";
  return raw
    .split("+")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const lower = part.toLowerCase();
      if (lower === "ctrl" || lower === "control") return "Ctrl";
      if (lower === "shift") return "Shift";
      if (lower === "alt" || lower === "option") return "Alt";
      if (lower === "meta" || lower === "cmd" || lower === "command") return "Meta";
      if (lower === "space" || part === " ") return "Space";
      if (part.length === 1) return part.toUpperCase();
      return part;
    })
    .join(" + ");
}

export const KeybindRecorder: React.FC<KeybindRecorderProps> = ({
  value: controlledValue,
  defaultValue,
  onChange,
  label,
  description,
  conflictLabel,
  allowUnbind = false,
  placeholder = "未绑定",
  size = "md",
  disabled = false,
  onRecordingChange,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const sz = SIZE_MAP[size];

  const [internalValue, setInternalValue] = useState<string>(() => defaultValue ?? "");
  const currentValue = controlledValue !== undefined ? controlledValue : internalValue;
  const formattedValue = formatKeyCombo(currentValue);

  const [recording, setRecording] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [resetHovered, setResetHovered] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const prevConflictRef = useRef<string | undefined>(conflictLabel);

  const setRecordingState = useCallback(
    (next: boolean) => {
      setRecording(next);
      onRecordingChange?.(next);
    },
    [onRecordingChange]
  );

  const updateKeybind = useCallback(
    (next: string) => {
      if (controlledValue === undefined) {
        setInternalValue(next);
      }
      onChange?.(next);
    },
    [controlledValue, onChange]
  );

  // Play error_buzz when a conflict newly appears
  useEffect(() => {
    if (conflictLabel && conflictLabel !== prevConflictRef.current) {
      playSound("error_buzz");
    }
    prevConflictRef.current = conflictLabel;
  }, [conflictLabel, playSound]);

  // Cancel recording if disabled
  useEffect(() => {
    if (disabled && recording) {
      setRecordingState(false);
    }
  }, [disabled, recording, setRecordingState]);

  // Capture keydown globally while recording
  useEffect(() => {
    if (!recording) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === "Escape") {
        setRecordingState(false);
        playSound("tick");
        return;
      }

      if (allowUnbind && (e.key === "Backspace" || e.key === "Delete") && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) {
        updateKeybind("");
        setRecordingState(false);
        playSound("toggle_off");
        return;
      }

      if (MODIFIER_KEYS.has(e.key)) {
        return;
      }

      const parts: string[] = [];
      if (e.ctrlKey) parts.push("Ctrl");
      if (e.shiftKey) parts.push("Shift");
      if (e.altKey) parts.push("Alt");
      if (e.metaKey) parts.push("Meta");
      parts.push(normalizeKeyLabel(e));

      const combo = parts.join(" + ");
      updateKeybind(combo);
      setRecordingState(false);
      playSound("click");
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (buttonRef.current && buttonRef.current.contains(e.target as Node)) {
        return;
      }
      setRecordingState(false);
      playSound("tick");
    };

    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("pointerdown", handlePointerDown, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("pointerdown", handlePointerDown, true);
    };
  }, [allowUnbind, playSound, recording, setRecordingState, updateKeybind]);

  const handleToggleRecord = () => {
    if (disabled) return;
    if (recording) {
      setRecordingState(false);
      playSound("tick");
    } else {
      setRecordingState(true);
      playSound("hover");
    }
  };

  const canReset =
    defaultValue !== undefined &&
    formatKeyCombo(defaultValue) !== formatKeyCombo(currentValue);

  const handleReset = () => {
    if (disabled || defaultValue === undefined) return;
    updateKeybind(formatKeyCombo(defaultValue));
    setRecordingState(false);
    playSound("tick");
  };

  const hasConflict = Boolean(conflictLabel) && !recording;

  const borderColor = recording
    ? "var(--mc-gold)"
    : hasConflict
      ? "var(--mc-redstone)"
      : hovered
        ? "var(--mc-accent-border)"
        : "var(--mc-stone-border)";

  const boxShadow = recording
    ? "inset 0 0 0 2px rgba(255, 213, 79, 0.45), 0 0 16px rgba(255, 213, 79, 0.55), var(--mc-shadow-md)"
    : hasConflict
      ? "inset 2px 2px 0 rgba(239, 83, 80, 0.35), 0 0 14px var(--mc-redstone-glow), var(--mc-shadow-md)"
      : "inset 2px 2px 0 rgba(0, 0, 0, 0.65), inset -2px -2px 0 rgba(154, 181, 179, 0.2), var(--mc-shadow-sm)";

  return (
    <div
      className={className}
      style={{
        display: "inline-flex",
        flexDirection: "column",
        gap: 6,
        opacity: disabled ? 0.58 : 1,
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        {(label !== undefined || description !== undefined) && (
          <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 100 }}>
            {label !== undefined && (
              <span
                style={{
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: Math.max(12, sz.fontSize),
                  fontWeight: 700,
                  color: "var(--mc-text-primary)",
                  textShadow: "var(--mc-text-shadow-sm)",
                }}
              >
                {label}
              </span>
            )}
            {description !== undefined && (
              <span
                style={{
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: Math.max(11, sz.fontSize - 2),
                  color: "var(--mc-text-muted)",
                }}
              >
                {description}
              </span>
            )}
          </div>
        )}

        <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <button
            ref={buttonRef}
            type="button"
            disabled={disabled}
            aria-pressed={recording}
            aria-invalid={hasConflict || undefined}
            aria-label={recording ? "正在录制按键，按 Escape 取消" : `快捷键绑定：${formattedValue || placeholder}`}
            className="mc-focusable"
            onClick={handleToggleRecord}
            onMouseEnter={() => {
              if (!disabled) {
                setHovered(true);
                playSound("hover");
              }
            }}
            onMouseLeave={() => setHovered(false)}
            style={{
              position: "relative",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              minWidth: 128,
              height: sz.height,
              padding: `0 ${sz.paddingX}px`,
              fontFamily: recording ? "var(--mc-font-pixel)" : "var(--mc-font-mono)",
              fontSize: sz.fontSize,
              fontWeight: 700,
              color: recording
                ? "var(--mc-gold)"
                : hasConflict
                  ? "#ffb3b0"
                  : formattedValue
                    ? "var(--mc-text-primary)"
                    : "var(--mc-text-muted)",
              textShadow: recording
                ? "0 0 8px rgba(255, 213, 79, 0.7), 1px 1px 0 #1c1404"
                : "1px 1px 0 #0a0f10",
              background: recording
                ? "linear-gradient(180deg, rgba(64, 48, 12, 0.96) 0%, rgba(36, 26, 8, 0.98) 100%)"
                : hasConflict
                  ? "linear-gradient(180deg, rgba(68, 22, 22, 0.96) 0%, rgba(40, 12, 12, 0.98) 100%)"
                  : hovered
                    ? "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 100%)"
                    : "linear-gradient(180deg, #10191b 0%, #0b1214 100%)",
              border: `${sz.border}px solid ${borderColor}`,
              borderRadius: 0,
              boxShadow,
              cursor: disabled ? "not-allowed" : "pointer",
              userSelect: "none",
              whiteSpace: "nowrap",
              animation:
                recording && !reducedMotion
                  ? "mc-pulse-glow 0.9s ease-in-out infinite"
                  : hasConflict && !reducedMotion
                    ? "mc-error-shake 0.42s ease"
                    : undefined,
              transition: reducedMotion
                ? "none"
                : "background 120ms ease, border-color 120ms ease, box-shadow 120ms ease",
            }}
          >
            <PixelIcon
              name="key"
              size={sz.iconSize}
              color={recording ? "#ffd54f" : hasConflict ? "#ef5350" : formattedValue ? "#9ab5b3" : "#6c7f7c"}
            />
            <span>{recording ? "请按键..." : formattedValue || placeholder}</span>
          </button>

          {canReset && (
            <button
              type="button"
              disabled={disabled}
              title={`恢复默认 (${formatKeyCombo(defaultValue ?? "")})`}
              aria-label="恢复默认按键"
              className="mc-focusable"
              onClick={handleReset}
              onMouseEnter={() => {
                if (!disabled) {
                  setResetHovered(true);
                  playSound("hover");
                }
              }}
              onMouseLeave={() => setResetHovered(false)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: sz.height,
                height: sz.height,
                padding: 0,
                background: resetHovered
                  ? "linear-gradient(180deg, var(--mc-stone-hover-top) 0%, var(--mc-stone-hover-bot) 100%)"
                  : "linear-gradient(180deg, var(--mc-stone-top) 0%, var(--mc-stone-bot) 100%)",
                border: `${sz.border}px solid var(--mc-stone-border)`,
                borderRadius: 0,
                boxShadow:
                  "inset 2px 2px 0 var(--mc-stone-bevel-hi), inset -2px -2px 0 var(--mc-stone-bevel-lo), var(--mc-shadow-sm)",
                cursor: disabled ? "not-allowed" : "pointer",
                transition: reducedMotion ? "none" : "background 100ms ease",
              }}
            >
              <PixelIcon
                name="refresh"
                size={sz.iconSize}
                color={resetHovered ? "#181d1e" : "#ffffff"}
              />
            </button>
          )}
        </div>
      </div>

      {hasConflict && conflictLabel && (
        <div
          role="alert"
          style={{
            display: "inline-flex",
            alignItems: "center",
            alignSelf: "flex-start",
            gap: 6,
            padding: "3px 8px",
            background: "rgba(62, 16, 16, 0.92)",
            border: "2px solid var(--mc-redstone)",
            boxShadow: "0 0 10px rgba(239, 83, 80, 0.35), var(--mc-shadow-sm)",
            fontFamily: "var(--mc-font-pixel)",
            fontSize: 11,
            fontWeight: 700,
            color: "#ffc1be",
            textShadow: "1px 1px 0 #240707",
          }}
        >
          <PixelIcon name="warning" size={13} color="#ef5350" />
          <span>{conflictLabel}</span>
        </div>
      )}

      {recording && (
        <span
          style={{
            fontFamily: "var(--mc-font-pixel)",
            fontSize: 11,
            color: "var(--mc-gold)",
            opacity: 0.9,
          }}
        >
          按 Esc 取消{allowUnbind ? " · Backspace / Delete 解绑" : ""}
        </span>
      )}
    </div>
  );
};

KeybindRecorder.displayName = "KeybindRecorder";
