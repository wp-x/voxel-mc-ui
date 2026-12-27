import React, { useEffect, useMemo, useState } from "react";
import {
  MC_BIOME_THEMES,
  McThemeToggle,
  PixelBadge,
  PixelCommandPalette,
  PixelIcon,
  PixelSlider,
  useMcUi,
  usePixelToast,
} from "../lib";
import type { CommandPaletteItem } from "../lib";
import { BIOME_ORDER, WORKBENCH_NAV_ITEMS } from "./data";
import type { WorkbenchSectionId } from "./data";
import { HeroStageSection } from "./sections/HeroStageSection";
import { TokensSection } from "./sections/TokensSection";
import { MotionSfxLabSection } from "./sections/MotionSfxLabSection";
import { ControlsSection } from "./sections/ControlsSection";
import { SurfacesNavSection } from "./sections/SurfacesNavSection";
import { HudDataSection } from "./sections/HudDataSection";
import { FeedbackSection } from "./sections/FeedbackSection";
import { GameSystemsSection } from "./sections/GameSystemsSection";
import { SdkDevSection } from "./sections/SdkDevSection";
import { WebTemplatesSection } from "./sections/WebTemplatesSection";
import { VideoStudioSection } from "./sections/VideoStudioSection";
import { AgentPromptHubSection } from "./sections/AgentPromptHubSection";

export const WorkbenchShell: React.FC = () => {
  const {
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
  } = useMcUi();
  const { push } = usePixelToast();

  const [activeSection, setActiveSection] = useState<WorkbenchSectionId>(() => {
    if (typeof window === "undefined") return "hero";
    const raw = window.location.hash.replace(/^#/, "");
    const found = WORKBENCH_NAV_ITEMS.find((item) => item.id === raw);
    return found ? found.id : "hero";
  });
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [volumeOpen, setVolumeOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onHashChange = () => {
      const raw = window.location.hash.replace(/^#/, "");
      const found = WORKBENCH_NAV_ITEMS.find((item) => item.id === raw);
      if (found) setActiveSection(found.id);
      else if (!raw) setActiveSection("hero");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = (id: WorkbenchSectionId) => {
    setActiveSection(id);
    playSound("quest_pop");
    if (typeof window !== "undefined") {
      const nextUrl =
        id === "hero"
          ? window.location.pathname + window.location.search
          : `#${id}`;
      window.history.replaceState(null, "", nextUrl);
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    }
  };

  const commands = useMemo<CommandPaletteItem[]>(() => {
    const navCmds: CommandPaletteItem[] = WORKBENCH_NAV_ITEMS.map((item) => ({
      id: `nav-${item.id}`,
      group: "模块导航",
      label: item.label,
      description: item.subtitle,
      icon: item.icon,
      keywords: item.keywords,
      onSelect: () => navigate(item.id),
    }));

    const themeCmds: CommandPaletteItem[] = BIOME_ORDER.map((biomeId) => {
      const spec = MC_BIOME_THEMES[biomeId];
      return {
        id: `theme-${biomeId}`,
        group: "生态主题",
        label: `切换主题：${spec.isLight ? "☀ " : "☾ "}${spec.label}`,
        description: `${spec.isLight ? "日间阅读" : "夜间沉浸"} · ${spec.subtitle}`,
        icon: biomeId === "hidden" ? "mystic_flower" : spec.isLight ? "badge_sun" : "hud_diamond",
        keywords: ["theme", "biome", spec.id, spec.subtitle, spec.isLight ? "light" : "dark"],
        onSelect: () => {
          setTheme(biomeId);
          playSound(biomeId === "hidden" ? "hidden_portal" : "unlock_chord");
          push({
            variant: biomeId === "hidden" ? "hidden" : "standard",
            title: `已切换至「${spec.label}」`,
            subtitle: spec.subtitle,
            durationMs: 2600,
          });
        },
      };
    });

    const prefCmds: CommandPaletteItem[] = [
      {
        id: "pref-sound",
        group: "系统偏好",
        label: soundEnabled ? "静音全部程序化音效" : "开启程序化 RPG 音效",
        icon: soundEnabled ? "volume-off" : "volume-on",
        keywords: ["audio", "sound", "mute", "音效"],
        onSelect: () => setSoundEnabled(!soundEnabled),
      },
      {
        id: "pref-cursor",
        group: "系统偏好",
        label: pixelCursorEnabled ? "关闭像素剑指针" : "开启像素剑指针",
        icon: "pixel_cursor",
        keywords: ["cursor", "mouse", "指针"],
        onSelect: () => {
          setPixelCursorEnabled(!pixelCursorEnabled);
          playSound(!pixelCursorEnabled ? "toggle_on" : "toggle_off");
        },
      },
      {
        id: "pref-motion",
        group: "系统偏好",
        label: reducedMotion ? "恢复完整物理动效" : "开启减少动态效果 (Reduced Motion)",
        icon: "rain_umbrella",
        keywords: ["a11y", "motion", "reduced", "无障碍"],
        onSelect: () => {
          setReducedMotion(!reducedMotion);
          playSound(!reducedMotion ? "toggle_on" : "toggle_off");
        },
      },
    ];

    return [...navCmds, ...themeCmds, ...prefCmds];
  }, [
    soundEnabled,
    pixelCursorEnabled,
    reducedMotion,
    setTheme,
    setSoundEnabled,
    setPixelCursorEnabled,
    setReducedMotion,
    playSound,
    push,
  ]);

  const renderSection = () => {
    switch (activeSection) {
      case "hero":
        return <HeroStageSection onNavigate={navigate} />;
      case "tokens":
        return <TokensSection />;
      case "motion":
        return <MotionSfxLabSection />;
      case "controls":
        return <ControlsSection />;
      case "surfaces":
        return <SurfacesNavSection />;
      case "hud":
        return <HudDataSection />;
      case "feedback":
        return <FeedbackSection />;
      case "gamesystems":
        return <GameSystemsSection />;
      case "sdk":
        return <SdkDevSection />;
      case "webtemplates":
        return <WebTemplatesSection />;
      case "videostudio":
        return <VideoStudioSection />;
      case "agentprompt":
        return <AgentPromptHubSection />;
    }
  };

  return (
    <div className="wb-shell">
      {/* Sticky Top Control Bar */}
      <header className="wb-topbar">
        <div className="wb-brand">
          <div className="wb-brand-icon-box" aria-hidden="true">
            <PixelIcon name="hud_diamond" size={22} />
          </div>
          <span className="wb-brand-title">VoxelMC UI</span>
          <PixelBadge variant="legendary" size="sm" marquee={false}>
            v4.0
          </PixelBadge>
        </div>

        {/* 7-Theme Switcher: Day/Night Quick Toggle + Full Picker */}
        <div className="wb-topbar-biomes" role="group" aria-label="7 套生态主题切换">
          <McThemeToggle
            mode="day-night"
            size="sm"
            showLabel
            lightTheme="parchment"
            darkTheme="dawn"
          />
          <McThemeToggle mode="picker" size="sm" align="left" />
        </div>

        {/* Global Tools */}
        <div className="wb-topbar-tools">
          <button
            type="button"
            className="wb-tool-btn mc-focusable"
            onClick={() => navigate("agentprompt")}
            onMouseEnter={() => playSound("hover")}
            aria-label="复制给 Agent 的全能提示词"
            style={{
              borderColor: activeSection === "agentprompt" ? "var(--mc-accent)" : undefined,
              color: activeSection === "agentprompt" ? "var(--mc-accent)" : undefined,
            }}
          >
            <PixelIcon name="dev_ai_spark_core" size={14} />
            <span>复制给 Agent</span>
          </button>

          <button
            type="button"
            className="wb-tool-btn mc-focusable"
            onClick={() => navigate("videostudio")}
            onMouseEnter={() => playSound("hover")}
            aria-label="观看有声视频 Demo"
            style={{
              borderColor: activeSection === "videostudio" ? "var(--mc-green)" : undefined,
              color: activeSection === "videostudio" ? "var(--mc-green)" : undefined,
            }}
          >
            <PixelIcon name="social_video_clapper" size={14} />
            <span>视频 Demo</span>
          </button>

          <a
            href="https://github.com/wp-x/voxel-mc-ui"
            target="_blank"
            rel="noreferrer"
            className="wb-tool-btn mc-focusable"
            style={{ textDecoration: "none" }}
            onMouseEnter={() => playSound("hover")}
            aria-label="打开 GitHub 仓库"
          >
            <PixelIcon name="github" size={14} color="var(--mc-text-secondary)" />
            <span>GitHub</span>
          </a>

          <button
            type="button"
            className="wb-tool-btn mc-focusable"
            onClick={() => setPaletteOpen(true)}
            onMouseEnter={() => playSound("hover")}
            aria-label="打开指令面板"
          >
            <PixelIcon name="search" size={14} color="var(--mc-text-secondary)" />
            <span>指令面板</span>
            <span className="wb-kbd">⌘K</span>
          </button>

          {/* Sound Toggle + Volume Slider Popover */}
          <div className="wb-volume-wrap">
            <button
              type="button"
              className="wb-tool-btn mc-focusable"
              data-active={soundEnabled ? "true" : "false"}
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playSound("toggle_on");
              }}
              onMouseEnter={() => playSound("hover")}
              aria-label={soundEnabled ? "关闭音效" : "开启音效"}
              title={soundEnabled ? "点击静音" : "点击开启音效"}
            >
              <PixelIcon
                name={soundEnabled ? "volume-on" : "volume-off"}
                size={15}
                color={soundEnabled ? "var(--mc-accent)" : "var(--mc-text-muted)"}
              />
              <span>{soundEnabled ? `${Math.round(soundVolume * 100)}%` : "静音"}</span>
            </button>
            <button
              type="button"
              className="wb-tool-btn mc-focusable"
              style={{ padding: "0 6px", marginLeft: 3 }}
              aria-expanded={volumeOpen}
              aria-label="调节音量"
              onClick={() => {
                setVolumeOpen((v) => !v);
                playSound("tick");
              }}
            >
              <PixelIcon name="chevron-down" size={12} color="var(--mc-text-secondary)" />
            </button>

            {volumeOpen && (
              <div
                className="wb-volume-pop"
                role="dialog"
                aria-label="双通道音量调节"
                style={{ width: 256, display: "flex", flexDirection: "column", gap: 12 }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  <span>双通道音频混音台</span>
                  <button
                    type="button"
                    className="wb-tool-btn mc-focusable"
                    style={{ height: 22, padding: "0 6px", fontSize: 10 }}
                    onClick={() => setVolumeOpen(false)}
                  >
                    收起
                  </button>
                </div>
                <PixelSlider
                  label="UI 界面音量"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(soundVolume * 100)}
                  onChange={(val) => {
                    setSoundVolume(val / 100);
                    if (!soundEnabled && val > 0) setSoundEnabled(true);
                  }}
                  unit="%"
                  accent="cyan"
                  showTicks={true}
                />
                <PixelSlider
                  label="战斗/游戏 SFX 音量"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(sfxVolume * 100)}
                  onChange={(val) => {
                    setSfxVolume(val / 100);
                    if (!soundEnabled && val > 0) setSoundEnabled(true);
                  }}
                  unit="%"
                  accent="gold"
                  showTicks={true}
                />
              </div>
            )}
          </div>

          <button
            type="button"
            className="wb-tool-btn mc-focusable"
            data-active={pixelCursorEnabled ? "true" : "false"}
            aria-pressed={pixelCursorEnabled}
            onClick={() => {
              const next = !pixelCursorEnabled;
              setPixelCursorEnabled(next);
              playSound(next ? "toggle_on" : "toggle_off");
            }}
            onMouseEnter={() => playSound("hover")}
            title="切换自定义像素指针"
          >
            <PixelIcon name="pixel_cursor" size={16} />
            <span>像素指针</span>
          </button>

          <button
            type="button"
            className="wb-tool-btn mc-focusable"
            data-active={reducedMotion ? "true" : "false"}
            aria-pressed={reducedMotion}
            onClick={() => {
              const next = !reducedMotion;
              setReducedMotion(next);
              playSound(next ? "toggle_on" : "toggle_off");
            }}
            onMouseEnter={() => playSound("hover")}
            title="切换减少动态效果 (Reduced Motion)"
          >
            <PixelIcon
              name={reducedMotion ? "check" : "sparkle"}
              size={14}
              color={reducedMotion ? "var(--mc-green)" : "var(--mc-text-secondary)"}
            />
            <span>减弱动效</span>
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="wb-body">
        <aside className="wb-sidebar" aria-label="组件库章节导航">
          <div className="wb-nav-heading">工作台目录 · {WORKBENCH_NAV_ITEMS.length} 模块</div>
          <nav className="wb-nav-list">
            {WORKBENCH_NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="wb-nav-item mc-focusable"
                  data-active={active ? "true" : "false"}
                  aria-current={active ? "page" : undefined}
                  onClick={() => navigate(item.id)}
                  onMouseEnter={() => playSound("hover")}
                >
                  <PixelIcon name={item.icon} size={22} />
                  <span className="wb-nav-text">
                    <span className="wb-nav-label">{item.label}</span>
                    <span className="wb-nav-sub">{item.subtitle}</span>
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="wb-sidebar-footer">
            <div style={{ fontWeight: 800, color: "var(--mc-text-primary)", marginBottom: 4 }}>
              当前生态：{MC_BIOME_THEMES[theme].isLight ? "☀ " : "☾ "}
              {MC_BIOME_THEMES[theme].label}
            </div>
            <div>
              110 组件 · 184 图标 · 12 精灵图集 · 8 高清插画 · 7 套生态主题 · 18 合成音效 · 零外部运行依赖。支持游戏全链路、博客/官网 SSR、16:9 & 9:16 视频演绎与 Agent 情景还原。
            </div>
          </div>
        </aside>

        <main className="wb-main" id="wb-main-stage">
          {renderSection()}
        </main>
      </div>

      {/* Global Command Palette (⌘K / Ctrl+K) */}
      <PixelCommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onRequestOpen={() => setPaletteOpen(true)}
        commands={commands}
        title="VoxelMC 指令面板"
        placeholder="搜索模块、主题或系统设置..."
      />
    </div>
  );
};
