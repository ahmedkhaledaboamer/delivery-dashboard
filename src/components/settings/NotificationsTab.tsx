import { BellRing, FileBarChart2, LifeBuoy, Mail, Store } from "lucide-react";
import type { ReactNode } from "react";
import type { GeneralSettings } from "@/api/types";
import { Switch } from "@/components/ui";
import { useT } from "@/i18n/context";
import { useSession } from "@/lib/session";
import { SettingsCard } from "./fields";

type Key = "notifyNewStore" | "notifyUrgentTicket" | "notifyDailyReport";

export function NotificationsTab({ value: g, onChange }: { value: GeneralSettings; onChange: (p: Partial<GeneralSettings>) => void }) {
  const t = useT();
  const { user } = useSession();
  const rows: { key: Key; icon: ReactNode; title: string; body: string }[] = [
    { key: "notifyNewStore", icon: <Store />, title: t("settings.notifyNewStore"), body: t("settings.notifyNewStoreHint") },
    { key: "notifyUrgentTicket", icon: <LifeBuoy />, title: t("settings.notifyUrgent"), body: t("settings.notifyUrgentHint") },
    { key: "notifyDailyReport", icon: <FileBarChart2 />, title: t("settings.notifyDaily"), body: t("settings.notifyDailyHint") },
  ];
  const on = rows.filter((r) => g[r.key]).length;

  return (
    <div className="max-w-3xl">
      <SettingsCard
        icon={<BellRing />}
        title={t("settings.notifTitle")}
        subtitle={t("settings.notifSubtitle", { n: on, total: rows.length })}
      >
        <ul className="divide-y divide-line border-t border-line">
          {rows.map((r) => (
            <li key={r.key} className="flex items-start gap-4 px-5 py-4">
              <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-subtle text-ink-2 [&_svg]:size-[18px]" aria-hidden>
                {r.icon}
              </span>
              <div className="min-w-0 flex-1">
                <Switch checked={g[r.key]} onChange={(v) => onChange({ [r.key]: v })} label={r.title} description={r.body} />
              </div>
            </li>
          ))}
        </ul>
        {user && (
          <div className="flex items-center gap-2 rounded-b-2xl border-t border-line bg-subtle/40 px-5 py-3 text-[13px] text-ink-3">
            <Mail className="size-4 shrink-0" aria-hidden />
            <span>
              {t("settings.notifRecipient")}{" "}
              <span dir="ltr" className="font-medium text-ink-2">
                {user.email}
              </span>
            </span>
          </div>
        )}
      </SettingsCard>
    </div>
  );
}
