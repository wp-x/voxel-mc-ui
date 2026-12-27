import React, { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { PixelIcon, useMcUi } from "../core";
import type { McBaseProps } from "../core";

export interface PixelPaginationProps extends McBaseProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  siblingCount?: number;
  showFirstLast?: boolean;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  ariaLabel?: string;
}

type PaginationToken = number | "ellipsis-left" | "ellipsis-right";

const SIZE_SPECS = {
  sm: { size: 30, fontSize: 12, iconSize: 12, gap: 4 },
  md: { size: 36, fontSize: 13, iconSize: 14, gap: 6 },
  lg: { size: 42, fontSize: 15, iconSize: 16, gap: 8 },
} as const;

function buildRange(
  current: number,
  total: number,
  siblings: number
): PaginationToken[] {
  const safeTotal = Math.max(1, total);
  const safeCurrent = Math.max(1, Math.min(safeTotal, current));
  const totalSlots = siblings * 2 + 5;

  if (safeTotal <= totalSlots) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }

  const leftSibling = Math.max(safeCurrent - siblings, 1);
  const rightSibling = Math.min(safeCurrent + siblings, safeTotal);
  const showLeftDots = leftSibling > 2;
  const showRightDots = rightSibling < safeTotal - 1;

  if (!showLeftDots && showRightDots) {
    const leftCount = 3 + 2 * siblings;
    return [
      ...Array.from({ length: leftCount }, (_, i) => i + 1),
      "ellipsis-right",
      safeTotal,
    ];
  }

  if (showLeftDots && !showRightDots) {
    const rightCount = 3 + 2 * siblings;
    const start = safeTotal - rightCount + 1;
    return [
      1,
      "ellipsis-left",
      ...Array.from({ length: rightCount }, (_, i) => start + i),
    ];
  }

  return [
    1,
    "ellipsis-left",
    ...Array.from(
      { length: rightSibling - leftSibling + 1 },
      (_, i) => leftSibling + i
    ),
    "ellipsis-right",
    safeTotal,
  ];
}

export const PixelPagination: React.FC<PixelPaginationProps> = ({
  page,
  totalPages,
  onPageChange,
  siblingCount = 1,
  showFirstLast = false,
  size = "md",
  disabled = false,
  className,
  style,
  ariaLabel = "分页导航",
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [pressedKey, setPressedKey] = useState<string | null>(null);

  const safeTotal = Math.max(1, Math.floor(totalPages));
  const safePage = Math.max(1, Math.min(safeTotal, Math.floor(page)));

  const tokens = useMemo(
    () => buildRange(safePage, safeTotal, Math.max(0, siblingCount)),
    [safePage, safeTotal, siblingCount]
  );

  const spec = SIZE_SPECS[size];

  const getButtonStyle = (
    key: string,
    isActive: boolean,
    isBtnDisabled: boolean
  ): CSSProperties => {
    const isHovered = !isBtnDisabled && hoveredKey === key;
    const isPressed = !isBtnDisabled && pressedKey === key;

    if (isActive) {
      return {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: spec.size,
        height: spec.size,
        padding: "0 8px",
        fontSize: spec.fontSize,
        fontWeight: 700,
        fontFamily: "var(--mc-font-numeral)",
        fontVariantNumeric: "tabular-nums",
        color: "var(--mc-accent)",
        textShadow: "0 0 8px var(--mc-accent-glow), 1px 1px 0 #0a0f0e",
        background: "linear-gradient(180deg, #3c341e 0%, #2b2515 55%, #201b10 100%)",
        border: "2px solid var(--mc-stone-border)",
        boxShadow:
          "inset 2px 2px 0 var(--mc-accent), inset -2px -2px 0 rgba(120, 92, 22, 0.85), 0 0 10px var(--mc-accent-glow)",
        cursor: isBtnDisabled ? "not-allowed" : "default",
        opacity: disabled ? 0.55 : 1,
      };
    }

    if (isBtnDisabled) {
      return {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: spec.size,
        height: spec.size,
        padding: "0 8px",
        fontSize: spec.fontSize,
        fontWeight: 600,
        fontFamily: "var(--mc-font-numeral)",
        fontVariantNumeric: "tabular-nums",
        color: "#4a4e50",
        background: "linear-gradient(180deg, #565a5c 0%, #484b4d 100%)",
        border: "2px solid var(--mc-stone-border)",
        boxShadow: "inset 2px 2px 0 #686c6e, inset -2px -2px 0 #313436",
        cursor: "not-allowed",
        opacity: 0.52,
      };
    }

    return {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      minWidth: spec.size,
      height: spec.size,
      padding: "0 8px",
      fontSize: spec.fontSize,
      fontWeight: 700,
      fontFamily: "var(--mc-font-numeral)",
      fontVariantNumeric: "tabular-nums",
      color: isHovered ? "#111615" : "#F4F9F7",
      textShadow: isHovered ? "none" : "1px 1px 0 #1A1D1F",
      background: isHovered
        ? "linear-gradient(180deg, var(--mc-stone-hover-top) 0%, var(--mc-stone-hover-bot) 100%)"
        : "linear-gradient(180deg, var(--mc-stone-top) 0%, var(--mc-stone-mid) 56%, var(--mc-stone-bot) 100%)",
      border: "2px solid var(--mc-stone-border)",
      boxShadow: isPressed
        ? "inset 2px 2px 0 var(--mc-stone-bevel-lo), inset -2px -2px 0 var(--mc-stone-bevel-hi)"
        : isHovered
          ? "inset 2px 2px 0 #FFFFFF, inset -2px -2px 0 #6B7070"
          : "inset 2px 2px 0 var(--mc-stone-bevel-hi), inset -2px -2px 0 var(--mc-stone-bevel-lo)",
      transform: isPressed ? "translateY(1px)" : "translateY(0)",
      cursor: "pointer",
      transition: reducedMotion
        ? "none"
        : "background var(--mc-dur-instant) ease, color var(--mc-dur-instant) ease, transform var(--mc-dur-instant) ease",
    };
  };

  const triggerChange = (target: number) => {
    if (disabled || target < 1 || target > safeTotal || target === safePage) return;
    playSound("click");
    onPageChange(target);
  };

  const isPrevDisabled = disabled || safePage <= 1;
  const isNextDisabled = disabled || safePage >= safeTotal;

  return (
    <nav
      aria-label={ariaLabel}
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: spec.gap,
        fontFamily: "var(--mc-font-pixel)",
        userSelect: "none",
        ...style,
      }}
    >
      {showFirstLast && (
        <button
          type="button"
          aria-label="第一页"
          disabled={isPrevDisabled}
          className="mc-focusable"
          style={getButtonStyle("first", false, isPrevDisabled)}
          onClick={() => triggerChange(1)}
          onMouseEnter={() => {
            if (!isPrevDisabled) {
              setHoveredKey("first");
              playSound("tick");
            }
          }}
          onMouseLeave={() => {
            setHoveredKey(null);
            setPressedKey(null);
          }}
          onMouseDown={() => !isPrevDisabled && setPressedKey("first")}
          onMouseUp={() => setPressedKey(null)}
        >
          «
        </button>
      )}

      {/* Previous page button */}
      <button
        type="button"
        aria-label="上一页"
        disabled={isPrevDisabled}
        className="mc-focusable"
        style={getButtonStyle("prev", false, isPrevDisabled)}
        onClick={() => triggerChange(safePage - 1)}
        onMouseEnter={() => {
          if (!isPrevDisabled) {
            setHoveredKey("prev");
            playSound("tick");
          }
        }}
        onMouseLeave={() => {
          setHoveredKey(null);
          setPressedKey(null);
        }}
        onMouseDown={() => !isPrevDisabled && setPressedKey("prev")}
        onMouseUp={() => setPressedKey(null)}
      >
        <PixelIcon
          name="chevron-left"
          size={spec.iconSize}
          color={
            isPrevDisabled
              ? "#343739"
              : hoveredKey === "prev"
                ? "#111615"
                : "#F4F9F7"
          }
        />
      </button>

      {/* Number & Ellipsis tokens */}
      {tokens.map((token) => {
        if (typeof token !== "number") {
          return (
            <span
              key={token}
              aria-hidden="true"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 3,
                minWidth: spec.size - 6,
                height: spec.size,
                padding: "0 4px",
              }}
            >
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  style={{
                    width: 4,
                    height: 4,
                    background: "var(--mc-text-muted)",
                    boxShadow: "1px 1px 0 #0c100d",
                  }}
                />
              ))}
            </span>
          );
        }

        const key = `page-${token}`;
        const isActive = token === safePage;
        return (
          <button
            key={key}
            type="button"
            aria-label={`第 ${token} 页`}
            aria-current={isActive ? "page" : undefined}
            disabled={disabled}
            className="mc-focusable"
            style={getButtonStyle(key, isActive, disabled)}
            onClick={() => triggerChange(token)}
            onMouseEnter={() => {
              if (!disabled && !isActive) {
                setHoveredKey(key);
                playSound("tick");
              }
            }}
            onMouseLeave={() => {
              setHoveredKey(null);
              setPressedKey(null);
            }}
            onMouseDown={() => !disabled && !isActive && setPressedKey(key)}
            onMouseUp={() => setPressedKey(null)}
          >
            {token}
          </button>
        );
      })}

      {/* Next page button */}
      <button
        type="button"
        aria-label="下一页"
        disabled={isNextDisabled}
        className="mc-focusable"
        style={getButtonStyle("next", false, isNextDisabled)}
        onClick={() => triggerChange(safePage + 1)}
        onMouseEnter={() => {
          if (!isNextDisabled) {
            setHoveredKey("next");
            playSound("tick");
          }
        }}
        onMouseLeave={() => {
          setHoveredKey(null);
          setPressedKey(null);
        }}
        onMouseDown={() => !isNextDisabled && setPressedKey("next")}
        onMouseUp={() => setPressedKey(null)}
      >
        <PixelIcon
          name="chevron-right"
          size={spec.iconSize}
          color={
            isNextDisabled
              ? "#343739"
              : hoveredKey === "next"
                ? "#111615"
                : "#F4F9F7"
          }
        />
      </button>

      {showFirstLast && (
        <button
          type="button"
          aria-label="最后一页"
          disabled={isNextDisabled}
          className="mc-focusable"
          style={getButtonStyle("last", false, isNextDisabled)}
          onClick={() => triggerChange(safeTotal)}
          onMouseEnter={() => {
            if (!isNextDisabled) {
              setHoveredKey("last");
              playSound("tick");
            }
          }}
          onMouseLeave={() => {
            setHoveredKey(null);
            setPressedKey(null);
          }}
          onMouseDown={() => !isNextDisabled && setPressedKey("last")}
          onMouseUp={() => setPressedKey(null)}
        >
          »
        </button>
      )}
    </nav>
  );
};
