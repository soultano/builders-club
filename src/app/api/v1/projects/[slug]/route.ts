import { fail, ok, handleError } from "@/lib/http/api";
import { getPublicProject } from "@/modules/analytics/public";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const p = await getPublicProject((await params).slug);
    return p ? ok(p) : fail(404, "not_found", "Project not found");
  } catch (e) {
    return handleError(e);
  }
}
