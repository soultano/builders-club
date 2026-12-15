import { z } from "zod";
import { requireUser } from "@/lib/auth/guard";
import { assertSameOrigin, handleError, ok } from "@/lib/http/api";
import { recomputeFinancialSummaries } from "@/modules/analytics/service";
import { reverseTransaction } from "@/modules/finance/service";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const user = await requireUser("finance.write");
    const { reason } = z.object({ reason: z.string().min(3) }).parse(await req.json());
    const r = await reverseTransaction((await params).id, reason, { id: user.id });
    await recomputeFinancialSummaries();
    return ok(r, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
