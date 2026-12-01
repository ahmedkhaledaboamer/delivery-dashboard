import { useId } from "react";
import { Percent, SlidersHorizontal, Truck } from "lucide-react";
import type { PricingSettings, Vehicle } from "@/api/types";
import { Field } from "@/components/ui";
import { useT } from "@/i18n/context";
import { label, VEHICLE_ICON } from "@/lib/labels";
import { FarePreview } from "./FarePreview";
import { NumberInput, SettingsCard } from "./fields";
import type { SettingsErrors } from "./model";

const VEHICLES: Vehicle[] = ["motorcycle", "car"];

export function PricingTab({ value: p, errors, onChange }: { value: PricingSettings; errors: SettingsErrors; onChange: (patch: Partial<PricingSettings>) => void }) {
  const t = useT();
  const id = useId();
  const err = (path: string) => {
    const key = errors[`pricing.${path}`];
    return key ? t(key) : undefined;
  };
  const aed = t("common.aed");

  /** One labelled number field. */
  const num = (path: string, labelText: string, v: number, set: (n: number) => void, opts: { suffix?: string; scale?: number; hint?: string } = {}) => (
    <Field label={labelText} htmlFor={`${id}-${path}`} error={err(path)} hint={opts.hint}>
      <NumberInput id={`${id}-${path}`} value={v} onChange={set} suffix={opts.suffix} scale={opts.scale} invalid={!!err(path)} />
    </Field>
  );

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-4">
        <SettingsCard icon={<Truck />} title={t("settings.feesTitle")} subtitle={t("settings.feesSubtitle")}>
          <div className="grid grid-cols-1 gap-3 px-5 pb-5 md:grid-cols-2">
            {VEHICLES.map((v) => {
              const Icon = VEHICLE_ICON[v];
              return (
                <div key={v} className="rounded-xl border border-line bg-subtle/40 p-4">
                  <div className="mb-3.5 flex items-center gap-2.5">
                    <span className="grid size-8 place-items-center rounded-lg bg-surface text-brand ring-1 ring-line">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span className="text-sm font-semibold text-ink">{label(t, "vehicle", v)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {num(`baseFee.${v}`, t("settings.baseFee"), p.baseFee[v], (n) => onChange({ baseFee: { ...p.baseFee, [v]: n } }), { suffix: aed })}
                    {num(`perKm.${v}`, t("settings.perKmFee"), p.perKm[v], (n) => onChange({ perKm: { ...p.perKm, [v]: n } }), { suffix: t("settings.unitAedPerKm") })}
                  </div>
                </div>
              );
            })}
          </div>
        </SettingsCard>

        <SettingsCard icon={<SlidersHorizontal />} title={t("settings.surchargesTitle")} subtitle={t("settings.surchargesSubtitle")}>
          <div className="grid grid-cols-1 gap-4 px-5 pb-5 sm:grid-cols-2">
            {num("expressMultiplier", t("settings.expressMultiplier"), p.expressMultiplier, (n) => onChange({ expressMultiplier: n }), { suffix: "×", hint: t("settings.expressMultiplierHint") })}
            {num("minimumFee", t("settings.minimumFee"), p.minimumFee, (n) => onChange({ minimumFee: n }), { suffix: aed, hint: t("settings.minimumFeeHint") })}
            {num("shoppingFee", t("settings.shoppingFee"), p.shoppingFee, (n) => onChange({ shoppingFee: n }), { suffix: aed, hint: t("settings.shoppingFeeHint") })}
            {num("cancellationFee", t("settings.cancellationFee"), p.cancellationFee, (n) => onChange({ cancellationFee: n }), { suffix: aed, hint: t("settings.cancellationFeeHint") })}
          </div>
        </SettingsCard>

        <SettingsCard icon={<Percent />} title={t("settings.splitTitle")} subtitle={t("settings.splitSubtitle")}>
          <div className="grid grid-cols-1 gap-4 px-5 pb-5 sm:grid-cols-2">
            {num("riderShare", t("settings.riderShare"), p.riderShare, (n) => onChange({ riderShare: n }), { suffix: "%", scale: 100, hint: t("settings.riderShareHint") })}
            {num("storeCommission", t("settings.storeCommission"), p.storeCommission, (n) => onChange({ storeCommission: n }), { suffix: "%", scale: 100, hint: t("settings.storeCommissionHint") })}
          </div>
        </SettingsCard>
      </div>

      <FarePreview pricing={p} className="xl:sticky xl:top-20" />
    </div>
  );
}
