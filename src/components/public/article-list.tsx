import type { getPublicArticles } from "@/modules/analytics/public";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import Link from "next/link";
import { Badge, Card, DemoBadge } from "@/components/ui/primitives";

type Article = Awaited<ReturnType<typeof getPublicArticles>>[number];

export function ArticleList({ articles, locale, t, full = false }: { articles: Article[]; locale: string; t: Dictionary; full?: boolean }) {
  if (!articles.length) return <p className="text-sm text-muted">{t.common.noData}</p>;
  return (
    <div className={full ? "space-y-4" : "grid gap-4 md:grid-cols-3"}>
      {articles.map((a) => (
        <Card key={a.slug} demo={a.isDemo} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="outline">{a.type.replace("_", " ")}</Badge>
            {a.isDemo && <DemoBadge label={t.common.demo} />}
            <span className="text-xs text-muted">{a.publishedAt?.slice(0, 10)}</span>
          </div>
          <h3 id={a.slug} className="font-semibold">{a.title}</h3>
          {a.excerpt && <p className="text-sm text-muted">{a.excerpt}</p>}
          {full && a.body && <p className="whitespace-pre-line text-sm">{a.body}</p>}
          {a.project && (
            <Link href={`/${locale}/projects/${a.project.slug}`} className="mt-auto text-xs text-muted hover:underline">
              {a.project.name}
            </Link>
          )}
        </Card>
      ))}
    </div>
  );
}
