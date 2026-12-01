import { useEffect, useState } from "react";
import { CalendarRange, Check, Copy, Ellipsis, Infinity as InfinityIcon, Pause, Play, ShoppingCart, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import type { Promotion, PromotionStatus } from "@/api/types";
import { PromotionStatusBadge } from "@/components/badges";
import { Code, Dropdown, IconButton, Meter, Skeleton, type DropdownItem } from "@/components/ui";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";
import { PROMO_TYPE_ICON, promoValueText, resumeStatus } from "./promo";

const DAY = 86_400_000;

/**
 * Promotion as a coupon: the "stub" with the headline value on top, a perforated edge
 * (notches + dashed tear line), then the code, terms, usage and impact.
 */
export function PromotionCard({
  promotion: p,
  now,
  busy,
  onSetStatus,
  onDelete,
}: {
  promotion: Promotion;
  now: number;
  busy?: boolean;
  onSetStatus: (p: Promotion, status: PromotionStatus) => void;
  onDelete: (p: Promotion) => void;
}) {
  const t = useT();
  const f = useFormat();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(p.code);
      setCopied(true);
      toast.success(t("promotions.codeCopied", { code: p.code }));
    } catch {
      toast.error(t("promotions.copyFailed"));
    }
  };

  const TypeIcon = PROMO_TYPE_ICON[p.type];
  const live = p.status === "active" || p.status === "scheduled";
  const resumeTo = p.status === "paused" ? resumeStatus(p, now) : null;
  const endsAt = Date.parse(p.endsAt);
  const endingSoon = p.status === "active" && endsAt - now < 3 * DAY;
  const ratio = p.usageLimit ? p.usageCount / p.usageLimit : 0;

  const items: DropdownItem[] = [
    ...(live ? [{ label: t("promotions.pause"), icon: Pause, onSelect: () => onSetStatus(p, "paused") }] : []),
    ...(p.status === "paused" ? [{ label: t("promotions.resume"), icon: Play, disabled: !resumeTo, onSelect: () => resumeTo && onSetStatus(p, resumeTo) }] : []),
    { label: t("promotions.copyCode"), icon: Copy, onSelect: copy },
    { type: "separator" },
    { label: t("common.delete"), icon: Trash2, danger: true, onSelect: () => onDelete(p) },
  ];

  // Relative hint only when it's close enough to matter (the date range is already shown).
  const soon = (iso: string) => Math.abs(Date.parse(iso) - now) < 30 * DAY;
  const when =
    p.status === "scheduled"
      ? soon(p.startsAt) && t("promotions.startsWhen", { when: f.relative(p.startsAt) })
      : p.status !== "expired" && soon(p.endsAt) && t("promotions.endsWhen", { when: f.relative(p.endsAt) });

  return (
    <article aria-busy={busy || undefined} className={cn("card relative flex flex-col transition-opacity", busy && "pointer-events-none opacity-60")}>
      {/* Stub */}
      <div className={cn("flex items-start gap-3 rounded-t-[15px] p-5 pb-6", live ? "bg-brand-soft/45" : "bg-subtle/70")}>
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl ring-1 ring-inset", live ? "bg-surface text-brand ring-brand/15" : "bg-surface text-ink-3 ring-line")}>
          <TypeIcon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className={cn("text-xl leading-tight font-semibold tracking-tight", p.status === "expired" ? "text-ink-2" : "text-ink")}>{promoValueText(t, f, p)}</h3>
          <p className="mt-1 line-clamp-2 text-[13px] text-ink-3">{p.description}</p>
        </div>
        <Dropdown
          width="w-48"
          className="-me-2 -mt-1"
          items={items}
          trigger={({ toggle, "aria-expanded": expanded, "aria-haspopup": haspopup }) => (
            <IconButton label={t("promotions.actionsFor", { code: p.code })} size="icon-sm" onClick={toggle} aria-expanded={expanded} aria-haspopup={haspopup}>
              <Ellipsis />
            </IconButton>
          )}
        />
      </div>

      {/* Perforation: two half-circle notches cut into the edges + a dashed tear line. */}
      <div className="relative h-0" aria-hidden>
        <span className="absolute -start-[11px] top-0 size-5 -translate-y-1/2 rounded-full border border-line bg-canvas [clip-path:inset(0_0_0_50%)] rtl:[clip-path:inset(0_50%_0_0)]" />
        <span className="absolute -end-[11px] top-0 size-5 -translate-y-1/2 rounded-full border border-line bg-canvas [clip-path:inset(0_50%_0_0)] rtl:[clip-path:inset(0_0_0_50%)]" />
        <span className="absolute inset-x-5 top-0 border-t-2 border-dashed border-line" />
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5 pt-5">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex h-8 min-w-0 items-center gap-1 rounded-lg border border-dashed border-brand/40 bg-brand-soft/40 ps-3 pe-1">
            <Code className="truncate text-[13px] font-semibold tracking-wider text-brand-ink">{p.code}</Code>
            <IconButton label={t("promotions.copyCode")} size="icon-sm" className="size-6 rounded-md text-brand-ink hover:bg-brand/10 [&_svg]:size-3.5" onClick={copy}>
              {copied ? <Check /> : <Copy />}
            </IconButton>
          </div>
          <PromotionStatusBadge status={p.status} size="sm" />
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-xs text-ink-3">
              <Users className="size-3.5" aria-hidden />
              {t("promotions.audience")}
            </dt>
            <dd className="mt-0.5 truncate font-medium text-ink">{label(t, "audience", p.audience)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-xs text-ink-3">
              <ShoppingCart className="size-3.5" aria-hidden />
              {t("promotions.minOrder")}
            </dt>
            <dd className="tabular mt-0.5 truncate font-medium text-ink">{p.minOrder > 0 ? f.money(p.minOrder) : t("promotions.noMinimum")}</dd>
          </div>
          <div className="col-span-2 min-w-0">
            <dt className="flex items-center gap-1.5 text-xs text-ink-3">
              <CalendarRange className="size-3.5" aria-hidden />
              {t("promotions.validity")}
            </dt>
            <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-2 font-medium text-ink">
              <span className="tabular">
                {f.dateShort(p.startsAt)} – {f.date(p.endsAt)}
              </span>
              {when && <span className={cn("text-xs font-normal", endingSoon ? "font-medium text-warning" : "text-ink-3")}>{when}</span>}
            </dd>
          </div>
        </dl>

        <div className="mt-auto">
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="text-ink-3">{t("promotions.usage")}</span>
            <span className="tabular font-medium text-ink">
              {p.usageLimit ? t("promotions.usageOf", { used: f.number(p.usageCount), limit: f.number(p.usageLimit) }) : f.number(p.usageCount)}
            </span>
          </div>
          {p.usageLimit ? (
            <>
              <Meter value={ratio} tone={ratio >= 1 ? "danger" : ratio >= 0.85 ? "warning" : "brand"} label={t("promotions.usage")} />
              <p className="tabular mt-1.5 text-xs text-ink-3">
                {ratio >= 1 ? t("promotions.usageFull") : t("promotions.usageLeft", { n: f.number(p.usageLimit - p.usageCount) })}
              </p>
            </>
          ) : (
            <p className="flex h-[30px] items-center gap-1.5 text-xs text-ink-3">
              <InfinityIcon className="size-4" aria-hidden />
              {t("promotions.noLimit")}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-b-[15px] border-t border-line bg-subtle/40 px-5 py-3 text-[13px]">
        <span className="text-ink-3">{t("promotions.discountGiven")}</span>
        <span className="tabular font-semibold text-ink">{f.money(p.revenueImpact)}</span>
      </div>
    </article>
  );
}

export function PromotionCardSkeleton() {
  return (
    <div className="card flex flex-col">
      <div className="flex items-start gap-3 p-5 pb-6">
        <Skeleton className="size-11 rounded-xl" />
        <div className="flex-1">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="mt-2 h-4 w-48" />
        </div>
      </div>
      <div className="flex flex-col gap-4 border-t border-line p-5">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-2 w-full" />
      </div>
    </div>
  );
}
