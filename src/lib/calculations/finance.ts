/**
 * PURE accounting rules — the single source of truth for how a ledger row
 * affects revenue, expenses, profit and cash. Used by the aggregation job
 * (which writes monthly_financial_summaries) and by admin analytics.
 * UI components must NEVER re-implement these rules.
 *
 * Rules (see docs/DATABASE_SCHEMA.md §Accounting):
 *  1. Revenue and profit are calculated separately: profit = revenue − expenses.
 *  2. TRANSFER and SAVINGS_ALLOCATION are internal: never revenue, never expense,
 *     and consolidated cash is unchanged.
 *  3. DONATION, FOUNDER_CONTRIBUTION, INVESTMENT bring cash in but are NOT revenue.
 *  4. Accrual (P&L) uses occurredAt; cash flow uses settledAt and only PAID rows.
 *  5. FAILED / CANCELLED rows and REJECTED-verification rows count nowhere.
 *  6. A reversal row (reversesId set) has the same type and a positive amount;
 *     its effect is negated, so original + reversal = 0. History is never edited.
 *  7. Amounts are aggregated in base currency using the rate stored on the row.
 */
import { Decimal, dec, type DecimalLike } from "@/lib/money/decimal";

export type TxType =
  | "REVENUE"
  | "EXPENSE"
  | "DONATION"
  | "FOUNDER_CONTRIBUTION"
  | "INVESTMENT"
  | "TRANSFER"
  | "SAVINGS_ALLOCATION";

export type LedgerRow = {
  id: string;
  type: TxType;
  amountBase: DecimalLike;
  projectId: string | null;
  counterpartyProjectId?: string | null;
  occurredAt: Date;
  settledAt: Date | null;
  paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED" | "CANCELLED";
  verificationStatus: "UNVERIFIED" | "VERIFIED" | "REJECTED";
  ledgerStatus: "POSTED" | "VOIDED";
  reversesId: string | null;
  isDemo?: boolean;
};

export type Effect = {
  revenue: Decimal;
  expenses: Decimal;
  donations: Decimal;
  founderContributions: Decimal;
  investments: Decimal;
  cashIn: Decimal;
  cashOut: Decimal;
};

const ZERO = () => new Decimal(0);
export const emptyEffect = (): Effect => ({
  revenue: ZERO(),
  expenses: ZERO(),
  donations: ZERO(),
  founderContributions: ZERO(),
  investments: ZERO(),
  cashIn: ZERO(),
  cashOut: ZERO(),
});

/** Does this row count at all? */
export function isCountable(row: LedgerRow): boolean {
  if (row.ledgerStatus !== "POSTED") return false;
  if (row.verificationStatus === "REJECTED") return false;
  if (row.paymentStatus === "FAILED" || row.paymentStatus === "CANCELLED") return false;
  return true;
}

export function isCashSettled(row: LedgerRow): boolean {
  return row.settledAt !== null && (row.paymentStatus === "PAID" || row.paymentStatus === "REFUNDED");
}

/**
 * Effect of one row from the perspective of `scope`:
 *  - "consolidated": the whole ecosystem (internal flows cancel out)
 *  - a projectId: that project's own books (transfers move cash between projects)
 */
export function rowEffect(row: LedgerRow, scope: "consolidated" | string = "consolidated"): Effect {
  const e = emptyEffect();
  if (!isCountable(row)) return e;
  const sign = row.reversesId ? -1 : 1;
  const amt = dec(row.amountBase).mul(sign);
  const cash = isCashSettled(row);
  const inScope = scope === "consolidated" || row.projectId === scope;

  switch (row.type) {
    case "REVENUE":
      if (!inScope) return e;
      e.revenue = amt;
      if (cash) e.cashIn = amt;
      break;
    case "EXPENSE":
      if (!inScope) return e;
      e.expenses = amt;
      if (cash) e.cashOut = amt;
      break;
    case "DONATION":
      if (!inScope) return e;
      e.donations = amt;
      if (cash) e.cashIn = amt;
      break;
    case "FOUNDER_CONTRIBUTION":
      if (!inScope) return e;
      e.founderContributions = amt;
      if (cash) e.cashIn = amt;
      break;
    case "INVESTMENT":
      if (!inScope) return e;
      e.investments = amt;
      if (cash) e.cashIn = amt;
      break;
    case "TRANSFER":
      // Internal: consolidated effect is zero. projectId = destination, counterparty = source.
      if (scope === "consolidated" || !cash) return e;
      if (row.projectId === scope) e.cashIn = amt;
      else if (row.counterpartyProjectId === scope) e.cashOut = amt;
      break;
    case "SAVINGS_ALLOCATION":
      // Earmarking money already owned (e.g. for a goal). Not P&L, not cash flow.
      break;
  }
  return e;
}

export function addEffects(a: Effect, b: Effect): Effect {
  return {
    revenue: a.revenue.plus(b.revenue),
    expenses: a.expenses.plus(b.expenses),
    donations: a.donations.plus(b.donations),
    founderContributions: a.founderContributions.plus(b.founderContributions),
    investments: a.investments.plus(b.investments),
    cashIn: a.cashIn.plus(b.cashIn),
    cashOut: a.cashOut.plus(b.cashOut),
  };
}

export type Totals = Effect & { netProfit: Decimal; netCashFlow: Decimal };

export function finalize(e: Effect): Totals {
  return { ...e, netProfit: e.revenue.minus(e.expenses), netCashFlow: e.cashIn.minus(e.cashOut) };
}

export function computeTotals(rows: LedgerRow[], scope: "consolidated" | string = "consolidated"): Totals {
  return finalize(rows.reduce((acc, r) => addEffects(acc, rowEffect(r, scope)), emptyEffect()));
}

export function monthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthStart(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}

export type MonthlyBucket = Totals & {
  month: string;
  transactionCount: number;
  verifiedCount: number;
  hasDemoData: boolean;
};

/**
 * Bucket rows by month. P&L fields by occurredAt, cash fields by settledAt —
 * so a January invoice paid in February shows revenue in Jan, cash in Feb.
 */
export function bucketByMonth(rows: LedgerRow[], scope: "consolidated" | string = "consolidated"): Map<string, MonthlyBucket> {
  const map = new Map<string, MonthlyBucket>();
  const get = (k: string) => {
    let b = map.get(k);
    if (!b) {
      b = { ...finalize(emptyEffect()), month: k, transactionCount: 0, verifiedCount: 0, hasDemoData: false };
      map.set(k, b);
    }
    return b;
  };
  for (const r of rows) {
    const eff = rowEffect(r, scope);
    const accrual = get(monthKey(r.occurredAt));
    accrual.revenue = accrual.revenue.plus(eff.revenue);
    accrual.expenses = accrual.expenses.plus(eff.expenses);
    accrual.donations = accrual.donations.plus(eff.donations);
    accrual.founderContributions = accrual.founderContributions.plus(eff.founderContributions);
    accrual.investments = accrual.investments.plus(eff.investments);
    accrual.transactionCount += 1;
    if (r.verificationStatus === "VERIFIED") accrual.verifiedCount += 1;
    if (r.isDemo) accrual.hasDemoData = true;
    if (r.settledAt && (!eff.cashIn.isZero() || !eff.cashOut.isZero())) {
      const cashB = get(monthKey(r.settledAt));
      cashB.cashIn = cashB.cashIn.plus(eff.cashIn);
      cashB.cashOut = cashB.cashOut.plus(eff.cashOut);
      if (r.isDemo) cashB.hasDemoData = true;
    }
  }
  for (const b of map.values()) {
    b.netProfit = b.revenue.minus(b.expenses);
    b.netCashFlow = b.cashIn.minus(b.cashOut);
  }
  return map;
}

/** Monthly recurring revenue: average of recurring REVENUE rows in the last full month. */
export function mrr(rows: (LedgerRow & { isRecurring: boolean })[], asOf = new Date()): Decimal {
  const prev = new Date(Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth() - 1, 1));
  const key = monthKey(prev);
  return rows
    .filter((r) => r.type === "REVENUE" && r.isRecurring && monthKey(r.occurredAt) === key)
    .reduce((acc, r) => acc.plus(rowEffect(r).revenue), new Decimal(0));
}

export type Period = "7d" | "30d" | "90d" | "12m" | "all";
export const PERIODS: Period[] = ["7d", "30d", "90d", "12m", "all"];

export function periodRange(p: Period, now = new Date()): { from: Date | null; to: Date } {
  const to = now;
  const day = 24 * 60 * 60 * 1000;
  switch (p) {
    case "7d":
      return { from: new Date(now.getTime() - 7 * day), to };
    case "30d":
      return { from: new Date(now.getTime() - 30 * day), to };
    case "90d":
      return { from: new Date(now.getTime() - 90 * day), to };
    case "12m":
      return { from: new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), 1)), to };
    case "all":
      return { from: null, to };
  }
}

export function parsePeriod(v: unknown, fallback: Period = "12m"): Period {
  return PERIODS.includes(v as Period) ? (v as Period) : fallback;
}
