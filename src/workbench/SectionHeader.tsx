import React from "react";
import { PixelBadge, PixelDivider, PixelIcon } from "../lib";
import type { BuiltInIconName } from "../lib";

export interface SectionHeaderProps {
  icon: BuiltInIconName;
  eyebrow: string;
  title: string;
  description: string;
  badgeText?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  icon,
  eyebrow,
  title,
  description,
  badgeText,
}) => {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              flexShrink: 0,
              display: "grid",
              placeItems: "center",
              background:
                "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-bot) 100%)",
              border: "3px solid var(--mc-plaque-border)",
              boxShadow:
                "inset 2px 2px 0 var(--mc-plaque-bevel-light), inset -2px -2px 0 var(--mc-plaque-bevel-dark), var(--mc-shadow-md)",
              clipPath:
                "polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)",
            }}
          >
            <PixelIcon name={icon} size={26} />
          </div>
          <div>
            <div
              style={{
                fontFamily: "var(--mc-font-mono)",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "var(--mc-accent)",
              }}
            >
              {eyebrow}
            </div>
            <h1
              style={{
                margin: "2px 0 0",
                fontSize: 22,
                fontWeight: 900,
                color: "var(--mc-text-primary)",
                textShadow: "var(--mc-text-shadow-md)",
                lineHeight: 1.2,
              }}
            >
              {title}
            </h1>
          </div>
        </div>
        {badgeText && (
          <PixelBadge variant="info" size="md" dot>
            {badgeText}
          </PixelBadge>
        )}
      </div>
      <p
        style={{
          margin: 0,
          fontSize: 13.5,
          lineHeight: 1.6,
          color: "var(--mc-text-secondary)",
          maxWidth: 860,
        }}
      >
        {description}
      </p>
      <PixelDivider accentColor="var(--mc-accent)" spacing={2} />
    </div>
  );
};
