import type { SoundChannel, SoundEffectId, SoundOverride } from "./types";

export const MC_AUDIO_SAMPLE_RATE = 44100;
const SAMPLE_RATE = MC_AUDIO_SAMPLE_RATE;

export interface VideoAudioCue {
  /** Frame index (0-based) on the video timeline where the SFX triggers. */
  frame: number;
  /** Optional FPS override for this cue (defaults to mix options fps / 30). */
  fps?: number;
  sound: SoundEffectId;
  channel?: SoundChannel;
  /** Relative gain multiplier in [0..1.5], default 1. */
  volume?: number;
  /** Optional explicit stereo pan in [-1..+1] (-1 = left, 0 = center, +1 = right). */
  pan?: number;
  /** Optional normalized speed contour [0..1] modulating motion sweep envelope so audio peak locks to fastest frame. */
  velocityCurve?: number[];
  /** Subtle pitch shift in semitones (-6..+6) for natural physical micro-variation. */
  pitchSemitones?: number;
  label?: string;
  sceneId?: string;
}

/** Deterministic integer hash noise in [-1, 1] for reproducible offline WAV synthesis. */
function pseudoNoise(index: number, salt: number): number {
  let n = Math.imul(index ^ Math.imul(salt, 0x9e3779b1), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  n = (n ^ (n >>> 16)) >>> 0;
  return (n / 0xffffffff) * 2 - 1;
}

export interface SoundMeta {
  id: SoundEffectId;
  label: string;
  durationSec: number;
  channel: SoundChannel;
  recipe: string;
  usage: string;
}

export const MC_SOUND_CATALOG: SoundMeta[] = [
  {
    id: "hover",
    label: "轻触微音",
    durationSec: 0.06,
    channel: "ui",
    recipe: "正弦 1320Hz→1560Hz · exp(-85t) · 45ms 节流",
    usage: "按钮、菜单项、物品槽悬停",
  },
  {
    id: "tick",
    label: "方块刻度",
    durationSec: 0.12,
    channel: "ui",
    recipe: "正弦 520Hz + 方波 1040Hz · exp(-48t)",
    usage: "滑块步进、分段切换、加载格点亮",
  },
  {
    id: "click",
    label: "石钮脆响",
    durationSec: 0.11,
    channel: "ui",
    recipe: "扫频 920Hz→200Hz + 瞬态白噪声",
    usage: "石材按钮按下、碰撞接缝轻敲、确认操作",
  },
  {
    id: "toggle_on",
    label: "红石开启",
    durationSec: 0.16,
    channel: "ui",
    recipe: "双音上扬 D5(587Hz) → A5(880Hz)",
    usage: "红石开关开启、复选框勾选",
  },
  {
    id: "toggle_off",
    label: "红石关闭",
    durationSec: 0.16,
    channel: "ui",
    recipe: "双音下沉 A5(880Hz) → D5(587Hz)",
    usage: "红石开关关闭、复选框取消",
  },
  {
    id: "quest_pop",
    label: "任务弹出",
    durationSec: 0.32,
    channel: "ui",
    recipe: "暖双音琶音 D5 → A5 · exp(-18t/-14t)",
    usage: "任务追踪卡登场、标签页切换提示",
  },
  {
    id: "achievement_chime",
    label: "成就解锁",
    durationSec: 0.65,
    channel: "sfx",
    recipe: "C5–E5–G5–C6 四音泛音琶音",
    usage: "成就 Toast、碰撞挤压解锁时刻",
  },
  {
    id: "unlock_chord",
    label: "辉煌升级",
    durationSec: 1.25,
    channel: "sfx",
    recipe: "G4–B4–D5–G5–D6 五音大调和弦",
    usage: "经验条满升级、章节解锁、技能解锁",
  },
  {
    id: "hidden_portal",
    label: "秘境传送",
    durationSec: 0.95,
    channel: "sfx",
    recipe: "A4–E5–B5 · 7Hz LFO 神秘颤音",
    usage: "隐藏支线触发、紫金快门切镜",
  },
  {
    id: "cloud_whoosh",
    label: "穿云风声",
    durationSec: 0.68,
    channel: "sfx",
    recipe: "90→230Hz 低频包络调制噪声",
    usage: "穿云帷幕转场、抽屉大幅滑出",
  },
  {
    id: "timeline_step",
    label: "星轨锁定",
    durationSec: 0.36,
    channel: "ui",
    recipe: "上行滑音 420→804Hz + C6/G6 晶莹叮声",
    usage: "星轨节点推进、徽章居中登场",
  },
  {
    id: "loot_drop",
    label: "物理掉落",
    durationSec: 1.05,
    channel: "sfx",
    recipe: "抛射哨音 + 两次落地闷响 + G5–B5–D6–G6–C7 和弦",
    usage: "物理抛物线掉落卡触地爆装",
  },
  {
    id: "error_buzz",
    label: "红石警报",
    durationSec: 0.24,
    channel: "ui",
    recipe: "双锯齿/方波 175Hz→132Hz · 失谐警示",
    usage: "表单校验失败、余额不足、按键冲突",
  },
  {
    id: "hit_impact",
    label: "受击闷响",
    durationSec: 0.18,
    channel: "sfx",
    recipe: "180Hz→58Hz 下坠低频 + 瞬态打击噪声",
    usage: "玩家/Boss 受到普通伤害、盾牌格挡",
  },
  {
    id: "crit_slash",
    label: "暴击重斩",
    durationSec: 0.28,
    channel: "sfx",
    recipe: "高频金属掠过 2600→420Hz + C#6/G6 锐利泛音",
    usage: "暴击斩击跳字、Boss 破盾/转阶段",
  },
  {
    id: "heal_chime",
    label: "治愈微光",
    durationSec: 0.48,
    channel: "sfx",
    recipe: "F5–A5–C6–F6 柔和泛音上行",
    usage: "生命恢复、饮用药水、获得增益 Buff",
  },
  {
    id: "craft_anvil",
    label: "铁砧锻造",
    durationSec: 0.46,
    channel: "sfx",
    recipe: "双锤金属敲击 · 880/1318/2140Hz 非谐泛音",
    usage: "3×3 合成台打造物品、装备强化",
  },
  {
    id: "coin_buy",
    label: "金币成交",
    durationSec: 0.26,
    channel: "sfx",
    recipe: "双叮金属清音 B5(988Hz) → E6(1319Hz)",
    usage: "商人买卖成交、领取赏金奖励",
  },
];

export const MC_SOUND_CHANNEL_MAP: Record<SoundEffectId, SoundChannel> = MC_SOUND_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item.channel;
    return acc;
  },
  {} as Record<SoundEffectId, SoundChannel>
);

function synthBuffer(durationSec: number, fn: (t: number, i: number) => number): Float32Array {
  const n = Math.max(1, Math.floor(durationSec * SAMPLE_RATE));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = Math.max(-1, Math.min(1, fn(i / SAMPLE_RATE, i)));
  }
  return out;
}

function generateSamples(id: SoundEffectId): Float32Array {
  switch (id) {
    case "hover":
      return synthBuffer(0.06, (t) => {
        const env = Math.exp(-t * 85);
        const f = 1320 + t * 4000;
        return env * 0.16 * Math.sin(2 * Math.PI * f * t);
      });
    case "tick":
      return synthBuffer(0.12, (t) => {
        const env = Math.exp(-t * 48);
        return (
          env *
          (0.42 * Math.sin(2 * Math.PI * 520 * t) +
            0.22 * Math.sign(Math.sin(2 * Math.PI * 1040 * t)))
        );
      });
    case "click":
      return synthBuffer(0.11, (t, i) => {
        const env = Math.exp(-t * 65);
        const f = 920 - t * 3200;
        return (
          env *
          (0.55 * Math.sin(2 * Math.PI * Math.max(200, f) * t) +
            0.2 * pseudoNoise(i, 11) * Math.exp(-t * 95))
        );
      });
    case "toggle_on":
      return synthBuffer(0.16, (t) => {
        const n1 = t < 0.065 ? Math.exp(-t * 28) * Math.sin(2 * Math.PI * 587.33 * t) : 0;
        const dt = Math.max(0, t - 0.055);
        const n2 = t >= 0.055 ? Math.exp(-dt * 24) * Math.sin(2 * Math.PI * 880 * dt) : 0;
        return 0.42 * (n1 + n2);
      });
    case "toggle_off":
      return synthBuffer(0.16, (t) => {
        const n1 = t < 0.065 ? Math.exp(-t * 28) * Math.sin(2 * Math.PI * 880 * t) : 0;
        const dt = Math.max(0, t - 0.055);
        const n2 = t >= 0.055 ? Math.exp(-dt * 24) * Math.sin(2 * Math.PI * 587.33 * dt) : 0;
        return 0.4 * (n1 + n2);
      });
    case "quest_pop":
      return synthBuffer(0.32, (t) => {
        const n1 = t < 0.12 ? Math.exp(-t * 18) * Math.sin(2 * Math.PI * 587.33 * t) : 0;
        const t2 = Math.max(0, t - 0.085);
        const n2 = t >= 0.085 ? Math.exp(-t2 * 14) * Math.sin(2 * Math.PI * 880 * t2) : 0;
        return 0.45 * (n1 + n2);
      });
    case "achievement_chime":
      return synthBuffer(0.65, (t) => {
        const freqs = [523.25, 659.25, 783.99, 1046.5];
        let val = 0;
        for (let idx = 0; idx < freqs.length; idx++) {
          const start = idx * 0.075;
          if (t >= start) {
            const dt = t - start;
            val +=
              Math.exp(-dt * 8.5) *
              (0.3 * Math.sin(2 * Math.PI * freqs[idx] * dt) +
                0.1 * Math.sin(2 * Math.PI * freqs[idx] * 2 * dt));
          }
        }
        return val * 0.8;
      });
    case "unlock_chord":
      return synthBuffer(1.25, (t) => {
        const freqs = [392.0, 493.88, 587.33, 783.99, 1174.66];
        let val = 0;
        for (let idx = 0; idx < freqs.length; idx++) {
          const start = idx * 0.06;
          if (t >= start) {
            const dt = t - start;
            val += Math.exp(-dt * 3.4) * Math.sin(2 * Math.PI * freqs[idx] * dt) * 0.22;
          }
        }
        return val;
      });
    case "hidden_portal":
      return synthBuffer(0.95, (t) => {
        const env = Math.sin(Math.min(1, t / 0.15) * (Math.PI / 2)) * Math.exp(-t * 2.8);
        const mod = 1 + 0.015 * Math.sin(2 * Math.PI * 7 * t);
        return (
          env *
          0.35 *
          (Math.sin(2 * Math.PI * 440 * mod * t) +
            Math.sin(2 * Math.PI * 659.25 * mod * t) +
            0.6 * Math.sin(2 * Math.PI * 987.77 * t))
        );
      });
    case "cloud_whoosh":
      return synthBuffer(0.68, (t, i) => {
        const env = Math.sin((t / 0.68) * Math.PI);
        const carrier = Math.sin(2 * Math.PI * (90 + 140 * env) * t);
        return env * env * 0.25 * (0.5 * carrier + 0.5 * pseudoNoise(i, 23));
      });
    case "timeline_step":
      return synthBuffer(0.36, (t) => {
        const glide =
          t < 0.16
            ? Math.sin((t / 0.16) * Math.PI) *
              0.22 *
              Math.sin(2 * Math.PI * (420 + t * 2400) * t)
            : 0;
        const ping =
          t >= 0.12
            ? Math.exp(-(t - 0.12) * 16) *
              (0.36 * Math.sin(2 * Math.PI * 1046.5 * (t - 0.12)) +
                0.18 * Math.sin(2 * Math.PI * 1567.98 * (t - 0.12)))
            : 0;
        return glide + ping;
      });
    case "loot_drop":
      return synthBuffer(1.05, (t) => {
        let val = 0;
        if (t < 0.24) {
          const popEnv = Math.exp(-t * 36);
          val += popEnv * 0.32 * Math.sin(2 * Math.PI * (520 + t * 1400) * t);
          const whooshEnv = Math.sin((t / 0.24) * Math.PI);
          const fDrop = 880 - t * 1800;
          val += whooshEnv * 0.14 * Math.sin(2 * Math.PI * Math.max(260, fDrop) * t);
        }
        const bounces = [
          { t0: 0.23, amp: 0.48, pitch: 260 },
          { t0: 0.41, amp: 0.22, pitch: 340 },
        ];
        for (const b of bounces) {
          if (t >= b.t0) {
            const dt = t - b.t0;
            const thudEnv = Math.exp(-dt * 42);
            val +=
              thudEnv *
              b.amp *
              (Math.sin(2 * Math.PI * (b.pitch + Math.exp(-dt * 60) * 180) * dt) +
                0.35 * Math.sin(2 * Math.PI * b.pitch * 2.5 * dt));
          }
        }
        const notes = [
          { f: 783.99, t0: 0.24, amp: 0.28 },
          { f: 987.77, t0: 0.3, amp: 0.26 },
          { f: 1174.66, t0: 0.36, amp: 0.25 },
          { f: 1567.98, t0: 0.43, amp: 0.28 },
          { f: 2093.0, t0: 0.5, amp: 0.14 },
        ];
        for (const n of notes) {
          if (t >= n.t0) {
            const dt = t - n.t0;
            const env = Math.min(1, dt / 0.008) * Math.exp(-dt * 5.2);
            const shimmer = 1 + 0.008 * Math.sin(2 * Math.PI * 12 * dt);
            val +=
              env *
              n.amp *
              (0.75 * Math.sin(2 * Math.PI * n.f * shimmer * dt) +
                0.25 * Math.sin(2 * Math.PI * n.f * 2 * dt));
          }
        }
        return Math.tanh(val * 1.15);
      });
    case "error_buzz":
      return synthBuffer(0.24, (t) => {
        const env = (t < 0.09 ? 1 : t < 0.12 ? 0.2 : 1) * Math.exp(-t * 8.5);
        const f = t < 0.11 ? 175 : 132;
        return (
          env *
          0.32 *
          (0.6 * Math.sign(Math.sin(2 * Math.PI * f * t)) +
            0.4 * Math.sign(Math.sin(2 * Math.PI * (f * 1.06) * t)))
        );
      });
    case "hit_impact":
      return synthBuffer(0.18, (t, i) => {
        const thudEnv = Math.exp(-t * 28);
        const freq = 58 + 122 * Math.exp(-t * 32);
        const noise = pseudoNoise(i, 37) * Math.exp(-t * 58) * 0.42;
        return Math.tanh((thudEnv * 0.72 * Math.sin(2 * Math.PI * freq * t) + noise) * 1.2);
      });
    case "crit_slash":
      return synthBuffer(0.28, (t, i) => {
        const sweepEnv = Math.exp(-t * 22);
        const fSweep = 420 + 2180 * Math.exp(-t * 26);
        const slash =
          sweepEnv *
          (0.32 * Math.sin(2 * Math.PI * fSweep * t) +
            0.22 * pseudoNoise(i, 53) * Math.exp(-t * 42));
        const pingT = Math.max(0, t - 0.03);
        const ping =
          t >= 0.03
            ? Math.exp(-pingT * 11) *
              (0.28 * Math.sin(2 * Math.PI * 1108.73 * pingT) +
                0.2 * Math.sin(2 * Math.PI * 1567.98 * pingT))
            : 0;
        return Math.tanh((slash + ping) * 1.15);
      });
    case "heal_chime":
      return synthBuffer(0.48, (t) => {
        const freqs = [698.46, 880.0, 1046.5, 1396.91];
        let val = 0;
        for (let idx = 0; idx < freqs.length; idx++) {
          const start = idx * 0.062;
          if (t >= start) {
            const dt = t - start;
            val += Math.exp(-dt * 7.5) * 0.24 * Math.sin(2 * Math.PI * freqs[idx] * dt);
          }
        }
        return val * 0.9;
      });
    case "craft_anvil":
      return synthBuffer(0.46, (t, i) => {
        let val = 0;
        const strikes = [0, 0.14];
        for (let sIdx = 0; sIdx < strikes.length; sIdx++) {
          const s = strikes[sIdx];
          if (t >= s) {
            const dt = t - s;
            const amp = s === 0 ? 0.55 : 0.72;
            const ringEnv = Math.exp(-dt * 9.5);
            const clink =
              ringEnv *
              (0.36 * Math.sin(2 * Math.PI * 880 * dt) +
                0.28 * Math.sin(2 * Math.PI * 1318.5 * dt) +
                0.18 * Math.sin(2 * Math.PI * 2140 * dt));
            const noise = pseudoNoise(i, 71 + sIdx * 17) * Math.exp(-dt * 75) * 0.3;
            val += amp * (clink + noise);
          }
        }
        return Math.tanh(val * 1.1);
      });
    case "coin_buy":
      return synthBuffer(0.26, (t) => {
        const n1 = t < 0.095 ? Math.exp(-t * 26) * Math.sin(2 * Math.PI * 987.77 * t) : 0;
        const dt = Math.max(0, t - 0.075);
        const n2 =
          t >= 0.075
            ? Math.exp(-dt * 15) *
              (0.4 * Math.sin(2 * Math.PI * 1318.51 * dt) +
                0.16 * Math.sin(2 * Math.PI * 2637.02 * dt))
            : 0;
        return 0.65 * (0.4 * n1 + n2);
      });
  }
}

class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  private cache = new Map<SoundEffectId, AudioBuffer>();
  private urlCache = new Map<string, HTMLAudioElement>();
  private lastHoverAt = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {
        // Browser may block until explicit user gesture
      });
    }
    return this.ctx;
  }

  public play(id: SoundEffectId, volume = 0.65, override?: SoundOverride, pan = 0): void {
    if (volume <= 0.001) return;
    if (id === "hover") {
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (now - this.lastHoverAt < 45) return;
      this.lastHoverAt = now;
    }

    const clampedVol = Math.max(0, Math.min(1, volume));

    if (override) {
      if (typeof override === "function") {
        try {
          override(clampedVol);
        } catch {
          // ignore host audio callback error
        }
        return;
      }
      if (typeof Audio !== "undefined") {
        try {
          let el = this.urlCache.get(override);
          if (!el) {
            el = new Audio(override);
            this.urlCache.set(override, el);
          }
          const clone = el.cloneNode(true) as HTMLAudioElement;
          clone.volume = clampedVol;
          clone.play().catch(() => undefined);
          return;
        } catch {
          // fall through to synthesized sound if URL playback fails
        }
      }
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    let buffer = this.cache.get(id);
    if (!buffer) {
      const samples = generateSamples(id);
      buffer = ctx.createBuffer(1, samples.length, SAMPLE_RATE);
      buffer.getChannelData(0).set(samples);
      this.cache.set(id, buffer);
    }

    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      gain.gain.value = clampedVol;
      source.connect(gain);
      if (Math.abs(pan) > 0.01 && typeof ctx.createStereoPanner === "function") {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, pan));
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }
      source.start();
    } catch {
      // Safe no-op if context closed or blocked
    }
  }
}

export interface SoundSynthesisModulation {
  /** Normalized speed contour [0..1] (e.g. 25 samples from cursor/camera spline) shaping amplitude & brilliance. */
  velocityCurve?: number[];
  /** Pitch shift in semitones (-6..+6). */
  pitchSemitones?: number;
}

/** Synthesizes deterministic PCM float samples [-1, 1] at 44.1kHz for any VoxelMC sound effect. */
export function synthesizeSoundSamples(
  id: SoundEffectId,
  modulation?: SoundSynthesisModulation
): Float32Array {
  let samples = generateSamples(id);
  if (!modulation) return samples;

  if (modulation.pitchSemitones && Math.abs(modulation.pitchSemitones) > 0.01) {
    const semi = Math.max(-6, Math.min(6, modulation.pitchSemitones));
    const rate = Math.pow(2, semi / 12);
    const outLen = Math.max(8, Math.round(samples.length / rate));
    const pitched = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const srcPos = i * rate;
      const idx = Math.floor(srcPos);
      const frac = srcPos - idx;
      const a = samples[Math.min(samples.length - 1, idx)] ?? 0;
      const b = samples[Math.min(samples.length - 1, idx + 1)] ?? a;
      pitched[i] = a + (b - a) * frac;
    }
    samples = pitched;
  }

  if (modulation.velocityCurve && modulation.velocityCurve.length >= 3) {
    const curve = modulation.velocityCurve;
    const n = curve.length - 1;
    const shaped = new Float32Array(samples.length);
    for (let i = 0; i < samples.length; i++) {
      const u = i / Math.max(1, samples.length - 1);
      const pos = u * n;
      const idx = Math.min(n - 1, Math.floor(pos));
      const frac = pos - idx;
      const vel = Math.max(0, Math.min(1.2, curve[idx] * (1 - frac) + curve[idx + 1] * frac));
      // Blend baseline contour (35%) with kinematic speed peak (65%) so peak locks to fastest frame
      shaped[i] = samples[i] * (0.35 + 0.85 * vel);
    }
    samples = shaped;
  }

  return samples;
}

/**
 * Mixes a list of frame-indexed audio cues into a standard 16-bit PCM mono WAV Uint8Array.
 * Works identically in browsers (for Blob downloads) and Node.js (for FFmpeg MP4 muxing).
 */
export function mixAudioCuesToWav(
  cues: VideoAudioCue[],
  options: {
    durationSec: number;
    fps?: number;
    uiVolume?: number;
    sfxVolume?: number;
  }
): Uint8Array {
  const defaultFps = options.fps ?? 30;
  const uiVol = Math.max(0, Math.min(1, options.uiVolume ?? 0.6));
  const sfxVol = Math.max(0, Math.min(1, options.sfxVolume ?? 0.78));
  const totalSamples = Math.max(1, Math.ceil(Math.max(0.1, options.durationSec) * SAMPLE_RATE));
  const mix = new Float32Array(totalSamples);
  const sampleCache = new Map<SoundEffectId, Float32Array>();

  for (const cue of cues) {
    const cueFps = cue.fps ?? defaultFps;
    const startSample = Math.round((Math.max(0, cue.frame) / Math.max(1, cueFps)) * SAMPLE_RATE);
    if (startSample >= totalSamples) continue;

    let buf = sampleCache.get(cue.sound);
    if (!buf) {
      buf = generateSamples(cue.sound);
      sampleCache.set(cue.sound, buf);
    }

    const ch = cue.channel ?? MC_SOUND_CHANNEL_MAP[cue.sound] ?? "ui";
    const gain = (cue.volume ?? 1) * (ch === "sfx" ? sfxVol : uiVol);
    const endSample = Math.min(totalSamples, startSample + buf.length);
    for (let i = startSample; i < endSample; i++) {
      mix[i] += buf[i - startSample] * gain;
    }
  }

  const dataBytes = totalSamples * 2;
  const wav = new Uint8Array(44 + dataBytes);
  const view = new DataView(wav.buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      wav[offset + i] = s.charCodeAt(i);
    }
  };

  // RIFF / WAVE header
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeStr(36, "data");
  view.setUint32(40, dataBytes, true);

  for (let i = 0; i < totalSamples; i++) {
    const limited = Math.tanh(mix[i]);
    const int16 = Math.max(-32768, Math.min(32767, Math.round(limited * 32767)));
    view.setInt16(44 + i * 2, int16, true);
  }

  return wav;
}

export const soundEngine = new ProceduralSoundEngine();
