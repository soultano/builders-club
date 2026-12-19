import { timingSafeEqual } from "node:crypto";
import { handleUpdate } from "@/modules/telegram-bot/handler";
import type { TgUpdate } from "@/modules/telegram-bot/api";

export const dynamic = "force-dynamic";

/** Telegram webhook. Telegram sends the secret set via setWebhook in this header. */
function authorized(req: Request): boolean {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  const got = req.headers.get("x-telegram-bot-api-secret-token");
  if (!expected || !got) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!authorized(req)) return new Response("forbidden", { status: 403 });
  let update: TgUpdate;
  try {
    update = (await req.json()) as TgUpdate;
  } catch {
    return Response.json({ ok: true });
  }
  try {
    await handleUpdate(update);
  } catch {
    // never make Telegram retry the same update forever
  }
  return Response.json({ ok: true });
}
