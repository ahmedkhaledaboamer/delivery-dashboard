import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { TONE_CLASSES, type Tone } from "@/lib/labels";

export function Badge({
  tone = "neutral",
  icon: Icon,
  dot,
  pulse,
  size = "md",
  className,
  children,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  dot?: boolean;
  /** Animated ring on the dot — for "live" states. */
  pulse?: boolean;
  size?: "sm" | "md";
  className?: string;
  children: ReactNode;
}) {
  const c = TONE_CLASSES[tone];
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full font-medium ring-1 ring-inset",
        size === "sm" ? "h-5 px-2 text-[11px]" : "h-6 px-2.5 text-xs",
        c.badge,
        className,
      )}
    >
      {dot && <StatusDot tone={tone} pulse={pulse} />}
      {Icon && <Icon className={cn("shrink-0", size === "sm" ? "size-3" : "size-3.5")} aria-hidden />}
      <span className="truncate">{children}</span>
    </span>
  );
}

export function StatusDot({ tone = "neutral", pulse, className }: { tone?: Tone; pulse?: boolean; className?: string }) {
  const c = TONE_CLASSES[tone];
  return (
    <span className={cn("relative inline-flex size-2 shrink-0", className)} aria-hidden>
      {pulse && <span className={cn("absolute inset-0 animate-pulse-ring rounded-full", c.dot)} />}
      <span className={cn("relative inline-flex size-2 rounded-full", c.dot)} />
    </span>
  );
}

/** Small monospace-ish code chip for IDs like #APX-10428 (always left-to-right). */
export function Code({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn("tabular inline-block font-medium tracking-tight text-ink", className)}>
      {children}
    </span>
  );
}
