import type { ComplexMap } from "../core/complex";
import { habitatAppearance } from "../render/habitat-appearance";
import { defaultGrassArt } from "../content/graphics/grass-art";
import { soils } from "../render/habitat-raster";
import { paletteKey } from "../content/ecology/profiles";
import { natureTreeSprites } from "../content/ecology/vegetation";
import { useEffect, useRef, useState } from "react";
import { timed } from "../render/perf-switches";
import { releaseCanvas } from "../render/resources";
import { faunaProfile } from "../content/fauna";
import minimapTones from "../render/generated/minimap-tones.json" with { type: "json" };
import { surfaceAt } from "../render/materials";
import { cloudWash, washAt } from "../render/lighting";
import { skySeed, weatherAt } from "../core/weather";
import {
  forEachAtlasRiver,
  atlasSample,
  broadEnvironment,
  fromAtlas,
  toAtlas,
} from "../world/geography/atlas";
import { noise } from "../world/geography/noise";
import { boxBlur } from "../render/box-blur";
import { livingProfile } from "../render/living-water/profile";
import { palettes } from "../render/living-water/model";
import type { Runtime } from "../runtime/session";
import type { WorldModel, Point } from "../core/types";
const PAD = 32;
/** Screen pixels to a side of one terrain sample. */
const PX = 2;
/** Samples at a map's edge that the next map paints again: a tree standing
 * just outside the old map was never drawn, and would be cut at the seam. */
const SEAM = 4;
/** The small map's terrain, seams and trees. The next rebuild shifts it and
 * paints only the strip the walk has uncovered. */
type Ground = { image?: ImageData; kind: string[]; places: number };
function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Flat map colours in the world's own palette; edges are outlined separately.
const colors: Record<string, string> = {
  snow: "#dfe7e6",
  rock: "#8f8b80",
  marsh: "#4f7f62",
  grass: "#6ea447",
  dry: "#a7a862",
  dirt: "#b28a5c",
  sand: "#d1c288",
  water: "#2f7ea0",
  bridge: "#a88755",
  paving: "#c4bea6",
  field: "#9c874a",
  floor: "#b6a078",
};
const shade: Record<string, string> = {
  grass: "#5f9440",
  dry: "#98995a",
  dirt: "#a37e54",
  field: "#8c7840",
  sand: "#c4b47c",
};
const buildingColors: Record<string, { roof: string; wall: string }> = minimapTones;
function buildingTones(sprite: string) {
  return buildingColors[sprite] ?? { roof: "#4a5560", wall: "#d8cfb0" };
}
/** The live map under the scene's own sky: the same hour wash and cloud grey,
 * so a wet pre-dawn is not a sunlit green on the map. */
function mapSky(runtime: Runtime) {
  const e = runtime.engine;
  const setting = e.world.pack.setting;
  const clock = runtime.displayClock();
  const weather = setting
    ? weatherAt(skySeed(e.state.manifest), setting.climate, setting.season, e.state.clock)
    : undefined;
  const wash = washAt(clock);
  return {
    wash,
    weather,
    hour: (((clock / 3600) % 24) + 24) % 24,
    // The scene's thresholds: night proper past dusk's wash, full grey at 0.3.
    night: Math.max(0, Math.min(1, (wash.alpha - 0.14) / 0.28)),
    dull: weather ? Math.min(1, cloudWash(weather) / 0.3) : 0,
  };
}
type Sky = ReturnType<typeof mapSky>;
function paintSky(c: CanvasRenderingContext2D, sky: Sky, w: number, h: number, mx: number, my: number) {
  const { wash, night, dull, hour } = sky;
  if (wash.alpha > 0) {
    // Moonlight pools where you stand and the far fields sink into the dark.
    const rgb = `${wash.color >> 16},${(wash.color >> 8) & 255},${wash.color & 255}`;
    const g = c.createRadialGradient(mx, my, 0, mx, my, Math.hypot(w, h) * 0.6);
    g.addColorStop(0, `rgba(${rgb},${wash.alpha * (1 - 0.35 * night)})`);
    g.addColorStop(1, `rgba(${rgb},${Math.min(0.8, wash.alpha * (1 + night))})`);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // The scene's moonlight takes the green out of turf; on the map, a cool multiply.
    c.globalCompositeOperation = "multiply";
    c.fillStyle = `rgba(140,165,225,${0.6 * night})`;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "source-over";
  }
  // Low sun reaches in from its own side: east at dawn, west at evening.
  const golden = wash.golden * (1 - dull);
  if (golden > 0) {
    const east = hour < 12;
    const g = c.createLinearGradient(east ? w : 0, 0, east ? 0 : w, 0);
    g.addColorStop(0, `rgba(255,154,74,${golden * 0.45})`);
    g.addColorStop(0.75, "rgba(255,154,74,0)");
    c.globalCompositeOperation = "soft-light";
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "source-over";
  }
  if (dull > 0) {
    c.fillStyle = `rgba(102,109,120,${dull * 0.18})`;
    c.fillRect(0, 0, w, h);
  }
}
/** Firelight in doors and windows after dark, on the same pixels the
 * background drew them. */
function paintLamps(
  c: CanvasRenderingContext2D,
  world: WorldModel,
  sky: Sky,
  px: (wx: number, wy: number) => { x: number; y: number },
  size: number,
  height: number,
  extent: number,
) {
  const glow = sky.wash.lamps;
  if (glow <= 0) return;
  // Most houses keep a fire through the evening; after midnight only a few,
  // then the early risers before dawn.
  const share = sky.hour >= 17 ? 0.85 : sky.hour < 4 ? 0.2 : 0.55;
  for (const b of world.places) {
    if (hash(b.x * 3 + 1, b.y * 7 + 2) > share) continue;
    const { x, y } = px(b.x + b.w / 2, b.y + b.h);
    if (x < -8 || y < -8 || x > size + 8 || y > height + 8) continue;
    const w = Math.max(6, Math.round((b.w * size) / extent) + 2);
    const h = Math.max(6, Math.round(w * 0.8));
    const left = x - Math.floor(w / 2),
      wallTop = y - h + Math.max(3, Math.round(h * 0.45));
    const halo = c.createRadialGradient(x, y - 1, 0, x, y - 1, w * 0.9 + 3);
    halo.addColorStop(0, `rgba(255,170,80,${0.4 * glow})`);
    halo.addColorStop(1, "rgba(255,170,80,0)");
    c.globalCompositeOperation = "screen";
    c.fillStyle = halo;
    c.fillRect(x - w - 4, y - w - 4, w * 2 + 8, w * 2 + 8);
    c.globalCompositeOperation = "source-over";
    c.fillStyle = `rgba(255,214,130,${glow})`;
    c.fillRect(x - 1, y - 2, 2, 2);
    if (w >= 10) {
      c.fillRect(left + 2, wallTop + 1, 2, 2);
      c.fillRect(left + w - 4, wallTop + 1, 2, 2);
    }
  }
}
/** Ground far outside the region, read from the Earth atlas: one coastline
 *  lookup instead of generating terrain the region never sited. */
function atlasGround(ax: number, ay: number) {
  const { coast } = atlasSample(ax, ay);
  if (coast < 0) return "water";
  // The environment grid is quarter-degree cells; a warped lookup frays their
  // square edges into ragged ones. Coasts stay where they are.
  const { lon, lat } = fromAtlas(
    ax + (noise("warp-x", ax, ay, 400, "map") - 0.5) * 640,
    ay + (noise("warp-y", ax, ay, 400, "map") - 0.5) * 640,
  );
  const { relief, moisture, cold } = broadEnvironment(lon, lat);
  // Tundra is bare ground most of the year's travelling; only ice caps and
  // cold heights stay white.
  if (cold) return relief > 0.4 || Math.abs(lat) > 72 ? "snow" : "dry";
  if (relief > 0.55) return "rock";
  if (coast < 6) return "sand";
  return moisture < 0.25 ? "sand" : moisture < 0.45 ? "dry" : "grass";
}
const reliefKinds = new Set(["grass", "dry", "dirt", "sand", "marsh", "rock", "snow", "field"]);
/** North-west light on noise hills, in world tiles; octaves finer than a few
 * map pixels fade out rather than alias. Stepped like the arrival map's. */
function hillShade(wx: number, wy: number, cell: number, k: string) {
  let slope = 0;
  for (const s of [48, 192, 768, 3072, 12288, 49152]) {
    const fade = Math.max(0, Math.min(1, s / (4 * cell) - 0.5));
    if (!fade) continue;
    slope += fade * (noise("relief", wx - cell, wy - cell, s, "map") - noise("relief", wx + cell, wy + cell, s, "map")) * s / (2 * cell) * 0.25;
  }
  if (k === "rock" || k === "snow") slope *= 2.5;
  return 1 + Math.round(Math.max(-0.5, Math.min(0.5, slope)) * 8) / 12
    + (noise("grain", wx, wy, cell * 2, "map") - 0.5) * 0.06;
}
/** Hills, mountains and tree clumps stamped over flat ground, placed on a
 * jittered grid from the atlas's relief and moisture. */
function drawTerrainGlyphs(
  c: CanvasRenderingContext2D,
  kind: string[],
  cols: number,
  at: (i: number, j: number) => { x: number; y: number; wx: number; wy: number },
  anchor: Point,
) {
  const rows = kind.length / cols;
  const step = 9;
  const marks: { x: number; y: number; draw: () => void }[] = [];
  for (let j = 0; j < rows; j += step)
    for (let i = 0; i < cols; i += step) {
      const { wx: gx, wy: gy } = at(i, j);
      const ji = Math.min(cols - 1, i + Math.floor(hash(gx, gy) * step));
      const jj = Math.min(rows - 1, j + Math.floor(hash(gy + 11, gx) * step));
      const k = kind[jj * cols + ji];
      if (k === "water" || k === "snow") continue;
      const { x, y, wx, wy } = at(ji, jj);
      const { lon, lat } = fromAtlas(anchor.x + wx, anchor.y + wy);
      const env = broadEnvironment(lon, lat);
      const roll = hash(wx + 3, wy + 5);
      const ridge = ridgeAt(anchor, wx, wy, env.relief);
      if (ridge > 0.62 || k === "rock")
        marks.push({ x, y, draw: () => mountain(c, x, y, 7 + roll * 5) });
      else if (ridge > 0.38 && roll < 0.7)
        marks.push({ x, y, draw: () => hill(c, x, y, 5 + roll * 3) });
      // Woods come in patches, thicker where it is wetter.
      else if (k !== "sand" && noise("woods", wx, wy, 2500, "map") > 0.95 - env.moisture * 0.6 && roll < 0.8) {
        const tree = env.cold ? conifer : Math.abs(lat) < 24 && env.moisture > 0.55 ? palm : broadleaf;
        marks.push({ x, y, draw: () => {
          tree(c, x - 3, y);
          if (roll < 0.35) tree(c, x + 3, y + 1);
          if (roll < 0.2) tree(c, x, y - 3);
        } });
      } else if (roll < 0.3) marks.push({ x, y, draw: () => tuft(c, x, y) });
    }
  c.save();
  c.lineJoin = c.lineCap = "round";
  for (const m of marks.sort((a, b) => a.y - b.y)) m.draw();
  c.restore();
}
/** How mountainous the map draws a point; roads route around the same. */
export function ridgeAt(anchor: Point, wx: number, wy: number, relief?: number) {
  if (relief === undefined) {
    const { lon, lat } = fromAtlas(anchor.x + wx, anchor.y + wy);
    relief = broadEnvironment(lon, lat).relief;
  }
  return relief + (noise("relief", wx, wy, 3000, "map") - 0.5) * 0.5;
}
const INK = "rgba(38,44,24,0.7)";
function mountain(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  c.fillStyle = "rgba(255,248,220,0.35)";
  c.beginPath(); c.moveTo(x - s, y); c.lineTo(x, y - s * 1.2); c.lineTo(x, y); c.fill();
  c.fillStyle = "rgba(40,40,20,0.3)";
  c.beginPath(); c.moveTo(x, y - s * 1.2); c.lineTo(x + s, y); c.lineTo(x, y); c.fill();
  c.strokeStyle = INK; c.lineWidth = 1;
  c.beginPath(); c.moveTo(x - s, y); c.lineTo(x, y - s * 1.2); c.lineTo(x + s, y); c.stroke();
  c.lineWidth = 0.7;
  c.beginPath();
  for (let h = 0.25; h < 0.9; h += 0.22) {
    c.moveTo(x + s * h * 0.9, y - s * 1.2 * (1 - h)); c.lineTo(x + s * h * 0.5, y);
  }
  c.stroke();
}
function hill(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  c.strokeStyle = INK; c.lineWidth = 1;
  c.beginPath(); c.moveTo(x - s, y); c.quadraticCurveTo(x, y - s * 1.3, x + s, y); c.stroke();
  c.lineWidth = 0.6;
  c.beginPath(); c.moveTo(x + s * 0.2, y - s * 0.5); c.lineTo(x + s * 0.1, y);
  c.moveTo(x + s * 0.55, y - s * 0.3); c.lineTo(x + s * 0.4, y); c.stroke();
}
function tuft(c: CanvasRenderingContext2D, x: number, y: number) {
  c.strokeStyle = "rgba(38,44,24,0.45)"; c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(x - 2.5, y - 2); c.lineTo(x - 1, y); c.moveTo(x, y - 3); c.lineTo(x, y); c.moveTo(x + 2.5, y - 2); c.lineTo(x + 1, y);
  c.stroke();
}
function broadleaf(c: CanvasRenderingContext2D, x: number, y: number) {
  c.fillStyle = "#3f6a2c"; c.strokeStyle = INK; c.lineWidth = 0.8;
  c.beginPath(); c.arc(x, y - 4, 3, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x, y - 1); c.lineTo(x, y + 1); c.stroke();
}
function conifer(c: CanvasRenderingContext2D, x: number, y: number) {
  c.fillStyle = "#35573a"; c.strokeStyle = INK; c.lineWidth = 0.8;
  c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 3, y - 1); c.lineTo(x - 3, y - 1); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x, y - 1); c.lineTo(x, y + 1); c.stroke();
}
function palm(c: CanvasRenderingContext2D, x: number, y: number) {
  c.strokeStyle = INK; c.lineWidth = 0.9;
  c.beginPath(); c.moveTo(x, y + 1); c.quadraticCurveTo(x + 1, y - 3, x, y - 7); c.stroke();
  c.strokeStyle = "#3d6b2a"; c.lineWidth = 1.4;
  c.beginPath();
  for (const d of [-1, 1]) {
    c.moveTo(x, y - 7); c.quadraticCurveTo(x + d * 3, y - 9, x + d * 4.5, y - 5.5);
    c.moveTo(x, y - 7); c.quadraticCurveTo(x + d * 2, y - 10, x + d * 3.5, y - 9.5);
  }
  c.stroke();
}
/** Repaints the map in resumable slices. A full rebuild resamples the world
 * once per screen pixel, which is far past a frame's budget, so the caller
 * spends it a few milliseconds at a time while the previous map stays up. */
function* paintBackgroundSteps(
  canvas: HTMLCanvasElement,
  world: WorldModel,
  origin: Point,
  size: number,
  height: number,
  extent: number,
  large: boolean,
  regional: boolean,
  /** Draw only the places from this index on, over an already painted map.
   * Activating a place used to resample the whole terrain for a few roofs. */
  placesFrom = 0,
  ground?: Ground & { from?: Ground & { di: number; dj: number } },
): Generator<void> {
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  // Desert colourways recolour the flat map's sand and bare ground too.
  const env = world.pack.setting?.environment;
  const soil = env?.colorway
    ? soils[paletteKey(env.ecology, env.colorway)]
    : undefined;
  const hex = (rgb: number[]) =>
    "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("");
  const colorway: Record<string, string> =
    soil && env?.colorway !== "highland" && env?.ecology === "desert"
      ? { sand: hex(soil[3]), dry: hex(soil[2]), dirt: hex(soil[1]) }
      : {};
  c.save();
  c.translate(PAD, PAD);
  c.imageSmoothingEnabled = false;
  const px = PX;
  const cols = Math.ceil((size + PAD * 2) / px),
    rows = Math.ceil((height + PAD * 2) / px);
  const kind: string[] = new Array(cols * rows);
  // The samples of the last map that this one keeps, in this map's columns and rows.
  const from = ground?.from, di = from?.di ?? 0, dj = from?.dj ?? 0;
  const i0 = Math.max(0, SEAM - di), i1 = Math.min(cols, cols - SEAM - di),
    j0 = Math.max(0, SEAM - dj), j1 = Math.min(rows, rows - SEAM - dj);
  const reuse = !!from?.image && i1 > i0 && j1 > j0;
  const kept = (i: number, j: number) => reuse && i >= i0 && i < i1 && j >= j0 && j < j1;
  if (reuse) c.putImageData(from!.image!, -di * px, -dj * px);
  // Whole samples from the world's origin, so a shifted map lines up exactly.
  const bx = Math.round((origin.x * size) / extent / px), by = Math.round((origin.y * size) / extent / px);
  const coarse = extent > (world.generatorVersion === 3 ? 320 : 3200);
  // One putImageData per row: a fillRect per pixel was a third of the main
  // thread in a Safari profile.
  const row = new ImageData(cols * px, px);
  const rgba = new Uint32Array(row.data.buffer);
  const at = (i: number, j: number) => {
    const x = i * px - PAD,
      y = j * px - PAD;
    if (ground)
      return {
        x, y,
        wx: Math.floor((((bx + i) * px - PAD - size / 2) * extent) / size),
        wy: Math.floor((((by + j) * px - PAD - height / 2) * extent) / size),
      };
    const wx = Math.floor(origin.x + ((x - size / 2) * extent) / size),
      wy = Math.floor(origin.y + ((y - height / 2) * extent) / size);
    return { x, y, wx, wy };
  };
  const mapHalf = world.pack.setting?.playableMap?.size;
  const anchor = toAtlas(world.pack.anchor.lon, world.pack.anchor.lat);
  const relief = large || regional;
  const cell = (extent * px) / size;
  // Terrain pass.
  if (!placesFrom)
    for (let j = 0; j < rows; j++) {
      // Each row costs a terrain sample per pixel; eight at a time overran the
      // frame budget, which is only checked between steps.
      if (j) yield;
      for (let i = 0; i < cols; i++) {
        if (kept(i, j)) {
          kind[j * cols + i] = from!.kind[(j + dj) * cols + i + di];
          continue;
        }
        // Ground nobody has walked is generated as it is sampled, and a row of it overran the frame.
        if (i && i % 32 === 0) yield;
        const { wx, wy } = at(i, j);
        const inMap =
          mapHalf === undefined ||
          (wx >= -mapHalf / 2 &&
            wx < mapHalf / 2 &&
            wy >= -mapHalf / 2 &&
            wy < mapHalf / 2);
        // Once a pixel spans several cells, generated ground is sub-pixel detail:
        // in-map habitat tint and the neighbouring-region preview both cost a
        // full terrain sample for it, so the atlas carries the frame instead.
        const preview = coarse ? undefined : world.mapTerrain?.(wx, wy);
        // The large map at region scale reads the town's own square from the
        // atlas too; its plan ground drew as a pale block.
        let k: string = !inMap || (large && coarse)
          ? (preview?.terrain ?? atlasGround(anchor.x + wx, anchor.y + wy))
          : coarse && world.overview
            ? world.overview(wx, wy)
            : surfaceAt(world, wx, wy);
        let fill = colorway[k] ?? colors[k] ?? colors.grass;
        if (world.topography && extent <= 320 && inMap) {
          const cell = world.topography(wx, wy);
          if (cell.surface === "water") {
            k = "water";
            fill = cell.waterVisual
              ? palettes[livingProfile(cell).palette].colors[cell.waterDepth === "shallow" ? 2 : 3]
              : cell.waterDepth === "shallow" ? "#3d93b0" : "#2a6f93";
          } else if (cell.height > world.topography(wx, wy + 1).height) {
            k = "cliff";
            fill = "#8d6640";
          }
        }
        const h = preview?.habitat;
        if (k === "water" && h?.colorway === "swamp") fill = "#536f59";
        if (h && ["grass", "dry", "sand", "marsh", "rock"].includes(k)) {
          const parts = h.blend ?? [
            { ecology: h.ecology, colorway: h.colorway, weight: 1 },
          ];
          const rgb = [0, 1, 2].map((channel) =>
            Math.round(
              parts.reduce((sum, part) => {
                const key = paletteKey(part.ecology, part.colorway);
                const mineral =
                  part.ecology === "desert" || k === "sand" || k === "rock";
                const ramp = mineral
                  ? soils[key]
                  : defaultGrassArt.palettes[key];
                const index = mineral
                  ? 2
                  : h.wet > 0.6
                    ? 7
                    : h.cover > 0.55
                      ? 2
                      : 0;
                return sum + ramp[index][channel] * part.weight;
              }, 0),
            ),
          );
          fill = hex(h.site ? habitatAppearance(h).ground : rgb);
        }
        kind[j * cols + i] = k;
        if (relief && reliefKinds.has(k)) {
          const v = parseInt(fill.slice(1, 7), 16), shade = hillShade(wx, wy, cell, k);
          // The large map softens the relief under its glyphs and adds a broad wash.
          const f = large ? 1 + (shade - 1) * 0.5 + (noise("wash", wx, wy, 16000, "map") - 0.5) * 0.12 : shade;
          fill = hex([v >> 16, (v >> 8) & 0xff, v & 0xff].map((ch) => Math.max(0, Math.min(255, Math.round(ch * f)))));
        }
        // Sparse darker speckle gives grass and soil their pixel grain.
        if (!relief && !h && shade[k] && hash(wx, wy) < 0.16) fill = shade[k];
        const v = parseInt(fill.slice(1, 7), 16);
        const packed =
          (0xff000000 | ((v & 0xff) << 16) | (v & 0xff00) | (v >> 16)) >>> 0;
        for (let dy = 0; dy < px; dy++)
          rgba.fill(
            packed,
            dy * cols * px + i * px,
            dy * cols * px + i * px + px,
          );
      }
      if (kept(i0, j)) {
        c.putImageData(row, 0, j * px, 0, 0, i0 * px, px);
        c.putImageData(row, 0, j * px, i1 * px, 0, (cols - i1) * px, px);
      } else c.putImageData(row, 0, j * px);
    }
  // Sea darkens with distance from shore, as on the arrival map.
  if (relief && !placesFrom) {
    let shelf = Float32Array.from(kind, (k) => (k === "water" ? 0 : 1));
    for (let pass = 0; pass < 3; pass++) shelf = boxBlur(shelf, cols, rows, 6);
    const image = c.getImageData(0, 0, cols * px, rows * px);
    const out = new Uint32Array(image.data.buffer);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        if (kind[j * cols + i] !== "water") continue;
        const { wx, wy } = at(i, j);
        const s = shelf[j * cols + i];
        let t = Math.min(1, s * 2.2) + noise("grain", wx, wy, cell * 3, "sea") * 0.06;
        // Two thin lines following the shore, as engraved charts draw it.
        if (large && (Math.abs(s - 0.3) < 0.012 || Math.abs(s - 0.16) < 0.01)) t += 0.25;
        const packed = (0xff000000 | (Math.round(68 + 58 * t) << 16) | (Math.round(44 + 70 * t) << 8) | Math.round(18 + 38 * t)) >>> 0;
        for (let dy = 0; dy < px; dy++)
          out.fill(packed, (j * px + dy) * cols * px + i * px, (j * px + dy) * cols * px + i * px + px);
      }
    c.putImageData(image, 0, 0);
  }
  yield;
  c.save();
  if (reuse) {
    c.beginPath();
    c.rect(-PAD, -PAD, cols * px, rows * px);
    c.rect(i0 * px - PAD, j0 * px - PAD, (i1 - i0) * px, (j1 - j0) * px);
    c.clip("evenodd");
  }
  // Outline pass: a darker seam wherever the ground type changes, plus a pale
  // shoreline on the water side.
  for (let j = 0; j < rows; j++) {
    if (j && j % 8 === 0) yield;
    for (let i = 0; i < cols; i++) {
      if (kept(i, j)) continue;
      const k = kind[j * cols + i];
      const right = i + 1 < cols ? kind[j * cols + i + 1] : k,
        down = j + 1 < rows ? kind[(j + 1) * cols + i] : k;
      if (k === right && k === down) continue;
      const { x, y } = at(i, j);
      const water = k === "water";
      const nearWater = right === "water" || down === "water";
      if (water && !(right === "water" && down === "water")) {
        c.fillStyle = "#8ed0dc";
        if (right !== "water") c.fillRect(x + px - 1, y, 1, px);
        if (down !== "water") c.fillRect(x, y + px - 1, px, 1);
        continue;
      }
      c.fillStyle = nearWater ? "#245d5a" : "#00000033";
      if (k !== right) c.fillRect(x + px - 1, y, 1, px);
      if (k !== down) c.fillRect(x, y + px - 1, px, 1);
    }
  }
  // Even a great river is a few dozen tiles wide; once a pixel is wider, the
  // generated channel vanishes, so draw the atlas course it follows.
  if (relief && cell >= 16 && !placesFrom) {
    const k = size / extent;
    const left = origin.x - extent / 2 - (PAD * extent) / size,
      right = origin.x + extent / 2 + (PAD * extent) / size,
      top = origin.y - (height / 2 + PAD) / k,
      bottom = origin.y + (height / 2 + PAD) / k;
    c.strokeStyle = "#6fa6b8";
    c.lineJoin = c.lineCap = "round";
    c.lineWidth = 2;
    forEachAtlasRiver((coords, start, end) => {
      c.beginPath();
      let last: [number, number, boolean] | undefined;
      for (let v = start; v < end; v++) {
        const t = toAtlas(coords[v * 2], coords[v * 2 + 1]);
        const wx = t.x - anchor.x,
          wy = t.y - anchor.y;
        const inside = wx >= left && wx <= right && wy >= top && wy <= bottom;
        const x = (wx - origin.x) * k + size / 2,
          y = (wy - origin.y) * k + height / 2;
        // A segment is drawn when either end is in view, so edges stay joined.
        if (last && (inside || last[2])) {
          c.moveTo(last[0], last[1]);
          c.lineTo(x, y);
        }
        last = [x, y, inside];
      }
      c.stroke();
    });
  }
  yield;
  if (large && !placesFrom) drawTerrainGlyphs(c, kind, cols, at, anchor);
  yield;
  const toPx = (wx: number, wy: number) => ({
    x: Math.round(((wx - origin.x) * size) / extent + size / 2),
    y: Math.round(((wy - origin.y) * size) / extent + height / 2),
  });
  const tree = (x: number, y: number) => {
    // 7px canopy: rim, body, highlight, trunk.
    c.fillStyle = "#2f5a28";
    c.fillRect(x - 3, y - 5, 7, 5);
    c.fillRect(x - 2, y - 6, 5, 1);
    c.fillRect(x - 2, y, 5, 1);
    c.fillStyle = "#4f9a3a";
    c.fillRect(x - 2, y - 5, 5, 5);
    c.fillRect(x - 1, y - 6, 3, 1);
    c.fillStyle = "#86c95c";
    c.fillRect(x - 2, y - 5, 2, 2);
    c.fillRect(x - 1, y - 6, 2, 1);
    c.fillStyle = "#5a3d24";
    c.fillRect(x, y + 1, 1, 2);
  };
  const stride = extent > 3200 ? extent : regional || large ? 4 : 1;
  const span = ((height + PAD * 2) * extent) / size / 2;
  if (!placesFrom && !large)
    for (
      let wy = Math.floor((origin.y - span) / stride) * stride;
      wy < origin.y + span;
      wy += stride
    ) {
      // A row of uncached decoration lookups is a frame's map budget by itself.
      yield;
      for (
        let wx =
          Math.floor((origin.x - extent / 2 - (PAD * extent) / size) / stride) *
          stride;
        wx < origin.x + extent / 2 + (PAD * extent) / size;
        wx += stride
      ) {
        if (reuse) {
          const { x, y } = toPx(wx, wy);
          if (x - 3 >= i0 * px - PAD && x + 4 <= i1 * px - PAD && y - 6 >= j0 * px - PAD && y + 3 <= j1 * px - PAD) continue;
        }
        const prop =
          world.geography && extent > 320
            ? undefined
            : world.decoration(wx, wy);
        if (
          prop &&
          (world.pack.trees.includes(prop.sprite) ||
            natureTreeSprites.includes(prop.sprite))
        ) {
          // Thin dense cover so canopies stay readable as separate icons.
          if (hash(wx + 7, wy + 3) < (regional || large ? 0.4 : 0.3)) continue;
          const { x, y } = toPx(wx, wy);
          tree(x, y);
        }
      }
    }
  c.restore();
  if (ground && !placesFrom) {
    ground.image = c.getImageData(0, 0, canvas.width, canvas.height);
    ground.kind = kind;
  }
  yield;
  // Buildings: a roof block over a wall block, both in the sprite's own tones.
  const sorted = world.places
    .slice(placesFrom)
    .sort((a, b) => a.y + a.h - (b.y + b.h));
  for (const b of sorted) {
    const { x, y } = toPx(b.x + b.w / 2, b.y + b.h);
    const w = Math.max(6, Math.round((b.w * size) / extent) + 2);
    const h = Math.max(6, Math.round(w * 0.8));
    const { roof, wall } = buildingTones(b.sprite);
    const left = x - Math.floor(w / 2),
      top = y - h;
    const roofH = Math.max(3, Math.round(h * 0.45));
    c.fillStyle = "#1f2427";
    c.fillRect(left - 1, top - 1, w + 2, h + 2);
    c.fillStyle = wall;
    c.fillRect(left, top + roofH, w, h - roofH);
    c.fillStyle = roof;
    c.fillRect(left, top, w, roofH);
    c.fillStyle = "#ffffff55";
    c.fillRect(left, top, w, 1);
    c.fillStyle = "#3a2c20";
    c.fillRect(x - 1, y - 2, 2, 2);
    if (w >= 10) {
      c.fillStyle = "#4b5d6c";
      c.fillRect(left + 2, top + roofH + 1, 2, 2);
      c.fillRect(left + w - 4, top + roofH + 1, 2, 2);
    }
  }
  yield;
  if ((large || regional) && !placesFrom) {
    c.font = `${large ? 13 : 10}px Georgia`;
    c.fillStyle = "#fff2d2";
    const settlements =
      world.geography?.placesIn({
        x: origin.x - extent / 2 - (PAD * extent) / size,
        y: origin.y - span,
        w: extent + (PAD * 2 * extent) / size,
        h: span * 2,
      }) ?? world.settlements;
    for (const s of settlements) {
      if ("parentId" in s && s.parentId) continue;
      const { x, y } = toPx(s.x, s.y);
      if (
        x < 3 - PAD ||
        x > size + PAD - 3 ||
        y < 10 - PAD ||
        y > height + PAD - 3
      )
        continue;
      c.beginPath();
      c.arc(x, y, 2, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.textAlign = x > size * 0.6 ? "right" : "left";
      c.strokeStyle = "#354534";
      c.lineWidth = 2;
      c.strokeText(s.name, x + (x > size * 0.6 ? -6 : 6), y - 6);
      c.fillText(s.name, x + (x > size * 0.6 ? -6 : 6), y - 6);
    }
    c.textAlign = "left";
  }
  c.restore();
}

/** The cheap places-only pass does not need to yield. */
function paintBackground(...args: Parameters<typeof paintBackgroundSteps>) {
  const steps = paintBackgroundSteps(...args);
  while (!steps.next().done);
}

type Backing = {
  world: WorldModel;
  origin: Point;
  key: string;
  canvas: HTMLCanvasElement;
  ground?: Ground;
  places: number;
};

/** A repaint being spent a few milliseconds a frame. */
type Rebuild = Backing & { steps: Generator<void> };
/** Milliseconds a frame may spend on the map. The corner map, once up, takes less when the game has left less. */
const MAP_BUDGET_MS = 4;
export function Minimap({
  runtime,
  large = false,
  regional = false,
  span,
  center,
  dims,
  route,
  highlight,
}: {
  runtime: Runtime;
  large?: boolean;
  regional?: boolean;
  span?: number;
  /** World point to centre on instead of the player, for a panned map. */
  center?: Point;
  dims?: [number, number];
  /** A chosen destination, drawn with a dashed route from the player. */
  route?: Point;
  highlight?: { pos: Point; label: string; detail?: string };
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const backing = useRef<Backing | undefined>(undefined);
  const job = useRef<Rebuild | undefined>(undefined);
  const schedule = useRef<() => void>(() => {});
  const redraw = useRef<() => void>(() => {});
  /** Animal groups on the map this draw, for the hover label. */
  const pins = useRef<{ x: number; y: number; text: string }[]>([]);
  const [pin, setPin] = useState<{ x: number; y: number; text: string }>();
  const world = runtime.engine.world;
  const revision = runtime.engine.state.revision;
  const local = runtime.engine.state.player.pos;
  const p =
    local.space === "outside" ? local : (runtime.engine.placeOf(local.space)?.entrance ?? (runtime.engine.state.complex?.kind === "cave" ? runtime.engine.state.complex.mouth : undefined) ?? local);
  const [size, height] = dims ?? (large ? [520, 350] : [256, 148]);
  const extent =
    span ?? (large || regional ? (world.regionExtent ?? 320) : 110);
  const origin =
    center ?? ((large || regional) && !world.pack.setting ? { x: 20, y: 25 } : p);
  const places = world.places.length;
  const sky = large ? undefined : mapSky(runtime);
  // Redrawn every ten minutes of the day, and when the weather turns.
  const skyKey = sky ? `${Math.floor(sky.hour * 6)}:${sky.weather?.condition}:${sky.dull.toFixed(2)}` : "";
  const weather = sky?.weather?.condition === "light-clouds" ? (sky.wash.alpha < 0.15 ? "clouds" : undefined) : sky?.weather?.condition;
  useEffect(() => {
    let next = 0;
    // While the large map covers play, paint between frames even at low frame rates.
    schedule.current = () => {
      next = large ? window.setTimeout(pump, 0) : requestAnimationFrame(pump);
    };
    function pump(began = performance.now()) {
      const building = job.current;
      if (!building) return;
      timed("minimap rebuild", () => {
        const start = performance.now(), budget = backing.current && !large ? Math.max(1.5, Math.min(MAP_BUDGET_MS, 11 - (start - began))) : MAP_BUDGET_MS;
        let step = building.steps.next();
        while (!step.done && performance.now() - start < budget)
          step = building.steps.next();
        if (!step.done) return schedule.current();
        const previous = backing.current?.canvas;
        backing.current = building;
        if (previous && previous !== building.canvas) releaseCanvas(previous);
        job.current = undefined;
        const canvas = ref.current;
        if (canvas)
          canvas.dataset.mapBuilds = String(
            Number(canvas.dataset.mapBuilds ?? 0) + 1,
          );
        redraw.current();
      });
    }
    return () => {
      if (large) clearTimeout(next);
      else cancelAnimationFrame(next);
      if (job.current) { releaseCanvas(job.current.canvas); job.current = undefined; }
      if (backing.current) { releaseCanvas(backing.current.canvas); backing.current = undefined; }
    };
  }, [large]);
  useEffect(() => {
    const canvas = ref.current!;
    const draw = () => {
      const key = `${size}:${height}:${extent}:${large}:${regional}`;
      let map = backing.current;
      // A rebuild already under way is the freshest origin there is, so it is
      // what a further move is measured against; otherwise walking restarts
      // the same rebuild every emit and it never lands.
      const target = job.current ?? map;
      const shifted =
        !!target &&
        ((Math.abs(origin.x - target.origin.x) * size) / extent > PAD - 4 ||
          (Math.abs(origin.y - target.origin.y) * size) / extent > PAD - 4);
      const stale =
        !target || target.world !== world || target.key !== key || target.places > places;
      // Places activate constantly while walking. Painting the new roofs over
      // the map we have costs a few rectangles; the full rebuild resamples the
      // world per pixel and was stalling a frame every few seconds.
      if (!stale && !shifted && map && map.world === world && map.key === key && map.places < places) {
        paintBackground(
          map.canvas,
          world,
          map.origin,
          size,
          height,
          extent,
          large,
          regional,
          map.places,
        );
        map.places = places;
      }
      const surface = () => {
        const background = document.createElement("canvas");
        background.width = size + PAD * 2;
        background.height = height + PAD * 2;
        return background;
      };
      if (stale || shifted) {
        if (job.current) releaseCanvas(job.current.canvas);
        else schedule.current();
        const background = surface();
        // The small map sits on its own sample grid, so the next one can reuse it.
        const block = (PX * extent) / size;
        const at = large || regional
          ? { ...origin }
          : { x: Math.round(origin.x / block) * block, y: Math.round(origin.y / block) * block };
        // A place coming to life lays its streets and yards, so ground sampled before it is out of date.
        const last = !stale && map?.world === world && map.key === key && map.ground?.places === places ? map.ground : undefined;
        const ground = large || regional ? undefined : {
          kind: [],
          places,
          from: last && {
            ...last,
            di: Math.round((at.x - map!.origin.x) / block),
            dj: Math.round((at.y - map!.origin.y) / block),
          },
        };
        job.current = {
          world,
          origin: at,
          key,
          canvas: background,
          ground,
          places,
          steps: paintBackgroundSteps(
            background,
            world,
            at,
            size,
            height,
            extent,
            large,
            regional,
            0,
            ground,
          ),
        };
      }
      map = backing.current;
      const ctx = canvas.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, size, height);
      if (!map || map.world !== world || map.key !== key) {
        pins.current = [];
        return;
      }
      if (sky)
        ctx.filter = `saturate(${1 - 0.55 * sky.night - 0.35 * sky.dull}) brightness(${1 - 0.25 * sky.night - 0.06 * sky.dull})`;
      ctx.drawImage(
        map.canvas,
        PAD + ((origin.x - map.origin.x) * size) / extent,
        PAD + ((origin.y - map.origin.y) * size) / extent,
        size,
        height,
        0,
        0,
        size,
        height,
      );
      ctx.filter = "none";
      const mx = ((p.x - origin.x) * size) / extent + size / 2,
        my = ((p.y - origin.y) * size) / extent + height / 2;
      if (sky) {
        paintSky(ctx, sky, size, height, mx, my);
        const at = map.origin,
          dx = Math.round(((origin.x - at.x) * size) / extent),
          dy = Math.round(((origin.y - at.y) * size) / extent);
        paintLamps(ctx, world, sky, (wx, wy) => ({
          x: Math.round(((wx - at.x) * size) / extent + size / 2) - dx,
          y: Math.round(((wy - at.y) * size) / extent + height / 2) - dy,
        }), size, height, extent);
      }
      if (route) {
        const tx = Math.max(9, Math.min(size - 9, ((route.x - origin.x) * size) / extent + size / 2)),
          ty = Math.max(9, Math.min(height - 9, ((route.y - origin.y) * size) / extent + height / 2));
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#f3d38f";
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(tx, ty, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (highlight) {
        const x = Math.max(8, Math.min(size - 8, ((highlight.pos.x - origin.x) * size) / extent + size / 2));
        const y = Math.max(8, Math.min(height - 8, ((highlight.pos.y - origin.y) * size) / extent + height / 2));
        ctx.strokeStyle = "#172031";
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#f3d38f";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      const plot = runtime.engine.state.plot, meet = plot && !plot.ended ? plot.gathering : undefined;
      if (meet && runtime.engine.state.clock < meet.until) {
        // The plot's meeting place: a gold diamond, held at the edge when it is off the map.
        const x = Math.max(8, Math.min(size - 8, ((meet.at.x - origin.x) * size) / extent + size / 2));
        const y = Math.max(8, Math.min(height - 8, ((meet.at.y - origin.y) * size) / extent + height / 2));
        const r = large ? 7 : 5.5;
        ctx.beginPath();
        ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
        ctx.fillStyle = "#e8b030";
        ctx.strokeStyle = "#172031";
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();
      }
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#1c2430aa";
      ctx.beginPath();
      ctx.arc(mx, my, large ? 7 : 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#f7ebcb";
      ctx.beginPath();
      ctx.arc(mx, my, large ? 6 : 4.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#f7ebcb";
      ctx.beginPath();
      ctx.arc(mx, my, large ? 2.5 : 2, 0, Math.PI * 2);
      ctx.fill();
      // One dot per animal group: cream for kept animals, amber for wild.
      pins.current = [];
      for (const g of runtime.engine.state.fauna ?? []) {
        const x = ((g.pos.x - origin.x) * size) / extent + size / 2,
          y = ((g.pos.y - origin.y) * size) / extent + height / 2;
        if (x < 3 || y < 3 || x > size - 3 || y > height - 3) continue;
        const profile = faunaProfile(g.speciesId);
        ctx.fillStyle = "#1c2430aa";
        ctx.beginPath();
        ctx.arc(x, y, large ? 3.5 : 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = profile?.category === "wild" ? "#e6a53c" : "#f1e2b5";
        ctx.beginPath();
        ctx.arc(x, y, large ? 2.5 : 2, 0, Math.PI * 2);
        ctx.fill();
        pins.current.push({
          x,
          y,
          text: `${(profile?.label ?? g.speciesId).replace(" study", "")} · ${g.members.length}`,
        });
      }
      // Sellers in gold, merchants on the road in copper.
      const reachX = (size / 2 - 4) * extent / size, reachY = (height / 2 - 4) * extent / size;
      for (const t of runtime.engine.traders((_, at) => Math.abs(at.x - origin.x) <= reachX && Math.abs(at.y - origin.y) <= reachY)) {
        const x = ((t.at.x - origin.x) * size) / extent + size / 2,
          y = ((t.at.y - origin.y) * size) / extent + height / 2;
        ctx.fillStyle = "#1a1410";
        ctx.beginPath();
        ctx.arc(x, y, large ? 4.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = t.merchant ? "#d9824a" : "#f2cf6b";
        ctx.beginPath();
        ctx.arc(x, y, large ? 3.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
        const line = runtime.engine.tradeLine(t.actor.id);
        pins.current.push({ x, y, text: `${t.actor.name.split(" ")[0]}, ${t.actor.role.toLowerCase()}${line ? ` · ${line.replace(/^Sells/, "sells")}` : ""}` });
      }
    };
    redraw.current = draw;
    draw();
  }, [
    world,
    p.x,
    p.y,
    origin.x,
    origin.y,
    size,
    height,
    extent,
    large,
    regional,
    places,
    revision,
    route?.x,
    route?.y,
    highlight?.pos.x,
    highlight?.pos.y,
    skyKey,
  ]);
  return (
    <span className="minimap-frame">
      <canvas
        ref={ref}
        width={size}
        height={height}
        className={large ? "large-map" : "minimap"}
        aria-label="Map derived from the generated regional plan"
        onMouseMove={(event) => {
          const r = event.currentTarget.getBoundingClientRect();
          const sx = size / r.width,
            sy = height / r.height;
          const x = (event.clientX - r.left) * sx,
            y = (event.clientY - r.top) * sy;
          let best: (typeof pins.current)[number] | undefined,
            near = 9 * sx;
          for (const d of pins.current) {
            const dd = Math.hypot(d.x - x, d.y - y);
            if (dd < near) {
              near = dd;
              best = d;
            }
          }
          setPin(
            best
              ? { x: best.x / sx, y: best.y / sy, text: best.text }
              : undefined,
          );
        }}
        onMouseLeave={() => setPin(undefined)}
      />
      {(weather === "mist" || weather === "clouds") && (
        <span
          className="map-weather"
          data-weather={weather}
          aria-hidden="true"
        />
      )}
      {highlight && (() => {
        const rx = ((highlight.pos.x - origin.x) * size) / extent + size / 2;
        const ry = ((highlight.pos.y - origin.y) * size) / extent + height / 2;
        const x = Math.max(8, Math.min(size - 8, rx));
        const y = Math.max(8, Math.min(height - 8, ry));
        const off = rx < 8 || rx > size - 8 || ry < 8 || ry > height - 8;
        const deg = Math.round((Math.atan2(ry - y, rx - x) * 180) / Math.PI);
        return (
          <>
            <span
              className="map-beacon"
              data-off={off || undefined}
              style={{ left: `${(x / size) * 100}%`, top: `${(y / height) * 100}%`, ["--angle" as string]: `${deg}deg` }}
              aria-hidden="true"
            />
            <span className="map-highlight" title={highlight.detail ? `${highlight.label} · ${highlight.detail}` : highlight.label}>
              {highlight.label}
              {highlight.detail && <small> · {highlight.detail}</small>}
            </span>
          </>
        );
      })()}
      {pin && (
        <span className="map-pin" style={{ left: pin.x, top: pin.y }}>
          {pin.text}
        </span>
      )}
    </span>
  );
}

/** The map of a fair or a tomb as far as it has been walked: each area a room,
 * each way a line, and "?" for the areas not yet seen. */
export function AreaMap({ map }: { map: ComplexMap }) {
  const W = 256, H = 148;
  const xs = map.nodes.map((n) => n.x), ys = map.nodes.map((n) => n.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const here = map.nodes.find((n) => n.here);
  // The whole of a small complex; in a big one, the neighbourhood of where the player stands.
  const fit = Math.min(26, (W - 16) / (x1 - x0 + 1.6), (H - 30) / (y1 - y0 + 1.2)), step = Math.max(16, fit);
  const mid = fit < 16 && here ? here : { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  const at = (n: { x: number; y: number }) => ({ x: W / 2 + (n.x - mid.x) * step, y: (H - 16) / 2 + (n.y - mid.y) * step });
  return (
    <svg className="minimap" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`Map of ${map.title}`} shapeRendering="crispEdges">
      <rect x={-W} width={W * 3} height={H} fill="#1b1622" />
      {map.links.map(([a, b]) => {
        const p = at(map.nodes[a]), q = at(map.nodes[b]);
        return <line key={`${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#8a7a9c" strokeWidth={2} />;
      })}
      {map.nodes.map((n) => {
        const p = at(n), w = step * (n.small ? 0.66 : 1.5), h = step * (n.small ? 0.66 : 1.1);
        return (
          <g key={n.space}>
            <title>{n.seen ? n.name : "Not seen yet"}</title>
            <rect x={p.x - w / 2} y={p.y - h / 2} width={w} height={h} fill={n.seen ? "#cdbd9c" : "#2e2638"} stroke={n.here ? "#ffd166" : n.seen ? "#6a5a48" : "#7c6e90"} strokeWidth={n.here ? 2 : 1} strokeDasharray={n.seen ? undefined : "2 2"} />
            {!n.seen && <text x={p.x} y={p.y + 3} textAnchor="middle" fontFamily="Silkscreen, monospace" fontSize={8} fill="#b8a8cc">?</text>}
            {n.here && <rect x={p.x - 2} y={p.y - 2} width={4} height={4} fill="#c0392b" />}
          </g>
        );
      })}
      <rect x={-W} y={H - 16} width={W * 3} height={16} fill="#1b1622" />
      <text x={W / 2} y={H - 6} textAnchor="middle" fontFamily="Silkscreen, monospace" fontSize={8} fill="#fff2d8">{here ? here.name.toUpperCase() : ""}</text>
    </svg>
  );
}
