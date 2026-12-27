import React from "react";

export interface PixelDividerProps {
  orientation?: "horizontal" | "vertical";
  label?: React.ReactNode;
  accentColor?: string;
  rivets?: boolean;
  spacing?: number | string;
  className?: string;
  style?: React.CSSProperties;
}

const DiamondRivet: React.FC<{ color: string }> = ({ color }) => (
  <svg
    width={10}
    height={10}
    viewBox="0 0 10 10"
    aria-hidden="true"
    style={{ flexShrink: 0, display: "block" }}
  >
    <polygon points="5,0 10,5 5,10 0,5" fill="#0C100D" />
    <polygon points="5,1.5 8.5,5 5,8.5 1.5,5" fill={color} />
    <rect x={4} y={3.5} width={1.5} height={1.5} fill="#FFF8D8" />
  </svg>
);

/**
 * Pixel beveled horizontal or vertical divider with optional diamond end rivets
 * and centered chamfered label badge.
 */
export const PixelDivider: React.FC<PixelDividerProps> = ({
  orientation = "horizontal",
  label,
  accentColor = "#9AB5B3",
  rivets = true,
  spacing,
  className,
  style,
}) => {
  if (orientation === "vertical") {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        className={className}
        style={{
          display: "inline-flex",
          flexDirection: "column",
          alignItems: "center",
          alignSelf: "stretch",
          marginInline: spacing,
          minHeight: 24,
          ...style,
        }}
      >
        {rivets && <DiamondRivet color={accentColor} />}
        <div
          style={{
            flex: 1,
            width: 3,
            background: "var(--mc-plaque-bevel-dark, #203030)",
            borderLeft: `1px solid ${accentColor}`,
            borderRight: "1px solid #0C100D",
            opacity: 0.85,
          }}
        />
        {rivets && <DiamondRivet color={accentColor} />}
      </div>
    );
  }

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      className={className}
      style={{
        display: "flex",
        alignItems: "center",
        width: "100%",
        gap: 8,
        marginBlock: spacing,
        ...style,
      }}
    >
      {rivets && <DiamondRivet color={accentColor} />}
      <div
        style={{
          flex: 1,
          height: 3,
          background: "var(--mc-plaque-bevel-dark, #203030)",
          borderTop: `1px solid ${accentColor}`,
          borderBottom: "1px solid #0C100D",
          opacity: 0.85,
        }}
      />
      {label !== undefined && (
        <>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "3px 10px",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.06em",
              color: "var(--mc-text-secondary, #c9d8d3)",
              fontFamily: "var(--mc-font-pixel)",
              textShadow: "var(--mc-text-shadow-sm, 1px 1px 0 #0d120f)",
              background: "var(--mc-plaque-bot, #2F4444)",
              border: "2px solid var(--mc-plaque-border, #111919)",
              boxShadow: `inset 1px 1px 0 ${accentColor}, inset -1px -1px 0 var(--mc-plaque-bevel-dark, #203030)`,
              clipPath:
                "polygon(4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px), 0 4px)",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {label}
          </span>
          <div
            style={{
              flex: 1,
              height: 3,
              background: "var(--mc-plaque-bevel-dark, #203030)",
              borderTop: `1px solid ${accentColor}`,
              borderBottom: "1px solid #0C100D",
              opacity: 0.85,
            }}
          />
        </>
      )}
      {rivets && <DiamondRivet color={accentColor} />}
    </div>
  );
};
