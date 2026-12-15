import Link from "next/link";
import { ConfirmButton } from "@/components/admin/action-form";
import { AdminPageTitle } from "@/components/admin/page-title";
import { TimeSeriesChart, DonutChart } from "@/components/charts/charts";
import { LedgerTable } from "@/components/financials/ledger-table";
import { buttonClass, Card, Stat } from "@/components/ui/primitives";
import { requirePageUser } from "@/lib/auth/guard";
import { parsePeriod, PERIODS } from "@/lib/calculations/finance";
import { formatMoney } from "@/lib/currency/convert";
import { getFinancialSeries, getRevenueByCategory, getRevenueByProject, lastAggregationAt } from "@/modules/analytics/service";
import { ledgerFormOptions, listLedger, type LedgerFilters } from "@/modules/finance/queries";
import { TRANSACTION_TYPES } from "@/modules/finance/schemas";
import { recomputeAction } from "@/app/(admin)/admin/financials/actions";

const sel = "rounded-card border border-line bg-bg px-2 py-1.5 text-sm";

export async function LedgerPage({ title, presetType, sp }: { title: string; presetType?: "REVENUE" | "EXPENSE"; sp: LedgerFilters & { period?: string } }) {
  const user = await requirePageUser("finance.read");
  const filters = { ...sp, type: presetType ?? sp.type };
  const period = parsePeriod(sp.period, "12m");
  const [ledger, opts, fin, byProject, byCategory, updated] = await Promise.all([
    listLedger(filters),
    ledgerFormOptions(),
    getFinancialSeries(period),
    getRevenueByProject(period),
    getRevenueByCategory(period),
    lastAggregationAt(),
  ]);
  const cur = fin.currency;
  const qs = (o: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ ...sp, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  const metric = presetType === "EXPENSE" ? "expenses" : "revenue";
  const canWrite = user.permissions.includes("finance.write");

  return (
    <>
      <AdminPageTitle
        title={title}
        description={`Consolidated figures in ${cur}. Summaries last rebuilt: ${updated ? updated.slice(0, 16).replace("T", " ") : "never"}. Transfers, savings allocations, donations, founder contributions and investments never count as revenue.`}
        actions={
          <>
            <Link href="/admin/financials/proposals" className={buttonClass("secondary")}>Proposals</Link>
            {canWrite && <ConfirmButton action={recomputeAction} label="Rebuild summaries" confirmText="Rebuild all financial summaries from the ledger now?" variant="secondary" />}
            {canWrite && <Link href="/admin/financials/new" className={buttonClass("primary")}>Record transaction</Link>}
          </>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        {PERIODS.map((p) => <Link key={p} href={qs({ period: p })} className={buttonClass(p === period ? "primary" : "secondary")}>{p}</Link>)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Revenue" value={formatMoney(fin.totals.revenue, cur, "en")} demo={fin.hasDemoData} />
        <Stat label="Expenses" value={formatMoney(fin.totals.expenses, cur, "en")} demo={fin.hasDemoData} />
        <Stat label="Net profit (accrual)" value={formatMoney(fin.totals.netProfit, cur, "en")} demo={fin.hasDemoData} />
        <Stat label="Net cash flow" value={formatMoney(fin.totals.netCashFlow, cur, "en")} hint="cash in − cash out (settled only)" demo={fin.hasDemoData} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-2 text-sm font-semibold">{presetType === "EXPENSE" ? "Expenses" : presetType === "REVENUE" ? "Revenue" : "Revenue vs expenses"} by {fin.granularity}</h2>
          <TimeSeriesChart data={fin.series} xKey="period" kind="bar" series={presetType ? [{ key: metric, label: metric }] : [{ key: "revenue", label: "Revenue" }, { key: "expenses", label: "Expenses" }, { key: "netProfit", label: "Net profit" }]} />
        </Card>
        <Card>
          <h2 className="mb-2 text-sm font-semibold">{presetType === "EXPENSE" ? "Expenses" : "Revenue"} by category</h2>
          <DonutChart data={byCategory.map((c) => ({ name: c.name, value: (presetType === "EXPENSE" ? c.expenses : c.revenue).toNumber() })).filter((x) => x.value > 0)} />
        </Card>
      </div>
      <Card className="mt-4">
        <h2 className="mb-2 text-sm font-semibold">By project</h2>
        <div className="grid gap-1 text-sm">
          {byProject.map((r) => (
            <div key={r.project.id} className="grid grid-cols-4 gap-2 border-b border-line py-1 last:border-0">
              <span>{r.project.name}</span>
              <span className="tabular-nums">{formatMoney(r.revenue, cur, "en")}</span>
              <span className="tabular-nums text-muted">−{formatMoney(r.expenses, cur, "en")}</span>
              <span className="tabular-nums font-medium">{formatMoney(r.netProfit, cur, "en")}</span>
            </div>
          ))}
        </div>
      </Card>

      <h2 className="mb-2 mt-8 text-lg font-semibold">Ledger</h2>
      <form method="get" className="mb-3 flex flex-wrap items-end gap-2">
        <input name="q" placeholder="Search description / reference" defaultValue={sp.q} className={`${sel} w-64`} />
        {!presetType && <select name="type" defaultValue={sp.type ?? ""} className={sel}><option value="">Type: all</option>{TRANSACTION_TYPES.map((t) => <option key={t}>{t}</option>)}</select>}
        <select name="projectId" defaultValue={sp.projectId ?? ""} className={sel}><option value="">Project: all</option><option value="none">Ecosystem level</option>{opts.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select name="verification" defaultValue={sp.verification ?? ""} className={sel}><option value="">Verification: all</option>{["UNVERIFIED", "VERIFIED", "REJECTED"].map((t) => <option key={t}>{t}</option>)}</select>
        <select name="payment" defaultValue={sp.payment ?? ""} className={sel}><option value="">Payment: all</option>{["PAID", "PENDING", "FAILED", "REFUNDED", "CANCELLED"].map((t) => <option key={t}>{t}</option>)}</select>
        <input type="date" name="from" defaultValue={sp.from} className={sel} aria-label="From" />
        <input type="date" name="to" defaultValue={sp.to} className={sel} aria-label="To" />
        <select name="sort" defaultValue={sp.sort ?? "occurredAt"} className={sel}><option value="occurredAt">Sort: date</option><option value="amountBase">Sort: amount</option><option value="createdAt">Sort: created</option></select>
        <select name="dir" defaultValue={sp.dir ?? "desc"} className={sel}><option value="desc">↓</option><option value="asc">↑</option></select>
        <input type="hidden" name="period" value={period} />
        <button className={buttonClass("secondary")}>Apply</button>
        <a className={buttonClass("secondary")} href={`/api/admin/ledger/export${qs({})}`}>Export CSV</a>
      </form>
      <LedgerTable rows={ledger.rows} />
      <div className="mt-3 flex items-center justify-between text-sm text-muted">
        <span>{ledger.total} transactions · page {ledger.page}/{ledger.pages}</span>
        <div className="flex gap-2">
          {ledger.page > 1 && <Link className={buttonClass("secondary")} href={qs({ page: String(ledger.page - 1) })}>← Prev</Link>}
          {ledger.page < ledger.pages && <Link className={buttonClass("secondary")} href={qs({ page: String(ledger.page + 1) })}>Next →</Link>}
        </div>
      </div>
    </>
  );
}
