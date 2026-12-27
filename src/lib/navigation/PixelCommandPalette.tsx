import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import {
  MC_SPRING_PRESETS,
  PixelIcon,
  evaluateSpring,
  useMcClock,
  useMcPortalHost,
  useMcUi,
} from "../core";
import type { BuiltInIconName, McBaseProps } from "../core";

export interface CommandPaletteItem {
  id: string;
  label: string;
  description?: string;
  group?: string;
  icon?: BuiltInIconName;
  hotkey?: string;
  keywords?: string[];
  disabled?: boolean;
  onSelect: () => void;
}

export interface PixelCommandPaletteProps extends McBaseProps {
  open: boolean;
  onClose: () => void;
  commands: CommandPaletteItem[];
  placeholder?: string;
  emptyText?: string;
  title?: string;
  enableGlobalHotkey?: boolean;
  onRequestOpen?: () => void;
}

const GILDED_CLIP =
  "polygon(11px 0, calc(100% - 11px) 0, 100% 11px, 100% calc(100% - 11px), calc(100% - 11px) 100%, 11px 100%, 0 calc(100% - 11px), 0 11px)";

function scoreText(target: string, query: string): number {
  const t = target.toLowerCase();
  const q = query.toLowerCase();
  if (!q) return 1;
  if (t === q) return 120;
  if (t.startsWith(q)) return 90;
  const subIdx = t.indexOf(q);
  if (subIdx >= 0) return 65 - Math.min(20, subIdx);

  // Ordered subsequence fuzzy match
  let qi = 0;
  let score = 0;
  let consecutive = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      qi++;
      consecutive++;
      score += 4 + consecutive * 2;
    } else {
      consecutive = 0;
    }
  }
  return qi === q.length ? score : 0;
}

function scoreCommand(cmd: CommandPaletteItem, rawQuery: string): number {
  const query = rawQuery.trim();
  if (!query) return 1;
  const labelScore = scoreText(cmd.label, query) * 2;
  const descScore = cmd.description ? scoreText(cmd.description, query) : 0;
  const groupScore = cmd.group ? scoreText(cmd.group, query) * 0.8 : 0;
  const kwScore = cmd.keywords
    ? Math.max(0, ...cmd.keywords.map((kw) => scoreText(kw, query) * 1.3))
    : 0;
  return Math.max(labelScore, descScore, groupScore, kwScore);
}

function renderMatchedLabel(label: string, query: string): React.ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return label;
  const idx = label.toLowerCase().indexOf(trimmed.toLowerCase());
  if (idx < 0) return label;
  return (
    <>
      {label.slice(0, idx)}
      <span
        style={{
          color: "var(--mc-accent)",
          textDecoration: "underline",
          textUnderlineOffset: 3,
        }}
      >
        {label.slice(idx, idx + trimmed.length)}
      </span>
      {label.slice(idx + trimmed.length)}
    </>
  );
}

export const PixelCommandPalette: React.FC<PixelCommandPaletteProps> = ({
  open,
  onClose,
  commands,
  placeholder = "输入指令、页面或关键字...",
  emptyText = "未找到匹配的指令",
  title = "指令面板",
  enableGlobalHotkey = true,
  onRequestOpen,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const portalHost = useMcPortalHost();
  const baseId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const prevOpenRef = useRef(false);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  // Global ⌘K / Ctrl+K listener
  useEffect(() => {
    if (!enableGlobalHotkey) return;
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) {
          onClose();
        } else {
          onRequestOpen?.();
        }
      } else if (open && event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, [enableGlobalHotkey, open, onClose, onRequestOpen]);

  // Open/close lifecycle: quest_pop SFX, reset query, focus & restore focus
  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = open;

    if (open && !wasOpen) {
      lastFocusedRef.current =
        typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
      setQuery("");
      setHighlightedIndex(0);
      playSound("quest_pop");
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    } else if (!open && wasOpen) {
      lastFocusedRef.current?.focus?.();
      lastFocusedRef.current = null;
    }
  }, [open, playSound]);

  // Lock body scroll while open
  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const { frame, fps } = useMcClock({
    active: open && !reducedMotion,
    staticMode: reducedMotion,
    maxFrames: 45,
    resetKey: open ? "open" : "closed",
    settledFrame: 45,
  });

  const popProgress = reducedMotion
    ? 1
    : evaluateSpring({
        frame,
        fps,
        ...MC_SPRING_PRESETS.snappy,
      });

  const filtered = useMemo(() => {
    const scored = commands
      .map((cmd, order) => ({ cmd, score: scoreCommand(cmd, query), order }))
      .filter((entry) => entry.score > 0);

    if (query.trim()) {
      scored.sort((a, b) => b.score - a.score || a.order - b.order);
    }
    return scored.map((entry) => entry.cmd);
  }, [commands, query]);

  const groupedSections = useMemo(() => {
    const groups: Array<{ name: string; items: Array<{ cmd: CommandPaletteItem; flatIndex: number }> }> = [];
    const map = new Map<string, number>();

    filtered.forEach((cmd, flatIndex) => {
      const name = cmd.group ?? "";
      const existingIdx = map.get(name);
      if (existingIdx !== undefined) {
        groups[existingIdx].items.push({ cmd, flatIndex });
      } else {
        map.set(name, groups.length);
        groups.push({ name, items: [{ cmd, flatIndex }] });
      }
    });
    return groups;
  }, [filtered]);

  // Keep highlight valid when list shrinks
  useEffect(() => {
    if (filtered.length === 0) {
      setHighlightedIndex(-1);
      return;
    }
    setHighlightedIndex((prev) => {
      if (prev >= 0 && prev < filtered.length && !filtered[prev]?.disabled) {
        return prev;
      }
      const firstEnabled = filtered.findIndex((c) => !c.disabled);
      return firstEnabled >= 0 ? firstEnabled : 0;
    });
  }, [filtered]);

  // Scroll highlighted option into view
  useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    itemRefs.current[highlightedIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, highlightedIndex]);

  const executeCommand = useCallback(
    (cmd: CommandPaletteItem) => {
      if (cmd.disabled) return;
      playSound("click");
      cmd.onSelect();
      onClose();
    },
    [onClose, playSound]
  );

  const moveHighlight = useCallback(
    (direction: 1 | -1) => {
      const len = filtered.length;
      if (len === 0) return;
      const enabledCount = filtered.filter((c) => !c.disabled).length;
      if (enabledCount === 0) return;

      let next = highlightedIndex;
      for (let i = 0; i < len; i++) {
        next = (next + direction + len) % len;
        if (!filtered[next]?.disabled) break;
      }
      if (next !== highlightedIndex) {
        setHighlightedIndex(next);
        playSound("tick");
      }
    },
    [filtered, highlightedIndex, playSound]
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          moveHighlight(1);
          break;
        case "ArrowUp":
          event.preventDefault();
          moveHighlight(-1);
          break;
        case "Enter": {
          event.preventDefault();
          const active = filtered[highlightedIndex];
          if (active && !active.disabled) {
            executeCommand(active);
          }
          break;
        }
        case "Escape":
          event.preventDefault();
          onClose();
          break;
      }
    },
    [executeCommand, filtered, highlightedIndex, moveHighlight, onClose]
  );

  if (!open) return null;

  const listboxId = `${baseId}-listbox`;
  const activeOptionId =
    highlightedIndex >= 0 && filtered[highlightedIndex]
      ? `${baseId}-opt-${filtered[highlightedIndex].id}`
      : undefined;

  const backdropStyle: CSSProperties = {
    position: "fixed",
    inset: 0,
    zIndex: 9999,
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "center",
    padding: "11vh 16px 24px",
    fontFamily: "var(--mc-font-pixel)",
    background: "rgba(6, 11, 12, 0.72)",
    backdropFilter: "blur(4px)",
    opacity: reducedMotion ? 1 : Math.max(0, Math.min(1, popProgress * 1.4)),
  };

  const panelStyle: CSSProperties = {
    position: "relative",
    width: "100%",
    maxWidth: 560,
    maxHeight: "74vh",
    display: "flex",
    flexDirection: "column",
    background:
      "linear-gradient(180deg, var(--mc-gilded-bg-top) 0%, var(--mc-gilded-bg-bot) 100%)",
    border: "2px solid var(--mc-gilded-border)",
    boxShadow:
      "inset 0 2px 0 var(--mc-gilded-rim), inset 0 0 0 1px rgba(255, 213, 79, 0.25), 0 18px 42px rgba(0, 0, 0, 0.72), 0 0 28px var(--mc-accent-glow)",
    clipPath: GILDED_CLIP,
    transform: reducedMotion
      ? "none"
      : `translate3d(0, ${(1 - popProgress) * 16}px, 0) scale(${0.92 + 0.08 * popProgress})`,
    transformOrigin: "center top",
    overflow: "hidden",
    ...style,
  };

  const keycapStyle: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: 20,
    height: 20,
    padding: "0 5px",
    fontSize: 11,
    fontWeight: 700,
    fontFamily: "var(--mc-font-mono)",
    color: "var(--mc-text-secondary)",
    background: "rgba(42, 54, 54, 0.85)",
    border: "1px solid var(--mc-stone-border)",
    boxShadow: "inset 1px 1px 0 rgba(200, 204, 204, 0.3), 1px 1px 0 #0a0e0f",
  };

  const content = (
    <div
      style={backdropStyle}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={className}
        style={panelStyle}
        onKeyDown={handleKeyDown}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Corner gilded rivets */}
        {(
          [
            { top: 8, left: 8 },
            { top: 8, right: 8 },
            { bottom: 8, left: 8 },
            { bottom: 8, right: 8 },
          ] as CSSProperties[]
        ).map((pos, i) => (
          <span
            key={i}
            aria-hidden="true"
            style={{
              position: "absolute",
              width: 5,
              height: 5,
              background: "var(--mc-gilded-border)",
              boxShadow: "inset 1px 1px 0 #FFF8D8, 1px 1px 0 #0a0e0f",
              pointerEvents: "none",
              zIndex: 5,
              ...pos,
            }}
          />
        ))}

        {/* Search header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "14px 18px",
            background: "rgba(18, 28, 30, 0.9)",
            borderBottom: "2px solid rgba(255, 213, 79, 0.35)",
          }}
        >
          <PixelIcon name="search" size={18} color="var(--mc-accent)" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            aria-autocomplete="list"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlightedIndex(0);
            }}
            placeholder={placeholder}
            style={{
              flex: 1,
              minWidth: 0,
              padding: "4px 2px",
              fontSize: 15,
              fontWeight: 600,
              fontFamily: "var(--mc-font-pixel)",
              color: "var(--mc-text-primary)",
              background: "transparent",
              border: "none",
              outline: "none",
              caretColor: "var(--mc-accent)",
            }}
          />
          <button
            type="button"
            aria-label="关闭指令面板"
            className="mc-focusable"
            onClick={onClose}
            style={{
              ...keycapStyle,
              cursor: "pointer",
              padding: "0 7px",
              color: "var(--mc-text-muted)",
            }}
          >
            ESC
          </button>
        </div>

        {/* Grouped results listbox */}
        <div
          id={listboxId}
          role="listbox"
          aria-label={title}
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "8px 10px",
          }}
        >
          {groupedSections.length === 0 ? (
            <div
              style={{
                padding: "32px 16px",
                textAlign: "center",
                fontSize: 13,
                color: "var(--mc-text-muted)",
              }}
            >
              {emptyText}
            </div>
          ) : (
            groupedSections.map((section) => (
              <div key={section.name || "__default"} style={{ marginBottom: 8 }}>
                {section.name && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "6px 10px 4px",
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: "0.06em",
                      color: "var(--mc-accent)",
                      textTransform: "uppercase",
                      opacity: 0.9,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 5,
                        height: 5,
                        transform: "rotate(45deg)",
                        background: "var(--mc-accent)",
                      }}
                    />
                    {section.name}
                  </div>
                )}

                {section.items.map(({ cmd, flatIndex }) => {
                  const isHighlighted = flatIndex === highlightedIndex;
                  const isDisabled = Boolean(cmd.disabled);

                  return (
                    <button
                      key={cmd.id}
                      ref={(el) => {
                        itemRefs.current[flatIndex] = el;
                      }}
                      id={`${baseId}-opt-${cmd.id}`}
                      type="button"
                      role="option"
                      aria-selected={isHighlighted}
                      aria-disabled={isDisabled || undefined}
                      disabled={isDisabled}
                      onMouseEnter={() => {
                        if (isDisabled) return;
                        if (highlightedIndex !== flatIndex) {
                          setHighlightedIndex(flatIndex);
                          playSound("hover");
                        }
                      }}
                      onClick={() => executeCommand(cmd)}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: "9px 12px",
                        marginBottom: 2,
                        textAlign: "left",
                        fontFamily: "var(--mc-font-pixel)",
                        background: isHighlighted
                          ? "linear-gradient(90deg, rgba(70, 98, 98, 0.85) 0%, rgba(47, 68, 68, 0.65) 100%)"
                          : "transparent",
                        border: isHighlighted
                          ? "1px solid var(--mc-accent-border)"
                          : "1px solid transparent",
                        boxShadow: isHighlighted
                          ? "inset 3px 0 0 var(--mc-accent), 0 0 10px var(--mc-accent-glow)"
                          : "none",
                        color: isDisabled
                          ? "rgba(142, 165, 161, 0.45)"
                          : isHighlighted
                            ? "var(--mc-text-primary)"
                            : "var(--mc-text-secondary)",
                        cursor: isDisabled ? "not-allowed" : "pointer",
                        opacity: isDisabled ? 0.55 : 1,
                        transition: reducedMotion
                          ? "none"
                          : "background var(--mc-dur-instant) ease",
                      }}
                    >
                      {cmd.icon ? (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: 28,
                            height: 28,
                            background: isHighlighted
                              ? "rgba(255, 213, 79, 0.14)"
                              : "rgba(12, 18, 19, 0.55)",
                            border: isHighlighted
                              ? "1px solid var(--mc-accent-border)"
                              : "1px solid rgba(154, 181, 179, 0.25)",
                            flexShrink: 0,
                          }}
                        >
                          <PixelIcon
                            name={cmd.icon}
                            size={16}
                            color={
                              isHighlighted
                                ? "var(--mc-accent)"
                                : "var(--mc-text-secondary)"
                            }
                          />
                        </span>
                      ) : (
                        <span
                          aria-hidden="true"
                          style={{
                            width: 8,
                            height: 8,
                            transform: "rotate(45deg)",
                            background: isHighlighted
                              ? "var(--mc-accent)"
                              : "rgba(154, 181, 179, 0.45)",
                            marginLeft: 10,
                            marginRight: 10,
                            flexShrink: 0,
                          }}
                        />
                      )}

                      <div
                        style={{
                          flex: 1,
                          minWidth: 0,
                          display: "flex",
                          flexDirection: "column",
                          gap: 2,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: isHighlighted ? 700 : 600,
                            textShadow: isHighlighted
                              ? "var(--mc-text-shadow-sm)"
                              : "none",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {renderMatchedLabel(cmd.label, query)}
                        </span>
                        {cmd.description && (
                          <span
                            style={{
                              fontSize: 11,
                              color: isHighlighted
                                ? "var(--mc-text-secondary)"
                                : "var(--mc-text-muted)",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {cmd.description}
                          </span>
                        )}
                      </div>

                      {cmd.hotkey && (
                        <kbd
                          style={{
                            ...keycapStyle,
                            color: isHighlighted
                              ? "var(--mc-accent)"
                              : "var(--mc-text-muted)",
                            borderColor: isHighlighted
                              ? "var(--mc-accent-border)"
                              : "var(--mc-stone-border)",
                            flexShrink: 0,
                          }}
                        >
                          {cmd.hotkey}
                        </kbd>
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer key hints */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "8px 18px",
            background: "rgba(12, 18, 19, 0.92)",
            borderTop: "2px solid rgba(255, 213, 79, 0.2)",
            fontSize: 11,
            color: "var(--mc-text-muted)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <kbd style={keycapStyle}>↑</kbd>
              <kbd style={keycapStyle}>↓</kbd>
              选择
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <kbd style={keycapStyle}>↵</kbd>
              执行
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <kbd style={keycapStyle}>Esc</kbd>
              关闭
            </span>
          </div>
          <span
            style={{
              fontFamily: "var(--mc-font-numeral)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {filtered.length} 项
          </span>
        </div>
      </div>
    </div>
  );

  if (portalHost) {
    return createPortal(content, portalHost);
  }
  return content;
};
