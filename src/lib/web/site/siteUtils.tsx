import React from "react";
import { MC_BIOME_THEMES, useMcUi } from "../../core";

export function useIsLightTheme(): boolean {
  const { theme } = useMcUi();
  return Boolean(MC_BIOME_THEMES[theme]?.isLight);
}

export const CHAMFER_XS =
  "polygon(4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px), 0 4px)";

export const CHAMFER_SM =
  "polygon(5px 0, calc(100% - 5px) 0, 100% 5px, 100% calc(100% - 5px), calc(100% - 5px) 100%, 5px 100%, 0 calc(100% - 5px), 0 5px)";

export const CHAMFER_MD =
  "polygon(7px 0, calc(100% - 7px) 0, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 0 calc(100% - 7px), 0 7px)";

export const CHAMFER_LG =
  "polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(raw: string): boolean {
  return EMAIL_REGEX.test(raw.trim());
}

/** Crisp 16x16 pixel sun glyph (zero-dependency inline SVG). */
export const PixelSunGlyph: React.FC<{ size?: number; color?: string }> = ({
  size = 16,
  color = "currentColor",
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    style={{ display: "block", flexShrink: 0 }}
  >
    <rect x="7" y="1" width="2" height="2" fill={color} />
    <rect x="7" y="13" width="2" height="2" fill={color} />
    <rect x="1" y="7" width="2" height="2" fill={color} />
    <rect x="13" y="7" width="2" height="2" fill={color} />
    <rect x="3" y="3" width="2" height="2" fill={color} />
    <rect x="11" y="3" width="2" height="2" fill={color} />
    <rect x="3" y="11" width="2" height="2" fill={color} />
    <rect x="11" y="11" width="2" height="2" fill={color} />
    <path d="M6 5h4v1h1v4h-1v1H6v-1H5V6h1V5z" fill={color} />
  </svg>
);

/** Crisp 16x16 pixel crescent moon & sparkle glyph. */
export const PixelMoonGlyph: React.FC<{ size?: number; color?: string }> = ({
  size = 16,
  color = "currentColor",
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    style={{ display: "block", flexShrink: 0 }}
  >
    <path
      d="M5 2h4v1H7v1H6v2H5v4h1v2h1v1h2v1H5v-1H4v-1H3v-2H2V6h1V4h1V3h1V2zm5 9h2v1h-2v-1z"
      fill={color}
    />
    <path d="M12 2h1v2h2v1h-2v2h-1V5h-2V4h2V2z" fill={color} />
  </svg>
);

/** Crisp 16x16 pixel hamburger menu glyph. */
export const PixelMenuGlyph: React.FC<{ size?: number; color?: string }> = ({
  size = 18,
  color = "currentColor",
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    style={{ display: "block", flexShrink: 0 }}
  >
    <rect x="2" y="3" width="12" height="2" fill={color} />
    <rect x="2" y="7" width="12" height="2" fill={color} />
    <rect x="2" y="11" width="12" height="2" fill={color} />
  </svg>
);

/** Crisp 16x16 pixel RSS broadcast glyph. */
export const PixelRssGlyph: React.FC<{ size?: number; color?: string }> = ({
  size = 14,
  color = "currentColor",
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    style={{ display: "block", flexShrink: 0 }}
  >
    <rect x="2" y="11" width="3" height="3" fill={color} />
    <path d="M2 7h3v1h2v1h1v2h1v3H7v-3H6v-1H5V9H2V7z" fill={color} />
    <path d="M2 2h4v1h3v1h2v2h1v2h1v6h-2V9h-1V7H9V6H7V5H5V4H2V2z" fill={color} />
  </svg>
);

/** Crisp 16x16 pixel arrow-up glyph. */
export const PixelArrowUpGlyph: React.FC<{ size?: number; color?: string }> = ({
  size = 14,
  color = "currentColor",
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    style={{ display: "block", flexShrink: 0 }}
  >
    <path d="M7 2h2v2h2v2h2v2h-2V6H9v8H7V6H5v2H3V6h2V4h2V2z" fill={color} />
  </svg>
);

/** Crisp 16x16 pixel external arrow glyph. */
export const PixelExternalGlyph: React.FC<{ size?: number; color?: string }> = ({
  size = 12,
  color = "currentColor",
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    style={{ display: "block", flexShrink: 0 }}
  >
    <path d="M8 2h6v6h-2V5.4l-5.3 5.3-1.4-1.4L10.6 4H8V2z" fill={color} />
    <path d="M3 4h3v2H5v5h5v-1h2v3H3V4z" fill={color} />
  </svg>
);
