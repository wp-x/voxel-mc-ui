import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { TextSegment } from "./types";

/* ==========================================================================
   1. useHotkeys — Game & UI keyboard shortcut binding manager
   ========================================================================== */

export interface UseHotkeysOptions {
  enabled?: boolean;
  allowInInputs?: boolean;
  preventDefault?: boolean;
}

function normalizeCombo(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.ctrlKey) parts.push("ctrl");
  if (e.metaKey) parts.push("meta");
  if (e.altKey) parts.push("alt");
  if (e.shiftKey) parts.push("shift");
  const k = e.key.toLowerCase();
  if (!["control", "meta", "alt", "shift"].includes(k)) {
    parts.push(k === " " ? "space" : k);
  }
  return parts.join("+");
}

function isMacPlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  return /mac/i.test(navigator.platform || navigator.userAgent || "");
}

function normalizeBindingKey(raw: string): string {
  return raw
    .toLowerCase()
    .split("+")
    .map((p) => p.trim())
    .map((p) => {
      if (p === "mod") return isMacPlatform() ? "meta" : "ctrl";
      if (p === "cmd" || p === "command") return "meta";
      if (p === "control") return "ctrl";
      if (p === "option") return "alt";
      if (p === "esc") return "escape";
      if (p === " ") return "space";
      return p;
    })
    .filter(Boolean)
    .sort((a, b) => {
      const order = ["ctrl", "meta", "alt", "shift"];
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    })
    .join("+");
}

export function useHotkeys(
  bindings: Record<string, (e: KeyboardEvent) => void>,
  options: UseHotkeysOptions = {}
): void {
  const { enabled = true, allowInInputs = false, preventDefault = true } = options;
  const bindingsRef = useRef(bindings);
  bindingsRef.current = bindings;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (inInput && !allowInInputs) return;

      const pressed = normalizeCombo(e);
      const rawKey = e.key.toLowerCase() === " " ? "space" : e.key.toLowerCase();

      for (const [pattern, handler] of Object.entries(bindingsRef.current)) {
        const normalized = normalizeBindingKey(pattern);
        if (normalized === pressed || (pattern.indexOf("+") === -1 && normalized === rawKey)) {
          if (preventDefault) e.preventDefault();
          handler(e);
          return;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, allowInInputs, preventDefault]);
}

/* ==========================================================================
   2. useRovingGridFocus — Keyboard roving focus for inventories/skill trees
   ========================================================================== */

export interface UseRovingGridFocusOptions {
  count: number;
  columns?: number;
  loop?: boolean;
  initialIndex?: number;
  onSelect?: (index: number) => void;
}

export function useRovingGridFocus({
  count,
  columns = 1,
  loop = true,
  initialIndex = 0,
  onSelect,
}: UseRovingGridFocusOptions) {
  const [activeIndex, setActiveIndex] = useState(
    count > 0 ? Math.max(0, Math.min(count - 1, initialIndex)) : 0
  );

  const move = useCallback(
    (delta: number) => {
      if (count <= 0) return;
      setActiveIndex((prev) => {
        const next = prev + delta;
        if (loop) {
          return ((next % count) + count) % count;
        }
        return Math.max(0, Math.min(count - 1, next));
      });
    },
    [count, loop]
  );

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (count <= 0) return;
      switch (e.key) {
        case "ArrowRight":
          e.preventDefault();
          move(1);
          break;
        case "ArrowLeft":
          e.preventDefault();
          move(-1);
          break;
        case "ArrowDown":
          e.preventDefault();
          move(columns);
          break;
        case "ArrowUp":
          e.preventDefault();
          move(-columns);
          break;
        case "Home":
          e.preventDefault();
          setActiveIndex(0);
          break;
        case "End":
          e.preventDefault();
          setActiveIndex(count - 1);
          break;
        case "Enter":
        case " ":
          e.preventDefault();
          onSelect?.(activeIndex);
          break;
      }
    },
    [count, columns, move, onSelect, activeIndex]
  );

  return {
    activeIndex,
    setActiveIndex,
    onKeyDown,
    getTabIndex: (index: number) => (index === activeIndex ? 0 : -1),
  };
}

/* ==========================================================================
   3. useInventoryState — Headless stacking, merge, swap, split, consume
   ========================================================================== */

export interface StackableItem {
  id: string;
  quantity?: number;
  maxStack?: number;
}

export interface UseInventoryStateOptions {
  defaultMaxStack?: number;
}

export function useInventoryState<T extends StackableItem>(
  initialSlots: Array<T | null>,
  options: UseInventoryStateOptions = {}
) {
  const { defaultMaxStack = 64 } = options;
  const [slots, setSlots] = useState<Array<T | null>>(() => [...initialSlots]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(0);
  const initialRef = useRef(initialSlots);

  const moveOrMerge = useCallback(
    (from: number, to: number) => {
      if (from === to) return;
      setSlots((prev) => {
        if (from < 0 || to < 0 || from >= prev.length || to >= prev.length) return prev;
        const src = prev[from];
        if (!src) return prev;
        const dst = prev[to];
        const next = [...prev];

        if (dst && dst.id === src.id) {
          const maxStack = dst.maxStack ?? src.maxStack ?? defaultMaxStack;
          const srcQty = src.quantity ?? 1;
          const dstQty = dst.quantity ?? 1;
          if (dstQty < maxStack) {
            const transferable = Math.min(srcQty, maxStack - dstQty);
            next[to] = { ...dst, quantity: dstQty + transferable };
            const remainder = srcQty - transferable;
            next[from] = remainder > 0 ? { ...src, quantity: remainder } : null;
            return next;
          }
        }

        next[to] = src;
        next[from] = dst;
        return next;
      });
    },
    [defaultMaxStack]
  );

  const splitHalf = useCallback((index: number): boolean => {
    let didSplit = false;
    setSlots((prev) => {
      const item = prev[index];
      const qty = item?.quantity ?? 1;
      if (!item || qty < 2) return prev;
      const emptyIdx = prev.findIndex((s, i) => i !== index && s === null);
      if (emptyIdx === -1) return prev;

      const splitQty = Math.ceil(qty / 2);
      const remainQty = qty - splitQty;
      const next = [...prev];
      next[index] = { ...item, quantity: remainQty };
      next[emptyIdx] = { ...item, quantity: splitQty };
      didSplit = true;
      return next;
    });
    return didSplit;
  }, []);

  const consume = useCallback((index: number, count = 1) => {
    setSlots((prev) => {
      const item = prev[index];
      if (!item) return prev;
      const qty = item.quantity ?? 1;
      const next = [...prev];
      if (qty <= count) {
        next[index] = null;
      } else {
        next[index] = { ...item, quantity: qty - count };
      }
      return next;
    });
  }, []);

  const setSlot = useCallback((index: number, item: T | null) => {
    setSlots((prev) => {
      if (index < 0 || index >= prev.length) return prev;
      const next = [...prev];
      next[index] = item;
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setSlots([...initialRef.current]);
    setSelectedIndex(0);
  }, []);

  return {
    slots,
    setSlots,
    selectedIndex,
    setSelectedIndex,
    moveOrMerge,
    splitHalf,
    consume,
    setSlot,
    reset,
  };
}

/* ==========================================================================
   4. useTypewriter — Rich segment typewriter reveal with punctuation pauses
   ========================================================================== */

interface FlatChar {
  ch: string;
  highlight?: boolean;
  color?: TextSegment["color"];
}

function getPauseMs(ch: string): number {
  if ("。！？…".includes(ch)) return 260;
  if ("，、；：".includes(ch)) return 140;
  if (ch === "\n") return 220;
  return 0;
}

export interface UseTypewriterOptions {
  speedCharsPerSec?: number;
  autoPlay?: boolean;
  reducedMotion?: boolean;
  replayKey?: string | number;
  onChar?: (ch: string, index: number) => void;
  onComplete?: () => void;
}

export function useTypewriter(
  segments: TextSegment[],
  options: UseTypewriterOptions = {}
) {
  const {
    speedCharsPerSec = 28,
    autoPlay = true,
    reducedMotion = false,
    replayKey = 0,
    onChar,
    onComplete,
  } = options;

  const flatChars = useMemo<FlatChar[]>(() => {
    const out: FlatChar[] = [];
    for (const seg of segments) {
      for (const ch of seg.text) {
        out.push({ ch, highlight: seg.highlight, color: seg.color });
      }
    }
    return out;
  }, [segments]);

  const signature = useMemo(
    () =>
      `${replayKey}|${segments
        .map((s) => `${s.text}:${s.highlight ? 1 : 0}:${s.color ?? ""}`)
        .join("|")}`,
    [replayKey, segments]
  );

  const [revealedCount, setRevealedCount] = useState(
    reducedMotion || !autoPlay ? flatChars.length : 0
  );
  const completedRef = useRef(false);
  const onCharRef = useRef(onChar);
  const onCompleteRef = useRef(onComplete);
  onCharRef.current = onChar;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    completedRef.current = false;
    if (reducedMotion || !autoPlay) {
      setRevealedCount(flatChars.length);
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current?.();
      }
      return;
    }
    setRevealedCount(0);
  }, [signature, reducedMotion, autoPlay, flatChars.length]);

  useEffect(() => {
    if (reducedMotion || !autoPlay) return;
    if (revealedCount >= flatChars.length) {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current?.();
      }
      return;
    }

    const baseDelay = Math.max(12, Math.round(1000 / Math.max(4, speedCharsPerSec)));
    const prevCh = revealedCount > 0 ? flatChars[revealedCount - 1]?.ch ?? "" : "";
    const timer = window.setTimeout(() => {
      const nextCh = flatChars[revealedCount]?.ch ?? "";
      onCharRef.current?.(nextCh, revealedCount);
      setRevealedCount((c) => Math.min(flatChars.length, c + 1));
    }, baseDelay + getPauseMs(prevCh));

    return () => window.clearTimeout(timer);
  }, [revealedCount, flatChars, speedCharsPerSec, autoPlay, reducedMotion]);

  const isComplete = revealedCount >= flatChars.length;

  const visibleSegments = useMemo<TextSegment[]>(() => {
    if (isComplete) return segments;
    const out: TextSegment[] = [];
    for (let i = 0; i < Math.min(revealedCount, flatChars.length); i++) {
      const cur = flatChars[i];
      const last = out[out.length - 1];
      if (last && last.highlight === cur.highlight && last.color === cur.color) {
        last.text += cur.ch;
      } else {
        out.push({ text: cur.ch, highlight: cur.highlight, color: cur.color });
      }
    }
    return out;
  }, [isComplete, segments, revealedCount, flatChars]);

  const skip = useCallback(() => {
    setRevealedCount(flatChars.length);
    if (!completedRef.current) {
      completedRef.current = true;
      onCompleteRef.current?.();
    }
  }, [flatChars.length]);

  return {
    visibleSegments,
    revealedCount,
    totalCount: flatChars.length,
    isComplete,
    skip,
  };
}
