import type { Metadata } from "next";
import { resolveLocale, type LocaleParams } from "@/lib/i18n/page";
import { getPublicProjects } from "@/modules/analytics/public";
import { BASE_CURRENCY } from "@/modules/finance/service";
import { PageHeader, Section } from "@/components/ui/primitives";
import { DemoNotice } from "@/components/layout/demo-notice";
import { ProjectGrid } from "@/components/projects/project-card";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: t.pages.businesses.title };
}

export default async function Page({ params }: LocaleParams) {
  const { locale, t } = await resolveLocale(params);
  const projects = ((await getPublicProjects()).filter((p) => p.status === "ACTIVE" || p.status === "SOLD"));
  return (
    <>
      <PageHeader title={t.pages.businesses.title} intro={t.pages.businesses.intro} />
      <DemoNotice show={projects.some((p) => p.isDemo)} text={t.common.demoNotice} label={t.common.demo} />
      <Section>
        <ProjectGrid projects={projects} locale={locale} t={t} currency={BASE_CURRENCY} />
      </Section>
    </>
  );
}
