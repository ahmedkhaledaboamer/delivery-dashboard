import type { ReactNode } from "react";
import { ArrowRight, Clock, Route, UserX } from "lucide-react";
import type { Order } from "@/api/types";
import { OrderStatusBadge, ServiceTag } from "@/components/badges";
import { Avatar, Button, ButtonLink, Code, Drawer, Meter } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";
import { OrderTimeline, PaymentSummary, RouteStops } from "./OrderParts";
import { cancelReasonLabel, LIVE_STATUSES, orderProgress } from "./utils";

/** Side sheet with an order summary, opened from a row of the orders list. */
export function OrderQuickView({ order, onClose }: { order: Order | null; onClose: () => void }) {
  const { t } = useI18n();
  const f = useFormat();
  return (
    <Drawer
      open={!!order}
      onClose={onClose}
      title={order ? <Code>{order.code}</Code> : ""}
      subtitle={order ? t("orders.placedAgo", { time: f.relative(order.createdAt) }) : undefined}
      footer={
        order && (
          <>
            <Button variant="secondary" onClick={onClose}>
              {t("common.close")}
            </Button>
            <ButtonLink to={`/orders/${order.id}`} variant="primary" iconEnd={<ArrowRight className="rtl:rotate-180" />}>
              {t("orders.openOrder")}
            </ButtonLink>
          </>
        )
      }
    >
      {order && <QuickViewBody order={order} />}
    </Drawer>
  );
}

function QuickViewBody({ order }: { order: Order }) {
  const { t } = useI18n();
  const f = useFormat();
  const live = LIVE_STATUSES.includes(order.status);
  return (
    <div className="divide-y divide-line">
      <section className="px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <OrderStatusBadge status={order.status} />
          <ServiceTag service={order.service} />
        </div>
        {live && (
          <div className="mt-4">
            <Meter value={orderProgress(order.status)} label={label(t, "status", order.status)} />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-3">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" aria-hidden />
                {t("orders.etaWindow", { from: order.etaMinutes[0], to: order.etaMinutes[1] })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Route className="size-3.5" aria-hidden />
                {f.km(order.distanceKm)}
              </span>
            </div>
          </div>
        )}
        {order.status === "scheduled" && order.scheduledFor && (
          <p className="mt-3 text-[13px] text-ink-2">{t("orders.scheduledFor", { time: f.fullDateTime(order.scheduledFor) })}</p>
        )}
        {order.status === "cancelled" && order.cancelReason && <p className="mt-3 rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">{cancelReasonLabel(t, order.cancelReason)}</p>}
      </section>

      <Section title={t("orders.route")}>
        <RouteStops order={order} />
      </Section>

      <section className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-2">
        <PersonBlock title={t("orders.customer")} name={order.customerName} />
        {order.riderName ? (
          <PersonBlock title={t("orders.rider")} name={order.riderName} />
        ) : (
          <div>
            <p className="mb-2 text-xs font-medium text-ink-3">{t("orders.rider")}</p>
            <div className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-full bg-subtle text-ink-3">
                <UserX className="size-4" aria-hidden />
              </span>
              <span className="text-sm text-ink-3">{t("orders.unassigned")}</span>
            </div>
          </div>
        )}
      </section>

      <Section title={t("orders.payment")}>
        <PaymentSummary order={order} />
      </Section>

      <Section title={t("orders.timeline")}>
        <OrderTimeline order={order} compact />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="px-6 py-5">
      <h3 className="mb-4 text-[13px] font-semibold text-ink">{title}</h3>
      {children}
    </section>
  );
}

function PersonBlock({ title, name }: { title: string; name: string }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-xs font-medium text-ink-3">{title}</p>
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={name} />
        <span className="truncate text-sm font-medium text-ink">{name}</span>
      </div>
    </div>
  );
}
