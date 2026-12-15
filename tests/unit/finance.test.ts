import { describe, expect, it } from "vitest";
import { bucketByMonth, computeTotals, mrr, rowEffect, type LedgerRow } from "@/lib/calculations/finance";

let n = 0;
const row = (p: Partial<LedgerRow> & Pick<LedgerRow, "type" | "amountBase">): LedgerRow => ({
  id: `t${++n}`,
  projectId: "A",
  counterpartyProjectId: null,
  occurredAt: new Date("2026-03-10T00:00:00Z"),
  settledAt: new Date("2026-03-10T00:00:00Z"),
  paymentStatus: "PAID",
  verificationStatus: "VERIFIED",
  ledgerStatus: "POSTED",
  reversesId: null,
  ...p,
});

describe("accounting rules", () => {
  it("revenue and profit are calculated separately", () => {
    const t = computeTotals([row({ type: "REVENUE", amountBase: "1000" }), row({ type: "EXPENSE", amountBase: "300" })]);
    expect(t.revenue.toString()).toBe("1000");
    expect(t.expenses.toString()).toBe("300");
    expect(t.netProfit.toString()).toBe("700");
  });

  it("internal transfers never inflate consolidated revenue or cash", () => {
    const t = computeTotals([row({ type: "REVENUE", amountBase: "500" }), row({ type: "TRANSFER", amountBase: "10000", projectId: "B", counterpartyProjectId: "A" })]);
    expect(t.revenue.toString()).toBe("500");
    expect(t.cashIn.toString()).toBe("500");
    expect(t.cashOut.toString()).toBe("0");
  });

  it("transfers move cash between projects at project level", () => {
    const tr = row({ type: "TRANSFER", amountBase: "200", projectId: "B", counterpartyProjectId: "A" });
    expect(rowEffect(tr, "B").cashIn.toString()).toBe("200");
    expect(rowEffect(tr, "A").cashOut.toString()).toBe("200");
    expect(rowEffect(tr, "B").revenue.toString()).toBe("0");
  });

  it("donations, founder contributions and investments are cash-in but not revenue", () => {
    const t = computeTotals([
      row({ type: "DONATION", amountBase: "50" }),
      row({ type: "FOUNDER_CONTRIBUTION", amountBase: "700" }),
      row({ type: "INVESTMENT", amountBase: "5000" }),
    ]);
    expect(t.revenue.toString()).toBe("0");
    expect(t.netProfit.toString()).toBe("0");
    expect(t.donations.toString()).toBe("50");
    expect(t.cashIn.toString()).toBe("5750");
  });

  it("savings allocations affect neither P&L nor cash", () => {
    const t = computeTotals([row({ type: "SAVINGS_ALLOCATION", amountBase: "999" })]);
    expect(t.revenue.isZero() && t.expenses.isZero() && t.cashIn.isZero() && t.cashOut.isZero()).toBe(true);
  });

  it("a reversal cancels the original without editing it", () => {
    const orig = row({ type: "REVENUE", amountBase: "400" });
    const rev = row({ type: "REVENUE", amountBase: "400", reversesId: orig.id });
    const t = computeTotals([orig, rev]);
    expect(t.revenue.toString()).toBe("0");
    expect(t.cashIn.toString()).toBe("0");
  });

  it("pending revenue counts for accrual profit but not cash flow", () => {
    const t = computeTotals([row({ type: "REVENUE", amountBase: "300", paymentStatus: "PENDING", settledAt: null })]);
    expect(t.revenue.toString()).toBe("300");
    expect(t.cashIn.toString()).toBe("0");
  });

  it("failed, cancelled, rejected and voided rows count nowhere", () => {
    const t = computeTotals([
      row({ type: "REVENUE", amountBase: "1", paymentStatus: "FAILED" }),
      row({ type: "REVENUE", amountBase: "1", paymentStatus: "CANCELLED" }),
      row({ type: "REVENUE", amountBase: "1", verificationStatus: "REJECTED" }),
      row({ type: "REVENUE", amountBase: "1", ledgerStatus: "VOIDED" }),
    ]);
    expect(t.revenue.toString()).toBe("0");
  });

  it("decimal arithmetic has no float drift", () => {
    const t = computeTotals([row({ type: "REVENUE", amountBase: "0.1" }), row({ type: "REVENUE", amountBase: "0.2" })]);
    expect(t.revenue.toString()).toBe("0.3");
  });

  it("buckets accrual by occurredAt and cash by settledAt", () => {
    const m = bucketByMonth([row({ type: "REVENUE", amountBase: "100", occurredAt: new Date("2026-01-20Z"), settledAt: new Date("2026-02-03Z") })]);
    expect(m.get("2026-01")!.revenue.toString()).toBe("100");
    expect(m.get("2026-01")!.cashIn.toString()).toBe("0");
    expect(m.get("2026-02")!.cashIn.toString()).toBe("100");
    expect(m.get("2026-02")!.revenue.toString()).toBe("0");
  });

  it("project scope excludes other projects and ecosystem rows", () => {
    const rows = [row({ type: "REVENUE", amountBase: "10", projectId: "A" }), row({ type: "REVENUE", amountBase: "20", projectId: "B" }), row({ type: "EXPENSE", amountBase: "5", projectId: null })];
    expect(computeTotals(rows, "A").revenue.toString()).toBe("10");
    expect(computeTotals(rows).revenue.toString()).toBe("30");
    expect(computeTotals(rows).expenses.toString()).toBe("5");
  });

  it("MRR sums recurring revenue of the last full month only", () => {
    const asOf = new Date("2026-04-15Z");
    const v = mrr(
      [
        { ...row({ type: "REVENUE", amountBase: "30", occurredAt: new Date("2026-03-05Z") }), isRecurring: true },
        { ...row({ type: "REVENUE", amountBase: "99", occurredAt: new Date("2026-03-06Z") }), isRecurring: false },
        { ...row({ type: "REVENUE", amountBase: "40", occurredAt: new Date("2026-02-05Z") }), isRecurring: true },
      ],
      asOf,
    );
    expect(v.toString()).toBe("30");
  });
});
