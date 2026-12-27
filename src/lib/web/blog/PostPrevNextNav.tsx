import React, { useState } from "react";
import { PixelIcon, useMcUi, type McBaseProps } from "../../core";

export interface PostNavItem {
  title: string;
  href?: string;
  onClick?: () => void;
  category?: string;
}

export interface PostPrevNextNavProps extends McBaseProps {
  prev?: PostNavItem;
  next?: PostNavItem;
  prevLabel?: string;
  nextLabel?: string;
}

interface NavCardProps {
  direction: "prev" | "next";
  item: PostNavItem;
  label: string;
}

const NavCard: React.FC<NavCardProps> = ({ direction, item, label }) => {
  const { playSound, reducedMotion } = useMcUi();
  const [hovered, setHovered] = useState(false);
  const isNext = direction === "next";

  const sharedStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: isNext ? "flex-end" : "flex-start",
    justifyContent: "space-between",
    gap: 8,
    minHeight: 92,
    padding: "16px 18px",
    textAlign: isNext ? "right" : "left",
    background: hovered ? "var(--mc-surface-muted)" : "var(--mc-card-bg)",
    color: "var(--mc-text-primary)",
    border: `2px solid ${
      hovered ? "var(--mc-accent)" : "var(--mc-card-border-outer)"
    }`,
    boxShadow: hovered
      ? "0 0 0 1px var(--mc-accent), var(--mc-shadow-md)"
      : "inset 0 0 0 1px var(--mc-divider), var(--mc-shadow-sm)",
    transform:
      !reducedMotion && hovered ? "translateY(-2px)" : "translateY(0)",
    textDecoration: "none",
    cursor: "pointer",
    fontFamily: "var(--mc-font-pixel)",
    width: "100%",
    transition: reducedMotion
      ? "none"
      : "transform 150ms ease, border-color 150ms ease, background 150ms ease, box-shadow 150ms ease",
  };

  const inner = (
    <>
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          fontSize: 12,
          fontWeight: 800,
          letterSpacing: "0.04em",
          color: hovered ? "var(--mc-accent)" : "var(--mc-text-muted)",
          transition: reducedMotion ? "none" : "color 140ms ease",
        }}
      >
        {!isNext && (
          <PixelIcon
            name="chevron-left"
            size={14}
            color={hovered ? "var(--mc-accent)" : "var(--mc-text-muted)"}
            alt=""
            style={{
              transform:
                !reducedMotion && hovered ? "translateX(-2px)" : "translateX(0)",
              transition: reducedMotion ? "none" : "transform 140ms ease",
            }}
          />
        )}
        <span>{label}</span>
        {item.category && (
          <span
            style={{
              padding: "1px 6px",
              fontSize: 10.5,
              fontWeight: 700,
              color: "var(--mc-accent)",
              background:
                "color-mix(in srgb, var(--mc-accent) 12%, transparent)",
              border: "1px solid var(--mc-accent-border)",
            }}
          >
            {item.category}
          </span>
        )}
        {isNext && (
          <PixelIcon
            name="chevron-right"
            size={14}
            color={hovered ? "var(--mc-accent)" : "var(--mc-text-muted)"}
            alt=""
            style={{
              transform:
                !reducedMotion && hovered ? "translateX(2px)" : "translateX(0)",
              transition: reducedMotion ? "none" : "transform 140ms ease",
            }}
          />
        )}
      </div>

      <span
        style={{
          fontSize: 15,
          fontWeight: 800,
          lineHeight: 1.42,
          color: hovered ? "var(--mc-accent)" : "var(--mc-text-primary)",
          transition: reducedMotion ? "none" : "color 140ms ease",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {item.title}
      </span>
    </>
  );

  const handleMouseEnter = () => {
    setHovered(true);
    playSound("hover");
  };

  const handleMouseLeave = () => {
    setHovered(false);
  };

  if (item.href) {
    return (
      <a
        href={item.href}
        className="mc-focusable"
        style={sharedStyle}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={() => {
          playSound("click");
          item.onClick?.();
        }}
      >
        {inner}
      </a>
    );
  }

  return (
    <button
      type="button"
      className="mc-focusable"
      style={sharedStyle}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={() => {
        playSound("click");
        item.onClick?.();
      }}
    >
      {inner}
    </button>
  );
};

/**
 * Symmetrical previous / next article navigation cards.
 */
export const PostPrevNextNav: React.FC<PostPrevNextNavProps> = ({
  prev,
  next,
  prevLabel = "上一篇",
  nextLabel = "下一篇",
  className,
  style,
}) => {
  if (!prev && !next) {
    return null;
  }

  return (
    <nav
      aria-label="文章导航"
      className={className}
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
        gap: 16,
        width: "100%",
        ...style,
      }}
    >
      <div style={{ display: "flex" }}>
        {prev ? (
          <NavCard direction="prev" item={prev} label={prevLabel} />
        ) : (
          <div aria-hidden="true" style={{ width: "100%" }} />
        )}
      </div>
      <div style={{ display: "flex" }}>
        {next ? (
          <NavCard direction="next" item={next} label={nextLabel} />
        ) : (
          <div aria-hidden="true" style={{ width: "100%" }} />
        )}
      </div>
    </nav>
  );
};
