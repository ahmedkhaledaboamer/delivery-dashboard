import { useMemo } from "react";
import { useI18n, type TFunction } from "@/i18n/context";

/**
 * Language-aware formatting. Always format numbers, money and dates through `useFormat()`
 * so English and Arabic both look right (Arabic keeps Latin digits, as is common in the UAE).
 *
 *   const f = useFormat();
 *   f.money(1250)          → "AED 1,250"      / "1,250 د.إ.‏"
 *   f.compactMoney(48200)  → "AED 48.2K"
 *   f.relative(iso)        → "5 min ago"      / "قبل 5 دقائق"
 */
export function makeFormat(locale: string, t: TFunction) {
  const cache = new Map<string, Intl.NumberFormat>();
  const nf = (opts: Intl.NumberFormatOptions) => {
    const key = JSON.stringify(opts);
    let f = cache.get(key);
    if (!f) {
      f = new Intl.NumberFormat(locale, opts);
      cache.set(key, f);
    }
    return f;
  };
  // Browser time zone, so labels line up with the day/hour buckets the data layer builds.
  const dtf = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, opts);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  const plural = new Intl.PluralRules(locale);
  const toDate = (v: string | number | Date) => (v instanceof Date ? v : new Date(v));

  return {
    number: (n: number, digits = 0) => nf({ maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(n),
    compact: (n: number) => nf({ notation: "compact", maximumFractionDigits: n < 10_000 ? 1 : 1 }).format(n),
    money: (n: number, digits = 0) =>
      nf({ style: "currency", currency: "AED", currencyDisplay: "code", maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n),
    /** Money with an explicit + / − sign (transactions). */
    signedMoney: (n: number) =>
      nf({ style: "currency", currency: "AED", currencyDisplay: "code", maximumFractionDigits: 2, minimumFractionDigits: 0, signDisplay: "exceptZero" }).format(n),
    compactMoney: (n: number) =>
      nf({ style: "currency", currency: "AED", currencyDisplay: "code", notation: "compact", maximumFractionDigits: 1 }).format(n),
    percent: (fraction: number, digits = 0) => nf({ style: "percent", maximumFractionDigits: digits }).format(fraction),
    signedPercent: (fraction: number, digits = 1) => nf({ style: "percent", maximumFractionDigits: digits, signDisplay: "exceptZero" }).format(fraction),
    km: (n: number) => t("common.km", { n: nf({ maximumFractionDigits: 1 }).format(n) }),
    minutes: (min: number) => {
      const m = Math.round(min);
      if (m < 60) {
        // Arabic counts change form (دقيقة / دقيقتان / دقائق); English uses one form.
        const key = `common.min_${plural.select(m)}`;
        const s = t(key, { n: m });
        return s === key ? t("common.min", { n: m }) : s;
      }
      return t("common.hoursMin", { h: Math.floor(m / 60), m: m % 60 });
    },
    date: (v: string | number | Date) => dtf({ day: "numeric", month: "short", year: "numeric" }).format(toDate(v)),
    dateShort: (v: string | number | Date) => dtf({ day: "numeric", month: "short" }).format(toDate(v)),
    weekday: (v: string | number | Date) => dtf({ weekday: "short" }).format(toDate(v)),
    time: (v: string | number | Date) => dtf({ hour: "numeric", minute: "2-digit" }).format(toDate(v)),
    hour: (v: string | number | Date) => dtf({ hour: "numeric" }).format(toDate(v)),
    dateTime: (v: string | number | Date) => dtf({ day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(toDate(v)),
    fullDateTime: (v: string | number | Date) =>
      dtf({ weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(toDate(v)),
    /** "5 min ago", "in 2 days", "yesterday". */
    relative: (v: string | number | Date) => {
      const diff = toDate(v).getTime() - Date.now();
      const abs = Math.abs(diff);
      if (abs < 45_000) return t("common.justNow");
      if (abs < 3_600_000) return rtf.format(Math.round(diff / 60_000), "minute");
      if (abs < 86_400_000) return rtf.format(Math.round(diff / 3_600_000), "hour");
      if (abs < 30 * 86_400_000) return rtf.format(Math.round(diff / 86_400_000), "day");
      return dtf({ day: "numeric", month: "short", year: "numeric" }).format(toDate(v));
    },
  };
}

export type Format = ReturnType<typeof makeFormat>;

export function useFormat(): Format {
  const { locale, t } = useI18n();
  return useMemo(() => makeFormat(locale, t), [locale, t]);
}

/** Change between two periods as a fraction (0.12 = +12%). `null` when there's no baseline. */
export function change(current: number, previous: number): number | null {
  if (!previous) return null;
  return (current - previous) / previous;
}
