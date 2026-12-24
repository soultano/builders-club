import "server-only";
import { db } from "@/lib/database/client";
import type { XpromoGame } from "@/modules/xpromo/games";
import { TOP_SIZE } from "./boards";

export type LeaderRow = { rank: number; name: string; best: number; me: boolean };

/** Keep the player's best (lowest) result; count every win. */
export async function submitScore(tgId: bigint, game: XpromoGame, board: string, name: string, seconds: number) {
  await db.$executeRaw`
    INSERT INTO game_scores (tg_id, game, board, name, best, wins, best_at, updated_at)
    VALUES (${tgId}, ${game}, ${board}, ${name}, ${seconds}, 1, now(), now())
    ON CONFLICT (tg_id, game, board) DO UPDATE SET
      name = EXCLUDED.name,
      wins = game_scores.wins + 1,
      best_at = CASE WHEN EXCLUDED.best < game_scores.best THEN now() ELSE game_scores.best_at END,
      best = LEAST(game_scores.best, EXCLUDED.best),
      updated_at = now()`;
}

/** Top of one board, plus the player's own row and place when it is below the top. */
export async function topScores(tgId: bigint, game: XpromoGame, board: string) {
  const [top, mine, players] = await Promise.all([
    db.gameScore.findMany({
      where: { game, board },
      orderBy: [{ best: "asc" }, { bestAt: "asc" }, { tgId: "asc" }],
      take: TOP_SIZE,
      select: { tgId: true, name: true, best: true },
    }),
    db.gameScore.findUnique({ where: { tgId_game_board: { tgId, game, board } }, select: { name: true, best: true, bestAt: true } }),
    db.gameScore.count({ where: { game, board } }),
  ]);
  // Same order as the list: an equal time set earlier ranks higher (then the lower id, so ranks never repeat).
  const rankOf = async (best: number, bestAt: Date) =>
    1 +
    (await db.gameScore.count({
      where: { game, board, OR: [{ best: { lt: best } }, { best, bestAt: { lt: bestAt } }, { best, bestAt, tgId: { lt: tgId } }] },
    }));
  const rows: LeaderRow[] = top.map((r, i) => ({ rank: i + 1, name: r.name, best: r.best, me: r.tgId === tgId }));
  const inTop = rows.some((r) => r.me);
  const me = mine
    ? { rank: inTop ? rows.find((r) => r.me)!.rank : await rankOf(mine.best, mine.bestAt), name: mine.name, best: mine.best, me: true }
    : null;
  return { board, top: rows, me, players };
}
