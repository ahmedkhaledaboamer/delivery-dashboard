import { useState } from "react";
import { toast } from "sonner";
import { Ban, Banknote, CalendarDays, CheckCircle2, Clock, Mail, MapPin, Package, Percent, Phone, Receipt, RotateCcw, Store as StoreIcon } from "lucide-react";
import { useSetStoreStatus, useStore } from "@/api/hooks";
import { zoneById } from "@/api/mock";
import type { StoreStatus } from "@/api/types";
import { StoreStatusBadge } from "@/components/badges";
import { ContactRow, DrawerSection, MiniStat, Notice, RecentOrdersList } from "@/components/drawer-parts";
import { RatingValue } from "@/components/riders/parts";
import { Button, buttonClasses, ConfirmDialog, DetailRow, Drawer, EmptyState, ErrorState, Person, Skeleton } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";
import { CategoryTile } from "./StoreCard";

type Action = "approve" | "suspend" | "reactivate";
const NEXT: Record<Action, StoreStatus> = { approve: "active", suspend: "suspended", reactivate: "active" };
const noop = () => {};

/** Store details side sheet, driven by `?store=<id>`. */
export function StoreDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { t, lang } = useI18n();
  const f = useFormat();
  const query = useStore(id ?? undefined);
  const setStatus = useSetStoreStatus();
  const [action, setAction] = useState<Action | null>(null);
  const s = query.data && query.data.id === id ? query.data : undefined;

  const run = () => {
    if (!s || !action) return;
    const toastKey = { approve: "stores.toastApproved", suspend: "stores.toastSuspended", reactivate: "stores.toastReactivated" }[action];
    setStatus.mutate(
      { id: s.id, status: NEXT[action] },
      {
        onSuccess: () => {
          toast.success(t(toastKey, { name: s.name }));
          setAction(null);
        },
        onError: () => toast.error(t("stores.toastError")),
      },
    );
  };

  const dialog =
    s && action
      ? {
          approve: { title: t("stores.approveTitle", { name: s.name }), body: t("stores.approveBody"), cta: t("stores.approve"), danger: false },
          suspend: { title: t("stores.suspendTitle", { name: s.name }), body: t("stores.suspendBody"), cta: t("stores.suspend"), danger: true },
          reactivate: { title: t("stores.reactivateTitle", { name: s.name }), body: t("stores.reactivateBody"), cta: t("stores.reactivate"), danger: false },
        }[action]
      : null;

  const notFound = query.isError && query.error instanceof Error && /not found/i.test(query.error.message);

  return (
    <>
      <Drawer
        open={!!id}
        // While the confirm dialog is up, Esc should only close the dialog.
        onClose={action ? noop : onClose}
        title={s ? s.name : query.isError ? t("stores.notFoundTitle") : <span className="inline-block h-6 w-44 animate-pulse rounded-lg bg-muted align-middle" />}
        subtitle={s ? `${label(t, "category", s.category)} · ${zoneById(s.zoneId).name[lang]}` : undefined}
        footer={
          s && (
            <>
              <a href={`tel:${s.phone.replace(/\s+/g, "")}`} className={buttonClasses("secondary", "md", "me-auto")}>
                <Phone />
                {t("common.call")}
              </a>
              {s.status === "pending" && (
                <Button icon={<CheckCircle2 />} onClick={() => setAction("approve")}>
                  {t("stores.approve")}
                </Button>
              )}
              {s.status === "active" && (
                <Button variant="danger-soft" icon={<Ban />} onClick={() => setAction("suspend")}>
                  {t("stores.suspend")}
                </Button>
              )}
              {s.status === "suspended" && (
                <Button icon={<RotateCcw />} onClick={() => setAction("reactivate")}>
                  {t("stores.reactivate")}
                </Button>
              )}
            </>
          )
        }
      >
        {query.isError ? (
          notFound ? (
            <EmptyState icon={<StoreIcon />} title={t("stores.notFoundTitle")} body={t("stores.notFoundBody")} />
          ) : (
            <ErrorState onRetry={() => query.refetch()} />
          )
        ) : !s ? (
          <div className="flex flex-col gap-4 p-6" aria-busy="true">
            <div className="flex items-center gap-4">
              <Skeleton className="size-14 rounded-2xl" />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-4 w-40" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-[66px] rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-48 rounded-xl" />
          </div>
        ) : (
          <div className="divide-y divide-line">
            <div className="flex flex-col gap-4 px-6 py-5">
              <div className="flex items-center gap-4">
                <CategoryTile category={s.category} size="lg" />
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
                  <StoreStatusBadge status={s.status} />
                  {s.ordersCount > 0 && <RatingValue rating={s.rating} className="text-sm" />}
                </div>
              </div>
              {s.status === "pending" && (
                <Notice tone="warning" icon={Clock}>
                  {t("stores.pendingBanner")}
                </Notice>
              )}
              {s.status === "suspended" && (
                <Notice tone="danger" icon={Ban}>
                  {t("stores.suspendedBanner")}
                </Notice>
              )}
              <div className="grid grid-cols-2 gap-3">
                <MiniStat icon={Package} label={t("stores.metricDeliveries")} value={f.number(s.ordersCount)} />
                <MiniStat icon={Banknote} label={t("stores.metricFees")} value={f.money(s.revenue)} />
                <MiniStat icon={Receipt} label={t("stores.metricAvgFee")} value={s.ordersCount ? f.money(s.revenue / s.ordersCount, 2) : "—"} />
                <MiniStat icon={Percent} label={t("stores.metricCommission")} value={f.percent(s.commissionRate)} />
              </div>
            </div>

            <DrawerSection title={t("stores.detailsTitle")}>
              <dl className="divide-y divide-line">
                <DetailRow label={t("stores.owner")}>
                  <Person name={s.ownerName} size="xs" className="justify-end" />
                </DetailRow>
                <DetailRow label={t("stores.category")}>{label(t, "category", s.category)}</DetailRow>
                <DetailRow label={t("common.zone")}>{zoneById(s.zoneId).name[lang]}</DetailRow>
                <DetailRow label={t("common.joined")}>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 text-ink-3" aria-hidden />
                    {f.date(s.joinedAt)}
                  </span>
                </DetailRow>
              </dl>
              <div className="mt-3 flex flex-col border-t border-line pt-2">
                <ContactRow icon={Mail} label={t("common.email")} value={s.email} href={`mailto:${s.email}`} copyLabel={t("customers.copyEmail")} />
                <ContactRow icon={Phone} label={t("common.phone")} value={s.phone} href={`tel:${s.phone.replace(/\s+/g, "")}`} copyLabel={t("customers.copyPhone")} />
                <ContactRow icon={MapPin} label={t("common.address")} value={s.address} copyLabel={t("common.copy")} />
              </div>
            </DrawerSection>

            <DrawerSection title={t("stores.recentTitle")}>
              <RecentOrdersList storeId={s.id} emptyText={t("stores.recentEmpty")} />
            </DrawerSection>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={!!dialog}
        onClose={() => !setStatus.isPending && setAction(null)}
        onConfirm={run}
        loading={setStatus.isPending}
        danger={dialog?.danger}
        title={dialog?.title}
        description={dialog?.body}
        confirmLabel={dialog?.cta}
      />
    </>
  );
}
