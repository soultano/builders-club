# BUILDERS CLUB

> We build things. We show numbers. We keep growing.

The technical foundation of the BUILDERS CLUB digital business ecosystem (founders: Takhir & Kebl): a public website (uz / ru / en), a central admin panel, an auditable financial ledger, public goals, a media and advertising network, services and donations, an analytics engine, and a connector framework for external platforms.

This is a **functional wireframe**. Pages use neutral grayscale blocks with no images, and seeded sample data is marked **DEMO**. Visual design, branding and content come next (see [docs/DEVELOPER_HANDOVER.md](docs/DEVELOPER_HANDOVER.md)).

## Stack (exact versions in `package.json`)

| Layer | Choice |
|---|---|
| Framework | Next.js **16.5.1** (App Router, `proxy.ts`), React **19.3.1**, TypeScript 5 |
| Database | PostgreSQL. Locally: `prisma dev`. Production: Neon (planned) |
| ORM | Prisma **7.10.1** (`prisma-client` generator, `@prisma/adapter-pg`) |
| Validation | Zod 4.6 |
| Styling | Tailwind CSS 4.3, with design tokens in `src/app/globals.css` |
| Charts | Recharts 3.11 |
| Money | decimal.js (never floats), Postgres `Decimal(20,4)` |
| Auth | Built in: bcrypt passwords and DB-backed sessions (httpOnly cookie, hashed token) |
| Tests | Vitest 5.1 (unit + DB integration) |
| Deploy | Vercel (`vercel.json` with `schedules`) |

## Quick start (local)

```bash
npm install                                   # also runs prisma generate

# 1. Local Postgres (Prisma's embedded dev server)
npx prisma dev --name builders-club --detach  # or: npm run db:dev
#    It prints a postgres:// URL. Create a dedicated database "builders_club"
#    on that server. Do NOT use template1: Prisma's shadow DB copies it.

# 2. Environment
cp .env.example .env
#   DATABASE_URL        → postgres://postgres:postgres@localhost:<port>/builders_club?sslmode=disable
#   DATABASE_POOL_MAX=1 → required with `prisma dev` (single connection). Use 5–10 on Neon.
#   ENCRYPTION_KEY      → openssl rand -base64 32
#   CRON_SECRET         → openssl rand -hex 32
#   SEED_ADMIN_PASSWORD → openssl rand -base64 18   (at least 12 characters)

# 3. Schema + data
npm run db:migrate          # applies prisma/migrations
npm run db:seed             # reference data, founders, the 3 real goals, integration registry + DEMO data
#   npm run db:seed -- --no-demo   → no demo data

# 4. Run
npm run dev                 # http://localhost:3000 → redirects to /uz
```

Admin: http://localhost:3000/login. Sign in as `takhir@builders.club` or `kebl@builders.club` (both SUPER_ADMIN) with the `SEED_ADMIN_PASSWORD` you set. These e-mail addresses are **placeholders**: change them in Admin → Users, or in `prisma/seed.ts` before seeding production.

## npm scripts

| Script | What it does |
|---|---|
| `dev` / `build` / `start` | Next.js dev server / `prisma generate && next build` / production server |
| `lint`, `typecheck` | ESLint, `tsc --noEmit` |
| `test`, `test:watch` | Vitest (unit tests plus integration tests against `DATABASE_URL`) |
| `db:dev` | Start the local Prisma Postgres server (detached) |
| `db:migrate` / `db:deploy` | Create/apply migrations in dev / apply in production |
| `db:generate` | Regenerate the Prisma client into `src/generated/prisma` |
| `db:seed` | Seed (idempotent; demo data only once) |
| `db:purge-demo` | Delete every `is_demo = true` row and rebuild summaries |
| `db:studio` | Prisma Studio |
| `jobs:aggregate` | Rebuild monthly and daily financial summaries |
| `jobs:sync` | Run due integration syncs |

## Repository layout

```
prisma/              schema.prisma (63 models), migrations/, seed.ts, purge-demo.ts
src/app/(public)/[locale]/   public website, 21 routes × uz/ru/en
src/app/(admin)/     /login and /admin/** (root layout for the admin)
src/app/api/         REST API (v1 public, admin, cron, webhooks, agent)
src/components/      ui/ primitives, charts/, layout/, admin/, financials/, goals/, projects/, public/, dashboard/
src/modules/         business logic: finance, analytics (service + public), integrations, admin (CRUD registry), public-forms
src/lib/             database client, auth, permissions, calculations (pure), currency, money, security, i18n, http
src/jobs/            CLI entry points for jobs
src/proxy.ts         locale redirect + optimistic admin cookie check
tests/               unit/ + integration/
docs/                architecture and handover documentation
```

## Documentation

- [Environment audit](docs/ENVIRONMENT_AUDIT.md)
- [System architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Database schema](docs/DATABASE_SCHEMA.md)
- [Integrations architecture](docs/INTEGRATIONS_ARCHITECTURE.md)
- [API reference](docs/API_REFERENCE.md)
- [Admin guide](docs/ADMIN_GUIDE.md)
- [Developer handover (for Kebl)](docs/DEVELOPER_HANDOVER.md)
- [Security](docs/SECURITY.md)
- [Roadmap](docs/ROADMAP.md)
- [Known limitations](docs/KNOWN_LIMITATIONS.md)
- [Acceptance checklist](docs/ACCEPTANCE_CHECKLIST.md)

## Deployment (Vercel + Neon), summary

1. Push to GitHub and import the repo in Vercel. Framework: Next.js. `vercel.json` already sets `buildCommand: prisma generate && prisma migrate deploy && next build`.
2. Add Neon Postgres through the Vercel Marketplace and set `DATABASE_URL` (pooled) and `DATABASE_POOL_MAX=5`.
3. Set `ENCRYPTION_KEY`, `CRON_SECRET`, `BASE_CURRENCY`, `APP_URL`, and optionally `AGENT_API_TOKEN` plus integration credentials. Never use a `NEXT_PUBLIC_` prefix for these.
4. Seed once from a trusted machine with the production `DATABASE_URL`: `npm run db:seed -- --no-demo`.
5. The schedules in `vercel.json` (`integrations-sync` every 30 min, `financial-aggregation` hourly) call `/api/cron/*` with `Bearer CRON_SECRET`.

Details: [docs/SYSTEM_ARCHITECTURE.md#deployment](docs/SYSTEM_ARCHITECTURE.md#deployment).

## Contributing

One repository, every change committed here — see [CONTRIBUTING.md](CONTRIBUTING.md). Production: https://claudebro.uz (fallback: https://builders-club-lime.vercel.app)
