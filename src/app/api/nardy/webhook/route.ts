import { timingSafeEqual } from "node:crypto";
import { handleNardyUpdate } from "@/modules/nardy/telegram";
import { attachReferrer, upsertPlayer } from "@/modules/nardy/service";

export const dynamic = "force-dynamic";

function authorized(req: Request): boolean {
  const expected = process.env.NARDY_WEBHOOK_SECRET;
  const got = req.headers.get("x-telegram-bot-api-secret-token");
  if (!expected || !got) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!authorized(req)) return new Response("forbidden", { status: 403 });
  try {
    const update = await req.json();
    await handleNardyUpdate(update, { upsert: upsertPlayer, attach: attachReferrer });
  } catch (e) {
    console.error("nardy webhook", e);
  }
  return Response.json({ ok: true });
}
