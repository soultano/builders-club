import "server-only";
import { db } from "@/lib/database/client";
import type { Prisma } from "@/generated/prisma/client";

export type LedgerFilters = { type?: string; projectId?: string; verification?: string; payment?: string; from?: string; to?: string; q?: string; page?: string; sort?: string; dir?: string };

export function ledgerWhere(f: LedgerFilters): Prisma.FinancialTransactionWhereInput {
  return {
    ...(f.type ? { type: f.type as never } : {}),
    ...(f.projectId ? (f.projectId === "none" ? { projectId: null } : { projectId: f.projectId }) : {}),
    ...(f.verification ? { verificationStatus: f.verification as never } : {}),
    ...(f.payment ? { paymentStatus: f.payment as never } : {}),
    ...(f.from || f.to ? { occurredAt: { ...(f.from ? { gte: new Date(f.from) } : {}), ...(f.to ? { lte: new Date(`${f.to}T23:59:59Z`) } : {}) } } : {}),
    ...(f.q ? { OR: [{ description: { contains: f.q, mode: "insensitive" } }, { externalReference: { contains: f.q, mode: "insensitive" } }, { source: { contains: f.q, mode: "insensitive" } }] } : {}),
  };
}

export async function listLedger(f: LedgerFilters, opts: { all?: boolean } = {}) {
  const page = Math.max(1, Number(f.page ?? 1) || 1);
  const sortable = ["occurredAt", "amountBase", "createdAt", "type"];
  const sort = f.sort && sortable.includes(f.sort) ? f.sort : "occurredAt";
  const dir = f.dir === "asc" ? "asc" : "desc";
  const where = ledgerWhere(f);
  const [rows, total] = await Promise.all([
    db.financialTransaction.findMany({
      where,
      orderBy: { [sort]: dir },
      include: { project: { select: { name: true } }, revenueSource: { select: { name: true } }, expenseCategory: { select: { name: true } }, reversedBy: { select: { id: true } }, createdBy: { select: { name: true } } },
      skip: opts.all ? 0 : (page - 1) * 25,
      take: opts.all ? 50_000 : 25,
    }),
    db.financialTransaction.count({ where }),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / 25)), sort, dir };
}

export async function ledgerFormOptions() {
  const [projects, revenueSources, expenseCategories, financialCategories] = await Promise.all([
    db.project.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.revenueSource.findMany({ orderBy: { name: "asc" } }),
    db.expenseCategory.findMany({ orderBy: { name: "asc" } }),
    db.financialCategory.findMany({ orderBy: { name: "asc" } }),
  ]);
  return { projects, revenueSources, expenseCategories, financialCategories };
}
