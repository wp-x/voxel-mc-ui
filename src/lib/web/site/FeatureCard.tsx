import React, { useState } from "react";
import { PixelIcon, useMcUi } from "../../core";
import type { CustomIconName, McBaseProps } from "../../core";
import { CHAMFER_MD, CHAMFER_SM } from "./siteUtils";

export type FeatureColSpan = 4 | 6 | 8 | 12;

export interface FeatureCardProps extends McBaseProps {
  colSpan?: FeatureColSpan;
  icon?: CustomIconName;
  badge?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  preview?: React.ReactNode;
  accent?: string;
  href?: string;
  onClick?: () => void;
}

export const FeatureCard: React.FC<FeatureCardProps> = ({
  colSpan = 4,
  icon,
  badge,
  title,
  description,
  preview,
  accent,
  href,
  onClick,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const [hovered, setHovered] = useState(false);

  const isInteractive = Boolean(href || onClick);
  const resolvedAccent = accent ?? "var(--mc-accent)";

  const cardStyle: React.CSSProperties = {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    gap: 14,
    height: "100%",
    padding: 22,
    textAlign: "left",
    textDecoration: "none",
    color: "var(--mc-text-primary)",
    background: "var(--mc-card-bg)",
    border: `3px solid ${hovered && isInteractive ? resolvedAccent : "var(--mc-card-border-outer)"}`,
    boxShadow: hovered
      ? `inset 0 0 0 2px var(--mc-card-border-inner), inset 0 0 0 4px var(--mc-card-border-mid), 0 10px 22px rgba(0,0,0,0.16), var(--mc-shadow-md)`
      : `inset 0 0 0 2px var(--mc-card-border-inner), inset 0 0 0 4px var(--mc-card-border-mid), var(--mc-shadow-md)`,
    clipPath: CHAMFER_MD,
    cursor: isInteractive ? "pointer" : "default",
    transform: hovered && isInteractive && !reducedMotion ? "translateY(-4px)" : "translateY(0)",
    transition: reducedMotion
      ? "none"
      : "transform 160ms ease, border-color 140ms ease, box-shadow 160ms ease",
    ...style,
  };

  const inner = (
    <>
      {/* Top accent bar */}
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 0,
          left: 16,
          right: 16,
          height: 3,
          background: resolvedAccent,
          opacity: hovered ? 1 : 0.72,
          transition: reducedMotion ? "none" : "opacity 140ms ease",
        }}
      />

      {/* Header row: icon + badge */}
      {(icon || badge) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          {icon ? (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 44,
                height: 44,
                background: "var(--mc-surface-muted)",
                border: `2px solid ${hovered ? resolvedAccent : "var(--mc-card-border-mid)"}`,
                boxShadow: "inset 1px 1px 0 var(--mc-card-border-inner)",
                clipPath: CHAMFER_SM,
                flexShrink: 0,
              }}
            >
              <PixelIcon name={icon} size={24} color={resolvedAccent} />
            </span>
          ) : (
            <span />
          )}

          {badge && (
            <span
              style={{
                padding: "3px 8px",
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: "0.06em",
                color: resolvedAccent,
                background: "var(--mc-surface-muted)",
                border: `1px solid ${resolvedAccent}`,
                whiteSpace: "nowrap",
              }}
            >
              {badge}
            </span>
          )}
        </div>
      )}

      {/* Copy */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <h3
          style={{
            margin: 0,
            fontSize: 18,
            fontWeight: 900,
            lineHeight: 1.32,
            color: "var(--mc-text-primary)",
            textShadow: "var(--mc-text-shadow-sm)",
          }}
        >
          {title}
        </h3>
        {description && (
          <div
            style={{
              fontSize: 14,
              lineHeight: 1.65,
              color: "var(--mc-text-secondary)",
            }}
          >
            {description}
          </div>
        )}
      </div>

      {/* Optional visual preview slot */}
      {preview && (
        <div
          style={{
            marginTop: "auto",
            padding: 12,
            background: "var(--mc-bg-sunken)",
            border: "2px solid var(--mc-divider)",
            clipPath: CHAMFER_SM,
          }}
        >
          {preview}
        </div>
      )}

      {/* Subtle corner arrow for interactive cards */}
      {isInteractive && (
        <div
          style={{
            marginTop: preview ? 4 : "auto",
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            fontSize: 12,
            fontWeight: 800,
            color: resolvedAccent,
          }}
        >
          <span>了解更多</span>
          <span
            style={{
              display: "inline-flex",
              transform: hovered && !reducedMotion ? "translateX(3px)" : "translateX(0)",
              transition: reducedMotion ? "none" : "transform 140ms ease",
            }}
          >
            <PixelIcon name="chevron-right" size={12} color={resolvedAccent} />
          </span>
        </div>
      )}
    </>
  );

  const combinedClass = `mc-bento-span-${colSpan}${isInteractive ? " mc-focusable" : ""}${
    className ? ` ${className}` : ""
  }`;

  const handlers = {
    onMouseEnter: () => {
      setHovered(true);
      if (isInteractive) playSound("hover");
    },
    onMouseLeave: () => setHovered(false),
    onClick: () => {
      if (isInteractive) {
        playSound("click");
        onClick?.();
      }
    },
  };

  if (href) {
    return (
      <a href={href} className={combinedClass} style={cardStyle} {...handlers}>
        {inner}
      </a>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        className={combinedClass}
        style={{
          ...cardStyle,
          width: "100%",
          fontFamily: "var(--mc-font-pixel)",
        }}
        {...handlers}
      >
        {inner}
      </button>
    );
  }

  return (
    <article className={combinedClass} style={cardStyle} {...handlers}>
      {inner}
    </article>
  );
};
