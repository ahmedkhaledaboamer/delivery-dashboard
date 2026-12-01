import { ArrowLeftRight, Banknote, Download, HandCoins, Landmark, PiggyBank, Undo2 } from "lucide-react";
import { useFinance } from "@/api/hooks";
import type { PaymentMethod, RangeKey } from "@/api/types";
import { ChartFrame, Legend, MiniTable } from "@/components/charts/ChartFrame";
import { SegmentedBar } from "@/components/charts/parts";
import { TrendChart } from "@/components/charts/TrendChart";
import { PayoutsPanel } from "@/components/finance/PayoutsPanel";
import { TransactionsPanel } from "@/components/finance/TransactionsPanel";
import { oneOf, useUrlParams } from "@/lib/url-state";
import { Button, Card, ErrorState, PageHeader, SegmentedControl, Skeleton, StatCard, Tabs } from "@/components/ui";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { downloadCsv } from "@/lib/csv";
import { change, useFormat } from "@/lib/format";
import { label, SERVICE_COLOR, SERVICES } from "@/lib/labels";

const RANGES: RangeKey[] = ["today", "7d", "30d"];
const TABS = ["transactions", "payouts"] as const;
type Tab = (typeof TABS)[number];

/** Payment methods are categorical: fixed chart slots, never reordered. */
const METHODS: PaymentMethod[] = ["card", "cash", "wallet"];
const METHOD_COLOR: Record<PaymentMethod, string> = { card: "var(--series-1)", cash: "var(--series-2)", wallet: "var(--series-3)" };

const GROSS_COLOR = "var(--series-1)";
const PAYOUTS_COLOR = "var(--series-2)";

export default function FinancePage() {
  const t = useT();
  const f = useFormat();
  const [params, setParams] = useUrlParams();
  const range = oneOf(params.get("range"), RANGES, "7d");
  const tab: Tab = oneOf(params.get("tab"), TABS, "transactions");
  const finance = useFinance(range);
  const d = finance.data;
  const stale = finance.isPlaceholderData;

  const xLabel = (iso: string) => (range === "today" ? f.hour(iso) : range === "7d" ? f.weekday(iso) : f.dateShort(iso));
  const xTooltip = (iso: string) => (range === "today" ? f.time(iso) : f.date(iso));
  const vsLabel = range === "today" ? t("common.vsYesterday") : t("common.vsPrevious");

  const totals = d ? d.series.reduce((s, b) => ({ gross: s.gross + b.gross, payouts: s.payouts + b.payouts }), { gross: 0, payouts: 0 }) : null;
  const methodTotal = d ? METHODS.reduce((s, m) => s + d.byMethod[m], 0) || 1 : 1;
  const serviceTotal = d ? SERVICES.reduce((s, k) => s + d.byService[k], 0) || 1 : 1;

  const exportCsv = () => {
    if (!d) return;
    downloadCsv(`apex-aora-finance-${range}`, [
      [t("common.date"), t("finance.seriesGross"), t("finance.seriesPayouts"), t("finance.seriesNet")],
      ...d.series.map((s) => [range === "today" ? f.dateTime(s.bucket) : f.date(s.bucket), s.gross, s.payouts, s.gross - s.payouts]),
    ]);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        className="mb-0"
        title={t("finance.title")}
        subtitle={t("finance.subtitle")}
        actions={
          <>
            <SegmentedControl<RangeKey>
              value={range}
              onChange={(v) => setParams({ range: v === "7d" ? null : v })}
              ariaLabel={t("finance.period")}
              options={[
                { value: "today", label: t("common.today") },
                { value: "7d", label: t("common.last7Days") },
                { value: "30d", label: t("common.last30Days") },
              ]}
            />
            <Button variant="secondary" icon={<Download />} onClick={exportCsv} disabled={!d} aria-label={t("common.exportCsv")}>
              <span className="hidden sm:inline">{t("common.exportCsv")}</span>
            </Button>
          </>
        }
      />

      {finance.isError ? (
        <Card>
          <ErrorState onRetry={() => finance.refetch()} />
        </Card>
      ) : (
        <>
          {/* KPI row */}
          <div className={cn("grid grid-cols-1 gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-4", stale && "opacity-60")}>
            <StatCard
              loading={!d}
              label={t("finance.kpiGross")}
              icon={<Banknote />}
              value={d ? f.money(d.gross.value) : ""}
              delta={d ? change(d.gross.value, d.gross.previous) : null}
              deltaLabel={vsLabel}
              spark={d?.gross.spark}
            />
            <StatCard
              loading={!d}
              label={t("finance.kpiNet")}
              icon={<PiggyBank />}
              value={d ? f.money(d.net.value) : ""}
              delta={d ? change(d.net.value, d.net.previous) : null}
              deltaLabel={vsLabel}
              spark={d?.net.spark}
            />
            <StatCard
              loading={!d}
              label={t("finance.kpiPayouts")}
              icon={<HandCoins />}
              value={d ? f.money(d.payouts.value) : ""}
              delta={d ? change(d.payouts.value, d.payouts.previous) : null}
              deltaLabel={vsLabel}
              spark={d?.payouts.spark}
            />
            <StatCard
              loading={!d}
              label={t("finance.kpiRefunds")}
              icon={<Undo2 />}
              value={d ? f.money(d.refunds.value) : ""}
              delta={d ? change(d.refunds.value, d.refunds.previous) : null}
              deltaLabel={vsLabel}
              goodWhen="down"
              spark={d?.refunds.spark}
            />
          </div>

          {/* Trend + mixes. The mixes sit beside the trend only when the side column is wide enough for money legends. */}
          <div className="grid grid-cols-1 gap-4 2xl:grid-cols-3">
            <ChartFrame
              className="2xl:col-span-2"
              title={t("finance.trendTitle")}
              subtitle={t("finance.trendSubtitle")}
              legend={
                <Legend
                  items={[
                    { label: t("finance.seriesGross"), color: GROSS_COLOR, shape: "line", value: totals ? f.money(totals.gross) : "—" },
                    { label: t("finance.seriesPayouts"), color: PAYOUTS_COLOR, shape: "line", value: totals ? f.money(totals.payouts) : "—" },
                  ]}
                />
              }
              chart={
                d ? (
                  <div className={cn("transition-opacity", stale && "opacity-60")}>
                    <TrendChart
                      height={320}
                      data={d.series}
                      xKey="bucket"
                      series={[
                        { key: "gross", label: t("finance.seriesGross"), color: GROSS_COLOR },
                        { key: "payouts", label: t("finance.seriesPayouts"), color: PAYOUTS_COLOR },
                      ]}
                      formatX={xLabel}
                      formatXTooltip={xTooltip}
                      formatY={(v) => f.compact(v)}
                      formatValue={(v) => f.money(v)}
                    />
                  </div>
                ) : (
                  <Skeleton className="h-[320px] w-full" />
                )
              }
              table={
                d && (
                  <MiniTable
                    head={[t("common.date"), t("finance.seriesGross"), t("finance.seriesPayouts"), t("finance.seriesNet")]}
                    rows={d.series.map((s) => [xTooltip(s.bucket), f.money(s.gross), f.money(s.payouts), f.money(s.gross - s.payouts)])}
                  />
                )
              }
            />

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 2xl:flex 2xl:flex-col">
              <ChartFrame
                title={t("finance.methodsTitle")}
                subtitle={t("finance.methodsSubtitle")}
                chart={
                  d ? (
                    <SegmentedBar
                      className={cn("transition-opacity 2xl:[&_ul]:grid-cols-1", stale && "opacity-60")}
                      parts={METHODS.map((m) => ({ key: m, label: label(t, "method", m), value: d.byMethod[m], color: METHOD_COLOR[m] }))}
                      formatShare={(x) => f.percent(x)}
                      formatValue={(n) => f.compactMoney(n)}
                    />
                  ) : (
                    <Skeleton className="h-24 w-full" />
                  )
                }
                table={
                  d && (
                    <MiniTable
                      head={[t("finance.method"), t("common.amount"), t("finance.share")]}
                      rows={METHODS.map((m) => [label(t, "method", m), f.money(d.byMethod[m]), f.percent(d.byMethod[m] / methodTotal)])}
                    />
                  )
                }
              />
              <ChartFrame
                className="2xl:flex-1"
                title={t("finance.servicesTitle")}
                subtitle={t("finance.servicesSubtitle")}
                chart={
                  d ? (
                    <SegmentedBar
                      className={cn("transition-opacity 2xl:[&_ul]:grid-cols-1", stale && "opacity-60")}
                      parts={SERVICES.map((s) => ({ key: s, label: label(t, "service", s), value: d.byService[s], color: SERVICE_COLOR[s] }))}
                      formatShare={(x) => f.percent(x)}
                      formatValue={(n) => f.compactMoney(n)}
                    />
                  ) : (
                    <Skeleton className="h-24 w-full" />
                  )
                }
                table={
                  d && (
                    <MiniTable
                      head={[t("common.service"), t("common.amount"), t("finance.share")]}
                      rows={SERVICES.map((s) => [label(t, "service", s), f.money(d.byService[s]), f.percent(d.byService[s] / serviceTotal)])}
                    />
                  )
                }
              />
            </div>
          </div>
        </>
      )}

      {/* Ledger */}
      <Card className="overflow-hidden">
        <Tabs<Tab>
          className="px-3"
          value={tab}
          onChange={(v) => setParams({ tab: v === "transactions" ? null : v })}
          options={[
            { value: "transactions", label: t("finance.tabTransactions"), icon: <ArrowLeftRight /> },
            { value: "payouts", label: t("finance.tabPayouts"), icon: <Landmark /> },
          ]}
        />
        <div role="tabpanel" aria-label={tab === "transactions" ? t("finance.tabTransactions") : t("finance.tabPayouts")}>
          {tab === "transactions" ? <TransactionsPanel /> : <PayoutsPanel />}
        </div>
      </Card>
    </div>
  );
}
