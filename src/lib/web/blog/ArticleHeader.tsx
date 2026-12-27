import React from "react";
import {
  PixelIcon,
  useMcUi,
  type CustomIconName,
  type McBaseProps,
} from "../../core";

export interface ArticleAuthorInfo {
  name: string;
  avatarIcon?: CustomIconName;
  avatarSrc?: string;
  role?: string;
}

export interface ArticleHeaderProps extends McBaseProps {
  /** Primary category plaque text (e.g. `"设计系统"`, `"工程实践"`). */
  category?: string;
  /** Article headline rendered inside `<h1>`. */
  title: React.ReactNode;
  /** Optional standfirst / lead subtitle. */
  subtitle?: string;
  /** Author metadata rendered with a pixel-framed avatar. */
  author?: ArticleAuthorInfo;
  /** ISO date string or human-readable publication date. */
  publishedAt?: string;
  /** Optional ISO date string or human-readable last-updated date. */
  updatedAt?: string;
  /** Human-readable reading time (e.g. `"6 分钟阅读"`). */
  readingTime?: string;
  /** Optional word count (e.g. `3200` or `"3.2k 字"`). */
  wordCount?: number | string;
  /** Optional tag pills below the masthead metadata. */
  tags?: string[];
  /** Optional hero cover slot (image, illustration, SVG, or interactive demo). */
  coverSlot?: React.ReactNode;
  /** Callback fired when a tag pill is clicked. */
  onTagClick?: (tag: string) => void;
}

function formatWordCount(wordCount: number | string): string {
  if (typeof wordCount === "string") return wordCount;
  if (wordCount >= 1000) {
    return `${(wordCount / 1000).toFixed(1).replace(/\.0$/, "")}k 字`;
  }
  return `${wordCount} 字`;
}

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

export const ArticleHeader: React.FC<ArticleHeaderProps> = ({
  category,
  title,
  subtitle,
  author,
  publishedAt,
  updatedAt,
  readingTime,
  wordCount,
  tags,
  coverSlot,
  onTagClick,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();

  const metaParts: React.ReactNode[] = [];
  if (publishedAt) {
    metaParts.push(
      <span
        key="pub"
        style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
      >
        <span>发布于</span>
        <time dateTime={publishedAt}>{publishedAt}</time>
      </span>
    );
  }
  if (updatedAt) {
    metaParts.push(
      <span
        key="upd"
        style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
      >
        <span>更新于</span>
        <time dateTime={updatedAt}>{updatedAt}</time>
      </span>
    );
  }
  if (readingTime) {
    metaParts.push(<span key="read">{readingTime}</span>);
  }
  if (wordCount !== undefined && wordCount !== "") {
    metaParts.push(<span key="wc">{formatWordCount(wordCount)}</span>);
  }

  return (
    <header
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 16,
        paddingBottom: 24,
        borderBottom: "2px solid var(--mc-divider)",
        fontFamily: "var(--mc-font-pixel)",
        color: "var(--mc-text-primary)",
        ...style,
      }}
    >
      {/* Category Plaque */}
      {category && (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "4px 12px",
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: "0.05em",
              color: "var(--mc-accent)",
              background: "color-mix(in srgb, var(--mc-accent) 13%, var(--mc-card-bg))",
              border: "2px solid var(--mc-accent-border)",
              boxShadow: "var(--mc-shadow-sm)",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 6,
                height: 6,
                background: "var(--mc-accent)",
                border: "1px solid var(--mc-ink-soft)",
                transform: "rotate(45deg)",
                flexShrink: 0,
              }}
            />
            {category}
          </span>
        </div>
      )}

      {/* Headline & Subtitle */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <h1
          style={{
            margin: 0,
            fontSize: "clamp(1.75rem, 3.6vw, 2.55rem)",
            fontWeight: 900,
            lineHeight: 1.24,
            letterSpacing: "-0.015em",
            color: "var(--mc-text-primary)",
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              margin: 0,
              fontSize: "clamp(1rem, 1.5vw, 1.16rem)",
              lineHeight: 1.65,
              color: "var(--mc-text-secondary)",
              maxWidth: "68ch",
            }}
          >
            {subtitle}
          </p>
        )}
      </div>

      {/* Author & Meta Row */}
      {(author || metaParts.length > 0) && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px 20px",
            paddingTop: 4,
          }}
        >
          {author && (
            <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  flexShrink: 0,
                  padding: 2,
                  background: "var(--mc-card-border-outer)",
                  boxShadow: "var(--mc-shadow-sm)",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    overflow: "hidden",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background:
                      "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-bot) 100%)",
                    border: "1px solid var(--mc-plaque-bevel-light)",
                  }}
                >
                  {author.avatarSrc ? (
                    <img
                      src={author.avatarSrc}
                      alt={author.name}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                  ) : author.avatarIcon ? (
                    <PixelIcon
                      name={author.avatarIcon}
                      size={24}
                      color="var(--mc-accent)"
                      alt=""
                    />
                  ) : (
                    <span
                      style={{
                        fontSize: 14,
                        fontWeight: 900,
                        color: "var(--mc-text-primary)",
                      }}
                    >
                      {getInitials(author.name)}
                    </span>
                  )}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 800,
                    color: "var(--mc-text-primary)",
                    lineHeight: 1.25,
                  }}
                >
                  {author.name}
                </span>
                {author.role && (
                  <span
                    style={{
                      fontSize: 12,
                      color: "var(--mc-text-muted)",
                      lineHeight: 1.25,
                    }}
                  >
                    {author.role}
                  </span>
                )}
              </div>
            </div>
          )}

          {metaParts.length > 0 && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 8,
                fontSize: 13,
                color: "var(--mc-text-muted)",
                fontFamily: "var(--mc-font-numeral)",
              }}
            >
              {metaParts.map((part, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && (
                    <span
                      aria-hidden="true"
                      style={{
                        width: 4,
                        height: 4,
                        background: "var(--mc-accent)",
                        transform: "rotate(45deg)",
                        opacity: 0.8,
                      }}
                    />
                  )}
                  {part}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tag Pills */}
      {tags && tags.length > 0 && (
        <div
          role="list"
          aria-label="文章标签"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 8,
          }}
        >
          {tags.map((tag) => {
            const interactive = Boolean(onTagClick);
            if (interactive) {
              return (
                <button
                  key={tag}
                  type="button"
                  role="listitem"
                  className="mc-focusable"
                  onClick={() => {
                    playSound("click");
                    onTagClick?.(tag);
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    padding: "3px 10px",
                    fontFamily: "var(--mc-font-pixel)",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "var(--mc-text-secondary)",
                    background: "var(--mc-surface-muted)",
                    border: "1.5px solid var(--mc-divider)",
                    cursor: "pointer",
                    transition: reducedMotion
                      ? "none"
                      : "border-color 140ms ease, color 140ms ease, background 140ms ease",
                  }}
                >
                  <span style={{ color: "var(--mc-accent)" }}>#</span>
                  <span>{tag}</span>
                </button>
              );
            }
            return (
              <span
                key={tag}
                role="listitem"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "3px 10px",
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--mc-text-secondary)",
                  background: "var(--mc-surface-muted)",
                  border: "1.5px solid var(--mc-divider)",
                }}
              >
                <span style={{ color: "var(--mc-accent)" }}>#</span>
                <span>{tag}</span>
              </span>
            );
          })}
        </div>
      )}

      {/* Optional Cover Slot */}
      {coverSlot && (
        <div
          style={{
            marginTop: 6,
            overflow: "hidden",
            background: "var(--mc-bg-elevated)",
            border: "3px solid var(--mc-card-border-outer)",
            boxShadow:
              "inset 0 0 0 2px var(--mc-card-border-inner), var(--mc-shadow-md)",
          }}
        >
          {coverSlot}
        </div>
      )}
    </header>
  );
};
