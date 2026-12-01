import { Flower2, Pill, Shirt, ShoppingBasket, Smartphone, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { StoreCategory } from "@/api/types";

/** Store categories in display order (filters, legends). */
export const STORE_CATEGORIES: StoreCategory[] = ["restaurant", "grocery", "pharmacy", "retail", "electronics", "flowers"];

/** Icon per category — the icon carries identity, so every tile can share one neutral tint. */
export const CATEGORY_ICON: Record<StoreCategory, LucideIcon> = {
  restaurant: UtensilsCrossed,
  grocery: ShoppingBasket,
  pharmacy: Pill,
  retail: Shirt,
  electronics: Smartphone,
  flowers: Flower2,
};
