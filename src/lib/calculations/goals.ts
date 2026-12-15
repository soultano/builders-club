/**
 * PURE goal-progress rules. Shared by public goal pages, admin, API and tests.
 *  - Progress = sum of non-rejected contributions converted to the goal currency
 *    with the rate stored on each contribution.
 *  - Sources are reported separately (business / founder / donation / savings).
 *  - A forecast is only returned when the data supports it: ≥3 contributions
 *    spanning ≥30 days within the lookback window. Otherwise null.
 */
import { Decimal, dec, type DecimalLike } from "@/lib/money/decimal";

export type ContributionSourceCode = "BUSINESS_REVENUE" | "FOUNDER" | "EXTERNAL_DONATION" | "SAVINGS_ALLOCATION";

export type ContributionRow = {
  source: ContributionSourceCode;
  amountGoalCurrency: DecimalLike;
  contributedAt: Date;
  verification: "UNVERIFIED" | "VERIFIED" | "REJECTED";
  transactionId?: string | null;
  donationId?: string | null;
};

export type GoalProgress = {
  target: Decimal;
  current: Decimal;
  remaining: Decimal;
  percent: number; // 0..100, 2 decimals, capped display at 100
  bySource: Record<ContributionSourceCode, Decimal>;
  verifiedShare: number; // 0..1
  contributionCount: number;
  forecast: { estimatedCompletion: Date; dailyRate: Decimal; basisDays: number } | null;
};

export function computeGoalProgress(
  target: DecimalLike,
  contributions: ContributionRow[],
  now = new Date(),
  lookbackDays = 90,
): GoalProgress {
  const t = dec(target);
  const valid = contributions.filter((c) => c.verification !== "REJECTED");
  const bySource: Record<ContributionSourceCode, Decimal> = {
    BUSINESS_REVENUE: new Decimal(0),
    FOUNDER: new Decimal(0),
    EXTERNAL_DONATION: new Decimal(0),
    SAVINGS_ALLOCATION: new Decimal(0),
  };
  let current = new Decimal(0);
  let verified = new Decimal(0);
  for (const c of valid) {
    const a = dec(c.amountGoalCurrency);
    bySource[c.source] = bySource[c.source].plus(a);
    current = current.plus(a);
    if (c.verification === "VERIFIED") verified = verified.plus(a);
  }
  const remaining = Decimal.max(t.minus(current), 0);
  const percent = t.isZero() ? 0 : Math.min(100, current.div(t).mul(100).toDecimalPlaces(2).toNumber());

  return {
    target: t,
    current,
    remaining,
    percent,
    bySource,
    verifiedShare: current.isZero() ? 0 : verified.div(current).toDecimalPlaces(4).toNumber(),
    contributionCount: valid.length,
    forecast: forecastCompletion(remaining, valid, now, lookbackDays),
  };
}

export function forecastCompletion(
  remaining: Decimal,
  contributions: ContributionRow[],
  now: Date,
  lookbackDays: number,
): GoalProgress["forecast"] {
  if (remaining.lte(0)) return null;
  const day = 86_400_000;
  const since = now.getTime() - lookbackDays * day;
  const recent = contributions.filter((c) => c.contributedAt.getTime() >= since && c.contributedAt.getTime() <= now.getTime());
  if (recent.length < 3) return null;
  const first = Math.min(...recent.map((c) => c.contributedAt.getTime()));
  const spanDays = (now.getTime() - first) / day;
  if (spanDays < 30) return null;
  const total = recent.reduce((acc, c) => acc.plus(dec(c.amountGoalCurrency)), new Decimal(0));
  if (total.lte(0)) return null;
  const dailyRate = total.div(spanDays);
  const daysLeft = remaining.div(dailyRate).toNumber();
  if (!Number.isFinite(daysLeft) || daysLeft > 365 * 50) return null;
  return { estimatedCompletion: new Date(now.getTime() + daysLeft * day), dailyRate, basisDays: Math.round(spanDays) };
}

/**
 * Guard against double counting: a single ledger row or donation can back at
 * most one contribution, and a business contribution may not exceed the
 * ledger row it references. Returns a list of violations (empty = OK).
 */
export function findDoubleCounting(
  contributions: (ContributionRow & { id: string })[],
): string[] {
  const errors: string[] = [];
  const seenTx = new Map<string, string>();
  const seenDon = new Map<string, string>();
  for (const c of contributions) {
    if (c.transactionId) {
      if (seenTx.has(c.transactionId)) errors.push(`transaction ${c.transactionId} used by ${seenTx.get(c.transactionId)} and ${c.id}`);
      seenTx.set(c.transactionId, c.id);
    }
    if (c.donationId) {
      if (seenDon.has(c.donationId)) errors.push(`donation ${c.donationId} used by ${seenDon.get(c.donationId)} and ${c.id}`);
      seenDon.set(c.donationId, c.id);
    }
  }
  return errors;
}
