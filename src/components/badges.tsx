/**
 * Domain badges — one component per enum so every page shows statuses the same way
 * (tone + icon + translated label; never color alone).
 */
import type { AccountStatus, DocumentStatus, LoyaltyTier, OrderStatus, PaymentStatus, PayoutStatus, PromotionStatus, RiderStatus, ServiceType, StoreStatus, TicketPriority, TicketStatus, TransactionStatus } from "@/api/types";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { label, ORDER_STATUS_ICON, ORDER_STATUS_TONE, RIDER_STATUS_TONE, SERVICE_COLOR, SERVICE_ICON, type Tone } from "@/lib/labels";
import { AlertTriangle, ArrowDown, ArrowUp, Ban, BadgeCheck, CheckCircle2, CircleDashed, Clock, Crown, FileClock, FileX, Gem, Medal, Minus, PauseCircle, PlayCircle, XCircle } from "lucide-react";
import { Badge } from "./ui/Badge";

export function OrderStatusBadge({ status, size }: { status: OrderStatus; size?: "sm" | "md" }) {
  const t = useT();
  return (
    <Badge tone={ORDER_STATUS_TONE[status]} icon={ORDER_STATUS_ICON[status]} size={size}>
      {label(t, "status", status)}
    </Badge>
  );
}

/** Service = identity (categorical color), shown as a colored mark beside neutral text. */
export function ServiceTag({ service, className, iconOnly }: { service: ServiceType; className?: string; iconOnly?: boolean }) {
  const t = useT();
  const Icon = SERVICE_ICON[service];
  return (
    <span className={cn("inline-flex items-center gap-2 text-[13px] text-ink-2", className)} title={iconOnly ? label(t, "service", service) : undefined}>
      <span className="grid size-6 shrink-0 place-items-center rounded-md" style={{ background: `color-mix(in oklab, ${SERVICE_COLOR[service]} 14%, transparent)`, color: SERVICE_COLOR[service] }}>
        <Icon className="size-3.5" aria-hidden />
      </span>
      {!iconOnly && <span className="truncate">{label(t, "service", service)}</span>}
    </span>
  );
}

export function RiderStatusBadge({ status, size }: { status: RiderStatus; size?: "sm" | "md" }) {
  const t = useT();
  return (
    <Badge tone={RIDER_STATUS_TONE[status]} dot pulse={status === "online" || status === "busy"} size={size}>
      {label(t, "rider", status)}
    </Badge>
  );
}

const DOC: Record<DocumentStatus, [Tone, typeof BadgeCheck]> = { approved: ["success", BadgeCheck], pending: ["warning", FileClock], rejected: ["danger", FileX] };
export function DocumentsBadge({ status, size }: { status: DocumentStatus; size?: "sm" | "md" }) {
  const t = useT();
  const [tone, icon] = DOC[status];
  return (
    <Badge tone={tone} icon={icon} size={size}>
      {label(t, "docs", status)}
    </Badge>
  );
}

const PAY: Record<PaymentStatus, [Tone, typeof CheckCircle2]> = { paid: ["success", CheckCircle2], pending: ["warning", Clock], refunded: ["neutral", ArrowDown] };
export function PaymentStatusBadge({ status, size }: { status: PaymentStatus; size?: "sm" | "md" }) {
  const t = useT();
  const [tone, icon] = PAY[status];
  return (
    <Badge tone={tone} icon={icon} size={size}>
      {label(t, "payment", status)}
    </Badge>
  );
}

const TIER: Record<LoyaltyTier, [string, typeof Medal]> = {
  silver: ["bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-500/15 dark:text-slate-300 dark:ring-slate-500/20", Medal],
  gold: ["bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/20", Crown],
  platinum: ["bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/20", Gem],
};
export function TierBadge({ tier, size = "md" }: { tier: LoyaltyTier; size?: "sm" | "md" }) {
  const t = useT();
  const [cls, Icon] = TIER[tier];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap ring-1 ring-inset", size === "sm" ? "h-5 px-2 text-[11px]" : "h-6 px-2.5 text-xs", cls)}>
      <Icon className="size-3.5" aria-hidden />
      {label(t, "tier", tier)}
    </span>
  );
}

export function AccountStatusBadge({ status, size }: { status: AccountStatus; size?: "sm" | "md" }) {
  const t = useT();
  return (
    <Badge tone={status === "active" ? "success" : "danger"} icon={status === "active" ? CheckCircle2 : Ban} size={size}>
      {label(t, "account", status)}
    </Badge>
  );
}

const STORE: Record<StoreStatus, [Tone, typeof CheckCircle2]> = { active: ["success", CheckCircle2], pending: ["warning", Clock], suspended: ["danger", Ban] };
export function StoreStatusBadge({ status, size }: { status: StoreStatus; size?: "sm" | "md" }) {
  const t = useT();
  const [tone, icon] = STORE[status];
  return (
    <Badge tone={tone} icon={icon} size={size}>
      {label(t, "store", status)}
    </Badge>
  );
}

const TICKET: Record<TicketStatus, [Tone, typeof CircleDashed]> = { open: ["warning", CircleDashed], "in-progress": ["info", Clock], resolved: ["success", CheckCircle2], closed: ["neutral", XCircle] };
export function TicketStatusBadge({ status, size }: { status: TicketStatus; size?: "sm" | "md" }) {
  const t = useT();
  const [tone, icon] = TICKET[status];
  return (
    <Badge tone={tone} icon={icon} size={size}>
      {label(t, "ticket", status)}
    </Badge>
  );
}

const PRIORITY: Record<TicketPriority, [Tone, typeof ArrowUp]> = { low: ["neutral", ArrowDown], medium: ["info", Minus], high: ["warning", ArrowUp], urgent: ["danger", AlertTriangle] };
export function PriorityBadge({ priority, size }: { priority: TicketPriority; size?: "sm" | "md" }) {
  const t = useT();
  const [tone, icon] = PRIORITY[priority];
  return (
    <Badge tone={tone} icon={icon} size={size}>
      {label(t, "priority", priority)}
    </Badge>
  );
}

const TXN: Record<TransactionStatus, [Tone, typeof CheckCircle2]> = { completed: ["success", CheckCircle2], pending: ["warning", Clock], failed: ["danger", XCircle] };
export function TransactionStatusBadge({ status, size }: { status: TransactionStatus; size?: "sm" | "md" }) {
  const t = useT();
  const [tone, icon] = TXN[status];
  return (
    <Badge tone={tone} icon={icon} size={size}>
      {label(t, "txnStatus", status)}
    </Badge>
  );
}

const PAYOUT: Record<PayoutStatus, [Tone, typeof CheckCircle2]> = { paid: ["success", CheckCircle2], processing: ["info", Clock], scheduled: ["neutral", FileClock] };
export function PayoutStatusBadge({ status, size }: { status: PayoutStatus; size?: "sm" | "md" }) {
  const t = useT();
  const [tone, icon] = PAYOUT[status];
  return (
    <Badge tone={tone} icon={icon} size={size}>
      {label(t, "payout", status)}
    </Badge>
  );
}

const PROMO: Record<PromotionStatus, [Tone, typeof PlayCircle]> = { active: ["success", PlayCircle], scheduled: ["info", Clock], paused: ["warning", PauseCircle], expired: ["neutral", XCircle] };
export function PromotionStatusBadge({ status, size }: { status: PromotionStatus; size?: "sm" | "md" }) {
  const t = useT();
  const [tone, icon] = PROMO[status];
  return (
    <Badge tone={tone} icon={icon} size={size}>
      {label(t, "promo", status)}
    </Badge>
  );
}
