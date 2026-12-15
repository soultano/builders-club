/**
 * Integration tests against the real database (DATABASE_URL). Creates rows
 * tagged with a unique marker and removes them afterwards.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/database/client";
import { createTransaction, reverseTransaction, proposeTransaction, approveProposal, FinanceError } from "@/modules/finance/service";
import { computeTotals } from "@/lib/calculations/finance";
import { getPublicFinancials, getPublicProjects } from "@/modules/analytics/public";
import { encryptSecret, decryptSecret } from "@/lib/security/crypto";
import { formSchema } from "@/modules/admin/crud";
import { getResource } from "@/modules/admin/resources";
import { runHook } from "@/modules/admin/hooks";

const marker = `itest-${Date.now()}`;
let userId: string;
let projectA: string;
let projectB: string;

beforeAll(async () => {
  const u = await db.user.findFirstOrThrow({ where: { email: "takhir@builders.club" } });
  userId = u.id;
  projectA = (await db.project.create({ data: { slug: `${marker}-a`, name: `${marker} A`, visibility: "PRIVATE", financialDisclosure: "PRIVATE" } })).id;
  projectB = (await db.project.create({ data: { slug: `${marker}-b`, name: `${marker} B`, visibility: "PRIVATE", financialDisclosure: "PRIVATE" } })).id;
});

afterAll(async () => {
  const txs = await db.financialTransaction.findMany({ where: { projectId: { in: [projectA, projectB] } }, select: { id: true } });
  await db.financialTransaction.updateMany({ where: { id: { in: txs.map((t) => t.id) } }, data: { reversesId: null } });
  await db.financialTransaction.deleteMany({ where: { id: { in: txs.map((t) => t.id) } } });
  await db.financialTransactionProposal.deleteMany({ where: { proposedBy: `ai:${marker}` } });
  await db.project.deleteMany({ where: { id: { in: [projectA, projectB] } } });
  await db.$disconnect();
});

const scoped = async () =>
  (await db.financialTransaction.findMany({ where: { projectId: { in: [projectA, projectB] } } })).map((r) => ({ ...r, amountBase: r.amountBase.toString() }));

describe("ledger (database)", () => {
  it("records a USD transaction preserving original amount, currency and rate", async () => {
    const tx = await createTransaction({ projectId: projectA, type: "REVENUE", amount: "100.50", currency: "USD", occurredAt: "2026-06-10", exchangeRate: 12000 }, { id: userId });
    expect(tx.amount.toString()).toBe("100.5");
    expect(tx.currency).toBe("USD");
    expect(tx.exchangeRate.toString()).toBe("12000");
    expect(tx.amountBase.toString()).toBe("1206000");
    expect(tx.verificationStatus).toBe("UNVERIFIED");
    const log = await db.auditLog.findFirst({ where: { entityId: tx.id, action: "transaction.create" } });
    expect(log).not.toBeNull();
  });

  it("an internal transfer does not inflate revenue", async () => {
    await createTransaction({ projectId: projectB, counterpartyProjectId: projectA, type: "TRANSFER", amount: "50", currency: "USD", occurredAt: "2026-06-11", exchangeRate: 12000 }, { id: userId });
    const t = computeTotals((await scoped()) as never);
    expect(t.revenue.toString()).toBe("1206000");
  });

  it("reversal is append-only and nets to zero; double reversal is refused", async () => {
    const tx = await createTransaction({ projectId: projectA, type: "EXPENSE", amount: "10", currency: "UZS", occurredAt: "2026-06-12" }, { id: userId });
    const rev = await reverseTransaction(tx.id, "duplicate entry", { id: userId });
    expect(rev.reversesId).toBe(tx.id);
    const original = await db.financialTransaction.findUniqueOrThrow({ where: { id: tx.id } });
    expect(original.amount.toString()).toBe("10"); // untouched
    await expect(reverseTransaction(tx.id, "again", { id: userId })).rejects.toBeInstanceOf(FinanceError);
    await expect(reverseTransaction(rev.id, "reverse the reversal", { id: userId })).rejects.toBeInstanceOf(FinanceError);
    const t = computeTotals((await scoped()) as never, projectA);
    expect(t.expenses.toString()).toBe("0");
  });

  it("AI proposals never touch the ledger until approved", async () => {
    const before = await db.financialTransaction.count();
    const p = await proposeTransaction(`ai:${marker}`, { projectId: projectA, type: "REVENUE", amount: "5", currency: "UZS", occurredAt: "2026-06-13" }, "test");
    expect(await db.financialTransaction.count()).toBe(before);
    const tx = await approveProposal(p.id, { id: userId });
    expect(await db.financialTransaction.count()).toBe(before + 1);
    expect(tx.verificationStatus).toBe("UNVERIFIED");
    await expect(approveProposal(p.id, { id: userId })).rejects.toBeInstanceOf(FinanceError);
  });

  it("private projects never appear in public DTOs", async () => {
    const projects = await getPublicProjects();
    expect(projects.some((p) => p.slug.startsWith(marker))).toBe(false);
    const fin = await getPublicFinancials("all");
    expect(JSON.stringify(fin)).not.toContain(marker);
    for (const p of projects) expect(Object.keys(p)).not.toContain("description_private");
  });

  it("public financial DTO exposes no raw ledger fields", async () => {
    const json = JSON.stringify(await getPublicFinancials("12m"));
    for (const forbidden of ["externalReference", "counterparty", "createdById", "donorContact", "email"]) expect(json).not.toContain(forbidden);
  });
});

describe("security helpers", () => {
  it("encrypts and decrypts secrets with AES-GCM; tampering fails", () => {
    const enc = encryptSecret("bot-token-123");
    expect(enc.ciphertext).not.toContain("bot-token");
    expect(decryptSecret(enc)).toBe("bot-token-123");
    const tampered = { ...enc, ciphertext: Buffer.from("x" + Buffer.from(enc.ciphertext, "base64").toString("latin1")).toString("base64") };
    expect(() => decryptSecret(tampered)).toThrow();
  });
});

describe("admin CRUD validation & hooks", () => {
  it("validates required fields and enums", () => {
    const r = getResource("projects")!;
    expect(formSchema(r).safeParse({ name: "", slug: "x", kind: "GAME", status: "ACTIVE", visibility: "PUBLIC", financialDisclosure: "FULL" }).success).toBe(false);
    expect(formSchema(r).safeParse({ name: "X", slug: "x", kind: "NOPE", status: "ACTIVE", visibility: "PUBLIC", financialDisclosure: "FULL" }).success).toBe(false);
  });

  it("goal contribution from business revenue requires a ledger row", async () => {
    const goal = await db.goal.findUniqueOrThrow({ where: { slug: "ai-workstation" } });
    const res = await runHook("goalContribution", { data: { goalId: goal.id, source: "BUSINESS_REVENUE", amount: "100", currency: "UZS", contributedAt: new Date() }, before: null, actorId: userId, isCreate: true });
    expect(res.ok).toBe(false);
  });

  it("goal contribution converts to goal currency using stored rates", async () => {
    const goal = await db.goal.findUniqueOrThrow({ where: { slug: "ai-workstation" } }); // UZS goal
    const res = await runHook("goalContribution", { data: { goalId: goal.id, source: "FOUNDER", amount: "10", currency: "USD", contributedAt: new Date() }, before: null, actorId: userId, isCreate: true });
    expect(res.ok).toBe(true);
    if (res.ok) expect(Number(res.data.amountGoalCurrency)).toBeGreaterThan(100_000);
  });
});
