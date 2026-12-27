import React from "react";
import type { McBaseProps } from "../../core";

export interface PixelProseProps
  extends McBaseProps,
    Omit<React.HTMLAttributes<HTMLElement>, "style" | "className" | "children"> {
  /** Base typography scale aligned with `.mc-prose[data-size]`. */
  size?: "sm" | "md" | "lg";
  /** Maximum reading measure (e.g. `720`, `"68ch"`, `"100%"`). */
  maxWidth?: number | string;
  /** Render a serif plaque drop-cap on the first paragraph. */
  dropCap?: boolean;
  children: React.ReactNode;
}

/**
 * Semantic `<article className="mc-prose">` wrapper aligned with `core/prose.css`.
 * Works seamlessly across both dark themes (`dawn`, `hidden`) and daylight themes (`parchment`, `sandstone`).
 */
export const PixelProse: React.FC<PixelProseProps> = ({
  size = "md",
  maxWidth,
  dropCap = false,
  className,
  style,
  children,
  ...rest
}) => {
  const resolvedMaxWidth =
    typeof maxWidth === "number" ? `${maxWidth}px` : maxWidth;

  const mergedStyle: React.CSSProperties = {
    ...(resolvedMaxWidth
      ? ({ "--mc-prose-max-width": resolvedMaxWidth } as React.CSSProperties)
      : {}),
    ...style,
  };

  return (
    <article
      className={`mc-prose${className ? ` ${className}` : ""}`}
      data-size={size}
      data-dropcap={dropCap ? "true" : undefined}
      style={mergedStyle}
      {...rest}
    >
      {children}
    </article>
  );
};
