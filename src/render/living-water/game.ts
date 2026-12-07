import { drawScenery } from "./scenery";
import { defaults } from "./model";
import { rasterLivingWater, type LivingMask } from "./mask";
import Phaser from "phaser";
import type { TopographySample } from "../../core/topography";
import type { RenderResources } from "../resources";
import { addPixelTexture, own, releaseCanvas } from "../resources";
import { smallMemoryDevice } from "../../runtime/device";
import type { TerrainRegion } from "../terrain-region";
import { waterRamps } from "./surface";
import { bankStyle } from "./banks";
import { ecologyOrder, livingProfile, livingTints } from "./profile";
import { livingFragment, livingVertex } from "./shader";
import type { LightingId } from "../lighting";
import { lightingPreset } from "../lighting";
import { canvasStat } from "../canvas-stat";
import { inRoom } from "../crops";
import { beachTint } from "../habitat-raster";
const LUT = "living-water-colors-4";
const FLAT_BEND = "living-water-flat-bend";
const WATER = "LivingWater";
const patches = new WeakMap<Phaser.Scene, Set<Phaser.GameObjects.Image>>();

type WaterPatch = {
  originX: number;
  originY: number;
  ocean: number[];
  polish: number[];
  textures: Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper[];
  time: number;
  sun: number[];
  light: number[];
};

class WaterPipeline extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline {
  onBind(image?: Phaser.GameObjects.Image) {
    if (!image) return;
    // The next patch uses its own mask, art, bends and world coordinates.
    this.flush();
    const p = image.pipelineData as WaterPatch;
    this.set2f("resolution", image.displayWidth, image.displayHeight);
    this.set2f("worldOrigin", p.originX, p.originY);
    this.set1f("waterTime", p.time);
    this.set3f("sun", p.sun[0], p.sun[1], p.sun[2]);
    this.set4fv("lightTint", p.light);
    this.set4fv("oceanParams", p.ocean);
    this.set4fv("polishParams", p.polish);
    this.set4f("bankParams", defaults.wetEdgeWidth, 0.75, defaults.bankGradientSteps, defaults.boundaryOpacity);
    this.set4f("waveParams", defaults.foamOpacity, defaults.foamWidth, defaults.foamBreakup, defaults.clarity);
    for (let i = 0; i < p.textures.length; i++) {
      this.set1i(`iChannel${i + 1}`, i + 1);
      this.bindTexture(p.textures[i], i + 1);
    }
    this.gl.activeTexture(this.gl.TEXTURE0);
  }
}

export function prepareLivingWater(scene: Phaser.Scene) {
  if (!usesLivingWater(scene)) return;
  const renderer = scene.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
  if (renderer.pipelines.has(WATER)) return;
  const start = performance.now();
  renderer.pipelines.add(WATER, new WaterPipeline({ game: scene.game, vertShader: livingVertex, fragShader: livingFragment }));
  scene.game.canvas.dataset.livingCompileMs = (performance.now() - start).toFixed(1);
}
let sequence = 0;
export function usesLivingWater(scene: Phaser.Scene) {
  return (
    scene.game.renderer.type === Phaser.WEBGL &&
    (scene as unknown as { options?: { waterRenderer?: string } }).options
      ?.waterRenderer === "living"
  );
}
function colors(scene: Phaser.Scene) {
  if (scene.textures.exists(LUT)) return;
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 200;
  const ctx = canvas.getContext("2d")!;
  const boundary =
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(defaults.boundaryColor.slice(i, i + 2), 16) *
            (1 - defaults.boundaryDarkness * 0.8),
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");
  // Rows: eight ecologies × five kinds (river, coast, lake, pond, creek),
  // then the frozen and red-clay sets. Columns 0-15 are the clear ramp and
  // bank tones, 16-31 the swamp counterpart; the shader mixes the two pairs
  // by a per-pixel murk value.
  // Rows 160-199 are the tinted waters by kind: silt, loess, clear, lagoon.
  for (let row = 0; row < 200; row++) {
    const kind = Math.floor((row % 40) / 8),
      ecology = row >= 160 ? "grassland" : ecologyOrder[row % 8],
      tint = row >= 160 ? livingTints[row % 8] : undefined;
    const cell = {
      height: 0,
      surface: "water" as const,
      waterVisual: {
        kind: (kind === 1 ? "sea" : kind === 2 || kind === 3 ? "lake" : "river") as "sea" | "lake" | "river",
        shoreWidth: kind === 3 ? 0.5 : kind === 4 ? 0.9 : 2,
        distance: -2,
        ecology,
        flow: [0, 1] as [number, number],
        frozenMargin: row < 160 && row % 80 >= 40,
        ...(tint === "lagoon" ? { reef: "lagoon" as const } : tint ? { tint } : {}),
      },
    };
    const swampHabitat = {
      ecology: "wetland" as const,
      colorway: "swamp" as const,
      kind: "hollow" as const,
      season: "summer",
      wet: 1,
      murk: 1,
      cover: 0.5,
      exposed: 0,
    };
    [false, true].forEach((swamp) => {
      const profile = livingProfile(swamp ? { ...cell, habitat: swampHabitat } : cell);
      if (row >= 80 && row < 160) {
        profile.customBankColors = false;
        profile.bankMaterial = "clay";
        profile.bankClimate = "desert";
      }
      const bank = bankStyle(profile);
      [
        ...waterRamps[profile.palette],
        bank.dry,
        bank.wet,
        bank.contact,
        boundary,
        [
          "#638451",
          "#42744a",
          "#526e53",
          "#277d58",
          "#527650",
          "#8c8754",
          "#b89464",
          "#afb9ab",
        ][row % 8],
      ].forEach((color, x) => {
        ctx.fillStyle = color;
        ctx.fillRect(x + (swamp ? 16 : 0), row, 1, 1);
      });
    });
  }
  scene.textures.addCanvas(LUT, canvas);
}
export function addLivingWater(
  scene: Phaser.Scene,
  sample: TopographySample,
  width: number,
  height: number,
  region: TerrainRegion | undefined,
  resources: RenderResources,
  prepared?: LivingMask,
) {
  const begin = performance.now();
  const polish = (
    scene as Phaser.Scene & { options: import("../appearance").RenderOptions }
  ).options.shorePolish;
  const mask =
    prepared ?? rasterLivingWater(sample, width, height, region, polish);
  if (!mask.count) return;
  const W = mask.width,
    H = mask.height,
    shift = 96;
  const displayWidth = width * 16, displayHeight = height * 16 + shift;
  const preview = W < displayWidth;
  colors(scene);
  const key = `living-water-mask-${sequence++}`;
  addPixelTexture(scene, key, W, H, mask.pixels);
  resources.textures.push(key);
  let artKey = "__DEFAULT", bendKey = FLAT_BEND;
  if (preview) {
    if (!scene.textures.exists(FLAT_BEND))
      addPixelTexture(scene, FLAT_BEND, 1, 1, new Uint8Array([128, 128, 0, 255]));
  } else {
    const art = document.createElement("canvas");
    art.width = W;
    art.height = H;
    const artCtx = art.getContext("2d", { willReadFrequently: true })!;
    drawScenery(
      artCtx,
      mask.items,
      { ...defaults, kind: "lake" },
      0,
      new Float32Array(384 * 256),
    );
    artKey = `${key}-art`;
    addPixelTexture(scene, artKey, W, H, artCtx.getImageData(0, 0, W, H).data);
    releaseCanvas(art);
    bendKey = `${key}-bends`;
    addPixelTexture(scene, bendKey, W, H, mask.bends);
    resources.textures.push(artKey, bendKey);
  }
  let tint: number[] | undefined;
  let frogs = 1;
  for (let y = 0; y < height && !tint; y += 2)
    for (let x = 0; x < width && !tint; x += 2) {
      const c = sample(x, y);
      if (c) tint = beachTint(c);
      if (c?.habitat?.season === "winter" && c.habitat.ecology !== "tropical-woodland") frogs = 0;
    }
  prepareLivingWater(scene);
  const data: WaterPatch = {
    originX: (region?.x ?? 0) * 16, originY: (region?.y ?? 0) * 16 - shift,
    ocean: [polish?.offshoreCalm ?? 0.95, ...(tint ?? [0, 0, 0])],
    polish: [polish?.enabled ? polish.blend : 0, polish?.enabled ? polish.ripples : 0, polish?.enabled ? 1 : 0, frogs],
    textures: [LUT, artKey, bendKey].map(k => scene.textures.getFrame(k).glTexture),
    time: 0, sun: [1, 1, 1], light: [1, 1, 1, 1],
  };
  const patch = own(resources, scene.add.image(displayWidth / 2, displayHeight / 2 - shift, key)
    .setDisplaySize(displayWidth, displayHeight)
    .setPipeline(WATER, data, false).setDepth(-9999));
  scene.game.canvas.dataset.livingPrepMs = (performance.now() - begin).toFixed(1);
  let set = patches.get(scene);
  if (!set) {
    set = new Set();
    patches.set(scene, set);
    scene.events.once("shutdown", () => patches.delete(scene));
  }
  patch.setData("shoreObjects", mask.items);
  // Open water only, not the bank the shader also paints: what a reflection
  // may show on. Skipped on small-memory devices where reflections are off.
  if (!preview && !smallMemoryDevice()) {
    const od = new Uint8ClampedArray(W * H * 4);
    for (let i = 0; i < W * H; i++)
      if (mask.pixels[i * 4 + 1] > 0 && mask.pixels[i * 4] >= 128) od[i * 4 + 3] = 255;
    const openKey = `${key}-open`;
    addPixelTexture(scene, openKey, W, H, od);
    resources.textures.push(openKey);
    patch.setData("openWater", openKey);
  }
  patch.setData("waterTiles", Math.ceil(mask.count / 256));
  patch.setData("waterPreview", preview);
  set.add(patch);
  patch.once("destroy", () => set!.delete(patch));
  return patch;
}
export function updateLivingWater(
  scene: Phaser.Scene,
  time: number,
  phase: LightingId,
  freeze: boolean,
  tint?: number,
  sunStrength = 1,
) {
  const start = performance.now(),
    color = lightingPreset(phase).tint,
    set = patches.get(scene);
  if (!set) return;
  const sun = [0, 2, 4].map(i => parseInt(color.slice(i, i + 2), 16) / 255);
  const lightTint =
    tint !== undefined
      ? [((tint >> 16) & 255) / 255, ((tint >> 8) & 255) / 255, (tint & 255) / 255, sunStrength]
      : [...sun, phase === "night" ? 0 : sunStrength];
  const view = scene.cameras.main.worldView;
  // Rooms are drawn near the world origin, over whatever water is there.
  const indoors = inRoom(scene);
  let visible = 0,
    tiles = 0, previewPatches = 0, previewTiles = 0;
  for (const patch of set) {
    const inView =
      !indoors &&
      patch.x + patch.displayWidth / 2 > view.x &&
      patch.x - patch.displayWidth / 2 < view.right &&
      patch.y + patch.displayHeight / 2 > view.y &&
      patch.y - patch.displayHeight / 2 < view.bottom;
    patch.setVisible(inView);
    if (!inView) continue;
    visible++;
    tiles += patch.getData("waterTiles");
    if (patch.getData("waterPreview")) {
      previewPatches++;
      previewTiles += patch.getData("waterTiles");
    }
    const data = patch.pipelineData as WaterPatch;
    data.time = freeze ? 0 : time / 1000;
    data.sun = sun;
    data.light = lightTint;
  }
  const canvas = scene.game.canvas;
  canvasStat(canvas, "waterRenderer", "living-c");
  canvasStat(canvas, "waterTiles", tiles);
  canvasStat(canvas, "waterMotifs", 0);
  canvasStat(canvas, "waterPatches", visible);
  canvasStat(canvas, "waterPreviewPatches", previewPatches);
  canvasStat(canvas, "waterPreviewTiles", previewTiles);
  canvasStat(canvas, "waterFrame", freeze ? 0 : Math.floor(time / 100));
  // One decimal: finer than that and the value changes every frame.
  canvasStat(canvas, "waterUpdateMs", (performance.now() - start).toFixed(1));
}

/** A mask of the open water under a world point, for clipping what is drawn
 * on the water to the water. Built once per water chunk. */
export function openWaterMask(scene: Phaser.Scene, x: number, y: number) {
  for (const patch of patches.get(scene) ?? []) {
    if (patch.getData("waterPreview")) continue;
    const left = patch.x - patch.width / 2,
      top = patch.y - patch.height / 2;
    if (x < left || y < top || x >= left + patch.width || y >= top + patch.height) continue;
    let mask = patch.getData("openMask") as Phaser.Display.Masks.BitmapMask | undefined;
    if (!mask) {
      const openWater = patch.getData("openWater") as string | undefined;
      if (!openWater) return undefined;
      const image = scene.make.image({ x: patch.x, y: patch.y, key: openWater }, false);
      mask = image.createBitmapMask();
      patch.setData("openMask", mask);
      patch.once("destroy", () => {
        mask!.destroy();
        image.destroy();
      });
    }
    return mask;
  }
  return undefined;
}
