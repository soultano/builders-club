import Link from "next/link";
import { PERIODS, type Period } from "@/lib/calculations/finance";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import { cx } from "@/components/ui/primitives";

export function PeriodFilter({ current, basePath, t, anchor }: { current: Period; basePath: string; t: Dictionary; anchor?: string }) {
  return (
    <nav aria-label="Period" className="flex flex-wrap gap-1 rounded-card border border-line p-1 text-xs">
      {PERIODS.map((p) => (
        <Link
          key={p}
          href={`${basePath}?period=${p}${anchor ? `#${anchor}` : ""}`}
          scroll={false}
          aria-current={p === current ? "true" : undefined}
          className={cx("rounded px-2.5 py-1", p === current ? "bg-accent text-accent-fg" : "text-muted hover:bg-surface")}
        >
          {t.periods[p]}
        </Link>
      ))}
    </nav>
  );
}
