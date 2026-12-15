import { requireUser } from "@/lib/auth/guard";
import { handleError } from "@/lib/http/api";
import { listLedger } from "@/modules/finance/queries";
import { audit } from "@/lib/audit";
import { db } from "@/lib/database/client";

const esc = (v: unknown) => {
  const s = v === null || v === undefined ? "" : v instanceof Date ? v.toISOString() : String(v);
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(req: Request) {
  try {
    const user = await requireUser("finance.read");
    const sp = Object.fromEntries(new URL(req.url).searchParams.entries());
    const { rows } = await listLedger(sp, { all: true });
    const head = ["id", "occurred_at", "settled_at", "type", "project", "amount", "currency", "exchange_rate", "amount_base", "base_currency", "payment_status", "verification_status", "reverses_id", "external_provider", "external_reference", "is_recurring", "description", "is_demo"];
    const lines = [head.join(",")];
    for (const t of rows)
      lines.push([t.id, t.occurredAt, t.settledAt, t.type, t.project?.name, t.amount, t.currency, t.exchangeRate, t.amountBase, t.baseCurrency, t.paymentStatus, t.verificationStatus, t.reversesId, t.externalProvider, t.externalReference, t.isRecurring, t.description, t.isDemo].map(esc).join(","));
    await audit(db, { actorId: user.id, action: "ledger.export", entityType: "financial_transaction", after: { rows: rows.length, filters: sp } });
    return new Response(lines.join("\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="ledger-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store" } });
  } catch (e) {
    return handleError(e);
  }
}
