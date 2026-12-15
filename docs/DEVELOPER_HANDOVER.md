# Developer handover: for Kebl

You can redesign every page without touching the database, the business logic or the integrations. This guide shows where things live and which lines not to cross.

## Map

```
src/app/globals.css                 DESIGN TOKENS (colors, radius, fonts, chart palette) — start here
src/components/ui/primitives.tsx    Container, Section, PageHeader, Card, Badge, DemoBadge, Button/ButtonLink,
                                    Placeholder, ProgressBar, Stat, Table/Td, EmptyState, cx()
src/components/charts/charts.tsx    TimeSeriesChart (line/area/bar), DonutChart — Recharts, palette from tokens
src/components/layout/              site-header (nav + mobile <details> menu), site-footer, language-switcher, demo-notice
src/components/{projects,goals,financials,dashboard,public}/   public cards, overview cards, financial overview, forms
src/components/admin/               generic admin UI (ActionForm, ConfirmButton, FieldInput, ResourceList/Form)

src/app/(public)/[locale]/**        public pages (server components) — layout.tsx is the public root layout
src/app/(admin)/**                  /login + /admin
src/lib/i18n/                       config.ts (locales), dictionaries/{uz,ru,en}.ts, get-dictionary.ts, page.ts
src/modules/analytics/public.ts     THE ONLY data source for public pages (DTOs)
src/modules/analytics/service.ts    analytics engine (aggregation + readers) — admin + public share it
src/lib/calculations/               pure business rules (finance, goals, disclosure) — unit tested
```

## How a public page gets data

```tsx
// server component
const data = await getPublicFinancials(period);   // from src/modules/analytics/public.ts
return <FinancialOverview data={data} dict={dict} />;
```

- DTOs contain only approved fields and already apply the disclosure settings. Values that may not be shown come back as `null` or `visible: false`. Render "Not disclosed" in those cases.
- Every DTO carries `isDemo`. Show `<DemoBadge/>` and the demo notice whenever it is true.
- Money is formatted with `formatMoney` / `formatCompact` from `src/lib/currency/convert.ts`.

## Redesigning

- **Colors, typography, radius:** edit the CSS variables in `globals.css`. Tailwind classes such as `bg-surface`, `text-muted`, `border-line` and `rounded-card` follow automatically. Fonts are system fonts right now. Add `next/font` in `src/app/(public)/[locale]/layout.tsx`.
- **Components:** restyle the primitives once and every page follows. You can also replace a section component entirely. Keep its props (the DTO) and the page keeps working.
- **Layouts and sections:** the pages are thin compositions of sections. Reorder, replace or add sections freely.
- **Images and illustrations:** the wireframe uses `<Placeholder>` blocks. Swap in `next/image` when assets exist. Remote hosts must be added to `next.config.ts` → `images.remotePatterns`.
- **Animations:** client components only (`"use client"`). Keep data fetching in server components.
- **Charts:** wrappers in `charts.tsx`. Build richer visualisations on top of the same series data.

## Adding things

| Task | How |
|---|---|
| New public page | `src/app/(public)/[locale]/<route>/page.tsx`. Resolve the locale with `resolveLocale` (see existing pages), load the dictionary, read data from `public.ts`. Add a nav link in `site-header.tsx` / `site-footer.tsx`. |
| New public data | Add a function to `public.ts` that reads aggregates and returns an explicit DTO. **Never return a Prisma model.** |
| New UI string | Add the key to `dictionaries/en.ts`. The `Dictionary` type then forces `uz.ts` and `ru.ts` to match. |
| New language | Add the code to `LOCALES` in `src/lib/i18n/config.ts`, create `dictionaries/<code>.ts`, register it in `get-dictionary.ts`. The proxy and switcher pick it up. Content translations go in the `translations` table (helper `localizeMany`, not wired yet). |
| New admin entity | Add **one `ResourceConfig`** to `src/modules/admin/resources.ts`: model, fields, permissions, list/search/filter flags. You get list, search, filters, sorting, pagination, CSV export, a validated form, guarded delete and audit logging for free. For derived fields or rules, add a hook in `src/modules/admin/hooks.ts`. |
| New dashboard metric | Add a reader to `analytics/service.ts` (admin) and, if public, a DTO in `public.ts`. Call it from the page. |
| New integration | See [INTEGRATIONS_ARCHITECTURE.md](INTEGRATIONS_ARCHITECTURE.md#adding-a-new-provider). |
| Schema change | Edit `prisma/schema.prisma` → `npm run db:migrate -- --name <change>` → commit the migration. |

## Do NOT

- ❌ Compute financial metrics in components (sums, profit, conversions). Use `analytics/service.ts` / `public.ts`, which call the pure functions in `lib/calculations`.
- ❌ Query `financial_transactions`, `clients`, `donations` contact fields, etc. from public pages. Public code goes through `public.ts` only.
- ❌ Update or delete ledger rows. Use `reverseTransaction` / `correctTransaction`.
- ❌ Let integrations or AI write ledger rows. They return `transactionProposals`.
- ❌ Put secrets in `NEXT_PUBLIC_*` variables or import `src/lib/database`, `src/lib/security` or `src/modules/**/service.ts` into client components. They are `server-only` and the build fails if you try.
- ❌ Skip `requireUser(permission)` / `requirePageUser(permission)` in a new admin page, action or route. `proxy.ts` is only an optimistic gate.
- ❌ Use floats for money. Use `dec()` / `Decimal` from `src/lib/money/decimal.ts`.

## Conventions

- Server components by default. `"use client"` only for interactivity (forms with `useActionState`, charts, language switcher).
- Route params are Promises in Next 16 (`const { slug } = await params`). `proxy.ts` replaces middleware. Version-matched docs are in `node_modules/next/dist/docs/`.
- API responses use `ok()` / `fail()` / `handleError()` from `src/lib/http/api.ts`.
- Naming: domain logic `src/modules/<domain>/service.ts`; pure rules `src/lib/calculations/*`; components in PascalCase by domain folder.
- Tests: `tests/unit` (pure) and `tests/integration` (DB). Run `npm test` before pushing. Also run `npm run lint`, `npm run typecheck` and `npm run build`.

## Local workflow

```bash
npm run db:dev        # if the local Postgres is not running
npm run dev
npm test && npm run lint && npm run typecheck
```
