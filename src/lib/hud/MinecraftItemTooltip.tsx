import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  MC_RARITY_SPECS,
  PixelIcon,
  useIsomorphicLayoutEffect,
  useMcPortalHost,
  type CustomIconName,
  type McBaseProps,
  type RarityTier,
} from "../core";

export interface ItemStatModifier {
  label: string;
  value: string;
  color?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  icon?: CustomIconName;
  src?: string;
  rarity?: RarityTier;
  category?: string;
  description?: string;
  lore?: string;
  stats?: ItemStatModifier[];
  quantity?: number;
  maxStack?: number;
  durability?: number;
  cooldown?: number;
  enchanted?: boolean;
}

export interface MinecraftItemTooltipProps extends McBaseProps {
  item: InventoryItem;
  visible?: boolean;
  x?: number;
  y?: number;
  anchorRect?: { left: number; top: number; right: number; bottom: number } | null;
  offsetX?: number;
  offsetY?: number;
  inline?: boolean;
}

const VIEWPORT_MARGIN = 12;

export const MinecraftItemTooltip: React.FC<MinecraftItemTooltipProps> = ({
  item,
  visible = true,
  x,
  y,
  anchorRect,
  offsetX = 16,
  offsetY = 16,
  inline = false,
  className,
  style,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const portalHost = useMcPortalHost();
  const [coords, setCoords] = useState<{ left: number; top: number }>(() => ({
    left: x ?? anchorRect?.right ?? 0,
    top: y ?? anchorRect?.top ?? 0,
  }));

  useIsomorphicLayoutEffect(() => {
    if (inline || !visible || typeof window === "undefined") return;
    const el = ref.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let desiredLeft = 0;
    let desiredTop = 0;

    if (x !== undefined && y !== undefined) {
      desiredLeft = x + offsetX;
      desiredTop = y + offsetY;
      if (desiredLeft + rect.width > vw - VIEWPORT_MARGIN) {
        desiredLeft = x - rect.width - offsetX;
      }
      if (desiredTop + rect.height > vh - VIEWPORT_MARGIN) {
        desiredTop = y - rect.height - offsetY;
      }
    } else if (anchorRect) {
      desiredLeft = anchorRect.right + offsetX;
      desiredTop = anchorRect.top;
      if (desiredLeft + rect.width > vw - VIEWPORT_MARGIN) {
        desiredLeft = anchorRect.left - rect.width - offsetX;
      }
      if (desiredTop + rect.height > vh - VIEWPORT_MARGIN) {
        desiredTop = anchorRect.bottom - rect.height;
      }
    }

    const clampedLeft = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vw - rect.width - VIEWPORT_MARGIN, desiredLeft)
    );
    const clampedTop = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vh - rect.height - VIEWPORT_MARGIN, desiredTop)
    );

    setCoords({ left: clampedLeft, top: clampedTop });
  }, [inline, visible, x, y, anchorRect, offsetX, offsetY, item.id]);

  if (!visible) return null;

  const rarity = MC_RARITY_SPECS[item.rarity ?? "common"];

  const positioningStyle: React.CSSProperties = inline
    ? { position: "relative", display: "inline-block" }
    : {
        position: "fixed",
        left: coords.left,
        top: coords.top,
        zIndex: 9999,
        pointerEvents: "none",
      };

  const tooltipNode = (
    <div
      ref={ref}
      role="tooltip"
      className={className}
      style={{
        ...positioningStyle,
        minWidth: 210,
        maxWidth: 300,
        padding: 3,
        background: "#100110",
        boxShadow: "0 10px 24px rgba(0, 0, 0, 0.72), 3px 3px 0 rgba(10, 0, 14, 0.85)",
        ...style,
      }}
    >
      {/* Inner double purple gradient border (#5000FF -> #28007F) */}
      <div
        style={{
          padding: 2,
          background: "linear-gradient(180deg, #5000FF 0%, #3A00BF 52%, #28007F 100%)",
        }}
      >
        <div
          style={{
            padding: "9px 12px 10px",
            background:
              "linear-gradient(180deg, rgba(22, 4, 28, 0.98) 0%, rgba(16, 1, 16, 0.98) 100%)",
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          {/* Icon preview + Title & Stack */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
              {(item.icon || item.src) && (
                <span
                  aria-hidden="true"
                  style={{
                    width: 28,
                    height: 28,
                    flexShrink: 0,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: rarity.bg,
                    border: `1.5px solid ${rarity.border}`,
                    boxShadow: `inset 1px 1px 0 rgba(255,255,255,0.16), 0 0 8px ${rarity.glow}`,
                  }}
                >
                  {item.icon ? (
                    <PixelIcon name={item.icon} size={20} alt="" />
                  ) : (
                    <img
                      src={item.src}
                      alt=""
                      className="mc-pixelated"
                      draggable={false}
                      style={{ width: 20, height: 20, objectFit: "contain" }}
                    />
                  )}
                </span>
              )}
              <span
                style={{
                  fontWeight: 900,
                  fontSize: 15,
                  color: rarity.color,
                  textShadow: `0 0 8px ${rarity.glow}, 2px 2px 0 #09000B`,
                  lineHeight: 1.25,
                  fontStyle: item.enchanted ? "italic" : "normal",
                }}
              >
                {item.name}
              </span>
            </div>
            {item.quantity !== undefined && item.maxStack !== undefined && (
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 11,
                  color: "#A89BB5",
                  whiteSpace: "nowrap",
                }}
              >
                {item.quantity}/{item.maxStack}
              </span>
            )}
          </div>

          {/* Category & Rarity tags */}
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "1px 6px",
                fontSize: 10,
                fontWeight: 800,
                color: rarity.color,
                background: rarity.bg,
                border: `1px solid ${rarity.border}`,
                lineHeight: 1.3,
              }}
            >
              {rarity.label}
            </span>
            {item.category && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "1px 6px",
                  fontSize: 10,
                  fontWeight: 700,
                  color: "#D3C8E6",
                  background: "rgba(62, 42, 92, 0.55)",
                  border: "1px solid rgba(138, 102, 204, 0.45)",
                  lineHeight: 1.3,
                }}
              >
                {item.category}
              </span>
            )}
            {item.enchanted && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "1px 6px",
                  fontSize: 10,
                  fontWeight: 800,
                  color: "#C59BFF",
                  background: "rgba(80, 0, 255, 0.25)",
                  border: "1px solid rgba(169, 120, 248, 0.65)",
                  lineHeight: 1.3,
                }}
              >
                附魔
              </span>
            )}
          </div>

          {/* Flavor description */}
          {item.description && (
            <p
              style={{
                margin: 0,
                fontSize: 12,
                lineHeight: 1.5,
                color: "#CFC8D9",
                textShadow: "1px 1px 0 #09000B",
              }}
            >
              {item.description}
            </p>
          )}

          {/* Stat modifiers */}
          {item.stats && item.stats.length > 0 && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 3,
                paddingTop: 5,
                borderTop: "1px dashed rgba(120, 74, 210, 0.45)",
              }}
            >
              {item.stats.map((stat, idx) => (
                <div
                  key={`${stat.label}-${idx}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    fontSize: 12,
                    lineHeight: 1.3,
                  }}
                >
                  <span style={{ color: "#9C92B0" }}>{stat.label}</span>
                  <span
                    style={{
                      fontFamily: "var(--mc-font-numeral)",
                      fontWeight: 800,
                      color: stat.color ?? "#5AF0A4",
                      textShadow: "1px 1px 0 #09000B",
                    }}
                  >
                    {stat.value}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Durability */}
          {item.durability !== undefined && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: 11,
                fontFamily: "var(--mc-font-mono)",
                color:
                  item.durability > 0.5
                    ? "#5AF0A4"
                    : item.durability > 0.25
                      ? "#FFD54F"
                      : "#EF5350",
                paddingTop: item.stats?.length ? 2 : 4,
                borderTop: item.stats?.length ? "none" : "1px dashed rgba(120, 74, 210, 0.35)",
              }}
            >
              <span>耐久度</span>
              <span>{Math.round(Math.max(0, Math.min(1, item.durability)) * 100)}%</span>
            </div>
          )}

          {/* Italic lore */}
          {item.lore && (
            <div
              style={{
                fontSize: 11,
                fontStyle: "italic",
                color: "#9B83C2",
                lineHeight: 1.4,
                paddingTop: 3,
                borderTop: "1px solid rgba(80, 0, 255, 0.28)",
              }}
            >
              “{item.lore}”
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (!inline && portalHost) {
    return createPortal(tooltipNode, portalHost);
  }
  return tooltipNode;
};
