/**
 * Order helpers shared by the orders list, the quick-view drawer, the details page and the live map.
 */
import { Banknote, CreditCard, Wallet, type LucideIcon } from "lucide-react";
import { zoneById } from "@/api/mock";
import type { Lang, Order, OrderStatus, PaymentMethod } from "@/api/types";
import type { TFunction } from "@/i18n/context";

export const PAYMENT_METHOD_ICON: Record<PaymentMethod, LucideIcon> = { card: CreditCard, cash: Banknote, wallet: Wallet };

/** Localized zone (area) name for a stop. */
export const zoneName = (zoneId: string, lang: Lang) => zoneById(zoneId).name[lang];

/** Statuses where the order can still change hands / be cancelled. */
export const CANCELLABLE: OrderStatus[] = ["scheduled", "finding-rider", "rider-assigned", "picked-up"];
export const ASSIGNABLE: OrderStatus[] = ["scheduled", "finding-rider", "rider-assigned"];
export const LIVE_STATUSES: OrderStatus[] = ["finding-rider", "rider-assigned", "picked-up"];

/** 0..1 progress through the delivery, for meters. */
export const orderProgress = (status: OrderStatus) =>
  ({ scheduled: 0.05, "finding-rider": 0.15, "rider-assigned": 0.42, "picked-up": 0.75, delivered: 1, cancelled: 1 })[status];

/** The stop a busy rider is heading to. */
export const riderTarget = (o: Pick<Order, "status" | "pickup" | "dropoffs">) => (o.status === "picked-up" ? (o.dropoffs[0] ?? o.pickup) : o.pickup);

/**
 * Cancellation reasons. The English text is what the backend stores (and what the sample data uses);
 * the key gives the translated label (`orders.reason.<key>`).
 */
export const CANCEL_REASONS = [
  { key: "customer", value: "Customer changed their mind" },
  { key: "noRider", value: "Took too long to find a rider" },
  { key: "unreachable", value: "Rider couldn't reach the sender" },
  { key: "address", value: "Wrong address" },
  { key: "storeClosed", value: "Store closed" },
  { key: "duplicate", value: "Duplicate order" },
] as const;

export const cancelReasonLabel = (t: TFunction, reason: string) => {
  const known = CANCEL_REASONS.find((r) => r.value === reason);
  return known ? t(`orders.reason.${known.key}`) : reason;
};

/**
 * Wrap a code / amount / name interpolated into a translated sentence in a Unicode bidi isolate,
 * so "#APX-10428" or "AED 71.00" keep their shape inside Arabic text.
 */
export const isolate = (s: string) => `\u2068${s}\u2069`;
