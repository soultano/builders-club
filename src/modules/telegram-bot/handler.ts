import "server-only";
import { db } from "@/lib/database/client";
import { SITE, formatUzs } from "@/content/site";
import { esc, tg, type TgMessage, type TgUpdate, type TgUser } from "./api";

/**
 * Leads bot (claudebro.uz):
 * - private chat: greets the client, shows the offer and card, takes requests
 *   (text, voice, photos, payment screenshots) and relays them to the admin group;
 * - admin group (TELEGRAM_LEADS_CHAT_ID): a reply to a relayed message is sent
 *   back to that client. Relayed messages carry a "#id<chatId>" tag for routing.
 * Requests are also stored as leads (source "telegram_bot").
 */

type Lang = "uz" | "ru" | "en";

const T: Record<Lang, { welcome: string; kb: string[][]; paid: string; askScreenshot: string; thanks: string; gotScreenshot: string }> = {
  uz: {
    welcome:
      "Assalomu alaykum! Bu BUILDERS CLUB — sayt, bot, o'yin va reklamani AI-agentlar bilan qilamiz.\n\n" +
      "🔥 Ta'til taklifi: siz bilan birga o'yin, sayt yoki bot yaratamiz — {price} so'm.\n\n" +
      "💳 Karta: <code>{card}</code> ({holder})\nTo'lovdan keyin skrinshotni shu yerga yuboring.\n\n" +
      "Yoki nima kerakligini yozing — matn yoki ovozli xabar. Bir kun ichida javob beramiz.",
    kb: [["🎮 O'yin", "🌐 Sayt"], ["🤖 Bot", "✨ Hammasi birga"], ["💳 To'ladim"]],
    paid: "💳 To'ladim",
    askScreenshot: "To'lov skrinshotini shu yerga yuboring 👇",
    thanks: "Rahmat! Arizangizni oldik, bir kun ichida javob beramiz.",
    gotScreenshot: "Skrinshotni oldik ✅ Tekshirib, tez orada yozamiz.",
  },
  ru: {
    welcome:
      "Здравствуйте! Это BUILDERS CLUB — делаем сайты, ботов, игры и рекламу с помощью AI-агентов.\n\n" +
      "🔥 Каникулярное предложение: создадим вместе с вами игру, сайт или бота за {price} сум.\n\n" +
      "💳 Карта: <code>{card}</code> ({holder})\nПосле оплаты пришлите сюда скриншот.\n\n" +
      "Или напишите, что нужно сделать — текстом или голосовым. Ответим в течение дня.",
    kb: [["🎮 Игра", "🌐 Сайт"], ["🤖 Бот", "✨ Всё вместе"], ["💳 Я оплатил(а)"]],
    paid: "💳 Я оплатил(а)",
    askScreenshot: "Пришлите сюда скриншот оплаты 👇",
    thanks: "Спасибо! Заявку получили, ответим в течение дня.",
    gotScreenshot: "Скриншот получили ✅ Проверим и скоро напишем.",
  },
  en: {
    welcome:
      "Hi! This is BUILDERS CLUB — we build websites, bots, games and ads with AI agents.\n\n" +
      "🔥 Holiday offer: we'll build a game, website or bot together with you for {price} UZS.\n\n" +
      "💳 Card: <code>{card}</code> ({holder})\nAfter paying, send the screenshot here.\n\n" +
      "Or just tell us what you need — text or voice. We reply within a day.",
    kb: [["🎮 Game", "🌐 Website"], ["🤖 Bot", "✨ All together"], ["💳 I've paid"]],
    paid: "💳 I've paid",
    askScreenshot: "Please send the payment screenshot here 👇",
    thanks: "Thanks! We got your request and will reply within a day.",
    gotScreenshot: "Screenshot received ✅ We'll check it and get back to you soon.",
  },
};

const langOf = (u?: TgUser): Lang => {
  const c = (u?.language_code ?? "").toLowerCase();
  if (c.startsWith("ru") || c.startsWith("uk") || c.startsWith("kk")) return "ru";
  if (c.startsWith("en")) return "en";
  return "uz";
};

const adminChat = () => process.env.TELEGRAM_LEADS_CHAT_ID || "";
const who = (u?: TgUser) => [u?.first_name, u?.last_name].filter(Boolean).join(" ") || "—";
const isMedia = (m: TgMessage) => Boolean(m.photo || m.document || m.voice || m.video || m.audio);
const isScreenshot = (m: TgMessage) => Boolean(m.photo || m.document);

function welcome(lang: Lang) {
  const card = SITE.card;
  return T[lang].welcome
    .replace("{price}", formatUzs(SITE.offerPriceUzs).replace(/ /g, lang === "en" ? "," : " "))
    .replace("{card}", esc(card?.number ?? "—"))
    .replace("{holder}", esc(card?.holder ?? ""));
}

async function reply(chatId: number, text: string, lang?: Lang) {
  await tg("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(lang ? { reply_markup: { keyboard: T[lang].kb, resize_keyboard: true, is_persistent: true } } : {}),
  });
}

/** Store or extend a lead: messages from one person within 30 minutes join one lead. */
async function saveLead(m: TgMessage, note: string, topic: string | null, lang: Lang): Promise<boolean> {
  const u = m.from;
  const key = u?.username ? `@${u.username}` : `tg:${m.chat.id}`;
  try {
    const recent = await db.lead.findFirst({
      where: { telegram: key, source: "telegram_bot", createdAt: { gte: new Date(Date.now() - 30 * 60_000) } },
      orderBy: { createdAt: "desc" },
    });
    if (recent) {
      await db.lead.update({
        where: { id: recent.id },
        data: { message: `${recent.message ?? ""}\n${note}`.slice(-4000), topic: recent.topic ?? topic },
      });
      return false;
    }
    await db.lead.create({
      data: { name: who(u).slice(0, 120), telegram: key, source: "telegram_bot", topic, message: note.slice(0, 4000), locale: lang },
    });
    return true;
  } catch {
    return false;
  }
}

async function relayToAdmins(m: TgMessage, label: string, copy = !m.text) {
  const admin = adminChat();
  if (!admin) return;
  const u = m.from;
  const tag = `#id${m.chat.id}`;
  const head =
    `${label}\n👤 ${esc(who(u))}${u?.username ? ` @${esc(u.username)}` : ""} · ${esc(u?.language_code ?? "?")}\n${tag}` +
    (m.text ? `\n\n${esc(m.text).slice(0, 3500)}` : "");
  await tg("sendMessage", { chat_id: admin, text: head, parse_mode: "HTML", disable_web_page_preview: true });
  if (copy) {
    const supportsCaption = isMedia(m);
    await tg("copyMessage", {
      chat_id: admin,
      from_chat_id: m.chat.id,
      message_id: m.message_id,
      ...(supportsCaption ? { caption: `${m.caption ? `${m.caption}\n\n` : ""}${tag}`.slice(0, 1000) } : {}),
    });
  }
}

/** Admin replied in the group to a relayed message → send the reply to that client. */
async function handleAdmin(m: TgMessage) {
  if (m.text?.startsWith("/chatid")) return reply(m.chat.id, `chat id: <code>${m.chat.id}</code>`);
  const src = m.reply_to_message;
  if (!src) return;
  const match = /#id(-?\d+)/.exec(`${src.text ?? ""}\n${src.caption ?? ""}`);
  if (!match) return;
  const res = await tg("copyMessage", { chat_id: Number(match[1]), from_chat_id: m.chat.id, message_id: m.message_id });
  await tg("setMessageReaction", { chat_id: m.chat.id, message_id: m.message_id, reaction: [{ type: "emoji", emoji: res ? "👍" : "👎" }] });
}

async function handlePrivate(m: TgMessage) {
  const lang = langOf(m.from);
  const text = m.text?.trim() ?? "";

  if (text.startsWith("/start")) {
    await reply(m.chat.id, welcome(lang), lang);
    const payload = text.split(" ")[1];
    // count bot visits per source (site, club, nardy…) even when the person never writes
    const u = m.from;
    await db.lead
      .create({
        data: {
          name: who(u).slice(0, 120),
          telegram: u?.username ? `@${u.username}` : `tg:${m.chat.id}`,
          source: "telegram_start",
          topic: payload?.slice(0, 60) || null,
          message: "/start",
          locale: lang,
        },
      })
      .catch(() => null);
    await relayToAdmins({ ...m, text: undefined }, `👋 <b>Новый человек в боте</b>${payload ? ` (start=${esc(payload)})` : ""}`, false);
    return;
  }
  if (text === T[lang].paid || Object.values(T).some((x) => x.paid === text)) {
    await reply(m.chat.id, T[lang].askScreenshot, lang);
    return;
  }

  const screenshot = isScreenshot(m);
  const kind = screenshot ? "📸 Скрин оплаты / фото" : m.voice ? "🎤 Голосовое" : m.contact ? "📞 Контакт" : "💬 Заявка";
  const note = text || (m.contact ? `контакт: ${m.contact.phone_number}` : `[${kind}]${m.caption ? ` ${m.caption}` : ""}`);
  const isNew = await saveLead(m, note, screenshot ? "payment_screenshot" : null, lang);
  await relayToAdmins(m, `<b>${kind}</b> — бот claudebro.uz`);
  if (screenshot) await reply(m.chat.id, T[lang].gotScreenshot);
  else if (isNew) await reply(m.chat.id, T[lang].thanks);
}

export async function handleUpdate(update: TgUpdate): Promise<void> {
  const m = update.message;
  if (!m || m.from?.is_bot) return;
  const admin = adminChat();
  if (admin && String(m.chat.id) === admin) return handleAdmin(m);
  if (m.chat.type === "private") return handlePrivate(m);
  // any other group: only answer /chatid (used once during setup)
  if (m.text?.startsWith("/chatid")) await reply(m.chat.id, `chat id: <code>${m.chat.id}</code>`);
}
