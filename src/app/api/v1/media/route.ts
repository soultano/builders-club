import { ok, handleError } from "@/lib/http/api";
import { getPublicMediaChannels } from "@/modules/analytics/public";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return ok(await getPublicMediaChannels());
  } catch (e) {
    return handleError(e);
  }
}
