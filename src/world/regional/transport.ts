import type {
  GeographicArea,
  GeographicConnection,
} from "../../core/geography";
import type { Point } from "../../core/types";
import type { RegionalContext } from "./context";
import { REGION_CELL } from "./context";
import { toAtlas } from "../geography/coordinates";
import { containsDate } from "../../content/history/dates";
import type { Road, Site } from "../v3/types";
import { siteGate } from "../v3/urban";
import { cellKey } from "../v3/types";
import {
  line,
  directLine,
  crossing,
  planRoad,
  roadCells,
  simplifyPath,
  type Sample,
} from "../v3/roads";

/** Connections own route geometry independently of loaded households. Water links
 * remain proposals until a transport system can actually service them. */
export function regionalTransport(
  context: RegionalContext,
  sitesIn: (x: number, y: number) => Site[],
  sample: Sample,
) {
  const shared = !!context.settingAt(0, 0).roadRevision;
  const cache = new Map<
    string,
    { record: GeographicConnection; roads: Road[] }
  >();
  const authored = context.profiles
    .flatMap((p) => p.connections ?? [])
    .filter((c) =>
      containsDate(c.dates, { year: context.settingAt(0, 0).year }),
    );
  // A playable map is one square of the atlas, and the land past its border
  // is another map's to build. Its roads run to each border's own crossing
  // point, which the map on the far side shares, so a road that leaves one
  // map arrives in the next; they do not run on to settlements this map
  // only imagines beyond its edge.
  const map = context.settingAt(0, 0).playableMap;
  const half = (map?.size ?? 0) / 2;
  const point = (id: string) => {
    const p = context.activePlaces.find((p) => p.id === id);
    return p && context.local(p);
  };
  const bounds = (points: Point[]): GeographicArea => ({
    x: Math.min(...points.map((p) => p.x)) - 40,
    y: Math.min(...points.map((p) => p.y)) - 40,
    w:
      Math.max(...points.map((p) => p.x)) -
      Math.min(...points.map((p) => p.x)) +
      80,
    h:
      Math.max(...points.map((p) => p.y)) -
      Math.min(...points.map((p) => p.y)) +
      80,
  });
  const intersects = (a: GeographicArea, b: GeographicArea) =>
    a.x <= b.x + b.w &&
    a.x + a.w >= b.x &&
    a.y <= b.y + b.h &&
    a.y + a.h >= b.y;
  function build(
    id: string,
    from: string,
    to: string,
    gateA: Point,
    gateB: Point,
    existing = new Set<string>(),
    crossingCells = new Set<string>(),
    knownBridges: Road[] = [],
    cardinal = false,
    dirs: [Point | undefined, Point | undefined] = [undefined, undefined],
  ) {
    const old = cache.get(id);
    if (old) return old;
    // A road leaves a gate straight on, as the street it continues. The
    // first from a gate runs out long before it bends; a later one leaves
    // that straight short of the bend, so the two meet at a plain T.
    const lead = (gate: Point, dir?: Point): Point | undefined => {
      if (!dir) return;
      const used = existing.has(cellKey(gate.x + dir.x * 3, gate.y + dir.y * 3));
      return (used ? [40, 28, 18, 10] : [64, 48, 36, 18, 10])
        .map((n) => ({ x: gate.x + dir.x * n, y: gate.y + dir.y * n }))
        .find((end) =>
          !(map && (Math.abs(end.x) >= half - 8 || Math.abs(end.y) >= half - 8)) &&
          line(gate, end).every((q) => sample(q.x, q.y).water >= 4));
    };
    const leads = [lead(gateA, dirs[0]), lead(gateB, dirs[1])];
    const a = leads[0] ?? gateA, b = leads[1] ?? gateB;
    const middle = {
      x: Math.round((a.x + b.x) / 2),
      y: Math.round((a.y + b.y) / 2),
    };
    const crossesWater = Array.from({ length: 17 }, (_, i) =>
      sample(
        Math.round(a.x + ((b.x - a.x) * i) / 16),
        Math.round(a.y + ((b.y - a.y) * i) / 16),
      ),
    ).some((f) => f.water < 0);
    const allowed = new Set<string>(crossingCells);
    const level = sample(a.x, a.y).elevation;
    const clear = (points: Point[]) =>
      points.every((p) =>
        [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].every(([dx, dy]) => {
          const f = sample(p.x + dx, p.y + dy);
          return f.water >= 4 && f.elevation === level;
        }),
      );
    // A road that ends at a town gate has to arrive square to the built edge: a
    // proportional line would enter as a diagonal stair across the streets
    // waiting for it on the other side. Only tried on open level ground, where
    // it saves the graph search entirely.
    const elbow = (corner: Point) => [
      ...line(a, corner),
      ...line(corner, b).slice(1),
    ];
    const onBorder = (p: Point) =>
      !!map &&
      (p.x <= -half || p.x >= half - 1 || p.y <= -half || p.y >= half - 1);
    const straight =
      existing.size || crossesWater || onBorder(a) || onBorder(b)
        ? undefined
        : (cardinal
            ? [elbow({ x: b.x, y: a.y }), elbow({ x: a.x, y: b.y })]
            : [(shared ? directLine : line)(a, b)]
          ).find(clear);
    // Pull border endpoints strictly perpendicular 6 cells inward while keeping
    // the along-border coordinate exact, so roads meet the seam square-on and
    // line up cell-for-cell with the adjacent map.
    const inside = (p: Point): Point => {
      if (!map || !onBorder(p)) return p;
      const inset = 6;
      if (p.x <= -half) return { x: -half + inset, y: p.y };
      if (p.x >= half - 1) return { x: half - 1 - inset, y: p.y };
      if (p.y <= -half) return { x: p.x, y: -half + inset };
      return { x: p.x, y: half - 1 - inset };
    };
    const search = (from: Point, to: Point) => {
      const f = inside(from), t = inside(to);
      const road = planRoad(
        id,
        f,
        t,
        sample,
        existing,
        allowed,
        new Set(),
        bounds([f, t]),
        1,
        4,
      );
      return road && { ...road, points: [...line(from, f).slice(0, -1), ...road.points, ...line(t, to).slice(1)] };
    };
    // A search only reaches a bridge that lies on its line, and otherwise
    // floods the near bank until the budget runs out. So a crossing is routed
    // as two land legs to the bridge's ends: a bridge already built first,
    // then one of this road's own.
    const over = (deck: Road): Road | undefined => {
      const ends = [deck.points[0], deck.points[deck.points.length - 1]];
      const d = (p: Point, q: Point) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
      const [near, far] =
        d(a, ends[0]) + d(ends[1], b) <= d(a, ends[1]) + d(ends[0], b)
          ? ends
          : [ends[1], ends[0]];
      const first = search(a, near),
        second = first && search(far, b);
      if (!first || !second) return;
      const deckPoints =
        near === ends[0] ? deck.points : [...deck.points].reverse();
      return {
        ...first,
        points: [
          ...first.points,
          ...deckPoints.slice(1, -1),
          ...second.points,
        ],
        cost: first.cost + deck.cost + second.cost,
      };
    };
    let bridge: Road | undefined;
    let spans: Road[] = [];
    let road: Road | undefined;
    if (straight)
      road = {
        id,
        points: straight,
        width: 1,
        kind: "street",
        cost: straight.length * 2.2,
      };
    else if (crossesWater) {
      const d = (deck: Road) =>
        Math.hypot(deck.points[0].x - middle.x, deck.points[0].y - middle.y);
      for (const deck of [...knownBridges].sort((p, q) => d(p) - d(q))) {
        if (d(deck) > 160) break;
        if ((road = over(deck))) break;
      }
      if (!road) {
        bridge = crossing(`${id}-bridge`, middle, sample, 72);
        if (bridge) {
          roadCells(bridge, (x, y) => allowed.add(cellKey(x, y)));
          road = over(bridge);
          if (!road) bridge = undefined;
        }
      }
      // No bridge, but the water may be a bay the road can walk round.
      road ??= search(a, b);
      // Two rivers, or a river and a stream: a bridge over each stretch of
      // water on the direct line, and land legs between them.
      if (!road) {
        const waters: Point[] = [];
        let wet: Point[] = [];
        for (const p of [...line(a, b), a]) {
          if (p !== a && sample(p.x, p.y).water < 0) wet.push(p);
          else if (wet.length) { waters.push(wet[wet.length >> 1]); wet = []; }
        }
        const decks = waters.map((w, n) => crossing(`${id}-bridge-${n}`, w, sample, 48));
        if (decks.length > 1 && decks.every(Boolean)) {
          for (const deck of decks) roadCells(deck!, (x, y) => allowed.add(cellKey(x, y)));
          const d = (p: Point, q: Point) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
          const points: Point[] = [];
          let at: Point | undefined = a;
          let cost = 0;
          for (const deck of decks) {
            const ends = [deck!.points[0], deck!.points[deck!.points.length - 1]];
            const from: Point = at!;
            const [near, far]: Point[] = d(from, ends[0]) <= d(from, ends[1]) ? ends : [ends[1], ends[0]];
            const leg = search(from, near);
            if (!leg) { at = undefined; break; }
            points.push(...leg.points, ...(near === ends[0] ? deck!.points : [...deck!.points].reverse()).slice(1, -1));
            cost += leg.cost + deck!.cost;
            at = far;
          }
          const last = at && search(at, b);
          if (last) {
            road = { ...last, points: [...points, ...last.points], cost: cost + last.cost };
            spans = decks as Road[];
          }
        }
      }
    } else road = search(a, b);
    if (road && (leads[0] || leads[1]))
      road = { ...road, points: [...line(gateA, a).slice(0, -1), ...road.points, ...line(b, gateB).slice(1)] };
    if (road) {
      // The search can overshoot a lead's end and come back; cut the loop.
      const at = new Map<string, number>(), points: Point[] = [];
      for (const p of road.points) {
        const k = cellKey(p.x, p.y), i = at.get(k);
        if (i !== undefined) for (const q of points.splice(i + 1)) at.delete(cellKey(q.x, q.y));
        else at.set(k, points.push(p) - 1);
      }
      road = { ...road, points: bends(points, existing) };
    }
    const result = {
      record: {
        id,
        from,
        to,
        mode: "road" as const,
        status: road ? ("routed" as const) : ("blocked" as const),
        points: road?.points ?? [gateA, gateB],
      },
      roads: road
        ? [
            ...(spans.length
              ? spans
              : bridge
              ? [bridge]
              : knownBridges.filter((b) => {
                  const cells = new Set<string>();
                  roadCells(b, (x, y) => cells.add(cellKey(x, y)));
                  return road.points.some((p) => cells.has(cellKey(p.x, p.y)));
                })),
            road,
          ]
        : [],
    };
    if (cache.size >= 256) cache.delete(cache.keys().next().value!);
    cache.set(id, result);
    return result;
  }
  /** Endpoints on the two settlements' built edges rather than their centres,
   * so a through route stops at a gate instead of crossing the main square. */
  const ends = (a: Site, b: Site) => {
    const from = a.pack && siteGate(a, a.pack, b.center),
      to = b.pack && siteGate(b, b.pack, a.center);
    return {
      from: from?.point ?? a.center,
      to: to?.point ?? b.center,
      cardinal: !!(from || to),
      dirs: [from && outward(a, from.point), to && outward(b, to.point)] as [Point | undefined, Point | undefined],
    };
  };
  /** The way a gate faces: out from the centre along the nearer axis. */
  const outward = (s: Site, gate: Point): Point | undefined => {
    const dx = gate.x - s.center.x, dy = gate.y - s.center.y;
    if (!dx && !dy) return;
    return Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
  };
  /** Corners of a routed road laid as arcs of this radius, in cells. */
  const BEND = 12;
  /** Replace each corner of a route with an arc, cell for cell, so what is
   * reserved and walked is what is drawn. A corner at another road is a
   * junction and stays; so does one whose arc would leave dry ground. */
  function bends(points: Point[], existing: Set<string>): Point[] {
    const v = simplifyPath(points, 1.5);
    if (v.length < 3) return points;
    const own = new Set(points.map((q) => cellKey(q.x, q.y)));
    const at = v.map((q) => points.indexOf(q));
    const out: Point[] = [];
    let cursor = 0;
    for (let i = 1; i < v.length - 1; i++) {
      const q = v[i], la = Math.hypot(q.x - v[i - 1].x, q.y - v[i - 1].y), lb = Math.hypot(v[i + 1].x - q.x, v[i + 1].y - q.y);
      const ux = (v[i - 1].x - q.x) / la, uy = (v[i - 1].y - q.y) / la, wx = (v[i + 1].x - q.x) / lb, wy = (v[i + 1].y - q.y) / lb;
      const halfAngle = Math.acos(Math.max(-1, Math.min(1, ux * wx + uy * wy))) / 2;
      if (halfAngle > 1.45 || halfAngle < 0.3) continue;
      const t = Math.min(BEND / Math.tan(halfAngle), la / 2, lb / 2);
      if (t < 3) continue;
      let joins = false;
      for (let dy = -2; dy <= 2 && !joins; dy++)
        for (let dx = -2; dx <= 2; dx++) if (existing.has(cellKey(q.x + dx, q.y + dy))) { joins = true; break; }
      if (joins) continue;
      const r = t * Math.tan(halfAngle), bl = Math.hypot(ux + wx, uy + wy);
      const cx = q.x + ((ux + wx) / bl) * (r / Math.sin(halfAngle)), cy = q.y + ((uy + wy) / bl) * (r / Math.sin(halfAngle));
      const nearest = (from: number, to: number, x: number, y: number) => {
        let best = from;
        for (let k = from; k <= to; k++)
          if (Math.hypot(points[k].x - x, points[k].y - y) < Math.hypot(points[best].x - x, points[best].y - y)) best = k;
        return best;
      };
      const ia = nearest(at[i - 1], at[i], q.x + ux * t, q.y + uy * t), ib = nearest(at[i], at[i + 1], q.x + wx * t, q.y + wy * t);
      if (ia < cursor || ib <= ia) continue;
      const a0 = Math.atan2(q.y + uy * t - cy, q.x + ux * t - cx);
      let sweep = Math.atan2(q.y + wy * t - cy, q.x + wx * t - cx) - a0;
      if (sweep > Math.PI) sweep -= 2 * Math.PI;
      if (sweep < -Math.PI) sweep += 2 * Math.PI;
      const n = Math.max(2, Math.ceil((Math.abs(sweep) * r) / 1.5));
      const arc: Point[] = [points[ia]];
      for (let k = 0; k <= n; k++) {
        const next = { x: Math.round(cx + Math.cos(a0 + (sweep * k) / n) * r), y: Math.round(cy + Math.sin(a0 + (sweep * k) / n) * r) };
        arc.push(...line(arc.at(-1)!, next).slice(1));
      }
      arc.push(...line(arc.at(-1)!, points[ib]).slice(1));
      if (!arc.every((c) => own.has(cellKey(c.x, c.y)) || sample(c.x, c.y).water >= 4)) continue;
      out.push(...points.slice(cursor, ia), ...arc.slice(0, -1));
      cursor = ib;
    }
    out.push(...points.slice(cursor));
    return out;
  }
  /** A camp keeps no road to its neighbours: herders cross open grass. */
  const roadless = (s: Site) =>
    s.pack?.setting?.settlement === "camp" ||
    s.profile?.pattern === "encampment" ||
    s.profile?.pattern === "band";
  const within = (s: Site) => !map || (Math.abs(s.center.x) < half && Math.abs(s.center.y) < half);
  const crossings = (cx: number, cy: number): Site[] =>
    (map?.exits ?? []).flatMap((e) => {
      if (!e.seam?.road) return [];
      const t = Math.round(-half + (e.seam.start + (e.seam.end - e.seam.start) * e.seam.roadAt) * (map!.size - 1));
      const side = e.seam.side;
      const center = { x: side === "W" ? -half : side === "E" ? half - 1 : t, y: side === "N" ? -half : side === "S" ? half - 1 : t };
      return [{ id: `border:${e.id}`, cx, cy, center } as Site];
    });
  const neighborCache = new Map<string, Site[]>();
  function neighbors(s: Site) {
    const oldNeighbors = neighborCache.get(s.id);
    if (oldNeighbors) return oldNeighbors;
    if (!within(s)) return [];
    const nearby: Site[] = map ? crossings(s.cx, s.cy) : [];
    for (let y = -1; y <= 1; y++)
      for (let x = -1; x <= 1; x++) nearby.push(...sitesIn(s.cx + x, s.cy + y).filter(within));
    const selected = new Map<number, Site>();
    for (const b of nearby.sort((a, b) => a.id.localeCompare(b.id))) {
      if (s.id === b.id || roadless(b)) continue;
      const dx = b.center.x - s.center.x,
        dy = b.center.y - s.center.y;
      const dir =
        Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 1) : dy > 0 ? 2 : 3;
      const old = selected.get(dir);
      if (
        !old ||
        Math.hypot(dx, dy) <
          Math.hypot(old.center.x - s.center.x, old.center.y - s.center.y)
      )
        selected.set(dir, b);
    }
    const candidates = shared
      ? nearby.filter(
          (p) => p.id !== s.id && !roadless(p),
        )
      : [...selected.values()];
    const result = shared
      ? candidates.filter((b) => {
          const distance = Math.hypot(
            b.center.x - s.center.x,
            b.center.y - s.center.y,
          );
          const witnesses = new Map(nearby.map((p) => [p.id, p]));
          if (!map)
            for (let y = -1; y <= 1; y++)
              for (let x = -1; x <= 1; x++)
                for (const p of sitesIn(b.cx + x, b.cy + y))
                  witnesses.set(p.id, p);
          return ![...witnesses.values()].some(
            (p) =>
              p.id !== s.id &&
              p.id !== b.id &&
              !p.id.startsWith("border:") &&
              !roadless(p) &&
              Math.hypot(p.center.x - s.center.x, p.center.y - s.center.y) <
                distance &&
              Math.hypot(p.center.x - b.center.x, p.center.y - b.center.y) <
                distance,
          );
        })
      : candidates;
    if (neighborCache.size >= 256)
      neighborCache.delete(neighborCache.keys().next().value!);
    neighborCache.set(s.id, result);
    return result;
  }
  const batches = new Map<string, Map<string, ReturnType<typeof build>>>();
  function batch(cx: number, cy: number) {
    const key = `${cx},${cy}`,
      old = batches.get(key);
    if (old) return old;
    const edges = new Map<string, [Site, Site]>();
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        for (const a of sitesIn(cx + dx, cy + dy)) {
          if (roadless(a)) continue;
          for (const b of neighbors(a)) {
            const [u, v] = a.id < b.id ? [a, b] : [b, a];
            if (u.cx === cx && u.cy === cy)
              edges.set(`${u.id}:${v.id}`, [u, v]);
          }
        }
    const ordered = [...edges].sort((a, b) => {
      const length = ([u, v]: [Site, Site]) =>
        Math.hypot(u.center.x - v.center.x, u.center.y - v.center.y);
      return length(a[1]) - length(b[1]) || a[0].localeCompare(b[0]);
    });
    const existingBorders = map ? mapBorderState() : undefined;
    const result = new Map<string, ReturnType<typeof build>>(),
      roads = new Set<string>(existingBorders?.roads),
      bridges = new Set<string>(existingBorders?.bridges),
      bridgeRoads = new Map<string, Road>(existingBorders?.bridgeRoads);
    for (const [id, [a, b]] of ordered) {
      const prebuilt = existingBorders?.routes.get(id);
      if (prebuilt) {
        result.set(id, prebuilt);
        continue;
      }
      const e = ends(a, b);
      const route = build(
        id,
        a.id,
        b.id,
        e.from,
        e.to,
        roads,
        bridges,
        [...bridgeRoads.values()],
        e.cardinal,
        e.dirs,
      );
      result.set(id, route);
      for (const road of route.roads)
        if (road.kind === "bridge") bridgeRoads.set(road.id, road);
      for (const road of route.roads)
        roadCells(road, (x, y) => {
          if (road.kind === "bridge") bridges.add(cellKey(x, y));
        });
      for (const road of route.roads)
        for (const p of road.points) roads.add(cellKey(p.x, p.y));
    }
    if (batches.size >= 64) batches.delete(batches.keys().next().value!);
    batches.set(key, result);
    return result;
  }
  // Guarantee every dry border crossing connects into the map's road network
  // (or straight through to another dry border on wilderness maps), so a road
  // crossing a map edge always continues on the adjacent map.
  let borderState:
    | {
        routes: Map<string, ReturnType<typeof build>>;
        roads: Set<string>;
        bridges: Set<string>;
        bridgeRoads: Map<string, Road>;
      }
    | undefined;
  function mapBorderState() {
    if (borderState) return borderState;
    const routes = new Map<string, ReturnType<typeof build>>(),
      roads = new Set<string>(),
      bridges = new Set<string>(),
      bridgeRoads = new Map<string, Road>();
    borderState = { routes, roads, bridges, bridgeRoads };
    if (!map) return borderState;
    const borderSites = crossings(0, 0);
    if (!borderSites.length) return borderState;
    const minC = Math.floor((-half + context.origin.x) / REGION_CELL) - 1,
      maxC = Math.floor((half + context.origin.x) / REGION_CELL) + 1,
      minR = Math.floor((-half + context.origin.y) / REGION_CELL) - 1,
      maxR = Math.floor((half + context.origin.y) / REGION_CELL) + 1;
    const internal: Site[] = [];
    const seen = new Set<string>();
    for (let cy = minR; cy <= maxR; cy++)
      for (let cx = minC; cx <= maxC; cx++)
        for (const s of sitesIn(cx, cy)) {
          if (seen.has(s.id) || !within(s) || roadless(s)) continue;
          seen.add(s.id);
          internal.push(s);
        }
    const pairs: [Site, Site][] = [];
    if (internal.length) {
      for (const b of borderSites) {
        const nearest = [...internal].sort(
          (p, q) =>
            Math.hypot(p.center.x - b.center.x, p.center.y - b.center.y) -
              Math.hypot(q.center.x - b.center.x, q.center.y - b.center.y) ||
            p.id.localeCompare(q.id),
        )[0];
        if (nearest) pairs.push([b, nearest]);
      }
    } else if (borderSites.length >= 2) {
      // Wilderness map with no settlements: connect all dry borders through a
      // spanning chain so entering roads continue cleanly to the other sides.
      for (let i = 1; i < borderSites.length; i++)
        pairs.push([borderSites[0], borderSites[i]]);
    }
    for (const [a, b] of pairs) {
      const [first, second] = a.id < b.id ? [a, b] : [b, a];
      const id = `${first.id}:${second.id}`;
      const e = ends(first, second);
      const route = build(
        id,
        first.id,
        second.id,
        e.from,
        e.to,
        roads,
        bridges,
        [...bridgeRoads.values()],
        e.cardinal,
        e.dirs,
      );
      routes.set(id, route);
      for (const road of route.roads) {
        if (road.kind === "bridge") {
          bridgeRoads.set(road.id, road);
          roadCells(road, (x, y) => bridges.add(cellKey(x, y)));
        }
        for (const p of road.points) roads.add(cellKey(p.x, p.y));
      }
    }
    return borderState;
  }
  function inArea(area: GeographicArea) {
    const result = new Map<string, ReturnType<typeof build>>();
    for (const [id, route] of mapBorderState().routes) {
      if (intersects(area, bounds(route.record.points))) result.set(id, route);
    }
    const minX = Math.floor((area.x + context.origin.x) / REGION_CELL) - 1;
    const minY = Math.floor((area.y + context.origin.y) / REGION_CELL) - 1;
    const maxX =
      Math.floor((area.x + area.w + context.origin.x) / REGION_CELL) + 1;
    const maxY =
      Math.floor((area.y + area.h + context.origin.y) / REGION_CELL) + 1;
    if ((maxX - minX + 1) * (maxY - minY + 1) <= 256)
      for (let cy = minY; cy <= maxY; cy++)
        for (let cx = minX; cx <= maxX; cx++)
          for (const a of sitesIn(cx, cy)) {
            if (roadless(a)) continue;
            for (const b of neighbors(a)) {
              if (!intersects(area, bounds([a.center, b.center]))) continue;
              const [first, second] = a.id < b.id ? [a, b] : [b, a];
              const id = `${first.id}:${second.id}`;
              if (!result.has(id))
                result.set(
                  id,
                  shared
                    ? batch(first.cx, first.cy).get(id)!
                    : (() => {
                        const e = ends(first, second);
                        return build(
                          id,
                          first.id,
                          second.id,
                          e.from,
                          e.to,
                          new Set(),
                          new Set(),
                          [],
                          e.cardinal,
                          e.dirs,
                        );
                      })(),
                );
            }
          }
    for (const c of authored) {
      const a = point(c.from),
        b = point(c.to);
      if (!a || !b) continue;
      const points = [
        a,
        ...(c.via ?? []).map((p) => {
          const q = toAtlas(...p);
          return { x: q.x - context.origin.x, y: q.y - context.origin.y };
        }),
        b,
      ];
      if (!intersects(area, bounds(points))) continue;
      if (c.mode !== "road") {
        result.set(c.id, {
          record: {
            id: c.id,
            from: c.from,
            to: c.to,
            mode: c.mode,
            status: "proposed",
            points,
          },
          roads: [],
        });
        continue;
      }
      // Long authored corridors are resolved in bounded sections with shared endpoints.
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1],
          b = points[i],
          count = Math.max(
            1,
            Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 256),
          );
        for (let j = 0; j < count; j++) {
          const at = (t: number) => ({
            x: Math.round(a.x + ((b.x - a.x) * t) / count),
            y: Math.round(a.y + ((b.y - a.y) * t) / count),
          });
          const u = at(j),
            v = at(j + 1);
          if (intersects(area, bounds([u, v]))) {
            const id = `${c.id}:${i}:${j}`;
            result.set(id, build(id, c.from, c.to, u, v));
          }
        }
      }
    }
    return [...result.values()];
  }
  return {
    roadsIn: (area: GeographicArea) => inArea(area).flatMap((r) => r.roads),
    connectionsIn: (area: GeographicArea) => inArea(area).map((r) => r.record),
  };
}
