import type {
  AccordionItem,
  BiomeThemeId,
  BuiltInIconName,
  BuiltInPngIconName,
  BuiltInSvgIconName,
  ConstellationNode,
  InventoryItem,
  PixelTableColumn,
  TextSegment,
} from "../lib";

export type WorkbenchSectionId =
  | "hero"
  | "tokens"
  | "motion"
  | "controls"
  | "surfaces"
  | "hud"
  | "feedback"
  | "gamesystems"
  | "sdk"
  | "webtemplates"
  | "videostudio"
  | "agentprompt";

export interface WorkbenchNavItem {
  id: WorkbenchSectionId;
  label: string;
  subtitle: string;
  icon: BuiltInIconName;
  keywords: string[];
}

export const WORKBENCH_NAV_ITEMS: WorkbenchNavItem[] = [
  {
    id: "hero",
    label: "全景交互舞台",
    subtitle: "Hero Stage",
    icon: "hud_star",
    keywords: ["rpg", "hud", "loot", "collision", "hotbar", "showcase", "舞台"],
  },
  {
    id: "tokens",
    label: "设计令牌与材质解剖",
    subtitle: "Tokens & Materials",
    icon: "hud_diamond",
    keywords: ["color", "theme", "biome", "rarity", "icon", "font", "令牌", "材质", "图标"],
  },
  {
    id: "motion",
    label: "交互状态与物理动效实验室",
    subtitle: "Motion & SFX Lab",
    icon: "hud_idea_cheer",
    keywords: ["spring", "physics", "scrubber", "sound", "audio", "sfx", "动效", "音效", "状态"],
  },
  {
    id: "controls",
    label: "按钮与表单控件",
    subtitle: "Actions & Forms",
    icon: "hud_miner_pickaxe",
    keywords: ["button", "input", "select", "switch", "slider", "checkbox", "按钮", "表单"],
  },
  {
    id: "surfaces",
    label: "容器、视窗与导航",
    subtitle: "Surfaces & Nav",
    icon: "map_scroll",
    keywords: ["plaque", "card", "gilded", "viewport", "tabs", "timeline", "容器", "导航", "视窗"],
  },
  {
    id: "hud",
    label: "游戏 HUD、背包与数据",
    subtitle: "HUD, Bag & Data",
    icon: "map_backpack",
    keywords: ["hud", "inventory", "grid", "dialogue", "badge", "avatar", "table", "背包", "表格"],
  },
  {
    id: "feedback",
    label: "反馈、物理掉落与弹窗",
    subtitle: "Feedback & Overlays",
    icon: "mystic_flower",
    keywords: ["toast", "modal", "drawer", "tooltip", "alert", "skeleton", "loot", "弹窗", "掉落"],
  },
  {
    id: "gamesystems",
    label: "实战游戏系统套件",
    subtitle: "Game Systems",
    icon: "sword",
    keywords: ["boss", "hp", "hearts", "craft", "skill", "shop", "minimap", "chat", "save", "combat"],
  },
  {
    id: "sdk",
    label: "二次开发与 SDK 中心",
    subtitle: "Secondary Dev & SDK",
    icon: "anvil",
    keywords: ["sdk", "customTokens", "customIcons", "assetBaseUrl", "dist-lib", "hooks", "audio", "mixer"],
  },
  {
    id: "webtemplates",
    label: "博客、官网与首页样板",
    subtitle: "Blog & Website Templates",
    icon: "map_scroll",
    keywords: ["blog", "website", "landing", "mdx", "prose", "nextjs", "astro", "tailwind", "parchment", "sandstone"],
  },
  {
    id: "videostudio",
    label: "视频演绎与有声工坊",
    subtitle: "21 Archetypes & Demos",
    icon: "social_video_clapper",
    keywords: ["video", "motion", "agent", "claude", "storyboard", "mp4", "9:16", "16:9", "视频", "评测", "科普", "解说"],
  },
  {
    id: "agentprompt",
    label: "复制给 Agent 提示词",
    subtitle: "Doubao / Claude Hub",
    icon: "dev_ai_spark_core",
    keywords: ["agent", "prompt", "doubao", "claude", "cursor", "llms", "豆包", "提示词", "复制"],
  },
];

export const BIOME_ORDER: BiomeThemeId[] = [
  "parchment",
  "sandstone",
  "dawn",
  "spring",
  "summer",
  "autumn",
  "hidden",
];

export const UI_ICON_NAMES: BuiltInPngIconName[] = [
  "badge_snowflake",
  "badge_sun",
  "hud_chat_duo",
  "hud_coin",
  "hud_diamond",
  "hud_heart_person",
  "hud_home",
  "hud_idea_cheer",
  "hud_miner_pickaxe",
  "hud_star",
  "map_backpack",
  "map_chat",
  "map_friends",
  "map_scroll",
  "padlock",
  "pixel_cursor",
];

export const ITEM_ICON_NAMES: BuiltInPngIconName[] = [
  "sunrise",
  "sky_flight",
  "potion_iced",
  "morning_feast",
  "harvest_basket",
  "cat_shelter",
  "high_five",
  "stone_bridge",
  "rain_umbrella",
  "campfire_dance",
  "golden_ginkgo",
  "mystic_flower",
];

export const SVG_ICON_NAMES: BuiltInSvgIconName[] = [
  "check",
  "close",
  "chevron-down",
  "chevron-right",
  "chevron-left",
  "search",
  "copy",
  "volume-on",
  "volume-off",
  "sparkle",
  "warning",
  "info",
  "danger",
  "play",
  "refresh",
  "plus",
  "heart",
  "heart-half",
  "heart-empty",
  "shield",
  "hunger",
  "mana",
  "sword",
  "anvil",
  "coin",
  "compass",
  "chat",
  "key",
  "minus",
  "lock",
  "trash",
  "split",
];

export const SAMPLE_INVENTORY_ITEMS: Array<InventoryItem | null> = [
  {
    id: "item-pickaxe",
    name: "黄金精工镐",
    icon: "craft_pickaxe_gold",
    rarity: "epic",
    category: "核心工具",
    description: "为构建像素界面而锻造的基准工具，敲击石钮时释放清脆火花。",
    lore: "耐久恒定，手感清脆。",
    stats: [
      { label: "切角精度", value: "45°", color: "#6BFFEC" },
      { label: "响应延迟", value: "0ms", color: "#5AF0A4" },
    ],
    quantity: 1,
    durability: 0.92,
    enchanted: true,
  },
  {
    id: "item-diamond",
    name: "棱镜钻石核心",
    icon: "hud_diamond",
    rarity: "legendary",
    category: "能量核心",
    description: "驱动 5 套生态主题色与高光辉光的通用令牌晶体。",
    lore: "在晨光与紫金秘境间自由折射。",
    stats: [
      { label: "生态色系", value: "5 套", color: "#FFD54F" },
      { label: "辉光强度", value: "+38%", color: "#C59BFF" },
    ],
    quantity: 3,
    enchanted: true,
  },
  {
    id: "item-flower",
    name: "附魔魔典",
    icon: "alchemy_tome_enchanted",
    rarity: "hidden",
    category: "隐藏信物",
    description: "仅在隐藏支线与 4fps 跑马灯边框下绽放的稀有植物。",
    lore: "触发时伴随 7Hz LFO 传送和弦。",
    stats: [
      { label: "边框速率", value: "4 fps", color: "#FF8AE2" },
      { label: "稀有度", value: "隐藏", color: "#C59BFF" },
    ],
    quantity: 1,
    cooldown: 0.25,
    enchanted: true,
  },
  {
    id: "item-ginkgo",
    name: "八角翡翠",
    icon: "craft_emerald_gem",
    rarity: "rare",
    category: "视觉素材",
    description: "暖阳琥珀主题的代表叶饰，用于卡片与季节视窗的装饰锚点。",
    stats: [{ label: "色温倾向", value: "暖金", color: "#FFAB40" }],
    quantity: 12,
  },
  {
    id: "item-potion",
    name: "生命回复药水",
    icon: "alchemy_potion_heal",
    rarity: "uncommon",
    category: "状态增益",
    description: "饮用后使弹簧阻尼更加干脆利落，减少拖影。",
    stats: [{ label: "阻尼比", value: "14 / 230", color: "#5AC8FA" }],
    quantity: 5,
    durability: 0.65,
  },
  {
    id: "item-scroll",
    name: "规范蓝图卷轴",
    icon: "map_scroll",
    rarity: "rare",
    category: "系统文档",
    description: "完整记录 5 种经典材质的斜面光源、外框线宽与铆钉坐标。",
    stats: [{ label: "材质数量", value: "5 种", color: "#FFD54F" }],
    quantity: 1,
  },
  {
    id: "item-sunrise",
    name: "金苹果",
    icon: "food_apple_golden",
    rarity: "common",
    category: "环境光源",
    description: "通用晨光主题的 135° 左上受光基准高光。",
    quantity: 8,
  },
  {
    id: "item-umbrella",
    name: "像素折伞",
    icon: "rain_umbrella",
    rarity: "uncommon",
    category: "防抖组件",
    description: "在 Reduced Motion 模式下自动平稳收起全部位移动效。",
    quantity: 2,
    durability: 0.44,
  },
  {
    id: "item-campfire",
    name: "石圈篝火",
    icon: "world_campfire_cozy",
    rarity: "epic",
    category: "反馈特效",
    description: "为对话框、成就 Toast 与掉落卡提供温暖的星芒点缀。",
    stats: [{ label: "粒子数", value: "18 颗", color: "#FFD54F" }],
    quantity: 4,
  },
  {
    id: "item-bridge",
    name: "合成工作台",
    icon: "block_crafting_table",
    rarity: "common",
    category: "布局骨架",
    description: "连接顶部控制栏与左侧导航轨道的响应式栅格组件。",
    quantity: 6,
  },
  {
    id: "item-basket",
    name: "橡木宝箱",
    icon: "block_chest_wood",
    rarity: "common",
    category: "资源包",
    description: "内含 271 枚 PNG 图标、48 枚 SVG 字形与 27 套 3×3 精灵图集。",
    quantity: 16,
  },
  {
    id: "item-flight",
    name: "飞翼皮靴",
    icon: "rpg_boots_winged",
    rarity: "rare",
    category: "转场特效",
    description: "配合 CloudVeilTransition 呈现柔和的穿云遮罩与风声。",
    stats: [{ label: "时长", value: "64 帧", color: "#6BFFEC" }],
    quantity: 1,
    cooldown: 0.55,
  },
  null,
  {
    id: "item-cat",
    name: "像素庇护所",
    icon: "cat_shelter",
    rarity: "uncommon",
    category: "容器规范",
    description: "双线阶梯缺角卡与八角鎏金面板的嵌套庇护结构。",
    quantity: 1,
  },
  null,
];

export const HERO_DIALOGUE_LINES: Array<{
  speaker: string;
  speakerColor: string;
  icon: BuiltInIconName;
  rarity: "common" | "rare" | "epic" | "legendary" | "hidden";
  segments: TextSegment[];
}> = [
  {
    speaker: "工坊向导 · 棱镜",
    speakerColor: "#FFD54F",
    icon: "hud_diamond",
    rarity: "legendary",
    segments: [
      { text: "欢迎来到 " },
      { text: "VoxelMC UI", highlight: true, color: "gold" },
      { text: " 交互工作台！试试点击上方「" },
      { text: "+35% 经验", highlight: true, color: "green" },
      { text: "」与「" },
      { text: "触发解锁撞击", highlight: true, color: "cyan" },
      { text: "」，感受双模物理弹簧与合成音效。" },
    ],
  },
  {
    speaker: "声效技师 · 铜锣",
    speakerColor: "#6BFFEC",
    icon: "hud_idea_cheer",
    rarity: "rare",
    segments: [
      { text: "本库内置 " },
      { text: "13 种 Web Audio 程序化 RPG 音效", highlight: true, color: "cyan" },
      { text: "，无需下载任何音频即可发声；右上角可随时调节音量或开启 " },
      { text: "Reduced Motion", highlight: true, color: "pink" },
      { text: " 无障碍模式。" },
    ],
  },
  {
    speaker: "秘境守门人 · 紫晶",
    speakerColor: "#C59BFF",
    icon: "mystic_flower",
    rarity: "hidden",
    segments: [
      { text: "按下快捷键 " },
      { text: "⌘K / Ctrl+K", highlight: true, color: "purple" },
      { text: " 可随时唤出指令面板跳转 7 大模块；切换右上角的「" },
      { text: "紫金秘境", highlight: true, color: "gold" },
      { text: "」主题，体验完整跑马灯与秘境光效。" },
    ],
  },
];

export const TIMELINE_NODES: ConstellationNode[] = [
  { id: "n1", label: "令牌奠基", sublabel: "Tokens", status: "completed", accentColor: "#4EE89B" },
  { id: "n2", label: "五材雕塑", sublabel: "Materials", status: "completed", accentColor: "#5CE1E6" },
  { id: "n3", label: "状态机", sublabel: "7 States", status: "active", accentColor: "#FFD54F" },
  { id: "n4", label: "双模动效", sublabel: "60fps/Frame", status: "locked", accentColor: "#FFAB40" },
  { id: "n5", label: "程序音效", sublabel: "13 SFX", status: "locked", accentColor: "#C59BFF" },
  { id: "n6", label: "典藏发布", sublabel: "v1.0", status: "locked", accentColor: "#FF8AE2" },
];

export const ACCORDION_ITEMS: AccordionItem[] = [
  {
    id: "acc-chamfer",
    title: "为什么使用 ResizeObserver + SVG 绘制 45° 斜切角？",
    subtitle: "几何保真原则",
    icon: "hud_diamond",
    badge: "核心",
    accentColor: "#6BFFEC",
    content:
      "纯 CSS border-image 或拉伸背景在响应式宽度变化时会导致 45° 切角变形为椭斜角。PixelPlaque 与 GildedOctagonPanel 在容器尺寸变化时重新计算整数顶点，确保任意宽高比下切角始终锐利。",
  },
  {
    id: "acc-dual",
    title: "什么是「双模动效契约」？",
    subtitle: "Web & 帧级渲染统一",
    icon: "hud_idea_cheer",
    badge: "动效",
    accentColor: "#FFD54F",
    content:
      "所有动效组件默认省略 frame 参数，自动通过 requestAnimationFrame 以 60fps 运行；一旦传入 frame（如本工作台的物理滑块或视频合成框架），则立即切换为 100% 确定性的逐帧计算模式。",
  },
  {
    id: "acc-hybrid",
    title: "如何平衡 4fps 复古感与 60fps 丝滑感？",
    subtitle: "混合帧率法则",
    icon: "mystic_flower",
    badge: "秘境",
    accentColor: "#C59BFF",
    content:
      "边框跑马灯与像素骨架屏采用 4fps–6fps 的阶梯跳变保留怀旧像素味；位置弹跳、挤压回弹、光泽扫掠与指针波纹则使用 60fps 阻尼弹簧曲线，确保现代 Web 交互跟手舒适。",
  },
];

export interface ComponentRosterRow {
  id: string;
  name: string;
  category: string;
  material: string;
  rarity: "common" | "uncommon" | "rare" | "epic" | "legendary" | "hidden";
  dualMode: string;
  sfx: string;
  score: number;
}

export const COMPONENT_ROSTER_DATA: ComponentRosterRow[] = [
  {
    id: "c1",
    name: "CollisionTitleBar",
    category: "HUD / 编排",
    material: "青岩斜切牌匾",
    rarity: "legendary",
    dualMode: "✓ 支持帧控",
    sfx: "achievement_chime",
    score: 98,
  },
  {
    id: "c2",
    name: "LootDropCard",
    category: "反馈 / 物理",
    material: "鎏金八角面板",
    rarity: "hidden",
    dualMode: "✓ 支持帧控",
    sfx: "loot_drop",
    score: 99,
  },
  {
    id: "c3",
    name: "McStoneButton",
    category: "控件 / 按钮",
    material: "浮雕石材",
    rarity: "uncommon",
    dualMode: "实时 60fps",
    sfx: "click / hover",
    score: 94,
  },
  {
    id: "c4",
    name: "PixelCardFrame",
    category: "容器 / 表面",
    material: "深橄榄阶梯缺角",
    rarity: "rare",
    dualMode: "4fps 跑马灯",
    sfx: "click",
    score: 95,
  },
  {
    id: "c5",
    name: "ConstellationTimeline",
    category: "导航 / 进度",
    material: "星轨光束",
    rarity: "epic",
    dualMode: "✓ 支持帧控",
    sfx: "timeline_step",
    score: 96,
  },
  {
    id: "c6",
    name: "PixelCommandPalette",
    category: "导航 / 覆盖层",
    material: "鎏金八角面板",
    rarity: "epic",
    dualMode: "✓ 弹簧弹出",
    sfx: "quest_pop",
    score: 97,
  },
];

export type ComponentRosterColumn = PixelTableColumn<ComponentRosterRow>;
