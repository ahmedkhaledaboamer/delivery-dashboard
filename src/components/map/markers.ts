/**
 * Leaflet marker icons (L.divIcon with our own HTML) shared by every map in the dashboard.
 *
 * - Riders: round avatar (initials) with a ring colored by status (online = success, on delivery = brand)
 *   and a small vehicle badge.
 * - Stops: pickup = filled circle with a box glyph, drop-off = teardrop pin. Both wear the service color
 *   (categorical), and the *shape* tells pickup from drop-off so color is never the only cue.
 *
 * Icons are cached by their visual key so re-renders (the fleet refreshes every few seconds) reuse the
 * same instance and Leaflet doesn't rebuild the DOM (which would restart the pulse animation).
 * Classes are Tailwind utilities (the files under src/ are scanned), colors are the app's CSS tokens,
 * so markers follow light/dark mode automatically.
 */
import L from "leaflet";
import type { RiderStatus, ServiceType, Vehicle } from "@/api/types";
import { SERVICE_COLOR } from "@/lib/labels";

export const DUBAI_CENTER: [number, number] = [25.15, 55.25];

const svg = (inner: string, size: number, stroke = 2.25) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

// Path data from lucide (motorbike, car, package, flag) — inlined because marker HTML is a string.
const GLYPH = {
  motorcycle:
    '<path d="m18 14-1-3"/><path d="m3 9 6 2a2 2 0 0 1 2-2h2a2 2 0 0 1 1.99 1.81"/><path d="M8 17h3a1 1 0 0 0 1-1 6 6 0 0 1 6-6 1 1 0 0 0 1-1v-.75A5 5 0 0 0 17 5"/><circle cx="19" cy="17" r="3"/><circle cx="5" cy="17" r="3"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  package:
    '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
  flag: '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',
};

export const RIDER_RING: Record<Extract<RiderStatus, "online" | "busy">, string> = { online: "var(--success)", busy: "var(--brand)" };

/** Polyline classes (CSS beats Leaflet's stroke attribute, and CSS variables follow the theme). */
export const SERVICE_STROKE: Record<ServiceType, string> = {
  send: "stroke-[var(--series-1)]",
  receive: "stroke-[var(--series-2)]",
  shopping: "stroke-[var(--series-3)]",
  store: "stroke-[var(--series-4)]",
};
export const STROKE = {
  casing: "stroke-[var(--surface)]",
  brand: "stroke-[var(--brand)]",
  muted: "stroke-[var(--ink-3)]",
};

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const cache = new Map<string, L.DivIcon>();
const cached = (key: string, make: () => L.DivIcon) => {
  let icon = cache.get(key);
  if (!icon) {
    icon = make();
    cache.set(key, icon);
  }
  return icon;
};

export function riderIcon({ initials, status, vehicle, selected = false }: { initials: string; status: RiderStatus; vehicle: Vehicle; selected?: boolean }) {
  const ring = status === "busy" ? RIDER_RING.busy : status === "online" ? RIDER_RING.online : "var(--ink-3)";
  // Idle riders are drawn a step smaller so the busy ones (and the pins) stand out on a crowded map.
  const compact = status !== "busy" && !selected;
  return cached(`rider|${initials}|${status}|${vehicle}|${selected}`, () =>
    L.divIcon({
      className: "apx-marker",
      iconSize: compact ? [36, 36] : [44, 44],
      iconAnchor: compact ? [18, 18] : [22, 22],
      popupAnchor: [0, compact ? -16 : -20],
      html: `
        <div class="relative grid ${compact ? "size-9" : "size-11"} place-items-center">
          ${status === "busy" || selected ? `<span class="absolute inset-2.5 rounded-full opacity-50 motion-safe:animate-pulse-ring" style="background:${ring}"></span>` : ""}
          <span class="relative grid ${compact ? "size-[26px] text-[10px]" : "size-8 text-[11px]"} place-items-center rounded-full bg-surface font-semibold tracking-tight text-ink transition-transform ${selected ? "scale-[1.18]" : ""}"
            style="box-shadow:0 0 0 ${compact ? "2px" : "2.5px"} ${ring}${selected ? ", 0 0 0 7px color-mix(in oklab, var(--brand) 22%, transparent)" : ""}, 0 6px 14px -4px rgb(0 0 0 / 0.35)">${escapeHtml(initials)}</span>
          <span class="absolute end-0 bottom-0 grid ${compact ? "size-3.5" : "size-4"} place-items-center rounded-full text-white ring-2 ring-surface" style="background:${ring}">${svg(GLYPH[vehicle], compact ? 8 : 10, 2.6)}</span>
        </div>`,
    }),
  );
}

export function stopIcon({ kind, service, label, selected = false, dimmed = false }: { kind: "pickup" | "dropoff"; service: ServiceType; label?: string; selected?: boolean; dimmed?: boolean }) {
  const color = SERVICE_COLOR[service];
  return cached(`stop|${kind}|${service}|${label ?? ""}|${selected}|${dimmed}`, () => {
    const state = `${selected ? "scale-[1.2]" : ""} ${dimmed ? "opacity-60" : ""}`;
    if (kind === "pickup") {
      return L.divIcon({
        className: "apx-marker",
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
        html: `
          <div class="grid size-7 place-items-center transition-transform ${state}">
            <span class="grid size-[26px] place-items-center rounded-full text-white" style="background:${color};box-shadow:0 0 0 2.5px var(--surface)${selected ? `, 0 0 0 6px color-mix(in oklab, ${color} 30%, transparent)` : ""}, 0 4px 10px -3px rgb(0 0 0 / 0.4)">${svg(GLYPH.package, 13, 2.4)}</span>
          </div>`,
      });
    }
    const inner = label ? `<span class="text-[11px] font-bold leading-none">${escapeHtml(label)}</span>` : svg(GLYPH.flag, 12, 2.5);
    return L.divIcon({
      className: "apx-marker",
      iconSize: [30, 38],
      iconAnchor: [15, 37],
      popupAnchor: [0, -34],
      html: `
        <div class="relative h-[38px] w-[30px] origin-bottom transition-transform ${state}" style="filter:drop-shadow(0 4px 6px rgb(0 0 0 / 0.35))${selected ? ` drop-shadow(0 0 6px color-mix(in oklab, ${color} 60%, transparent))` : ""}">
          <svg width="30" height="38" viewBox="0 0 30 38" aria-hidden="true" class="absolute inset-0"><path d="M15 1.5C7.5 1.5 1.5 7.4 1.5 14.7c0 9.6 13.5 21.8 13.5 21.8s13.5-12.2 13.5-21.8C28.5 7.4 22.5 1.5 15 1.5z" style="fill:${color};stroke:var(--surface);stroke-width:2.5"/></svg>
          <span class="absolute inset-x-0 top-[7px] mx-auto grid size-4 place-items-center text-white">${inner}</span>
        </div>`,
    });
  });
}

