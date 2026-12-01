/**
 * In-memory fake backend. Every function mimics a network call (async + small delay) so the
 * screens already handle loading states. Replace the bodies with real HTTP calls when the API
 * exists — the hooks in ./hooks.ts and every screen stay the same.
 */
import * as seed from "./seed";
import type {
  AccountStatus,
  AdminNotification,
  Customer,
  FinanceSummary,
  Kpi,
  LiveFleet,
  Order,
  OrderListParams,
  OrderStatus,
  Overview,
  Page,
  PaymentMethod,
  Payout,
  Promotion,
  PromotionStatus,
  RangeKey,
  Rider,
  RiderStatus,
  ServiceType,
  Settings,
  SortDir,
  Store,
  StoreStatus,
  TeamMember,
  Ticket,
  TicketPriority,
  TicketStatus,
  Transaction,
} from "./types";

const { MIN, HOUR, DAY, RIDER_SHARE } = seed.constants;
const clone = <T,>(v: T): T => structuredClone(v);
const wait = (ms = 280) => new Promise((r) => setTimeout(r, ms + Math.random() * 180));
const db = {
  orders: seed.orders,
  riders: seed.riders,
  customers: seed.customers,
  stores: seed.stores,
  tickets: seed.tickets,
  transactions: seed.transactions,
  payouts: seed.payouts,
  promotions: seed.promotions,
  team: seed.team,
  notifications: seed.notifications,
  settings: seed.settings,
};

export const ACTIVE_STATUSES: OrderStatus[] = ["finding-rider", "rider-assigned", "picked-up"];
export const isActiveStatus = (s: OrderStatus) => ACTIVE_STATUSES.includes(s);
const SERVICES: ServiceType[] = ["send", "receive", "shopping", "store"];
const STATUSES: OrderStatus[] = ["scheduled", "finding-rider", "rider-assigned", "picked-up", "delivered", "cancelled"];

function paginate<T>(items: T[], page = 1, pageSize = 10): Page<T> {
  const p = Math.max(1, page);
  return { items: clone(items.slice((p - 1) * pageSize, p * pageSize)), total: items.length, page: p, pageSize };
}
const matches = (q: string | undefined, ...fields: (string | undefined)[]) => {
  if (!q) return true;
  const needle = q.trim().toLowerCase();
  return fields.some((f) => f?.toLowerCase().includes(needle));
};
function sortBy<T>(items: T[], key: keyof T, dir: SortDir = "desc") {
  const m = dir === "asc" ? 1 : -1;
  return [...items].sort((a, b) => {
    const x = a[key];
    const y = b[key];
    if (typeof x === "number" && typeof y === "number") return (x - y) * m;
    return String(x ?? "").localeCompare(String(y ?? "")) * m;
  });
}

// ---------- time windows ----------

type Window = { from: number; to: number; prevFrom: number; prevTo: number; buckets: { start: number; label: string }[]; bucketMs: number };

function windowFor(range: RangeKey): Window {
  const now = Date.now();
  const today0 = new Date(now).setHours(0, 0, 0, 0);
  if (range === "today") {
    const hours = new Date(now).getHours() + 1;
    return {
      from: today0, to: now, prevFrom: today0 - DAY, prevTo: now - DAY, bucketMs: HOUR,
      buckets: Array.from({ length: hours }, (_, h) => ({ start: today0 + h * HOUR, label: new Date(today0 + h * HOUR).toISOString() })),
    };
  }
  const days = range === "7d" ? 7 : 30;
  const from = today0 - (days - 1) * DAY;
  return {
    from, to: now, prevFrom: from - days * DAY, prevTo: from, bucketMs: DAY,
    buckets: Array.from({ length: days }, (_, d) => ({ start: from + d * DAY, label: new Date(from + d * DAY).toISOString() })),
  };
}
const inRange = (iso: string, from: number, to: number) => {
  const t = Date.parse(iso);
  return t >= from && t < to;
};
function sparkOf(values: number[], points = 12) {
  if (values.length <= points) return values;
  const size = values.length / points;
  return Array.from({ length: points }, (_, i) => {
    const slice = values.slice(Math.floor(i * size), Math.floor((i + 1) * size));
    return slice.reduce((s, v) => s + v, 0);
  });
}
const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

// ---------- overview ----------

export async function getOverview(range: RangeKey): Promise<Overview> {
  await wait();
  const w = windowFor(range);
  const cur = db.orders.filter((o) => o.status !== "scheduled" && inRange(o.createdAt, w.from, w.to));
  const prev = db.orders.filter((o) => o.status !== "scheduled" && inRange(o.createdAt, w.prevFrom, w.prevTo));
  const delivered = (xs: Order[]) => xs.filter((o) => o.status === "delivered");
  const revenueOf = (xs: Order[]) => delivered(xs).reduce((s, o) => s + o.total, 0);

  const series = w.buckets.map((b) => {
    const xs = cur.filter((o) => inRange(o.createdAt, b.start, b.start + w.bucketMs));
    return { bucket: b.label, revenue: Math.round(revenueOf(xs)), orders: xs.length };
  });
  const durations = (xs: Order[]) => delivered(xs).map((o) => o.durationMinutes ?? 0);
  const avgDurSeries = w.buckets.map((b) => avg(durations(cur.filter((o) => inRange(o.createdAt, b.start, b.start + w.bucketMs)))));

  const byService = Object.fromEntries(SERVICES.map((s) => [s, cur.filter((o) => o.service === s).length])) as Record<ServiceType, number>;
  const all = db.orders.filter((o) => inRange(o.createdAt, w.from, w.to) || o.status === "scheduled" || isActiveStatus(o.status));
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, all.filter((o) => o.status === s).length])) as Record<OrderStatus, number>;

  // Heatmap: last 4 weeks, Monday-first rows.
  const heatmap = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  const fourWeeks = Date.now() - 28 * DAY;
  for (const o of db.orders) {
    const t = Date.parse(o.createdAt);
    if (t < fourWeeks || o.status === "scheduled") continue;
    const d = new Date(t);
    heatmap[(d.getDay() + 6) % 7][d.getHours()]++;
  }

  const zoneMap = new Map<string, { orders: number; revenue: number }>();
  for (const o of cur) {
    const z = zoneMap.get(o.pickup.zoneId) ?? { orders: 0, revenue: 0 };
    z.orders++;
    if (o.status === "delivered") z.revenue += o.total;
    zoneMap.set(o.pickup.zoneId, z);
  }
  const topZones = [...zoneMap.entries()]
    .map(([zoneId, v]) => ({ zoneId, orders: v.orders, revenue: Math.round(v.revenue) }))
    .sort((a, b) => b.orders - a.orders)
    .slice(0, 6);

  const activeNow = db.riders.filter((r) => r.status === "online" || r.status === "busy").length;
  const finished = cur.filter((o) => o.status === "delivered" || o.status === "cancelled");

  return {
    range,
    revenue: { value: Math.round(revenueOf(cur)), previous: Math.round(revenueOf(prev)), spark: sparkOf(series.map((s) => s.revenue)) },
    orders: { value: cur.length, previous: prev.length, spark: sparkOf(series.map((s) => s.orders)) },
    avgDeliveryMinutes: {
      value: Math.round(avg(durations(cur)) * 10) / 10,
      previous: Math.round(avg(durations(prev)) * 10) / 10,
      spark: sparkOf(avgDurSeries).map((v) => Math.round(v)),
    },
    activeRiders: {
      value: activeNow,
      previous: Math.max(1, Math.round(activeNow * 0.92)),
      spark: sparkOf(series.map((s) => Math.round(s.orders / 2.4))),
    },
    completionRate: finished.length ? delivered(finished).length / finished.length : 1,
    series,
    byService,
    byStatus,
    heatmap,
    topZones,
  };
}

// ---------- orders ----------

export async function listOrders(params: OrderListParams = {}): Promise<Page<Order>> {
  await wait();
  const { q, status = "all", service = "all", riderId, customerId, storeId, sort = "createdAt", dir = "desc" } = params;
  const filtered = db.orders.filter(
    (o) =>
      (status === "all" || (status === "active" ? isActiveStatus(o.status) : o.status === status)) &&
      (service === "all" || o.service === service) &&
      (!riderId || o.riderId === riderId) &&
      (!customerId || o.customerId === customerId) &&
      (!storeId || o.storeId === storeId) &&
      matches(q, o.code, o.customerName, o.riderName, o.storeName, o.pickup.address, o.dropoffs[0]?.address, o.transactionId),
  );
  return paginate(sortBy(filtered, sort, dir), params.page, params.pageSize ?? 10);
}

export async function getOrderCounts(): Promise<Record<OrderStatus | "all" | "active", number>> {
  await wait(120);
  const counts = Object.fromEntries(STATUSES.map((s) => [s, db.orders.filter((o) => o.status === s).length])) as Record<OrderStatus, number>;
  return { ...counts, all: db.orders.length, active: db.orders.filter((o) => isActiveStatus(o.status)).length };
}

export async function getOrder(id: string): Promise<Order> {
  await wait(200);
  const o = db.orders.find((x) => x.id === id || x.code === id);
  if (!o) throw new Error("Order not found");
  return clone(o);
}

const stamp = (o: Order, key: Order["timeline"][number]["key"], at = new Date().toISOString()) => {
  o.timeline = o.timeline.map((s) => (s.key === key ? { ...s, at } : s));
};

export async function assignRider(orderId: string, riderId: string): Promise<Order> {
  await wait();
  const o = db.orders.find((x) => x.id === orderId);
  const r = db.riders.find((x) => x.id === riderId);
  if (!o || !r) throw new Error("Not found");
  if (o.riderId && o.riderId !== riderId) {
    const old = db.riders.find((x) => x.id === o.riderId);
    if (old && old.currentOrderId === o.id) {
      old.currentOrderId = undefined;
      old.status = "online";
    }
  }
  o.riderId = r.id;
  o.riderName = r.name;
  if (o.status === "finding-rider" || o.status === "scheduled") o.status = "rider-assigned";
  stamp(o, "assigned");
  r.status = "busy";
  r.currentOrderId = o.id;
  return clone(o);
}

export async function advanceOrder(orderId: string): Promise<Order> {
  await wait();
  const o = db.orders.find((x) => x.id === orderId);
  if (!o) throw new Error("Not found");
  if (o.status === "rider-assigned") {
    o.status = "picked-up";
    stamp(o, "picked-up");
  } else if (o.status === "picked-up") {
    o.status = "delivered";
    o.deliveredAt = new Date().toISOString();
    o.durationMinutes = Math.round((Date.now() - Date.parse(o.createdAt)) / MIN);
    if (o.paymentMethod === "cash") o.paymentStatus = "paid";
    stamp(o, "delivered");
    const r = db.riders.find((x) => x.id === o.riderId);
    if (r) {
      r.status = "online";
      r.currentOrderId = undefined;
      r.deliveries++;
      r.earningsToday += Math.round(o.fee * RIDER_SHARE + o.tip);
    }
  }
  return clone(o);
}

export async function cancelOrder(orderId: string, reason: string): Promise<Order> {
  await wait();
  const o = db.orders.find((x) => x.id === orderId);
  if (!o) throw new Error("Not found");
  o.status = "cancelled";
  o.cancelReason = reason;
  if (o.paymentMethod !== "cash") o.paymentStatus = "refunded";
  o.timeline = o.timeline.map((s) => (s.key === "delivered" ? { key: "cancelled", at: new Date().toISOString() } : s));
  const r = db.riders.find((x) => x.id === o.riderId);
  if (r && r.currentOrderId === o.id) {
    r.status = "online";
    r.currentOrderId = undefined;
  }
  return clone(o);
}

// ---------- riders ----------

export type RiderListParams = { page?: number; pageSize?: number; q?: string; status?: RiderStatus | "all" | "pending-docs"; vehicle?: "all" | Rider["vehicle"]; sort?: "deliveries" | "rating" | "earningsWeek" | "joinedAt" | "name"; dir?: SortDir };

export async function listRiders(params: RiderListParams = {}): Promise<Page<Rider>> {
  await wait();
  const { q, status = "all", vehicle = "all", sort = "deliveries", dir = "desc" } = params;
  const filtered = db.riders.filter(
    (r) =>
      (status === "all" || (status === "pending-docs" ? r.documents === "pending" : r.status === status)) &&
      (vehicle === "all" || r.vehicle === vehicle) &&
      matches(q, r.name, r.phone, r.plate, r.email),
  );
  return paginate(sortBy(filtered, sort, dir), params.page, params.pageSize ?? 12);
}

export async function getRiderCounts(): Promise<Record<RiderStatus | "all" | "pending-docs", number>> {
  await wait(120);
  const c = (s: RiderStatus) => db.riders.filter((r) => r.status === s).length;
  return { all: db.riders.length, online: c("online"), busy: c("busy"), offline: c("offline"), suspended: c("suspended"), "pending-docs": db.riders.filter((r) => r.documents === "pending").length };
}

export async function getRider(id: string): Promise<Rider & { last7: { day: string; deliveries: number; earnings: number }[] }> {
  await wait(220);
  const r = db.riders.find((x) => x.id === id);
  if (!r) throw new Error("Rider not found");
  const today0 = new Date().setHours(0, 0, 0, 0);
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const start = today0 - (6 - i) * DAY;
    const xs = db.orders.filter((o) => o.riderId === id && o.status === "delivered" && inRange(o.createdAt, start, start + DAY));
    return { day: new Date(start).toISOString(), deliveries: xs.length, earnings: Math.round(xs.reduce((s, o) => s + o.fee * RIDER_SHARE + o.tip, 0)) };
  });
  return { ...clone(r), last7 };
}

export async function setRiderStatus(id: string, status: RiderStatus): Promise<Rider> {
  await wait();
  const r = db.riders.find((x) => x.id === id);
  if (!r) throw new Error("Rider not found");
  r.status = status;
  return clone(r);
}

export async function reviewRiderDocuments(id: string, approve: boolean): Promise<Rider> {
  await wait();
  const r = db.riders.find((x) => x.id === id);
  if (!r) throw new Error("Rider not found");
  r.documents = approve ? "approved" : "rejected";
  if (approve) r.status = "offline";
  return clone(r);
}

/** Riders who could take an order: online (any vehicle that fits), nearest first. */
export async function listAvailableRiders(orderId: string): Promise<(Rider & { distanceKm: number })[]> {
  await wait(200);
  const o = db.orders.find((x) => x.id === orderId);
  if (!o) return [];
  return db.riders
    .filter((r) => r.status === "online" && (o.vehicle === "motorcycle" || r.vehicle === "car"))
    .map((r) => ({ ...clone(r), distanceKm: Math.round(seed.haversineKm(r, o.pickup) * 10) / 10 }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 8);
}

// ---------- customers ----------

export type CustomerListParams = { page?: number; pageSize?: number; q?: string; tier?: Customer["tier"] | "all"; status?: AccountStatus | "all"; sort?: "totalSpent" | "ordersCount" | "joinedAt" | "lastOrderAt" | "name"; dir?: SortDir };

export async function listCustomers(params: CustomerListParams = {}): Promise<Page<Customer>> {
  await wait();
  const { q, tier = "all", status = "all", sort = "totalSpent", dir = "desc" } = params;
  const filtered = db.customers.filter(
    (c) => (tier === "all" || c.tier === tier) && (status === "all" || c.status === status) && matches(q, c.name, c.email, c.phone),
  );
  return paginate(sortBy(filtered, sort, dir), params.page, params.pageSize ?? 10);
}

export async function getCustomerStats(): Promise<{ total: number; newThisMonth: number; active30d: number; blocked: number; byTier: Record<Customer["tier"], number>; avgSpend: number }> {
  await wait(150);
  const monthAgo = Date.now() - 30 * DAY;
  return {
    total: db.customers.length,
    newThisMonth: db.customers.filter((c) => Date.parse(c.joinedAt) >= monthAgo).length,
    active30d: db.customers.filter((c) => c.lastOrderAt && Date.parse(c.lastOrderAt) >= monthAgo).length,
    blocked: db.customers.filter((c) => c.status === "blocked").length,
    byTier: {
      silver: db.customers.filter((c) => c.tier === "silver").length,
      gold: db.customers.filter((c) => c.tier === "gold").length,
      platinum: db.customers.filter((c) => c.tier === "platinum").length,
    },
    avgSpend: Math.round(avg(db.customers.map((c) => c.totalSpent))),
  };
}

export async function getCustomer(id: string): Promise<Customer> {
  await wait(200);
  const c = db.customers.find((x) => x.id === id);
  if (!c) throw new Error("Customer not found");
  return clone(c);
}

export async function setCustomerStatus(id: string, status: AccountStatus): Promise<Customer> {
  await wait();
  const c = db.customers.find((x) => x.id === id);
  if (!c) throw new Error("Customer not found");
  c.status = status;
  return clone(c);
}

// ---------- stores ----------

export type StoreListParams = { q?: string; status?: StoreStatus | "all"; category?: Store["category"] | "all"; sort?: "revenue" | "ordersCount" | "rating" | "joinedAt" | "name"; dir?: SortDir };

export async function listStores(params: StoreListParams = {}): Promise<Store[]> {
  await wait();
  const { q, status = "all", category = "all", sort = "revenue", dir = "desc" } = params;
  return clone(
    sortBy(
      db.stores.filter((s) => (status === "all" || s.status === status) && (category === "all" || s.category === category) && matches(q, s.name, s.ownerName, s.address, s.email)),
      sort,
      dir,
    ),
  );
}

export async function getStore(id: string): Promise<Store> {
  await wait(200);
  const s = db.stores.find((x) => x.id === id);
  if (!s) throw new Error("Store not found");
  return clone(s);
}

export async function setStoreStatus(id: string, status: StoreStatus): Promise<Store> {
  await wait();
  const s = db.stores.find((x) => x.id === id);
  if (!s) throw new Error("Store not found");
  s.status = status;
  return clone(s);
}

// ---------- finance ----------

export async function getFinanceSummary(range: RangeKey): Promise<FinanceSummary> {
  await wait();
  const w = windowFor(range);
  const paidOrders = (from: number, to: number) => db.orders.filter((o) => o.status === "delivered" && inRange(o.createdAt, from, to));
  const refundsIn = (from: number, to: number) => db.transactions.filter((t) => t.type === "refund" && inRange(t.createdAt, from, to)).reduce((s, t) => s - t.amount, 0);
  const payoutOf = (xs: Order[]) => xs.reduce((s, o) => s + o.fee * RIDER_SHARE + o.tip, 0);
  const cur = paidOrders(w.from, w.to);
  const prev = paidOrders(w.prevFrom, w.prevTo);
  const series = w.buckets.map((b) => {
    const xs = cur.filter((o) => inRange(o.createdAt, b.start, b.start + w.bucketMs));
    return { bucket: b.label, gross: Math.round(xs.reduce((s, o) => s + o.total, 0)), payouts: Math.round(payoutOf(xs)) };
  });
  const kpi = (curV: number, prevV: number, sp: number[]): Kpi => ({ value: Math.round(curV), previous: Math.round(prevV), spark: sparkOf(sp) });
  const gross = (xs: Order[]) => xs.reduce((s, o) => s + o.total, 0);
  const methods: PaymentMethod[] = ["card", "cash", "wallet"];
  return {
    range,
    gross: kpi(gross(cur), gross(prev), series.map((s) => s.gross)),
    net: kpi(gross(cur) - payoutOf(cur), gross(prev) - payoutOf(prev), series.map((s) => s.gross - s.payouts)),
    payouts: kpi(payoutOf(cur), payoutOf(prev), series.map((s) => s.payouts)),
    refunds: kpi(refundsIn(w.from, w.to), refundsIn(w.prevFrom, w.prevTo), w.buckets.map((b) => refundsIn(b.start, b.start + w.bucketMs))),
    series,
    byMethod: Object.fromEntries(methods.map((m) => [m, Math.round(gross(cur.filter((o) => o.paymentMethod === m)))])) as Record<PaymentMethod, number>,
    byService: Object.fromEntries(SERVICES.map((s) => [s, Math.round(gross(cur.filter((o) => o.service === s)))])) as Record<ServiceType, number>,
  };
}

export type TransactionListParams = { page?: number; pageSize?: number; q?: string; type?: Transaction["type"] | "all"; status?: Transaction["status"] | "all" };

export async function listTransactions(params: TransactionListParams = {}): Promise<Page<Transaction>> {
  await wait();
  const { q, type = "all", status = "all" } = params;
  const filtered = db.transactions.filter((t) => (type === "all" || t.type === type) && (status === "all" || t.status === status) && matches(q, t.code, t.party, t.orderCode));
  return paginate(filtered, params.page, params.pageSize ?? 10);
}

export async function listPayouts(params: { status?: Payout["status"] | "all"; page?: number; pageSize?: number } = {}): Promise<Page<Payout>> {
  await wait();
  const { status = "all" } = params;
  return paginate(db.payouts.filter((p) => status === "all" || p.status === status), params.page, params.pageSize ?? 8);
}

export async function markPayoutPaid(id: string): Promise<Payout> {
  await wait();
  const p = db.payouts.find((x) => x.id === id);
  if (!p) throw new Error("Payout not found");
  p.status = "paid";
  return clone(p);
}

// ---------- support ----------

export type TicketListParams = { q?: string; status?: TicketStatus | "all"; priority?: TicketPriority | "all"; category?: Ticket["category"] | "all" };

export async function listTickets(params: TicketListParams = {}): Promise<Ticket[]> {
  await wait();
  const { q, status = "all", priority = "all", category = "all" } = params;
  return clone(
    db.tickets.filter(
      (t) =>
        (status === "all" || t.status === status) &&
        (priority === "all" || t.priority === priority) &&
        (category === "all" || t.category === category) &&
        matches(q, t.code, t.subject, t.requesterName, t.orderCode),
    ),
  );
}

export async function getTicketCounts(): Promise<Record<TicketStatus | "all", number>> {
  await wait(120);
  const c = (s: TicketStatus) => db.tickets.filter((t) => t.status === s).length;
  return { all: db.tickets.length, open: c("open"), "in-progress": c("in-progress"), resolved: c("resolved"), closed: c("closed") };
}

export async function getTicket(id: string): Promise<Ticket> {
  await wait(180);
  const t = db.tickets.find((x) => x.id === id);
  if (!t) throw new Error("Ticket not found");
  return clone(t);
}

export async function updateTicket(id: string, patch: Partial<Pick<Ticket, "status" | "priority" | "assignee">>): Promise<Ticket> {
  await wait();
  const t = db.tickets.find((x) => x.id === id);
  if (!t) throw new Error("Ticket not found");
  Object.assign(t, patch, { updatedAt: new Date().toISOString() });
  return clone(t);
}

export async function replyToTicket(id: string, body: string, author: string): Promise<Ticket> {
  await wait();
  const t = db.tickets.find((x) => x.id === id);
  if (!t) throw new Error("Ticket not found");
  const at = new Date().toISOString();
  t.messages.push({ id: `m${t.messages.length + 1}`, from: "agent", author, body, at });
  t.updatedAt = at;
  if (t.status === "open") t.status = "in-progress";
  if (!t.assignee) t.assignee = author;
  return clone(t);
}

// ---------- promotions ----------

export async function listPromotions(): Promise<Promotion[]> {
  await wait();
  return clone(db.promotions);
}

export type PromotionInput = Pick<Promotion, "code" | "description" | "type" | "value" | "minOrder" | "usageLimit" | "audience" | "startsAt" | "endsAt">;

export async function createPromotion(input: PromotionInput): Promise<Promotion> {
  await wait();
  if (db.promotions.some((p) => p.code.toUpperCase() === input.code.toUpperCase())) throw new Error("A promotion with this code already exists");
  const now = Date.now();
  const status: PromotionStatus = Date.parse(input.startsAt) > now ? "scheduled" : Date.parse(input.endsAt) < now ? "expired" : "active";
  const promo: Promotion = { ...input, code: input.code.toUpperCase(), id: `pr${Date.now()}`, usageCount: 0, revenueImpact: 0, status };
  db.promotions.unshift(promo);
  return clone(promo);
}

export async function setPromotionStatus(id: string, status: PromotionStatus): Promise<Promotion> {
  await wait();
  const p = db.promotions.find((x) => x.id === id);
  if (!p) throw new Error("Promotion not found");
  p.status = status;
  return clone(p);
}

export async function deletePromotion(id: string): Promise<void> {
  await wait();
  db.promotions = db.promotions.filter((p) => p.id !== id);
}

// ---------- settings / team ----------

export async function getSettings(): Promise<Settings> {
  await wait(200);
  return clone(db.settings);
}

export async function updateSettings(next: Settings): Promise<Settings> {
  await wait(500);
  db.settings = clone(next);
  return clone(db.settings);
}

export async function listTeam(): Promise<TeamMember[]> {
  await wait(200);
  return clone(db.team);
}

export async function inviteTeamMember(input: Pick<TeamMember, "name" | "email" | "role">): Promise<TeamMember> {
  await wait();
  const m: TeamMember = {
    ...input,
    id: `a${Date.now()}`,
    initials: input.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase(),
    status: "invited",
  };
  db.team.push(m);
  return clone(m);
}

export async function removeTeamMember(id: string): Promise<void> {
  await wait();
  db.team = db.team.filter((m) => m.id !== id);
}

// ---------- notifications ----------

export async function listNotifications(): Promise<AdminNotification[]> {
  await wait(150);
  return clone(db.notifications);
}

export async function markNotificationsRead(ids?: string[]): Promise<void> {
  await wait(150);
  for (const n of db.notifications) if (!ids || ids.includes(n.id)) n.read = true;
}

// ---------- live fleet ----------

/** Moves riders a little on every call so the live map feels alive. */
function stepFleet() {
  for (const r of db.riders) {
    if (r.status === "busy" && r.currentOrderId) {
      const o = db.orders.find((x) => x.id === r.currentOrderId);
      if (!o) continue;
      const target = o.status === "picked-up" ? o.dropoffs[0] : o.pickup;
      const dLat = target.lat - r.lat;
      const dLng = target.lng - r.lng;
      const dist = Math.hypot(dLat, dLng);
      const step = 0.0009; // ~100 m per tick
      if (dist > step) {
        r.lat += (dLat / dist) * step;
        r.lng += (dLng / dist) * step;
      }
      r.heading = Math.round(((Math.atan2(dLng, dLat) * 180) / Math.PI + 360) % 360);
      r.lastSeenAt = new Date().toISOString();
    } else if (r.status === "online") {
      r.lat += (Math.random() - 0.5) * 0.0006;
      r.lng += (Math.random() - 0.5) * 0.0006;
    }
  }
}

export async function getLiveFleet(): Promise<LiveFleet> {
  await wait(150);
  stepFleet();
  return clone({
    riders: db.riders
      .filter((r) => r.status === "online" || r.status === "busy")
      .map(({ id, name, initials, status, vehicle, lat, lng, heading, currentOrderId, rating }) => ({ id, name, initials, status, vehicle, lat, lng, heading, currentOrderId, rating })),
    orders: db.orders
      .filter((o) => isActiveStatus(o.status))
      .map(({ id, code, status, service, pickup, dropoffs, riderId, riderName, createdAt, etaMinutes }) => ({ id, code, status, service, pickup, dropoffs, riderId, riderName, createdAt, etaMinutes })),
    updatedAt: new Date().toISOString(),
  });
}

// ---------- global search (command palette) ----------

export type SearchResult = { type: "order" | "rider" | "customer" | "store" | "ticket"; id: string; title: string; subtitle: string; href: string };

export async function globalSearch(q: string): Promise<SearchResult[]> {
  await wait(120);
  if (q.trim().length < 2) return [];
  const out: SearchResult[] = [];
  for (const o of db.orders) if (matches(q, o.code, o.customerName)) out.push({ type: "order", id: o.id, title: o.code, subtitle: o.customerName, href: `/orders/${o.id}` });
  for (const r of db.riders) if (matches(q, r.name, r.phone, r.plate)) out.push({ type: "rider", id: r.id, title: r.name, subtitle: r.plate, href: `/riders/${r.id}` });
  for (const c of db.customers) if (matches(q, c.name, c.email, c.phone)) out.push({ type: "customer", id: c.id, title: c.name, subtitle: c.email, href: `/customers?customer=${c.id}` });
  for (const s of db.stores) if (matches(q, s.name, s.ownerName)) out.push({ type: "store", id: s.id, title: s.name, subtitle: s.ownerName, href: `/stores?store=${s.id}` });
  for (const t of db.tickets) if (matches(q, t.code, t.subject)) out.push({ type: "ticket", id: t.id, title: `${t.code} · ${t.subject}`, subtitle: t.requesterName, href: `/support?ticket=${t.id}` });
  const order = ["order", "rider", "customer", "store", "ticket"];
  return out.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type)).slice(0, 12);
}

export const ZONES = seed.ZONES;
export const zoneById = seed.zoneById;
