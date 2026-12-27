import React, { useEffect, useState } from "react";
import { HighlightText, PixelIcon, useMcUi } from "../core";
import type { BuiltInIconName, McBaseProps, MotionTimelineProps, TextSegment } from "../core";
import { MarqueeBorderOverlay, SilverIconSlot, chamferClip } from "./shared";
import { PixelSparkles } from "./PixelSparkles";
import { ParticleBurst } from "./ParticleBurst";

export interface HiddenBranchBannerProps extends MotionTimelineProps, McBaseProps {
  stage1Label?: string;
  stage1Title: string;
  stage1Segments?: TextSegment[];
  stage1Icon?: BuiltInIconName;
  stage1ActionLabel?: string;
  stage2Label?: string;
  stage2Title: string;
  stage2Segments?: TextSegment[];
  stage2RewardIcon?: BuiltInIconName;
  stage2Badge?: string;
  stage2ActionLabel?: string;
  flipped?: boolean;
  defaultFlipped?: boolean;
  onFlipChange?: (flipped: boolean) => void;
  onAcceptReward?: () => void;
  autoFlipDelayMs?: number;
}

export const HiddenBranchBanner: React.FC<HiddenBranchBannerProps> = ({
  stage1Label = "隐藏支线发现",
  stage1Title,
  stage1Segments,
  stage1Icon = "mystic_flower",
  stage1ActionLabel = "点击翻转揭晓",
  stage2Label = "秘境额外奖励",
  stage2Title,
  stage2Segments,
  stage2RewardIcon = "hud_diamond",
  stage2Badge = "已解锁",
  stage2ActionLabel = "收下奖励",
  flipped: controlledFlipped,
  defaultFlipped = false,
  onFlipChange,
  onAcceptReward,
  autoFlipDelayMs,
  frame: controlledFrame,
  staticMode = false,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const [uncontrolledFlipped, setUncontrolledFlipped] = useState(defaultFlipped);
  const [burstKey, setBurstKey] = useState(0);

  const isFlipped = controlledFlipped ?? uncontrolledFlipped;

  useEffect(() => {
    if (!autoFlipDelayMs || autoFlipDelayMs <= 0 || isFlipped || controlledFlipped !== undefined) {
      return;
    }
    const timer = window.setTimeout(() => {
      setUncontrolledFlipped(true);
      onFlipChange?.(true);
      setBurstKey((k) => k + 1);
      playSound("hidden_portal");
    }, autoFlipDelayMs);
    return () => window.clearTimeout(timer);
  }, [autoFlipDelayMs, isFlipped, controlledFlipped, onFlipChange, playSound]);

  const toggleFlip = () => {
    const next = !isFlipped;
    if (controlledFlipped === undefined) {
      setUncontrolledFlipped(next);
    }
    onFlipChange?.(next);
    if (next) {
      setBurstKey((k) => k + 1);
      playSound("hidden_portal");
    } else {
      playSound("click");
    }
  };

  const handleRewardClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setBurstKey((k) => k + 1);
    playSound("unlock_chord");
    onAcceptReward?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleFlip();
    }
  };

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 520,
        perspective: 1100,
        ...style,
      }}
    >
      <div
        role="button"
        tabIndex={0}
        aria-pressed={isFlipped}
        aria-label={isFlipped ? `${stage2Label}：${stage2Title}` : `${stage1Label}：${stage1Title}`}
        onClick={toggleFlip}
        onKeyDown={handleKeyDown}
        className="mc-focusable"
        style={{
          position: "relative",
          width: "100%",
          cursor: "pointer",
          transformStyle: "preserve-3d",
          transform: isFlipped ? "rotateX(180deg)" : "rotateX(0deg)",
          transition: reducedMotion
            ? "none"
            : "transform 480ms cubic-bezier(0.22, 1.32, 0.36, 1)",
        }}
      >
        {/* Stage 1 Front Face */}
        <div
          style={{
            position: "relative",
            width: "100%",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            padding: "16px 18px",
            background:
              "linear-gradient(135deg, rgba(66, 36, 108, 0.97) 0%, rgba(34, 20, 56, 0.98) 58%, rgba(56, 38, 18, 0.96) 100%)",
            border: "4px solid #100D18",
            boxShadow:
              "inset 0 0 26px rgba(169,120,248,0.34), 0 8px 18px rgba(0,0,0,0.48), 4px 4px 0 #0C0912",
          }}
        >
          <MarqueeBorderOverlay
            variant="hidden"
            phaseFrame={controlledFrame}
            inset={1}
            radius={2}
            strokeWidth={3}
            animated={!staticMode && !reducedMotion}
          />
          <PixelSparkles
            color="purple-gold"
            count={6}
            size={11}
            seed={`hb-front-${stage1Title}`}
            frame={controlledFrame}
            staticMode={staticMode || reducedMotion}
          />

          <div
            style={{
              position: "relative",
              zIndex: 2,
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <SilverIconSlot
              icon={stage1Icon}
              size={52}
              iconColor="#FFD54F"
              hiddenMode
              accentGlow="rgba(169,120,248,0.52)"
            />

            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: "0.1em",
                  color: "#FFD54F",
                  textShadow: "0 0 8px rgba(255,213,79,0.5), 1px 1px 0 #0D0916",
                  marginBottom: 4,
                }}
              >
                ✦ {stage1Label}
              </div>
              <div
                style={{
                  fontSize: 17,
                  fontWeight: 900,
                  lineHeight: 1.35,
                  background: "linear-gradient(90deg, #EBD4FF 0%, #FFD54F 65%, #FFF8D8 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  filter: "drop-shadow(1px 2px 0 rgba(12,8,20,0.9))",
                }}
              >
                {stage1Title}
              </div>
              {stage1Segments && stage1Segments.length > 0 && (
                <div
                  style={{
                    marginTop: 5,
                    fontSize: 13,
                    color: "#DFD1F2",
                    lineHeight: 1.48,
                  }}
                >
                  <HighlightText segments={stage1Segments} />
                </div>
              )}
            </div>

            <span
              style={{
                flexShrink: 0,
                padding: "5px 10px",
                fontSize: 11.5,
                fontWeight: 800,
                color: "#1B1202",
                background: "linear-gradient(180deg, #FFE474 0%, #F5B427 100%)",
                border: "2px solid #100D18",
                clipPath: chamferClip(4),
                whiteSpace: "nowrap",
              }}
            >
              {stage1ActionLabel}
            </span>
          </div>
        </div>

        {/* Stage 2 Back Face (bonus reward prompt) */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateX(180deg)",
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            gap: 14,
            background:
              "linear-gradient(135deg, rgba(46, 36, 18, 0.98) 0%, rgba(28, 22, 42, 0.99) 100%)",
            border: "4px solid #0C0A12",
            boxShadow:
              "inset 0 0 0 2px #FFD54F, inset 0 0 22px rgba(255,213,79,0.28), 4px 4px 0 #0C0912",
          }}
        >
          <PixelSparkles
            color="gold"
            count={5}
            size={10}
            seed={`hb-back-${stage2Title}`}
            frame={controlledFrame}
            staticMode={staticMode || reducedMotion}
          />

          <SilverIconSlot
            icon={stage2RewardIcon}
            size={50}
            iconColor="#FFD54F"
            accentGlow="rgba(255,213,79,0.45)"
          />

          <div style={{ flex: 1, minWidth: 0, position: "relative", zIndex: 2 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 3,
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: "0.08em",
                  color: "#FFE066",
                }}
              >
                {stage2Label}
              </span>
              <span
                style={{
                  padding: "1px 6px",
                  fontSize: 10.5,
                  fontWeight: 800,
                  color: "#091812",
                  background: "#5AF0A4",
                  border: "1px solid #0A1011",
                }}
              >
                {stage2Badge}
              </span>
            </div>
            <div
              style={{
                fontSize: 16,
                fontWeight: 900,
                color: "#FFF8D8",
                textShadow: "1px 2px 0 #0A0E0F",
              }}
            >
              {stage2Title}
            </div>
            {stage2Segments && stage2Segments.length > 0 && (
              <div
                style={{
                  marginTop: 4,
                  fontSize: 12.5,
                  color: "#E8DFC8",
                  lineHeight: 1.45,
                }}
              >
                <HighlightText segments={stage2Segments} />
              </div>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6, flexShrink: 0, zIndex: 3 }}>
            <button
              type="button"
              onClick={handleRewardClick}
              className="mc-focusable"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "6px 12px",
                fontFamily: "var(--mc-font-pixel)",
                fontSize: 12,
                fontWeight: 800,
                color: "#1B1202",
                background: "linear-gradient(180deg, #FFF099 0%, #FFB82A 100%)",
                border: "2px solid #0C100D",
                clipPath: chamferClip(4),
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              <PixelIcon name="check" size={13} color="#1B1202" />
              {stage2ActionLabel}
            </button>
          </div>
        </div>
      </div>

      <ParticleBurst
        triggerKey={burstKey}
        colorPalette={["#FFD54F", "#C59BFF", "#FFF8D8", "#6BFFEC"]}
        count={20}
        spread={96}
        particleSize={6}
      />
    </div>
  );
};
