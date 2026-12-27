import React, { useMemo, useState } from "react";
import {
  CloudVeilTransition,
  CollisionTitleBar,
  LootDropCard,
  MC_SOUND_CATALOG,
  McStoneButton,
  PixelBadge,
  PixelCardFrame,
  PixelIcon,
  PixelInput,
  PixelPlaque,
  PixelShutterWipe,
  PixelSlider,
  SegmentedControl,
  computeLootDropPhysics,
  computeShoulderBumpPhysics,
  useMcUi,
} from "../../lib";
import type { SoundEffectId } from "../../lib";
import { SectionHeader } from "../SectionHeader";

type SpeedOption = "1" | "0.5" | "0.25";

const STATE_COLUMNS = [
  { id: "idle", label: "Idle 静息" },
  { id: "hover", label: "Hover 悬停" },
  { id: "active", label: "Active 按压" },
  { id: "focus", label: "Focus 聚焦" },
  { id: "loading", label: "Loading 加载" },
  { id: "disabled", label: "Disabled 禁用" },
  { id: "error", label: "Error 警报" },
] as const;

export const MotionSfxLabSection: React.FC = () => {
  const { playSound } = useMcUi();

  // Loot drop scrubber state
  const [lootScrubMode, setLootScrubMode] = useState(true);
  const [lootFrame, setLootFrame] = useState(16);
  const [lootSpeed, setLootSpeed] = useState<SpeedOption>("1");
  const [lootReplayKey, setLootReplayKey] = useState(1);

  // Shoulder-bump scrubber state
  const [bumpFrame, setBumpFrame] = useState(34);

  // Transition lab state
  const [shutterTrigger, setShutterTrigger] = useState(0);
  const [shutterVariant, setShutterVariant] = useState<"standard" | "hidden">("standard");
  const [cloudTrigger, setCloudTrigger] = useState(0);
  const [cloudVariant, setCloudVariant] = useState<"standard" | "hidden">("standard");

  // Soundboard active highlight
  const [playingSfx, setPlayingSfx] = useState<SoundEffectId | null>(null);

  const lootPhysics = useMemo(() => computeLootDropPhysics(lootFrame), [lootFrame]);
  const bumpPhysics = useMemo(
    () => computeShoulderBumpPhysics(bumpFrame - 28, 60),
    [bumpFrame]
  );

  const triggerSfx = (id: SoundEffectId, channel: "ui" | "sfx") => {
    playSound(id, channel);
    setPlayingSfx(id);
    window.setTimeout(() => {
      setPlayingSfx((cur) => (cur === id ? null : cur));
    }, 320);
  };

  return (
    <div className="wb-stack" style={{ gap: 22 }}>
      <SectionHeader
        icon="hud_idea_cheer"
        eyebrow="03 · INTERACTION, MOTION & SFX LAB"
        title="交互状态矩阵、物理动效实验室与 18 键双通道音效板"
        description="把原本只能靠感觉调试的微交互变成可逐帧审查的实验室：7 态控件矩阵、LootDrop 抛物线物理逐帧滑块、四拍肩撞挤压逐帧检查器、快门/穿云转场沙盒，以及完整 18 枚（UI 通道 / SFX 战斗通道）Web Audio 程序化合成音效板。"
        badgeText="DETERMINISTIC FRAME LAB"
      />

      {/* 1. 7-State Interaction Matrix */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>
              1. 七态交互矩阵（Idle / Hover / Active / Focus / Loading / Disabled / Error）
            </span>
            <PixelBadge variant="info" size="sm">
              并排可视化审校
            </PixelBadge>
          </div>
        }
      >
        <div className="wb-grid-auto-md" style={{ gap: 12 }}>
          {STATE_COLUMNS.map((col) => (
            <div key={col.id} className="wb-state-cell">
              <span className="wb-state-tag">{col.label}</span>

              <McStoneButton
                size="sm"
                fullWidth
                variant={col.id === "error" ? "redstone" : "stone"}
                label={col.id === "loading" ? "锻造中" : "石钮样本"}
                hovered={col.id === "hover"}
                pressed={col.id === "active"}
                focused={col.id === "focus"}
                loading={col.id === "loading"}
                disabled={col.id === "disabled"}
                error={col.id === "error"}
              />

              <PixelInput
                size="sm"
                placeholder="输入框样本"
                defaultValue={col.id === "error" ? "invalid@" : "VoxelMC"}
                disabled={col.id === "disabled"}
                error={col.id === "error" ? "校验失败" : undefined}
                readOnly={col.id === "hover" || col.id === "active"}
              />

              <PixelPlaque
                interactive={col.id !== "disabled"}
                disabled={col.id === "disabled"}
                hovered={col.id === "hover"}
                pressed={col.id === "active"}
                flash={col.id === "focus" ? 0.25 : 0}
                accentColor={col.id === "error" ? "#EF5350" : undefined}
                padding="7px 10px"
                style={{
                  opacity: col.id === "disabled" ? 0.5 : 1,
                  fontSize: 12,
                  fontWeight: 700,
                  textAlign: "center",
                }}
              >
                {col.id === "loading"
                  ? "⏳ 青岩同步中"
                  : col.id === "error"
                    ? "⚠ 异常警报"
                    : "青岩牌匾"}
              </PixelPlaque>
            </div>
          ))}
        </div>
      </PixelCardFrame>

      {/* 2. Physical Loot Drop Scrubber Lab */}
      <PixelCardFrame
        mode="gilded"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>
              2. 物理抛物线掉落逐帧实验室 · LootDropCard (0..120 frames)
            </span>
            <div className="wb-row" style={{ gap: 8 }}>
              <SegmentedControl<SpeedOption>
                size="sm"
                accent="gold"
                value={lootSpeed}
                onChange={(v) => {
                  setLootSpeed(v);
                  setLootScrubMode(false);
                  setLootReplayKey((k) => k + 1);
                }}
                options={[
                  { value: "1", label: "1x" },
                  { value: "0.5", label: "0.5x" },
                  { value: "0.25", label: "0.25x" },
                ]}
              />
              <McStoneButton
                size="sm"
                variant={lootScrubMode ? "amethyst" : "emerald"}
                label={lootScrubMode ? "切至实时播放" : "切至逐帧暂停"}
                onClick={() => {
                  const next = !lootScrubMode;
                  setLootScrubMode(next);
                  if (!next) setLootReplayKey((k) => k + 1);
                }}
              />
            </div>
          </div>
        }
      >
        <div className="wb-grid-2" style={{ alignItems: "center" }}>
          <div
            className="wb-preview-stage"
            style={{
              minHeight: 248,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <LootDropCard
              icon="hud_diamond"
              rarity="hidden"
              badge="物理样本"
              categoryLabel="FRAME SCRUB"
              segments={[
                { text: "抛物线 " },
                { text: "六段挤压回弹", highlight: true, color: "purple" },
                { text: " 实时采样" },
              ]}
              frame={lootScrubMode ? lootFrame : undefined}
              speedScale={Number(lootSpeed)}
              replayKey={lootReplayKey}
              showDebugBadge
            />
          </div>

          <div className="wb-stack" style={{ gap: 14 }}>
            <PixelSlider
              label="控制帧号 (frame)"
              min={0}
              max={120}
              step={1}
              value={lootFrame}
              onChange={(v) => {
                setLootScrubMode(true);
                setLootFrame(v);
              }}
              unit=" f"
              accent="amethyst"
            />

            <div className="wb-grid-2" style={{ gap: 10 }}>
              {[
                { k: "当前阶段 phase", v: lootPhysics.phase, c: "#C59BFF" },
                { k: "垂直位移 dy", v: `${lootPhysics.dy.toFixed(1)} px`, c: "#6BFFEC" },
                {
                  k: "形变缩放 scaleX / Y",
                  v: `${lootPhysics.scaleX.toFixed(2)} / ${lootPhysics.scaleY.toFixed(2)}`,
                  c: "#FFD54F",
                },
                { k: "倾角 rotateDeg", v: `${lootPhysics.rotateDeg.toFixed(1)}°`, c: "#5AF0A4" },
              ].map((m) => (
                <div
                  key={m.k}
                  style={{
                    padding: "10px 12px",
                    background: "rgba(0,0,0,0.38)",
                    border: "2px solid #0c100d",
                  }}
                >
                  <div style={{ fontSize: 11, color: "var(--mc-text-muted)" }}>{m.k}</div>
                  <div
                    style={{
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 14,
                      fontWeight: 900,
                      color: m.c,
                      marginTop: 4,
                    }}
                  >
                    {m.v}
                  </div>
                </div>
              ))}
            </div>

            <div className="wb-row" style={{ gap: 6 }}>
              {[
                { label: "抛起 f2", f: 2 },
                { label: "着地挤压 f15", f: 15 },
                { label: "一弹峰 f19", f: 19 },
                { label: "二弹峰 f28", f: 28 },
                { label: "悬浮 f64", f: 64 },
              ].map((p) => (
                <McStoneButton
                  key={p.f}
                  size="sm"
                  variant="plaque"
                  label={p.label}
                  onClick={() => {
                    setLootScrubMode(true);
                    setLootFrame(p.f);
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </PixelCardFrame>

      {/* 3. Four-Beat Shoulder-Bump Scrubber Lab */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>
              3. 四拍肩撞编排逐帧检查器 · CollisionTitleBar (0..120 frames, unlockFrame = 28)
            </span>
            <PixelBadge variant="legendary" size="sm" marquee={false}>
              16% 挤压 · -11° 反弹
            </PixelBadge>
          </div>
        }
      >
        <div className="wb-stack" style={{ gap: 14 }}>
          <div
            className="wb-preview-stage"
            style={{
              minHeight: 154,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <CollisionTitleBar
              badgeValue="03"
              badgeUnit="拍"
              prefixLabel="SHOULDER BUMP"
              title="撞击挤压物理编排"
              subtitle="拖动下方帧滑块观察撞击瞬间 (f30–f44)"
              unlocked={true}
              unlockFrame={28}
              frame={bumpFrame}
              soundOnUnlock={false}
              crestSize={86}
            />
          </div>

          <PixelSlider
            label="编排帧号 (frame)"
            min={0}
            max={120}
            step={1}
            value={bumpFrame}
            onChange={setBumpFrame}
            unit=" f"
            accent="gold"
          />

          <div className="wb-grid-4" style={{ gap: 10 }}>
            {[
              { k: "位移进度 nudge", v: bumpPhysics.nudgeProgress.toFixed(3), c: "#FFD54F" },
              {
                k: "徽章缩放 scaleX/Y",
                v: `${bumpPhysics.crestScaleX.toFixed(2)} / ${bumpPhysics.crestScaleY.toFixed(2)}`,
                c: "#6BFFEC",
              },
              { k: "反冲倾角 rotate", v: `${bumpPhysics.crestRotateDeg.toFixed(1)}°`, c: "#FF8AE2" },
              { k: "白闪强度 flash", v: bumpPhysics.bumpFlash.toFixed(2), c: "#5AF0A4" },
            ].map((item) => (
              <div
                key={item.k}
                style={{
                  padding: "8px 10px",
                  background: "rgba(0,0,0,0.36)",
                  border: "2px solid #0c100d",
                }}
              >
                <div style={{ fontSize: 10.5, color: "var(--mc-text-muted)" }}>{item.k}</div>
                <div
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 13,
                    fontWeight: 900,
                    color: item.c,
                    marginTop: 2,
                  }}
                >
                  {item.v}
                </div>
              </div>
            ))}
          </div>
        </div>
      </PixelCardFrame>

      {/* 4. Transition Lab */}
      <PixelCardFrame
        mode="standard"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>
              4. 过场转场沙盒 · PixelShutterWipe & CloudVeilTransition
            </span>
          </div>
        }
      >
        <div className="wb-grid-2">
          <div className="wb-stack" style={{ gap: 10 }}>
            <div className="wb-row" style={{ gap: 8 }}>
              <McStoneButton
                size="sm"
                variant="emerald"
                leftIcon="play"
                label="标准快门切镜"
                onClick={() => {
                  setShutterVariant("standard");
                  setShutterTrigger((k) => k + 1);
                  playSound("click");
                }}
              />
              <McStoneButton
                size="sm"
                variant="amethyst"
                leftIcon="sparkle"
                label="紫金秘境快门"
                onClick={() => {
                  setShutterVariant("hidden");
                  setShutterTrigger((k) => k + 1);
                  playSound("hidden_portal");
                }}
              />
            </div>
            <div
              className="wb-preview-stage"
              style={{
                height: 150,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <PixelIcon name="hud_miner_pickaxe" size={32} />
              <div style={{ fontSize: 13, fontWeight: 800 }}>12×7 对角像素快门预览区</div>
              <div style={{ fontSize: 11.5, color: "var(--mc-text-muted)" }}>
                中点处爆发中心扫光并回调 onMidpoint()
              </div>
              <PixelShutterWipe
                triggerKey={shutterTrigger}
                variant={shutterVariant}
                fullScreen={false}
              />
            </div>
          </div>

          <div className="wb-stack" style={{ gap: 10 }}>
            <div className="wb-row" style={{ gap: 8 }}>
              <McStoneButton
                size="sm"
                variant="plaque"
                leftIcon="play"
                label="标准穿云帷幕"
                onClick={() => {
                  setCloudVariant("standard");
                  setCloudTrigger((k) => k + 1);
                }}
              />
              <McStoneButton
                size="sm"
                variant="amethyst"
                leftIcon="sparkle"
                label="秘境紫雾穿云"
                onClick={() => {
                  setCloudVariant("hidden");
                  setCloudTrigger((k) => k + 1);
                }}
              />
            </div>
            <div
              className="wb-preview-stage"
              style={{
                height: 150,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <PixelIcon name="sky_flight" size={32} />
              <div style={{ fontSize: 13, fontWeight: 800 }}>穿云拨雾转场预览区</div>
              <div style={{ fontSize: 11.5, color: "var(--mc-text-muted)" }}>
                自动播放低频包络调制风声 (cloud_whoosh)
              </div>
              <CloudVeilTransition
                triggerKey={cloudTrigger}
                variant={cloudVariant}
                fullScreen={false}
              />
            </div>
          </div>
        </div>
      </PixelCardFrame>

      {/* 5. 18-Key Procedural RPG Soundboard */}
      <PixelCardFrame
        mode="hidden"
        header={
          <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontWeight: 800, fontSize: 13 }}>
              5. 18 键 Web Audio 程序化 RPG 音效板（MC_SOUND_CATALOG · 双通道混音）
            </span>
            <div className="wb-row" style={{ gap: 6 }}>
              <PixelBadge variant="info" size="sm">
                UI: {MC_SOUND_CATALOG.filter((s) => s.channel === "ui").length}
              </PixelBadge>
              <PixelBadge variant="warning" size="sm">
                SFX: {MC_SOUND_CATALOG.filter((s) => s.channel === "sfx").length}
              </PixelBadge>
              <PixelBadge variant="hidden" size="sm">
                含 v2.0 战斗/锻造音效
              </PixelBadge>
            </div>
          </div>
        }
      >
        <div className="wb-grid-auto-lg" style={{ gap: 12 }}>
          {MC_SOUND_CATALOG.map((sfx) => {
            const isPlaying = playingSfx === sfx.id;
            const isCombatNew = [
              "hit_impact",
              "crit_slash",
              "heal_chime",
              "craft_anvil",
              "coin_buy",
            ].includes(sfx.id);
            return (
              <button
                key={sfx.id}
                type="button"
                className="wb-sfx-key mc-focusable"
                data-playing={isPlaying ? "true" : "false"}
                onClick={() => triggerSfx(sfx.id, sfx.channel)}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 6,
                    width: "100%",
                  }}
                >
                  <span style={{ fontSize: 13.5, fontWeight: 900, color: "#fff" }}>
                    ▶ {sfx.label}
                  </span>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <span
                      style={{
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: 9.5,
                        fontWeight: 900,
                        letterSpacing: "0.04em",
                        textTransform: "uppercase",
                        padding: "1px 5px",
                        color: sfx.channel === "sfx" ? "#141004" : "#0A1A1E",
                        background: sfx.channel === "sfx" ? "#FFD54F" : "#6BFFEC",
                        border: "1px solid #0A1011",
                      }}
                    >
                      {sfx.channel.toUpperCase()}
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--mc-font-mono)",
                        fontSize: 10.5,
                        color: "#FFD54F",
                        padding: "1px 6px",
                        background: "rgba(0,0,0,0.45)",
                        border: "1px solid rgba(255,213,79,0.4)",
                      }}
                    >
                      {sfx.durationSec.toFixed(2)}s
                    </span>
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 11,
                    color: "#6BFFEC",
                  }}
                >
                  <span>{sfx.id}</span>
                  {isCombatNew && (
                    <span
                      style={{
                        fontSize: 9.5,
                        fontWeight: 900,
                        color: "#0C100D",
                        background: "#5AF0A4",
                        padding: "0 4px",
                      }}
                    >
                      v2.0
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 11, color: "var(--mc-text-secondary)", lineHeight: 1.45 }}>
                  合成：{sfx.recipe}
                </div>
                <div style={{ fontSize: 11, color: "var(--mc-text-muted)" }}>
                  场景：{sfx.usage}
                </div>
              </button>
            );
          })}
        </div>
      </PixelCardFrame>
    </div>
  );
};
