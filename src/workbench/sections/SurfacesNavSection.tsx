import React, { useState } from "react";
import {
  ConstellationTimeline,
  GildedOctagonPanel,
  McStoneButton,
  PixelAccordion,
  PixelBadge,
  PixelBreadcrumbs,
  PixelCardFrame,
  PixelDivider,
  PixelIcon,
  PixelPagination,
  PixelPlaque,
  PixelSlider,
  PixelTabs,
  SegmentedControl,
  VoxelViewportFrame,
  useMcUi,
} from "../../lib";
import type { SeasonalFrameTheme, SurfaceMode } from "../../lib";
import { ACCORDION_ITEMS, TIMELINE_NODES } from "../data";
import { SectionHeader } from "../SectionHeader";

const SURFACE_MODES: Array<{ mode: SurfaceMode; label: string; desc: string }> = [
  { mode: "standard", label: "standard · 深橄榄缺角", desc: "默认任务与内容容器" },
  { mode: "hidden", label: "hidden · 紫金跑马灯", desc: "4fps 双色虚线交替" },
  { mode: "gilded", label: "gilded · 鎏金典藏", desc: "高光金边与暖色暗底" },
  { mode: "emerald", label: "emerald · 翡翠增益", desc: "成功/增益状态卡片" },
  { mode: "redstone", label: "redstone · 红石警报", desc: "危险/错误强调面板" },
];

const ALL_VIEWPORT_THEMES: Array<{
  theme: SeasonalFrameTheme;
  label: string;
  bg: string;
  icon: "sunrise" | "potion_iced" | "golden_ginkgo" | "badge_snowflake" | "hud_diamond";
}> = [
  { theme: "spring", label: "spring · 春芽", bg: "linear-gradient(135deg, #1b4332, #52b788)", icon: "sunrise" },
  { theme: "summer", label: "summer · 天青", bg: "linear-gradient(135deg, #0b3954, #5ce1e6)", icon: "potion_iced" },
  { theme: "autumn", label: "autumn · 琥珀", bg: "linear-gradient(135deg, #432818, #ffab40)", icon: "golden_ginkgo" },
  { theme: "winter", label: "winter · 霜雪", bg: "linear-gradient(135deg, #14213d, #a6e0ff)", icon: "badge_snowflake" },
  { theme: "vector", label: "vector · 矢量", bg: "linear-gradient(135deg, #1e2d2d, #466262)", icon: "hud_diamond" },
];

export const SurfacesNavSection: React.FC = () => {
  const { playSound } = useMcUi();

  // PixelPlaque state
  const [chamfer, setChamfer] = useState(8);
  const [flashIntensity, setFlashIntensity] = useState(0);

  // GildedOctagonPanel state
  const [sheenKey, setSheenKey] = useState(0);
  const [gildedMarquee, setGildedMarquee] = useState(false);

  // VoxelViewportFrame state
  const [selectedFrame, setSelectedFrame] = useState<SeasonalFrameTheme>("autumn");
  const [wipeKey, setWipeKey] = useState(0);

  // Navigation states
  const [tabsVariant, setTabsVariant] = useState<"plaque" | "notched">("plaque");
  const [activeTab, setActiveTab] = useState("overview");
  const [timelineIdx, setTimelineIdx] = useState(2);
  const [page, setPage] = useState(3);

  const triggerFlash = () => {
    setFlashIntensity(0.95);
    playSound("achievement_chime");
    window.setTimeout(() => setFlashIntensity(0), 260);
  };

  const activeVp =
    ALL_VIEWPORT_THEMES.find((v) => v.theme === selectedFrame) ?? ALL_VIEWPORT_THEMES[0];

  return (
    <div className="wb-stack" style={{ gap: 22 }}>
      <SectionHeader
        icon="map_scroll"
        eyebrow="05 · SURFACES, VIEWPORTS & NAVIGATION"
        title="容器材质、季节视窗与导航组件"
        description="包含 ResizeObserver 45° 斜切青岩牌匾、5 种表面模式缺角卡、鎏金八角典藏面板、Alpha 精准镂空季节视窗、折叠手风琴、像素分割线、弹簧标签页、星轨进度时间线、面包屑及分页器。"
        badgeText="6 SURFACES · 4 NAV"
      />

      {/* 1. PixelPlaque + GildedOctagonPanel */}
      <div className="wb-grid-2">
        <PixelCardFrame
          mode="standard"
          header={
            <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
              <span style={{ fontWeight: 800, fontSize: 13 }}>PixelPlaque（动态斜切 + 白闪）</span>
              <McStoneButton size="sm" variant="gold" label="触发白闪" onClick={triggerFlash} />
            </div>
          }
        >
          <div className="wb-stack" style={{ gap: 16 }}>
            <PixelPlaque
              chamfer={chamfer}
              flash={flashIntensity}
              interactive
              padding="18px 22px"
              onClick={triggerFlash}
            >
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 15, fontWeight: 900, color: "#fff" }}>
                  青岩斜切牌匾 · chamfer={chamfer}px
                </div>
                <div style={{ fontSize: 12, color: "#C9D8D3", marginTop: 4 }}>
                  点击牌匾体验按压凹凸反转与 45° 整数顶点渲染
                </div>
              </div>
            </PixelPlaque>

            <PixelSlider
              label="斜切角尺寸 (chamfer)"
              min={3}
              max={18}
              step={1}
              value={chamfer}
              onChange={setChamfer}
              unit=" px"
              accent="cyan"
            />
          </div>
        </PixelCardFrame>

        <GildedOctagonPanel
          crownGems
          marquee={gildedMarquee}
          sheenKey={sheenKey}
          padding="20px 22px"
        >
          <div className="wb-stack" style={{ gap: 12 }}>
            <div className="wb-row" style={{ justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 900, color: "#FFD54F" }}>
                  GildedOctagonPanel · 鎏金八角典藏面板
                </div>
                <div style={{ fontSize: 12, color: "var(--mc-text-muted)", marginTop: 2 }}>
                  顶部/底部王冠菱形宝石 + 四角鎏金铆钉 + 对角扫光
                </div>
              </div>
              <PixelBadge variant="legendary" size="sm" marquee={gildedMarquee}>
                典藏级
              </PixelBadge>
            </div>
            <div className="wb-row" style={{ gap: 8 }}>
              <McStoneButton
                size="sm"
                variant="gold"
                leftIcon="sparkle"
                label="重播扫光 Sheen"
                onClick={() => {
                  setSheenKey((k) => k + 1);
                  playSound("timeline_step");
                }}
              />
              <McStoneButton
                size="sm"
                variant={gildedMarquee ? "amethyst" : "plaque"}
                label={gildedMarquee ? "跑马灯：开" : "跑马灯：关"}
                onClick={() => {
                  setGildedMarquee((m) => !m);
                  playSound("tick");
                }}
              />
            </div>
          </div>
        </GildedOctagonPanel>
      </div>

      {/* 2. All 5 PixelCardFrame Modes */}
      <div>
        <h2 style={{ fontSize: 16, fontWeight: 900, margin: "0 0 12px" }}>
          PixelCardFrame 全部 5 种 SurfaceMode
        </h2>
        <div className="wb-grid-auto-md">
          {SURFACE_MODES.map((m) => (
            <PixelCardFrame
              key={m.mode}
              mode={m.mode}
              sheen={m.mode === "gilded"}
              interactive
              header={<span style={{ fontSize: 12.5, fontWeight: 900 }}>{m.label}</span>}
              badge={
                <PixelBadge
                  size="sm"
                  variant={
                    m.mode === "hidden"
                      ? "hidden"
                      : m.mode === "gilded"
                        ? "legendary"
                        : m.mode === "emerald"
                          ? "success"
                          : m.mode === "redstone"
                            ? "danger"
                            : "neutral"
                  }
                >
                  {m.mode}
                </PixelBadge>
              }
            >
              <div style={{ fontSize: 12, color: "var(--mc-text-secondary)", lineHeight: 1.5 }}>
                {m.desc}
              </div>
            </PixelCardFrame>
          ))}
        </div>
      </div>

      {/* 3. VoxelViewportFrame Showcase */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>
              VoxelViewportFrame（4 款季节石框 PNG + 纯矢量 SVG 石框）
            </span>
            <McStoneButton
              size="sm"
              variant="emerald"
              leftIcon="refresh"
              label="触发快门切镜"
              onClick={() => {
                setWipeKey((k) => k + 1);
                playSound("cloud_whoosh");
              }}
            />
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 14 }}>
          <div className="wb-row" style={{ gap: 8 }}>
            {ALL_VIEWPORT_THEMES.map((item) => (
              <McStoneButton
                key={item.theme}
                size="sm"
                variant={selectedFrame === item.theme ? "gold" : "plaque"}
                label={item.label}
                onClick={() => {
                  setSelectedFrame(item.theme);
                  setWipeKey((k) => k + 1);
                  playSound("tick");
                }}
              />
            ))}
          </div>
          <div style={{ maxWidth: 680, width: "100%", margin: "0 auto" }}>
            <VoxelViewportFrame
              theme={selectedFrame}
              aspectRatio="16/9"
              transitionKey={wipeKey}
              showStars
              showSparkles
              glow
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
                  background: activeVp.bg,
                }}
              >
                <PixelIcon name={activeVp.icon} size={46} />
                <div style={{ fontSize: 17, fontWeight: 900, textShadow: "2px 2px 0 #0a1011" }}>
                  {activeVp.label}
                </div>
              </div>
            </VoxelViewportFrame>
          </div>
        </div>
      </PixelCardFrame>

      {/* 4. PixelTabs (plaque vs notched) */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>PixelTabs（弹簧游标切换）</span>
            <SegmentedControl<"plaque" | "notched">
              size="sm"
              accent="gold"
              value={tabsVariant}
              onChange={setTabsVariant}
              options={[
                { value: "plaque", label: "plaque 斜切" },
                { value: "notched", label: "notched 缺角" },
              ]}
            />
          </div>
        }
      >
        <PixelTabs
          variant={tabsVariant}
          value={activeTab}
          onChange={(id) => setActiveTab(id)}
          items={[
            {
              id: "overview",
              label: "材质总览",
              icon: "hud_diamond",
              badge: 5,
              content: (
                <div style={{ fontSize: 13, lineHeight: 1.6, color: "var(--mc-text-secondary)" }}>
                  青岩斜切牌匾与深橄榄阶梯缺角卡构成系统的两大骨架容器，支持键盘左右方向键切换焦点并驱动游标弹簧滑动。
                </div>
              ),
            },
            {
              id: "motion",
              label: "弹簧参数",
              icon: "hud_idea_cheer",
              content: (
                <div style={{ fontSize: 13, lineHeight: 1.6, color: "var(--mc-text-secondary)" }}>
                  游标位移采用阻尼 18 / 刚度 280 / 质量 0.6 的轻量级弹簧，在 Reduced Motion 开启时立即瞬移落位。
                </div>
              ),
            },
            {
              id: "a11y",
              label: "无障碍规范",
              icon: "check",
              badge: "AA",
              content: (
                <div style={{ fontSize: 13, lineHeight: 1.6, color: "var(--mc-text-secondary)" }}>
                  内置完整 ARIA tablist/tab/tabpanel 语义与 3px 虚线金色焦点环，确保键盘用户清晰感知当前选中标签。
                </div>
              ),
            },
          ]}
        />
      </PixelCardFrame>

      {/* 5. ConstellationTimeline (Horizontal & Vertical) */}
      <PixelCardFrame
        mode="gilded"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>
              ConstellationTimeline · 6 节点星轨进度时间线（点击任意节点推进）
            </span>
            <PixelBadge variant="legendary" size="sm" marquee={false}>
              当前节点：{timelineIdx + 1} / {TIMELINE_NODES.length}
            </PixelBadge>
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 22 }}>
          <ConstellationTimeline
            nodes={TIMELINE_NODES.map((n, i) => ({
              ...n,
              status: i < timelineIdx ? "completed" : i === timelineIdx ? "active" : "locked",
            }))}
            activeIndex={timelineIdx}
            onSelect={(idx) => setTimelineIdx(idx)}
            orientation="horizontal"
            showProgressBar
          />

          <PixelDivider label="垂直紧凑模式" spacing={2} />

          <div style={{ maxWidth: 420 }}>
            <ConstellationTimeline
              nodes={TIMELINE_NODES.map((n, i) => ({
                ...n,
                status: i < timelineIdx ? "completed" : i === timelineIdx ? "active" : "locked",
              }))}
              activeIndex={timelineIdx}
              onSelect={(idx) => setTimelineIdx(idx)}
              orientation="vertical"
              compact
            />
          </div>
        </div>
      </PixelCardFrame>

      {/* 6. Accordion + Divider + Breadcrumbs + Pagination */}
      <div className="wb-grid-2">
        <PixelCardFrame
          mode="standard"
          header={<span style={{ fontWeight: 800, fontSize: 13 }}>PixelAccordion 手风琴</span>}
        >
          <PixelAccordion items={ACCORDION_ITEMS} defaultOpenIds={["acc-chamfer"]} />
        </PixelCardFrame>

        <PixelCardFrame
          mode="standard"
          header={
            <span style={{ fontWeight: 800, fontSize: 13 }}>
              PixelDivider / PixelBreadcrumbs / PixelPagination
            </span>
          }
        >
          <div className="wb-stack" style={{ gap: 18 }}>
            <div>
              <div style={{ fontSize: 11.5, color: "var(--mc-text-muted)", marginBottom: 8 }}>
                面包屑导航（点击可触发提示音效）
              </div>
              <PixelBreadcrumbs
                items={[
                  { label: "VoxelMC UI", icon: "hud_home", onClick: () => playSound("tick") },
                  { label: "容器与导航", icon: "map_scroll", onClick: () => playSound("tick") },
                  { label: "当前示例页" },
                ]}
              />
            </div>

            <PixelDivider label="菱形铆钉水平分割线" accentColor="#6BFFEC" />

            <div className="wb-row" style={{ height: 48, gap: 16 }}>
              <span style={{ fontSize: 12 }}>左侧区块</span>
              <PixelDivider orientation="vertical" accentColor="#FFD54F" />
              <span style={{ fontSize: 12 }}>中间区块</span>
              <PixelDivider orientation="vertical" accentColor="#C59BFF" />
              <span style={{ fontSize: 12 }}>右侧区块</span>
            </div>

            <PixelDivider label={`分页器：第 ${page} / 12 页`} accentColor="#FFD54F" />

            <PixelPagination
              page={page}
              totalPages={12}
              onPageChange={setPage}
              showFirstLast
            />
          </div>
        </PixelCardFrame>
      </div>
    </div>
  );
};
