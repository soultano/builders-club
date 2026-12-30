/** Copy for the public dashboard (claudebro.uz, /uz, /en). */
export const LANGS = ["ru", "uz", "en"] as const;
export type Lang = (typeof LANGS)[number];

export type SitePage = "ads" | "games";

/** "/" "/uz" "/en" (ads) and "/games" "/uz/games" "/en/games". */
export function parseRoute(seg: string[] | undefined): { lang: Lang; page: SitePage } | null {
  const s = [...(seg ?? [])];
  const page: SitePage = s.at(-1) === "games" ? (s.pop(), "games") : "ads";
  if (s.length === 0) return { lang: "ru", page };
  if (s.length === 1 && (s[0] === "uz" || s[0] === "en")) return { lang: s[0], page };
  return null;
}
export function parseLang(seg: string[] | undefined): Lang | null {
  return parseRoute(seg)?.lang ?? null;
}
export const langPath = (l: Lang, page: SitePage = "ads") =>
  page === "games" ? (l === "ru" ? "/games" : `/${l}/games`) : l === "ru" ? "/" : `/${l}`;
export const SITE_PARAMS = [[], ["uz"], ["en"], ["games"], ["uz", "games"], ["en", "games"]].map((lang) => ({ lang }));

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
  erKicker: string;
  erTitle: string;
  erAvg: string;
  erText: string;
  erNote: string;
  perPost: string;
  howKicker: string;
  howTitle: string;
  howIntro: string;
  steps: { title: string; text: string }[];
  getTitle: string;
  get: string[];
  howCta: string;
  nyRibbon: string;
  nyKicker: string;
  nyTitle: string;
  nyText: string;
  nyItems: { title: string; text: string }[];
  nyTerms: string[];
  nyCta: string;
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
    erKicker: "Вовлечённость",
    erTitle: "Наши посты смотрят, а не пролистывают",
    erAvg: "средний охват одного поста от числа подписчиков",
    erText: "Считаем только каналы от 1 000 подписчиков, чтобы маленькие каналы с вирусными роликами не завышали цифру. По каналам: охват одного поста и сколько в среднем просмотров он набирает.",
    erNote: "Охват поста = средние просмотры одного поста или видео за 30 дней, делённые на число подписчиков. Если он больше 100%, пост смотрят и неподписанные люди: из рекомендаций, поиска и репостов.",
    perPost: "просм./пост",
    howKicker: "Как мы делаем рекламу",
    howTitle: "Подробный обзор вашего продукта, а не строчка в конце видео",
    howIntro: "Мы сами разбираемся в продукте и снимаем понятный туториал: что это, зачем нужно и как начать пользоваться. Зритель смотрит, повторяет за нами и сразу переходит по вашей ссылке.",
    steps: [
      { title: "Бриф", text: "Вы рассказываете о продукте, целевой аудитории и цели: установки, регистрации, продажи или подписчики." },
      { title: "Пробуем сами", text: "Регистрируемся, покупаем, проходим путь клиента. Находим, чем продукт реально полезен, чтобы говорить честно и по делу." },
      { title: "Сценарий", text: "Пишем сценарий под каждую площадку: длинное видео на YouTube, Reels, пост в Telegram и Threads. Присылаем вам на согласование." },
      { title: "Съёмка туториала", text: "Показываем продукт на экране шаг за шагом: от регистрации до первого результата. Голос, субтитры, монтаж на нас." },
      { title: "Публикация", text: "Выходим во всех выбранных каналах с вашей ссылкой или промокодом, закрепляем пост и отвечаем на вопросы в комментариях." },
      { title: "Отчёт", text: "Через 7 дней присылаем скриншоты статистики: просмотры, охват, переходы по ссылке." },
    ],
    getTitle: "Что вы получаете",
    get: [
      "Видео-туториал о вашем продукте, которое продолжает набирать просмотры месяцами",
      "Ссылку или промокод, по которым видно, сколько клиентов пришло",
      "Согласование сценария до съёмки",
      "Права на ролик: его можно запустить в таргет или выложить у себя",
    ],
    howCta: "Обсудить интеграцию",
    nyRibbon: "Новогоднее предложение: игра, сайт, бот или видео за 500 000 сум",
    nyKicker: "Новогоднее предложение",
    nyTitle: "Игра, сайт, бот или видео под ключ",
    nyText: "Одна цена за любой заказ. Делаем с помощью ИИ, быстро и без лишних созвонов.",
    nyItems: [
      { title: "Игра", text: "Игра в Telegram (Mini App) или в браузере. Например, наши нарды @Narrdibot." },
      { title: "Сайт", text: "Лендинг или сайт компании с заявками в Telegram, на узбекском, русском и английском." },
      { title: "Бот", text: "Telegram-бот для заявок, записи, магазина или поддержки, может работать с ИИ." },
      { title: "Видео", text: "Ролики для Reels, Shorts и TikTok: сценарий, монтаж, субтитры и озвучка." },
    ],
    nyTerms: ["100% предоплата", "Начинаем сразу после оплаты", "Один заказ = одна игра, сайт, бот или видео"],
    nyCta: "Заказать за 500 000 сум",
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
    erKicker: "Jalb qilish",
    erTitle: "Postlarimizni varaqlab o‘tmaydi, ko‘rishadi",
    erAvg: "bitta postning o‘rtacha qamrovi, obunachilarga nisbatan",
    erText: "Faqat 1 000 dan ortiq obunachisi bor kanallarni hisoblaymiz, shunda virusli rolikli kichik kanallar raqamni oshirib yubormaydi. Kanallar bo‘yicha: bitta post qamrovi va u o‘rtacha qancha ko‘rish yig‘ishi.",
    erNote: "Post qamrovi = 30 kun ichidagi bitta post yoki videoning o‘rtacha ko‘rishlari, obunachilar soniga bo‘lingan. 100% dan oshsa, postni obuna bo‘lmaganlar ham ko‘radi: tavsiyalar, qidiruv va repostlardan.",
    perPost: "ko‘rish/post",
    howKicker: "Reklamani qanday qilamiz",
    howTitle: "Video oxiridagi bir qator emas, mahsulotingizning batafsil sharhi",
    howIntro: "Mahsulotni o‘zimiz o‘rganib chiqamiz va tushunarli tutorial suratga olamiz: bu nima, nima uchun kerak va qanday boshlash kerak. Tomoshabin ko‘radi, biz bilan birga takrorlaydi va darhol havolangizga o‘tadi.",
    steps: [
      { title: "Brif", text: "Mahsulot, maqsadli auditoriya va maqsad haqida aytasiz: o‘rnatishlar, ro‘yxatdan o‘tishlar, sotuvlar yoki obunachilar." },
      { title: "O‘zimiz sinaymiz", text: "Ro‘yxatdan o‘tamiz, sotib olamiz, mijoz yo‘lini bosib o‘tamiz. Halol va aniq gapirish uchun mahsulotning haqiqiy foydasini topamiz." },
      { title: "Ssenariy", text: "Har bir platforma uchun ssenariy yozamiz: YouTube uchun uzun video, Reels, Telegram va Threads posti. Tasdiqlash uchun sizga yuboramiz." },
      { title: "Tutorial suratga olish", text: "Mahsulotni ekranda qadamma-qadam ko‘rsatamiz: ro‘yxatdan o‘tishdan birinchi natijagacha. Ovoz, subtitr va montaj bizdan." },
      { title: "Joylash", text: "Tanlangan barcha kanallarda havola yoki promokodingiz bilan chiqamiz, postni qadab qo‘yamiz va izohlardagi savollarga javob beramiz." },
      { title: "Hisobot", text: "7 kundan keyin statistika skrinshotlarini yuboramiz: ko‘rishlar, qamrov, havola bo‘yicha o‘tishlar." },
    ],
    getTitle: "Siz nimaga ega bo‘lasiz",
    get: [
      "Mahsulotingiz haqida oylab ko‘rishlar yig‘ishda davom etadigan video-tutorial",
      "Qancha mijoz kelganini ko‘rsatadigan havola yoki promokod",
      "Suratga olishdan oldin ssenariyni kelishish",
      "Rolikka huquq: uni targetga qo‘yish yoki o‘zingizda joylash mumkin",
    ],
    howCta: "Integratsiyani muhokama qilish",
    nyRibbon: "Yangi yil taklifi: o‘yin, sayt, bot yoki video 500 000 so‘m",
    nyKicker: "Yangi yil taklifi",
    nyTitle: "O‘yin, sayt, bot yoki video tayyor holda",
    nyText: "Istalgan buyurtma uchun bitta narx. Sun’iy intellekt yordamida tez va ortiqcha qo‘ng‘iroqlarsiz qilamiz.",
    nyItems: [
      { title: "O‘yin", text: "Telegram (Mini App) yoki brauzer uchun o‘yin. Masalan, bizning @Narrdibot nardamiz." },
      { title: "Sayt", text: "Landing yoki kompaniya sayti, arizalar Telegramga keladi, o‘zbek, rus va ingliz tillarida." },
      { title: "Bot", text: "Arizalar, yozilish, do‘kon yoki qo‘llab-quvvatlash uchun Telegram-bot, sun’iy intellekt bilan ham." },
      { title: "Video", text: "Reels, Shorts va TikTok uchun roliklar: ssenariy, montaj, subtitr va ovoz." },
    ],
    nyTerms: ["100% oldindan to‘lov", "To‘lovdan so‘ng darhol boshlaymiz", "Bitta buyurtma = bitta o‘yin, sayt, bot yoki video"],
    nyCta: "500 000 so‘mga buyurtma",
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
    erKicker: "Engagement",
    erTitle: "People watch our posts instead of scrolling past",
    erAvg: "average reach of one post as a share of followers",
    erText: "We only count channels with 1,000+ followers, so small channels with a viral video don’t inflate the number. Per channel: reach per post and average views per post.",
    erNote: "Reach per post = average views of one post or video over 30 days divided by followers. Above 100% means non-followers watch too, from recommendations, search and reposts.",
    perPost: "views/post",
    howKicker: "How we make your ad",
    howTitle: "A detailed walkthrough of your product, not a line at the end of a video",
    howIntro: "We learn the product ourselves and film a clear tutorial: what it is, why it matters and how to get started. Viewers follow along and go straight to your link.",
    steps: [
      { title: "Brief", text: "You tell us about the product, the audience and the goal: installs, sign-ups, sales or followers." },
      { title: "We try it", text: "We sign up, buy and go through the customer journey, and find what is genuinely useful so we can talk about it honestly." },
      { title: "Script", text: "We write a script for each platform: a long YouTube video, Reels, a Telegram and a Threads post. You approve it before filming." },
      { title: "Tutorial shoot", text: "We show the product on screen step by step, from sign-up to the first result. Voice, subtitles and editing are on us." },
      { title: "Publishing", text: "We go live on every chosen channel with your link or promo code, pin the post and answer questions in the comments." },
      { title: "Report", text: "After 7 days we send screenshots of the stats: views, reach and link clicks." },
    ],
    getTitle: "What you get",
    get: [
      "A video tutorial about your product that keeps gaining views for months",
      "A link or promo code that shows how many customers came from us",
      "Script approval before filming",
      "Rights to the video: run it as a paid ad or post it on your own channels",
    ],
    howCta: "Discuss an integration",
    nyRibbon: "New Year offer: a game, website, bot or video for 500,000 UZS",
    nyKicker: "New Year offer",
    nyTitle: "A game, website, bot or video, turnkey",
    nyText: "One price for any order. Built fast with AI, no endless calls.",
    nyItems: [
      { title: "Game", text: "A Telegram Mini App or browser game, like our backgammon @Narrdibot." },
      { title: "Website", text: "A landing page or company site with leads sent to Telegram, in Uzbek, Russian and English." },
      { title: "Bot", text: "A Telegram bot for leads, bookings, a shop or support, AI-powered if you like." },
      { title: "Video", text: "Reels, Shorts and TikTok clips: script, editing, subtitles and voice-over." },
    ],
    nyTerms: ["100% prepayment", "We start right after payment", "One order = one game, website, bot or video"],
    nyCta: "Order for 500,000 UZS",
  },
};
