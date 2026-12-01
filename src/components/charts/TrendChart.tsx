import { useId } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { useI18n } from "@/i18n/context";

export type Series = { key: string; label: string; color: string };
type Row = Record<string, string | number>;

const axisTick = { fill: "var(--ink-3)", fontSize: 12 };

/** Tooltip card shared by every Recharts chart: header + one row per series (colored key beside neutral text). */
export function ChartTooltipCard({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: string; color: string }[];
}) {
  return (
    <div className="min-w-40 rounded-xl border border-line bg-surface px-3 py-2.5 text-[13px] shadow-pop">
      <p className="mb-1.5 font-medium text-ink">{title}</p>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-6 py-0.5">
          <span className="inline-flex items-center gap-2 text-ink-2">
            <span className="h-0.5 w-3 rounded-full" style={{ background: r.color }} />
            {r.label}
          </span>
          <span className="tabular font-medium text-ink">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

function makeTooltip(series: Series[], formatX: (v: string) => string, formatValue: (v: number) => string) {
  return function renderTooltip({ active, payload, label }: TooltipContentProps) {
    if (!active || !payload?.length) return null;
    return (
      <ChartTooltipCard
        title={formatX(String(label))}
        rows={series.map((s) => ({ label: s.label, color: s.color, value: formatValue(Number(payload.find((p) => p.dataKey === s.key)?.value ?? 0)) }))}
      />
    );
  };
}

/**
 * Time-series area/line chart. One y-axis only (put different units in different charts).
 * 2px lines, ~10% area wash, hairline grid, crosshair + tooltip. Time flows with the reading direction (RTL in Arabic).
 */
export function TrendChart({
  data,
  xKey,
  series,
  height = 260,
  formatX,
  formatXTooltip,
  formatY,
  formatValue,
  area = true,
}: {
  data: Row[];
  xKey: string;
  series: Series[];
  height?: number;
  formatX: (v: string) => string;
  formatXTooltip?: (v: string) => string;
  formatY: (v: number) => string;
  formatValue: (v: number) => string;
  area?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { dir } = useI18n();
  const rtl = dir === "rtl";
  return (
    <div style={{ height }} dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={area ? 0.16 : 0} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey={xKey}
            reversed={rtl}
            tickFormatter={formatX}
            tick={axisTick}
            axisLine={{ stroke: "var(--chart-axis)" }}
            tickLine={false}
            minTickGap={24}
            tickMargin={8}
          />
          <YAxis orientation={rtl ? "right" : "left"} tickFormatter={formatY} tick={axisTick} axisLine={false} tickLine={false} width={56} tickMargin={4} />
          <Tooltip cursor={{ stroke: "var(--chart-axis)", strokeWidth: 1 }} content={makeTooltip(series, formatXTooltip ?? formatX, formatValue)} />
          {series.map((s) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              fill={`url(#${uid}-${s.key})`}
              dot={false}
              activeDot={{ r: 4.5, strokeWidth: 2, stroke: "var(--surface)", fill: s.color }}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Single-series column chart: ≤24px bars, 4px rounded tops, square at the baseline. */
export function ColumnChart({
  data,
  xKey,
  yKey,
  label,
  color = "var(--series-1)",
  height = 220,
  formatX,
  formatXTooltip,
  formatY,
  formatValue,
}: {
  data: Row[];
  xKey: string;
  yKey: string;
  label: string;
  color?: string;
  height?: number;
  formatX: (v: string) => string;
  formatXTooltip?: (v: string) => string;
  formatY: (v: number) => string;
  formatValue: (v: number) => string;
}) {
  const { dir } = useI18n();
  const rtl = dir === "rtl";
  const series = [{ key: yKey, label, color }];
  return (
    <div style={{ height }} dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey={xKey} reversed={rtl} tickFormatter={formatX} tick={axisTick} axisLine={{ stroke: "var(--chart-axis)" }} tickLine={false} tickMargin={8} />
          <YAxis orientation={rtl ? "right" : "left"} tickFormatter={formatY} tick={axisTick} axisLine={false} tickLine={false} width={48} allowDecimals={false} />
          <Tooltip cursor={{ fill: "var(--subtle)" }} content={makeTooltip(series, formatXTooltip ?? formatX, formatValue)} />
          <Bar dataKey={yKey} name={label} fill={color} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
