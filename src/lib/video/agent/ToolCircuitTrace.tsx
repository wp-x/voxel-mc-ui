import React from "react";
import { PixelIcon, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { PixelCardFrame } from "../../surfaces/PixelCardFrame";
import { useVideoStage } from "../stage/VideoStage";

export interface ToolCircuitNode {
  id: string;
  tool: string;
  target: string;
  icon?: CustomIconName;
  triggerFrame: number;
  resolveFrame: number;
  status: "ok" | "error-then-heal" | "running";
  healFrame?: number;
  resultBadge?: string;
  errorBadge?: string;
  /** Optional rich visual chips shown inside the expanded 9:16 artifact card. */
  previewChips?: string[];
  /** Optional inline [before, after] visual diff snippet shown inside the expanded 9:16 artifact card. */
  previewDiff?: [string, string];
}

export interface ToolCircuitTraceProps extends MotionTimelineProps, McBaseProps {
  title?: string;
  hubLabel?: string;
  hubIcon?: CustomIconName;
  nodes: ToolCircuitNode[];
}

/**
 * Redstone-inspired orthogonal circuit trace showing Agent tool / MCP calls.
 * Natively flows left-to-right in 16:9 and top-to-bottom in 9:16, with automatic error→self-heal state.
 */
export const ToolCircuitTrace: React.FC<ToolCircuitTraceProps> = ({
  title = "工具链与 MCP 实时调度",
  hubLabel = "Claude 主脑",
  hubIcon = "dev_ai_spark_core",
  nodes,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const maxFrame = nodes.reduce((m, n) => Math.max(m, n.healFrame ?? n.resolveFrame), 60) + 18;
  const f = staticMode ? maxFrame : (controlledFrame ?? stage.frame);
  const allComplete =
    staticMode ||
    nodes.every((n) =>
      n.status === "error-then-heal"
        ? f >= (n.healFrame ?? n.resolveFrame + 24)
        : f >= n.resolveFrame
    );
  const finalAt = nodes.reduce(
    (m, n) => Math.max(m, n.status === "error-then-heal" ? (n.healFrame ?? n.resolveFrame + 24) : n.resolveFrame),
    40
  );
  const completePop = allComplete
    ? evaluateSpring({ frame: Math.max(0, f - finalAt), fps, damping: 13, stiffness: 240, mass: 0.7 })
    : 0;

  const resolvedCount = staticMode
    ? nodes.length
    : nodes.filter((n) =>
        n.status === "error-then-heal"
          ? f >= (n.healFrame ?? n.resolveFrame + 24)
          : f >= n.resolveFrame
      ).length;
  const isDenseLandscape = !stage.isPortrait && nodes.length >= 4;
  const ringPulse = staticMode ? 0.5 : 0.5 + 0.5 * Math.sin((f / fps) * 4.5);

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: stage.isPortrait ? 20 : 18,
        paddingTop: stage.isPortrait ? 6 : 0,
        paddingBottom: stage.isPortrait ? 6 : 0,
        boxSizing: "border-box",
        ...style,
      }}
    >
      {/* Header */}
      <div
        style={{
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 16,
          ...(stage.isPortrait
            ? {}
            : {
                minHeight: 76,
                padding: "12px 24px",
                background: "rgba(10, 16, 18, 0.52)",
                border: "3px solid var(--mc-plaque-border)",
                boxShadow: "inset 2px 2px 0 rgba(255,255,255,0.08), 0 6px 0 rgba(8,12,10,0.65)",
                boxSizing: "border-box" as const,
              }),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <PixelIcon name="craft_redstone_dust" size={stage.isPortrait ? 48 : 42} />
          <span
            style={{
              fontSize: stage.isPortrait ? 44 : 34,
              fontWeight: 900,
              color: "var(--mc-text-primary)",
              textShadow: "var(--mc-text-shadow-md)",
            }}
          >
            {title}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span
            style={{
              fontFamily: "var(--mc-font-mono)",
              fontSize: stage.isPortrait ? 22 : 19,
              fontWeight: 900,
              padding: stage.isPortrait ? "6px 16px" : "8px 16px",
              background: "var(--mc-plaque-mid)",
              color: "var(--mc-accent)",
              border: "3px solid var(--mc-plaque-border)",
            }}
          >
            TOOL CIRCUIT · {nodes.length} NODES
          </span>
          {!stage.isPortrait && (
            <span
              style={{
                fontFamily: "var(--mc-font-mono)",
                fontSize: 19,
                fontWeight: 900,
                padding: "8px 16px",
                background: allComplete ? "#4EE89B" : "#FFD54F",
                color: "#062115",
                border: "3px solid #0A1011",
              }}
            >
              {allComplete ? "✓ AUTO-HEAL VERIFIED" : "⚡ AUTO-HEAL ARMED"}
            </span>
          )}
        </div>
      </div>

      {/* Circuit Flow Container */}
      <div
        style={{
          position: "relative",
          flex: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: stage.isPortrait ? "1fr" : "320px minmax(0, 1fr)",
          gridTemplateRows: stage.isPortrait ? "auto 1fr" : "minmax(0, 1fr)",
          gap: stage.isPortrait ? 26 : 34,
          alignItems: "stretch",
        }}
      >
        {/* Central Hub Plaque (9:16) or Full-Height Reactor Core Tower (16:9) */}
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: stage.isPortrait ? "center" : "stretch",
            height: stage.isPortrait ? undefined : "100%",
            minHeight: 0,
          }}
        >
          <div
            style={{
              flex: 1,
              height: stage.isPortrait ? undefined : "100%",
              boxSizing: "border-box",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: stage.isPortrait ? "center" : "space-between",
              gap: stage.isPortrait ? 16 : 18,
              padding: stage.isPortrait ? "24px 28px" : "24px 22px",
              background: "linear-gradient(180deg, #3B2858 0%, #221636 52%, #130C20 100%)",
              border: "5px solid #FFD54F",
              boxShadow: "0 0 28px rgba(197, 155, 255, 0.38), 0 18px 34px rgba(0, 0, 0, 0.42)",
              transform: "translateZ(28px)",
              clipPath:
                "polygon(16px 0, calc(100% - 16px) 0, 100% 16px, 100% calc(100% - 16px), calc(100% - 16px) 100%, 16px 100%, 0 calc(100% - 16px), 0 16px)",
              color: "#F4F9F7",
            }}
          >
            {!stage.isPortrait && (
              <div
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingBottom: 12,
                  borderBottom: "2px solid rgba(255, 213, 79, 0.32)",
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 15,
                  fontWeight: 900,
                }}
              >
                <span style={{ color: "#C59BFF", letterSpacing: "0.06em" }}>REACTOR CORE</span>
                <span style={{ color: allComplete ? "#4EE89B" : "#FFD54F" }}>
                  {allComplete ? "● CLOSED" : "● LIVE"}
                </span>
              </div>
            )}

            <div
              style={{
                display: "flex",
                flexDirection: stage.isPortrait ? "row" : "column",
                alignItems: "center",
                gap: stage.isPortrait ? 16 : 16,
              }}
            >
              {stage.isPortrait ? (
                <PixelIcon name={hubIcon} size={78} />
              ) : (
                <div
                  style={{
                    position: "relative",
                    width: 152,
                    height: 152,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "radial-gradient(circle, rgba(197,155,255,0.28) 0%, rgba(18,12,32,0.88) 72%)",
                    border: `4px solid ${allComplete ? "#4EE89B" : "#FFD54F"}`,
                    boxShadow: `0 0 ${(20 + ringPulse * 18).toFixed(0)}px ${allComplete ? "rgba(78,232,155,0.52)" : "rgba(255,213,79,0.5)"}, inset 0 0 22px rgba(107,255,236,0.2)`,
                    clipPath:
                      "polygon(20px 0, calc(100% - 20px) 0, 100% 20px, 100% calc(100% - 20px), calc(100% - 20px) 100%, 20px 100%, 0 calc(100% - 20px), 0 20px)",
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      inset: 8,
                      border: `2px dashed ${allComplete ? "#6FF7B4" : "rgba(255,213,79,0.7)"}`,
                      opacity: 0.55 + ringPulse * 0.45,
                    }}
                  />
                  <PixelIcon name={hubIcon} size={96} />
                </div>
              )}

              <div style={{ textAlign: stage.isPortrait ? "left" : "center" }}>
                <div style={{ fontSize: stage.isPortrait ? 34 : 30, fontWeight: 900 }}>{hubLabel}</div>
                <div
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: stage.isPortrait ? 19 : 15,
                    color: "#FFD54F",
                    marginTop: 6,
                    fontWeight: 800,
                    letterSpacing: "0.04em",
                  }}
                >
                  ORCHESTRATOR · AUTO-HEAL
                </div>
              </div>
            </div>

            {stage.isPortrait ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, width: "100%" }}>
                {[
                  { k: "NODES", v: `${nodes.filter((n) => f >= n.resolveFrame || staticMode).length}/${nodes.length}`, c: "#6BFFEC" },
                  { k: "SELF-HEAL", v: allComplete ? "VERIFIED" : "ARMED", c: "#4EE89B" },
                  { k: "MODE", v: "AUTONOMOUS", c: "#FFD54F" },
                ].map((m) => (
                  <div
                    key={m.k}
                    style={{
                      padding: "10px 12px",
                      background: "rgba(10, 16, 18, 0.52)",
                      border: "2px solid rgba(255, 213, 79, 0.35)",
                      textAlign: "center",
                      fontFamily: "var(--mc-font-mono)",
                    }}
                  >
                    <div style={{ fontSize: 14, color: "#C9D8D3", fontWeight: 800 }}>{m.k}</div>
                    <div style={{ fontSize: 20, color: m.c, fontWeight: 900, marginTop: 2 }}>{m.v}</div>
                  </div>
                ))}
              </div>
            ) : (
              /* 16:9 Live Telemetry Readout + Glowing Vertical Energy Gauge */
              <div style={{ width: "100%", display: "flex", gap: 12, alignItems: "stretch" }}>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
                  {[
                    { k: "NODES", v: `${resolvedCount}/${nodes.length}`, c: "#6BFFEC" },
                    { k: "SELF-HEAL", v: allComplete ? "VERIFIED" : "ARMED", c: "#4EE89B" },
                    { k: "MODE", v: "AUTONOMOUS", c: "#FFD54F" },
                  ].map((m) => (
                    <div
                      key={m.k}
                      style={{
                        padding: "10px 12px",
                        background: "rgba(10, 16, 18, 0.62)",
                        border: "2px solid rgba(255, 213, 79, 0.38)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 2,
                        fontFamily: "var(--mc-font-mono)",
                      }}
                    >
                      <span style={{ fontSize: 13, color: "#B8C9C4", fontWeight: 800 }}>{m.k}</span>
                      <span style={{ fontSize: 19, color: m.c, fontWeight: 900 }}>{m.v}</span>
                    </div>
                  ))}
                </div>

                {/* Glowing Vertical Energy Gauge */}
                <div
                  aria-hidden="true"
                  style={{
                    width: 28,
                    padding: "5px 4px",
                    background: "rgba(6, 10, 12, 0.84)",
                    border: "2px solid rgba(255, 213, 79, 0.5)",
                    display: "flex",
                    flexDirection: "column-reverse",
                    gap: 4,
                    boxSizing: "border-box",
                  }}
                >
                  {Array.from({ length: 10 }, (_, gIdx) => {
                    const fillCount = Math.max(
                      2,
                      Math.round((resolvedCount / Math.max(1, nodes.length)) * 10)
                    );
                    const lit = gIdx < fillCount;
                    const segColor = allComplete
                      ? "#4EE89B"
                      : gIdx >= 7
                        ? "#6BFFEC"
                        : gIdx >= 4
                          ? "#FFD54F"
                          : "#C59BFF";
                    return (
                      <span
                        key={gIdx}
                        style={{
                          flex: 1,
                          background: lit ? segColor : "#191526",
                          border: "1px solid #0A1011",
                          boxShadow: lit ? `0 0 8px ${segColor}` : "none",
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          {!stage.isPortrait && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                right: -36,
                top: "50%",
                width: 38,
                height: 10,
                transform: "translateY(-50%)",
                background: allComplete ? "#4EE89B" : "#FFD54F",
                borderTop: "2px solid #0A1011",
                borderBottom: "2px solid #0A1011",
                boxShadow: allComplete
                  ? "0 0 18px rgba(78,232,155,0.75)"
                  : "0 0 16px rgba(255,213,79,0.65)",
                zIndex: 2,
              }}
            />
          )}
        </div>

        {/* Tool Nodes with Unified Vertical Redstone Collector Bus (both 16:9 AND 9:16!) */}
        <div
          style={{
            position: "relative",
            height: stage.isPortrait ? undefined : "100%",
            minHeight: 0,
            ...(stage.isPortrait
              ? {
                  display: "flex",
                  flexDirection: "column" as const,
                  justifyContent: "space-between",
                  gap: 22,
                }
              : {
                  display: "grid",
                  gridTemplateRows: `repeat(${nodes.length}, minmax(0, 1fr))`,
                  gap: isDenseLandscape ? 14 : 20,
                }),
          }}
        >
          {/* Portrait feeder stub dropping straight down from Claude Hub into the spine */}
          {stage.isPortrait && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: 22,
                top: -28,
                height: 100,
                width: 10,
                background: "#FFD54F",
                border: "2px solid #0A1011",
                boxShadow: "0 0 16px rgba(255,213,79,0.7)",
                zIndex: 1,
              }}
            />
          )}

          {/* Continuous vertical Redstone spine (always rendered!) */}
          {nodes.length > 1 && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: stage.isPortrait ? 22 : -2,
                top: stage.isPortrait ? 56 : `${(50 / nodes.length).toFixed(2)}%`,
                bottom: stage.isPortrait ? 64 : `${(50 / nodes.length).toFixed(2)}%`,
                width: 10,
                background: nodes.some((n) => f >= n.resolveFrame || staticMode)
                  ? "linear-gradient(180deg, #4EE89B 0%, #FFD54F 60%, #4EE89B 100%)"
                  : "#FFD54F",
                border: "2px solid #0A1011",
                boxShadow: "0 0 16px rgba(255, 213, 79, 0.55)",
                zIndex: 1,
              }}
            />
          )}
          {nodes.map((node, idx) => {
            const active = f >= node.triggerFrame || staticMode;
            const resolved = f >= node.resolveFrame || staticMode;
            const healed =
              node.status === "error-then-heal" &&
              (staticMode || f >= (node.healFrame ?? node.resolveFrame + 24));
            const isErrored =
              node.status === "error-then-heal" && resolved && !healed;

            const wireProgress = Math.max(
              0,
              Math.min(1, (f - node.triggerFrame) / Math.max(1, node.resolveFrame - node.triggerFrame))
            );
            const cardPop = evaluateSpring({
              frame: Math.max(0, f - node.triggerFrame),
              fps,
              damping: 14,
              stiffness: 225,
              mass: 0.72,
            });

            const shakeDt = f - node.resolveFrame;
            const shakeX =
              isErrored && shakeDt >= 0 && shakeDt <= 12
                ? Math.sin(shakeDt * 2.8) * 10 * Math.exp(-shakeDt * 0.25)
                : 0;

            const wireColor = healed || (resolved && node.status === "ok")
              ? "#4EE89B"
              : isErrored
                ? "#EF5350"
                : active
                  ? "#FFD54F"
                  : "rgba(154,181,179,0.28)";

            const mode = healed || (resolved && node.status === "ok")
              ? "emerald"
              : isErrored
                ? "redstone"
                : active
                  ? "gilded"
                  : "standard";

            const badgeText = healed
              ? (node.resultBadge ?? "自动修复通过")
              : isErrored
                ? (node.errorBadge ?? "报错 · 自动重试")
                : resolved && node.status === "ok"
                  ? (node.resultBadge ?? "已完成")
                  : active
                    ? "执行中..."
                    : "待触发";

            return (
              <div
                key={node.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: stage.isPortrait ? "68px minmax(0, 1fr)" : "96px minmax(0, 1fr)",
                  alignItems: "center",
                  gap: stage.isPortrait ? 12 : 10,
                  height: stage.isPortrait ? undefined : "100%",
                  minHeight: 0,
                  opacity: active ? 1 : 0.42,
                }}
              >
                {/* Orthogonal Redstone Wire with Junction Repeater & Traveling Energy Packet */}
                <div style={{ position: "relative", height: 28, display: "flex", alignItems: "center", paddingLeft: stage.isPortrait ? 18 : 0 }}>
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      left: stage.isPortrait ? 17 : -7,
                      width: stage.isPortrait ? 20 : 18,
                      height: stage.isPortrait ? 20 : 18,
                      background: wireColor,
                      border: "3px solid #0A1011",
                      boxShadow: active ? `0 0 14px ${wireColor}` : "none",
                      zIndex: 3,
                    }}
                  />
                  <div
                    style={{
                      width: "100%",
                      height: 10,
                      background: "var(--mc-bg-sunken)",
                      border: "2px solid #0A1011",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.round((staticMode ? 1 : wireProgress) * 100)}%`,
                        height: "100%",
                        background: wireColor,
                        boxShadow: active ? `0 0 12px ${wireColor}` : "none",
                      }}
                    />
                  </div>
                  {active && !resolved && (
                    <div
                      style={{
                        position: "absolute",
                        left: `${Math.round((stage.isPortrait ? 28 : 0) + wireProgress * (stage.isPortrait ? 60 : 88))}%`,
                        width: 18,
                        height: 18,
                        background: "#FFFFFF",
                        border: `3px solid ${wireColor}`,
                        boxShadow: `0 0 16px ${wireColor}`,
                        zIndex: 4,
                      }}
                    />
                  )}
                </div>

                {/* Node Card */}
                <div
                  style={{
                    position: "relative",
                    height: stage.isPortrait ? undefined : "100%",
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                    transform: `translateZ(${healed || (resolved && node.status === "ok") ? 18 : 6}px) translateX(${shakeX.toFixed(1)}px) scale(${(0.96 + (active ? cardPop : 0) * 0.04).toFixed(3)})`,
                  }}
                >
                  {healed && (
                    <ParticleBurst
                      triggerKey={`heal-${node.id}`}
                      frame={f - (node.healFrame ?? node.resolveFrame + 24)}
                      fps={fps}
                      count={16}
                      spread={150}
                      durationFrames={26}
                      particleSize={9}
                      colorPalette={["#4EE89B", "#FFD54F", "#6BFFEC"]}
                    />
                  )}
                  <PixelCardFrame
                    mode={mode}
                    padding={stage.isPortrait ? "24px 24px" : isDenseLandscape ? "10px 22px" : "16px 26px"}
                    style={stage.isPortrait ? undefined : { height: "100%", flex: 1, boxSizing: "border-box" }}
                  >
                    <div
                      style={{
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: stage.isPortrait ? "flex-start" : "space-between",
                        gap: stage.isPortrait ? 18 : isDenseLandscape ? 6 : 12,
                        minHeight: 0,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 16,
                          flexWrap: "nowrap",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: stage.isPortrait ? 18 : 16, minWidth: 0 }}>
                          <span
                            style={{
                              fontFamily: "var(--mc-font-mono)",
                              fontSize: stage.isPortrait ? 22 : isDenseLandscape ? 19 : 21,
                              fontWeight: 900,
                              color: mode === "standard" ? "var(--mc-text-muted)" : "#9FB5B1",
                            }}
                          >
                            0{idx + 1}
                          </span>
                          <PixelIcon
                            name={node.icon ?? "dev_terminal_window"}
                            size={stage.isPortrait ? 52 : isDenseLandscape ? 40 : 46}
                          />
                          <div style={{ display: "flex", flexDirection: "column", gap: isDenseLandscape ? 2 : 4, minWidth: 0 }}>
                            <span
                              style={{
                                fontFamily: "var(--mc-font-mono)",
                                fontSize: stage.isPortrait ? 29 : isDenseLandscape ? 23 : 26,
                                fontWeight: 900,
                                color: mode === "standard" ? "var(--mc-text-primary)" : "#F4F9F7",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {node.tool}
                            </span>
                            <span
                              style={{
                                fontFamily: "var(--mc-font-mono)",
                                fontSize: stage.isPortrait ? 22 : isDenseLandscape ? 18 : 20,
                                color: mode === "standard" ? "var(--mc-text-secondary)" : "#C9D8D3",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {node.target}
                            </span>
                          </div>
                        </div>

                        <span
                          style={{
                            flexShrink: 0,
                            fontFamily: "var(--mc-font-mono)",
                            fontSize: stage.isPortrait ? 21 : isDenseLandscape ? 18 : 20,
                            fontWeight: 900,
                            padding: stage.isPortrait ? "8px 16px" : isDenseLandscape ? "6px 14px" : "8px 16px",
                            background: healed || (resolved && node.status === "ok")
                              ? "#4EE89B"
                              : isErrored
                                ? "#EF5350"
                                : active
                                  ? "#FFD54F"
                                  : "var(--mc-bg-sunken)",
                            color: isErrored
                              ? "#FFFFFF"
                              : active
                                ? "#0A140E"
                                : "var(--mc-text-muted)",
                            border: "3px solid #0A1011",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {healed ? "✓ " : isErrored ? "⚠ " : resolved && node.status === "ok" ? "✓ " : ""}
                          {badgeText}
                        </span>
                      </div>

                      {/* Rich Artifact Sub-Panel inside each Node Card (both 9:16 AND 16:9!) */}
                      <div
                        style={{
                          padding: stage.isPortrait ? "14px 16px" : isDenseLandscape ? "7px 14px" : "10px 18px",
                          background: "rgba(6, 11, 13, 0.72)",
                          border: `2px solid ${
                            healed || (resolved && node.status === "ok")
                              ? "rgba(78,232,155,0.45)"
                              : isErrored
                                ? "rgba(239,83,80,0.65)"
                                : "rgba(154,181,179,0.22)"
                          }`,
                          fontFamily: "var(--mc-font-mono)",
                        }}
                      >
                        {node.previewDiff ? (
                          <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 12 }}>
                            <span
                              style={{
                                fontSize: stage.isPortrait ? 19 : 20,
                                color: "#FF8F8C",
                                textDecoration: "line-through",
                                fontWeight: 800,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              - {node.previewDiff[0]}
                            </span>
                            <span style={{ fontSize: 22, color: "#FFD54F", fontWeight: 900 }}>➔</span>
                            <span
                              style={{
                                fontSize: stage.isPortrait ? 19 : 20,
                                color: "#6FF7B4",
                                fontWeight: 900,
                                textAlign: "right",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              + {node.previewDiff[1]}
                            </span>
                          </div>
                        ) : node.previewChips && node.previewChips.length > 0 ? (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                            {node.previewChips.map((chip) => (
                              <span
                                key={chip}
                                style={{
                                  fontSize: stage.isPortrait ? 18 : 19,
                                  fontWeight: 900,
                                  padding: "5px 14px",
                                  background: resolved ? "rgba(78,232,155,0.16)" : "rgba(255,213,79,0.12)",
                                  color: resolved ? "#6FF7B4" : "#FFD54F",
                                  border: `2px solid ${resolved ? "#4EE89B" : "#FFD54F"}`,
                                }}
                              >
                                ✓ {chip}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", gap: isDenseLandscape ? 6 : 10 }}>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 6 }}>
                              {Array.from({ length: 12 }, (_, sIdx) => {
                                const filled = healed || (resolved && node.status === "ok")
                                  ? 12
                                  : isErrored
                                    ? 7
                                    : active
                                      ? Math.max(2, Math.round(wireProgress * 10))
                                      : 0;
                                return (
                                  <span
                                    key={sIdx}
                                    style={{
                                      height: isDenseLandscape ? 12 : 16,
                                      background:
                                        sIdx < filled
                                          ? isErrored
                                            ? "#EF5350"
                                            : healed || resolved
                                              ? "#4EE89B"
                                              : "#FFD54F"
                                          : "#182426",
                                      border: "1.5px solid #0A1011",
                                    }}
                                  />
                                );
                              })}
                            </div>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                fontSize: isDenseLandscape ? 15 : 17,
                                fontWeight: 800,
                                color: isErrored ? "#FF8F8C" : "#6FF7B4",
                              }}
                            >
                              <span>
                                {isErrored
                                  ? "pool timeout → auto retry #1"
                                  : healed
                                    ? "retry #1 succeeded"
                                    : resolved
                                      ? "verified ok"
                                      : "queued..."}
                              </span>
                              <span>{healed ? "100%" : isErrored ? "HEALING" : resolved ? "100%" : "..."}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </PixelCardFrame>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Emerald Circuit Completion Plaque (persistent full-width footer slot in 16:9, pop-in anchor in 9:16) */}
      {(allComplete || !stage.isPortrait) && (
        <div
          style={{
            flexShrink: 0,
            minHeight: stage.isPortrait ? undefined : 74,
            boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            justifyContent: allComplete ? "center" : "space-between",
            gap: 16,
            padding: stage.isPortrait ? "20px 28px" : "16px 28px",
            background: allComplete
              ? "linear-gradient(180deg, #1B4A38 0%, #0F2B20 100%)"
              : "linear-gradient(180deg, #182328 0%, #0E161A 100%)",
            border: `4px solid ${allComplete ? "#4EE89B" : "#384E54"}`,
            boxShadow: allComplete
              ? "0 0 26px rgba(78,232,155,0.32), 0 6px 0 #0A1011"
              : "0 6px 0 #0A1011",
            opacity: stage.isPortrait ? Math.min(1, completePop * 1.45) : 1,
            transform: stage.isPortrait
              ? `translateY(${((1 - completePop) * 16).toFixed(1)}px) scale(${(0.95 + completePop * 0.05).toFixed(3)})`
              : allComplete
                ? `scale(${(0.98 + completePop * 0.02).toFixed(3)})`
                : undefined,
          }}
        >
          {allComplete ? (
            <>
              <PixelIcon name="site_shield_verified" size={stage.isPortrait ? 40 : 38} />
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: stage.isPortrait ? 27 : 26,
                  fontWeight: 900,
                  color: "#4EE89B",
                }}
              >
                ✓ 全链路自愈闭环 · 0 人工干预
              </span>
            </>
          ) : (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <PixelIcon name="craft_redstone_dust" size={32} />
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 22,
                    fontWeight: 900,
                    color: "#FFD54F",
                  }}
                >
                  ⚡ 回路自主调度中 · {resolvedCount}/{nodes.length} 节点已闭环
                </span>
              </div>
              <span
                style={{
                  fontFamily: "var(--mc-font-mono)",
                  fontSize: 19,
                  fontWeight: 900,
                  color: "#6BFFEC",
                  padding: "6px 14px",
                  background: "rgba(107,255,236,0.12)",
                  border: "2px solid #6BFFEC",
                }}
              >
                AUTO-HEAL STANDBY
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
