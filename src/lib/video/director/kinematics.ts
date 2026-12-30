/**
 * Headless Director Kernel — Physical Spline Kinematics, Pendulum Payload Physics & Velocity Foley Compiler
 *
 * 100% pure TypeScript, zero React/DOM dependencies, strictly deterministic in (frame, fps).
 * Designed to drive both React/CSS-3D stages (VoxelMC) and Three.js scenes (narrative-motion).
 */

import type { VideoAudioCue } from "../../core/soundEngine";
import type { CustomIconName, HighlightColor, SoundEffectId } from "../../core/types";

export interface KinematicWaypoint {
  /** Stable identifier for non-destructive DirectorPatch overrides. */
  id?: string;
  /** Target arrival / action frame index (0-based). */
  frame: number;
  /** Explicit departure frame from previous waypoint. Auto-inferred from ergonomic Fitts duration when omitted. */
  departFrame?: number;
  /** Horizontal stage coordinate in percent (0..100). */
  xPercent: number;
  /** Vertical stage coordinate in percent (0..100). */
  yPercent: number;
  /** Normal arc curvature ratio relative to chord length (-0.6..0.6). Default 0.14; set 0 for linear rule. */
  camber?: number;
  /** Interactive handle offset [dxPercent, dyPercent] applied at arc midpoint. */
  apexOffset?: [number, number];
  /** Triggers physical press squash, rebound dwell, and voxel shockwave ring. */
  click?: boolean;
  /** Frames to hold pointer tip stationary after click before next departure. Defaults to ceil(fps * 0.14). */
  dwellFrames?: number;
  /** Optional callout tag rendered beside the pointer. */
  label?: string;
  accent?: HighlightColor;
  /** Carried payload suspended beneath a grab gauntlet with 2nd-order damped pendulum swing. */
  carry?: {
    icon?: CustomIconName;
    label?: string;
    /** Pendulum tether length in logical pixels (default 68). */
    tetherPx?: number;
  };
  /** Optional spatial foley trigger override (`false` to mute automatic click/glide foley). */
  foley?: boolean | SoundEffectId;
}

export interface EvaluatedCursorState {
  visible: boolean;
  opacity: number;
  xPercent: number;
  yPercent: number;
  /** Instantaneous velocity in percent-per-second. */
  vx: number;
  vy: number;
  speed: number;
  /** Ergonomic bank/tilt angle in degrees derived from tangential & lateral momentum. */
  bankDeg: number;
  /** Click compression factor (1 = normal, ~0.82 at max press). */
  pressScale: number;
  /** Expanding shockwave progress in [0..1], 0 when inactive. */
  rippleProgress: number;
  rippleAccent: HighlightColor;
  activeLabel?: string;
  /** Active carried payload state with deterministic 2nd-order pendulum swing angle in degrees. */
  carriedPayload: {
    active: boolean;
    icon?: CustomIconName;
    label?: string;
    swingDeg: number;
    dropBounce: number;
  } | null;
  /** Index of the active or most recently completed segment (0..waypoints.length-2). */
  activeSegmentIndex: number;
}

export interface ResolvedSplineSegment {
  index: number;
  fromId: string;
  toId: string;
  departFrame: number;
  arriveFrame: number;
  dwellEndFrame: number;
  p0: [number, number];
  control: [number, number];
  midpoint: [number, number];
  p1: [number, number];
  peakSpeedFrame: number;
  peakSpeed: number;
  /** 25-sample normalized speed contour [0..1] for velocity-coupled whoosh synthesis. */
  velocityEnvelope: number[];
  click: boolean;
  label?: string;
  accent: HighlightColor;
  carry?: KinematicWaypoint["carry"];
  foley?: KinematicWaypoint["foley"];
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Asymmetric Fitts'-law ergonomic progress curve:
 * quick ballistic launch (u < 0.38) followed by smooth precision homing into the target.
 */
export function fittsEase(u: number): number {
  const t = clamp(u, 0, 1);
  // Blend quintic smoothstep with fast-outquart homing so arrival deceleration feels human
  const quint = t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
  const homing = 1 - Math.pow(1 - t, 3.4);
  return quint * 0.62 + homing * 0.38;
}

/** Analytical derivative d(fittsEase)/du for exact velocity computation. */
export function fittsEaseDerivative(u: number): number {
  const t = clamp(u, 0, 1);
  const dQuint = t < 0.5 ? 80 * Math.pow(t, 4) : 40 * Math.pow(2 - 2 * t, 4);
  const dHoming = 3.4 * Math.pow(1 - t, 2.4);
  return dQuint * 0.62 + dHoming * 0.38;
}

/** Evaluates quadratic Bézier point B(s) = (1-s)^2 P0 + 2(1-s)s C + s^2 P1. */
export function evalQuadBezier(
  p0: [number, number],
  c: [number, number],
  p1: [number, number],
  s: number
): [number, number] {
  const inv = 1 - s;
  return [
    inv * inv * p0[0] + 2 * inv * s * c[0] + s * s * p1[0],
    inv * inv * p0[1] + 2 * inv * s * c[1] + s * s * p1[1],
  ];
}

/** Evaluates quadratic Bézier tangent dB/ds = 2(1-s)(C - P0) + 2s(P1 - C). */
export function evalQuadBezierTangent(
  p0: [number, number],
  c: [number, number],
  p1: [number, number],
  s: number
): [number, number] {
  const inv = 1 - s;
  return [
    2 * inv * (c[0] - p0[0]) + 2 * s * (p1[0] - c[0]),
    2 * inv * (c[1] - p0[1]) + 2 * s * (p1[1] - c[1]),
  ];
}

/**
 * Computes quadratic Bézier control point C such that the curve passes through
 * the ergonomic normal-camber apex + user `apexOffset` at s = 0.5:
 *   B(0.5) = 0.25 P0 + 0.5 C + 0.25 P1 = M_chord + offset  =>  C = M_chord + 2 * offset
 */
export function computeSplineControlPoint(
  p0: [number, number],
  p1: [number, number],
  camber = 0.14,
  apexOffset: [number, number] = [0, 0]
): { control: [number, number]; midpoint: [number, number] } {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const chord = Math.hypot(dx, dy);
  const mx = (p0[0] + p1[0]) * 0.5;
  const my = (p0[1] + p1[1]) * 0.5;

  // Consistent upward/outward ergonomic wrist arc normal
  let nx = 0;
  let ny = 0;
  if (chord > 0.001) {
    // Flip sign gently based on horizontal direction so left-to-right and right-to-left both arch naturally upward
    const sign = dx >= 0 ? -1 : 1;
    nx = (-dy / chord) * sign;
    ny = (dx / chord) * sign;
  }

  const arcDx = nx * chord * camber + apexOffset[0];
  const arcDy = ny * chord * camber + apexOffset[1];
  const midpoint: [number, number] = [mx + arcDx, my + arcDy];
  const control: [number, number] = [mx + 2 * arcDx, my + 2 * arcDy];
  return { control, midpoint };
}

/**
 * Compiles raw waypoints into deterministic spline segments with pre-sampled 25-point
 * velocity envelopes, dwell locks, and stable IDs.
 */
export function compileSplineSegments(
  waypoints: KinematicWaypoint[],
  fps: number
): ResolvedSplineSegment[] {
  if (waypoints.length < 2) return [];
  const safeFps = Math.max(1, fps);
  const defaultDwell = Math.max(2, Math.ceil(safeFps * 0.14));
  const segments: ResolvedSplineSegment[] = [];

  let earliestNextDepart = waypoints[0].frame;

  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const fromId = a.id ?? `wp-${i}`;
    const toId = b.id ?? `wp-${i + 1}`;
    const p0: [number, number] = [a.xPercent, a.yPercent];
    const p1: [number, number] = [b.xPercent, b.yPercent];
    const chord = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);

    // Ergonomic travel time scales smoothly with chord distance (~0.34s to 0.62s) unless explicitly spanning narrow frames
    const idealTravelFrames = Math.round(safeFps * clamp(0.28 + chord * 0.0045, 0.26, 0.66));
    const maxSpan = Math.max(1, b.frame - earliestNextDepart);
    const autoDepart = Math.max(earliestNextDepart, b.frame - Math.min(maxSpan, idealTravelFrames));
    const departFrame =
      b.departFrame !== undefined
        ? clamp(b.departFrame, earliestNextDepart, Math.max(earliestNextDepart, b.frame - 1))
        : i === 0
          ? a.frame
          : autoDepart;
    const arriveFrame = Math.max(departFrame + 1, b.frame);
    const dwell = b.click ? (b.dwellFrames ?? defaultDwell) : 0;
    const dwellEndFrame = arriveFrame + dwell;
    earliestNextDepart = Math.min(
      waypoints[i + 2] ? Math.max(arriveFrame, waypoints[i + 2].frame - 2) : dwellEndFrame,
      dwellEndFrame
    );

    const camber = b.camber ?? (b.carry ? 0.08 : 0.14);
    const apexOffset = b.apexOffset ?? [0, 0];
    const { control, midpoint } = computeSplineControlPoint(p0, p1, camber, apexOffset);

    const durationSec = Math.max(1 / safeFps, (arriveFrame - departFrame) / safeFps);
    const rawSpeeds: number[] = [];
    let peakSpeed = 0;
    let peakIdx = 0;
    const N = 25;
    for (let k = 0; k < N; k++) {
      const u = k / (N - 1);
      const s = fittsEase(u);
      const dsDu = fittsEaseDerivative(u);
      const [tx, ty] = evalQuadBezierTangent(p0, control, p1, s);
      const vx = (tx * dsDu) / durationSec;
      const vy = (ty * dsDu) / durationSec;
      const spd = Math.hypot(vx, vy);
      rawSpeeds.push(spd);
      if (spd > peakSpeed) {
        peakSpeed = spd;
        peakIdx = k;
      }
    }

    const normDenom = Math.max(1e-5, peakSpeed);
    const velocityEnvelope = rawSpeeds.map((v) => Number((v / normDenom).toFixed(4)));
    const peakSpeedFrame = Math.round(
      departFrame + (peakIdx / (N - 1)) * (arriveFrame - departFrame)
    );

    segments.push({
      index: i,
      fromId,
      toId,
      departFrame,
      arriveFrame,
      dwellEndFrame,
      p0,
      control,
      midpoint,
      p1,
      peakSpeedFrame,
      peakSpeed,
      velocityEnvelope,
      click: Boolean(b.click),
      label: b.label,
      accent: b.accent ?? "gold",
      carry: b.carry,
      foley: b.foley,
    });
  }

  return segments;
}

/**
 * Deterministic 2nd-order damped pendulum integrator for carried items (e.g. inventory slots / cards).
 * Solves: theta'' + 2 * zeta * omega * theta' + omega^2 * theta = -ax * gain
 * Pure function of (segment, frame, fps): scrubbing to any frame reproduces the exact angle.
 */
function evaluatePendulumSwingDeg(
  seg: ResolvedSplineSegment,
  frame: number,
  fps: number
): { swingDeg: number; dropBounce: number } {
  const safeFps = Math.max(1, fps);
  const startF = seg.departFrame;
  const settleHorizonF = seg.arriveFrame + Math.round(safeFps * 0.45);
  if (frame <= startF || frame > settleHorizonF) {
    return { swingDeg: 0, dropBounce: 0 };
  }

  const tether = clamp(seg.carry?.tetherPx ?? 68, 32, 160);
  const omega = 14.5 * Math.sqrt(68 / tether); // natural rad/s
  const zeta = 0.42; // crisp visible swing + clean settle
  const subRate = 120;
  const dt = 1 / subRate;
  const totalSec = (frame - startF) / safeFps;
  const moveDurSec = Math.max(1 / safeFps, (seg.arriveFrame - seg.departFrame) / safeFps);
  const steps = Math.min(900, Math.max(1, Math.round(totalSec * subRate)));

  let theta = 0;
  let omegaDot = 0;
  let prevVx = 0;

  for (let step = 1; step <= steps; step++) {
    const t = step * dt;
    let vx = 0;
    if (t < moveDurSec) {
      const u = clamp(t / moveDurSec, 0, 1);
      const s = fittsEase(u);
      const dsDu = fittsEaseDerivative(u);
      const [tx] = evalQuadBezierTangent(seg.p0, seg.control, seg.p1, s);
      vx = (tx * dsDu) / moveDurSec;
    }
    const ax = (vx - prevVx) / dt;
    prevVx = vx;

    // Horizontal acceleration induces opposite inertial lag torque on suspended payload
    const drive = clamp(-ax * 0.018, -48, 48);
    const alpha = drive - 2 * zeta * omega * omegaDot - omega * omega * theta;
    omegaDot += alpha * dt;
    theta += omegaDot * dt;
  }

  const swingDeg = clamp((theta * 180) / Math.PI, -28, 28);
  let dropBounce = 0;
  if (frame >= seg.arriveFrame) {
    const postSec = (frame - seg.arriveFrame) / safeFps;
    dropBounce = Math.exp(-postSec * 14) * Math.sin(postSec * 34) * 0.14;
  }
  return { swingDeg, dropBounce };
}

/**
 * Pure deterministic evaluator for pointer pose, velocity bank angle, click squash,
 * and carried payload pendulum physics at any frame `f`.
 */
export function evaluateCursorTimeline(
  waypoints: KinematicWaypoint[],
  frame: number,
  fps: number,
  staticMode = false
): EvaluatedCursorState {
  if (waypoints.length === 0) {
    return {
      visible: false,
      opacity: 0,
      xPercent: 50,
      yPercent: 50,
      vx: 0,
      vy: 0,
      speed: 0,
      bankDeg: 0,
      pressScale: 1,
      rippleProgress: 0,
      rippleAccent: "gold",
      carriedPayload: null,
      activeSegmentIndex: 0,
    };
  }

  const safeFps = Math.max(1, fps);
  const lastWp = waypoints[waypoints.length - 1];
  const f = staticMode ? lastWp.frame : frame;
  const first = waypoints[0];
  const leadInFrames = Math.max(6, Math.round(safeFps * 0.36));

  if (!staticMode && f < first.frame - leadInFrames) {
    return {
      visible: false,
      opacity: 0,
      xPercent: first.xPercent,
      yPercent: first.yPercent,
      vx: 0,
      vy: 0,
      speed: 0,
      bankDeg: 0,
      pressScale: 1,
      rippleProgress: 0,
      rippleAccent: first.accent ?? "gold",
      carriedPayload: null,
      activeSegmentIndex: 0,
    };
  }

  const opacity =
    !staticMode && f < first.frame
      ? clamp((f - (first.frame - leadInFrames)) / leadInFrames, 0, 1)
      : 1;

  if (waypoints.length === 1) {
    return {
      visible: true,
      opacity,
      xPercent: first.xPercent,
      yPercent: first.yPercent,
      vx: 0,
      vy: 0,
      speed: 0,
      bankDeg: 0,
      pressScale: 1,
      rippleProgress: 0,
      rippleAccent: first.accent ?? "gold",
      activeLabel: first.label,
      carriedPayload: null,
      activeSegmentIndex: 0,
    };
  }

  const segments = compileSplineSegments(waypoints, safeFps);
  let x = first.xPercent;
  let y = first.yPercent;
  let vx = 0;
  let vy = 0;
  let activeSeg = segments[0];

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (f < seg.departFrame) {
      if (i === 0) {
        x = seg.p0[0];
        y = seg.p0[1];
        activeSeg = seg;
      }
      break;
    }
    activeSeg = seg;
    if (f <= seg.arriveFrame) {
      const span = Math.max(1, seg.arriveFrame - seg.departFrame);
      const u = clamp((f - seg.departFrame) / span, 0, 1);
      const s = fittsEase(u);
      const dsDu = fittsEaseDerivative(u);
      const [px, py] = evalQuadBezier(seg.p0, seg.control, seg.p1, s);
      const [tx, ty] = evalQuadBezierTangent(seg.p0, seg.control, seg.p1, s);
      const durSec = span / safeFps;
      x = px;
      y = py;
      vx = (tx * dsDu) / durSec;
      vy = (ty * dsDu) / durSec;
      break;
    } else {
      x = seg.p1[0];
      y = seg.p1[1];
      vx = 0;
      vy = 0;
    }
  }

  const speed = Math.hypot(vx, vy);
  // Smooth ergonomic bank angle proportional to horizontal & vertical momentum, clamped to [-16°, +16°]
  const rawBank = clamp(vx * 0.085 - vy * 0.025, -16, 16);
  const speedWeight = clamp(speed / 42, 0, 1);
  const bankDeg = staticMode ? 0 : rawBank * speedWeight;

  // Click squash + voxel ripple evaluation (pointer tip stays locked on target during dwell)
  let pressScale = 1;
  let rippleProgress = 0;
  let rippleAccent: HighlightColor = activeSeg.accent;
  let activeLabel: string | undefined;

  const squashWindow = Math.max(5, Math.round(safeFps * 0.22));
  const rippleWindow = Math.max(14, Math.round(safeFps * 0.72));

  for (const wp of waypoints) {
    if (!wp.click) continue;
    const dt = f - wp.frame;
    if (!staticMode && dt >= 0 && dt <= squashWindow) {
      const squash = Math.sin((dt / squashWindow) * Math.PI);
      pressScale = 1 - squash * 0.19;
    }
    if (!staticMode && dt >= 0 && dt <= rippleWindow) {
      rippleProgress = 1 - Math.pow(1 - dt / rippleWindow, 3);
      rippleAccent = wp.accent ?? "gold";
      activeLabel = wp.label;
    }
  }

  if (!activeLabel) {
    for (const wp of waypoints) {
      if (wp.label && Math.abs(f - wp.frame) <= Math.round(safeFps * 0.85)) {
        activeLabel = wp.label;
        break;
      }
    }
  }

  // Carried item pendulum state
  let carriedPayload: EvaluatedCursorState["carriedPayload"] = null;
  for (const seg of segments) {
    if (!seg.carry) continue;
    const releaseTail = seg.arriveFrame + Math.round(safeFps * 0.26);
    if (f >= seg.departFrame && f <= releaseTail) {
      const { swingDeg, dropBounce } = staticMode
        ? { swingDeg: 0, dropBounce: 0 }
        : evaluatePendulumSwingDeg(seg, f, safeFps);
      carriedPayload = {
        active: f < seg.arriveFrame,
        icon: seg.carry.icon,
        label: seg.carry.label,
        swingDeg,
        dropBounce,
      };
      break;
    }
  }

  return {
    visible: true,
    opacity,
    xPercent: x,
    yPercent: y,
    vx,
    vy,
    speed,
    bankDeg,
    pressScale,
    rippleProgress,
    rippleAccent,
    activeLabel,
    carriedPayload,
    activeSegmentIndex: activeSeg.index,
  };
}

/**
 * Extracts deterministic spatial stereo audio cues from cursor spline segments:
 * - Maps landing X% [0..100] -> stereo pan [-0.46..+0.46]
 * - Emits velocity-shaped `cloud_whoosh` on fast cross-stage sweeps (chord > 34%)
 * - Emits tactile `click` (or custom foley ID) on click frames with subtle natural pitch inflection
 */
export function extractCursorKinematicCues(
  waypoints: KinematicWaypoint[],
  options: {
    fps: number;
    sceneOffsetFrame?: number;
    sceneId?: string;
  }
): VideoAudioCue[] {
  const segments = compileSplineSegments(waypoints, options.fps);
  const offset = options.sceneOffsetFrame ?? 0;
  const cues: VideoAudioCue[] = [];

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (seg.foley === false) continue;
    const chord = Math.hypot(seg.p1[0] - seg.p0[0], seg.p1[1] - seg.p0[1]);
    const panFrom = clamp(((seg.p0[0] - 50) / 50) * 0.46, -0.48, 0.48);
    const panTo = clamp(((seg.p1[0] - 50) / 50) * 0.46, -0.48, 0.48);

    // Velocity-envelope air sweep on large intentional stage traversals
    if (chord >= 34 && seg.peakSpeed >= 55) {
      cues.push({
        frame: offset + seg.departFrame,
        fps: options.fps,
        sound: "cloud_whoosh",
        channel: "ui",
        volume: clamp(0.22 + (chord / 100) * 0.24, 0.2, 0.44),
        pan: Number(((panFrom + panTo) * 0.5).toFixed(3)),
        velocityCurve: seg.velocityEnvelope,
        label: seg.label ? `指针掠过 · ${seg.label}` : "指针运动扫风",
        sceneId: options.sceneId,
      });
    }

    if (seg.click) {
      const soundId: SoundEffectId =
        typeof seg.foley === "string"
          ? seg.foley
          : seg.carry
            ? "craft_anvil"
            : "click";
      // Subtle deterministic +/- 0.8 semitone organic variation so repeated clicks never sound robotic
      const pitchSemitones = ((i * 3) % 5 - 2) * 0.35;
      cues.push({
        frame: offset + seg.arriveFrame,
        fps: options.fps,
        sound: soundId,
        channel: "ui",
        volume: seg.carry ? 0.78 : 0.74,
        pan: Number(panTo.toFixed(3)),
        pitchSemitones,
        label: seg.label ? `指针点击 · ${seg.label}` : "指针点击",
        sceneId: options.sceneId,
      });
    }
  }

  return cues;
}

const BRIGHT_ACCENT_SOUNDS = new Set<SoundEffectId>([
  "achievement_chime",
  "unlock_chord",
  "hidden_portal",
  "timeline_step",
  "quest_pop",
  "heal_chime",
  "coin_buy",
]);

/**
 * Acoustic Frequency & Density Governor:
 * Prevents high-frequency fatigue during rapid staggered animations by:
 * 1. Limiting bright crystalline accents to <= 2 within any 0.75s window (demoting middle bursts to warm tactile `tick`/`click`)
 * 2. Tapering gain & sweeping subtle stereo pan across rapid consecutive micro-ticks (< 90ms apart)
 */
export function governAudioCueDensity(cues: VideoAudioCue[], defaultFps = 30): VideoAudioCue[] {
  if (cues.length <= 1) return cues.slice();

  const sorted = cues
    .map((c) => ({ ...c }))
    .sort((a, b) => a.frame / (a.fps ?? defaultFps) - b.frame / (b.fps ?? defaultFps));

  const brightTimesSec: number[] = [];
  let burstRun = 0;
  let prevSec = -999;

  for (let i = 0; i < sorted.length; i++) {
    const cue = sorted[i];
    const fps = Math.max(1, cue.fps ?? defaultFps);
    const tSec = cue.frame / fps;
    const dt = tSec - prevSec;

    if (dt < 0.095) {
      burstRun++;
    } else {
      burstRun = 0;
    }

    // Demote excess bright crystalline accents inside dense 0.75s windows (keep first & final climax!)
    if (BRIGHT_ACCENT_SOUNDS.has(cue.sound)) {
      while (brightTimesSec.length > 0 && tSec - brightTimesSec[0] > 0.75) {
        brightTimesSec.shift();
      }
      const nextIsAlsoBrightSoon =
        i + 1 < sorted.length &&
        BRIGHT_ACCENT_SOUNDS.has(sorted[i + 1].sound) &&
        sorted[i + 1].frame / (sorted[i + 1].fps ?? defaultFps) - tSec < 0.45;

      if (brightTimesSec.length >= 2 && nextIsAlsoBrightSoon) {
        cue.sound = "tick";
        cue.volume = Number(((cue.volume ?? 0.75) * 0.72).toFixed(3));
      } else {
        brightTimesSec.push(tSec);
      }
    }

    // Progressive tactile taper on machine-gun stagger bursts (>= 2 within 95ms)
    if (burstRun >= 2 && (cue.sound === "tick" || cue.sound === "click" || cue.sound === "hover")) {
      const taper = Math.max(0.38, Math.pow(0.84, burstRun - 1));
      cue.volume = Number(((cue.volume ?? 0.7) * taper).toFixed(3));
      if (cue.pan === undefined) {
        cue.pan = Number((clamp(-0.32 + (burstRun % 5) * 0.16, -0.42, 0.42)).toFixed(3));
      }
    }

    prevSec = tSec;
  }

  return sorted;
}
