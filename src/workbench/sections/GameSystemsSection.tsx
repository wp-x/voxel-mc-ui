import React, { useEffect, useMemo, useState } from "react";
import {
  BossHealthBar,
  CraftingWorkbench,
  DialogueBalloon,
  EquipmentPaperdoll,
  FloatingCombatText,
  GameChatBox,
  InventoryGrid,
  KeybindRecorder,
  McStoneButton,
  MerchantShopPanel,
  PixelBadge,
  PixelCardFrame,
  PixelContextMenu,
  PixelIcon,
  PixelMinimap,
  PixelNumberStepper,
  PixelSlider,
  SaveSlotCard,
  SegmentedControl,
  SkillTreePanel,
  StatusEffectBar,
  SurvivalVitalsBar,
  useMcUi,
  usePixelToast,
} from "../../lib";
import type {
  BossStatusBadge,
  ChatCommandDef,
  ChatMessage,
  CombatTextEvent,
  ContextMenuItem,
  CraftingRecipe,
  DialogueChoice,
  EquipmentMap,
  GameModeId,
  InventoryItem,
  MinimapMarker,
  ShopListing,
  ShopWallet,
  SkillNode,
  StatusEffectItem,
} from "../../lib";
import { SectionHeader } from "../SectionHeader";

/* ==========================================================================
   Sub-lab B: Recipes, Ingredients & Backpack Data
   ========================================================================== */

const CRAFT_INGREDIENTS: InventoryItem[] = [
  {
    id: "ing-diamond",
    name: "星辉棱镜钻",
    icon: "block_diamond_ore",
    rarity: "legendary",
    category: "核心矿材",
    description: "可用于锻造高阶兵器与秘境护盾。",
    quantity: 1,
  },
  {
    id: "ing-ginkgo",
    name: "琥珀金锭",
    icon: "craft_ingot_gold",
    rarity: "uncommon",
    category: "锻造柄材",
    description: "轻盈坚韧的黄金木质材料。",
    quantity: 1,
  },
  {
    id: "ing-potion",
    name: "法力凝萃液",
    icon: "alchemy_potion_mana",
    rarity: "rare",
    category: "炼金原料",
    description: "清冽的低温浓缩药液。",
    quantity: 1,
  },
  {
    id: "ing-sunrise",
    name: "红石能量尘",
    icon: "craft_redstone_dust",
    rarity: "uncommon",
    category: "能量结晶",
    description: "蕴含温暖生命气息的微光核心。",
    quantity: 1,
  },
];

const CRAFT_RECIPES: CraftingRecipe[] = [
  {
    id: "rec-diamond-sword",
    name: "星辉钻石剑",
    category: "武器锻造",
    icon: "rpg_sword_diamond",
    allowOffset: true,
    pattern: [
      null, "ing-diamond", null,
      null, "ing-diamond", null,
      null, "ing-ginkgo", null,
    ],
    output: {
      id: "crafted-star-sword",
      name: "星辉钻石剑",
      icon: "rpg_sword_diamond",
      rarity: "legendary",
      category: "主手武器",
      description: "双钻凝刃、金叶为柄，斩击附带星辉暴击。",
      stats: [
        { label: "攻击", value: "+42", color: "#FFAB40" },
        { label: "暴击", value: "+15%", color: "#FFD54F" },
      ],
      enchanted: true,
      durability: 1,
      quantity: 1,
    },
  },
  {
    id: "rec-dawn-shield",
    name: "晨光守护盾",
    category: "防具锻造",
    icon: "rpg_shield_crest",
    allowOffset: true,
    pattern: [
      "ing-ginkgo", "ing-diamond", "ing-ginkgo",
      "ing-ginkgo", "ing-sunrise", "ing-ginkgo",
      null, "ing-ginkgo", null,
    ],
    output: {
      id: "crafted-dawn-shield",
      name: "晨光守护盾",
      icon: "rpg_shield_crest",
      rarity: "epic",
      category: "副手护盾",
      description: "融合棱镜核心与晨光微芒，可稳定格挡首领吐息。",
      stats: [
        { label: "护甲", value: "+28", color: "#90CAF9" },
        { label: "生命", value: "+60", color: "#5AF0A4" },
      ],
      durability: 1,
      quantity: 1,
    },
  },
  {
    id: "rec-frost-elixir",
    name: "生命恢复药剂",
    category: "炼金合成",
    icon: "alchemy_potion_heal",
    shapeless: true,
    outputQuantity: 2,
    pattern: [
      "ing-potion", "ing-sunrise", "ing-ginkgo",
      null, null, null,
      null, null, null,
    ],
    output: {
      id: "crafted-frost-elixir",
      name: "生命恢复药剂",
      icon: "alchemy_potion_heal",
      rarity: "rare",
      category: "消耗品",
      description: "饮用后立刻恢复 6♥ 并刷新再生增益。",
      stats: [{ label: "治疗", value: "+6♥", color: "#5AF0A4" }],
      quantity: 2,
    },
  },
];

const INITIAL_EQUIP: EquipmentMap = {
  mainHand: {
    id: "eq-blade",
    name: "星辉阔剑",
    icon: "rpg_sword_diamond",
    rarity: "rare",
    category: "主手武器",
    stats: [
      { label: "攻击", value: "+18", color: "#FFAB40" },
      { label: "暴击", value: "+6%", color: "#FFD54F" },
    ],
  },
  offHand: {
    id: "eq-shield",
    name: "纹章鸢盾",
    icon: "rpg_shield_crest",
    rarity: "uncommon",
    category: "副手护盾",
    stats: [{ label: "护甲", value: "+12", color: "#90CAF9" }],
  },
  amulet: {
    id: "eq-amulet",
    name: "翡翠印戒",
    icon: "rpg_ring_emerald",
    rarity: "epic",
    category: "护符项链",
    stats: [
      { label: "魔力", value: "+40", color: "#C59BFF" },
      { label: "生命", value: "+35", color: "#5AF0A4" },
    ],
    enchanted: true,
  },
};

const PAPERDOLL_BACKPACK: InventoryItem[] = [
  {
    id: "bp-helm",
    name: "骑士头盔",
    icon: "rpg_helmet_knight",
    rarity: "epic",
    category: "头盔",
    stats: [
      { label: "护甲", value: "+16", color: "#90CAF9" },
      { label: "生命", value: "+40", color: "#5AF0A4" },
    ],
  },
  {
    id: "bp-chest",
    name: "精钢胸甲",
    icon: "rpg_chestplate_iron",
    rarity: "legendary",
    category: "胸甲",
    stats: [
      { label: "护甲", value: "+30", color: "#90CAF9" },
      { label: "生命", value: "+85", color: "#5AF0A4" },
    ],
    enchanted: true,
  },
  {
    id: "bp-legs",
    name: "苔石重甲腿",
    icon: "block_stone_brick",
    rarity: "rare",
    category: "护腿",
    stats: [{ label: "护甲", value: "+14", color: "#90CAF9" }],
  },
  {
    id: "bp-boots",
    name: "飞翼皮靴",
    icon: "rpg_boots_winged",
    rarity: "rare",
    category: "战靴",
    stats: [
      { label: "护甲", value: "+8", color: "#90CAF9" },
      { label: "速度", value: "+12%", color: "#6BFFEC" },
    ],
  },
  {
    id: "bp-ring",
    name: "紫晶法杖",
    icon: "rpg_staff_amethyst",
    rarity: "hidden",
    category: "戒指",
    stats: [
      { label: "暴击", value: "+14%", color: "#FFD54F" },
      { label: "攻击", value: "+10", color: "#FFAB40" },
    ],
    enchanted: true,
  },
];

const INITIAL_PRO_BAG: Array<InventoryItem | null> = [
  {
    id: "stack-diamond",
    name: "星辉棱镜钻",
    icon: "hud_diamond",
    rarity: "legendary",
    category: "矿材",
    description: "可与同 ID 物品拖拽合并，上限 64。",
    quantity: 12,
    maxStack: 64,
    enchanted: true,
  },
  {
    id: "stack-diamond",
    name: "星辉棱镜钻",
    icon: "hud_diamond",
    rarity: "legendary",
    category: "矿材",
    description: "试试把我拖到左边的钻石堆上自动合并！",
    quantity: 18,
    maxStack: 64,
    enchanted: true,
  },
  {
    id: "stack-potion",
    name: "红宝石生命药水",
    icon: "alchemy_potion_heal",
    rarity: "rare",
    category: "消耗品",
    description: "右键菜单可对半拆分或直接饮用。",
    quantity: 10,
    maxStack: 64,
  },
  {
    id: "stack-ginkgo",
    name: "精炼金锭",
    icon: "craft_ingot_gold",
    rarity: "uncommon",
    category: "材料",
    quantity: 24,
    maxStack: 64,
  },
  {
    id: "pro-sword",
    name: "钻石阔剑",
    icon: "rpg_sword_diamond",
    rarity: "epic",
    category: "武器",
    stats: [{ label: "攻击", value: "+36", color: "#FFAB40" }],
    durability: 0.78,
    quantity: 1,
    maxStack: 1,
    enchanted: true,
  },
  {
    id: "pro-shield",
    name: "纹章鸢盾",
    icon: "rpg_shield_crest",
    rarity: "rare",
    category: "护盾",
    stats: [{ label: "护甲", value: "+22", color: "#90CAF9" }],
    durability: 0.64,
    quantity: 1,
    maxStack: 1,
  },
  {
    id: "stack-sunrise",
    name: "晨光火种",
    icon: "sunrise",
    rarity: "common",
    category: "材料",
    quantity: 16,
    maxStack: 64,
  },
  null,
  null,
  {
    id: "stack-ginkgo",
    name: "琥珀金叶",
    icon: "golden_ginkgo",
    rarity: "uncommon",
    category: "材料",
    quantity: 8,
    maxStack: 64,
  },
  null,
  null,
];

/* ==========================================================================
   Sub-lab C: Dialogue, Skill Tree & Shop Data
   ========================================================================== */

const BRANCH_DIALOGUES: Array<{
  speaker: string;
  color: string;
  icon: "hud_diamond" | "compass" | "mystic_flower";
  text: Array<{ text: string; highlight?: boolean; color?: "gold" | "cyan" | "green" | "pink" | "purple" }>;
  choices: DialogueChoice[];
}> = [
  {
    speaker: "遗迹哨兵 · 洛林",
    color: "#FFD54F",
    icon: "compass",
    text: [
      { text: "深渊曜石守卫者刚在北面裂谷苏醒。你打算如何开启 " },
      { text: "封印之门", highlight: true, color: "gold" },
      { text: "？" },
    ],
    choices: [
      {
        id: "ch-direct",
        label: "亮出通行印记，直接前往首领房间",
        hotkey: 1,
        icon: "sword",
        badge: "推荐",
      },
      {
        id: "ch-supply",
        label: "询问附近是否有隐藏补给箱",
        hotkey: 2,
        icon: "map_scroll",
      },
      {
        id: "ch-persuade",
        label: "【威慑交涉】让哨兵直接移交秘银钥匙",
        hotkey: 3,
        icon: "lock",
        requirement: "魅力 ≥ 18（当前 12）",
        locked: true,
      },
    ],
  },
  {
    speaker: "遗迹哨兵 · 洛林",
    color: "#6BFFEC",
    icon: "hud_diamond",
    text: [
      { text: "东侧石桥下确实埋着一只 " },
      { text: "星辉补给匣", highlight: true, color: "cyan" },
      { text: "，里面备着两瓶冰晶治疗药水与几枚棱镜钻。小心巡逻石像！" },
    ],
    choices: [
      {
        id: "ch-back",
        label: "收下情报，返回主线对话",
        hotkey: 1,
        icon: "check",
      },
      {
        id: "ch-secret",
        label: "【秘境感知】追问紫金祭坛坐标",
        hotkey: 2,
        icon: "mystic_flower",
        requirement: "感知 ≥ 22",
        locked: true,
      },
      {
        id: "ch-leave",
        label: "出发讨伐深渊守卫者",
        hotkey: 3,
        icon: "sword",
      },
    ],
  },
];

const SKILL_NODES: SkillNode[] = [
  {
    id: "sk-core",
    name: "像素刃心",
    description: "夯实挥砍基础节奏，全面提升普通攻击与重斩威力。",
    icon: "sword",
    col: 1,
    row: 0,
    maxRank: 3,
    cost: 1,
    tier: "core",
    rarity: "uncommon",
    bonusStats: [{ label: "基础攻击", value: "+8 / 级", color: "#FFAB40" }],
  },
  {
    id: "sk-crit",
    name: "星辉暴击",
    description: "放大弱点打击收益，暴击斩击时触发额外金焰震波。",
    icon: "hud_star",
    col: 0,
    row: 1,
    requires: ["sk-core"],
    maxRank: 2,
    cost: 1,
    tier: "branch",
    rarity: "rare",
    bonusStats: [{ label: "暴击率", value: "+9% / 级", color: "#FFD54F" }],
  },
  {
    id: "sk-aegis",
    name: "曜石壁垒",
    description: "举盾格挡首领吐息时转化为金色吸收护盾。",
    icon: "shield",
    col: 2,
    row: 1,
    requires: ["sk-core"],
    maxRank: 2,
    cost: 1,
    tier: "branch",
    rarity: "rare",
    bonusStats: [{ label: "最大护甲", value: "+10 / 级", color: "#90CAF9" }],
  },
  {
    id: "sk-alchemy",
    name: "铁砧精通",
    description: "缩短合成准备时间，并在锻造时有概率额外产出药剂。",
    icon: "anvil",
    col: 0,
    row: 2,
    requires: ["sk-crit"],
    maxRank: 2,
    cost: 2,
    tier: "branch",
    rarity: "epic",
    bonusStats: [{ label: "额外产出", value: "+15% / 级", color: "#5AF0A4" }],
  },
  {
    id: "sk-capstone",
    name: "秘境双星斩",
    description: "终极天赋：同时点亮暴击与壁垒后激活，双倍伤害并恢复生命。",
    icon: "mystic_flower",
    col: 1,
    row: 2,
    requires: ["sk-crit", "sk-aegis"],
    maxRank: 1,
    cost: 2,
    tier: "capstone",
    rarity: "hidden",
    bonusStats: [
      { label: "终结伤害", value: "+65%", color: "#FF8AE2" },
      { label: "击中吸血", value: "+2♥", color: "#5AF0A4" },
    ],
  },
];

const SHOP_BUY_LISTINGS: ShopListing[] = [
  {
    id: "buy-potion",
    price: 45,
    currency: "coins",
    stock: 8,
    item: {
      id: "shop-potion",
      name: "冰晶治疗药水",
      icon: "potion_iced",
      rarity: "rare",
      category: "消耗品",
      stats: [{ label: "治疗", value: "+6♥", color: "#5AF0A4" }],
    },
  },
  {
    id: "buy-shield",
    price: 160,
    currency: "coins",
    discountPercent: 20,
    stock: 2,
    item: {
      id: "shop-shield",
      name: "守望者重盾",
      icon: "shield",
      rarity: "epic",
      category: "副手护盾",
      stats: [{ label: "护甲", value: "+24", color: "#90CAF9" }],
    },
  },
  {
    id: "buy-diamond-sword",
    price: 6,
    currency: "diamonds",
    stock: 1,
    item: {
      id: "shop-star-blade",
      name: "秘境棱镜圣剑",
      icon: "sword",
      rarity: "legendary",
      category: "主手武器",
      stats: [
        { label: "攻击", value: "+52", color: "#FFAB40" },
        { label: "暴击", value: "+18%", color: "#FFD54F" },
      ],
      enchanted: true,
    },
  },
];

const SHOP_SELL_LISTINGS: ShopListing[] = [
  {
    id: "sell-ginkgo",
    price: 18,
    currency: "coins",
    stock: 24,
    item: {
      id: "sell-ginkgo-item",
      name: "琥珀金叶",
      icon: "golden_ginkgo",
      rarity: "uncommon",
      category: "材料",
    },
  },
  {
    id: "sell-relic",
    price: 3,
    currency: "diamonds",
    stock: 3,
    item: {
      id: "sell-relic-item",
      name: "秘境紫金花",
      icon: "mystic_flower",
      rarity: "hidden",
      category: "珍稀信物",
      enchanted: true,
    },
  },
];

/* ==========================================================================
   Sub-lab D: Minimap, Chat, Save Slots Data
   ========================================================================== */

const MINIMAP_MARKERS: MinimapMarker[] = [
  { id: "m-boss", label: "深渊曜石守卫", kind: "boss", x: 18, z: -28 },
  { id: "m-quest", label: "星辉补给匣", kind: "quest", x: -26, z: -14 },
  { id: "m-ally", label: "队友 · 青禾", kind: "ally", x: 12, z: 16 },
  { id: "m-way", label: "回城石碑", kind: "waypoint", x: -18, z: 26 },
];

const CHAT_COMMANDS: ChatCommandDef[] = [
  { command: "/heal", description: "立即恢复 6♥ 生命值并播放治愈音效" },
  { command: "/drop", description: "模拟掉落一件稀有战利品链接到聊天框" },
  { command: "/help", description: "显示全部可用演示指令" },
];

const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: "msg-1",
    channel: "system",
    timestamp: "10:12",
    text: "欢迎进入 VoxelMC UI v2.0 实战联机演练服！输入 / 查看快捷指令。",
  },
  {
    id: "msg-2",
    channel: "party",
    sender: "青禾",
    senderColor: "#5AF0A4",
    timestamp: "10:13",
    text: "我刚在北侧裂谷开出一把 [星辉钻石剑]，属性超赞！",
    itemLinks: [
      {
        id: "link-star-sword",
        name: "星辉钻石剑",
        rarity: "legendary",
        category: "主手武器 · 传说",
        stats: [
          { label: "攻击", value: "+42", color: "#FFAB40" },
          { label: "暴击", value: "+15%", color: "#FFD54F" },
        ],
        description: "鼠标悬停即可查看经典 #100110 紫靛描边物品卡片。",
      },
    ],
  },
  {
    id: "msg-3",
    channel: "combat",
    sender: "战斗记录",
    senderColor: "#FF8A80",
    timestamp: "10:14",
    text: "你对 深渊曜石守卫者 造成了 340 点暴击伤害！",
  },
];

interface SaveSlotData {
  id: string;
  name: string;
  mode: GameModeId;
  biomeTheme: "dawn" | "spring" | "summer" | "autumn" | "hidden";
  level: number;
  playTimeLabel: string;
  lastPlayed: string;
  seed: string;
  isActive?: boolean;
}

const INITIAL_SAVE_SLOTS: SaveSlotData[] = [
  {
    id: "save-1",
    name: "晨光星轨 · 主世界",
    mode: "survival",
    biomeTheme: "spring",
    level: 28,
    playTimeLabel: "42h 18m",
    lastPlayed: "10 分钟前",
    seed: "884120953774",
    isActive: true,
  },
  {
    id: "save-2",
    name: "天青浮空工坊",
    mode: "creative",
    biomeTheme: "summer",
    level: 99,
    playTimeLabel: "16h 05m",
    lastPlayed: "昨天",
    seed: "VOXEL-MC-V2",
  },
  {
    id: "save-3",
    name: "秘境一命极限挑战",
    mode: "hardcore",
    biomeTheme: "hidden",
    level: 14,
    playTimeLabel: "05h 42m",
    lastPlayed: "3 天前",
    seed: "-7749102834",
  },
];

/* ==========================================================================
   Main Section Component
   ========================================================================== */

export const GameSystemsSection: React.FC = () => {
  const { playSound } = useMcUi();
  const { push } = usePixelToast();

  /* --- A. Boss Fight & Survival Combat Sandbox --- */
  const BOSS_MAX_HP = 2400;
  const BOSS_MAX_SHIELD = 450;
  const [bossHp, setBossHp] = useState(1920);
  const [bossShield, setBossShield] = useState(320);
  const [bossEnraged, setBossEnraged] = useState(false);

  const [playerHp, setPlayerHp] = useState(15);
  const [absorption, setAbsorption] = useState(4);
  const [vitalsVariant, setVitalsVariant] = useState<"hearts" | "bars">("hearts");
  const [combatEvents, setCombatEvents] = useState<CombatTextEvent[]>([]);
  const [, setEventSeq] = useState(0);

  const [statusEffects, setStatusEffects] = useState<StatusEffectItem[]>([
    {
      id: "eff-regen",
      name: "晨光再生",
      icon: "heart",
      kind: "buff",
      remainingSec: 18,
      durationSec: 20,
      stacks: 2,
      description: "每 2 秒缓慢回复生命值",
    },
    {
      id: "eff-might",
      name: "锋锐祝福",
      icon: "sword",
      kind: "buff",
      remainingSec: 12,
      durationSec: 15,
      stacks: 1,
      description: "攻击与暴击伤害提升 20%",
    },
    {
      id: "eff-burn",
      name: "曜石灼烧",
      icon: "warning",
      kind: "debuff",
      remainingSec: 7.5,
      durationSec: 10,
      stacks: 3,
      description: "持续受到来自首领吐息的余烬灼伤",
    },
  ]);

  // Tick status timers live
  useEffect(() => {
    const id = window.setInterval(() => {
      setStatusEffects((prev) =>
        prev.map((ef) => {
          if (ef.remainingSec === undefined || ef.durationSec === undefined) return ef;
          const next = ef.remainingSec - 0.25;
          return {
            ...ef,
            remainingSec: next <= 0 ? ef.durationSec : Number(next.toFixed(2)),
          };
        })
      );
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  const bossStatuses = useMemo<BossStatusBadge[]>(() => {
    const list: BossStatusBadge[] = [
      { id: "bs-armor", icon: "shield", label: "曜石护甲", kind: "buff" },
    ];
    if (bossEnraged) {
      list.push({ id: "bs-rage", icon: "sword", label: "狂暴增伤", kind: "debuff" });
    }
    return list;
  }, [bossEnraged]);

  const spawnCombatText = (text: string, kind: CombatTextEvent["kind"], xBase = 50) => {
    setEventSeq((prev) => {
      const nextId = prev + 1;
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const xPercent = Math.max(18, Math.min(82, xBase + ((nextId * 17) % 26) - 13));
      const yPercent = 42 + ((nextId * 11) % 18);
      setCombatEvents((list) => [
        ...list.filter((ev) => now - (ev.createdAtMs ?? now) < 1300),
        { id: nextId, text, kind, xPercent, yPercent, createdAtMs: now },
      ]);
      return nextId;
    });
  };

  const applyBossDamage = (amount: number, crit: boolean) => {
    let remaining = amount;
    if (bossShield > 0) {
      const absorbed = Math.min(bossShield, remaining);
      setBossShield((s) => Math.max(0, s - absorbed));
      remaining -= absorbed;
    }
    if (remaining > 0) {
      setBossHp((hp) => Math.max(0, hp - remaining));
    }
    playSound(crit ? "crit_slash" : "hit_impact", "sfx");
    spawnCombatText(crit ? `-${amount} CRIT!` : `-${amount}`, crit ? "crit" : "normal", crit ? 54 : 46);
  };

  const handleBossBreath = () => {
    const dmg = 6; // 3 hearts
    if (absorption > 0) {
      const absorbed = Math.min(absorption, dmg);
      setAbsorption((a) => Math.max(0, a - absorbed));
      const rem = dmg - absorbed;
      if (rem > 0) setPlayerHp((hp) => Math.max(0, hp - rem));
    } else {
      setPlayerHp((hp) => Math.max(0, hp - dmg));
    }
    spawnCombatText("-3♥", "normal", 28);
  };

  const handleDrinkHeal = () => {
    setPlayerHp((hp) => Math.min(20, hp + 12)); // +6 hearts
    setAbsorption((a) => Math.min(8, Math.max(a, 4)));
    spawnCombatText("+6♥", "heal", 30);
    setStatusEffects((prev) =>
      prev.map((ef) =>
        ef.id === "eff-regen" && ef.durationSec
          ? { ...ef, remainingSec: ef.durationSec }
          : ef
      )
    );
  };

  const handleResetCombat = () => {
    setBossHp(BOSS_MAX_HP);
    setBossShield(BOSS_MAX_SHIELD);
    setBossEnraged(false);
    setPlayerHp(18);
    setAbsorption(4);
    setCombatEvents([]);
    playSound("quest_pop");
  };

  /* --- B. Crafting, Paperdoll & Pro Bag --- */
  const [bagItems, setBagItems] = useState<Array<InventoryItem | null>>(() =>
    INITIAL_PRO_BAG.map((it) => (it ? { ...it } : null))
  );
  const [bagSelected, setBagSelected] = useState<number | null>(0);
  const [rightClickMode, setRightClickMode] = useState<"menu" | "split">("menu");
  const [ctxMenu, setCtxMenu] = useState<{
    open: boolean;
    x: number;
    y: number;
    slotIdx: number;
  }>({ open: false, x: 0, y: 0, slotIdx: -1 });

  const splitSlotAt = (idx: number) => {
    setBagItems((prev) => {
      const item = prev[idx];
      const qty = item?.quantity ?? 1;
      if (!item || qty < 2) {
        playSound("error_buzz");
        return prev;
      }
      const emptyIdx = prev.findIndex((s, i) => i !== idx && s === null);
      if (emptyIdx === -1) {
        playSound("error_buzz");
        push({
          variant: "standard",
          tone: "error",
          title: "背包已无空位",
          subtitle: "请先丢弃或合并一个槽位再拆分",
          durationMs: 2200,
        });
        return prev;
      }
      const splitQty = Math.ceil(qty / 2);
      const next = [...prev];
      next[idx] = { ...item, quantity: qty - splitQty };
      next[emptyIdx] = { ...item, quantity: splitQty };
      playSound("tick");
      return next;
    });
  };

  const ctxSlotItem = ctxMenu.slotIdx >= 0 ? bagItems[ctxMenu.slotIdx] : null;
  const contextMenuItems = useMemo<ContextMenuItem[]>(() => {
    if (!ctxSlotItem) return [];
    const qty = ctxSlotItem.quantity ?? 1;
    return [
      {
        id: "ctx-split",
        label: "对半拆分",
        icon: "split",
        hotkey: "RMB",
        disabled: qty < 2,
        onSelect: () => splitSlotAt(ctxMenu.slotIdx),
      },
      {
        id: "ctx-use",
        label: "使用 / 装备",
        icon: ctxSlotItem.category === "消耗品" ? "heart" : "sword",
        hotkey: "E",
        onSelect: () => {
          playSound("heal_chime", "sfx");
          push({
            variant: "stat_bonus",
            title: `已使用：${ctxSlotItem.name}`,
            statLabel: ctxSlotItem.category ?? "操作",
            statValue: "生效",
            durationMs: 2200,
            sound: false,
          });
        },
      },
      { id: "ctx-div", label: "", divider: true },
      {
        id: "ctx-trash",
        label: "丢弃物品",
        icon: "trash",
        danger: true,
        hotkey: "DEL",
        onSelect: () => {
          setBagItems((prev) => {
            const next = [...prev];
            next[ctxMenu.slotIdx] = null;
            return next;
          });
          push({
            variant: "standard",
            title: `已丢弃 ${ctxSlotItem.name}`,
            subtitle: `槽位 #${ctxMenu.slotIdx + 1} 已清空`,
            durationMs: 2000,
          });
        },
      },
    ];
  }, [ctxSlotItem, ctxMenu.slotIdx, playSound, push]);

  /* --- C. Dialogue, Skill Tree & Merchant Shop --- */
  const [branchIdx, setBranchIdx] = useState(0);
  const [branchReplay, setBranchReplay] = useState(0);
  const [wallet, setWallet] = useState<ShopWallet>({ coins: 460, diamonds: 14 });
  const activeBranch = BRANCH_DIALOGUES[branchIdx];

  /* --- D. Minimap, Chat, Save Slots, Keybinds & Stepper --- */
  const [headingDeg, setHeadingDeg] = useState(35);
  const [radarSweep, setRadarSweep] = useState(true);
  const [minimapShape, setMinimapShape] = useState<"octagon" | "square">("octagon");
  const [minimapZoom, setMinimapZoom] = useState(1);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES);
  const [saveSlots, setSaveSlots] = useState<SaveSlotData[]>(INITIAL_SAVE_SLOTS);
  const [activeSaveId, setActiveSaveId] = useState("save-1");

  const [attackKey, setAttackKey] = useState("J");
  const [skillKey, setSkillKey] = useState("K");
  const [renderDistance, setRenderDistance] = useState(16);

  const hasKeyConflict =
    attackKey !== "" &&
    skillKey !== "" &&
    attackKey.trim().toLowerCase() === skillKey.trim().toLowerCase();

  const handleChatSend = (text: string, channel: ChatMessage["channel"]) => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    const trimmed = text.trim();
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      channel: channel === "all" ? "party" : channel,
      sender: "冒险者",
      senderColor: "#6BFFEC",
      timestamp: nowTime,
      text: trimmed,
    };

    const extras: ChatMessage[] = [];
    if (trimmed.startsWith("/heal")) {
      setPlayerHp((hp) => Math.min(20, hp + 12));
      playSound("heal_chime", "sfx");
      extras.push({
        id: `sys-${Date.now() + 1}`,
        channel: "system",
        timestamp: nowTime,
        text: "指令生效：已为你恢复 +6♥ 生命值！",
      });
    } else if (trimmed.startsWith("/drop")) {
      playSound("loot_drop", "sfx");
      extras.push({
        id: `sys-${Date.now() + 1}`,
        channel: "system",
        timestamp: nowTime,
        text: "战利品广播：发现 [秘境紫金花]！悬停查看属性。",
        itemLinks: [
          {
            id: `drop-${Date.now()}`,
            name: "秘境紫金花",
            rarity: "hidden",
            category: "隐藏信物",
            description: "由 /drop 指令生成的实时可悬停稀有物品链接。",
            stats: [{ label: "边框速率", value: "4 fps", color: "#FF8AE2" }],
          },
        ],
      });
    } else if (trimmed.startsWith("/help")) {
      extras.push({
        id: `sys-${Date.now() + 1}`,
        channel: "system",
        timestamp: nowTime,
        text: "可用指令：/heal（回血 +6♥）、/drop（模拟掉落稀有物品链接）、/help（帮助）。",
      });
    }

    setChatMessages((prev) => [...prev, userMsg, ...extras]);
  };

  return (
    <div className="wb-stack" style={{ gap: 24 }}>
      <SectionHeader
        icon="sword"
        eyebrow="08 · GAME SYSTEMS SHOWCASE"
        title="实战游戏系统套件 — 可玩式 RPG 全套 UI"
        description="将 VoxelMC UI v2.0 新增的 14 个核心游戏系统组件串联成 4 大可交互沙盒：Boss 讨伐战斗、3×3 合成工坊与纸娃娃装备栏、分支剧情/天赋树/商人柜台，以及雷达小地图/联机聊天/存档与按键冲突检测。"
        badgeText="PLAYABLE · 4 SUB-LABS"
      />

      {/* =================================================================
          A. Boss 讨伐与生存战斗沙盒
         ================================================================= */}
      <PixelCardFrame
        mode={bossEnraged ? "hidden" : "gilded"}
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <div className="wb-row" style={{ gap: 8 }}>
              <PixelIcon name="sword" size={18} color="#FF8A80" />
              <span style={{ fontWeight: 900, fontSize: 13.5 }}>
                A. Boss 讨伐与生存战斗沙盒
              </span>
              <PixelBadge variant={bossHp <= 0 ? "success" : bossEnraged ? "hidden" : "danger"} size="sm">
                {bossHp <= 0 ? "已讨伐" : bossEnraged ? "狂暴阶段" : "激战中"}
              </PixelBadge>
            </div>
            <SegmentedControl<"hearts" | "bars">
              size="sm"
              accent="gold"
              value={vitalsVariant}
              onChange={setVitalsVariant}
              options={[
                { value: "hearts", label: "红心模式" },
                { value: "bars", label: "进度条模式" },
              ]}
            />
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 16 }}>
          {/* Boss HP wrapped in FloatingCombatText */}
          <div
            className="wb-preview-stage"
            style={{
              padding: "36px 20px 26px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 18,
            }}
          >
            <FloatingCombatText events={combatEvents} durationMs={1100} style={{ width: "100%", display: "flex", justifyContent: "center" }}>
              <BossHealthBar
                name="深渊曜石守卫者"
                subtitle="遗迹北裂谷 · 守门首领"
                level={45}
                hp={bossHp}
                maxHp={BOSS_MAX_HP}
                shield={bossShield}
                maxShield={BOSS_MAX_SHIELD}
                phases={3}
                enraged={bossEnraged}
                statuses={bossStatuses}
                enableAudio
              />
            </FloatingCombatText>

            {/* Player Survival Vitals + Status Effects */}
            <div
              style={{
                width: "100%",
                maxWidth: 720,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 14,
              }}
            >
              <SurvivalVitalsBar
                hp={playerHp}
                maxHp={20}
                absorption={absorption}
                armor={14}
                maxArmor={20}
                hunger={17}
                maxHunger={20}
                mana={68}
                maxMana={100}
                variant={vitalsVariant}
                enableAudio
              />
              <StatusEffectBar
                effects={statusEffects}
                onEffectClick={(ef) =>
                  push({
                    variant: ef.kind === "buff" ? "stat_bonus" : "standard",
                    title: `${ef.name}（${ef.kind === "buff" ? "增益" : "减益"}）`,
                    subtitle: ef.description,
                    durationMs: 2200,
                  })
                }
              />
            </div>
          </div>

          {/* Combat Action Controls */}
          <div className="wb-row" style={{ gap: 8 }}>
            <McStoneButton
              size="sm"
              variant="stone"
              leftIcon="sword"
              label="普攻 -95"
              onClick={() => applyBossDamage(95, false)}
            />
            <McStoneButton
              size="sm"
              variant="gold"
              leftIcon="sparkle"
              label="暴击重斩 -340 CRIT"
              onClick={() => applyBossDamage(340, true)}
            />
            <McStoneButton
              size="sm"
              variant="redstone"
              leftIcon="warning"
              label="Boss 吐息 -3♥"
              onClick={handleBossBreath}
            />
            <McStoneButton
              size="sm"
              variant="emerald"
              leftIcon="heart"
              label="饮用治疗药水 +6♥"
              onClick={handleDrinkHeal}
            />
            <McStoneButton
              size="sm"
              variant={bossEnraged ? "amethyst" : "plaque"}
              label={bossEnraged ? "关闭狂暴" : "开启狂暴"}
              onClick={() => {
                setBossEnraged((e) => !e);
                playSound(!bossEnraged ? "hidden_portal" : "tick");
              }}
            />
            <McStoneButton
              size="sm"
              variant="ghost"
              leftIcon="refresh"
              label="重置战斗"
              onClick={handleResetCombat}
            />
          </div>
        </div>
      </PixelCardFrame>

      {/* =================================================================
          B. 3×3 合成工坊、纸娃娃装备栏与高阶背包
         ================================================================= */}
      <div className="wb-stack" style={{ gap: 18 }}>
        <div className="wb-row" style={{ gap: 8 }}>
          <PixelIcon name="anvil" size={20} color="#FFD54F" />
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
            B. 3×3 合成工坊、纸娃娃装备栏与高阶背包
          </h2>
          <PixelBadge variant="legendary" size="sm" marquee={false}>
            拖拽 · 合并 · 拆分 · 右键菜单
          </PixelBadge>
        </div>

        <CraftingWorkbench
          recipes={CRAFT_RECIPES}
          ingredientsPalette={CRAFT_INGREDIENTS}
          initialGrid={[
            null, CRAFT_INGREDIENTS[0], null,
            null, CRAFT_INGREDIENTS[0], null,
            null, CRAFT_INGREDIENTS[1], null,
          ]}
          onCraft={(_recipe, out) => {
            push({
              variant: "reward_delta",
              title: `锻造完成：${out.name}`,
              rewardDelta: `+${out.quantity ?? 1} 入库`,
              durationMs: 2600,
              sound: false,
            });
          }}
        />

        <div className="wb-grid-2" style={{ alignItems: "start" }}>
          <EquipmentPaperdoll
            defaultEquipment={INITIAL_EQUIP}
            backpack={PAPERDOLL_BACKPACK}
            baseStats={{ attack: 24, defense: 18, hp: 160, crit: 12, mana: 80 }}
            characterName="星辉旅人"
            characterTitle="守夜锻造师"
            level={28}
          />

          <PixelCardFrame
            mode="standard"
            header={
              <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
                <span style={{ fontWeight: 800, fontSize: 13 }}>
                  高阶背包 · 拖拽合并 & 右键菜单
                </span>
                <div className="wb-row" style={{ gap: 6 }}>
                  <SegmentedControl<"menu" | "split">
                    size="sm"
                    accent="plaque"
                    value={rightClickMode}
                    onChange={setRightClickMode}
                    options={[
                      { value: "menu", label: "右键菜单" },
                      { value: "split", label: "右键直拆" },
                    ]}
                  />
                  <McStoneButton
                    size="sm"
                    variant="stone"
                    label="重置"
                    onClick={() => setBagItems(INITIAL_PRO_BAG.map((it) => (it ? { ...it } : null)))}
                  />
                </div>
              </div>
            }
            footer={
              <div style={{ fontSize: 11.5, color: "var(--mc-text-muted)" }}>
                把 #2 槽的 18 颗棱镜钻拖到 #1 槽可合并为 30 颗（maxStack=64）；
                {rightClickMode === "menu"
                  ? "右键任意物品可唤出 PixelContextMenu 执行拆分/使用/丢弃。"
                  : "右键任意数量 ≥2 的物品可直接对半拆分至空槽。"}
              </div>
            }
          >
            <div style={{ display: "flex", justifyContent: "center", overflowX: "auto" }}>
              <InventoryGrid
                items={bagItems}
                onItemsChange={setBagItems}
                mode="grid"
                columns={4}
                rows={3}
                slotSize={62}
                allowSwap
                allowDragDrop
                allowStackMerge
                allowRightClickSplit={rightClickMode === "split"}
                selectedIndex={bagSelected}
                onSelect={(idx) => setBagSelected(idx)}
                onSlotContextMenu={(idx, item, e) => {
                  if (rightClickMode !== "menu" || !item) return;
                  e.preventDefault();
                  setCtxMenu({ open: true, x: e.clientX, y: e.clientY, slotIdx: idx });
                }}
              />
            </div>
          </PixelCardFrame>
        </div>
      </div>

      {/* =================================================================
          C. RPG 分支剧情、天赋树与商人柜台
         ================================================================= */}
      <div className="wb-stack" style={{ gap: 18 }}>
        <div className="wb-row" style={{ gap: 8 }}>
          <PixelIcon name="map_scroll" size={20} color="#6BFFEC" />
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
            C. RPG 分支剧情、天赋树与商人柜台
          </h2>
        </div>

        <PixelCardFrame
          mode="standard"
          header={
            <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
              <span style={{ fontWeight: 800, fontSize: 13 }}>
                分支剧情对话框 · DialogueBalloon（含锁定属性检定震动）
              </span>
              <McStoneButton
                size="sm"
                variant="stone"
                leftIcon="refresh"
                label="重播打字机"
                onClick={() => setBranchReplay((k) => k + 1)}
              />
            </div>
          }
        >
          <DialogueBalloon
            speaker={activeBranch.speaker}
            speakerColor={activeBranch.color}
            portraitIcon={activeBranch.icon}
            portraitRarity={branchIdx === 0 ? "legendary" : "rare"}
            segments={activeBranch.text}
            speedCharsPerSec={42}
            replayKey={`${branchIdx}-${branchReplay}`}
            choices={activeBranch.choices}
            onChoiceSelect={(choice) => {
              if (choice.id === "ch-supply") {
                setBranchIdx(1);
                setBranchReplay((k) => k + 1);
              } else if (choice.id === "ch-back") {
                setBranchIdx(0);
                setBranchReplay((k) => k + 1);
              } else {
                push({
                  variant: "standard",
                  title: `已选择：${choice.label}`,
                  subtitle: "可继续在上方或下方体验战斗与交易系统",
                  durationMs: 2400,
                });
              }
            }}
          />
        </PixelCardFrame>

        <SkillTreePanel nodes={SKILL_NODES} defaultSkillPoints={6} />

        <MerchantShopPanel
          buyListings={SHOP_BUY_LISTINGS}
          sellListings={SHOP_SELL_LISTINGS}
          wallet={wallet}
          onWalletChange={setWallet}
          onBuy={(_listing, qty, total) => {
            push({
              variant: "reward_delta",
              title: "交易成功",
              rewardDelta: `购入 ×${qty} · 支出 ${total}`,
              durationMs: 2200,
              sound: false,
            });
          }}
        />
      </div>

      {/* =================================================================
          D. 体素雷达小地图、联机聊天与系统设置
         ================================================================= */}
      <div className="wb-stack" style={{ gap: 18 }}>
        <div className="wb-row" style={{ gap: 8 }}>
          <PixelIcon name="compass" size={20} color="#5AF0A4" />
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
            D. 体素雷达小地图、联机聊天与系统设置
          </h2>
        </div>

        <div className="wb-grid-2" style={{ alignItems: "start" }}>
          {/* Minimap */}
          <PixelCardFrame
            mode="standard"
            header={
              <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
                <span style={{ fontWeight: 800, fontSize: 13 }}>体素雷达小地图 · PixelMinimap</span>
                <SegmentedControl<"octagon" | "square">
                  size="sm"
                  accent="plaque"
                  value={minimapShape}
                  onChange={setMinimapShape}
                  options={[
                    { value: "octagon", label: "八角" },
                    { value: "square", label: "方框" },
                  ]}
                />
              </div>
            }
          >
            <div className="wb-stack" style={{ alignItems: "center", gap: 14 }}>
              <PixelMinimap
                playerX={124}
                playerY={68}
                playerZ={-48}
                playerHeadingDeg={headingDeg}
                biomeLabel="星辉针叶林"
                markers={MINIMAP_MARKERS}
                variant={minimapShape}
                showRadarSweep={radarSweep}
                zoom={minimapZoom}
                onZoomChange={setMinimapZoom}
                onMarkerClick={(m) =>
                  push({
                    variant: "standard",
                    title: `标记点：${m.label}`,
                    subtitle: `类型 ${m.kind} · 相对坐标 (${m.x}, ${m.z})`,
                    durationMs: 2200,
                  })
                }
              />
              <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
                <PixelSlider
                  label="朝向旋转 Heading"
                  min={0}
                  max={360}
                  step={5}
                  value={headingDeg}
                  onChange={setHeadingDeg}
                  unit="°"
                  accent="cyan"
                />
                <div className="wb-row" style={{ justifyContent: "center", gap: 8 }}>
                  <McStoneButton
                    size="sm"
                    variant={radarSweep ? "emerald" : "stone"}
                    label={radarSweep ? "雷达扫描：开" : "雷达扫描：关"}
                    onClick={() => {
                      setRadarSweep((r) => !r);
                      playSound(!radarSweep ? "toggle_on" : "toggle_off");
                    }}
                  />
                  <McStoneButton
                    size="sm"
                    variant="plaque"
                    label="重置视角"
                    onClick={() => {
                      setHeadingDeg(35);
                      setMinimapZoom(1);
                    }}
                  />
                </div>
              </div>
            </div>
          </PixelCardFrame>

          {/* Game Chat */}
          <GameChatBox
            messages={chatMessages}
            commands={CHAT_COMMANDS}
            onSendMessage={handleChatSend}
            maxHeight={300}
            title="联机频道通讯 · 支持 [物品链接] 与 / 指令"
            onItemLinkClick={(item) =>
              push({
                variant: item.rarity === "hidden" ? "hidden" : "standard",
                title: `查看物品：${item.name}`,
                subtitle: item.description ?? item.category,
                durationMs: 2400,
              })
            }
          />
        </div>

        {/* Save Slots Row */}
        <PixelCardFrame
          mode="standard"
          header={
            <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
              <span style={{ fontWeight: 800, fontSize: 13 }}>
                存档卡片 · SaveSlotCard（种子复制 & 二次确认删除）
              </span>
              {saveSlots.length < INITIAL_SAVE_SLOTS.length && (
                <McStoneButton
                  size="sm"
                  variant="emerald"
                  leftIcon="refresh"
                  label="恢复全部存档"
                  onClick={() => setSaveSlots(INITIAL_SAVE_SLOTS)}
                />
              )}
            </div>
          }
        >
          <div className="wb-grid-3">
            {saveSlots.map((slot) => (
              <SaveSlotCard
                key={slot.id}
                {...slot}
                isActive={activeSaveId === slot.id}
                onLoad={() => {
                  setActiveSaveId(slot.id);
                  push({
                    variant: "title",
                    title: `已载入：${slot.name}`,
                    subtitle: `模式 ${slot.mode} · Lv.${slot.level}`,
                    durationMs: 2400,
                  });
                }}
                onDelete={() => {
                  setSaveSlots((prev) => prev.filter((s) => s.id !== slot.id));
                  push({
                    variant: "standard",
                    title: `已删除存档：${slot.name}`,
                    subtitle: "点击右上角可恢复示例存档",
                    durationMs: 2400,
                  });
                }}
              />
            ))}
          </div>
        </PixelCardFrame>

        {/* KeybindRecorder + PixelNumberStepper */}
        <PixelCardFrame
          mode="standard"
          header={
            <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
              <span style={{ fontWeight: 800, fontSize: 13 }}>
                系统键位冲突检测与按住加速步进器
              </span>
              {hasKeyConflict ? (
                <PixelBadge variant="danger" size="sm" pulse>
                  按键冲突！
                </PixelBadge>
              ) : (
                <PixelBadge variant="success" size="sm">
                  键位无冲突
                </PixelBadge>
              )}
            </div>
          }
        >
          <div className="wb-grid-2" style={{ alignItems: "center" }}>
            <div className="wb-stack" style={{ gap: 12 }}>
              <KeybindRecorder
                label="普通攻击"
                description="点击后按下任意键位（设为相同键测试冲突告警）"
                value={attackKey}
                defaultValue="J"
                onChange={setAttackKey}
                conflictLabel={hasKeyConflict ? `与「重斩技能」重复 (${attackKey})` : undefined}
                allowUnbind
              />
              <KeybindRecorder
                label="重斩技能"
                description="支持组合键（如 Shift+K / Ctrl+Q）"
                value={skillKey}
                defaultValue="K"
                onChange={setSkillKey}
                conflictLabel={hasKeyConflict ? `与「普通攻击」重复 (${skillKey})` : undefined}
                allowUnbind
              />
            </div>

            <div className="wb-stack" style={{ gap: 12, alignItems: "flex-start" }}>
              <PixelNumberStepper
                label="视距渲染区块数（长按 +/- 自动加速步进）"
                value={renderDistance}
                onChange={setRenderDistance}
                min={2}
                max={32}
                step={1}
                unit=" 区块"
                showMinMax
              />
              <div style={{ fontSize: 12, color: "var(--mc-text-muted)", lineHeight: 1.5 }}>
                长按 320ms 后自动连发，间隔从 130ms 平滑加速至 55ms；聚焦后支持键盘方向键、Home / End。
              </div>
            </div>
          </div>
        </PixelCardFrame>
      </div>

      {/* Live PixelContextMenu */}
      <PixelContextMenu
        open={ctxMenu.open}
        x={ctxMenu.x}
        y={ctxMenu.y}
        onClose={() => setCtxMenu((prev) => ({ ...prev, open: false }))}
        title={ctxSlotItem ? ctxSlotItem.name : "槽位操作"}
        items={contextMenuItems}
      />
    </div>
  );
};
