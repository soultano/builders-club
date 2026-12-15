import { requireUser } from "@/lib/auth/guard";
import { ok, handleError } from "@/lib/http/api";
import { parsePeriod } from "@/lib/calculations/finance";
import { BASE_CURRENCY } from "@/modules/finance/service";
import {
  getAdminFinanceExtras, getAudienceOverview, getFinancialSeries, getGoalsProgress, getRevenueByCategory, getRevenueByProject, lastAggregationAt, provenance,
} from "@/modules/analytics/service";

export const dynamic = "force-dynamic";

/** INTERNAL consolidated statistics with provenance for every metric. */
export async function GET(req: Request) {
  try {
    await requireUser("finance.read");
    const period = parsePeriod(new URL(req.url).searchParams.get("period"), "12m");
    const [fin, byProject, byCategory, extras, goals, audience, updated] = await Promise.all([
      getFinancialSeries(period), getRevenueByProject(period), getRevenueByCategory(period), getAdminFinanceExtras(), getGoalsProgress(), getAudienceOverview(), lastAggregationAt(),
    ]);
    const finProv = provenance({ source: "monthly/daily_financial_summaries ← financial_transactions", period, currency: BASE_CURRENCY, lastUpdated: updated, collection: "derived", isDemo: fin.hasDemoData });
    return ok({
      period,
      metrics: {
        totalRevenue: { value: fin.totals.revenue.toFixed(2), provenance: finProv },
        totalExpenses: { value: fin.totals.expenses.toFixed(2), provenance: finProv },
        netProfit: { value: fin.totals.netProfit.toFixed(2), provenance: finProv },
        netCashFlow: { value: fin.totals.netCashFlow.toFixed(2), provenance: finProv },
        mrr: { value: extras.mrr.toFixed(2), provenance: provenance({ source: "financial_transactions (is_recurring, last full month)", period: "last_month", currency: BASE_CURRENCY }) },
        totalAudience: { value: String(audience.total), provenance: provenance({ source: "media_metrics (latest per channel)", period: "latest", lastUpdated: audience.lastUpdated?.toISOString() ?? null, collection: "mixed" }) },
      },
      series: fin.series,
      revenueByProject: byProject.map((r) => ({ project: r.project.name, slug: r.project.slug, revenue: r.revenue.toFixed(2), expenses: r.expenses.toFixed(2), netProfit: r.netProfit.toFixed(2) })),
      revenueByCategory: byCategory.map((c) => ({ category: c.name, revenue: c.revenue.toFixed(2) })),
      goals: goals.map(({ goal, progress }) => ({ slug: goal.slug, currency: goal.currency, target: progress.target.toFixed(2), current: progress.current.toFixed(2), percent: progress.percent })),
      attention: { unverifiedTransactions: extras.unverified, pendingProposals: extras.pendingProposals },
    });
  } catch (e) {
    return handleError(e);
  }
}
