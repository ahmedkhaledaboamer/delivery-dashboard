/**
 * Enum → label / tone / icon / color, in one place so every badge and chart agrees.
 * Labels come from the "enums" translation namespace.
 */
import {
  Ban,
  Bike,
  CalendarClock,
  Car,
  CheckCircle2,
  CircleDot,
  Clock,
  Loader2,
  PackageCheck,
  Search,
  ShoppingBag,
  Store,
  Truck,
  Send,
  PackageOpen,
  type LucideIcon,
} from "lucide-react";
import type { TFunction } from "@/i18n/context";
import type { OrderStatus, RiderStatus, ServiceType, Vehicle } from "@/api/types";

export type Tone = "neutral" | "brand" | "info" | "success" | "warning" | "danger";

/** Translate an enum value: label(t, "status", "picked-up") → "In transit". */
export const label = (t: TFunction, group: string, value: string) => t(`enums.${group}.${value}`);

// Order status — status colors always come with an icon + label (never color alone).
export const ORDER_STATUS_TONE: Record<OrderStatus, Tone> = {
  scheduled: "neutral",
  "finding-rider": "warning",
  "rider-assigned": "info",
  "picked-up": "brand",
  delivered: "success",
  cancelled: "danger",
};
export const ORDER_STATUS_ICON: Record<OrderStatus, LucideIcon> = {
  scheduled: CalendarClock,
  "finding-rider": Search,
  "rider-assigned": Bike,
  "picked-up": Truck,
  delivered: PackageCheck,
  cancelled: Ban,
};

/**
 * Services are categorical (identity, not status): fixed chart slots, validated for color-blind
 * separation in light and dark mode. Never reorder.
 */
export const SERVICES: ServiceType[] = ["send", "receive", "shopping", "store"];
export const SERVICE_COLOR: Record<ServiceType, string> = {
  send: "var(--series-1)",
  receive: "var(--series-2)",
  shopping: "var(--series-3)",
  store: "var(--series-4)",
};
export const SERVICE_ICON: Record<ServiceType, LucideIcon> = {
  send: Send,
  receive: PackageOpen,
  shopping: ShoppingBag,
  store: Store,
};

export const VEHICLE_ICON: Record<Vehicle, LucideIcon> = { motorcycle: Bike, car: Car };

export const RIDER_STATUS_TONE: Record<RiderStatus, Tone> = {
  online: "success",
  busy: "brand",
  offline: "neutral",
  suspended: "danger",
};
export const RIDER_STATUS_ICON: Record<RiderStatus, LucideIcon> = {
  online: CircleDot,
  busy: Loader2,
  offline: Clock,
  suspended: Ban,
};

export const GENERIC_ICON = { done: CheckCircle2 };

/** Tone classes shared by Badge, status dots and icon tiles. */
export const TONE_CLASSES: Record<Tone, { badge: string; dot: string; tile: string; text: string }> = {
  neutral: { badge: "bg-subtle text-ink-2 ring-line", dot: "bg-ink-3", tile: "bg-subtle text-ink-2", text: "text-ink-2" },
  brand: { badge: "bg-brand-soft text-brand-ink ring-brand/15", dot: "bg-brand", tile: "bg-brand-soft text-brand", text: "text-brand-ink" },
  info: { badge: "bg-info-soft text-info ring-info/15", dot: "bg-info", tile: "bg-info-soft text-info", text: "text-info" },
  success: { badge: "bg-success-soft text-success ring-success/15", dot: "bg-success", tile: "bg-success-soft text-success", text: "text-success" },
  warning: { badge: "bg-warning-soft text-warning ring-warning/20", dot: "bg-warning", tile: "bg-warning-soft text-warning", text: "text-warning" },
  danger: { badge: "bg-danger-soft text-danger ring-danger/15", dot: "bg-danger", tile: "bg-danger-soft text-danger", text: "text-danger" },
};
