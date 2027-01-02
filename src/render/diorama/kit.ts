import * as THREE from "three";
import { bake, clay, join, part, tube, type Paint } from "./clay";
import { hash } from "./pixels";
import { groundSwatches, straw, surfaces, walls, type Swatch } from "./swatch";

export const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = v(0, 1, 0);
export const C = (c: THREE.ColorRepresentation) => new THREE.Color(c);
export const dim = (c: THREE.ColorRepresentation, k: number) => C(c).multiplyScalar(k);
/** The corners of a box with its edges taken off: each a corner's signs and the axis its face looks along. */
const chamfer = (() => {
  const signs: number[][] = [], axes: number[] = [], nor: number[] = [], index: number[] = [], ids = new Map<string, number>();
  const vert = (s: number[], axis: number) => { const key = s.join() + axis; let i = ids.get(key); if (i === undefined) { ids.set(key, (i = signs.length)); signs.push(s); axes.push(axis); nor.push(...s.map((q, k) => (k === axis ? q : 0))); } return i; };
  const tri = (a: number, b: number, c: number) => { const p = [a, b, c].map((i) => new THREE.Vector3(...signs[i].map((q, k) => q * (k === axes[i] ? 1 : 0.8)))), n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])); index.push(...(n.dot(p[0].add(p[1]).add(p[2])) < 0 ? [a, c, b] : [a, b, c])); };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const c = [0, 0, 0]; c[a] = s; c[(a + 1) % 3] = x; c[(a + 2) % 3] = y; return vert(c, a); }); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); }
  const flat = index.length;
  for (let a = 0; a < 3; a++) for (const x of [-1, 1]) for (const y of [-1, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3, p = (e: number, axis: number) => { const s = [0, 0, 0]; s[a] = e; s[b] = x; s[c] = y; return vert(s, axis); }; tri(p(-1, b), p(1, b), p(1, c)); tri(p(-1, b), p(1, c), p(-1, c)); }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(vert([x, y, z], 0), vert([x, y, z], 1), vert([x, y, z], 2));
  const all = new THREE.BufferAttribute(new Uint16Array(index), 1);
  return { signs, axes, normal: new THREE.BufferAttribute(new Float32Array(nor), 3), all, faces: new THREE.BufferAttribute(new Uint16Array(index.slice(0, flat)), 1) };
})();
/** A box with its edges taken off: a building has thousands, so each is 44 triangles, or 12 where it is too thin to tell. */
export function block(w: number, h: number, d: number, r = 0.16) {
  const least = Math.min(w, h, d), cut = Math.min(least * r, 0.06), thin = least < 0.065 || cut < 0.006, k = thin ? 0 : cut, { signs, axes } = chamfer, pos = new Float32Array(signs.length * 3), g = new THREE.BufferGeometry();
  for (let i = 0; i < signs.length; i++) { const s = signs[i], a = axes[i]; pos[i * 3] = s[0] * (w / 2 - (a === 0 ? 0 : k)); pos[i * 3 + 1] = s[1] * (h / 2 - (a === 1 ? 0 : k)); pos[i * 3 + 2] = s[2] * (d / 2 - (a === 2 ? 0 : k)); }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", chamfer.normal);
  return g.setIndex(thin ? chamfer.faces : chamfer.all);
}
export type Finish = keyof typeof walls | "plaster" | "thatch" | "turf";
/** World units across one repeat of each finish. */
const SPAN: Record<Finish, number> = { brick: 2, ashlar: 2.4, rubble: 2.6, boards: 1.9, planks: 1.9, logs: 1.9, mud: 3.4, reed: 2, cloth: 2.4, plaster: 3, thatch: 1.6, turf: 3.2 };
const skins = new Map<Finish, THREE.Material>();
function skin(f: Finish) {
  let m = skins.get(f);
  if (!m) {
    const s: Swatch = f === "plaster" ? surfaces().plaster : f === "thatch" ? straw() : f === "turf" ? groundSwatches().turf : walls[f]();
    skins.set(f, (m = clay({ vertex: true, map: s.map, normal: s.relief, normalScale: f === "thatch" ? 1.3 : 1, rough: f === "thatch" || f === "mud" || f === "turf" ? 0.92 : 0.78, veil: true, double: f === "thatch" || f === "turf" || f === "cloth" })));
  }
  return m;
}
let ragSkin: THREE.Material | undefined, trimSkin: THREE.Material | undefined, litGlass: THREE.MeshStandardMaterial | undefined, dimGlass: THREE.MeshStandardMaterial | undefined;
/** Materials that come alight at dusk; the view turns them up. */
export const lampLit = new Set<THREE.MeshStandardMaterial>();
const glazing = (lit: boolean) => {
  if (lit ? litGlass : dimGlass) return lit ? litGlass! : dimGlass!;
  const m = clay({ vertex: true, gloss: true, veil: true });
  if (lit) { m.emissive.set("#ffae52"); m.emissiveIntensity = 0; lampLit.add(m); litGlass = m; } else dimGlass = m;
  return m;
};
const rags = () => (ragSkin ??= clay({ vertex: true, gloss: true, veil: true, double: true, flap: true })), trims = () => (trimSkin ??= clay({ vertex: true, gloss: true, veil: true, double: true }));
export const houseMats = [...(Object.keys(SPAN) as Finish[]).map((f) => () => skin(f)), () => glazing(true), () => glazing(false), rags, trims];
type Pieces = { geo: THREE.BufferGeometry; mat: THREE.Material }[];
/** A finished building: what stands still, what turns (sails, wheels), and where its smoke gets out. */
export type Kit = { parts: Pieces; lamps: THREE.Vector3[]; turns: { at: THREE.Vector3; axis: "x" | "z"; speed: number; parts: Pieces }[]; vents: { at: THREE.Vector3; big: boolean }[] };

/** Flat pieces that share a finish, laid out in world units so brick stays the size of brick. */
export class Sheet {
  pos: number[] = []; uv: number[] = []; col: number[] = []; nor: number[] = []; index: number[] = [];
  constructor(private span: number) {}
  /** Four corners, anticlockwise from outside. `shade` darkens each. */
  quad(p: THREE.Vector3[], c: THREE.Color, uv: [number, number][], shade: number[] = [1, 1, 1, 1], n?: THREE.Vector3) {
    const at = this.pos.length / 3, q = n ?? p[1].clone().sub(p[0]).cross(p[p.length - 1].clone().sub(p[0])).normalize();
    p.forEach((a, i) => { this.pos.push(a.x, a.y, a.z); this.nor.push(q.x, q.y, q.z); this.uv.push(uv[i][0] / this.span, uv[i][1] / this.span); this.col.push(c.r * shade[i], c.g * shade[i], c.b * shade[i]); });
    for (let i = 1; i < p.length - 1; i++) this.index.push(at, at + i, at + i + 1);
  }
  /** A bent surface with smooth light: `at(i, j)` gives a point, its uv and its colour. */
  net(nu: number, nv: number, at: (i: number, j: number) => { p: THREE.Vector3; uv: [number, number]; c: THREE.Color }, flip = false) {
    const g = new THREE.BufferGeometry(), pos: number[] = [], base = this.pos.length / 3, index: number[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = at(i, j); pos.push(q.p.x, q.p.y, q.p.z); this.uv.push(q.uv[0] / this.span, q.uv[1] / this.span); this.col.push(q.c.r, q.c.g, q.c.b); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; index.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
    this.pos.push(...pos); this.nor.push(...(g.attributes.normal.array as unknown as number[])); this.index.push(...index.map((k) => base + k));
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.index);
    return g;
  }
}
/** Everything one building is made of, sorted by material. */
export class Works {
  private sheets = new Map<Finish, Sheet>(); private trims: THREE.BufferGeometry[] = []; private lit: THREE.BufferGeometry[] = []; private rags: THREE.BufferGeometry[] = []; private wheels: { at: THREE.Vector3; axis: "x" | "z"; speed: number; own: Works }[] = []; private vents: Kit["vents"] = []; private dark: THREE.BufferGeometry[] = [];
  readonly lamps: THREE.Vector3[] = [];
  private jobs: (() => void)[] = [];
  constructor(readonly seed: number, readonly washing = false) {}
  /** Work that can wait for `build`, which does it a piece at a time: a palace in one go would hold up a frame. */
  later(job: () => void) { this.jobs.push(job); }
  r(n: number, m = 0) { return hash(n, m, this.seed); }
  pick<T>(list: readonly T[], n: number) { return list[Math.floor(this.r(n, 77) * list.length) % list.length]; }
  sheet(f: Finish) { let s = this.sheets.get(f); if (!s) this.sheets.set(f, (s = new Sheet(SPAN[f]))); return s; }
  add(...g: THREE.BufferGeometry[]) { this.trims.push(...g); }
  glass(g: THREE.BufferGeometry, lit: boolean) { (lit ? this.lit : this.dark).push(g); }
  /** Cloth that moves in the wind, more the further `loose` says it is from where it is tied. */
  cloth(g: THREE.BufferGeometry, loose: (x: number, y: number, z: number) => number) { const p = g.attributes.position, k = new Float32Array(p.count); for (let i = 0; i < p.count; i++) k[i] = Math.max(0, Math.min(1, loose(p.getX(i), p.getY(i), p.getZ(i)))); g.setAttribute("loose", new THREE.BufferAttribute(k, 1)); this.rags.push(g); }
  /** Something that turns about `at`, in radians a second. Build it round nothing: it is hung there afterwards. */
  turning(at: THREE.Vector3, axis: "x" | "z", speed: number, make: (w: Works) => void) { const own = new Works(this.seed); make(own); this.wheels.push({ at, axis, speed, own }); }
  /** Where smoke leaves when the hearth is lit. */
  vent(x: number, y: number, z: number, big = false) { this.vents.push({ at: v(x, y, z), big }); }
  /** A rounded block, by its middle. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, c: Paint, o: { top?: Paint; round?: number; rot?: [number, number, number]; gloss?: number } = {}) { this.add(part(block(w, h, d, o.round ?? 0.16), c, [x, y, z], o.rot, 1, o.gloss ?? 0.18, o.top)); }
  /** A round post or beam between two points. */
  rod(a: THREE.Vector3, b: THREE.Vector3, r: number, c: Paint, o: { end?: number; sides?: number; gloss?: number; top?: Paint } = {}) { const d = b.clone().sub(a), l = d.length(); this.add(bake(tube((o.end ?? r) / r, 1, o.sides ?? 9), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(l || 1)), v(r, l, r)), c, o.gloss ?? 0.2, o.top)); }
  /** A squared beam between two points. */
  beam(a: THREE.Vector3, b: THREE.Vector3, w: number, d: number, c: Paint, up = v(0, 0, 1), o: { gloss?: number; round?: number } = {}) {
    const y = b.clone().sub(a), l = y.length(); y.normalize();
    const x = y.clone().cross(up).normalize(), z = x.clone().cross(y);
    this.add(bake(block(w, l, d, o.round ?? 0.2), new THREE.Matrix4().makeBasis(x, y, z).setPosition(a.clone().add(b).multiplyScalar(0.5)), c, o.gloss ?? 0.18));
  }
  *build(): Generator<void, Kit> {
    for (const job of this.jobs) { job(); yield; }
    // The lens warms and saturates everything; paint mixed for it is a little greyer than it looks, and white is not quite white.
    const calm = (a: ArrayLike<number> & { [i: number]: number }) => { for (let i = 0; i < a.length; i += 3) { const l = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11, lid = l > 0.5 ? (0.5 + (l - 0.5) * 0.42) / l : 1; for (let k = 0; k < 3; k++) a[i + k] = (l + (a[i + k] - l) * 0.84) * lid; } };
    const out: Pieces = [], turns: Kit["turns"] = [];
    for (const [f, s] of this.sheets) if (s.index.length) { calm(s.col); out.push({ geo: s.build(), mat: skin(f) }); yield; }
    if (this.trims.length) { const geo = join(this.trims); yield; calm(geo.attributes.color.array as unknown as number[]); out.push({ geo, mat: trims() }); yield; }
    if (this.lit.length) out.push({ geo: join(this.lit), mat: glazing(true) });
    if (this.dark.length) out.push({ geo: join(this.dark), mat: glazing(false) });
    if (this.rags.length) out.push({ geo: join(this.rags), mat: rags() });
    for (const { at, axis, speed, own } of this.wheels) turns.push({ at, axis, speed, parts: (yield* own.build()).parts });
    return { parts: out, turns, lamps: this.lamps, vents: this.vents };
  }
}
/** One side of a wall, for hanging things on: `u` along it, `y` up, `out` away from it. */
export class Face {
  readonly t: THREE.Vector3; readonly n: THREE.Vector3; readonly long: number;
  constructor(readonly a: THREE.Vector3, readonly b: THREE.Vector3, readonly y0: number, readonly y1: number) { this.t = b.clone().sub(a).setY(0); this.long = this.t.length(); this.t.normalize(); this.n = v(-this.t.z, 0, this.t.x); }
  at(u: number, y: number, out = 0) { return this.a.clone().addScaledVector(this.t, u).addScaledVector(this.n, out).setY(y); }
  /** Turns a piece made facing south, its foot at the origin, to stand here. */
  pin(g: THREE.BufferGeometry, u: number, y: number, out = 0) { return g.applyMatrix4(new THREE.Matrix4().makeBasis(this.t, v(0, 1, 0), this.n).setPosition(this.at(u, y, out))); }
}
/** Plain walling, darkening into the ground and under the eaves. `head` gives the top where it is not level. */
export function walling(w: Works, f: Face, finish: Finish, c: THREE.ColorRepresentation, o: { head?: (u: number) => number; foot?: boolean; eave?: boolean; cols?: number } = {}) {
  const s = w.sheet(finish), col = C(c), H = f.y1 - f.y0, cols = o.cols ?? (o.head ? 8 : 1);
  const foot = o.foot ?? f.y0 < 0.3, eave = o.eave ?? true, rows = [0];
  if (foot && H > 0.44) rows.push(Math.min(0.4, H * 0.45));
  if (eave && H > 0.5) rows.push(Math.max(H - 0.45, H * 0.55));
  rows.push(H);
  const dark = (y: number) => (foot && y === 0 ? 0.62 : 1) * (eave && y === H ? 0.7 : 1);
  // Keep courses continuous across bays and storeys, with different cuts on neighbouring houses.
  const cut = w.r(371) * SPAN[finish] + f.a.dot(f.t);
  for (let i = 0; i < cols; i++) {
    const u0 = (i / cols) * f.long, u1 = ((i + 1) / cols) * f.long;
    for (let j = 0; j < rows.length - 1; j++) { const a = rows[j], b = rows[j + 1]; s.quad([f.at(u0, f.y0 + a), f.at(u1, f.y0 + a), f.at(u1, f.y0 + b), f.at(u0, f.y0 + b)], col, [[cut + u0, f.y0 + a], [cut + u1, f.y0 + a], [cut + u1, f.y0 + b], [cut + u0, f.y0 + b]], [dark(a), dark(a), dark(b), dark(b)], f.n); }
    if (o.head) { const h0 = o.head(u0), h1 = o.head(u1); if (h0 > f.y1 + 0.001 || h1 > f.y1 + 0.001) s.quad([f.at(u0, f.y1), f.at(u1, f.y1), f.at(u1, Math.max(f.y1, h1)), f.at(u0, Math.max(f.y1, h0))], col, [[cut + u0, f.y1], [cut + u1, f.y1], [cut + u1, h1], [cut + u0, h0]], [0.92, 0.92, 0.78, 0.78], f.n); }
  }
}
