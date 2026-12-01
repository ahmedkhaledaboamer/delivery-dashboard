import { NavLink } from "react-router";
import { ChevronsLeft, X } from "lucide-react";
import { useOrderCounts, useRiderCounts, useTicketCounts } from "@/api/hooks";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { Logo } from "./Logo";
import { NAV } from "./nav";

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }: { collapsed: boolean; onToggleCollapse: () => void; mobileOpen: boolean; onCloseMobile: () => void }) {
  const t = useT();
  const f = useFormat();
  const orderCounts = useOrderCounts();
  const ticketCounts = useTicketCounts();
  const riderCounts = useRiderCounts();
  const badges = {
    activeOrders: orderCounts.data?.active,
    openTickets: ticketCounts.data ? ticketCounts.data.open + ticketCounts.data["in-progress"] : undefined,
  };
  const online = riderCounts.data ? riderCounts.data.online + riderCounts.data.busy : null;
  const total = riderCounts.data ? riderCounts.data.all - riderCounts.data.suspended : 1;

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={cn("fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] transition-opacity lg:hidden", mobileOpen ? "opacity-100" : "pointer-events-none opacity-0")}
        onClick={onCloseMobile}
        aria-hidden
      />
      <aside
        className={cn(
          "fixed inset-y-0 start-0 z-50 flex flex-col bg-sidebar text-white transition-[width,transform] duration-300 ease-out",
          "w-[268px] lg:translate-x-0",
          collapsed && "lg:w-[76px]",
          mobileOpen ? "translate-x-0" : "-translate-x-full rtl:translate-x-full lg:rtl:translate-x-0",
        )}
      >
        {/* Brand glow */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(120%_80%_at_0%_0%,rgba(162,31,224,0.35),transparent_60%),radial-gradient(100%_70%_at_100%_0%,rgba(18,168,224,0.18),transparent_60%)]" />

        <div className={cn("relative flex h-16 items-center justify-between px-5", collapsed && "lg:justify-center lg:px-0")}>
          <Logo className={cn(collapsed && "lg:[&_div]:hidden")} />
          <button type="button" onClick={onCloseMobile} className="grid size-8 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white lg:hidden" aria-label={t("common.close")}>
            <X className="size-5" />
          </button>
        </div>

        <nav className="relative flex-1 overflow-y-auto px-3 pt-2 pb-4 [scrollbar-color:rgba(255,255,255,0.15)_transparent]">
          {NAV.map((section) => (
            <div key={section.titleKey} className="mb-5">
              <p className={cn("mb-2 px-3 text-[11px] font-medium tracking-[0.08em] text-white/35 uppercase", collapsed && "lg:invisible lg:h-0 lg:mb-1")}>{t(section.titleKey)}</p>
              <ul className="flex flex-col gap-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const count = item.badge ? badges[item.badge] : undefined;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={onCloseMobile}
                        title={collapsed ? t(item.labelKey) : undefined}
                        className={({ isActive }) =>
                          cn(
                            "group relative flex h-10 items-center gap-3 rounded-xl px-3 text-[13.5px] font-medium transition-colors",
                            collapsed && "lg:justify-center lg:px-0",
                            isActive ? "bg-white/[0.09] text-white" : "text-white/60 hover:bg-sidebar-hover hover:text-white",
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && <span className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-gradient-to-b from-[#a21fe0] to-[#12a8e0]" />}
                            <Icon className={cn("size-[18px] shrink-0 transition-colors", isActive ? "text-[#b79bff]" : "text-white/50 group-hover:text-white/80")} />
                            <span className={cn("flex-1 truncate", collapsed && "lg:hidden")}>{t(item.labelKey)}</span>
                            {count != null && count > 0 && (
                              <span
                                className={cn(
                                  "tabular rounded-full px-1.5 py-px text-[11px] font-semibold",
                                  isActive ? "bg-white/15 text-white" : "bg-white/10 text-white/75",
                                  collapsed && "lg:absolute lg:end-1.5 lg:top-1 lg:min-w-4 lg:bg-brand lg:px-1 lg:text-[10px] lg:text-white",
                                )}
                              >
                                {f.number(count)}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="relative border-t border-sidebar-line p-3">
          <div className={cn("mb-2 rounded-xl bg-white/[0.06] p-3.5 ring-1 ring-white/[0.06]", collapsed && "lg:hidden")}>
            <div className="flex items-center gap-2 text-[12px] text-white/70">
              <span className="relative flex size-2">
                <span className="absolute inset-0 animate-pulse-ring rounded-full bg-emerald-400" />
                <span className="relative size-2 rounded-full bg-emerald-400" />
              </span>
              {t("nav.systemStatus")}
            </div>
            <p className="mt-2 text-[13px] font-medium text-white">{online != null ? t("nav.ridersOnline", { n: f.number(online) }) : "—"}</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-brand-gradient transition-[width] duration-700" style={{ width: `${online != null ? (online / total) * 100 : 0}%` }} />
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            className={cn("hidden h-9 w-full items-center gap-2 rounded-lg px-3 text-[12.5px] text-white/50 transition-colors hover:bg-white/5 hover:text-white lg:flex", collapsed && "justify-center px-0")}
            aria-label={collapsed ? t("nav.expand") : t("nav.collapse")}
          >
            <ChevronsLeft className={cn("size-4 transition-transform rtl:rotate-180", collapsed && "rotate-180 rtl:rotate-0")} />
            {!collapsed && t("nav.collapse")}
          </button>
        </div>
      </aside>
    </>
  );
}
