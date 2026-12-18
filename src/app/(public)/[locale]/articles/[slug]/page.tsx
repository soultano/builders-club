import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { resolveLocale, type LocaleSlugParams } from "@/lib/i18n/page";
import { LOCALES } from "@/lib/i18n/config";
import { ButtonLink, Container } from "@/components/ui/primitives";
import { ArticleBody, ArticleCards } from "@/components/public/knowledge-articles";
import { getKnowledgeArticle, knowledgeArticles } from "@/content/articles";

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => knowledgeArticles.map((a) => ({ locale, slug: a.slug })));
}

export async function generateMetadata({ params }: LocaleSlugParams): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const { slug } = await params;
  const a = getKnowledgeArticle(slug);
  if (!a) return {};
  const c = a[locale];
  return {
    title: c.metaTitle,
    description: c.description,
    keywords: a.keywords,
    alternates: {
      canonical: `/${locale}/articles/${a.slug}`,
      languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}/articles/${a.slug}`])),
    },
    openGraph: { type: "article", title: c.title, description: c.description, publishedTime: a.publishedAt },
  };
}

export default async function ArticlePage({ params }: LocaleSlugParams) {
  const { locale, t } = await resolveLocale(params);
  const { slug } = await params;
  const a = getKnowledgeArticle(slug);
  if (!a) notFound();
  const c = a[locale];
  const more = knowledgeArticles.filter((x) => x.slug !== a.slug).slice(0, 3);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: c.title,
    description: c.description,
    datePublished: a.publishedAt,
    inLanguage: locale,
    keywords: a.keywords.join(", "),
    author: { "@type": "Organization", name: "BUILDERS CLUB" },
    publisher: { "@type": "Organization", name: "BUILDERS CLUB" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article>
        <header className="relative overflow-hidden border-b border-line">
          <div className="brand-glow pointer-events-none absolute inset-0" aria-hidden />
          <Container className="relative max-w-3xl py-14 sm:py-20">
            <Link href={`/${locale}/articles`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
              <ArrowLeft size={14} aria-hidden /> {t.articles.back}
            </Link>
            <h1 className="font-display mt-6 text-3xl font-bold leading-tight sm:text-5xl">{c.title}</h1>
            <p className="mt-5 text-lg text-muted">{c.excerpt}</p>
            <p className="mt-6 font-mono text-xs text-muted">
              {a.publishedAt} · {a.readingMinutes} {t.articles.readingTime}
            </p>
          </Container>
        </header>
        <Container className="max-w-3xl py-14">
          <ArticleBody blocks={c.body} />
        </Container>
      </article>

      <section className="border-t border-line">
        <Container className="max-w-3xl py-14">
          <div className="relative overflow-hidden rounded-card border border-line bg-surface p-8 sm:p-10">
            <div className="brand-glow pointer-events-none absolute inset-0" aria-hidden />
            <div className="relative">
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">{t.articles.ctaTitle}</h2>
              <p className="mt-3 text-muted">{t.articles.ctaText}</p>
              <ButtonLink href={`/${locale}#contact`} className="mt-6 rounded-full px-6 py-3">
                {t.landing.ctaPrimary} <ArrowRight size={16} aria-hidden />
              </ButtonLink>
            </div>
          </div>
        </Container>
      </section>

      {more.length > 0 && (
        <section className="border-t border-line">
          <Container className="py-14">
            <ArticleCards articles={more} locale={locale} readingLabel={t.articles.readingTime} />
          </Container>
        </section>
      )}
    </>
  );
}
