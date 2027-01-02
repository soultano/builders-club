import type { Lang } from "./dashboard-i18n";

/** Our games for the public «Игры» tab. Covers live in /public/games/<key>.webp (4:3). */

type L = Record<Lang, string>;

export type GameCase = {
  key: string;
  title: L;
  genre: L;
  text: L;
  tags: L[];
  /** Telegram bot username; null while the game is not out yet */
  bot: string | null;
  /** shown instead of the play button when bot is null */
  soon?: L;
  accent: string;
};

export const GAME_CASES: GameCase[] = [
  {
    key: "nardy",
    title: { ru: "Нарды", uz: "Nard", en: "Nardy" },
    genre: { ru: "Настолка · PvP", uz: "Stol o‘yini · PvP", en: "Board game · PvP" },
    text: {
      ru: "Длинные нарды с живыми соперниками. Лиги, рейтинг городов, партия с другом по ссылке, а если соперника нет — бот.",
      uz: "Jonli raqiblar bilan uzun nard. Ligalar, shaharlar reytingi, do‘st bilan havola orqali o‘yin, raqib bo‘lmasa — bot.",
      en: "Long backgammon against live players. Leagues, a city leaderboard, games with a friend by link, and a bot when nobody is online.",
    },
    tags: [
      { ru: "Онлайн-матчи", uz: "Onlayn o‘yinlar", en: "Live matches" },
      { ru: "Рейтинг", uz: "Reyting", en: "Rating" },
      { ru: "Рефералы", uz: "Referallar", en: "Referrals" },
    ],
    bot: "Narrdibot",
    accent: "#e3b23c",
  },
  {
    key: "shirin",
    title: { ru: "Shirin Bozor", uz: "Shirin Bozor", en: "Shirin Bozor" },
    genre: { ru: "Три в ряд", uz: "Uchtasini yig‘", en: "Match-3" },
    text: {
      ru: "«Три в ряд» на восточном базаре. Карта уровней, колесо удачи, ежедневные награды и свои герои.",
      uz: "Sharq bozoridagi «uchtasini yig‘». Bosqichlar xaritasi, omad g‘ildiragi, kundalik sovg‘alar va o‘z qahramonlari.",
      en: "Match-3 at an eastern bazaar. A level map, a lucky wheel, daily rewards and its own characters.",
    },
    tags: [
      { ru: "Уровни", uz: "Bosqichlar", en: "Levels" },
      { ru: "Telegram Stars", uz: "Telegram Stars", en: "Telegram Stars" },
      { ru: "Узбекский сеттинг", uz: "O‘zbekcha muhit", en: "Uzbek setting" },
    ],
    bot: "shirinbozor_bot",
    accent: "#b26bff",
  },
  {
    key: "mahjong",
    title: { ru: "Маджонг", uz: "Mahjong", en: "Mahjong" },
    genre: { ru: "Пасьянс", uz: "Pasyans", en: "Solitaire" },
    text: {
      ru: "Спокойный маджонг-пасьянс: найди пары. Раскладки «Мост», «Крест», «Пирамида», подсказки и таблица лидеров.",
      uz: "Sokin mahjong-pasyans: juftini top. «Ko‘prik», «Xoch», «Piramida» tartiblari, maslahatlar va yetakchilar jadvali.",
      en: "A calm mahjong solitaire: find the pairs. Bridge, Cross and Pyramid layouts, hints and a leaderboard.",
    },
    tags: [
      { ru: "Раскладки", uz: "Tartiblar", en: "Layouts" },
      { ru: "Лидеры", uz: "Yetakchilar", en: "Leaders" },
      { ru: "3 языка", uz: "3 til", en: "3 languages" },
    ],
    bot: "Mahjongg_bot",
    accent: "#2fbf71",
  },
  {
    key: "warhummer",
    title: { ru: "Warhummer", uz: "Warhummer", en: "Warhummer" },
    genre: { ru: "3D-экшен · кооп", uz: "3D-ekshn · koop", en: "3D action · co-op" },
    text: {
      ru: "Космодесант против орды нечисти. 3D-бои прямо в Telegram, классы бойцов и вылазки до четырёх игроков вместе.",
      uz: "Koinot desanti yovuz qo‘shinga qarshi. Telegram ichida 3D-janglar, jangchi sinflari va to‘rt kishigacha birga reydlar.",
      en: "Space marines against a monster horde. 3D battles right in Telegram, fighter classes and raids for up to four players.",
    },
    tags: [
      { ru: "3D", uz: "3D", en: "3D" },
      { ru: "Кооператив", uz: "Kooperativ", en: "Co-op" },
      { ru: "Классы", uz: "Sinflar", en: "Classes" },
    ],
    bot: "WarhummerBot",
    accent: "#ff7a2f",
  },
  {
    key: "garden",
    title: { ru: "Грядочные войны", uz: "Polizdagi urush", en: "Garden Wars" },
    genre: { ru: "Экшен", uz: "Ekshn", en: "Action" },
    text: {
      ru: "Защити дачу от овощей-мутантов. Забеги, снаряжение героя, боссы и сюжет с юмором.",
      uz: "Dachani mutant sabzavotlardan himoya qil. Yugurishlar, qahramon jihozlari, bosslar va hazilli syujet.",
      en: "Defend the dacha from mutant veggies. Runs, hero gear, bosses and a funny story.",
    },
    tags: [
      { ru: "Боссы", uz: "Bosslar", en: "Bosses" },
      { ru: "Снаряжение", uz: "Jihozlar", en: "Gear" },
      { ru: "Сюжет", uz: "Syujet", en: "Story" },
    ],
    bot: "gardenwarfare_bot",
    accent: "#8bd346",
  },
  {
    key: "catty",
    title: { ru: "Кэти", uz: "Keti", en: "Catty" },
    genre: { ru: "Питомец", uz: "Uy hayvoni", en: "Virtual pet" },
    text: {
      ru: "Плюшевый котёнок вылезает из клубка. Корми, мой, гладь и выгуливай; игрушки можно дарить друзьям, а растить — вдвоём.",
      uz: "Koptokdan yumshoq mushukcha chiqadi. Boqing, yuving, silang va sayr qildiring; o‘yinchoqlarni do‘stlarga sovg‘a qiling, birga o‘stiring.",
      en: "A plush kitten pops out of a ball of yarn. Feed, wash, pet and walk it; send toys to friends or raise it together.",
    },
    tags: [
      { ru: "Для двоих", uz: "Ikki kishilik", en: "For two" },
      { ru: "Подарки", uz: "Sovg‘alar", en: "Gifts" },
      { ru: "3 языка", uz: "3 til", en: "3 languages" },
    ],
    bot: "kittymushabot",
    accent: "#ff9d4d",
  },
  {
    key: "daraxt",
    title: { ru: "Тут Дарахт", uz: "Tut Daraxt", en: "Tut Daraxt" },
    genre: { ru: "Прогулка с камерой", uz: "Kamera bilan sayr", en: "Camera walk" },
    text: {
      ru: "Игра для прогулок: находишь настоящее дерево, наводишь камеру, и оно встаёт на карту и поселяется в твоём кишлаке. Пока бета.",
      uz: "Sayr uchun o‘yin: haqiqiy daraxtni topasiz, kamerani tutasiz, u xaritaga tushadi va qishlog‘ingizga ko‘chadi. Hozircha beta.",
      en: "A game for walks: find a real tree, point the camera, and it lands on the map and moves into your village. In beta.",
    },
    tags: [
      { ru: "Живая карта", uz: "Jonli xarita", en: "Live map" },
      { ru: "Узнаёт дерево по камере", uz: "Daraxtni kameradan taniydi", en: "Recognises trees" },
      { ru: "18+", uz: "18+", en: "18+" },
    ],
    bot: "tutdaraxt_bot",
    accent: "#a8f0b5",
  },
  {
    key: "chess",
    title: { ru: "Chess Noir", uz: "Chess Noir", en: "Chess Noir" },
    genre: { ru: "Шахматы", uz: "Shaxmat", en: "Chess" },
    text: {
      ru: "Шахматы по сети, с другом и с компьютером. Рейтинг Glicko-2, турниры, академия и разбор партий.",
      uz: "Onlayn, do‘st bilan va kompyuterga qarshi shaxmat. Glicko-2 reytingi, turnirlar, akademiya va o‘yin tahlili.",
      en: "Chess online, with a friend or against the computer. Glicko-2 rating, tournaments, an academy and game analysis.",
    },
    tags: [
      { ru: "Турниры", uz: "Turnirlar", en: "Tournaments" },
      { ru: "Академия", uz: "Akademiya", en: "Academy" },
      { ru: "Анализ", uz: "Tahlil", en: "Analysis" },
    ],
    bot: "chessnoirbot",
    accent: "#d9b779",
  },
  {
    key: "forge",
    title: { ru: "Кузница легенд", uz: "Afsonalar temirxonasi", en: "Forge of Legends" },
    genre: { ru: "Тапалка с сюжетом", uz: "Syujetli tapalka", en: "Story idle clicker" },
    text: {
      ru: "Куй оружие в ритм, нанимай подмастерьев и открывай главы истории. Вся графика и звук написаны кодом.",
      uz: "Ritmda qurol yasang, shogirdlar yollang va hikoya boblarini oching. Barcha grafika va ovoz kod bilan yozilgan.",
      en: "Forge weapons to the beat, hire apprentices and unlock story chapters. All art and sound are made in code.",
    },
    tags: [
      { ru: "Сюжет", uz: "Syujet", en: "Story" },
      { ru: "Idle", uz: "Idle", en: "Idle" },
    ],
    bot: null,
    soon: { ru: "Скоро в Яндекс Играх", uz: "Tez orada Yandex Games’da", en: "Coming to Yandex Games" },
    accent: "#ff8a3d",
  },
];

/** Public goal row (goals.slug) whose contributions fill the revenue bar. */
export const GAMES_GOAL_SLUG = "games-first-1000";
export const GAMES_GOAL_USD = 1000;

export const GT: Record<Lang, {
  tabAds: string;
  tabGames: string;
  metaTitle: string;
  metaDesc: string;
  kicker: string;
  title: string;
  intro: (n: number) => string;
  goalKicker: string;
  earned: string;
  of: (target: string) => string;
  goalNote: string;
  reached: string;
  play: string;
  ctaKicker: string;
  ctaTitle: string;
  ctaText: string;
  ctaTerms: string[];
  cta: string;
}> = {
  ru: {
    tabAds: "Реклама",
    tabGames: "Игры",
    metaTitle: "Игры BUILDERS CLUB — наши Telegram Mini Apps",
    metaDesc: "Игры, которые мы сделали для Telegram: нарды, три в ряд, маджонг, шахматы, 3D-экшен. Закажите такую же за 500 000 сум.",
    kicker: "BUILDERS CLUB · игры",
    title: "Игры, которые мы собрали",
    intro: (n) => `${n} игр для Telegram: от нард и маджонга до 3D-экшена. Всё сделано с помощью ИИ, быстро и небольшой командой.`,
    goalKicker: "Сколько заработали игры",
    earned: "заработано",
    of: (t) => `из ${t} — первая цель`,
    goalNote: "Доход всех игр вместе: Telegram Stars и реклама внутри игр. Обновляем после каждой выплаты.",
    reached: "Цель достигнута!",
    play: "Играть в Telegram",
    ctaKicker: "Под ключ",
    ctaTitle: "Хотите такую игру? Соберём за 500 000 сум",
    ctaText: "Mini App в Telegram под ваш бизнес, канал или бренд: игра, бот, рейтинг, оплата в Stars. Пишите, что нужно, — начнём сразу.",
    ctaTerms: ["100% предоплата", "Начинаем сразу после оплаты", "Telegram Mini App"],
    cta: "Заказать игру",
  },
  uz: {
    tabAds: "Reklama",
    tabGames: "O‘yinlar",
    metaTitle: "BUILDERS CLUB o‘yinlari — Telegram Mini App’larimiz",
    metaDesc: "Telegram uchun qilgan o‘yinlarimiz: nard, uchtasini yig‘, mahjong, shaxmat, 3D-ekshn. Xuddi shundayini 500 000 so‘mga buyurtma qiling.",
    kicker: "BUILDERS CLUB · o‘yinlar",
    title: "Biz yasagan o‘yinlar",
    intro: (n) => `Telegram uchun ${n} ta o‘yin: nard va mahjongdan 3D-ekshngacha. Hammasi sun’iy intellekt yordamida, tez va kichik jamoa bilan qilingan.`,
    goalKicker: "O‘yinlar qancha ishladi",
    earned: "ishlab topildi",
    of: (t) => `${t} dan — birinchi maqsad`,
    goalNote: "Barcha o‘yinlar daromadi: Telegram Stars va o‘yin ichidagi reklama. Har to‘lovdan keyin yangilaymiz.",
    reached: "Maqsadga erishildi!",
    play: "Telegram’da o‘ynash",
    ctaKicker: "Tayyor holda",
    ctaTitle: "Shunday o‘yin kerakmi? 500 000 so‘mga yasaymiz",
    ctaText: "Biznesingiz, kanalingiz yoki brendingiz uchun Telegram Mini App: o‘yin, bot, reyting, Stars orqali to‘lov. Nima kerakligini yozing — darhol boshlaymiz.",
    ctaTerms: ["100% oldindan to‘lov", "To‘lovdan keyin darhol boshlaymiz", "Telegram Mini App"],
    cta: "O‘yin buyurtma qilish",
  },
  en: {
    tabAds: "Advertising",
    tabGames: "Games",
    metaTitle: "BUILDERS CLUB games — our Telegram Mini Apps",
    metaDesc: "Games we built for Telegram: backgammon, match-3, mahjong, chess, a 3D shooter. Order one like it for 500,000 UZS.",
    kicker: "BUILDERS CLUB · games",
    title: "Games we have built",
    intro: (n) => `${n} games for Telegram, from backgammon and mahjong to 3D action. All built with AI, quickly, by a small team.`,
    goalKicker: "What the games have earned",
    earned: "earned",
    of: (t) => `of ${t} — first goal`,
    goalNote: "Revenue of all games together: Telegram Stars and in-game ads. Updated after every payout.",
    reached: "Goal reached!",
    play: "Play in Telegram",
    ctaKicker: "Turnkey",
    ctaTitle: "Want a game like this? We’ll build it for 500,000 UZS",
    ctaText: "A Telegram Mini App for your business, channel or brand: a game, a bot, a leaderboard, payments in Stars. Tell us what you need and we start right away.",
    ctaTerms: ["100% prepayment", "We start right after payment", "Telegram Mini App"],
    cta: "Order a game",
  },
};
