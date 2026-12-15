import type { getPublicMediaChannels } from "@/modules/analytics/public";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import { formatCompact, formatMoney } from "@/lib/currency/convert";
import { Badge, Card, DemoBadge } from "@/components/ui/primitives";

type Channel = Awaited<ReturnType<typeof getPublicMediaChannels>>[number];

export function ChannelCard({ c, locale, t, showFormats = true }: { c: Channel; locale: string; t: Dictionary; showFormats?: boolean }) {
  return (
    <Card demo={c.isDemo} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="outline">{c.platform}</Badge>
        {c.isDemo && <DemoBadge label={t.common.demo} />}
      </div>
      <h3 className="font-semibold">{c.name}</h3>
      <p className="text-xs text-muted">{[c.handle, c.topic, c.language?.toUpperCase()].filter(Boolean).join(" · ")}</p>
      <dl className="grid grid-cols-3 gap-2 border-t border-line pt-3 text-xs">
        <div>
          <dt className="text-muted">{t.common.audience}</dt>
          <dd className="font-medium">{c.audience !== null ? formatCompact(c.audience, locale) : t.common.notDisclosed}</dd>
        </div>
        <div>
          <dt className="text-muted">30d</dt>
          <dd>{c.growth30d !== null ? `${c.growth30d >= 0 ? "+" : ""}${formatCompact(c.growth30d, locale)}` : "—"}</dd>
        </div>
        <div>
          <dt className="text-muted">{t.pages.media.avgViews}</dt>
          <dd>{c.averageViews !== null ? formatCompact(c.averageViews, locale) : "—"}</dd>
        </div>
      </dl>
      {c.source && <p className="text-[11px] text-muted">{t.common.source}: {c.source}</p>}
      {showFormats && c.formats.length > 0 && (
        <ul className="space-y-1 border-t border-line pt-3 text-xs">
          {c.formats.map((f) => (
            <li key={f.id} className="flex justify-between gap-2">
              <span>{f.title}</span>
              <span className="tabular-nums">{f.price !== null && f.currency ? formatMoney(f.price, f.currency, locale) : t.common.onRequest}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
