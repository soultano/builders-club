import { ok, handleError } from "@/lib/http/api";
import { getPublicProjects } from "@/modules/analytics/public";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return ok(await getPublicProjects());
  } catch (e) {
    return handleError(e);
  }
}
