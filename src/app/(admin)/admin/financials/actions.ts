"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { requireUser } from "@/lib/auth/guard";
import { recomputeFinancialSummaries } from "@/modules/analytics/service";
import { approveProposal, correctTransaction, createTransaction, FinanceError, rejectProposal, reverseTransaction, setVerification } from "@/modules/finance/service";
import type { FormState } from "@/components/admin/action-form";

const formToObject = (fd: FormData) => {
  const o: Record<string, unknown> = Object.fromEntries([...fd.entries()].filter(([k]) => !k.startsWith("$")));
  o.isRecurring = fd.get("isRecurring") === "on";
  return o;
};
const errs = (e: unknown) => (e instanceof ZodError ? e.issues.map((i) => `${i.path.join(".")}: ${i.message}`) : e instanceof FinanceError ? [e.message] : [(e as Error).message]);

async function refresh() {
  await recomputeFinancialSummaries();
  revalidatePath("/admin", "layout");
}

export async function createTransactionAction(_p: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("finance.write");
  let id: string;
  try {
    id = (await createTransaction(formToObject(fd), { id: user.id })).id;
  } catch (e) {
    return { errors: errs(e) };
  }
  await refresh();
  redirect(`/admin/financials/${id}?created=1`);
}

export async function reverseAction(id: string, _p: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("finance.write");
  try {
    await reverseTransaction(id, String(fd.get("reason") ?? ""), { id: user.id });
  } catch (e) {
    return { errors: errs(e) };
  }
  await refresh();
  redirect(`/admin/financials/${id}?reversed=1`);
}

export async function correctAction(id: string, _p: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("finance.write");
  let newId: string;
  try {
    newId = (await correctTransaction(id, formToObject(fd), String(fd.get("reason") ?? ""), { id: user.id })).replacement.id;
  } catch (e) {
    return { errors: errs(e) };
  }
  await refresh();
  redirect(`/admin/financials/${newId}?corrected=1`);
}

export async function verifyAction(id: string, status: "VERIFIED" | "REJECTED" | "UNVERIFIED") {
  const user = await requireUser("finance.verify");
  await setVerification(id, status, { id: user.id });
  await refresh();
}

export async function approveProposalAction(id: string) {
  const user = await requireUser("finance.approve");
  try {
    await approveProposal(id, { id: user.id });
  } catch (e) {
    redirect(`/admin/financials/proposals?error=${encodeURIComponent(errs(e).join("; "))}`);
  }
  await refresh();
}

export async function rejectProposalAction(id: string) {
  const user = await requireUser("finance.approve");
  await rejectProposal(id, { id: user.id });
  revalidatePath("/admin/financials/proposals");
}

export async function recomputeAction() {
  await requireUser("finance.write");
  await refresh();
}
