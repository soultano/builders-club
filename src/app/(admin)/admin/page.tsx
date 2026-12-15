import Link from "next/link";
import { AdminPageTitle } from "@/components/admin/page-title";
import { DonutChart, TimeSeriesChart } from "@/components/charts/charts";
import { LedgerTable } from "@/components/financials/ledger-table";
import { Badge, Card, ProgressBar, Stat, Table, Td } from "@/components/ui/primitives";
import { requirePageUser } from "@/lib/auth/guard";
import { formatCompact, formatMoney } from "@/lib/currency/convert";
import { db } from "@/lib/database/client";
import {
  getAdminFinanceExtras, getAudienceOverview, getAudienceSeries, getFinancialSeries, getGoalsProgress, getRevenueByCategory, getRevenueByProject, lastAggregationAt,
} from "@/modules/analytics/service";

export default async function AdminOverview() {
  const user = await requirePageUser("dashboard.view");
  const canFinance = user.permissions.includes("finance.read");
  const [fin, byProject, byCategory, extras, goals, audience, audienceSeries, pendingOrders, failedIntegrations, updated] = await Promise.all([
    canFinance ? getFinancialSeries("12m") : null,
    canFinance ? getRevenueByProject("12m") : [],
    canFinance ? getRevenueByCategory("12m") : [],
    canFinance ? getAdminFinanceExtras() : null,
    getGoalsProgress(),
    getAudienceOverview(),
    getAudienceSeries(180),
    db.serviceOrder.count({ where: { status: { in: ["INQUIRY", "QUOTED", "CONFIRMED"] } } }).then(async (s) => s + (await db.advertisingOrder.count({ where: { status: { in: ["INQUIRY", "QUOTED"] } } }))),
    db.integration.findMany({ where: { status: "ERROR" }, select: { id: true, name: true, lastError: true, lastSyncAt: true } }),
    lastAggregationAt(),
  ]);
  const cur = fin?.currency ?? "UZS";
  const demo = fin?.hasDemoData ?? false;
  return (
    <>
      <AdminPageTitle title="Overview" description={`Last 12 months · amounts in ${cur} · summaries rebuilt ${updated ? updated.slice(0, 16).replace("T", " ") : "never"}. All charts read database-backed aggregates.`} />
      {demo && <p className="mb-4 rounded-card border border-dashed border-demo p-3 text-sm">DEMO data is present. Remove it with <code>npm run db:purge-demo</code> before going live.</p>}
      {fin && extras && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Stat label="Total revenue" value={formatMoney(fin.totals.revenue, cur, "en")} demo={demo} />
          <Stat label="Total expenses" value={formatMoney(fin.totals.expenses, cur, "en")} demo={demo} />
          <Stat label="Net profit" value={formatMoney(fin.totals.netProfit, cur, "en")} demo={demo} />
          <Stat label="MRR" value={formatMoney(extras.mrr, cur, "en")} hint="recurring revenue, last full month" demo={demo} />
          <Stat label="Needs attention" value={`${extras.unverified} / ${extras.pendingProposals}`} hint={<Link className="underline" href="/admin/financials/proposals">unverified rows / pending proposals</Link>} />
        </div>
      )}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {fin && (
          <Card className="lg:col-span-2">
            <h2 className="mb-2 text-sm font-semibold">Revenue, expenses, profit by month</h2>
            <TimeSeriesChart data={fin.series} xKey="period" series={[{ key: "revenue", label: "Revenue" }, { key: "expenses", label: "Expenses" }, { key: "netProfit", label: "Net profit" }]} />
          </Card>
        )}
        {fin && (
          <Card>
            <h2 className="mb-2 text-sm font-semibold">Revenue by category</h2>
            <DonutChart data={byCategory.map((c) => ({ name: c.name, value: c.revenue.toNumber() })).filter((c) => c.value > 0)} />
          </Card>
        )}
        {fin && (
          <Card className="lg:col-span-2">
            <h2 className="mb-2 text-sm font-semibold">Revenue by project (project performance)</h2>
            <TimeSeriesChart kind="bar" data={byProject.map((r) => ({ name: r.project.name.replace("[DEMO] ", ""), revenue: r.revenue.toNumber(), profit: r.netProfit.toNumber() }))} xKey="name" series={[{ key: "revenue", label: "Revenue" }, { key: "profit", label: "Net profit" }]} />
          </Card>
        )}
        <Card>
          <h2 className="mb-2 text-sm font-semibold">Audience growth</h2>
          <div className="text-2xl font-semibold">{formatCompact(audience.total, "en")}</div>
          <div className="text-xs text-muted">+{formatCompact(audience.growth30d, "en")} in ~30 days · {audience.perChannel.length} channels</div>
          <TimeSeriesChart kind="area" height={160} data={audienceSeries} xKey="date" series={[{ key: "audience", label: "Audience" }]} />
        </Card>
        <Card>
          <h2 className="mb-3 text-sm font-semibold">Goal progress</h2>
          <div className="space-y-4">
            {goals.map(({ goal, progress }) => (
              <div key={goal.id}>
                <div className="flex justify-between text-sm"><Link href={`/admin/goals/${goal.id}`} className="font-medium hover:underline">{goal.code} {goal.title}</Link><span className="tabular-nums">{progress.percent}%</span></div>
                <ProgressBar percent={progress.percent} label={goal.title} />
                <div className="mt-1 text-xs text-muted">{formatMoney(progress.current, goal.currency, "en")} / {formatMoney(progress.target, goal.currency, "en")}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="mb-2 text-sm font-semibold">Pending orders</h2>
          <div className="text-3xl font-semibold">{pendingOrders}</div>
          <div className="mt-2 flex gap-3 text-sm"><Link className="underline" href="/admin/orders?f_status=INQUIRY">Service</Link><Link className="underline" href="/admin/advertising-orders?f_status=INQUIRY">Advertising</Link></div>
        </Card>
        <Card>
          <h2 className="mb-2 text-sm font-semibold">Failed integrations</h2>
          {failedIntegrations.length === 0 ? <p className="text-sm text-muted">None.</p> : (
            <ul className="space-y-2 text-sm">{failedIntegrations.map((i) => <li key={i.id}><Link className="underline" href={`/admin/integrations/${i.id}`}>{i.name}</Link> <Badge>error</Badge><div className="truncate text-xs text-muted">{i.lastError}</div></li>)}</ul>
          )}
        </Card>
      </div>
      {extras && (
        <section className="mt-8">
          <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-semibold">Recent transactions</h2><Link className="text-sm underline" href="/admin/financials">Ledger →</Link></div>
          <LedgerTable rows={extras.recent.map((r) => ({ ...r, revenueSource: null, expenseCategory: null, reversedBy: null, createdBy: null }))} />
        </section>
      )}
      <section className="mt-8">
        <h2 className="mb-2 text-lg font-semibold">Channels</h2>
        <Table head={["Channel", "Platform", "Audience", "30d growth", "Avg views", "Source"]}>
          {audience.perChannel.map((c) => (
            <tr key={c.channel.id}><Td>{c.channel.name}</Td><Td>{c.channel.platform.name}</Td><Td>{formatCompact(c.audience, "en")}</Td><Td>+{formatCompact(c.growth, "en")}</Td><Td>{c.averageViews ? formatCompact(c.averageViews, "en") : "—"}</Td><Td className="text-muted">{c.source}</Td></tr>
          ))}
        </Table>
      </section>
    </>
  );
}
