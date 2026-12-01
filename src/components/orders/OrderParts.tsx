import type { ReactNode } from "react";
import { Ban, Bike, ClipboardList, MapPin, Package, PackageCheck, StickyNote, type LucideIcon } from "lucide-react";
import type { Order, TimelineKey } from "@/api/types";
import { PaymentStatusBadge } from "@/components/badges";
import { Code } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label, SERVICE_COLOR } from "@/lib/labels";
import { PAYMENT_METHOD_ICON, zoneName } from "./utils";

const STEP_ICON: Record<TimelineKey, LucideIcon> = { created: ClipboardList, assigned: Bike, "picked-up": Package, delivered: PackageCheck, cancelled: Ban };

type StepState = "done" | "current" | "upcoming" | "skipped" | "cancelled";

/** Vertical order timeline: done steps filled, the current step pulses, upcoming ones are dashed. */
export function OrderTimeline({
  order,
  compact,
  className,
}: {
  order: Pick<Order, "timeline" | "status" | "createdAt" | "etaMinutes" | "scheduledFor">;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const f = useFormat();
  const finished = order.status === "delivered" || order.status === "cancelled";
  const currentIndex = finished || order.status === "scheduled" ? -1 : order.timeline.findIndex((s) => !s.at);
  const expectedBy = new Date(Date.parse(order.createdAt) + order.etaMinutes[1] * 60_000);

  const states: StepState[] = order.timeline.map((s, i) =>
    s.key === "cancelled" && s.at ? "cancelled" : s.at ? "done" : i === currentIndex ? "current" : finished ? "skipped" : "upcoming",
  );

  const note = (i: number): string | null => {
    const step = order.timeline[i];
    const state = states[i];
    if (state === "done" || state === "cancelled") {
      const prev = order.timeline.slice(0, i).reverse().find((s) => s.at);
      if (!prev?.at || !step.at) return null;
      const mins = (Date.parse(step.at) - Date.parse(prev.at)) / 60_000;
      return mins >= 1 ? t("orders.timelineAfter", { d: f.minutes(mins) }) : null;
    }
    if (state === "current") return t(`orders.timelineNow.${order.status}`);
    if (state === "skipped") return t("orders.timelineSkipped");
    if (order.status === "scheduled" && step.key === "assigned" && order.scheduledFor) return t("orders.timelineScheduledFor", { time: f.dateTime(order.scheduledFor) });
    if (step.key === "delivered" && !finished && order.status !== "scheduled") return t("orders.timelineExpected", { time: f.time(expectedBy) });
    return null;
  };

  return (
    <ol className={cn("relative", className)}>
      {order.timeline.map((step, i) => {
        const state = states[i];
        const Icon = STEP_ICON[step.key];
        const last = i === order.timeline.length - 1;
        const nextState = states[i + 1];
        const sub = note(i);
        return (
          <li key={step.key} className={cn("relative flex gap-3", !last && (compact ? "pb-4" : "pb-6"))}>
            {!last && (
              <span
                aria-hidden
                className={cn(
                  "absolute bottom-0 w-0.5 rounded-full",
                  compact ? "start-[13px] top-7" : "start-[15px] top-8",
                  nextState === "done" ? "bg-brand" : nextState === "cancelled" ? "bg-danger/40" : "bg-line",
                )}
              />
            )}
            <span
              className={cn(
                "relative grid shrink-0 place-items-center rounded-full",
                compact ? "size-7 [&_svg]:size-3.5" : "size-8 [&_svg]:size-4",
                state === "done" && (step.key === "delivered" ? "bg-success text-white dark:text-canvas" : "bg-brand text-white"),
                state === "current" && "bg-brand-soft text-brand ring-4 ring-brand/10",
                state === "upcoming" && "border border-dashed border-line-strong bg-surface text-ink-3",
                state === "skipped" && "bg-subtle text-ink-3/70",
                state === "cancelled" && "bg-danger-soft text-danger ring-1 ring-danger/20",
              )}
            >
              <Icon aria-hidden />
              {state === "current" && (
                <span className="absolute -end-0.5 -top-0.5 flex size-2.5">
                  <span className="absolute inset-0 animate-pulse-ring rounded-full bg-brand" />
                  <span className="relative size-2.5 rounded-full bg-brand ring-2 ring-surface" />
                </span>
              )}
            </span>
            <div className={cn("min-w-0 flex-1", compact ? "pt-0.5" : "pt-1")}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <span className={cn("text-[13px] font-medium", state === "upcoming" || state === "skipped" ? "text-ink-3" : state === "cancelled" ? "text-danger" : "text-ink")}>
                  {label(t, "timeline", step.key)}
                </span>
                {step.at && (
                  <time dateTime={step.at} className="tabular text-xs text-ink-3">
                    {f.dateTime(step.at)}
                  </time>
                )}
              </div>
              {sub && <p className={cn("mt-0.5 text-xs", state === "current" ? "font-medium text-brand" : "text-ink-3")}>{sub}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Pickup → drop-off list with addresses, contacts and notes. */
export function RouteStops({ order, showContacts = true, className }: { order: Pick<Order, "pickup" | "dropoffs" | "service">; showContacts?: boolean; className?: string }) {
  const { t, lang } = useI18n();
  const color = SERVICE_COLOR[order.service];
  const multi = order.dropoffs.length > 1;
  const stops = [{ kind: "pickup" as const, stop: order.pickup, n: 0 }, ...order.dropoffs.map((stop, i) => ({ kind: "dropoff" as const, stop, n: i + 1 }))];
  return (
    <ol className={cn("relative", className)}>
      {stops.map(({ kind, stop, n }, i) => (
        <li key={`${kind}${n}`} className={cn("relative flex gap-3", i < stops.length - 1 && "pb-5")}>
          {i < stops.length - 1 && <span aria-hidden className="absolute start-[11px] top-7 bottom-1 border-s-2 border-dashed border-line-strong" />}
          <span
            className="relative mt-0.5 grid size-6 shrink-0 place-items-center rounded-full [&_svg]:size-3.5"
            style={kind === "pickup" ? { background: `color-mix(in oklab, ${color} 16%, transparent)`, color } : { background: color, color: "white" }}
          >
            {kind === "pickup" ? <Package aria-hidden /> : <MapPin aria-hidden />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-ink-3">
              <span className="font-medium text-ink-2">{kind === "pickup" ? t("orders.pickup") : multi ? t("orders.dropoffN", { n }) : t("orders.dropoff")}</span>
              <span className="mx-1.5">·</span>
              {zoneName(stop.zoneId, lang)}
            </p>
            <p className="mt-0.5 text-[13px] font-medium text-ink">{stop.address}</p>
            {showContacts && (
              <p className="mt-0.5 text-xs text-ink-3">
                {stop.contactName} ·{" "}
                <span dir="ltr" className="tabular">
                  {stop.contactPhone}
                </span>
              </p>
            )}
            {stop.notes && (
              <p className="mt-2 inline-flex items-start gap-1.5 rounded-lg bg-warning-soft px-2 py-1 text-xs text-ink-2">
                <StickyNote className="mt-px size-3.5 shrink-0 text-warning" aria-hidden />
                {stop.notes}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Fee / discount / tip / total, then method, payment status and transaction id. */
export function PaymentSummary({ order, className }: { order: Order; className?: string }) {
  const { t } = useI18n();
  const f = useFormat();
  const MethodIcon = PAYMENT_METHOD_ICON[order.paymentMethod];
  return (
    <div className={className}>
      <dl className="text-sm">
        <Line label={t("orders.deliveryFee")} value={f.money(order.fee, 2)} />
        {order.discount > 0 && (
          <Line
            label={
              <span className="inline-flex flex-wrap items-center gap-1.5">
                {t("orders.promoDiscount")}
                {order.promoCode && <Code className="rounded-md bg-success-soft px-1.5 py-px text-[11px] text-success">{order.promoCode}</Code>}
              </span>
            }
            value={<span className="text-success" dir="ltr">−{f.money(order.discount, 2)}</span>}
          />
        )}
        <Line label={t("orders.tip")} value={order.tip > 0 ? f.money(order.tip, 2) : "—"} />
        <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-line pt-3">
          <dt className="font-semibold text-ink">{t("common.total")}</dt>
          <dd className="tabular text-lg font-semibold tracking-tight text-ink">{f.money(order.total, 2)}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-col gap-2.5 rounded-xl bg-subtle/70 p-3 text-[13px]">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-ink-2">
            <MethodIcon className="size-4 text-ink-3" aria-hidden />
            {label(t, "method", order.paymentMethod)}
          </span>
          <PaymentStatusBadge status={order.paymentStatus} size="sm" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-ink-3">{t("orders.transactionId")}</span>
          <Code className="text-xs text-ink-2">{order.transactionId}</Code>
        </div>
      </div>
    </div>
  );
}

function Line({ label: l, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className="text-ink-3">{l}</dt>
      <dd className="tabular font-medium text-ink">{value}</dd>
    </div>
  );
}
