import "server-only";
import { db } from "@/lib/database/client";
import { hasMainApp } from "@/modules/nardy/telegram";
import { GAMES, XPROMO_GAMES, isGame, playLink, type XpromoGame } from "./games";

const sourceOf = (startParam?: string): XpromoGame | null => {
  const m = /^xp_([a-z]+)$/.exec(startParam ?? "");
  return m && isGame(m[1]) ? m[1] : null;
};

/** The player opened `game` (round = false) or finished a round there (round = true). */
export async function recordPlay(tgId: bigint, game: XpromoGame, round: boolean, startParam?: string) {
  const source = sourceOf(startParam);
  await db.xpromoPlay.upsert({
    where: { tgId_game: { tgId, game } },
    create: { tgId, game, rounds: round ? 1 : 0, source: source !== game ? source : null },
    update: { rounds: { increment: round ? 1 : 0 }, lastAt: new Date() },
  });
}

export type XpromoCard = {
  key: XpromoGame;
  title: string;
  pitch: string;
  task: string;
  emoji: string;
  link: string;
  /** finished a round there */
  played: boolean;
  /** bonus for it already taken in this game */
  claimed: boolean;
};

/** Cards of the other games for `game`, with what the player did there. */
export async function status(tgId: bigint, game: XpromoGame, lang: "ru" | "uz" | "en") {
  const [plays, claims, nardyMain] = await Promise.all([
    db.xpromoPlay.findMany({ where: { tgId } }),
    db.xpromoClaim.findMany({ where: { tgId, game } }),
    hasMainApp().catch(() => false),
  ]);
  const played = new Set(plays.filter((p) => p.rounds > 0).map((p) => p.game));
  const claimed = new Set(claims.map((c) => c.target));
  const cards: XpromoCard[] = XPROMO_GAMES.filter((k) => k !== game).map((k) => ({
    key: k,
    title: GAMES[k].title[lang],
    pitch: GAMES[k].pitch[lang],
    task: GAMES[k].round[lang],
    emoji: GAMES[k].emoji,
    link: playLink(k, game, nardyMain),
    played: played.has(k),
    claimed: claimed.has(k),
  }));
  return { game, cards, ready: cards.filter((c) => c.played && !c.claimed).map((c) => c.key) };
}

/** Take the bonus in `game` for playing `target`; true only the first time. */
export async function claim(tgId: bigint, game: XpromoGame, target: XpromoGame) {
  if (game === target) return false;
  const play = await db.xpromoPlay.findUnique({ where: { tgId_game: { tgId, game: target } } });
  if (!play || play.rounds < 1) return false;
  const r = await db.xpromoClaim.createMany({ data: [{ tgId, game, target }], skipDuplicates: true });
  return r.count === 1;
}
