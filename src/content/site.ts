import type { Locale } from "@/lib/i18n/config";

/**
 * Public, non-secret site facts: contacts, socials, games, offer.
 * Values set to null render as "soon" placeholders until the founders provide them.
 */

type L10n = Record<Locale, string>;

export const SITE = {
  /** Total "farmed" across all projects, UZS. Will be pulled automatically later. */
  farmedUzs: null as number | null,
  telegram: "soultanov",
  phone: null as string | null,
  /** Card for the holiday offer prepayment. */
  card: { number: "9860 3966 0110 0102", holder: "Taxir U" } as { number: string; holder: string } | null,
  /** Bot that receives payment screenshots; falls back to `telegram` while unset. */
  payBot: "Claudebrouz_bot" as string | null,
  offerPriceUzs: 500_000,
};

export type Social = { label: string; href: string; network: "Telegram" | "Instagram" | "YouTube" | "Threads" | "Web"; audience?: string };

export const FOUNDERS: { name: string; socials: Social[] }[] = [
  {
    name: "Soul",
    socials: [
      { network: "Telegram", label: "soulweb", href: "https://t.me/soulweb", audience: "6,3K" },
      { network: "Telegram", label: "Notcoin Uzbekistan", href: "https://t.me/uzb_notcoin_chanel", audience: "15K" },
      { network: "Instagram", label: "uzsoul", href: "https://www.instagram.com/uzsoul/", audience: "27,5K" },
      { network: "YouTube", label: "soul life", href: "https://www.youtube.com/@soullife" },
      { network: "Threads", label: "uzsoul", href: "https://www.threads.com/@uzsoul", audience: "3,4K" },
      { network: "Web", label: "Kripto Osh", href: "https://cryptoosh.uz" },
    ],
  },
  {
    name: "Kebl",
    socials: [
      { network: "Telegram", label: "rustamov_lab", href: "https://t.me/rustamov_lab" },
      { network: "Instagram", label: "rustamov.lab", href: "https://www.instagram.com/rustamov.lab/" },
      { network: "YouTube", label: "rustamovlab", href: "https://www.youtube.com/@rustamovlab" },
    ],
  },
];

export type Game = { name: L10n; text: L10n; href?: string; tag: L10n };

export const GAMES: Game[] = [
  {
    name: { uz: "Shirin Bozor", ru: "Shirin Bozor", en: "Shirin Bozor" },
    text: {
      uz: "Sharq bozori uslubidagi «uchta qatorda» o'yini. Telegram ichida ishlaydi.",
      ru: "«Три в ряд» на восточном базаре. Работает прямо в Telegram.",
      en: "A match-3 game set in an eastern bazaar. Runs right inside Telegram.",
    },
    href: "https://t.me/shirinbozor_bot",
    tag: { uz: "Telegram Mini App", ru: "Telegram Mini App", en: "Telegram Mini App" },
  },
  {
    name: { uz: "Warhummer", ru: "Warhummer", en: "Warhummer" },
    text: {
      uz: "Yuqoridan ko'rinishdagi shuter: to'daga qarshi, do'stlar bilan birga.",
      ru: "Шутер с видом сверху против орды, можно играть с друзьями.",
      en: "A top-down shooter against the horde, playable with friends.",
    },
    href: "https://t.me/WarhummerBot",
    tag: { uz: "Telegram Mini App", ru: "Telegram Mini App", en: "Telegram Mini App" },
  },
  {
    name: { uz: "Arbuz chegarasi", ru: "Арбузный рубеж", en: "Watermelon Frontier" },
    text: {
      uz: "Polizni himoya qilish: telefon uchun strategiya.",
      ru: "Защита грядок: стратегия для телефона.",
      en: "Defend the garden beds: a strategy game for phones.",
    },
    href: "https://arbuz-rubezh.vercel.app",
    tag: { uz: "Mobil o'yin", ru: "Мобильная игра", en: "Mobile game" },
  },
  {
    name: { uz: "Afsonalar ustaxonasi", ru: "Кузница легенд", en: "Forge of Legends" },
    text: {
      uz: "Syujetli tapalka: qurollar yasab, qahramonni kuchaytirasiz.",
      ru: "Тапалка с сюжетом: куёте оружие и прокачиваете героя.",
      en: "A story-driven tapper: forge weapons and level up your hero.",
    },
    tag: { uz: "Ishlab chiqilmoqda", ru: "В разработке", en: "In development" },
  },
];

export const formatUzs = (n: number) => n.toLocaleString("ru-RU").replace(/ /g, " ");
