import React from "react";
import { PixelIcon, easeOutCubic, evaluateSpring } from "../../core";
import type { McBaseProps, MotionTimelineProps } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { useVideoStage } from "../stage/VideoStage";

export interface CodeEditorLine {
  lineNo: number;
  text: string;
  tone?: "normal" | "bug" | "fix" | "comment";
}

export interface CodeEditorSceneProps extends MotionTimelineProps, McBaseProps {
  windowTitle?: string;
  tabs?: string[];
  activeTabIndex?: number;
  autopilotToggleFrame?: number;
  codeLines: CodeEditorLine[];
  bugLineNo: number;
  replacementLine: string;
  scanStartFrame?: number;
  patchFrame?: number;
  testCommand?: string;
  testSuites?: string[];
  passBadge?: string;
}

const CRT_CODE_STYLE: React.CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(0deg, rgba(255,255,255,0.022) 0 2px, transparent 2px 4px)",
  backgroundColor: "#080D10",
  color: "#F4F9F7",
  boxShadow: "inset 4px 4px 0 #030607, inset -2px -2px 0 rgba(154,181,179,0.12)",
};

/**
 * Sculpted VoxelMC IDE / Bug-to-Shield Forge scene.
 * Toggles Autopilot ON with spark burst -> sweeps trailing golden scan cone -> replaces bug beetle
 * line with verified shield patch -> runs chunky 12-block emerald test suite to PR READY.
 */
export const CodeEditorScene: React.FC<CodeEditorSceneProps> = ({
  windowTitle = "Voxel IDE — webhook.ts",
  tabs = ["webhook.ts", "webhook.test.ts", "CLAUDE.md"],
  activeTabIndex = 0,
  autopilotToggleFrame = 16,
  codeLines,
  bugLineNo,
  replacementLine,
  scanStartFrame = 18,
  patchFrame = 52,
  testCommand = "pnpm test --run",
  testSuites = ["idempotency.spec.ts", "concurrency.spec.ts", "regression.spec.ts"],
  passBadge = "64/64 PASS · PR READY",
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? patchFrame + 44 : (controlledFrame ?? stage.frame);

  const windowPop = evaluateSpring({
    frame: f,
    fps,
    damping: 15,
    stiffness: 205,
    mass: 0.78,
  });

  const autoOn = f >= autopilotToggleFrame || staticMode;
  const switchKnob = staticMode
    ? 1
    : evaluateSpring({
        frame: Math.max(0, f - autopilotToggleFrame + 4),
        fps,
        damping: 14,
        stiffness: 240,
        mass: 0.7,
      });

  const scanning = f >= scanStartFrame && f < patchFrame && !staticMode;
  const scanT = scanning
    ? Math.max(0, Math.min(1, (f - scanStartFrame) / Math.max(1, patchFrame - scanStartFrame)))
    : 0;

  const patched = f >= patchFrame || staticMode;
  const patchAge = Math.max(0, f - patchFrame);
  const patchPop = patched
    ? staticMode
      ? 1
      : evaluateSpring({ frame: patchAge, fps, damping: 13, stiffness: 240, mass: 0.7 })
    : 0;

  const barT = patched ? (staticMode ? 1 : easeOutCubic(Math.min(1, Math.max(0, patchAge - 8) / 22))) : 0;
  const filledSegs = Math.round(barT * 12);
  const allPassed = barT >= 0.92;
  const isDenseCode = !stage.isPortrait && codeLines.length >= 7;

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: stage.isPortrait ? "center" : "stretch",
        justifyContent: "center",
        boxSizing: "border-box",
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: stage.isPortrait ? undefined : "100%",
          maxWidth: stage.isPortrait ? 980 : "100%",
          display: stage.isPortrait ? undefined : "flex",
          flexDirection: stage.isPortrait ? undefined : "column",
          boxSizing: "border-box",
          opacity: Math.min(1, windowPop * 1.45),
          transform: `translateY(${((1 - windowPop) * 26).toFixed(1)}px) scale(${(0.95 + windowPop * 0.05).toFixed(3)})`,
        }}
      >
        <GildedOctagonPanel
          chamfer={16}
          crownGems
          marquee={allPassed}
          staticMode={staticMode}
          accentColor={allPassed ? "#4EE89B" : "#FFD54F"}
          height={stage.isPortrait ? undefined : "100%"}
          padding={stage.isPortrait ? "24px 24px" : "20px 28px"}
          style={stage.isPortrait ? undefined : { boxSizing: "border-box" }}
        >
          {/* Top Tabs + Oversized Physical Autopilot Switch */}
          <div
            style={{
              flexShrink: 0,
              display: "flex",
              flexDirection: stage.isPortrait ? "column" : "row",
              alignItems: stage.isPortrait ? "stretch" : "center",
              justifyContent: "space-between",
              gap: stage.isPortrait ? 14 : 16,
              paddingBottom: stage.isPortrait ? 16 : 14,
              marginBottom: stage.isPortrait ? 18 : 12,
              borderBottom: "3px solid var(--mc-divider)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, overflow: "hidden" }}>
              {tabs.map((tab, idx) => {
                const active = idx === activeTabIndex;
                return (
                  <div
                    key={tab}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 10,
                      padding: stage.isPortrait ? "10px 18px" : "10px 18px",
                      background: active ? "#080D10" : "rgba(10,16,18,0.45)",
                      color: active ? "#6BFFEC" : "var(--mc-text-muted)",
                      border: `3px solid ${active ? "#6BFFEC" : "var(--mc-card-border-outer)"}`,
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: stage.isPortrait ? 22 : 21,
                      fontWeight: 900,
                      whiteSpace: "nowrap",
                    }}
                  >
                    <PixelIcon name={idx === 2 ? "map_scroll" : "code"} size={stage.isPortrait ? 26 : 24} />
                    <span>{tab}</span>
                  </div>
                );
              })}
            </div>

            {/* Physical Beveled Autopilot Lever */}
            <div
              style={{
                position: "relative",
                display: "inline-flex",
                alignItems: "center",
                alignSelf: stage.isPortrait ? "stretch" : "center",
                justifyContent: "space-between",
                gap: stage.isPortrait ? 14 : 18,
                height: stage.isPortrait ? undefined : 64,
                boxSizing: "border-box",
                padding: stage.isPortrait ? "12px 20px" : "10px 22px",
                background: "#0C1315",
                border: `4px solid ${autoOn ? "#4EE89B" : "#EF5350"}`,
                boxShadow: autoOn ? "0 0 18px rgba(78,232,155,0.35), 0 14px 24px rgba(0,0,0,0.45), 0 4px 0 #0A1011" : "0 10px 20px rgba(0,0,0,0.38), 0 4px 0 #0A1011",
                transform: "translateZ(26px)",
                fontFamily: "var(--mc-font-mono)",
                flexShrink: 0,
              }}
            >
              {autoOn && (
                <ParticleBurst
                  triggerKey={`auto-${autopilotToggleFrame}`}
                  frame={f - autopilotToggleFrame}
                  fps={fps}
                  count={12}
                  spread={96}
                  durationFrames={20}
                  particleSize={8}
                  colorPalette={["#4EE89B", "#FFD54F"]}
                />
              )}
              <span style={{ fontSize: stage.isPortrait ? 20 : 19, fontWeight: 900, color: autoOn ? "#6E8582" : "#FFD54F" }}>
                MANUAL
              </span>
              <div
                style={{
                  position: "relative",
                  width: 76,
                  height: 36,
                  background: autoOn ? "#1D7A4C" : "#3E2626",
                  border: "3px solid #0A1011",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    top: 3,
                    left: 3 + Math.max(0, Math.min(1, switchKnob)) * 40,
                    width: 26,
                    height: 24,
                    background: autoOn ? "#4EE89B" : "#EF5350",
                    border: "2px solid #0A1011",
                    boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.45)",
                  }}
                />
              </div>
              <span style={{ fontSize: stage.isPortrait ? 22 : 21, fontWeight: 900, color: autoOn ? "#4EE89B" : "#6E8582" }}>
                ⚡ AUTOPILOT
              </span>
            </div>
          </div>

          {/* Window Subtitle Status Strip */}
          <div
            style={{
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: stage.isPortrait ? 16 : 12,
              fontFamily: "var(--mc-font-mono)",
            }}
          >
            <span style={{ fontSize: stage.isPortrait ? 22 : 20, fontWeight: 800, color: "var(--mc-text-secondary)" }}>
              {windowTitle}
            </span>
            <span
              style={{
                position: "relative",
                overflow: "hidden",
                fontSize: stage.isPortrait ? 20 : 19,
                fontWeight: 900,
                padding: "5px 16px",
                background: patched ? "#4EE89B" : scanning ? "#FFD54F" : "var(--mc-bg-sunken)",
                color: patched || scanning ? "#062115" : "var(--mc-text-muted)",
                border: "2px solid #0A1011",
              }}
            >
              {patched ? "✓ 已自动修复" : scanning ? "◎ 正在扫描 AST..." : "READY"}
            </span>
          </div>

          {/* Code Editor Well */}
          <div
            style={{
              ...CRT_CODE_STYLE,
              position: "relative",
              flex: stage.isPortrait ? undefined : 1,
              minHeight: 0,
              padding: stage.isPortrait ? "28px 22px" : isDenseCode ? "12px 26px" : "14px 26px",
              border: `4px solid ${patched ? "#4EE89B" : scanning ? "#FFD54F" : "#1F3036"}`,
              display: "flex",
              flexDirection: "column",
              justifyContent: stage.isPortrait ? "flex-start" : "space-between",
              gap: stage.isPortrait ? 14 : isDenseCode ? 4 : 5,
              fontFamily: "var(--mc-font-mono)",
              overflow: "hidden",
              marginBottom: stage.isPortrait ? 20 : 16,
              boxSizing: "border-box",
            }}
          >
            {patched && (
              <ParticleBurst
                triggerKey={`ide-patch-${patchFrame}`}
                frame={patchAge}
                fps={fps}
                count={20}
                spread={175}
                durationFrames={28}
                particleSize={9}
                colorPalette={["#4EE89B", "#FFD54F", "#6BFFEC"]}
              />
            )}

            {/* Trailing Golden Laser Scan Cone */}
            {scanning && (
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: `${(6 + scanT * 86).toFixed(1)}%`,
                  height: 52,
                  transform: "translateY(-100%)",
                  background: "linear-gradient(180deg, transparent 0%, rgba(255,213,79,0.28) 84%, #FFD54F 100%)",
                  boxShadow: "0 6px 24px rgba(255,213,79,0.75)",
                  zIndex: 4,
                  pointerEvents: "none",
                }}
              />
            )}

            {codeLines.map((line) => {
              const isBugLine = line.lineNo === bugLineNo;
              if (isBugLine && patched) {
                return (
                  <React.Fragment key={line.lineNo}>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "46px 26px minmax(0, 1fr) auto",
                        alignItems: "center",
                        gap: 10,
                        padding: stage.isPortrait ? "10px 14px" : isDenseCode ? "5px 16px" : "7px 16px",
                        background: "rgba(239,83,80,0.14)",
                        borderLeft: "5px solid #EF5350",
                        color: "#FF8F8C",
                        fontSize: stage.isPortrait ? 23 : isDenseCode ? 22 : 24,
                        lineHeight: 1.2,
                        textDecoration: "line-through",
                        opacity: 0.72,
                      }}
                    >
                      <span style={{ color: "#8B6969" }}>{String(line.lineNo).padStart(2, "0")}</span>
                      <span>-</span>
                      <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {line.text}
                      </span>
                      <span style={{ fontSize: 16, fontWeight: 900, color: "#FF8F8C" }}>OLD</span>
                    </div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "46px 34px minmax(0, 1fr) auto",
                        alignItems: "center",
                        gap: 10,
                        padding: stage.isPortrait ? "14px 16px" : isDenseCode ? "7px 16px" : "10px 16px",
                        background: "rgba(78,232,155,0.22)",
                        borderLeft: "6px solid #4EE89B",
                        color: "#6FF7B4",
                        fontSize: stage.isPortrait ? 25 : isDenseCode ? 23 : 24,
                        lineHeight: 1.2,
                        fontWeight: 900,
                        marginTop: stage.isPortrait ? 6 : 2,
                        boxShadow: "0 10px 24px rgba(78,232,155,0.28)",
                        transform: `translateZ(22px) scale(${(0.96 + patchPop * 0.04).toFixed(3)})`,
                      }}
                    >
                      <span style={{ color: "#4EE89B" }}>{String(line.lineNo).padStart(2, "0")}</span>
                      <PixelIcon name="site_shield_verified" size={stage.isPortrait ? 30 : 28} />
                      <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {replacementLine}
                      </span>
                      <span
                        style={{
                          fontSize: stage.isPortrait ? 18 : 17,
                          fontWeight: 900,
                          color: "#062115",
                          background: "#4EE89B",
                          padding: "4px 12px",
                          border: "2px solid #0A1011",
                        }}
                      >
                        ✓ 已修复
                      </span>
                    </div>
                  </React.Fragment>
                );
              }

              const fg = isBugLine
                ? "#FF8F8C"
                : line.tone === "comment"
                  ? "#7A9491"
                  : line.tone === "fix"
                    ? "#6FF7B4"
                    : "#E8F2F0";
              const bg = isBugLine ? "rgba(239,83,80,0.22)" : "transparent";

              return (
                <div
                  key={line.lineNo}
                  style={{
                    display: "grid",
                    gridTemplateColumns: isBugLine ? "46px 34px minmax(0, 1fr) auto" : "46px 26px minmax(0, 1fr)",
                    alignItems: "center",
                    gap: 10,
                    padding: stage.isPortrait ? "12px 14px" : isDenseCode ? "6px 16px" : "9px 16px",
                    background: bg,
                    borderLeft: isBugLine ? "6px solid #EF5350" : "6px solid transparent",
                    color: fg,
                    fontSize: stage.isPortrait ? 25 : isDenseCode ? 23 : 24,
                    lineHeight: 1.2,
                    fontWeight: isBugLine ? 900 : 700,
                  }}
                >
                  <span style={{ color: isBugLine ? "#EF5350" : "#566B69" }}>
                    {String(line.lineNo).padStart(2, "0")}
                  </span>
                  {isBugLine ? (
                    <PixelIcon name="dev_bug_beetle" size={stage.isPortrait ? 30 : 28} />
                  ) : (
                    <span> </span>
                  )}
                  <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {line.text}
                  </span>
                  {isBugLine && (
                    <span
                      style={{
                        fontSize: stage.isPortrait ? 18 : 17,
                        fontWeight: 900,
                        color: "#FFFFFF",
                        background: "#EF5350",
                        padding: "4px 12px",
                        border: "2px solid #0A1011",
                      }}
                    >
                      ✗ 漏洞
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bottom Test Forge Deck */}
          <div
            style={{
              flexShrink: 0,
              minHeight: stage.isPortrait ? undefined : 220,
              boxSizing: "border-box",
              background: "#060B0D",
              border: `4px solid ${allPassed ? "#4EE89B" : "#1F3036"}`,
              padding: stage.isPortrait ? "22px 22px" : "20px 26px",
              display: "flex",
              flexDirection: "column",
              justifyContent: stage.isPortrait ? "flex-start" : "space-between",
              gap: stage.isPortrait ? 16 : 16,
              fontFamily: "var(--mc-font-mono)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: stage.isPortrait ? "column" : "row",
                alignItems: stage.isPortrait ? "stretch" : "center",
                justifyContent: "space-between",
                gap: 14,
              }}
            >
              <span style={{ fontSize: stage.isPortrait ? 24 : 24, fontWeight: 900, color: "#6BFFEC" }}>
                ❯ {testCommand}
              </span>
              {allPassed ? (
                <span
                  style={{
                    fontSize: stage.isPortrait ? 24 : 21,
                    fontWeight: 900,
                    color: "#062115",
                    background: "#4EE89B",
                    padding: "6px 18px",
                    border: "3px solid #0A1011",
                    textAlign: "center",
                  }}
                >
                  ✓ {passBadge}
                </span>
              ) : (
                !stage.isPortrait && (
                  <span
                    style={{
                      fontSize: 19,
                      fontWeight: 900,
                      color: patched ? "#FFD54F" : "#7F9693",
                      background: patched ? "rgba(255,213,79,0.12)" : "rgba(255,255,255,0.04)",
                      padding: "6px 16px",
                      border: `2px solid ${patched ? "#FFD54F" : "#2A3C40"}`,
                    }}
                  >
                    {patched ? "◎ RUNNING TEST SUITES..." : "STANDBY · AWAITING PATCH"}
                  </span>
                )
              )}
            </div>

            {/* Chunky 12-block emerald Voxel Power Bar */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: stage.isPortrait ? 6 : 8 }}>
              {Array.from({ length: 12 }, (_, idx) => (
                <span
                  key={idx}
                  style={{
                    height: stage.isPortrait ? 26 : 28,
                    background: idx < filledSegs ? "#4EE89B" : "#15211E",
                    border: "2px solid #0A1011",
                    boxShadow: idx < filledSegs ? "inset 0 3px 0 rgba(255,255,255,0.35)" : "none",
                  }}
                />
              ))}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: stage.isPortrait ? "1fr" : `repeat(${Math.min(3, testSuites.length)}, 1fr)`,
                gap: stage.isPortrait ? 12 : 16,
              }}
            >
              {testSuites.map((suite, idx) => {
                const tickAt = patchFrame + 10 + idx * 7;
                const passed = f >= tickAt || staticMode;
                const tp = passed
                  ? staticMode
                    ? 1
                    : evaluateSpring({ frame: Math.max(0, f - tickAt), fps, damping: 14, stiffness: 250, mass: 0.65 })
                  : 0;
                return (
                  <div
                    key={suite}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      padding: stage.isPortrait ? "14px 18px" : "15px 20px",
                      background: passed ? "rgba(78,232,155,0.18)" : "rgba(255,255,255,0.03)",
                      border: `3px solid ${passed ? "#4EE89B" : "#223236"}`,
                      fontSize: stage.isPortrait ? 23 : 20,
                      fontWeight: 900,
                      color: passed ? "#F4F9F7" : "#7F9693",
                      opacity: passed ? Math.min(1, tp * 1.4) : 0.55,
                    }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 10, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      <PixelIcon name={passed ? "check" : "minus"} size={stage.isPortrait ? 26 : 24} color={passed ? "#4EE89B" : "#566C6A"} />
                      <span>{suite}</span>
                    </span>
                    <span
                      style={{
                        flexShrink: 0,
                        color: passed ? "#062115" : "#7F9693",
                        background: passed ? "#4EE89B" : "#1B282C",
                        padding: "4px 12px",
                        fontSize: stage.isPortrait ? 18 : 17,
                        border: "2px solid #0A1011",
                      }}
                    >
                      {passed ? "PASS" : "WAIT"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </GildedOctagonPanel>
      </div>
    </div>
  );
};
