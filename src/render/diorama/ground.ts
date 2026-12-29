import * as THREE from "three";
import type { TopographyCell, TopographySample } from "../../core/topography";
import { waterDistance } from "../../core/water-field";
import { beachTint } from "../habitat-raster";
import { lampGlsl, lampUniforms, shared } from "./clay";
import { noise } from "./pixels";
import { elevation, reliefOf, sameGround, TIER } from "./relief";
import { groundSwatches, ripples } from "./swatch";

/** Tiles on a chunk's side, and mesh vertices per tile. */
export const CHUNK = 16;
const FINE = 4, TEXELS = 8;
const PAD = 4;

export type Land = { sample: TopographySample; season: string };
type RGB = [number, number, number];

const GRASS: Record<string, RGB> = {
  default: [0.14, 0.285, 0.075], lush: [0.09, 0.25, 0.08], dry: [0.5, 0.47, 0.13], savanna: [0.68, 0.6, 0.2], desert: [0.86, 0.68, 0.4],
  cold: [0.25, 0.4, 0.17], damp: [0.075, 0.3, 0.11],
};
const EARTH: RGB = [0.45, 0.285, 0.145], SAND: RGB = [0.76, 0.6, 0.36], SOIL: RGB = [0.3, 0.165, 0.085];
const mix3 = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function turfColour(c: TopographyCell | undefined, season: string): RGB {
  const eco = c?.habitat?.ecology ?? c?.biome ?? "";
  let g = /desert/.test(eco) ? GRASS.desert : /savanna/.test(eco) ? GRASS.savanna : /scrub|dry|mediter/.test(eco) ? mix3(GRASS.default, GRASS.dry, 0.42)
    : /tundra|boreal|alpine|cold/.test(eco) ? GRASS.cold : /tropic|rain|wetland/.test(eco) ? GRASS.lush : GRASS.default;
  if (c?.surface === "dry") g = mix3(g, GRASS.dry, 0.55);
  if (c?.surface === "damp") g = mix3(g, GRASS.damp, 0.6);
  if (season === "autumn") g = mix3(g, [0.62, 0.55, 0.17], 0.35);
  if (season === "winter") g = mix3(g, [0.56, 0.55, 0.3], 0.4);
  if (season === "spring") g = mix3(g, [0.17, 0.335, 0.08], 0.4);
  return g;
}
const sands = new Map<string, THREE.Color>();
/** Beach sand is ground-down coast: shell white on a reef, black under basalt, grey shingle in the north. */
export function sandColour(c: TopographyCell | undefined) {
  const eco = c?.habitat?.ecology ?? "", id = `${c?.rock}:${eco}:${c?.waterVisual?.kind}:${c?.surface}`;
  let s = sands.get(id);
  if (!s) {
    const t = c && beachTint(c.surface === "water" ? { ...c, surface: "sand" } : c);
    s = t ? new THREE.Color().setRGB(Math.min(1, (t[0] * 218) / 255), Math.min(1, (t[1] * 192) / 255), Math.min(1, (t[2] * 142) / 255), THREE.SRGBColorSpace) : new THREE.Color(...SAND);
    if (/tundra|boreal/.test(eco)) s.lerp(new THREE.Color("#a3a5a6"), 0.62);
    sands.set(id, s);
  }
  return s;
}
const isPaved = (c: TopographyCell) => c.feature === "paving" || (!!c.streetMaterial && !/earth|dirt|soil|mud|sand|clay|gravel/.test(String(c.streetMaterial))) || c.waterVisual?.quay !== undefined && c.surface !== "water";
/** What the ground is at a point, with the wander its edges are drawn with. */
export function layAt(near: TopographySample, x: number, z: number) {
  const wx = x + (noise(x * 0.9, z * 0.9, 21) - 0.5) * 0.5, wz = z + (noise(x * 0.9, z * 0.9, 22) - 0.5) * 0.5, straight = near(Math.floor(x), Math.floor(z));
  return straight && (isPaved(straight) || straight.field) ? laid(straight, x, z) : laid(near(Math.floor(wx), Math.floor(wz)), wx, wz);
}
/** What is laid on a cell: r earth, g paving, b sand, a tilled soil. */
function laid(c: TopographyCell | undefined, x: number, z: number): [number, number, number, number] {
  if (!c) return [0, 0, 0, 0];
  if (c.ramp && c.surface !== "sand") return [1, 0, 0, 0];
  if (c.feature === "field" || c.field) return c.field?.garden || c.surface === "soil" || c.field ? [0, 0, 0, 1] : [0, 0, 0, 0];
  if (isPaved(c)) return [0, 1, 0, 0];
  for (const s of c.pathArt ?? []) {
    const [ax, ay] = s.a, dx = s.b[0] - ax, dy = s.b[1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - ay) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(x - ax - dx * t, z - ay - dy * t);
    if (d < s.radius) return s.paved ? [0, 1, 0, 0] : [1, 0, 0, 0];
  }
  // The bed is what the beach is made of, and shows wherever the waterline misses the tile.
  if (c.surface === "sand" || (c.waterVisual?.kind === "sea" && (c.surface === "water" || c.surface === "gravel"))) return [0, 0, 1, 0];
  if (c.surface === "gravel" || c.surface === "water") return [0.8, 0, 0.2, 0];
  if (c.surface === "soil") return [1, 0, 0, 0];
  return [Math.max(0, (c.groundWear ?? 0) - 0.15) * 1.1, 0, 0, 0];
}

const swatches = { value: undefined as ReturnType<typeof groundSwatches> | undefined };
const tints = { uEarth: { value: new THREE.Color(...EARTH) }, uSoil: { value: new THREE.Color(...SOIL) }, uFlag: { value: new THREE.Color(0.31, 0.29, 0.27) }, uRock: { value: new THREE.Color(0.7, 0.5, 0.32) } };
let ripple: THREE.Texture | undefined;

function groundMaterial(splat: THREE.Texture) {
  const s = (swatches.value ??= groundSwatches());
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.55 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, lampUniforms, tints, {
      tSplat: { value: splat }, tTurf: { value: s.turf.map }, tTurfN: { value: s.turf.relief }, tEarth: { value: s.earth.map }, tEarthN: { value: s.earth.relief },
      tFlag: { value: s.flags.map }, tFlagN: { value: s.flags.relief }, tRock: { value: s.rock.map }, tRockN: { value: s.rock.relief },
    });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 plot; attribute vec3 sand, strand; varying vec3 vSand, vStrand; varying vec2 vPlot; varying vec3 vWorld; varying vec3 vSlope;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlot = plot; vSand = sand; vStrand = strand; vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz; vSlope = normal;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      uniform sampler2D tSplat, tTurf, tTurfN, tEarth, tEarthN, tFlag, tFlagN, tRock, tRockN;
      uniform vec3 uEarth, uSoil, uFlag, uRock; uniform float uSnow, uWet, uTime;
      varying vec2 vPlot; varying vec3 vWorld; varying vec3 vSlope; varying vec3 vSand, vStrand;
      vec3 gBump; float gRough;
      ${lampGlsl}`)
      .replace("#include <emissivemap_fragment>", "if (uLamps > 0) totalEmissiveRadiance += lamplight(vWorld, normal, diffuseColor.rgb);")
      .replace("#include <color_fragment>", `
        vec2 g = vWorld.xz;
        vec4 lay = texture2D(tSplat, vPlot);
        vec3 slope = normalize(vSlope);
        float fuzz = (texture2D(tTurfN, g * 0.21).a - 0.5) * 0.34 + (texture2D(tEarthN, g * 0.53).a - 0.5) * 0.2;
        vec4 w = smoothstep(vec4(0.44), vec4(0.56), lay + fuzz * vec4(1.0, 0.35, 1.0, 0.5));
        // Two scales of brushwork over broad drifts of light and dark, so no lawn is one green.
        float drift1 = texture2D(tTurf, g * 0.021 + 0.3).g, drift2 = texture2D(tTurf, g * 0.057 + 0.6).g;
        // Whatever grows on the bank gives way to bare bed under the water.
        w.r = max(w.r, smoothstep(-0.14, 0.06, vStrand.x) * (1.0 - max(w.b, w.g)));
        vec3 turf = texture2D(tTurf, g * 0.16).rgb * mix(vec3(0.72, 0.8, 0.92), vec3(1.3, 1.22, 0.9), smoothstep(0.62, 0.98, drift1 * 0.6 + drift2 * 0.4)) * 1.12 * vColor;
        turf *= 0.86 + 0.28 * texture2D(tTurfN, g * 0.44).a;
        vec3 bump = texture2D(tTurfN, g * 0.3).xyz * 2.0 - 1.0; bump.xy *= 1.5;
        vec3 c = turf; gRough = 0.86;
        vec3 earthy = texture2D(tEarth, g * 0.14).rgb; vec3 earthN = texture2D(tEarthN, g * 0.14).xyz * 2.0 - 1.0;
        // Turf stands a little proud of a path: a darker lip, then the worn edge catching light.
        float lip = smoothstep(0.24, 0.46, lay.r + fuzz) * (1.0 - w.r);
        c *= 1.0 - lip * 0.34;
        float inner = 1.0 - smoothstep(0.5, 0.86, lay.r + fuzz);
        // Trodden middles pale, damp edges darken, and a few wheel-worn streaks between.
        earthy *= 0.9 + 0.2 * texture2D(tEarth, g * 0.047 + 0.2).r;
        // Sand: wind ripples up the beach, and a dark strip the last wave left.
        float swash = 0.0, lace = 0.0;
        if (w.b > 0.0 || vStrand.x > -1.6) {
          float ragged = 0.5 + 0.25 * sin(g.x * 1.1 + 1.3 * sin(g.y * 0.8 + g.x * 0.23)) + 0.25 * sin(g.x * 0.43 - g.y * 0.9), blown = sin(dot(g, vec2(5.2, 9.4)) + ragged * 9.0) * smoothstep(-0.9, -2.0, vStrand.x);
          vec3 sandy = vSand * mix(vec3(0.78, 0.81, 0.86), earthy / 0.8, 0.2) * (0.95 + 0.1 * ragged + blown * 0.03);
          c = mix(c, sandy, w.b); bump = mix(bump, normalize(vec3(earthN.xy * 0.35 + vec2(0.48, 0.86) * cos(dot(g, vec2(5.2, 9.4)) + ragged * 9.0) * 0.16 * smoothstep(-0.9, -2.0, vStrand.x), 1.0)), w.b);
          float reach = -0.34 - 0.3 * max(vStrand.y, 0.0) * (0.5 + 0.5 * sin(uTime * 0.8 + ragged * 9.0 + g.x * 0.13)) + (ragged - 0.5) * 0.3;
          swash = smoothstep(-1.15, -0.5, vStrand.x + (ragged - 0.5) * 0.4) * mix(0.4, 1.0, w.b);
          lace = max(vStrand.y, 0.0) * w.b * (smoothstep(0.05, 0.015, abs(vStrand.x - reach)) + 0.35 * smoothstep(-0.02, 0.04, vStrand.x - reach) * (0.35 + 0.65 * smoothstep(0.45, 0.62, texture2D(tTurfN, g * 0.35 + uTime * 0.01).a)));
          c *= 1.0 - swash * 0.42; gRough = mix(gRough, 0.28, swash * w.b);
        }
        c = mix(c, uEarth * earthy * (1.14 - inner * 0.34), w.r); bump = mix(bump, earthN, w.r);
        float row = lay.a > 0.02 ? sin(vWorld.z * 12.566) : 0.0;
        c = mix(c, uSoil * earthy * (0.92 + row * 0.2), w.a); bump = mix(bump, normalize(earthN + vec3(0.0, cos(vWorld.z * 12.566) * 0.75, 0.0)), w.a);
        if (w.g > 0.0) { vec3 flagN = texture2D(tFlagN, g * 0.2).xyz * 2.0 - 1.0; c = mix(c, uFlag * texture2D(tFlag, g * 0.2).rgb * 1.18, w.g); bump = mix(bump, flagN, w.g); gRough = mix(gRough, 0.6, w.g); }
        // Faces: the same stone whichever way they look.
        float steep = smoothstep(0.6, 0.42, slope.y);
        if (steep > 0.0) {
          vec2 f = abs(slope.x) > abs(slope.z) ? vec2(vWorld.z, vWorld.y) : vec2(vWorld.x, vWorld.y);
          vec3 stone = texture2D(tRock, f * vec2(0.22, 0.3)).rgb * uRock * (0.78 + 0.3 * fract(vWorld.y + 0.02));
          c = mix(c, stone, steep); bump = mix(bump, texture2D(tRockN, f * vec2(0.22, 0.3)).xyz * 2.0 - 1.0, steep); gRough = mix(gRough, 0.7, steep);
        }
        float lying = max(uSnow, clamp(-vStrand.y, 0.0, 1.0)), drift = lying * smoothstep(0.5, 0.9, slope.y) * smoothstep(0.1, 0.6, lying + fuzz);
        c = mix(c, vec3(0.8, 0.86, 0.95) * (0.9 + 0.12 * drift1), drift * (1.0 - w.r * 0.35));
        c = mix(c, vec3(0.95, 0.99, 1.0), lace * 0.85) * vStrand.z;
        c *= 1.0 - uWet * 0.22; gRough = mix(gRough, gRough * 0.62, uWet * (0.5 + 0.5 * max(w.r, w.g)));
        gBump = bump;
        diffuseColor.rgb = c;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gRough;")
      .replace("#include <normal_fragment_maps>", `
        { vec3 up = slope; vec3 tx = normalize(vec3(1.0, -up.x / max(up.y, 0.2), 0.0)), tz = normalize(vec3(0.0, -up.z / max(up.y, 0.2), 1.0));
          if (steep > 0.5) { tx = normalize(cross(vec3(0.0, 1.0, 0.0), up)); tz = vec3(0.0, 1.0, 0.0); }
          vec3 wn = normalize(up * max(gBump.z, 0.35) + (tx * gBump.x + tz * gBump.y) * 1.05);
          normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`);
  };
  m.customProgramCacheKey = () => "diorama-ground";
  return m;
}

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
const WATERS: [RegExp, string, string, number][] = [
  [/tropical/, "#58e0de", "#0b74c9", 7.5], [/desert|scrub/, "#4fdad0", "#0c62b4", 5], [/tundra/, "#8fcdd6", "#1c4d7c", 2.6], [/boreal/, "#5cb9c4", "#174f86", 3], [/wetland/, "#6fb58a", "#1d5a58", 2.8],
];
/** Colours the water for the climate: a lagoon shelves out pale and far, a northern sea goes dark at once. */
export function waterTint(ecology: string) {
  const [, shallow, deep, shelf] = WATERS.find(([q]) => q.test(ecology)) ?? [/./, "#46d0d6", "#0f62b2", 3.8];
  waterUniforms.uShallow.value.set(shallow); waterUniforms.uDeep.value.set(deep); waterUniforms.uShelf.value = shelf;
}
export const waterUniforms = { uShallow: { value: new THREE.Color("#3fd0d8") }, uDeep: { value: new THREE.Color("#0d56b8") }, uFoam: { value: 1 }, uShelf: { value: 3.4 } };
let waterMat: THREE.MeshStandardMaterial | undefined;
function waterMaterial() {
  if (waterMat) return waterMat;
  ripple ??= ripples();
  const m = (waterMat = new THREE.MeshStandardMaterial({ roughness: 0.07, metalness: 0, transparent: true, envMapIntensity: 1.15 }));
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, lampUniforms, waterUniforms, { tRipple: { value: ripple } });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 shore; varying float vShore, vSea; varying vec3 vWorld;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvShore = shore.x; vSea = shore.y; vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      uniform float uTime, uFoam, uSnow, uShelf; uniform vec3 uShallow, uDeep; uniform sampler2D tRipple; varying float vShore, vSea; varying vec3 vWorld; vec3 wBump;
      ${lampGlsl}`)
      .replace("#include <emissivemap_fragment>", "if (uLamps > 0) totalEmissiveRadiance += lamplight(vWorld, normal, diffuseColor.rgb + 0.1);")
      .replace("#include <color_fragment>", `
        vec2 g = vWorld.xz;
        vec3 r1 = texture2D(tRipple, g * 0.11 + uTime * vec2(0.012, 0.017)).xyz * 2.0 - 1.0, r2 = texture2D(tRipple, g * 0.19 - uTime * vec2(0.019, 0.009)).xyz * 2.0 - 1.0;
        wBump = normalize(r1 + r2);
        float h = texture2D(tRipple, g * 0.09 + uTime * 0.01).a;
        float deep = smoothstep(0.1, mix(min(uShelf, 3.0), uShelf, vSea), vShore);
        vec3 c = mix(uShallow, uDeep, deep);
        // Net of light on the bed, strongest over shallows.
        float net = pow(1.0 - abs(texture2D(tRipple, g * 0.23 + uTime * vec2(0.02, -0.013)).a - texture2D(tRipple, g * 0.2 - uTime * vec2(0.015, 0.02)).a) * 2.4, 9.0);
        c += vec3(0.55, 0.85, 0.8) * max(net, 0.0) * 0.3 * (1.0 - deep * 0.7);
        // Two lines of foam that breathe in and out from the bank.
        float swell = sin(uTime * 0.9 + h * 7.0) * 0.07;
        float line = smoothstep(mix(0.1, 0.17, vSea), mix(0.03, 0.09, vSea), vShore + swell * mix(0.5, 1.0, vSea) + (h - 0.5) * 0.12) * mix(0.7, 1.0, vSea);
        float second = smoothstep(0.05, 0.0, abs(vShore - 0.52 + swell * 2.0 + (h - 0.5) * 0.4)) * 0.65;
        // At sea, breakers form offshore and run in, thinning as they come.
        float along = texture2D(tRipple, g * 0.031).a, roll = fract(vShore * 0.3 + uTime * 0.075 + along * 1.6), reachIn = smoothstep(4.6, 2.2, vShore) * smoothstep(0.5, 1.1, vShore);
        float breaker = vSea * reachIn * (smoothstep(0.0, 0.05, roll) * smoothstep(0.2, 0.05, roll)) * smoothstep(0.42, 0.62, texture2D(tRipple, g * 0.17 + 0.4).a + 0.22 - roll) ;
        c = mix(c, uDeep, vSea * reachIn * smoothstep(0.34, 0.2, roll) * smoothstep(0.1, 0.2, roll) * 0.16);
        float foam = clamp(line + second * (1.0 - vSea * 0.6) + breaker, 0.0, 1.0) * uFoam;
        c = mix(c, vec3(0.97, 1.0, 1.0), foam);
        diffuseColor = vec4(c, mix(mix(0.62, 0.94, deep), 1.0, foam));`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.09, 0.6, foam);")
      .replace("#include <normal_fragment_maps>", "normal = normalize((viewMatrix * vec4(normalize(vec3(wBump.x * 0.34, 1.0, wBump.y * 0.34)), 0.0)).xyz);");
  };
  m.customProgramCacheKey = () => "diorama-water";
  return m;
}

/** A chunk's cells with a border, so a vertex never asks the world twice. */
export function patch(sample: TopographySample, cx: number, cz: number) {
  const n = CHUNK + PAD * 2, cells: (TopographyCell | undefined)[] = [];
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) cells.push(sample(cx * CHUNK + x - PAD, cz * CHUNK + z - PAD));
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
  if (!c) return -1;
  if (!c.waterVisual) return wet(c) ? edgeDistance(near, x, z) : -1;
  if (c.waterVisual.ice === "solid") return -1;
  if (c.waterVisual.quay || c.bridge || c.pier || c.waterVisual.kind === "canal") return wet(c) ? edgeDistance(near, x, z) : -1;
  return -waterDistance(near, x, z);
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
/** 1 at sea and 0 up a river, easing through the mouth between them. */
function seaward(near: TopographySample, x: number, z: number) {
  let sea = 0, all = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = near(Math.floor(x + i * 1.4), Math.floor(z + j * 1.4))?.waterVisual; if (v) { all++; sea += +(v.kind === "sea"); } }
  return all ? sea / all : 0;
}
/** The surface as modelled: steps fall sharply behind their rock, and water lies in a bed that beaches shelve into. */
export function surfaceHeight(near: TopographySample, x: number, z: number, mesh = false) {
  const relief = reliefOf(near), tx = Math.floor(x), tz = Math.floor(z);
  let y = relief.height(x, z, mesh);
  const d = depthInto(near, x, z);
  if (d > -3.6 && near(tx, tz)?.waterVisual) {
    const cx = Math.floor(x - 0.5), cz = Math.floor(z - 0.5), qx = x - 0.5 - cx, qz = z - 0.5 - cz, w = (shelving(near, cx, cz) * (1 - qx) + shelving(near, cx + 1, cz) * qx) * (1 - qz) + (shelving(near, cx, cz + 1) * (1 - qx) + shelving(near, cx + 1, cz + 1) * qx) * qz, wide = Math.max(0.35, w);
    if (d > -wide) y -= WATERLINE * (d >= 0 ? 1 : w > 0.36 ? (1 + d / wide) ** 1.5 : ease(1 + d / wide));
    if (d > 0) y -= Math.min(1.1, d * (0.5 - 0.3 * seaward(near, x, z)));
  } else if (d > -0.35) y -= WATERLINE * ease(Math.min(1, (d + 0.35) / 0.35)) + Math.min(1.1, Math.max(0, d) * 0.5);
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

/** Yields every few rows, so a chunk is laid over several frames. */
export function* buildGround(near: TopographySample, cx: number, cz: number, season: string): Generator<void, THREE.Group> {
  const N = CHUNK * FINE + 1, x0 = cx * CHUNK, z0 = cz * CHUNK, group = new THREE.Group();
  const B = N + 2, high = new Float32Array(B * B);
  let water = false;
  for (let j = 0; j < B; j++) { for (let i = 0; i < B; i++) high[j * B + i] = surfaceHeight(near, x0 + (i - 1) / FINE, z0 + (j - 1) / FINE, true); if (j % 8 === 7) yield; }
  const pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), colour = new Float32Array(N * N * 3), plot = new Float32Array(N * N * 2), sand = new Float32Array(N * N * 3), strand = new Float32Array(N * N * 3), relief = reliefOf(near);
  const S = CHUNK * TEXELS + 2;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = j * N + i, h = (j + 1) * B + i + 1, x = x0 + i / FINE, z = z0 + j / FINE;
      pos.set([x, high[h], z], k * 3);
      const nx = (high[h - 1] - high[h + 1]) * FINE * 0.5, nz = (high[h - B] - high[h + B]) * FINE * 0.5, n = 1 / Math.hypot(nx, 1, nz);
      nor.set([nx * n, n, nz * n], k * 3);
      const c = turfColour(near(Math.floor(x - 0.5), Math.floor(z - 0.5)), season), d = turfColour(near(Math.floor(x + 0.49), Math.floor(z + 0.49)), season), v = 0.9 + noise(x * 0.13, z * 0.13, 9) * 0.2;
      colour.set([((c[0] + d[0]) / 2) * v, ((c[1] + d[1]) / 2) * v, ((c[2] + d[2]) / 2) * v], k * 3);
      const at = near(Math.floor(x - 1e-3), Math.floor(z - 1e-3)), g = sandColour(at), under = relief.under(x - 1e-3, z - 1e-3);
      sand.set([g.r, g.g, g.b], k * 3);
      strand.set([Math.max(-9, depthInto(near, x - 1e-3, z - 1e-3)), at?.surface === "snow" ? -1 : at?.waterVisual ? seaward(near, x - 1e-3, z - 1e-3) : 0, 1 - 0.5 * ease(Math.min(1, Math.max(0, (under - 0.1) / 0.34)))], k * 3);
      plot.set([((i / FINE) * TEXELS + 1) / S, ((j / FINE) * TEXELS + 1) / S], k * 2);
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
  geo.setIndex(new THREE.BufferAttribute(index, 1));

  const E = S + 6, raw = new Float32Array(E * E * 4);
  for (let j = 0; j < E; j++) {
    if (j % 16 === 15) yield;
    for (let i = 0; i < E; i++) {
      const x = x0 + (i - 3.5) / TEXELS, z = z0 + (j - 3.5) / TEXELS;
      const v = layAt(near, x, z);
      raw.set(v, (j * E + i) * 4);
    }
  }
  yield;
  const blurred = blur(blur(raw, E, 1), E, E), data = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) for (let k = 0; k < 4; k++) data[(j * S + i) * 4 + k] = blurred[((j + 3) * E + i + 3) * 4 + k] * 255;
  const splat = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  splat.magFilter = splat.minFilter = THREE.LinearFilter;
  splat.needsUpdate = true;
  yield;
  const mesh = new THREE.Mesh(geo, groundMaterial(splat));
  mesh.receiveShadow = mesh.castShadow = true;
  mesh.name = "ground";
  group.add(mesh);

  const M = CHUNK * 3 + 1, wp: number[] = [], shore: number[] = [], wi: number[] = [], at = new Int32Array(M * M).fill(-1);
  const level = (x: number, z: number) => {
    let y = -Infinity;
    // It runs on under the bank, so the shoreline is where they cross and not a tile edge.
    const own = near(Math.floor(x), Math.floor(z));
    for (const [dx, dz] of [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [0.65, 0.65], [-0.65, 0.65], [0.65, -0.65], [-0.65, -0.65]]) { const c = near(Math.floor(x + dx), Math.floor(z + dz)); if (wet(c) && (!own || own.height >= c!.height)) y = Math.max(y, c!.height * TIER); }
    return y;
  };
  for (let j = 0; j < M; j++)
    for (let i = 0; i < M; i++) {
      const x = x0 + i / 3, z = z0 + j / 3, y = level(x - 1e-4, z - 1e-4);
      if (y === -Infinity) continue;
      water = true;
      at[j * M + i] = shore.length / 2;
      wp.push(x, y - WATERLINE, z);
      shore.push(Math.max(-0.2, depthInto(near, x - 1e-4, z - 1e-4)), seaward(near, x - 1e-4, z - 1e-4));
    }
  if (water) {
    for (let j = 0; j < M - 1; j++)
      for (let i = 0; i < M - 1; i++) {
        const q = [at[j * M + i], at[(j + 1) * M + i], at[(j + 1) * M + i + 1], at[j * M + i + 1]];
        if (q.every((v) => v >= 0)) wi.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(wp.map((_, i) => +(i % 3 === 1)), 3));
    g.setAttribute("shore", new THREE.Float32BufferAttribute(shore, 2));
    g.setIndex(wi);
    const sheet = new THREE.Mesh(g, waterMaterial());
    sheet.receiveShadow = true;
    sheet.renderOrder = 1;
    sheet.name = "water";
    group.add(sheet);
  }
  return group;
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
export const groundTint = (rock: THREE.ColorRepresentation, flag: THREE.ColorRepresentation, earth?: THREE.ColorRepresentation) => {
  tints.uRock.value.set(rock);
  tints.uFlag.value.set(flag);
  if (earth) tints.uEarth.value.set(earth);
};
