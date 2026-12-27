import React from "react";
import { PixelIcon, easeOutCubic, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps, RarityTier } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { PixelSparkles } from "../../feedback/PixelSparkles";
import { ItemSlot } from "../../hud/ItemSlot";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { PixelCardFrame } from "../../surfaces/PixelCardFrame";
import { ActionCursor } from "../stage/ActionCursor";
import { useVideoStage } from "../stage/VideoStage";
import { getTypedText, isCaretVisible } from "../types";

export interface WorkspaceSkillChip {
  label: string;
  kind: "file" | "skill" | "mcp";
}

export interface WorkspaceSimulationSceneProps extends MotionTimelineProps, McBaseProps {
  variant: "copy-paste-vs-agent" | "essay-vs-skill";
  switchFrame?: number;
  oldWindowTitle?: string;
  newWindowTitle?: string;
  targetFile?: string;
  slashCommand?: string;
  skillChips?: WorkspaceSkillChip[];
  outcomeLines?: string[];
  resultBadge?: string;
}

const CRT_SCREEN_STYLE: React.CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(0deg, rgba(255,255,255,0.024) 0 2px, transparent 2px 4px)",
  backgroundColor: "#070C0E",
  color: "#F4F9F7",
  boxShadow: "inset 4px 4px 0 #030607, inset -2px -2px 0 rgba(154,181,179,0.12)",
};

const CHIP_META: Record<
  WorkspaceSkillChip["kind"],
  { color: string; tag: string; roleZh: string; icon: CustomIconName; rarity: RarityTier }
> = {
  file: { color: "#5AC8FA", tag: "@RULE", roleZh: "项目铁律", icon: "map_scroll", rarity: "epic" },
  skill: { color: "#FFD54F", tag: "SKILL", roleZh: "审查技能", icon: "alchemy_tome_enchanted", rarity: "legendary" },
  mcp: { color: "#C59BFF", tag: "MCP", roleZh: "仓库工具", icon: "dev_puzzle_plugin", rarity: "epic" },
};

const SKELETON_ROWS = [
  { w: "94%", c: "#9AB5B3" },
  { w: "86%", c: "#FFD54F" },
  { w: "96%", c: "#9AB5B3" },
  { w: "78%", c: "#EF5350" },
  { w: "92%", c: "#EF5350" },
  { w: "84%", c: "#EF5350" },
  { w: "97%", c: "#EF5350" },
  { w: "72%", c: "#FF8F8C" },
];

/**
 * Figurative VoxelMC workflow simulation comparing manual failure vs. Agent/Skill mastery.
 * Uses authentic VoxelMC sculpted surfaces, 3D ItemSlot rune cartridges, ParticleBurst sparks,
 * and pictographic visual states (zero prose essay walls).
 */
export const WorkspaceSimulationScene: React.FC<WorkspaceSimulationSceneProps> = ({
  variant,
  switchFrame = 56,
  oldWindowTitle,
  newWindowTitle,
  targetFile = "src/payment/webhook.ts",
  slashCommand = "/review #109",
  skillChips = [
    { label: "CLAUDE.md", kind: "file" },
    { label: "review.skill", kind: "skill" },
    { label: "github-mcp", kind: "mcp" },
  ],
  outcomeLines,
  resultBadge = "✓ 64/64 PASS",
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? switchFrame + 44 : (controlledFrame ?? stage.frame);
  const isNewPhase = f >= switchFrame || staticMode;
  const phaseAge = Math.max(0, f - switchFrame);
  const phasePop = isNewPhase
    ? evaluateSpring({ frame: phaseAge, fps, damping: 14, stiffness: 215, mass: 0.74 })
    : evaluateSpring({ frame: f, fps, damping: 15, stiffness: 205, mass: 0.76 });

  const fileBase = targetFile.split("/").pop() ?? "webhook.ts";

  if (variant === "copy-paste-vs-agent") {
    if (!isNewPhase) {
      // Phase 1: Dual sculpted Voxel windows — Web Chat -> Copy-Paste -> Editor Explodes
      const dropAt = Math.min(switchFrame - 14, 28);
      const dropped = f >= dropAt;
      const packetT = easeOutCubic(Math.max(0, Math.min(1, (f - 8) / Math.max(1, dropAt - 8))));
      const shakeX = dropped && f < dropAt + 14 ? Math.sin(f * 2.8) * 8 : 0;

      return (
        <div
          className={className}
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: stage.isPortrait ? "center" : "space-between",
            gap: stage.isPortrait ? 24 : 20,
            boxSizing: "border-box",
            ...style,
          }}
        >
          {/* Mode Banner */}
          <div
            style={{
              flexShrink: 0,
              display: "inline-flex",
              alignItems: "center",
              gap: 14,
              padding: stage.isPortrait ? "14px 28px" : "14px 32px",
              background: "#EF5350",
              color: "#FFFFFF",
              border: "4px solid #0A1011",
              boxShadow: "inset 2px 2px 0 rgba(255,255,255,0.28), 0 7px 0 #0A1011",
              fontSize: stage.isPortrait ? 28 : 28,
              fontWeight: 900,
              letterSpacing: "0.03em",
            }}
          >
            <PixelIcon name="dev_bug_beetle" size={34} />
            <span>老办法 · 人肉复制粘贴 ⌘C → ⌘V</span>
          </div>

          <div
            style={{
              position: "relative",
              flex: stage.isPortrait ? undefined : 1,
              minHeight: 0,
              width: "100%",
              maxWidth: stage.isPortrait ? 980 : "100%",
              display: "grid",
              gridTemplateColumns: stage.isPortrait ? "1fr" : "1fr 1fr",
              gap: stage.isPortrait ? 26 : 32,
              alignItems: stage.isPortrait ? undefined : "stretch",
              opacity: Math.min(1, 0.45 + phasePop * 0.9),
              transform: `scale(${(0.95 + phasePop * 0.05).toFixed(3)})`,
            }}
          >
            {/* Web Chat Window */}
            <PixelCardFrame
              mode="standard"
              padding={0}
              style={stage.isPortrait ? undefined : { height: "100%" }}
              header={
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", gap: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <PixelIcon name="site_globe_network" size={stage.isPortrait ? 32 : 32} />
                    <span style={{ fontSize: stage.isPortrait ? 24 : 25, fontWeight: 900 }}>
                      {oldWindowTitle ?? "Web Chat · 浏览器"}
                    </span>
                  </div>
                  <span
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: stage.isPortrait ? 18 : 18,
                      fontWeight: 900,
                      padding: "4px 12px",
                      background: "#3E2626",
                      color: "#FF8F8C",
                      border: "2px solid #EF5350",
                    }}
                  >
                    🔒 无仓库视野
                  </span>
                </div>
              }
            >
              <div
                style={{
                  ...CRT_SCREEN_STYLE,
                  flex: stage.isPortrait ? undefined : 1,
                  padding: stage.isPortrait ? "28px 26px" : "30px 30px",
                  minHeight: stage.isPortrait ? 340 : 0,
                  fontFamily: "var(--mc-font-mono)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: stage.isPortrait ? "flex-start" : "space-between",
                  gap: 18,
                  boxSizing: "border-box",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div style={{ fontSize: stage.isPortrait ? 20 : 21, color: "#9AB5B3", fontWeight: 800 }}>
                    # isolated-snippet.ts
                  </div>
                  <div
                    style={{
                      padding: stage.isPortrait ? "22px 22px" : "26px 26px",
                      background: "#0E1A1E",
                      border: "3px solid #5AC8FA",
                      color: "#E4F6FA",
                      fontSize: stage.isPortrait ? 24 : 25,
                      lineHeight: 1.75,
                    }}
                  >
                    <div>export async function pay(id) &#123;</div>
                    <div style={{ color: "#FFD54F", fontWeight: 900 }}>  await charge(id);</div>
                    <div style={{ color: "#9AB5B3" }}>  // missing lock</div>
                    <div>&#125;</div>
                  </div>
                </div>
                <div
                  style={{
                    marginTop: "auto",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 12,
                    padding: stage.isPortrait ? 0 : "16px 20px",
                    background: stage.isPortrait ? "transparent" : "rgba(255,213,79,0.08)",
                    border: stage.isPortrait ? "none" : "2px solid rgba(255,213,79,0.4)",
                    fontSize: stage.isPortrait ? 22 : 22,
                    color: "#FFD54F",
                    fontWeight: 900,
                  }}
                >
                  <PixelIcon name="warning" size={stage.isPortrait ? 24 : 28} color="#FFD54F" />
                  <span>盲猜代码 · 看不到数据库与测试</span>
                </div>
              </div>
            </PixelCardFrame>

            {/* Editor Window */}
            <div
              style={{
                transform: `translateX(${shakeX.toFixed(1)}px)`,
                ...(stage.isPortrait ? {} : { height: "100%", display: "flex", flexDirection: "column" as const }),
              }}
            >
              <PixelCardFrame
                mode={dropped ? "redstone" : "standard"}
                padding={0}
                style={stage.isPortrait ? undefined : { height: "100%", flex: 1 }}
                header={
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", gap: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <PixelIcon name="code" size={stage.isPortrait ? 32 : 32} />
                      <span
                        style={{
                          fontSize: stage.isPortrait ? 24 : 25,
                          fontWeight: 900,
                          color: dropped ? "#F4F9F7" : "var(--mc-text-primary)",
                        }}
                      >
                        Editor · {fileBase}
                      </span>
                    </div>
                    <span
                      style={{
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: stage.isPortrait ? 18 : 18,
                        fontWeight: 900,
                        padding: "4px 12px",
                        background: dropped ? "#EF5350" : "#2D3C40",
                        color: "#FFFFFF",
                        border: "2px solid #0A1011",
                      }}
                    >
                      {dropped ? "✗ 3 ERRORS" : "WAITING"}
                    </span>
                  </div>
                }
              >
                <div
                  style={{
                    ...CRT_SCREEN_STYLE,
                    flex: stage.isPortrait ? undefined : 1,
                    padding: stage.isPortrait ? "28px 26px" : "30px 30px",
                    minHeight: stage.isPortrait ? 340 : 0,
                    fontFamily: "var(--mc-font-mono)",
                    display: "flex",
                    flexDirection: "column",
                    gap: stage.isPortrait ? 14 : 18,
                    position: "relative",
                    boxSizing: "border-box",
                  }}
                >
                  <div style={{ fontSize: stage.isPortrait ? 22 : 24, color: "#9AB5B3" }}>
                    01  import &#123; charge &#125; from &quot;./pg&quot;
                  </div>
                  <div
                    style={{
                      fontSize: stage.isPortrait ? 22 : 24,
                      padding: stage.isPortrait ? "10px 14px" : "14px 18px",
                      background: dropped ? "rgba(239,83,80,0.22)" : "rgba(255,255,255,0.05)",
                      borderBottom: dropped ? "4px wavy #EF5350" : "2px dashed #384A4F",
                      color: dropped ? "#FF8F8C" : "#7F9693",
                      fontWeight: dropped ? 900 : 700,
                    }}
                  >
                    02  {dropped ? "await charge(id)  // TS2345" : "// paste code here..."}
                  </div>
                  <div
                    style={{
                      fontSize: stage.isPortrait ? 22 : 24,
                      padding: stage.isPortrait ? "10px 14px" : "14px 18px",
                      background: dropped ? "rgba(239,83,80,0.16)" : "transparent",
                      color: dropped ? "#FF8F8C" : "#6A7D7B",
                      fontWeight: dropped ? 900 : 700,
                    }}
                  >
                    03  {dropped ? "db.insert(order)  // DUP_KEY" : ""}
                  </div>

                  {dropped && (
                    <div
                      style={{
                        marginTop: "auto",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 14,
                        padding: stage.isPortrait ? "14px 18px" : "18px 22px",
                        background: "rgba(239,83,80,0.22)",
                        border: "3px solid #EF5350",
                        color: "#FF8F8C",
                        fontSize: stage.isPortrait ? 22 : 23,
                        fontWeight: 900,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <PixelIcon name="dev_bug_beetle" size={stage.isPortrait ? 40 : 38} />
                        <span>↻ 人肉搬运报错 · 第 14 轮</span>
                      </div>
                    </div>
                  )}
                </div>
              </PixelCardFrame>
            </div>

            {/* Flying Voxel Clipboard Crate */}
            {!dropped && f >= 8 && (
              <div
                style={{
                  position: "absolute",
                  left: stage.isPortrait ? "50%" : `${(26 + packetT * 48).toFixed(1)}%`,
                  top: stage.isPortrait ? `${(24 + packetT * 48).toFixed(1)}%` : "48%",
                  transform: "translate(-50%, -50%) translateZ(46px)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "14px 24px",
                  background: "linear-gradient(180deg, #FFE066 0%, #D99B16 100%)",
                  color: "#141004",
                  border: "4px solid #0A1011",
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 24,
                  fontWeight: 900,
                  boxShadow: "inset 2px 2px 0 rgba(255,255,255,0.5), 0 8px 22px rgba(0,0,0,0.55)",
                  zIndex: 10,
                }}
              >
                <PixelIcon name="copy" size={24} color="#141004" />
                <span>⌘C ➔ ⌘V</span>
              </div>
            )}
          </div>

          {!stage.isPortrait && (
            <div
              style={{
                flexShrink: 0,
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 26px",
                background: "rgba(24, 12, 14, 0.88)",
                border: `3px solid ${dropped ? "#EF5350" : "#5A3030"}`,
                fontFamily: "var(--mc-font-mono)",
                fontSize: 21,
                fontWeight: 900,
                boxSizing: "border-box",
              }}
            >
              <span style={{ color: "#FF8F8C" }}>
                ⚠ MANUAL LOOP · 无数据库上下文 · 无自动测试闭环
              </span>
              <span style={{ color: "#FFD54F" }}>
                {dropped ? "COST: 37.5 MIN / 14 ROUNDS" : "COPYING SNIPPET..."}
              </span>
            </div>
          )}

          <ActionCursor
            frame={f}
            fps={fps}
            waypoints={
              stage.isPortrait
                ? [
                    { frame: 6, xPercent: 44, yPercent: 32 },
                    { frame: dropAt, xPercent: 78, yPercent: 72, click: true, label: "⌘V 粘贴", accent: "pink" },
                  ]
                : [
                    { frame: 6, xPercent: 28, yPercent: 52 },
                    { frame: dropAt, xPercent: 84, yPercent: 58, click: true, label: "⌘V 粘贴", accent: "pink" },
                  ]
            }
          />
        </div>
      );
    }

    // Phase 2: Unified Gilded Voxel Repo Workbench
    const scanT = staticMode ? 1 : easeOutCubic(Math.min(1, phaseAge / 20));
    const patched = phaseAge >= 18 || staticMode;
    const testT = staticMode ? 1 : easeOutCubic(Math.min(1, Math.max(0, phaseAge - 22) / 18));
    const filledSegs = Math.round(testT * 12);

    const repoNodes: Array<{ icon: CustomIconName; name: string; sub: string; tag: string; color: string }> = [
      { icon: "code", name: fileBase, sub: targetFile, tag: "SRC", color: "#5AC8FA" },
      { icon: "dev_database_stack", name: "postgres-mcp", sub: "duplicate_events", tag: "12 HITS", color: "#C59BFF" },
      { icon: "map_scroll", name: "CLAUDE.md", sub: "idempotency rules", tag: "ACTIVE", color: "#FFD54F" },
    ];

    return (
      <div
        className={className}
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: stage.isPortrait ? "center" : "space-between",
          gap: stage.isPortrait ? 24 : 20,
          boxSizing: "border-box",
          opacity: Math.min(1, 0.45 + phasePop * 0.9),
          transform: `translateY(${((1 - phasePop) * 26).toFixed(1)}px) scale(${(0.95 + phasePop * 0.05).toFixed(3)})`,
          ...style,
        }}
      >
        <div
          style={{
            flexShrink: 0,
            display: "inline-flex",
            alignItems: "center",
            gap: 14,
            padding: stage.isPortrait ? "14px 28px" : "14px 32px",
            background: "#4EE89B",
            color: "#062115",
            border: "4px solid #0A1011",
            boxShadow: "inset 2px 2px 0 rgba(255,255,255,0.45), 0 7px 0 #0A1011",
            fontSize: stage.isPortrait ? 28 : 28,
            fontWeight: 900,
          }}
        >
          <PixelIcon name="dev_ai_spark_core" size={34} />
          <span>Claude CLI · 直连仓库闭环</span>
        </div>

        <div
          style={{
            position: "relative",
            flex: stage.isPortrait ? undefined : 1,
            minHeight: 0,
            width: "100%",
            maxWidth: stage.isPortrait ? 980 : "100%",
            display: stage.isPortrait ? undefined : "flex",
            flexDirection: stage.isPortrait ? undefined : "column",
          }}
        >
          <PixelSparkles color="green" count={8} size={16} frame={f} fps={fps} seed="wb-agent" />
          <GildedOctagonPanel
            chamfer={16}
            crownGems
            marquee
            accentColor="#4EE89B"
            staticMode={staticMode}
            height={stage.isPortrait ? undefined : "100%"}
            padding={stage.isPortrait ? "28px 26px" : "28px 34px"}
            style={stage.isPortrait ? undefined : { boxSizing: "border-box" }}
          >
            {/* Header */}
            <div style={{ flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, marginBottom: 22 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <PixelIcon name="dev_terminal_window" size={44} />
                <span style={{ fontSize: 30, fontWeight: 900, color: "var(--mc-text-primary)" }}>
                  {newWindowTitle ?? `Voxel IDE · ${fileBase}`}
                </span>
              </div>
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 20,
                  fontWeight: 900,
                  padding: "6px 16px",
                  background: patched ? "#4EE89B" : "#FFD54F",
                  color: "#062115",
                  border: "3px solid #0A1011",
                }}
              >
                {patched ? "✓ AUTO-FIXED" : "◎ SCANNING"}
              </span>
            </div>

            <div
              style={{
                flex: stage.isPortrait ? undefined : 1,
                minHeight: 0,
                display: "grid",
                gridTemplateColumns: stage.isPortrait ? "1fr" : "350px minmax(0, 1fr)",
                gap: stage.isPortrait ? 20 : 28,
                alignItems: stage.isPortrait ? undefined : "stretch",
              }}
            >
              {/* Repo Context Tree */}
              <div
                style={{
                  display: "flex",
                  flexDirection: stage.isPortrait ? "row" : "column",
                  justifyContent: stage.isPortrait ? "flex-start" : "space-between",
                  gap: stage.isPortrait ? 12 : 16,
                  flexWrap: stage.isPortrait ? "wrap" : "nowrap",
                }}
              >
                {repoNodes.map((n) => (
                  <div
                    key={n.name}
                    style={{
                      flex: stage.isPortrait ? "1 1 280px" : 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      padding: stage.isPortrait ? "14px 16px" : "20px 20px",
                      background: "#0B1316",
                      border: `3px solid ${n.color}`,
                      boxShadow: "3px 3px 0 #0A1011",
                      boxSizing: "border-box",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                      <PixelIcon name={n.icon} size={stage.isPortrait ? 34 : 42} />
                      <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                        <span
                          style={{
                            fontFamily: "var(--mc-font-mono)",
                            fontSize: stage.isPortrait ? 20 : 22,
                            fontWeight: 900,
                            color: "#F4F9F7",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {n.name}
                        </span>
                        {!stage.isPortrait && (
                          <span
                            style={{
                              fontFamily: "var(--mc-font-mono)",
                              fontSize: 15,
                              fontWeight: 700,
                              color: "#9AB5B3",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {n.sub}
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      style={{
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: stage.isPortrait ? 13 : 15,
                        fontWeight: 900,
                        color: n.color,
                        flexShrink: 0,
                      }}
                    >
                      {n.tag}
                    </span>
                  </div>
                ))}
              </div>

              {/* Recessed Obsidian Code + Test Well */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: stage.isPortrait ? "flex-start" : "space-between",
                  gap: stage.isPortrait ? 16 : 20,
                  minHeight: 0,
                }}
              >
                <div
                  style={{
                    ...CRT_SCREEN_STYLE,
                    position: "relative",
                    flex: stage.isPortrait ? undefined : 1,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    gap: stage.isPortrait ? 8 : 14,
                    padding: stage.isPortrait ? "24px 22px" : "28px 32px",
                    border: `4px solid ${patched ? "#4EE89B" : "#1F3036"}`,
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: stage.isPortrait ? 23 : 25,
                    lineHeight: 1.75,
                    overflow: "hidden",
                    boxSizing: "border-box",
                  }}
                >
                  {patched && (
                    <ParticleBurst
                      triggerKey={`patch-${switchFrame}`}
                      frame={phaseAge - 18}
                      fps={fps}
                      count={16}
                      spread={150}
                      durationFrames={28}
                      particleSize={9}
                      colorPalette={["#4EE89B", "#FFD54F", "#6BFFEC"]}
                    />
                  )}
                  {!patched && (
                    <div
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        top: `${(10 + scanT * 78).toFixed(1)}%`,
                        height: 6,
                        background: "#FFD54F",
                        boxShadow: "0 0 24px rgba(255,213,79,0.95)",
                      }}
                    />
                  )}
                  <div style={{ color: "#9AB5B3" }}>01  export async function handleWebhook(id: string) &#123;</div>
                  {patched ? (
                    <>
                      <div
                        style={{
                          background: "rgba(239,83,80,0.14)",
                          color: "#FF8F8C",
                          padding: "6px 14px",
                          borderLeft: "5px solid #EF5350",
                          textDecoration: "line-through",
                          opacity: 0.78,
                        }}
                      >
                        -   await charge(id);
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          background: "rgba(78,232,155,0.22)",
                          color: "#6FF7B4",
                          padding: "10px 16px",
                          borderLeft: "5px solid #4EE89B",
                          fontWeight: 900,
                        }}
                      >
                        <PixelIcon name="site_shield_verified" size={32} />
                        <span>+ await withIdempotentLock(id, charge);</span>
                      </div>
                    </>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        background: "rgba(239,83,80,0.22)",
                        color: "#FF8F8C",
                        padding: "10px 16px",
                        borderLeft: "5px solid #EF5350",
                        fontWeight: 900,
                      }}
                    >
                      <PixelIcon name="dev_bug_beetle" size={32} />
                      <span>02  await charge(id); // RACE</span>
                    </div>
                  )}
                  <div style={{ color: "#9AB5B3" }}>04  &#125;</div>
                </div>

                {/* Integrated 12-block emerald test bar */}
                <div
                  style={{
                    flexShrink: 0,
                    display: "flex",
                    flexDirection: stage.isPortrait ? "column" : "row",
                    alignItems: stage.isPortrait ? "stretch" : "center",
                    justifyContent: "space-between",
                    gap: 14,
                    padding: stage.isPortrait ? "16px 22px" : "22px 26px",
                    background: "#060B0D",
                    border: `4px solid ${testT >= 0.9 ? "#4EE89B" : "#223438"}`,
                    fontFamily: "var(--mc-font-mono)",
                  }}
                >
                  <span style={{ fontSize: stage.isPortrait ? 22 : 24, fontWeight: 900, color: "#6BFFEC" }}>
                    ❯ pnpm test --run
                  </span>
                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      {Array.from({ length: 12 }, (_, idx) => (
                        <span
                          key={idx}
                          style={{
                            width: stage.isPortrait ? 20 : 18,
                            height: 22,
                            background: idx < filledSegs ? "#4EE89B" : "#15211E",
                            border: "2px solid #0A1011",
                          }}
                        />
                      ))}
                    </div>
                    <span
                      style={{
                        fontSize: stage.isPortrait ? 21 : 21,
                        fontWeight: 900,
                        color: testT >= 0.9 ? "#062115" : "#4EE89B",
                        background: testT >= 0.9 ? "#4EE89B" : "transparent",
                        padding: "6px 16px",
                        border: "2px solid #4EE89B",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {testT >= 0.9 ? resultBadge : "RUNNING..."}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </GildedOctagonPanel>
        </div>
      </div>
    );
  }

  // ============================================================
  // variant === "essay-vs-skill" — Full-Height Pictographic Showpiece!
  // ============================================================
  if (!isNewPhase) {
    const floodT = Math.max(0, Math.min(1, f / Math.max(1, switchFrame - 20)));
    const visibleSkeletons = Math.min(SKELETON_ROWS.length, Math.max(2, Math.ceil(floodT * SKELETON_ROWS.length)));
    const chars = Math.round(easeOutCubic(floodT) * 518);
    const pressurePct = Math.round(easeOutCubic(floodT) * 100);
    const pressureSegs = Math.round(easeOutCubic(floodT) * 12);
    const failed = f >= switchFrame - 22;
    const failPop = failed
      ? evaluateSpring({ frame: Math.max(0, f - (switchFrame - 22)), fps, damping: 11, stiffness: 260, mass: 0.65 })
      : 0;
    const shakeX = failed && f < switchFrame - 8 ? Math.sin(f * 2.9) * 7 : 0;

    return (
      <div
        className={className}
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: stage.isPortrait ? "center" : "space-between",
          alignItems: "center",
          gap: stage.isPortrait ? 20 : 20,
          boxSizing: "border-box",
          opacity: Math.min(1, 0.45 + phasePop * 0.9),
          transform: `translateX(${shakeX.toFixed(1)}px) scale(${(0.95 + phasePop * 0.05).toFixed(3)})`,
          ...style,
        }}
      >
        {/* Tier 1: Big Hero Header + Surging Character Counter */}
        <div
          style={{
            flexShrink: 0,
            width: "100%",
            maxWidth: stage.isPortrait ? 980 : "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <PixelIcon name="web_quill_ink" size={stage.isPortrait ? 56 : 54} />
            <div>
              <div
                style={{
                  fontSize: stage.isPortrait ? 44 : 42,
                  fontWeight: 900,
                  color: "var(--mc-text-primary)",
                  lineHeight: 1.1,
                }}
              >
                手敲小作文提示词
              </div>
              <div
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: stage.isPortrait ? 20 : 19,
                  color: "var(--mc-redstone)",
                  fontWeight: 900,
                  marginTop: 4,
                }}
              >
                NEW CHAT #14 · PROMPT OVERLOAD
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 6,
              padding: stage.isPortrait ? "10px 22px" : "10px 24px",
              background: chars > 300 ? "#EF5350" : "#3E2626",
              color: "#FFFFFF",
              border: "4px solid #0A1011",
              boxShadow: "0 6px 0 #0A1011",
            }}
          >
            <span
              style={{
                fontFamily: "var(--mc-font-numeral)",
                fontVariantNumeric: "tabular-nums",
                fontSize: stage.isPortrait ? 52 : 52,
                fontWeight: 900,
                lineHeight: 1,
                color: chars > 300 ? "#FFF8D8" : "#FFD54F",
              }}
            >
              {chars}
            </span>
            <span style={{ fontSize: stage.isPortrait ? 24 : 22, fontWeight: 900 }}>字</span>
          </div>
        </div>

        {/* Tier 2 + Tier 3 Vertical Stack (9:16) or Full-Height Side-by-Side (16:9) */}
        <div
          style={{
            flex: stage.isPortrait ? undefined : 1,
            minHeight: 0,
            width: "100%",
            maxWidth: stage.isPortrait ? 980 : "100%",
            display: "grid",
            gridTemplateColumns: stage.isPortrait ? "1fr" : "1.15fr auto 0.95fr",
            gap: stage.isPortrait ? 0 : 22,
            alignItems: "stretch",
          }}
        >
          {/* Tier 2: Overflowing Prompt Scroll + Pressure Bar */}
          <PixelCardFrame
            mode="redstone"
            padding={stage.isPortrait ? "24px 24px" : "28px 28px"}
            style={stage.isPortrait ? undefined : { height: "100%" }}
            header={
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
                <span style={{ fontSize: stage.isPortrait ? 24 : 24, fontWeight: 900, color: "#F4F9F7" }}>
                  重复粘贴长篇要求
                </span>
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: stage.isPortrait ? 19 : 18,
                    fontWeight: 900,
                    color: "#141004",
                    background: "#FFD54F",
                    padding: "4px 12px",
                    border: "2px solid #0A1011",
                  }}
                >
                  {pressurePct}% FULL
                </span>
              </div>
            }
          >
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: "flex",
                flexDirection: "column",
                justifyContent: stage.isPortrait ? "flex-start" : "space-between",
                gap: stage.isPortrait ? 18 : 22,
              }}
            >
              <div
                style={{
                  ...CRT_SCREEN_STYLE,
                  flex: stage.isPortrait ? undefined : 1,
                  padding: stage.isPortrait ? "22px 22px" : "24px 26px",
                  border: `3px solid ${chars > 300 ? "#EF5350" : "#443232"}`,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: stage.isPortrait ? "flex-start" : "space-between",
                  gap: stage.isPortrait ? 13 : 16,
                  minHeight: stage.isPortrait ? 390 : 0,
                  boxSizing: "border-box",
                }}
              >
                {/* Only 2 crisp recognizable prompt fragments */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 4 }}>
                  <span
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 22,
                      fontWeight: 900,
                      padding: "6px 16px",
                      background: "rgba(255,213,79,0.16)",
                      color: "#FFD54F",
                      border: "2px solid #FFD54F",
                    }}
                  >
                    严格 TS 类型...
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 22,
                      fontWeight: 900,
                      padding: "6px 16px",
                      background: "rgba(239,83,80,0.18)",
                      color: "#FF8F8C",
                      border: "2px solid #EF5350",
                    }}
                  >
                    改完跑单测...
                  </span>
                </div>

                {/* Multiplying schematic text-overflow bars (visual noise, NOT sentences to read!) */}
                <div style={{ display: "flex", flexDirection: "column", gap: stage.isPortrait ? 13 : 16, flex: stage.isPortrait ? undefined : 1, justifyContent: "center" }}>
                  {SKELETON_ROWS.slice(0, visibleSkeletons).map((row, idx) => (
                    <div
                      key={idx}
                      style={{
                        height: stage.isPortrait ? 22 : 24,
                        width: row.w,
                        background: row.c,
                        opacity: idx >= 4 ? 0.85 : 0.45,
                        border: "2px solid #0A1011",
                        boxShadow: idx >= 5 ? "0 0 12px rgba(239,83,80,0.45)" : "none",
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Chunky 12-block Redstone Context Pressure Gauge */}
              <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 6 }}>
                  {Array.from({ length: 12 }, (_, idx) => (
                    <span
                      key={idx}
                      style={{
                        height: stage.isPortrait ? 26 : 30,
                        background:
                          idx < pressureSegs
                            ? idx >= 8
                              ? "#EF5350"
                              : "#FFD54F"
                            : "#211515",
                        border: "2px solid #0A1011",
                        boxShadow: idx < pressureSegs && idx >= 8 ? "0 0 10px rgba(239,83,80,0.65)" : "none",
                      }}
                    />
                  ))}
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 19,
                    fontWeight: 900,
                    color: "#F2D2D2",
                  }}
                >
                  <span>CONTEXT PRESSURE</span>
                  <span style={{ color: chars > 300 ? "#FF8F8C" : "#FFD54F" }}>
                    {chars > 300 ? "OVERFLOW!" : "SWELLING..."}
                  </span>
                </div>
              </div>
            </div>
          </PixelCardFrame>

          {/* Redstone Conduit Connector */}
          <div
            aria-hidden="true"
            style={{
              display: "flex",
              flexDirection: stage.isPortrait ? "column" : "row",
              alignItems: "center",
              justifyContent: "center",
              height: stage.isPortrait ? 48 : "auto",
              width: stage.isPortrait ? "100%" : 54,
            }}
          >
            <div
              style={{
                width: stage.isPortrait ? 10 : 40,
                height: stage.isPortrait ? 32 : 12,
                background: "#EF5350",
                border: "2px solid #0A1011",
                boxShadow: "0 0 14px rgba(239,83,80,0.7)",
              }}
            />
            <span style={{ fontSize: stage.isPortrait ? 28 : 34, color: "#EF5350", lineHeight: 0.7, fontWeight: 900 }}>
              {stage.isPortrait ? "▼" : "▶"}
            </span>
          </div>

          {/* Tier 3: Bug Explosion Output Card */}
          <div style={{ position: "relative", height: stage.isPortrait ? undefined : "100%" }}>
            <PixelCardFrame
              mode={failed ? "redstone" : "standard"}
              padding={stage.isPortrait ? "26px 24px" : "28px 28px"}
              header={
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
                  <span
                    style={{
                      fontSize: 24,
                      fontWeight: 900,
                      color: failed ? "#F4F9F7" : "var(--mc-text-primary)",
                    }}
                  >
                    输出像开盲盒
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: stage.isPortrait ? 19 : 18,
                      fontWeight: 900,
                      color: "#FFFFFF",
                      background: failed ? "#EF5350" : "#5D696D",
                      padding: "4px 12px",
                      border: "2px solid #0A1011",
                    }}
                  >
                    {failed ? "✗ FAIL" : "WAIT..."}
                  </span>
                </div>
              }
              style={{ height: "100%" }}
            >
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: stage.isPortrait ? "center" : "space-around",
                  gap: stage.isPortrait ? 22 : 24,
                  minHeight: stage.isPortrait ? 290 : 0,
                }}
              >
                {/* 3 Large Animated Pixel Bugs */}
                <div style={{ display: "flex", justifyContent: "space-around", alignItems: "center", padding: stage.isPortrait ? 0 : "12px 0" }}>
                  {[0, 1, 2].map((bIdx) => {
                    const bp = failed
                      ? evaluateSpring({
                          frame: Math.max(0, f - (switchFrame - 22) - bIdx * 3),
                          fps,
                          damping: 11,
                          stiffness: 260,
                          mass: 0.65,
                        })
                      : 0.25;
                    const bob = failed ? Math.sin((f / fps) * 12 + bIdx * 2) * 5 : 0;
                    return (
                      <div
                        key={bIdx}
                        style={{
                          transform: `translateY(${bob.toFixed(1)}px) scale(${(0.7 + bp * 0.4).toFixed(3)})`,
                          opacity: failed ? Math.min(1, bp * 1.4) : 0.25,
                          filter: failed ? "drop-shadow(0 0 12px rgba(239,83,80,0.65))" : "grayscale(1)",
                        }}
                      >
                        <PixelIcon name="dev_bug_beetle" size={stage.isPortrait ? 72 : 84} />
                      </div>
                    );
                  })}
                </div>

                {/* 2 Big Beveled Failure Badges */}
                <div style={{ display: "flex", flexDirection: "column", gap: stage.isPortrait ? 14 : 18 }}>
                  {["✗ 漏跑单元测试直接交差", "✗ 换个新窗口又得重头教"].map((label) => (
                    <div
                      key={label}
                      style={{
                        padding: stage.isPortrait ? "14px 20px" : "18px 22px",
                        background: failed ? "#1A0D0E" : "var(--mc-bg-sunken)",
                        border: `3px solid ${failed ? "#EF5350" : "var(--mc-divider)"}`,
                        color: failed ? "#FF8F8C" : "var(--mc-text-muted)",
                        fontSize: stage.isPortrait ? 26 : 24,
                        fontWeight: 900,
                        textAlign: "center",
                      }}
                    >
                      {label}
                    </div>
                  ))}
                  {!stage.isPortrait && (
                    <div
                      style={{
                        padding: "14px 20px",
                        background: "rgba(10, 14, 16, 0.72)",
                        border: "2px dashed rgba(239,83,80,0.45)",
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: 18,
                        fontWeight: 900,
                        color: "#FFD54F",
                        display: "flex",
                        justifyContent: "space-between",
                      }}
                    >
                      <span>REPEAT COST</span>
                      <span>518 CHARS / NEW CHAT</span>
                    </div>
                  )}
                </div>
              </div>
            </PixelCardFrame>

            {failed && (
              <div
                style={{
                  position: "absolute",
                  right: stage.isPortrait ? 26 : 18,
                  top: stage.isPortrait ? -34 : -24,
                  padding: stage.isPortrait ? "10px 26px" : "10px 24px",
                  background: "#EF5350",
                  color: "#FFFFFF",
                  border: "5px solid #0A1011",
                  boxShadow: "0 0 24px rgba(239,83,80,0.65), 5px 6px 0 #0A1011",
                  fontSize: stage.isPortrait ? 30 : 28,
                  fontWeight: 900,
                  transform: `translateZ(42px) rotate(-6deg) scale(${(1.35 - Math.min(1, failPop) * 0.35).toFixed(3)})`,
                }}
              >
                ✗ 盲盒翻车
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // Phase 2: Voxel Skill Equipment Rack (3D ItemSlots) -> 12-Char Command -> Instant Pass!
  // ============================================================
  const cmdTyped = getTypedText(slashCommand, phaseAge, fps, 20, 14);
  const cmdDone = cmdTyped.isDone || staticMode;
  const cmdLen = Array.from(slashCommand).length;

  const checkRows = [
    { label: outcomeLines?.[0] ?? "团队铁律永久生效", badge: "LOCKED", at: 26 },
    { label: outcomeLines?.[1] ?? "Vitest 32/32 全绿", badge: "PASS", at: 35 },
    { label: outcomeLines?.[2] ?? "PR #109 随时合并", badge: "READY", at: 44 },
  ];

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: stage.isPortrait ? "center" : "space-between",
        alignItems: "center",
        gap: stage.isPortrait ? 20 : 12,
        boxSizing: "border-box",
        opacity: Math.min(1, 0.45 + phasePop * 0.9),
        transform: `translateY(${((1 - phasePop) * 26).toFixed(1)}px) scale(${(0.95 + phasePop * 0.05).toFixed(3)})`,
        ...style,
      }}
    >
      {/* Tier 1: Big Hero Header + Tiny Char Pill */}
      <div
        style={{
          flexShrink: 0,
          width: "100%",
          maxWidth: stage.isPortrait ? 980 : "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <PixelIcon name="alchemy_tome_enchanted" size={stage.isPortrait ? 56 : 52} />
          <div>
            <div
              style={{
                fontSize: stage.isPortrait ? 44 : 42,
                fontWeight: 900,
                color: "var(--mc-text-primary)",
                lineHeight: 1.1,
              }}
            >
              模块化装备复用
            </div>
            <div
              style={{
                fontFamily: "var(--mc-font-mono)",
                fontSize: stage.isPortrait ? 20 : 19,
                color: "var(--mc-green)",
                fontWeight: 900,
                marginTop: 4,
              }}
            >
              CLAUDE CODE · SKILL RACK
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 6,
            padding: stage.isPortrait ? "10px 22px" : "10px 24px",
            background: "#4EE89B",
            color: "#062115",
            border: "4px solid #0A1011",
            boxShadow: "inset 2px 2px 0 rgba(255,255,255,0.45), 0 6px 0 #0A1011",
          }}
        >
          <span style={{ fontSize: stage.isPortrait ? 22 : 21, fontWeight: 900 }}>仅</span>
          <span
            style={{
              fontFamily: "var(--mc-font-numeral)",
              fontSize: stage.isPortrait ? 50 : 48,
              fontWeight: 900,
              lineHeight: 1,
            }}
          >
            {cmdLen}
          </span>
          <span style={{ fontSize: stage.isPortrait ? 22 : 21, fontWeight: 900 }}>字符</span>
        </div>
      </div>

      {/* Tier 2: Gilded Equipment Rack with 3 Large 3D Voxel ItemSlots */}
      <div
        style={{
          position: "relative",
          flex: stage.isPortrait ? undefined : 1,
          minHeight: 0,
          width: "100%",
          maxWidth: stage.isPortrait ? 980 : "100%",
          display: stage.isPortrait ? undefined : "flex",
          flexDirection: stage.isPortrait ? undefined : "column",
        }}
      >
        <PixelSparkles color="gold" count={8} size={16} frame={f} fps={fps} seed="skill-rack" />
        <GildedOctagonPanel
          chamfer={16}
          crownGems
          marquee
          accentColor="#FFD54F"
          staticMode={staticMode}
          height={stage.isPortrait ? undefined : "100%"}
          padding={stage.isPortrait ? "26px 26px" : "24px 34px"}
          style={stage.isPortrait ? undefined : { boxSizing: "border-box" }}
        >
          <div
            style={{
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: stage.isPortrait ? 20 : 18,
            }}
          >
            <span
              style={{
                fontFamily: "var(--mc-font-mono)",
                fontSize: 20,
                fontWeight: 900,
                color: "var(--mc-accent)",
                letterSpacing: "0.06em",
              }}
            >
              EQUIPMENT SLOTS · {skillChips.length}/{skillChips.length} LOADED
            </span>
            <span
              style={{
                fontFamily: "var(--mc-font-mono)",
                fontSize: 18,
                fontWeight: 900,
                color: "#062115",
                background: "#4EE89B",
                padding: "4px 14px",
                border: "2px solid #0A1011",
              }}
            >
              永久复用
            </span>
          </div>

          <div
            style={{
              flex: stage.isPortrait ? undefined : 1,
              minHeight: 0,
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: stage.isPortrait ? 18 : 28,
              alignItems: stage.isPortrait ? undefined : "stretch",
            }}
          >
            {skillChips.map((chip, idx) => {
              const enterAt = idx * 6;
              const chipAge = Math.max(0, phaseAge - enterAt);
              const chipPop = staticMode
                ? 1
                : evaluateSpring({ frame: chipAge, fps, damping: 12, stiffness: 250, mass: 0.68 });
              const meta = CHIP_META[chip.kind];
              const equipped = phaseAge >= enterAt || staticMode;

              return (
                <div
                  key={chip.label}
                  style={{
                    position: "relative",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: stage.isPortrait ? 10 : 12,
                    padding: stage.isPortrait ? "18px 10px" : "20px 18px",
                    background: "rgba(10, 16, 18, 0.72)",
                    border: `3px solid ${meta.color}`,
                    boxShadow: "inset 0 0 18px rgba(0,0,0,0.4), 0 16px 26px rgba(0,0,0,0.45), 4px 4px 0 #0A1011",
                    opacity: equipped ? Math.min(1, chipPop * 1.5) : 0,
                    transform: `translateZ(30px) translateY(${((1 - chipPop) * -28).toFixed(1)}px) scale(${(0.8 + chipPop * 0.2).toFixed(3)})`,
                    boxSizing: "border-box",
                  }}
                >
                  {equipped && (
                    <ParticleBurst
                      triggerKey={`chip-${idx}-${switchFrame}`}
                      frame={chipAge}
                      fps={fps}
                      count={10}
                      spread={90}
                      durationFrames={22}
                      particleSize={8}
                      colorPalette={[meta.color, "#FFFFFF", "#FFD54F"]}
                    />
                  )}
                  <ItemSlot
                    size={92}
                    selected
                    showTooltipOnHover={false}
                    item={{
                      id: chip.label,
                      name: chip.label,
                      icon: meta.icon,
                      rarity: meta.rarity,
                      category: meta.tag,
                    }}
                  />
                  <span
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: stage.isPortrait ? 20 : 22,
                      fontWeight: 900,
                      color: "#F4F9F7",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {chip.label}
                  </span>
                  <span
                    style={{
                      fontSize: 18,
                      fontWeight: 900,
                      color: "#0A1011",
                      background: meta.color,
                      padding: "3px 12px",
                      border: "2px solid #0A1011",
                    }}
                  >
                    {meta.roleZh}
                  </span>
                </div>
              );
            })}
          </div>
        </GildedOctagonPanel>
      </div>

      {/* 3-to-1 Glowing Emerald Conduit Traces */}
      <svg
        width="100%"
        height={stage.isPortrait ? 52 : 34}
        viewBox="0 0 960 52"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ flexShrink: 0, maxWidth: stage.isPortrait ? 980 : "100%", display: "block" }}
      >
        {[160, 480, 800].map((x) => (
          <path
            key={x}
            d={`M ${x} 0 V 26 H 480 V 52`}
            fill="none"
            stroke="#4EE89B"
            strokeWidth={7}
            strokeLinecap="square"
          />
        ))}
        <circle cx={480} cy={26} r={9} fill="#FFD54F" stroke="#0A1011" strokeWidth={4} />
      </svg>

      {/* Tier 3: Giant Slash-Command Console + Diff Preview + 3 Emerald Check Bricks */}
      <div
        style={{
          flex: stage.isPortrait ? undefined : 1.15,
          minHeight: 0,
          width: "100%",
          maxWidth: stage.isPortrait ? 980 : "100%",
          display: stage.isPortrait ? undefined : "flex",
          flexDirection: stage.isPortrait ? undefined : "column",
        }}
      >
        <PixelCardFrame
          mode="emerald"
          padding={stage.isPortrait ? "26px 26px" : "28px 32px"}
          style={stage.isPortrait ? undefined : { height: "100%", flex: 1 }}
        >
          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: stage.isPortrait ? "flex-start" : "space-between",
              gap: stage.isPortrait ? 20 : 18,
            }}
          >
            {/* Giant Command Bar */}
            <div
              style={{
                ...CRT_SCREEN_STYLE,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 14,
                padding: stage.isPortrait ? "22px 26px" : "22px 28px",
                border: `4px solid ${cmdDone ? "#4EE89B" : "#FFD54F"}`,
                fontFamily: "var(--mc-font-mono)",
                fontSize: 38,
                fontWeight: 900,
              }}
            >
              <div>
                <span style={{ color: "#6BFFEC", marginRight: 14 }}>❯</span>
                <span>{staticMode ? slashCommand : cmdTyped.visibleText}</span>
                {!cmdDone && isCaretVisible(f, fps) && (
                  <span
                    aria-hidden="true"
                    style={{
                      display: "inline-block",
                      width: 16,
                      height: 36,
                      background: "#FFD54F",
                      marginLeft: 6,
                      verticalAlign: "text-bottom",
                    }}
                  />
                )}
              </div>
              <span
                style={{
                  fontSize: 22,
                  fontWeight: 900,
                  padding: "8px 18px",
                  background: cmdDone ? "#4EE89B" : "#FFD54F",
                  color: "#062115",
                  border: "3px solid #0A1011",
                  flexShrink: 0,
                }}
              >
                ⏎ RUN
              </span>
            </div>

            {/* Visual Bug -> Shield Mini Diff Preview */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr auto 1fr",
                alignItems: "center",
                gap: 14,
                padding: stage.isPortrait ? "14px 18px" : "16px 24px",
                background: "#081214",
                border: "3px solid #2A4C3E",
                fontFamily: "var(--mc-font-mono)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12, color: "#FF8F8C", fontSize: stage.isPortrait ? 21 : 23, fontWeight: 900, minWidth: 0 }}>
                <PixelIcon name="dev_bug_beetle" size={stage.isPortrait ? 30 : 34} />
                <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textDecoration: "line-through" }}>
                  jwt.decode()
                </span>
              </div>
              <span style={{ fontSize: 28, color: "#FFD54F", fontWeight: 900 }}>➔</span>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 12, color: "#6FF7B4", fontSize: stage.isPortrait ? 21 : 23, fontWeight: 900, minWidth: 0 }}>
                <PixelIcon name="site_shield_verified" size={stage.isPortrait ? 30 : 34} />
                <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  jwt.verify()
                </span>
              </div>
            </div>

            {/* 3 Chunky Emerald Check Bricks */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: stage.isPortrait ? "1fr" : "repeat(3, minmax(0, 1fr))",
                gap: stage.isPortrait ? 12 : 16,
              }}
            >
              {checkRows.map((row) => {
                const active = phaseAge >= row.at || staticMode;
                const rp = active
                  ? staticMode
                    ? 1
                    : evaluateSpring({ frame: Math.max(0, phaseAge - row.at), fps, damping: 14, stiffness: 245, mass: 0.68 })
                  : 0;
                return (
                  <div
                    key={row.label}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      padding: stage.isPortrait ? "16px 20px" : "18px 20px",
                      background: active ? "rgba(78,232,155,0.2)" : "rgba(10,16,18,0.45)",
                      border: `3px solid ${active ? "#4EE89B" : "#274036"}`,
                      opacity: active ? Math.min(1, rp * 1.45) : 0.42,
                      transform: `translateY(${((1 - rp) * 12).toFixed(1)}px)`,
                    }}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 10,
                        fontSize: stage.isPortrait ? 25 : 21,
                        fontWeight: 900,
                        color: active ? "#F4F9F7" : "#9AB5B3",
                        minWidth: 0,
                      }}
                    >
                      <PixelIcon name={active ? "check" : "minus"} size={26} color={active ? "#4EE89B" : "#6D857B"} />
                      <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {row.label}
                      </span>
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: stage.isPortrait ? 18 : 16,
                        fontWeight: 900,
                        color: active ? "#062115" : "#9AB5B3",
                        background: active ? "#4EE89B" : "#152520",
                        padding: "4px 12px",
                        border: "2px solid #0A1011",
                        flexShrink: 0,
                      }}
                    >
                      {active ? row.badge : "WAIT"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </PixelCardFrame>
      </div>
    </div>
  );
};
