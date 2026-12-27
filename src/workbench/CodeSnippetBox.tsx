import React, { useState } from "react";
import { PixelIcon, useMcUi } from "../lib";

export interface CodeSnippetBoxProps {
  title?: string;
  language?: string;
  code: string;
  className?: string;
  style?: React.CSSProperties;
}

export const CodeSnippetBox: React.FC<CodeSnippetBoxProps> = ({
  title = "示例代码",
  language = "TSX",
  code,
  className,
  style,
}) => {
  const { playSound } = useMcUi();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    playSound("click");
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).catch(() => undefined);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className={`wb-code-box${className ? ` ${className}` : ""}`} style={style}>
      <div className="wb-code-header">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              fontFamily: "var(--mc-font-mono)",
              fontSize: 10.5,
              fontWeight: 800,
              padding: "2px 6px",
              color: "var(--mc-text-on-accent)",
              background: "var(--mc-accent)",
              border: "1px solid var(--mc-plaque-border)",
            }}
          >
            {language}
          </span>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "var(--mc-text-secondary)",
            }}
          >
            {title}
          </span>
        </div>

        <button
          type="button"
          className="wb-tool-btn mc-focusable"
          onClick={handleCopy}
          aria-label="复制代码"
          style={{ height: 26, fontSize: 11, padding: "0 8px" }}
        >
          <PixelIcon
            name={copied ? "check" : "copy"}
            size={13}
            color={copied ? "var(--mc-green)" : "var(--mc-text-secondary)"}
          />
          <span style={{ color: copied ? "var(--mc-green)" : undefined }}>
            {copied ? "已复制" : "复制"}
          </span>
        </button>
      </div>
      <pre className="wb-code-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
};
