import { cellKey, type SettlementPlan, type Rect } from "./types";
import type { StreetMaterial } from "../../content/settlements/streets";
import type { StreetSurface } from "../../content/settlements/streets/palettes";

export type StreetStroke = {
  a: [number, number]; b: [number, number]; radius: number; material?: StreetMaterial; footway?: StreetMaterial; tier?: string;
  /** Cells of footway beyond each kerb. */
  walk?: number;
  /** Half-width and footway at `b`, where the street narrows along its run. */
  to?: number;
  walkTo?: number;
  /** Footway on the north or west side and on the south or east, where they differ. */
  walks?: [number, number];
  /** At an end (`a`, `b`) where the street runs on as a taper, the cells its
   * footway stops short of that end: the run-on past its last stamped cell. */
  runsOn?: [number, number];
  /** How the carriageway is painted, where the town marks its roads. */
  marks?: import("../../content/settlements/streets/markings").RoadMarkings;
};

/** Where a point sits in a street's own frame, in cells: `along` from the
 * end nearer the origin, `across` from the centreline, positive to the south
 * of a street that runs mostly east-west and to the east of any other. */
export function strokeFrame(s: StreetStroke, x: number, y: number) {
  let dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], ox = s.a[0], oy = s.a[1];
  const len = Math.hypot(dx, dy) || 1;
  dx /= len; dy /= len;
  const xlike = Math.abs(dx) >= Math.abs(dy);
  if (xlike ? dx < 0 : dy < 0) { dx = -dx; dy = -dy; ox = s.b[0]; oy = s.b[1]; }
  return {
    xlike,
    along: (x - ox) * dx + (y - oy) * dy + (xlike ? ox : oy),
    across: xlike ? (y - oy) * dx - (x - ox) * dy : (x - ox) * dy - (y - oy) * dx,
  };
}

/** The streets whose section crosses a cell. `edge`: the cell's ground is its
 * own (a square, a grass verge, a garden) and only the kerb falls on it. */
export type StreetGeometry = { strokes: StreetStroke[]; edge: boolean };

/** Square-ended: a made street stops at a straight edge, half a cell past
 * its last centre, rather than in a round blob. */
export function streetDistance(s: StreetStroke, x: number, y: number) {
  const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], len = Math.hypot(dx, dy) || 1;
  const along = ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / len,
    across = Math.abs((x - s.a[0]) * dy - (y - s.a[1]) * dx) / len;
  const radius = s.to === undefined ? s.radius : s.radius + (s.to - s.radius) * Math.max(0, Math.min(1, along / len));
  return Math.max(across - radius, -along - 0.5, along - len - 0.5);
}

/** A street's half-width and footway where a point lies along it. */
export function strokeSection(s: StreetStroke, x: number, y: number) {
  const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], len2 = dx * dx + dy * dy || 1;
  const u = ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / len2, len = Math.sqrt(len2), along = u * len;
  const t = s.to === undefined ? 0 : Math.max(0, Math.min(1, u));
  const past = (s.runsOn?.[0] && along < s.runsOn[0] - 0.5) || (s.runsOn?.[1] && along > len - s.runsOn[1] + 0.5);
  const walk = past ? 0 : s.walks ? s.walks[strokeFrame(s, x, y).across < 0 ? 0 : 1] : s.walk ?? 2;
  return { radius: s.radius + ((s.to ?? s.radius) - s.radius) * t, walk: walk + ((s.walkTo ?? walk) - walk) * t };
}

export function streetUnionDistance(strokes: StreetStroke[], x: number, y: number) {
  let distance = Infinity, nearest: StreetStroke | undefined;
  for (const stroke of strokes) {
    const d = streetDistance(stroke, x, y);
    if (d < distance) { distance = d; nearest = stroke; }
  }
  let rounded = distance;
  if (!nearest) return rounded;
  // Where two streets meet, the corner between them is a quarter circle. A
  // kerb laid for cars turns a wider one than a kerb laid for carts.
  const r = (nearest.marks?.centre ?? "none") !== "none" ? 1.25 : 0.875;
  const a = r - distance;
  if (a <= 0) return rounded;
  for (const stroke of strokes) {
    if (stroke === nearest) continue;
    const ax = nearest.b[0] - nearest.a[0], ay = nearest.b[1] - nearest.a[1];
    const bx = stroke.b[0] - stroke.a[0], by = stroke.b[1] - stroke.a[1];
    if (Math.abs(ax * by - ay * bx) < 0.01) continue;
    const b = r - streetDistance(stroke, x, y);
    if (b > 0) rounded = Math.min(rounded, r - Math.hypot(a, b));
  }
  return rounded;
}

/** Whose surface a point takes: where carriageways cross, the wider street
 * runs through and the narrower butts into it; elsewhere the nearest. */
export function throughStroke(strokes: StreetStroke[], x: number, y: number) {
  // Beside a street that has not yet ended, the street and not its taper.
  if (strokes.some((s) => s.to !== undefined)) {
    const made = strokes.filter((s) => {
      if (s.to !== undefined) return false;
      const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], len = Math.hypot(dx, dy) || 1;
      const along = ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / len;
      return along >= -0.5 && along <= len + 0.5;
    });
    if (made.length) strokes = made;
  }
  let best = strokes[0], bestD = streetDistance(best, x, y);
  for (const s of strokes.slice(1)) {
    const d = streetDistance(s, x, y);
    const on = d <= 0, bestOn = bestD <= 0;
    if (on && bestOn ? s.radius > best.radius || (s.radius === best.radius && d < bestD) : d < bestD) {
      best = s;
      bestD = d;
    }
  }
  return best;
}

/** Made streets share continuous edges and rounded junctions, in their own stone. */
export function composeStreetGeometry(
  plan: SettlementPlan,
  buildings: Rect[] = [],
  /** Keep each street's own footway width instead of two cells everywhere. */
  sectioned = false,
) {
  const footway = [...plan.pavement ?? []].find(([k, role]) => role === "footway" && plan.streetSurfaces?.get(k));
  const paved = footway && plan.streetSurfaces?.get(footway[0]);
  const marks = plan.lanes?.values().next().value?.marks;
  const strokes = plan.roads.filter((r) => /-(street-\d|avenue-)/.test(r.id) && r.kind !== "bridge")
    .flatMap((r): StreetStroke[] => {
      const made = r.points.filter((p) => {
        const k = cellKey(p.x, p.y), role = plan.pavement?.get(k);
        return plan.surface.get(k) === "paving" && (!role || role === "lane");
      });
      if (made.length < r.points.length / 2) return [];
      const a = r.points[0], b = r.points.at(-1)!, radius = (r.span ?? r.width * 2 + 1) / 2;
      const offset = Number.isInteger(radius) ? 0.5 : 0;
      const materials = new Map<StreetSurface, number>();
      for (const p of made) {
        const material = plan.streetSurfaces?.get(cellKey(p.x, p.y));
        if (material) materials.set(material, (materials.get(material) ?? 0) + 1);
      }
      const material = [...materials].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "slab";
      if (material === "earth") return [];
      // A stub shorter than the street is wide is a junction's leftover, and
      // drew as a bar of the wrong stone across it.
      if (Math.hypot(b.x - a.x, b.y - a.y) < radius) return [];
      // The footway a street already has, counted out from its kerb at the
      // middle of its run; a street laid without one gets two cells.
      const mid = r.points[r.points.length >> 1], sx = a.x === b.x ? 1 : 0, sy = sx ? 0 : 1;
      let walk = 0;
      const walks: [number, number] = [0, 0];
      for (const side of [-1, 1]) {
        let n = 0;
        for (let d = Math.ceil(radius); d < Math.ceil(radius) + 5; d++) {
          const role = plan.pavement?.get(cellKey(mid.x + sx * side * d, mid.y + sy * side * d));
          if (role === "footway" || role === "verge") n++;
          else if (n) break;
        }
        walk = Math.max(walk, n);
        walks[side < 0 ? 0 : 1] = n;
      }
      // Run on to the far side of the cells the road was stamped over, so no
      // island of carriageway is left past the stroke's end.
      const out = Math.max(0, radius - 0.5), length = Math.hypot(b.x - a.x, b.y - a.y),
        ex = ((b.x - a.x) / length) * out, ey = ((b.y - a.y) / length) * out;
      return [{ a: [a.x + 0.5 + (a.x === b.x ? offset : 0) - ex, a.y + 0.5 + (a.y === b.y ? offset : 0) - ey],
        b: [b.x + 0.5 + (a.x === b.x ? offset : 0) + ex, b.y + 0.5 + (a.y === b.y ? offset : 0) + ey], radius,
        material, footway: paved && paved !== "earth" ? paved : material, tier: /-(street-\d|avenue)-/.exec(r.id)?.[1],
        walk: sectioned && walk ? walk : 2, ...(sectioned && walk && { walks }), ...(marks && { marks }) }];
    });
  if (!strokes.length) return;
  // Where the main street leaves town it narrows to the highway's two
  // lanes over a few lengths, its footways running out beside it.
  if (sectioned) {
    const c = plan.site.center, far = plan.site.profile.radius * 0.6;
    for (const s of [...strokes]) {
      if (s.tier !== "street-0") continue;
      // A street already down to two lanes meets the highway as it is, a
      // few cells out past the last cross street's footway.
      const narrow = s.radius <= 3;
      for (const [end, other] of [[s.a, s.b], [s.b, s.a]]) {
        if (Math.hypot(end[0] - c.x, end[1] - c.y) < far) continue;
        const dx = Math.sign(Math.round(end[0] - other[0])), dy = Math.sign(Math.round(end[1] - other[1]));
        if (strokes.some((o) => o !== s && o.tier === s.tier && Math.hypot(o.a[0] - end[0], o.a[1] - end[1]) < s.radius * 2 + 1 ||
          o !== s && o.tier === s.tier && Math.hypot(o.b[0] - end[0], o.b[1] - end[1]) < s.radius * 2 + 1)) continue;
        const off = Number.isInteger(s.radius) ? 0.5 : 0;
        const run = narrow ? 4 : 12;
        // The square end falls on a cell's edge, so no sliver of the last cell is left as grass.
        const snap = (v: number) => Math.round(v - 0.5) + 0.5;
        // Started inside the street: two square ends that only touch leave a
        // gutter's width of kerb line across the road between them.
        const back = Math.max(1.5, s.radius - 0.5);
        strokes.push({ ...s, a: [end[0] - dx * back, end[1] - dy * back], b: [dx ? snap(end[0] + dx * run) : end[0] - off, dy ? snap(end[1] + dy * run) : end[1] - off],
          to: 2.6, walk: 0, walkTo: 0, walks: undefined, runsOn: undefined });
        (s.runsOn ??= [0, 0])[end === s.a ? 0 : 1] = back;
      }
    }
  }
  // A street is surfaced as its kind, not segment by segment: a main road
  // that votes for the square's stone where it passes one would change
  // surface half way along.
  for (const tier of new Set(strokes.map((s) => s.tier))) {
    const same = strokes.filter((s) => s.tier === tier), tally = new Map<StreetMaterial, number>();
    for (const s of same) if (s.material) tally.set(s.material, (tally.get(s.material) ?? 0) + Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]));
    const most = [...tally].sort((a, b) => b[1] - a[1])[0]?.[0];
    for (const s of same) {
      if (s.footway === s.material) s.footway = most;
      s.material = most;
    }
  }
  const index = new Map<string, StreetStroke[]>();
  for (const s of strokes) {
    const pad = s.radius + 3;
    for (let y = Math.floor(Math.min(s.a[1], s.b[1]) - pad); y <= Math.ceil(Math.max(s.a[1], s.b[1]) + pad); y++)
      for (let x = Math.floor(Math.min(s.a[0], s.b[0]) - pad); x <= Math.ceil(Math.max(s.a[0], s.b[0]) + pad); x++) {
        if (streetDistance(s, x + 0.5, y + 0.5) > 3) continue;
        const k = cellKey(x, y), list = index.get(k) ?? [];
        list.push(s); index.set(k, list);
      }
  }
  const geometry = new Map<string, StreetGeometry>();
  for (const [k, list] of index) {
    const role = plan.pavement?.get(k);
    const [x, y] = k.split(",").map(Number);
    if (buildings.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) continue;
    const closest = throughStroke(list, x + 0.5, y + 0.5);
    const d = streetUnionDistance(list, x + 0.5, y + 0.5);
    // A lamp, a tree in its pit and a paved verge stand on the street's own
    // paving: they are drawn with it, corner and all, and stay what they are.
    const fixed = plan.solid.has(k) || role === "verge";
    const own = fixed
      ? plan.surface.get(k) === "paving" && (!role || ["lane", "footway", "verge"].includes(role))
      : !role || ["lane", "footway", "vacant"].includes(role);
    if (!own) {
      if (d > 0 && d <= 0.75) geometry.set(k, { strokes: list, edge: true });
      continue;
    }
    // A narrowing footway is cut on the slant inside its last cells, so a
    // cell it only clips still belongs to the street.
    // Along its sides only: past its end the highway's own ground shows.
    const slack = (o: StreetStroke) => {
      if (o.to === undefined) return 0;
      const dx = o.b[0] - o.a[0], dy = o.b[1] - o.a[1];
      const u = ((x + 0.5 - o.a[0]) * dx + (y + 0.5 - o.a[1]) * dy) / (dx * dx + dy * dy || 1);
      return u >= 0 && u <= 1 ? 0.71 : 0;
    };
    if (d - slack(closest) > strokeSection(closest, x + 0.5, y + 0.5).walk &&
      !list.some((o) => streetDistance(o, x + 0.5, y + 0.5) - slack(o) <= strokeSection(o, x + 0.5, y + 0.5).walk)) continue;
    geometry.set(k, { strokes: list, edge: false });
    if (fixed) continue;
    plan.surface.set(k, "paving");
    plan.streetSurfaces!.set(k, (d <= 0 ? closest.material : closest.footway) ?? "slab");
    plan.reserved.add(k);
    if (d <= 0) {
      plan.pavement!.delete(k);
      plan.traffic.add(k);
      // A narrowing street is painted in its own frame, not the grid's.
      if (closest.to !== undefined) plan.lanes?.delete(k);
    } else {
      plan.pavement!.set(k, "footway");
      plan.lanes?.delete(k);
    }
  }
  plan.streetGeometry = geometry;
}
