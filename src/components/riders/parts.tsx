import { Star } from "lucide-react";
import type { Vehicle } from "@/api/types";
import { Meter } from "@/components/ui";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label, VEHICLE_ICON } from "@/lib/labels";

/** Vehicle icon + plate (plate always LTR). */
export function VehiclePlate({ vehicle, plate, className, showType }: { vehicle: Vehicle; plate: string; className?: string; showType?: boolean }) {
  const t = useT();
  const Icon = VEHICLE_ICON[vehicle];
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2 text-[13px] text-ink-2", className)} title={label(t, "vehicle", vehicle)}>
      <span className="grid size-6 shrink-0 place-items-center rounded-md bg-subtle text-ink-2 ring-1 ring-line ring-inset">
        <Icon className="size-3.5" aria-hidden />
      </span>
      <span className="min-w-0 truncate">
        {showType && <span className="me-1.5">{label(t, "vehicle", vehicle)} ·</span>}
        <span dir="ltr" className="tabular font-medium tracking-tight text-ink">
          {plate}
        </span>
      </span>
    </span>
  );
}

/** ★ 4.62 (312) — or "No ratings yet" when count is 0. Leave `count` out to show the score alone. */
export function RatingValue({ rating, count, className, compact }: { rating: number; count?: number; className?: string; compact?: boolean }) {
  const t = useT();
  const f = useFormat();
  if (count === 0) return <span className={cn("text-[13px] text-ink-3", className)}>{compact ? "—" : t("riders.noRatings")}</span>;
  return (
    <span className={cn("inline-flex items-center gap-1 text-[13px] whitespace-nowrap", className)}>
      <Star className="size-3.5 shrink-0 fill-warning text-warning" aria-hidden />
      <span className="tabular font-medium text-ink">{f.number(rating, 2)}</span>
      {count != null && (
        <span className="tabular text-ink-3" title={t("riders.ratingCount", { n: f.number(count) })}>
          ({f.compact(count)})
        </span>
      )}
    </span>
  );
}

/** On-time rate: meter + percentage. Tone follows how healthy the rate is. */
export function OnTimeMeter({ value, className }: { value: number; className?: string }) {
  const t = useT();
  const f = useFormat();
  const tone = value >= 0.95 ? "success" : value >= 0.9 ? "brand" : "warning";
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <Meter value={value} tone={tone} className="w-16 shrink-0" label={t("riders.colOnTime")} />
      <span className="tabular text-[13px] font-medium text-ink">{f.percent(value)}</span>
    </div>
  );
}
