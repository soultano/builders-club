import Link from "next/link";
import type { getPublicFinancials } from "@/modules/analytics/public";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import { formatMoney } from "@/lib/currency/convert";
import { DonutChart, TimeSeriesChart } from "@/components/charts/charts";
import { Card, DemoBadge, Stat } from "@/components/ui/primitives";

type Fin = Awaited<ReturnType<typeof getPublicFinancials>>;

/** Public financial dashboard body. Renders ONLY what the public layer returned. */
export function FinancialOverview({ fin, locale, t }: { fin: Fin; locale: string; t: Dictionary }) {
  const money = (v: number | null) => (v === null ? t.common.notDisclosed : formatMoney(v, fin.currency, locale));
  const footnote = (
    <>
      {t.common.source}: {fin.source}
      <br />
      {t.common.lastUpdated}: {fin.lastUpdated ? fin.lastUpdated.slice(0, 16).replace("T", " ") : "—"} · {fin.currency}
    </>
  );
  const revSeries = fin.series.filter((p) => p.revenue !== null).map((p) => ({ period: p.period, revenue: p.revenue }));
  const expSeries = fin.series.filter((p) => p.expenses !== null).map((p) => ({ period: p.period, expenses: p.expenses }));
  const profitSeries = fin.series.filter((p) => p.netProfit !== null).map((p) => ({ period: p.period, netProfit: p.netProfit }));
  const donut = fin.breakdown
    ? [...fin.breakdown.categories.map((c) => ({ name: c.name, value: c.value })), ...(fin.breakdown.undisclosed > 0 ? [{ name: t.home.undisclosed, value: fin.breakdown.undisclosed }] : [])]
    : [];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={t.common.revenue} value={money(fin.revenue.value)} demo={fin.isDemo && fin.revenue.visible} footnote={footnote} />
        <Stat label={t.common.expenses} value={money(fin.expenses.value)} demo={fin.isDemo && fin.expenses.visible} footnote={footnote} />
        <Stat label={t.common.netProfit} value={money(fin.netProfit.value)} demo={fin.isDemo && fin.netProfit.visible} footnote={footnote} />
        <Stat label={t.nav.support} value={money(fin.donations.value)} demo={fin.isDemo && fin.donations.visible} hint={t.pages.support.donationNote} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title={t.home.revenueOverTime} demo={fin.isDemo} empty={!revSeries.length} t={t}>
          <TimeSeriesChart data={revSeries} xKey="period" series={[{ key: "revenue", label: t.common.revenue }]} kind="area" />
        </ChartCard>
        <ChartCard title={t.home.expensesOverTime} demo={fin.isDemo} empty={!expSeries.length} t={t}>
          <TimeSeriesChart data={expSeries} xKey="period" series={[{ key: "expenses", label: t.common.expenses }]} kind="bar" />
        </ChartCard>
        <ChartCard title={t.common.netProfit} demo={fin.isDemo} empty={!profitSeries.length} t={t}>
          <TimeSeriesChart data={profitSeries} xKey="period" series={[{ key: "netProfit", label: t.common.netProfit }]} />
        </ChartCard>
        <ChartCard title={t.home.revenueByCategory} demo={fin.isDemo} empty={!donut.length} t={t}>
          <DonutChart data={donut} />
        </ChartCard>
      </div>
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">{t.home.topProjects}</h3>
          {fin.isDemo && <DemoBadge label={t.common.demo} />}
        </div>
        {fin.breakdown && fin.breakdown.projects.length ? (
          <ol className="divide-y divide-line text-sm">
            {fin.breakdown.projects.slice(0, 5).map((p, i) => (
              <li key={p.slug} className="flex items-center justify-between gap-2 py-2">
                <Link href={`/${locale}/projects/${p.slug}`} className="hover:underline">
                  {i + 1}. {p.name}
                </Link>
                <span className="tabular-nums">{formatMoney(p.value, fin.currency, locale)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted">{t.common.notDisclosed}</p>
        )}
      </Card>
    </div>
  );
}

function ChartCard({ title, demo, empty, t, children }: { title: string; demo: boolean; empty: boolean; t: Dictionary; children: React.ReactNode }) {
  return (
    <Card demo={demo && !empty}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">{title}</h3>
        {demo && !empty && <DemoBadge label={t.common.demo} />}
      </div>
      {empty ? <p className="flex h-[260px] items-center justify-center text-sm text-muted">{t.common.notDisclosed}</p> : children}
    </Card>
  );
}
