import React, { useEffect, useId, useRef, useState } from "react";
import { MC_BIOME_THEMES, PixelIcon, useMcUi } from "../../core";
import type { BiomeThemeId, McBaseProps } from "../../core";
import {
  CHAMFER_MD,
  CHAMFER_SM,
  PixelMoonGlyph,
  PixelSunGlyph,
  useIsLightTheme,
} from "./siteUtils";

export interface McThemeToggleProps extends McBaseProps {
  /** `"day-night"` toggles between light & dark themes; `"picker"` opens a 7-theme dropdown. */
  mode?: "day-night" | "picker";
  /** Target daylight reading theme used by `"day-night"` mode (default `"parchment"`). */
  lightTheme?: BiomeThemeId;
  /** Target night dark theme used by `"day-night"` mode (default `"dawn"`). */
  darkTheme?: BiomeThemeId;
  /** Show text label beside the icon (default true in `"picker"`, optional in `"day-night"`). */
  showLabel?: boolean;
  size?: "sm" | "md";
  /** Dropdown alignment for `"picker"` mode. */
  align?: "left" | "right";
}

const LIGHT_THEME_IDS: BiomeThemeId[] = ["parchment", "sandstone"];
const DARK_THEME_IDS: BiomeThemeId[] = ["dawn", "spring", "summer", "autumn", "hidden"];

export const McThemeToggle: React.FC<McThemeToggleProps> = ({
  mode = "day-night",
  lightTheme = "parchment",
  darkTheme = "dawn",
  showLabel,
  size = "md",
  align = "right",
  className,
  style,
}) => {
  const { theme, setTheme, playSound, reducedMotion } = useMcUi();
  const isLight = useIsLightTheme();
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const currentSpec = MC_BIOME_THEMES[theme] ?? MC_BIOME_THEMES.dawn;
  const resolvedShowLabel = showLabel ?? mode === "picker";
  const height = size === "sm" ? 32 : 38;
  const fontSize = size === "sm" ? 12 : 13;

  useEffect(() => {
    if (!open || typeof document === "undefined") return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const bevelShadow = pressed
    ? "inset 2px 2px 0 var(--mc-plaque-bevel-dark), inset -2px -2px 0 var(--mc-plaque-bevel-light)"
    : "inset 2px 2px 0 var(--mc-plaque-bevel-light), inset -2px -2px 0 var(--mc-plaque-bevel-dark)";

  const triggerStyle: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    height,
    minWidth: resolvedShowLabel ? undefined : height,
    padding: resolvedShowLabel ? (size === "sm" ? "0 10px" : "0 12px") : 0,
    fontFamily: "var(--mc-font-pixel)",
    fontSize,
    fontWeight: 700,
    lineHeight: 1,
    color: "var(--mc-text-primary)",
    textShadow: "var(--mc-text-shadow-sm)",
    background: hovered
      ? "linear-gradient(180deg, var(--mc-plaque-bevel-light) -60%, var(--mc-plaque-top) 45%, var(--mc-plaque-mid) 100%)"
      : "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 55%, var(--mc-plaque-bot) 100%)",
    border: "2px solid var(--mc-plaque-border)",
    boxShadow: `${bevelShadow}, ${hovered ? "0 0 0 2px var(--mc-accent-glow)" : "var(--mc-shadow-sm)"}`,
    clipPath: CHAMFER_SM,
    cursor: "pointer",
    userSelect: "none",
    whiteSpace: "nowrap",
    transform: pressed ? "translateY(1px)" : hovered ? "translateY(-1px)" : "translateY(0)",
    transition: reducedMotion ? "none" : "transform 90ms ease, box-shadow 140ms ease",
  };

  if (mode === "day-night") {
    const nextTheme = isLight ? darkTheme : lightTheme;
    const ariaLabel = isLight ? "切换到夜间暗色主题" : "切换到日间阅读主题";

    const handleToggle = () => {
      setTheme(nextTheme);
      playSound(isLight ? "toggle_off" : "toggle_on");
    };

    return (
      <button
        type="button"
        aria-label={ariaLabel}
        aria-pressed={isLight}
        title={ariaLabel}
        className={`mc-focusable${className ? ` ${className}` : ""}`}
        style={{ ...triggerStyle, ...style }}
        onMouseEnter={() => {
          setHovered(true);
          playSound("hover");
        }}
        onMouseLeave={() => {
          setHovered(false);
          setPressed(false);
        }}
        onMouseDown={() => setPressed(true)}
        onMouseUp={() => setPressed(false)}
        onClick={handleToggle}
      >
        <span
          style={{
            display: "inline-flex",
            color: "var(--mc-accent)",
            transition: reducedMotion ? "none" : "transform 200ms ease",
            transform: isLight ? "rotate(0deg)" : "rotate(-12deg)",
          }}
        >
          {isLight ? (
            <PixelSunGlyph size={size === "sm" ? 15 : 17} color="currentColor" />
          ) : (
            <PixelMoonGlyph size={size === "sm" ? 15 : 17} color="currentColor" />
          )}
        </span>
        {resolvedShowLabel && <span>{isLight ? "日间" : "夜间"}</span>}
      </button>
    );
  }

  const handleSelectTheme = (id: BiomeThemeId) => {
    const spec = MC_BIOME_THEMES[id];
    setTheme(id);
    playSound(spec.isLight ? "toggle_on" : "click");
    setOpen(false);
    triggerRef.current?.focus();
  };

  const renderGroup = (title: string, badge: string, ids: BiomeThemeId[]) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "5px 8px 3px",
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: "0.08em",
          color: "var(--mc-text-muted)",
        }}
      >
        <span>{title}</span>
        <span
          style={{
            padding: "1px 5px",
            fontSize: 9,
            border: "1px solid var(--mc-divider)",
            background: "var(--mc-surface-muted)",
            color: "var(--mc-text-secondary)",
          }}
        >
          {badge}
        </span>
      </div>
      {ids.map((id) => {
        const spec = MC_BIOME_THEMES[id];
        const active = theme === id;
        return (
          <button
            key={id}
            type="button"
            role="menuitemradio"
            aria-checked={active}
            className="mc-focusable"
            onClick={() => handleSelectTheme(id)}
            onMouseEnter={() => playSound("tick")}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              width: "100%",
              padding: "7px 8px",
              textAlign: "left",
              fontFamily: "var(--mc-font-pixel)",
              color: active ? "var(--mc-accent)" : "var(--mc-text-primary)",
              background: active ? "var(--mc-surface-muted)" : "transparent",
              border: active ? "2px solid var(--mc-accent-border)" : "2px solid transparent",
              clipPath: CHAMFER_SM,
              cursor: "pointer",
              transition: reducedMotion ? "none" : "background 110ms ease, border-color 110ms ease",
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
              {/* Live dual swatch */}
              <span
                aria-hidden="true"
                style={{
                  position: "relative",
                  width: 24,
                  height: 24,
                  flexShrink: 0,
                  background: `linear-gradient(135deg, ${spec.plaqueTop} 0%, ${spec.plaqueBot} 55%, ${spec.accent} 55%, ${spec.accentSecondary} 100%)`,
                  border: "2px solid var(--mc-card-border-outer)",
                  boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.45)",
                }}
              />
              <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                <span style={{ fontSize: 13, fontWeight: 800, lineHeight: 1.2 }}>
                  {spec.label}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    color: "var(--mc-text-muted)",
                    fontFamily: "var(--mc-font-mono)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {spec.subtitle}
                </span>
              </span>
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
              <span
                style={{
                  fontSize: 9,
                  fontWeight: 700,
                  padding: "2px 4px",
                  color: spec.isLight ? "var(--mc-gold)" : "var(--mc-purple)",
                  background: "var(--mc-surface-muted)",
                  border: "1px solid var(--mc-divider)",
                }}
              >
                {spec.isLight ? "日间" : "夜间"}
              </span>
              {active && <PixelIcon name="check" size={13} color="var(--mc-accent)" />}
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={className}
      style={{
        position: "relative",
        display: "inline-flex",
        ...style,
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`切换主题，当前：${currentSpec.label}`}
        className="mc-focusable"
        style={triggerStyle}
        onMouseEnter={() => {
          setHovered(true);
          playSound("hover");
        }}
        onMouseLeave={() => {
          setHovered(false);
          setPressed(false);
        }}
        onMouseDown={() => setPressed(true)}
        onMouseUp={() => setPressed(false)}
        onClick={() => {
          setOpen((prev) => !prev);
          playSound("click");
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 12,
            height: 12,
            background: `linear-gradient(135deg, ${currentSpec.accent} 0%, ${currentSpec.accentSecondary} 100%)`,
            border: "2px solid var(--mc-plaque-border)",
            flexShrink: 0,
          }}
        />
        {resolvedShowLabel && <span>{currentSpec.label}</span>}
        <span
          style={{
            display: "inline-flex",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: reducedMotion ? "none" : "transform 160ms ease",
          }}
        >
          <PixelIcon name="chevron-down" size={12} color="var(--mc-text-secondary)" />
        </span>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="选择主题配色"
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            [align]: 0,
            zIndex: 1200,
            width: 268,
            maxHeight: "min(72vh, 460px)",
            overflowY: "auto",
            padding: 8,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            background: "var(--mc-card-bg)",
            border: "3px solid var(--mc-card-border-outer)",
            boxShadow:
              "inset 0 0 0 2px var(--mc-card-border-inner), inset 0 0 0 4px var(--mc-card-border-mid), var(--mc-shadow-lg)",
            clipPath: CHAMFER_MD,
          }}
        >
          {renderGroup("日间阅读 · Daylight", "2", LIGHT_THEME_IDS)}
          <div style={{ height: 1, background: "var(--mc-divider)", margin: "2px 4px" }} />
          {renderGroup("夜间沉浸 · Night", "5", DARK_THEME_IDS)}
        </div>
      )}
    </div>
  );
};
