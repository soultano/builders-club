"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/database/client";
import { audit } from "@/lib/audit";
import { runSync, setCredential, testIntegration } from "@/modules/integrations/sync";
import { getProvider } from "@/modules/integrations/registry";
import type { FormState } from "@/components/admin/action-form";

export async function testAction(id: string, _p: FormState): Promise<FormState> {
  const user = await requireUser("integrations.sync");
  const r = await testIntegration(id, user.id);
  revalidatePath(`/admin/integrations/${id}`);
  return r.ok ? { message: `Connection OK — ${r.message}` } : { errors: [r.message] };
}

export async function syncAction(id: string, _p: FormState): Promise<FormState> {
  const user = await requireUser("integrations.sync");
  const r = await runSync(id, "MANUAL", user.id);
  revalidatePath(`/admin/integrations/${id}`);
  return r.status === "FAILED" ? { errors: [r.message] } : { message: `${r.status}: ${r.message}` };
}

export async function saveConfigAction(id: string, _p: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("integrations.write");
  const integration = await db.integration.findUniqueOrThrow({ where: { id } });
  const provider = getProvider(integration.provider);
  const config: Record<string, unknown> = { ...((integration.config as object) ?? {}) };
  for (const f of provider?.configFields ?? []) {
    const v = String(fd.get(`cfg_${f.key}`) ?? "").trim();
    if (f.required && !v) return { errors: [`${f.label} is required`] };
    config[f.key] = v || undefined;
  }
  const freq = z.coerce.number().int().min(5).max(10080).optional().safeParse(fd.get("syncFrequencyMinutes") || undefined);
  if (!freq.success) return { errors: ["Sync frequency must be 5–10080 minutes"] };
  const projectId = String(fd.get("projectId") || "") || null;
  const channelId = String(fd.get("channelId") || "") || null;
  await db.integration.update({ where: { id }, data: { config: config as object, syncFrequencyMinutes: freq.data ?? null, isEnabled: fd.get("isEnabled") === "on", projectId, channelId } });
  for (const c of provider?.credentials ?? []) {
    const v = String(fd.get(`cred_${c.key}`) ?? "");
    if (v) await setCredential(id, c.key, v, user.id); // write-only: values are never rendered back
  }
  await audit(db, { actorId: user.id, action: "integration.config.update", entityType: "integration", entityId: id, after: { config, projectId, channelId } });
  revalidatePath(`/admin/integrations/${id}`);
  return { message: "Saved. Secrets are encrypted at rest and never displayed." };
}

export async function addIntegrationAction(providerKey: string) {
  const user = await requireUser("integrations.write");
  const p = getProvider(providerKey);
  if (!p) throw new Error("Unknown provider");
  const i = await db.integration.create({ data: { provider: p.key, name: `${p.name} (additional)`, type: p.type, authMethod: p.authMethod, syncFrequencyMinutes: p.defaultSyncMinutes } });
  await audit(db, { actorId: user.id, action: "integration.create", entityType: "integration", entityId: i.id });
  revalidatePath("/admin/integrations");
}
