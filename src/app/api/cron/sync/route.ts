import { assertCronSecret, handleError, ok } from "@/lib/http/api";
import { recomputeFinancialSummaries } from "@/modules/analytics/service";
import { runDueSyncs } from "@/modules/integrations/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Runs due integration syncs (with backoff for failing ones). Bearer CRON_SECRET required. */
export async function GET(req: Request) {
  try {
    assertCronSecret(req);
    const results = await runDueSyncs();
    if (results.some((r) => r.status === "SUCCESS")) await recomputeFinancialSummaries();
    return ok({ ran: results.length, results });
  } catch (e) {
    return handleError(e);
  }
}
