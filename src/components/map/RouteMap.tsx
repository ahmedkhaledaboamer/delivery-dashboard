import { Marker, Polyline, Popup } from "react-leaflet";
import type { LiveFleet, Order } from "@/api/types";
import { useI18n } from "@/i18n/context";
import { label } from "@/lib/labels";
import { riderTarget, zoneName } from "@/components/orders/utils";
import { BaseMap, FitBounds } from "./BaseMap";
import { riderIcon, SERVICE_STROKE, stopIcon, STROKE } from "./markers";

type FleetRider = LiveFleet["riders"][number];

/**
 * One order's route: pickup → drop-off(s) in the service color, plus the assigned rider (live position)
 * with a dashed line to where they're heading.
 */
export function RouteMap({
  order,
  rider,
  className,
}: {
  order: Pick<Order, "id" | "service" | "status" | "pickup" | "dropoffs">;
  rider?: FleetRider;
  className?: string;
}) {
  const { t, lang, dir } = useI18n();
  const stops = [order.pickup, ...order.dropoffs];
  const route = stops.map((s) => [s.lat, s.lng] as [number, number]);
  const target = riderTarget(order);
  const multi = order.dropoffs.length > 1;
  const fitPoints = rider ? [...route, [rider.lat, rider.lng] as [number, number]] : route;

  return (
    <BaseMap className={className} scrollWheelZoom={false} label={t("orders.routeMapLabel")}>
      <FitBounds points={fitPoints} fitKey={`${order.id}|${rider ? "r" : ""}`} padding={56} />
      <Polyline positions={route} pathOptions={{ className: STROKE.casing, weight: 8, opacity: 1, lineCap: "round", lineJoin: "round" }} interactive={false} />
      <Polyline positions={route} pathOptions={{ className: SERVICE_STROKE[order.service], weight: 4, opacity: 0.95, lineCap: "round", lineJoin: "round" }} interactive={false} />
      {rider && (
        <Polyline
          positions={[[rider.lat, rider.lng], [target.lat, target.lng]]}
          pathOptions={{ className: STROKE.brand, weight: 3, opacity: 0.9, dashArray: "2 8", lineCap: "round" }}
          interactive={false}
        />
      )}

      <Marker position={[order.pickup.lat, order.pickup.lng]} icon={stopIcon({ kind: "pickup", service: order.service })} title={t("orders.pickup")}>
        <Popup minWidth={200}>
          <StopPopup dir={dir} title={t("orders.pickup")} zone={zoneName(order.pickup.zoneId, lang)} address={order.pickup.address} contact={order.pickup.contactName} />
        </Popup>
      </Marker>
      {order.dropoffs.map((d, i) => (
        <Marker
          key={i}
          position={[d.lat, d.lng]}
          icon={stopIcon({ kind: "dropoff", service: order.service, label: multi ? String(i + 1) : undefined })}
          title={multi ? t("orders.dropoffN", { n: i + 1 }) : t("orders.dropoff")}
        >
          <Popup minWidth={200}>
            <StopPopup dir={dir} title={multi ? t("orders.dropoffN", { n: i + 1 }) : t("orders.dropoff")} zone={zoneName(d.zoneId, lang)} address={d.address} contact={d.contactName} />
          </Popup>
        </Marker>
      ))}
      {rider && (
        <Marker position={[rider.lat, rider.lng]} icon={riderIcon({ initials: rider.initials, status: rider.status, vehicle: rider.vehicle })} title={rider.name} zIndexOffset={500}>
          <Popup minWidth={180}>
            <div dir={dir} className="text-start">
              <div className="text-[13px] font-semibold text-ink">{rider.name}</div>
              <div className="mt-0.5 text-xs text-ink-3">
                {label(t, "rider", rider.status)} · {label(t, "vehicle", rider.vehicle)}
              </div>
            </div>
          </Popup>
        </Marker>
      )}
    </BaseMap>
  );
}

function StopPopup({ dir, title, zone, address, contact }: { dir: "ltr" | "rtl"; title: string; zone: string; address: string; contact: string }) {
  return (
    <div dir={dir} className="text-start">
      <div className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">
        {title} · {zone}
      </div>
      <div className="mt-1 text-[13px] font-medium text-ink">{address}</div>
      <div className="mt-0.5 text-xs text-ink-3">{contact}</div>
    </div>
  );
}
