import React from "react";
import { MC_ILLUSTRATIONS, useMcUi } from "../core";
import type { BuiltInIllustrationName, McBaseProps } from "../core";

export interface PixelIllustrationProps extends McBaseProps {
  /** Built-in high-resolution pixel-art banner or transparent vignette ID. */
  name?: BuiltInIllustrationName;
  /** Custom image source URL (overrides `name`). */
  src?: string;
  alt?: string;
  /** Border treatment around the artwork. */
  frame?: "none" | "notched" | "gilded" | "plaque";
  /** Explicit CSS aspect-ratio (defaults to the built-in asset ratio). */
  aspectRatio?: string | number;
  maxWidth?: number | string;
  objectFit?: "cover" | "contain";
  /** Enable gentle RPG floating bob animation for transparent vignettes. */
  floatIdle?: boolean;
  /** Optional corner badge label (e.g. `"16:9 HD"`). */
  badge?: string;
  /** Optional caption rendered below the artwork. */
  caption?: React.ReactNode;
}

const CHAMFER_CLIP =
  "polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)";

const FLOAT_KEYFRAMES = `
@keyframes mc-illu-float {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50% { transform: translate3d(0, -6px, 0); }
}
`;

export const PixelIllustration: React.FC<PixelIllustrationProps> = ({
  name,
  src,
  alt,
  frame = "none",
  aspectRatio,
  maxWidth,
  objectFit,
  floatIdle = false,
  badge,
  caption,
  className,
  style,
}) => {
  const { resolveAsset, reducedMotion } = useMcUi();

  const meta = name ? MC_ILLUSTRATIONS[name] : undefined;
  const resolvedSrc = src ? resolveAsset(src) : meta ? resolveAsset(meta.src) : "";
  if (!resolvedSrc) return null;

  const isTransparent = meta?.transparent ?? false;
  const resolvedFit = objectFit ?? (isTransparent ? "contain" : "cover");
  const resolvedRatio = aspectRatio ?? (meta ? `${meta.width} / ${meta.height}` : undefined);
  const resolvedAlt = alt ?? meta?.label ?? "";

  const isFramed = frame !== "none";

  const frameWrapperStyle: React.CSSProperties =
    frame === "gilded"
      ? {
          padding: 4,
          background: "linear-gradient(135deg, #FFF3B0 0%, #D99B26 50%, #7A4F0B 100%)",
          clipPath: CHAMFER_CLIP,
          boxShadow: "var(--mc-shadow-md)",
        }
      : frame === "notched"
        ? {
            padding: 3,
            background: "var(--mc-card-border-outer)",
            border: "2px solid var(--mc-card-border-inner)",
            boxShadow: "var(--mc-shadow-md)",
          }
        : frame === "plaque"
          ? {
              padding: 4,
              background: "linear-gradient(180deg, var(--mc-plaque-top), var(--mc-plaque-bot))",
              border: "2px solid var(--mc-plaque-border)",
              clipPath: CHAMFER_CLIP,
              boxShadow: "var(--mc-shadow-md)",
            }
          : {};

  return (
    <figure
      className={className}
      style={{
        margin: 0,
        width: "100%",
        maxWidth,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        ...style,
      }}
    >
      {floatIdle && !reducedMotion && <style>{FLOAT_KEYFRAMES}</style>}
      <div
        style={{
          position: "relative",
          width: "100%",
          ...frameWrapperStyle,
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            aspectRatio: resolvedRatio,
            overflow: "hidden",
            background: isTransparent
              ? "transparent"
              : "var(--mc-bg-sunken)",
            clipPath: frame === "gilded" || frame === "plaque" ? CHAMFER_CLIP : undefined,
          }}
        >
          <img
            src={resolvedSrc}
            alt={resolvedAlt}
            width={meta?.width}
            height={meta?.height}
            draggable={false}
            className="mc-pixelated"
            style={{
              width: "100%",
              height: "100%",
              objectFit: resolvedFit,
              display: "block",
              imageRendering: "pixelated",
              filter: isTransparent ? "drop-shadow(0 10px 18px rgba(0,0,0,0.32))" : undefined,
              animation:
                floatIdle && !reducedMotion ? "mc-illu-float 3.6s ease-in-out infinite" : undefined,
            }}
          />
          {badge && (
            <span
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                padding: "3px 8px",
                fontFamily: "var(--mc-font-mono)",
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: "0.04em",
                color: "#FFF8D8",
                background: "rgba(12, 18, 20, 0.84)",
                border: "1px solid rgba(255, 216, 89, 0.55)",
                textShadow: "none",
              }}
            >
              {badge}
            </span>
          )}
        </div>
      </div>

      {caption && (
        <figcaption
          style={{
            fontFamily: "var(--mc-font-pixel)",
            fontSize: 12,
            lineHeight: 1.5,
            color: "var(--mc-text-muted)",
            textAlign: isFramed ? "center" : "left",
          }}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
};
