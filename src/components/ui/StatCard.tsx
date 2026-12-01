import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/cn";
import { useI18n } from "@/i18n/context";
import { useFormat } from "@/lib/format";
import { Skeleton } from "./feedback";

/**
 * Signed change vs a named period. Color = direction × whether up is good, and always with an arrow
 * so it never relies on color alone.
 */
export function Delta({ value, goodWhen = "up", className, suffix }: { value: number | null; goodWhen?: "up" | "down"; className?: string; suffix?: ReactNode }) {
  const f = useFormat();
  if (value == null) return null;
  const flat = Math.abs(value) < 0.0005;
  const up = value > 0;
  const good = flat ? null : up === (goodWhen === "up");
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", good == null ? "text-ink-3" : good ? "text-success" : "text-danger", className)}>
      <Icon className="size-3.5" aria-hidden />
      <span className="tabular" dir="ltr">
        {f.signedPercent(value)}
      </span>
      {suffix && <span className="font-normal text-ink-3">{suffix}</span>}
    </span>
  );
}

/**
 * Trend line (12 points) that fills its container's width. Current point gets the accent dot.
 * Mirrors in RTL so time flows with the reading direction.
 */
export function Sparkline({ values, className, color = "var(--brand)", height = 40 }: { values: number[]; className?: string; color?: string; height?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { dir } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const h = height;
  let content = null;
  if (w > 0 && values.length >= 2) {
    const max = Math.max(...values);
    const min = Math.min(...values);
    const span = max - min || 1;
    const pts = values.map((v, i) => {
      const x = (i / (values.length - 1)) * (w - 10) + 5;
      return [dir === "rtl" ? w - x : x, h - 5 - ((v - min) / span) * (h - 10)] as const;
    });
    const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    const area = `${line} L${pts[pts.length - 1][0].toFixed(1)},${h} L${pts[0][0].toFixed(1)},${h} Z`;
    const last = pts[pts.length - 1];
    content = (
      <svg width={w} height={h} className="block overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.18} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={last[0]} cy={last[1]} r={4} fill={color} stroke="var(--surface)" strokeWidth={2} />
      </svg>
    );
  }
  return (
    <div ref={ref} className={cn("w-full", className)} style={{ height: h }}>
      {content}
    </div>
  );
}

/** KPI tile: label · value · delta vs a named period · optional full-width sparkline. */
export function StatCard({
  label,
  value,
  delta,
  deltaLabel,
  goodWhen,
  hint,
  icon,
  spark,
  loading,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  delta?: number | null;
  deltaLabel?: ReactNode;
  goodWhen?: "up" | "down";
  hint?: ReactNode;
  icon?: ReactNode;
  spark?: number[];
  loading?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("card relative flex flex-col overflow-hidden p-5", spark && "pb-3", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-ink-2">{label}</p>
        {icon && <div className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand [&_svg]:size-4">{icon}</div>}
      </div>
      {loading ? (
        <>
          <Skeleton className="mt-3 h-8 w-32" />
          <Skeleton className="mt-3 h-4 w-40" />
          {spark !== undefined && <Skeleton className="mt-3 h-10 w-full" />}
        </>
      ) : (
        <>
          <p className="mt-2 text-[28px] leading-tight font-semibold tracking-tight text-ink">{value}</p>
          <div className="mt-1 flex min-h-5 items-center gap-2 overflow-hidden whitespace-nowrap">
            {delta !== undefined && <Delta value={delta} goodWhen={goodWhen} suffix={deltaLabel} />}
            {hint && delta === undefined && <span className="truncate text-xs text-ink-3">{hint}</span>}
          </div>
          {spark && <Sparkline values={spark} className="mt-3" />}
        </>
      )}
    </div>
  );
}
