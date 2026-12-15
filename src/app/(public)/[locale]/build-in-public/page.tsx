import type { Metadata } from "next";
import Link from "next/link";
import { resolveLocale, type LocaleParams, type SearchParams } from "@/lib/i18n/page";
import { getPublicArticles } from "@/modules/analytics/public";
import { PageHeader, Section, cx } from "@/components/ui/primitives";
import { DemoNotice } from "@/components/layout/demo-notice";
import { ArticleList } from "@/components/public/article-list";

export const dynamic = "force-dynamic";
const TYPES = ["UPDATE", "LAUNCH", "DEVELOPMENT", "MONTHLY_REPORT", "MILESTONE", "LESSON"];

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: t.pages.buildInPublic.title };
}

export default async function BuildInPublicPage({ params, searchParams }: LocaleParams & SearchParams) {
  const { locale, t } = await resolveLocale(params);
  const raw = (await searchParams).type;
  const type = typeof raw === "string" && TYPES.includes(raw) ? raw : undefined;
  const articles = await getPublicArticles({ type, take: 50 });
  return (
    <>
      <PageHeader title={t.pages.buildInPublic.title} intro={t.pages.buildInPublic.intro}>
        <nav className="mt-6 flex flex-wrap gap-2 text-xs" aria-label="Filter">
          {[undefined, ...TYPES].map((ty) => (
            <Link key={ty ?? "all"} href={`/${locale}/build-in-public${ty ? `?type=${ty}` : ""}`} className={cx("rounded border border-line px-2 py-1", ty === type && "bg-accent text-accent-fg")}>
              {ty ? ty.replace("_", " ") : t.common.all}
            </Link>
          ))}
        </nav>
      </PageHeader>
      <DemoNotice show={articles.some((a) => a.isDemo)} text={t.common.demoNotice} label={t.common.demo} />
      <Section>
        <ArticleList articles={articles} locale={locale} t={t} full />
      </Section>
    </>
  );
}
