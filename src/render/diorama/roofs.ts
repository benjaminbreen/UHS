import * as THREE from "three";
import { ball, part, ring, tube } from "./clay";
import { C, dim, Face, v, walling, type Finish, type Works } from "./kit";
import { hash, noise } from "./pixels";

export type Covering = "slab" | "shingle" | "barrel" | "east" | "thatch" | "palm" | "metal" | "lead" | "turf";
export type RoofStyle = {
  cover: Covering; tones: string[];
  /** Rise over run, and how far the eaves and the gable ends stand out. */
  pitch: number; over: number; verge?: number;
  form?: "gable" | "front" | "hip" | "irimoya" | "shed";
  /** How far the slope hangs in the middle, and how far its corners lift. */
  sag?: number; flick?: number;
  ridge?: string; wood?: string; rafters?: boolean; barge?: string; ornament?: "chiwen" | "cross" | "finial" | "horns";
  /** Thickness of thatch or turf. */
  thick?: number;
};
/** One side of a roof. `at(s, q, h)`: s along the eave, q from eave 0 to ridge 1, h off the surface. */
class Slope {
  readonly n: THREE.Vector3; readonly long: number;
  constructor(readonly o: THREE.Vector3, readonly t: THREE.Vector3, readonly L: number, readonly up: THREE.Vector3, readonly li = 0, readonly ri = 0, readonly cap = 1, readonly sag = 0, readonly flick = 0) { this.n = t.clone().cross(up).normalize(); this.long = up.length(); }
  left(q: number) { return this.li * Math.min(Math.max(0, q), this.cap); }
  right(q: number) { return this.L - this.ri * Math.min(Math.max(0, q), this.cap); }
  at(s: number, q: number, h = 0) {
    const p = this.o.clone().addScaledVector(this.t, s).addScaledVector(this.up, q).addScaledVector(this.n, h), e = Math.abs((2 * s) / this.L - 1);
    p.y += -this.sag * Math.sin(Math.PI * Math.min(1, Math.max(0, q))) + this.flick * (1 - Math.min(1, Math.max(0, q))) ** 2.6 * (0.16 + 0.84 * e ** 3.2);
    return p;
  }
}
/** Hard little faces with a colour each. */
class Chips {
  pos: number[] = []; nor: number[] = []; col: number[] = []; gloss: number[] = []; index: number[] = [];
  face(p: THREE.Vector3[], c: THREE.Color, k: number[], g = 0.3, n?: THREE.Vector3[]) {
    const at = this.pos.length / 3, flat = n ? undefined : p[1].clone().sub(p[0]).cross(p[p.length - 1].clone().sub(p[0])).normalize();
    p.forEach((q, i) => { const m = n ? n[i] : flat!; this.pos.push(q.x, q.y, q.z); this.nor.push(m.x, m.y, m.z); this.col.push(c.r * k[i], c.g * k[i], c.b * k[i]); this.gloss.push(g); });
    for (let i = 1; i < p.length - 1; i++) this.index.push(at, at + i, at + i + 1);
  }
  to(w: Works) {
    if (!this.index.length) return;
    const g = new THREE.BufferGeometry();
    for (const [name, a, k] of [["position", this.pos, 3], ["normal", this.nor, 3], ["color", this.col, 3], ["gloss", this.gloss, 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(a, k));
    g.setIndex(this.index); w.add(g);
  }
}
/** Tones in loose drifts, so a roof looks mended rather than speckled. */
const shade = (w: Works, tones: THREE.Color[], s: number, q: number, i: number, j: number) => { const d = noise(s * 0.55 + w.seed, q * 2.2, 3) * 0.62 + hash(i, j, w.seed) * 0.5; return tones[Math.min(tones.length - 1, Math.floor(d * tones.length))].clone().multiplyScalar(0.86 + hash(i * 7, j, w.seed + 1) * 0.26); };

function slabs(w: Works, S: Slope, tones: THREE.Color[], o: { wide: number; deep: number; thick: number; rag: number; gloss: number }) {
  const k = new Chips(), rows = Math.max(2, Math.round(S.long / o.deep));
  for (let j = 0; j < rows; j++) {
    const q0 = j / rows - (j ? 0 : 0.02), q1 = Math.min(1, (j + 1.3) / rows), l = S.left((q0 + q1) / 2) - 0.02, r = S.right((q0 + q1) / 2) + 0.02;
    for (let s = l - hash(j, 3, w.seed) * o.wide * 0.8, i = 0; s < r; i++) {
      const wide = o.wide * (0.78 + hash(i, j, w.seed + 5) * 0.46), a = Math.max(l, s + 0.012), b = Math.min(r, s + wide - 0.012);
      s += wide;
      if (b - a < 0.05) continue;
      const drop = (hash(i, j, w.seed + 9) - 0.5) * o.rag, lift = o.thick * (1.5 + hash(i, j, w.seed + 11) * 0.8), top = q0 + drop / S.long, bev = 0.045 / S.long, c = shade(w, tones, s, q0, i, j);
      const A = S.at(a, top, lift), B = S.at(b, top, lift), D = S.at(a, q1, o.thick * 0.3), E = S.at(b, q1, o.thick * 0.3), A2 = S.at(a + 0.012, top + bev, lift + 0.006), B2 = S.at(b - 0.012, top + bev, lift + 0.006);
      k.face([A2, B2, E, D], c, [1.06, 1.06, 0.78, 0.78], o.gloss);
      k.face([A, B, B2, A2], c, [1.18, 1.18, 1.26, 1.26], o.gloss);
      k.face([S.at(a, top, lift - o.thick), S.at(b, top, lift - o.thick), B, A], c, [0.42, 0.42, 0.8, 0.8], o.gloss);
      k.face([S.at(a, q1, -o.thick * 0.6), S.at(a, top, lift - o.thick), A, D], c, [0.4, 0.4, 0.7, 0.6], o.gloss);
      k.face([S.at(b, top, lift - o.thick), S.at(b, q1, -o.thick * 0.6), E, B], c, [0.4, 0.4, 0.6, 0.7], o.gloss);
    }
  }
  k.to(w);
}
function barrels(w: Works, S: Slope, tones: THREE.Color[], o: { gap: number; r: number; step: number; ends?: boolean; gloss: number }) {
  const k = new Chips(), n = Math.max(2, Math.round((S.L - 0.06) / o.gap)), gap = S.L / n, seg = 5, across = S.t, dark = tones[0].clone().multiplyScalar(0.5);
  for (let i = 0; i <= n; i++) {
    const s = Math.min(S.L - 0.02, Math.max(0.02, i * gap)), top = Math.min(1, S.li && s < S.li * S.cap ? s / S.li : 1, S.ri && S.L - s < S.ri * S.cap ? (S.L - s) / S.ri : 1);
    if (i < n) { const e = s + gap, m = s + gap / 2, cut = (x: number) => Math.min(1, S.li && x < S.li * S.cap ? Math.max(0, x) / S.li : 1, S.ri && S.L - x < S.ri * S.cap ? Math.max(0, S.L - x) / S.ri : 1), tl = cut(s), tr = cut(e), tm = Math.max(tl, tr), pans = Math.max(1, Math.round((S.long * tm) / (o.step * 1.6))); for (let j = 0; j < pans; j++) { const a = (j / pans) * tm, b = ((j + 1) / pans) * tm, c = shade(w, tones, m, a, i + 90, j).multiplyScalar(0.62), h = 0.035; k.face([S.at(s, Math.min(a, tl), h), S.at(e, Math.min(a, tr), h), S.at(e, Math.min(b, tr), 0.005), S.at(s, Math.min(b, tl), 0.005)], c, [0.9, 0.9, 0.66, 0.66], o.gloss); k.face([S.at(s, a, -0.02), S.at(e, a, -0.02), S.at(e, a, h), S.at(s, a, h)], dark, [0.6, 0.6, 1, 1], 0.1); } }
    if (top < 0.06) continue;
    const rows = Math.max(1, Math.round((S.long * top) / o.step));
    for (let j = 0; j < rows; j++) {
      const q0 = (j / rows) * top - (j ? 0 : 0.012), q1 = Math.min(top, ((j + 1.12) / rows) * top), c = shade(w, tones, s, q0, i, j), r0 = o.r * 1.12, r1 = o.r * 0.9, h0 = 0.045, h1 = 0.012, ring0: THREE.Vector3[] = [], ring1: THREE.Vector3[] = [], nn: THREE.Vector3[] = [];
      for (let a = 0; a <= seg; a++) { const t = (a / seg) * Math.PI, x = -Math.cos(t), y = Math.sin(t); ring0.push(S.at(s + x * r0, q0, h0 + y * r0 * 1.05)); ring1.push(S.at(s + x * r1, q1, h1 + y * r1 * 1.05)); nn.push(across.clone().multiplyScalar(x).addScaledVector(S.n, y + 0.12).normalize()); }
      for (let a = 0; a < seg; a++) { const lit = (z: number) => 0.8 + 0.34 * Math.sin((z / seg) * Math.PI); k.face([ring0[a], ring0[a + 1], ring1[a + 1], ring1[a]], c, [lit(a) * 1.08, lit(a + 1) * 1.08, lit(a + 1) * 0.84, lit(a) * 0.84], o.gloss, [nn[a], nn[a + 1], nn[a + 1], nn[a]]); }
      k.face([S.at(s, q0, 0), ...ring0], c, [0.45, ...ring0.map(() => j ? 0.62 : 0.8)], 0.1);
    }
    if (o.ends && top > 0.5) { const p = S.at(s, 0, 0.05), g = part(tube(1, 1, 12), tones[tones.length - 1].clone().multiplyScalar(1.1), [0, 0, 0], [Math.PI / 2, 0, 0], [o.r * 1.25, 0.05, o.r * 1.25], 0.35); w.add(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 0, 1), S.up.clone().setY(0).normalize().negate())).translate(p.x, p.y, p.z)); }
  }
  k.to(w);
}
/** A thick coat laid in courses, each swelling to its lower edge, rounded over at the eave and the ends. */
function thatched(w: Works, S: Slope, tones: THREE.Color[], T: number, finish: Finish = "thatch", courses = 3) {
  const sheet = w.sheet(finish), nu = Math.max(6, Math.round(S.L / 0.42)), rows: [number, number][] = [[0.05, -0.1], [-0.012, 0.0], [-0.02, 0.5], [0.0, 0.88]], per = Math.max(3, Math.round(S.long / courses / 0.3));
  for (let c = 0; c < courses; c++) for (let j = c ? 0 : 1; j <= per; j++) { const f = j / per; rows.push([(c + f) / courses + (c && !j ? 0.004 : 0), 1 + (courses > 1 ? 0.24 * (1 - f) : 0) - (c && !j ? 0.02 : 0)]); }
  const hipL = S.li > 0, hipR = S.ri > 0;
  sheet.net(nu + 4, rows.length - 1, (i, j) => {
    // Two thick coats meeting at a hip each run on to the mitre between them.
    const [q, k] = rows[j], mitre = T * Math.max(0, k) * (S.up.y / S.long), l = S.left(q) - (hipL ? mitre : 0), r = S.right(q) + (hipR ? mitre : 0), side = i < 2 ? -1 : i > nu + 2 ? 1 : 0, f = side < 0 ? 0 : side > 0 ? 1 : (i - 2) / nu, s = l + (r - l) * f, edge = side && !(side < 0 ? hipL : hipR) ? (i === 0 || i === nu + 4 ? -0.1 : 0.62) : 1;
    const lump = (noise(s * 1.6 + w.seed, q * S.long * 1.4, 7) - 0.5) * 0.1, h = T * k * edge + (k > 0.6 && edge > 0.5 ? lump * T * 2.2 : 0), p = S.at(s, q, h);
    if (side && edge < 1) p.addScaledVector(S.t, (side * (i === 1 || i === nu + 3 ? 0.05 : 0.0)));
    const fresh = noise(s * 0.4 + w.seed, q * 2 + 4, 5), step = courses > 1 ? Math.abs(((q * courses) % 1) - 0.98) < 0.06 : false, c = tones[0].clone().lerp(tones[1 % tones.length], fresh).lerp(tones[2 % tones.length], Math.max(0, noise(s * 1.2, q * 3, 9) - 0.55)).multiplyScalar((k < 0.3 ? 0.42 : k < 0.7 ? 0.7 : 1) * (step ? 0.7 : 1) * (0.86 + 0.2 * q));
    return { p, uv: [s, q * S.long], c };
  });
  // Loose ends along the eave, so the edge is straw and not dough.
  if (finish === "thatch") { const n = Math.round(S.L / 0.075); for (let i = 0; i < n; i++) { const s = ((i + hash(i, 1, w.seed)) / n) * S.L, a = S.at(s, 0.01, T * (0.1 + hash(i, 2, w.seed) * 0.62)), out = S.up.clone().normalize().negate(), l = 0.1 + hash(i, 3, w.seed) * 0.12, b = a.clone().addScaledVector(out, l).add(v(0, -0.03 - hash(i, 4, w.seed) * 0.05, 0)), x = S.t.clone().multiplyScalar(0.018); sheet.quad([b.clone().sub(x.clone().multiplyScalar(0.3)), b.clone().add(x.clone().multiplyScalar(0.3)), a.clone().add(x), a.clone().sub(x)], tones[i % tones.length].clone().multiplyScalar(0.8 + hash(i, 5, w.seed) * 0.4), [[s, 0], [s + 0.03, 0], [s + 0.03, 0.2], [s, 0.2]], [1.1, 1.1, 0.7, 0.7], S.n); } }
}
/** Lapped leaves of palm, pandanus or grass, tips hanging free. */
function leaves(w: Works, S: Slope, tones: THREE.Color[], T: number) {
  thatched(w, S, tones.map((t) => t.clone().multiplyScalar(0.62)), T * 0.7, "thatch", 1);
  const k = new Chips(), rows = Math.max(4, Math.round(S.long / 0.3));
  for (let j = 0; j < rows; j++) {
    const q0 = j / rows - 0.02, l = S.left(q0), r = S.right(q0), n = Math.round((r - l) / 0.15);
    for (let i = 0; i <= n; i++) {
      const s = l + ((i + (j % 2) * 0.5 + (hash(i, j, w.seed) - 0.5) * 0.5) / n) * (r - l), long = 0.44 + hash(i, j, w.seed + 2) * 0.16, wide = 0.075 + hash(i, j, w.seed + 3) * 0.03, skew = (hash(i, j, w.seed + 4) - 0.5) * 0.12, h = T * 0.8, c = shade(w, tones, s, q0, i, j), a = q0 + (long * 0.86) / S.long, tip = S.at(s + skew, q0 - 0.03, h + 0.075), m0 = S.at(s - wide + skew * 0.5, q0 + 0.06, h + 0.06), m1 = S.at(s + wide + skew * 0.5, q0 + 0.06, h + 0.06), rib = S.at(s + skew * 0.5, q0 + 0.07, h + 0.095);
      if (a > 1.02) continue;
      k.face([tip, rib, m0], c, [1.2, 1.05, 0.9], 0.3); k.face([tip, m1, rib], c, [1.2, 0.95, 1.05], 0.3);
      k.face([m0, rib, S.at(s, a, h * 0.95)], c, [0.86, 1, 0.55], 0.3); k.face([rib, m1, S.at(s, a, h * 0.95)], c, [1, 0.9, 0.55], 0.3);
    }
  }
  k.to(w);
}
function sheets(w: Works, S: Slope, tones: THREE.Color[], gap: number, r: number, gloss: number) {
  const k = new Chips(), n = Math.max(2, Math.round(S.L / gap));
  for (let i = 0; i < n; i++) { const s0 = (i / n) * S.L, s1 = ((i + 1) / n) * S.L, m = (s0 + s1) / 2, top = Math.min(1, S.li && m < S.li ? m / S.li : 1, S.ri && S.L - m < S.ri ? (S.L - m) / S.ri : 1), c = shade(w, tones, m, 0.5, i, 1); for (let j = 0; j < 3; j++) { const a = (j / 3) * top, b = ((j + 1) / 3) * top; k.face([S.at(s0, a, 0.03), S.at(s1, a, 0.03), S.at(s1, b, 0.03), S.at(s0, b, 0.03)], c, [0.94, 0.94, 1.04, 1.04], gloss); } w.rod(S.at(s0, 0, 0.04), S.at(s0, top, 0.04), r, c.clone().multiplyScalar(1.1), { sides: 6, gloss }); }
  k.to(w);
}
function lay(w: Works, S: Slope, r: RoofStyle) {
  const tones = r.tones.map(C);
  // Boarding under the tiles, or daylight shows between them.
  if (r.cover !== "thatch" && r.cover !== "turf") { const k = new Chips(), c = tones[0].clone().multiplyScalar(0.42), n = 5, m = 6; for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const p = (a: number, b: number) => { const q = b / n, l = S.left(q), e = S.right(q); return S.at(l + (e - l) * (a / m), q, -0.005); }; k.face([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], c, [1, 1, 1, 1], 0.05); } k.to(w); }
  if (r.cover === "slab") slabs(w, S, tones, { wide: 0.46, deep: 0.36, thick: 0.05, rag: 0.05, gloss: 0.42 });
  else if (r.cover === "shingle") slabs(w, S, tones, { wide: 0.26, deep: 0.27, thick: 0.032, rag: 0.09, gloss: 0.12 });
  else if (r.cover === "barrel") barrels(w, S, tones, { gap: 0.29, r: 0.098, step: 0.42, gloss: 0.3 });
  else if (r.cover === "east") barrels(w, S, tones, { gap: 0.27, r: 0.066, step: 0.5, ends: true, gloss: 0.42 });
  else if (r.cover === "thatch") thatched(w, S, tones, r.thick ?? 0.3);
  else if (r.cover === "turf") thatched(w, S, tones, r.thick ?? 0.34, "mud", 1);
  else if (r.cover === "palm") leaves(w, S, tones, r.thick ?? 0.2);
  else sheets(w, S, tones, r.cover === "lead" ? 0.55 : 0.2, r.cover === "lead" ? 0.035 : 0.05, r.cover === "lead" ? 0.4 : 0.5);
}
/** What closes the line where two slopes meet. */
function ridge(w: Works, a: THREE.Vector3, b: THREE.Vector3, r: RoofStyle, hip = false) {
  const l = a.distanceTo(b), c = C(r.cover === "lead" ? r.tones[0] : r.ridge ?? r.tones[0]), d = b.clone().sub(a).normalize(), lift = v(0, 1, 0);
  if (l < 0.1) return;
  if (r.cover === "thatch" || r.cover === "palm" || r.cover === "turf") {
    if (hip) return;
    // A saddle of fresh straw, pegged down with crossed rods.
    const t = r.thick ?? 0.3, side = v(-d.z, 0, d.x), fall = r.pitch, wide = 0.5, tone = C(r.tones[r.cover === "turf" ? 0 : 1 % r.tones.length]), s = w.sheet(r.cover === "turf" ? "mud" : "thatch"), n = Math.max(4, Math.round(l / 0.3)), prof = [[-1, 0.02], [-0.98, 0.1], [-0.5, 0.13], [-0.16, 0.16], [0, 0.19], [0.16, 0.16], [0.5, 0.13], [0.98, 0.1], [1, 0.02]];
    const top = t / Math.cos(Math.atan(fall));
    s.net(n, prof.length - 1, (i, j) => { const [x, h] = prof[j], scallop = Math.abs(x) > 0.9 ? Math.abs(Math.sin((i / n) * Math.PI * Math.round(l / 0.6))) * 0.09 : 0, off = x * (wide + scallop), p = a.clone().addScaledVector(d, (i / n) * (l + 0.16) - 0.08).addScaledVector(side, off); p.y += top - Math.abs(off) * fall + h * (i === 0 || i === n ? 0.7 : 1); return { p, uv: [(i / n) * l, off + 1], c: tone.clone().multiplyScalar(j === 0 || j === prof.length - 1 ? 0.62 : 1.06) }; });
    if (r.cover === "thatch") for (const z of [-1, 1]) for (let i = 0, m = Math.max(2, Math.round(l / 0.5)); i < m; i++) { const q = (f: number, o: number) => { const p = a.clone().addScaledVector(d, ((i + f) / m) * l).addScaledVector(side, z * o); p.y += top - o * fall + 0.15; return p; }; w.rod(q(0, 0.12), q(1, 0.42), 0.018, "#7a5230", { sides: 5 }); w.rod(q(0, 0.42), q(1, 0.12), 0.018, "#7a5230", { sides: 5 }); w.rod(q(0, 0.42), q(1, 0.42), 0.02, "#7a5230", { sides: 5 }); }
    return;
  }
  if (r.cover === "east") {
    const h = hip ? 0.1 : 0.2; w.beam(a.clone().addScaledVector(lift, h * 0.4), b.clone().addScaledVector(lift, h * 0.4), h * 1.5, hip ? 0.16 : 0.2, c.clone().multiplyScalar(0.82), lift);
    w.rod(a.clone().addScaledVector(lift, h * 1.1), b.clone().addScaledVector(lift, h * 1.1), 0.085, c, { sides: 10, gloss: 0.4 });
    if (!hip) for (const [p, s] of [[a, -1], [b, 1]] as const) { const q = p.clone().addScaledVector(lift, h * 1.3); if (r.ornament === "chiwen") { w.rod(q, q.clone().addScaledVector(d, s * 0.06).addScaledVector(lift, 0.26), 0.11, c, { end: 0.07 }); w.rod(q.clone().addScaledVector(lift, 0.24), q.clone().addScaledVector(d, -s * 0.16).addScaledVector(lift, 0.42), 0.075, c, { end: 0.02 }); } else w.add(part(ball(10, 8), c, [q.x, q.y + 0.03, q.z], [0, 0, 0], [0.13, 0.17, 0.13], 0.4)); }
    return;
  }
  const step = r.cover === "barrel" ? 0.36 : 0.44, n = Math.max(1, Math.round(l / step)), fat = r.cover === "barrel" ? 0.125 : r.cover === "metal" || r.cover === "lead" ? 0.07 : 0.1;
  for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, i / n).addScaledVector(lift, 0.07), q = a.clone().lerp(b, Math.min(1, (i + 1.08) / n)).addScaledVector(lift, 0.05); w.rod(p, q, fat * 1.08, c.clone().multiplyScalar(0.86 + hash(i, 2, w.seed) * 0.26), { end: fat * 0.94, sides: 10, gloss: 0.32 }); }
}
/** A pitched roof over a rectangle whose walls stop at `y`. Returns the height of the ridge. */
export function roof(w: Works, b0: { x0: number; x1: number; z0: number; z1: number; y: number }, r: RoofStyle, wall?: { finish: Finish; tone: THREE.ColorRepresentation }) {
  // A hanging slope is hung higher, or it would dip under the tops of the walls.
  const reach0 = (r.form === "front" ? b0.x1 - b0.x0 : b0.z1 - b0.z0) / 2 + r.over, b = { ...b0, y: b0.y + (r.sag ?? 0) * Math.sin(Math.PI * Math.min(0.5, (r.over + 0.12) / reach0)) + (r.sag || r.cover === "east" ? 0.09 : 0.03) };
  const front = r.form === "front", W = b.x1 - b.x0, D = b.z1 - b.z0, half = (front ? W : D) / 2, over = r.over, verge = r.verge ?? Math.min(0.34, over), rise = r.pitch * half, eave = b.y - r.pitch * over, top = b.y + rise, run = half + over, sag = r.sag ?? 0, flick = r.flick ?? 0, xm = (b.x0 + b.x1) / 2, zm = (b.z0 + b.z1) / 2, wood = r.wood ?? "#6b4a30";
  const hipped = r.form === "hip" || r.form === "irimoya", cap = r.form === "irimoya" ? 0.52 : 1;
  if (r.form === "shed") {
    const up = v(0, r.pitch * (D + over * 2), -(D + over * 2)), S = new Slope(v(b.x0 - verge, eave, b.z1 + over), v(1, 0, 0), W + verge * 2, up, 0, 0, 1, 0, 0);
    w.later(() => lay(w, S, r)); return b.y + r.pitch * D;
  }
  const side = v(front ? 0 : 1, 0, front ? -1 : 0), len = (front ? D : W) + (hipped ? over : verge) * 2, hipRun = hipped ? Math.min(run, len / 2) : 0;
  // The two long slopes. Facing the eave, the first is the front or the right-hand one.
  const starts = front ? [v(b.x1 + over, eave, b.z1 + verge), v(b.x0 - over, eave, b.z0 - verge)] : [v(b.x0 - (hipped ? over : verge), eave, b.z1 + over), v(b.x1 + (hipped ? over : verge), eave, b.z0 - over)], ups = front ? [v(-run, top - eave, 0), v(run, top - eave, 0)] : [v(0, top - eave, -run), v(0, top - eave, run)];
  for (const i of [0, 1]) w.later(() => lay(w, new Slope(starts[i], side.clone().multiplyScalar(i ? -1 : 1), len, ups[i], hipRun, hipRun, cap, sag, flick), r));
  const e0 = front ? v(xm, top, b.z1 + verge) : v(b.x0 - (hipped ? over : verge) + hipRun * cap, top, zm), e1 = front ? v(xm, top, b.z0 - verge) : v(b.x1 + (hipped ? over : verge) - hipRun * cap, top, zm);
  if (hipped) {
    const ends: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [[v(b.x1 + over, eave, b.z1 + over), v(0, 0, -1), v(-hipRun, top - eave, 0)], [v(b.x0 - over, eave, b.z0 - over), v(0, 0, 1), v(hipRun, top - eave, 0)]];
    for (const [o, t, up] of ends) w.later(() => lay(w, new Slope(o, t, D + over * 2, up.clone().multiplyScalar(cap), run * cap, run * cap, 1, sag * cap, flick), r));
    for (const [cx, cz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const foot = v(cx > 0 ? b.x1 + over : b.x0 - over, eave + flick, cz > 0 ? b.z1 + over : b.z0 - over), head = v(foot.x - cx * hipRun * cap, eave + (top - eave) * cap - (cap < 1 ? sag * 0.9 : 0), foot.z - cz * run * cap); let last = foot; for (let i = 1; i <= 5; i++) { const t = i / 5, p = foot.clone().lerp(head, t); p.y = eave + (head.y - eave) * t - sag * Math.sin(Math.PI * t) * 0.8 + flick * (1 - t) ** 2.6; ridge(w, last, p, r, true); last = p; } }
    if (cap < 1) for (const s of [-1, 1]) { const x = (s > 0 ? e1.x : e0.x) - s * 0.12, y = eave + (top - eave) * cap - sag * 0.8, z = run * (1 - cap); const f = new Face(v(x, 0, zm + s * z), v(x, 0, zm - s * z), y - 0.1, y); walling(w, f, "plaster", wall?.tone ?? "#efe6d2", { head: (u) => y + (top - y) * (1 - Math.abs((2 * u) / f.long - 1)), foot: false, eave: false }); for (const k of [-1, 1]) w.beam(v(x + s * 0.1, y, zm + k * (z + 0.05)), v(x + s * 0.1, top + 0.04, zm), 0.09, 0.14, wood); }
  } else {
    // Boards or a stone lip up the gable ends.
    const c = r.barge ?? (r.cover === "lead" ? r.tones[r.tones.length - 1] : wood);
    for (const p of [e0, e1]) for (const k of [-1, 1]) {
      const straw = r.cover === "thatch" || r.cover === "palm" || r.cover === "turf", at = (q: number) => { const o = (1 - q) * run * k, m = front ? v(xm + o, 0, p.z) : v(p.x, 0, zm + o); m.y = eave + (top - eave) * q - sag * Math.sin(Math.PI * q) + flick * (1 - q) ** 2.6 - (straw ? 0.04 : -0.01); return m; };
      for (let i = 0; i < (sag ? 4 : 1); i++) { const n = sag ? 4 : 1; w.beam(at(i / n), at((i + 1) / n), 0.075, straw ? 0.12 : 0.17, c, v(0, 1, 0)); }
      if (r.ornament === "horns") w.beam(at(0.94), at(1).add(front ? v(-k * 0.42, 0.62, 0) : v(0, 0.62, -k * 0.42)), 0.07, 0.1, c, v(0, 1, 0));
    }
  }
  ridge(w, e0, e1, r);
  if (r.ornament === "finial" || r.ornament === "cross") for (const p of [e0, e1]) { w.rod(p.clone().add(v(0, 0.05, 0)), p.clone().add(v(0, 0.55, 0)), 0.035, r.ridge ?? "#c9a24a", { gloss: 0.6 }); if (r.ornament === "cross") w.rod(p.clone().add(v(-0.13, 0.4, 0)), p.clone().add(v(0.13, 0.4, 0)), 0.03, r.ridge ?? "#c9a24a", { gloss: 0.6 }); else w.add(part(ball(9, 7), r.ridge ?? "#c9a24a", [p.x, p.y + 0.36, p.z], [0, 0, 0], 0.08, 0.6)); }
  // Under the eaves: shade, and the ends of the rafters.
  const under = new Chips(), dark = dim(wood, 0.36), drop = r.cover === "thatch" ? 0.02 : 0.05;
  for (const i of [0, 1]) { const o = starts[i].clone().add(v(0, -drop, 0)), t = side.clone().multiplyScalar(i ? -len : len), q = (over + 0.06) / run, up = ups[i].clone().multiplyScalar(q).add(v(0, -sag * Math.sin(Math.PI * q), 0)), nip = t.clone().normalize().multiplyScalar(hipRun * q); under.face([o.clone().add(up).add(nip), o.clone().add(up).add(t).sub(nip), o.clone().add(t), o], dark, [0.6, 0.6, 1, 1], 0.05); }
  under.to(w);
  if (r.rafters) for (const i of [0, 1]) for (let k = 0, n = Math.max(2, Math.round(len / 0.5)); k <= n; k++) { const f = starts[i].clone().addScaledVector(side, (i ? -1 : 1) * (0.1 + (k / n) * (len - 0.2))).add(v(0, -0.13 + flick * 0.12, 0)), g = f.clone().addScaledVector(ups[i], (over + 0.12) / run); g.y -= sag * Math.sin((Math.PI * (over + 0.12)) / run); w.beam(f.addScaledVector(ups[i], 0.05 / run), g, 0.08, 0.09, wood); }
  return top + 0.2;
}
/** A round roof: a cone, a dome or anything between, by its outline from the eave (0) to the top (1). */
export function dome(w: Works, x: number, y: number, z: number, R: number, H: number, o: { finish: Finish; tones: string[]; line: (t: number) => number; flat?: number; rows?: number; courses?: number; lip?: number }) {
  const s = w.sheet(o.finish), tones = o.tones.map(C), rows = o.rows ?? 14, cols = 34, lip = o.lip ?? 0;
  s.net(cols, rows + (lip ? 2 : 0), (i, j) => {
    const a = -(i / cols) * Math.PI * 2, k = lip ? Math.max(0, j - 2) : j, t = k / rows, under = lip && j < 2, swell = o.courses ? 0.05 * (1 - ((t * o.courses) % 1)) : 0, r = R * (o.line(t) + (t < 0.99 ? swell : 0)) - (under ? (j ? 0.0 : lip * 0.9) : 0), h = y + H * t - (under ? (j ? lip * 0.7 : lip * 0.75) : 0), lump = o.finish === "thatch" || o.finish === "mud" || o.finish === "cloth" ? (noise(Math.cos(a) * 3 + w.seed, Math.sin(a) * 3 + t * 5, 8) - 0.5) * 0.05 * R : 0;
    const fresh = noise(Math.cos(a) * 2 + w.seed, Math.sin(a) * 2 + t * 4, 5), step = o.courses && ((t * o.courses) % 1) > 0.9 ? 0.74 : 1, c = tones[0].clone().lerp(tones[1 % tones.length], fresh).lerp(tones[2 % tones.length], Math.max(0, fresh - 0.6)).multiplyScalar((under ? (j ? 0.62 : 0.36) : 1) * step);
    return { p: v(x + Math.cos(a) * (r + lump * (1 - t)), h, z + Math.sin(a) * (r + lump * (1 - t)) * (o.flat ?? 1)), uv: [(i / cols) * Math.PI * 2 * R * 0.72, t * Math.hypot(R, H)], c };
  });
}
export { ring };
