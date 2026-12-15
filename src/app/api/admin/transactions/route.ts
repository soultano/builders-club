import { requireUser } from "@/lib/auth/guard";
import { assertSameOrigin, handleError, ok } from "@/lib/http/api";
import { recomputeFinancialSummaries } from "@/modules/analytics/service";
import { listLedger } from "@/modules/finance/queries";
import { createTransaction } from "@/modules/finance/service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireUser("finance.read");
    const sp = Object.fromEntries(new URL(req.url).searchParams.entries());
    const r = await listLedger(sp);
    return ok({ items: r.rows.map(({ createdBy: _c, ...t }) => t), total: r.total, page: r.page, pages: r.pages });
  } catch (e) {
    return handleError(e);
  }
}

/** Create a ledger row (session auth + same-origin). Body = TransactionInput (see finance/schemas.ts). */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser("finance.write");
    const tx = await createTransaction(await req.json(), { id: user.id });
    await recomputeFinancialSummaries();
    return ok(tx, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
