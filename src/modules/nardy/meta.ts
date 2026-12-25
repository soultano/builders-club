/** Leagues, rating rules and city/country lists. Shared by server and client. */

export type Lang = "ru" | "uz" | "en";
/** Telegram language_code → game language: Uzbek, Russian for the CIS, English for everyone else. */
export function langOf(code: string | null | undefined): Lang {
  const c = (code ?? "").toLowerCase();
  if (c.startsWith("uz")) return "uz";
  if (/^(ru|uk|be|kk|ky|tg|az|hy|ka|tk)/.test(c)) return "ru";
  return "en";
}

/** The language the player chose in the game, else the one of their Telegram app. */
export function playerLang(p: { uiLang?: string | null; lang?: string | null }): Lang {
  return p.uiLang === "ru" || p.uiLang === "uz" || p.uiLang === "en" ? p.uiLang : langOf(p.lang);
}

export const START_RATING = 1000;
export const TURN_SECONDS = 60;

export const LEAGUES = [
  { key: "bronze", min: 0, color: "#c07a3e", ru: "Бронза", uz: "Bronza", en: "Bronze" },
  { key: "silver", min: 1100, color: "#9aa7b4", ru: "Серебро", uz: "Kumush", en: "Silver" },
  { key: "gold", min: 1250, color: "#e3b23c", ru: "Золото", uz: "Oltin", en: "Gold" },
  { key: "diamond", min: 1450, color: "#5ec8f2", ru: "Алмаз", uz: "Olmos", en: "Diamond" },
  { key: "legend", min: 1700, color: "#b56cff", ru: "Легенда", uz: "Afsona", en: "Legend" },
] as const;

export function leagueOf(rating: number) {
  let idx = 0;
  for (let i = 0; i < LEAGUES.length; i++) if (rating >= LEAGUES[i].min) idx = i;
  const next = LEAGUES[idx + 1];
  return { ...LEAGUES[idx], index: idx, next: next ? { ...next } : null };
}

/** Rating change for the winner vs bot (loser gets the negative of `loss`). */
/** Rating per game against the computer; level 3 (search fallback, ~25% wins) is rating-neutral on average. */
export const BOT_RATING = { 1: { win: 3, loss: 1 }, 2: { win: 8, loss: 4 }, 3: { win: 12, loss: 4 } } as const;

/** Elo change for the winner of a PvP game. */
export function eloGain(winner: number, loser: number, points: number): number {
  const expected = 1 / (1 + 10 ** ((loser - winner) / 400));
  return Math.max(1, Math.round(32 * (1 - expected))) * points;
}

/** Rating for each invited friend once they have finished REFERRAL_GAMES games; the friend gets the same as a welcome gift. */
export const REFERRAL_BONUS = 15;
export const REFERRAL_GAMES = 3;

/** Titles for inviting friends: shown next to the name everywhere, with a one-time rating bonus. */
export const FRIEND_TITLES = [
  { key: "t1", need: 3, bonus: 25, icon: "🎖", ru: "Заводила", uz: "Tashabbuskor", en: "Ringleader" },
  { key: "t2", need: 10, bonus: 75, icon: "🏅", ru: "Душа компании", uz: "Davra ko‘rki", en: "Life of the party" },
  { key: "t3", need: 25, bonus: 200, icon: "👑", ru: "Аксакал", uz: "Oqsoqol", en: "Aksakal" },
] as const;

export function friendTitle(friends: number) {
  let cur: (typeof FRIEND_TITLES)[number] | null = null;
  for (const t of FRIEND_TITLES) if (friends >= t.need) cur = t;
  const next = FRIEND_TITLES.find((t) => friends < t.need) ?? null;
  return { cur, next };
}

export const UZ_CITIES: { key: string; ru: string; uz: string; en: string }[] = [
  { key: "tashkent", ru: "Ташкент", uz: "Toshkent", en: "Tashkent" },
  { key: "samarkand", ru: "Самарканд", uz: "Samarqand", en: "Samarkand" },
  { key: "bukhara", ru: "Бухара", uz: "Buxoro", en: "Bukhara" },
  { key: "andijan", ru: "Андижан", uz: "Andijon", en: "Andijan" },
  { key: "namangan", ru: "Наманган", uz: "Namangan", en: "Namangan" },
  { key: "fergana", ru: "Фергана", uz: "Farg‘ona", en: "Fergana" },
  { key: "nukus", ru: "Нукус", uz: "Nukus", en: "Nukus" },
  { key: "karshi", ru: "Карши", uz: "Qarshi", en: "Karshi" },
  { key: "kokand", ru: "Коканд", uz: "Qo‘qon", en: "Kokand" },
  { key: "termez", ru: "Термез", uz: "Termiz", en: "Termez" },
  { key: "jizzakh", ru: "Джизак", uz: "Jizzax", en: "Jizzakh" },
  { key: "urgench", ru: "Ургенч", uz: "Urganch", en: "Urgench" },
  { key: "navoi", ru: "Навои", uz: "Navoiy", en: "Navoi" },
  { key: "gulistan", ru: "Гулистан", uz: "Guliston", en: "Gulistan" },
  { key: "chirchik", ru: "Чирчик", uz: "Chirchiq", en: "Chirchik" },
  { key: "margilan", ru: "Маргилан", uz: "Marg‘ilon", en: "Margilan" },
  { key: "angren", ru: "Ангрен", uz: "Angren", en: "Angren" },
  { key: "almalyk", ru: "Алмалык", uz: "Olmaliq", en: "Almalyk" },
];

export const COUNTRIES: { key: string; ru: string; uz: string; en: string; flag: string }[] = [
  { key: "UZ", ru: "Узбекистан", uz: "O‘zbekiston", en: "Uzbekistan", flag: "🇺🇿" },
  { key: "KZ", ru: "Казахстан", uz: "Qozog‘iston", en: "Kazakhstan", flag: "🇰🇿" },
  { key: "KG", ru: "Кыргызстан", uz: "Qirg‘iziston", en: "Kyrgyzstan", flag: "🇰🇬" },
  { key: "TJ", ru: "Таджикистан", uz: "Tojikiston", en: "Tajikistan", flag: "🇹🇯" },
  { key: "TM", ru: "Туркменистан", uz: "Turkmaniston", en: "Turkmenistan", flag: "🇹🇲" },
  { key: "RU", ru: "Россия", uz: "Rossiya", en: "Russia", flag: "🇷🇺" },
  { key: "AZ", ru: "Азербайджан", uz: "Ozarbayjon", en: "Azerbaijan", flag: "🇦🇿" },
  { key: "TR", ru: "Турция", uz: "Turkiya", en: "Turkey", flag: "🇹🇷" },
  { key: "OTHER", ru: "Другая страна", uz: "Boshqa davlat", en: "Other country", flag: "🌍" },
];

export function cityName(city: string | null | undefined, lang: Lang): string {
  if (!city) return "—";
  const c = UZ_CITIES.find((x) => x.key === city);
  return c ? c[lang] : city;
}

export function countryName(code: string | null | undefined, lang: Lang): string {
  const c = COUNTRIES.find((x) => x.key === code);
  return c ? `${c.flag} ${c[lang]}` : "🌍";
}

/** Normalise a free-text city to a stable value (list key or trimmed title case). */
export function normalizeCity(input: string): string | null {
  const s = input.trim().replace(/\s+/g, " ").slice(0, 40);
  if (s.length < 2) return null;
  const lower = s.toLowerCase();
  const hit = UZ_CITIES.find((c) => c.key === lower || c.ru.toLowerCase() === lower || c.uz.toLowerCase() === lower || c.en.toLowerCase() === lower);
  if (hit) return hit.key;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export const NARDY_BOT = "Narrdibot";
/** With the bot's Main Mini App enabled, ?startapp opens the game straight away; otherwise ?start goes through the bot chat. */
const link = (payload: string, mainApp: boolean) => `https://t.me/${NARDY_BOT}?${mainApp ? "startapp" : "start"}=${payload}`;
export const inviteLink = (code: string, mainApp = false) => link(`g_${code}`, mainApp);
export const referralLink = (tgId: string | number, mainApp = false) => link(`r_${tgId}`, mainApp);

/** Display names for the computer opponent: Uzbek first names in Latin script with digits. */
const OPP_NAMES = [
  "Jasur", "Sardor", "Bekzod", "Aziz", "Rustam", "Otabek", "Jahongir", "Sherzod", "Doniyor", "Bobur",
  "Javohir", "Shoxrux", "Ulugbek", "Farrux", "Akmal", "Sanjar", "Islom", "Abdulla", "Timur", "Diyor",
  "Asadbek", "Muhammadali", "Behruz", "Elyor", "Nodir", "Ravshan", "Anvar", "Zafar", "Shavkat", "Alisher",
  "Dilnoza", "Madina", "Nilufar", "Gulnora", "Sevara", "Shahzoda", "Malika", "Kamola", "Zarina", "Mohira",
];
export function opponentName(rand: (n: number) => number): string {
  const n = OPP_NAMES[rand(OPP_NAMES.length)];
  const style = rand(5);
  const num2 = String(rand(100)).padStart(2, "0");
  if (style === 0) return `${n}_${num2}`;
  if (style === 1) return `${n}${num2}`;
  if (style === 2) return `${n.toLowerCase()}${1985 + rand(24)}`;
  if (style === 3) return `${n}_${["uz", "tash", "pro", "07", "99"][rand(5)]}${rand(10)}`;
  return `${n.toLowerCase()}_${rand(1000)}`;
}
