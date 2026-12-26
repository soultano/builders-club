import type { Locale } from "@/lib/i18n/config";

/**
 * Landing hero: the Builders Club Telegram chat shown half-open.
 * The first messages read in full, the rest are blurred until the visitor joins.
 * These are sample messages that show the kind of content inside (no live feed yet).
 */

type L10n = Record<Locale, string>;

export type ChatMessage = {
  author: string;
  /** founders get a badge and an accent avatar */
  role?: "founder";
  time: string;
  text: L10n;
  /** attachment line under the text: file, voice note, screenshot */
  attach?: { kind: "file" | "voice" | "image"; label: L10n };
  /** a prompt or command block */
  code?: L10n;
  reactions?: string[];
  /** readable without joining */
  open?: boolean;
};

export const CLUB = {
  kicker: { ru: "Builders Club · Soul & Kebl", uz: "Builders Club · Soul & Kebl", en: "Builders Club · Soul & Kebl" } as L10n,
  title: {
    ru: "Закрытый Telegram-чат, где делают продукты с Claude",
    uz: "Claude bilan mahsulot yaratadigan yopiq Telegram-chat",
    en: "A private Telegram chat where people build products with Claude",
  } as L10n,
  text: {
    ru: "В окне чата видно, что происходит внутри. Часть сообщений скрыта: после вступления откроется весь чат и вся история.",
    uz: "Chat oynasida ichkarida nima bo‘layotgani ko‘rinadi. Ba’zi xabarlar yashirilgan: a’zo bo‘lgach, butun chat va tarix ochiladi.",
    en: "The chat window shows what goes on inside. Some messages are hidden: join and the whole chat and its history open up.",
  } as L10n,
  gets: [
    {
      ru: "Разборы реальных запусков: сайт, бот, игра — с цифрами",
      uz: "Haqiqiy loyihalar tahlili: sayt, bot, o‘yin — raqamlar bilan",
      en: "Breakdowns of real launches: site, bot, game, with numbers",
    },
    {
      ru: "Готовые промпты, настройки Claude Code и шаблоны",
      uz: "Tayyor promptlar, Claude Code sozlamalari va shablonlar",
      en: "Ready prompts, Claude Code setups and templates",
    },
    {
      ru: "Ответы Soul и Kebl на ваши вопросы, голосом и текстом",
      uz: "Soul va Kebl savollaringizga ovozli va matnli javob beradi",
      en: "Soul and Kebl answer your questions, by voice and text",
    },
    {
      ru: "Люди, которые тоже строят: заказы, партнёрства, обратная связь",
      uz: "Siz kabi quruvchilar: buyurtmalar, hamkorlik, fikr-mulohaza",
      en: "Other builders: orders, partnerships, feedback",
    },
  ] as L10n[],
  join: { ru: "Вступить в клуб", uz: "Klubga qo‘shilish", en: "Join the club" } as L10n,
  services: { ru: "Или заказать работу под ключ", uz: "Yoki ishni tayyor holda buyurtma qilish", en: "Or order done-for-you work" } as L10n,
  chatName: { ru: "Builders Club", uz: "Builders Club", en: "Builders Club" } as L10n,
  chatStatus: { ru: "закрытая группа", uz: "yopiq guruh", en: "private group" } as L10n,
  founder: { ru: "основатель", uz: "asoschi", en: "founder" } as L10n,
  lockTitle: { ru: "Дальше только для участников", uz: "Davomi faqat a’zolar uchun", en: "The rest is for members" } as L10n,
  lockText: {
    ru: "Вступите, чтобы читать весь чат и задавать вопросы",
    uz: "Butun chatni o‘qish va savol berish uchun qo‘shiling",
    en: "Join to read the whole chat and ask questions",
  } as L10n,
  sample: {
    ru: "Пример того, как выглядит переписка в чате",
    uz: "Chatdagi yozishmalar namunasi",
    en: "A sample of what the chat looks like",
  } as L10n,
};

export const CLUB_CHAT: ChatMessage[] = [
  {
    author: "Soul",
    role: "founder",
    time: "10:02",
    open: true,
    text: {
      ru: "Доброе утро! Вчера за вечер запустили нарды в Telegram: движок, бот-соперник, рейтинг по городам. Весь код писал Claude, я только ставил задачи голосом. Сегодня разберу, как это было, по шагам 👇",
      uz: "Xayrli tong! Kecha bir kechada Telegram’da nard o‘yinini ishga tushirdik: dvijok, bot-raqib, shaharlar reytingi. Butun kodni Claude yozdi, men faqat ovozli topshiriq berdim. Bugun bosqichma-bosqich tahlil qilaman 👇",
      en: "Morning! Last night we launched backgammon in Telegram: engine, bot opponent, city leaderboards. Claude wrote all the code, I only gave tasks by voice. Today I’ll break it down step by step 👇",
    },
    reactions: ["🔥 24", "👍 11"],
  },
  {
    author: "Dilnoza",
    time: "10:07",
    open: true,
    text: {
      ru: "А как вы ставите задачу, чтобы он не делал лишнего? У меня Claude постоянно переписывает то, что я не просила",
      uz: "Ortiqcha ish qilmasligi uchun topshiriqni qanday berasiz? Menda Claude so‘ramagan narsamni ham qayta yozib yuboradi",
      en: "How do you phrase the task so it doesn’t overdo it? My Claude keeps rewriting things I never asked for",
    },
  },
  {
    author: "Kebl",
    role: "founder",
    time: "10:11",
    open: true,
    text: {
      ru: "Дайте ему правила в CLAUDE.md в корне проекта. Вот кусок нашего, берите целиком:",
      uz: "Loyiha ildizidagi CLAUDE.md faylida qoidalar bering. Mana bizning faylimizdan parcha, to‘liq oling:",
      en: "Give it rules in a CLAUDE.md at the project root. Here’s a piece of ours, take it as is:",
    },
    code: {
      ru: "- Меняй только то, о чём просили\n- Перед правкой прочитай файл целиком\n- После правки: tsc, тесты, коммит",
      uz: "- Faqat so‘ralgan narsani o‘zgartir\n- Tahrirdan oldin faylni to‘liq o‘qi\n- Tahrirdan keyin: tsc, testlar, commit",
      en: "- Change only what was asked\n- Read the whole file before editing\n- After editing: tsc, tests, commit",
    },
    reactions: ["❤️ 18"],
  },
  {
    author: "Soul",
    role: "founder",
    time: "10:26",
    text: {
      ru: "Шаг 1. Как я описал игру голосовым за 4 минуты и что Claude из этого собрал",
      uz: "1-qadam. O‘yinni 4 daqiqalik ovozli xabarda qanday tasvirladim va Claude undan nima yig‘di",
      en: "Step 1. How I described the game in a 4-minute voice note and what Claude built from it",
    },
    attach: { kind: "voice", label: { ru: "Голосовое · 4:12", uz: "Ovozli xabar · 4:12", en: "Voice note · 4:12" } },
  },
  {
    author: "Aziz",
    time: "10:40",
    text: {
      ru: "Сделал лендинг для мебельного по вашему шаблону, первые 6 заявок пришли за день. Скрин из бота:",
      uz: "Sizning shabloningiz bo‘yicha mebel do‘koni uchun lending qildim, bir kunda birinchi 6 ta ariza keldi. Botdan skrin:",
      en: "Built a landing page for a furniture shop with your template, the first 6 leads came in a day. Screenshot from the bot:",
    },
    attach: { kind: "image", label: { ru: "Скриншот · заявки", uz: "Skrinshot · arizalar", en: "Screenshot · leads" } },
    reactions: ["🔥 31"],
  },
  {
    author: "Kebl",
    role: "founder",
    time: "11:05",
    text: {
      ru: "Выложил шаблон Telegram-бота для записи клиентов. Деплой на Vercel за 10 минут, инструкция внутри",
      uz: "Mijozlarni yozib olish uchun Telegram-bot shablonini joyladim. Vercel’ga 10 daqiqada deploy, yo‘riqnoma ichida",
      en: "Posted a Telegram booking bot template. Deploys to Vercel in 10 minutes, instructions inside",
    },
    attach: { kind: "file", label: { ru: "booking-bot.zip", uz: "booking-bot.zip", en: "booking-bot.zip" } },
  },
  {
    author: "Malika",
    time: "11:18",
    text: {
      ru: "Кто-нибудь подключал оплату через Click? Нужен совет",
      uz: "Kimdir Click orqali to‘lovni ulaganmi? Maslahat kerak",
      en: "Has anyone connected Click payments? Need advice",
    },
  },
];
