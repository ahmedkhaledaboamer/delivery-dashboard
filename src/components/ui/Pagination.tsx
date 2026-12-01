import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/context";
import { useFormat } from "@/lib/format";
import { IconButton } from "./Button";

function pagesToShow(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pages - 1, page + 1);
  if (start > 2) out.push("…");
  for (let i = start; i <= end; i++) out.push(i);
  if (end < pages - 1) out.push("…");
  out.push(pages);
  return out;
}

export function Pagination({ page, pageSize, total, onPageChange, className }: { page: number; pageSize: number; total: number; onPageChange: (p: number) => void; className?: string }) {
  const t = useT();
  const f = useFormat();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3 px-5 py-3", className)}>
      <p className="tabular text-[13px] text-ink-3">{t("common.showingRange", { from: f.number(from), to: f.number(to), total: f.number(total) })}</p>
      <nav className="flex items-center gap-1" aria-label="Pagination">
        <IconButton label={t("common.previous")} size="icon-sm" variant="ghost" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft className="rtl:rotate-180" />
        </IconButton>
        {pagesToShow(page, pages).map((p, i) =>
          p === "…" ? (
            <span key={`e${i}`} className="px-1 text-ink-3">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={p === page ? "page" : undefined}
              className={cn(
                "tabular grid h-8 min-w-8 place-items-center rounded-lg px-2 text-[13px] font-medium transition-colors",
                p === page ? "bg-brand text-white shadow-sm shadow-brand/20" : "text-ink-2 hover:bg-subtle",
              )}
            >
              {p}
            </button>
          ),
        )}
        <IconButton label={t("common.next")} size="icon-sm" variant="ghost" disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
          <ChevronRight className="rtl:rotate-180" />
        </IconButton>
      </nav>
    </div>
  );
}
