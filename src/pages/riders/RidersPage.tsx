import { useMemo } from "react";
import { useNavigate } from "react-router";
import { Bike, CircleDot, Download, FileClock, LayoutGrid, Moon, Rows3, Users } from "lucide-react";
import { useRiderCounts, useRiders } from "@/api/hooks";
import { zoneById } from "@/api/mock";
import type { Rider } from "@/api/types";
import { DocumentsBadge, RiderStatusBadge } from "@/components/badges";
import { DebouncedSearch } from "@/components/ui/DebouncedSearch";
import { OnTimeMeter, RatingValue, VehiclePlate } from "@/components/riders/parts";
import { RiderCard } from "@/components/riders/RiderCard";
import { oneOf, pageParam, useListParams } from "@/lib/url-state";
import { Avatar, Button, Card, DataTable, EmptyState, ErrorState, PageHeader, Pagination, SegmentedControl, Select, Skeleton, StatCard, Tabs, type Column } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { downloadCsv } from "@/lib/csv";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";

const STATUSES = ["all", "online", "busy", "offline", "suspended", "pending-docs"] as const;
const VEHICLES = ["all", "motorcycle", "car"] as const;
const SORTS = ["deliveries", "rating", "earningsWeek", "joinedAt"] as const;
const VIEWS = ["table", "cards"] as const;
const DEFAULTS = { status: "all", vehicle: "all", q: "", sort: "deliveries", view: "table" };
const PAGE_SIZE = 12;

type StatusFilter = (typeof STATUSES)[number];

export default function RidersPage() {
  const { t, lang } = useI18n();
  const f = useFormat();
  const navigate = useNavigate();

  // ---- URL state ----
  const [params, update] = useListParams(DEFAULTS);
  const status = oneOf(params.get("status"), STATUSES);
  const vehicle = oneOf(params.get("vehicle"), VEHICLES);
  const sort = oneOf(params.get("sort"), SORTS);
  const view = oneOf(params.get("view"), VIEWS);
  const q = params.get("q") ?? "";
  const page = pageParam(params.get("page"));
  const hasFilters = status !== "all" || vehicle !== "all" || q !== "";

  // ---- data ----
  const filters = { status, vehicle, q: q || undefined, sort, dir: "desc" as const };
  const riders = useRiders({ ...filters, page, pageSize: PAGE_SIZE });
  const counts = useRiderCounts();
  const everyMatch = useRiders({ ...filters, page: 1, pageSize: 1000 }); // for the CSV export
  const c = counts.data;
  const share = (n: number) => t("riders.ofFleet", { pct: f.percent(c?.all ? n / c.all : 0) });

  const statusLabel = (s: StatusFilter) => (s === "all" ? t("common.all") : s === "pending-docs" ? label(t, "docs", "pending") : label(t, "rider", s));

  const columns: Column<Rider>[] = useMemo(
    () => [
      {
        key: "rider",
        header: t("riders.colRider"),
        cell: (r) => (
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={r.name} initials={r.initials} />
            <div className="min-w-0">
              <p className="max-w-40 truncate font-medium text-ink sm:max-w-52">{r.name}</p>
              <p className="truncate text-xs text-ink-3">
                <span dir="ltr" className="tabular">
                  {r.phone}
                </span>
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "status",
        header: t("common.status"),
        cell: (r) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <RiderStatusBadge status={r.status} size="sm" />
            {r.documents !== "approved" && <DocumentsBadge status={r.documents} size="sm" />}
          </div>
        ),
      },
      { key: "vehicle", header: t("riders.colVehicle"), showFrom: "lg", cell: (r) => <VehiclePlate vehicle={r.vehicle} plate={r.plate} /> },
      { key: "rating", header: t("common.rating"), sortable: true, showFrom: "sm", cell: (r) => <RatingValue rating={r.rating} count={r.ratingCount} compact /> },
      {
        key: "deliveries",
        header: t("common.deliveries"),
        align: "end",
        sortable: true,
        showFrom: "md",
        cell: (r) => <span className="tabular font-medium text-ink">{f.number(r.deliveries)}</span>,
      },
      { key: "onTime", header: t("riders.colOnTime"), showFrom: "xl", cell: (r) => (r.deliveries ? <OnTimeMeter value={r.onTimeRate} /> : <span className="text-ink-3">—</span>) },
      {
        key: "earningsWeek",
        header: t("riders.colEarningsWeek"),
        align: "end",
        sortable: true,
        showFrom: "md",
        cell: (r) => <span className="tabular font-medium whitespace-nowrap text-ink">{f.money(r.earningsWeek)}</span>,
      },
      {
        key: "lastSeen",
        header: t("common.lastSeen"),
        showFrom: "lg",
        cell: (r) => <span className="text-[13px] whitespace-nowrap text-ink-3">{f.relative(r.lastSeenAt)}</span>,
      },
    ],
    [t, f],
  );

  const exportCsv = () => {
    const rows = everyMatch.data?.items;
    if (!rows) return;
    downloadCsv(`apex-aora-riders-${status}`, [
      [
        t("riders.csvName"),
        t("common.phone"),
        t("common.email"),
        t("common.status"),
        t("riders.csvDocuments"),
        t("riders.colVehicle"),
        t("riders.csvPlate"),
        t("common.zone"),
        t("common.rating"),
        t("riders.csvRatingCount"),
        t("common.deliveries"),
        t("riders.colOnTime"),
        t("riders.csvAcceptance"),
        t("riders.colEarningsWeek"),
        t("riders.csvEarningsMonth"),
        t("common.joined"),
        t("common.lastSeen"),
      ],
      ...rows.map((r) => [
        r.name,
        r.phone,
        r.email,
        label(t, "rider", r.status),
        label(t, "docs", r.documents),
        label(t, "vehicle", r.vehicle),
        r.plate,
        zoneById(r.zoneId).name[lang],
        r.ratingCount ? r.rating : "",
        r.ratingCount,
        r.deliveries,
        f.percent(r.onTimeRate),
        f.percent(r.acceptanceRate),
        r.earningsWeek,
        r.earningsMonth,
        f.date(r.joinedAt),
        f.dateTime(r.lastSeenAt),
      ]),
    ]);
  };

  const clearFilters = () => update({ status: null, vehicle: null, q: null });
  const empty = (
    <EmptyState
      icon={<Users />}
      title={t("riders.emptyTitle")}
      body={t("riders.emptyBody")}
      action={
        hasFilters ? (
          <Button variant="secondary" size="sm" onClick={clearFilters}>
            {t("common.clearFilters")}
          </Button>
        ) : undefined
      }
    />
  );
  const data = riders.data;
  const pagination = data && data.total > 0 && (
    <Pagination page={data.page} pageSize={PAGE_SIZE} total={data.total} onPageChange={(p) => update({ page: p })} className={view === "table" ? "border-t border-line" : undefined} />
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        className="mb-0"
        title={t("riders.title")}
        subtitle={t("riders.subtitle")}
        actions={
          <Button variant="secondary" icon={<Download />} onClick={exportCsv} disabled={!everyMatch.data?.items.length}>
            {t("common.exportCsv")}
          </Button>
        }
      />

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard loading={!c} label={t("riders.kpiOnline")} icon={<CircleDot />} value={c ? f.number(c.online) : ""} hint={c ? share(c.online) : undefined} />
        <StatCard loading={!c} label={t("riders.kpiBusy")} icon={<Bike />} value={c ? f.number(c.busy) : ""} hint={c ? share(c.busy) : undefined} />
        <StatCard loading={!c} label={t("riders.kpiOffline")} icon={<Moon />} value={c ? f.number(c.offline) : ""} hint={c ? share(c.offline) : undefined} />
        <StatCard
          loading={!c}
          label={t("riders.kpiDocs")}
          icon={<FileClock />}
          value={c ? f.number(c["pending-docs"]) : ""}
          hint={c ? (c["pending-docs"] ? t("riders.kpiDocsHint") : t("riders.kpiDocsClear")) : undefined}
        />
      </div>

      {/* Filters + table */}
      <Card>
        <div className="px-2 sm:px-3">
          <Tabs<StatusFilter>
            value={status}
            onChange={(v) => update({ status: v })}
            options={STATUSES.map((s) => ({ value: s, label: statusLabel(s), count: c?.[s] }))}
          />
        </div>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:px-5">
          <DebouncedSearch className="w-full sm:w-72 lg:w-80" value={q} onChange={(v) => update({ q: v }, { replace: true })} placeholder={t("riders.searchPlaceholder")} />
          <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
            <Select
              aria-label={t("riders.vehicleFilter")}
              className="sm:w-40"
              value={vehicle}
              onChange={(e) => update({ vehicle: e.target.value })}
              options={VEHICLES.map((v) => ({ value: v, label: v === "all" ? t("riders.allVehicles") : label(t, "vehicle", v) }))}
            />
            <Select
              aria-label={t("riders.sortBy")}
              className="sm:w-52"
              value={sort}
              onChange={(e) => update({ sort: e.target.value })}
              options={[
                { value: "deliveries", label: t("riders.sortDeliveries") },
                { value: "rating", label: t("riders.sortRating") },
                { value: "earningsWeek", label: t("riders.sortEarnings") },
                { value: "joinedAt", label: t("riders.sortNewest") },
              ]}
            />
          </div>
          <SegmentedControl
            className="self-start sm:ms-auto sm:self-auto"
            ariaLabel={t("riders.viewLabel")}
            value={view}
            onChange={(v) => update({ view: v }, { keepPage: true, replace: true })}
            options={[
              { value: "table", icon: <Rows3 />, label: <span className="sr-only sm:not-sr-only">{t("riders.viewTable")}</span> },
              { value: "cards", icon: <LayoutGrid />, label: <span className="sr-only sm:not-sr-only">{t("riders.viewCards")}</span> },
            ]}
          />
        </div>

        {view === "table" &&
          (riders.isError ? (
            <ErrorState className="border-t border-line" onRetry={() => riders.refetch()} />
          ) : (
            <>
              <DataTable
                className="border-t border-line"
                columns={columns}
                rows={data?.items}
                rowKey={(r) => r.id}
                loading={riders.isLoading}
                stale={riders.isPlaceholderData}
                skeletonRows={PAGE_SIZE}
                onRowClick={(r) => navigate(`/riders/${r.id}`)}
                sort={{ key: sort, dir: "desc" }}
                onSortChange={(key) => update({ sort: oneOf(key, SORTS) })}
                empty={empty}
              />
              {pagination}
            </>
          ))}
      </Card>

      {/* Cards layout */}
      {view === "cards" &&
        (riders.isError ? (
          <Card>
            <ErrorState onRetry={() => riders.refetch()} />
          </Card>
        ) : riders.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-[232px] rounded-2xl" />
            ))}
          </div>
        ) : data?.items.length === 0 ? (
          <Card>{empty}</Card>
        ) : (
          <>
            <div className={cn("grid grid-cols-1 gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4", riders.isPlaceholderData && "opacity-60")}>
              {data?.items.map((r) => (
                <RiderCard key={r.id} rider={r} />
              ))}
            </div>
            {pagination && <Card>{pagination}</Card>}
          </>
        ))}
    </div>
  );
}
