import React from "react";
import { PixelIcon, evaluateSpring } from "../../core";
import type { CustomIconName, McBaseProps, MotionTimelineProps } from "../../core";
import { ParticleBurst } from "../../feedback/ParticleBurst";
import { PixelSparkles } from "../../feedback/PixelSparkles";
import { useVideoStage } from "../stage/VideoStage";

export type MeasuredBarTone = "gold" | "emerald" | "cyan" | "purple" | "stone" | "redstone";

export interface MeasuredBarItem {
  id: string;
  label: string;
  sublabel?: string;
  value: number;
  displayValue?: string;
  tone?: MeasuredBarTone;
  icon?: CustomIconName;
}

export interface MeasuredBarsSceneProps extends MotionTimelineProps, McBaseProps {
  title: string;
  subtitle?: string;
  unit?: string;
  maxValue?: number;
  highlightId?: string;
  items: MeasuredBarItem[];
  staggerFrames?: number;
  /** Optional 3-metric bottom summary strip rendered under 9:16 vertical pillars. */
  footerStats?: Array<{ value: string; label: string }>;
}

const BAR_COLORS: Record<MeasuredBarTone, { fill: string; vFill: string; border: string; text: string }> = {
  gold: {
    fill: "linear-gradient(90deg, #D99B16 0%, #FFD54F 100%)",
    vFill: "linear-gradient(180deg, #FFE066 0%, #D99B16 100%)",
    border: "#FFD54F",
    text: "#C98300",
  },
  emerald: {
    fill: "linear-gradient(90deg, #1E9E62 0%, #4EE89B 100%)",
    vFill: "linear-gradient(180deg, #6FF7B4 0%, #1B995D 100%)",
    border: "#4EE89B",
    text: "#15804C",
  },
  cyan: {
    fill: "linear-gradient(90deg, #1698B8 0%, #6BFFEC 100%)",
    vFill: "linear-gradient(180deg, #6BFFEC 0%, #148AA8 100%)",
    border: "#6BFFEC",
    text: "#0E7490",
  },
  purple: {
    fill: "linear-gradient(90deg, #7444C4 0%, #C59BFF 100%)",
    vFill: "linear-gradient(180deg, #C59BFF 0%, #6E3EBC 100%)",
    border: "#C59BFF",
    text: "#6D35C9",
  },
  stone: {
    fill: "linear-gradient(90deg, #62696C 0%, #969FA3 100%)",
    vFill: "linear-gradient(180deg, #A4ADB0 0%, #5B6366 100%)",
    border: "#9EA2A4",
    text: "#5A6266",
  },
  redstone: {
    fill: "linear-gradient(90deg, #B52A28 0%, #EF5350 100%)",
    vFill: "linear-gradient(180deg, #FF7B78 0%, #B52A28 100%)",
    border: "#EF5350",
    text: "#C62828",
  },
};

/**
 * Common-scale VoxelMC benchmark visualization.
 * Renders horizontal beveled bars in 16:9 and monumental rising vertical Voxel pillars in 9:16!
 */
export const MeasuredBarsScene: React.FC<MeasuredBarsSceneProps> = ({
  title,
  subtitle,
  unit = "",
  maxValue,
  highlightId,
  items,
  staggerFrames = 8,
  footerStats,
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? 120 : (controlledFrame ?? stage.frame);
  const scaleMax = maxValue ?? Math.max(1, ...items.map((it) => it.value)) * 1.15;

  const champ = items.find((it) => it.id === highlightId) ?? items[0];
  const minVal = Math.min(...items.map((it) => it.value));
  const delta = champ ? Math.round(champ.value - minVal) : 0;

  if (stage.isPortrait) {
    // Native 9:16 Monumental Vertical Rising Voxel Pillars!
    const maxPillarPx = footerStats && footerStats.length > 0 ? 580 : 680;
    const champPop = evaluateSpring({
      frame: Math.max(0, f - 18),
      fps,
      damping: 13,
      stiffness: 220,
      mass: 0.72,
    });

    return (
      <div
        className={className}
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 20,
          paddingTop: 12,
          paddingBottom: 12,
          boxSizing: "border-box",
          ...style,
        }}
      >
        {/* Top Header + Gilded Champion Callout Plaque */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 14 }}>
          <div
            style={{
              fontSize: 52,
              fontWeight: 900,
              color: "var(--mc-text-primary)",
              textShadow: "var(--mc-text-shadow-md)",
              lineHeight: 1.15,
            }}
          >
            {title}
          </div>
          {subtitle && (
            <div style={{ fontSize: 25, color: "var(--mc-text-secondary)", fontWeight: 700 }}>
              {subtitle}
            </div>
          )}
          {champ && delta > 0 && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 26px",
                background: "linear-gradient(180deg, #FFE066 0%, #D99B16 100%)",
                color: "#141004",
                border: "4px solid #0A1011",
                boxShadow: "inset 2px 2px 0 rgba(255,255,255,0.5), 0 6px 0 #0A1011",
                fontSize: 26,
                fontWeight: 900,
                opacity: Math.min(1, champPop * 1.45),
                transform: `scale(${(0.86 + champPop * 0.14).toFixed(3)})`,
              }}
            >
              <PixelIcon name="badge_trophy_gold" size={38} />
              <span>★ 冠军领先 +{delta}{unit}</span>
            </div>
          )}
        </div>

        {/* Monumental Rising Pillars Arena */}
        <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", paddingBottom: 6 }}>
          {/* Reference horizontal scale gridlines */}
          <div
            aria-hidden="true"
            style={{
              position: "relative",
              height: maxPillarPx + 170,
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
            }}
          >
            {[0, 0.5, 1].map((tick) => (
              <div
                key={tick}
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 14 + tick * maxPillarPx,
                  borderTop: tick === 0 ? "none" : "2px dashed var(--mc-divider)",
                  display: "flex",
                  alignItems: "flex-end",
                  pointerEvents: "none",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 18,
                    fontWeight: 900,
                    color: "var(--mc-text-muted)",
                    paddingBottom: 4,
                  }}
                >
                  {Math.round(scaleMax * tick)}{unit}
                </span>
              </div>
            ))}

            {/* 3 Rising Columns */}
            <div
              style={{
                position: "relative",
                zIndex: 2,
                display: "grid",
                gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
                gap: 28,
                alignItems: "end",
                paddingLeft: 56,
                paddingRight: 16,
                paddingBottom: 14,
              }}
            >
              {items.map((item, idx) => {
                const springVal = evaluateSpring({
                  frame: Math.max(0, f - idx * staggerFrames),
                  fps,
                  damping: 14,
                  stiffness: 160,
                  mass: 0.85,
                });
                const ratio = Math.max(0, Math.min(1, item.value / scaleMax));
                const hPx = Math.max(18, Math.round(maxPillarPx * ratio * (staticMode ? 1 : springVal)));
                const isHighlight = item.id === highlightId;
                const tone = BAR_COLORS[item.tone ?? (isHighlight ? "emerald" : "stone")];
                const curNum = item.value * (staticMode ? 1 : Math.min(1, springVal));
                const formattedNum = Number.isInteger(item.value)
                  ? String(Math.round(curNum))
                  : curNum.toFixed(1);

                return (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      position: "relative",
                    }}
                  >
                    {/* Floating Icon + Giant Numeral Atop Pillar (+Z 3D levitation!) */}
                    <div
                      style={{
                        position: "relative",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 6,
                        marginBottom: 14,
                        transform: `translateZ(${isHighlight ? 42 : 24}px)`,
                        filter: isHighlight ? "drop-shadow(0 12px 16px rgba(10,16,17,0.32))" : "drop-shadow(0 8px 12px rgba(10,16,17,0.22))",
                      }}
                    >
                      {isHighlight && (
                        <>
                          <PixelSparkles color="gold" count={6} size={14} frame={f} fps={fps} seed="pillar-champ" />
                          <ParticleBurst
                            triggerKey="pillar-win"
                            frame={f - 22}
                            fps={fps}
                            count={18}
                            spread={145}
                            durationFrames={28}
                            particleSize={9}
                            colorPalette={["#FFD54F", "#4EE89B", "#FFFFFF"]}
                          />
                        </>
                      )}
                      {item.icon && (
                        <PixelIcon name={item.icon} size={isHighlight ? 70 : 54} />
                      )}
                      <span
                        style={{
                          fontFamily: "var(--mc-font-numeral)",
                          fontVariantNumeric: "tabular-nums",
                          fontSize: isHighlight ? 72 : 58,
                          fontWeight: 900,
                          lineHeight: 1,
                          color: isHighlight ? tone.text : "var(--mc-text-primary)",
                          textShadow: isHighlight ? "0 3px 0 rgba(10,16,17,0.16)" : "none",
                        }}
                      >
                        {staticMode || springVal > 0.96
                          ? (item.displayValue ?? `${formattedNum}${unit}`)
                          : `${formattedNum}${unit}`}
                      </span>
                    </div>

                    {/* Brick-Segmented 3D Voxel Column with Isometric Side Flank & Top Cap */}
                    <div
                      style={{
                        width: "100%",
                        maxWidth: 204,
                        height: hPx,
                        background: tone.vFill,
                        border: "5px solid #0A1011",
                        boxShadow: isHighlight
                          ? "inset 8px 8px 0 rgba(255,255,255,0.46), inset -18px 0 0 rgba(0,0,0,0.22), 10px -8px 0 #0F5C38, 14px -8px 0 #0A1011, 0 0 32px rgba(78,232,155,0.44)"
                          : "inset 6px 6px 0 rgba(255,255,255,0.34), inset -16px 0 0 rgba(0,0,0,0.24), 10px -8px 0 rgba(10,16,17,0.42)",
                        position: "relative",
                      }}
                    >
                      {/* Top isometric sunlit bevel cap */}
                      <div
                        aria-hidden="true"
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          right: 0,
                          height: 12,
                          background: "rgba(255, 255, 255, 0.36)",
                          pointerEvents: "none",
                        }}
                      />
                      {/* Brick horizontal seams */}
                      <div
                        aria-hidden="true"
                        style={{
                          position: "absolute",
                          inset: 0,
                          backgroundImage:
                            "repeating-linear-gradient(180deg, transparent 0 42px, rgba(10,16,17,0.24) 42px 46px)",
                          pointerEvents: "none",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Carved Stone Bedrock Platform */}
            <div
              style={{
                width: "100%",
                height: 18,
                background: "linear-gradient(180deg, #5A6466 0%, #31383A 100%)",
                border: "4px solid #0A1011",
                boxShadow: "inset 0 3px 0 rgba(255,255,255,0.28), 0 6px 0 rgba(10,16,17,0.35)",
              }}
            />
          </div>

          {/* Labels Underneath Bedrock */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
              gap: 28,
              paddingLeft: 56,
              paddingRight: 16,
              marginTop: 18,
            }}
          >
            {items.map((item) => {
              const isHighlight = item.id === highlightId;
              return (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    textAlign: "center",
                    gap: 6,
                    padding: isHighlight ? "10px 8px" : "10px 6px",
                    background: isHighlight ? "rgba(78, 232, 155, 0.16)" : "transparent",
                    border: isHighlight ? "3px solid #4EE89B" : "3px solid transparent",
                  }}
                >
                  <span style={{ fontSize: 25, fontWeight: 900, color: "var(--mc-text-primary)", lineHeight: 1.25 }}>
                    {item.label}
                  </span>
                  {item.sublabel && (
                    <span style={{ fontSize: 19, fontWeight: 700, color: "var(--mc-text-muted)" }}>
                      {item.sublabel}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          {/* Optional 3-Metric Editorial Takeaway Strip */}
          {footerStats && footerStats.length > 0 && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${Math.min(3, footerStats.length)}, 1fr)`,
                gap: 16,
                marginTop: 22,
              }}
            >
              {footerStats.map((st) => (
                <div
                  key={st.label}
                  style={{
                    padding: "14px 12px",
                    background: "var(--mc-card-bg)",
                    border: "3px solid var(--mc-card-border-outer)",
                    boxShadow: "var(--mc-shadow-sm)",
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "var(--mc-font-numeral)",
                      fontSize: 34,
                      fontWeight: 900,
                      color: "var(--mc-green)",
                      lineHeight: 1.1,
                    }}
                  >
                    {st.value}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: "var(--mc-text-secondary)", marginTop: 4 }}>
                    {st.label}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Landscape 16:9 Horizontal Beveled Bars
  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 36,
        ...style,
      }}
    >
      {/* Header */}
      <div>
        <div
          style={{
            fontSize: 52,
            fontWeight: 900,
            color: "var(--mc-text-primary)",
            textShadow: "var(--mc-text-shadow-md)",
          }}
        >
          {title}
        </div>
        {subtitle && (
          <div style={{ fontSize: 25, color: "var(--mc-text-secondary)", marginTop: 10, fontWeight: 700 }}>
            {subtitle}
          </div>
        )}
      </div>

      {/* Common-Scale Bars */}
      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        {items.map((item, idx) => {
          const springVal = evaluateSpring({
            frame: Math.max(0, f - idx * staggerFrames),
            fps,
            damping: 15,
            stiffness: 170,
            mass: 0.85,
          });
          const ratio = Math.max(0, Math.min(1, item.value / scaleMax));
          const widthPct = staticMode ? ratio * 100 : ratio * springVal * 100;
          const isHighlight = item.id === highlightId;
          const tone = BAR_COLORS[item.tone ?? (isHighlight ? "emerald" : "stone")];
          const curNum = item.value * (staticMode ? 1 : Math.min(1, springVal));
          const formattedNum = Number.isInteger(item.value)
            ? String(Math.round(curNum))
            : curNum.toFixed(1);

          return (
            <div
              key={item.id}
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: 24,
                padding: isHighlight ? "18px 22px" : "8px 14px",
                background: isHighlight ? "color-mix(in srgb, var(--mc-accent) 14%, var(--mc-card-bg))" : "transparent",
                border: isHighlight ? "4px solid var(--mc-accent)" : "2px solid transparent",
                boxShadow: isHighlight ? "var(--mc-shadow-sm)" : "none",
              }}
            >
              {/* Label */}
              <div
                style={{
                  width: 340,
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                }}
              >
                {item.icon && <PixelIcon name={item.icon} size={42} />}
                <div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: "var(--mc-text-primary)" }}>
                    {item.label}
                  </div>
                  {item.sublabel && (
                    <div style={{ fontSize: 18, color: "var(--mc-text-muted)", fontWeight: 700 }}>
                      {item.sublabel}
                    </div>
                  )}
                </div>
              </div>

              {/* Track + Value */}
              <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 18 }}>
                <div
                  style={{
                    flex: 1,
                    height: 54,
                    background: "var(--mc-bg-sunken)",
                    border: "4px solid #0A1011",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${widthPct.toFixed(2)}%`,
                      height: "100%",
                      background: tone.fill,
                      borderRight: widthPct > 2 ? "4px solid #0A1011" : "none",
                      boxShadow: "inset 0 4px 0 rgba(255,255,255,0.32), inset 0 -4px 0 rgba(0,0,0,0.22)",
                    }}
                  />
                </div>
                <span
                  style={{
                    minWidth: 150,
                    fontFamily: "var(--mc-font-numeral)",
                    fontVariantNumeric: "tabular-nums",
                    fontSize: 42,
                    fontWeight: 900,
                    color: isHighlight ? "var(--mc-accent)" : "var(--mc-text-primary)",
                    textAlign: "right",
                    whiteSpace: "nowrap",
                  }}
                >
                  {staticMode || springVal > 0.96
                    ? (item.displayValue ?? `${formattedNum}${unit}`)
                    : `${formattedNum}${unit}`}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Baseline ticks */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          paddingLeft: 378,
          paddingRight: 168,
          borderTop: "3px solid var(--mc-divider)",
          paddingTop: 12,
          fontFamily: "var(--mc-font-mono)",
          fontSize: 19,
          fontWeight: 800,
          color: "var(--mc-text-muted)",
        }}
      >
        <span>0{unit}</span>
        <span>{Math.round(scaleMax / 2)}{unit}</span>
        <span>{Math.round(scaleMax)}{unit}</span>
      </div>
    </div>
  );
};
