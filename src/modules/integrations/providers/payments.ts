import { createHmac } from "node:crypto";
import { safeEqual } from "@/lib/security/crypto";
import type { IntegrationProvider } from "../types";

const caps = function (this: IntegrationProvider) {
  return this.capabilities;
};

/**
 * Stripe — webhook signature verification implemented (Stripe-Signature
 * scheme v1). Verified `checkout.session.completed` / `payment_intent.succeeded`
 * events become ledger PROPOSALS (human approval), never direct postings.
 * Note: Stripe availability for Uzbekistan-registered entities is limited.
 */
export const stripe: IntegrationProvider = {
  key: "stripe",
  name: "Stripe",
  category: "payments",
  type: "WEBHOOK",
  authMethod: "webhook_secret",
  implementation: "PARTIAL",
  capabilities: ["payments", "webhooks"],
  credentials: [
    { key: "webhook_secret", label: "Webhook signing secret (whsec_…)", envVar: "STRIPE_WEBHOOK_SECRET", secret: true, required: true },
    { key: "secret_key", label: "Restricted API key (read-only)", envVar: "STRIPE_SECRET_KEY", secret: true, required: false },
  ],
  availableData: ["Payment events (webhooks)", "Balance transactions (API — pending)"],
  permissions: ["Webhook endpoint registered in Stripe dashboard", "Restricted key with read access"],
  limitations: ["Stripe accounts are not available to entities registered in Uzbekistan — usable via a foreign entity only", "Amounts arrive in minor units"],
  docsUrl: "https://docs.stripe.com/webhooks",
  defaultSyncMinutes: null,
  getCapabilities: caps,
  async verifyWebhook(raw, headers, ctx) {
    const secret = await ctx.credential("webhook_secret");
    const sig = headers.get("stripe-signature") ?? "";
    const parts = Object.fromEntries(sig.split(",").map((kv) => kv.split("=") as [string, string]));
    let valid = false;
    if (secret && parts.t && parts.v1) {
      const expected = createHmac("sha256", secret).update(`${parts.t}.${raw}`).digest("hex");
      const fresh = Math.abs(Date.now() / 1000 - Number(parts.t)) < 300;
      valid = fresh && safeEqual(expected, parts.v1);
    }
    let eventId: string | null = null, eventType: string | null = null;
    try {
      const j = JSON.parse(raw) as { id?: string; type?: string };
      eventId = j.id ?? null;
      eventType = j.type ?? null;
    } catch {}
    return { valid, eventId, eventType };
  },
  async handleWebhook(payload) {
    const e = payload as { type: string; data: { object: { id: string; amount_received?: number; amount_total?: number; currency: string; created: number } } };
    if (e.type !== "payment_intent.succeeded" && e.type !== "checkout.session.completed") return { recordsFetched: 1, metrics: [] };
    const o = e.data.object;
    const minor = o.amount_received ?? o.amount_total ?? 0;
    return {
      recordsFetched: 1,
      metrics: [],
      transactionProposals: [
        {
          reason: `Stripe ${e.type}`,
          payload: {
            type: "REVENUE",
            amount: (minor / 100).toFixed(2),
            currency: o.currency.toUpperCase(),
            occurredAt: new Date(o.created * 1000).toISOString(),
            paymentStatus: "PAID",
            externalProvider: "stripe",
            externalReference: o.id,
            description: `Stripe ${e.type} ${o.id}`,
          },
        },
      ],
    };
  },
};

export const payme: IntegrationProvider = {
  key: "payme",
  name: "Payme (Merchant API)",
  category: "payments",
  type: "WEBHOOK",
  authMethod: "basic",
  implementation: "INTERFACE_ONLY",
  capabilities: ["payments", "webhooks"],
  credentials: [{ key: "merchant_key", label: "Merchant key (Basic auth password for Paycom → merchant calls)", envVar: "PAYME_MERCHANT_KEY", secret: true, required: true }],
  availableData: ["CheckPerformTransaction / CreateTransaction / PerformTransaction / CancelTransaction JSON-RPC calls"],
  permissions: ["Merchant contract with Payme (business.payme.uz)", "Endpoint URL registered in the merchant cabinet"],
  limitations: [
    "Payme calls OUR endpoint (JSON-RPC) — requires an order model, amount validation in tiyin and state machine; not implemented until business rules are defined",
    "Test sandbox available at test.paycom.uz",
  ],
  docsUrl: "https://developer.help.paycom.uz/",
  defaultSyncMinutes: null,
  getCapabilities: caps,
};

export const click: IntegrationProvider = {
  key: "click",
  name: "Click (SHOP API)",
  category: "payments",
  type: "WEBHOOK",
  authMethod: "webhook_secret",
  implementation: "INTERFACE_ONLY",
  capabilities: ["payments", "webhooks"],
  credentials: [{ key: "secret_key", label: "SECRET_KEY for MD5 sign_string", envVar: "CLICK_SECRET_KEY", secret: true, required: true }],
  configFields: [
    { key: "serviceId", label: "service_id", required: true },
    { key: "merchantId", label: "merchant_id", required: true },
  ],
  availableData: ["Prepare / Complete callbacks with click_trans_id, amount, sign_string"],
  permissions: ["Merchant agreement with Click (click.uz)", "Prepare/Complete URLs registered with Click"],
  limitations: ["Not implemented until an order/payment state machine is configured", "Signature is MD5 — must also validate amount against our order"],
  docsUrl: "https://docs.click.uz/en/click-api-request/",
  defaultSyncMinutes: null,
  getCapabilities: caps,
};

export const crypto: IntegrationProvider = {
  key: "crypto",
  name: "Crypto payments",
  category: "payments",
  type: "MANUAL",
  authMethod: "none",
  implementation: "MANUAL_ONLY",
  capabilities: ["manual_entry"],
  credentials: [],
  availableData: ["Manually recorded transfers with tx hash as external reference"],
  permissions: [],
  limitations: ["Legal framework for crypto in Uzbekistan (NAPP licensing) must be checked before accepting payments", "No provider selected"],
  docsUrl: "https://napp.uz/",
  defaultSyncMinutes: null,
  getCapabilities: caps,
};

export const manual: IntegrationProvider = {
  key: "manual",
  name: "Manual entry & CSV import",
  category: "manual",
  type: "CSV_IMPORT",
  authMethod: "none",
  implementation: "IMPLEMENTED",
  capabilities: ["manual_entry"],
  credentials: [],
  availableData: ["Any metric or transaction entered in Admin or imported via CSV"],
  permissions: ["Admin role with the relevant write permission"],
  limitations: ["Marked as collection_method = MANUAL / CSV_IMPORT and UNVERIFIED until verified"],
  docsUrl: "/admin/financials",
  defaultSyncMinutes: null,
  getCapabilities: caps,
};
