import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type SegmentOption<T extends string> = { value: T; label: ReactNode; count?: number; icon?: ReactNode };

/** Pill-style single choice (date ranges, view switches). */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  size = "md",
  className,
  ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: SegmentOption<T>[];
  size?: "sm" | "md";
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn("inline-flex items-center gap-0.5 rounded-xl border border-line bg-subtle p-0.5", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-[10px] font-medium transition-all [&_svg]:size-4",
              size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-[13px]",
              active ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-ink-2 hover:text-ink",
            )}
          >
            {o.icon}
            {o.label}
            {o.count != null && <span className={cn("tabular text-[11px]", active ? "text-ink-3" : "text-ink-3/80")}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Underlined tabs with optional counts (status filters on list pages). */
export function Tabs<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: SegmentOption<T>[]; className?: string }) {
  return (
    <div role="tablist" className={cn("-mb-px flex items-center gap-1 overflow-x-auto border-b border-line", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative inline-flex h-11 items-center gap-2 whitespace-nowrap px-3 text-[13px] font-medium transition-colors [&_svg]:size-4",
              active ? "text-ink" : "text-ink-3 hover:text-ink-2",
            )}
          >
            {o.icon}
            {o.label}
            {o.count != null && (
              <span className={cn("tabular rounded-full px-1.5 py-px text-[11px]", active ? "bg-brand-soft text-brand-ink" : "bg-subtle text-ink-3")}>{o.count}</span>
            )}
            {active && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand" />}
          </button>
        );
      })}
    </div>
  );
}
