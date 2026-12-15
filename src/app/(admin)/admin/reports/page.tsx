import { ActionForm, ConfirmButton } from "@/components/admin/action-form";
import { AdminPageTitle } from "@/components/admin/page-title";
import { Badge, Card, Table, Td } from "@/components/ui/primitives";
import { requirePageUser } from "@/lib/auth/guard";
import { formatMoney } from "@/lib/currency/convert";
import { db } from "@/lib/database/client";
import { createMonthlyReportAction, publishReportAction } from "./actions";

export default async function ReportsPage() {
  const user = await requirePageUser("reports.read");
  const [summaries, reports] = await Promise.all([
    db.monthlyFinancialSummary.findMany({ where: { projectId: null }, orderBy: { month: "desc" }, take: 24 }),
    db.publicReport.findMany({ orderBy: { periodStart: "desc" } }),
  ]);
  return (
    <>
      <AdminPageTitle title="Reports" description="Monthly consolidated summaries (internal) and public reports. A public report is a frozen snapshot of disclosure-filtered figures that must be explicitly published." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-2 font-semibold">Consolidated monthly summaries (internal)</h2>
          <Table head={["Month", "Revenue", "Expenses", "Net profit", "Cash in", "Cash out", "Donations", "Verified share"]}>
            {summaries.map((s) => (
              <tr key={s.id} className={s.hasDemoData ? "demo-stripe" : undefined}>
                <Td>{s.month.toISOString().slice(0, 7)}{s.hasDemoData && " · demo"}</Td>
                <Td>{formatMoney(s.revenue.toString(), s.baseCurrency, "en")}</Td>
                <Td>{formatMoney(s.expenses.toString(), s.baseCurrency, "en")}</Td>
                <Td>{formatMoney(s.netProfit.toString(), s.baseCurrency, "en")}</Td>
                <Td>{formatMoney(s.cashIn.toString(), s.baseCurrency, "en")}</Td>
                <Td>{formatMoney(s.cashOut.toString(), s.baseCurrency, "en")}</Td>
                <Td>{formatMoney(s.donations.toString(), s.baseCurrency, "en")}</Td>
                <Td>{Math.round(s.verifiedShare.toNumber() * 100)}%</Td>
              </tr>
            ))}
          </Table>
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold">New monthly public report</h2>
          <ActionForm action={createMonthlyReportAction} submitLabel="Create draft">
            <input type="month" name="month" required className="w-full rounded-card border border-line px-3 py-2 text-sm" />
          </ActionForm>
          <h2 className="mb-2 mt-6 font-semibold">Public reports</h2>
          <ul className="space-y-3 text-sm">
            {reports.map((r) => (
              <li key={r.id} className="border-b border-line pb-2">
                <div className="flex items-center justify-between"><span>{r.title}</span><Badge>{r.status}</Badge></div>
                <pre className="mt-1 overflow-x-auto text-[11px] text-muted">{JSON.stringify(r.data)}</pre>
                {r.status === "DRAFT" && user.permissions.includes("reports.publish") && <ConfirmButton action={publishReportAction.bind(null, r.id)} label="Publish" variant="primary" confirmText="Publish this report? It will be visible publicly." />}
              </li>
            ))}
            {reports.length === 0 && <li className="text-muted">No reports yet.</li>}
          </ul>
        </Card>
      </div>
    </>
  );
}
