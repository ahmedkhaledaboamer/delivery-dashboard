import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { ArrowRight, Bike, CalendarClock, Download, MapPinned, PackageSearch } from "lucide-react";
import { useOrderCounts, useOrders } from "@/api/hooks";
import type { Order, OrderListParams, OrderStatus, ServiceType } from "@/api/types";
import { OrderStatusBadge, PaymentStatusBadge, ServiceTag } from "@/components/badges";
import { OrderQuickView } from "@/components/orders/OrderQuickView";
import { PAYMENT_METHOD_ICON, zoneName } from "@/components/orders/utils";
import { Button, ButtonLink, Card, Code, DataTable, EmptyState, ErrorState, Pagination, PageHeader, SearchInput, Select, Tabs, type Column } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { downloadCsv } from "@/lib/csv";
import { useFormat } from "@/lib/format";
import { label, SERVICES } from "@/lib/labels";

type StatusTab = OrderStatus | "all" | "active";
const STATUS_TABS: StatusTab[] = ["all", "active", "scheduled", "finding-rider", "rider-assigned", "picked-up", "delivered", "cancelled"];
type SortKey = "newest" | "total" | "distance";
const SORTS: Record<SortKey, Pick<OrderListParams, "sort" | "dir">> = {
  newest: { sort: "createdAt", dir: "desc" },
  total: { sort: "total", dir: "desc" },
  distance: { sort: "distanceKm", dir: "desc" },
};
const PAGE_SIZE = 10;

const oneOf = <T extends string>(v: string | null, list: readonly T[], fallback: T): T => (v && (list as readonly string[]).includes(v) ? (v as T) : fallback);

export default function OrdersPage() {
  const { t, lang } = useI18n();
  const f = useFormat();
  const [params, setParams] = useSearchParams();

  // ---- URL state (shareable, back-button friendly) ----
  const status = oneOf<StatusTab>(params.get("status"), STATUS_TABS, "all");
  const service = oneOf<ServiceType | "all">(params.get("service"), ["all", ...SERVICES], "all");
  const sort = oneOf<SortKey>(params.get("sort"), ["newest", "total", "distance"], "newest");
  const q = params.get("q") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const update = (patch: Record<string, string | number | null>, replace = false) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          const defaults: Record<string, string> = { status: "all", service: "all", sort: "newest", page: "1" };
          if (v == null || v === "" || String(v) === defaults[k]) next.delete(k);
          else next.set(k, String(v));
        }
        return next;
      },
      { replace },
    );

  // Search box: local while typing, pushed to the URL after a short pause.
  const [qInput, setQInput] = useState(q);
  const [syncedQ, setSyncedQ] = useState(q);
  if (q !== syncedQ) {
    // URL changed from outside (back button, link) — reflect it in the box.
    setSyncedQ(q);
    setQInput(q);
  }
  useEffect(() => {
    if (qInput.trim() === q) return;
    const id = setTimeout(
      () =>
        setParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            if (qInput.trim()) next.set("q", qInput.trim());
            else next.delete("q");
            next.delete("page");
            return next;
          },
          { replace: true },
        ),
      250,
    );
    return () => clearTimeout(id);
  }, [qInput, q, setParams]);

  const query = useOrders({ page, pageSize: PAGE_SIZE, q: q || undefined, status, service, ...SORTS[sort] });
  const counts = useOrderCounts();
  const [selected, setSelected] = useState<Order | null>(null);
  const filtered = status !== "all" || service !== "all" || !!q;

  const columns: Column<Order>[] = useMemo(
    () => [
      {
        // Service is the colored tile (icon + accessible label) so it's visible at every width.
        key: "order",
        header: t("orders.colOrder"),
        cell: (o) => (
          <div className="flex min-w-0 items-center gap-3">
            <ServiceTag service={o.service} iconOnly />
            <span className="sr-only">{label(t, "service", o.service)}</span>
            <div className="min-w-0">
              <Code className="text-[13px] font-semibold">{o.code}</Code>
              <p className="mt-0.5 max-w-44 truncate text-xs text-ink-2 md:hidden">{o.customerName}</p>
              <p className="mt-0.5 text-xs whitespace-nowrap text-ink-3">
                {o.status === "scheduled" && o.scheduledFor ? (
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="size-3" aria-hidden />
                    {f.dateTime(o.scheduledFor)}
                  </span>
                ) : (
                  <time dateTime={o.createdAt} title={f.fullDateTime(o.createdAt)}>
                    {f.relative(o.createdAt)}
                  </time>
                )}
              </p>
              <div className="mt-1.5 sm:hidden">
                <OrderStatusBadge status={o.status} size="sm" />
              </div>
            </div>
          </div>
        ),
      },
      {
        key: "people",
        header: `${t("orders.customer")} · ${t("orders.rider")}`,
        showFrom: "md",
        cell: (o) => (
          <div className="min-w-0 max-w-44">
            <p className="truncate text-[13px] font-medium text-ink">{o.customerName}</p>
            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-ink-3">
              <Bike className="size-3.5 shrink-0" aria-hidden />
              <span className="sr-only">{t("orders.rider")}:</span>
              {o.riderName ? <span className="truncate text-ink-2">{o.riderName}</span> : <span className="italic">{t("orders.unassigned")}</span>}
            </p>
          </div>
        ),
      },
      {
        key: "route",
        header: t("orders.route"),
        showFrom: "xl",
        cell: (o) => (
          <div className="min-w-0 max-w-52">
            <p className="flex items-center gap-1.5 text-[13px] text-ink">
              <span className="truncate">{zoneName(o.pickup.zoneId, lang)}</span>
              <ArrowRight className="size-3.5 shrink-0 text-ink-3 rtl:rotate-180" aria-hidden />
              <span className="truncate">{zoneName(o.dropoffs[0]?.zoneId ?? o.pickup.zoneId, lang)}</span>
              {o.dropoffs.length > 1 && (
                <span className="shrink-0 rounded-md bg-subtle px-1.5 py-px text-[11px] font-medium text-ink-2" title={t("orders.moreStops", { n: o.dropoffs.length - 1 })}>
                  +{o.dropoffs.length - 1}
                </span>
              )}
            </p>
            <p className="tabular mt-0.5 text-xs text-ink-3">{f.km(o.distanceKm)}</p>
          </div>
        ),
      },
      { key: "status", header: t("common.status"), showFrom: "sm", cell: (o) => <OrderStatusBadge status={o.status} size="sm" /> },
      {
        key: "payment",
        header: t("orders.payment"),
        showFrom: "xl",
        cell: (o) => {
          const Icon = PAYMENT_METHOD_ICON[o.paymentMethod];
          return (
            <div className="flex flex-col items-start gap-1">
              <PaymentStatusBadge status={o.paymentStatus} size="sm" />
              <span className="inline-flex items-center gap-1 text-xs text-ink-3">
                <Icon className="size-3" aria-hidden />
                {label(t, "method", o.paymentMethod)}
              </span>
            </div>
          );
        },
      },
      { key: "total", header: t("common.total"), align: "end", cell: (o) => <span className="tabular font-semibold whitespace-nowrap text-ink">{f.money(o.total)}</span> },
    ],
    [t, f, lang],
  );

  const exportCsv = () => {
    const rows = query.data?.items ?? [];
    downloadCsv(`apex-aora-orders-${status}-p${page}`, [
      [
        t("orders.colOrder"),
        t("orders.colCreated"),
        t("orders.customer"),
        t("common.service"),
        t("orders.pickup"),
        t("orders.dropoff"),
        t("orders.distance"),
        t("orders.rider"),
        t("common.status"),
        t("orders.paymentMethod"),
        t("orders.paymentStatus"),
        `${t("common.total")} (AED)`,
      ],
      ...rows.map((o) => [
        o.code,
        new Date(o.createdAt).toISOString(),
        o.customerName,
        label(t, "service", o.service),
        zoneName(o.pickup.zoneId, lang),
        o.dropoffs.map((d) => zoneName(d.zoneId, lang)).join(" / "),
        o.distanceKm,
        o.riderName ?? "",
        label(t, "status", o.status),
        label(t, "method", o.paymentMethod),
        label(t, "payment", o.paymentStatus),
        o.total,
      ]),
    ]);
  };

  const clearFilters = () => {
    setQInput("");
    setParams(new URLSearchParams());
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        className="mb-0"
        title={t("orders.title")}
        subtitle={t("orders.subtitle")}
        actions={
          <>
            <ButtonLink to="/live" variant="secondary" icon={<MapPinned />} aria-label={t("orders.liveMap")}>
              <span className="hidden sm:inline">{t("orders.liveMap")}</span>
            </ButtonLink>
            <Button variant="secondary" icon={<Download />} onClick={exportCsv} disabled={!query.data?.items.length} aria-label={t("common.exportCsv")}>
              <span className="hidden sm:inline">{t("common.exportCsv")}</span>
            </Button>
          </>
        }
      />

      <Card className="overflow-hidden">
        <Tabs<StatusTab>
          className="px-3"
          value={status}
          onChange={(v) => update({ status: v, page: null })}
          options={STATUS_TABS.map((s) => ({
            value: s,
            label: s === "all" ? t("common.all") : label(t, "status", s),
            count: counts.data ? counts.data[s] : undefined,
          }))}
        />

        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <SearchInput className="sm:max-w-sm sm:flex-1" value={qInput} onChange={setQInput} placeholder={t("orders.searchPlaceholder")} />
          <div className="flex gap-3 sm:ms-auto">
            <Select
              aria-label={t("common.service")}
              className="min-w-0 flex-1 sm:w-48 sm:flex-none"
              value={service}
              onChange={(e) => update({ service: e.target.value, page: null })}
              options={[{ value: "all", label: t("orders.allServices") }, ...SERVICES.map((s) => ({ value: s, label: label(t, "service", s) }))]}
            />
            <Select
              aria-label={t("orders.sortBy")}
              className="min-w-0 flex-1 sm:w-48 sm:flex-none"
              value={sort}
              onChange={(e) => update({ sort: e.target.value, page: null })}
              options={[
                { value: "newest", label: t("orders.sortNewest") },
                { value: "total", label: t("orders.sortTotal") },
                { value: "distance", label: t("orders.sortDistance") },
              ]}
            />
          </div>
        </div>

        {query.isError ? (
          <ErrorState onRetry={() => query.refetch()} />
        ) : (
          <DataTable
            columns={columns}
            rows={query.data?.items}
            rowKey={(o) => o.id}
            loading={query.isLoading}
            stale={query.isPlaceholderData}
            skeletonRows={PAGE_SIZE}
            onRowClick={setSelected}
            selectedKey={selected?.id}
            empty={
              <EmptyState
                icon={<PackageSearch />}
                title={filtered ? t("common.noResults") : t("orders.emptyTitle")}
                body={filtered ? t("common.noResultsBody") : t("orders.emptyBody")}
                action={
                  filtered ? (
                    <Button variant="secondary" size="sm" onClick={clearFilters}>
                      {t("common.clearFilters")}
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        )}

        {query.data && query.data.total > 0 && (
          <Pagination className="border-t border-line" page={query.data.page} pageSize={PAGE_SIZE} total={query.data.total} onPageChange={(p) => update({ page: p })} />
        )}
      </Card>

      <OrderQuickView order={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
