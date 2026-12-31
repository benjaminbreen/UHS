import * as THREE from "three";
import type { TopographyCell, TopographySample } from "../../core/topography";
import { clay, part, tube, type Wild } from "./clay";
import { groundLayer, layAt, surfaceHeight, turfColour, WATERLINE } from "./ground";
import { hash, noise } from "./pixels";
import { rock as boulder } from "./leaves";
import { place, type Press, turfBlades } from "./plants";
import { TIER } from "./relief";
import { surfaces } from "./swatch";

export type Spot = { x: number; z: number; nx: number; nz: number };
type Point = [x: number, y: number, z: number, colour: THREE.Color, gloss: number, bond?: [number, number, number]];
/** Buffers that share vertices by place, so light runs smoothly from one piece into the next. */
export class Rock {
  pos: number[] = []; colour: number[] = []; gloss: number[] = []; bond: number[] = []; index: number[] = [];
  strip(rows: number, cols: number, at: (i: number, j: number) => Point) {
    const base = this.pos.length / 3;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const [x, y, z, c, g, b] = at(i, j); this.pos.push(x, y, z); this.colour.push(c.r, c.g, c.b); this.gloss.push(g); if (b) this.bond.push(...b); }
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = base + j * cols + i, b = a + 1, c = a + cols, d = c + 1; this.index.push(a, b, c, b, d, c); }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.colour, 3));
    g.setAttribute("gloss", new THREE.Float32BufferAttribute(this.gloss, 1));
    if (this.bond.length) g.setAttribute("bond", new THREE.Float32BufferAttribute(this.bond, 3));
    g.setIndex(this.index);
    g.computeVertexNormals();
    const n = g.attributes.normal, sums = new Map<string, number[]>();
    for (let i = 0; i < n.count; i++) { const k = `${Math.round(this.pos[i * 3] * 500)},${Math.round(this.pos[i * 3 + 1] * 500)},${Math.round(this.pos[i * 3 + 2] * 500)}`, s = sums.get(k); if (s) { s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); s.push(i); } else sums.set(k, [n.getX(i), n.getY(i), n.getZ(i), i]); }
    for (const s of sums.values()) if (s.length > 4) { const l = Math.hypot(s[0], s[1], s[2]) || 1; for (let q = 3; q < s.length; q++) n.setXYZ(s[q], s[0] / l, s[1] / l, s[2] / l); }
    return g;
  }
}

type Crag = {
  body: THREE.Color; foot: THREE.Color; second: THREE.Color; depth: number;
  /** How far out the face stands, from 0 at the brink to 1 at the foot. */
  lean: (t: number) => number;
  /** Size of the swells that break up its outline. */
  heave: number;
  /** Fallen pieces at the foot, per tile. */
  scree: number;
};
const C = (c: string) => new THREE.Color(c), line = (a: number, b: number) => (t: number) => a + (b - a) * t;
const CRAGS: Record<Wild, Crag> = {
  chalk: { body: C("#f3eee0"), foot: C("#c9bfa6"), second: C("#5b5a60"), depth: 0.13, lean: (t) => 0.1 + 0.08 * t + 0.2 * Math.max(0, t - 0.76) / 0.24, heave: 0.1, scree: 0.7 },
  limestone: { body: C("#dccfae"), foot: C("#8f8062"), second: C("#6e7257"), depth: 0.16, lean: (t) => 0.14 - 0.05 * Math.sin(t * 3.1) + 0.16 * t, heave: 0.16, scree: 0.45 },
  granite: { body: C("#b9a596"), foot: C("#6b5b58"), second: C("#a3a851"), depth: 0.2, lean: line(0.08, 0.36), heave: 0.24, scree: 1.1 },
  basalt: { body: C("#585c70"), foot: C("#292a37"), second: C("#8a8697"), depth: 0.12, lean: line(0.02, 0.1), heave: 0.05, scree: 0.5 },
  sandstone: { body: C("#e2ab5e"), foot: C("#96602f"), second: C("#f4d79a"), depth: 0.13, lean: (t) => 0.08 + 0.28 * (Math.floor(t * 3.2) / 3.2 * 0.6 + t * 0.4), heave: 0.12, scree: 0.6 },
  redstone: { body: C("#d2622f"), foot: C("#8c3520"), second: C("#f0a460"), depth: 0.13, lean: (t) => (t < 0.62 ? 0.1 + 0.05 * t : 0.13 + (t - 0.62) * 1.05), heave: 0.12, scree: 0.8 },
  shale: { body: C("#857c76"), foot: C("#474140"), second: C("#b0a596"), depth: 0.1, lean: line(0.06, 0.46), heave: 0.12, scree: 1.3 },
  laterite: { body: C("#b9603d"), foot: C("#74382a"), second: C("#dba071"), depth: 0.2, lean: (t) => 0.06 + 0.4 * t * t, heave: 0.1, scree: 0.35 },
};
export const cragOf = (c: TopographyCell, o?: TopographyCell): Wild => c.rock ?? o?.rock ?? "sandstone";
export const cragBody = (w: Wild) => CRAGS[w].body;
/** Loose stones have weathered longer than the face they fell from. */
export const looseStone = (w: Wild) => CRAGS[w].body.clone().lerp(CRAGS[w].foot, 0.45).lerp(C("#9a8f84"), 0.42);
const SNOW = C("#bccae2");
const skins = new Map<Wild, THREE.Material>();
export const cragSkin = (w: Wild) => { let m = skins.get(w); if (!m) skins.set(w, (m = clay({ vertex: true, gloss: true, detail: { ...surfaces().plaster, scale: 0.8, bump: 0.3 }, wild: { rock: w, depth: CRAGS[w].depth, second: CRAGS[w].second } }))); return m; };

const green = (q: TopographyCell) => q.surface === "grass" || q.surface === "damp" || q.surface === "dry";
/** Tips a model outward over an edge: 0 upright, a quarter turn level, more hanging. */
const hung = (x: number, y: number, z: number, turn: number, s: [number, number, number], tip: number) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, turn, 0, "YXZ")), new THREE.Vector3(...s));

/** The ground carried on over the drop behind the brink, to where the rock comes through. */
const BRINK: [number, number][] = [[-0.84, -0.03], [-0.7, 0.006], [-0.34, 0.03], [-0.2, 0.05], [-0.08, 0.045], [0.0, -0.05]];
/** Where the turf gives out, uphill of the line. */
const worn = (x: number, z: number) => (noise(x * 1.1, z * 1.1, 14) - 0.5) * 0.3 + (noise(x * 4.3, z * 4.3, 12) - 0.5) * 0.09;
export type Country = (x: number, z: number) => Float32Array;
export type Brinks = Map<string, { rock: Rock; lay: [number, number, number, number]; snow: boolean }>;
function brink(to: Brinks, near: TopographySample, l: Spot[], top: number, c: TopographyCell) {
  const m = l[l.length >> 1], v = layAt(near, m.x - m.nx * 0.45, m.z - m.nz * 0.45), lay = v.map((n) => +(n > 0.5)) as typeof v, snow = c.surface === "snow", id = `${lay.join()}${snow}`, white = new THREE.Color(1, 1, 1);
  let b = to.get(id);
  if (!b) to.set(id, (b = { rock: new Rock(), lay, snow }));
  b.rock.strip(BRINK.length, l.length, (i, j) => {
    const s = l[i], [out, up] = BRINK[j], w = j > 2 ? worn(s.x, s.z) : 0;
    return [s.x + s.nx * (out + w), top + up, s.z + s.nz * (out + w), white, j > 4 ? 0.7 : 1];
  });
}
/** Meshes for the brinks, in the ground's own material so there is no seam behind them. */
export function brinkMeshes(brinks: Brinks, country: Country) {
  return [...brinks.values()].map(({ rock, lay, snow }) => {
    const g = rock.build(), n = g.attributes.normal, count = n.count, v = new THREE.Vector3(), colour = new Float32Array(count * 3), under = new Float32Array(count * 3), lie = new Float32Array(count * 4), sand = new Float32Array(count * 3), dirt = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { const x = rock.pos[i * 3], z = rock.pos[i * 3 + 2], q = country(x, z), k = 0.9 + noise(x * 0.13, z * 0.13, 9) * 0.2; colour.set([q[0] * k, q[1] * k, q[2] * k], i * 3); under.set(q.subarray(3, 6), i * 3); lie.set(q.subarray(6, 10), i * 4); sand.set(q.subarray(10, 13), i * 3); dirt.set(q.subarray(13, 16), i * 3); }
    for (const [name, a, w] of [["color", colour, 3], ["under", under, 3], ["lie", lie, 4], ["sand", sand, 3], ["dirt", dirt, 3]] as const) g.setAttribute(name, new THREE.BufferAttribute(a, w));
    // Turf stays turf as it goes over: the ground's shader turns anything steeper to stone.
    for (let i = 0; i < count; i++) { v.fromBufferAttribute(n, i); v.y = rock.pos[i * 3 + 1] % TIER < 0.04 ? 9 : Math.max(v.y, 0.75); v.normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    g.setAttribute("plot", new THREE.BufferAttribute(new Float32Array(count * 2).fill(0.5), 2));
    g.setAttribute("strand", new THREE.BufferAttribute(new Float32Array(count * 3).map((_, i) => [-9, snow ? -1 : 0, rock.gloss[(i / 3) | 0]][i % 3]), 3));
    g.deleteAttribute("gloss");
    return new THREE.Mesh(g, groundLayer(lay));
  });
}

/** One step of a natural cliff. `m` counts steps down from the brink of `drop`. */
export function crag(rock: Rock, brinks: Brinks, press: Press, near: TopographySample, l: Spot[], k: number, c: TopographyCell, o: TopographyCell, season: string) {
  const w = cragOf(c, o), q = CRAGS[w], drop = c.height - o.height, m = c.height - k, crown = !m, last = k === o.height + 1, wet = o.surface === "water", top = k * TIER, foot = top - TIER - (last ? (wet ? 0.7 : 0.08) : 0), rows = last ? 10 : 9, eco = c.habitat?.ecology ?? "", tropic = /tropical/.test(eco);
  const at = (s: Spot, t: number, y: number) => { const deep = (m + t) / drop, calm = Math.min(1, deep * drop * 3.5 + 0.15); return q.lean(deep) + (noise(s.x * 1.35 + 3, s.z * 1.35 + y * 0.9, 5) - 0.5) * q.heave * calm * 1.4 + (noise(s.x * 3.4 + 9, s.z * 3.4 + y * 2.1, 6) - 0.5) * q.heave * 0.45 * calm; };
  const soft = green(c) && eco !== "desert", col = new THREE.Color(), lit = q.body.clone().lerp(new THREE.Color("#fff3da"), 0.3);
  rock.strip(rows, l.length, (i, j) => {
    const s = l[i], t = j / (rows - 1), y = top - 0.06 * +crown - t * (top - 0.06 * +crown - foot), out = at(s, t, y), low = last ? Math.min(1, Math.max(0, (y - (top - TIER) - 0.02) / 0.5)) : 1;
    col.copy(q.foot).lerp(q.body, 0.25 + 0.75 * low).lerp(lit, crown ? Math.max(0, 1 - Math.abs(t - 0.34) * 3.4) * 0.55 : 0).multiplyScalar((crown && t > 0.1 && t < 0.24 ? 0.86 : 1) * (0.62 + 0.38 * low) * (wet && y < top - TIER - WATERLINE + 0.1 ? 0.55 : 1));
    return [s.x + s.nx * out, y, s.z + s.nz * out, col, wet && low < 0.2 ? 0.5 : 0.1];
  });
  if (crown) {
    brink(brinks, near, l, top, c);
    // Bare rock comes through along the edge, so it reads from every side.
    const cap: [number, number, number][] = [[-0.3, -0.05, 0.8], [-0.17, 0.045, 0.98], [-0.04, 0.085, 1.08], [0.05, 0.05, 1.14], [NaN, -0.06, 1]];
    rock.strip(cap.length, l.length, (i, j) => { const s = l[i], [a, up, k2] = cap[j], end = at(s, 0, top - 0.06), out = Number.isNaN(a) ? end : Math.min(a, end - 0.02 * (4 - j)), lump = j && j < 4 ? (noise(s.x * 2.6, s.z * 2.6, 15) - 0.5) * 0.08 - (j < 3 ? 0.13 * Math.min(1, Math.max(0, (worn(s.x, s.z) - 0.01) / 0.06)) : 0) : 0; return [s.x + s.nx * out, top + up + lump, s.z + s.nz * out, col.copy(lit).lerp(SNOW, c.surface === "snow" ? 0.97 - j * 0.06 : 0).multiplyScalar(k2), 0.12]; });
  }
  const spot = (r: number) => { const t = r * (l.length - 1), a = l[Math.floor(t)], b = l[Math.min(l.length - 1, Math.floor(t) + 1)], f = t % 1; return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, nx: a.nx, nz: a.nz }; }, mid = l[l.length >> 1], r = (n: number) => hash(Math.round(mid.x * 16) + n * 7, Math.round(mid.z * 16) + k * 5, 83 + n);
  if (crown && soft) {
    const t = turfColour(c, season), long = tropic ? 1.5 : 1.25;
    for (let i = 0; i < 8; i++) {
      const s = spot((i + r(i) * 0.8) / 8), k2 = 0.95 + r(i + 20) * 0.25, w0 = worn(s.x, s.z), over = w0 > (tropic ? -0.02 : 0.05), out = over ? 0.1 : w0 - 0.13;
      press.put("verge", () => ({ parts: turfBlades(), mat: "blade", shadow: false }), hung(s.x + s.nx * out, top + 0.02, s.z + s.nz * out, Math.atan2(s.nx, s.nz) + (r(i + 40) - 0.5) * 0.5, [1.1, (over ? long : 0.9) * (0.8 + r(i + 30) * 0.7), 1], over ? 1.4 + r(i + 50) * 0.7 : 0.35 + r(i + 50) * 0.4), new THREE.Color(t[0] * k2, t[1] * k2, t[2] * k2));
    }
  }
  // Ferns and creepers find a hold wherever it is warm and wet.
  if (tropic) for (let i = 0; i < 3; i++) if (r(i + 60) < 0.6) { const s = spot(r(i + 63)), t = 0.25 + r(i + 66) * 0.55, y = top - t * TIER, out = at(s, t, y); press.put("fern", () => ({ parts: turfBlades(), mat: "blade", shadow: false }), hung(s.x + s.nx * out, y, s.z + s.nz * out, Math.atan2(s.nx, s.nz) + (r(i + 69) - 0.5), [2.1, 2 + r(i + 72), 2], 0.9 + r(i + 75) * 0.6), new THREE.Color(0.1, 0.3, 0.08)); }
  if (w === "basalt" && last) for (let i = 0; i < 9; i++) {
    // Columns stand proud of the face in two ranks, the outer one broken off short.
    const s = spot((i + 0.5) / 9), outer = i % 2, whole = drop * TIER, step = Math.floor(noise(s.x * 1.1, s.z * 1.1, 16) * 4) / 4, tall = (outer ? (0.1 + r(i) ** 1.7 * 0.8) * whole : whole - 0.05 - r(i) * 0.12 - step * Math.min(0.5, whole * 0.2)) + 0.1, out = q.lean(0.5) + (outer ? 0.12 : 0.03);
    if (outer && r(i + 9) < 0.3) continue;
    press.put("column", () => ({ parts: [part(tube(0.94, 1, 6), q.foot, [0, 0.5, 0], [0, 0, 0], 1, 0.22, lit)], mat: "solid" }), place(s.x + s.nx * out, top - TIER - 0.08, s.z + s.nz * out, r(i + 14) * 0.5, [0.115 + r(i + 18) * 0.035, tall, 0.115 + r(i + 22) * 0.035]), new THREE.Color().setScalar(0.66 + step * 0.22 + r(i + 26) * 0.42));
  }
  if (last && !wet) for (let i = 0; i < 3; i++) if (r(i + 80) < q.scree / 3) {
    const s = spot(r(i + 83)), out = q.lean(1) + 0.03 + r(i + 86) * 0.2, x = s.x + s.nx * out, z = s.z + s.nz * out, big = (w === "granite" ? 0.15 : 0.08) + r(i + 89) ** 2 * 0.15, v = Math.floor(r(i + 92) * 3);
    press.put(`scree:${w}:${v}`, () => ({ parts: [boulder(v * 7 + 3, looseStone(w), w === "sandstone" || w === "shale" || w === "redstone" ? 0.42 : 0.72)], mat: "solid" }), place(x, surfaceHeight(near, x, z) + big * 0.18, z, r(i + 95) * 6.3, big), new THREE.Color().setScalar(0.86 + r(i + 98) * 0.24));
  }
}
/** What finishes a natural cliff where a path breaks through it. */
export function shoulder(press: Press, s: Spot, top: number, c: TopographyCell) {
  const w = cragOf(c), q = CRAGS[w], r = (n: number) => hash(Math.round(s.x * 8), Math.round(s.z * 8), n);
  for (const [i, out, y, big] of [[0, 0.02, top - 0.42, 0.44], [1, 0.26, top - TIER + 0.12, 0.27], [2, -0.12, top + 0.02, 0.2]] as const) press.put(`crag:${w}:${i}`, () => ({ parts: [boulder(i * 5 + 2, q.body.clone().lerp(looseStone(w), 0.6), 1)], mat: "solid" }), place(s.x + s.nx * out + (r(i) - 0.5) * 0.12, y, s.z + s.nz * out + (r(i + 4) - 0.5) * 0.12, r(i + 8) * 6.3, [big, big * (i ? 1 : 1.35), big]), new THREE.Color().setScalar(0.92 + r(i + 12) * 0.16));
}
