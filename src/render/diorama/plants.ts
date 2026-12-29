import * as THREE from "three";
import type { TopographyCell, TopographySample } from "../../core/topography";
import { ball, block, clay, join, part, tube } from "./clay";
import { walls } from "./swatch";
import { cover } from "./cover";
import { plantMould, SHEDS, snowed } from "./flora";
import { CHUNK, elevation, layAt, surfaceHeight, turfColour } from "./ground";
import { reliefOf } from "./relief";
import { blade, clump, foliage, rock, v3 } from "./leaves";
import { hash, seedOf, type Pixels } from "./pixels";

export type Mould = { geo: THREE.BufferGeometry; mat: THREE.Material; shadow: boolean; /** What casts the shadow, where the model is too fine to. */ cast?: THREE.BufferGeometry };
export type Sprite = (name: string) => Pixels | undefined;

/** Masonry laid by where it stands, so courses run on from one piece to the next. */
const walling = (of: "ashlar" | "brick" | "rubble" | "mud", scale: number) => { const s = walls[of](); return clay({ vertex: true, gloss: true, veil: true, detail: { map: s.map, relief: s.relief, scale, bump: 0.95 } }); };
const mats = {
  leaf: () => clay({ vertex: true, gloss: true, sway: 0.012, veil: true, double: true, thin: true }),
  blade: () => clay({ vertex: true, gloss: true, sway: 0.5, double: true, thin: true }),
  crop: () => clay({ vertex: true, gloss: true, sway: 0.24, double: true, thin: true }),
  solid: () => clay({ vertex: true, gloss: true, veil: false }),
  flower: () => clay({ vertex: true, gloss: true, sway: 0.5, double: true, thin: true, buried: true }),
  mound: () => clay({ vertex: true, gloss: true, buried: true }),
  ashlar: () => walling("ashlar", 0.42),
  bricks: () => walling("brick", 0.5),
  rubble: () => walling("rubble", 0.4),
  daub: () => walling("mud", 0.3),
  timber: () => clay({ vertex: true, gloss: true }),
  afloat: () => clay({ vertex: true, gloss: true, afloat: true }),
};
const made: Partial<Record<keyof typeof mats, THREE.Material>> = {};
export const mat = (k: keyof typeof mats) => (made[k] ??= mats[k]());

/** A plant of a field crop, and how many stand in a cell. */
function cropMould(crop: string, stage: string): { parts: THREE.BufferGeometry[]; n: number } | undefined {
  if (stage === "bare") return undefined;
  const C = (c: string) => new THREE.Color(c), ripe = stage === "ripe", s = seedOf(crop) % 999;
  if (stage === "stubble") return { parts: clump(11, 0.2, 0.05, 0.2, 0.05, C("#9c7b35"), C("#e3c872"), s, 0.1, 1), n: 4 };
  if (stage === "sown") return { parts: clump(6, 0.17, 0.12, 0.05, 0.16, C("#236b32"), C("#7cc24c"), s, 0.2, 2), n: 4 };
  if (/wheat|barley|rye|oats|millet|teff|rice|flax/.test(crop)) {
    const tall = 0.86, low = C(ripe ? "#a2741f" : "#1f5f2c"), high = C(ripe ? "#ffd65c" : "#79bd45"), out = clump(15, tall, 0.115, 0.23, 0.13, low, high, s, 0.2);
    if (ripe) for (let i = 0; i < 6; i++) out.push(part(ball(7, 5), "#f2c445", [Math.cos(i * 2.4) * 0.2, tall * 0.94 - (i % 3) * 0.06, Math.sin(i * 2.4) * 0.2], [0.35, i, 0.3], [0.045, 0.13, 0.045], 0.45));
    return { parts: out, n: 4 };
  }
  if (/maize|sorghum|sugarcane|sugar/.test(crop)) return { parts: [part(tube(0.8, 1, 7), "#6fa03c", [0, 0.8, 0], [0, 0, 0], [0.05, 1.6, 0.05], 0.4), ...clump(11, 1.35, 0.17, 0.05, 0.42, C("#2f7d34"), C(ripe ? "#c9c04f" : "#86c74a"), s, 0.45, 4), ...(ripe ? [part(ball(9, 7), "#ffcf3d", [0.12, 0.95, 0.08], [0, 0, -0.4], [0.075, 0.2, 0.075], 0.6)] : [])], n: 2 };
  if (/vine|beans|grape|hops/.test(crop)) return { parts: [part(tube(), "#8d6238", [0, 0.6, 0], [0, 0, 0], [0.045, 1.2, 0.045], 0.2), ...foliage(v3(0, 0.75, 0), [0.32, 0.5, 0.32], 0.25, C("#1f6a32"), C("#7cc04a"), s, 70), ...(ripe ? [0, 1, 2].map((i) => part(ball(8, 6), /vine|grape/.test(crop) ? "#6b2f8f" : "#d94b3a", [Math.cos(i * 2.1) * 0.32, 0.6 + i * 0.12, Math.sin(i * 2.1) * 0.32], [0, 0, 0], [0.08, 0.12, 0.08], 0.8)) : [])], n: 1 };
  if (/tea|cotton|tobacco|mulberry|olive|orchard|date/.test(crop)) return { parts: [...foliage(v3(0, 0.34, 0), [0.36, 0.32, 0.36], 0.24, C("#155233"), C("#5aae4a"), s, 90), ...(ripe && /cotton/.test(crop) ? [0, 1, 2, 3, 4].map((i) => part(ball(8, 6), "#ffffff", [Math.cos(i * 1.3) * 0.3, 0.45 + (i % 2) * 0.12, Math.sin(i * 1.3) * 0.3], [0, 0, 0], 0.085, 0.1)) : [])], n: 1 };
  if (/squash|pumpkin|melon|gourd/.test(crop)) return { parts: [...clump(11, 0.36, 0.3, 0.24, 0.26, C("#256e33"), C("#74b944"), s, 0.35), ...(ripe ? [part(ball(12, 8), "#f08a24", [0.12, 0.15, 0.1], [0, 0, 0], [0.2, 0.15, 0.2], 0.7)] : [])], n: 1 };
  // Leafy rows: cabbages, turnips, roots.
  return { parts: [...clump(13, 0.34, 0.24, 0.07, 0.24, C("#17542c"), C("#6fbb48"), s, 0.25, 3), ...(ripe ? [part(ball(10, 7), "#b9e37e", [0, 0.14, 0], [0, 0, 0], [0.15, 0.13, 0.15], 0.5)] : [])], n: 4 };
}

let ghost: THREE.Material | undefined;
/** Drawn only into the shadow map. */
const unseen = () => (ghost ??= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
/** Collects placed copies and turns them into instanced meshes. */
export class Press {
  private piles = new Map<string, { m: THREE.Matrix4[]; c: THREE.Color[] }>();
  static moulds = new Map<string, Mould | null>();
  put(key: string, make: () => { parts: THREE.BufferGeometry[]; mat: keyof typeof mats; shadow?: boolean } | undefined, m: THREE.Matrix4, tint?: THREE.Color) {
    let mould = Press.moulds.get(key);
    if (mould === undefined) {
      const made = make();
      mould = made ? { cast: made.parts.some((g) => g.userData.heart) ? join(made.parts.filter((g) => g.userData.heart || g.attributes.position.count < 400).map((g) => g.clone())) : undefined, geo: join(made.parts), mat: mat(made.mat), shadow: made.shadow ?? true } : null;
      Press.moulds.set(key, mould);
    }
    if (!mould) return false;
    let pile = this.piles.get(key);
    if (!pile) this.piles.set(key, (pile = { m: [], c: [] }));
    pile.m.push(m);
    pile.c.push(tint ?? new THREE.Color(1, 1, 1));
    return true;
  }
  flush(to: THREE.Object3D) {
    for (const [key, pile] of this.piles) {
      const mould = Press.moulds.get(key)!, mesh = new THREE.InstancedMesh(mould.geo, mould.mat, pile.m.length);
      pile.m.forEach((m, i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, pile.c[i]); });
      mesh.castShadow = mould.shadow && !mould.cast;
      if (mould.cast && mould.shadow) {
        const shade = new THREE.InstancedMesh(mould.cast, unseen(), pile.m.length);
        shade.instanceMatrix = mesh.instanceMatrix;
        shade.castShadow = true;
        shade.computeBoundingSphere();
        shade.name = `press:shade:${key}`;
        to.add(shade);
      }
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      mesh.name = `press:${key}`;
      to.add(mesh);
    }
  }
}
export const place = (x: number, y: number, z: number, turn = 0, s: number | [number, number, number] = 1, tip = 0) =>
  new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, turn, 0)), typeof s === "number" ? v3(s, s, s) : v3(...s));

export type Garden = {
  sample: TopographySample; season: string; year: number; sprite: Sprite;
  decoration(x: number, z: number): { sprite: string; id: string } | undefined;
  /** What colour a kind of rock is. */
  stone(rock: NonNullable<TopographyCell["rock"]>): THREE.Color;
  tile(x: number, z: number): { cut?: unknown; dug?: unknown; stage?: unknown; picked?: unknown; trodden?: unknown } | undefined;
};
/** Everything growing, lying or laid along a ledge in one chunk. Returns what it could not model. */
export function* dress(near: TopographySample, cx: number, cz: number, g: Garden, group: THREE.Group) {
  const relief = reliefOf(near), press = new Press(), rest: { sprite: string; id: string; x: number; z: number }[] = [];
  for (let z = cz * CHUNK; z < (cz + 1) * CHUNK; z++) {
    yield;
    for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
      const c = near(x, z);
      if (!c) continue;
      const flat = relief.level(x, z), clear = (px: number, pz: number) => flat || !relief.rocky(x + px, z + pz);
      const r = (k: number) => hash(x, z, k), d = g.decoration(x, z), y = (dx: number, dz: number) => surfaceHeight(near, x + dx, z + dz);
      if (d && !(/grass-tuft|fungi|low-|flower/.test(d.sprite) && !clear(0.5, 0.5))) {
        const tuft = /grass-tuft/.test(d.sprite), px = 0.5 + (tuft ? (r(1) - 0.5) * 0.4 : (r(1) - 0.5) * 0.16), pz = 0.5 + (tuft ? (r(2) - 0.5) * 0.4 : 0.08);
        const name = g.season === "autumn" || g.season === "spring" || g.season === "winter" ? seasonal(d.sprite, g, !/tropical|desert|savanna/.test(c.habitat?.ecology ?? "")) : d.sprite, variant = Math.floor(r(3) * 3), size = tuft ? 0.8 + r(4) * 0.35 : 0.9 + r(4) * 0.22;
        const turf = tuft ? turfColour(c, g.season) : undefined;
        const white = c.surface === "snow" && !/reed|cattail|tuft/.test(name), stone = c.rock && /^rock$|nature-(rock|boulder|stone|outcrop|pebble)|boulder/.test(name) ? c.rock : undefined;
        const ok = press.put(`${name}:${variant}:${stone ?? ""}:${white}`, () => { const m = plantMould(name, g.sprite(name) ?? g.sprite(d.sprite), variant, stone && g.stone(stone)); return m && white ? { ...m, parts: snowed(m.parts) } : m; }, place(x + px, y(px, pz) - 0.03, z + pz, r(5) * 6.28, size),
          turf ? new THREE.Color(0.75 + turf[0] * 0.55, 0.72 + turf[1] * 0.46, 0.8 + turf[2] * 0.5) : new THREE.Color().setScalar(0.92 + r(6) * 0.16));
        if (!ok) rest.push({ sprite: d.sprite, id: d.id, x: x + 0.5, z: z + 0.55 });
      }
      const f = c.field, worked = g.tile(x, z);
      if (f && !f.ditch && !f.unplanted && !(worked?.cut || worked?.dug || worked?.picked)) {
        const stage = f.stage as string, key = `crop:${f.crop}:${stage}`;
        const n = cropCount.get(key) ?? cropMould(f.crop, stage)?.n ?? 0;
        cropCount.set(key, n);
        for (let i = 0; i < n; i++) {
          const a = n === 1 ? 0.5 : n === 2 ? 0.25 + i * 0.5 : 0.25 + (i % 2) * 0.5, b = n === 1 || n === 2 ? 0.5 : 0.25 + (i >> 1) * 0.5;
          if (!clear(a, b)) continue;
          press.put(key, () => { const m = cropMould(f.crop, stage)!; return { parts: m.parts, mat: "crop" }; }, place(x + a + (r(i + 20) - 0.5) * 0.1, y(a, b) - 0.02, z + b, r(i + 30) * 6.28, 0.88 + r(i + 40) * 0.24), new THREE.Color().setScalar(0.92 + r(i + 50) * 0.16));
        }
      }
      if (f?.fence) for (const [bit, dx, dz, along] of EDGES) if (f.fence & bit) boundary(press, f.boundary && f.boundary !== "bund" && f.boundary !== "ditch" ? f.boundary : f.enclosure ?? "fence", x + dx, y(Math.min(0.98, Math.max(0.02, dx)), Math.min(0.98, Math.max(0.02, dz))), z + dz, along, r);
      if (!f && !d && (c.surface === "grass" || c.surface === "damp" || c.surface === "dry") && !c.feature && !c.pavement && !c.bridge && !(c.groundWear && c.groundWear > 0.35)) {
        const turf = turfColour(c, g.season), bare = c.pathArt?.length;
        for (let i = 0; i < 2; i++) if (r(60 + i) < (bare ? 0.08 : 0.26)) {
          const px = r(62 + i), pz = r(64 + i);
          if (!clear(px, pz)) continue;
          press.put("sprig", sprig, place(x + px, y(px, pz) - 0.02, z + pz, r(66 + i) * 6, 0.75 + r(68 + i) * 0.6), new THREE.Color(turf[0] * 1.02, turf[1] * 1.05, turf[2]));
        }
      }
      if (!d && !worked?.dug) cover(press, near, relief, x, z, c, g.season);
      if (g.season !== "winter" || c.surface !== "snow") fringe(press, near, x, z, c, g.season, y);
      if (c.surface === "soil" && !c.field && r(80) < 0.07 && clear(r(81), r(82))) press.put("pebble", () => ({ parts: [rock(9, new THREE.Color("#d9c3a0"))], mat: "solid", shadow: false }), place(x + r(81), y(r(81), r(82)) + 0.01, z + r(82), r(83) * 6, 0.05 + r(84) * 0.06));
      if (c.bridge || c.pier) deck(press, near, x, z, c, r);
    }
  }
  yield;
  press.flush(group);
  return rest;
}
/** A few short blades, lit as the ground is. */
export const turfBlades = () => [0, 1, 2, 3, 4, 5].map((k) => { const b = blade((k - 2.5) * 0.045, (k % 2) * 0.02, 0.13 + (k % 3) * 0.045, 0.06, 0.05 + (k % 3) * 0.03, (k - 2.5) * 0.3, new THREE.Color(0.45, 0.45, 0.45), new THREE.Color(1.3, 1.24, 1.1), 0.03, 2); const n = b.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.25, 0.95, n.getZ(i) * 0.25); return b; });
/** Turf spilling over the edge of whatever is laid beside it. */
function fringe(press: Press, near: TopographySample, x: number, z: number, c: TopographyCell, season: string, y: (dx: number, dz: number) => number) {
  if (c.surface === "water" || c.bridge || c.field) return;
  const bare = (px: number, pz: number) => { const l = layAt(near, px, pz); return l[0] + l[1] + l[2] + l[3] > 0.5; };
  // Most cells are all one thing, and four looks settle it.
  const corners = [bare(x + 0.08, z + 0.08), bare(x + 0.92, z + 0.08), bare(x + 0.08, z + 0.92), bare(x + 0.92, z + 0.92), bare(x + 0.5, z + 0.5)];
  if (corners.every((v) => v === corners[0])) return;
  const turf = turfColour(c, season), tint = new THREE.Color(turf[0] * 1.05, turf[1] * 1.08, turf[2]);
  for (let i = 0; i < 20; i++) {
    const px = hash(x * 31 + i, z, 91), pz = hash(x, z * 31 + i, 92);
    if (bare(x + px, z + pz) || reliefOf(near).rocky(x + px, z + pz)) continue;
    for (const [dx, dz] of [[0, 0.12], [0.12, 0], [-0.12, 0], [0, -0.12]]) if (bare(x + px + dx, z + pz + dz)) {
      press.put("fringe", () => { const parts = [0, 1, 2, 3, 4].map((k) => blade((k - 2) * 0.05, 0, 0.11 + (k % 2) * 0.05, 0.075, 0.1 + (k % 3) * 0.035, (k - 2) * 0.24, new THREE.Color(0.55, 0.55, 0.55), new THREE.Color(1.12, 1.08, 1), 0.02, 2)); for (const b of parts) { const n = b.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, n.getX(k) * 0.2, 0.96, n.getZ(k) * 0.2); } return { parts, mat: "blade", shadow: false }; }, place(x + px, y(px, pz) - 0.015, z + pz, Math.atan2(dx, dz) + (hash(i, x, 93) - 0.5) * 0.7, 0.8 + hash(i, z, 94) * 0.55), tint);
      break;
    }
  }
}
/** Short turf, lit as the ground is so it reads as texture and not as weeds. */
const sprig = () => {
  const parts = clump(9, 0.17, 0.09, 0.13, 0.09, new THREE.Color(0.6, 0.6, 0.6), new THREE.Color(1.2, 1.14, 1.05), 3, 0.02, 2);
  for (const g of parts) { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.12, 0.99, n.getZ(i) * 0.12); }
  return { parts, mat: "blade" as const, shadow: false };
};
const cropCount = new Map<string, number>();
const EDGES = [[1, 0.5, 0, 0], [2, 1, 0.5, 1], [4, 0.5, 1, 0], [8, 0, 0.5, 1]] as const;
const seasonal = (sprite: string, g: Garden, cold: boolean) => {
  const name = `${sprite}-${g.season === "winter" ? "bare" : g.season}`;
  return (g.season === "winter" ? cold && SHEDS.test(sprite) : g.sprite(name)) ? name : sprite;
};
const N4 = [[0, -1, 0], [1, 0, 1], [0, 1, 0], [-1, 0, 1]] as const;
function deck(press: Press, near: TopographySample, x: number, z: number, c: TopographyCell, r: (k: number) => number) {
  const over = (dx: number, dz: number) => { const n = near(x + dx, z + dz); return !!n && n.surface === "water" && !n.bridge && !n.pier; }, y = elevation(near, x + 0.5, z + 0.5);
  const along = over(0, -1) || over(0, 1), stone = c.feature === "paving" || !!c.pavement;
  for (let i = 0; i < 3; i++) press.put(stone ? "slabdeck" : "plank", () => ({ parts: [part(block(1.02, 0.16, 0.32, 0.22), stone ? "#cfc4b0" : "#a9713d", [0, 0, 0], [0, 0, 0], 1, 0.25, stone ? "#f1e8d6" : "#d79d5c")], mat: "solid" }), place(x + (along ? (i + 0.5) / 3 : 0.5), y - 0.07 + (r(i) - 0.5) * 0.02, z + (along ? 0.5 : (i + 0.5) / 3), along ? Math.PI / 2 : 0), new THREE.Color().setScalar(0.88 + r(i + 5) * 0.2));
  for (const [dx, dz, turn] of N4) if (over(dx, dz)) {
    press.put(stone ? "parapet" : "rail", () => ({ parts: stone ? [part(block(1.02, 0.5, 0.24, 0.3), "#d9cdb6", [0, 0.25, 0], [0, 0, 0], 1, 0.25, "#fbf2df")] : [part(block(0.13, 0.85, 0.13, 0.3), "#8a5930", [-0.42, 0.25, 0]), part(tube(1, 1, 8), "#c58b4e", [0, 0.56, 0], [0, 0, Math.PI / 2], [0.055, 1.04, 0.055], 0.3)], mat: "solid" }), place(x + 0.5 + dx * 0.45, y, z + 0.5 + dz * 0.45, turn ? Math.PI / 2 : 0));
  }
}
function boundary(press: Press, kind: string, x: number, y: number, z: number, along: number, r: (k: number) => number) {
  const turn = along ? Math.PI / 2 : 0;
  if (/hedge/.test(kind)) return void press.put("hedge", () => ({ parts: foliage(v3(0, 0.45, 0), [0.62, 0.5, 0.36], 0.28, new THREE.Color("#0f4a34"), new THREE.Color("#4d9c4c"), 5, 90), mat: "leaf" }), place(x, y, z, turn));
  if (/wall|stone|mud|dry/.test(kind)) {
    const mud = /mud/.test(kind);
    for (let i = 0; i < 3; i++) press.put(mud ? "mudwall" : "drystone", () => ({ parts: mud ? [part(block(0.4, 0.8, 0.3, 0.4), "#b98a58", [0, 0.4, 0], [0, 0, 0], 1, 0.1, "#dcb07c")] : [part(block(0.36, 0.3, 0.34, 0.42), "#a39a8b", [0, 0.14, 0], [0, 0, 0], 1, 0.15), part(block(0.34, 0.26, 0.3, 0.42), "#c1b8a6", [0.03, 0.41, 0], [0, 0.1, 0], 1, 0.15)], mat: "solid" }), place(x + (along ? 0 : (i - 1) / 3), y - 0.03, z + (along ? (i - 1) / 3 : 0), turn + (r(i + 90) - 0.5) * 0.14, 0.95 + r(i + 93) * 0.12), new THREE.Color().setScalar(0.88 + r(i + 96) * 0.2));
    return;
  }
  press.put("fence", fenceParts, place(x, y, z, turn), new THREE.Color().setScalar(0.92 + r(99) * 0.14));
}
export const fenceParts = () => ({ parts: [part(block(0.15, 0.95, 0.15, 0.35), "#8f5d31", [-0.42, 0.42, 0], [0, 0, 0], 1, 0.2, "#c98f52"), part(block(1.06, 0.12, 0.08, 0.3), "#b87d44", [0, 0.68, 0.02], [0, 0, 0.02]), part(block(1.06, 0.12, 0.08, 0.3), "#a86f3a", [0, 0.36, 0.02], [0, 0, -0.02])], mat: "solid" as const });
export { foliage, clump };
