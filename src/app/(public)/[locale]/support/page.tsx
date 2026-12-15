import type { Metadata } from "next";
import Link from "next/link";
import { resolveLocale, type LocaleParams } from "@/lib/i18n/page";
import { getPublicDonationCampaigns } from "@/modules/analytics/public";
import { formatMoney } from "@/lib/currency/convert";
import { ButtonLink, Card, DemoBadge, EmptyState, PageHeader, Section } from "@/components/ui/primitives";
import { DemoNotice } from "@/components/layout/demo-notice";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: t.pages.support.title };
}

export default async function SupportPage({ params }: LocaleParams) {
  const { locale, t } = await resolveLocale(params);
  const campaigns = await getPublicDonationCampaigns();
  return (
    <>
      <PageHeader title={t.pages.support.title} intro={t.pages.support.intro} />
      <DemoNotice show={campaigns.some((c) => c.isDemo)} text={t.common.demoNotice} label={t.common.demo} />
      <Section title={t.forms.howToSupport}>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.forms.supportWays.map((w, i) => (
            <Card key={w} className="text-sm"><span className="mb-2 block text-2xl font-semibold">0{i + 1}</span>{w}</Card>
          ))}
        </ol>
        <p className="mt-6 text-sm text-muted">{t.pages.support.donationNote}</p>
      </Section>
      <Section title={t.forms.campaigns}>
        {campaigns.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {campaigns.map((c) => (
              <Card key={c.slug} demo={c.isDemo} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{c.title}</h3>
                  {c.isDemo && <DemoBadge label={t.common.demo} />}
                </div>
                {c.description && <p className="text-sm text-muted">{c.description}</p>}
                <p className="text-sm">
                  {t.forms.raised}: {c.raised ? (c.raised.length ? c.raised.map((r) => formatMoney(r.amount, r.currency, locale)).join(" + ") : "0") : t.common.notDisclosed}
                </p>
                {c.goal && <Link href={`/${locale}/goals/${c.goal.slug}`} className="text-sm hover:underline">{c.goal.title} →</Link>}
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState>{t.common.noData}</EmptyState>
        )}
        <Card className="mt-6 border-dashed text-sm text-muted">{t.forms.paymentSoon}</Card>
        <div className="mt-6"><ButtonLink href={`/${locale}/contact`}>{t.nav.contact}</ButtonLink></div>
      </Section>
    </>
  );
}
