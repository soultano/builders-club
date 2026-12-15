# Integrations architecture

## Principles

- **No fake integrations.** A provider's status stays `NOT_CONNECTED` until a real connection test or sync succeeds. Its `implementation` field states what code exists: `IMPLEMENTED`, `PARTIAL`, `INTERFACE_ONLY` or `MANUAL_ONLY`.
- **MCP is not a data pipeline.** MCP servers (Vercel, Windsor.ai, vidIQ…) are attached to the operator's AI session, not to the deployed app. Scheduled collection uses **official APIs and webhooks**. MCP is useful for AI-assisted analysis. Anything an AI produces goes through the same validated paths (proposals, manual entry).
- **Money is never posted automatically.** Payment and revenue events from integrations or AI become `financial_transaction_proposals`, and a human with `finance.approve` turns them into **UNVERIFIED** ledger rows.
- If neither an API nor MCP is reliable, the fallback is **manual entry** in the admin (and CSV import, see Known limitations).

## Pipeline

```
External platform
   ↓ official API / webhook
Provider adapter          src/modules/integrations/providers/*.ts   (implements IntegrationProvider)
   ↓ SyncResult (normalised)
Validation & normalisation src/modules/integrations/sync.ts → persistResult() (zod metricSchema; TransactionInput for proposals)
   ↓
Sync engine               runSync() / runDueSyncs(): idempotency, logs, retry bookkeeping, backoff
   ↓
PostgreSQL                integration_metrics, media_metrics, project_metrics, exchange_rates, financial_transaction_proposals
   ↓
Analytics aggregation     src/modules/analytics/service.ts (recomputeFinancialSummaries + readers)
   ↓
Admin dashboards + public dashboards (public.ts, disclosure-filtered)
```

## Connector interface (`src/modules/integrations/types.ts`)

```ts
interface IntegrationProvider {
  key; name; category; type; authMethod;
  implementation: "IMPLEMENTED" | "PARTIAL" | "INTERFACE_ONLY" | "MANUAL_ONLY";
  capabilities: Capability[];           // capability registry
  credentials: CredentialSpec[];        // { key, label, envVar?, secret, required }
  configFields?;                        // non-secret settings (repo, channelId…)
  availableData; permissions; limitations; docsUrl; defaultSyncMinutes;
  connect?(); disconnect?(); testConnection?(); fetchMetrics?(); syncData?();
  verifyWebhook?(rawBody, headers, ctx); handleWebhook?(payload, ctx);
  getCapabilities();
}
```

All methods are optional. The engine and the admin UI check what exists: no `testConnection` means no "Test" button, and no `syncData` means a sync is logged as SKIPPED. Providers **never touch the DB**. They return a `SyncResult` (`metrics`, `exchangeRates`, `channelSnapshot`, `projectMetrics`, `transactionProposals`, `details`).

`ProviderContext.credential(key)` reads the encrypted DB credential first (AES-256-GCM), then falls back to the env var named in the spec. Plaintext is never stored and never sent to the browser. The admin credential inputs are write-only.

Registry: `src/modules/integrations/registry.ts`. The seed creates one `integrations` row per provider.

## Sync engine (`src/modules/integrations/sync.ts`)

| Concern | Implementation |
|---|---|
| Idempotency | `idempotency_key = <integrationId>:<trigger>:<time window>` (window = sync frequency; 1 min for manual) is unique in `integration_sync_logs`. A duplicate run returns SKIPPED. Metric writes are upserts on natural keys. Webhooks are unique per (integration, event_id). Proposals are skipped when (external_provider, external_reference) is already in the ledger. |
| Retry inside a call | `httpJson()`: 15 s timeout, up to 3 retries on 429/5xx/network errors, exponential backoff with jitter, honours `Retry-After` (capped at 30 s). |
| Retry across runs | `consecutive_failures` increments on failure. `next_sync_at` backs off 10 m → 20 m → 40 m … up to 24 h. The scheduler uses trigger `RETRY` for failing integrations. |
| Rate limits | Retry-After handling plus per-provider frequencies (`sync_frequency_minutes`). Quotas are listed per provider below. |
| Logging | Every run writes `integration_sync_logs` (status, fetched/written counts, error, attempt). Manual syncs and credential changes are audited (the secret values are never logged). |
| Freshness | `last_sync_at` and `last_success_at`. The admin list shows age and marks **stale** when age is more than 2× the frequency. Failed integrations appear on the admin Overview. |
| Historical snapshots | `integration_metrics` (per day + dimension), `media_metrics` (per channel/day/source), `project_metrics`, `exchange_rates` (per day/source). |
| Scheduling | `vercel.json` schedule `integrations-sync` (every 30 min) → `GET /api/cron/sync` (Bearer `CRON_SECRET`) → `runDueSyncs()` (enabled + CONNECTED/ERROR + due, max 20 per run). Integrations must pass a **Test connection** (→ CONNECTED) before they are scheduled. |
| Manual | Admin → Integrations → *Sync now* / *Test connection*, or `POST /api/admin/integrations/:id/sync`. |

## Webhooks

`POST /api/webhooks/:provider/:integrationId`
1. The integration must exist and match the provider, and the provider must implement `verifyWebhook`. Otherwise 404.
2. The body is limited to 1 MB and the **signature is verified before parsing is trusted**. Invalid → 401 + audit `webhook.rejected`.
3. Stored in `integration_webhooks` with unique (integration, event_id). Duplicates return `{duplicate:true}`.
4. `handleWebhook` → `persistResult` (metrics/proposals) → status PROCESSED/FAILED.

Implemented verifiers: **Telegram** (`X-Telegram-Bot-Api-Secret-Token`, constant-time compare) and **Stripe** (`Stripe-Signature` v1 HMAC-SHA256 over `t.payload`, 5-minute tolerance). Verified live: an invalid Telegram secret is rejected with 401.

## AI agents

`POST /api/agent/proposals` (Bearer `AGENT_API_TOKEN`, 100 per hour) creates a proposal only. The ledger is unchanged until approval. This is the path for an MCP-connected reconciler or classifier. Verified: a request without a token returns 401. The approve/reject flow is covered by integration tests.

## Provider table

Connection status as of **2026-12-15**. "Implemented" means the adapter code makes real API calls. **Only `cbu_rates` has been run against a live API through the app.** Everything else is untested until credentials exist.

| Provider (key) | Method | Auth | What it collects | Permissions needed | Limitations | Implementation | Credentials / env vars | Status today |
|---|---|---|---|---|---|---|---|---|
| CBU rates (`cbu_rates`) | Official public JSON API | none | Daily official UZS rates (USD, EUR, RUB configurable); USDT mapped 1:1 to USD | none | Once per business day; no USDT rate | IMPLEMENTED | — | ✅ **CONNECTED — live sync verified** (USD 12198.58 on 2026-12-15) |
| GitHub (`github`) | REST v3 | token (optional for public repos) | Stars, forks, open issues, commits 30 d, releases per repo | Public: none. Private: fine-grained PAT, read-only Metadata + Contents | 60 req/h anonymous, 5,000 with token; commits capped at 100/sync | IMPLEMENTED (not run) | `GITHUB_TOKEN` + config `repos` (owner/name, …) | NOT CONNECTED (no repo configured) |
| Vercel (`vercel`) | REST API | bearer token | Deployments 30 d, failed builds, ready builds | Team access token | No usage/billing metrics via this API; 100/page | IMPLEMENTED (not run) | `VERCEL_TOKEN`; config `teamId`, `projectId` (optional) | NOT CONNECTED |
| Telegram Bot (`telegram_bot`) | Bot API + webhook | bot token + webhook secret | Member count of channel/group; Stars `successful_payment` → proposal | Bot added as admin of the channel | **No views/reach/post stats via Bot API** (needs MTProto, not implemented); Mini App analytics must be emitted by the app | PARTIAL | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`; config `chatId` | NOT CONNECTED |
| YouTube (`youtube`) | Data API v3 (+ Analytics API) | API key (+ OAuth for Analytics) | Subscribers, views, video count | API key with YouTube Data API v3 enabled; Analytics: owner OAuth `yt-analytics.readonly`, `yt-analytics-monetary.readonly` | 10,000 units/day; rounded subscriber counts; **watch time / revenue need OAuth — not implemented** | PARTIAL | `YOUTUBE_API_KEY`; config `channelId` | NOT CONNECTED |
| Instagram (`instagram`) | Graph API (v21.0 hard-coded) | long-lived user token | Followers, media count | `instagram_basic`, `instagram_manage_insights`, `pages_show_list`, `pages_read_engagement`; Meta App Review | Business/Creator accounts only; tokens expire in 60 days; insights/reach **not implemented yet** | PARTIAL | credential `access_token` (stored encrypted, no env var); config `igUserId`. `META_APP_ID/SECRET` reserved for a future OAuth flow | NOT CONNECTED |
| GA4 (`ga4`) | Data API | service account | Users, sessions, sources, conversions, revenue | Service account as Viewer on the property | **Not implemented** (needs JWT signing); 24–48 h latency | INTERFACE_ONLY | `service_account_json`; config `propertyId` | NOT CONNECTED |
| Search Console (`search_console`) | Search Analytics API | service account | Clicks, impressions, CTR, position | Service account added as user on the property | **Not implemented**; ~2–3 day delay | INTERFACE_ONLY | `service_account_json`; config `siteUrl` | NOT CONNECTED |
| Yandex Metrica (`yandex_metrica`) | Reporting API | OAuth token | Visits, users, pageviews (yesterday) | OAuth app with `metrika:read` | Sampling; sources/goals pending | IMPLEMENTED (not run) | `YANDEX_METRICA_TOKEN`; config `counterId` | NOT CONNECTED |
| Stripe (`stripe`) | Webhooks | signing secret | `payment_intent.succeeded`, `checkout.session.completed` → proposals | Webhook endpoint in Stripe dashboard | Not available to Uzbekistan-registered entities (needs a foreign entity); API pulls not implemented | PARTIAL | `STRIPE_WEBHOOK_SECRET` (+ `STRIPE_SECRET_KEY` reserved) | NOT CONNECTED |
| Payme (`payme`) | Merchant API (JSON-RPC, Payme calls us) | Basic auth | — | Merchant contract; endpoint registered in the cabinet | Needs an order/payment state machine + amount validation in tiyin; **not implemented** | INTERFACE_ONLY | `PAYME_MERCHANT_KEY` | NOT CONNECTED |
| Click (`click`) | SHOP API (Prepare/Complete) | MD5 sign with secret | — | Merchant agreement; URLs registered | Same as Payme; **not implemented** | INTERFACE_ONLY | `CLICK_SECRET_KEY`; config `serviceId`, `merchantId` | NOT CONNECTED |
| Crypto (`crypto`) | Manual | — | Manually recorded transfers (tx hash as external reference) | — | Legal framework (NAPP licensing) to be checked; no provider | MANUAL_ONLY | — | n/a |
| Manual & CSV (`manual`) | Admin forms | session | Any metric/transaction | Relevant write permission | Rows marked MANUAL and UNVERIFIED until verified; **CSV import UI not built** | IMPLEMENTED (manual entry) | — | n/a |
| Vercel MCP (`mcp_vercel`) | MCP (AI workspace) | operator's account | Projects, deployments, logs | — | Not callable from the app runtime | MANUAL_ONLY | — | available to AI session only |
| Windsor.ai MCP (`mcp_windsor`) | MCP (AI workspace) | Windsor account | 350+ connectors once linked | — | Not callable from the app; its REST API could become an adapter (paid) | MANUAL_ONLY | — | available to AI session only |
| vidIQ MCP (`mcp_vidiq`) | MCP (AI workspace) | vidIQ account | YouTube analytics for connected channels | — | Not callable from the app runtime | MANUAL_ONLY | — | available to AI session only |

## How to connect a provider (admin)

1. Admin → Integrations → open the provider.
2. Fill in the config fields. Paste secrets into the credential fields: they are encrypted, and the fields stay empty afterwards. Alternatively, set the env var.
3. Optionally link a **project** (project metrics target) or **media channel** (channel snapshot target).
4. **Test connection.** On success the status becomes CONNECTED. Then **Sync now**. After that, the schedule picks it up.

## Adding a new provider

1. Create `src/modules/integrations/providers/<name>.ts` that exports an `IntegrationProvider`. Only implement what the official API supports, and fill `limitations` honestly.
2. Add it to `PROVIDERS` in `registry.ts`.
3. Re-run `npm run db:seed` (it creates missing integration rows) or add an integration row manually.
4. If it emits money events, return `transactionProposals`. Never write ledger rows.
