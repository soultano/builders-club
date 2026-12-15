"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/database/client";
import { audit } from "@/lib/audit";
import { getPublicFinancials } from "@/modules/analytics/public";
import type { FormState } from "@/components/admin/action-form";

/** Freezes the CURRENT public (disclosure-filtered) figures for a month into a report draft. */
export async function createMonthlyReportAction(_p: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("reports.read");
  const month = z.string().regex(/^\d{4}-\d{2}$/).safeParse(fd.get("month"));
  if (!month.success) return { errors: ["Pick a month (YYYY-MM)"] };
  const [y, m] = month.data.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 0));
  const all = await getPublicFinancials("all");
  const point = all.series.find((s) => s.period === month.data) ?? null;
  const data = { month: month.data, currency: all.currency, revenue: point?.revenue ?? null, expenses: point?.expenses ?? null, netProfit: point?.netProfit ?? null, isDemo: point?.isDemo ?? false, generatedFrom: "getPublicFinancials (disclosure-filtered)" };
  const slug = `monthly-${month.data}`;
  const r = await db.publicReport.upsert({ where: { slug }, create: { slug, title: `Monthly report ${month.data}`, periodStart: start, periodEnd: end, data }, update: { data, status: "DRAFT", publishedAt: null, approvedBy: null } });
  await audit(db, { actorId: user.id, action: "report.draft", entityType: "public_report", entityId: r.id, after: data });
  revalidatePath("/admin/reports");
  return { message: `Draft ${slug} created from disclosure-filtered figures. Review, then publish.` };
}

export async function publishReportAction(id: string) {
  const user = await requireUser("reports.publish");
  await db.publicReport.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: new Date(), approvedBy: user.id } });
  await audit(db, { actorId: user.id, action: "report.publish", entityType: "public_report", entityId: id });
  revalidatePath("/admin/reports");
}
