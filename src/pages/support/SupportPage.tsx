import { useDeferredValue, useMemo, useRef, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { CheckCircle2, CircleDashed, Clock, Timer } from "lucide-react";
import { useTicketCounts, useTickets } from "@/api/hooks";
import type { TicketListParams } from "@/api/mock";
import type { TicketStatus } from "@/api/types";
import { averageFirstResponse, byUpdatedDesc, parseFilter, TICKET_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUSES } from "@/components/support/helpers";
import { NoTicketSelected, TicketConversation } from "@/components/support/TicketConversation";
import { TicketList } from "@/components/support/TicketList";
import { Card, PageHeader, StatCard, Tabs } from "@/components/ui";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";

type Patch = Partial<Record<"ticket" | "status" | "priority" | "category" | "q", string | null>>;

export default function SupportPage() {
  const t = useT();
  const f = useFormat();
  const [params, setParams] = useSearchParams();

  const ticketId = params.get("ticket") ?? undefined;
  const status = parseFilter<TicketStatus>(params.get("status"), TICKET_STATUSES);
  const priority = parseFilter(params.get("priority"), TICKET_PRIORITIES);
  const category = parseFilter(params.get("category"), TICKET_CATEGORIES);
  const q = params.get("q") ?? "";
  const deferredQ = useDeferredValue(q.trim());

  /** Update URL state; empty / "all" values are removed to keep links short. */
  const setUrl = (patch: Patch, replace = false) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (!v || v === "all") next.delete(k);
          else next.set(k, v);
        }
        return next;
      },
      { replace },
    );

  // Phones show either the list or the conversation: open a ticket at its top, and return to the
  // same spot in the list when going back.
  const listScroll = useRef(0);
  const openTicket = (id: string) => {
    const phone = !window.matchMedia("(min-width: 1024px)").matches;
    if (phone) listScroll.current = window.scrollY;
    setUrl({ ticket: id });
    if (phone) requestAnimationFrame(() => window.scrollTo({ top: 0 }));
  };
  const closeTicket = () => {
    setUrl({ ticket: null });
    requestAnimationFrame(() => window.scrollTo({ top: listScroll.current }));
  };

  // Omit defaults so the unfiltered list shares its cache with the KPI query below.
  const listParams = useMemo<TicketListParams>(
    () => ({
      ...(status !== "all" && { status }),
      ...(priority !== "all" && { priority }),
      ...(category !== "all" && { category }),
      ...(deferredQ && { q: deferredQ }),
    }),
    [status, priority, category, deferredQ],
  );

  const counts = useTicketCounts();
  const all = useTickets({});
  const list = useTickets(listParams);
  const tickets = useMemo(() => list.data && [...list.data].sort(byUpdatedDesc), [list.data]);

  const kpi = useMemo(() => {
    if (!all.data) return null;
    return {
      urgentOpen: all.data.filter((x) => x.priority === "urgent" && x.status === "open").length,
      firstResponse: averageFirstResponse(all.data),
    };
  }, [all.data]);

  const hasFilters = priority !== "all" || category !== "all" || q !== "";
  const c = counts.data;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader className={cn("mb-0", ticketId && "hidden lg:flex")} title={t("support.title")} subtitle={t("support.subtitle")} />

      <div className={cn("grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4", ticketId && "hidden lg:grid")}>
        <StatCard
          loading={!c || !kpi}
          label={label(t, "ticket", "open")}
          icon={<CircleDashed />}
          value={c ? f.number(c.open) : ""}
          hint={kpi && <Hint>{kpi.urgentOpen ? t("support.kpiUrgent", { n: f.number(kpi.urgentOpen) }) : t("support.kpiNoUrgent")}</Hint>}
        />
        <StatCard
          loading={!c}
          label={label(t, "ticket", "in-progress")}
          icon={<Clock />}
          value={c ? f.number(c["in-progress"]) : ""}
          hint={<Hint>{t("support.kpiInProgressHint")}</Hint>}
        />
        <StatCard
          loading={!c}
          label={label(t, "ticket", "resolved")}
          icon={<CheckCircle2 />}
          value={c ? f.number(c.resolved) : ""}
          hint={c && <Hint>{t("support.kpiClosedHint", { n: f.number(c.closed) })}</Hint>}
        />
        <StatCard
          loading={!kpi}
          label={t("support.kpiFirstResponse")}
          icon={<Timer />}
          value={kpi?.firstResponse ? f.minutes(kpi.firstResponse.minutes) : "—"}
          hint={<Hint>{kpi?.firstResponse ? t("support.kpiFirstResponseHint", { n: f.number(kpi.firstResponse.count) }) : t("support.kpiNoReplies")}</Hint>}
        />
      </div>

      {/* overflow-clip (not hidden) so the reply box can stick to the screen bottom on phones. */}
      <Card className="flex flex-col overflow-clip">
        <div className={cn("border-b border-line px-2 sm:px-3", ticketId && "hidden lg:block")}>
          <Tabs<TicketStatus | "all">
            className="border-b-0"
            value={status}
            onChange={(v) => setUrl({ status: v })}
            options={[
              { value: "all", label: t("common.all"), count: c?.all },
              ...TICKET_STATUSES.map((s) => ({ value: s, label: label(t, "ticket", s), count: c?.[s] })),
            ]}
          />
        </div>

        <div
          className={cn(
            "grid min-h-0 grid-cols-1 lg:h-[calc(100dvh-8rem)] lg:min-h-[620px] lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)] xl:grid-cols-[400px_minmax(0,1fr)]",
          )}
        >
          <TicketList
            className={cn(ticketId && "hidden lg:flex")}
            tickets={tickets}
            loading={list.isLoading}
            stale={list.isPlaceholderData}
            error={list.isError}
            onRetry={() => list.refetch()}
            selectedId={ticketId}
            onSelect={openTicket}
            q={q}
            onQ={(v) => setUrl({ q: v }, true)}
            priority={priority}
            onPriority={(v) => setUrl({ priority: v })}
            category={category}
            onCategory={(v) => setUrl({ category: v })}
            hasFilters={hasFilters}
            onClearFilters={() => setUrl({ priority: null, category: null, q: null })}
          />
          {ticketId ? (
            <TicketConversation className="border-line lg:h-full lg:border-s" id={ticketId} onBack={closeTicket} />
          ) : (
            <NoTicketSelected className="hidden border-s border-line lg:flex" />
          )}
        </div>
      </Card>
    </div>
  );
}

/** KPI hints are hidden on phones, where the 2×2 tiles are too narrow for them. */
function Hint({ children }: { children: ReactNode }) {
  return <span className="hidden sm:inline">{children}</span>;
}
