import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PixelIcon, useIsomorphicLayoutEffect, useMcPortalHost, useMcUi } from "../core";
import type { CustomIconName, McBaseProps } from "../core";

export interface ContextMenuItem {
  id: string;
  label: React.ReactNode;
  icon?: CustomIconName;
  hotkey?: string;
  danger?: boolean;
  disabled?: boolean;
  divider?: boolean;
  onSelect?: () => void;
}

export interface PixelContextMenuProps extends McBaseProps {
  open: boolean;
  x: number;
  y: number;
  onClose: () => void;
  items: ContextMenuItem[];
  title?: React.ReactNode;
  minWidth?: number;
}

const VIEWPORT_PADDING = 8;

export const PixelContextMenu: React.FC<PixelContextMenuProps> = ({
  open,
  x,
  y,
  onClose,
  items,
  title,
  minWidth = 200,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const portalHost = useMcPortalHost();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ left: number; top: number; ready: boolean }>({
    left: x,
    top: y,
    ready: false,
  });
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  const selectableIndices = useMemo(() => {
    const indices: number[] = [];
    items.forEach((item, idx) => {
      if (!item.divider && !item.disabled) indices.push(idx);
    });
    return indices;
  }, [items]);

  // Reset state when opening
  useEffect(() => {
    if (open) {
      setActiveIndex(-1);
      setCoords({ left: x, top: y, ready: false });
    }
  }, [open, x, y]);

  // Measure and clamp/flip inside viewport edges
  useIsomorphicLayoutEffect(() => {
    if (!open || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = x;
    let top = y;

    if (left + rect.width > vw - VIEWPORT_PADDING) {
      left = Math.max(VIEWPORT_PADDING, x - rect.width);
    }
    if (top + rect.height > vh - VIEWPORT_PADDING) {
      top = Math.max(VIEWPORT_PADDING, y - rect.height);
    }

    left = Math.min(Math.max(VIEWPORT_PADDING, left), Math.max(VIEWPORT_PADDING, vw - rect.width - VIEWPORT_PADDING));
    top = Math.min(Math.max(VIEWPORT_PADDING, top), Math.max(VIEWPORT_PADDING, vh - rect.height - VIEWPORT_PADDING));

    setCoords({ left, top, ready: true });
    menuRef.current.focus({ preventScroll: true });
  }, [open, x, y, items.length]);

  const handleSelectItem = useCallback(
    (item: ContextMenuItem) => {
      if (item.divider) return;
      if (item.disabled) {
        playSound("error_buzz");
        return;
      }
      playSound("click");
      item.onSelect?.();
      onClose();
    },
    [onClose, playSound]
  );

  // Outside pointerdown, Escape, resize
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (menuRef.current && menuRef.current.contains(e.target as Node)) return;
      onClose();
    };

    const handleResize = () => onClose();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        playSound("tick");
        onClose();
        return;
      }

      if (selectableIndices.length === 0) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        const curPos = selectableIndices.indexOf(activeIndex);
        const nextPos = curPos < 0 ? 0 : (curPos + 1) % selectableIndices.length;
        setActiveIndex(selectableIndices[nextPos]);
        playSound("tick");
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const curPos = selectableIndices.indexOf(activeIndex);
        const nextPos =
          curPos < 0
            ? selectableIndices.length - 1
            : (curPos - 1 + selectableIndices.length) % selectableIndices.length;
        setActiveIndex(selectableIndices[nextPos]);
        playSound("tick");
      } else if (e.key === "Home") {
        e.preventDefault();
        setActiveIndex(selectableIndices[0]);
        playSound("tick");
      } else if (e.key === "End") {
        e.preventDefault();
        setActiveIndex(selectableIndices[selectableIndices.length - 1]);
        playSound("tick");
      } else if (e.key === "Enter" || e.key === " ") {
        if (activeIndex >= 0 && items[activeIndex]) {
          e.preventDefault();
          handleSelectItem(items[activeIndex]);
        }
      }
    };

    window.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("resize", handleResize);
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [activeIndex, handleSelectItem, items, onClose, open, playSound, selectableIndices]);

  if (!open || !portalHost) return null;

  const menuContent = (
    <div
      ref={menuRef}
      role="menu"
      tabIndex={-1}
      onContextMenu={(e) => e.preventDefault()}
      className={className}
      style={{
        position: "fixed",
        left: coords.left,
        top: coords.top,
        zIndex: 9600,
        minWidth,
        maxWidth: 320,
        padding: 5,
        background: "var(--mc-card-bg)",
        border: "3px solid var(--mc-card-border-outer)",
        borderRadius: 0,
        clipPath:
          "polygon(6px 0, calc(100% - 6px) 0, calc(100% - 6px) 3px, calc(100% - 3px) 3px, calc(100% - 3px) 6px, 100% 6px, 100% calc(100% - 6px), calc(100% - 3px) calc(100% - 6px), calc(100% - 3px) calc(100% - 3px), calc(100% - 6px) calc(100% - 3px), calc(100% - 6px) 100%, 6px 100%, 6px calc(100% - 3px), 3px calc(100% - 3px), 3px calc(100% - 6px), 0 calc(100% - 6px), 0 6px, 3px 6px, 3px 3px, 6px 3px)",
        boxShadow:
          "inset 0 0 0 2px var(--mc-card-border-inner), inset 0 0 0 4px var(--mc-card-border-mid), 0 10px 24px rgba(0, 0, 0, 0.72), 4px 4px 0 #080b09",
        outline: "none",
        opacity: coords.ready ? 1 : 0,
        transform: coords.ready ? "scale(1)" : "scale(0.95)",
        transformOrigin: "top left",
        transition: reducedMotion ? "none" : "opacity 90ms ease, transform 90ms steps(2, end)",
        userSelect: "none",
        ...style,
      }}
    >
      {/* Inner double-line container frame */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 2,
          padding: 4,
          background: "linear-gradient(180deg, rgba(36, 46, 38, 0.94) 0%, rgba(22, 29, 24, 0.97) 100%)",
          border: "1px solid rgba(220, 229, 216, 0.25)",
        }}
      >
        {title !== undefined && (
          <div
            style={{
              padding: "4px 8px 6px",
              marginBottom: 2,
              borderBottom: "2px solid var(--mc-card-border-mid)",
              fontFamily: "var(--mc-font-pixel)",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.04em",
              color: "var(--mc-gold)",
              textShadow: "1px 1px 0 #0a0f0c",
            }}
          >
            {title}
          </div>
        )}

        {items.map((item, idx) => {
          if (item.divider) {
            return (
              <div
                key={item.id}
                role="separator"
                style={{
                  height: 2,
                  margin: "4px 6px",
                  background: "var(--mc-card-border-mid)",
                  boxShadow: "0 1px 0 rgba(12, 16, 13, 0.8)",
                }}
              />
            );
          }

          const isActive = activeIndex === idx && !item.disabled;
          const isDanger = Boolean(item.danger);

          const itemColor = item.disabled
            ? "#6e7c74"
            : isDanger
              ? isActive
                ? "#ffffff"
                : "#ff8c89"
              : isActive
                ? "#141a16"
                : "var(--mc-text-primary)";

          const itemBg = isActive
            ? isDanger
              ? "linear-gradient(180deg, #ef5350 0%, #c62828 100%)"
              : "linear-gradient(180deg, #ffd859 0%, #e5b32e 100%)"
            : isDanger && !item.disabled
              ? "rgba(239, 83, 80, 0.08)"
              : "transparent";

          return (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={item.disabled}
              onMouseEnter={() => {
                if (item.disabled) return;
                if (activeIndex !== idx) {
                  setActiveIndex(idx);
                  playSound("hover");
                }
              }}
              onMouseLeave={() => {
                if (activeIndex === idx) setActiveIndex(-1);
              }}
              onClick={() => handleSelectItem(item)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                width: "100%",
                padding: "7px 10px",
                background: itemBg,
                border: isActive
                  ? isDanger
                    ? "1px solid #ffb3b0"
                    : "1px solid #fff3b8"
                  : "1px solid transparent",
                borderRadius: 0,
                boxShadow: isActive
                  ? isDanger
                    ? "inset 0 -2px 0 #7f1515, 0 0 10px rgba(239, 83, 80, 0.45)"
                    : "inset 0 -2px 0 #b07d12"
                  : "none",
                color: itemColor,
                fontFamily: "var(--mc-font-pixel)",
                fontSize: 13,
                fontWeight: isActive ? 700 : 600,
                textAlign: "left",
                textShadow: isActive
                  ? isDanger
                    ? "1px 1px 0 #3a0b0a"
                    : "none"
                  : item.disabled
                    ? "none"
                    : "1px 1px 0 #0a0f0c",
                cursor: item.disabled ? "not-allowed" : "pointer",
                opacity: item.disabled ? 0.55 : 1,
                transition: reducedMotion ? "none" : "background 80ms ease",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                {item.icon && (
                  <PixelIcon
                    name={item.icon}
                    size={15}
                    color={
                      item.disabled
                        ? "#6e7c74"
                        : isDanger
                          ? isActive
                            ? "#ffffff"
                            : "#ef5350"
                          : isActive
                            ? "#141a16"
                            : "#dce5d8"
                    }
                  />
                )}
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {item.label}
                </span>
              </span>

              {item.hotkey && (
                <span
                  style={{
                    flexShrink: 0,
                    padding: "1px 5px",
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 10,
                    fontWeight: 700,
                    color: isActive
                      ? isDanger
                        ? "#ffe3e2"
                        : "#2a1e04"
                      : isDanger
                        ? "#ff9b98"
                        : "var(--mc-text-muted)",
                    background: isActive
                      ? "rgba(0, 0, 0, 0.22)"
                      : "rgba(10, 14, 12, 0.55)",
                    border: isActive
                      ? "1px solid rgba(0, 0, 0, 0.25)"
                      : "1px solid rgba(154, 181, 179, 0.28)",
                    textShadow: "none",
                  }}
                >
                  {item.hotkey}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return createPortal(menuContent, portalHost);
};

PixelContextMenu.displayName = "PixelContextMenu";
