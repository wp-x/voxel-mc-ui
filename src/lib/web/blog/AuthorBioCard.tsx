import React from "react";
import {
  PixelIcon,
  type CustomIconName,
  type McBaseProps,
} from "../../core";

export interface AuthorStatItem {
  label: string;
  value: string | number;
}

export interface AuthorBioCardProps extends McBaseProps {
  /** Author display name. */
  name: string;
  /** Optional role, tagline, or title badge. */
  role?: string;
  /** Short author biography. */
  bio: React.ReactNode;
  /** Optional icon name rendered inside the pixel avatar frame. */
  avatarIcon?: CustomIconName;
  /** Optional avatar image URL. */
  avatarSrc?: string;
  /** Fallback initials when neither `avatarSrc` nor `avatarIcon` is provided. */
  initials?: string;
  /** Optional compact stats row (e.g. posts, followers, likes). */
  stats?: AuthorStatItem[];
  /** Optional action buttons or social links slot. */
  actions?: React.ReactNode;
}

function getAuthorInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

/**
 * End-of-post author biography card with pixel-framed avatar, optional stat strip,
 * and action slot. Adapts cleanly across light and dark themes.
 */
export const AuthorBioCard: React.FC<AuthorBioCardProps> = ({
  name,
  role,
  bio,
  avatarIcon,
  avatarSrc,
  initials,
  stats,
  actions,
  className,
  style,
}) => {
  return (
    <section
      aria-label={`关于作者 ${name}`}
      className={className}
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "flex-start",
        gap: 20,
        padding: "22px 24px",
        background: "var(--mc-card-bg)",
        color: "var(--mc-text-primary)",
        border: "2.5px solid var(--mc-card-border-outer)",
        boxShadow:
          "inset 0 0 0 1px var(--mc-divider), var(--mc-shadow-md)",
        fontFamily: "var(--mc-font-pixel)",
        ...style,
      }}
    >
      {/* Pixel-framed Avatar */}
      <div
        style={{
          width: 72,
          height: 72,
          flexShrink: 0,
          padding: 3,
          background: "var(--mc-card-border-outer)",
          boxShadow: "var(--mc-shadow-sm)",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background:
              "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-bot) 100%)",
            border: "1.5px solid var(--mc-plaque-bevel-light)",
          }}
        >
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={name}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          ) : avatarIcon ? (
            <PixelIcon
              name={avatarIcon}
              size={40}
              color="var(--mc-accent)"
              alt=""
            />
          ) : (
            <span
              style={{
                fontSize: 22,
                fontWeight: 900,
                color: "var(--mc-text-primary)",
              }}
            >
              {(initials ?? getAuthorInitials(name)).slice(0, 2)}
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div
        style={{
          flex: "1 1 240px",
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 9,
            }}
          >
            <h3
              style={{
                margin: 0,
                fontSize: 18,
                fontWeight: 900,
                color: "var(--mc-text-primary)",
                lineHeight: 1.25,
              }}
            >
              {name}
            </h3>
            {role && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "2px 8px",
                  fontSize: 11,
                  fontWeight: 800,
                  color: "var(--mc-accent)",
                  background:
                    "color-mix(in srgb, var(--mc-accent) 13%, transparent)",
                  border: "1.5px solid var(--mc-accent-border)",
                }}
              >
                {role}
              </span>
            )}
          </div>
          {actions && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 8,
              }}
            >
              {actions}
            </div>
          )}
        </div>

        <div
          style={{
            fontSize: 14,
            lineHeight: 1.72,
            color: "var(--mc-text-secondary)",
          }}
        >
          {bio}
        </div>

        {stats && stats.length > 0 && (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px 24px",
              marginTop: 4,
              paddingTop: 12,
              borderTop: "1.5px solid var(--mc-divider)",
            }}
          >
            {stats.map((stat, idx) => (
              <div
                key={`${stat.label}-${idx}`}
                style={{ display: "flex", alignItems: "baseline", gap: 6 }}
              >
                <span
                  style={{
                    fontFamily: "var(--mc-font-numeral)",
                    fontSize: 16,
                    fontWeight: 900,
                    color: "var(--mc-accent)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {stat.value}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "var(--mc-text-muted)",
                  }}
                >
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
