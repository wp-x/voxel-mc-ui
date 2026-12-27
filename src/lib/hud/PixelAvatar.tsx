import React from "react";
import {
  MC_RARITY_SPECS,
  PixelIcon,
  useMcUi,
  type BuiltInIconName,
  type McBaseProps,
  type RarityTier,
} from "../core";

export type PixelAvatarStatus = "online" | "busy" | "offline";

export interface PixelAvatarProps extends McBaseProps {
  icon?: BuiltInIconName;
  src?: string;
  alt?: string;
  initials?: string;
  size?: number;
  level?: number;
  status?: PixelAvatarStatus;
  rarity?: RarityTier;
  bgColor?: string;
}

const STATUS_COLORS: Record<PixelAvatarStatus, { fill: string; glow: string; label: string }> = {
  online: { fill: "#4EE89B", glow: "rgba(78, 232, 155, 0.72)", label: "在线" },
  busy: { fill: "#FFAB40", glow: "rgba(255, 171, 64, 0.72)", label: "忙碌" },
  offline: { fill: "#7B8C8F", glow: "rgba(123, 140, 143, 0.35)", label: "离线" },
};

export const PixelAvatar: React.FC<PixelAvatarProps> = ({
  icon,
  src,
  alt = "头像",
  initials,
  size = 56,
  level,
  status,
  rarity = "common",
  bgColor,
  className,
  style,
}) => {
  const { reducedMotion } = useMcUi();
  const raritySpec = MC_RARITY_SPECS[rarity];
  const isMarquee = Boolean(raritySpec.marquee);
  const statusSpec = status ? STATUS_COLORS[status] : null;
  const gemSize = Math.max(10, Math.round(size * 0.22));
  const iconSize = Math.max(20, Math.round(size * 0.62));

  return (
    <div
      className={className}
      role="img"
      aria-label={`${alt}${level !== undefined ? `，等级 ${level}` : ""}${
        statusSpec ? `，${statusSpec.label}` : ""
      }`}
      style={{
        position: "relative",
        width: size,
        height: size,
        flexShrink: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        ...style,
      }}
    >
      {/* Outer beveled pixel frame */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          padding: 3,
          background: "#0A0E0F",
          boxShadow: `0 0 0 2px ${raritySpec.border}, 0 0 12px ${raritySpec.glow}, var(--mc-shadow-md)`,
        }}
      >
        {/* 4fps purple-gold marquee border on legendary/hidden */}
        {isMarquee && (
          <svg
            aria-hidden="true"
            width={size + 4}
            height={size + 4}
            viewBox={`0 0 ${size + 4} ${size + 4}`}
            style={{
              position: "absolute",
              inset: -2,
              width: size + 4,
              height: size + 4,
              pointerEvents: "none",
              zIndex: 4,
            }}
          >
            <rect
              x={1.5}
              y={1.5}
              width={size + 1}
              height={size + 1}
              fill="none"
              stroke="#FFD54F"
              strokeWidth={2.5}
              strokeDasharray="8 6"
              style={{
                animation: reducedMotion ? "none" : "mc-marquee-dash 0.75s steps(3) infinite",
              }}
            />
          </svg>
        )}

        {/* Recessed avatar content */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background:
              bgColor ??
              `radial-gradient(circle at 38% 30%, ${raritySpec.glow} 0%, #2B3B3B 65%, #172222 100%)`,
            boxShadow:
              "inset 2px 2px 0 rgba(255,255,255,0.22), inset -2px -2px 0 rgba(0,0,0,0.48)",
          }}
        >
          {src ? (
            <img
              src={src}
              alt=""
              className="mc-pixelated"
              draggable={false}
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          ) : icon ? (
            <PixelIcon name={icon} size={iconSize} alt="" />
          ) : (
            <span
              style={{
                fontWeight: 900,
                fontSize: Math.max(14, Math.round(size * 0.36)),
                color: raritySpec.color,
                textShadow: "2px 2px 0 #0A0E0F",
                letterSpacing: 0.5,
              }}
            >
              {(initials ?? "?").slice(0, 2).toUpperCase()}
            </span>
          )}
        </div>
      </div>

      {/* Status gem indicator (top-right) */}
      {statusSpec && (
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            top: -3,
            right: -3,
            width: gemSize,
            height: gemSize,
            background: statusSpec.fill,
            border: "2px solid #0A0E0F",
            boxShadow: `inset 1px 1px 0 rgba(255,255,255,0.65), 0 0 8px ${statusSpec.glow}`,
            transform: "rotate(45deg)",
            zIndex: 5,
          }}
        />
      )}

      {/* Level corner badge (bottom-right) */}
      {level !== undefined && (
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            right: -5,
            bottom: -5,
            padding: "1px 5px",
            background: "linear-gradient(180deg, #FFE066 0%, #D9A226 100%)",
            border: "2px solid #0A0E0F",
            boxShadow: "inset 1px 1px 0 #FFF8D8, 1px 1px 0 rgba(0,0,0,0.55)",
            fontFamily: "var(--mc-font-numeral)",
            fontWeight: 900,
            fontSize: Math.max(9, Math.round(size * 0.18)),
            lineHeight: 1.15,
            color: "#1B1306",
            zIndex: 6,
          }}
        >
          {level}
        </span>
      )}
    </div>
  );
};
