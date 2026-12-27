import React, { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { PixelIcon, useMcUi } from "../core";
import type { BuiltInIconName, McBaseProps } from "../core";

export interface PixelBreadcrumbItem {
  id?: string;
  label: string;
  icon?: BuiltInIconName;
  onClick?: () => void;
  href?: string;
}

export interface PixelBreadcrumbsProps extends McBaseProps {
  items: PixelBreadcrumbItem[];
  separatorIcon?: BuiltInIconName;
  maxItems?: number;
  ariaLabel?: string;
}

const linkBaseStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  padding: "3px 7px",
  fontSize: 13,
  fontWeight: 600,
  fontFamily: "var(--mc-font-pixel)",
  color: "var(--mc-text-secondary)",
  textDecoration: "none",
  textShadow: "var(--mc-text-shadow-sm)",
  background: "transparent",
  border: "1px solid transparent",
  cursor: "pointer",
  transition: "color var(--mc-dur-fast) ease, background var(--mc-dur-fast) ease, border-color var(--mc-dur-fast) ease",
};

export const PixelBreadcrumbs: React.FC<PixelBreadcrumbsProps> = ({
  items,
  separatorIcon = "chevron-right",
  maxItems,
  className,
  style,
  ariaLabel = "面包屑导航",
}) => {
  const { playSound } = useMcUi();
  const [expanded, setExpanded] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const visibleItems = useMemo(() => {
    if (!maxItems || maxItems < 3 || expanded || items.length <= maxItems) {
      return items.map((item, originalIndex) => ({
        kind: "item" as const,
        item,
        originalIndex,
      }));
    }
    const tailCount = maxItems - 2;
    return [
      { kind: "item" as const, item: items[0], originalIndex: 0 },
      { kind: "ellipsis" as const, hiddenCount: items.length - 1 - tailCount },
      ...items.slice(items.length - tailCount).map((item, offset) => ({
        kind: "item" as const,
        item,
        originalIndex: items.length - tailCount + offset,
      })),
    ];
  }, [items, maxItems, expanded]);

  if (items.length === 0) return null;

  return (
    <nav
      aria-label={ariaLabel}
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        fontFamily: "var(--mc-font-pixel)",
        ...style,
      }}
    >
      <ol
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 4,
        }}
      >
        {visibleItems.map((entry, idx) => {
          const isLast = idx === visibleItems.length - 1;

          if (entry.kind === "ellipsis") {
            return (
              <li
                key="mc-breadcrumb-ellipsis"
                style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
              >
                <button
                  type="button"
                  aria-label={`展开其余 ${entry.hiddenCount} 层路径`}
                  title={`展开其余 ${entry.hiddenCount} 层路径`}
                  className="mc-focusable"
                  onClick={() => {
                    playSound("tick");
                    setExpanded(true);
                  }}
                  onMouseEnter={() => playSound("hover")}
                  style={{
                    ...linkBaseStyle,
                    color: "var(--mc-text-muted)",
                    padding: "2px 6px",
                    border: "1px dashed rgba(154, 181, 179, 0.35)",
                  }}
                >
                  •••
                </button>
                <span aria-hidden="true" style={{ display: "inline-flex", opacity: 0.7 }}>
                  <PixelIcon name={separatorIcon} size={12} color="var(--mc-text-muted)" />
                </span>
              </li>
            );
          }

          const { item, originalIndex } = entry;
          const isCurrent = originalIndex === items.length - 1;
          const isHovered = hoveredIdx === originalIndex;
          const key = item.id ?? `${item.label}-${originalIndex}`;
          const interactive = !isCurrent && (Boolean(item.href) || Boolean(item.onClick));

          return (
            <li
              key={key}
              style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
            >
              {isCurrent ? (
                <span
                  aria-current="page"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "3px 8px",
                    fontSize: 13,
                    fontWeight: 700,
                    color: "var(--mc-accent)",
                    textShadow:
                      "0 0 8px var(--mc-accent-glow), var(--mc-text-shadow-sm)",
                    background: "rgba(255, 213, 79, 0.08)",
                    border: "1px solid var(--mc-accent-border)",
                  }}
                >
                  {item.icon && (
                    <PixelIcon name={item.icon} size={15} color="var(--mc-accent)" />
                  )}
                  {item.label}
                </span>
              ) : item.href ? (
                <a
                  href={item.href}
                  className="mc-focusable"
                  onClick={() => {
                    playSound("tick");
                    item.onClick?.();
                  }}
                  onMouseEnter={() => {
                    setHoveredIdx(originalIndex);
                    playSound("hover");
                  }}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{
                    ...linkBaseStyle,
                    color: isHovered ? "var(--mc-accent-secondary)" : "var(--mc-text-secondary)",
                    background: isHovered ? "rgba(70, 98, 98, 0.35)" : "transparent",
                    borderColor: isHovered ? "rgba(154, 181, 179, 0.35)" : "transparent",
                  }}
                >
                  {item.icon && (
                    <PixelIcon
                      name={item.icon}
                      size={15}
                      color={isHovered ? "var(--mc-accent-secondary)" : "var(--mc-text-secondary)"}
                    />
                  )}
                  {item.label}
                </a>
              ) : interactive ? (
                <button
                  type="button"
                  className="mc-focusable"
                  onClick={() => {
                    playSound("tick");
                    item.onClick?.();
                  }}
                  onMouseEnter={() => {
                    setHoveredIdx(originalIndex);
                    playSound("hover");
                  }}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{
                    ...linkBaseStyle,
                    color: isHovered ? "var(--mc-accent-secondary)" : "var(--mc-text-secondary)",
                    background: isHovered ? "rgba(70, 98, 98, 0.35)" : "transparent",
                    borderColor: isHovered ? "rgba(154, 181, 179, 0.35)" : "transparent",
                  }}
                >
                  {item.icon && (
                    <PixelIcon
                      name={item.icon}
                      size={15}
                      color={isHovered ? "var(--mc-accent-secondary)" : "var(--mc-text-secondary)"}
                    />
                  )}
                  {item.label}
                </button>
              ) : (
                <span
                  style={{
                    ...linkBaseStyle,
                    color: "var(--mc-text-muted)",
                    cursor: "default",
                  }}
                >
                  {item.icon && (
                    <PixelIcon name={item.icon} size={15} color="var(--mc-text-muted)" />
                  )}
                  {item.label}
                </span>
              )}

              {!isLast && (
                <span
                  aria-hidden="true"
                  style={{ display: "inline-flex", alignItems: "center", opacity: 0.72 }}
                >
                  <PixelIcon name={separatorIcon} size={12} color="var(--mc-text-muted)" />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
