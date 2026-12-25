import { describe, expect, it } from "vitest";
import { absOf, applyTurn, legalTurns, newGame, violatesPrime, type NardyState } from "@/modules/nardy/engine";
import { chooseTurn, nextNoise, TARGET_WIN } from "@/modules/nardy/bot";

const empty = (): NardyState => ({
  points: new Array(24).fill(0),
  off: [0, 0],
  turn: 0,
  dice: [1, 2],
  turns: [3, 3],
  winner: null,
  mars: false,
});

describe("long nardy engine", () => {
  it("start position", () => {
    const s = newGame(0, [3, 5]);
    expect(s.points[0]).toBe(15);
    expect(s.points[12]).toBe(-15);
  });

  it("only one checker leaves the head on a normal roll", () => {
    const s = newGame(0, [3, 5]);
    const t = legalTurns(s);
    // one checker moves 3 then 5 (or 5 then 3) to path 8
    expect(t.length).toBeGreaterThan(0);
    for (const q of t) {
      expect(q.filter((x) => x.from === 0).length).toBe(1);
      expect(q.length).toBe(2);
    }
  });

  it("first-turn 6-6 lets two checkers leave the head", () => {
    const s = newGame(0, [6, 6]);
    const t = legalTurns(s);
    // 6+6 lands on black's head (closed), so two checkers go to 6 each
    expect(t.every((q) => q.length === 2 && q.every((x) => x.from === 0))).toBe(true);
  });

  it("non-first 6-6 allows only one head checker", () => {
    const s = newGame(0, [6, 6]);
    s.turns = [1, 1];
    const t = legalTurns(s);
    for (const q of t) expect(q.filter((x) => x.from === 0).length).toBeLessThanOrEqual(1);
  });

  it("cannot land on an opponent point", () => {
    const s = empty();
    s.points[absOf(0, 5)] = 1;
    s.points[absOf(0, 6)] = -1;
    s.points[absOf(0, 7)] = -1;
    s.dice = [1, 2];
    s.points[absOf(1, 0)] -= 13;
    s.points[absOf(0, 0)] = 14;
    s.turns = [2, 2];
    const t = legalTurns(s);
    expect(t.some((q) => q[0].from === 5)).toBe(false);
  });

  it("must play the larger die when only one can be played", () => {
    const s = empty();
    // single white checker at path 20, all home; dice 6 and 1 with 1 blocked
    s.points[absOf(0, 20)] = 1;
    s.off[0] = 14;
    s.points[absOf(0, 21)] = -1;
    s.points[absOf(1, 0)] = -14;
    s.dice = [6, 1];
    const t = legalTurns(s);
    expect(t).toEqual([[{ from: 20, die: 6 }]]);
  });

  it("bear off with a larger die only from the farthest point", () => {
    const s = empty();
    s.points[absOf(0, 22)] = 1;
    s.points[absOf(0, 19)] = 1;
    s.off[0] = 13;
    s.points[absOf(1, 0)] = -15;
    s.dice = [6, 6];
    const t = legalTurns(s);
    // from 19 with 6 -> off (farthest), then 22 with 6 -> off
    expect(t.length).toBeGreaterThan(0);
    expect(t[0][0]).toEqual({ from: 19, die: 6 });
  });

  it("forbids a six-block with no opponent checker ahead", () => {
    const s = empty();
    // white holds black path 1..6, all black checkers on black's head (path 0) -> nobody ahead
    for (let j = 1; j <= 6; j++) s.points[absOf(1, j)] = 1;
    s.points[absOf(1, 0)] = -15;
    expect(violatesPrime(s.points, 0)).toBe(true);
    // one black checker ahead of the block makes it legal
    s.points[absOf(1, 0)] = -14;
    s.points[absOf(1, 10)] = -1;
    expect(violatesPrime(s.points, 0)).toBe(false);
  });

  it("win and mars", () => {
    const s = empty();
    s.points[absOf(0, 23)] = 1;
    s.off[0] = 14;
    s.points[absOf(1, 0)] = -15;
    s.dice = [1, 2];
    const t = legalTurns(s);
    const n = applyTurn(s, t[0]);
    expect(n.winner).toBe(0);
    expect(n.mars).toBe(true);
  });

  it("bots finish a full game legally", () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const roll = (): [number, number] => [1 + Math.floor(rand() * 6), 1 + Math.floor(rand() * 6)];
    let s = newGame(0, roll());
    for (let i = 0; i < 600 && s.winner === null; i++) {
      const steps = i % 2 === 0 ? chooseTurn(s, 2, rand) : chooseTurn(s, (i % 4 === 1 ? 1 : 3), rand, undefined, 0.3);
      s = applyTurn(s, steps);
      s.dice = roll();
      const total = (c: 0 | 1) => s.points.reduce((a, v) => a + (c === 0 ? Math.max(v, 0) : Math.max(-v, 0)), 0) + s.off[c];
      expect(total(0)).toBe(15);
      expect(total(1)).toBe(15);
    }
    expect(s.winner).not.toBeNull();
  });

  it("adaptive fallback strength balances at the target win rate", () => {
    // one human win per (1 - p) / p losses keeps the strength where it started
    const losses = Math.round((1 - TARGET_WIN) / TARGET_WIN);
    let n = 0.4;
    for (let k = 0; k < 5; k++) {
      n = nextNoise(n, true);
      for (let j = 0; j < losses; j++) n = nextNoise(n, false);
    }
    expect(n).toBeCloseTo(0.4, 2);
    expect(nextNoise(0.05, true)).toBe(0);
    expect(nextNoise(0.9, false)).toBe(0.9);
    expect(nextNoise(0.4, true)).toBeLessThan(0.4);
  });
});
