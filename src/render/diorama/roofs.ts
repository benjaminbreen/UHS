import * as THREE from "three";
import { ball, part, ring } from "./clay";
import { C, dim, Face, v, walling, type Finish, type Works } from "./kit";
import { hash, noise } from "./pixels";

export type Covering = "slab" | "shingle" | "barrel" | "east" | "thatch" | "palm" | "metal" | "lead" | "turf";
export type RoofStyle = {
  cover: Covering; tones: string[];
  /** Rise over run, and how far the eaves and the gable ends stand out. */
  pitch: number; over: number; verge?: number;
  form?: "gable" | "front" | "hip" | "irimoya" | "shed";
  detail?: "weighted" | "roman" | "mansard";
  /** How far the slope hangs in the middle, and how far its corners lift. */
  sag?: number; flick?: number;
  ridge?: string; wood?: string; rafters?: boolean; barge?: string; ornament?: "chiwen" | "cross" | "finial" | "horns";
  /** Thickness of thatch or turf. */
  thick?: number;
  /** How far an old ridge has sunk in the middle and lifted at its ends. */
  bow?: number;
  /** Where thatch is cut higher over a door or a window: along the front from its left end, how wide, how high. */
  brows?: { at: number; wide: number; rise: number }[];
};
/** The line of a bowed ridge, 0 to 1 along it. */
export const bowed = (bow: number, t: number) => bow * (1.5 * (2 * t - 1) ** 2 - 0.6);
/** One side of a roof. `at(s, q, h)`: s along the eave, q from eave 0 to ridge 1, h off the surface. */
class Slope {
  readonly n: THREE.Vector3; readonly long: number;
  constructor(readonly o: THREE.Vector3, readonly t: THREE.Vector3, readonly L: number, readonly up: THREE.Vector3, readonly li = 0, readonly ri = 0, readonly cap = 1, readonly sag = 0, readonly flick = 0, /** Lifts or sinks it, by s and q. */ readonly warp?: (s: number, q: number) => number) { this.n = t.clone().cross(up).normalize(); this.long = up.length(); }
  left(q: number) { return this.li * Math.min(Math.max(0, q), this.cap); }
  right(q: number) { return this.L - this.ri * Math.min(Math.max(0, q), this.cap); }
  /** Up-slope cut at a hip. Above an irimoya hip the roof continues to the gable. */
  end(s: number) {
    return Math.min(1, this.li && s < this.li * this.cap ? Math.max(0, s) / this.li : 1,
      this.ri && this.L - s < this.ri * this.cap ? Math.max(0, this.L - s) / this.ri : 1);
  }
  at(s: number, q: number, h = 0) {
    const p = this.o.clone().addScaledVector(this.t, s).addScaledVector(this.up, q).addScaledVector(this.n, h), e = Math.abs((2 * s) / this.L - 1);
    p.y += -this.sag * Math.sin(Math.PI * Math.min(1, Math.max(0, q))) + this.flick * (1 - Math.min(1, Math.max(0, q))) ** 2.6 * (0.16 + 0.84 * e ** 3.2) + (this.warp?.(s, Math.min(1, Math.max(0, q))) ?? 0);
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
const shade = (w: Works, tones: THREE.Color[], s: number, q: number, i: number, j: number) => {
  const d = noise(s * 0.55 + w.seed, q * 2.2, 3) * 0.86 + hash(i, j, w.seed) * 0.26 - 0.06;
  const tone = Math.max(0, Math.min(tones.length - 1, d * (tones.length - 1))), low = Math.floor(tone);
  return tones[low].clone().lerp(tones[Math.ceil(tone)], tone - low).multiplyScalar(0.9 + hash(i * 7, j, w.seed + 1) * 0.17 + q * 0.06);
};

/** Cleft timber takes a long split along the grain. Slate is laid to a much closer gauge. */
function slabs(w: Works, S: Slope, tones: THREE.Color[], o: { wide: number; deep: number; thick: number; rag: number; gloss: number; timber?: boolean }) {
  const k = new Chips(), rows = Math.max(2, Math.round(S.long / o.deep)), variation = o.timber ? 0.48 : 0.13;
  for (let j = 0; j < rows; j++) {
    const q0 = j / rows, q1 = Math.min(1, (j + 1.27) / rows), l = S.left(q0), r = S.right(q0);
    // Offset the joints by half a tile. Pull the last cut into the preceding tile.
    for (let s = l, i = 0; s < r; i++) {
      const wide = o.wide * (1 + variation * (w.r(i + 153, j) - 0.5)) * (!i && j % 2 ? 0.5 : 1);
      const a = s, b = s + wide + 0.09 >= r ? r : s + wide;
      s = b;
      const lift = o.thick * (1.52 + w.r(119 + i, j) * 0.36), c = shade(w, tones, s, q0, i, j);
      const q = q0 + ((w.r(i + 207, j) - 0.5) * o.rag - (j ? 0 : 0.033)) / S.long;
      const bevel = Math.min(0.032 / S.long, 0.25 / rows);
      const clip = (x: number) => Math.min(S.right(q1), Math.max(S.left(q1), x));
      const A = S.at(a, q, lift), B = S.at(b, q, lift);
      const D = S.at(clip(a), q1, o.thick * 0.36), E = S.at(clip(b), q1, o.thick * 0.36);
      const A2 = S.at(a, q + bevel, lift + 0.006), B2 = S.at(b, q + bevel, lift + 0.006);
      if (o.timber) {
        const u = 0.18 + w.r(i + 42, j) * 0.57, M = A2.clone().lerp(B2, u), N = D.clone().lerp(E, u + 0.05).addScaledVector(S.n, 0.012);
        k.face([A2, M, N, D], c, [0.91, 1.17, 0.87, 0.62], o.gloss);
        k.face([M, B2, E, N], c, [1.02, 0.94, 0.59, 0.76], o.gloss);
      } else k.face([A2, B2, E, D], c, [1.14, 0.94, 0.62, 0.78], o.gloss);
      k.face([A, B, B2, A2], c, [1.08, 1.04, 1.18, 1.26], o.gloss);
      k.face([S.at(a, q, -0.006), S.at(b, q, -0.006), B, A], c, [0.3, 0.31, 0.77, 0.83], o.gloss);
      // Exposed sides at the verge. Interior boards butt up to their neighbours.
      if (a === l) k.face([S.at(clip(a), q1, 0), S.at(a, q, 0), A, D], c, [0.4, 0.4, 0.7, 0.6], o.gloss);
      if (b === r) k.face([S.at(b, q, 0), S.at(clip(b), q1, 0), E, B], c, [0.4, 0.4, 0.6, 0.7], o.gloss);
    }
  }
  k.to(w);
}

/** Ishioki-itabuki. Stones press the split boards down against transverse battens. */
function weights(w: Works, S: Slope) {
  const k = new Chips(), rows = Math.max(1, Math.round(S.long / 0.94));
  for (let j = 0; j < rows; j++) {
    const q = (0.35 + j) / rows, l = S.left(q) + 0.05, r = S.right(q) - 0.05;
    if (r - l < 0.56) continue;
    w.rod(S.at(l, q, 0.063), S.at(r, q, 0.063), 0.041, "#927249", { sides: 6 });
    const count = Math.max(1, Math.round((r - l) / (0.93 + w.r(j, 63) * 0.36)));
    for (let i = 0; i < count; i++) {
      const s = l + (r - l) * (i + 0.37 + w.r(i, j + 201) * 0.26) / count;
      const span = 0.14 + 0.084 * w.r(i, j + 88), h = 0.12 + 0.064 * w.r(i, j + 11);
      const c = C(w.pick(["#9d9486", "#73706b", "#817d76", "#70675c"], j * 17 + i));
      const base: THREE.Vector3[] = [], crown: THREE.Vector3[] = [];
      for (let z = 0; z < 6; z++) {
        const a = (z + w.r(i, j)) * Math.PI / 3, radius = span * (0.79 + w.r(7 * i + z, j) * 0.33);
        const x = radius * Math.cos(a), y = radius * 0.71 * Math.sin(a);
        base.push(S.at(s + x, q + (y + 0.064) / S.long, 0.043));
        crown.push(S.at(s + x * 0.69, q + (y * 0.61 + 0.064) / S.long, h + x * 0.09));
      }
      for (let z = 0; z < 6; z++) {
        const next = (z + 1) % 6;
        k.face([base[z], base[next], crown[next], crown[z]], c, [0.46, 0.44, 1, 1], 0.12);
      }
      k.face(crown, c, [1, 0.94, 0.93, 1.08, 1.11, 1.08], 0.18);
    }
  }
  k.to(w);
}
/** Flat Roman tegulae with separate imbrices, or a deeper channel between overlapping half-rounds. */
function barrels(w: Works, S: Slope, tones: THREE.Color[], o: { gap: number; r: number; step: number; ends?: boolean; roman?: boolean; gloss: number }) {
  const k = new Chips(), n = Math.max(2, Math.round((S.L - 0.06) / o.gap)), gap = S.L / n, seg = 4, across = S.t;
  const rows = Math.max(1, Math.round(S.long / o.step)), over = Math.min(0.05, 0.046 / S.long);
  for (let i = 0; i <= n; i++) {
    const s = Math.min(S.L - 0.02, Math.max(0.02, i * gap)), top = S.end(s);
    if (i < n) {
      const e = Math.min(S.L, (i + 1) * gap), right = S.end(e);
      for (let j = 0; j < rows && j / rows < Math.max(top, right); j++) {
        const a = j ? j / rows : -over, b = (j + 1.1) / rows;
        const c = shade(w, tones, s + gap / 2, a, i + 90, j);
        const left = Math.min(a, top), end = Math.min(a, right), h = 0.04;
        const A = S.at(s, left, h), B = S.at(e, end, h);
        const D = S.at(s, Math.min(b, top), 0.009), E = S.at(e, Math.min(b, right), 0.009);
        if (o.roman) k.face([A, B, E, D], c, [1.07, 0.93, 0.61, 0.73], o.gloss);
        else {
          const M = A.clone().lerp(B, 0.5).addScaledVector(S.n, -0.025), N = D.clone().lerp(E, 0.5).addScaledVector(S.n, -0.01);
          k.face([A, M, N, D], c, [0.54, 0.87, 0.55, 0.37], o.gloss);
          k.face([M, B, E, N], c, [0.88, 0.53, 0.35, 0.52], o.gloss);
        }
        if (o.roman || !j) k.face([S.at(s, left, -0.026), S.at(e, end, -0.026), B, A], c, [0.29, 0.29, 0.79, 0.79], 0.1);
      }
    }
    if (top < 0.06) continue;
    for (let j = 0; j < rows && j / rows + 0.026 < top; j++) {
      const q0 = j ? j / rows : -over, q1 = Math.min(top, (j + 1.15) / rows), c = shade(w, tones, s, q0, i, j);
      const r0 = o.r * (1.08 + w.r(i, j + 210) * 0.07), r1 = o.r * 0.88, h0 = 0.042, h1 = 0.012;
      const ring0: THREE.Vector3[] = [], ring1: THREE.Vector3[] = [], nn: THREE.Vector3[] = [];
      for (let a = 0; a <= seg; a++) { const t = (a / seg) * Math.PI, x = -Math.cos(t), y = Math.sin(t); ring0.push(S.at(s + x * r0, q0, h0 + y * r0 * 1.05)); ring1.push(S.at(s + x * r1, q1, h1 + y * r1 * 1.05)); nn.push(across.clone().multiplyScalar(x).addScaledVector(S.n, y + 0.12).normalize()); }
      for (let a = 0; a < seg; a++) { const lit = (z: number) => 0.8 + 0.34 * Math.sin((z / seg) * Math.PI); k.face([ring0[a], ring0[a + 1], ring1[a + 1], ring1[a]], c, [lit(a) * 1.08, lit(a + 1) * 1.08, lit(a + 1) * 0.84, lit(a) * 0.84], o.gloss, [nn[a], nn[a + 1], nn[a + 1], nn[a]]); }
      if (j || o.ends) k.face(ring0, c, [0.45, 0.52, 0.66, 0.52, 0.45], 0.1);
      else {
        // A thin bright cut edge around the shaded hollow, visible at street level.
        const inside = ring0.map(p => S.at(s, q0, h0).lerp(p, 0.69));
        for (let z = 0; z < seg; z++) k.face([ring0[z], ring0[z + 1], inside[z + 1], inside[z]], c, [1.2, 1.2, 0.74, 0.74]);
        k.face(inside, c, [0.2, 0.12, 0.09, 0.12, 0.2], 0.04);
      }
    }
    if (o.ends && top > 0.06) {
      // Fired end caps: a rolled bead, a recess and a central boss cast in the same clay.
      const p = S.at(s, -over, 0.074), out = S.up.clone().setY(0).normalize().negate(), r = o.r * 1.34;
      const face = tones[tones.length - 1], N = 8;
      const edge = (j: number, rad: number, z: number) => {
        const a = j * Math.PI * 2 / N;
        const q = p.clone().addScaledVector(across, r * rad * Math.cos(a)).addScaledVector(out, z);
        q.y += r * rad * Math.sin(a);
        return q;
      };
      for (let j = 0; j < N; j++) {
        const a = edge(j, 1, 0.042), b = edge(j + 1, 1, 0.042), c = edge(j, 0.66, 0.033), d = edge(j + 1, 0.66, 0.033);
        k.face([edge(j, 1, -0.012), edge(j + 1, 1, -0.012), b, a], face, [0.5, 0.5, 0.94, 0.94]);
        k.face([a, b, d, c], face, [1.11, 1.11, 0.81, 0.81], 0.38);
        k.face([c, d, edge(j, 0, 0.055)], face, [0.26, 0.26, j % 2 ? 1.65 : 0.96], 0.38);
      }
    }
  }
  k.to(w);
}
/**
 * Thatch: a thick coat, and over it courses of bundles, each its own length and swell, with ragged butts and the shade
 * under them. One net, so there is nothing to show through. Turf is the coat alone, lumpy and grown over.
 */
function thatched(w: Works, S: Slope, tones: THREE.Color[], T: number, finish: Finish = "thatch", courses = Math.max(3, Math.round(S.long / 0.46))) {
  const sheet = w.sheet(finish), straw = finish === "thatch" && courses > 1, nu = Math.max(8, Math.round(S.L / (straw ? 0.115 : 0.3))), WIDE = 0.37, hipL = S.li > 0, hipR = S.ri > 0;
  type Row = { q: number; h: number; shade: number; course: number; butt: number; /** The shade under a course: its ragged line, without its swell. */ under?: true };
  const rows: Row[] = [{ q: 0.05, h: -0.1 * T, shade: 0.3, course: 0, butt: 0 }, { q: -0.012, h: 0, shade: 0.4, course: 0, butt: 1 }, { q: -0.03, h: 0.42 * T, shade: 0.72, course: 0, butt: 1 }, { q: -0.016, h: 0.84 * T, shade: 1.02, course: 0, butt: 1 }];
  if (straw) for (let c = 0; c < courses; c++) {
    if (c) rows.push({ q: c / courses, h: T + 0.012, shade: 0.4, course: c, butt: 1, under: true }, { q: c / courses - 0.02 / S.long, h: T + 0.1, shade: 1.16, course: c, butt: 1 });
    rows.push({ q: (c + 0.34) / courses, h: T + 0.082, shade: 1.02, course: c, butt: 0.5 }, { q: (c + 0.8) / courses, h: T + 0.035, shade: 0.8, course: c, butt: 0.1 });
  } else for (let j = 1, n = Math.max(3, Math.round(S.long / 0.3)); j < n; j++) rows.push({ q: j / n, h: T, shade: 0.9 + (j / n) * 0.14, course: 0, butt: 0 });
  rows.push({ q: 1, h: T, shade: 0.94, course: courses - 1, butt: 0 });
  sheet.net(nu + 4, rows.length - 1, (i, j) => {
    const { q: q0, h: h0, shade: lit, course, butt, under } = rows[j], side = i < 2 ? -1 : i > nu + 2 ? 1 : 0, f = side < 0 ? 0 : side > 0 ? 1 : (i - 2) / nu, mitre = Math.max(0, h0) * (S.up.y / S.long) * 1.05, l = S.left(q0) - (hipL ? mitre : 0), r = S.right(q0) + (hipR ? mitre : 0), s = l + (r - l) * f;
    const along = (s + course * 0.21 + 40) / WIDE, id = Math.floor(along), x = (along - id) * 2 - 1, own = hash(id, course, w.seed + 3), swell = straw ? (1 - x * x) * 0.05 * (0.4 + butt * 0.6) + (own - 0.5) * 0.05 * butt : (noise(s * 1.5 + w.seed, q0 * S.long * 1.3, 7) - 0.5) * 0.2 * T;
    const sweep = straw ? (noise(s * 0.7, course, w.seed + 12) - 0.5) * 0.14 : 0;
    const q = q0 + (straw && course + butt > 0.9 && j > 3 ? (sweep + (own - 0.5) * 0.1 + x * x * 0.038) * butt / S.long : 0), edge = side && !(side < 0 ? hipL : hipR) ? (i === 0 || i === nu + 4 ? -0.1 : 0.62) : 1;
    const p = S.at(s, q, h0 * edge + (h0 > 0.5 * T && edge > 0.5 && !under ? swell : 0));
    const fresh = noise(s * 0.4 + w.seed, q * 2 + 4, 5), c = tones[0].clone().lerp(tones[1 % tones.length], straw ? fresh * 0.5 + own * 0.5 : fresh).lerp(tones[2 % tones.length], Math.max(0, noise(s * 1.2, q * 3, 9) - 0.5));
    // Rain greys the lower courses, and each bundle is darker at its sides.
    return { p, uv: [s, q * S.long], c: (straw ? c.lerp(GREY, 0.2 * (1 - q)) : c).multiplyScalar(lit * (straw ? 1 - x * x * 0.2 * (0.3 + butt * 0.7) : 1) * (0.9 + 0.14 * q)) };
  });
  // Loose ends along the eave, so the edge is straw or grass and not dough.
  const n = Math.round(S.L / (straw ? 0.06 : 0.05)), green = finish === "turf";
  if (finish !== "mud") for (let i = 0; i < n; i++) {
    const s = ((i + hash(i, 1, w.seed)) / n) * S.L, a = S.at(s, -0.01, T * (0.1 + hash(i, 2, w.seed) * 0.72)), out = S.up.clone().normalize().negate(), long = (green ? 0.12 : 0.09) + hash(i, 3, w.seed) * 0.13, b = a.clone().addScaledVector(out, long).add(v(0, -0.03 - hash(i, 4, w.seed) * (green ? 0.12 : 0.05), 0)), x = S.t.clone().multiplyScalar(green ? 0.026 : 0.02), c = tones[Math.floor(hash(i, 5, w.seed) * tones.length)];
    sheet.quad([b.clone().addScaledVector(x, -0.3), b.clone().addScaledVector(x, 0.3), a.clone().add(x), a.clone().sub(x)], c, [[s, 0], [s + 0.02, 0], [s + 0.02, long], [s, long]], green ? [1.25, 1.25, 0.6, 0.6] : [1.12, 1.12, 0.62, 0.62]);
  }
  // And blades standing all over a turf roof.
  if (green) { const k = new Chips(); for (let i = 0, m = Math.round(S.L * S.long * 9); i < m; i++) { const q = hash(i, 11, w.seed), l = S.left(q), s = l + hash(i, 12, w.seed) * (S.right(q) - l), a = S.at(s, q, T * 0.92), tall = 0.1 + hash(i, 13, w.seed) * 0.16, lean = v((hash(i, 14, w.seed) - 0.5) * 0.14, tall, (hash(i, 15, w.seed) - 0.3) * 0.12), x = v(0.022, 0, 0), c = tones[i % tones.length]; k.face([a.clone().sub(x), a.clone().add(x), a.clone().add(lean)], c, [0.7, 0.7, 1.5], 0.2, [S.n, S.n, S.n]); } k.to(w); }
}
/** A hood of straw over the point where three slopes meet, which none of them quite reaches. */
function hood(w: Works, at: THREE.Vector3, pitch: number, tones: THREE.Color[]) {
  const n = 18; w.sheet("thatch").net(n, 4, (i, j) => { const a = -(i / n) * Math.PI * 2, r = [0, 0.3, 0.62, 0.9, 0.86][j] * (1 + (j > 2 ? (hash(i % n, 5, w.seed) - 0.5) * 0.22 : 0)); return { p: at.clone().add(v(Math.cos(a) * r, -r * pitch * 0.96 + [0.16, 0.13, 0.12, 0.09, -0.06][j], Math.sin(a) * r)), uv: [a * 0.8, r], c: tones[0].clone().lerp(tones[1 % tones.length], hash(i % n, j, w.seed)).multiplyScalar([1, 1.02, 1, 1.08, 0.45][j]) }; });
}
const GREY = C("#8b8168"), CORD = "#6f5232";
/** A fat roll of straw bound with cord, along a line of points, its cut ends showing. */
function roll(w: Works, pts: THREE.Vector3[], r: number, tones: THREE.Color[], o: { ends?: [boolean, boolean]; bind?: number } = {}) {
  const line = new THREE.CatmullRomCurve3(pts), l = line.getLength(), n = Math.max(3, Math.round(l / 0.24)), m = 9, frames = Array.from({ length: n + 1 }, (_, i) => { const p = line.getPoint(i / n), t = line.getTangent(i / n), x = t.clone().cross(v(0, 1, 0)).normalize(); return { p, x, y: x.clone().cross(t).normalize() }; });
  w.sheet("thatch").net(m, n, (i, j) => { const a = (i / m) * Math.PI * 2, { p, x, y } = frames[j], fat = r * (1.06 + 0.1 * Math.sin(j * 1.3 + w.seed) + (noise(j * 0.8 + w.seed, (i % m) * 0.9, 4) - 0.5) * 0.44), up = Math.sin(a); return { p: p.clone().addScaledVector(x, Math.cos(a) * fat).addScaledVector(y, up * fat), uv: [a * r, (j / n) * l], c: tones[0].clone().lerp(tones[2 % tones.length], hash(j, i % m, w.seed) * 0.8).multiplyScalar(0.66 + 0.36 * up) }; });
  for (let i = 0, k = Math.max(1, Math.round(l / (o.bind ?? 0.52))); i < k; i++) { const t = (i + 0.5) / k, p = line.getPoint(t), d = line.getTangent(t); w.rod(p.clone().addScaledVector(d, -0.017), p.clone().addScaledVector(d, 0.017), r * 1.1, CORD, { sides: 10, gloss: 0.05 }); }
  // Cut straw is paler than weathered, in rings where it was rolled.
  (o.ends ?? [true, true]).forEach((yes, i) => { if (!yes) return; const p = line.getPoint(i), d = line.getTangent(i).multiplyScalar(i ? 1 : -1); for (const [k, tone] of [[1.02, 0.86], [0.72, 1.14], [0.44, 0.8], [0.22, 1.1]] as const) w.rod(p.clone().addScaledVector(d, -0.02), p.clone().addScaledVector(d, 0.022 + (1 - k) * 0.016), r * k, tones[1 % tones.length].clone().multiplyScalar(tone), { sides: 10, gloss: 0.05 }); });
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
/** Fold each standing seam out of the same sheet. Cut the two corners independently at hips. */
function sheets(w: Works, S: Slope, tones: THREE.Color[], gap: number, r: number, gloss: number) {
  const k = new Chips(), n = Math.max(2, Math.round(S.L / gap)), width = S.L / n;
  const lip = Math.min(width * 0.24, r), corrugated = gap < 0.3;
  for (let i = 0; i < n; i++) {
    const s = width * i, c = shade(w, tones, s, 0.5, i, 1);
    const fold = (x: number, h: number, light: number) => ({
      a: S.at(s + x, 0, 0.025 + h), b: S.at(s + x, S.end(s + x), 0.025 + h), light,
    });
    const line = [fold(0, 0, 0.7), fold(lip, r, 1.24), fold(lip * 1.7, r, 1.12),
      fold(lip * 2.7, 0, 0.74), fold(width * 0.8, corrugated ? -0.01 : 0.008, 1.02), fold(width, 0, 0.7)];
    for (let j = 1; j < line.length; j++) {
      const a = line[j - 1], b = line[j];
      if (a.a.distanceToSquared(a.b) < 1e-10) k.face([a.a, b.a, b.b], c, [a.light, b.light, b.light * 1.07], gloss);
      else if (b.a.distanceToSquared(b.b) < 1e-10) k.face([a.a, b.a, a.b], c, [a.light, b.light, a.light * 1.07], gloss);
      else k.face([a.a, b.a, b.b, a.b], c, [a.light, b.light, b.light * 1.07, a.light * 1.07], gloss);
    }
  }
  k.to(w);
}
// Keep the wall and ridge heights of the authored hip. Dormers sit on the 1.8x lower pitch.
const breakAt = 0.42, lowerPitch = 1.8;
function lay(w: Works, S: Slope, r: RoofStyle) {
  if (r.detail === "mansard" && r.form === "hip") {
    const up = S.up.clone().multiplyScalar(breakAt).setY(S.up.y * breakAt * lowerPitch), l = S.li * breakAt, h = S.ri * breakAt;
    const upper = new Slope(S.o.clone().addScaledVector(S.t, l).add(up), S.t, S.L - l - h, S.up.clone().sub(up), S.li - l, S.ri - h);
    lay(w, new Slope(S.o, S.t, S.L, up, l, h), { ...r, detail: undefined, cover: "slab", tones: ["#364258", "#45536a", "#596881"] });
    lay(w, upper, { ...r, detail: undefined });
    w.beam(upper.at(0, 0, 0.046), upper.at(upper.L, 0, 0.046), 0.16, 0.09, r.tones[r.tones.length - 1], v(0, 1, 0));
    return;
  }
  const tones = r.tones.map(C);
  // Boarding under the tiles, or daylight shows between them.
  if (r.cover !== "thatch" && r.cover !== "turf") { const k = new Chips(), c = tones[0].clone().multiplyScalar(0.42), n = 5, m = 6; for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const p = (a: number, b: number) => { const q = b / n, l = S.left(q), e = S.right(q); return S.at(l + (e - l) * (a / m), q, -0.005); }; k.face([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], c, [1, 1, 1, 1], 0.05); } k.to(w); }
  if (r.cover === "slab") slabs(w, S, tones, { wide: 0.32 + 0.07 * w.r(463), deep: 0.32, thick: 0.03, rag: 0.018, gloss: 0.42 });
  else if (r.cover === "shingle") {
    const weighted = r.detail === "weighted" && S.long > 0.95;
    slabs(w, S, tones, { wide: weighted ? 0.32 : 0.245, deep: weighted ? 0.62 : 0.34 + 0.08 * w.r(410), thick: 0.032, rag: 0.048, gloss: 0.12, timber: true });
    if (weighted) weights(w, S);
  } else if (r.cover === "barrel") barrels(w, S, tones, r.detail === "roman"
    ? { gap: 0.44, r: 0.079, step: 0.53, gloss: 0.24, roman: true }
    : { gap: 0.295 + 0.033 * w.r(12), r: 0.099, step: 0.43 + 0.075 * w.r(13), gloss: 0.3 });
  else if (r.cover === "east") barrels(w, S, tones, { gap: 0.27, r: 0.066, step: 0.5, ends: true, gloss: 0.42 });
  else if (r.cover === "thatch") thatched(w, S, tones, r.thick ?? 0.3);
  else if (r.cover === "turf") thatched(w, S, tones, r.thick ?? 0.34, "turf", 1);
  else if (r.cover === "palm") leaves(w, S, tones, r.thick ?? 0.2);
  else sheets(w, S, tones, r.cover === "lead" ? 0.55 : 0.2, r.cover === "lead" ? 0.035 : 0.05, r.cover === "lead" ? 0.4 : 0.5);
}
/** Thick fired stop to the ridge with an inset, pressed roundel. */
function ridgeTile(w: Works, p: THREE.Vector3, out: THREE.Vector3, c: THREE.Color, high: THREE.Color) {
  const k = new Chips(), across = v(out.z, 0, -out.x);
  const at = (x: number, y: number, z: number) => p.clone().addScaledVector(across, x).addScaledVector(out, z).add(v(0, y, 0));
  const rim = [[-0.28, 0.05], [0.28, 0.05], [0.27, 0.16], [0.18, 0.33], [0.09, 0.406], [-0.09, 0.406], [-0.18, 0.33], [-0.27, 0.16]];
  for (let i = 0; i < rim.length; i++) {
    const [x, y] = rim[i], [u, h] = rim[(i + 1) % rim.length];
    const a = at(x, y, 0.081), b = at(u, h, 0.081);
    k.face([a, at(x, y, -0.08), at(u, h, -0.08), b], c, [1.09, 0.8, 0.8, 1.09]);
    k.face([a, b, at(0, 0.22, 0.088)], c, [1, 1, 0.46]);
    const dot = (j: number) => at(Math.cos(j * Math.PI / 4) * 0.097, 0.218 + Math.sin(j * Math.PI / 4) * 0.097, 0.091);
    k.face([dot(i), dot(i + 1), at(0, 0.218, 0.133)], high, [0.64, 0.67, i % 2 ? 1.48 : 1.04], 0.44);
  }
  k.face(rim.map(([x, y]) => at(x, y, -0.08)).reverse(), c, rim.map(() => 0.84));
  k.to(w);
}

/** What closes the line where two slopes meet. `bend` is how far that line has sunk or lifted, 0 to 1 along it. */
function ridge(w: Works, a: THREE.Vector3, b: THREE.Vector3, r: RoofStyle, hip = false, bend: (t: number) => number = () => 0) {
  const l = a.distanceTo(b), c = C(r.cover === "lead" ? r.tones[0] : r.ridge ?? r.tones[0]), d = b.clone().sub(a).normalize(), lift = v(0, 1, 0), on = (t: number) => a.clone().lerp(b, t).add(v(0, bend(Math.min(1, Math.max(0, t))), 0));
  if (l < 0.1) return;
  if (r.cover === "thatch" || r.cover === "palm" || r.cover === "turf") {
    if (hip) return;
    // A saddle of fresh straw pegged down with crossed rods, and a bound roll along the top; or turf heaped over.
    const straw = r.cover !== "turf", t = r.thick ?? 0.3, side = v(-d.z, 0, d.x), fall = r.pitch, tones = r.tones.map(C), tone = tones[straw ? 1 % tones.length : 0], n = Math.max(6, Math.round(l / 0.16)), top = t / Math.cos(Math.atan(fall)), prof = straw ? [[-1, -0.02], [-0.98, 0.1], [-0.5, 0.12], [-0.16, 0.12], [0, 0.12], [0.16, 0.12], [0.5, 0.12], [0.98, 0.1], [1, -0.02]] : [[-1, -0.05], [-0.7, 0.05], [-0.35, 0.02], [-0.12, -0.02], [0, -0.03], [0.12, -0.02], [0.35, 0.02], [0.7, 0.05], [1, -0.05]], wide = straw ? 0.52 : 0.5;
    w.sheet(straw ? "thatch" : "turf").net(n, prof.length - 1, (i, j) => { const [x, h] = prof[j], tooth = Math.abs(x) > 0.9 && straw ? Math.abs((((i / n) * l) / 0.34) % 1 - 0.5) * 0.24 : 0, off = x * (wide + tooth), p = on(i / n).addScaledVector(d, (i / n - 0.5) * 0.12).addScaledVector(side, off); p.y += top - Math.abs(off) * fall + h; return { p, uv: [(i / n) * l, off + 1], c: tone.clone().multiplyScalar(j === 0 || j === prof.length - 1 ? 0.5 : straw ? 1.06 : 0.96) }; }, !straw);
    if (!straw) return;
    if (r.cover === "thatch") for (const z of [-1, 1]) for (let i = 0, m = Math.max(2, Math.round(l / 0.5)); i < m; i++) { const q = (f: number, o: number) => { const p = on((i + f) / m).addScaledVector(side, z * o); p.y += top - o * fall + 0.15; return p; }; w.rod(q(0, 0.2), q(1, 0.44), 0.017, "#7a5a36", { sides: 5 }); w.rod(q(0, 0.44), q(1, 0.2), 0.017, "#7a5a36", { sides: 5 }); }
    const crest = (k: number) => on(k).add(v(0, top + 0.12, 0)).addScaledVector(d, (k - 0.5) * 0.3); roll(w, Array.from({ length: 9 }, (_, i) => crest(i / 8)), Math.min(0.2, 0.09 + t * 0.26), tones);
    return;
  }
  if (r.cover === "shingle" && !hip) {
    const n = Math.max(1, Math.round(l / 1.2));
    for (let i = 0; i < n; i++) {
      const p = on(i / n).addScaledVector(lift, 0.068), q = on((i + 1) / n).addScaledVector(lift, 0.068);
      w.beam(p, q, 0.29, 0.098, dim(c, 1.28 + w.r(i, 92) * 0.23), lift);
      for (const end of [0.12, 0.88]) {
        const peg = p.clone().lerp(q, end);
        w.rod(peg, peg.clone().addScaledVector(lift, 0.071), 0.029, dim(c, 0.57), { sides: 6 });
      }
    }
    return;
  }
  if (r.cover === "east") {
    const h = hip ? 0.1 : 0.2; w.beam(a.clone().addScaledVector(lift, h * 0.4), b.clone().addScaledVector(lift, h * 0.4), h * 1.5, hip ? 0.16 : 0.2, c.clone().multiplyScalar(0.82), lift);
    if (!hip) {
      const high = C(r.tones[r.tones.length - 1]);
      w.beam(a.clone().addScaledVector(lift, h * 0.64), b.clone().addScaledVector(lift, h * 0.64), 0.34, 0.042, high, lift);
      for (let i = 1, n = Math.ceil(l / 0.56); i < n; i++) {
        const joint = on(i / n).addScaledVector(lift, h * 1.1);
        w.rod(joint.clone().addScaledVector(d, -0.018), joint.clone().addScaledVector(d, 0.018), 0.095, high, { sides: 10, gloss: 0.45 });
      }
    }
    w.rod(a.clone().addScaledVector(lift, h * 1.1), b.clone().addScaledVector(lift, h * 1.1), 0.085, c, { sides: 10, gloss: 0.4 });
    if (!hip) for (const [p, s] of [[a, -1], [b, 1]] as const) {
      const q = p.clone().addScaledVector(lift, h * 1.3);
      if (r.ornament === "chiwen") {
        const joint = q.clone().addScaledVector(d, s * 0.06).addScaledVector(lift, 0.26);
        w.rod(q, joint, 0.11, c, { end: 0.07 });
        w.rod(joint, q.clone().addScaledVector(d, -s * 0.16).addScaledVector(lift, 0.42), 0.075, c, { end: 0.02 });
      } else if (l > 0.4) ridgeTile(w, p, d.clone().multiplyScalar(s), c, C(r.tones[r.tones.length - 1]));
    }
    return;
  }
  if (r.cover === "lead" || r.cover === "metal") {
    const p = a.clone().addScaledVector(lift, 0.047), q = b.clone().addScaledVector(lift, 0.047);
    w.beam(p, q, hip ? 0.19 : 0.23, 0.096, c, lift, { gloss: 0.42, round: 0 });
    w.rod(p.addScaledVector(lift, 0.049), q.addScaledVector(lift, 0.049), 0.036, dim(c, 1.16), { sides: 6, gloss: 0.48 });
    return;
  }
  const step = r.cover === "barrel" ? 0.36 : 0.44, n = Math.max(1, Math.round(l / step)), fat = r.cover === "barrel" ? 0.125 : 0.1;
  for (let i = 0; i < n; i++) { const p = on(i / n).addScaledVector(lift, 0.07), q = on(Math.min(1, (i + 1.08) / n)).addScaledVector(lift, 0.05); w.rod(p, q, fat * 1.08, c.clone().multiplyScalar(0.86 + hash(i, 2, w.seed) * 0.26), { end: fat * 0.94, sides: 10, gloss: 0.32 }); }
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
  const bow = r.bow ?? 0, brow = (s: number, q: number) => (r.brows ?? []).reduce((a, k) => a + k.rise * Math.exp(-(((s - (hipped ? over : verge) - k.at) / k.wide) ** 2)) * (1 - q) ** 1.5, 0), slope = (i: number) => new Slope(starts[i], side.clone().multiplyScalar(i ? -1 : 1), len, ups[i], hipRun, hipRun, cap, sag, flick, bow || r.brows ? (s, q) => bowed(bow, s / len) * q + (i ? 0 : brow(s, q)) : undefined), tip = bowed(bow, (hipRun * cap) / len), straw = r.cover === "thatch", T = r.thick ?? 0.3;
  for (const i of [0, 1]) w.later(() => lay(w, slope(i), r));
  // Straw rolled and bound up each gable, from a curl at the eave to the ridge.
  if (straw && !hipped) for (const i of [0, 1]) for (const s of [0.02, len - 0.02]) w.later(() => { const S = slope(i), R = Math.min(0.2, 0.08 + T * 0.27); roll(w, [-0.07, 0.02, 0.2, 0.4, 0.6, 0.8, 0.98].map((q) => S.at(s, q, T * 0.62 + (q < 0 ? 0.05 : 0))), R, r.tones.map(C), { ends: [true, false], bind: 0.6 }); });
  const e0 = front ? v(xm, top, b.z1 + verge) : v(b.x0 - (hipped ? over : verge) + hipRun * cap, top, zm), e1 = front ? v(xm, top, b.z0 - verge) : v(b.x1 + (hipped ? over : verge) - hipRun * cap, top, zm);
  if (hipped) {
    if (straw && cap === 1) for (const [p, t] of [[e0, 0], [e1, 1]] as const) w.later(() => hood(w, p.clone().add(v(t ? 0.12 : -0.12, tip + T / Math.cos(Math.atan(r.pitch)), 0)), r.pitch, r.tones.map(C)));
    const ends: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [[v(b.x1 + over, eave, b.z1 + over), v(0, 0, -1), v(-hipRun, top - eave, 0)], [v(b.x0 - over, eave, b.z0 - over), v(0, 0, 1), v(hipRun, top - eave, 0)]];
    // The short sides of a half-hip meet the long side part way up its curve.
    // Match that elevation rather than putting a full-height gable under the falling tiles.
    const long = slope(0);
    const seam = (q: number) => long.at(hipRun * q, q).y;
    for (const [o, t, up] of ends) w.later(() => {
      const bend = (s: number, q: number) => {
        const e = Math.abs(s / run - 1), curved = flick * (1 - q) ** 2.6 * (0.16 + 0.84 * e ** 3.2);
        const corner = flick * (1 - q) ** 2.6 * (0.16 + 0.84 * (1 - cap * q) ** 3.2);
        return seam(q * cap) - eave - up.y * q * cap + curved - corner;
      };
      const shape = cap < 1 || flick ? bend : bow ? (_s: number, q: number) => tip * q : undefined;
      lay(w, new Slope(o, t, D + over * 2, up.clone().multiplyScalar(cap), run * cap, run * cap, 1, cap < 1 || flick ? 0 : sag, 0, shape), r);
    });
    for (const [cx, cz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const foot = v(cx > 0 ? b.x1 + over : b.x0 - over, eave + flick, cz > 0 ? b.z1 + over : b.z0 - over);
      const head = v(foot.x - cx * hipRun * cap, eave + (top - eave) * cap - (cap < 1 ? sag * 0.9 : 0), foot.z - cz * run * cap);
      if (straw) {
        const out = v(cx, 0, cz).normalize();
        w.later(() => roll(w, [-0.03, 0.15, 0.35, 0.55, 0.75, 0.97].map((t) => foot.clone().lerp(head, t).add(v(0, tip * t + T * 0.92 + (t < 0 ? -0.05 : 0), 0)).addScaledVector(out, T * 0.4)), Math.min(0.17, 0.07 + T * 0.22), r.tones.map(C), { ends: [true, false], bind: 0.7 }));
        continue;
      }
      let last = foot;
      const cuts = r.detail === "mansard" ? [breakAt, 1] : flick || sag || bow ? [0.2, 0.4, 0.6, 0.8, 1] : [1];
      for (const t of cuts) {
        const p = foot.clone().lerp(head, t);
        p.y = t === breakAt ? eave + (top - eave) * t * lowerPitch : seam(t * cap);
        ridge(w, last, p, r, true);
        last = p;
      }
    }
    if (cap < 1) for (const s of [-1, 1]) { const x = (s > 0 ? e1.x : e0.x) - s * 0.12, y = seam(cap), z = run * (1 - cap); const f = new Face(v(x, 0, zm + s * z), v(x, 0, zm - s * z), y - 0.1, y); walling(w, f, "plaster", wall?.tone ?? "#efe6d2", { head: (u) => y + (top - y) * (1 - Math.abs((2 * u) / f.long - 1)), foot: false, eave: false }); for (const k of [-1, 1]) w.beam(v(x + s * 0.1, y, zm + k * (z + 0.05)), v(x + s * 0.1, top + 0.04, zm), 0.09, 0.14, wood); }
  } else {
    // Boards or a stone lip up the gable ends.
    const c = r.barge ?? (r.cover === "lead" ? r.tones[r.tones.length - 1] : wood);
    for (const p of [e0, e1]) for (const k of [-1, 1]) {
      const soft = straw || r.cover === "palm" || r.cover === "turf", at = (q: number) => { const o = (1 - q) * run * k, m = front ? v(xm + o, 0, p.z) : v(p.x, 0, zm + o); m.y = eave + (top - eave) * q - sag * Math.sin(Math.PI * q) + flick * (1 - q) ** 2.6 + bowed(bow, 0) * q - (soft ? 0.04 : -0.01); return m; };
      for (let i = 0; i < (sag ? 4 : 1); i++) { const n = sag ? 4 : 1; w.beam(at(i / n), at((i + 1) / n), 0.075, soft ? 0.12 : 0.17, c, v(0, 1, 0)); }
      if (r.ornament === "horns") w.beam(at(0.94), at(1).add(front ? v(-k * 0.42, 0.62, 0) : v(0, 0.62, -k * 0.42)), 0.07, 0.1, c, v(0, 1, 0));
    }
  }
  ridge(w, e0, e1, r, false, (t) => bowed(bow, (hipRun * cap + t * (len - hipRun * cap * 2)) / len));
  if (r.ornament === "finial" || r.ornament === "cross") for (const p of [e0, e1]) { w.rod(p.clone().add(v(0, 0.05, 0)), p.clone().add(v(0, 0.55, 0)), 0.035, r.ridge ?? "#c9a24a", { gloss: 0.6 }); if (r.ornament === "cross") w.rod(p.clone().add(v(-0.13, 0.4, 0)), p.clone().add(v(0.13, 0.4, 0)), 0.03, r.ridge ?? "#c9a24a", { gloss: 0.6 }); else w.add(part(ball(9, 7), r.ridge ?? "#c9a24a", [p.x, p.y + 0.36, p.z], [0, 0, 0], 0.08, 0.6)); }
  // Under the eaves: shade, and the ends of the rafters.
  const under = new Chips(), dark = dim(wood, 0.36), drop = r.cover === "thatch" ? 0.02 : 0.05;
  for (const i of [0, 1]) {
    const S = slope(i), q = Math.min(1, (over + 0.06) / run), n = flick || r.brows ? Math.max(6, Math.round(len / 0.55)) : 1;
    const at = (u: number, j: number) => S.at(S.left(j) + (S.right(j) - S.left(j)) * u, j).add(v(0, -drop, 0));
    for (let j = 0; j < n; j++) {
      const u = j / n, e = (j + 1) / n, A = at(u, 0), B = at(e, 0);
      under.face([at(u, q), at(e, q), B, A], dark, [0.6, 0.6, 1, 1], 0.05);
      if (!straw && r.cover !== "palm" && r.cover !== "turf") {
        const c = C(r.cover === "lead" || r.cover === "metal" ? r.tones[0] : wood);
        under.face([A, B, B.clone().add(v(0, 0.08, 0)), A.clone().add(v(0, 0.08, 0))], c, [0.67, 0.67, 1, 1]);
      }
    }
    if (r.rafters) for (let k = 0, count = Math.max(2, Math.round(len / 0.5)); k <= count; k++) {
      const u = (0.1 + (k / count) * (len - 0.2)) / len;
      const f = at(u, 0.045 / run).add(v(0, -0.055, 0)), g = at(u, q).add(v(0, -0.055, 0));
      w.beam(f, g, 0.088, 0.096, wood, v(0, 1, 0), { round: 0 });
    }
  }
  under.to(w);
  return top + 0.2;
}
/** A round roof: a cone, a dome or anything between, by its outline from the eave (0) to the top (1). */
export function dome(w: Works, x: number, y: number, z: number, R: number, H: number, o: { finish: Finish; tones: string[]; line: (t: number) => number; flat?: number; rows?: number; courses?: number; lip?: number }) {
  const s = w.sheet(o.finish), tones = o.tones.map(C), courses = o.courses ?? 0, rows = courses ? 4 * courses : o.rows ?? 14, cols = courses ? 60 : 34, lip = o.lip ?? 0;
  const fringe = new Chips();
  s.net(cols, rows + (lip ? 2 : 0), (i, j) => {
    const a = -(i / cols) * Math.PI * 2, k = lip ? Math.max(0, j - 2) : j, under = lip && j < 2, u = Math.cos(a), v0 = Math.sin(a);
    const course = Math.floor(k / 4), edge = k % 4, stalks = o.finish === "thatch";
    const width = stalks ? 3 : 6, id = ((i + course * Math.ceil(width / 2)) % cols) / width;
    const bundle = hash(Math.floor(id), course, w.seed), side = Math.abs(id % 1 - 0.5) * 2;
    const wave = courses ? (noise(u * 2.3 + w.seed, v0 * 2.3, course) - 0.5) * 0.28 + (bundle - 0.5) * 0.14 : 0;
    // The lower edge of each layer overhangs the dark seam on the layer underneath.
    const t = !courses || k === rows ? k / rows : Math.max(0, (course + [0, -0.025, 0.28, 0.74][edge] + wave * (course ? 1 : edge > 1 ? 0.5 : 0)) / courses);
    const swell = courses && k !== rows ? [0, 0.11, 0.079, 0.024][edge] * (stalks ? 1 : 0.55) * (1.06 + bundle * 0.38 - side * side * 0.38) : 0;
    const lump = /^(thatch|mud|cloth)$/.test(o.finish) ? (noise(u * 3 + w.seed, v0 * 3 + t * 5, 8) - 0.5) * 0.05 * R : 0;
    const r = R * o.line(t) + lump * (1 - t) + swell - (under && !j ? lip * 0.9 : 0), h = y + H * t - (under ? (j ? lip * 0.7 : lip * 0.75) : 0);
    const fresh = noise(u * 2 + w.seed, v0 * 2 + t * 4, 5);
    const step = courses && k !== rows ? [0.49, 1.17, 1, 0.82][edge] * (0.94 + bundle * 0.21 - side * side * 0.15) : 1;
    const c = tones[0].clone().lerp(tones[1 % tones.length], fresh).lerp(tones[2 % tones.length], Math.max(0, fresh - 0.6) + (courses && k !== rows ? 0.32 * bundle : 0)).multiplyScalar(under ? (j ? 0.62 : 0.36) : step);
    const flat = o.flat ?? 1;
    if (courses && stalks && edge === 1 && !under && (course || lip) && bundle > 0.38 && i < cols) {
      const reach = 0.035 + hash(i, course, w.seed) * 0.088, spread = 0.023 + bundle * 0.013;
      const at = (out: number, across: number, fall: number) => v(x + u * (r + out) - v0 * across, h - fall, z + (v0 * (r + out) + u * across) * flat);
      fringe.face([at(reach * 0.37, (bundle - 0.5) * reach, reach), at(-0.018, -spread, -0.02), at(-0.018, spread, -0.02)], c, [0.96, 0.78, 0.64], 0.06);
    }
    return { p: v(x + u * r, h, z + v0 * r * flat), uv: [(i / cols) * Math.PI * 2 * R * 0.72, t * Math.hypot(R, H)], c };
  });
  fringe.to(w);
}
export { ring };
