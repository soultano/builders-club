import type { MetadataRoute } from "next";
import { LOCALES } from "@/lib/i18n/config";
import { knowledgeArticles } from "@/content/articles";

const BASE = process.env.APP_URL || "https://claudebro.uz";
const PAGES = ["", "/articles", "/services", "/education", "/about", "/contact", "/projects", "/financials", "/goals"];

export default function sitemap(): MetadataRoute.Sitemap {
  const langs = (path: string) => Object.fromEntries(LOCALES.map((l) => [l, `${BASE}/${l}${path}`]));
  return [
    ...PAGES.flatMap((path) =>
      LOCALES.map((l) => ({ url: `${BASE}/${l}${path}`, alternates: { languages: langs(path) }, priority: path === "" ? 1 : 0.7 })),
    ),
    ...knowledgeArticles.flatMap((a) =>
      LOCALES.map((l) => ({
        url: `${BASE}/${l}/articles/${a.slug}`,
        lastModified: a.publishedAt,
        alternates: { languages: langs(`/articles/${a.slug}`) },
        priority: 0.8,
      })),
    ),
  ];
}
