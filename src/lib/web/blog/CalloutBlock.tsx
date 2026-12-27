import React from "react";
import {
  PixelIcon,
  type CustomIconName,
  type McBaseProps,
} from "../../core";

export type CalloutVariant = "note" | "tip" | "warning" | "danger" | "lore";

export interface CalloutBlockProps extends McBaseProps {
  /** Semantic callout tone. */
  variant?: CalloutVariant;
  /** Optional custom heading (defaults to localized label for the variant). */
  title?: React.ReactNode;
  /** Optional custom icon overriding the variant default. */
  icon?: CustomIconName;
  children: React.ReactNode;
}

const CALLOUT_SPECS: Record<
  CalloutVariant,
  {
    color: string;
    defaultTitle: string;
    defaultIcon: CustomIconName;
  }
> = {
  note: {
    color: "var(--mc-cyan)",
    defaultTitle: "说明",
    defaultIcon: "info",
  },
  tip: {
    color: "var(--mc-green)",
    defaultTitle: "技巧",
    defaultIcon: "sparkle",
  },
  warning: {
    color: "var(--mc-gold)",
    defaultTitle: "注意",
    defaultIcon: "warning",
  },
  danger: {
    color: "var(--mc-redstone)",
    defaultTitle: "警告",
    defaultIcon: "danger",
  },
  lore: {
    color: "var(--mc-purple)",
    defaultTitle: "典故",
    defaultIcon: "map_scroll",
  },
};

/**
 * MDX / Documentation semantic callout box with crisp left accent bar
 * and theme-balanced `color-mix` tinting for both light and dark themes.
 */
export const CalloutBlock: React.FC<CalloutBlockProps> = ({
  variant = "note",
  title,
  icon,
  className,
  style,
  children,
}) => {
  const spec = CALLOUT_SPECS[variant];
  const resolvedTitle = title ?? spec.defaultTitle;
  const resolvedIcon = icon ?? spec.defaultIcon;

  return (
    <aside
      role={variant === "danger" || variant === "warning" ? "alert" : "note"}
      data-callout={variant}
      className={className}
      style={{
        margin: "1.4em 0",
        padding: "14px 18px",
        background: `color-mix(in srgb, ${spec.color} 9%, var(--mc-card-bg))`,
        color: "var(--mc-text-secondary)",
        borderTop: `1.5px solid color-mix(in srgb, ${spec.color} 28%, var(--mc-divider))`,
        borderRight: `1.5px solid color-mix(in srgb, ${spec.color} 28%, var(--mc-divider))`,
        borderBottom: `1.5px solid color-mix(in srgb, ${spec.color} 28%, var(--mc-divider))`,
        borderLeft: `4px solid ${spec.color}`,
        boxShadow: "var(--mc-shadow-sm)",
        fontFamily: "var(--mc-font-pixel)",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 8,
          fontSize: 13.5,
          fontWeight: 900,
          letterSpacing: "0.03em",
          color: spec.color,
        }}
      >
        <PixelIcon name={resolvedIcon} size={16} color={spec.color} alt="" />
        <span>{resolvedTitle}</span>
      </div>
      <div
        style={{
          fontSize: 14.5,
          lineHeight: 1.72,
          color: "var(--mc-text-secondary)",
        }}
      >
        {children}
      </div>
    </aside>
  );
};
