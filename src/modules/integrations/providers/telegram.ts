import { safeEqual } from "@/lib/security/crypto";
import type { IntegrationProvider } from "../types";

/**
 * Telegram Bot API. What it CAN do: member count of a channel/group where the
 * bot is a member/admin (getChatMemberCount), receive bot updates & payment
 * events (Telegram Stars `successful_payment`) via webhook.
 * What it CANNOT do: channel views/reach/statistics (only in the Telegram
 * client "Statistics" or via MTProto stats.getBroadcastStats with a user
 * session — not implemented, see docs/INTEGRATIONS_ARCHITECTURE.md).
 */
export const telegram: IntegrationProvider = {
  key: "telegram_bot",
  name: "Telegram Bot API",
  category: "messaging",
  type: "OFFICIAL_API",
  authMethod: "bot_token",
  implementation: "PARTIAL",
  capabilities: ["audience_metrics", "webhooks", "payments"],
  credentials: [
    { key: "bot_token", label: "Bot token from @BotFather", envVar: "TELEGRAM_BOT_TOKEN", secret: true, required: true },
    { key: "webhook_secret", label: "Webhook secret token (X-Telegram-Bot-Api-Secret-Token)", envVar: "TELEGRAM_WEBHOOK_SECRET", secret: true, required: false },
  ],
  configFields: [{ key: "chatId", label: "Channel @username or numeric chat id", required: true, placeholder: "@builders_club" }],
  availableData: ["Channel/group member count (bot must be a member/admin)", "Bot updates", "Telegram Stars payments (successful_payment) → proposals"],
  permissions: ["Bot added to the channel as administrator (read-only rights are enough)"],
  limitations: [
    "Bot API does not expose channel views, reach or post statistics",
    "Detailed stats need MTProto (user session) — not implemented, manual entry instead",
    "Mini App usage analytics must be emitted by the Mini App itself",
  ],
  docsUrl: "https://core.telegram.org/bots/api",
  defaultSyncMinutes: 360,
  getCapabilities() {
    return this.capabilities;
  },
  async testConnection(ctx) {
    const token = await ctx.credential("bot_token");
    if (!token) return { ok: false, message: "Missing TELEGRAM_BOT_TOKEN" };
    const r = await ctx.http<{ ok: boolean; result: { username: string } }>(`https://api.telegram.org/bot${token}/getMe`);
    return { ok: r.ok, message: `Bot @${r.result.username}` };
  },
  async syncData(ctx) {
    const token = await ctx.credential("bot_token");
    if (!token) throw new Error("Missing TELEGRAM_BOT_TOKEN");
    const chatId = String(ctx.config.chatId ?? "");
    if (!chatId) throw new Error("Configure chatId");
    const r = await ctx.http<{ ok: boolean; result: number }>(`https://api.telegram.org/bot${token}/getChatMemberCount?chat_id=${encodeURIComponent(chatId)}`);
    const today = new Date(new Date().toISOString().slice(0, 10));
    return {
      recordsFetched: 1,
      metrics: [{ metricKey: "telegram.members", value: r.result, date: today, dimension: `chat:${chatId}` }],
      channelSnapshot: { subscribers: r.result },
    };
  },
  async verifyWebhook(_raw, headers, ctx) {
    const secret = await ctx.credential("webhook_secret");
    const got = headers.get("x-telegram-bot-api-secret-token");
    const valid = !!secret && !!got && safeEqual(secret, got);
    let eventId: string | null = null;
    try {
      eventId = String((JSON.parse(_raw) as { update_id?: number }).update_id ?? "") || null;
    } catch {}
    return { valid, eventId, eventType: "update" };
  },
  async handleWebhook(payload) {
    const p = payload as { message?: { successful_payment?: { currency: string; total_amount: number; telegram_payment_charge_id: string }; date: number } };
    const pay = p.message?.successful_payment;
    if (!pay) return { recordsFetched: 1, metrics: [] };
    return {
      recordsFetched: 1,
      metrics: [],
      transactionProposals: [
        {
          reason: "Telegram successful_payment webhook",
          payload: {
            type: "REVENUE",
            amount: String(pay.total_amount), // XTR (Stars) are integers; fiat uses minor units — reviewer must confirm
            currency: pay.currency === "XTR" ? "USD" : pay.currency,
            occurredAt: new Date((p.message?.date ?? Date.now() / 1000) * 1000).toISOString(),
            paymentStatus: "PAID",
            externalProvider: "telegram",
            externalReference: pay.telegram_payment_charge_id,
            description: `Telegram payment ${pay.currency} ${pay.total_amount} (verify amount/currency before approving)`,
          },
        },
      ],
    };
  },
};
