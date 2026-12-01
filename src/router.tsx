import type { ComponentType } from "react";
import { createBrowserRouter } from "react-router";
import { AppShell } from "@/components/layout/AppShell";
import { RouteError, RouteFallback } from "@/pages/RouteStates";

/** Each page is its own chunk, loaded on first visit. */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default });

export const router = createBrowserRouter([
  { path: "/login", lazy: page(() => import("@/pages/LoginPage")), HydrateFallback: RouteFallback },
  {
    path: "/",
    Component: AppShell,
    ErrorBoundary: RouteError,
    HydrateFallback: RouteFallback,
    children: [
      { index: true, lazy: page(() => import("@/pages/overview/OverviewPage")) },
      { path: "orders", lazy: page(() => import("@/pages/orders/OrdersPage")) },
      { path: "orders/:id", lazy: page(() => import("@/pages/orders/OrderDetailsPage")) },
      { path: "live", lazy: page(() => import("@/pages/live/LiveMapPage")) },
      { path: "riders", lazy: page(() => import("@/pages/riders/RidersPage")) },
      { path: "riders/:id", lazy: page(() => import("@/pages/riders/RiderDetailsPage")) },
      { path: "customers", lazy: page(() => import("@/pages/customers/CustomersPage")) },
      { path: "stores", lazy: page(() => import("@/pages/stores/StoresPage")) },
      { path: "finance", lazy: page(() => import("@/pages/finance/FinancePage")) },
      { path: "support", lazy: page(() => import("@/pages/support/SupportPage")) },
      { path: "promotions", lazy: page(() => import("@/pages/promotions/PromotionsPage")) },
      { path: "settings", lazy: page(() => import("@/pages/settings/SettingsPage")) },
      { path: "*", lazy: page(() => import("@/pages/NotFoundPage")) },
    ],
  },
]);
