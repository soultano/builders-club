# System architecture

## Principles

- **Modular monolith.** One Next.js app and one Postgres. Domain modules live in `src/modules/*` with clear boundaries. Microservices would add ops cost with no current benefit. A module can be extracted later because modules talk through functions, not shared UI.
- **Database is the source of truth.** Everything shown anywhere is in Postgres, with provenance.
- **Business logic is separated from presentation.** Accounting and goal rules are **pure functions** in `src/lib/calculations/*` (unit-tested). Components never compute financial metrics.
- **API-first.** Public JSON API (`/api/v1/*`), admin API (`/api/admin/*`), machine endpoints (cron, webhooks, agent proposals). All share one envelope.
- **Public data is isolated.** Public pages and `/api/v1` read only through `src/modules/analytics/public.ts`. That layer reads aggregates and returns explicit DTOs.
- **Auditable money.** Append-only ledger, reversals instead of edits, audit log for every mutation, human approval for anything automated.

## Components

```mermaid
flowchart LR
  subgraph Clients
    V[Visitors<br/>uz / ru / en]
    A[Founders & staff<br/>Admin]
    AG[AI agents<br/>MCP / scripts]
    EXT[External platforms<br/>webhooks]
    SCH[Vercel Schedules]
  end

  subgraph NextApp[Next.js 16 app — modular monolith]
    PX[proxy.ts<br/>locale redirect · admin cookie gate]
    PUB["(public)/[locale] pages"]
    ADM["(admin) /admin pages + server actions"]
    API1[/api/v1 public JSON/]
    APIA[/api/admin/]
    CRON[/api/cron/*/]
    WH[/api/webhooks/:provider/:id/]
    AGT[/api/agent/proposals/]

    subgraph Modules[src/modules]
      PUBL[analytics/public.ts<br/>disclosure-filtered DTOs]
      ANA[analytics/service.ts<br/>aggregation + readers]
      FIN[finance/service.ts<br/>ledger · reversals · proposals]
      INT[integrations<br/>registry · providers · sync engine]
      CRUD[admin/resources + crud + hooks]
      FORMS[public-forms/actions]
    end
    LIB[src/lib<br/>calculations · permissions · auth · crypto · currency · i18n]
  end

  DB[(PostgreSQL<br/>Neon / prisma dev)]

  V --> PX --> PUB --> PUBL
  V --> API1 --> PUBL
  A --> PX --> ADM --> CRUD & FIN & ANA & INT
  A --> APIA --> FIN & ANA & INT
  AG --> AGT --> FIN
  EXT --> WH --> INT
  SCH --> CRON --> ANA & INT
  PUB --> FORMS --> DB
  PUBL --> ANA
  INT --> FIN
  Modules --> LIB
  Modules --> DB
```

## Data flow (collection → dashboards)

```mermaid
flowchart TD
  P[External platform<br/>YouTube · Telegram · GitHub · CBU · Stripe…] -->|official API / webhook| AD[Provider adapter<br/>src/modules/integrations/providers/*]
  M[Manual entry / admin forms] --> VAL
  AD -->|SyncResult| VAL[Validation & normalisation<br/>zod metricSchema, TransactionInput]
  VAL --> ENG[Sync engine<br/>idempotency key · retries · backoff · sync logs]
  ENG --> RAW[(integration_metrics · media_metrics · project_metrics · exchange_rates)]
  ENG -->|money events| PROP[(financial_transaction_proposals)]
  PROP -->|human approval| LEDGER[(financial_transactions — append-only)]
  M --> LEDGER
  LEDGER --> AGG[recomputeFinancialSummaries()<br/>pure rules in lib/calculations/finance.ts]
  AGG --> SUM[(monthly_ / daily_financial_summaries)]
  SUM --> ADMIN[Admin dashboards]
  SUM --> PUBLAYER[public.ts + disclosure settings] --> SITE[Public site & /api/v1]
  RAW --> ANA[analytics/service.ts] --> ADMIN & PUBLAYER
```

## Authentication flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant P as proxy.ts
  participant L as /login (server action)
  participant DB as Postgres
  B->>P: GET /admin
  P-->>B: 307 /login?next=/admin (no bc_session cookie)
  B->>L: POST email + password
  L->>DB: rateLimit(ip 20/15min, email 5/15min)
  L->>DB: find user, bcrypt.compare (always runs)
  alt ok & active
    L->>DB: INSERT sessions(token_hash = sha256(token), expires +14d)
    L->>DB: audit auth.login
    L-->>B: Set-Cookie bc_session (httpOnly, SameSite=Lax, Secure in prod) + redirect
  else fail
    L->>DB: audit auth.login.failed
    L-->>B: "Invalid email or password"
  end
  B->>P: GET /admin/... (cookie)
  P->>P: cookie present → continue (optimistic only)
  Note over B,DB: Every admin page / action / API route calls requirePageUser / requireUser(permission)<br/>→ session lookup by hash, expiry, user.isActive, role → permission set
```

## Security model (summary)

See [SECURITY.md](SECURITY.md). In short: server-side RBAC on every entry point (7 roles, 31 permissions), DB sessions with hashed tokens, a same-origin check on cookie-authenticated JSON mutations (server actions also have Next's built-in origin check), Zod validation, Postgres-backed rate limits, AES-256-GCM encrypted integration secrets, signature-verified webhooks, an append-only ledger with audit trail, AI and integrations limited to proposals, and security headers set in `next.config.ts`.

## Caching

- `cacheComponents` is **off**. All DB-backed pages are dynamic (`force-dynamic` or request-time).
- `/api/v1/stats` sends `s-maxage=300, stale-while-revalidate=600` for CDN caching.
- Expensive aggregation happens **at write and schedule time** (summaries), not on page view.

## Deployment

```mermaid
flowchart LR
  GH[GitHub repo] -->|push| VC[Vercel build<br/>prisma generate → migrate deploy → next build]
  VC --> FN[Vercel Functions<br/>Node.js / Fluid Compute]
  FN --> NEON[(Neon Postgres<br/>pooled URL)]
  SCHED[Vercel Schedules<br/>integrations-sync */30 · financial-aggregation hourly] -->|GET + Bearer CRON_SECRET| FN
  EXT[Providers] -->|webhooks| FN
```

- Env vars live in Vercel project settings (`vercel env`). Secrets must never use a `NEXT_PUBLIC_` prefix.
- Migrations run in the build command (`prisma migrate deploy`).
- Status: **not deployed yet.** No Vercel project or Neon DB has been created (see ENVIRONMENT_AUDIT).

## Scalability path

1. **Data volume:** switch the full summary rebuild to incremental per-month rebuilds. Add indexes as query plans require. Optionally add materialised views.
2. **Traffic:** enable Cache Components / ISR for public pages, with tag invalidation on ledger writes.
3. **Jobs:** move schedules to private `function` targets or Vercel Queues (retries) once sync volume grows. Use Vercel Workflows for multi-step reconciliation.
4. **New businesses/assets:** add rows (projects, channels, integrations). No schema change needed.
5. **New providers:** implement `IntegrationProvider` and register it.
6. **New languages:** add a locale code and a dictionary. Content translations go in the `translations` table.
7. **AI agents:** use `/api/agent/proposals` (token auth, propose-only). A future MCP server for the app should expose read-only analytics and propose-only finance tools.
