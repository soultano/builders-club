import type { XpromoGame } from "@/modules/xpromo/games";

/**
 * Games with a leaderboard and their boards. Results are seconds, lower is better.
 * `min` / `max` reject results no real game can have (a client is never trusted to be honest,
 * this only keeps obvious junk off the table).
 */
export const LEADER_BOARDS: Partial<Record<XpromoGame, { boards: readonly string[]; min: number; max: number }>> = {
  mahjong: { boards: ["bridge", "cross", "pyramid"], min: 30, max: 24 * 3600 },
};

export const TOP_SIZE = 20;

export function hasBoard(game: XpromoGame, board: string) {
  return LEADER_BOARDS[game]?.boards.includes(board) ?? false;
}

/** "Anna K." from Telegram's first and last name; never empty, no control characters. */
export function displayName(u: { first_name?: string; last_name?: string; username?: string }) {
  const clean = (s?: string) => (s ?? "").replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, "").trim();
  const first = clean(u.first_name);
  const last = clean(u.last_name);
  const name = first ? (last ? `${first} ${Array.from(last)[0]}.` : first) : clean(u.username) || "Player";
  return Array.from(name).slice(0, 24).join("");
}
