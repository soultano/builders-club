import Link from "next/link";
import { ExternalLink } from "lucide-react";
import type { PublicProject } from "@/modules/analytics/public";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import { formatCompact, formatMoney } from "@/lib/currency/convert";
import { Badge, Card, DemoBadge, Placeholder } from "@/components/ui/primitives";

export function ProjectCard({ p, locale, t, currency }: { p: PublicProject; locale: string; t: Dictionary; currency: string }) {
  return (
    <Card demo={p.isDemo} className="flex flex-col gap-3">
      <Placeholder label={p.kind.replace(/_/g, " ")} className="h-28" />
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="outline">{p.category?.name ?? "—"}</Badge>
        <Badge>{t.status[p.status as keyof Dictionary["status"]] ?? p.status}</Badge>
        {p.isDemo && <DemoBadge label={t.common.demo} />}
      </div>
      <h3 className="text-lg font-semibold">{p.name}</h3>
      <p className="line-clamp-3 text-sm text-muted">{p.tagline ?? p.description ?? ""}</p>
      <dl className="grid grid-cols-2 gap-2 border-t border-line pt-3 text-xs">
        <div>
          <dt className="text-muted">{t.common.launchDate}</dt>
          <dd>{p.launchDate ? p.launchDate.slice(0, 10) : "—"}</dd>
        </div>
        <div>
          <dt className="text-muted">{t.common.revenue}</dt>
          <dd>{p.revenueAllTime !== null ? formatMoney(p.revenueAllTime, currency, locale) : t.common.notDisclosed}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-muted">{p.usersOrAudience?.key === "audience" ? t.common.audience : t.common.users}</dt>
          <dd>{p.usersOrAudience ? `${formatCompact(p.usersOrAudience.value, locale)} · ${t.common.source}: ${p.usersOrAudience.source}` : "—"}</dd>
        </div>
      </dl>
      <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-sm">
        <Link href={`/${locale}/projects/${p.slug}`} className="font-medium underline-offset-4 hover:underline">
          {t.common.viewDetails} →
        </Link>
        {p.websiteUrl && (
          <a href={p.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-muted hover:text-fg">
            {t.common.visit} <ExternalLink size={14} aria-hidden />
          </a>
        )}
      </div>
    </Card>
  );
}

export function ProjectGrid({ projects, locale, t, currency }: { projects: PublicProject[]; locale: string; t: Dictionary; currency: string }) {
  if (!projects.length) return <p className="text-sm text-muted">{t.common.noData}</p>;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((p) => (
        <ProjectCard key={p.slug} p={p} locale={locale} t={t} currency={currency} />
      ))}
    </div>
  );
}
