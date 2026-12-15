import type { Metadata } from "next";
import { resolveLocale, type LocaleParams } from "@/lib/i18n/page";
import { ButtonLink, Card, PageHeader, Placeholder, Section } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: t.pages.about.title };
}

export default async function AboutPage({ params }: LocaleParams) {
  const { locale, t } = await resolveLocale(params);
  return (
    <>
      <PageHeader title={t.pages.about.title} intro={t.pages.about.intro} />
      <Section>
        <p className="mb-10 text-2xl font-semibold">{t.pages.about.positioning}</p>
        <div className="grid gap-6 md:grid-cols-2">
          {["Takhir", "Kebl"].map((name) => (
            <Card key={name} className="flex flex-col gap-4">
              <Placeholder label="portrait — later" className="aspect-[4/3]" />
              <h2 className="text-xl font-semibold">{name}</h2>
              <p className="text-sm text-muted">Co-founder, BUILDERS CLUB. Bio placeholder — role, focus areas, links.</p>
            </Card>
          ))}
        </div>
      </Section>
      <Section>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={`/${locale}/projects`}>{t.home.ctaExplore}</ButtonLink>
          <ButtonLink href={`/${locale}/financials`} variant="secondary">{t.pages.financials.title}</ButtonLink>
        </div>
      </Section>
    </>
  );
}
