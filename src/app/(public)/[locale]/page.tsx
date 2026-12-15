import Link from "next/link";
import { Boxes, FlaskConical, GraduationCap, Megaphone, Send, Tv } from "lucide-react";
import { resolveLocale, type LocaleParams, type SearchParams } from "@/lib/i18n/page";
import { parsePeriod } from "@/lib/calculations/finance";
import {
  getLatestUsdRate, getPublicAdTeaser, getPublicArticles, getPublicFinancials, getPublicGoalsFlagged, getPublicOverview, getPublicProjects,
} from "@/modules/analytics/public";
import { formatCompact, formatMoney } from "@/lib/currency/convert";
import { ButtonLink, Card, Container, DemoBadge, Placeholder, Section } from "@/components/ui/primitives";
import { DemoNotice } from "@/components/layout/demo-notice";
import { OverviewCards } from "@/components/dashboard/overview-cards";
import { ProjectGrid } from "@/components/projects/project-card";
import { FinancialOverview } from "@/components/financials/financial-overview";
import { PeriodFilter } from "@/components/financials/period-filter";
import { GoalCard } from "@/components/goals/goal-card";
import { ArticleList } from "@/components/public/article-list";

export const dynamic = "force-dynamic";

export default async function HomePage({ params, searchParams }: LocaleParams & SearchParams) {
  const { locale, t } = await resolveLocale(params);
  const period = parsePeriod((await searchParams).period, "12m");
  const [overview, featured, fin, goals, articles, ads, usd] = await Promise.all([
    getPublicOverview(),
    getPublicProjects({ featured: true, take: 6 }),
    getPublicFinancials(period),
    getPublicGoalsFlagged(),
    getPublicArticles({ take: 3 }),
    getPublicAdTeaser(4),
    getLatestUsdRate(),
  ]);
  const anyDemo = overview.isDemoData || fin.isDemo || featured.some((p) => p.isDemo) || goals.some((g) => g.isDemo) || articles.some((a) => a.isDemo);
  const ecosystem = [
    { key: "digitalProducts", icon: Boxes, href: "/products" },
    { key: "telegram", icon: Send, href: "/projects" },
    { key: "media", icon: Tv, href: "/media" },
    { key: "agency", icon: Megaphone, href: "/services" },
    { key: "education", icon: GraduationCap, href: "/education" },
    { key: "experiments", icon: FlaskConical, href: "/projects" },
  ] as const;

  return (
    <>
      <DemoNotice show={anyDemo} text={t.common.demoNotice} label={t.common.demo} />

      {/* 2. Hero */}
      <section className="py-16 sm:py-24">
        <Container className="grid items-center gap-10 lg:grid-cols-[3fr_2fr]">
          <div>
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">{t.home.heroTitle}</h1>
            <p className="mt-6 max-w-2xl text-lg text-muted">{t.home.heroSubtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href={`/${locale}/projects`}>{t.home.ctaExplore}</ButtonLink>
              <ButtonLink href={`/${locale}/contact`} variant="secondary">
                {t.home.ctaWork}
              </ButtonLink>
            </div>
          </div>
          <Placeholder label="hero visual — to be designed" className="aspect-[4/3] w-full" />
        </Container>
      </section>

      {/* 3. Live ecosystem overview */}
      <Section id="overview" title={t.home.overviewTitle}>
        <OverviewCards cards={overview.cards} isDemo={overview.isDemoData} locale={locale} t={t} />
      </Section>

      {/* 4. Our ecosystem */}
      <Section id="ecosystem" title={t.home.ecosystemTitle}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ecosystem.map(({ key, icon: Icon, href }) => (
            <Link key={key} href={`/${locale}${href}`} className="group">
              <Card className="flex h-full items-center gap-4 group-hover:bg-surface">
                <Icon size={28} aria-hidden />
                <span className="font-medium">{t.home.ecosystem[key]}</span>
              </Card>
            </Link>
          ))}
        </div>
      </Section>

      {/* 5. Featured projects */}
      <Section id="featured" title={t.home.featuredTitle} action={<ButtonLink href={`/${locale}/projects`} variant="secondary">{t.nav.projects} →</ButtonLink>}>
        <ProjectGrid projects={featured} locale={locale} t={t} currency={fin.currency} />
      </Section>

      {/* 6. Financial overview */}
      <Section id="financials" title={t.home.financialTitle} action={<PeriodFilter current={period} basePath={`/${locale}`} t={t} anchor="financials" />}>
        <FinancialOverview fin={fin} locale={locale} t={t} />
        <p className="mt-4 text-sm">
          <Link href={`/${locale}/financials`} className="underline-offset-4 hover:underline">{t.pages.financials.title} →</Link>
        </p>
      </Section>

      {/* 7. Public goals */}
      <Section id="goals" title={t.home.goalsTitle}>
        <div className="grid gap-4 lg:grid-cols-3">
          {goals.map((g) => (
            <GoalCard key={g.slug} g={g} locale={locale} t={t} usd={usd} />
          ))}
        </div>
      </Section>

      {/* 8. Build in public */}
      <Section id="build" title={t.home.buildTitle} action={<ButtonLink href={`/${locale}/build-in-public`} variant="secondary">{t.common.readMore} →</ButtonLink>}>
        <ArticleList articles={articles} locale={locale} t={t} />
      </Section>

      {/* 9. Advertising & partnership */}
      <Section id="advertising" title={t.home.adsTitle} intro={t.home.adsText}>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {ads.map((a) => (
            <Card key={a.id} demo={a.isDemo} className="flex flex-col gap-1 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs uppercase text-muted">{a.platform}</span>
                {a.isDemo && <DemoBadge label={t.common.demo} />}
              </div>
              <span className="font-medium">{a.title}</span>
              <span className="text-muted">{a.channel}</span>
              <span className="text-xs text-muted">{t.common.audience}: {a.audience !== null ? formatCompact(a.audience, locale) : t.common.notDisclosed}</span>
              <span className="mt-2 font-semibold">{a.price !== null && a.currency ? formatMoney(a.price, a.currency, locale) : t.common.onRequest}</span>
            </Card>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href={`/${locale}/advertising`}>{t.nav.advertising}</ButtonLink>
          <ButtonLink href={`/${locale}/partnership`} variant="secondary">{t.nav.partnership}</ButtonLink>
          <ButtonLink href={`/${locale}/services`} variant="secondary">{t.nav.services}</ButtonLink>
        </div>
      </Section>

      {/* 10. Support */}
      <Section id="support" title={t.home.supportTitle} intro={t.home.supportText}>
        <ButtonLink href={`/${locale}/support`}>{t.nav.support}</ButtonLink>
      </Section>
    </>
  );
}
