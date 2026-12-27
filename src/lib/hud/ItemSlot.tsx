import React, { useState } from "react";
import {
  MC_RARITY_SPECS,
  PixelIcon,
  useMcUi,
  type CustomIconName,
  type McBaseProps,
} from "../core";
import { MinecraftItemTooltip, type InventoryItem } from "./MinecraftItemTooltip";

export interface ItemSlotProps extends McBaseProps {
  item?: InventoryItem | null;
  size?: number;
  selected?: boolean;
  swapSource?: boolean;
  hotkey?: number | string;
  disabled?: boolean;
  showTooltipOnHover?: boolean;
  emptyIcon?: CustomIconName;
  emptyLabel?: string;
  dropActive?: boolean;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent<HTMLButtonElement>) => void;
  onDragOver?: (e: React.DragEvent<HTMLButtonElement>) => void;
  onDragLeave?: (e: React.DragEvent<HTMLButtonElement>) => void;
  onDrop?: (e: React.DragEvent<HTMLButtonElement>) => void;
  onDragEnd?: (e: React.DragEvent<HTMLButtonElement>) => void;
  onContextMenu?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onHoverChange?: (hovered: boolean, e?: React.MouseEvent<HTMLButtonElement>) => void;
  onMouseMove?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  ariaLabel?: string;
}

function durabilityColor(ratio: number): string {
  if (ratio > 0.55) return "#4EE89B";
  if (ratio > 0.28) return "#FFD54F";
  return "#EF5350";
}

export const ItemSlot: React.FC<ItemSlotProps> = ({
  item,
  size = 64,
  selected = false,
  swapSource = false,
  hotkey,
  disabled = false,
  showTooltipOnHover = false,
  emptyIcon,
  emptyLabel,
  dropActive = false,
  draggable = false,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
  onContextMenu,
  onClick,
  onHoverChange,
  onMouseMove,
  ariaLabel,
  className,
  style,
}) => {
  const { reducedMotion, playSound } = useMcUi();
  const [hovered, setHovered] = useState(false);
  const [cursor, setCursor] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const rarity = item ? MC_RARITY_SPECS[item.rarity ?? "common"] : null;
  const isMarquee = Boolean(rarity?.marquee);
  const iconSize = Math.max(20, Math.round(size * 0.62));
  const clampedDurability =
    item?.durability !== undefined ? Math.max(0, Math.min(1, item.durability)) : undefined;
  const clampedCooldown =
    item?.cooldown !== undefined ? Math.max(0, Math.min(1, item.cooldown)) : undefined;

  const computedAriaLabel =
    ariaLabel ??
    (item
      ? `${item.name}${rarity ? `（${rarity.label}）` : ""}${
          item.quantity && item.quantity > 1 ? ` ×${item.quantity}` : ""
        }${hotkey !== undefined ? `，快捷键 ${hotkey}` : ""}`
      : `空物品槽${hotkey !== undefined ? `，快捷键 ${hotkey}` : ""}`);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        draggable={draggable && !disabled}
        aria-pressed={selected}
        aria-label={computedAriaLabel}
        className={`mc-focusable${className ? ` ${className}` : ""}`}
        onClick={(e) => {
          if (disabled) return;
          onClick?.(e);
        }}
        onContextMenu={(e) => {
          if (disabled) return;
          onContextMenu?.(e);
        }}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onDragEnd={onDragEnd}
        onMouseEnter={(e) => {
          if (disabled) return;
          setHovered(true);
          setCursor({ x: e.clientX, y: e.clientY });
          playSound("hover");
          onHoverChange?.(true, e);
        }}
        onMouseMove={(e) => {
          if (disabled) return;
          setCursor({ x: e.clientX, y: e.clientY });
          onMouseMove?.(e);
        }}
        onMouseLeave={(e) => {
          setHovered(false);
          onHoverChange?.(false, e);
        }}
        style={{
          position: "relative",
          width: size,
          height: size,
          padding: 0,
          border: "none",
          cursor: disabled ? "not-allowed" : draggable && item ? "grab" : "pointer",
          background: "#121416",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          opacity: disabled ? 0.55 : 1,
          boxShadow: dropActive
            ? "0 0 0 2px #0A1011, 0 0 0 4px #6BFFEC, 0 0 0 6px #FFD54F, 0 0 16px rgba(107, 255, 236, 0.72)"
            : selected
              ? "0 0 0 2px #0A1011, 0 0 0 4px #FFD54F, 0 0 0 6px #FFFFFF, 0 0 14px rgba(255, 213, 79, 0.55)"
              : swapSource
                ? "0 0 0 2px #0A1011, 0 0 0 4px #6BFFEC, 0 0 12px rgba(107, 255, 236, 0.55)"
                : "2px 2px 0 rgba(0, 0, 0, 0.5)",
          zIndex: dropActive ? 4 : selected ? 3 : swapSource ? 2 : hovered ? 1 : 0,
          ...style,
        }}
      >
        {/* Recessed stone slot interior */}
        <span
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            background: dropActive
              ? "radial-gradient(circle at 50% 50%, rgba(107, 255, 236, 0.28) 0%, rgba(255, 213, 79, 0.14) 55%, rgba(36, 52, 54, 0.96) 100%)"
              : rarity
                ? `radial-gradient(circle at 50% 60%, ${rarity.glow} 0%, rgba(56, 59, 61, 0.94) 72%, rgba(44, 47, 49, 0.98) 100%)`
                : "linear-gradient(135deg, #3A3D3F 0%, #484C4E 100%)",
            boxShadow: hovered
              ? "inset 3px 3px 0 #1A1D1F, inset -3px -3px 0 #CBD1D1, inset 0 0 0 2px rgba(255,255,255,0.22)"
              : "inset 3px 3px 0 #1E2022, inset -3px -3px 0 #9FA4A6",
            border: dropActive
              ? "2px dashed #6BFFEC"
              : rarity && item
                ? `2px solid ${rarity.border}`
                : "2px solid #141719",
          }}
        >
          {/* Animated 4fps purple-gold marquee border for legendary/hidden */}
          {isMarquee && (
            <svg
              aria-hidden="true"
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              style={{
                position: "absolute",
                inset: -2,
                width: size,
                height: size,
                pointerEvents: "none",
                zIndex: 4,
              }}
            >
              <rect
                x={2}
                y={2}
                width={size - 4}
                height={size - 4}
                fill="none"
                stroke="#A978F8"
                strokeWidth={2.5}
              />
              <rect
                x={2}
                y={2}
                width={size - 4}
                height={size - 4}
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

          {/* Hotkey index micro-label */}
          {hotkey !== undefined && (
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                top: 3,
                left: 4,
                fontFamily: "var(--mc-font-mono)",
                fontWeight: 900,
                fontSize: Math.max(9, Math.round(size * 0.16)),
                lineHeight: 1,
                color: selected ? "#FFD54F" : "rgba(226, 234, 232, 0.75)",
                textShadow: "1px 1px 0 #0A0E0F",
                zIndex: 5,
                pointerEvents: "none",
              }}
            >
              {hotkey}
            </span>
          )}

          {/* Empty slot placeholder icon & micro-label */}
          {!item && (emptyIcon || emptyLabel) && (
            <span
              aria-hidden="true"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 2,
                opacity: dropActive ? 0.85 : 0.42,
                pointerEvents: "none",
              }}
            >
              {emptyIcon && (
                <PixelIcon
                  name={emptyIcon}
                  size={Math.max(16, Math.round(size * (emptyLabel ? 0.36 : 0.48)))}
                  color={dropActive ? "#6BFFEC" : "#9AB5B3"}
                />
              )}
              {emptyLabel && (
                <span
                  style={{
                    fontSize: Math.max(8, Math.round(size * 0.145)),
                    fontWeight: 800,
                    lineHeight: 1.05,
                    color: dropActive ? "#FFD54F" : "#C9D8D3",
                    textShadow: "1px 1px 0 #0A0E0F",
                    whiteSpace: "nowrap",
                  }}
                >
                  {emptyLabel}
                </span>
              )}
            </span>
          )}

          {/* Item Icon / Image */}
          {item && item.icon && (
            <PixelIcon
              name={item.icon}
              size={iconSize}
              alt=""
              style={{
                filter: item.enchanted
                  ? "drop-shadow(0 0 6px rgba(169, 120, 248, 0.75))"
                  : "drop-shadow(0 2px 0 rgba(0, 0, 0, 0.55))",
                transform: hovered && !reducedMotion ? "scale(1.08)" : "scale(1)",
                transition: reducedMotion ? "none" : "transform 110ms ease",
              }}
            />
          )}
          {item && !item.icon && item.src && (
            <img
              src={item.src}
              alt=""
              className="mc-pixelated"
              draggable={false}
              style={{
                width: iconSize,
                height: iconSize,
                objectFit: "contain",
                filter: item.enchanted
                  ? "drop-shadow(0 0 6px rgba(169, 120, 248, 0.75))"
                  : "drop-shadow(0 2px 0 rgba(0, 0, 0, 0.55))",
                transform: hovered && !reducedMotion ? "scale(1.08)" : "scale(1)",
                transition: reducedMotion ? "none" : "transform 110ms ease",
              }}
            />
          )}

          {/* Enchanted subtle shimmer */}
          {item?.enchanted && (
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(125deg, transparent 20%, rgba(197, 155, 255, 0.22) 50%, transparent 80%)",
                pointerEvents: "none",
              }}
            />
          )}

          {/* Cooldown vertical dark veil (0..1) */}
          {item && clampedCooldown !== undefined && clampedCooldown > 0 && (
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: `${clampedCooldown * 100}%`,
                background: "rgba(10, 12, 16, 0.68)",
                borderTop:
                  clampedCooldown < 0.99 ? "1px solid rgba(255, 255, 255, 0.55)" : "none",
                pointerEvents: "none",
                zIndex: 3,
              }}
            />
          )}

          {/* Durability color bar (green -> yellow -> red) */}
          {item && clampedDurability !== undefined && clampedDurability < 1 && (
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                left: 5,
                right: 5,
                bottom: 4,
                height: 4,
                background: "#0B0D0F",
                border: "1px solid #050708",
                zIndex: 5,
                pointerEvents: "none",
              }}
            >
              <span
                style={{
                  display: "block",
                  height: "100%",
                  width: `${clampedDurability * 100}%`,
                  background: durabilityColor(clampedDurability),
                }}
              />
            </span>
          )}

          {/* Stack quantity badge (bottom-right hard shadow) */}
          {item && item.quantity !== undefined && item.quantity > 1 && (
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                right: 4,
                bottom: clampedDurability !== undefined && clampedDurability < 1 ? 9 : 2,
                fontFamily: "var(--mc-font-numeral)",
                fontWeight: 900,
                fontSize: Math.max(11, Math.round(size * 0.22)),
                lineHeight: 1,
                color: "#FFFFFF",
                textShadow: "2px 2px 0 #141414, -1px -1px 0 #141414",
                zIndex: 6,
                pointerEvents: "none",
              }}
            >
              {item.quantity}
            </span>
          )}

          {/* Swap source indicator corner */}
          {swapSource && (
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                top: 2,
                right: 2,
                width: 7,
                height: 7,
                background: "#6BFFEC",
                border: "1px solid #0A1011",
                boxShadow: "0 0 6px #6BFFEC",
                zIndex: 6,
                pointerEvents: "none",
                animation: reducedMotion ? "none" : "mc-pulse-glow 0.7s ease-in-out infinite",
              }}
            />
          )}
        </span>
      </button>

      {showTooltipOnHover && item && hovered && (
        <MinecraftItemTooltip item={item} x={cursor.x} y={cursor.y} visible />
      )}
    </>
  );
};
