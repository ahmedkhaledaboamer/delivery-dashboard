import { useEffect, useRef, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type DropdownItem =
  | { type?: "item"; label: ReactNode; icon?: LucideIcon; onSelect: () => void; danger?: boolean; disabled?: boolean; hint?: ReactNode }
  | { type: "separator" }
  | { type: "label"; label: ReactNode };

/**
 * Click-to-open menu. `trigger` receives the open state and the props to spread on the button.
 * Menu aligns to the end edge of the trigger by default.
 */
export function Dropdown({
  trigger,
  items,
  children,
  align = "end",
  width = "w-56",
  className,
}: {
  trigger: (p: { open: boolean; toggle: () => void; "aria-expanded": boolean; "aria-haspopup": "menu" }) => ReactNode;
  items?: DropdownItem[];
  /** Custom panel content instead of items (e.g. notifications). Receives a close function. */
  children?: (close: () => void) => ReactNode;
  align?: "start" | "end";
  width?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && root.current) {
        const els = [...root.current.querySelectorAll<HTMLElement>("[role=menuitem]:not([disabled])")];
        if (!els.length) return;
        e.preventDefault();
        const i = els.indexOf(document.activeElement as HTMLElement);
        const next = e.key === "ArrowDown" ? (i + 1) % els.length : (i - 1 + els.length) % els.length;
        els[next].focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={root} className={cn("relative", className)}>
      {trigger({ open, toggle: () => setOpen((o) => !o), "aria-expanded": open, "aria-haspopup": "menu" })}
      {open && (
        <div
          role="menu"
          className={cn(
            "absolute top-full z-40 mt-2 animate-pop-in overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-pop",
            align === "end" ? "end-0" : "start-0",
            width,
          )}
        >
          {children
            ? children(close)
            : items?.map((it, i) => {
                if (it.type === "separator") return <div key={i} className="my-1 h-px bg-line" />;
                if (it.type === "label") return <div key={i} className="px-2.5 pt-2 pb-1 text-[11px] font-medium tracking-wide text-ink-3 uppercase">{it.label}</div>;
                const Icon = it.icon;
                return (
                  <button
                    key={i}
                    type="button"
                    role="menuitem"
                    disabled={it.disabled}
                    onClick={() => {
                      close();
                      it.onSelect();
                    }}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[13px] font-medium outline-none transition-colors disabled:opacity-40",
                      it.danger ? "text-danger hover:bg-danger-soft focus:bg-danger-soft" : "text-ink-2 hover:bg-subtle hover:text-ink focus:bg-subtle focus:text-ink",
                    )}
                  >
                    {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
                    <span className="flex-1 truncate">{it.label}</span>
                    {it.hint && <span className="text-xs text-ink-3">{it.hint}</span>}
                  </button>
                );
              })}
        </div>
      )}
    </div>
  );
}
