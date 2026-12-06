import type { Road } from "./types";
import type { Point } from "../../core/types";
import type { PathStroke } from "../../core/topography";
import { simplifyPath } from "./roads";
/** Simplify four-connected route steps for art only, with less than one cell of
 * deviation. The generated route, reservations and movement rules stay intact. */
export function pathArt(
  roads: readonly Road[],
  shared = false,
  ruts?: false,
  dung?: false,
  /** Motor-age roads are blacktop, painted with this centre line. */
  paved?: PathStroke["paved"],
  /** Traffic keeps left: which lane a stop line is painted across. */
  keepLeft = false,
) {
  if (shared) roads = uniqueRoads(roads);
  const index = new Map<string, PathStroke[]>();
  for (const road of paved && shared ? throughRoads(roads as Road[]) : (roads as Through[])) {
    if (road.kind === "bridge" || road.points.length < 2) continue;
    // A blacktop road is two car lanes wide whatever the track under it was.
    const blacktop = paved && road.width >= 1;
    // A farm road off it is graded gravel, a truck wide.
    const gravel = blacktop && isGravel(road);
    const highway = blacktop && !gravel;
    let selected = simplifyPath(road.points, highway ? 2.0 : 1.1);
    // Round the corners after simplification, leaving the endpoints fixed.
    const rounds = highway ? 3 : 2;
    for (let round = 0; round < rounds && selected.length > 2; round++) {
      const out: Point[] = [selected[0]];
      for (let i = 0; i < selected.length - 1; i++) {
        const a = selected[i],
          b = selected[i + 1];
        if (i > 0) out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
        if (i < selected.length - 2)
          out.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
      }
      out.push(selected[selected.length - 1]);
      selected = out;
    }
    let offset = 0;
    const total = selected.reduce((n, q, i) => n + (i ? Math.hypot(q.x - selected[i - 1].x, q.y - selected[i - 1].y) : 0), 0);
    const first = selected[0], last = selected[selected.length - 1];
    for (let i = 1; i < selected.length; i++) {
      const a = selected[i - 1],
        b = selected[i],
        segLen = Math.hypot(b.x - a.x, b.y - a.y),
        stroke: PathStroke = {
          a: [a.x + 0.5, a.y + 0.5],
          b: [b.x + 0.5, b.y + 0.5],
          // Art half-width only; the route's reserved cells are unchanged. A
          // cart road at the generated width painted a 48px ribbon through a
          // village, roughly twice what the reference art carries.
          radius: gravel
            ? 1.5
            : blacktop
            ? 2.6
            : road.width
              ? road.width * 0.72 + 0.44
              : (shared ? 0.6 : 0.8) * wear(road.loads?.[0]),
          ...(ruts === false && { ruts }),
          ...(dung === false && { dung }),
          ...(blacktop && { paved: gravel ? ("gravel" as const) : paved, offset }),
          // Travelling a→b the right-hand lane is the negative side.
          ...(highway && road.yields?.[0] && offset < 8
            ? { stop: { at: [first.x + 0.5, first.y + 0.5] as const, lane: keepLeft ? (-1 as const) : (1 as const) } }
            : highway && road.yields?.[1] && offset + segLen > total - 8
              ? { stop: { at: [last.x + 0.5, last.y + 0.5] as const, lane: keepLeft ? (1 as const) : (-1 as const) } }
              : {}),
        };
      offset += segLen;
      const count = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2),
        seen = new Set<string>(),
        pad = stroke.stop ? 6 : blacktop ? 4 : road.width + 1;
      for (let j = 0; j <= count; j++) {
        const x = Math.floor(a.x + ((b.x - a.x) * j) / (count || 1)),
          y = Math.floor(a.y + ((b.y - a.y) * j) / (count || 1));
        for (let dy = -pad; dy <= pad; dy++)
          for (let dx = -pad; dx <= pad; dx++) {
            const key = `${x + dx},${y + dy}`;
            if (seen.has(key)) continue;
            seen.add(key);
            const list = index.get(key) ?? [];
            list.push(stroke);
            index.set(key, list);
          }
      }
    }
  }
  return index;
}

type Through = Road & { yields?: [boolean, boolean] };
/** Where three or four highways meet, the two most nearly in line are one
 * road running through; the others end there and give way to it. */
function throughRoads(roads: Road[]): Through[] {
  const key = (p: Point) => `${p.x},${p.y}`;
  const highways = roads.filter((r) => r.width >= 1 && !isGravel(r) && r.points.length >= 2);
  const id = new Map(highways.map((r, i) => [r, i]));
  const nodes = new Map<string, [Road, 0 | 1][]>();
  for (const r of highways)
    for (const e of [0, 1] as const) {
      const k = key(e ? r.points[r.points.length - 1] : r.points[0]);
      nodes.set(k, [...(nodes.get(k) ?? []), [r, e]]);
    }
  const heading = ([r, e]: [Road, 0 | 1]) => {
    const n = r.points.length, from = r.points[e ? n - 1 : 0], to = r.points[e ? Math.max(0, n - 9) : Math.min(n - 1, 8)];
    const l = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    return [(to.x - from.x) / l, (to.y - from.y) / l];
  };
  const yields = new Map<Road, [boolean, boolean]>();
  const link = new Map<string, [Road, 0 | 1]>();
  const slot = ([r, e]: [Road, 0 | 1]) => `${id.get(r)}:${e}`;
  for (const arms of nodes.values()) {
    if (arms.length < 3) continue;
    let pair: [number, number] | undefined, straightest = -0.5;
    for (let i = 0; i < arms.length; i++)
      for (let j = i + 1; j < arms.length; j++) {
        if (arms[i][0] === arms[j][0]) continue;
        const a = heading(arms[i]), b = heading(arms[j]), dot = a[0] * b[0] + a[1] * b[1];
        if (dot < straightest) [straightest, pair] = [dot, [i, j]];
      }
    if (!pair) continue;
    link.set(slot(arms[pair[0]]), arms[pair[1]]);
    link.set(slot(arms[pair[1]]), arms[pair[0]]);
    arms.forEach(([r, e], i) => {
      if (i === pair![0] || i === pair![1]) return;
      const y = yields.get(r) ?? [false, false];
      y[e] = true;
      yields.set(r, y);
    });
  }
  const used = new Set<Road>(), out: Through[] = roads.filter((r) => !id.has(r));
  const chain = (start: Road, from: 0 | 1) => {
    let r = start, e = from;
    const points: Point[] = [], y0 = yields.get(r)?.[e] ?? false;
    for (;;) {
      used.add(r);
      const run = e ? [...r.points].reverse() : r.points;
      points.push(...(points.length ? run.slice(1) : run));
      const far = (1 - e) as 0 | 1, next = link.get(slot([r, far]));
      if (!next || used.has(next[0])) {
        out.push({ ...start, points, yields: [y0, yields.get(r)?.[far] ?? false] });
        return;
      }
      [r, e] = next;
    }
  };
  for (const r of highways)
    for (const e of [0, 1] as const) if (!used.has(r) && !link.has(slot([r, e]))) chain(r, e);
  for (const r of highways) if (!used.has(r)) chain(r, 0);
  return out;
}

const isGravel = (road: Road) => road.kind === "lane" && road.width >= 1 && road.id.includes("-field");

/** A footpath fed by a few households wears a little wider, not a lane's width. */
const wear = (load = 1) => 1 + 0.14 * Math.min(4, load - 1);

/** Union cardinal edges before simplification, stopping at every junction. A
 * shared segment has one owner and the widest road wins, regardless of order. */
export function uniqueRoads(roads: readonly Road[]): Road[] {
  type Edge = { a: Point; b: Point; width: number; load: number; key: string; gravel: boolean };
  const key = (p: Point) => `${p.x},${p.y}`;
  const edges = new Map<string, Edge>();
  for (const road of roads) {
    if (road.kind === "bridge") continue;
    for (let i = 1; i < road.points.length; i++) {
      const [a, b] = [road.points[i - 1], road.points[i]];
      if (key(a) === key(b)) continue;
      const k = [key(a), key(b)].sort().join(":"),
        load = Math.min(road.loads?.[i - 1] ?? 1, road.loads?.[i] ?? 1),
        old = edges.get(k);
      if (!old || old.width < road.width)
        edges.set(k, { a, b, width: road.width, load, key: k, gravel: isGravel(road) });
      else if (old.width === road.width) old.load = Math.max(old.load, load);
    }
  }
  const adjacency = new Map<string, Edge[]>();
  for (const edge of edges.values())
    for (const p of [edge.a, edge.b]) {
      const list = adjacency.get(key(p)) ?? [];
      list.push(edge);
      adjacency.set(key(p), list);
    }
  const seen = new Set<string>(),
    out: Road[] = [];
  const stop = (p: Point, width: number, load: number, first = false) => {
    const list = adjacency.get(key(p))!;
    return list.length !== 2 || list.some((e) => e.width !== width || e.load !== load || e.gravel !== first);
  };
  const walk = (first: Edge, start: Point) => {
    let edge = first,
      p = start;
    const points = [p];
    while (!seen.has(edge.key)) {
      seen.add(edge.key);
      p = key(edge.a) === key(p) ? edge.b : edge.a;
      points.push(p);
      if (stop(p, first.width, first.load, first.gravel)) break;
      const next = adjacency.get(key(p))!.find((e) => !seen.has(e.key));
      if (!next) break;
      edge = next;
    }
    out.push({
      id: `network${first.gravel ? "-field" : ""}-${out.length}`,
      points,
      width: first.width,
      kind: first.gravel ? "lane" : first.width ? "street" : "path",
      cost: 0,
      ...(!first.width && { loads: [first.load] }),
    });
  };
  for (const edge of edges.values()) {
    if (seen.has(edge.key)) continue;
    if (stop(edge.a, edge.width, edge.load, edge.gravel)) walk(edge, edge.a);
    else if (stop(edge.b, edge.width, edge.load, edge.gravel)) walk(edge, edge.b);
  }
  for (const edge of edges.values())
    if (!seen.has(edge.key)) walk(edge, edge.a);
  return out;
}
