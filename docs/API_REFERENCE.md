# API reference

Base: same origin as the app. All JSON routes use one envelope (`src/lib/http/api.ts`):

```json
{ "data": … }                                            // success
{ "error": { "code": "validation_error", "message": "…", "details": … } }   // failure
```

Error codes: `unauthenticated` (401), `forbidden` (403), `not_found` (404), `validation_error` (422, Zod issues in `details`), `finance_rule` (422), `rate_limited` (429), `invalid_signature` (401), `too_large` (413), `internal_error` (500). Decimal and BigInt values are serialised as strings or numbers. They are never floats computed on the client.

**Auth types**
- *Public*: no auth. Returns disclosure-filtered aggregates only.
- *Session*: `bc_session` cookie from `/login`, plus the required permission. Mutations also require same-origin (an `Origin` header whose host equals `Host`). Otherwise 403.
- *Cron*: `Authorization: Bearer $CRON_SECRET`.
- *Agent*: `Authorization: Bearer $AGENT_API_TOKEN`.
- *Webhook*: provider signature.

## Health

| Method & path | Auth | Description |
|---|---|---|
| `GET /api/health` | Public | `{status:"ok", db:"ok", time}`. Returns 503 if the DB is unreachable. (Plain JSON, no envelope.) |

## Public API (v1)

| Method & path | Params | Returns |
|---|---|---|
| `GET /api/v1/stats` | `period` = `7d\|30d\|90d\|12m\|all` (default `12m`) | `{ overview: {isDemoData, cards[{key,value,unit,source,lastUpdated}]}, financials: PublicFinancials, goals[] }`. CDN-cacheable for 300 s. |
| `GET /api/v1/financials` | `period` | `{ period, currency, granularity, isDemo, lastUpdated, source, revenue/expenses/netProfit/donations: {value, visible}, series[], breakdown: {projects[], categories[], undisclosed} \| null }` |
| `GET /api/v1/projects` | — | Public projects: slug, name, tagline, description, kind, category, status, launchDate, websiteUrl, links[], revenueAllTime (only if the project's disclosure is FULL), usersOrAudience {key,value,source,recordedAt}, isDemo |
| `GET /api/v1/projects/:slug` | — | Above + `revenueSeries` (12 months, FULL only) + `statusHistory`. 404 for private or unknown projects. |
| `GET /api/v1/goals` | — | Goals: target, current, remaining, percent, currency, bySource, contributions (when FULL), history, milestones, forecast (only when supported), verifiedShare, isDemo |
| `GET /api/v1/media` | — | Public channels: platform, handle, audience, growth30d, averageViews, formats [{format, title, price, currency}] |

Example:
```bash
curl -s 'http://localhost:3000/api/v1/financials?period=30d'
```

## Admin API (session)

| Method & path | Permission | Body / params | Notes |
|---|---|---|---|
| `GET /api/admin/stats` | `finance.read` | `period` | Totals, series, by project/category, goals, attention counters. **Every metric includes `provenance`** {source, lastUpdated, currency, period, verified, collection, isDemo}. |
| `GET /api/admin/transactions` | `finance.read` | `type, projectId (id\|none), verification, payment, from, to, q, page, sort (occurredAt\|amountBase\|createdAt\|type), dir` | `{items, total, page, pages}` (25 per page) |
| `POST /api/admin/transactions` | `finance.write` + same-origin | `TransactionInput` (below) | 201 + created row. Rebuilds summaries. |
| `POST /api/admin/transactions/:id/reverse` | `finance.write` + same-origin | `{ "reason": "≥3 chars" }` | 201 + reversal row. 422 `finance_rule` if already reversed or the row is a reversal. |
| `POST /api/admin/integrations/:id/sync` | `integrations.sync` + same-origin | — | `{status: SUCCESS\|FAILED\|SKIPPED, message}` |
| `GET /api/admin/export/:resource` | resource's read permission | same query params as the admin list (`q`, `f_<field>`, `from`, `to`, `sort`, `dir`) | CSV for any resource in `src/modules/admin/resources.ts`. Audited. Formula-injection guarded. |
| `GET /api/admin/ledger/export` | `finance.read` | ledger filters | CSV of ledger rows (original amount, currency, rate, base amount, statuses, references). Audited. |
| `GET /api/admin/audit/export` | `audit.read` | `action`, `entityType` | CSV of audit log |

`TransactionInput` (`src/modules/finance/schemas.ts`):
```json
{
  "type": "REVENUE|EXPENSE|DONATION|FOUNDER_CONTRIBUTION|INVESTMENT|TRANSFER|SAVINGS_ALLOCATION",
  "amount": "1250.00",             // positive, ≤4 decimals, string or number
  "currency": "USD",               // UZS, USD, EUR, RUB, USDT
  "occurredAt": "2026-12-01",      // accounting date
  "settledAt": "2026-12-03",       // optional cash date (PAID defaults to occurredAt)
  "projectId": "…",                // optional; TRANSFER = destination
  "counterpartyProjectId": "…",    // TRANSFER source (required, must differ)
  "paymentStatus": "PAID",         // PENDING|PAID|FAILED|REFUNDED|CANCELLED
  "revenueSourceId": "…",          // REVENUE only
  "expenseCategoryId": "…",        // EXPENSE only
  "financialCategoryId": "…", "source": "…", "description": "private", "publicDescription": "…",
  "externalProvider": "payme", "externalReference": "…",
  "isRecurring": false, "recurrenceRule": "MONTHLY",
  "exchangeRate": 12198.58          // optional override (currency → base); else looked up in exchange_rates
}
```

Example (from the browser session or with the cookie and Origin set):
```bash
curl -X POST http://localhost:3000/api/admin/transactions \
  -H 'origin: http://localhost:3000' -H 'content-type: application/json' \
  -b "bc_session=$TOKEN" \
  -d '{"type":"EXPENSE","amount":"25","currency":"USD","occurredAt":"2026-12-15"}'
```

## Machine endpoints

| Method & path | Auth | Description |
|---|---|---|
| `GET /api/cron/aggregate` | Cron | Full rebuild of monthly and daily summaries → `{monthly, daily}` row counts. Scheduled hourly (`vercel.json`). |
| `GET /api/cron/sync` | Cron | `runDueSyncs()`. Rebuilds summaries if any sync succeeded → `{ran, results[]}`. Scheduled every 30 min. |
| `POST /api/agent/proposals` | Agent | Body `{agent, reason?, transaction: TransactionInput}` → 201 `{id, status:"PENDING"}`. Proposals only. 100 per hour. |
| `POST /api/webhooks/:provider/:integrationId` | Webhook signature | See [INTEGRATIONS_ARCHITECTURE](INTEGRATIONS_ARCHITECTURE.md#webhooks). Implemented for `telegram_bot` and `stripe`. |

## Server actions (UI mutations)

Server actions run with Next.js's built-in origin check, and every one starts with `requireUser(permission)`.

| File | Actions |
|---|---|
| `src/app/(admin)/login/actions.ts` | `loginAction` (rate-limited: 20 per IP and 5 per e-mail per 15 min), `logoutAction` |
| `src/app/(admin)/admin/[resource]/actions.ts` | `saveResourceAction`, `deleteResourceAction`: generic CRUD for every registered resource |
| `src/app/(admin)/admin/financials/actions.ts` | create, reverse, correct, verify, approve/reject proposal, rebuild summaries |
| `src/app/(admin)/admin/integrations/actions.ts` | test, sync, save config + encrypted credentials, add instance |
| `src/app/(admin)/admin/users/actions.ts` | create user, set roles (SUPER_ADMIN-only for privileged roles), activate/deactivate |
| `src/app/(admin)/admin/settings/actions.ts` | save disclosure settings |
| `src/app/(admin)/admin/reports/actions.ts` | create monthly report draft (from disclosure-filtered data), publish |
| `src/modules/public-forms/actions.ts` | `submitContact`, `submitPartnership` (→ leads), `submitAdvertisingInquiry` (→ advertising order + tracking code). Zod, honeypot, 5 per 10 min per IP. No payments. |
