import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Tall segmented bar — one whole split into parts (≤ 6). 28px tall, 2px surface gaps,
 * share printed inside a block only when it fits. Legend below lists names in block order.
 */
export function SegmentedBar({
  parts,
  formatShare,
  formatValue,
  className,
}: {
  parts: { key: string; label: string; value: number; color: string; icon?: ReactNode }[];
  formatShare: (fraction: number) => string;
  formatValue: (n: number) => string;
  className?: string;
}) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const [hover, setHover] = useState<string | null>(null);
  return (
    <div className={className}>
      <div className="flex h-7 w-full gap-0.5" role="img" aria-label={parts.map((p) => `${p.label}: ${formatValue(p.value)} (${formatShare(p.value / total)})`).join(", ")}>
        {parts
          .filter((p) => p.value > 0)
          .map((p) => {
            const share = p.value / total;
            return (
              <div
                key={p.key}
                className={cn("flex min-w-0 items-center rounded-[4px] px-2 transition-opacity", hover && hover !== p.key && "opacity-40")}
                style={{ width: `${share * 100}%`, background: p.color }}
                onMouseEnter={() => setHover(p.key)}
                onMouseLeave={() => setHover(null)}
                title={`${p.label}: ${formatValue(p.value)} · ${formatShare(share)}`}
              >
                {share >= 0.15 && <span className="tabular truncate text-[11px] font-semibold text-white">{formatShare(share)}</span>}
              </div>
            );
          })}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        {parts.map((p) => (
          <li
            key={p.key}
            className={cn("flex items-center justify-between gap-2 rounded-lg transition-opacity", hover && hover !== p.key && "opacity-50")}
            onMouseEnter={() => setHover(p.key)}
            onMouseLeave={() => setHover(null)}
          >
            <span className="inline-flex min-w-0 items-center gap-2 text-[13px] text-ink-2">
              <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: p.color }} aria-hidden />
              <span>{p.label}</span>
            </span>
            <span className="tabular text-[13px] font-medium text-ink">{formatValue(p.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ranked horizontal bars (single series = one color). Value at the bar's tip. */
export function BarList({
  items,
  formatValue,
  color = "var(--series-1)",
  className,
}: {
  items: { key: string; label: ReactNode; value: number; sub?: ReactNode }[];
  formatValue: (n: number) => string;
  color?: string;
  className?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className={cn("flex flex-col gap-3.5", className)}>
      {items.map((it) => (
        <li key={it.key}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="min-w-0 truncate text-ink-2">
              {it.label}
              {it.sub && <span className="ms-2 text-xs text-ink-3">{it.sub}</span>}
            </span>
            <span className="tabular font-medium text-ink">{formatValue(it.value)}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${(it.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const SEQ = ["var(--seq-0)", "var(--seq-1)", "var(--seq-2)", "var(--seq-3)", "var(--seq-4)", "var(--seq-5)", "var(--seq-6)"];

/**
 * Day × hour heatmap on a one-hue sequential ramp (light → dark). 2px surface gaps between cells,
 * hover shows the exact value; the ramp legend explains the scale.
 */
export function Heatmap({
  rows,
  rowLabels,
  colLabel,
  cellLabel,
  lessLabel,
  moreLabel,
  className,
}: {
  rows: number[][];
  rowLabels: string[];
  /** Label for column index (hour) — only every 3rd is shown on the axis. */
  colLabel: (col: number) => string;
  cellLabel: (row: number, col: number, value: number) => string;
  lessLabel: string;
  moreLabel: string;
  className?: string;
}) {
  const [hover, setHover] = useState<{ r: number; c: number } | null>(null);
  const max = Math.max(1, ...rows.flat());
  const step = (v: number) => (v === 0 ? 0 : Math.min(6, 1 + Math.floor((v / max) * 5.999)));
  const cols = rows[0]?.length ?? 24;
  return (
    <div className={className}>
      <div className="overflow-x-auto">
        <div className="min-w-[560px]">
          {rows.map((row, r) => (
            <div key={r} className="flex items-center gap-2">
              <span className="w-9 shrink-0 text-[11px] text-ink-3">{rowLabels[r]}</span>
              <div className="grid flex-1 gap-0.5 py-px" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                {row.map((v, c) => (
                  <div
                    key={c}
                    className={cn("h-6 rounded-[3px] transition-[box-shadow]", hover?.r === r && hover?.c === c && "ring-2 ring-ink/70 ring-offset-1 ring-offset-surface")}
                    style={{ background: SEQ[step(v)] }}
                    onMouseEnter={() => setHover({ r, c })}
                    onMouseLeave={() => setHover(null)}
                  />
                ))}
              </div>
            </div>
          ))}
          <div className="mt-1.5 flex gap-2">
            <span className="w-9 shrink-0" />
            <div className="grid flex-1 gap-0.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {Array.from({ length: cols }, (_, c) => (
                <span key={c} className="overflow-visible text-center text-[10px] whitespace-nowrap text-ink-3">
                  {c % 3 === 0 ? colLabel(c) : ""}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="tabular min-h-5 text-[13px] text-ink-2" aria-live="polite">
          {hover ? cellLabel(hover.r, hover.c, rows[hover.r][hover.c]) : ""}
        </p>
        <div className="flex items-center gap-2 text-[11px] text-ink-3">
          {lessLabel}
          <div className="flex gap-0.5">
            {SEQ.map((c) => (
              <span key={c} className="size-3 rounded-[3px]" style={{ background: c }} />
            ))}
          </div>
          {moreLabel}
        </div>
      </div>
    </div>
  );
}
