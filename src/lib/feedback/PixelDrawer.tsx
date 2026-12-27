import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PixelIcon, useMcPortalHost, useMcUi } from "../core";
import type { McBaseProps, SurfaceMode } from "../core";
import { chamferClip, getSurfacePalette } from "./shared";

export interface PixelDrawerProps extends McBaseProps {
  side?: "left" | "right";
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  width?: number | string;
  mode?: SurfaceMode;
  footer?: React.ReactNode;
  closeOnBackdrop?: boolean;
  closeOnEsc?: boolean;
  children?: React.ReactNode;
}

export const PixelDrawer: React.FC<PixelDrawerProps> = ({
  side = "right",
  open,
  onClose,
  title,
  subtitle,
  width = 380,
  mode = "standard",
  footer,
  closeOnBackdrop = true,
  closeOnEsc = true,
  className,
  style,
  children,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const portalHost = useMcPortalHost();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const prevOpenRef = useRef(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (open && !prevOpenRef.current) {
      playSound("cloud_whoosh");
      if (reducedMotion) {
        setEntered(true);
      } else {
        setEntered(false);
        const raf = requestAnimationFrame(() => setEntered(true));
        window.setTimeout(() => panelRef.current?.focus(), 20);
        prevOpenRef.current = true;
        return () => cancelAnimationFrame(raf);
      }
      window.setTimeout(() => panelRef.current?.focus(), 20);
    } else if (!open && prevOpenRef.current) {
      playSound("click");
      setEntered(false);
    }
    prevOpenRef.current = open;
  }, [open, playSound, reducedMotion]);

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (closeOnEsc && e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, closeOnEsc, onClose]);

  if (!open) return null;

  const palette = getSurfacePalette(mode);
  const closedTransform = side === "left" ? "translateX(-100%)" : "translateX(100%)";

  const drawerNode = (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9050,
        display: "flex",
        justifyContent: side === "left" ? "flex-start" : "flex-end",
      }}
    >
      {/* Scrim backdrop */}
      <div
        aria-hidden="true"
        onClick={closeOnBackdrop ? onClose : undefined}
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(6, 10, 12, 0.64)",
          backdropFilter: "blur(3px)",
          WebkitBackdropFilter: "blur(3px)",
          opacity: entered ? 1 : 0,
          transition: reducedMotion ? "none" : "opacity 220ms ease",
        }}
      />

      {/* Slide-in panel */}
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={className}
        style={{
          position: "relative",
          width: typeof width === "number" ? `min(${width}px, 92vw)` : width,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          outline: "none",
          background: palette.bg,
          borderLeft: side === "right" ? `4px solid ${palette.outerBg}` : "none",
          borderRight: side === "left" ? `4px solid ${palette.outerBg}` : "none",
          boxShadow:
            side === "right"
              ? `inset 3px 0 0 ${palette.innerBorder}, inset 6px 0 0 ${palette.midBorder}, -12px 0 32px rgba(0,0,0,0.62)`
              : `inset -3px 0 0 ${palette.innerBorder}, inset -6px 0 0 ${palette.midBorder}, 12px 0 32px rgba(0,0,0,0.62)`,
          transform: entered ? "translateX(0)" : closedTransform,
          transition: reducedMotion
            ? "none"
            : "transform 280ms cubic-bezier(0.22, 1.08, 0.36, 1)",
          ...style,
        }}
      >
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "18px 20px",
            borderBottom: `2px solid ${palette.midBorder}`,
            background: "rgba(0,0,0,0.24)",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h2
              id={titleId}
              style={{
                margin: 0,
                fontSize: 17,
                fontWeight: 900,
                color: palette.accent,
                textShadow: "2px 2px 0 #0A1011",
              }}
            >
              {title}
            </h2>
            {subtitle && (
              <div
                style={{
                  marginTop: 2,
                  fontSize: 12,
                  color: "var(--mc-text-muted, #9CB3AE)",
                }}
              >
                {subtitle}
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label="关闭抽屉"
            onClick={onClose}
            className="mc-focusable"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 32,
              height: 32,
              padding: 0,
              color: "var(--mc-text-primary, #F4F9F7)",
              background: "linear-gradient(180deg, #4B6262 0%, #314242 100%)",
              border: "2px solid #0C100D",
              boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.3), 2px 2px 0 #0C100D",
              clipPath: chamferClip(4),
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <PixelIcon name="close" size={14} color="currentColor" />
          </button>
        </header>

        <div
          style={{
            flex: 1,
            padding: "18px 20px",
            overflowY: "auto",
            color: "var(--mc-text-secondary, #D3E0DC)",
            fontSize: 14,
            lineHeight: 1.62,
          }}
        >
          {children}
        </div>

        {footer && (
          <footer
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: 10,
              padding: "14px 20px",
              borderTop: `2px solid ${palette.midBorder}`,
              background: "rgba(0,0,0,0.24)",
            }}
          >
            {footer}
          </footer>
        )}
      </aside>
    </div>
  );

  return portalHost ? createPortal(drawerNode, portalHost) : drawerNode;
};
