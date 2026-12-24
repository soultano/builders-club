import { z } from "zod";
import { displayName, hasBoard, LEADER_BOARDS } from "@/modules/leaderboard/boards";
import { submitScore, topScores } from "@/modules/leaderboard/service";
import { GAMES, XPROMO_GAMES } from "@/modules/xpromo/games";
import { identify } from "@/modules/xpromo/verify";

export const dynamic = "force-dynamic";

/**
 * Leaderboards of our Telegram games. The game's Mini App posts its own signed initData;
 * the signature tells which game and which player it is (a result only counts for that game).
 *   top    — best results on `board`, with the player's own place
 *   submit — a finished game on `board` in `seconds`; answers with the new top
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
  action: z.enum(["top", "submit"]),
  game: z.enum(XPROMO_GAMES),
  board: z.string().min(1).max(32),
  seconds: z.number().int().optional(),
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
  const conf = LEADER_BOARDS[b.game];
  if (!conf || !hasBoard(b.game, b.board)) return json({ ok: false, error: "bad_request" }, 400);
  const who = identify(b.initData, b.game);
  if (!who || who.game !== b.game) return json({ ok: false, error: "unauthorized" }, 401);
  const tgId = BigInt(who.user.id);
  try {
    if (b.action === "submit") {
      if (b.seconds === undefined || b.seconds < conf.min || b.seconds > conf.max) return json({ ok: false, error: "bad_result" }, 400);
      await submitScore(tgId, b.game, b.board, displayName(who.user), b.seconds);
    }
    return json({ ok: true, ...(await topScores(tgId, b.game, b.board)) });
  } catch (e) {
    console.error("leaderboard", b.action, e);
    return json({ ok: false, error: "server_error" }, 500);
  }
}
