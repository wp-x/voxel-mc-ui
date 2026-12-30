/**
 * Headless Director Kernel — Content-Addressed Take History (`TakeLedger`)
 *
 * Git-inspired lightweight revision ledger for deterministic video projects:
 * - Zero redundant asset copying (~3 KB JSON snapshot per Take)
 * - Synchronous deterministic 64-bit FNV-1a / Sip-mix content hash (`takeHash`, 12 hex chars)
 *   that works identically in browsers, WebWorkers, SSR, and Node.js without async WebCrypto!
 * - Deduplicates identical edits automatically; restoring an older Take appends a new forward Take.
 */

import type { VoxelVideoStoryboard } from "../catalog";
import { createEmptyDirectorPatch, type DirectorPatchSpec } from "./patchProtocol";

export type TakeAuthorSource = "baseline" | "human" | "agent" | "restore";

export interface TakeSnapshot {
  takeNumber: number;
  /** 12-char lowercase hex content fingerprint over canonical (storyboard + patch). */
  takeHash: string;
  label: string;
  source: TakeAuthorSource;
  createdAt: string;
  storyboard: VoxelVideoStoryboard;
  patch: DirectorPatchSpec;
}

export interface TakeLedger {
  projectKey: string;
  storyboardId: string;
  takes: TakeSnapshot[];
}

/** Recursively sorts object keys for stable canonical JSON serialization (excludes volatile timestamps). */
export function canonicalizeForDigest(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(Number(value.toFixed(6))) : "null";
  }
  if (typeof value === "boolean" || typeof value === "string") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeForDigest(item)).join(",")}]`;
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj)
      .filter((k) => k !== "updatedAt" && k !== "createdAt" && obj[k] !== undefined)
      .sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalizeForDigest(obj[k])}`).join(",")}}`;
  }
  return "null";
}

/**
 * Dual-lane 64-bit deterministic content hash producing a 12-hex-char fingerprint (`^[a-f0-9]{12}$`).
 * Synchronous & dependency-free across browser main thread and Node CLI.
 */
export function computeTakeHash(
  storyboard: VoxelVideoStoryboard,
  patch?: DirectorPatchSpec | null
): string {
  const payload = canonicalizeForDigest({
    storyboard,
    patch: patch ?? createEmptyDirectorPatch(storyboard.id),
  });

  let h1 = 0x811c9dc5;
  let h2 = 0xc96c5795;
  for (let i = 0; i < payload.length; i++) {
    const code = payload.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + ((i & 0xff) << 3);
    h2 = Math.imul(h2, 0x27d4eb2d);
    h2 ^= h2 >>> 15;
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 0x85ebca6b) >>> 0;
  h2 = Math.imul(h2 ^ (h2 >>> 13), 0xc2b2ae35) >>> 0;

  const hex1 = h1.toString(16).padStart(8, "0");
  const hex2 = (h2 & 0xffff).toString(16).padStart(4, "0");
  return `${hex1}${hex2}`;
}

export function formatTakeBadge(takeNumber: number): string {
  return `T${String(Math.max(1, takeNumber)).padStart(2, "0")}`;
}

export function createTakeLedger(
  storyboard: VoxelVideoStoryboard,
  initialPatch?: DirectorPatchSpec | null,
  projectKey?: string
): TakeLedger {
  const patch = initialPatch ?? createEmptyDirectorPatch(storyboard.id);
  const takeHash = computeTakeHash(storyboard, patch);
  const initialTake: TakeSnapshot = {
    takeNumber: 1,
    takeHash,
    label: "初始分镜基线",
    source: "baseline",
    createdAt: new Date().toISOString(),
    storyboard: JSON.parse(JSON.stringify(storyboard)),
    patch: JSON.parse(JSON.stringify(patch)),
  };

  return {
    projectKey: projectKey ?? `voxel-${storyboard.id}`,
    storyboardId: storyboard.id,
    takes: [initialTake],
  };
}

/**
 * Commits a new Take into the ledger ONLY if its canonical `takeHash` differs from the head Take
 * (unless `source === "restore"`, which always records a clear forward audit entry).
 */
export function commitTakeSnapshot(
  ledger: TakeLedger,
  storyboard: VoxelVideoStoryboard,
  patch: DirectorPatchSpec,
  options: {
    label: string;
    source?: TakeAuthorSource;
  }
): { ledger: TakeLedger; head: TakeSnapshot; created: boolean } {
  const takeHash = computeTakeHash(storyboard, patch);
  const currentHead = ledger.takes[ledger.takes.length - 1];
  const source = options.source ?? "human";

  if (currentHead && currentHead.takeHash === takeHash && source !== "restore") {
    return { ledger, head: currentHead, created: false };
  }

  const nextNumber = (currentHead?.takeNumber ?? 0) + 1;
  const snapshot: TakeSnapshot = {
    takeNumber: nextNumber,
    takeHash,
    label: options.label,
    source,
    createdAt: new Date().toISOString(),
    storyboard: JSON.parse(JSON.stringify(storyboard)),
    patch: JSON.parse(JSON.stringify(patch)),
  };

  const nextLedger: TakeLedger = {
    ...ledger,
    takes: [...ledger.takes, snapshot],
  };

  return { ledger: nextLedger, head: snapshot, created: true };
}

/**
 * Restores a historical Take by number, creating a new forward Take so history remains append-only.
 */
export function restoreTakeFromLedger(
  ledger: TakeLedger,
  targetTakeNumber: number
): { ledger: TakeLedger; head: TakeSnapshot } {
  const target = ledger.takes.find((t) => t.takeNumber === targetTakeNumber);
  if (!target) {
    throw new Error(`未找到历史版本 ${formatTakeBadge(targetTakeNumber)}`);
  }
  const { ledger: nextLedger, head } = commitTakeSnapshot(
    ledger,
    target.storyboard,
    target.patch,
    {
      label: `从 ${formatTakeBadge(target.takeNumber)} (${target.takeHash.slice(0, 6)}) 恢复为新版本`,
      source: "restore",
    }
  );
  return { ledger: nextLedger, head };
}
