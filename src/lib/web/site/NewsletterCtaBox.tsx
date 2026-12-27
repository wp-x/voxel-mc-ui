import React, { useId, useState } from "react";
import { PixelIcon, useMcUi } from "../../core";
import type { McBaseProps } from "../../core";
import { CHAMFER_MD, CHAMFER_SM, isValidEmail, PixelRssGlyph } from "./siteUtils";

export interface NewsletterCtaBoxProps extends McBaseProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  placeholder?: string;
  buttonLabel?: string;
  rssHref?: string;
  rssLabel?: string;
  badge?: string;
  successTitle?: string;
  successMessage?: string;
  onSubscribe?: (email: string) => void | Promise<void>;
}

export const NewsletterCtaBox: React.FC<NewsletterCtaBoxProps> = ({
  title,
  subtitle,
  placeholder = "you@example.com",
  buttonLabel = "订阅更新",
  rssHref,
  rssLabel = "RSS 订阅",
  badge,
  successTitle = "订阅成功",
  successMessage = "新文章与版本更新将第一时间发送到你的邮箱。",
  onSubscribe,
  className,
  style,
}) => {
  const { playSound, reducedMotion } = useMcUi();
  const inputId = useId();
  const errorId = `${inputId}-err`;

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [shakeKey, setShakeKey] = useState(0);

  const triggerError = (msg: string) => {
    setErrorMsg(msg);
    setStatus("error");
    setShakeKey((k) => k + 1);
    playSound("error_buzz");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      triggerError("请先填写邮箱地址");
      return;
    }
    if (!isValidEmail(trimmed)) {
      triggerError("邮箱格式看起来不正确，请检查后再试");
      return;
    }

    setErrorMsg("");
    setStatus("submitting");
    try {
      await onSubscribe?.(trimmed);
      setStatus("success");
      playSound("quest_pop");
    } catch (err) {
      const msg =
        err instanceof Error && err.message ? err.message : "订阅失败，请稍后重试";
      triggerError(msg);
    }
  };

  const isSuccess = status === "success";
  const isError = status === "error";
  const isSubmitting = status === "submitting";

  return (
    <section
      className={className}
      aria-live="polite"
      style={{
        position: "relative",
        overflow: "hidden",
        padding: "clamp(24px, 4vw, 38px)",
        background: "var(--mc-card-bg)",
        border: `3px solid ${
          isSuccess
            ? "var(--mc-green)"
            : isError
              ? "var(--mc-redstone)"
              : "var(--mc-card-border-outer)"
        }`,
        boxShadow: isSuccess
          ? "inset 0 0 0 2px var(--mc-green), var(--mc-shadow-md)"
          : isError
            ? "inset 0 0 0 2px var(--mc-redstone), 0 0 16px var(--mc-redstone-glow), var(--mc-shadow-md)"
            : "inset 0 0 0 2px var(--mc-card-border-inner), inset 0 0 0 4px var(--mc-card-border-mid), var(--mc-shadow-md)",
        clipPath: CHAMFER_MD,
        backgroundImage:
          "radial-gradient(circle at 92% 18%, var(--mc-accent-glow) 0%, transparent 45%)",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 16,
          maxWidth: 680,
          margin: "0 auto",
          textAlign: "center",
          alignItems: "center",
        }}
      >
        {badge && (
          <span
            style={{
              padding: "3px 10px",
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: "var(--mc-accent)",
              background: "var(--mc-surface-muted)",
              border: "1px solid var(--mc-accent-border)",
            }}
          >
            {badge}
          </span>
        )}

        <h2
          style={{
            margin: 0,
            fontSize: "clamp(22px, 3vw, 28px)",
            fontWeight: 900,
            lineHeight: 1.25,
            color: "var(--mc-text-primary)",
            textShadow: "var(--mc-text-shadow-sm)",
          }}
        >
          {title}
        </h2>

        {subtitle && (
          <p
            style={{
              margin: 0,
              fontSize: 14,
              lineHeight: 1.65,
              color: "var(--mc-text-secondary)",
            }}
          >
            {subtitle}
          </p>
        )}

        {isSuccess ? (
          <div
            style={{
              width: "100%",
              padding: "16px 20px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
              background: "var(--mc-surface-muted)",
              border: "2px solid var(--mc-green)",
              clipPath: CHAMFER_SM,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                fontSize: 16,
                fontWeight: 900,
                color: "var(--mc-green)",
              }}
            >
              <PixelIcon name="check" size={18} color="var(--mc-green)" />
              <span>{successTitle}</span>
            </div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--mc-text-secondary)" }}>
              {successMessage}
            </p>
            <button
              type="button"
              className="mc-focusable"
              onClick={() => {
                setEmail("");
                setStatus("idle");
                playSound("click");
              }}
              style={{
                marginTop: 4,
                padding: "4px 10px",
                fontFamily: "var(--mc-font-pixel)",
                fontSize: 12,
                fontWeight: 700,
                color: "var(--mc-text-muted)",
                background: "transparent",
                border: "1px solid var(--mc-divider)",
                cursor: "pointer",
              }}
            >
              订阅其他邮箱
            </button>
          </div>
        ) : (
          <form
            key={shakeKey}
            onSubmit={handleSubmit}
            noValidate
            style={{
              width: "100%",
              display: "flex",
              flexDirection: "column",
              gap: 8,
              animation:
                isError && !reducedMotion ? "mc-error-shake 0.42s ease" : undefined,
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                width: "100%",
              }}
            >
              <label htmlFor={inputId} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
                邮箱地址
              </label>
              <input
                id={inputId}
                type="email"
                value={email}
                disabled={isSubmitting}
                aria-invalid={isError || undefined}
                aria-describedby={isError ? errorId : undefined}
                placeholder={placeholder}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status === "error") {
                    setStatus("idle");
                    setErrorMsg("");
                  }
                }}
                className="mc-focusable"
                style={{
                  flex: "1 1 220px",
                  minHeight: 46,
                  padding: "0 14px",
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: 14,
                  color: "var(--mc-text-primary)",
                  background: "var(--mc-input-bg)",
                  border: `2px solid ${isError ? "var(--mc-redstone)" : "var(--mc-plaque-border)"}`,
                  boxShadow: "inset 2px 2px 0 var(--mc-surface-muted)",
                  clipPath: CHAMFER_SM,
                  outline: "none",
                }}
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="mc-focusable"
                style={{
                  flex: "0 0 auto",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  minHeight: 46,
                  padding: "0 22px",
                  fontFamily: "var(--mc-font-pixel)",
                  fontSize: 14,
                  fontWeight: 800,
                  color: "var(--mc-text-on-accent)",
                  background: "var(--mc-accent)",
                  border: "2px solid var(--mc-plaque-border)",
                  boxShadow:
                    "inset 2px 2px 0 rgba(255,255,255,0.36), inset -2px -2px 0 rgba(0,0,0,0.22), var(--mc-shadow-sm)",
                  clipPath: CHAMFER_SM,
                  cursor: isSubmitting ? "wait" : "pointer",
                  opacity: isSubmitting ? 0.78 : 1,
                }}
              >
                {isSubmitting ? "提交中..." : buttonLabel}
              </button>
            </div>

            {isError && errorMsg && (
              <div
                id={errorId}
                role="alert"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--mc-redstone)",
                  textAlign: "left",
                }}
              >
                <PixelIcon name="warning" size={13} color="var(--mc-redstone)" />
                <span>{errorMsg}</span>
              </div>
            )}
          </form>
        )}

        {rssHref && (
          <a
            href={rssHref}
            className="mc-focusable"
            onClick={() => playSound("click")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12,
              fontWeight: 700,
              color: "var(--mc-text-muted)",
              textDecoration: "none",
              padding: "3px 8px",
              border: "1px solid var(--mc-divider)",
            }}
          >
            <PixelRssGlyph size={12} color="var(--mc-accent)" />
            <span>{rssLabel}</span>
          </a>
        )}
      </div>
    </section>
  );
};
