---
name: voxel-mc-video
description: 将 AI/Agent 评测、硬核科普、历史人物解说或商业财经系统论口播稿，编译为 VoxelMC UI v4.0 全领域 21 套象形情景分镜 JSON，并一键渲染为带确定性程序音效的 16:9 横屏或 9:16 竖屏 MP4。拒绝文案大字报。
---

# VoxelMC 全领域视频情景导演 Skill（21 套母版）

使用 **VoxelMC UI v4.0** 原生体素美学（五材边框、7 套日夜主题、319 枚像素图标含 81 枚官方品牌像素徽标与 54 枚硬核科普/商业/视频/历史/隐喻图标、确定性离线程序音效与双 3D 导演引擎），把 **AI/Agent 评测、硬核科普、历史/事件/人物解说、商业财经系统论** 口播稿编译为**“盖住字幕也能看懂因果与机制”**的象形化演示视频。

---

## 必须遵守的铁律

1. **全领域象形路由铁律（绝不做大字报 PPT）**：
   - 严禁把口播文案直接抄成要点列表卡片；无配音片段保持 `showSubtitles: false`，有旁白成片开启 `showSubtitles: true` 在底部安全区渲染精简播音字幕条。
   - **硬核科普**：拆解内部构造用 `anatomy-cutaway`，拆解能量/算力/转化损耗用 `funnel-flow`。
   - **历史 / 人物 / 辟谣**：发展演进与转折用 `timeline-chronicle`，卷宗档案/证据连线/辟谣定性用 `evidence-dossier`。
   - **商业 / 财经 / 选型**：增长闭环与复利回路由 `causal-flywheel` 演出来，竞争格局与路线取舍用 `matrix-quadrant`。
   - **AI / Agent 实操**：终端敲命令用 `terminal-session`，新旧工作流对比用 `workspace-simulation`，IDE 扫漏洞打补丁用 `code-editor`。
2. **双 3D 导演架构按需切换**：
   - `cameraMode: "morph-hammer"`（**AE 3D 视觉锤形变导演**）：严格三阶段零穿模——上一幕 AE 甩镜钻入并提前归零 → 独立 2D 合成层零穿模视觉锤形变室（速度线 + 冲击波）→ 下一幕爆发拉回砸停。支持 **7 种物理视觉锤**：`skill-rack` / `emerald-patch` / `energy-bar` / `voxel-bricks`（无缝长高成 `voxel-3d-chart`）/ `gear-core` / `dossier-seal` / `crown-emblem`。横屏统一标准真 `16:9` 内舞台 `1536×864`。
   - `cameraMode: "world-3d"`（**无限画布一镜到底**）：各工位自测量贴合雕刻底座并由发光红石/翡翠导轨串联，横屏统一标准真 `16:9` 满高构图 `1520×856`，适合商业深度解说、宏观历史与架构全景。
   - 仅在需要平面切镜时使用 `cameraMode: "sequence"`。
3. **先查 21 套目录再选镜头**：打开 `public/video-catalog.json`（或 `dist-lib/video-catalog.json`），跨 `creator`（2）/ `agent`（9）/ `explainer`（6）/ `benchmark`（4）共 **21 套母版**按 `narrativeIntent` 与 `visualChange` 选型，严格遵守 `charBudgets` 字数上限，避免爆框。
4. **坚持 VoxelMC 原生视觉基因**：只通过 `theme`（`dawn` / `hidden` / `spring` / `summer` / `autumn` / `parchment` / `sandstone`）切换日夜皮肤；深色终端/代码框内显式使用高对比亮色文字。
5. **原生双画幅与诚实数据**：明确目标为 `16:9`（B站/YouTube）或 `9:16`（视频号/抖音/小红书），所有组件自动重排并避开字幕安全区；未提供真实数据时标注“示意数据”或省略绝对数字。

---

## 全领域口播 → 象形镜头路由速查表（21 套母版）

| 赛道 | 口播核心表达 | 选用 `type`（组件） | 推荐视觉锤 |
| :--- | :--- | :--- | :--- |
| **硬核科普** | 芯片 / GPU / AI 架构 / 医学 / 工程 3D 分层剖开 | `anatomy-cutaway`（`AnatomyCutawayScene`） | `gear-core` / `energy-bar` |
| **硬核科普** | 能量效率 / 算力利用率 / 转化率 / 成本逐级损耗 | `funnel-flow`（`FunnelFlowScene`） | `energy-bar` → `voxel-bricks` |
| **历史 / 事件** | 人物生平 / 科技史 / 品牌兴衰 / 关键转折年份 | `timeline-chronicle`（`TimelineChronicleScene`） | `dossier-seal` |
| **人物 / 辟谣** | 案件 / 人物 / 财报卷宗、三条线索连线与盖章定性 | `evidence-dossier`（`EvidenceDossierScene`） | `dossier-seal` |
| **商业 / 财经** | 商业模式 / 增长飞轮 / 经济学正反馈 / 习惯回路 | `causal-flywheel`（`CausalFlywheelScene`） | `gear-core` |
| **商业 / 选型** | 2×2 竞争格局 / 技术选型 / 产品横评 / 风险收益矩阵 | `matrix-quadrant`（`MatrixQuadrantScene`） | `dossier-seal` / `voxel-bricks` |
| **通用钩子** | 章节定调开场 / 破除常见认知误区 | `chapter-bumper` / `concept-reframe` | `crown-emblem` / `dossier-seal` |
| **AI / Agent** | 终端敲命令 / 新旧双窗口对比 / IDE 自动打补丁 | `terminal-session` / `workspace-simulation` / `code-editor` | `skill-rack` / `emerald-patch` |
| **AI / Agent** | 喂上下文 / 思考蓄力 / 工具链自愈 / 审批 / 分身 / Diff 收拢 | `agent-composer` / `agent-thinking` / `tool-circuit` / `approval-gate` / `subagent-chorus` / `diff-to-outcome` | `skill-rack` / `energy-bar` / `emerald-patch` |
| **横评 / 3D数据** | 同题竞速 / 柱状对比 / 真 3D 体素柱阵 / 改造前后擦除 | `arena-duel` / `measured-bars` / `voxel-3d-chart` / `before-after-wipe` | `voxel-bricks` / `crown-emblem` |

### 专项像素图标速选（优先使用贴合题材的图标，杜绝拿 RPG 装备硬凑）

- **AI 大模型（`ai_models`）**：`ai_claude` / `ai_deepseek` / `ai_openai` / `ai_gemini` / `ai_grok` / `ai_qwen` / `ai_kimi` / `ai_doubao` / `ai_meta`
- **AI 工具流（`ai_tools`）**：`tool_cursor` / `tool_copilot` / `tool_midjourney` / `tool_vscode` / `tool_ollama` / `tool_n8n` / `tool_dify` / `tool_huggingface` / `tool_comfyui`
- **AI 生态与平台（`ai_ecosystem` / `ai_platforms`）**：`eco_perplexity` / `eco_coze` / `eco_mcp` / `eco_obsidian` / `eco_notion` / `eco_docker` / `eco_jimeng` / `eco_kling` / `eco_claudecode` / `plat_zhipu` / `plat_minimax` / `plat_github` / `plat_manus` / `plat_windsurf` / `plat_suno` / `plat_runway` / `plat_vidu` / `plat_langchain`
- **AI 科普与架构（`ai_concepts`）**：`concept_neural_net` / `concept_gpu_card` / `concept_vram_wall` / `concept_token_cubes` / `concept_vector_space` / `concept_agent_brain` / `concept_mcp_plug` / `concept_context_window` / `concept_model_weights`
- **硬核科普与工程（`science_tech`）**：`sci_wafer_die` / `sci_atom_quantum` / `sci_energy_funnel` / `sci_cooling_fan` / `sci_fiber_optic` / `sci_oscilloscope` / `sci_prism_light` / `sci_microscope` / `sci_battery_cell`
- **商业财经与历史（`business_insight` / `history_world`）**：`biz_flywheel` / `biz_moat_castle` / `biz_candlestick` / `biz_balance_scale` / `biz_dossier_folder` / `biz_wax_seal` / `biz_magnifier_clue` / `biz_pyramid_tier` / `biz_money_vault` / `hist_pillar_temple` / `hist_ancient_scroll` / `hist_pocket_watch` / `hist_chess_king` / `hist_sailing_ship` / `hist_lighthouse` / `hist_chronicle_book` / `hist_monument_arch` / `hist_bridge_link`
- **视频创作符号（`creator_video`）**：`vid_microphone` / `vid_timeline_cut` / `vid_ab_slider` / `vid_alert_siren` / `vid_target_bullseye` / `vid_mindmap_tree` / `vid_stopwatch` / `vid_checklist_board` / `vid_bomb_pitfall`
- **语言框架与云原生（`dev_languages` / `cloud_infra`）**：`lang_python` / `lang_typescript` / `lang_javascript` / `lang_rust` / `lang_go` / `lang_react` / `lang_nextjs` / `lang_vue` / `lang_tailwind` / `infra_postgresql` / `infra_kubernetes` / `infra_redis` / `infra_supabase` / `infra_vercel` / `infra_cloudflare` / `infra_aws` / `infra_linux` / `infra_nodejs`
- **创作软件、芯片系统与开源引擎（`creator_apps` / `os_hardware` / `oss_engines`）**：`app_figma` / `app_raycast` / `app_ffmpeg` / `app_remotion` / `app_capcut` / `app_blender` / `app_obs` / `app_linear` / `app_slack` / `hw_nvidia` / `hw_apple` / `hw_windows` / `hw_android` / `hw_chrome` / `hw_amd` / `hw_intel` / `hw_raspberrypi` / `hw_tailscale` / `oss_vite` / `oss_vitest` / `oss_bun` / `oss_tauri` / `oss_electron` / `oss_godot` / `oss_unity` / `oss_unreal` / `oss_openrouter`
- **跨学科科普隐喻（`explainer_metaphors`）**：`exp_dna_helix` / `exp_planet_ring` / `exp_robot_arm` / `exp_firewall_shield` / `exp_magnet_growth` / `exp_iceberg_depth` / `exp_domino_chain` / `exp_filter_sieve` / `exp_trophy_podium`

---

## 工作流与一键渲染命令

1. **拆解语义拍（4–8 拍）**：按赛道选出节奏闭环（如科普：`anatomy-cutaway` → `funnel-flow` → `causal-flywheel` → `matrix-quadrant` → `voxel-3d-chart`；商业/历史：`evidence-dossier` → `timeline-chronicle` → `matrix-quadrant` → `causal-flywheel` → `voxel-3d-chart`）。
2. **编写 `storyboard.json`**：
   - 字段结构对齐 `VoxelVideoStoryboard`（参考 `src/lib/video/presets.ts`）。
   - 控制每幕 `durationFrames`（30fps 下通常 `105–135` 帧，即 `3.5s–4.5s`），给高潮帧加 `cameraShakeFrames`，在 `morph-hammer` 模式下配置 `morphHammer`（含 `voxel-bricks` 的 `brickCount` 匹配下幕 `voxel-3d-chart` 柱数）。
3. **成品级有声视频一键流水线（IndexTTS2 配音 + 声画同步锁帧 + 低音量侧链闪避动感 BGM + Remotion H.265 直出）**：
   - **优先调用 IndexTTS2 合成 + `remotion-studio/` 渲染（1080p H.265，可搭配任意支持 GPU 的 Remotion 渲染机加速）**：
     ```bash
     # 1) IndexTTS2 配音 + 声画同步锁帧 + 低音量侧链闪避动感 BGM 混音：
     #    先在 .env.local 配置 INDEXTTS2_URL（参考 .env.example），再执行：
     #    自动读取 INDEXTTS2_URL（支持 307 跳转）-> 逐幕合成旁白 -> FFmpeg 1.12x 播音级响度精修
     #    -> 生成 public/voiceovers/manifest.json 锁死每幕精确帧数
     #    -> 自动以 bgmVolume: 0.26 + 人声侧链闪避 -4.7 dB 混出 public/sfx/<preset>.wav
     node scripts/synthesize_voiceover.mjs

     # （可选：仅需纯无旁白 BGM + Voxel 音效轨时运行 node scripts/emit_sample_sfx.mjs）

     # 2) 使用 remotion-studio 导出 1080p H.265 成片（自动读取 manifest.json 精确锁帧并透传同步字幕）
     pnpm --dir remotion-studio exec remotion render ScienceExplainer16x9 ../out/01-science-explainer-16x9.mp4 --codec h265
     pnpm --dir remotion-studio exec remotion render BusinessCommentary16x9 ../out/02-business-commentary-16x9.mp4 --codec h265
     pnpm --dir remotion-studio exec remotion render ExplainerShort9x16 ../out/03-explainer-short-9x16.mp4 --codec h265

     # AI/Agent 赛道有声旗舰预设
     pnpm --dir remotion-studio exec remotion render MorphHammerReview16x9 ../out/04-ai-review-morph-16x9.mp4 --codec h265
     pnpm --dir remotion-studio exec remotion render MorphHammerShort9x16 ../out/05-ai-workflow-morph-9x16.mp4 --codec h265

     # 无旁白纯工程演示预设
     pnpm --dir remotion-studio exec remotion render ClaudeReview16x9 ../out/claude-review-16x9.mp4 --codec h265
     pnpm --dir remotion-studio exec remotion render ClaudeWorkflow9x16 ../out/claude-workflow-9x16.mp4 --codec h265
     ```
   - **开源全平台双擎渲染与交互式导演台（零 FFmpeg 亦可直出 MP4）**：
     ```bash
     # 独立全屏视频剪辑台 VoxelCut Studio（http://127.0.0.1:4399/?studio=1）：支持新建/导入工程、21 套母版增删改、右侧表单实时改字/数据、一键 IndexTTS2 配音锁帧、四轨时间轴、舞台直拖鼠标弧线、语义帧钉工单与网页直出 MP4
     pnpm studio

     # 命令行双擎直出（--engine auto：有 FFmpeg 自动走 H.265；无 FFmpeg 自动走 Chrome WebCodecs + 纯 TS MIT MP4 封装器）
     node scripts/render_video.mjs \
       --preset science-explainer \
       --aspect 16:9 \
       --theme dawn \
       --fps 30 \
       --engine auto \
       --out ./out/science-explainer-16x9.mp4
     ```
     （自定义分镜改用 `--storyboard ./storyboard.json`；若用户已在导演台手调过轨迹或机位，附带 `--patch ./.director-workspace/<id>.patch.json` 与 `--confirm <takeHash>`，**修改分镜时务必保留原 `scene.id` 与指针 `waypoint.id`，严禁清空用户的非破坏性 `patch.json` 手调数据**；收到导演台导出的「语义帧钉返修工单」时，直接按工单中的 `Scene#XX[id:type] > Component` 路径精准返修。）
4. **抽帧审片与声画核验**：渲染后用 `ffmpeg` 抽关键帧检查零穿模形变、真 `16:9` 满高构图、安全区字幕条无遮挡与像素图标完整加载，并用 `ffprobe` 确认 `hevc` 视频轨、`aac` 有声主轨与 `public/voiceovers/manifest.json` 帧数一致。
