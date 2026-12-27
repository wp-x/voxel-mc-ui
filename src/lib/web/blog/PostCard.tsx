import React, { useState } from "react";
import { PixelIcon, useMcUi, type McBaseProps } from "../../core";

export type PostCardVariant = "featured" | "standard" | "minimal";

export interface PostCardProps extends McBaseProps {
  /** Visual layout variant (`"featured"` hero row, `"standard"` vertical card, `"minimal"` archive row). */
  variant?: PostCardVariant;
  /** Article title. */
  title: string;
  /** Brief excerpt shown on `featured` and `standard` variants. */
  excerpt?: string;
  /** Category plaque text. */
  category?: string;
  /** ISO date or formatted date string. */
  publishedAt?: string;
  /** Estimated reading time (e.g. `"5 分钟"`). */
  readingTime?: string;
  /** Optional tags displayed inside `standard` / `featured` cards. */
  tags?: string[];
  /** Custom cover content slot (gradient card, SVG illustration, interactive preview). */
  coverSlot?: React.ReactNode;
  /** Optional cover image URL. */
  coverSrc?: string;
  /** Alt text for `coverSrc`. */
  coverAlt?: string;
  /** Optional author name shown in metadata row. */
  authorName?: string;
  /** Optional label badge on `featured` cards. */
  featuredLabel?: string;
  /** Read-more link label shown on `standard` / `featured` cards. */
  readMoreLabel?: string;
  /** Destination URL. When supplied, renders as an anchor card. */
  href?: string;
  /** Optional click handler. */
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
}

export const PostCard: React.FC<PostCardProps> = ({
  variant = "standard",
  title,
  excerpt,
  category,
  publishedAt,
  readingTime,
  tags,
  coverSlot,
  coverSrc,
  coverAlt,
  authorName,
  featuredLabel = "精选",
  readMoreLabel = "阅读全文",
  href,
  onClick,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const [hovered, setHovered] = useState(false);

  const isInteractive = Boolean(href || onClick);

  const handleMouseEnter = () => {
    setHovered(true);
    if (isInteractive) playSound("hover");
  };

  const handleMouseLeave = () => {
    setHovered(false);
  };

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    if (isInteractive) playSound("click");
    onClick?.(e);
  };

  const renderCover = (aspectRatio: string, minHeight?: number) => {
    if (coverSlot) {
      return (
        <div
          style={{
            position: "relative",
            width: "100%",
            aspectRatio,
            minHeight,
            overflow: "hidden",
            background: "var(--mc-bg-sunken)",
            borderBottom:
              variant === "standard"
                ? "2px solid var(--mc-divider)"
                : undefined,
          }}
        >
          {coverSlot}
        </div>
      );
    }

    if (coverSrc) {
      return (
        <div
          style={{
            position: "relative",
            width: "100%",
            aspectRatio,
            minHeight,
            overflow: "hidden",
            background: "var(--mc-bg-sunken)",
            borderBottom:
              variant === "standard"
                ? "2px solid var(--mc-divider)"
                : undefined,
          }}
        >
          <img
            src={coverSrc}
            alt={coverAlt ?? title}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
              transform:
                !reducedMotion && isInteractive && hovered
                  ? "scale(1.03)"
                  : "scale(1)",
              transition: reducedMotion ? "none" : "transform 260ms ease",
            }}
          />
        </div>
      );
    }

    if (variant === "featured") {
      return (
        <div
          aria-hidden="true"
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            minHeight: 210,
            background:
              "linear-gradient(135deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 52%, color-mix(in srgb, var(--mc-accent) 26%, var(--mc-plaque-bot)) 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage:
                "linear-gradient(var(--mc-divider) 1px, transparent 1px), linear-gradient(90deg, var(--mc-divider) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
              opacity: 0.35,
            }}
          />
          <span
            style={{
              width: 34,
              height: 34,
              background: "var(--mc-accent)",
              border: "3px solid var(--mc-card-border-outer)",
              boxShadow: "var(--mc-shadow-md)",
              transform: "rotate(45deg)",
            }}
          />
        </div>
      );
    }

    return null;
  };

  const categoryBadge = category ? (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "2px 8px",
        fontSize: 11,
        fontWeight: 800,
        letterSpacing: "0.04em",
        color: "var(--mc-accent)",
        background: "color-mix(in srgb, var(--mc-accent) 13%, transparent)",
        border: "1.5px solid var(--mc-accent-border)",
        whiteSpace: "nowrap",
        flexShrink: 0,
      }}
    >
      {category}
    </span>
  ) : null;

  const baseBorderColor =
    isInteractive && hovered
      ? "var(--mc-accent)"
      : "var(--mc-card-border-outer)";

  const wrapInteractive = (
    content: React.ReactNode,
    cardStyle: React.CSSProperties
  ) => {
    if (href) {
      return (
        <a
          href={href}
          className={`mc-focusable${className ? ` ${className}` : ""}`}
          style={{ textDecoration: "none", color: "inherit", ...cardStyle }}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onClick={handleClick}
        >
          {content}
        </a>
      );
    }
    return (
      <article
        role={onClick ? "button" : undefined}
        tabIndex={onClick ? 0 : undefined}
        className={`${onClick ? "mc-focusable" : ""}${
          className ? `${onClick ? " " : ""}${className}` : ""
        }` || undefined}
        style={cardStyle}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={onClick ? handleClick : undefined}
        onKeyDown={
          onClick
            ? (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  playSound("click");
                  onClick(e as unknown as React.MouseEvent<HTMLElement>);
                }
              }
            : undefined
        }
      >
        {content}
      </article>
    );
  };

  /* ------------------------------------------------------------------
   * Variant: MINIMAL (Archive timeline row)
   * ------------------------------------------------------------------ */
  if (variant === "minimal") {
    const minimalStyle: React.CSSProperties = {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      gap: "8px 14px",
      padding: "13px 16px",
      background:
        isInteractive && hovered
          ? "var(--mc-surface-muted)"
          : "var(--mc-card-bg)",
      color: "var(--mc-text-primary)",
      border: `1.5px solid ${
        isInteractive && hovered ? "var(--mc-accent)" : "var(--mc-divider)"
      }`,
      borderLeft: `4px solid ${
        isInteractive && hovered
          ? "var(--mc-accent)"
          : "var(--mc-plaque-bevel-dark)"
      }`,
      boxShadow:
        isInteractive && hovered ? "var(--mc-shadow-sm)" : "none",
      transform:
        !reducedMotion && isInteractive && hovered
          ? "translateX(3px)"
          : "translateX(0)",
      cursor: isInteractive ? "pointer" : "default",
      fontFamily: "var(--mc-font-pixel)",
      transition: reducedMotion
        ? "none"
        : "transform 140ms ease, border-color 140ms ease, background 140ms ease, box-shadow 140ms ease",
      ...style,
    };

    return wrapInteractive(
      <>
        {publishedAt && (
          <time
            dateTime={publishedAt}
            style={{
              fontFamily: "var(--mc-font-numeral)",
              fontSize: 12.5,
              fontWeight: 700,
              color: "var(--mc-text-muted)",
              fontVariantNumeric: "tabular-nums",
              minWidth: 88,
              flexShrink: 0,
            }}
          >
            {publishedAt}
          </time>
        )}
        <span
          style={{
            flex: "1 1 200px",
            fontSize: 15,
            fontWeight: 800,
            lineHeight: 1.4,
            color:
              isInteractive && hovered
                ? "var(--mc-accent)"
                : "var(--mc-text-primary)",
            transition: reducedMotion ? "none" : "color 140ms ease",
          }}
        >
          {title}
        </span>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexShrink: 0,
          }}
        >
          {categoryBadge}
          {readingTime && (
            <span
              style={{
                fontSize: 12,
                color: "var(--mc-text-muted)",
                fontFamily: "var(--mc-font-numeral)",
                whiteSpace: "nowrap",
              }}
            >
              {readingTime}
            </span>
          )}
          {isInteractive && (
            <PixelIcon
              name="chevron-right"
              size={14}
              color={
                hovered ? "var(--mc-accent)" : "var(--mc-text-muted)"
              }
              alt=""
            />
          )}
        </div>
      </>,
      minimalStyle
    );
  }

  /* ------------------------------------------------------------------
   * Variant: FEATURED (Horizontal hero card)
   * ------------------------------------------------------------------ */
  if (variant === "featured") {
    const featuredStyle: React.CSSProperties = {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
      background: "var(--mc-card-bg)",
      color: "var(--mc-text-primary)",
      border: `2.5px solid ${baseBorderColor}`,
      boxShadow:
        isInteractive && hovered
          ? "0 0 0 1px var(--mc-accent), var(--mc-shadow-lg)"
          : "inset 0 0 0 1px var(--mc-divider), var(--mc-shadow-md)",
      transform:
        !reducedMotion && isInteractive && hovered
          ? "translateY(-3px)"
          : "translateY(0)",
      overflow: "hidden",
      cursor: isInteractive ? "pointer" : "default",
      fontFamily: "var(--mc-font-pixel)",
      transition: reducedMotion
        ? "none"
        : "transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease",
      ...style,
    };

    return wrapInteractive(
      <>
        <div
          style={{
            position: "relative",
            borderRight: "2px solid var(--mc-divider)",
            overflow: "hidden",
          }}
        >
          {renderCover("16 / 10", 220)}
          {featuredLabel && (
            <span
              style={{
                position: "absolute",
                top: 12,
                left: 12,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "3px 10px",
                fontSize: 11,
                fontWeight: 900,
                color: "var(--mc-text-on-accent)",
                background: "var(--mc-accent)",
                border: "2px solid var(--mc-ink-soft)",
                boxShadow: "var(--mc-shadow-sm)",
              }}
            >
              <PixelIcon
                name="sparkle"
                size={12}
                color="var(--mc-text-on-accent)"
                alt=""
              />
              {featuredLabel}
            </span>
          )}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 16,
            padding: "24px 26px",
            minWidth: 0,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 10,
              }}
            >
              {categoryBadge}
              {publishedAt && (
                <time
                  dateTime={publishedAt}
                  style={{
                    fontSize: 12.5,
                    color: "var(--mc-text-muted)",
                    fontFamily: "var(--mc-font-numeral)",
                  }}
                >
                  {publishedAt}
                </time>
              )}
              {readingTime && (
                <span
                  style={{
                    fontSize: 12.5,
                    color: "var(--mc-text-muted)",
                    fontFamily: "var(--mc-font-numeral)",
                  }}
                >
                  · {readingTime}
                </span>
              )}
            </div>

            <h2
              style={{
                margin: 0,
                fontSize: "clamp(1.3rem, 2.2vw, 1.7rem)",
                fontWeight: 900,
                lineHeight: 1.32,
                color:
                  isInteractive && hovered
                    ? "var(--mc-accent)"
                    : "var(--mc-text-primary)",
                transition: reducedMotion ? "none" : "color 140ms ease",
              }}
            >
              {title}
            </h2>

            {excerpt && (
              <p
                style={{
                  margin: 0,
                  fontSize: 14.5,
                  lineHeight: 1.72,
                  color: "var(--mc-text-secondary)",
                  display: "-webkit-box",
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {excerpt}
              </p>
            )}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              paddingTop: 14,
              borderTop: "1.5px solid var(--mc-divider)",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {authorName && (
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: "var(--mc-text-secondary)",
                  }}
                >
                  {authorName}
                </span>
              )}
              {!authorName &&
                tags?.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    style={{
                      fontSize: 11.5,
                      color: "var(--mc-text-muted)",
                      background: "var(--mc-surface-muted)",
                      padding: "2px 7px",
                      border: "1px solid var(--mc-divider)",
                    }}
                  >
                    #{tag}
                  </span>
                ))}
            </div>
            {isInteractive && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: 13,
                  fontWeight: 800,
                  color: "var(--mc-accent)",
                }}
              >
                <span>{readMoreLabel}</span>
                <PixelIcon
                  name="chevron-right"
                  size={15}
                  color="var(--mc-accent)"
                  alt=""
                  style={{
                    transform:
                      !reducedMotion && hovered
                        ? "translateX(3px)"
                        : "translateX(0)",
                    transition: reducedMotion
                      ? "none"
                      : "transform 160ms ease",
                  }}
                />
              </span>
            )}
          </div>
        </div>
      </>,
      featuredStyle
    );
  }

  /* ------------------------------------------------------------------
   * Variant: STANDARD (Vertical card)
   * ------------------------------------------------------------------ */
  const hasCover = Boolean(coverSlot || coverSrc);
  const standardStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    background: "var(--mc-card-bg)",
    color: "var(--mc-text-primary)",
    border: `2px solid ${baseBorderColor}`,
    boxShadow:
      isInteractive && hovered
        ? "0 0 0 1px var(--mc-accent), var(--mc-shadow-md)"
        : "inset 0 0 0 1px var(--mc-divider), var(--mc-shadow-sm)",
    transform:
      !reducedMotion && isInteractive && hovered
        ? "translateY(-3px)"
        : "translateY(0)",
    overflow: "hidden",
    cursor: isInteractive ? "pointer" : "default",
    fontFamily: "var(--mc-font-pixel)",
    transition: reducedMotion
      ? "none"
      : "transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease",
    ...style,
  };

  return wrapInteractive(
    <>
      {hasCover && renderCover("16 / 9")}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          gap: 11,
          padding: "16px 18px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          {categoryBadge}
          {publishedAt && (
            <time
              dateTime={publishedAt}
              style={{
                fontSize: 12,
                color: "var(--mc-text-muted)",
                fontFamily: "var(--mc-font-numeral)",
              }}
            >
              {publishedAt}
            </time>
          )}
        </div>

        <h3
          style={{
            margin: 0,
            fontSize: 17,
            fontWeight: 900,
            lineHeight: 1.38,
            color:
              isInteractive && hovered
                ? "var(--mc-accent)"
                : "var(--mc-text-primary)",
            transition: reducedMotion ? "none" : "color 140ms ease",
          }}
        >
          {title}
        </h3>

        {excerpt && (
          <p
            style={{
              margin: 0,
              fontSize: 13.5,
              lineHeight: 1.68,
              color: "var(--mc-text-secondary)",
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              flex: 1,
            }}
          >
            {excerpt}
          </p>
        )}

        {tags && tags.length > 0 && (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 6,
              marginTop: excerpt ? 0 : "auto",
            }}
          >
            {tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "var(--mc-text-muted)",
                  background: "var(--mc-surface-muted)",
                  padding: "2px 7px",
                  border: "1px solid var(--mc-divider)",
                }}
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            marginTop: "auto",
            paddingTop: 11,
            borderTop: "1.5px solid var(--mc-divider)",
            fontSize: 12.5,
          }}
        >
          <span
            style={{
              color: "var(--mc-text-muted)",
              fontFamily: "var(--mc-font-numeral)",
            }}
          >
            {readingTime || authorName || ""}
          </span>
          {isInteractive && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
                fontWeight: 800,
                color: "var(--mc-accent)",
              }}
            >
              <span>{readMoreLabel}</span>
              <PixelIcon
                name="chevron-right"
                size={14}
                color="var(--mc-accent)"
                alt=""
                style={{
                  transform:
                    !reducedMotion && hovered
                      ? "translateX(2px)"
                      : "translateX(0)",
                  transition: reducedMotion ? "none" : "transform 160ms ease",
                }}
              />
            </span>
          )}
        </div>
      </div>
    </>,
    standardStyle
  );
};
