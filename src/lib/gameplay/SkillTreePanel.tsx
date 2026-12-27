import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  MC_RARITY_SPECS,
  PixelIcon,
  useMcUi,
  type CustomIconName,
  type McBaseProps,
  type RarityTier,
} from "../core";

export type SkillNodeState = "locked" | "available" | "unlocked";

export interface SkillNode {
  id: string;
  name: string;
  description: string;
  icon?: CustomIconName;
  src?: string;
  /** 0-based grid column. */
  col: number;
  /** 0-based grid row. */
  row: number;
  /** Prerequisite skill node IDs (each needs rank >= 1). */
  requires?: string[];
  maxRank?: number;
  cost?: number;
  tier?: "core" | "branch" | "capstone";
  rarity?: RarityTier;
  bonusStats?: Array<{ label: string; value: string; color?: string }>;
}

export interface SkillTreePanelProps extends McBaseProps {
  nodes: SkillNode[];
  ranks?: Record<string, number>;
  defaultRanks?: Record<string, number>;
  onRanksChange?: (nextRanks: Record<string, number>) => void;
  skillPoints?: number;
  defaultSkillPoints?: number;
  onSkillPointsChange?: (nextPoints: number) => void;
  onUnlock?: (node: SkillNode, newRank: number, remainingPoints: number) => void;
  onReset?: () => void;
  title?: string;
  nodeSize?: number;
  colGap?: number;
  rowGap?: number;
}

function getNodeState(
  node: SkillNode,
  ranks: Record<string, number>
): SkillNodeState {
  const rank = ranks[node.id] ?? 0;
  if (rank > 0) return "unlocked";
  const reqs = node.requires ?? [];
  const allMet = reqs.every((reqId) => (ranks[reqId] ?? 0) > 0);
  return allMet ? "available" : "locked";
}

export const SkillTreePanel: React.FC<SkillTreePanelProps> = ({
  nodes,
  ranks: controlledRanks,
  defaultRanks = {},
  onRanksChange,
  skillPoints: controlledPoints,
  defaultSkillPoints = 5,
  onSkillPointsChange,
  onUnlock,
  onReset,
  title = "星轨天赋树",
  nodeSize = 62,
  colGap = 54,
  rowGap = 44,
  className,
  style,
}) => {
  const { reducedMotion, playSound } = useMcUi();

  const [uncontrolledRanks, setUncontrolledRanks] =
    useState<Record<string, number>>(defaultRanks);
  const [uncontrolledPoints, setUncontrolledPoints] =
    useState<number>(defaultSkillPoints);

  const activeRanks = controlledRanks ?? uncontrolledRanks;
  const activePoints = controlledPoints ?? uncontrolledPoints;

  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? "");
  const [rippleState, setRippleState] = useState<{ id: string; key: number } | null>(null);
  const [shakeState, setShakeState] = useState<number>(0);
  const shakeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const nodeMap = useMemo(() => {
    const map = new Map<string, SkillNode>();
    for (const n of nodes) map.set(n.id, n);
    return map;
  }, [nodes]);

  const bounds = useMemo(() => {
    let maxCol = 0;
    let maxRow = 0;
    for (const n of nodes) {
      if (n.col > maxCol) maxCol = n.col;
      if (n.row > maxRow) maxRow = n.row;
    }
    const padX = 28;
    const padY = 26;
    const stepX = nodeSize + colGap;
    const stepY = nodeSize + rowGap;
    return {
      padX,
      padY,
      stepX,
      stepY,
      width: padX * 2 + maxCol * stepX + nodeSize,
      height: padY * 2 + maxRow * stepY + nodeSize,
    };
  }, [nodes, nodeSize, colGap, rowGap]);

  const getCenter = (n: SkillNode) => ({
    x: bounds.padX + n.col * bounds.stepX + nodeSize / 2,
    y: bounds.padY + n.row * bounds.stepY + nodeSize / 2,
  });

  const selectedNode = nodeMap.get(selectedId) ?? nodes[0] ?? null;
  const selectedRank = selectedNode ? activeRanks[selectedNode.id] ?? 0 : 0;
  const selectedMaxRank = selectedNode?.maxRank ?? 3;
  const selectedCost = selectedNode?.cost ?? 1;
  const selectedState = selectedNode
    ? getNodeState(selectedNode, activeRanks)
    : "locked";
  const canUpgradeSelected =
    Boolean(selectedNode) &&
    selectedState !== "locked" &&
    selectedRank < selectedMaxRank &&
    activePoints >= selectedCost;

  const totalSpent = useMemo(() => {
    let spent = 0;
    for (const n of nodes) {
      spent += (activeRanks[n.id] ?? 0) * (n.cost ?? 1);
    }
    return spent;
  }, [nodes, activeRanks]);

  const triggerShake = () => {
    playSound("error_buzz");
    setShakeState((s) => s + 1);
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }
    shakeTimerRef.current = window.setTimeout(() => setShakeState(0), 400);
  };

  const handleLearn = () => {
    if (!selectedNode) return;
    if (selectedState === "locked" || selectedRank >= selectedMaxRank || activePoints < selectedCost) {
      triggerShake();
      return;
    }

    const nextRank = selectedRank + 1;
    const nextRanks = { ...activeRanks, [selectedNode.id]: nextRank };
    const nextPoints = activePoints - selectedCost;

    if (!controlledRanks) setUncontrolledRanks(nextRanks);
    if (controlledPoints === undefined) setUncontrolledPoints(nextPoints);
    onRanksChange?.(nextRanks);
    onSkillPointsChange?.(nextPoints);
    onUnlock?.(selectedNode, nextRank, nextPoints);

    setRippleState((prev) => ({
      id: selectedNode.id,
      key: (prev?.key ?? 0) + 1,
    }));
    playSound("unlock_chord", "sfx");
  };

  const handleReset = () => {
    const refunded = activePoints + totalSpent;
    const cleared: Record<string, number> = {};
    if (!controlledRanks) setUncontrolledRanks(cleared);
    if (controlledPoints === undefined) setUncontrolledPoints(refunded);
    onRanksChange?.(cleared);
    onSkillPointsChange?.(refunded);
    onReset?.();
    playSound("click");
  };

  return (
    <div
      className={className}
      role="region"
      aria-label={title}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 14,
        padding: 16,
        background:
          "linear-gradient(180deg, rgba(20, 30, 34, 0.98) 0%, rgba(12, 18, 22, 0.99) 100%)",
        border: "3px solid #0A1012",
        boxShadow:
          "inset 2px 2px 0 #4B6A6C, inset -2px -2px 0 #0F1719, var(--mc-shadow-lg)",
        color: "var(--mc-text-primary)",
        ...style,
      }}
    >
      {/* Header Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
          paddingBottom: 10,
          borderBottom: "2px solid rgba(92, 225, 230, 0.22)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              width: 32,
              height: 32,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(180deg, #3A5C5C 0%, #243C3C 100%)",
              border: "2px solid #0A1012",
              boxShadow: "inset 1px 1px 0 #9AB5B3",
            }}
          >
            <PixelIcon name="hud_star" size={20} />
          </span>
          <div>
            <div
              style={{
                fontSize: 16,
                fontWeight: 900,
                color: "#FFD54F",
                textShadow: "var(--mc-text-shadow-md)",
              }}
            >
              {title}
            </div>
            <div style={{ fontSize: 11, color: "#8EA5A1" }}>
              点亮前置节点解锁后续电路分支，可重复升级至满级
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              background: "rgba(52, 38, 16, 0.85)",
              border: "2px solid #FFD54F",
              boxShadow: "0 0 10px rgba(255, 213, 79, 0.25)",
              fontSize: 12.5,
              fontWeight: 900,
              color: "#FFD54F",
            }}
          >
            <PixelIcon name="sparkle" size={14} color="#FFD54F" />
            可用点数：{activePoints}
          </span>
          <span
            style={{
              fontFamily: "var(--mc-font-mono)",
              fontSize: 11,
              color: "#8EA5A1",
            }}
          >
            已投入 {totalSpent}
          </span>
        </div>
      </div>

      {/* Main Split: Circuit Tree Canvas + Detail Inspector */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          alignItems: "stretch",
        }}
      >
        {/* Scrollable Circuit Canvas */}
        <div
          style={{
            flex: "2 1 380px",
            overflowX: "auto",
            padding: 10,
            background:
              "radial-gradient(circle at 50% 0%, rgba(44, 78, 82, 0.28) 0%, rgba(10, 15, 18, 0.94) 72%)",
            border: "2px solid #0C100D",
            boxShadow: "inset 2px 2px 0 rgba(0,0,0,0.55)",
          }}
        >
          <div
            style={{
              position: "relative",
              width: bounds.width,
              height: bounds.height,
              margin: "0 auto",
            }}
          >
            {/* SVG Orthogonal Stepped Pixel Circuit Connectors */}
            <svg
              aria-hidden="true"
              width={bounds.width}
              height={bounds.height}
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                zIndex: 1,
              }}
            >
              {nodes.flatMap((child) => {
                const reqs = child.requires ?? [];
                const cPos = getCenter(child);
                const childState = getNodeState(child, activeRanks);
                return reqs.map((reqId) => {
                  const parent = nodeMap.get(reqId);
                  if (!parent) return null;
                  const pPos = getCenter(parent);
                  const parentState = getNodeState(parent, activeRanks);

                  let pathD = "";
                  if (Math.abs(pPos.y - cPos.y) < 1) {
                    pathD = `M ${pPos.x} ${pPos.y} H ${cPos.x}`;
                  } else if (Math.abs(pPos.x - cPos.x) < 1) {
                    pathD = `M ${pPos.x} ${pPos.y} V ${cPos.y}`;
                  } else {
                    const midY = Math.round((pPos.y + cPos.y) / 2);
                    pathD = `M ${pPos.x} ${pPos.y} V ${midY} H ${cPos.x} V ${cPos.y}`;
                  }

                  const bothUnlocked =
                    parentState === "unlocked" && childState === "unlocked";
                  const bridgeAvailable =
                    parentState === "unlocked" && childState === "available";

                  const strokeColor = bothUnlocked
                    ? "#4EE89B"
                    : bridgeAvailable
                      ? "#FFD54F"
                      : "#334547";

                  return (
                    <g key={`${reqId}->${child.id}`}>
                      {/* Dark pixel casing */}
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#0A1012"
                        strokeWidth={bothUnlocked ? 7 : 5}
                        strokeLinecap="square"
                        strokeLinejoin="miter"
                      />
                      {/* Signal line */}
                      <path
                        d={pathD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={bothUnlocked ? 3.5 : 2.5}
                        strokeDasharray={bridgeAvailable ? "7 5" : undefined}
                        strokeLinecap="square"
                        style={{
                          filter: bothUnlocked
                            ? "drop-shadow(0 0 5px rgba(78, 232, 155, 0.72))"
                            : bridgeAvailable
                              ? "drop-shadow(0 0 4px rgba(255, 213, 79, 0.55))"
                              : "none",
                          animation:
                            bridgeAvailable && !reducedMotion
                              ? "mc-marquee-dash 0.9s linear infinite"
                              : "none",
                        }}
                      />
                      {/* Junction square */}
                      {Math.abs(pPos.y - cPos.y) >= 1 && Math.abs(pPos.x - cPos.x) >= 1 && (
                        <rect
                          x={cPos.x - 3}
                          y={Math.round((pPos.y + cPos.y) / 2) - 3}
                          width={6}
                          height={6}
                          fill={bothUnlocked ? "#FFD54F" : strokeColor}
                          stroke="#0A1012"
                          strokeWidth={1.5}
                        />
                      )}
                    </g>
                  );
                });
              })}
            </svg>

            {/* Interactive Skill Nodes */}
            {nodes.map((node) => {
              const rank = activeRanks[node.id] ?? 0;
              const maxRank = node.maxRank ?? 3;
              const state = getNodeState(node, activeRanks);
              const isSelected = selectedNode?.id === node.id;
              const isMax = rank >= maxRank;
              const left = bounds.padX + node.col * bounds.stepX;
              const top = bounds.padY + node.row * bounds.stepY;
              const isRippling = rippleState?.id === node.id;

              const borderColor =
                state === "unlocked"
                  ? isMax
                    ? "#FFD54F"
                    : "#4EE89B"
                  : state === "available"
                    ? "#FFD54F"
                    : "#3A4B4D";

              return (
                <button
                  key={node.id}
                  type="button"
                  aria-label={`${node.name}（${rank}/${maxRank}）`}
                  aria-pressed={isSelected}
                  className="mc-focusable"
                  onClick={() => {
                    setSelectedId(node.id);
                    playSound("tick");
                  }}
                  style={{
                    position: "absolute",
                    left,
                    top,
                    width: nodeSize,
                    height: nodeSize,
                    padding: 0,
                    cursor: "pointer",
                    zIndex: isSelected ? 4 : 2,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background:
                      state === "unlocked"
                        ? isMax
                          ? "radial-gradient(circle, rgba(255, 213, 79, 0.36) 0%, #2B2414 100%)"
                          : "radial-gradient(circle, rgba(78, 232, 155, 0.28) 0%, #162E24 100%)"
                        : state === "available"
                          ? "radial-gradient(circle, rgba(255, 213, 79, 0.16) 0%, #253335 100%)"
                          : "#1A2325",
                    border: `${isSelected ? 3 : 2.5}px solid ${borderColor}`,
                    boxShadow: isSelected
                      ? `0 0 0 2px #0A1012, 0 0 0 4px #FFFFFF, 0 0 16px ${borderColor}`
                      : state === "unlocked"
                        ? `0 0 12px ${isMax ? "rgba(255,213,79,0.5)" : "rgba(78,232,155,0.38)"}, 2px 2px 0 #0A1012`
                        : "2px 2px 0 #0A1012",
                    transition: reducedMotion ? "none" : "transform 110ms ease",
                  }}
                >
                  {/* Pulsing rim for available unlockable nodes */}
                  {state === "available" && (
                    <span
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        inset: -4,
                        border: "2px dashed #FFD54F",
                        pointerEvents: "none",
                        animation: reducedMotion
                          ? "none"
                          : "mc-pulse-glow 1.2s ease-in-out infinite",
                      }}
                    />
                  )}

                  {/* Unlock ripple burst */}
                  {isRippling && !reducedMotion && (
                    <span
                      key={rippleState?.key}
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        inset: -4,
                        border: "3px solid #4EE89B",
                        boxShadow: "0 0 16px #FFD54F",
                        pointerEvents: "none",
                        animation: "mc-ripple-expand 0.58s ease-out forwards",
                      }}
                    />
                  )}

                  {/* Node Icon */}
                  {node.icon ? (
                    <PixelIcon
                      name={node.icon}
                      size={Math.round(nodeSize * 0.56)}
                      color={
                        state === "locked"
                          ? "#637678"
                          : state === "unlocked"
                            ? isMax
                              ? "#FFD54F"
                              : "#5AF0A4"
                            : "#DCE5D8"
                      }
                      style={{
                        opacity: state === "locked" ? 0.45 : 1,
                        filter:
                          state === "unlocked"
                            ? "drop-shadow(0 0 5px rgba(255,255,255,0.3))"
                            : "none",
                      }}
                    />
                  ) : node.src ? (
                    <img
                      src={node.src}
                      alt=""
                      className="mc-pixelated"
                      draggable={false}
                      style={{
                        width: Math.round(nodeSize * 0.56),
                        height: Math.round(nodeSize * 0.56),
                        objectFit: "contain",
                        opacity: state === "locked" ? 0.4 : 1,
                      }}
                    />
                  ) : (
                    <PixelIcon name="sparkle" size={28} />
                  )}

                  {/* Locked Padlock Overlay */}
                  {state === "locked" && (
                    <span
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        top: 3,
                        right: 3,
                        display: "inline-flex",
                        padding: 2,
                        background: "rgba(12, 16, 18, 0.85)",
                        border: "1px solid #3A4B4D",
                      }}
                    >
                      <PixelIcon name="lock" size={11} color="#8EA5A1" />
                    </span>
                  )}

                  {/* Rank Badge */}
                  <span
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      bottom: -8,
                      left: "50%",
                      transform: "translateX(-50%)",
                      padding: "1px 5px",
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 10,
                      fontWeight: 900,
                      lineHeight: 1.1,
                      whiteSpace: "nowrap",
                      color:
                        isMax
                          ? "#141004"
                          : state === "unlocked"
                            ? "#07140D"
                            : state === "available"
                              ? "#FFD54F"
                              : "#7A8C8E",
                      background:
                        isMax
                          ? "#FFD54F"
                          : state === "unlocked"
                            ? "#4EE89B"
                            : "#11181A",
                      border: `1.5px solid ${borderColor}`,
                    }}
                  >
                    {rank}/{maxRank}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right/Bottom Detail Inspector Card */}
        {selectedNode && (
          <div
            style={{
              flex: "1 1 250px",
              minWidth: 240,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 14,
              padding: 14,
              background: "rgba(22, 30, 32, 0.94)",
              border: "2.5px solid #0C100D",
              boxShadow: "inset 1px 1px 0 #5C7878",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {/* Node title & icon */}
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    width: 44,
                    height: 44,
                    flexShrink: 0,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background:
                      MC_RARITY_SPECS[selectedNode.rarity ?? "rare"].bg,
                    border: `2px solid ${
                      MC_RARITY_SPECS[selectedNode.rarity ?? "rare"].border
                    }`,
                  }}
                >
                  <PixelIcon
                    name={selectedNode.icon ?? "sparkle"}
                    size={28}
                  />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 900,
                      fontSize: 15,
                      color:
                        MC_RARITY_SPECS[selectedNode.rarity ?? "rare"].color,
                      textShadow: "1px 1px 0 #0C100D",
                    }}
                  >
                    {selectedNode.name}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      marginTop: 3,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        padding: "1px 6px",
                        color:
                          selectedState === "unlocked"
                            ? "#5AF0A4"
                            : selectedState === "available"
                              ? "#FFD54F"
                              : "#8EA5A1",
                        background: "rgba(10, 16, 17, 0.85)",
                        border: "1px solid currentColor",
                      }}
                    >
                      {selectedState === "unlocked"
                        ? selectedRank >= selectedMaxRank
                          ? "已满级"
                          : "已学习"
                        : selectedState === "available"
                          ? "可解锁"
                          : "未解锁"}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontFamily: "var(--mc-font-mono)",
                        color: "#FFD54F",
                      }}
                    >
                      消耗 {selectedCost} 点
                    </span>
                  </div>
                </div>
              </div>

              {/* Rank progress pips */}
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 11, color: "#8EA5A1" }}>等级</span>
                <div style={{ display: "flex", gap: 4 }}>
                  {Array.from({ length: selectedMaxRank }, (_, idx) => {
                    const filled = idx < selectedRank;
                    return (
                      <span
                        key={idx}
                        style={{
                          width: 22,
                          height: 8,
                          background: filled
                            ? selectedRank >= selectedMaxRank
                              ? "#FFD54F"
                              : "#4EE89B"
                            : "#263335",
                          border: "1.5px solid #0A1012",
                          boxShadow: filled
                            ? "0 0 6px rgba(78, 232, 155, 0.45)"
                            : "none",
                        }}
                      />
                    );
                  })}
                </div>
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 11,
                    fontWeight: 900,
                    color: "#DCE5D8",
                    marginLeft: "auto",
                  }}
                >
                  {selectedRank}/{selectedMaxRank}
                </span>
              </div>

              {/* Description */}
              <p
                style={{
                  margin: 0,
                  fontSize: 12.5,
                  lineHeight: 1.6,
                  color: "#C9D8D3",
                  padding: "8px 10px",
                  background: "rgba(12, 18, 20, 0.72)",
                  border: "1px solid #2A3A3D",
                }}
              >
                {selectedNode.description}
              </p>

              {/* Bonus Stats */}
              {selectedNode.bonusStats && selectedNode.bonusStats.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {selectedNode.bonusStats.map((st, idx) => (
                    <div
                      key={`${st.label}-${idx}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        fontSize: 12,
                      }}
                    >
                      <span style={{ color: "#8EA5A1" }}>{st.label}</span>
                      <span
                        style={{
                          fontFamily: "var(--mc-font-numeral)",
                          fontWeight: 900,
                          color: st.color ?? "#5AF0A4",
                        }}
                      >
                        {st.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Prerequisite hint */}
              {selectedState === "locked" && selectedNode.requires && (
                <div
                  style={{
                    fontSize: 11,
                    color: "#FF8A80",
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <PixelIcon name="lock" size={12} color="#EF5350" />
                  需先学习：
                  {selectedNode.requires
                    .map((id) => nodeMap.get(id)?.name ?? id)
                    .join("、")}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <button
                key={shakeState > 0 ? `learn-shake-${shakeState}` : "learn"}
                type="button"
                className="mc-focusable"
                onClick={handleLearn}
                style={{
                  width: "100%",
                  padding: "9px 14px",
                  fontWeight: 900,
                  fontSize: 13.5,
                  cursor: canUpgradeSelected ? "pointer" : "not-allowed",
                  color: canUpgradeSelected ? "#07140D" : "#9BAEB0",
                  background: canUpgradeSelected
                    ? "linear-gradient(180deg, #5AF0A4 0%, #2EC47A 100%)"
                    : "linear-gradient(180deg, #3A494B 0%, #2A3638 100%)",
                  border: "2.5px solid #0A1012",
                  boxShadow: canUpgradeSelected
                    ? "inset 2px 2px 0 rgba(255,255,255,0.45), 0 0 12px rgba(78, 232, 155, 0.35), 2px 2px 0 #0A1012"
                    : "inset 1px 1px 0 #55696B",
                  animation:
                    shakeState > 0 && !reducedMotion
                      ? "mc-error-shake 0.36s ease-in-out"
                      : "none",
                }}
              >
                {selectedRank >= selectedMaxRank
                  ? "已达最高等级"
                  : selectedState === "locked"
                    ? "前置未解锁"
                    : activePoints < selectedCost
                      ? "技能点不足"
                      : selectedRank === 0
                        ? `学习技能 (-${selectedCost} 点)`
                        : `升级技能 (-${selectedCost} 点)`}
              </button>

              <button
                type="button"
                className="mc-focusable"
                onClick={handleReset}
                disabled={totalSpent === 0}
                style={{
                  width: "100%",
                  padding: "7px 12px",
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: totalSpent === 0 ? "not-allowed" : "pointer",
                  color: totalSpent === 0 ? "#637678" : "#DCE5D8",
                  background: "rgba(28, 38, 40, 0.85)",
                  border: "2px solid #0A1012",
                  boxShadow: "inset 1px 1px 0 #485C5E",
                  opacity: totalSpent === 0 ? 0.6 : 1,
                }}
              >
                重置天赋（返还 {totalSpent} 点）
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
