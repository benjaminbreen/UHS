import * as THREE from "three";
import type { PathStroke, TopographyCell, TopographySample } from "../../core/topography";
import { PARKING, STALL, type RoadMarkings } from "../../content/settlements/streets/markings";
import { streetDistance, streetUnionDistance, strokeFrame, strokeSection, throughStroke, type StreetStroke } from "../../world/v3/street-geometry";
import { laneLids } from "../carriageway";
import { waterDistance } from "../../core/water-field";
import { besideWalk, dressedUrban, enclosed, riverWalk, walkMargin } from "../paving-edge";
import { block, clay, join, part, ring, tube, turned } from "./clay";
import { pavingOf, type Paving } from "./pavings";
import { hash, noise } from "./pixels";
import { place, type Press } from "./plants";

/** How far a kerbed carriageway lies below its footway, and how far a dais and a platform stand above the paving round them. */
export const KERB = 0.13, DAIS = 0.24, PLATFORM = 0.34;
const FLUSH = /cobble|slab/;

/** How much of a kerb a street has at a point: none past its last corner, where it is already the highway. */
function kerbing(s: StreetStroke, x: number, z: number) {
  if (FLUSH.test(s.material ?? "slab")) return 0;
  if (s.to === undefined) return 1;
  if (!s.walk) return 0;
  const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], len = Math.hypot(dx, dz) || 1, along = ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / len, across = Math.abs((x - s.a[0]) * dz - (z - s.a[1]) * dx) / len;
  return Math.max(0, Math.min(1, (across - s.to - along + len + 0.5) / 2));
}
/** Where a point lies across a made street: how far out from its kerb line, less than nothing on the road. */
function across(c: TopographyCell | undefined, x: number, z: number) {
  const g = c?.streetGeometry;
  if (!g || c!.track) return undefined;
  const s = throughStroke(g.strokes, x, z);
  return { s, d: streetUnionDistance(g.strokes, x, z), kerb: kerbing(s, x, z), own: !g.edge };
}
/** What is laid at a point of a paved cell. */
export function paveAt(c: TopographyCell, x: number, z: number): Paving | undefined {
  const g = c.streetGeometry;
  if (!g || g.edge || c.track) return pavingOf(c);
  const q = across(c, x, z)!;
  if (q.d < 0) return q.s.material ?? (c.streetMaterial as Paving) ?? "slab";
  if (q.d <= strokeSection(q.s, x, z).walk || g.strokes.some((o) => streetDistance(o, x, z) <= strokeSection(o, x, z).walk)) return q.s.footway ?? "concrete";
  return c.pavement && c.streetMaterial && q.s.to === undefined ? c.streetMaterial : undefined;
}
/** How far the paving at a point stands above or below the ground it is laid on. */
export function laidHeight(near: TopographySample, x: number, z: number) {
  const tx = Math.floor(x), tz = Math.floor(z), c = near(tx, tz);
  if (!c) return 0;
  const q = across(c, x, z);
  let y = q?.own && q.kerb > 0 && q.d < 0.02 ? -KERB * q.kerb * Math.min(1, (0.02 - q.d) / 0.05) : 0;
  const up = c.pavement === "dais" ? DAIS : c.pavement === "platform" ? PLATFORM : 0;
  if (up) {
    let d = 1;
    for (const [i, j, e] of [[1, 0, tx + 1 - x], [-1, 0, x - tx], [0, 1, tz + 1 - z], [0, -1, z - tz]] as const) if (near(tx + i, tz + j)?.pavement !== c.pavement) d = Math.min(d, e);
    y += up * Math.min(1, 0.2 + d * 6);
  }
  return y;
}

type Line = { x: number; z: number; nx: number; nz: number; s: number }[];
/** The kerb lines through a chunk. */
const kerbLines = (near: TopographySample, x0: number, z0: number, size: number) => contours(x0, z0, size, (x, z) => {
  let c = near(Math.floor(x - 1e-4), Math.floor(z - 1e-4));
  for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!c?.streetGeometry) c = near(Math.floor(x + i), Math.floor(z + j));
  return across(c, x, z)?.d ?? 1;
});
/** Where a field crosses nothing in a chunk, each line a chain of points with the way uphill. No line runs where the field is NaN. */
function contours(x0: number, z0: number, size: number, field: (x: number, z: number) => number) {
  const step = 0.25, n = size / step + 1, f = new Float32Array(n * n).fill(1);
  let any = false;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = field(x0 + i * step, z0 + j * step); f[j * n + i] = v === 0 ? 1e-5 : v; any ||= v < 0; }
  if (!any) return [];
  const ends = new Map<string, { to: string; x: number; z: number }>(), starts = new Set<string>(), id = (x: number, z: number) => `${Math.round(x * 512)},${Math.round(z * 512)}`;
  const cut = (i: number, j: number, k: number, l: number) => { const a = f[j * n + i], b = f[l * n + k], t = a / (a - b); return [x0 + (i + (k - i) * t) * step, z0 + (j + (l - j) * t) * step] as const; };
  const link = (a: readonly [number, number], b: readonly [number, number]) => { const p = id(...a), q = id(...b); if (p === q) return; ends.set(p, { to: q, x: a[0], z: a[1] }); if (!ends.has(q)) ends.set(q, { to: "", x: b[0], z: b[1] }); starts.add(q); };
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = f[j * n + i] < 0, b = f[j * n + i + 1] < 0, c = f[(j + 1) * n + i + 1] < 0, d = f[(j + 1) * n + i] < 0, m = +a | (+b << 1) | (+c << 2) | (+d << 3);
    if (!m || m === 15 || Number.isNaN(f[j * n + i] + f[j * n + i + 1] + f[(j + 1) * n + i + 1] + f[(j + 1) * n + i])) continue;
    const N = () => cut(i, j, i + 1, j), E = () => cut(i + 1, j, i + 1, j + 1), S = () => cut(i, j + 1, i + 1, j + 1), W = () => cut(i, j, i, j + 1);
    // Always with the road on the same hand, so the pieces chain.
    if (m === 1) link(N(), W()); else if (m === 2) link(E(), N()); else if (m === 3) link(E(), W()); else if (m === 4) link(S(), E()); else if (m === 6) link(S(), N()); else if (m === 7) link(S(), W());
    else if (m === 8) link(W(), S()); else if (m === 9) link(N(), S()); else if (m === 11) link(E(), S()); else if (m === 12) link(W(), E()); else if (m === 13) link(N(), E()); else if (m === 14) link(W(), N());
    else if (m === 5) { link(N(), W()); link(S(), E()); } else { link(E(), N()); link(W(), S()); }
  }
  // Across the end of a line only one side is known.
  const slope = (ax: number, az: number, bx: number, bz: number) => { const a = field(ax, az), b = field(bx, bz); return (Number.isNaN(a) ? 0 : a) - (Number.isNaN(b) ? 0 : b); };
  const lines: Line[] = [], walk = (from: string) => {
    const line: Line = [];
    let at = from, s = 0;
    while (at) {
      const e = ends.get(at);
      if (!e) break;
      ends.delete(at);
      const last = line.at(-1), h = 0.2, gx = slope(e.x + h, e.z, e.x - h, e.z), gz = slope(e.x, e.z + h, e.x, e.z - h), l = Math.hypot(gx, gz) || 1;
      if (last) s += Math.hypot(e.x - last.x, e.z - last.z);
      line.push({ x: e.x, z: e.z, nx: gx / l, nz: gz / l, s });
      at = e.to;
      if (at === from) { line.push({ ...line[0], s: s + Math.hypot(line[0].x - e.x, line[0].z - e.z) }); break; }
    }
    if (line.length > 1) lines.push(line);
  };
  for (const k of [...ends.keys()]) if (!starts.has(k)) walk(k);
  for (const k of [...ends.keys()]) if (ends.has(k)) walk(k);
  return lines;
}
/** A point at arc length `s`. */
function along(l: Line, s: number) {
  let i = 1;
  while (i < l.length - 1 && l[i].s < s) i++;
  const a = l[i - 1], b = l[i], t = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1))), nx = a.nx + (b.nx - a.nx) * t, nz = a.nz + (b.nz - a.nz) * t, k = Math.hypot(nx, nz) || 1;
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, nx: nx / k, nz: nz / k };
}
/** A section, as distances out from the line and heights, drawn along part of it. */
function run(l: Line, s0: number, s1: number, section: readonly (readonly [number, number])[], base: (x: number, z: number, nx: number, nz: number) => number) {
  const n = Math.max(1, Math.ceil((s1 - s0) / 0.22)), k = section.length, pos: number[] = [], index: number[] = [];
  for (let i = 0; i <= n; i++) { const p = along(l, s0 + ((s1 - s0) * i) / n), y = base(p.x, p.z, p.nx, p.nz); for (const [o, h] of section) pos.push(p.x + p.nx * o, y + h, p.z + p.nz * o); }
  for (let i = 0; i < n; i++) for (let j = 0; j < k - 1; j++) { const a = i * k + j, b = a + k; index.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const DRESSED = "#9f9686", STONES: Partial<Record<Paving, string>> = { basalt: "#b8aa8c", plank: "#94683f", macadam: "#b5a888", cobble: "#a39882", slab: "#b5a98f" };
const RAISED = [[-0.1, -0.2], [-0.1, -0.03], [-0.08, 0.008], [-0.04, 0.02], [0.075, 0.02], [0.1, 0.008], [0.105, -0.06]] as const, LEVEL = [[-0.13, -0.06], [-0.11, 0.018], [-0.08, 0.03], [0.08, 0.03], [0.11, 0.018], [0.13, -0.06]] as const, PAN = [[-0.52, 0.006], [-0.5, 0.014], [-0.3, 0.004], [-0.1, 0.014]] as const;

/** Everything a street has beside its surface: kerbs, gutters, paint, lids, rails, wires and platforms. */
export function* buildStreets(near: TopographySample, cx: number, cz: number, size: number, height: (x: number, z: number) => number, press: Press, group: THREE.Group, electric: boolean): Generator<void, void> {
  const x0 = cx * size, z0 = cz * size, cells: [number, number, TopographyCell][] = [];
  let paved = false;
  for (let z = z0; z < z0 + size; z++) for (let x = x0; x < x0 + size; x++) { const c = near(x, z); if (!c) continue; if (c.feature === "paving" || c.streetGeometry || c.rail || c.pavement || c.pathArt?.length) cells.push([x, z, c]); paved ||= !!c.streetGeometry; }
  if (!cells.length) return;
  const stone: THREE.BufferGeometry[] = [], paint = new Paint(height), inside = (x: number, z: number) => x >= x0 && z >= z0 && x < x0 + size && z < z0 + size;
  if (paved) for (const l of kerbLines(near, x0, z0, size)) {
    yield;
    const end = l.at(-1)!.s, start = Math.floor((Math.abs(l[0].nx) > 0.7 ? l[0].z : l[0].x) / 0.9) * 0.9;
    for (let s = -hash(Math.round(start * 9), Math.round(l[0].x + l[0].z), 7) * 0.5; s < end; s += 0.92) {
      const a = Math.max(0, s), b = Math.min(end, s + 0.895);
      if (b - a < 0.06) continue;
      const m = along(l, (a + b) / 2), c = near(Math.floor(m.x - m.nx * 0.3), Math.floor(m.z - m.nz * 0.3)), q = across(c?.streetGeometry ? c : near(Math.floor(m.x + m.nx * 0.3), Math.floor(m.z + m.nz * 0.3)), m.x, m.z);
      if (!q) continue;
      const road = q.s.material ?? "slab", flush = q.kerb < 0.15, tone = new THREE.Color(STONES[road] ?? DRESSED).multiplyScalar(0.84 + hash(Math.round(m.x * 8), Math.round(m.z * 8), 3) * 0.2), top = (x: number, z: number, nx: number, nz: number) => height(x + nx * 0.2, z + nz * 0.2);
      if (flush && road === q.s.footway) continue;
      const drop = c?.lane?.crossing && Math.abs(c.lane.toJunction ?? 9) <= 2 ? 0.085 : 0;
      stone.push(part(run(l, a, b, flush ? LEVEL : RAISED, (x, z, nx, nz) => top(x, z, nx, nz) - drop), tone, [0, 0, 0], [0, 0, 0], 1, 0.22));
      const marks = c?.lane?.marks ?? q.s.marks;
      if (!flush && !drop && marks?.gutter === "concrete" && /asphalt|concrete/.test(road) && strokeSection(q.s, m.x, m.z).radius >= 1) stone.push(part(run(l, a, b + 0.02, PAN, (x, z, nx, nz) => height(x - nx * 0.4, z - nz * 0.4)), new THREE.Color("#8b8b90").multiplyScalar(0.92 + hash(Math.round(m.x * 8), Math.round(m.z * 8), 4) * 0.1), [0, 0, 0], [0, 0, 0], 1, 0.15));
    }
  }
  yield;
  if (cells.some(([, , c]) => c.waterVisual?.quay)) quays(near, x0, z0, size, height, stone);
  yield;
  for (const [n, [x, z, c]] of cells.entries()) { if (n % 32 === 31) yield; cell(near, x, z, c, press, paint, height, electric); }
  yield;
  strokes(cells, near, inside, paint);
  rails(cells, inside, near, press, height);
  if (stone.length) { const m = new THREE.Mesh(join(stone), kerbMat()); m.castShadow = m.receiveShadow = true; m.name = "kerbs"; group.add(m); }
  paint.flush(group);
}
/** Distance from the water at a quay. The cell a bridge lands on is dry to its edge. */
export function quayDistance(near: TopographySample, x: number, z: number) {
  const tx = Math.floor(x), tz = Math.floor(z), c = near(tx, tz), d = waterDistance(near, x, z);
  return d < 0.06 && c?.surface !== "water" && !c?.bridge && [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([i, j]) => near(tx + i, tz + j)?.bridge) ? 0.06 : d;
}
const RIM = [[-0.1, -0.12], [-0.1, 0.06], [-0.07, 0.085], [0.05, 0.085], [0.08, 0.06], [0.08, -0.12]] as const;
/** A quay's coping and the wall under it down into the water, as distances behind the edge. */
const COPING = [[0.0, -0.3], [0.0, -0.09], [-0.06, -0.07], [-0.05, 0.05], [0.0, 0.075], [0.41, 0.075], [0.45, 0.05], [0.46, -0.04]] as const, FACE = [[-0.05, -1.5], [-0.03, -0.3], [0.0, -0.28]] as const;
const TIMBER = [[0.02, -1.5], [0.02, -0.13], [-0.07, -0.12], [-0.06, 0.06], [-0.02, 0.09], [0.3, 0.09], [0.33, 0.07], [0.34, -0.04]] as const;
/** The river wall along the water's own line, and the kerb where its walk meets the ground behind. */
function quays(near: TopographySample, x0: number, z0: number, size: number, height: (x: number, z: number) => number, stone: THREE.BufferGeometry[]) {
  const at = (x: number, z: number) => near(Math.floor(x - 1e-4), Math.floor(z - 1e-4)), lengths = (l: Line, long: number, put: (a: number, b: number, k: number) => void) => { for (let s = 0, i = 0, end = l.at(-1)!.s; s < end - 0.05; s += long, i++) put(s, Math.min(end, s + long * 0.988), i); };
  for (const l of contours(x0, z0, size, (x, z) => { const c = at(x, z); return c?.waterVisual?.quay && c.waterVisual.kind !== "canal" && !c.pier ? quayDistance(near, x - 1e-4, z - 1e-4) : NaN; })) {
    const wood = at(l[0].x, l[0].z)?.waterVisual?.quay === "plank", rise = (x: number, z: number, nx: number, nz: number) => height(x + nx * 0.5, z + nz * 0.5);
    lengths(l, wood ? 1.7 : 1.15, (a, b, i) => {
      const m = along(l, (a + b) / 2), t = 0.86 + hash(Math.round(m.x * 8), Math.round(m.z * 8), 3) * 0.2;
      stone.push(part(run(l, a, b, wood ? TIMBER : COPING, rise), new THREE.Color(wood ? "#94683f" : "#cdbf9f").multiplyScalar(t), [0, 0, 0], [0, 0, 0], 1, 0.22));
      if (!wood) stone.push(part(run(l, a, b, FACE, rise), new THREE.Color("#8d8473").multiplyScalar(t * (i % 2 ? 0.94 : 1)), [0, 0, 0], [0, 0, 0], 1, 0.12));
      else stone.push(part(tube(0.94, 1, 9), "#6f4c30", [m.x - m.nx * 0.12, rise(m.x, m.z, m.nx, m.nz) - 0.55, m.z - m.nz * 0.12], [0, 0, 0], [0.12, 1.5, 0.12], 0.15, "#a77c50"));
    });
  }
  for (const l of contours(x0, z0, size, (x, z) => walkMargin(near, x - 1e-4, z - 1e-4) ?? NaN)) {
    const m0 = along(l, 0.1), c = [0.4, 0.8, 1.2].map((d) => at(m0.x + m0.nx * d, m0.z + m0.nz * d)).find(riverWalk);
    if (c && !dressedUrban(near, Math.floor(m0.x + m0.nx * 0.5), Math.floor(m0.z + m0.nz * 0.5)) && !/concrete|baldosa|calcada|ashlar|terracotta|sett|brick/.test(c.streetMaterial ?? "")) continue;
    lengths(l, 1.02, (a, b) => { const m = along(l, (a + b) / 2); stone.push(part(run(l, a, b, RIM, (x, z, nx, nz) => height(x + nx * 0.3, z + nz * 0.3)), new THREE.Color(DRESSED).multiplyScalar(0.9 + hash(Math.round(m.x * 8), Math.round(m.z * 8), 6) * 0.16), [0, 0, 0], [0, 0, 0], 1, 0.22)); });
  }
}
let kerbStuff: THREE.Material | undefined, paintStuff: THREE.Material | undefined, rutStuff: THREE.Material | undefined;
const kerbMat = () => (kerbStuff ??= clay({ vertex: true, gloss: true })), paintMat = () => (paintStuff ??= clay({ vertex: true, rough: 0.62, worn: true }));
export const streetMats = [kerbMat, paintMat];

const WHITE = new THREE.Color("#f4efe0"), YELLOW = new THREE.Color("#f2bb35");
type Frame = (u: number, v: number) => readonly [number, number];
/** Flat marks lying on the road. */
class Paint {
  private pos: number[] = []; private col: number[] = []; private index: number[] = []; private soft: number[] = []; private softCol: number[] = []; private softIndex: number[] = [];
  constructor(private height: (x: number, z: number) => number) {}
  quad(at: Frame, u0: number, u1: number, v0: number, v1: number, c = WHITE, lift = 0.012) {
    if (u1 - u0 < 0.01 || v1 - v0 < 0.01) return;
    const k = this.pos.length / 3, p = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], up = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]) < 0;
    for (const [x, z] of p) { this.pos.push(x, this.height(x, z) + lift, z); this.col.push(c.r, c.g, c.b); }
    this.index.push(...(up ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2]));
  }
  /** A worn line, faint at its edges. */
  rut(at: Frame, u: number, w: number, v0: number, v1: number, a0: number, a1: number) {
    const k = this.soft.length / 3;
    for (const [v, a] of [[v0, a0], [v1, a1]]) for (const s of [-1, 0, 1]) { const [x, z] = at(u + s * w, v); this.soft.push(x, this.height(x, z) + 0.01, z); this.softCol.push(0.13, 0.07, 0.035, s ? 0 : a); }
    const [p, q] = [at(0, 0), at(1, 0)], [r] = [at(0, 1)], up = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) < 0;
    for (const j of [0, 1]) { const [a, b, c, d] = [k + j, k + j + 1, k + j + 4, k + j + 3]; this.softIndex.push(...(up ? [a, b, c, a, c, d] : [a, c, b, a, d, c])); }
  }
  flush(to: THREE.Group) {
    const flat = (pos: number[], col: number[], size: number, index: number[], m: THREE.Material, name: string) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, size)); g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3)); g.setIndex(index); const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.name = name; to.add(mesh); };
    if (this.pos.length) flat(this.pos, this.col, 3, this.index, paintMat(), "paint");
    if (this.soft.length) flat(this.soft, this.softCol, 4, this.softIndex, (rutStuff ??= Object.assign(clay({ vertex: true, rough: 0.95 }), { transparent: true, depthWrite: false })), "ruts");
  }
}
/** The paint of one cell's length of a street. `u` runs across it from its west or north kerb, `v` along it; `toward` counts cells to the next junction, signed toward it. */
function markings(p: Paint, at: Frame, v: number, span: number, m: RoadMarkings, axis: "x" | "y", o: { toward?: number; crossing?: boolean; stop?: boolean; lo?: number; hi?: number }) {
  const P = m.parking && span >= 6 ? PARKING : 0, lanes = Math.max(1, Math.round((span - 2 * P) / 2.5)), wide = (span - 2 * P) / lanes, near = o.toward, lo = o.lo ?? 0, hi = o.hi ?? span;
  // Only the strip of the road this cell covers.
  const q = (u0: number, u1: number, v0: number, v1: number, c?: THREE.Color) => p.quad(at, Math.max(u0, lo), Math.min(u1, hi), v0, v1, c), far = near === undefined ? Infinity : Math.abs(near) - 1, back = (d: number) => (near! > 0 ? v + 1 - (d - far) : v + d - far), band = (d0: number, d1: number, u0: number, u1: number, c?: THREE.Color) => { const a = Math.max(d0, far), b = Math.min(d1, far + 1); if (b > a) q(u0, u1, Math.min(back(a), back(b)), Math.max(back(a), back(b)), c); };
  if (far < 2) {
    if (o.crossing === false || m.crossing === "none") return;
    if (m.crossing !== "zebra") { band(0.14, 0.27, 0.6, span - 0.6); band(1.6, 1.73, 0.6, span - 0.6); }
    if (m.crossing !== "lines") for (let u = 0.62; u < span - 0.7; u += 0.66) band(0.36, 1.5, u, u + 0.38);
    return;
  }
  if (far < 3 && m.stopLine && o.stop !== false) { const high = (axis === "x") === near! > 0, half = (m.drive === "right") === high; band(2.05, 2.24, half ? span / 2 : P + 0.2, half ? span - P - 0.2 : span / 2); }
  const c = span / 2, dash = (off: number, on: number, every: number) => { const s = (((v + off) % every) + every) % every; return s < on ? [v, Math.min(v + 1, v + on - s)] as const : undefined; };
  if (span >= 5) {
    if (m.centre === "yellow-double") for (const s of [-0.12, 0.05]) q(c + s, c + s + 0.075, v, v + 1, YELLOW);
    else if (m.centre === "white-solid") q(c - 0.05, c + 0.05, v, v + 1);
    else if (m.centre !== "none") { const d = dash(0, 1.25, 3); if (d) q(c - 0.055, c + 0.055, d[0], d[1], m.centre === "yellow-dashed" ? YELLOW : WHITE); }
    if (m.lanes && lanes > 2) for (let i = 1; i < lanes; i++) { const u = P + i * wide, d = dash(1, 0.8, 2.5); if (Math.abs(u - c) > 0.25 && d) q(u - 0.045, u + 0.045, d[0], d[1]); }
  }
  if (P && ((v % STALL) + STALL) % STALL === 0) { q(0.6, P - 0.1, v, v + 0.09); q(span - P + 0.1, span - 0.6, v, v + 0.09); }
}
const SIDES = [[0, -1, 0], [1, 0, -Math.PI / 2], [0, 1, Math.PI], [-1, 0, Math.PI / 2]] as const;
/** What one cell of paving carries. */
function cell(near: TopographySample, x: number, z: number, c: TopographyCell, press: Press, paint: Paint, height: (x: number, z: number) => number, electric: boolean) {
  const l = c.lane, X = x + 0.5, Z = z + 0.5, y = height(X, Z), solid = "solid" as const;
  if (l && !c.pavement && !/cobble|slab|plank/.test(c.streetMaterial ?? "")) {
    const runs = l.axis === "x", v = runs ? x : z, edge = (runs ? z : x) - l.at, at: Frame = runs ? (u, w) => [w, edge + u] : (u, w) => [edge + u, w];
    if (!l.junction) markings(paint, at, v, l.span, l.marks, l.axis, { toward: l.toJunction, crossing: l.crossing, stop: l.stopLine, lo: l.at, hi: l.at + 1 });
    for (const p of laneLids(l, x, z)) press.put("manhole", manhole, place(p.cx / 16, height(p.cx / 16, p.cy / 16), p.cy / 16, hash(x, z, 8) * 6));
    if (!l.junction && l.marks.gutter !== "none" && l.span >= 2 && Math.abs(l.toJunction ?? 9) > 3 && v % 4 === 0 && hash(v, edge, 71) < 0.5) for (const e of [0, l.span - 1]) if (l.at === e) { const [gx, gz] = at(e ? l.span - 0.3 : 0.3, v + 0.5); press.put("grate", grate, place(gx, height(gx, gz), gz, runs ? 0 : Math.PI / 2)); }
    if (l.tram) for (const t of [l.span / 2 - 0.875, l.span / 2 + 0.875]) {
      for (const r of [t - 0.375, t + 0.375]) if (Math.floor(r) === l.at) { const [rx, rz] = at(r, v + 0.5); press.put("groove", groove, place(rx, height(rx, rz), rz, runs ? 0 : Math.PI / 2)); }
      if (electric && Math.floor(t) === l.at) { const [rx, rz] = at(t, v + 0.5); press.put("trolley", () => ({ parts: [part(tube(1, 1, 5), "#2c2a33", [0, 3.95, 0], [0, 0, Math.PI / 2], [0.016, 1.02, 0.016], 0.4)], mat: solid, shadow: false }), place(rx, y, rz, runs ? 0 : Math.PI / 2)); }
    }
    if (l.tram && electric && l.at === 0 && !l.junction && v % 9 === 0) { const [mx, mz] = at(l.span / 2, v + 0.5); press.put(`span:${l.span}`, () => span(l.span), place(mx, y, mz, runs ? Math.PI / 2 : 0)); }
  }
  if (c.pavement === "dais" || c.pavement === "platform") for (const [dx, dz, turn] of SIDES) {
    const n = near(x + dx, z + dz);
    if (!n || n.pavement === c.pavement) continue;
    const up = c.pavement === "dais" ? DAIS : PLATFORM, tone = new THREE.Color().setScalar(0.92 + hash(x * 3 + dx, z * 3 + dz, 6) * 0.14);
    press.put(`step:${c.pavement}`, () => ({ parts: c.pavement === "dais" ? [part(block(1.02, 0.15, 0.34, 0.2), "#e6dbc2", [0, -0.05, -0.4], [0, 0, 0], 1, 0.25), part(block(1.02, 0.16, 0.36, 0.2), "#cfc2a6", [0, -up + 0.05, -0.62], [0, 0, 0], 1, 0.25)] : [part(block(1, up + 0.1, 0.16, 0.08), "#a49b8b", [0, -up / 2 - 0.06, -0.42], [0, 0, 0], 1, 0.12), part(block(1.02, 0.1, 0.3, 0.25), "#e4dccb", [0, 0, -0.4], [0, 0, 0], 1, 0.25), part(block(1.02, 0.012, 0.09, 0.2), "#f0c23c", [0, 0.045, -0.16], [0, 0, 0], 1, 0.2)], mat: solid }), place(X, y, Z, turn), tone);
  }
  // A dressed footway or square keeps a low stone rim against the beds and lawns beside it.
  if (dressedUrban(near, x, z) && !l) for (const [dx, dz, turn] of SIDES) {
    const n = near(x + dx, z + dz);
    if (!n || n.feature === "paving" || n.bridge || n.surface === "water" || n.height !== c.height || (riverWalk(c) && besideWalk(n)) || enclosed(near, x + dx, z + dz) || (walkMargin(near, X + dx * 0.55, Z + dz * 0.55) ?? -1) > 0) continue;
    press.put("rim", () => ({ parts: [part(block(1.02, 0.17, 0.17, 0.2), DRESSED, [0, 0, -0.5], [0, 0, 0], 1, 0.22)], mat: solid }), place(X, y, Z, turn), new THREE.Color().setScalar(0.9 + hash(x * 5 + dx, z * 5 + dz, 6) * 0.16));
  }
  if (c.pavement === "square") for (const [dx, dz, turn] of SIDES) { const n = near(x + dx, z + dz); if (n?.feature === "paving" && n.height === c.height && (!n.pavement || n.pavement === "footway" || n.pavement === "verge") && !(n.streetGeometry && !n.streetGeometry.edge && !n.pavement)) press.put("frame", () => ({ parts: [part(block(1.02, 0.09, 0.3, 0.22), "#e2d8c3", [0, 0, -0.35], [0, 0, 0], 1, 0.25)], mat: solid, shadow: false }), place(X, y, Z, turn), new THREE.Color().setScalar(0.88 + hash(x * 5 + dx, z * 5 + dz, 6) * 0.16)); }
  if (c.pavement === "footway") for (const [dx, dz, turn] of SIDES) { const n = near(x + dx, z + dz)?.lane; if (n && n.crossing !== false && n.marks.tactile !== "none" && Math.abs(n.toJunction ?? 9) <= 2 && (n.axis === "x") === (dz !== 0)) press.put(`tactile:${n.marks.tactile}`, () => tactile(n.marks.tactile), place(X, y, Z, turn)); }
}
const manhole = () => ({ parts: [part(tube(1, 1.03, 26), "#4a4a52", [0, 0.008, 0], [0, 0, 0], [0.34, 0.03, 0.34], 0.5), part(ring(0.05, 26), "#7f8088", [0, 0.026, 0], [Math.PI / 2, 0, 0], 0.3, 0.6), ...Array.from({ length: 13 }, (_, i) => part(block(0.05, 0.02, 0.05, 0.3), "#8a8b92", [((i % 5) - 2) * 0.1, 0.028, (Math.floor(i / 5) - 1) * 0.11], [0, 0.78, 0], 1, 0.6))], mat: "solid" as const, shadow: false });
const grate = () => ({ parts: [part(block(0.62, 0.03, 0.34, 0.2), "#55565f", [0, 0.012, 0], [0, 0, 0], 1, 0.5), ...Array.from({ length: 6 }, (_, i) => part(block(0.05, 0.02, 0.25, 0.2), "#17161c", [(i - 2.5) * 0.09, 0.022, 0], [0, 0, 0], 1, 0.1))], mat: "solid" as const, shadow: false });
const groove = () => ({ parts: [part(block(1.01, 0.02, 0.15, 0.1), "#33323a", [0, 0.002, 0], [0, 0, 0], 1, 0.25), part(block(1.01, 0.03, 0.055, 0.2), "#c9ccd2", [0, 0.007, -0.03], [0, 0, 0], 1, 0.95)], mat: "solid" as const, shadow: false });
const tactile = (k: string) => { const c = k === "yellow" ? "#f0bd3a" : k === "buff" ? "#dcb47c" : "#a9a9a6"; return { parts: [part(block(1, 0.03, 0.4, 0.06), c, [0, 0.01, -0.2], [0, 0, 0], 1, 0.2), ...Array.from({ length: 18 }, (_, i) => part(tube(0.7, 1, 8), c, [((i % 6) - 2.5) * 0.16, 0.035, -0.32 + Math.floor(i / 6) * 0.12], [0, 0, 0], [0.045, 0.025, 0.045], 0.3))], mat: "solid" as const, shadow: false }; };
/** A pole at either kerb and the wire that carries the trolley wire between them. */
function span(w: number) {
  const out: THREE.BufferGeometry[] = [], iron = "#2f4a44";
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.42);
    out.push(part(turned([[0.15, 0], [0.16, 0.12], [0.11, 0.2], [0.1, 0.7], [0.075, 0.8], [0.055, 4.5], [0, 4.56]], 14), iron, [x, 0, 0], [0, 0, 0], 1, 0.5), part(ring(0.3, 12), "#c9a24a", [x, 0.8, 0], [Math.PI / 2, 0, 0], 0.085, 0.8), part(tube(0.6, 1, 10), "#c9a24a", [x, 4.66, 0], [0, 0, 0], [0.06, 0.16, 0.06], 0.8));
    out.push(part(tube(1, 1, 5), "#2c2a33", [s * (w / 4 + 0.21), 4.13, 0], [0, 0, Math.PI / 2 - s * 0.36 / (w / 2 + 0.42)], [0.012, Math.hypot(w / 2 + 0.42, 0.36), 0.012], 0.4));
    out.push(part(tube(1, 1, 6), "#6a4a2c", [s * 0.875, 4.0, 0], [0, 0, 0], [0.03, 0.12, 0.03], 0.4));
  }
  return { parts: out, mat: "solid" as const };
}
/** Marks that follow a road's own line and not the grid: streets laid at a slant, and highways and cart roads between towns. */
function strokes(cells: [number, number, TopographyCell][], near: TopographySample, inside: (x: number, z: number) => boolean, paint: Paint) {
  const done = new Set<string>(), first = (a: readonly number[], b: readonly number[]) => { const k = `${a}|${b}`; return done.has(k) ? false : !!done.add(k); };
  for (const [, , c] of cells) {
    for (const s of c.streetGeometry && !c.streetGeometry.edge ? c.streetGeometry.strokes : []) {
      if (!s.marks || !first(s.a, s.b)) continue;
      const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], len = Math.hypot(dx, dz) || 1, f = strokeFrame(s, ...s.a), g = strokeFrame(s, ...s.b), flip = g.along < f.along ? -1 : 1, ux = (dx / len) * flip, uz = (dz / len) * flip, o = flip > 0 ? s.a : s.b, base = Math.min(f.along, g.along), [px, pz] = f.xlike ? [-uz, ux] : [uz, -ux];
      const at = (r: number): Frame => (u, v) => [o[0] + ux * (v - base) + px * (u - r), o[1] + uz * (v - base) + pz * (u - r)];
      for (let v = Math.floor(base); v < base + len; v++) {
        const [mx, mz] = at(0)(0, v + 0.5), n = near(Math.floor(mx), Math.floor(mz));
        if (!inside(mx, mz) || !n?.streetGeometry || n.lane || n.streetGeometry.strokes.some((q) => q !== s && streetDistance(q, mx, mz) < 1 && Math.abs((q.b[0] - q.a[0]) * dz - (q.b[1] - q.a[1]) * dx) > 0.01)) continue;
        const r = strokeSection(s, mx, mz).radius;
        markings(paint, at(r), v, r * 2, s.to === undefined ? s.marks : { ...s.marks, parking: false, lanes: false }, f.xlike ? "x" : "y", {});
      }
    }
    for (const s of c.pathArt ?? []) if (first(s.a, s.b)) highway(s, near, inside, paint);
  }
}
const offLine = (q: PathStroke, x: number, z: number) => { const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], t = Math.max(0, Math.min(1, ((x - q.a[0]) * dx + (z - q.a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - q.a[0] - dx * t, z - q.a[1] - dz * t); };
function highway(s: PathStroke, near: TopographySample, inside: (x: number, z: number) => boolean, paint: Paint) {
  const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], len = Math.hypot(dx, dz), r = s.radius;
  if (len < 0.01 || (!s.paved && (s.ruts === false || r < 0.8))) return;
  const ux = dx / len, uz = dz / len, at: Frame = (u, v) => [s.a[0] + ux * v - uz * u, s.a[1] + uz * v + ux * u], from = s.offset ?? 0, n = Math.max(1, Math.round(len));
  // Swept yards keep no ruts, and where several ways lie together wheels never took one line.
  const worn = (i: number) => { const [x, z] = at(0, ((i + 0.5) / n) * len), c = near(Math.floor(x), Math.floor(z)); return !!c && !c.pavement && !c.pathArt?.some((q) => `${q.a}` !== `${s.b}` && `${q.b}` !== `${s.a}` && (`${q.a}` !== `${s.a}` || `${q.b}` !== `${s.b}`) && offLine(q, x, z) < 1.1); };
  for (let i = 0; i < n; i++) {
    const v0 = (i / n) * len, v1 = ((i + 1) / n) * len, [mx, mz] = at(0, (v0 + v1) / 2), c = near(Math.floor(mx), Math.floor(mz));
    if (!inside(mx, mz) || !c || c.feature === "paving" || c.bridge || c.surface === "water") continue;
    if (!s.paved) { if (!worn(i)) continue; const w = (v: number, k: number) => (worn(v === v0 ? i - 1 : i + 1) ? 0.5 : 0) * Math.max(0, noise((from + v) * 0.35, k + r * 7, 41) * 1.7 - 0.45); for (const k of [-1, 1]) paint.rut(at, k * Math.min(0.62, r * 0.45) + (noise((from + v0) * 0.5, k, 5) - 0.5) * 0.1, 0.13, v0, v1, w(v0, k), w(v1, k)); continue; }
    if (s.paved === "gravel") { for (const k of [-1, 1]) paint.rut(at, k * r * 0.45, 0.2, v0, v1, 0.16, 0.16); continue; }
    const stop = s.stop && Math.hypot(mx - s.stop.at[0], mz - s.stop.at[1]) < 2;
    if (!stop) for (const k of [-1, 1]) paint.quad(at, k * (r - 0.31) - 0.05, k * (r - 0.31) + 0.05, v0, v1);
    if (stop || s.paved === "none") continue;
    if (s.paved === "yellow") for (const k of [-0.1, 0.03]) paint.quad(at, k, k + 0.07, v0, v1, YELLOW);
    else if ((from + v0) % 3 < 1.25) paint.quad(at, -0.05, 0.05, v0, v1);
  }
}
/** Ballast is ground; this is what lies on it. A line is two tracks, each a rail apart either side of its own middle. */
function rails(cells: [number, number, TopographyCell][], inside: (x: number, z: number) => boolean, near: TopographySample, press: Press, height: (x: number, z: number) => number) {
  const lay = (x: number, z: number, turn: number, planked: boolean, wood: number) => {
    const y = height(x, z), ox = Math.sin(turn), oz = Math.cos(turn);
    for (const t of [-0.875, 0.875]) press.put(planked ? "crossing" : "track", () => track(planked), place(x + ox * t, y, z + oz * t, turn), new THREE.Color().setScalar(0.86 + wood * 0.24));
  };
  const done = new Set<string>();
  for (const [x, z, c] of cells) {
    if (c.track && c.track.at === 0) { const runs = c.track.axis === "x"; lay(runs ? x + 0.5 : x + 2, runs ? z + 2 : z + 0.5, runs ? 0 : Math.PI / 2, !!c.crossing || !!c.wharf || c.pavement !== "rail", hash(x, z, 9)); }
    for (const [ax, az, bx, bz] of c.rail ?? []) {
      const p = [x + ax, z + az], q = [x + bx, z + bz], k = [...p, ...q].map((v) => v.toFixed(2)).join();
      if (done.has(k)) continue;
      done.add(k);
      const dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len));
      for (let i = 0; i < n; i++) { const mx = p[0] + (dx * (i + 0.5)) / n, mz = p[1] + (dz * (i + 0.5)) / n, m = near(Math.floor(mx), Math.floor(mz)); if (inside(mx, mz) && !m?.track) lay(mx, mz, Math.atan2(-dz, dx), !!m?.crossing, hash(Math.floor(mx), Math.floor(mz), 9)); }
    }
  }
}
function track(planked: boolean) {
  const out: THREE.BufferGeometry[] = [];
  if (planked) for (let i = 0; i < 4; i++) out.push(part(block(1.01, 0.09, 0.15, 0.16), i % 2 ? "#8a6440" : "#9c744b", [0, 0.02, (i - 1.5) * 0.165], [0, 0, 0], 1, 0.15));
  else for (const x of [-0.25, 0.25]) { out.push(part(block(0.2, 0.12, 1.2, 0.2), "#5e4531", [x, 0.03, 0], [0, 0, 0], 1, 0.12, "#7d5d40")); for (const s of [-1, 1]) out.push(part(block(0.16, 0.03, 0.17, 0.2), "#4a4652", [x, 0.1, s * 0.375], [0, 0, 0], 1, 0.4)); }
  for (const s of [-1, 1]) out.push(part(block(1.02, 0.03, 0.12, 0.2), "#6f5648", [0, 0.105, s * 0.375], [0, 0, 0], 1, 0.3), part(block(1.02, 0.09, 0.03, 0.1), "#7b6050", [0, 0.14, s * 0.375], [0, 0, 0], 1, 0.3), part(block(1.02, 0.045, 0.066, 0.3), "#d6d9df", [0, 0.19, s * 0.375], [0, 0, 0], 1, 0.98));
  return { parts: out, mat: "solid" as const };
}
