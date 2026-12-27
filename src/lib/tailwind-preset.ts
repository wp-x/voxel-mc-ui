/**
 * Tailwind CSS v3 / v4 Preset for VoxelMC UI.
 * Maps Tailwind utility classes (`bg-mc-canvas`, `text-mc-accent`, `shadow-mc-md`, etc.)
 * directly to live CSS custom properties defined in `voxel-mc-ui/styles.css`.
 */
export const voxelMcTailwindPreset = {
  theme: {
    extend: {
      colors: {
        mc: {
          canvas: "var(--mc-bg-canvas)",
          elevated: "var(--mc-bg-elevated)",
          sunken: "var(--mc-bg-sunken)",
          input: "var(--mc-input-bg)",
          code: "var(--mc-code-bg)",
          accent: "var(--mc-accent)",
          "accent-secondary": "var(--mc-accent-secondary)",
          ink: "var(--mc-ink-black)",
          "ink-soft": "var(--mc-ink-soft)",
          text: "var(--mc-text-primary)",
          "text-secondary": "var(--mc-text-secondary)",
          "text-muted": "var(--mc-text-muted)",
          "plaque-top": "var(--mc-plaque-top)",
          "plaque-mid": "var(--mc-plaque-mid)",
          "plaque-bot": "var(--mc-plaque-bot)",
          "plaque-border": "var(--mc-plaque-border)",
          gold: "var(--mc-gold)",
          cyan: "var(--mc-cyan)",
          green: "var(--mc-green)",
          pink: "var(--mc-pink)",
          purple: "var(--mc-purple)",
          redstone: "var(--mc-redstone)",
        },
      },
      fontFamily: {
        "mc-pixel": ["var(--mc-font-pixel)"],
        "mc-numeral": ["var(--mc-font-numeral)"],
        "mc-mono": ["var(--mc-font-mono)"],
        "mc-serif": ["var(--mc-font-serif)"],
      },
      boxShadow: {
        "mc-sm": "var(--mc-shadow-sm)",
        "mc-md": "var(--mc-shadow-md)",
        "mc-lg": "var(--mc-shadow-lg)",
      },
      transitionDuration: {
        "mc-instant": "90ms",
        "mc-fast": "140ms",
        "mc-normal": "240ms",
      },
    },
  },
} as const;

export const TAILWIND_V4_THEME_CSS = `@theme {
  --color-mc-canvas: var(--mc-bg-canvas);
  --color-mc-elevated: var(--mc-bg-elevated);
  --color-mc-sunken: var(--mc-bg-sunken);
  --color-mc-accent: var(--mc-accent);
  --color-mc-text: var(--mc-text-primary);
  --color-mc-text-secondary: var(--mc-text-secondary);
  --color-mc-text-muted: var(--mc-text-muted);
  --color-mc-gold: var(--mc-gold);
  --color-mc-cyan: var(--mc-cyan);
  --color-mc-green: var(--mc-green);
  --color-mc-redstone: var(--mc-redstone);
  --font-mc-pixel: var(--mc-font-pixel);
  --font-mc-mono: var(--mc-font-mono);
  --font-mc-serif: var(--mc-font-serif);
  --shadow-mc-sm: var(--mc-shadow-sm);
  --shadow-mc-md: var(--mc-shadow-md);
  --shadow-mc-lg: var(--mc-shadow-lg);
}`;

export default voxelMcTailwindPreset;
