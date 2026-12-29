import type { Platform } from "@/content/channels";

/**
 * Ad integration price, USD, from live channel stats.
 * price = reach per post × CPM  +  followers × value per follower, never below the floor.
 * Rates are calibrated on public Uzbekistan price lists (Dec 2026):
 *  - Telegram: posts in 5–15k channels sell for 100–250k UZS, topical channels <100k for 300–500k UZS;
 *  - Instagram: Reels via exchanges from 100k UZS + 15k UZS per 1000 views (+25% fee), micro-bloggers 5–50k followers $50–200;
 *  - YouTube: no public UZ list, CIS integration CPM with a premium for the subscriber base (notifications, home feed).
 */
const RATE: Record<Platform, { cpm: number; perFollower: number; floor: number }> = {
  telegram: { cpm: 10, perFollower: 0.0012, floor: 15 },
  youtube: { cpm: 12, perFollower: 0.012, floor: 25 },
  instagram: { cpm: 2.5, perFollower: 0.005, floor: 20 },
  threads: { cpm: 2, perFollower: 0.003, floor: 15 },
  tiktok: { cpm: 1.5, perFollower: 0.003, floor: 20 },
};

/** Bundle of every channel: this share of the retail sum. */
export const BUNDLE_SHARE = 0.6;

const nice = (usd: number) => (usd < 100 ? Math.round(usd / 5) * 5 : Math.round(usd / 10) * 10);

export function adPriceUsd(s: { platform: Platform; followers: number | null; posts30d: number | null; views30d: number | null; gained30d?: number | null }, fallback: number): number {
  const monthly = s.gained30d ?? s.views30d;
  if (monthly == null && s.followers == null) return fallback;
  const r = RATE[s.platform];
  const perPost = monthly && s.posts30d ? monthly / s.posts30d : 0;
  const raw = (perPost / 1000) * r.cpm + (s.followers ?? 0) * r.perFollower;
  return Math.max(r.floor, nice(raw));
}

/** Bundle price ending in 9 ($429, $1 199…). */
export const bundleUsd = (retail: number) => Math.max(9, Math.round((retail * BUNDLE_SHARE) / 10) * 10 - 1);
