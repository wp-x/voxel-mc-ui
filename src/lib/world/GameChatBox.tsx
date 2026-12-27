import React, { useEffect, useMemo, useRef, useState } from "react";
import { MC_RARITY_SPECS, PixelIcon, useMcUi } from "../core";
import type { McBaseProps, RarityTier } from "../core";

export type ChatChannel = "all" | "system" | "party" | "combat";

export interface ChatItemLink {
  id: string;
  name: string;
  rarity: RarityTier;
  category?: string;
  description?: string;
  stats?: Array<{ label: string; value: string; color?: string }>;
}

export interface ChatMessage {
  id: string;
  channel: ChatChannel;
  sender?: string;
  senderColor?: string;
  text: string;
  timestamp?: string;
  itemLinks?: ChatItemLink[];
}

export interface ChatCommandDef {
  command: string;
  description: string;
  usage?: string;
}

export interface GameChatBoxProps extends McBaseProps {
  messages: ChatMessage[];
  commands?: ChatCommandDef[];
  channel?: ChatChannel;
  defaultChannel?: ChatChannel;
  onChannelChange?: (channel: ChatChannel) => void;
  onSendMessage?: (text: string, channel: ChatChannel) => void;
  onItemLinkClick?: (item: ChatItemLink) => void;
  placeholder?: string;
  maxHeight?: number;
  title?: string;
  disabled?: boolean;
}

const CHANNEL_TABS: Array<{ id: ChatChannel; label: string; color: string; tag: string }> = [
  { id: "all", label: "全部", color: "#f4f9f7", tag: "全局" },
  { id: "system", label: "系统", color: "#ffd54f", tag: "系统" },
  { id: "party", label: "队伍", color: "#5af0a4", tag: "队伍" },
  { id: "combat", label: "战斗", color: "#ff8a80", tag: "战斗" },
];

const CHANNEL_META: Record<ChatChannel, { color: string; tag: string }> = {
  all: { color: "#9ab5b3", tag: "全局" },
  system: { color: "#ffd54f", tag: "系统" },
  party: { color: "#5af0a4", tag: "队伍" },
  combat: { color: "#ff8a80", tag: "战斗" },
};

interface ActiveTooltipState {
  item: ChatItemLink;
  x: number;
  y: number;
}

export const GameChatBox: React.FC<GameChatBoxProps> = ({
  messages,
  commands = [],
  channel: controlledChannel,
  defaultChannel = "all",
  onChannelChange,
  onSendMessage,
  onItemLinkClick,
  placeholder = "输入消息，或键入 / 查看指令...",
  maxHeight = 260,
  title = "频道通讯",
  disabled = false,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const [internalChannel, setInternalChannel] = useState<ChatChannel>(defaultChannel);
  const activeChannel = controlledChannel ?? internalChannel;

  const [inputValue, setInputValue] = useState("");
  const [cmdIndex, setCmdIndex] = useState(0);
  const [cmdNavigated, setCmdNavigated] = useState(false);
  const [popupDismissed, setPopupDismissed] = useState(false);
  const [tooltip, setTooltip] = useState<ActiveTooltipState | null>(null);

  const logRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const filteredMessages = useMemo(() => {
    if (activeChannel === "all") return messages;
    return messages.filter((m) => m.channel === activeChannel);
  }, [activeChannel, messages]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [filteredMessages.length, activeChannel]);

  // Hide tooltip when window scrolls so floating card never drifts
  useEffect(() => {
    if (!tooltip) return;
    const hide = () => setTooltip(null);
    window.addEventListener("scroll", hide, true);
    return () => window.removeEventListener("scroll", hide, true);
  }, [tooltip]);

  const commandSuggestions = useMemo(() => {
    if (!inputValue.startsWith("/") || popupDismissed || commands.length === 0) return [];
    const query = inputValue.trim().toLowerCase().split(/\s+/)[0] ?? "/";
    if (inputValue.includes(" ") && commands.some((c) => c.command.toLowerCase() === query)) {
      return [];
    }
    return commands.filter((cmd) => cmd.command.toLowerCase().startsWith(query));
  }, [commands, inputValue, popupDismissed]);

  const handleSelectChannel = (next: ChatChannel) => {
    if (next === activeChannel) return;
    if (controlledChannel === undefined) {
      setInternalChannel(next);
    }
    onChannelChange?.(next);
    playSound("tick");
  };

  const applyCommand = (cmd: ChatCommandDef) => {
    setInputValue(`${cmd.command} `);
    setPopupDismissed(false);
    setCmdNavigated(false);
    setCmdIndex(0);
    playSound("tick");
    inputRef.current?.focus();
  };

  const submitMessage = () => {
    if (disabled) return;
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    const isCommand = trimmed.startsWith("/");
    playSound(isCommand ? "quest_pop" : "click");
    onSendMessage?.(trimmed, activeChannel);
    setInputValue("");
    setPopupDismissed(false);
    setCmdNavigated(false);
    setCmdIndex(0);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (commandSuggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setCmdIndex((prev) => (prev + 1) % commandSuggestions.length);
        setCmdNavigated(true);
        playSound("tick");
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setCmdIndex((prev) => (prev - 1 + commandSuggestions.length) % commandSuggestions.length);
        setCmdNavigated(true);
        playSound("tick");
        return;
      }
      if (e.key === "Tab") {
        e.preventDefault();
        const picked = commandSuggestions[cmdIndex] ?? commandSuggestions[0];
        if (picked) applyCommand(picked);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setPopupDismissed(true);
        playSound("tick");
        return;
      }
      if (e.key === "Enter" && cmdNavigated) {
        const picked = commandSuggestions[cmdIndex];
        if (picked && inputValue.trim().toLowerCase() !== picked.command.toLowerCase()) {
          e.preventDefault();
          applyCommand(picked);
          return;
        }
      }
    }

    if (e.key === "Enter") {
      e.preventDefault();
      submitMessage();
    }
  };

  const openItemTooltip = (item: ChatItemLink, target: HTMLElement) => {
    const rect = target.getBoundingClientRect();
    const tooltipWidth = 248;
    const left = Math.min(
      Math.max(12 + tooltipWidth / 2, rect.left + rect.width / 2),
      window.innerWidth - 12 - tooltipWidth / 2
    );
    const top = Math.max(16, rect.top - 10);
    setTooltip({ item, x: left, y: top });
    playSound("hover");
  };

  const renderItemPill = (item: ChatItemLink, key: string) => {
    const spec = MC_RARITY_SPECS[item.rarity];
    return (
      <button
        key={key}
        type="button"
        onMouseEnter={(e) => openItemTooltip(item, e.currentTarget)}
        onMouseLeave={() => setTooltip(null)}
        onFocus={(e) => openItemTooltip(item, e.currentTarget)}
        onBlur={() => setTooltip(null)}
        onClick={() => {
          playSound("click");
          onItemLinkClick?.(item);
        }}
        className="mc-focusable"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 3,
          padding: "0 5px",
          margin: "0 2px",
          fontFamily: "var(--mc-font-pixel)",
          fontSize: 12,
          fontWeight: 700,
          lineHeight: 1.45,
          color: spec.color,
          background: spec.bg,
          border: `1px solid ${spec.border}`,
          boxShadow: `0 0 8px ${spec.glow}`,
          cursor: "pointer",
          verticalAlign: "baseline",
          textDecoration: "none",
          transition: reducedMotion ? "none" : "filter 100ms ease",
        }}
      >
        [{item.name}]
      </button>
    );
  };

  const renderMessageContent = (msg: ChatMessage) => {
    const links = msg.itemLinks ?? [];
    if (links.length === 0) return <span>{msg.text}</span>;

    const matchedIds = new Set<string>();
    const segments: React.ReactNode[] = [];
    let remaining = msg.text;
    let partIdx = 0;

    while (remaining.length > 0) {
      let earliestIndex = -1;
      let matchedLink: ChatItemLink | null = null;
      let matchedToken = "";

      for (const link of links) {
        const token = `[${link.name}]`;
        const idx = remaining.indexOf(token);
        if (idx !== -1 && (earliestIndex === -1 || idx < earliestIndex)) {
          earliestIndex = idx;
          matchedLink = link;
          matchedToken = token;
        }
      }

      if (earliestIndex === -1 || !matchedLink) {
        segments.push(<span key={`txt-${partIdx}`}>{remaining}</span>);
        break;
      }

      if (earliestIndex > 0) {
        segments.push(<span key={`txt-${partIdx}`}>{remaining.slice(0, earliestIndex)}</span>);
        partIdx += 1;
      }

      matchedIds.add(matchedLink.id);
      segments.push(renderItemPill(matchedLink, `link-${msg.id}-${matchedLink.id}-${partIdx}`));
      partIdx += 1;
      remaining = remaining.slice(earliestIndex + matchedToken.length);
    }

    const unmatched = links.filter((link) => !matchedIds.has(link.id));
    if (unmatched.length > 0) {
      segments.push(
        <span key="extra-links" style={{ marginLeft: 4 }}>
          {unmatched.map((link) => renderItemPill(link, `extra-${msg.id}-${link.id}`))}
        </span>
      );
    }

    return <>{segments}</>;
  };

  return (
    <div
      className={className}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        width: "100%",
        background: "rgba(15, 24, 26, 0.94)",
        border: "3px solid var(--mc-plaque-border)",
        boxShadow:
          "inset 2px 2px 0 rgba(154, 181, 179, 0.25), inset -2px -2px 0 rgba(0, 0, 0, 0.65), var(--mc-shadow-lg)",
        fontFamily: "var(--mc-font-pixel)",
        ...style,
      }}
    >
      {/* Header & Channel Tabs */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
          padding: "7px 10px",
          background:
            "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 100%)",
          borderBottom: "2px solid var(--mc-plaque-border)",
          boxShadow: "inset 0 2px 0 rgba(154, 181, 179, 0.35)",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            fontWeight: 700,
            color: "var(--mc-text-primary)",
            textShadow: "var(--mc-text-shadow-sm)",
          }}
        >
          <PixelIcon name="chat" size={14} color="var(--mc-gold)" />
          <span>{title}</span>
        </div>

        <div role="tablist" aria-label="聊天频道筛选" style={{ display: "inline-flex", gap: 4 }}>
          {CHANNEL_TABS.map((tab) => {
            const isSelected = activeChannel === tab.id;
            const count =
              tab.id === "all"
                ? messages.length
                : messages.filter((m) => m.channel === tab.id).length;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectChannel(tab.id)}
                className="mc-focusable"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "3px 8px",
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: 11,
                  fontWeight: isSelected ? 800 : 600,
                  color: isSelected ? "#111919" : tab.color,
                  background: isSelected ? tab.color : "rgba(10, 16, 17, 0.55)",
                  border: `2px solid ${isSelected ? "#0a1011" : "rgba(154, 181, 179, 0.25)"}`,
                  boxShadow: isSelected ? "inset 0 -2px 0 rgba(0,0,0,0.28)" : "none",
                  cursor: "pointer",
                  transition: reducedMotion ? "none" : "background 100ms ease, color 100ms ease",
                }}
              >
                <span>{tab.label}</span>
                <span
                  style={{
                    fontFamily: "var(--mc-font-mono)",
                    fontSize: 10,
                    opacity: isSelected ? 0.78 : 0.65,
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Message Log */}
      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 6,
          minHeight: 120,
          maxHeight,
          overflowY: "auto",
          padding: "10px 12px",
          background: "linear-gradient(180deg, rgba(10, 16, 18, 0.88) 0%, rgba(14, 22, 24, 0.84) 100%)",
          boxShadow: "inset 0 2px 10px rgba(0, 0, 0, 0.55)",
        }}
      >
        {filteredMessages.length === 0 ? (
          <div
            style={{
              padding: "24px 0",
              textAlign: "center",
              fontSize: 12,
              color: "var(--mc-text-muted)",
            }}
          >
            当前频道暂无消息
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const meta = CHANNEL_META[msg.channel];
            return (
              <div
                key={msg.id}
                style={{
                  fontSize: 13,
                  lineHeight: 1.55,
                  color: msg.channel === "system" ? "#ffe58f" : "var(--mc-text-primary)",
                  wordBreak: "break-word",
                }}
              >
                {msg.timestamp && (
                  <span
                    style={{
                      marginRight: 6,
                      fontFamily: "var(--mc-font-mono)",
                      fontSize: 11,
                      color: "var(--mc-text-muted)",
                    }}
                  >
                    {msg.timestamp}
                  </span>
                )}
                <span
                  style={{
                    marginRight: 6,
                    padding: "0 4px",
                    fontSize: 10,
                    fontWeight: 700,
                    color: meta.color,
                    background: "rgba(10, 16, 17, 0.65)",
                    border: `1px solid ${meta.color}66`,
                    verticalAlign: "middle",
                  }}
                >
                  {meta.tag}
                </span>
                {msg.sender && (
                  <span
                    style={{
                      marginRight: 6,
                      fontWeight: 700,
                      color: msg.senderColor ?? meta.color,
                      textShadow: "1px 1px 0 #0a0f10",
                    }}
                  >
                    {msg.sender}:
                  </span>
                )}
                {renderMessageContent(msg)}
              </div>
            );
          })
        )}
      </div>

      {/* Input Row & Slash Command Autocomplete */}
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "stretch",
          gap: 6,
          padding: 8,
          background: "rgba(22, 34, 36, 0.96)",
          borderTop: "2px solid var(--mc-plaque-border)",
        }}
      >
        {/* Slash Command Autocomplete Popup */}
        {commandSuggestions.length > 0 && (
          <div
            role="listbox"
            aria-label="指令自动补全"
            style={{
              position: "absolute",
              left: 8,
              right: 8,
              bottom: "calc(100% + 4px)",
              zIndex: 20,
              display: "flex",
              flexDirection: "column",
              background: "rgba(14, 18, 20, 0.98)",
              border: "2px solid var(--mc-gold)",
              boxShadow: "0 0 14px rgba(255, 213, 79, 0.25), var(--mc-shadow-lg)",
              maxHeight: 180,
              overflowY: "auto",
            }}
          >
            {commandSuggestions.map((cmd, idx) => {
              const isSelected = idx === cmdIndex;
              return (
                <button
                  key={cmd.command}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => {
                    setCmdIndex(idx);
                    setCmdNavigated(true);
                  }}
                  onClick={() => applyCommand(cmd)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "6px 10px",
                    background: isSelected ? "rgba(255, 213, 79, 0.18)" : "transparent",
                    border: "none",
                    borderLeft: isSelected ? "3px solid var(--mc-gold)" : "3px solid transparent",
                    color: "var(--mc-text-primary)",
                    fontFamily: "var(--mc-font-pixel)",
                    fontSize: 12,
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontFamily: "var(--mc-font-mono)", fontWeight: 700, color: "var(--mc-gold)" }}>
                      {cmd.command}
                    </span>
                    {cmd.usage && (
                      <span style={{ fontFamily: "var(--mc-font-mono)", fontSize: 11, color: "var(--mc-text-muted)" }}>
                        {cmd.usage}
                      </span>
                    )}
                  </span>
                  <span style={{ fontSize: 11, color: "var(--mc-text-secondary)" }}>
                    {cmd.description}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <input
          ref={inputRef}
          type="text"
          disabled={disabled}
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setPopupDismissed(false);
            setCmdNavigated(false);
            setCmdIndex(0);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder={placeholder}
          aria-label="聊天输入框"
          className="mc-focusable"
          style={{
            flex: 1,
            height: 36,
            padding: "0 10px",
            background: "#0a1012",
            border: "2px solid var(--mc-stone-border)",
            borderRadius: 0,
            boxShadow: "inset 2px 2px 0 rgba(0, 0, 0, 0.72)",
            color: "var(--mc-text-primary)",
            fontFamily: "var(--mc-font-pixel)",
            fontSize: 13,
            outline: "none",
          }}
        />

        <button
          type="button"
          disabled={disabled || !inputValue.trim()}
          onClick={submitMessage}
          className="mc-focusable"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 14px",
            height: 36,
            fontFamily: "var(--mc-font-pixel)",
            fontSize: 13,
            fontWeight: 700,
            color: disabled || !inputValue.trim() ? "#7c8583" : "#1d1404",
            background:
              disabled || !inputValue.trim()
                ? "linear-gradient(180deg, #5c6062 0%, #4d5153 100%)"
                : "linear-gradient(180deg, #ffd859 0%, #e5a928 100%)",
            border: "2px solid var(--mc-stone-border)",
            borderRadius: 0,
            boxShadow:
              disabled || !inputValue.trim()
                ? "none"
                : "inset 2px 2px 0 #fff3b8, inset -2px -2px 0 #7a4f09, var(--mc-shadow-sm)",
            cursor: disabled || !inputValue.trim() ? "not-allowed" : "pointer",
            whiteSpace: "nowrap",
          }}
        >
          发送
        </button>
      </div>

      {/* Self-contained classic MC #100110 purple-indigo bordered item tooltip */}
      {tooltip && (() => {
        const spec = MC_RARITY_SPECS[tooltip.item.rarity];
        return (
          <div
            role="tooltip"
            style={{
              position: "fixed",
              left: tooltip.x,
              top: tooltip.y,
              transform: "translate(-50%, -100%)",
              zIndex: 9700,
              width: 248,
              padding: "10px 12px",
              background: "rgba(16, 1, 16, 0.96)",
              border: "2px solid #090009",
              boxShadow:
                "inset 0 0 0 2px #5000ff, inset 0 0 0 3px #28007f, 0 0 20px rgba(80, 0, 255, 0.35), 4px 4px 0 rgba(0, 0, 0, 0.72)",
              pointerEvents: "none",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span
                style={{
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: 14,
                  fontWeight: 800,
                  color: spec.color,
                  textShadow: `0 0 8px ${spec.glow}, 1px 1px 0 #080008`,
                }}
              >
                {tooltip.item.name}
              </span>
              <span
                style={{
                  padding: "1px 5px",
                  fontSize: 10,
                  fontWeight: 700,
                  color: spec.color,
                  border: `1px solid ${spec.border}`,
                  background: spec.bg,
                }}
              >
                {spec.label}
              </span>
            </div>

            {tooltip.item.category && (
              <div style={{ fontSize: 11, color: "#b6a5d4" }}>{tooltip.item.category}</div>
            )}

            {tooltip.item.stats && tooltip.item.stats.length > 0 && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 3,
                  paddingTop: 4,
                  borderTop: "1px solid rgba(169, 120, 248, 0.28)",
                }}
              >
                {tooltip.item.stats.map((st, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                    }}
                  >
                    <span style={{ color: "#c9d8d3" }}>{st.label}</span>
                    <span
                      style={{
                        fontFamily: "var(--mc-font-mono)",
                        fontWeight: 700,
                        color: st.color ?? "#5af0a4",
                      }}
                    >
                      {st.value}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {tooltip.item.description && (
              <div
                style={{
                  fontSize: 11,
                  lineHeight: 1.5,
                  color: "#d4c8e8",
                  paddingTop: 4,
                  borderTop: "1px solid rgba(169, 120, 248, 0.22)",
                }}
              >
                {tooltip.item.description}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
};

GameChatBox.displayName = "GameChatBox";
