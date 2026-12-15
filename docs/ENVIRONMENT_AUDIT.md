# Environment audit

Date: **2026-12-15**. Machine: WSL2 (Linux 6.6), working directory `~/projects/claudebro.uz`.

## What existed

| Item | Finding |
|---|---|
| Working directory | **Empty.** No previous code, so there was nothing to preserve. |
| Git | Not a git repository. No `gh` CLI. |
| GitHub access | `~/.ssh` contains a deploy-style key, but `ssh -T git@github.com` returns *Permission denied (publickey)*. No git credential helper, no token. **There is no GitHub auth on this machine.** |
| Node / npm | Node **22.23.5**, npm **10.9.9**. pnpm not installed. |
| Database tools | No `psql`, no Docker. No `DATABASE_URL` and no other DB/auth env vars present. |
| Vercel | Vercel CLI **69.1.0** installed and logged in (69.2.0 available). No linked Vercel project in this directory. |
| Other projects in `~/projects` | None of them has a git remote configured. |

## What was set up

- Scaffolded with `create-next-app` → **Next.js 16.5.1**, React 19.3.1, Tailwind 4.3.3, ESLint 10.
  - The scaffold enables `cacheComponents` and `partialPrefetching`. **Both were disabled on purpose**: admin and dashboards are request-time and DB-backed. See [ROADMAP](ROADMAP.md) for adopting them later.
- Prisma 7.10.1 with `@prisma/adapter-pg`. The local DB comes from `prisma dev` (embedded Postgres, port 51214 on this machine) using a dedicated database `builders_club`.
  - Note: with `prisma dev`, the pool must be `DATABASE_POOL_MAX=1`. Otherwise parallel queries fail with `08P01 bind message supplies N parameters`.
  - Tables must not be created in `template1`, because the migration shadow DB is cloned from it. This happened once and was fixed.
- `.env` was created locally with generated `ENCRYPTION_KEY`, `CRON_SECRET` and `SEED_ADMIN_PASSWORD`. `.env*` is git-ignored except `.env.example`.

## MCP servers / connected tools (AI workspace)

Observed in the operator's Claude session:

| Server | Status | Usable for |
|---|---|---|
| Vercel (claude.ai) | connected | projects, deployments, logs, env, domains |
| Windsor.ai | connected | 350+ marketing/analytics connectors (needs accounts linked inside Windsor) |
| vidIQ | connected | YouTube analytics/research for channels connected to vidIQ |
| Google Drive | connected | files |
| Miro | connected | boards |
| Claude Docs | connected | documents |
| charness | connected | Telegram topic messaging, schedules, todo board |
| instagram director | **needs authorization** (claude.ai connector settings) | — |

**Important:** these MCP servers are attached to the **AI agent session**, not to the deployed web app. The app cannot call them at runtime. They are registered in the integration registry as `MCP` / `MANUAL_ONLY` entries (`mcp_vercel`, `mcp_windsor`, `mcp_vidiq`) for documentation only. Scheduled data collection uses official APIs (see [INTEGRATIONS_ARCHITECTURE](INTEGRATIONS_ARCHITECTURE.md)).

## Verified live from this machine

| Check | Result |
|---|---|
| CBU exchange-rate API (`cbu.uz/.../json/`) | ✅ Reachable without auth. A real sync through the app wrote USD = 12198.58, EUR = 13120.79, RUB = 146.69 UZS for 2026-12-15 (source `cbu.uz`). |
| GitHub REST API (anonymous) | ✅ Reachable (`/rate_limit`: 60 req/h anonymous). The app's GitHub sync itself was **not** run: no repo configured. |
| Other providers | Not tested: no credentials. |

## Missing / to configure

1. **GitHub repository.** Needs a GitHub login on this machine (`gh auth login`) or a token. After that, invite Kebl as a collaborator (their GitHub username is needed).
2. **Production database.** Neon Postgres via the Vercel Marketplace.
3. **Vercel project.** Link the repo, set env vars, deploy.
4. **Integration credentials.** All providers except CBU need them. See the credentials table in [INTEGRATIONS_ARCHITECTURE](INTEGRATIONS_ARCHITECTURE.md).
5. **Real founder e-mails.** The seed uses placeholders `takhir@builders.club` and `kebl@builders.club`.
6. Error monitoring (e.g. Sentry) and a backup schedule. See [SECURITY](SECURITY.md).
