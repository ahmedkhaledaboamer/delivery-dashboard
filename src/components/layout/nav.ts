import { Bike, LayoutDashboard, LifeBuoy, MapPinned, Package, Settings, Store, TicketPercent, Users, Wallet, type LucideIcon } from "lucide-react";

export type NavItem = { to: string; labelKey: string; icon: LucideIcon; badge?: "activeOrders" | "openTickets"; end?: boolean };
export type NavSection = { titleKey: string; items: NavItem[] };

export const NAV: NavSection[] = [
  {
    titleKey: "nav.sectionMain",
    items: [
      { to: "/", labelKey: "nav.overview", icon: LayoutDashboard, end: true },
      { to: "/orders", labelKey: "nav.orders", icon: Package, badge: "activeOrders" },
      { to: "/live", labelKey: "nav.liveMap", icon: MapPinned },
    ],
  },
  {
    titleKey: "nav.sectionOperations",
    items: [
      { to: "/riders", labelKey: "nav.riders", icon: Bike },
      { to: "/customers", labelKey: "nav.customers", icon: Users },
      { to: "/stores", labelKey: "nav.stores", icon: Store },
      { to: "/support", labelKey: "nav.support", icon: LifeBuoy, badge: "openTickets" },
    ],
  },
  {
    titleKey: "nav.sectionBusiness",
    items: [
      { to: "/finance", labelKey: "nav.finance", icon: Wallet },
      { to: "/promotions", labelKey: "nav.promotions", icon: TicketPercent },
    ],
  },
  {
    titleKey: "nav.sectionSystem",
    items: [{ to: "/settings", labelKey: "nav.settings", icon: Settings }],
  },
];

export const ALL_NAV_ITEMS = NAV.flatMap((s) => s.items);
