import "server-only";
import type { NardyPlayer } from "@/generated/prisma/client";
import { nardyBotToken } from "./auth";
import { recordPlay } from "@/modules/xpromo/service";
import { FRIEND_TITLES, playerLang, REFERRAL_BONUS, REFERRAL_GAMES, referralLink, type Lang } from "./meta";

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

/** Mini App URL. NARDY_URL = the game's own Vercel address (game at "/"); else APP_URL + /nardy. */
export const appUrl = (query = "") => {
  const own = process.env.NARDY_URL?.replace(/\/$/, "");
  return own ? `${own}/${query}` : `${(process.env.APP_URL || "https://claudebro.uz").replace(/\/$/, "")}/nardy${query}`;
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function shareUrl(link: string, text: string) {
  return `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
}

const pick = (lang: Lang, v: Record<Lang, string>) => v[lang];

export async function notifyInviteAccepted(inviter: NardyPlayer, friend: NardyPlayer, gameId: string) {
  const l = playerLang(inviter);
  const name = `<b>${esc(friend.firstName)}</b>`;
  await tgNardy("sendMessage", {
    chat_id: inviter.tgId.toString(),
    text: pick(l, {
      ru: `🎲 ${name} принял(а) ваш вызов! Партия уже идёт.`,
      uz: `🎲 ${name} chaqiruvingizni qabul qildi! O‘yin boshlandi.`,
      en: `🎲 ${name} accepted your challenge! The game is on.`,
    }),
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [[{ text: pick(l, { ru: "▶️ К доске", uz: "▶️ Taxtaga", en: "▶️ To the board" }), web_app: { url: appUrl(`?game=${gameId}`) } }]],
    },
  });
}

export async function notifyReferralBonus(inviter: NardyPlayer, friend: NardyPlayer, title: (typeof FRIEND_TITLES)[number] | null) {
  const l = playerLang(inviter);
  const name = `<b>${esc(friend.firstName)}</b>`;
  let text = pick(l, {
    ru: `🎁 Ваш друг ${name} сыграл ${REFERRAL_GAMES} партии. Вам +${REFERRAL_BONUS} к рейтингу! Друзей засчитано: ${inviter.friends}.`,
    uz: `🎁 Do‘stingiz ${name} ${REFERRAL_GAMES} ta o‘yin o‘ynadi. Sizga reytingga +${REFERRAL_BONUS}! Hisoblangan do‘stlar: ${inviter.friends}.`,
    en: `🎁 Your friend ${name} has played ${REFERRAL_GAMES} games. You get +${REFERRAL_BONUS} rating! Friends counted: ${inviter.friends}.`,
  });
  if (title)
    text += pick(l, {
      ru: `\n\n${title.icon} Новое звание: <b>${title.ru}</b>! Ещё +${title.bonus} к рейтингу. Звание видят все соперники и весь рейтинг.`,
      uz: `\n\n${title.icon} Yangi unvon: <b>${title.uz}</b>! Yana reytingga +${title.bonus}. Unvonni barcha raqiblar va reyting ko‘radi.`,
      en: `\n\n${title.icon} New title: <b>${title.en}</b>! Another +${title.bonus} rating. Every opponent and the whole leaderboard can see it.`,
    });
  await tgNardy("sendMessage", {
    chat_id: inviter.tgId.toString(),
    text,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [[{ text: pick(l, { ru: "👥 Мои друзья", uz: "👥 Do‘stlarim", en: "👥 My friends" }), web_app: { url: appUrl("?screen=friends") } }]],
    },
  });
}

/** The invited friend's welcome gift after their first games. */
export async function notifyFriendGift(friend: NardyPlayer, inviter: NardyPlayer) {
  const l = playerLang(friend);
  const name = `<b>${esc(inviter.firstName)}</b>`;
  await tgNardy("sendMessage", {
    chat_id: friend.tgId.toString(),
    text: pick(l, {
      ru: `🎁 Подарок от ${name}, который вас пригласил: +${REFERRAL_BONUS} к рейтингу! Позовите своих друзей — получите столько же за каждого.`,
      uz: `🎁 Sizni taklif qilgan ${name}dan sovg‘a: reytingga +${REFERRAL_BONUS}! Do‘stlaringizni chaqiring — har biri uchun shuncha olasiz.`,
      en: `🎁 A gift from ${name}, who invited you: +${REFERRAL_BONUS} rating! Invite your own friends and get the same for each of them.`,
    }),
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [{ text: pick(l, { ru: "👥 Позвать друзей", uz: "👥 Do‘stlarni chaqirish", en: "👥 Invite friends" }), web_app: { url: appUrl("?screen=friends") } }],
      ],
    },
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

  const l = playerLang({ uiLang: player.uiLang, lang: m.from.language_code });
  const code = payload && /^g_([A-Z0-9]{6})$/.exec(payload)?.[1];
  const url = appUrl(code ? `?join=${code}` : "");
  const ref = referralLink(player.tgId.toString(), await hasMainApp());
  const welcome = code
    ? pick(l, {
        ru: "🎲 Вас вызвали на партию в длинные нарды! Жмите кнопку — доска уже ждёт.",
        uz: "🎲 Sizni uzun nard o‘yiniga chaqirishdi! Tugmani bosing — taxta tayyor.",
        en: "🎲 You've been challenged to a game of long backgammon! Tap the button, the board is ready.",
      })
    : pick(l, {
        ru: `🎲 <b>Нарды</b> — классические длинные нарды прямо в Telegram.\n\n• Соперник онлайн за пару секунд\n• Лиги: Бронза → Легенда\n• Рейтинг вашего города, страны и мира\n• Зовите друзей: +${REFERRAL_BONUS} к рейтингу вам и другу, звания «Заводила», «Душа компании», «Аксакал»\n\nЯзык: русский, oʻzbekcha, English — меняется в игре.`,
        uz: `🎲 <b>Nard</b> — klassik uzun nard Telegram ichida.\n\n• Onlayn raqib bir necha soniyada\n• Ligalar: Bronza → Afsona\n• Shahringiz, davlatingiz va dunyo reytingi\n• Do‘stlarni chaqiring: sizga va do‘stingizga reytingga +${REFERRAL_BONUS}, «Tashabbuskor», «Davra ko‘rki», «Oqsoqol» unvonlari\n\nTil: oʻzbekcha, русский, English — o‘yin ichida almashtiriladi.`,
        en: `🎲 <b>Nardy</b>: classic long backgammon right in Telegram.\n\n• A live opponent in seconds\n• Leagues: Bronze → Legend\n• City, country and world rankings\n• Invite friends: +${REFERRAL_BONUS} rating for you and your friend, titles «Ringleader», «Life of the party», «Aksakal»\n\nLanguage: English, oʻzbekcha, русский; switch it in the game.`,
      });
  await tgNardy("sendMessage", {
    chat_id: m.chat.id,
    text: welcome,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [{ text: pick(l, { ru: "🎲 Играть", uz: "🎲 O‘ynash", en: "🎲 Play" }), web_app: { url } }],
        [
          {
            text: pick(l, { ru: "👥 Позвать друга", uz: "👥 Do‘stni chaqirish", en: "👥 Invite a friend" }),
            url: shareUrl(ref, pick(l, { ru: "Сыграем в нарды? 🎲", uz: "Nard o‘ynaymizmi? 🎲", en: "Fancy a game of nardy? 🎲" })),
          },
        ],
      ],
    },
  });
}
