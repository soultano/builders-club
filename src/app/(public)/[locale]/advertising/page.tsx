import type { Metadata } from "next";
import { resolveLocale, type LocaleParams } from "@/lib/i18n/page";
import { getPublicInventoryOptions, getPublicMediaChannels } from "@/modules/analytics/public";
import { formatCompact, formatMoney } from "@/lib/currency/convert";
import { DemoBadge, PageHeader, Section, Table, Td } from "@/components/ui/primitives";
import { DemoNotice } from "@/components/layout/demo-notice";
import { AdInquiryForm } from "@/components/public/forms";
import { formLabels } from "@/components/public/form-labels";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: t.pages.advertising.title };
}

export default async function AdvertisingPage({ params }: LocaleParams) {
  const { locale, t } = await resolveLocale(params);
  const [channels, options] = await Promise.all([getPublicMediaChannels(), getPublicInventoryOptions()]);
  const rows = channels.filter((c) => c.acceptsAds).flatMap((c) => c.formats.map((f) => ({ c, f })));
  return (
    <>
      <PageHeader title={t.pages.advertising.title} intro={t.pages.advertising.intro} />
      <DemoNotice show={channels.some((c) => c.isDemo)} text={t.common.demoNotice} label={t.common.demo} />
      <Section>
        <Table head={[t.nav.media, "Platform", t.common.audience, t.pages.media.avgViews, t.pages.advertising.format, t.common.price, ""]}>
          {rows.map(({ c, f }) => (
            <tr key={f.id}>
              <Td className="font-medium">{c.name}</Td>
              <Td>{c.platform}</Td>
              <Td className="tabular-nums">{c.audience !== null ? formatCompact(c.audience, locale) : t.common.notDisclosed}</Td>
              <Td className="tabular-nums">{c.averageViews !== null ? formatCompact(c.averageViews, locale) : "—"}</Td>
              <Td>{f.title}</Td>
              <Td className="tabular-nums">{f.price !== null && f.currency ? formatMoney(f.price, f.currency, locale) : t.common.onRequest}</Td>
              <Td>{(c.isDemo || f.isDemo) && <DemoBadge label={t.common.demo} />}</Td>
            </tr>
          ))}
        </Table>
      </Section>
      <Section id="order" title={t.pages.advertising.order} intro={t.pages.advertising.orderNote}>
        <AdInquiryForm labels={formLabels(t)} options={options} locale={locale} />
      </Section>
    </>
  );
}
