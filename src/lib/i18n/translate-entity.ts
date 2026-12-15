import "server-only";
import { db } from "@/lib/database/client";
import type { Locale } from "./config";

/**
 * Overlay DB `translations` onto base (uz) entity fields.
 * Usage: const p2 = await localize("project", p.id, locale, p, ["name","description"]).
 */
export async function localizeMany<T extends { id?: string; slug?: string }>(
  entityType: string,
  locale: Locale,
  rows: T[],
  key: (row: T) => string,
  fields: (keyof T & string)[],
): Promise<T[]> {
  if (locale === "uz" || rows.length === 0) return rows;
  const tr = await db.translation.findMany({ where: { entityType, locale, entityId: { in: rows.map(key) }, field: { in: fields } } });
  return rows.map((r) => {
    const copy = { ...r };
    for (const t of tr.filter((x) => x.entityId === key(r))) (copy as Record<string, unknown>)[t.field] = t.value;
    return copy;
  });
}
