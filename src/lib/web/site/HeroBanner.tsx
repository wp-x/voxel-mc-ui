import React from "react";
import { HighlightText, PixelIcon, useMcUi } from "../../core";
import type { CustomIconName, HighlightColor, McBaseProps, TextSegment } from "../../core";
import { CHAMFER_SM, useIsLightTheme } from "./siteUtils";

export interface HeroAnnouncement {
  label: string;
  badge?: string;
  onClick?: () => void;
  href?: string;
}

export interface HeroCta {
  label: string;
  onClick?: () => void;
  href?: string;
  icon?: CustomIconName;
}

export interface HeroMetric {
  label: string;
  value: string;
  accent?: string;
}

export interface HeroBannerProps extends McBaseProps {
  layout?: "center" | "split";
  eyebrow?: string;
  announcement?: HeroAnnouncement;
  titleSegments?: TextSegment[];
  title?: string;
  subtitle?: string;
  primaryCta?: HeroCta;
  secondaryCta?: HeroCta;
  visual?: React.ReactNode;
  metrics?: HeroMetric[];
  maxWidth?: number | string;
}

const LIGHT_HIGHLIGHT_MAP: Record<HighlightColor, string> = {
  gold: "var(--mc-gold)",
  cyan: "var(--mc-cyan)",
  green: "var(--mc-green)",
  pink: "var(--mc-pink)",
  purple: "var(--mc-purple)",
};

const HERO_RESPONSIVE_CSS = `
.mc-hero-split-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  gap: 44px;
  align-items: center;
}
.mc-hero-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 16px;
}
@media (max-width: 900px) {
  .mc-hero-split-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 32px;
  }
}
`;

export const HeroBanner: React.FC<HeroBannerProps> = ({
  layout = "center",
  eyebrow,
  announcement,
  titleSegments,
  title,
  subtitle,
  primaryCta,
  secondaryCta,
  visual,
  metrics,
  maxWidth = 1200,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const isLight = useIsLightTheme();
  const isSplit = layout === "split" && Boolean(visual);

  const renderCta = (cta: HeroCta, kind: "primary" | "secondary") => {
    const isPrimary = kind === "primary";
    const ctaStyle: React.CSSProperties = {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      minHeight: 48,
      padding: isPrimary ? "0 24px" : "0 22px",
      fontFamily: "var(--mc-font-pixel)",
      fontSize: 15,
      fontWeight: 800,
      textDecoration: "none",
      whiteSpace: "nowrap",
      cursor: "pointer",
      clipPath: CHAMFER_SM,
      color: isPrimary ? "var(--mc-text-on-accent)" : "var(--mc-text-primary)",
      textShadow: isPrimary ? "none" : "var(--mc-text-shadow-sm)",
      background: isPrimary
        ? "var(--mc-accent)"
        : "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 52%, var(--mc-plaque-bot) 100%)",
      border: "3px solid var(--mc-plaque-border)",
      boxShadow: isPrimary
        ? "inset 3px 3px 0 rgba(255,255,255,0.34), inset -3px -3px 0 rgba(0,0,0,0.22), var(--mc-shadow-md)"
        : "inset 3px 3px 0 var(--mc-plaque-bevel-light), inset -3px -3px 0 var(--mc-plaque-bevel-dark), var(--mc-shadow-md)",
      transition: reducedMotion ? "none" : "transform 100ms ease, box-shadow 140ms ease",
    };

    const inner = (
      <>
        {cta.icon && (
          <PixelIcon
            name={cta.icon}
            size={18}
            color={isPrimary ? "var(--mc-text-on-accent)" : "var(--mc-text-primary)"}
          />
        )}
        <span>{cta.label}</span>
        {isPrimary && (
          <PixelIcon
            name="chevron-right"
            size={14}
            color="var(--mc-text-on-accent)"
          />
        )}
      </>
    );

    if (cta.href) {
      return (
        <a
          href={cta.href}
          className="mc-focusable"
          style={ctaStyle}
          onMouseEnter={() => playSound("hover")}
          onClick={() => {
            playSound("click");
            cta.onClick?.();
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
        style={ctaStyle}
        onMouseEnter={() => playSound("hover")}
        onClick={() => {
          playSound("click");
          cta.onClick?.();
        }}
      >
        {inner}
      </button>
    );
  };

  const renderAnnouncement = () => {
    if (!announcement) return null;
    const isInteractive = Boolean(announcement.href || announcement.onClick);
    const pillStyle: React.CSSProperties = {
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      padding: "5px 12px 5px 6px",
      maxWidth: "100%",
      fontFamily: "var(--mc-font-pixel)",
      fontSize: 12,
      fontWeight: 700,
      textDecoration: "none",
      color: "var(--mc-text-secondary)",
      background: "var(--mc-card-bg)",
      border: "2px solid var(--mc-card-border-mid)",
      boxShadow: "var(--mc-shadow-sm)",
      clipPath: CHAMFER_SM,
      cursor: isInteractive ? "pointer" : "default",
    };

    const inner = (
      <>
        {announcement.badge && (
          <span
            style={{
              padding: "2px 7px",
              fontSize: 10,
              fontWeight: 900,
              letterSpacing: "0.06em",
              color: "var(--mc-text-on-accent)",
              background: "var(--mc-accent)",
              border: "1px solid var(--mc-plaque-border)",
              flexShrink: 0,
            }}
          >
            {announcement.badge}
          </span>
        )}
        <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
          {announcement.label}
        </span>
        {isInteractive && (
          <PixelIcon name="chevron-right" size={12} color="var(--mc-accent)" />
        )}
      </>
    );

    if (announcement.href) {
      return (
        <a
          href={announcement.href}
          className="mc-focusable"
          style={pillStyle}
          onMouseEnter={() => playSound("hover")}
          onClick={() => {
            playSound("click");
            announcement.onClick?.();
          }}
        >
          {inner}
        </a>
      );
    }

    if (announcement.onClick) {
      return (
        <button
          type="button"
          className="mc-focusable"
          style={pillStyle}
          onMouseEnter={() => playSound("hover")}
          onClick={() => {
            playSound("click");
            announcement.onClick?.();
          }}
        >
          {inner}
        </button>
      );
    }

    return <div style={pillStyle}>{inner}</div>;
  };

  const renderTitle = () => {
    const headingStyle: React.CSSProperties = {
      margin: 0,
      fontSize: "clamp(32px, 5vw, 58px)",
      fontWeight: 900,
      lineHeight: 1.15,
      letterSpacing: "-0.02em",
      color: "var(--mc-text-primary)",
      textShadow: "var(--mc-text-shadow-lg)",
      maxWidth: isSplit ? undefined : 880,
    };

    if (titleSegments && titleSegments.length > 0) {
      return (
        <h1 style={headingStyle}>
          {isLight ? (
            titleSegments.map((seg, idx) =>
              seg.highlight ? (
                <span
                  key={idx}
                  style={{
                    color: LIGHT_HIGHLIGHT_MAP[seg.color ?? "gold"],
                    fontWeight: 900,
                    textDecoration: "underline",
                    textDecorationColor: "var(--mc-accent-glow)",
                    textDecorationThickness: 4,
                    textUnderlineOffset: 6,
                  }}
                >
                  {seg.text}
                </span>
              ) : (
                <React.Fragment key={idx}>{seg.text}</React.Fragment>
              )
            )
          ) : (
            <HighlightText segments={titleSegments} />
          )}
        </h1>
      );
    }

    if (!title) return null;
    return <h1 style={headingStyle}>{title}</h1>;
  };

  const copyColumn = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: isSplit ? "flex-start" : "center",
        textAlign: isSplit ? "left" : "center",
        gap: 20,
      }}
    >
      {announcement && renderAnnouncement()}

      {eyebrow && (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontSize: 12,
            fontWeight: 800,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "var(--mc-accent)",
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 8,
              height: 8,
              background: "var(--mc-accent)",
              transform: "rotate(45deg)",
              display: "inline-block",
            }}
          />
          <span>{eyebrow}</span>
        </div>
      )}

      {renderTitle()}

      {subtitle && (
        <p
          style={{
            margin: 0,
            maxWidth: isSplit ? 580 : 680,
            fontSize: "clamp(15px, 1.8vw, 18px)",
            lineHeight: 1.72,
            color: "var(--mc-text-secondary)",
          }}
        >
          {subtitle}
        </p>
      )}

      {(primaryCta || secondaryCta) && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: isSplit ? "flex-start" : "center",
            gap: 14,
            marginTop: 4,
          }}
        >
          {primaryCta && renderCta(primaryCta, "primary")}
          {secondaryCta && renderCta(secondaryCta, "secondary")}
        </div>
      )}
    </div>
  );

  return (
    <>
      <style
        data-mc-site-style="hero"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: HERO_RESPONSIVE_CSS }}
      />
      <section
        className={className}
        style={{
          position: "relative",
          width: "100%",
          overflow: "hidden",
          padding: "clamp(48px, 7vw, 96px) 20px clamp(40px, 6vw, 80px)",
          backgroundImage:
            "radial-gradient(circle at 50% 0%, var(--mc-accent-glow) 0%, transparent 58%), linear-gradient(to right, var(--mc-divider) 1px, transparent 1px), linear-gradient(to bottom, var(--mc-divider) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 40px 40px, 40px 40px",
          borderBottom: "3px solid var(--mc-card-border-outer)",
          ...style,
        }}
      >
        <div
          style={{
            position: "relative",
            zIndex: 1,
            maxWidth,
            margin: "0 auto",
            display: "flex",
            flexDirection: "column",
            gap: 44,
          }}
        >
          {isSplit ? (
            <div className="mc-hero-split-grid">
              {copyColumn}
              <div style={{ minWidth: 0 }}>{visual}</div>
            </div>
          ) : (
            <>
              {copyColumn}
              {visual && <div style={{ width: "100%" }}>{visual}</div>}
            </>
          )}

          {metrics && metrics.length > 0 && (
            <div
              className="mc-hero-metrics"
              style={{
                paddingTop: 28,
                borderTop: "2px solid var(--mc-divider)",
              }}
            >
              {metrics.map((metric, idx) => (
                <div
                  key={`${metric.label}-${idx}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: isSplit ? "flex-start" : "center",
                    gap: 4,
                    padding: "14px 16px",
                    background: "var(--mc-card-bg)",
                    border: "2px solid var(--mc-card-border-mid)",
                    boxShadow: "var(--mc-shadow-sm)",
                    clipPath: CHAMFER_SM,
                  }}
                >
                  <span
                    style={{
                      fontFamily: "var(--mc-font-numeral)",
                      fontSize: "clamp(22px, 2.8vw, 30px)",
                      fontWeight: 900,
                      lineHeight: 1.1,
                      color: metric.accent ?? "var(--mc-accent)",
                      textShadow: "var(--mc-text-shadow-sm)",
                    }}
                  >
                    {metric.value}
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: "var(--mc-text-muted)",
                    }}
                  >
                    {metric.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
};
