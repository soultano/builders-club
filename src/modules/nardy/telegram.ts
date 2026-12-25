import "server-only";
import type { NardyPlayer } from "@/generated/prisma/client";
import { nardyBotToken } from "./auth";
import { recordPlay } from "@/modules/xpromo/service";
import { FRIEND_TITLES, REFERRAL_BONUS, REFERRAL_GAMES, referralLink } from "./meta";

let mainAppCache: { value: boolean; at: number } | null = null;
/** Whether @BotFather has the bot's Main Mini App enabled (cached for 10 minutes). */
export async function hasMainApp(): Promise<boolean> {
  if (mainAppCache && Date.now() - mainAppCache.at < 10 * 60_000) return mainAppCache.value;
  const me = await tgNardy<{ has_main_web_app?: boolean }>("getMe", {});
  const value = !!me?.has_main_web_app;
  if (me) mainAppCache = { value, at: Date.now() };
  return value;
}

export async function tgNardy<T = unknown>(method: string, body: Record<string, unknown>): Promise<T | null> {
  const token = nardyBotToken();
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    const json = (await res.json()) as { ok: boolean; result?: T };
    return json.ok ? (json.result ?? null) : null;
  } catch {
    return null;
  }
}

export const appUrl = (query = "") => `${(process.env.APP_URL || "https://claudebro.uz").replace(/\/$/, "")}/nardy${query}`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function shareUrl(link: string, text: string) {
  return `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
}

export async function notifyInviteAccepted(inviter: NardyPlayer, friend: NardyPlayer, gameId: string) {
  const ru = !inviter.lang?.startsWith("uz");
  const text = ru
    ? `🎲 <b>${esc(friend.firstName)}</b> принял(а) ваш вызов! Партия уже идёт.`
    : `🎲 <b>${esc(friend.firstName)}</b> chaqiruvingizni qabul qildi! O‘yin boshlandi.`;
  await tgNardy("sendMessage", {
    chat_id: inviter.tgId.toString(),
    text,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [[{ text: ru ? "▶️ К доске" : "▶️ Taxtaga", web_app: { url: appUrl(`?game=${gameId}`) } }]] },
  });
}

export async function notifyReferralBonus(inviter: NardyPlayer, friend: NardyPlayer, title: (typeof FRIEND_TITLES)[number] | null) {
  const ru = !inviter.lang?.startsWith("uz");
  let text = ru
    ? `🎁 Ваш друг <b>${esc(friend.firstName)}</b> сыграл ${REFERRAL_GAMES} партии. Вам +${REFERRAL_BONUS} к рейтингу! Друзей засчитано: ${inviter.friends}.`
    : `🎁 Do‘stingiz <b>${esc(friend.firstName)}</b> ${REFERRAL_GAMES} ta o‘yin o‘ynadi. Sizga reytingga +${REFERRAL_BONUS}! Hisoblangan do‘stlar: ${inviter.friends}.`;
  if (title)
    text += ru
      ? `\n\n${title.icon} Новое звание: <b>${title.ru}</b>! Ещё +${title.bonus} к рейтингу. Звание видят все соперники и весь рейтинг.`
      : `\n\n${title.icon} Yangi unvon: <b>${title.uz}</b>! Yana reytingga +${title.bonus}. Unvonni barcha raqiblar va reyting ko‘radi.`;
  await tgNardy("sendMessage", {
    chat_id: inviter.tgId.toString(),
    text,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [[{ text: ru ? "👥 Мои друзья" : "👥 Do‘stlarim", web_app: { url: appUrl("?screen=friends") } }]] },
  });
}

/** The invited friend's welcome gift after their first games. */
export async function notifyFriendGift(friend: NardyPlayer, inviter: NardyPlayer) {
  const ru = !friend.lang?.startsWith("uz");
  await tgNardy("sendMessage", {
    chat_id: friend.tgId.toString(),
    text: ru
      ? `🎁 Подарок от <b>${esc(inviter.firstName)}</b>, который вас пригласил: +${REFERRAL_BONUS} к рейтингу! Позовите своих друзей — получите столько же за каждого.`
      : `🎁 Sizni taklif qilgan <b>${esc(inviter.firstName)}</b>dan sovg‘a: reytingga +${REFERRAL_BONUS}! Do‘stlaringizni chaqiring — har biri uchun shuncha olasiz.`,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [[{ text: ru ? "👥 Позвать друзей" : "👥 Do‘stlarni chaqirish", web_app: { url: appUrl("?screen=friends") } }]] },
  });
}

type Msg = {
  chat: { id: number; type: string };
  from?: { id: number; first_name?: string; last_name?: string; username?: string; language_code?: string; is_bot?: boolean };
  text?: string;
};

/** Webhook: greet, record the referrer from the /start payload, open the Mini App. */
export async function handleNardyUpdate(update: { message?: Msg }, deps: {
  upsert: (u: NonNullable<Msg["from"]>) => Promise<NardyPlayer>;
  attach: (p: NardyPlayer, payload: string | null) => Promise<void>;
}) {
  const m = update.message;
  if (!m || m.chat.type !== "private" || !m.from || m.from.is_bot) return;
  const player = await deps.upsert(m.from);
  const text = m.text ?? "";
  const start = /^\/start(?:\s+(\S+))?/.exec(text);
  const payload = start?.[1] ?? null;
  if (payload) await deps.attach(player, payload);
  // came from the card of another of our games (t.me/Narrdibot?start=xp_<game>)
  if (payload?.startsWith("xp_")) await recordPlay(player.tgId, "nardy", false, payload).catch(() => {});

  const ru = !(m.from.language_code ?? "").startsWith("uz");
  const code = payload && /^g_([A-Z0-9]{6})$/.exec(payload)?.[1];
  const url = appUrl(code ? `?join=${code}` : "");
  const ref = referralLink(player.tgId.toString(), await hasMainApp());
  const welcome = code
    ? ru
      ? "🎲 Вас вызвали на партию в длинные нарды! Жмите кнопку — доска уже ждёт."
      : "🎲 Sizni uzun nard o‘yiniga chaqirishdi! Tugmani bosing — taxta tayyor."
    : ru
      ? "🎲 <b>Нарды</b> — классические длинные нарды прямо в Telegram.\n\n• Соперник онлайн за пару секунд\n• Лиги: Бронза → Легенда\n• Рейтинг вашего города, страны и мира\n• Зовите друзей: +" +
        REFERRAL_BONUS +
        " к рейтингу вам и другу, звания «Заводила», «Душа компании», «Аксакал»"
      : "🎲 <b>Nard</b> — klassik uzun nard Telegram ichida.\n\n• Onlayn raqib bir necha soniyada\n• Ligalar: Bronza → Afsona\n• Shahringiz, davlatingiz va dunyo reytingi\n• Do‘stlarni chaqiring: sizga va do‘stingizga reytingga +" +
        REFERRAL_BONUS +
        ", «Tashabbuskor», «Davra ko‘rki», «Oqsoqol» unvonlari";
  await tgNardy("sendMessage", {
    chat_id: m.chat.id,
    text: welcome,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [{ text: ru ? "🎲 Играть" : "🎲 O‘ynash", web_app: { url } }],
        [{ text: ru ? "👥 Позвать друга" : "👥 Do‘stni chaqirish", url: shareUrl(ref, ru ? "Сыграем в нарды? 🎲" : "Nard o‘ynaymizmi? 🎲") }],
      ],
    },
  });
}
