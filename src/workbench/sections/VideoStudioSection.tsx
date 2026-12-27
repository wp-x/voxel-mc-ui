import React, { useEffect, useMemo, useState } from "react";
import {
  MC_BIOME_THEMES,
  McStoneButton,
  PixelBadge,
  PixelCardFrame,
  PixelSlider,
  SegmentedControl,
  StoryboardPlayer,
  VOXEL_VIDEO_CATALOG,
  VOXEL_VIDEO_PRESETS,
  extractStoryboardAudioCues,
  formatTimecode,
  mixStoryboardSoundtrackToWav,
  useMcUi,
  usePixelToast,
  validateStoryboard,
} from "../../lib";
import type {
  BiomeThemeId,
  VideoAspectRatio,
  VoxelVideoStoryboard,
} from "../../lib";
import { CodeSnippetBox } from "../CodeSnippetBox";
import { SectionHeader } from "../SectionHeader";

type PresetKey =
  | "science-explainer"
  | "business-commentary"
  | "explainer-short"
  | "morph-hammer-review"
  | "morph-hammer-short"
  | "claude-review"
  | "arena-benchmark"
  | "vertical-short";

interface VoicedDemoShowcase {
  id: string;
  title: string;
  tag: string;
  aspect: "16:9" | "9:16";
  mode: string;
  bgm: string;
  duration: string;
  mp4: string;
  poster: string;
  summary: string;
}

const VOICED_DEMO_SHOWCASES: VoicedDemoShowcase[] = [
  {
    id: "science-gpu",
    title: "硬核科技科普 · GPU 算力与显存墙",
    tag: "16:9 暗夜视觉锤",
    aspect: "16:9",
    mode: "morph-hammer",
    bgm: "tech-pulse 120 BPM",
    duration: "37.7s",
    mp4: "/demos/01-science-gpu-16x9.mp4",
    poster: "/demos/01-science-gpu-16x9.jpg",
    summary: "3D 四层架构解剖爆炸 → 算力损耗漏斗 → 加速飞轮 → 四象限矩阵 → 3D 吞吐柱阵 + IndexTTS2 解说",
  },
  {
    id: "business-moat",
    title: "商业与历史深度解说 · 增长护城河",
    tag: "16:9 羊皮纸一镜到底",
    aspect: "16:9",
    mode: "world-3d",
    bgm: "editorial-groove 114 BPM",
    duration: "35.7s",
    mp4: "/demos/02-business-moat-16x9.mp4",
    poster: "/demos/02-business-moat-16x9.jpg",
    summary: "像素卷宗线索连线板 → 13 年时代演进长轴 → 竞争四象限 → 复利飞轮 → 3D 留存柱阵 + IndexTTS2 解说",
  },
  {
    id: "explainer-flywheel",
    title: "全领域爆款科普 · 飞轮效应（竖屏）",
    tag: "9:16 羊皮纸视觉锤",
    aspect: "9:16",
    mode: "morph-hammer",
    bgm: "editorial-groove 114 BPM",
    duration: "28.1s",
    mp4: "/demos/03-explainer-flywheel-9x16.mp4",
    poster: "/demos/03-explainer-flywheel-9x16.jpg",
    summary: "竖屏原生编排：卷宗档案 → 3D 三层解剖 → 机械飞轮 → 留存漏斗 → 体素块原地长高为真 3D 柱阵",
  },
  {
    id: "ai-review",
    title: "AI 深度评测 · Claude Code（横屏）",
    tag: "16:9 暗夜视觉锤",
    aspect: "16:9",
    mode: "morph-hammer",
    bgm: "tech-pulse 120 BPM",
    duration: "32.8s",
    mp4: "/demos/04-ai-review-morph-16x9.mp4",
    poster: "/demos/04-ai-review-morph-16x9.jpg",
    summary: "Skill 装备槽 → 黑曜石终端 CLI → IDE 自动巡航补丁 → 红石自愈电路 → 3D 实测柱阵",
  },
  {
    id: "ai-workflow",
    title: "AI 高手工作流（竖屏）",
    tag: "9:16 羊皮纸视觉锤",
    aspect: "9:16",
    mode: "morph-hammer",
    bgm: "editorial-groove 114 BPM",
    duration: "30.0s",
    mp4: "/demos/05-ai-workflow-morph-9x16.mp4",
    poster: "/demos/05-ai-workflow-morph-9x16.jpg",
    summary: "500 字小作文 vs Skill 装备槽 → 终端修复 → IDE 补丁 → 红石自愈 → 3D 通过率柱阵",
  },
];

const STUDIO_THEMES: Array<{ value: BiomeThemeId; label: string }> = [
  { value: "dawn", label: "☾ 通用晨光" },
  { value: "hidden", label: "☾ 紫金秘境" },
  { value: "parchment", label: "☀ 羊皮纸" },
  { value: "sandstone", label: "☀ 晴昼砂岩" },
];

export const VideoStudioSection: React.FC = () => {
  const { playSound, resolveAsset } = useMcUi();
  const { push } = usePixelToast();

  const [demoId, setDemoId] = useState<string>(VOICED_DEMO_SHOWCASES[0].id);
  const [presetKey, setPresetKey] = useState<PresetKey>("science-explainer");
  const [aspectRatio, setAspectRatio] = useState<VideoAspectRatio>("16:9");
  const [stageTheme, setStageTheme] = useState<BiomeThemeId>("dawn");
  const [cameraMode, setCameraMode] = useState<"world-3d" | "morph-hammer" | "sequence">("morph-hammer");
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [showPresenter, setShowPresenter] = useState(true);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [liveAudio, setLiveAudio] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [frame, setFrame] = useState(0);
  const [speed, setSpeed] = useState<"1" | "0.5">("1");
  const [catalogFilter, setCatalogFilter] = useState<"all" | "explainer" | "agent" | "benchmark" | "creator">("all");

  const activeDemo =
    VOICED_DEMO_SHOWCASES.find((d) => d.id === demoId) ?? VOICED_DEMO_SHOWCASES[0];

  const storyboard: VoxelVideoStoryboard = VOXEL_VIDEO_PRESETS[presetKey];
  const fps = storyboard.fps || 30;
  const totalFrames = useMemo(
    () => storyboard.scenes.reduce((sum, s) => sum + Math.max(1, s.durationFrames), 0),
    [storyboard]
  );

  const audioCues = useMemo(() => extractStoryboardAudioCues(storyboard), [storyboard]);
  const issues = useMemo(() => validateStoryboard(storyboard), [storyboard]);

  const sceneOffsets = useMemo(() => {
    let cursor = 0;
    return storyboard.scenes.map((sc) => {
      const start = cursor;
      cursor += Math.max(1, sc.durationFrames);
      return { id: sc.id, label: sc.label ?? sc.type, start, end: cursor, type: sc.type };
    });
  }, [storyboard]);

  const activeSceneMeta =
    sceneOffsets.find((s) => frame >= s.start && frame < s.end) ?? sceneOffsets[0];

  // Deterministic preview clock when playing
  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let lastNow = performance.now();
    let acc = frame;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;
      const prevF = Math.floor(acc);
      acc = (acc + dt * fps * Number(speed)) % totalFrames;
      const nextF = Math.floor(acc);
      if (nextF !== prevF) {
        setFrame(nextF);
        if (liveAudio) {
          for (const cue of audioCues) {
            if (
              (nextF > prevF && cue.frame > prevF && cue.frame <= nextF) ||
              (nextF < prevF && (cue.frame > prevF || cue.frame <= nextF))
            ) {
              playSound(cue.sound, cue.channel);
            }
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, fps, speed, totalFrames, liveAudio, audioCues, playSound]);

  const switchPreset = (key: PresetKey) => {
    const next = VOXEL_VIDEO_PRESETS[key];
    setPresetKey(key);
    setAspectRatio(next.aspectRatio);
    setStageTheme(next.theme);
    setCameraMode(next.cameraMode ?? "world-3d");
    setShowPresenter(Boolean(next.presenter?.enabled));
    setShowSubtitles(Boolean(next.showSubtitles));
    setFrame(0);
    setPlaying(true);
    playSound("quest_pop");
  };

  const handleDownloadWav = () => {
    const durationSec = totalFrames / fps;
    const wavBytes = mixStoryboardSoundtrackToWav(storyboard, {
      durationSec,
      bgmVolume: 0.62,
      uiVolume: 0.6,
      sfxVolume: 0.86,
    });
    const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${storyboard.id}-soundtrack.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    playSound("achievement_chime");
    push({
      variant: "standard",
      title: `已导出立体声配乐：${storyboard.id}-soundtrack.wav`,
      subtitle: `动感 BGM + ${audioCues.length} 枚自动打点音效 · ${durationSec.toFixed(1)}s`,
      durationMs: 3000,
    });
  };

  const handleCopyJson = async () => {
    const text = JSON.stringify(
      { ...storyboard, aspectRatio, theme: stageTheme, cameraMode },
      null,
      2
    );
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
    playSound("toggle_on");
    push({
      variant: "standard",
      title: "已复制 Storyboard JSON",
      subtitle: "可直接交给豆包 / Claude 改写或喂给 render_video.mjs",
      durationMs: 2600,
    });
  };

  const renderCmd = `# 1) 在 .env.local 配置 INDEXTTS2_URL 后，合成旁白 + 锁帧 + 人声侧链闪避动感 BGM\nnode scripts/synthesize_voiceover.mjs --presets ${presetKey}\n\n# 2) 使用内置 Remotion 工程导出 1080p H.265（或本机 node scripts/render_video.mjs --preset ${presetKey}）\npnpm --dir remotion-studio exec remotion render ScienceExplainer16x9 ../out/${presetKey}.mp4 --codec h265`;

  const filteredCatalog = VOXEL_VIDEO_CATALOG.filter(
    (entry) => catalogFilter === "all" || entry.category === catalogFilter
  );

  return (
    <div className="wb-stack" style={{ gap: 22 }}>
      <SectionHeader
        icon="social_video_clapper"
        eyebrow="11 · VIDEO MOTION & AGENT STUDIO · v4.0"
        title="全领域视频演绎与有声成片工坊"
        description="覆盖硬核科普、历史商业深度解说、AI/Agent 实操评测与爆款短视频：内置 21 套象形情景母版、AE 3D 视觉锤（morph-hammer）与无限画布一镜到底（world-3d）双引擎、真 6 面 3D 体素图表、4 套立体声动感配乐与 IndexTTS2 声画同步配音流水线。"
        badgeText="21 ARCHETYPES · AE MORPH · VOICED"
      />

      {/* 5 Finished Voiced Demo Video Theater */}
      <PixelCardFrame
        mode="gilded"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontWeight: 900, fontSize: 14 }}>
              🎬 有声成品样片放映厅（IndexTTS2 口播 + 侧链闪避动感 BGM + Remotion 1080p 渲染）
            </span>
            <div className="wb-row" style={{ gap: 6 }}>
              <PixelBadge variant="legendary" size="sm">
                {activeDemo.tag}
              </PixelBadge>
              <PixelBadge variant="info" size="sm">
                {activeDemo.bgm} · {activeDemo.duration}
              </PixelBadge>
            </div>
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 14 }}>
          <div className="wb-row" style={{ gap: 8, flexWrap: "wrap" }}>
            {VOICED_DEMO_SHOWCASES.map((demo) => {
              const isSelected = demo.id === activeDemo.id;
              return (
                <McStoneButton
                  key={demo.id}
                  size="sm"
                  variant={isSelected ? "emerald" : "stone"}
                  label={`${demo.title.split(" · ")[0]} (${demo.aspect})`}
                  onClick={() => {
                    setDemoId(demo.id);
                    playSound("click");
                  }}
                />
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
              padding: 16,
              background: "var(--mc-bg-sunken)",
              border: "2px solid var(--mc-border-subtle)",
            }}
          >
            <video
              key={activeDemo.id}
              src={resolveAsset(activeDemo.mp4)}
              poster={resolveAsset(activeDemo.poster)}
              controls
              playsInline
              preload="metadata"
              style={{
                width: "100%",
                maxWidth: activeDemo.aspect === "9:16" ? 360 : 960,
                maxHeight: activeDemo.aspect === "9:16" ? 640 : 540,
                background: "#070D0F",
                border: "3px solid var(--mc-card-border-outer)",
                boxShadow: "var(--mc-shadow-lg)",
                display: "block",
              }}
            />
            <div style={{ textAlign: "center", maxWidth: 820 }}>
              <div style={{ fontWeight: 900, fontSize: 14.5, color: "var(--mc-text-primary)" }}>
                {activeDemo.title}
              </div>
              <div style={{ marginTop: 4, fontSize: 12.5, color: "var(--mc-text-secondary)", lineHeight: 1.5 }}>
                {activeDemo.summary}
              </div>
            </div>
          </div>
        </div>
      </PixelCardFrame>

      {/* Live Interactive Director Control Console */}
      <PixelCardFrame
        mode="gilded"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontWeight: 900, fontSize: 13.5 }}>
              实时互动导演台 · {storyboard.title}
            </span>
            <div className="wb-row" style={{ gap: 6 }}>
              <PixelBadge variant="info" size="sm">
                {activeSceneMeta?.label} · {formatTimecode(frame, fps)}
              </PixelBadge>
              <PixelBadge variant={issues.length === 0 ? "success" : "warning"} size="sm">
                {issues.length === 0 ? "校验 0 警告" : `${issues.length} 条提示`}
              </PixelBadge>
            </div>
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 14 }}>
          {/* Row 1: All 8 Presets */}
          <div className="wb-row" style={{ gap: 6, flexWrap: "wrap" }}>
            {(
              [
                ["science-explainer", "硬核科普 16:9"],
                ["business-commentary", "商业解说 16:9"],
                ["explainer-short", "爆款科普 9:16"],
                ["morph-hammer-review", "AI 视觉锤 16:9"],
                ["morph-hammer-short", "AI 视觉锤 9:16"],
                ["claude-review", "AI 一镜到底 16:9"],
                ["vertical-short", "AI 一镜到底 9:16"],
                ["arena-benchmark", "双模型横评"],
              ] as Array<[PresetKey, string]>
            ).map(([k, lbl]) => (
              <McStoneButton
                key={k}
                size="sm"
                variant={presetKey === k ? "gold" : "stone"}
                label={lbl}
                onClick={() => switchPreset(k)}
              />
            ))}
          </div>

          {/* Row 2: Aspect + Theme + Director Mode */}
          <div className="wb-row" style={{ justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <SegmentedControl<VideoAspectRatio>
              size="sm"
              accent="emerald"
              value={aspectRatio}
              onChange={(v) => {
                setAspectRatio(v);
                playSound("tick");
              }}
              options={[
                { value: "16:9", label: "16:9 横屏" },
                { value: "9:16", label: "9:16 竖屏" },
              ]}
            />

            <SegmentedControl<BiomeThemeId>
              size="sm"
              accent="amethyst"
              value={stageTheme}
              onChange={(t) => {
                setStageTheme(t);
                playSound("tick");
              }}
              options={STUDIO_THEMES}
            />

            <SegmentedControl<"morph-hammer" | "world-3d" | "sequence">
              size="sm"
              accent="gold"
              value={cameraMode}
              onChange={(m) => {
                setCameraMode(m);
                playSound("tick");
              }}
              options={[
                { value: "morph-hammer", label: "AE 视觉锤" },
                { value: "world-3d", label: "3D 一镜到底" },
                { value: "sequence", label: "2D 切镜" },
              ]}
            />
          </div>

          {/* Row 3: Toggles & Actions */}
          <div className="wb-row" style={{ justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div className="wb-row" style={{ gap: 8, flexWrap: "wrap" }}>
              <McStoneButton
                size="sm"
                variant={playing ? "gold" : "emerald"}
                leftIcon={playing ? "minus" : "play"}
                label={playing ? "暂停" : "播放"}
                onClick={() => {
                  setPlaying((p) => !p);
                  playSound("click");
                }}
              />
              <SegmentedControl<"1" | "0.5">
                size="sm"
                value={speed}
                onChange={setSpeed}
                options={[
                  { value: "1", label: "1×" },
                  { value: "0.5", label: "0.5×" },
                ]}
              />
              <McStoneButton
                size="sm"
                variant={showSafeZone ? "redstone" : "stone"}
                label={showSafeZone ? "安全区：开" : "安全区：关"}
                onClick={() => setShowSafeZone((v) => !v)}
              />
              <McStoneButton
                size="sm"
                variant={showPresenter ? "amethyst" : "stone"}
                label={showPresenter ? "博主挂件：开" : "博主挂件：关"}
                onClick={() => setShowPresenter((v) => !v)}
              />
              <McStoneButton
                size="sm"
                variant={showSubtitles ? "gold" : "stone"}
                label={showSubtitles ? "成品字幕：开" : "成品字幕：关"}
                onClick={() => setShowSubtitles((v) => !v)}
              />
              <McStoneButton
                size="sm"
                variant={liveAudio ? "emerald" : "stone"}
                leftIcon={liveAudio ? "volume-on" : "volume-off"}
                label={liveAudio ? "随帧音效：开" : "随帧音效：关"}
                onClick={() => setLiveAudio((v) => !v)}
              />
            </div>

            <div className="wb-row" style={{ gap: 8 }}>
              <McStoneButton
                size="sm"
                variant="plaque"
                leftIcon="copy"
                label="复制分镜 JSON"
                onClick={handleCopyJson}
              />
              <McStoneButton
                size="sm"
                variant="gold"
                leftIcon="volume-on"
                label="导出立体声配乐 WAV"
                onClick={handleDownloadWav}
              />
            </div>
          </div>

          {/* Stage Viewport */}
          <div
            className="wb-preview-stage"
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              padding: 18,
              background: "var(--mc-bg-sunken)",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: aspectRatio === "9:16" ? 390 : 1080,
                border: "4px solid var(--mc-card-border-outer)",
                boxShadow: "var(--mc-shadow-lg)",
                overflow: "hidden",
              }}
            >
              <StoryboardPlayer
                storyboard={storyboard}
                aspectRatio={aspectRatio}
                theme={stageTheme}
                cameraMode={cameraMode}
                showSafeZone={showSafeZone}
                showPresenter={showPresenter}
                showSubtitles={showSubtitles}
                frame={frame}
                fps={fps}
              />
            </div>
          </div>

          {/* Global Timeline Scrubber & Scene Beat Jumps */}
          <div className="wb-stack" style={{ gap: 10 }}>
            <PixelSlider
              label={`全局帧控制 (${frame} / ${totalFrames} f · ${MC_BIOME_THEMES[stageTheme].label})`}
              min={0}
              max={Math.max(1, totalFrames - 1)}
              step={1}
              value={frame}
              onChange={(v) => {
                setPlaying(false);
                setFrame(v);
              }}
              unit=" f"
              accent="gold"
            />
            <div className="wb-row" style={{ gap: 8, flexWrap: "wrap" }}>
              {sceneOffsets.map((sc, idx) => {
                const active = activeSceneMeta?.id === sc.id;
                return (
                  <McStoneButton
                    key={sc.id}
                    size="sm"
                    variant={active ? "emerald" : "plaque"}
                    label={`0${idx + 1} ${sc.label}`}
                    onClick={() => {
                      setPlaying(false);
                      setFrame(sc.start + Math.min(28, Math.floor((sc.end - sc.start) / 2)));
                      playSound("tick");
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </PixelCardFrame>

      {/* One-Command Voiced MP4 Export Snippet */}
      <CodeSnippetBox
        title="IndexTTS2 声画同步配音 + 动感 BGM + Remotion / 本机一键直出命令"
        language="BASH"
        code={renderCmd}
      />

      {/* Agent Figurative Routing Catalog */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontWeight: 900, fontSize: 13.5 }}>
              Agent 全领域象形路由目录 · public/video-catalog.json（{VOXEL_VIDEO_CATALOG.length} 套母版）
            </span>
            <SegmentedControl<"all" | "explainer" | "agent" | "benchmark" | "creator">
              size="sm"
              value={catalogFilter}
              onChange={setCatalogFilter}
              options={[
                { value: "all", label: "全部 (21)" },
                { value: "explainer", label: "科普/解说 (6)" },
                { value: "agent", label: "Agent 还原 (9)" },
                { value: "benchmark", label: "3D/横评 (4)" },
                { value: "creator", label: "博主包装 (2)" },
              ]}
            />
          </div>
        }
      >
        <div className="wb-grid-auto-lg" style={{ gap: 14 }}>
          {filteredCatalog.map((entry) => (
            <div
              key={entry.type}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                padding: 14,
                background: "var(--mc-bg-sunken)",
                border: "2px solid var(--mc-card-border-outer)",
                boxShadow: "inset 1px 1px 0 var(--mc-divider)",
              }}
            >
              <div className="wb-row" style={{ justifyContent: "space-between" }}>
                <span style={{ fontWeight: 900, fontSize: 14, color: "var(--mc-text-primary)" }}>
                  {entry.title}
                </span>
                <PixelBadge
                  variant={
                    entry.category === "explainer"
                      ? "success"
                      : entry.category === "agent"
                        ? "epic"
                        : entry.category === "benchmark"
                          ? "legendary"
                          : "info"
                  }
                  size="sm"
                  marquee={false}
                >
                  {entry.category}
                </PixelBadge>
              </div>
              <div
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 11,
                  color: "var(--mc-accent)",
                }}
              >
                {entry.type} · {entry.componentName} · ~{entry.defaultDurationSec}s
              </div>
              <div style={{ fontSize: 12, color: "var(--mc-text-secondary)", lineHeight: 1.5 }}>
                <strong style={{ color: "var(--mc-text-primary)" }}>何时使用：</strong>
                {entry.narrativeIntent}
              </div>
              <div style={{ fontSize: 12, color: "var(--mc-text-secondary)", lineHeight: 1.5 }}>
                <strong style={{ color: "var(--mc-green)" }}>画面变化：</strong>
                {entry.visualChange}
              </div>
              <div style={{ fontSize: 11.5, color: "var(--mc-redstone)", lineHeight: 1.45 }}>
                <strong>避坑：</strong>
                {entry.antiPattern}
              </div>
            </div>
          ))}
        </div>
      </PixelCardFrame>
    </div>
  );
};
