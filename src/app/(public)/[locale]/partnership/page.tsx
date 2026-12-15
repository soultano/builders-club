import type { Metadata } from "next";
import { Handshake, LineChart, Plug, Repeat } from "lucide-react";
import { resolveLocale, type LocaleParams } from "@/lib/i18n/page";
import { Card, PageHeader, Section } from "@/components/ui/primitives";
import { LeadForm } from "@/components/public/forms";
import { formLabels } from "@/components/public/form-labels";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: t.pages.partnership.title };
}

export default async function PartnershipPage({ params }: LocaleParams) {
  const { locale, t } = await resolveLocale(params);
  const kinds = t.forms.partnershipTypes.split(" · ");
  const icons = [Handshake, LineChart, Repeat, Plug];
  return (
    <>
      <PageHeader title={t.pages.partnership.title} intro={t.pages.partnership.intro} />
      <Section>
        <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kinds.map((k, i) => {
            const Icon = icons[i % icons.length];
            return (
              <Card key={k} className="flex items-center gap-3"><Icon size={22} aria-hidden /> <span className="font-medium">{k}</span></Card>
            );
          })}
        </div>
        <LeadForm kind="partnership" labels={formLabels(t)} locale={locale} />
      </Section>
    </>
  );
}
