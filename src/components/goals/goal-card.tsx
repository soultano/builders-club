import Link from "next/link";
import type { PublicGoal } from "@/modules/analytics/public";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import { formatMoney } from "@/lib/currency/convert";
import { Card, DemoBadge, ProgressBar } from "@/components/ui/primitives";

export type UsdRate = { rate: number; date: string; source: string } | null;

/** Secondary currency (UZS ↔ USD) using the latest stored rate. */
export function secondary(amount: number, currency: string, usd: UsdRate, locale: string) {
  if (!usd) return null;
  if (currency === "UZS") return formatMoney(amount / usd.rate, "USD", locale);
  if (currency === "USD") return formatMoney(amount * usd.rate, "UZS", locale);
  return null;
}

export function GoalCard({ g, locale, t, usd, detailed = false }: { g: PublicGoal; locale: string; t: Dictionary; usd: UsdRate; detailed?: boolean }) {
  const demo = g.isDemo;
  return (
    <Card demo={demo} className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted">{g.code}</p>
          <h3 className="mt-1 text-xl font-semibold">{g.title}</h3>
        </div>
        {g.isDemo && <DemoBadge label={t.common.demo} />}
      </div>
      {g.description && <p className="text-sm text-muted">{g.description}</p>}
      <div>
        <div className="mb-2 flex items-baseline justify-between text-sm">
          <span className="text-2xl font-semibold tabular-nums">{g.percent.toFixed(1)}%</span>
          <span className="text-muted">{t.common.completed}</span>
        </div>
        <ProgressBar percent={g.percent} label={g.title} />
      </div>
      <dl className="grid grid-cols-3 gap-2 text-xs">
        {[
          [t.common.target, g.target],
          [t.common.current, g.current],
          [t.common.remaining, g.remaining],
        ].map(([label, v]) => (
          <div key={label as string}>
            <dt className="text-muted">{label}</dt>
            <dd className="font-medium tabular-nums">{formatMoney(v as number, g.currency, locale)}</dd>
            <dd className="text-muted tabular-nums">{secondary(v as number, g.currency, usd, locale) ?? ""}</dd>
          </div>
        ))}
      </dl>
      {g.bySource && (
        <div className="border-t border-line pt-3">
          <p className="mb-2 text-xs uppercase tracking-wide text-muted">{t.common.contributions}</p>
          <ul className="space-y-1 text-xs">
            {Object.entries(g.bySource).map(([k, v]) => (
              <li key={k} className="flex justify-between gap-2">
                <span className="text-muted">{t.contributionSources[k as keyof Dictionary["contributionSources"]]}</span>
                <span className="tabular-nums">{formatMoney(v, g.currency, locale)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-muted">
        {t.common.estimatedCompletion}: {g.forecast ? `${g.forecast.estimatedCompletion.slice(0, 10)} (${g.forecast.basisDays}d)` : t.common.noForecast}
      </p>
      {usd && <p className="text-[11px] text-muted">USD/UZS {usd.rate.toLocaleString("en-US")} · {usd.source} · {usd.date}</p>}
      {!detailed && (
        <Link href={`/${locale}/goals/${g.slug}`} className="mt-auto text-sm font-medium hover:underline">
          {t.common.viewDetails} →
        </Link>
      )}
    </Card>
  );
}
