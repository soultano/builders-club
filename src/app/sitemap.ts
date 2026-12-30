import type { MetadataRoute } from "next";

const BASE = process.env.APP_URL || "https://claudebro.uz";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${BASE}/`, priority: 1 }, { url: `${BASE}/uz`, priority: 0.9 }, { url: `${BASE}/en`, priority: 0.9 }, { url: `${BASE}/games`, priority: 0.8 }, { url: `${BASE}/uz/games`, priority: 0.7 }, { url: `${BASE}/en/games`, priority: 0.7 }];
}
