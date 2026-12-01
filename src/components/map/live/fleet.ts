import type { Lang, LiveFleet } from "@/api/types";
import { zoneName } from "@/components/orders/utils";

export type FleetOrder = LiveFleet["orders"][number];
export type FleetRider = LiveFleet["riders"][number];
export type Selection = { kind: "order" | "rider"; id: string };
export type OrderFilter = "all" | "finding-rider" | "rider-assigned" | "picked-up";
export type RiderFilter = "all" | "online" | "busy";

export const ORDER_FILTERS: OrderFilter[] = ["all", "finding-rider", "rider-assigned", "picked-up"];
export const RIDER_FILTERS: RiderFilter[] = ["all", "online", "busy"];

export const selKey = (s: Selection) => `${s.kind}:${s.id}`;
export const sameSel = (a: Selection | null, b: Selection | null) => !!a && !!b && a.kind === b.kind && a.id === b.id;

const has = (q: string, ...fields: (string | undefined)[]) => {
  const needle = q.trim().toLowerCase();
  return !needle || fields.some((f) => f?.toLowerCase().includes(needle));
};

export function filterOrders(orders: FleetOrder[], status: OrderFilter, q: string, lang: Lang) {
  return orders.filter(
    (o) =>
      (status === "all" || o.status === status) &&
      has(q, o.code, o.riderName, o.pickup.address, zoneName(o.pickup.zoneId, lang), ...o.dropoffs.flatMap((d) => [d.address, zoneName(d.zoneId, lang)])),
  );
}

export function filterRiders(riders: FleetRider[], status: RiderFilter, q: string, codeOf: (orderId?: string) => string | undefined) {
  return riders.filter((r) => (status === "all" || r.status === status) && has(q, r.name, codeOf(r.currentOrderId)));
}
