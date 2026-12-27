import React, { useState } from "react";
import {
  CollisionTitleBar,
  DialogueBalloon,
  InventoryGrid,
  McStoneButton,
  MinecraftItemTooltip,
  PixelAvatar,
  PixelBadge,
  PixelCardFrame,
  PixelStatCard,
  PixelTable,
  RpgTopHud,
  SegmentedControl,
  useMcUi,
  usePixelToast,
} from "../../lib";
import type { InventoryItem, PixelBadgeVariant, RarityTier } from "../../lib";
import {
  COMPONENT_ROSTER_DATA,
  HERO_DIALOGUE_LINES,
  SAMPLE_INVENTORY_ITEMS,
} from "../data";
import type { ComponentRosterColumn, ComponentRosterRow } from "../data";
import { SectionHeader } from "../SectionHeader";

const ALL_BADGE_VARIANTS: PixelBadgeVariant[] = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "hidden",
  "neutral",
  "info",
  "success",
  "warning",
  "danger",
];

const ROSTER_COLUMNS: ComponentRosterColumn[] = [
  {
    key: "name",
    header: "组件名称",
    sortable: true,
    render: (val) => (
      <span style={{ fontFamily: "var(--mc-font-mono)", fontWeight: 800, color: "#fff" }}>
        {String(val)}
      </span>
    ),
  },
  { key: "category", header: "分类", sortable: true },
  { key: "material", header: "主材质", sortable: true },
  {
    key: "rarity",
    header: "稀有度",
    sortable: true,
    align: "center",
    render: (val) => {
      const r = val as RarityTier;
      return (
        <PixelBadge variant={r} size="sm">
          {r}
        </PixelBadge>
      );
    },
  },
  { key: "dualMode", header: "双模支持", align: "center" },
  {
    key: "sfx",
    header: "联动音效",
    render: (val) => (
      <span style={{ fontFamily: "var(--mc-font-mono)", fontSize: 11.5, color: "#6BFFEC" }}>
        {String(val)}
      </span>
    ),
  },
  {
    key: "score",
    header: "完成度",
    sortable: true,
    align: "right",
    render: (val) => (
      <span style={{ fontFamily: "var(--mc-font-numeral)", fontWeight: 900, color: "#FFD54F" }}>
        {String(val)}%
      </span>
    ),
  },
];

export const HudDataSection: React.FC = () => {
  const { playSound } = useMcUi();
  const { push } = usePixelToast();

  // RpgTopHud compact toggle
  const [hudCompact, setHudCompact] = useState(false);
  const [hudCoins, setHudCoins] = useState(2460);
  const [hudXp, setHudXp] = useState(0.68);
  const [hudLevel, setHudLevel] = useState(18);

  // Full Inventory state (5x3 grid)
  const [bagItems, setBagItems] = useState<Array<InventoryItem | null>>(() => [
    ...SAMPLE_INVENTORY_ITEMS,
  ]);
  const [selectedBagIdx, setSelectedBagIdx] = useState<number | null>(1);

  // CollisionTitleBar state
  const [colUnlocked, setColUnlocked] = useState(true);
  const [colReplayKey, setColReplayKey] = useState(0);
  const [colFinale, setColFinale] = useState(false);

  // DialogueBalloon state
  const [lineIdx, setLineIdx] = useState(0);
  const [lineKey, setLineKey] = useState(0);

  // Stat cards boost
  const [statBoost, setStatBoost] = useState(0);

  const previewItem =
    (selectedBagIdx !== null ? bagItems[selectedBagIdx] : null) ??
    SAMPLE_INVENTORY_ITEMS[1]!;

  return (
    <div className="wb-stack" style={{ gap: 22 }}>
      <SectionHeader
        icon="map_backpack"
        eyebrow="06 · HUD, INVENTORY & DATA"
        title="游戏 HUD、背包物品与数据展示"
        description="完整呈现 RPG 顶部状态栏（标准/紧凑双模式）、5×3 网格背包 + 紫金 Tooltip 独立预览、肩撞解锁标题栏、打字机对话气泡、徽章、像素头像、滚动数字 KPI 卡及可排序数据表格。"
        badgeText="HUD · INVENTORY · TABLE"
      />

      {/* 1. RpgTopHud (Standard vs Compact) */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>
              RpgTopHud（标准两行 vs 紧凑单行）
            </span>
            <div className="wb-row" style={{ gap: 8 }}>
              <SegmentedControl<"std" | "compact">
                size="sm"
                accent="plaque"
                value={hudCompact ? "compact" : "std"}
                onChange={(v) => setHudCompact(v === "compact")}
                options={[
                  { value: "std", label: "标准" },
                  { value: "compact", label: "紧凑" },
                ]}
              />
              <McStoneButton
                size="sm"
                variant="gold"
                label="提升数值"
                onClick={() => {
                  setHudCoins((c) => c + 320);
                  const nextXp = hudXp + 0.4;
                  if (nextXp >= 1) {
                    setHudLevel((l) => l + 1);
                    setHudXp(nextXp - 1);
                  } else {
                    setHudXp(nextXp);
                  }
                  playSound("unlock_chord");
                }}
              />
            </div>
          </div>
        }
      >
        <RpgTopHud
          compact={hudCompact}
          level={hudLevel}
          xpProgress={hudXp}
          xpLabel={`LV.${hudLevel} · ${Math.round(hudXp * 100)}%`}
          coins={hudCoins}
          diamonds={42}
          stars={96}
          homeLabel="工坊"
          onHomeClick={() => playSound("click")}
        />
      </PixelCardFrame>

      {/* 2. InventoryGrid (5x3) + Standalone Tooltip */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>
              InventoryGrid（5×3 背包，支持点击交换与独立 Tooltip 预览）
            </span>
            <PixelBadge variant="info" size="sm">
              选中任意格子同步右侧属性卡
            </PixelBadge>
          </div>
        }
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 24,
            alignItems: "flex-start",
            justifyContent: "space-between",
          }}
        >
          <div style={{ overflowX: "auto" }}>
            <InventoryGrid
              items={bagItems}
              onItemsChange={setBagItems}
              mode="grid"
              columns={5}
              rows={3}
              slotSize={62}
              allowSwap
              showTooltip
              selectedIndex={selectedBagIdx}
              onSelect={(idx) => setSelectedBagIdx(idx)}
              title="规范素材背包"
            />
          </div>

          <div style={{ minWidth: 260, flex: 1, maxWidth: 340 }}>
            <div style={{ fontSize: 11.5, color: "var(--mc-text-muted)", marginBottom: 8 }}>
              独立预览：MinecraftItemTooltip（inline 模式）
            </div>
            <MinecraftItemTooltip item={previewItem} inline visible />
          </div>
        </div>
      </PixelCardFrame>

      {/* 3. CollisionTitleBar */}
      <PixelCardFrame
        mode="gilded"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>CollisionTitleBar 独立演示</span>
            <div className="wb-row" style={{ gap: 6 }}>
              <McStoneButton
                size="sm"
                variant="gold"
                label="重播解锁"
                onClick={() => {
                  setColUnlocked(true);
                  setColReplayKey((k) => k + 1);
                }}
              />
              <McStoneButton
                size="sm"
                variant="stone"
                label="复位"
                onClick={() => {
                  setColUnlocked(false);
                  setColReplayKey((k) => k + 1);
                }}
              />
              <McStoneButton
                size="sm"
                variant={colFinale ? "amethyst" : "plaque"}
                label={colFinale ? "秘境终章" : "常规章节"}
                onClick={() => setColFinale((f) => !f)}
              />
            </div>
          </div>
        }
      >
        <div
          className="wb-preview-stage"
          style={{
            minHeight: 150,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CollisionTitleBar
            badgeValue={colFinale ? "★" : "06"}
            badgeUnit="HUD"
            prefixLabel={colFinale ? "HIDDEN FINALE" : "MODULE 06"}
            title={colFinale ? "紫金典藏编排" : "数据与抬头显示"}
            subtitle="支持 compact 模式、自定义徽章色与解锁回调"
            unlocked={colUnlocked}
            unlockFrame={0}
            replayKey={colReplayKey}
            isFinale={colFinale}
            crestSize={86}
          />
        </div>
      </PixelCardFrame>

      {/* 4. DialogueBalloon + Badges + Avatars */}
      <div className="wb-grid-2">
        <PixelCardFrame
          mode="standard"
          header={
            <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
              <span style={{ fontWeight: 800, fontSize: 13 }}>DialogueBalloon</span>
              <div className="wb-row" style={{ gap: 6 }}>
                <McStoneButton
                  size="sm"
                  variant="stone"
                  label="重播"
                  onClick={() => setLineKey((k) => k + 1)}
                />
                <McStoneButton
                  size="sm"
                  variant="gold"
                  label="下一句"
                  onClick={() => {
                    setLineIdx((i) => (i + 1) % HERO_DIALOGUE_LINES.length);
                    setLineKey((k) => k + 1);
                  }}
                />
              </div>
            </div>
          }
        >
          <DialogueBalloon
            speaker={HERO_DIALOGUE_LINES[lineIdx].speaker}
            speakerColor={HERO_DIALOGUE_LINES[lineIdx].speakerColor}
            portraitIcon={HERO_DIALOGUE_LINES[lineIdx].icon}
            portraitRarity={HERO_DIALOGUE_LINES[lineIdx].rarity}
            segments={HERO_DIALOGUE_LINES[lineIdx].segments}
            replayKey={lineKey}
            onAdvance={() => {
              setLineIdx((i) => (i + 1) % HERO_DIALOGUE_LINES.length);
              setLineKey((k) => k + 1);
            }}
          />
        </PixelCardFrame>

        <PixelCardFrame
          mode="standard"
          header={<span style={{ fontWeight: 800, fontSize: 13 }}>PixelBadge & PixelAvatar</span>}
        >
          <div className="wb-stack" style={{ gap: 16 }}>
            <div className="wb-row" style={{ gap: 8 }}>
              {ALL_BADGE_VARIANTS.map((v) => (
                <PixelBadge key={v} variant={v} size="sm" dot>
                  {v}
                </PixelBadge>
              ))}
            </div>
            <div className="wb-row" style={{ gap: 16, alignItems: "flex-end" }}>
              <PixelAvatar icon="hud_miner_pickaxe" rarity="common" status="offline" size={48} level={5} />
              <PixelAvatar icon="hud_diamond" rarity="rare" status="online" size={56} level={18} />
              <PixelAvatar icon="golden_ginkgo" rarity="legendary" status="busy" size={62} level={42} />
              <PixelAvatar icon="mystic_flower" rarity="hidden" status="online" size={68} level={99} />
            </div>
          </div>
        </PixelCardFrame>
      </div>

      {/* 5. PixelStatCard */}
      <div>
        <div className="wb-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
          <h2 style={{ fontSize: 16, fontWeight: 900, margin: 0 }}>
            PixelStatCard 滚动 KPI 与迷你折线图
          </h2>
          <McStoneButton
            size="sm"
            variant="emerald"
            label="触发数字滚动增长"
            onClick={() => {
              setStatBoost((b) => b + 1);
              playSound("unlock_chord");
            }}
          />
        </div>
        <div className="wb-grid-4">
          <PixelStatCard
            label="核心组件"
            value={46 + statBoost * 2}
            icon="hud_diamond"
            delta="+12%"
            deltaLabel="较上版"
            rarity="rare"
            sparkline={[18, 24, 29, 34, 41, 46]}
          />
          <PixelStatCard
            label="程序化音效"
            value={13}
            suffix=" 种"
            icon="hud_idea_cheer"
            delta="0 KB"
            deltaLabel="外链体积"
            rarity="uncommon"
            sparkline={[4, 6, 9, 11, 12, 13]}
          />
          <PixelStatCard
            label="交互采样帧率"
            value={60}
            suffix=" FPS"
            icon="hud_star"
            delta="+4fps"
            deltaLabel="混合边框"
            rarity="legendary"
            sparkline={[48, 55, 60, 58, 60, 60]}
          />
          <PixelStatCard
            label="构建错误数"
            value={0}
            icon="check"
            delta="100%"
            deltaLabel="严格 TS"
            rarity="hidden"
            sparkline={[5, 3, 2, 1, 0, 0]}
          />
        </div>
      </div>

      {/* 6. PixelTable */}
      <PixelCardFrame
        mode="standard"
        header={
          <span style={{ fontWeight: 800, fontSize: 13 }}>
            PixelTable（点击表头排序 · 点击行触发 Toast）
          </span>
        }
      >
        <PixelTable<ComponentRosterRow>
          columns={ROSTER_COLUMNS}
          data={COMPONENT_ROSTER_DATA}
          rowKey="id"
          defaultSortKey="score"
          defaultSortDirection="desc"
          striped
          onRowClick={(row) =>
            push({
              variant: row.rarity === "hidden" ? "hidden" : "standard",
              title: `查看组件：${row.name}`,
              subtitle: `${row.material} · ${row.sfx}`,
              durationMs: 2200,
            })
          }
        />
      </PixelCardFrame>
    </div>
  );
};
