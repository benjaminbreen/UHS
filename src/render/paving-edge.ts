import type { TopographyCell, TopographySample } from "../core/topography";
import { raisedFieldEdge } from "./field-raster";
import { cellHash as hash } from "../core/noise";
import { QUAY_STREET, RIVER_WALK, waterDistance } from "../core/water-field";

export const paved = (n?: TopographyCell) =>
  n?.feature === "paving" || !!n?.bridge;
/** Yard aprons and stepping stones blend directly into turf inside `apronTile`;
 * they never claim the hard street-verge mask or scatter rubble into neighbours. */
const softPaving = (n?: TopographyCell) =>
  n?.pavement === "apron" || n?.pavement === "stepping";
const streetPaved = (n?: TopographyCell) => paved(n) && !softPaving(n);
/** A cell that reads as ground beside paving, so the edge wears rather than
 * stops. Water and a field with a standing boundary keep their own outlines. */
export const wornEdge = (n?: TopographyCell) =>
  !!n &&
  !paved(n) &&
  n.surface !== "water" &&
  // A planted verge or median is kerbed, not worn into.
  n.pavement !== "verge" && n.pavement !== "garden" && n.pavement !== "park" &&
  (n.field ? !raisedFieldEdge(n) : n.feature !== "field");

/** The roadway a footway runs beside, within two cells. */
export function roadwayMaterial(sample: TopographySample, x: number, y: number) {
  for (const r of [1, 2])
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        const n = sample(x + i, y + j);
        if (
          n?.feature === "paving" &&
          (!!n.lane || !n.pavement || n.pavement === "lane")
        )
          return n.streetMaterial ?? "slab";
      }
  return undefined;
}
/** A riverside walk's cells are chosen by their distance from the water, so that
 * line is its inland edge; the cells only step along it. */
export const riverWalk = (c?: TopographyCell) =>
  c?.feature === "paving" && c.pavement === "footway" && !!c.waterVisual?.embanked && !c.streetGeometry;
/** Ground that paving's edge may cross, just past a distance from the water. */
const openPast = (c: TopographyCell | undefined, from: number) =>
  !!c?.waterVisual && c.waterVisual.distance >= from && c.waterVisual.distance < from + 2 && !paved(c) && !c.pier &&
  c.surface !== "water" && !c.field && c.feature !== "field" && !c.plinth && !c.gardenBorder && !c.streetGeometry;
export const besideWalk = (c?: TopographyCell) => openPast(c, RIVER_WALK);
export const AROUND = [[0, -1], [-1, 0], [1, 0], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
/** Ground narrower than this between a walk and a street is paved over. */
const SLIVER = 1.6;
/** How far inside a riverside walk a point lies, in cells, and less than
 * nothing past its edge. Undefined in cells the edge does not reach. */
export function walkMargin(sample: TopographySample, x: number, y: number): number | undefined {
  const cx = Math.floor(x), cy = Math.floor(y), c = sample(cx, cy);
  const open = (i: number, j: number) => besideWalk(sample(i, j)) && !enclosed(sample, i, j);
  if (riverWalk(c) ? !AROUND.some(([i, j]) => open(cx + i, cy + j)) : !open(cx, cy) || !AROUND.some(([i, j]) => riverWalk(sample(cx + i, cy + j)))) return undefined;
  const past = waterDistance(sample, x, y) - RIVER_WALK;
  if (past < -1 || past > SLIVER) return -past;
  let street = 9, sx = 0, sy = 0;
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
    const n = sample(cx + i, cy + j);
    if (!streetPaved(n) || riverWalk(n)) continue;
    const dx = x - Math.max(cx + i, Math.min(cx + i + 1, x)), dy = y - Math.max(cy + j, Math.min(cy + j + 1, y)), d = Math.hypot(dx, dy);
    if (d < street) [street, sx, sy] = [d, dx, dy];
  }
  if (street > 2) return -past;
  // The gap narrows slowly between nearly parallel edges: its rate turns the
  // width left to close into a distance.
  const gx = (waterDistance(sample, x + 0.25, y) - waterDistance(sample, x - 0.25, y)) * 2 + sx / (street || 1),
    gy = (waterDistance(sample, x, y + 0.25) - waterDistance(sample, x, y - 0.25)) * 2 + sy / (street || 1);
  return Math.max(-past, (SLIVER - past - street) / Math.max(0.12, Math.hypot(gx, gy)));
}
/** The same for a cell's own pixels, in native pixels; a walk with no made
 * kerb wanders as worn paving does. */
export function walkMask(sample: TopographySample, x: number, y: number, ox: number, oy: number) {
  if (walkMargin(sample, x + 0.5, y + 0.5) === undefined) return undefined;
  const c = sample(x, y),
    stone = riverWalk(c) ? c! : sample(...(AROUND.map(([i, j]) => [x + i, y + j] as const).find(([i, j]) => riverWalk(sample(i, j)))!))!,
    kerbed = DRESSED_URBAN.has(stone.streetMaterial ?? "");
  return {
    stone,
    kerbed,
    at: (px: number, py: number) =>
      walkMargin(sample, x + (px + 0.5) / 16, y + (py + 0.5) / 16)! * 16 +
      (kerbed ? 0 : (smooth((x + ox) * 16 + px, (y + oy) * 16 + py, 11, 881) - 0.5) * 2.6),
  };
}

/** A port's street along its quay: its edges follow the water too. */
export const quayStreet = (c?: TopographyCell) =>
  c?.pavement === "apron" && c.streetMaterial === "sett" && !!c.waterVisual && c.waterVisual.distance < QUAY_STREET;
/** How far inside such a street a point lies, where its edge crosses open ground. */
export function quayStreetMargin(sample: TopographySample, x: number, y: number) {
  const cx = Math.floor(x), cy = Math.floor(y), c = sample(cx, cy);
  return quayStreet(c) || (openPast(c, QUAY_STREET) && AROUND.some(([i, j]) => quayStreet(sample(cx + i, cy + j))))
    ? QUAY_STREET - waterDistance(sample, x, y) : undefined;
}
/** The cell whose stone lies at a point where such a street meets other paving, if not the point's own. */
export function acrossQuayStreet(sample: TopographySample, x: number, y: number) {
  const cx = Math.floor(x), cy = Math.floor(y), c = sample(cx, cy);
  if (c?.feature !== "paving" || c.lane || c.streetGeometry || !(c.waterVisual && c.waterVisual.distance < QUAY_STREET + 1.5)) return undefined;
  const beyond = (n?: TopographyCell) => streetPaved(n) && !n!.lane && !n!.streetGeometry && !!n!.waterVisual && n!.waterVisual.distance >= QUAY_STREET,
    other = quayStreet(c) ? beyond : beyond(c) ? quayStreet : undefined,
    near = other && AROUND.map(([i, j]) => sample(cx + i, cy + j)).find(other);
  return near && waterDistance(sample, x, y) >= QUAY_STREET === quayStreet(c) ? near : undefined;
}

const DRESSED_URBAN = new Set(["concrete", "baldosa", "calcada", "ashlar", "terracotta", "sett", "brick"]);
/** A made city footway, plaza, or paved verge keeps a crisp stone curb rather
 * than wearing a muddy soil margin into neighbouring grass beds. */
export function dressedUrban(sample: TopographySample, x: number, y: number) {
  const c = sample(x, y);
  if (c?.feature !== "paving" || c.lane) return false;
  if (kerbed(sample, x, y)) return true;
  return (
    (c.pavement === "footway" || c.pavement === "square" || c.pavement === "court" || c.pavement === "verge") &&
    (DRESSED_URBAN.has(c.streetMaterial ?? "") || (!!c.streetGeometry && !c.streetGeometry.edge))
  );
}
/** A raised, kerbed footway belongs beside a made roadway. Beside cobbles or
 * flags it is the same stones carried to the house fronts, with a worn edge. */
export function kerbed(sample: TopographySample, x: number, y: number) {
  const c = sample(x, y);
  if (c?.feature !== "paving" || c.pavement !== "footway") return false;
  const road = roadwayMaterial(sample, x, y);
  return !!road && road !== "cobble" && road !== "slab";
}

/** Direction from a kerbed footway cell to the junction it rounds, where its
 * two neighbours on that side and the corner between them are all carriageway. */
export function kerbCorner(
  sample: TopographySample,
  x: number,
  y: number,
): readonly [number, number] | undefined {
  if (!kerbed(sample, x, y)) return undefined;
  // A square opens like a junction, so the footway's corner turns into it too.
  const road = (dx: number, dy: number) => {
    const n = sample(x + dx, y + dy);
    return !!n?.lane || n?.pavement === "square";
  };
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const)
    if (road(sx, 0) && road(0, sy) && road(sx, sy)) return [sx, sy];
  return undefined;
}

/** A one-cell slot of ground between paving reads as a hole; draw it paved. */
export function enclosed(sample: TopographySample, x: number, y: number) {
  return (
    !sample(x, y)?.pavement &&
    wornEdge(sample(x, y)) &&
    ((streetPaved(sample(x - 1, y)) && streetPaved(sample(x + 1, y))) ||
      (streetPaved(sample(x, y - 1)) && streetPaved(sample(x, y + 1))))
  );
}

// Box-blur half width and threshold. On a straight edge the contour sits
// (T - 0.5) * 2K = 2.5px inside the cell boundary, which is the verge.
const K = 8,
  T = 0.656;
/** Soil reaches this far outside the paving contour, in native pixels. */
export const VERGE = 4.5;

const smooth = (wx: number, wy: number, scale: number, seed: number) => {
  const fx = wx / scale,
    fy = wy / scale,
    ix = Math.floor(fx),
    iy = Math.floor(fy),
    tx = fx - ix,
    ty = fy - iy;
  const a = hash(ix, iy, seed),
    b = hash(ix + 1, iy, seed),
    c = hash(ix, iy + 1, seed),
    d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
};

/** Signed distance, in native pixels, from a pixel of cell (x, y) to the
 * paving margin: positive inside. The margin is the blurred footprint of the
 * paved cells, so outer corners round, inner corners fillet and a staircase
 * of cells reads as a slope. Undefined where no worn ground is near. */
export function pavingMask(
  sample: TopographySample,
  x: number,
  y: number,
  ox: number,
  oy: number,
): ((px: number, py: number) => number) | undefined {
  const solid: boolean[] = [], dock = !!sample(x, y)?.waterVisual?.quay;
  let open = false,
    any = false,
    ground = false;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const n = sample(x + i, y + j);
      // Kerbed footways and platforms keep cut edges; soft aprons stay out of the street mask,
      // but a dock's paving runs straight on into its street.
      const s = (!wornEdge(n) && (dock || !softPaving(n))) || enclosed(sample, x + i, y + j);
      solid.push(s);
      if (!s) open = true;
      ground ||= wornEdge(n);
      if (streetPaved(n) && n?.pavement !== "dais" && !dressedUrban(sample, x + i, y + j))
        any = true;
    }
  if (!open || !any || !ground) return undefined;
  const span = (c: number, i: number) =>
    Math.max(0, Math.min(c + K, 16 * i + 16) - Math.max(c - K, 16 * i));
  return (px, py) => {
    const cx = px + 0.5,
      cy = py + 0.5;
    let cover = 0;
    for (let j = -1; j <= 1; j++) {
      const h = span(cy, j);
      if (!h) continue;
      for (let i = -1; i <= 1; i++)
        if (solid[(j + 1) * 3 + i + 1]) cover += span(cx, i) * h;
    }
    const wx = (x + ox) * 16 + px,
      wy = (y + oy) * 16 + py;
    return (
      (cover / (4 * K * K) - T) * 2 * K +
      (smooth(wx, wy, 11, 881) - 0.5) * 2.6 +
      (hash(wx >> 1, wy >> 1, 882) - 0.5) * 0.8
    );
  };
}
