# Admin guide (for founders)

Sign in at **/login**. The sidebar only shows sections your role can open. Every change is written to **Audit Logs**.

## Sections

| Section | What you do there |
|---|---|
| **Overview** | Revenue, expenses, net profit, MRR, unverified rows and pending proposals; monthly chart; revenue by category and by project; audience growth; goal progress; pending orders; failed integrations; recent transactions; channels. |
| **Projects** | Create and edit projects: status, kind, category, visibility (PUBLIC/UNLISTED/PRIVATE), **financial disclosure** (FULL/AGGREGATED/PRIVATE), featured flag. Status changes are written to status history automatically. More entities: project links (websites, social accounts), project metrics (users, audience…), categories. |
| **Financials / Revenue / Expenses** | The ledger, plus period filters (7d, 30d, 90d, 12m, all), totals, charts and per-project table. Filters: type, project, verification, payment status, dates, search, sort. CSV export. |
| **Goals** | Edit targets, currency, dates and visibility. Contributions and milestones are under *More entities → Goals*. |
| **Media Channels** | Channels per platform. Daily metric snapshots under *Channel metrics*. |
| **Advertising** | Inventory (formats per channel), rates and discount packages, and orders. Orders start as INQUIRY with a tracking code; move them through QUOTED → CONFIRMED → … There is no automatic booking or payment. |
| **Services / Clients / Orders** | Services and packages; clients (private by default); service orders; leads; invoices (number generated automatically if left empty); payments. |
| **Donations** | Campaigns (optionally linked to a goal) and donations. A donation is never revenue. Record the money as a **DONATION** ledger row. |
| **Integrations** | Registry with status, freshness and errors; configuration; credentials; test; sync; logs; collected metrics. |
| **Analytics** | Profit and cash flow, audience growth, customer acquisition, product and advertising performance. |
| **Reports** | Internal monthly consolidated summaries. Create a **public monthly report draft** (frozen, disclosure-filtered figures), then **Publish** (needs `reports.publish`). |
| **Content** | Build-in-Public articles (type, status, publish date), categories, tags, translations (ru/en overrides), announcements. |
| **Users & Permissions** | Invite users, set roles, deactivate. The role → permission matrix is shown on the page. |
| **Settings** | Public financial disclosure, plus links to exchange rates, currencies, categories, budgets and taxonomies. |
| **Audit Logs** | Who did what and when, with before/after diffs. Filter and export to CSV. |

Every list supports search, filters, a date range (where relevant), column sorting, pagination and **Export CSV**. Deletes always ask for confirmation, and some entities (ledger, payments, invoices, exchange rates) cannot be deleted at all.

## Recording money (rules)

1. **Financials → Record transaction.** Choose the **type** carefully:
   - REVENUE: money earned by a business.
   - EXPENSE: money spent.
   - DONATION: support from outsiders. Never revenue.
   - FOUNDER_CONTRIBUTION: founders putting in their own money. Never revenue.
   - INVESTMENT: external investment. Never revenue.
   - TRANSFER: moving money between our projects. Set the *destination* project in *Project* and the *source* in *TRANSFER source project*. Never revenue.
   - SAVINGS_ALLOCATION: earmarking money we already have (e.g. for a goal). Neither revenue nor expense.
2. Enter the **original** amount and currency. The rate is taken from *Exchange rates* (CBU rates once that integration syncs) unless you override it. The original amount and the rate are stored permanently.
3. **Accounting date** is when the revenue or expense belongs. **Cash settlement date** is when money actually moved (leave it empty if unpaid). Profit uses the accounting date; cash flow uses the settlement date.
4. New rows are **UNVERIFIED**. A user with `finance.verify` opens the row and clicks **Mark verified** (or **Reject**, which excludes it from all totals).

### Mistakes: reverse or correct, never edit
- **Reverse:** open the row → Reverse → give a reason. An equal reversal row is added and the net effect is zero. The original stays visible and is marked as reversed.
- **Correct:** open the row → Correct → reason plus the corrected data. This creates a reversal and a new row, and both are audited.
- Amounts cannot be edited in place, and ledger rows cannot be deleted.

### Proposals (integrations & AI)
Payment webhooks and AI agents can only **suggest** transactions. See *Financials → Proposals*. **Approve** posts the row as UNVERIFIED; **Reject** discards it. Both need `finance.approve`.

## Goals & contributions

- Add contributions under *Goal contributions*:
  - **Business revenue / Allocated savings:** you must paste the **ledger transaction ID** that backs it (typically a SAVINGS_ALLOCATION row).
  - **External donation:** you must reference a **CONFIRMED donation**.
  - **Founder:** may reference a FOUNDER_CONTRIBUTION row.
- The same transaction or donation can back **only one** contribution, so money cannot be counted twice. The conversion to the goal currency happens automatically.
- The estimated completion date appears only when there is enough history (at least 3 contributions over at least 30 days).

## Public disclosure (Settings)

For revenue, expenses, net profit, project metrics, donations and goal contributions:
- **FULL**: totals, charts, and per-project figures. Per-project figures are shown only for projects that are PUBLIC with disclosure FULL.
- **AGGREGATED**: period totals only.
- **PRIVATE**: hidden.

Client names, private descriptions, bank details and external references are never published. Public pages read only aggregated summaries.

## Integrations setup
Open a provider, fill in its config and credentials (credentials are stored encrypted and never shown again), link a project or channel if relevant, then **Test connection** and **Sync now**. Scheduled syncs only run for integrations that have passed a test. Required credentials per provider: [INTEGRATIONS_ARCHITECTURE.md](INTEGRATIONS_ARCHITECTURE.md#provider-table).

## Users & roles
SUPER_ADMIN (founders): everything. ADMIN: everything, but cannot grant SUPER_ADMIN or ADMIN. FINANCE_MANAGER: finance, goals, donations, reports. PROJECT_MANAGER: projects, media, ads, services, integration sync. EDITOR: content. ANALYST: read-only everything. VIEWER: dashboard, projects, goals, media (read-only). Deactivating a user ends their sessions immediately.

## Demo data
The seed adds clearly labelled **[DEMO]** projects, transactions, channels, services and articles. The three goals are real, but their seeded contributions are demo. **Before launch** run `npm run db:purge-demo` against the production DB (or seed production with `-- --no-demo`).
