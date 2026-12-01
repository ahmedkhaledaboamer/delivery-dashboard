import { ArrowRight, Bike, Package, Star } from "lucide-react";
import { OrderStatusBadge, ServiceTag } from "@/components/badges";
import { riderTarget, zoneName } from "@/components/orders/utils";
import { Avatar, Card, Code, EmptyState, ErrorState, SearchInput, SegmentedControl, Select, Skeleton, StatusDot } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label, RIDER_STATUS_TONE, VEHICLE_ICON } from "@/lib/labels";
import { ORDER_FILTERS, RIDER_FILTERS, sameSel, selKey, type FleetOrder, type FleetRider, type OrderFilter, type RiderFilter, type Selection } from "./fleet";

export type PanelTab = "orders" | "riders";

/** Start-side panel of the live map: Orders | Riders tabs, search, status filter and a clickable list. */
export function FleetPanel({
  className,
  tab,
  onTab,
  orders,
  riders,
  totalOrders,
  totalRiders,
  ordersById,
  orderQ,
  onOrderQ,
  orderStatus,
  onOrderStatus,
  riderQ,
  onRiderQ,
  riderStatus,
  onRiderStatus,
  selected,
  onPick,
  registerItem,
  loading,
  error,
  onRetry,
}: {
  className?: string;
  tab: PanelTab;
  onTab: (t: PanelTab) => void;
  orders: FleetOrder[];
  riders: FleetRider[];
  totalOrders: number;
  totalRiders: number;
  ordersById: Map<string, FleetOrder>;
  orderQ: string;
  onOrderQ: (v: string) => void;
  orderStatus: OrderFilter;
  onOrderStatus: (v: OrderFilter) => void;
  riderQ: string;
  onRiderQ: (v: string) => void;
  riderStatus: RiderFilter;
  onRiderStatus: (v: RiderFilter) => void;
  selected: Selection | null;
  onPick: (s: Selection) => void;
  registerItem: (key: string, el: HTMLElement | null) => void;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}) {
  const { t, lang } = useI18n();
  const f = useFormat();
  const isOrders = tab === "orders";
  const shown = isOrders ? orders.length : riders.length;
  const total = isOrders ? totalOrders : totalRiders;

  return (
    <Card className={cn("flex min-h-0 flex-col overflow-hidden", className)}>
      <div className="flex flex-col gap-3 border-b border-line p-3">
        <SegmentedControl<PanelTab>
          className="flex w-full [&>button]:flex-1 [&>button]:justify-center"
          value={tab}
          onChange={onTab}
          ariaLabel={t("map.panelLabel")}
          options={[
            { value: "orders", label: t("map.tabOrders"), icon: <Package />, count: totalOrders },
            { value: "riders", label: t("map.tabRiders"), icon: <Bike />, count: totalRiders },
          ]}
        />
        <div className="flex gap-2">
          {isOrders ? (
            <>
              <SearchInput className="flex-1" value={orderQ} onChange={onOrderQ} placeholder={t("map.searchOrders")} />
              <Select
                aria-label={t("common.status")}
                className="w-[44%] max-w-44 shrink-0"
                value={orderStatus}
                onChange={(e) => onOrderStatus(e.target.value as OrderFilter)}
                options={ORDER_FILTERS.map((s) => ({ value: s, label: s === "all" ? t("map.allStatuses") : label(t, "status", s) }))}
              />
            </>
          ) : (
            <>
              <SearchInput className="flex-1" value={riderQ} onChange={onRiderQ} placeholder={t("map.searchRiders")} />
              <Select
                aria-label={t("common.status")}
                className="w-[44%] max-w-44 shrink-0"
                value={riderStatus}
                onChange={(e) => onRiderStatus(e.target.value as RiderFilter)}
                options={RIDER_FILTERS.map((s) => ({ value: s, label: s === "all" ? t("map.allStatuses") : label(t, "rider", s) }))}
              />
            </>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto lg:max-h-none">
        {error ? (
          <ErrorState onRetry={onRetry} />
        ) : loading ? (
          <div className="flex flex-col gap-2 p-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : shown === 0 ? (
          <EmptyState
            className="py-12"
            icon={isOrders ? <Package /> : <Bike />}
            title={total === 0 ? (isOrders ? t("map.noOrdersTitle") : t("map.noRidersTitle")) : t("common.noResults")}
            body={total === 0 ? (isOrders ? t("map.noOrdersBody") : t("map.noRidersBody")) : t("common.noResultsBody")}
          />
        ) : (
          <ul className="flex flex-col gap-0.5 p-2" aria-label={isOrders ? t("map.tabOrders") : t("map.tabRiders")}>
            {isOrders
              ? orders.map((o) => {
                  const sel: Selection = { kind: "order", id: o.id };
                  const active = sameSel(selected, sel);
                  const last = o.dropoffs[o.dropoffs.length - 1] ?? o.pickup;
                  return (
                    <li key={o.id}>
                      <button
                        ref={(el) => {
                          registerItem(selKey(sel), el);
                          return () => registerItem(selKey(sel), null);
                        }}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onPick(sel)}
                        className={cn(
                          "flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-start transition-colors",
                          active ? "bg-brand-soft/70 ring-1 ring-brand/25 ring-inset" : "hover:bg-subtle",
                        )}
                      >
                        <ServiceTag service={o.service} iconOnly className="mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <Code className="text-[13px] font-semibold">{o.code}</Code>
                            <OrderStatusBadge status={o.status} size="sm" />
                          </div>
                          <p className="mt-1 flex items-center gap-1 text-xs text-ink-2">
                            <span className="truncate">{zoneName(o.pickup.zoneId, lang)}</span>
                            <ArrowRight className="size-3 shrink-0 text-ink-3 rtl:rotate-180" aria-hidden />
                            <span className="truncate">{zoneName(last.zoneId, lang)}</span>
                            {o.dropoffs.length > 1 && <span className="shrink-0 text-ink-3">+{o.dropoffs.length - 1}</span>}
                          </p>
                          <p className="mt-0.5 flex items-center justify-between gap-2 text-xs text-ink-3">
                            {o.riderName ? <span className="truncate">{o.riderName}</span> : <span className="truncate font-medium text-warning">{t("map.waitingForRider")}</span>}
                            <span className="shrink-0">{f.relative(o.createdAt)}</span>
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })
              : riders.map((r) => {
                  const sel: Selection = { kind: "rider", id: r.id };
                  const active = sameSel(selected, sel);
                  const o = r.currentOrderId ? ordersById.get(r.currentOrderId) : undefined;
                  const VIcon = VEHICLE_ICON[r.vehicle];
                  return (
                    <li key={r.id}>
                      <button
                        ref={(el) => {
                          registerItem(selKey(sel), el);
                          return () => registerItem(selKey(sel), null);
                        }}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onPick(sel)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-start transition-colors",
                          active ? "bg-brand-soft/70 ring-1 ring-brand/25 ring-inset" : "hover:bg-subtle",
                        )}
                      >
                        <span className="relative shrink-0">
                          <Avatar name={r.name} initials={r.initials} />
                          <StatusDot tone={RIDER_STATUS_TONE[r.status]} className="absolute -end-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-surface [&>span]:size-3" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[13px] font-medium text-ink">{r.name}</span>
                            <span className="inline-flex shrink-0 items-center gap-0.5 text-xs text-ink-3">
                              <Star className="size-3 fill-warning text-warning" aria-hidden />
                              <span className="tabular">{f.number(r.rating, 1)}</span>
                            </span>
                          </div>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-3">
                            <span className={cn("font-medium", r.status === "busy" ? "text-brand-ink" : "text-success")}>{label(t, "rider", r.status)}</span>
                            <span aria-hidden>·</span>
                            <VIcon className="size-3.5 shrink-0" aria-hidden />
                            <span className="truncate">{label(t, "vehicle", r.vehicle)}</span>
                          </p>
                          {o && (
                            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-3">
                              <Code className="text-xs text-ink-2">{o.code}</Code>
                              <ArrowRight className="size-3 shrink-0 rtl:rotate-180" aria-hidden />
                              <span className="truncate">{zoneName(riderTarget(o).zoneId, lang)}</span>
                            </p>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
          </ul>
        )}
      </div>

      {!loading && !error && (
        <div className="border-t border-line px-4 py-2.5 text-xs text-ink-3" aria-live="polite">
          {t("map.showingCount", { shown: f.number(shown), total: f.number(total) })}
        </div>
      )}
    </Card>
  );
}
