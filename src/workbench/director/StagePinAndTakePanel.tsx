import React, { useMemo, useState } from "react";
import {
  McStoneButton,
  PixelBadge,
  PixelCardFrame,
  PixelIcon,
  SegmentedControl,
  formatStagePinsRepairBrief,
  formatTakeBadge,
  renderStagePinSheetCanvas,
  summarizeDirectorPatch,
  type CameraRigOffset,
  type DirectorPatchSpec,
  type StagePinIssue,
  type TakeLedger,
  type TakeSnapshot,
  type VoxelVideoStoryboard,
} from "../../lib";

export interface StagePinAndTakePanelProps {
  storyboard: VoxelVideoStoryboard;
  patch: DirectorPatchSpec;
  ledger: TakeLedger;
  activeSceneId: string;
  activeSceneLabel: string;
  pins: StagePinIssue[];
  compareTake: TakeSnapshot | null;
  onSeek: (frame: number) => void;
  onDeletePin: (pinId: string) => void;
  onToggleLoupe: (sceneId: string) => void;
  onNudgeRig: (sceneId: string, delta: Partial<CameraRigOffset>) => void;
  onResetScenePatch: (sceneId: string) => void;
  onResetAllPatch: () => void;
  onCompareTake: (take: TakeSnapshot | null) => void;
  onRestoreTake: (takeNumber: number) => void;
  onNotify: (title: string, subtitle?: string) => void;
}

export const StagePinAndTakePanel: React.FC<StagePinAndTakePanelProps> = ({
  storyboard,
  patch,
  ledger,
  activeSceneId,
  activeSceneLabel,
  pins,
  compareTake,
  onSeek,
  onDeletePin,
  onToggleLoupe,
  onNudgeRig,
  onResetScenePatch,
  onResetAllPatch,
  onCompareTake,
  onRestoreTake,
  onNotify,
}) => {
  const headTake = ledger.takes[ledger.takes.length - 1];
  const [pinFilter, setPinFilter] = useState<"current" | "all">("all");

  const filteredPins = useMemo(
    () =>
      pinFilter === "current" && headTake
        ? pins.filter((p) => p.takeHash === headTake.takeHash)
        : pins,
    [pins, pinFilter, headTake]
  );

  const patchLines = useMemo(
    () => summarizeDirectorPatch(storyboard, patch),
    [storyboard, patch]
  );

  const sceneOv = patch.sceneOverrides[activeSceneId];
  const loupeOn = Boolean(sceneOv?.focusLoupe?.enabled);
  const rig = sceneOv?.rigOffset ?? {};

  const handleCopyRepairMarkdown = async () => {
    if (filteredPins.length === 0) {
      onNotify("暂无可复制的帧钉批注", "请先切到「帧钉批注」模式在画面上框选或点选问题区域");
      return;
    }
    const brief = formatStagePinsRepairBrief(filteredPins, storyboard.title);
    try {
      await navigator.clipboard.writeText(brief);
    } catch {
      // clipboard fallback ignored
    }
    onNotify(
      `已复制 ${filteredPins.length} 条 AI 语义返修工单`,
      "包含精确帧号、React 组件语义路径与版式自动诊断，可直接发给 Claude / Codex / Cursor"
    );
  };

  const handleCopyPinSheetPng = async () => {
    if (filteredPins.length === 0) {
      onNotify("暂无可导出的批注图", "请先在画面上添加至少 1 条语义帧钉批注");
      return;
    }
    const canvas = renderStagePinSheetCanvas(filteredPins, {
      projectTitle: storyboard.title,
      aspectRatio: storyboard.aspectRatio,
    });
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return;

    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        onNotify(
          "已复制批注审片拼图 (PNG) 到剪贴板",
          `共合并 ${Math.min(4, filteredPins.length)} 张带选区雷达与组件路径的工单卡，可直接粘贴到 AI 对话框`
        );
        return;
      } catch {
        // Fallback to download when browser restricts image clipboard
      }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${storyboard.id}-stage-pins-${headTake?.takeHash.slice(0, 6) ?? "live"}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify("已下载批注审片拼图 (PNG)", "可直接拖入 AI 对话框按语义节点返修");
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
        gap: 14,
      }}
    >
      {/* Left Card: Semantic Stage-Pin Queue & AI Repair Ticket Exporter */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%", flexWrap: "wrap", gap: 6 }}>
            <span style={{ fontWeight: 900, fontSize: 13, display: "inline-flex", alignItems: "center", gap: 6 }}>
              <PixelIcon name="vid_target_bullseye" size={15} />
              <span>语义帧钉批注与 AI 返修工单仓（{filteredPins.length}）</span>
            </span>
            <SegmentedControl<"all" | "current">
              size="sm"
              value={pinFilter}
              onChange={setPinFilter}
              options={[
                { value: "all", label: `全部 (${pins.length})` },
                { value: "current", label: `当前版 ${headTake ? formatTakeBadge(headTake.takeNumber) : ""}` },
              ]}
            />
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 10 }}>
          <div className="wb-row" style={{ gap: 8, flexWrap: "wrap" }}>
            <McStoneButton
              size="sm"
              variant="emerald"
              leftIcon="copy"
              label="复制 AI 语义返修工单 (MD)"
              onClick={handleCopyRepairMarkdown}
            />
            <McStoneButton
              size="sm"
              variant="gold"
              label="复制审片拼图 (PNG)"
              onClick={handleCopyPinSheetPng}
            />
          </div>

          {filteredPins.length === 0 ? (
            <div
              style={{
                padding: 14,
                background: "var(--mc-bg-sunken)",
                border: "2px dashed var(--mc-border-subtle)",
                fontSize: 12,
                color: "var(--mc-text-secondary)",
                lineHeight: 1.55,
              }}
            >
              切到舞台上方 <strong>「📌 帧钉批注」</strong> 模式后，在画面任意位置<strong>拖框或单击</strong>，系统会自动嗅探命中的 React 母版组件路径、图标名与越界风险，生成零歧义的 AI 返修工单。
            </div>
          ) : (
            <div className="wb-stack" style={{ gap: 8, maxHeight: 280, overflowY: "auto" }}>
              {filteredPins.map((pin, idx) => (
                <div
                  key={pin.id}
                  style={{
                    padding: 10,
                    background: "var(--mc-bg-sunken)",
                    border: "2px solid var(--mc-card-border-outer)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 5,
                  }}
                >
                  <div className="wb-row" style={{ justifyContent: "space-between", gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => onSeek(pin.frame)}
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        color: "var(--mc-accent)",
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: 12,
                        fontWeight: 900,
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      #{idx + 1} [{formatTakeBadge(pin.takeNumber)}·{pin.takeHash.slice(0, 6)}] @ {pin.timecode} (F{pin.frame}) ↗
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePin(pin.id)}
                      style={{
                        background: "none",
                        border: "none",
                        color: "var(--mc-redstone)",
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      删除
                    </button>
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 11,
                      color: "var(--mc-green)",
                      wordBreak: "break-all",
                    }}
                  >
                    {pin.semantic.breadcrumb}
                  </div>
                  {pin.semantic.autoDiagnostics.length > 0 && (
                    <div style={{ fontSize: 11, color: "var(--mc-redstone)", fontWeight: 700 }}>
                      ⚠ {pin.semantic.autoDiagnostics.join("；")}
                    </div>
                  )}
                  <div style={{ fontSize: 12.5, fontWeight: 800, color: "var(--mc-text-primary)" }}>
                    {pin.note}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </PixelCardFrame>

      {/* Right Card: Non-Destructive Director Patch & Content-Addressed Take History */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%", flexWrap: "wrap", gap: 6 }}>
            <span style={{ fontWeight: 900, fontSize: 13, display: "inline-flex", alignItems: "center", gap: 6 }}>
              <PixelIcon name="vid_timeline_cut" size={15} />
              <span>非破坏性精修补丁 & 版本快照栈（{headTake ? `${formatTakeBadge(headTake.takeNumber)} · ${headTake.takeHash.slice(0, 6)}` : "T01"}）</span>
            </span>
            <PixelBadge variant={patchLines.length > 0 ? "legendary" : "info"} size="sm" marquee={false}>
              {patchLines.length > 0 ? `${patchLines.length} 项手调已隔离保护` : "纯 AI 基线"}
            </PixelBadge>
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 10 }}>
          {/* Quick Non-Destructive Scene 3D Rig & Loupe Controls */}
          <div
            style={{
              padding: 10,
              background: "var(--mc-bg-sunken)",
              border: "2px solid var(--mc-border-subtle)",
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div className="wb-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 900 }}>
                当前幕精修：[{activeSceneLabel}]
              </span>
              <div className="wb-row" style={{ gap: 6 }}>
                <McStoneButton
                  size="sm"
                  variant={loupeOn ? "gold" : "stone"}
                  label={loupeOn ? "✦ 聚光镜：开" : "✦ 聚光镜：关"}
                  onClick={() => onToggleLoupe(activeSceneId)}
                />
                <McStoneButton
                  size="sm"
                  variant="stone"
                  label="重置本幕"
                  onClick={() => onResetScenePatch(activeSceneId)}
                />
              </div>
            </div>

            <div className="wb-row" style={{ gap: 6, flexWrap: "wrap" }}>
              <McStoneButton
                size="sm"
                variant="plaque"
                label="推近 +6%"
                onClick={() =>
                  onNudgeRig(activeSceneId, {
                    scale: Number(((rig.scale ?? 1) * 1.06).toFixed(3)),
                  })
                }
              />
              <McStoneButton
                size="sm"
                variant="plaque"
                label="拉远 -6%"
                onClick={() =>
                  onNudgeRig(activeSceneId, {
                    scale: Number(((rig.scale ?? 1) / 1.06).toFixed(3)),
                  })
                }
              />
              <McStoneButton
                size="sm"
                variant="plaque"
                label="俯仰 +4°"
                onClick={() =>
                  onNudgeRig(activeSceneId, { rotateX: (rig.rotateX ?? 0) + 4 })
                }
              />
              <McStoneButton
                size="sm"
                variant="plaque"
                label="偏航 -5°"
                onClick={() =>
                  onNudgeRig(activeSceneId, { rotateY: (rig.rotateY ?? 0) - 5 })
                }
              />
              <McStoneButton
                size="sm"
                variant="plaque"
                label="偏航 +5°"
                onClick={() =>
                  onNudgeRig(activeSceneId, { rotateY: (rig.rotateY ?? 0) + 5 })
                }
              />
              {patchLines.length > 0 && (
                <McStoneButton
                  size="sm"
                  variant="redstone"
                  label="清空全部手调"
                  onClick={onResetAllPatch}
                />
              )}
            </div>
          </div>

          {/* Take Ledger List with A/B Compare & Non-Destructive Restore */}
          <div className="wb-stack" style={{ gap: 6, maxHeight: 190, overflowY: "auto" }}>
            {[...ledger.takes].reverse().map((take) => {
              const isHead = headTake?.takeNumber === take.takeNumber;
              const isComparing = compareTake?.takeNumber === take.takeNumber;
              return (
                <div
                  key={take.takeNumber}
                  style={{
                    padding: "7px 10px",
                    background: isHead ? "rgba(78, 232, 155, 0.1)" : "var(--mc-bg-sunken)",
                    border: `2px solid ${isComparing ? "#FFD54F" : isHead ? "#4EE89B" : "var(--mc-border-subtle)"}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <span style={{ fontSize: 12, fontWeight: 900, fontFamily: "var(--mc-font-mono)" }}>
                      {formatTakeBadge(take.takeNumber)} · {take.takeHash.slice(0, 6)}{" "}
                      {isHead ? "（当前实时版）" : ""}
                    </span>
                    <span style={{ fontSize: 11.5, color: "var(--mc-text-secondary)" }}>
                      {take.label}
                    </span>
                  </div>

                  {!isHead && (
                    <div className="wb-row" style={{ gap: 6 }}>
                      <McStoneButton
                        size="sm"
                        variant={isComparing ? "gold" : "stone"}
                        label={isComparing ? "退出 A/B 对比" : "同帧 A/B 对比"}
                        onClick={() => onCompareTake(isComparing ? null : take)}
                      />
                      <McStoneButton
                        size="sm"
                        variant="emerald"
                        label="恢复为新版"
                        onClick={() => onRestoreTake(take.takeNumber)}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </PixelCardFrame>
    </div>
  );
};
