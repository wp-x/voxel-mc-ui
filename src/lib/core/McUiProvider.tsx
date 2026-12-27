import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { MC_SOUND_CHANNEL_MAP, soundEngine } from "./soundEngine";
import type {
  BiomeThemeId,
  CustomTokenOverrides,
  SoundChannel,
  SoundEffectId,
  SoundOverride,
} from "./types";

export interface McUiContextValue {
  theme: BiomeThemeId;
  setTheme: (theme: BiomeThemeId) => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  /** UI channel volume (0..1) */
  soundVolume: number;
  setSoundVolume: (vol: number) => void;
  /** Game combat / loot / anvil SFX channel volume (0..1) */
  sfxVolume: number;
  setSfxVolume: (vol: number) => void;
  pixelCursorEnabled: boolean;
  setPixelCursorEnabled: (enabled: boolean) => void;
  reducedMotion: boolean;
  setReducedMotion: (reduced: boolean) => void;
  playSound: (id: SoundEffectId, channel?: SoundChannel) => void;
  /** Base prefix for public library assets (e.g. "", "./", "/cdn/mc-ui"). */
  assetBaseUrl: string;
  resolveAsset: (path: string) => string;
  customIcons: Record<string, string | React.ReactNode>;
  customTokens: CustomTokenOverrides;
  portalHost: HTMLElement | null;
}

const McUiContext = createContext<McUiContextValue | null>(null);

export interface McUiProviderProps {
  /** Scenario preset configuring sensible defaults for theme and audio. */
  preset?: "game" | "web" | "blog" | "video";
  /** Optional localStorage key to safely persist selected theme on client after hydration (SSR-safe). */
  persistThemeKey?: string;
  /** Controlled theme value. */
  theme?: BiomeThemeId;
  /** Called whenever theme changes (controlled or uncontrolled). */
  onThemeChange?: (theme: BiomeThemeId) => void;
  defaultTheme?: BiomeThemeId;
  defaultSoundEnabled?: boolean;
  /** Default UI channel volume (0..1). */
  defaultSoundVolume?: number;
  /** Controlled game SFX channel volume (0..1). */
  sfxVolume?: number;
  /** Default game SFX channel volume (0..1). */
  defaultSfxVolume?: number;
  defaultPixelCursor?: boolean;
  defaultReducedMotion?: boolean;
  /** Custom base URL prefix prepended to relative `/assets/...` paths. */
  assetBaseUrl?: string;
  /** Optional custom asset path resolver (e.g. Remotion `staticFile` or CDN mapper). Takes precedence over `assetBaseUrl`. */
  resolveAsset?: (path: string) => string;
  /** Register custom sprite URLs or React SVG nodes by key for use inside `<PixelIcon name="..." />`. */
  customIcons?: Record<string, string | React.ReactNode>;
  /** Override any `--mc-*` CSS custom property at runtime (propagated into portals too). */
  customTokens?: CustomTokenOverrides;
  /** Replace built-in procedural Web Audio synthesis with custom audio URLs or callbacks. */
  soundOverrides?: Partial<Record<SoundEffectId, SoundOverride>>;
  /** When false, avoids writing data attributes onto `document.documentElement` for isolated multi-theme embedding. */
  syncDocumentRoot?: boolean;
  /** Supply a custom DOM mount element for portals (modals, drawers, toasts, context menus). */
  portalContainer?: HTMLElement | null;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

function joinAssetUrl(baseUrl: string, path: string): string {
  if (!path) return path;
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  const cleanBase = baseUrl.trim().replace(/\/+$/, "");
  if (!cleanBase) return path;
  if (path === cleanBase || path.startsWith(`${cleanBase}/`)) return path;
  const cleanPath = path.replace(/^\/+/, "");
  return `${cleanBase}/${cleanPath}`;
}

const VALID_THEMES = new Set<BiomeThemeId>([
  "dawn",
  "spring",
  "summer",
  "autumn",
  "hidden",
  "parchment",
  "sandstone",
]);

function resolvePresetDefaults(preset?: "game" | "web" | "blog" | "video"): {
  theme: BiomeThemeId;
  soundEnabled: boolean;
  soundVolume: number;
  sfxVolume: number;
} {
  if (preset === "blog") {
    return { theme: "parchment", soundEnabled: false, soundVolume: 0.25, sfxVolume: 0.35 };
  }
  if (preset === "web") {
    return { theme: "sandstone", soundEnabled: true, soundVolume: 0.3, sfxVolume: 0.45 };
  }
  if (preset === "video") {
    return { theme: "dawn", soundEnabled: true, soundVolume: 0.6, sfxVolume: 0.78 };
  }
  return { theme: "dawn", soundEnabled: true, soundVolume: 0.55, sfxVolume: 0.72 };
}

export const McUiProvider: React.FC<McUiProviderProps> = ({
  preset,
  persistThemeKey,
  theme: controlledTheme,
  onThemeChange,
  defaultTheme,
  defaultSoundEnabled,
  defaultSoundVolume,
  sfxVolume: controlledSfxVolume,
  defaultSfxVolume,
  defaultPixelCursor = false,
  defaultReducedMotion = false,
  assetBaseUrl,
  resolveAsset: customResolveAsset,
  customIcons,
  customTokens,
  soundOverrides,
  syncDocumentRoot = true,
  portalContainer,
  className,
  style,
  children,
}) => {
  const parentCtx = useContext(McUiContext);
  const resolvedAssetBaseUrl =
    assetBaseUrl !== undefined ? assetBaseUrl : (parentCtx?.assetBaseUrl ?? "");
  const presetDefaults = resolvePresetDefaults(preset);
  const resolvedDefaultTheme = defaultTheme ?? presetDefaults.theme;
  const resolvedDefaultSound = defaultSoundEnabled ?? presetDefaults.soundEnabled;
  const resolvedDefaultVolume = defaultSoundVolume ?? presetDefaults.soundVolume;
  const resolvedDefaultSfxVolume = defaultSfxVolume ?? presetDefaults.sfxVolume;

  const [uncontrolledTheme, setUncontrolledTheme] = useState<BiomeThemeId>(resolvedDefaultTheme);
  const theme = controlledTheme ?? uncontrolledTheme;

  // Hydrate persisted theme safely on client after SSR to avoid hydration mismatch
  useEffect(() => {
    if (!persistThemeKey || controlledTheme !== undefined || typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(persistThemeKey) as BiomeThemeId | null;
      if (saved && VALID_THEMES.has(saved)) {
        setUncontrolledTheme(saved);
      }
    } catch {
      // ignore storage errors in restricted contexts
    }
  }, [persistThemeKey, controlledTheme]);

  const setTheme = useCallback(
    (next: BiomeThemeId) => {
      if (controlledTheme === undefined) {
        setUncontrolledTheme(next);
      }
      if (persistThemeKey && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(persistThemeKey, next);
        } catch {
          // ignore storage errors
        }
      }
      onThemeChange?.(next);
    },
    [controlledTheme, onThemeChange, persistThemeKey]
  );

  const [soundEnabled, setSoundEnabled] = useState(resolvedDefaultSound);
  const [soundVolume, setSoundVolume] = useState(resolvedDefaultVolume);
  const [uncontrolledSfxVolume, setUncontrolledSfxVolume] = useState(resolvedDefaultSfxVolume);
  const sfxVolume = controlledSfxVolume ?? uncontrolledSfxVolume;
  const setSfxVolume = useCallback((vol: number) => {
    setUncontrolledSfxVolume(Math.max(0, Math.min(1, vol)));
  }, []);

  const [pixelCursorEnabled, setPixelCursorEnabled] = useState(defaultPixelCursor);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (defaultReducedMotion) return true;
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    return false;
  });

  const stableCustomIcons = useMemo(() => customIcons ?? {}, [customIcons]);
  const stableCustomTokens = useMemo(() => customTokens ?? {}, [customTokens]);

  // Synchronize document root only when explicitly enabled (default true for root apps)
  useEffect(() => {
    if (!syncDocumentRoot || typeof document === "undefined") return;
    document.documentElement.setAttribute("data-mc-theme", theme);
    document.documentElement.setAttribute(
      "data-mc-reduced-motion",
      reducedMotion ? "true" : "false"
    );
  }, [syncDocumentRoot, theme, reducedMotion]);

  // Maintain dedicated portal host container inheriting theme, motion preference & custom tokens
  const createdPortalRef = useRef<HTMLDivElement | null>(null);
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(portalContainer ?? null);

  useEffect(() => {
    if (portalContainer) {
      setPortalHost(portalContainer);
      return;
    }
    if (typeof document === "undefined") return;
    if (!createdPortalRef.current) {
      const el = document.createElement("div");
      el.className = "mc-portal-host";
      el.style.position = "relative";
      el.style.zIndex = "9000";
      document.body.appendChild(el);
      createdPortalRef.current = el;
    }
    const host = createdPortalRef.current;
    setPortalHost(host);

    return () => {
      if (createdPortalRef.current && createdPortalRef.current.parentNode) {
        createdPortalRef.current.parentNode.removeChild(createdPortalRef.current);
      }
      createdPortalRef.current = null;
    };
  }, [portalContainer]);

  useEffect(() => {
    const host = portalContainer ?? createdPortalRef.current;
    if (!host) return;
    host.setAttribute("data-mc-theme", theme);
    host.setAttribute("data-mc-reduced-motion", reducedMotion ? "true" : "false");
    host.style.fontFamily = "var(--mc-font-pixel)";
    host.style.color = "var(--mc-text-primary)";

    const appliedKeys: string[] = [];
    for (const [k, v] of Object.entries(stableCustomTokens)) {
      if (typeof v === "string") {
        host.style.setProperty(k, v);
        appliedKeys.push(k);
      }
    }
    return () => {
      for (const k of appliedKeys) {
        host.style.removeProperty(k);
      }
    };
  }, [portalContainer, theme, reducedMotion, stableCustomTokens]);

  const resolveAsset = useCallback(
    (path: string) => {
      if (customResolveAsset) return customResolveAsset(path);
      return joinAssetUrl(resolvedAssetBaseUrl, path);
    },
    [customResolveAsset, resolvedAssetBaseUrl]
  );

  const playSound = useCallback(
    (id: SoundEffectId, channelOverride?: SoundChannel) => {
      if (!soundEnabled) return;
      const ch = channelOverride ?? MC_SOUND_CHANNEL_MAP[id] ?? "ui";
      const vol = ch === "sfx" ? sfxVolume : soundVolume;
      soundEngine.play(id, vol, soundOverrides?.[id]);
    },
    [soundEnabled, soundVolume, sfxVolume, soundOverrides]
  );

  const rootStyle = useMemo<React.CSSProperties>(() => {
    const cssVars: Record<string, string> = {};
    for (const [k, v] of Object.entries(stableCustomTokens)) {
      if (typeof v === "string") {
        cssVars[k] = v;
      }
    }
    return {
      ...(cssVars as React.CSSProperties),
      ...style,
    };
  }, [stableCustomTokens, style]);

  const value = useMemo<McUiContextValue>(
    () => ({
      theme,
      setTheme,
      soundEnabled,
      setSoundEnabled,
      soundVolume,
      setSoundVolume,
      sfxVolume,
      setSfxVolume,
      pixelCursorEnabled,
      setPixelCursorEnabled,
      reducedMotion,
      setReducedMotion,
      playSound,
      assetBaseUrl: resolvedAssetBaseUrl,
      resolveAsset,
      customIcons: stableCustomIcons,
      customTokens: stableCustomTokens,
      portalHost,
    }),
    [
      theme,
      setTheme,
      soundEnabled,
      soundVolume,
      sfxVolume,
      setSfxVolume,
      pixelCursorEnabled,
      reducedMotion,
      playSound,
      resolvedAssetBaseUrl,
      resolveAsset,
      stableCustomIcons,
      stableCustomTokens,
      portalHost,
    ]
  );

  return (
    <McUiContext.Provider value={value}>
      <div
        className={`mc-root${pixelCursorEnabled ? " mc-custom-cursor-active" : ""}${
          className ? ` ${className}` : ""
        }`}
        data-mc-theme={theme}
        data-mc-reduced-motion={reducedMotion ? "true" : "false"}
        data-mc-scoped={syncDocumentRoot ? "false" : "true"}
        style={rootStyle}
      >
        {children}
      </div>
    </McUiContext.Provider>
  );
};

export function useMcUi(): McUiContextValue {
  const ctx = useContext(McUiContext);
  if (ctx) return ctx;
  // Safe fallback when a component is rendered standalone outside McUiProvider
  return {
    theme: "dawn",
    setTheme: () => undefined,
    soundEnabled: false,
    setSoundEnabled: () => undefined,
    soundVolume: 0.55,
    setSoundVolume: () => undefined,
    sfxVolume: 0.72,
    setSfxVolume: () => undefined,
    pixelCursorEnabled: false,
    setPixelCursorEnabled: () => undefined,
    reducedMotion: false,
    setReducedMotion: () => undefined,
    playSound: () => undefined,
    assetBaseUrl: "",
    resolveAsset: (p: string) => p,
    customIcons: {},
    customTokens: {},
    portalHost: null,
  };
}

/** Returns the theme-synced portal mount node (falls back to `document.body`). */
export function useMcPortalHost(): HTMLElement | null {
  const ctx = useContext(McUiContext);
  if (ctx?.portalHost) return ctx.portalHost;
  return typeof document !== "undefined" ? document.body : null;
}
