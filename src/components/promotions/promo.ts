import { Banknote, Percent, Truck, type LucideIcon } from "lucide-react";
import type { Promotion, PromotionAudience, PromotionStatus, PromotionType } from "@/api/types";
import type { TFunction } from "@/i18n/context";
import type { Format } from "@/lib/format";

export const PROMO_TYPES: PromotionType[] = ["percent", "fixed", "free-delivery"];
export const PROMO_STATUSES: PromotionStatus[] = ["active", "scheduled", "paused", "expired"];
export const PROMO_AUDIENCES: PromotionAudience[] = ["all", "new", "gold", "stores"];

export const PROMO_TYPE_ICON: Record<PromotionType, LucideIcon> = {
  percent: Percent,
  fixed: Banknote,
  "free-delivery": Truck,
};

/** "25% off" · "AED 10 off" · "Free delivery". */
export function promoValueText(t: TFunction, f: Format, p: Pick<Promotion, "type" | "value">) {
  if (p.type === "free-delivery") return t("promotions.valueFree");
  if (p.type === "percent") return t("promotions.valuePercent", { n: f.percent(p.value / 100) });
  return t("promotions.valueFixed", { amount: f.money(p.value) });
}

/** Status a paused promotion goes back to, or `null` when it has already ended. */
export function resumeStatus(p: Pick<Promotion, "startsAt" | "endsAt">, now = Date.now()): PromotionStatus | null {
  if (Date.parse(p.endsAt) < now) return null;
  return Date.parse(p.startsAt) > now ? "scheduled" : "active";
}
