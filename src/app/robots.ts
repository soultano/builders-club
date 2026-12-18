import type { MetadataRoute } from "next";

const BASE = process.env.APP_URL || "https://claudebro.uz";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/login", "/api/"] },
    sitemap: `${BASE}/sitemap.xml`,
  };
}
