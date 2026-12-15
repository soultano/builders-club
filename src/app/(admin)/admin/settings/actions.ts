"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/database/client";
import { audit } from "@/lib/audit";
import type { FormState } from "@/components/admin/action-form";

const level = z.enum(["FULL", "AGGREGATED", "PRIVATE"]);
const schema = z.object({ revenue: level, expenses: level, netProfit: level, projectMetrics: level, donations: level, goalContributions: level });

export async function saveDisclosureAction(_p: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("settings.write");
  const parsed = schema.safeParse(Object.fromEntries(fd.entries()));
  if (!parsed.success) return { errors: parsed.error.issues.map((i) => i.message) };
  const before = await db.publicDisclosureSettings.findUnique({ where: { id: "default" } });
  await db.publicDisclosureSettings.upsert({ where: { id: "default" }, create: { id: "default", ...parsed.data, updatedBy: user.id }, update: { ...parsed.data, updatedBy: user.id } });
  await audit(db, { actorId: user.id, action: "settings.disclosure.update", entityType: "public_disclosure_settings", entityId: "default", before, after: parsed.data });
  revalidatePath("/", "layout");
  return { message: "Disclosure settings saved. Public pages update immediately." };
}
