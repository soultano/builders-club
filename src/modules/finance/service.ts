import "server-only";
import { db } from "@/lib/database/client";
import { audit } from "@/lib/audit";
import { findRate } from "@/lib/currency/convert";
import { dec } from "@/lib/money/decimal";
import { transactionInputSchema, type TransactionInput } from "./schemas";
import type { Prisma } from "@/generated/prisma/client";

export const BASE_CURRENCY = (process.env.BASE_CURRENCY ?? "UZS").toUpperCase();

type Actor = { id: string | null; type?: "USER" | "SYSTEM" | "INTEGRATION" | "AI_AGENT" };

export class FinanceError extends Error {}

/** Look up a rate (currency → target) on a date from exchange_rates. */
export async function getRate(from: string, to: string, on: Date) {
  if (from === to) return dec(1);
  const rows = await db.exchangeRate.findMany({
    where: { date: { lte: on }, OR: [{ base: { in: [from, to, "UZS", "USD"] } }] },
    orderBy: { date: "desc" },
    take: 200,
  });
  const rate = findRate(rows, from, to, on);
  if (!rate) throw new FinanceError(`No exchange rate ${from}→${to} on or before ${on.toISOString().slice(0, 10)}. Add one in Admin → Settings → Exchange rates.`);
  return rate;
}

async function buildRow(input: TransactionInput) {
  const rate = input.exchangeRate ? dec(input.exchangeRate) : await getRate(input.currency, BASE_CURRENCY, input.occurredAt);
  return {
    projectId: input.projectId ?? null,
    type: input.type,
    amount: input.amount,
    currency: input.currency,
    exchangeRate: rate.toString(),
    baseCurrency: BASE_CURRENCY,
    amountBase: dec(input.amount).mul(rate).toDecimalPlaces(4).toString(),
    occurredAt: input.occurredAt,
    settledAt: input.settledAt ?? null,
    revenueSourceId: input.revenueSourceId ?? null,
    expenseCategoryId: input.expenseCategoryId ?? null,
    financialCategoryId: input.financialCategoryId ?? null,
    source: input.source ?? null,
    description: input.description ?? null,
    publicDescription: input.publicDescription ?? null,
    paymentStatus: input.paymentStatus,
    externalProvider: input.externalProvider ?? null,
    externalReference: input.externalReference ?? null,
    isRecurring: input.isRecurring,
    recurrenceRule: input.recurrenceRule ?? null,
    counterpartyProjectId: input.counterpartyProjectId ?? null,
  } satisfies Prisma.FinancialTransactionUncheckedCreateInput;
}

/** Records a new ledger row (human-entered). Validated + audited. */
export async function createTransaction(raw: unknown, actor: Actor, opts: { collectionMethod?: "MANUAL" | "CSV_IMPORT" } = {}) {
  const input = transactionInputSchema.parse(raw);
  const row = await buildRow(input);
  return db.$transaction(async (tx) => {
    const created = await tx.financialTransaction.create({
      data: { ...row, createdById: actor.id, collectionMethod: opts.collectionMethod ?? "MANUAL" },
    });
    await audit(tx, { actorId: actor.id, actorType: actor.type, action: "transaction.create", entityType: "financial_transaction", entityId: created.id, after: created });
    return created;
  });
}

/**
 * Reverses a posted row by inserting an equal reversal row. The original is
 * never modified (append-only ledger). Reason is mandatory.
 */
export async function reverseTransaction(id: string, reason: string, actor: Actor) {
  if (!reason || reason.trim().length < 3) throw new FinanceError("A reason is required to reverse a transaction");
  return db.$transaction(async (tx) => {
    const original = await tx.financialTransaction.findUnique({ where: { id }, include: { reversedBy: true } });
    if (!original) throw new FinanceError("Transaction not found");
    if (original.reversesId) throw new FinanceError("A reversal cannot itself be reversed; record a new transaction instead");
    if (original.reversedBy) throw new FinanceError("Transaction already reversed");
    const { id: _id, createdAt: _c, reversesId: _r, verifiedAt: _va, verifiedById: _vb, externalReference, reversedBy: _rb, ...rest } = original;
    const reversal = await tx.financialTransaction.create({
      data: {
        ...rest,
        externalReference: externalReference ? `${externalReference}:reversal` : null,
        reversesId: original.id,
        description: `REVERSAL: ${reason}`,
        publicDescription: null,
        verificationStatus: "UNVERIFIED",
        createdById: actor.id,
        settledAt: original.settledAt ? new Date() : null,
        occurredAt: original.occurredAt, // reverse in the same accounting period
      },
    });
    await audit(tx, { actorId: actor.id, actorType: actor.type, action: "transaction.reverse", entityType: "financial_transaction", entityId: original.id, before: original, after: { reversalId: reversal.id, reason } });
    return reversal;
  });
}

/** Correction = reversal of the old row + a new row with corrected data. Both audited. */
export async function correctTransaction(id: string, raw: unknown, reason: string, actor: Actor) {
  const reversal = await reverseTransaction(id, `CORRECTION: ${reason}`, actor);
  const replacement = await createTransaction(raw, actor);
  await audit(db, { actorId: actor.id, action: "transaction.correct", entityType: "financial_transaction", entityId: id, after: { reversalId: reversal.id, replacementId: replacement.id, reason } });
  return { reversal, replacement };
}

export async function setVerification(id: string, status: "VERIFIED" | "REJECTED" | "UNVERIFIED", actor: Actor) {
  return db.$transaction(async (tx) => {
    const before = await tx.financialTransaction.findUniqueOrThrow({ where: { id } });
    const after = await tx.financialTransaction.update({
      where: { id },
      data: { verificationStatus: status, verifiedById: status === "VERIFIED" ? actor.id : null, verifiedAt: status === "VERIFIED" ? new Date() : null },
    });
    await audit(tx, { actorId: actor.id, action: `transaction.verification.${status.toLowerCase()}`, entityType: "financial_transaction", entityId: id, before: { verificationStatus: before.verificationStatus }, after: { verificationStatus: status } });
    return after;
  });
}

/** Only metadata that does not affect amounts may be edited in place (still audited). */
export async function updateTransactionMetadata(id: string, data: { publicDescription?: string | null; description?: string | null }, actor: Actor) {
  return db.$transaction(async (tx) => {
    const before = await tx.financialTransaction.findUniqueOrThrow({ where: { id } });
    const after = await tx.financialTransaction.update({ where: { id }, data });
    await audit(tx, { actorId: actor.id, action: "transaction.metadata.update", entityType: "financial_transaction", entityId: id, before: { description: before.description, publicDescription: before.publicDescription }, after: data });
    return after;
  });
}

// ─────────────── Proposals: integrations / AI may only SUGGEST ───────────────

/** Integrations and AI agents call this. Nothing is posted to the ledger. */
export async function proposeTransaction(proposedBy: string, raw: unknown, reason?: string) {
  const parsed = transactionInputSchema.safeParse(raw);
  if (!parsed.success) throw new FinanceError(`Invalid proposal: ${parsed.error.issues.map((i) => i.message).join("; ")}`);
  const p = await db.financialTransactionProposal.create({
    data: { proposedBy, payload: JSON.parse(JSON.stringify(parsed.data)), reason: reason ?? null },
  });
  await audit(db, { actorId: null, actorType: proposedBy.startsWith("ai:") ? "AI_AGENT" : "INTEGRATION", action: "transaction.propose", entityType: "financial_transaction_proposal", entityId: p.id, after: p });
  return p;
}

/** A human with finance.approve turns a proposal into a ledger row. */
export async function approveProposal(id: string, actor: Actor & { id: string }) {
  const proposal = await db.financialTransactionProposal.findUniqueOrThrow({ where: { id } });
  if (proposal.status !== "PENDING") throw new FinanceError("Proposal already reviewed");
  const created = await createTransaction(proposal.payload, actor);
  await db.financialTransactionProposal.update({
    where: { id },
    data: { status: "APPROVED", reviewerId: actor.id, reviewedAt: new Date(), resultTxId: created.id },
  });
  await audit(db, { actorId: actor.id, action: "transaction.proposal.approve", entityType: "financial_transaction_proposal", entityId: id, after: { resultTxId: created.id } });
  return created;
}

export async function rejectProposal(id: string, actor: Actor & { id: string }) {
  const p = await db.financialTransactionProposal.update({
    where: { id, status: "PENDING" },
    data: { status: "REJECTED", reviewerId: actor.id, reviewedAt: new Date() },
  });
  await audit(db, { actorId: actor.id, action: "transaction.proposal.reject", entityType: "financial_transaction_proposal", entityId: id });
  return p;
}
