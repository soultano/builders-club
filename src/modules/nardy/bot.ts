import { absOf, applySteps, countAt, legalTurns, other, pips, type Color, type NardyState, type Pos, type Step } from "./engine";

/**
 * 1 = easier opponent (strong search with frequent loose moves),
 * 2 = strong opponent (full strength),
 * 3 = search fallback: strength adapts per player so a person wins about one game in four (see nextNoise).
 */
export type BotLevel = 1 | 2 | 3;

/** Share of turns the easier opponent plays a loose move. */
export const EASY_NOISE = 0.45;

/** Blocking, spread and head features of one side, from colour c's point of view. */
function sideScore(pos: Pos, c: Color): number {
  const o = other(c);
  const { points, off } = pos;
  let score = off[c] * 4;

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

  // spread over many points, avoid tall stacks
  let spread = 0;
  for (let i = 1; i < 24; i++) {
    const n = countAt(points, c, absOf(c, i));
    if (n > 0) spread++;
    if (n > 3) score -= (n - 3) * 4;
  }
  score += spread * 2;

  // early game: get checkers off the head steadily
  const head = countAt(points, c, absOf(c, 0));
  score -= Math.max(0, head - 10) * 1.5;
  return score;
}

/** Heuristic value of a position for colour c (higher = better): race lead plus own structure minus the opponent's. */
export function evaluate(pos: Pos, c: Color): number {
  const o = other(c);
  return pips(pos.points, o) - pips(pos.points, c) + sideScore(pos, c) - sideScore(pos, o);
}

type Ranked = { steps: Step[]; pos: Pos; v: number };

/** Distinct resulting positions, best first by the static evaluation. */
function rank(s: NardyState, legal: Step[][]): Ranked[] {
  const seen = new Map<string, Ranked>();
  for (const q of legal) {
    const pos = applySteps(s, q);
    const key = pos.points.join(",") + "|" + pos.off.join(",");
    if (seen.has(key)) continue;
    seen.set(key, { steps: q, pos, v: evaluate(pos, s.turn) });
  }
  return [...seen.values()].sort((a, b) => b.v - a.v);
}

/** The 21 distinct rolls with their weight out of 36. */
const ROLLS: [number, number, number][] = [];
for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) ROLLS.push([a, b, a === b ? 1 : 2]);

/** How many of the best static candidates get the look-ahead over the opponent's replies. */
const LOOKAHEAD = 4;
/** Look-ahead time budget per turn; past it the best candidate found so far is played. */
const BUDGET_MS = 250;
/** A loose move is picked from this many of the best candidates. */
const LOOSE_POOL = 3;

/** Two-ply search: for each top candidate, average over every opponent roll of the position after their best reply. */
function strongest(s: NardyState, ranked: Ranked[]): Step[] {
  const c = s.turn;
  const o = other(c);
  let best = ranked[0];
  let bestV = -Infinity;
  const deadline = Date.now() + BUDGET_MS;
  for (const cand of ranked.slice(0, LOOKAHEAD)) {
    if (Date.now() > deadline) break;
    if (cand.pos.off[c] === 15) return cand.steps;
    const turns: [number, number] = [s.turns[0], s.turns[1]];
    turns[c]++;
    let ev = 0;
    for (const [a, b, w] of ROLLS) {
      const os: NardyState = { points: cand.pos.points, off: cand.pos.off, turn: o, dice: [a, b], turns, winner: null, mars: false };
      let replyV = -Infinity;
      let after = cand.pos;
      for (const q of legalTurns(os)) {
        const p = applySteps(os, q);
        const v = evaluate(p, o);
        if (v > replyV) {
          replyV = v;
          after = p;
        }
      }
      ev += w * evaluate(after, c);
    }
    if (ev > bestV) {
      bestV = ev;
      best = cand;
    }
  }
  return best.steps;
}

/**
 * Pick the bot's steps for the current turn. `rand` in [0,1).
 * `noise` (level 3 only) = share of turns played loosely instead of at full strength.
 */
export function chooseTurn(s: NardyState, level: BotLevel, rand: () => number = Math.random, legal = legalTurns(s), noise = 0): Step[] {
  if (legal.length === 0) return [];
  if (legal.length === 1) return legal[0];
  const ranked = rank(s, legal);
  if (ranked.length === 1) return ranked[0].steps;
  const loose = level === 1 ? EASY_NOISE : level === 3 ? noise : 0;
  if (loose > 0 && rand() < loose) {
    const pool = ranked.slice(0, Math.min(LOOSE_POOL, ranked.length));
    return pool[Math.floor(rand() * pool.length)].steps;
  }
  return strongest(s, ranked);
}

/** Target share of games a person wins against the search fallback. */
export const TARGET_WIN = 0.25;
export const NOISE_START = 0.45;
const NOISE_STEP = 0.1;
const NOISE_MAX = 0.9;

/**
 * Adaptive strength for the search fallback: after a win the bot gets stronger by NOISE_STEP,
 * after a loss weaker by NOISE_STEP * TARGET_WIN / (1 - TARGET_WIN). The balance point is a TARGET_WIN win rate.
 */
export function nextNoise(prev: number, humanWon: boolean): number {
  const n = humanWon ? prev - NOISE_STEP : prev + (NOISE_STEP * TARGET_WIN) / (1 - TARGET_WIN);
  return Math.min(NOISE_MAX, Math.max(0, n));
}
