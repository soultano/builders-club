/** Our Telegram games that send players to each other (cross-promotion). */

export const XPROMO_GAMES = ["nardy", "shirin", "mahjong", "warhummer", "garden"] as const;
export type XpromoGame = (typeof XPROMO_GAMES)[number];

export type GameInfo = {
  key: XpromoGame;
  bot: string;
  /** Mini App origin, allowed to call the hub from the browser (CORS) */
  origin: string;
  /** Bot opens its Main Mini App from `?startapp=` links */
  startapp: boolean;
  title: { ru: string; uz: string };
  /** short pitch for the card in the other games */
  pitch: { ru: string; uz: string };
  /** what counts as "played": one finished round of this kind */
  round: { ru: string; uz: string };
  emoji: string;
};

export const GAMES: Record<XpromoGame, GameInfo> = {
  nardy: {
    key: "nardy",
    bot: "Narrdibot",
    origin: "https://claudebro.uz",
    startapp: false,
    title: { ru: "Нарды", uz: "Nard" },
    pitch: { ru: "Длинные нарды с живыми соперниками", uz: "Jonli raqiblar bilan uzun nard" },
    round: { ru: "сыграйте партию", uz: "bitta o‘yin o‘ynang" },
    emoji: "🎲",
  },
  shirin: {
    key: "shirin",
    bot: "shirinbozor_bot",
    origin: "https://shirin-bozor.vercel.app",
    startapp: true,
    title: { ru: "Shirin Bozor", uz: "Shirin Bozor" },
    pitch: { ru: "Три в ряд на восточном базаре", uz: "Sharq bozorida uchtasini yig‘ing" },
    round: { ru: "сыграйте уровень", uz: "bitta bosqich o‘ynang" },
    emoji: "🍬",
  },
  mahjong: {
    key: "mahjong",
    bot: "Mahjongg_bot",
    origin: "https://mahjong-pairs.vercel.app",
    startapp: true,
    title: { ru: "Маджонг", uz: "Mahjong" },
    pitch: { ru: "Найди пару: спокойный пасьянс", uz: "Juftini top: sokin pasyans" },
    round: { ru: "разложите одну раскладку", uz: "bitta tartibni yeching" },
    emoji: "🀄",
  },
  warhummer: {
    key: "warhummer",
    bot: "WarhummerBot",
    origin: "https://warhummer.vercel.app",
    startapp: true,
    title: { ru: "Warhummer", uz: "Warhummer" },
    pitch: { ru: "Космодесант против орды нечисти", uz: "Koinot desanti yovuz qo‘shinga qarshi" },
    round: { ru: "сходите в одну вылазку", uz: "bitta reydga chiqing" },
    emoji: "🛡️",
  },
  garden: {
    key: "garden",
    bot: "gardenwarfare_bot",
    origin: "https://arbuz-rubezh.vercel.app",
    startapp: true,
    title: { ru: "Грядочные войны", uz: "Polizdagi urush" },
    pitch: { ru: "Защити дачу от овощей-мутантов", uz: "Dachani mutant sabzavotlardan himoya qil" },
    round: { ru: "пройдите один забег", uz: "bitta o‘yinni o‘ting" },
    emoji: "🍉",
  },
};

export const isGame = (v: unknown): v is XpromoGame => typeof v === "string" && (XPROMO_GAMES as readonly string[]).includes(v);

/**
 * Numeric bot ids (the part of the token before ":"; public). Used to check the Ed25519
 * `signature` of initData without the bot token. Set as env XPROMO_BOT_IDS="shirin:123,mahjong:456,…".
 * Nardy is checked with its own bot token instead.
 */
export function botIds(env = process.env.XPROMO_BOT_IDS ?? ""): Partial<Record<XpromoGame, string>> {
  const out: Partial<Record<XpromoGame, string>> = {};
  for (const part of env.split(",")) {
    const [k, v] = part.split(":").map((s) => s.trim());
    if (isGame(k) && v && /^\d{5,15}$/.test(v)) out[k] = v;
  }
  return out;
}

export function playLink(target: XpromoGame, from: XpromoGame, nardyMainApp = false) {
  const g = GAMES[target];
  const direct = target === "nardy" ? nardyMainApp : g.startapp;
  return `https://t.me/${g.bot}?${direct ? "startapp" : "start"}=xp_${from}`;
}
