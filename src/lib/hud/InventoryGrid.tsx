import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMcUi, type McBaseProps } from "../core";
import { ItemSlot } from "./ItemSlot";
import { MinecraftItemTooltip, type InventoryItem } from "./MinecraftItemTooltip";

export interface InventoryGridProps extends McBaseProps {
  items: Array<InventoryItem | null>;
  mode?: "hotbar" | "grid";
  columns?: number;
  rows?: number;
  slotSize?: number;
  gap?: number;
  selectedIndex?: number | null;
  defaultSelectedIndex?: number | null;
  onSelect?: (index: number, item: InventoryItem | null) => void;
  allowSwap?: boolean;
  allowDragDrop?: boolean;
  allowStackMerge?: boolean;
  allowRightClickSplit?: boolean;
  onSlotContextMenu?: (
    index: number,
    item: InventoryItem | null,
    e: React.MouseEvent
  ) => void;
  onSwap?: (fromIndex: number, toIndex: number, nextItems: Array<InventoryItem | null>) => void;
  onItemsChange?: (nextItems: Array<InventoryItem | null>) => void;
  enableNumberHotkeys?: boolean;
  showHotkeys?: boolean;
  showTooltip?: boolean;
  title?: string;
}

function swapOrMergeSlots(
  slots: Array<InventoryItem | null>,
  from: number,
  to: number,
  allowStackMerge: boolean
): { next: Array<InventoryItem | null>; merged: boolean } {
  const next = [...slots];
  const src = next[from];
  const dst = next[to];

  if (allowStackMerge && src && dst && src.id === dst.id) {
    const maxStack = dst.maxStack ?? src.maxStack ?? 64;
    const srcQty = src.quantity ?? 1;
    const dstQty = dst.quantity ?? 1;
    if (dstQty < maxStack) {
      const transferable = Math.min(srcQty, maxStack - dstQty);
      next[to] = { ...dst, quantity: dstQty + transferable };
      const remainder = srcQty - transferable;
      next[from] = remainder > 0 ? { ...src, quantity: remainder } : null;
      return { next, merged: true };
    }
  }

  next[from] = dst;
  next[to] = src;
  return { next, merged: false };
}

export const InventoryGrid: React.FC<InventoryGridProps> = ({
  items,
  mode = "grid",
  columns,
  rows,
  slotSize = 60,
  gap = 6,
  selectedIndex: controlledSelected,
  defaultSelectedIndex,
  onSelect,
  allowSwap = false,
  allowDragDrop,
  allowStackMerge = true,
  allowRightClickSplit = false,
  onSlotContextMenu,
  onSwap,
  onItemsChange,
  enableNumberHotkeys,
  showHotkeys,
  showTooltip = true,
  title,
  className,
  style,
}) => {
  const { playSound } = useMcUi();

  const resolvedCols = columns ?? (mode === "hotbar" ? 9 : 5);
  const resolvedHotkeys = showHotkeys ?? mode === "hotbar";
  const resolvedEnableKeys = enableNumberHotkeys ?? mode === "hotbar";
  const resolvedDragDrop = allowDragDrop ?? allowSwap;

  const propSig = useMemo(
    () => items.map((it) => (it ? `${it.id}:${it.quantity ?? ""}:${it.durability ?? ""}:${it.cooldown ?? ""}` : "")).join("|"),
    [items]
  );
  const prevPropSigRef = useRef<string>(propSig);
  const [internalItems, setInternalItems] = useState<Array<InventoryItem | null>>(items);
  useEffect(() => {
    if (onItemsChange) {
      prevPropSigRef.current = propSig;
      return;
    }
    if (propSig !== prevPropSigRef.current) {
      prevPropSigRef.current = propSig;
      setInternalItems(items);
    }
  }, [items, propSig, onItemsChange]);

  const activeItems = onItemsChange ? items : internalItems;

  const totalSlots = useMemo(() => {
    if (rows !== undefined) return Math.max(activeItems.length, resolvedCols * rows);
    if (mode === "hotbar") return Math.max(resolvedCols, activeItems.length);
    const neededRows = Math.max(1, Math.ceil(activeItems.length / resolvedCols));
    return neededRows * resolvedCols;
  }, [activeItems.length, mode, resolvedCols, rows]);

  const paddedSlots = useMemo(() => {
    const out: Array<InventoryItem | null> = [];
    for (let i = 0; i < totalSlots; i++) {
      out.push(activeItems[i] ?? null);
    }
    return out;
  }, [activeItems, totalSlots]);

  const [uncontrolledSelected, setUncontrolledSelected] = useState<number | null>(
    defaultSelectedIndex !== undefined ? defaultSelectedIndex : mode === "hotbar" ? 0 : null
  );
  const selectedIdx = controlledSelected !== undefined ? controlledSelected : uncontrolledSelected;

  const [swapFrom, setSwapFrom] = useState<number | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const dragFromRef = useRef<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const selectIndex = useCallback(
    (idx: number) => {
      if (controlledSelected === undefined) {
        setUncontrolledSelected(idx);
      }
      onSelect?.(idx, paddedSlots[idx] ?? null);
    },
    [controlledSelected, onSelect, paddedSlots]
  );

  // Number key hotkeys 1..9 and Escape to cancel pending swap
  useEffect(() => {
    if (!resolvedEnableKeys && swapFrom === null) return undefined;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "Escape" && swapFrom !== null) {
        setSwapFrom(null);
        playSound("tick");
        return;
      }

      if (resolvedEnableKeys && e.key >= "1" && e.key <= "9") {
        const idx = Number(e.key) - 1;
        if (idx < totalSlots) {
          selectIndex(idx);
          playSound("tick");
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [resolvedEnableKeys, swapFrom, totalSlots, selectIndex, playSound]);

  const commitTransfer = useCallback(
    (fromIdx: number, toIdx: number) => {
      if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
      if (fromIdx >= paddedSlots.length || toIdx >= paddedSlots.length) return;
      const { next, merged } = swapOrMergeSlots(paddedSlots, fromIdx, toIdx, allowStackMerge);
      if (!onItemsChange) {
        setInternalItems(next);
      }
      onItemsChange?.(next);
      onSwap?.(fromIdx, toIdx, next);
      selectIndex(toIdx);
      playSound(merged ? "tick" : "click");
    },
    [paddedSlots, allowStackMerge, onItemsChange, onSwap, selectIndex, playSound]
  );

  const handleSlotClick = (idx: number) => {
    if (!allowSwap) {
      selectIndex(idx);
      playSound("click");
      return;
    }

    if (swapFrom === null) {
      setSwapFrom(idx);
      selectIndex(idx);
      playSound("tick");
      return;
    }

    if (swapFrom === idx) {
      setSwapFrom(null);
      selectIndex(idx);
      playSound("click");
      return;
    }

    commitTransfer(swapFrom, idx);
    setSwapFrom(null);
  };

  const handleSlotContextMenu = (idx: number, e: React.MouseEvent<HTMLButtonElement>) => {
    const item = paddedSlots[idx] ?? null;
    onSlotContextMenu?.(idx, item, e);
    if (!allowRightClickSplit || e.defaultPrevented) return;

    const qty = item?.quantity ?? 1;
    if (!item || qty < 2) return;
    const emptyIdx = paddedSlots.findIndex((s, i) => i !== idx && s === null);
    if (emptyIdx === -1) return;

    e.preventDefault();
    const splitQty = Math.ceil(qty / 2);
    const remainQty = qty - splitQty;
    const next = [...paddedSlots];
    next[idx] = { ...item, quantity: remainQty };
    next[emptyIdx] = { ...item, quantity: splitQty };

    if (!onItemsChange) {
      setInternalItems(next);
    }
    onItemsChange?.(next);
    selectIndex(emptyIdx);
    playSound("tick");
  };

  const hoveredItem = hoveredSlot !== null ? paddedSlots[hoveredSlot] : null;

  return (
    <div
      className={className}
      role="region"
      aria-label={title ?? (mode === "hotbar" ? "快捷物品栏" : "背包物品网格")}
      style={{
        display: "inline-flex",
        flexDirection: "column",
        gap: 8,
        padding: mode === "hotbar" ? 8 : 12,
        background:
          "linear-gradient(180deg, #989C9E 0%, #868A8C 55%, #737779 100%)",
        border: "3px solid #121416",
        boxShadow:
          "inset 3px 3px 0 #CFD4D4, inset -3px -3px 0 #4B4E50, var(--mc-shadow-lg)",
        maxWidth: "100%",
        overflowX: "auto",
        ...style,
      }}
    >
      {(title || (allowSwap && swapFrom !== null)) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "0 2px",
          }}
        >
          {title ? (
            <span
              style={{
                fontWeight: 900,
                fontSize: 13,
                color: "#1B1E20",
                textShadow: "1px 1px 0 rgba(255,255,255,0.45)",
              }}
            >
              {title}
            </span>
          ) : (
            <span />
          )}
          {allowSwap && swapFrom !== null && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                color: "#0A1011",
                background: "#6BFFEC",
                border: "2px solid #0A1011",
                padding: "1px 7px",
                boxShadow: "2px 2px 0 rgba(0,0,0,0.4)",
              }}
            >
              已选中 #{swapFrom + 1}，点击目标槽位交换（ESC 取消）
            </span>
          )}
        </div>
      )}

      <div
        role="grid"
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${resolvedCols}, ${slotSize}px)`,
          gap,
        }}
      >
        {paddedSlots.map((item, idx) => (
          <ItemSlot
            key={`${idx}-${item?.id ?? "empty"}`}
            item={item}
            size={slotSize}
            selected={selectedIdx === idx}
            swapSource={(allowSwap && swapFrom === idx) || dragFrom === idx}
            dropActive={resolvedDragDrop && dropTarget === idx && dragFrom !== idx}
            draggable={resolvedDragDrop && Boolean(item)}
            hotkey={resolvedHotkeys && idx < 9 ? idx + 1 : undefined}
            onClick={() => handleSlotClick(idx)}
            onContextMenu={(e) => handleSlotContextMenu(idx, e)}
            onDragStart={(e) => {
              if (!resolvedDragDrop || !item) return;
              dragFromRef.current = idx;
              setDragFrom(idx);
              setSwapFrom(null);
              e.dataTransfer.effectAllowed = "move";
              try {
                e.dataTransfer.setData("text/plain", String(idx));
              } catch {
                // ignore browsers restricting custom dataTransfer in drag tests
              }
              playSound("tick");
            }}
            onDragOver={(e) => {
              if (!resolvedDragDrop) return;
              if (dragFromRef.current === null) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (dropTarget !== idx) setDropTarget(idx);
            }}
            onDragLeave={() => {
              if (dropTarget === idx) setDropTarget(null);
            }}
            onDrop={(e) => {
              if (!resolvedDragDrop) return;
              e.preventDefault();
              const rawFrom =
                dragFromRef.current ??
                (() => {
                  const parsed = Number.parseInt(e.dataTransfer.getData("text/plain"), 10);
                  return Number.isFinite(parsed) ? parsed : null;
                })();
              dragFromRef.current = null;
              setDragFrom(null);
              setDropTarget(null);
              if (rawFrom !== null && rawFrom !== idx) {
                commitTransfer(rawFrom, idx);
              }
            }}
            onDragEnd={() => {
              dragFromRef.current = null;
              setDragFrom(null);
              setDropTarget(null);
            }}
            onHoverChange={(isHovered, e) => {
              setHoveredSlot(isHovered ? idx : null);
              if (e) setCursor({ x: e.clientX, y: e.clientY });
            }}
            onMouseMove={(e) => {
              setCursor({ x: e.clientX, y: e.clientY });
            }}
          />
        ))}
      </div>

      {showTooltip && hoveredItem && dragFrom === null && (
        <MinecraftItemTooltip
          item={hoveredItem}
          visible
          x={cursor.x}
          y={cursor.y}
        />
      )}
    </div>
  );
};
