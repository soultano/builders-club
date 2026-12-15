# Known limitations (honest list, 2026-12-15)

## Accounts & auth
- Founder logins use **placeholder e-mails** (`takhir@builders.club`, `kebl@builders.club`) with the shared `SEED_ADMIN_PASSWORD`. Change both before production.
- The login form action itself has not been exercised end-to-end; session-based access was verified.
- No password-reset flow, no 2FA, no UI for listing or revoking sessions (deactivating a user does revoke their sessions).
- Rate limiting is a Postgres fixed window (`rate_limit_buckets`). Good enough for login and forms, but not a DDoS defence. Use Vercel Firewall/BotID for that.

## Data & finance
- Financial aggregation is a **full rebuild** of all summaries (on every admin ledger write and hourly). Fine for tens of thousands of rows; it needs to become incremental later.
- Unverified rows **are included** in totals. The share of verified rows is reported (`verified_share`) but not shown on public pages yet.
- `public_disclosure_settings.show_demo_data` exists in the schema but is **not wired**. Demo data is always shown with DEMO labels, so purge it before launch (`npm run db:purge-demo`).
- **No CSV import UI** yet. Manual entry only. CSV *export* works.
- `financial_allocations` and `project_budgets` can be stored, but there is no budget-vs-actual report yet.
- Admin overview "Pending orders" counts INQUIRY/QUOTED/CONFIRMED service orders and INQUIRY/QUOTED ad orders.

## Integrations
- Only **CBU exchange rates** have been verified against a live API through the app. Every other provider is **NOT CONNECTED** (no credentials), and the adapters marked IMPLEMENTED have not been run against live APIs yet.
- GA4, Search Console, Payme and Click are **interface only**. YouTube Analytics (watch time/revenue) and Instagram insights are not implemented. Telegram channel views/reach are impossible via the Bot API.
- Instagram uses Graph API **v21.0** hard-coded. Check the current version before connecting.
- Telegram Stars (`XTR`) payments are proposed with currency mapped to USD and the raw Stars count as the amount. **The reviewer must correct the amount and currency before approving.**
- Scheduled syncs run only for integrations whose status is CONNECTED or ERROR, so each must pass a manual *Test connection* first.
- MCP connectors belong to the AI workspace and are not callable from the app.
- `vercel.json` schedules use **path targets protected by `CRON_SECRET`**, not private function targets.
- Locally, `prisma dev` requires `DATABASE_POOL_MAX=1` (single connection).

## Payments & orders
- No payment capture anywhere. Advertising and services are **inquiry-based**. The donation page lists campaigns and says payment methods are coming soon.

## Public site & i18n
- Responsive layouts were **not visually verified in a browser** (only HTTP status and HTML content checks).
- Uzbek texts are placeholders written by an AI. A native speaker must proofread them.
- Some strings on public pages are still hard-coded in English: the disclosure-policy text on /financials, "Milestones" and the "Date" column on goal detail, legal section headings, about-page bios, footer contact placeholders.
- DB `translations` overrides are not applied on public pages yet (`localizeMany` exists but is unused).
- Social links and contacts are placeholders. Privacy and terms pages have structure only, with no legal text.

## Operations
- Not deployed yet (no Vercel project or Neon database). GitHub repository exists; Kebl not yet invited.
- No error-monitoring service and no automated backups configured. See SECURITY.md for the plan.
- No E2E browser tests. Unit and DB integration tests only.
