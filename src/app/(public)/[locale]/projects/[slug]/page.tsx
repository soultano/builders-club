import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { resolveLocale, type LocaleSlugParams } from "@/lib/i18n/page";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import { getPublicProject } from "@/modules/analytics/public";
import { BASE_CURRENCY } from "@/modules/finance/service";
import { formatCompact, formatMoney } from "@/lib/currency/convert";
import { Badge, Card, DemoBadge, PageHeader, Placeholder, Section, Stat } from "@/components/ui/primitives";
import { DemoNotice } from "@/components/layout/demo-notice";
import { TimeSeriesChart } from "@/components/charts/charts";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LocaleSlugParams): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPublicProject(slug);
  return { title: p?.name ?? "Not found" };
}

export default async function ProjectPage({ params }: LocaleSlugParams) {
  const { locale, t } = await resolveLocale(params);
  const { slug } = await params;
  const p = await getPublicProject(slug);
  if (!p) notFound();
  const status = (s: string) => t.status[s as keyof Dictionary["status"]] ?? s;
  return (
    <>
      <DemoNotice show={p.isDemo} text={t.common.demoNotice} label={t.common.demo} />
      <PageHeader title={p.name} intro={p.tagline ?? undefined}>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge tone="outline">{p.category?.name ?? p.kind}</Badge>
          <Badge>{status(p.status)}</Badge>
          {p.isDemo && <DemoBadge label={t.common.demo} />}
        </div>
      </PageHeader>
      <Section>
        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-6">
            <Placeholder label="project preview" className="aspect-video" />
            {p.description && <p className="whitespace-pre-line">{p.description}</p>}
            <Card>
              <h2 className="mb-3 font-semibold">{t.common.revenue}</h2>
              {p.revenueSeries ? (
                <TimeSeriesChart data={p.revenueSeries} xKey="period" series={[{ key: "revenue", label: t.common.revenue }]} kind="bar" />
              ) : (
                <p className="text-sm text-muted">{t.common.notDisclosed}</p>
              )}
            </Card>
          </div>
          <aside className="space-y-4">
            <Stat label={t.common.revenue} value={p.revenueAllTime !== null ? formatMoney(p.revenueAllTime, BASE_CURRENCY, locale) : t.common.notDisclosed} demo={p.isDemo && p.revenueAllTime !== null} hint={t.periods.all} />
            <Stat
              label={p.usersOrAudience?.key === "audience" ? t.common.audience : t.common.users}
              value={p.usersOrAudience ? formatCompact(p.usersOrAudience.value, locale) : "—"}
              demo={p.isDemo && !!p.usersOrAudience}
              footnote={p.usersOrAudience ? `${t.common.source}: ${p.usersOrAudience.source} · ${p.usersOrAudience.recordedAt.slice(0, 10)}` : undefined}
            />
            <Card>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-2"><dt className="text-muted">{t.common.launchDate}</dt><dd>{p.launchDate?.slice(0, 10) ?? "—"}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted">{t.common.status}</dt><dd>{status(p.status)}</dd></div>
              </dl>
              {p.links.length > 0 && (
                <ul className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
                  {p.links.map((l) => (
                    <li key={l.url + l.type}>
                      <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">
                        {l.label ?? l.type} <ExternalLink size={12} aria-hidden />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            {p.statusHistory.length > 0 && (
              <Card>
                <h2 className="mb-2 text-sm font-semibold">{t.common.status}</h2>
                <ol className="space-y-1 text-xs">
                  {p.statusHistory.map((h, i) => (
                    <li key={i} className="flex justify-between"><span>{status(h.status)}</span><span className="text-muted">{h.at.slice(0, 10)}</span></li>
                  ))}
                </ol>
              </Card>
            )}
            <Link href={`/${locale}/projects`} className="text-sm hover:underline">← {t.common.back}</Link>
          </aside>
        </div>
      </Section>
    </>
  );
}
