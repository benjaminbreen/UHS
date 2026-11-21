/**
 * Oware in its Abapa form: two rows of six pits, four seeds in each, sown anticlockwise.
 * Pits 0–5 are side 0's row, left to right; 6–11 side 1's, right to left as seen from side 0.
 */
export type OwareSide = 0 | 1;
export interface OwareState {
  pits: number[];
  stores: [number, number];
  turn: OwareSide;
  winner?: OwareSide | "draw";
  plies: number;
}

export const owareStart = (): OwareState => ({ pits: Array(12).fill(4), stores: [0, 0], turn: 0, plies: 0 });

const row = (side: OwareSide) => [0, 1, 2, 3, 4, 5].map((i) => i + side * 6);
const theirs = (side: OwareSide, pit: number) => Math.floor(pit / 6) !== side;
const seedsOn = (pits: number[], side: OwareSide) => row(side).reduce((n, i) => n + pits[i], 0);

/** Sows one pit and takes what the last seed earns; does not check legality. */
export function sow(s: OwareState, pit: number): { state: OwareState; took: number } {
  const pits = [...s.pits];
  let n = pits[pit];
  pits[pit] = 0;
  let at = pit;
  while (n > 0) {
    at = (at + 1) % 12;
    // Twelve or more seeds go round and skip the pit they came from.
    if (at === pit) continue;
    pits[at]++;
    n--;
  }
  const after = [...pits];
  let took = 0;
  for (let i = at; theirs(s.turn, i) && (pits[i] === 2 || pits[i] === 3); i = (i + 11) % 12) {
    took += pits[i];
    pits[i] = 0;
  }
  // A grand slam, taking every seed the other side has, takes nothing.
  const other = (1 - s.turn) as OwareSide;
  const slam = took > 0 && seedsOn(pits, other) === 0;
  const stores: [number, number] = [...s.stores];
  if (!slam) stores[s.turn] += took;
  return { state: { pits: slam ? after : pits, stores, turn: other, plies: s.plies + 1 }, took: slam ? 0 : took };
}

/** The pits the side to move may sow: any with seeds, but if the other side is empty, only one that feeds them. */
export function owareMoves(s: OwareState): number[] {
  if (s.winner !== undefined) return [];
  const live = row(s.turn).filter((i) => s.pits[i] > 0);
  const other = (1 - s.turn) as OwareSide;
  if (seedsOn(s.pits, other) > 0) return live;
  return live.filter((i) => seedsOn(sow(s, i).state.pits, other) > 0);
}

/** Plays a pit and settles the game if it is over. */
export function owarePlay(s: OwareState, pit: number): { state: OwareState; took: number } {
  const r = sow(s, pit);
  const next = r.state;
  const settle = (next.stores[0] > 24 || next.stores[1] > 24) || next.plies >= 300 || owareMoves(next).length === 0;
  if (!settle) return r;
  const stores: [number, number] = [...next.stores];
  // No move left (or the seeds only circle): each side keeps the seeds on its own row.
  if (stores[0] <= 24 && stores[1] <= 24) for (const side of [0, 1] as OwareSide[]) stores[side] += seedsOn(next.pits, side);
  const pits = stores[0] + stores[1] === 48 ? Array(12).fill(0) : next.pits;
  return { state: { ...next, pits, stores, winner: stores[0] === stores[1] ? "draw" : stores[0] > stores[1] ? 0 : 1 }, took: r.took };
}

/** Takes the most seeds now, less the most the other side could take back. */
export function owarePick(s: OwareState): number {
  const moves = owareMoves(s);
  const score = (pit: number) => {
    const r = owarePlay(s, pit);
    const back = owareMoves(r.state).map((q) => sow(r.state, q).took);
    return r.took - 0.8 * Math.max(0, ...back) + s.pits[pit] * 0.01;
  };
  return moves.reduce((best, m) => (score(m) > score(best) ? m : best));
}
