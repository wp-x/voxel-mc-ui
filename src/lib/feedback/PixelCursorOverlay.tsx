import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MC_ICON_PATHS, useMcPortalHost, useMcUi } from "../core";

export interface PixelCursorOverlayProps {
  /** Override provider's `pixelCursorEnabled` state. Omit to follow `useMcUi().pixelCursorEnabled`. */
  enabled?: boolean;
  size?: number;
}

interface ClickRipple {
  id: number;
  x: number;
  y: number;
}

function isTouchPrimaryDevice(): boolean {
  if (typeof window === "undefined") return true;
  if (window.matchMedia?.("(pointer: coarse)").matches) return true;
  if (window.matchMedia?.("(hover: none)").matches) return true;
  return false;
}

function isInteractiveElement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="option"], [role="switch"], [role="slider"], [tabindex]:not([tabindex="-1"])'
    )
  );
}

export const PixelCursorOverlay: React.FC<PixelCursorOverlayProps> = ({
  enabled,
  size = 28,
}) => {
  const { pixelCursorEnabled, reducedMotion, resolveAsset } = useMcUi();
  const portalHost = useMcPortalHost();
  const active = enabled !== undefined ? enabled : pixelCursorEnabled;

  const [isTouch, setIsTouch] = useState(false);
  const [pointerSeen, setPointerSeen] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [hoverInteractive, setHoverInteractive] = useState(false);
  const [ripples, setRipples] = useState<ClickRipple[]>([]);

  const cursorRef = useRef<HTMLDivElement>(null);
  const posRef = useRef({ x: -100, y: -100 });
  const rippleIdRef = useRef(0);

  // Calibrated arrow tip hotspot inside 128x128 pixel_cursor.png
  const tipOffset = Math.round((16 / 128) * size);

  useEffect(() => {
    setIsTouch(isTouchPrimaryDevice());
  }, []);

  useEffect(() => {
    if (!active || isTouch || typeof window === "undefined") return;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      posRef.current = { x: e.clientX, y: e.clientY };
      if (!pointerSeen) setPointerSeen(true);
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${e.clientX - tipOffset}px, ${
          e.clientY - tipOffset
        }px, 0)`;
      }
      setHoverInteractive(isInteractiveElement(e.target));
    };

    const handleDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      setPressed(true);
      if (!reducedMotion) {
        rippleIdRef.current += 1;
        const id = rippleIdRef.current;
        setRipples((prev) => [...prev.slice(-5), { id, x: e.clientX, y: e.clientY }]);
        window.setTimeout(() => {
          setRipples((prev) => prev.filter((r) => r.id !== id));
        }, 420);
      }
    };

    const handleUp = () => setPressed(false);
    const handleLeave = () => setPointerSeen(false);

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerdown", handleDown, { passive: true });
    window.addEventListener("pointerup", handleUp, { passive: true });
    document.addEventListener("mouseleave", handleLeave);

    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerdown", handleDown);
      window.removeEventListener("pointerup", handleUp);
      document.removeEventListener("mouseleave", handleLeave);
    };
  }, [active, isTouch, pointerSeen, reducedMotion, tipOffset]);

  if (!active || isTouch || !portalHost) {
    return null;
  }

  const cursorTransform = pressed
    ? "scale(0.84) rotate(-8deg)"
    : hoverInteractive
      ? "scale(1.06) rotate(-4deg)"
      : "scale(1)";

  const overlay = (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: 99999,
        overflow: "hidden",
      }}
    >
      {/* Golden expanding click ripple rings */}
      {ripples.map((r) => (
        <span
          key={r.id}
          style={{
            position: "fixed",
            left: r.x - 16,
            top: r.y - 16,
            width: 32,
            height: 32,
            borderRadius: "50%",
            border: "3px solid #FFD54F",
            boxShadow: "0 0 12px rgba(255, 213, 79, 0.72), inset 0 0 8px rgba(255, 240, 153, 0.5)",
            animation: "mc-ripple-expand 400ms ease-out forwards",
            pointerEvents: "none",
          }}
        />
      ))}

      {/* Crisp pixel arrow cursor sprite aligned precisely at tip hotspot */}
      <div
        ref={cursorRef}
        style={{
          position: "fixed",
          left: 0,
          top: 0,
          width: size,
          height: size,
          opacity: pointerSeen ? 1 : 0,
          transform: `translate3d(${posRef.current.x - tipOffset}px, ${
            posRef.current.y - tipOffset
          }px, 0)`,
          willChange: "transform",
          pointerEvents: "none",
        }}
      >
        <img
          src={resolveAsset(MC_ICON_PATHS.pixel_cursor)}
          alt=""
          className="mc-pixelated"
          draggable={false}
          style={{
            width: size,
            height: size,
            display: "block",
            transformOrigin: `${tipOffset}px ${tipOffset}px`,
            transform: cursorTransform,
            filter: hoverInteractive
              ? "drop-shadow(0 0 5px rgba(255, 213, 79, 0.9)) drop-shadow(1px 2px 0 rgba(0,0,0,0.85))"
              : "drop-shadow(1px 2px 0 rgba(0,0,0,0.85))",
            transition: reducedMotion ? "none" : "transform 80ms ease, filter 120ms ease",
          }}
        />
      </div>
    </div>
  );

  return createPortal(overlay, portalHost);
};
