import type { Metadata } from "next";
import { resolveLocale, type LocaleParams } from "@/lib/i18n/page";
import { getLatestUsdRate, getPublicGoalsFlagged } from "@/modules/analytics/public";
import { EmptyState, PageHeader, Section } from "@/components/ui/primitives";
import { DemoNotice } from "@/components/layout/demo-notice";
import { GoalCard } from "@/components/goals/goal-card";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: t.pages.goals.title };
}

export default async function GoalsPage({ params }: LocaleParams) {
  const { locale, t } = await resolveLocale(params);
  const [goals, usd] = await Promise.all([getPublicGoalsFlagged(), getLatestUsdRate()]);
  return (
    <>
      <PageHeader title={t.pages.goals.title} intro={t.pages.goals.intro} />
      <DemoNotice show={goals.some((g) => g.isDemo)} text={t.common.demoNotice} label={t.common.demo} />
      <Section>
        {goals.length ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {goals.map((g) => <GoalCard key={g.slug} g={g} locale={locale} t={t} usd={usd} />)}
          </div>
        ) : (
          <EmptyState>{t.common.noData}</EmptyState>
        )}
      </Section>
    </>
  );
}
