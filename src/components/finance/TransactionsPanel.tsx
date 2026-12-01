import { useDeferredValue, useMemo } from "react";
import { Link } from "react-router";
import { CreditCard, Landmark, ReceiptText, Undo2, WalletCards, type LucideIcon } from "lucide-react";
import { useTransactions } from "@/api/hooks";
import type { Transaction, TransactionStatus, TransactionType } from "@/api/types";
import { TransactionStatusBadge } from "@/components/badges";
import { Button, Code, DataTable, EmptyState, ErrorState, Pagination, SearchInput, Select, type Column } from "@/components/ui";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";
import { oneOf, useUrlParams } from "@/lib/url-state";

const TYPES: TransactionType[] = ["payment", "refund", "payout", "topup"];
const STATUSES: TransactionStatus[] = ["completed", "pending", "failed"];
const PAGE_SIZE = 10;

const TYPE_ICON: Record<TransactionType, LucideIcon> = {
  payment: CreditCard,
  refund: Undo2,
  payout: Landmark,
  topup: WalletCards,
};

/** Transactions ledger. Filters live in the URL: ?type=refund&status=failed&q=TXN&page=2 */
export function TransactionsPanel() {
  const t = useT();
  const f = useFormat();
  const [params, setParams] = useUrlParams();
  const type = oneOf(params.get("type"), TYPES, "all");
  const status = oneOf(params.get("status"), STATUSES, "all");
  const q = params.get("q") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const search = useDeferredValue(q.trim());

  const query = useTransactions({ type, status, q: search || undefined, page, pageSize: PAGE_SIZE });
  const data = query.data;
  const hasFilters = type !== "all" || status !== "all" || q !== "";
  const clearFilters = () => setParams({ type: null, status: null, q: null, page: null });

  const columns: Column<Transaction>[] = useMemo(
    () => [
      {
        key: "transaction",
        header: t("finance.colTransaction"),
        cell: (x) => {
          const Icon = TYPE_ICON[x.type];
          return (
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-subtle text-ink-2 ring-1 ring-line ring-inset">
                <Icon className="size-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <Code className="text-[13px]">{x.code}</Code>
                <p className="truncate text-xs text-ink-3">
                  {label(t, "txn", x.type)}
                  <span className="sm:hidden"> · {f.dateShort(x.createdAt)}</span>
                </p>
              </div>
            </div>
          );
        },
      },
      {
        key: "party",
        header: t("finance.colParty"),
        showFrom: "md",
        cell: (x) => <span className="block max-w-48 truncate text-ink">{x.party}</span>,
      },
      {
        key: "order",
        header: t("finance.colOrder"),
        showFrom: "lg",
        cell: (x) =>
          x.orderCode ? (
            <Link
              to={`/orders?q=${encodeURIComponent(x.orderCode)}`}
              aria-label={t("finance.findOrder", { code: x.orderCode })}
              className="rounded-md text-[13px] font-medium text-brand underline-offset-2 hover:underline"
            >
              <Code className="text-brand">{x.orderCode}</Code>
            </Link>
          ) : (
            <span className="text-ink-3">—</span>
          ),
      },
      { key: "method", header: t("finance.colMethod"), showFrom: "xl", cell: (x) => label(t, "method", x.method) },
      { key: "date", header: t("finance.colDate"), showFrom: "sm", cell: (x) => <span className="tabular whitespace-nowrap">{f.dateTime(x.createdAt)}</span> },
      { key: "status", header: t("common.status"), showFrom: "sm", cell: (x) => <TransactionStatusBadge status={x.status} size="sm" /> },
      {
        key: "amount",
        header: t("finance.colAmount"),
        align: "end",
        cell: (x) => (
          <div className="flex flex-col items-end gap-1">
            {/* The sign carries the direction; green only reinforces money coming in. */}
            <span className={cn("tabular font-semibold whitespace-nowrap", x.amount > 0 ? "text-success" : "text-ink")}>{f.signedMoney(x.amount)}</span>
            <span className="sm:hidden">
              <TransactionStatusBadge status={x.status} size="sm" />
            </span>
          </div>
        ),
      },
    ],
    [t, f],
  );

  return (
    <div>
      <div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center">
        <SearchInput
          className="lg:max-w-sm lg:flex-1"
          value={q}
          onChange={(v) => setParams({ q: v, page: null })}
          placeholder={t("finance.searchTransactions")}
        />
        <div className="grid grid-cols-2 gap-3 lg:flex lg:items-center">
          <Select
            aria-label={t("finance.filterType")}
            className="lg:w-44"
            value={type}
            onChange={(e) => setParams({ type: e.target.value === "all" ? null : e.target.value, page: null })}
            options={[{ value: "all", label: t("finance.allTypes") }, ...TYPES.map((v) => ({ value: v, label: label(t, "txn", v) }))]}
          />
          <Select
            aria-label={t("finance.filterStatus")}
            className="lg:w-44"
            value={status}
            onChange={(e) => setParams({ status: e.target.value === "all" ? null : e.target.value, page: null })}
            options={[{ value: "all", label: t("finance.allStatuses") }, ...STATUSES.map((v) => ({ value: v, label: label(t, "txnStatus", v) }))]}
          />
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" className="self-start lg:self-auto" onClick={clearFilters}>
            {t("common.clearFilters")}
          </Button>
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
            rowKey={(x) => x.id}
            loading={query.isLoading}
            stale={query.isPlaceholderData || search !== q.trim()}
            skeletonRows={PAGE_SIZE}
            empty={
              <EmptyState
                icon={<ReceiptText />}
                title={t("finance.transactionsEmptyTitle")}
                body={t("finance.transactionsEmptyBody")}
                action={
                  hasFilters ? (
                    <Button variant="secondary" size="sm" onClick={clearFilters}>
                      {t("common.clearFilters")}
                    </Button>
                  ) : undefined
                }
              />
            }
          />
          {data && data.total > 0 && (
            <Pagination
              className="border-t border-line"
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              onPageChange={(p) => setParams({ page: p === 1 ? null : p })}
            />
          )}
        </>
      )}
    </div>
  );
}
