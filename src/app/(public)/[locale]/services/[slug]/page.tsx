import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { resolveLocale, type LocaleSlugParams } from "@/lib/i18n/page";
import { getPublicServices } from "@/modules/analytics/public";
import { formatMoney } from "@/lib/currency/convert";
import { ButtonLink, Card, DemoBadge, PageHeader, Section } from "@/components/ui/primitives";
import { DemoNotice } from "@/components/layout/demo-notice";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleSlugParams): Promise<Metadata> {
  const { slug } = await params;
  const s = (await getPublicServices()).find((x) => x.slug === slug);
  return { title: s?.name ?? "Not found" };
}

export default async function ServicePage({ params }: LocaleSlugParams) {
  const { locale, t } = await resolveLocale(params);
  const { slug } = await params;
  const s = (await getPublicServices()).find((x) => x.slug === slug);
  if (!s) notFound();
  return (
    <>
      <DemoNotice show={s.isDemo} text={t.common.demoNotice} label={t.common.demo} />
      <PageHeader title={s.name} intro={s.summary ?? undefined} />
      <Section>
        {s.description && <p className="mb-8 max-w-3xl whitespace-pre-line">{s.description}</p>}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {s.packages.map((p) => (
            <Card key={p.name} demo={s.isDemo} className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">{p.name}</h2>
                {s.isDemo && <DemoBadge label={t.common.demo} />}
              </div>
              <p className="text-2xl font-semibold">{p.price !== null && p.currency ? formatMoney(p.price, p.currency, locale) : t.common.onRequest}</p>
              <ul className="space-y-1 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-2"><Check size={14} aria-hidden /> {f}</li>
                ))}
              </ul>
              <ButtonLink href={`/${locale}/contact`} className="mt-auto">{t.home.ctaWork}</ButtonLink>
            </Card>
          ))}
        </div>
      </Section>
    </>
  );
}
