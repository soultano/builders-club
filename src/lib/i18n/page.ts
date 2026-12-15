import "server-only";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "./config";
import { getDictionary } from "./get-dictionary";

export type LocaleParams = { params: Promise<{ locale: string }> };
export type LocaleSlugParams = { params: Promise<{ locale: string; slug: string }> };
export type SearchParams = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Resolve + validate the locale segment and load its dictionary. */
export async function resolveLocale(params: Promise<{ locale: string }>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return { locale: locale as Locale, t };
}

/** Locale-prefixed href helper. */
export const href = (locale: string, path = "") => `/${locale}${path === "/" ? "" : path}`;
