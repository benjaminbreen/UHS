import * as THREE from "three";
import type { TopographyCell, TopographySample } from "../../core/topography";
import { QUAY_APRON, waterDistance } from "../../core/water-field";
import { acrossQuayStreet, AROUND, enclosed, quayStreet, quayStreetMargin, riverWalk, walkMargin } from "../paving-edge";
import { soils } from "../habitat-soils";
import { beachTint } from "../habitat-raster";
import { lampGlsl, lampUniforms, shared } from "./clay";
import { pavings, PAVINGS, type Paving } from "./pavings";
import { noise } from "./pixels";
import { elevation, reliefOf, sameGround, TIER } from "./relief";
import { froth, groundSwatches } from "./swatch";
import { laidHeight, paveAt, quayDistance } from "./streets";
import { surfGlsl, surfUniforms, waterSheet, waterUniforms } from "./water";

/** Tiles on a chunk's side, and mesh vertices per tile. */
export const CHUNK = 16;
const FINE = 4, TEXELS = 8;
const PAD = 4;

export type Land = { sample: TopographySample; season: string };
type RGB = [number, number, number];

const EARTH: RGB = [0.45, 0.285, 0.145], SAND: RGB = [0.76, 0.6, 0.36], SOIL: RGB = [0.3, 0.165, 0.085];
/** How open ground looks in one kind of country. */
type Sward = { turf: RGB; /** What shows through it in soft patches, and how much. */ patch: RGB; much: number; /** Wind-laid bands, for sand. */ dune?: number; /** Cracks: baked mud, or frost working at the soil. */ crack?: number; /** Fallen leaves; below nothing, standing puddles. */ litter?: number };
const SWARDS: Record<string, Sward> = {
  default: { turf: [0.125, 0.3, 0.062], patch: [0.235, 0.4, 0.085], much: 0.85 },
  "temperate-woodland": { turf: [0.115, 0.28, 0.062], patch: [0.21, 0.375, 0.08], much: 0.8, litter: 0.1 },
  grassland: { turf: [0.2, 0.34, 0.07], patch: [0.36, 0.42, 0.11], much: 0.85 },
  "tropical-woodland": { turf: [0.058, 0.225, 0.055], patch: [0.13, 0.32, 0.06], much: 0.75, litter: 0.3 },
  "boreal-woodland": { turf: [0.1, 0.215, 0.09], patch: [0.21, 0.27, 0.07], much: 0.9, litter: 0.24 },
  tundra: { turf: [0.2, 0.255, 0.11], patch: [0.34, 0.15, 0.075], much: 0.7, crack: 0.5 },
  wetland: { turf: [0.085, 0.235, 0.07], patch: [0.12, 0.17, 0.06], much: 0.8, litter: -0.7 },
  "dry-scrub": { turf: [0.29, 0.31, 0.115], patch: [0.5, 0.41, 0.22], much: 0.75 },
  savanna: { turf: [0.375, 0.27, 0.062], patch: [0.42, 0.165, 0.06], much: 0.95 },
  desert: { turf: [0.72, 0.5, 0.25], patch: [0.6, 0.4, 0.2], much: 0.4, dune: 1 },
};
/** Colourways that change the ground and not only what grows on it. */
const REGIONS: Record<string, Partial<Sward>> = {
  sahara: { turf: [0.8, 0.55, 0.25], patch: [0.7, 0.45, 0.2] }, "red-earth": { turf: [0.6, 0.235, 0.09], patch: [0.46, 0.17, 0.07] }, kalahari: { turf: [0.64, 0.31, 0.135], patch: [0.52, 0.37, 0.14] },
  sonoran: { turf: [0.62, 0.42, 0.23], patch: [0.5, 0.32, 0.18], dune: 0.35 }, atacama: { turf: [0.52, 0.39, 0.28], patch: [0.44, 0.33, 0.25], dune: 0.25, crack: 0.8 }, highland: { turf: [0.5, 0.4, 0.24], patch: [0.34, 0.34, 0.16], dune: 0.1 },
  prairie: { turf: [0.24, 0.36, 0.075], patch: [0.44, 0.42, 0.12] }, steppe: { turf: [0.38, 0.38, 0.13], patch: [0.52, 0.45, 0.2] }, pampas: { turf: [0.22, 0.38, 0.09], patch: [0.42, 0.45, 0.14] }, loess: { turf: [0.3, 0.33, 0.1], patch: [0.6, 0.44, 0.22] },
  sahel: { turf: [0.5, 0.37, 0.15], patch: [0.58, 0.3, 0.125] }, cerrado: { turf: [0.36, 0.38, 0.1], patch: [0.5, 0.24, 0.1] }, eucalypt: { turf: [0.3, 0.31, 0.12], patch: [0.46, 0.28, 0.13], litter: 0.3 }, mallee: { turf: [0.4, 0.33, 0.13], patch: [0.56, 0.26, 0.11] },
  monsoon: { turf: [0.1, 0.27, 0.06], patch: [0.28, 0.34, 0.09] }, "oak-hickory": { litter: 0.22 }, "east-asian": { turf: [0.11, 0.28, 0.07] }, "southern-beech": { turf: [0.09, 0.25, 0.075], litter: 0.2 }, conifer: { litter: 0.35 }, redwood: { turf: [0.085, 0.2, 0.06], patch: [0.24, 0.14, 0.07], litter: 0.5 }, larch: { patch: [0.36, 0.3, 0.09] },
  alpine: { turf: [0.17, 0.34, 0.09], patch: [0.29, 0.35, 0.15], crack: 0 }, polar: { turf: [0.27, 0.27, 0.16], patch: [0.34, 0.22, 0.12], crack: 0.7 }, montane: { turf: [0.14, 0.3, 0.09], patch: [0.26, 0.32, 0.12] }, bog: { turf: [0.2, 0.22, 0.075], patch: [0.3, 0.12, 0.06], litter: -0.8 }, mangrove: { patch: [0.2, 0.15, 0.085], litter: -0.6 }, swamp: { turf: [0.09, 0.2, 0.06], litter: -0.85 },
};
/** Ground that is its own thing whatever grows round it. */
const SCAPES: Partial<Record<string, Partial<Sward>>> = {
  lava: { turf: [0.045, 0.043, 0.052], patch: [0.1, 0.088, 0.092], much: 0.9, crack: 1, dune: 0, litter: 0 }, cinder: { turf: [0.075, 0.06, 0.062], patch: [0.17, 0.075, 0.055], much: 0.8, crack: 0, dune: 0, litter: 0 }, scree: { turf: [0.34, 0.325, 0.31], patch: [0.25, 0.24, 0.23], much: 0.8, crack: 0.3, dune: 0, litter: 0 },
  glacier: { turf: [0.7, 0.82, 0.92], patch: [0.36, 0.62, 0.8], much: 0.6, crack: 0.6, dune: 0, litter: 0 }, pan: { turf: [0.7, 0.64, 0.54], patch: [0.78, 0.75, 0.68], much: 0.8, crack: 1, dune: 0, litter: 0 }, outcrop: { turf: [0.42, 0.38, 0.33], patch: [0.3, 0.29, 0.2], much: 0.7, crack: 0.8, dune: 0, litter: 0 }, pavement: { turf: [0.56, 0.54, 0.48], patch: [0.32, 0.38, 0.2], much: 0.4, crack: 1, dune: 0, litter: 0 }, "gravel-bar": { turf: [0.42, 0.39, 0.35], patch: [0.33, 0.31, 0.28], much: 0.7, dune: 0, litter: 0 },
};
const mix3 = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const swards = new Map<string, Required<Sward>>();
export function swardOf(c: TopographyCell | undefined, season: string) {
  const h = c?.habitat, eco = h?.ecology ?? c?.biome ?? "";
  // Cured grasses last until the rains. Keep wet banks green and cache a finite set of mixes.
  const dry = h?.rainSeasonBlooms ? (season === "summer" ? 0 : season === "autumn" ? 0.32 : 1)
    : h?.dry ? (season === "summer" ? 1 : season === "autumn" ? 0.78 : 0.23) : 0;
  const straw = Math.round(12 * dry * (1 - Math.min(1, (h?.wet ?? 0) * 1.5)) * (1 - 0.48 * (h?.lushness ?? 0)));
  const id = `${eco}:${h?.colorway}:${c?.surface}:${season}:${c?.landscape?.kind}:${straw}`;
  let s = swards.get(id);
  if (!s) {
    s = { dune: 0, crack: 0, litter: 0, ...(SWARDS[eco] ?? SWARDS.default), ...REGIONS[c?.habitat?.colorway ?? ""] } as Required<Sward>;
    const shift = (to: RGB, t: number) => { s!.turf = mix3(s!.turf, to, t); s!.patch = mix3(s!.patch, to, t * 0.8); };
    const own = SCAPES[c?.landscape?.kind ?? ""];
    if (own) { Object.assign(s, own); swards.set(id, s); return s; }
    if (c?.surface === "dry") shift([0.5, 0.46, 0.14], 0.5);
    if (c?.surface === "damp") shift([0.07, 0.27, 0.08], 0.45);
    if (eco !== "desert") {
      if (season === "autumn") { shift([0.5, 0.4, 0.1], /tropical|savanna/.test(eco) ? 0.05 : 0.28); if (/temperate|boreal/.test(eco)) s.litter = Math.max(s.litter, 0.55); }
      if (season === "winter") shift([0.5, 0.48, 0.24], /tropical|savanna/.test(eco) ? 0 : 0.35);
      if (season === "spring" && !straw) shift([0.2, 0.36, 0.087], 0.19);
      if (straw) {
        s.turf = mix3(s.turf, [0.43, 0.335, 0.13], straw / 13);
        s.patch = mix3(s.patch, [0.58, 0.39, 0.185], straw / 12);
      }
    }
    swards.set(id, s);
  }
  return s;
}
export const turfColour = (c: TopographyCell | undefined, season: string): RGB => swardOf(c, season).turf;
const sands = new Map<string, THREE.Color>();
/** Beach sand is ground-down coast: shell white on a reef, black under basalt, grey shingle in the north. */
export function sandColour(c: TopographyCell | undefined) {
  const eco = c?.habitat?.ecology ?? "", id = `${c?.rock}:${eco}:${c?.habitat?.colorway}:${c?.waterVisual?.kind}:${c?.surface}`;
  let s = sands.get(id);
  if (!s) {
    const t = c && beachTint(c.surface === "water" ? { ...c, surface: "sand" } : c);
    s = t ? new THREE.Color().setRGB(Math.min(1, (t[0] * 218) / 255), Math.min(1, (t[1] * 192) / 255), Math.min(1, (t[2] * 142) / 255), THREE.SRGBColorSpace) : new THREE.Color(...SAND);
    if (eco === "desert") s.setRGB(...swardOf(c, "summer").turf);
    if (/tundra|boreal/.test(eco)) s.lerp(new THREE.Color("#a3a5a6"), 0.62);
    sands.set(id, s);
  }
  return s;
}
const isPaved = (c: TopographyCell) => c.feature === "paving" || (!!c.streetMaterial && !/earth|dirt|soil|mud|sand|clay|gravel/.test(String(c.streetMaterial))) || c.waterVisual?.quay !== undefined && c.surface !== "water";
const dirts = new Map<string, THREE.Color>();
/** Bare earth: red on laterite, pale on loess, black in the fens. */
export function soilColour(c: TopographyCell | undefined) {
  const id = `${c?.habitat?.ecology}:${c?.habitat?.colorway}`;
  let e = dirts.get(id);
  if (!e) {
    const ramp = (soils as Record<string, number[][]>)[id]?.[2];
    e = ramp ? new THREE.Color().setRGB(ramp[0] / 255, ramp[1] / 255, ramp[2] / 255, THREE.SRGBColorSpace) : new THREE.Color(...EARTH);
    if (ramp) { const h = e.getHSL({ h: 0, s: 0, l: 0 }); e.setHSL(h.h, Math.min(0.72, h.s * 1.25), h.l * 0.86).lerp(new THREE.Color(...EARTH), 0.25); }
    dirts.set(id, e);
  }
  return e;
}
/** What a country road is surfaced with, where one is. */
const roadway = (c: TopographyCell, x: number, z: number): Paving | undefined => { const s = c.pathArt?.find((q) => { const dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], t = Math.max(0, Math.min(1, ((x - q.a[0]) * dx + (z - q.a[1]) * dy) / (dx * dx + dy * dy || 1))); return !!q.paved && Math.hypot(x - q.a[0] - dx * t, z - q.a[1] - dy * t) < q.radius; }); return s && (s.paved === "gravel" ? "macadam" : "asphalt"); };
/** How far inside a quay's paving a point lies, where that edge follows the water and not the cells. */
export function quayMargin(near: TopographySample, x: number, z: number) {
  const c = near(Math.floor(x), Math.floor(z));
  return c?.waterVisual?.quay && !c.waterVisual.embanked && c.feature !== "paving" && c.surface !== "water" && !c.bridge ? QUAY_APRON - waterDistance(near, x, z) : walkMargin(near, x, z) ?? quayStreetMargin(near, x, z);
}
/** The paving round a one-cell slot, which closes over it. */
const slot = (near: TopographySample, x: number, z: number) => enclosed(near, x, z) ? AROUND.slice(0, 4).map(([i, j]) => near(x + i, z + j)).find((n) => n?.feature === "paving") : undefined;
/** The paving at a point, whichever cell it belongs to. */
function paverAt(near: TopographySample, x: number, z: number): Paving {
  const tx = Math.floor(x), tz = Math.floor(z), c = near(tx, tz)!, walk = !isPaved(c) && (slot(near, tx, tz) ?? AROUND.map(([i, j]) => near(tx + i, tz + j)).find((n) => riverWalk(n) || quayStreet(n)));
  const over = acrossQuayStreet(near, x, z);
  return (over ? paveAt(over, x, z) : isPaved(c) ? paveAt(c, x, z) : walk ? paveAt(walk, x, z) : roadway(c, x, z)) ?? "slab";
}
/** What the ground is at a point, with the wander its edges are drawn with. */
export function layAt(near: TopographySample, x: number, z: number): [number, number, number, number] {
  const margin = quayMargin(near, x, z);
  if (acrossQuayStreet(near, x, z) || (margin !== undefined ? margin > 0 : slot(near, Math.floor(x), Math.floor(z)))) return [0, 1, 0, 0];
  if (margin !== undefined && isPaved(near(Math.floor(x), Math.floor(z))!)) return [0, 0, 0, 0];
  const straight = near(Math.floor(x), Math.floor(z)), kept = straight?.pathArt?.length || straight?.surface === "soil" || straight?.pavement, far = kept ? 0.5 : 1.5, wx = x + (noise(x * 0.9, z * 0.9, 21) - 0.5) * 0.5 + (noise(x * 0.34, z * 0.34, 23) - 0.5) * (far - 0.5), wz = z + (noise(x * 0.9, z * 0.9, 22) - 0.5) * 0.5 + (noise(x * 0.34, z * 0.34, 24) - 0.5) * (far - 0.5);
  if (straight && (isPaved(straight) || straight.field)) return laid(straight, x, z);
  const own = near(Math.floor(wx), Math.floor(wz));
  return earthOrTurf(own) ? trodden(near, wx, wz, own!) : laid(own, wx, wz);
}
const earthOrTurf = (c?: TopographyCell) => !!c && (c.surface === "soil" || c.surface === "grass" || c.surface === "damp" || c.surface === "dry") && !c.pathArt?.length && !c.ramp && !c.feature && !c.field && !isPaved(c);
/** Bare earth is known a tile at a time; eased over its neighbours, a yard has a worn edge and not a staircase. */
function trodden(near: TopographySample, x: number, z: number, own: TopographyCell): [number, number, number, number] {
  const cx = Math.floor(x), cz = Math.floor(z), fx = x - cx - 0.5, fz = z - cz - 0.5, w = (f: number, i: number) => (i ? 0.5 * (0.5 + i * f) ** 2 : 0.75 - f * f);
  let bare = 0, all = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = i || j ? near(cx + i, cz + j) : own; if (!earthOrTurf(c)) continue; const k = w(fx, i) * w(fz, j); all += k; if (c!.surface === "soil") bare += k; }
  bare /= all || 1;
  return bare > 0.5 ? [1, 0, 0, 0] : [Math.max(own.surface === "soil" ? 0.3 : 0, Math.max(0, (own.groundWear ?? 0) - 0.15) * 1.1, bare * 0.6), 0, 0, 0];
}
/** What is laid on a cell: r earth, g paving, b sand, a tilled soil. */
function laid(c: TopographyCell | undefined, x: number, z: number): [number, number, number, number] {
  if (!c) return [0, 0, 0, 0];
  if (c.ramp && c.surface !== "sand") return [1, 0, 0, 0];
  if (c.feature === "field" || c.field) return c.field?.garden || c.surface === "soil" || c.field ? [0, 0, 0, 1] : [0, 0, 0, 0];
  if (isPaved(c)) return paveAt(c, x, z) ? [0, 1, 0, 0] : [0.9, 0, 0, 0];
  for (const s of c.pathArt ?? []) {
    const [ax, ay] = s.a, dx = s.b[0] - ax, dy = s.b[1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - ay) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(x - ax - dx * t, z - ay - dy * t);
    if (d < s.radius) return s.paved && d < s.radius - 0.12 ? [0, 1, 0, 0] : [1, 0, 0, 0];
  }
  // The bed is what the beach is made of, and shows wherever the waterline misses the tile.
  if (c.surface === "sand" || (c.waterVisual?.kind === "sea" && (c.surface === "water" || c.surface === "gravel"))) return [0, 0, 1, 0];
  if (c.surface === "gravel" || c.surface === "water") return [0.8, 0, 0.2, 0];
  if (c.surface === "soil") return [1, 0, 0, 0];
  return [Math.max(0, (c.groundWear ?? 0) - 0.15) * 1.1, 0, 0, 0];
}

const swatches = { value: undefined as ReturnType<typeof groundSwatches> | undefined };
const tints = { uSoil: { value: new THREE.Color(...SOIL) } };

function groundMaterial(splat: THREE.Texture, laid?: { slots: THREE.Texture; layers: number[] }) {
  const s = (swatches.value ??= groundSwatches());
  const pave = laid && pavings(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.55 });
  m.onBeforeCompile = (sh) => {
    waterUniforms.tFroth.value ??= froth();
    Object.assign(sh.uniforms, shared, lampUniforms, tints, surfUniforms, { tFroth: waterUniforms.tFroth }, {
      tSplat: { value: splat }, tTurf: { value: s.turf.map }, tTurfN: { value: s.turf.relief }, tEarth: { value: s.earth.map }, tEarthN: { value: s.earth.relief },
      ...(laid && { tSlots: { value: laid.slots }, uLayers: { value: laid.layers }, tPave: { value: pave!.map }, tPaveN: { value: pave!.relief } }),
    });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 plot; attribute vec3 sand, strand, under, dirt; varying vec3 vDirt; attribute vec4 lie; varying vec3 vSand, vStrand, vUnder; varying vec4 vLie; varying vec2 vPlot; varying vec3 vWorld; varying vec3 vSlope;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlot = plot; vDirt = dirt; vSand = sand; vStrand = strand; vUnder = under; vLie = lie; vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz; vSlope = normal;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      uniform sampler2D tFroth, tSplat, tTurf, tTurfN, tEarth, tEarthN; ${laid ? "uniform sampler2D tSlots; uniform highp sampler2DArray tPave, tPaveN; uniform float uLayers[4];" : ""}
      uniform vec3 uSoil; varying vec3 vDirt; uniform float uSnow, uWet, uTime;
      varying vec2 vPlot; varying vec3 vWorld; varying vec3 vSlope; varying vec3 vSand, vStrand, vUnder; varying vec4 vLie;
      vec3 gBump; float gRough; float gGlint = 0.0;
      ${surfGlsl}
      /** Bands with one crisp edge and one that fades, wandering across the ground. 0 in the lee, 1 on the crest. */
      float dune(vec2 g) { float s = dot(g, vec2(0.12, 0.31)) + 1.9 * (texture2D(tFroth, g * 0.013).b + 0.35 * texture2D(tFroth, g * 0.041).b); float f = fract(s); return smoothstep(0.0, 0.05, f) * (1.0 - smoothstep(0.3, 1.0, f)); }
      ${lampGlsl}`)
      .replace("#include <emissivemap_fragment>", "if (uLamps > 0) totalEmissiveRadiance += lamplight(vWorld, normal, diffuseColor.rgb); totalEmissiveRadiance += vec3(1.0) * gGlint * 2.4;")
      .replace("#include <color_fragment>", `
        vec2 g = vWorld.xz;
        vec4 lay = texture2D(tSplat, vPlot);
        vec3 slope = normalize(vSlope);
        float fuzz = (texture2D(tTurfN, g * 0.21).a - 0.5) * 0.34 + (texture2D(tEarthN, g * 0.53).a - 0.5) * 0.2;
        vec4 w = smoothstep(vec4(0.44), vec4(0.56), lay + fuzz * vec4(1.0, 0.35, 1.0, 0.5));
        // Whatever grows on the bank gives way to bare bed under the water.
        w.r = max(w.r, smoothstep(-0.14, 0.06, vStrand.x) * (1.0 - max(w.b, w.g)));
        // Broad soft patches under a fine nap: a lawn is smooth from here, and never one green.
        vec4 fr1 = texture2D(tFroth, g * 0.026 + 0.3), fr2 = texture2D(tFroth, g * 0.071 + 0.6);
        float drift1 = fr1.b, wisp = texture2D(tTurf, g * 0.16).g, bald = smoothstep(0.4, 0.66, drift1 * 0.62 + fr2.b * 0.42) * vLie.y;
        vec3 turf = mix(vColor, vUnder, bald) * (0.70 + 0.38 * wisp) * (0.87 + 0.26 * fr2.b);
        // Deeper and cooler in the hollows of its own nap, flecked with blades that catch the light.
        { float fleck = texture2D(tTurf, g * 0.47 + 0.3).g, l = dot(turf, vec3(0.3, 0.59, 0.11)); turf = mix(vec3(l), turf, 0.84) * mix(vec3(0.83, 0.82, 0.84), vec3(1.09, 1.015, 0.91), smoothstep(0.3, 0.7, fr1.b * 0.55 + fr2.b * 0.45)) * (0.78 + 0.39 * fleck); }
        vec3 bump = texture2D(tTurfN, g * 0.3).xyz * 2.0 - 1.0; bump.xy *= 0.45;
        vec3 c = turf; gRough = 0.88;
        if (vLie.x > 0.01 && w.b < 0.99) { float s = dune(g); c *= mix(vec3(1.0), mix(vec3(0.74, 0.72, 0.66), vec3(1.07, 1.06, 1.03), s), vLie.x); }
        if (vLie.z > 0.01) { float crack = smoothstep(0.62, 0.95, texture2D(tFroth, g * 0.085 + (fr2.b - 0.5) * 0.06).r) * vLie.z; c *= 1.0 - crack * 0.42; bump.xy *= 1.0 + crack; }
        // Leaves, each in its own cell of ground and turned its own way.
        if (vLie.w > 0.01) for (int q = 0; q < 2; q++) { vec2 p = g * (3.1 + float(q) * 1.3) + float(q) * 4.7, at = floor(p); float who = sh(vec3(at, 11.0 + float(q))); if (who > vLie.w * (0.4 + 0.9 * fr2.b)) continue; float spin = who * 97.0; vec2 o = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * (fract(p) - 0.5 - 0.3 * (vec2(sh(vec3(at, 2.0)), sh(vec3(at, 3.0))) - 0.5)); float leaf = (1.0 - smoothstep(-0.08, 0.075, length(o * vec2(1.0, 2.1 + 3.0 * abs(o.x))) - 0.2)), hue = sh(vec3(at, 5.0)); c = mix(c, mix(vec3(0.3, 0.13, 0.045), vec3(0.62, 0.36, 0.09), hue) * (0.8 + 0.5 * (1.0 - smoothstep(0.0, 0.03, abs(o.y)))), leaf * (1.0 - w.r) * (0.38 + 0.38 * smoothstep(0.42, 0.68, drift1))); }
        // Standing water in rich low ground.
        if (vLie.w < -0.01) { float pool = smoothstep(0.62, 0.66, drift1 * 0.5 + fr2.b * 0.55 - (1.0 + vLie.w) * 0.1) * (1.0 - w.r) * (1.0 - w.g), brim = smoothstep(0.56, 0.62, drift1 * 0.5 + fr2.b * 0.55 - (1.0 + vLie.w) * 0.1); c = mix(c, vec3(0.1, 0.085, 0.045), (brim - pool) * 0.6 * (1.0 - w.r)); c = mix(c, vec3(0.045, 0.1, 0.095), pool); gRough = mix(gRough, 0.06, pool); bump = mix(bump, vec3(0.0, 0.0, 1.0), pool); }
        vec3 earthy = texture2D(tEarth, g * 0.14).rgb; vec3 earthN = texture2D(tEarthN, g * 0.14).xyz * 2.0 - 1.0;
        // Turf stands a little proud of a path: a darker lip, then the worn edge catching light.
        float lip = smoothstep(0.24, 0.46, lay.r + fuzz) * (1.0 - w.r);
        c *= 1.0 - lip * vec3(0.32, 0.29, 0.34);
        float inner = 1.0 - smoothstep(0.5, 0.86, lay.r + fuzz);
        // Trodden middles pale, damp edges darken, and a few wheel-worn streaks between.
        earthy *= (0.74 + 0.36 * texture2D(tEarth, g * 0.047 + 0.2).r) * (0.76 + 0.34 * texture2D(tEarth, g * 0.41 + 0.6).r);
        // Dust lies pale and warm on the rises; the hollows hold damp, darker and less yellow.
        { float hollow = (1.0 - smoothstep(0.3, 0.62, fr1.b * 0.55 + fr2.b * 0.45)); earthy *= mix(vec3(1.0), vec3(0.6, 0.6, 0.66), hollow); }
        // Sand: broad bands the wind laid, fine ripples between, and what the last waves wetted.
        float soak = 0.0;
        if (w.b > 0.0 || vStrand.x > -2.2) {
          float ragged = fr2.b, dry = (1.0 - smoothstep(-2.4, -0.8, vStrand.x)), blown = sin(dot(g, vec2(5.2, 9.4)) + ragged * 9.0) * dry, band = dune(g);
          vec3 sandy = vSand * mix(vec3(0.84, 0.87, 0.92), earthy / 0.8, 0.16) * (0.95 + 0.1 * ragged + blown * 0.022);
          sandy *= mix(vec3(1.0), mix(vec3(0.79, 0.77, 0.67), vec3(1.05, 1.04, 1.02), band), dry * 0.85);
          c = mix(c, sandy, w.b); bump = mix(bump, normalize(vec3(earthN.xy * 0.2 + vec2(0.48, 0.86) * cos(dot(g, vec2(5.2, 9.4)) + ragged * 9.0) * 0.12 * dry, 1.0)), w.b);
          soak = smoothstep(-0.5, -0.05, vStrand.x) * mix(0.35, 0.8, w.b);
          if (vStrand.y > 0.02 && vStrand.x > -2.2) {
            float ph = phase(0.0, bulge(g)), n = floor(ph), t = fract(ph), now = reachOf(n), then = reachOf(n - 1.0), up = now * run(t);
            soak = max(soak, max(smoothstep(-up - 0.1, -up + 0.04, vStrand.x), max(smoothstep(-then - 0.16, -then + 0.1, vStrand.x) * (0.72 - 0.4 * t), t > 0.27 ? smoothstep(-now - 0.16, -now + 0.1, vStrand.x) * (1.0 - 0.28 * t) : 0.0)) * vStrand.y * mix(0.4, 1.0, w.b));
          }
          c *= 1.0 - soak * vec3(0.4, 0.37, 0.31); gRough = mix(gRough, 0.2, soak * w.b);
        }
        c = mix(c, vDirt * earthy * (vec3(1.11) - inner * vec3(0.25, 0.3, 0.31)), w.r); bump = mix(bump, normalize(earthN * vec3(1.12, 1.12, 1.0) + vec3(texture2D(tEarthN, g * 0.41 + 0.6).xy * 1.2 - 0.6, 0.0)), w.r);
        float row = lay.a > 0.02 ? sin(vWorld.z * 12.566) : 0.0;
        c = mix(c, uSoil * earthy * (0.92 + row * 0.2), w.a); bump = mix(bump, normalize(earthN + vec3(0.0, cos(vWorld.z * 12.566) * 0.75, 0.0)), w.a);
        ${laid ? `{ vec2 p = g * 0.25, dx = dFdx(p), dy = dFdy(p); if (w.g > 0.0) { vec4 slot = texture2D(tSlots, vPlot); vec4 paved = vec4(0.0); vec3 rise = vec3(0.0); float all = 1e-4;
          // Where two pavings meet, stone interlocks with stone.
          for (int i = 0; i < 4; i++) if (slot[i] > 0.02) {
            float layer = uLayers[i], tint = 1.0;
            vec3 uv = vec3(p, layer);
            if (layer == ${PAVINGS.indexOf("brick")}.0) {
              // Shift whole courses along the mortar. Keep the derivatives from before the shift.
              float row = floor(g.y * 4.0);
              uv.x += floor(sh(vec3(row, 7.0, 9.0)) * 8.0) * 0.125;
              tint += (sh(vec3(floor(g.x * 2.0 + mod(row, 2.0) * 0.5), row, 29.0)) - 0.5) * 0.22;
            }
            vec4 n = textureGrad(tPaveN, uv, dx, dy), color = textureGrad(tPave, uv, dx, dy);
            if (layer == ${PAVINGS.indexOf("macadam")}.0 || layer == ${PAVINGS.indexOf("cobble")}.0 || layer == ${PAVINGS.indexOf("basalt")}.0 || layer == ${PAVINGS.indexOf("ballast")}.0) {
              float stoneMix = smoothstep(0.41, 0.59, fr2.b * 0.7 + fr1.r * 0.3);
              uv.xy = p * 1.27 + vec2(0.47, 0.23);
              n = mix(n, textureGrad(tPaveN, uv, dx * 1.27, dy * 1.27), stoneMix);
              color = mix(color, textureGrad(tPave, uv, dx * 1.27, dy * 1.27), stoneMix);
              if (layer == ${PAVINGS.indexOf("macadam")}.0) {
                float dust = smoothstep(0.36, 0.68, fr1.b * 0.45 + fr2.g * 0.55);
                n.xy = mix(n.xy, vec2(0.5), dust * 0.84);
                color.rgb = mix(color.rgb, vDirt * earthy, dust * 0.36);
              }
            }
            float k = slot[i] * smoothstep(0.3, 0.62, slot[i] + (n.a - 0.5) * 0.24);
            paved += color * vec4(vec3(tint), 1.0) * k; rise += (n.xyz * 2.0 - 1.0) * k; all += k;
          }
          paved = all > 0.01 ? paved / all : vec4(vDirt * earthy, 0.86); paved.rgb *= mix(vec3(0.87, 0.83, 0.8), vec3(1.05, 1.02, 0.98), smoothstep(0.28, 0.68, fr1.b * 0.6 + fr2.b * 0.4)); { float kerb = 1.0 - smoothstep(0.56, 0.92, lay.g + fuzz * 0.6); paved.rgb = mix(paved.rgb, vDirt * earthy, kerb * 0.62); } c = mix(c, paved.rgb, w.g); bump = mix(bump, normalize(rise / all + vec3(0.0, 0.0, 0.001)), w.g); gRough = mix(gRough, paved.a, w.g); } }` : ""}
        c *= 1.0 - 0.3 * (1.0 - smoothstep(0.35, 0.7, slope.y));
        // The ground is a stage: paler and quieter than whatever stands on it.
        c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 0.91) * vec3(1.22, 1.16, 1.09);
        float lying = max(uSnow, clamp(-vStrand.y, 0.0, 1.0)), drift = lying * smoothstep(0.5, 0.9, slope.y) * smoothstep(0.1, 0.6, lying + fuzz);
// Snow lies in long soft drifts, blue where they turn from the light, with a glint here and there.
        if (drift > 0.0) { float crest = dune(g * 1.15 + 7.0), deep = fr1.b * 0.5 + fr2.b * 0.5; vec3 laid = mix(vec3(0.27, 0.355, 0.62), vec3(0.6, 0.655, 0.745), clamp(0.1 + crest * 0.6 + deep * 0.5, 0.0, 1.0)); float full = drift * (1.0 - w.r * 0.2) * (1.0 - smoothstep(-0.7, -0.1, vStrand.x + (1.0 - max(vStrand.y, 0.0)) * -0.6)); c = mix(c, laid, full); bump = mix(bump, normalize(vec3((texture2D(tTurfN, g * 0.05).xy * 2.0 - 1.0) * 0.5 + (fr2.rg - 0.5) * 0.12, 1.0)), full); gRough = mix(gRough, 0.62, full);
          vec2 p = g * 9.0, at = floor(p); float who = sh(vec3(at, 21.0)); gGlint = step(0.965, who) * (1.0 - smoothstep(0.0, 0.22, length(fract(p) - 0.5))) * pow(max(0.0, sin(uTime * (0.6 + who * 3.0) + who * 900.0)), 12.0) * full; }
        c *= vStrand.z;
        c *= 1.0 - uWet * 0.15; gRough = mix(gRough, gRough * 0.62, uWet * (0.5 + 0.5 * max(w.r, w.g)));
        gBump = bump;
        diffuseColor.rgb = c;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gRough;")
      .replace("#include <normal_fragment_maps>", `
        { vec3 up = slope; vec3 tx = normalize(vec3(1.0, -up.x / max(up.y, 0.2), 0.0)), tz = normalize(vec3(0.0, -up.z / max(up.y, 0.2), 1.0));
          vec3 wn = normalize(up * max(gBump.z, 0.35) + (tx * gBump.x + tz * gBump.y) * 1.05);
          normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`);
  };
  m.customProgramCacheKey = () => `diorama-ground:${!!laid}`;
  return m;
}

/** The ground with nothing laid on it, and with paving. */
export const groundMats = [false, true].map((laid) => () => { const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); return groundMaterial(blank, laid ? { slots: blank, layers: [0, 0, 0, 0] } : undefined); });
const layers = new Map<string, THREE.Material>();
/** The ground's material where it is all one thing. */
export function groundLayer(lay: [number, number, number, number]) {
  const id = lay.join();
  let m = layers.get(id);
  if (!m) {
    const t = new THREE.DataTexture(new Uint8Array(lay.map((v) => v * 255)), 1, 1, THREE.RGBAFormat);
    t.needsUpdate = true;
    layers.set(id, (m = groundMaterial(t)));
  }
  return m;
}
/** A chunk's cells with a border, so a vertex never asks the world twice. */
export function* patch(sample: TopographySample, cx: number, cz: number) {
  const n = CHUNK + PAD * 2, cells: (TopographyCell | undefined)[] = [];
  for (let z = 0; z < n; z++) { for (let x = 0; x < n; x++) cells.push(sample(cx * CHUNK + x - PAD, cz * CHUNK + z - PAD)); if (z % 2) yield; }
  const near = (x: number, z: number) => {
    const i = x - cx * CHUNK + PAD, j = z - cz * CHUNK + PAD;
    return i < 0 || j < 0 || i >= n || j >= n ? sample(x, z) : cells[j * n + i];
  };
  sameGround(near, sample);
  return near;
}
const wet = (c?: TopographyCell) => !!c && (c.surface === "water" || !!c.bridge || !!c.pier) && !c.dryChannel;
/** Shore distance into the water, 0 or less on land. */
export function depthInto(near: TopographySample, x: number, z: number) {
  const c = near(Math.floor(x), Math.floor(z));
  return c?.waterVisual?.ice === "solid" ? -1 : dryQuay(c) ? Math.min(-0.02, bedDepth(near, x, z)) : bedDepth(near, x, z);
}
/** A quay's cells bear a walker to their edge, though its wall may cut across them. */
const dryQuay = (c?: TopographyCell) => !!c?.waterVisual?.quay && c.surface !== "water";
/** The same under ice that bears. */
function bedDepth(near: TopographySample, x: number, z: number) {
  const c = near(Math.floor(x), Math.floor(z));
  if (!c) return -1;
  if (!c.waterVisual) return wet(c) ? edgeDistance(near, x, z) : -1;
  if (c.waterVisual.kind === "canal" && !c.bridge) return softEdge(near, x, z);
  if (c.waterVisual.quay) return -quayDistance(near, x, z);
  return c.bridge || c.pier ? edgeDistance(near, x, z) : -waterDistance(near, x, z);
}
/** A dug channel's banks, rounded off where it turns by tiles. */
function softEdge(near: TopographySample, x: number, z: number) {
  const cx = Math.floor(x), cz = Math.floor(z), fx = x - cx - 0.5, fz = z - cz - 0.5, w = (f: number, i: number) => (i ? 0.5 * (0.5 + i * f) ** 2 : 0.75 - f * f);
  let v = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (wet(near(cx + i, cz + j))) v += w(fx, i) * w(fz, j);
  return (v - 0.46) * 1.9;
}
function edgeDistance(near: TopographySample, x: number, z: number) {
  let best = 3;
  const tx = Math.floor(x), tz = Math.floor(z);
  for (let j = -2; j <= 2; j++)
    for (let i = -2; i <= 2; i++) {
      const c = near(tx + i, tz + j);
      if (!c || wet(c)) continue;
      const dx = Math.max(tx + i - x, 0, x - tx - i - 1), dz = Math.max(tz + j - z, 0, z - tz - j - 1);
      best = Math.min(best, Math.hypot(dx, dz));
    }
  return best;
}
const ease = (t: number) => t * t * (3 - 2 * t);
/** How wide a natural shore slopes at a cell, and nothing at a quay, a cliff or a canal. */
function shelving(near: TopographySample, x: number, z: number) {
  const v = near(x, z)?.waterVisual;
  if (!v || v.quay || v.embanked || v.kind === "canal" || !reliefOf(near).level(x, z)) return 0;
  return v.kind === "sea" ? 3.6 : v.kind === "lake" ? 2 : 1.1;
}
/** How far lying snow covers a point: whole where it lies, feathering over the bare tiles beside it. */
function snowy(near: TopographySample, x: number, z: number) {
  let n = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (near(Math.floor(x + i * 0.9 - 1e-3), Math.floor(z + j * 0.9 - 1e-3))?.surface === "snow") n++;
  return Math.min(1, n / 5);
}
/** 1 at sea and 0 up a river, easing through the mouth between them. No wave runs up a quay. */
function seaward(near: TopographySample, x: number, z: number) {
  let sea = 0, all = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = near(Math.floor(x + i * 1.4), Math.floor(z + j * 1.4))?.waterVisual; if (v) { all++; sea += +(v.kind === "sea" && !v.quay); } }
  return all ? sea / all : 0;
}
/** The surface as modelled: steps fall sharply behind their rock, and water lies in a bed that beaches shelve into. */
export function surfaceHeight(near: TopographySample, x: number, z: number, mesh = false) {
  const relief = reliefOf(near), tx = Math.floor(x), tz = Math.floor(z);
  let y = relief.height(x, z, mesh);
  let d = bedDepth(near, x, z);
  if (!mesh && dryQuay(near(tx, tz))) d = -9;
  if (!mesh && d > 0 && near(tx, tz)?.waterVisual?.ice === "solid") return y - WATERLINE;
  if (d > -3.6 && near(tx, tz)?.waterVisual) {
    const cx = Math.floor(x - 0.5), cz = Math.floor(z - 0.5), qx = x - 0.5 - cx, qz = z - 0.5 - cz, w = (shelving(near, cx, cz) * (1 - qx) + shelving(near, cx + 1, cz) * qx) * (1 - qz) + (shelving(near, cx, cz + 1) * (1 - qx) + shelving(near, cx + 1, cz + 1) * qx) * qz, wide = Math.max(0.35, w);
    if (d > -wide) y -= WATERLINE * (d >= 0 ? 1 : w > 0.36 ? (1 + d / wide) ** 1.5 : ease(1 + d / wide));
    if (d > 0) y -= Math.min(1.1, d * (0.5 - 0.3 * seaward(near, x, z)));
  } else if (d > -0.35) y -= WATERLINE * ease(Math.min(1, (d + 0.35) / 0.35)) + Math.min(1.1, Math.max(0, d) * 0.5);
  y += laidHeight(near, x, z);
  // A lawn is never quite flat.
  if (d < -1 && near(tx, tz)?.surface === "grass" && relief.level(tx, tz)) y += (noise(x * 0.35, z * 0.35, 5) - 0.5) * 0.12 * Math.min(1, edgeOf(relief, tx, tz, x, z) * 1.5, Math.max(0, -d - 3.6 + (near(tx, tz)?.waterVisual ? 0 : 4)));
  return y;
}
/** How far a point is from any tile that is not level, up to one. */
function edgeOf(relief: ReturnType<typeof reliefOf>, tx: number, tz: number, x: number, z: number) {
  let best = 1;
  for (const [i, j, d] of [[1, 0, tx + 1 - x], [-1, 0, x - tx], [0, 1, tz + 1 - z], [0, -1, z - tz]] as const) if (d < best && !relief.level(tx + i, tz + j)) best = d;
  for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) if (!relief.level(tx + i, tz + j)) best = Math.min(best, Math.hypot(i > 0 ? tx + 1 - x : x - tx, j > 0 ? tz + 1 - z : z - tz));
  return best;
}
export { elevation, TIER };
/** How far water lies below the ground it is cut into. */
export const WATERLINE = 0.34;

const TRAITS = 16;
/** The ground's colours and habits at any point of a chunk, eased across several tiles so that no tile shows its edge. */
function blend(near: TopographySample, cx: number, cz: number, season: string) {
  const n = CHUNK + PAD * 2, x0 = cx * CHUNK - PAD, z0 = cz * CHUNK - PAD, out = new Float32Array(TRAITS);
  let a = new Float32Array(n * n * TRAITS);
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { const c = near(x0 + x, z0 + z), s = swardOf(c, season), g = sandColour(c), e = soilColour(c); a.set([...s.turf, ...s.patch, s.dune, s.much, s.crack, s.litter, g.r, g.g, g.b, e.r, e.g, e.b], (z * n + x) * TRAITS); }
  for (let pass = 0; pass < 4; pass++) {
    const b = new Float32Array(a.length), step = pass % 2 ? n : 1;
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { const i = z * n + x, at = pass % 2 ? z : x, l = at ? i - step : i, r = at < n - 1 ? i + step : i; for (let k = 0; k < TRAITS; k++) b[i * TRAITS + k] = a[l * TRAITS + k] * 0.28 + a[i * TRAITS + k] * 0.44 + a[r * TRAITS + k] * 0.28; }
    a = b;
  }
  return (x: number, z: number) => {
    const px = x - x0 - 0.5, pz = z - z0 - 0.5, ix = Math.floor(px), iz = Math.floor(pz), fx = px - ix, fz = pz - iz, i = (iz * n + ix) * TRAITS, d = n * TRAITS;
    for (let k = 0; k < TRAITS; k++) out[k] = (a[i + k] * (1 - fx) + a[i + TRAITS + k] * fx) * (1 - fz) + (a[i + d + k] * (1 - fx) + a[i + d + TRAITS + k] * fx) * fz;
    return out;
  };
}
const blends = new WeakMap<TopographySample, ReturnType<typeof blend>>();
/** The blend for a chunk's own patch, shared by its ground and the turf on its cliffs. The array is reused. */
export function countryOf(near: TopographySample, cx: number, cz: number, season: string) {
  let b = blends.get(near);
  if (!b) blends.set(near, (b = blend(near, cx, cz, season)));
  return b;
}
/** Yields every few rows, so a chunk is laid over several frames. */
export function* buildGround(near: TopographySample, cx: number, cz: number, season: string): Generator<void, THREE.Group> {
  const N = CHUNK * FINE + 1, x0 = cx * CHUNK, z0 = cz * CHUNK, group = new THREE.Group();
  const B = N + 2, high = new Float32Array(B * B);
  for (let j = 0; j < B; j++) { for (let i = 0; i < B; i++) high[j * B + i] = surfaceHeight(near, x0 + (i - 1) / FINE, z0 + (j - 1) / FINE, true); if (j % 4 === 3) yield; }
  const pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), colour = new Float32Array(N * N * 3), plot = new Float32Array(N * N * 2), sand = new Float32Array(N * N * 3), strand = new Float32Array(N * N * 3), country = countryOf(near, cx, cz, season), bare = new Float32Array(N * N * 3), dirt = new Float32Array(N * N * 3), lie = new Float32Array(N * N * 4), relief = reliefOf(near);
  const S = CHUNK * TEXELS + 2;
  yield;
  for (let j = 0; j < N; j++) {
    if (j % 8 === 7) yield;
    for (let i = 0; i < N; i++) {
      const k = j * N + i, h = (j + 1) * B + i + 1, x = x0 + i / FINE, z = z0 + j / FINE;
      pos.set([x, high[h], z], k * 3);
      const nx = (high[h - 1] - high[h + 1]) * FINE * 0.5, nz = (high[h - B] - high[h + B]) * FINE * 0.5, n = 1 / Math.hypot(nx, 1, nz);
      nor.set([nx * n, n, nz * n], k * 3);
      const q = country(x, z), v = 0.9 + noise(x * 0.13, z * 0.13, 9) * 0.2, at = near(Math.floor(x - 1e-3), Math.floor(z - 1e-3)), under = relief.under(x - 1e-3, z - 1e-3);
      colour.set([q[0] * v, q[1] * v, q[2] * v], k * 3);
      bare.set(q.subarray(3, 6), k * 3);
      lie.set(q.subarray(6, 10), k * 4);
      sand.set(q.subarray(10, 13), k * 3);
      dirt.set(q.subarray(13, 16), k * 3);
      strand.set([Math.max(-9, bedDepth(near, x - 1e-3, z - 1e-3)), snowy(near, x, z) > 0 ? -snowy(near, x, z) : at?.waterVisual ? seaward(near, x - 1e-3, z - 1e-3) : 0, 1 - 0.5 * ease(Math.min(1, Math.max(0, (under - 0.1) / 0.34)))], k * 3);
      plot.set([((i / FINE) * TEXELS + 1) / S, ((j / FINE) * TEXELS + 1) / S], k * 2);
    }
  }
  yield;
  const index = new Uint32Array((N - 1) * (N - 1) * 6);
  for (let j = 0, k = 0; j < N - 1; j++)
    for (let i = 0; i < N - 1; i++) {
      const a = j * N + i, b = a + 1, c = a + N, d = c + 1;
      // The shorter diagonal, or banks crease.
      if (Math.abs(pos[a * 3 + 1] - pos[d * 3 + 1]) < Math.abs(pos[b * 3 + 1] - pos[c * 3 + 1])) index.set([a, c, d, a, d, b], k);
      else index.set([a, c, b, b, c, d], k);
      k += 6;
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colour, 3));
  geo.setAttribute("plot", new THREE.BufferAttribute(plot, 2));
  geo.setAttribute("sand", new THREE.BufferAttribute(sand, 3));
  geo.setAttribute("strand", new THREE.BufferAttribute(strand, 3));
  geo.setAttribute("under", new THREE.BufferAttribute(bare, 3));
  geo.setAttribute("dirt", new THREE.BufferAttribute(dirt, 3));
  geo.setAttribute("lie", new THREE.BufferAttribute(lie, 4));
  geo.setIndex(new THREE.BufferAttribute(index, 1));

  const E = S + 6, raw = new Float32Array(E * E * 4), what = new Int8Array(E * E).fill(-1), much = new Map<number, number>();
  for (let j = 0; j < E; j++) {
    if (j % 4 === 3) yield;
    for (let i = 0; i < E; i++) {
      const x = x0 + (i - 3.5) / TEXELS, z = z0 + (j - 3.5) / TEXELS;
      const v = layAt(near, x, z);
      raw.set(v, (j * E + i) * 4);
      if (v[1]) { const k = PAVINGS.indexOf(near(Math.floor(x), Math.floor(z)) ? paverAt(near, x, z) : "slab"); what[j * E + i] = k; much.set(k, (much.get(k) ?? 0) + 1); }
    }
  }
  yield;
  const across = blur(raw, E, 1);
  yield;
  const blurred = blur(across, E, E), data = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) for (let k = 0; k < 4; k++) data[(j * S + i) * 4 + k] = blurred[((j + 3) * E + i + 3) * 4 + k] * 255;
  yield;
  // Four pavings to a chunk; anything rarer takes the commonest.
  const layers = [...much].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => k);
  let laid: { slots: THREE.Texture; layers: number[] } | undefined;
  if (layers.length) {
    const pile = new Float32Array(E * E * 4), out = new Uint8Array(S * S * 4);
    for (let i = 0; i < E * E; i++) if (what[i] >= 0) pile[i * 4 + Math.max(0, layers.indexOf(what[i]))] = 1;
    const wide = blur(pile, E, 1);
    yield;
    const soft = blur(wide, E, E);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) for (let k = 0; k < 4; k++) out[(j * S + i) * 4 + k] = soft[((j + 3) * E + i + 3) * 4 + k] * 255;
    yield;
    const slots = new THREE.DataTexture(out, S, S, THREE.RGBAFormat);
    slots.magFilter = slots.minFilter = THREE.LinearFilter; slots.needsUpdate = true;
    laid = { slots, layers: [0, 1, 2, 3].map((i) => layers[i] ?? layers[0]) };
  }
  const splat = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  splat.magFilter = splat.minFilter = THREE.LinearFilter;
  splat.needsUpdate = true;
  const mesh = new THREE.Mesh(geo, groundMaterial(splat, laid));
  geo.addEventListener("dispose", () => { mesh.material.dispose(); splat.dispose(); laid?.slots.dispose(); });
  mesh.receiveShadow = mesh.castShadow = true;
  mesh.name = "ground";
  group.add(mesh);
  const sheet = waterSheet(near, x0, z0, CHUNK, { depth: (x, z) => bedDepth(near, x, z), ground: (x, z) => surfaceHeight(near, x, z, true), seaward: (x, z) => seaward(near, x, z), wet, tier: TIER, line: WATERLINE });
  if (sheet) group.add(sheet);
  return group;
}
/** Terrain, cliffs and streets own their meshes. Instances and nested prop groups share their moulds. */
export function disposeChunk(group: THREE.Group) {
  group.removeFromParent();
  for (const m of group.children) {
    if (m instanceof THREE.InstancedMesh) m.dispose();
    else if (m instanceof THREE.Mesh) m.geometry.dispose();
  }
}
/** One pass of a five-wide blur along `step`. */
function blur(src: Float32Array, n: number, step: number) {
  const out = new Float32Array(src.length), k = [0.1, 0.24, 0.32, 0.24, 0.1];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      for (let c = 0; c < 4; c++) {
        let v = 0;
        for (let d = -2; d <= 2; d++) {
          const a = step === 1 ? j * n + Math.min(n - 1, Math.max(0, i + d)) : Math.min(n - 1, Math.max(0, j + d)) * n + i;
          v += src[a * 4 + c] * k[d + 2];
        }
        out[(j * n + i) * 4 + c] = v;
      }
  return out;
}
