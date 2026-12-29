/** Copy for the public dashboard (claudebro.uz, /uz, /en). */
export const LANGS = ["ru", "uz", "en"] as const;
export type Lang = (typeof LANGS)[number];

export function parseLang(seg: string[] | undefined): Lang | null {
  if (!seg || seg.length === 0) return "ru";
  if (seg.length === 1 && (seg[0] === "uz" || seg[0] === "en")) return seg[0];
  return null;
}
export const langPath = (l: Lang) => (l === "ru" ? "/" : `/${l}`);

type Dict = {
  htmlLang: string;
  locale: string;
  metaTitle: string;
  metaDesc: string;
  kicker: string;
  title: string;
  totalViews: string;
  followers: string;
  updated: (when: string) => string;
  source: string;
  views30: string;
  followersCol: string;
  posts30: (yt: boolean) => string;
  postsShort: (yt: boolean) => string;
  waitCollect: string;
  waitConnect: string;
  mln: string;
  thousand: string;
  sum: string;
  adPrice: string;
  order: string;
  bundleKicker: string;
  bundleTitle: string;
  bundleText: (n: number) => string;
  bundleRetail: string;
  bundleSave: (usd: string) => string;
  bundleCta: string;
  rateNote: (rate: string, date: string) => string;
  topicsKicker: string;
  topicsTitle: string;
  topics: { title: string; text: string }[];
  aboutKicker: string;
  aboutTitle: string;
  aboutText: string[];
  aboutWrite: string;
};

export const T: Record<Lang, Dict> = {
  ru: {
    htmlLang: "ru",
    locale: "ru-RU",
    metaTitle: "Builders Club — просмотры по каналам и цены на рекламу",
    metaDesc: "Сколько просмотров в месяц собирает каждый наш канал в Telegram, YouTube, Instagram и Threads, и сколько стоит реклама в каждом. Цифры обновляются автоматически.",
    kicker: "Builders Club · claudebro.uz",
    title: "Сколько людей нас смотрит каждый месяц",
    totalViews: "просмотров за 30 дней, все каналы",
    followers: "подписчиков",
    updated: (w) => `Обновлено ${w} (Ташкент). `,
    source: "Цифры собираются автоматически раз в день: публичные страницы Telegram и YouTube, официальные API Instagram и Threads.",
    views30: "просмотров/30 дн",
    followersCol: "подписчиков",
    posts30: (yt) => (yt ? "видео/30 дн" : "постов/30 дн"),
    postsShort: (yt) => (yt ? "видео" : "постов"),
    waitCollect: "цифры после ближайшего сбора",
    waitConnect: "ждёт подключения аккаунта",
    mln: "млн",
    thousand: "тыс",
    sum: "сум",
    adPrice: "рекламная интеграция",
    order: "Заказать",
    bundleKicker: "Пакет",
    bundleTitle: "Реклама сразу во всех каналах",
    bundleText: (n) => `Одна рекламная интеграция в каждом из ${n} каналов: Telegram, YouTube, Instagram и Threads.`,
    bundleRetail: "по отдельности",
    bundleSave: (usd) => `экономия ${usd}`,
    bundleCta: "Заказать пакет",
    rateNote: (r, d) => `Цена рекламы считается от охвата одного поста и числа подписчиков по рыночным ставкам Узбекистана и обновляется вместе с цифрами. Цены в сумах по курсу ЦБ Узбекистана: 1 $ = ${r} сум (${d}).`,
    topicsKicker: "О чём каналы",
    topicsTitle: "Технологии, Web3 и немного крипты",
    topics: [
      { title: "Технологии", text: "Нейросети, гаджеты и приложения. Что вышло, как этим пользоваться и как ИИ помогает в работе." },
      { title: "Web3", text: "Блокчейн, Telegram-проекты и TON, NFT и токены: как это устроено и что в этом интересного." },
      { title: "Крипта и финансы", text: "Частично: монеты, рынок и личные деньги. Без обещаний быстрого заработка." },
    ],
    aboutKicker: "Обо мне",
    aboutTitle: "Привет, я Soul",
    aboutText: [
      "Веду каналы soulweb, soul life и uzsoul. Рассказываю про технологии, Web3 и крипту так, чтобы было понятно без подготовки.",
      "Вместе с Kebl делаю Builders Club. С помощью ИИ мы собираем игры и ботов для Telegram, например Shirin Bozor, Warhummer и нарды @Narrdibot.",
    ],
    aboutWrite: "Написать мне",
  },
  uz: {
    htmlLang: "uz",
    locale: "uz-UZ",
    metaTitle: "Builders Club — kanallar bo‘yicha ko‘rishlar va reklama narxlari",
    metaDesc: "Telegram, YouTube, Instagram va Threadsdagi har bir kanalimiz oyiga qancha ko‘rish yig‘ishi va har biridagi reklama narxi. Raqamlar avtomatik yangilanadi.",
    kicker: "Builders Club · claudebro.uz",
    title: "Har oy bizni qancha odam ko‘radi",
    totalViews: "30 kunlik ko‘rishlar, barcha kanallar",
    followers: "obunachi",
    updated: (w) => `Yangilangan: ${w} (Toshkent). `,
    source: "Raqamlar har kuni avtomatik yig‘iladi: Telegram va YouTube ochiq sahifalari, Instagram va Threads rasmiy API.",
    views30: "ko‘rish/30 kun",
    followersCol: "obunachi",
    posts30: (yt) => (yt ? "video/30 kun" : "post/30 kun"),
    postsShort: (yt) => (yt ? "video" : "post"),
    waitCollect: "raqamlar keyingi yig‘ishdan keyin",
    waitConnect: "akkaunt ulanishi kutilmoqda",
    mln: "mln",
    thousand: "ming",
    sum: "so‘m",
    adPrice: "reklama integratsiyasi",
    order: "Buyurtma",
    bundleKicker: "Paket",
    bundleTitle: "Barcha kanallarda birdaniga reklama",
    bundleText: (n) => `${n} ta kanalning har birida bitta reklama integratsiyasi: Telegram, YouTube, Instagram va Threads.`,
    bundleRetail: "alohida olsangiz",
    bundleSave: (usd) => `${usd} tejaysiz`,
    bundleCta: "Paketga buyurtma",
    rateNote: (r, d) => `Reklama narxi bitta post qamrovi va obunachilar soniga qarab O‘zbekiston bozor stavkalari bo‘yicha hisoblanadi va raqamlar bilan birga yangilanadi. So‘mdagi narxlar O‘zbekiston Markaziy banki kursi bo‘yicha: 1 $ = ${r} so‘m (${d}).`,
    topicsKicker: "Kanallar nima haqida",
    topicsTitle: "Texnologiyalar, Web3 va biroz kripto",
    topics: [
      { title: "Texnologiyalar", text: "Neyrotarmoqlar, gadjetlar va ilovalar. Nima chiqdi, undan qanday foydalanish va sun’iy intellekt ishda qanday yordam beradi." },
      { title: "Web3", text: "Blokcheyn, Telegram loyihalari va TON, NFT va tokenlar: bular qanday ishlaydi va nimasi qiziq." },
      { title: "Kripto va moliya", text: "Qisman: tangalar, bozor va shaxsiy pul. Tez boyib ketish va’dalarisiz." },
    ],
    aboutKicker: "Men haqimda",
    aboutTitle: "Salom, men Soul",
    aboutText: [
      "soulweb, soul life va uzsoul kanallarini yuritaman. Texnologiyalar, Web3 va kripto haqida tayyorgarliksiz ham tushunarli qilib gapiraman.",
      "Kebl bilan birga Builders Club’ni qilyapmiz. Sun’iy intellekt yordamida Telegram uchun o‘yinlar va botlar yasaymiz, masalan Shirin Bozor, Warhummer va @Narrdibot nardasi.",
    ],
    aboutWrite: "Menga yozish",
  },
  en: {
    htmlLang: "en",
    locale: "en-US",
    metaTitle: "Builders Club — views per channel and ad prices",
    metaDesc: "Monthly views of each of our Telegram, YouTube, Instagram and Threads channels, and what an ad costs on each. Numbers update automatically.",
    kicker: "Builders Club · claudebro.uz",
    title: "How many people watch us every month",
    totalViews: "views in 30 days, all channels",
    followers: "followers",
    updated: (w) => `Updated ${w} (Tashkent). `,
    source: "Numbers are collected automatically once a day: public Telegram and YouTube pages, official Instagram and Threads APIs.",
    views30: "views/30 days",
    followersCol: "followers",
    posts30: (yt) => (yt ? "videos/30 days" : "posts/30 days"),
    postsShort: (yt) => (yt ? "videos" : "posts"),
    waitCollect: "numbers after the next collection",
    waitConnect: "waiting for account connection",
    mln: "M",
    thousand: "K",
    sum: "UZS",
    adPrice: "ad integration",
    order: "Order",
    bundleKicker: "Bundle",
    bundleTitle: "Advertise on every channel at once",
    bundleText: (n) => `One ad integration on each of our ${n} channels: Telegram, YouTube, Instagram and Threads.`,
    bundleRetail: "bought separately",
    bundleSave: (usd) => `you save ${usd}`,
    bundleCta: "Order the bundle",
    rateNote: (r, d) => `Ad prices follow reach per post and follower count at Uzbekistan market rates, and update with the numbers. UZS prices use the Central Bank of Uzbekistan rate: $1 = ${r} UZS (${d}).`,
    topicsKicker: "What the channels are about",
    topicsTitle: "Tech, Web3 and a bit of crypto",
    topics: [
      { title: "Tech", text: "AI tools, gadgets and apps: what came out, how to use it and how AI helps at work." },
      { title: "Web3", text: "Blockchain, Telegram projects and TON, NFTs and tokens: how they work and what makes them interesting." },
      { title: "Crypto and finance", text: "Some of it: coins, the market and personal money. No get-rich-quick promises." },
    ],
    aboutKicker: "About me",
    aboutTitle: "Hi, I’m Soul",
    aboutText: [
      "I run soulweb, soul life and uzsoul, where I explain tech, Web3 and crypto so anyone can follow.",
      "Together with Kebl I run Builders Club. We use AI to build Telegram games and bots such as Shirin Bozor, Warhummer and the @Narrdibot backgammon.",
    ],
    aboutWrite: "Message me",
  },
};
