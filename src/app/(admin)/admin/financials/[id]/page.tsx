import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, ConfirmButton } from "@/components/admin/action-form";
import { AdminPageTitle } from "@/components/admin/page-title";
import { TransactionFields } from "@/components/financials/transaction-fields";
import { Badge, Card } from "@/components/ui/primitives";
import { requirePageUser } from "@/lib/auth/guard";
import { formatMoney } from "@/lib/currency/convert";
import { db } from "@/lib/database/client";
import { ledgerFormOptions } from "@/modules/finance/queries";
import { correctAction, reverseAction, verifyAction } from "../actions";

export default async function TransactionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const user = await requirePageUser("finance.read");
  const { id } = await params;
  const sp = await searchParams;
  const t = await db.financialTransaction.findUnique({
    where: { id },
    include: { project: true, revenueSource: true, expenseCategory: true, financialCategory: true, createdBy: true, verifiedBy: true, reverses: true, reversedBy: true, goalContribution: true, allocations: true },
  });
  if (!t) notFound();
  const history = await db.auditLog.findMany({ where: { entityType: "financial_transaction", entityId: id }, orderBy: { createdAt: "desc" }, include: { actor: { select: { name: true } } } });
  const options = await ledgerFormOptions();
  const can = (p: string) => user.permissions.includes(p as never);
  const locked = !!t.reversedBy || !!t.reversesId;
  const rows: [string, React.ReactNode][] = [
    ["Type", <Badge key="t">{t.type}</Badge>],
    ["Project", t.project?.name ?? "ecosystem level"],
    ["Original amount", formatMoney(t.amount.toString(), t.currency, "en")],
    ["Exchange rate used", `1 ${t.currency} = ${t.exchangeRate.toString()} ${t.baseCurrency}`],
    ["Amount in base", formatMoney(t.amountBase.toString(), t.baseCurrency, "en")],
    ["Accounting date", t.occurredAt.toISOString().slice(0, 10)],
    ["Cash settled", t.settledAt?.toISOString().slice(0, 10) ?? "not settled"],
    ["Payment status", t.paymentStatus],
    ["Verification", `${t.verificationStatus}${t.verifiedBy ? ` by ${t.verifiedBy.name} at ${t.verifiedAt?.toISOString().slice(0, 16)}` : ""}`],
    ["Collection", t.collectionMethod],
    ["Revenue source / expense category", t.revenueSource?.name ?? t.expenseCategory?.name ?? "—"],
    ["External", t.externalProvider ? `${t.externalProvider}: ${t.externalReference}` : "—"],
    ["Recurring", t.isRecurring ? t.recurrenceRule ?? "yes" : "no"],
    ["Created by", `${t.createdBy?.name ?? "system"} at ${t.createdAt.toISOString().slice(0, 16)}`],
    ["Private description", t.description ?? "—"],
    ["Public description", t.publicDescription ?? "—"],
    ["Demo", t.isDemo ? "yes (DEMO data)" : "no"],
  ];
  return (
    <>
      <AdminPageTitle title={`Transaction ${t.id.slice(-8)}`} actions={<Link href="/admin/financials" className="text-sm underline">← Ledger</Link>} />
      {Object.keys(sp).length > 0 && <p className="mb-4 rounded-card border border-line bg-surface p-3 text-sm">{sp.created ? "Recorded." : sp.reversed ? "Reversal recorded." : sp.corrected ? "Correction recorded: old row reversed, this is the replacement." : ""}</p>}
      {t.reversesId && <p className="mb-4 rounded-card border border-fg p-3 text-sm">This row REVERSES <Link className="underline" href={`/admin/financials/${t.reversesId}`}>{t.reversesId}</Link>. Its effect is negated in all calculations.</p>}
      {t.reversedBy && <p className="mb-4 rounded-card border border-fg p-3 text-sm">This row was reversed by <Link className="underline" href={`/admin/financials/${t.reversedBy.id}`}>{t.reversedBy.id}</Link>. Net effect is zero.</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <dl className="grid grid-cols-[minmax(0,12rem)_1fr] gap-x-4 gap-y-2 text-sm">
            {rows.map(([k, v]) => <><dt key={`${k}-k`} className="text-muted">{k}</dt><dd key={`${k}-v`}>{v}</dd></>)}
          </dl>
          {can("finance.verify") && !t.reversesId && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
              <ConfirmButton action={verifyAction.bind(null, t.id, "VERIFIED")} label="Mark verified" confirmText="Mark this transaction as VERIFIED?" variant="primary" />
              <ConfirmButton action={verifyAction.bind(null, t.id, "REJECTED")} label="Reject" confirmText="Reject this transaction? It will be excluded from all totals." />
              <ConfirmButton action={verifyAction.bind(null, t.id, "UNVERIFIED")} label="Reset to unverified" confirmText="Reset verification?" variant="secondary" />
            </div>
          )}
        </Card>
        <Card>
          <h2 className="text-sm font-semibold">Audit trail</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {history.map((h) => <li key={h.id} className="py-2">{h.createdAt.toISOString().slice(0, 16).replace("T", " ")} · {h.action} · {h.actor?.name ?? h.actorType}</li>)}
          </ul>
        </Card>
      </div>
      {can("finance.write") && !locked && (
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <Card>
            <h2 className="font-semibold">Reverse</h2>
            <p className="mb-3 text-sm text-muted">Adds an equal reversal row. The original is never edited or deleted.</p>
            <ActionForm action={reverseAction.bind(null, t.id)} submitLabel="Reverse transaction" confirmText="Create a reversal for this transaction?">
              <input name="reason" required minLength={3} placeholder="Reason (required)" className="w-full rounded-card border border-line px-3 py-2 text-sm" />
            </ActionForm>
          </Card>
          <Card className="lg:col-span-2">
            <h2 className="font-semibold">Correct</h2>
            <p className="mb-3 text-sm text-muted">Reverses this row and records a corrected replacement — both audited.</p>
            <ActionForm action={correctAction.bind(null, t.id)} submitLabel="Record correction" confirmText="Reverse this transaction and record the corrected version?">
              <input name="reason" required minLength={3} placeholder="Reason for correction (required)" className="w-full max-w-3xl rounded-card border border-line px-3 py-2 text-sm" />
              <TransactionFields options={options} defaults={{ ...t, amount: t.amount.toString() }} />
            </ActionForm>
          </Card>
        </div>
      )}
    </>
  );
}
