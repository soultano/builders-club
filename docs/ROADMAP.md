# Roadmap

## Now: go live (infrastructure)
1. **GitHub repository.** Authenticate on the dev machine (`gh auth login`), create the repo, push, and invite Kebl as a collaborator.
2. **Neon Postgres** via the Vercel Marketplace: pooled `DATABASE_URL`, `DATABASE_POOL_MAX=5`.
3. **Vercel project.** Link the repo; set `ENCRYPTION_KEY`, `CRON_SECRET`, `BASE_CURRENCY`, `APP_URL`, `AGENT_API_TOKEN`; deploy; seed with `--no-demo`; set real founder e-mails and passwords.
4. Connect the domain (claudebro.uz or the final domain).
5. Turn on the Neon PITR / backup schedule (see SECURITY.md) and add error monitoring (Sentry or Vercel Observability).

## Next: data
6. Activate integrations that need only keys: GitHub, Vercel, Telegram (bot as channel admin), YouTube Data API, Yandex Metrica.
7. **GA4 + Search Console** via a service account (JWT signing with `google-auth-library`).
8. **YouTube Analytics API** (watch time, estimated revenue) via owner OAuth: OAuth flow + refresh-token storage.
9. **Instagram** OAuth flow + token refresh + insights (reach, views). Bump the Graph API version.
10. **Telegram channel statistics** via MTProto (user session, e.g. GramJS) in a separate worker. Mini App event tracking endpoint.
11. **Payme / Click**: order + payment state machine, amount validation, Merchant/SHOP API endpoints. Verified payments → `payments` + proposals.
12. **CSV import UI** for transactions and metrics (validated → MANUAL/CSV_IMPORT, UNVERIFIED).
13. Reconciliation assistant: an AI agent reads bank statements and calls `/api/agent/proposals`.

## Platform
14. **Incremental aggregation**: rebuild only the affected months/days after a write instead of a full rebuild.
15. **Cache Components / ISR** for public pages, with `cacheTag` invalidation on ledger and content writes.
16. Move Vercel **schedules to private `function` targets** (`handleSchedule` + `schedule/v1beta` trigger) or Queues topics for retries. Drop the public `/api/cron/*` + `CRON_SECRET`.
17. Rate limiting on **Upstash Redis** (Marketplace) instead of the Postgres fixed window.
18. **2FA** (TOTP) for admin users, a password reset flow, and a session management UI.
19. An app-side **MCP server** exposing read-only analytics and propose-only finance tools to AI agents.

## Product / UX (Kebl)
20. Visual design, branding, typography and illustrations on top of the token system.
21. i18n: translate the remaining hard-coded English strings on public pages, and wire DB `translations` (`localizeMany`) into project/goal/service/article pages. Native proofreading of Uzbek.
22. Public monthly reports page (published `public_reports`).
23. Self-service advertising booking (calendar, availability) once business rules and payments exist.
24. **E2E browser tests** (Playwright): login, create/reverse a transaction, public pages in 3 locales, responsive viewports.
