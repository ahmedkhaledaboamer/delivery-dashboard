import { useId, useState, type ReactNode } from "react";
import { Calculator } from "lucide-react";
import type { PricingSettings, Vehicle } from "@/api/types";
import { Card, CardHeader, SegmentedControl, Switch } from "@/components/ui";
import { useT } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label, VEHICLE_ICON } from "@/lib/labels";
import { computeFare } from "./model";

const KM_MIN = 1;
const KM_MAX = 25;

/** Live fare calculator driven by the (unsaved) pricing draft. */
export function FarePreview({ pricing: p, className }: { pricing: PricingSettings; className?: string }) {
  const t = useT();
  const f = useFormat();
  const id = useId();
  const [km, setKm] = useState(6);
  const [vehicle, setVehicle] = useState<Vehicle>("motorcycle");
  const [express, setExpress] = useState(false);
  const fare = computeFare(p, vehicle, km, express);
  const share = p.riderShare;
  const money = (n: number) => f.money(n, 2);

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader icon={<Calculator />} title={t("settings.previewTitle")} subtitle={t("settings.previewSubtitle")} />

      <div className="flex flex-col gap-5 p-5">
        <SegmentedControl<Vehicle>
          ariaLabel={t("settings.previewVehicle")}
          value={vehicle}
          onChange={setVehicle}
          className="grid w-full grid-cols-2 [&>button]:justify-center"
          options={(["motorcycle", "car"] as const).map((v) => {
            const Icon = VEHICLE_ICON[v];
            return { value: v, label: label(t, "vehicle", v), icon: <Icon aria-hidden /> };
          })}
        />

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor={`${id}-km`} className="text-[13px] font-medium text-ink">
              {t("settings.previewDistanceLabel")}
            </label>
            <span className="tabular text-sm font-semibold text-ink">{f.km(km)}</span>
          </div>
          <input
            id={`${id}-km`}
            type="range"
            min={KM_MIN}
            max={KM_MAX}
            step={0.5}
            value={km}
            onChange={(e) => setKm(Number(e.target.value))}
            aria-valuetext={f.km(km)}
            className="mt-3 h-2 w-full cursor-pointer accent-brand"
          />
          <div className="mt-1 flex justify-between text-[11px] text-ink-3">
            <span>{f.km(KM_MIN)}</span>
            <span>{f.km(KM_MAX)}</span>
          </div>
        </div>

        <Switch
          checked={express}
          onChange={setExpress}
          label={label(t, "speed", "express")}
          description={Number.isFinite(p.expressMultiplier) ? t("settings.previewExpressHint", { x: f.number(p.expressMultiplier, 2) }) : undefined}
        />
      </div>

      <div className="border-t border-line bg-subtle/50 p-5" aria-live="polite">
        <p className="text-[13px] font-medium text-ink-2">{t("settings.previewCustomerPays")}</p>
        <p className="tabular mt-1 text-[32px] leading-tight font-semibold tracking-tight text-ink">{fare ? money(fare.fee) : "—"}</p>

        {fare ? (
          <>
            <dl className="mt-4 flex flex-col gap-2 text-[13px]">
              <Line term={t("settings.baseFee")} value={money(fare.base)} />
              <Line term={t("settings.previewDistance", { km: f.number(km, 1), rate: money(p.perKm[vehicle]) })} value={money(fare.distance)} />
              {fare.minimumApplied && <Line term={t("settings.previewMinimum")} value={money(p.minimumFee)} accent />}
              {express && <Line term={t("settings.previewExpress", { x: f.number(p.expressMultiplier, 2) })} value={f.signedMoney(fare.expressExtra)} accent />}
            </dl>

            <div className="mt-5 border-t border-line pt-4">
              <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={t("settings.previewSplitLabel", { rider: f.percent(share), platform: f.percent(1 - share) })}>
                <span className="h-full transition-[width] duration-300" style={{ width: `${share * 100}%`, background: "var(--series-1)" }} />
                <span className="h-full flex-1" style={{ background: "var(--series-3)" }} />
              </div>
              <dl className="mt-3 flex flex-col gap-2 text-[13px]">
                <Split color="var(--series-1)" term={t("settings.previewRider", { pct: f.percent(share) })} value={money(fare.rider)} />
                <Split color="var(--series-3)" term={t("settings.previewPlatform", { pct: f.percent(1 - share) })} value={money(fare.platform)} />
              </dl>
            </div>
          </>
        ) : (
          <p className="mt-3 text-[13px] text-ink-3">{t("settings.previewInvalid")}</p>
        )}
      </div>
    </Card>
  );
}

function Line({ term, value, accent }: { term: ReactNode; value: ReactNode; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={cn("min-w-0 text-ink-3", accent && "text-brand-ink")}>{term}</dt>
      <dd className={cn("tabular shrink-0 font-medium text-ink-2", accent && "text-brand-ink")}>{value}</dd>
    </div>
  );
}

function Split({ color, term, value }: { color: string; term: ReactNode; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="flex min-w-0 items-center gap-2 text-ink-2">
        <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: color }} aria-hidden />
        {term}
      </dt>
      <dd className="tabular shrink-0 font-semibold text-ink">{value}</dd>
    </div>
  );
}
