import React, { useState } from "react";
import {
  McStoneButton,
  PixelBadge,
  PixelIcon,
  PixelInput,
  SegmentedControl,
  VOXEL_VIDEO_CATALOG,
  type StoryboardSceneSpec,
  type StoryboardSceneType,
  type VideoCatalogEntry,
} from "../lib";

export interface SceneOutlinerPaneProps {
  projectTitle: string;
  scenes: StoryboardSceneSpec[];
  activeSceneIndex: number;
  fps: number;
  onChangeProjectTitle: (title: string) => void;
  onSelectScene: (index: number) => void;
  onInsertScene: (entry: VideoCatalogEntry, afterIndex: number) => void;
  onDuplicateScene: (index: number) => void;
  onMoveScene: (index: number, direction: -1 | 1) => void;
  onDeleteScene: (index: number) => void;
}

const CATEGORY_LABELS: Record<VideoCatalogEntry["category"], string> = {
  explainer: "科普/商业",
  agent: "Agent实操",
  benchmark: "3D/横评",
  creator: "开场/纠偏",
};

export const SceneOutlinerPane: React.FC<SceneOutlinerPaneProps> = ({
  projectTitle,
  scenes,
  activeSceneIndex,
  fps,
  onChangeProjectTitle,
  onSelectScene,
  onInsertScene,
  onDuplicateScene,
  onMoveScene,
  onDeleteScene,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [catFilter, setCatFilter] = useState<"all" | VideoCatalogEntry["category"]>("all");

  const filteredCatalog = VOXEL_VIDEO_CATALOG.filter(
    (c) => catFilter === "all" || c.category === catFilter
  );

  return (
    <aside
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "#0C1518",
        borderRight: "3px solid #22363B",
        overflow: "hidden",
      }}
    >
      {/* Project Title Box */}
      <div
        style={{
          padding: "10px 12px",
          borderBottom: "2px solid #1E3136",
          display: "flex",
          flexDirection: "column",
          gap: 6,
          background: "#101C20",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 11, fontWeight: 900, color: "#FFD54F", fontFamily: "var(--mc-font-mono)" }}>
            工程标题 · 共 {scenes.length} 幕
          </span>
          <McStoneButton
            size="sm"
            variant={pickerOpen ? "gold" : "emerald"}
            label={pickerOpen ? "返回列表" : "+ 插入分镜"}
            onClick={() => setPickerOpen((v) => !v)}
          />
        </div>
        <PixelInput
          value={projectTitle}
          placeholder="输入视频工程标题..."
          onChange={(e) => onChangeProjectTitle(e.target.value)}
        />
      </div>

      {/* Mode A: 21-Archetype Picker Drawer */}
      {pickerOpen ? (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            padding: 10,
            overflowY: "auto",
          }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 900, color: "#6BFFEC" }}>
            选择要插入到第 {activeSceneIndex + 1} 幕后的情景母版：
          </div>
          <SegmentedControl<"all" | VideoCatalogEntry["category"]>
            size="sm"
            value={catFilter}
            onChange={setCatFilter}
            options={[
              { value: "all", label: "全部" },
              { value: "explainer", label: "科普" },
              { value: "agent", label: "实操" },
              { value: "benchmark", label: "3D图" },
              { value: "creator", label: "包装" },
            ]}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {filteredCatalog.map((entry) => (
              <button
                key={entry.type}
                type="button"
                onClick={() => {
                  onInsertScene(entry, activeSceneIndex);
                  setPickerOpen(false);
                }}
                style={{
                  textAlign: "left",
                  padding: "8px 10px",
                  background: "#132227",
                  border: "2px solid #2A434A",
                  color: "#F4F9F7",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
                  <strong style={{ fontSize: 12.5, color: "#FFD54F" }}>{entry.title}</strong>
                  <span
                    style={{
                      fontSize: 10,
                      padding: "1px 5px",
                      background: "#1D3338",
                      color: "#6BFFEC",
                      fontFamily: "var(--mc-font-mono)",
                    }}
                  >
                    {CATEGORY_LABELS[entry.category]}
                  </span>
                </div>
                <span style={{ fontSize: 11, color: "#9AB5B3", lineHeight: 1.35 }}>
                  {entry.narrativeIntent}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* Mode B: Ordered Scene Storyboard Bin */
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: 10,
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          {scenes.map((sc, idx) => {
            const isSelected = idx === activeSceneIndex;
            const catalogMeta = VOXEL_VIDEO_CATALOG.find(
              (c) => c.type === (sc.type as StoryboardSceneType)
            );
            const durSec = (Math.max(1, sc.durationFrames) / Math.max(1, fps)).toFixed(1);

            return (
              <div
                key={sc.id}
                onClick={() => onSelectScene(idx)}
                style={{
                  padding: "9px 10px",
                  background: isSelected ? "rgba(78, 232, 155, 0.14)" : "#111D21",
                  border: `2px solid ${isSelected ? "#FFD54F" : "#243A40"}`,
                  boxShadow: isSelected ? "inset 0 0 0 1px rgba(255,213,79,0.4)" : undefined,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  gap: 5,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                    <span
                      style={{
                        padding: "1px 6px",
                        background: isSelected ? "#FFD54F" : "#1D3136",
                        color: isSelected ? "#0A1011" : "#6BFFEC",
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: 11,
                        fontWeight: 900,
                      }}
                    >
                      0{idx + 1}
                    </span>
                    <strong
                      style={{
                        fontSize: 12.5,
                        color: "#F4F9F7",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {sc.label || catalogMeta?.title || sc.type}
                    </strong>
                  </div>
                  <span
                    style={{
                      fontSize: 10.5,
                      color: "#9AB5B3",
                      fontFamily: "var(--mc-font-mono)",
                      flexShrink: 0,
                    }}
                  >
                    {durSec}s
                  </span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <PixelBadge variant="info" size="sm" marquee={false}>
                    {sc.type}
                  </PixelBadge>
                  <div
                    style={{ display: "flex", gap: 4 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      title="上移分镜"
                      disabled={idx === 0}
                      onClick={() => onMoveScene(idx, -1)}
                      style={{
                        background: "#18282D",
                        border: "1px solid #2E4A52",
                        color: idx === 0 ? "#445E63" : "#D5EAE8",
                        fontSize: 11,
                        padding: "1px 6px",
                        cursor: idx === 0 ? "default" : "pointer",
                      }}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      title="下移分镜"
                      disabled={idx === scenes.length - 1}
                      onClick={() => onMoveScene(idx, 1)}
                      style={{
                        background: "#18282D",
                        border: "1px solid #2E4A52",
                        color: idx === scenes.length - 1 ? "#445E63" : "#D5EAE8",
                        fontSize: 11,
                        padding: "1px 6px",
                        cursor: idx === scenes.length - 1 ? "default" : "pointer",
                      }}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      title="复制此幕"
                      onClick={() => onDuplicateScene(idx)}
                      style={{
                        background: "#18282D",
                        border: "1px solid #2E4A52",
                        color: "#6BFFEC",
                        fontSize: 11,
                        padding: "1px 6px",
                        cursor: "pointer",
                      }}
                    >
                      ⧉
                    </button>
                    <button
                      type="button"
                      title="删除此幕"
                      disabled={scenes.length <= 1}
                      onClick={() => onDeleteScene(idx)}
                      style={{
                        background: "#261618",
                        border: "1px solid #612E32",
                        color: scenes.length <= 1 ? "#5C3A3D" : "#FF8A80",
                        fontSize: 11,
                        padding: "1px 6px",
                        cursor: scenes.length <= 1 ? "default" : "pointer",
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {sc.voiceover && (
                  <div
                    style={{
                      fontSize: 11,
                      color: "#8DB0AE",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <PixelIcon name="vid_microphone" size={11} />
                    <span>{sc.voiceover}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
};
