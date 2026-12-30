import "server-only";
import { db } from "@/lib/database/client";
import { SITE } from "@/content/site";
import { esc, tg, type TgMessage, type TgUpdate, type TgUser } from "./api";
import { agentReply, briefForOwner, describePayload, saveTurn } from "./sales-agent";

/**
 * Leads bot (claudebro.uz):
 * - private chat: an AI sales manager (./sales-agent) talks to the client, quotes the live
 *   ad prices and hands out the card. The owner is NOT disturbed until a payment
 *   screenshot arrives: then the screenshot and an AI brief of the deal go to the owner.
 * - owner (private chat of @SITE.telegram, or OWNER_TELEGRAM_ID / TELEGRAM_LEADS_CHAT_ID):
 *   a reply to a pushed message is sent back to that client. Pushed messages carry a
 *   "#id<chatId>" tag for routing. The model never confirms a payment; the owner does.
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
    kb: [["📊 Narxlar va qamrov", "💳 To'ladim"]],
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
    kb: [["📊 Цены и охваты", "💳 Я оплатил(а)"]],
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
    kb: [["📊 Prices and reach", "💳 I've paid"]],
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
const OWNER_KEY = "telegram.owner_chat_id";

/** Where payments go: env override, else the owner's private chat (self-registered), else the admin group. */
async function ownerChat(): Promise<string> {
  if (process.env.OWNER_TELEGRAM_ID) return process.env.OWNER_TELEGRAM_ID;
  const s = await db.setting.findUnique({ where: { key: OWNER_KEY } }).catch(() => null);
  const id = s?.value as { chatId?: number } | null;
  return id?.chatId ? String(id.chatId) : adminChat();
}

/** The owner registers by writing to the bot from @SITE.telegram (or the id in OWNER_TELEGRAM_ID). */
const isOwner = (m: TgMessage) =>
  m.chat.type === "private" &&
  (process.env.OWNER_TELEGRAM_ID
    ? String(m.from?.id) === process.env.OWNER_TELEGRAM_ID
    : (m.from?.username ?? "").toLowerCase() === SITE.telegram.toLowerCase());

async function registerOwner(m: TgMessage) {
  if (process.env.OWNER_TELEGRAM_ID) return false;
  const cur = await db.setting.findUnique({ where: { key: OWNER_KEY } }).catch(() => null);
  if ((cur?.value as { chatId?: number } | null)?.chatId === m.chat.id) return false;
  await db.setting
    .upsert({ where: { key: OWNER_KEY }, create: { key: OWNER_KEY, value: { chatId: m.chat.id } }, update: { value: { chatId: m.chat.id } } })
    .catch(() => null);
  return true;
}
const who = (u?: TgUser) => [u?.first_name, u?.last_name].filter(Boolean).join(" ") || "—";
const isMedia = (m: TgMessage) => Boolean(m.photo || m.document || m.voice || m.video || m.audio);
const isScreenshot = (m: TgMessage) => Boolean(m.photo || m.document);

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

async function relayToAdmins(m: TgMessage, label: string, copy = !m.text, extra = "") {
  const admin = await ownerChat();
  if (!admin) return;
  const u = m.from;
  const tag = `#id${m.chat.id}`;
  const head =
    `${label}\n👤 ${esc(who(u))}${u?.username ? ` @${esc(u.username)}` : ""} · ${esc(u?.language_code ?? "?")}\n${tag}` +
    (m.text ? `\n\n${esc(m.text).slice(0, 3500)}` : "") +
    (extra ? `\n\n${esc(extra).slice(0, 3000)}` : "");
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
async function handleAdmin(m: TgMessage): Promise<boolean> {
  if (m.text?.startsWith("/chatid")) {
    await reply(m.chat.id, `chat id: <code>${m.chat.id}</code>`);
    return true;
  }
  const src = m.reply_to_message;
  if (!src) return false;
  const match = /#id(-?\d+)/.exec(`${src.text ?? ""}\n${src.caption ?? ""}`);
  if (!match) return false;
  if (m.text) await saveTurn(Number(match[1]), "assistant", `[ответ владельца] ${m.text}`);
  const res = await tg("copyMessage", { chat_id: Number(match[1]), from_chat_id: m.chat.id, message_id: m.message_id });
  await tg("setMessageReaction", { chat_id: m.chat.id, message_id: m.message_id, reaction: [{ type: "emoji", emoji: res ? "👍" : "👎" }] });
  return true;
}

const NEED_TEXT: Record<Lang, string> = {
  uz: "Iltimos, matn bilan yozing — ovozli xabarlarni hozircha o‘qiy olmayman 🙏",
  ru: "Напишите, пожалуйста, текстом — голосовые я пока не слушаю 🙏",
  en: "Please type your message — I can’t listen to voice notes yet 🙏",
};
const BUSY: Record<Lang, string> = {
  uz: "Xabaringizni oldik. Tez orada javob beramiz.",
  ru: "Сообщение получили, скоро ответим.",
  en: "Got your message, we’ll reply soon.",
};

/** Ask the AI manager and send its answer (static fallback if the model is unavailable). */
async function answer(m: TgMessage, lang: Lang) {
  await tg("sendChatAction", { chat_id: m.chat.id, action: "typing" });
  const text = await agentReply(m.chat.id, m.from?.language_code ?? lang);
  const out = text ?? BUSY[lang];
  await tg("sendMessage", { chat_id: m.chat.id, text: out.slice(0, 4000), disable_web_page_preview: true, reply_markup: { keyboard: T[lang].kb, resize_keyboard: true, is_persistent: true } });
  if (text) await saveTurn(m.chat.id, "assistant", text);
}

async function handlePrivate(m: TgMessage) {
  const lang = langOf(m.from);
  const text = m.text?.trim() ?? "";

  if (isOwner(m)) {
    if (await registerOwner(m)) {
      await reply(m.chat.id, "✅ Вы владелец бота. Сюда будут приходить только оплаты: скрин клиента и сводка сделки. Ответьте реплаем на такое сообщение, и ответ уйдёт клиенту. Остальные ваши сообщения бот считает тестом и отвечает как клиенту.");
    }
    if (m.reply_to_message && (await handleAdmin(m))) return;
  }

  if (text.startsWith("/start")) {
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
    await saveTurn(
      m.chat.id,
      "event",
      payload?.startsWith("ad_") || payload === "ny_offer" || payload === "games_offer"
        ? `клиент открыл бота кнопкой «Заказать» на claudebro.uz, выбрал: ${describePayload(payload)}. Поздоровайся, назови цену именно этого варианта и спроси о продукте.`
        : `клиент запустил бота${payload ? ` (метка ${payload})` : ""}. Поздоровайся, в 2–3 предложениях скажи, что мы делаем рекламные интеграции-обзоры в наших каналах (и сайты/боты/игры), и спроси, что он хочет прорекламировать.`,
    );
    return answer(m, lang);
  }
  if (text === T[lang].paid || Object.values(T).some((x) => x.paid === text)) {
    await saveTurn(m.chat.id, "event", "клиент нажал «Я оплатил» — ждём скриншот");
    await reply(m.chat.id, T[lang].askScreenshot, lang);
    return;
  }

  const screenshot = isScreenshot(m);
  if (screenshot) {
    await saveLead(m, `[скрин оплаты]${m.caption ? ` ${m.caption}` : ""}`, "payment_screenshot", lang);
    await saveTurn(m.chat.id, "event", `клиент прислал скриншот оплаты${m.caption ? ` с подписью: ${m.caption}` : ""}; владелец проверит`);
    await reply(m.chat.id, T[lang].gotScreenshot, lang);
    const brief = await briefForOwner(m.chat.id);
    await relayToAdmins(m, "💰 <b>Клиент прислал скрин оплаты</b> — проверьте поступление", true, `Сводка сделки:\n${brief}\n\nОтветьте реплаем на это сообщение или на скрин — ответ уйдёт клиенту.`);
    return;
  }
  if (m.voice || m.video_note || m.audio) {
    await reply(m.chat.id, NEED_TEXT[lang], lang);
    return;
  }

  const note = text || (m.contact ? `контакт: ${m.contact.phone_number}` : m.caption || "[стикер/медиа]");
  await saveLead(m, note, null, lang);
  await saveTurn(m.chat.id, "user", note);
  await answer(m, lang);
}

export async function handleUpdate(update: TgUpdate): Promise<void> {
  const m = update.message;
  if (!m || m.from?.is_bot) return;
  const admin = adminChat();
  if (admin && String(m.chat.id) === admin) {
    await handleAdmin(m);
    return;
  }
  if (m.chat.type === "private") return handlePrivate(m);
  // any other group: only answer /chatid (used once during setup)
  if (m.text?.startsWith("/chatid")) await reply(m.chat.id, `chat id: <code>${m.chat.id}</code>`);
}
