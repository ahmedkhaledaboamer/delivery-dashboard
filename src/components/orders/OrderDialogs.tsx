import { useId, useState } from "react";
import { toast } from "sonner";
import { Check, MapPinOff, Star } from "lucide-react";
import { useAssignRider, useAvailableRiders, useCancelOrder } from "@/api/hooks";
import type { Order } from "@/api/types";
import { Avatar, Button, Code, ConfirmDialog, EmptyState, ErrorState, Field, Modal, Select, Skeleton } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label, VEHICLE_ICON } from "@/lib/labels";
import { CANCEL_REASONS, isolate } from "./utils";

/** Pick a nearby online rider (nearest first) and assign / reassign the order. */
export function AssignRiderModal({ order, open, onClose }: { order: Order; open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const f = useFormat();
  const riders = useAvailableRiders(order.id, open);
  const assign = useAssignRider();
  const [picked, setPicked] = useState<string | null>(null);

  const close = () => {
    setPicked(null);
    onClose();
  };
  const confirm = () => {
    if (!picked) return;
    assign.mutate(
      { orderId: order.id, riderId: picked },
      {
        onSuccess: (o) => {
          toast.success(t(order.riderId ? "orders.toastReassigned" : "orders.toastAssigned", { name: isolate(o.riderName ?? ""), code: isolate(o.code) }));
          close();
        },
        onError: () => toast.error(t("common.errorTitle")),
      },
    );
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={order.riderId ? t("orders.reassignTitle") : t("orders.assignTitle")}
      description={t("orders.assignBody", { code: isolate(order.code) })}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            {t("common.cancel")}
          </Button>
          <Button onClick={confirm} disabled={!picked} loading={assign.isPending}>
            {order.riderId ? t("orders.reassignConfirm") : t("orders.assignConfirm")}
          </Button>
        </>
      }
    >
      {riders.isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-[68px] rounded-xl" />
          ))}
        </div>
      ) : riders.isError ? (
        <ErrorState className="py-6" onRetry={() => riders.refetch()} />
      ) : !riders.data?.length ? (
        <EmptyState className="py-8" icon={<MapPinOff />} title={t("orders.noRidersTitle")} body={t("orders.noRidersBody")} />
      ) : (
        <div role="radiogroup" aria-label={t("orders.availableRiders")} className="-mx-1 flex max-h-[min(420px,55vh)] flex-col gap-2 overflow-y-auto px-1 py-1">
          <p className="text-xs font-medium text-ink-3">{t("orders.availableRidersHint", { n: riders.data.length })}</p>
          {riders.data.map((r, i) => {
            const active = picked === r.id;
            const VIcon = VEHICLE_ICON[r.vehicle];
            return (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPicked(r.id)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3 text-start transition-[background-color,border-color,box-shadow]",
                  active ? "border-brand bg-brand-soft/60 ring-4 ring-brand/10" : "border-line hover:border-line-strong hover:bg-subtle",
                )}
              >
                <Avatar name={r.name} initials={r.initials} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-ink">{r.name}</span>
                    {i === 0 && <span className="shrink-0 rounded-full bg-success-soft px-1.5 py-px text-[10px] font-semibold text-success">{t("orders.nearest")}</span>}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-3">
                    <span className="inline-flex items-center gap-1">
                      <VIcon className="size-3.5" aria-hidden />
                      {label(t, "vehicle", r.vehicle)}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <Star className="size-3 fill-current text-warning" aria-hidden />
                      <span className="tabular">{f.number(r.rating, 1)}</span>
                    </span>
                    <Code className="text-[11px] font-normal text-ink-3">{r.plate}</Code>
                  </div>
                </div>
                <div className="shrink-0 text-end">
                  <div className="tabular text-sm font-semibold text-ink">{f.km(r.distanceKm)}</div>
                  <div className="text-[11px] text-ink-3">{t("orders.toPickup")}</div>
                </div>
                <span
                  aria-hidden
                  className={cn("grid size-5 shrink-0 place-items-center rounded-full border transition-colors", active ? "border-brand bg-brand text-white" : "border-line-strong bg-surface")}
                >
                  {active && <Check className="size-3" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

/** Confirm cancellation with a reason (stored in English, shown translated). */
export function CancelOrderDialog({ order, open, onClose }: { order: Order; open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const f = useFormat();
  const id = useId();
  const cancel = useCancelOrder();
  const [reason, setReason] = useState<string>(CANCEL_REASONS[0].value);
  const refund = order.paymentMethod !== "cash" && order.paymentStatus === "paid";

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      danger
      loading={cancel.isPending}
      title={t("orders.cancelTitle", { code: isolate(order.code) })}
      description={t("orders.cancelBody")}
      confirmLabel={t("orders.cancelConfirm")}
      onConfirm={() =>
        cancel.mutate(
          { orderId: order.id, reason },
          {
            onSuccess: (o) => {
              toast.success(t("orders.toastCancelled", { code: isolate(o.code) }));
              onClose();
            },
            onError: () => toast.error(t("common.errorTitle")),
          },
        )
      }
    >
      <Field label={t("orders.cancelReason")} htmlFor={id}>
        <Select id={id} value={reason} onChange={(e) => setReason(e.target.value)} options={CANCEL_REASONS.map((r) => ({ value: r.value, label: t(`orders.reason.${r.key}`) }))} />
      </Field>
      <p className="mt-3 rounded-xl bg-subtle px-3 py-2.5 text-xs text-ink-2">
        {refund ? t("orders.cancelRefundNote", { amount: isolate(f.money(order.total, 2)), method: label(t, "method", order.paymentMethod) }) : t("orders.cancelNoRefundNote")}
      </p>
    </ConfirmDialog>
  );
}
