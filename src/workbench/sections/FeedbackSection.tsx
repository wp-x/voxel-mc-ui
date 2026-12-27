import React, { useEffect, useState } from "react";
import {
  AchievementToast,
  HiddenBranchBanner,
  LootDropCard,
  McStoneButton,
  PixelAlert,
  PixelBadge,
  PixelCardFrame,
  PixelDrawer,
  PixelModal,
  PixelSkeleton,
  PixelSlider,
  PixelTooltip,
  QuestTriggerCard,
  SegmentedControl,
  SegmentedLoadingBar,
  useMcUi,
  usePixelToast,
} from "../../lib";
import type {
  AchievementToastVariant,
  PixelAlertVariant,
  RarityTier,
  SurfaceMode,
} from "../../lib";
import { SectionHeader } from "../SectionHeader";

const INLINE_TOASTS: Array<{
  variant: AchievementToastVariant;
  title: string;
  subtitle?: string;
  statLabel?: string;
  statValue?: string;
  rewardDelta?: string;
}> = [
  { variant: "standard", title: "像素阴影校验通过", subtitle: "标准成就通知样本" },
  { variant: "title", title: "【星轨领航员】", subtitle: "解锁称号变体" },
  { variant: "stat_bonus", title: "视觉对比度增强", statLabel: "清晰度", statValue: "+32%" },
  { variant: "subcaption", title: "记录 5 套生态色板", subtitle: "晨光 / 春芽 / 天青 / 琥珀 / 秘境" },
  { variant: "hidden", title: "发现隐藏彩蛋支线", subtitle: "4fps 紫金跑马灯框体" },
  { variant: "reward_delta", title: "工坊资源到账", rewardDelta: "+500 金币" },
];

const ALERT_VARIANTS: Array<{
  variant: PixelAlertVariant;
  title: string;
  desc: string;
}> = [
  { variant: "info", title: "系统提示", desc: "支持通过 data-mc-theme 无缝切换全局生态主题。" },
  { variant: "success", title: "构建就绪", desc: "所有组件均通过 strict 模式 TypeScript 检查。" },
  { variant: "warning", title: "动效注意", desc: "检测到 Reduced Motion 时将自动降级位移与抖动。" },
  { variant: "error", title: "红石警报", desc: "校验失败时会触发水平抖动与 error_buzz 合成蜂鸣。" },
  { variant: "hidden", title: "秘境公告", desc: "双色虚线跑马灯提示当前处于隐藏支线上下文。" },
];

export const FeedbackSection: React.FC = () => {
  const { playSound } = useMcUi();
  const { push } = usePixelToast();

  // LootDropCard state
  const [lootRarity, setLootRarity] = useState<RarityTier>("legendary");
  const [lootKey, setLootKey] = useState(1);

  // LoadingBar state
  const [loadVal, setLoadVal] = useState(64);
  const [autoLoading, setAutoLoading] = useState(false);
  const [steppedBar, setSteppedBar] = useState(true);

  // Overlays state
  const [modalMode, setModalMode] = useState<SurfaceMode | null>(null);
  const [drawerSide, setDrawerSide] = useState<"left" | "right" | null>(null);

  useEffect(() => {
    if (!autoLoading) return;
    const timer = window.setInterval(() => {
      setLoadVal((v) => {
        if (v >= 100) {
          setAutoLoading(false);
          playSound("achievement_chime");
          return 100;
        }
        return Math.min(100, v + 6);
      });
    }, 180);
    return () => window.clearInterval(timer);
  }, [autoLoading, playSound]);

  return (
    <div className="wb-stack" style={{ gap: 22 }}>
      <SectionHeader
        icon="mystic_flower"
        eyebrow="07 · FEEDBACK, LOOT FX & OVERLAYS"
        title="反馈、物理掉落、任务卡与覆盖层"
        description="涵盖 LootDropCard 稀有度掉落、6 种成就 Toast（支持推送至右上角队列）、支线任务卡、两段式隐藏支线翻转横幅、分段进度条、3 种材质模态弹窗、左右抽屉、4 向提示气泡、5 种警告条及像素骨架屏。"
        badgeText="TOAST · MODAL · DRAWER"
      />

      {/* 1. LootDropCard */}
      <PixelCardFrame
        mode={lootRarity === "hidden" ? "hidden" : "gilded"}
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>LootDropCard 物理掉落演示</span>
            <div className="wb-row" style={{ gap: 8 }}>
              <SegmentedControl<RarityTier>
                size="sm"
                accent="gold"
                value={lootRarity}
                onChange={(r) => {
                  setLootRarity(r);
                  setLootKey((k) => k + 1);
                }}
                options={[
                  { value: "rare", label: "rare" },
                  { value: "epic", label: "epic" },
                  { value: "legendary", label: "legendary" },
                  { value: "hidden", label: "hidden" },
                ]}
              />
              <McStoneButton
                size="sm"
                variant="gold"
                leftIcon="play"
                label="重播掉落"
                onClick={() => setLootKey((k) => k + 1)}
              />
            </div>
          </div>
        }
      >
        <div
          className="wb-preview-stage"
          style={{
            minHeight: 240,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <LootDropCard
            icon={
              lootRarity === "hidden"
                ? "mystic_flower"
                : lootRarity === "legendary"
                  ? "hud_star"
                  : lootRarity === "epic"
                    ? "campfire_dance"
                    : "hud_diamond"
            }
            rarity={lootRarity}
            badge={`${lootRarity.toUpperCase()} LOOT`}
            categoryLabel="PHYSICS DROP"
            segments={[
              { text: "抛射 → 坠落 → " },
              { text: "三次阻尼回弹", highlight: true, color: lootRarity === "hidden" ? "purple" : "gold" },
              { text: " → 悬浮待机" },
            ]}
            replayKey={lootKey}
            enableAudio
            showDebugBadge
          />
        </div>
      </PixelCardFrame>

      {/* 2. All 6 AchievementToast variants inline + Push trigger */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>
              全部 6 种 AchievementToast 变体（内联检视 + 一键发射到通知队列）
            </span>
          </div>
        }
      >
        <div className="wb-grid-2" style={{ gap: 14 }}>
          {INLINE_TOASTS.map((t) => (
            <div key={t.variant} className="wb-stack" style={{ gap: 8 }}>
              <AchievementToast
                variant={t.variant}
                title={t.title}
                subtitle={t.subtitle}
                statLabel={t.statLabel}
                statValue={t.statValue}
                rewardDelta={t.rewardDelta}
                staticMode
                dismissible={false}
              />
              <div>
                <McStoneButton
                  size="sm"
                  variant={t.variant === "hidden" ? "amethyst" : "plaque"}
                  label={`发射到通知队列 (${t.variant})`}
                  onClick={() =>
                    push({
                      variant: t.variant,
                      title: t.title,
                      subtitle: t.subtitle,
                      statLabel: t.statLabel,
                      statValue: t.statValue,
                      rewardDelta: t.rewardDelta,
                      durationMs: 3600,
                    })
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </PixelCardFrame>

      {/* 3. QuestTriggerCard + HiddenBranchBanner */}
      <div className="wb-grid-2">
        <div className="wb-stack" style={{ gap: 14 }}>
          <QuestTriggerCard
            mode="standard"
            title="构建响应式像素工作台"
            segments={[
              { text: "完成全部 " },
              { text: "7 个交互模块", highlight: true, color: "gold" },
              { text: " 联调" },
            ]}
            total={7}
            progress={5}
          />
          <QuestTriggerCard
            mode="hidden"
            title="唤醒紫金秘境隐藏主题"
            segments={[
              { text: "切换至 " },
              { text: "hidden", highlight: true, color: "purple" },
              { text: " 并触发快门转场" },
            ]}
            total={1}
          />
        </div>

        <HiddenBranchBanner
          stage1Title="检测到未揭晓的隐藏秘境奖励"
          stage1Segments={[
            { text: "点击卡片体验 " },
            { text: "两段式弹簧翻转", highlight: true, color: "purple" },
            { text: " 与粒子爆散" },
          ]}
          stage2Title="成功解锁：紫金秘境光辉套装"
          stage2Segments={[
            { text: "包含 " },
            { text: "4fps 双色跑马灯", highlight: true, color: "gold" },
            { text: " 与 7Hz 颤音传送声效" },
          ]}
          onAcceptReward={() =>
            push({
              variant: "hidden",
              title: "已收下秘境奖励",
              subtitle: "辉煌五音大调和弦已播放",
              durationMs: 2800,
              sound: false,
            })
          }
        />
      </div>

      {/* 4. SegmentedLoadingBar */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>SegmentedLoadingBar 分段加载槽</span>
            <div className="wb-row" style={{ gap: 8 }}>
              <McStoneButton
                size="sm"
                variant="emerald"
                leftIcon="play"
                label={autoLoading ? "加载中..." : "自动加载演示"}
                onClick={() => {
                  setLoadVal(0);
                  setAutoLoading(true);
                  playSound("click");
                }}
              />
              <McStoneButton
                size="sm"
                variant="plaque"
                label={steppedBar ? "离散步进：开" : "离散步进：关"}
                onClick={() => setSteppedBar((s) => !s)}
              />
            </div>
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 14 }}>
          <SegmentedLoadingBar
            label="方块材质包渲染进度"
            value={loadVal}
            segments={18}
            stepped={steppedBar}
            enableTickSound
            size="lg"
          />
          <PixelSlider
            label="手动调整进度值"
            min={0}
            max={100}
            step={2}
            value={loadVal}
            onChange={(v) => {
              setAutoLoading(false);
              setLoadVal(v);
            }}
            unit="%"
            accent="emerald"
          />
        </div>
      </PixelCardFrame>

      {/* 5. Modal / Drawer / Tooltip Triggers */}
      <div className="wb-grid-2">
        <PixelCardFrame
          mode="standard"
          header={<span style={{ fontWeight: 800, fontSize: 13 }}>PixelModal & PixelDrawer 覆盖层</span>}
        >
          <div className="wb-stack" style={{ gap: 12 }}>
            <div className="wb-row" style={{ gap: 8 }}>
              <McStoneButton
                size="sm"
                variant="stone"
                label="标准 Modal"
                onClick={() => setModalMode("standard")}
              />
              <McStoneButton
                size="sm"
                variant="gold"
                label="鎏金 Modal"
                onClick={() => setModalMode("gilded")}
              />
              <McStoneButton
                size="sm"
                variant="amethyst"
                label="秘境 Modal"
                onClick={() => setModalMode("hidden")}
              />
            </div>
            <div className="wb-row" style={{ gap: 8 }}>
              <McStoneButton
                size="sm"
                variant="plaque"
                label="打开左侧抽屉"
                onClick={() => setDrawerSide("left")}
              />
              <McStoneButton
                size="sm"
                variant="emerald"
                label="打开右侧抽屉"
                onClick={() => setDrawerSide("right")}
              />
            </div>
          </div>
        </PixelCardFrame>

        <PixelCardFrame
          mode="standard"
          header={<span style={{ fontWeight: 800, fontSize: 13 }}>PixelTooltip 四向气泡</span>}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              flexWrap: "wrap",
              paddingBlock: 22,
            }}
          >
            {(["top", "bottom", "left", "right"] as const).map((placement) => (
              <PixelTooltip
                key={placement}
                placement={placement}
                content={`placement="${placement}" · 像素气泡`}
              >
                <McStoneButton size="sm" variant="plaque" label={`悬停：${placement}`} />
              </PixelTooltip>
            ))}
          </div>
        </PixelCardFrame>
      </div>

      {/* 6. PixelAlert & PixelSkeleton */}
      <div className="wb-grid-2">
        <PixelCardFrame
          mode="standard"
          header={<span style={{ fontWeight: 800, fontSize: 13 }}>PixelAlert 全部 5 种变体</span>}
        >
          <div className="wb-stack" style={{ gap: 10 }}>
            {ALERT_VARIANTS.map((a) => (
              <PixelAlert
                key={a.variant}
                variant={a.variant}
                title={a.title}
                description={a.desc}
              />
            ))}
          </div>
        </PixelCardFrame>

        <PixelCardFrame
          mode="standard"
          header={
            <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
              <span style={{ fontWeight: 800, fontSize: 13 }}>PixelSkeleton 像素骨架屏</span>
              <PixelBadge variant="neutral" size="sm">
                6fps 阶梯闪烁
              </PixelBadge>
            </div>
          }
        >
          <div className="wb-stack" style={{ gap: 16 }}>
            <div className="wb-row" style={{ gap: 14 }}>
              <PixelSkeleton variant="circle" width={48} height={48} />
              <div style={{ flex: 1 }}>
                <PixelSkeleton variant="text" lines={2} />
              </div>
            </div>
            <PixelSkeleton variant="rect" height={42} />
            <PixelSkeleton variant="card" />
          </div>
        </PixelCardFrame>
      </div>

      {/* Modal Instance */}
      <PixelModal
        open={modalMode !== null}
        onClose={() => setModalMode(null)}
        mode={modalMode ?? "standard"}
        icon={modalMode === "hidden" ? "mystic_flower" : modalMode === "gilded" ? "hud_diamond" : "map_scroll"}
        title={
          modalMode === "hidden"
            ? "紫金秘境模态弹窗"
            : modalMode === "gilded"
              ? "鎏金典藏模态弹窗"
              : "标准青岩模态弹窗"
        }
        subtitle="支持 ESC 关闭、遮罩点击关闭与焦点自动恢复"
        footer={
          <div className="wb-row" style={{ justifyContent: "flex-end", width: "100%" }}>
            <McStoneButton size="sm" variant="stone" label="取消" onClick={() => setModalMode(null)} />
            <McStoneButton
              size="sm"
              variant={modalMode === "hidden" ? "amethyst" : "gold"}
              label="确认了解"
              onClick={() => {
                setModalMode(null);
                push({
                  variant: modalMode === "hidden" ? "hidden" : "standard",
                  title: "弹窗操作已确认",
                  durationMs: 2000,
                });
              }}
            />
          </div>
        }
      >
        <div style={{ fontSize: 13.5, lineHeight: 1.65, color: "var(--mc-text-secondary)" }}>
          该模态窗使用 Portal 挂载到顶层并锁定背景滚动。打开时自动依据 mode 播放对应的{" "}
          <strong style={{ color: "#FFD54F" }}>quest_pop</strong> 或{" "}
          <strong style={{ color: "#C59BFF" }}>hidden_portal</strong> 程序化音效。
        </div>
      </PixelModal>

      {/* Drawer Instance */}
      <PixelDrawer
        open={drawerSide !== null}
        onClose={() => setDrawerSide(null)}
        side={drawerSide ?? "right"}
        mode={drawerSide === "left" ? "standard" : "gilded"}
        title={drawerSide === "left" ? "左侧配置抽屉" : "右侧详情抽屉"}
        subtitle="打开时播放 cloud_whoosh 穿云风声"
        footer={
          <McStoneButton
            size="sm"
            variant="gold"
            fullWidth
            label="关闭抽屉"
            onClick={() => setDrawerSide(null)}
          />
        }
      >
        <div className="wb-stack" style={{ gap: 14, fontSize: 13, lineHeight: 1.6 }}>
          <PixelAlert
            variant="info"
            title="抽屉说明"
            description="适合放置筛选条件、组件属性检查器或快捷帮助说明，支持 ESC 与点击遮罩关闭。"
          />
          <PixelSkeleton variant="text" lines={3} />
        </div>
      </PixelDrawer>
    </div>
  );
};
