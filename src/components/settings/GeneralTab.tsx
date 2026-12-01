import { useId } from "react";
import { AlertTriangle, Building2, Lock, ServerCog, Workflow } from "lucide-react";
import type { GeneralSettings } from "@/api/types";
import { Field, Input, Select, type SelectOption } from "@/components/ui";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { NumberInput, SettingsCard, SwitchRow } from "./fields";
import type { SettingsErrors } from "./model";

const TIMEZONES = [
  ["Asia/Dubai", "settings.tzDubai"],
  ["Asia/Muscat", "settings.tzMuscat"],
  ["Asia/Riyadh", "settings.tzRiyadh"],
  ["Asia/Qatar", "settings.tzDoha"],
  ["Asia/Bahrain", "settings.tzBahrain"],
  ["Europe/London", "settings.tzLondon"],
  ["UTC", "settings.tzUtc"],
] as const;

export function GeneralTab({ value: g, errors, onChange }: { value: GeneralSettings; errors: SettingsErrors; onChange: (p: Partial<GeneralSettings>) => void }) {
  const t = useT();
  const id = useId();
  const err = (k: keyof GeneralSettings) => {
    const key = errors[`general.${k}`];
    return key ? t(key) : undefined;
  };
  const tzOptions: SelectOption[] = TIMEZONES.map(([value, key]) => ({ value, label: t(key) }));
  if (!tzOptions.some((o) => o.value === g.timezone)) tzOptions.unshift({ value: g.timezone, label: g.timezone });

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
      <SettingsCard icon={<Building2 />} title={t("settings.companyTitle")} subtitle={t("settings.companySubtitle")}>
        <div className="grid grid-cols-1 gap-4 px-5 pb-5 sm:grid-cols-2">
          <Field className="sm:col-span-2" label={t("settings.companyName")} htmlFor={`${id}-name`} error={err("companyName")}>
            <Input id={`${id}-name`} value={g.companyName} invalid={!!err("companyName")} onChange={(e) => onChange({ companyName: e.target.value })} autoComplete="organization" />
          </Field>
          <Field label={t("settings.supportEmail")} htmlFor={`${id}-email`} error={err("supportEmail")}>
            <Input
              id={`${id}-email`}
              type="email"
              dir="ltr"
              className="text-start"
              value={g.supportEmail}
              invalid={!!err("supportEmail")}
              onChange={(e) => onChange({ supportEmail: e.target.value })}
              autoComplete="email"
            />
          </Field>
          <Field label={t("settings.supportPhone")} htmlFor={`${id}-phone`} error={err("supportPhone")}>
            <Input
              id={`${id}-phone`}
              type="tel"
              dir="ltr"
              className="text-start"
              value={g.supportPhone}
              invalid={!!err("supportPhone")}
              onChange={(e) => onChange({ supportPhone: e.target.value })}
              autoComplete="tel"
            />
          </Field>
          <Field label={t("settings.timezone")} htmlFor={`${id}-tz`} hint={t("settings.timezoneHint")}>
            <Select id={`${id}-tz`} value={g.timezone} options={tzOptions} onChange={(e) => onChange({ timezone: e.target.value })} />
          </Field>
          <Field label={t("settings.currency")} htmlFor={`${id}-cur`} hint={t("settings.currencyHint")}>
            <Input id={`${id}-cur`} value={t("settings.currencyValue")} readOnly disabled icon={<Lock />} />
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard icon={<Workflow />} title={t("settings.operationsTitle")} subtitle={t("settings.operationsSubtitle")}>
        <div className="divide-y divide-line border-t border-line">
          <div>
            <SwitchRow checked={g.autoAssign} onChange={(v) => onChange({ autoAssign: v })} label={t("settings.autoAssign")} description={t("settings.autoAssignHint")} />
            <div className={cn("px-5 pb-4 transition-opacity", !g.autoAssign && "opacity-60")}>
              <Field label={t("settings.maxRadius")} htmlFor={`${id}-radius`} error={err("maxAssignRadiusKm")} hint={g.autoAssign ? t("settings.maxRadiusHint") : t("settings.maxRadiusOff")}>
                <div className="max-w-48">
                  <NumberInput
                    id={`${id}-radius`}
                    value={g.maxAssignRadiusKm}
                    onChange={(v) => onChange({ maxAssignRadiusKm: v })}
                    suffix={t("settings.unitKm")}
                    invalid={!!err("maxAssignRadiusKm")}
                    disabled={!g.autoAssign}
                  />
                </div>
              </Field>
            </div>
          </div>
          <SwitchRow checked={g.allowCash} onChange={(v) => onChange({ allowCash: v })} label={t("settings.allowCash")} description={t("settings.allowCashHint")} />
          <SwitchRow checked={g.allowScheduling} onChange={(v) => onChange({ allowScheduling: v })} label={t("settings.allowScheduling")} description={t("settings.allowSchedulingHint")} />
        </div>
      </SettingsCard>

      <SettingsCard tone="danger" className="xl:col-span-2" icon={<ServerCog />} title={t("settings.dangerTitle")} subtitle={t("settings.dangerSubtitle")}>
        <div className="border-t border-danger/20">
          <SwitchRow checked={g.maintenanceMode} onChange={(v) => onChange({ maintenanceMode: v })} label={t("settings.maintenance")} description={t("settings.maintenanceHint")} />
          {g.maintenanceMode && (
            <div role="status" className="mx-5 mb-5 flex items-start gap-2.5 rounded-xl bg-danger-soft px-3.5 py-3 text-[13px] text-danger">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{t("settings.maintenanceOn")}</span>
            </div>
          )}
        </div>
      </SettingsCard>
    </div>
  );
}
