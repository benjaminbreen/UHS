import type { TopographyCell, TopographySample } from "./topography";
import { valueNoise } from "./noise";
import { iceAt } from "./ice";
/** The cell's centre is bare mud on the intertidal shelf at the present tide. */
export const bareShelf = (v: TopographyCell["waterVisual"]) =>
  v?.shelf !== undefined && v.distance < 0 && 1 + v.distance / v.shelf > (v.tide ?? 0);
/** Bilinear reconstruction of the continuous bed at native-pixel centers. */
export function waterDistance(sample: TopographySample, x: number, y: number) {
  // A narrow stream carries the gradient of its distance field: extend the
  // containing cell's value linearly to the pixel. Bilinear interpolation
  // between cell centres collapses to squares when the channel is a cell
  // wide, since every neighbour is a different bank.
  const own = sample(Math.floor(x), Math.floor(y));
  if (own?.waterVisual?.gradient) {
    const [gx, gy] = own.waterVisual.gradient;
    const planar =
      own.waterVisual.distance +
      gx * (x - Math.floor(x) - 0.5) +
      gy * (y - Math.floor(y) - 0.5);
    // Hand over to the neighbours' bilinear field as the pixel nears the
    // cell edge, so two cells' planes never leave a crease between them.
    const ex = Math.abs(x - Math.floor(x) - 0.5) * 2,
      ey = Math.abs(y - Math.floor(y) - 0.5) * 2;
    const edge = Math.max(ex, ey);
    const w = edge < 0.6 ? 1 : 1 - (edge - 0.6) / 0.4;
    return planar * w + bilinearWaterDistance(sample, x, y) * (1 - w);
  }
  return bilinearWaterDistance(sample, x, y);
}
function bilinearWaterDistance(sample: TopographySample, x: number, y: number) {
  const ix = Math.floor(x - 0.5),
    iy = Math.floor(y - 0.5);
  const fx = x - 0.5 - ix,
    fy = y - 0.5 - iy;
  const d = (a: number, b: number) => {
    const c = sample(a, b);
    // A canal draws its own lips and gives its neighbours no shoreline,
    // except at its mouth, where the stream's water comes up to meet it.
    if (c?.surface === "water" && c.waterVisual?.kind === "canal") {
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const n = sample(a + dx, b + dy);
        if (n?.surface === "water" && !n.bridge && n.waterVisual?.kind !== "canal") return -1.2;
      }
      return 4;
    }
    return (
      c?.waterVisual?.distance ??
      (c?.surface === "water" || c?.bridge
        ? c.waterDepth === "deep"
          ? -4
          : -1
        : 1)
    );
  };
  return (
    (d(ix, iy) * (1 - fx) + d(ix + 1, iy) * fx) * (1 - fy) +
    (d(ix, iy + 1) * (1 - fx) + d(ix + 1, iy + 1) * fx) * fy
  );
}
/** Cells of laid apron behind a quay wall, measured square to the wall. */
export const QUAY_APRON = 3.75;
/** The same behind a walled river: the walk a town keeps along it. */
export const RIVER_WALK = 2.5;
/** How far a working port's street along its quay reaches from the water. */
export const QUAY_STREET = 7.5;
/** Rows of wall face showing below a quay's rim. */
export const QUAY_DROP = 14;
/** Water before a quay, dredged for berths: six cells deeper at the wall
 * than a beach would be, easing to the natural bed eight cells out. Nothing
 * on the quay itself or on the wall face below its southern rim. */
export function quayWater(sample: TopographySample, x: number, y: number) {
  const d = waterDistance(sample, x, y);
  if (d >= 0 || waterDistance(sample, x, y - QUAY_DROP / 16) >= 0) return;
  if (sample(Math.floor(x), Math.floor(y))?.waterVisual?.embanked) return d;
  return d - 6 * Math.max(0, 1 + d / 8);
}
export function coastDistance(
  distance: number,
  x: number,
  y: number,
  settings?: { coastScallop?: number; coastScale?: number },
) {
  const amplitude = settings?.coastScallop ?? 1.4,
    scale = Math.max(4, settings?.coastScale ?? 18);
  const scallop =
    (valueNoise(x, y, scale, 912) - 0.5) * 1.4 +
    (valueNoise(x, y, scale * 0.37, 913) - 0.5) * 0.6;
  const fade = Math.max(0, Math.min(1, (12 - Math.abs(distance)) / 6));
  return distance + amplitude * scallop * fade;
}

function waterOnTier(sample: TopographySample, x: number, y: number, tier: number) {
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const n = sample(x + dx, y + dy);
      if (n?.surface === "water" && !n.bridge && n.height === tier) return true;
    }
  return false;
}
export function shoreDistance(
  sample: TopographySample,
  x: number,
  y: number,
  ox = 0,
  oy = 0,
) {
  const cx = Math.floor(x),
    cy = Math.floor(y);
  const c = sample(cx, cy);
  const d = waterDistance(sample, x, y);
  // Ground above the water keeps its bank; water on the same terrace reaches
  // into the cell, or the stream's edge is the cell grid.
  if (c && c.height > 0 && c.surface !== "water" && !waterOnTier(sample, cx, cy, c.height))
    return Math.max(0.08, d);
  return d + (valueNoise((x + ox) * 16, (y + oy) * 16, 7, 319) - 0.5) * 0.14;
}
export function waterContactDistance(
  sample: TopographySample,
  x: number,
  y: number,
  ox = 0,
  oy = 0,
  polish?: { enabled: boolean; coastScallop?: number; coastScale?: number },
) {
  let d = shoreDistance(sample, x, y, ox, oy);
  if (sample(Math.floor(x), Math.floor(y))?.waterVisual?.kind === "sea")
    d = coastDistance(d, x + ox, y + oy, polish);
  if (polish?.enabled)
    d +=
      (valueNoise((x + ox) * 16 - 0.5, (y + oy) * 16 - 0.5, 9, 482) - 0.5) *
      0.24;
  return d;
}
/** The shoreline ice is measured from: the raster, the living-water mask and
 * the engine must all read this one, or the sheet tears along cell edges. */
export const iceDistance = (sample: TopographySample, x: number, y: number, ox = 0, oy = 0) =>
  // The ground raster's shoreline and the living water's differ by the coast's
  // scallop. Ice covers whatever either would draw as water.
  Math.min(shoreDistance(sample, x, y, ox, oy), waterContactDistance(sample, x, y, ox, oy, { enabled: true }));
export const MAX_WADING_DEPTH = 0.85;
/** `under` reads the water beneath the ice, for whoever goes through it. */
export function waterDepthAt(sample: TopographySample, x: number, y: number, under = false) {
  const c = sample(Math.floor(x), Math.floor(y));
  // Nobody wades off a quay: it is dry stone to the wall and deep beyond it.
  if (c?.waterVisual?.quay && !c.bridge && !c.ramp) return waterDistance(sample, x, y) >= 0 ? 0 : Infinity;
  if (
    !c ||
    c.bridge ||
    c.ramp ||
    c.feature === "paving" ||
    c.surface === "soil"
  )
    return 0;
  // Legacy terrain keeps its original collision contract.
  if (!c.waterVisual) return c.surface === "water" ? Infinity : 0;
  if (!under && c.waterVisual.ice === "solid" && iceAt(sample, Math.floor(x), Math.floor(y)) !== undefined) return 0;
  if (c.waterVisual.kind === "canal") return c.dryChannel ? 0 : Infinity;
  if (bareShelf(c.waterVisual)) return 0.3;
  if (c.waterVisual.distance > 3) return 0;
  const d = Math.max(
    0,
    -waterContactDistance(sample, x, y, 0, 0, { enabled: true }),
  );
  return d <= 2 ? d * 0.35 : 0.7 + (d - 2) * 0.8;
}
export const wadingCost = (depth: number) =>
  1 + Math.min(MAX_WADING_DEPTH, depth) * 1.8;
