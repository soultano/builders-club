import { z } from "zod";
import { verifyInitData } from "@/modules/nardy/auth";
import {
  NardyError,
  attachReferrer,
  cancelWaiting,
  claimAdReward,
  createInvite,
  findMatch,
  friendsList,
  getGame,
  joinByCode,
  leaderboard,
  matchBot,
  othersOnline,
  profile,
  resign,
  setLang,
  setLocation,
  startBotGame,
  submitTurn,
  upsertPlayer,
} from "@/modules/nardy/service";

export const dynamic = "force-dynamic";

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });

async function player(req: Request) {
  const user = verifyInitData(req.headers.get("x-telegram-init-data"));
  if (!user) throw new NardyError(401, "unauthorized");
  const p = await upsertPlayer(user);
  // opened through a direct link (?startapp=g_CODE / r_ID): remember who invited a new player
  if (user.start_param && !p.referredById && p.games === 0) await attachReferrer(p, user.start_param).catch(() => {});
  return p;
}

const Id = z.object({ id: z.string().min(1).max(40) });
const Move = Id.extend({
  version: z.number().int().min(0),
  steps: z.array(z.object({ from: z.number().int().min(0).max(23), die: z.number().int().min(1).max(6) })).max(4),
});

async function run(req: Request, action: string) {
  const p = await player(req);
  const url = new URL(req.url);
  const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  switch (`${req.method} ${action}`) {
    case "GET me":
      return profile(p);
    case "POST location": {
      const b = z.object({ country: z.string().max(8), city: z.string().max(60) }).parse(body);
      return profile(await setLocation(p, b.country, b.city));
    }
    case "POST lang": {
      const { lang } = z.object({ lang: z.enum(["ru", "uz", "en"]) }).parse(body);
      await setLang(p, lang);
      return { ok: true };
    }
    case "GET online":
      return { online: (await othersOnline(p)) + 1 };
    case "GET friends":
      return friendsList(p);
    case "GET leaderboard": {
      const scope = z.enum(["world", "country", "city"]).parse(url.searchParams.get("scope") ?? "world");
      return leaderboard(p, scope);
    }
    case "POST bot": {
      const { level } = z.object({ level: z.union([z.literal(1), z.literal(2)]) }).parse(body);
      return { id: await startBotGame(p, level) };
    }
    case "POST matchbot":
      return matchBot(p, Id.parse(body).id);
    case "POST match":
      return { id: await findMatch(p) };
    case "POST invite":
      return createInvite(p);
    case "POST join": {
      const { code } = z.object({ code: z.string().regex(/^[A-Za-z0-9]{6}$/) }).parse(body);
      return { id: await joinByCode(p, code) };
    }
    case "POST cancel":
      await cancelWaiting(p, Id.parse(body).id);
      return { ok: true };
    case "GET game":
      return getGame(p, Id.parse({ id: url.searchParams.get("id") }).id);
    case "POST move": {
      const b = Move.parse(body);
      return submitTurn(p, b.id, b.version, b.steps);
    }
    case "POST resign":
      return resign(p, Id.parse(body).id);
    case "POST ad":
      return claimAdReward(p, Id.parse(body).id);
  }
  throw new NardyError(404, "unknown_action");
}

async function handle(req: Request, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params;
  try {
    return json({ data: await run(req, action) });
  } catch (e) {
    if (e instanceof NardyError) return json({ error: e.code }, e.status);
    if (e instanceof z.ZodError) return json({ error: "validation_error" }, 422);
    console.error("nardy", action, e);
    return json({ error: "internal_error" }, 500);
  }
}

export const GET = handle;
export const POST = handle;
