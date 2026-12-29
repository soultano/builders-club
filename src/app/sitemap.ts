import type { MetadataRoute } from "next";

const BASE = process.env.APP_URL || "https://claudebro.uz";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${BASE}/`, priority: 1 }];
}
