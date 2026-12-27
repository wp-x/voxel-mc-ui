import React from "react";
import { PixelIcon, useMcUi } from "../../core";
import type { CustomIconName, McBaseProps } from "../../core";
import { CHAMFER_SM } from "./siteUtils";

export interface CommentCardProps extends McBaseProps {
  author: string;
  avatarIcon?: CustomIconName;
  avatarSrc?: string;
  roleBadge?: string;
  createdAt: string;
  content: React.ReactNode;
  likes?: number;
  liked?: boolean;
  onLike?: () => void;
  onReply?: () => void;
  replies?: CommentCardProps[];
  /** Internal recursion depth (clamps horizontal indentation for narrow screens). */
  depth?: number;
}

export const CommentCard: React.FC<CommentCardProps> = ({
  author,
  avatarIcon,
  avatarSrc,
  roleBadge,
  createdAt,
  content,
  likes = 0,
  liked = false,
  onLike,
  onReply,
  replies,
  depth = 0,
  className,
  style,
}) => {
  const { playSound } = useMcUi();
  const initials = author.trim().slice(0, 2).toUpperCase() || "?";

  return (
    <div
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 10,
        ...style,
      }}
    >
      <article
        style={{
          display: "flex",
          gap: 12,
          padding: "14px 16px",
          background: "var(--mc-card-bg)",
          border: "2px solid var(--mc-card-border-mid)",
          boxShadow: "inset 1px 1px 0 var(--mc-card-border-inner), var(--mc-shadow-sm)",
          clipPath: CHAMFER_SM,
        }}
      >
        {/* Theme-safe pixel avatar */}
        <div
          aria-hidden="true"
          style={{
            width: depth > 0 ? 36 : 42,
            height: depth > 0 ? 36 : 42,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            background: "var(--mc-surface-muted)",
            border: "2px solid var(--mc-card-border-outer)",
            boxShadow: "inset 1px 1px 0 var(--mc-card-border-inner)",
          }}
        >
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={author}
              className="mc-pixelated"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          ) : avatarIcon ? (
            <PixelIcon
              name={avatarIcon}
              size={depth > 0 ? 22 : 26}
              color="var(--mc-accent)"
            />
          ) : (
            <span
              style={{
                fontFamily: "var(--mc-font-numeral)",
                fontSize: depth > 0 ? 13 : 15,
                fontWeight: 900,
                color: "var(--mc-accent)",
              }}
            >
              {initials}
            </span>
          )}
        </div>

        {/* Body */}
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            <span
              style={{
                fontSize: 14,
                fontWeight: 800,
                color: "var(--mc-text-primary)",
              }}
            >
              {author}
            </span>
            {roleBadge && (
              <span
                style={{
                  padding: "1px 6px",
                  fontSize: 10,
                  fontWeight: 800,
                  color: "var(--mc-accent)",
                  background: "var(--mc-surface-muted)",
                  border: "1px solid var(--mc-accent-border)",
                }}
              >
                {roleBadge}
              </span>
            )}
            <time
              style={{
                fontSize: 12,
                color: "var(--mc-text-muted)",
                fontFamily: "var(--mc-font-mono)",
              }}
            >
              {createdAt}
            </time>
          </div>

          <div
            style={{
              fontSize: 14,
              lineHeight: 1.68,
              color: "var(--mc-text-secondary)",
              wordBreak: "break-word",
            }}
          >
            {content}
          </div>

          {(onLike || onReply || likes > 0) && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, paddingTop: 2 }}>
              <button
                type="button"
                aria-pressed={liked}
                aria-label={liked ? "取消点赞" : "点赞"}
                className="mc-focusable"
                onClick={() => {
                  if (!onLike) return;
                  playSound(liked ? "toggle_off" : "toggle_on");
                  onLike();
                }}
                disabled={!onLike}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "3px 8px",
                  fontFamily: "var(--mc-font-numeral)",
                  fontSize: 12,
                  fontWeight: 700,
                  color: liked ? "var(--mc-pink)" : "var(--mc-text-muted)",
                  background: liked ? "var(--mc-surface-muted)" : "transparent",
                  border: `1px solid ${liked ? "var(--mc-pink)" : "var(--mc-divider)"}`,
                  cursor: onLike ? "pointer" : "default",
                }}
              >
                <PixelIcon
                  name={liked ? "heart" : "heart-empty"}
                  size={13}
                  color={liked ? "var(--mc-pink)" : "var(--mc-text-muted)"}
                />
                <span>{likes}</span>
              </button>

              {onReply && (
                <button
                  type="button"
                  className="mc-focusable"
                  onClick={() => {
                    playSound("click");
                    onReply();
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "3px 8px",
                    fontFamily: "var(--mc-font-pixel)",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "var(--mc-text-secondary)",
                    background: "transparent",
                    border: "1px solid var(--mc-divider)",
                    cursor: "pointer",
                  }}
                >
                  <PixelIcon name="chat" size={12} color="currentColor" />
                  <span>回复</span>
                </button>
              )}
            </div>
          )}
        </div>
      </article>

      {/* Nested replies with pixel guide line */}
      {replies && replies.length > 0 && (
        <div
          style={{
            marginLeft: depth < 3 ? 20 : 8,
            paddingLeft: 14,
            borderLeft: "2px solid var(--mc-divider)",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          {replies.map((reply, idx) => (
            <div key={`${reply.author}-${idx}`} style={{ position: "relative" }}>
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: -14,
                  top: 22,
                  width: 12,
                  height: 2,
                  background: "var(--mc-divider)",
                }}
              />
              <CommentCard {...reply} depth={depth + 1} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
