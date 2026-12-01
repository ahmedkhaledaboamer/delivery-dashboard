import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { AlertTriangle, ArrowRight, Banknote, Bike, CheckCircle2, Clock, Download, FileClock, LifeBuoy, MapPinned, Package, Store as StoreIcon, Timer } from "lucide-react";
import { useOrderCounts, useOrders, useOverview, useRiderCounts, useRiders, useStores, useTickets } from "@/api/hooks";
import { zoneById } from "@/api/mock";
import type { OrderStatus, RangeKey } from "@/api/types";
import { OrderStatusBadge, ServiceTag } from "@/components/badges";
import { ChartFrame, MiniTable } from "@/components/charts/ChartFrame";
import { BarList, Heatmap, SegmentedBar } from "@/components/charts/parts";
import { TrendChart } from "@/components/charts/TrendChart";
import { Avatar, ButtonLink, Card, CardHeader, Code, DataTable, ErrorState, Meter, PageHeader, SegmentedControl, Skeleton, StatCard, type Column } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { downloadCsv } from "@/lib/csv";
import { change, useFormat } from "@/lib/format";
import { label, ORDER_STATUS_ICON, SERVICE_COLOR, SERVICES } from "@/lib/labels";
import { useSession } from "@/lib/session";
import type { Order } from "@/api/types";

const MONDAY = new Date(2024, 0, 1); // a Monday, used to label heatmap rows

export default function OverviewPage() {
  const { t, lang } = useI18n();
  const f = useFormat();
  const { user } = useSession();
  const [range, setRange] = useState<RangeKey>("7d");
  const [metric, setMetric] = useState<"revenue" | "orders">("revenue");
  const overview = useOverview(range);
  const d = overview.data;

  const hour = new Date().getHours();
  const greetingKey = hour < 12 ? "overview.greetingMorning" : hour < 18 ? "overview.greetingAfternoon" : "overview.greetingEvening";
  const firstName = user?.name.split(" ")[0] ?? "";

  const xLabel = (iso: string) => (range === "today" ? f.hour(iso) : range === "7d" ? f.weekday(iso) : f.dateShort(iso));
  const xTooltip = (iso: string) => (range === "today" ? f.time(iso) : f.date(iso));
  const vsLabel = range === "today" ? t("common.vsYesterday") : t("common.vsPrevious");

  const exportCsv = () => {
    if (!d) return;
    downloadCsv(`apex-aora-overview-${range}`, [
      [t("common.date"), t("common.revenue"), t("common.orders")],
      ...d.series.map((s) => [range === "today" ? f.dateTime(s.bucket) : f.date(s.bucket), s.revenue, s.orders]),
    ]);
  };

  if (overview.isError) {
    return (
      <Card>
        <ErrorState onRetry={() => overview.refetch()} />
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        className="mb-0"
        title={t(greetingKey, { name: firstName })}
        subtitle={t("overview.subtitle")}
        actions={
          <>
            <SegmentedControl<RangeKey>
              value={range}
              onChange={setRange}
              ariaLabel={t("common.date")}
              options={[
                { value: "today", label: t("common.today") },
                { value: "7d", label: t("common.last7Days") },
                { value: "30d", label: t("common.last30Days") },
              ]}
            />
            <Button variant="secondary" size="md" icon={<Download />} onClick={exportCsv} disabled={!d} aria-label={t("common.exportCsv")}>
              <span className="hidden sm:inline">{t("common.exportCsv")}</span>
            </Button>
          </>
        }
      />

      {/* KPI row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          loading={!d}
          label={t("overview.kpiRevenue")}
          icon={<Banknote />}
          value={d ? f.money(d.revenue.value) : ""}
          delta={d ? change(d.revenue.value, d.revenue.previous) : null}
          deltaLabel={vsLabel}
          spark={d?.revenue.spark}
        />
        <StatCard
          loading={!d}
          label={t("overview.kpiOrders")}
          icon={<Package />}
          value={d ? f.number(d.orders.value) : ""}
          delta={d ? change(d.orders.value, d.orders.previous) : null}
          deltaLabel={vsLabel}
          spark={d?.orders.spark}
        />
        <StatCard
          loading={!d}
          label={t("overview.kpiAvgDelivery")}
          icon={<Timer />}
          value={d ? f.minutes(d.avgDeliveryMinutes.value) : ""}
          delta={d ? change(d.avgDeliveryMinutes.value, d.avgDeliveryMinutes.previous) : null}
          deltaLabel={vsLabel}
          goodWhen="down"
          spark={d?.avgDeliveryMinutes.spark}
        />
        <StatCard
          loading={!d}
          label={t("overview.kpiActiveRiders")}
          icon={<Bike />}
          value={d ? f.number(d.activeRiders.value) : ""}
          hint={t("overview.kpiActiveRidersHint")}
          spark={d?.activeRiders.spark}
        />
      </div>

      {/* Trend + service mix */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartFrame
          className="xl:col-span-2"
          title={metric === "revenue" ? t("overview.revenueTitle") : t("overview.ordersTitle")}
          subtitle={metric === "revenue" ? t("overview.revenueSubtitle") : t("overview.ordersSubtitle")}
          actions={
            <SegmentedControl
              size="sm"
              value={metric}
              onChange={setMetric}
              options={[
                { value: "revenue", label: t("common.revenue") },
                { value: "orders", label: t("common.orders") },
              ]}
            />
          }
          chart={
            d ? (
              <div className={cn("transition-opacity", overview.isPlaceholderData && "opacity-60")}>
                <TrendChart
                  height={280}
                  data={d.series}
                  xKey="bucket"
                  series={[{ key: metric, label: metric === "revenue" ? t("common.revenue") : t("common.orders"), color: "var(--series-1)" }]}
                  formatX={xLabel}
                  formatXTooltip={xTooltip}
                  formatY={(v) => (metric === "revenue" ? f.compact(v) : f.number(v))}
                  formatValue={(v) => (metric === "revenue" ? f.money(v) : f.number(v))}
                />
              </div>
            ) : (
              <Skeleton className="h-[280px] w-full" />
            )
          }
          table={
            d && (
              <MiniTable
                head={[t("common.date"), t("common.revenue"), t("common.orders")]}
                rows={d.series.map((s) => [xTooltip(s.bucket), f.money(s.revenue), f.number(s.orders)])}
              />
            )
          }
        />

        <ChartFrame
          title={t("overview.serviceMixTitle")}
          subtitle={t("overview.serviceMixSubtitle")}
          chart={
            d ? (
              <div className="flex h-full flex-col">
                <SegmentedBar
                  parts={SERVICES.map((s) => ({ key: s, label: label(t, "service", s), value: d.byService[s], color: SERVICE_COLOR[s] }))}
                  formatShare={(x) => f.percent(x)}
                  formatValue={(n) => f.number(n)}
                />
                <div className="mt-6 border-t border-line pt-5">
                  <div className="flex items-baseline justify-between">
                    <p className="text-[13px] font-medium text-ink-2">{t("overview.completion")}</p>
                    <p className="text-xl font-semibold tracking-tight text-ink">{f.percent(d.completionRate, 1)}</p>
                  </div>
                  <Meter className="mt-3" value={d.completionRate} tone={d.completionRate >= 0.9 ? "success" : "warning"} label={t("overview.completion")} />
                  <p className="mt-2 text-xs text-ink-3">{t("overview.completionHint")}</p>
                </div>
              </div>
            ) : (
              <Skeleton className="h-56 w-full" />
            )
          }
          table={
            d && (
              <MiniTable
                head={[t("common.service"), t("common.orders"), "%"]}
                rows={SERVICES.map((s) => {
                  const total = SERVICES.reduce((x, k) => x + d.byService[k], 0) || 1;
                  return [label(t, "service", s), f.number(d.byService[s]), f.percent(d.byService[s] / total)];
                })}
              />
            )
          }
        />
      </div>

      {/* Live + attention */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <LiveOrders className="xl:col-span-2" />
        <div className="flex flex-col gap-4">
          <Pipeline byStatus={d?.byStatus} />
          <Attention />
        </div>
      </div>

      {/* Heatmap + zones */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartFrame
          className="xl:col-span-2"
          title={t("overview.heatmapTitle")}
          subtitle={t("overview.heatmapSubtitle")}
          chart={
            d ? (
              <Heatmap
                rows={d.heatmap}
                rowLabels={Array.from({ length: 7 }, (_, i) => f.weekday(new Date(MONDAY.getTime() + i * 86_400_000)))}
                colLabel={(h) => f.hour(new Date(2024, 0, 1, h))}
                cellLabel={(r, c, v) =>
                  t("overview.heatmapCell", {
                    day: f.weekday(new Date(MONDAY.getTime() + r * 86_400_000)),
                    hour: f.hour(new Date(2024, 0, 1, c)),
                    n: f.number(v),
                  })
                }
                lessLabel={t("overview.heatmapLess")}
                moreLabel={t("overview.heatmapMore")}
              />
            ) : (
              <Skeleton className="h-60 w-full" />
            )
          }
          table={
            d && (
              <MiniTable
                head={[t("overview.dayLabel"), ...Array.from({ length: 24 }, (_, h) => f.hour(new Date(2024, 0, 1, h)))]}
                rows={d.heatmap.map((row, r) => [f.weekday(new Date(MONDAY.getTime() + r * 86_400_000)), ...row.map((v) => f.number(v))])}
              />
            )
          }
        />
        <ChartFrame
          title={t("overview.topZonesTitle")}
          subtitle={t("overview.topZonesSubtitle")}
          chart={
            d ? (
              <BarList items={d.topZones.map((z) => ({ key: z.zoneId, label: zoneById(z.zoneId).name[lang], value: z.orders }))} formatValue={(n) => f.number(n)} />
            ) : (
              <Skeleton className="h-60 w-full" />
            )
          }
          table={
            d && (
              <MiniTable
                head={[t("common.zone"), t("common.orders"), t("common.revenue")]}
                rows={d.topZones.map((z) => [zoneById(z.zoneId).name[lang], f.number(z.orders), f.money(z.revenue)])}
              />
            )
          }
        />
      </div>

      {/* Recent orders + top riders */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <RecentOrders className="xl:col-span-2" />
        <TopRiders />
      </div>
    </div>
  );
}

// ---------- widgets ----------

function LiveOrders({ className }: { className?: string }) {
  const { t } = useI18n();
  const f = useFormat();
  const navigate = useNavigate();
  const { data, isLoading } = useOrders({ status: "active", pageSize: 6 });
  return (
    <Card className={className}>
      <CardHeader
        title={
          <span className="inline-flex items-center gap-2">
            {t("overview.liveTitle")}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success">
              <span className="relative flex size-1.5">
                <span className="absolute inset-0 animate-pulse-ring rounded-full bg-success" />
                <span className="relative size-1.5 rounded-full bg-success" />
              </span>
              {t("common.live")}
            </span>
          </span>
        }
        subtitle={t("overview.liveSubtitle")}
        actions={
          <ButtonLink to="/live" size="sm" variant="soft" icon={<MapPinned />}>
            {t("overview.openLiveMap")}
          </ButtonLink>
        }
      />
      <div className="p-3">
        {isLoading && Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="m-2 h-14" />)}
        {data?.items.length === 0 && <p className="py-10 text-center text-[13px] text-ink-3">{t("overview.liveEmpty")}</p>}
        <ul className="divide-y divide-line">
          {data?.items.map((o) => {
            const step = o.status === "finding-rider" ? 0.15 : o.status === "rider-assigned" ? 0.45 : 0.8;
            return (
              <li key={o.id}>
                <button type="button" onClick={() => navigate(`/orders/${o.id}`)} className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 rounded-xl px-2 py-3 text-start transition-colors hover:bg-subtle sm:grid-cols-[auto_1.2fr_1fr_auto]">
                  <ServiceTag service={o.service} iconOnly />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Code className="text-[13px]">{o.code}</Code>
                      <span className="hidden text-xs text-ink-3 sm:inline">· {f.relative(o.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-ink-3">
                      {o.pickup.address.split(",").slice(-1)[0]?.trim()} → {o.dropoffs[0]?.address.split(",").slice(-1)[0]?.trim()}
                    </p>
                  </div>
                  <div className="hidden min-w-0 sm:block">
                    <Meter value={step} tone="brand" className="h-1" label={label(t, "status", o.status)} />
                    <p className="mt-1.5 truncate text-xs text-ink-3">{o.riderName ?? "—"}</p>
                  </div>
                  <OrderStatusBadge status={o.status} size="sm" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}

const PIPELINE: OrderStatus[] = ["scheduled", "finding-rider", "rider-assigned", "picked-up"];

function Pipeline({ byStatus }: { byStatus?: Record<OrderStatus, number> }) {
  const { t } = useI18n();
  const f = useFormat();
  return (
    <Card>
      <CardHeader title={t("overview.pipelineTitle")} />
      <div className="grid grid-cols-2 gap-2 p-5 pt-4">
        {PIPELINE.map((s) => {
          const Icon = ORDER_STATUS_ICON[s];
          return (
            <Link key={s} to={`/orders?status=${s}`} className="rounded-xl border border-line p-3 transition-colors hover:border-line-strong hover:bg-subtle">
              <div className="flex items-center gap-2 text-xs text-ink-3">
                <Icon className="size-3.5" />
                <span className="truncate">{label(t, "status", s)}</span>
              </div>
              <p className="mt-1.5 text-xl font-semibold tracking-tight text-ink">{byStatus ? f.number(byStatus[s]) : "—"}</p>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}

function Attention() {
  const { t } = useI18n();
  const counts = useOrderCounts();
  const riderCounts = useRiderCounts();
  const tickets = useTickets({ priority: "urgent" });
  const stores = useStores({ status: "pending" });
  const urgent = tickets.data?.filter((x) => x.status === "open" || x.status === "in-progress").length ?? 0;
  const items = [
    { n: counts.data?.["finding-rider"] ?? 0, key: "overview.attentionFinding", icon: Clock, to: "/orders?status=finding-rider", tone: "text-warning bg-warning-soft" },
    { n: urgent, key: "overview.attentionTickets", icon: LifeBuoy, to: "/support?priority=urgent", tone: "text-danger bg-danger-soft" },
    { n: stores.data?.length ?? 0, key: "overview.attentionStores", icon: StoreIcon, to: "/stores?status=pending", tone: "text-info bg-info-soft" },
    { n: riderCounts.data?.["pending-docs"] ?? 0, key: "overview.attentionDocs", icon: FileClock, to: "/riders?status=pending-docs", tone: "text-brand bg-brand-soft" },
  ].filter((i) => i.n > 0);
  return (
    <Card className="flex-1">
      <CardHeader title={t("overview.attentionTitle")} icon={<AlertTriangle />} />
      <div className="p-3">
        {items.length === 0 ? (
          <p className="flex items-center gap-2 px-2 py-6 text-[13px] text-ink-3">
            <CheckCircle2 className="size-4 text-success" />
            {t("overview.attentionClear")}
          </p>
        ) : (
          <ul>
            {items.map((i) => {
              const Icon = i.icon;
              return (
                <li key={i.key}>
                  <Link to={i.to} className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-subtle">
                    <span className={cn("grid size-8 place-items-center rounded-lg", i.tone)}>
                      <Icon className="size-4" />
                    </span>
                    <span className="flex-1 text-[13px] font-medium text-ink-2 group-hover:text-ink">{t(i.key, { n: i.n })}</span>
                    <ArrowRight className="size-4 text-ink-3 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}

function RecentOrders({ className }: { className?: string }) {
  const { t } = useI18n();
  const f = useFormat();
  const navigate = useNavigate();
  const { data, isLoading } = useOrders({ pageSize: 7 });
  const columns: Column<Order>[] = useMemo(
    () => [
      { key: "code", header: t("nav.orders"), cell: (o) => <Code className="text-[13px]">{o.code}</Code> },
      { key: "customer", header: t("nav.customers"), cell: (o) => <span className="block max-w-40 truncate text-ink">{o.customerName}</span>, showFrom: "md" },
      { key: "service", header: t("common.service"), cell: (o) => <ServiceTag service={o.service} />, showFrom: "lg" },
      { key: "status", header: t("common.status"), cell: (o) => <OrderStatusBadge status={o.status} size="sm" /> },
      { key: "total", header: t("common.total"), align: "end", cell: (o) => <span className="tabular font-medium text-ink">{f.money(o.total)}</span> },
    ],
    [t, f],
  );
  return (
    <Card className={className}>
      <CardHeader
        title={t("overview.recentOrdersTitle")}
        actions={
          <ButtonLink to="/orders" size="sm" variant="ghost" iconEnd={<ArrowRight className="rtl:rotate-180" />}>
            {t("common.viewAll")}
          </ButtonLink>
        }
      />
      <DataTable className="mt-4" columns={columns} rows={data?.items} rowKey={(o) => o.id} loading={isLoading} skeletonRows={6} onRowClick={(o) => navigate(`/orders/${o.id}`)} />
    </Card>
  );
}

function TopRiders() {
  const { t } = useI18n();
  const f = useFormat();
  const { data, isLoading } = useRiders({ sort: "deliveries", pageSize: 6 });
  return (
    <Card>
      <CardHeader
        title={t("overview.topRidersTitle")}
        subtitle={t("overview.topRidersSubtitle")}
        actions={
          <ButtonLink to="/riders" size="sm" variant="ghost" iconEnd={<ArrowRight className="rtl:rotate-180" />}>
            {t("common.viewAll")}
          </ButtonLink>
        }
      />
      <ul className="p-3">
        {isLoading && Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="m-2 h-11" />)}
        {data?.items.map((r, i) => (
          <li key={r.id}>
            <Link to={`/riders/${r.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-subtle">
              <span className="tabular w-4 text-center text-xs font-semibold text-ink-3">{i + 1}</span>
              <Avatar name={r.name} initials={r.initials} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-ink">{r.name}</p>
                <p className="text-xs text-ink-3">
                  ★ {f.number(r.rating, 2)} · {label(t, "vehicle", r.vehicle)}
                </p>
              </div>
              <div className="text-end">
                <p className="tabular text-[13px] font-semibold text-ink">{f.number(r.deliveries)}</p>
                <p className="text-[11px] text-ink-3">{t("common.deliveries")}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
