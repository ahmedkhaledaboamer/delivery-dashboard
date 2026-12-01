import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/cn";
import type { SortDir } from "@/api/types";
import { EmptyState, Skeleton } from "./feedback";

export type Column<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: "start" | "end" | "center";
  /** Makes the header clickable; the key is passed to onSortChange. */
  sortable?: boolean;
  className?: string;
  /** Hide on small screens: the column shows from this breakpoint up. */
  showFrom?: "sm" | "md" | "lg" | "xl";
  width?: string;
};

const SHOW_FROM = { sm: "hidden sm:table-cell", md: "hidden md:table-cell", lg: "hidden lg:table-cell", xl: "hidden xl:table-cell" } as const;
const ALIGN = { start: "text-start", end: "text-end", center: "text-center" } as const;

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  /** True while refetching with previous data shown — dims rows instead of flashing skeletons. */
  stale,
  onRowClick,
  sort,
  onSortChange,
  empty,
  skeletonRows = 8,
  className,
  selectedKey,
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  loading?: boolean;
  stale?: boolean;
  onRowClick?: (row: T) => void;
  sort?: { key: string; dir: SortDir };
  onSortChange?: (key: string) => void;
  empty?: ReactNode;
  skeletonRows?: number;
  className?: string;
  selectedKey?: string;
}) {
  const showSkeleton = loading && !rows?.length;
  return (
    <div className={cn("relative overflow-x-auto", className)}>
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            {columns.map((c) => {
              const active = sort?.key === c.key;
              const Icon = !active ? ChevronsUpDown : sort?.dir === "asc" ? ArrowUp : ArrowDown;
              return (
                <th
                  key={c.key}
                  scope="col"
                  style={c.width ? { width: c.width } : undefined}
                  aria-sort={active ? (sort?.dir === "asc" ? "ascending" : "descending") : undefined}
                  className={cn(
                    "sticky top-0 z-[1] border-b border-line bg-subtle/60 px-4 py-2.5 text-xs font-medium whitespace-nowrap text-ink-3 backdrop-blur first:ps-5 last:pe-5",
                    ALIGN[c.align ?? "start"],
                    c.showFrom && SHOW_FROM[c.showFrom],
                  )}
                >
                  {c.sortable && onSortChange ? (
                    <button
                      type="button"
                      onClick={() => onSortChange(c.key)}
                      className={cn("inline-flex items-center gap-1 rounded-md transition-colors hover:text-ink", active && "text-ink", c.align === "end" && "flex-row-reverse")}
                    >
                      {c.header}
                      <Icon className={cn("size-3.5", !active && "opacity-50")} />
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className={cn("transition-opacity", stale && "opacity-60")}>
          {showSkeleton
            ? Array.from({ length: skeletonRows }, (_, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c.key} className={cn("border-b border-line px-4 py-3.5 first:ps-5 last:pe-5", c.showFrom && SHOW_FROM[c.showFrom])}>
                      <Skeleton className={cn("h-4", c.align === "end" ? "ms-auto w-16" : "w-24")} />
                    </td>
                  ))}
                </tr>
              ))
            : rows?.map((row) => {
                const key = rowKey(row);
                return (
                  <tr
                    key={key}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    onKeyDown={
                      onRowClick
                        ? (e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onRowClick(row);
                            }
                          }
                        : undefined
                    }
                    tabIndex={onRowClick ? 0 : undefined}
                    aria-selected={selectedKey ? selectedKey === key : undefined}
                    className={cn(
                      "group outline-none transition-colors",
                      onRowClick && "cursor-pointer hover:bg-subtle/70 focus-visible:bg-subtle",
                      selectedKey === key && "bg-brand-soft/50 hover:bg-brand-soft/60",
                    )}
                  >
                    {columns.map((c) => (
                      <td
                        key={c.key}
                        className={cn(
                          "border-b border-line px-4 py-3 align-middle text-ink-2 group-last:border-b-0 first:ps-5 last:pe-5",
                          ALIGN[c.align ?? "start"],
                          c.showFrom && SHOW_FROM[c.showFrom],
                          c.className,
                        )}
                      >
                        {c.cell(row)}
                      </td>
                    ))}
                  </tr>
                );
              })}
        </tbody>
      </table>
      {!loading && rows && rows.length === 0 && (empty ?? <EmptyState />)}
    </div>
  );
}
