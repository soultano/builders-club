import "server-only";
/**
 * PUBLIC REPORTING LAYER.
 *  - Reads ONLY aggregate tables (monthly/daily summaries, goal contribution
 *    sums, latest metrics) — never raw financial_transactions rows.
 *  - Returns explicit DTOs containing only approved fields. Never return a
 *    Prisma model from here; never include client names, descriptions,
 *    external references or bank details.
 */
import { db } from "@/lib/database/client";
import { buildPublicBreakdown, showBreakdown, showSeries, showTotal, type Level } from "@/lib/calculations/disclosure";
import { computeGoalProgress } from "@/lib/calculations/goals";
import type { Period } from "@/lib/calculations/finance";
import { dec } from "@/lib/money/decimal";
import { getAudienceOverview, getFinancialSeries, getProjectMetricTotal, getRevenueByProject, lastAggregationAt } from "./service";

export async function getDisclosureSettings() {
  return db.publicDisclosureSettings.upsert({ where: { id: "default" }, create: { id: "default" }, update: {} });
}

export type PublicFigure = { value: number | null; visible: boolean };

const fig = (level: Level, v: number): PublicFigure => (showTotal(level) ? { value: v, visible: true } : { value: null, visible: false });

export async function getPublicFinancials(period: Period) {
  const [s, data, byProject, updatedAt] = await Promise.all([
    getDisclosureSettings(),
    getFinancialSeries(period, null),
    getRevenueByProject(period),
    lastAggregationAt(),
  ]);
  const revenueLevel = s.revenue as Level;
  const figures = byProject.map((r) => ({
    projectId: r.project.id,
    name: r.project.name,
    slug: r.project.slug,
    visibility: "PUBLIC" as const,
    disclosure: r.project.financialDisclosure as Level,
    categorySlug: r.project.category?.slug ?? null,
    categoryName: r.project.category?.name ?? null,
    value: r.revenue.toNumber(),
  }));
  // visibility needs a lookup (getRevenueByProject is visibility-agnostic)
  const vis = new Map((await db.project.findMany({ where: { id: { in: figures.map((f) => f.projectId) } }, select: { id: true, visibility: true } })).map((p) => [p.id, p.visibility]));
  const breakdown = showBreakdown(revenueLevel) ? buildPublicBreakdown(figures.map((f) => ({ ...f, visibility: vis.get(f.projectId) ?? "PRIVATE" }))) : null;

  return {
    period,
    currency: data.currency,
    granularity: data.granularity,
    isDemo: data.hasDemoData,
    lastUpdated: updatedAt,
    source: "monthly/daily financial summaries (aggregated from the verified + unverified ledger)",
    revenue: fig(revenueLevel, data.totals.revenue.toNumber()),
    expenses: fig(s.expenses as Level, data.totals.expenses.toNumber()),
    netProfit: fig(s.netProfit as Level, data.totals.netProfit.toNumber()),
    donations: fig(s.donations as Level, data.totals.donations.toNumber()),
    series: data.series.map((p) => ({
      period: p.period,
      revenue: showSeries(revenueLevel) ? p.revenue : null,
      expenses: showSeries(s.expenses as Level) ? p.expenses : null,
      netProfit: showSeries(s.netProfit as Level) ? p.netProfit : null,
      isDemo: p.isDemo,
    })),
    breakdown,
  };
}

export async function getPublicProjects(opts: { kind?: string[]; featured?: boolean; take?: number } = {}) {
  const s = await getDisclosureSettings();
  const projects = await db.project.findMany({
    where: {
      visibility: "PUBLIC",
      ...(opts.kind ? { kind: { in: opts.kind as never[] } } : {}),
      ...(opts.featured ? { isFeatured: true } : {}),
    },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    take: opts.take,
    include: { category: true, links: { where: { isPublic: true } } },
  });
  const revenue = showBreakdown(s.revenue as Level) ? await getRevenueByProject("all") : [];
  const revenueById = new Map(revenue.map((r) => [r.project.id, r.revenue.toNumber()]));
  const users = await db.projectMetric.findMany({
    where: { projectId: { in: projects.map((p) => p.id) }, isPublic: true, metricKey: { in: ["users", "audience"] } },
    orderBy: { recordedAt: "desc" },
  });
  return projects.map((p) => {
    const u = users.find((m) => m.projectId === p.id);
    return {
      slug: p.slug,
      name: p.name,
      tagline: p.tagline,
      description: p.description,
      kind: p.kind,
      category: p.category ? { slug: p.category.slug, name: p.category.name } : null,
      status: p.status,
      launchDate: p.launchDate?.toISOString() ?? null,
      websiteUrl: p.websiteUrl,
      links: p.links.map((l) => ({ type: l.type, label: l.label, url: l.url })),
      revenueAllTime: p.financialDisclosure === "FULL" && revenueById.has(p.id) ? revenueById.get(p.id)! : null,
      usersOrAudience: u && showTotal(s.projectMetrics as Level) ? { key: u.metricKey, value: dec(u.value).toNumber(), source: u.source, recordedAt: u.recordedAt.toISOString() } : null,
      isDemo: p.isDemo,
    };
  });
}

export type PublicProject = Awaited<ReturnType<typeof getPublicProjects>>[number];

export async function getPublicProject(slug: string) {
  const all = await getPublicProjects();
  const p = all.find((x) => x.slug === slug);
  if (!p) return null;
  const project = await db.project.findUnique({ where: { slug }, select: { id: true, financialDisclosure: true } });
  const s = await getDisclosureSettings();
  const series =
    project && project.financialDisclosure === "FULL" && showSeries(s.revenue as Level) ? (await getFinancialSeries("12m", project.id)).series.map((x) => ({ period: x.period, revenue: x.revenue, isDemo: x.isDemo })) : null;
  const history = project
    ? (await db.projectStatusHistory.findMany({ where: { projectId: project.id }, orderBy: { changedAt: "asc" } })).map((h) => ({ status: h.toStatus, at: h.changedAt.toISOString() }))
    : [];
  return { ...p, revenueSeries: series, statusHistory: history };
}

/** Homepage "Live ecosystem overview" cards — each with explicit provenance. */
export async function getPublicOverview() {
  const s = await getDisclosureSettings();
  const [activeProjects, assets, channels, fin, month, clients, audience, users, updatedAt] = await Promise.all([
    db.project.count({ where: { status: "ACTIVE", visibility: "PUBLIC" } }),
    db.project.count({ where: { visibility: "PUBLIC" } }),
    db.mediaChannel.count({ where: { visibility: "PUBLIC" } }),
    getFinancialSeries("all"),
    getFinancialSeries("30d"),
    db.client.count({ where: { orders: { some: { status: { in: ["CONFIRMED", "IN_PROGRESS", "DELIVERED"] } } } } }),
    getAudienceOverview(),
    getProjectMetricTotal("users", { publicOnly: true }),
    lastAggregationAt(),
  ]);
  const demo = await db.project.count({ where: { isDemo: true } });
  const isDemoData = demo > 0;
  const finSrc = "monthly_financial_summaries";
  return {
    isDemoData,
    cards: [
      { key: "activeProjects", value: activeProjects as number | null, unit: "count", source: "projects.status = ACTIVE", lastUpdated: null as string | null },
      { key: "digitalAssets", value: assets + channels, unit: "count", source: "projects + media_channels (public)", lastUpdated: null },
      { key: "totalRevenue", value: showTotal(s.revenue as Level) ? fin.totals.revenue.toNumber() : null, unit: fin.currency, source: finSrc, lastUpdated: updatedAt },
      { key: "revenueThisMonth", value: showTotal(s.revenue as Level) ? month.totals.revenue.toNumber() : null, unit: fin.currency, source: "daily_financial_summaries (last 30 days)", lastUpdated: updatedAt },
      { key: "netProfit", value: showTotal(s.netProfit as Level) ? fin.totals.netProfit.toNumber() : null, unit: fin.currency, source: finSrc, lastUpdated: updatedAt },
      { key: "activeClients", value: clients, unit: "count", source: "clients with active service orders", lastUpdated: null },
      { key: "totalAudience", value: showTotal(s.projectMetrics as Level) ? audience.total : null, unit: "people", source: "media_metrics (latest per channel)", lastUpdated: audience.lastUpdated?.toISOString() ?? null },
      { key: "totalUsers", value: showTotal(s.projectMetrics as Level) ? users.total.toNumber() : null, unit: "people", source: "project_metrics[users] (latest per public project)", lastUpdated: users.lastUpdated?.toISOString() ?? null },
    ],
  };
}

export async function getPublicGoals() {
  const s = await getDisclosureSettings();
  const goals = await db.goal.findMany({
    where: { isPublic: true },
    orderBy: { sortOrder: "asc" },
    include: { contributions: true, milestones: { orderBy: { sortOrder: "asc" } }, history: { orderBy: { recordedAt: "asc" }, take: 120 } },
  });
  const showContrib = showTotal(s.goalContributions as Level);
  return goals.map((g) => {
    const p = computeGoalProgress(g.targetAmount.toString(), g.contributions.map((c) => ({ ...c, amountGoalCurrency: c.amountGoalCurrency.toString() })));
    return {
      slug: g.slug,
      code: g.code,
      title: g.title,
      description: g.description,
      currency: g.currency,
      target: p.target.toNumber(),
      current: p.current.toNumber(),
      remaining: p.remaining.toNumber(),
      percent: p.percent,
      targetDate: g.targetDate?.toISOString() ?? null,
      status: g.status,
      bySource: showContrib && g.showContributions ? Object.fromEntries(Object.entries(p.bySource).map(([k, v]) => [k, v.toNumber()])) : null,
      contributions:
        showContrib && g.showContributions && s.goalContributions === "FULL"
          ? g.contributions
              .filter((c) => c.verification !== "REJECTED")
              .sort((a, b) => b.contributedAt.getTime() - a.contributedAt.getTime())
              .slice(0, 50)
              .map((c) => ({ source: c.source, amount: c.amountGoalCurrency.toNumber(), at: c.contributedAt.toISOString(), verified: c.verification === "VERIFIED" }))
          : null,
      history: g.history.map((h) => ({ at: h.recordedAt.toISOString(), amount: h.currentAmount.toNumber(), percent: h.percent.toNumber() })),
      milestones: g.milestones.map((m) => ({ title: m.title, target: m.targetAmount.toNumber(), reachedAt: m.reachedAt?.toISOString() ?? null })),
      forecast: p.forecast ? { estimatedCompletion: p.forecast.estimatedCompletion.toISOString(), basisDays: p.forecast.basisDays } : null,
      verifiedShare: p.verifiedShare,
      isDemo: g.isDemo,
    };
  });
}

export type PublicGoal = Awaited<ReturnType<typeof getPublicGoals>>[number];

export async function getPublicMediaChannels() {
  const s = await getDisclosureSettings();
  const overview = await getAudienceOverview();
  const rates = await db.advertisingInventory.findMany({ where: { isActive: true, channel: { visibility: "PUBLIC" } }, include: { rates: { orderBy: { validFrom: "desc" } } } });
  return overview.perChannel
    .filter((c) => c.channel.visibility === "PUBLIC")
    .map((c) => ({
      slug: c.channel.slug,
      name: c.channel.name,
      platform: c.channel.platform.code,
      handle: c.channel.handle,
      url: c.channel.url,
      topic: c.channel.topic,
      language: c.channel.language,
      acceptsAds: c.channel.acceptsAds,
      audience: showTotal(s.projectMetrics as Level) ? c.audience : null,
      growth30d: showTotal(s.projectMetrics as Level) ? c.growth : null,
      averageViews: c.averageViews,
      source: c.source,
      formats: rates
        .filter((r) => r.channelId === c.channel.id)
        .map((r) => ({ id: r.id, format: r.format, title: r.title, description: r.description, price: r.rates[0] ? r.rates[0].price.toNumber() : null, currency: r.rates[0]?.currency ?? null, isDemo: r.isDemo })),
      isDemo: c.isDemo,
    }));
}

export async function getPublicArticles(opts: { take?: number; type?: string } = {}) {
  const rows = await db.article.findMany({
    where: { status: "PUBLISHED", ...(opts.type ? { type: opts.type as never } : {}) },
    orderBy: { publishedAt: "desc" },
    take: opts.take,
    include: { project: { select: { name: true, slug: true, visibility: true } } },
  });
  return rows.map((a) => ({
    slug: a.slug,
    type: a.type,
    title: a.title,
    excerpt: a.excerpt,
    body: a.body,
    publishedAt: a.publishedAt?.toISOString() ?? null,
    project: a.project && a.project.visibility === "PUBLIC" ? { name: a.project.name, slug: a.project.slug } : null,
    isDemo: a.isDemo,
  }));
}

export async function getPublicServices() {
  const rows = await db.service.findMany({ where: { isPublic: true }, orderBy: { sortOrder: "asc" }, include: { packages: { where: { isActive: true } } } });
  return rows.map((s) => ({
    slug: s.slug,
    name: s.name,
    summary: s.summary,
    description: s.description,
    category: s.category,
    packages: s.packages.map((p) => ({ name: p.name, price: p.price?.toNumber() ?? null, currency: p.currency, features: (p.features as string[] | null) ?? [] })),
    isDemo: s.isDemo,
  }));
}

export async function getPublicDonationCampaigns() {
  const s = await getDisclosureSettings();
  const rows = await db.donationCampaign.findMany({ where: { isActive: true }, include: { goal: { select: { slug: true, title: true } } } });
  const totals = await db.donation.groupBy({ by: ["campaignId", "currency"], where: { status: "CONFIRMED" }, _sum: { amount: true }, _count: true });
  return rows.map((c) => ({
    slug: c.slug,
    title: c.title,
    description: c.description,
    goal: c.goal,
    raised: showTotal(s.donations as Level) ? totals.filter((t) => t.campaignId === c.id).map((t) => ({ currency: t.currency, amount: dec(t._sum.amount).toNumber(), count: t._count })) : null,
    isDemo: c.isDemo,
  }));
}

// ───────────── Added for the public website (read-only DTOs) ─────────────

/** Latest USD→UZS rate with provenance, for secondary currency display. */
export async function getLatestUsdRate() {
  const r = await db.exchangeRate.findFirst({ where: { base: "USD", quote: "UZS" }, orderBy: [{ date: "desc" }, { createdAt: "desc" }] });
  return r ? { rate: r.rate.toNumber(), date: r.date.toISOString().slice(0, 10), source: r.source } : null;
}

/** Public advertising inventory teaser (first N formats across public channels). */
export async function getPublicAdTeaser(take = 6) {
  const channels = await getPublicMediaChannels();
  return channels.flatMap((c) => c.formats.map((f) => ({ ...f, channel: c.name, platform: c.platform, audience: c.audience, channelIsDemo: c.isDemo }))).slice(0, take);
}

/** Inventory options for the advertising inquiry form (id + label only). */
export async function getPublicInventoryOptions() {
  const channels = await getPublicMediaChannels();
  return channels.filter((c) => c.acceptsAds).flatMap((c) => c.formats.map((f) => ({ id: f.id, label: `${c.name} — ${f.title}` })));
}

/** Goals whose progress includes DEMO contributions (so the UI can flag them). Returns slugs. */
export async function getGoalSlugsWithDemoContributions() {
  const rows = await db.goal.findMany({ where: { isPublic: true, contributions: { some: { isDemo: true } } }, select: { slug: true } });
  return new Set(rows.map((r) => r.slug));
}

/** Public goals with `isDemo` also true when any contribution is demo. */
export async function getPublicGoalsFlagged() {
  const [goals, demo] = await Promise.all([getPublicGoals(), getGoalSlugsWithDemoContributions()]);
  return goals.map((g) => ({ ...g, isDemo: g.isDemo || demo.has(g.slug) }));
}
