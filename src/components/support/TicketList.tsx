import { useRef, type KeyboardEvent } from "react";
import { Inbox } from "lucide-react";
import type { Ticket, TicketCategory, TicketPriority } from "@/api/types";
import { PriorityBadge, TicketStatusBadge } from "@/components/badges";
import { Button, Code, EmptyState, ErrorState, SearchInput, Select, Skeleton } from "@/components/ui";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";
import { REQUESTER_ICON, TICKET_CATEGORIES, TICKET_PRIORITIES } from "./helpers";

type Props = {
  tickets: Ticket[] | undefined;
  loading: boolean;
  stale: boolean;
  error: boolean;
  onRetry: () => void;
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  q: string;
  onQ: (q: string) => void;
  priority: TicketPriority | "all";
  onPriority: (p: TicketPriority | "all") => void;
  category: TicketCategory | "all";
  onCategory: (c: TicketCategory | "all") => void;
  hasFilters: boolean;
  onClearFilters: () => void;
  className?: string;
};

/** Start pane of the inbox: search + filters + the ticket rows. */
export function TicketList(p: Props) {
  const t = useT();
  const f = useFormat();
  const listRef = useRef<HTMLUListElement>(null);

  // Arrow keys move between rows (Enter/Space opens the focused one).
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const rows = [...(listRef.current?.querySelectorAll<HTMLButtonElement>("button[data-row]") ?? [])];
    if (!rows.length) return;
    e.preventDefault();
    const i = rows.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === "ArrowDown" ? Math.min(rows.length - 1, i + 1) : Math.max(0, i - 1);
    rows[next]?.focus();
  };

  return (
    <div className={cn("flex min-h-0 min-w-0 flex-col", p.className)}>
      <div className="flex flex-col gap-2 border-b border-line p-3">
        <SearchInput value={p.q} onChange={p.onQ} placeholder={t("support.searchPlaceholder")} />
        <div className="grid grid-cols-2 gap-2">
          <Select
            aria-label={t("support.priority")}
            value={p.priority}
            onChange={(e) => p.onPriority(e.target.value as TicketPriority | "all")}
            options={[{ value: "all", label: t("support.allPriorities") }, ...TICKET_PRIORITIES.map((x) => ({ value: x, label: label(t, "priority", x) }))]}
          />
          <Select
            aria-label={t("support.category")}
            value={p.category}
            onChange={(e) => p.onCategory(e.target.value as TicketCategory | "all")}
            options={[{ value: "all", label: t("support.allCategories") }, ...TICKET_CATEGORIES.map((x) => ({ value: x, label: label(t, "ticketCategory", x) }))]}
          />
        </div>
      </div>

      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-line px-4 text-xs text-ink-3">
        <span className="tabular" aria-live="polite">
          {!p.tickets ? t("common.loading") : p.tickets.length === 1 ? t("support.ticketCountOne") : t("support.ticketCount", { n: f.number(p.tickets.length) })}
        </span>
        {p.hasFilters ? (
          <button type="button" onClick={p.onClearFilters} className="rounded-md font-medium text-brand hover:underline">
            {t("common.clearFilters")}
          </button>
        ) : (
          <span>{t("support.sortedByActivity")}</span>
        )}
      </div>

      <div className={cn("min-h-0 flex-1 overflow-y-auto transition-opacity", p.stale && "opacity-60")}>
        {p.error ? (
          <ErrorState onRetry={p.onRetry} />
        ) : p.loading && !p.tickets ? (
          <ul aria-hidden className="divide-y divide-line">
            {Array.from({ length: 7 }, (_, i) => (
              <li key={i} className="flex flex-col gap-2 px-4 py-3.5">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3.5 w-52" />
              </li>
            ))}
          </ul>
        ) : p.tickets && p.tickets.length === 0 ? (
          <EmptyState
            icon={<Inbox />}
            title={t("support.emptyListTitle")}
            body={p.hasFilters ? t("common.noResultsBody") : t("support.emptyListBody")}
            action={
              p.hasFilters ? (
                <Button variant="secondary" size="sm" onClick={p.onClearFilters}>
                  {t("common.clearFilters")}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul ref={listRef} onKeyDown={onKeyDown} aria-label={t("support.listLabel")} className="divide-y divide-line">
            {p.tickets?.map((tk) => (
              <TicketRow key={tk.id} ticket={tk} selected={tk.id === p.selectedId} onSelect={() => p.onSelect(tk.id)} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function TicketRow({ ticket: tk, selected, onSelect }: { ticket: Ticket; selected: boolean; onSelect: () => void }) {
  const t = useT();
  const f = useFormat();
  const unread = tk.status === "open";
  const TypeIcon = REQUESTER_ICON[tk.requesterType];
  return (
    <li>
      <button
        type="button"
        data-row
        onClick={onSelect}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "relative flex w-full flex-col gap-1.5 px-4 py-3.5 text-start transition-colors outline-none focus-visible:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand",
          selected ? "bg-brand-soft/70" : "hover:bg-subtle/70",
        )}
      >
        {selected && <span aria-hidden className="absolute inset-y-2 start-0 w-[3px] rounded-e-full bg-brand" />}

        <div className="flex min-w-0 items-center gap-2">
          <PriorityBadge priority={tk.priority} size="sm" />
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-ink-3">
            <Code className="shrink-0 text-xs font-medium text-ink-3">{tk.code}</Code>
            <span aria-hidden>·</span>
            <span className="truncate">{label(t, "ticketCategory", tk.category)}</span>
          </span>
          <span className="ms-auto flex shrink-0 items-center gap-1.5 text-[11px] text-ink-3">
            {unread && <span className="size-2 rounded-full bg-brand" aria-hidden />}
            <time dateTime={tk.updatedAt} title={f.fullDateTime(tk.updatedAt)}>
              {f.relative(tk.updatedAt)}
            </time>
          </span>
        </div>

        <p className={cn("truncate text-[13.5px]", unread ? "font-semibold text-ink" : "font-medium text-ink-2")}>
          {unread && <span className="sr-only">{t("support.unread")}: </span>}
          {tk.subject}
        </p>

        <div className="flex min-w-0 items-center gap-2">
          <span className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-ink-3">
            <TypeIcon className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">
              <span className="text-ink-2">{tk.requesterName}</span> · {label(t, "requester", tk.requesterType)}
            </span>
          </span>
          <TicketStatusBadge status={tk.status} size="sm" />
        </div>
      </button>
    </li>
  );
}
