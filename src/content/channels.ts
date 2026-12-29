/** Channels shown on the dashboard (claudebro.uz). Add a line to track a new one. */
export type Platform = "telegram" | "youtube" | "instagram" | "tiktok" | "threads";

export type Channel = {
  key: string; // `${platform}:${handle}` — stored in social_snapshots.channel
  platform: Platform;
  handle: string;
  title: string;
  owner: string;
  url: string;
  /** Retail price of one ad integration on this channel, USD. Sum of all = BUNDLE_RETAIL_USD. */
  priceUsd: number;
};

const ch = (platform: Platform, handle: string, title: string, owner: string, url: string, priceUsd: number): Channel => ({
  key: `${platform}:${handle}`, platform, handle, title, owner, url, priceUsd,
});

export const CHANNELS: Channel[] = [
  ch("telegram", "soulweb", "soulweb", "Soul", "https://t.me/soulweb", 200),
  ch("telegram", "uzb_notcoin_chanel", "Notcoin Uzbekistan", "Soul", "https://t.me/uzb_notcoin_chanel", 200),
  ch("youtube", "soullife", "soul life", "Soul", "https://www.youtube.com/@soullife", 150),
  ch("youtube", "ViceDecodedzu", "Vice Decoded · GTA", "Soul", "https://www.youtube.com/@ViceDecodedzu", 200),
  ch("youtube", "pyatoe_polusharie", "Пятое полушарие", "Soul", "https://www.youtube.com/@pyatoe_polusharie", 100),
  ch("instagram", "uzsoul", "uzsoul", "Soul", "https://www.instagram.com/uzsoul/", 450),
  ch("threads", "uzsoul", "uzsoul", "Soul", "https://www.threads.com/@uzsoul", 100),
  ch("telegram", "rustamov_lab", "rustamov_lab", "Kebl", "https://t.me/rustamov_lab", 100),
  ch("youtube", "rustamovlab", "rustamovlab", "Kebl", "https://www.youtube.com/@rustamovlab", 100),
  ch("instagram", "rustamov.lab", "rustamov.lab", "Kebl", "https://www.instagram.com/rustamov.lab/", 400),
];

/** Platforms we can read without a login today. The rest wait for an official API connection. */
export const PUBLIC_PLATFORMS: Platform[] = ["telegram", "youtube"];

/** Ad integration on every channel at once, USD. */
export const BUNDLE_USD = 999;
export const BUNDLE_RETAIL_USD = CHANNELS.reduce((s, c) => s + c.priceUsd, 0);
