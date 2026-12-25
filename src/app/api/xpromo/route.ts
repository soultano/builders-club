import { z } from "zod";
import { GAMES, XPROMO_GAMES } from "@/modules/xpromo/games";
import { claim, recordPlay, status } from "@/modules/xpromo/service";
import { identify } from "@/modules/xpromo/verify";

export const dynamic = "force-dynamic";

/**
 * Cross-promotion hub for our Telegram games. Each game's Mini App posts its own initData;
 * the signature tells which game (bot) and which Telegram user it is.
 *   status — cards of the other games, `ready` = played there and bonus not taken yet
 *   played — the player finished a round in this game
 *   claim  — take the bonus here for `target` (once); the game then grants it
 */
const ORIGINS = new Set(Object.values(GAMES).map((g) => g.origin));

const cors = (req: Request): Record<string, string> => {
  const o = req.headers.get("origin");
  return o && ORIGINS.has(o)
    ? { "access-control-allow-origin": o, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", vary: "origin" }
    : {};
};

const Body = z.object({
  initData: z.string().min(1).max(4096),
  action: z.enum(["status", "played", "claim"]),
  target: z.enum(XPROMO_GAMES).optional(),
  game: z.enum(XPROMO_GAMES).optional(),
  lang: z.string().max(8).optional(),
});

export function OPTIONS(req: Request) {
  return new Response(null, { status: 204, headers: { ...cors(req), "access-control-max-age": "86400" } });
}

export async function POST(req: Request) {
  const headers = { ...cors(req), "cache-control": "no-store" };
  const json = (data: unknown, status = 200) => Response.json(data, { status, headers });
  // games send text/plain to skip the CORS preflight
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, error: "bad_request" }, 400);
  const b = parsed.data;
  const who = identify(b.initData, b.game);
  if (!who) return json({ ok: false, error: "unauthorized" }, 401);
  const tgId = BigInt(who.user.id);
  const lc = b.lang ?? who.user.language_code ?? "";
  const lang = lc.startsWith("uz") ? "uz" : lc.startsWith("en") ? "en" : "ru";
  try {
    if (b.action === "played") {
      await recordPlay(tgId, who.game, true, who.user.start_param);
      return json({ ok: true });
    }
    if (b.action === "claim") {
      if (!b.target) return json({ ok: false, error: "bad_request" }, 400);
      return json({ ok: await claim(tgId, who.game, b.target), target: b.target });
    }
    await recordPlay(tgId, who.game, false, who.user.start_param);
    return json({ ok: true, ...(await status(tgId, who.game, lang)) });
  } catch (e) {
    console.error("xpromo", b.action, e);
    return json({ ok: false, error: "server_error" }, 500);
  }
}
