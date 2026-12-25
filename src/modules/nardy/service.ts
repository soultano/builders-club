import "server-only";
import { randomInt } from "node:crypto";
import { db } from "@/lib/database/client";
import type { NardyGame, NardyPlayer, Prisma } from "@/generated/prisma/client";
import { applyTurn, legalTurns, newGame, other, type Color, type NardyState, type Step } from "./engine";
import { chooseTurn, nextNoise, NOISE_START, type BotLevel } from "./bot";
import { playerLang, type Lang, BOT_RATING, eloGain, FRIEND_TITLES, friendTitle, leagueOf, normalizeCity, opponentName, REFERRAL_BONUS, REFERRAL_GAMES, TURN_SECONDS, COUNTRIES, UZ_CITIES } from "./meta";
import type { InitUser } from "./auth";
import { recordPlay } from "@/modules/xpromo/service";
import { hasMainApp, notifyFriendGift, notifyInviteAccepted, notifyReferralBonus } from "./telegram";

export class NardyError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}

/** botNoise: adaptive strength of the search-fallback bot (level 3), server-only. */
type GameState = NardyState & { timeouts: [number, number]; botNoise?: number };
export type TurnEvent = { color: Color; dice: [number, number]; steps: Step[]; auto?: boolean };

const roll = (): [number, number] => [randomInt(1, 7), randomInt(1, 7)];
const WAIT_MINUTES = 10;
/** a private invite link stays valid this long */
const INVITE_MINUTES = 24 * 60;
const MATCH_MINUTES = 3;
/** a player counts as online if the app talked to the server this recently */
const ONLINE_MINUTES = 3;

/** Other players with the app open right now (the in-game poll keeps lastSeenAt fresh). */
export async function othersOnline(p: NardyPlayer) {
  const since = new Date(Date.now() - ONLINE_MINUTES * 60_000);
  return db.nardyPlayer.count({ where: { lastSeenAt: { gt: since }, NOT: { id: p.id } } });
}

// ───────────────────────────── players ─────────────────────────────

export async function upsertPlayer(u: InitUser): Promise<NardyPlayer> {
  const firstName = [u.first_name, u.last_name].filter(Boolean).join(" ").slice(0, 64) || u.username || "Player";
  const data = {
    username: u.username ?? null,
    firstName,
    lang: u.language_code ?? null,
    ...(u.photo_url ? { photoUrl: u.photo_url } : {}),
    lastSeenAt: new Date(),
  };
  return db.nardyPlayer.upsert({ where: { tgId: BigInt(u.id) }, create: { tgId: BigInt(u.id), ...data }, update: data });
}

/** Record who invited a brand-new player (from bot /start payload). */
export async function attachReferrer(player: NardyPlayer, payload: string | null) {
  if (!payload || player.referredById || player.games > 0) return;
  let inviterId: string | null = null;
  const r = /^r_(\d{1,20})$/.exec(payload);
  const g = /^g_([A-Z0-9]{6})$/.exec(payload);
  if (r) {
    const inv = await db.nardyPlayer.findUnique({ where: { tgId: BigInt(r[1]) }, select: { id: true } });
    inviterId = inv?.id ?? null;
  } else if (g) {
    const game = await db.nardyGame.findUnique({ where: { code: g[1] }, select: { whiteId: true } });
    inviterId = game?.whiteId ?? null;
  }
  await setReferrer(player, inviterId);
}

async function setReferrer(player: NardyPlayer, inviterId: string | null) {
  if (!inviterId || inviterId === player.id || player.referredById || player.games > 0) return;
  // no loops: the inviter must not have been invited by this player
  const inv = await db.nardyPlayer.findUnique({ where: { id: inviterId }, select: { referredById: true } });
  if (!inv || inv.referredById === player.id) return;
  await db.nardyPlayer.updateMany({ where: { id: player.id, referredById: null, games: 0 }, data: { referredById: inviterId } });
}

export function publicPlayer(p: NardyPlayer) {
  const lg = leagueOf(p.rating);
  return {
    id: p.id,
    name: p.firstName,
    username: p.username,
    photoUrl: p.photoUrl,
    rating: p.rating,
    league: lg.key,
    city: p.city,
    country: p.country,
    games: p.games,
    wins: p.wins,
    losses: p.losses,
    streak: p.streak,
    friends: p.friends,
    title: friendTitle(p.friends).cur?.key ?? null,
  };
}

const ranked = { games: { gt: 0 } } satisfies Prisma.NardyPlayerWhereInput;

async function rankOf(p: NardyPlayer, where: Prisma.NardyPlayerWhereInput) {
  if (p.games === 0) return null;
  const above = await db.nardyPlayer.count({ where: { ...where, ...ranked, rating: { gt: p.rating } } });
  return above + 1;
}

export async function profile(p: NardyPlayer) {
  const [world, country, city, invited, active, mainApp, others] = await Promise.all([
    rankOf(p, {}),
    p.country ? rankOf(p, { country: p.country }) : null,
    p.city ? rankOf(p, { city: p.city }) : null,
    db.nardyPlayer.count({ where: { referredById: p.id } }),
    activeGame(p),
    hasMainApp(),
    othersOnline(p),
  ]);
  return {
    mainApp,
    online: others + 1,
    lang: playerLang(p),
    me: { ...publicPlayer(p), tgId: p.tgId.toString() },
    ranks: { world, country, city },
    referrals: invited,
    activeGameId: active?.id ?? null,
  };
}

/** The player's invited friends with their progress towards being credited. */
export async function friendsList(p: NardyPlayer) {
  const rows = await db.nardyPlayer.findMany({
    where: { referredById: p.id },
    orderBy: [{ referralCredited: "desc" }, { createdAt: "desc" }],
    take: 100,
  });
  const titleBonus = FRIEND_TITLES.filter((t) => p.friends >= t.need).reduce((a, t) => a + t.bonus, 0);
  return {
    invited: rows.length,
    credited: p.friends,
    earned: p.friends * REFERRAL_BONUS + titleBonus,
    rows: rows.map((r) => ({
      id: r.id,
      name: r.firstName,
      photoUrl: r.photoUrl,
      rating: r.rating,
      games: Math.min(r.games, REFERRAL_GAMES),
      credited: r.referralCredited,
    })),
  };
}

export async function setLang(p: NardyPlayer, lang: Lang) {
  return db.nardyPlayer.update({ where: { id: p.id }, data: { uiLang: lang } });
}

export async function setLocation(p: NardyPlayer, country: string, cityInput: string) {
  if (!COUNTRIES.some((c) => c.key === country)) throw new NardyError(422, "bad_country");
  let city: string | null;
  if (country === "UZ" && UZ_CITIES.some((c) => c.key === cityInput)) city = cityInput;
  else city = normalizeCity(cityInput);
  if (!city) throw new NardyError(422, "bad_city");
  return db.nardyPlayer.update({ where: { id: p.id }, data: { country, city } });
}

export async function leaderboard(p: NardyPlayer, scope: "world" | "country" | "city") {
  const where: Prisma.NardyPlayerWhereInput =
    scope === "city" && p.city ? { city: p.city } : scope === "country" && p.country ? { country: p.country } : {};
  const top = await db.nardyPlayer.findMany({
    where: { ...where, ...ranked },
    orderBy: [{ rating: "desc" }, { wins: "desc" }, { createdAt: "asc" }],
    take: 50,
  });
  return {
    scope,
    rows: top.map((x, i) => ({ place: i + 1, ...publicPlayer(x), isMe: x.id === p.id })),
    myPlace: await rankOf(p, where),
  };
}

// ───────────────────────────── games ─────────────────────────────

async function activeGame(p: NardyPlayer) {
  const g = await db.nardyGame.findFirst({
    where: { status: { in: ["waiting", "active"] }, OR: [{ whiteId: p.id }, { blackId: p.id }] },
    orderBy: { createdAt: "desc" },
  });
  const ttl = g?.isPublic ? WAIT_MINUTES : INVITE_MINUTES;
  if (g && g.status === "waiting" && Date.now() - g.createdAt.getTime() > ttl * 60_000) {
    await db.nardyGame.updateMany({ where: { id: g.id, status: "waiting" }, data: { status: "cancelled" } });
    return null;
  }
  return g;
}

function placeholderState(): GameState {
  return { ...newGame(0, [1, 1]), dice: null, timeouts: [0, 0] };
}

/** Roll for the side to move; auto-pass when it cannot move; play the bot's turns. */
function advance(state: GameState, botColor: Color | null, level: BotLevel): { state: GameState; events: TurnEvent[] } {
  const noise = state.botNoise ?? 0;
  const events: TurnEvent[] = [];
  let s = state;
  for (let i = 0; i < 40 && s.winner === null; i++) {
    if (!s.dice) s = { ...s, dice: roll() };
    const legal = legalTurns(s);
    const dice = s.dice as [number, number];
    const isBot = botColor !== null && s.turn === botColor;
    if (legal.length === 1 && legal[0].length === 0) {
      events.push({ color: s.turn, dice, steps: [] });
      s = { ...applyTurn(s, [], legal), timeouts: s.timeouts, botNoise: s.botNoise };
      continue;
    }
    if (!isBot) break;
    const steps = chooseTurn(s, level, Math.random, legal, noise);
    events.push({ color: s.turn, dice, steps });
    s = { ...applyTurn(s, steps, legal), timeouts: s.timeouts, botNoise: s.botNoise };
  }
  return { state: s, events };
}

const botLevelOf = (g: Pick<NardyGame, "botLevel">): BotLevel => (g.botLevel === 2 || g.botLevel === 3 ? g.botLevel : 1);

function myColor(g: NardyGame, p: NardyPlayer): Color | null {
  if (g.whiteId === p.id) return 0;
  if (g.blackId === p.id) return 1;
  return null;
}

/** Opening position, name and rating for a game against the computer. */
function botSetup(p: NardyPlayer, human: Color, level: BotLevel, botNoise?: number) {
  const starter: Color = randomInt(0, 2) as Color;
  const { state, events } = advance({ ...newGame(starter, roll()), timeouts: [0, 0], botNoise }, other(human), level);
  return {
    mode: "bot",
    botLevel: level,
    botName: opponentName((n) => randomInt(0, n)),
    botRating: Math.max(0, p.rating + randomInt(-60, 61)),
    status: "active",
    state: state as unknown as Prisma.InputJsonValue,
    events: events as unknown as Prisma.InputJsonValue,
    turnStartedAt: new Date(),
  };
}

export async function startBotGame(p: NardyPlayer, level: BotLevel) {
  const cur = await activeGame(p);
  if (cur?.status === "active") return cur.id;
  if (cur?.status === "waiting") await db.nardyGame.update({ where: { id: cur.id }, data: { status: "cancelled" } });
  const human: Color = randomInt(0, 2) as Color;
  const g = await db.nardyGame.create({
    data: { ...botSetup(p, human, level), whiteId: human === 0 ? p.id : null, blackId: human === 1 ? p.id : null },
  });
  return g.id;
}

/** Nobody joined the public search in time: turn the waiting game into a game against the computer. */
export async function matchBot(p: NardyPlayer, id: string) {
  const r = await db.nardyGame.updateMany({
    where: { id, whiteId: p.id, blackId: null, status: "waiting", isPublic: true },
    data: { ...botSetup(p, 0, 3, await fallbackNoise(p)), code: null },
  });
  if (r.count !== 1) {
    // a real player may have joined a moment ago, or the search was cancelled
    const g = await db.nardyGame.findUnique({ where: { id } });
    if (!g || myColor(g, p) === null) throw new NardyError(404, "not_found");
    if (g.status !== "active") throw new NardyError(409, "not_waiting");
  }
  return getGame(p, id);
}

/** Strength for the player's next search-fallback game, from the result of their previous one (see nextNoise). */
async function fallbackNoise(p: NardyPlayer): Promise<number> {
  const last = await db.nardyGame.findFirst({
    where: { mode: "bot", botLevel: 3, status: "finished", OR: [{ whiteId: p.id }, { blackId: p.id }] },
    orderBy: { finishedAt: "desc" },
    select: { state: true, winnerColor: true, whiteId: true },
  });
  if (!last) return NOISE_START;
  const prev = (last.state as unknown as GameState).botNoise ?? NOISE_START;
  const human: Color = last.whiteId === p.id ? 0 : 1;
  return nextNoise(prev, last.winnerColor === human);
}

/** Before a new game with a person: resign an unfinished game against the computer, drop an abandoned one with a person. */
async function leaveBotGame(cur: NardyGame | null, p: NardyPlayer) {
  if (cur?.status !== "active") return cur;
  if (cur.mode !== "bot") {
    // a game with a person nobody has touched for a while is abandoned: close it without rating changes
    const idle = Date.now() - (cur.turnStartedAt ?? cur.updatedAt).getTime();
    if (idle < 5 * 60_000) return cur;
    await db.nardyGame.updateMany({ where: { id: cur.id, status: "active", version: cur.version }, data: { status: "cancelled" } });
    return null;
  }
  const { g, color } = await loadFor(p, cur.id);
  await commit(g, g.state as unknown as GameState, [], color).catch(() => {});
  return null;
}

function code6() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += abc[randomInt(0, abc.length)];
  return s;
}

export async function createInvite(p: NardyPlayer) {
  const cur = await leaveBotGame(await activeGame(p), p);
  if (cur?.status === "active") throw new NardyError(409, "in_game");
  if (cur?.status === "waiting" && cur.code && !cur.isPublic) return { id: cur.id, code: cur.code };
  if (cur) await db.nardyGame.update({ where: { id: cur.id }, data: { status: "cancelled" } });
  const g = await db.nardyGame.create({
    data: { mode: "pvp", status: "waiting", code: code6(), isPublic: false, whiteId: p.id, state: placeholderState() as unknown as Prisma.InputJsonValue },
  });
  return { id: g.id, code: g.code! };
}

async function activate(g: NardyGame, joiner: NardyPlayer) {
  const state: GameState = { ...newGame(randomInt(0, 2) as Color, roll()), timeouts: [0, 0] };
  const { state: s, events } = advance(state, null, 1);
  const res = await db.nardyGame.updateMany({
    where: { id: g.id, status: "waiting", blackId: null },
    data: {
      status: "active",
      blackId: joiner.id,
      state: s as unknown as Prisma.InputJsonValue,
      events: events as unknown as Prisma.InputJsonValue,
      version: { increment: 1 },
      turnStartedAt: new Date(),
    },
  });
  return res.count === 1;
}

export async function joinByCode(p: NardyPlayer, code: string) {
  const g = await db.nardyGame.findUnique({ where: { code: code.toUpperCase() } });
  if (!g) throw new NardyError(404, "not_found");
  if (myColor(g, p) !== null) return g.id;
  if (g.status !== "waiting") throw new NardyError(409, "taken");
  const cur = await leaveBotGame(await activeGame(p), p);
  if (cur?.status === "active" && cur.id !== g.id) throw new NardyError(409, "in_game");
  if (cur && cur.id !== g.id) await db.nardyGame.update({ where: { id: cur.id }, data: { status: "cancelled" } });
  // a new player who came by a game invite counts as invited by its author
  if (g.whiteId) await setReferrer(p, g.whiteId).catch(() => {});
  if (!(await activate(g, p))) {
    // a repeated tap may have joined a moment ago
    const again = await db.nardyGame.findUnique({ where: { id: g.id } });
    if (again && myColor(again, p) !== null) return g.id;
    throw new NardyError(409, "taken");
  }
  const inviter = g.whiteId ? await db.nardyPlayer.findUnique({ where: { id: g.whiteId } }) : null;
  if (inviter) await notifyInviteAccepted(inviter, p, g.id).catch(() => {});
  return g.id;
}

/** Public matchmaking: join someone who is waiting, or start waiting. */
export async function findMatch(p: NardyPlayer) {
  const found = await activeGame(p);
  // resume a game against the computer; drop an abandoned game with a person
  const cur = found?.mode === "pvp" ? await leaveBotGame(found, p) : found;
  if (cur?.status === "active") return cur.id;
  if (cur?.status === "waiting" && cur.isPublic) {
    // maybe somebody else is waiting too: try to pair, else keep waiting
  } else if (cur) {
    await db.nardyGame.update({ where: { id: cur.id }, data: { status: "cancelled" } });
  }
  const since = new Date(Date.now() - MATCH_MINUTES * 60_000);
  const candidates = await db.nardyGame.findMany({
    where: { status: "waiting", isPublic: true, createdAt: { gt: since }, NOT: { whiteId: p.id } },
    orderBy: { createdAt: "asc" },
    take: 5,
  });
  for (const g of candidates) {
    if (await activate(g, p)) {
      if (cur?.status === "waiting") await db.nardyGame.update({ where: { id: cur.id }, data: { status: "cancelled" } });
      return g.id;
    }
  }
  if (cur?.status === "waiting" && cur.isPublic) {
    await db.nardyGame.update({ where: { id: cur.id }, data: { createdAt: new Date() } });
    return cur.id;
  }
  const g = await db.nardyGame.create({
    data: { mode: "pvp", status: "waiting", isPublic: true, whiteId: p.id, state: placeholderState() as unknown as Prisma.InputJsonValue },
  });
  return g.id;
}

export async function cancelWaiting(p: NardyPlayer, id: string) {
  await db.nardyGame.updateMany({ where: { id, whiteId: p.id, status: "waiting" }, data: { status: "cancelled" } });
}

async function loadFor(p: NardyPlayer, id: string) {
  const g = await db.nardyGame.findUnique({ where: { id }, include: { white: true, black: true } });
  if (!g) throw new NardyError(404, "not_found");
  const color = myColor(g, p);
  if (color === null) throw new NardyError(403, "not_your_game");
  return { g, color };
}

type Loaded = Awaited<ReturnType<typeof loadFor>>["g"];

/** Persist a new state; finishes the game (ratings) when there is a winner. */
async function commit(g: Loaded, state: GameState, events: TurnEvent[], resignedBy: Color | null = null) {
  const winner = resignedBy !== null ? other(resignedBy) : state.winner;
  const base = {
    state: state as unknown as Prisma.InputJsonValue,
    events: events as unknown as Prisma.InputJsonValue,
    version: { increment: 1 },
    turnStartedAt: new Date(),
  };
  if (winner === null) {
    const r = await db.nardyGame.updateMany({ where: { id: g.id, version: g.version, status: "active" }, data: base });
    if (r.count !== 1) throw new NardyError(409, "conflict");
    return;
  }
  const points = resignedBy === null && state.mars ? 2 : 1;
  const notes: (() => Promise<unknown>)[] = [];
  await db.$transaction(async (tx) => {
    const r = await tx.nardyGame.updateMany({ where: { id: g.id, version: g.version, status: "active" }, data: base });
    if (r.count !== 1) throw new NardyError(409, "conflict");
    const players: (NardyPlayer | null)[] = [g.white, g.black];
    const delta: [number, number] = [0, 0];
    if (g.mode === "bot") {
      const human: Color = g.whiteId ? 0 : 1;
      const rule = BOT_RATING[botLevelOf(g)];
      delta[human] = winner === human ? rule.win * points : -rule.loss * points;
    } else if (players[0] && players[1]) {
      const gain = eloGain(players[winner]!.rating, players[other(winner)]!.rating, points);
      delta[winner] = gain;
      delta[other(winner)] = -gain;
    }
    for (const c of [0, 1] as Color[]) {
      const pl = players[c];
      if (!pl) continue;
      const won = c === winner;
      const newRating = Math.max(0, pl.rating + delta[c]);
      delta[c] = newRating - pl.rating;
      const streak = won ? pl.streak + 1 : 0;
      await tx.nardyPlayer.update({
        where: { id: pl.id },
        data: {
          rating: newRating,
          games: { increment: 1 },
          wins: { increment: won ? 1 : 0 },
          losses: { increment: won ? 0 : 1 },
          streak,
          bestStreak: Math.max(pl.bestStreak, streak),
        },
      });
      if (pl.referredById && !pl.referralCredited && pl.games + 1 >= REFERRAL_GAMES) {
        // the friend gets a welcome gift, the inviter a bonus and maybe a new title
        const r = await tx.nardyPlayer.updateMany({
          where: { id: pl.id, referralCredited: false },
          data: { referralCredited: true, rating: { increment: REFERRAL_BONUS } },
        });
        if (r.count === 1) {
          let inv = await tx.nardyPlayer.update({
            where: { id: pl.referredById },
            data: { rating: { increment: REFERRAL_BONUS }, friends: { increment: 1 } },
          });
          const reached = FRIEND_TITLES.find((t) => t.need === inv.friends) ?? null;
          if (reached) inv = await tx.nardyPlayer.update({ where: { id: inv.id }, data: { rating: { increment: reached.bonus } } });
          const inviter = inv;
          notes.push(() => notifyReferralBonus(inviter, pl, reached));
          notes.push(() => notifyFriendGift(pl, inviter));
        }
      }
    }
    await tx.nardyGame.update({
      where: { id: g.id },
      data: { status: "finished", winnerColor: winner, winPoints: points, ratingDelta: delta, finishedAt: new Date() },
    });
  });
  for (const n of notes) await n().catch(() => {});
  // cross-promo: a finished game counts as "played Nardy" for the bonus in our other games
  for (const pl of [g.white, g.black]) if (pl) await recordPlay(pl.tgId, "nardy", true).catch(() => {});
}

/** PvP: if the side to move is past its time, the server plays for it; 3 timeouts = loss. */
async function handleTimeout(g: Loaded) {
  if (g.mode !== "pvp" || g.status !== "active" || !g.turnStartedAt) return false;
  if (Date.now() - g.turnStartedAt.getTime() < (TURN_SECONDS + 5) * 1000) return false;
  const st = g.state as unknown as GameState;
  const c = st.turn;
  const timeouts: [number, number] = [st.timeouts?.[0] ?? 0, st.timeouts?.[1] ?? 0];
  timeouts[c]++;
  try {
    if (timeouts[c] >= 3) {
      await commit(g, { ...st, timeouts }, [], c);
      return true;
    }
    const legal = legalTurns(st);
    const steps = chooseTurn(st, 1, Math.random, legal);
    const after = { ...applyTurn(st, steps, legal), timeouts };
    const { state, events } = advance(after, null, 1);
    await commit(g, state, [{ color: c, dice: st.dice!, steps, auto: true }, ...events]);
    return true;
  } catch (e) {
    if (e instanceof NardyError && e.code === "conflict") return true;
    throw e;
  }
}

export async function getGame(p: NardyPlayer, id: string) {
  let { g, color } = await loadFor(p, id);
  if (await handleTimeout(g)) ({ g, color } = await loadFor(p, id));
  const v = view(g, color);
  // public search: the client waits longer for a live opponent when somebody else is online
  return g.status === "waiting" && g.isPublic ? { ...v, othersOnline: await othersOnline(p) } : v;
}

function botPlayer(g: Loaded, color: Color) {
  const me = color === 0 ? g.white : g.black;
  const rating = g.botRating ?? me?.rating ?? 1000;
  const seed = [...(g.botName ?? "x")].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return {
    id: `cpu_${g.id}`,
    name: g.botName ?? "Jasur_27",
    username: null,
    photoUrl: null,
    rating,
    league: leagueOf(rating).key,
    city: seed % 3 === 0 ? UZ_CITIES[seed % UZ_CITIES.length].key : (me?.city ?? "tashkent"),
    country: "UZ",
    games: 20 + (seed % 300),
    wins: 10 + (seed % 150),
    losses: 10 + (seed % 140),
    streak: seed % 4,
    friends: 0,
    title: null as string | null,
  };
}

function view(g: Loaded, color: Color) {
  const opp = color === 0 ? g.black : g.white;
  return {
    id: g.id,
    mode: g.mode,
    botLevel: g.botLevel,
    status: g.status,
    code: g.code,
    isPublic: g.isPublic,
    version: g.version,
    myColor: color,
    state: { ...(g.state as unknown as GameState), botNoise: undefined },
    events: (g.events as unknown as TurnEvent[] | null) ?? [],
    turnDeadline: g.mode === "pvp" && g.turnStartedAt ? g.turnStartedAt.getTime() + TURN_SECONDS * 1000 : null,
    serverNow: Date.now(),
    opponent: g.mode === "bot" ? botPlayer(g, color) : opp ? publicPlayer(opp) : null,
    me: publicPlayer(color === 0 ? g.white! : g.black!),
    winnerColor: g.winnerColor,
    winPoints: g.winPoints,
    ratingDelta: g.ratingDelta as [number, number] | null,
    adClaimed: g.adClaimed,
    othersOnline: null as number | null,
  };
}

export async function submitTurn(p: NardyPlayer, id: string, version: number, steps: Step[]) {
  const { g, color } = await loadFor(p, id);
  if (g.status !== "active") throw new NardyError(409, "not_active");
  if (g.version !== version) throw new NardyError(409, "conflict");
  const st = g.state as unknown as GameState;
  if (st.turn !== color || !st.dice) throw new NardyError(409, "not_your_turn");
  let after: NardyState;
  try {
    after = applyTurn(st, steps);
  } catch {
    throw new NardyError(422, "illegal_move");
  }
  const timeouts: [number, number] = [st.timeouts?.[0] ?? 0, st.timeouts?.[1] ?? 0];
  timeouts[color] = 0;
  const botColor = g.mode === "bot" ? other(color) : null;
  const { state, events } = advance({ ...after, timeouts, botNoise: st.botNoise }, botColor, botLevelOf(g));
  await commit(g, state, [{ color, dice: st.dice, steps }, ...events]);
  return getGame(p, id);
}

export async function resign(p: NardyPlayer, id: string) {
  const { g, color } = await loadFor(p, id);
  if (g.status !== "active") return getGame(p, id);
  await commit(g, g.state as unknown as GameState, [], color);
  return getGame(p, id);
}

/** Watched an ad after a loss: get half of the lost rating back, once per game. */
export async function claimAdReward(p: NardyPlayer, id: string) {
  const { g, color } = await loadFor(p, id);
  const delta = g.ratingDelta as [number, number] | null;
  if (g.status !== "finished" || g.winnerColor === color || !delta || delta[color] >= 0) throw new NardyError(409, "not_eligible");
  const back = Math.ceil(-delta[color] / 2);
  const r = await db.nardyGame.updateMany({ where: { id, adClaimed: false }, data: { adClaimed: true } });
  if (r.count !== 1) throw new NardyError(409, "already_claimed");
  await db.nardyPlayer.update({ where: { id: p.id }, data: { rating: { increment: back } } });
  return { back };
}
