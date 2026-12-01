import type { PricingSettings, Settings, Vehicle } from "@/api/types";

export const SETTINGS_TABS = ["general", "pricing", "team", "notifications", "appearance"] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];

export const parseTab = (raw: string | null): SettingsTab => ((SETTINGS_TABS as readonly string[]).includes(raw ?? "") ? (raw as SettingsTab) : "general");

/** Field path → translation key of the error message. */
export type SettingsErrors = Partial<Record<string, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const isEmail = (v: string) => EMAIL.test(v.trim());

/** Validate a settings draft. Percent fields are stored as 0..1. */
export function validateSettings(s: Settings): SettingsErrors {
  const e: SettingsErrors = {};
  const g = s.general;
  const p = s.pricing;

  if (!g.companyName.trim()) e["general.companyName"] = "settings.errRequired";
  if (!g.supportEmail.trim()) e["general.supportEmail"] = "settings.errRequired";
  else if (!isEmail(g.supportEmail)) e["general.supportEmail"] = "settings.errEmail";
  if (!g.supportPhone.trim()) e["general.supportPhone"] = "settings.errRequired";
  else if (!/^\+?[\d\s()-]{7,}$/.test(g.supportPhone.trim())) e["general.supportPhone"] = "settings.errPhone";
  if (!Number.isFinite(g.maxAssignRadiusKm)) e["general.maxAssignRadiusKm"] = "settings.errNumber";
  else if (g.maxAssignRadiusKm <= 0) e["general.maxAssignRadiusKm"] = "settings.errPositive";

  const money = (path: string, v: number) => {
    if (!Number.isFinite(v)) e[path] = "settings.errNumber";
    else if (v < 0) e[path] = "settings.errNegative";
  };
  for (const vehicle of ["motorcycle", "car"] as const) {
    money(`pricing.baseFee.${vehicle}`, p.baseFee[vehicle]);
    money(`pricing.perKm.${vehicle}`, p.perKm[vehicle]);
  }
  money("pricing.shoppingFee", p.shoppingFee);
  money("pricing.minimumFee", p.minimumFee);
  money("pricing.cancellationFee", p.cancellationFee);

  if (!Number.isFinite(p.expressMultiplier)) e["pricing.expressMultiplier"] = "settings.errNumber";
  else if (p.expressMultiplier < 1) e["pricing.expressMultiplier"] = "settings.errMultiplier";

  const percent = (path: string, v: number) => {
    if (!Number.isFinite(v)) e[path] = "settings.errNumber";
    else if (v < 0 || v > 1) e[path] = "settings.errPercent";
  };
  percent("pricing.riderShare", p.riderShare);
  percent("pricing.storeCommission", p.storeCommission);
  return e;
}

/** Deep equality for the plain settings object (NaN counts as a change). */
export const sameSettings = (a: Settings, b: Settings) => JSON.stringify(a) === JSON.stringify(b);

export type Fare = {
  base: number;
  distance: number;
  /** base + distance, before the minimum and express. */
  raw: number;
  minimumApplied: boolean;
  expressExtra: number;
  fee: number;
  rider: number;
  platform: number;
};

/** fee = max(minimum, base + perKm × km) × (express ? multiplier : 1). Null when a value is invalid. */
export function computeFare(p: PricingSettings, vehicle: Vehicle, km: number, express: boolean): Fare | null {
  const base = p.baseFee[vehicle];
  const distance = p.perKm[vehicle] * km;
  const values = [base, distance, p.minimumFee, p.expressMultiplier, p.riderShare];
  if (values.some((v) => !Number.isFinite(v))) return null;
  if (base < 0 || distance < 0 || p.minimumFee < 0 || p.expressMultiplier < 1 || p.riderShare < 0 || p.riderShare > 1) return null;
  const raw = base + distance;
  const floor = Math.max(p.minimumFee, raw);
  const fee = floor * (express ? p.expressMultiplier : 1);
  const rider = fee * p.riderShare;
  return { base, distance, raw, minimumApplied: p.minimumFee > raw, expressExtra: fee - floor, fee, rider, platform: fee - rider };
}
