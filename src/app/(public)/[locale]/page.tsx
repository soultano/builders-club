import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, Bot, BrainCircuit, Clock, Eye, Gauge, Globe, GraduationCap, LayoutTemplate, ShieldCheck, Target, Wallet,
} from "lucide-react";
import { resolveLocale, type LocaleParams, type SearchParams } from "@/lib/i18n/page";
import { parsePeriod } from "@/lib/calculations/finance";
import { getLatestUsdRate, getPublicFinancials, getPublicGoalsFlagged, getPublicOverview, getPublicProjects } from "@/modules/analytics/public";
import { ButtonLink, Container, cx } from "@/components/ui/primitives";
import { OverviewCards } from "@/components/dashboard/overview-cards";
import { ProjectGrid } from "@/components/projects/project-card";
import { FinancialOverview } from "@/components/financials/financial-overview";
import { PeriodFilter } from "@/components/financials/period-filter";
import { GoalCard } from "@/components/goals/goal-card";
import { LeadForm } from "@/components/public/forms";
import { formLabels } from "@/components/public/form-labels";
import { ArticleCards } from "@/components/public/knowledge-articles";
import { knowledgeArticles } from "@/content/articles";

export const dynamic = "force-dynamic";

const BUILD_ICONS = [LayoutTemplate, Globe, Bot, BrainCircuit, Target, GraduationCap];
const WHY_ICONS = [Gauge, Wallet, ShieldCheck, Eye];
const STACK = ["Claude", "Claude Code", "MCP", "Next.js", "PostgreSQL", "Vercel", "Telegram Bot API", "Meta Ads", "GitHub"];

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-accent">{children}</p>;
}

function Block({ id, kicker, title, intro, action, children, className }: { id?: string; kicker?: string; title: string; intro?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={cx("scroll-mt-20 py-20 sm:py-28", className)}>
      <Container>
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            {kicker && <Kicker>{kicker}</Kicker>}
            <h2 className="font-display text-3xl font-semibold sm:text-5xl">{title}</h2>
            {intro && <p className="mt-4 text-lg text-muted">{intro}</p>}
          </div>
          {action}
        </div>
        {children}
      </Container>
    </section>
  );
}

export default async function HomePage({ params, searchParams }: LocaleParams & SearchParams) {
  const { locale, t } = await resolveLocale(params);
  const L = t.landing;
  const period = parsePeriod((await searchParams).period, "12m");
  const [overview, featured, fin, goals, usd] = await Promise.all([
    getPublicOverview(),
    getPublicProjects({ featured: true, take: 6 }),
    getPublicFinancials(period),
    getPublicGoalsFlagged(),
    getLatestUsdRate(),
  ]);
  const realProjects = featured.filter((p) => !p.isDemo);

  return (
    <>
      {/* 1. Hero — the vibe */}
      <section className="relative overflow-hidden">
        <div className="brand-glow pointer-events-none absolute inset-0" aria-hidden />
        <div className="brand-grid pointer-events-none absolute inset-0" aria-hidden />
        <Container className="relative grid items-center gap-12 py-20 sm:py-28 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/60 px-3 py-1 text-xs font-medium text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden /> {L.heroKicker}
            </p>
            <h1 className="font-display mt-6 text-4xl font-bold leading-[1.05] sm:text-6xl xl:text-7xl">
              {L.heroTitle} <span className="text-gradient">{L.heroTitleAccent}</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{L.heroSubtitle}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="#contact" className="rounded-full px-6 py-3 text-base">
                {L.ctaPrimary} <ArrowRight size={18} aria-hidden />
              </ButtonLink>
              <ButtonLink href="#build" variant="secondary" className="rounded-full px-6 py-3 text-base">
                {L.ctaSecondary}
              </ButtonLink>
            </div>
          </div>
          {/* agent terminal */}
          <div className="rounded-card border border-line bg-surface/80 shadow-2xl shadow-black/40 backdrop-blur">
            <div className="flex items-center gap-1.5 border-b border-line px-4 py-3" aria-hidden>
              <span className="h-3 w-3 rounded-full bg-surface-2" />
              <span className="h-3 w-3 rounded-full bg-surface-2" />
              <span className="h-3 w-3 rounded-full bg-accent/80" />
              <span className="ml-3 font-mono text-xs text-muted">claude-code — builders-club</span>
            </div>
            <ol className="space-y-3 p-5 font-mono text-[13px] leading-relaxed sm:text-sm">
              {L.terminal.map((line, i) => (
                <li
                  key={i}
                  className={cx(
                    i === 0 && "text-fg",
                    i > 0 && i < L.terminal.length - 1 && "text-muted",
                    i === L.terminal.length - 1 && "caret font-semibold text-positive",
                  )}
                >
                  {line}
                </li>
              ))}
            </ol>
          </div>
        </Container>

        {/* proof */}
        <Container className="relative pb-16">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line lg:grid-cols-4">
            {L.proof.map((x) => (
              <div key={x.label} className="bg-bg p-6">
                <dt className="sr-only">{x.label}</dt>
                <dd className="font-display text-2xl font-bold text-accent sm:text-3xl">{x.value}</dd>
                <dd className="mt-2 text-sm text-muted">{x.label}</dd>
              </div>
            ))}
          </dl>
        </Container>

        {/* stack marquee */}
        <div className="relative border-y border-line bg-surface/40 py-4">
          <p className="sr-only">{L.stackLabel}</p>
          <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
            <div className="marquee-track flex w-max gap-12 pr-12 text-sm font-medium uppercase tracking-widest text-muted" aria-hidden>
              {[...STACK, ...STACK].map((s, i) => (
                <span key={i} className="flex items-center gap-12 whitespace-nowrap">
                  {s} <span className="text-accent">✦</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. What we build + timing */}
      <Block id="build" kicker={t.nav.services} title={L.buildTitle} intro={L.buildIntro}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {L.build.map((b, i) => {
            const Icon = BUILD_ICONS[i] ?? Bot;
            return (
              <div key={b.title} className="group flex flex-col rounded-card border border-line bg-surface p-6 transition-colors hover:border-accent/60">
                <div className="flex items-start justify-between gap-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-2 text-accent">
                    <Icon size={22} aria-hidden />
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
                    <Clock size={13} aria-hidden /> {b.time}
                  </span>
                </div>
                <h3 className="mt-6 text-xl font-semibold">{b.title}</h3>
                <p className="mt-2 text-muted">{b.text}</p>
                <p className="mt-auto pt-6 text-sm font-semibold">{L.priceFrom}</p>
              </div>
            );
          })}
        </div>
      </Block>

      {/* 3. Process */}
      <Block kicker="01 → 04" title={L.processTitle} className="border-t border-line bg-surface/30">
        <ol className="grid gap-6 md:grid-cols-4">
          {L.process.map((s, i) => (
            <li key={s.title} className="relative">
              <span className="font-display text-5xl font-bold text-accent/30">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </Block>

      {/* 4. Why agents */}
      <Block title={L.whyTitle} className="border-t border-line">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {L.why.map((w, i) => {
            const Icon = WHY_ICONS[i] ?? Eye;
            return (
              <div key={w.title} className="rounded-card border border-line p-6">
                <Icon size={24} className="text-accent" aria-hidden />
                <h3 className="mt-4 text-lg font-semibold">{w.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{w.text}</p>
              </div>
            );
          })}
        </div>
      </Block>

      {/* 4b. Training */}
      <Block id="training" kicker={t.nav.education} title={L.trainingTitle} intro={L.trainingIntro} className="border-t border-line bg-surface/30">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {L.training.map((x) => (
            <div key={x.title} className="rounded-card border border-line bg-bg p-6">
              <GraduationCap size={22} className="text-accent" aria-hidden />
              <h3 className="mt-4 text-lg font-semibold">{x.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{x.text}</p>
            </div>
          ))}
        </div>
      </Block>

      {/* 5. Cases */}
      <Block id="cases" kicker={t.nav.cases} title={L.casesTitle} intro={L.casesIntro} className="border-t border-line">
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="relative overflow-hidden rounded-card border border-line bg-surface p-8">
            <div className="brand-glow pointer-events-none absolute inset-0 opacity-70" aria-hidden />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
                <Clock size={13} aria-hidden /> {L.siteCase.time}
              </span>
              <h3 className="font-display mt-6 text-2xl font-semibold sm:text-3xl">{L.siteCase.title}</h3>
              <p className="mt-4 max-w-2xl leading-relaxed text-muted">{L.siteCase.text}</p>
              <ul className="mt-6 flex flex-wrap gap-2">
                {L.siteCase.tags.map((tag) => (
                  <li key={tag} className="rounded-full border border-line px-3 py-1 text-xs text-muted">{tag}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="flex flex-col rounded-card border border-line bg-surface p-8">
            <span className="self-start rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">{L.mainCase.time}</span>
            <h3 className="font-display mt-6 text-2xl font-semibold">{L.mainCase.title}</h3>
            <p className="mt-4 leading-relaxed text-muted">{L.mainCase.text}</p>
          </div>
        </div>
        <p className="mt-6 text-sm text-muted">{L.casesMore}</p>
        {realProjects.length > 0 && (
          <div className="mt-6">
            <ProjectGrid projects={realProjects} locale={locale} t={t} currency={fin.currency} />
          </div>
        )}
      </Block>

      {/* 6. Articles */}
      <Block
        id="articles"
        kicker={t.nav.articles}
        title={L.articlesTitle}
        intro={L.articlesIntro}
        className="border-t border-line"
        action={
          <Link href={`/${locale}/articles`} className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">
            {L.allArticles} <ArrowUpRight size={16} aria-hidden />
          </Link>
        }
      >
        <ArticleCards articles={knowledgeArticles.slice(0, 3)} locale={locale} readingLabel={t.articles.readingTime} />
      </Block>

      {/* 7. Contact CTA */}
      <section id="contact" className="relative scroll-mt-20 overflow-hidden border-t border-line py-20 sm:py-28">
        <div className="brand-glow pointer-events-none absolute inset-0" aria-hidden />
        <Container className="relative grid gap-12 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="font-display text-3xl font-semibold sm:text-5xl">{L.ctaTitle}</h2>
            <p className="mt-4 max-w-md text-lg text-muted">{L.ctaText}</p>
            <h3 className="mt-10 text-sm font-semibold uppercase tracking-[0.2em] text-accent">{L.termsTitle}</h3>
            <ul className="mt-4 space-y-2">
              {L.terms.map((x) => (
                <li key={x} className="flex gap-3 text-muted">
                  <span className="text-accent" aria-hidden>✦</span> {x}
                </li>
              ))}
            </ul>
          </div>
          <LeadForm kind="contact" labels={{ ...formLabels(t), submit: L.ctaButton }} locale={locale} />
        </Container>
      </section>

      {/* 8. Open numbers — finances & goals, deliberately at the bottom */}
      <section id="open" className="scroll-mt-20 border-t border-line bg-surface/30 py-16 sm:py-20">
        <Container>
          <div className="mb-8 max-w-3xl">
            <Kicker>Build in public</Kicker>
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">{L.openTitle}</h2>
            <p className="mt-3 text-muted">{L.openIntro}</p>
          </div>
          <OverviewCards cards={overview.cards} isDemo={overview.isDemoData} locale={locale} t={t} />
          <div className="mt-12">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <h3 className="text-xl font-semibold">{t.home.financialTitle}</h3>
              <PeriodFilter current={period} basePath={`/${locale}`} t={t} anchor="open" />
            </div>
            <FinancialOverview fin={fin} locale={locale} t={t} />
            <Link href={`/${locale}/financials`} className="mt-4 inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
              {L.openFinancials} <ArrowUpRight size={14} aria-hidden />
            </Link>
          </div>
          {goals.length > 0 && (
            <div className="mt-12">
              <h3 className="mb-6 text-xl font-semibold">{t.home.goalsTitle}</h3>
              <div className="grid gap-4 lg:grid-cols-3">
                {goals.map((g) => (
                  <GoalCard key={g.slug} g={g} locale={locale} t={t} usd={usd} />
                ))}
              </div>
              <Link href={`/${locale}/goals`} className="mt-4 inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
                {L.openGoals} <ArrowUpRight size={14} aria-hidden />
              </Link>
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
