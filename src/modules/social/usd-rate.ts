import "server-only";
import { getLatestUsdRate } from "@/modules/analytics/public";

const FALLBACK = 12_250;

/** USD→UZS for price display: CBU daily rate, else the last stored rate, else a fixed fallback. */
export async function usdToUzs(): Promise<{ rate: number; date: string | null }> {
  try {
    const r = await fetch("https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/", { next: { revalidate: 21600 }, signal: AbortSignal.timeout(5000) });
    const [j] = (await r.json()) as { Rate: string; Date: string }[];
    const rate = Number(j?.Rate);
    if (rate > 1000) return { rate, date: j.Date };
  } catch {}
  const db = await getLatestUsdRate().catch(() => null);
  if (db) return { rate: db.rate, date: db.date };
  return { rate: FALLBACK, date: null };
}
