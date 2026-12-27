import React, { useState } from "react";
import { PixelIcon, useMcUi } from "../../core";
import type { McBaseProps } from "../../core";
import { CHAMFER_LG, CHAMFER_SM } from "./siteUtils";

export type PricingFeatureItem =
  | string
  | {
      text: string;
      included?: boolean;
    };

export interface PricingPlanCardProps extends McBaseProps {
  name: string;
  badge?: string;
  price: string | number;
  period?: string;
  description?: string;
  features: PricingFeatureItem[];
  recommended?: boolean;
  ctaLabel: string;
  onCtaClick?: () => void;
  ctaHref?: string;
  accent?: string;
}

export const PricingPlanCard: React.FC<PricingPlanCardProps> = ({
  name,
  badge,
  price,
  period,
  description,
  features,
  recommended = false,
  ctaLabel,
  onCtaClick,
  ctaHref,
  accent,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const [hovered, setHovered] = useState(false);

  const rimColor = accent ?? (recommended ? "var(--mc-gilded-border)" : "var(--mc-card-border-outer)");
  const accentColor = accent ?? (recommended ? "var(--mc-gilded-border)" : "var(--mc-accent)");

  const ctaStyle: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    width: "100%",
    minHeight: 44,
    padding: "0 18px",
    fontFamily: "var(--mc-font-pixel)",
    fontSize: 14,
    fontWeight: 800,
    textDecoration: "none",
    cursor: "pointer",
    clipPath: CHAMFER_SM,
    color: recommended ? "var(--mc-text-on-accent)" : "var(--mc-text-primary)",
    textShadow: recommended ? "none" : "var(--mc-text-shadow-sm)",
    background: recommended
      ? accent ?? "var(--mc-accent)"
      : "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 52%, var(--mc-plaque-bot) 100%)",
    border: "2px solid var(--mc-plaque-border)",
    boxShadow: recommended
      ? "inset 2px 2px 0 rgba(255,255,255,0.36), inset -2px -2px 0 rgba(0,0,0,0.22), var(--mc-shadow-sm)"
      : "inset 2px 2px 0 var(--mc-plaque-bevel-light), inset -2px -2px 0 var(--mc-plaque-bevel-dark), var(--mc-shadow-sm)",
    transition: reducedMotion ? "none" : "transform 100ms ease, filter 120ms ease",
  };

  return (
    <article
      className={className}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        gap: 20,
        height: "100%",
        padding: 26,
        color: "var(--mc-text-primary)",
        background: recommended
          ? "linear-gradient(180deg, var(--mc-gilded-bg-top) 0%, var(--mc-gilded-bg-bot) 100%)"
          : "var(--mc-card-bg)",
        border: `${recommended ? 3 : 3}px solid ${rimColor}`,
        boxShadow: recommended
          ? `inset 0 0 0 2px var(--mc-gilded-rim), 0 0 0 1px ${rimColor}, var(--mc-shadow-lg)`
          : "inset 0 0 0 2px var(--mc-card-border-inner), inset 0 0 0 4px var(--mc-card-border-mid), var(--mc-shadow-md)",
        clipPath: CHAMFER_LG,
        transform:
          hovered && !reducedMotion
            ? "translateY(-4px)"
            : recommended
              ? "translateY(-2px)"
              : "translateY(0)",
        transition: reducedMotion ? "none" : "transform 160ms ease, box-shadow 160ms ease",
        ...style,
      }}
    >
      {/* Top gilded accent rail */}
      {recommended && (
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 4,
            background: accentColor,
          }}
        />
      )}

      {/* Header */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: 20,
              fontWeight: 900,
              color: recommended ? accentColor : "var(--mc-text-primary)",
              textShadow: "var(--mc-text-shadow-sm)",
            }}
          >
            {name}
          </h3>
          {(badge || recommended) && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "3px 8px",
                fontSize: 10,
                fontWeight: 900,
                letterSpacing: "0.06em",
                color: recommended ? "var(--mc-text-on-accent)" : accentColor,
                background: recommended ? accentColor : "var(--mc-surface-muted)",
                border: `1px solid ${recommended ? "var(--mc-plaque-border)" : accentColor}`,
                whiteSpace: "nowrap",
              }}
            >
              {recommended && (
                <PixelIcon name="sparkle" size={10} color="var(--mc-text-on-accent)" />
              )}
              <span>{badge ?? "推荐"}</span>
            </span>
          )}
        </div>

        {/* Price display */}
        <div style={{ display: "flex", alignItems: "baseline", gap: 6, flexWrap: "wrap" }}>
          <span
            style={{
              fontFamily: "var(--mc-font-numeral)",
              fontSize: 38,
              fontWeight: 900,
              lineHeight: 1.05,
              color: "var(--mc-text-primary)",
              textShadow: "var(--mc-text-shadow-sm)",
            }}
          >
            {price}
          </span>
          {period && (
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--mc-text-muted)" }}>
              {period}
            </span>
          )}
        </div>

        {description && (
          <p
            style={{
              margin: 0,
              fontSize: 13,
              lineHeight: 1.6,
              color: "var(--mc-text-secondary)",
            }}
          >
            {description}
          </p>
        )}
      </div>

      {/* Divider */}
      <div style={{ height: 2, background: "var(--mc-divider)" }} />

      {/* Feature checklist */}
      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "flex",
          flexDirection: "column",
          gap: 11,
          flex: 1,
        }}
      >
        {features.map((feat, idx) => {
          const item = typeof feat === "string" ? { text: feat, included: true } : feat;
          const included = item.included !== false;
          return (
            <li
              key={idx}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 9,
                fontSize: 13,
                lineHeight: 1.5,
                color: included ? "var(--mc-text-secondary)" : "var(--mc-text-muted)",
                textDecoration: included ? "none" : "line-through",
                opacity: included ? 1 : 0.72,
              }}
            >
              <span
                style={{
                  marginTop: 2,
                  display: "inline-flex",
                  flexShrink: 0,
                }}
              >
                <PixelIcon
                  name={included ? "check" : "minus"}
                  size={14}
                  color={included ? "var(--mc-green)" : "var(--mc-text-muted)"}
                />
              </span>
              <span>{item.text}</span>
            </li>
          );
        })}
      </ul>

      {/* Action button */}
      {ctaHref ? (
        <a
          href={ctaHref}
          className="mc-focusable"
          style={ctaStyle}
          onMouseEnter={() => playSound("hover")}
          onClick={() => {
            playSound("click");
            onCtaClick?.();
          }}
        >
          <span>{ctaLabel}</span>
          <PixelIcon
            name="chevron-right"
            size={13}
            color={recommended ? "var(--mc-text-on-accent)" : "var(--mc-text-primary)"}
          />
        </a>
      ) : (
        <button
          type="button"
          className="mc-focusable"
          style={ctaStyle}
          onMouseEnter={() => playSound("hover")}
          onClick={() => {
            playSound("click");
            onCtaClick?.();
          }}
        >
          <span>{ctaLabel}</span>
          <PixelIcon
            name="chevron-right"
            size={13}
            color={recommended ? "var(--mc-text-on-accent)" : "var(--mc-text-primary)"}
          />
        </button>
      )}
    </article>
  );
};
