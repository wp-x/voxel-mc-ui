import React, { useId, useRef, useState } from "react";
import { PixelIcon, useMcUi } from "../core";
import type { BuiltInIconName } from "../core";
import { buildOctagonPoints, useElementSize } from "./hooks";

export interface AccordionItem {
  id: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: BuiltInIconName | React.ReactNode;
  badge?: React.ReactNode;
  content: React.ReactNode;
  disabled?: boolean;
  accentColor?: string;
}

export interface PixelAccordionProps {
  items: AccordionItem[];
  allowMultiple?: boolean;
  defaultOpenIds?: string[];
  openIds?: string[];
  onOpenChange?: (openIds: string[]) => void;
  gap?: number;
  className?: string;
  style?: React.CSSProperties;
}

interface AccordionRowProps {
  item: AccordionItem;
  isOpen: boolean;
  groupUid: string;
  buttonRef: (el: HTMLButtonElement | null) => void;
  onToggle: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>) => void;
}

const AccordionRow: React.FC<AccordionRowProps> = ({
  item,
  isOpen,
  groupUid,
  buttonRef,
  onToggle,
  onKeyDown,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const [hovered, setHovered] = useState(false);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const { width: hw, height: hh } = useElementSize(headerRef);

  const headerId = `${groupUid}-hdr-${item.id}`;
  const panelId = `${groupUid}-pnl-${item.id}`;
  const accent = item.accentColor ?? "var(--mc-accent, #FFD859)";
  const chamfer = 6;
  const clipPoly = `polygon(${chamfer}px 0, calc(100% - ${chamfer}px) 0, 100% ${chamfer}px, 100% calc(100% - ${chamfer}px), calc(100% - ${chamfer}px) 100%, ${chamfer}px 100%, 0 calc(100% - ${chamfer}px), 0 ${chamfer}px)`;

  const outerPts = hw > 0 && hh > 0 ? buildOctagonPoints(hw, hh, chamfer, 0.75) : "";
  const facePts = hw > 0 && hh > 0 ? buildOctagonPoints(hw, hh, chamfer, 2.25) : "";

  const handleClick = () => {
    if (item.disabled) return;
    playSound("click");
    onToggle();
  };

  const handleMouseEnter = () => {
    if (item.disabled) return;
    setHovered(true);
    playSound("tick");
  };

  const handleMouseLeave = () => {
    setHovered(false);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        opacity: item.disabled ? 0.56 : 1,
      }}
    >
      {/* Octagonal Beveled Header */}
      <div
        ref={headerRef}
        style={{
          position: "relative",
          clipPath: hw === 0 ? clipPoly : undefined,
          background: hw === 0 ? "var(--mc-plaque-mid, #395050)" : "transparent",
          filter: isOpen
            ? "drop-shadow(0 4px 0 #0A1011)"
            : hovered && !item.disabled
              ? "drop-shadow(0 3px 0 #0A1011) brightness(1.1)"
              : "drop-shadow(0 2px 0 #0A1011)",
          transition: reducedMotion ? "none" : "filter 140ms ease",
        }}
      >
        {hw > 0 && hh > 0 && (
          <svg
            width={hw}
            height={hh}
            viewBox={`0 0 ${hw} ${hh}`}
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              display: "block",
            }}
          >
            <polygon
              points={outerPts}
              fill="var(--mc-plaque-border, #111919)"
              stroke="var(--mc-plaque-border, #111919)"
              strokeWidth={1.5}
            />
            <polygon
              points={facePts}
              fill={
                isOpen
                  ? "var(--mc-plaque-top, #466262)"
                  : "var(--mc-plaque-mid, #395050)"
              }
            />
            {/* Top bevel */}
            <polyline
              points={`3,${hh - chamfer - 1} 3,${chamfer + 1} ${chamfer + 1},3 ${hw - chamfer - 1},3 ${hw - 3},${chamfer + 1}`}
              fill="none"
              stroke={
                isOpen || hovered
                  ? "#C2DCDA"
                  : "var(--mc-plaque-bevel-light, #9AB5B3)"
              }
              strokeWidth={1.6}
            />
            {/* Bottom bevel */}
            <polyline
              points={`${hw - 3},${chamfer + 1} ${hw - 3},${hh - chamfer - 1} ${hw - chamfer - 1},${hh - 3} ${chamfer + 1},${hh - 3} 3,${hh - chamfer - 1}`}
              fill="none"
              stroke="var(--mc-plaque-bevel-dark, #203030)"
              strokeWidth={1.6}
            />
            {/* Active accent left bar */}
            {isOpen && (
              <rect x={8} y={9} width={3} height={Math.max(4, hh - 18)} fill={accent} />
            )}
            {/* Corner pixel rivets */}
            {hw > 60 && hh > 28 && (
              <>
                <rect x={hw - 12} y={8} width={2.5} height={2.5} fill="var(--mc-plaque-rivet-hi, #B4CECC)" />
                <rect x={hw - 12} y={hh - 10.5} width={2.5} height={2.5} fill="var(--mc-plaque-rivet-lo, #7B9694)" />
              </>
            )}
          </svg>
        )}

        <button
          ref={buttonRef}
          id={headerId}
          type="button"
          disabled={item.disabled}
          aria-expanded={isOpen}
          aria-controls={panelId}
          className="mc-focusable"
          onClick={handleClick}
          onKeyDown={onKeyDown}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          style={{
            position: "relative",
            zIndex: 1,
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: isOpen ? "12px 18px 12px 20px" : "12px 18px",
            background: "transparent",
            border: "none",
            color: "var(--mc-text-primary, #f4f9f7)",
            fontFamily: "var(--mc-font-pixel)",
            fontSize: 14,
            fontWeight: 700,
            textAlign: "left",
            textShadow: "var(--mc-text-shadow-sm, 1px 1px 0 #0d120f)",
            cursor: item.disabled ? "not-allowed" : "pointer",
          }}
        >
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              minWidth: 0,
              flex: 1,
            }}
          >
            {item.icon !== undefined && (
              <span style={{ flexShrink: 0, display: "inline-flex" }}>
                {typeof item.icon === "string" ? (
                  <PixelIcon name={item.icon as BuiltInIconName} size={20} color={accent} />
                ) : (
                  item.icon
                )}
              </span>
            )}
            <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
              <span style={{ lineHeight: 1.3 }}>{item.title}</span>
              {item.subtitle !== undefined && (
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: "var(--mc-text-secondary, #c9d8d3)",
                    textShadow: "none",
                  }}
                >
                  {item.subtitle}
                </span>
              )}
            </span>
          </span>

          <span style={{ display: "inline-flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            {item.badge !== undefined && item.badge}
            <span
              aria-hidden="true"
              style={{
                display: "inline-flex",
                transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                transition: reducedMotion
                  ? "none"
                  : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <PixelIcon
                name="chevron-down"
                size={16}
                color={isOpen ? "#FFD54F" : "var(--mc-text-secondary, #c9d8d3)"}
              />
            </span>
          </span>
        </button>
      </div>

      {/* Smooth Height Reveal Body (CSS grid 0fr -> 1fr) */}
      <div
        id={panelId}
        role="region"
        aria-labelledby={headerId}
        aria-hidden={!isOpen}
        style={{
          display: "grid",
          gridTemplateRows: isOpen ? "1fr" : "0fr",
          opacity: isOpen ? 1 : 0,
          transition: reducedMotion
            ? "none"
            : "grid-template-rows 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease",
        }}
      >
        <div style={{ overflow: "hidden" }}>
          <div
            style={{
              margin: "0 6px",
              padding: "14px 18px",
              background: "var(--mc-card-bg, rgba(24, 32, 28, 0.94))",
              borderLeft: "3px solid var(--mc-card-border-outer, #0C100D)",
              borderRight: "3px solid var(--mc-card-border-outer, #0C100D)",
              borderBottom: "3px solid var(--mc-card-border-outer, #0C100D)",
              boxShadow:
                "inset 0 2px 6px rgba(0, 0, 0, 0.45), inset 2px 0 0 rgba(220, 229, 216, 0.14), inset -2px 0 0 rgba(220, 229, 216, 0.14), inset 0 -2px 0 rgba(220, 229, 216, 0.18)",
              color: "var(--mc-text-secondary, #c9d8d3)",
              fontFamily: "var(--mc-font-pixel)",
              fontSize: 13,
              lineHeight: 1.6,
            }}
          >
            {item.content}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Octagonal beveled accordion group with smooth cubic height reveal,
 * rotating pixel chevron, keyboard navigation (Up/Down/Home/End), and full ARIA.
 */
export const PixelAccordion: React.FC<PixelAccordionProps> = ({
  items,
  allowMultiple = false,
  defaultOpenIds = [],
  openIds: controlledOpenIds,
  onOpenChange,
  gap = 8,
  className,
  style,
}) => {
  const uid = useId().replace(/:/g, "");
  const [internalOpenIds, setInternalOpenIds] = useState<string[]>(defaultOpenIds);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeOpenIds = controlledOpenIds ?? internalOpenIds;

  const toggleItem = (id: string) => {
    const isOpen = activeOpenIds.includes(id);
    let next: string[];
    if (allowMultiple) {
      next = isOpen ? activeOpenIds.filter((x) => x !== id) : [...activeOpenIds, id];
    } else {
      next = isOpen ? [] : [id];
    }
    if (controlledOpenIds === undefined) {
      setInternalOpenIds(next);
    }
    onOpenChange?.(next);
  };

  const handleHeaderKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    const enabledIndices = items
      .map((item, i) => (item.disabled ? -1 : i))
      .filter((i) => i >= 0);
    if (enabledIndices.length === 0) return;

    const pos = enabledIndices.indexOf(idx);
    let targetIdx: number | undefined;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      targetIdx = enabledIndices[(pos + 1) % enabledIndices.length];
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      targetIdx = enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (e.key === "Home") {
      e.preventDefault();
      targetIdx = enabledIndices[0];
    } else if (e.key === "End") {
      e.preventDefault();
      targetIdx = enabledIndices[enabledIndices.length - 1];
    }

    if (targetIdx !== undefined) {
      buttonRefs.current[targetIdx]?.focus();
    }
  };

  return (
    <div
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        gap,
        width: "100%",
        ...style,
      }}
    >
      {items.map((item, idx) => (
        <AccordionRow
          key={item.id}
          item={item}
          isOpen={activeOpenIds.includes(item.id)}
          groupUid={uid}
          buttonRef={(el) => {
            buttonRefs.current[idx] = el;
          }}
          onToggle={() => toggleItem(item.id)}
          onKeyDown={(e) => handleHeaderKeyDown(e, idx)}
        />
      ))}
    </div>
  );
};
