import type { Metadata } from "next";
import { resolveLocale, type LocaleParams } from "@/lib/i18n/page";
import { Container } from "@/components/ui/primitives";
import { ArticleCards } from "@/components/public/knowledge-articles";
import { knowledgeArticles } from "@/content/articles";
import { LOCALES } from "@/lib/i18n/config";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return {
    title: t.articles.title,
    description: t.articles.intro,
    alternates: {
      canonical: `/${locale}/articles`,
      languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}/articles`])),
    },
  };
}

export default async function ArticlesPage({ params }: LocaleParams) {
  const { locale, t } = await resolveLocale(params);
  return (
    <>
      <header className="relative overflow-hidden border-b border-line">
        <div className="brand-glow pointer-events-none absolute inset-0" aria-hidden />
        <Container className="relative py-16 sm:py-24">
          <h1 className="font-display text-4xl font-bold sm:text-6xl">{t.articles.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">{t.articles.intro}</p>
        </Container>
      </header>
      <Container className="py-16">
        <ArticleCards articles={knowledgeArticles} locale={locale} readingLabel={t.articles.readingTime} />
      </Container>
    </>
  );
}
