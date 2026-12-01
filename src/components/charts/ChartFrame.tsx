import { useState, type ReactNode } from "react";
import { BarChart3, Table2 } from "lucide-react";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { Card, CardHeader } from "../ui/Card";
import { IconButton } from "../ui/Button";

/**
 * Card for a chart with a built-in "table view" twin (every chart's values stay readable
 * without hover or color). Pass the rendered chart and the rendered table.
 */
export function ChartFrame({
  title,
  subtitle,
  actions,
  chart,
  table,
  legend,
  className,
  bodyClassName,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  chart: ReactNode;
  table?: ReactNode;
  legend?: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  const t = useT();
  const [asTable, setAsTable] = useState(false);
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader
        title={title}
        subtitle={subtitle}
        actions={
          <>
            {actions}
            {table && (
              <IconButton
                label={asTable ? t("common.chartView") : t("common.tableView")}
                size="icon-sm"
                variant="ghost"
                aria-pressed={asTable}
                onClick={() => setAsTable((v) => !v)}
              >
                {asTable ? <BarChart3 /> : <Table2 />}
              </IconButton>
            )}
          </>
        }
      />
      {legend && !asTable && <div className="px-5 pt-3">{legend}</div>}
      <div className={cn("flex-1 px-5 pt-4 pb-5", bodyClassName)}>{asTable ? <div className="max-h-[320px] overflow-auto">{table}</div> : chart}</div>
    </Card>
  );
}

/** Compact table used as a chart's table view. First column is the label, others are values (end-aligned). */
export function MiniTable({ head, rows }: { head: ReactNode[]; rows: ReactNode[][] }) {
  return (
    <table className="w-full text-[13px]">
      <thead>
        <tr>
          {head.map((h, i) => (
            <th key={i} className={cn("sticky top-0 border-b border-line bg-surface py-2 font-medium text-ink-3", i === 0 ? "text-start" : "text-end")}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b border-line last:border-0">
            {r.map((c, j) => (
              <td key={j} className={cn("py-2", j === 0 ? "text-start text-ink-2" : "tabular text-end text-ink")}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Legend row: colored mark beside neutral text (text never wears the series color). */
export function Legend({ items, className }: { items: { label: ReactNode; color: string; value?: ReactNode; shape?: "dot" | "line" }[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5", className)}>
      {items.map((it, i) => (
        <li key={i} className="inline-flex items-center gap-2 text-[13px] text-ink-2">
          {it.shape === "line" ? (
            <span className="h-0.5 w-3.5 rounded-full" style={{ background: it.color }} aria-hidden />
          ) : (
            <span className="size-2.5 rounded-[3px]" style={{ background: it.color }} aria-hidden />
          )}
          {it.label}
          {it.value != null && <span className="tabular font-medium text-ink">{it.value}</span>}
        </li>
      ))}
    </ul>
  );
}
