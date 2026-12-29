import "server-only";


/** Numbers read from a channel's public page. */
export type Reading = { followers: number | null; totalViews: number | null; views30d: number | null; posts30d: number | null };

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const DAY = 86_400_000;

async function page(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9", cookie: "CONSENT=YES+1" },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.text();
}

/** "6.23K" → 6230, "1.2M" → 1200000, "6 234" → 6234 */
export function parseCount(s: string): number {
  const t = s.replace(/[\s,\u00a0]/g, "");
  const m = /^([\d.]+)([KM]?)$/i.exec(t);
  if (!m) return NaN;
  const mul = m[2].toUpperCase() === "M" ? 1e6 : m[2].toUpperCase() === "K" ? 1e3 : 1;
  return Math.round(parseFloat(m[1]) * mul);
}

/** Public Telegram channel: subscribers + views of posts from the last 30 days (t.me/s preview). */
export async function readTelegram(handle: string, now = Date.now()): Promise<Reading> {
  const head = await page(`https://t.me/${handle}`);
  const sub = /tgme_page_extra">([\d\s\u00a0,.KM]+)\s*(?:subscribers|members)/i.exec(head);
  const followers = sub ? parseCount(sub[1]) : null;

  const cutoff = now - 30 * DAY;
  let before: number | null = null;
  let views = 0;
  let posts = 0;
  for (let i = 0; i < 40; i++) {
    const html = await page(`https://t.me/s/${handle}${before ? `?before=${before}` : ""}`);
    const chunks = html.split('data-post="').slice(1);
    if (!chunks.length) break;
    let minId = Infinity;
    let oldest = Infinity;
    for (const c of chunks) {
      const id = Number(/^[^/]+\/(\d+)"/.exec(c)?.[1]);
      if (!id) continue;
      minId = Math.min(minId, id);
      const at = Date.parse(/datetime="([^"]+)"/.exec(c)?.[1] ?? "");
      if (!Number.isFinite(at)) continue;
      oldest = Math.min(oldest, at);
      if (at < cutoff) continue;
      const v = /tgme_widget_message_views">([^<]+)</.exec(c)?.[1];
      posts++;
      if (v) views += parseCount(v) || 0;
    }
    if (oldest < cutoff || !Number.isFinite(minId) || minId <= 1) break;
    before = minId;
  }
  return { followers, totalViews: null, views30d: views, posts30d: posts };
}

const UNIT_DAYS: Record<string, number> = { second: 0, minute: 0, hour: 0, day: 1, week: 7, month: 30, year: 365 };

/** Public YouTube channel: subscribers, lifetime views, views of videos published in the last 30 days. */
export async function readYouTube(handle: string): Promise<Reading> {
  const about = await page(`https://www.youtube.com/@${handle}/about?hl=en&gl=US`);
  const subs = /"subscriberCountText":"([\d.,KM]+) subscribers?"/.exec(about)?.[1];
  const total = /"viewCountText":"([\d,]+) views?"/.exec(about)?.[1];

  const vids = await page(`https://www.youtube.com/@${handle}/videos?hl=en&gl=US`);
  const re = /"accessibilityLabel":"([\d,.KM]+|No) views?".{0,300}?"accessibilityLabel":"(\d+) (second|minute|hour|day|week|month|year)s? ago"/g;
  let views = 0;
  let posts = 0;
  for (const m of vids.matchAll(re)) {
    const ageDays = Number(m[2]) * UNIT_DAYS[m[3]];
    if (ageDays > 30) continue;
    posts++;
    views += m[1] === "No" ? 0 : parseCount(m[1]) || 0;
  }
  // Shorts carry no date on the list page: open each recent one (newest first) and stop at the first older than 30 days.
  const shorts = await page(`https://www.youtube.com/@${handle}/shorts?hl=en&gl=US`);
  const ids = [...new Set([...shorts.matchAll(/"reelWatchEndpoint":\{"videoId":"([\w-]{11})"/g)].map((m) => m[1]))].slice(0, 40);
  const cutoff = Date.now() - 30 * 86_400_000;
  for (let i = 0; i < ids.length; i += 8) {
    const batch = await Promise.all(
      ids.slice(i, i + 8).map(async (id) => {
        const html = await page(`https://www.youtube.com/shorts/${id}?hl=en`).catch(() => "");
        const date = /"publishDate":"([^"]+)"/.exec(html)?.[1];
        const count = /"viewCount":"(\d+)"/.exec(html)?.[1];
        return date ? { at: Date.parse(date), views: Number(count ?? 0) } : null;
      }),
    );
    let older = false;
    for (const b of batch) {
      if (!b) continue;
      if (b.at < cutoff) { older = true; continue; }
      posts++;
      views += b.views;
    }
    if (older) break;
  }

  return {
    followers: subs ? parseCount(subs) : null,
    totalViews: total ? parseCount(total) : null,
    views30d: views,
    posts30d: posts,
  };
}
