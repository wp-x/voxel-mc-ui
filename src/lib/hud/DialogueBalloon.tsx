import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  HighlightText,
  MC_RARITY_SPECS,
  PixelIcon,
  useMcUi,
  type CustomIconName,
  type McBaseProps,
  type RarityTier,
  type TextSegment,
} from "../core";

export interface DialogueChoice {
  id: string;
  label: string;
  hotkey?: number | string;
  badge?: string;
  requirement?: string;
  locked?: boolean;
  icon?: CustomIconName;
  onSelect?: () => void;
}

export interface DialogueBalloonProps extends McBaseProps {
  speaker?: string;
  speakerColor?: string;
  portraitIcon?: CustomIconName;
  portraitSrc?: string;
  portraitAlt?: string;
  portraitRarity?: RarityTier;
  segments?: TextSegment[];
  text?: string;
  speedCharsPerSec?: number;
  autoPlay?: boolean;
  showAdvanceArrow?: boolean;
  advanceLabel?: string;
  onAdvance?: () => void;
  onComplete?: () => void;
  muted?: boolean;
  replayKey?: string | number;
  choices?: DialogueChoice[];
  onChoiceSelect?: (choice: DialogueChoice, index: number) => void;
}

interface FlatChar {
  ch: string;
  highlight?: boolean;
  color?: TextSegment["color"];
}

function getPunctuationPauseMs(ch: string): number {
  if ("。！？…".includes(ch)) return 260;
  if ("，、；：".includes(ch)) return 140;
  if (ch === "\n") return 220;
  return 0;
}

function buildRevealedSegments(chars: FlatChar[], count: number): TextSegment[] {
  if (count <= 0) return [];
  const out: TextSegment[] = [];
  const limit = Math.min(count, chars.length);
  for (let i = 0; i < limit; i++) {
    const cur = chars[i];
    const last = out[out.length - 1];
    if (last && last.highlight === cur.highlight && last.color === cur.color) {
      last.text += cur.ch;
    } else {
      out.push({ text: cur.ch, highlight: cur.highlight, color: cur.color });
    }
  }
  return out;
}

export const DialogueBalloon: React.FC<DialogueBalloonProps> = ({
  speaker,
  speakerColor = "var(--mc-gold)",
  portraitIcon,
  portraitSrc,
  portraitAlt = "",
  portraitRarity = "common",
  segments,
  text,
  speedCharsPerSec = 28,
  autoPlay = true,
  showAdvanceArrow = true,
  advanceLabel,
  onAdvance,
  onComplete,
  muted = false,
  replayKey = 0,
  choices,
  onChoiceSelect,
  className,
  style,
}) => {
  const { reducedMotion, playSound } = useMcUi();

  const sourceSegments = useMemo<TextSegment[]>(() => {
    if (segments && segments.length > 0) return segments;
    if (text) return [{ text }];
    return [];
  }, [segments, text]);

  const flatChars = useMemo<FlatChar[]>(() => {
    const arr: FlatChar[] = [];
    for (const seg of sourceSegments) {
      for (const ch of seg.text) {
        arr.push({ ch, highlight: seg.highlight, color: seg.color });
      }
    }
    return arr;
  }, [sourceSegments]);

  const contentSignature = useMemo(
    () => `${replayKey}|${sourceSegments.map((s) => `${s.text}:${s.highlight ? 1 : 0}:${s.color ?? ""}`).join("|")}`,
    [replayKey, sourceSegments]
  );

  const [revealedCount, setRevealedCount] = useState<number>(() =>
    reducedMotion || !autoPlay ? flatChars.length : 0
  );
  const lastTickRef = useRef<number>(0);
  const completedRef = useRef<boolean>(false);
  const onCompleteRef = useRef(onComplete);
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
  }, [contentSignature, reducedMotion, autoPlay, flatChars.length]);

  useEffect(() => {
    if (reducedMotion || !autoPlay) return undefined;
    if (revealedCount >= flatChars.length) {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current?.();
      }
      return undefined;
    }

    const baseDelay = Math.max(12, Math.round(1000 / Math.max(4, speedCharsPerSec)));
    const prevChar = revealedCount > 0 ? flatChars[revealedCount - 1]?.ch ?? "" : "";
    const extraPause = getPunctuationPauseMs(prevChar);

    const timer = window.setTimeout(() => {
      const nextIdx = revealedCount;
      const nextChar = flatChars[nextIdx]?.ch ?? "";
      if (!muted && nextChar.trim() !== "" && !getPunctuationPauseMs(nextChar)) {
        const now = performance.now();
        if (now - lastTickRef.current >= 68) {
          lastTickRef.current = now;
          playSound("tick");
        }
      }
      setRevealedCount((c) => Math.min(flatChars.length, c + 1));
    }, baseDelay + extraPause);

    return () => window.clearTimeout(timer);
  }, [revealedCount, flatChars, speedCharsPerSec, autoPlay, reducedMotion, muted, playSound]);

  const isDone = revealedCount >= flatChars.length;
  const hasChoices = Boolean(choices && choices.length > 0);
  const choicesVisible = isDone && hasChoices;

  const [focusedChoiceIdx, setFocusedChoiceIdx] = useState<number>(0);
  const [shakeState, setShakeState] = useState<{ id: string; tick: number } | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setFocusedChoiceIdx(0);
    setShakeState(null);
  }, [contentSignature, choices?.length]);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  const visibleSegments = useMemo(
    () => (isDone ? sourceSegments : buildRevealedSegments(flatChars, revealedCount)),
    [isDone, sourceSegments, flatChars, revealedCount]
  );

  const triggerChoice = useCallback(
    (choice: DialogueChoice, idx: number) => {
      setFocusedChoiceIdx(idx);
      if (choice.locked) {
        playSound("error_buzz");
        setShakeState((prev) => ({ id: choice.id, tick: (prev?.tick ?? 0) + 1 }));
        if (shakeTimerRef.current !== null) {
          window.clearTimeout(shakeTimerRef.current);
        }
        shakeTimerRef.current = window.setTimeout(() => setShakeState(null), 420);
        return;
      }
      playSound("click");
      choice.onSelect?.();
      onChoiceSelect?.(choice, idx);
    },
    [playSound, onChoiceSelect]
  );

  const handleInteract = () => {
    if (!isDone) {
      setRevealedCount(flatChars.length);
      playSound("click");
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current?.();
      }
      return;
    }
    if (choicesVisible) return;
    if (onAdvance) {
      playSound("click");
      onAdvance();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (choicesVisible && choices) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusedChoiceIdx((prev) => (prev + 1) % choices.length);
        playSound("hover");
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusedChoiceIdx((prev) => (prev - 1 + choices.length) % choices.length);
        playSound("hover");
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const active = choices[focusedChoiceIdx];
        if (active) triggerChoice(active, focusedChoiceIdx);
        return;
      }
      if (e.key >= "1" && e.key <= "9") {
        const idxByKey = choices.findIndex((c, i) =>
          c.hotkey !== undefined ? String(c.hotkey) === e.key : String(i + 1) === e.key
        );
        if (idxByKey !== -1) {
          e.preventDefault();
          triggerChoice(choices[idxByKey], idxByKey);
          return;
        }
      }
    }

    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      handleInteract();
    }
  };

  const hasPortrait = Boolean(portraitIcon || portraitSrc);
  const raritySpec = MC_RARITY_SPECS[portraitRarity];

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={speaker ? `${speaker} 的对话，点击或按空格继续` : "对话气泡，点击或按空格继续"}
      className={`mc-focusable${className ? ` ${className}` : ""}`}
      onClick={handleInteract}
      onKeyDown={handleKeyDown}
      style={{
        position: "relative",
        width: "100%",
        cursor: isDone && !onAdvance ? "default" : "pointer",
        padding: 4,
        background: "var(--mc-card-border-outer)",
        boxShadow: "var(--mc-shadow-lg)",
        userSelect: "none",
        ...style,
      }}
    >
      {/* Speaker nameplate badge anchored above top-left */}
      {speaker && (
        <div
          style={{
            position: "absolute",
            top: -15,
            left: 18,
            zIndex: 4,
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "3px 12px",
            background: "linear-gradient(180deg, #3D4E42 0%, #26332A 100%)",
            border: "3px solid var(--mc-card-border-outer)",
            boxShadow:
              "inset 1px 1px 0 var(--mc-card-border-inner), inset -1px -1px 0 #1A231D, 2px 2px 0 rgba(0,0,0,0.5)",
            fontWeight: 900,
            fontSize: 13,
            color: speakerColor,
            textShadow: "var(--mc-text-shadow-sm)",
            lineHeight: 1.15,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 5,
              height: 5,
              background: speakerColor,
              transform: "rotate(45deg)",
            }}
          />
          <span>{speaker}</span>
        </div>
      )}

      {/* Olive-Charcoal Notched Double-Line Inner Frame */}
      <div
        style={{
          position: "relative",
          padding: 3,
          background: "var(--mc-card-border-inner)",
          boxShadow: "inset 0 0 0 2px var(--mc-card-border-mid)",
        }}
      >
        {/* 4 Stepped Pixel Corner Notches */}
        {[
          { top: -3, left: -3 },
          { top: -3, right: -3 },
          { bottom: -3, left: -3 },
          { bottom: -3, right: -3 },
        ].map((pos, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            style={{
              position: "absolute",
              width: 8,
              height: 8,
              background: "var(--mc-card-border-outer)",
              zIndex: 3,
              pointerEvents: "none",
              ...pos,
            }}
          />
        ))}
        {/* 4 Inner Corner Rivets */}
        {[
          { top: 7, left: 7 },
          { top: 7, right: 7 },
          { bottom: 7, left: 7 },
          { bottom: 7, right: 7 },
        ].map((pos, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            style={{
              position: "absolute",
              width: 4,
              height: 4,
              background: "var(--mc-card-border-inner)",
              boxShadow: "1px 1px 0 var(--mc-card-border-mid)",
              zIndex: 3,
              pointerEvents: "none",
              ...pos,
            }}
          />
        ))}

        {/* Dialogue Surface */}
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "flex-start",
            gap: 14,
            padding: speaker ? "20px 20px 18px" : "16px 20px 18px",
            minHeight: hasPortrait ? 98 : 76,
            background:
              "linear-gradient(180deg, rgba(34, 44, 36, 0.98) 0%, var(--mc-card-bg) 100%)",
            boxShadow: "inset 0 2px 0 rgba(255, 255, 255, 0.08)",
          }}
        >
          {/* Beveled Portrait Slot */}
          {hasPortrait && (
            <div
              style={{
                position: "relative",
                width: 68,
                height: 68,
                flexShrink: 0,
                padding: 3,
                background: "#0C100D",
                border: `2px solid ${raritySpec.border}`,
                boxShadow: `inset 2px 2px 0 #1C231D, inset -2px -2px 0 #6D7F71, 0 0 10px ${raritySpec.glow}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
              }}
            >
              {portraitSrc ? (
                <img
                  src={portraitSrc}
                  alt={portraitAlt}
                  className="mc-pixelated"
                  draggable={false}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : portraitIcon ? (
                <PixelIcon name={portraitIcon} size={46} alt={portraitAlt} />
              ) : null}
            </div>
          )}

          {/* Typewriter Text */}
          <div
            aria-live="polite"
            style={{
              flex: 1,
              minWidth: 0,
              fontSize: 15,
              lineHeight: 1.72,
              fontWeight: 600,
              color: "var(--mc-text-primary)",
              textShadow: "var(--mc-text-shadow-sm)",
              whiteSpace: "pre-wrap",
              paddingRight: 18,
            }}
          >
            <HighlightText segments={visibleSegments} />
            {!isDone && (
              <span
                aria-hidden="true"
                style={{
                  display: "inline-block",
                  width: 8,
                  height: 15,
                  marginLeft: 3,
                  verticalAlign: "text-bottom",
                  background: "var(--mc-gold)",
                  boxShadow: "1px 1px 0 #0C100D",
                  animation: reducedMotion ? "none" : "mc-caret-blink 0.65s steps(1) infinite",
                }}
              />
            )}
          </div>

          {/* Blinking Pixel Advance Arrow ▼ */}
          {showAdvanceArrow && isDone && !hasChoices && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                right: 16,
                bottom: 10,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                color: "var(--mc-gold)",
                fontSize: 11,
                fontWeight: 800,
                textShadow: "1px 1px 0 #0C100D",
                animation: reducedMotion ? "none" : "mc-caret-blink 0.9s steps(1) infinite",
              }}
            >
              {advanceLabel && <span>{advanceLabel}</span>}
              <span style={{ fontSize: 13, lineHeight: 1 }}>▼</span>
            </div>
          )}
        </div>

        {/* Interactive Branching Dialogue Choices (expands smoothly on reveal complete) */}
        {hasChoices && choices && (
          <div
            role="listbox"
            aria-label="对话选项"
            style={{
              maxHeight: choicesVisible ? Math.max(220, choices.length * 64 + 28) : 0,
              opacity: choicesVisible ? 1 : 0,
              overflow: "hidden",
              transition: reducedMotion
                ? "none"
                : "max-height 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease",
              background:
                "linear-gradient(180deg, rgba(19, 27, 22, 0.98) 0%, rgba(15, 21, 18, 0.99) 100%)",
              borderTop: choicesVisible ? "2px dashed rgba(126, 152, 134, 0.45)" : "none",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 6,
                padding: "10px 16px 12px",
              }}
            >
              {choices.map((choice, idx) => {
                const isFocused = focusedChoiceIdx === idx;
                const isShaking = shakeState?.id === choice.id;
                const displayKey = choice.hotkey ?? (idx < 9 ? idx + 1 : undefined);
                return (
                  <button
                    key={
                      isShaking
                        ? `${choice.id}-shake-${shakeState?.tick}`
                        : choice.id
                    }
                    type="button"
                    role="option"
                    aria-selected={isFocused}
                    aria-disabled={choice.locked ? true : undefined}
                    onMouseEnter={() => {
                      if (focusedChoiceIdx !== idx) {
                        setFocusedChoiceIdx(idx);
                        playSound("hover");
                      }
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerChoice(choice, idx);
                    }}
                    className="mc-focusable"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      width: "100%",
                      padding: "8px 12px",
                      textAlign: "left",
                      cursor: choice.locked ? "not-allowed" : "pointer",
                      background: choice.locked
                        ? isFocused
                          ? "rgba(62, 34, 34, 0.72)"
                          : "rgba(38, 30, 32, 0.65)"
                        : isFocused
                          ? "linear-gradient(90deg, rgba(255, 213, 79, 0.2) 0%, rgba(56, 78, 66, 0.92) 100%)"
                          : "rgba(34, 46, 38, 0.78)",
                      border: choice.locked
                        ? isFocused
                          ? "2px solid #EF5350"
                          : "2px solid rgba(138, 92, 92, 0.45)"
                        : isFocused
                          ? "2px solid #FFD54F"
                          : "2px solid rgba(116, 138, 122, 0.45)",
                      boxShadow: isFocused
                        ? choice.locked
                          ? "inset 1px 1px 0 rgba(255,150,150,0.2), 0 0 10px rgba(239,83,80,0.28)"
                          : "inset 1px 1px 0 rgba(255,240,170,0.28), 2px 2px 0 #0C100D"
                        : "1px 1px 0 #0C100D",
                      color: choice.locked ? "#B8A3A3" : isFocused ? "#FFF5CC" : "#E6EFE9",
                      animation:
                        isShaking && !reducedMotion
                          ? "mc-error-shake 0.36s ease-in-out"
                          : "none",
                      transition: reducedMotion ? "none" : "background 120ms ease, border-color 120ms ease",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                      {/* Golden pixel pointer ▶ */}
                      <span
                        aria-hidden="true"
                        style={{
                          display: "inline-block",
                          width: 14,
                          fontSize: 12,
                          lineHeight: 1,
                          color: choice.locked ? "#EF5350" : "#FFD54F",
                          opacity: isFocused ? 1 : 0,
                          transform: isFocused ? "translateX(0)" : "translateX(-4px)",
                          transition: reducedMotion
                            ? "none"
                            : "opacity 110ms ease, transform 110ms ease",
                          textShadow: "1px 1px 0 #0C100D",
                          flexShrink: 0,
                        }}
                      >
                        ▶
                      </span>
                      {displayKey !== undefined && (
                        <span
                          aria-hidden="true"
                          style={{
                            fontFamily: "var(--mc-font-mono)",
                            fontSize: 11,
                            fontWeight: 900,
                            padding: "1px 5px",
                            color: choice.locked ? "#C29C9C" : isFocused ? "#0C100D" : "#FFD54F",
                            background: choice.locked
                              ? "rgba(82, 42, 42, 0.7)"
                              : isFocused
                                ? "#FFD54F"
                                : "rgba(18, 24, 20, 0.85)",
                            border: choice.locked
                              ? "1px solid #965656"
                              : "1px solid rgba(255, 213, 79, 0.55)",
                            lineHeight: 1.2,
                            flexShrink: 0,
                          }}
                        >
                          {displayKey}
                        </span>
                      )}
                      {choice.icon && (
                        <PixelIcon
                          name={choice.icon}
                          size={18}
                          color={choice.locked ? "#B88C8C" : isFocused ? "#FFD54F" : "#C9D8D3"}
                        />
                      )}
                      <span
                        style={{
                          fontSize: 13.5,
                          fontWeight: 800,
                          textShadow: "1px 1px 0 #0C100D",
                          lineHeight: 1.35,
                        }}
                      >
                        {choice.label}
                      </span>
                    </span>

                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        flexShrink: 0,
                      }}
                    >
                      {choice.badge && (
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 800,
                            padding: "1px 6px",
                            color: "#0C100D",
                            background: "#5AF0A4",
                            border: "1px solid #0C100D",
                            lineHeight: 1.3,
                          }}
                        >
                          {choice.badge}
                        </span>
                      )}
                      {choice.requirement && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: choice.locked ? "#FF8A80" : "#8EA5A1",
                            textShadow: "1px 1px 0 #0C100D",
                          }}
                        >
                          {choice.requirement}
                        </span>
                      )}
                      {choice.locked && (
                        <PixelIcon name="lock" size={14} color="#EF5350" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
