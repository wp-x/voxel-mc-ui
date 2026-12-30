import React, { useEffect, useMemo, useState } from "react";
import {
  McStoneButton,
  PixelBadge,
  PixelIcon,
  PixelInput,
  PixelSlider,
  SegmentedControl,
  VOXEL_VIDEO_CATALOG,
  formatStagePinsRepairBrief,
  formatTakeBadge,
  renderStagePinSheetCanvas,
  summarizeDirectorPatch,
  validateStoryboard,
  type CameraRigOffset,
  type CameraRigPreset,
  type DirectorPatchSpec,
  type MorphHammerKind,
  type StagePinIssue,
  type StoryboardSceneSpec,
  type StoryboardSceneType,
  type TakeLedger,
  type TakeSnapshot,
  type VoxelVideoStoryboard,
} from "../lib";

export interface SceneInspectorPaneProps {
  storyboard: VoxelVideoStoryboard;
  effectiveScene: StoryboardSceneSpec;
  sceneIndex: number;
  patch: DirectorPatchSpec;
  ledger: TakeLedger;
  pins: StagePinIssue[];
  compareTake: TakeSnapshot | null;
  fps: number;
  studioOnline: boolean;
  synthesizingTts: boolean;
  onUpdateSceneSpec: (nextScene: StoryboardSceneSpec, summary: string) => void;
  onReplaceFullStoryboard: (nextStoryboard: VoxelVideoStoryboard, summary: string) => void;
  onNudgeRig: (sceneId: string, delta: Partial<CameraRigOffset>) => void;
  onToggleLoupe: (sceneId: string, label?: string) => void;
  onInjectOrRemoveCursor: (sceneId: string, enable: boolean) => void;
  onResetScenePatch: (sceneId: string) => void;
  onResetAllPatch: () => void;
  onTriggerTtsSync: () => void;
  onSeek: (frame: number) => void;
  onDeletePin: (pinId: string) => void;
  onCompareTake: (take: TakeSnapshot | null) => void;
  onRestoreTake: (takeNumber: number) => void;
  onNotify: (title: string, subtitle?: string) => void;
}

const CAMERA_PRESETS: CameraRigPreset[] = [
  "static",
  "slow-push",
  "pull-reveal",
  "perspective-glide",
  "cinematic-pan",
  "dolly-down",
  "impact-punch",
  "pan-right",
];

const HAMMER_KINDS: MorphHammerKind[] = [
  "skill-rack",
  "emerald-patch",
  "energy-bar",
  "voxel-bricks",
  "gear-core",
  "dossier-seal",
  "crown-emblem",
];

const FIELD_LABELS: Record<string, string> = {
  title: "主标题",
  subtitle: "副标题",
  eyebrow: "顶部眉题",
  badge: "角标文案",
  promptText: "输入提示词",
  statusAfterSend: "发送后状态",
  command: "终端命令",
  windowTitle: "窗口标题",
  replacementLine: "修复替换代码",
  passBadge: "测试通过徽标",
  verdictBadge: "结论印章/徽标",
  verdictDetail: "结论补充说明",
  verdictStamp: "卷宗盖章文案",
  coreThesis: "核心拆解结论",
  coreTitle: "飞轮中心名",
  coreMetric: "飞轮核心指标",
  loopBadge: "闭环总结标签",
  xAxisLabel: "横轴指标名",
  yAxisLabel: "纵轴指标名",
  unit: "数值单位",
  footnote: "底部数据注释",
  hubLabel: "中枢核心名",
  caseCode: "卷宗编号",
  slashCommand: "斜杠指令",
  targetFile: "目标文件名",
};

/**
 * Schema-free recursive visual prop editor for any of the 21 VoxelMC scene archetypes!
 * Allows live editing of top-level strings/numbers/booleans AND array cards (`bars`, `stages`,
 * `layers`, `clues`, `nodes`, `points`, `codeLines`, `entries`, `contextChips`, `milestones`).
 */
const DynamicScenePropsEditor: React.FC<{
  propsObj: Record<string, unknown>;
  onChangeProps: (nextProps: Record<string, unknown>, fieldName: string) => void;
}> = ({ propsObj, onChangeProps }) => {
  const entries = Object.entries(propsObj);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {entries.map(([key, val]) => {
        const label = FIELD_LABELS[key] ? `${FIELD_LABELS[key]} (${key})` : key;

        if (typeof val === "string") {
          return (
            <div key={key} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <label style={{ fontSize: 11, fontWeight: 800, color: "#9AB5B3", fontFamily: "var(--mc-font-mono)" }}>
                {label}
              </label>
              <PixelInput
                value={val}
                onChange={(e) =>
                  onChangeProps({ ...propsObj, [key]: e.target.value }, key)
                }
              />
            </div>
          );
        }

        if (typeof val === "number") {
          return (
            <div key={key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <label style={{ fontSize: 11, fontWeight: 800, color: "#9AB5B3", fontFamily: "var(--mc-font-mono)" }}>
                {label}
              </label>
              <input
                type="number"
                value={val}
                onChange={(e) => {
                  const num = Number(e.target.value);
                  if (Number.isFinite(num)) {
                    onChangeProps({ ...propsObj, [key]: num }, key);
                  }
                }}
                style={{
                  width: 96,
                  padding: "4px 8px",
                  background: "#091113",
                  border: "2px solid #2A434A",
                  color: "#FFD54F",
                  fontFamily: "var(--mc-font-mono)",
                  fontWeight: 800,
                }}
              />
            </div>
          );
        }

        if (typeof val === "boolean") {
          return (
            <div key={key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#9AB5B3", fontFamily: "var(--mc-font-mono)" }}>
                {label}
              </span>
              <McStoneButton
                size="sm"
                variant={val ? "emerald" : "stone"}
                label={val ? "开启" : "关闭"}
                onClick={() => onChangeProps({ ...propsObj, [key]: !val }, key)}
              />
            </div>
          );
        }

        if (Array.isArray(val) && val.length > 0 && typeof val[0] === "string") {
          return (
            <div key={key} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <label style={{ fontSize: 11, fontWeight: 800, color: "#9AB5B3", fontFamily: "var(--mc-font-mono)" }}>
                {label}（逗号分隔）
              </label>
              <PixelInput
                value={(val as string[]).join(", ")}
                onChange={(e) =>
                  onChangeProps(
                    {
                      ...propsObj,
                      [key]: e.target.value.split(",").map((s) => s.trim()),
                    },
                    key
                  )
                }
              />
            </div>
          );
        }

        if (Array.isArray(val) && val.length > 0 && typeof val[0] === "object" && val[0] !== null) {
          const items = val as Array<Record<string, unknown>>;
          return (
            <div
              key={key}
              style={{
                padding: 8,
                background: "#0A1215",
                border: "2px solid #22383E",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: 11.5, color: "#FFD54F", fontFamily: "var(--mc-font-mono)" }}>
                  列表：{label} ({items.length})
                </strong>
                <button
                  type="button"
                  onClick={() => {
                    const template = JSON.parse(JSON.stringify(items[items.length - 1]));
                    if ("id" in template) template.id = `item-${Date.now().toString(36).slice(-4)}`;
                    onChangeProps({ ...propsObj, [key]: [...items, template] }, key);
                  }}
                  style={{
                    background: "#172E2A",
                    border: "1px solid #4EE89B",
                    color: "#4EE89B",
                    fontSize: 11,
                    fontWeight: 900,
                    padding: "2px 7px",
                    cursor: "pointer",
                  }}
                >
                  + 新增项
                </button>
              </div>

              {items.map((item, idx) => (
                <div
                  key={String(item.id ?? idx)}
                  style={{
                    padding: 7,
                    background: "#101C20",
                    border: "1px solid #274047",
                    display: "flex",
                    flexDirection: "column",
                    gap: 5,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 10.5, fontWeight: 900, color: "#6BFFEC", fontFamily: "var(--mc-font-mono)" }}>
                      #{idx + 1}
                    </span>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextArr = items.filter((_, i) => i !== idx);
                          onChangeProps({ ...propsObj, [key]: nextArr }, key);
                        }}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#FF8A80",
                          fontSize: 11,
                          cursor: "pointer",
                        }}
                      >
                        删除
                      </button>
                    )}
                  </div>

                  {Object.entries(item).map(([subK, subV]) => {
                    if (subK === "id") return null;
                    if (typeof subV === "string") {
                      return (
                        <div key={subK} style={{ display: "grid", gridTemplateColumns: "74px 1fr", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: 10.5, color: "#8CA8A6", fontFamily: "var(--mc-font-mono)", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {subK}
                          </span>
                          <input
                            type="text"
                            value={subV}
                            onChange={(e) => {
                              const nextArr = items.map((it, i) =>
                                i === idx ? { ...it, [subK]: e.target.value } : it
                              );
                              onChangeProps({ ...propsObj, [key]: nextArr }, `${key}[${idx}].${subK}`);
                            }}
                            style={{
                              width: "100%",
                              padding: "4px 6px",
                              background: "#080F12",
                              border: "1px solid #2A434A",
                              color: "#F4F9F7",
                              fontSize: 12,
                            }}
                          />
                        </div>
                      );
                    }
                    if (typeof subV === "number") {
                      return (
                        <div key={subK} style={{ display: "grid", gridTemplateColumns: "74px 1fr", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: 10.5, color: "#8CA8A6", fontFamily: "var(--mc-font-mono)" }}>
                            {subK}
                          </span>
                          <input
                            type="number"
                            value={subV}
                            onChange={(e) => {
                              const num = Number(e.target.value);
                              if (!Number.isFinite(num)) return;
                              const nextArr = items.map((it, i) =>
                                i === idx ? { ...it, [subK]: num } : it
                              );
                              onChangeProps({ ...propsObj, [key]: nextArr }, `${key}[${idx}].${subK}`);
                            }}
                            style={{
                              width: "100%",
                              padding: "4px 6px",
                              background: "#080F12",
                              border: "1px solid #2A434A",
                              color: "#FFD54F",
                              fontFamily: "var(--mc-font-mono)",
                              fontSize: 12,
                            }}
                          />
                        </div>
                      );
                    }
                    return null;
                  })}
                </div>
              ))}
            </div>
          );
        }

        return null;
      })}
    </div>
  );
};

export const SceneInspectorPane: React.FC<SceneInspectorPaneProps> = ({
  storyboard,
  effectiveScene,
  sceneIndex,
  patch,
  ledger,
  pins,
  compareTake,
  fps,
  studioOnline,
  synthesizingTts,
  onUpdateSceneSpec,
  onReplaceFullStoryboard,
  onNudgeRig,
  onToggleLoupe,
  onInjectOrRemoveCursor,
  onResetScenePatch,
  onResetAllPatch,
  onTriggerTtsSync,
  onSeek,
  onDeletePin,
  onCompareTake,
  onRestoreTake,
  onNotify,
}) => {
  const [tab, setTab] = useState<"props" | "rig" | "json" | "pins">("props");
  const [jsonScope, setJsonScope] = useState<"scene" | "full">("scene");
  const [jsonDraft, setJsonDraft] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);

  const headTake = ledger.takes[ledger.takes.length - 1];
  const sceneOv = patch.sceneOverrides[effectiveScene.id];
  const rig = sceneOv?.rigOffset ?? {};
  const loupeOn = Boolean(sceneOv?.focusLoupe?.enabled);
  const hasCustomCursor = Boolean(sceneOv?.customCursor);
  const patchSummary = useMemo(
    () => summarizeDirectorPatch(storyboard, patch),
    [storyboard, patch]
  );

  useEffect(() => {
    setJsonError(null);
    if (jsonScope === "scene") {
      setJsonDraft(JSON.stringify(effectiveScene, null, 2));
    } else {
      setJsonDraft(JSON.stringify(storyboard, null, 2));
    }
  }, [jsonScope, effectiveScene, storyboard, tab]);

  const voiceCharCount = Array.from(effectiveScene.voiceover ?? "").length;

  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonDraft);
      if (jsonScope === "scene") {
        if (!parsed.id || !parsed.type || !parsed.props) {
          throw new Error("分镜 JSON 需包含 id、type 与 props 字段");
        }
        onUpdateSceneSpec(parsed as StoryboardSceneSpec, `JSON 源码编辑分镜 [${parsed.id}]`);
      } else {
        const issues = validateStoryboard(parsed as VoxelVideoStoryboard);
        const fatal = issues.find((i) => i.level === "error");
        if (fatal) throw new Error(fatal.message);
        onReplaceFullStoryboard(parsed as VoxelVideoStoryboard, "应用全片 Storyboard JSON 修改");
      }
      setJsonError(null);
      onNotify("已实时应用 JSON 更改", "画面与版本快照栈已同步更新");
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCopyRepairMarkdown = async () => {
    if (pins.length === 0) {
      onNotify("暂无帧钉批注", "请切到舞台顶部「帧钉批注」模式框选或点击问题区域");
      return;
    }
    const md = formatStagePinsRepairBrief(pins, storyboard.title);
    try {
      await navigator.clipboard.writeText(md);
    } catch {
      // ignore
    }
    onNotify(`已复制 ${pins.length} 条 AI 语义返修工单`, "直接粘贴给 Claude / Codex / Cursor 即可");
  };

  const handleCopyPinSheet = async () => {
    if (pins.length === 0) {
      onNotify("暂无帧钉批注", "请先在画面添加批注");
      return;
    }
    const canvas = renderStagePinSheetCanvas(pins, {
      projectTitle: storyboard.title,
      aspectRatio: storyboard.aspectRatio,
    });
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (!blob) return;
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        onNotify("已复制批注审片拼图 (PNG) 到剪贴板");
        return;
      } catch {
        // fallback download
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${storyboard.id}-pins.png`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("已下载批注审片拼图 (PNG)");
  };

  return (
    <aside
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "#0C1518",
        borderLeft: "3px solid #22363B",
        overflow: "hidden",
      }}
    >
      {/* Inspector Tab Switcher */}
      <div
        style={{
          padding: "9px 10px",
          background: "#101C20",
          borderBottom: "2px solid #1E3136",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 6,
        }}
      >
        <SegmentedControl<"props" | "rig" | "json" | "pins">
          size="sm"
          accent="gold"
          value={tab}
          onChange={setTab}
          options={[
            { value: "props", label: "文案/内容" },
            { value: "rig", label: "运镜/指针" },
            { value: "json", label: "JSON源码" },
            { value: "pins", label: `批注/版本(${pins.length})` },
          ]}
        />
      </div>

      {/* Scrollable Inspector Body */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: 12,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {/* TAB 1: Copy, Voiceover & Dynamic Props Editor */}
        {tab === "props" && (
          <>
            <div
              style={{
                padding: 10,
                background: "#111E22",
                border: "2px solid #284249",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: 12, color: "#FFD54F" }}>
                  第 0{sceneIndex + 1} 幕 · 基础与口播台词
                </strong>
                <PixelBadge variant="info" size="sm" marquee={false}>
                  {effectiveScene.id}
                </PixelBadge>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <label style={{ fontSize: 11, color: "#9AB5B3", fontWeight: 800 }}>分镜短标题 (label)</label>
                <PixelInput
                  value={effectiveScene.label ?? ""}
                  onChange={(e) =>
                    onUpdateSceneSpec(
                      { ...effectiveScene, label: e.target.value },
                      `修改分镜标题 [${effectiveScene.id}]`
                    )
                  }
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <label style={{ fontSize: 11, color: "#9AB5B3", fontWeight: 800 }}>
                  切换情景母版 (21 种)
                </label>
                <select
                  value={effectiveScene.type}
                  onChange={(e) => {
                    const nextType = e.target.value as StoryboardSceneType;
                    const entry = VOXEL_VIDEO_CATALOG.find((c) => c.type === nextType);
                    if (!entry) return;
                    onUpdateSceneSpec(
                      {
                        ...effectiveScene,
                        type: nextType,
                        props: JSON.parse(JSON.stringify(entry.defaultProps)),
                      },
                      `切换分镜 [${effectiveScene.id}] 母版为 ${nextType}`
                    );
                  }}
                  style={{
                    padding: "6px 8px",
                    background: "#081012",
                    border: "2px solid #2C464E",
                    color: "#6BFFEC",
                    fontWeight: 800,
                    fontFamily: "var(--mc-font-mono)",
                  }}
                >
                  {VOXEL_VIDEO_CATALOG.map((c) => (
                    <option key={c.type} value={c.type}>
                      {c.title} ({c.type})
                    </option>
                  ))}
                </select>
              </div>

              <PixelSlider
                label={`本幕时长 (${(effectiveScene.durationFrames / fps).toFixed(1)}s)`}
                min={Math.round(fps * 1.2)}
                max={Math.round(fps * 16)}
                step={1}
                value={effectiveScene.durationFrames}
                unit=" f"
                accent="emerald"
                onChange={(val) =>
                  onUpdateSceneSpec(
                    { ...effectiveScene, durationFrames: val },
                    `调整分镜 [${effectiveScene.id}] 时长=${val}f`
                  )
                }
              />

              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label style={{ fontSize: 11, color: "#FFD54F", fontWeight: 900 }}>
                    口播旁白与底部字幕 ({voiceCharCount} 字 · 推荐 22–38 字)
                  </label>
                </div>
                <textarea
                  rows={3}
                  value={effectiveScene.voiceover ?? ""}
                  placeholder="输入本幕口播词（实时同步画面底部字幕，可点下方一键配音自动锁帧）..."
                  onChange={(e) =>
                    onUpdateSceneSpec(
                      { ...effectiveScene, voiceover: e.target.value },
                      `修改分镜 [${effectiveScene.id}] 口播字幕`
                    )
                  }
                  style={{
                    width: "100%",
                    padding: 8,
                    background: "#080F12",
                    border: "2px solid #2C474F",
                    color: "#FFF8E1",
                    fontSize: 12.5,
                    lineHeight: 1.45,
                    resize: "vertical",
                  }}
                />
                <McStoneButton
                  size="sm"
                  variant="gold"
                  disabled={!studioOnline || synthesizingTts}
                  label={
                    synthesizingTts
                      ? "正在调用 IndexTTS2 合成配音并锁帧..."
                      : studioOnline
                        ? "🎙 一键合成全片 IndexTTS2 配音并自动对齐时长"
                        : "🎙 实时配音需运行 pnpm studio 连接本机服务"
                  }
                  onClick={onTriggerTtsSync}
                />
              </div>
            </div>

            {/* Dynamic Props Form for the Active Scene */}
            <div
              style={{
                padding: 10,
                background: "#111E22",
                border: "2px solid #284249",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <strong style={{ fontSize: 12, color: "#4EE89B" }}>
                画面元素与数据实时编辑（改字即变）
              </strong>
              <DynamicScenePropsEditor
                propsObj={effectiveScene.props as Record<string, unknown>}
                onChangeProps={(nextProps, fieldName) =>
                  onUpdateSceneSpec(
                    {
                      ...effectiveScene,
                      props: nextProps as StoryboardSceneSpec["props"],
                    },
                    `修改 [${effectiveScene.id}] ${fieldName}`
                  )
                }
              />
            </div>
          </>
        )}

        {/* TAB 2: 3D Camera Rig, Visual Hammer, Spotlight Loupe & Cursor Choreography */}
        {tab === "rig" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div
              style={{
                padding: 10,
                background: "#111E22",
                border: "2px solid #284249",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <strong style={{ fontSize: 12, color: "#FFD54F" }}>运镜预设与视觉锤交接</strong>
              <label style={{ fontSize: 11, color: "#9AB5B3" }}>本幕运镜预设 (camera)</label>
              <select
                value={effectiveScene.camera ?? "static"}
                onChange={(e) =>
                  onUpdateSceneSpec(
                    { ...effectiveScene, camera: e.target.value as CameraRigPreset },
                    `切换 [${effectiveScene.id}] 运镜为 ${e.target.value}`
                  )
                }
                style={{
                  padding: "6px 8px",
                  background: "#081012",
                  border: "2px solid #2C464E",
                  color: "#F4F9F7",
                  fontFamily: "var(--mc-font-mono)",
                }}
              >
                {CAMERA_PRESETS.map((cp) => (
                  <option key={cp} value={cp}>
                    {cp}
                  </option>
                ))}
              </select>

              <label style={{ fontSize: 11, color: "#9AB5B3" }}>
                出场 AE 视觉锤 (morph-hammer 模式下生效)
              </label>
              <select
                value={effectiveScene.morphHammer?.kind ?? "crown-emblem"}
                onChange={(e) => {
                  const kind = e.target.value as MorphHammerKind;
                  onUpdateSceneSpec(
                    {
                      ...effectiveScene,
                      morphHammer: {
                        ...(effectiveScene.morphHammer ?? { label: "SCENE HANDOFF" }),
                        kind,
                      },
                    },
                    `切换 [${effectiveScene.id}] 视觉锤为 ${kind}`
                  );
                }}
                style={{
                  padding: "6px 8px",
                  background: "#081012",
                  border: "2px solid #2C464E",
                  color: "#FFD54F",
                  fontFamily: "var(--mc-font-mono)",
                }}
              >
                {HAMMER_KINDS.map((hk) => (
                  <option key={hk} value={hk}>
                    {hk}
                  </option>
                ))}
              </select>
            </div>

            <div
              style={{
                padding: 10,
                background: "#111E22",
                border: "2px solid #284249",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: 12, color: "#4EE89B" }}>非破坏性 3D 机位偏置 (Patch)</strong>
                <McStoneButton
                  size="sm"
                  variant="stone"
                  label="重置本幕偏置"
                  onClick={() => onResetScenePatch(effectiveScene.id)}
                />
              </div>

              <PixelSlider
                label="镜头缩放倍率"
                min={0.75}
                max={1.45}
                step={0.02}
                value={Number((rig.scale ?? 1).toFixed(2))}
                unit="×"
                accent="gold"
                onChange={(v) => onNudgeRig(effectiveScene.id, { scale: v })}
              />
              <PixelSlider
                label="3D 俯仰角 (Pitch X)"
                min={-24}
                max={24}
                step={1}
                value={rig.rotateX ?? 0}
                unit="°"
                accent="emerald"
                onChange={(v) => onNudgeRig(effectiveScene.id, { rotateX: v })}
              />
              <PixelSlider
                label="3D 偏航角 (Yaw Y)"
                min={-24}
                max={24}
                step={1}
                value={rig.rotateY ?? 0}
                unit="°"
                accent="amethyst"
                onChange={(v) => onNudgeRig(effectiveScene.id, { rotateY: v })}
              />
              <PixelSlider
                label="水平位移 X"
                min={-260}
                max={260}
                step={4}
                value={rig.x ?? 0}
                unit=" px"
                onChange={(v) => onNudgeRig(effectiveScene.id, { x: v })}
              />
              <PixelSlider
                label="垂直位移 Y"
                min={-220}
                max={220}
                step={4}
                value={rig.y ?? 0}
                unit=" px"
                onChange={(v) => onNudgeRig(effectiveScene.id, { y: v })}
              />
            </div>

            <div
              style={{
                padding: 10,
                background: "#111E22",
                border: "2px solid #284249",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <strong style={{ fontSize: 12, color: "#C59BFF" }}>
                导演指针与局部聚光镜（可在舞台直拖）
              </strong>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <McStoneButton
                  size="sm"
                  variant={loupeOn ? "gold" : "stone"}
                  label={loupeOn ? "✦ 局部聚光镜：开" : "✦ 开启局部聚光镜"}
                  onClick={() => onToggleLoupe(effectiveScene.id, effectiveScene.label)}
                />
                <McStoneButton
                  size="sm"
                  variant={hasCustomCursor ? "amethyst" : "emerald"}
                  label={hasCustomCursor ? "移除自定义指针" : "+ 注入可拖拽导演指针"}
                  onClick={() => onInjectOrRemoveCursor(effectiveScene.id, !hasCustomCursor)}
                />
              </div>
              {loupeOn && (
                <PixelInput
                  value={sceneOv?.focusLoupe?.label ?? ""}
                  placeholder="聚光放大镜说明标题..."
                  onChange={(e) => onToggleLoupe(effectiveScene.id, e.target.value)}
                />
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Live JSON Source Editor */}
        {tab === "json" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, height: "100%" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <SegmentedControl<"scene" | "full">
                size="sm"
                value={jsonScope}
                onChange={setJsonScope}
                options={[
                  { value: "scene", label: "当前分镜 JSON" },
                  { value: "full", label: "全片工程 JSON" },
                ]}
              />
              <McStoneButton
                size="sm"
                variant="emerald"
                label="应用修改"
                onClick={handleApplyJson}
              />
            </div>
            {jsonError && (
              <div style={{ padding: 8, background: "#2B1416", border: "2px solid #EF5350", color: "#FF8A80", fontSize: 11.5 }}>
                JSON 校验错误：{jsonError}
              </div>
            )}
            <textarea
              value={jsonDraft}
              onChange={(e) => setJsonDraft(e.target.value)}
              spellCheck={false}
              style={{
                flex: 1,
                minHeight: 360,
                width: "100%",
                padding: 10,
                background: "#070D0F",
                border: "2px solid #253C42",
                color: "#A8E6CF",
                fontFamily: "var(--mc-font-mono)",
                fontSize: 11.5,
                lineHeight: 1.45,
                resize: "vertical",
              }}
            />
          </div>
        )}

        {/* TAB 4: Semantic Stage-Pins & Take History */}
        {tab === "pins" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div
              style={{
                padding: 10,
                background: "#111E22",
                border: "2px solid #284249",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <strong style={{ fontSize: 12, color: "#FFD54F", display: "flex", alignItems: "center", gap: 6 }}>
                <PixelIcon name="vid_target_bullseye" size={14} />
                <span>语义帧钉批注与 AI 返修工单 ({pins.length})</span>
              </strong>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <McStoneButton
                  size="sm"
                  variant="emerald"
                  label="复制 AI 返修工单 (MD)"
                  onClick={handleCopyRepairMarkdown}
                />
                <McStoneButton
                  size="sm"
                  variant="gold"
                  label="复制审片拼图 (PNG)"
                  onClick={handleCopyPinSheet}
                />
              </div>
              {pins.length === 0 ? (
                <div style={{ fontSize: 11.5, color: "#8BA8A6", lineHeight: 1.5 }}>
                  切到画面上方「帧钉批注」模式拖框或单击，自动嗅探组件路径并生成返修工单。
                </div>
              ) : (
                pins.map((pin, i) => (
                  <div
                    key={pin.id}
                    style={{
                      padding: 8,
                      background: "#091215",
                      border: "1px solid #29434A",
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <button
                        type="button"
                        onClick={() => onSeek(pin.frame)}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#6BFFEC",
                          fontWeight: 900,
                          fontSize: 11.5,
                          cursor: "pointer",
                          padding: 0,
                        }}
                      >
                        #{i + 1} @ {pin.timecode} (F{pin.frame}) ↗
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePin(pin.id)}
                        style={{ background: "none", border: "none", color: "#FF8A80", fontSize: 11, cursor: "pointer" }}
                      >
                        删除
                      </button>
                    </div>
                    <span style={{ fontSize: 10.5, color: "#4EE89B", fontFamily: "var(--mc-font-mono)" }}>
                      {pin.semantic.breadcrumb}
                    </span>
                    <strong style={{ fontSize: 12, color: "#F4F9F7" }}>{pin.note}</strong>
                  </div>
                ))
              )}
            </div>

            <div
              style={{
                padding: 10,
                background: "#111E22",
                border: "2px solid #284249",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: 12, color: "#4EE89B" }}>
                  版本历史栈 ({ledger.takes.length})
                </strong>
                {patchSummary.length > 0 && (
                  <McStoneButton
                    size="sm"
                    variant="redstone"
                    label="清空手调 Patch"
                    onClick={onResetAllPatch}
                  />
                )}
              </div>

              {[...ledger.takes].reverse().map((take) => {
                const isHead = headTake?.takeNumber === take.takeNumber;
                const isComp = compareTake?.takeNumber === take.takeNumber;
                return (
                  <div
                    key={take.takeNumber}
                    style={{
                      padding: 8,
                      background: isHead ? "rgba(78,232,155,0.12)" : "#091215",
                      border: `1.5px solid ${isComp ? "#FFD54F" : isHead ? "#4EE89B" : "#243B41"}`,
                      display: "flex",
                      flexDirection: "column",
                      gap: 5,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: 11.5, fontFamily: "var(--mc-font-mono)", color: "#FFD54F" }}>
                        {formatTakeBadge(take.takeNumber)} · {take.takeHash.slice(0, 6)} {isHead ? "(当前)" : ""}
                      </strong>
                    </div>
                    <span style={{ fontSize: 11, color: "#B8D0CE" }}>{take.label}</span>
                    {!isHead && (
                      <div style={{ display: "flex", gap: 6 }}>
                        <McStoneButton
                          size="sm"
                          variant={isComp ? "gold" : "stone"}
                          label={isComp ? "退出 A/B" : "A/B 对比"}
                          onClick={() => onCompareTake(isComp ? null : take)}
                        />
                        <McStoneButton
                          size="sm"
                          variant="emerald"
                          label="恢复此版"
                          onClick={() => onRestoreTake(take.takeNumber)}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
