import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

// Soft, brand-friendly avatar tints (decorative only — identity comes from the name next to it).
const TINTS = [
  "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300",
  "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300",
  "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
];

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const SIZES = { xs: "size-6 text-[10px]", sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-14 text-lg", xl: "size-20 text-2xl" } as const;

export function Avatar({ name, initials, size = "sm", className, ring }: { name: string; initials?: string; size?: keyof typeof SIZES; className?: string; ring?: boolean }) {
  const ini =
    initials ??
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase();
  return (
    <span
      aria-hidden
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full font-semibold tracking-tight select-none",
        SIZES[size],
        TINTS[hash(name) % TINTS.length],
        ring && "ring-2 ring-surface",
        className,
      )}
    >
      {ini}
    </span>
  );
}

/** Avatar + name + secondary line. */
export function Person({ name, sub, initials, size = "sm", className }: { name: string; sub?: ReactNode; initials?: string; size?: keyof typeof SIZES; className?: string }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <Avatar name={name} initials={initials} size={size} />
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-ink">{name}</div>
        {sub && <div className="truncate text-xs text-ink-3">{sub}</div>}
      </div>
    </div>
  );
}
