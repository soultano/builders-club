import "server-only";
import { z } from "zod";
import { db } from "@/lib/database/client";
import { audit } from "@/lib/audit";
import { toJsonSafe } from "@/lib/utils/json";
import type { FieldConfig, ResourceConfig } from "./resources";
import { runHook } from "./hooks";

/** Minimal dynamic delegate shape (Prisma delegates are not indexable by string type-safely). */
type Delegate = {
  findMany(args: unknown): Promise<Record<string, unknown>[]>;
  findUnique(args: unknown): Promise<Record<string, unknown> | null>;
  count(args: unknown): Promise<number>;
  create(args: unknown): Promise<Record<string, unknown>>;
  update(args: unknown): Promise<Record<string, unknown>>;
  delete(args: unknown): Promise<Record<string, unknown>>;
};
export const delegate = (model: string) => (db as unknown as Record<string, Delegate>)[model];

export const PAGE_SIZE = 25;

export type ListParams = { q?: string; page?: string; sort?: string; dir?: string; from?: string; to?: string; [k: string]: string | undefined };

export function buildWhere(r: ResourceConfig, p: ListParams) {
  const and: Record<string, unknown>[] = [];
  if (p.q) {
    const or = r.fields.filter((f) => f.searchable).map((f) => ({ [f.name]: { contains: p.q, mode: "insensitive" } }));
    if (or.length) and.push({ OR: or });
  }
  for (const f of r.fields.filter((x) => x.filterable)) {
    const v = p[`f_${f.name}`];
    if (!v) continue;
    and.push({ [f.name]: f.type === "boolean" ? v === "true" : v });
  }
  if (r.dateField && (p.from || p.to)) {
    and.push({ [r.dateField]: { ...(p.from ? { gte: new Date(p.from) } : {}), ...(p.to ? { lte: new Date(`${p.to}T23:59:59Z`) } : {}) } });
  }
  return and.length ? { AND: and } : {};
}

export async function listRows(r: ResourceConfig, p: ListParams, opts: { all?: boolean } = {}) {
  const page = Math.max(1, Number(p.page ?? 1) || 1);
  const sortable = new Set([...r.fields.map((f) => f.name), "createdAt", r.defaultSort.field]);
  const sortField = p.sort && sortable.has(p.sort) ? p.sort : r.defaultSort.field;
  const dir = p.dir === "asc" || p.dir === "desc" ? p.dir : r.defaultSort.dir;
  const where = buildWhere(r, p);
  const d = delegate(r.model);
  const [rows, total] = await Promise.all([
    d.findMany({ where, orderBy: { [sortField]: dir }, ...(opts.all ? { take: 10_000 } : { skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }) }),
    d.count({ where }),
  ]);
  return { rows, total, page, pageSize: PAGE_SIZE, sortField, dir };
}

export async function relationOptions(r: ResourceConfig) {
  const out: Record<string, { value: string; label: string }[]> = {};
  for (const f of r.fields.filter((x) => x.type === "relation" && x.relation)) {
    const rel = f.relation!;
    const rows = await delegate(rel.model).findMany({ where: rel.where ?? {}, select: { id: true, [rel.labelField]: true }, take: 500, orderBy: { [rel.labelField]: "asc" } });
    out[f.name] = rows.map((row) => ({ value: String(row.id), label: String(row[rel.labelField] ?? row.id) }));
  }
  return out;
}

const emptyToUndef = (v: unknown) => (v === "" || v === null ? undefined : v);

function fieldSchema(f: FieldConfig): z.ZodType {
  let s: z.ZodType;
  switch (f.type) {
    case "number":
      s = z.preprocess(emptyToUndef, z.coerce.number().finite().optional());
      break;
    case "money":
      s = z.preprocess(emptyToUndef, z.string().regex(/^-?\d+(\.\d{1,10})?$/, `${f.label}: invalid number`).optional());
      break;
    case "date":
    case "datetime":
      s = z.preprocess(emptyToUndef, z.coerce.date().optional());
      break;
    case "boolean":
      s = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());
      break;
    case "select":
      s = z.preprocess(emptyToUndef, z.enum(f.options as [string, ...string[]]).optional());
      break;
    case "json":
      s = z.preprocess((v) => {
        if (v === "" || v === undefined) return undefined;
        try {
          return JSON.parse(String(v));
        } catch {
          return Symbol("invalid");
        }
      }, z.any().refine((v) => typeof v !== "symbol", `${f.label}: invalid JSON`));
      break;
    case "url":
      s = z.preprocess(emptyToUndef, z.string().url().max(2000).optional());
      break;
    case "email":
      s = z.preprocess(emptyToUndef, z.string().email().max(320).optional());
      break;
    default:
      s = z.preprocess(emptyToUndef, z.string().max(f.type === "textarea" ? 50_000 : 500).optional());
  }
  if (f.required && f.type !== "boolean") s = s.refine((v) => v !== undefined, `${f.label} is required`);
  return s;
}

export function formSchema(r: ResourceConfig) {
  const shape: Record<string, z.ZodType> = {};
  for (const f of r.fields) if (!f.readOnly && !f.hideInForm) shape[f.name] = fieldSchema(f);
  return z.object(shape);
}

export function formDataToObject(r: ResourceConfig, fd: FormData) {
  const o: Record<string, unknown> = {};
  for (const f of r.fields) {
    if (f.readOnly || f.hideInForm) continue;
    o[f.name] = f.type === "boolean" ? fd.get(f.name) === "on" : fd.get(f.name);
  }
  return o;
}

export type SaveResult = { ok: true; id: string } | { ok: false; errors: string[] };

export async function saveRow(r: ResourceConfig, id: string | null, fd: FormData, actorId: string): Promise<SaveResult> {
  const parsed = formSchema(r).safeParse(formDataToObject(r, fd));
  if (!parsed.success) return { ok: false, errors: parsed.error.issues.map((i) => i.message) };
  // nullable on update: undefined → null so fields can be cleared
  const data: Record<string, unknown> = {};
  const notNull = new Set(r.fields.filter((f) => f.notNull).map((f) => f.name));
  for (const [k, v] of Object.entries(parsed.data)) data[k] = v === undefined ? (id && !notNull.has(k) ? null : undefined) : v;
  const d = delegate(r.model);
  try {
    const before = id ? await d.findUnique({ where: { id } }) : null;
    const prepared = await runHook(r.hook, { data, before, actorId, isCreate: !id });
    if (!prepared.ok) return { ok: false, errors: prepared.errors };
    const row = id ? await d.update({ where: { id }, data: prepared.data }) : await d.create({ data: prepared.data });
    await audit(db, { actorId, action: `${r.key}.${id ? "update" : "create"}`, entityType: r.model, entityId: String(row.id), before: before ?? undefined, after: row });
    return { ok: true, id: String(row.id) };
  } catch (e) {
    return { ok: false, errors: [friendlyDbError(e)] };
  }
}

export async function deleteRow(r: ResourceConfig, id: string, actorId: string) {
  const d = delegate(r.model);
  const before = await d.findUnique({ where: { id } });
  await d.delete({ where: { id } });
  await audit(db, { actorId, action: `${r.key}.delete`, entityType: r.model, entityId: id, before });
}

export function friendlyDbError(e: unknown): string {
  const msg = (e as Error).message ?? String(e);
  if (msg.includes("Unique constraint")) return "A record with the same unique value already exists (e.g. slug / code).";
  if (msg.includes("Foreign key constraint")) return "This record is referenced by other records and cannot be changed/deleted that way.";
  return msg.split("\n").slice(-1)[0].slice(0, 300);
}

export function formatCell(f: FieldConfig, v: unknown, relLabels?: Map<string, string>): string {
  if (v === null || v === undefined || v === "") return "";
  if (f.type === "relation") return relLabels?.get(String(v)) ?? String(v);
  if (v instanceof Date) return f.type === "datetime" ? v.toISOString().replace("T", " ").slice(0, 16) : v.toISOString().slice(0, 10);
  if (typeof v === "boolean") return v ? "yes" : "no";
  if (typeof v === "object") return JSON.stringify(toJsonSafe(v));
  return String(v);
}

export function toCsv(r: ResourceConfig, rows: Record<string, unknown>[], rel: Record<string, { value: string; label: string }[]>) {
  const cols = [{ name: "id", label: "id", type: "text" } as FieldConfig, ...r.fields];
  const maps = Object.fromEntries(Object.entries(rel).map(([k, v]) => [k, new Map(v.map((o) => [o.value, o.label]))]));
  const esc = (s: string) => {
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // CSV formula-injection guard
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const lines = [cols.map((c) => esc(c.label)).join(",")];
  for (const row of rows) lines.push(cols.map((c) => esc(formatCell(c, row[c.name], maps[c.name]))).join(","));
  return lines.join("\n");
}
