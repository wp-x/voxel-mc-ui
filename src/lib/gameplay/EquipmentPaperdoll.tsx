import React, { useMemo, useState } from "react";
import {
  MC_RARITY_SPECS,
  PixelIcon,
  useMcUi,
  type CustomIconName,
  type McBaseProps,
} from "../core";
import { ItemSlot, type InventoryItem } from "../hud";

export type EquipmentSlotKey =
  | "head"
  | "chest"
  | "legs"
  | "boots"
  | "mainHand"
  | "offHand"
  | "ring"
  | "amulet";

export type EquipmentMap = Partial<Record<EquipmentSlotKey, InventoryItem | null>>;

export interface EquipmentBaseStats {
  attack?: number;
  defense?: number;
  hp?: number;
  crit?: number;
  speed?: number;
  mana?: number;
  [key: string]: number | undefined;
}

export interface EquipmentPaperdollProps extends McBaseProps {
  equipment?: EquipmentMap;
  defaultEquipment?: EquipmentMap;
  onChange?: (next: EquipmentMap) => void;
  onEquip?: (
    slot: EquipmentSlotKey,
    item: InventoryItem,
    replaced?: InventoryItem | null
  ) => void;
  onUnequip?: (slot: EquipmentSlotKey, item: InventoryItem) => void;
  onSlotSelect?: (slot: EquipmentSlotKey, item: InventoryItem | null) => void;
  /** Optional candidate backpack items; clicking equips into its matching slot. */
  backpack?: InventoryItem[];
  /** Custom mapper returning target slot for a backpack item. */
  resolveSlotForItem?: (item: InventoryItem) => EquipmentSlotKey | null;
  baseStats?: EquipmentBaseStats;
  characterName?: string;
  characterTitle?: string;
  level?: number;
  title?: string;
  slotSize?: number;
}

const SLOT_META: Record<
  EquipmentSlotKey,
  { label: string; emptyIcon: CustomIconName }
> = {
  head: { label: "头盔", emptyIcon: "badge_sun" },
  chest: { label: "胸甲", emptyIcon: "shield" },
  legs: { label: "护腿", emptyIcon: "stone_bridge" },
  boots: { label: "战靴", emptyIcon: "sky_flight" },
  mainHand: { label: "主手", emptyIcon: "sword" },
  offHand: { label: "副手", emptyIcon: "shield" },
  ring: { label: "戒指", emptyIcon: "hud_star" },
  amulet: { label: "护符", emptyIcon: "hud_diamond" },
};

const LEFT_SLOTS: EquipmentSlotKey[] = ["head", "chest", "legs", "boots"];
const RIGHT_SLOTS: EquipmentSlotKey[] = ["amulet", "mainHand", "offHand", "ring"];
const ALL_SLOTS: EquipmentSlotKey[] = [...LEFT_SLOTS, ...RIGHT_SLOTS];

function inferSlotForItem(item: InventoryItem): EquipmentSlotKey {
  const haystack = `${item.category ?? ""} ${item.id} ${item.name}`.toLowerCase();
  if (/头盔|帽|冠|helm|hat|crown|head/.test(haystack)) return "head";
  if (/胸甲|铠|袍|衣|chest|armor|plate|tunic|robe/.test(haystack)) return "chest";
  if (/护腿|裤|裙|leg|greave|pant/.test(haystack)) return "legs";
  if (/靴|鞋|boot|shoe|greaves/.test(haystack)) return "boots";
  if (/盾|副手|火把|offhand|shield|torch/.test(haystack)) return "offHand";
  if (/戒|指环|ring|band/.test(haystack)) return "ring";
  if (/护符|项链|吊坠|amulet|necklace|charm|pendant/.test(haystack)) return "amulet";
  return "mainHand";
}

interface AggregatedStat {
  key: string;
  label: string;
  total: number;
  bonus: number;
  suffix: string;
  color: string;
}

const STAT_CANON: Array<{
  key: string;
  label: string;
  pattern: RegExp;
  suffix: string;
  color: string;
}> = [
  { key: "attack", label: "攻击", pattern: /攻击|atk|damage|力量|str/i, suffix: "", color: "#FFAB40" },
  { key: "defense", label: "护甲", pattern: /护甲|防御|def|armor|韧性/i, suffix: "", color: "#90CAF9" },
  { key: "hp", label: "生命", pattern: /生命|血量|hp|health/i, suffix: "", color: "#5AF0A4" },
  { key: "crit", label: "暴击", pattern: /暴击|crit/i, suffix: "%", color: "#FFD54F" },
  { key: "speed", label: "速度", pattern: /速度|移速|speed|spd/i, suffix: "%", color: "#6BFFEC" },
  { key: "mana", label: "魔力", pattern: /魔力|法力|蓝量|mana|mp/i, suffix: "", color: "#C59BFF" },
];

function parseStatNumber(raw: string): { value: number; suffix: string } | null {
  const m = raw.match(/([+-]?\d+(?:\.\d+)?)(%?)/);
  if (!m) return null;
  const num = Number.parseFloat(m[1]);
  if (!Number.isFinite(num)) return null;
  return { value: num, suffix: m[2] ?? "" };
}

export const EquipmentPaperdoll: React.FC<EquipmentPaperdollProps> = ({
  equipment: controlledEquipment,
  defaultEquipment = {},
  onChange,
  onEquip,
  onUnequip,
  onSlotSelect,
  backpack = [],
  resolveSlotForItem,
  baseStats = {},
  characterName = "冒险者",
  characterTitle = "守夜旅人",
  level = 12,
  title = "角色装备栏",
  slotSize = 58,
  className,
  style,
}) => {
  const { reducedMotion, playSound } = useMcUi();

  const [uncontrolledEquip, setUncontrolledEquip] =
    useState<EquipmentMap>(defaultEquipment);
  const activeEquip = controlledEquipment ?? uncontrolledEquip;
  const [selectedSlot, setSelectedSlot] = useState<EquipmentSlotKey | null>(null);

  const updateEquip = (next: EquipmentMap) => {
    if (!controlledEquipment) {
      setUncontrolledEquip(next);
    }
    onChange?.(next);
  };

  const handleSlotClick = (slot: EquipmentSlotKey) => {
    const equipped = activeEquip[slot] ?? null;
    setSelectedSlot(slot);
    if (equipped) {
      const next: EquipmentMap = { ...activeEquip, [slot]: null };
      updateEquip(next);
      onUnequip?.(slot, equipped);
      onSlotSelect?.(slot, null);
      playSound("tick");
    } else {
      onSlotSelect?.(slot, null);
      playSound("hover");
    }
  };

  const handleBackpackClick = (item: InventoryItem) => {
    const targetSlot = resolveSlotForItem?.(item) ?? inferSlotForItem(item);
    const prev = activeEquip[targetSlot] ?? null;
    const next: EquipmentMap = { ...activeEquip, [targetSlot]: item };
    setSelectedSlot(targetSlot);
    updateEquip(next);
    onEquip?.(targetSlot, item, prev);
    playSound("click");
  };

  const aggregatedStats = useMemo<AggregatedStat[]>(() => {
    const map = new Map<string, AggregatedStat>();

    for (const spec of STAT_CANON) {
      const base = baseStats[spec.key] ?? 0;
      if (base !== 0 || spec.key === "attack" || spec.key === "defense" || spec.key === "hp" || spec.key === "crit") {
        map.set(spec.key, {
          key: spec.key,
          label: spec.label,
          total: base,
          bonus: 0,
          suffix: spec.suffix,
          color: spec.color,
        });
      }
    }

    for (const [k, v] of Object.entries(baseStats)) {
      if (v === undefined || map.has(k)) continue;
      map.set(k, {
        key: k,
        label: k,
        total: v,
        bonus: 0,
        suffix: "",
        color: "#DCE5D8",
      });
    }

    for (const slot of ALL_SLOTS) {
      const item = activeEquip[slot];
      if (!item?.stats) continue;
      for (const st of item.stats) {
        const parsed = parseStatNumber(st.value);
        if (!parsed) continue;
        const canon = STAT_CANON.find((c) => c.pattern.test(st.label));
        const key = canon ? canon.key : st.label;
        const existing = map.get(key);
        if (existing) {
          existing.total += parsed.value;
          existing.bonus += parsed.value;
          if (!existing.suffix && parsed.suffix) existing.suffix = parsed.suffix;
        } else {
          map.set(key, {
            key,
            label: canon ? canon.label : st.label,
            total: parsed.value,
            bonus: parsed.value,
            suffix: parsed.suffix || canon?.suffix || "",
            color: st.color ?? canon?.color ?? "#5AF0A4",
          });
        }
      }
    }

    return Array.from(map.values());
  }, [activeEquip, baseStats]);

  const slotColor = (slot: EquipmentSlotKey, fallback: string) => {
    const it = activeEquip[slot];
    if (!it) return fallback;
    return MC_RARITY_SPECS[it.rarity ?? "common"].border;
  };

  const equippedCount = ALL_SLOTS.filter((s) => Boolean(activeEquip[s])).length;

  return (
    <div
      className={className}
      role="region"
      aria-label={title}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 14,
        padding: 16,
        background:
          "linear-gradient(180deg, rgba(32, 30, 24, 0.98) 0%, rgba(18, 22, 24, 0.99) 100%)",
        border: "3px solid #0A0E0F",
        boxShadow:
          "inset 2px 2px 0 rgba(255, 248, 216, 0.35), inset 0 0 0 2px rgba(255, 213, 79, 0.45), var(--mc-shadow-lg)",
        color: "var(--mc-text-primary)",
        ...style,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
          paddingBottom: 10,
          borderBottom: "2px solid rgba(255, 213, 79, 0.25)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              padding: "3px 8px",
              fontSize: 12,
              fontWeight: 900,
              fontFamily: "var(--mc-font-mono)",
              color: "#141004",
              background: "linear-gradient(180deg, #FFE066 0%, #D99B1C 100%)",
              border: "2px solid #0A0E0F",
            }}
          >
            Lv.{level}
          </span>
          <div>
            <div
              style={{
                fontSize: 16,
                fontWeight: 900,
                color: "#FFD54F",
                textShadow: "var(--mc-text-shadow-md)",
              }}
            >
              {characterName}
              <span
                style={{
                  marginLeft: 8,
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#C9D8D3",
                }}
              >
                {characterTitle}
              </span>
            </div>
            <div style={{ fontSize: 11, color: "#8EA5A1" }}>
              点击已装备槽位可卸下 · 点击下方背包装备可一键穿戴
            </div>
          </div>
        </div>

        <span
          style={{
            fontFamily: "var(--mc-font-mono)",
            fontSize: 11,
            fontWeight: 800,
            color: "#FFD54F",
            background: "rgba(52, 38, 16, 0.72)",
            border: "1.5px solid rgba(255, 213, 79, 0.6)",
            padding: "2px 8px",
          }}
        >
          已装备 {equippedCount}/8
        </span>
      </div>

      {/* Main Paperdoll Arena */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          alignItems: "stretch",
          justifyContent: "space-between",
        }}
      >
        {/* Symmetrical 8-Slot Hero Stage */}
        <div
          style={{
            flex: "1 1 320px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 18,
            padding: "16px 14px",
            background:
              "radial-gradient(circle at 50% 48%, rgba(70, 98, 98, 0.34) 0%, rgba(16, 22, 22, 0.92) 72%)",
            border: "2px solid #0C100D",
            boxShadow: "inset 2px 2px 0 rgba(0,0,0,0.5)",
          }}
        >
          {/* Left Column */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {LEFT_SLOTS.map((slot) => (
              <ItemSlot
                key={slot}
                item={activeEquip[slot] ?? null}
                size={slotSize}
                selected={selectedSlot === slot}
                emptyIcon={SLOT_META[slot].emptyIcon}
                emptyLabel={SLOT_META[slot].label}
                showTooltipOnHover
                onClick={() => handleSlotClick(slot)}
              />
            ))}
          </div>

          {/* Center Layered Pixel-Hero SVG Silhouette */}
          <div
            style={{
              position: "relative",
              width: 148,
              height: 256,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {/* Floor pedestal ring */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                bottom: 10,
                width: 112,
                height: 20,
                background:
                  "radial-gradient(ellipse at center, rgba(255, 213, 79, 0.32) 0%, transparent 72%)",
              }}
            />

            <svg
              width="136"
              height="236"
              viewBox="0 0 68 118"
              fill="none"
              aria-label="角色剪影"
              style={{ display: "block" }}
            >
              {/* Aura Ring behind hero */}
              <rect
                x="10"
                y="6"
                width="48"
                height="104"
                fill="none"
                stroke={equippedCount >= 4 ? "#FFD54F" : "#354646"}
                strokeWidth="1"
                strokeDasharray="4 4"
                opacity={equippedCount >= 4 ? 0.55 : 0.3}
              />

              {/* HEAD / HELMET */}
              <rect
                x="22"
                y="8"
                width="24"
                height="24"
                fill={activeEquip.head ? slotColor("head", "#3A4848") : "#283434"}
                fillOpacity={activeEquip.head ? 0.42 : 0.9}
                stroke={slotColor("head", "#4E6262")}
                strokeWidth="2"
              />
              {/* Eyes */}
              <rect x="27" y="19" width="4" height="3" fill={activeEquip.head ? "#FFF8D8" : "#6D8482"} />
              <rect x="37" y="19" width="4" height="3" fill={activeEquip.head ? "#FFF8D8" : "#6D8482"} />
              {/* Helmet crest */}
              {activeEquip.head && (
                <rect x="29" y="4" width="10" height="4" fill={slotColor("head", "#FFD54F")} />
              )}

              {/* AMULET glow on neck */}
              <rect
                x="30"
                y="33"
                width="8"
                height="5"
                fill={slotColor("amulet", "#334242")}
                stroke="#0C100D"
                strokeWidth="1"
                style={{
                  filter: activeEquip.amulet
                    ? `drop-shadow(0 0 4px ${slotColor("amulet", "#FFD54F")})`
                    : "none",
                }}
              />

              {/* CHEST / TORSO */}
              <rect
                x="19"
                y="37"
                width="30"
                height="32"
                fill={activeEquip.chest ? slotColor("chest", "#3A4848") : "#263131"}
                fillOpacity={activeEquip.chest ? 0.4 : 0.92}
                stroke={slotColor("chest", "#4E6262")}
                strokeWidth="2"
              />
              {activeEquip.chest && (
                <rect
                  x="27"
                  y="44"
                  width="14"
                  height="12"
                  fill={slotColor("chest", "#FFD54F")}
                  fillOpacity="0.6"
                />
              )}

              {/* LEFT ARM (viewer left) + OFF-HAND SHIELD */}
              <rect
                x="6"
                y="38"
                width="11"
                height="30"
                fill={activeEquip.chest ? slotColor("chest", "#3A4848") : "#222C2C"}
                fillOpacity={activeEquip.chest ? 0.28 : 0.88}
                stroke={slotColor("chest", "#425454")}
                strokeWidth="1.5"
              />
              {/* Off-hand shield silhouette */}
              {activeEquip.offHand && (
                <path
                  d="M2 52h11v12l-5.5 6L2 64V52z"
                  fill={slotColor("offHand", "#5AC8FA")}
                  fillOpacity="0.72"
                  stroke="#0C100D"
                  strokeWidth="1.5"
                  style={{
                    filter: `drop-shadow(0 0 5px ${slotColor("offHand", "#5AC8FA")})`,
                  }}
                />
              )}

              {/* RIGHT ARM (viewer right) + RING + MAIN-HAND SWORD */}
              <rect
                x="51"
                y="38"
                width="11"
                height="30"
                fill={activeEquip.chest ? slotColor("chest", "#3A4848") : "#222C2C"}
                fillOpacity={activeEquip.chest ? 0.28 : 0.88}
                stroke={slotColor("chest", "#425454")}
                strokeWidth="1.5"
              />
              {/* Ring spark */}
              <rect
                x="54"
                y="63"
                width="5"
                height="4"
                fill={activeEquip.ring ? slotColor("ring", "#FFD54F") : "#364646"}
                style={{
                  filter: activeEquip.ring
                    ? `drop-shadow(0 0 4px ${slotColor("ring", "#FFD54F")})`
                    : "none",
                }}
              />
              {/* Main-hand blade */}
              {activeEquip.mainHand && (
                <g
                  style={{
                    filter: `drop-shadow(0 0 5px ${slotColor("mainHand", "#FFD54F")})`,
                  }}
                >
                  <rect x="61" y="34" width="4" height="28" fill={slotColor("mainHand", "#FFD54F")} />
                  <rect x="57" y="60" width="11" height="3" fill="#FFD54F" />
                  <rect x="61" y="63" width="4" height="7" fill="#7D5A44" />
                </g>
              )}

              {/* LEGS / GREAVES */}
              <rect
                x="20"
                y="71"
                width="13"
                height="26"
                fill={activeEquip.legs ? slotColor("legs", "#3A4848") : "#253030"}
                fillOpacity={activeEquip.legs ? 0.42 : 0.9}
                stroke={slotColor("legs", "#4E6262")}
                strokeWidth="1.8"
              />
              <rect
                x="35"
                y="71"
                width="13"
                height="26"
                fill={activeEquip.legs ? slotColor("legs", "#3A4848") : "#253030"}
                fillOpacity={activeEquip.legs ? 0.42 : 0.9}
                stroke={slotColor("legs", "#4E6262")}
                strokeWidth="1.8"
              />

              {/* BOOTS */}
              <rect
                x="18"
                y="99"
                width="15"
                height="11"
                fill={activeEquip.boots ? slotColor("boots", "#3A4848") : "#202A2A"}
                fillOpacity={activeEquip.boots ? 0.6 : 0.95}
                stroke={slotColor("boots", "#4E6262")}
                strokeWidth="1.8"
              />
              <rect
                x="35"
                y="99"
                width="15"
                height="11"
                fill={activeEquip.boots ? slotColor("boots", "#3A4848") : "#202A2A"}
                fillOpacity={activeEquip.boots ? 0.6 : 0.95}
                stroke={slotColor("boots", "#4E6262")}
                strokeWidth="1.8"
              />
            </svg>
          </div>

          {/* Right Column */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {RIGHT_SLOTS.map((slot) => (
              <ItemSlot
                key={slot}
                item={activeEquip[slot] ?? null}
                size={slotSize}
                selected={selectedSlot === slot}
                emptyIcon={SLOT_META[slot].emptyIcon}
                emptyLabel={SLOT_META[slot].label}
                showTooltipOnHover
                onClick={() => handleSlotClick(slot)}
              />
            ))}
          </div>
        </div>

        {/* Right Side: Live Aggregated Stat Summary */}
        <div
          style={{
            flex: "1 1 210px",
            minWidth: 200,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            padding: 12,
            background: "rgba(18, 24, 24, 0.88)",
            border: "2px solid #0C100D",
            boxShadow: "inset 1px 1px 0 #3E5452",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12.5,
              fontWeight: 900,
              color: "#FFD54F",
              paddingBottom: 6,
              borderBottom: "1px dashed rgba(255, 213, 79, 0.28)",
            }}
          >
            <PixelIcon name="sparkle" size={14} color="#FFD54F" />
            实时属性汇总
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 7,
            }}
          >
            {aggregatedStats.map((st) => (
              <div
                key={st.key}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "5px 8px",
                  background: "rgba(32, 42, 42, 0.72)",
                  border: "1px solid rgba(120, 148, 146, 0.3)",
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 700, color: "#C9D8D3" }}>
                  {st.label}
                </span>
                <span style={{ display: "inline-flex", alignItems: "baseline", gap: 6 }}>
                  <span
                    style={{
                      fontFamily: "var(--mc-font-numeral)",
                      fontWeight: 900,
                      fontSize: 15,
                      color: st.color,
                      textShadow: "1px 1px 0 #0C100D",
                      transition: reducedMotion ? "none" : "color 150ms ease",
                    }}
                  >
                    {st.total}
                    {st.suffix}
                  </span>
                  {st.bonus !== 0 && (
                    <span
                      style={{
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: 10.5,
                        fontWeight: 800,
                        color: st.bonus > 0 ? "#5AF0A4" : "#EF5350",
                      }}
                    >
                      ({st.bonus > 0 ? `+${st.bonus}` : st.bonus}
                      {st.suffix})
                    </span>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Optional Backpack Quick-Equip Tray */}
      {backpack.length > 0 && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            padding: 10,
            background: "rgba(18, 22, 24, 0.85)",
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
            <span>背包装备候选（点击自动穿戴至对应部位）</span>
            <span style={{ fontSize: 10, color: "#8EA5A1" }}>共 {backpack.length} 件</span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {backpack.map((item) => {
              const targetSlot = resolveSlotForItem?.(item) ?? inferSlotForItem(item);
              const isEquipped = activeEquip[targetSlot]?.id === item.id;
              return (
                <div
                  key={item.id}
                  style={{
                    display: "inline-flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 3,
                  }}
                >
                  <ItemSlot
                    item={item}
                    size={50}
                    selected={isEquipped}
                    showTooltipOnHover
                    onClick={() => handleBackpackClick(item)}
                  />
                  <span
                    style={{
                      fontSize: 9.5,
                      fontWeight: 800,
                      color: isEquipped ? "#FFD54F" : "#8EA5A1",
                    }}
                  >
                    {isEquipped ? "已穿戴" : SLOT_META[targetSlot].label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
