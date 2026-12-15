import { db } from "@/lib/database/client";
import { fail, handleError, ok } from "@/lib/http/api";
import { getProvider } from "@/modules/integrations/registry";
import { buildContext, persistResult } from "@/modules/integrations/sync";

/**
 * Inbound webhooks: /api/webhooks/<provider>/<integrationId>
 * 1) signature verified by the provider adapter BEFORE trusting the payload
 * 2) stored with (integration, eventId) uniqueness → idempotent
 * 3) handled → metrics / proposals (never direct ledger rows)
 */
export async function POST(req: Request, { params }: { params: Promise<{ provider: string; integrationId: string }> }) {
  try {
    const { provider: key, integrationId } = await params;
    const integration = await db.integration.findUnique({ where: { id: integrationId } });
    const provider = getProvider(key);
    if (!integration || integration.provider !== key || !provider?.verifyWebhook) return fail(404, "not_found", "Unknown webhook");
    const raw = await req.text();
    if (raw.length > 1_000_000) return fail(413, "too_large", "Payload too large");
    const ctx = await buildContext(integrationId);
    const v = await provider.verifyWebhook(raw, req.headers, ctx);
    if (!v.valid) {
      await db.auditLog.create({ data: { actorType: "INTEGRATION", action: "webhook.rejected", entityType: "integration", entityId: integrationId } });
      return fail(401, "invalid_signature", "Signature verification failed");
    }
    const eventId = v.eventId ?? `${Date.now()}`;
    let hook;
    try {
      hook = await db.integrationWebhook.create({ data: { integrationId, eventId, eventType: v.eventType, signatureValid: true, payload: JSON.parse(raw) } });
    } catch {
      return ok({ duplicate: true }); // already received → idempotent success
    }
    try {
      const result = provider.handleWebhook ? await provider.handleWebhook(JSON.parse(raw), ctx) : { recordsFetched: 0, metrics: [] };
      await persistResult(integrationId, result, `integration:${key}`);
      await db.integrationWebhook.update({ where: { id: hook.id }, data: { status: "PROCESSED", processedAt: new Date() } });
    } catch (e) {
      await db.integrationWebhook.update({ where: { id: hook.id }, data: { status: "FAILED", error: (e as Error).message.slice(0, 500) } });
      throw e;
    }
    return ok({ received: true });
  } catch (e) {
    return handleError(e);
  }
}
