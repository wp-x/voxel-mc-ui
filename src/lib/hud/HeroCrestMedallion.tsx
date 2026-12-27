import React from "react";
import type { McBaseProps } from "../core";

export interface HeroCrestMedallionProps extends McBaseProps {
  badgeValue: string | number;
  badgeUnit?: string;
  accent?: string;
  accentSecondary?: string;
  isFinale?: boolean;
  size?: number;
  bumpFlash?: number;
  sheenProgress?: number;
  scaleX?: number;
  scaleY?: number;
  rotateDeg?: number;
  label?: string;
}

const OCTA_CLIP =
  "polygon(28% 0%, 72% 0%, 100% 28%, 100% 72%, 72% 100%, 28% 100%, 0% 72%, 0% 28%)";

export const HeroCrestMedallion: React.FC<HeroCrestMedallionProps> = ({
  badgeValue,
  badgeUnit,
  accent = "var(--mc-accent, #FFD859)",
  accentSecondary = "var(--mc-accent-secondary, #FFF099)",
  isFinale = false,
  size = 104,
  bumpFlash = 0,
  sheenProgress,
  scaleX = 1,
  scaleY = 1,
  rotateDeg = 0,
  label,
  className,
  style,
}) => {
  const outerBorder = Math.max(3, Math.round(size * 0.04));
  const rimPad = Math.max(5, Math.round(size * 0.075));
  const crownSize = Math.max(10, Math.round(size * 0.14));
  const rivetSize = Math.max(4, Math.round(size * 0.055));
  const valueStr = String(badgeValue);
  const valueFontSize =
    valueStr.length >= 4
      ? Math.round(size * 0.22)
      : valueStr.length === 3
        ? Math.round(size * 0.27)
        : Math.round(size * 0.34);
  const unitFontSize = Math.max(10, Math.round(size * 0.135));
  const clampedFlash = Math.max(0, Math.min(1, bumpFlash));

  return (
    <div
      className={className}
      role="img"
      aria-label={label ?? `${valueStr}${badgeUnit ?? ""}`}
      style={{
        position: "relative",
        width: size,
        height: size,
        flexShrink: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        transform: `scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)}) rotate(${rotateDeg.toFixed(2)}deg)`,
        transformOrigin: "center center",
        filter: isFinale
          ? "drop-shadow(0 0 18px rgba(169, 120, 248, 0.58)) drop-shadow(0 6px 10px rgba(0,0,0,0.6))"
          : "drop-shadow(0 6px 10px rgba(0,0,0,0.58))",
        ...style,
      }}
    >
      {/* Ambient octagonal aura glow */}
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: -Math.round(size * 0.1),
          clipPath: OCTA_CLIP,
          background: isFinale
            ? "radial-gradient(circle, rgba(169,120,248,0.48) 0%, rgba(255,213,79,0.28) 48%, transparent 72%)"
            : `radial-gradient(circle, color-mix(in srgb, ${accent} 34%, transparent) 0%, transparent 70%)`,
          pointerEvents: "none",
        }}
      />

      {/* Top crown diamond */}
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          top: -Math.round(crownSize * 0.36),
          left: "50%",
          width: crownSize,
          height: crownSize,
          transform: "translateX(-50%) rotate(45deg)",
          background: isFinale
            ? "linear-gradient(135deg, #FFFFFF 0%, #C59BFF 48%, #7033D6 100%)"
            : `linear-gradient(135deg, #FFFFFF 0%, ${accentSecondary} 45%, ${accent} 100%)`,
          border: "2px solid #0A0E0F",
          boxShadow: "0 0 8px rgba(255, 248, 216, 0.65)",
          zIndex: 5,
          pointerEvents: "none",
        }}
      />

      {/* Bottom crown diamond */}
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          bottom: -Math.round(crownSize * 0.36),
          left: "50%",
          width: Math.max(8, Math.round(crownSize * 0.82)),
          height: Math.max(8, Math.round(crownSize * 0.82)),
          transform: "translateX(-50%) rotate(45deg)",
          background: isFinale
            ? "linear-gradient(135deg, #FFD54F 0%, #A978F8 65%, #3B1A70 100%)"
            : `linear-gradient(135deg, ${accentSecondary} 0%, ${accent} 65%, #6A4910 100%)`,
          border: "2px solid #0A0E0F",
          zIndex: 5,
          pointerEvents: "none",
        }}
      />

      {/* Ink black outer shell */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          padding: outerBorder,
          background: "#0A0E0F",
          clipPath: OCTA_CLIP,
        }}
      >
        {/* Faceted outer jewel bevel */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            padding: rimPad,
            clipPath: OCTA_CLIP,
            background: isFinale
              ? `linear-gradient(145deg, #FFF8D8 0%, #FFD54F 26%, #A978F8 64%, #3D1F6B 100%)`
              : `linear-gradient(145deg, #FFF8D8 0%, ${accentSecondary} 24%, ${accent} 58%, #473719 100%)`,
            boxShadow:
              "inset 2px 2px 0 rgba(255,255,255,0.65), inset -2px -2px 0 rgba(0,0,0,0.45)",
          }}
        >
          {/* Corner rivets on bevel ring */}
          {[
            { top: "17%", left: "17%" },
            { top: "17%", right: "17%" },
            { bottom: "17%", left: "17%" },
            { bottom: "17%", right: "17%" },
          ].map((pos, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              style={{
                position: "absolute",
                width: rivetSize,
                height: rivetSize,
                background: "#FFF8D8",
                border: "1px solid #0A0E0F",
                boxShadow: "1px 1px 0 rgba(0,0,0,0.5)",
                zIndex: 4,
                pointerEvents: "none",
                ...pos,
              }}
            />
          ))}

          {/* Dark faceted inner jewel face */}
          <div
            style={{
              position: "relative",
              width: "100%",
              height: "100%",
              clipPath: OCTA_CLIP,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              background: isFinale
                ? "radial-gradient(circle at 38% 30%, #4E2F82 0%, #24143E 58%, #140B24 100%)"
                : "radial-gradient(circle at 38% 28%, #4B6A6A 0%, #243838 56%, #131F20 100%)",
              border: "2px solid #0A0E0F",
            }}
          >
            {/* Subtle top-left facet highlight */}
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 45%, rgba(0,0,0,0.26) 100%)",
                pointerEvents: "none",
              }}
            />

            {/* Numeral / Badge Value */}
            <span
              style={{
                position: "relative",
                zIndex: 2,
                fontFamily: "var(--mc-font-numeral)",
                fontWeight: 900,
                fontSize: valueFontSize,
                lineHeight: 0.96,
                color: "#FFFDF5",
                textShadow: isFinale
                  ? "0 0 12px rgba(197,155,255,0.85), 2px 2px 0 #140B24"
                  : `0 0 10px color-mix(in srgb, ${accent} 60%, transparent), 2px 2px 0 #0A0E0F`,
                letterSpacing: -0.5,
              }}
            >
              {valueStr}
            </span>

            {/* Optional Unit */}
            {badgeUnit && (
              <span
                style={{
                  position: "relative",
                  zIndex: 2,
                  marginTop: 2,
                  fontWeight: 800,
                  fontSize: unitFontSize,
                  lineHeight: 1.05,
                  color: accentSecondary,
                  textShadow: "1px 1px 0 #0A0E0F",
                  letterSpacing: 1,
                }}
              >
                {badgeUnit}
              </span>
            )}

            {/* Diagonal specular sheen sweep */}
            {sheenProgress !== undefined && sheenProgress > 0 && sheenProgress < 1 && (
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  top: "-30%",
                  bottom: "-30%",
                  left: `${-45 + sheenProgress * 185}%`,
                  width: "36%",
                  transform: "skewX(-24deg)",
                  background:
                    "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.78) 50%, transparent 100%)",
                  pointerEvents: "none",
                  zIndex: 3,
                }}
              />
            )}

            {/* Bump impact white flash */}
            {clampedFlash > 0 && (
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "rgba(255, 255, 255, 0.94)",
                  opacity: clampedFlash,
                  pointerEvents: "none",
                  zIndex: 6,
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
