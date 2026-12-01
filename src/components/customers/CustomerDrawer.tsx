import { useState } from "react";
import { toast } from "sonner";
import { Ban, CalendarClock, Coins, Mail, MapPin, Phone, Receipt, ShoppingBag, UserCheck, UserX, Wallet } from "lucide-react";
import { useCustomer, useSetCustomerStatus } from "@/api/hooks";
import { zoneById } from "@/api/mock";
import { AccountStatusBadge, TierBadge } from "@/components/badges";
import { Avatar, Button, buttonClasses, ConfirmDialog, Drawer, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { useFormat } from "@/lib/format";
import { ContactRow, DrawerSection, MiniStat, Notice, RecentOrdersList } from "@/components/drawer-parts";

const noop = () => {};

/** Customer profile side sheet, driven by `?customer=<id>`. */
export function CustomerDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { t, lang } = useI18n();
  const f = useFormat();
  const query = useCustomer(id ?? undefined);
  const setStatus = useSetCustomerStatus();
  const [confirming, setConfirming] = useState(false);
  const c = query.data && query.data.id === id ? query.data : undefined;
  const blocked = c?.status === "blocked";

  const toggleBlock = () => {
    if (!c) return;
    const next = blocked ? "active" : "blocked";
    setStatus.mutate(
      { id: c.id, status: next },
      {
        onSuccess: () => {
          toast.success(t(next === "blocked" ? "customers.toastBlocked" : "customers.toastUnblocked", { name: c.name }));
          setConfirming(false);
        },
        onError: () => toast.error(t("customers.toastError")),
      },
    );
  };

  const notFound = query.isError && query.error instanceof Error && /not found/i.test(query.error.message);

  return (
    <>
      <Drawer
        open={!!id}
        // While the confirm dialog is up, Esc should only close the dialog.
        onClose={confirming ? noop : onClose}
        title={c ? c.name : query.isError ? t("customers.notFoundTitle") : <span className="inline-block h-6 w-44 animate-pulse rounded-lg bg-muted align-middle" />}
        subtitle={c ? t("customers.since", { date: f.date(c.joinedAt) }) : undefined}
        footer={
          c && (
            <>
              <a href={`tel:${c.phone.replace(/\s+/g, "")}`} className={buttonClasses("secondary", "md", "me-auto")}>
                <Phone />
                {t("common.call")}
              </a>
              {blocked ? (
                <Button icon={<UserCheck />} onClick={() => setConfirming(true)}>
                  {t("customers.unblock")}
                </Button>
              ) : (
                <Button variant="danger-soft" icon={<Ban />} onClick={() => setConfirming(true)}>
                  {t("customers.block")}
                </Button>
              )}
            </>
          )
        }
      >
        {query.isError ? (
          notFound ? (
            <EmptyState icon={<UserX />} title={t("customers.notFoundTitle")} body={t("customers.notFoundBody")} />
          ) : (
            <ErrorState onRetry={() => query.refetch()} />
          )
        ) : !c ? (
          <div className="flex flex-col gap-4 p-6" aria-busy="true">
            <div className="flex items-center gap-4">
              <Skeleton className="size-14 rounded-full" />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-48" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-[66px] rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-40 rounded-xl" />
          </div>
        ) : (
          <div className="divide-y divide-line">
            <div className="flex flex-col gap-4 px-6 py-5">
              <div className="flex items-center gap-4">
                <Avatar name={c.name} initials={c.initials} size="lg" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <TierBadge tier={c.tier} />
                    <AccountStatusBadge status={c.status} />
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-3">
                    <MapPin className="size-3.5 shrink-0" aria-hidden />
                    {zoneById(c.zoneId).name[lang]}
                  </p>
                </div>
              </div>
              {blocked && (
                <Notice tone="danger" icon={Ban}>
                  {t("customers.blockedBanner")}
                </Notice>
              )}
              <div className="grid grid-cols-2 gap-3">
                <MiniStat icon={ShoppingBag} label={t("customers.statOrders")} value={f.number(c.ordersCount)} />
                <MiniStat icon={Receipt} label={t("customers.statSpent")} value={f.money(c.totalSpent)} />
                <MiniStat label={t("customers.statAvgOrder")} value={c.ordersCount ? f.money(c.totalSpent / c.ordersCount) : "—"} />
                <MiniStat
                  icon={CalendarClock}
                  label={t("customers.statLastOrder")}
                  value={c.lastOrderAt ? <span title={f.fullDateTime(c.lastOrderAt)}>{f.relative(c.lastOrderAt)}</span> : "—"}
                />
              </div>
            </div>

            <DrawerSection title={t("customers.loyaltyTitle")}>
              <div className="grid grid-cols-2 gap-3">
                <MiniStat icon={Coins} label={t("customers.points")} value={f.number(c.points)} />
                <MiniStat icon={Wallet} label={t("customers.wallet")} value={f.money(c.walletBalance)} />
              </div>
            </DrawerSection>

            <DrawerSection title={t("customers.contactTitle")}>
              <div className="flex flex-col">
                <ContactRow icon={Mail} label={t("common.email")} value={c.email} href={`mailto:${c.email}`} copyLabel={t("customers.copyEmail")} />
                <ContactRow icon={Phone} label={t("common.phone")} value={c.phone} href={`tel:${c.phone.replace(/\s+/g, "")}`} copyLabel={t("customers.copyPhone")} />
              </div>
            </DrawerSection>

            <DrawerSection title={t("customers.recentTitle")}>
              <RecentOrdersList customerId={c.id} emptyText={t("customers.recentEmpty")} />
            </DrawerSection>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={confirming && !!c}
        onClose={() => !setStatus.isPending && setConfirming(false)}
        onConfirm={toggleBlock}
        loading={setStatus.isPending}
        danger={!blocked}
        title={c ? t(blocked ? "customers.unblockTitle" : "customers.blockTitle", { name: c.name }) : ""}
        description={t(blocked ? "customers.unblockBody" : "customers.blockBody")}
        confirmLabel={t(blocked ? "customers.unblock" : "customers.block")}
      />
    </>
  );
}
