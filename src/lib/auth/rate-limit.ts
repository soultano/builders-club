import "server-only";
import { db } from "@/lib/database/client";

/**
 * Fixed-window rate limiter persisted in Postgres so it works across
 * serverless instances. Good enough for login / public forms; swap for
 * Upstash Redis if traffic grows (see docs/KNOWN_LIMITATIONS.md).
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<{ ok: boolean; remaining: number }> {
  const now = new Date();
  const windowEnd = new Date(now.getTime() + windowSeconds * 1000);
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limit_buckets (key, count, window_end)
    VALUES (${key}, 1, ${windowEnd})
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limit_buckets.window_end < ${now} THEN 1 ELSE rate_limit_buckets.count + 1 END,
      window_end = CASE WHEN rate_limit_buckets.window_end < ${now} THEN ${windowEnd} ELSE rate_limit_buckets.window_end END
    RETURNING count`;
  const count = Number(rows[0]?.count ?? 1);
  return { ok: count <= limit, remaining: Math.max(0, limit - count) };
}
