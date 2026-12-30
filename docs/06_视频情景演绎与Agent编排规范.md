# 06｜视频情景演绎与 Agent 编排规范（v4.0 全领域版）

本文档定义 **VoxelMC UI v4.0** 的 **`voxel-mc-ui/video`** 全领域视频演绎与情景还原模块，完整覆盖 **AI/Agent 实操评测 + 硬核科普 + 历史人物解说 + 商业财经系统论** 四大内容赛道：包含动画核心铁律、双 3D 导演架构（`morph-hammer` 与 `world-3d`）、**21 套象形情景母版**（`creator` / `agent` / `explainer` / `benchmark`）、全领域口播路由速查表、确定性离线 WAV 音效混音、`VoxelVideoStoryboard` JSON 协议，以及 Remotion / 本机一键直出 MP4 流水线。

---

## 一、VoxelMC 视频动画的六条铁律

> **视觉边界铁律**：100% 守住 VoxelMC 现有的五材体素美学（青岩斜切牌匾、深橄榄阶梯缺角双线卡、鎏金八角典藏面板、4fps 紫金跑马灯、凹凸浮雕石材）与 7 套日夜主题。**借鉴顶级 AE/短视频导演逻辑与跨领域路由思维，但绝不把第三方扁平/毛玻璃视觉缝合进来。**

1. **盲看定律（拒绝文案大字报）**：盖住字幕，观众单看画面里的 3D 解剖爆炸、漏斗损耗、飞轮加速、卷宗连线、象限锁点或终端/IDE 实操动作，就必须看懂这一拍在讲什么。口播文案是给导演的指令，不是抄到屏幕上的 PPT。
2. **视频级重绘与真 `16:9` 满高构图**：在 `1920×1080` 或 `1080×1920` 逻辑画布上使用 `22px–80px` 大字号与高对比度色块；横屏 3D 舞台强制统一标准真 `16:9` 满高构图（`world-3d` 内舞台 `1520×856`、`morph-hammer` 内舞台 `1536×864`），彻底杜绝扁长信箱条，一屏只承载一个核心视觉变化。
3. **双画幅原生重排（`16:9` & `9:16`）**：绝不把横屏缩小塞进竖屏，而是每个情景母版内部读取 `useVideoStage().isPortrait` 原生切换横排/竖排结构。
4. **严格字幕安全区与默认零遮挡**：
   - `16:9`（`1920×1080`）：底部预留安全带（基础安全区 `11%` / 字幕建议预留至 `20%`），顶部主讲 PiP 自动缩放至左上角避让满高 `16:9` 舞台。
   - `9:16`（`1080×1920`）：底部预留安全带（避让短视频字幕与底部控件），右侧预留互动按钮提示参考区，主体内容区左右对称居中。
   - 无配音纯展示片段默认保持 `showSubtitles: false`；带有 `voiceover` 的 5 套有声旗舰预设（`ScienceExplainer16x9` / `BusinessCommentary16x9` / `ExplainerShort9x16` / `MorphHammerReview16x9` / `MorphHammerShort9x16`）启用 `showSubtitles: true`，由播音级安全区字幕条精简呈现，严禁遮挡 3D 舞台与进度点。
5. **100% 确定性帧驱动**：所有打字切片、3D 爆炸分层、漏斗粒子、时代彗星、飞轮加速旋转、光标路径、Diff 滚动与数字跳表都必须是 `(frame, fps)` 的纯数学函数。严禁在渲染关键路径依赖 `Math.random()` 或墙上时钟。
6. **全领域口播 → 象形镜头路由铁律**：
   - **硬核科普**：拆芯片/硬件/AI 架构/器官层次用 `anatomy-cutaway`；讲能量损耗/算力利用率/转化漏斗用 `funnel-flow`。
   - **历史/人物/辟谣**：讲发展史/兴衰转折用 `timeline-chronicle`；讲案件/财报/人物档案与辟谣核查用 `evidence-dossier`。
   - **商业/财经/决策**：讲增长闭环/经济学复利/商业模式用 `causal-flywheel`；讲竞争格局/技术选型/横评取舍用 `matrix-quadrant`。
   - **AI/Agent 实操**：终端敲命令用 `terminal-session`，新旧工作流对比用 `workspace-simulation`，改代码/自动巡航用 `code-editor`。

---

## 二、双 3D 导演架构（Dual 3D Director Architecture）

| 导演模式 (`cameraMode`) | 核心机制与构图规范 | 适用题材 |
| :--- | :--- | :--- |
| **`morph-hammer`**<br>（AE 3D 视觉锤形变导演） | 三阶段严格时空隔离，彻底实现 **零 3D 穿模**：<br>1. **甩镜钻入**：上一幕执行 AE 3D 摄像机冲镜钻入并提前完全淡出；<br>2. **独立视觉锤形变室**：在独立 2D 合成层（`isolation: "isolate"`）配合速度线与冲击波呈现物理实体视觉锤形变；<br>3. **爆发拉回砸停**：下一幕从大景别回拉砸停入位，支持 `cameraShakeFrames` 微震与前摇蓄力。<br>横屏标准真 `16:9` 内舞台 **`1536×864`**（外雕石底座 `1576×904`）。 | 强因果叙事、硬核科普短视频、高潮数据揭晓、9:16 爆款信息流 |
| **`world-3d`**<br>（无限画布一镜到底） | 所有工位排布在连续 3D 工作室地板上，自测量贴合雕刻底座并由发光红石/翡翠导轨串联，完成微距 → 广角 → 无人机滑翔一镜到底。<br>横屏统一标准真 `16:9` 满高构图 **`1520×856`**，竖屏自动适配对称长廊。 | 商业深度解说、宏观历史长卷、完整架构全景与多工位路线图 |
| **`sequence`**<br>（经典 2D 切镜） | 传统平面镜头串联，支持 `cut` / `push` / `zoom` / `scanline` / `dither` / `shutter` / `cloud` 转场。 | 轻量切片、纯平面信息图或固定机位对比 |

### 7 种物理视觉锤（`MorphHammerKind`）

| 视觉锤 ID | 视觉意象与形变动作 | 推荐交接场景 |
| :--- | :--- | :--- |
| `skill-rack` | 技能芯片插槽阵列飞出与卡入 | 工作流对比 / Agent 上下文注入 → 终端或工具链 |
| `emerald-patch` | 绿宝石代码补丁行撕裂重写 | 漏洞定位 / IDE 补丁 → Diff 收拢或自愈结果 |
| `energy-bar` | 90° 旋转高亮电路能量总线 | 架构解剖 / 思考蓄力 → `funnel-flow` 损耗流 / 工具链 |
| `voxel-bricks` | 3–4 枚巨型发光 3D 体素方块猛砸入场并俯仰铺开蓝图 | 任意横评/象限/漏斗 → `voxel-3d-chart` 真 3D 体素柱阵零跳变生长 |
| `gear-core` | 咬合旋转的机械体素齿轮核心 + 能量光环 | 漏斗拆解 / 原理引入 → `causal-flywheel` 飞轮或 `anatomy-cutaway` 解剖 |
| `dossier-seal` | 鎏金/绿宝石卷宗印章重砸 + 红石线索线绷紧 | `evidence-dossier` / `timeline-chronicle` / `matrix-quadrant` 档案与结论交接 |
| `crown-emblem` | 鎏金王冠徽章爆裂收官 | 终局赢家揭晓、榜单冠军与章节收尾 |

---

## 三、模块清单与导入方式（21 套象形情景母版）

```ts
import {
  // 舞台与双 3D 导演层
  VideoStage,
  VideoCameraRig,
  ActionCursor,
  KeystrokeOverlay,
  SceneSequence,
  PixelDitherWipe,
  CameraWorld3D,
  Voxel3DSlab,
  MorphHammerStage,
  // 博主包装层 (creator)
  PresenterFrame,
  ChapterBumper,
  VideoLowerThird,
  SpotlightLoupe,
  ConceptReframeCard,
  // AI/Agent 实操母版 (agent)
  TerminalSessionScene,
  WorkspaceSimulationScene,
  CodeEditorScene,
  AgentComposerScene,
  AgentThinkingBeat,
  ToolCircuitTrace,
  ApprovalGateScene,
  SubagentChorusScene,
  DiffToOutcomeScene,
  // 跨领域硬核科普 / 历史人物 / 商业系统母版 (explainer)
  AnatomyCutawayScene,
  FunnelFlowScene,
  TimelineChronicleScene,
  EvidenceDossierScene,
  CausalFlywheelScene,
  MatrixQuadrantScene,
  // 评测与立体数据母版 (benchmark)
  ArenaDuelScene,
  MeasuredBarsScene,
  Voxel3DChartScene,
  BeforeAfterWipeScene,
  // 编排、目录、预设与离线音频
  StoryboardPlayer,
  VOXEL_VIDEO_CATALOG,
  VOXEL_VIDEO_PRESETS,
  extractStoryboardAudioCues,
  validateStoryboard,
  mixAudioCuesToWav,
} from "voxel-mc-ui/video";
```

### 1. 舞台、导演与博主包装组件

| 分组 | 组件 | 核心职责 |
| :--- | :--- | :--- |
| **舞台与运镜层** | `VideoStage` / `useVideoStage` | `16:9` / `9:16` / `4:3` / `1:1` 逻辑画布、安全区计算与双画幅上下文 |
| | `VideoCameraRig` | 确定性 `slow-push` / `pull-reveal` / `cinematic-pan` / `perspective-glide` / `impact-punch` 运镜 |
| | `ActionCursor` / `KeystrokeOverlay` | 高对比度像素演示指针（带点击波纹）与石材浮雕物理键帽回显 |
| | `MorphHammerStage` | AE 3D 甩镜视觉锤导演引擎（零穿模独立形变室 + 7 种物理视觉锤 + `1536×864` 真 16:9 舞台） |
| | `CameraWorld3D` / `Voxel3DSlab` | 一镜到底无限画布 3D 导演引擎（自测量雕刻底座 + 红石导轨 + `1520×856` 真 16:9 舞台） |
| | `SceneSequence` / `PixelDitherWipe` | 经典 2D 多镜头串联与 Portal 像素擦除 |
| **博主包装层** | `PresenterFrame` / `VideoLowerThird` / `SpotlightLoupe` | 虚拟博主音浪挂件或真人 PiP、安全区铭牌与金色局部聚光镜 |
| **编排播放器** | `StoryboardPlayer` | 声明式 JSON 分镜总播放器，统一驱动网页预览、Remotion 与无头 MP4 导出 |

### 2. 21 套象形情景母版总览（`VOXEL_VIDEO_CATALOG`）

#### A. 跨领域硬核科普 / 历史人物 / 商业系统母版（`category: "explainer"` · 6 套新增）

| `type` | 组件名 | 视觉机制与典型适用领域 |
| :--- | :--- | :--- |
| `anatomy-cutaway` | `AnatomyCutawayScene` | **3D 分层解剖爆炸图**：等轴 CSS-3D extruded 体素岩层沿 `+Z` 弹性炸开 + 核心垂直光束数据流 + 联动遥测标尺卡。适用：硬件/芯片/GPU 显存墙、AI 架构、医学解剖、工程结构科普 |
| `funnel-flow` | `FunnelFlowScene` | **体素阶梯漏斗与损耗流**：逐级收窄的 3D 浮雕漏斗槽 + 下坠能量包 + 右侧发光红石排损耗管道与留存率总结。适用：物理能量效率、算力利用衰减、产品转化漏斗、成本结构拆解 |
| `timeline-chronicle` | `TimelineChronicleScene` | **3D 时代里程碑演进长轴**：黄金彗星横扫编年轨道 + 实时年份跳表 + 转折点（`turningPoint`）升格鎏金碑柱与粒子爆发。适用：历史人物生平、科技发展史、品牌兴衰、重大事件复盘 |
| `evidence-dossier` | `EvidenceDossierScene` | **像素卷宗档案与线索连线板**：鎏金八角案卷板 + 核心人物/标的档案卡 + 红石线索连线依次绷紧 + 重型结论印章砸下震屏。适用：案件还原、人物剖析、财经财报核查、热点辟谣 |
| `causal-flywheel` | `CausalFlywheelScene` | **机械体素因果飞轮闭环**：双咬合机械齿轮反应堆加速转动 + 实时 RPM/复利倍增跳表 + 四节点顺时针能量闭合冲击。适用：商业模式、平台增长飞轮、经济学正反馈、习惯回路 |
| `matrix-quadrant` | `MatrixQuadrantScene` | **2×2 体素战略象限沙盘**：体素蓝图坐标盘 + 坐标轴扫描绘制 + 筹码逐枚空降落位 + 赢家象限雷达锁定与 verdict 弹窗。适用：行业竞争格局、技术路线选型、产品横评、风险收益矩阵 |

#### B. 开场包装与认知纠偏母版（`category: "creator"` · 2 套）

| `type` | 组件名 | 核心职责 |
| :--- | :--- | :--- |
| `chapter-bumper` | `ChapterBumper` | 四拍肩撞物理章节大标题 + 章节轨道进度条 |
| `concept-reframe` | `ConceptReframeCard` | 三拍认知纠错卡（旧误区红石划叉抖动 → 绿宝石真相带粒子砸入） |

#### C. AI / Agent 实操情景母版（`category: "agent"` · 9 套）

| `type` | 组件名 | 核心职责 |
| :--- | :--- | :--- |
| `terminal-session` | `TerminalSessionScene` | 模拟黑曜石终端：逐字敲命令、`⏎ RUN`、流式工具调用、inline diff 与单测绿条 |
| `workspace-simulation` | `WorkspaceSimulationScene` | 双窗口实景工作流对比：`copy-paste-vs-agent` 与 `essay-vs-skill` |
| `code-editor` | `CodeEditorScene` | 模拟 Voxel IDE：切 `⚡ AUTOPILOT`、激光扫描漏洞行、内联打补丁与底部单测通关 |
| `agent-composer` | `AgentComposerScene` | 上下文物品槽（`@FILE` / `MCP` / `SKILL` / `IMG`）注入 + 打字 + 指针派发 |
| `agent-thinking` | `AgentThinkingBeat` | 八角星环推理蓄力拍 + 耗时/Token 跳数 + 核心思路牌 |
| `tool-circuit` | `ToolCircuitTrace` | 红石正交电路调度 `Read` / `Edit` / `Bash` / `MCP`，支持 `error-then-heal` 报错自愈 |
| `approval-gate` | `ApprovalGateScene` | 高危命令人工审批盖章（`permission-card`）或自动巡航拨杆（`autopilot-lever`） |
| `subagent-chorus` | `SubagentChorusScene` | 多 Agent 并行工位跑进度条 → 坍缩合成为一张鎏金交付成品卡 |
| `diff-to-outcome` | `DiffToOutcomeScene` | 红绿 Diff 瀑布高速滚动表达体量 → 瞬间收拢为结论牌与测试通过跳数 |

#### D. 横评对比与真 3D 数据母版（`category: "benchmark"` · 4 套）

| `type` | 组件名 | 核心职责 |
| :--- | :--- | :--- |
| `arena-duel` | `ArenaDuelScene` | 双模型/双方案同题竞速（`16:9` 左右 / `9:16` 上下）跑表、能量槽与冠军跑马灯 |
| `measured-bars` | `MeasuredBarsScene` | 统一 0 起点刻度的浮雕像素柱状图与端点同步计数 |
| `voxel-3d-chart` | `Voxel3DChartScene` | **真 3D 六面体素柱状图**：纯 CSS 3D `preserve-3d` 棱柱逐格向上挤出长高 + 3D 轨道环绕扫视，无缝承接 `voxel-bricks` 视觉锤 |
| `before-after-wipe` | `BeforeAfterWipeScene` | 金色像素激光线擦除（横屏横扫、竖屏纵扫）对比改造前后 |

---

## 四、全领域口播 → 象形镜头路由速查表

> 机器可读版本自动生成在 `public/video-catalog.json` 与 `dist-lib/video-catalog.json`（也可通过 `voxel-mc-ui/video-catalog.json` 直接导入，完整收录 21 套母版的 `narrativeIntent`、`visualChange`、`antiPattern` 与 `charBudgets`）。

| 所属赛道 | 你在口播里想表达什么 | 错误做法（大字报） | 正确选择（`type`） | 推荐视觉锤 |
| :--- | :--- | :--- | :--- | :--- |
| **硬核科普** | “把芯片/GPU/AI架构/人体器官一层层剖开看内部构造” | 贴一张静态架构图干念 | `anatomy-cutaway` | `gear-core` / `energy-bar` |
| **硬核科普** | “理论算力 100%，经过显存搬运、碎片损耗最后只剩 18%” | 列出四个百分比文字 | `funnel-flow` | `energy-bar` → `voxel-bricks` |
| **硬核科普** | “这 4 种技术方案跑分差距到底有多大，直接拉成 3D 柱阵看” | 平铺一张普通条形图 | `voxel-3d-chart` / `measured-bars` | `voxel-bricks` |
| **历史 / 事件** | “从 2012 起家到 2016 破局、2020 生态转折再到 2025 登顶” | 念年份清单或静态时间线 | `timeline-chronicle` | `dossier-seal` |
| **历史 / 事件** | “先别急着被表面带偏，主流说法错在这，真相其实是……” | 全屏大号文字反驳 | `concept-reframe` | `dossier-seal` |
| **商业 / 财经** | “低价入口带来规模数据，摊薄成本又吸引商家，形成复利飞轮” | 四段商业分析文字 | `causal-flywheel` | `gear-core` |
| **商业 / 财经** | “把全行业玩家按壁垒和增速摆到 2×2 象限里，谁是终局赢家一目了然” | 口头逐个点评竞品 | `matrix-quadrant` | `dossier-seal` / `voxel-bricks` |
| **商业 / 财经** | “一笔 100 块收入扣掉流量、履约、退货后到底还剩多少净利” | 贴一张密密麻麻财报表 | `funnel-flow` | `energy-bar` |
| **人物 / 辟谣** | “调出这份人物/案件/财报卷宗，三条硬核证据连线一敲定音” | 贴大段截图加红框念稿 | `evidence-dossier` | `dossier-seal` |
| **AI / Agent** | “在终端敲 claude 命令、读源码查库并跑通单测” | 把操作步骤打成卡片 | `terminal-session` | `skill-rack` |
| **AI / Agent** | “别再复制粘贴报错 / 别再写 500 字小作文，直接装 Skill” | 两张大段文字对比卡 | `workspace-simulation` | `skill-rack` |
| **AI / Agent** | “切到自动巡航，IDE 扫出漏洞行自动打补丁并绿条通关” | 放四个要点方框 | `code-editor` | `emerald-patch` |
| **AI / Agent** | “喂入源码、MCP 与 Skill → 推理蓄力 → 工具报错自愈” | 截图 Prompt + 口念日志 | `agent-composer` → `agent-thinking` → `tool-circuit` | `skill-rack` / `energy-bar` |
| **AI / Agent** | “高危操作人工审批 / 四路分身并行合成 / 大体量 Diff 全绿收拢” | 贴满屏代码 Diff | `approval-gate` / `subagent-chorus` / `diff-to-outcome` | `emerald-patch` / `crown-emblem` |
| **AI / Agent** | “两款模型同题竞速 / 改造前后一键激光对比” | 只贴两个静态数字 | `arena-duel` / `before-after-wipe` | `crown-emblem` / `voxel-bricks` |

---

## 五、成品级有声视频一键流水线（IndexTTS2 配音 + 声画同步锁帧 + 侧链闪避 BGM）

`src/lib/video/audio/voxelBeatEngine.ts` + `src/lib/core/soundEngine.ts` 全链路移除 `Math.random()`，零版权、零外部音频依赖，离线合成 **44.1kHz 立体声动感 BGM + 场景同步转场 Riser/Sub-Drop + 结尾高潮泛音 + 人声侧链自动闪避（Sidechain Ducking）的 21 母版 Voxel 音效**，并与 `scripts/synthesize_voiceover.mjs` 串联成**成品级有声视频一键流水线**：

### 1. 两步出片闭环（IndexTTS2 + Remotion H.265 直出）

```bash
# Step 0：复制 .env.example 为 .env.local，配置你自己的 INDEXTTS2_URL（兼容 301/302/307/308 跳转）
cp .env.example .env.local

# Step 1：IndexTTS2 逐幕配音 + 播音级精修 + 精确锁帧 manifest + 侧链闪避动感 BGM 混音
node scripts/synthesize_voiceover.mjs
# 可选参数：--endpoint https://your-tts-host --presets science-explainer,business-commentary,explainer-short,morph-hammer-review,morph-hammer-short --force --bgm-vol 0.26 --atempo 1.12

# Step 2：Remotion 自动读取 public/voiceovers/manifest.json 精确锁帧，导出 1080p H.265 成品
pnpm --dir remotion-studio exec remotion render ScienceExplainer16x9 ../out/science-explainer-16x9.mp4 --codec h265
```

全链路自动完成以下 5 个环节：
1. **环境变量入口解析与逐幕合成**：`scripts/synthesize_voiceover.mjs` 从 `.env.local` / `process.env.INDEXTTS2_URL`（或 `--endpoint`）读取你的 IndexTTS2 服务地址（自动追踪 301/302/307/308 跳转）→ 调用 `/api/v1/tts/stream-tts` 逐幕合成旁白 WAV（按文本 + 语速做 SHA-256 增量缓存，`--force` 可强制重新合成）。
2. **FFmpeg `1.12x` 播音级响度精修**：自动完成高通/低通滤波、首尾静音修剪、`atempo=1.12` 紧凑播音语速、动态压缩与 `loudnorm`（`-15 LUFS`），输出 44.1kHz 单声道精修人声至 `public/voiceovers/<presetId>/<sceneId>.wav`。
3. **声画同步精确锁帧（`public/voiceovers/manifest.json`）**：以 `ffprobe` 实测每幕 `voiceDurationSec`，叠加开场画面落位拍（`startOffsetSec: 0.16s`）与转场呼吸尾韵，写入 `public/voiceovers/manifest.json` 锁死每幕精确 `durationFrames` 与总帧数 `totalFrames`。
4. **低音量动感 BGM + 人声侧链闪避混音**：调用 `mixStoryboardSoundtrackToWav` 自动以 `bgmVolume: 0.26` + 人声 RMS 侧链闪避（`voiceDuckDepth: 0.42`，约 **`-4.7 dB`**，15ms 起压 / 240ms 回弹，转场停顿处动感鼓点自然托起）+ 轻触觉 Voxel SFX（`uiVolume: 0.42, sfxVolume: 0.56`），直接输出成品主音轨 `public/sfx/<presetId>.wav`。
5. **Remotion 帧级同步直出**：`remotion-studio/src/Root.tsx` 静态导入 `public/voiceovers/manifest.json`，通过 `applyVoiceoverTiming()` 将每套 Composition 的总 `durationInFrames` 与每幕 `durationFrames` 逐帧锁定到合成旁白，并按 `storyboard.showSubtitles` 自动透传安全区同步字幕，实现声画严丝合缝的成品直出。

### 2. 四套确定性动感配乐风格（`voxelBeatEngine`）

- 内置 4 套动感风格（可在 `storyboard.audio.bgmStyle` 指定，省略则按主题自动匹配）：
  - `tech-pulse`（`120 BPM` · C Minor 电子律动底鼓 + 侧链贝斯 + 立体声 Ping-Pong 科技琶音，适配暗夜 AI/硬核科普）；
  - `editorial-groove`（`114 BPM` · Dm/F Major 体素木琴律动 + 放克切分贝斯 + 暖电钢和弦，适配羊皮纸深度解说/商业科普/竖屏爆款）；
  - `arena-hype`（`126 BPM` · D Minor 高能街机竞技合成器，适配横评对决）；
  - `minimal-focus`（`102 BPM` · A Minor 轻律动留白床音，适配需要叠加人声口播的教程，或直接调低 `bgmVolume: 0.26`）。

```ts
import {
  decodeWavToMono44100,
  mixStoryboardSoundtrackToWav,
  PRESET_SCIENCE_EXPLAINER_16X9,
} from "voxel-mc-ui/video";

const wavBytes = mixStoryboardSoundtrackToWav(PRESET_SCIENCE_EXPLAINER_16X9, {
  bgmStyle: "tech-pulse", // 省略则自动按主题匹配
  bgmVolume: 0.26,        // 有声口播推荐 0.26；纯无旁白展示可用 0.58–0.62
  voiceDuckDepth: 0.42,   // 人声发声时自动再压低约 -4.7 dB，转场空隙自然回弹
  uiVolume: 0.42,
  sfxVolume: 0.56,
  voiceSegments: [
    { startSec: 0.16, samples: decodeWavToMono44100(scene1WavBytes), gain: 1.0 },
  ],
});
```

---

## 六、预置旗舰模板、Remotion 渲染与本地直出

### 1. 全领域预置旗舰分镜一览（8 套预设 · 均已注册至 `VOXEL_VIDEO_PRESETS` 与 `remotion-studio`）

| Remotion CompId | Preset ID | 画幅与主题 | 导演模式 | 适用赛道与样片内容 |
| :--- | :--- | :--- | :--- | :--- |
| **`ScienceExplainer16x9`** | `science-explainer` | `16:9` · `dawn` / `obsidian` | `morph-hammer` | **硬核科普**：GPU 算力与显存墙 5 步拆解（解剖 → 漏斗 → 飞轮 → 象限 → 3D 柱阵） |
| **`BusinessCommentary16x9`** | `business-commentary` | `16:9` · `parchment` | `world-3d` | **商业深度解说**：顶级平台增长护城河一镜到底（卷宗 → 编年史 → 象限 → 飞轮 → 3D 柱阵） |
| **`ExplainerShort9x16`** | `explainer-short` | `9:16` · `parchment` | `morph-hammer` | **全领域爆款科普竖屏**：30 秒看懂顶级产品为何越滚越强（卷宗 → 解剖 → 飞轮 → 漏斗 → 3D 柱阵） |
| `MorphHammerReview16x9` | `morph-hammer-review` | `16:9` · `dawn` | `morph-hammer` | AI/Agent 深度评测 · 视觉锤横屏旗舰 |
| `MorphHammerShort9x16` | `morph-hammer-short` | `9:16` · `parchment` | `morph-hammer` | AI/Agent 爆款短视频 · 视觉锤竖屏旗舰 |
| `ClaudeReview16x9` | `claude-review` | `16:9` · `dawn` | `world-3d` | Claude Code 真实工程接管 · 一镜到底横屏 |
| `ClaudeWorkflow9x16` | `vertical-short` | `9:16` · `parchment` | `world-3d` | Claude 高手工作流 · 竖屏短视频 |
| `ArenaBenchmark16x9` | `arena-benchmark` | `16:9` · `hidden` | `world-3d` | 多模型同题跑分横评对比 |

### 2. 内置 Remotion 工程渲染（推荐 · 1080p H.265 · `remotion-studio/`）

仓库内置隔离的 `remotion-studio/` Remotion 工程（不污染根 `package.json` 零外部依赖约束），支持本机或远程独立 GPU 硬件编码快速直出 1080p 有声成片：

```bash
# 1. 有声成品流水线（5 套旗舰预设）：配置 .env.local 中的 INDEXTTS2_URL 后执行
node scripts/synthesize_voiceover.mjs

# （可选）若需为其余无旁白预设生成纯动感 BGM + 确定性 Voxel 音效轨：
# node scripts/emit_sample_sfx.mjs

# 2. 安装 Remotion 工程依赖并导出 1080p H.265 成片（自动读取 manifest.json 精确锁帧并开启同步字幕）
pnpm --dir remotion-studio install
pnpm --dir remotion-studio exec remotion render ScienceExplainer16x9 ../out/01-science-explainer-16x9.mp4 --codec h265
pnpm --dir remotion-studio exec remotion render BusinessCommentary16x9 ../out/02-business-commentary-16x9.mp4 --codec h265
pnpm --dir remotion-studio exec remotion render ExplainerShort9x16 ../out/03-explainer-short-9x16.mp4 --codec h265

# AI/Agent 赛道有声旗舰样片
pnpm --dir remotion-studio exec remotion render MorphHammerReview16x9 ../out/04-ai-review-morph-16x9.mp4 --codec h265
pnpm --dir remotion-studio exec remotion render MorphHammerShort9x16 ../out/05-ai-workflow-morph-9x16.mp4 --codec h265

# 纯视觉/无旁白工程演示预设
pnpm --dir remotion-studio exec remotion render ClaudeReview16x9 ../out/claude-review-16x9.mp4 --codec h265
pnpm --dir remotion-studio exec remotion render ClaudeWorkflow9x16 ../out/claude-workflow-9x16.mp4 --codec h265
```

### 3. 开源全平台双擎渲染器与交互式导演工作站（`pnpm studio` & `scripts/render_video.mjs`）

为了让所有开源用户在任何环境下都能零门槛审片、精修与出片，本仓库内置了 **100% 纯 TypeScript 零第三方依赖的无头导演内核（`src/lib/video/director/`）** 与双擎导出链路（零 MPL/LGPL 传染依赖，纯正 MIT）：

- **非破坏性人机协同补丁（`DirectorPatchSpec`）**：所有手动调整（鼠标手部微弧 `apexOffset`、点击落点、单幕时长微调、3D 机位俯仰/偏航/缩放偏置 `rigOffset`、局部聚光放大镜 `focusLoupe`、`I/O` 区间）均通过稳定语义 ID 独立存储，AI 续改剧本绝不覆盖人工精修。
- **物理运动学指针与速度声像拟音（`kinematics.ts`）**：`ActionCursor` 原生采用 Fitts 定律非对称加减速、法向拱度样条弧线、速度自适应倾角、点击驻留回弹，以及背包装备/芯片拖拽时的**二阶临界阻尼摆锤物理**；音效引擎从运动速率包络与屏幕横坐标自动推算空间立体声像 `Pan (-0.48..+0.48)`，并内置高频晶音防轰炸节流器（`governAudioCueDensity`）。
- **DOM/3D 语义帧钉批注与 AI 返修工单（`StagePin`）**：在导演台暂停并拖框或点击问题区域，自动嗅探命中的 React 母版组件路径、图标名、文本内容及越界/安全区侵入诊断，一键复制 **Markdown 语义工单** 或 **审片拼图 PNG** 发给 AI 精准定位返修。
- **内容寻址轻量版本栈（`TakeLedger`）**：基于同步 64-bit 确定性指纹 `takeHash`（`T01..Tn`），单个快照仅数 KB，支持同帧左右分屏 A/B 对比与无损回滚，导出前支持 `--confirm <takeHash>` 锁版校验。
- **零环境离线审片单页（`Proof-Txx.html`）**：无需后端即可在网页端一键下载内嵌立体声配乐与帧钉批注器的单文件 HTML，双击 `file://` 即可离线审片。

```bash
# 启动独立全屏视频剪辑台 VoxelCut Studio（http://127.0.0.1:4399/?studio=1；组件库成品样片展示页位于 /#videostudio）
# 支持新建工程、21 套母版自由拼装、右侧表单实时改文案与数据、一键触发 IndexTTS2 配音锁帧、网页流式直出 MP4 与 .director-workspace 自动留版
pnpm studio

# 双擎智能直出：有 FFmpeg 自动走 H.265 母带；无 FFmpeg 自动启用 Chrome 原生 WebCodecs + 纯 TS MIT muxToIsoMp4 封装！
node scripts/render_video.mjs --preset science-explainer --aspect 16:9 --theme dawn --fps 30 --engine auto --out out/science-explainer-16x9.mp4

# 显式指定零 FFmpeg WebCodecs MIT 引擎 + 区间导出 + 版本指纹确认锁
node scripts/render_video.mjs --preset business-commentary --engine webcodecs --range 0:120 --resolution 1080p --out out/business-intro.mp4

# 渲染自定义分镜 JSON + 非破坏性人工精修补丁 Patch
node scripts/render_video.mjs --storyboard ./my-explainer.json --patch ./.director-workspace/my-explainer.patch.json --resolution 1080p --out out/my-explainer.mp4
```

### 4. 在自定义 Remotion 项目中接入

使用 `McUiProvider` 的 `resolveAsset` 透传 `staticFile`，即可让全部体素 PNG 图标在 Remotion 打包产物中零配置加载：

```tsx
import { staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { McUiProvider } from "voxel-mc-ui";
import { StoryboardPlayer, PRESET_SCIENCE_EXPLAINER_16X9 } from "voxel-mc-ui/video";
import "voxel-mc-ui/styles.css";

export const ScienceExplainerComp: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <McUiProvider
      preset="video"
      theme={PRESET_SCIENCE_EXPLAINER_16X9.theme}
      resolveAsset={(p) => staticFile(p.replace(/^\/+/, ""))}
    >
      <StoryboardPlayer
        storyboard={PRESET_SCIENCE_EXPLAINER_16X9}
        frame={frame}
        fps={fps}
        fixedViewport
      />
    </McUiProvider>
  );
};
```
