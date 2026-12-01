import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { Bike, CornerDownLeft, LifeBuoy, Loader2, Package, Search, Store, User } from "lucide-react";
import { useGlobalSearch } from "@/api/hooks";
import type { SearchResult } from "@/api/mock";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { Kbd } from "../ui/feedback";
import { ALL_NAV_ITEMS } from "./nav";

const TYPE_ICON = { order: Package, rider: Bike, customer: User, store: Store, ticket: LifeBuoy } as const;
const TYPE_LABEL = { order: "nav.resultOrder", rider: "nav.resultRider", customer: "nav.resultCustomer", store: "nav.resultStore", ticket: "nav.resultTicket" } as const;

function useDebounced<T>(value: T, ms = 180) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

type Entry = { id: string; title: string; subtitle?: string; icon: typeof Package; href: string; kind: string };

/** ⌘K / Ctrl+K palette: jump to any page or search across orders, riders, customers, stores and tickets. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return createPortal(<PaletteBody onClose={onClose} />, document.body);
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const t = useT();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const debounced = useDebounced(q);
  const search = useGlobalSearch(debounced);
  const listRef = useRef<HTMLUListElement>(null);

  const entries: Entry[] = useMemo(() => {
    const pages: Entry[] = ALL_NAV_ITEMS.filter((n) => !q || t(n.labelKey).toLowerCase().includes(q.toLowerCase())).map((n) => ({
      id: `page-${n.to}`,
      title: t(n.labelKey),
      icon: n.icon,
      href: n.to,
      kind: t("nav.commandGoTo"),
    }));
    const results: Entry[] =
      debounced.trim().length >= 2
        ? (search.data ?? []).map((r: SearchResult) => ({ id: `${r.type}-${r.id}`, title: r.title, subtitle: r.subtitle, icon: TYPE_ICON[r.type], href: r.href, kind: t(TYPE_LABEL[r.type]) }))
        : [];
    return [...results, ...pages];
  }, [q, debounced, search.data, t]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (e: Entry | undefined) => {
    if (!e) return;
    onClose();
    navigate(e.href);
  };

  const searching = debounced.trim().length >= 2;
  const noMatch = searching && !search.isFetching && entries.length === 0;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]">
      <div className="absolute inset-0 animate-fade-in bg-ink/30 backdrop-blur-[2px] dark:bg-black/60" onClick={onClose} aria-hidden />
      <div role="dialog" aria-modal="true" aria-label={t("nav.commandHint")} className="relative w-full max-w-xl animate-pop-in overflow-hidden rounded-2xl border border-line bg-surface shadow-pop">
        <div className="flex items-center gap-3 border-b border-line px-4">
          {search.isFetching ? <Loader2 className="size-5 animate-spin text-ink-3" /> : <Search className="size-5 text-ink-3" />}
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(entries.length - 1, a + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                go(entries[active]);
              }
            }}
            placeholder={t("common.searchPlaceholder")}
            className="h-14 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-list"
          />
          <Kbd>Esc</Kbd>
        </div>
        <ul id="cmdk-list" ref={listRef} role="listbox" className="max-h-[380px] overflow-y-auto p-2">
          {!searching && q.length > 0 && q.trim().length < 2 && <li className="px-3 py-2 text-[13px] text-ink-3">{t("nav.commandEmpty")}</li>}
          {noMatch && <li className="px-3 py-6 text-center text-[13px] text-ink-3">{t("nav.commandNoMatch", { q: debounced })}</li>}
          {entries.map((e, i) => {
            const Icon = e.icon;
            return (
              <li
                key={e.id}
                data-index={i}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => go(e)}
                className={cn("flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5", i === active ? "bg-brand-soft" : "hover:bg-subtle")}
              >
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", i === active ? "bg-surface text-brand" : "bg-subtle text-ink-2")}>
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{e.title}</span>
                  {e.subtitle && <span className="block truncate text-xs text-ink-3">{e.subtitle}</span>}
                </span>
                <span className="text-[11px] text-ink-3">{e.kind}</span>
                {i === active && <CornerDownLeft className="size-3.5 text-ink-3 rtl:-scale-x-100" />}
              </li>
            );
          })}
        </ul>
        {!q && <div className="border-t border-line px-4 py-2.5 text-xs text-ink-3">{t("nav.commandEmpty")}</div>}
      </div>
    </div>
  );
}
