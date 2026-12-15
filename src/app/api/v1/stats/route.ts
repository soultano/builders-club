import { ok, handleError } from "@/lib/http/api";
import { parsePeriod } from "@/lib/calculations/finance";
import { getPublicFinancials, getPublicGoals, getPublicOverview } from "@/modules/analytics/public";

export const dynamic = "force-dynamic";

/** PUBLIC consolidated dashboard statistics — disclosure-filtered, aggregates only. */
export async function GET(req: Request) {
  try {
    const period = parsePeriod(new URL(req.url).searchParams.get("period"), "12m");
    const [overview, financials, goals] = await Promise.all([getPublicOverview(), getPublicFinancials(period), getPublicGoals()]);
    return ok({ overview, financials, goals: goals.map(({ contributions: _c, history: _h, ...g }) => g) }, { headers: { "cache-control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch (e) {
    return handleError(e);
  }
}
