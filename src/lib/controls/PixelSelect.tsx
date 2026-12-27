import React, { useEffect, useId, useRef, useState } from "react";
import { MC_RARITY_SPECS, PixelIcon, useMcUi, useSpringValue } from "../core";
import type { BuiltInIconName, ControlSize, McBaseProps, RarityTier } from "../core";

export interface PixelSelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  icon?: BuiltInIconName;
  rarity?: RarityTier;
  disabled?: boolean;
}

export interface PixelSelectProps<T extends string = string> extends McBaseProps {
  options: PixelSelectOption<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  label?: string;
  hint?: string;
  error?: string | boolean;
  placeholder?: string;
  size?: ControlSize;
  disabled?: boolean;
  ariaLabel?: string;
}

const SIZE_MAP: Record<ControlSize, { height: number; padX: number; fontSize: number; icon: number }> = {
  sm: { height: 32, padX: 10, fontSize: 12, icon: 14 },
  md: { height: 40, padX: 12, fontSize: 14, icon: 16 },
  lg: { height: 48, padX: 14, fontSize: 15, icon: 18 },
  xl: { height: 54, padX: 16, fontSize: 16, icon: 20 },
};

export function PixelSelect<T extends string = string>({
  options,
  value,
  defaultValue,
  onChange,
  label,
  hint,
  error,
  placeholder = "请选择...",
  size = "md",
  disabled = false,
  ariaLabel,
  className,
  style,
}: PixelSelectProps<T>): React.ReactElement {
  const { playSound, reducedMotion } = useMcUi();
  const id = useId();
  const listboxId = `${id}-listbox`;
  const msgId = `${id}-msg`;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [uncontrolledVal, setUncontrolledVal] = useState<T | undefined>(defaultValue);

  const selectedValue = value !== undefined ? value : uncontrolledVal;
  const selectedIndex = options.findIndex((o) => o.value === selectedValue);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const [highlightedIndex, setHighlightedIndex] = useState<number>(
    selectedIndex >= 0 ? selectedIndex : 0
  );

  const hasError = Boolean(error);
  const prevErrorRef = useRef(hasError);

  const popScale = useSpringValue(open ? 1 : 0.92, {
    damping: reducedMotion ? 40 : 16,
    stiffness: reducedMotion ? 900 : 320,
    mass: 0.6,
  });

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

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      const idx = selectedIndex >= 0 ? selectedIndex : options.findIndex((o) => !o.disabled);
      setHighlightedIndex(idx >= 0 ? idx : 0);
    }
  }, [open, selectedIndex, options]);

  const moveHighlight = (direction: 1 | -1 | "home" | "end") => {
    const enabledIndices = options
      .map((opt, idx) => (opt.disabled ? -1 : idx))
      .filter((idx) => idx >= 0);
    if (enabledIndices.length === 0) return;

    let nextIdx = enabledIndices[0];
    if (direction === "home") {
      nextIdx = enabledIndices[0];
    } else if (direction === "end") {
      nextIdx = enabledIndices[enabledIndices.length - 1];
    } else {
      const curPos = enabledIndices.indexOf(highlightedIndex);
      if (curPos === -1) {
        nextIdx = direction === 1 ? enabledIndices[0] : enabledIndices[enabledIndices.length - 1];
      } else {
        nextIdx =
          enabledIndices[(curPos + direction + enabledIndices.length) % enabledIndices.length];
      }
    }
    setHighlightedIndex(nextIdx);
    playSound("tick");
    optionRefs.current[nextIdx]?.scrollIntoView({ block: "nearest" });
  };

  const commitOption = (opt: PixelSelectOption<T>) => {
    if (opt.disabled) return;
    if (value === undefined) setUncontrolledVal(opt.value);
    onChange?.(opt.value);
    playSound("click");
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        playSound("tick");
      } else {
        moveHighlight(1);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        playSound("tick");
      } else {
        moveHighlight(-1);
      }
    } else if (e.key === "Home" && open) {
      e.preventDefault();
      moveHighlight("home");
    } else if (e.key === "End" && open) {
      e.preventDefault();
      moveHighlight("end");
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        playSound("click");
      } else {
        const opt = options[highlightedIndex];
        if (opt && !opt.disabled) commitOption(opt);
      }
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  };

  const sz = SIZE_MAP[size];
  const borderColor = hasError
    ? "var(--mc-redstone)"
    : open
      ? "var(--mc-gold)"
      : hovered && !disabled
        ? "var(--mc-plaque-bevel-light)"
        : "var(--mc-stone-border)";

  const messageText = typeof error === "string" ? error : hint;

  return (
    <div
      ref={rootRef}
      className={className}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        gap: 6,
        width: "100%",
        ...style,
      }}
    >
      {label && (
        <label
          htmlFor={id}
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

      <div style={{ position: "relative", width: "100%" }}>
        <button
          ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel ?? label}
        aria-invalid={hasError || undefined}
        aria-describedby={messageText ? msgId : undefined}
        disabled={disabled}
        className="mc-focusable"
        onMouseEnter={() => {
          if (!disabled) {
            setHovered(true);
            playSound("hover");
          }
        }}
        onMouseLeave={() => setHovered(false)}
        onClick={() => {
          if (disabled) return;
          playSound("click");
          setOpen((prev) => !prev);
        }}
        onKeyDown={handleTriggerKeyDown}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          width: "100%",
          minHeight: sz.height,
          padding: `0 ${sz.padX}px`,
          background: disabled
            ? "rgba(38, 44, 46, 0.7)"
            : "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 52%, var(--mc-plaque-bot) 100%)",
          border: `3px solid ${borderColor}`,
          boxShadow: hasError
            ? "inset 2px 2px 0 rgba(255,150,150,0.45), inset -2px -2px 0 var(--mc-plaque-bevel-dark), 0 0 12px var(--mc-redstone-glow)"
            : open
              ? "inset -2px -2px 0 var(--mc-plaque-bevel-light), inset 2px 2px 0 var(--mc-plaque-bevel-dark)"
              : "inset 2px 2px 0 var(--mc-plaque-bevel-light), inset -2px -2px 0 var(--mc-plaque-bevel-dark), 0 3px 0 rgba(10,16,17,0.8)",
          fontFamily: "var(--mc-font-pixel)",
          fontSize: sz.fontSize,
          color: selectedOption ? "var(--mc-text-primary)" : "var(--mc-text-muted)",
          textShadow: "var(--mc-text-shadow-sm)",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.56 : 1,
          animation: shaking ? "mc-error-shake 0.42s ease" : undefined,
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          {selectedOption?.rarity && (
            <span
              aria-hidden="true"
              style={{
                width: 8,
                height: 8,
                flexShrink: 0,
                background: MC_RARITY_SPECS[selectedOption.rarity].color,
                boxShadow: `0 0 6px ${MC_RARITY_SPECS[selectedOption.rarity].glow}`,
                border: "1px solid #0a1011",
              }}
            />
          )}
          {selectedOption?.icon && (
            <PixelIcon name={selectedOption.icon} size={sz.icon} />
          )}
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>

        <span
          aria-hidden="true"
          style={{
            display: "inline-flex",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: reducedMotion ? "none" : "transform 140ms steps(2, end)",
            flexShrink: 0,
          }}
        >
          <PixelIcon name="chevron-down" size={14} color="var(--mc-gold)" />
        </span>
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel ?? label ?? "选项列表"}
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            zIndex: 80,
            maxHeight: 260,
            overflowY: "auto",
            padding: 6,
            background: "var(--mc-card-bg)",
            border: "3px solid var(--mc-card-border-outer)",
            boxShadow:
              "inset 0 0 0 2px var(--mc-card-border-inner), inset 0 0 0 4px var(--mc-card-border-mid), 0 10px 24px rgba(0, 0, 0, 0.65)",
            transformOrigin: "top center",
            transform: `scale(${reducedMotion ? 1 : popScale})`,
            opacity: reducedMotion ? 1 : Math.min(1, Math.max(0, (popScale - 0.88) / 0.12)),
          }}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === selectedValue;
            const isHighlighted = idx === highlightedIndex;
            const raritySpec = opt.rarity ? MC_RARITY_SPECS[opt.rarity] : undefined;

            return (
              <button
                key={opt.value}
                ref={(el) => {
                  optionRefs.current[idx] = el;
                }}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={opt.disabled}
                onMouseEnter={() => {
                  if (!opt.disabled && highlightedIndex !== idx) {
                    setHighlightedIndex(idx);
                    playSound("hover");
                  }
                }}
                onClick={() => commitOption(opt)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  width: "100%",
                  padding: "8px 10px",
                  textAlign: "left",
                  background: isHighlighted
                    ? "rgba(70, 98, 98, 0.72)"
                    : isSelected
                      ? "rgba(255, 213, 79, 0.14)"
                      : "transparent",
                  border: isHighlighted
                    ? "2px solid var(--mc-gold)"
                    : "2px solid transparent",
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: sz.fontSize,
                  color: opt.disabled
                    ? "#5f6e6b"
                    : raritySpec
                      ? raritySpec.color
                      : isSelected
                        ? "var(--mc-gold)"
                        : "var(--mc-text-primary)",
                  cursor: opt.disabled ? "not-allowed" : "pointer",
                  opacity: opt.disabled ? 0.55 : 1,
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                  {raritySpec && (
                    <span
                      aria-hidden="true"
                      style={{
                        width: 8,
                        height: 8,
                        flexShrink: 0,
                        background: raritySpec.color,
                        boxShadow: `0 0 6px ${raritySpec.glow}`,
                        border: "1px solid #0a1011",
                      }}
                    />
                  )}
                  {opt.icon && <PixelIcon name={opt.icon} size={sz.icon} />}
                  <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                    <span
                      style={{
                        fontWeight: isSelected ? 700 : 500,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {opt.label}
                    </span>
                    {opt.description && (
                      <span
                        style={{
                          fontSize: 11,
                          color: "var(--mc-text-muted)",
                          fontWeight: 400,
                        }}
                      >
                        {opt.description}
                      </span>
                    )}
                  </span>
                </span>
                {isSelected && (
                  <PixelIcon name="check" size={14} color="var(--mc-gold)" />
                )}
              </button>
            );
          })}
        </div>
      )}
      </div>

      {messageText && (
        <div
          id={msgId}
          role={hasError ? "alert" : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            fontFamily: "var(--mc-font-pixel)",
            fontSize: 12,
            color: hasError ? "#ff8a80" : "var(--mc-text-muted)",
          }}
        >
          {hasError && <PixelIcon name="warning" size={13} color="var(--mc-redstone)" />}
          <span>{messageText}</span>
        </div>
      )}
    </div>
  );
}
