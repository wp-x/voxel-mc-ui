import { useEffect, useState } from "react";
import type { RefObject } from "react";

export interface ElementSize {
  width: number;
  height: number;
}

/**
 * Tracks an element's border-box dimensions via ResizeObserver for crisp
 * distortion-free SVG octagonal chamfers and stepped pixel borders.
 */
export function useElementSize<T extends HTMLElement>(
  ref: RefObject<T | null>,
  fallback: ElementSize = { width: 0, height: 0 }
): ElementSize {
  const [size, setSize] = useState<ElementSize>(fallback);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const nextW = el.offsetWidth || Math.round(el.getBoundingClientRect().width);
      const nextH = el.offsetHeight || Math.round(el.getBoundingClientRect().height);
      setSize((prev) =>
        prev.width === nextW && prev.height === nextH
          ? prev
          : { width: nextW, height: nextH }
      );
    };

    update();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const borderBox = entry.borderBoxSize?.[0];
      const nextW = Math.round(
        borderBox ? borderBox.inlineSize : entry.contentRect.width
      );
      const nextH = Math.round(
        borderBox ? borderBox.blockSize : entry.contentRect.height
      );
      setSize((prev) =>
        prev.width === nextW && prev.height === nextH
          ? prev
          : { width: nextW, height: nextH }
      );
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return size;
}

/**
 * Builds an SVG polygon points string for a symmetric 45-degree chamfered octagon.
 */
export function buildOctagonPoints(
  w: number,
  h: number,
  chamfer: number,
  inset = 0
): string {
  const x0 = inset;
  const y0 = inset;
  const x1 = w - inset;
  const y1 = h - inset;
  const maxC = Math.max(0, Math.min((x1 - x0) / 2, (y1 - y0) / 2));
  const c = Math.max(0, Math.min(chamfer - inset * 0.414, maxC));
  const fmt = (n: number) => Number(n.toFixed(2));
  return [
    `${fmt(x0 + c)},${fmt(y0)}`,
    `${fmt(x1 - c)},${fmt(y0)}`,
    `${fmt(x1)},${fmt(y0 + c)}`,
    `${fmt(x1)},${fmt(y1 - c)}`,
    `${fmt(x1 - c)},${fmt(y1)}`,
    `${fmt(x0 + c)},${fmt(y1)}`,
    `${fmt(x0)},${fmt(y1 - c)}`,
    `${fmt(x0)},${fmt(y0 + c)}`,
  ].join(" ");
}
