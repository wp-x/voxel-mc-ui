import React, { useEffect, useRef, useState } from "react";
import {
  PixelIcon,
  useMcUi,
  useSpringValue,
  type BuiltInIconName,
  type McBaseProps,
} from "../core";

export interface HudResource {
  id: string;
  icon: BuiltInIconName;
  label?: string;
  value: number;
  color?: string;
  prefix?: string;
  suffix?: string;
}

export interface HudStat {
  id?: string;
  icon: BuiltInIconName;
  label: string;
  value: number | string;
  color?: string;
  rolling?: boolean;
  rollingLabel?: string;
}

export interface RpgTopHudProps extends McBaseProps {
  level?: number;
  xpProgress?: number;
  xpLabel?: string;
  levelUpFlash?: boolean;
  coins?: number;
  diamonds?: number;
  stars?: number;
  resources?: HudResource[];
  stats?: HudStat[];
  onHomeClick?: () => void;
  homeLabel?: string;
  homeIcon?: BuiltInIconName;
  compact?: boolean;
  title?: string;
  formatNumber?: (n: number) => string;
}

const CHAMFER_MD =
  "polygon(7px 0, calc(100% - 7px) 0, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 0 calc(100% - 7px), 0 7px)";
const CHAMFER_SM =
  "polygon(5px 0, calc(100% - 5px) 0, 100% 5px, 100% calc(100% - 5px), calc(100% - 5px) 100%, 5px 100%, 0 calc(100% - 5px), 0 5px)";

const defaultFormat = (n: number): string => Math.round(n).toLocaleString("en-US");

const RollingValue: React.FC<{
  value: number;
  reducedMotion: boolean;
  formatNumber: (n: number) => string;
}> = ({ value, reducedMotion, formatNumber }) => {
  const animated = useSpringValue(value, { damping: 16, stiffness: 200, mass: 0.72 });
  return <>{formatNumber(reducedMotion ? value : animated)}</>;
};

const PlaqueRivets: React.FC = () => (
  <>
    <span
      aria-hidden="true"
      style={{
        position: "absolute",
        top: 4,
        left: 4,
        width: 3,
        height: 3,
        background: "var(--mc-plaque-rivet-hi)",
        boxShadow: "1px 1px 0 var(--mc-plaque-bevel-dark)",
        pointerEvents: "none",
      }}
    />
    <span
      aria-hidden="true"
      style={{
        position: "absolute",
        top: 4,
        right: 4,
        width: 3,
        height: 3,
        background: "var(--mc-plaque-rivet-hi)",
        boxShadow: "1px 1px 0 var(--mc-plaque-bevel-dark)",
        pointerEvents: "none",
      }}
    />
    <span
      aria-hidden="true"
      style={{
        position: "absolute",
        bottom: 4,
        left: 4,
        width: 3,
        height: 3,
        background: "var(--mc-plaque-rivet-lo)",
        boxShadow: "1px 1px 0 var(--mc-plaque-bevel-dark)",
        pointerEvents: "none",
      }}
    />
    <span
      aria-hidden="true"
      style={{
        position: "absolute",
        bottom: 4,
        right: 4,
        width: 3,
        height: 3,
        background: "var(--mc-plaque-rivet-lo)",
        boxShadow: "1px 1px 0 var(--mc-plaque-bevel-dark)",
        pointerEvents: "none",
      }}
    />
  </>
);

const plaqueOuterStyle = (clipPath: string): React.CSSProperties => ({
  position: "relative",
  background: "var(--mc-plaque-border)",
  padding: 2,
  clipPath,
  boxShadow: "var(--mc-shadow-md)",
  flexShrink: 0,
});

const plaqueInnerStyle = (clipPath: string, compact?: boolean): React.CSSProperties => ({
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  gap: compact ? 6 : 8,
  padding: compact ? "4px 10px" : "6px 12px",
  background:
    "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 54%, var(--mc-plaque-bot) 100%)",
  clipPath,
  boxShadow:
    "inset 2px 2px 0 var(--mc-plaque-bevel-light), inset -2px -2px 0 var(--mc-plaque-bevel-dark)",
});

export const RpgTopHud: React.FC<RpgTopHudProps> = ({
  level = 1,
  xpProgress = 0,
  xpLabel,
  levelUpFlash = false,
  coins,
  diamonds,
  stars,
  resources,
  stats,
  onHomeClick,
  homeLabel = "主界面",
  homeIcon = "hud_home",
  compact = false,
  title,
  formatNumber = defaultFormat,
  className,
  style,
}) => {
  const { reducedMotion, playSound } = useMcUi();
  const prevLevelRef = useRef<number>(level);
  const [flashActive, setFlashActive] = useState(false);
  const [homeHovered, setHomeHovered] = useState(false);
  const [homePressed, setHomePressed] = useState(false);

  const clampedXp = Math.max(0, Math.min(1, xpProgress));
  const animatedXp = useSpringValue(clampedXp, { damping: 18, stiffness: 180, mass: 0.78 });
  const displayXp = reducedMotion ? clampedXp : animatedXp;

  useEffect(() => {
    if (level > prevLevelRef.current) {
      playSound("unlock_chord");
      setFlashActive(true);
      const timer = window.setTimeout(() => setFlashActive(false), reducedMotion ? 160 : 680);
      prevLevelRef.current = level;
      return () => window.clearTimeout(timer);
    }
    prevLevelRef.current = level;
    return undefined;
  }, [level, playSound, reducedMotion]);

  useEffect(() => {
    if (!levelUpFlash) return undefined;
    setFlashActive(true);
    const timer = window.setTimeout(() => setFlashActive(false), reducedMotion ? 160 : 680);
    return () => window.clearTimeout(timer);
  }, [levelUpFlash, reducedMotion]);

  const resolvedResources: HudResource[] = React.useMemo(() => {
    if (resources) return resources;
    const list: HudResource[] = [];
    if (coins !== undefined) {
      list.push({ id: "coins", icon: "hud_coin", value: coins, color: "var(--mc-gold)", label: "金币" });
    }
    if (diamonds !== undefined) {
      list.push({
        id: "diamonds",
        icon: "hud_diamond",
        value: diamonds,
        color: "var(--mc-cyan)",
        label: "钻石",
      });
    }
    if (stars !== undefined) {
      list.push({
        id: "stars",
        icon: "hud_star",
        value: stars,
        color: "var(--mc-accent-secondary)",
        label: "星芒",
      });
    }
    return list;
  }, [resources, coins, diamonds, stars]);

  const levelPlaque = (
    <div style={plaqueOuterStyle(CHAMFER_MD)}>
      <div
        style={{
          ...plaqueInnerStyle(CHAMFER_SM, compact),
          minWidth: compact ? 200 : 240,
          gap: compact ? 8 : 10,
          paddingRight: compact ? 12 : 14,
          overflow: "hidden",
        }}
      >
        <PlaqueRivets />
        {/* Level Badge */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            padding: compact ? "2px 8px" : "4px 10px",
            background: "linear-gradient(180deg, #FFE066 0%, #E0A82E 100%)",
            border: "2px solid var(--mc-ink-black)",
            boxShadow:
              "inset 1px 1px 0 #FFF8D8, inset -1px -1px 0 #9B6C12, 2px 2px 0 rgba(0,0,0,0.45)",
            color: "#1B1306",
            fontFamily: "var(--mc-font-numeral)",
            fontWeight: 900,
            fontSize: compact ? 13 : 15,
            lineHeight: 1.1,
            letterSpacing: 0.4,
            whiteSpace: "nowrap",
          }}
        >
          Lv.{level}
        </div>

        {/* XP Progress Track */}
        <div style={{ display: "flex", flexDirection: "column", gap: 3, flex: 1, minWidth: 108 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              fontSize: compact ? 10 : 11,
              fontWeight: 700,
              color: "var(--mc-text-secondary)",
              textShadow: "var(--mc-text-shadow-sm)",
              lineHeight: 1,
            }}
          >
            <span style={{ color: "var(--mc-green)", letterSpacing: 0.6 }}>
              {title ? title : "EXP"}
            </span>
            <span style={{ fontFamily: "var(--mc-font-numeral)", color: "var(--mc-text-primary)" }}>
              {xpLabel ?? `${Math.round(clampedXp * 100)}%`}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="经验值进度"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(clampedXp * 100)}
            style={{
              position: "relative",
              height: compact ? 10 : 12,
              background: "#0D1A18",
              border: "2px solid #0A1110",
              boxShadow: "inset 1px 1px 0 #070C0B, 0 1px 0 rgba(154,181,179,0.35)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                width: `${Math.max(0, Math.min(100, displayXp * 100))}%`,
                background:
                  "linear-gradient(180deg, #8FFFD0 0%, #4EE89B 38%, #21B36B 82%, #17834D 100%)",
                boxShadow: "inset 0 2px 0 rgba(255,255,255,0.45), 0 0 10px rgba(78,232,155,0.45)",
                transition: reducedMotion ? "none" : "box-shadow 180ms ease",
              }}
            />
            {/* Pixel segmented ticks */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage:
                  "repeating-linear-gradient(90deg, transparent 0, transparent 19px, rgba(10,16,17,0.55) 19px, rgba(10,16,17,0.55) 21px)",
                pointerEvents: "none",
              }}
            />
            {/* Level-up white flash */}
            {flashActive && (
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "rgba(255, 255, 255, 0.9)",
                  boxShadow: "0 0 18px rgba(255, 255, 255, 0.9)",
                  pointerEvents: "none",
                }}
              />
            )}
          </div>
        </div>

        {/* Whole-plaque flash overlay on level up */}
        {flashActive && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(120deg, rgba(255,255,255,0.2) 0%, rgba(255,248,216,0.72) 50%, rgba(255,255,255,0.2) 100%)",
              pointerEvents: "none",
            }}
          />
        )}
      </div>
    </div>
  );

  const resourcePlaques = resolvedResources.map((res) => (
    <div key={res.id} style={plaqueOuterStyle(CHAMFER_SM)}>
      <div
        style={{
          ...plaqueInnerStyle(CHAMFER_SM, compact),
          padding: compact ? "4px 10px" : "5px 12px",
          minWidth: compact ? 74 : 90,
        }}
        title={res.label}
      >
        <PixelIcon name={res.icon} size={compact ? 18 : 22} alt={res.label ?? res.id} />
        <span
          style={{
            fontFamily: "var(--mc-font-numeral)",
            fontWeight: 900,
            fontSize: compact ? 14 : 16,
            color: res.color ?? "var(--mc-text-primary)",
            textShadow: "var(--mc-text-shadow-md)",
            lineHeight: 1.1,
            whiteSpace: "nowrap",
          }}
        >
          {res.prefix}
          <RollingValue
            value={res.value}
            reducedMotion={reducedMotion}
            formatNumber={formatNumber}
          />
          {res.suffix}
        </span>
      </div>
    </div>
  ));

  const homeButton = onHomeClick ? (
    <button
      type="button"
      className="mc-focusable"
      onClick={() => {
        playSound("click");
        onHomeClick();
      }}
      onMouseEnter={() => {
        setHomeHovered(true);
        playSound("hover");
      }}
      onMouseLeave={() => {
        setHomeHovered(false);
        setHomePressed(false);
      }}
      onMouseDown={() => setHomePressed(true)}
      onMouseUp={() => setHomePressed(false)}
      style={{
        ...plaqueOuterStyle(CHAMFER_SM),
        border: "none",
        cursor: "pointer",
        font: "inherit",
        transform: homePressed ? "translateY(2px)" : homeHovered ? "translateY(-1px)" : "none",
        transition: reducedMotion ? "none" : "transform 90ms ease",
      }}
      aria-label={homeLabel}
    >
      <div
        style={{
          ...plaqueInnerStyle(CHAMFER_SM, compact),
          padding: compact ? "4px 10px" : "6px 12px",
          background: homeHovered
            ? "linear-gradient(180deg, #567979 0%, #446262 54%, #375151 100%)"
            : "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 54%, var(--mc-plaque-bot) 100%)",
          color: "var(--mc-text-primary)",
        }}
      >
        <PixelIcon name={homeIcon} size={compact ? 18 : 20} alt="" />
        <span
          style={{
            fontWeight: 800,
            fontSize: compact ? 12 : 13,
            textShadow: "var(--mc-text-shadow-sm)",
            whiteSpace: "nowrap",
          }}
        >
          {homeLabel}
        </span>
      </div>
    </button>
  ) : null;

  const statPlaques = (stats ?? []).map((stat, idx) => (
    <div key={stat.id ?? `${stat.label}-${idx}`} style={plaqueOuterStyle(CHAMFER_SM)}>
      <div
        style={{
          ...plaqueInnerStyle(CHAMFER_SM, compact),
          padding: compact ? "4px 10px" : "5px 12px",
          gap: compact ? 6 : 8,
        }}
      >
        <PixelIcon name={stat.icon} size={compact ? 18 : 20} alt={stat.label} />
        <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: "var(--mc-text-muted)",
              lineHeight: 1.1,
              whiteSpace: "nowrap",
            }}
          >
            {stat.label}
          </span>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span
              style={{
                fontFamily: "var(--mc-font-numeral)",
                fontWeight: 900,
                fontSize: compact ? 13 : 15,
                color: stat.color ?? "var(--mc-text-primary)",
                textShadow: "var(--mc-text-shadow-sm)",
                lineHeight: 1.1,
                whiteSpace: "nowrap",
              }}
            >
              {typeof stat.value === "number" ? (
                <RollingValue
                  value={stat.value}
                  reducedMotion={reducedMotion}
                  formatNumber={formatNumber}
                />
              ) : (
                stat.value
              )}
            </span>
            {stat.rolling && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "1px 5px",
                  fontSize: 10,
                  fontWeight: 800,
                  color: "#1B1306",
                  background: "linear-gradient(180deg, #FFF099 0%, #FFD54F 100%)",
                  border: "1px solid #0C100D",
                  boxShadow: "1px 1px 0 #0C100D",
                  lineHeight: 1.15,
                  whiteSpace: "nowrap",
                  animation: reducedMotion ? "none" : "mc-float-idle 0.9s ease-in-out infinite",
                }}
              >
                {stat.rollingLabel ?? "增长中↑"}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  ));

  return (
    <header
      className={className}
      aria-label="角色状态栏"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: compact ? 0 : 8,
        width: "100%",
        padding: compact ? "8px 10px" : "10px 12px",
        background:
          "linear-gradient(180deg, rgba(20, 32, 34, 0.92) 0%, rgba(11, 20, 22, 0.94) 100%)",
        border: "3px solid var(--mc-ink-black)",
        boxShadow:
          "inset 2px 2px 0 rgba(154, 181, 179, 0.28), inset -2px -2px 0 rgba(0, 0, 0, 0.48), var(--mc-shadow-lg)",
        ...style,
      }}
    >
      {compact ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            {levelPlaque}
            {resourcePlaques}
            {statPlaques}
          </div>
          {homeButton}
        </div>
      ) : (
        <>
          {/* Row 1: Level + XP + Resources + Home */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              {levelPlaque}
              {resourcePlaques}
            </div>
            {homeButton}
          </div>
          {/* Row 2: Attribute Stat Plaques */}
          {statPlaques.length > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
                paddingTop: 6,
                borderTop: "2px dashed rgba(154, 181, 179, 0.22)",
              }}
            >
              {statPlaques}
            </div>
          )}
        </>
      )}
    </header>
  );
};
