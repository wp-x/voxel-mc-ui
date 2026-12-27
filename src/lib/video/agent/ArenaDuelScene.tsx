import React from "react";
import { PixelIcon, easeOutCubic, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps } from "../../core";
import { HeroCrestMedallion } from "../../hud/HeroCrestMedallion";
import { PixelCardFrame } from "../../surfaces/PixelCardFrame";
import { useVideoStage } from "../stage/VideoStage";

export interface ArenaContestant {
  name: string;
  badge: string;
  icon?: CustomIconName;
  finishFrame: number;
  durationSec: number;
  tokensUsed: number;
  maxTokensScale: number;
  steps: string[];
  scoreLabel?: string;
  isWinner?: boolean;
}

export interface ArenaDuelSceneProps extends MotionTimelineProps, McBaseProps {
  taskPrompt: string;
  /** Unit label appended to contestant durations (default "s", e.g. "min" for real-world bug fixes). */
  durationUnit?: string;
  left: ArenaContestant;
  right: ArenaContestant;
  verdictFrame?: number;
  verdictBanner: string;
}

/**
 * Side-by-side (16:9) or Top-vs-Bottom (9:16) AI model race & benchmark duel.
 */
export const ArenaDuelScene: React.FC<ArenaDuelSceneProps> = ({
  taskPrompt,
  durationUnit = "s",
  left,
  right,
  verdictFrame = 86,
  verdictBanner,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? verdictFrame + 24 : (controlledFrame ?? stage.frame);
  const verdictShown = f >= verdictFrame || staticMode;
  const verdictPop = verdictShown
    ? evaluateSpring({ frame: Math.max(0, f - verdictFrame), fps, damping: 12, stiffness: 240, mass: 0.72 })
    : 0;

  const renderCard = (c: ArenaContestant) => {
    const p = Math.max(0, Math.min(1, f / Math.max(1, c.finishFrame)));
    const easedP = staticMode ? 1 : easeOutCubic(p);
    const done = f >= c.finishFrame || staticMode;
    const isChamp = verdictShown && c.isWinner;
    const curSec = (c.durationSec * easedP).toFixed(1);
    const curTokens = Math.round(c.tokensUsed * easedP);
    const tokenRatio = Math.min(1, (c.tokensUsed / Math.max(1, c.maxTokensScale)) * easedP);
    const completedSteps = Math.floor(easedP * c.steps.length);

    const isDarkCard = isChamp || (done && Boolean(c.isWinner));
    const cardTitleColor = isDarkCard ? "#F4F9F7" : "var(--mc-text-primary)";
    const cardMutedColor = isDarkCard ? "#C7DAD4" : "var(--mc-text-muted)";

    return (
      <PixelCardFrame
        mode={isChamp ? "hidden" : done && c.isWinner ? "emerald" : "standard"}
        padding={stage.isPortrait ? "24px 26px" : "28px 32px"}
        style={{ height: "100%", display: "flex", flexDirection: "column" }}
      >
        {/* Top identity row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <PixelIcon name={c.icon ?? "dev_cpu_chip"} size={stage.isPortrait ? 48 : 50} />
            <div>
              <div style={{ fontSize: stage.isPortrait ? 32 : 30, fontWeight: 900, color: cardTitleColor }}>
                {c.name}
              </div>
              <div style={{ fontFamily: "var(--mc-font-mono)", fontSize: stage.isPortrait ? 18 : 17, color: cardMutedColor, fontWeight: 800 }}>
                {c.badge}
              </div>
            </div>
          </div>

          {isChamp ? (
            <span
              style={{
                fontSize: stage.isPortrait ? 22 : 20,
                fontWeight: 900,
                padding: "6px 14px",
                background: "#FFD54F",
                color: "#141004",
                border: "3px solid #0A1011",
              }}
            >
              ★ 胜出
            </span>
          ) : (
            <span
              style={{
                fontFamily: "var(--mc-font-mono)",
                fontSize: stage.isPortrait ? 20 : 18,
                fontWeight: 900,
                padding: "5px 12px",
                background: done ? "rgba(78,232,155,0.2)" : "var(--mc-bg-sunken)",
                color: done ? "#4EE89B" : "var(--mc-text-secondary)",
                border: "2px solid var(--mc-divider)",
              }}
            >
              {done ? "完成" : "运行中"}
            </span>
          )}
        </div>

        {/* Big Numeric Stopwatch & Token Bar */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
          <div style={{ padding: "14px 16px", background: isDarkCard ? "#0B1215" : "var(--mc-bg-sunken)", border: "3px solid #0A1011" }}>
            <div style={{ fontSize: 16, color: cardMutedColor, fontWeight: 800 }}>耗时</div>
            <div
              style={{
                fontFamily: "var(--mc-font-numeral)",
                fontVariantNumeric: "tabular-nums",
                fontSize: stage.isPortrait ? 42 : 44,
                fontWeight: 900,
                color: isChamp ? "#4EE89B" : cardTitleColor,
                marginTop: 4,
              }}
            >
              {curSec}{durationUnit}
            </div>
          </div>
          <div style={{ padding: "14px 16px", background: isDarkCard ? "#0B1215" : "var(--mc-bg-sunken)", border: "3px solid #0A1011" }}>
            <div style={{ fontSize: 16, color: cardMutedColor, fontWeight: 800 }}>Token 消耗</div>
            <div
              style={{
                fontFamily: "var(--mc-font-numeral)",
                fontVariantNumeric: "tabular-nums",
                fontSize: stage.isPortrait ? 38 : 40,
                fontWeight: 900,
                color: isChamp ? "#FFD54F" : isDarkCard ? "#E8F2F0" : "var(--mc-text-secondary)",
                marginTop: 4,
              }}
            >
              {curTokens.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Token Consumption Energy Bar */}
        <div
          style={{
            height: 22,
            background: isDarkCard ? "#0B1215" : "var(--mc-bg-sunken)",
            border: "3px solid #0A1011",
            marginBottom: 18,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${Math.round(tokenRatio * 100)}%`,
              height: "100%",
              background: isChamp ? "#4EE89B" : c.isWinner ? "#5AC8FA" : "#EF5350",
            }}
          />
        </div>

        {/* Step Checkoffs */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: "auto" }}>
          {c.steps.map((st, idx) => {
            const checked = idx < completedSteps || done;
            return (
              <div
                key={st}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  fontSize: stage.isPortrait ? 22 : 21,
                  fontWeight: 800,
                  color: checked ? cardTitleColor : cardMutedColor,
                }}
              >
                <span style={{ color: checked ? (isDarkCard ? "#4EE89B" : "var(--mc-green)") : cardMutedColor, fontFamily: "var(--mc-font-mono)" }}>
                  {checked ? "✓" : "○"}
                </span>
                <span>{st}</span>
              </div>
            );
          })}
        </div>
      </PixelCardFrame>
    );
  };

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: stage.isPortrait ? 22 : 28,
        ...style,
      }}
    >
      {/* Prompt Header */}
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            padding: "10px 26px",
            background: "var(--mc-plaque-mid)",
            border: "4px solid var(--mc-plaque-border)",
            fontSize: stage.isPortrait ? 26 : 26,
            fontWeight: 900,
            color: "var(--mc-text-primary)",
          }}
        >
          <PixelIcon name="sword" size={28} color="var(--mc-accent)" />
          <span>同题实测：{taskPrompt}</span>
        </div>
      </div>

      {/* Duel Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: stage.isPortrait ? "1fr" : "minmax(0, 1fr) 128px minmax(0, 1fr)",
          gap: stage.isPortrait ? 18 : 22,
          alignItems: "center",
        }}
      >
        {renderCard(left)}

        <div style={{ display: "flex", justifyContent: "center", alignItems: "center" }}>
          <HeroCrestMedallion
            badgeValue="VS"
            size={stage.isPortrait ? 92 : 114}
            accent="#FFD54F"
            isFinale={verdictShown}
          />
        </div>

        {renderCard(right)}
      </div>

      {/* Verdict Delta Banner */}
      {verdictShown && (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            opacity: Math.min(1, verdictPop * 1.4),
            transform: `translateY(${((1 - verdictPop) * 20).toFixed(1)}px) scale(${(0.9 + verdictPop * 0.1).toFixed(3)})`,
          }}
        >
          <div
            style={{
              padding: stage.isPortrait ? "14px 32px" : "16px 42px",
              background: "#FFD54F",
              color: "#141004",
              border: "5px solid #0A1011",
              boxShadow: "0 0 28px rgba(255,213,79,0.5), 4px 5px 0 #0A1011",
              fontSize: stage.isPortrait ? 32 : 34,
              fontWeight: 900,
              letterSpacing: "0.02em",
            }}
          >
            {verdictBanner}
          </div>
        </div>
      )}
    </div>
  );
};
