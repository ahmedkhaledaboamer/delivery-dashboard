import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Check, ChevronRight, Copy, Package, type LucideIcon } from "lucide-react";
import { useOrders } from "@/api/hooks";
import { OrderStatusBadge, ServiceTag } from "@/components/badges";
import { Code, ErrorState, IconButton, Skeleton } from "@/components/ui";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";

/** Titled block inside a drawer. */
export function DrawerSection({ title, action, children, className }: { title: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("px-6 py-5", className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-[13px] font-semibold tracking-tight text-ink">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Small metric tile (label over value) for drawer stat grids. */
export function MiniStat({ label, value, icon: Icon, className }: { label: ReactNode; value: ReactNode; icon?: LucideIcon; className?: string }) {
  return (
    <div className={cn("min-w-0 rounded-xl border border-line bg-subtle/50 px-3.5 py-3", className)}>
      <p className="flex items-center gap-1.5 truncate text-xs text-ink-3">
        {Icon && <Icon className="size-3.5 shrink-0" aria-hidden />}
        {label}
      </p>
      <p className="tabular mt-1 truncate text-[15px] font-semibold tracking-tight text-ink">{value}</p>
    </div>
  );
}

/** Tinted notice strip (blocked account, pending approval…). Icon + text, never color alone. */
export function Notice({ tone, icon: Icon, children, className }: { tone: "warning" | "danger" | "info"; icon: LucideIcon; children: ReactNode; className?: string }) {
  const cls = { warning: "bg-warning-soft text-warning ring-warning/20", danger: "bg-danger-soft text-danger ring-danger/15", info: "bg-info-soft text-info ring-info/15" }[tone];
  return (
    <div role="status" className={cn("flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-[13px] font-medium ring-1 ring-inset", cls, className)}>
      <Icon className="mt-px size-4 shrink-0" aria-hidden />
      <p>{children}</p>
    </div>
  );
}

/** Copies a value to the clipboard; the icon flips to a check for a moment. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(id);
  }, [copied]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(t("common.copied"));
    } catch {
      toast.error(t("customers.copyFailed"));
    }
  };
  return (
    <IconButton label={copied ? t("common.copied") : label} size="icon-sm" onClick={copy} className={cn(copied && "text-success hover:text-success")}>
      {copied ? <Check /> : <Copy />}
    </IconButton>
  );
}

/** Contact line: icon tile · label/value (value LTR, optionally a link) · copy button. */
export function ContactRow({ icon: Icon, label, value, href, copyLabel }: { icon: LucideIcon; label: ReactNode; value: string; href?: string; copyLabel?: string }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-subtle text-ink-2 ring-1 ring-line ring-inset">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-ink-3">{label}</p>
        {href ? (
          <a href={href} dir="ltr" className="tabular inline-block max-w-full truncate align-bottom text-[13px] font-medium text-ink hover:text-brand">
            {value}
          </a>
        ) : (
          <span dir="ltr" className="tabular inline-block max-w-full truncate align-bottom text-[13px] font-medium text-ink">
            {value}
          </span>
        )}
      </div>
      {copyLabel && <CopyButton value={value} label={copyLabel} />}
    </div>
  );
}

/** Latest orders for a customer or a store, each linking to /orders/<id>. */
export function RecentOrdersList({ customerId, storeId, emptyText, pageSize = 5 }: { customerId?: string; storeId?: string; emptyText: string; pageSize?: number }) {
  const f = useFormat();
  const orders = useOrders({ customerId, storeId, pageSize });
  if (orders.isError) return <ErrorState className="py-6" onRetry={() => orders.refetch()} />;
  if (orders.isLoading)
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-14 rounded-xl" />
        ))}
      </div>
    );
  const items = orders.data?.items ?? [];
  if (!items.length)
    return (
      <p className="flex items-center gap-2 rounded-xl border border-dashed border-line px-4 py-6 text-[13px] text-ink-3">
        <Package className="size-4 shrink-0" aria-hidden />
        {emptyText}
      </p>
    );
  return (
    <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line">
      {items.map((o) => (
        <li key={o.id}>
          <Link to={`/orders/${o.id}`} className="group flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-subtle focus-visible:bg-subtle">
            <ServiceTag service={o.service} iconOnly />
            <div className="min-w-0 flex-1">
              <Code className="text-[13px]">{o.code}</Code>
              <p className="truncate text-xs text-ink-3">{f.dateTime(o.createdAt)}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="tabular text-[13px] font-semibold text-ink">{f.money(o.total)}</span>
              <OrderStatusBadge status={o.status} size="sm" />
            </div>
            <ChevronRight className="size-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
