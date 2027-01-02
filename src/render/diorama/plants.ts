import * as THREE from "three";
import type { TopographyCell, TopographySample } from "../../core/topography";
import { ball, block, clay, join, part, tube } from "./clay";
import { walls } from "./swatch";
import { cover, flowering } from "./cover";
import { looseStone } from "./crags";
import { plantMould, SHEDS, snowed } from "./flora";
import { CHUNK, elevation, layAt, surfaceHeight, turfColour } from "./ground";
import { reliefOf } from "./relief";
import { blade, clump, foliage, v3 } from "./leaves";
import { hash, noise, seedOf, type Pixels } from "./pixels";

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
export const plantMats = (Object.keys(mats) as (keyof typeof mats)[]).map((k) => () => mat(k));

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
  /** Whether something people have put there stands on a tile. */
  taken(x: number, z: number): boolean;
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
      const f = c.field, worked = g.tile(x, z), tuft = !!d && /grass-tuft/.test(d.sprite);
      const uncut = !worked?.cut && !worked?.dug && !worked?.stage;
      if (d?.sprite === "flowers") {
        if (uncut) flowering(press, near, relief, x, z, c, true);
      } else if (d && !(/grass-tuft|fungi|low-|flower/.test(d.sprite) && !clear(0.5, 0.5))) {
        const px = 0.5 + (tuft ? (r(1) - 0.5) * 0.4 : (r(1) - 0.5) * 0.16), pz = 0.5 + (tuft ? (r(2) - 0.5) * 0.4 : 0.08);
        const name = g.season === "autumn" || g.season === "spring" || g.season === "winter" ? seasonal(d.sprite, g, !/tropical|desert|savanna/.test(c.habitat?.ecology ?? "")) : d.sprite, variant = Math.floor(r(3) * 3), size = tuft ? (0.54 + r(4) * 0.52) * (0.78 + (c.habitat?.lushness ?? 0.6) * 0.33) : 0.9 + r(4) * 0.22;
        const turf = tuft ? turfColour(c, g.season) : undefined;
        const white = c.surface === "snow" && !/reed|cattail|tuft/.test(name), stone = c.rock && /^rock$|nature-(rock|rubble|boulder|stone|outcrop|pebble)|boulder/.test(name) ? c.rock : undefined;
        const ok = press.put(`${name}:${variant}:${stone ?? ""}:${white}`, () => { const m = plantMould(name, g.sprite(name) ?? g.sprite(d.sprite), variant, stone && g.stone(stone)); return m && white ? { ...m, parts: snowed(m.parts) } : m; }, place(x + px, y(px, pz) - 0.03, z + pz, r(5) * 6.28, size),
          turf ? new THREE.Color(0.75 + turf[0] * 0.55, 0.72 + turf[1] * 0.46, 0.8 + turf[2] * 0.5) : new THREE.Color().setScalar(0.92 + r(6) * 0.16));
        if (!ok) rest.push({ sprite: d.sprite, id: d.id, x: x + 0.5, z: z + 0.55 });
      }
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
      const free = !d && uncut && !g.taken(x, z);
      if (!f && uncut && (free || tuft)) flowering(press, near, relief, x, z, c, false);
      if (!f && free && (c.surface === "grass" || c.surface === "damp" || c.surface === "dry") && !c.feature && !c.pavement && !c.bridge && !(c.groundWear && c.groundWear > 0.35)) {
        const turf = turfColour(c, g.season), bare = c.pathArt?.length;
        for (let i = 0; i < 2; i++) if (r(60 + i) < (bare ? 0.035 : 0.065 + (c.habitat?.lushness ?? 0.65) * 0.18)) {
          const px = r(62 + i), pz = r(64 + i);
          if (!clear(px, pz)) continue;
          press.put("sprig", sprig, place(x + px, y(px, pz) - 0.02, z + pz, r(66 + i) * 6, 0.75 + r(68 + i) * 0.6), new THREE.Color(turf[0] * 1.02, turf[1] * 1.05, turf[2]));
        }
      }
      if (free) cover(press, near, relief, x, z, c, g.season);
      if (g.season !== "winter" || c.surface !== "snow") { verge(press, near, x, z, c, g.season, y); if (free) meadow(press, near, x, z, c, g.season, y); }
      if (c.bridge || c.pier) deck(press, near, x, z, c, r);
    }
  }
  yield;
  press.flush(group);
  return rest;
}
/** A few short blades, lit as the ground is. */
export const turfBlades = () => [0, 1, 2, 3, 4, 5].map((k) => { const b = blade((k - 2.5) * 0.045, (k % 2) * 0.02, 0.13 + (k % 3) * 0.045, 0.06, 0.05 + (k % 3) * 0.03, (k - 2.5) * 0.3, new THREE.Color(0.45, 0.45, 0.45), new THREE.Color(1.3, 1.24, 1.1), 0.03, 2); const n = b.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.25, 0.95, n.getZ(i) * 0.25); return b; });
/** A tuft with body: each blade keeps some of its own shape, and enough of the ground's light to belong to it. */
export const tuft = (n: number, tall: number, wide: number, spread: number, lean: number, seed: number, upright: number) => () => {
  const parts = clump(n, tall, wide, spread, lean, new THREE.Color(0.26, 0.36, 0.34), new THREE.Color(1.02, 1.16, 0.82), seed, 0.42, 3);
  for (const g of parts) { const m = g.attributes.normal; for (let i = 0; i < m.count; i++) { const x = m.getX(i) * (1 - upright), z = m.getZ(i) * (1 - upright), y = m.getY(i) + upright, l = Math.hypot(x, y, z); m.setXYZ(i, x / l, y / l, z / l); } }
  return { parts, mat: "blade" as const };
};
/** A stone worn round by feet and rain, mostly sunk. */
export const cobble = (seed: number) => () => { const g = new THREE.SphereGeometry(1, 14, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.1 * Math.sin(a * 2 + seed) + 0.07 * Math.sin(a * 3 + seed * 2.3); p.setXYZ(i, x * k, Math.sign(p.getY(i)) * Math.abs(p.getY(i)) ** 0.7 * 0.4, z * k * 0.84); } g.computeVertexNormals(); return { parts: [part(g, new THREE.Color(0.62, 0.6, 0.6), [0, 0, 0], [0, 0, 0], 1, 0.34, new THREE.Color(1.06, 1.04, 1))], mat: "solid" as const }; };
/** Where turf meets what is laid beside it: blades spill over the edge, taller ones stand behind, and stones lie along the bare side. */
function verge(press: Press, near: TopographySample, x: number, z: number, c: TopographyCell, season: string, y: (dx: number, dz: number) => number) {
  if (c.surface === "water" || c.bridge || c.field) return;
  const lay = (px: number, pz: number) => layAt(near, px, pz), bare = (px: number, pz: number) => { const l = lay(px, pz); return l[0] + l[1] + l[2] + l[3] > 0.5; };
  const stony = looseStone(c.rock ?? "limestone"), set = (px: number, pz: number, i: number, lo: number, hi: number) => { const s = lo + hash(i, z, 97) ** 2 * (hi - lo); press.put(`cobble${Math.floor(hash(x, i, 98) * 3)}`, cobble(Math.floor(hash(x, i, 98) * 3) * 2 + 1), place(x + px, y(px, pz) + s * 0.06, z + pz, hash(i, x, 96) * 6.3, s), stony.clone().lerp(new THREE.Color(0.62, 0.55, 0.44), 0.45).multiplyScalar(0.8 + hash(i, x, 99) * 0.35)); };
  // Most cells are all one thing, and four looks settle it.
  const corners = [bare(x + 0.08, z + 0.08), bare(x + 0.92, z + 0.08), bare(x + 0.08, z + 0.92), bare(x + 0.92, z + 0.92), bare(x + 0.5, z + 0.5)];
  if (corners.every((v) => v === corners[0])) {
    // Out in the open, stones lie in loose drifts.
    if (corners[0] && !c.pavement && noise(x * 0.31, z * 0.31, 44) > 0.6 && hash(x, z, 45) < 0.4 && lay(x + 0.5, z + 0.5)[0] > 0.6 && !c.waterVisual) for (let i = 0; i < 1 + hash(x, z, 46) * 2; i++) set(hash(x, i, 47), hash(z, i, 48), i, 0.05, 0.17);
    return;
  }
  const turf = turfColour(c, season), tint = new THREE.Color(turf[0] * 1.02, turf[1] * 1.06, turf[2] * 0.95);
  for (let i = 0; i < 46; i++) {
    const px = hash(x * 31 + i, z, 91), pz = hash(x, z * 31 + i, 92), here = lay(x + px, z + pz), open = here[0] + here[1] + here[2] + here[3] > 0.5;
    if (reliefOf(near).rocky(x + px, z + pz)) continue;
    if (open) { if (i < 9 && here[0] > 0.6) for (const [dx, dz] of [[0, 0.24], [0.24, 0], [-0.24, 0], [0, -0.24]]) if (!bare(x + px + dx, z + pz + dz)) { set(px, pz, i, 0.06, 0.18); break; } continue; }
    for (const [dx, dz] of [[0, 0.13], [0.13, 0], [-0.13, 0], [0, -0.13]]) if (bare(x + px + dx, z + pz + dz)) {
      const k = Math.floor(hash(i, x, 95) * 2);
      press.put(`verge${k}`, tuft(10, 0.24, 0.075, 0.1, 0.13, k + 4, 0.5), place(x + px, y(px, pz) - 0.02, z + pz, Math.atan2(dx, dz) + (hash(i, x, 93) - 0.5) * 0.9, 0.75 + hash(i, z, 94) * 0.6), tint);
      break;
    }
  }
}
/** Open grass left to grow comes up in beds, thick enough to wade through. */
function meadow(press: Press, near: TopographySample, x: number, z: number, c: TopographyCell, season: string, y: (dx: number, dz: number) => number) {
  if (c.surface !== "grass" && c.surface !== "damp" || c.field || c.pathArt?.length || (c.tended ?? 0) + (c.groundWear ?? 0) > 0.3 || c.ramp || /desert|tundra/.test(c.habitat?.ecology ?? "")) return;
  const h = c.habitat, growth = h?.lushness ?? 0.65, shade = h?.grove ?? h?.cover ?? 0;
  const bed = noise(x * 0.17, z * 0.17, 71) * 0.7 + noise(x * 0.42, z * 0.42, 72) * 0.3;
  const thick = Math.min(1, (bed - 0.69 + growth * 0.15 - shade * 0.13) * 7);
  if (thick <= 0) return;
  const turf = turfColour(c, season), tint = new THREE.Color(turf[0] * 0.92, turf[1] * 0.95, turf[2] * 0.89);
  for (let i = 0; i < 5; i++) {
    const px = hash(x, z, 73 + i), pz = hash(x, z, 79 + i), k = Math.floor(hash(x, z, 85 + i) * 3);
    if (hash(x, z, 88 + i) > 0.15 + thick * 0.8 || reliefOf(near).rocky(x + px, z + pz)) continue;
    const l = layAt(near, x + px, z + pz); if (l[0] + l[1] + l[2] + l[3] > 0.3) continue;
    press.put(`meadow${k}`, tuft(11, 0.44, 0.095, 0.2, 0.22, k + 11, 0.4), place(x + px, y(px, pz) - 0.03, z + pz, hash(x, z, 91 + i) * 6.3, 0.42 + thick * 0.32 + growth * 0.19 + hash(x, z, 94 + i) * 0.26), tint.clone().multiplyScalar(0.9 + hash(x, z, 97 + i) * 0.24));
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
