import { ok, handleError } from "@/lib/http/api";
import { getPublicGoals } from "@/modules/analytics/public";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return ok(await getPublicGoals());
  } catch (e) {
    return handleError(e);
  }
}
