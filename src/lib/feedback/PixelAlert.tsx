import React from "react";
import { PixelIcon, useMcUi } from "../core";
import type { BuiltInIconName, McBaseProps } from "../core";
import { MarqueeBorderOverlay } from "./shared";

export type PixelAlertVariant = "info" | "success" | "warning" | "error" | "hidden";

export interface PixelAlertProps extends McBaseProps {
  variant?: PixelAlertVariant;
  title: React.ReactNode;
  description?: React.ReactNode;
  dismissible?: boolean;
  onDismiss?: () => void;
  action?: React.ReactNode;
  icon?: BuiltInIconName;
}

const ALERT_META: Record<
  PixelAlertVariant,
  {
    bg: string;
    border: string;
    inner: string;
    accent: string;
    icon: BuiltInIconName;
    role: "status" | "alert";
  }
> = {
  info: {
    bg: "linear-gradient(180deg, rgba(22, 48, 60, 0.96) 0%, rgba(14, 31, 40, 0.98) 100%)",
    border: "#0A1011",
    inner: "#5AC8FA",
    accent: "#6BFFEC",
    icon: "info",
    role: "status",
  },
  success: {
    bg: "linear-gradient(180deg, rgba(20, 50, 38, 0.96) 0%, rgba(13, 32, 24, 0.98) 100%)",
    border: "#08120E",
    inner: "#4EE89B",
    accent: "#5AF0A4",
    icon: "check",
    role: "status",
  },
  warning: {
    bg: "linear-gradient(180deg, rgba(60, 44, 18, 0.96) 0%, rgba(36, 26, 12, 0.98) 100%)",
    border: "#120D06",
    inner: "#FFD54F",
    accent: "#FFE066",
    icon: "warning",
    role: "alert",
  },
  error: {
    bg: "linear-gradient(180deg, rgba(62, 24, 26, 0.96) 0%, rgba(38, 14, 15, 0.98) 100%)",
    border: "#160809",
    inner: "#EF5350",
    accent: "#FF8A80",
    icon: "danger",
    role: "alert",
  },
  hidden: {
    bg: "linear-gradient(180deg, rgba(42, 24, 62, 0.96) 0%, rgba(24, 14, 38, 0.98) 100%)",
    border: "#100D18",
    inner: "#A978F8",
    accent: "#FFD54F",
    icon: "sparkle",
    role: "status",
  },
};

export const PixelAlert: React.FC<PixelAlertProps> = ({
  variant = "info",
  title,
  description,
  dismissible = false,
  onDismiss,
  action,
  icon,
  className,
  style,
}) => {
  const { reducedMotion } = useMcUi();
  const meta = ALERT_META[variant];
  const isHidden = variant === "hidden";

  return (
    <div
      role={meta.role}
      className={className}
      style={{
        position: "relative",
        display: "flex",
        alignItems: "flex-start",
        gap: 12,
        padding: "12px 14px",
        background: meta.bg,
        border: `3px solid ${meta.border}`,
        boxShadow: isHidden
          ? "inset 0 0 18px rgba(169,120,248,0.28), 3px 3px 0 rgba(0,0,0,0.55)"
          : `inset 3px 0 0 ${meta.inner}, inset 0 0 0 1px ${meta.inner}55, 3px 3px 0 rgba(0,0,0,0.55)`,
        ...style,
      }}
    >
      {isHidden && (
        <MarqueeBorderOverlay
          variant="hidden"
          inset={1}
          radius={2}
          strokeWidth={2}
          animated={!reducedMotion}
        />
      )}

      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 28,
          height: 28,
          flexShrink: 0,
          background: "rgba(0,0,0,0.34)",
          border: `2px solid ${meta.inner}`,
          marginTop: 1,
        }}
      >
        <PixelIcon name={icon ?? meta.icon} size={16} color={meta.accent} />
      </span>

      <div style={{ flex: 1, minWidth: 0, position: "relative", zIndex: 2 }}>
        <div
          style={{
            fontSize: 14,
            fontWeight: 800,
            color: meta.accent,
            textShadow: "1px 1px 0 #0A1011",
            lineHeight: 1.35,
          }}
        >
          {title}
        </div>
        {description && (
          <div
            style={{
              marginTop: 3,
              fontSize: 13,
              lineHeight: 1.5,
              color: "var(--mc-text-secondary, #D2E0DC)",
            }}
          >
            {description}
          </div>
        )}
        {action && <div style={{ marginTop: 10 }}>{action}</div>}
      </div>

      {dismissible && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="关闭提示"
          className="mc-focusable"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 24,
            height: 24,
            padding: 0,
            flexShrink: 0,
            color: "var(--mc-text-secondary, #C9D8D3)",
            background: "rgba(0,0,0,0.35)",
            border: "2px solid #0C100D",
            cursor: "pointer",
            position: "relative",
            zIndex: 2,
          }}
        >
          <PixelIcon name="close" size={12} color="currentColor" />
        </button>
      )}
    </div>
  );
};
