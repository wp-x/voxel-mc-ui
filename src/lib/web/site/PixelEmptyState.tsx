import React from "react";
import { McStoneButton } from "../../controls/McStoneButton";
import { PixelIcon } from "../../core";
import type { BuiltInIllustrationName, CustomIconName, McBaseProps } from "../../core";
import { PixelIllustration } from "../../surfaces/PixelIllustration";
import { CHAMFER_LG } from "./siteUtils";

export type PixelEmptyStatePreset = "empty" | "404" | "construction" | "offline";

export interface PixelEmptyStateAction {
  label: string;
  onClick?: () => void;
  href?: string;
  icon?: CustomIconName;
}

export interface PixelEmptyStateProps extends McBaseProps {
  preset?: PixelEmptyStatePreset;
  illustration?: BuiltInIllustrationName;
  illustrationSrc?: string;
  icon?: CustomIconName;
  eyebrow?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  primaryAction?: PixelEmptyStateAction;
  secondaryAction?: PixelEmptyStateAction;
  compact?: boolean;
}

const PRESET_DEFAULTS: Record<
  PixelEmptyStatePreset,
  {
    illustration: BuiltInIllustrationName;
    eyebrow: string;
    title: string;
    description: string;
  }
> = {
  empty: {
    illustration: "scene_empty_garden",
    eyebrow: "EMPTY INVENTORY",
    title: "这里暂时空空如也",
    description: "换个关键词搜索、重置筛选条件，或者先去探索其他归档内容。",
  },
  "404": {
    illustration: "scene_404_lost_map",
    eyebrow: "ERROR 404 · LOST CHUNK",
    title: "哎呀，你走出了已加载的区块",
    description: "当前页面可能已被移动、归档或从未存在。跟着路标回到首页重新出发吧。",
  },
  construction: {
    illustration: "scene_crafting_forge",
    eyebrow: "WORK IN PROGRESS",
    title: "工坊正在锻造该模块",
    description: "蓝图已就绪，相关组件与交互正在紧张打磨中，很快就能与你见面。",
  },
  offline: {
    illustration: "scene_404_lost_map",
    eyebrow: "CONNECTION LOST",
    title: "信标连接暂时中断",
    description: "请检查当前网络环境，或点击下方按钮重新尝试连接数据服务。",
  },
};

export const PixelEmptyState: React.FC<PixelEmptyStateProps> = ({
  preset = "empty",
  illustration,
  illustrationSrc,
  icon,
  eyebrow,
  title,
  description,
  primaryAction,
  secondaryAction,
  compact = false,
  className,
  style,
}) => {
  const def = PRESET_DEFAULTS[preset];
  const resolvedIllustration = illustration ?? def.illustration;
  const resolvedEyebrow = eyebrow ?? def.eyebrow;
  const resolvedTitle = title ?? def.title;
  const resolvedDesc = description ?? def.description;

  const renderAction = (action: PixelEmptyStateAction, isPrimary: boolean) => {
    const btn = (
      <McStoneButton
        variant={isPrimary ? "emerald" : "stone"}
        size={compact ? "sm" : "md"}
        onClick={action.onClick}
        leftIcon={action.icon}
      >
        {action.label}
      </McStoneButton>
    );
    if (action.href) {
      return (
        <a href={action.href} style={{ textDecoration: "none" }}>
          {btn}
        </a>
      );
    }
    return btn;
  };

  return (
    <div
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        gap: compact ? 10 : 14,
        padding: compact ? "28px 20px" : "44px 28px",
        background: "var(--mc-card-bg)",
        border: "2px solid var(--mc-card-border-outer)",
        boxShadow: "inset 0 0 0 1px var(--mc-card-border-inner), var(--mc-shadow-sm)",
        clipPath: CHAMFER_LG,
        ...style,
      }}
    >
      {icon ? (
        <div
          style={{
            width: compact ? 64 : 84,
            height: compact ? 64 : 84,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "var(--mc-surface-muted)",
            border: "2px solid var(--mc-divider)",
          }}
        >
          <PixelIcon name={icon} size={compact ? 42 : 56} />
        </div>
      ) : (
        <PixelIllustration
          name={illustrationSrc ? undefined : resolvedIllustration}
          src={illustrationSrc}
          alt={typeof resolvedTitle === "string" ? resolvedTitle : resolvedEyebrow}
          maxWidth={compact ? 148 : 204}
          floatIdle
          objectFit="contain"
        />
      )}

      {resolvedEyebrow && (
        <span
          style={{
            fontFamily: "var(--mc-font-mono)",
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.08em",
            color: "var(--mc-accent)",
            textShadow: "var(--mc-text-shadow-sm)",
          }}
        >
          {resolvedEyebrow}
        </span>
      )}

      <h3
        style={{
          margin: 0,
          fontFamily: "var(--mc-font-pixel)",
          fontSize: compact ? 16 : 20,
          fontWeight: 900,
          color: "var(--mc-text-primary)",
          textShadow: "var(--mc-text-shadow-md)",
        }}
      >
        {resolvedTitle}
      </h3>

      {resolvedDesc && (
        <p
          style={{
            margin: 0,
            maxWidth: 440,
            fontFamily: "var(--mc-font-pixel)",
            fontSize: compact ? 12.5 : 13.5,
            lineHeight: 1.65,
            color: "var(--mc-text-secondary)",
            textShadow: "none",
          }}
        >
          {resolvedDesc}
        </p>
      )}

      {(primaryAction || secondaryAction) && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            marginTop: 4,
          }}
        >
          {primaryAction && renderAction(primaryAction, true)}
          {secondaryAction && renderAction(secondaryAction, false)}
        </div>
      )}
    </div>
  );
};
