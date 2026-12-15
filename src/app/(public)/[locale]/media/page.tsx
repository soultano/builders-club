import type { Metadata } from "next";
import { resolveLocale, type LocaleParams } from "@/lib/i18n/page";
import { getPublicMediaChannels } from "@/modules/analytics/public";
import { EmptyState, PageHeader, Section } from "@/components/ui/primitives";
import { DemoNotice } from "@/components/layout/demo-notice";
import { ChannelCard } from "@/components/public/channel-card";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: t.pages.media.title };
}

export default async function MediaPage({ params }: LocaleParams) {
  const { locale, t } = await resolveLocale(params);
  const channels = await getPublicMediaChannels();
  return (
    <>
      <PageHeader title={t.pages.media.title} intro={t.pages.media.intro} />
      <DemoNotice show={channels.some((c) => c.isDemo)} text={t.common.demoNotice} label={t.common.demo} />
      <Section>
        {channels.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {channels.map((c) => <ChannelCard key={c.slug} c={c} locale={locale} t={t} />)}
          </div>
        ) : (
          <EmptyState>{t.common.noData}</EmptyState>
        )}
      </Section>
    </>
  );
}
