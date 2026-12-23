import { absOf, applySteps, countAt, legalTurns, other, pips, type Color, type NardyState, type Pos, type Step } from "./engine";

export type BotLevel = 1 | 2;

/** Heuristic value of a position for colour c (higher = better). */
export function evaluate(pos: Pos, c: Color): number {
  const o = other(c);
  const { points, off } = pos;
  let score = (pips(points, o) - pips(points, c)) * 1.0;
  score += off[c] * 4;

  // rearmost opponent checker on the opponent's own path
  let oppRear = 24;
  for (let i = 0; i < 24; i++) {
    if (countAt(points, o, absOf(o, i)) > 0) {
      oppRear = i;
      break;
    }
  }

  // blocking points in front of the opponent, consecutive runs count more
  let run = 0;
  for (let j = 0; j < 24; j++) {
    const mine = countAt(points, c, absOf(o, j)) > 0;
    if (mine && j > oppRear) {
      run++;
      score += 1.5 + run * run * 0.9;
    } else {
      run = 0;
    }
  }

  let spread = 0;
  for (let i = 1; i < 24; i++) {
    const n = countAt(points, c, absOf(c, i));
    if (n > 0) spread++;
    if (n > 4) score -= (n - 4) * 2.5;
  }
  score += spread * 1.2;

  // early game: get checkers off the head steadily
  const head = countAt(points, c, absOf(c, 0));
  score -= Math.max(0, head - 10) * 1.5;
  return score;
}

/** Pick the bot's steps for the current turn. `rand` in [0,1). */
export function chooseTurn(s: NardyState, level: BotLevel, rand: () => number = Math.random, legal = legalTurns(s)): Step[] {
  if (legal.length === 0) return [];
  if (legal.length === 1) return legal[0];
  const c = s.turn;
  const seen = new Map<string, { steps: Step[]; v: number }>();
  for (const q of legal) {
    const pos = applySteps(s, q);
    const key = pos.points.join(",") + "|" + pos.off.join(",");
    if (seen.has(key)) continue;
    seen.set(key, { steps: q, v: evaluate(pos, c) });
  }
  const ranked = [...seen.values()].sort((a, b) => b.v - a.v);
  if (level === 1) {
    // beginner: usually a decent move, sometimes a sloppy one
    const pool = rand() < 0.35 ? ranked : ranked.slice(0, Math.max(1, Math.ceil(ranked.length / 3)));
    return pool[Math.floor(rand() * pool.length)].steps;
  }
  return ranked[0].steps;
}
