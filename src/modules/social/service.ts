import "server-only";
import { db } from "@/lib/database/client";
import { CHANNELS, type Channel } from "@/content/channels";
import { readTelegram, readYouTube, type Reading } from "./collectors";
import { readInstagram } from "./instagram";
import { readThreads } from "./threads";
import { youtubeViews30d } from "./youtube-analytics";

const today = () => new Date(new Date().toISOString().slice(0, 10));

async function read(c: Channel): Promise<Reading | null> {
  if (c.platform === "telegram") return readTelegram(c.handle);
  if (c.platform === "youtube") {
    const [pub, studio] = await Promise.all([readYouTube(c.handle), youtubeViews30d(c.handle).catch(() => null)]);
    // Connected in /admin/integrations → Studio's 30-day views (old videos included). totalViews is dropped so the
    // dashboard does not replace it with the lifetime-counter delta.
    return studio == null ? pub : { ...pub, views30d: studio, totalViews: null };
  }
  if (c.platform === "instagram") return readInstagram(c.handle); // null until the account is connected in /admin/integrations
  if (c.platform === "threads") return readThreads(c.handle);
  return null; // needs an official API connection first
}

/** Reads every public channel once and stores today's snapshot (re-runs overwrite the same day). */
export async function collectSocial() {
  const day = today();
  const out: { channel: string; ok: boolean; error?: string; reading?: Reading }[] = [];
  for (const c of CHANNELS) {
    try {
      const r = await read(c);
      if (!r) continue;
      const data = {
        followers: r.followers,
        totalViews: r.totalViews == null ? null : BigInt(r.totalViews),
        views30d: r.views30d == null ? null : BigInt(r.views30d),
        posts30d: r.posts30d,
        error: null,
      };
      await db.socialSnapshot.upsert({ where: { channel_day: { channel: c.key, day } }, create: { channel: c.key, day, ...data }, update: data });
      out.push({ channel: c.key, ok: true, reading: r });
    } catch (e) {
      const error = e instanceof Error ? e.message.slice(0, 300) : String(e);
      await db.socialSnapshot
        .upsert({ where: { channel_day: { channel: c.key, day } }, create: { channel: c.key, day, error }, update: { error } })
        .catch(() => null);
      out.push({ channel: c.key, ok: false, error });
    }
  }
  return out;
}

export type ChannelStats = Channel & {
  followers: number | null;
  views30d: number | null;
  posts30d: number | null;
  totalViews: number | null;
  /** lifetime views gained over the last ~30 days, once we have history (YouTube) */
  gained30d: number | null;
  updatedAt: Date | null;
  history: { day: string; views30d: number | null; followers: number | null }[];
};

const num = (v: bigint | number | null | undefined) => (v == null ? null : Number(v));

/** Latest numbers + 60 days of history for every channel (public, non-financial data). */
export async function getDashboard(): Promise<ChannelStats[]> {
  const since = new Date(Date.now() - 60 * 86_400_000);
  const rows = await db.socialSnapshot
    .findMany({ where: { day: { gte: since }, error: null }, orderBy: { day: "asc" } })
    .catch(() => []);
  return CHANNELS.map((c) => {
    const mine = rows.filter((r) => r.channel === c.key);
    const last = mine.at(-1);
    let gained30d: number | null = null;
    if (last?.totalViews != null) {
      const target = last.day.getTime() - 30 * 86_400_000;
      const base = mine.find((r) => r.totalViews != null && r.day.getTime() <= target + 2 * 86_400_000 && r.day.getTime() >= target - 5 * 86_400_000);
      if (base?.totalViews != null) gained30d = Number(last.totalViews - base.totalViews);
    }
    return {
      ...c,
      followers: last?.followers ?? null,
      views30d: num(last?.views30d),
      posts30d: last?.posts30d ?? null,
      totalViews: num(last?.totalViews),
      gained30d,
      updatedAt: last?.createdAt ?? null,
      history: mine.map((r) => ({ day: r.day.toISOString().slice(0, 10), views30d: num(r.views30d), followers: r.followers })),
    };
  });
}
