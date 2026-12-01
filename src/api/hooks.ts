/**
 * TanStack Query hooks — the only way screens talk to data.
 * Today they call the fake backend in ./mock.ts; later only mock.ts changes.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "./mock";
import type { AccountStatus, OrderListParams, PromotionStatus, RangeKey, RiderStatus, Settings, StoreStatus, Ticket, TeamMember } from "./types";

export const queryKeys = {
  overview: (range: RangeKey) => ["overview", range] as const,
  orders: (p: OrderListParams) => ["orders", p] as const,
  orderCounts: ["orders", "counts"] as const,
  order: (id: string) => ["order", id] as const,
  availableRiders: (orderId: string) => ["available-riders", orderId] as const,
  riders: (p: api.RiderListParams) => ["riders", p] as const,
  riderCounts: ["riders", "counts"] as const,
  rider: (id: string) => ["rider", id] as const,
  customers: (p: api.CustomerListParams) => ["customers", p] as const,
  customerStats: ["customers", "stats"] as const,
  customer: (id: string) => ["customer", id] as const,
  stores: (p: api.StoreListParams) => ["stores", p] as const,
  store: (id: string) => ["store", id] as const,
  finance: (range: RangeKey) => ["finance", range] as const,
  transactions: (p: api.TransactionListParams) => ["transactions", p] as const,
  payouts: (p: Parameters<typeof api.listPayouts>[0]) => ["payouts", p] as const,
  tickets: (p: api.TicketListParams) => ["tickets", p] as const,
  ticketCounts: ["tickets", "counts"] as const,
  ticket: (id: string) => ["ticket", id] as const,
  promotions: ["promotions"] as const,
  settings: ["settings"] as const,
  team: ["team"] as const,
  notifications: ["notifications"] as const,
  fleet: ["fleet"] as const,
  search: (q: string) => ["search", q] as const,
};

// ---------- reads ----------

export const useOverview = (range: RangeKey) =>
  useQuery({ queryKey: queryKeys.overview(range), queryFn: () => api.getOverview(range), placeholderData: keepPreviousData });

export const useOrders = (p: OrderListParams) =>
  useQuery({ queryKey: queryKeys.orders(p), queryFn: () => api.listOrders(p), placeholderData: keepPreviousData });
export const useOrderCounts = () => useQuery({ queryKey: queryKeys.orderCounts, queryFn: api.getOrderCounts });
export const useOrder = (id: string | undefined) =>
  useQuery({ queryKey: queryKeys.order(id ?? ""), queryFn: () => api.getOrder(id!), enabled: !!id });
export const useAvailableRiders = (orderId: string | undefined, enabled = true) =>
  useQuery({ queryKey: queryKeys.availableRiders(orderId ?? ""), queryFn: () => api.listAvailableRiders(orderId!), enabled: !!orderId && enabled });

export const useRiders = (p: api.RiderListParams) =>
  useQuery({ queryKey: queryKeys.riders(p), queryFn: () => api.listRiders(p), placeholderData: keepPreviousData });
export const useRiderCounts = () => useQuery({ queryKey: queryKeys.riderCounts, queryFn: api.getRiderCounts });
export const useRider = (id: string | undefined) =>
  useQuery({ queryKey: queryKeys.rider(id ?? ""), queryFn: () => api.getRider(id!), enabled: !!id });

export const useCustomers = (p: api.CustomerListParams) =>
  useQuery({ queryKey: queryKeys.customers(p), queryFn: () => api.listCustomers(p), placeholderData: keepPreviousData });
export const useCustomerStats = () => useQuery({ queryKey: queryKeys.customerStats, queryFn: api.getCustomerStats });
export const useCustomer = (id: string | undefined) =>
  useQuery({ queryKey: queryKeys.customer(id ?? ""), queryFn: () => api.getCustomer(id!), enabled: !!id });

export const useStores = (p: api.StoreListParams) =>
  useQuery({ queryKey: queryKeys.stores(p), queryFn: () => api.listStores(p), placeholderData: keepPreviousData });
export const useStore = (id: string | undefined) =>
  useQuery({ queryKey: queryKeys.store(id ?? ""), queryFn: () => api.getStore(id!), enabled: !!id });

export const useFinance = (range: RangeKey) =>
  useQuery({ queryKey: queryKeys.finance(range), queryFn: () => api.getFinanceSummary(range), placeholderData: keepPreviousData });
export const useTransactions = (p: api.TransactionListParams) =>
  useQuery({ queryKey: queryKeys.transactions(p), queryFn: () => api.listTransactions(p), placeholderData: keepPreviousData });
export const usePayouts = (p: Parameters<typeof api.listPayouts>[0]) =>
  useQuery({ queryKey: queryKeys.payouts(p), queryFn: () => api.listPayouts(p), placeholderData: keepPreviousData });

export const useTickets = (p: api.TicketListParams) =>
  useQuery({ queryKey: queryKeys.tickets(p), queryFn: () => api.listTickets(p), placeholderData: keepPreviousData });
export const useTicketCounts = () => useQuery({ queryKey: queryKeys.ticketCounts, queryFn: api.getTicketCounts });
export const useTicket = (id: string | undefined) =>
  useQuery({ queryKey: queryKeys.ticket(id ?? ""), queryFn: () => api.getTicket(id!), enabled: !!id });

export const usePromotions = () => useQuery({ queryKey: queryKeys.promotions, queryFn: api.listPromotions });
export const useSettings = () => useQuery({ queryKey: queryKeys.settings, queryFn: api.getSettings });
export const useTeam = () => useQuery({ queryKey: queryKeys.team, queryFn: api.listTeam });
export const useNotifications = () => useQuery({ queryKey: queryKeys.notifications, queryFn: api.listNotifications });

/** Live map data — refreshes every 4 seconds while the page is open. */
export const useLiveFleet = (enabled = true) =>
  useQuery({ queryKey: queryKeys.fleet, queryFn: api.getLiveFleet, refetchInterval: enabled ? 4000 : false, enabled });

export const useGlobalSearch = (q: string) =>
  useQuery({ queryKey: queryKeys.search(q), queryFn: () => api.globalSearch(q), enabled: q.trim().length >= 2, placeholderData: keepPreviousData });

// ---------- writes ----------

/** After any order change, refresh everything that shows orders. */
function useInvalidateOrders() {
  const qc = useQueryClient();
  return () =>
    Promise.all(
      ["orders", "order", "overview", "fleet", "riders", "rider", "available-riders", "finance"].map((k) => qc.invalidateQueries({ queryKey: [k] })),
    );
}

export function useAssignRider() {
  const invalidate = useInvalidateOrders();
  return useMutation({ mutationFn: (v: { orderId: string; riderId: string }) => api.assignRider(v.orderId, v.riderId), onSuccess: invalidate });
}
export function useAdvanceOrder() {
  const invalidate = useInvalidateOrders();
  return useMutation({ mutationFn: (orderId: string) => api.advanceOrder(orderId), onSuccess: invalidate });
}
export function useCancelOrder() {
  const invalidate = useInvalidateOrders();
  return useMutation({ mutationFn: (v: { orderId: string; reason: string }) => api.cancelOrder(v.orderId, v.reason), onSuccess: invalidate });
}

export function useSetRiderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; status: RiderStatus }) => api.setRiderStatus(v.id, v.status),
    onSuccess: () => Promise.all(["riders", "rider", "fleet"].map((k) => qc.invalidateQueries({ queryKey: [k] }))),
  });
}
export function useReviewRiderDocuments() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; approve: boolean }) => api.reviewRiderDocuments(v.id, v.approve),
    onSuccess: () => Promise.all(["riders", "rider"].map((k) => qc.invalidateQueries({ queryKey: [k] }))),
  });
}

export function useSetCustomerStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; status: AccountStatus }) => api.setCustomerStatus(v.id, v.status),
    onSuccess: () => Promise.all(["customers", "customer"].map((k) => qc.invalidateQueries({ queryKey: [k] }))),
  });
}

export function useSetStoreStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; status: StoreStatus }) => api.setStoreStatus(v.id, v.status),
    onSuccess: () => Promise.all(["stores", "store"].map((k) => qc.invalidateQueries({ queryKey: [k] }))),
  });
}

export function useMarkPayoutPaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.markPayoutPaid(id),
    onSuccess: () => Promise.all(["payouts", "transactions", "finance"].map((k) => qc.invalidateQueries({ queryKey: [k] }))),
  });
}

export function useUpdateTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; patch: Partial<Pick<Ticket, "status" | "priority" | "assignee">> }) => api.updateTicket(v.id, v.patch),
    onSuccess: (t) => {
      qc.setQueryData(queryKeys.ticket(t.id), t);
      return Promise.all(["tickets"].map((k) => qc.invalidateQueries({ queryKey: [k] })));
    },
  });
}
export function useReplyToTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; body: string; author: string }) => api.replyToTicket(v.id, v.body, v.author),
    onSuccess: (t) => {
      qc.setQueryData(queryKeys.ticket(t.id), t);
      return qc.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
}

export function useCreatePromotion() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (input: api.PromotionInput) => api.createPromotion(input), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.promotions }) });
}
export function useSetPromotionStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; status: PromotionStatus }) => api.setPromotionStatus(v.id, v.status),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.promotions }),
  });
}
export function useDeletePromotion() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => api.deletePromotion(id), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.promotions }) });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (s: Settings) => api.updateSettings(s), onSuccess: (s) => qc.setQueryData(queryKeys.settings, s) });
}
export function useInviteTeamMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: Pick<TeamMember, "name" | "email" | "role">) => api.inviteTeamMember(v),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.team }),
  });
}
export function useRemoveTeamMember() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => api.removeTeamMember(id), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.team }) });
}

export function useMarkNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (ids?: string[]) => api.markNotificationsRead(ids), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.notifications }) });
}
