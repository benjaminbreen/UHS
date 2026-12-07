import { habitatAppearance } from "./habitat-appearance";
import type { TopographyCell } from "../core/topography";
import { TERRAIN_CHUNK_SIZE as SIZE } from "./terrain-region";

/** A flat colour per cell while the detailed terrain is being painted. */
export type TerrainPreview = {
  /** SIZE x SIZE, one pixel per cell. */
  pixels: Uint8ClampedArray;
  /** Modal height, for the same vertical offset the ground page would take. */
  tier: number;
  water: boolean;
};

const WATER = { shallow: [61, 147, 176], deep: [42, 111, 147] };
const BARE = [122, 116, 98];

export function* previewChunkSteps(
  cell: (x: number, y: number) => TopographyCell | undefined,
): Generator<void, TerrainPreview> {
  const pixels = new Uint8ClampedArray(SIZE * SIZE * 4);
  const tiers = new Map<number, number>();
  let water = false;
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      if (!(x & 3)) yield;
      const c = cell(x, y);
      if (!c) continue;
      if (c.surface === "water") water = true;
      tiers.set(c.height, (tiers.get(c.height) ?? 0) + 1);
      const rgb =
        c.surface === "water"
          ? c.waterDepth === "shallow"
            ? WATER.shallow
            : WATER.deep
          : c.habitat
            ? habitatAppearance(c.habitat).ground
            : BARE;
      const i = (y * SIZE + x) * 4;
      pixels[i] = rgb[0];
      pixels[i + 1] = rgb[1];
      pixels[i + 2] = rgb[2];
      pixels[i + 3] = 255;
    }
  let tier = 0,
    best = 0;
  for (const [height, count] of tiers)
    if (count > best) ((best = count), (tier = height));
  return { pixels, tier, water };
}

export function previewChunk(...args: Parameters<typeof previewChunkSteps>) {
  const steps = previewChunkSteps(...args);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}
