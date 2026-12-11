import { setFrost, setSnowCover } from "./snow-cover";
import { temporalWorld } from "../core/time/world";
import { packForSetting } from "../content/geography/pack";
import { coastDistance, coastBeachWidth } from "./living-water/coast";
import type { ShorePolish } from "./living-water/polish";
import { livingBeachWidth } from "./living-water/profile";
import { rasterLivingWaterSteps, type LivingMask } from "./living-water/mask";
import { groundStyle, setGroundStyle, type GroundStyle } from "./ground-style";
import { batchGroundPage, type GroundPage } from "./ground-pages";
import { paintedGround } from "./material-edges";
import { rasterHabitatTile, type GroundTileData } from "./habitat-raster";
import { isCanal, rasterWaterTile, type WaterTileData } from "./water-raster";
import { waterDistance } from "./water-style";
import type { Pack, WorldModel } from "../core/types";
import { stateHash } from "../core/random";
import { createSettlementWorld } from "../world/v3/generate";
import type { PreparedSettlement } from "../world/v3/prepared";
import {
  rasterTerrainContourSteps,
  type ContourLayer,
  type TerrainReceivers,
} from "./terrain-contours";
import { bridgeSpans, type BridgeSpan } from "./bridges";
import { TERRAIN_RISE } from "./terrain-projection";
import {
  TERRAIN_CHUNK_SIZE as SIZE,
  TERRAIN_CHUNK_PAD as PAD,
  type TerrainRegion,
} from "./terrain-region";
import type { TopographyCell } from "../core/topography";
import { previewChunk, type TerrainPreview } from "./terrain-preview";
export type TerrainRequest =
  | { pack: Pack; seed: string; prepared?: PreparedSettlement; temporal?: WorldModel["temporal"] }
  | {
      style: GroundStyle | null;
      living?: boolean;
      polish?: ShorePolish;
      snow?: number;
      frost?: number;
      /** The season on the clock: fields are rastered at its stage. */
      season?: string;
      /** The tide, from `tideAt`. */
      tide?: number;
    }
  | { id: string; region: TerrainRegion }
  | { previews: { id: string; region: TerrainRegion }[] }
  | { warm: TerrainRegion }
  /** Work out the ground of a square ahead of any request: the topography
   * and decoration a chunk samples, which cost a cold worker most of its
   * first chunk and do not depend on the style. */
  | { ground: { x: number; y: number; size: number } };
/** Sent ahead of the full response for the same id. */
export type TerrainPreviewResponse = { id: string; preview: TerrainPreview };
export type TerrainResponse = {
  id: string;
  layers: ContourLayer[];
  cells: TopographyCell[];
  bridges: BridgeSpan[];
  waterTiles: WaterTileData[];
  groundTiles: GroundTileData[];
  groundPage?: GroundPage;
  /** Flat [x, y, drop, lowerTier, side] per rim pixel, chunk screen space. */
  rims: Int16Array;
  receivers?: TerrainReceivers;
  living?: LivingMask;
};
let world: WorldModel;
let livingEnabled = false;
let polish: ShorePolish | undefined;
let styleKey: string | undefined;
let warmChunk: { region: TerrainRegion; raster: Omit<TerrainResponse, "id"> } | undefined;
const warmPreviews = new Map<string, TerrainPreview>();
const regionKey = ({ x, y }: TerrainRegion) => `${x},${y}`;

function clearWarmTerrain() {
  warmChunk = undefined;
  warmPreviews.clear();
}
export function useTerrainWorld(prepared: WorldModel) {
  clearWarmTerrain();
  world = prepared;
}
function previewRegion(region: TerrainRegion) {
  return previewChunk((x, y) => world.topography!(x + region.x, y + region.y));
}
export function handleTerrainRequest(data: TerrainRequest) {
  try {
    if ("style" in data) {
      const nextStyle = stateHash(data);
      if (nextStyle !== styleKey) clearWarmTerrain();
      styleKey = nextStyle;
      setGroundStyle(data.style ?? undefined);
      if ("polish" in data) polish = data.polish;
      if (data.living !== undefined) livingEnabled = data.living;
      if (data.snow !== undefined) setSnowCover(data.snow);
      if (data.frost !== undefined) setFrost(data.frost);
      if (data.season) world?.setSeason?.(data.season, data.tide);
      return;
    }
    if ("pack" in data) {
      clearWarmTerrain();
      // Prepared geometry turns a four-second build into a one-millisecond
      // one, which is what makes a second rasterising worker affordable.
      world = createSettlementWorld(data.temporal ? packForSetting(data.temporal.origin) : data.pack, data.seed, data.prepared);
      if (data.temporal) world = temporalWorld(world, data.seed, data.temporal.origin, data.temporal.year).world;
      return;
    }
    if ("ground" in data) {
      const { x, y, size } = data.ground;
      for (let dy = 0; dy < size; dy++)
        for (let dx = 0; dx < size; dx++) {
          world.topography?.(x + dx, y + dy);
          world.decoration(x + dx, y + dy);
        }
      return;
    }
    if ("warm" in data) {
      clearWarmTerrain();
      const { x, y } = data.warm;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const region = { x: x + dx * SIZE, y: y + dy * SIZE, prefix: "" };
          warmPreviews.set(regionKey(region), previewRegion(region));
        }
      warmChunk = { region: data.warm, raster: rasterRegion(data.warm) };
      return;
    }
    if ("previews" in data) {
      // Colours only, so this samples the chunk itself and not its pad: a
      // sweep of the whole view costs less than rastering one chunk.
      for (const { id, region } of data.previews) {
        const key = regionKey(region);
        const preview = warmPreviews.get(key) ?? previewRegion(region);
        warmPreviews.delete(key);
        self.postMessage(
          { id, preview } satisfies TerrainPreviewResponse,
          { transfer: [preview.pixels.buffer] },
        );
      }
      self.postMessage({ previewsDone: true });
      return;
    }
    const { id, region } = data;
    const cached = warmChunk?.region.x === region.x && warmChunk.region.y === region.y ? warmChunk : undefined;
    warmChunk = undefined;
    const raster = cached?.raster ?? rasterRegion(region);
    const { rims, receivers, living, layers, groundTiles, groundPage, waterTiles } = raster;
    self.postMessage({ id, ...raster } satisfies TerrainResponse, {
      transfer: [
        rims.buffer,
        ...(receivers ? [receivers.tiers.buffer, receivers.rows.buffer, receivers.surfaceTiers.buffer] : []),
        ...(living ? [living.pixels.buffer, living.bends.buffer] : []),
        ...layers.map((l) => l.pixels.buffer),
        ...groundTiles.map((t) => t.pixels.buffer),
        ...(groundPage ? [groundPage.pixels.buffer, groundPage.tiles.buffer] : []),
        ...waterTiles.map((t) => t.pixels.buffer),
      ],
    });
  } catch (error) {
    if ("warm" in data || "ground" in data) return;
    self.postMessage({
      id: "id" in data ? data.id : "init",
      error: String(error),
    });
  }
}

function rasterRegion(region: TerrainRegion): Omit<TerrainResponse, "id"> {
  const steps = rasterRegionSteps(world, region, { livingEnabled, polish });
  for (;;) {
    const next = steps.next();
    if (next.done) return next.value;
  }
}

export function* rasterRegionSteps(
  target: WorldModel,
  region: TerrainRegion,
  options: { livingEnabled: boolean; polish?: ShorePolish; shadows?: boolean },
): Generator<void, Omit<TerrainResponse, "id">> {
  const worldCell = (x: number, y: number) => target.topography!(x + region.x, y + region.y);
  const cells: TopographyCell[] = [];
  for (let y = -PAD; y < SIZE + PAD; y++) {
    for (let x = -PAD; x < SIZE + PAD; x++) {
      cells.push(worldCell(x, y));
      if (!(x & 3)) yield;
    }
  }
  const cachedSample = (x: number, y: number) => cells[(y + PAD) * (SIZE + PAD * 2) + x + PAD];
  const sample = (x: number, y: number) =>
    x >= -PAD && x < SIZE + PAD && y >= -PAD && y < SIZE + PAD && Number.isInteger(x) && Number.isInteger(y)
      ? cachedSample(x, y) : worldCell(x, y);
  const bridges = bridgeSpans(sample, SIZE, SIZE, true);
  const covers = bridges.map((b) => ({
    x: b.minX * 16 - 3,
    y: b.minY * 16 - b.elevation * TERRAIN_RISE,
    width: (b.maxX - b.minX + 1) * 16 + 6,
    height: (b.maxY - b.minY + 1) * 16 + 6,
  }));
  // Include bridges just outside the chunk whose deck overhang covers its bank.
  for (let y = -1; y <= SIZE; y++)
    for (let x = -1; x <= SIZE; x++) {
      const c = sample(x, y);
      if (c.bridge)
        covers.push({
          x: x * 16 - 3,
          y: y * 16 - c.height * TERRAIN_RISE,
          width: 22,
          height: 22,
        });
    }
  const waterTiles: WaterTileData[] = [];
  const groundTiles: GroundTileData[] = [];
  let hasWater = false;
  const paintCells = new Map<string, TopographyCell>();
  const paintSample = (x: number, y: number) => {
    const c = sample(x, y);
    if (!options.livingEnabled || !c.waterVisual) return c;
    // Creeks, quays and tidal shelves keep their own shore width: living water
    // skips dry pixels on a tidal shelf, so shrinking shoreWidth here left an
    // unshaded strip across the upper beach.
    if (c.waterVisual.shoreWidth < 1.2 || c.waterVisual.quay || c.waterVisual.shelf !== undefined) return c;
    const key = `${x},${y}`;
    let painted = paintCells.get(key);
    if (!painted) {
      painted = {
        ...c,
        waterVisual: {
          ...c.waterVisual,
          // A tidal shore keeps its true line: the mud above the tide is
          // drawn by water and ground tiles both, and they must agree.
          distance:
            c.waterVisual.kind === "sea" && c.waterVisual.shelf === undefined
              ? coastDistance(
                  c.waterVisual.distance,
                  x + region.x,
                  y + region.y,
                  options.polish,
                )
              : c.waterVisual.distance,
          // Turf runs under the water layer's ragged outer beach, which
          // cuts away to show it.
          shoreWidth:
            (options.polish?.enabled ? 0.56 : 1) *
            (c.waterVisual.kind === "sea"
              ? coastBeachWidth(
                  livingBeachWidth(sample, x, y, region.x, region.y, options.polish),
                  x + region.x,
                  y + region.y,
                  options.polish,
                )
              : livingBeachWidth(sample, x, y, region.x, region.y, options.polish)),
        },
      };
      paintCells.set(key, painted);
    }
    return painted;
  };
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const cell = cachedSample(x, y);
      if (cell.waterVisual) hasWater = true;
      if (paintedGround(cell))
        groundTiles.push(
          rasterHabitatTile(paintSample, x, y, region.x, region.y),
        );
      if (cell.surface === "water" || cell.bridge || cell.dryChannel) {
        const tile = rasterWaterTile(cachedSample, x, y, region.x, region.y);
        // A creek's cell is mostly turf: the water tile keeps only its
        // water pixels and the rest is the ground raster, so the old
        // sand-and-gravel ramp never appears round a small stream. A canal
        // is dug, not found: its tile draws its own banks, and blending it
        // against the shore distance erased the channel altogether.
        if (
          !cell.bridge &&
          !isCanal(cell) &&
          cell.waterVisual &&
          cell.waterVisual.shoreWidth < 1.2 &&
          cell.habitat
        ) {
          const ground = rasterHabitatTile(
            paintSample,
            x,
            y,
            region.x,
            region.y,
            undefined,
            { ...cell, surface: "grass", waterVisual: undefined, waterDepth: undefined },
          );
          for (let py = 0; py < 16; py++)
            for (let px = 0; px < 16; px++) {
              const d = waterDistance(
                cachedSample,
                x + (px + 0.5) / 16,
                y + (py + 0.5) / 16,
              );
              if (d >= 0)
                tile.pixels.set(
                  ground.pixels.subarray((py * 16 + px) * 4, (py * 16 + px) * 4 + 4),
                  (py * 16 + px) * 4,
                );
            }
        }
        waterTiles.push(tile);
      }
      yield;
    }
  }
  const rimList: number[] = [];
  const livingWater = options.livingEnabled && hasWater;
  const receiverData: Partial<TerrainReceivers> | undefined = options.shadows !== false || livingWater ? {} : undefined;
  const layers = yield* rasterTerrainContourSteps(
    paintSample,
    SIZE,
    SIZE,
    covers,
    region,
    groundTiles,
    options.shadows === false ? undefined : rimList,
    receiverData,
    waterTiles,
  );
  yield;
  const rims = Int16Array.from(rimList);
  const receivers = receiverData?.tiers
    ? (receiverData as TerrainReceivers)
    : undefined;
  const rockPositions: { x: number; y: number }[] = [];
  if (livingWater && options.polish?.enabled)
    for (let y = -3; y < SIZE + 3; y++)
      for (let x = -3; x < SIZE + 3; x++) {
        const c = cachedSample(x, y);
        if (
          c?.waterVisual &&
          c.waterVisual.distance < 2 &&
          target.decoration(x + region.x, y + region.y)?.sprite === "rock"
        )
          rockPositions.push({ x, y });
      }
  const living = livingWater
    ? yield* rasterLivingWaterSteps(
        cachedSample,
        SIZE,
        SIZE,
        region,
        options.polish,
        rockPositions,
        receivers,
      )
    : undefined;
  if (living && receivers) {
    // Pixels cleared for living water move to a backdrop just behind the water
    // shader, so when the shader discards on its outer beach fade, wall-owned
    // tiles (skipped by the base ground page) never expose the scene canvas.
    let backdrop: Uint8ClampedArray | undefined;
    let minX = living.width, maxX = -1, minY = living.height, maxY = -1;
    for (const layer of layers) {
      if (!layer.flat) continue;
      for (let y = 0; y < layer.height; y++) {
        if (!(y & 15)) yield;
        for (let x = 0; x < layer.width; x++) {
          const sx = layer.x + x,
            sy = layer.y + y;
          if (
            sx < 0 ||
            sx >= living.width ||
            sy + 96 < 0 ||
            sy + 96 >= living.height
          )
            continue;
          const i = (sy - receivers.y) * receivers.width + sx - receivers.x;
          // Clear the plateau's own painted water too, so terrace creeks
          // show the living water beneath rather than the flat tile.
          const tier = receivers.tiers[i];
          if (tier === -2 || receivers.rows[i] !== layer.row) continue;
          const li = ((sy + 96) * living.width + sx) * 4;
          if (!living.pixels[li + 3]) continue;
          const pi = (y * layer.width + x) * 4;
          const alpha = layer.pixels[pi + 3];
          if (alpha) {
            backdrop ??= new Uint8ClampedArray(living.width * living.height * 4);
            backdrop.set(layer.pixels.subarray(pi, pi + 4), li);
            if (sx < minX) minX = sx;
            if (sx > maxX) maxX = sx;
            if (sy + 96 < minY) minY = sy + 96;
            if (sy + 96 > maxY) maxY = sy + 96;
            layer.pixels[pi + 3] = 0;
          }
        }
      }
    }
    if (backdrop && maxX >= minX && maxY >= minY) {
      const cw = maxX - minX + 1,
        ch = maxY - minY + 1,
        cropped = new Uint8ClampedArray(cw * ch * 4);
      for (let y = 0; y < ch; y++)
        cropped.set(
          backdrop.subarray(((minY + y) * living.width + minX) * 4, ((minY + y) * living.width + maxX + 1) * 4),
          y * cw * 4,
        );
      layers.push({
        row: 0,
        tier: 0,
        x: minX,
        y: minY - 96,
        width: cw,
        height: ch,
        pixels: cropped,
        flat: true,
        underLiving: true,
      });
    }
  }
  const groundPage = batchGroundPage(
    cachedSample,
    SIZE,
    SIZE,
    groundTiles,
    !!groundStyle(),
  );
  const remainingGround = groundPage
    ? groundTiles.filter((tile) => !groundPage.tiles[tile.y * SIZE + tile.x])
    : groundTiles;
  return { layers, cells, bridges, waterTiles, groundTiles: remainingGround, groundPage, rims, receivers, living };
}
