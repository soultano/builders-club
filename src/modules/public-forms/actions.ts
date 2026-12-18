"use server";
/**
 * Public form server actions (contact, partnership, advertising inquiry).
 * Validation (zod) + honeypot + DB-backed rate limit (5 per 10 min per IP).
 * No payments are captured here — advertising orders are inquiry-only.
 */
import { headers } from "next/headers";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/database/client";
import { rateLimit } from "@/lib/auth/rate-limit";
import { notifyLead } from "@/lib/notify/telegram";

export type FormState = { status: "idle" | "ok" | "error"; code?: "rate_limited" | "invalid" | "contact_required" | "server"; fieldErrors?: Record<string, string>; trackingCode?: string };

const opt = (max = 200) => z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : typeof v === "string" ? v.trim() : v), z.string().max(max).optional());

const leadSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.preprocess((v) => (v === "" ? undefined : v), z.string().trim().email().max(200).optional()),
  phone: opt(40),
  telegram: opt(64),
  company: opt(160),
  topic: opt(160),
  message: z.string().trim().min(5).max(4000),
  locale: opt(5),
});

const adSchema = leadSchema.omit({ topic: true, message: true }).extend({
  inventoryId: opt(40),
  desiredDate: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.date().optional()),
  quantity: z.coerce.number().int().min(1).max(100).default(1),
  budget: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().positive().max(1e12).optional()),
  currency: z.enum(["UZS", "USD"]).default("USD"),
  message: opt(4000),
});

async function guard(form: FormData): Promise<FormState | null> {
  if (String(form.get("website") ?? "") !== "") return { status: "ok" }; // honeypot: pretend success
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const rl = await rateLimit(`public-form:${ip}`, 5, 600);
  if (!rl.ok) return { status: "error", code: "rate_limited" };
  return null;
}

function issues(e: z.ZodError): FormState {
  const fieldErrors: Record<string, string> = {};
  for (const i of e.issues) fieldErrors[String(i.path[0] ?? "form")] = i.message;
  return { status: "error", code: "invalid", fieldErrors };
}

async function createLead(source: string, form: FormData): Promise<FormState> {
  const blocked = await guard(form);
  if (blocked) return blocked;
  const parsed = leadSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return issues(parsed.error);
  const d = parsed.data;
  if (!d.email && !d.phone && !d.telegram) return { status: "error", code: "contact_required" };
  try {
    await db.lead.create({
      data: {
        name: d.name,
        email: d.email,
        phone: d.phone,
        telegram: d.telegram,
        source,
        topic: d.topic ?? d.company ?? null,
        message: d.company ? `[${d.company}] ${d.message}` : d.message,
        locale: d.locale,
      },
    });
    await notifyLead(source === "partnership" ? "Partnership request" : "New lead — claudebro.uz", {
      Name: d.name, Company: d.company, Phone: d.phone, Telegram: d.telegram, Email: d.email, Topic: d.topic, Language: d.locale, Message: d.message,
    });
    return { status: "ok" };
  } catch {
    return { status: "error", code: "server" };
  }
}

export async function submitContact(_prev: FormState, form: FormData): Promise<FormState> {
  return createLead("website_contact", form);
}

export async function submitPartnership(_prev: FormState, form: FormData): Promise<FormState> {
  return createLead("partnership", form);
}

export async function submitAdvertisingInquiry(_prev: FormState, form: FormData): Promise<FormState> {
  const blocked = await guard(form);
  if (blocked) return blocked;
  const parsed = adSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return issues(parsed.error);
  const d = parsed.data;
  if (!d.email && !d.phone && !d.telegram) return { status: "error", code: "contact_required" };
  try {
    const inventory = d.inventoryId ? await db.advertisingInventory.findFirst({ where: { id: d.inventoryId, isActive: true, channel: { visibility: "PUBLIC" } }, select: { id: true } }) : null;
    const trackingCode = `AD-${randomBytes(4).toString("hex").toUpperCase().slice(0, 6)}`;
    const order = await db.advertisingOrder.create({
      data: {
        trackingCode,
        inventoryId: inventory?.id ?? null,
        contactName: d.name,
        contactEmail: d.email,
        contactPhone: d.phone,
        contactTelegram: d.telegram,
        desiredDate: d.desiredDate,
        quantity: d.quantity,
        budget: d.budget !== undefined ? String(d.budget) : undefined,
        currency: d.budget !== undefined ? d.currency : undefined,
        message: d.company ? `[${d.company}] ${d.message ?? ""}` : d.message,
        status: "INQUIRY",
      },
    });
    await db.orderStatusHistory.create({ data: { advertisingOrderId: order.id, toStatus: "INQUIRY", note: "Submitted via public website" } });
    await notifyLead(`Ad inquiry ${trackingCode}`, {
      Name: d.name, Company: d.company, Phone: d.phone, Telegram: d.telegram, Email: d.email, Quantity: d.quantity,
      Budget: d.budget !== undefined ? `${d.budget} ${d.currency}` : undefined, Message: d.message,
    });
    return { status: "ok", trackingCode };
  } catch {
    return { status: "error", code: "server" };
  }
}
