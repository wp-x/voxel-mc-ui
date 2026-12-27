import React from "react";
import { MC_HIGHLIGHT_COLORS } from "./tokens";
import type { TextSegment } from "./types";

export interface HighlightTextProps {
  segments: TextSegment[];
  className?: string;
  style?: React.CSSProperties;
}

export const HighlightText: React.FC<HighlightTextProps> = ({
  segments,
  className,
  style,
}) => {
  return (
    <span className={className} style={style}>
      {segments.map((seg, idx) => {
        if (!seg.highlight) {
          return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
        }
        const palette = MC_HIGHLIGHT_COLORS[seg.color ?? "gold"];
        return (
          <span
            key={idx}
            style={{
              color: palette.color,
              textShadow: palette.shadow,
              fontWeight: 800,
            }}
          >
            {seg.text}
          </span>
        );
      })}
    </span>
  );
};
