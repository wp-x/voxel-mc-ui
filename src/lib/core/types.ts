import type { CSSProperties } from "react";

export type BiomeThemeId =
  | "dawn"
  | "spring"
  | "summer"
  | "autumn"
  | "hidden"
  | "parchment"
  | "sandstone";

export type RarityTier =
  | "common"
  | "uncommon"
  | "rare"
  | "epic"
  | "legendary"
  | "hidden";

export type HighlightColor = "gold" | "cyan" | "green" | "pink" | "purple";

export interface TextSegment {
  text: string;
  highlight?: boolean;
  color?: HighlightColor;
}

export type ControlSize = "sm" | "md" | "lg" | "xl";

export type SoundChannel = "ui" | "sfx";

export type SoundOverride = string | ((volume: number) => void);

export type CustomTokenOverrides = Record<string, string | undefined>;

export type SoundEffectId =
  | "hover"
  | "tick"
  | "click"
  | "toggle_on"
  | "toggle_off"
  | "quest_pop"
  | "achievement_chime"
  | "unlock_chord"
  | "hidden_portal"
  | "cloud_whoosh"
  | "timeline_step"
  | "loot_drop"
  | "error_buzz"
  // v2.0 Game combat & crafting SFX
  | "hit_impact"
  | "crit_slash"
  | "heal_chime"
  | "craft_anvil"
  | "coin_buy";

/**
 * Dual-mode motion contract:
 * - Omit `frame` in interactive React Web apps to run at live 60fps via rAF.
 * - Pass `frame` (e.g. Remotion `useCurrentFrame()`) for deterministic frame-accurate rendering.
 * - Pass `staticMode: true` to freeze motion at settled resting state.
 */
export interface MotionTimelineProps {
  frame?: number;
  fps?: number;
  staticMode?: boolean;
}

export type BuiltInPngIconName =
  // 16 UI icons
  | "badge_snowflake"
  | "badge_sun"
  | "hud_chat_duo"
  | "hud_coin"
  | "hud_diamond"
  | "hud_heart_person"
  | "hud_home"
  | "hud_idea_cheer"
  | "hud_miner_pickaxe"
  | "hud_star"
  | "map_backpack"
  | "map_chat"
  | "map_friends"
  | "map_scroll"
  | "padlock"
  | "pixel_cursor"
  // 12 generic item icons
  | "sunrise"
  | "sky_flight"
  | "potion_iced"
  | "morning_feast"
  | "harvest_basket"
  | "cat_shelter"
  | "high_five"
  | "stone_bridge"
  | "rain_umbrella"
  | "campfire_dance"
  | "golden_ginkgo"
  | "mystic_flower"
  // v3.5 Nano Banana 12×9 = 108 sprite icons
  | "rpg_sword_diamond"
  | "rpg_bow_oak"
  | "rpg_staff_amethyst"
  | "rpg_axe_battle"
  | "rpg_shield_crest"
  | "rpg_helmet_knight"
  | "rpg_chestplate_iron"
  | "rpg_boots_winged"
  | "rpg_ring_emerald"
  | "craft_pickaxe_gold"
  | "craft_shovel_iron"
  | "craft_hammer_smith"
  | "craft_anvil_iron"
  | "craft_ingot_gold"
  | "craft_ingot_iron"
  | "craft_emerald_gem"
  | "craft_redstone_dust"
  | "craft_coal_ore"
  | "alchemy_potion_heal"
  | "alchemy_potion_mana"
  | "alchemy_potion_stamina"
  | "alchemy_elixir_gold"
  | "alchemy_tome_enchanted"
  | "alchemy_rune_stone"
  | "alchemy_orb_ender"
  | "alchemy_crystal_cluster"
  | "alchemy_cauldron_brew"
  | "block_grass_cube"
  | "block_stone_brick"
  | "block_oak_log"
  | "block_crafting_table"
  | "block_furnace_lit"
  | "block_chest_wood"
  | "block_diamond_ore"
  | "block_gold_block"
  | "block_tnt_crate"
  | "food_apple_golden"
  | "food_bread_loaf"
  | "food_steak_roasted"
  | "food_cake_berry"
  | "food_carrot_golden"
  | "food_mushroom_red"
  | "food_wheat_sheaf"
  | "food_fish_salmon"
  | "food_honey_jar"
  | "world_compass_gold"
  | "world_lantern_iron"
  | "world_torch_flame"
  | "world_treasure_map"
  | "world_portal_gate"
  | "world_campfire_cozy"
  | "world_signpost_wood"
  | "world_key_dungeon"
  | "world_tent_camp"
  | "badge_trophy_gold"
  | "badge_crown_royal"
  | "badge_medal_valor"
  | "badge_buff_strength"
  | "badge_buff_haste"
  | "badge_buff_regen"
  | "badge_buff_ward"
  | "badge_debuff_poison"
  | "badge_flame_streak"
  | "web_quill_ink"
  | "web_book_open"
  | "web_notebook_bookmark"
  | "web_newspaper_press"
  | "web_rss_beacon"
  | "web_tag_label"
  | "web_hourglass_sand"
  | "web_calendar_page"
  | "web_megaphone_news"
  | "dev_terminal_window"
  | "dev_cpu_chip"
  | "dev_git_branch"
  | "dev_database_stack"
  | "dev_package_crate"
  | "dev_bug_beetle"
  | "dev_puzzle_plugin"
  | "dev_rocket_launch"
  | "dev_ai_spark_core"
  | "site_globe_network"
  | "site_bolt_fast"
  | "site_shield_verified"
  | "site_chart_growth"
  | "site_mail_letter"
  | "site_bell_alert"
  | "site_palette_theme"
  | "site_gear_settings"
  | "site_gift_box"
  | "avatar_knight"
  | "avatar_mage"
  | "avatar_scholar"
  | "avatar_ranger"
  | "avatar_alchemist"
  | "avatar_fox"
  | "avatar_owl"
  | "avatar_slime"
  | "avatar_golem"
  | "social_coffee_mug"
  | "social_heart_like"
  | "social_comment_scroll"
  | "social_camera_pixel"
  | "social_music_disc"
  | "social_video_clapper"
  | "social_plant_sprout"
  | "social_link_chain"
  | "social_compass_star";

export type BuiltInSvgIconName =
  | "check"
  | "close"
  | "chevron-down"
  | "chevron-right"
  | "chevron-left"
  | "search"
  | "copy"
  | "volume-on"
  | "volume-off"
  | "sparkle"
  | "warning"
  | "info"
  | "danger"
  | "play"
  | "refresh"
  | "plus"
  // v2.0 Game vector glyphs (16)
  | "heart"
  | "heart-half"
  | "heart-empty"
  | "shield"
  | "hunger"
  | "mana"
  | "sword"
  | "anvil"
  | "coin"
  | "compass"
  | "chat"
  | "key"
  | "minus"
  | "lock"
  | "trash"
  | "split"
  // v3.5 Web / Blog / Dev SVG glyphs (16)
  | "sun"
  | "moon"
  | "rss"
  | "github"
  | "globe"
  | "terminal"
  | "code"
  | "calendar"
  | "clock"
  | "tag"
  | "bookmark"
  | "share"
  | "external"
  | "mail"
  | "folder"
  | "file";

export type IconCategoryId =
  | "ui"
  | "rpg"
  | "craft"
  | "alchemy"
  | "blocks"
  | "food"
  | "world"
  | "badges"
  | "web"
  | "dev"
  | "site"
  | "avatars"
  | "social"
  | "scenes"
  | "svg";

export type BuiltInSpriteAtlasId =
  | "rpg"
  | "craft"
  | "alchemy"
  | "blocks"
  | "food"
  | "world"
  | "badges"
  | "web"
  | "dev"
  | "site"
  | "avatars"
  | "social";

export type BuiltInIllustrationName =
  | "hero_voxel_workshop"
  | "banner_scholar_library"
  | "banner_digital_garden"
  | "banner_boss_sanctum"
  | "emblem_guild_crest"
  | "scene_empty_garden"
  | "scene_404_lost_map"
  | "scene_crafting_forge";

export type BuiltInIconName = BuiltInPngIconName | BuiltInSvgIconName;

/** Accepts any built-in icon with autocomplete, or any registered custom icon key / URL. */
export type CustomIconName = BuiltInIconName | (string & {});

export type SurfaceMode = "standard" | "hidden" | "gilded" | "emerald" | "redstone";

export type SeasonalFrameTheme = "spring" | "summer" | "autumn" | "winter" | "vector";

export interface McBaseProps {
  className?: string;
  style?: CSSProperties;
}

export interface SpringConfig {
  damping?: number;
  stiffness?: number;
  mass?: number;
}
