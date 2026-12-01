import { useMemo } from "react";
import { Banknote, UserCheck, UserPlus, Users } from "lucide-react";
import { useCustomers, useCustomerStats } from "@/api/hooks";
import type { Customer, LoyaltyTier } from "@/api/types";
import { AccountStatusBadge, TierBadge } from "@/components/badges";
import { ChartFrame, MiniTable } from "@/components/charts/ChartFrame";
import { CustomerDrawer } from "@/components/customers/CustomerDrawer";
import { DebouncedSearch } from "@/components/ui/DebouncedSearch";
import { oneOf, pageParam, useListParams } from "@/lib/url-state";
import { Avatar, Button, Card, DataTable, EmptyState, ErrorState, PageHeader, Pagination, Select, Skeleton, StatCard, type Column } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";

const TIER_ORDER: LoyaltyTier[] = ["silver", "gold", "platinum"];
const TIERS = ["all", ...TIER_ORDER] as const;
const STATUSES = ["all", "active", "blocked"] as const;
const SORTS = ["totalSpent", "ordersCount", "joinedAt", "lastOrderAt"] as const;
const DEFAULTS = { tier: "all", status: "all", q: "", sort: "totalSpent" };
const PAGE_SIZE = 10;

export default function CustomersPage() {
  const { t } = useI18n();
  const f = useFormat();

  // ---- URL state ----
  const [params, update] = useListParams(DEFAULTS);
  const tier = oneOf(params.get("tier"), TIERS);
  const status = oneOf(params.get("status"), STATUSES);
  const sort = oneOf(params.get("sort"), SORTS);
  const q = params.get("q") ?? "";
  const page = pageParam(params.get("page"));
  const openId = params.get("customer");
  const hasFilters = tier !== "all" || status !== "all" || q !== "";

  // ---- data ----
  const stats = useCustomerStats();
  const customers = useCustomers({ tier, status, q: q || undefined, sort, dir: "desc", page, pageSize: PAGE_SIZE });
  const s = stats.data;
  const data = customers.data;

  const columns: Column<Customer>[] = useMemo(
    () => [
      {
        key: "customer",
        header: t("customers.colCustomer"),
        cell: (c) => (
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={c.name} initials={c.initials} />
            <div className="min-w-0">
              <p className="max-w-36 truncate font-medium text-ink sm:max-w-52">{c.name}</p>
              <p className="max-w-36 truncate text-xs text-ink-3 sm:max-w-52">
                <span dir="ltr">{c.email}</span>
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "phone",
        header: t("common.phone"),
        showFrom: "xl",
        cell: (c) => (
          <span dir="ltr" className="tabular text-[13px] whitespace-nowrap">
            {c.phone}
          </span>
        ),
      },
      { key: "tier", header: t("customers.colTier"), showFrom: "sm", cell: (c) => <TierBadge tier={c.tier} size="sm" /> },
      {
        key: "ordersCount",
        header: t("common.orders"),
        align: "end",
        sortable: true,
        showFrom: "md",
        cell: (c) => <span className="tabular font-medium text-ink">{f.number(c.ordersCount)}</span>,
      },
      {
        key: "totalSpent",
        header: t("customers.colSpent"),
        align: "end",
        sortable: true,
        cell: (c) => <span className="tabular font-medium whitespace-nowrap text-ink">{f.money(c.totalSpent)}</span>,
      },
      {
        key: "lastOrderAt",
        header: t("common.lastOrder"),
        sortable: true,
        showFrom: "lg",
        cell: (c) =>
          c.lastOrderAt ? (
            <span className="text-[13px] whitespace-nowrap" title={f.fullDateTime(c.lastOrderAt)}>
              {f.relative(c.lastOrderAt)}
            </span>
          ) : (
            <span className="text-[13px] text-ink-3">{t("customers.noOrdersYet")}</span>
          ),
      },
      { key: "status", header: t("common.status"), showFrom: "sm", cell: (c) => <AccountStatusBadge status={c.status} size="sm" /> },
      {
        key: "joinedAt",
        header: t("common.joined"),
        sortable: true,
        showFrom: "xl",
        cell: (c) => <span className="text-[13px] whitespace-nowrap text-ink-3">{f.date(c.joinedAt)}</span>,
      },
    ],
    [t, f],
  );

  const clearFilters = () => update({ tier: null, status: null, q: null });
  const tierTotal = s ? TIER_ORDER.reduce((n, k) => n + s.byTier[k], 0) || 1 : 1;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader className="mb-0" title={t("customers.title")} subtitle={t("customers.subtitle")} />

      {stats.isError ? (
        <Card>
          <ErrorState onRetry={() => stats.refetch()} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:col-span-2">
            <StatCard loading={!s} label={t("customers.kpiTotal")} icon={<Users />} value={s ? f.number(s.total) : ""} hint={s ? t("customers.kpiTotalHint", { n: f.number(s.blocked) }) : undefined} />
            <StatCard loading={!s} label={t("customers.kpiNew")} icon={<UserPlus />} value={s ? f.number(s.newThisMonth) : ""} hint={t("customers.kpiNewHint")} />
            <StatCard
              loading={!s}
              label={t("customers.kpiActive")}
              icon={<UserCheck />}
              value={s ? f.number(s.active30d) : ""}
              hint={s ? t("customers.kpiActiveHint", { pct: f.percent(s.total ? s.active30d / s.total : 0) }) : undefined}
            />
            <StatCard loading={!s} label={t("customers.kpiAvgSpend")} icon={<Banknote />} value={s ? f.money(s.avgSpend) : ""} hint={t("customers.kpiAvgSpendHint")} />
          </div>

          <ChartFrame
            title={t("customers.tiersTitle")}
            subtitle={t("customers.tiersSubtitle")}
            chart={
              s ? (
                <ul className="-mx-2 flex flex-col gap-1">
                  {TIER_ORDER.map((k) => {
                    const share = s.byTier[k] / tierTotal;
                    const active = tier === k;
                    return (
                      <li key={k}>
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => update({ tier: active ? null : k })}
                          className={cn("w-full rounded-xl px-2 py-2.5 text-start transition-colors hover:bg-subtle", active && "bg-brand-soft/60 hover:bg-brand-soft")}
                        >
                          <span className="flex items-center justify-between gap-3">
                            <TierBadge tier={k} size="sm" />
                            <span className="tabular text-[13px] text-ink-3">
                              <span className="font-semibold text-ink">{f.number(s.byTier[k])}</span> · {f.percent(share)}
                            </span>
                          </span>
                          <span className="mt-2 block h-2 w-full overflow-hidden rounded-full bg-subtle">
                            <span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${share * 100}%`, background: "var(--series-1)" }} />
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <Skeleton className="h-40 w-full" />
              )
            }
            table={
              s && (
                <MiniTable
                  head={[t("customers.tierColumn"), t("customers.customersColumn"), t("customers.shareColumn")]}
                  rows={TIER_ORDER.map((k) => [label(t, "tier", k), f.number(s.byTier[k]), f.percent(s.byTier[k] / tierTotal)])}
                />
              )
            }
          />
        </div>
      )}

      <Card>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:px-5">
          <DebouncedSearch className="w-full sm:w-72 lg:w-80" value={q} onChange={(v) => update({ q: v }, { replace: true })} placeholder={t("customers.searchPlaceholder")} />
          <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
            <Select
              aria-label={t("customers.tierFilter")}
              className="sm:w-36"
              value={tier}
              onChange={(e) => update({ tier: e.target.value })}
              options={TIERS.map((v) => ({ value: v, label: v === "all" ? t("customers.allTiers") : label(t, "tier", v) }))}
            />
            <Select
              aria-label={t("customers.statusFilter")}
              className="sm:w-36"
              value={status}
              onChange={(e) => update({ status: e.target.value })}
              options={STATUSES.map((v) => ({ value: v, label: v === "all" ? t("customers.allStatuses") : label(t, "account", v) }))}
            />
            <Select
              aria-label={t("customers.sortBy")}
              className="col-span-2 sm:w-44"
              value={sort}
              onChange={(e) => update({ sort: e.target.value })}
              options={[
                { value: "totalSpent", label: t("customers.sortSpent") },
                { value: "ordersCount", label: t("customers.sortOrders") },
                { value: "joinedAt", label: t("customers.sortNewest") },
                { value: "lastOrderAt", label: t("customers.sortRecent") },
              ]}
            />
          </div>
          {data && (
            <p className="tabular text-[13px] text-ink-3 sm:ms-auto" aria-live="polite">
              {t("customers.listCount", { n: f.number(data.total) })}
            </p>
          )}
        </div>

        {customers.isError ? (
          <ErrorState className="border-t border-line" onRetry={() => customers.refetch()} />
        ) : (
          <>
            <DataTable
              className="border-t border-line"
              columns={columns}
              rows={data?.items}
              rowKey={(c) => c.id}
              loading={customers.isLoading}
              stale={customers.isPlaceholderData}
              skeletonRows={PAGE_SIZE}
              selectedKey={openId ?? undefined}
              onRowClick={(c) => update({ customer: c.id }, { keepPage: true })}
              sort={{ key: sort, dir: "desc" }}
              onSortChange={(key) => update({ sort: oneOf(key, SORTS) })}
              empty={
                <EmptyState
                  icon={<Users />}
                  title={t("customers.emptyTitle")}
                  body={t("customers.emptyBody")}
                  action={
                    hasFilters ? (
                      <Button variant="secondary" size="sm" onClick={clearFilters}>
                        {t("common.clearFilters")}
                      </Button>
                    ) : undefined
                  }
                />
              }
            />
            {data && data.total > 0 && (
              <Pagination className="border-t border-line" page={data.page} pageSize={PAGE_SIZE} total={data.total} onPageChange={(p) => update({ page: p })} />
            )}
          </>
        )}
      </Card>

      <CustomerDrawer id={openId} onClose={() => update({ customer: null }, { keepPage: true, replace: true })} />
    </div>
  );
}
