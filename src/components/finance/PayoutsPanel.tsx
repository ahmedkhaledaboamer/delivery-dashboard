import { useMemo, useState } from "react";
import { Link } from "react-router";
import { CheckCheck, Clock, Landmark } from "lucide-react";
import { toast } from "sonner";
import { useMarkPayoutPaid, usePayouts } from "@/api/hooks";
import type { Payout, PayoutStatus } from "@/api/types";
import { PayoutStatusBadge } from "@/components/badges";
import { Avatar, Button, ConfirmDialog, DataTable, DetailRow, EmptyState, ErrorState, Pagination, SegmentedControl, type Column } from "@/components/ui";
import { useT } from "@/i18n/context";
import { useFormat, type Format } from "@/lib/format";
import { label } from "@/lib/labels";
import { oneOf, useUrlParams } from "@/lib/url-state";

const STATUSES: PayoutStatus[] = ["scheduled", "processing", "paid"];
const PAGE_SIZE = 8;

const periodOf = (f: Format, p: Payout) => `${f.dateShort(p.periodStart)} – ${f.dateShort(p.periodEnd)}`;

/** Weekly rider payouts. Filters live in the URL: ?tab=payouts&pstatus=processing&ppage=2 */
export function PayoutsPanel() {
  const t = useT();
  const f = useFormat();
  const [params, setParams] = useUrlParams();
  const status = oneOf(params.get("pstatus"), STATUSES, "all");
  const page = Math.max(1, Number(params.get("ppage")) || 1);
  const query = usePayouts({ status, page, pageSize: PAGE_SIZE });
  const data = query.data;
  // Everything still waiting for a bank transfer — drives the reminder strip.
  const processing = usePayouts({ status: "processing", pageSize: 500 }).data;
  const processingTotal = processing?.items.reduce((s, p) => s + p.amount, 0) ?? 0;

  const [confirming, setConfirming] = useState<Payout | null>(null);
  const markPaid = useMarkPayoutPaid();
  const pendingId = markPaid.isPending ? markPaid.variables : undefined;

  const confirm = () => {
    if (!confirming) return;
    const payout = confirming;
    markPaid.mutate(payout.id, {
      onSuccess: () => {
        toast.success(t("finance.markPaidDone", { name: payout.riderName }));
        setConfirming(null);
      },
      onError: () => toast.error(t("finance.markPaidFailed")),
    });
  };

  const columns: Column<Payout>[] = useMemo(
    () => [
      {
        key: "rider",
        header: t("finance.colRider"),
        cell: (p) => (
          <Link to={`/riders/${p.riderId}`} aria-label={t("finance.openRider", { name: p.riderName })} className="group flex min-w-0 items-center gap-3 rounded-lg">
            <Avatar name={p.riderName} className="hidden sm:inline-grid" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink underline-offset-2 group-hover:text-brand group-hover:underline">{p.riderName}</p>
              <p className="tabular truncate text-xs text-ink-3 md:hidden">{periodOf(f, p)}</p>
            </div>
          </Link>
        ),
      },
      { key: "period", header: t("finance.colPeriod"), showFrom: "md", cell: (p) => <span className="tabular whitespace-nowrap">{periodOf(f, p)}</span> },
      { key: "deliveries", header: t("finance.colDeliveries"), align: "end", showFrom: "sm", cell: (p) => <span className="tabular">{f.number(p.deliveries)}</span> },
      {
        key: "amount",
        header: t("common.amount"),
        align: "end",
        cell: (p) => (
          <div className="flex flex-col items-end gap-1">
            <span className="tabular font-semibold whitespace-nowrap text-ink">{f.money(p.amount)}</span>
            <span className="sm:hidden">
              <PayoutStatusBadge status={p.status} size="sm" />
            </span>
          </div>
        ),
      },
      { key: "status", header: t("common.status"), showFrom: "sm", cell: (p) => <PayoutStatusBadge status={p.status} size="sm" /> },
      {
        key: "action",
        header: <span className="sr-only">{t("common.actions")}</span>,
        align: "end",
        width: "1%",
        cell: (p) =>
          p.status === "processing" ? (
            <Button
              size="xs"
              variant="soft"
              icon={<CheckCheck />}
              aria-label={t("finance.markPaidFor", { name: p.riderName })}
              loading={pendingId === p.id}
              onClick={() => setConfirming(p)}
            >
              <span className="hidden sm:inline">{t("finance.markPaid")}</span>
            </Button>
          ) : null,
      },
    ],
    [t, f, pendingId, setConfirming],
  );

  return (
    <div>
      <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl<PayoutStatus | "all">
          size="sm"
          ariaLabel={t("finance.payoutStatus")}
          className="self-start"
          value={status}
          onChange={(v) => setParams({ pstatus: v === "all" ? null : v, ppage: null })}
          options={[{ value: "all", label: t("common.all") }, ...STATUSES.map((s) => ({ value: s, label: label(t, "payout", s) }))]}
        />
        {processing && processing.total > 0 && status !== "processing" && (
          <p className="flex items-center gap-2 text-[13px] text-ink-2">
            <Clock className="size-4 shrink-0 text-info" aria-hidden />
            <span className="tabular">{t("finance.processingBanner", { n: f.number(processing.total), amount: f.money(processingTotal) })}</span>
            <button type="button" className="shrink-0 rounded-md font-medium text-brand hover:underline" onClick={() => setParams({ pstatus: "processing", ppage: null })}>
              {t("finance.showProcessing")}
            </button>
          </p>
        )}
      </div>

      {query.isError ? (
        <ErrorState className="border-t border-line" onRetry={() => query.refetch()} />
      ) : (
        <>
          <DataTable
            className="border-t border-line"
            columns={columns}
            rows={data?.items}
            rowKey={(p) => p.id}
            loading={query.isLoading}
            stale={query.isPlaceholderData}
            skeletonRows={PAGE_SIZE}
            empty={<EmptyState icon={<Landmark />} title={t("finance.payoutsEmptyTitle")} body={t("finance.payoutsEmptyBody")} />}
          />
          {data && data.total > 0 && (
            <Pagination
              className="border-t border-line"
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              onPageChange={(p) => setParams({ ppage: p === 1 ? null : p })}
            />
          )}
        </>
      )}

      <ConfirmDialog
        open={!!confirming}
        onClose={() => !markPaid.isPending && setConfirming(null)}
        onConfirm={confirm}
        loading={markPaid.isPending}
        title={t("finance.markPaidTitle")}
        description={confirming ? t("finance.markPaidBody", { amount: f.money(confirming.amount), name: confirming.riderName }) : undefined}
        confirmLabel={t("finance.markPaidConfirm")}
      >
        {confirming && (
          <dl className="divide-y divide-line rounded-xl border border-line bg-subtle/50 px-4">
            <DetailRow label={t("finance.colRider")}>{confirming.riderName}</DetailRow>
            <DetailRow label={t("finance.colPeriod")}>
              <span className="tabular">{periodOf(f, confirming)}</span>
            </DetailRow>
            <DetailRow label={t("finance.colDeliveries")}>
              <span className="tabular">{f.number(confirming.deliveries)}</span>
            </DetailRow>
            <DetailRow label={t("common.amount")}>
              <span className="tabular text-base font-semibold">{f.money(confirming.amount)}</span>
            </DetailRow>
          </dl>
        )}
      </ConfirmDialog>
    </div>
  );
}
