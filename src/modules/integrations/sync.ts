import "server-only";
import { z } from "zod";
import { db } from "@/lib/database/client";
import { audit } from "@/lib/audit";
import { decryptSecret, encryptSecret } from "@/lib/security/crypto";
import { proposeTransaction } from "@/modules/finance/service";
import { httpJson } from "./http";
import { getProvider } from "./registry";
import type { ProviderContext, SyncResult } from "./types";

const metricSchema = z.object({
  metricKey: z.string().min(1).max(100),
  value: z.number().finite(),
  date: z.date(),
  dimension: z.string().max(200).optional(),
  unit: z.string().max(20).optional(),
});

export async function buildContext(integrationId: string): Promise<ProviderContext> {
  const integration = await db.integration.findUniqueOrThrow({ where: { id: integrationId } });
  const provider = getProvider(integration.provider);
  return {
    integrationId,
    config: (integration.config as Record<string, unknown>) ?? {},
    credential: async (key) => {
      const row = await db.integrationCredential.findUnique({ where: { integrationId_key: { integrationId, key } } });
      if (row) return decryptSecret(row);
      const env = provider?.credentials.find((c) => c.key === key)?.envVar;
      return env ? process.env[env] || null : null;
    },
    http: (url, init) => httpJson(url, init),
  };
}

export async function setCredential(integrationId: string, key: string, value: string, actorId: string) {
  const enc = encryptSecret(value);
  await db.integrationCredential.upsert({
    where: { integrationId_key: { integrationId, key } },
    create: { integrationId, key, ...enc },
    update: enc,
  });
  await audit(db, { actorId, action: "integration.credential.set", entityType: "integration", entityId: integrationId, after: { key } }); // never log the value
}

export async function testIntegration(integrationId: string, actorId: string | null) {
  const integration = await db.integration.findUniqueOrThrow({ where: { id: integrationId } });
  const provider = getProvider(integration.provider);
  if (!provider?.testConnection) return { ok: false, message: "This provider has no automated connection test (manual/interface-only)" };
  try {
    const res = await provider.testConnection(await buildContext(integrationId));
    await db.integration.update({ where: { id: integrationId }, data: { status: res.ok ? "CONNECTED" : "ERROR", lastError: res.ok ? null : res.message } });
    await audit(db, { actorId, action: "integration.test", entityType: "integration", entityId: integrationId, after: res });
    return res;
  } catch (e) {
    const message = (e as Error).message;
    await db.integration.update({ where: { id: integrationId }, data: { status: "ERROR", lastError: message } });
    return { ok: false, message };
  }
}

/**
 * Runs one sync with idempotency (one run per integration per time window),
 * logging, retry bookkeeping and normalised persistence.
 */
export async function runSync(integrationId: string, trigger: "MANUAL" | "SCHEDULED" | "WEBHOOK" | "RETRY", actorId: string | null = null) {
  const integration = await db.integration.findUniqueOrThrow({ where: { id: integrationId } });
  const provider = getProvider(integration.provider);
  const windowMin = trigger === "MANUAL" ? 1 : Math.max(5, integration.syncFrequencyMinutes ?? 60);
  const idempotencyKey = `${integrationId}:${trigger}:${Math.floor(Date.now() / (windowMin * 60_000))}`;

  let log;
  try {
    log = await db.integrationSyncLog.create({ data: { integrationId, trigger, idempotencyKey, attempt: integration.consecutiveFailures + 1 } });
  } catch {
    return { status: "SKIPPED" as const, message: "A sync for this window already ran (idempotency)" };
  }

  if (!provider?.syncData) {
    await db.integrationSyncLog.update({ where: { id: log.id }, data: { status: "SKIPPED", finishedAt: new Date(), error: "Provider has no automated sync (manual / interface-only)" } });
    return { status: "SKIPPED" as const, message: "No automated sync for this provider" };
  }
  if (!integration.isEnabled) {
    await db.integrationSyncLog.update({ where: { id: log.id }, data: { status: "SKIPPED", finishedAt: new Date(), error: "Integration disabled" } });
    return { status: "SKIPPED" as const, message: "Integration disabled" };
  }

  try {
    const result = await provider.syncData(await buildContext(integrationId));
    const written = await persistResult(integrationId, result, `integration:${integration.provider}`);
    const now = new Date();
    await db.$transaction([
      db.integrationSyncLog.update({ where: { id: log.id }, data: { status: "SUCCESS", finishedAt: now, recordsFetched: result.recordsFetched, recordsWritten: written, details: (result.details ?? {}) as object } }),
      db.integration.update({
        where: { id: integrationId },
        data: { status: "CONNECTED", lastSyncAt: now, lastSuccessAt: now, lastError: null, consecutiveFailures: 0, nextSyncAt: integration.syncFrequencyMinutes ? new Date(now.getTime() + integration.syncFrequencyMinutes * 60_000) : null },
      }),
    ]);
    if (trigger === "MANUAL") await audit(db, { actorId, action: "integration.sync", entityType: "integration", entityId: integrationId, after: { written } });
    return { status: "SUCCESS" as const, message: `Fetched ${result.recordsFetched}, wrote ${written}` };
  } catch (e) {
    const message = (e as Error).message.slice(0, 1000);
    const failures = integration.consecutiveFailures + 1;
    const backoffMin = Math.min(2 ** failures * 5, 24 * 60); // 10m, 20m, 40m … max 24h
    await db.$transaction([
      db.integrationSyncLog.update({ where: { id: log.id }, data: { status: "FAILED", finishedAt: new Date(), error: message } }),
      db.integration.update({ where: { id: integrationId }, data: { status: "ERROR", lastSyncAt: new Date(), lastError: message, consecutiveFailures: failures, nextSyncAt: new Date(Date.now() + backoffMin * 60_000) } }),
    ]);
    return { status: "FAILED" as const, message };
  }
}

/** Validates + writes a SyncResult. Returns number of rows written. */
export async function persistResult(integrationId: string, result: SyncResult, proposedBy: string) {
  const integration = await db.integration.findUniqueOrThrow({ where: { id: integrationId } });
  let written = 0;
  for (const raw of result.metrics) {
    const m = metricSchema.parse(raw);
    const date = new Date(m.date.toISOString().slice(0, 10));
    await db.integrationMetric.upsert({
      where: { integrationId_metricKey_date_dimension: { integrationId, metricKey: m.metricKey, date, dimension: m.dimension ?? "" } },
      create: { integrationId, metricKey: m.metricKey, date, dimension: m.dimension ?? "", value: m.value, unit: m.unit },
      update: { value: m.value, collectedAt: new Date() },
    });
    written++;
  }
  for (const r of result.exchangeRates ?? []) {
    for (const code of [r.base, r.quote]) await db.currency.upsert({ where: { code }, create: { code, name: code, symbol: code }, update: {} });
    await db.exchangeRate.upsert({
      where: { base_quote_date_source: { base: r.base, quote: r.quote, date: r.date, source: r.source } },
      create: { base: r.base, quote: r.quote, rate: r.rate, date: r.date, source: r.source },
      update: { rate: r.rate },
    });
    written++;
  }
  if (result.channelSnapshot && integration.channelId) {
    const s = result.channelSnapshot;
    const date = new Date(new Date().toISOString().slice(0, 10));
    const source = `integration:${integration.provider}`;
    await db.mediaMetric.upsert({
      where: { channelId_date_source: { channelId: integration.channelId, date, source } },
      create: { channelId: integration.channelId, date, source, collectionMethod: "AUTOMATIC", followers: s.followers, subscribers: s.subscribers, views: s.views !== undefined ? BigInt(s.views) : undefined, averageViews: s.averageViews },
      update: { followers: s.followers, subscribers: s.subscribers, views: s.views !== undefined ? BigInt(s.views) : undefined, averageViews: s.averageViews },
    });
    written++;
  }
  if (result.projectMetrics && integration.projectId) {
    const date = new Date(new Date().toISOString().slice(0, 10));
    const source = `integration:${integration.provider}`;
    for (const pm of result.projectMetrics) {
      await db.projectMetric.upsert({
        where: { projectId_metricKey_recordedAt_source: { projectId: integration.projectId, metricKey: pm.metricKey, recordedAt: date, source } },
        create: { projectId: integration.projectId, metricKey: pm.metricKey, value: pm.value, recordedAt: date, source, collectionMethod: "AUTOMATIC" },
        update: { value: pm.value },
      });
      written++;
    }
  }
  for (const p of result.transactionProposals ?? []) {
    // de-duplicate by external reference: skip if already in ledger or pending
    const ref = p.payload.externalReference as string | undefined;
    const prov = p.payload.externalProvider as string | undefined;
    if (ref && prov && (await db.financialTransaction.findFirst({ where: { externalProvider: prov, externalReference: ref } }))) continue;
    await proposeTransaction(proposedBy, { ...p.payload, projectId: p.payload.projectId ?? integration.projectId ?? undefined }, p.reason);
    written++;
  }
  return written;
}

/** Called by the scheduler: runs every enabled, due, connected-capable integration. */
export async function runDueSyncs() {
  const due = await db.integration.findMany({
    where: { isEnabled: true, syncFrequencyMinutes: { not: null }, status: { in: ["CONNECTED", "ERROR"] }, OR: [{ nextSyncAt: null }, { nextSyncAt: { lte: new Date() } }] },
    take: 20,
  });
  const results = [];
  for (const i of due) results.push({ id: i.id, provider: i.provider, ...(await runSync(i.id, i.consecutiveFailures > 0 ? "RETRY" : "SCHEDULED")) });
  return results;
}
