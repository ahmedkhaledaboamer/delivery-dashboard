# APEX AORA — Admin dashboard

Web admin console for the APEX AORA delivery platform: live operations, orders, riders, customers,
partner stores, finance, promotions, support and settings — in English and Arabic (RTL), light and dark.

> **Frontend only.** There is no backend yet. `src/api/seed.ts` generates realistic, deterministic
> sample data (60 days of Dubai deliveries) and `src/api/mock.ts` imitates the API. Sign in with any
> email and password.

## Run

```bash
npm install
npm run dev         # http://localhost:5173
npm run build       # production build in dist/
npm run preview     # serve the build
npm run typecheck
npm run lint
```

## Pages

| Route | Page |
|---|---|
| `/login` | Sign in |
| `/` | Overview — KPIs, revenue/orders trend, service mix, live operations, busiest hours, top zones & riders |
| `/orders`, `/orders/:id` | Orders list with filters, order details (timeline, route map, assign rider, cancel) |
| `/live` | Live dispatch map (riders and active orders, refreshes every few seconds) |
| `/riders`, `/riders/:id` | Rider list, rider profile (performance, earnings, documents) |
| `/customers` | Customers, loyalty tiers, block/unblock |
| `/stores` | Partner stores, approvals |
| `/finance` | Gross volume, payouts, refunds, transactions, rider payouts |
| `/promotions` | Promo codes and campaigns |
| `/support` | Support tickets inbox |
| `/settings` | General, pricing, team, notifications, appearance |

Press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> anywhere to search orders, riders, customers, stores and tickets.

## Connecting a real backend

Screens only use the hooks in `src/api/hooks.ts`. Replace the function bodies in `src/api/mock.ts`
with real HTTP calls that return the shapes in `src/api/types.ts` — nothing else needs to change.

## Conventions

See [`AGENTS.md`](AGENTS.md) (structure, i18n/RTL rules, design tokens, chart rules).
