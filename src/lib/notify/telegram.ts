import "server-only";

/**
 * Lead notifications to a Telegram chat. Configure in the environment
 * (never NEXT_PUBLIC_): TELEGRAM_LEADS_BOT_TOKEN (falls back to TELEGRAM_BOT_TOKEN)
 * and TELEGRAM_LEADS_CHAT_ID.
 * When either is missing this is a no-op. Failures never break form submits.
 */
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function notifyLead(title: string, fields: Record<string, string | number | null | undefined>): Promise<void> {
  const token = process.env.TELEGRAM_LEADS_BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_LEADS_CHAT_ID;
  if (!token || !chatId) return;
  const lines = Object.entries(fields)
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "")
    .map(([k, v]) => `<b>${esc(k)}:</b> ${esc(String(v)).slice(0, 1500)}`);
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: `🔔 <b>${esc(title)}</b>\n\n${lines.join("\n")}`, parse_mode: "HTML", disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // swallow: the lead is already stored in the database
  }
}
