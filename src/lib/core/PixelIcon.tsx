import React from "react";
import { useMcUi } from "./McUiProvider";
import { MC_ICON_PATHS } from "./tokens";
import type { BuiltInPngIconName, BuiltInSvgIconName, CustomIconName } from "./types";

export interface PixelIconProps {
  name?: CustomIconName;
  /** Optional direct image URL (overrides name lookup). */
  src?: string;
  /** Optional custom React node (overrides name & src lookup). */
  render?: React.ReactNode;
  size?: number;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
  alt?: string;
}

function isPngIcon(name: string): name is BuiltInPngIconName {
  return name in MC_ICON_PATHS;
}

function isUrlLike(name: string): boolean {
  return /^(https?:|data:|blob:|\/|\.\/|\.\.\/)/i.test(name);
}

const SvgGlyph: React.FC<{ name: BuiltInSvgIconName; size: number; color: string }> = ({
  name,
  size,
  color,
}) => {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    fill: "none",
    style: { display: "block", flexShrink: 0 } as React.CSSProperties,
    "aria-hidden": true,
  };

  switch (name) {
    case "check":
      return (
        <svg {...props}>
          <path d="M2 8h2v2H2V8zm2 2h2v2H4v-2zm2 0h2v2H6v-2zm2-2h2v2H8V8zm2-2h2v2h-2V6zm2-2h2v2h-2V4z" fill={color} />
        </svg>
      );
    case "close":
      return (
        <svg {...props}>
          <path d="M3 3h2v2H3V3zm2 2h2v2H5V5zm2 2h2v2H7V7zm2 2h2v2H9V9zm2 2h2v2h-2v-2zm0-8h2v2h-2V3zM9 5h2v2H9V5zM5 9h2v2H5V9zm-2 2h2v2H3v-2z" fill={color} />
        </svg>
      );
    case "chevron-down":
      return (
        <svg {...props}>
          <path d="M2 5h2v2H2V5zm2 2h2v2H4V7zm2 2h4v2H6V9zm4-2h2v2h-2V7zm2-2h2v2h-2V5z" fill={color} />
        </svg>
      );
    case "chevron-right":
      return (
        <svg {...props}>
          <path d="M5 2h2v2H5V2zm2 2h2v2H7V4zm2 2h2v4H9V6zM7 10h2v2H7v-2zm-2 2h2v2H5v-2z" fill={color} />
        </svg>
      );
    case "chevron-left":
      return (
        <svg {...props}>
          <path d="M9 2h2v2H9V2zM7 4h2v2H7V4zM5 6h2v4H5V6zm2 4h2v2H7v-2zm2 2h2v2H9v-2z" fill={color} />
        </svg>
      );
    case "search":
      return (
        <svg {...props}>
          <path d="M4 2h5v2H4V2zM2 4h2v5H2V4zm7 0h2v5H9V4zM4 9h5v2H4V9zm6 1h2v2h-2v-2zm2 2h2v2h-2v-2z" fill={color} />
        </svg>
      );
    case "copy":
      return (
        <svg {...props}>
          <path d="M5 2h8v2H5V2zm6 2h2v7h-2V4zM3 5h7v2H3V5zm0 2h2v7H3V7zm7 0h2v7h-2V7zm-5 5h5v2H5v-2z" fill={color} />
        </svg>
      );
    case "volume-on":
      return (
        <svg {...props}>
          <path d="M2 6h3v4H2V6zm3-2h2v8H5V4zm2-2h2v12H7V2zm4 4h2v4h-2V6zm2-2h2v8h-2V4z" fill={color} />
        </svg>
      );
    case "volume-off":
      return (
        <svg {...props}>
          <path d="M2 6h3v4H2V6zm3-2h2v8H5V4zm2-2h2v12H7V2zm4 3h2v2h-2V5zm2 2h2v2h-2V7zm-2 2h2v2h-2V9zm2-4h1v2h-1V5z" fill={color} />
        </svg>
      );
    case "sparkle":
      return (
        <svg {...props}>
          <path d="M7 1h2v5h5v2H9v5H7V8H2V6h5V1z" fill={color} />
        </svg>
      );
    case "warning":
      return (
        <svg {...props}>
          <path d="M7 2h2v2H7V2zM5 4h6v2H5V4zM3 6h10v4H3V6zm-1 4h12v4H2v-4z" fill={color} opacity="0.22" />
          <path d="M7 1h2v2H7V1zM5 3h2v3H5V3zm4 0h2v3H9V3zM3 6h2v4H3V6zm8 0h2v4h-2V6zM1 10h2v4H1v-4zm12 0h2v4h-2v-4zM3 13h10v2H3v-2zm4-8h2v4H7V5zm0 5h2v2H7v-2z" fill={color} />
        </svg>
      );
    case "info":
      return (
        <svg {...props}>
          <path d="M3 2h10v2H3V2zM2 4h2v8H2V4zm10 0h2v8h-2V4zM3 12h10v2H3v-2zm4-7h2v2H7V5zm0 3h2v3H7V8z" fill={color} />
        </svg>
      );
    case "danger":
      return (
        <svg {...props}>
          <path d="M4 2h8v2H4V2zM2 4h2v8H2V4zm10 0h2v8h-2V4zM4 12h8v2H4v-2zm2-7h1v2H6V5zm3 0h1v2H9V5zm-2 2h2v2H7V7zm-1 2h1v2H6V9zm3 0h1v2H9V9z" fill={color} />
        </svg>
      );
    case "play":
      return (
        <svg {...props}>
          <path d="M4 2h2v12H4V2zm2 2h2v8H6V4zm2 2h2v4H8V6zm2 1h2v2h-2V7z" fill={color} />
        </svg>
      );
    case "refresh":
      return (
        <svg {...props}>
          <path d="M5 2h6v2H5V2zM3 4h2v4H3V4zm8 0h2v2h-2V4zm-1 2h4v2h-4V6zM3 8h2v4H3V8zm8 0h2v4h-2V8zm-6 4h6v2H5v-2z" fill={color} />
        </svg>
      );
    case "plus":
      return (
        <svg {...props}>
          <path d="M7 2h2v5h5v2H9v5H7V9H2V7h5V2z" fill={color} />
        </svg>
      );
    // v2.0 Game vector glyphs (16)
    case "heart":
      return (
        <svg {...props}>
          <path d="M3 2h4v1h2V2h4v1h1v1h1v4h-1v2h-2v2h-2v2H6v-2H4v-2H2V8H1V4h1V3h1V2z" fill="#18080A" />
          <path d="M3 3h3v1h1v1h2V4h1V3h3v1h1v4h-1v2h-2v2H9v1H7v-1H5v-2H3V8H2V4h1V3z" fill={color === "currentColor" ? "#EF5350" : color} />
          <rect x="4" y="4" width="2" height="2" fill="#FFFFFF" opacity="0.72" />
        </svg>
      );
    case "heart-half":
      return (
        <svg {...props}>
          <path d="M3 2h4v1h2V2h4v1h1v1h1v4h-1v2h-2v2h-2v2H6v-2H4v-2H2V8H1V4h1V3h1V2z" fill="#18080A" />
          <path d="M3 3h3v1h1v1h2V4h1V3h3v1h1v4h-1v2h-2v2H9v1H7v-1H5v-2H3V8H2V4h1V3z" fill="#2B1A1D" />
          <path d="M3 3h3v1h1v1h1v8H7v-1H5v-2H3V8H2V4h1V3z" fill={color === "currentColor" ? "#EF5350" : color} />
          <rect x="4" y="4" width="2" height="2" fill="#FFFFFF" opacity="0.7" />
        </svg>
      );
    case "heart-empty":
      return (
        <svg {...props}>
          <path d="M3 2h4v1h2V2h4v1h1v1h1v4h-1v2h-2v2h-2v2H6v-2H4v-2H2V8H1V4h1V3h1V2z" fill="#141819" />
          <path d="M3 3h3v1h1v1h2V4h1V3h3v1h1v4h-1v2h-2v2H9v1H7v-1H5v-2H3V8H2V4h1V3z" fill="#2B3436" />
        </svg>
      );
    case "shield":
      return (
        <svg {...props}>
          <path d="M2 2h12v6h-1v3h-2v2H9v1H7v-1H5v-2H3V8H2V2z" fill="#101719" />
          <path d="M3 3h10v5h-1v2h-2v2H6v-2H4V8H3V3z" fill={color === "currentColor" ? "#9AB5B3" : color} />
          <path d="M4 4h4v7H6V9H4V4z" fill="#FFFFFF" opacity="0.35" />
        </svg>
      );
    case "hunger":
      return (
        <svg {...props}>
          <path d="M6 2h5v1h2v5h-1v2h-2v1H7v-1H5V8H4V4h2V2z" fill={color === "currentColor" ? "#D68A47" : color} />
          <path d="M7 3h3v1h1v3h-1v1H7V3z" fill="#FFE0A3" opacity="0.55" />
          <path d="M3 10h2v2H3v-2zm-1 2h2v2H2v-2zm2 1h2v1H4v-1z" fill="#ECEAE2" />
        </svg>
      );
    case "mana":
      return (
        <svg {...props}>
          <path d="M7 1h2v2h2v2h2v6h-2v2H9v2H7v-2H5v-2H3V5h2V3h2V1z" fill="#0B1626" />
          <path d="M7 2h2v2h2v2h1v4h-1v2H9v2H7v-2H5v-2H4V6h1V4h2V2z" fill={color === "currentColor" ? "#5CE1E6" : color} />
          <rect x="6" y="4" width="2" height="3" fill="#FFFFFF" opacity="0.7" />
        </svg>
      );
    case "sword":
      return (
        <svg {...props}>
          <path d="M12 1h3v3h-2v2h-2v2H9v2H7V8h2V6h2V4h1V1z" fill={color === "currentColor" ? "#90CAF9" : color} />
          <rect x="12" y="2" width="2" height="2" fill="#FFFFFF" opacity="0.75" />
          <path d="M3 7h2v2h2v2H5v-1H4V9H3V7z" fill="#FFD54F" />
          <path d="M2 11h3v3H2v-3z" fill="#8D6E63" />
          <rect x="1" y="13" width="2" height="2" fill="#FFD54F" />
        </svg>
      );
    case "anvil":
      return (
        <svg {...props}>
          <path d="M1 3h14v3h-2v1h-2v1H5V7H3V6H1V3z" fill={color === "currentColor" ? "#9EA2A4" : color} />
          <path d="M5 8h6v3H5V8z" fill="#686C6E" />
          <path d="M2 11h12v3H2v-3z" fill={color === "currentColor" ? "#868A8C" : color} />
          <rect x="2" y="4" width="12" height="1" fill="#FFFFFF" opacity="0.45" />
        </svg>
      );
    case "coin":
      return (
        <svg {...props}>
          <path d="M5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2V2z" fill="#1C1404" />
          <path d="M5 3h6v1h1v1h1v6h-1v1h-1v1H5v-1H4v-1H3V5h1V4h1V3z" fill={color === "currentColor" ? "#FFD54F" : color} />
          <rect x="7" y="5" width="2" height="6" fill="#C98916" />
          <rect x="5" y="4" width="2" height="2" fill="#FFF8D8" opacity="0.8" />
        </svg>
      );
    case "compass":
      return (
        <svg {...props}>
          <path d="M5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2V2z" fill="#101819" />
          <path d="M5 3h6v1h1v1h1v6h-1v1h-1v1H5v-1H4v-1H3V5h1V4h1V3z" fill="#395050" />
          <path d="M8 4h2v2H8V4zm-1 2h2v2H7V6z" fill="#EF5350" />
          <path d="M6 8h2v2H6V8zm-1 2h2v2H5v-2z" fill="#DCE5D8" />
        </svg>
      );
    case "chat":
      return (
        <svg {...props}>
          <path d="M2 2h12v9H7l-3 3v-3H2V2z" fill={color} opacity="0.2" />
          <path d="M2 2h12v2H2V2zm0 2h2v6H2V4zm10 0h2v6h-2V4zM2 9h4v2H2V9zm5 0h7v2H7V9zm-3 2h2v3H4v-3z" fill={color} />
          <rect x="5" y="6" width="2" height="2" fill={color} />
          <rect x="9" y="6" width="2" height="2" fill={color} />
        </svg>
      );
    case "key":
      return (
        <svg {...props}>
          <path d="M2 5h5v6H2V5zm2 2v2h1V7H4z" fill={color} />
          <path d="M7 7h8v2h-2v2h-2V9h-1v2H8V9H7V7z" fill={color} />
        </svg>
      );
    case "minus":
      return (
        <svg {...props}>
          <rect x="2" y="7" width="12" height="2" fill={color} />
        </svg>
      );
    case "lock":
      return (
        <svg {...props}>
          <path d="M5 2h6v2H5V2zM4 4h2v3H4V4zm6 0h2v3h-2V4z" fill={color} />
          <path d="M2 7h12v7H2V7zm5 2v3h2V9H7z" fill={color} />
        </svg>
      );
    case "trash":
      return (
        <svg {...props}>
          <path d="M6 2h4v2H6V2zM2 4h12v2H2V4z" fill={color} />
          <path d="M4 6h8v8H4V6zm2 2v4h1V8H6zm3 0v4h1V8H9z" fill={color} />
        </svg>
      );
    case "split":
      return (
        <svg {...props}>
          <path d="M7 2h2v5H7V2zM5 6h6v2H5V6zM3 8h2v3H3V8zm8 0h2v3h-2V8zM1 11h6v2H1v-2zm8 0h6v2H9v-2z" fill={color} />
        </svg>
      );
    // v3.5 Web / Blog / Dev SVG glyphs (16)
    case "sun":
      return (
        <svg {...props}>
          <path d="M7 1h2v2H7V1zm0 12h2v2H7v-2zM1 7h2v2H1V7zm12 0h2v2h-2V7zM3 3h2v2H3V3zm8 0h2v2h-2V3zm-8 8h2v2H3v-2zm8 0h2v2h-2v-2zM5 5h6v6H5V5z" fill={color} />
        </svg>
      );
    case "moon":
      return (
        <svg {...props}>
          <path d="M6 2h4v2H7v1H6v6h1v1h3v1h2v-1h1v-2h1v3h-2v1H6v-1H4v-2H3V5h1V3h2V2z" fill={color} />
        </svg>
      );
    case "rss":
      return (
        <svg {...props}>
          <path d="M2 2h4v2H2V2zm4 2h3v2H6V4zm3 2h2v3H9V6zm2 3h2v5h-2V9zM2 6h3v2H2V6zm3 2h2v2H5V8zm2 2h2v4H7v-4zM2 11h3v3H2v-3z" fill={color} />
        </svg>
      );
    case "github":
      return (
        <svg {...props}>
          <path d="M4 2h2v2h4V2h2v2h2v6h-2v2h-2v2H6v-2H4v-2H2V4h2V2zm2 4v2h1V6H6zm3 0v2h1V6H9zM5 9h6v1H5V9z" fill={color} />
        </svg>
      );
    case "globe":
      return (
        <svg {...props}>
          <path d="M5 1h6v2H5V1zM3 3h2v2H3V3zm8 0h2v2h-2V3zM1 5h2v6H1V5zm12 0h2v6h-2V5zM3 11h2v2H3v-2zm8 0h2v2h-2v-2zM5 13h6v2H5v-2zM7 3h2v10H7V3zM3 7h10v2H3V7z" fill={color} />
        </svg>
      );
    case "terminal":
      return (
        <svg {...props}>
          <path d="M2 2h12v2H2V2zm0 2h2v8H2V4zm10 0h2v8h-2V4zM2 12h12v2H2v-2zm3-7h2v1H5V5zm1 1h2v2H6V6zm-1 2h2v1H5V8zm3 1h3v2H8V9z" fill={color} />
        </svg>
      );
    case "code":
      return (
        <svg {...props}>
          <path d="M5 4h2v2H5V4zM3 6h2v2H3V6zM1 7h2v2H1V7zm2 2h2v2H3V9zm2 1h2v2H5v-2zm4-6h2v2H9V4zm2 2h2v2h-2V6zm2 1h2v2h-2V7zm-2 2h2v2h-2V9zm-2 1h2v2H9v-2z" fill={color} />
        </svg>
      );
    case "calendar":
      return (
        <svg {...props}>
          <path d="M4 1h2v2H4V1zm6 0h2v2h-2V1zM2 3h12v3H2V3zm0 3h2v7H2V6zm10 0h2v7h-2V6zM2 13h12v2H2v-2zm3-5h2v2H5V8zm4 0h2v2H9V8zm-4 3h2v1H5v-1z" fill={color} />
        </svg>
      );
    case "clock":
      return (
        <svg {...props}>
          <path d="M5 1h6v2H5V1zM3 3h2v2H3V3zm8 0h2v2h-2V3zM1 5h2v6H1V5zm12 0h2v6h-2V5zM3 11h2v2H3v-2zm8 0h2v2h-2v-2zM5 13h6v2H5v-2zm2-9h2v5H7V4zm2 4h3v2H9V8z" fill={color} />
        </svg>
      );
    case "tag":
      return (
        <svg {...props}>
          <path d="M2 2h6v2H2V2zm0 2h2v6H2V4zm6 0h2v2H8V4zm2 2h2v2h-2V6zm2 2h2v2h-2V8zm-8 2h2v2H4v-2zm2 2h2v2H6v-2zm2 2h2v1H8v-1zm2-2h2v2h-2v-2zm2-2h2v2h-2v-2zM5 5h2v2H5V5z" fill={color} />
        </svg>
      );
    case "bookmark":
      return (
        <svg {...props}>
          <path d="M4 2h8v2H4V2zm0 2h2v10H4V4zm6 0h2v10h-2V4zm-4 6h2v2H6v-2zm2 0h2v2H8v-2zm-2 2h1v2H6v-2zm3 0h1v2H9v-2z" fill={color} />
        </svg>
      );
    case "share":
      return (
        <svg {...props}>
          <path d="M10 2h4v4h-4V2zM2 6h4v4H2V6zm8 4h4v4h-4v-4zM6 5h4v2H6V5zm0 4h4v2H6V9z" fill={color} />
        </svg>
      );
    case "external":
      return (
        <svg {...props}>
          <path d="M8 2h6v6h-2V5h-2V4H8V2zm0 4h2v2H8V6zM6 8h2v2H6V8zM2 5h4v2H4v5h5v-2h2v4H2V5z" fill={color} />
        </svg>
      );
    case "mail":
      return (
        <svg {...props}>
          <path d="M1 3h14v2H1V3zm0 2h2v8H1V5zm12 0h2v8h-2V5zM1 12h14v2H1v-2zm2-6h2v2H3V6zm2 2h2v1H5V8zm2 1h2v1H7V9zm2-1h2v1H9V8zm2-2h2v2h-2V6z" fill={color} />
        </svg>
      );
    case "folder":
      return (
        <svg {...props}>
          <path d="M1 3h6v2H1V3zm6 2h8v2H7V5zM1 5h2v8H1V5zm12 2h2v6h-2V7zM1 12h14v2H1v-2z" fill={color} />
        </svg>
      );
    case "file":
      return (
        <svg {...props}>
          <path d="M3 1h7v2H3V1zm7 2h2v2h-2V3zm-7 0h2v11H3V3zm9 2h2v9h-2V5zM3 13h11v2H3v-2zm3-6h5v1H6V7zm0 2h5v1H6V9zm0 2h4v1H6v-1z" fill={color} />
        </svg>
      );
  }
};

export const PixelIcon: React.FC<PixelIconProps> = ({
  name,
  src,
  render,
  size = 24,
  color = "currentColor",
  className,
  style,
  alt = "",
}) => {
  const { customIcons, resolveAsset } = useMcUi();

  const imgStyle: React.CSSProperties = {
    width: size,
    height: size,
    objectFit: "contain",
    display: "block",
    flexShrink: 0,
    ...style,
  };

  // 1. Direct React node override
  if (render !== undefined && render !== null) {
    return (
      <span
        className={className}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: size,
          height: size,
          flexShrink: 0,
          ...style,
        }}
      >
        {render}
      </span>
    );
  }

  // 2. Direct src URL
  if (src) {
    return (
      <img
        src={resolveAsset(src)}
        alt={alt}
        width={size}
        height={size}
        className={`mc-pixelated${className ? ` ${className}` : ""}`}
        draggable={false}
        style={imgStyle}
      />
    );
  }

  if (!name) return null;

  // 3. Registered custom icon in McUiProvider
  const custom = customIcons[name];
  if (custom !== undefined) {
    if (typeof custom === "string") {
      return (
        <img
          src={resolveAsset(custom)}
          alt={alt}
          width={size}
          height={size}
          className={`mc-pixelated${className ? ` ${className}` : ""}`}
          draggable={false}
          style={imgStyle}
        />
      );
    }
    return (
      <span
        className={className}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: size,
          height: size,
          flexShrink: 0,
          ...style,
        }}
      >
        {custom}
      </span>
    );
  }

  // 4. Built-in PNG icon resolved via assetBaseUrl
  if (isPngIcon(name)) {
    return (
      <img
        src={resolveAsset(MC_ICON_PATHS[name])}
        alt={alt}
        width={size}
        height={size}
        className={`mc-pixelated${className ? ` ${className}` : ""}`}
        draggable={false}
        style={imgStyle}
      />
    );
  }

  // 5. Direct URL-like string passed as `name`
  if (isUrlLike(name)) {
    return (
      <img
        src={resolveAsset(name)}
        alt={alt}
        width={size}
        height={size}
        className={`mc-pixelated${className ? ` ${className}` : ""}`}
        draggable={false}
        style={imgStyle}
      />
    );
  }

  // 6. Built-in SVG pixel glyph
  return (
    <span
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        flexShrink: 0,
        ...style,
      }}
    >
      <SvgGlyph name={name as BuiltInSvgIconName} size={size} color={color} />
    </span>
  );
};
