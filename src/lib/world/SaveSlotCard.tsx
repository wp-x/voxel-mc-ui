import React, { useEffect, useRef, useState } from "react";
import { MC_BIOME_THEMES, PixelIcon, useMcUi } from "../core";
import type { BiomeThemeId, McBaseProps } from "../core";

export type GameModeId = "survival" | "creative" | "hardcore" | "adventure";

export interface SaveSlotCardProps extends McBaseProps {
  id: string;
  name: string;
  mode: GameModeId;
  biomeTheme?: BiomeThemeId;
  level?: number;
  playTimeLabel?: string;
  lastPlayed?: string;
  seed?: string;
  thumbnailGradient?: string;
  isActive?: boolean;
  onLoad?: () => void;
  onDelete?: () => void;
  onDuplicate?: () => void;
}

const MODE_BADGES: Record<
  GameModeId,
  { label: string; color: string; bg: string; border: string }
> = {
  survival: {
    label: "生存",
    color: "#b4f9d3",
    bg: "rgba(22, 68, 44, 0.94)",
    border: "#4ee89b",
  },
  creative: {
    label: "创造",
    color: "#fff099",
    bg: "rgba(68, 48, 12, 0.94)",
    border: "#ffd54f",
  },
  hardcore: {
    label: "极限",
    color: "#ffc1be",
    bg: "rgba(78, 16, 16, 0.96)",
    border: "#ef5350",
  },
  adventure: {
    label: "冒险",
    color: "#b8faff",
    bg: "rgba(14, 54, 66, 0.94)",
    border: "#5ce1e6",
  },
};

export const SaveSlotCard: React.FC<SaveSlotCardProps> = ({
  id,
  name,
  mode,
  biomeTheme = "dawn",
  level,
  playTimeLabel,
  lastPlayed,
  seed,
  thumbnailGradient,
  isActive = false,
  onLoad,
  onDelete,
  onDuplicate,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const [copied, setCopied] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [hovered, setHovered] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const biome = MC_BIOME_THEMES[biomeTheme];
  const modeSpec = MODE_BADGES[mode];

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopySeed = async () => {
    if (!seed) return;
    playSound("click");
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(seed);
      }
    } catch {
      // Fallback ignored safely in restricted clipboard environments
    }
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1600);
  };

  const handleArmDelete = () => {
    setConfirmingDelete(true);
    playSound("error_buzz");
  };

  const handleCancelDelete = () => {
    setConfirmingDelete(false);
    playSound("tick");
  };

  const handleConfirmDelete = () => {
    setConfirmingDelete(false);
    playSound("click");
    onDelete?.();
  };

  const bannerBg =
    thumbnailGradient ??
    `linear-gradient(180deg, ${biome.plaqueTop} 0%, ${biome.plaqueMid} 52%, ${biome.plaqueBot} 100%)`;

  return (
    <article
      data-save-id={id}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        background: "var(--mc-card-bg)",
        border: `3px solid ${isActive ? "var(--mc-gold)" : "var(--mc-card-border-outer)"}`,
        boxShadow: isActive
          ? `inset 0 0 0 2px rgba(255, 213, 79, 0.45), 0 0 18px rgba(255, 213, 79, 0.28), var(--mc-shadow-lg)`
          : hovered
            ? `inset 0 0 0 2px var(--mc-card-border-inner), inset 0 0 0 4px var(--mc-card-border-mid), 0 0 12px ${biome.borderGlow}, var(--mc-shadow-lg)`
            : "inset 0 0 0 2px var(--mc-card-border-inner), inset 0 0 0 4px var(--mc-card-border-mid), var(--mc-shadow-md)",
        transform: hovered && !reducedMotion ? "translateY(-2px)" : "translateY(0)",
        transition: reducedMotion ? "none" : "transform 120ms ease, box-shadow 140ms ease, border-color 140ms ease",
        overflow: "hidden",
        ...style,
      }}
    >
      {/* Biome Banner Thumbnail */}
      <div
        style={{
          position: "relative",
          height: 82,
          padding: 10,
          background: bannerBg,
          borderBottom: "3px solid var(--mc-card-border-outer)",
          overflow: "hidden",
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
        }}
      >
        {/* Subtle pixel terrain silhouette */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 82"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            opacity: 0.34,
          }}
        >
          <path
            d="M0 62h32V48h28V38h36v14h24v8h30V42h44v10h26V32h32v16h28v10h40v24H0V62z"
            fill="#0b1416"
          />
          <rect x="20" y="14" width="12" height="12" fill={biome.accentSecondary} opacity="0.45" />
          <rect x="242" y="18" width="22" height="8" fill="#ffffff" opacity="0.22" />
          <rect x="130" y="12" width="32" height="8" fill="#ffffff" opacity="0.16" />
        </svg>

        {/* Mode Badge */}
        <span
          style={{
            position: "relative",
            zIndex: 2,
            display: "inline-flex",
            alignItems: "center",
            padding: "2px 8px",
            fontFamily: "var(--mc-font-pixel)",
            fontSize: 11,
            fontWeight: 800,
            color: modeSpec.color,
            background: modeSpec.bg,
            border: `2px solid ${modeSpec.border}`,
            boxShadow: "var(--mc-shadow-sm)",
            textShadow: "1px 1px 0 #0a0f0c",
          }}
        >
          {modeSpec.label}
        </span>

        {/* Right badges: Active / Level */}
        <div style={{ position: "relative", zIndex: 2, display: "inline-flex", gap: 6 }}>
          {isActive && (
            <span
              style={{
                padding: "2px 7px",
                fontFamily: "var(--mc-font-pixel)",
                fontSize: 10,
                fontWeight: 800,
                color: "#1d1404",
                background: "var(--mc-gold)",
                border: "2px solid #1d1404",
                boxShadow: "0 0 10px rgba(255, 213, 79, 0.55)",
              }}
            >
              当前存档
            </span>
          )}
          {level !== undefined && (
            <span
              style={{
                padding: "2px 7px",
                fontFamily: "var(--mc-font-mono)",
                fontSize: 11,
                fontWeight: 800,
                color: "var(--mc-text-primary)",
                background: "rgba(10, 16, 17, 0.78)",
                border: "2px solid var(--mc-plaque-bevel-light)",
              }}
            >
              Lv.{level}
            </span>
          )}
        </div>
      </div>

      {/* Body Content */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          padding: "12px 14px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <h3
            style={{
              margin: 0,
              fontFamily: "var(--mc-font-pixel)",
              fontSize: 16,
              fontWeight: 800,
              color: isActive ? "var(--mc-gold)" : "var(--mc-text-primary)",
              textShadow: "var(--mc-text-shadow-sm)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {name}
          </h3>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 10,
              fontFamily: "var(--mc-font-pixel)",
              fontSize: 11,
              color: "var(--mc-text-muted)",
            }}
          >
            <span style={{ color: biome.accent }}>{biome.label}</span>
            {playTimeLabel && <span>时长 {playTimeLabel}</span>}
            {lastPlayed && <span>{lastPlayed}</span>}
          </div>
        </div>

        {/* Seed row with one-click copy */}
        {seed && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              padding: "5px 8px",
              background: "rgba(10, 16, 17, 0.72)",
              border: "2px solid rgba(78, 94, 82, 0.75)",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                minWidth: 0,
                fontFamily: "var(--mc-font-mono)",
                fontSize: 11,
                color: "var(--mc-text-secondary)",
              }}
            >
              <span style={{ color: "var(--mc-text-muted)", flexShrink: 0 }}>种子</span>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {seed}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopySeed}
              aria-label={copied ? "已复制种子" : "复制世界种子"}
              className="mc-focusable"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "2px 6px",
                flexShrink: 0,
                fontFamily: "var(--mc-font-pixel)",
                fontSize: 10,
                fontWeight: 700,
                color: copied ? "#0b2919" : "var(--mc-text-primary)",
                background: copied ? "var(--mc-green)" : "rgba(57, 80, 80, 0.85)",
                border: `1px solid ${copied ? "#b4f9d3" : "var(--mc-plaque-bevel-light)"}`,
                cursor: "pointer",
              }}
            >
              <PixelIcon
                name={copied ? "check" : "copy"}
                size={12}
                color={copied ? "#0b2919" : "#dce5d8"}
              />
              <span>{copied ? "已复制" : "复制"}</span>
            </button>
          </div>
        )}

        {/* Action Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          {onLoad && (
            <button
              type="button"
              onClick={() => {
                playSound("click");
                onLoad();
              }}
              className="mc-focusable"
              style={{
                flex: 1,
                minWidth: 110,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                height: 36,
                padding: "0 12px",
                fontFamily: "var(--mc-font-pixel)",
                fontSize: 13,
                fontWeight: 800,
                color: "#ffffff",
                textShadow: "1px 1px 0 #0a2e1b",
                background: "linear-gradient(180deg, #54d48e 0%, #31a86c 52%, #248554 100%)",
                border: "2px solid #091b11",
                boxShadow: "inset 2px 2px 0 #b4f9d3, inset -2px -2px 0 #124d2f, var(--mc-shadow-sm)",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              <PixelIcon name="play" size={14} color="#ffffff" />
              <span>{isActive ? "继续游戏" : "载入世界"}</span>
            </button>
          )}

          {onDuplicate && !confirmingDelete && (
            <button
              type="button"
              onClick={() => {
                playSound("click");
                onDuplicate();
              }}
              title="复制存档"
              aria-label="复制存档"
              className="mc-focusable"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
                height: 36,
                padding: "0 10px",
                fontFamily: "var(--mc-font-pixel)",
                fontSize: 12,
                fontWeight: 700,
                color: "#ffffff",
                textShadow: "1px 1px 0 #1f2224",
                background: "linear-gradient(180deg, var(--mc-stone-top) 0%, var(--mc-stone-bot) 100%)",
                border: "2px solid var(--mc-stone-border)",
                boxShadow:
                  "inset 2px 2px 0 var(--mc-stone-bevel-hi), inset -2px -2px 0 var(--mc-stone-bevel-lo), var(--mc-shadow-sm)",
                cursor: "pointer",
              }}
            >
              <PixelIcon name="copy" size={13} color="#ffffff" />
              <span>副本</span>
            </button>
          )}

          {onDelete && !confirmingDelete && (
            <button
              type="button"
              onClick={handleArmDelete}
              title="删除存档"
              aria-label="删除存档"
              className="mc-focusable"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
                height: 36,
                padding: "0 10px",
                fontFamily: "var(--mc-font-pixel)",
                fontSize: 12,
                fontWeight: 700,
                color: "#ffb3b0",
                background: "rgba(62, 16, 16, 0.85)",
                border: "2px solid var(--mc-redstone)",
                boxShadow: "var(--mc-shadow-sm)",
                cursor: "pointer",
              }}
            >
              <PixelIcon name="trash" size={13} color="#ef5350" />
              <span>删除</span>
            </button>
          )}

          {onDelete && confirmingDelete && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="mc-focusable"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  height: 36,
                  padding: "0 10px",
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: 12,
                  fontWeight: 800,
                  color: "#ffffff",
                  textShadow: "1px 1px 0 #3a0b0a",
                  background: "linear-gradient(180deg, #ef5c58 0%, #c93734 100%)",
                  border: "2px solid #ffb3b0",
                  boxShadow: "0 0 12px var(--mc-redstone-glow), var(--mc-shadow-sm)",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                <PixelIcon name="warning" size={13} color="#ffffff" />
                <span>确认删除?</span>
              </button>
              <button
                type="button"
                onClick={handleCancelDelete}
                className="mc-focusable"
                style={{
                  height: 36,
                  padding: "0 10px",
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--mc-text-primary)",
                  background: "linear-gradient(180deg, var(--mc-stone-top) 0%, var(--mc-stone-bot) 100%)",
                  border: "2px solid var(--mc-stone-border)",
                  boxShadow:
                    "inset 2px 2px 0 var(--mc-stone-bevel-hi), inset -2px -2px 0 var(--mc-stone-bevel-lo), var(--mc-shadow-sm)",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                取消
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

SaveSlotCard.displayName = "SaveSlotCard";
