import type { Metadata } from "next";
import { Mail, MapPin, Send } from "lucide-react";
import { resolveLocale, type LocaleParams } from "@/lib/i18n/page";
import { Card, PageHeader, Section } from "@/components/ui/primitives";
import { LeadForm } from "@/components/public/forms";
import { formLabels } from "@/components/public/form-labels";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: t.pages.contact.title };
}

export default async function ContactPage({ params }: LocaleParams) {
  const { locale, t } = await resolveLocale(params);
  return (
    <>
      <PageHeader title={t.pages.contact.title} intro={t.pages.contact.intro} />
      <Section>
        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <LeadForm kind="contact" labels={formLabels(t)} locale={locale} />
          <Card className="space-y-3 text-sm">
            <p className="flex items-center gap-2"><Mail size={16} aria-hidden /> hello@builders.club</p>
            <p className="flex items-center gap-2"><Send size={16} aria-hidden /> @builders_club (placeholder)</p>
            <p className="flex items-center gap-2"><MapPin size={16} aria-hidden /> Tashkent, Uzbekistan</p>
          </Card>
        </div>
      </Section>
    </>
  );
}
