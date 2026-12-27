import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMcPortalHost, useMcUi } from "../core";
import type { SoundEffectId } from "../core";
import { AchievementToast } from "./AchievementToast";
import type { AchievementToastProps, AchievementToastVariant } from "./AchievementToast";

export interface PixelToastItem
  extends Omit<AchievementToastProps, "onDismiss" | "frame" | "fps" | "staticMode"> {
  id: string;
  sound?: SoundEffectId | false;
  tone?: "default" | "error";
}

export type PixelToastInput = Omit<PixelToastItem, "id"> & { id?: string };

export interface PixelToastContextValue {
  push: (toast: PixelToastInput) => string;
  dismiss: (id: string) => void;
  clear: () => void;
  toasts: PixelToastItem[];
}

const PixelToastContext = createContext<PixelToastContextValue | null>(null);

export interface PixelToastProviderProps {
  position?: "top-right" | "top-center" | "bottom-right";
  maxVisible?: number;
  defaultDurationMs?: number;
  /** Vertical offset in px when positioned at top-right or top-center (e.g. below a sticky bar) */
  offsetTop?: number;
  children: React.ReactNode;
}

function defaultSoundForVariant(
  variant: AchievementToastVariant = "standard",
  tone?: "default" | "error"
): SoundEffectId {
  if (tone === "error") return "error_buzz";
  switch (variant) {
    case "hidden":
      return "hidden_portal";
    case "title":
      return "unlock_chord";
    case "stat_bonus":
    case "reward_delta":
      return "quest_pop";
    case "standard":
    case "subcaption":
    default:
      return "achievement_chime";
  }
}

const POSITION_STYLES: Record<NonNullable<PixelToastProviderProps["position"]>, React.CSSProperties> = {
  "top-right": {
    top: 18,
    right: 18,
    alignItems: "flex-end",
  },
  "top-center": {
    top: 18,
    left: "50%",
    transform: "translateX(-50%)",
    alignItems: "center",
  },
  "bottom-right": {
    bottom: 18,
    right: 18,
    alignItems: "flex-end",
    flexDirection: "column-reverse",
  },
};

interface AnimatedToastEntryProps {
  item: PixelToastItem;
  onDismiss: (id: string) => void;
  exiting: boolean;
  position: NonNullable<PixelToastProviderProps["position"]>;
  reducedMotion: boolean;
}

const AnimatedToastEntry: React.FC<AnimatedToastEntryProps> = ({
  item,
  onDismiss,
  exiting,
  position,
  reducedMotion,
}) => {
  const { id, sound: _sound, tone: _tone, ...toastProps } = item;
  const enterOffset =
    position === "top-center" ? "translateY(-18px) scale(0.94)" : "translateX(28px) scale(0.95)";
  const [entered, setEntered] = useState(reducedMotion);

  React.useEffect(() => {
    if (reducedMotion) return;
    const raf = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  return (
    <div
      style={{
        width: "min(440px, calc(100vw - 32px))",
        pointerEvents: "auto",
        opacity: exiting ? 0 : entered ? 1 : 0,
        transform: exiting
          ? enterOffset
          : entered
            ? "translate3d(0, 0, 0) scale(1)"
            : enterOffset,
        transition: reducedMotion
          ? "none"
          : "transform 280ms cubic-bezier(0.22, 1.35, 0.36, 1), opacity 200ms ease",
      }}
    >
      <AchievementToast
        {...toastProps}
        dismissible={toastProps.dismissible ?? true}
        onDismiss={() => onDismiss(id)}
      />
    </div>
  );
};

export const PixelToastProvider: React.FC<PixelToastProviderProps> = ({
  position = "top-right",
  maxVisible = 4,
  defaultDurationMs = 4600,
  offsetTop = 18,
  children,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const portalHost = useMcPortalHost();
  const [toasts, setToasts] = useState<PixelToastItem[]>([]);
  const [exitingIds, setExitingIds] = useState<Record<string, boolean>>({});
  const idCounterRef = useRef(0);

  const dismiss = useCallback(
    (id: string) => {
      setExitingIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
      const delay = reducedMotion ? 0 : 210;
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
        setExitingIds((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }, delay);
    },
    [reducedMotion]
  );

  const push = useCallback(
    (input: PixelToastInput): string => {
      idCounterRef.current += 1;
      const id = input.id ?? `mc-toast-${Date.now()}-${idCounterRef.current}`;
      const durationMs = input.durationMs ?? defaultDurationMs;
      const item: PixelToastItem = {
        ...input,
        id,
        durationMs,
      };

      const soundToPlay =
        input.sound === false
          ? null
          : input.sound ?? defaultSoundForVariant(input.variant, input.tone);
      if (soundToPlay) {
        playSound(soundToPlay);
      }

      setToasts((prev) => {
        const next = [item, ...prev.filter((t) => t.id !== id)];
        return next.slice(0, Math.max(1, maxVisible));
      });
      return id;
    },
    [defaultDurationMs, maxVisible, playSound]
  );

  const clear = useCallback(() => {
    setToasts([]);
    setExitingIds({});
  }, []);

  const value = useMemo<PixelToastContextValue>(
    () => ({ push, dismiss, clear, toasts }),
    [push, dismiss, clear, toasts]
  );

  const posStyle: React.CSSProperties =
    position === "bottom-right"
      ? POSITION_STYLES[position]
      : { ...POSITION_STYLES[position], top: offsetTop };

  const overlay = (
    <div
      aria-label="系统通知队列"
      style={{
        position: "fixed",
        zIndex: 9200,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        pointerEvents: "none",
        maxWidth: "calc(100vw - 24px)",
        fontFamily: "var(--mc-font-pixel)",
        color: "var(--mc-text-primary)",
        boxSizing: "border-box",
        ...posStyle,
      }}
    >
      {toasts.map((item) => (
        <AnimatedToastEntry
          key={item.id}
          item={item}
          onDismiss={dismiss}
          exiting={Boolean(exitingIds[item.id])}
          position={position}
          reducedMotion={reducedMotion}
        />
      ))}
    </div>
  );

  return (
    <PixelToastContext.Provider value={value}>
      {children}
      {portalHost ? createPortal(overlay, portalHost) : overlay}
    </PixelToastContext.Provider>
  );
};

export function usePixelToast(): PixelToastContextValue {
  const ctx = useContext(PixelToastContext);
  if (ctx) return ctx;
  return {
    push: () => "",
    dismiss: () => undefined,
    clear: () => undefined,
    toasts: [],
  };
}
