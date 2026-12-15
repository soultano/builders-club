import Link from "next/link";
import { ActionForm } from "@/components/admin/action-form";
import { AdminPageTitle } from "@/components/admin/page-title";
import { Card } from "@/components/ui/primitives";
import { requirePageUser } from "@/lib/auth/guard";
import { getDisclosureSettings } from "@/modules/analytics/public";
import { BASE_CURRENCY } from "@/modules/finance/service";
import { saveDisclosureAction } from "./actions";

const FIGURES = [
  ["revenue", "Public revenue"],
  ["expenses", "Public expenses"],
  ["netProfit", "Public net profit"],
  ["projectMetrics", "Public project metrics (users, audience)"],
  ["donations", "Public donations"],
  ["goalContributions", "Public goal contributions"],
] as const;

export default async function SettingsPage() {
  await requirePageUser("settings.write");
  const s = await getDisclosureSettings();
  return (
    <>
      <AdminPageTitle title="Settings" description={`Reporting base currency: ${BASE_CURRENCY} (env BASE_CURRENCY). Exchange rates, currencies and categories are managed under Finance setup.`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Public financial disclosure</h2>
          <p className="mb-4 mt-1 text-sm text-muted">FULL = totals, time series and per-project figures (only for projects whose own disclosure is FULL). AGGREGATED = period totals only. PRIVATE = hidden. Client names, contracts, bank details and private descriptions are never published.</p>
          <ActionForm action={saveDisclosureAction}>
            {FIGURES.map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-4">
                <label htmlFor={key} className="text-sm">{label}</label>
                <select id={key} name={key} defaultValue={s[key]} className="rounded-card border border-line px-2 py-1 text-sm">
                  {["FULL", "AGGREGATED", "PRIVATE"].map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
            ))}
            <p className="text-xs text-muted">DEMO rows are always labelled publicly. Remove them before launch with <code>npm run db:purge-demo</code>.</p>
          </ActionForm>
        </Card>
        <Card>
          <h2 className="font-semibold">Finance setup</h2>
          <ul className="mt-3 space-y-1 text-sm underline">
            {["exchange-rates", "currencies", "revenue-sources", "expense-categories", "financial-categories", "budgets"].map((k) => <li key={k}><Link href={`/admin/${k}`}>{k}</Link></li>)}
          </ul>
          <h2 className="mt-6 font-semibold">Taxonomies</h2>
          <ul className="mt-3 space-y-1 text-sm underline">
            {["project-categories", "goal-categories", "media-platforms", "content-categories", "tags", "translations"].map((k) => <li key={k}><Link href={`/admin/${k}`}>{k}</Link></li>)}
          </ul>
        </Card>
      </div>
    </>
  );
}
