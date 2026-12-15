import type { Metadata } from "next";
import { resolveLocale, type LocaleParams } from "@/lib/i18n/page";
import { PageHeader, Section } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: t.pages.terms.title };
}

const SECTIONS = ["Acceptance of terms", "Services", "Advertising orders", "Donations", "Intellectual property", "Limitation of liability", "Governing law (Republic of Uzbekistan)", "Changes"];

export default async function LegalPage({ params }: LocaleParams) {
  const { t } = await resolveLocale(params);
  return (
    <>
      <PageHeader title={t.pages.terms.title} intro="Draft structure — final text to be provided by legal counsel." />
      <Section>
        <article className="max-w-3xl space-y-8">
          {SECTIONS.map((s, i) => (
            <section key={s}>
              <h2 className="text-lg font-semibold">{i + 1}. {s}</h2>
              <p className="mt-2 text-sm text-muted">[To be provided by legal.]</p>
            </section>
          ))}
        </article>
      </Section>
    </>
  );
}
