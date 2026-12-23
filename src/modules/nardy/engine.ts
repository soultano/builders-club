/**
 * Long nardy (длинные нарды) rules engine. Pure and shared by server and client.
 *
 * Board: 24 absolute points 0..23. `points[a] > 0` = white checkers, `< 0` = black.
 * Both colours move the same direction. Each colour has its own path 0..23:
 *   white path i = absolute i, black path i = absolute (i + 12) % 24.
 * Path 0 is the head (голова), path 18..23 is home, moving past 23 bears off.
 *
 * Rules implemented:
 *  - no hitting: a point with any opponent checker is closed;
 *  - one checker from the head per turn, except the first turn with 6-6, 4-4, 3-3 (two);
 *  - a block of 6 consecutive points is allowed only if at least one opponent checker is ahead of it;
 *  - the maximum number of dice must be played; if only one die can be played, the larger one;
 *  - bear off once all 15 are home; a larger die may bear off from the farthest point;
 *  - mars (double win) if the loser has not borne off a single checker.
 */

export type Color = 0 | 1;
export interface Step {
  /** path index of the mover (0..23) */
  from: number;
  die: number;
}
export interface NardyState {
  points: number[];
  off: [number, number];
  turn: Color;
  dice: [number, number] | null;
  /** completed turns per colour (the head exception applies to turn 0 only) */
  turns: [number, number];
  winner: Color | null;
  mars: boolean;
}

export const CHECKERS = 15;
const OFFSET = [0, 12] as const;

export const absOf = (c: Color, i: number) => (i + OFFSET[c]) % 24;
export const pathOf = (c: Color, abs: number) => (abs - OFFSET[c] + 24) % 24;
const sgn = (c: Color) => (c === 0 ? 1 : -1);
export const other = (c: Color): Color => (c === 0 ? 1 : 0);

/** own checkers of colour c on absolute point a */
export function countAt(points: number[], c: Color, a: number): number {
  const v = points[a] * sgn(c);
  return v > 0 ? v : 0;
}

export function newGame(starter: Color, dice: [number, number]): NardyState {
  const points = new Array(24).fill(0);
  points[absOf(0, 0)] = CHECKERS;
  points[absOf(1, 0)] = -CHECKERS;
  return { points, off: [0, 0], turn: starter, dice, turns: [0, 0], winner: null, mars: false };
}

export function diceList(d: [number, number]): number[] {
  return d[0] === d[1] ? [d[0], d[0], d[0], d[0]] : [d[0], d[1]];
}

export function headLimit(s: Pick<NardyState, "turn" | "turns" | "dice">): number {
  const d = s.dice;
  if (!d) return 1;
  if (s.turns[s.turn] === 0 && d[0] === d[1] && (d[0] === 6 || d[0] === 4 || d[0] === 3)) return 2;
  return 1;
}

/** true if colour c holds 6 consecutive points with no opponent checker ahead of the block */
export function violatesPrime(points: number[], c: Color): boolean {
  const o = other(c);
  for (let j = 0; j + 5 <= 23; j++) {
    let block = true;
    for (let k = 0; k < 6; k++) {
      if (countAt(points, c, absOf(o, j + k)) === 0) {
        block = false;
        break;
      }
    }
    if (!block) continue;
    let ahead = false;
    for (let k = j + 6; k <= 23; k++) {
      if (countAt(points, o, absOf(o, k)) > 0) {
        ahead = true;
        break;
      }
    }
    if (!ahead) return true;
  }
  return false;
}

function allHome(points: number[], c: Color): boolean {
  for (let i = 0; i < 18; i++) if (countAt(points, c, absOf(c, i)) > 0) return false;
  return true;
}

export interface Pos {
  points: number[];
  off: [number, number];
}

/** Try one step. Returns the new position or null if illegal. Does not mutate. */
export function tryStep(pos: Pos, c: Color, from: number, die: number, headUsed: number, limit: number): Pos | null {
  if (from < 0 || from > 23) return null;
  const a = absOf(c, from);
  if (countAt(pos.points, c, a) === 0) return null;
  if (from === 0 && headUsed >= limit) return null;
  const t = from + die;
  const points = pos.points.slice();
  const off: [number, number] = [pos.off[0], pos.off[1]];
  if (t <= 23) {
    const ta = absOf(c, t);
    if (countAt(points, other(c), ta) > 0) return null;
    points[a] -= sgn(c);
    points[ta] += sgn(c);
    if (violatesPrime(points, c)) return null;
    return { points, off };
  }
  if (!allHome(points, c)) return null;
  if (t > 24) {
    for (let j = 18; j < from; j++) if (countAt(points, c, absOf(c, j)) > 0) return null;
  }
  points[a] -= sgn(c);
  off[c] += 1;
  return { points, off };
}

/** All legal full-turn step sequences for the side to move (empty array inside = must pass). */
export function legalTurns(s: NardyState): Step[][] {
  if (!s.dice || s.winner !== null) return [];
  const c = s.turn;
  const limit = headLimit(s);
  const leaves: Step[][] = [];
  let maxLen = 0;

  const rec = (pos: Pos, remaining: number[], headUsed: number, seq: Step[]) => {
    let moved = false;
    const tried = new Set<number>();
    for (let k = 0; k < remaining.length; k++) {
      const d = remaining[k];
      if (tried.has(d)) continue;
      tried.add(d);
      const rest = remaining.slice(0, k).concat(remaining.slice(k + 1));
      for (let from = 0; from < 24; from++) {
        const next = tryStep(pos, c, from, d, headUsed, limit);
        if (!next) continue;
        moved = true;
        rec(next, rest, headUsed + (from === 0 ? 1 : 0), [...seq, { from, die: d }]);
      }
    }
    if (!moved) {
      if (seq.length > maxLen) maxLen = seq.length;
      leaves.push(seq);
    }
  };
  rec({ points: s.points, off: s.off }, diceList(s.dice), 0, []);

  let res = leaves.filter((q) => q.length === maxLen);
  if (maxLen === 1 && s.dice[0] !== s.dice[1]) {
    const big = Math.max(s.dice[0], s.dice[1]);
    const withBig = res.filter((q) => q[0].die === big);
    if (withBig.length) res = withBig;
  }
  return res;
}

export const seqKey = (q: Step[]) => q.map((x) => `${x.from}:${x.die}`).join(",");

/** Apply steps without validation (positions only). */
export function applySteps(s: NardyState, steps: Step[]): Pos {
  let pos: Pos = { points: s.points, off: s.off };
  let head = 0;
  for (const st of steps) {
    const next = tryStep(pos, s.turn, st.from, st.die, head, 99);
    if (!next) throw new Error("illegal step");
    if (st.from === 0) head++;
    pos = next;
  }
  return pos;
}

/** Validate and apply a full turn. Returns the new state with dice = null (caller rolls). */
export function applyTurn(s: NardyState, steps: Step[], legal = legalTurns(s)): NardyState {
  const key = seqKey(steps);
  if (!legal.some((q) => seqKey(q) === key)) throw new Error("illegal turn");
  const pos = applySteps(s, steps);
  const c = s.turn;
  const turns: [number, number] = [s.turns[0], s.turns[1]];
  turns[c]++;
  const next: NardyState = { points: pos.points, off: pos.off, turn: other(c), dice: null, turns, winner: null, mars: false };
  if (pos.off[c] === CHECKERS) {
    next.winner = c;
    next.mars = pos.off[other(c)] === 0;
  }
  return next;
}

/** Pip count: steps left to bear everything off. */
export function pips(points: number[], c: Color): number {
  let p = 0;
  for (let i = 0; i < 24; i++) p += countAt(points, c, absOf(c, i)) * (24 - i);
  return p;
}
