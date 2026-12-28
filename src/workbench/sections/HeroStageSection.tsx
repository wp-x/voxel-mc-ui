import React, { useState } from "react";
import {
  CollisionTitleBar,
  DialogueBalloon,
  GildedOctagonPanel,
  InventoryGrid,
  LootDropCard,
  McStoneButton,
  PixelBadge,
  PixelCardFrame,
  PixelIcon,
  RpgTopHud,
  SegmentedControl,
  VoxelViewportFrame,
  useMcUi,
  usePixelToast,
} from "../../lib";
import type {
  AchievementToastVariant,
  InventoryItem,
  RarityTier,
  SeasonalFrameTheme,
} from "../../lib";
import { HERO_DIALOGUE_LINES, SAMPLE_INVENTORY_ITEMS } from "../data";
import type { WorkbenchSectionId } from "../data";
import { SectionHeader } from "../SectionHeader";

export interface HeroStageSectionProps {
  onNavigate: (id: WorkbenchSectionId) => void;
}

const VIEWPORT_THEMES: Record<
  SeasonalFrameTheme,
  { title: string; subtitle: string; bg: string; icon: "sunrise" | "potion_iced" | "golden_ginkgo" | "badge_snowflake" | "hud_diamond" }
> = {
  spring: {
    title: "青玉春芽视窗 · 16:9 雕刻石框",
    subtitle: "Alpha 精准镂空 · 零画面遮挡 · 角落菱形星芒",
    bg: "linear-gradient(135deg, #1b4332 0%, #2d6a4f 48%, #52b788 100%)",
    icon: "sunrise",
  },
  summer: {
    title: "晴空天青视窗 · 16:9 雕刻石框",
    subtitle: "冰晶蓝光辉晕 · 12×7 像素对角快门转场",
    bg: "linear-gradient(135deg, #0b3954 0%, #087e8b 50%, #5ce1e6 100%)",
    icon: "potion_iced",
  },
  autumn: {
    title: "暖阳琥珀视窗 · 16:9 雕刻石框",
    subtitle: "金叶暖调渐变 · 高对比像素星辉点缀",
    bg: "linear-gradient(135deg, #432818 0%, #99582a 50%, #ffab40 100%)",
    icon: "golden_ginkgo",
  },
  winter: {
    title: "凛冬霜雪视窗 · 16:9 雕刻石框",
    subtitle: "冰川冷色石框 · 锐利高光边框分层",
    bg: "linear-gradient(135deg, #14213d 0%, #2c4a6e 50%, #a6e0ff 100%)",
    icon: "badge_snowflake",
  },
  vector: {
    title: "纯矢量雕刻石框 · SVG 自适应",
    subtitle: "零位图依赖 · 任意尺寸保持清晰像素台阶",
    bg: "linear-gradient(135deg, #1c2b2d 0%, #2f4444 50%, #466262 100%)",
    icon: "hud_diamond",
  },
};

const LOOT_RARITY_PRESETS: Array<{
  rarity: RarityTier;
  icon: "rpg_sword_diamond" | "badge_crown_royal" | "alchemy_tome_enchanted";
  badge: string;
  categoryLabel: string;
  segments: Array<{ text: string; highlight?: boolean; color?: "gold" | "cyan" | "green" | "pink" | "purple" }>;
}> = [
  {
    rarity: "rare",
    icon: "rpg_sword_diamond",
    badge: "稀有掉落",
    categoryLabel: "CORE TOKEN",
    segments: [
      { text: "获得 " },
      { text: "135° 斜面高光晶体", highlight: true, color: "cyan" },
      { text: " · 支持双模 60fps / 帧控" },
    ],
  },
  {
    rarity: "legendary",
    icon: "badge_crown_royal",
    badge: "传说典藏",
    categoryLabel: "LEGENDARY KIT",
    segments: [
      { text: "解锁 " },
      { text: "鎏金八角典藏面板", highlight: true, color: "gold" },
      { text: " · 四角铆钉与斜向扫光" },
    ],
  },
  {
    rarity: "hidden",
    icon: "alchemy_tome_enchanted",
    badge: "隐藏秘境",
    categoryLabel: "HIDDEN BRANCH",
    segments: [
      { text: "发现 " },
      { text: "紫金 4fps 跑马灯边框", highlight: true, color: "purple" },
      { text: " · 附带 7Hz 传送和弦" },
    ],
  },
];

const TOAST_SAMPLES: Array<{
  variant: AchievementToastVariant;
  label: string;
  title: string;
  subtitle?: string;
  statLabel?: string;
  statValue?: string;
  rewardDelta?: string;
}> = [
  {
    variant: "standard",
    label: "标准成就",
    title: "初次锻造像素按钮",
    subtitle: "已掌握 4px 凹凸反转浮雕规范",
  },
  {
    variant: "title",
    label: "解锁称号",
    title: "【斜切构筑师】",
    subtitle: "45° 整数顶点几何精准度 MAX",
  },
  {
    variant: "stat_bonus",
    label: "属性增益",
    title: "帧率同步已激活",
    statLabel: "物理阻尼",
    statValue: "+24%",
  },
  {
    variant: "subcaption",
    label: "里程碑记录",
    title: "完成 5 套生态主题校准",
    subtitle: "晨光 / 春芽 / 天青 / 琥珀 / 秘境",
  },
  {
    variant: "hidden",
    label: "隐藏成就",
    title: "踏入紫金秘境",
    subtitle: "4fps 跑马灯边框与传送音效已解锁",
  },
  {
    variant: "reward_delta",
    label: "奖励到账",
    title: "工坊资源补给完成",
    rewardDelta: "+320 金币 · +2 钻石",
  },
];

export const HeroStageSection: React.FC<HeroStageSectionProps> = ({ onNavigate }) => {
  const { playSound } = useMcUi();
  const { push } = usePixelToast();

  // RpgTopHud live state
  const [level, setLevel] = useState(12);
  const [xp, setXp] = useState(0.55);
  const [coins, setCoins] = useState(1280);
  const [diamonds, setDiamonds] = useState(24);
  const [stars, setStars] = useState(48);
  const [boostMode, setBoostMode] = useState(false);
  const [levelFlash, setLevelFlash] = useState(false);

  // CollisionTitleBar live state
  const [titleUnlocked, setTitleUnlocked] = useState(false);
  const [titleReplayKey, setTitleReplayKey] = useState(0);
  const [isFinale, setIsFinale] = useState(false);

  // VoxelViewportFrame live state
  const [frameTheme, setFrameTheme] = useState<SeasonalFrameTheme>("spring");
  const [shutterKey, setShutterKey] = useState(0);

  // LootDropCard live state
  const [lootIdx, setLootIdx] = useState(0);
  const [lootReplayKey, setLootReplayKey] = useState(1);

  // Hotbar state
  const [hotbarItems, setHotbarItems] = useState<Array<InventoryItem | null>>(() =>
    SAMPLE_INVENTORY_ITEMS.slice(0, 9)
  );
  const [selectedSlot, setSelectedSlot] = useState<number | null>(0);

  // Dialogue state
  const [dialogueIdx, setDialogueIdx] = useState(0);
  const [dialogueReplayKey, setDialogueReplayKey] = useState(0);

  const handleAddXp = () => {
    const nextRaw = xp + 0.35;
    if (nextRaw >= 1) {
      const overflow = nextRaw - 1;
      setLevel((lv) => lv + 1);
      setXp(overflow);
      setLevelFlash(true);
      setTimeout(() => setLevelFlash(false), 700);
      playSound("unlock_chord");
      push({
        variant: "title",
        title: `等级提升至 Lv.${level + 1}`,
        subtitle: "辉煌五音大调和弦已奏响",
        durationMs: 2800,
      });
    } else {
      setXp(nextRaw);
      playSound("tick");
    }
  };

  const handleRewardCoins = () => {
    setCoins((c) => c + 150);
    setDiamonds((d) => d + 1);
    playSound("quest_pop");
    push({
      variant: "reward_delta",
      title: "领取工坊补给",
      rewardDelta: "+150 金币 · +1 钻石",
      durationMs: 2400,
    });
  };

  const handleResetHud = () => {
    setLevel(12);
    setXp(0.55);
    setCoins(1280);
    setDiamonds(24);
    setStars(48);
    setBoostMode(false);
    playSound("click");
  };

  const activeLoot = LOOT_RARITY_PRESETS[lootIdx];
  const activeViewport = VIEWPORT_THEMES[frameTheme];
  const activeDialogue = HERO_DIALOGUE_LINES[dialogueIdx];

  return (
    <div className="wb-stack" style={{ gap: 22 }}>
      <SectionHeader
        icon="hud_star"
        eyebrow="01 · HERO STAGE"
        title="全景交互舞台 — 可玩式 RPG 微型界面"
        description="VoxelMC UI v4.0 全栈体素设计系统与 3D 视频情景引擎！串联顶部数值 HUD、四拍肩撞解锁标题栏、季节视窗、物理抛物线掉落卡、快捷栏、打字机对话框与 6 种成就 Toast，内置 319 枚像素图标与 27 套 3×3 透明精灵图集。"
        badgeText="v4.0 · 116 COMPONENTS · 319 ICONS · 27 ATLASES · 7 THEMES"
      />

      {/* 1. Live RpgTopHud */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <div className="wb-row" style={{ gap: 8 }}>
              <PixelIcon name="hud_coin" size={18} />
              <span style={{ fontWeight: 800, fontSize: 13 }}>顶部数值 HUD · RpgTopHud</span>
              <PixelBadge variant={boostMode ? "legendary" : "neutral"} size="sm">
                {boostMode ? "惊喜增长态" : "常规模式"}
              </PixelBadge>
            </div>
            <div className="wb-row" style={{ gap: 6 }}>
              <McStoneButton
                size="sm"
                variant="emerald"
                label="+35% 经验"
                onClick={handleAddXp}
              />
              <McStoneButton
                size="sm"
                variant="gold"
                label="奖励金币"
                onClick={handleRewardCoins}
              />
              <McStoneButton
                size="sm"
                variant={boostMode ? "amethyst" : "plaque"}
                label={boostMode ? "退出增长态" : "切换惊喜增长态"}
                onClick={() => {
                  const next = !boostMode;
                  setBoostMode(next);
                  setStars((s) => (next ? s + 66 : Math.max(48, s - 66)));
                  playSound(next ? "hidden_portal" : "click");
                }}
              />
              <McStoneButton size="sm" variant="stone" label="重置" onClick={handleResetHud} />
            </div>
          </div>
        }
      >
        <RpgTopHud
          level={level}
          xpProgress={xp}
          xpLabel={`EXP ${Math.round(xp * 100)}%`}
          levelUpFlash={levelFlash}
          coins={coins}
          diamonds={diamonds}
          stars={stars}
          homeLabel="令牌目录"
          onHomeClick={() => onNavigate("tokens")}
          stats={[
            {
              icon: "craft_pickaxe_gold",
              label: "组件总数",
              value: 90,
              color: "#6BFFEC",
              rolling: boostMode,
              rollingLabel: "持续锻造",
            },
            {
              icon: "site_palette_theme",
              label: "生态主题",
              value: "7 套",
              color: "#5AC8FA",
            },
            {
              icon: "block_diamond_ore",
              label: "内置图标",
              value: "319 枚",
              color: "#5AF0A4",
            },
            {
              icon: "alchemy_crystal_cluster",
              label: "合成音效",
              value: boostMode ? "MAX" : "18 种",
              color: "#FFD54F",
              rolling: boostMode,
              rollingLabel: "谐波增强",
            },
          ]}
        />
      </PixelCardFrame>

      {/* 2. Live CollisionTitleBar */}
      <GildedOctagonPanel crownGems={isFinale} padding="20px 22px">
        <div
          className="wb-row"
          style={{ justifyContent: "space-between", marginBottom: 14, width: "100%" }}
        >
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 900, color: "#FFD54F" }}>
              招牌四拍肩撞解锁标题栏 · CollisionTitleBar
            </div>
            <div style={{ fontSize: 12, color: "var(--mc-text-muted)", marginTop: 2 }}>
              点击「触发解锁撞击」，右侧牌匾破空弹开并把居中八角徽章往左轻轻顶撞挤压（16% 压缩 + -11° 反弹 + 接缝火花）
            </div>
          </div>
          <div className="wb-row" style={{ gap: 8 }}>
            <McStoneButton
              size="sm"
              variant="gold"
              leftIcon="sparkle"
              label={titleUnlocked ? "重播解锁撞击" : "触发解锁撞击"}
              onClick={() => {
                if (titleUnlocked) {
                  setTitleReplayKey((k) => k + 1);
                } else {
                  setTitleUnlocked(true);
                }
              }}
            />
            <McStoneButton
              size="sm"
              variant="stone"
              label="重置为居中"
              onClick={() => {
                setTitleUnlocked(false);
                setTitleReplayKey((k) => k + 1);
                playSound("click");
              }}
            />
            <McStoneButton
              size="sm"
              variant={isFinale ? "amethyst" : "plaque"}
              label={isFinale ? "终章秘境态：开" : "终章秘境态：关"}
              onClick={() => {
                setIsFinale((f) => !f);
                playSound(!isFinale ? "hidden_portal" : "tick");
              }}
            />
          </div>
        </div>

        <div
          className="wb-preview-stage"
          style={{
            minHeight: 158,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px 14px",
          }}
        >
          <CollisionTitleBar
            badgeValue={isFinale ? "Ω" : "01"}
            badgeUnit={isFinale ? "终章" : "章"}
            prefixLabel={isFinale ? "MYSTIC FINALE" : "VOXELMC UI"}
            title={isFinale ? "紫金秘境典藏规范" : "像素风立体交互体系"}
            subtitle={
              isFinale
                ? "4fps 跑马灯辉光 + 八角王冠宝石已就绪"
                : "45° 斜切几何 · 135° 受光斜面 · 物理回弹编排"
            }
            isFinale={isFinale}
            unlocked={titleUnlocked}
            unlockFrame={0}
            replayKey={titleReplayKey}
            crestSize={90}
          />
        </div>
      </GildedOctagonPanel>

      {/* 3. Viewport Frame + Loot Drop Side by Side */}
      <div className="wb-grid-2">
        <PixelCardFrame
          mode="standard"
          header={
            <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
              <span style={{ fontWeight: 800, fontSize: 13 }}>
                季节雕刻视窗 · VoxelViewportFrame
              </span>
              <McStoneButton
                size="sm"
                variant="emerald"
                leftIcon="refresh"
                label="触发快门切镜"
                onClick={() => {
                  setShutterKey((k) => k + 1);
                  playSound("cloud_whoosh");
                }}
              />
            </div>
          }
          footer={
            <SegmentedControl<SeasonalFrameTheme>
              size="sm"
              accent="plaque"
              fullWidth
              value={frameTheme}
              onChange={(next) => {
                setFrameTheme(next);
                setShutterKey((k) => k + 1);
                playSound("tick");
              }}
              options={[
                { value: "spring", label: "春芽" },
                { value: "summer", label: "天青" },
                { value: "autumn", label: "琥珀" },
                { value: "winter", label: "霜雪" },
                { value: "vector", label: "矢量" },
              ]}
            />
          }
        >
          <VoxelViewportFrame
            theme={frameTheme}
            aspectRatio="16/9"
            transitionKey={shutterKey}
            showStars
            showSparkles
            glow
            caption={
              <span style={{ fontSize: 12, color: "var(--mc-text-muted)" }}>
                12×7 对角像素快门转场 · 当前框体：<strong style={{ color: "var(--mc-accent)" }}>{frameTheme}</strong>
              </span>
            }
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: 16,
                textAlign: "center",
                background: activeViewport.bg,
              }}
            >
              <PixelIcon name={activeViewport.icon} size={46} />
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 900,
                  color: "#fff",
                  textShadow: "2px 2px 0 #0a1011",
                }}
              >
                {activeViewport.title}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.88)",
                  textShadow: "1px 1px 0 #0a1011",
                }}
              >
                {activeViewport.subtitle}
              </div>
            </div>
          </VoxelViewportFrame>
        </PixelCardFrame>

        <PixelCardFrame
          mode={activeLoot.rarity === "hidden" ? "hidden" : "gilded"}
          header={
            <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
              <span style={{ fontWeight: 800, fontSize: 13 }}>
                物理抛物线掉落卡 · LootDropCard
              </span>
              <div className="wb-row" style={{ gap: 6 }}>
                <McStoneButton
                  size="sm"
                  variant="gold"
                  leftIcon="play"
                  label="重播掉落"
                  onClick={() => setLootReplayKey((k) => k + 1)}
                />
                <McStoneButton
                  size="sm"
                  variant="amethyst"
                  label="切换稀有度"
                  onClick={() => {
                    setLootIdx((i) => (i + 1) % LOOT_RARITY_PRESETS.length);
                    setLootReplayKey((k) => k + 1);
                  }}
                />
              </div>
            </div>
          }
        >
          <div
            className="wb-preview-stage"
            style={{
              minHeight: 270,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
            }}
          >
            <LootDropCard
              icon={activeLoot.icon}
              rarity={activeLoot.rarity}
              badge={activeLoot.badge}
              categoryLabel={activeLoot.categoryLabel}
              segments={activeLoot.segments}
              replayKey={lootReplayKey}
              enableAudio
              showDebugBadge
            />
            <div style={{ fontSize: 11.5, color: "var(--mc-text-muted)" }}>
              点击「重播掉落」聆听抛射哨音 + 两次着地闷响 + 五音亮晶晶和弦
            </div>
          </div>
        </PixelCardFrame>
      </div>

      {/* 4. Interactive 1x9 Hotbar */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>
              交互式 1×9 快捷栏 · InventoryGrid（支持键盘 1–9 切换与交换）
            </span>
            <PixelBadge variant="info" size="sm">
              点击任意两格可互换物品
            </PixelBadge>
          </div>
        }
      >
        <div style={{ overflowX: "auto", paddingBlock: 6, display: "flex", justifyContent: "center" }}>
          <InventoryGrid
            items={hotbarItems}
            onItemsChange={setHotbarItems}
            mode="hotbar"
            columns={9}
            slotSize={62}
            allowSwap
            enableNumberHotkeys
            showHotkeys
            showTooltip
            selectedIndex={selectedSlot}
            onSelect={(idx) => setSelectedSlot(idx)}
          />
        </div>
      </PixelCardFrame>

      {/* 5. Dialogue Balloon + 6 Toast Triggers */}
      <div className="wb-grid-2">
        <PixelCardFrame
          mode="standard"
          header={
            <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
              <span style={{ fontWeight: 800, fontSize: 13 }}>
                NPC 打字机对话框 · DialogueBalloon
              </span>
              <div className="wb-row" style={{ gap: 6 }}>
                <McStoneButton
                  size="sm"
                  variant="stone"
                  leftIcon="refresh"
                  label="重播"
                  onClick={() => setDialogueReplayKey((k) => k + 1)}
                />
                <McStoneButton
                  size="sm"
                  variant="gold"
                  label={`下一句 (${dialogueIdx + 1}/${HERO_DIALOGUE_LINES.length})`}
                  onClick={() => {
                    setDialogueIdx((i) => (i + 1) % HERO_DIALOGUE_LINES.length);
                    setDialogueReplayKey((k) => k + 1);
                  }}
                />
              </div>
            </div>
          }
        >
          <DialogueBalloon
            speaker={activeDialogue.speaker}
            speakerColor={activeDialogue.speakerColor}
            portraitIcon={activeDialogue.icon}
            portraitRarity={activeDialogue.rarity}
            segments={activeDialogue.segments}
            replayKey={dialogueReplayKey}
            speedCharsPerSec={32}
            advanceLabel="继续"
            onAdvance={() => {
              setDialogueIdx((i) => (i + 1) % HERO_DIALOGUE_LINES.length);
              setDialogueReplayKey((k) => k + 1);
            }}
          />
        </PixelCardFrame>

        <PixelCardFrame
          mode="gilded"
          header={
            <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
              <span style={{ fontWeight: 800, fontSize: 13 }}>
                6 种成就 Toast 实时推送发射台
              </span>
              <PixelBadge variant="legendary" size="sm" marquee={false}>
                右上角队列
              </PixelBadge>
            </div>
          }
        >
          <div className="wb-grid-2" style={{ gap: 10 }}>
            {TOAST_SAMPLES.map((sample) => (
              <McStoneButton
                key={sample.variant}
                size="sm"
                fullWidth
                variant={
                  sample.variant === "hidden"
                    ? "amethyst"
                    : sample.variant === "title"
                      ? "plaque"
                      : sample.variant === "stat_bonus"
                        ? "emerald"
                        : sample.variant === "reward_delta"
                          ? "gold"
                          : "stone"
                }
                label={`发射：${sample.label}`}
                onClick={() =>
                  push({
                    variant: sample.variant,
                    title: sample.title,
                    subtitle: sample.subtitle,
                    statLabel: sample.statLabel,
                    statValue: sample.statValue,
                    rewardDelta: sample.rewardDelta,
                    durationMs: 3600,
                  })
                }
              />
            ))}
          </div>
        </PixelCardFrame>
      </div>
    </div>
  );
};
