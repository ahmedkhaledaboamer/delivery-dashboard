import { useEffect, useState, type ReactNode } from "react";
import { Bike, ChevronDown, Clock, Layers, Package } from "lucide-react";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label, SERVICE_COLOR, SERVICES } from "@/lib/labels";
import { RIDER_RING } from "../markers";

export type ChipKey = "online" | "busy" | "active" | "waiting";

/** Live counters over the map; each one is a shortcut that filters the side panel. */
export function StatChips({
  counts,
  active,
  onPick,
  className,
}: {
  counts: Record<ChipKey, number> | null;
  active: ChipKey | null;
  onPick: (k: ChipKey) => void;
  className?: string;
}) {
  const { t } = useI18n();
  const f = useFormat();
  const chips: { key: ChipKey; label: string; icon: ReactNode; tone: string }[] = [
    { key: "online", label: t("map.chipOnline"), icon: <Bike />, tone: "bg-success-soft text-success" },
    { key: "busy", label: t("map.chipBusy"), icon: <Bike />, tone: "bg-brand-soft text-brand" },
    { key: "active", label: t("map.chipActive"), icon: <Package />, tone: "bg-info-soft text-info" },
    { key: "waiting", label: t("map.chipWaiting"), icon: <Clock />, tone: "bg-warning-soft text-warning" },
  ];
  return (
    <div className={cn("flex gap-2 overflow-x-auto p-0.5 [scrollbar-width:none]", className)}>
      {chips.map((c) => (
        <button
          key={c.key}
          type="button"
          aria-pressed={active === c.key}
          onClick={() => onPick(c.key)}
          className={cn(
            "pointer-events-auto inline-flex shrink-0 items-center gap-2 rounded-xl border bg-surface/95 py-1.5 ps-1.5 pe-3 text-start shadow-card backdrop-blur transition-colors hover:border-line-strong",
            active === c.key ? "border-brand ring-2 ring-brand/15" : "border-line",
          )}
        >
          <span className={cn("grid size-7 place-items-center rounded-lg [&_svg]:size-3.5", c.tone)}>{c.icon}</span>
          <span className="flex flex-col leading-tight">
            <span className="tabular text-sm font-semibold text-ink">{counts ? f.number(counts[c.key]) : "—"}</span>
            <span className="text-[11px] whitespace-nowrap text-ink-3">{c.label}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/** Map key: rider rings, stop shapes, route line and service colors. Collapsible (collapsed by default on phones). */
export function MapLegend({ className }: { className?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(() => typeof window === "undefined" || window.matchMedia("(min-width: 1024px)").matches);
  return (
    <div className={cn("pointer-events-auto w-max max-w-[calc(100vw-4rem)] overflow-hidden rounded-xl border border-line bg-surface/95 shadow-card backdrop-blur", className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-subtle"
      >
        <Layers className="size-3.5 text-ink-3" aria-hidden />
        {t("common.legend")}
        <ChevronDown className={cn("ms-auto size-3.5 text-ink-3 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 border-t border-line px-3 py-2.5 text-[11px] text-ink-2">
          <Item glyph={<RiderGlyph color={RIDER_RING.online} />}>{label(t, "rider", "online")}</Item>
          <Item glyph={<RiderGlyph color={RIDER_RING.busy} />}>{label(t, "rider", "busy")}</Item>
          <Item glyph={<span className="size-3 rounded-full bg-ink-3 ring-2 ring-surface" />}>{t("orders.pickup")}</Item>
          <Item
            glyph={
              <svg width="11" height="14" viewBox="0 0 30 38" aria-hidden>
                <path d="M15 1.5C7.5 1.5 1.5 7.4 1.5 14.7c0 9.6 13.5 21.8 13.5 21.8s13.5-12.2 13.5-21.8C28.5 7.4 22.5 1.5 15 1.5z" style={{ fill: "var(--ink-3)" }} />
              </svg>
            }
          >
            {t("orders.dropoff")}
          </Item>
          <Item
            className="col-span-2"
            glyph={
              <svg width="18" height="4" aria-hidden>
                <line x1="1" y1="2" x2="17" y2="2" strokeDasharray="1.5 4" strokeLinecap="round" strokeWidth="2.5" style={{ stroke: "var(--ink-3)" }} />
              </svg>
            }
          >
            {t("map.legendRiderRoute")}
          </Item>
          <div className="col-span-2 my-0.5 h-px bg-line" />
          {SERVICES.map((s) => (
            <Item key={s} glyph={<span className="size-2.5 rounded-[3px]" style={{ background: SERVICE_COLOR[s] }} />}>
              {label(t, "service", s)}
            </Item>
          ))}
        </div>
      )}
    </div>
  );
}

function Item({ glyph, children, className }: { glyph: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 whitespace-nowrap", className)}>
      <span className="grid w-4 shrink-0 place-items-center">{glyph}</span>
      {children}
    </div>
  );
}

function RiderGlyph({ color }: { color: string }) {
  return <span className="size-3 rounded-full bg-surface" style={{ boxShadow: `0 0 0 2px ${color}` }} />;
}

/** Ticks every second so "updated Xs ago" stays fresh (kept local so the map doesn't re-render). */
function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** "Updated 3s ago" with a live pulse (red, still, when updates fail). */
export function UpdatedPill({ updatedAt, error }: { updatedAt: number; error: boolean }) {
  const { t } = useI18n();
  const f = useFormat();
  const now = useNow();
  const secondsAgo = updatedAt ? Math.max(0, Math.round((now - updatedAt) / 1000)) : null;
  return (
    <span
      className="inline-flex h-8 items-center gap-2 rounded-full border border-line bg-surface px-3 text-xs font-medium text-ink-2 shadow-card"
      title={updatedAt ? f.time(updatedAt) : undefined}
    >
      <span className="relative flex size-2" aria-hidden>
        {!error && <span className="absolute inset-0 animate-pulse-ring rounded-full bg-success" />}
        <span className={cn("relative size-2 rounded-full", error ? "bg-danger" : "bg-success")} />
      </span>
      <span className="tabular">{secondsAgo == null ? t("common.loading") : secondsAgo < 3 ? t("map.updatedJustNow") : t("map.updatedAgo", { n: secondsAgo })}</span>
    </span>
  );
}
