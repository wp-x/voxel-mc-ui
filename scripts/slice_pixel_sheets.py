#!/usr/bin/env python3
"""Slice Nano Banana 3x3 pixel-art sprite sheets and alpha-matte HD vignettes/banners.

Usage:
  python3 scripts/slice_pixel_sheets.py --manifest /path/to/manifest.json --qa-dir /path/to/scratch

Manifest JSON format:
{
  "sheets": {
    "rpg": "/abs/path/to/sheet_01_rpg.png",
    "craft": "/abs/path/to/sheet_02_craft.png",
    ...
  },
  "banners": {
    "hero_voxel_workshop": "/abs/path/to/hero_voxel_workshop.png",
    ...
  },
  "vignettes": {
    "emblem_guild_crest": "/abs/path/to/emblem_guild_crest.png",
    ...
  }
}
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_ASSETS = ROOT / "public" / "assets"
ICONS_DIR = PUBLIC_ASSETS / "icons"
ATLASES_DIR = PUBLIC_ASSETS / "atlases"
ILLUSTRATIONS_DIR = PUBLIC_ASSETS / "illustrations"

SHEET_ICON_MAP: Dict[str, List[str]] = {
    "rpg": [
        "rpg_sword_diamond",
        "rpg_bow_oak",
        "rpg_staff_amethyst",
        "rpg_axe_battle",
        "rpg_shield_crest",
        "rpg_helmet_knight",
        "rpg_chestplate_iron",
        "rpg_boots_winged",
        "rpg_ring_emerald",
    ],
    "craft": [
        "craft_pickaxe_gold",
        "craft_shovel_iron",
        "craft_hammer_smith",
        "craft_anvil_iron",
        "craft_ingot_gold",
        "craft_ingot_iron",
        "craft_emerald_gem",
        "craft_redstone_dust",
        "craft_coal_ore",
    ],
    "alchemy": [
        "alchemy_potion_heal",
        "alchemy_potion_mana",
        "alchemy_potion_stamina",
        "alchemy_elixir_gold",
        "alchemy_tome_enchanted",
        "alchemy_rune_stone",
        "alchemy_orb_ender",
        "alchemy_crystal_cluster",
        "alchemy_cauldron_brew",
    ],
    "blocks": [
        "block_grass_cube",
        "block_stone_brick",
        "block_oak_log",
        "block_crafting_table",
        "block_furnace_lit",
        "block_chest_wood",
        "block_diamond_ore",
        "block_gold_block",
        "block_tnt_crate",
    ],
    "food": [
        "food_apple_golden",
        "food_bread_loaf",
        "food_steak_roasted",
        "food_cake_berry",
        "food_carrot_golden",
        "food_mushroom_red",
        "food_wheat_sheaf",
        "food_fish_salmon",
        "food_honey_jar",
    ],
    "world": [
        "world_compass_gold",
        "world_lantern_iron",
        "world_torch_flame",
        "world_treasure_map",
        "world_portal_gate",
        "world_campfire_cozy",
        "world_signpost_wood",
        "world_key_dungeon",
        "world_tent_camp",
    ],
    "badges": [
        "badge_trophy_gold",
        "badge_crown_royal",
        "badge_medal_valor",
        "badge_buff_strength",
        "badge_buff_haste",
        "badge_buff_regen",
        "badge_buff_ward",
        "badge_debuff_poison",
        "badge_flame_streak",
    ],
    "web": [
        "web_quill_ink",
        "web_book_open",
        "web_notebook_bookmark",
        "web_newspaper_press",
        "web_rss_beacon",
        "web_tag_label",
        "web_hourglass_sand",
        "web_calendar_page",
        "web_megaphone_news",
    ],
    "dev": [
        "dev_terminal_window",
        "dev_cpu_chip",
        "dev_git_branch",
        "dev_database_stack",
        "dev_package_crate",
        "dev_bug_beetle",
        "dev_puzzle_plugin",
        "dev_rocket_launch",
        "dev_ai_spark_core",
    ],
    "site": [
        "site_globe_network",
        "site_bolt_fast",
        "site_shield_verified",
        "site_chart_growth",
        "site_mail_letter",
        "site_bell_alert",
        "site_palette_theme",
        "site_gear_settings",
        "site_gift_box",
    ],
    "avatars": [
        "avatar_knight",
        "avatar_mage",
        "avatar_scholar",
        "avatar_ranger",
        "avatar_alchemist",
        "avatar_fox",
        "avatar_owl",
        "avatar_slime",
        "avatar_golem",
    ],
    "social": [
        "social_coffee_mug",
        "social_heart_like",
        "social_comment_scroll",
        "social_camera_pixel",
        "social_music_disc",
        "social_video_clapper",
        "social_plant_sprout",
        "social_link_chain",
        "social_compass_star",
    ],
    # v4.1 — 9 new high-craft i2i Flash 3x3 sprite sheets (81 icons)
    "ai_models": [
        "ai_claude",
        "ai_deepseek",
        "ai_openai",
        "ai_gemini",
        "ai_grok",
        "ai_qwen",
        "ai_kimi",
        "ai_doubao",
        "ai_meta",
    ],
    "ai_tools": [
        "tool_cursor",
        "tool_copilot",
        "tool_midjourney",
        "tool_vscode",
        "tool_ollama",
        "tool_n8n",
        "tool_dify",
        "tool_huggingface",
        "tool_comfyui",
    ],
    "ai_ecosystem": [
        "eco_perplexity",
        "eco_coze",
        "eco_mcp",
        "eco_obsidian",
        "eco_notion",
        "eco_docker",
        "eco_jimeng",
        "eco_kling",
        "eco_claudecode",
    ],
    "ai_platforms": [
        "plat_zhipu",
        "plat_minimax",
        "plat_github",
        "plat_manus",
        "plat_windsurf",
        "plat_suno",
        "plat_runway",
        "plat_vidu",
        "plat_langchain",
    ],
    "ai_concepts": [
        "concept_neural_net",
        "concept_gpu_card",
        "concept_vram_wall",
        "concept_token_cubes",
        "concept_vector_space",
        "concept_agent_brain",
        "concept_mcp_plug",
        "concept_context_window",
        "concept_model_weights",
    ],
    "science_tech": [
        "sci_wafer_die",
        "sci_atom_quantum",
        "sci_energy_funnel",
        "sci_cooling_fan",
        "sci_fiber_optic",
        "sci_oscilloscope",
        "sci_prism_light",
        "sci_microscope",
        "sci_battery_cell",
    ],
    "business_insight": [
        "biz_flywheel",
        "biz_moat_castle",
        "biz_candlestick",
        "biz_balance_scale",
        "biz_dossier_folder",
        "biz_wax_seal",
        "biz_magnifier_clue",
        "biz_pyramid_tier",
        "biz_money_vault",
    ],
    "creator_video": [
        "vid_microphone",
        "vid_timeline_cut",
        "vid_ab_slider",
        "vid_alert_siren",
        "vid_target_bullseye",
        "vid_mindmap_tree",
        "vid_stopwatch",
        "vid_checklist_board",
        "vid_bomb_pitfall",
    ],
    "history_world": [
        "hist_pillar_temple",
        "hist_ancient_scroll",
        "hist_pocket_watch",
        "hist_chess_king",
        "hist_sailing_ship",
        "hist_lighthouse",
        "hist_chronicle_book",
        "hist_monument_arch",
        "hist_bridge_link",
    ],
    # v4.2 — 6 additional gap-filling i2i Flash 3x3 sprite sheets (54 icons)
    "dev_languages": [
        "lang_python",
        "lang_typescript",
        "lang_javascript",
        "lang_rust",
        "lang_go",
        "lang_react",
        "lang_nextjs",
        "lang_vue",
        "lang_tailwind",
    ],
    "cloud_infra": [
        "infra_postgresql",
        "infra_kubernetes",
        "infra_redis",
        "infra_supabase",
        "infra_vercel",
        "infra_cloudflare",
        "infra_aws",
        "infra_linux",
        "infra_nodejs",
    ],
    "creator_apps": [
        "app_figma",
        "app_raycast",
        "app_ffmpeg",
        "app_remotion",
        "app_capcut",
        "app_blender",
        "app_obs",
        "app_linear",
        "app_slack",
    ],
    "os_hardware": [
        "hw_nvidia",
        "hw_apple",
        "hw_windows",
        "hw_android",
        "hw_chrome",
        "hw_amd",
        "hw_intel",
        "hw_raspberrypi",
        "hw_tailscale",
    ],
    "oss_engines": [
        "oss_vite",
        "oss_vitest",
        "oss_bun",
        "oss_tauri",
        "oss_electron",
        "oss_godot",
        "oss_unity",
        "oss_unreal",
        "oss_openrouter",
    ],
    "explainer_metaphors": [
        "exp_dna_helix",
        "exp_planet_ring",
        "exp_robot_arm",
        "exp_firewall_shield",
        "exp_magnet_growth",
        "exp_iceberg_depth",
        "exp_domino_chain",
        "exp_filter_sieve",
        "exp_trophy_podium",
    ],
}

PRESERVE_WHITE_ICONS = {
    "avatar_owl",
    "food_cake_berry",
    "ai_deepseek",
    "tool_ollama",
    "tool_midjourney",
    "eco_notion",
    "eco_claudecode",
    "plat_github",
    "plat_manus",
    "concept_vector_space",
    "sci_prism_light",
    "vid_target_bullseye",
    "vid_stopwatch",
    "vid_checklist_board",
    "hist_pillar_temple",
    "hist_pocket_watch",
    "hist_chess_king",
    "hist_lighthouse",
    "hist_chronicle_book",
    # v4.2 white/cream-body protection
    "lang_python",
    "lang_typescript",
    "lang_go",
    "lang_nextjs",
    "infra_postgresql",
    "infra_kubernetes",
    "infra_redis",
    "infra_cloudflare",
    "infra_aws",
    "infra_linux",
    "app_remotion",
    "app_obs",
    "hw_nvidia",
    "hw_apple",
    "hw_chrome",
    "oss_bun",
    "oss_godot",
    "oss_unreal",
    "exp_iceberg_depth",
    "exp_domino_chain",
}

KEEP_DISCONNECTED_PARTS_ICONS = {
    "ai_qwen",
    "ai_kimi",
    "tool_dify",
    "plat_zhipu",
    "plat_minimax",
    "plat_langchain",
    "sci_fiber_optic",
    "vid_alert_siren",
    "vid_bomb_pitfall",
    "hist_lighthouse",
    # v4.2 multi-part protection
    "lang_tailwind",
    "infra_aws",
    "app_raycast",
    "app_linear",
    "app_slack",
    "hw_windows",
    "hw_amd",
    "hw_intel",
    "hw_tailscale",
    "oss_vitest",
    "oss_tauri",
    "oss_electron",
    "oss_unity",
    "exp_planet_ring",
    "exp_magnet_growth",
    "exp_domino_chain",
    "exp_filter_sieve",
}

FORCE_HOLE_KNOCKOUT_ICONS = {
    "ai_doubao",
    "ai_meta",
    "tool_n8n",
    "eco_kling",
    "concept_neural_net",
    "biz_balance_scale",
    "hist_bridge_link",
    # v4.2 enclosed transparent holes
    "lang_rust",
    "lang_react",
    "app_capcut",
    "app_blender",
    "hw_tailscale",
    "oss_electron",
    "oss_openrouter",
    "exp_dna_helix",
    "exp_planet_ring",
}

STRUCTURE_8 = np.ones((3, 3), dtype=bool)
STRUCTURE_4 = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=bool)


def sample_border_bg_color(rgb: np.ndarray) -> np.ndarray:
    h, w, _ = rgb.shape
    pad = max(4, min(h, w) // 48)
    strips = [
        rgb[:pad, :, :].reshape(-1, 3),
        rgb[-pad:, :, :].reshape(-1, 3),
        rgb[:, :pad, :].reshape(-1, 3),
        rgb[:, -pad:, :].reshape(-1, 3),
    ]
    border = np.concatenate(strips, axis=0).astype(np.float32)
    bright = border[border.min(axis=1) > 205]
    if bright.shape[0] < 32:
        return np.array([255.0, 255.0, 255.0], dtype=np.float32)
    return np.median(bright, axis=0)


def clear_accidental_grid_lines(rgb: np.ndarray, bg_c: np.ndarray) -> np.ndarray:
    """Erase thin accidental divider lines (>78% foreground span) near 0, 1/3, 2/3, 1."""
    out = rgb.copy()
    h, w, _ = out.shape
    diff = np.max(np.abs(out.astype(np.float32) - bg_c[None, None, :]), axis=2)
    fg = diff > 28

    def bands(size: int) -> List[Tuple[int, int]]:
        span = max(6, int(size * 0.035))
        return [
            (0, span),
            (max(0, size // 3 - span), min(size, size // 3 + span)),
            (max(0, (2 * size) // 3 - span), min(size, (2 * size) // 3 + span)),
            (max(0, size - span), size),
        ]

    bg_u8 = np.clip(np.round(bg_c), 0, 255).astype(np.uint8)
    for y0, y1 in bands(h):
        row_ratio = fg[y0:y1, :].mean(axis=1)
        for i, r in enumerate(row_ratio):
            if r > 0.78:
                out[y0 + i, :, :] = bg_u8
    for x0, x1 in bands(w):
        col_ratio = fg[:, x0:x1].mean(axis=0)
        for i, r in enumerate(col_ratio):
            if r > 0.78:
                out[:, x0 + i, :] = bg_u8
    return out


def find_valley(projection: np.ndarray, approx: int, radius: int) -> int:
    n = len(projection)
    lo = max(0, approx - radius)
    hi = min(n, approx + radius + 1)
    window = projection[lo:hi].astype(np.float64)
    if window.size == 0:
        return approx
    # Smooth slightly to pick the center of the widest whitespace valley
    kernel = np.ones(min(9, max(3, window.size // 4)), dtype=np.float64)
    smoothed = np.convolve(window, kernel / kernel.sum(), mode="same")
    min_val = smoothed.min()
    candidates = np.where(smoothed <= min_val + 1e-6)[0]
    return lo + int(round(candidates.mean()))


def split_3x3_cells(rgb: np.ndarray, bg_c: np.ndarray) -> List[Tuple[int, int, np.ndarray]]:
    h, w, _ = rgb.shape
    diff = np.max(np.abs(rgb.astype(np.float32) - bg_c[None, None, :]), axis=2)
    fg = (diff > 30) & (rgb.min(axis=2) < 238)

    col_proj = fg.sum(axis=0)
    row_proj = fg.sum(axis=1)
    rad_x = int(w * 0.065)
    rad_y = int(h * 0.065)

    xs = [0, find_valley(col_proj, w // 3, rad_x), find_valley(col_proj, (2 * w) // 3, rad_x), w]
    ys = [0, find_valley(row_proj, h // 3, rad_y), find_valley(row_proj, (2 * h) // 3, rad_y), h]

    cells: List[Tuple[int, int, np.ndarray]] = []
    for r in range(3):
        for c in range(3):
            crop = rgb[ys[r] : ys[r + 1], xs[c] : xs[c + 1], :].copy()
            # Ensure a tiny clean white border around each cell for flood-fill seeding
            pad = 2
            padded = np.full((crop.shape[0] + pad * 2, crop.shape[1] + pad * 2, 3), 255, dtype=np.uint8)
            padded[pad:-pad, pad:-pad, :] = crop
            cells.append((r, c, padded))
    return cells


def matte_white_background(
    rgb: np.ndarray,
    is_vignette: bool = False,
    allow_hole_knockout: bool = True,
    four_connected: bool = False,
    prune_specks: bool = True,
    force_hole_knockout: bool = False,
) -> Tuple[np.ndarray, Dict[str, float]]:
    """Remove exterior white background via 8-connected flood-fill, knock out
    enclosed white holes surrounded by dark outline, prune corner specks, and
    un-premultiply edge fringes."""
    h, w, _ = rgb.shape
    bg_c = sample_border_bg_color(rgb)
    f_rgb = rgb.astype(np.float32)

    max_diff = np.max(np.abs(f_rgb - bg_c[None, None, :]), axis=2)
    min_rgb = f_rgb.min(axis=2)
    bg_candidate = (max_diff < 36.0) & (min_rgb > 200.0)

    # Flood-fill from outer border pixels (use 4-connectivity for icons with 1px diagonal corner outlines)
    conn = STRUCTURE_4 if four_connected else STRUCTURE_8
    labeled_bg, num_bg = ndimage.label(bg_candidate, structure=conn)
    border_labels = set(np.unique(labeled_bg[0, :]).tolist())
    border_labels.update(np.unique(labeled_bg[-1, :]).tolist())
    border_labels.update(np.unique(labeled_bg[:, 0]).tolist())
    border_labels.update(np.unique(labeled_bg[:, -1]).tolist())
    border_labels.discard(0)

    ext_bg = np.isin(labeled_bg, list(border_labels)) if border_labels else np.zeros((h, w), dtype=bool)

    # Enclosed white-hole knockout (mug handles, rings, bowstring gaps, chain links, colored logo loops)
    luma = 0.299 * f_rgb[:, :, 0] + 0.587 * f_rgb[:, :, 1] + 0.114 * f_rgb[:, :, 2]
    dark_outline = luma < 105.0
    if force_hole_knockout:
        pure_white_interior = (~ext_bg) & (max_diff < 26.0) & (min_rgb > 224.0)
    else:
        pure_white_interior = (~ext_bg) & (max_diff < 16.0) & (min_rgb > 234.0)
    hole_labels, num_holes = ndimage.label(pure_white_interior, structure=STRUCTURE_8)
    knocked_holes = 0
    min_hole_area = 90 if is_vignette else (18 if force_hole_knockout else 42)
    if num_holes > 0 and not is_vignette and allow_hole_knockout:
        counts = np.bincount(hole_labels.ravel())
        for lbl in range(1, num_holes + 1):
            area = int(counts[lbl])
            if area < min_hole_area:
                continue
            comp = hole_labels == lbl
            if force_hole_knockout:
                ext_bg |= comp
                knocked_holes += 1
                continue
            ring = ndimage.binary_dilation(comp, iterations=2) & (~comp)
            ring_total = int(ring.sum())
            if ring_total == 0:
                continue
            dark_ratio = float((dark_outline & ring).sum()) / float(ring_total)
            # Only punch out enclosed regions tightly bounded by dark pixel silhouette
            if dark_ratio > 0.55:
                ext_bg |= comp
                knocked_holes += 1

    fg_mask = ~ext_bg

    # Prune tiny disconnected corner specks far from the main sprite mass
    fg_labeled, num_fg = ndimage.label(fg_mask, structure=STRUCTURE_8)
    if prune_specks and num_fg > 1:
        fg_counts = np.bincount(fg_labeled.ravel())
        fg_counts[0] = 0
        main_lbl = int(np.argmax(fg_counts))
        main_area = int(fg_counts[main_lbl])
        main_mask = fg_labeled == main_lbl
        dist_from_main = ndimage.distance_transform_edt(~main_mask)
        min_speck_area = max(20, int(0.004 * main_area))
        keep_dist = 24.0 if is_vignette else 16.0
        for lbl in range(1, num_fg + 1):
            if lbl == main_lbl:
                continue
            area = int(fg_counts[lbl])
            if area < min_speck_area:
                comp = fg_labeled == lbl
                if float(dist_from_main[comp].min()) > keep_dist:
                    fg_mask[comp] = False
                    ext_bg[comp] = True

    # Smooth 1-2px outer anti-alias edge & un-premultiply RGB to kill white halos
    alpha = np.where(fg_mask, 1.0, 0.0).astype(np.float32)
    out_rgb = f_rgb.copy()

    edge_zone = fg_mask & ndimage.binary_dilation(ext_bg, iterations=2)
    dist_vec = np.linalg.norm(f_rgb - bg_c[None, None, :], axis=2)
    if edge_zone.any():
        soft_a = np.clip((dist_vec - 18.0) / 118.0, 0.0, 1.0)
        # Keep truly dark outline pixels fully opaque
        is_bright_fringe = edge_zone & (luma > 135.0) & (dist_vec < 150.0)
        alpha[is_bright_fringe] = np.minimum(alpha[is_bright_fringe], soft_a[is_bright_fringe])

        # Un-premultiply RGB for semi-transparent edge pixels
        semi = is_bright_fringe & (alpha > 0.03) & (alpha < 0.995)
        if semi.any():
            a_col = np.maximum(alpha[semi], 0.12)[:, None]
            unprem = (out_rgb[semi] - (1.0 - alpha[semi])[:, None] * bg_c[None, :]) / a_col
            out_rgb[semi] = np.clip(unprem, 0.0, 255.0)

        # Clean fully transparent pixels to black RGB to prevent mip bleed
        zero_a = alpha <= 0.02
        alpha[zero_a] = 0.0
        out_rgb[zero_a] = 0.0

    rgba = np.dstack([
        np.clip(np.round(out_rgb), 0, 255).astype(np.uint8),
        np.clip(np.round(alpha * 255.0), 0, 255).astype(np.uint8),
    ])

    stats = {
        "fg_ratio": float((alpha > 0.1).mean()),
        "holes_knocked": float(knocked_holes),
    }
    return rgba, stats


def premultiplied_resize_center(
    rgba: np.ndarray,
    canvas_size: int,
    max_span: int,
) -> Image.Image:
    a = rgba[:, :, 3]
    ys, xs = np.where(a > 20)
    if xs.size == 0 or ys.size == 0:
        return Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))

    crop = rgba[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1, :].astype(np.float32)
    ch, cw, _ = crop.shape
    scale = float(max_span) / float(max(cw, ch))
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))

    # Premultiply before BOX downsample to eliminate dark/white edge seams
    alpha_norm = crop[:, :, 3:4] / 255.0
    prem = np.concatenate([crop[:, :, :3] * alpha_norm, crop[:, :, 3:4]], axis=2)
    prem_img = Image.fromarray(np.clip(np.round(prem), 0, 255).astype(np.uint8), mode="RGBA")
    resized = np.array(prem_img.resize((nw, nh), resample=Image.Resampling.BOX), dtype=np.float32)

    ra = resized[:, :, 3:4] / 255.0
    out_rgb = np.zeros_like(resized[:, :, :3])
    nz = ra[:, :, 0] > 0.004
    out_rgb[nz] = np.clip(resized[:, :, :3][nz] / ra[nz], 0.0, 255.0)
    out_rgba = np.concatenate([out_rgb, resized[:, :, 3:4]], axis=2)
    sprite = Image.fromarray(np.clip(np.round(out_rgba), 0, 255).astype(np.uint8), mode="RGBA")

    canvas = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    px = (canvas_size - nw) // 2
    py = (canvas_size - nh) // 2
    canvas.paste(sprite, (px, py), sprite)
    return canvas


def process_banner(src_path: Path, dst_path: Path, target_w: int = 1280, target_h: int = 720) -> int:
    img = Image.open(src_path).convert("RGB")
    sw, sh = img.size
    target_ratio = target_w / target_h
    src_ratio = sw / sh
    if src_ratio > target_ratio + 0.01:
        new_w = int(round(sh * target_ratio))
        left = (sw - new_w) // 2
        img = img.crop((left, 0, left + new_w, sh))
    elif src_ratio < target_ratio - 0.01:
        new_h = int(round(sw / target_ratio))
        top = (sh - new_h) // 2
        img = img.crop((0, top, sw, top + new_h))

    img = img.resize((target_w, target_h), resample=Image.Resampling.BOX)
    # Quantize with 256 adaptive colors (no dither) for razor-sharp pixel clusters & small file size
    quant = img.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    quant.save(dst_path, format="PNG", optimize=True)
    return dst_path.stat().st_size


def draw_label(draw: ImageDraw.ImageDraw, xy: Tuple[int, int], text: str, fill: Tuple[int, int, int]) -> None:
    try:
        font = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 12)
    except Exception:
        font = ImageFont.load_default()
    draw.text(xy, text, fill=fill, font=font)


def render_icon_qa_sheet(
    sheet_names: List[str],
    icon_paths: Dict[str, Path],
    out_path: Path,
) -> None:
    dark_bg = (19, 27, 30)
    light_bg = (245, 236, 216)
    cell_w = 180
    cell_h = 112
    cols = 9
    rows = len(sheet_names)
    pad = 16
    hdr_h = 28

    W = pad * 2 + cols * cell_w
    H = pad * 2 + rows * (hdr_h + cell_h)
    canvas = Image.new("RGB", (W, H), (10, 15, 17))
    draw = ImageDraw.Draw(canvas)

    for r, cat in enumerate(sheet_names):
        y0 = pad + r * (hdr_h + cell_h)
        draw_label(draw, (pad, y0 + 6), f"ATLAS: {cat.upper()} (left=dark #131B1E | right=parchment #F5ECD8)", (255, 216, 89))
        names = SHEET_ICON_MAP[cat]
        for c, name in enumerate(names):
            x0 = pad + c * cell_w
            cy = y0 + hdr_h
            # Left half dark, right half parchment
            draw.rectangle([x0, cy, x0 + cell_w // 2 - 1, cy + 84], fill=dark_bg)
            draw.rectangle([x0 + cell_w // 2, cy, x0 + cell_w - 2, cy + 84], fill=light_bg)
            im = Image.open(icon_paths[name]).convert("RGBA").resize((72, 72), Image.Resampling.NEAREST)
            canvas.paste(im, (x0 + 8, cy + 6), im)
            canvas.paste(im, (x0 + cell_w // 2 + 8, cy + 6), im)
            short = name.replace(f"{cat}_", "").replace("block_", "").replace("badge_", "")
            draw_label(draw, (x0 + 4, cy + 88), short[:20], (210, 224, 222))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, optimize=True)


def render_illustrations_qa_sheet(
    banner_paths: Dict[str, Path],
    vignette_paths: Dict[str, Path],
    out_path: Path,
) -> None:
    dark_bg = (19, 27, 30)
    light_bg = (245, 236, 216)
    W, H = 1640, 1020
    canvas = Image.new("RGB", (W, H), (10, 15, 17))
    draw = ImageDraw.Draw(canvas)

    # Top row: 4 banners (16:9)
    bw, bh = 384, 216
    for idx, (name, path) in enumerate(banner_paths.items()):
        x = 24 + idx * (bw + 16)
        y = 40
        im = Image.open(path).convert("RGB").resize((bw, bh), Image.Resampling.BOX)
        canvas.paste(im, (x, y))
        draw_label(draw, (x, y - 20), f"{name} ({path.stat().st_size // 1024} KB)", (92, 225, 230))

    # Bottom rows: 4 transparent vignettes on dark & parchment
    vw = 280
    for idx, (name, path) in enumerate(vignette_paths.items()):
        col = idx % 2
        row = idx // 2
        x = 24 + col * 800
        y = 310 + row * 340
        draw.rectangle([x, y, x + vw + 20, y + vw + 20], fill=dark_bg)
        draw.rectangle([x + vw + 32, y, x + vw * 2 + 52, y + vw + 20], fill=light_bg)
        im = Image.open(path).convert("RGBA").resize((vw, vw), Image.Resampling.BOX)
        canvas.paste(im, (x + 10, y + 10), im)
        canvas.paste(im, (x + vw + 42, y + 10), im)
        draw_label(draw, (x, y - 20), f"{name} ({path.stat().st_size // 1024} KB)", (255, 216, 89))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", required=True, help="JSON mapping raw asset IDs to file paths")
    parser.add_argument("--qa-dir", required=True, help="Output folder for dual-bg QA contact sheets")
    parser.add_argument("--only", default="", help="Comma-separated category IDs to process (optional)")
    args = parser.parse_args()

    manifest = json.loads(Path(args.manifest).read_text(encoding="utf-8"))
    qa_dir = Path(args.qa_dir)
    only_set = {s.strip() for s in args.only.split(",") if s.strip()}

    ATLASES_DIR.mkdir(parents=True, exist_ok=True)
    ILLUSTRATIONS_DIR.mkdir(parents=True, exist_ok=True)

    icon_paths: Dict[str, Path] = {}
    sheets = manifest.get("sheets", {})
    for cat, names in SHEET_ICON_MAP.items():
        if only_set and cat not in only_set:
            # Record existing outputs for QA sheet completeness
            for n in names:
                p = ICONS_DIR / cat / f"{n}.png"
                if p.exists():
                    icon_paths[n] = p
            continue
        raw_path_str = sheets.get(cat)
        if not raw_path_str:
            print(f"[SKIP] Missing sheet: {cat}")
            continue
        raw_path = Path(raw_path_str)
        rgb = np.array(Image.open(raw_path).convert("RGB"))
        bg_c = sample_border_bg_color(rgb)
        cleaned = clear_accidental_grid_lines(rgb, bg_c)
        cells = split_3x3_cells(cleaned, bg_c)

        cat_dir = ICONS_DIR / cat
        cat_dir.mkdir(parents=True, exist_ok=True)
        atlas = Image.new("RGBA", (384, 384), (0, 0, 0, 0))

        stats_log = []
        for idx, (r, c, cell_rgb) in enumerate(cells):
            name = names[idx]
            if name == "web_quill_ink":
                # Preserve white feather blade via row∩col ink span fill
                f_rgb = cell_rgb.astype(np.float32)
                luma = 0.299 * f_rgb[:, :, 0] + 0.587 * f_rgb[:, :, 1] + 0.114 * f_rgb[:, :, 2]
                ink = (luma < 175) | (np.max(f_rgb, axis=2) - np.min(f_rgb, axis=2) > 28)
                ilbl, icnt_n = ndimage.label(ink, structure=STRUCTURE_8)
                icnts = np.bincount(ilbl.ravel())
                for ii in range(1, icnt_n + 1):
                    if icnts[ii] < 25:
                        ink[ilbl == ii] = False
                row_fill = np.zeros_like(ink)
                for yy in range(ink.shape[0]):
                    xs = np.where(ink[yy])[0]
                    if xs.size >= 2:
                        row_fill[yy, xs[0] : xs[-1] + 1] = True
                col_fill = np.zeros_like(ink)
                for xx in range(ink.shape[1]):
                    ys = np.where(ink[:, xx])[0]
                    if ys.size >= 2:
                        col_fill[ys[0] : ys[-1] + 1, xx] = True
                solid = ink | (row_fill & col_fill)
                slbl, _ = ndimage.label(solid, structure=STRUCTURE_8)
                scnts = np.bincount(slbl.ravel())
                scnts[0] = 0
                main_mask = slbl == int(np.argmax(scnts))
                rgba = np.zeros((cell_rgb.shape[0], cell_rgb.shape[1], 4), dtype=np.uint8)
                rgba[:, :, :3] = cell_rgb
                rgba[:, :, 3] = np.where(main_mask, 255, 0).astype(np.uint8)
                st = {"fg_ratio": float(main_mask.mean()), "holes_knocked": 0.0}
            else:
                preserve_white = name in PRESERVE_WHITE_ICONS
                keep_parts = name in KEEP_DISCONNECTED_PARTS_ICONS
                force_holes = name in FORCE_HOLE_KNOCKOUT_ICONS
                rgba, st = matte_white_background(
                    cell_rgb,
                    is_vignette=False,
                    allow_hole_knockout=not preserve_white,
                    four_connected=preserve_white,
                    prune_specks=not keep_parts,
                    force_hole_knockout=force_holes,
                )
            tile = premultiplied_resize_center(rgba, canvas_size=128, max_span=112)
            out_file = cat_dir / f"{name}.png"
            tile.save(out_file, format="PNG", optimize=True)
            atlas.paste(tile, (c * 128, r * 128), tile)
            icon_paths[name] = out_file
            stats_log.append(f"{name}:fg={st['fg_ratio']:.2f},h={int(st['holes_knocked'])}")

        atlas_file = ATLASES_DIR / f"atlas_{cat}.png"
        atlas.save(atlas_file, format="PNG", optimize=True)
        print(f"[SHEET] {cat}: 9 icons + atlas ({atlas_file.stat().st_size // 1024} KB) | " + " ".join(stats_log[:3]) + " ...")

    banner_paths: Dict[str, Path] = {}
    for name, raw_str in manifest.get("banners", {}).items():
        out_file = ILLUSTRATIONS_DIR / f"{name}.png"
        if not only_set or name in only_set:
            size_b = process_banner(Path(raw_str), out_file)
            print(f"[BANNER] {name}: 1280x720 ({size_b // 1024} KB)")
        if out_file.exists():
            banner_paths[name] = out_file

    vignette_paths: Dict[str, Path] = {}
    for name, raw_str in manifest.get("vignettes", {}).items():
        out_file = ILLUSTRATIONS_DIR / f"{name}.png"
        if not only_set or name in only_set:
            rgb = np.array(Image.open(raw_str).convert("RGB"))
            # Never run grid-line clearing on single vignettes (can slice across dark horizontal stone bands)
            rgba, st = matte_white_background(rgb, is_vignette=True, allow_hole_knockout=False)
            canvas = premultiplied_resize_center(rgba, canvas_size=512, max_span=464)
            canvas.save(out_file, format="PNG", optimize=True)
            print(f"[VIGNETTE] {name}: 512x512 RGBA ({out_file.stat().st_size // 1024} KB) fg={st['fg_ratio']:.2f} h={int(st['holes_knocked'])}")
        if out_file.exists():
            vignette_paths[name] = out_file

    all_cats = list(SHEET_ICON_MAP.keys())
    if all(n in icon_paths for c in all_cats[:6] for n in SHEET_ICON_MAP[c]):
        render_icon_qa_sheet(all_cats[:6], icon_paths, qa_dir / "qa_icons_sheet_1.png")
        print(f"[QA] Wrote {qa_dir / 'qa_icons_sheet_1.png'}")
    if all(n in icon_paths for c in all_cats[6:12] for n in SHEET_ICON_MAP[c]):
        render_icon_qa_sheet(all_cats[6:12], icon_paths, qa_dir / "qa_icons_sheet_2.png")
        print(f"[QA] Wrote {qa_dir / 'qa_icons_sheet_2.png'}")
    if len(all_cats) > 12 and all(n in icon_paths for c in all_cats[12:21] for n in SHEET_ICON_MAP[c]):
        render_icon_qa_sheet(all_cats[12:21], icon_paths, qa_dir / "qa_icons_v41_new.png")
        print(f"[QA] Wrote {qa_dir / 'qa_icons_v41_new.png'}")
    if len(all_cats) > 21 and all(n in icon_paths for c in all_cats[21:] for n in SHEET_ICON_MAP[c]):
        render_icon_qa_sheet(all_cats[21:], icon_paths, qa_dir / "qa_icons_v42_new.png")
        print(f"[QA] Wrote {qa_dir / 'qa_icons_v42_new.png'}")
    if banner_paths and vignette_paths:
        render_illustrations_qa_sheet(banner_paths, vignette_paths, qa_dir / "qa_illustrations.png")
        print(f"[QA] Wrote {qa_dir / 'qa_illustrations.png'}")


if __name__ == "__main__":
    main()
