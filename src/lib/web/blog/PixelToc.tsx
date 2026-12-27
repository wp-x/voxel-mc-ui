import React, { useEffect, useMemo, useState } from "react";
import {
  useIsomorphicLayoutEffect,
  useMcUi,
  type McBaseProps,
} from "../../core";

export interface TocItem {
  /** Heading DOM `id` target for anchor jump and scroll-spy. */
  id: string;
  /** Visible heading label. */
  text: string;
  /** Heading hierarchy level (2..4). */
  level?: 2 | 3 | 4;
}

export interface PixelTocProps extends McBaseProps {
  /** Explicit list of TOC entries. When omitted, use `containerSelector` to auto-scan headings. */
  items?: TocItem[];
  /** CSS selector for the article container to auto-scan `h2, h3` headings on client. */
  containerSelector?: string;
  /** Heading title shown at top of the TOC card. */
  title?: string;
  /** Sticky top offset (e.g. `24`, `"88px"`). */
  stickyTop?: number | string;
  /** Optional max height for scrolling long TOC lists. */
  maxHeight?: number | string;
  /** Optional controlled active heading id. */
  activeId?: string;
  /** Optional callback fired when a user clicks an item. */
  onItemClick?: (item: TocItem) => void;
}

function slugifyHeading(raw: string, fallbackIndex: number): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || `section-${fallbackIndex}`;
}

/**
 * Sticky article table-of-contents with automatic `h2, h3` scanning,
 * `IntersectionObserver` scroll-spy, and crisp diamond active marker.
 */
export const PixelToc: React.FC<PixelTocProps> = ({
  items,
  containerSelector,
  title = "目录",
  stickyTop = 24,
  maxHeight,
  activeId: controlledActiveId,
  onItemClick,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const [scannedItems, setScannedItems] = useState<TocItem[]>([]);
  const [internalActiveId, setInternalActiveId] = useState<string>("");

  const resolvedItems = useMemo(
    () => (items && items.length > 0 ? items : scannedItems),
    [items, scannedItems]
  );

  // Auto-scan headings when `items` is omitted and `containerSelector` is supplied
  useIsomorphicLayoutEffect(() => {
    if (items && items.length > 0) return;
    if (!containerSelector || typeof document === "undefined") return;

    const root = document.querySelector(containerSelector);
    if (!root) {
      setScannedItems([]);
      return;
    }

    const headings = Array.from(root.querySelectorAll("h2, h3"));
    const usedIds = new Set<string>();
    const collected: TocItem[] = [];

    headings.forEach((heading, idx) => {
      const text = (heading.textContent ?? "").trim();
      if (!text) return;

      let id = heading.id;
      if (!id) {
        let base = slugifyHeading(text, idx + 1);
        let candidate = base;
        let suffix = 2;
        while (usedIds.has(candidate) || document.getElementById(candidate)) {
          candidate = `${base}-${suffix}`;
          suffix += 1;
        }
        id = candidate;
        heading.id = id;
      }
      usedIds.add(id);

      const level = heading.tagName.toLowerCase() === "h3" ? 3 : 2;
      collected.push({ id, text, level });
    });

    setScannedItems(collected);
  }, [items, containerSelector]);

  // Scroll-spy via IntersectionObserver
  useEffect(() => {
    if (controlledActiveId !== undefined) return;
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (resolvedItems.length === 0) return;

    const elements = resolvedItems
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    if (!internalActiveId) {
      setInternalActiveId(elements[0].id);
    }

    if (typeof IntersectionObserver === "undefined") return;

    const visibleMap = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleMap.set(entry.target.id, entry.boundingClientRect.top);
          } else {
            visibleMap.delete(entry.target.id);
          }
        });

        if (visibleMap.size > 0) {
          const sorted = Array.from(visibleMap.entries()).sort(
            (a, b) => Math.abs(a[1]) - Math.abs(b[1])
          );
          setInternalActiveId(sorted[0][0]);
        } else {
          // Pick closest heading scrolled above the trigger zone
          const above = elements
            .filter((el) => el.getBoundingClientRect().top <= 120)
            .sort(
              (a, b) =>
                b.getBoundingClientRect().top - a.getBoundingClientRect().top
            );
          if (above[0]) {
            setInternalActiveId(above[0].id);
          }
        }
      },
      {
        rootMargin: "-72px 0px -60% 0px",
        threshold: [0, 1],
      }
    );

    elements.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, [resolvedItems, controlledActiveId, internalActiveId]);

  const activeId = controlledActiveId ?? internalActiveId;
  const resolvedTop = typeof stickyTop === "number" ? `${stickyTop}px` : stickyTop;
  const resolvedMaxHeight =
    maxHeight === undefined
      ? undefined
      : typeof maxHeight === "number"
        ? `${maxHeight}px`
        : maxHeight;

  const handleClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: TocItem
  ) => {
    playSound("click");
    onItemClick?.(item);
    if (typeof document !== "undefined") {
      const target = document.getElementById(item.id);
      if (target) {
        e.preventDefault();
        if (controlledActiveId === undefined) {
          setInternalActiveId(item.id);
        }
        target.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "start",
        });
        if (typeof window !== "undefined" && window.history?.replaceState) {
          window.history.replaceState(null, "", `#${item.id}`);
        }
      }
    }
  };

  if (resolvedItems.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label={title}
      className={className}
      style={{
        position: "sticky",
        top: resolvedTop,
        maxHeight: resolvedMaxHeight,
        overflowY: resolvedMaxHeight ? "auto" : undefined,
        padding: "14px 16px",
        background: "var(--mc-card-bg)",
        color: "var(--mc-text-primary)",
        border: "2px solid var(--mc-card-border-outer)",
        boxShadow:
          "inset 0 0 0 1px var(--mc-divider), var(--mc-shadow-sm)",
        fontFamily: "var(--mc-font-pixel)",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 7,
          paddingBottom: 10,
          marginBottom: 8,
          borderBottom: "2px solid var(--mc-divider)",
          fontSize: 13,
          fontWeight: 800,
          letterSpacing: "0.04em",
          color: "var(--mc-text-primary)",
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 7,
            height: 7,
            background: "var(--mc-accent)",
            border: "1px solid var(--mc-ink-soft)",
            transform: "rotate(45deg)",
            flexShrink: 0,
          }}
        />
        <span>{title}</span>
      </div>

      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "flex",
          flexDirection: "column",
          gap: 2,
          borderLeft: "2px solid var(--mc-divider)",
        }}
      >
        {resolvedItems.map((item) => {
          const isActive = activeId === item.id;
          const level = item.level ?? 2;
          const indent = level >= 4 ? 26 : level === 3 ? 18 : 10;

          return (
            <li key={item.id} style={{ position: "relative" }}>
              <a
                href={`#${item.id}`}
                className="mc-focusable"
                onClick={(e) => handleClick(e, item)}
                onMouseEnter={() => playSound("hover")}
                aria-current={isActive ? "location" : undefined}
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: `6px 8px 6px ${indent}px`,
                  marginLeft: -2,
                  fontSize: level >= 3 ? 12.5 : 13.5,
                  lineHeight: 1.4,
                  fontWeight: isActive ? 800 : 500,
                  color: isActive
                    ? "var(--mc-accent)"
                    : level >= 3
                      ? "var(--mc-text-muted)"
                      : "var(--mc-text-secondary)",
                  textDecoration: "none",
                  borderLeft: isActive
                    ? "2px solid var(--mc-accent)"
                    : "2px solid transparent",
                  background: isActive
                    ? "color-mix(in srgb, var(--mc-accent) 10%, transparent)"
                    : "transparent",
                  transition: reducedMotion
                    ? "none"
                    : "color 140ms ease, background 140ms ease, border-color 140ms ease",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: -4.5,
                    top: "50%",
                    width: 7,
                    height: 7,
                    background: "var(--mc-accent)",
                    border: "1px solid var(--mc-ink-soft)",
                    transform: isActive
                      ? "translateY(-50%) rotate(45deg) scale(1)"
                      : "translateY(-50%) rotate(45deg) scale(0)",
                    opacity: isActive ? 1 : 0,
                    transition: reducedMotion
                      ? "none"
                      : "transform 160ms ease, opacity 160ms ease",
                  }}
                />
                <span
                  style={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                  }}
                >
                  {item.text}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
