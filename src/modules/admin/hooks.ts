import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/database/client";
import { dec } from "@/lib/money/decimal";
import { getRate } from "@/modules/finance/service";
import type { ResourceConfig } from "./resources";

type HookInput = { data: Record<string, unknown>; before: Record<string, unknown> | null; actorId: string; isCreate: boolean };
type HookOutput = { ok: true; data: Record<string, unknown> } | { ok: false; errors: string[] };

/** Server-side derivations & business rules for generic CRUD resources. */
export async function runHook(hook: ResourceConfig["hook"], input: HookInput): Promise<HookOutput> {
  switch (hook) {
    case "goalContribution":
      return goalContribution(input);
    case "projectStatus":
      return projectStatus(input);
    case "orderStatus":
      return orderStatus(input);
    case "invoiceNumber":
      if (!input.data.number) input.data.number = `INV-${new Date().getFullYear()}-${randomBytes(3).toString("hex").toUpperCase()}`;
      return { ok: true, data: input.data };
    default:
      return { ok: true, data: input.data };
  }
}

/** Converts to goal currency with the stored rate and enforces no-double-counting rules. */
async function goalContribution({ data }: HookInput): Promise<HookOutput> {
  const errors: string[] = [];
  const goal = await db.goal.findUnique({ where: { id: String(data.goalId) } });
  if (!goal) return { ok: false, errors: ["Goal not found"] };
  const source = String(data.source);
  const txId = data.transactionId ? String(data.transactionId) : null;
  const donationId = data.donationId ? String(data.donationId) : null;

  if ((source === "BUSINESS_REVENUE" || source === "SAVINGS_ALLOCATION") && !txId) errors.push("Business revenue / savings contributions must reference a ledger transaction (no money from nowhere).");
  if (source === "EXTERNAL_DONATION" && !donationId) errors.push("Donation contributions must reference a donation record.");
  if (source !== "EXTERNAL_DONATION" && donationId) errors.push("Only EXTERNAL_DONATION contributions may reference a donation.");

  if (txId) {
    const tx = await db.financialTransaction.findUnique({ where: { id: txId } });
    if (!tx) errors.push("Referenced transaction not found");
    else {
      const allowed = source === "BUSINESS_REVENUE" ? ["REVENUE", "SAVINGS_ALLOCATION"] : source === "SAVINGS_ALLOCATION" ? ["SAVINGS_ALLOCATION"] : ["FOUNDER_CONTRIBUTION"];
      if (!allowed.includes(tx.type)) errors.push(`Transaction type ${tx.type} cannot back a ${source} contribution`);
      if (tx.reversesId || tx.ledgerStatus !== "POSTED") errors.push("Cannot use a reversal / voided transaction");
      if (tx.currency === data.currency && dec(String(data.amount)).gt(dec(tx.amount))) errors.push("Contribution exceeds the referenced transaction amount");
    }
  }
  if (donationId) {
    const d = await db.donation.findUnique({ where: { id: donationId } });
    if (!d) errors.push("Referenced donation not found");
    else if (d.status !== "CONFIRMED") errors.push("Only CONFIRMED donations can be counted towards a goal");
  }
  if (errors.length) return { ok: false, errors };

  const at = data.contributedAt instanceof Date ? data.contributedAt : new Date();
  try {
    const rate = await getRate(String(data.currency), goal.currency, at);
    data.exchangeRate = rate.toString();
    data.amountGoalCurrency = dec(String(data.amount)).mul(rate).toDecimalPlaces(4).toString();
  } catch (e) {
    return { ok: false, errors: [(e as Error).message] };
  }
  return { ok: true, data };
}

async function projectStatus({ data, before, actorId }: HookInput): Promise<HookOutput> {
  if (before && before.status !== data.status) {
    await db.projectStatusHistory.create({ data: { projectId: String(before.id), fromStatus: before.status as never, toStatus: data.status as never, changedBy: actorId } });
  }
  return { ok: true, data };
}

async function orderStatus({ data, before, actorId }: HookInput): Promise<HookOutput> {
  if (before && before.status !== data.status) {
    const key = "trackingCode" in before ? "advertisingOrderId" : "serviceOrderId";
    await db.orderStatusHistory.create({ data: { [key]: String(before.id), fromStatus: before.status as never, toStatus: data.status as never, changedBy: actorId } });
  }
  if (!before && "contactName" in data && !data.trackingCode) data.trackingCode = `AD-${randomBytes(3).toString("hex").toUpperCase()}`;
  return { ok: true, data };
}
