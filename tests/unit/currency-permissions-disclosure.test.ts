import { describe, expect, it } from "vitest";
import { findRate } from "@/lib/currency/convert";
import { can, canAssignRole, permissionsFor } from "@/lib/permissions";
import { buildPublicBreakdown, showBreakdown, showSeries, showTotal } from "@/lib/calculations/disclosure";
import { transactionInputSchema } from "@/modules/finance/schemas";

describe("currency", () => {
  const rates = [
    { base: "USD", quote: "UZS", rate: "12000", date: "2026-01-01" },
    { base: "USD", quote: "UZS", rate: "12500", date: "2026-06-01" },
    { base: "EUR", quote: "UZS", rate: "13500", date: "2026-06-01" },
  ];
  it("uses the latest rate on or before the date", () => {
    expect(findRate(rates, "USD", "UZS", new Date("2026-03-01"))!.toString()).toBe("12000");
    expect(findRate(rates, "USD", "UZS", new Date("2026-07-01"))!.toString()).toBe("12500");
  });
  it("inverts and crosses through a pivot", () => {
    expect(findRate(rates, "UZS", "USD", new Date("2026-07-01"))!.toFixed(8)).toBe((1 / 12500).toFixed(8));
    expect(findRate(rates, "EUR", "USD", new Date("2026-07-01"))!.toFixed(4)).toBe("1.0800");
  });
  it("returns null when no rate exists", () => {
    expect(findRate(rates, "RUB", "UZS", new Date("2026-07-01"))).toBeNull();
    expect(findRate(rates, "USD", "UZS", new Date("2025-01-01"))).toBeNull();
  });
});

describe("permissions", () => {
  it("founders (SUPER_ADMIN) have everything", () => {
    expect(can(["SUPER_ADMIN"], "finance.approve")).toBe(true);
    expect(can(["SUPER_ADMIN"], "users.write")).toBe(true);
  });
  it("editors cannot touch finance; viewers cannot write", () => {
    expect(can(["EDITOR"], "finance.write")).toBe(false);
    expect(can(["EDITOR"], "content.publish")).toBe(true);
    expect([...permissionsFor(["VIEWER"])].some((p) => p.endsWith(".write"))).toBe(false);
  });
  it("analysts read but never write", () => {
    expect(can(["ANALYST"], "finance.read")).toBe(true);
    expect([...permissionsFor(["ANALYST"])].some((p) => /write|approve|verify|publish|delete/.test(p))).toBe(false);
  });
  it("only SUPER_ADMIN can grant SUPER_ADMIN/ADMIN", () => {
    expect(canAssignRole(["ADMIN"], "SUPER_ADMIN")).toBe(false);
    expect(canAssignRole(["ADMIN"], "EDITOR")).toBe(true);
    expect(canAssignRole(["SUPER_ADMIN"], "ADMIN")).toBe(true);
    expect(canAssignRole(["FINANCE_MANAGER"], "VIEWER")).toBe(false);
  });
  it("unknown roles grant nothing", () => {
    expect(permissionsFor(["HACKER"]).size).toBe(0);
  });
});

describe("public disclosure", () => {
  it("levels gate totals, series and breakdowns", () => {
    expect([showTotal("FULL"), showSeries("FULL"), showBreakdown("FULL")]).toEqual([true, true, true]);
    expect([showTotal("AGGREGATED"), showSeries("AGGREGATED"), showBreakdown("AGGREGATED")]).toEqual([true, false, false]);
    expect([showTotal("PRIVATE"), showSeries("PRIVATE")]).toEqual([false, false]);
  });
  it("private / non-public projects only appear in Undisclosed", () => {
    const b = buildPublicBreakdown([
      { projectId: "1", name: "Open", slug: "open", visibility: "PUBLIC", disclosure: "FULL", categorySlug: "c", categoryName: "C", value: 100 },
      { projectId: "2", name: "Agg", slug: "agg", visibility: "PUBLIC", disclosure: "AGGREGATED", categorySlug: "c", categoryName: "C", value: 50 },
      { projectId: "3", name: "Secret", slug: "secret", visibility: "PUBLIC", disclosure: "PRIVATE", categorySlug: "c", categoryName: "C", value: 70 },
      { projectId: "4", name: "Hidden", slug: "hidden", visibility: "PRIVATE", disclosure: "FULL", categorySlug: "c", categoryName: "C", value: 30 },
    ]);
    expect(b.projects.map((p) => p.slug)).toEqual(["open"]);
    expect(b.categories[0].value).toBe(150);
    expect(b.undisclosed).toBe(100);
    expect(JSON.stringify(b)).not.toContain("Secret");
    expect(JSON.stringify(b)).not.toContain("Hidden");
  });
});

describe("transaction input validation", () => {
  const base = { type: "REVENUE", amount: "100", currency: "usd", occurredAt: "2026-05-01" };
  it("accepts a valid revenue row and normalises currency", () => {
    const r = transactionInputSchema.parse(base);
    expect(r.currency).toBe("USD");
    expect(r.settledAt).toBeInstanceOf(Date); // PAID defaults settledAt to occurredAt
  });
  it("rejects non-positive or malformed amounts", () => {
    expect(transactionInputSchema.safeParse({ ...base, amount: "0" }).success).toBe(false);
    expect(transactionInputSchema.safeParse({ ...base, amount: "-5" }).success).toBe(false);
    expect(transactionInputSchema.safeParse({ ...base, amount: "1e9" }).success).toBe(false);
  });
  it("requires two different projects for transfers", () => {
    expect(transactionInputSchema.safeParse({ ...base, type: "TRANSFER", projectId: "a" }).success).toBe(false);
    expect(transactionInputSchema.safeParse({ ...base, type: "TRANSFER", projectId: "a", counterpartyProjectId: "a" }).success).toBe(false);
    expect(transactionInputSchema.safeParse({ ...base, type: "TRANSFER", projectId: "a", counterpartyProjectId: "b" }).success).toBe(true);
  });
  it("rejects category/type mismatches", () => {
    expect(transactionInputSchema.safeParse({ ...base, expenseCategoryId: "x" }).success).toBe(false);
  });
});
