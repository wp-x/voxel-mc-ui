import React, { useEffect, useRef, useState } from "react";
import { HighlightText, PixelIcon, useMcUi } from "../core";
import type { BuiltInIconName, McBaseProps, MotionTimelineProps, TextSegment } from "../core";
import { MarqueeBorderOverlay, SilverIconSlot, chamferClip } from "./shared";
import { PixelSparkles } from "./PixelSparkles";

export type AchievementToastVariant =
  | "standard"
  | "title"
  | "stat_bonus"
  | "subcaption"
  | "hidden"
  | "reward_delta";

export interface AchievementToastProps extends MotionTimelineProps, McBaseProps {
  variant?: AchievementToastVariant;
  title?: string;
  segments?: TextSegment[];
  subtitle?: string;
  statLabel?: string;
  statValue?: string;
  rewardDelta?: string;
  icon?: BuiltInIconName;
  badgeText?: string;
  showBadge?: boolean;
  dismissible?: boolean;
  onDismiss?: () => void;
  /** Duration in ms to show the hover-pause countdown bar. Pass 0/undefined to hide timer bar. */
  durationMs?: number;
  paused?: boolean;
  /** Controlled 0..1 progress bar ratio (overrides internal countdown) */
  remainingRatio?: number;
}

const VARIANT_META: Record<
  AchievementToastVariant,
  {
    header: string;
    defaultIcon: BuiltInIconName;
    defaultBadge: string;
    accent: string;
    sparkle: "gold" | "cyan" | "purple-gold" | "green";
    hidden?: boolean;
  }
> = {
  standard: {
    header: "达成成就",
    defaultIcon: "hud_star",
    defaultBadge: "已获得",
    accent: "#FFD54F",
    sparkle: "gold",
  },
  title: {
    header: "解锁称号",
    defaultIcon: "hud_diamond",
    defaultBadge: "已佩戴",
    accent: "#6BFFEC",
    sparkle: "cyan",
  },
  stat_bonus: {
    header: "属性增益",
    defaultIcon: "hud_miner_pickaxe",
    defaultBadge: "生效中",
    accent: "#5AF0A4",
    sparkle: "green",
  },
  subcaption: {
    header: "里程碑记录",
    defaultIcon: "map_scroll",
    defaultBadge: "已收录",
    accent: "#FFD54F",
    sparkle: "gold",
  },
  hidden: {
    header: "发现隐藏成就",
    defaultIcon: "mystic_flower",
    defaultBadge: "秘境",
    accent: "#C59BFF",
    sparkle: "purple-gold",
    hidden: true,
  },
  reward_delta: {
    header: "奖励到账",
    defaultIcon: "hud_coin",
    defaultBadge: "已入包",
    accent: "#FFD54F",
    sparkle: "gold",
  },
};

export const AchievementToast: React.FC<AchievementToastProps> = ({
  variant = "standard",
  title,
  segments,
  subtitle,
  statLabel,
  statValue,
  rewardDelta,
  icon,
  badgeText,
  showBadge = true,
  dismissible = false,
  onDismiss,
  durationMs,
  paused: controlledPaused,
  remainingRatio: controlledRatio,
  frame: controlledFrame,
  staticMode = false,
  className,
  style,
}) => {
  const { reducedMotion } = useMcUi();
  const meta = VARIANT_META[variant];
  const resolvedIcon = icon ?? meta.defaultIcon;
  const resolvedBadge = badgeText ?? meta.defaultBadge;
  const isHidden = Boolean(meta.hidden);

  const [hovered, setHovered] = useState(false);
  const [internalRatio, setInternalRatio] = useState(1);
  const remainingRef = useRef<number>(durationMs ?? 0);
  const dismissedRef = useRef(false);

  const isPaused = Boolean(controlledPaused || hovered);

  useEffect(() => {
    if (!durationMs || durationMs <= 0 || controlledRatio !== undefined) return;
    remainingRef.current = durationMs;
    dismissedRef.current = false;
    setInternalRatio(1);
  }, [durationMs, controlledRatio]);

  useEffect(() => {
    if (!durationMs || durationMs <= 0 || controlledRatio !== undefined || isPaused) {
      return;
    }
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      remainingRef.current = Math.max(0, remainingRef.current - dt);
      const next = remainingRef.current / durationMs;
      setInternalRatio(next);
      if (remainingRef.current <= 0) {
        if (!dismissedRef.current) {
          dismissedRef.current = true;
          onDismiss?.();
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [durationMs, controlledRatio, isPaused, onDismiss]);

  const progressRatio =
    controlledRatio !== undefined
      ? Math.max(0, Math.min(1, controlledRatio))
      : durationMs && durationMs > 0
        ? internalRatio
        : null;

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className={className}
      style={{
        position: "relative",
        display: "flex",
        alignItems: "stretch",
        width: "100%",
        maxWidth: 460,
        background: isHidden
          ? "linear-gradient(180deg, rgba(36, 24, 52, 0.97) 0%, rgba(20, 14, 30, 0.98) 100%)"
          : "linear-gradient(180deg, rgba(34, 44, 38, 0.97) 0%, rgba(22, 29, 25, 0.98) 100%)",
        border: `3px solid ${isHidden ? "#100D18" : "#0C100D"}`,
        boxShadow: isHidden
          ? "inset 0 0 0 2px #A978F8, inset 0 0 18px rgba(169,120,248,0.28), 4px 4px 0 #0C100D"
          : "inset 0 0 0 2px #DCE5D8, inset 0 0 0 4px #4E5E52, 4px 4px 0 #0C100D",
        overflow: "hidden",
        ...style,
      }}
    >
      {/* Animated purple-gold marquee border on hidden variant */}
      {isHidden && (
        <MarqueeBorderOverlay
          variant="hidden"
          phaseFrame={controlledFrame}
          inset={1}
          radius={2}
          strokeWidth={2}
          animated={!staticMode && !reducedMotion}
        />
      )}

      {/* Main content row */}
      <div
        style={{
          position: "relative",
          flex: 1,
          minWidth: 0,
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "12px 14px",
        }}
      >
        {/* Subtle corner sparkles */}
        <PixelSparkles
          color={meta.sparkle}
          count={isHidden ? 5 : 3}
          size={10}
          seed={`toast-${variant}`}
          frame={controlledFrame}
          staticMode={staticMode || reducedMotion}
          style={{ inset: "2px 6px auto 6px", height: 22 }}
        />

        <SilverIconSlot
          icon={resolvedIcon}
          size={46}
          iconColor={meta.accent}
          accentGlow={isHidden ? "rgba(169,120,248,0.45)" : `${meta.accent}33`}
          hiddenMode={isHidden}
        />

        <div style={{ flex: 1, minWidth: 0, position: "relative", zIndex: 2 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: "0.06em",
              color: meta.accent,
              textShadow: "1px 1px 0 #0A1011",
              marginBottom: 3,
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                background: meta.accent,
                transform: "rotate(45deg)",
                flexShrink: 0,
              }}
            />
            <span>{meta.header}</span>
            {variant === "reward_delta" && rewardDelta && (
              <span
                style={{
                  marginLeft: "auto",
                  padding: "1px 7px",
                  fontSize: 12,
                  fontWeight: 900,
                  color: "#1A1304",
                  background: "linear-gradient(180deg, #FFE878 0%, #FFB82A 100%)",
                  border: "2px solid #0C100D",
                  textShadow: "none",
                }}
              >
                {rewardDelta}
              </span>
            )}
          </div>

          {title && (
            <div
              style={{
                fontSize: variant === "title" ? 16 : 15,
                fontWeight: 800,
                lineHeight: 1.35,
                color: variant === "title" ? "#6BFFEC" : "var(--mc-text-primary, #F4F9F7)",
                textShadow:
                  variant === "title"
                    ? "0 0 10px rgba(90,230,210,0.4), 2px 2px 0 #0A1011"
                    : "1px 1px 0 #0A1011",
                wordBreak: "break-word",
              }}
            >
              {variant === "title" ? `「${title}」` : title}
            </div>
          )}

          {segments && segments.length > 0 && (
            <div
              style={{
                fontSize: 13.5,
                lineHeight: 1.48,
                color: "var(--mc-text-secondary, #D6E3DE)",
                textShadow: "1px 1px 0 #0A1011",
                marginTop: title ? 2 : 0,
              }}
            >
              <HighlightText segments={segments} />
            </div>
          )}

          {variant === "stat_bonus" && (statLabel || statValue) && (
            <div
              style={{
                marginTop: 5,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "2px 8px",
                background: "rgba(20, 48, 36, 0.92)",
                border: "2px solid #4EE89B",
                fontSize: 12,
                fontWeight: 800,
                color: "#5AF0A4",
                textShadow: "1px 1px 0 #07140D",
              }}
            >
              {statLabel && <span>{statLabel}</span>}
              {statValue && <span style={{ color: "#FFF8C8" }}>{statValue}</span>}
            </div>
          )}

          {(variant === "subcaption" || subtitle) && subtitle && (
            <div
              style={{
                marginTop: 4,
                fontSize: 12,
                lineHeight: 1.4,
                color: "var(--mc-text-muted, #9BB3AE)",
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
      </div>

      {/* Right-side badge pill column + optional dismiss button */}
      {(showBadge || dismissible) && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            padding: "8px 10px",
            borderLeft: isHidden ? "2px solid rgba(169,120,248,0.4)" : "2px solid #3C4B43",
            background: isHidden ? "rgba(18, 12, 28, 0.55)" : "rgba(14, 20, 17, 0.45)",
            flexShrink: 0,
          }}
        >
          {showBadge && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "3px 8px",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.04em",
                color: isHidden ? "#FFD54F" : "#0E1A14",
                background: isHidden
                  ? "linear-gradient(180deg, #563280 0%, #371E54 100%)"
                  : meta.accent,
                border: `2px solid ${isHidden ? "#FFD54F" : "#0C100D"}`,
                clipPath: chamferClip(4),
                whiteSpace: "nowrap",
              }}
            >
              {resolvedBadge}
            </span>
          )}
          {dismissible && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="关闭通知"
              className="mc-focusable"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 24,
                height: 24,
                padding: 0,
                color: "var(--mc-text-secondary, #C9D8D3)",
                background: "rgba(38, 50, 48, 0.9)",
                border: "2px solid #0C100D",
                boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.22)",
                cursor: "pointer",
              }}
            >
              <PixelIcon name="close" size={12} color="currentColor" />
            </button>
          )}
        </div>
      )}

      {/* Hover-pause countdown progress bar */}
      {progressRatio !== null && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 4,
            background: "rgba(0,0,0,0.55)",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${(progressRatio * 100).toFixed(2)}%`,
              background: isHidden
                ? "linear-gradient(90deg, #A978F8 0%, #FFD54F 100%)"
                : meta.accent,
              opacity: isPaused ? 0.65 : 1,
              transition: "opacity 120ms ease",
            }}
          />
        </div>
      )}
    </div>
  );
};
