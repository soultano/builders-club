import type { Metadata } from "next";
import Link from "next/link";
import { resolveLocale, type LocaleParams, type SearchParams } from "@/lib/i18n/page";
import { parsePeriod } from "@/lib/calculations/finance";
import { getDisclosureSettings, getPublicFinancials } from "@/modules/analytics/public";
import { Card, PageHeader, Section } from "@/components/ui/primitives";
import { DemoNotice } from "@/components/layout/demo-notice";
import { FinancialOverview } from "@/components/financials/financial-overview";
import { PeriodFilter } from "@/components/financials/period-filter";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: t.pages.financials.title };
}

export default async function FinancialsPage({ params, searchParams }: LocaleParams & SearchParams) {
  const { locale, t } = await resolveLocale(params);
  const period = parsePeriod((await searchParams).period, "12m");
  const [fin, s] = await Promise.all([getPublicFinancials(period), getDisclosureSettings()]);
  const policy: [string, string][] = [
    [t.common.revenue, s.revenue], [t.common.expenses, s.expenses], [t.common.netProfit, s.netProfit],
    [t.common.users + " / " + t.common.audience, s.projectMetrics], [t.nav.support, s.donations], [t.common.contributions, s.goalContributions],
  ];
  return (
    <>
      <PageHeader title={t.pages.financials.title} intro={t.pages.financials.intro}>
        <div className="mt-6"><PeriodFilter current={period} basePath={`/${locale}/financials`} t={t} /></div>
      </PageHeader>
      <DemoNotice show={fin.isDemo} text={t.common.demoNotice} label={t.common.demo} />
      <Section>
        <FinancialOverview fin={fin} locale={locale} t={t} />
        <p className="mt-6 text-sm">
          <Link href={`/${locale}/financials/projects?period=${period}`} className="hover:underline">{t.pages.financials.byProject} →</Link>
        </p>
      </Section>
      <Section title="Disclosure policy">
        <Card>
          <p className="mb-4 text-sm text-muted">
            FULL — exact totals, time series and per-project figures. AGGREGATED — period totals only. PRIVATE — not published.
            Figures come from aggregated summaries; client names, contracts, bank details and transaction descriptions are never published.
            Donations, founder contributions, investments and internal transfers are not counted as revenue.
          </p>
          <dl className="grid gap-2 text-sm sm:grid-cols-3">
            {policy.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2 rounded border border-line px-3 py-2">
                <dt className="text-muted">{k}</dt>
                <dd className="font-mono text-xs">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </Section>
    </>
  );
}
