import React, { useId } from "react";
import type { McBaseProps } from "../../core";

export interface BlogPostGridProps extends McBaseProps {
  /** Number of columns on desktop viewports (`2` or `3`). */
  columns?: 2 | 3;
  /** Gap between grid cards in pixels. */
  gap?: number;
  children: React.ReactNode;
}

/**
 * Responsive grid wrapper designed for `PostCard` items.
 * Renders 2 or 3 symmetrical columns on desktop and collapses cleanly on tablet/mobile.
 */
export const BlogPostGrid: React.FC<BlogPostGridProps> = ({
  columns = 3,
  gap = 20,
  className,
  style,
  children,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gridClass = `mc-blog-grid-${uid}`;

  return (
    <>
      <style>{`
        .${gridClass} {
          display: grid;
          grid-template-columns: repeat(${columns}, minmax(0, 1fr));
          gap: ${gap}px;
          align-items: stretch;
          width: 100%;
        }
        @media (max-width: 960px) {
          .${gridClass} {
            grid-template-columns: repeat(${columns === 3 ? 2 : 1}, minmax(0, 1fr));
          }
        }
        @media (max-width: 640px) {
          .${gridClass} {
            grid-template-columns: minmax(0, 1fr);
          }
        }
      `}</style>
      <div
        className={`${gridClass}${className ? ` ${className}` : ""}`}
        data-columns={columns}
        style={style}
      >
        {children}
      </div>
    </>
  );
};
