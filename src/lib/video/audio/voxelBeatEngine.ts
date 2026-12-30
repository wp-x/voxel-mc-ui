import {
  MC_AUDIO_SAMPLE_RATE,
  MC_SOUND_CHANNEL_MAP,
  synthesizeSoundSamples,
  type VideoAudioCue,
} from "../../core/soundEngine";
import type { BiomeThemeId } from "../../core/types";
import type { VoxelVideoStoryboard } from "../catalog";
import { extractStoryboardAudioCues } from "../catalog";
import { applyDirectorPatch, type DirectorPatchSpec } from "../director/patchProtocol";
import { governAudioCueDensity } from "../director/kinematics";

export type VideoBgmStyle =
  | "tech-pulse"
  | "editorial-groove"
  | "arena-hype"
  | "minimal-focus"
  | "none";

export interface VoiceoverSegment {
  startSec: number;
  /** Mono float32 samples resampled to 44100 Hz (MC_AUDIO_SAMPLE_RATE). */
  samples: Float32Array;
  gain?: number;
}

export interface StoryboardSoundtrackOptions {
  /** Music style preset. Auto-inferred from storyboard theme/scenes when omitted. */
  bgmStyle?: VideoBgmStyle;
  /** Override tempo in BPM (default depends on style: 114–126 BPM). */
  bpm?: number;
  /** Master BGM mix level (0..1). Default 0.62 (set ~0.26 when adding human voiceover). */
  bgmVolume?: number;
  /** UI micro-SFX level (0..1). Default 0.58. */
  uiVolume?: number;
  /** Hero/impact SFX level (0..1). Default 0.84. */
  sfxVolume?: number;
  /** Optional explicit duration override in seconds. */
  durationSec?: number;
  /** Optional voiceover speech segments mixed centered into stereo with speech-aware BGM sidechain ducking. */
  voiceSegments?: VoiceoverSegment[];
  /** Extra dB-equivalent linear duck depth applied to BGM while voiceover is speaking (0..0.75, default 0.42 -> ~-4.7dB). */
  voiceDuckDepth?: number;
  /** Optional non-destructive DirectorPatchSpec applied before extracting cues and scene boundaries. */
  patch?: DirectorPatchSpec | null;
  /** Enables automatic high-frequency restraint & rapid-stagger tactile taper (default true). */
  governDensity?: boolean;
}

export interface SoundtrackEnvelopeSummary {
  /** Normalized [0..1] BGM energy buckets across the timeline. */
  bgmBuckets: number[];
  /** Normalized [0..1] sidechain ducking attenuation buckets across the timeline. */
  duckBuckets: number[];
  /** Resolved governed cues with spatial pan and frame timestamps for multi-track display. */
  cues: VideoAudioCue[];
}

const SR = MC_AUDIO_SAMPLE_RATE;

/** Pure deterministic pseudo-noise in [-1, 1] (zero Math.random). */
function detNoise(sampleIdx: number, salt: number): number {
  let x = (sampleIdx * 374761393 + salt * 668265263) | 0;
  x = ((x ^ (x >>> 13)) * 1274126177) | 0;
  return (((x ^ (x >>> 16)) >>> 0) / 2147483648) - 1;
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface StyleProfile {
  bpm: number;
  /** 4-bar chord progression as MIDI note arrays (root + chord tones). */
  chords: number[][];
  /** Bass root MIDI notes per bar. */
  bassRoots: number[];
  /** 16-step melody/arp offsets (index into active chord, or -1 for rest). */
  arpPattern: number[];
  /** 16-step kick hits (0..1 velocity). */
  kickPattern: number[];
  /** 16-step snare/clap hits (0..1 velocity). */
  snarePattern: number[];
  /** 16-step hi-hat hits (0..1, >=0.8 triggers open hat). */
  hatPattern: number[];
  /** 16-step bass rhythm (0..1 velocity, >0.9 triggers octave jump). */
  bassPattern: number[];
  /** Timbre flavor: warm woody marimba vs sleek cyber pluck. */
  timbre: "cyber" | "marimba" | "arcade" | "lofi";
}

const STYLE_PROFILES: Record<Exclude<VideoBgmStyle, "none">, StyleProfile> = {
  // 120 BPM C Minor modern tech/AI review & hardcore science groove (Cm9 -> AbMaj7 -> EbMaj7 -> Bb9)
  "tech-pulse": {
    bpm: 120,
    chords: [
      [60, 63, 67, 70, 74], // Cm9
      [56, 60, 63, 67, 72], // AbMaj7
      [58, 63, 67, 70, 74], // EbMaj7
      [58, 62, 65, 68, 72], // Bb9
    ],
    bassRoots: [36, 32, 39, 34], // C2, Ab1, Eb2, Bb1
    arpPattern: [0, -1, 2, 3, -1, 4, 2, -1, 1, -1, 3, 2, 4, -1, 3, 1],
    kickPattern: [1, 0, 0, 0, 0.88, 0, 0.35, 0, 1, 0, 0.42, 0, 0.9, 0, 0, 0.3],
    snarePattern: [0, 0, 0, 0, 0.95, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0.25, 0],
    hatPattern: [0.45, 0.28, 0.82, 0.3, 0.45, 0.28, 0.82, 0.35, 0.45, 0.28, 0.85, 0.3, 0.45, 0.32, 0.88, 0.4],
    bassPattern: [1, 0, 0.65, 0.85, 0, 0.72, 0.95, 0, 1, 0, 0.7, 0.85, 0, 0.75, 0.96, 0.6],
    timbre: "cyber",
  },
  // 114 BPM F Major / D Minor upbeat Kurzgesagt/Bilibili explainer & business commentary groove
  "editorial-groove": {
    bpm: 114,
    chords: [
      [62, 65, 69, 72, 76], // Dm9
      [58, 62, 65, 69, 74], // BbMaj7
      [60, 65, 69, 72, 76], // FMaj7
      [60, 64, 67, 70, 74], // C9
    ],
    bassRoots: [38, 34, 41, 36], // D2, Bb1, F2, C2
    arpPattern: [0, 2, -1, 3, 4, -1, 2, 1, -1, 3, 4, -1, 2, 3, 1, -1],
    kickPattern: [1, 0, 0, 0.45, 0, 0, 0.85, 0, 0.95, 0, 0.35, 0, 0, 0.5, 0.8, 0],
    snarePattern: [0, 0, 0, 0, 0.9, 0, 0, 0.2, 0, 0, 0, 0, 0.95, 0, 0, 0.28],
    hatPattern: [0.5, 0.25, 0.68, 0.35, 0.5, 0.25, 0.85, 0.3, 0.5, 0.25, 0.7, 0.35, 0.5, 0.3, 0.88, 0.4],
    bassPattern: [1, 0, 0.7, 0.95, 0, 0.65, 0.82, 0, 1, 0, 0.72, 0, 0.85, 0, 0.96, 0.55],
    timbre: "marimba",
  },
  // 126 BPM D Minor high-energy competitive duel / benchmark synth-arcade groove
  "arena-hype": {
    bpm: 126,
    chords: [
      [62, 65, 69, 74, 77], // Dm
      [58, 62, 65, 70, 74], // Bb
      [55, 58, 62, 67, 70], // Gm
      [57, 61, 64, 69, 73], // A7
    ],
    bassRoots: [38, 34, 31, 33], // D2, Bb1, G1, A1
    arpPattern: [0, 2, 3, 4, 2, 3, 4, 1, 0, 2, 3, 4, 3, 2, 4, 3],
    kickPattern: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.45, 0, 1, 0, 0.5, 0],
    snarePattern: [0, 0, 0, 0, 1, 0, 0, 0.25, 0, 0, 0, 0, 1, 0, 0.3, 0.2],
    hatPattern: [0.55, 0.35, 0.88, 0.4, 0.55, 0.35, 0.88, 0.42, 0.55, 0.35, 0.9, 0.4, 0.55, 0.4, 0.92, 0.48],
    bassPattern: [1, 0.65, 0.95, 0.6, 1, 0.65, 0.95, 0.6, 1, 0.65, 0.95, 0.6, 1, 0.7, 0.98, 0.75],
    timbre: "arcade",
  },
  // 102 BPM A Minor warm lo-fi minimal pulse with generous headroom for spoken voiceover
  "minimal-focus": {
    bpm: 102,
    chords: [
      [57, 60, 64, 67, 71], // Am9
      [53, 57, 60, 64, 69], // FMaj7
      [60, 64, 67, 71, 74], // CMaj9
      [55, 59, 62, 67, 71], // G6
    ],
    bassRoots: [33, 29, 36, 31], // A1, F1, C2, G1
    arpPattern: [0, -1, -1, 2, -1, 3, -1, -1, 1, -1, 4, -1, -1, 2, -1, -1],
    kickPattern: [0.85, 0, 0, 0, 0, 0, 0.55, 0, 0.8, 0, 0, 0, 0, 0, 0.45, 0],
    snarePattern: [0, 0, 0, 0, 0.62, 0, 0, 0, 0, 0, 0, 0, 0.68, 0, 0, 0],
    hatPattern: [0.32, 0, 0.45, 0.18, 0.32, 0, 0.52, 0.18, 0.32, 0, 0.45, 0.18, 0.32, 0, 0.56, 0.22],
    bassPattern: [0.85, 0, 0, 0, 0.55, 0, 0.68, 0, 0.85, 0, 0, 0, 0.6, 0, 0.72, 0],
    timbre: "lofi",
  },
};

/** Infers the best matching BGM style from a storyboard's theme and scene mix. */
export function resolveStoryboardBgmStyle(
  storyboard: Pick<VoxelVideoStoryboard, "id" | "theme" | "scenes" | "audio">
): VideoBgmStyle {
  if (storyboard.audio?.bgmStyle) return storyboard.audio.bgmStyle;
  if (storyboard.id.includes("arena")) return "arena-hype";
  const lightThemes = new Set<BiomeThemeId>(["parchment", "sandstone", "spring", "summer", "autumn"]);
  if (lightThemes.has(storyboard.theme)) return "editorial-groove";
  return "tech-pulse";
}

function addKick(left: Float32Array, right: Float32Array, start: number, vel: number): void {
  const len = Math.floor(0.24 * SR);
  const end = Math.min(left.length, start + len);
  let phase = 0;
  for (let i = start; i < end; i++) {
    const t = (i - start) / SR;
    const freq = 45 + 118 * Math.exp(-t * 36);
    phase += (2 * Math.PI * freq) / SR;
    const body = Math.sin(phase) * Math.exp(-t * 14.5);
    const click = Math.sin(2 * Math.PI * 1650 * t) * Math.exp(-t * 180) * 0.26;
    const s = Math.tanh((body * 0.92 + click) * 1.25) * 0.62 * vel;
    left[i] += s;
    right[i] += s;
  }
}

function addSnareClap(
  left: Float32Array,
  right: Float32Array,
  start: number,
  vel: number,
  woody: boolean
): void {
  const len = Math.floor(0.22 * SR);
  const end = Math.min(left.length, start + len);
  let prevNoise = 0;
  for (let i = start; i < end; i++) {
    const t = (i - start) / SR;
    // Snappy body tone
    const toneFreq = woody ? 260 + 140 * Math.exp(-t * 45) : 185 + 95 * Math.exp(-t * 40);
    const body = Math.sin(2 * Math.PI * toneFreq * t) * Math.exp(-t * (woody ? 28 : 22)) * (woody ? 0.52 : 0.36);

    // High-passed multi-tap clap noise
    const rawN = detNoise(i, 911);
    const hpN = rawN - prevNoise * 0.72;
    prevNoise = rawN;

    const tap1 = Math.exp(-t * 46);
    const tap2 = t > 0.009 ? Math.exp(-(t - 0.009) * 34) * 0.7 : 0;
    const tap3 = t > 0.017 ? Math.exp(-(t - 0.017) * 18) * 0.62 : 0;
    const noiseEnv = Math.min(1, tap1 * 0.6 + tap2 + tap3);
    const sizzle = hpN * noiseEnv * (woody ? 0.24 : 0.36);

    const sL = (body + sizzle * 1.04) * 0.44 * vel;
    const sR = (body + sizzle * 0.96) * 0.44 * vel;
    left[i] += sL;
    right[i] += sR;
  }
}

function addHiHat(
  left: Float32Array,
  right: Float32Array,
  start: number,
  vel: number,
  open: boolean,
  pan: number
): void {
  const dur = open ? 0.14 : 0.042;
  const len = Math.floor(dur * SR);
  const end = Math.min(left.length, start + len);
  let prev1 = 0;
  let prev2 = 0;
  const decay = open ? 22 : 76;
  const gL = Math.cos(((pan + 1) * Math.PI) / 4);
  const gR = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = start; i < end; i++) {
    const t = (i - start) / SR;
    const n = detNoise(i, 317);
    // Double high-pass differentiation for airy metallic shimmer
    const hp1 = n - prev1 * 0.82;
    const hp2 = hp1 - prev2 * 0.75;
    prev1 = n;
    prev2 = hp1;
    const env = Math.min(1, t / 0.0015) * Math.exp(-t * decay);
    const val = hp2 * env * 0.145 * vel;
    left[i] += val * gL;
    right[i] += val * gR;
  }
}

function addBassNote(
  left: Float32Array,
  right: Float32Array,
  start: number,
  durSec: number,
  midi: number,
  vel: number,
  stepSec: number,
  timbre: StyleProfile["timbre"]
): void {
  const len = Math.floor((durSec + 0.04) * SR);
  const end = Math.min(left.length, start + len);
  const hz = midiToHz(midi);
  const bright = timbre === "arcade" ? 1.25 : timbre === "cyber" ? 1.0 : timbre === "marimba" ? 0.78 : 0.55;
  for (let i = start; i < end; i++) {
    const t = (i - start) / SR;
    const atk = Math.min(1, t / 0.006);
    const rel = t > durSec ? Math.exp(-(t - durSec) * 42) : Math.exp(-t * 3.4);
    // Warm dynamic low-pass harmonic roll-off
    const harmEnv = Math.exp(-t * 11) * bright;
    const w = 2 * Math.PI * hz * t;
    const wave =
      Math.sin(w) * 0.78 +
      Math.sin(2 * w) * (0.28 + 0.24 * harmEnv) +
      Math.sin(3 * w) * (0.1 + 0.14 * harmEnv) +
      Math.sin(4 * w) * (0.06 * harmEnv);
    // Subtle groove pump synced to quarter-note grid
    const beatPos = (t % (stepSec * 4)) / (stepSec * 4);
    const pump = 0.72 + 0.28 * Math.min(1, beatPos * 4);
    const s = Math.tanh(wave * 1.1) * atk * rel * pump * 0.25 * vel;
    left[i] += s;
    right[i] += s;
  }
}

function addPluckNote(
  left: Float32Array,
  right: Float32Array,
  start: number,
  midi: number,
  vel: number,
  pan: number,
  timbre: StyleProfile["timbre"],
  shimmer = false
): void {
  const dur = shimmer ? 0.26 : 0.32;
  const len = Math.floor(dur * SR);
  const end = Math.min(left.length, start + len);
  const hz = midiToHz(midi);
  const gL = Math.cos(((pan + 1) * Math.PI) / 4);
  const gR = Math.sin(((pan + 1) * Math.PI) / 4);
  const decay = timbre === "marimba" ? 13.5 : shimmer ? 12.0 : 9.8;

  for (let i = start; i < end; i++) {
    const t = (i - start) / SR;
    const atk = Math.min(1, t / 0.004);
    const env = atk * Math.exp(-t * decay);
    const w = 2 * Math.PI * hz * t;
    let wave: number;
    if (timbre === "marimba") {
      // Woody kalimba/voxel marimba harmonic profile
      wave =
        0.74 * Math.sin(w) +
        0.18 * Math.sin(2 * w) * Math.exp(-t * 24) +
        0.11 * Math.sin(4 * w) * Math.exp(-t * 48);
    } else if (timbre === "arcade") {
      // Crisp filtered chiptune pulse-triangle hybrid
      const tri = (2 / Math.PI) * Math.asin(Math.sin(w));
      const sq = Math.tanh(Math.sin(w) * 3.2) * Math.exp(-t * 16);
      wave = 0.62 * tri + 0.32 * sq + 0.14 * Math.sin(2 * w);
    } else {
      // Sleek modern tech pluck (warm triangle + crystal 2nd/3rd harmonics)
      const tri = (2 / Math.PI) * Math.asin(Math.sin(w));
      wave =
        0.65 * tri +
        0.24 * Math.sin(2 * w) * Math.exp(-t * 14) +
        0.12 * Math.sin(3 * w) * Math.exp(-t * 22);
    }
    const val = wave * env * 0.21 * vel;
    left[i] += val * gL;
    right[i] += val * gR;
  }
}

function addWarmChordPad(
  left: Float32Array,
  right: Float32Array,
  start: number,
  durSec: number,
  notes: number[],
  vel: number,
  stepSec: number
): void {
  const len = Math.floor((durSec + 0.18) * SR);
  const end = Math.min(left.length, start + len);
  const freqs = notes.slice(0, 4).map(midiToHz);
  const quarterSec = stepSec * 4;
  for (let i = start; i < end; i++) {
    const t = (i - start) / SR;
    const atk = Math.min(1, t / 0.09);
    const rel = t > durSec ? Math.exp(-(t - durSec) * 10) : 1;
    // Rhythmic sidechain breathing against every kick beat
    const beatPhase = (t % quarterSec) / quarterSec;
    const sidechain = 0.48 + 0.52 * (1 - Math.exp(-beatPhase * 8.5));
    let sumL = 0;
    let sumR = 0;
    for (let n = 0; n < freqs.length; n++) {
      const f = freqs[n];
      const det = (n % 2 === 0 ? 1 : -1) * 0.0028;
      sumL += Math.sin(2 * Math.PI * f * (1 + det) * t) + 0.16 * Math.sin(4 * Math.PI * f * t);
      sumR += Math.sin(2 * Math.PI * f * (1 - det) * t) + 0.16 * Math.sin(4 * Math.PI * f * t);
    }
    const env = atk * rel * sidechain * 0.052 * vel;
    left[i] += sumL * env;
    right[i] += sumR * env;
  }
}

function addTransitionRiserAndDrop(
  left: Float32Array,
  right: Float32Array,
  boundarySample: number,
  intensity = 1
): void {
  // 1) 0.52s ascending noise + pitch sweep riser leading RIGHT into boundarySample
  const riserLen = Math.floor(0.52 * SR);
  const riserStart = Math.max(0, boundarySample - riserLen);
  let lpL = 0;
  let lpR = 0;
  let phase = 0;
  for (let i = riserStart; i < Math.min(left.length, boundarySample); i++) {
    const p = (i - riserStart) / Math.max(1, riserLen); // 0 -> 1
    const env = Math.pow(p, 2.2) * (1 - Math.max(0, (p - 0.94) / 0.06));
    const cutoff = 0.04 + p * 0.55;
    const nL = detNoise(i, 503);
    const nR = detNoise(i, 809);
    lpL += (nL - lpL) * cutoff;
    lpR += (nR - lpR) * cutoff;
    const sweepHz = 180 + p * p * 740;
    phase += (2 * Math.PI * sweepHz) / SR;
    const tone = Math.sin(phase) * 0.16 * env;
    left[i] += (lpL * 0.24 * env + tone) * intensity;
    right[i] += (lpR * 0.24 * env + tone) * intensity;
  }

  // 2) Crisp sub-bass drop + airy shimmer hit right on boundarySample
  const dropLen = Math.floor(0.45 * SR);
  const dropEnd = Math.min(left.length, boundarySample + dropLen);
  let dPhase = 0;
  let prevN = 0;
  for (let i = boundarySample; i < dropEnd; i++) {
    const t = (i - boundarySample) / SR;
    const subHz = 42 + 78 * Math.exp(-t * 14);
    dPhase += (2 * Math.PI * subHz) / SR;
    const sub = Math.sin(dPhase) * Math.exp(-t * 6.8) * 0.34;
    const n = detNoise(i, 613);
    const air = (n - prevN * 0.78) * Math.exp(-t * 11) * 0.14;
    prevN = n;
    left[i] += (sub + air) * intensity;
    right[i] += (sub - air * 0.8) * intensity;
  }
}

/**
 * Decodes a 16-bit PCM (or 24/32-bit PCM / 32-bit float) RIFF WAV byte buffer into mono
 * Float32 samples linearly resampled to 44100 Hz (`MC_AUDIO_SAMPLE_RATE`).
 * Handles arbitrary extra chunks (`LIST`, `JUNK`, `FACT`, `INFO`) and 1- or 2-channel input.
 */
export function decodeWavToMono44100(wavBytes: Uint8Array): Float32Array {
  if (wavBytes.byteLength < 44) {
    throw new Error(`Invalid WAV buffer: too small (${wavBytes.byteLength} bytes)`);
  }
  const view = new DataView(wavBytes.buffer, wavBytes.byteOffset, wavBytes.byteLength);
  const readFourCC = (offset: number): string =>
    String.fromCharCode(
      wavBytes[offset],
      wavBytes[offset + 1],
      wavBytes[offset + 2],
      wavBytes[offset + 3]
    );

  if (readFourCC(0) !== "RIFF" || readFourCC(8) !== "WAVE") {
    throw new Error("Invalid WAV buffer: missing RIFF/WAVE header");
  }

  let audioFormat = 1;
  let numChannels = 1;
  let sampleRate = SR;
  let bitsPerSample = 16;
  let fmtFound = false;
  let dataOffset = -1;
  let dataSize = 0;

  let offset = 12;
  while (offset + 8 <= wavBytes.byteLength) {
    const chunkId = readFourCC(offset);
    const chunkSize = view.getUint32(offset + 4, true);
    const bodyStart = offset + 8;

    if (chunkId === "fmt " && bodyStart + 16 <= wavBytes.byteLength) {
      audioFormat = view.getUint16(bodyStart, true);
      numChannels = Math.max(1, view.getUint16(bodyStart + 2, true));
      sampleRate = Math.max(1, view.getUint32(bodyStart + 4, true));
      bitsPerSample = view.getUint16(bodyStart + 14, true);
      fmtFound = true;
    } else if (chunkId === "data") {
      dataOffset = bodyStart;
      const remaining = wavBytes.byteLength - bodyStart;
      // Streaming WAV encoders occasionally write 0 or 0xFFFFFFFF as chunk size
      dataSize = chunkSize === 0 || chunkSize === 0xffffffff ? remaining : Math.min(chunkSize, remaining);
      break;
    }

    const paddedSize = chunkSize + (chunkSize & 1);
    if (paddedSize < 0 || bodyStart + paddedSize > wavBytes.byteLength + 1) break;
    offset = bodyStart + paddedSize;
  }

  if (!fmtFound || dataOffset < 0) {
    throw new Error("Invalid WAV buffer: missing fmt or data chunk");
  }
  if (audioFormat !== 1 && audioFormat !== 3 && audioFormat !== 65534) {
    throw new Error(`Unsupported WAV audioFormat: ${audioFormat} (expected PCM or IEEE float)`);
  }

  const bytesPerSample = Math.max(1, bitsPerSample >> 3);
  const frameBytes = bytesPerSample * numChannels;
  const numFrames = Math.floor(dataSize / frameBytes);
  if (numFrames <= 0) {
    return new Float32Array(0);
  }

  const mono = new Float32Array(numFrames);
  const invChannels = 1 / numChannels;

  for (let f = 0; f < numFrames; f++) {
    let sum = 0;
    const framePos = dataOffset + f * frameBytes;
    for (let ch = 0; ch < numChannels; ch++) {
      const samplePos = framePos + ch * bytesPerSample;
      let val = 0;
      if (audioFormat === 3 && bitsPerSample === 32) {
        val = view.getFloat32(samplePos, true);
      } else if (bitsPerSample === 16) {
        val = view.getInt16(samplePos, true) / 32768;
      } else if (bitsPerSample === 24) {
        const b0 = wavBytes[samplePos];
        const b1 = wavBytes[samplePos + 1];
        const b2 = wavBytes[samplePos + 2];
        let s24 = (b2 << 16) | (b1 << 8) | b0;
        if (s24 & 0x800000) s24 |= ~0xffffff;
        val = s24 / 8388608;
      } else if (bitsPerSample === 32) {
        val = view.getInt32(samplePos, true) / 2147483648;
      } else if (bitsPerSample === 8) {
        val = (wavBytes[samplePos] - 128) / 128;
      }
      sum += val;
    }
    mono[f] = sum * invChannels;
  }

  if (sampleRate === SR) {
    return mono;
  }

  const outLen = Math.max(1, Math.round((numFrames * SR) / sampleRate));
  const resampled = new Float32Array(outLen);
  const ratio = sampleRate / SR;
  const maxIdx = numFrames - 1;

  for (let i = 0; i < outLen; i++) {
    const srcPos = i * ratio;
    const idx0 = Math.floor(srcPos);
    const idx1 = idx0 < maxIdx ? idx0 + 1 : maxIdx;
    const frac = srcPos - idx0;
    resampled[i] = mono[idx0] * (1 - frac) + mono[idx1] * frac;
  }

  return resampled;
}

/**
 * Generates a full stereo 44.1kHz beat-synced VoxelMC soundtrack (grooving procedural BGM
 * + transition risers/drops + climax shimmer + auto-ducked crisp Voxel SFX + optional
 * speech-aware sidechain-ducked voiceover mix) as a 16-bit PCM WAV.
 */
export function mixStoryboardSoundtrackToWav(
  storyboard: VoxelVideoStoryboard,
  options: StoryboardSoundtrackOptions = {}
): Uint8Array {
  const fps = storyboard.fps || 30;
  const totalFrames = storyboard.scenes.reduce((s, sc) => s + Math.max(1, sc.durationFrames), 0);
  const durationSec = options.durationSec ?? totalFrames / fps;
  const totalSamples = Math.max(1, Math.ceil(Math.max(0.5, durationSec) * SR));

  const bgmStyle = options.bgmStyle ?? resolveStoryboardBgmStyle(storyboard);
  const bgmVol = Math.max(0, Math.min(1, options.bgmVolume ?? storyboard.audio?.bgmVolume ?? 0.62));
  const uiVol = Math.max(0, Math.min(1, options.uiVolume ?? storyboard.audio?.uiVolume ?? 0.6));
  const sfxVol = Math.max(0, Math.min(1, options.sfxVolume ?? storyboard.audio?.sfxVolume ?? 0.86));

  const bgmL = new Float32Array(totalSamples);
  const bgmR = new Float32Array(totalSamples);

  // Scene boundaries in seconds (used for risers, drops, and climax lift)
  const boundariesSec: number[] = [];
  let frameCursor = 0;
  for (let idx = 0; idx < storyboard.scenes.length; idx++) {
    if (idx > 0) boundariesSec.push(frameCursor / fps);
    frameCursor += Math.max(1, storyboard.scenes[idx].durationFrames);
  }
  const climaxStartSec =
    boundariesSec.length > 0 ? boundariesSec[boundariesSec.length - 1] : durationSec * 0.72;

  if (bgmStyle !== "none" && bgmVol > 0.005) {
    const profile = STYLE_PROFILES[bgmStyle];
    const bpm = options.bpm ?? storyboard.audio?.bpm ?? profile.bpm;
    const stepSec = 60 / bpm / 4; // 16th note duration
    const barSec = stepSec * 16;
    const totalSteps = Math.ceil(durationSec / stepSec);
    const outroStartSec = Math.max(0, durationSec - 0.95);

    // Subtle intro sub-impact on frame 0 so the video hooks immediately
    addTransitionRiserAndDrop(bgmL, bgmR, 0, 0.72);

    // Lay down warm stereo chords per bar
    const totalBars = Math.ceil(durationSec / barSec);
    for (let bar = 0; bar < totalBars; bar++) {
      const tSec = bar * barSec;
      if (tSec >= outroStartSec) break;
      const chord = profile.chords[bar % profile.chords.length];
      const inClimax = tSec + barSec * 0.5 >= climaxStartSec;
      addWarmChordPad(
        bgmL,
        bgmR,
        Math.round(tSec * SR),
        Math.min(barSec, outroStartSec - tSec),
        chord,
        inClimax ? 1.18 : 0.92,
        stepSec
      );
    }

    // Step sequencer: kick, snare/clap, hi-hats, groovy bass, catchy pluck/marimba arp + climax shimmer
    const delaySamples = Math.round(stepSec * 3 * SR); // 3/16th stereo ping-pong delay
    const arpDryL = new Float32Array(totalSamples);
    const arpDryR = new Float32Array(totalSamples);

    for (let step = 0; step < totalSteps; step++) {
      const tSec = step * stepSec;
      if (tSec >= outroStartSec) break;

      const samplePos = Math.round(tSec * SR);
      const barIdx = Math.floor(step / 16);
      const s = step % 16;
      const chord = profile.chords[barIdx % profile.chords.length];
      const bassRoot = profile.bassRoots[barIdx % profile.bassRoots.length];
      const inClimax = tSec >= climaxStartSec;
      const energyBoost = inClimax ? 1.12 : 1.0;

      // Kick
      const kVel = profile.kickPattern[s];
      if (kVel > 0) addKick(bgmL, bgmR, samplePos, kVel * energyBoost);

      // Snare / Clap
      const snVel = profile.snarePattern[s];
      if (snVel > 0) {
        addSnareClap(bgmL, bgmR, samplePos, snVel * energyBoost, profile.timbre === "marimba");
      }

      // Stereo Hi-Hat
      const hVel = profile.hatPattern[s];
      if (hVel > 0) {
        const pan = s % 2 === 0 ? -0.26 : 0.28;
        addHiHat(bgmL, bgmR, samplePos, hVel * (inClimax ? 1.15 : 0.95), hVel >= 0.8, pan);
      }

      // Groove Bass
      const bVel = profile.bassPattern[s];
      if (bVel > 0) {
        const octaveLift = bVel >= 0.94 ? 12 : 0;
        addBassNote(
          bgmL,
          bgmR,
          samplePos,
          stepSec * (s % 4 === 0 ? 1.8 : 1.1),
          bassRoot + octaveLift,
          bVel * energyBoost,
          stepSec,
          profile.timbre
        );
      }

      // Catchy Syncopated Lead Pluck / Marimba Hook
      const deg = profile.arpPattern[s];
      if (deg >= 0) {
        const note = chord[deg % chord.length];
        const pan = s % 4 < 2 ? -0.34 : 0.34;
        addPluckNote(arpDryL, arpDryR, samplePos, note, 0.92 * energyBoost, pan, profile.timbre, false);
        // Climax octave shimmer counter-melody on final 3D chart / arena scene!
        if (inClimax && s % 2 === 0) {
          addPluckNote(
            arpDryL,
            arpDryR,
            samplePos,
            note + 12,
            0.55,
            -pan * 1.1,
            profile.timbre,
            true
          );
        }
      }
    }

    // Apply crisp 3/16th stereo ping-pong delay to arp/lead for studio depth
    for (let i = 0; i < totalSamples; i++) {
      let l = arpDryL[i];
      let r = arpDryR[i];
      if (i >= delaySamples) {
        l += arpDryR[i - delaySamples] * 0.34;
        r += arpDryL[i - delaySamples] * 0.34;
      }
      if (i >= delaySamples * 2) {
        l += arpDryL[i - delaySamples * 2] * 0.14;
        r += arpDryR[i - delaySamples * 2] * 0.14;
      }
      bgmL[i] += l;
      bgmR[i] += r;
    }

    // Inject scene-synced transition risers & sub-drops at every scene boundary!
    for (let bIdx = 0; bIdx < boundariesSec.length; bIdx++) {
      const bSample = Math.round(boundariesSec[bIdx] * SR);
      const isClimaxDrop = bIdx === boundariesSec.length - 1;
      addTransitionRiserAndDrop(bgmL, bgmR, bSample, isClimaxDrop ? 1.05 : 0.72);
    }

    // Resolving final tonic chord stab right as outro starts (clean musical closure!)
    const outroSample = Math.round(outroStartSec * SR);
    const tonic = profile.chords[0];
    addKick(bgmL, bgmR, outroSample, 0.85);
    addWarmChordPad(bgmL, bgmR, outroSample, 0.72, tonic, 1.1, stepSec);
    for (let n = 0; n < tonic.length; n++) {
      addPluckNote(
        bgmL,
        bgmR,
        outroSample + Math.round(n * 0.032 * SR),
        tonic[n] + (n === tonic.length - 1 ? 12 : 0),
        0.65,
        (n - 2) * 0.25,
        profile.timbre,
        true
      );
    }

    // Smooth musical fade-out over the last 0.42s
    const fadeSamples = Math.min(totalSamples, Math.round(0.42 * SR));
    const fadeStart = totalSamples - fadeSamples;
    for (let i = fadeStart; i < totalSamples; i++) {
      const u = (i - fadeStart) / Math.max(1, fadeSamples);
      const g = Math.cos(u * Math.PI * 0.5);
      bgmL[i] *= g * g;
      bgmR[i] *= g * g;
    }
  }

  // Mix deterministic VoxelMC UI & hero SFX cues + compute auto-ducking envelope on BGM
  const effectiveStoryboard = options.patch ? applyDirectorPatch(storyboard, options.patch) : storyboard;
  const rawCues: VideoAudioCue[] = extractStoryboardAudioCues(effectiveStoryboard, options.patch);
  const cues: VideoAudioCue[] =
    options.governDensity === false ? rawCues : governAudioCueDensity(rawCues, fps);
  const sfxL = new Float32Array(totalSamples);
  const sfxR = new Float32Array(totalSamples);
  const duckEnv = new Float32Array(totalSamples);
  const sampleCache = new Map<string, Float32Array>();

  for (let cIdx = 0; cIdx < cues.length; cIdx++) {
    const cue = cues[cIdx];
    const cueFps = cue.fps ?? fps;
    const startSample = Math.round((Math.max(0, cue.frame) / Math.max(1, cueFps)) * SR);
    if (startSample >= totalSamples) continue;

    const hasMod = Boolean(cue.pitchSemitones || cue.velocityCurve);
    const cacheKey = hasMod
      ? `${cue.sound}|p:${cue.pitchSemitones ?? 0}|v:${cue.velocityCurve ? cue.velocityCurve.join(",") : ""}`
      : cue.sound;
    let buf = sampleCache.get(cacheKey);
    if (!buf) {
      buf = synthesizeSoundSamples(
        cue.sound,
        hasMod
          ? { pitchSemitones: cue.pitchSemitones, velocityCurve: cue.velocityCurve }
          : undefined
      );
      sampleCache.set(cacheKey, buf);
    }

    const ch = cue.channel ?? MC_SOUND_CHANNEL_MAP[cue.sound] ?? "ui";
    const gain = (cue.volume ?? 1) * (ch === "sfx" ? sfxVol : uiVol);
    // Use explicit kinematic spatial stereo pan when present; fallback to subtle alternating spread
    const isHero =
      cue.sound === "achievement_chime" ||
      cue.sound === "unlock_chord" ||
      cue.sound === "error_buzz" ||
      (cue.sound === "cloud_whoosh" && cue.pan === undefined);
    const pan =
      cue.pan !== undefined
        ? Math.max(-0.85, Math.min(0.85, cue.pan))
        : isHero
          ? 0
          : cIdx % 2 === 0
            ? -0.14
            : 0.14;
    const gL = Math.cos(((pan + 1) * Math.PI) / 4) * gain;
    const gR = Math.sin(((pan + 1) * Math.PI) / 4) * gain;

    const endSample = Math.min(totalSamples, startSample + buf.length);
    for (let i = startSample; i < endSample; i++) {
      const v = buf[i - startSample];
      sfxL[i] += v * gL;
      sfxR[i] += v * gR;
    }

    // Duck BGM briefly (-3dB) during hero SFX so UI feedback punches cleanly through the beat
    if (isHero) {
      const duckLen = Math.min(totalSamples - startSample, Math.round(0.24 * SR));
      for (let k = 0; k < duckLen; k++) {
        const t = k / SR;
        const d = Math.min(1, t / 0.012) * Math.exp(-t * 9.5) * 0.34;
        if (d > duckEnv[startSample + k]) duckEnv[startSample + k] = d;
      }
    }
  }

  // Mix optional voiceover segments centered into stereo + compute smooth RMS-based
  // speech activity sidechain envelope (15ms attack, 240ms release, 10ms lookahead)
  const voiceSegments = options.voiceSegments ?? [];
  const hasVoice = voiceSegments.length > 0;
  const voiceDuckDepth = Math.max(0, Math.min(0.75, options.voiceDuckDepth ?? 0.42));
  const voiceL = new Float32Array(totalSamples);
  const voiceR = new Float32Array(totalSamples);
  const voiceDuckEnv = new Float32Array(totalSamples);

  if (hasVoice) {
    for (let sIdx = 0; sIdx < voiceSegments.length; sIdx++) {
      const seg = voiceSegments[sIdx];
      if (!seg.samples || seg.samples.length === 0) continue;
      const startSample = Math.max(0, Math.round(seg.startSec * SR));
      if (startSample >= totalSamples) continue;
      const gain = seg.gain ?? 1;
      const endSample = Math.min(totalSamples, startSample + seg.samples.length);
      for (let i = startSample; i < endSample; i++) {
        const v = seg.samples[i - startSample] * gain;
        voiceL[i] += v;
        voiceR[i] += v;
      }
    }

    // 20ms sliding-window RMS detector with 10ms lookahead so BGM ducks smoothly right on syllable onset
    // and blooms back up organically during ~0.5-0.6s visual-hammer / scene transition breath pauses.
    const rmsWin = Math.max(1, Math.round(0.02 * SR)); // 882 samples (~20ms)
    const lookahead = Math.round(0.01 * SR); // 441 samples (~10ms)
    const attackCoeff = 1 - Math.exp(-1 / (0.015 * SR)); // 15ms attack
    const releaseCoeff = 1 - Math.exp(-1 / (0.24 * SR)); // 240ms release
    const threshLow = 0.012;
    const threshSpan = 0.045 - threshLow;

    let runningSq = 0;
    // Prime sliding window over [0, lookahead)
    for (let k = 0; k < Math.min(totalSamples, lookahead); k++) {
      const v = voiceL[k];
      runningSq += v * v;
    }

    let env = 0;
    for (let i = 0; i < totalSamples; i++) {
      const addIdx = i + lookahead;
      if (addIdx < totalSamples) {
        const vAdd = voiceL[addIdx];
        runningSq += vAdd * vAdd;
      }
      const subIdx = addIdx - rmsWin;
      if (subIdx >= 0 && subIdx < totalSamples) {
        const vSub = voiceL[subIdx];
        runningSq -= vSub * vSub;
        if (runningSq < 0) runningSq = 0;
      }

      const rms = Math.sqrt(runningSq / rmsWin);
      const activity = Math.max(0, Math.min(1, (rms - threshLow) / threshSpan));
      const coeff = activity > env ? attackCoeff : releaseCoeff;
      env += (activity - env) * coeff;
      voiceDuckEnv[i] = env * voiceDuckDepth;
    }
  }

  // Final stereo master bus + warm soft-clip limiter -> 16-bit Stereo PCM WAV
  const numChannels = 2;
  const dataBytes = totalSamples * numChannels * 2;
  const wav = new Uint8Array(44 + dataBytes);
  const view = new DataView(wav.buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) wav[offset + i] = s.charCodeAt(i);
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true); // Stereo (2ch)
  view.setUint32(24, SR, true);
  view.setUint32(28, SR * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataBytes, true);

  const bgmGainScale = hasVoice ? 1.0 : 1.24;
  const sfxGainScale = hasVoice ? 1.0 : 1.08;
  const limiterDrive = hasVoice ? 1.28 : 1.38;

  for (let i = 0; i < totalSamples; i++) {
    const sfxDuck = 1 - duckEnv[i];
    const voiceDuck = 1 - voiceDuckEnv[i];
    const rawL = bgmL[i] * bgmVol * bgmGainScale * sfxDuck * voiceDuck + sfxL[i] * sfxGainScale + voiceL[i];
    const rawR = bgmR[i] * bgmVol * bgmGainScale * sfxDuck * voiceDuck + sfxR[i] * sfxGainScale + voiceR[i];
    // Warm broadcast mastering limiter (-0.5 dBFS ceiling, keeping voice crystal clear & front-and-center)
    const outL = Math.tanh(rawL * limiterDrive) * 0.94;
    const outR = Math.tanh(rawR * limiterDrive) * 0.94;
    const intL = Math.max(-32768, Math.min(32767, Math.round(outL * 32767)));
    const intR = Math.max(-32768, Math.min(32767, Math.round(outR * 32767)));
    const bytePos = 44 + i * 4;
    view.setInt16(bytePos, intL, true);
    view.setInt16(bytePos + 2, intR, true);
  }

  return wav;
}

/**
 * Fast (<2ms) analytical envelope estimator for the Voxel Multi-Track Director Timeline.
 * Produces deterministic BGM rhythm bars, sidechain ducking contour, and governed spatial SFX cues
 * without allocating full 44.1kHz PCM buffers on every UI edit.
 */
export function computeSoundtrackEnvelopes(
  storyboard: VoxelVideoStoryboard,
  options: {
    patch?: DirectorPatchSpec | null;
    bucketCount?: number;
  } = {}
): SoundtrackEnvelopeSummary {
  const effective = options.patch ? applyDirectorPatch(storyboard, options.patch) : storyboard;
  const fps = Math.max(1, effective.fps || 30);
  const totalFrames = Math.max(
    1,
    effective.scenes.reduce((sum, s) => sum + Math.max(1, s.durationFrames), 0)
  );
  const durationSec = totalFrames / fps;
  const style = resolveStoryboardBgmStyle(effective);
  const buckets = Math.max(32, Math.min(480, options.bucketCount ?? 160));
  const rawCues = extractStoryboardAudioCues(effective, options.patch);
  const cues = governAudioCueDensity(rawCues, fps);

  const bgmBuckets = new Array<number>(buckets).fill(0);
  const duckBuckets = new Array<number>(buckets).fill(0);

  // Scene boundary timestamps & voiceover speaking spans
  const voiceSpans: Array<[number, number]> = [];
  const boundariesSec: number[] = [];
  let fCursor = 0;
  for (let i = 0; i < effective.scenes.length; i++) {
    const sc = effective.scenes[i];
    const startSec = fCursor / fps;
    const endSec = (fCursor + Math.max(1, sc.durationFrames)) / fps;
    if (i > 0) boundariesSec.push(startSec);
    if (sc.voiceover && sc.voiceover.trim().length > 0) {
      voiceSpans.push([startSec + 0.16, Math.max(startSec + 0.25, endSec - 0.34)]);
    }
    fCursor += Math.max(1, sc.durationFrames);
  }

  const profile = style === "none" ? null : STYLE_PROFILES[style];
  const stepSec = profile ? 60 / profile.bpm / 4 : 0.125;

  for (let b = 0; b < buckets; b++) {
    const tSec = ((b + 0.5) / buckets) * durationSec;
    if (profile) {
      const stepIdx = Math.floor(tSec / stepSec) % 16;
      const stepPhase = (tSec % stepSec) / stepSec;
      const kick = profile.kickPattern[stepIdx] * Math.exp(-stepPhase * 3.2);
      const snare = profile.snarePattern[stepIdx] * Math.exp(-stepPhase * 3.8);
      const bass = profile.bassPattern[stepIdx] * 0.42;
      const arp = profile.arpPattern[stepIdx] >= 0 ? 0.28 : 0.08;
      let riserBoost = 0;
      for (const bSec of boundariesSec) {
        const dt = bSec - tSec;
        if (dt >= 0 && dt <= 0.48) riserBoost = Math.max(riserBoost, (1 - dt / 0.48) * 0.36);
      }
      bgmBuckets[b] = Number(Math.min(1, 0.16 + kick * 0.46 + snare * 0.36 + bass * 0.24 + arp + riserBoost).toFixed(3));
    }

    let duck = 0;
    for (const [vs, ve] of voiceSpans) {
      if (tSec >= vs && tSec <= ve) {
        duck = Math.max(duck, 0.44);
      } else if (tSec > ve && tSec <= ve + 0.24) {
        duck = Math.max(duck, 0.44 * (1 - (tSec - ve) / 0.24));
      }
    }
    for (const cue of cues) {
      const cSec = cue.frame / (cue.fps ?? fps);
      const dt = tSec - cSec;
      if (dt >= 0 && dt <= 0.22 && (cue.sound === "achievement_chime" || cue.sound === "unlock_chord")) {
        duck = Math.max(duck, 0.32 * (1 - dt / 0.22));
      }
    }
    duckBuckets[b] = Number(Math.min(0.75, duck).toFixed(3));
  }

  return { bgmBuckets, duckBuckets, cues };
}
