import React, { useState } from "react";
import { HighlightText, PixelIcon, useMcUi } from "../core";
import type { BuiltInIconName, McBaseProps, MotionTimelineProps, TextSegment } from "../core";
import { MarqueeBorderOverlay, SilverIconSlot, chamferClip } from "./shared";
import { PixelSparkles } from "./PixelSparkles";
import { ParticleBurst } from "./ParticleBurst";

export type QuestTrackStatus = "track" | "tracking" | "completed";

export interface QuestTriggerCardProps extends MotionTimelineProps, McBaseProps {
  mode?: "standard" | "hidden";
  label?: string;
  title: string;
  segments?: TextSegment[];
  icon?: BuiltInIconName;
  progress?: number;
  total?: number;
  status?: QuestTrackStatus;
  defaultStatus?: QuestTrackStatus;
  onStatusChange?: (next: QuestTrackStatus) => void;
  actionLabels?: Partial<Record<QuestTrackStatus, string>>;
}

const DEFAULT_ACTION_LABELS: Record<QuestTrackStatus, string> = {
  track: "追踪任务",
  tracking: "完成任务",
  completed: "已完成",
};

const NEXT_STATUS: Record<QuestTrackStatus, QuestTrackStatus> = {
  track: "tracking",
  tracking: "completed",
  completed: "track",
};

export const QuestTriggerCard: React.FC<QuestTriggerCardProps> = ({
  mode = "standard",
  label,
  title,
  segments,
  icon,
  progress,
  total = 1,
  status: controlledStatus,
  defaultStatus = "track",
  onStatusChange,
  actionLabels,
  frame: controlledFrame,
  staticMode = false,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const [uncontrolledStatus, setUncontrolledStatus] = useState<QuestTrackStatus>(defaultStatus);
  const [burstKey, setBurstKey] = useState(0);

  const status = controlledStatus ?? uncontrolledStatus;
  const isHidden = mode === "hidden";
  const resolvedIcon: BuiltInIconName = icon ?? (isHidden ? "mystic_flower" : "map_scroll");
  const resolvedLabel = label ?? (isHidden ? "隐藏支线" : "支线任务");

  const resolvedProgress =
    progress !== undefined ? progress : status === "completed" ? total : 0;
  const clampedTotal = Math.max(1, total);
  const pct = Math.max(0, Math.min(100, (resolvedProgress / clampedTotal) * 100));

  const accent = isHidden ? "#C59BFF" : "#FFD54F";
  const labels = { ...DEFAULT_ACTION_LABELS, ...actionLabels };

  const handleAction = () => {
    const next = NEXT_STATUS[status];
    if (controlledStatus === undefined) {
      setUncontrolledStatus(next);
    }
    onStatusChange?.(next);
    setBurstKey((k) => k + 1);
    if (next === "completed") {
      playSound("achievement_chime");
    } else if (next === "tracking") {
      playSound(isHidden ? "hidden_portal" : "quest_pop");
    } else {
      playSound("click");
    }
  };

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 500,
        padding: 16,
        background: isHidden
          ? "linear-gradient(180deg, rgba(35, 24, 52, 0.96) 0%, rgba(21, 15, 32, 0.98) 100%)"
          : "linear-gradient(180deg, rgba(30, 40, 34, 0.97) 0%, rgba(20, 27, 23, 0.98) 100%)",
        border: `4px solid ${isHidden ? "#100D18" : "#0C100D"}`,
        boxShadow: isHidden
          ? "inset 0 0 22px rgba(169,120,248,0.28), 4px 4px 0 #0C100D"
          : "inset 0 0 0 2px #DCE5D8, inset 0 0 0 4px #4E5E52, 4px 4px 0 #0C100D",
        ...style,
      }}
    >
      {/* 4fps purple-gold marquee border on hidden mode */}
      {isHidden && (
        <MarqueeBorderOverlay
          variant="hidden"
          phaseFrame={controlledFrame}
          inset={1}
          radius={2}
          strokeWidth={3}
          animated={!staticMode && !reducedMotion}
        />
      )}

      <div style={{ display: "flex", alignItems: "flex-start", gap: 14, position: "relative" }}>
        <SilverIconSlot
          icon={resolvedIcon}
          size={52}
          iconColor={accent}
          accentGlow={isHidden ? "rgba(169,120,248,0.45)" : "rgba(255,213,79,0.22)"}
          hiddenMode={isHidden}
        />

        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Header + sparkles */}
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              marginBottom: 4,
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: isHidden ? "#FFD54F" : "var(--mc-accent, #FFD859)",
                textShadow: "1px 1px 0 #0A1011",
              }}
            >
              <PixelIcon
                name="sparkle"
                size={12}
                color={isHidden ? "#C59BFF" : "#FFD54F"}
              />
              {resolvedLabel}
            </span>

            <span
              style={{
                fontFamily: "var(--mc-font-numeral)",
                fontSize: 12,
                fontWeight: 800,
                color: status === "completed" ? "#5AF0A4" : "#DCE5D8",
                textShadow: "1px 1px 0 #0A1011",
              }}
            >
              {resolvedProgress}/{clampedTotal}
            </span>

            <PixelSparkles
              color={isHidden ? "purple-gold" : "gold"}
              count={isHidden ? 4 : 3}
              size={9}
              seed={`quest-${title}`}
              frame={controlledFrame}
              staticMode={staticMode || reducedMotion}
              style={{ inset: "-6px 0 auto 0", height: 22 }}
            />
          </div>

          <div
            style={{
              fontSize: 16,
              fontWeight: 800,
              lineHeight: 1.35,
              color: isHidden ? "#F6EAFF" : "var(--mc-text-primary, #F4F9F7)",
              textShadow: "2px 2px 0 #0C100D",
              marginBottom: segments && segments.length > 0 ? 6 : 10,
            }}
          >
            {title}
          </div>

          {segments && segments.length > 0 && (
            <div
              style={{
                fontSize: 13.5,
                lineHeight: 1.55,
                color: "var(--mc-text-secondary, #C9D8D3)",
                textShadow: "1px 1px 0 #0C100D",
                marginBottom: 12,
              }}
            >
              <HighlightText segments={segments} />
            </div>
          )}

          {/* Footer: mini pixel progress bar + interactive track button */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div
              role="progressbar"
              aria-valuenow={resolvedProgress}
              aria-valuemin={0}
              aria-valuemax={clampedTotal}
              style={{
                flex: "1 1 120px",
                height: 12,
                padding: 2,
                background: "#0F1613",
                border: "2px solid #0A1011",
                boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.12)",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${pct}%`,
                  background:
                    status === "completed"
                      ? "linear-gradient(90deg, #2ECC71 0%, #5AF0A4 100%)"
                      : isHidden
                        ? "linear-gradient(90deg, #A978F8 0%, #FFD54F 100%)"
                        : "linear-gradient(90deg, #FFB300 0%, #FFE066 100%)",
                  transition: reducedMotion ? "none" : "width 260ms steps(8, end)",
                }}
              />
            </div>

            <div style={{ position: "relative" }}>
              <button
                type="button"
                onClick={handleAction}
                className="mc-focusable"
                style={{
                  position: "relative",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "7px 14px",
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: 13,
                  fontWeight: 800,
                  color:
                    status === "completed"
                      ? "#081C11"
                      : status === "tracking"
                        ? "#1B1202"
                        : "#F4F9F7",
                  background:
                    status === "completed"
                      ? "linear-gradient(180deg, #74F5B4 0%, #3ED187 100%)"
                      : status === "tracking"
                        ? "linear-gradient(180deg, #FFE474 0%, #F5B427 100%)"
                        : isHidden
                          ? "linear-gradient(180deg, #624096 0%, #43286C 100%)"
                          : "linear-gradient(180deg, #4B6B6B 0%, #324A4A 100%)",
                  border: "2px solid #0A1011",
                  boxShadow:
                    status === "completed" || status === "tracking"
                      ? "inset 1px 1px 0 rgba(255,255,255,0.6), 2px 2px 0 #0A1011"
                      : "inset 1px 1px 0 rgba(255,255,255,0.3), 2px 2px 0 #0A1011",
                  clipPath: chamferClip(5),
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition: "transform 100ms ease, filter 120ms ease",
                }}
              >
                {status === "completed" && <PixelIcon name="check" size={14} color="#081C11" />}
                {status === "tracking" && <PixelIcon name="play" size={12} color="#1B1202" />}
                <span>{labels[status]}</span>
              </button>

              <ParticleBurst
                triggerKey={burstKey}
                colorPalette={
                  status === "completed"
                    ? ["#5AF0A4", "#FFE066", "#FFFFFF"]
                    : isHidden
                      ? ["#C59BFF", "#FFD54F", "#FFF8C8"]
                      : ["#FFD54F", "#6BFFEC", "#FFFFFF"]
                }
                count={14}
                spread={62}
                particleSize={5}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
