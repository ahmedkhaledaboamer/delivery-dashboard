import { Fragment, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { ArrowLeft, CalendarClock, CheckCircle2, Hash, MessagesSquare, Package, RotateCcw, Ticket as TicketIcon } from "lucide-react";
import { useTeam, useTicket, useUpdateTicket } from "@/api/hooks";
import type { Ticket, TicketMessage, TicketPriority, TicketStatus } from "@/api/types";
import { Avatar, Button, Code, EmptyState, ErrorState, IconButton, Select, Skeleton } from "@/components/ui";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";
import { dayLabel, REQUESTER_ICON, sameDay, TICKET_PRIORITIES, TICKET_STATUSES } from "./helpers";
import { ReplyComposer } from "./ReplyComposer";

/** End pane of the inbox: one ticket's header, properties, message thread and reply box. */
export function TicketConversation({ id, onBack, className }: { id: string; onBack: () => void; className?: string }) {
  const t = useT();
  const query = useTicket(id);

  if (query.isError) {
    return (
      <div className={cn("flex min-h-0 flex-col", className)}>
        <BackBar onBack={onBack} />
        <ErrorState className="flex-1" message={t("support.ticketError")} onRetry={() => query.refetch()} />
      </div>
    );
  }
  if (!query.data) return <ConversationSkeleton className={className} onBack={onBack} />;
  return <Conversation key={query.data.id} ticket={query.data} onBack={onBack} className={className} />;
}

function Conversation({ ticket, onBack, className }: { ticket: Ticket; onBack: () => void; className?: string }) {
  const t = useT();
  const f = useFormat();
  const team = useTeam();
  const update = useUpdateTicket();

  // Show the pending value right away while the change is saved.
  const pending = update.isPending ? update.variables?.patch : undefined;
  const shown = { ...ticket, ...pending };
  const done = shown.status === "resolved" || shown.status === "closed";

  const change = (patch: Partial<Pick<Ticket, "status" | "priority" | "assignee">>, message: string) =>
    update.mutate(
      { id: ticket.id, patch },
      {
        onSuccess: () => toast.success(message),
        onError: () => toast.error(t("support.updateFailed")),
      },
    );

  const agents = useMemo(() => {
    const names = (team.data ?? []).filter((m) => m.status === "active" && (m.role === "support" || m.role === "admin" || m.role === "owner")).map((m) => m.name);
    if (shown.assignee && !names.includes(shown.assignee)) names.push(shown.assignee);
    return names;
  }, [team.data, shown.assignee]);

  const TypeIcon = REQUESTER_ICON[ticket.requesterType];

  return (
    <div className={cn("flex min-h-0 min-w-0 flex-col", className)}>
      {/* Header */}
      <div className="flex items-start gap-3 border-b border-line px-4 py-4 sm:px-5">
        <IconButton label={t("support.backToList")} onClick={onBack} size="icon-sm" className="-ms-1 lg:hidden">
          <ArrowLeft className="rtl:rotate-180" />
        </IconButton>
        <Avatar name={ticket.requesterName} size="md" className="hidden sm:inline-grid" />
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 text-base font-semibold tracking-tight text-ink sm:text-[17px]">{ticket.subject}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-ink-3">
            <span className="inline-flex items-center gap-1.5">
              <TypeIcon className="size-3.5 shrink-0" aria-hidden />
              <span className="font-medium text-ink-2">{ticket.requesterName}</span>
              <span>· {label(t, "requester", ticket.requesterType)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Hash className="size-3.5 shrink-0" aria-hidden />
              <Code className="text-xs text-ink-3">{ticket.code.replace(/^#/, "")}</Code>
            </span>
            <span className="inline-flex items-center gap-1.5" title={f.fullDateTime(ticket.createdAt)}>
              <CalendarClock className="size-3.5 shrink-0" aria-hidden />
              {t("support.openedAt", { date: f.dateTime(ticket.createdAt) })}
            </span>
            {ticket.orderCode && (
              <Link
                to={`/orders?q=${encodeURIComponent(ticket.orderCode)}`}
                className="inline-flex items-center gap-1.5 rounded-md font-medium text-brand hover:underline"
                title={t("support.viewOrder")}
              >
                <Package className="size-3.5 shrink-0" aria-hidden />
                <Code className="text-xs text-brand">{ticket.orderCode}</Code>
              </Link>
            )}
          </div>
        </div>
        {!done && (
          <Button
            variant="soft"
            size="sm"
            icon={<CheckCircle2 />}
            onClick={() => change({ status: "resolved" }, t("support.toastResolved", { code: ticket.code }))}
            disabled={update.isPending}
            className="hidden sm:inline-flex"
          >
            {t("support.resolve")}
          </Button>
        )}
      </div>

      {/* Properties */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 border-b border-line bg-subtle/40 px-4 py-3 sm:grid-cols-3 sm:px-5">
        <PropertySelect
          label={t("common.status")}
          value={shown.status}
          disabled={update.isPending}
          options={TICKET_STATUSES.map((s) => ({ value: s, label: label(t, "ticket", s) }))}
          onChange={(v) => change({ status: v as TicketStatus }, t("support.toastStatus", { status: label(t, "ticket", v) }))}
        />
        <PropertySelect
          label={t("support.priority")}
          value={shown.priority}
          disabled={update.isPending}
          options={TICKET_PRIORITIES.map((p) => ({ value: p, label: label(t, "priority", p) }))}
          onChange={(v) => change({ priority: v as TicketPriority }, t("support.toastPriority", { priority: label(t, "priority", v) }))}
        />
        <PropertySelect
          className="col-span-2 sm:col-span-1"
          label={t("support.assignee")}
          value={shown.assignee ?? ""}
          disabled={update.isPending}
          options={[{ value: "", label: t("support.unassigned") }, ...agents.map((n) => ({ value: n, label: n }))]}
          onChange={(v) => change({ assignee: v || undefined }, v ? t("support.toastAssigned", { name: v }) : t("support.toastUnassigned"))}
        />
      </div>

      <Thread ticket={ticket} />

      {/* On phones the page scrolls and the reply box stays pinned to the bottom of the screen. */}
      <div className="sticky bottom-0 z-10 lg:static">
        {done && (
          <div className="flex items-center justify-between gap-3 border-t border-line bg-success-soft px-4 py-2 text-[13px] text-ink-2 sm:px-5">
            <span className="flex min-w-0 items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden />
              <span className="min-w-0">{t("support.doneBanner", { status: label(t, "ticket", shown.status) })}</span>
            </span>
            <Button
              variant="ghost"
              size="xs"
              icon={<RotateCcw />}
              disabled={update.isPending}
              onClick={() => change({ status: "in-progress" }, t("support.toastReopened", { code: ticket.code }))}
            >
              {t("support.reopen")}
            </Button>
          </div>
        )}
        <ReplyComposer ticket={ticket} />
      </div>
    </div>
  );
}

function PropertySelect({
  label: text,
  value,
  options,
  onChange,
  disabled,
  className,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">{text}</span>
      <Select value={value} options={options} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Thread({ ticket }: { ticket: Ticket }) {
  const t = useT();
  const f = useFormat();
  const scroller = useRef<HTMLDivElement>(null);

  // Keep the newest message in view when the ticket opens or a reply is added.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [ticket.messages.length]);

  return (
    <div ref={scroller} className="bg-subtle/40 px-3 py-5 sm:px-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto" role="log" aria-label={t("support.conversation")}>
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[11px] text-ink-3 shadow-card">
          <TicketIcon className="size-3.5" aria-hidden />
          <span>
            {t("support.openedBy", { name: ticket.requesterName })} · {label(t, "ticketCategory", ticket.category)}
          </span>
        </div>
        {ticket.messages.map((m, i) => {
          const prev = ticket.messages[i - 1];
          const newDay = !prev || !sameDay(prev.at, m.at);
          return (
            <Fragment key={m.id}>
              {newDay && (
                <div className="flex items-center gap-3 text-[11px] font-medium text-ink-3" role="separator">
                  <span className="h-px flex-1 bg-line" />
                  {dayLabel(m.at, t, f)}
                  <span className="h-px flex-1 bg-line" />
                </div>
              )}
              <Bubble message={m} />
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

function Bubble({ message: m }: { message: TicketMessage }) {
  const t = useT();
  const f = useFormat();
  const agent = m.from === "agent";
  return (
    <div className={cn("flex items-end gap-2.5", agent && "flex-row-reverse")}>
      <Avatar name={m.author} size="xs" className="mb-0.5" />
      <div className={cn("flex max-w-[85%] min-w-0 flex-col sm:max-w-[75%]", agent ? "items-end" : "items-start")}>
        <div className={cn("mb-1 flex items-center gap-2 px-1 text-[11px] text-ink-3", agent && "flex-row-reverse")}>
          <span className="font-medium text-ink-2">{m.author}</span>
          {agent && <span className="rounded bg-brand-soft px-1.5 py-px text-[10px] font-medium text-brand-ink">{t("support.agent")}</span>}
          <time dateTime={m.at} title={f.fullDateTime(m.at)}>
            {f.time(m.at)}
          </time>
        </div>
        <div
          dir="auto"
          className={cn(
            "rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap",
            agent ? "rounded-ee-md bg-brand-soft text-ink ring-1 ring-brand/15 ring-inset" : "rounded-es-md border border-line bg-surface text-ink shadow-card",
          )}
        >
          {m.body}
        </div>
      </div>
    </div>
  );
}

function BackBar({ onBack }: { onBack: () => void }) {
  const t = useT();
  return (
    <div className="flex items-center border-b border-line px-3 py-2 lg:hidden">
      <Button variant="ghost" size="sm" icon={<ArrowLeft className="rtl:rotate-180" />} onClick={onBack}>
        {t("support.backToList")}
      </Button>
    </div>
  );
}

function ConversationSkeleton({ className, onBack }: { className?: string; onBack: () => void }) {
  return (
    <div className={cn("flex min-h-0 flex-col", className)} aria-busy="true">
      <BackBar onBack={onBack} />
      <div className="flex items-start gap-3 border-b border-line px-5 py-4">
        <Skeleton className="size-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-3.5 w-1/2" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 border-b border-line px-5 py-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-14" />
        ))}
      </div>
      <div className="flex-1 space-y-5 bg-subtle/40 px-6 py-6">
        <Skeleton className="h-16 w-3/5" />
        <Skeleton className="ms-auto h-12 w-1/2" />
        <Skeleton className="h-10 w-2/5" />
      </div>
    </div>
  );
}

/** Shown in the end pane when no ticket is selected (desktop). */
export function NoTicketSelected({ className }: { className?: string }) {
  const t = useT();
  return (
    <div className={cn("flex min-h-0 flex-col items-center justify-center bg-subtle/30", className)}>
      <EmptyState icon={<MessagesSquare />} title={t("support.selectTitle")} body={t("support.selectBody")} />
    </div>
  );
}
