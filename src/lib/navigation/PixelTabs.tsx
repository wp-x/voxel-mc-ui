import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { PixelIcon, useIsomorphicLayoutEffect, useMcUi, useSpringValue } from "../core";
import type { BuiltInIconName, McBaseProps } from "../core";

export interface PixelTabItem {
  id: string;
  label: string;
  icon?: BuiltInIconName;
  badge?: string | number;
  disabled?: boolean;
  content?: React.ReactNode;
}

export interface PixelTabsProps extends McBaseProps {
  items: PixelTabItem[];
  value?: string;
  defaultValue?: string;
  onChange?: (id: string, item: PixelTabItem) => void;
  variant?: "plaque" | "notched";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  panelClassName?: string;
  panelStyle?: CSSProperties;
  ariaLabel?: string;
}

const SIZE_SPECS = {
  sm: { padding: "6px 12px", fontSize: 12, iconSize: 14, gap: 6, badgeSize: 10 },
  md: { padding: "9px 16px", fontSize: 13, iconSize: 16, gap: 8, badgeSize: 11 },
  lg: { padding: "12px 22px", fontSize: 15, iconSize: 18, gap: 9, badgeSize: 12 },
} as const;

const PLAQUE_CLIP =
  "polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)";

const NOTCHED_TOP_CLIP =
  "polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%, 0 6px)";

const PANEL_NOTCHED_CLIP =
  "polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px))";

export const PixelTabs: React.FC<PixelTabsProps> = ({
  items,
  value: controlledValue,
  defaultValue,
  onChange,
  variant = "plaque",
  size = "md",
  fullWidth = false,
  className,
  style,
  panelClassName,
  panelStyle,
  ariaLabel = "标签导航",
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const baseId = useId();
  const tablistRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const firstEnabledId = useMemo(
    () => items.find((item) => !item.disabled)?.id ?? items[0]?.id ?? "",
    [items]
  );

  const [uncontrolledValue, setUncontrolledValue] = useState<string>(
    defaultValue ?? firstEnabledId
  );

  const isControlled = controlledValue !== undefined;
  const activeId = isControlled ? controlledValue : uncontrolledValue;

  const activeItem = useMemo(
    () => items.find((item) => item.id === activeId) ?? items.find((item) => !item.disabled) ?? items[0],
    [items, activeId]
  );

  const effectiveActiveId = activeItem?.id ?? "";

  const [indicatorTarget, setIndicatorTarget] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });

  const measureActiveTab = useCallback(() => {
    const listEl = tablistRef.current;
    const activeEl = tabRefs.current.get(effectiveActiveId);
    if (!listEl || !activeEl) {
      setIndicatorTarget({ left: 0, width: 0 });
      return;
    }
    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    setIndicatorTarget((prev) =>
      prev.left === left && prev.width === width ? prev : { left, width }
    );
  }, [effectiveActiveId]);

  useIsomorphicLayoutEffect(() => {
    measureActiveTab();
  }, [measureActiveTab, items, size, variant, fullWidth]);

  useEffect(() => {
    const listEl = tablistRef.current;
    if (!listEl || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measureActiveTab());
    observer.observe(listEl);
    tabRefs.current.forEach((btn) => observer.observe(btn));
    return () => observer.disconnect();
  }, [measureActiveTab, items]);

  const springConfig = { damping: 18, stiffness: 280, mass: 0.6 };
  const sprungLeft = useSpringValue(indicatorTarget.left, springConfig);
  const sprungWidth = useSpringValue(indicatorTarget.width, springConfig);

  const indicatorLeft = reducedMotion ? indicatorTarget.left : sprungLeft;
  const indicatorWidth = reducedMotion ? indicatorTarget.width : sprungWidth;

  const selectTab = useCallback(
    (item: PixelTabItem, focusAfter = false) => {
      if (item.disabled) return;
      if (!isControlled) {
        setUncontrolledValue(item.id);
      }
      if (item.id !== effectiveActiveId) {
        playSound("tick");
        onChange?.(item.id, item);
      }
      if (focusAfter) {
        tabRefs.current.get(item.id)?.focus();
      }
    },
    [effectiveActiveId, isControlled, onChange, playSound]
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const enabledItems = items.filter((item) => !item.disabled);
      if (enabledItems.length === 0) return;

      const currentIdx = enabledItems.findIndex((item) => item.id === effectiveActiveId);
      let nextIdx = -1;

      switch (event.key) {
        case "ArrowRight":
          nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % enabledItems.length;
          break;
        case "ArrowLeft":
          nextIdx =
            currentIdx < 0
              ? enabledItems.length - 1
              : (currentIdx - 1 + enabledItems.length) % enabledItems.length;
          break;
        case "Home":
          nextIdx = 0;
          break;
        case "End":
          nextIdx = enabledItems.length - 1;
          break;
        default:
          return;
      }

      event.preventDefault();
      const targetItem = enabledItems[nextIdx];
      if (targetItem) {
        selectTab(targetItem, true);
      }
    },
    [items, effectiveActiveId, selectTab]
  );

  const spec = SIZE_SPECS[size];
  const hasAnyContent = items.some((item) => item.content !== undefined);
  const showPanel = hasAnyContent && activeItem?.content !== undefined;
  const isPlaque = variant === "plaque";

  const registerRef = (id: string) => (el: HTMLButtonElement | null) => {
    if (el) {
      tabRefs.current.set(id, el);
    } else {
      tabRefs.current.delete(id);
    }
  };

  return (
    <div
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        width: fullWidth ? "100%" : undefined,
        fontFamily: "var(--mc-font-pixel)",
        ...style,
      }}
    >
      {/* Tablist */}
      <div
        ref={tablistRef}
        role="tablist"
        aria-label={ariaLabel}
        onKeyDown={handleKeyDown}
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "row",
          alignItems: isPlaque ? "center" : "flex-end",
          gap: isPlaque ? 8 : 4,
          width: fullWidth ? "100%" : undefined,
          padding: isPlaque ? "4px 4px 10px 4px" : "0 8px",
          borderBottom: isPlaque ? "2px solid rgba(154, 181, 179, 0.22)" : "none",
          zIndex: 2,
          overflowX: isPlaque ? "auto" : "visible",
          flexWrap: isPlaque ? "nowrap" : "wrap",
          scrollbarWidth: "none",
        }}
      >
        {items.map((item) => {
          const isActive = item.id === effectiveActiveId;
          const isDisabled = Boolean(item.disabled);
          const tabId = `${baseId}-tab-${item.id}`;
          const panelId = `${baseId}-panel-${item.id}`;

          const tabStyle: CSSProperties = isPlaque
            ? {
                position: "relative",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: spec.gap,
                flex: fullWidth ? 1 : "0 0 auto",
                padding: spec.padding,
                fontSize: spec.fontSize,
                fontWeight: isActive ? 700 : 600,
                fontFamily: "var(--mc-font-pixel)",
                letterSpacing: "0.02em",
                whiteSpace: "nowrap",
                color: isDisabled
                  ? "rgba(142, 165, 161, 0.45)"
                  : isActive
                    ? "var(--mc-accent)"
                    : "var(--mc-text-secondary)",
                textShadow: isDisabled ? "none" : "var(--mc-text-shadow-sm)",
                background: isDisabled
                  ? "linear-gradient(180deg, #2b3536 0%, #1f2728 100%)"
                  : isActive
                    ? "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 56%, var(--mc-plaque-bot) 100%)"
                    : "linear-gradient(180deg, rgba(48, 66, 66, 0.85) 0%, rgba(33, 46, 46, 0.9) 100%)",
                border: "none",
                clipPath: PLAQUE_CLIP,
                boxShadow: isActive
                  ? "inset 0 2px 0 var(--mc-accent), inset 0 -2px 0 rgba(17, 25, 25, 0.85), inset 2px 0 0 rgba(180, 206, 204, 0.45), inset -2px 0 0 rgba(32, 48, 48, 0.85)"
                  : "inset 0 2px 0 rgba(154, 181, 179, 0.35), inset 0 -2px 0 rgba(17, 25, 25, 0.78), inset 2px 0 0 rgba(154, 181, 179, 0.2), inset -2px 0 0 rgba(32, 48, 48, 0.7)",
                cursor: isDisabled ? "not-allowed" : "pointer",
                opacity: isDisabled ? 0.6 : 1,
                transform: isActive && !isDisabled ? "translateY(-1px)" : "translateY(0)",
                transition: reducedMotion
                  ? "none"
                  : "color var(--mc-dur-fast) ease, transform var(--mc-dur-fast) ease, filter var(--mc-dur-fast) ease",
                filter: isActive
                  ? "drop-shadow(0 0 8px var(--mc-accent-glow)) drop-shadow(0 3px 0 #0c100d)"
                  : "drop-shadow(0 2px 0 #0c100d)",
              }
            : {
                position: "relative",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: spec.gap,
                flex: fullWidth ? 1 : "0 0 auto",
                padding: spec.padding,
                paddingBottom: isActive ? 12 : 9,
                marginBottom: isActive ? -3 : 0,
                fontSize: spec.fontSize,
                fontWeight: isActive ? 700 : 600,
                fontFamily: "var(--mc-font-pixel)",
                letterSpacing: "0.02em",
                whiteSpace: "nowrap",
                color: isDisabled
                  ? "rgba(142, 165, 161, 0.4)"
                  : isActive
                    ? "var(--mc-accent)"
                    : "var(--mc-text-secondary)",
                textShadow: isDisabled ? "none" : "var(--mc-text-shadow-sm)",
                background: isActive
                  ? "var(--mc-card-bg)"
                  : isDisabled
                    ? "rgba(20, 25, 22, 0.65)"
                    : "rgba(20, 27, 22, 0.82)",
                border: "none",
                borderTop: isActive
                  ? "3px solid var(--mc-card-border-inner)"
                  : "2px solid var(--mc-card-border-mid)",
                borderLeft: isActive
                  ? "3px solid var(--mc-card-border-inner)"
                  : "2px solid var(--mc-card-border-mid)",
                borderRight: isActive
                  ? "3px solid var(--mc-card-border-inner)"
                  : "2px solid var(--mc-card-border-mid)",
                borderBottom: isActive ? "3px solid var(--mc-card-bg)" : "2px solid var(--mc-card-border-mid)",
                clipPath: NOTCHED_TOP_CLIP,
                cursor: isDisabled ? "not-allowed" : "pointer",
                opacity: isDisabled ? 0.55 : 1,
                boxShadow: isActive
                  ? "inset 0 2px 0 var(--mc-accent-glow)"
                  : "inset 0 -2px 0 rgba(12, 16, 13, 0.6)",
                zIndex: isActive ? 4 : 1,
                transition: reducedMotion
                  ? "none"
                  : "color var(--mc-dur-fast) ease, background var(--mc-dur-fast) ease",
              };

          return (
            <button
              key={item.id}
              ref={registerRef(item.id)}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={showPanel ? panelId : undefined}
              aria-disabled={isDisabled || undefined}
              disabled={isDisabled}
              tabIndex={isActive ? 0 : -1}
              className="mc-focusable"
              onClick={() => selectTab(item, false)}
              onMouseEnter={() => {
                if (!isDisabled && !isActive) {
                  playSound("hover");
                }
              }}
              style={tabStyle}
            >
              {/* Tiny corner rivets on active plaque tabs */}
              {isPlaque && (
                <>
                  <span
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      top: 5,
                      left: 5,
                      width: 3,
                      height: 3,
                      background: isActive ? "var(--mc-accent)" : "var(--mc-plaque-rivet-lo)",
                      boxShadow: "1px 1px 0 rgba(12, 16, 13, 0.85)",
                    }}
                  />
                  <span
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      top: 5,
                      right: 5,
                      width: 3,
                      height: 3,
                      background: isActive ? "var(--mc-accent)" : "var(--mc-plaque-rivet-lo)",
                      boxShadow: "1px 1px 0 rgba(12, 16, 13, 0.85)",
                    }}
                  />
                </>
              )}

              {item.icon && (
                <PixelIcon
                  name={item.icon}
                  size={spec.iconSize}
                  color={
                    isDisabled
                      ? "rgba(142, 165, 161, 0.45)"
                      : isActive
                        ? "var(--mc-accent)"
                        : "var(--mc-text-secondary)"
                  }
                />
              )}
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    minWidth: 18,
                    height: 18,
                    padding: "0 5px",
                    fontSize: spec.badgeSize,
                    fontFamily: "var(--mc-font-numeral)",
                    fontWeight: 700,
                    fontVariantNumeric: "tabular-nums",
                    lineHeight: 1,
                    color: isActive ? "#101614" : "var(--mc-text-primary)",
                    background: isActive
                      ? "var(--mc-accent)"
                      : "rgba(12, 18, 17, 0.72)",
                    border: isActive
                      ? "1px solid var(--mc-accent-secondary)"
                      : "1px solid rgba(154, 181, 179, 0.35)",
                    boxShadow: isActive ? "0 0 6px var(--mc-accent-glow)" : "none",
                  }}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Sliding animated gold/accent indicator bar */}
        {indicatorWidth > 0 && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 0,
              ...(isPlaque ? { bottom: -1, height: 3 } : { top: 0, height: 3 }),
              width: Math.max(0, indicatorWidth - (isPlaque ? 0 : 12)),
              transform: `translate3d(${indicatorLeft + (isPlaque ? 0 : 6)}px, 0, 0)`,
              background: "linear-gradient(90deg, var(--mc-accent), var(--mc-accent-secondary), var(--mc-accent))",
              boxShadow: "0 0 10px var(--mc-accent-glow), 0 0 2px var(--mc-accent-secondary)",
              pointerEvents: "none",
              zIndex: 5,
            }}
          />
        )}
      </div>

      {/* Optional Tab Panel */}
      {showPanel && activeItem && (
        <div
          id={`${baseId}-panel-${activeItem.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeItem.id}`}
          tabIndex={0}
          className={`mc-focusable${panelClassName ? ` ${panelClassName}` : ""}`}
          style={
            isPlaque
              ? {
                  marginTop: 12,
                  padding: "16px 18px",
                  background: "rgba(18, 28, 30, 0.92)",
                  border: "2px solid var(--mc-plaque-border)",
                  boxShadow:
                    "inset 0 0 0 2px rgba(154, 181, 179, 0.25), var(--mc-shadow-md)",
                  clipPath: PANEL_NOTCHED_CLIP,
                  color: "var(--mc-text-primary)",
                  ...panelStyle,
                }
              : {
                  position: "relative",
                  zIndex: 1,
                  padding: "18px 20px",
                  background: "var(--mc-card-bg)",
                  border: "3px solid var(--mc-card-border-inner)",
                  outline: "3px solid var(--mc-card-border-outer)",
                  boxShadow:
                    "inset 0 0 0 2px var(--mc-card-border-mid), 0 6px 14px rgba(0, 0, 0, 0.45)",
                  color: "var(--mc-text-primary)",
                  ...panelStyle,
                }
          }
        >
          {activeItem.content}
        </div>
      )}
    </div>
  );
};
