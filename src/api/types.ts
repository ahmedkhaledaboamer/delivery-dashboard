/**
 * Admin dashboard domain types.
 * Mirrors the mobile app's order model (mobile/src/api/types.ts) and adds the admin-only
 * entities (riders, stores, customers, finance, support, promotions, team).
 * When the real backend exists, keep these shapes (or map to them) so the screens don't change.
 */

export type Lang = "en" | "ar";
export type Localized = { en: string; ar: string };

export type ServiceType = "send" | "receive" | "shopping" | "store";
export type OrderStatus = "scheduled" | "finding-rider" | "rider-assigned" | "picked-up" | "delivered" | "cancelled";
export type Vehicle = "motorcycle" | "car";
export type Speed = "express" | "standard";
export type PackageSize = "small" | "medium" | "large";
export type PaymentMethod = "card" | "cash" | "wallet";
export type PaymentStatus = "paid" | "pending" | "refunded";

/** A Dubai area — used for addresses, rider home zones and the live map. */
export type Zone = { id: string; name: Localized; lat: number; lng: number };

export type Stop = {
  address: string;
  zoneId: string;
  contactName: string;
  contactPhone: string;
  lat: number;
  lng: number;
  notes?: string;
};

export type TimelineKey = "created" | "assigned" | "picked-up" | "delivered" | "cancelled";
export type TimelineStep = { key: TimelineKey; at: string | null };

export type Order = {
  id: string;
  code: string; // "#APX-10428"
  service: ServiceType;
  status: OrderStatus;
  createdAt: string; // ISO
  scheduledFor?: string; // ISO
  deliveredAt?: string; // ISO
  customerId: string;
  customerName: string;
  storeId?: string;
  storeName?: string;
  riderId?: string;
  riderName?: string;
  pickup: Stop;
  dropoffs: Stop[];
  vehicle: Vehicle;
  speed: Speed;
  packageSize: PackageSize;
  contents: string;
  distanceKm: number;
  etaMinutes: [number, number];
  /** Minutes from creation to delivery (delivered orders only). */
  durationMinutes?: number;
  fee: number; // AED
  tip: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionId: string;
  promoCode?: string;
  timeline: TimelineStep[];
  rating?: number;
  ratingComment?: string;
  cancelReason?: string;
};

export type RiderStatus = "online" | "busy" | "offline" | "suspended";
export type DocumentStatus = "approved" | "pending" | "rejected";

export type Rider = {
  id: string;
  name: string;
  initials: string;
  phone: string;
  email: string;
  vehicle: Vehicle;
  plate: string;
  status: RiderStatus;
  documents: DocumentStatus;
  rating: number;
  ratingCount: number;
  deliveries: number;
  acceptanceRate: number; // 0..1
  onTimeRate: number; // 0..1
  earningsToday: number;
  earningsWeek: number;
  earningsMonth: number;
  walletBalance: number;
  joinedAt: string;
  zoneId: string;
  lat: number;
  lng: number;
  heading: number; // degrees, for the live map
  currentOrderId?: string;
  lastSeenAt: string;
};

export type LoyaltyTier = "silver" | "gold" | "platinum";
export type AccountStatus = "active" | "blocked";

export type Customer = {
  id: string;
  name: string;
  initials: string;
  email: string;
  phone: string;
  joinedAt: string;
  zoneId: string;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt?: string;
  tier: LoyaltyTier;
  points: number;
  walletBalance: number;
  status: AccountStatus;
};

export type StoreCategory = "restaurant" | "grocery" | "pharmacy" | "retail" | "electronics" | "flowers";
export type StoreStatus = "active" | "pending" | "suspended";

export type Store = {
  id: string;
  name: string;
  category: StoreCategory;
  ownerName: string;
  email: string;
  phone: string;
  zoneId: string;
  address: string;
  lat: number;
  lng: number;
  ordersCount: number;
  revenue: number; // delivery fees billed to the store, AED
  rating: number;
  commissionRate: number; // 0..1
  status: StoreStatus;
  joinedAt: string;
};

export type TicketStatus = "open" | "in-progress" | "resolved" | "closed";
export type TicketPriority = "low" | "medium" | "high" | "urgent";
export type TicketCategory = "order" | "payment" | "account" | "technical";
export type RequesterType = "customer" | "rider" | "store";

export type TicketMessage = { id: string; from: "requester" | "agent"; author: string; body: string; at: string };

export type Ticket = {
  id: string;
  code: string; // "#TCK-2041"
  subject: string;
  category: TicketCategory;
  status: TicketStatus;
  priority: TicketPriority;
  requesterType: RequesterType;
  requesterId: string;
  requesterName: string;
  orderCode?: string;
  assignee?: string;
  createdAt: string;
  updatedAt: string;
  messages: TicketMessage[];
};

export type TransactionType = "payment" | "refund" | "payout" | "topup";
export type TransactionStatus = "completed" | "pending" | "failed";

export type Transaction = {
  id: string;
  code: string; // "TXN784203"
  type: TransactionType;
  amount: number; // signed: + money in, - money out
  method: PaymentMethod | "bank";
  status: TransactionStatus;
  party: string; // customer / rider / store name
  orderCode?: string;
  createdAt: string;
};

export type PayoutStatus = "paid" | "processing" | "scheduled";
export type Payout = {
  id: string;
  riderId: string;
  riderName: string;
  amount: number;
  deliveries: number;
  periodStart: string;
  periodEnd: string;
  status: PayoutStatus;
};

export type PromotionType = "percent" | "fixed" | "free-delivery";
export type PromotionStatus = "active" | "scheduled" | "paused" | "expired";
export type PromotionAudience = "all" | "new" | "gold" | "stores";

export type Promotion = {
  id: string;
  code: string;
  description: string;
  type: PromotionType;
  value: number; // percent (0..100) or AED
  minOrder: number;
  usageCount: number;
  usageLimit: number | null;
  audience: PromotionAudience;
  startsAt: string;
  endsAt: string;
  status: PromotionStatus;
  revenueImpact: number; // AED discounted so far
};

export type AdminRole = "owner" | "admin" | "dispatcher" | "support" | "finance";
export type TeamMember = {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: AdminRole;
  status: "active" | "invited";
  lastActiveAt?: string;
};

export type AdminNotificationKind = "order" | "rider" | "ticket" | "store" | "system";
export type AdminNotification = {
  id: string;
  kind: AdminNotificationKind;
  title: Localized;
  body: Localized;
  createdAt: string;
  read: boolean;
  href?: string;
};

export type PricingSettings = {
  baseFee: Record<Vehicle, number>;
  perKm: Record<Vehicle, number>;
  expressMultiplier: number;
  shoppingFee: number;
  minimumFee: number;
  cancellationFee: number;
  riderShare: number; // 0..1 of the delivery fee paid to the rider
  storeCommission: number; // 0..1 default
};

export type GeneralSettings = {
  companyName: string;
  supportEmail: string;
  supportPhone: string;
  currency: "AED";
  timezone: string;
  autoAssign: boolean;
  maxAssignRadiusKm: number;
  allowCash: boolean;
  allowScheduling: boolean;
  maintenanceMode: boolean;
  notifyNewStore: boolean;
  notifyUrgentTicket: boolean;
  notifyDailyReport: boolean;
};

export type Settings = { pricing: PricingSettings; general: GeneralSettings };

// ---------- Query params / aggregates ----------

export type RangeKey = "today" | "7d" | "30d";

export type Page<T> = { items: T[]; total: number; page: number; pageSize: number };

export type SortDir = "asc" | "desc";

export type OrderListParams = {
  page?: number;
  pageSize?: number;
  q?: string;
  status?: OrderStatus | "active" | "all";
  service?: ServiceType | "all";
  riderId?: string;
  customerId?: string;
  storeId?: string;
  sort?: "createdAt" | "total" | "distanceKm";
  dir?: SortDir;
};

export type Kpi = { value: number; previous: number; spark: number[] };

export type Overview = {
  range: RangeKey;
  revenue: Kpi; // AED (order totals, delivered)
  orders: Kpi; // all orders created
  avgDeliveryMinutes: Kpi;
  activeRiders: Kpi; // riders online or busy right now (spark = by bucket)
  completionRate: number; // delivered / (delivered + cancelled)
  /** One point per bucket (hour for today, day otherwise). */
  series: { bucket: string; revenue: number; orders: number }[];
  byService: Record<ServiceType, number>;
  byStatus: Record<OrderStatus, number>;
  /** 7 rows (Mon..Sun) × 24 hours — orders created over the last 4 weeks. */
  heatmap: number[][];
  topZones: { zoneId: string; orders: number; revenue: number }[];
};

export type FinanceSummary = {
  range: RangeKey;
  gross: Kpi; // order totals
  net: Kpi; // platform share after rider payouts
  payouts: Kpi;
  refunds: Kpi;
  series: { bucket: string; gross: number; payouts: number }[];
  byMethod: Record<PaymentMethod, number>;
  byService: Record<ServiceType, number>;
};

export type LiveFleet = {
  riders: Pick<Rider, "id" | "name" | "initials" | "status" | "vehicle" | "lat" | "lng" | "heading" | "currentOrderId" | "rating">[];
  orders: Pick<Order, "id" | "code" | "status" | "service" | "pickup" | "dropoffs" | "riderId" | "riderName" | "createdAt" | "etaMinutes">[];
  updatedAt: string;
};
