import { useCallback } from "react";
import { useSearchParams } from "react-router";

/**
 * URL-backed page state (filters, tabs, pagination) so views survive reload, sharing and back/forward.
 */

/** Narrow a URL value to one of the allowed options; anything else → `fallback` (default: the first option). */
export function oneOf<T extends string, F extends string = T>(value: string | null, allowed: readonly T[], fallback?: F): T | F {
  if (value != null && (allowed as readonly string[]).includes(value)) return value as T;
  return fallback ?? (allowed[0] as unknown as F);
}

/** Positive integer from the URL (`?page=3`), or the fallback. */
export function pageParam(value: string | null, fallback = 1) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : fallback;
}

type Patch = Record<string, string | number | null | undefined>;

/**
 * List-page state kept in the URL so filters survive reload, sharing and back/forward.
 *
 *   const [params, update] = useListParams({ status: "all", view: "table" });
 *   update({ status: "online" })            // pushes a history entry, resets ?page
 *   update({ q }, { replace: true })        // typing: replace instead of push
 *   update({ customer: id }, { keepPage: true })
 *
 * Values equal to their default (or empty) are removed from the URL to keep links short.
 * `defaults` must be a stable (module-level) object.
 */
export function useListParams(defaults: Record<string, string>) {
  const [params, setParams] = useSearchParams();
  const update = useCallback(
    (patch: Patch, opts: { replace?: boolean; keepPage?: boolean } = {}) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, raw] of Object.entries(patch)) {
            const v = raw == null ? "" : String(raw);
            if (v === "" || v === defaults[k] || (k === "page" && v === "1")) next.delete(k);
            else next.set(k, v);
          }
          if (!opts.keepPage && !("page" in patch)) next.delete("page");
          return next;
        },
        { replace: opts.replace },
      ),
    [setParams, defaults],
  );
  return [params, update] as const;
}

/**
 * Search params + a patch-style setter. `null`/`""` removes a key, so default values stay out of the URL.
 * Uses `replace` so typing in a search box doesn't flood the history.
 */
export function useUrlParams() {
  const [params, setParams] = useSearchParams();
  const update = useCallback(
    (patch: Patch) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v == null || v === "") next.delete(k);
            else next.set(k, String(v));
          }
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );
  return [params, update] as const;
}
