import "server-only";
/**
 * ANALYTICS ENGINE — the single place where business metrics are computed.
 *
 *  ┌ raw ledger ┐  recomputeFinancialSummaries()  ┌ monthly/daily summaries ┐
 *  │ (private)  │ ─────────────────────────────► │ (safe aggregate layer)  │ ──► public.ts (filters by disclosure)
 *  └────────────┘   uses lib/calculations/finance  └─────────────────────────┘ ──► admin dashboards
 *
 * Admin and public dashboards both read the summaries, which are produced by
 * the same pure functions that the unit tests cover. Every metric is returned
 * with provenance (source, lastUpdated, currency, period, verified, method).
 */
import { db } from "@/lib/database/client";
import { bucketByMonth, computeTotals, monthStart, mrr, periodRange, type LedgerRow, type Period } from "@/lib/calculations/finance";
import { computeGoalProgress } from "@/lib/calculations/goals";
import { Decimal, dec } from "@/lib/money/decimal";
import { BASE_CURRENCY } from "@/modules/finance/service";
import type { Prisma } from "@/generated/prisma/client";

export type Provenance = {
  source: string;
  lastUpdated: string | null;
  currency: string | null;
  period: string;
  verified: "verified" | "partially_verified" | "unverified";
  collection: "manual" | "automatic" | "mixed" | "derived";
  isDemo: boolean;
};

export type Metric<T = string> = { value: T; provenance: Provenance };

const toLedgerRow = (r: {
  id: string; type: LedgerRow["type"]; amountBase: unknown; projectId: string | null; counterpartyProjectId: string | null;
  occurredAt: Date; settledAt: Date | null; paymentStatus: LedgerRow["paymentStatus"]; verificationStatus: LedgerRow["verificationStatus"];
  ledgerStatus: LedgerRow["ledgerStatus"]; reversesId: string | null; isDemo: boolean; isRecurring: boolean;
}) => ({ ...r, amountBase: dec(r.amountBase as string) });

async function loadLedger(where: { from?: Date | null; to?: Date } = {}) {
  const rows = await db.financialTransaction.findMany({
    where: {
      ledgerStatus: "POSTED",
      ...(where.from || where.to ? { occurredAt: { ...(where.from ? { gte: where.from } : {}), ...(where.to ? { lte: where.to } : {}) } } : {}),
    },
    select: {
      id: true, type: true, amountBase: true, projectId: true, counterpartyProjectId: true, occurredAt: true, settledAt: true,
      paymentStatus: true, verificationStatus: true, ledgerStatus: true, reversesId: true, isDemo: true, isRecurring: true,
    },
  });
  return rows.map(toLedgerRow);
}

// ───────────────────────────── Aggregation job ─────────────────────────────

/**
 * Rebuilds monthly + daily summaries from the ledger (idempotent full rebuild).
 * Runs on a schedule (/api/cron/aggregate) and after ledger writes from admin.
 * O(n) over the ledger — fine for tens of thousands of rows; switch to
 * incremental per-month rebuilds when the ledger grows (see ROADMAP).
 */
export async function recomputeFinancialSummaries() {
  const rows = await loadLedger();
  const projects = await db.project.findMany({ select: { id: true, category: { select: { slug: true } } } });
  const catOf = new Map(projects.map((p) => [p.id, p.category?.slug ?? null]));

  const scopes: (string | "consolidated")[] = ["consolidated", ...projects.map((p) => p.id)];
  const monthly: Prisma.MonthlyFinancialSummaryCreateManyInput[] = [];
  const daily: Prisma.DailyFinancialSummaryCreateManyInput[] = [];

  for (const scope of scopes) {
    const scoped = scope === "consolidated" ? rows : rows.filter((r) => r.projectId === scope || r.counterpartyProjectId === scope);
    if (scoped.length === 0) continue;
    const projectId = scope === "consolidated" ? null : scope;
    for (const b of bucketByMonth(scoped, scope).values()) {
      const [y, m] = b.month.split("-").map(Number);
      monthly.push({
        projectId,
        categorySlug: projectId ? catOf.get(projectId) ?? null : null,
        month: new Date(Date.UTC(y, m - 1, 1)),
        baseCurrency: BASE_CURRENCY,
        revenue: b.revenue.toFixed(4),
        expenses: b.expenses.toFixed(4),
        netProfit: b.netProfit.toFixed(4),
        cashIn: b.cashIn.toFixed(4),
        cashOut: b.cashOut.toFixed(4),
        donations: b.donations.toFixed(4),
        founderContributions: b.founderContributions.toFixed(4),
        investments: b.investments.toFixed(4),
        transactionCount: b.transactionCount,
        verifiedShare: b.transactionCount ? (b.verifiedCount / b.transactionCount).toFixed(4) : "0",
        hasDemoData: b.hasDemoData,
      });
    }
    // daily buckets: reuse the monthly logic per day key
    const byDay = new Map<string, LedgerRow[]>();
    for (const r of scoped) {
      const keys = new Set([r.occurredAt.toISOString().slice(0, 10), ...(r.settledAt ? [r.settledAt.toISOString().slice(0, 10)] : [])]);
      for (const k of keys) byDay.set(k, [...(byDay.get(k) ?? []), r]);
    }
    for (const [day, dayRows] of byDay) {
      const d = new Date(`${day}T00:00:00Z`);
      const pnlRows = dayRows.filter((r) => r.occurredAt.toISOString().slice(0, 10) === day);
      const cashRows = dayRows.filter((r) => r.settledAt?.toISOString().slice(0, 10) === day);
      const pnl = computeTotals(pnlRows, scope);
      const cash = computeTotals(cashRows, scope);
      daily.push({
        projectId,
        categorySlug: projectId ? catOf.get(projectId) ?? null : null,
        day: d,
        baseCurrency: BASE_CURRENCY,
        revenue: pnl.revenue.toFixed(4),
        expenses: pnl.expenses.toFixed(4),
        netProfit: pnl.netProfit.toFixed(4),
        cashIn: cash.cashIn.toFixed(4),
        cashOut: cash.cashOut.toFixed(4),
        donations: pnl.donations.toFixed(4),
        hasDemoData: dayRows.some((r) => r.isDemo),
      });
    }
  }

  await db.$transaction(
    async (tx) => {
      await tx.monthlyFinancialSummary.deleteMany({});
      await tx.dailyFinancialSummary.deleteMany({});
      if (monthly.length) await tx.monthlyFinancialSummary.createMany({ data: monthly });
      if (daily.length) await tx.dailyFinancialSummary.createMany({ data: daily });
    },
    { timeout: 60_000 },
  );
  await db.setting.upsert({
    where: { key: "analytics.lastAggregation" },
    create: { key: "analytics.lastAggregation", value: { at: new Date().toISOString(), monthly: monthly.length, daily: daily.length } },
    update: { value: { at: new Date().toISOString(), monthly: monthly.length, daily: daily.length } },
  });
  return { monthly: monthly.length, daily: daily.length };
}

export async function lastAggregationAt(): Promise<string | null> {
  const s = await db.setting.findUnique({ where: { key: "analytics.lastAggregation" } });
  return (s?.value as { at?: string } | null)?.at ?? null;
}

// ───────────────────────────── Summary readers ─────────────────────────────

export type SeriesPoint = { period: string; revenue: number; expenses: number; netProfit: number; cashIn: number; cashOut: number; isDemo: boolean };

/**
 * Totals + time series for a scope (consolidated / project) from summaries.
 * Short periods (≤90d) use daily rows; longer use monthly rows.
 */
export async function getFinancialSeries(period: Period, projectId: string | null = null) {
  const { from } = periodRange(period);
  const useDaily = period === "7d" || period === "30d" || period === "90d";
  const rows = useDaily
    ? (await db.dailyFinancialSummary.findMany({ where: { projectId, ...(from ? { day: { gte: from } } : {}) }, orderBy: { day: "asc" } })).map((r) => ({ ...r, key: r.day.toISOString().slice(0, 10) }))
    : (await db.monthlyFinancialSummary.findMany({ where: { projectId, ...(from ? { month: { gte: monthStart(from) } } : {}) }, orderBy: { month: "asc" } })).map((r) => ({ ...r, key: r.month.toISOString().slice(0, 7) }));

  let revenue = new Decimal(0), expenses = new Decimal(0), cashIn = new Decimal(0), cashOut = new Decimal(0), donations = new Decimal(0);
  const series: SeriesPoint[] = rows.map((r) => {
    revenue = revenue.plus(dec(r.revenue));
    expenses = expenses.plus(dec(r.expenses));
    cashIn = cashIn.plus(dec(r.cashIn));
    cashOut = cashOut.plus(dec(r.cashOut));
    donations = donations.plus(dec(r.donations));
    return {
      period: r.key,
      revenue: dec(r.revenue).toNumber(),
      expenses: dec(r.expenses).toNumber(),
      netProfit: dec(r.netProfit).toNumber(),
      cashIn: dec(r.cashIn).toNumber(),
      cashOut: dec(r.cashOut).toNumber(),
      isDemo: r.hasDemoData,
    };
  });
  return {
    granularity: useDaily ? ("day" as const) : ("month" as const),
    currency: BASE_CURRENCY,
    totals: { revenue, expenses, netProfit: revenue.minus(expenses), cashIn, cashOut, netCashFlow: cashIn.minus(cashOut), donations },
    series,
    hasDemoData: rows.some((r) => r.hasDemoData),
  };
}

/** Per-project totals for a period from summaries. */
export async function getRevenueByProject(period: Period) {
  const { from } = periodRange(period);
  const useDaily = period !== "12m" && period !== "all";
  const grouped = useDaily
    ? await db.dailyFinancialSummary.groupBy({ by: ["projectId"], where: { projectId: { not: null }, ...(from ? { day: { gte: from } } : {}) }, _sum: { revenue: true, expenses: true, netProfit: true } })
    : await db.monthlyFinancialSummary.groupBy({ by: ["projectId"], where: { projectId: { not: null }, ...(from ? { month: { gte: monthStart(from) } } : {}) }, _sum: { revenue: true, expenses: true, netProfit: true } });
  const projects = await db.project.findMany({ where: { id: { in: grouped.map((g) => g.projectId!) } }, select: { id: true, name: true, slug: true, financialDisclosure: true, isDemo: true, category: { select: { slug: true, name: true } } } });
  const byId = new Map(projects.map((p) => [p.id, p]));
  return grouped
    .map((g) => ({
      project: byId.get(g.projectId!)!,
      revenue: dec(g._sum.revenue),
      expenses: dec(g._sum.expenses),
      netProfit: dec(g._sum.netProfit),
    }))
    .filter((r) => r.project)
    .sort((a, b) => b.revenue.comparedTo(a.revenue));
}

export async function getRevenueByCategory(period: Period) {
  const perProject = await getRevenueByProject(period);
  const map = new Map<string, { slug: string; name: string; revenue: Decimal; expenses: Decimal }>();
  for (const r of perProject) {
    const slug = r.project.category?.slug ?? "uncategorised";
    const cur = map.get(slug) ?? { slug, name: r.project.category?.name ?? "Uncategorised", revenue: new Decimal(0), expenses: new Decimal(0) };
    cur.revenue = cur.revenue.plus(r.revenue);
    cur.expenses = cur.expenses.plus(r.expenses);
    map.set(slug, cur);
  }
  return [...map.values()].sort((a, b) => b.revenue.comparedTo(a.revenue));
}

// ───────────────────────────── Admin-only (raw ledger) ─────────────────────────────

/** Admin dashboard extras that need raw rows (never exposed publicly). */
export async function getAdminFinanceExtras() {
  const rows = await loadLedger({ from: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - 2, 1)) });
  const recent = await db.financialTransaction.findMany({
    orderBy: { occurredAt: "desc" },
    take: 10,
    include: { project: { select: { name: true } } },
  });
  const pendingProposals = await db.financialTransactionProposal.count({ where: { status: "PENDING" } });
  const unverified = await db.financialTransaction.count({ where: { verificationStatus: "UNVERIFIED", ledgerStatus: "POSTED" } });
  return { mrr: mrr(rows), recent, pendingProposals, unverified };
}

// ───────────────────────────── Non-financial analytics ─────────────────────────────

export async function getGoalsProgress(opts: { publicOnly?: boolean } = {}) {
  const goals = await db.goal.findMany({
    where: opts.publicOnly ? { isPublic: true } : {},
    orderBy: { sortOrder: "asc" },
    include: { contributions: true, milestones: { orderBy: { sortOrder: "asc" } } },
  });
  return goals.map((g) => ({
    goal: g,
    progress: computeGoalProgress(
      g.targetAmount.toString(),
      g.contributions.map((c) => ({ ...c, amountGoalCurrency: c.amountGoalCurrency.toString() })),
    ),
  }));
}

/** Latest audience per channel + total, with growth vs ~30 days ago. */
export async function getAudienceOverview() {
  const channels = await db.mediaChannel.findMany({
    include: { platform: true, metrics: { orderBy: { date: "desc" }, take: 60 } },
  });
  let total = 0, total30 = 0;
  let lastUpdated: Date | null = null;
  const perChannel = channels.map((c) => {
    const latest = c.metrics[0];
    const audience = latest ? (latest.subscribers ?? latest.followers ?? 0) : 0;
    const old = c.metrics.find((m) => latest && m.date.getTime() <= latest.date.getTime() - 28 * 86_400_000);
    const audienceOld = old ? (old.subscribers ?? old.followers ?? 0) : audience;
    total += audience;
    total30 += audienceOld;
    if (latest && (!lastUpdated || latest.createdAt > lastUpdated)) lastUpdated = latest.createdAt;
    return { channel: c, audience, growth: audience - audienceOld, averageViews: latest?.averageViews ?? null, source: latest?.source ?? null, isDemo: c.isDemo };
  });
  return { total, growth30d: total - total30, perChannel, lastUpdated: lastUpdated as Date | null };
}

export async function getAudienceSeries(days = 180) {
  const since = new Date(Date.now() - days * 86_400_000);
  const rows = await db.mediaMetric.findMany({ where: { date: { gte: since } }, orderBy: { date: "asc" } });
  const map = new Map<string, number>();
  const lastByChannel = new Map<string, number>();
  const dates = [...new Set(rows.map((r) => r.date.toISOString().slice(0, 10)))].sort();
  for (const d of dates) {
    for (const r of rows.filter((x) => x.date.toISOString().slice(0, 10) === d)) lastByChannel.set(r.channelId, r.subscribers ?? r.followers ?? 0);
    map.set(d, [...lastByChannel.values()].reduce((a, b) => a + b, 0));
  }
  return [...map.entries()].map(([date, audience]) => ({ date, audience }));
}

/** Latest value of a project metric key (e.g. "users") summed over projects. */
export async function getProjectMetricTotal(metricKey: string, opts: { publicOnly?: boolean } = {}) {
  const rows = await db.projectMetric.findMany({
    where: { metricKey, ...(opts.publicOnly ? { isPublic: true, project: { visibility: "PUBLIC" } } : {}) },
    orderBy: { recordedAt: "desc" },
  });
  const latest = new Map<string, (typeof rows)[number]>();
  for (const r of rows) if (!latest.has(r.projectId)) latest.set(r.projectId, r);
  const values = [...latest.values()];
  return {
    total: values.reduce((a, r) => a.plus(dec(r.value)), new Decimal(0)),
    lastUpdated: values.reduce<Date | null>((a, r) => (!a || r.createdAt > a ? r.createdAt : a), null),
    sources: [...new Set(values.map((v) => v.source))],
    verified: values.length > 0 && values.every((v) => v.verification === "VERIFIED"),
    isDemo: values.some((v) => v.isDemo),
    count: values.length,
  };
}

export async function getProjectGrowth(projectId: string, metricKey = "users") {
  return db.projectMetric.findMany({ where: { projectId, metricKey }, orderBy: { recordedAt: "asc" } });
}

export async function getAdvertisingPerformance() {
  const byStatus = await db.advertisingOrder.groupBy({ by: ["status"], _count: true, _sum: { quotedPrice: true } });
  return byStatus.map((s) => ({ status: s.status, count: s._count, quotedTotal: dec(s._sum.quotedPrice) }));
}

/** Leads and new clients per month (customer acquisition). */
export async function getCustomerAcquisition(months = 12) {
  const since = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - months + 1, 1));
  const [leads, clients] = await Promise.all([
    db.lead.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true, status: true } }),
    db.client.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
  ]);
  const map = new Map<string, { month: string; leads: number; won: number; clients: number }>();
  for (let i = 0; i < months; i++) {
    const d = new Date(Date.UTC(since.getUTCFullYear(), since.getUTCMonth() + i, 1));
    const k = d.toISOString().slice(0, 7);
    map.set(k, { month: k, leads: 0, won: 0, clients: 0 });
  }
  for (const l of leads) {
    const b = map.get(l.createdAt.toISOString().slice(0, 7));
    if (b) { b.leads++; if (l.status === "WON") b.won++; }
  }
  for (const c of clients) {
    const b = map.get(c.createdAt.toISOString().slice(0, 7));
    if (b) b.clients++;
  }
  return [...map.values()];
}

/** Product performance: latest users + revenue per project for the period. */
export async function getProductPerformance(period: Period = "30d") {
  const [byProject, users] = await Promise.all([
    getRevenueByProject(period),
    db.projectMetric.findMany({ where: { metricKey: "users" }, orderBy: { recordedAt: "desc" } }),
  ]);
  const latestUsers = new Map<string, number>();
  for (const u of users) if (!latestUsers.has(u.projectId)) latestUsers.set(u.projectId, dec(u.value).toNumber());
  return byProject.map((r) => ({ ...r, users: latestUsers.get(r.project.id) ?? null }));
}

export function provenance(p: Partial<Provenance> & { source: string; period: string }): Provenance {
  return { lastUpdated: null, currency: null, verified: "unverified", collection: "derived", isDemo: false, ...p };
}
