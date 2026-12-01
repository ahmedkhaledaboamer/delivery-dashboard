import { useState, type ReactNode } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  CalendarClock,
  CheckCircle2,
  Copy,
  MapPinned,
  PackageCheck,
  PackageX,
  Search,
  Star,
  Store as StoreIcon,
  Truck,
  User,
  UserPlus,
  UserRoundCog,
  XCircle,
  Zap,
} from "lucide-react";
import { useAdvanceOrder, useCustomer, useLiveFleet, useOrder, useRider, useStore } from "@/api/hooks";
import type { Order } from "@/api/types";
import { OrderStatusBadge, RiderStatusBadge, ServiceTag, TierBadge } from "@/components/badges";
import { RouteMap } from "@/components/map/RouteMap";
import { AssignRiderModal, CancelOrderDialog } from "@/components/orders/OrderDialogs";
import { OrderTimeline, PaymentSummary, RouteStops } from "@/components/orders/OrderParts";
import { ASSIGNABLE, CANCELLABLE, cancelReasonLabel, isolate, LIVE_STATUSES } from "@/components/orders/utils";
import { Badge, Button, ButtonLink, Card, CardBody, CardHeader, Code, DetailRow, EmptyState, ErrorState, IconButton, PageHeader, Person, Skeleton } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label, VEHICLE_ICON } from "@/lib/labels";

export default function OrderDetailsPage() {
  const { id } = useParams();
  const { t } = useI18n();
  const query = useOrder(id);

  if (query.isLoading) return <DetailsSkeleton />;
  if (query.isError || !query.data) {
    const notFound = !query.data && (!query.error || /not found/i.test(query.error.message));
    return (
      <div className="flex flex-col gap-6">
        <PageHeader className="mb-0" back={{ to: "/orders", label: t("orders.backToOrders") }} title={t("orders.title")} />
        <Card>
          {notFound ? (
            <EmptyState
              icon={<PackageX />}
              title={t("orders.notFoundTitle")}
              body={t("orders.notFoundBody")}
              action={
                <ButtonLink to="/orders" variant="secondary" icon={<ArrowLeft className="rtl:rotate-180" />}>
                  {t("orders.backToOrders")}
                </ButtonLink>
              }
            />
          ) : (
            <ErrorState onRetry={() => query.refetch()} />
          )}
        </Card>
      </div>
    );
  }
  return <OrderDetails order={query.data} />;
}

function OrderDetails({ order }: { order: Order }) {
  const { t } = useI18n();
  const f = useFormat();
  const advance = useAdvanceOrder();
  const [assignOpen, setAssignOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const live = LIVE_STATUSES.includes(order.status);
  const canAssign = ASSIGNABLE.includes(order.status);
  const canCancel = CANCELLABLE.includes(order.status);
  const next = order.status === "rider-assigned" ? "pickedUp" : order.status === "picked-up" ? "delivered" : null;

  const fleet = useLiveFleet(live && !!order.riderId);
  // The fleet cache outlives the query being disabled, so only trust it while the order is live.
  const liveRider = live ? fleet.data?.riders.find((r) => r.id === order.riderId) : undefined;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(order.code);
      toast.success(t("orders.codeCopied", { code: isolate(order.code) }));
    } catch {
      toast.error(t("common.errorTitle"));
    }
  };

  const doAdvance = () =>
    advance.mutate(order.id, {
      onSuccess: (o) => toast.success(t(o.status === "delivered" ? "orders.toastDelivered" : "orders.toastPickedUp", { code: isolate(o.code) })),
      onError: () => toast.error(t("common.errorTitle")),
    });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        className="mb-0"
        back={{ to: "/orders", label: t("orders.backToOrders") }}
        title={<Code>{order.code}</Code>}
        badge={<OrderStatusBadge status={order.status} />}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{t("orders.placedOn", { time: f.fullDateTime(order.createdAt) })}</span>
            <span aria-hidden>·</span>
            <ServiceTag service={order.service} />
          </span>
        }
        actions={
          <>
            <IconButton label={t("orders.copyCode")} variant="secondary" size="icon" onClick={copyCode}>
              <Copy />
            </IconButton>
            {canCancel && (
              <Button variant="danger-soft" icon={<XCircle />} onClick={() => setCancelOpen(true)}>
                {t("orders.cancelOrder")}
              </Button>
            )}
            {canAssign && (
              <Button variant="secondary" icon={order.riderId ? <UserRoundCog /> : <UserPlus />} onClick={() => setAssignOpen(true)}>
                {order.riderId ? t("orders.reassignRider") : t("orders.assignRider")}
              </Button>
            )}
            {next && (
              <Button icon={next === "delivered" ? <PackageCheck /> : <Truck />} onClick={doAdvance} loading={advance.isPending}>
                {next === "delivered" ? t("orders.markDelivered") : t("orders.markPickedUp")}
              </Button>
            )}
          </>
        }
      />

      <StatusBanner order={order} onAssign={() => setAssignOpen(true)} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Main column */}
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-2">
          <Card className="overflow-hidden">
            <CardHeader
              title={t("orders.route")}
              subtitle={t("orders.routeSubtitle", { km: f.km(order.distanceKm), n: order.dropoffs.length + 1 })}
              icon={<MapPinned />}
              actions={
                live ? (
                  <ButtonLink to={`/live?order=${order.id}`} size="sm" variant="soft" icon={<MapPinned />}>
                    {t("orders.trackLive")}
                  </ButtonLink>
                ) : undefined
              }
            />
            <div className="relative mx-5 mt-4 overflow-hidden rounded-xl border border-line">
              <RouteMap order={order} rider={liveRider} className="h-72 sm:h-80" />
              {liveRider && (
                <span className="pointer-events-none absolute start-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-[11px] font-medium text-ink-2 shadow-card backdrop-blur">
                  <span className="relative flex size-1.5">
                    <span className="absolute inset-0 animate-pulse-ring rounded-full bg-success" />
                    <span className="relative size-1.5 rounded-full bg-success" />
                  </span>
                  {t("orders.liveRiderLocation")}
                </span>
              )}
            </div>
            <CardBody>
              <RouteStops order={order} />
            </CardBody>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader title={t("orders.timeline")} />
              <CardBody className="pt-5">
                <OrderTimeline order={order} />
              </CardBody>
            </Card>

            <Card>
              <CardHeader title={t("orders.deliveryDetails")} />
              <CardBody className="pt-2">
                <DeliveryDetails order={order} />
              </CardBody>
            </Card>
          </div>

          {order.status === "delivered" && <RatingCard order={order} />}
        </div>

        {/* Side column */}
        <div className="grid min-w-0 grid-cols-1 content-start gap-4 md:grid-cols-2 xl:grid-cols-1">
          <CustomerCard order={order} />
          <RiderCard order={order} canAssign={canAssign} onAssign={() => setAssignOpen(true)} />
          {order.storeId && <StoreCard storeId={order.storeId} />}
          <Card>
            <CardHeader title={t("orders.payment")} />
            <CardBody className="pt-3">
              <PaymentSummary order={order} />
            </CardBody>
          </Card>
        </div>
      </div>

      <AssignRiderModal order={order} open={assignOpen} onClose={() => setAssignOpen(false)} />
      {canCancel && <CancelOrderDialog order={order} open={cancelOpen} onClose={() => setCancelOpen(false)} />}
    </div>
  );
}

// ---------- pieces ----------

function StatusBanner({ order, onAssign }: { order: Order; onAssign: () => void }) {
  const { t } = useI18n();
  const f = useFormat();
  let tone: "warning" | "info" | "danger" | "success";
  let icon: ReactNode;
  let title: ReactNode;
  let body: ReactNode = null;
  let action: ReactNode = null;

  if (order.status === "finding-rider") {
    tone = "warning";
    icon = <Search />;
    title = t("orders.bannerFindingTitle");
    body = t("orders.bannerFindingBody", { time: f.relative(order.createdAt) });
    action = (
      <Button size="sm" icon={<UserPlus />} onClick={onAssign}>
        {t("orders.assignRider")}
      </Button>
    );
  } else if (order.status === "scheduled") {
    tone = "info";
    icon = <CalendarClock />;
    title = order.scheduledFor ? t("orders.scheduledFor", { time: f.fullDateTime(order.scheduledFor) }) : label(t, "status", "scheduled");
    body = t("orders.bannerScheduledBody");
  } else if (order.status === "cancelled") {
    tone = "danger";
    icon = <Ban />;
    const at = order.timeline.find((s) => s.key === "cancelled")?.at;
    title = at ? t("orders.bannerCancelledAt", { time: f.dateTime(at) }) : label(t, "status", "cancelled");
    body = order.cancelReason ? t("orders.bannerCancelReason", { reason: cancelReasonLabel(t, order.cancelReason) }) : null;
  } else if (order.status === "delivered") {
    tone = "success";
    icon = <CheckCircle2 />;
    title = order.deliveredAt ? t("orders.bannerDeliveredAt", { time: f.dateTime(order.deliveredAt) }) : label(t, "status", "delivered");
    if (order.durationMinutes != null) {
      const onTime = order.durationMinutes <= order.etaMinutes[1];
      body = t(onTime ? "orders.bannerDeliveredOnTime" : "orders.bannerDeliveredLate", {
        d: f.minutes(order.durationMinutes),
        from: order.etaMinutes[0],
        to: order.etaMinutes[1],
      });
    }
  } else {
    return null;
  }

  const toneClass = {
    warning: "border-warning/25 bg-warning-soft [&_.banner-icon]:text-warning",
    info: "border-info/20 bg-info-soft [&_.banner-icon]:text-info",
    danger: "border-danger/20 bg-danger-soft [&_.banner-icon]:text-danger",
    success: "border-success/20 bg-success-soft [&_.banner-icon]:text-success",
  }[tone];

  return (
    <div role="status" className={cn("flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3", toneClass)}>
      <span className="banner-icon grid size-9 shrink-0 place-items-center rounded-xl bg-surface/70 [&_svg]:size-[18px]">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{title}</p>
        {body && <p className="mt-0.5 text-[13px] text-ink-2">{body}</p>}
      </div>
      {action}
    </div>
  );
}

function DeliveryDetails({ order }: { order: Order }) {
  const { t } = useI18n();
  const f = useFormat();
  const VIcon = VEHICLE_ICON[order.vehicle];
  const notes = order.dropoffs.map((d) => d.notes).filter(Boolean);
  return (
    <dl className="divide-y divide-line">
      <DetailRow label={t("common.service")}>
        <ServiceTag service={order.service} />
      </DetailRow>
      <DetailRow label={t("orders.vehicle")}>
        <span className="inline-flex items-center gap-1.5">
          <VIcon className="size-4 text-ink-3" aria-hidden />
          {label(t, "vehicle", order.vehicle)}
        </span>
      </DetailRow>
      <DetailRow label={t("orders.speed")}>
        {order.speed === "express" ? (
          <Badge tone="brand" icon={Zap} size="sm">
            {label(t, "speed", "express")}
          </Badge>
        ) : (
          label(t, "speed", "standard")
        )}
      </DetailRow>
      <DetailRow label={t("orders.packageSize")}>{label(t, "size", order.packageSize)}</DetailRow>
      <DetailRow label={t("orders.contents")}>{order.contents}</DetailRow>
      <DetailRow label={t("orders.distance")}>
        <span className="tabular">{f.km(order.distanceKm)}</span>
      </DetailRow>
      <DetailRow label={t("orders.eta")}>
        <span className="tabular">{t("orders.etaRange", { from: order.etaMinutes[0], to: order.etaMinutes[1] })}</span>
      </DetailRow>
      {order.scheduledFor && <DetailRow label={t("orders.scheduledTime")}>{f.dateTime(order.scheduledFor)}</DetailRow>}
      {order.durationMinutes != null && <DetailRow label={t("orders.deliveredIn")}>{f.minutes(order.durationMinutes)}</DetailRow>}
      <DetailRow label={t("orders.dropoffNotes")}>
        {notes.length ? <span className="font-normal text-ink-2">{notes.join(" · ")}</span> : <span className="font-normal text-ink-3">—</span>}
      </DetailRow>
    </dl>
  );
}

function RatingCard({ order }: { order: Order }) {
  const { t } = useI18n();
  const f = useFormat();
  return (
    <Card>
      <CardHeader title={t("orders.customerRating")} icon={<Star />} />
      <CardBody className="pt-4">
        {order.rating ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="text-3xl font-semibold tracking-tight text-ink">{f.number(order.rating, 1)}</span>
              <div className="flex gap-0.5" role="img" aria-label={t("orders.ratingOutOf", { n: order.rating })}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className={cn("size-5", i < (order.rating ?? 0) ? "fill-warning text-warning" : "text-line-strong")} aria-hidden />
                ))}
              </div>
            </div>
            {order.ratingComment ? (
              <blockquote dir="auto" className="flex-1 rounded-xl bg-subtle px-4 py-3 text-start text-sm text-ink-2 sm:ms-4">“{order.ratingComment}”</blockquote>
            ) : (
              <p className="text-[13px] text-ink-3 sm:ms-4">{t("orders.noComment")}</p>
            )}
          </div>
        ) : (
          <p className="text-[13px] text-ink-3">{t("orders.notRated")}</p>
        )}
      </CardBody>
    </Card>
  );
}

function CardLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <ButtonLink to={to} size="xs" variant="ghost" iconEnd={<ArrowRight className="rtl:rotate-180" />}>
      {children}
    </ButtonLink>
  );
}

function CustomerCard({ order }: { order: Order }) {
  const { t } = useI18n();
  const f = useFormat();
  const customer = useCustomer(order.customerId);
  const c = customer.data;
  return (
    <Card>
      <CardHeader title={t("orders.customer")} icon={<User />} actions={<CardLink to={`/customers?customer=${order.customerId}`}>{t("orders.viewProfile")}</CardLink>} />
      <CardBody className="pt-4">
        <Person name={order.customerName} initials={c?.initials} size="md" sub={c ? <TierBadge tier={c.tier} size="sm" /> : undefined} />
        {customer.isLoading ? (
          <div className="mt-4 flex flex-col gap-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : c ? (
          <dl className="mt-3 divide-y divide-line">
            <DetailRow label={t("common.phone")}>
              <span dir="ltr" className="tabular">
                {c.phone}
              </span>
            </DetailRow>
            <DetailRow label={t("common.email")}>
              <span className="block truncate" dir="ltr">
                {c.email}
              </span>
            </DetailRow>
            <DetailRow label={t("common.orders")}>
              <span className="tabular">{f.number(c.ordersCount)}</span>
            </DetailRow>
            <DetailRow label={t("orders.totalSpent")}>
              <span className="tabular">{f.money(c.totalSpent)}</span>
            </DetailRow>
          </dl>
        ) : null}
      </CardBody>
    </Card>
  );
}

function RiderCard({ order, canAssign, onAssign }: { order: Order; canAssign: boolean; onAssign: () => void }) {
  const { t } = useI18n();
  const f = useFormat();
  const rider = useRider(order.riderId);
  const r = rider.data;

  if (!order.riderId) {
    return (
      <Card>
        <CardHeader title={t("orders.rider")} icon={<UserPlus />} />
        <CardBody className="pt-4">
          <div className="flex flex-col items-center rounded-xl border border-dashed border-line-strong px-4 py-6 text-center">
            <span className="grid size-10 place-items-center rounded-full bg-subtle text-ink-3">
              {order.status === "finding-rider" ? <AlertTriangle className="size-5 text-warning" /> : <User className="size-5" />}
            </span>
            <p className="mt-3 text-sm font-medium text-ink">{t("orders.noRiderYet")}</p>
            <p className="mt-0.5 text-xs text-ink-3">{canAssign ? t("orders.noRiderBody") : t("orders.noRiderClosed")}</p>
            {canAssign && (
              <Button size="sm" className="mt-4" icon={<UserPlus />} onClick={onAssign}>
                {t("orders.assignRider")}
              </Button>
            )}
          </div>
        </CardBody>
      </Card>
    );
  }

  const VIcon = r ? VEHICLE_ICON[r.vehicle] : null;
  return (
    <Card>
      <CardHeader title={t("orders.rider")} icon={<User />} actions={<CardLink to={`/riders/${order.riderId}`}>{t("orders.viewProfile")}</CardLink>} />
      <CardBody className="pt-4">
        <Person name={order.riderName ?? ""} initials={r?.initials} size="md" sub={r ? <RiderStatusBadge status={r.status} size="sm" /> : undefined} />
        {rider.isLoading ? (
          <div className="mt-4 flex flex-col gap-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : r ? (
          <dl className="mt-3 divide-y divide-line">
            <DetailRow label={t("orders.vehicle")}>
              <span className="inline-flex items-center gap-1.5">
                {VIcon && <VIcon className="size-4 text-ink-3" aria-hidden />}
                {label(t, "vehicle", r.vehicle)} · <Code className="font-medium">{r.plate}</Code>
              </span>
            </DetailRow>
            <DetailRow label={t("common.rating")}>
              <span className="inline-flex items-center gap-1">
                <Star className="size-3.5 fill-warning text-warning" aria-hidden />
                <span className="tabular">{f.number(r.rating, 2)}</span>
                <span className="font-normal text-ink-3">({f.number(r.ratingCount)})</span>
              </span>
            </DetailRow>
            <DetailRow label={t("common.phone")}>
              <span dir="ltr" className="tabular">
                {r.phone}
              </span>
            </DetailRow>
          </dl>
        ) : null}
      </CardBody>
    </Card>
  );
}

function StoreCard({ storeId }: { storeId: string }) {
  const { t } = useI18n();
  const store = useStore(storeId);
  const s = store.data;
  return (
    <Card>
      <CardHeader title={t("orders.store")} icon={<StoreIcon />} actions={<CardLink to={`/stores?store=${storeId}`}>{t("orders.viewStore")}</CardLink>} />
      <CardBody className="pt-4">
        {store.isLoading || !s ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-full" />
          </div>
        ) : (
          <>
            <p className="text-sm font-semibold text-ink">{s.name}</p>
            <p className="mt-0.5 text-xs text-ink-3">{label(t, "category", s.category)}</p>
            <dl className="mt-3 divide-y divide-line">
              <DetailRow label={t("common.address")}>
                <span className="font-normal text-ink-2">{s.address}</span>
              </DetailRow>
              <DetailRow label={t("common.phone")}>
                <span dir="ltr" className="tabular">
                  {s.phone}
                </span>
              </DetailRow>
            </dl>
          </>
        )}
      </CardBody>
    </Card>
  );
}

function DetailsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy>
      <div>
        <Skeleton className="h-4 w-28" />
        <div className="mt-3 flex items-center gap-3">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="mt-2 h-4 w-64" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          <Skeleton className="h-[440px] rounded-2xl" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Skeleton className="h-72 rounded-2xl" />
            <Skeleton className="h-72 rounded-2xl" />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
