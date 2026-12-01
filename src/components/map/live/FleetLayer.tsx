import { Fragment, type ReactNode } from "react";
import { Link } from "react-router";
import type { Marker as LeafletMarker } from "leaflet";
import { ArrowRight, Clock, Star } from "lucide-react";
import { Marker, Polyline, Popup } from "react-leaflet";
import { OrderStatusBadge, RiderStatusBadge, ServiceTag } from "@/components/badges";
import { riderTarget, zoneName } from "@/components/orders/utils";
import { Avatar, Code } from "@/components/ui";
import { buttonClasses } from "@/components/ui/variants";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";
import { riderIcon, SERVICE_STROKE, stopIcon, STROKE } from "../markers";
import { sameSel, selKey, type FleetOrder, type FleetRider, type Selection } from "./fleet";

/**
 * Everything drawn on the live map: order pins (pickup + drop-offs), riders, and a dashed line from each
 * busy rider to where they're heading. The selected order also shows its full route.
 */
export function FleetLayer({
  orders,
  riders,
  ordersById,
  selected,
  onSelect,
  onPopupClose,
  registerMarker,
}: {
  orders: FleetOrder[];
  riders: FleetRider[];
  /** All active orders (not just the filtered ones) — riders need their current order. */
  ordersById: Map<string, FleetOrder>;
  selected: Selection | null;
  onSelect: (s: Selection) => void;
  onPopupClose: (s: Selection) => void;
  registerMarker: (key: string, m: LeafletMarker | null) => void;
}) {
  const { t } = useI18n();
  const selectedOrder = selected?.kind === "order" ? ordersById.get(selected.id) : undefined;

  return (
    <>
      {/* Rider → target lines (under the pins) */}
      {riders.map((r) => {
        const o = r.currentOrderId ? ordersById.get(r.currentOrderId) : undefined;
        if (r.status !== "busy" || !o) return null;
        const target = riderTarget(o);
        const hot = sameSel(selected, { kind: "rider", id: r.id }) || selectedOrder?.id === o.id;
        return (
          <Polyline
            key={`line-${r.id}-${o.service}`}
            positions={[
              [r.lat, r.lng],
              [target.lat, target.lng],
            ]}
            pathOptions={{ className: SERVICE_STROKE[o.service], weight: hot ? 4 : 2.5, opacity: hot ? 1 : 0.7, dashArray: "2 7", lineCap: "round" }}
            interactive={false}
          />
        );
      })}

      {/* Full route for the selected order */}
      {selectedOrder && (
        <>
          <Polyline
            key={`casing-${selectedOrder.id}`}
            positions={[selectedOrder.pickup, ...selectedOrder.dropoffs].map((s) => [s.lat, s.lng] as [number, number])}
            pathOptions={{ className: STROKE.casing, weight: 8, opacity: 1, lineCap: "round", lineJoin: "round" }}
            interactive={false}
          />
          <Polyline
            key={`route-${selectedOrder.id}-${selectedOrder.service}`}
            positions={[selectedOrder.pickup, ...selectedOrder.dropoffs].map((s) => [s.lat, s.lng] as [number, number])}
            pathOptions={{ className: SERVICE_STROKE[selectedOrder.service], weight: 4, opacity: 1, lineCap: "round", lineJoin: "round" }}
            interactive={false}
          />
        </>
      )}

      {orders.map((o) => {
        const sel: Selection = { kind: "order", id: o.id };
        const isSel = sameSel(selected, sel);
        const multi = o.dropoffs.length > 1;
        const handlers = { click: () => onSelect(sel), popupclose: () => onPopupClose(sel) };
        const popup = (
          <Popup minWidth={240} maxWidth={280} autoPanPadding={[24, 72]}>
            <OrderPopup order={o} />
          </Popup>
        );
        return (
          <Fragment key={o.id}>
            <Marker
              ref={(m) => {
                registerMarker(selKey(sel), m);
                return () => registerMarker(selKey(sel), null);
              }}
              position={[o.pickup.lat, o.pickup.lng]}
              icon={stopIcon({ kind: "pickup", service: o.service, selected: isSel })}
              title={`${o.code} · ${t("orders.pickup")}`}
              zIndexOffset={isSel ? 900 : 0}
              eventHandlers={handlers}
            >
              {popup}
            </Marker>
            {o.dropoffs.map((d, i) => (
              <Marker
                key={i}
                ref={(m) => {
                  registerMarker(`${selKey(sel)}:${i}`, m);
                  return () => registerMarker(`${selKey(sel)}:${i}`, null);
                }}
                position={[d.lat, d.lng]}
                icon={stopIcon({ kind: "dropoff", service: o.service, label: multi ? String(i + 1) : undefined, selected: isSel })}
                title={`${o.code} · ${multi ? t("orders.dropoffN", { n: i + 1 }) : t("orders.dropoff")}`}
                zIndexOffset={isSel ? 900 : 0}
                eventHandlers={handlers}
              >
                {popup}
              </Marker>
            ))}
          </Fragment>
        );
      })}

      {riders.map((r) => {
        const sel: Selection = { kind: "rider", id: r.id };
        const isSel = sameSel(selected, sel);
        return (
          <Marker
            key={r.id}
            ref={(m) => {
              registerMarker(selKey(sel), m);
              return () => registerMarker(selKey(sel), null);
            }}
            position={[r.lat, r.lng]}
            icon={riderIcon({ initials: r.initials, status: r.status, vehicle: r.vehicle, selected: isSel })}
            title={r.name}
            zIndexOffset={isSel ? 1000 : 400}
            eventHandlers={{ click: () => onSelect(sel), popupclose: () => onPopupClose(sel) }}
          >
            <Popup minWidth={240} maxWidth={280} autoPanPadding={[24, 72]}>
              <RiderPopup rider={r} order={r.currentOrderId ? ordersById.get(r.currentOrderId) : undefined} />
            </Popup>
          </Marker>
        );
      })}
    </>
  );
}

/** Links inside Leaflet popups need `!` colors: Leaflet styles `.leaflet-container a`. */
function PopupLink({ to, primary, children }: { to: string; primary?: boolean; children: ReactNode }) {
  return (
    <Link
      to={to}
      className={cn(
        buttonClasses(primary ? "primary" : "secondary", "xs", "flex-1"),
        primary ? "text-white! hover:text-white!" : "text-ink! hover:text-ink!",
      )}
    >
      {children}
      {primary && <ArrowRight className="rtl:rotate-180" />}
    </Link>
  );
}

function OrderPopup({ order }: { order: FleetOrder }) {
  const { t, lang, dir } = useI18n();
  const f = useFormat();
  const last = order.dropoffs[order.dropoffs.length - 1] ?? order.pickup;
  return (
    <div dir={dir} className="flex flex-col gap-3 text-start">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <ServiceTag service={order.service} iconOnly />
          <Code className="text-[13px] font-semibold">{order.code}</Code>
        </div>
        <OrderStatusBadge status={order.status} size="sm" />
      </div>
      <div className="text-[13px] text-ink">
        <span>{zoneName(order.pickup.zoneId, lang)}</span>
        <ArrowRight className="mx-1.5 inline size-3.5 text-ink-3 rtl:rotate-180" aria-hidden />
        <span>{zoneName(last.zoneId, lang)}</span>
        {order.dropoffs.length > 1 && <span className="ms-1.5 text-xs text-ink-3">{t("orders.moreStops", { n: order.dropoffs.length - 1 })}</span>}
      </div>
      <div className="flex flex-col gap-1.5 text-xs text-ink-3">
        <span className="flex items-center gap-2">
          {order.riderName ? (
            <>
              <Avatar name={order.riderName} size="xs" />
              <span className="truncate text-ink-2">{order.riderName}</span>
            </>
          ) : (
            <span className="font-medium text-warning">{t("map.waitingForRider")}</span>
          )}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-3.5" aria-hidden />
          {t("map.placedEta", { time: f.relative(order.createdAt), from: order.etaMinutes[0], to: order.etaMinutes[1] })}
        </span>
      </div>
      <div className="flex gap-2">
        <PopupLink to={`/orders/${order.id}`} primary>
          {t("orders.openOrder")}
        </PopupLink>
      </div>
    </div>
  );
}

function RiderPopup({ rider, order }: { rider: FleetRider; order?: FleetOrder }) {
  const { t, lang, dir } = useI18n();
  const f = useFormat();
  const target = order ? riderTarget(order) : undefined;
  return (
    <div dir={dir} className="flex flex-col gap-3 text-start">
      <div className="flex items-center gap-3">
        <Avatar name={rider.name} initials={rider.initials} size="md" />
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-ink">{rider.name}</div>
          <div className="mt-1 flex items-center gap-2 text-xs text-ink-3">
            <RiderStatusBadge status={rider.status} size="sm" />
            <span className="inline-flex items-center gap-0.5">
              <Star className="size-3 fill-warning text-warning" aria-hidden />
              <span className="tabular">{f.number(rider.rating, 1)}</span>
            </span>
          </div>
        </div>
      </div>
      <div className="rounded-lg bg-subtle px-2.5 py-2 text-xs text-ink-2">
        {order && target ? (
          <>
            <span className="text-ink-3">{t("map.delivering")} </span>
            <Code className="text-xs font-semibold">{order.code}</Code>
            <div className="mt-0.5 text-ink-3">
              {t(order.status === "picked-up" ? "map.headingToDropoff" : "map.headingToPickup", { zone: zoneName(target.zoneId, lang) })}
            </div>
          </>
        ) : (
          <span>
            {t("map.availableFor")} · {label(t, "vehicle", rider.vehicle)}
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <PopupLink to={`/riders/${rider.id}`} primary={!order}>
          {t("map.viewRider")}
        </PopupLink>
        {order && (
          <PopupLink to={`/orders/${order.id}`} primary>
            {t("orders.openOrder")}
          </PopupLink>
        )}
      </div>
    </div>
  );
}
