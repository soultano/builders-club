import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Send } from "lucide-react";
import { resolveLocale, type LocaleParams } from "@/lib/i18n/page";
import { getPublicOverview } from "@/modules/analytics/public";
import { ButtonLink, Container, cx } from "@/components/ui/primitives";
import { OverviewCards } from "@/components/dashboard/overview-cards";
import { LeadForm } from "@/components/public/forms";
import { formLabels } from "@/components/public/form-labels";
import { PiggyBank } from "@/components/public/piggy-bank";
import { ClubChat } from "@/components/public/club-chat";
import { CLUB } from "@/content/club-chat";
import { FOUNDERS, GAMES, SITE, formatUzs } from "@/content/site";

export const dynamic = "force-dynamic";

function Section({ id, title, intro, children, className }: { id?: string; title: string; intro?: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={cx("scroll-mt-20 border-t border-line py-20 sm:py-24", className)}>
      <Container>
        <div className="mb-10 max-w-2xl">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">{title}</h2>
          {intro && <p className="mt-4 text-lg text-muted">{intro}</p>}
        </div>
        {children}
      </Container>
    </section>
  );
}

export default async function HomePage({ params }: LocaleParams) {
  const { locale, t } = await resolveLocale(params);
  const L = t.landing;
  const overview = await getPublicOverview();
  const joinHref = SITE.payBot ? `https://t.me/${SITE.payBot}?start=club` : `https://t.me/${SITE.telegram}`;

  return (
    <>
      {/* 0. Hero split in half: the club offer | the club chat, half-open */}
      <section>
        <Container className="grid items-center gap-10 pt-8 pb-16 sm:pt-10 sm:pb-20 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="text-sm font-semibold text-muted">{CLUB.kicker[locale]}</p>
            <h1 className="font-display mt-4 text-4xl font-bold leading-[1.05] sm:text-5xl">{CLUB.title[locale]}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{CLUB.text[locale]}</p>
            <ul className="mt-7 space-y-3">
              {CLUB.gets.map((g) => (
                <li key={g.en} className="flex gap-3">
                  <Check size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden />
                  <span>{g[locale]}</span>
                </li>
              ))}
            </ul>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a
                href={joinHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-base font-semibold text-accent-fg hover:opacity-90"
              >
                <Send size={17} aria-hidden /> {CLUB.join[locale]}
              </a>
              <ButtonLink href="#prices" variant="secondary" className="rounded-full px-6 py-3 text-base">
                {CLUB.services[locale]}
              </ButtonLink>
            </div>
          </div>
          <div>
            <ClubChat locale={locale} joinHref={joinHref} />
            <p className="mt-3 text-center text-xs text-muted">{CLUB.sample[locale]}</p>
          </div>
        </Container>
      </section>

      {/* 1. The farmed counter + studio pitch */}
      <section className="border-t border-line">
        <Container className="max-w-4xl pt-14 pb-24 text-center sm:pt-16 sm:pb-28">
          <PiggyBank className="mx-auto h-60 w-auto sm:h-80" />
          <p className="font-display mt-2 text-5xl font-bold sm:text-7xl">
            {SITE.farmedUzs != null ? (
              <>
                {formatUzs(SITE.farmedUzs)} <span className="text-3xl sm:text-5xl">{{ uz: "so‘m", ru: "сум", en: "UZS" }[locale]}</span>
              </>
            ) : (
              <span className="text-3xl text-muted sm:text-4xl">{L.soon}</span>
            )}
          </p>
          <p className="mt-2 text-sm text-muted">{L.farmedLabel}</p>

          <h2 className="font-display mt-14 text-3xl font-bold leading-[1.1] sm:text-5xl">
            {L.heroTitle} <span className="text-accent">{L.heroTitleAccent}</span>
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted">{L.heroSubtitle}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <ButtonLink href="#contact" className="rounded-full px-6 py-3 text-base">
              {L.ctaPrimary} <ArrowRight size={18} aria-hidden />
            </ButtonLink>
            <ButtonLink href="#how" variant="secondary" className="rounded-full px-6 py-3 text-base">
              {L.ctaSecondary}
            </ButtonLink>
          </div>
          <p className="mt-6 text-sm text-muted">{L.heroKicker}</p>
        </Container>
      </section>

      {/* 2. How we work through Claude, step by step */}
      <Section id="how" title={L.howTitle} intro={L.howIntro} className="bg-surface">
        <ol className="max-w-3xl space-y-8">
          {L.how.map((s, i) => (
            <li key={s.title} className="flex gap-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-bold text-accent-fg">
                {i + 1}
              </span>
              <div className="pt-1.5">
                <h3 className="text-xl font-semibold">{s.title}</h3>
                <p className="mt-1 text-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {/* 3. Services and prices */}
      <Section id="prices" title={L.pricesTitle}>
        <ul className="divide-y divide-line rounded-card border border-line">
          {L.prices.map((p) => (
            <li key={p.title} className="grid gap-1 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-6 sm:p-6">
              <div>
                <h3 className="text-lg font-semibold">{p.title}</h3>
                <p className="text-sm text-muted">{p.text} · {p.time}</p>
              </div>
              <p className="font-semibold whitespace-nowrap sm:text-right">{p.price}</p>
            </li>
          ))}
        </ul>

        <h3 id="training" className="mt-14 scroll-mt-20 text-2xl font-bold">{L.trainingTitle}</h3>
        <ul className="mt-5 divide-y divide-line rounded-card border border-line">
          {L.training.map((x) => (
            <li key={x.title} className="flex items-center justify-between gap-6 p-5 sm:px-6">
              <span className="font-medium">{x.title}</span>
              <span className="font-semibold whitespace-nowrap">{x.price}</span>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-muted">{L.pricesNote}</p>
      </Section>

      {/* 4. Cases */}
      <Section id="cases" title={L.casesTitle} className="bg-surface">
        <div className="grid gap-4 md:grid-cols-2">
          {[L.mainCase, L.siteCase].map((c) => (
            <div key={c.title} className="rounded-card border border-line bg-bg p-7">
              <h3 className="text-xl font-semibold">{c.title}</h3>
              <p className="mt-3 leading-relaxed text-muted">{c.text}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* 4b. Games */}
      <Section id="games" title={L.gamesTitle} intro={L.gamesIntro}>
        <div className="grid gap-4 sm:grid-cols-2">
          {GAMES.map((g) => {
            const inner = (
              <>
                <span className="text-xs font-semibold uppercase tracking-wider text-accent">{g.tag[locale]}</span>
                <h3 className="mt-3 text-xl font-semibold">{g.name[locale]}</h3>
                <p className="mt-2 text-muted">{g.text[locale]}</p>
                {g.href && (
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">
                    {L.play} <ArrowUpRight size={15} aria-hidden />
                  </span>
                )}
              </>
            );
            return g.href ? (
              <a key={g.href} href={g.href} target="_blank" rel="noopener noreferrer" className="rounded-card border border-line p-7 transition-colors hover:border-accent">
                {inner}
              </a>
            ) : (
              <div key={g.name.en} className="rounded-card border border-dashed border-line p-7">
                {inner}
              </div>
            );
          })}
        </div>
      </Section>

      {/* 4c. Channels */}
      <Section id="channels" title={L.channelsTitle} intro={L.channelsIntro} className="bg-surface">
        <div className="grid gap-4 md:grid-cols-2">
          {FOUNDERS.map((f) => (
            <div key={f.name} className="rounded-card border border-line bg-bg p-7">
              <h3 className="text-xl font-semibold">{f.name}</h3>
              <ul className="mt-4 divide-y divide-line">
                {f.socials.map((s) => (
                  <li key={s.href}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-4 py-3 hover:text-accent">
                      <span>
                        <span className="text-muted">{s.network} · </span>
                        <span className="font-medium">{s.label}</span>
                      </span>
                      <span className="flex items-center gap-1 text-sm text-muted">
                        {s.audience}
                        <ArrowUpRight size={14} aria-hidden />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {/* 4d. Holiday offer + card */}
      <section id="offer" className="scroll-mt-20 border-t border-line py-20 sm:py-24">
        <Container className="max-w-3xl">
          <div className="rounded-card bg-accent p-8 text-accent-fg sm:p-12">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] opacity-85">{L.offerKicker}</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-5xl">{L.offerTitle}</h2>
            <p className="mt-5 text-lg leading-relaxed opacity-95">{L.offerText}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {L.offerOptions.map((o) => (
                <li key={o} className="rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold">{o}</li>
              ))}
            </ul>
          </div>
          <div className="mt-4 rounded-card border border-line p-8">
            <p className="text-sm text-muted">{L.cardLabel}</p>
            {SITE.card ? (
              <>
                <p className="mt-2 font-mono text-2xl font-bold tracking-wider sm:text-3xl">{SITE.card.number}</p>
                <p className="mt-1 text-muted">{SITE.card.holder}</p>
              </>
            ) : (
              <p className="mt-2 text-lg font-semibold text-muted">{L.cardSoon}</p>
            )}
            <p className="mt-5">{L.offerPay}</p>
            <a
              href={SITE.payBot ? `https://t.me/${SITE.payBot}?start=pay` : `https://t.me/${SITE.telegram}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-fg px-6 py-3 font-semibold text-bg hover:opacity-90"
            >
              <Send size={17} aria-hidden /> {L.offerSend} · @{SITE.payBot ?? SITE.telegram}
            </a>
          </div>
        </Container>
      </section>

      {/* 5. Contact */}
      <Section id="contact" title={L.ctaTitle} intro={L.ctaText}>
        <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <h3 className="font-semibold">{L.termsTitle}</h3>
            <ul className="mt-3 space-y-2 text-muted">
              {L.terms.map((x) => (
                <li key={x}>— {x}</li>
              ))}
            </ul>
            <div className="mt-8 space-y-1">
              <a href={`https://t.me/${SITE.telegram}`} target="_blank" rel="noopener noreferrer" className="block font-semibold hover:text-accent">
                Telegram: @{SITE.telegram}
              </a>
              {SITE.phone && (
                <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="block font-semibold hover:text-accent">
                  {SITE.phone}
                </a>
              )}
            </div>
          </div>
          <LeadForm kind="contact" labels={{ ...formLabels(t), submit: L.ctaButton }} locale={locale} />
        </div>
      </Section>

      {/* 6. Open numbers — at the very bottom */}
      <Section id="open" title={L.openTitle} intro={L.openIntro} className="bg-surface">
        <OverviewCards cards={overview.cards.slice(0, 4)} isDemo={overview.isDemoData} locale={locale} t={t} />
        <div className="mt-6 flex gap-6 text-sm">
          <Link href={`/${locale}/financials`} className="inline-flex items-center gap-1 text-muted hover:text-fg">
            {L.openFinancials} <ArrowUpRight size={14} aria-hidden />
          </Link>
          <Link href={`/${locale}/goals`} className="inline-flex items-center gap-1 text-muted hover:text-fg">
            {L.openGoals} <ArrowUpRight size={14} aria-hidden />
          </Link>
        </div>
      </Section>
    </>
  );
}
