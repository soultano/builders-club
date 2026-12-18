import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ArticleBlock, KnowledgeArticle } from "@/content/articles/types";
import type { Locale } from "@/lib/i18n/config";

export function ArticleCards({ articles, locale, readingLabel }: { articles: KnowledgeArticle[]; locale: Locale; readingLabel: string }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {articles.map((a, i) => {
        const c = a[locale];
        return (
          <Link
            key={a.slug}
            href={`/${locale}/articles/${a.slug}`}
            className="group flex flex-col rounded-card border border-line bg-surface p-6 transition-colors hover:border-accent/60"
          >
            <span className="font-mono text-xs text-muted">
              {String(i + 1).padStart(2, "0")} · {a.readingMinutes} {readingLabel}
            </span>
            <h3 className="mt-4 text-xl font-semibold leading-snug group-hover:text-accent">{c.title}</h3>
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">{c.excerpt}</p>
            <ArrowUpRight size={18} className="mt-auto self-end pt-4 text-muted transition-colors group-hover:text-accent" aria-hidden />
          </Link>
        );
      })}
    </div>
  );
}

export function ArticleBody({ blocks }: { blocks: ArticleBlock[] }) {
  return (
    <div className="space-y-5 text-lg leading-relaxed text-fg/90">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "h2":
            return <h2 key={i} className="font-display pt-6 text-2xl font-semibold text-fg sm:text-3xl">{b.text}</h2>;
          case "p":
            return <p key={i}>{b.text}</p>;
          case "ul":
            return (
              <ul key={i} className="list-disc space-y-2 pl-6 marker:text-accent">
                {b.items.map((it, j) => <li key={j}>{it}</li>)}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="list-decimal space-y-2 pl-6 marker:text-accent">
                {b.items.map((it, j) => <li key={j}>{it}</li>)}
              </ol>
            );
          case "quote":
            return <blockquote key={i} className="border-l-2 border-accent pl-5 italic text-muted">{b.text}</blockquote>;
        }
      })}
    </div>
  );
}
