import React, { useMemo, useState } from "react";
import {
  ALL_BUILT_IN_ICON_NAMES,
  MC_BIOME_THEMES,
  MC_HIGHLIGHT_COLORS,
  MC_ICON_CATEGORIES,
  MC_ICON_META,
  MC_ILLUSTRATIONS,
  MC_MATERIALS,
  MC_RARITY_SPECS,
  MC_SPRITE_ATLASES,
  PixelAtlasSprite,
  PixelBadge,
  PixelCardFrame,
  PixelDivider,
  PixelEmptyState,
  PixelIcon,
  PixelIllustration,
  PixelSearchBox,
  SegmentedControl,
  useMcUi,
  usePixelToast,
} from "../../lib";
import type {
  BuiltInIllustrationName,
  BuiltInSpriteAtlasId,
  HighlightColor,
  IconCategoryId,
  PixelEmptyStatePreset,
  RarityTier,
} from "../../lib";
import { BIOME_ORDER } from "../data";
import { CodeSnippetBox } from "../CodeSnippetBox";
import { SectionHeader } from "../SectionHeader";

const MATERIAL_KEYS = Object.keys(MC_MATERIALS) as Array<keyof typeof MC_MATERIALS>;
const RARITY_ORDER: RarityTier[] = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "hidden",
];
const HIGHLIGHT_ORDER: HighlightColor[] = ["gold", "cyan", "green", "pink", "purple"];
const ATLAS_IDS = Object.keys(MC_SPRITE_ATLASES) as BuiltInSpriteAtlasId[];
const ILLUSTRATION_IDS = Object.keys(MC_ILLUSTRATIONS) as BuiltInIllustrationName[];

type BgPreviewMode = "dark" | "light" | "checker";

const CSS_TOKEN_SNIPPET = `/* 引入核心令牌样式表 */
import "voxel-mc-ui/styles.css";

/* 通过 data-mc-theme 切换 7 大日夜间生态主题 */
<html data-mc-theme="parchment">
  <!-- 日间阅读：parchment / sandstone -->
  <!-- 夜间沉浸：dawn / spring / summer / autumn / hidden -->
</html>`;

const MEDIA_COMPONENTS_SNIPPET = `import {
  PixelIcon,
  PixelAtlasSprite,
  PixelIllustration,
  PixelEmptyState,
} from "voxel-mc-ui/web";

<PixelIcon name="rpg_sword_diamond" size={32} />
<PixelAtlasSprite icon="web_quill_ink" size={32} />
<PixelIllustration name="banner_scholar_library" frame="notched" badge="16:9 HD" />
<PixelEmptyState preset="404" primaryAction={{ label: "返回首页", href: "/" }} />`;

export const TokensSection: React.FC = () => {
  const { theme, setTheme, playSound, resolveAsset } = useMcUi();
  const { push } = usePixelToast();
  const [copiedIcon, setCopiedIcon] = useState<string | null>(null);
  const [iconQuery, setIconQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<IconCategoryId | "all">("all");
  const [bgMode, setBgMode] = useState<BgPreviewMode>("dark");
  const [iconSize, setIconSize] = useState<"24" | "32" | "48">("32");
  const [emptyPreset, setEmptyPreset] = useState<PixelEmptyStatePreset>("empty");

  const filteredIcons = useMemo(() => {
    const q = iconQuery.trim().toLowerCase();
    return ALL_BUILT_IN_ICON_NAMES.filter((name) => {
      const meta = MC_ICON_META[name];
      if (activeCategory !== "all" && meta.category !== activeCategory) return false;
      if (!q) return true;
      return (
        name.toLowerCase().includes(q) ||
        meta.label.toLowerCase().includes(q) ||
        meta.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [iconQuery, activeCategory]);

  const copyText = (text: string, title: string, subtitle: string) => {
    playSound("click");
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => undefined);
    }
    setCopiedIcon(text);
    window.setTimeout(() => {
      setCopiedIcon((cur) => (cur === text ? null : cur));
    }, 1200);
    push({
      variant: "standard",
      title,
      subtitle,
      durationMs: 1900,
      sound: false,
    });
  };

  const tileSurfaceStyle: React.CSSProperties =
    bgMode === "light"
      ? {
          background: "#F5ECD8",
          color: "#2C2418",
          borderColor: "#B7A687",
        }
      : bgMode === "checker"
        ? {
            backgroundColor: "#1a2224",
            backgroundImage:
              "linear-gradient(45deg, #273236 25%, transparent 25%), linear-gradient(-45deg, #273236 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #273236 75%), linear-gradient(-45deg, transparent 75%, #273236 75%)",
            backgroundSize: "14px 14px",
            backgroundPosition: "0 0, 0 7px, 7px -7px, -7px 0",
            color: "#EEF4F2",
          }
        : {
            background: "#131B1E",
            color: "#DCE5D8",
          };

  const previewSizeNum = Number(iconSize);

  return (
    <div className="wb-stack" style={{ gap: 22 }}>
      <SectionHeader
        icon="hud_diamond"
        eyebrow="02 · DESIGN TOKENS, MATERIALS & PIXEL ASSETS"
        title="设计令牌、319 图标库、27 套精灵图集与高清插画中心"
        description="统一管理 5 大签名材质、7 套日夜间生态主题、6 级稀有度发光系统、319 枚内置图标（271 枚 PNG + 48 枚 SVG，含 81 枚官方品牌像素徽标与 54 枚 AI/科普/商业/视频/历史/隐喻专项图标）、27 套 3×3 透明游戏精灵图集与 8 套高清像素插画/空状态场景。"
        badgeText="5 MATERIALS · 7 THEMES · 319 ICONS · 27 ATLASES · 8 HD"
      />

      {/* 1. 5 Signature Materials Dissection */}
      <div>
        <h2 style={{ fontSize: 16, fontWeight: 900, margin: "0 0 12px" }}>
          1. 五大签名材质解剖（MC_MATERIALS）
        </h2>
        <div className="wb-grid-auto-lg">
          {MATERIAL_KEYS.map((key) => {
            const mat = MC_MATERIALS[key];
            const cardMode =
              key === "gildedPanel"
                ? "gilded"
                : key === "hiddenMarquee"
                  ? "hidden"
                  : "standard";
            return (
              <PixelCardFrame
                key={key}
                mode={cardMode}
                header={
                  <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <span style={{ fontSize: 14, fontWeight: 900, color: "#fff" }}>
                      {mat.name}
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: 10.5,
                        color: "var(--mc-text-muted)",
                      }}
                    >
                      {mat.enName}
                    </span>
                  </div>
                }
              >
                <div className="wb-stack" style={{ gap: 8, fontSize: 12 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: 8,
                      background: "rgba(0,0,0,0.3)",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    <div
                      style={{
                        width: 48,
                        height: 36,
                        flexShrink: 0,
                        background:
                          key === "plaque"
                            ? "linear-gradient(180deg, #466262, #2F4444)"
                            : key === "notchedCard"
                              ? "rgba(28,36,30,0.96)"
                              : key === "gildedPanel"
                                ? "linear-gradient(180deg, #241F16, #121616)"
                                : key === "hiddenMarquee"
                                  ? "rgba(26,22,34,0.96)"
                                  : "linear-gradient(180deg, #9EA2A4, #7C8082)",
                        border:
                          key === "hiddenMarquee"
                            ? "2px dashed #FFD54F"
                            : key === "gildedPanel"
                              ? "2px solid #FFD54F"
                              : key === "notchedCard"
                                ? "2px solid #DCE5D8"
                                : key === "plaque"
                                  ? "2px solid #9AB5B3"
                                  : "2px solid #C8CCCC",
                        boxShadow: "inset -2px -2px 0 rgba(0,0,0,0.5), 2px 2px 0 #0a1011",
                        clipPath:
                          key === "stoneButton"
                            ? undefined
                            : "polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)",
                      }}
                    />
                    <div style={{ lineHeight: 1.45, color: "var(--mc-text-secondary)" }}>
                      <div>
                        <strong>切角：</strong>
                        {mat.chamfer}
                      </div>
                      <div>
                        <strong>光源：</strong>135° 左上受光
                      </div>
                    </div>
                  </div>
                  <div>
                    <strong style={{ color: "#FFD54F" }}>面色梯度：</strong>
                    {mat.gradient}
                  </div>
                  <div>
                    <strong style={{ color: "#6BFFEC" }}>高光边：</strong>
                    {mat.bevelLight}
                  </div>
                  <div>
                    <strong style={{ color: "#C59BFF" }}>背阴/框线：</strong>
                    {mat.bevelDark} · {mat.outline}
                  </div>
                  <div
                    style={{
                      paddingTop: 6,
                      borderTop: "1px dashed rgba(255,255,255,0.14)",
                      color: "var(--mc-text-muted)",
                    }}
                  >
                    适用：{mat.usage}
                  </div>
                </div>
              </PixelCardFrame>
            );
          })}
        </div>
      </div>

      {/* 2. 7 Biome Themes */}
      <div>
        <h2 style={{ fontSize: 16, fontWeight: 900, margin: "0 0 12px" }}>
          2. 七大生态主题色板（2 套日间阅读 + 5 套夜间沉浸）
        </h2>
        <div className="wb-grid-auto-md">
          {BIOME_ORDER.map((id) => {
            const spec = MC_BIOME_THEMES[id];
            const active = theme === id;
            return (
              <button
                key={id}
                type="button"
                className="wb-swatch-card mc-focusable"
                onClick={() => {
                  setTheme(id);
                  playSound(id === "hidden" ? "hidden_portal" : "quest_pop");
                }}
                style={{
                  borderColor: active ? spec.accent : "#0c100d",
                  boxShadow: active
                    ? `0 0 0 2px ${spec.accent}, 0 0 18px ${spec.borderGlow}`
                    : undefined,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    height: 36,
                    width: "100%",
                    border: "2px solid #0a1011",
                    overflow: "hidden",
                  }}
                >
                  <div style={{ flex: 2, background: spec.plaqueTop }} />
                  <div style={{ flex: 2, background: spec.plaqueMid }} />
                  <div style={{ flex: 2, background: spec.plaqueBot }} />
                  <div style={{ flex: 1.5, background: spec.accent }} />
                  <div style={{ flex: 1.2, background: spec.accentSecondary }} />
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    width: "100%",
                  }}
                >
                  <span style={{ fontSize: 13.5, fontWeight: 900 }}>
                    {spec.isLight ? "☀ " : "☾ "}
                    {spec.label}
                  </span>
                  {active && (
                    <PixelBadge variant={id === "hidden" ? "hidden" : "success"} size="sm">
                      当前
                    </PixelBadge>
                  )}
                </div>
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 11,
                    color: "var(--mc-text-muted)",
                  }}
                >
                  data-mc-theme="{id}" · {spec.accent}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Rarity & Highlight Colors */}
      <div className="wb-grid-2">
        <PixelCardFrame
          mode="standard"
          header={<span style={{ fontWeight: 800, fontSize: 13 }}>6 级稀有度阶梯（MC_RARITY_SPECS）</span>}
        >
          <div className="wb-grid-2" style={{ gap: 10 }}>
            {RARITY_ORDER.map((r) => {
              const spec = MC_RARITY_SPECS[r];
              return (
                <div
                  key={r}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 12px",
                    background: spec.bg,
                    border: `2px ${spec.marquee ? "dashed" : "solid"} ${spec.border}`,
                    boxShadow: `0 0 10px ${spec.glow}`,
                  }}
                >
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      background: spec.color,
                      border: "2px solid #0a1011",
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 900, color: spec.color }}>
                      {spec.label} · {r}
                    </div>
                    <div
                      style={{
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: 10.5,
                        color: "var(--mc-text-muted)",
                      }}
                    >
                      {spec.color}
                      {spec.marquee ? " · 跑马灯" : ""}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </PixelCardFrame>

        <PixelCardFrame
          mode="standard"
          header={<span style={{ fontWeight: 800, fontSize: 13 }}>高亮语义色与字体层级</span>}
        >
          <div className="wb-stack" style={{ gap: 12 }}>
            <div className="wb-row" style={{ gap: 8 }}>
              {HIGHLIGHT_ORDER.map((hc) => {
                const pal = MC_HIGHLIGHT_COLORS[hc];
                return (
                  <span
                    key={hc}
                    style={{
                      padding: "6px 10px",
                      fontSize: 12.5,
                      fontWeight: 900,
                      color: pal.color,
                      textShadow: pal.shadow,
                      background: "rgba(0,0,0,0.45)",
                      border: `1px solid ${pal.color}`,
                    }}
                  >
                    {hc} · {pal.color}
                  </span>
                );
              })}
            </div>
            <PixelDivider label="字体层级" spacing={2} />
            <div className="wb-stack" style={{ gap: 6, fontSize: 12.5 }}>
              <div style={{ fontSize: 20, fontWeight: 900, textShadow: "2px 2px 0 #0a1011" }}>
                展示标题 Display · 20px / 900
              </div>
              <div style={{ fontSize: 15, fontWeight: 800, color: "var(--mc-text-primary)" }}>
                模块标题 Heading · 15px / 800
              </div>
              <div style={{ fontSize: 13.5, color: "var(--mc-text-secondary)" }}>
                正文字阶 Body · 13.5px / PingFang SC 回退链
              </div>
              <div
                style={{
                  fontFamily: "var(--mc-font-numeral)",
                  fontVariantNumeric: "tabular-nums",
                  fontSize: 16,
                  fontWeight: 800,
                  color: "#FFD54F",
                }}
              >
                数字等宽 Numeral · 01,234,567.89 (+38%)
              </div>
              <div
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 12,
                  color: "#6BFFEC",
                }}
              >
                代码等宽 Mono · var(--mc-plaque-bevel-light)
              </div>
            </div>
          </div>
        </PixelCardFrame>
      </div>

      {/* 4. 319-Icon Searchable & Filterable Pixel Asset Center */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontWeight: 800, fontSize: 13.5 }}>
              4. 内置 319 枚像素图标中心（271 PNG + 48 SVG · 当前显示 {filteredIcons.length} 枚）
            </span>
            <PixelBadge variant="legendary" size="sm" marquee={false}>
              点击复制图标名
            </PixelBadge>
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 16 }}>
          {/* Controls bar */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 12,
              justifyContent: "space-between",
            }}
          >
            <div style={{ flex: "1 1 260px", maxWidth: 420 }}>
              <PixelSearchBox
                value={iconQuery}
                onChange={(e) => setIconQuery(e.target.value)}
                onClear={() => setIconQuery("")}
                placeholder="搜索中文名、英文 ID 或标签（如：剑、博客、狐狸、rss）..."
                size="sm"
              />
            </div>

            <div className="wb-row" style={{ gap: 10, flexWrap: "wrap" }}>
              <SegmentedControl<BgPreviewMode>
                size="sm"
                accent="plaque"
                value={bgMode}
                onChange={setBgMode}
                options={[
                  { value: "dark", label: "暗夜石板" },
                  { value: "light", label: "羊皮纸" },
                  { value: "checker", label: "透明棋盘" },
                ]}
              />
              <SegmentedControl<"24" | "32" | "48">
                size="sm"
                accent="gold"
                value={iconSize}
                onChange={setIconSize}
                options={[
                  { value: "24", label: "24px" },
                  { value: "32", label: "32px" },
                  { value: "48", label: "48px" },
                ]}
              />
            </div>
          </div>

          {/* 15 Category Filter Pills */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            <button
              type="button"
              className="mc-focusable"
              onClick={() => {
                setActiveCategory("all");
                playSound("tick");
              }}
              style={{
                padding: "5px 10px",
                fontSize: 11.5,
                fontWeight: 800,
                cursor: "pointer",
                background: activeCategory === "all" ? "var(--mc-accent)" : "var(--mc-bg-sunken)",
                color: activeCategory === "all" ? "#111618" : "var(--mc-text-secondary)",
                border: "2px solid var(--mc-stone-border)",
              }}
            >
              全部 ({ALL_BUILT_IN_ICON_NAMES.length})
            </button>
            {MC_ICON_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className="mc-focusable"
                  onClick={() => {
                    setActiveCategory(cat.id);
                    playSound("tick");
                  }}
                  style={{
                    padding: "5px 10px",
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: "pointer",
                    background: active ? cat.accent : "var(--mc-bg-sunken)",
                    color: active ? "#111618" : "var(--mc-text-secondary)",
                    border: `2px solid ${active ? "#0b1112" : "var(--mc-stone-border)"}`,
                  }}
                >
                  {cat.label} ({cat.icons.length})
                </button>
              );
            })}
          </div>

          {/* Filtered Icon Grid */}
          {filteredIcons.length === 0 ? (
            <PixelEmptyState
              compact
              preset="empty"
              title="没有找到匹配的像素图标"
              description={`当前关键词「${iconQuery}」无匹配结果，试试重置搜索或切换到「全部」分类。`}
              primaryAction={{
                label: "重置筛选",
                icon: "refresh",
                onClick: () => {
                  setIconQuery("");
                  setActiveCategory("all");
                },
              }}
            />
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(112px, 1fr))",
                gap: 8,
              }}
            >
              {filteredIcons.map((name) => {
                const meta = MC_ICON_META[name];
                const isCopied = copiedIcon === name;
                return (
                  <button
                    key={name}
                    type="button"
                    className="wb-icon-tile mc-focusable"
                    onClick={() =>
                      copyText(
                        name,
                        `已复制图标名：${name}`,
                        `<PixelIcon name="${name}" size={${previewSizeNum}} /> · ${meta.label}`
                      )
                    }
                    title={`${meta.label} (${name}) — 点击复制`}
                    style={{
                      ...tileSurfaceStyle,
                      minHeight: previewSizeNum + 54,
                      justifyContent: "center",
                      gap: 5,
                      padding: "10px 6px",
                    }}
                  >
                    <PixelIcon
                      name={name}
                      size={previewSizeNum}
                      color={bgMode === "light" ? "#2C2418" : "var(--mc-accent)"}
                    />
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        color: bgMode === "light" ? "#2C2418" : "#F3F7F5",
                        textShadow: "none",
                      }}
                    >
                      {isCopied ? "✓ 已复制" : meta.label}
                    </span>
                    <span
                      style={{
                        fontSize: 9.5,
                        fontFamily: "var(--mc-font-mono)",
                        opacity: 0.72,
                        wordBreak: "break-all",
                        textAlign: "center",
                        textShadow: "none",
                      }}
                    >
                      {name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </PixelCardFrame>

      {/* 5. 27 × 3×3 Transparent Sprite Atlases */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontWeight: 800, fontSize: 13.5 }}>
              5. 二十七套 3×3 透明游戏精灵图集（MC_SPRITE_ATLASES · 384×384 RGBA · 单次 HTTP 请求）
            </span>
            <PixelBadge variant="info" size="sm">
              {"<PixelAtlasSprite />"}
            </PixelBadge>
          </div>
        }
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
            gap: 12,
          }}
        >
          {ATLAS_IDS.map((atlasId) => {
            const spec = MC_SPRITE_ATLASES[atlasId];
            return (
              <div
                key={atlasId}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  padding: 10,
                  background: "var(--mc-bg-sunken)",
                  border: "2px solid var(--mc-stone-border)",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    aspectRatio: "1 / 1",
                    backgroundColor: "#131B1E",
                    backgroundImage:
                      "linear-gradient(45deg, #1d282c 25%, transparent 25%), linear-gradient(-45deg, #1d282c 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1d282c 75%), linear-gradient(-45deg, transparent 75%, #1d282c 75%)",
                    backgroundSize: "16px 16px",
                    backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0",
                    border: "2px solid #0b1011",
                    display: "grid",
                    placeItems: "center",
                    overflow: "hidden",
                  }}
                >
                  <img
                    src={resolveAsset(spec.src)}
                    alt={`${spec.label} 3×3 精灵图集`}
                    className="mc-pixelated"
                    style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
                  />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 900 }}>{spec.label}</div>
                    <div style={{ fontSize: 10.5, fontFamily: "var(--mc-font-mono)", color: "var(--mc-text-muted)" }}>
                      atlas_{atlasId}.png · 3×3
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    <PixelAtlasSprite icon={spec.icons[0]} size={22} />
                    <PixelAtlasSprite icon={spec.icons[4]} size={22} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </PixelCardFrame>

      {/* 6. 8 HD Pixel Illustrations & Empty State Theater */}
      <PixelCardFrame
        mode="gilded"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontWeight: 800, fontSize: 13.5, color: "#FFD54F" }}>
              6. 八套高清像素插画、徽章与空状态场景剧场（MC_ILLUSTRATIONS + PixelEmptyState）
            </span>
            <PixelBadge variant="legendary" size="sm" marquee={false}>
              4 × 16:9 HD · 4 × 512 RGBA
            </PixelBadge>
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 20 }}>
          {/* 4 Widescreen 16:9 HD Banners */}
          <div className="wb-grid-2" style={{ gap: 16 }}>
            {ILLUSTRATION_IDS.filter((id) => !MC_ILLUSTRATIONS[id].transparent).map((id) => {
              const spec = MC_ILLUSTRATIONS[id];
              return (
                <PixelIllustration
                  key={id}
                  name={id}
                  frame="notched"
                  badge="1280×720 · 16:9"
                  caption={
                    <span>
                      <strong style={{ color: "var(--mc-text-primary)" }}>{spec.label}</strong> ·{" "}
                      <code>{id}</code> — {spec.usage}
                    </span>
                  }
                />
              );
            })}
          </div>

          <PixelDivider label="透明等距空状态插画 & 剑羽公会纹章 (512×512 RGBA)" spacing={2} />

          {/* 4 Transparent Vignettes / Crest */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: 14,
            }}
          >
            {ILLUSTRATION_IDS.filter((id) => MC_ILLUSTRATIONS[id].transparent).map((id) => {
              const spec = MC_ILLUSTRATIONS[id];
              return (
                <div
                  key={id}
                  style={{
                    padding: 16,
                    background: "var(--mc-bg-sunken)",
                    border: "2px solid var(--mc-divider)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 10,
                    textAlign: "center",
                  }}
                >
                  <PixelIllustration name={id} maxWidth={168} floatIdle />
                  <div style={{ fontSize: 13, fontWeight: 900 }}>{spec.label}</div>
                  <div style={{ fontSize: 10.5, fontFamily: "var(--mc-font-mono)", color: "var(--mc-accent)" }}>
                    {id}
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--mc-text-muted)", lineHeight: 1.45 }}>
                    {spec.usage}
                  </div>
                </div>
              );
            })}
          </div>

          <PixelDivider label="PixelEmptyState 实时交互切换器" spacing={2} />

          <div className="wb-stack" style={{ gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "center" }}>
              <SegmentedControl<PixelEmptyStatePreset>
                size="sm"
                accent="gold"
                value={emptyPreset}
                onChange={setEmptyPreset}
                options={[
                  { value: "empty", label: "搜索无结果" },
                  { value: "404", label: "404 迷途" },
                  { value: "construction", label: "模块锻造中" },
                  { value: "offline", label: "网络中断" },
                ]}
              />
            </div>
            <PixelEmptyState
              preset={emptyPreset}
              primaryAction={{
                label: emptyPreset === "404" ? "返回首页" : "重新加载",
                icon: emptyPreset === "404" ? "hud_home" : "refresh",
                onClick: () =>
                  push({
                    variant: "standard",
                    title: `已触发「${emptyPreset}」主按钮动作`,
                    durationMs: 1800,
                  }),
              }}
              secondaryAction={{
                label: "查看接入文档",
                onClick: () =>
                  push({
                    variant: "standard",
                    title: "可查看 docs/03 或 docs/05",
                    durationMs: 1800,
                  }),
              }}
            />
          </div>
        </div>
      </PixelCardFrame>

      {/* 7. Copyable Snippets */}
      <div className="wb-grid-2">
        <CodeSnippetBox title="CSS Custom Properties 接入" language="CSS" code={CSS_TOKEN_SNIPPET} />
        <CodeSnippetBox title="新媒体资产组件示例" language="TSX" code={MEDIA_COMPONENTS_SNIPPET} />
      </div>
    </div>
  );
};
