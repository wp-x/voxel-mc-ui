import type {
  DirectorPatchSpec,
  StagePinIssue,
  TakeLedger,
  VoxelVideoStoryboard,
} from "../lib";

export interface LiveDemoSyncPayload {
  projectId: string;
  storyboard: VoxelVideoStoryboard;
  patch: DirectorPatchSpec;
  ledger: TakeLedger;
  pins: StagePinIssue[];
  customAudioUrl?: string;
  updatedAt: number;
}

type SyncWireMessage =
  | { type: "sync"; payload: LiveDemoSyncPayload }
  | { type: "clear" };

export const LIVE_DEMO_SYNC_CHANNEL = "voxelcut-live-demo-sync-v1";
export const LIVE_DEMO_STORAGE_KEY = "voxelcut-live-demo-payload-v1";

function isValidPayload(val: unknown): val is LiveDemoSyncPayload {
  if (!val || typeof val !== "object") return false;
  const candidate = val as Partial<LiveDemoSyncPayload>;
  return Boolean(
    candidate.storyboard &&
      Array.isArray(candidate.storyboard.scenes) &&
      candidate.storyboard.scenes.length > 0 &&
      candidate.patch &&
      candidate.ledger &&
      Array.isArray(candidate.ledger.takes) &&
      candidate.ledger.takes.length > 0
  );
}

export function readLiveDemoSync(): LiveDemoSyncPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LIVE_DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidPayload(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Broadcasts transient 60fps pointer drags across open tabs without thrashing localStorage. */
export function broadcastTransientDemoSync(payload: LiveDemoSyncPayload): void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
  try {
    const ch = new BroadcastChannel(LIVE_DEMO_SYNC_CHANNEL);
    const msg: SyncWireMessage = { type: "sync", payload };
    ch.postMessage(msg);
    ch.close();
  } catch {
    // ignore restricted iframe contexts
  }
}

/** Persists and broadcasts live studio edits so `#videostudio` updates in real time. */
export function publishLiveDemoSync(payload: LiveDemoSyncPayload): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LIVE_DEMO_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
  broadcastTransientDemoSync(payload);
}

export function clearLiveDemoSync(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LIVE_DEMO_STORAGE_KEY);
  } catch {
    // ignore
  }
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const ch = new BroadcastChannel(LIVE_DEMO_SYNC_CHANNEL);
      const msg: SyncWireMessage = { type: "clear" };
      ch.postMessage(msg);
      ch.close();
    } catch {
      // ignore
    }
  }
}

export function subscribeLiveDemoSync(
  onUpdate: (payload: LiveDemoSyncPayload | null) => void
): () => void {
  if (typeof window === "undefined") return () => undefined;

  let ch: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      ch = new BroadcastChannel(LIVE_DEMO_SYNC_CHANNEL);
      ch.onmessage = (evt: MessageEvent<SyncWireMessage>) => {
        const data = evt.data;
        if (!data || typeof data !== "object") return;
        if (data.type === "clear") {
          onUpdate(null);
        } else if (data.type === "sync" && isValidPayload(data.payload)) {
          onUpdate(data.payload);
        }
      };
    } catch {
      ch = null;
    }
  }

  const onStorage = (evt: StorageEvent) => {
    if (evt.key !== LIVE_DEMO_STORAGE_KEY) return;
    if (!evt.newValue) {
      onUpdate(null);
      return;
    }
    try {
      const parsed: unknown = JSON.parse(evt.newValue);
      if (isValidPayload(parsed)) onUpdate(parsed);
    } catch {
      // ignore malformed storage write
    }
  };
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener("storage", onStorage);
    if (ch) {
      try {
        ch.close();
      } catch {
        // ignore
      }
    }
  };
}
