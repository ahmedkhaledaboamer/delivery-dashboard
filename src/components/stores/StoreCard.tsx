import { Link, type To } from "react-router";
import { CalendarDays, Percent } from "lucide-react";
import { zoneById } from "@/api/mock";
import type { Store, StoreCategory } from "@/api/types";
import { StoreStatusBadge } from "@/components/badges";
import { RatingValue } from "@/components/riders/parts";
import { Avatar } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";
import { CATEGORY_ICON } from "./category";

/** Category icon in a soft tile (icon = identity; one neutral brand tint for all). */
export function CategoryTile({ category, size = "md", className }: { category: StoreCategory; size?: "sm" | "md" | "lg"; className?: string }) {
  const { t } = useI18n();
  const Icon = CATEGORY_ICON[category];
  return (
    <span
      title={label(t, "category", category)}
      className={cn(
        "grid shrink-0 place-items-center bg-brand-soft text-brand ring-1 ring-brand/10 ring-inset",
        { sm: "size-9 rounded-lg [&_svg]:size-4", md: "size-11 rounded-xl [&_svg]:size-5", lg: "size-14 rounded-2xl [&_svg]:size-6" }[size],
        className,
      )}
    >
      <Icon aria-hidden />
    </span>
  );
}

/** Store tile for the cards layout of /stores. The whole card links to `?store=<id>` (opens the drawer). */
export function StoreCard({ store: s, to, className }: { store: Store; to: To; className?: string }) {
  const { t, lang } = useI18n();
  const f = useFormat();
  const stats = [
    { label: t("common.rating"), value: <RatingValue rating={s.rating} count={s.ordersCount ? undefined : 0} compact /> },
    { label: t("common.deliveries"), value: f.number(s.ordersCount) },
    { label: t("stores.colFees"), value: f.money(s.revenue) },
  ];
  return (
    <Link
      to={to}
      aria-label={t("stores.openStore", { name: s.name })}
      className={cn(
        "card group flex flex-col p-5 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-pop",
        s.status === "suspended" && "bg-subtle/40",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <CategoryTile category={s.category} className={cn(s.status === "suspended" && "opacity-60")} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink group-hover:text-brand-ink">{s.name}</p>
          <p className="mt-0.5 truncate text-xs text-ink-3">
            {label(t, "category", s.category)} · {zoneById(s.zoneId).name[lang]}
          </p>
        </div>
        <StoreStatusBadge status={s.status} size="sm" />
      </div>

      <div className="mt-4 flex min-w-0 items-center gap-2 text-[13px] text-ink-2">
        <Avatar name={s.ownerName} size="xs" />
        <span className="truncate">{s.ownerName}</span>
      </div>

      <dl className="mt-4 grid grid-cols-3 divide-x divide-line rounded-xl bg-subtle/70 py-3 ring-1 ring-line ring-inset">
        {stats.map((x) => (
          <div key={x.label} className="flex min-w-0 flex-col-reverse items-center px-2 text-center">
            <dt className="mt-0.5 max-w-full truncate text-[11px] text-ink-3">{x.label}</dt>
            <dd className="tabular max-w-full truncate text-sm font-semibold text-ink">{x.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex items-center justify-between gap-3 text-xs text-ink-3">
        <span className="inline-flex items-center gap-1.5">
          <Percent className="size-3.5" aria-hidden />
          {t("stores.commission", { pct: f.percent(s.commissionRate) })}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="size-3.5" aria-hidden />
          {f.date(s.joinedAt)}
        </span>
      </div>
    </Link>
  );
}
