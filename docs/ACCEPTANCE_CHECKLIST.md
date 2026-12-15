# Acceptance checklist (Phase 14)

Status as of 2026-12-15 on the local environment (`prisma dev` Postgres, `next build` + `next start`).
✅ verified · ⚠️ partially verified / with caveats · ❌ not done

| # | Criterion | Status | Evidence / how verified |
|---|---|---|---|
| 1 | Public pages load | ✅ | 21 routes × uz/ru/en plus period/type filters and detail slugs on the dev server: 78 × 200, and 9 × 404 for bogus slugs (expected). Production server: 24 sampled URLs returned 200. The private demo project returns 404. |
| 2 | Navigation works | ⚠️ | Header/footer links are locale-prefixed, `/` and unknown paths redirect (307) to `/uz/...`, and the language switcher sets `bc_locale`. Checked by HTTP only, not by clicking in a browser. |
| 3 | Responsive layouts work | ⚠️ | Responsive Tailwind grids and a mobile `<details>` menu are implemented. **Not visually verified** at mobile or desktop widths. |
| 4 | Authentication works | ✅ | Verified end-to-end against `next start` by submitting the real login form (no-JS multipart post): wrong password and unknown e-mail → same "Invalid email or password" message, no cookie; correct password → 303 + `HttpOnly` `bc_session` cookie → `/admin` renders for Takhir. No cookie → redirect to `/login?next=/admin`; bogus cookie → `/login`. Not covered: password reset / 2FA (not implemented). |
| 5 | Admin permissions work | ✅ | SUPER_ADMIN: 36 admin pages + 4 detail pages → 200. VIEWER: /admin/financials and /admin/users → /admin/forbidden; finance links hidden; `/api/admin/stats` 403; ledger CSV 403; POST transaction 403. Anonymous: 401. Unit tests cover the role matrix and `canAssignRole`. |
| 6 | Projects can be created and edited | ✅ | Verified end-to-end via the real admin forms: create → 303 to the new record; empty name → "Name is required" shown; edit status IDEA→ACTIVE → saved and a `project_status_history` row written; audit log rows `projects.create`. Test record removed afterwards. |
| 7 | Financial transactions can be recorded | ✅ | Also verified through the admin UI form (record USD 250 → 303 → detail page; reverse with reason → reversal row). Integration test `createTransaction`: original amount/currency/rate preserved, base amount computed, UNVERIFIED, audit row written. API: invalid input → 422 `validation_error`; cross-origin → 403. The admin "Record transaction" page renders. |
| 8 | Revenue and expenses calculate correctly | ✅ | 12 unit tests on `lib/calculations/finance.ts` (profit separation, accrual vs cash, failed/rejected/voided excluded, decimal precision, project scope, MRR). |
| 9 | Internal transfers do not inflate revenue | ✅ | Unit test plus DB integration test (a transfer between two projects leaves revenue unchanged). Demo data includes monthly transfers. |
| 10 | Goals update correctly | ⚠️ | 6 unit tests (progress, sources, cap, forecast rules, double counting). The contribution hook is tested (rejects business revenue without a ledger row; converts USD→UZS). Goal pages render. A contribution was not added through the UI. |
| 11 | Media channels can be managed | ⚠️ | Admin media, metrics, inventory and rates pages render (200), and the public media page shows seeded channels. Not exercised via form submit. |
| 12 | Integrations can be registered and tested | ✅ | 17 providers registered by the seed. **CBU rates: a real manual sync via `POST /api/admin/integrations/:id/sync` returned SUCCESS (fetched 74, wrote 8) and stored USD 12198.58 / EUR 13120.79 / RUB 146.69 for 2026-12-15.** Other providers: NOT CONNECTED (no credentials). |
| 13 | Synchronization logs are stored | ✅ | `integration_sync_logs` row with status SUCCESS after the CBU sync. |
| 14 | Public dashboards only expose approved information | ✅ | Integration tests: private projects never appear in public DTOs, and public financial JSON contains no `externalReference`/`counterparty`/`createdById`/`donorContact`/`email`. Unit tests on disclosure levels and the Undisclosed bucket. The public layer reads summaries, not the raw ledger. |
| 15 | CSV export works | ✅ | `/api/admin/export/projects?f_status=ACTIVE` returns a header + rows; ledger export returned 84 lines for REVENUE; audit export route exists. Exports are audited and permission-checked (VIEWER 403). |
| 16 | Database migrations run | ✅ | `prisma migrate dev` applied `init` on a clean `builders_club` DB; `migrate status` up to date. Seed succeeded (97 monthly + 356 daily summary rows). |
| 17 | Critical tests pass | ✅ | `npm test`: 4 files, **42 tests passed** (unit: finance, goals, currency, permissions, disclosure, validation; integration: ledger, reversal, proposals, public DTO isolation, AES-GCM, CRUD hooks). |
| 18 | Production build succeeds | ✅ | `npm run build` succeeds; `npm run lint` clean; `tsc --noEmit` clean. |
| 19 | No secrets are exposed | ✅ | No `NEXT_PUBLIC_` vars in `src/`. The values of `ENCRYPTION_KEY`, `CRON_SECRET` and `SEED_ADMIN_PASSWORD`, and any `postgres://` URL, appear in **0 files** of `.next/static`. Credentials are encrypted and write-only. Cron without secret → 401; agent endpoint without token → 401; webhook with a bad signature → 401. |
| 20 | Developer documentation is complete | ✅ | README + 11 docs in `/docs`. |

## Additional checks performed
- `/api/health` → `{status:"ok", db:"ok"}`.
- `/api/cron/aggregate` with the secret → `{monthly:97, daily:356}`.
- `/en` HTML contains "WE BUILD DIGITAL BUSINESSES." and DEMO labels; `/uz` shows the Uzbek hero.
- Public contact form → a lead was created; advertising inquiry → order `AD-…` with status INQUIRY (verified without JavaScript, test rows deleted afterwards).

## Not done / blocked
- ❌ Deployment to Vercel + Neon (no project or DB yet).
- ✅ GitHub repository — created and pushed (public). Collaborator access for Kebl pending his GitHub username.
- ❌ E2E browser tests and visual responsive QA.
