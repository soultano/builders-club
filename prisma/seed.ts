/**
 * Seed script.  npm run db:seed            → reference data + founders + goals + DEMO data
 *               npm run db:seed -- --no-demo → reference data + founders + goals only
 * Every demo row has is_demo = true. Remove all demo rows: npm run db:purge-demo
 * Idempotent: reference data is upserted; demo data is created only once.
 */
import "dotenv/config";
import { db } from "@/lib/database/client";
import { PERMISSIONS, ROLES, ROLE_PERMISSIONS } from "@/lib/permissions";
import { hashPassword } from "@/lib/auth/password";
import { PROVIDERS } from "@/modules/integrations/registry";
import { recomputeFinancialSummaries } from "@/modules/analytics/service";
import { computeGoalProgress } from "@/lib/calculations/goals";

const withDemo = !process.argv.includes("--no-demo");
const BASE = (process.env.BASE_CURRENCY ?? "UZS").toUpperCase();

// deterministic pseudo-random so demo data is reproducible
let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a: number, b: number) => Math.round(a + rnd() * (b - a));

async function reference() {
  for (const [code, name, symbol, decimals] of [
    ["UZS", "Uzbek so‘m", "so‘m", 0],
    ["USD", "US dollar", "$", 2],
    ["EUR", "Euro", "€", 2],
    ["RUB", "Russian ruble", "₽", 2],
    ["USDT", "Tether (≈USD)", "USDT", 2],
  ] as const) {
    await db.currency.upsert({ where: { code }, create: { code, name, symbol, decimals }, update: {} });
  }
  // Fallback rates so the app works offline. Real rates come from the CBU integration (source "cbu.uz").
  const day = new Date("2025-01-01T00:00:00Z");
  for (const [base, rate] of [["USD", "12100"], ["EUR", "13100"], ["RUB", "125"], ["USDT", "12100"]] as const) {
    await db.exchangeRate.upsert({
      where: { base_quote_date_source: { base, quote: "UZS", date: day, source: "seed-fallback" } },
      create: { base, quote: "UZS", rate, date: day, source: "seed-fallback" },
      update: {},
    });
  }

  for (const code of PERMISSIONS) await db.permission.upsert({ where: { code }, create: { code }, update: {} });
  for (const code of ROLES) {
    const role = await db.role.upsert({ where: { code }, create: { code, name: code.replace(/_/g, " ") }, update: {} });
    const perms = await db.permission.findMany({ where: { code: { in: [...ROLE_PERMISSIONS[code]] } } });
    await db.rolePermission.deleteMany({ where: { roleId: role.id } });
    await db.rolePermission.createMany({ data: perms.map((p) => ({ roleId: role.id, permissionId: p.id })) });
  }

  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password || password.length < 12) throw new Error("Set SEED_ADMIN_PASSWORD (≥12 chars) in .env before seeding");
  const superAdmin = await db.role.findUniqueOrThrow({ where: { code: "SUPER_ADMIN" } });
  for (const [email, name] of [["takhir@builders.club", "Takhir"], ["kebl@builders.club", "Kebl"]]) {
    const u = await db.user.upsert({ where: { email }, create: { email, name, passwordHash: await hashPassword(password) }, update: {} });
    await db.userRole.upsert({ where: { userId_roleId: { userId: u.id, roleId: superAdmin.id } }, create: { userId: u.id, roleId: superAdmin.id }, update: {} });
  }

  for (const [i, [slug, name]] of [
    ["digital-products", "Digital Products"],
    ["telegram", "Telegram Ecosystem"],
    ["media", "Media Network"],
    ["agency", "Marketing Agency"],
    ["education", "Education"],
    ["experiments", "Experiments"],
  ].entries()) {
    await db.projectCategory.upsert({ where: { slug }, create: { slug, name, sortOrder: i }, update: {} });
  }
  for (const [slug, name] of [["products", "Digital Products"], ["media", "Media"], ["services", "Services"], ["education", "Education"], ["other", "Other"]])
    await db.financialCategory.upsert({ where: { slug }, create: { slug, name }, update: {} });
  for (const [slug, name] of [["subscriptions", "Subscriptions"], ["ad-sales", "Advertising sales"], ["client-services", "Client services"], ["telegram-stars", "Telegram Stars"], ["course-sales", "Course sales"], ["other", "Other"]])
    await db.revenueSource.upsert({ where: { slug }, create: { slug, name }, update: {} });
  for (const [slug, name] of [["hosting", "Hosting & infrastructure"], ["software", "Software & SaaS"], ["ads", "Paid advertising"], ["contractors", "Contractors"], ["equipment", "Equipment"], ["salaries", "Salaries"], ["other", "Other"]])
    await db.expenseCategory.upsert({ where: { slug }, create: { slug, name }, update: {} });

  for (const [code, name] of [["YOUTUBE", "YouTube"], ["INSTAGRAM", "Instagram"], ["TELEGRAM", "Telegram"], ["TIKTOK", "TikTok"], ["WEBSITE", "Website"], ["ONLINE_MAGAZINE", "Online magazine"], ["OTHER", "Other"]] as const)
    await db.mediaPlatform.upsert({ where: { code }, create: { code, name }, update: {} });

  await db.goalCategory.upsert({ where: { slug: "equipment" }, create: { slug: "equipment", name: "Equipment" }, update: {} });
  await db.goalCategory.upsert({ where: { slug: "workspace" }, create: { slug: "workspace", name: "Workspace" }, update: {} });
  await db.goalCategory.upsert({ where: { slug: "lifestyle" }, create: { slug: "lifestyle", name: "Lifestyle" }, update: {} });

  // REAL goals defined by the founders (editable in Admin → Goals). Not demo.
  const goals = [
    { slug: "ai-workstation", code: "GOAL 01", title: "AI WORKSTATION", description: "HP Workstation + NVIDIA RTX A6000.", targetAmount: "195000000", currency: "UZS", cat: "equipment" },
    { slug: "smart-home-workspace", code: "GOAL 02", title: "SMART HOME WORKSPACE", description: "A smart home combining our office, AI laboratory, content production studio and workspace.", targetAmount: "60000", currency: "USD", cat: "workspace" },
    { slug: "bmw-m5-g90", code: "GOAL 03", title: "BMW M5 G90", description: "A dream performance car in Tashkent. Initial planning target.", targetAmount: "2200000000", currency: "UZS", cat: "lifestyle" },
  ];
  for (const [i, g] of goals.entries()) {
    const cat = await db.goalCategory.findUniqueOrThrow({ where: { slug: g.cat } });
    await db.goal.upsert({
      where: { slug: g.slug },
      create: { slug: g.slug, code: g.code, title: g.title, description: g.description, targetAmount: g.targetAmount, currency: g.currency, categoryId: cat.id, sortOrder: i, startDate: new Date("2026-01-01") },
      update: {},
    });
  }

  await db.publicDisclosureSettings.upsert({ where: { id: "default" }, create: { id: "default", revenue: "FULL", expenses: "FULL", netProfit: "FULL", projectMetrics: "FULL", donations: "AGGREGATED", goalContributions: "FULL" }, update: {} });

  // Integration registry rows (status NOT_CONNECTED until tested).
  for (const p of PROVIDERS) {
    const exists = await db.integration.findFirst({ where: { provider: p.key } });
    if (!exists)
      await db.integration.create({
        data: {
          provider: p.key,
          name: p.name,
          type: p.type,
          authMethod: p.authMethod,
          status: "NOT_CONNECTED",
          syncFrequencyMinutes: p.defaultSyncMinutes,
          config: p.key === "cbu_rates" ? { currencies: ["USD", "EUR", "RUB"] } : {},
        },
      });
  }
}

async function demo() {
  if (await db.project.findFirst({ where: { isDemo: true } })) {
    console.log("Demo data already present — skipping (run db:purge-demo to reset).");
    return;
  }
  const cat = async (slug: string) => (await db.projectCategory.findUniqueOrThrow({ where: { slug } })).id;
  const owner = await db.user.findUniqueOrThrow({ where: { email: "takhir@builders.club" } });
  const rs = async (slug: string) => (await db.revenueSource.findUniqueOrThrow({ where: { slug } })).id;
  const ec = async (slug: string) => (await db.expenseCategory.findUniqueOrThrow({ where: { slug } })).id;

  const projectDefs = [
    { slug: "demo-tasker-bot", name: "[DEMO] Tasker Bot", kind: "TELEGRAM_APP", category: "telegram", status: "ACTIVE", disclosure: "FULL", rev: [800, 2500], users: 4200, featured: true, src: "telegram-stars" },
    { slug: "demo-quiz-mini-app", name: "[DEMO] Quiz Mini App", kind: "TELEGRAM_APP", category: "telegram", status: "ACTIVE", disclosure: "AGGREGATED", rev: [300, 1200], users: 9100, featured: true, src: "subscriptions" },
    { slug: "demo-tech-channel", name: "[DEMO] Tech Media Channel", kind: "MEDIA_ASSET", category: "media", status: "ACTIVE", disclosure: "FULL", rev: [500, 1800], users: 0, featured: true, src: "ad-sales" },
    { slug: "demo-growth-agency", name: "[DEMO] Growth Agency", kind: "AGENCY_SERVICE", category: "agency", status: "ACTIVE", disclosure: "AGGREGATED", rev: [1500, 5000], users: 0, featured: false, src: "client-services" },
    { slug: "demo-ai-course", name: "[DEMO] AI Builders Course", kind: "EDUCATION", category: "education", status: "DEVELOPMENT", disclosure: "FULL", rev: [0, 600], users: 310, featured: true, src: "course-sales" },
    { slug: "demo-saas-tool", name: "[DEMO] Analytics SaaS", kind: "DIGITAL_PRODUCT", category: "digital-products", status: "ACTIVE", disclosure: "PRIVATE", rev: [400, 1600], users: 780, featured: false, src: "subscriptions" },
    { slug: "demo-pixel-game", name: "[DEMO] Pixel Runner Game", kind: "GAME", category: "experiments", status: "IDEA", disclosure: "PRIVATE", rev: [0, 0], users: 0, featured: false, src: "other" },
  ] as const;

  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth() - 1, 1));
  const projects: Record<string, string> = {};
  for (const [i, d] of projectDefs.entries()) {
    const p = await db.project.create({
      data: {
        slug: d.slug,
        name: d.name,
        tagline: "Demo project used to exercise the wireframe.",
        description: "This is DEMO data seeded for development. Replace with a real project in Admin → Projects.",
        kind: d.kind,
        categoryId: await cat(d.category),
        status: d.status,
        launchDate: d.status === "IDEA" ? null : new Date(start.getTime() + i * 20 * 86_400_000),
        websiteUrl: "https://example.com",
        ownerId: owner.id,
        revenueModel: d.src,
        visibility: d.status === "IDEA" ? "PRIVATE" : "PUBLIC",
        financialDisclosure: d.disclosure,
        isFeatured: d.featured,
        sortOrder: i,
        isDemo: true,
        links: { create: [{ type: "website", url: "https://example.com", label: "Website" }, { type: "telegram", url: "https://t.me/example", label: "Telegram" }] },
        statusHistory: { create: [{ toStatus: "IDEA", changedAt: start }, ...(d.status !== "IDEA" ? [{ fromStatus: "IDEA" as const, toStatus: d.status, changedAt: new Date(start.getTime() + i * 20 * 86_400_000) }] : [])] },
      },
    });
    projects[d.slug] = p.id;
    if (d.users > 0) {
      for (let m = 0; m <= 12; m++) {
        const date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + m + 1, 1));
        if (date > now) break;
        await db.projectMetric.create({ data: { projectId: p.id, metricKey: "users", value: Math.round((d.users * (m + 1)) / 13), recordedAt: date, source: "manual", isPublic: true, isDemo: true } });
      }
    }
  }

  // Ledger: monthly revenue + expenses, plus non-revenue flows to prove the accounting rules.
  const usd = 12100;
  type Row = Parameters<typeof db.financialTransaction.create>[0]["data"];
  const rows: Row[] = [];
  const mk = (r: Partial<Row> & { type: Row["type"]; amount: number; currency: string; occurredAt: Date }): Row => {
    const rate = r.currency === "UZS" ? 1 : usd;
    return {
      ...r,
      amount: String(r.amount),
      exchangeRate: String(rate),
      baseCurrency: BASE,
      amountBase: String(BASE === "UZS" ? r.amount * rate : r.currency === "UZS" ? r.amount / usd : r.amount),
      settledAt: r.settledAt === undefined ? r.occurredAt : r.settledAt,
      createdById: owner.id,
      isDemo: true,
      verificationStatus: rnd() > 0.3 ? "VERIFIED" : "UNVERIFIED",
      collectionMethod: "MANUAL",
    } as Row;
  };
  for (let m = 0; m <= 13; m++) {
    const monthDate = (day: number) => new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + m, day));
    if (monthDate(1) > now) break;
    for (const d of projectDefs) {
      if (d.rev[1] === 0) continue;
      const growth = 0.5 + m / 13;
      const day = between(2, 26);
      if (monthDate(day) > now) continue;
      rows.push(mk({ projectId: projects[d.slug], type: "REVENUE", amount: Math.round(between(d.rev[0], d.rev[1]) * growth), currency: "USD", occurredAt: monthDate(day), revenueSourceId: await rs(d.src), isRecurring: d.src === "subscriptions", recurrenceRule: d.src === "subscriptions" ? "MONTHLY" : null, publicDescription: "Monthly revenue" }));
      rows.push(mk({ projectId: projects[d.slug], type: "EXPENSE", amount: Math.round(between(150, 700) * growth), currency: "USD", occurredAt: monthDate(between(1, 25)), expenseCategoryId: await ec(rnd() > 0.5 ? "hosting" : "ads") }));
    }
    if (monthDate(15) <= now) {
      rows.push(mk({ type: "EXPENSE", amount: between(4_000_000, 9_000_000), currency: "UZS", occurredAt: monthDate(15), expenseCategoryId: await ec("software"), description: "Shared tools (ecosystem level)" }));
      rows.push(mk({ type: "FOUNDER_CONTRIBUTION", amount: 500, currency: "USD", occurredAt: monthDate(10), description: "Founder top-up (not revenue)" }));
      rows.push(mk({ projectId: projects["demo-tasker-bot"], counterpartyProjectId: projects["demo-growth-agency"], type: "TRANSFER", amount: 300, currency: "USD", occurredAt: monthDate(12), description: "Internal transfer (must not inflate revenue)" }));
      rows.push(mk({ type: "DONATION", amount: between(20, 120), currency: "USD", occurredAt: monthDate(20), description: "Supporter donation (not revenue)" }));
    }
  }
  // one pending invoice (accrued revenue, no cash yet)
  rows.push(mk({ projectId: projects["demo-growth-agency"], type: "REVENUE", amount: 2000, currency: "USD", occurredAt: new Date(now.getTime() - 5 * 86_400_000), settledAt: null, paymentStatus: "PENDING", revenueSourceId: await rs("client-services"), description: "Invoice awaiting payment" }));
  for (const r of rows) await db.financialTransaction.create({ data: r });

  // a correction: reverse one revenue row (append-only ledger)
  const toReverse = await db.financialTransaction.findFirstOrThrow({ where: { isDemo: true, type: "REVENUE" }, orderBy: { occurredAt: "asc" } });
  const { id: _i, createdAt: _c, reversesId: _r, externalReference: _e, ...rest } = toReverse;
  await db.financialTransaction.create({ data: { ...rest, reversesId: toReverse.id, description: "REVERSAL: demo correction (duplicate entry)", verificationStatus: "VERIFIED" } });
  await db.auditLog.create({ data: { actorId: owner.id, action: "transaction.reverse", entityType: "financial_transaction", entityId: toReverse.id, after: { reason: "demo correction" } } });

  // a proposal from an "AI agent" (requires human approval)
  await db.financialTransactionProposal.create({
    data: { proposedBy: "ai:reconciler-demo", reason: "Matched bank statement line to Quiz Mini App subscription", payload: { type: "REVENUE", amount: "49.00", currency: "USD", occurredAt: new Date().toISOString(), projectId: projects["demo-quiz-mini-app"], paymentStatus: "PAID", isRecurring: false } },
  });

  // Goals: demo contributions (flagged)
  const g1 = await db.goal.findUniqueOrThrow({ where: { slug: "ai-workstation" } });
  const g2 = await db.goal.findUniqueOrThrow({ where: { slug: "smart-home-workspace" } });
  const savings = await db.financialTransaction.create({ data: mk({ type: "SAVINGS_ALLOCATION", amount: 1500, currency: "USD", occurredAt: new Date(now.getTime() - 40 * 86_400_000), description: "Allocate savings to GOAL 01" }) as never });
  await db.financialAllocation.create({ data: { transactionId: savings.id, goalId: g1.id, purpose: "goal", amount: "1500" } });
  const contribs = [
    { goalId: g1.id, source: "SAVINGS_ALLOCATION", amount: "1500", currency: "USD", rate: "12100", goalAmt: String(1500 * 12100), at: savings.occurredAt, transactionId: savings.id },
    { goalId: g1.id, source: "BUSINESS_REVENUE", amount: "9000000", currency: "UZS", rate: "1", goalAmt: "9000000", at: new Date(now.getTime() - 70 * 86_400_000) },
    { goalId: g1.id, source: "FOUNDER", amount: "500", currency: "USD", rate: "12100", goalAmt: String(500 * 12100), at: new Date(now.getTime() - 20 * 86_400_000) },
    { goalId: g1.id, source: "BUSINESS_REVENUE", amount: "6000000", currency: "UZS", rate: "1", goalAmt: "6000000", at: new Date(now.getTime() - 5 * 86_400_000) },
    { goalId: g2.id, source: "FOUNDER", amount: "2500", currency: "USD", rate: "1", goalAmt: "2500", at: new Date(now.getTime() - 30 * 86_400_000) },
  ] as const;
  for (const c of contribs)
    await db.goalContribution.create({
      data: { goalId: c.goalId, source: c.source, amount: c.amount, currency: c.currency, exchangeRate: c.rate, amountGoalCurrency: c.goalAmt, contributedAt: c.at, transactionId: "transactionId" in c ? c.transactionId : null, isDemo: true, verification: "VERIFIED", note: "DEMO contribution" },
    });
  for (const g of [g1, g2]) {
    const cs = await db.goalContribution.findMany({ where: { goalId: g.id } });
    const p = computeGoalProgress(g.targetAmount.toString(), cs.map((c) => ({ ...c, amountGoalCurrency: c.amountGoalCurrency.toString() })));
    await db.goalProgressHistory.create({ data: { goalId: g.id, currentAmount: p.current.toString(), targetAmount: g.targetAmount, percent: p.percent } });
  }
  await db.goalMilestone.createMany({ data: [
    { goalId: g1.id, title: "25%", targetAmount: "48750000", sortOrder: 1 },
    { goalId: g1.id, title: "50%", targetAmount: "97500000", sortOrder: 2 },
    { goalId: g1.id, title: "100%", targetAmount: "195000000", sortOrder: 3 },
  ] });

  // Media channels + 180 days metrics
  const plat = async (code: "YOUTUBE" | "INSTAGRAM" | "TELEGRAM" | "TIKTOK" | "WEBSITE") => (await db.mediaPlatform.findUniqueOrThrow({ where: { code } })).id;
  const channels = [
    { slug: "demo-yt-tech", name: "[DEMO] Tech YouTube", platform: "YOUTUBE", base: 12000, project: "demo-tech-channel" },
    { slug: "demo-tg-news", name: "[DEMO] Telegram News", platform: "TELEGRAM", base: 25000, project: "demo-tech-channel" },
    { slug: "demo-ig-builders", name: "[DEMO] Instagram Builders", platform: "INSTAGRAM", base: 8000, project: null },
    { slug: "demo-tt-shorts", name: "[DEMO] TikTok Shorts", platform: "TIKTOK", base: 15000, project: null },
  ] as const;
  for (const c of channels) {
    const ch = await db.mediaChannel.create({ data: { slug: c.slug, name: c.name, platformId: await plat(c.platform), projectId: c.project ? projects[c.project] : null, handle: `@${c.slug}`, url: "https://example.com", language: "uz", topic: "Technology & business", acceptsAds: true, isDemo: true } });
    let audience = c.base;
    for (let d = 180; d >= 0; d -= 7) {
      audience += between(50, 400);
      const date = new Date(new Date(now.getTime() - d * 86_400_000).toISOString().slice(0, 10));
      await db.mediaMetric.create({ data: { channelId: ch.id, date, followers: c.platform === "YOUTUBE" ? null : audience, subscribers: c.platform === "YOUTUBE" || c.platform === "TELEGRAM" ? audience : null, views: BigInt(audience * between(3, 8)), averageViews: Math.round(audience * 0.25), engagementRate: (between(20, 80) / 1000).toString(), source: "manual", isDemo: true } });
    }
    for (const [format, title, price] of [["post", "Sponsored post", 150], ["integration", "Native integration", 400]] as const) {
      await db.advertisingInventory.create({ data: { channelId: ch.id, format, title, description: "DEMO ad format", isDemo: true, rates: { create: [{ price: String(price), currency: "USD", isDemo: true }, { price: String(price * 3 * 0.85), currency: "USD", packageName: "3-pack (−15%)", minQuantity: 3, discountPercent: "15", isDemo: true }] } } });
    }
  }

  // Services
  for (const [i, [slug, name, category]] of [["smm", "SMM & content", "marketing"], ["targeting", "Paid ads / targeting", "marketing"], ["telegram-bots", "Telegram bots & Mini Apps", "development"], ["web-dev", "Websites & web apps", "development"]].entries()) {
    await db.service.create({ data: { slug, name, category, summary: "DEMO service description.", sortOrder: i, isDemo: true, packages: { create: [{ name: "Start", price: "300", currency: "USD", features: ["Feature A", "Feature B"], isDemo: true }, { name: "Pro", price: null, currency: null, features: ["Everything in Start", "Feature C"], isDemo: true }] } } });
  }
  const svc = await db.service.findUniqueOrThrow({ where: { slug: "telegram-bots" } });
  for (let i = 1; i <= 4; i++) {
    const client = await db.client.create({ data: { name: `[DEMO] Client ${i}`, company: `Demo LLC ${i}`, email: `client${i}@example.com`, isDemo: true, createdAt: new Date(now.getTime() - i * 40 * 86_400_000) } });
    await db.serviceOrder.create({ data: { clientId: client.id, serviceId: svc.id, projectId: projects["demo-growth-agency"], title: `Bot for client ${i}`, status: i % 2 ? "IN_PROGRESS" : "COMPLETED", amount: "1500", currency: "USD", isDemo: true } });
  }
  for (let i = 1; i <= 10; i++) await db.lead.create({ data: { name: `[DEMO] Lead ${i}`, email: `lead${i}@example.com`, source: i % 3 ? "website_contact" : "advertising", message: "Demo inquiry", status: (["NEW", "CONTACTED", "QUALIFIED", "WON", "LOST"] as const)[i % 5], createdAt: new Date(now.getTime() - i * 25 * 86_400_000) } });

  await db.donationCampaign.create({ data: { slug: "support-ai-workstation", title: "Support GOAL 01 — AI Workstation", description: "DEMO campaign", goalId: g1.id, isDemo: true } });

  const types = ["LAUNCH", "DEVELOPMENT", "MONTHLY_REPORT", "MILESTONE", "LESSON", "UPDATE"] as const;
  for (let i = 0; i < 6; i++)
    await db.article.create({ data: { slug: `demo-update-${i + 1}`, type: types[i], title: `[DEMO] ${types[i].replace("_", " ").toLowerCase()} #${i + 1}`, excerpt: "Placeholder text for the Build in Public journal.", body: "DEMO body text. Replace via Admin → Content.", status: "PUBLISHED", publishedAt: new Date(now.getTime() - i * 9 * 86_400_000), authorId: owner.id, projectId: projects[projectDefs[i].slug], isDemo: true } });
}

async function main() {
  await reference();
  if (withDemo) await demo();
  const r = await recomputeFinancialSummaries();
  console.log(`Seed complete (demo: ${withDemo}). Summaries: ${r.monthly} monthly, ${r.daily} daily rows.`);
  console.log("Founder logins: takhir@builders.club / kebl@builders.club — password = SEED_ADMIN_PASSWORD from .env");
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
