/**
 * Locale registry. To add a language: add its code here, create
 * dictionaries/<code>.ts implementing `Dictionary`, register it in
 * get-dictionary.ts, and (optionally) add DB `translations` rows.
 */
export const LOCALES = ["uz", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "uz";
export const LOCALE_LABELS: Record<Locale, string> = { uz: "O‘zbekcha", ru: "Русский", en: "English" };
export const isLocale = (v: string): v is Locale => (LOCALES as readonly string[]).includes(v);
