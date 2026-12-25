// Configure @Narrdibot: webhook, menu button (opens the Mini App), commands, descriptions.
// Usage: NARDY_BOT_TOKEN=... NARDY_WEBHOOK_SECRET=... [NARDY_URL=https://<game>.vercel.app | APP_URL=https://claudebro.uz] node scripts/nardy-bot-setup.mjs
const token = process.env.NARDY_BOT_TOKEN;
const secret = process.env.NARDY_WEBHOOK_SECRET;
// NARDY_URL = the game's own Vercel project (game served at "/"); fallback: APP_URL + /nardy.
const own = process.env.NARDY_URL?.replace(/\/$/, "");
const app = own || (process.env.APP_URL || "https://claudebro.uz").replace(/\/$/, "");
const webApp = own ? `${own}/` : `${app}/nardy`;
if (!token || !secret) {
  console.error("NARDY_BOT_TOKEN and NARDY_WEBHOOK_SECRET are required");
  process.exit(1);
}
const call = async (method, body) => {
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const j = await r.json();
  console.log(method, j.ok ? "ok" : j.description);
  return j.result;
};

await call("setWebhook", { url: `${app}/api/nardy/webhook`, secret_token: secret, allowed_updates: ["message"], drop_pending_updates: true });
await call("setChatMenuButton", { menu_button: { type: "web_app", text: "🎲 Играть", web_app: { url: webApp } } });
await call("setMyCommands", { commands: [{ command: "start", description: "Играть в нарды" }] });
await call("setMyCommands", { commands: [{ command: "start", description: "Nard o‘ynash" }], language_code: "uz" });
await call("setMyDescription", { description: "🎲 Классические длинные нарды в Telegram. Соперники онлайн, игра с друзьями по ссылке, лиги, рейтинг городов и стран. Вызывайте друзей!" });
await call("setMyDescription", { description: "🎲 Klassik uzun nard Telegramda. Onlayn raqiblar, do‘stlar bilan havola orqali, ligalar, shahar va davlatlar reytingi. Do‘stlarni chaqiring!", language_code: "uz" });
await call("setMyShortDescription", { short_description: "Длинные нарды: онлайн, лиги, рейтинг городов 🎲" });
await call("setMyShortDescription", { short_description: "Uzun nard: onlayn, ligalar, shaharlar reytingi 🎲", language_code: "uz" });
const me = await call("getMe");
console.log("bot:", me?.username);
const info = await call("getWebhookInfo");
console.log("webhook:", info?.url, "pending:", info?.pending_update_count, info?.last_error_message ?? "");
