import { assertCronSecret, handleError, ok } from "@/lib/http/api";
import { recomputeFinancialSummaries } from "@/modules/analytics/service";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Scheduled (vercel.json `schedules`) — Bearer CRON_SECRET required. */
export async function GET(req: Request) {
  try {
    assertCronSecret(req);
    return ok(await recomputeFinancialSummaries());
  } catch (e) {
    return handleError(e);
  }
}
