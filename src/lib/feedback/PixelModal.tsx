import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PixelIcon, useMcPortalHost, useMcUi } from "../core";
import type { BuiltInIconName, McBaseProps, SurfaceMode } from "../core";
import { CornerRivets, MarqueeBorderOverlay, chamferClip, getSurfacePalette } from "./shared";

export interface PixelModalProps extends McBaseProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: BuiltInIconName;
  mode?: SurfaceMode;
  size?: "sm" | "md" | "lg";
  footer?: React.ReactNode;
  closeOnBackdrop?: boolean;
  closeOnEsc?: boolean;
  showCloseButton?: boolean;
  children?: React.ReactNode;
}

const MAX_WIDTHS = {
  sm: 400,
  md: 540,
  lg: 720,
};

export const PixelModal: React.FC<PixelModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  icon,
  mode = "gilded",
  size = "md",
  footer,
  closeOnBackdrop = true,
  closeOnEsc = true,
  showCloseButton = true,
  className,
  style,
  children,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const portalHost = useMcPortalHost();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const prevOpenRef = useRef(false);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const [entered, setEntered] = useState(false);

  // Audio feedback + focus restoration
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      lastFocusedRef.current = document.activeElement as HTMLElement | null;
      playSound(mode === "hidden" ? "hidden_portal" : "quest_pop");
      if (reducedMotion) {
        setEntered(true);
      } else {
        setEntered(false);
        const raf = requestAnimationFrame(() => setEntered(true));
        window.setTimeout(() => dialogRef.current?.focus(), 20);
        prevOpenRef.current = true;
        return () => cancelAnimationFrame(raf);
      }
      window.setTimeout(() => dialogRef.current?.focus(), 20);
    } else if (!open && prevOpenRef.current) {
      playSound("click");
      setEntered(false);
      lastFocusedRef.current?.focus?.();
    }
    prevOpenRef.current = open;
  }, [open, mode, playSound, reducedMotion]);

  // Body scroll lock & ESC key listener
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
  const isHidden = mode === "hidden";

  const modalNode = (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      {/* Backdrop scrim */}
      <div
        aria-hidden="true"
        onClick={closeOnBackdrop ? onClose : undefined}
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(6, 10, 12, 0.72)",
          backdropFilter: "blur(3px)",
          WebkitBackdropFilter: "blur(3px)",
          opacity: entered ? 1 : 0,
          transition: reducedMotion ? "none" : "opacity 180ms ease",
        }}
      />

      {/* Dialog shell */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={className}
        style={{
          position: "relative",
          width: "100%",
          maxWidth: MAX_WIDTHS[size],
          maxHeight: "calc(100vh - 36px)",
          display: "flex",
          flexDirection: "column",
          outline: "none",
          opacity: entered ? 1 : 0,
          transform: entered ? "scale(1) translateY(0)" : "scale(0.86) translateY(14px)",
          transition: reducedMotion
            ? "none"
            : "transform 260ms cubic-bezier(0.22, 1.38, 0.36, 1), opacity 180ms ease",
          filter: `drop-shadow(0 18px 34px rgba(0,0,0,0.72)) drop-shadow(0 0 18px ${palette.glow})`,
          ...style,
        }}
      >
        <div
          style={{
            position: "relative",
            padding: 3,
            background: palette.outerBg,
            clipPath: chamferClip(12),
            display: "flex",
            flexDirection: "column",
            maxHeight: "100%",
          }}
        >
          <div
            style={{
              position: "relative",
              padding: 2,
              background: palette.innerBorder,
              clipPath: chamferClip(10),
              display: "flex",
              flexDirection: "column",
              maxHeight: "100%",
            }}
          >
            <div
              style={{
                position: "relative",
                display: "flex",
                flexDirection: "column",
                maxHeight: "100%",
                background: palette.bg,
                clipPath: chamferClip(9),
                overflow: "hidden",
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "16px 20px",
                  borderBottom: `2px solid ${palette.midBorder}`,
                  background: "rgba(0,0,0,0.22)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                  {icon && (
                    <PixelIcon
                      name={icon}
                      size={28}
                      color={palette.accent}
                      style={{ filter: "drop-shadow(0 2px 0 rgba(0,0,0,0.7))" }}
                    />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <h2
                      id={titleId}
                      style={{
                        margin: 0,
                        fontSize: 18,
                        fontWeight: 900,
                        color: palette.accent,
                        textShadow: "2px 2px 0 #0A1011",
                        lineHeight: 1.3,
                      }}
                    >
                      {title}
                    </h2>
                    {subtitle && (
                      <div
                        style={{
                          marginTop: 2,
                          fontSize: 12.5,
                          color: "var(--mc-text-muted, #9CB3AE)",
                        }}
                      >
                        {subtitle}
                      </div>
                    )}
                  </div>
                </div>

                {showCloseButton && (
                  <button
                    type="button"
                    aria-label="关闭弹窗"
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
                )}
              </div>

              {/* Scrollable body */}
              <div
                style={{
                  padding: "18px 20px",
                  overflowY: "auto",
                  fontSize: 14.5,
                  lineHeight: 1.65,
                  color: "var(--mc-text-secondary, #D3E0DC)",
                }}
              >
                {children}
              </div>

              {/* Optional footer */}
              {footer && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-end",
                    gap: 10,
                    padding: "12px 20px 16px",
                    borderTop: `2px solid ${palette.midBorder}`,
                    background: "rgba(0,0,0,0.22)",
                    flexWrap: "wrap",
                  }}
                >
                  {footer}
                </div>
              )}

              <CornerRivets
                colorHi={palette.rivetHi}
                colorLo={palette.rivetLo}
                offset={7}
                size={4}
              />
            </div>
          </div>
        </div>

        {isHidden && (
          <MarqueeBorderOverlay
            variant="hidden"
            inset={-3}
            radius={6}
            strokeWidth={3}
            animated={!reducedMotion}
          />
        )}
      </div>
    </div>
  );

  return portalHost ? createPortal(modalNode, portalHost) : modalNode;
};
