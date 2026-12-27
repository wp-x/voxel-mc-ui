# 03｜组件库全量 API 与接入指南

本文档完整列出 **VoxelMC UI v3.5**（`src/lib/` / `voxel-mc-ui@3.5.0`）全部 **11 个模块、90 个公开导出 `.tsx` 模块**（89 个 React 组件 + 1 个 MDX 映射工厂 `createMcMdxComponents`）的真实 Props 签名、默认值、键盘无障碍快捷键、双模时间轴契约以及可复制的 React JSX 接入示例。

> **统一导入入口**：
> - 全量 SDK：`import { ... } from "voxel-mc-ui"; import "voxel-mc-ui/styles.css";`
> - 博客/官网轻量入口：`import { ... } from "voxel-mc-ui/web"; import "voxel-mc-ui/styles.css"; import "voxel-mc-ui/prose.css";`
> - Tailwind 预设：`import { voxelMcTailwindPreset, TAILWIND_V4_THEME_CSS } from "voxel-mc-ui/tailwind-preset";`
> - 源码直连：`import { ... } from "./lib"; import "./lib/core/tokens.css"; import "./lib/core/prose.css";`

---

## 一、通用契约与 Core 核心层（`src/lib/core`，3 组件）

### 公共基础类型

| 类型 | 定义 | 说明 |
| :--- | :--- | :--- |
| `BiomeThemeId` | `"dawn" \| "spring" \| "summer" \| "autumn" \| "hidden" \| "parchment" \| "sandstone"` | 7 大主题（5 暗色群系 + 2 日间亮色） |
| `RarityTier` | `"common" \| "uncommon" \| "rare" \| "epic" \| "legendary" \| "hidden"` | 6 级稀有度 |
| `HighlightColor` | `"gold" \| "cyan" \| "green" \| "pink" \| "purple"` | 5 色语义高亮 |
| `TextSegment` | `{ text: string; highlight?: boolean; color?: HighlightColor }` | 高亮富文本片段 |
| `ControlSize` | `"sm" \| "md" \| "lg" \| "xl"` | 控件尺寸阶梯 |
| `SoundChannel` | `"ui" \| "sfx"` | 双声道混音频道 |
| `SoundOverride` | `string \| ((volume: number) => void)` | 自定义音频 URL 或引擎回调 |
| `CustomTokenOverrides` | `Record<string, string \| undefined>` | 运行时 CSS 自定义属性覆写表 |
| `BuiltInPngIconName` | 16 UI + 12 Scene + 12×9 主题图标联合类型 | 136 枚内置 `128×128` 位图图标名 |
| `BuiltInSvgIconName` | 16 基础 + 16 游戏 + 16 Web/开发 SVG 联合类型 | 48 枚内置矢量像素字形名 |
| `BuiltInIconName` | `BuiltInPngIconName \| BuiltInSvgIconName` | 184 枚内置图标总集 |
| `BuiltInSpriteAtlasId` | `"rpg" \| "craft" \| "alchemy" \| "blocks" \| "food" \| "world" \| "badges" \| "web" \| "dev" \| "site" \| "avatars" \| "social"` | 12 套 `384×384` `3×3` 透明精灵图集 |
| `BuiltInIllustrationName` | `"hero_voxel_workshop" \| "banner_scholar_library" \| "banner_digital_garden" \| "banner_boss_sanctum" \| "emblem_guild_crest" \| "scene_empty_garden" \| "scene_404_lost_map" \| "scene_crafting_forge"` | 8 套高清像素插画 / 徽章 / 空状态场景 |
| `IconCategoryId` | 15 大图标分类 ID | 配合 `MC_ICON_CATEGORIES` / `MC_ICON_META` 实现检索与筛选 |
| `CustomIconName` | `BuiltInIconName \| (string & {})` | 兼容内置自动补全 + 自定义键名 / URL |
| `SurfaceMode` | `"standard" \| "hidden" \| "gilded" \| "emerald" \| "redstone"` | 面板材质模式 |
| `SeasonalFrameTheme` | `"spring" \| "summer" \| "autumn" \| "winter" \| "vector"` | 四季石框主题 |
| `MotionTimelineProps` | `{ frame?: number; fps?: number; staticMode?: boolean }` | 双模时间轴契约：省略 `frame` 实时 60fps；传入 `frame` 逐帧确定性渲染；`staticMode: true` 冻结终态 |
| `McBaseProps` | `{ className?: string; style?: CSSProperties }` | 标准样式透传属性 |
| `SpringConfig` | `{ damping?: number; stiffness?: number; mass?: number }` | 解析阻尼弹簧参数 |

### 1.1 `McUiProvider`、`useMcUi()` & `useMcPortalHost()`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `preset` | `"game" \| "web" \| "blog"` | — | v3.0 场景预设：`blog` 默认 `parchment` + 静音（`soundVolume: 0.25` / `sfxVolume: 0.35`）；`web` 默认 `sandstone` + 开启轻音（`0.3` / `0.45`）；`game` 默认 `dawn` + 开启音效（`0.55` / `0.72`） |
| `persistThemeKey` | `string` | — | v3.0 SSR 安全主题持久化 `localStorage` 键名：在客户端 Hydration 完成后异步恢复并自动校验 7 大合法主题 ID，避免 Hydration Mismatch |
| `theme` / `onThemeChange` | `BiomeThemeId` / `(theme: BiomeThemeId) => void` | — | 受控主题与变更回调 |
| `defaultTheme` | `BiomeThemeId` | 由 `preset` 决定（默认 `"dawn"`） | 非受控初始主题（显式传入时优先级高于 `preset`） |
| `defaultSoundEnabled` | `boolean` | 由 `preset` 决定（默认 `true`） | 是否启用 Web Audio RPG 音效（`preset="blog"` 默认 `false`） |
| `defaultSoundVolume` | `number` | 由 `preset` 决定（默认 `0.55`） | `ui` 频道默认音量（`0..1`） |
| `sfxVolume` / `defaultSfxVolume` | `number` | — / 由 `preset` 决定（默认 `0.72`） | `sfx` 战斗/锻造/掉落频道受控与默认音量（`0..1`） |
| `defaultPixelCursor` | `boolean` | `false` | 是否启用像素指针模式（隐藏原生光标） |
| `defaultReducedMotion` | `boolean` | `false` | 强制减弱动效（否则自动跟随系统 `prefers-reduced-motion`） |
| `assetBaseUrl` | `string` | `""` | 相对 `/assets/...` 路径的统一前缀（适配子路径/CDN/Electron/Tauri） |
| `customIcons` | `Record<string, string \| React.ReactNode>` | `{}` | 注册自定义图标 URL 或 React 节点供 `PixelIcon` 使用 |
| `customTokens` | `CustomTokenOverrides` | `{}` | 运行时覆写任意 `--mc-*` 变量（同步穿透至 `.mc-portal-host`） |
| `soundOverrides` | `Partial<Record<SoundEffectId, SoundOverride>>` | — | 逐键替换为外部音频 URL 或自定义回调函数 |
| `syncDocumentRoot` | `boolean` | `true` | 设为 `false` 时不写入 `document.documentElement`，支持局部多主题隔离嵌入 |
| `portalContainer` | `HTMLElement \| null` | 自动创建 `.mc-portal-host` | 指定弹窗/抽屉/Toast/右键菜单/Tooltip 的 Portal 挂载节点 |
| `className` / `style` / `children` | — | — | 根节点透传样式与内容 |

- `useMcUi()` 返回：`{ theme, setTheme, soundEnabled, setSoundEnabled, soundVolume, setSoundVolume, sfxVolume, setSfxVolume, pixelCursorEnabled, setPixelCursorEnabled, reducedMotion, setReducedMotion, playSound, assetBaseUrl, resolveAsset, customIcons, customTokens, portalHost }`。
- `useMcPortalHost()` 返回与主题、动效偏好、`customTokens` 同步的 `.mc-portal-host` 节点（脱离 Provider 时回退 `document.body`）。

### 1.2 `PixelIcon`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `name` | `CustomIconName` | — | 60 枚内置图标名、已注册自定义键名或类 URL 字符串 |
| `src` | `string` | — | 直接图片 URL（优先级高于 `name`，经 `resolveAsset` 解析） |
| `render` | `React.ReactNode` | — | 直接 React 节点覆写（最高优先级） |
| `size` | `number` | `24` | 像素尺寸（宽高相等） |
| `color` | `string` | `"currentColor"` | 仅对 32 枚 SVG 矢量字形生效 |
| `alt` | `string` | `""` | 图片替代文本 |
| `className` / `style` | — | — | 样式透传 |

### 1.3 `HighlightText`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `segments` | `TextSegment[]` | 必填 | 分段渲染普通文字与 5 色发光高亮关键词 |

### 1.4 动效、音效与 4 个无头 `gameHooks` 导出

- **插值/缓动**：`clampInterpolate(value, [inMin, inMax], [outMin, outMax])`、`easeOutCubic(t)`、`easeOutQuad(t)`、`easeInOutQuad(t)`
- **阻尼弹簧与物理曲线**：`evaluateSpring({ frame, fps, damping, stiffness, mass })`、`computeLootDropPhysics(localFrame)`、`computeShoulderBumpPhysics(localFrameAfterUnlock, fps)`
- **双模时钟**：`useMcClock({ frame, fps, staticMode, active, speedScale, maxFrames, resetKey, settledFrame })`、`useSpringValue(target, config)`
- **双声道音效**：`soundEngine.play(id, volume, override?)`、`MC_SOUND_CATALOG`（18 项）、`MC_SOUND_CHANNEL_MAP`
- **4 个无头游戏交互 Hooks**（详见 [04\_游戏全链路实战与二次开发指南.md](./04_游戏全链路实战与二次开发指南.md)）：
  - `useHotkeys(bindings, { enabled?, allowInInputs?, preventDefault? })`
  - `useRovingGridFocus({ count, columns?, loop?, initialIndex?, onSelect? })`
  - `useInventoryState(initialSlots, { defaultMaxStack? })`
  - `useTypewriter(segments, { speedCharsPerSec?, autoPlay?, reducedMotion?, replayKey?, onChar?, onComplete? })`

---

## 二、Surfaces 材质容器层（`src/lib/surfaces`，6 组件）

### 2.1 `PixelPlaque`（青岩斜切牌匾）

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `chamfer` | `number` | `7` | 45° 斜角像素尺寸 |
| `interactive` | `boolean` | `Boolean(onClick)` | 启用按钮语义、Hover 提亮、Active 斜角反转与音效 |
| `pressed` / `hovered` | `boolean` | — | 受控按压/悬停覆盖 |
| `flash` | `number` | `0` | 碰撞白色闪光叠层强度（`0..1`） |
| `accentColor` | `string` | — | 内圈发光强调边框色 |
| `padding` / `width` / `height` | — | `"10px 16px"` | 内边距与尺寸 |
| `onClick` / `disabled` / `ariaLabel` / `type` | — | `type="button"` | 标准交互属性 |

### 2.2 `PixelCardFrame`（深橄榄阶梯缺角双线卡）

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `mode` | `SurfaceMode` | `"standard"` | `"hidden"` 自动激活 4fps 紫金跑马灯边框 |
| `header` / `badge` / `footer` | `React.ReactNode` | — | 头部标题、右上徽章与底栏 |
| `interactive` | `boolean` | `Boolean(onClick)` | 启用悬浮抬升、键盘 Enter/Space 触发与音效 |
| `sheen` | `boolean` | `false` | 强制播放对角高光扫光 |
| `padding` | `string \| number` | `"16px 18px"` | 内容区内边距 |

### 2.3 `GildedOctagonPanel`（鎏金八角典藏面板）

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `chamfer` | `number` | `12` | 八角斜切尺寸 |
| `marquee` | `boolean` | `false` | 内鎏金细框切换为动态虚线跑马灯 |
| `crownGems` | `boolean` | `false` | 上下中心渲染王冠菱形宝石 |
| `sheenKey` | `string \| number` | — | 变更键值重播对角金属高光扫光 |
| `staticMode` | `boolean` | `false` | 冻结动画用于静态截图 |
| `accentColor` | `string` | `"#FFD54F"` | 宝石与跑马灯主色 |
| `padding` / `width` / `height` / `aspectRatio` | — | `"22px 24px"` | 尺寸与比例 |

### 2.4 `VoxelViewportFrame`（四季镂空石框视口）

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `theme` | `SeasonalFrameTheme` | 必填 | `"spring" \| "summer" \| "autumn" \| "winter" \| "vector"` |
| `aspectRatio` | `"16/9" \| "4/3" \| "1/1"` | `"16/9"` | 内孔媒体区比例 |
| `showStars` / `showSparkles` | `boolean` | `false` | 外框闪烁像素星与四角菱形星芒 |
| `glow` | `boolean` | `true` | 背部环境径向光晕 |
| `shutterActive` / `transitionKey` / `staticMode` | — | `false` | `12×7` 对角像素快门控制 |
| `caption` / `width` | — | `width="100%"` | 视口下方独立铭牌字幕与整体宽度 |

### 2.5 `PixelAccordion`（青岩折叠手风琴）

- **键盘快捷键**：`ArrowDown`/`ArrowUp`、`Home`/`End`、`Enter`/`Space`。
- **Props**：`items: AccordionItem[]`（`{ id, title, subtitle?, icon?, badge?, content, disabled?, accentColor? }`）、`allowMultiple=false`、`defaultOpenIds`/`openIds`、`onOpenChange`、`gap=8`。

### 2.6 `PixelDivider`

- **Props**：`orientation="horizontal" \| "vertical"`、`label?`、`accentColor="#9AB5B3"`、`rivets=true`、`spacing?`。

---

## 三、Controls 交互控件层（`src/lib/controls`，14 组件）

### 3.1 `McStoneButton`（经典浮雕石材按钮）

继承原生 `button` 属性（不含 `color`）。

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `label` / `children` | `React.ReactNode` | — | 按钮内容 |
| `variant` | `"stone" \| "emerald" \| "gold" \| "redstone" \| "amethyst" \| "plaque" \| "ghost"` | `"stone"` | 7 种材质变体 |
| `size` | `ControlSize` | `"md"` | 高度 `32 / 40 / 48 / 58px` |
| `leftIcon` / `rightIcon` | `CustomIconName` | — | 前/后置像素图标 |
| `hotkey` | `string` | — | 快捷键角标（`--mc-font-mono`） |
| `loading` / `error` / `fullWidth` / `sparkleOnClick` | `boolean` | `false` | 加载态、红石抖动、铺满、6 粒星芒 |
| `pressed` / `hovered` / `focused` | `boolean` | — | 受控态覆写 |

### 3.2 `PixelIconButton` & `QuickActionDock`

- **`PixelIconButton`**：`icon`、`ariaLabel`（必填）、`label?`、`badge?: number | string`、`active=false`、`size="md"`、`variant="plaque" | "stone" | "gold" | "hidden"`。
- **`QuickActionDock`**：`items: QuickActionDockItem[]`、`orientation="horizontal" | "vertical"`、`size="md"`、`variant="plaque"`、`ariaLabel="快捷操作栏"`。

### 3.3 `SegmentedControl`

- **键盘快捷键**：`ArrowLeft`/`ArrowRight`、`Home`/`End`。
- **Props**：`options: SegmentedOption<T>[]`、`value`、`onChange`、`size="md"`、`accent="plaque" | "gold" | "emerald" | "amethyst"`、`fullWidth`、`disabled`。

### 3.4 `PixelInput` / `PixelTextarea` / `PixelSearchBox` / `PixelSelect`

- **`PixelInput`**：`label`、`hint`、`error?: string | boolean`、`success?: string | boolean`、`leftIcon`、`rightSlot`、`clearable`、`onClear`、`showCount`、`maxLength`、`size="md"`、`hotkeyHint`、`containerStyle`。
- **`PixelTextarea`**：`label`、`hint`、`error`、`success`、`showCount=true`、`maxLength`、`rows=4`、`containerStyle`。
- **`PixelSearchBox`**：预置搜索图标、`clearable`、`hotkeyHint="⌘K"`，新增 `onSearch?: (value: string) => void`（`Enter` 触发）。
- **`PixelSelect`**：`options: { value, label, description?, icon?, rarity?, disabled? }[]`、`value`、`defaultValue`、`onChange`、`label`、`hint`、`error`、`placeholder="请选择..."`、`size="md"`、`disabled`。支持 `ArrowUp/Down`、`Home/End`、`Enter/Space`、`Escape`。

### 3.5 `PixelCheckbox` / `PixelRadioGroup` / `PixelSwitch` / `PixelSlider`

| 组件 | 核心 Props 与默认值 | 键盘 / 音效特性 |
| :--- | :--- | :--- |
| **`PixelCheckbox`** | `checked`、`defaultChecked=false`、`indeterminate=false`、`onChange`、`label`、`description`、`disabled`、`error` | `Space` 切换；`toggle_on` / `toggle_off` |
| **`PixelRadioGroup`** | `options`、`value`、`onChange`、`orientation="vertical"`、`label`、`disabled`、`name` | 方向键 + `Home`/`End`；`tick` |
| **`PixelSwitch`** | `checked`、`defaultChecked=false`、`onChange`、`label`、`description`、`accent="redstone"`（`emerald`/`gold`/`amethyst`）、`disabled` | 开启 4 粒火花；`toggle_on` / `toggle_off` |
| **`PixelSlider`** | `min=0`、`max=100`、`step=1`、`value`、`defaultValue=min`、`onChange`、`label`、`unit=""`、`showTicks=true`、`showValue=true`、`accent="gold"`、`formatValue` | 方向键微调，`Shift + 方向键` 10 倍步进；`tick` |

### 3.6 `PixelNumberStepper`（v2.0 新增 · 长按加速数字步进器）

- **键盘快捷键**：`ArrowUp` 加、`ArrowDown` 减、`Home` 设为 `min`、`End` 设为 `max`（`role="spinbutton"`）。
- **触感特性**：按住 `−`/`+` 按钮 `320ms` 后自动连发，间隔从 `130ms` 平滑加速至 `55ms`。

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `value` / `defaultValue` / `onChange` | `number` / `(value: number) => void` | `min` | 受控/非受控数值与变更回调 |
| `min` / `max` / `step` | `number` | `0` / `100` / `1` | 边界与步进（自动精度取整） |
| `unit` / `label` | `string` / `React.ReactNode` | — | 单位后缀与标题标签 |
| `size` | `ControlSize` | `"md"` | 高度 `32 / 40 / 48 / 56px` |
| `showMinMax` | `boolean` | `false` | 额外显示两端 `MIN` / `MAX` 快捷石钮 |
| `disabled` / `id` / `ariaLabel` | — | `false` | 禁用与无障碍标签 |

### 3.7 `KeybindRecorder`（v2.0 新增 · 快捷键录制器）

- **交互**：点击进入金色脉冲录制态；组合键自动归一化为 `Ctrl + Shift + E` 等格式；按 `Escape` 取消录制；启用 `allowUnbind` 时按 `Backspace`/`Delete` 解绑；检测到 `conflictLabel` 变化时自动播放 `error_buzz` 并触发红石抖动。

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `value` / `defaultValue` / `onChange` | `string` / `(keybind: string) => void` | `""` | 受控/非受控键位文本；传入 `defaultValue` 且变更后自动显示恢复默认按钮 |
| `label` / `description` | `React.ReactNode` | — | 左侧操作名称与说明 |
| `conflictLabel` | `string` | — | 键位冲突提示文案（非空触发红石警报态） |
| `allowUnbind` | `boolean` | `false` | 允许单按 `Backspace`/`Delete` 清空绑定 |
| `placeholder` | `string` | `"未绑定"` | 空绑定占位文字 |
| `size` / `disabled` | `ControlSize` / `boolean` | `"md"` / `false` | 尺寸与禁用 |
| `onRecordingChange` | `(recording: boolean) => void` | — | 录制状态切换回调（可用于暂停游戏内 `useHotkeys`） |

---

## 四、Navigation 导航与流程层（`src/lib/navigation`，5 组件）

| 组件 | 关键 Props 与默认值 | 键盘 / 特性 |
| :--- | :--- | :--- |
| **`PixelTabs`** | `items: PixelTabItem[]`、`value`/`defaultValue`/`onChange`、`variant="plaque" \| "notched"`、`size="md"`、`fullWidth=false` | `ArrowLeft`/`ArrowRight`、`Home`/`End` |
| **`ConstellationTimeline`** | `nodes: ConstellationNode[]`、`activeIndex`、`onSelect`、`orientation="horizontal" \| "vertical"`、`compact=false`、`showProgressBar=false`、`MotionTimelineProps` | 方向键跳选已解锁节点；双模确定性动画 |
| **`PixelBreadcrumbs`** | `items: PixelBreadcrumbItem[]`、`separatorIcon="chevron-right"`、`maxItems?` | `>=3` 溢出自动折叠为 `•••` |
| **`PixelPagination`** | `page`、`totalPages`、`onPageChange`、`siblingCount=1`、`showFirstLast=false`、`size="md"`、`disabled=false` | 无斜杠零页码方砖 |
| **`PixelCommandPalette`** | `open`、`onClose`、`commands: CommandPaletteItem[]`、`placeholder`、`emptyText`、`title="指令面板"`、`enableGlobalHotkey=true`、`onRequestOpen` | 全局 `⌘K`/`Ctrl+K`、模糊匹配、`ArrowUp/Down`、`Enter`、`Escape`；挂载至 `.mc-portal-host` |

---

## 五、HUD 界面与数据层（`src/lib/hud`，11 组件）

### 5.1 `RpgTopHud`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `level` / `xpProgress` / `xpLabel` / `title` | — | `1` / `0` / 百分比 / `"EXP"` | 升级自动播放 `unlock_chord` 与白闪 |
| `levelUpFlash` | `boolean` | `false` | 手动触发升级闪光 |
| `coins` / `diamonds` / `stars` / `resources` / `stats` | — | — | 快捷内置资源槽、自定义资源槽与属性牌匾 |
| `onHomeClick` / `homeLabel` / `homeIcon` / `compact` / `formatNumber` | — | `"主界面"` / `"hud_home"` / `false` | 右侧返回按钮、紧凑模式与数字格式化 |

### 5.2 `MinecraftItemTooltip` & `InventoryItem`

- `InventoryItem`：`{ id, name, icon?, src?, rarity?, category?, description?, lore?, stats?: { label, value, color? }[], quantity?, maxStack?, durability?: 0..1, cooldown?: 0..1, enchanted? }`
- `MinecraftItemTooltip`：`item`、`visible=true`、`x`/`y`、`anchorRect`、`offsetX=16`、`offsetY=16`、`inline=false`（Portal 挂载至 `.mc-portal-host`，自动防溢出视口）。

### 5.3 `ItemSlot`（v2.0 增强拖拽、空槽提示与右键事件）

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `item` / `size` | `InventoryItem \| null` / `number` | — / `64` | 槽位道具与方形尺寸 |
| `selected` / `swapSource` / `dropActive` | `boolean` | `false` | 金白选中 / 青色待交换 / 拖拽悬停放置高亮 |
| `hotkey` / `disabled` / `showTooltipOnHover` | — | `false` | 键位角标、禁用与悬停 Tooltip |
| `emptyIcon` / `emptyLabel` | `CustomIconName` / `string` | — | 空槽占位图标与微字（如“主手”“成品”） |
| `draggable` | `boolean` | `false` | 启用 HTML5 原生拖拽 |
| `onDragStart` / `onDragOver` / `onDragLeave` / `onDrop` / `onDragEnd` | React DragEvent | — | 完整拖拽生命周期事件 |
| `onContextMenu` / `onClick` / `onHoverChange` / `onMouseMove` | React MouseEvent | — | 右键菜单、点击与悬停定位 |

### 5.4 `InventoryGrid`（v2.0 增强拖拽、堆叠合并与右键拆分）

- **键盘快捷键**：快捷栏模式（或 `enableNumberHotkeys={true}`）支持数字键 `1`–`9` 选槽；交换模式下按 `Escape` 取消。

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `items` | `Array<InventoryItem \| null>` | 必填 | 物品槽数据数组 |
| `mode` / `columns` / `rows` / `slotSize` / `gap` | — | `"grid"` / `5` 或 `9` / 自适应 / `60` / `6` | 快捷栏或背包网格布局 |
| `selectedIndex` / `defaultSelectedIndex` / `onSelect` | — | — | 受控/非受控选中槽位 |
| `allowSwap` | `boolean` | `false` | 点击两格交换/合并 |
| `allowDragDrop` | `boolean` | `allowSwap` | 启用拖拽跨格交换/合并 |
| `allowStackMerge` | `boolean` | `true` | 同 `id` 道具自动堆叠合并至 `maxStack`（默认 `64`）并保留余数 |
| `allowRightClickSplit` | `boolean` | `false` | 右键自动对半拆堆至首个空槽（若 `onSlotContextMenu` 调用 `e.preventDefault()` 则优先让位于自定义右键菜单） |
| `onSlotContextMenu` | `(index, item, e) => void` | — | 对接 `PixelContextMenu` 的右键钩子 |
| `onSwap` / `onItemsChange` | — | — | 槽位变化回调 |
| `enableNumberHotkeys` / `showHotkeys` / `showTooltip` / `title` | — | — | 快捷键、浮窗与容器标题 |

### 5.5 `HeroCrestMedallion` & `CollisionTitleBar`

- **`HeroCrestMedallion`**：`badgeValue`（必填）、`badgeUnit?`、`accent?`、`accentSecondary?`、`isFinale=false`、`size=104`、`bumpFlash=0`、`sheenProgress?`、`scaleX=1`、`scaleY=1`、`rotateDeg=0`。
- **`CollisionTitleBar`**（实现 `MotionTimelineProps`）：`badgeValue`、`title`、`subtitle`（必填）、`badgeUnit?`、`prefixLabel?`、`accent?`、`accentSecondary?`、`isFinale=false`、`unlocked=true`、`unlockFrame=28`、`replayKey=0`、`speedScale=1`、`crestSize=98`、`compact=false`、`soundOnUnlock=true`、`onUnlockComplete?`、`frame`/`fps`/`staticMode`。

### 5.6 `DialogueBalloon`（v2.0 增强分支对话选项）

- **键盘快捷键**：聚焦后按 `Enter`/`Space` 跳过打字或推进下一句；分支选项展开后支持 `ArrowUp`/`ArrowDown`、`Enter` 与数字键 `1`–`9` 直选。
- **`DialogueChoice`**：`{ id, label, hotkey?, badge?, requirement?, locked?, icon?, onSelect? }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `speaker` / `speakerColor` | `string` | — / `"var(--mc-gold)"` | 左上悬浮铭牌 |
| `portraitIcon` / `portraitSrc` / `portraitAlt` / `portraitRarity` | — | — / `"common"` | 斜角立绘槽（支持稀有度边框） |
| `segments` / `text` | `TextSegment[]` / `string` | — | 富文本高亮或纯文本 |
| `speedCharsPerSec` / `autoPlay` / `muted` / `replayKey` | — | `28` / `true` / `false` / `0` | 打字速度（标点自动停顿）、自动播放与重播键 |
| `showAdvanceArrow` / `advanceLabel` / `onAdvance` / `onComplete` | — | `true` | 右下闪烁推进箭头与回调 |
| `choices` / `onChoiceSelect` | `DialogueChoice[]` / `(choice, index) => void` | — | 打字完成后平滑展开分支选项；`locked` 项点击播放 `error_buzz` 并红石抖动 |

### 5.7 `PixelBadge` / `PixelAvatar` / `PixelStatCard` / `PixelTable`

| 组件 | 核心 Props 与默认值 | 特性 |
| :--- | :--- | :--- |
| **`PixelBadge`** | `variant="neutral"`、`size="md"`、`dot`、`icon`、`pulse`、`marquee` | 支持 6 稀有度 + 语义色；传说/隐藏默认跑马灯 |
| **`PixelAvatar`** | `icon`/`src`/`initials`、`size=56`、`level`、`status?: "online" \| "busy" \| "offline"`、`rarity="common"`、`bgColor` | 菱形状态宝石、等级角标 |
| **`PixelStatCard`** | `label`、`value`、`prefix`、`suffix`、`decimals=0`、`formatValue`、`icon`、`accent`、`delta`、`deltaLabel`、`deltaDirection`、`sparkline`、`rarity`、`subtitle`、`onClick` | 弹簧滚动数值 + 迷你像素柱状趋势图 |
| **`PixelTable<T>`** | `columns`、`data`、`rowKey`、`defaultSortKey`、`defaultSortDirection="asc"`、`onSortChange`、`onRowClick`、`emptyText="暂无数据"`、`emptyIcon="map_scroll"`、`striped=true`、`compact=false`、`maxHeight`、`caption` | 青岩斜角表头 + 像素三角排序箭头 |

---

## 六、Feedback 物理动效与反馈层（`src/lib/feedback`，17 组件）

| 组件 | 关键 Props 与默认值 | 说明 |
| :--- | :--- | :--- |
| **`PixelSparkles`** | `color="gold"`、`count=5`、`size=12`、`seed`、`MotionTimelineProps` | 绝对定位确定性四角星芒 |
| **`ParticleBurst`** | `triggerKey`、`colorPalette`、`count=18`、`spread=96`、`durationFrames=38`、`gravity=32`、`particleSize=6`、`fireOnMount=false`、`MotionTimelineProps` | 确定性像素火花爆发 |
| **`LootDropCard`** | `icon`、`segments`、`rarity="rare"`、`badge`、`categoryLabel`、`replayKey=0`、`speedScale=1`、`enableAudio=false`、`onPhaseChange`、`showDebugBadge=false`、`maxWidth=460`、`MotionTimelineProps` | 6 阶段抛物线掉落 + 垂直光柱 + 24 粒火花 |
| **`AchievementToast`** | `variant`、`title`、`segments`、`subtitle`、`statLabel`、`statValue`、`rewardDelta`、`icon`、`badgeText`、`dismissible`、`onDismiss`、`paused`、`remainingRatio`、`MotionTimelineProps` | 悬停/聚焦自动暂停倒计时 |
| **`PixelToastProvider`** | `position="top-right" \| "top-center" \| "bottom-right"`、`maxVisible=4`、`defaultDurationMs=4600` | `usePixelToast()` 提供 `{ push, dismiss, clear, toasts }` |
| **`QuestTriggerCard`** | `mode="standard" \| "hidden"`、`label`、`title`、`segments`、`icon`、`progress`、`total=1`、`status`/`defaultStatus="track"`、`onStatusChange`、`actionLabels`、`MotionTimelineProps` | 任务推进卡，含粒子迸发与音效 |
| **`HiddenBranchBanner`** | `stage1*` / `stage2*`、`flipped`/`defaultFlipped`、`onFlipChange`、`onAcceptReward`、`autoFlipDelayMs`、`MotionTimelineProps` | 3D 翻转双面紫金秘境横幅 |
| **`SegmentedLoadingBar`** | `segments=18`、`value=0`、`stepped=true`、`label`、`showPercent=true`、`animated=true`、`size="md"`、`accent`、`enableTickSound=false` | 经典石材凹槽分段加载条 |
| **`PixelModal`** | `open`、`onClose`、`title`、`subtitle`、`icon`、`mode="gilded"`、`size="md"`、`footer`、`closeOnBackdrop=true`、`closeOnEsc=true`、`showCloseButton=true` | Portal 至 `.mc-portal-host`，锁滚动、`Escape` 关闭、恢复焦点 |
| **`PixelDrawer`** | `side="right" \| "left"`、`open`、`onClose`、`title`、`subtitle`、`width=380`、`mode="standard"`、`footer` | Portal 至 `.mc-portal-host`，打开播放 `cloud_whoosh` |
| **`PixelTooltip`** | `content`、`placement="top" \| "bottom" \| "left" \| "right"`、`delayMs=120`、`disabled=false`、`children` | 鼠标悬停与键盘聚焦双触发气泡 |
| **`PixelAlert`** | `variant="info" \| "success" \| "warning" \| "error" \| "hidden"`、`title`、`description`、`dismissible`、`onDismiss`、`action`、`icon` | 无障碍 `role="alert"` / `role="status"` |
| **`PixelSkeleton`** | `variant="rect" \| "text" \| "circle" \| "card"`、`width`、`height`、`lines=3`、`animated=true` | `steps(6, end)` 复古步进微光占位 |
| **`PixelCursorOverlay`** | `enabled?`、`size=28` | 自动屏蔽触屏；点击缩小 + 金色波纹 |
| **`PixelShutterWipe`** | `triggerKey=0`、`variant="standard" \| "hidden"`、`onMidpoint`、`onComplete`、`durationFrames=44`、`fullScreen=false`、`fireOnMount=false`、`MotionTimelineProps` | `12×7` 对角像素快门转场 |
| **`CloudVeilTransition`** | `density?`、`triggerKey=0`、`variant="standard"`、`onMidpoint`、`onComplete`、`durationFrames=64`、`fullScreen=false`、`enableAudio=true`、`fireOnMount=false`、`MotionTimelineProps` | 左右镜像穿云帷幕转场 |

### 6.1 `PixelContextMenu`（v2.0 新增 · 像素右键上下文菜单）

- **键盘快捷键**：`ArrowDown`/`ArrowUp` 循环聚焦（跳过 `divider`/`disabled`）、`Home`/`End`、`Enter`/`Space` 执行、`Escape` 或点击外部关闭；自动检测视口四边并翻转防止溢出。Portal 挂载至 `.mc-portal-host`。
- **`ContextMenuItem`**：`{ id, label, icon?, hotkey?, danger?, disabled?, divider?, onSelect? }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `open` / `onClose` | `boolean` / `() => void` | 必填 | 控制开关 |
| `x` / `y` | `number` | 必填 | 指针触发视口坐标（自动边界翻转） |
| `items` | `ContextMenuItem[]` | 必填 | 菜单项、分隔线与危险操作 |
| `title` / `minWidth` | `React.ReactNode` / `number` | — / `200` | 可选标题与最小宽度 |

---

## 七、Combat 战斗与生存层（`src/lib/combat`，4 组件 · v2.0 新增）

### 7.1 `SurvivalVitalsBar`（玩家生存状态栏）

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `hp` / `maxHp` | `number` | 必填 / `20` | 生命值与上限（`>40` 时 `hearts` 模式自动缩放为 10 颗心） |
| `absorption` | `number` | `0` | 金色吸收护盾值（心形或条形右侧金段叠加） |
| `armor` / `maxArmor` | `number` | — / `20` | 护甲值（可选） |
| `hunger` / `maxHunger` | `number` | — / `20` | 饱食度（可选） |
| `mana` / `maxMana` | `number` | — / `20` | 魔力值（可选） |
| `variant` | `"hearts" \| "bars"` | `"hearts"` | 经典心形离散图标 / 带延迟掉血白尾的现代数值条 |
| `enableAudio` | `boolean` | `true` | 掉血播放 `hit_impact`、回血播放 `heal_chime`（`sfx` 频道） |
| `showNumeric` / `compact` | `boolean` | `true` / `false` | 显示无斜杠零数值 / 紧凑模式 |

### 7.2 `BossHealthBar`（多阶段 Boss 血条）

- **`BossStatusBadge`**：`{ id: string; icon: CustomIconName; label: string; kind?: "buff" | "debuff" }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `name` / `subtitle` / `level` | `string` / `string` / `number` | 必填 / — / — | Boss 名称、副标题与等级徽标 |
| `hp` / `maxHp` | `number` | 必填 | 生命值与上限（`260ms` 延迟金白残影拖尾；`<=0` 展示 `DEFEATED · 已讨伐`） |
| `shield` / `maxShield` | `number` | — | 独立蓝金护盾条 |
| `phases` | `number` | `1` | 多阶段分隔刻度（自动计算 `P1/P3`，跨阶段播放 `crit_slash`） |
| `enraged` | `boolean` | `false` | 狂暴态（4fps 紫金虚线跑马灯边框 + 扫光 + `狂暴` 徽标） |
| `statuses` | `BossStatusBadge[]` | — | 右侧状态角标列表 |
| `enableAudio` | `boolean` | `true` | 重击（`>=5%`）`hit_impact`、跨阶段/击杀 `crit_slash` |

### 7.3 `FloatingCombatText`（双模飘动战斗跳字）

实现 `MotionTimelineProps`。

- **`CombatTextKind`**：`"normal" | "crit" | "heal" | "mana" | "xp" | "block" | "miss"`
- **`CombatTextEvent`**：`{ id: string | number; text: string; kind?: CombatTextKind; xPercent?: number; yPercent?: number; createdAtMs?: number; driftX?: number }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `events` | `CombatTextEvent[]` | 必填 | 当前存活飘字队列（支持包裹 `children` 场景层） |
| `durationMs` | `number` | `1050` | 单条飘字存活毫秒数 |
| `frame` / `fps` / `staticMode` | `MotionTimelineProps` | `fps=60` | 确定性逐帧驱动或静止预览 |

### 7.4 `StatusEffectBar`（Buff / Debuff 冷却扇形状态栏）

- **`StatusEffectItem`**：`{ id, name, icon: CustomIconName, kind: "buff" | "debuff", remainingSec?, durationSec?, stacks?, description? }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `effects` | `StatusEffectItem[]` | 必填 | 增益/减益状态列表（含 SVG 12 点钟顺时针冷却扇形遮罩；`<=5s` 闪烁） |
| `size` | `number` | `44` | 方形槽位尺寸 |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | 排布方向 |
| `onEffectClick` | `(effect: StatusEffectItem) => void` | — | 点击状态槽回调（可实现右键/点击驱散） |

#### Combat 接入示例

```tsx
import { BossHealthBar, FloatingCombatText, StatusEffectBar, SurvivalVitalsBar } from "voxel-mc-ui";

export function CombatHud() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <BossHealthBar name="深渊石像守卫" level={45} hp={6200} maxHp={10000} shield={1200} maxShield={2000} phases={3} enraged />
      <FloatingCombatText events={[{ id: 1, text: "-842!", kind: "crit", xPercent: 52, yPercent: 40 }]}>
        <div style={{ height: 120 }} />
      </FloatingCombatText>
      <SurvivalVitalsBar hp={14} maxHp={20} absorption={4} armor={12} hunger={16} mana={18} maxMana={20} />
      <StatusEffectBar effects={[{ id: "haste", name: "急迫", icon: "hud_miner_pickaxe", kind: "buff", remainingSec: 12, durationSec: 30, stacks: 2 }]} />
    </div>
  );
}
```

---

## 八、Gameplay 核心玩法层（`src/lib/gameplay`，4 组件 · v2.0 新增）

### 8.1 `CraftingWorkbench`（3×3 铁砧合成台）

- **`CraftingRecipe`**：`{ id, name, category?, pattern: Array<string | null>, output: InventoryItem, outputQuantity?, icon?: CustomIconName, allowOffset?: boolean, shapeless?: boolean }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `recipes` | `CraftingRecipe[]` | 必填 | 支持精确匹配、偏移匹配（`allowOffset=true`）与无序配方（`shapeless=true`） |
| `ingredientsPalette` | `InventoryItem[]` | `[]` | 底部材料画笔托盘 |
| `initialGrid` / `grid` / `onGridChange` | `Array<InventoryItem \| null>` | 9 个 `null` | 非受控/受控 3×3 网格（支持拖拽换位、点击落笔、右键清空单格） |
| `onCraft` | `(recipe: CraftingRecipe, outputItem: InventoryItem) => void` | — | 锻造成功回调（自动扣除各槽 1 件并播放 `craft_anvil` + 星火扩散环） |
| `title` / `showRecipeBook` / `slotSize` / `craftLabel` | — | `"铁砧工作台 · 3×3 合成"` / `true` / `58` / `"合成"` | 标题、配方手册、槽位大小与按钮文字 |

### 8.2 `EquipmentPaperdoll`（8 槽角色装备纸娃娃）

- **`EquipmentSlotKey`**：`"head" | "chest" | "legs" | "boots" | "mainHand" | "offHand" | "ring" | "amulet"`
- **`EquipmentMap`**：`Partial<Record<EquipmentSlotKey, InventoryItem | null>>`
- **`EquipmentBaseStats`**：`{ attack?, defense?, hp?, crit?, speed?, mana?, [key: string]: number | undefined }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `equipment` / `defaultEquipment` / `onChange` | `EquipmentMap` | `{}` | 受控/非受控 8 槽装备状态（点击已装备槽卸下） |
| `onEquip` / `onUnequip` / `onSlotSelect` | 回调 | — | 穿戴/卸下/选中钩子 |
| `backpack` / `resolveSlotForItem` | `InventoryItem[]` / 映射函数 | `[]` / 内置关键词推断 | 底部候选背包装备，点击一键穿戴 |
| `baseStats` | `EquipmentBaseStats` | `{}` | 基础属性；实时汇总所有已穿戴装备 `item.stats` 增量 |
| `characterName` / `characterTitle` / `level` / `title` / `slotSize` | — | `"冒险者"` / `"守夜旅人"` / `12` / `"角色装备栏"` / `58` | 角色信息与布局参数 |

### 8.3 `SkillTreePanel`（星轨天赋树）

- **`SkillNode`**：`{ id, name, description, icon?: CustomIconName, src?, col, row, requires?: string[], maxRank=3, cost=1, tier?: "core" | "branch" | "capstone", rarity?: RarityTier, bonusStats?: { label, value, color? }[] }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `nodes` | `SkillNode[]` | 必填 | 基于 `col`/`row` 网格坐标自动生成正交像素电路连线 |
| `ranks` / `defaultRanks` / `onRanksChange` | `Record<string, number>` | `{}` | 各节点当前等级 |
| `skillPoints` / `defaultSkillPoints` / `onSkillPointsChange` | `number` | `5` | 可用天赋点 |
| `onUnlock` / `onReset` | 回调 | — | 学习/升级成功（播放 `unlock_chord` + 扩散环）与一键洗点返还点数 |
| `title` / `nodeSize` / `colGap` / `rowGap` | — | `"星轨天赋树"` / `62` / `54` / `44` | 标题与画布间距 |

### 8.4 `MerchantShopPanel`（商人交易柜台）

- **`ShopCurrency`**：`"coins" | "diamonds"`；**`ShopTab`**：`"buy" | "sell"`；**`ShopWallet`**：`{ coins: number; diamonds: number }`
- **`ShopListing`**：`{ id, item: InventoryItem, price, currency?: ShopCurrency, stock?: number, discountPercent?: number, tag? }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `buyListings` / `sellListings` | `ShopListing[]` | 必填 / `[]` | 购买与出售商品清单（支持折扣价与限量库存） |
| `wallet` / `defaultWallet` / `onWalletChange` | `ShopWallet` | `{ coins: 420, diamonds: 18 }` | 双币种钱包（余额不足红石抖动 + `error_buzz`） |
| `onBuy` / `onSell` | `(listing, qty, total) => void` | — | 成交回调（播放 `coin_buy` `sfx`） |
| `merchantName` / `merchantTitle` / `merchantIcon` / `merchantGreeting` / `defaultTab` / `title` | — | — | 商人立绘信息与默认页签 |

---

## 九、World 世界与存档层（`src/lib/world`，3 组件 · v2.0 新增）

### 9.1 `PixelMinimap`（八角/方形体素雷达小地图）

- **`MinimapMarkerKind`**：`"quest" | "boss" | "ally" | "waypoint"`
- **`MinimapMarker`**：`{ id, label, kind: MinimapMarkerKind, x: number, z: number, color?: string }`（相对玩家坐标偏移，超范围自动钳制在边缘并亮白框）

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `playerX` / `playerY` / `playerZ` | `number` | 必填 / — / 必填 | 实时驱动区块网格滚动与底部坐标牌匾 |
| `playerHeadingDeg` | `number` | `0` | 玩家箭头朝向角度（`0` = 北，`90` = 东） |
| `biomeLabel` / `markers` | `string` / `MinimapMarker[]` | — / `[]` | 当前群系名称与图钉列表 |
| `zoom` / `onZoomChange` | `number` / `(z: number) => void` | `1`（范围 `0.5..3`，步进 `0.25`） | 右下角缩放按钮控制 |
| `variant` / `showRadarSweep` / `size` / `onMarkerClick` | — | `"octagon"` / `true` / `220` | 八角或方形外框、锥形扫描波、尺寸与图钉点击 |

### 9.2 `GameChatBox`（多频道聊天与斜杠指令框）

- **`ChatChannel`**：`"all" | "system" | "party" | "combat"`
- **`ChatItemLink`**：`{ id, name, rarity: RarityTier, category?, description?, stats? }`（正文中匹配 `[道具名]` 自动渲染稀有度药丸，悬停弹出 `#100110` 紫色双框装备卡片）
- **`ChatMessage`**：`{ id, channel, sender?, senderColor?, text, timestamp?, itemLinks? }`
- **`ChatCommandDef`**：`{ command: string; description: string; usage?: string }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `messages` / `commands` | `ChatMessage[]` / `ChatCommandDef[]` | 必填 / `[]` | 消息流与 `/` 斜杠指令自动补全定义 |
| `channel` / `defaultChannel` / `onChannelChange` | `ChatChannel` | `"all"` | 频道筛选标签页 |
| `onSendMessage` / `onItemLinkClick` | 回调 | — | 发送消息（`/指令` 播放 `quest_pop`）与点击道具链接 |
| `placeholder` / `maxHeight` / `title` / `disabled` | — | — / `260` / `"频道通讯"` / `false` | 输入提示、日志高度与禁用 |

### 9.3 `SaveSlotCard`（世界存档槽卡片）

- **`GameModeId`**：`"survival" | "creative" | "hardcore" | "adventure"`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `id` / `name` / `mode` | `string` / `string` / `GameModeId` | 必填 | 存档标识、名称与模式徽章（生存/创造/极限/冒险） |
| `biomeTheme` / `thumbnailGradient` | `BiomeThemeId` / `string` | `"dawn"` | 顶部群系缩略横幅 |
| `level` / `playTimeLabel` / `lastPlayed` / `seed` | — | — | 等级、时长、最近游玩与支持一键复制的世界种子 |
| `isActive` | `boolean` | `false` | 金色边框 + `当前存档` 徽章，按钮文案切换为 `继续游戏` |
| `onLoad` / `onDuplicate` / `onDelete` | `() => void` | — | 载入、复制副本、**两段式武装确认删除**（首次点击进入红石警告态并播放 `error_buzz`） |

#### World 接入示例

```tsx
import { GameChatBox, PixelMinimap, SaveSlotCard } from "voxel-mc-ui";

export function WorldExample() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 16 }}>
      <PixelMinimap
        playerX={128}
        playerY={68}
        playerZ={-42}
        playerHeadingDeg={45}
        biomeLabel="青玉春芽"
        markers={[{ id: "q1", label: "遗迹祭坛", kind: "quest", x: 24, z: -30 }]}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <SaveSlotCard
          id="w1"
          name="晨光生存主档"
          mode="survival"
          biomeTheme="spring"
          level={24}
          playTimeLabel="18h 40m"
          seed="88421094"
          isActive
          onLoad={() => {}}
          onDelete={() => {}}
        />
        <GameChatBox
          messages={[{ id: "m1", channel: "system", text: "输入 /tp 可快速传送至路标。" }]}
          commands={[{ command: "/tp", usage: "<x> <y> <z>", description: "传送至指定坐标" }]}
          onSendMessage={(text, ch) => console.log(ch, text)}
        />
      </div>
    </div>
  );
}
```

---

## 十、Web / Blog 博客与文档阅读层（`src/lib/web/blog`，10 组件 + 1 工厂 · v3.0 新增）

本模块全部从 `voxel-mc-ui` 与轻量入口 `voxel-mc-ui/web` 同步导出，全面适配 `parchment` / `sandstone` 日间主题与 5 大暗色群系；建议配合 `voxel-mc-ui/prose.css` 使用。

### 10.1 `PixelProse`

语义化 `<article className="mc-prose">` 长文容器，与 `core/prose.css` 完全对齐，免疫 Tailwind Preflight 重置。

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 映射 `data-size`，字号 `14.5 / 16 / 17.5px` |
| `maxWidth` | `number \| string` | `"72ch"` | 最大阅读行宽（写入 `--mc-prose-max-width`） |
| `dropCap` | `boolean` | `false` | 开启首段衬线体斜角牌匾首字下沉 |
| `children` / `...rest` | `React.ReactNode` / `<article>` 原生属性 | 必填 | 正文内容与 HTML 属性透传 |

### 10.2 `PixelCodeBlock`

带文件名牌匾、语言徽章、一键复制（含 `execCommand` 回退）、行号、指定行高亮及折叠展开的代码块。

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `code` | `string` | 必填 | 原始代码字符串 |
| `language` / `filename` | `string` | — | 语言角标与顶部文件名牌匾 |
| `showLineNumbers` | `boolean` | `false` | 显示 1-based 等宽行号列 |
| `highlightLines` | `number[]` | — | 高亮指定 1-based 行号（左侧强调条） |
| `maxHeight` | `number \| string` | — | 超出高度自动折叠并显示渐变遮罩与展开/收起按钮 |
| `copyLabel` / `copiedLabel` | `string` | `"复制"` / `"已复制"` | 复制按钮文案 |
| `expandLabel` / `collapseLabel` | `string` | `"展开全部"` / `"收起代码"` | 折叠控制文案 |
| `onCopy` | `(code: string) => void` | — | 复制成功回调 |

### 10.3 `ArticleHeader`

文章页语义化 `<header>` 头图区域，内置 `<time dateTime>` SEO 标签与像素框作者头像。

- **`ArticleAuthorInfo`**：`{ name: string; avatarIcon?: CustomIconName; avatarSrc?: string; role?: string }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `title` | `React.ReactNode` | 必填 | 文章主标题（渲染 `<h1>`） |
| `category` / `subtitle` | `string` | — | 顶部菱形分类牌匾与导语副标题 |
| `author` | `ArticleAuthorInfo` | — | 作者头像、姓名与职位 |
| `publishedAt` / `updatedAt` | `string` | — | 渲染 `<time dateTime="...">` 发布/更新时间 |
| `readingTime` / `wordCount` | `string` / `number \| string` | — | 阅读时长与字数（自动格式化 `3.2k 字`） |
| `tags` / `onTagClick` | `string[]` / `(tag: string) => void` | — | 标签列表；传入回调时转为可聚焦交互按钮 |
| `coverSlot` | `React.ReactNode` | — | 底部自定义封面插槽 |

### 10.4 `ReadingProgressBar`

SSR 安全的顶部分段像素阅读进度条（`role="progressbar"`，使用 `requestAnimationFrame` 节流监听滚动）。

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `targetRef` | `React.RefObject<HTMLElement \| null>` | — | 追踪指定文章容器滚动；省略时追踪整页 `window` |
| `position` / `top` | `"sticky" \| "fixed"` / `number \| string` | `"fixed"` / `0` | 定位模式与顶部偏移 |
| `height` / `segments` | `number` | `6` / `24` | 轨道像素高度与分割格数（`0..60`） |
| `showPercentage` / `label` | `boolean` / `string` | `false` / `"阅读进度"` | 显示右下浮动百分比牌与无障碍标签 |

### 10.5 `PixelToc`

粘性文章目录导航，支持 `IntersectionObserver` Scroll-Spy 与客户端自动扫描 `h2, h3` 并生成 slug `id`。

- **`TocItem`**：`{ id: string; text: string; level?: 2 | 3 | 4 }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `items` | `TocItem[]` | — | 显式目录项（优先于自动扫描） |
| `containerSelector` | `string` | — | 省略 `items` 时自动扫描容器内 `h2, h3` |
| `title` / `stickyTop` / `maxHeight` | `string` / `number \| string` | `"目录"` / `24` / — | 标题、吸顶偏移与最大滚动高度 |
| `activeId` / `onItemClick` | `string` / `(item: TocItem) => void` | — | 受控激活项与点击回调 |

### 10.6 `PostCard` & `BlogPostGrid`

- **`PostCard`**（`PostCardVariant = "featured" | "standard" | "minimal"`）：
  - 核心 Props：`variant="standard"`、`title`（必填）、`excerpt`、`category`、`publishedAt`（`<time dateTime>`）、`readingTime`、`tags`、`coverSlot`、`coverSrc`、`coverAlt`、`authorName`、`featuredLabel="精选"`、`readMoreLabel="阅读全文"`、`href`、`onClick`。
  - 传入 `href` 时自动渲染语义化 `<a>`；`minimal` 变体为归档时间线紧凑行；`featured` 变体为双栏横向精选卡。
- **`BlogPostGrid`**：
  - 核心 Props：`columns?: 2 | 3`（默认 `3`）、`gap?: number`（默认 `20`）、`children`。内置响应式媒体查询（`≤960px` 与 `≤640px` 自动降列）。

### 10.7 `CalloutBlock`

语义化 MDX / 文档提示框（`warning` / `danger` 自动输出 `role="alert"`，其余为 `role="note"`）。

- **`CalloutVariant`**：`"note" | "tip" | "warning" | "danger" | "lore"`
- **Props**：`variant="note"`、`title?`（默认本地化：说明/技巧/注意/警告/典故）、`icon?: CustomIconName`、`children`。

### 10.8 `AuthorBioCard` & `PostPrevNextNav`

- **`AuthorBioCard`**（`AuthorStatItem = { label: string; value: string | number }`）：
  - 核心 Props：`name`、`bio`（必填）、`role`、`avatarIcon`、`avatarSrc`、`initials`、`stats`、`actions`。
- **`PostPrevNextNav`**（`PostNavItem = { title: string; href?: string; onClick?: () => void; category?: string }`）：
  - 核心 Props：`prev`、`next`、`prevLabel="上一篇"`、`nextLabel="下一篇"`。

### 10.9 `createMcMdxComponents`（MDX 映射工厂 · `mdxComponents.tsx`）

生成兼容 `@next/mdx`、`next-mdx-remote`、`@mdx-js/react` 与 Astro MDX 的元素映射表：

- 自动将 Markdown 围栏代码块 `<pre><code>` 解析语言与 `filename` 并替换为 `<PixelCodeBlock />`；
- 将 `<table>` 包裹在横向可滚动容器中防止移动端撑破；
- 为 `<img>` 默认注入 `loading="lazy" decoding="async"`；
- 额外内置自定义 MDX 短标签：`<Callout />`（`CalloutBlock`）、`<CodeBlock />`（`PixelCodeBlock`）、`<Badge />`（`PixelBadge`）；
- 支持传入 `overrides` 覆写任意标签。

```tsx
import { createMcMdxComponents, PixelProse } from "voxel-mc-ui/web";

const mdxComponents = createMcMdxComponents({
  // 可选自定义组件覆写
});

export function MdxArticle({ Content }: { Content: React.ComponentType<{ components: typeof mdxComponents }> }) {
  return (
    <PixelProse size="md" dropCap>
      <Content components={mdxComponents} />
    </PixelProse>
  );
}
```

---

## 十一、Web / Site 官网与落地页层（`src/lib/web/site`，9 组件 · v3.0 新增）

全部从 `voxel-mc-ui` 与轻量入口 `voxel-mc-ui/web` 同步导出，响应式 `<style>` 标签内置 `suppressHydrationWarning`，确保 Next.js SSR 零警告。

### 11.1 `McThemeToggle`（日夜间切换 / 7 主题选择器）

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `mode` | `"day-night" \| "picker"` | `"day-night"` | `"day-night"` 一键明暗切换；`"picker"` 打开分组 7 主题色板菜单 |
| `lightTheme` / `darkTheme` | `BiomeThemeId` | `"parchment"` / `"dawn"` | `"day-night"` 模式的目标日/夜主题 |
| `showLabel` | `boolean` | `picker` 为 `true` | 是否显示文字标签 |
| `size` / `align` | `"sm" \| "md"` / `"left" \| "right"` | `"md"` / `"right"` | 按钮尺寸与下拉对齐 |

### 11.2 `SiteNavbar`（响应式粘性导航栏 + 移动端抽屉）

- **`SiteNavLink`**：`{ label, href?, onClick?, active?, badge?, external?, icon? }`
- **`SiteNavbarCta`**：`{ label, onClick?, href?, icon? }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `brand` / `links` | `React.ReactNode` / `SiteNavLink[]` | 必填 | 品牌标识与导航链接（`<860px` 自动收进右侧 `PixelDrawer`） |
| `sticky` / `maxWidth` | `boolean` / `number \| string` | `true` / `1240` | 粘性吸顶与版心宽度 |
| `showSearch` / `onSearchClick` / `searchLabel` | — | `false` / — / `"搜索"` | 凹陷石槽搜索按钮（可对接 `PixelCommandPalette`） |
| `showThemeToggle` / `themeToggleMode` | `boolean` / `"day-night" \| "picker"` | `true` / `"day-night"` | 集成 `McThemeToggle` |
| `actions` / `cta` / `drawerTitle` | — | — / — / `"导航菜单"` | 自定义右侧插槽、主行动按钮与移动抽屉标题 |

### 11.3 `HeroBanner`（官网首屏主视觉）

- **`HeroAnnouncement`**：`{ label, badge?, onClick?, href? }`
- **`HeroCta`**：`{ label, onClick?, href?, icon? }`
- **`HeroMetric`**：`{ label, value, accent? }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `layout` | `"center" \| "split"` | `"center"` | 居中单栏或左右分栏（有 `visual` 时生效） |
| `eyebrow` / `announcement` | `string` / `HeroAnnouncement` | — | 菱形眉标与公告胶囊 |
| `title` / `titleSegments` / `subtitle` | — | — | 纯文本或 `TextSegment[]` 高亮主标题（亮色主题自动去暗影加下划线） |
| `primaryCta` / `secondaryCta` | `HeroCta` | — | 主/次行动按钮 |
| `visual` / `metrics` / `maxWidth` | — | `maxWidth=1200` | 演示视窗插槽与底部数据看板 |

### 11.4 `FeatureCard` & `BentoFeatureGrid`

- **`BentoFeatureGrid`**：12 列响应式 Bento 栅格，`gap=18`、`maxWidth=1200`。
- **`FeatureCard`**（`FeatureColSpan = 4 | 6 | 8 | 12`）：`colSpan=4`、`icon`、`badge`、`title`（必填）、`description`、`preview`、`accent`、`href`、`onClick`。

### 11.5 `PricingPlanCard`（定价方案卡片）

- **`PricingFeatureItem`**：`string | { text: string; included?: boolean }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `name` / `price` / `features` / `ctaLabel` | — | 必填 | 方案名、价格、权益清单（`included: false` 显示删除线）与按钮文案 |
| `badge` / `period` / `description` / `accent` | `string` | — | 角标、计费周期、说明与强调色 |
| `recommended` | `boolean` | `false` | 启用鎏金典藏面板背景与顶部强调轨道 |
| `onCtaClick` / `ctaHref` | 回调 / `string` | — | 行动按钮行为 |

### 11.6 `CommentCard`（支持嵌套回复的评论卡）

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `author` / `createdAt` / `content` | — | 必填 | 作者名、时间与正文 |
| `avatarIcon` / `avatarSrc` / `roleBadge` | — | — | 像素框头像与身份徽章 |
| `likes` / `liked` / `onLike` / `onReply` | — | `0` / `false` | 点赞与回复交互（配合 `toggle_on` / `toggle_off`） |
| `replies` / `depth` | `CommentCardProps[]` / `number` | — / `0` | 递归子回复（自动渲染像素导轨线并限制深层缩进） |

### 11.7 `NewsletterCtaBox`（邮件订阅 + RSS 转化框）

内置邮箱格式校验、提交异步态、红石失败抖动（`error_buzz`）与订阅成功态（`quest_pop`）。

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `title` | `React.ReactNode` | 必填 | 订阅区主标题 |
| `subtitle` / `badge` | `React.ReactNode` / `string` | — | 副文案与顶部徽章 |
| `placeholder` / `buttonLabel` | `string` | `"you@example.com"` / `"订阅更新"` | 输入占位与按钮文字 |
| `rssHref` / `rssLabel` | `string` | — / `"RSS 订阅"` | 可选 RSS 订阅外链 |
| `successTitle` / `successMessage` | `string` | `"订阅成功"` / 默认提示 | 成功态文案 |
| `onSubscribe` | `(email: string) => void \| Promise<void>` | — | 提交回调（抛错时自动进入红石错误态） |

### 11.8 `SiteFooter`（多栏页脚）

- **`SiteFooterLink`**：`{ label, href?, onClick?, external? }`
- **`SiteFooterColumn`**：`{ title, links: SiteFooterLink[] }`
- **`SiteFooterSocialLink`**：`{ label, icon: CustomIconName, href?, onClick? }`

| Prop | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `brand` / `columns` / `copyright` | — | 必填 | 品牌标识、多栏链接与版权声明 |
| `tagline` / `socialLinks` / `statusText` | — | — | 标语、社交像素图标钮与绿灯服务状态牌 |
| `showBackToTop` / `maxWidth` | `boolean` / `number \| string` | `true` / `1240` | 平滑返回顶部按钮（尊重 `reducedMotion`）与版心宽度 |

---

## 十二、Video 视频情景演绎与 Agent 编排层（`voxel-mc-ui/video`，20 组件 · v4.0 新增）

v4.0 新增 `src/lib/video/` 全套双画幅（`16:9` / `9:16` / `4:3` / `1:1`）确定性视频组件，独立打包为 `voxel-mc-ui/video` 与 `voxel-mc-ui/video-catalog.json`，并保留零第三方运行时依赖。

- **舞台、运镜与交互驱动（5）**：`VideoStage`（含 `useVideoStage`）、`VideoCameraRig`、`ActionCursor`、`KeystrokeOverlay`、`SceneSequence`（含 `PixelDitherWipe`）。
- **博主包装与证据精讲（5）**：`PresenterFrame`（虚拟像素主讲 + 实拍 PiP/分屏）、`ChapterBumper`、`VideoLowerThird`、`SpotlightLoupe`、`ConceptReframeCard`。
- **AI / Claude / Agent 象形情景母版（9）**：`AgentComposerScene`、`AgentThinkingBeat`、`ToolCircuitTrace`（含红石自愈）、`ApprovalGateScene`（人工审批 / 巡航拨杆）、`SubagentChorusScene`（多工位合成）、`DiffToOutcomeScene`、`ArenaDuelScene`、`MeasuredBarsScene`、`BeforeAfterWipeScene`。
- **总播放器与目录工具**：`StoryboardPlayer`、`VOXEL_VIDEO_CATALOG`、`VOXEL_VIDEO_PRESETS`、`extractStoryboardAudioCues`、`validateStoryboard`、`mixAudioCuesToWav`。

完整 API、安全区计算、Agent 转译规范、Remotion 接入与 `scripts/render_video.mjs` 一键渲染 MP4 指南详见 **[06\_视频情景演绎与Agent编排规范.md](./06_视频情景演绎与Agent编排规范.md)**。
