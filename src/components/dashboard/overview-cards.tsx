import type { Dictionary } from "@/lib/i18n/get-dictionary";
import { formatCompact, formatMoney } from "@/lib/currency/convert";
import { Stat } from "@/components/ui/primitives";

type CardDTO = { key: string; value: number | null; unit: string; source: string; lastUpdated: string | null };

export function OverviewCards({ cards, isDemo, locale, t }: { cards: CardDTO[]; isDemo: boolean; locale: string; t: Dictionary }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => {
        const label = t.home.overviewCards[c.key as keyof Dictionary["home"]["overviewCards"]] ?? c.key;
        const money = c.unit !== "count" && c.unit !== "people";
        const value = c.value === null ? t.common.notDisclosed : money ? formatMoney(c.value, c.unit, locale) : formatCompact(c.value, locale);
        return (
          <Stat
            key={c.key}
            label={label}
            value={value}
            demo={isDemo && c.value !== null}
            footnote={
              <>
                {t.common.source}: {c.source}
                <br />
                {t.common.lastUpdated}: {c.lastUpdated ? c.lastUpdated.slice(0, 16).replace("T", " ") : "—"}
              </>
            }
          />
        );
      })}
    </div>
  );
}
