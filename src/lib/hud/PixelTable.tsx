import React, { useMemo, useState } from "react";
import { PixelIcon, useMcUi, type BuiltInIconName, type McBaseProps } from "../core";

export interface PixelTableColumn<T extends object> {
  key: keyof T & string;
  header: string;
  sortable?: boolean;
  align?: "left" | "center" | "right";
  width?: string | number;
  render?: (value: T[keyof T], row: T, index: number) => React.ReactNode;
  sortFn?: (a: T, b: T) => number;
}

export interface PixelTableProps<T extends object> extends McBaseProps {
  columns: Array<PixelTableColumn<T>>;
  data: T[];
  rowKey?: keyof T | ((row: T, index: number) => string | number);
  defaultSortKey?: keyof T & string;
  defaultSortDirection?: "asc" | "desc";
  onSortChange?: (key: string, direction: "asc" | "desc") => void;
  onRowClick?: (row: T, index: number) => void;
  emptyText?: string;
  emptyIcon?: BuiltInIconName;
  striped?: boolean;
  compact?: boolean;
  maxHeight?: number | string;
  caption?: string;
}

function defaultCompare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "zh-Hans-CN", { numeric: true });
}

const PixelSortArrow: React.FC<{ active: boolean; direction: "asc" | "desc" }> = ({
  active,
  direction,
}) => (
  <span
    aria-hidden="true"
    style={{
      display: "inline-flex",
      flexDirection: "column",
      gap: 2,
      marginLeft: 4,
      verticalAlign: "middle",
    }}
  >
    <span
      style={{
        display: "block",
        width: 0,
        height: 0,
        borderLeft: "4px solid transparent",
        borderRight: "4px solid transparent",
        borderBottom: `5px solid ${
          active && direction === "asc" ? "var(--mc-gold)" : "rgba(180, 206, 204, 0.35)"
        }`,
      }}
    />
    <span
      style={{
        display: "block",
        width: 0,
        height: 0,
        borderLeft: "4px solid transparent",
        borderRight: "4px solid transparent",
        borderTop: `5px solid ${
          active && direction === "desc" ? "var(--mc-gold)" : "rgba(180, 206, 204, 0.35)"
        }`,
      }}
    />
  </span>
);

export function PixelTable<T extends object>({
  columns,
  data,
  rowKey,
  defaultSortKey,
  defaultSortDirection = "asc",
  onSortChange,
  onRowClick,
  emptyText = "暂无数据",
  emptyIcon = "map_scroll",
  striped = true,
  compact = false,
  maxHeight,
  caption,
  className,
  style,
}: PixelTableProps<T>): React.ReactElement {
  const { playSound } = useMcUi();
  const [sortKey, setSortKey] = useState<string | null>(defaultSortKey ?? null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">(defaultSortDirection);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return data;
    const copy = [...data];
    copy.sort((a, b) => {
      const cmp = col.sortFn ? col.sortFn(a, b) : defaultCompare(a[col.key], b[col.key]);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [data, columns, sortKey, sortDir]);

  const handleSort = (col: PixelTableColumn<T>) => {
    if (!col.sortable) return;
    let nextDir: "asc" | "desc" = "asc";
    if (sortKey === col.key) {
      nextDir = sortDir === "asc" ? "desc" : "asc";
    }
    setSortKey(col.key);
    setSortDir(nextDir);
    onSortChange?.(col.key, nextDir);
    playSound("tick");
  };

  const getRowKey = (row: T, idx: number): string | number => {
    if (typeof rowKey === "function") return rowKey(row, idx);
    if (rowKey && rowKey in row) return String(row[rowKey]);
    return idx;
  };

  const cellPad = compact ? "7px 10px" : "10px 14px";

  return (
    <div
      className={className}
      style={{
        width: "100%",
        background: "#0A0E0F",
        border: "3px solid #0A0E0F",
        boxShadow:
          "inset 0 0 0 2px #203030, var(--mc-shadow-lg)",
        overflow: "hidden",
        ...style,
      }}
    >
      <div style={{ width: "100%", overflowX: "auto", maxHeight, overflowY: maxHeight ? "auto" : "visible" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: compact ? 12 : 13,
            color: "var(--mc-text-primary)",
          }}
        >
          {caption && (
            <caption
              style={{
                textAlign: "left",
                padding: "9px 14px",
                fontWeight: 900,
                fontSize: 13,
                color: "var(--mc-accent-secondary)",
                background: "#162426",
                borderBottom: "2px solid #0A0E0F",
                textShadow: "var(--mc-text-shadow-sm)",
              }}
            >
              {caption}
            </caption>
          )}

          {/* Beveled Slate-Teal Header Row */}
          <thead>
            <tr>
              {columns.map((col) => {
                const isActive = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={
                      col.sortable
                        ? isActive
                          ? sortDir === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                        : undefined
                    }
                    style={{
                      width: col.width,
                      textAlign: col.align ?? "left",
                      padding: 0,
                      position: maxHeight ? "sticky" : "relative",
                      top: 0,
                      zIndex: 2,
                      background:
                        "linear-gradient(180deg, var(--mc-plaque-top) 0%, var(--mc-plaque-mid) 58%, var(--mc-plaque-bot) 100%)",
                      borderBottom: "3px solid #0A0E0F",
                      borderRight: "1px solid rgba(10, 16, 17, 0.55)",
                      boxShadow:
                        "inset 0 2px 0 var(--mc-plaque-bevel-light), inset 0 -2px 0 var(--mc-plaque-bevel-dark)",
                    }}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        className="mc-focusable"
                        onClick={() => handleSort(col)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent:
                            col.align === "right"
                              ? "flex-end"
                              : col.align === "center"
                                ? "center"
                                : "flex-start",
                          width: "100%",
                          padding: cellPad,
                          border: "none",
                          background: "transparent",
                          color: isActive ? "var(--mc-gold)" : "var(--mc-text-primary)",
                          font: "inherit",
                          fontWeight: 900,
                          textShadow: "var(--mc-text-shadow-sm)",
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <span>{col.header}</span>
                        <PixelSortArrow active={isActive} direction={sortDir} />
                      </button>
                    ) : (
                      <div
                        style={{
                          padding: cellPad,
                          fontWeight: 900,
                          color: "var(--mc-text-primary)",
                          textShadow: "var(--mc-text-shadow-sm)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {col.header}
                      </div>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          {/* Striped Recessed Slate Rows */}
          <tbody>
            {sortedData.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  style={{
                    padding: "32px 16px",
                    textAlign: "center",
                    background: "rgba(18, 28, 30, 0.94)",
                    color: "var(--mc-text-muted)",
                  }}
                >
                  <div
                    style={{
                      display: "inline-flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <PixelIcon name={emptyIcon} size={34} alt="" style={{ opacity: 0.72 }} />
                    <span style={{ fontWeight: 700, fontSize: 13 }}>{emptyText}</span>
                  </div>
                </td>
              </tr>
            ) : (
              sortedData.map((row, rowIdx) => {
                const isHovered = hoveredIdx === rowIdx;
                const baseBg =
                  striped && rowIdx % 2 === 1
                    ? "rgba(22, 34, 36, 0.96)"
                    : "rgba(15, 24, 26, 0.96)";
                return (
                  <tr
                    key={getRowKey(row, rowIdx)}
                    onMouseEnter={() => {
                      setHoveredIdx(rowIdx);
                      if (onRowClick) playSound("hover");
                    }}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={
                      onRowClick
                        ? () => {
                            playSound("click");
                            onRowClick(row, rowIdx);
                          }
                        : undefined
                    }
                    style={{
                      background: isHovered ? "rgba(56, 84, 84, 0.72)" : baseBg,
                      cursor: onRowClick ? "pointer" : "default",
                      borderBottom: "1px solid rgba(154, 181, 179, 0.14)",
                      boxShadow: isHovered
                        ? "inset 3px 0 0 var(--mc-gold), inset 0 1px 0 rgba(255,213,79,0.28)"
                        : "none",
                      transition: "background 90ms ease",
                    }}
                  >
                    {columns.map((col) => {
                      const val = row[col.key];
                      return (
                        <td
                          key={col.key}
                          style={{
                            textAlign: col.align ?? "left",
                            padding: cellPad,
                            color: "var(--mc-text-primary)",
                            borderRight: "1px solid rgba(10, 16, 17, 0.35)",
                            verticalAlign: "middle",
                          }}
                        >
                          {col.render ? col.render(val, row, rowIdx) : String(val ?? "")}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
