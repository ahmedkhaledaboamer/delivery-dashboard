import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import { Bell, Bike, Check, LifeBuoy, LogOut, Menu, Monitor, Moon, Package, Search, Settings, Store, Sun, Megaphone, Languages } from "lucide-react";
import { useMarkNotificationsRead, useNotifications } from "@/api/hooks";
import type { AdminNotificationKind } from "@/api/types";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { useSession } from "@/lib/session";
import { useTheme, type ThemePref } from "@/lib/theme";
import { label } from "@/lib/labels";
import { Avatar } from "../ui/Avatar";
import { IconButton } from "../ui/Button";
import { Dropdown } from "../ui/Dropdown";
import { Kbd } from "../ui/feedback";

const NOTIF_ICON: Record<AdminNotificationKind, typeof Bell> = { order: Package, rider: Bike, ticket: LifeBuoy, store: Store, system: Megaphone };

export function Topbar({ onOpenMenu, onOpenSearch }: { onOpenMenu: () => void; onOpenSearch: () => void }) {
  const { t, lang, setLang } = useI18n();
  const { theme, resolved, setTheme } = useTheme();
  const { user, signOut } = useSession();
  const navigate = useNavigate();
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  const themeItems: { value: ThemePref; label: string; icon: typeof Sun }[] = [
    { value: "light", label: t("common.themeLight"), icon: Sun },
    { value: "dark", label: t("common.themeDark"), icon: Moon },
    { value: "system", label: t("common.themeSystem"), icon: Monitor },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/80 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <IconButton label={t("nav.openMenu")} onClick={onOpenMenu} className="lg:hidden" size="icon-sm">
          <Menu />
        </IconButton>

        <IconButton label={t("common.search")} onClick={onOpenSearch} className="sm:hidden" size="icon-sm">
          <Search />
        </IconButton>
        <button
          type="button"
          onClick={onOpenSearch}
          className="group hidden h-10 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-surface px-3 text-start text-sm text-ink-3 shadow-card transition-colors hover:border-line-strong sm:flex sm:max-w-md"
        >
          <Search className="size-4 shrink-0" />
          <span className="flex-1 truncate">{t("common.searchPlaceholder")}</span>
          <span className="hidden items-center gap-1 sm:flex" dir="ltr">
            <Kbd>{isMac ? "⌘" : "Ctrl"}</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>

        <div className="ms-auto flex items-center gap-1">
          <span className="me-2 hidden items-center gap-1.5 rounded-full bg-warning-soft px-2.5 py-1 text-[11px] font-medium text-warning xl:inline-flex" title={t("common.demoDataHint")}>
            <span className="size-1.5 rounded-full bg-warning" />
            {t("common.demoData")}
          </span>

          <IconButton label={t("common.language")} size="icon-sm" onClick={() => setLang(lang === "en" ? "ar" : "en")} className="w-auto gap-1.5 px-2.5">
            <Languages />
            <span className="text-[13px] font-semibold">{lang === "en" ? "ع" : "EN"}</span>
          </IconButton>

          <Dropdown
            width="w-44"
            trigger={({ toggle, ...aria }) => (
              <IconButton label={t("common.theme")} size="icon-sm" onClick={toggle} {...aria}>
                {resolved === "dark" ? <Moon /> : <Sun />}
              </IconButton>
            )}
            items={themeItems.map((it) => ({ label: it.label, icon: it.icon, onSelect: () => setTheme(it.value), hint: theme === it.value ? <Check className="size-4 text-brand" /> : undefined }))}
          />

          <NotificationsMenu />

          <Dropdown
            width="w-64"
            trigger={({ toggle, ...aria }) => (
              <button type="button" onClick={toggle} {...aria} className="ms-1 flex items-center gap-2 rounded-xl p-1 transition-colors hover:bg-subtle" aria-label={t("nav.profile")}>
                <Avatar name={user?.name ?? "Admin"} initials={user?.initials} size="sm" />
              </button>
            )}
          >
            {(close) => (
              <div>
                <div className="flex items-center gap-3 px-2.5 py-2.5">
                  <Avatar name={user?.name ?? "Admin"} initials={user?.initials} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
                    <p className="truncate text-xs text-ink-3">{user?.email}</p>
                    {user && <p className="mt-0.5 text-[11px] font-medium text-brand">{label(t, "role", user.role)}</p>}
                  </div>
                </div>
                <div className="my-1 h-px bg-line" />
                <MenuButton
                  icon={Settings}
                  onClick={() => {
                    close();
                    navigate("/settings");
                  }}
                >
                  {t("nav.settings")}
                </MenuButton>
                <MenuButton
                  icon={LogOut}
                  danger
                  onClick={() => {
                    close();
                    signOut();
                    navigate("/login");
                  }}
                >
                  {t("nav.signOut")}
                </MenuButton>
              </div>
            )}
          </Dropdown>
        </div>
      </div>
    </header>
  );
}

function MenuButton({ icon: Icon, children, onClick, danger }: { icon: typeof Bell; children: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[13px] font-medium outline-none transition-colors",
        danger ? "text-danger hover:bg-danger-soft focus:bg-danger-soft" : "text-ink-2 hover:bg-subtle hover:text-ink focus:bg-subtle",
      )}
    >
      <Icon className="size-4" />
      {children}
    </button>
  );
}

function NotificationsMenu() {
  const { t, lang } = useI18n();
  const f = useFormat();
  const navigate = useNavigate();
  const { data } = useNotifications();
  const markRead = useMarkNotificationsRead();
  const unread = data?.filter((n) => !n.read).length ?? 0;

  return (
    <Dropdown
      width="w-[360px] max-w-[calc(100vw-2rem)]"
      trigger={({ toggle, ...aria }) => (
        <IconButton label={t("nav.notifications")} size="icon-sm" onClick={toggle} {...aria} className="relative">
          <Bell />
          {unread > 0 && <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-danger ring-2 ring-canvas" />}
        </IconButton>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between px-3 pt-2 pb-2.5">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-ink">{t("nav.notifications")}</p>
              {unread > 0 && <span className="rounded-full bg-brand-soft px-1.5 py-px text-[11px] font-medium text-brand-ink">{t("nav.newCount", { n: unread })}</span>}
            </div>
            {unread > 0 && (
              <button type="button" onClick={() => markRead.mutate(undefined)} className="text-xs font-medium text-brand hover:underline">
                {t("nav.markAllRead")}
              </button>
            )}
          </div>
          <div className="max-h-[400px] overflow-y-auto">
            {!data?.length && <p className="px-3 py-8 text-center text-[13px] text-ink-3">{t("nav.noNotifications")}</p>}
            {data?.map((n) => {
              const Icon = NOTIF_ICON[n.kind];
              return (
                <button
                  key={n.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    close();
                    if (!n.read) markRead.mutate([n.id]);
                    if (n.href) navigate(n.href);
                  }}
                  className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-start transition-colors hover:bg-subtle focus:bg-subtle focus:outline-none"
                >
                  <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg", n.read ? "bg-subtle text-ink-3" : "bg-brand-soft text-brand")}>
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-[13px] leading-snug", n.read ? "text-ink-2" : "font-semibold text-ink")}>{n.title[lang]}</span>
                    {n.body[lang] && <span className="mt-0.5 line-clamp-2 block text-xs text-ink-3">{n.body[lang]}</span>}
                    <span className="mt-1 block text-[11px] text-ink-3">{f.relative(n.createdAt)}</span>
                  </span>
                  {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Dropdown>
  );
}
