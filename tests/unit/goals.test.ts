import { describe, expect, it } from "vitest";
import { computeGoalProgress, findDoubleCounting, type ContributionRow } from "@/lib/calculations/goals";

const now = new Date("2026-12-15T00:00:00Z");
const c = (amount: string, daysAgo: number, p: Partial<ContributionRow> = {}): ContributionRow => ({
  source: "FOUNDER",
  amountGoalCurrency: amount,
  contributedAt: new Date(now.getTime() - daysAgo * 86_400_000),
  verification: "VERIFIED",
  ...p,
});

describe("goal progress", () => {
  it("computes current, remaining and percent", () => {
    const p = computeGoalProgress("195000000", [c("48750000", 10)], now);
    expect(p.current.toString()).toBe("48750000");
    expect(p.remaining.toString()).toBe("146250000");
    expect(p.percent).toBe(25);
  });

  it("keeps sources separate and excludes rejected", () => {
    const p = computeGoalProgress("1000", [c("100", 5, { source: "BUSINESS_REVENUE" }), c("50", 5, { source: "EXTERNAL_DONATION" }), c("999", 5, { verification: "REJECTED" })], now);
    expect(p.current.toString()).toBe("150");
    expect(p.bySource.BUSINESS_REVENUE.toString()).toBe("100");
    expect(p.bySource.EXTERNAL_DONATION.toString()).toBe("50");
    expect(p.bySource.FOUNDER.toString()).toBe("0");
  });

  it("caps percent at 100 and remaining at 0", () => {
    const p = computeGoalProgress("100", [c("150", 1)], now);
    expect(p.percent).toBe(100);
    expect(p.remaining.toString()).toBe("0");
  });

  it("returns no forecast without enough data", () => {
    expect(computeGoalProgress("1000", [c("10", 5), c("10", 3)], now).forecast).toBeNull();
    expect(computeGoalProgress("1000", [c("10", 5), c("10", 3), c("10", 1)], now).forecast).toBeNull(); // span < 30 days
  });

  it("forecasts linearly when supported by ≥3 contributions over ≥30 days", () => {
    const p = computeGoalProgress("1000", [c("100", 60), c("100", 30), c("100", 1)], now);
    expect(p.forecast).not.toBeNull();
    // 300 over 60 days = 5/day → remaining 700 → 140 days
    const days = (p.forecast!.estimatedCompletion.getTime() - now.getTime()) / 86_400_000;
    expect(Math.round(days)).toBe(140);
  });

  it("detects the same money counted twice", () => {
    const errs = findDoubleCounting([
      { ...c("1", 1), id: "a", transactionId: "tx1" },
      { ...c("1", 1), id: "b", transactionId: "tx1" },
      { ...c("1", 1), id: "c", donationId: "d1" },
    ]);
    expect(errs).toHaveLength(1);
  });
});
