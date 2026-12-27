import React, { useState } from "react";
import {
  GildedOctagonPanel,
  McStoneButton,
  PixelBadge,
  PixelCardFrame,
  PixelIcon,
  SegmentedControl,
  useMcUi,
  usePixelToast,
} from "../../lib";
import { AGENT_PROMPT_TEMPLATES } from "../agentPrompts";
import type { AgentPromptTemplate } from "../agentPrompts";
import { SectionHeader } from "../SectionHeader";

export const AgentPromptHubSection: React.FC = () => {
  const { playSound } = useMcUi();
  const { push } = usePixelToast();
  const [selectedId, setSelectedId] = useState<AgentPromptTemplate["id"]>("all-in-one");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const active =
    AGENT_PROMPT_TEMPLATES.find((item) => item.id === selectedId) ?? AGENT_PROMPT_TEMPLATES[0];

  const copyText = async (id: string, text: string, title: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedId(id);
    playSound("achievement_chime");
    push({
      variant: "standard",
      title: `已复制：${title}`,
      subtitle: "直接粘贴发给豆包 / Claude / Cursor / ChatGPT 即可开干！",
      durationMs: 3200,
    });
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === id ? null : cur));
    }, 2200);
  };

  return (
    <div className="wb-stack" style={{ gap: 22 }}>
      <SectionHeader
        icon="dev_ai_spark_core"
        eyebrow="12 · AGENT-FRIENDLY PROMPT HUB · ONE-CLICK COPY"
        title="复制给 AI Agent 的全能通吃提示词"
        description="面向豆包、Claude、ChatGPT、Cursor、Kimi 等任意 AI 助手设计：一键复制下方提示词发给它，即可直接调动本规范里的全部能力——无论是 React/博客/官网 UI 像素风重构、游戏 HUD 与背包系统，还是把口播稿编排为 21 套全领域母版 + AE 视觉锤 + IndexTTS2 配音的 1080p 视频。"
        badgeText="DOUBAO · CLAUDE · CURSOR READY"
      />

      {/* Hero One-Click Copy Banner */}
      <GildedOctagonPanel padding="20px 24px">
        <div
          className="wb-row"
          style={{
            justifyContent: "space-between",
            alignItems: "center",
            gap: 18,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16, minWidth: 260, flex: 1 }}>
            <div
              style={{
                width: 56,
                height: 56,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "var(--mc-bg-sunken)",
                border: "3px solid var(--mc-accent)",
                flexShrink: 0,
              }}
            >
              <PixelIcon name="alchemy_tome_enchanted" size={34} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontWeight: 900, fontSize: 16, color: "var(--mc-text-primary)" }}>
                  懒人最快用法：直接点右侧按钮，粘贴给豆包 / Claude 就能通吃全站能力
                </span>
                <PixelBadge variant="legendary" size="sm">
                  {AGENT_PROMPT_TEMPLATES[0].prompt.length} 字完整版
                </PixelBadge>
              </div>
              <div style={{ marginTop: 4, fontSize: 13, color: "var(--mc-text-secondary)", lineHeight: 1.5 }}>
                已内置：116+ 组件与 7 套日夜主题路由、21 套全领域视频母版、7 种 AE 视觉锤、4 套立体声动感 BGM、IndexTTS2 声画同步与 Remotion / 本机一键渲染命令。
              </div>
            </div>
          </div>

          <McStoneButton
            size="lg"
            variant="emerald"
            leftIcon={copiedId === "hero-all" ? "check" : "copy"}
            label={copiedId === "hero-all" ? "已复制！快去粘贴给 Agent" : "一键复制「全能通吃」提示词"}
            onClick={() =>
              copyText("hero-all", AGENT_PROMPT_TEMPLATES[0].prompt, "全能通吃终极提示词")
            }
          />
        </div>
      </GildedOctagonPanel>

      {/* 4 Scenario Tabs + Preview */}
      <PixelCardFrame
        mode="gilded"
        header={
          <div
            className="wb-row"
            style={{ justifyContent: "space-between", alignItems: "center", width: "100%", gap: 12, flexWrap: "wrap" }}
          >
            <SegmentedControl<AgentPromptTemplate["id"]>
              size="sm"
              accent="gold"
              value={selectedId}
              onChange={(v) => {
                setSelectedId(v);
                playSound("tick");
              }}
              options={[
                { value: "all-in-one", label: "🔥 全能通吃" },
                { value: "video-director", label: "🎬 专攻做视频" },
                { value: "ui-refactor", label: "🧱 专攻 UI 重构" },
                { value: "online-url", label: "🌐 联网直连 (llms.txt)" },
              ]}
            />
            <div className="wb-row" style={{ gap: 8 }}>
              <PixelBadge variant="info" size="sm">
                {active.prompt.length} 字符
              </PixelBadge>
              <McStoneButton
                size="sm"
                variant="gold"
                leftIcon={copiedId === active.id ? "check" : "copy"}
                label={copiedId === active.id ? "已复制当前提示词" : "复制当前提示词"}
                onClick={() => copyText(active.id, active.prompt, active.title)}
              />
            </div>
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 14 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <PixelBadge variant="success" size="sm">
                {active.badge}
              </PixelBadge>
              <span style={{ fontWeight: 900, fontSize: 15.5, color: "var(--mc-text-primary)" }}>
                {active.title}
              </span>
            </div>
            <div style={{ fontSize: 13.5, color: "var(--mc-text-secondary)", lineHeight: 1.55 }}>
              {active.subtitle}
            </div>
            <div style={{ fontSize: 12.5, color: "var(--mc-text-muted)" }}>
              适配工具：<strong style={{ color: "var(--mc-text-primary)" }}>{active.targetTools}</strong>
            </div>
          </div>

          {/* Example Follow-Up Prompts */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 10,
            }}
          >
            {active.useCases.map((uc, idx) => (
              <div
                key={idx}
                style={{
                  padding: "10px 12px",
                  background: "var(--mc-bg-sunken)",
                  border: "2px solid var(--mc-border-subtle)",
                  fontSize: 12.5,
                  color: "var(--mc-text-primary)",
                  lineHeight: 1.5,
                }}
              >
                <span style={{ color: "var(--mc-accent)", fontWeight: 900, marginRight: 6 }}>
                  示例 {idx + 1}:
                </span>
                {uc}
              </div>
            ))}
          </div>

          {/* Raw Copyable Prompt Box */}
          <pre
            style={{
              margin: 0,
              padding: "16px 18px",
              maxHeight: 440,
              overflow: "auto",
              background: "#0A1114",
              color: "#E8F3F0",
              border: "3px solid var(--mc-card-border-outer)",
              fontFamily: "var(--mc-font-mono)",
              fontSize: 12.5,
              lineHeight: 1.65,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {active.prompt}
          </pre>
        </div>
      </PixelCardFrame>

      {/* Machine-Readable Endpoints for Autonomous Agents */}
      <PixelCardFrame
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 900, fontSize: 13.5 }}>
              机器可读直连文件（支持联网 Agent / IDE Rule / Skill 自动发现）
            </span>
            <PixelBadge variant="info" size="sm">
              LLMS.TXT STANDARD
            </PixelBadge>
          </div>
        }
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 12,
          }}
        >
          {[
            {
              title: "llms.txt（全站总规范索引）",
              url: "https://wp-x.github.io/voxel-mc-ui/llms.txt",
              desc: "遵循 llms.txt 协议，单文件概括全部组件、7 套主题、21 套视频母版、视觉锤与出片命令。",
            },
            {
              title: "video-catalog.json（21 母版目录）",
              url: "https://wp-x.github.io/voxel-mc-ui/video-catalog.json",
              desc: "机器可读 JSON：包含 21 套母版语义意图、字数预算、默认参数与 8 套官方预设。",
            },
            {
              title: "AGENT_PROMPT.md（完整系统提示词）",
              url: "https://wp-x.github.io/voxel-mc-ui/AGENT_PROMPT.md",
              desc: "纯 Markdown 完整版提示词，可直接 curl 下载或配置为 Cursor / Claude Project 规则。",
            },
          ].map((item) => (
            <div
              key={item.url}
              style={{
                padding: 14,
                background: "var(--mc-bg-sunken)",
                border: "2px solid var(--mc-border-subtle)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontWeight: 900, fontSize: 13.5, color: "var(--mc-text-primary)" }}>
                  {item.title}
                </div>
                <div style={{ marginTop: 4, fontSize: 12.5, color: "var(--mc-text-secondary)", lineHeight: 1.5 }}>
                  {item.desc}
                </div>
              </div>
              <div className="wb-row" style={{ justifyContent: "space-between", gap: 8 }}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 11.5,
                    color: "var(--mc-accent)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.url.replace("https://wp-x.github.io/voxel-mc-ui/", "/")}
                </a>
                <McStoneButton
                  size="sm"
                  variant="stone"
                  leftIcon={copiedId === item.url ? "check" : "copy"}
                  label={copiedId === item.url ? "已复制" : "复制链接"}
                  onClick={() => copyText(item.url, item.url, item.title)}
                />
              </div>
            </div>
          ))}
        </div>
      </PixelCardFrame>
    </div>
  );
};
