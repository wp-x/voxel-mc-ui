import React from "react";
import { PixelIcon, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { PixelCardFrame } from "../../surfaces/PixelCardFrame";
import { useVideoStage } from "../stage/VideoStage";
import { parseBracketSegments } from "../types";

export interface ConceptReframeCardProps extends MotionTimelineProps, McBaseProps {
  eyebrow?: string;
  mythLabel?: string;
  mythText: string;
  truthLabel?: string;
  truthText: string;
  truthIcon?: CustomIconName;
  evidenceTags?: string[];
  strikeFrame?: number;
  truthFrame?: number;
}

/**
 * Three-beat cognitive correction archetype:
 * 1) Show the common misconception card.
 * 2) Strike it out in Redstone red with damped error recoil.
 * 3) Slam in the tested truth card with emerald/gold burst.
 */
export const ConceptReframeCard: React.FC<ConceptReframeCardProps> = ({
  eyebrow = "实测真相纠偏",
  mythLabel = "✗ 以为是",
  mythText,
  truthLabel = "✓ 实测真相",
  truthText,
  truthIcon = "badge_trophy_gold",
  evidenceTags = [],
  strikeFrame = 28,
  truthFrame = 46,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? truthFrame + 36 : (controlledFrame ?? stage.frame);

  const mythEnter = evaluateSpring({ frame: f, fps, damping: 14, stiffness: 220, mass: 0.72 });
  const strikeProgress = Math.max(0, Math.min(1, (f - strikeFrame) / 10));
  const shakeDt = f - strikeFrame;
  const shakeX =
    shakeDt >= 0 && shakeDt <= 14 && !staticMode
      ? Math.sin(shakeDt * 2.5) * 14 * Math.exp(-shakeDt * 0.25)
      : 0;

  const truthVisible = f >= truthFrame || staticMode;
  const truthPop = evaluateSpring({
    frame: Math.max(0, f - truthFrame),
    fps,
    damping: 12,
    stiffness: 245,
    mass: 0.74,
  });

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: stage.isPortrait ? 36 : 34,
        ...style,
      }}
    >
      {/* Compact Eyebrow Pill */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 12,
          padding: "10px 24px",
          background: "var(--mc-plaque-mid)",
          border: "4px solid var(--mc-plaque-border)",
          boxShadow: "inset 2px 2px 0 var(--mc-plaque-bevel-light), var(--mc-shadow-sm)",
          fontFamily: "var(--mc-font-mono)",
          fontSize: stage.isPortrait ? 26 : 22,
          fontWeight: 900,
          letterSpacing: "0.1em",
          color: "var(--mc-accent)",
        }}
      >
        <PixelIcon name="warning" size={26} color="var(--mc-accent)" />
        <span>{eyebrow}</span>
      </div>

      {/* Myth / Old Belief Card */}
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: stage.isPortrait ? 880 : 1260,
          opacity: Math.min(1, mythEnter * 1.4) * (strikeProgress > 0.5 ? 0.58 : 1),
          transform: `translateX(${shakeX.toFixed(1)}px) translateY(${((1 - mythEnter) * 28).toFixed(1)}px) scale(${(strikeProgress > 0.5 ? 0.94 : 1).toFixed(3)}) rotate(${(strikeProgress * -1.4).toFixed(2)}deg)`,
        }}
      >
        <PixelCardFrame
          mode={strikeProgress > 0.1 ? "redstone" : "standard"}
          padding={stage.isPortrait ? "34px 36px" : "30px 44px"}
          header={
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span
                style={{
                  fontSize: stage.isPortrait ? 26 : 24,
                  fontWeight: 900,
                  padding: "4px 16px",
                  background: strikeProgress > 0.1 ? "#EF5350" : "var(--mc-surface-muted)",
                  color: strikeProgress > 0.1 ? "#FFFFFF" : "var(--mc-text-muted)",
                  border: "3px solid #0A1011",
                }}
              >
                {mythLabel}
              </span>
            </div>
          }
        >
          <div
            style={{
              position: "relative",
              fontSize: stage.isPortrait ? 44 : 46,
              fontWeight: 900,
              lineHeight: 1.32,
              color: strikeProgress > 0.1 ? "#F4D6D6" : "var(--mc-text-primary)",
            }}
          >
            {mythText}
            {/* Redstone diagonal strike-through bar */}
            {strikeProgress > 0 && (
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: "-2%",
                  top: "50%",
                  height: 12,
                  width: `${(strikeProgress * 104).toFixed(1)}%`,
                  background: "#EF5350",
                  border: "3px solid #18080A",
                  transform: "translateY(-50%) rotate(-1.5deg)",
                  boxShadow: "0 0 22px rgba(239, 83, 80, 0.72)",
                }}
              />
            )}
          </div>
        </PixelCardFrame>
      </div>

      {/* Arrow Pivot */}
      {truthVisible && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 68,
            height: 68,
            background: "var(--mc-green)",
            color: "#07140D",
            border: "4px solid #0A1011",
            boxShadow: "0 0 22px rgba(78,232,155,0.45), var(--mc-shadow-sm)",
            fontSize: 38,
            fontWeight: 900,
            transform: `scale(${(0.5 + truthPop * 0.5).toFixed(3)})`,
          }}
        >
          ↓
        </div>
      )}

      {/* Truth / Tested Reality Card */}
      {truthVisible && (
        <div
          style={{
            position: "relative",
            width: "100%",
            maxWidth: stage.isPortrait ? 880 : 1260,
            opacity: Math.min(1, truthPop * 1.4),
            transform: `translateY(${((1 - truthPop) * 38).toFixed(1)}px) scale(${(0.9 + truthPop * 0.1).toFixed(3)})`,
          }}
        >
          <ParticleBurst
            triggerKey={truthFrame}
            frame={f - truthFrame}
            fps={fps}
            count={18}
            spread={180}
            durationFrames={34}
            particleSize={10}
            colorPalette={["#4EE89B", "#FFD54F", "#6BFFEC", "#FFFFFF"]}
          />
          <GildedOctagonPanel
            chamfer={16}
            crownGems
            accentColor="#4EE89B"
            staticMode={staticMode}
            padding={stage.isPortrait ? "38px 36px" : "36px 48px"}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 18 }}>
              <PixelIcon name={truthIcon} size={stage.isPortrait ? 52 : 48} />
              <span
                style={{
                  fontSize: stage.isPortrait ? 28 : 26,
                  fontWeight: 900,
                  padding: "6px 18px",
                  background: "#4EE89B",
                  color: "#062115",
                  border: "3px solid #0A1011",
                }}
              >
                {truthLabel}
              </span>
            </div>
            <div
              style={{
                fontSize: stage.isPortrait ? 48 : 50,
                fontWeight: 900,
                lineHeight: 1.28,
                color: "var(--mc-text-primary)",
                textShadow: "var(--mc-text-shadow-md)",
              }}
            >
              {parseBracketSegments(truthText, "green").map((seg, i) =>
                seg.highlight ? (
                  <span
                    key={i}
                    style={{
                      color: "var(--mc-green)",
                      textShadow: "none",
                      borderBottom: "5px solid var(--mc-green)",
                      paddingBottom: 2,
                    }}
                  >
                    {seg.text}
                  </span>
                ) : (
                  <React.Fragment key={i}>{seg.text}</React.Fragment>
                )
              )}
            </div>
            {evidenceTags.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
                {evidenceTags.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: stage.isPortrait ? 24 : 21,
                      fontWeight: 900,
                      padding: "7px 16px",
                      background: "var(--mc-bg-sunken)",
                      color: "var(--mc-green)",
                      border: "3px solid var(--mc-green)",
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </GildedOctagonPanel>
        </div>
      )}
    </div>
  );
};
