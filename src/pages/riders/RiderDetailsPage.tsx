import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  Banknote,
  BadgeCheck,
  CalendarDays,
  CarFront,
  CheckCheck,
  FileClock,
  FileText,
  FileX,
  IdCard,
  MapPin,
  Package,
  Phone,
  RotateCcw,
  ShieldCheck,
  Star,
  Timer,
  UserX,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useOrder, useOrders, useReviewRiderDocuments, useRider, useSetRiderStatus } from "@/api/hooks";
import { zoneById } from "@/api/mock";
import type { DocumentStatus, Order, Rider } from "@/api/types";
import { DocumentsBadge, OrderStatusBadge, RiderStatusBadge, ServiceTag } from "@/components/badges";
import { ChartFrame, MiniTable } from "@/components/charts/ChartFrame";
import { ColumnChart } from "@/components/charts/TrendChart";
import { VehiclePlate } from "@/components/riders/parts";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  buttonClasses,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Code,
  ConfirmDialog,
  DataTable,
  DetailRow,
  EmptyState,
  ErrorState,
  Pagination,
  Skeleton,
  StatCard,
  type Column,
} from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import type { Tone } from "@/lib/labels";

type Action = "suspend" | "reactivate" | "approve" | "reject";
type RiderDetails = Rider & { last7: { day: string; deliveries: number; earnings: number }[] };

export default function RiderDetailsPage() {
  const { id } = useParams();
  const { t } = useI18n();
  const rider = useRider(id);

  if (rider.isPending) return <ProfileSkeleton />;
  if (rider.isError) {
    const notFound = rider.error instanceof Error && /not found/i.test(rider.error.message);
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Card>
          {notFound ? (
            <EmptyState
              icon={<UserX />}
              title={t("riders.notFoundTitle")}
              body={t("riders.notFoundBody")}
              action={
                <ButtonLink to="/riders" size="sm" icon={<ArrowLeft className="rtl:rotate-180" />}>
                  {t("riders.backToRiders")}
                </ButtonLink>
              }
            />
          ) : (
            <ErrorState onRetry={() => rider.refetch()} />
          )}
        </Card>
      </div>
    );
  }
  return <RiderProfile r={rider.data} />;
}

function BackLink() {
  const { t } = useI18n();
  return (
    <Link to="/riders" className="inline-flex w-fit items-center gap-1.5 text-[13px] font-medium text-ink-3 transition-colors hover:text-ink">
      <ArrowLeft className="size-4 rtl:rotate-180" />
      {t("riders.backToRiders")}
    </Link>
  );
}

function RiderProfile({ r }: { r: RiderDetails }) {
  const { t, lang } = useI18n();
  const f = useFormat();
  const setStatus = useSetRiderStatus();
  const review = useReviewRiderDocuments();
  const [action, setAction] = useState<Action | null>(null);
  const busy = setStatus.isPending || review.isPending;

  const confirm = () => {
    if (!action) return;
    const done = (key: string) => () => {
      toast.success(t(key, { name: r.name }));
      setAction(null);
    };
    const onError = () => toast.error(t("riders.toastError"));
    if (action === "suspend") setStatus.mutate({ id: r.id, status: "suspended" }, { onSuccess: done("riders.toastSuspended"), onError });
    if (action === "reactivate") setStatus.mutate({ id: r.id, status: "offline" }, { onSuccess: done("riders.toastReactivated"), onError });
    if (action === "approve") review.mutate({ id: r.id, approve: true }, { onSuccess: done("riders.toastApproved"), onError });
    if (action === "reject") review.mutate({ id: r.id, approve: false }, { onSuccess: done("riders.toastRejected"), onError });
  };

  const dialog = action
    ? {
        suspend: { title: t("riders.suspendTitle", { name: r.name }), body: t("riders.suspendBody"), cta: t("riders.suspend"), danger: true },
        reactivate: { title: t("riders.reactivateTitle", { name: r.name }), body: t("riders.reactivateBody"), cta: t("riders.reactivate"), danger: false },
        approve: { title: t("riders.approveTitle", { name: r.name }), body: t("riders.approveBody"), cta: t("riders.approveDocs"), danger: false },
        reject: { title: t("riders.rejectTitle", { name: r.name }), body: t("riders.rejectBody"), cta: t("riders.rejectDocs"), danger: true },
      }[action]
    : null;

  const weekDeliveries = r.last7.reduce((s, d) => s + d.deliveries, 0);
  const weekEarnings = r.last7.reduce((s, d) => s + d.earnings, 0);
  const banner =
    r.status === "suspended"
      ? { tone: "danger" as const, icon: Ban, text: t("riders.bannerSuspended") }
      : r.documents === "pending"
        ? { tone: "warning" as const, icon: FileClock, text: t("riders.bannerDocsPending") }
        : r.documents === "rejected"
          ? { tone: "danger" as const, icon: FileX, text: t("riders.bannerDocsRejected") }
          : null;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-3">
        <BackLink />
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={r.name} initials={r.initials} size="xl" className="size-16 text-xl sm:size-20 sm:text-2xl" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">{r.name}</h1>
                <div className="flex flex-wrap items-center gap-1.5">
                  <RiderStatusBadge status={r.status} />
                  <DocumentsBadge status={r.documents} />
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-ink-3">
                <VehiclePlate vehicle={r.vehicle} plate={r.plate} showType />
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4" aria-hidden />
                  {zoneById(r.zoneId).name[lang]}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-4" aria-hidden />
                  {t("riders.since", { date: f.date(r.joinedAt) })}
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a href={`tel:${r.phone.replace(/\s+/g, "")}`} className={buttonClasses("secondary", "md")}>
              <Phone />
              {t("common.call")}
            </a>
            {r.documents === "pending" && (
              <>
                <Button variant="danger-soft" icon={<FileX />} onClick={() => setAction("reject")}>
                  {t("riders.rejectDocs")}
                </Button>
                <Button icon={<BadgeCheck />} onClick={() => setAction("approve")}>
                  {t("riders.approveDocs")}
                </Button>
              </>
            )}
            {r.status === "suspended" ? (
              <Button variant={r.documents === "pending" ? "secondary" : "primary"} icon={<RotateCcw />} onClick={() => setAction("reactivate")}>
                {t("riders.reactivate")}
              </Button>
            ) : (
              <Button variant="danger-soft" icon={<Ban />} onClick={() => setAction("suspend")}>
                {t("riders.suspend")}
              </Button>
            )}
          </div>
        </div>
      </div>

      {banner && (
        <div
          role="status"
          className={cn(
            "flex items-start gap-3 rounded-2xl px-4 py-3 text-[13px] font-medium ring-1 ring-inset",
            banner.tone === "danger" ? "bg-danger-soft text-danger ring-danger/15" : "bg-warning-soft text-warning ring-warning/20",
          )}
        >
          <banner.icon className="mt-px size-4 shrink-0" aria-hidden />
          <p>{banner.text}</p>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard label={t("riders.kpiDeliveries")} icon={<Package />} value={f.number(r.deliveries)} hint={t("riders.kpiDeliveriesHint")} />
        <StatCard
          label={t("riders.kpiRating")}
          icon={<Star />}
          value={r.ratingCount ? f.number(r.rating, 2) : "—"}
          hint={r.ratingCount ? t("riders.ratingCount", { n: f.number(r.ratingCount) }) : t("riders.noRatings")}
        />
        <StatCard
          label={t("riders.kpiEarningsWeek")}
          icon={<Wallet />}
          value={f.money(r.earningsWeek)}
          hint={t("riders.kpiEarningsToday", { amount: f.money(r.earningsToday) })}
        />
        <StatCard label={t("riders.kpiEarningsMonth")} icon={<Banknote />} value={f.money(r.earningsMonth)} hint={t("riders.kpiEarningsMonthHint")} />
        <StatCard
          label={t("riders.kpiOnTime")}
          icon={<Timer />}
          value={r.deliveries ? f.percent(r.onTimeRate) : "—"}
          hint={r.deliveries ? t("riders.kpiOnTimeHint") : t("riders.noDeliveriesYet")}
        />
        <StatCard
          label={t("riders.kpiAcceptance")}
          icon={<CheckCheck />}
          value={r.deliveries ? f.percent(r.acceptanceRate) : "—"}
          hint={r.deliveries ? t("riders.kpiAcceptanceHint") : t("riders.noDeliveriesYet")}
        />
      </div>

      {/* Last 7 days */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartFrame
          title={t("riders.chartDeliveriesTitle")}
          subtitle={t("riders.chartDeliveriesSubtitle", { n: f.number(weekDeliveries) })}
          chart={
            <ColumnChart
              data={r.last7}
              xKey="day"
              yKey="deliveries"
              label={t("common.deliveries")}
              formatX={(d) => f.weekday(d)}
              formatXTooltip={(d) => f.date(d)}
              formatY={(v) => f.number(v)}
              formatValue={(v) => f.number(v)}
            />
          }
          table={<MiniTable head={[t("riders.day"), t("common.deliveries")]} rows={r.last7.map((d) => [f.date(d.day), f.number(d.deliveries)])} />}
        />
        <ChartFrame
          title={t("riders.chartEarningsTitle")}
          subtitle={t("riders.chartEarningsSubtitle", { amount: f.money(weekEarnings) })}
          chart={
            <ColumnChart
              data={r.last7}
              xKey="day"
              yKey="earnings"
              label={t("riders.earnings")}
              formatX={(d) => f.weekday(d)}
              formatXTooltip={(d) => f.date(d)}
              formatY={(v) => f.compact(v)}
              formatValue={(v) => f.money(v)}
            />
          }
          table={<MiniTable head={[t("riders.day"), t("riders.earnings")]} rows={r.last7.map((d) => [f.date(d.day), f.money(d.earnings)])} />}
        />
      </div>

      {/* Work + profile */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-2">
          {r.status === "busy" && r.currentOrderId && <CurrentDelivery orderId={r.currentOrderId} />}
          <RiderOrders key={r.id} riderId={r.id} />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHeader title={t("riders.profileTitle")} />
            <CardBody className="pt-3">
              <dl className="divide-y divide-line">
                <DetailRow label={t("common.phone")}>
                  <a href={`tel:${r.phone.replace(/\s+/g, "")}`} dir="ltr" className="tabular inline-block hover:text-brand">
                    {r.phone}
                  </a>
                </DetailRow>
                <DetailRow label={t("common.email")}>
                  <a href={`mailto:${r.email}`} dir="ltr" className="inline-block max-w-full truncate align-bottom hover:text-brand">
                    {r.email}
                  </a>
                </DetailRow>
                <DetailRow label={t("riders.homeZone")}>{zoneById(r.zoneId).name[lang]}</DetailRow>
                <DetailRow label={t("common.joined")}>{f.date(r.joinedAt)}</DetailRow>
                <DetailRow label={t("common.lastSeen")}>{f.relative(r.lastSeenAt)}</DetailRow>
                <DetailRow label={t("riders.earningsToday")}>
                  <span className="tabular">{f.money(r.earningsToday)}</span>
                </DetailRow>
                <DetailRow label={t("riders.walletBalance")}>
                  <span className="tabular">{f.money(r.walletBalance)}</span>
                </DetailRow>
              </dl>
            </CardBody>
          </Card>
          <DocumentsCard status={r.documents} onApprove={() => setAction("approve")} onReject={() => setAction("reject")} />
        </div>
      </div>

      <ConfirmDialog
        open={!!dialog}
        onClose={() => !busy && setAction(null)}
        onConfirm={confirm}
        loading={busy}
        danger={dialog?.danger}
        title={dialog?.title}
        description={dialog?.body}
        confirmLabel={dialog?.cta}
      >
        {action === "suspend" && r.status === "busy" ? (
          <p className="rounded-xl bg-warning-soft px-3 py-2.5 text-[13px] text-warning ring-1 ring-warning/20 ring-inset">{t("riders.suspendBusyNote")}</p>
        ) : undefined}
      </ConfirmDialog>
    </div>
  );
}

// ---------- widgets ----------

function CurrentDelivery({ orderId }: { orderId: string }) {
  const { t } = useI18n();
  const f = useFormat();
  const { data: o, isLoading } = useOrder(orderId);
  return (
    <Card className="overflow-hidden">
      <CardHeader
        title={
          <span className="inline-flex items-center gap-2">
            {t("riders.currentTitle")}
            <Badge tone="brand" dot pulse size="sm">
              {t("common.live")}
            </Badge>
          </span>
        }
        subtitle={t("riders.currentSubtitle")}
        actions={
          <ButtonLink to={`/orders/${orderId}`} size="sm" variant="soft" iconEnd={<ArrowRight className="rtl:rotate-180" />}>
            {t("riders.viewOrder")}
          </ButtonLink>
        }
      />
      <CardBody className="pt-4">
        {isLoading || !o ? (
          <Skeleton className="h-28 w-full" />
        ) : (
          <div className="flex flex-col gap-4 rounded-xl border border-line bg-subtle/50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Code className="text-sm">{o.code}</Code>
                <OrderStatusBadge status={o.status} size="sm" />
                <ServiceTag service={o.service} iconOnly />
              </div>
              <ol className="mt-3 flex flex-col gap-2.5">
                <RoutePoint label={t("riders.pickup")} address={o.pickup.address} tone="brand" />
                <RoutePoint label={t("riders.dropoff")} address={o.dropoffs[0]?.address ?? "—"} tone="success" />
              </ol>
            </div>
            <div className="flex shrink-0 items-end justify-between gap-6 border-t border-line pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:ps-4 sm:pt-0">
              <div className="sm:text-end">
                <p className="text-xs text-ink-3">{o.customerName}</p>
                <p className="tabular mt-0.5 text-lg font-semibold tracking-tight text-ink">{f.money(o.total)}</p>
              </div>
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2">
                <Timer className="size-3.5" aria-hidden />
                {t("riders.eta", { from: f.number(o.etaMinutes[0]), to: f.number(o.etaMinutes[1]) })}
              </p>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function RoutePoint({ label, address, tone }: { label: string; address: string; tone: "brand" | "success" }) {
  return (
    <li className="flex min-w-0 items-start gap-2.5">
      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full ring-4", tone === "brand" ? "bg-brand ring-brand-soft" : "bg-success ring-success-soft")} aria-hidden />
      <div className="min-w-0">
        <p className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">{label}</p>
        <p className="truncate text-[13px] text-ink">{address}</p>
      </div>
    </li>
  );
}

const DOCS: { key: string; icon: LucideIcon }[] = [
  { key: "riders.docEmiratesId", icon: IdCard },
  { key: "riders.docLicence", icon: FileText },
  { key: "riders.docRegistration", icon: CarFront },
  { key: "riders.docInsurance", icon: ShieldCheck },
];
const DOC_STATE: Record<DocumentStatus, { tone: Tone; icon: LucideIcon; key: string }> = {
  approved: { tone: "success", icon: BadgeCheck, key: "riders.docVerified" },
  pending: { tone: "warning", icon: FileClock, key: "riders.docInReview" },
  rejected: { tone: "danger", icon: FileX, key: "riders.docRejected" },
};

function DocumentsCard({ status, onApprove, onReject }: { status: DocumentStatus; onApprove: () => void; onReject: () => void }) {
  const { t } = useI18n();
  const state = DOC_STATE[status];
  return (
    <Card>
      <CardHeader title={t("riders.documentsTitle")} subtitle={t("riders.documentsSubtitle")} />
      <ul className="flex flex-col gap-1 p-3 pt-4">
        {DOCS.map((d) => (
          <li key={d.key} className="flex items-center gap-3 rounded-xl px-2 py-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-subtle text-ink-2 ring-1 ring-line ring-inset">
              <d.icon className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">{t(d.key)}</span>
            <Badge tone={state.tone} icon={state.icon} size="sm">
              {t(state.key)}
            </Badge>
          </li>
        ))}
      </ul>
      {status === "pending" && (
        <CardFooter className="justify-end">
          <Button variant="danger-soft" size="sm" onClick={onReject}>
            {t("riders.rejectDocs")}
          </Button>
          <Button size="sm" icon={<BadgeCheck />} onClick={onApprove}>
            {t("riders.approveDocs")}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

const ORDERS_PAGE_SIZE = 8;

function RiderOrders({ riderId }: { riderId: string }) {
  const { t } = useI18n();
  const f = useFormat();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const orders = useOrders({ riderId, page, pageSize: ORDERS_PAGE_SIZE });
  const columns: Column<Order>[] = useMemo(
    () => [
      {
        key: "code",
        header: t("riders.colOrder"),
        cell: (o) => (
          <div className="min-w-0">
            <Code className="text-[13px]">{o.code}</Code>
            <p className="mt-0.5 text-xs whitespace-nowrap text-ink-3">{f.dateTime(o.createdAt)}</p>
          </div>
        ),
      },
      { key: "customer", header: t("riders.colCustomer"), showFrom: "md", cell: (o) => <span className="block max-w-44 truncate text-ink">{o.customerName}</span> },
      { key: "service", header: t("common.service"), showFrom: "lg", cell: (o) => <ServiceTag service={o.service} /> },
      { key: "status", header: t("common.status"), cell: (o) => <OrderStatusBadge status={o.status} size="sm" /> },
      { key: "total", header: t("common.total"), align: "end", cell: (o) => <span className="tabular font-medium whitespace-nowrap text-ink">{f.money(o.total)}</span> },
    ],
    [t, f],
  );
  const data = orders.data;
  return (
    <Card>
      <CardHeader title={t("riders.recentTitle")} subtitle={t("riders.recentSubtitle")} />
      {orders.isError ? (
        <ErrorState onRetry={() => orders.refetch()} />
      ) : (
        <>
          <DataTable
            className="mt-4"
            columns={columns}
            rows={data?.items}
            rowKey={(o) => o.id}
            loading={orders.isLoading}
            stale={orders.isPlaceholderData}
            skeletonRows={ORDERS_PAGE_SIZE}
            onRowClick={(o) => navigate(`/orders/${o.id}`)}
            empty={<EmptyState icon={<Package />} title={t("riders.recentEmpty")} body={t("riders.recentEmptyBody")} />}
          />
          {data && data.total > ORDERS_PAGE_SIZE && (
            <Pagination className="border-t border-line" page={data.page} pageSize={ORDERS_PAGE_SIZE} total={data.total} onPageChange={setPage} />
          )}
        </>
      )}
    </Card>
  );
}

function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-4 w-24" />
      <div className="flex items-center gap-4">
        <Skeleton className="size-16 rounded-full sm:size-20" />
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72 max-w-[60vw]" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-[124px] rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Skeleton className="h-[310px] rounded-2xl" />
        <Skeleton className="h-[310px] rounded-2xl" />
      </div>
    </div>
  );
}
