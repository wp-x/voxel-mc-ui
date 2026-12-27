import React, { useState } from "react";
import { PixelIcon, useMcUi } from "../../core";
import type { CustomIconName, McBaseProps } from "../../core";
import { PixelDrawer } from "../../feedback/PixelDrawer";
import { McThemeToggle } from "./McThemeToggle";
import {
  CHAMFER_SM,
  PixelExternalGlyph,
  PixelMenuGlyph,
  useIsLightTheme,
} from "./siteUtils";

export interface SiteNavLink {
  label: string;
  href?: string;
  onClick?: () => void;
  active?: boolean;
  badge?: string;
  external?: boolean;
  icon?: CustomIconName;
}

export interface SiteNavbarCta {
  label: string;
  onClick?: () => void;
  href?: string;
  icon?: CustomIconName;
}

export interface SiteNavbarProps extends McBaseProps {
  brand: React.ReactNode;
  links: SiteNavLink[];
  sticky?: boolean;
  showSearch?: boolean;
  onSearchClick?: () => void;
  searchLabel?: string;
  showThemeToggle?: boolean;
  themeToggleMode?: "day-night" | "picker";
  actions?: React.ReactNode;
  cta?: SiteNavbarCta;
  maxWidth?: number | string;
  drawerTitle?: React.ReactNode;
}

const NAV_RESPONSIVE_CSS = `
.mc-site-nav-desktop { display: flex; align-items: center; gap: 6px; }
.mc-site-nav-desktop-actions { display: flex; align-items: center; gap: 8px; }
.mc-site-nav-mobile-toggle { display: none; }
.mc-site-nav-link:hover {
  background: var(--mc-surface-muted);
  color: var(--mc-text-primary);
}
@media (max-width: 859px) {
  .mc-site-nav-desktop { display: none; }
  .mc-site-nav-desktop-cta { display: none; }
  .mc-site-nav-mobile-toggle { display: inline-flex; }
}
`;

export const SiteNavbar: React.FC<SiteNavbarProps> = ({
  brand,
  links,
  sticky = true,
  showSearch = false,
  onSearchClick,
  searchLabel = "搜索",
  showThemeToggle = true,
  themeToggleMode = "day-night",
  actions,
  cta,
  maxWidth = 1240,
  drawerTitle = "导航菜单",
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const isLight = useIsLightTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const renderCtaButton = (fullWidth = false, closeDrawer = false) => {
    if (!cta) return null;
    const ctaStyle: React.CSSProperties = {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      width: fullWidth ? "100%" : undefined,
      height: fullWidth ? 44 : 38,
      padding: "0 16px",
      fontFamily: "var(--mc-font-pixel)",
      fontSize: 13,
      fontWeight: 800,
      textDecoration: "none",
      color: "var(--mc-text-on-accent)",
      background: isLight
        ? "linear-gradient(180deg, var(--mc-accent) 0%, var(--mc-accent) 100%)"
        : "linear-gradient(180deg, #ffe070 0%, var(--mc-accent) 100%)",
      border: "2px solid var(--mc-plaque-border)",
      boxShadow:
        "inset 2px 2px 0 rgba(255,255,255,0.38), inset -2px -2px 0 rgba(0,0,0,0.22), var(--mc-shadow-sm)",
      clipPath: CHAMFER_SM,
      cursor: "pointer",
      whiteSpace: "nowrap",
      transition: reducedMotion ? "none" : "transform 90ms ease, filter 120ms ease",
    };

    const inner = (
      <>
        {cta.icon && (
          <PixelIcon name={cta.icon} size={15} color="var(--mc-text-on-accent)" />
        )}
        <span>{cta.label}</span>
      </>
    );

    if (cta.href) {
      return (
        <a
          href={cta.href}
          className="mc-focusable"
          style={ctaStyle}
          onClick={() => {
            playSound("click");
            cta.onClick?.();
            if (closeDrawer) setDrawerOpen(false);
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
        onClick={() => {
          playSound("click");
          cta.onClick?.();
          if (closeDrawer) setDrawerOpen(false);
        }}
      >
        {inner}
      </button>
    );
  };

  const renderDesktopLink = (link: SiteNavLink, idx: number) => {
    const linkStyle: React.CSSProperties = {
      position: "relative",
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      padding: "8px 12px",
      fontFamily: "var(--mc-font-pixel)",
      fontSize: 14,
      fontWeight: link.active ? 800 : 600,
      textDecoration: "none",
      color: link.active ? "var(--mc-accent)" : "var(--mc-text-secondary)",
      background: link.active ? "var(--mc-surface-muted)" : "transparent",
      border: "none",
      borderBottom: link.active ? "2px solid var(--mc-accent)" : "2px solid transparent",
      clipPath: CHAMFER_SM,
      cursor: "pointer",
      whiteSpace: "nowrap",
      transition: reducedMotion ? "none" : "color 120ms ease, background 120ms ease",
    };

    const content = (
      <>
        {link.icon && <PixelIcon name={link.icon} size={14} color="currentColor" />}
        <span>{link.label}</span>
        {link.badge && (
          <span
            style={{
              padding: "1px 5px",
              fontSize: 10,
              fontWeight: 800,
              color: "var(--mc-accent)",
              background: "var(--mc-surface-muted)",
              border: "1px solid var(--mc-accent-border)",
              lineHeight: 1.2,
            }}
          >
            {link.badge}
          </span>
        )}
        {link.external && <PixelExternalGlyph size={11} color="var(--mc-text-muted)" />}
      </>
    );

    if (link.href) {
      return (
        <a
          key={`${link.label}-${idx}`}
          href={link.href}
          target={link.external ? "_blank" : undefined}
          rel={link.external ? "noopener noreferrer" : undefined}
          aria-current={link.active ? "page" : undefined}
          className="mc-site-nav-link mc-focusable"
          style={linkStyle}
          onMouseEnter={() => playSound("hover")}
          onClick={() => {
            playSound("click");
            link.onClick?.();
          }}
        >
          {content}
        </a>
      );
    }

    return (
      <button
        key={`${link.label}-${idx}`}
        type="button"
        aria-current={link.active ? "page" : undefined}
        className="mc-site-nav-link mc-focusable"
        style={linkStyle}
        onMouseEnter={() => playSound("hover")}
        onClick={() => {
          playSound("click");
          link.onClick?.();
        }}
      >
        {content}
      </button>
    );
  };

  return (
    <>
      <style
        data-mc-site-style="navbar"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: NAV_RESPONSIVE_CSS }}
      />
      <header
        className={className}
        style={{
          position: sticky ? "sticky" : "relative",
          top: sticky ? 0 : undefined,
          zIndex: 1000,
          width: "100%",
          background: "var(--mc-bg-elevated)",
          borderBottom: "3px solid var(--mc-card-border-outer)",
          boxShadow: "inset 0 -2px 0 var(--mc-divider), var(--mc-shadow-sm)",
          ...style,
        }}
      >
        <nav
          aria-label="主导航"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            maxWidth,
            margin: "0 auto",
            padding: "10px 20px",
            minHeight: 64,
          }}
        >
          {/* Brand slot */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              flexShrink: 0,
              color: "var(--mc-text-primary)",
              fontWeight: 900,
            }}
          >
            {brand}
          </div>

          {/* Desktop horizontal links */}
          <div className="mc-site-nav-desktop">
            {links.map((link, idx) => renderDesktopLink(link, idx))}
          </div>

          {/* Right action cluster */}
          <div className="mc-site-nav-desktop-actions">
            {showSearch && (
              <button
                type="button"
                aria-label={searchLabel}
                className="mc-focusable"
                onMouseEnter={() => playSound("hover")}
                onClick={() => {
                  playSound("click");
                  onSearchClick?.();
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  height: 36,
                  padding: "0 11px",
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--mc-text-secondary)",
                  background: "var(--mc-input-bg)",
                  border: "2px solid var(--mc-plaque-border)",
                  boxShadow: "inset 2px 2px 0 var(--mc-surface-muted), var(--mc-shadow-sm)",
                  clipPath: CHAMFER_SM,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                <PixelIcon name="search" size={14} color="var(--mc-text-secondary)" />
                <span>{searchLabel}</span>
              </button>
            )}

            {showThemeToggle && (
              <McThemeToggle
                mode={themeToggleMode}
                size="sm"
                showLabel={themeToggleMode === "picker"}
              />
            )}

            {actions}

            <div className="mc-site-nav-desktop-cta">{renderCtaButton(false, false)}</div>

            {/* Mobile hamburger button */}
            <button
              type="button"
              aria-label="打开导航菜单"
              aria-expanded={drawerOpen}
              className="mc-site-nav-mobile-toggle mc-focusable"
              onClick={() => {
                playSound("click");
                setDrawerOpen(true);
              }}
              style={{
                alignItems: "center",
                justifyContent: "center",
                width: 38,
                height: 38,
                padding: 0,
                color: "var(--mc-text-primary)",
                background:
                  "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-bot) 100%)",
                border: "2px solid var(--mc-plaque-border)",
                boxShadow:
                  "inset 2px 2px 0 var(--mc-plaque-bevel-light), inset -2px -2px 0 var(--mc-plaque-bevel-dark), var(--mc-shadow-sm)",
                clipPath: CHAMFER_SM,
                cursor: "pointer",
              }}
            >
              <PixelMenuGlyph size={18} color="currentColor" />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Slide-In Drawer */}
      <PixelDrawer
        side="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={
          <span
            style={{
              color: "var(--mc-text-primary)",
              textShadow: "var(--mc-text-shadow-sm)",
            }}
          >
            {drawerTitle}
          </span>
        }
        width={320}
        style={{
          background: "var(--mc-bg-elevated)",
          color: "var(--mc-text-primary)",
          borderLeft: "4px solid var(--mc-card-border-outer)",
          boxShadow:
            "inset 3px 0 0 var(--mc-card-border-inner), inset 5px 0 0 var(--mc-card-border-mid), var(--mc-shadow-lg)",
        }}
        footer={
          <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
            {renderCtaButton(true, true)}
          </div>
        }
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {links.map((link, idx) => {
            const itemStyle: React.CSSProperties = {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              width: "100%",
              padding: "12px 14px",
              fontFamily: "var(--mc-font-pixel)",
              fontSize: 15,
              fontWeight: link.active ? 800 : 600,
              textAlign: "left",
              textDecoration: "none",
              color: link.active ? "var(--mc-accent)" : "var(--mc-text-primary)",
              background: link.active ? "var(--mc-surface-muted)" : "var(--mc-bg-canvas)",
              border: link.active
                ? "2px solid var(--mc-accent-border)"
                : "2px solid var(--mc-divider)",
              clipPath: CHAMFER_SM,
              cursor: "pointer",
            };

            const content = (
              <>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
                  {link.icon && <PixelIcon name={link.icon} size={16} color="currentColor" />}
                  <span>{link.label}</span>
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  {link.badge && (
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        padding: "2px 6px",
                        color: "var(--mc-accent)",
                        border: "1px solid var(--mc-accent-border)",
                      }}
                    >
                      {link.badge}
                    </span>
                  )}
                  <PixelIcon name="chevron-right" size={14} color="var(--mc-text-muted)" />
                </span>
              </>
            );

            if (link.href) {
              return (
                <a
                  key={`drawer-${link.label}-${idx}`}
                  href={link.href}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                  className="mc-focusable"
                  style={itemStyle}
                  onClick={() => {
                    playSound("click");
                    link.onClick?.();
                    setDrawerOpen(false);
                  }}
                >
                  {content}
                </a>
              );
            }

            return (
              <button
                key={`drawer-${link.label}-${idx}`}
                type="button"
                className="mc-focusable"
                style={itemStyle}
                onClick={() => {
                  playSound("click");
                  link.onClick?.();
                  setDrawerOpen(false);
                }}
              >
                {content}
              </button>
            );
          })}

          {showSearch && (
            <button
              type="button"
              className="mc-focusable"
              onClick={() => {
                playSound("click");
                setDrawerOpen(false);
                onSearchClick?.();
              }}
              style={{
                marginTop: 8,
                display: "flex",
                alignItems: "center",
                gap: 8,
                width: "100%",
                padding: "11px 14px",
                fontFamily: "var(--mc-font-pixel)",
                fontSize: 14,
                fontWeight: 700,
                color: "var(--mc-text-secondary)",
                background: "var(--mc-input-bg)",
                border: "2px solid var(--mc-plaque-border)",
                clipPath: CHAMFER_SM,
                cursor: "pointer",
              }}
            >
              <PixelIcon name="search" size={15} color="var(--mc-text-secondary)" />
              <span>{searchLabel}</span>
            </button>
          )}

          {showThemeToggle && (
            <div
              style={{
                marginTop: 10,
                paddingTop: 12,
                borderTop: "2px solid var(--mc-divider)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--mc-text-secondary)" }}>
                外观主题
              </span>
              <McThemeToggle mode={themeToggleMode} size="sm" showLabel align="right" />
            </div>
          )}
        </div>
      </PixelDrawer>
    </>
  );
};
