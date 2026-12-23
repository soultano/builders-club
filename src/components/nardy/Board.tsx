"use client";

import type { CSSProperties } from "react";
import { absOf, countAt, pathOf, type Color, type Pos } from "@/modules/nardy/engine";

export const W = 412;
export const H = 400;
const FR = 6;
const TR = 24;
const CW = 28;
const BAR = 16;
export const R = 13;
const LEFT = FR + TR;
const ROW_TOP = FR + 4;
const ROW_BOTTOM = H - FR - 4;
const SPAN = 172;
const TRI = 150;

const colOf = (i: number) => (i < 12 ? 11 - i : i - 12);
const colX = (col: number) => LEFT + col * CW + (col >= 6 ? BAR : 0) + CW / 2;

export type XY = { x: number; y: number };

/** Centre of the k-th checker (0 = bottom of the stack) on absolute point `abs` for viewer `v`. */
export function checkerXY(v: Color, abs: number, k: number, n: number): XY {
  const i = pathOf(v, abs);
  const x = colX(colOf(i));
  const sp = n <= 6 ? 2 * R : Math.min(2 * R, (SPAN - 2 * R) / (n - 1));
  return i >= 12 ? { x, y: ROW_TOP + R + k * sp } : { x, y: ROW_BOTTOM - R - k * sp };
}

/** Off tray slot: viewer's own tray is top-right (next to their home), opponent's bottom-left. */
export function offXY(v: Color, color: Color, k: number): XY {
  return color === v ? { x: W - FR - TR / 2, y: ROW_TOP + 5 + k * 10 } : { x: FR + TR / 2, y: ROW_BOTTOM - 5 - k * 10 };
}

export type Flying = { key: number; color: Color; from: XY; to: XY } | null;

function Checker({ x, y, color, ring, dim }: { x: number; y: number; color: Color; ring?: boolean; dim?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} opacity={dim ? 0.35 : 1}>
      <circle r={R} className={color === 0 ? "ck-w" : "ck-b"} />
      <circle r={R - 4.5} className={color === 0 ? "ck-w-in" : "ck-b-in"} />
      {ring && <circle r={R + 1.5} className="ck-ring" />}
    </g>
  );
}

export function Board(props: {
  pos: Pos;
  viewer: Color;
  selectable: Set<number>;
  selected: number | null;
  targets: Set<number>;
  offTarget: boolean;
  hiddenTop: number | null;
  flying: Flying;
  lastTo: Set<number>;
  onPoint: (abs: number) => void;
  onOff: () => void;
}) {
  const { pos, viewer: v } = props;
  const tris = [];
  for (let i = 0; i < 24; i++) {
    const col = colOf(i);
    const x0 = colX(col) - CW / 2;
    const top = i >= 12;
    const y0 = top ? ROW_TOP : ROW_BOTTOM;
    const y1 = top ? ROW_TOP + TRI : ROW_BOTTOM - TRI;
    const abs = absOf(v, i);
    tris.push(
      <polygon
        key={`t${i}`}
        points={`${x0 + 1},${y0} ${x0 + CW - 1},${y0} ${x0 + CW / 2},${y1}`}
        className={(col + (top ? 1 : 0)) % 2 ? "tri-a" : "tri-b"}
      />,
    );
    if (props.lastTo.has(abs)) {
      tris.push(<polygon key={`l${i}`} points={`${x0 + 1},${y0} ${x0 + CW - 1},${y0} ${x0 + CW / 2},${y1}`} className="tri-last" />);
    }
  }

  const checkers = [];
  const marks = [];
  for (let a = 0; a < 24; a++) {
    const c: Color | null = pos.points[a] > 0 ? 0 : pos.points[a] < 0 ? 1 : null;
    const n = c === null ? 0 : countAt(pos.points, c, a);
    const shown = props.hiddenTop === a ? n - 1 : n;
    for (let k = 0; k < shown; k++) {
      const p = checkerXY(v, a, k, n);
      const isTop = k === shown - 1;
      checkers.push(
        <Checker key={`c${a}-${k}`} x={p.x} y={p.y} color={c!} ring={isTop && (props.selected === a || props.selectable.has(a))} />,
      );
    }
    if (n > 6 && shown > 0) {
      const p = checkerXY(v, a, shown - 1, n);
      checkers.push(
        <text key={`n${a}`} x={p.x} y={p.y + 4} className={c === 0 ? "ck-num-w" : "ck-num-b"}>
          {n}
        </text>,
      );
    }
    if (props.targets.has(a)) {
      const p = checkerXY(v, a, n, n + 1);
      marks.push(<circle key={`m${a}`} cx={p.x} cy={p.y} r={R - 1} className="target" />);
    }
  }

  const offs = [];
  for (const c of [0, 1] as Color[]) {
    for (let k = 0; k < pos.off[c]; k++) {
      const p = offXY(v, c, k);
      offs.push(<rect key={`o${c}-${k}`} x={p.x - 9} y={p.y - 4} width={18} height={8} rx={2} className={c === 0 ? "ck-w" : "ck-b"} />);
    }
  }

  const fly = props.flying;
  const flyStyle = fly
    ? ({ "--fx": `${fly.from.x}px`, "--fy": `${fly.from.y}px`, "--tx": `${fly.to.x}px`, "--ty": `${fly.to.y}px` } as CSSProperties)
    : undefined;

  const hits = [];
  for (let i = 0; i < 24; i++) {
    const col = colOf(i);
    const top = i >= 12;
    hits.push(
      <rect
        key={`h${i}`}
        x={colX(col) - CW / 2}
        y={top ? ROW_TOP : ROW_BOTTOM - SPAN - 4}
        width={CW}
        height={SPAN + 4}
        fill="transparent"
        onClick={() => props.onPoint(absOf(v, i))}
      />,
    );
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="board" role="img" aria-label="board">
      <rect x={0} y={0} width={W} height={H} rx={14} className="frame" />
      <rect x={LEFT} y={FR} width={CW * 6} height={H - 2 * FR} rx={4} className="felt" />
      <rect x={LEFT + CW * 6 + BAR} y={FR} width={CW * 6} height={H - 2 * FR} rx={4} className="felt" />
      <rect x={LEFT + CW * 6} y={FR} width={BAR} height={H - 2 * FR} className="bar" />
      <rect x={FR} y={FR} width={TR - 2} height={H - 2 * FR} rx={4} className="tray" />
      <rect x={W - FR - TR + 2} y={FR} width={TR - 2} height={H - 2 * FR} rx={4} className={props.offTarget ? "tray tray-on" : "tray"} />
      {tris}
      {offs}
      {checkers}
      {marks}
      {fly && (
        <g key={fly.key} className="flying" style={flyStyle}>
          <circle r={R} className={fly.color === 0 ? "ck-w" : "ck-b"} />
          <circle r={R - 4.5} className={fly.color === 0 ? "ck-w-in" : "ck-b-in"} />
        </g>
      )}
      {hits}
      <rect
        x={W - FR - TR}
        y={FR}
        width={TR + FR}
        height={H / 2}
        fill="transparent"
        onClick={props.onOff}
      />
    </svg>
  );
}

export function Dice({ dice, used, rolling }: { dice: [number, number] | null; used: number[]; rolling: number }) {
  if (!dice) return <div className="dice" />;
  const list = dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : [dice[0], dice[1]];
  const usedLeft = [...used];
  const flags = list.map((d) => {
    const k = usedLeft.indexOf(d);
    if (k >= 0) {
      usedLeft.splice(k, 1);
      return true;
    }
    return false;
  });
  return (
    <div className="dice" key={rolling}>
      {list.map((d, i) => (
        <Die key={i} n={d} used={flags[i]} small={list.length === 4} />
      ))}
    </div>
  );
}

const PIPS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

function Die({ n, used, small }: { n: number; used: boolean; small: boolean }) {
  return (
    <svg viewBox="0 0 30 30" className={`die${used ? " die-used" : ""}${small ? " die-sm" : ""}`}>
      <rect x={1} y={1} width={28} height={28} rx={7} className="die-face" />
      {PIPS[n].map(([cx, cy], i) => (
        <circle key={i} cx={7.5 + cx * 7.5} cy={7.5 + cy * 7.5} r={2.6} className="die-pip" />
      ))}
    </svg>
  );
}
