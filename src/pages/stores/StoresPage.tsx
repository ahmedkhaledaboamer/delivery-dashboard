import { useMemo } from "react";
import { Banknote, CircleCheck, Clock, LayoutGrid, Package, Rows3, Store as StoreIcon } from "lucide-react";
import { useStores } from "@/api/hooks";
import { zoneById } from "@/api/mock";
import type { Store, StoreStatus } from "@/api/types";
import { StoreStatusBadge } from "@/components/badges";
import { DebouncedSearch } from "@/components/ui/DebouncedSearch";
import { RatingValue } from "@/components/riders/parts";
import { oneOf, useListParams } from "@/lib/url-state";
import { STORE_CATEGORIES } from "@/components/stores/category";
import { CategoryTile, StoreCard } from "@/components/stores/StoreCard";
import { StoreDrawer } from "@/components/stores/StoreDrawer";
import { Avatar, Button, Card, DataTable, EmptyState, ErrorState, PageHeader, SegmentedControl, Select, Skeleton, StatCard, Tabs, type Column } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";

const STATUSES = ["all", "active", "pending", "suspended"] as const;
const CATEGORIES = ["all", ...STORE_CATEGORIES] as const;
const SORTS = ["revenue", "ordersCount", "rating", "joinedAt", "name"] as const;
const VIEWS = ["cards", "table"] as const;
const DEFAULTS = { status: "all", category: "all", q: "", sort: "revenue", view: "cards" };

type StatusFilter = (typeof STATUSES)[number];

export default function StoresPage() {
  const { t, lang } = useI18n();
  const f = useFormat();

  // ---- URL state ----
  const [params, update] = useListParams(DEFAULTS);
  const status = oneOf(params.get("status"), STATUSES);
  const category = oneOf(params.get("category"), CATEGORIES);
  const sort = oneOf(params.get("sort"), SORTS);
  const view = oneOf(params.get("view"), VIEWS);
  const q = params.get("q") ?? "";
  const openId = params.get("store");
  const dir = sort === "name" ? "asc" : "desc";
  const hasFilters = status !== "all" || category !== "all" || q !== "";

  // ---- data ----
  const all = useStores({}); // unfiltered: KPIs + tab counts
  const list = useStores({ status, category, q: q || undefined, sort, dir });
  const everyStore = all.data;
  const kpi = useMemo(() => {
    if (!everyStore) return null;
    const by = (s: StoreStatus) => everyStore.filter((x) => x.status === s).length;
    return {
      total: everyStore.length,
      active: by("active"),
      pending: by("pending"),
      suspended: by("suspended"),
      deliveries: everyStore.reduce((n, x) => n + x.ordersCount, 0),
      fees: everyStore.reduce((n, x) => n + x.revenue, 0),
    };
  }, [everyStore]);
  const count = (s: StatusFilter) => (kpi ? (s === "all" ? kpi.total : kpi[s]) : undefined);

  /** Link target that opens a store's drawer while keeping the current filters. */
  const storeHref = (id: string) => {
    const next = new URLSearchParams(params);
    next.set("store", id);
    return { search: `?${next}` };
  };
  const openStore = (id: string) => update({ store: id }, { keepPage: true });
  const closeStore = () => update({ store: null }, { keepPage: true, replace: true });

  const columns: Column<Store>[] = useMemo(
    () => [
      {
        key: "name",
        header: t("stores.colStore"),
        sortable: true,
        cell: (s) => (
          <div className="flex min-w-0 items-center gap-3">
            <CategoryTile category={s.category} size="sm" />
            <div className="min-w-0">
              <p className="max-w-32 truncate font-medium text-ink sm:max-w-52">{s.name}</p>
              <p className="max-w-32 truncate text-xs text-ink-3 sm:max-w-52">
                {label(t, "category", s.category)} · {zoneById(s.zoneId).name[lang]}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "owner",
        header: t("stores.colOwner"),
        showFrom: "lg",
        cell: (s) => (
          <span className="flex min-w-0 items-center gap-2">
            <Avatar name={s.ownerName} size="xs" />
            <span className="max-w-40 truncate text-[13px]">{s.ownerName}</span>
          </span>
        ),
      },
      { key: "status", header: t("common.status"), cell: (s) => <StoreStatusBadge status={s.status} size="sm" /> },
      { key: "rating", header: t("common.rating"), sortable: true, showFrom: "md", cell: (s) => <RatingValue rating={s.rating} count={s.ordersCount ? undefined : 0} compact /> },
      {
        key: "ordersCount",
        header: t("common.deliveries"),
        align: "end",
        sortable: true,
        showFrom: "md",
        cell: (s) => <span className="tabular font-medium text-ink">{f.number(s.ordersCount)}</span>,
      },
      {
        key: "revenue",
        header: t("stores.colFees"),
        align: "end",
        sortable: true,
        showFrom: "sm",
        cell: (s) => <span className="tabular font-medium whitespace-nowrap text-ink">{f.money(s.revenue)}</span>,
      },
      { key: "commission", header: t("stores.colCommission"), align: "end", showFrom: "xl", cell: (s) => <span className="tabular">{f.percent(s.commissionRate)}</span> },
      {
        key: "joinedAt",
        header: t("common.joined"),
        sortable: true,
        showFrom: "xl",
        cell: (s) => <span className="text-[13px] whitespace-nowrap text-ink-3">{f.date(s.joinedAt)}</span>,
      },
    ],
    [t, f, lang],
  );

  const clearFilters = () => update({ status: null, category: null, q: null });
  const empty = (
    <EmptyState
      icon={<StoreIcon />}
      title={t("stores.emptyTitle")}
      body={t("stores.emptyBody")}
      action={
        hasFilters ? (
          <Button variant="secondary" size="sm" onClick={clearFilters}>
            {t("common.clearFilters")}
          </Button>
        ) : undefined
      }
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader className="mb-0" title={t("stores.title")} subtitle={t("stores.subtitle")} />

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          loading={!kpi}
          label={t("stores.kpiActive")}
          icon={<CircleCheck />}
          value={kpi ? f.number(kpi.active) : ""}
          hint={kpi ? t("stores.kpiActiveHint", { n: f.number(kpi.total) }) : undefined}
        />
        <StatCard
          loading={!kpi}
          label={t("stores.kpiPending")}
          icon={<Clock />}
          value={kpi ? f.number(kpi.pending) : ""}
          hint={kpi ? (kpi.pending ? t("stores.kpiPendingHint") : t("stores.kpiPendingClear")) : undefined}
        />
        <StatCard loading={!kpi} label={t("stores.kpiDeliveries")} icon={<Package />} value={kpi ? f.number(kpi.deliveries) : ""} hint={t("stores.kpiDeliveriesHint")} />
        <StatCard
          loading={!kpi}
          label={t("stores.kpiFees")}
          icon={<Banknote />}
          value={
            kpi ? (
              <span title={f.money(kpi.fees)}>
                <span className="sm:hidden">{f.compactMoney(kpi.fees)}</span>
                <span className="hidden sm:inline">{f.money(kpi.fees)}</span>
              </span>
            ) : (
              ""
            )
          }
          hint={t("stores.kpiFeesHint")}
        />
      </div>

      {/* Filters (+ table) */}
      <Card>
        <div className="px-2 sm:px-3">
          <Tabs<StatusFilter>
            value={status}
            onChange={(v) => update({ status: v })}
            options={STATUSES.map((s) => ({ value: s, label: s === "all" ? t("common.all") : label(t, "store", s), count: count(s) }))}
          />
        </div>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:px-5">
          <DebouncedSearch className="w-full sm:w-72 lg:w-80" value={q} onChange={(v) => update({ q: v }, { replace: true })} placeholder={t("stores.searchPlaceholder")} />
          <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
            <Select
              aria-label={t("stores.categoryFilter")}
              className="sm:w-44"
              value={category}
              onChange={(e) => update({ category: e.target.value })}
              options={CATEGORIES.map((c) => ({ value: c, label: c === "all" ? t("stores.allCategories") : label(t, "category", c) }))}
            />
            <Select
              aria-label={t("stores.sortBy")}
              className="sm:w-52"
              value={sort}
              onChange={(e) => update({ sort: e.target.value })}
              options={[
                { value: "revenue", label: t("stores.sortFees") },
                { value: "ordersCount", label: t("stores.sortDeliveries") },
                { value: "rating", label: t("stores.sortRating") },
                { value: "joinedAt", label: t("stores.sortNewest") },
                { value: "name", label: t("stores.sortName") },
              ]}
            />
          </div>
          <SegmentedControl
            className="self-start sm:ms-auto sm:self-auto"
            ariaLabel={t("stores.viewLabel")}
            value={view}
            onChange={(v) => update({ view: v }, { replace: true })}
            options={[
              { value: "cards", icon: <LayoutGrid />, label: <span className="sr-only sm:not-sr-only">{t("stores.viewCards")}</span> },
              { value: "table", icon: <Rows3 />, label: <span className="sr-only sm:not-sr-only">{t("stores.viewTable")}</span> },
            ]}
          />
        </div>

        {view === "table" &&
          (list.isError ? (
            <ErrorState className="border-t border-line" onRetry={() => list.refetch()} />
          ) : (
            <DataTable
              className="border-t border-line"
              columns={columns}
              rows={list.data}
              rowKey={(s) => s.id}
              loading={list.isLoading}
              stale={list.isPlaceholderData}
              skeletonRows={10}
              selectedKey={openId ?? undefined}
              onRowClick={(s) => openStore(s.id)}
              sort={{ key: sort, dir }}
              onSortChange={(key) => update({ sort: oneOf(key, SORTS) })}
              empty={empty}
            />
          ))}
      </Card>

      {/* Cards layout */}
      {view === "cards" &&
        (list.isError ? (
          <Card>
            <ErrorState onRetry={() => list.refetch()} />
          </Card>
        ) : list.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-[218px] rounded-2xl" />
            ))}
          </div>
        ) : list.data?.length === 0 ? (
          <Card>{empty}</Card>
        ) : (
          <div className={cn("grid grid-cols-1 gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4", list.isPlaceholderData && "opacity-60")}>
            {list.data?.map((s) => (
              <StoreCard key={s.id} store={s} to={storeHref(s.id)} className={cn(openId === s.id && "border-brand/40 ring-2 ring-brand/15")} />
            ))}
          </div>
        ))}

      <StoreDrawer id={openId} onClose={closeStore} />
    </div>
  );
}
