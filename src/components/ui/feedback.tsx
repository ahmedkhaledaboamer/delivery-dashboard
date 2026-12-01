import type { ReactNode } from "react";
import { AlertTriangle, Inbox, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/context";
import { Button } from "./Button";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-muted", className)} />;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-5 animate-spin text-brand", className)} aria-hidden />;
}

export function EmptyState({ icon, title, body, action, className }: { icon?: ReactNode; title?: ReactNode; body?: ReactNode; action?: ReactNode; className?: string }) {
  const t = useT();
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand [&_svg]:size-6">{icon ?? <Inbox />}</div>
      <p className="text-sm font-semibold text-ink">{title ?? t("common.noResults")}</p>
      {body !== null && <p className="mt-1 max-w-sm text-[13px] text-ink-3">{body ?? t("common.noResultsBody")}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ onRetry, className, message }: { onRetry?: () => void; className?: string; message?: string }) {
  const t = useT();
  return (
    <div role="alert" className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-danger-soft text-danger">
        <AlertTriangle className="size-6" />
      </div>
      <p className="text-sm font-semibold text-ink">{t("common.errorTitle")}</p>
      <p className="mt-1 max-w-sm text-[13px] text-ink-3">{message ?? t("common.errorBody")}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      )}
    </div>
  );
}

/** Thin meter: fill carries the value, the track is a lighter step of the same hue. */
export function Meter({ value, tone = "brand", className, label }: { value: number; tone?: "brand" | "success" | "warning" | "danger"; className?: string; label?: string }) {
  const fill = { brand: "bg-brand", success: "bg-success", warning: "bg-warning", danger: "bg-danger" }[tone];
  const track = { brand: "bg-brand-soft", success: "bg-success-soft", warning: "bg-warning-soft", danger: "bg-danger-soft" }[tone];
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label={label} className={cn("h-1.5 w-full overflow-hidden rounded-full", track, className)}>
      <div className={cn("h-full rounded-full transition-[width] duration-500", fill)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return <kbd className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-line bg-surface px-1 font-sans text-[11px] font-medium text-ink-3", className)}>{children}</kbd>;
}
