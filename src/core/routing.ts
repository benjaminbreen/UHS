import type { Point } from "./types";
export type RouteResult = {
  status: "found" | "unreachable" | "budget";
  path: Point[];
  visited: number;
  cost: number;
};
type Entry = { p: Point; g: number; f: number; order: number };
/** Weighted A* with stable heap ordering. Costs must be >= 1; Infinity forbids an edge.
 * V1/v2 retain their original pathfinder for replay compatibility. */
const DIRS_4: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const DIRS_8: readonly (readonly [number, number])[] = [
  ...DIRS_4,
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const cellKey = (x: number, y: number): number | string =>
  x >= -32768 && x < 32768 && y >= -32768 && y < 32768
    ? (x + 32768) * 65536 + (y + 32768)
    : `${x},${y}`;

export function* routeSteps(
  start: Point,
  goal: Point,
  cost: (to: Point, from: Point, prev?: Point) => number,
  options: {
    maxNodes?: number;
    /** Generation can search for any cell in a network; use zero heuristic. */
    isGoal?: (point: Point) => boolean;
    minCost?: number;
    /** Above one trades optimality for a faster, directed search. Used for generation routes. */
    heuristicWeight?: number;
    step?: number;
    /** Generation only; runtime movement retains its existing crossing rules. */
    diagonal?: boolean;
    bounds?: { x: number; y: number; w: number; h: number };
  } = {},
): Generator<void, RouteResult> {
  const step = options.step ?? 1,
    max = options.maxNodes ?? 18000;
  const dirs = options.diagonal ? DIRS_8 : DIRS_4;
  const heap: Entry[] = [],
    scores = new Map<number | string, number>(),
    parents = new Map<number | string, Point>();
  let serial = 0,
    visited = 0;
  const less = (a: Entry, b: Entry) =>
    a.f < b.f || (a.f === b.f && a.order < b.order);
  const push = (e: Entry) => {
    let i = heap.length;
    heap.push(e);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!less(e, heap[p])) break;
      heap[i] = heap[p];
      i = p;
    }
    heap[i] = e;
  };
  const pop = () => {
    const root = heap[0],
      last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      while (i * 2 + 1 < heap.length) {
        let c = i * 2 + 1;
        if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++;
        if (!less(heap[c], last)) break;
        heap[i] = heap[c];
        i = c;
      }
      heap[i] = last;
    }
    return root;
  };
  scores.set(cellKey(start.x, start.y), 0);
  push({ p: start, g: 0, f: 0, order: serial++ });
  const b = options.bounds;
  const hScale = (options.isGoal ? 0 : (options.minCost ?? 1)) * (options.heuristicWeight ?? 1) / step;
  while (heap.length && visited < max) {
    const current = pop(),
      k = cellKey(current.p.x, current.p.y);
    if (current.g !== scores.get(k)) continue;
    visited++;
    if (visited % 8 === 0) yield;
    if (
      options.isGoal
        ? options.isGoal(current.p)
        : current.p.x === goal.x && current.p.y === goal.y
    ) {
      const path: Point[] = [];
      let p = current.p;
      while (p.x !== start.x || p.y !== start.y) {
        path.push(p);
        p = parents.get(cellKey(p.x, p.y))!;
      }
      return {
        status: "found",
        path: path.reverse(),
        visited,
        cost: current.g,
      };
    }
    const prev = parents.get(k);
    for (let di = 0; di < dirs.length; di++) {
      const nx = current.p.x + dirs[di][0] * step;
      const ny = current.p.y + dirs[di][1] * step;
      if (b && (nx < b.x || ny < b.y || nx > b.x + b.w || ny > b.y + b.h))
        continue;
      const nk = cellKey(nx, ny), best = scores.get(nk) ?? Infinity;
      // Even the cheapest legal edge cannot improve this cell.
      if (current.g + 1 >= best) continue;
      const p = { x: nx, y: ny };
      const edge = cost(p, current.p, prev);
      if (!Number.isFinite(edge)) continue;
      if (edge < 1) throw Error("Routing costs must be at least one.");
      const g = current.g + edge;
      if (g >= best) continue;
      scores.set(nk, g);
      parents.set(nk, current.p);
      push({
        p,
        g,
        f:
          g +
          (options.diagonal
            ? Math.hypot(goal.x - nx, goal.y - ny)
            : Math.abs(goal.x - nx) + Math.abs(goal.y - ny)) *
            hScale,
        order: serial++,
      });
    }
  }
  return {
    status: heap.length ? "budget" : "unreachable",
    path: [],
    visited,
    cost: Infinity,
  };
}

export function route(...args: Parameters<typeof routeSteps>): RouteResult {
  return finishSteps(routeSteps(...args));
}

export function finishSteps<T>(steps: Generator<void, T>): T {
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
}
