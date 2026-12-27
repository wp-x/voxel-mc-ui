import React from "react";
import { PixelBadge } from "../../hud";
import { CalloutBlock } from "./CalloutBlock";
import { PixelCodeBlock } from "./PixelCodeBlock";

function extractText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") {
    return "";
  }
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join("");
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return "";
}

function parseLanguage(className?: string): string | undefined {
  if (!className) return undefined;
  const match = className.match(/(?:language|lang)-([a-zA-Z0-9_+-]+)/);
  return match ? match[1] : undefined;
}

const MdxPre: React.FC<React.HTMLAttributes<HTMLPreElement>> = ({
  children,
  className,
  style,
}) => {
  if (
    React.isValidElement<{
      className?: string;
      children?: React.ReactNode;
      metastring?: string;
      filename?: string;
    }>(children)
  ) {
    const codeProps = children.props;
    const rawCode = extractText(codeProps.children);
    const language = parseLanguage(codeProps.className) ?? parseLanguage(className);
    const filename = codeProps.filename;

    return (
      <PixelCodeBlock
        code={rawCode}
        language={language}
        filename={filename}
        className={className}
        style={style}
      />
    );
  }

  return (
    <PixelCodeBlock
      code={extractText(children)}
      language={parseLanguage(className)}
      className={className}
      style={style}
    />
  );
};

const MdxTable: React.FC<React.TableHTMLAttributes<HTMLTableElement>> = ({
  children,
  style,
  ...rest
}) => (
  <div style={{ width: "100%", overflowX: "auto", margin: "1.4em 0" }}>
    <table style={{ margin: 0, ...style }} {...rest}>
      {children}
    </table>
  </div>
);

const MdxH1: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = (props) => (
  <h1 {...props} />
);
const MdxH2: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = (props) => (
  <h2 {...props} />
);
const MdxH3: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = (props) => (
  <h3 {...props} />
);
const MdxH4: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = (props) => (
  <h4 {...props} />
);
const MdxP: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = (props) => (
  <p {...props} />
);
const MdxA: React.FC<React.AnchorHTMLAttributes<HTMLAnchorElement>> = (props) => (
  <a {...props} />
);
const MdxBlockquote: React.FC<React.BlockquoteHTMLAttributes<HTMLQuoteElement>> = (
  props
) => <blockquote {...props} />;
const MdxCode: React.FC<React.HTMLAttributes<HTMLElement>> = (props) => (
  <code {...props} />
);
const MdxHr: React.FC<React.HTMLAttributes<HTMLHRElement>> = (props) => (
  <hr {...props} />
);
const MdxImg: React.FC<React.ImgHTMLAttributes<HTMLImageElement>> = ({
  loading = "lazy",
  decoding = "async",
  ...rest
}) => <img loading={loading} decoding={decoding} {...rest} />;

/**
 * Factory producing an MDX component map styled for VoxelMC UI v3.0.
 * Compatible with `@next/mdx`, `next-mdx-remote`, `@mdx-js/react`, and Astro MDX.
 * Wrap rendered MDX content in `<PixelProse>` for full typographic polish.
 */
export function createMcMdxComponents(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  overrides?: Record<string, React.ComponentType<any>>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Record<string, React.ComponentType<any>> {
  return {
    h1: MdxH1,
    h2: MdxH2,
    h3: MdxH3,
    h4: MdxH4,
    p: MdxP,
    a: MdxA,
    blockquote: MdxBlockquote,
    pre: MdxPre,
    code: MdxCode,
    table: MdxTable,
    hr: MdxHr,
    img: MdxImg,
    Callout: CalloutBlock,
    CodeBlock: PixelCodeBlock,
    Badge: PixelBadge,
    ...overrides,
  };
}
