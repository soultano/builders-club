# Database schema

Source: `prisma/schema.prisma` (63 models, PostgreSQL). Migrations: `prisma/migrations/`. Seed: `prisma/seed.ts`.

Conventions:
- Tables are snake_case plural; columns are snake_case.
- Money is `Decimal(20,4)` plus an ISO currency code. Floats are never used.
- Converted amounts always keep the **original amount, currency and rate used**.
- `is_demo = true` marks seeded sample rows. Public pages label them DEMO, and `npm run db:purge-demo` removes them.

## Domains and tables

### Users & permissions
| Table | Key fields |
|---|---|
| `users` | email (unique), name, password_hash (bcrypt), is_active, last_login_at |
| `roles` | code: SUPER_ADMIN, ADMIN, FINANCE_MANAGER, PROJECT_MANAGER, EDITOR, ANALYST, VIEWER |
| `permissions` | code, e.g. `finance.write` (31 codes, defined in `src/lib/permissions/index.ts`) |
| `role_permissions`, `user_roles` | join tables (seeded from `ROLE_PERMISSIONS`) |
| `sessions` | token_hash (SHA-256 of the cookie token), user_id, expires_at, ip, user_agent |
| `rate_limit_buckets` | key, count, window_end (fixed-window limiter) |
| `audit_logs` | actor_id, actor_type (USER/SYSTEM/INTEGRATION/AI_AGENT), action, entity_type, entity_id, before, after (JSON). Append-only. |

> Note: the app's runtime authorisation uses the code mapping in `src/lib/permissions` (roles from `user_roles` → permissions). The `role_permissions` rows are a seeded mirror kept for future runtime-editable roles.

### Projects
| Table | Key fields |
|---|---|
| `projects` | slug, name, tagline, description, kind (DIGITAL_PRODUCT, TELEGRAM_APP, WEBSITE, GAME, MEDIA_ASSET, AGENCY_SERVICE, EDUCATION, EXPERIMENT, OTHER), category_id, **status** (IDEA, DEVELOPMENT, ACTIVE, PAUSED, ARCHIVED, SOLD), launch_date, website_url, owner_id, revenue_model, **visibility** (PUBLIC/UNLISTED/PRIVATE), **financial_disclosure** (FULL/AGGREGATED/PRIVATE), is_featured |
| `project_categories` | slug, name, sort_order (seeded: the 6 homepage ecosystem categories) |
| `project_members` | project_id + user_id, role |
| `project_links` | type (website/telegram/instagram/youtube/tiktok/github/app/other), url, is_public. Holds social accounts. |
| `project_metrics` | metric_key (users, active_users, audience…), value, recorded_at, source, collection_method, verification, is_public. Unique (project, key, date, source). |
| `project_status_history` | from/to status, changed_by, changed_at. Written automatically when status changes in admin. |

### Finance
| Table | Key fields |
|---|---|
| `currencies` | code (UZS, USD, EUR, RUB, USDT), decimals |
| `exchange_rates` | base, quote, rate `Decimal(24,10)`, date, source (`cbu.uz`, `manual`, `seed-fallback`). Unique (base, quote, date, source). |
| `financial_categories`, `revenue_sources`, `expense_categories` | slug, name |
| **`financial_transactions`** | the ledger (see below) |
| `financial_transaction_proposals` | proposed_by (`integration:x` / `ai:x`), payload JSON, status PENDING/APPROVED/REJECTED, reviewer, result_tx_id |
| `project_budgets` | project, expense category, period, amount, currency |
| `monthly_financial_summaries` | project_id (NULL = consolidated), category_slug, month, base_currency, revenue, expenses, net_profit, cash_in, cash_out, donations, founder_contributions, investments, transaction_count, verified_share, has_demo_data |
| `daily_financial_summaries` | same as monthly at day granularity (for the 7d/30d/90d filters) |
| `financial_allocations` | transaction_id, goal_id / project_id, purpose, amount (earmarks part of a transaction) |

**Ledger row (`financial_transactions`):** project_id (NULL = ecosystem level), **type** (REVENUE, EXPENSE, DONATION, FOUNDER_CONTRIBUTION, INVESTMENT, TRANSFER, SAVINGS_ALLOCATION), **amount + currency (original)**, exchange_rate, base_currency, amount_base, **occurred_at** (accounting date), **settled_at** (cash date, NULL = unpaid), revenue_source_id, expense_category_id, financial_category_id, source, description (private), public_description, payment_status (PENDING/PAID/FAILED/REFUNDED/CANCELLED), verification_status (UNVERIFIED/VERIFIED/REJECTED), ledger_status (POSTED/VOIDED), collection_method (MANUAL/AUTOMATIC/CSV_IMPORT/WEBHOOK), external_provider + external_reference (unique pair), is_recurring + recurrence_rule, counterparty_project_id (TRANSFER source), transfer_group_id, **reverses_id** (unique), created_by_id, verified_by_id/at.

### Goals
| Table | Key fields |
|---|---|
| `goals` | slug, code ("GOAL 01"), title, description, target_amount, currency, start/target date, status, is_public, show_contributions |
| `goal_contributions` | goal_id, **source** (BUSINESS_REVENUE, FOUNDER, EXTERNAL_DONATION, SAVINGS_ALLOCATION), amount + currency (original), exchange_rate, amount_goal_currency, contributed_at, **transaction_id (unique)**, **donation_id (unique)**, verification |
| `goal_categories`, `goal_milestones`, `goal_progress_history` | categories, milestones (target_amount, reached_at), progress snapshots |

The seed creates the three founder goals as **real (non-demo)** rows: AI WORKSTATION 195,000,000 UZS; SMART HOME WORKSPACE 60,000 USD; BMW M5 G90 2,200,000,000 UZS. Their demo contributions are flagged `is_demo`.

### Media & advertising
`media_platforms` (YOUTUBE, INSTAGRAM, TELEGRAM, TIKTOK, WEBSITE, ONLINE_MAGAZINE, OTHER) · `media_channels` (platform, project, handle, external_id, visibility, accepts_ads) · `media_metrics` (daily snapshot: followers, subscribers, views, reach, engagement_rate, average_views, revenue, ad_price, source, collection_method; unique channel+date+source) · `media_content` · `advertising_inventory` (channel, format, title) · `advertising_rates` (price, currency, package_name, min_quantity, discount_percent, validity) · `advertising_orders` (tracking_code, contact fields, desired_date, quantity, budget, status INQUIRY→…→COMPLETED/CANCELLED, quoted_price).

### Services & orders
`services` · `service_packages` (price NULL = on request, features JSON) · `clients` (private by default, public_consent) · `leads` (source, status NEW/CONTACTED/QUALIFIED/WON/LOST) · `service_orders` · `order_status_history` (service or advertising order) · `invoices` (number, status) · `payments` (provider, external_reference unique per provider, transaction_id unique link to the ledger).

### Donations
`donation_campaigns` (optional goal) · `donations` (donor_name, donor_contact (private), is_anonymous, public_consent, amount, currency, status) · `donation_transactions` (provider, external_reference, transaction_id unique link to a DONATION ledger row).

### Integrations
`integrations` (provider key, type OFFICIAL_API/WEBHOOK/MCP/MANUAL/CSV_IMPORT, auth_method, status NOT_CONNECTED/CONNECTED/ERROR/DISABLED, project/channel link, config JSON (non-secret), sync_frequency_minutes, last_sync_at, last_success_at, last_error, consecutive_failures, next_sync_at) · `integration_credentials` (AES-256-GCM ciphertext, iv, auth_tag, key_version) · `integration_sync_logs` (trigger, status, idempotency_key unique, attempt, records fetched/written, error) · `integration_metrics` (metric_key, date, value, dimension; unique per integration+key+date+dimension, so these are historical snapshots) · `integration_webhooks` (event_id unique per integration, signature_valid, payload, status) · `integration_mappings` (external id → internal entity).

### Content & settings
`categories` (content), `tags`, `articles` (type UPDATE/LAUNCH/DEVELOPMENT/MONTHLY_REPORT/MILESTONE/LESSON, status, published_at), `article_tags`, `translations` (entity_type, entity_id, locale, field, value), `announcements`, `public_reports` (frozen approved JSON snapshot, DRAFT/PUBLISHED), `public_disclosure_settings` (singleton: revenue, expenses, net_profit, project_metrics, donations, goal_contributions → FULL/AGGREGATED/PRIVATE; also a `show_demo_data` column that is **not wired yet**), `settings` (key/value JSON, e.g. `analytics.lastAggregation`).

## Accounting rules (as implemented in `src/lib/calculations/finance.ts`)

1. **A row counts** only if `ledger_status = POSTED`, verification ≠ REJECTED, and payment_status ∉ {FAILED, CANCELLED}. UNVERIFIED rows count, and their share is reported as `verified_share`.
2. **Revenue and profit are separate:** `net_profit = revenue − expenses` (accrual).
3. **DONATION, FOUNDER_CONTRIBUTION and INVESTMENT** add cash in and are tracked in their own buckets. They are **never revenue**.
4. **TRANSFER** is internal. Its consolidated effect is zero. At project level, `project_id` is the destination (cash in) and `counterparty_project_id` is the source (cash out). Never revenue.
5. **SAVINGS_ALLOCATION** (earmarking own money, e.g. for a goal) affects neither P&L nor cash flow.
6. **Accrual vs cash:** P&L is bucketed by `occurred_at`. Cash flow is bucketed by `settled_at` and only counts PAID/REFUNDED settled rows. A January invoice paid in February shows revenue in January and cash in February.
7. **Reversals:** a reversal row has the same type and a positive amount, with `reverses_id` set. Its effect is multiplied by −1, so original + reversal = 0.
8. Aggregation uses the `amount_base` stored on each row (the rate at entry time). Historical numbers do not move when rates change.
9. **MRR** = recurring REVENUE in the last full calendar month.

## Append-only ledger: corrections

- Amounts are never updated. `src/modules/finance/service.ts`:
  - `reverseTransaction(id, reason)`: inserts the reversal row. Refuses to reverse a reversal or an already-reversed row. A reason is mandatory.
  - `correctTransaction(id, newData, reason)`: reversal followed by a new corrected row.
  - `updateTransactionMetadata`: only description fields, audited.
  - `setVerification`: status + verifier, audited.
- Every step writes `audit_logs` with before/after.
- Integrations and AI create `financial_transaction_proposals` only. `approveProposal` (permission `finance.approve`) posts them as **UNVERIFIED** ledger rows.

## Goal double-counting protection

- DB level: `goal_contributions.transaction_id` and `.donation_id` are **unique**, so one ledger row or donation can back at most one contribution. `payments.transaction_id` and `donation_transactions.transaction_id` are unique too.
- Rules enforced in `src/modules/admin/hooks.ts` (`goalContribution`):
  - BUSINESS_REVENUE / SAVINGS_ALLOCATION **must** reference a ledger row of an allowed type. BUSINESS_REVENUE accepts REVENUE or SAVINGS_ALLOCATION. SAVINGS_ALLOCATION accepts SAVINGS_ALLOCATION. FOUNDER may reference a FOUNDER_CONTRIBUTION row.
  - The referenced row may not be a reversal or voided.
  - In the same currency, the contribution may not exceed the row amount.
  - EXTERNAL_DONATION **must** reference a CONFIRMED donation. Other sources may not reference donations.
  - `amount_goal_currency` and `exchange_rate` are derived server-side from `exchange_rates`.
- Progress (`src/lib/calculations/goals.ts`) excludes REJECTED contributions and reports each source separately. A forecast is only shown with ≥3 contributions spanning ≥30 days in the last 90 days.

## Disclosure model

The global level per figure (`public_disclosure_settings`), combined with each project's `visibility` and `financial_disclosure` (`src/lib/calculations/disclosure.ts`):

| Global level | Public sees |
|---|---|
| FULL | totals, time series, per-project breakdown |
| AGGREGATED | period totals only |
| PRIVATE | nothing |

In breakdowns, FULL + PUBLIC projects are shown by name. AGGREGATED projects appear only inside their category. PRIVATE or non-public projects go into an "Undisclosed" bucket.

## ER diagram (main entities)

```mermaid
erDiagram
  users ||--o{ user_roles : has
  roles ||--o{ user_roles : grants
  roles ||--o{ role_permissions : has
  permissions ||--o{ role_permissions : in
  users ||--o{ sessions : owns
  users ||--o{ audit_logs : acts

  project_categories ||--o{ projects : groups
  users ||--o{ projects : owns
  projects ||--o{ project_members : has
  projects ||--o{ project_links : has
  projects ||--o{ project_metrics : measures
  projects ||--o{ project_status_history : tracks
  projects ||--o{ project_budgets : budgets

  projects ||--o{ financial_transactions : books
  currencies ||--o{ exchange_rates : base
  revenue_sources ||--o{ financial_transactions : classifies
  expense_categories ||--o{ financial_transactions : classifies
  financial_categories ||--o{ financial_transactions : classifies
  financial_transactions ||--o| financial_transactions : reverses
  financial_transactions ||--o{ financial_allocations : earmarks
  projects ||--o{ monthly_financial_summaries : aggregates
  projects ||--o{ daily_financial_summaries : aggregates
  users ||--o{ financial_transaction_proposals : reviews

  goal_categories ||--o{ goals : groups
  goals ||--o{ goal_contributions : receives
  goals ||--o{ goal_milestones : has
  goals ||--o{ goal_progress_history : snapshots
  goals ||--o{ financial_allocations : funded_by
  financial_transactions ||--o| goal_contributions : backs
  donations ||--o| goal_contributions : backs

  media_platforms ||--o{ media_channels : hosts
  projects ||--o{ media_channels : owns
  media_channels ||--o{ media_metrics : snapshots
  media_channels ||--o{ media_content : publishes
  media_channels ||--o{ advertising_inventory : sells
  advertising_inventory ||--o{ advertising_rates : priced
  advertising_inventory ||--o{ advertising_orders : ordered
  clients ||--o{ advertising_orders : places

  services ||--o{ service_packages : offers
  clients ||--o{ service_orders : places
  services ||--o{ service_orders : for
  service_orders ||--o{ order_status_history : tracks
  advertising_orders ||--o{ order_status_history : tracks
  clients ||--o{ invoices : billed
  invoices ||--o{ payments : paid_by
  financial_transactions ||--o| payments : records
  services ||--o{ leads : interests
  clients ||--o{ leads : converts

  donation_campaigns ||--o{ donations : collects
  goals ||--o{ donation_campaigns : supports
  donations ||--o{ donation_transactions : settles
  financial_transactions ||--o| donation_transactions : records

  projects ||--o{ integrations : linked
  media_channels ||--o{ integrations : linked
  integrations ||--o{ integration_credentials : secures
  integrations ||--o{ integration_sync_logs : logs
  integrations ||--o{ integration_metrics : collects
  integrations ||--o{ integration_webhooks : receives
  integrations ||--o{ integration_mappings : maps

  categories ||--o{ articles : groups
  projects ||--o{ articles : about
  users ||--o{ articles : writes
  articles ||--o{ article_tags : tagged
  tags ||--o{ article_tags : tags
```

Not drawn (standalone): `translations`, `announcements`, `public_reports`, `public_disclosure_settings`, `settings`, `rate_limit_buckets`.
