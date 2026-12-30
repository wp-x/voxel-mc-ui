import type { BiomeThemeId, BuiltInIconName, CustomIconName, VideoAudioCue } from "../core";
import type { ChapterBumperProps } from "./creator/ChapterBumper";
import type { ConceptReframeCardProps } from "./creator/ConceptReframeCard";
import type { PresenterMood } from "./creator/PresenterFrame";
import type { AgentComposerSceneProps } from "./agent/AgentComposerScene";
import type { AgentThinkingBeatProps } from "./agent/AgentThinkingBeat";
import type { ApprovalGateSceneProps } from "./agent/ApprovalGateScene";
import type { ArenaDuelSceneProps } from "./agent/ArenaDuelScene";
import type { BeforeAfterWipeSceneProps } from "./agent/BeforeAfterWipeScene";
import type { CodeEditorSceneProps } from "./agent/CodeEditorScene";
import type { DiffToOutcomeSceneProps } from "./agent/DiffToOutcomeScene";
import type { MeasuredBarsSceneProps } from "./agent/MeasuredBarsScene";
import type { Voxel3DChartSceneProps } from "./agent/Voxel3DChartScene";
import type { SubagentChorusSceneProps } from "./agent/SubagentChorusScene";
import type { TerminalSessionSceneProps } from "./agent/TerminalSessionScene";
import type { ToolCircuitTraceProps } from "./agent/ToolCircuitTrace";
import type { WorkspaceSimulationSceneProps } from "./agent/WorkspaceSimulationScene";
import type { AnatomyCutawaySceneProps } from "./explainer/AnatomyCutawayScene";
import type { CausalFlywheelSceneProps } from "./explainer/CausalFlywheelScene";
import type { EvidenceDossierSceneProps } from "./explainer/EvidenceDossierScene";
import type { FunnelFlowSceneProps } from "./explainer/FunnelFlowScene";
import type { MatrixQuadrantSceneProps } from "./explainer/MatrixQuadrantScene";
import type { TimelineChronicleSceneProps } from "./explainer/TimelineChronicleScene";
import type { MorphHammerSpec } from "./stage/MorphHammerStage";
import type { CameraRigPreset } from "./stage/VideoCameraRig";
import type { SceneTransitionKind } from "./stage/SceneSequence";
import type { VideoAspectRatio } from "./types";
import { extractCursorKinematicCues, governAudioCueDensity } from "./director/kinematics";
import { applyDirectorPatch, type DirectorPatchSpec } from "./director/patchProtocol";

export type StoryboardSceneType =
  | "chapter-bumper"
  | "concept-reframe"
  | "workspace-simulation"
  | "terminal-session"
  | "code-editor"
  | "agent-composer"
  | "agent-thinking"
  | "tool-circuit"
  | "approval-gate"
  | "subagent-chorus"
  | "diff-to-outcome"
  | "arena-duel"
  | "measured-bars"
  | "voxel-3d-chart"
  | "before-after-wipe"
  | "anatomy-cutaway"
  | "funnel-flow"
  | "timeline-chronicle"
  | "evidence-dossier"
  | "causal-flywheel"
  | "matrix-quadrant";

export type StoryboardScenePropsMap = {
  "chapter-bumper": ChapterBumperProps;
  "concept-reframe": ConceptReframeCardProps;
  "workspace-simulation": WorkspaceSimulationSceneProps;
  "terminal-session": TerminalSessionSceneProps;
  "code-editor": CodeEditorSceneProps;
  "agent-composer": AgentComposerSceneProps;
  "agent-thinking": AgentThinkingBeatProps;
  "tool-circuit": ToolCircuitTraceProps;
  "approval-gate": ApprovalGateSceneProps;
  "subagent-chorus": SubagentChorusSceneProps;
  "diff-to-outcome": DiffToOutcomeSceneProps;
  "arena-duel": ArenaDuelSceneProps;
  "measured-bars": MeasuredBarsSceneProps;
  "voxel-3d-chart": Voxel3DChartSceneProps;
  "before-after-wipe": BeforeAfterWipeSceneProps;
  "anatomy-cutaway": AnatomyCutawaySceneProps;
  "funnel-flow": FunnelFlowSceneProps;
  "timeline-chronicle": TimelineChronicleSceneProps;
  "evidence-dossier": EvidenceDossierSceneProps;
  "causal-flywheel": CausalFlywheelSceneProps;
  "matrix-quadrant": MatrixQuadrantSceneProps;
};

export interface StoryboardSceneSpec<T extends StoryboardSceneType = StoryboardSceneType> {
  id: string;
  type: T;
  label?: string;
  durationFrames: number;
  transition?: SceneTransitionKind;
  transitionFrames?: number;
  /** Outgoing physical Visual-Hammer handoff spec when using `cameraMode: "morph-hammer"`. */
  morphHammer?: MorphHammerSpec;
  camera?: CameraRigPreset;
  /** Optional local frame indices where the camera emits a crisp micro impact shake. */
  cameraShakeFrames?: number[];
  presenterMood?: PresenterMood;
  /** Optional spoken voiceover line for reference subtitle rendering inside the bottom safe zone. */
  voiceover?: string;
  props: Omit<StoryboardScenePropsMap[T], "frame" | "fps" | "staticMode" | "className" | "style">;
}

export interface VoxelVideoStoryboard {
  id: string;
  title: string;
  description?: string;
  aspectRatio: VideoAspectRatio;
  theme: BiomeThemeId;
  fps: number;
  backdrop?: "voxel-grid" | "ambient" | "obsidian" | "blueprint";
  /**
   * "world-3d" (default): continuous one-take 3D world camera gliding across stations along floor highways.
   * "morph-hammer": shared visual-anchor morphing where physical voxel objects morph into the next scene.
   * "sequence": classic 2D scene sequencer with transition wipes.
   */
  cameraMode?: "world-3d" | "morph-hammer" | "sequence";
  /** Renders scene voiceover lines as a reference subtitle bar inside the reserved bottom safe zone. */
  showSubtitles?: boolean;
  /** Optional procedural stereo BGM & beat-synced soundtrack configuration. */
  audio?: {
    bgmStyle?: "tech-pulse" | "editorial-groove" | "arena-hype" | "minimal-focus" | "none";
    bpm?: number;
    bgmVolume?: number;
    uiVolume?: number;
    sfxVolume?: number;
  };
  watermark?: { label: string; icon?: CustomIconName };
  presenter?: {
    enabled: boolean;
    mode?: "avatar" | "footage";
    name: string;
    role: string;
    avatarIcon?: BuiltInIconName;
  };
  scenes: StoryboardSceneSpec[];
}

export interface VideoCatalogEntry {
  type: StoryboardSceneType;
  componentName: string;
  category: "creator" | "agent" | "benchmark" | "explainer";
  title: string;
  narrativeIntent: string;
  visualChange: string;
  antiPattern: string;
  defaultDurationSec: number;
  charBudgets: Record<string, number>;
  defaultProps: Record<string, unknown>;
}

export type VideoArchetypeCatalogEntry = VideoCatalogEntry;

export const VOXEL_VIDEO_CATALOG: VideoCatalogEntry[] = [
  {
    type: "chapter-bumper",
    componentName: "ChapterBumper",
    category: "creator",
    title: "四拍肩撞章节过场",
    narrativeIntent: "开启新章节或明确评测当前所在阶段",
    visualChange: "徽章居中登场 → 标题鎏金牌匾爆开肩撞挤压 → 章节轨道亮起",
    antiPattern: "不要在开场前 3 秒无信息量地拖长章节页",
    defaultDurationSec: 3,
    charBudgets: { title: 16, subtitle: 28, eyebrow: 20 },
    defaultProps: { chapterNumber: "01", title: "实测拆解", subtitle: "看 Agent 怎么真正干活" },
  },
  {
    type: "concept-reframe",
    componentName: "ConceptReframeCard",
    category: "creator",
    title: "认知纠错反转卡",
    narrativeIntent: "先破除大众误区，再抛出实测结论",
    visualChange: "旧认知卡出现 → 红石划叉抖动退场 → 绿宝石/鎏金真相卡带粒子砸入",
    antiPattern: "不要塞满长段解释，每张卡只留 1 句核心判断",
    defaultDurationSec: 4,
    charBudgets: { mythText: 24, truthText: 26 },
    defaultProps: { mythText: "AI 写代码只会盲猜", truthText: "先读[全局上下文]再动刀" },
  },
  {
    type: "agent-composer",
    componentName: "AgentComposerScene",
    category: "agent",
    title: "指令与物品槽注入",
    narrativeIntent: "还原向 Claude / Agent 喂文件、MCP、Skill 并按下执行的过程",
    visualChange: "上下文芯片依次卡入槽位 → 逐字敲入指令 → 像素指针飞向按钮点击派发",
    antiPattern: "不要整屏抄口播稿，Prompt 只写 1 句真指令",
    defaultDurationSec: 4.5,
    charBudgets: { promptText: 46, chipLabel: 20 },
    defaultProps: { agentName: "Claude Code", modelLabel: "Opus 4.6", promptText: "重构视频舞台并补齐竖屏安全区" },
  },
  {
    type: "agent-thinking",
    componentName: "AgentThinkingBeat",
    category: "agent",
    title: "深度思考蓄力拍",
    narrativeIntent: "在派发指令和调用工具之间留出高克制的推理呼吸拍",
    visualChange: "八角星环脉动 + 耗时/Token 跳数 + 3 条核心拆解思路牌依次锁定",
    antiPattern: "不要放花哨转圈 Loading，保持克制留白让结论更有分量",
    defaultDurationSec: 3,
    charBudgets: { modelLabel: 16, thoughtText: 16 },
    defaultProps: { modelLabel: "深度推理规划中", targetDurationSec: 3.2, targetTokens: 1480 },
  },
  {
    type: "tool-circuit",
    componentName: "ToolCircuitTrace",
    category: "agent",
    title: "红石工具链与自愈电路",
    narrativeIntent: "还原 Agent 读取文件、调 MCP、跑命令，甚至报错后自动重试修复",
    visualChange: "能量包沿红石电路冲向节点 → 绿宝石通关（或红石闪错 → 自动修复转绿）",
    antiPattern: "节点数控制在 3–5 个，避免信息过密",
    defaultDurationSec: 5,
    charBudgets: { tool: 16, target: 28, resultBadge: 12 },
    defaultProps: { title: "工具链与 MCP 调度", hubLabel: "Claude 主脑" },
  },
  {
    type: "approval-gate",
    componentName: "ApprovalGateScene",
    category: "agent",
    title: "人工审批门 / 全自动拨杆",
    narrativeIntent: "展示高风险命令行人工授权敲回车，或切换 Autopilot 巡航模式",
    visualChange: "深色终端展示危险命令 → 实体石键帽按下 ⏎ → 翡翠绿授权印章砸落",
    antiPattern: "命令只保留关键 1 行，禁止堆叠完整终端日志",
    defaultDurationSec: 3.5,
    charBudgets: { title: 16, command: 56 },
    defaultProps: { variant: "permission-card", title: "高风险命令等待确认" },
  },
  {
    type: "subagent-chorus",
    componentName: "SubagentChorusScene",
    category: "agent",
    title: "多 Agent 并行合成台",
    narrativeIntent: "表现 Swarm / Subagents 多工位同步开工并收拢为成品",
    visualChange: "主任务分裂为 4 个工位并行跑分段条打勾 → 向中心坍缩 → 鎏金成品卡爆发",
    antiPattern: "每个工位只写职责 + 一句动作，不超过 16 字",
    defaultDurationSec: 4.5,
    charBudgets: { masterTask: 20, role: 12, task: 16 },
    defaultProps: { masterTask: "并发完成 v4.0 升级" },
  },
  {
    type: "diff-to-outcome",
    componentName: "DiffToOutcomeScene",
    category: "agent",
    title: "Diff 瀑布收拢为结论",
    narrativeIntent: "让不看代码的观众一秒懂 Agent 改了多少、带来了什么结果",
    visualChange: "红绿 Diff 瀑布高速滚动 → 瞬间收拢为 3 张人话结论牌 + 248/248 PASS 跳数",
    antiPattern: "不要让观众停下来读 Diff，滚动只为表达改动体量",
    defaultDurationSec: 4.5,
    charBudgets: { filename: 32, summaryTitle: 10, summaryDetail: 20 },
    defaultProps: { filename: "src/lib/video/VideoStage.tsx" },
  },
  {
    type: "arena-duel",
    componentName: "ArenaDuelScene",
    category: "benchmark",
    title: "双模型同台竞技对决",
    narrativeIntent: "对比两个模型或工作流的耗时、Token 消耗与步骤完成度",
    visualChange: "16:9 左右（9:16 上下）同题竞速跑表 → 能量槽对比 → 胜者触发紫金跑马灯与结论横幅",
    antiPattern: "使用同一任务和同一 Token 上限刻度保证公平",
    defaultDurationSec: 4.5,
    charBudgets: { taskPrompt: 22, name: 16, verdictBanner: 22 },
    defaultProps: { taskPrompt: "从零生成带音效演示分镜" },
  },
  {
    type: "measured-bars",
    componentName: "MeasuredBarsScene",
    category: "benchmark",
    title: "同刻度实测柱状图",
    narrativeIntent: "量化展示多组测试成绩、延迟或成本差异",
    visualChange: "统一刻度基线 → 浮雕像素柱弹性生长 → 端点数字同步爬升并高亮冠军",
    antiPattern: "严禁截断 Y 轴/X 轴起点夸大差距，始终从 0 开始",
    defaultDurationSec: 4,
    charBudgets: { title: 18, subtitle: 28, label: 12 },
    defaultProps: { title: "端到端任务一次通过率", unit: "%" },
  },
  {
    type: "voxel-3d-chart",
    componentName: "Voxel3DChartScene",
    category: "benchmark",
    title: "真 3D 六面体素柱状图",
    narrativeIntent: "作为视觉锤高潮收尾：由上一幕体素方块放平为等轴地基，逐层向上长高为六面体素立体柱阵并伴随 3D 环绕运镜",
    visualChange: "平面体素块躺平为等轴 3D 蓝图底座 → 砖层逐格向上挤出长高 → 顶冠悬浮数字跳表 + 3D 轨道环绕扫视",
    antiPattern: "始终从 0 基线起长，柱数控制在 3–4 根，确保顶冠数值清晰无遮挡",
    defaultDurationSec: 4.5,
    charBudgets: { title: 18, subtitle: 28, label: 12 },
    defaultProps: { title: "一次交付可用率（3D 体素实测）", unit: "%" },
  },
  {
    type: "before-after-wipe",
    componentName: "BeforeAfterWipeScene",
    category: "benchmark",
    title: "扫描线前后对比擦除",
    narrativeIntent: "直观展示重构、加装 Skill 或流程升级前后的质变",
    visualChange: "金色像素激光线横扫（竖屏纵扫），将红石旧状态擦除为绿宝石新状态",
    antiPattern: "前后要点严格 1 对 1 对齐，不超过 3 条",
    defaultDurationSec: 3.8,
    charBudgets: { title: 18, beforeTitle: 14, afterTitle: 14, bullet: 16 },
    defaultProps: { title: "工作流改造前后对比" },
  },
  {
    type: "terminal-session",
    componentName: "TerminalSessionScene",
    category: "agent",
    title: "模拟终端 CLI 实操窗口",
    narrativeIntent: "剧本提到终端、CLI、claude 命令、读取文件、跑测试或报错堆栈时使用",
    visualChange: "黑曜石终端逐字敲入命令 → ⏎ RUN 闪烁 → 流式工具调用 + 红绿 inline diff + 绿条单测通关",
    antiPattern: "严禁把口播文案写进终端，只放真实短命令、路径与 UI 状态 token",
    defaultDurationSec: 4.3,
    charBudgets: { windowTitle: 32, command: 44 },
    defaultProps: { windowTitle: "zsh — ~/payment-service", command: 'claude "fix duplicate webhook charge"' },
  },
  {
    type: "workspace-simulation",
    componentName: "WorkspaceSimulationScene",
    category: "agent",
    title: "双窗口实景工作流对比",
    narrativeIntent: "对比「人肉复制粘贴 vs Agent 直改」或「写 500 字小作文 vs 插 Skill 芯片执行」",
    visualChange: "旧窗口模拟翻车（⌘C→⌘V 爆红错 / 字符暴涨 FAIL）→ 弹簧切换为新 IDE/Skill 工作区直接通关",
    antiPattern: "绝不用大段文字卡解释区别，直接把新旧软件界面画出来演一遍",
    defaultDurationSec: 4,
    charBudgets: { oldWindowTitle: 28, newWindowTitle: 32, slashCommand: 24 },
    defaultProps: { variant: "essay-vs-skill", targetFile: "src/auth/token.ts", slashCommand: "/review #109" },
  },
  {
    type: "code-editor",
    componentName: "CodeEditorScene",
    category: "agent",
    title: "模拟 IDE 自动巡航打补丁",
    narrativeIntent: "展示自动巡航模式、代码扫描定位 Bug、内联替换补丁并自动跑测试",
    visualChange: "顶栏开关切 ⚡ AUTOPILOT → 金色扫描线扫过代码 → 红线压缩替换为绿线补丁 → 底部测试条全绿",
    antiPattern: "代码行数控制在 6–8 行关键核心逻辑，保留大字号清晰可读",
    defaultDurationSec: 4.1,
    charBudgets: { windowTitle: 30, passBadge: 24 },
    defaultProps: { windowTitle: "Voxel IDE — webhook.ts", bugLineNo: 4 },
  },
  {
    type: "anatomy-cutaway",
    componentName: "AnatomyCutawayScene",
    category: "explainer",
    title: "3D 等轴体素爆炸分层解剖",
    narrativeIntent: "拆解芯片架构、系统分层、生物/机械构造或产品技术栈的内部结构与瓶颈定位",
    visualChange: "3–4 层等轴 3D 体素板沿 +Z 弹性分离 → 中央激光数据束贯通核心 → 右侧指标卡依次亮起并高亮瓶颈层",
    antiPattern: "分层数控制在 3–4 层，每层只写 1 句结构职责，禁止塞入大段教科书说明",
    defaultDurationSec: 4,
    charBudgets: { title: 24, subtitle: 34, coreThesis: 34 },
    defaultProps: {
      title: "GPU 推理四层架构解剖",
      subtitle: "拆透大模型吞吐为什么卡在显存墙",
      badge: "ANATOMY CUTAWAY",
      explodeStartFrame: 12,
    },
  },
  {
    type: "funnel-flow",
    componentName: "FunnelFlowScene",
    category: "explainer",
    title: "3D 浮雕体素阶梯损耗漏斗",
    narrativeIntent: "量化拆解能量效率、算力利用率、转化漏斗或成本逐级损耗的去向",
    visualChange: "宽窄递减的 3D 像素溜槽逐级亮起跳数 → 能量包向下灌注 → 右侧红石排气管标出损耗去向 → 底部鎏金定论爆发",
    antiPattern: "阶梯控制在 3–4 级，数值必须严格递减并标清每级核心损耗原因",
    defaultDurationSec: 3.8,
    charBudgets: { title: 24, subtitle: 34, verdictBadge: 18, verdictDetail: 30 },
    defaultProps: {
      title: "从理论峰值到真实有效吞吐",
      subtitle: "4 级算力损耗追踪",
      unit: "%",
    },
  },
  {
    type: "timeline-chronicle",
    componentName: "TimelineChronicleScene",
    category: "explainer",
    title: "3D 鎏金时代演进长轴",
    narrativeIntent: "讲述历史大事记、技术代际演进、品牌起伏或关键转折点复盘",
    visualChange: "金色红石彗星沿刻度长轴高速推进 → 依次点燃时代信标并弹出里程碑卡 → 关键转折年触发烟花高光与终局横幅",
    antiPattern: "里程碑控制在 3–4 个关键年份，仅标记 1 个核心 turningPoint 避免失焦",
    defaultDurationSec: 4,
    charBudgets: { title: 24, subtitle: 32, climaxBanner: 32 },
    defaultProps: {
      title: "顶级平台十三年演进长轴",
      eraBadge: "2012 — 2025",
    },
  },
  {
    type: "evidence-dossier",
    componentName: "EvidenceDossierScene",
    category: "explainer",
    title: "侦探卷宗与证据红线看板",
    narrativeIntent: "用于人物档案、商业调查、财经拆解、事实核查与多线索交叉佐证",
    visualChange: "左侧主体档案卡锁定 → 发光红线逐条拉直连向右侧证据卡 → 最终重锤物理盖下倾斜鉴定印章并触发震屏",
    antiPattern: "证据线索严格控制在 3 条内，结论印章不超过 8 字以保证盖章冲击力",
    defaultDurationSec: 4,
    charBudgets: { title: 24, caseCode: 16, verdictStamp: 12 },
    defaultProps: {
      caseCode: "CASE #204",
      title: "顶级平台商业卷宗档案",
      verdictStamp: "网络效应锁定",
      verdictTone: "emerald",
    },
  },
  {
    type: "causal-flywheel",
    componentName: "CausalFlywheelScene",
    category: "explainer",
    title: "正反馈因果飞轮引擎",
    narrativeIntent: "拆解商业模式护城河、增长飞轮、经济复利循环或系统正反馈闭环",
    visualChange: "4 个顺时针因果节点逐一点燃并沿导管泵送能量包 → 闭环刹那中央 12 齿像素飞轮高速加速并触发绿宝石过载",
    antiPattern: "固定 4 节点顺时针闭环，每节点标题不超过 10 字，确保因果箭头发力清晰",
    defaultDurationSec: 4,
    charBudgets: { title: 24, subtitle: 32, coreTitle: 10, loopBadge: 22 },
    defaultProps: {
      title: "平台复利增长飞轮闭环",
      coreTitle: "生态复利",
      coreMetric: "4.2×",
    },
  },
  {
    type: "matrix-quadrant",
    componentName: "MatrixQuadrantScene",
    category: "explainer",
    title: "2×2 战略坐标四象限棋盘",
    narrativeIntent: "对比行业竞争格局、技术路线选型、历史阵营定位或风险收益权衡",
    visualChange: "双轴蓝图坐标高速扫出 → 实体体素棋子错峰砸落坐标点 → 右上角胜出区亮起雷达锁定环与粒子定胜",
    antiPattern: "棋子控制在 4–5 个且坐标分散在 [12..88]，避免文字铭牌互相重叠",
    defaultDurationSec: 3.8,
    charBudgets: { title: 24, subtitle: 32, xAxisLabel: 16, yAxisLabel: 16, verdictBadge: 18 },
    defaultProps: {
      title: "技术与商业路线战略四象限",
      xAxisLabel: "执行效率",
      yAxisLabel: "长期壁垒",
    },
  },
];

/**
 * Automatically derives deterministic, frame-accurate VoxelMC audio cues from any storyboard,
 * including spatial stereo panning, velocity-coupled cursor foley, and non-destructive DirectorPatch overrides.
 */
export function extractStoryboardAudioCues(
  rawStoryboard: VoxelVideoStoryboard,
  patch?: DirectorPatchSpec | null
): VideoAudioCue[] {
  const storyboard = patch ? applyDirectorPatch(rawStoryboard, patch) : rawStoryboard;
  const cues: VideoAudioCue[] = [];
  const fps = storyboard.fps || 30;
  let offset = 0;

  for (let sceneIdx = 0; sceneIdx < storyboard.scenes.length; sceneIdx++) {
    const scene = storyboard.scenes[sceneIdx];
    const dur = Math.max(1, scene.durationFrames);
    const sceneOv = patch?.sceneOverrides?.[scene.id];
    const sfxGain = sceneOv?.sfxGain ?? 1;
    const beforeSceneCount = cues.length;

    // Transition cue centered right before the scene starts
    if (offset > 0 && (storyboard.cameraMode ?? "world-3d") === "morph-hammer") {
      cues.push({
        frame: Math.max(0, offset - 10),
        fps,
        sound: "cloud_whoosh",
        volume: 0.42,
        pan: sceneIdx % 2 === 0 ? -0.22 : 0.22,
        velocityCurve: [0.1, 0.28, 0.65, 1.0, 0.72, 0.35, 0.12],
        label: "视觉锤抽离形变",
        sceneId: scene.id,
      });
      cues.push({
        frame: offset + 4,
        fps,
        sound: "click",
        volume: 0.68,
        pan: 0,
        label: "视觉锤锚定落位",
        sceneId: scene.id,
      });
    } else if (offset > 0 && (storyboard.cameraMode ?? "world-3d") === "world-3d") {
      cues.push({
        frame: Math.max(0, offset - 8),
        fps,
        sound: "cloud_whoosh",
        volume: 0.34,
        pan: sceneIdx % 2 === 0 ? 0.3 : -0.3,
        velocityCurve: [0.08, 0.35, 0.82, 1.0, 0.78, 0.32, 0.08],
        label: "3D 一镜运镜滑行",
        sceneId: scene.id,
      });
    } else if (offset > 0 && scene.transition && scene.transition !== "cut") {
      if (scene.transition === "push" || scene.transition === "zoom") {
        cues.push({
          frame: offset,
          fps,
          sound: "timeline_step",
          volume: 0.38,
          label: `转场 · ${scene.transition}`,
          sceneId: scene.id,
        });
      } else if (scene.transition === "scanline") {
        cues.push({
          frame: offset,
          fps,
          sound: "cloud_whoosh",
          volume: 0.52,
          label: "转场 · scanline",
          sceneId: scene.id,
        });
      } else {
        cues.push({
          frame: Math.max(0, offset - Math.round((scene.transitionFrames ?? 18) / 2)),
          fps,
          sound: scene.transition === "cloud" ? "cloud_whoosh" : "hidden_portal",
          volume: 0.72,
          label: `转场 · ${scene.transition}`,
          sceneId: scene.id,
        });
      }
    }

    switch (scene.type) {
      case "chapter-bumper": {
        const p = scene.props as StoryboardScenePropsMap["chapter-bumper"];
        const bumpAt = p.bumpFrame ?? 16;
        cues.push({ frame: offset + 2, fps, sound: "timeline_step", volume: 0.8, label: "章节徽章登场", sceneId: scene.id });
        cues.push({ frame: offset + bumpAt, fps, sound: "click", volume: 0.9, label: "牌匾撞击", sceneId: scene.id });
        cues.push({ frame: offset + bumpAt + 4, fps, sound: "achievement_chime", volume: 0.85, label: "章节展开", sceneId: scene.id });
        break;
      }
      case "concept-reframe": {
        const p = scene.props as StoryboardScenePropsMap["concept-reframe"];
        cues.push({ frame: offset + 2, fps, sound: "quest_pop", volume: 0.7, label: "旧认知卡出现", sceneId: scene.id });
        cues.push({ frame: offset + (p.strikeFrame ?? 28), fps, sound: "error_buzz", volume: 0.88, label: "红石划叉", sceneId: scene.id });
        cues.push({ frame: offset + (p.truthFrame ?? 46), fps, sound: "unlock_chord", volume: 0.85, label: "真相揭晓", sceneId: scene.id });
        break;
      }
      case "agent-composer": {
        const p = scene.props as StoryboardScenePropsMap["agent-composer"];
        (p.contextChips ?? []).forEach((chip, idx) => {
          cues.push({
            frame: offset + (chip.enterFrame ?? idx * 7),
            fps,
            sound: "tick",
            volume: 0.65,
            label: `芯片注入 ${chip.label}`,
            sceneId: scene.id,
          });
        });
        cues.push({ frame: offset + (p.sendFrame ?? 86), fps, sound: "click", volume: 0.95, label: "点击发送", sceneId: scene.id });
        cues.push({ frame: offset + (p.sendFrame ?? 86) + 3, fps, sound: "quest_pop", volume: 0.75, label: "派发执行", sceneId: scene.id });
        break;
      }
      case "agent-thinking": {
        const p = scene.props as StoryboardScenePropsMap["agent-thinking"];
        cues.push({ frame: offset + 2, fps, sound: "hidden_portal", volume: 0.45, label: "思考核心启动", sceneId: scene.id });
        (p.thoughtNodes ?? []).forEach((n, idx) => {
          cues.push({
            frame: offset + (n.revealFrame ?? idx * 20),
            fps,
            sound: "timeline_step",
            volume: 0.62,
            label: `思路节点 ${n.text}`,
            sceneId: scene.id,
          });
        });
        break;
      }
      case "tool-circuit": {
        const p = scene.props as StoryboardScenePropsMap["tool-circuit"];
        p.nodes.forEach((n) => {
          cues.push({ frame: offset + n.triggerFrame, fps, sound: "tick", volume: 0.6, label: `触发 ${n.tool}`, sceneId: scene.id });
          if (n.status === "error-then-heal") {
            cues.push({ frame: offset + n.resolveFrame, fps, sound: "error_buzz", volume: 0.85, label: `${n.tool} 异常`, sceneId: scene.id });
            cues.push({ frame: offset + (n.healFrame ?? n.resolveFrame + 24), fps, sound: "heal_chime", volume: 0.9, label: `${n.tool} 自愈`, sceneId: scene.id });
          } else {
            cues.push({ frame: offset + n.resolveFrame, fps, sound: "toggle_on", volume: 0.75, label: `${n.tool} 完成`, sceneId: scene.id });
          }
        });
        break;
      }
      case "approval-gate": {
        const p = scene.props as StoryboardScenePropsMap["approval-gate"];
        cues.push({ frame: offset + 2, fps, sound: "quest_pop", volume: 0.75, label: "审批弹窗", sceneId: scene.id });
        cues.push({ frame: offset + (p.decisionFrame ?? 44), fps, sound: "click", volume: 0.95, label: "键帽确认", sceneId: scene.id });
        cues.push({ frame: offset + (p.decisionFrame ?? 44) + 2, fps, sound: "toggle_on", volume: 0.88, label: "已授权", sceneId: scene.id });
        break;
      }
      case "subagent-chorus": {
        const p = scene.props as StoryboardScenePropsMap["subagent-chorus"];
        p.workers.forEach((w) => {
          cues.push({ frame: offset + w.completeFrame, fps, sound: "tick", volume: 0.72, label: `${w.role} 完成`, sceneId: scene.id });
        });
        cues.push({ frame: offset + (p.mergeFrame ?? 78), fps, sound: "craft_anvil", volume: 0.92, label: "合成成品", sceneId: scene.id });
        cues.push({ frame: offset + (p.mergeFrame ?? 78) + 8, fps, sound: "achievement_chime", volume: 0.8, label: "交付完成", sceneId: scene.id });
        break;
      }
      case "diff-to-outcome": {
        const p = scene.props as StoryboardScenePropsMap["diff-to-outcome"];
        cues.push({ frame: offset + 6, fps, sound: "tick", volume: 0.55, label: "Diff 滚动", sceneId: scene.id });
        cues.push({ frame: offset + (p.collapseFrame ?? 56), fps, sound: "crit_slash", volume: 0.82, label: "收拢结论", sceneId: scene.id });
        cues.push({ frame: offset + (p.collapseFrame ?? 56) + 24, fps, sound: "unlock_chord", volume: 0.88, label: "测试全绿", sceneId: scene.id });
        break;
      }
      case "arena-duel": {
        const p = scene.props as StoryboardScenePropsMap["arena-duel"];
        cues.push({ frame: offset + 2, fps, sound: "click", volume: 0.8, label: "开赛", sceneId: scene.id });
        cues.push({ frame: offset + p.left.finishFrame, fps, sound: "coin_buy", volume: 0.75, label: `${p.left.name} 冲线`, sceneId: scene.id });
        cues.push({ frame: offset + p.right.finishFrame, fps, sound: "tick", volume: 0.65, label: `${p.right.name} 冲线`, sceneId: scene.id });
        cues.push({ frame: offset + (p.verdictFrame ?? 86), fps, sound: "achievement_chime", volume: 0.95, label: "胜负判定", sceneId: scene.id });
        break;
      }
      case "measured-bars": {
        const p = scene.props as StoryboardScenePropsMap["measured-bars"];
        p.items.forEach((it, idx) => {
          cues.push({ frame: offset + idx * (p.staggerFrames ?? 8), fps, sound: "tick", volume: 0.62, label: `柱状图 ${it.label}`, sceneId: scene.id });
        });
        cues.push({ frame: offset + Math.min(dur - 12, p.items.length * 10 + 14), fps, sound: "achievement_chime", volume: 0.78, label: "冠军锁定", sceneId: scene.id });
        break;
      }
      case "before-after-wipe": {
        const p = scene.props as StoryboardScenePropsMap["before-after-wipe"];
        cues.push({ frame: offset + (p.wipeStartFrame ?? 18), fps, sound: "cloud_whoosh", volume: 0.72, label: "扫描擦除", sceneId: scene.id });
        cues.push({
          frame: offset + (p.wipeStartFrame ?? 18) + (p.wipeDurationFrames ?? 46),
          fps,
          sound: "heal_chime",
          volume: 0.85,
          label: "改造完成",
          sceneId: scene.id,
        });
        break;
      }
      case "terminal-session": {
        const p = scene.props as StoryboardScenePropsMap["terminal-session"];
        const tStart = p.typeStartFrame ?? 8;
        const enterAt = p.enterFrame ?? 44;
        cues.push({ frame: offset + tStart, fps, sound: "tick", volume: 0.48, label: "开始敲命令", sceneId: scene.id });
        cues.push({ frame: offset + Math.round((tStart + enterAt) / 2), fps, sound: "tick", volume: 0.42, label: "输入中", sceneId: scene.id });
        cues.push({ frame: offset + enterAt, fps, sound: "click", volume: 0.88, label: "回车执行", sceneId: scene.id });
        p.entries.forEach((e) => {
          const sound =
            e.kind === "error"
              ? "error_buzz"
              : e.kind === "test-pass"
                ? "unlock_chord"
                : e.kind === "diff-add"
                  ? "heal_chime"
                  : "timeline_step";
          cues.push({
            frame: offset + e.appearFrame,
            fps,
            sound,
            volume: e.kind === "test-pass" ? 0.88 : 0.62,
            label: `终端 · ${e.kind}`,
            sceneId: scene.id,
          });
        });
        break;
      }
      case "workspace-simulation": {
        const p = scene.props as StoryboardScenePropsMap["workspace-simulation"];
        const sw = p.switchFrame ?? 56;
        cues.push({ frame: offset + 8, fps, sound: "tick", volume: 0.52, label: "旧界面启动", sceneId: scene.id });
        cues.push({ frame: offset + Math.max(16, sw - 22), fps, sound: "error_buzz", volume: 0.82, label: "旧流程翻车", sceneId: scene.id });
        cues.push({ frame: offset + sw, fps, sound: "click", volume: 0.9, label: "切换新工作区", sceneId: scene.id });
        if (p.variant === "essay-vs-skill") {
          (p.skillChips ?? [1, 2, 3]).forEach((_, idx) => {
            cues.push({ frame: offset + sw + idx * 5, fps, sound: "tick", volume: 0.58, label: "芯片卡入", sceneId: scene.id });
          });
        }
        cues.push({ frame: offset + sw + 34, fps, sound: "achievement_chime", volume: 0.86, label: "执行通关", sceneId: scene.id });
        break;
      }
      case "code-editor": {
        const p = scene.props as StoryboardScenePropsMap["code-editor"];
        const autoAt = p.autopilotToggleFrame ?? 16;
        const scanAt = p.scanStartFrame ?? 18;
        const patchAt = p.patchFrame ?? 52;
        cues.push({ frame: offset + autoAt, fps, sound: "toggle_on", volume: 0.82, label: "Autopilot 开启", sceneId: scene.id });
        cues.push({ frame: offset + scanAt, fps, sound: "tick", volume: 0.5, label: "扫描代码", sceneId: scene.id });
        cues.push({ frame: offset + patchAt, fps, sound: "heal_chime", volume: 0.88, label: "补丁应用", sceneId: scene.id });
        cues.push({ frame: offset + patchAt + 26, fps, sound: "unlock_chord", volume: 0.88, label: "单测全绿", sceneId: scene.id });
        break;
      }
      case "voxel-3d-chart": {
        const p = scene.props as StoryboardScenePropsMap["voxel-3d-chart"];
        const gStart = p.growStartFrame ?? 8;
        (p.bars ?? []).forEach((_, idx) => {
          cues.push({
            frame: offset + gStart + idx * 10,
            fps,
            sound: "tick",
            volume: 0.72,
            label: `3D体素柱生长 #${idx + 1}`,
            sceneId: scene.id,
          });
        });
        cues.push({
          frame: offset + gStart + (p.bars?.length ?? 3) * 10 + 18,
          fps,
          sound: "achievement_chime",
          volume: 0.92,
          label: "3D 冠军柱封顶",
          sceneId: scene.id,
        });
        break;
      }
      case "anatomy-cutaway": {
        const p = scene.props as StoryboardScenePropsMap["anatomy-cutaway"];
        const start = p.explodeStartFrame ?? 12;
        const count = Math.max(1, Math.min(5, p.layers?.length ?? 4));
        (p.layers ?? []).slice(0, 5).forEach((layer, idx) => {
          const rankFromBottom = count - 1 - idx;
          const layerStart = start + rankFromBottom * 8;
          cues.push({
            frame: offset + layerStart,
            fps,
            sound: "tick",
            volume: 0.66,
            label: `解剖分层分离 · ${layer.label}`,
            sceneId: scene.id,
          });
          if (layer.highlight) {
            cues.push({
              frame: offset + layerStart + 18,
              fps,
              sound: "click",
              volume: 0.88,
              label: `高亮瓶颈层 · ${layer.label}`,
              sceneId: scene.id,
            });
          }
        });
        cues.push({
          frame: offset + Math.min(dur - 8, start + (count - 1) * 8 + 16),
          fps,
          sound: "achievement_chime",
          volume: 0.84,
          label: "核心架构结论锁定",
          sceneId: scene.id,
        });
        break;
      }
      case "funnel-flow": {
        const p = scene.props as StoryboardScenePropsMap["funnel-flow"];
        const count = Math.max(1, Math.min(5, p.stages?.length ?? 4));
        (p.stages ?? []).slice(0, 5).forEach((st, idx) => {
          const stFrame = 8 + idx * 14;
          cues.push({
            frame: offset + stFrame,
            fps,
            sound: "tick",
            volume: 0.68,
            label: `漏斗阶梯 · ${st.label}`,
            sceneId: scene.id,
          });
          if (st.lossLabel) {
            cues.push({
              frame: offset + stFrame + 6,
              fps,
              sound: "click",
              volume: 0.62,
              label: `损耗分流 · ${st.lossLabel}`,
              sceneId: scene.id,
            });
          }
        });
        cues.push({
          frame: offset + Math.min(dur - 8, 8 + (count - 1) * 14 + 16),
          fps,
          sound: "achievement_chime",
          volume: 0.88,
          label: "漏斗最终留存结算",
          sceneId: scene.id,
        });
        break;
      }
      case "timeline-chronicle": {
        const p = scene.props as StoryboardScenePropsMap["timeline-chronicle"];
        const safe = (p.milestones ?? []).slice(0, 5);
        const count = Math.max(1, safe.length);
        const stepFrames = count >= 4 ? 18 : 22;
        safe.forEach((ms, idx) => {
          const tf = 12 + idx * stepFrames;
          cues.push({
            frame: offset + tf,
            fps,
            sound: ms.turningPoint ? "unlock_chord" : "timeline_step",
            volume: ms.turningPoint ? 0.9 : 0.72,
            label: `时代节点 · ${ms.year}`,
            sceneId: scene.id,
          });
        });
        cues.push({
          frame: offset + Math.min(dur - 8, 12 + (count - 1) * stepFrames + 12),
          fps,
          sound: "achievement_chime",
          volume: 0.88,
          label: "演进终局横幅",
          sceneId: scene.id,
        });
        break;
      }
      case "evidence-dossier": {
        const p = scene.props as StoryboardScenePropsMap["evidence-dossier"];
        const safe = (p.clues ?? []).slice(0, 4);
        const count = Math.max(1, safe.length);
        safe.forEach((cl, idx) => {
          const tf = 16 + idx * 16;
          cues.push({
            frame: offset + tf,
            fps,
            sound: "tick",
            volume: 0.64,
            label: `线索连线 · ${cl.tag}`,
            sceneId: scene.id,
          });
          cues.push({
            frame: offset + tf + 8,
            fps,
            sound: "click",
            volume: 0.72,
            label: `证据锁定 · ${cl.tag}`,
            sceneId: scene.id,
          });
        });
        const stampAt = Math.min(dur - 8, Math.max(76, 16 + count * 16 + 12));
        cues.push({
          frame: offset + stampAt,
          fps,
          sound: "craft_anvil",
          volume: 0.92,
          label: `印章重锤 · ${p.verdictStamp}`,
          sceneId: scene.id,
        });
        cues.push({
          frame: offset + Math.min(dur - 4, stampAt + 5),
          fps,
          sound: "achievement_chime",
          volume: 0.86,
          label: "卷宗定论完成",
          sceneId: scene.id,
        });
        break;
      }
      case "causal-flywheel": {
        const p = scene.props as StoryboardScenePropsMap["causal-flywheel"];
        const nodes = (p.nodes ?? []).slice(0, 4);
        [0, 1, 2, 3].forEach((idx) => {
          cues.push({
            frame: offset + 8 + idx * 14,
            fps,
            sound: idx % 2 === 0 ? "tick" : "toggle_on",
            volume: 0.7,
            label: `飞轮节点 #${idx + 1} · ${nodes[idx]?.label ?? ""}`,
            sceneId: scene.id,
          });
        });
        cues.push({
          frame: offset + 68,
          fps,
          sound: "unlock_chord",
          volume: 0.9,
          label: "飞轮正向闭环过载",
          sceneId: scene.id,
        });
        cues.push({
          frame: offset + 74,
          fps,
          sound: "achievement_chime",
          volume: 0.86,
          label: "复利加速锁定",
          sceneId: scene.id,
        });
        break;
      }
      case "matrix-quadrant": {
        const p = scene.props as StoryboardScenePropsMap["matrix-quadrant"];
        const pts = p.points ?? [];
        const winnerIdx = (() => {
          const flagged = pts.findIndex((pt) => Boolean(pt.winner));
          if (flagged >= 0) return flagged;
          let best = 0;
          let bestScore = -Infinity;
          pts.forEach((pt, idx) => {
            if (pt.x + pt.y > bestScore) {
              bestScore = pt.x + pt.y;
              best = idx;
            }
          });
          return best;
        })();
        cues.push({
          frame: offset + 4,
          fps,
          sound: "cloud_whoosh",
          volume: 0.45,
          label: "四象限坐标扫入",
          sceneId: scene.id,
        });
        const ordered = [
          ...pts.filter((_, i) => i !== winnerIdx),
          ...(pts[winnerIdx] ? [pts[winnerIdx]] : []),
        ];
        ordered.forEach((pt, order) => {
          const isLast = order === ordered.length - 1;
          cues.push({
            frame: offset + 18 + order * 10,
            fps,
            sound: isLast ? "click" : "tick",
            volume: isLast ? 0.88 : 0.66,
            label: `坐标落子 · ${pt.label}`,
            sceneId: scene.id,
          });
        });
        const lockAt = Math.min(dur - 8, 18 + Math.max(0, ordered.length - 1) * 10 + 10);
        cues.push({
          frame: offset + lockAt,
          fps,
          sound: "achievement_chime",
          volume: 0.92,
          label: "最优象限雷达锁定",
          sceneId: scene.id,
        });
        break;
      }
    }

    // Inject kinematic stereo foley for director-added custom cursor choreography
    if (sceneOv?.customCursor && sceneOv.customCursor.waypoints.length >= 2) {
      const mergedWps = sceneOv.customCursor.waypoints.map((wp, idx) => {
        const id = wp.id || `wp-${idx}`;
        const ov = sceneOv.cursorWaypoints?.[id];
        return ov
          ? {
              ...wp,
              id,
              xPercent: ov.xPercent ?? wp.xPercent,
              yPercent: ov.yPercent ?? wp.yPercent,
              apexOffset: ov.apexOffset ?? wp.apexOffset,
              label: ov.label ?? wp.label,
            }
          : { ...wp, id };
      });
      cues.push(
        ...extractCursorKinematicCues(mergedWps, {
          fps,
          sceneOffsetFrame: offset,
          sceneId: scene.id,
        })
      );
    }

    // Apply per-scene non-destructive sfxGain (0 mutes scene cues cleanly)
    if (sfxGain !== 1) {
      if (sfxGain <= 0.001) {
        cues.length = beforeSceneCount;
      } else {
        for (let k = beforeSceneCount; k < cues.length; k++) {
          cues[k].volume = Number(((cues[k].volume ?? 0.75) * sfxGain).toFixed(3));
        }
      }
    }

    offset += dur;
  }

  return governAudioCueDensity(
    cues.sort((a, b) => a.frame - b.frame),
    fps
  );
}

export interface StoryboardValidationIssue {
  level: "error" | "warning";
  sceneId?: string;
  message: string;
}

/**
 * Validates a storyboard JSON against duration and readability character budgets.
 */
export function validateStoryboard(storyboard: VoxelVideoStoryboard): StoryboardValidationIssue[] {
  const issues: StoryboardValidationIssue[] = [];
  if (!storyboard.scenes || storyboard.scenes.length === 0) {
    issues.push({ level: "error", message: "storyboard.scenes 不能为空" });
    return issues;
  }
  const fps = storyboard.fps || 30;
  for (const scene of storyboard.scenes) {
    if (!scene.durationFrames || scene.durationFrames < Math.round(fps * 0.8)) {
      issues.push({
        level: "warning",
        sceneId: scene.id,
        message: `镜头 ${scene.id} 时长过短 (${scene.durationFrames}f)，建议至少 1.5s`,
      });
    }
    const meta = VOXEL_VIDEO_CATALOG.find((c) => c.type === scene.type);
    if (!meta) {
      issues.push({
        level: "error",
        sceneId: scene.id,
        message: `未知镜头类型：${scene.type}`,
      });
      continue;
    }
    const p = scene.props as Record<string, unknown>;
    for (const [field, budget] of Object.entries(meta.charBudgets)) {
      const val = p[field];
      if (typeof val === "string" && Array.from(val).length > budget) {
        issues.push({
          level: "warning",
          sceneId: scene.id,
          message: `字段 ${field} 长度 ${Array.from(val).length} 超过推荐上限 ${budget} 字`,
        });
      }
    }
  }
  return issues;
}
