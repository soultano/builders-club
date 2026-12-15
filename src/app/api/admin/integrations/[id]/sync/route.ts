import { requireUser } from "@/lib/auth/guard";
import { assertSameOrigin, handleError, ok } from "@/lib/http/api";
import { runSync } from "@/modules/integrations/sync";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const user = await requireUser("integrations.sync");
    return ok(await runSync((await params).id, "MANUAL", user.id));
  } catch (e) {
    return handleError(e);
  }
}
