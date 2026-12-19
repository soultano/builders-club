// Registers the leads bot webhook, commands and descriptions.
// Usage: TELEGRAM_LEADS_BOT_TOKEN=... TELEGRAM_WEBHOOK_SECRET=... [APP_URL=https://claudebro.uz] node scripts/telegram-bot-setup.mjs
// Values are read from the environment only and never printed.
const token = process.env.TELEGRAM_LEADS_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const base = process.env.APP_URL || "https://claudebro.uz";
if (!token || !secret) {
  console.error("TELEGRAM_LEADS_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET are required");
  process.exit(1);
}
const call = async (method, body) => {
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  console.log(method, j.ok ? "ok" : `FAILED: ${j.description}`);
  return j;
};

await call("setWebhook", { url: `${base}/api/telegram/bot`, secret_token: secret, allowed_updates: ["message"], drop_pending_updates: true });
await call("setMyCommands", { commands: [{ command: "start", description: "Boshlash / Начать" }] });
await call("setMyDescription", { description: "BUILDERS CLUB — sayt, bot, o'yin va reklama AI-agentlar bilan. Arizangizni yozing." , language_code: "uz" });
await call("setMyDescription", { description: "BUILDERS CLUB — сайты, боты, игры и реклама с помощью AI-агентов. Напишите, что нужно сделать." , language_code: "ru" });
await call("setMyDescription", { description: "BUILDERS CLUB — sayt, bot, o'yin va reklama AI-agentlar bilan. Arizangizni yozing." });
await call("setMyShortDescription", { short_description: "AI-studiya · claudebro.uz" });
const me = await call("getMe", {});
if (me.ok) console.log("bot:", "@" + me.result.username);
const info = await call("getWebhookInfo", {});
if (info.ok) console.log("webhook:", info.result.url, "pending:", info.result.pending_update_count, info.result.last_error_message ?? "");
