import type { TerrainReceivers } from "../terrain-contours";
import { quayWater, waterContactDistance, iceDistance } from "../../core/water-field";
import { coastDistance, coastBeachWidth } from "./coast";
import type { ShorePolish } from "./polish";
import { cellHash, valueNoise } from "../../core/noise";
import type { WaterObject } from "./scenery";
import type { TopographySample } from "../../core/topography";
import type { TerrainRegion } from "../terrain-region";
import { pathField, shoreDistance, shoreOnTier } from "../material-edges";
import { ecologyOrder, livingBeachWidth, livingProfile, livingTints } from "./profile";
import { specialWater } from "../water-raster";
import { iceSheet, sheeted } from "../ice-sheet";
import { waterStyle } from "../water-style";
import { TERRAIN_RISE } from "../terrain-projection";
export type LivingMask = {
  width: number;
  height: number;
  pixels: Uint8ClampedArray;
  count: number;
  items: WaterObject[];
  bends: Uint8ClampedArray;
};
export function* rasterLivingWaterSteps(
  sample: TopographySample,
  width: number,
  height: number,
  region?: TerrainRegion,
  polish?: ShorePolish,
  existingRocks: readonly { x: number; y: number }[] = [],
  receivers?: TerrainReceivers,
  stride: 1 | 4 = 1,
): Generator<void, LivingMask> {
  const refined = !!polish?.enabled;
  const W = width * 16,
    H = height * 16 + 96,
    shift = 96;
  const maskWidth = W / stride, maskHeight = H / stride;
  const pixels = { data: new Uint8ClampedArray(maskWidth * maskHeight * 4) };
  let count = 0;
  const murkGrid = new Float32Array((width + 2) * (height + 2));
  const beachGrid = new Float32Array(murkGrid.length);
  const wearGrid = new Float32Array(murkGrid.length);
  for (let ty = -1; ty <= height; ty++)
    for (let tx = -1; tx <= width; tx++) {
      if (stride > 1 && !(tx & 3)) yield;
      const cell = sample(tx, ty), h = cell?.habitat;
      const i = (ty + 1) * (width + 2) + tx + 1;
      murkGrid[i] =
        h?.murk ?? (h?.colorway === "swamp" ? 1 : 0);
      if (cell) {
        beachGrid[i] = livingBeachWidth(sample, tx, ty, region?.x ?? 0, region?.y ?? 0, polish) +
          (refined ? 0.5 * polish!.blend : 0);
        const l = cell.landscape;
        wearGrid[i] = Math.max(
          cell.groundWear ?? 0,
          l && (l.kind === "trample" || l.kind === "trail") ? l.strength * 0.9 : 0,
        );
      }
    }
  // Width and murk vary between tile centres so neither reveals the grid.
  const fieldAt = (grid: Float32Array, fx: number, fy: number) => {
    const gx = Math.max(-0.5, Math.min(width - 0.5, fx - 0.5)),
      gy = Math.max(-0.5, Math.min(height - 0.5, fy - 0.5));
    const ix = Math.floor(gx),
      iy = Math.floor(gy),
      sx = gx - ix,
      sy = gy - iy;
    const at = (x: number, y: number) =>
      grid[(y + 1) * (width + 2) + x + 1] ?? 0;
    return (
      (at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx) * (1 - sy) +
      (at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx) * sy
    );
  };
  for (let ty = 0; ty < height; ty++)
    for (let tx = 0; tx < width; tx++) {
      const cell = sample(tx, ty);
      if (
        !cell?.waterVisual ||
        (cell.bridge && !cell.pier) ||
        cell.trestle ||
        cell.ramp ||
        cell.waterVisual.kind === "canal" ||
        (cell.feature === "paving" && !cell.waterVisual.quay)
      )
        continue;
      yield;
      const visual = cell.waterVisual,
        profile = livingProfile(cell);
      let beach = 0, nearWorn = false;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const gi = (ty + dy + 1) * (width + 2) + tx + dx + 1;
          beach = Math.max(beach, beachGrid[gi]);
          if (wearGrid[gi] > 0.2) nearWorn = true;
          else if (!nearWorn) {
            const n = sample(tx + dx, ty + dy);
            if (n && (n.surface === "soil" || n.pathArt?.length)) nearWorn = true;
          }
        }
      if (
        visual.distance >
          beach * 1.5 +
            1 +
            (visual.kind === "sea" ? (polish?.coastScallop ?? 1.4) : 0) ||
        (!receivers && cell.height > 0 && cell.surface !== "water")
      )
        continue;
      const rowOf = (c: NonNullable<ReturnType<typeof sample>>) => {
        const v = c.waterVisual!, p = livingProfile(c);
        const kind = p.kind === "coast" ? 8 : p.kind === "lake" ? 16 : p.kind === "pond" ? 24 : p.kind === "creek" ? 32 : 0;
        const tint = v.reef ? 3 : livingTints.indexOf(v.tint as (typeof livingTints)[number]);
        if (tint >= 0) return 160 + kind + tint;
        return (
          ecologyOrder.indexOf(v.ecology) +
          kind +
          (v.frozenMargin || v.frost !== undefined ? 40 : 0) +
          (c.habitat?.colorway === "red-earth" ? 80 : 0)
        );
      };
      const row = rowOf(cell);
      const angle =
        profile.kind === "coast"
          ? Math.atan2(
              (sample(tx, ty + 1)?.waterVisual?.distance ?? visual.distance) -
                (sample(tx, ty - 1)?.waterVisual?.distance ?? visual.distance),
              (sample(tx + 1, ty)?.waterVisual?.distance ?? visual.distance) -
                (sample(tx - 1, ty)?.waterVisual?.distance ?? visual.distance),
            )
          : (profile.direction * Math.PI) / 180;
      const special = visual.ice || visual.icebergs || visual.shelf !== undefined || visual.reef ? waterStyle(cell) : undefined;
      const shoreTiers = new Map<number, boolean>();
      const start = Math.floor(stride / 2);
      for (let py = start; py < 16; py += stride)
        for (let px = start; px < 16; px += stride) {
          // A quay's stone and wall face are the raster's, and its line is
          // ruled: no scallop.
          const berth = visual.quay && quayWater(sample, tx + (px + 0.5) / 16, ty + (py + 0.5) / 16);
          if (visual.quay && berth === undefined) continue;
          const contact = berth || waterContactDistance(
            sample,
            tx + (px + 0.5) / 16,
            ty + (py + 0.5) / 16,
            region?.x ?? 0,
            region?.y ?? 0,
            polish,
          );
          // On a tidal shelf the shore is wherever the tide stands now.
          const d = visual.shelf !== undefined ? contact + visual.shelf * (1 - (visual.tide ?? 1)) : contact;
          const localWidth = fieldAt(beachGrid, tx + (px + 0.5) / 16, ty + (py + 0.5) / 16);
          const localBeach =
            visual.kind === "sea"
              ? coastBeachWidth(
                  localWidth,
                  (region?.x ?? 0) + tx + (px + 0.5) / 16,
                  (region?.y ?? 0) + ty + (py + 0.5) / 16,
                  polish,
                )
              : localWidth;
          const sx = tx * 16 + px, sy = ty * 16 + py;
          const tier = receivers
            ? receivers.surfaceTiers[(sy - receivers.y) * receivers.width + sx - receivers.x]
            : cell.height;
          if (tier > 0) {
            if (!shoreTiers.has(tier)) shoreTiers.set(tier, shoreOnTier(sample, tx, ty, tier));
            if (!shoreTiers.get(tier)) continue;
          }
          const receiver = receivers && receivers.tiers[
            (sy - receivers.y) * receivers.width + sx - receivers.x];
          // Water on a terrace (a creek above the valley floor) is drawn at
          // its lifted screen position; its receiver there is the water flag.
          // The curved cliff can move a pixel onto another cell's tier.
          const lift: number = tier * TERRAIN_RISE;
          const liftedReceiver: number | undefined =
            receivers && lift
              ? receivers.tiers[(sy - lift - receivers.y) * receivers.width + sx - receivers.x]
              : receiver;
          const lowGround = receivers
            ? liftedReceiver === tier ||
              (liftedReceiver === -1 && (cell.surface === "water" || cell.pier))
            : true;
          if (d > localBeach || !lowGround) continue;
          // Let trodden yards, paths and worn ground keep their rounded edges
          // instead of slicing them off along 16px cell borders.
          if (d > 0 && !cell.pier && nearWorn) {
            const fx = tx + (px + 0.5) / 16, fy = ty + (py + 0.5) / 16;
            const worn = Math.max(
              pathField(sample, fx, fy, region?.x ?? 0, region?.y ?? 0).coverage,
              fieldAt(wearGrid, fx, fy),
            );
            if (worn > 0.44) continue;
          }
          // Ice, mud, floes, bergs and reef crests are the raster's.
          // A tidal shore's beach is the ground's: the mud and sand above the
          // tide are drawn there, and a bank here would lie across them.
          if (visual.shelf !== undefined && d > 0) continue;
          if (sheeted(visual)) {
            const iced = iceDistance(sample, tx + (px + 0.5) / 16, ty + (py + 0.5) / 16, region?.x ?? 0, region?.y ?? 0);
            if (iced < 0 && iceSheet(visual, iced, (region?.x ?? 0) * 16 + sx, (region?.y ?? 0) * 16 + sy)) continue;
          } else if ((contact < 0 || (visual.shelf !== undefined && contact < 0.5)) && special && specialWater(cell, special, contact, (region?.x ?? 0) * 16 + sx, (region?.y ?? 0) * 16 + sy, 0, true)) continue;
          const y: number = sy - lift + shift;
          if (y < 0 || y >= H) continue;
          const i = stride === 1 ? (y * W + sx) * 4 :
            (Math.floor(y / stride) * maskWidth + Math.floor(sx / stride)) * 4;
          const sea = visual.kind === "sea";
          const level = sea && -d > 4 ? 64 + (-d - 4) * 4 : -d * 16;
          pixels.data[i] =
            d < 0
              ? Math.min(
                  255,
                  128 + (sea ? Math.floor(level) : Math.round(level)),
                )
              : Math.max(
                  1,
                  127 - Math.round((d / Math.max(0.01, localBeach)) * 126),
                );
          // The palette row follows a jittered neighbour, so two ecologies'
          // waters meet on a wandering edge rather than on the cell grid.
          const wx0 = (region?.x ?? 0) * 16 + sx,
            wy0 = (region?.y ?? 0) * 16 + sy;
          const from = sample(
            Math.floor(tx + (px + 0.5 + (valueNoise(wx0, wy0, 9, 775) - 0.5) * 12) / 16),
            Math.floor(ty + (py + 0.5 + (valueNoise(wx0, wy0, 9, 777) - 0.5) * 12) / 16),
          );
          pixels.data[i + 1] =
            (from && from !== cell && from.waterVisual && from.waterVisual.kind !== "canal" && !from.bridge
              ? rowOf(from)
              : row) + 1;
          // Sea pixels ignore flow angle, so blue carries the depth fraction
          // below one byte step; without it wave crests snap between contours.
          if (sea) {
            pixels.data[i + 2] =
              d < 0
                ? Math.floor((level - Math.floor(level)) * 255)
                : Math.round(((angle / (Math.PI * 2) + 1) % 1) * 255);
          } else {
            // Six bits of flow angle plus two of murk: 5.6 degree steps are
            // invisible in the wave direction, and the four murk levels are
            // dithered here so the crossfade breaks up into pixel clumps.
            const wx = (region?.x ?? 0) * 16 + sx,
              wy = (region?.y ?? 0) * 16 + sy;
            const jitter =
              valueNoise(wx, wy, 5, 771) * 0.6 +
              valueNoise(wx, wy, 2, 772) * 0.4;
            const murk = fieldAt(murkGrid, tx + (px + 0.5) / 16, ty + (py + 0.5) / 16);
            const murkLevel = Math.max(
              0,
              Math.min(3, Math.floor(murk * 3 + jitter)),
            );
            const turn = Math.round(((angle / (Math.PI * 2) + 1) % 1) * 63) % 64;
            pixels.data[i + 2] = turn * 4 + murkLevel;
          }
          pixels.data[i + 3] = 255;
          count += stride * stride;
        }
    }
  const items: WaterObject[] = [];
  if (stride > 1) return { width: maskWidth, height: maskHeight, pixels: pixels.data, count, items, bends: new Uint8ClampedArray(0) };
  const ox = (region?.x ?? 0) * 16,
    oy = (region?.y ?? 0) * 16;
  const spacing = refined ? 24 : 64;
  // Include off-screen groups and their rock deflection at chunk boundaries.
  const halo = refined ? 96 : 48;
  const depthAt = (x: number, y: number) => {
    const depth = -shoreDistance(sample, x / 16, y / 16, ox / 16, oy / 16);
    return sample(Math.floor(x / 16), Math.floor(y / 16))?.waterVisual?.kind === "sea"
      ? -coastDistance(-depth, (x + ox) / 16, (y + oy) / 16, polish)
      : depth;
  };
  const shoreAt = (x: number, y: number) => {
    const cell = sample(Math.floor(x / 16), Math.floor(y / 16));
    if (
      !cell?.waterVisual || cell.bridge || cell.trestle || cell.ramp ||
      (!refined && cell.surface !== "water") ||
      (refined && (cell.height > 0 || cell.feature === "paving" || cell.surface === "soil")) ||
      cell.waterVisual.kind === "canal" || cell.waterVisual.quay
    ) return;
    const depth = depthAt(x, y);
    const beach = livingBeachWidth(sample, Math.floor(x / 16), Math.floor(y / 16), ox / 16, oy / 16, polish);
    if (depth < (refined ? -beach * 0.94 : 0.65) || depth > (refined ? 2.5 : 4.5)) return;
    return { cell, depth };
  };
  for (
    let gy = Math.floor((oy - halo) / spacing);
    gy <= Math.floor((oy + height * 16 + halo) / spacing);
    gy++
  )
    for (
      let gx = Math.floor((ox - halo) / spacing);
      gx <= Math.floor((ox + W + halo) / spacing);
      gx++
    ) {
      const seed = Math.floor(cellHash(gx, gy, 351) * 100000);
      const x = Math.round(
          gx * spacing +
          (refined ? 5 : 16) +
          cellHash(gx, gy, 352) * (refined ? spacing - 10 : 32) -
          ox),
        y = Math.round(
          gy * spacing +
          (refined ? 5 : 16) +
          cellHash(gx, gy, 353) * (refined ? spacing - 10 : 32) -
          oy);
      const site = shoreAt(x, y);
      if (!site) continue;
      const { cell, depth } = site;
      const dx = refined ? depthAt(x + 4, y) - depthAt(x - 4, y) : 0,
        dy = refined ? depthAt(x, y + 4) - depthAt(x, y - 4) : 0,
        length = Math.hypot(dx, dy),
        nx = length ? dx / length : 0,
        ny = length ? dy / length : 1;
      // Sample along the waterline so a wide beach keeps the same bare stretches.
      const sx = x + ox - depth * 16 * nx,
        sy = y + oy - depth * 16 * ny;
      const bx = Math.floor(gx / 2), by = Math.floor(gy / 2);
      const rocky = !refined || (
        gx === bx * 2 + Math.floor(cellHash(bx, by, 375) * 2) &&
        gy === by * 2 + Math.floor(cellHash(bx, by, 377) * 2) &&
        valueNoise(sx, sy, 192, 361) * 0.8 + valueNoise(sx, sy, 64, 363) * 0.2 > 0.58
      );
      const profile = livingProfile(cell),
        rock = cell.habitat?.colorway !== "swamp" && rocky && cellHash(gx, gy, 354) < (refined ? 0.75 * polish!.rocks : 0.35);
      if (
        refined &&
        !rock &&
        (profile.bankClimate === "tundra" ||
          valueNoise(sx, sy, 144, 365) < 0.5 ||
          cellHash(gx, gy, 357) >
            polish!.plants *
              (profile.bankClimate === "tropical-woodland" ? 1 : 0.65))
      )
        continue;
      if (
        !refined &&
        !rock &&
        (profile.plants === 0 || profile.bankClimate === "desert")
      )
        continue;
      if (refined && !rock && depth > 0.2 && cellHash(gx, gy, 359) > 0.45)
        continue;
      items.push({
        x: Math.round(x),
        y: Math.round(y - cell.height * TERRAIN_RISE + shift),
        size: rock
          ? (refined ? 6 : 4) + cellHash(gx, gy, 355) * (refined ? 4 : 3)
          : 4,
        seed,
        ecology: profile.bankClimate,
        colorway: cell.habitat?.colorway,
        season: cell.habitat?.season,
        kind: rock
          ? "rock"
          : refined && depth < 0.2
            ? "herb"
            : profile.kind === "coast"
              ? "seaweed"
              : cellHash(gx, gy, 356) < (depth < 0.9 ? 0.75 : 0.2)
                ? "reeds"
                : "lilies",
      });
      if (refined && rock) {
        const o = items.at(-1)!;
        const companions = Math.floor(cellHash(gx, gy, 367) * 4);
        for (let i = 0; i < companions; i++) {
          const along = (i % 2 ? -1 : 1) * (o.size + 5 + i * 4 + cellHash(seed, i, 369) * 8),
            across = (cellHash(seed, i, 371) - 0.5) * 10,
            px = Math.round(x - ny * along + nx * across),
            py = Math.round(y + nx * along + ny * across),
            companion = shoreAt(px, py);
          if (!companion || companion.cell.habitat?.colorway === "swamp") continue;
          items.push({
            ...o,
            x: px,
            y: py - companion.cell.height * TERRAIN_RISE + shift,
            size: 2 + cellHash(seed, i, 373) * 2.5,
            seed: seed + 7 + i * 17,
          });
        }
      }
    }
  if (refined)
    for (const rock of existingRocks) {
      const cell = sample(rock.x, rock.y);
      if (
        cell?.waterVisual &&
        cell.height === 0 &&
        cell.waterVisual.distance < 2
      )
        items.push({
          x: rock.x * 16 + 8,
          y: rock.y * 16 + 12 + shift,
          size: 9,
          seed: 0,
          kind: "rock",
          existing: true,
        });
    }
  const bd = { data: new Uint8ClampedArray(W * H * 4) };
  for (let y = 0; y < H; y++) {
    if (!(y & 7)) yield;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (!pixels.data[i + 1]) continue;
      const angle = (pixels.data[i + 2] / 255) * Math.PI * 2,
        dx = Math.cos(angle),
        dy = Math.sin(angle);
      let u = 0,
        v = 0,
        delay = 0,
        solid = 0;
      for (const o of items) {
        if (o.kind !== "rock") continue;
        const a = x - o.x,
          b = (y - o.y) * 1.3,
          r = o.size;
        if (Math.abs(a) > r * 5 || Math.abs(b) > r * 5) continue;
        const fall = Math.exp(-(a * a + b * b) / (r * r * 5)),
          side = -a * dy + b * dx < 0 ? -1 : 1;
        u += -dy * side * r * fall * 1.8;
        v += dx * side * r * fall * 1.8;
        delay += r * fall * 1.4;
        if ((a * a) / (r * r) + (b * b) / (r * r * 0.65) < 1) solid = 1;
      }
      bd.data[i] = Math.round(128 + u * 4);
      bd.data[i + 1] = Math.round(128 + v * 4);
      bd.data[i + 2] = Math.round(Math.min(127, delay * 8)) + solid * 128;
      bd.data[i + 3] = 255;
    }
  }
  return {
    width: W,
    height: H,
    pixels: pixels.data,
    count,
    items,
    bends: bd.data,
  };
}

export function rasterLivingWater(...args: Parameters<typeof rasterLivingWaterSteps>) {
  const steps = rasterLivingWaterSteps(...args);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}
