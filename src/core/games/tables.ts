/**
 * Tables as backgammon is played now: fifteen men a side, two dice, doubles played four times.
 * Positions are counted from each side's own end: 1–24 on the board, 25 on the bar, 0 borne off.
 * Side 0's point p is board index p - 1; side 1's is index 24 - p.
 */
export type TablesSide = 0 | 1;
export interface TablesState {
  /** Men on each board index: positive side 0's, negative side 1's. */
  points: number[];
  bar: [number, number];
  off: [number, number];
  turn: TablesSide;
  /** Dice still to play this turn. */
  dice: number[];
  winner?: TablesSide;
}
export interface TablesMove {
  from: number;
  to: number;
  die: number;
  hit: boolean;
}

export const BAR = 25;
export const MEN = 15;
export const indexOf = (side: TablesSide, pos: number) => (side === 0 ? pos - 1 : 24 - pos);

export function tablesStart(): TablesState {
  const points = Array(24).fill(0);
  for (const [pos, n] of [[24, 2], [13, 5], [8, 3], [6, 5]]) {
    points[indexOf(0, pos)] = n;
    points[indexOf(1, pos)] = -n;
  }
  return { points, bar: [0, 0], off: [0, 0], turn: 0, dice: [] };
}

export const diceFor = ([a, b]: [number, number]) => (a === b ? [a, a, a, a] : [a, b]);

const mine = (s: TablesState, side: TablesSide, pos: number) => {
  const n = s.points[indexOf(side, pos)];
  return side === 0 ? Math.max(0, n) : Math.max(0, -n);
};
const against = (s: TablesState, side: TablesSide, pos: number) => mine(s, (1 - side) as TablesSide, 25 - pos);

/** Single steps with any one die, ignoring the rule that as many dice as possible must be used. */
function steps(s: TablesState): TablesMove[] {
  const side = s.turn;
  const out: TablesMove[] = [];
  const home = s.bar[side] === 0 && Array.from({ length: 18 }, (_, i) => i + 7).every((p) => mine(s, side, p) === 0);
  const highest = home ? Math.max(0, ...[1, 2, 3, 4, 5, 6].filter((p) => mine(s, side, p) > 0)) : 0;
  for (const die of new Set(s.dice)) {
    const froms = s.bar[side] ? [BAR] : Array.from({ length: 24 }, (_, i) => i + 1).filter((p) => mine(s, side, p) > 0);
    for (const from of froms) {
      const to = from - die;
      if (to <= 0) {
        if (home && (to === 0 || from === highest)) out.push({ from, to: 0, die, hit: false });
        continue;
      }
      const them = against(s, side, to);
      if (them < 2) out.push({ from, to, die, hit: them === 1 });
    }
  }
  return out;
}

export function tablesApply(s: TablesState, m: TablesMove): TablesState {
  const side = s.turn, sign = side === 0 ? 1 : -1;
  const points = [...s.points];
  const bar: [number, number] = [...s.bar];
  const off: [number, number] = [...s.off];
  if (m.from === BAR) bar[side]--;
  else points[indexOf(side, m.from)] -= sign;
  if (m.to === 0) off[side]++;
  else {
    const i = indexOf(side, m.to);
    if (m.hit) {
      points[i] = 0;
      bar[1 - side]++;
    }
    points[i] += sign;
  }
  const dice = [...s.dice];
  dice.splice(dice.indexOf(m.die), 1);
  return { points, bar, off, turn: side, dice, winner: off[side] === MEN ? side : undefined };
}

/** Every way to play the dice through, each as far as the dice allow. */
export function tablesSequences(s: TablesState): TablesMove[][] {
  const all: TablesMove[][] = [];
  const walk = (at: TablesState, path: TablesMove[]) => {
    const next = at.winner === undefined ? steps(at) : [];
    if (!next.length) return void all.push(path);
    for (const m of next) walk(tablesApply(at, m), [...path, m]);
  };
  walk(s, []);
  const most = Math.max(...all.map((p) => p.length));
  let best = all.filter((p) => p.length === most);
  // Only one die playable: the higher, if it can be.
  if (most === 1 && s.dice.length === 2) {
    const high = Math.max(...best.map((p) => p[0].die));
    best = best.filter((p) => p[0].die === high);
  }
  return best;
}

const same = (a: TablesMove, b: TablesMove) => a.from === b.from && a.to === b.to && a.die === b.die;

/** The moves that can start a full play of the dice left. */
export function tablesMoves(s: TablesState): TablesMove[] {
  return tablesSequences(s)
    .filter((p) => p.length)
    .map((p) => p[0])
    .filter((m, i, list) => list.findIndex((o) => same(o, m)) === i);
}

/** Hands the dice over once nothing more can be played. */
export function tablesEnd(s: TablesState): TablesState {
  return s.winner !== undefined || tablesMoves(s).length ? s : { ...s, turn: (1 - s.turn) as TablesSide, dice: [] };
}

export function pips(s: TablesState, side: TablesSide) {
  let n = s.bar[side] * BAR;
  for (let p = 1; p <= 24; p++) n += mine(s, side, p) * p;
  return n;
}

/** A plain opponent: race ahead, hit, make points, and leave few men alone within reach. */
export function tablesPick(s: TablesState): TablesMove[] {
  const side = s.turn, other = (1 - side) as TablesSide;
  const score = (t: TablesState) => {
    let blots = 0, made = 0;
    for (let p = 1; p <= 24; p++) {
      const n = mine(t, side, p);
      if (n >= 2) made += p <= 6 ? 2 : 1;
      if (n === 1 && [...Array(12)].some((_, d) => p + d + 1 <= 24 && against(t, side, p + d + 1) > 0)) blots++;
    }
    return pips(t, other) * 1.5 - pips(t, side) + made * 3 - blots * 6 + t.off[side] * 2;
  };
  const plays = tablesSequences(s);
  let best = plays[0], top = -Infinity;
  for (const p of plays) {
    const v = score(p.reduce(tablesApply, s));
    if (v > top) [best, top] = [p, v];
  }
  return best;
}
