import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveLocale, type LocaleSlugParams } from "@/lib/i18n/page";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import { getLatestUsdRate, getPublicGoalsFlagged } from "@/modules/analytics/public";
import { formatMoney } from "@/lib/currency/convert";
import { Card, PageHeader, Section, Table, Td } from "@/components/ui/primitives";
import { DemoNotice } from "@/components/layout/demo-notice";
import { GoalCard } from "@/components/goals/goal-card";
import { TimeSeriesChart } from "@/components/charts/charts";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleSlugParams): Promise<Metadata> {
  const { slug } = await params;
  const g = (await getPublicGoalsFlagged()).find((x) => x.slug === slug);
  return { title: g?.title ?? "Not found" };
}

export default async function GoalPage({ params }: LocaleSlugParams) {
  const { locale, t } = await resolveLocale(params);
  const { slug } = await params;
  const [goals, usd] = await Promise.all([getPublicGoalsFlagged(), getLatestUsdRate()]);
  const g = goals.find((x) => x.slug === slug);
  if (!g) notFound();
  const m = (v: number) => formatMoney(v, g.currency, locale);
  return (
    <>
      <DemoNotice show={g.isDemo} text={t.common.demoNotice} label={t.common.demo} />
      <PageHeader title={`${g.code ?? ""} ${g.title}`.trim()} intro={g.description ?? undefined} />
      <Section>
        <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
          <GoalCard g={g} locale={locale} t={t} usd={usd} detailed />
          <div className="space-y-6">
            <Card>
              <h2 className="mb-3 font-semibold">{t.common.progressHistory}</h2>
              <TimeSeriesChart data={g.history.map((h) => ({ date: h.at.slice(0, 10), amount: h.amount }))} xKey="date" series={[{ key: "amount", label: t.common.current }]} kind="area" />
            </Card>
            {g.milestones.length > 0 && (
              <Card>
                <h2 className="mb-3 font-semibold">Milestones</h2>
                <ul className="space-y-1 text-sm">
                  {g.milestones.map((ms) => (
                    <li key={ms.title} className="flex justify-between gap-2">
                      <span>{ms.title} · {m(ms.target)}</span>
                      <span className="text-muted">{ms.reachedAt ? ms.reachedAt.slice(0, 10) : g.current >= ms.target ? "✓" : "—"}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            <div>
              <h2 className="mb-3 font-semibold">{t.common.contributions}</h2>
              {g.contributions ? (
                <Table head={["Date", t.common.source, `${g.currency}`, t.common.verified]}>
                  {g.contributions.map((c, i) => (
                    <tr key={i}>
                      <Td>{c.at.slice(0, 10)}</Td>
                      <Td>{t.contributionSources[c.source as keyof Dictionary["contributionSources"]]}</Td>
                      <Td className="tabular-nums">{m(c.amount)}</Td>
                      <Td>{c.verified ? "✓" : "—"}</Td>
                    </tr>
                  ))}
                </Table>
              ) : (
                <p className="text-sm text-muted">{t.common.notDisclosed}</p>
              )}
            </div>
            <Link href={`/${locale}/goals`} className="text-sm hover:underline">← {t.common.back}</Link>
          </div>
        </div>
      </Section>
    </>
  );
}
