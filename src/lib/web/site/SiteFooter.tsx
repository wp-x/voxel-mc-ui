import React from "react";
import { PixelIcon, useMcUi } from "../../core";
import type { CustomIconName, McBaseProps } from "../../core";
import { CHAMFER_SM, PixelArrowUpGlyph, PixelExternalGlyph } from "./siteUtils";

export interface SiteFooterLink {
  label: string;
  href?: string;
  onClick?: () => void;
  external?: boolean;
}

export interface SiteFooterColumn {
  title: string;
  links: SiteFooterLink[];
}

export interface SiteFooterSocialLink {
  label: string;
  icon: CustomIconName;
  href?: string;
  onClick?: () => void;
}

export interface SiteFooterProps extends McBaseProps {
  brand: React.ReactNode;
  tagline?: React.ReactNode;
  columns: SiteFooterColumn[];
  socialLinks?: SiteFooterSocialLink[];
  statusText?: string;
  copyright: React.ReactNode;
  showBackToTop?: boolean;
  maxWidth?: number | string;
}

const FOOTER_RESPONSIVE_CSS = `
.mc-site-footer-grid {
  display: grid;
  grid-template-columns: minmax(220px, 1.4fr) repeat(auto-fit, minmax(140px, 1fr));
  gap: 32px;
}
.mc-site-footer-link:hover {
  color: var(--mc-accent);
}
@media (max-width: 720px) {
  .mc-site-footer-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px;
  }
  .mc-site-footer-brand {
    grid-column: span 2;
  }
}
`;

export const SiteFooter: React.FC<SiteFooterProps> = ({
  brand,
  tagline,
  columns,
  socialLinks,
  statusText,
  copyright,
  showBackToTop = true,
  maxWidth = 1240,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();

  const handleBackToTop = () => {
    playSound("click");
    if (typeof window !== "undefined") {
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
  };

  return (
    <>
      <style
        data-mc-site-style="footer"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: FOOTER_RESPONSIVE_CSS }}
      />
      <footer
        className={className}
        style={{
          width: "100%",
          background: "var(--mc-bg-elevated)",
          borderTop: "3px solid var(--mc-card-border-outer)",
          boxShadow: "inset 0 2px 0 var(--mc-divider)",
          color: "var(--mc-text-secondary)",
          ...style,
        }}
      >
        <div
          style={{
            maxWidth,
            margin: "0 auto",
            padding: "48px 20px 28px",
            display: "flex",
            flexDirection: "column",
            gap: 36,
          }}
        >
          <div className="mc-site-footer-grid">
            {/* Brand column */}
            <div
              className="mc-site-footer-brand"
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
            >
              <div
                style={{
                  color: "var(--mc-text-primary)",
                  fontWeight: 900,
                }}
              >
                {brand}
              </div>

              {tagline && (
                <p
                  style={{
                    margin: 0,
                    maxWidth: 300,
                    fontSize: 13,
                    lineHeight: 1.65,
                    color: "var(--mc-text-muted)",
                  }}
                >
                  {tagline}
                </p>
              )}

              {statusText && (
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    width: "fit-content",
                    padding: "4px 10px",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "var(--mc-green)",
                    background: "var(--mc-surface-muted)",
                    border: "1px solid var(--mc-divider)",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 7,
                      height: 7,
                      background: "var(--mc-green)",
                      boxShadow: "0 0 6px var(--mc-green)",
                      flexShrink: 0,
                    }}
                  />
                  <span>{statusText}</span>
                </div>
              )}

              {socialLinks && socialLinks.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                  {socialLinks.map((social, idx) => {
                    const socialStyle: React.CSSProperties = {
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 34,
                      height: 34,
                      padding: 0,
                      color: "var(--mc-text-primary)",
                      background: "var(--mc-surface-muted)",
                      border: "2px solid var(--mc-divider)",
                      clipPath: CHAMFER_SM,
                      cursor: "pointer",
                      textDecoration: "none",
                    };

                    if (social.href) {
                      return (
                        <a
                          key={`${social.label}-${idx}`}
                          href={social.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={social.label}
                          title={social.label}
                          className="mc-focusable"
                          style={socialStyle}
                          onMouseEnter={() => playSound("hover")}
                          onClick={() => {
                            playSound("click");
                            social.onClick?.();
                          }}
                        >
                          <PixelIcon name={social.icon} size={16} color="currentColor" />
                        </a>
                      );
                    }

                    return (
                      <button
                        key={`${social.label}-${idx}`}
                        type="button"
                        aria-label={social.label}
                        title={social.label}
                        className="mc-focusable"
                        style={socialStyle}
                        onMouseEnter={() => playSound("hover")}
                        onClick={() => {
                          playSound("click");
                          social.onClick?.();
                        }}
                      >
                        <PixelIcon name={social.icon} size={16} color="currentColor" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Link columns */}
            {columns.map((col, colIdx) => (
              <div
                key={`${col.title}-${colIdx}`}
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <h3
                  style={{
                    margin: 0,
                    fontSize: 13,
                    fontWeight: 900,
                    letterSpacing: "0.06em",
                    color: "var(--mc-text-primary)",
                  }}
                >
                  {col.title}
                </h3>
                <ul
                  style={{
                    listStyle: "none",
                    margin: 0,
                    padding: 0,
                    display: "flex",
                    flexDirection: "column",
                    gap: 9,
                  }}
                >
                  {col.links.map((link, linkIdx) => {
                    const linkStyle: React.CSSProperties = {
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      padding: 0,
                      fontFamily: "var(--mc-font-pixel)",
                      fontSize: 13,
                      color: "var(--mc-text-muted)",
                      background: "transparent",
                      border: "none",
                      textDecoration: "none",
                      cursor: "pointer",
                      textAlign: "left",
                      transition: reducedMotion ? "none" : "color 120ms ease",
                    };

                    if (link.href) {
                      return (
                        <li key={`${link.label}-${linkIdx}`}>
                          <a
                            href={link.href}
                            target={link.external ? "_blank" : undefined}
                            rel={link.external ? "noopener noreferrer" : undefined}
                            className="mc-site-footer-link mc-focusable"
                            style={linkStyle}
                            onClick={() => {
                              playSound("click");
                              link.onClick?.();
                            }}
                          >
                            <span>{link.label}</span>
                            {link.external && (
                              <PixelExternalGlyph size={11} color="var(--mc-text-muted)" />
                            )}
                          </a>
                        </li>
                      );
                    }

                    return (
                      <li key={`${link.label}-${linkIdx}`}>
                        <button
                          type="button"
                          className="mc-site-footer-link mc-focusable"
                          style={linkStyle}
                          onClick={() => {
                            playSound("click");
                            link.onClick?.();
                          }}
                        >
                          <span>{link.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          {/* Bottom bar */}
          <div
            style={{
              paddingTop: 20,
              borderTop: "2px solid var(--mc-divider)",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              fontSize: 12,
              color: "var(--mc-text-muted)",
            }}
          >
            <div>{copyright}</div>

            {showBackToTop && (
              <button
                type="button"
                aria-label="返回顶部"
                className="mc-focusable"
                onClick={handleBackToTop}
                onMouseEnter={() => playSound("hover")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--mc-text-primary)",
                  background: "var(--mc-surface-muted)",
                  border: "2px solid var(--mc-divider)",
                  clipPath: CHAMFER_SM,
                  cursor: "pointer",
                }}
              >
                <PixelArrowUpGlyph size={12} color="var(--mc-accent)" />
                <span>返回顶部</span>
              </button>
            )}
          </div>
        </div>
      </footer>
    </>
  );
};
