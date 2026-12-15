import { ok, handleError } from "@/lib/http/api";
import { parsePeriod } from "@/lib/calculations/finance";
import { getPublicFinancials } from "@/modules/analytics/public";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    return ok(await getPublicFinancials(parsePeriod(new URL(req.url).searchParams.get("period"), "12m")));
  } catch (e) {
    return handleError(e);
  }
}
