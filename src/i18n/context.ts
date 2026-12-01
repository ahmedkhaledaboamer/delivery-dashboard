import { createContext, useContext } from "react";
import type { Lang } from "@/api/types";
import { namespaces } from "./locales";

/**
 * Translations
 * ------------
 * Strings live in src/i18n/locales/<namespace>.ts as { en: {...}, ar: {...} } (same system as the mobile app).
 * Use keys as "namespace.key":   const t = useT();  t("orders.title")  /  t("orders.count", { n: 3 })
 * Placeholders use {name}. Missing Arabic falls back to English, a missing key shows the key itself.
 */
type Dict = Record<string, string>;

const flatten = (lang: Lang): Dict => {
  const out: Dict = {};
  for (const [ns, d] of Object.entries(namespaces)) {
    for (const [k, v] of Object.entries((d as Record<Lang, Dict>)[lang] ?? {})) out[`${ns}.${k}`] = v;
  }
  return out;
};
const tables: Record<Lang, Dict> = { en: flatten("en"), ar: flatten("ar") };

export type TFunction = (key: string, vars?: Record<string, string | number>) => string;

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  let s = tables[lang][key] ?? tables.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export type I18nValue = {
  lang: Lang;
  dir: "ltr" | "rtl";
  /** BCP-47 locale for Intl formatting (Latin digits in Arabic, as is common in the UAE). */
  locale: string;
  setLang: (lang: Lang) => void;
  t: TFunction;
};

export const I18nContext = createContext<I18nValue | null>(null);

export function useI18n(): I18nValue {
  const v = useContext(I18nContext);
  if (!v) throw new Error("useI18n must be used inside <I18nProvider>");
  return v;
}

export const useT = () => useI18n().t;
