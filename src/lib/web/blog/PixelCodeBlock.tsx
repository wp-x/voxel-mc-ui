import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  PixelIcon,
  useIsomorphicLayoutEffect,
  useMcUi,
  type McBaseProps,
} from "../../core";

export interface PixelCodeBlockProps extends McBaseProps {
  /** Raw code string to render. */
  code: string;
  /** Language identifier shown as a badge (e.g. `"tsx"`, `"bash"`, `"css"`). */
  language?: string;
  /** Optional filename shown inside the header plaque. */
  filename?: string;
  /** Display 1-based line numbers column. */
  showLineNumbers?: boolean;
  /** 1-based line numbers to highlight with the theme accent bar. */
  highlightLines?: number[];
  /** Optional max height before collapsing with expand/collapse toggle. */
  maxHeight?: number | string;
  /** Override copy button label. */
  copyLabel?: string;
  /** Override copied confirmation label. */
  copiedLabel?: string;
  /** Expand button label when collapsed. */
  expandLabel?: string;
  /** Collapse button label when expanded. */
  collapseLabel?: string;
  /** Optional callback fired after a successful copy. */
  onCopy?: (code: string) => void;
}

export const PixelCodeBlock: React.FC<PixelCodeBlockProps> = ({
  code,
  language,
  filename,
  showLineNumbers = false,
  highlightLines,
  maxHeight,
  copyLabel = "复制",
  copiedLabel = "已复制",
  expandLabel = "展开全部",
  collapseLabel = "收起代码",
  onCopy,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const [copied, setCopied] = useState(false);
  const [copyHovered, setCopyHovered] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const resetTimerRef = useRef<number | null>(null);
  const preRef = useRef<HTMLPreElement | null>(null);

  const lines = useMemo(() => {
    const normalized = code.replace(/\r\n/g, "\n");
    return normalized.endsWith("\n")
      ? normalized.slice(0, -1).split("\n")
      : normalized.split("\n");
  }, [code]);

  const highlightSet = useMemo(
    () => new Set(highlightLines ?? []),
    [highlightLines]
  );

  const resolvedMaxHeight =
    maxHeight === undefined
      ? undefined
      : typeof maxHeight === "number"
        ? `${maxHeight}px`
        : maxHeight;

  useIsomorphicLayoutEffect(() => {
    if (resolvedMaxHeight === undefined) {
      setIsOverflowing(false);
      return;
    }
    const el = preRef.current;
    if (!el) return;
    if (typeof maxHeight === "number") {
      setIsOverflowing(el.scrollHeight > maxHeight + 4);
    } else {
      setIsOverflowing(el.scrollHeight > el.clientHeight + 4);
    }
  }, [code, resolvedMaxHeight, maxHeight, expanded]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    playSound("click");
    let ok = false;

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(code);
        ok = true;
      } catch {
        ok = false;
      }
    }

    if (!ok && typeof document !== "undefined") {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = code;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        textarea.style.pointerEvents = "none";
        document.body.appendChild(textarea);
        textarea.select();
        ok = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      onCopy?.(code);
      if (typeof window !== "undefined") {
        if (resetTimerRef.current !== null) {
          window.clearTimeout(resetTimerRef.current);
        }
        resetTimerRef.current = window.setTimeout(() => {
          setCopied(false);
          resetTimerRef.current = null;
        }, 1800);
      }
    }
  }, [code, onCopy, playSound]);

  const handleToggleExpand = () => {
    playSound("click");
    setExpanded((prev) => !prev);
  };

  const showToggle = resolvedMaxHeight !== undefined && (isOverflowing || expanded);
  const lineNumberWidth = Math.max(2, String(lines.length).length);

  return (
    <div
      className={className}
      data-language={language || undefined}
      style={{
        position: "relative",
        margin: "1.4em 0",
        background: "var(--mc-code-bg)",
        color: "var(--mc-text-primary)",
        border: "2px solid var(--mc-card-border-outer)",
        boxShadow: "var(--mc-shadow-sm)",
        overflow: "hidden",
        fontFamily: "var(--mc-font-mono)",
        ...style,
      }}
    >
      {/* Header Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          minHeight: 40,
          padding: "6px 12px",
          background: "var(--mc-surface-muted)",
          borderBottom: "2px solid var(--mc-divider)",
          fontFamily: "var(--mc-font-pixel)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            minWidth: 0,
            flex: 1,
          }}
        >
          {/* Decorative pixel dots */}
          <span
            aria-hidden="true"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              flexShrink: 0,
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                background: "var(--mc-redstone)",
                border: "1px solid var(--mc-ink-soft)",
              }}
            />
            <span
              style={{
                width: 7,
                height: 7,
                background: "var(--mc-gold)",
                border: "1px solid var(--mc-ink-soft)",
              }}
            />
            <span
              style={{
                width: 7,
                height: 7,
                background: "var(--mc-green)",
                border: "1px solid var(--mc-ink-soft)",
              }}
            />
          </span>

          {filename && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "2px 9px",
                fontSize: 12,
                fontWeight: 700,
                fontFamily: "var(--mc-font-mono)",
                color: "var(--mc-text-primary)",
                background:
                  "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-bot) 100%)",
                border: "1.5px solid var(--mc-plaque-border)",
                boxShadow: "inset 1px 1px 0 var(--mc-plaque-bevel-light)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
              title={filename}
            >
              {filename}
            </span>
          )}

          {language && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "2px 7px",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                color: "var(--mc-accent)",
                background: "color-mix(in srgb, var(--mc-accent) 14%, transparent)",
                border: "1.5px solid var(--mc-accent-border)",
                flexShrink: 0,
              }}
            >
              {language}
            </span>
          )}
        </div>

        <button
          type="button"
          className="mc-focusable"
          onClick={handleCopy}
          onMouseEnter={() => {
            setCopyHovered(true);
            playSound("hover");
          }}
          onMouseLeave={() => setCopyHovered(false)}
          aria-label={copied ? copiedLabel : `${copyLabel}代码`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "4px 10px",
            fontFamily: "var(--mc-font-pixel)",
            fontSize: 12,
            fontWeight: 700,
            lineHeight: 1.2,
            color: copied
              ? "var(--mc-green)"
              : copyHovered
                ? "var(--mc-accent)"
                : "var(--mc-text-secondary)",
            background: copied
              ? "color-mix(in srgb, var(--mc-green) 14%, transparent)"
              : copyHovered
                ? "color-mix(in srgb, var(--mc-accent) 12%, transparent)"
                : "var(--mc-card-bg)",
            border: `1.5px solid ${
              copied
                ? "var(--mc-green)"
                : copyHovered
                  ? "var(--mc-accent)"
                  : "var(--mc-divider)"
            }`,
            cursor: "pointer",
            flexShrink: 0,
            transition: reducedMotion
              ? "none"
              : "color 120ms ease, background 120ms ease, border-color 120ms ease",
          }}
        >
          <PixelIcon
            name={copied ? "check" : "copy"}
            size={13}
            color={
              copied
                ? "var(--mc-green)"
                : copyHovered
                  ? "var(--mc-accent)"
                  : "var(--mc-text-secondary)"
            }
            alt=""
          />
          <span>{copied ? copiedLabel : copyLabel}</span>
        </button>
      </div>

      {/* Code Viewport */}
      <div style={{ position: "relative" }}>
        <pre
          ref={preRef}
          style={{
            margin: 0,
            padding: "14px 0",
            overflowX: "auto",
            overflowY: showToggle && !expanded ? "hidden" : "auto",
            maxHeight: expanded ? undefined : resolvedMaxHeight,
            background: "transparent",
            border: "none",
            boxShadow: "none",
            fontFamily: "var(--mc-font-mono)",
            fontSize: 13.5,
            lineHeight: 1.65,
            color: "var(--mc-text-primary)",
            tabSize: 2,
          }}
        >
          <code
            style={{
              display: "block",
              minWidth: "max-content",
              width: "100%",
              background: "transparent",
              border: "none",
              padding: 0,
              boxShadow: "none",
              color: "inherit",
              fontFamily: "inherit",
              fontSize: "inherit",
            }}
          >
            {lines.map((line, index) => {
              const lineNum = index + 1;
              const isHighlighted = highlightSet.has(lineNum);
              return (
                <div
                  key={lineNum}
                  data-line={lineNum}
                  data-highlighted={isHighlighted ? "true" : undefined}
                  style={{
                    display: "flex",
                    alignItems: "stretch",
                    padding: "0 16px 0 12px",
                    background: isHighlighted
                      ? "color-mix(in srgb, var(--mc-accent) 14%, transparent)"
                      : "transparent",
                    boxShadow: isHighlighted
                      ? "inset 3px 0 0 var(--mc-accent)"
                      : "none",
                  }}
                >
                  {showLineNumbers && (
                    <span
                      aria-hidden="true"
                      style={{
                        display: "inline-block",
                        minWidth: `${lineNumberWidth + 1.2}ch`,
                        marginRight: 14,
                        textAlign: "right",
                        userSelect: "none",
                        color: isHighlighted
                          ? "var(--mc-accent)"
                          : "var(--mc-text-muted)",
                        opacity: isHighlighted ? 1 : 0.72,
                        fontVariantNumeric: "tabular-nums",
                        flexShrink: 0,
                      }}
                    >
                      {lineNum}
                    </span>
                  )}
                  <span style={{ whiteSpace: "pre", flex: 1 }}>
                    {line.length > 0 ? line : "\u00A0"}
                  </span>
                </div>
              );
            })}
          </code>
        </pre>

        {/* Soft bottom fade when collapsed */}
        {showToggle && !expanded && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 52,
              background:
                "linear-gradient(180deg, transparent 0%, var(--mc-code-bg) 92%)",
              pointerEvents: "none",
            }}
          />
        )}
      </div>

      {/* Expand / Collapse Footer */}
      {showToggle && (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            borderTop: "1.5px solid var(--mc-divider)",
            background: "var(--mc-surface-muted)",
          }}
        >
          <button
            type="button"
            className="mc-focusable"
            onClick={handleToggleExpand}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              width: "100%",
              padding: "8px 12px",
              fontFamily: "var(--mc-font-pixel)",
              fontSize: 12,
              fontWeight: 700,
              color: "var(--mc-accent)",
              background: "transparent",
              border: "none",
              cursor: "pointer",
            }}
          >
            <PixelIcon
              name="chevron-down"
              size={14}
              color="var(--mc-accent)"
              alt=""
              style={{
                transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
                transition: reducedMotion ? "none" : "transform 160ms ease",
              }}
            />
            <span>{expanded ? collapseLabel : expandLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
};
