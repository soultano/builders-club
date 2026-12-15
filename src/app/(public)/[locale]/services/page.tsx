import type { Metadata } from "next";
import Link from "next/link";
import { resolveLocale, type LocaleParams } from "@/lib/i18n/page";
import { getPublicServices } from "@/modules/analytics/public";
import { formatMoney } from "@/lib/currency/convert";
import { Badge, ButtonLink, Card, DemoBadge, EmptyState, PageHeader, Section } from "@/components/ui/primitives";
import { DemoNotice } from "@/components/layout/demo-notice";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: t.pages.services.title };
}

export default async function ServicesPage({ params }: LocaleParams) {
  const { locale, t } = await resolveLocale(params);
  const services = await getPublicServices();
  return (
    <>
      <PageHeader title={t.pages.services.title} intro={t.pages.services.intro} />
      <DemoNotice show={services.some((s) => s.isDemo)} text={t.common.demoNotice} label={t.common.demo} />
      <Section>
        {services.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {services.map((s) => {
              const priced = s.packages.filter((p) => p.price !== null);
              const from = priced.length ? Math.min(...priced.map((p) => p.price!)) : null;
              return (
                <Card key={s.slug} demo={s.isDemo} className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    {s.category && <Badge tone="outline">{s.category}</Badge>}
                    {s.isDemo && <DemoBadge label={t.common.demo} />}
                  </div>
                  <h2 className="text-lg font-semibold">{s.name}</h2>
                  {s.summary && <p className="text-sm text-muted">{s.summary}</p>}
                  <p className="text-sm">
                    {t.common.price}: {from !== null ? `≥ ${formatMoney(from, priced[0].currency ?? "USD", locale)}` : t.common.onRequest}
                  </p>
                  <Link href={`/${locale}/services/${s.slug}`} className="mt-auto text-sm font-medium hover:underline">{t.common.viewDetails} →</Link>
                </Card>
              );
            })}
          </div>
        ) : (
          <EmptyState>{t.common.noData}</EmptyState>
        )}
        <div className="mt-8">
          <ButtonLink href={`/${locale}/contact`}>{t.home.ctaWork}</ButtonLink>
        </div>
      </Section>
    </>
  );
}
