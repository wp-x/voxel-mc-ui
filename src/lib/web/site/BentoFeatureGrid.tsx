import React from "react";
import type { McBaseProps } from "../../core";

export interface BentoFeatureGridProps extends McBaseProps {
  /** Grid gap in pixels (default 18). */
  gap?: number;
  maxWidth?: number | string;
  children: React.ReactNode;
}

const BENTO_GRID_CSS = `
.mc-bento-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  width: 100%;
}
.mc-bento-span-4 { grid-column: span 4; }
.mc-bento-span-6 { grid-column: span 6; }
.mc-bento-span-8 { grid-column: span 8; }
.mc-bento-span-12 { grid-column: span 12; }
@media (max-width: 960px) {
  .mc-bento-span-4 { grid-column: span 6; }
  .mc-bento-span-8 { grid-column: span 12; }
}
@media (max-width: 680px) {
  .mc-bento-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .mc-bento-span-4,
  .mc-bento-span-6,
  .mc-bento-span-8,
  .mc-bento-span-12 {
    grid-column: span 1;
  }
}
`;

export const BentoFeatureGrid: React.FC<BentoFeatureGridProps> = ({
  gap = 18,
  maxWidth = 1200,
  className,
  style,
  children,
}) => {
  return (
    <>
      <style
        data-mc-site-style="bento"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: BENTO_GRID_CSS }}
      />
      <div
        className={`mc-bento-grid${className ? ` ${className}` : ""}`}
        style={{
          gap,
          maxWidth,
          margin: "0 auto",
          ...style,
        }}
      >
        {children}
      </div>
    </>
  );
};
