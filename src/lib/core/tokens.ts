import type { BiomeThemeId, HighlightColor, RarityTier } from "./types";

export const MC_FONTS = {
  pixel: '"PingFang SC", "Heiti SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  numeral: '"PingFang SC", "Helvetica Neue", "DIN Alternate", "Arial", sans-serif',
  mono: '"SF Mono", "Menlo", "Monaco", "PingFang SC", monospace',
  serif: '"Songti SC", "STSong", "Noto Serif CJK SC", "SimSun", Georgia, serif',
} as const;

export const MC_HIGHLIGHT_COLORS: Record<
  HighlightColor,
  { color: string; glow: string; shadow: string }
> = {
  gold: {
    color: "#FFD54F",
    glow: "rgba(255, 196, 56, 0.55)",
    shadow: "0 0 10px rgba(255, 180, 50, 0.45), 2px 2px 0 #101412",
  },
  cyan: {
    color: "#6BFFEC",
    glow: "rgba(90, 230, 210, 0.55)",
    shadow: "0 0 10px rgba(90, 230, 210, 0.45), 2px 2px 0 #071416",
  },
  green: {
    color: "#5AF0A4",
    glow: "rgba(78, 232, 155, 0.55)",
    shadow: "0 0 10px rgba(78, 232, 155, 0.45), 2px 2px 0 #07140D",
  },
  pink: {
    color: "#FF9EBB",
    glow: "rgba(255, 130, 168, 0.55)",
    shadow: "0 0 10px rgba(255, 130, 168, 0.45), 2px 2px 0 #1B0910",
  },
  purple: {
    color: "#C59BFF",
    glow: "rgba(169, 120, 248, 0.55)",
    shadow: "0 0 10px rgba(169, 120, 248, 0.5), 2px 2px 0 #140B24",
  },
};

export interface BiomeThemeSpec {
  id: BiomeThemeId;
  label: string;
  subtitle: string;
  isLight?: boolean;
  accent: string;
  accentSecondary: string;
  plaqueTop: string;
  plaqueMid: string;
  plaqueBot: string;
  borderGlow: string;
  sparkleColor: "gold" | "cyan" | "green" | "purple-gold";
}

export const MC_BIOME_THEMES: Record<BiomeThemeId, BiomeThemeSpec> = {
  dawn: {
    id: "dawn",
    label: "通用晨光",
    subtitle: "Dawn Slate",
    accent: "#FFD859",
    accentSecondary: "#FFF099",
    plaqueTop: "#466262",
    plaqueMid: "#395050",
    plaqueBot: "#2F4444",
    borderGlow: "rgba(255, 214, 110, 0.35)",
    sparkleColor: "gold",
  },
  spring: {
    id: "spring",
    label: "青玉春芽",
    subtitle: "Emerald Spring",
    accent: "#4EE89B",
    accentSecondary: "#FFE066",
    plaqueTop: "#3E6454",
    plaqueMid: "#2F5043",
    plaqueBot: "#243E34",
    borderGlow: "rgba(78, 232, 155, 0.34)",
    sparkleColor: "green",
  },
  summer: {
    id: "summer",
    label: "晴空天青",
    subtitle: "Azure Summer",
    accent: "#5CE1E6",
    accentSecondary: "#FFD54F",
    plaqueTop: "#34606E",
    plaqueMid: "#274B58",
    plaqueBot: "#1D3944",
    borderGlow: "rgba(92, 225, 230, 0.34)",
    sparkleColor: "cyan",
  },
  autumn: {
    id: "autumn",
    label: "暖阳琥珀",
    subtitle: "Amber Autumn",
    accent: "#FFAB40",
    accentSecondary: "#FFE082",
    plaqueTop: "#644732",
    plaqueMid: "#4E3626",
    plaqueBot: "#3A271C",
    borderGlow: "rgba(255, 171, 64, 0.36)",
    sparkleColor: "gold",
  },
  hidden: {
    id: "hidden",
    label: "紫金秘境",
    subtitle: "Mystic Hidden",
    accent: "#C59BFF",
    accentSecondary: "#FFD54F",
    plaqueTop: "#4B346C",
    plaqueMid: "#382553",
    plaqueBot: "#27193C",
    borderGlow: "rgba(169, 120, 248, 0.44)",
    sparkleColor: "purple-gold",
  },
  parchment: {
    id: "parchment",
    label: "书卷羊皮纸",
    subtitle: "Daylight Parchment",
    isLight: true,
    accent: "#B87314",
    accentSecondary: "#1D7A4C",
    plaqueTop: "#EFE4CE",
    plaqueMid: "#E3D4B7",
    plaqueBot: "#D5C29F",
    borderGlow: "rgba(184, 115, 20, 0.22)",
    sparkleColor: "gold",
  },
  sandstone: {
    id: "sandstone",
    label: "晴昼砂岩",
    subtitle: "Daylight Sandstone",
    isLight: true,
    accent: "#0F8A5F",
    accentSecondary: "#C87D0A",
    plaqueTop: "#DCE6E5",
    plaqueMid: "#CBD9D8",
    plaqueBot: "#B8C9C8",
    borderGlow: "rgba(15, 138, 95, 0.2)",
    sparkleColor: "green",
  },
};

export interface RaritySpec {
  id: RarityTier;
  label: string;
  color: string;
  bg: string;
  border: string;
  glow: string;
  marquee?: boolean;
}

export const MC_RARITY_SPECS: Record<RarityTier, RaritySpec> = {
  common: {
    id: "common",
    label: "普通",
    color: "#CFD8DC",
    bg: "rgba(44, 52, 56, 0.9)",
    border: "#8A9AA0",
    glow: "rgba(207, 216, 220, 0.18)",
  },
  uncommon: {
    id: "uncommon",
    label: "精良",
    color: "#5AF0A4",
    bg: "rgba(22, 48, 36, 0.92)",
    border: "#4EE89B",
    glow: "rgba(78, 232, 155, 0.32)",
  },
  rare: {
    id: "rare",
    label: "稀有",
    color: "#5AC8FA",
    bg: "rgba(18, 42, 58, 0.92)",
    border: "#5AC8FA",
    glow: "rgba(90, 200, 250, 0.36)",
  },
  epic: {
    id: "epic",
    label: "史诗",
    color: "#C59BFF",
    bg: "rgba(42, 26, 62, 0.94)",
    border: "#A978F8",
    glow: "rgba(169, 120, 248, 0.42)",
  },
  legendary: {
    id: "legendary",
    label: "传说",
    color: "#FFD54F",
    bg: "rgba(52, 38, 16, 0.95)",
    border: "#FFD54F",
    glow: "rgba(255, 213, 79, 0.48)",
    marquee: true,
  },
  hidden: {
    id: "hidden",
    label: "隐藏",
    color: "#FF8AE2",
    bg: "rgba(38, 20, 48, 0.96)",
    border: "#FFD54F",
    glow: "rgba(169, 120, 248, 0.52)",
    marquee: true,
  },
};

export const MC_MATERIALS = {
  plaque: {
    id: "plaque",
    name: "青岩斜切牌匾",
    enName: "Slate-Teal Octagonal Plaque",
    chamfer: "7px (45°)",
    gradient: "#466262 → #395050 → #2F4444",
    bevelLight: "#9AB5B3",
    bevelDark: "#203030",
    outline: "#111919",
    rivets: "#B4CECC / #7B9694",
    usage: "HUD 数值槽、侧边动作按钮、标签页、碰撞成就牌匾",
  },
  notchedCard: {
    id: "notchedCard",
    name: "深橄榄阶梯缺角双线卡",
    enName: "Olive-Charcoal Notched Card",
    chamfer: "10×10px 阶梯像素缺角",
    gradient: "rgba(28, 36, 30, 0.96)",
    bevelLight: "#DCE5D8 (3px 内白线)",
    bevelDark: "#4E5E52 (2px 内衬阴影)",
    outline: "#0C100D (4px 墨外框)",
    rivets: "四角缺口内嵌像素方点",
    usage: "任务触发卡、成就 Toast、NPC 对话框、内容卡片",
  },
  gildedPanel: {
    id: "gildedPanel",
    name: "鎏金八角典藏面板",
    enName: "Gilded RPG Collector Panel",
    chamfer: "11px–14px 八角斜切",
    gradient: "rgba(32,29,22,0.96) → rgba(18,22,22,0.98)",
    bevelLight: "#FFF8D8 (顶部高光金属边)",
    bevelDark: "#FFD54F (内鎏金细框)",
    outline: "#0A0E0F",
    rivets: "四角鎏金铆钉 + 王冠菱形宝石",
    usage: "物理掉落典藏卡、主线任务卡、模态弹窗、统计看板",
  },
  hiddenMarquee: {
    id: "hiddenMarquee",
    name: "紫金秘境跑马灯",
    enName: "Mystic Hidden Marquee Frame",
    chamfer: "10×10px 金色阶梯缺角",
    gradient: "rgba(26, 22, 34, 0.96)",
    bevelLight: "#FFD54F (金虚线)",
    bevelDark: "#A978F8 (紫虚线 + 4fps 交替)",
    outline: "#100D18",
    rivets: "紫雾内发光 18px",
    usage: "隐藏支线、传说物品槽、稀有掉落、终章成就",
  },
  stoneButton: {
    id: "stoneButton",
    name: "经典 MC 浮雕石材",
    enName: "Classic MC Beveled Stone",
    chamfer: "0px 直角方砖",
    gradient: "#9EA2A4 → #868A8C → #7C8082",
    bevelLight: "#C8CCCC (Hover 升为 #FFFFFF)",
    bevelDark: "#4B4E50 (Active 凹凸反转)",
    outline: "#121416 (4px)",
    rivets: "无铆钉（靠 4px 立体斜面表现重量感）",
    usage: "主操作按钮、表单输入框槽位、分段开关、加载槽",
  },
} as const;

export const MC_SPRING_PRESETS = {
  /** Tactile crisp button / card pop */
  snappy: { damping: 14, stiffness: 230, mass: 0.7 },
  /** Standard modal / drawer / card reveal */
  standard: { damping: 16, stiffness: 210, mass: 0.75 },
  /** Playful shoulder-bump overshoot used when Achievement pushes Crest aside */
  bump: { damping: 10, stiffness: 215, mass: 0.78 },
  /** High-energy jewel crest pop-in */
  heroPop: { damping: 12, stiffness: 255, mass: 0.72 },
  /** Constellation node lock bounce */
  nodeLock: { damping: 11, stiffness: 260, mass: 0.62 },
} as const;

export { MC_ICON_PATHS } from "./iconCatalog";

export const MC_SEASONAL_FRAMES = {
  spring: "/assets/frames/frame_spring.png",
  summer: "/assets/frames/frame_summer.png",
  autumn: "/assets/frames/frame_autumn.png",
  winter: "/assets/frames/frame_winter.png",
} as const;
