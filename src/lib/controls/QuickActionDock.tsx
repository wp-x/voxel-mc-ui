import React from "react";
import type { BuiltInIconName, ControlSize, McBaseProps } from "../core";
import { PixelIconButton } from "./PixelIconButton";
import type { PixelIconButtonVariant } from "./PixelIconButton";

export interface QuickActionDockItem {
  id: string;
  icon: BuiltInIconName;
  label?: string;
  ariaLabel: string;
  badge?: number | string;
  active?: boolean;
  disabled?: boolean;
  variant?: PixelIconButtonVariant;
  onClick?: () => void;
}

export interface QuickActionDockProps extends McBaseProps {
  items?: QuickActionDockItem[];
  orientation?: "horizontal" | "vertical";
  size?: ControlSize;
  variant?: PixelIconButtonVariant;
  ariaLabel?: string;
  children?: React.ReactNode;
}

export const QuickActionDock: React.FC<QuickActionDockProps> = ({
  items,
  orientation = "horizontal",
  size = "md",
  variant = "plaque",
  ariaLabel = "快捷操作栏",
  children,
  className,
  style,
}) => {
  const isVertical = orientation === "vertical";

  const railStyle: React.CSSProperties = {
    display: "inline-flex",
    flexDirection: isVertical ? "column" : "row",
    alignItems: "center",
    gap: 10,
    padding: isVertical ? "12px 10px" : "10px 12px",
    background: "rgba(12, 20, 22, 0.78)",
    backdropFilter: "blur(6px)",
    border: "2px solid var(--mc-plaque-border)",
    clipPath:
      "polygon(7px 0, calc(100% - 7px) 0, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 0 calc(100% - 7px), 0 7px)",
    boxShadow:
      "inset 2px 2px 0 rgba(8, 12, 13, 0.92), inset -2px -2px 0 rgba(123, 150, 148, 0.28), 0 6px 14px rgba(0, 0, 0, 0.45)",
    ...style,
  };

  return (
    <div
      role="toolbar"
      aria-orientation={orientation}
      aria-label={ariaLabel}
      className={className}
      style={railStyle}
    >
      {items?.map((item) => (
        <PixelIconButton
          key={item.id}
          icon={item.icon}
          label={item.label}
          ariaLabel={item.ariaLabel}
          badge={item.badge}
          active={item.active}
          disabled={item.disabled}
          size={size}
          variant={item.variant ?? variant}
          onClick={item.onClick}
        />
      ))}
      {children}
    </div>
  );
};
