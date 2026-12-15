# Security

## Secrets
- All secrets are server-side env vars: `DATABASE_URL`, `ENCRYPTION_KEY`, `CRON_SECRET`, `AGENT_API_TOKEN`, provider tokens. **None of them use a `NEXT_PUBLIC_` prefix.** Modules that touch secrets import `server-only`, so the build fails if they are pulled into client code.
- `.env*` is git-ignored except `.env.example`, which has no values.
- Integration credentials entered in the admin are stored with **AES-256-GCM** (`src/lib/security/crypto.ts`): random 12-byte IV, auth tag, key version. The key is `ENCRYPTION_KEY` (32 bytes, base64). Credential inputs are write-only, values are never rendered back, and audit entries record only the key name. Tampered ciphertext fails to decrypt (tested).
- Rotation: rotate provider tokens at the provider and re-enter them. Rotating `ENCRYPTION_KEY` requires re-encrypting the stored credentials. `key_version` exists for that; a rotation script is still to be written.

## Authentication & sessions
- Passwords are hashed with bcrypt (cost 12). Login returns the same message for every failure. For unknown e-mails a real (lazily generated) bcrypt dummy hash is compared, so response timing does not reveal whether an e-mail exists.
- Sessions live in the `sessions` table. The cookie `bc_session` holds a random 32-byte token, and **only its SHA-256 is stored**. Cookie flags: httpOnly, SameSite=Lax, Secure in production, 14-day expiry. Deactivated users are rejected and their sessions deleted.
- Login rate limit: 20 attempts per IP and 5 per e-mail per 15 minutes. Failed logins are audited.

## Authorization (RBAC)
- 7 roles × 31 permissions (`src/lib/permissions`). **Checked server-side** in every admin page (`requirePageUser`), server action and API route (`requireUser`). `proxy.ts` only does an optimistic cookie check.
- Only SUPER_ADMIN can grant or revoke SUPER_ADMIN/ADMIN. Users cannot remove their own SUPER_ADMIN role or deactivate themselves.
- Verified by smoke tests: a VIEWER gets redirected to /admin/forbidden on finance/users pages, gets 403 on the admin stats API, ledger CSV and transaction POST, and does not see finance links in the sidebar. Anonymous requests get 401 or a redirect to /login.

## CSRF & input
- Server actions get Next.js's built-in origin check. Cookie-authenticated JSON mutations call `assertSameOrigin` (verified: a cross-origin POST returns 403). SameSite=Lax cookies help too.
- All input goes through Zod (admin CRUD schemas are generated from resource configs; `TransactionInput` for money). Public forms have a honeypot field and a rate limit of 5 per 10 minutes per IP.
- CSV exports prefix cells starting with `= + - @` to prevent formula injection.
- Security headers (`next.config.ts`): `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, HSTS. A CSP is not set yet (see ROADMAP).

## Webhooks & machine endpoints
- Webhooks: the provider signature is checked **before** the payload is trusted (Telegram secret token, Stripe v1 HMAC with a 5-minute tolerance). Events are stored idempotently and invalid signatures are audited and rejected with 401.
- `/api/cron/*` requires `Bearer CRON_SECRET`. `/api/agent/proposals` requires `Bearer AGENT_API_TOKEN` (constant-time compare, 100 per hour) and can only create proposals.

## Financial integrity
- The ledger is append-only. Amount fields are never updated, and corrections are reversal rows plus new rows. Ledger rows cannot be deleted through the app.
- Every mutation writes to `audit_logs` (actor, action, before/after) inside the same flow.
- Integrations and AI agents **cannot post** to the ledger. They create proposals that need `finance.approve`. Approved rows start UNVERIFIED; verification needs `finance.verify`.
- Public pages read only aggregates through `public.ts`, filtered by disclosure settings. Client names, contracts, bank details, private descriptions and external references are never in public DTOs (integration-tested).

## Backups (Neon, to configure at go-live)
- Turn on Neon **point-in-time restore**. Retention follows the plan (7 days or more recommended).
- In addition, take a nightly `pg_dump` (custom format) to off-site storage (e.g. a private Vercel Blob or S3 bucket) from a scheduled job or GitHub Action, and keep 30 dailies and 12 monthlies.
- Do a restore drill each quarter into a Neon branch.

## Monitoring & incidents
- To add: Sentry or Vercel Observability for errors, an uptime check on `/api/health`, and alerts on failed integrations (already visible on Admin → Overview).
- Incident basics: (1) rotate any leaked secret at the provider and in Vercel env; (2) if `ENCRYPTION_KEY` leaked, rotate it and re-enter the credentials; (3) revoke sessions (`DELETE FROM sessions`), which forces everyone to log in again; (4) review `audit_logs` for the affected window; (5) restore from PITR if data was altered.
