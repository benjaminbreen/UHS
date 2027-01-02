import * as THREE from "three";
import { bloomsAt, floraRegionNow } from "../../content/ecology/blooms";
import { speciesAt, speciesById } from "../../content/ecology/flora";
import type { TopographyCell, TopographySample } from "../../core/topography";
import { ball, cone, part, ring, tube } from "./clay";
import { looseStone } from "./crags";
import { bloom, plantMould, rosette, wildflower, type Kind } from "./flora";
import { depthInto, surfaceHeight, turfColour, WATERLINE } from "./ground";
import { blade, clump, foliage, paddle, rock, spread, v3 } from "./leaves";
import { hash, noise, seedOf } from "./pixels";
import { place, type Press } from "./plants";
import { TIER, type Relief } from "./relief";

type Parts = THREE.BufferGeometry[];
type Made = { parts: Parts; mat: Kind; shadow?: boolean };
const C = (c: THREE.ColorRepresentation) => new THREE.Color(c);
export const posy = (n: number, r: number, tall: number, petals: string[], heart: string, reach: number, seed: number, petalsEach = 5): Parts => Array.from({ length: n }, (_, i) => { const a = i * 2.39996 + seed, q = Math.sqrt((i + 0.4) / n) * reach, h = tall * (0.7 + hash(i, seed) * 0.5), x = Math.cos(a) * q, z = Math.sin(a) * q; return [...bloom(v3(x, h, z), r * (0.8 + hash(i, seed, 2) * 0.4), petals[i % petals.length], heart, petalsEach), blade(x, z, h, 0.03, 0.05, a, C("#2f7a36"), C("#6fb347"), 0.2, 2), blade(x, z, h * 0.6, 0.06, 0.3, a + 2, C("#2a6a32"), C("#7fc050"), 0.3, 2)]; }).flat();
function cushion(r: number, low: string, high: string, seed: number, dots?: string[], n = 26): Parts {
  const moss = foliage(v3(0, 0.014, 0), [r, r * 0.34, r * 0.86], r * 0.42, C(low), C(high), seed, 80);
  if (dots) for (let i = 0; i < n / 2; i++) {
    const d = spread(n, i);
    moss.push(part(ball(5, 4), dots[(i + seed) % dots.length], [d.x * r, 0.016 + d.y * r * 0.48, d.z * r * 0.91], [0, 0, 0], r * 0.105, 0.25));
  }
  return moss;
}
const named = (name: string, scale = 1) => (v: number): Made => { const m = plantMould(name, undefined, v)!; return { parts: m.parts.map((g) => g.scale(scale, scale, scale)), mat: m.mat }; };
/** One thing that grows or lies about: how to model it, how thick, and how it gathers. */
type Cover = { id: string; make: (v: number) => Made; /** Chance on each tile, inside its drifts. */ thick: number; /** Tiles across a drift, and how much of the land lies outside them. */ drift?: number; rare?: number; size?: [number, number]; /** Takes the colour of the turf it stands in. */ turf?: true; season?: RegExp; many?: number };
const GOLD: Cover = { id: "gold", make: (v) => { const p = clump(26, 0.92, 0.055, 0.34, 0.34, C("#7a5218"), C(v === 1 ? "#f0b45a" : "#f7d777"), v, 0.3, 4); for (let i = 0; i < 7; i++) p.push(part(ball(6, 5), "#f6dc94", [Math.cos(i * 2.4) * 0.3, 0.92 + hash(i, v) * 0.16, Math.sin(i * 2.4) * 0.3], [0.3, i, 0.4], [0.03, 0.09, 0.03], 0.2)); return { parts: p, mat: "blade" }; }, thick: 0.62, drift: 7, rare: 0.45, size: [0.8, 1.2] };
const PLUME: Cover = { id: "plume", make: (v) => ({ parts: [...clump(22, 0.7, 0.045, 0.18, 0.6, C("#6b7a36"), C("#d8d68c"), v, 0.25, 4), ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.05, x = Math.cos(a) * 0.17, z = Math.sin(a) * 0.17, h = 0.96 + hash(i, v) * 0.24; return [blade(x, z, h, 0.02, 0.18, 1.57 - a, C("#a08a4e"), C("#efe0b0"), 0.2, 3), ...clump(6, 0.32, 0.032, 0.03, 0.13, C("#cdb673"), C("#f2e3b4"), v + i, 0.1, 2).map((g) => g.translate(x * 1.7, h * 0.86, z * 1.7))]; }).flat()], mat: "blade" }), thick: 0.4, drift: 8, rare: 0.5, size: [0.75, 1.15] };
const FERN: Cover = { id: "fern", make: named("woodland-fern"), thick: 0.3, drift: 6, rare: 0.55, size: [0.6, 1] };
const MOSS: Cover = { id: "moss", make: (v) => ({ parts: cushion(0.32, "#3f542d", "#9fa84e", v), mat: "mound", shadow: false }), thick: 0.13, drift: 5, rare: 0.5, size: [0.6, 1.3] };
const STONES: Cover = { id: "stones", make: (v) => ({ parts: [rock(v + 40, C("#ffffff"), 0.62).scale(0.13, 0.13, 0.13), rock(v + 50, C("#eeeeee"), 0.6).scale(0.07, 0.07, 0.07).translate(0.17, 0, 0.06), rock(v + 60, C("#dddddd"), 0.6).scale(0.05, 0.05, 0.05).translate(-0.08, 0, 0.15)], mat: "solid" }), thick: 0.1, size: [0.6, 1.5] };
const TOADS: Cover = { id: "toads", make: (v) => ({ parts: [0, 1, 2].flatMap((i) => { const s = 0.5 + hash(i, v) * 0.5, x = Math.cos(i * 2.2 + v) * 0.12, z = Math.sin(i * 2.2 + v) * 0.12, cap = v ? "#d9472f" : "#b9814b"; return [part(tube(0.8, 1), "#f6ead6", [x, 0.07 * s, z], [0, 0, 0], [0.04 * s, 0.15 * s, 0.04 * s], 0.3), part(new THREE.SphereGeometry(1, 12, 6, 0, 7, 0, 1.6), cap, [x, 0.12 * s, z], [0, 0, 0], [0.12 * s, 0.1 * s, 0.12 * s], 0.6), ...(v ? [0, 1, 2, 3].map((k) => part(ball(5, 4), "#fff8ea", [x + Math.cos(k * 1.7) * 0.07 * s, 0.2 * s, z + Math.sin(k * 1.7) * 0.07 * s], [0, 0, 0], 0.016 * s, 0.3)) : [])]; }), mat: "mound" }), thick: 0.05, season: /autumn|summer|spring/ };
const SILVER: Cover = { id: "silver", make: (v) => ({ parts: rosette(v3(0, 0.02, 0), 18, 0.42, 0.13, 0.25, C("#7f9c92"), C("#e6f0e4"), 0.35, 0.06).concat(v ? rosette(v3(0.42, 0, 0.12), 13, 0.24, 0.08, 0.25, C("#7f9c92"), C("#e6f0e4"), 0.35, 0.06) : []), mat: "solid" }), thick: 0.055, size: [0.7, 1.35] };
const HUMMOCK: Cover = { id: "hummock", make: (v) => ({ parts: Array.from({ length: 90 }, (_, i) => blade(0, 0, 0.44 + hash(i, v) * 0.1, 0.028, 0.12, 0, C("#7d7a34"), C("#dfd98a"), 0.2, 2).rotateX(0.1 + (i / 90) * 1.3).rotateY(i * 2.39996)), mat: "blade" }), thick: 0.34, drift: 9, rare: 0.35, size: [0.8, 1.6] };
const BARREL: Cover = { id: "barrel", make: named("cactus", 0.85), thick: 0.022, size: [0.7, 1.3] };
const PEAR: Cover = { id: "pear", make: named("prickly-pear", 0.62), thick: 0.018, size: [0.7, 1.2] };
const BONES: Cover = { id: "bones", make: () => { const b = "#efe6d0", p: Parts = [part(ball(12, 9), b, [0.52, 0.12, 0], [0, 0, 0.2], [0.17, 0.12, 0.13], 0.3, "#fffaf0"), part(ball(10, 7), b, [0.7, 0.07, 0], [0, 0, 0.1], [0.13, 0.07, 0.075], 0.3, "#fffaf0"), part(tube(0.8, 1, 7), b, [-0.02, 0.05, 0], [0, 0, Math.PI / 2], [0.03, 0.92, 0.03], 0.3)]; for (const s of [-1, 1]) { p.push(part(ball(7, 5), "#3a2e28", [0.58, 0.16, s * 0.075], [0, 0, 0], [0.035, 0.035, 0.028], 0.1), part(cone(8), b, [0.44, 0.24, s * 0.16], [s * 0.9, 0, 0.35], [0.025, 0.24, 0.025], 0.3)); for (let i = 0; i < 4; i++) p.push(part(new THREE.TorusGeometry(1, 0.09, 6, 10, 2.3), b, [-0.32 + i * 0.16, 0.02, s * 0.02], [0, s > 0 ? -1.57 : 1.57, 0], [0.19 - i * 0.012, 0.22, 0.19], 0.3)); } return { parts: p, mat: "solid" }; }, thick: 0.0035 };
const MOUND: Cover = { id: "mound", make: (v) => ({ parts: [[0, 0, 1.35, 0.42], [0.36, 0.1, 0.85, 0.27], [-0.3, 0.16, 0.7, 0.25], [0.05, -0.3, 0.95, 0.27]].map(([x, z, h, r], i) => { const g = new THREE.CylinderGeometry(r * 0.24, r, h, 10, 5), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const q = 0.86 + noise(p.getX(k) * 7 + i, p.getY(k) * 5 + p.getZ(k) * 7, v) * 0.32; p.setX(k, p.getX(k) * q); p.setZ(k, p.getZ(k) * q); } g.deleteAttribute("uv"); g.computeVertexNormals(); return part(g, "#8a4526", [x, h / 2 - 0.05, z], [0, i, 0], 1, 0.08, "#c67a48"); }), mat: "solid" }), thick: 0.006, size: [0.8, 1.35] };
const BROMELIAD: Cover = { id: "bromeliad", make: (v) => ({ parts: [...rosette(v3(0, 0.02, 0), 15, 0.44, 0.11, 0.3, C("#1d6b3a"), C("#a5d860"), 0.6, 0.2), ...rosette(v3(0, 0.08, 0), 10, 0.22, 0.09, 0.15, C("#c21f3a"), C(v ? "#ff8a3c" : "#ff5a7a"), 0.6, 0.05)], mat: "mound" }), thick: 0.05, size: [0.8, 1.2] };
const COTTON: Cover = { id: "cotton", make: (v) => ({ parts: [...clump(14, 0.32, 0.03, 0.17, 0.2, C("#4d6a34"), C("#b5bf6e"), v, 0.2, 2), ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.05 + v, x = Math.cos(a) * 0.17, z = Math.sin(a) * 0.17, h = 0.4 + hash(i, v) * 0.14; return [blade(x, z, h, 0.016, 0.1, a, C("#6b7a40"), C("#b0b070"), 0.2, 2), part(ball(8, 6), "#e9eef2", [x * 1.1, h, z * 1.1], [0, 0, 0.2], [0.05, 0.062, 0.05], 0.05, "#ffffff")]; }).flat()], mat: "blade", shadow: false }), thick: 0.32, drift: 6, rare: 0.55, size: [0.8, 1.2] };
const LICHEN: Cover = { id: "lichen", make: (v) => ({ parts: cushion(0.26, "#8d9b86", "#e8edd6", v), mat: "mound" }), thick: 0.22, drift: 6, rare: 0.45, size: [0.5, 1.3] };
const CAMPION: Cover = { id: "campion", make: (v) => ({ parts: cushion(0.28, "#3d6a35", "#7fa548", v, ["#ff7fae", "#ff9cc4", "#e85c94"], 60), mat: "mound" }), thick: 0.08, size: [0.6, 1.1], season: /summer|spring/ };
const REDLEAF: Cover = { id: "redleaf", make: (v) => ({ parts: foliage(v3(0, 0.1, 0), [0.42, 0.16, 0.42], 0.12, C("#7a2018"), C("#e8763a"), v, 130), mat: "leaf" }), thick: 0.16, drift: 6, rare: 0.5, size: [0.7, 1.2] };
const BILBERRY: Cover = { id: "bilberry", make: named("low-heath"), thick: 0.24, drift: 5, rare: 0.5, size: [0.6, 1.05] };
const HEATHER: Cover = { id: "heather", make: named("flowering-heath"), thick: 0.3, drift: 7, rare: 0.55, size: [0.6, 1.1] };
const THYME: Cover = { id: "thyme", make: (v) => ({ parts: cushion(0.28, "#5f7348", "#a8b57a", v, v ? ["#b48ae0", "#d3b4f2"] : ["#fffdf4", "#ffeec0"], 54), mat: "mound" }), thick: 0.2, drift: 6, rare: 0.4, size: [0.6, 1.25] };
const SAGE: Cover = { id: "sage", make: named("sagebrush"), thick: 0.12, drift: 7, rare: 0.4, size: [0.7, 1.15] };
const ALOE: Cover = { id: "aloe", make: () => ({ parts: [...rosette(v3(0, 0.02, 0), 18, 0.5, 0.13, 0.35, C("#4b8066"), C("#a8cf9a"), 0.45, 0.1), part(tube(0.7, 1, 6), "#8a6a4a", [0, 0.5, 0], [0, 0, 0.06], [0.022, 0.75, 0.022], 0.2), ...Array.from({ length: 12 }, (_, i) => part(ball(6, 5), i % 2 ? "#ff6a2e" : "#ff9a3c", [Math.cos(i * 2.4) * 0.045 - 0.03, 0.66 + i * 0.024, Math.sin(i * 2.4) * 0.045], [0, 0, 0], [0.026, 0.045, 0.026], 0.4))], mat: "solid" }), thick: 0.04, size: [0.8, 1.3] };
const SEDGE: Cover = { id: "sedge", make: named("understory-sedge"), thick: 0.4, drift: 5, rare: 0.4, size: [0.7, 1.15] };
/** In the dry months, a few copper seed cases hang on the scrub above its leaves. */
const PODS: Cover = {
  id: "pods", thick: 0.11, drift: 6, rare: 0.48, size: [0.72, 1.25],
  make: (v) => {
    const low = C("#554a2b"), high = C(v === 1 ? "#bca459" : "#a9aa62"), parts: Parts = [];
    for (let i = 0; i < 4 + v; i++) {
      const a = i * 2.4, h = 0.37 + hash(i, v) * 0.26, lean = i ? 0.33 + hash(i, v, 2) * 0.52 : 0.15;
      const x = Math.sin(a) * h * Math.sin(lean), y = h * Math.cos(lean), z = Math.cos(a) * h * Math.sin(lean);
      parts.push(part(tube(0.5, 1, 5), "#84613e", [0, h * 0.5, 0], [0, 0, 0], [0.026, h, 0.026], 0.1, "#c69865").rotateX(lean).rotateY(a));
      for (let j = 0; j < 4; j++) {
        const t = 0.42 + j * 0.16;
        parts.push(paddle(0.22, 0.108, 0.24, low, high, 0.6, 0.21).rotateX(1.05 - j * 0.12).rotateY(a + j * 2.4).translate(x * t, y * t, z * t));
      }
      if (i % 3 !== 1) for (const side of [-1, 1]) {
        const pod = part(ball(7, 5), v === 2 ? "#9f412d" : "#b54f24", [0, 0.065, 0], [0, 0, 0], [0.05, 0.09, 0.044], 0.24, v === 2 ? "#e88458" : "#f2ab54");
        parts.push(pod.rotateX(side * 0.78).rotateY(a + 1.1).translate(x, y, z));
      }
    }
    return { parts, mat: "blade" };
  },
};
const COVER: Record<string, Cover[]> = {
  default: [STONES],
  "temperate-woodland": [{ ...FERN, thick: 0.2 }, { ...MOSS, thick: 0.1 }, TOADS, { ...STONES, thick: 0.05 }],
  grassland: [{ ...PLUME, thick: 0.12 }, STONES],
  "tropical-woodland": [FERN, BROMELIAD, MOSS, PODS],
  "boreal-woodland": [MOSS, BILBERRY, LICHEN, { ...FERN, thick: 0.12 }, TOADS, { ...STONES, thick: 0.08 }],
  tundra: [COTTON, LICHEN, CAMPION, REDLEAF, { ...STONES, thick: 0.18 }],
  wetland: [SEDGE, { ...MOSS, thick: 0.24 }, { ...FERN, thick: 0.1 }],
  "dry-scrub": [THYME, SAGE, { ...STONES, thick: 0.2 }, PODS],
  savanna: [GOLD, MOUND, { ...STONES, thick: 0.05 }, PODS],
  desert: [{ ...STONES, thick: 0.09 }, BONES],
};
const LOCAL: Record<string, Cover[]> = {
  sonoran: [{ ...SILVER, thick: 0.03 }, { ...SAGE, thick: 0.05, size: [0.45, 0.8] }, BARREL, PEAR, { ...GOLD, thick: 0.14, rare: 0.55, size: [0.5, 0.8] }, { ...STONES, thick: 0.05 }, BONES], atacama: [{ ...SILVER, thick: 0.015 }, { ...STONES, thick: 0.3 }], kalahari: [{ ...GOLD, thick: 0.4, rare: 0.55 }, ALOE, BONES], "red-earth": [HUMMOCK, STONES, BONES], sahara: [{ ...STONES, thick: 0.05 }, BONES], highland: [THYME, SILVER, { ...STONES, thick: 0.3 }],
  steppe: [PLUME, SAGE], pampas: [{ ...PLUME, thick: 0.6, rare: 0.35 }], prairie: [{ ...GOLD, thick: 0.3 }], loess: [{ ...PLUME, thick: 0.2 }, STONES], fynbos: [ALOE, HEATHER, THYME, STONES], sahel: [{ ...GOLD, thick: 0.34 }, STONES, BONES], cerrado: [GOLD, MOUND, { ...BROMELIAD, thick: 0.015 }], chaparral: [SAGE, { ...GOLD, thick: 0.3 }, STONES],
  mallee: [HUMMOCK, STONES], eucalypt: [{ ...GOLD, thick: 0.2 }, FERN, STONES], alpine: [CAMPION, { ...STONES, thick: 0.2 }], montane: [HEATHER, STONES], bog: [{ ...COTTON, thick: 0.4 }, HEATHER, { ...MOSS, thick: 0.34 }], polar: [LICHEN, CAMPION, { ...STONES, thick: 0.35 }], redwood: [{ ...FERN, thick: 0.5, rare: 0.35, size: [0.8, 1.4] }, MOSS, TOADS], coastal: [{ ...FERN, thick: 0.4 }, MOSS, HEATHER], mangrove: [{ ...SEDGE, thick: 0.15 }], swamp: [{ ...FERN, thick: 0.3 }, SEDGE, MOSS],
};
const lily = (v: number): Made => ({ parts: [[0, 0, 0.3], [0.46, 0.14, 0.22], [-0.24, 0.42, 0.24]].slice(0, v + 1).flatMap(([x, z, r], i) => { const g = new THREE.CircleGeometry(r, 20, 0.22 + i, 5.85).rotateX(-Math.PI / 2); g.deleteAttribute("uv"); return [part(g, "#2f8a46", [x, 0.012 + i * 0.004, z], [0, 0, 0], 1, 0.6), part(ring(0.05, 20), "#8fce62", [x, 0.012 + i * 0.004, z], [Math.PI / 2, 0, 0], [r * 0.97, r * 0.97, 0.16], 0.4)]; }).concat(v === 1 ? rosette(v3(0.02, 0.03, 0.02), 14, 0.17, 0.075, 0.1, C("#ff8ab8"), C("#fff0f6"), 0.4, 0.02).concat([part(ball(7, 5), "#ffd34d", [0.02, 0.07, 0.02], [0, 0, 0], 0.03, 0.5)]) : []), mat: "afloat" });

/** Use the same species and positions as the gathering action and pixel view. */
export function flowering(press: Press, near: TopographySample, relief: Relief, x: number, z: number, c: TopographyCell, named: boolean) {
  const plant = (kind: string, px: number, pz: number, turn: number) => {
    const look = speciesById.get(kind)?.look;
    if (!look || relief.rocky(px, pz)) return;
    press.put(`wildflower:${kind}`, () => ({ parts: wildflower(look, seedOf(kind)), mat: "flower", shadow: false }),
      place(px, surfaceHeight(near, px, pz) - 0.016, pz, turn, 0.86 + hash(x, z, 318) * 0.28));
  };
  if (named) {
    const species = speciesAt("flowers", floraRegionNow(), c.habitat?.ecology ?? "grassland", x, z);
    if (species) plant(species.id, x + 0.5, z + 0.5, hash(x, z, 319) * 6.28);
    return;
  }
  for (const spot of bloomsAt(near, x, z, 0, 0, 0)) plant(spot.kind, spot.x / 16, z + spot.y / 16, spot.phase);
}

/** Whatever grows and lies between the plants the world names, by the country it is. */
export function cover(press: Press, near: TopographySample, relief: Relief, x: number, z: number, c: TopographyCell, season: string) {
  const eco = c.habitat?.ecology ?? "", r = (n: number) => hash(x, z, 500 + n), v = c.waterVisual;
  if (c.surface === "water") {
    if (!v || v.ice || c.bridge || c.pier || v.kind === "sea" || Math.hypot(...v.flow) > 0.6 || !/wetland|tropical|temperate|grassland/.test(eco)) return;
    const d = depthInto(near, x + r(0), z + r(1)), wet = /wetland/.test(eco);
    if (season !== "winter" && d > 0.35 && d < (wet ? 5 : 2.2) && noise(x * 0.24, z * 0.24, 41) > (wet ? 0.45 : 0.6) && r(2) < (wet ? 0.5 : 0.34)) { const n = Math.floor(r(3) * 3); press.put(`lily${n}`, () => lily(n), place(x + r(0), c.height * TIER - WATERLINE + 0.012, z + r(1), r(4) * 6.3, 0.75 + r(5) * 0.7)); }
    return;
  }
  const kept = (c.tended ?? 0) * 0.45 + (c.groundWear ?? 0) + (c.pathArt?.length ? 0.6 : 0), dune = c.surface === "sand", open = c.surface === "grass" || c.surface === "damp" || c.surface === "dry" || (dune && eco === "desert");
  if (c.field || c.ramp || c.pavement || c.feature === "paving" || c.feature === "field" || c.bridge || kept > 0.75) return;
  const scape = c.landscape?.kind, stony = scape === "scree" ? 2.6 : scape === "gravel-bar" ? 1.6 : scape === "cinder" ? 1.4 : scape === "outcrop" ? 0.7 : 0, flat = relief.level(x, z), clear = (px: number, pz: number) => flat || !relief.rocky(x + px, z + pz), stone = looseStone(c.rock ?? "granite");
  const lay = (q: Cover, i: number, k: number) => {
    const px = r(k + i * 7), pz = r(k + 1 + i * 7);
    if (!clear(px, pz)) return;
    const n = Math.floor(r(k + 2 + i * 7) * 3), [lo, hi] = q.size ?? [0.85, 1.15], t = 0.92 + r(k + 3 + i * 7) * 0.16, tint = q.id === "stones" ? stone.clone().multiplyScalar(t) : q.turf ? C(0).setRGB(...turfColour(c, season)) : C(0).setScalar(t);
    press.put(`cover:${q.id}:${n}`, () => q.make(n), place(x + px, surfaceHeight(near, x + px, z + pz) - 0.015, z + pz, r(k + 4 + i * 7) * 6.3, lo + r(k + 5 + i * 7) * (hi - lo)), tint);
  };
  for (let i = 0; i < stony; i++) if (r(90 + i) < stony / Math.ceil(stony)) lay({ ...STONES, size: [0.7, 2.6] }, i, 100);
  if (!open || scape === "lava" || scape === "glacier" || scape === "pan") return;
  const list = LOCAL[c.habitat?.colorway ?? ""] ?? COVER[eco] ?? COVER.default;
  const h = c.habitat, growth = h?.lushness ?? 0.72;
  const shade = Math.max(h?.grove ?? h?.cover ?? 0, h?.wet ?? 0);
  const dry = h?.rainSeasonBlooms ? season === "spring" || season === "winter" : h?.dry && (season === "summer" || season === "autumn");
  for (const [i, q] of list.entries()) {
    if (q.season && !q.season.test(season)) continue;
    if (q === PODS && (!dry || shade > 0.58)) continue;
    if (q.drift && noise(x / q.drift, z / q.drift, 60 + q.id.length * 7 + q.id.charCodeAt(0)) < (q.rare ?? 0.5)) continue;
    const damp = q.id === "fern" || q.id === "moss" || q.id === "toads" || q.id === "bromeliad";
    if (damp && shade < (dry ? 0.46 : 0.21)) continue;
    const rate = damp ? shade * (dry ? 0.6 : 1) : q.id === "sedge" ? (h?.wet ?? 0.5) : 1;
    if (r(10 + i) < q.thick * (1 - kept) * rate * (q.id === "stones" || dune ? 1 : 0.38 + growth * 0.65)) {
      lay(q, i, 20);
      break;
    }
  }
}
