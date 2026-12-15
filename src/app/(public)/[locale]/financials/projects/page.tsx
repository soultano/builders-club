import type { Metadata } from "next";
import Link from "next/link";
import { resolveLocale, type LocaleParams, type SearchParams } from "@/lib/i18n/page";
import { parsePeriod } from "@/lib/calculations/finance";
import { getPublicFinancials } from "@/modules/analytics/public";
import { formatMoney } from "@/lib/currency/convert";
import { EmptyState, PageHeader, Section, Table, Td } from "@/components/ui/primitives";
import { DemoNotice } from "@/components/layout/demo-notice";
import { PeriodFilter } from "@/components/financials/period-filter";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: t.pages.financials.byProject };
}

export default async function FinancialProjectsPage({ params, searchParams }: LocaleParams & SearchParams) {
  const { locale, t } = await resolveLocale(params);
  const period = parsePeriod((await searchParams).period, "12m");
  const fin = await getPublicFinancials(period);
  const b = fin.breakdown;
  const m = (v: number) => formatMoney(v, fin.currency, locale);
  return (
    <>
      <PageHeader title={t.pages.financials.byProject} intro={t.pages.financials.intro}>
        <div className="mt-6"><PeriodFilter current={period} basePath={`/${locale}/financials/projects`} t={t} /></div>
      </PageHeader>
      <DemoNotice show={fin.isDemo} text={t.common.demoNotice} label={t.common.demo} />
      <Section title={t.nav.projects}>
        {b && b.projects.length ? (
          <Table head={["#", t.nav.projects, `${t.common.revenue} (${fin.currency})`]}>
            {b.projects.map((p, i) => (
              <tr key={p.slug}>
                <Td>{i + 1}</Td>
                <Td><Link href={`/${locale}/projects/${p.slug}`} className="hover:underline">{p.name}</Link></Td>
                <Td className="tabular-nums">{m(p.value)}</Td>
              </tr>
            ))}
          </Table>
        ) : (
          <EmptyState>{t.common.notDisclosed}</EmptyState>
        )}
      </Section>
      <Section title={t.common.category}>
        {b ? (
          <Table head={[t.common.category, `${t.common.revenue} (${fin.currency})`]}>
            {b.categories.map((c) => (
              <tr key={c.slug}><Td>{c.name}</Td><Td className="tabular-nums">{m(c.value)}</Td></tr>
            ))}
            <tr><Td className="text-muted">{t.home.undisclosed}</Td><Td className="tabular-nums">{m(b.undisclosed)}</Td></tr>
          </Table>
        ) : (
          <EmptyState>{t.common.notDisclosed}</EmptyState>
        )}
      </Section>
    </>
  );
}
