import React from "react";
import { PixelIcon, easeInOutQuad } from "../../core";
import type { McBaseProps, MotionTimelineProps } from "../../core";
import { PixelCardFrame } from "../../surfaces/PixelCardFrame";
import { useVideoStage } from "../stage/VideoStage";

export interface BeforeAfterWipeSceneProps extends MotionTimelineProps, McBaseProps {
  title?: string;
  beforeLabel?: string;
  afterLabel?: string;
  beforeTitle: string;
  beforeBullets: string[];
  afterTitle: string;
  afterBullets: string[];
  wipeStartFrame?: number;
  wipeDurationFrames?: number;
  /** Final split percentage showing the Before side (default 14 so After dominates cleanly). */
  restSplitPercent?: number;
}

/**
 * Pixel laser scanline wipe contrasting Before (old workflow / Redstone) vs After (upgraded / Emerald).
 * Sweeps horizontally in 16:9 and top-to-bottom in 9:16.
 */
export const BeforeAfterWipeScene: React.FC<BeforeAfterWipeSceneProps> = ({
  title = "工作流改造前后对比",
  beforeLabel = "BEFORE · 改造前",
  afterLabel = "AFTER · 改造后",
  beforeTitle,
  beforeBullets,
  afterTitle,
  afterBullets,
  wipeStartFrame = 18,
  wipeDurationFrames = 46,
  restSplitPercent = 14,
  frame: controlledFrame,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const f = staticMode ? wipeStartFrame + wipeDurationFrames : (controlledFrame ?? stage.frame);
  const rawT = Math.max(0, Math.min(1, (f - wipeStartFrame) / Math.max(1, wipeDurationFrames)));
  const eased = easeInOutQuad(rawT);
  // Sweeps from 88% Before down to restSplitPercent% Before
  const beforePct = 88 - (88 - restSplitPercent) * eased;

  const afterCard = (
    <PixelCardFrame mode="emerald" padding={stage.isPortrait ? "34px 30px" : "42px 48px"} style={{ width: "100%", height: "100%" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 26, height: "100%" }}>
        <span
          style={{
            alignSelf: "flex-start",
            fontFamily: "var(--mc-font-mono)",
            fontSize: stage.isPortrait ? 22 : 20,
            fontWeight: 900,
            padding: "6px 16px",
            background: "#4EE89B",
            color: "#062115",
            border: "3px solid #0A1011",
          }}
        >
          {afterLabel}
        </span>
        <div style={{ fontSize: stage.isPortrait ? 44 : 50, fontWeight: 900, color: "#F4F9F7", lineHeight: 1.22 }}>
          {afterTitle}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {afterBullets.map((b) => (
            <div key={b} style={{ display: "flex", alignItems: "center", gap: 14, fontSize: stage.isPortrait ? 28 : 28, fontWeight: 800, color: "#E6F6EE" }}>
              <PixelIcon name="check" size={30} color="#4EE89B" />
              <span>{b}</span>
            </div>
          ))}
        </div>
      </div>
    </PixelCardFrame>
  );

  const beforeCard = (
    <PixelCardFrame mode="redstone" padding={stage.isPortrait ? "34px 30px" : "42px 48px"} style={{ width: "100%", height: "100%" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 26, height: "100%" }}>
        <span
          style={{
            alignSelf: "flex-start",
            fontFamily: "var(--mc-font-mono)",
            fontSize: stage.isPortrait ? 22 : 20,
            fontWeight: 900,
            padding: "6px 16px",
            background: "#EF5350",
            color: "#FFFFFF",
            border: "3px solid #18080A",
          }}
        >
          {beforeLabel}
        </span>
        <div style={{ fontSize: stage.isPortrait ? 44 : 50, fontWeight: 900, color: "#F4F9F7", lineHeight: 1.22 }}>
          {beforeTitle}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {beforeBullets.map((b) => (
            <div key={b} style={{ display: "flex", alignItems: "center", gap: 14, fontSize: stage.isPortrait ? 28 : 28, fontWeight: 800, color: "#F2D2D2" }}>
              <PixelIcon name="close" size={28} color="#EF5350" />
              <span>{b}</span>
            </div>
          ))}
        </div>
      </div>
    </PixelCardFrame>
  );

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 24,
        ...style,
      }}
    >
      <div style={{ fontSize: stage.isPortrait ? 42 : 44, fontWeight: 900, color: "var(--mc-text-primary)", textShadow: "var(--mc-text-shadow-md)" }}>
        {title}
      </div>

      <div style={{ position: "relative", flex: 1, maxHeight: stage.isPortrait ? 920 : 620, width: "100%", overflow: "hidden" }}>
        {/* Full After layer underneath */}
        <div style={{ position: "absolute", inset: 0 }}>{afterCard}</div>

        {/* Clipped Before layer on top */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            clipPath: stage.isPortrait
              ? `inset(0 0 ${(100 - beforePct).toFixed(2)}% 0)`
              : `inset(0 ${(100 - beforePct).toFixed(2)}% 0 0)`,
          }}
        >
          {beforeCard}
        </div>

        {/* Glowing Pixel Laser Scanline Divider */}
        <div
          aria-hidden="true"
          style={
            stage.isPortrait
              ? {
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: `${beforePct.toFixed(2)}%`,
                  height: 10,
                  background: "#FFD54F",
                  borderTop: "2px solid #0A1011",
                  borderBottom: "2px solid #0A1011",
                  boxShadow: "0 0 26px rgba(255, 213, 79, 0.9)",
                  transform: "translateY(-50%)",
                }
              : {
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: `${beforePct.toFixed(2)}%`,
                  width: 10,
                  background: "#FFD54F",
                  borderLeft: "2px solid #0A1011",
                  borderRight: "2px solid #0A1011",
                  boxShadow: "0 0 26px rgba(255, 213, 79, 0.9)",
                  transform: "translateX(-50%)",
                }
          }
        />
      </div>
    </div>
  );
};
