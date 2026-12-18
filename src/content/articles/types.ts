export type ArticleBlock =
  | { type: "h2"; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "quote"; text: string };

export type ArticleLocaleContent = {
  /** H1, contains the main search keyword */
  title: string;
  /** <= 60 chars, for <title> */
  metaTitle: string;
  /** meta description, 140-160 chars */
  description: string;
  /** 1-2 sentences for the card */
  excerpt: string;
  body: ArticleBlock[];
};

export type KnowledgeArticle = {
  /** latin, kebab-case, same for all locales */
  slug: string;
  /** ISO date, e.g. "2026-12-19" */
  publishedAt: string;
  readingMinutes: number;
  /** mixed ru/uz/en search phrases */
  keywords: string[];
  uz: ArticleLocaleContent;
  ru: ArticleLocaleContent;
  en: ArticleLocaleContent;
};
