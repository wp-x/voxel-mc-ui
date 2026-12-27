import React, { useId, useRef, useState } from "react";
import { useMcUi } from "../core";
import type { McBaseProps } from "../core";
import { chamferClip } from "./shared";

export interface PixelTooltipProps extends McBaseProps {
  content: React.ReactNode;
  placement?: "top" | "bottom" | "left" | "right";
  delayMs?: number;
  disabled?: boolean;
  children: React.ReactNode;
}

const PLACEMENT_STYLES: Record<
  NonNullable<PixelTooltipProps["placement"]>,
  React.CSSProperties
> = {
  top: {
    bottom: "calc(100% + 9px)",
    left: "50%",
    transform: "translateX(-50%)",
  },
  bottom: {
    top: "calc(100% + 9px)",
    left: "50%",
    transform: "translateX(-50%)",
  },
  left: {
    right: "calc(100% + 9px)",
    top: "50%",
    transform: "translateY(-50%)",
  },
  right: {
    left: "calc(100% + 9px)",
    top: "50%",
    transform: "translateY(-50%)",
  },
};

const ARROW_STYLES: Record<
  NonNullable<PixelTooltipProps["placement"]>,
  React.CSSProperties
> = {
  top: {
    bottom: -6,
    left: "50%",
    transform: "translateX(-50%) rotate(45deg)",
    borderRight: "2px solid #FFD54F",
    borderBottom: "2px solid #FFD54F",
  },
  bottom: {
    top: -6,
    left: "50%",
    transform: "translateX(-50%) rotate(45deg)",
    borderLeft: "2px solid #FFD54F",
    borderTop: "2px solid #FFD54F",
  },
  left: {
    right: -6,
    top: "50%",
    transform: "translateY(-50%) rotate(45deg)",
    borderTop: "2px solid #FFD54F",
    borderRight: "2px solid #FFD54F",
  },
  right: {
    left: -6,
    top: "50%",
    transform: "translateY(-50%) rotate(45deg)",
    borderBottom: "2px solid #FFD54F",
    borderLeft: "2px solid #FFD54F",
  },
};

export const PixelTooltip: React.FC<PixelTooltipProps> = ({
  content,
  placement = "top",
  delayMs = 120,
  disabled = false,
  className,
  style,
  children,
}) => {
  const { reducedMotion } = useMcUi();
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<number | null>(null);
  const tooltipId = useId();

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleOpen = () => {
    if (disabled) return;
    clearTimer();
    timerRef.current = window.setTimeout(() => setVisible(true), Math.max(0, delayMs));
  };

  const handleClose = () => {
    clearTimer();
    setVisible(false);
  };

  React.useEffect(() => () => clearTimer(), []);

  return (
    <span
      className={className}
      onMouseEnter={handleOpen}
      onMouseLeave={handleClose}
      onFocus={handleOpen}
      onBlur={handleClose}
      aria-describedby={visible && !disabled ? tooltipId : undefined}
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        ...style,
      }}
    >
      {children}

      {visible && !disabled && (
        <span
          id={tooltipId}
          role="tooltip"
          style={{
            position: "absolute",
            zIndex: 9300,
            pointerEvents: "none",
            whiteSpace: "nowrap",
            ...PLACEMENT_STYLES[placement],
            animation: reducedMotion ? undefined : "mc-pulse-glow 0.14s ease-out 1",
          }}
        >
          <span
            style={{
              position: "relative",
              display: "inline-block",
              padding: "6px 11px",
              fontSize: 12,
              fontWeight: 700,
              lineHeight: 1.35,
              color: "#F8FBF9",
              background: "#0D1314",
              border: "2px solid #FFD54F",
              boxShadow: "0 0 0 2px #070A0B, 3px 3px 0 rgba(0,0,0,0.65)",
              clipPath: chamferClip(4),
              textShadow: "1px 1px 0 #000",
            }}
          >
            {content}
          </span>
          {/* Pixel diamond pointer triangle */}
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              width: 9,
              height: 9,
              background: "#0D1314",
              pointerEvents: "none",
              ...ARROW_STYLES[placement],
            }}
          />
        </span>
      )}
    </span>
  );
};
