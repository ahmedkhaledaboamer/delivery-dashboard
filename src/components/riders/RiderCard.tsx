import { Link } from "react-router";
import { Clock, MapPin } from "lucide-react";
import { zoneById } from "@/api/mock";
import type { Rider } from "@/api/types";
import { DocumentsBadge, RiderStatusBadge } from "@/components/badges";
import { Avatar } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { RatingValue, VehiclePlate } from "./parts";

/** Rider tile for the cards layout of /riders. The whole card links to the profile. */
export function RiderCard({ rider: r, className }: { rider: Rider; className?: string }) {
  const { t, lang } = useI18n();
  const f = useFormat();
  const stats = [
    { label: t("common.deliveries"), value: f.number(r.deliveries) },
    { label: t("riders.onTime"), value: r.deliveries ? f.percent(r.onTimeRate) : "—" },
    { label: t("riders.thisWeek"), value: f.money(r.earningsWeek) },
  ];
  return (
    <Link
      to={`/riders/${r.id}`}
      aria-label={t("riders.openProfile", { name: r.name })}
      className={cn(
        "card group flex flex-col p-5 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-pop",
        r.status === "suspended" && "bg-subtle/40",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <Avatar name={r.name} initials={r.initials} size="md" className={cn(r.status === "suspended" && "opacity-60")} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink group-hover:text-brand-ink">{r.name}</p>
          <p className="mt-0.5 truncate text-xs text-ink-3">
            <span dir="ltr" className="tabular">
              {r.phone}
            </span>
          </p>
        </div>
        <RiderStatusBadge status={r.status} size="sm" />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <VehiclePlate vehicle={r.vehicle} plate={r.plate} />
        <RatingValue rating={r.rating} count={r.ratingCount} />
      </div>

      <dl className="mt-4 grid grid-cols-3 divide-x divide-line rounded-xl bg-subtle/70 py-3 ring-1 ring-line ring-inset">
        {stats.map((s) => (
          <div key={s.label} className="flex min-w-0 flex-col-reverse px-2 text-center">
            <dt className="mt-0.5 truncate text-[11px] text-ink-3">{s.label}</dt>
            <dd className="tabular truncate text-sm font-semibold text-ink">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex min-h-6 items-center justify-between gap-3 text-xs text-ink-3">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <Clock className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{f.relative(r.lastSeenAt)}</span>
        </span>
        {r.documents !== "approved" ? (
          <DocumentsBadge status={r.documents} size="sm" />
        ) : (
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{zoneById(r.zoneId).name[lang]}</span>
          </span>
        )}
      </div>
    </Link>
  );
}
