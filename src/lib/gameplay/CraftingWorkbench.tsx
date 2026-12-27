import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MC_RARITY_SPECS,
  PixelIcon,
  useMcUi,
  type CustomIconName,
  type McBaseProps,
} from "../core";
import { ItemSlot, type InventoryItem } from "../hud";

export interface CraftingRecipe {
  id: string;
  name: string;
  category?: string;
  /** 9-slot 3×3 pattern using ingredient IDs (null for empty). */
  pattern: Array<string | null>;
  /** Output item produced when crafted. */
  output: InventoryItem;
  /** Optional quantity override for output item. */
  outputQuantity?: number;
  /** Optional icon override displayed in the recipe book. */
  icon?: CustomIconName;
  /** Match trimmed shape at any offset in the 3×3 grid (default: true). */
  allowOffset?: boolean;
  /** Match ingredient counts regardless of position (default: false). */
  shapeless?: boolean;
}

export interface CraftingWorkbenchProps extends McBaseProps {
  recipes: CraftingRecipe[];
  /** Quick-pick ingredient palette rendered below the crafting grid. */
  ingredientsPalette?: InventoryItem[];
  /** Initial 9-slot grid (uncontrolled mode). */
  initialGrid?: Array<InventoryItem | null>;
  /** Controlled 9-slot grid. */
  grid?: Array<InventoryItem | null>;
  onGridChange?: (nextGrid: Array<InventoryItem | null>) => void;
  onCraft?: (recipe: CraftingRecipe, outputItem: InventoryItem) => void;
  title?: string;
  showRecipeBook?: boolean;
  slotSize?: number;
  craftLabel?: string;
}

function normalizeGrid(input?: Array<InventoryItem | null>): Array<InventoryItem | null> {
  const out: Array<InventoryItem | null> = [];
  for (let i = 0; i < 9; i++) {
    out.push(input?.[i] ?? null);
  }
  return out;
}

function trimShape(pattern: Array<string | null>): string {
  let minR = 3;
  let maxR = -1;
  let minC = 3;
  let maxC = -1;
  for (let i = 0; i < 9; i++) {
    if (!pattern[i]) continue;
    const r = Math.floor(i / 3);
    const c = i % 3;
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
    if (c < minC) minC = c;
    if (c > maxC) maxC = c;
  }
  if (maxR === -1) return "";
  const rows: string[] = [];
  for (let r = minR; r <= maxR; r++) {
    const cols: string[] = [];
    for (let c = minC; c <= maxC; c++) {
      cols.push(pattern[r * 3 + c] ?? "_");
    }
    rows.push(cols.join(","));
  }
  return rows.join("|");
}

function exactKey(pattern: Array<string | null>): string {
  return pattern.map((v) => v ?? "_").join(",");
}

function multisetKey(pattern: Array<string | null>): string {
  return pattern
    .filter((v): v is string => Boolean(v))
    .sort()
    .join("|");
}

function matchRecipe(
  grid: Array<InventoryItem | null>,
  recipes: CraftingRecipe[]
): CraftingRecipe | null {
  const ids = grid.map((it) => it?.id ?? null);
  const nonEmptyCount = ids.filter(Boolean).length;
  if (nonEmptyCount === 0) return null;

  const gExact = exactKey(ids);
  const gTrim = trimShape(ids);
  const gMulti = multisetKey(ids);

  for (const recipe of recipes) {
    const pat = Array.from({ length: 9 }, (_, i) => recipe.pattern[i] ?? null);
    if (recipe.shapeless) {
      if (gMulti === multisetKey(pat)) return recipe;
      continue;
    }
    if (gExact === exactKey(pat)) return recipe;
    if (recipe.allowOffset !== false && gTrim === trimShape(pat)) return recipe;
  }
  return null;
}

const SPARK_VECTORS = [
  { dx: -44, dy: -36, color: "#FFD54F", size: 6 },
  { dx: -26, dy: -52, color: "#FFF8D8", size: 5 },
  { dx: 0, dy: -58, color: "#FFD54F", size: 7 },
  { dx: 28, dy: -48, color: "#FFAB40", size: 5 },
  { dx: 46, dy: -32, color: "#FFD54F", size: 6 },
  { dx: 52, dy: 4, color: "#FFF8D8", size: 5 },
  { dx: 40, dy: 34, color: "#4EE89B", size: 6 },
  { dx: -42, dy: 30, color: "#FFAB40", size: 5 },
  { dx: -52, dy: 2, color: "#FFD54F", size: 6 },
  { dx: 12, dy: 44, color: "#FFD54F", size: 5 },
];

export const CraftingWorkbench: React.FC<CraftingWorkbenchProps> = ({
  recipes,
  ingredientsPalette = [],
  initialGrid,
  grid: controlledGrid,
  onGridChange,
  onCraft,
  title = "铁砧工作台 · 3×3 合成",
  showRecipeBook = true,
  slotSize = 58,
  craftLabel = "合成",
  className,
  style,
}) => {
  const { reducedMotion, playSound } = useMcUi();

  const [uncontrolledGrid, setUncontrolledGrid] = useState<Array<InventoryItem | null>>(() =>
    normalizeGrid(initialGrid)
  );
  const activeGrid = controlledGrid ? normalizeGrid(controlledGrid) : uncontrolledGrid;

  const [brushId, setBrushId] = useState<string | null>(
    ingredientsPalette[0]?.id ?? null
  );
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [sparkBurstKey, setSparkBurstKey] = useState<number>(0);
  const [lastCrafted, setLastCrafted] = useState<string | null>(null);
  const sparkTimerRef = useRef<number | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      if (sparkTimerRef.current !== null) {
        window.clearTimeout(sparkTimerRef.current);
      }
    };
  }, []);

  const ingredientMap = useMemo(() => {
    const map = new Map<string, InventoryItem>();
    for (const item of ingredientsPalette) {
      map.set(item.id, item);
    }
    return map;
  }, [ingredientsPalette]);

  const setGrid = useCallback(
    (next: Array<InventoryItem | null>) => {
      if (!controlledGrid) {
        setUncontrolledGrid(next);
      }
      onGridChange?.(next);
    },
    [controlledGrid, onGridChange]
  );

  const matchedRecipe = useMemo(
    () => matchRecipe(activeGrid, recipes),
    [activeGrid, recipes]
  );

  const previewOutput = useMemo<InventoryItem | null>(() => {
    if (!matchedRecipe) return null;
    const qty = matchedRecipe.outputQuantity ?? matchedRecipe.output.quantity ?? 1;
    return { ...matchedRecipe.output, quantity: qty };
  }, [matchedRecipe]);

  const handleApplyRecipe = (recipe: CraftingRecipe) => {
    const next = Array.from({ length: 9 }, (_, idx) => {
      const ingId = recipe.pattern[idx] ?? null;
      if (!ingId) return null;
      const fromPalette = ingredientMap.get(ingId);
      if (fromPalette) {
        return { ...fromPalette, quantity: 1 };
      }
      return {
        id: ingId,
        name: ingId,
        rarity: "common",
        icon: "hud_miner_pickaxe",
        quantity: 1,
      } satisfies InventoryItem;
    });
    setSelectedRecipeId(recipe.id);
    setGrid(next);
    playSound("tick");
  };

  const handleSlotClick = (idx: number) => {
    const existing = activeGrid[idx];
    const next = [...activeGrid];

    if (brushId) {
      const brushItem = ingredientMap.get(brushId);
      if (existing && existing.id === brushId) {
        next[idx] = null;
        playSound("tick");
      } else if (brushItem) {
        next[idx] = { ...brushItem, quantity: 1 };
        playSound("click");
      }
    } else if (existing) {
      next[idx] = null;
      playSound("tick");
    } else if (ingredientsPalette.length > 0) {
      next[idx] = { ...ingredientsPalette[0], quantity: 1 };
      playSound("click");
    }

    setGrid(next);
  };

  const handleSlotClear = (idx: number, e: React.MouseEvent) => {
    e.preventDefault();
    if (!activeGrid[idx]) return;
    const next = [...activeGrid];
    next[idx] = null;
    setGrid(next);
    playSound("tick");
  };

  const handleCraft = () => {
    if (!matchedRecipe || !previewOutput) {
      playSound("error_buzz");
      return;
    }

    // Consume 1 unit from each occupied crafting slot
    const next = activeGrid.map((slotItem) => {
      if (!slotItem) return null;
      const q = (slotItem.quantity ?? 1) - 1;
      return q > 0 ? { ...slotItem, quantity: q } : null;
    });
    setGrid(next);
    setSparkBurstKey((k) => k + 1);
    setLastCrafted(`${previewOutput.name}${previewOutput.quantity && previewOutput.quantity > 1 ? ` ×${previewOutput.quantity}` : ""}`);
    playSound("craft_anvil", "sfx");
    onCraft?.(matchedRecipe, previewOutput);

    if (sparkTimerRef.current !== null) {
      window.clearTimeout(sparkTimerRef.current);
    }
    sparkTimerRef.current = window.setTimeout(() => {
      setLastCrafted(null);
    }, 1800);
  };

  const handleClear = () => {
    setSelectedRecipeId(null);
    setGrid(Array.from({ length: 9 }, () => null));
    playSound("tick");
  };

  const occupiedCount = activeGrid.filter(Boolean).length;

  return (
    <div
      className={className}
      role="region"
      aria-label={title}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        padding: 16,
        background:
          "linear-gradient(180deg, rgba(36, 48, 46, 0.98) 0%, rgba(22, 30, 30, 0.99) 100%)",
        border: "3px solid #0C1212",
        boxShadow:
          "inset 2px 2px 0 #7B9694, inset -2px -2px 0 #1A2424, var(--mc-shadow-lg)",
        color: "var(--mc-text-primary)",
        ...style,
      }}
    >
      {/* Header Plaque */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
          paddingBottom: 10,
          borderBottom: "2px solid rgba(154, 181, 179, 0.28)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              width: 34,
              height: 34,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(180deg, #4E6B68 0%, #2F4444 100%)",
              border: "2px solid #0C1212",
              boxShadow: "inset 1px 1px 0 #9AB5B3, 2px 2px 0 #0C1212",
            }}
          >
            <PixelIcon name="anvil" size={22} color="#FFD54F" />
          </span>
          <div>
            <div
              style={{
                fontWeight: 900,
                fontSize: 16,
                color: "#FFD54F",
                textShadow: "var(--mc-text-shadow-md)",
              }}
            >
              {title}
            </div>
            <div style={{ fontSize: 11, color: "#9AB5B3" }}>
              点击配方书自动填充，或选中下方材料点击 3×3 槽位摆放（右键清空单格）
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {lastCrafted && (
            <span
              style={{
                fontSize: 12,
                fontWeight: 900,
                color: "#0C100D",
                background: "#4EE89B",
                border: "2px solid #0C100D",
                padding: "3px 9px",
                boxShadow: "0 0 12px rgba(78, 232, 155, 0.55)",
              }}
            >
              锻造完成：{lastCrafted}
            </span>
          )}
          <span
            style={{
              fontFamily: "var(--mc-font-mono)",
              fontSize: 11,
              fontWeight: 800,
              color: matchedRecipe ? "#5AF0A4" : "#8EA5A1",
              background: matchedRecipe
                ? "rgba(22, 58, 42, 0.85)"
                : "rgba(18, 24, 24, 0.85)",
              border: `1.5px solid ${matchedRecipe ? "#4EE89B" : "#425656"}`,
              padding: "2px 8px",
            }}
          >
            {matchedRecipe ? `已匹配：${matchedRecipe.name}` : `已放 ${occupiedCount}/9 格`}
          </span>
        </div>
      </div>

      {/* Main Layout: Recipe Book + Crafting Arena */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          alignItems: "stretch",
        }}
      >
        {/* Left: Recipe Book */}
        {showRecipeBook && (
          <div
            style={{
              flex: "1 1 230px",
              minWidth: 220,
              maxWidth: 300,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              padding: 10,
              background: "rgba(16, 22, 22, 0.88)",
              border: "2px solid #0C100D",
              boxShadow: "inset 2px 2px 0 #1A2424, inset -1px -1px 0 #485E5C",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: 12,
                fontWeight: 900,
                color: "#DCE5D8",
                paddingBottom: 6,
                borderBottom: "1px dashed rgba(154, 181, 179, 0.3)",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <PixelIcon name="map_scroll" size={16} />
                配方手册 ({recipes.length})
              </span>
              <span style={{ fontSize: 10, color: "#8EA5A1" }}>点击自动填充</span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 6,
                maxHeight: 230,
                overflowY: "auto",
                paddingRight: 2,
              }}
            >
              {recipes.map((recipe) => {
                const rarity = MC_RARITY_SPECS[recipe.output.rarity ?? "common"];
                const isSelected = selectedRecipeId === recipe.id || matchedRecipe?.id === recipe.id;
                return (
                  <button
                    key={recipe.id}
                    type="button"
                    className="mc-focusable"
                    onClick={() => handleApplyRecipe(recipe)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      padding: "7px 8px",
                      cursor: "pointer",
                      textAlign: "left",
                      background: isSelected
                        ? "linear-gradient(90deg, rgba(255, 213, 79, 0.16) 0%, rgba(42, 62, 58, 0.92) 100%)"
                        : "rgba(32, 42, 42, 0.78)",
                      border: `2px solid ${isSelected ? "#FFD54F" : rarity.border}`,
                      boxShadow: isSelected
                        ? "0 0 10px rgba(255, 213, 79, 0.28)"
                        : "1px 1px 0 #0C100D",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                      <span
                        style={{
                          width: 30,
                          height: 30,
                          flexShrink: 0,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: rarity.bg,
                          border: `1.5px solid ${rarity.border}`,
                        }}
                      >
                        <PixelIcon
                          name={recipe.icon ?? recipe.output.icon ?? "sparkle"}
                          size={20}
                        />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 12.5,
                            fontWeight: 900,
                            color: rarity.color,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {recipe.name}
                        </div>
                        <div style={{ fontSize: 10, color: "#8EA5A1" }}>
                          {recipe.category ?? rarity.label}
                          {recipe.shapeless ? " · 无序" : ""}
                        </div>
                      </div>
                    </div>

                    {/* Mini 3x3 pattern dot matrix */}
                    <span
                      aria-hidden="true"
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(3, 5px)",
                        gap: 2,
                        padding: 3,
                        background: "#121818",
                        border: "1px solid #3A4A4A",
                        flexShrink: 0,
                      }}
                    >
                      {Array.from({ length: 9 }, (_, i) => (
                        <span
                          key={i}
                          style={{
                            width: 5,
                            height: 5,
                            background: recipe.pattern[i] ? rarity.color : "#263030",
                          }}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Center/Right: 3×3 Grid + Arrow + Output Slot */}
        <div
          style={{
            flex: "2 1 360px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            padding: "16px 18px",
            background:
              "linear-gradient(180deg, #2B3939 0%, #1F2B2B 55%, #162020 100%)",
            border: "3px solid #0C1212",
            boxShadow: "inset 2px 2px 0 #5D7A78, inset -2px -2px 0 #0F1717",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexWrap: "wrap",
              gap: 18,
            }}
          >
            {/* 3×3 Crafting Grid */}
            <div
              role="grid"
              aria-label="3×3 合成网格"
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(3, ${slotSize}px)`,
                gap: 6,
                padding: 8,
                background: "rgba(38, 42, 44, 0.45)",
                border: "2px solid #2A2E30",
                boxShadow: "inset 2px 2px 0 rgba(0,0,0,0.4)",
              }}
            >
              {activeGrid.map((slotItem, idx) => (
                <ItemSlot
                  key={`${idx}-${slotItem?.id ?? "empty"}`}
                  item={slotItem}
                  size={slotSize}
                  dropActive={dropTarget === idx && dragFrom !== idx}
                  draggable={Boolean(slotItem)}
                  showTooltipOnHover
                  onClick={() => handleSlotClick(idx)}
                  onContextMenu={(e) => handleSlotClear(idx, e)}
                  onDragStart={(e) => {
                    if (!slotItem) return;
                    setDragFrom(idx);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    if (dragFrom === null) return;
                    e.preventDefault();
                    setDropTarget(idx);
                  }}
                  onDragLeave={() => {
                    if (dropTarget === idx) setDropTarget(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragFrom !== null && dragFrom !== idx) {
                      const next = [...activeGrid];
                      const tmp = next[dragFrom];
                      next[dragFrom] = next[idx];
                      next[idx] = tmp;
                      setGrid(next);
                      playSound("click");
                    }
                    setDragFrom(null);
                    setDropTarget(null);
                  }}
                  onDragEnd={() => {
                    setDragFrom(null);
                    setDropTarget(null);
                  }}
                />
              ))}
            </div>

            {/* Pixel Arrow Progress Indicator */}
            <div
              aria-hidden="true"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 4,
              }}
            >
              <svg width="56" height="32" viewBox="0 0 28 16" fill="none">
                {/* Arrow shadow */}
                <path
                  d="M1 6h16V2h3v2h2v2h2v2h2v2h-2v2h-2v2h-2v2h-3v-4H1V6z"
                  fill="#181A1C"
                  transform="translate(1 1)"
                />
                {/* Arrow body */}
                <path
                  d="M1 6h16V2h3v2h2v2h2v2h2v2h-2v2h-2v2h-2v2h-3v-4H1V6z"
                  fill={matchedRecipe ? "#4EE89B" : "#5A5F62"}
                  style={{
                    filter: matchedRecipe
                      ? "drop-shadow(0 0 6px rgba(78, 232, 155, 0.75))"
                      : "none",
                    transition: reducedMotion ? "none" : "fill 180ms ease",
                  }}
                />
                {matchedRecipe && (
                  <rect
                    x="3"
                    y="7"
                    width="14"
                    height="2"
                    fill="#FFF8D8"
                    style={{
                      animation: reducedMotion
                        ? "none"
                        : "mc-pulse-glow 0.8s ease-in-out infinite",
                    }}
                  />
                )}
              </svg>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 900,
                  color: matchedRecipe ? "#0F3D29" : "#2D3133",
                  textShadow: matchedRecipe
                    ? "0 1px 0 rgba(160, 255, 200, 0.7)"
                    : "0 1px 0 rgba(255,255,255,0.28)",
                }}
              >
                {matchedRecipe ? "就绪" : "待匹配"}
              </span>
            </div>

            {/* Glowing Gilded Output Slot + Spark Burst */}
            <div
              style={{
                position: "relative",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 8,
                background: matchedRecipe
                  ? "linear-gradient(180deg, rgba(255, 213, 79, 0.42) 0%, rgba(168, 120, 26, 0.5) 100%)"
                  : "rgba(38, 42, 44, 0.5)",
                border: matchedRecipe ? "3px solid #FFD54F" : "3px solid #2A2E30",
                boxShadow: matchedRecipe
                  ? "0 0 18px rgba(255, 213, 79, 0.55), inset 2px 2px 0 #FFF8D8"
                  : "inset 2px 2px 0 rgba(0,0,0,0.45)",
              }}
            >
              <ItemSlot
                item={previewOutput}
                size={slotSize + 14}
                selected={Boolean(previewOutput)}
                emptyIcon="anvil"
                emptyLabel="成品"
                showTooltipOnHover
                onClick={handleCraft}
              />

              {/* Anvil Spark Burst Particles */}
              {sparkBurstKey > 0 && !reducedMotion && (
                <div
                  key={sparkBurstKey}
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    overflow: "visible",
                    zIndex: 10,
                  }}
                >
                  {SPARK_VECTORS.map((s, idx) => (
                    <span
                      key={idx}
                      style={{
                        position: "absolute",
                        left: `calc(50% + ${s.dx}px)`,
                        top: `calc(50% + ${s.dy}px)`,
                        width: s.size,
                        height: s.size,
                        marginLeft: -s.size / 2,
                        marginTop: -s.size / 2,
                        background: s.color,
                        boxShadow: `0 0 6px ${s.color}`,
                        animation: "mc-ripple-expand 0.55s ease-out forwards",
                      }}
                    />
                  ))}
                  <span
                    style={{
                      position: "absolute",
                      inset: -6,
                      border: "3px solid #FFD54F",
                      boxShadow: "0 0 14px rgba(255, 213, 79, 0.85)",
                      animation: "mc-ripple-expand 0.48s ease-out forwards",
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              width: "100%",
            }}
          >
            <button
              type="button"
              className="mc-focusable"
              onClick={handleClear}
              style={{
                padding: "7px 16px",
                fontWeight: 900,
                fontSize: 13,
                cursor: "pointer",
                color: "#F4F9F7",
                background: "linear-gradient(180deg, #5F6467 0%, #44484B 100%)",
                border: "2.5px solid #121416",
                boxShadow: "inset 2px 2px 0 #8E9496, inset -2px -2px 0 #26292B, 2px 2px 0 #121416",
              }}
            >
              清空网格
            </button>
            <button
              type="button"
              className="mc-focusable"
              onClick={handleCraft}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 22px",
                fontWeight: 900,
                fontSize: 14,
                cursor: matchedRecipe ? "pointer" : "not-allowed",
                color: matchedRecipe ? "#141004" : "#3A3F42",
                background: matchedRecipe
                  ? "linear-gradient(180deg, #FFE066 0%, #E0A422 100%)"
                  : "linear-gradient(180deg, #8F9396 0%, #717578 100%)",
                border: "2.5px solid #121416",
                boxShadow: matchedRecipe
                  ? "inset 2px 2px 0 #FFF8D8, inset -2px -2px 0 #9E6E10, 0 0 14px rgba(255, 213, 79, 0.45), 2px 2px 0 #121416"
                  : "inset 2px 2px 0 #B2B6B8, inset -2px -2px 0 #4B4F52",
                opacity: matchedRecipe ? 1 : 0.78,
              }}
            >
              <PixelIcon
                name="anvil"
                size={16}
                color={matchedRecipe ? "#141004" : "#3A3F42"}
              />
              {craftLabel}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom: Ingredients Palette */}
      {ingredientsPalette.length > 0 && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            padding: 10,
            background: "rgba(16, 22, 22, 0.85)",
            border: "2px solid #0C100D",
            boxShadow: "inset 1px 1px 0 #455B59",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: 11.5,
              fontWeight: 800,
              color: "#C9D8D3",
            }}
          >
            <span>材料画笔（选中后点击 3×3 槽位放置）</span>
            {brushId && ingredientMap.get(brushId) && (
              <span style={{ color: "#FFD54F" }}>
                当前画笔：{ingredientMap.get(brushId)?.name}
              </span>
            )}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {ingredientsPalette.map((item) => (
              <ItemSlot
                key={item.id}
                item={item}
                size={48}
                selected={brushId === item.id}
                showTooltipOnHover
                onClick={() => {
                  setBrushId((prev) => (prev === item.id ? null : item.id));
                  playSound("tick");
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
