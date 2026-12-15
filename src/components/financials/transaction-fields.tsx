import { TRANSACTION_TYPES } from "@/modules/finance/schemas";

type Opt = { id: string; name: string };
function L({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return <label htmlFor={htmlFor} className="text-sm font-medium">{children}</label>;
}

const input = "w-full rounded-card border border-line bg-bg px-3 py-2 text-sm";

/** Ledger entry fields (used by "new" and "correct" forms). */
export function TransactionFields({ options, defaults }: { options: { projects: Opt[]; revenueSources: Opt[]; expenseCategories: Opt[]; financialCategories: Opt[] }; defaults?: Record<string, unknown> }) {
  const d = (k: string) => (defaults?.[k] === null || defaults?.[k] === undefined ? "" : defaults[k] instanceof Date ? (defaults[k] as Date).toISOString().slice(0, 10) : String(defaults[k]));
  return (
    <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
      <div className="space-y-1"><L htmlFor="type">Type *</L>
        <select id="type" name="type" defaultValue={d("type") || "REVENUE"} className={input} required>{TRANSACTION_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        <p className="text-xs text-muted">DONATION / FOUNDER_CONTRIBUTION / INVESTMENT are cash-in but never revenue. TRANSFER &amp; SAVINGS_ALLOCATION are internal.</p>
      </div>
      <div className="space-y-1"><L htmlFor="projectId">Project (empty = ecosystem level; TRANSFER: destination)</L>
        <select id="projectId" name="projectId" defaultValue={d("projectId")} className={input}><option value="">—</option>{options.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      </div>
      <div className="space-y-1"><L htmlFor="amount">Amount (original currency) *</L><input id="amount" name="amount" inputMode="decimal" defaultValue={d("amount")} className={input} required /></div>
      <div className="space-y-1"><L htmlFor="currency">Currency *</L>
        <select id="currency" name="currency" defaultValue={d("currency") || "UZS"} className={input}>{["UZS", "USD", "EUR", "RUB", "USDT"].map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <div className="space-y-1"><L htmlFor="occurredAt">Accounting date *</L><input id="occurredAt" name="occurredAt" type="date" defaultValue={d("occurredAt") || new Date().toISOString().slice(0, 10)} className={input} required /></div>
      <div className="space-y-1"><L htmlFor="settledAt">Cash settlement date (empty = unpaid)</L><input id="settledAt" name="settledAt" type="date" defaultValue={d("settledAt")} className={input} /></div>
      <div className="space-y-1"><L htmlFor="paymentStatus">Payment status</L>
        <select id="paymentStatus" name="paymentStatus" defaultValue={d("paymentStatus") || "PAID"} className={input}>{["PAID", "PENDING", "FAILED", "REFUNDED", "CANCELLED"].map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <div className="space-y-1"><L htmlFor="exchangeRate">Rate override (→ base currency)</L><input id="exchangeRate" name="exchangeRate" inputMode="decimal" placeholder="auto from exchange_rates" className={input} /></div>
      <div className="space-y-1"><L htmlFor="revenueSourceId">Revenue source (REVENUE only)</L>
        <select id="revenueSourceId" name="revenueSourceId" defaultValue={d("revenueSourceId")} className={input}><option value="">—</option>{options.revenueSources.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      </div>
      <div className="space-y-1"><L htmlFor="expenseCategoryId">Expense category (EXPENSE only)</L>
        <select id="expenseCategoryId" name="expenseCategoryId" defaultValue={d("expenseCategoryId")} className={input}><option value="">—</option>{options.expenseCategories.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      </div>
      <div className="space-y-1"><L htmlFor="financialCategoryId">Financial category</L>
        <select id="financialCategoryId" name="financialCategoryId" defaultValue={d("financialCategoryId")} className={input}><option value="">—</option>{options.financialCategories.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      </div>
      <div className="space-y-1"><L htmlFor="counterpartyProjectId">TRANSFER source project</L>
        <select id="counterpartyProjectId" name="counterpartyProjectId" defaultValue={d("counterpartyProjectId")} className={input}><option value="">—</option>{options.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      </div>
      <div className="space-y-1"><L htmlFor="source">Source label</L><input id="source" name="source" defaultValue={d("source")} className={input} /></div>
      <div className="space-y-1"><L htmlFor="externalProvider">External provider</L><input id="externalProvider" name="externalProvider" defaultValue={d("externalProvider")} placeholder="payme, click, bank…" className={input} /></div>
      <div className="space-y-1"><L htmlFor="externalReference">External reference</L><input id="externalReference" name="externalReference" defaultValue={d("externalReference")} className={input} /></div>
      <div className="flex items-center gap-2 self-end"><input id="isRecurring" name="isRecurring" type="checkbox" defaultChecked={defaults?.isRecurring === true} /><L htmlFor="isRecurring">Recurring</L></div>
      <div className="space-y-1"><L htmlFor="recurrenceRule">Recurrence</L><input id="recurrenceRule" name="recurrenceRule" defaultValue={d("recurrenceRule")} placeholder="MONTHLY" className={input} /></div>
      <div className="space-y-1 sm:col-span-2"><L htmlFor="description">Private description (never published)</L><textarea id="description" name="description" defaultValue={d("description")} rows={2} className={input} /></div>
      <div className="space-y-1 sm:col-span-2"><L htmlFor="publicDescription">Public description (optional, may appear in reports)</L><input id="publicDescription" name="publicDescription" defaultValue={d("publicDescription")} className={input} /></div>
    </div>
  );
}
