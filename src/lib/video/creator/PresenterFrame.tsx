import React from "react";
import { PixelIcon, evaluateSpring } from "../../core";
import type { BuiltInIconName, McBaseProps, MotionTimelineProps, RarityTier } from "../../core";
import { PixelAvatar } from "../../hud/PixelAvatar";
import { GildedOctagonPanel } from "../../surfaces/GildedOctagonPanel";
import { PixelPlaque } from "../../surfaces/PixelPlaque";
import { useVideoStage } from "../stage/VideoStage";

export type PresenterMood = "实测拆解" | "敲黑板" | "深度思考" | "真香预警" | "翻车现场";

export interface PresenterFrameProps extends MotionTimelineProps, McBaseProps {
  mode?: "avatar" | "footage";
  layout?: "pip" | "split";
  name?: string;
  role?: string;
  seriesLabel?: string;
  sceneIndex?: number;
  totalScenes?: number;
  avatarIcon?: BuiltInIconName;
  avatarSrc?: string;
  imageSrc?: string;
  videoSrc?: string;
  mood?: PresenterMood;
  rarity?: RarityTier;
  speaking?: boolean;
  speakingRanges?: Array<[number, number]>;
  pipPosition?: "top-left" | "top-right" | "bottom-left";
  children?: React.ReactNode;
}

const MOOD_COLORS: Record<PresenterMood, { bg: string; fg: string }> = {
  实测拆解: { bg: "#0E7490", fg: "#FFFFFF" },
  敲黑板: { bg: "#FFD54F", fg: "#141004" },
  深度思考: { bg: "#A978F8", fg: "#FFFFFF" },
  真香预警: { bg: "#4EE89B", fg: "#062115" },
  翻车现场: { bg: "#EF5350", fg: "#FFFFFF" },
};

/**
 * Self-media presenter container supporting BOTH faceless Pixel Avatar companion mode
 * and real camera footage PiP / Split-screen layouts (adapting natively to 16:9 & 9:16).
 */
export const PresenterFrame: React.FC<PresenterFrameProps> = ({
  mode = "avatar",
  layout = "pip",
  name = "灵感回路",
  role = "AI 工具实测博主",
  seriesLabel,
  sceneIndex,
  totalScenes,
  avatarIcon = "avatar_scholar",
  avatarSrc,
  imageSrc,
  videoSrc,
  mood = "实测拆解",
  rarity = "legendary",
  speaking = true,
  speakingRanges,
  pipPosition = "top-left",
  frame: controlledFrame,
  fps: fpsProp,
  staticMode = false,
  className,
  style,
  children,
}) => {
  const stage = useVideoStage();
  const fps = fpsProp ?? stage.fps;
  const f = staticMode ? 18 : (controlledFrame ?? stage.frame);

  const isSpeakingNow = speakingRanges
    ? speakingRanges.some(([start, end]) => f >= start && f <= end)
    : speaking;

  const pop = evaluateSpring({
    frame: f,
    fps,
    damping: 14,
    stiffness: 210,
    mass: 0.72,
  });

  const moodMeta = MOOD_COLORS[mood];
  const bobY = isSpeakingNow && !staticMode ? Math.sin((f / fps) * 9.5) * 3.5 : 0;

  // Deterministic 5-bar pixel voice equalizer
  const eqBars = [0, 1, 2, 3, 4].map((idx) => {
    if (!isSpeakingNow || staticMode) return 0.24 + (idx % 2) * 0.12;
    const wave = Math.abs(Math.sin((f / fps) * (8 + idx * 1.9) + idx * 1.2));
    return 0.22 + wave * 0.78;
  });

  const cardBody =
    mode === "footage" ? (
      <GildedOctagonPanel
        chamfer={10}
        padding={8}
        staticMode={staticMode}
        style={{ width: "100%", height: layout === "split" ? "100%" : undefined }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: layout === "split" ? "100%" : stage.isPortrait ? 200 : 184,
            minHeight: 150,
            background: "#0C1214",
            border: "3px solid #0A1011",
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#C9D8D3",
          }}
        >
          {videoSrc ? (
            <video
              src={videoSrc}
              muted
              loop
              autoPlay
              playsInline
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : imageSrc ? (
            <img
              src={imageSrc}
              alt={name}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <div style={{ textAlign: "center", padding: 16 }}>
              <PixelIcon name="social_camera_pixel" size={52} />
              <div style={{ fontSize: 20, fontWeight: 800, marginTop: 8 }}>真人出镜机位</div>
            </div>
          )}
          <div
            style={{
              position: "absolute",
              top: 10,
              left: 10,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "4px 10px",
              background: "rgba(10, 16, 17, 0.85)",
              border: "2px solid #EF5350",
              color: "#FFFFFF",
              fontFamily: "var(--mc-font-mono)",
              fontSize: 16,
              fontWeight: 900,
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                background: "#EF5350",
                opacity: staticMode || Math.floor(f / 12) % 2 === 0 ? 1 : 0.35,
              }}
            />
            REC · 实拍
          </div>
          <div
            style={{
              position: "absolute",
              bottom: 10,
              left: 10,
              right: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "6px 12px",
              background: "rgba(10, 16, 17, 0.86)",
              color: "#F4F9F7",
              border: "2px solid #0A1011",
            }}
          >
            <span style={{ fontSize: 18, fontWeight: 900 }}>{name}</span>
            <span
              style={{
                fontSize: 14,
                fontWeight: 900,
                padding: "2px 8px",
                background: moodMeta.bg,
                color: moodMeta.fg,
              }}
            >
              {mood}
            </span>
          </div>
        </div>
      </GildedOctagonPanel>
    ) : (
      <PixelPlaque
        chamfer={stage.isPortrait && layout === "split" ? 10 : 8}
        padding={stage.isPortrait ? (layout === "split" ? "14px 22px" : "14px 20px") : "12px 18px"}
        accentColor={isSpeakingNow ? "var(--mc-accent)" : undefined}
        style={{
          display: "flex",
          width: layout === "split" ? "100%" : "auto",
          boxSizing: "border-box",
        }}
      >
        {stage.isPortrait && layout === "split" ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 18,
              width: "100%",
            }}
          >
            {/* Left: Avatar + Name + Live Equalizer */}
            <div style={{ display: "flex", alignItems: "center", gap: 16, minWidth: 0 }}>
              <div style={{ transform: `translateY(${bobY.toFixed(1)}px)`, flexShrink: 0 }}>
                <PixelAvatar
                  icon={avatarSrc ? undefined : avatarIcon}
                  src={avatarSrc}
                  size={74}
                  rarity={rarity}
                  status={isSpeakingNow ? "online" : "busy"}
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
                <span
                  style={{
                    fontSize: 30,
                    fontWeight: 900,
                    lineHeight: 1.1,
                    color: "var(--mc-text-primary)",
                    whiteSpace: "nowrap",
                  }}
                >
                  {name}
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div
                    aria-hidden="true"
                    style={{
                      display: "flex",
                      alignItems: "flex-end",
                      gap: 4,
                      height: 20,
                    }}
                  >
                    {eqBars.map((level, i) => (
                      <span
                        key={i}
                        style={{
                          width: 7,
                          height: `${Math.round(level * 100)}%`,
                          background: isSpeakingNow ? "var(--mc-accent)" : "var(--mc-text-muted)",
                          border: "1.5px solid #0A1011",
                        }}
                      />
                    ))}
                  </div>
                  <span
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 16,
                      fontWeight: 900,
                      letterSpacing: "0.06em",
                      color: isSpeakingNow ? "var(--mc-accent)" : "var(--mc-text-muted)",
                    }}
                  >
                    {isSpeakingNow ? "ON AIR" : "STANDBY"}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Series Label + Mood Pill + Beat Progress Pips */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                gap: 8,
                flexShrink: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {seriesLabel && (
                  <span
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 16,
                      fontWeight: 900,
                      letterSpacing: "0.04em",
                      color: "var(--mc-text-secondary)",
                    }}
                  >
                    {seriesLabel}
                  </span>
                )}
                <span
                  style={{
                    fontSize: 21,
                    fontWeight: 900,
                    padding: "4px 14px",
                    background: moodMeta.bg,
                    color: moodMeta.fg,
                    border: "3px solid #0A1011",
                    boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.35), 2px 2px 0 #0A1011",
                  }}
                >
                  {mood}
                </span>
              </div>

              {totalScenes !== undefined && totalScenes > 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  {Array.from({ length: totalScenes }, (_, idx) => {
                    const active = idx === (sceneIndex ?? 0);
                    const done = idx < (sceneIndex ?? 0);
                    return (
                      <span
                        key={idx}
                        style={{
                          width: active ? 28 : 14,
                          height: 11,
                          background: active
                            ? "var(--mc-accent)"
                            : done
                              ? "var(--mc-green)"
                              : "var(--mc-bg-sunken)",
                          border: "2px solid #0A1011",
                          boxShadow: active ? "0 0 8px var(--mc-accent)" : "none",
                        }}
                      />
                    );
                  })}
                  <span
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 17,
                      fontWeight: 900,
                      color: "var(--mc-text-primary)",
                      marginLeft: 4,
                    }}
                  >
                    {String((sceneIndex ?? 0) + 1).padStart(2, "0")}/{String(totalScenes).padStart(2, "0")}
                  </span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: layout === "split" && !stage.isPortrait ? "column" : "row",
              alignItems: "center",
              gap: stage.isPortrait ? 18 : 14,
              width: "100%",
            }}
          >
            <div style={{ transform: `translateY(${bobY.toFixed(1)}px)`, flexShrink: 0 }}>
              <PixelAvatar
                icon={avatarSrc ? undefined : avatarIcon}
                src={avatarSrc}
                size={stage.isPortrait ? 86 : layout === "split" ? 112 : 68}
                rarity={rarity}
                status={isSpeakingNow ? "online" : "busy"}
              />
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: layout === "split" && !stage.isPortrait ? "center" : "flex-start",
                textAlign: layout === "split" && !stage.isPortrait ? "center" : "left",
                gap: 6,
                flex: 1,
                minWidth: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span
                  style={{
                    fontSize: stage.isPortrait ? 28 : 22,
                    fontWeight: 900,
                    color: "var(--mc-text-primary)",
                  }}
                >
                  {name}
                </span>
                <span
                  style={{
                    fontSize: stage.isPortrait ? 20 : 16,
                    fontWeight: 900,
                    padding: "3px 10px",
                    background: moodMeta.bg,
                    color: moodMeta.fg,
                    border: "2px solid #0A1011",
                  }}
                >
                  {mood}
                </span>
              </div>

              <div
                style={{
                  fontSize: stage.isPortrait ? 20 : 17,
                  color: "var(--mc-text-secondary)",
                  fontWeight: 700,
                }}
              >
                {role}
              </div>

              {/* 5-bar deterministic pixel voice visualizer */}
              <div
                aria-hidden="true"
                style={{
                  display: "flex",
                  alignItems: "flex-end",
                  gap: 5,
                  height: stage.isPortrait ? 26 : 22,
                  marginTop: 2,
                }}
              >
                {eqBars.map((level, i) => (
                  <span
                    key={i}
                    style={{
                      width: stage.isPortrait ? 9 : 7,
                      height: `${Math.round(level * 100)}%`,
                      background: isSpeakingNow ? "var(--mc-accent)" : "var(--mc-text-muted)",
                      border: "1.5px solid #0A1011",
                    }}
                  />
                ))}
                <span
                  style={{
                    marginLeft: 6,
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: stage.isPortrait ? 18 : 14,
                    fontWeight: 800,
                    color: isSpeakingNow ? "var(--mc-accent)" : "var(--mc-text-muted)",
                  }}
                >
                  {isSpeakingNow ? "ON AIR" : "STANDBY"}
                </span>
              </div>
            </div>
          </div>
        )}
      </PixelPlaque>
    );

  if (layout === "split") {
    return (
      <div
        className={className}
        style={{
          display: "grid",
          gridTemplateColumns: stage.isPortrait ? "1fr" : "310px minmax(0, 1fr)",
          gridTemplateRows: stage.isPortrait ? "auto minmax(0, 1fr)" : "1fr",
          gap: stage.isPortrait ? 18 : 28,
          width: "100%",
          height: "100%",
          alignItems: "stretch",
          ...style,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            opacity: Math.min(1, pop * 1.4),
            transform: `translateY(${((1 - pop) * 16).toFixed(1)}px)`,
          }}
        >
          {cardBody}
        </div>
        <div style={{ minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column" }}>
          {children}
        </div>
      </div>
    );
  }

  const posStyle: React.CSSProperties =
    pipPosition === "top-right"
      ? { top: 34, right: stage.isPortrait ? stage.safeRightPx + 18 : 38 }
      : pipPosition === "bottom-left"
        ? { bottom: stage.safeBottomPx + 20, left: 42 }
        : { top: 34, left: 42 };

  return (
    <div
      className={className}
      style={{
        position: "absolute",
        zIndex: 32,
        opacity: Math.min(1, pop * 1.5),
        transform: `translateY(${((1 - pop) * -14).toFixed(1)}px)`,
        ...posStyle,
        ...style,
      }}
    >
      {cardBody}
    </div>
  );
};
