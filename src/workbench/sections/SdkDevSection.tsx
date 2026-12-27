import React, { useMemo, useState } from "react";
import {
  ItemSlot,
  McStoneButton,
  McUiProvider,
  PixelBadge,
  PixelCardFrame,
  PixelIcon,
  PixelModal,
  PixelPlaque,
  PixelSlider,
  PixelToastProvider,
  useMcUi,
  usePixelToast,
} from "../../lib";
import type { CustomTokenOverrides } from "../../lib";
import { CodeSnippetBox } from "../CodeSnippetBox";
import { SectionHeader } from "../SectionHeader";

/* ==========================================================================
   Custom Token Forge Presets
   ========================================================================== */

interface TokenPreset {
  id: string;
  label: string;
  subtitle: string;
  accent: string;
  plaqueTop: string;
  plaqueMid: string;
  plaqueBot: string;
  gold: string;
}

const TOKEN_PRESETS: TokenPreset[] = [
  {
    id: "abyss",
    label: "深海磷光",
    subtitle: "Abyss Biolume",
    accent: "#38F2FF",
    plaqueTop: "#1C4B5C",
    plaqueMid: "#133542",
    plaqueBot: "#0C242E",
    gold: "#6BFFEC",
  },
  {
    id: "magma",
    label: "熔岩赤铁",
    subtitle: "Magma Basalt",
    accent: "#FF7043",
    plaqueTop: "#642C22",
    plaqueMid: "#471D17",
    plaqueBot: "#2E120E",
    gold: "#FFCA28",
  },
  {
    id: "emerald",
    label: "翡翠星辉",
    subtitle: "Emerald Star",
    accent: "#4EE89B",
    plaqueTop: "#205944",
    plaqueMid: "#174232",
    plaqueBot: "#0F2E22",
    gold: "#FFE066",
  },
];

/* ==========================================================================
   3 Bespoke Inline Pixel-Art SVG DataURI Custom Icons
   ========================================================================== */

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const CUSTOM_SPRITE_URIS: Record<string, string> = {
  ember_blade: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
      <rect x="11" y="1" width="4" height="2" fill="#FFEB3B"/>
      <rect x="10" y="3" width="4" height="2" fill="#FF9800"/>
      <rect x="8" y="5" width="4" height="2" fill="#FF5722"/>
      <rect x="6" y="7" width="4" height="2" fill="#E64A19"/>
      <rect x="3" y="8" width="4" height="2" fill="#FFD54F"/>
      <rect x="4" y="10" width="2" height="2" fill="#8D6E63"/>
      <rect x="2" y="12" width="3" height="2" fill="#5D4037"/>
      <rect x="1" y="13" width="2" height="2" fill="#FFD54F"/>
      <rect x="12" y="2" width="1" height="1" fill="#FFFFFF"/>
    </svg>`
  ),
  frost_rune: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
      <rect x="6" y="1" width="4" height="2" fill="#B3E5FC"/>
      <rect x="4" y="3" width="8" height="2" fill="#4FC3F7"/>
      <rect x="2" y="5" width="12" height="6" fill="#0288D1"/>
      <rect x="4" y="11" width="8" height="2" fill="#4FC3F7"/>
      <rect x="6" y="13" width="4" height="2" fill="#B3E5FC"/>
      <rect x="7" y="4" width="2" height="8" fill="#E1F5FE"/>
      <rect x="4" y="7" width="8" height="2" fill="#E1F5FE"/>
    </svg>`
  ),
  emerald_flask: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
      <rect x="6" y="1" width="4" height="2" fill="#A1887F"/>
      <rect x="5" y="3" width="6" height="2" fill="#CFD8DC"/>
      <rect x="4" y="5" width="8" height="2" fill="#B0BEC5"/>
      <rect x="2" y="7" width="12" height="6" fill="#00E676"/>
      <rect x="3" y="13" width="10" height="2" fill="#00A152"/>
      <rect x="4" y="8" width="2" height="3" fill="#B9F6CA"/>
      <rect x="9" y="10" width="2" height="2" fill="#69F0AE"/>
    </svg>`
  ),
};

const CUSTOM_ICON_DEFS = [
  { key: "ember_blade", label: "炽焰之刃", rarity: "legendary" as const, desc: "火属性自定义 SVG DataURI 图标" },
  { key: "frost_rune", label: "霜语符文", rarity: "rare" as const, desc: "冰晶魔纹自定义 SVG DataURI 图标" },
  { key: "emerald_flask", label: "翡翠灵药", rarity: "epic" as const, desc: "炼金瓶自定义 SVG DataURI 图标" },
];

/* ==========================================================================
   Isolated Preview Inner Component (Tests Nested Portal Inheritance!)
   ========================================================================== */

const ForgedThemePreviewInner: React.FC<{ presetName: string }> = ({ presetName }) => {
  const { push } = usePixelToast();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="wb-stack" style={{ gap: 14 }}>
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 900, fontSize: 13.5 }}>
              隔离预览舞台 · {presetName}
            </span>
            <PixelBadge variant="info" size="sm">
              syncDocumentRoot=false
            </PixelBadge>
          </div>
        }
        footer={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontSize: 11.5, color: "var(--mc-text-muted)" }}>
              弹窗与 Toast 经由独立 Portal Host 渲染，完整继承上方 Token！
            </span>
            <div className="wb-row" style={{ gap: 8 }}>
              <McStoneButton
                size="sm"
                variant="plaque"
                label="推送局部 Toast"
                onClick={() =>
                  push({
                    variant: "standard",
                    title: `Portal 继承成功 · ${presetName}`,
                    subtitle: "此 Toast 使用嵌套 McUiProvider 注入的 customTokens",
                    durationMs: 2800,
                  })
                }
              />
              <McStoneButton
                size="sm"
                variant="gold"
                label="打开局部弹窗"
                onClick={() => setModalOpen(true)}
              />
            </div>
          </div>
        }
      >
        <div className="wb-grid-2" style={{ alignItems: "center", gap: 14 }}>
          <PixelPlaque padding="12px 14px" accentColor="var(--mc-accent)">
            <div style={{ fontWeight: 900, fontSize: 14, color: "var(--mc-accent)" }}>
              青岩牌匾实时变色
            </div>
            <div style={{ fontSize: 12, color: "var(--mc-text-secondary)", marginTop: 4 }}>
              不影响外层工作台主题，可同时在同一页面嵌入多套风格。
            </div>
          </PixelPlaque>
          <div className="wb-row" style={{ gap: 8 }}>
            <McStoneButton size="sm" variant="plaque" label="Plaque 按钮" />
            <McStoneButton size="sm" variant="emerald" label="Emerald" />
            <PixelBadge variant="legendary" size="md" marquee={false}>
              主题徽章
            </PixelBadge>
          </div>
        </div>
      </PixelCardFrame>

      <PixelModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`局部主题弹窗 · ${presetName}`}
        subtitle="Portal 自动同步 data-mc-theme 与 customTokens"
        mode="gilded"
        size="sm"
        footer={
          <McStoneButton size="sm" variant="gold" label="关闭弹窗" onClick={() => setModalOpen(false)} />
        }
      >
        <div style={{ fontSize: 13, lineHeight: 1.65 }}>
          即使 <code style={{ color: "var(--mc-accent)" }}>syncDocumentRoot=false</code>，
          <code style={{ color: "var(--mc-gold)" }}>McUiProvider</code> 仍会为子树创建独立{" "}
          <code>.mc-portal-host</code> 并注入全部 CSS 自定义变量。
        </div>
      </PixelModal>
    </div>
  );
};

/* ==========================================================================
   Code Templates (dist-lib & 4 headless gameHooks)
   ========================================================================== */

const NPM_EXPORTS_SNIPPET = `// package.json exports（dist-lib 标准构建产物）
{
  "exports": {
    ".": {
      "types": "./dist-lib/index.d.ts",
      "import": "./dist-lib/index.js",
      "require": "./dist-lib/index.cjs"
    },
    "./styles.css": "./dist-lib/styles.css",
    "./tokens.css": "./dist-lib/styles.css"
  }
}

// 宿主项目引入方式（styles.css / tokens.css 双别名等价）
import { McUiProvider, BossHealthBar, SurvivalVitalsBar } from "voxel-mc-ui";
import "voxel-mc-ui/styles.css";`;

const PROVIDER_SDK_SNIPPET = `<McUiProvider
  theme="dawn"
  assetBaseUrl="https://cdn.example.com/voxel-mc-ui"
  defaultSoundVolume={0.55}
  defaultSfxVolume={0.75}
  customTokens={{
    "--mc-accent": "#38F2FF",
    "--mc-plaque-top": "#1C4B5C",
  }}
  customIcons={{
    ember_blade: "data:image/svg+xml;utf8,...",
    my_badge: <MyCustomSvg />,
  }}
  soundOverrides={{
    hit_impact: "/sfx/heavy_sword.mp3",
    coin_buy: (vol) => myEngine.play("coin", vol),
  }}
>
  <App />
</McUiProvider>`;

const HOOK_HOTKEYS_SNIPPET = `import { useHotkeys } from "voxel-mc-ui";

useHotkeys({
  "mod+k": () => setPaletteOpen(true),
  "e": () => toggleInventory(),
  "shift+1": () => castSkill(1),
  "escape": () => closeActiveOverlay(),
});`;

const HOOK_ROVING_SNIPPET = `import { useRovingGridFocus } from "voxel-mc-ui";

const { activeIndex, onKeyDown, getTabIndex } = useRovingGridFocus({
  count: 20,
  columns: 5,
  loop: true,
  onSelect: (idx) => equipOrUseSlot(idx),
});

<div role="grid" onKeyDown={onKeyDown}>
  {slots.map((item, idx) => (
    <button key={idx} tabIndex={getTabIndex(idx)} />
  ))}
</div>`;

const HOOK_INVENTORY_SNIPPET = `import { useInventoryState } from "voxel-mc-ui";

const bag = useInventoryState(initialItems, { defaultMaxStack: 64 });

// 自动处理堆叠合并 / 交换 / 对半拆分 / 消耗
bag.moveOrMerge(fromIdx, toIdx);
bag.splitHalf(slotIdx);
bag.consume(slotIdx, 1);
bag.reset();`;

const HOOK_TYPEWRITER_SNIPPET = `import { useTypewriter } from "voxel-mc-ui";

const { visibleSegments, isComplete, skip } = useTypewriter(
  [
    { text: "获得 " },
    { text: "星辉钻石剑", highlight: true, color: "gold" },
    { text: "！" },
  ],
  { speedCharsPerSec: 32, onChar: () => playSound("tick") }
);`;

const NEXTJS_MDX_SNIPPET = `// 1) app/layout.tsx (Server Component)
import "voxel-mc-ui/styles.css";
import "voxel-mc-ui/prose.css";
import { McUiProvider } from "voxel-mc-ui/web";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" data-mc-theme="parchment" suppressHydrationWarning>
      <body>
        <McUiProvider preset="blog" persistThemeKey="site-theme">
          {children}
        </McUiProvider>
      </body>
    </html>
  );
}

// 2) mdx-components.tsx ("use client" 映射 @next/mdx)
"use client";
import { createMcMdxComponents } from "voxel-mc-ui/web";
export function useMDXComponents(components = {}) {
  return { ...createMcMdxComponents(), ...components };
}`;

const ASTRO_STATIC_SNIPPET = `---
// src/layouts/BlogLayout.astro — 零客户端 JS 静态博客
import "voxel-mc-ui/styles.css";
import "voxel-mc-ui/prose.css";
---
<html lang="zh-CN" data-mc-theme="parchment">
  <body class="mc-root">
    <main class="mc-static-card" style="max-width: 780px; margin: 40px auto; padding: 32px;">
      <article class="mc-prose" data-dropcap="true">
        <slot />
      </article>
    </main>
  </body>
</html>`;

const TAILWIND_PRESET_SNIPPET = `// tailwind.config.ts (Tailwind CSS v3)
import type { Config } from "tailwindcss";
import voxelPreset from "voxel-mc-ui/tailwind-preset";

export default {
  presets: [voxelPreset],
  content: ["./src/**/*.{ts,tsx,astro,mdx}"],
} satisfies Config;

/* Tailwind CSS v4 (app.css) */
@import "tailwindcss";
@import "voxel-mc-ui/styles.css";
@import "voxel-mc-ui/prose.css";`;

/* ==========================================================================
   Main SdkDevSection Component
   ========================================================================== */

export const SdkDevSection: React.FC = () => {
  const {
    soundEnabled,
    setSoundEnabled,
    soundVolume,
    setSoundVolume,
    sfxVolume,
    setSfxVolume,
    playSound,
  } = useMcUi();

  const [presetId, setPresetId] = useState("abyss");
  const [accent, setAccent] = useState(TOKEN_PRESETS[0].accent);
  const [plaqueTop, setPlaqueTop] = useState(TOKEN_PRESETS[0].plaqueTop);
  const [plaqueMid, setPlaqueMid] = useState(TOKEN_PRESETS[0].plaqueMid);
  const [plaqueBot, setPlaqueBot] = useState(TOKEN_PRESETS[0].plaqueBot);
  const [gold, setGold] = useState(TOKEN_PRESETS[0].gold);

  const customTokens = useMemo<CustomTokenOverrides>(
    () => ({
      "--mc-accent": accent,
      "--mc-accent-glow": `${accent}66`,
      "--mc-plaque-top": plaqueTop,
      "--mc-plaque-mid": plaqueMid,
      "--mc-plaque-bot": plaqueBot,
      "--mc-gold": gold,
    }),
    [accent, plaqueTop, plaqueMid, plaqueBot, gold]
  );

  const activePresetLabel =
    TOKEN_PRESETS.find((p) => p.id === presetId)?.label ?? "自定义锻造";

  const applyPreset = (p: TokenPreset) => {
    setPresetId(p.id);
    setAccent(p.accent);
    setPlaqueTop(p.plaqueTop);
    setPlaqueMid(p.plaqueMid);
    setPlaqueBot(p.plaqueBot);
    setGold(p.gold);
    playSound("quest_pop");
  };

  const generatedTokenJsx = `<McUiProvider
  syncDocumentRoot={false}
  customTokens={{
    "--mc-accent": "${accent}",
    "--mc-plaque-top": "${plaqueTop}",
    "--mc-plaque-mid": "${plaqueMid}",
    "--mc-plaque-bot": "${plaqueBot}",
    "--mc-gold": "${gold}",
  }}
>
  <GameHud />
</McUiProvider>`;

  return (
    <div className="wb-stack" style={{ gap: 24 }}>
      <SectionHeader
        icon="anvil"
        eyebrow="09 · SECONDARY DEV & SDK HUB"
        title="二次开发与 SDK 接入中心"
        description="面向游戏与工具作者的工程化扩展演示：运行时隔离 customTokens 主题锻造器（验证 Modal/Toast Portal 继承）、customIcons 自定义像素精灵图注册、UI / SFX 双通道独立音频混音台，以及 dist-lib NPM 接入与 4 大无头 gameHooks 代码模板。"
        badgeText="SDK v2.0 · EXTENSIBLE"
      />

      {/* =================================================================
          A. 运行时 customTokens 主题锻造器
         ================================================================= */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 900, fontSize: 13.5 }}>
              A. 运行时 customTokens 主题锻造器（隔离嵌套 Provider）
            </span>
            <div className="wb-row" style={{ gap: 6 }}>
              {TOKEN_PRESETS.map((p) => (
                <McStoneButton
                  key={p.id}
                  size="sm"
                  variant={presetId === p.id ? "gold" : "stone"}
                  label={p.label}
                  onClick={() => applyPreset(p)}
                />
              ))}
            </div>
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 16 }}>
          {/* Color Pickers */}
          <div className="wb-grid-4" style={{ gap: 10 }}>
            {[
              { label: "强调色 --mc-accent", value: accent, set: setAccent },
              { label: "牌匾顶部 --mc-plaque-top", value: plaqueTop, set: setPlaqueTop },
              { label: "牌匾中部 --mc-plaque-mid", value: plaqueMid, set: setPlaqueMid },
              { label: "鎏金高光 --mc-gold", value: gold, set: setGold },
            ].map((field) => (
              <label
                key={field.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  padding: "8px 10px",
                  background: "rgba(10,16,18,0.82)",
                  border: "2px solid #0c100d",
                  cursor: "pointer",
                }}
              >
                <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                  <span style={{ fontSize: 11, color: "var(--mc-text-muted)" }}>
                    {field.label}
                  </span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 11.5,
                      fontWeight: 800,
                      color: "#F4F9F7",
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 10,
                        height: 10,
                        background: field.value,
                        border: "1px solid rgba(255,255,255,0.45)",
                        flexShrink: 0,
                      }}
                    />
                    {field.value.toUpperCase()}
                  </span>
                </span>
                <input
                  type="color"
                  value={field.value}
                  onChange={(e) => {
                    setPresetId("custom");
                    field.set(e.target.value);
                  }}
                  style={{
                    width: 30,
                    height: 30,
                    border: "2px solid #0c100d",
                    background: "transparent",
                    padding: 0,
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                />
              </label>
            ))}
          </div>

          {/* Isolated Nested McUiProvider */}
          <McUiProvider syncDocumentRoot={false} customTokens={customTokens}>
            <PixelToastProvider position="bottom-right" maxVisible={2}>
              <ForgedThemePreviewInner presetName={activePresetLabel} />
            </PixelToastProvider>
          </McUiProvider>

          <CodeSnippetBox title="实时生成的 JSX 主题配置" language="TSX" code={generatedTokenJsx} />
        </div>
      </PixelCardFrame>

      {/* =================================================================
          B. 自定义精灵图注册演示 (customIcons & assetBaseUrl)
         ================================================================= */}
      <PixelCardFrame
        mode="gilded"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 900, fontSize: 13.5 }}>
              B. 自定义精灵图注册演示（customIcons & assetBaseUrl）
            </span>
            <PixelBadge variant="legendary" size="sm" marquee={false}>
              3 枚 inline SVG DataURI
            </PixelBadge>
          </div>
        }
      >
        <McUiProvider
          syncDocumentRoot={false}
          customIcons={CUSTOM_SPRITE_URIS}
          assetBaseUrl="https://cdn.example.com/voxel-mc-ui"
        >
          <div className="wb-grid-3" style={{ gap: 14 }}>
            {CUSTOM_ICON_DEFS.map((def) => (
              <div
                key={def.key}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  padding: 14,
                  background: "rgba(12, 18, 20, 0.88)",
                  border: "2px solid #0c100d",
                  boxShadow: "inset 1px 1px 0 rgba(154, 181, 179, 0.18)",
                }}
              >
                <div className="wb-row" style={{ justifyContent: "space-between" }}>
                  <div className="wb-row" style={{ gap: 10 }}>
                    <PixelIcon name={def.key} size={34} />
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 13.5 }}>{def.label}</div>
                      <div
                        style={{
                          fontFamily: "var(--mc-font-mono)",
                          fontSize: 10.5,
                          color: "var(--mc-accent)",
                        }}
                      >
                        name="{def.key}"
                      </div>
                    </div>
                  </div>
                  <ItemSlot
                    size={50}
                    item={{
                      id: def.key,
                      name: def.label,
                      icon: def.key,
                      rarity: def.rarity,
                      category: "自定义精灵",
                      description: def.desc,
                      quantity: 1,
                    }}
                    showTooltipOnHover
                  />
                </div>
                <McStoneButton
                  size="sm"
                  fullWidth
                  variant={def.key === "ember_blade" ? "redstone" : def.key === "frost_rune" ? "plaque" : "emerald"}
                  leftIcon={def.key}
                  label={`在按钮中使用 ${def.label}`}
                  onClick={() => playSound("click", "ui")}
                />
              </div>
            ))}
          </div>
        </McUiProvider>
      </PixelCardFrame>

      {/* =================================================================
          C. 双通道音频混音台 (UI vs SFX)
         ================================================================= */}
      <PixelCardFrame
        mode="hidden"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 900, fontSize: 13.5 }}>
              C. 双通道音频混音台（UI 界面音量 vs 战斗/游戏 SFX 音量）
            </span>
            <McStoneButton
              size="sm"
              variant={soundEnabled ? "emerald" : "redstone"}
              leftIcon={soundEnabled ? "volume-on" : "volume-off"}
              label={soundEnabled ? "全局声音：开" : "全局声音：静音"}
              onClick={() => setSoundEnabled(!soundEnabled)}
            />
          </div>
        }
      >
        <div className="wb-grid-2" style={{ gap: 20 }}>
          <div className="wb-stack" style={{ gap: 12 }}>
            <PixelSlider
              label="UI 界面通道音量 (soundVolume)"
              min={0}
              max={100}
              step={5}
              value={Math.round(soundVolume * 100)}
              onChange={(v) => setSoundVolume(v / 100)}
              unit="%"
              accent="cyan"
            />
            <div className="wb-row" style={{ gap: 8 }}>
              <McStoneButton
                size="sm"
                variant="plaque"
                label="试听：click"
                onClick={() => playSound("click", "ui")}
              />
              <McStoneButton
                size="sm"
                variant="plaque"
                label="试听：toggle_on"
                onClick={() => playSound("toggle_on", "ui")}
              />
              <McStoneButton
                size="sm"
                variant="plaque"
                label="试听：quest_pop"
                onClick={() => playSound("quest_pop", "ui")}
              />
            </div>
          </div>

          <div className="wb-stack" style={{ gap: 12 }}>
            <PixelSlider
              label="战斗/游戏 SFX 通道音量 (sfxVolume)"
              min={0}
              max={100}
              step={5}
              value={Math.round(sfxVolume * 100)}
              onChange={(v) => setSfxVolume(v / 100)}
              unit="%"
              accent="gold"
            />
            <div className="wb-row" style={{ gap: 8 }}>
              <McStoneButton
                size="sm"
                variant="redstone"
                label="试听：hit_impact"
                onClick={() => playSound("hit_impact", "sfx")}
              />
              <McStoneButton
                size="sm"
                variant="gold"
                label="试听：crit_slash"
                onClick={() => playSound("crit_slash", "sfx")}
              />
              <McStoneButton
                size="sm"
                variant="emerald"
                label="试听：craft_anvil"
                onClick={() => playSound("craft_anvil", "sfx")}
              />
              <McStoneButton
                size="sm"
                variant="amethyst"
                label="试听：coin_buy"
                onClick={() => playSound("coin_buy", "sfx")}
              />
            </div>
          </div>
        </div>
      </PixelCardFrame>

      {/* =================================================================
          D. dist-lib 标准 NPM 接入与 4 大无头 gameHooks 代码模板
         ================================================================= */}
      <div className="wb-stack" style={{ gap: 14 }}>
        <div className="wb-row" style={{ gap: 8 }}>
          <PixelIcon name="copy" size={18} color="#6BFFEC" />
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
            D. dist-lib NPM 接入规范与 4 大无头 gameHooks 模板
          </h2>
        </div>

        <div className="wb-grid-2">
          <CodeSnippetBox title="package.json 导出与样式引入" language="TS" code={NPM_EXPORTS_SNIPPET} />
          <CodeSnippetBox title="McUiProvider 全功能 SDK 配置" language="TSX" code={PROVIDER_SDK_SNIPPET} />
        </div>

        <div className="wb-grid-2">
          <CodeSnippetBox title="useHotkeys — 游戏与界面快捷键" language="TSX" code={HOOK_HOTKEYS_SNIPPET} />
          <CodeSnippetBox title="useRovingGridFocus — 网格漫游焦点" language="TSX" code={HOOK_ROVING_SNIPPET} />
          <CodeSnippetBox title="useInventoryState — 无头背包状态机" language="TSX" code={HOOK_INVENTORY_SNIPPET} />
          <CodeSnippetBox title="useTypewriter — 富文本打字机揭示" language="TSX" code={HOOK_TYPEWRITER_SNIPPET} />
        </div>
      </div>

      {/* =================================================================
          E. 全栈 Web 框架接入模板 (Next.js / Astro / Tailwind)
         ================================================================= */}
      <div className="wb-stack" style={{ gap: 14 }}>
        <div className="wb-row" style={{ gap: 8 }}>
          <PixelIcon name="map_scroll" size={18} color="var(--mc-accent)" />
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
            E. 全栈 Web 框架接入模板（Next.js MDX / Astro 零 JS / Tailwind 共存）
          </h2>
        </div>

        <CodeSnippetBox
          title="Next.js 14/15 App Router + @next/mdx"
          language="TSX"
          code={NEXTJS_MDX_SNIPPET}
        />

        <div className="wb-grid-2">
          <CodeSnippetBox
            title="Astro / Hugo / Hexo 零 JS 静态博客"
            language="ASTRO"
            code={ASTRO_STATIC_SNIPPET}
          />
          <CodeSnippetBox
            title="Tailwind CSS v3 / v4 共存配置"
            language="TS"
            code={TAILWIND_PRESET_SNIPPET}
          />
        </div>
      </div>
    </div>
  );
};
