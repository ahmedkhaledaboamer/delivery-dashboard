import { useDeferredValue, useMemo, useState } from "react";
import { BadgePercent, CalendarClock, Plus, Receipt, TicketPercent } from "lucide-react";
import { toast } from "sonner";
import { useDeletePromotion, usePromotions, useSetPromotionStatus } from "@/api/hooks";
import type { Promotion, PromotionStatus } from "@/api/types";
import { oneOf, useUrlParams } from "@/lib/url-state";
import { CreatePromotionModal } from "@/components/promotions/CreatePromotionModal";
import { PromotionCard, PromotionCardSkeleton } from "@/components/promotions/PromotionCard";
import { PROMO_STATUSES } from "@/components/promotions/promo";
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, PageHeader, SearchInput, StatCard, Tabs } from "@/components/ui";
import { useT } from "@/i18n/context";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";

const STATUS_RANK: Record<PromotionStatus, number> = { active: 0, scheduled: 1, paused: 2, expired: 3 };

export default function PromotionsPage() {
  const t = useT();
  const f = useFormat();
  const [params, setParams] = useUrlParams();
  const status = oneOf(params.get("status"), PROMO_STATUSES, "all");
  const q = params.get("q") ?? "";
  const search = useDeferredValue(q.trim().toLowerCase());
  const [now] = useState(() => Date.now());

  const promotions = usePromotions();
  const all = promotions.data;
  const setStatus = useSetPromotionStatus();
  const remove = useDeletePromotion();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Promotion | null>(null);
  const busyId = setStatus.isPending ? setStatus.variables?.id : undefined;

  const stats = useMemo(() => {
    if (!all) return null;
    const count = (s: PromotionStatus) => all.filter((p) => p.status === s).length;
    const redemptions = all.reduce((s, p) => s + p.usageCount, 0);
    const discount = all.reduce((s, p) => s + p.revenueImpact, 0);
    const nextStart = all
      .filter((p) => p.status === "scheduled")
      .map((p) => p.startsAt)
      .sort()[0];
    return {
      counts: { all: all.length, active: count("active"), scheduled: count("scheduled"), paused: count("paused"), expired: count("expired") },
      redemptions,
      discount,
      nextStart,
    };
  }, [all]);

  const visible = useMemo(
    () =>
      all
        ?.filter((p) => (status === "all" || p.status === status) && (!search || p.code.toLowerCase().includes(search) || p.description.toLowerCase().includes(search)))
        .sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status]),
    [all, status, search],
  );

  const onSetStatus = (p: Promotion, next: PromotionStatus) =>
    setStatus.mutate(
      { id: p.id, status: next },
      {
        onSuccess: () => toast.success(t(next === "paused" ? "promotions.pausedToast" : "promotions.resumedToast", { code: p.code })),
        onError: () => toast.error(t("promotions.actionFailed")),
      },
    );

  const confirmDelete = () => {
    if (!deleting) return;
    const p = deleting;
    remove.mutate(p.id, {
      onSuccess: () => {
        toast.success(t("promotions.deletedToast", { code: p.code }));
        setDeleting(null);
      },
      onError: () => toast.error(t("promotions.actionFailed")),
    });
  };

  const clearFilters = () => setParams({ status: null, q: null });
  const createButton = (
    <Button icon={<Plus />} onClick={() => setCreating(true)}>
      {t("promotions.create")}
    </Button>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader className="mb-0" title={t("promotions.title")} subtitle={t("promotions.subtitle")} actions={createButton} />

      {promotions.isError ? (
        <Card>
          <ErrorState onRetry={() => promotions.refetch()} />
        </Card>
      ) : (
        <>
          {/* KPI row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              loading={!stats}
              label={t("promotions.kpiActive")}
              icon={<TicketPercent />}
              value={stats ? f.number(stats.counts.active) : ""}
              hint={stats ? t("promotions.kpiActiveHint", { n: f.number(stats.counts.paused) }) : undefined}
            />
            <StatCard
              loading={!stats}
              label={t("promotions.kpiRedemptions")}
              icon={<Receipt />}
              value={stats ? f.number(stats.redemptions) : ""}
              hint={stats ? t("promotions.kpiRedemptionsHint", { n: f.number(stats.counts.all) }) : undefined}
            />
            <StatCard
              loading={!stats}
              label={t("promotions.kpiDiscount")}
              icon={<BadgePercent />}
              value={stats ? f.money(stats.discount) : ""}
              hint={stats && stats.redemptions > 0 ? t("promotions.kpiDiscountHint", { amount: f.money(stats.discount / stats.redemptions, 2) }) : undefined}
            />
            <StatCard
              loading={!stats}
              label={t("promotions.kpiScheduled")}
              icon={<CalendarClock />}
              value={stats ? f.number(stats.counts.scheduled) : ""}
              hint={stats ? (stats.nextStart ? t("promotions.kpiScheduledHint", { date: f.date(stats.nextStart) }) : t("promotions.kpiScheduledNone")) : undefined}
            />
          </div>

          {/* Filters */}
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-6 md:border-b md:border-line">
            <Tabs<PromotionStatus | "all">
              className="md:mb-0 md:border-b-0"
              value={status}
              onChange={(v) => setParams({ status: v === "all" ? null : v })}
              options={[
                { value: "all", label: t("common.all"), count: stats?.counts.all },
                ...PROMO_STATUSES.map((s) => ({ value: s, label: label(t, "promo", s), count: stats?.counts[s] })),
              ]}
            />
            <SearchInput className="md:mb-2 md:w-72" value={q} onChange={(v) => setParams({ q: v })} placeholder={t("promotions.search")} />
          </div>

          {/* Coupons */}
          {!visible ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <PromotionCardSkeleton key={i} />
              ))}
            </div>
          ) : all?.length === 0 ? (
            <Card>
              <EmptyState icon={<TicketPercent />} title={t("promotions.emptyTitle")} body={t("promotions.emptyBody")} action={createButton} />
            </Card>
          ) : visible.length === 0 ? (
            <Card>
              <EmptyState
                icon={<TicketPercent />}
                action={
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    {t("common.clearFilters")}
                  </Button>
                }
              />
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visible.map((p) => (
                <PromotionCard key={p.id} promotion={p} now={now} busy={busyId === p.id} onSetStatus={onSetStatus} onDelete={setDeleting} />
              ))}
            </div>
          )}
        </>
      )}

      {creating && <CreatePromotionModal onClose={() => setCreating(false)} existingCodes={all?.map((p) => p.code) ?? []} />}

      <ConfirmDialog
        open={!!deleting}
        danger
        onClose={() => !remove.isPending && setDeleting(null)}
        onConfirm={confirmDelete}
        loading={remove.isPending}
        title={deleting ? t("promotions.deleteTitle", { code: deleting.code }) : ""}
        description={t("promotions.deleteBody")}
        confirmLabel={t("common.delete")}
      />
    </div>
  );
}
