import Link from "next/link";
import { AdminPageTitle } from "@/components/admin/page-title";
import { TimeSeriesChart } from "@/components/charts/charts";
import { buttonClass, Card, Table, Td } from "@/components/ui/primitives";
import { requirePageUser } from "@/lib/auth/guard";
import { parsePeriod, PERIODS } from "@/lib/calculations/finance";
import { formatCompact, formatMoney } from "@/lib/currency/convert";
import { getAdvertisingPerformance, getAudienceSeries, getCustomerAcquisition, getFinancialSeries, getProductPerformance } from "@/modules/analytics/service";

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  await requirePageUser("analytics.read");
  const period = parsePeriod((await searchParams).period, "12m");
  const [fin, audience, acquisition, ads, products] = await Promise.all([getFinancialSeries(period), getAudienceSeries(365), getCustomerAcquisition(12), getAdvertisingPerformance(), getProductPerformance(period)]);
  return (
    <>
      <AdminPageTitle title="Analytics" description="Every chart is produced by src/modules/analytics/service.ts — the same functions used by public dashboards and the /api/v1/stats endpoint." />
      <div className="mb-4 flex flex-wrap gap-2">{PERIODS.map((p) => <Link key={p} href={`?period=${p}`} className={buttonClass(p === period ? "primary" : "secondary")}>{p}</Link>)}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><h2 className="mb-2 text-sm font-semibold">Profit by {fin.granularity}</h2><TimeSeriesChart kind="bar" data={fin.series} xKey="period" series={[{ key: "netProfit", label: "Net profit" }]} /></Card>
        <Card><h2 className="mb-2 text-sm font-semibold">Cash flow by {fin.granularity}</h2><TimeSeriesChart data={fin.series} xKey="period" series={[{ key: "cashIn", label: "Cash in" }, { key: "cashOut", label: "Cash out" }]} /></Card>
        <Card><h2 className="mb-2 text-sm font-semibold">Audience growth (all channels)</h2><TimeSeriesChart kind="area" data={audience} xKey="date" series={[{ key: "audience", label: "Audience" }]} /></Card>
        <Card><h2 className="mb-2 text-sm font-semibold">Customer acquisition</h2><TimeSeriesChart kind="bar" data={acquisition} xKey="month" series={[{ key: "leads", label: "Leads" }, { key: "won", label: "Won" }, { key: "clients", label: "New clients" }]} /></Card>
      </div>
      <h2 className="mb-2 mt-8 text-lg font-semibold">Product performance ({period})</h2>
      <Table head={["Project", "Revenue", "Expenses", "Net profit", "Users (latest)"]}>
        {products.map((p) => <tr key={p.project.id}><Td>{p.project.name}</Td><Td>{formatMoney(p.revenue, fin.currency, "en")}</Td><Td>{formatMoney(p.expenses, fin.currency, "en")}</Td><Td>{formatMoney(p.netProfit, fin.currency, "en")}</Td><Td>{p.users !== null ? formatCompact(p.users, "en") : "—"}</Td></tr>)}
      </Table>
      <h2 className="mb-2 mt-8 text-lg font-semibold">Advertising performance</h2>
      <Table head={["Order status", "Orders", "Quoted total"]}>
        {ads.length === 0 && <tr><Td className="text-muted">No advertising orders yet.</Td></tr>}
        {ads.map((a) => <tr key={a.status}><Td>{a.status}</Td><Td>{a.count}</Td><Td>{a.quotedTotal.toFixed(2)}</Td></tr>)}
      </Table>
    </>
  );
}
