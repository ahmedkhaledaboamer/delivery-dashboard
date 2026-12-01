# APEX AORA — Admin dashboard (frontend only)

Web admin console for the APEX AORA delivery app (the Expo app lives in `../mobile`).
**Stack:** Vite 8 · React 19 · TypeScript (strict) · Tailwind CSS v4 · React Router 8 (data router) · TanStack Query 5 · Recharts 3 · react-leaflet 5 · lucide-react · sonner.
There is **no backend yet**: `src/api/seed.ts` generates deterministic Dubai sample data and `src/api/mock.ts` fakes the API.

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # tsc -b
npm run lint       # eslint
npm run build
```

Run typecheck + lint before declaring any task done.

## Layout

| Path | What |
|---|---|
| `src/api/types.ts` | Domain types (orders, riders, customers, stores, tickets, finance, promotions, settings) |
| `src/api/seed.ts` | Seeded sample data (60 days of orders, 48 riders, 260 customers, 24 stores…) |
| `src/api/mock.ts` | Fake backend — async functions with a small delay. **Swap these bodies for real HTTP calls later.** |
| `src/api/hooks.ts` | TanStack Query hooks. Screens only talk to data through these. |
| `src/i18n/` | Translations (`locales/<namespace>.ts` with `en` + `ar`), `useT()`, `useI18n()` |
| `src/lib/format.ts` | `useFormat()` — money, numbers, dates, relative time, km, minutes (language-aware) |
| `src/lib/labels.ts` | Enum → label/tone/icon/color (order status, services, rider status, `TONE_CLASSES`) |
| `src/components/ui/` | Design-system primitives (Button, Card, Badge, DataTable, Drawer, Modal, Dropdown, form controls, StatCard…) |
| `src/components/badges.tsx` | One badge per enum (OrderStatusBadge, ServiceTag, RiderStatusBadge, TierBadge, …) |
| `src/components/charts/` | ChartFrame (+ table view), TrendChart, ColumnChart, SegmentedBar, BarList, Heatmap, MiniTable, Legend |
| `src/components/layout/` | AppShell, Sidebar, Topbar, CommandPalette (Ctrl/⌘+K), nav config |
| `src/components/map/` | Leaflet base map (Esri light/dark tiles, no API key), marker builders, RouteMap, live fleet layers |
| `src/components/drawer-parts.tsx` | Building blocks for detail drawers (sections, mini stats, contact rows with copy, recent orders) |
| `src/lib/url-state.ts` | URL-backed filters: `useListParams(defaults)`, `useUrlParams()`, `oneOf()`, `pageParam()` — use with `DebouncedSearch` from `ui` |
| `src/pages/<area>/` | Route screens (lazy-loaded, see `src/router.tsx`) |

## Rules

**Data**
- Read with the hooks in `src/api/hooks.ts`; mutate with the mutation hooks (they invalidate the right queries). Show a toast (`toast.success(...)` from `sonner`) after a successful mutation.
- Loading: skeletons on first load; on refetch keep the old data dimmed (`placeholderData: keepPreviousData` is already set — use `isPlaceholderData` / DataTable `stale`). Errors: `<ErrorState onRetry={refetch} />`.
- Filters that matter for sharing/back-button live in the URL (`useSearchParams`), e.g. `/orders?status=active&q=marina`.

**Text & RTL (English + Arabic)**
- Never hard-code user-visible text: `const t = useT()` then `t("namespace.key", { n: 3 })`. Every key needs `en` **and** `ar` (Modern Standard Arabic, natural for UAE users; keep "APEX AORA" in Latin letters).
- Shared words are in `common.ts`; enum labels via `label(t, "status", order.status)` from `src/lib/labels.ts`.
- Layout flips automatically in Arabic. Use logical utilities: `ms-/me-/ps-/pe-`, `start-/end-`, `text-start/text-end`, `border-s/border-e`, `rounded-s/e`. Never `ml-/mr-/pl-/pr-/left-/right-/text-left/text-right`.
- Directional icons (arrows, chevrons) get `rtl:rotate-180`. Codes, phone numbers, plates, emails stay LTR: wrap in `<Code>` or add `dir="ltr"`.
- Format numbers/money/dates only through `useFormat()` (`f.money`, `f.number`, `f.percent`, `f.date`, `f.dateTime`, `f.relative`, `f.km`, `f.minutes`).

**Look & feel**
- Use the semantic color tokens (`bg-canvas`, `bg-surface`, `bg-subtle`, `border-line`, `text-ink`, `text-ink-2`, `text-ink-3`, `bg-brand`, `text-brand`, `bg-brand-soft`, `text-brand-ink`, `text-success|warning|danger|info` + `-soft` backgrounds). They switch automatically in dark mode — don't add `dark:` overrides unless really needed.
- Cards: `<Card>` / `className="card"` (rounded-2xl, hairline border, soft shadow). Page title: `<PageHeader>`. Lists: `<DataTable>` + `<Pagination>`. Details: `<Drawer>` (side sheet) or a details page. Confirmations: `<ConfirmDialog>`.
- Status = badge with icon + label (never color alone). Services are categorical colors (`SERVICE_COLOR`, fixed order).
- Charts: wrap in `<ChartFrame>` and always pass a `table` (table-view twin). One y-axis per chart; thin marks; `var(--series-1..4)` colors; legend for ≥ 2 series.
- Mobile-first: everything must work from 360px wide (tables hide secondary columns with `showFrom`, grids collapse).
