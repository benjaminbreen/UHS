import * as THREE from "three";
import { dyes, parseCloth } from "../../content/characters/wardrobe/cloth";
import { garmentIconFor, itemIconFor } from "../garment-icons";
import { itemColors } from "../item-art";
import { ball, block, part, turned } from "./clay";
import { blend, dyed, FRAYLESS, lit, sheet, strand, STUFFS, type Weave } from "./cloth";
import { Maker, type P3, type Tint } from "./maker";
import { seedOf } from "./pixels";
import { finish, modelGroup, thing, type Model } from "./things";
import type { Person } from "./people";
import type { Pixels } from "./pixels";
import { makeDrum, makeFlute, makeLute } from "./tools";
import { bloom } from "./flora";
import { paddle } from "./leaves";

/**
 * How a thing is borne. All but `tool` stay level however the arm swings: upright through the `fist`, on the open
 * `palm`, slung from the hand (`hang`), in both `arms`, or across the `yoke` of the shoulders. A `tool` points away from it.
 */
export type Bearing = "fist" | "palm" | "hang" | "tool" | "arms" | "head" | "back" | "yoke";
type Hue = THREE.Color;
type Make = (m: Maker, a: Hue, b: Hue, id: string) => void;
const PI = Math.PI, METAL = 0.95, HIDE = FRAYLESS.hide, C = (c: Tint) => new THREE.Color(c);
const WOOD = C("#8d6038"), DARK = C("#5c3b24"), IRON = C("#5b5d63"), STEEL = C("#a4a9b0"), BRASS = C("#b48c3e"), LEATHER = C("#6b4329"), CORD = C("#b89c6c"), LINEN = C("#d6c9ab"), LEAF = C("#58793a"), HUSK = C("#c3a561");

// Pieces most of them share. Handles run up +y from the grip; flat blades lie in the y-z plane.
/** Something flat through a line of places: how high, how far forward, how wide. */
const flat = (m: Maker, line: [number, number, number][], thick: number, c: Hue, gloss = METAL) => void m.out.push(strand((line.length - 1) * 4, 8, (t, l) => {
  const q = t * (line.length - 1), i = Math.min(line.length - 2, Math.floor(q)), k = q - i, [a, b] = [line[i], line[i + 1]];
  l.p.set(0, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); l.o.set(1, 0, 0); l.w = Math.max(0.001, a[2] + (b[2] - a[2]) * k); l.h = thick;
}, c, { gloss }));
const bent = (m: Maker, pts: P3[], r: number, c: Hue, gloss = 0.3, tip = 1, weave?: Weave) => { const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), side = new THREE.Vector3(0.31, 0.2, 0.93).normalize(); m.out.push(strand(pts.length * 5, 7, (t, l) => { curve.getPoint(t, l.p); l.o.copy(side); l.w = l.h = r * (1 + (tip - 1) * t); }, c, { gloss, weave })); };
/** A leaf from a point, leaning `tilt` out toward `az`. */
const leaf = (m: Maker, at: P3, long: number, wide: number, c: Hue, az: number, tilt: number) => {
  const g = paddle(long, wide * 2, 0.25, lit(c, 0.58), lit(c, 1.1), 0.54, 0.23);
  m.out.push(g.rotateX(tilt - 0.16).rotateY(az).translate(...at));
};
const tie = (m: Maker, y: number, r: number, c: Hue = CORD) => { m.ring(r, 0.22, c, [0, y, 0], [PI / 2, 0, 0], 0.2).ring(r, 0.22, lit(c, 0.86), [0, y - 0.014, 0], [PI / 2, 0, 0], 0.2); };
const haft = (m: Maker, low: number, high: number, r = 0.017, c: Hue = WOOD) => { m.rod([0, low, 0], [0, high, 0], r, c, 0.32, 0.92); };
/** Cord or hide bound round a grip. */
const bound = (m: Maker, low: number, high: number, r: number, c: Hue = LEATHER) => { const n = Math.max(3, Math.round((high - low) / 0.017)); for (let i = 0; i < n; i++) m.ring(r, 0.42, lit(c, i % 2 ? 0.88 : 1.06), [0, low + ((i + 0.5) / n) * (high - low), 0], [PI / 2 + 0.12, 0, 0], HIDE); };
const pouch = (m: Maker, r: number, c: Hue, fill: Hue, grain = 0) => {
  m.out.push(sheet(26, 9, (u, v, out) => { const az = u * PI * 2 - PI, y = v < 0.8 ? 1 - v * 1.25 : 0, wide = v < 0.12 ? 0.8 + v * 0.8 : 0.9 + 0.14 * Math.sin(v * PI), fold = 1 + 0.04 * Math.sin(az * 7) * (1 - v); out.set(Math.sin(az) * r * wide * fold * (v > 0.8 ? (1 - v) * 5 : 1), y * r * 1.25, Math.cos(az) * r * wide * fold * (v > 0.8 ? (1 - v) * 5 : 1)); }, (_u, v) => lit(c, 1.04 - 0.24 * v), { gloss: 0.1, closed: true, weave: { kind: "none", u: 1, v: 1, ink: c } }));
  m.ring(r * 0.82, 0.13, lit(c, 0.94), [0, r * 1.25, 0], [PI / 2, 0, 0], 0.1).ball([r * 0.8, r * 0.34, r * 0.8], fill, [0, r * 1.16, 0], 0.12);
  if (grain) for (let i = 0; i < 26; i++) { const az = i * 2.4, k = Math.sqrt((i + 0.5) / 26) * 0.72; m.ball([grain, grain * 0.8, grain * 1.2], lit(fill, 0.85 + m.r(i) * 0.4), [Math.cos(az) * k * r, r * (1.18 + 0.32 * Math.sqrt(1 - k * k)), Math.sin(az) * k * r], 0.3, [0, az, 0]); }
};
const bowl = (m: Maker, r: number, c: Hue, gloss = 0.35, band?: Hue) => { m.lathe([[0, 0], [0.42, 0], [0.4, 0.07], [0.78, 0.26], [1, 0.58], [0.93, 0.58], [0.7, 0.3], [0, 0.2]], lit(c, 0.88), [0, 0, 0], r, gloss, lit(c, 1.08), 24); if (band) for (const [y, k] of [[0.46, 0.93], [0.52, 0.975]]) m.ring(r * k, 0.022, band, [0, r * y, 0], [PI / 2, 0, 0], gloss); };
const liquid = (m: Maker, r: number, y: number, c: Tint) => { m.drum(r, 0.004, c, [0, y, 0], { gloss: 0.8 }); };
const lump = (m: Maker, r: number, c: Hue, at: P3, k: number, flecks?: Hue) => {
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 0.82 + 0.3 * Math.abs(Math.sin(x * 5.1 + k * 2) * Math.cos(y * 4.3 + k) * Math.sin(z * 4.7 + k * 3)); p.setXYZ(i, x * q, Math.max(-0.62, y * q), z * q); } g.computeVertexNormals();
  m.out.push(part(g, lit(c, 0.82), at, [0, k * 1.7, 0], [r, r * 0.84, r * 0.94], 0.22, lit(c, 1.12)));
  if (flecks) for (let i = 0; i < 9; i++) { const az = i * 2.4 + k, el = m.r(i + k * 9) * 1.3 - 0.1; m.ball(r * (0.11 + m.r(i + 30) * 0.09), flecks, [at[0] + Math.cos(az) * Math.cos(el) * r * 0.86, at[1] + Math.sin(el) * r * 0.74, at[2] + Math.sin(az) * Math.cos(el) * r * 0.82], METAL); }
};
/** Stalks tied in a bundle, lying across the arms. */
const sheaf = (m: Maker, n: number, long: number, r: number, c: Hue, o: { fat?: number; tips?: Hue; ends?: Hue; rough?: number } = {}) => {
  for (let i = 0; i < n; i++) { const az = i * 2.4, k = Math.sqrt((i + 0.4) / n) * r, dy = Math.sin(az) * k, dz = Math.cos(az) * k, off = (m.r(i) - 0.5) * long * 0.12, s = (o.fat ?? 0.012) * (0.85 + m.r(i + 50) * 0.35), hue = lit(c, 0.8 + m.r(i + 20) * 0.36);
    m.rod([-long / 2 + off, r + dy * 0.9, dz], [long / 2 + off, r + dy * (1 + (o.rough ?? 0.3)), dz * (1 + (o.rough ?? 0.3))], s, hue, 0.25, 0.8);
    if (o.ends) for (const q of [-1, 1]) m.drum(s * 0.86, 0.005, o.ends, [q * (long / 2 + 0.002) + off, r + dy * (q > 0 ? 1 + (o.rough ?? 0.3) : 0.9), dz * (q > 0 ? 1 + (o.rough ?? 0.3) : 1)], { rot: [0, 0, PI / 2], gloss: 0.2 });
    if (o.tips) m.ball([0.045, 0.014, 0.014], o.tips, [long / 2 + off + 0.03, r + dy * 1.4, dz * 1.4], 0.2); }
  for (const x of [-0.26, 0.26]) m.ring(r * 1.12, 0.13, CORD, [x * long, r, 0], [0, PI / 2, 0], 0.2);
};
const hoops = (m: Maker, r: number, ys: number[], taper: (y: number) => number, c: Hue = IRON) => { for (const y of ys) m.ring(r * taper(y), 0.05, c, [0, y, 0], [PI / 2, 0, 0], METAL); };
const staved = (m: Maker, r: number, h: number, c: Hue, y: number) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; m.out.push(part(block(r * 0.5, h, 0.018, 0.2), lit(c, 0.86 + m.r(i) * 0.24), [Math.sin(a) * r * 0.94, y + h / 2, Math.cos(a) * r * 0.94], [0.1, a, 0], 1, 0.28)); } m.drum(r * 0.9, 0.012, lit(c, 0.7), [0, y + 0.01, 0]); };
const handled = (m: Maker, r: number, y: number, c: Hue, fat = 0.05) => { m.out.push(part(new THREE.TorusGeometry(1, fat, 7, 18, PI), c, [0, y, 0], [0, PI / 2, 0], [r, -y, r], 0.3)); };
const pail = (m: Maker, c: Hue, y = -0.34, x = 0) => { const n = m.out.length; staved(m, 0.1, 0.17, c, y); hoops(m, 0.1, [y + 0.035, y + 0.13], () => 1.03); m.drum(0.082, 0.006, "#58717a", [0, y + 0.145, 0], { gloss: 0.6 }); handled(m, 0.1, y + 0.17, IRON, 0.045); if (x) for (const g of m.out.slice(n)) g.translate(x, 0, 0); };
const wicker = (m: Maker, r: number, h: number, c: Hue, y: number) => {
  m.basket(r, h, c, [0, y, 0]);
  // Reed bindings and a band of dyed plait running over the stakes.
  m.out.push(sheet(32, 4, (u, v, p) => {
    const a = u * PI * 2, height = 0.62 - v * 0.22, w = r * (1.01 - 0.25 * (1 - height) ** 1.5);
    p.set(Math.sin(a) * w, y + h * height, Math.cos(a) * w);
  }, blend(c, "#983d20", 0.68), { closed: true, gloss: 0.14, weave: { kind: "diamond", u: 14, v: 1, ink: blend(c, LINEN, 0.74) } }));
  m.ring(r * 0.74, 0.05, lit(c, 0.68), [0, y + 0.006, 0]);
  m.drum(r * 0.72, 0.012, lit(c, 0.74), [0, y, 0]);
};
function packBasket(m: Maker, goods: string, fill: string, r: number, y: number) {
  const icon = itemIconFor(goods) ?? goods, pair = itemColors[icon];
  if (!pair) return;
  const a = tone(pair[0]), b = tone(pair[1]), full = fill !== "1";
  if (/bread/.test(icon)) {
    for (let i = 0; i < (full ? 3 : 1); i++) {
      const start = m.out.length;
      m.loaf([0, 0, 0], r * (i === 2 ? 3.8 : 4.25), a, b, i === 2);
      for (const g of m.out.slice(start)) g.rotateZ((i - 1) * 0.27).rotateY(1.34).translate((i === 2 || !full ? 0 : i ? 0.38 : -0.38) * r, y + (i === 2 ? 0.13 : -0.17) * r, 0);
    }
  } else if (/greens|spinach|lettuce|herbs/.test(icon)) {
    for (let i = 0; i < (full ? 17 : 8); i++) leaf(m, [0, y - r * 0.23, 0], r * (0.72 + m.r(i) * 0.38), r * 0.21, blend(a, b, m.r(i)), i * 2.4, 0.4 + m.r(i + 43) * 0.95);
  } else {
    const small = /berries|nuts|seeds|grain/.test(icon), count = (small ? 18 : 6) * (full ? 2 : 1);
    for (let i = 0; i < count; i++) {
      const az = i * 2.4, k = Math.sqrt((i + 0.4) / count), size = r * (small ? 0.154 : 0.276);
      const x = Math.cos(az) * k * r * 0.71, z = Math.sin(az) * k * r * 0.71, h = y + r * ((full ? 0.33 : 0.16) * (1 - k * k) - 0.08);
      m.out.push(part(ball(9, 6), lit(a, 0.5 + m.r(i) * 0.23), [x, h, z], [0, az, 0.12], [size, size * 0.92, size], 0.35, lit(a, 1.18)));
      if (i % 3 === 0) leaf(m, [x, h + size * 0.78, z], r * 0.33, r * 0.085, blend(LEAF, b, 0.33), az, 1.06);
    }
  }
}
const fletched = (m: Maker, x: number, z: number, low: number, high: number, head: Hue) => { m.rod([x, low, z], [x, high, z], 0.0065, WOOD, 0.3).cone(0.015, 0.045, head, [x, high, z], { sides: 4, gloss: METAL }); for (const a of [0, 2.1, 4.2]) m.box(0.003, 0.075, 0.022, LINEN, [x + Math.sin(a) * 0.013, low + 0.05, z + Math.cos(a) * 0.013], { rot: [0, a, 0] }); };
const page = (m: Maker, w: number, h: number, t: number, c: Hue, at: P3, clasp?: Hue) => { m.box(w, h, t, lit(c, 0.9), at, { gloss: HIDE, round: 0.12, top: c }).box(w * 0.94, h * 0.93, t * 0.7, "#e3d8bd", [at[0] + w * 0.045, at[1], at[2]], { round: 0.05, gloss: 0.1 }); for (const y of [-0.3, 0, 0.3]) m.box(0.014, 0.012, t * 1.12, lit(c, 0.7), [at[0] - w / 2, at[1] + y * h, at[2]], { gloss: HIDE }); if (clasp) m.box(0.016, 0.03, t * 1.1, clasp, [at[0] + w / 2, at[1], at[2]], { gloss: METAL }); };
const slab = (m: Maker, w: number, h: number, t: number, c: Hue, face: Tint, y = 0) => { m.box(w, h, t, c, [0, y + h / 2, 0], { round: 0.25, gloss: 0.55 }).box(w * 0.8, h * 0.42, 0.004, face, [0, y + h * 0.7, t / 2], { gloss: 0.8 }); };
const flap = (m: Maker, w: number, h: number, d: number, c: Hue, y: number) => { m.box(w, h, d, c, [0, y + h / 2, 0], { gloss: HIDE, round: 0.3 }).box(w * 1.02, h * 0.55, d * 0.4, lit(c, 0.84), [0, y + h * 0.7, d * 0.36], { gloss: HIDE, round: 0.3 }).box(0.03, 0.036, 0.016, BRASS, [0, y + h * 0.44, d * 0.57], { gloss: METAL }); };
const balloon = (m: Maker, c: Tint, at: P3) => { m.ball([0.12, 0.145, 0.12], c, at, 0.75).cone(0.02, 0.025, c, [at[0], at[1] - 0.165, at[2]]).rod([0, 0, 0], [at[0], at[1] - 0.15, at[2]], 0.003, LINEN, 0.1); };
const canopy = (m: Maker, a: Hue, b: Hue, ribs: number, dip: number) => {
  haft(m, -0.12, 0.72, 0.013, dip < 0.12 ? C("#b08d57") : IRON);
  const from = m.out.length - 1;
  m.out.push(sheet(ribs * 4, 6, (u, v, out) => { const az = u * PI * 2 - PI, sag = 1 - 0.07 * v * (0.5 - 0.5 * Math.cos(az * ribs)), r = 0.46 * v * sag; out.set(Math.sin(az) * r, 0.72 - dip * v ** 1.7 - 0.015 * v * (1 - sag) * 9, Math.cos(az) * r); }, (u, v) => lit(v > 0.86 ? b : a, 0.9 + 0.16 * Math.cos((u * 2 - 1) * PI * ribs)), { gloss: 0.32, closed: true }));
  for (let i = 0; i < ribs; i++) { const az = (i / ribs) * PI * 2; m.rod([0, 0.71, 0], [Math.sin(az) * 0.45, 0.715 - dip, Math.cos(az) * 0.45], 0.005, dip < 0.12 ? C("#8a6a3c") : IRON, 0.3); } m.cone(0.018, 0.05, DARK, [0, 0.72, 0]);
  // Leans in from the hand, to come over the head and clear of the face.
  for (const g of m.out.slice(from)) g.scale(1.12, 1.3, 1.12).rotateX(-0.3).rotateZ(-0.27);
};
/** Cloth folded over and over, its edge showing. */
const folded = (m: Maker, a: Hue, b: Hue, n = 3) => { for (let i = 0; i < n; i++) { const y = 0.026 + i * 0.047, w = 0.27 - i * 0.012, d = 0.19 - i * 0.008; m.out.push(sheet(26, 3, (u, v, out) => { const az = u * PI * 2 - PI, q = (k: number) => Math.sign(k) * Math.abs(k) ** 0.5; const k = v === 0 || v === 1 ? 0.9 : 1.02; out.set((q(Math.sin(az)) * w * k) / 2 + (m.r(i) - 0.5) * 0.012, y + (0.5 - v) * 0.046, (q(Math.cos(az)) * d * k) / 2); }, lit(a, 1 - (n - 1 - i) * 0.05), { gloss: 0.1, closed: true, weave: { kind: "none", u: 1, v: 1, ink: a } })); m.box(w * 0.88, 0.006, d * 0.88, lit(a, 1.04), [0, y + 0.022, 0], { gloss: 0.1 }); } m.box(0.034, 0.05 * n, 0.2, b, [0.05, 0.024 * n, 0], { gloss: 0.1, round: 0.1 }); };
const shoe = (m: Maker, x: number, c: Hue) => { m.ball([0.036, 0.03, 0.085], c, [x, 0.03, 0.01], HIDE).ball([0.034, 0.042, 0.04], c, [x, 0.04, -0.038], HIDE).ball([0.024, 0.012, 0.028], DARK, [x, 0.077, -0.038], 0.1).box(0.07, 0.012, 0.17, DARK, [x, 0.006, 0], { gloss: HIDE }); };
const fish = (m: Maker, a: Hue, b: Hue, top = -0.05, s = 1) => {
  m.out.push(strand(12, 9, (t, l) => { l.p.set(0, top - t * 0.3 * s, 0.012 * Math.sin(t * 4)); l.o.set(1, 0, 0); const k = Math.sin(Math.min(1, t * 1.12 + 0.05) * PI) ** 0.7; l.w = 0.01 + 0.05 * s * k; l.h = 0.007 + 0.027 * s * k; }, (_t, u) => blend(a, "#e8e2cf", Math.max(0, -0.2 - u) * 0.6), { gloss: 0.72 }));
  for (const q of [-1, 1]) flat(m, [[top - 0.29 * s, 0.004 * q, 0.012], [top - 0.375 * s, 0.042 * q * s, 0.026 * s]], 0.005, b, 0.5); flat(m, [[top - 0.1 * s, 0.045 * s, 0.008], [top - 0.17 * s, 0.062 * s, 0.018 * s], [top - 0.22 * s, 0.04 * s, 0.006]], 0.005, b, 0.5);
  for (const q of [-1, 1]) m.ball(0.008 * s, "#1c1712", [q * 0.021 * s, top - 0.045 * s, 0.01], 0.7); m.rod([0, 0.02, 0], [0, top - 0.01, 0], 0.004, CORD, 0.1);
};
const greens: Make = (m, a, b) => { for (let i = 0; i < 13; i++) leaf(m, [0, 0, 0], 0.17 + m.r(i) * 0.09, 0.034 + m.r(i + 9) * 0.014, blend(a, i % 3 ? LEAF : b, 0.22), i * 2.4, 0.12 + 0.55 * Math.sqrt(i / 13)); for (let i = 0; i < 6; i++) m.rod([0, 0.02, 0], [Math.cos(i * 1.05) * 0.03, -0.11, Math.sin(i * 1.05) * 0.03], 0.007, blend(a, "#cdd6a0", 0.5)); tie(m, 0, 0.026); };
const herbs: Make = (m, a, b) => { for (let i = 0; i < 9; i++) { const az = i * 2.4, tilt = 0.08 + 0.42 * Math.sqrt(i / 9), h = 0.2 + m.r(i) * 0.06, x = Math.sin(tilt) * Math.cos(az), z = Math.sin(tilt) * Math.sin(az); m.rod([x * -0.09, -0.1, z * -0.09], [x * h, Math.cos(tilt) * h, z * h], 0.0045, LEAF); for (let j = 0; j < 5; j++) leaf(m, [x * h * (0.4 + j * 0.13), h * Math.cos(tilt) * (0.4 + j * 0.13), z * h * (0.4 + j * 0.13)], 0.05, 0.013, blend(a, LEAF, 0.25), az + j * 2.6, 0.9); if (i % 2) m.ball(0.012, b, [x * h, Math.cos(tilt) * h + 0.01, z * h], 0.2); } tie(m, 0, 0.02); };
const flowers: Make = (m, a, b, id) => {
  const sun = id === "sunflowers", pods = id === "poppy-pods", n = sun ? 4 : 8;
  for (let i = 0; i < n; i++) {
    const az = i * 2.4, r = Math.sqrt((i + 0.12) / n) * 0.124, h = 0.29 - r * 0.68 + 0.05 * m.r(i);
    const at: P3 = [Math.cos(az) * r, h, Math.sin(az) * r];
    m.rod([-at[0] * 0.34, -0.09, -at[2] * 0.34], at, 0.005, LEAF);
    if (pods) m.ball([0.02, 0.028, 0.02], a, at, 0.21).drum(0.021, 0.006, b, [at[0], h + 0.025, at[2]]);
    else {
      const flower = bloom(new THREE.Vector3(), sun ? 0.062 : 0.038, a, b, sun ? 12 : 7, id === "saffron" ? 0.72 : 0.29);
      for (const g of flower) m.out.push(g.rotateX(0.53).rotateY(PI / 2 - az).translate(...at));
    }
    leaf(m, [at[0] * 0.4, h * 0.4, at[2] * 0.4], 0.104, 0.024, LEAF, PI / 2 - az, 0.82);
  }
  tie(m, 0, 0.022);
};
const roots = (long: number, fat: number): Make => (m, a, b) => { for (let i = 0; i < 3; i++) { const x = (i - 1) * fat * 1.35, z = i === 1 ? fat * 0.7 : 0, tilt = (i - 1) * 0.16, r = fat * (0.9 + m.r(i) * 0.25); m.out.push(part(turned([[0, -long], [r * 0.22, -long * 0.82], [r * 0.7, -long * 0.42], [r, -r * 0.8], [r * 0.72, -0.004], [0, 0]], 14), lit(a, 0.86), [x, -0.02, z], [0, 0, tilt], 1, 0.3, lit(a, 1.1))); for (let j = 0; j < 3; j++) leaf(m, [x * 0.6, -0.02, z * 0.6], 0.15 + m.r(i * 3 + j) * 0.06, 0.017, blend(b, LEAF, 0.6), j * 2.1 + i, 0.24); } tie(m, 0.012, 0.024); };
const pods = (long: number, fat: number): Make => (m, a, b) => { for (let i = 0; i < 9; i++) { const az = i * 2.4, k = Math.sqrt(i / 9), x = Math.cos(az) * 0.05 * k, z = Math.sin(az) * 0.05 * k, y = -0.03 - (i % 3) * 0.035; bent(m, [[x * 0.3, y, z * 0.3], [x, y - long * 0.5, z], [x * 1.5, y - long, z * 1.5]], fat, lit(a, 0.86 + m.r(i) * 0.3), 0.55, 0.35); m.ball([fat, fat * 0.8, fat], b, [x * 0.3, y, z * 0.3], 0.3); } m.rod([0, 0.05, 0], [0, -0.09, 0], 0.006, CORD, 0.1); };
const fruit = (r: P3, stem = true, gloss = 0.6): Make => (m, a, b) => { ([[-1, 0, 0.35], [1, 0, 0.3], [0.05, 0, -0.75], [0, 1.25, 0]] as P3[]).forEach(([x, y, z], i) => { const at: P3 = [x * r[0] * 0.95, r[1] + y * r[1], z * r[2]]; m.ball(r, lit(a, 0.9 + m.r(i) * 0.2), at, gloss, [m.r(i + 4) * 0.4, i, 0]); if (stem) { for (let j = 0; j < 4; j++) leaf(m, [at[0], at[1] + r[1] * 0.9, at[2]], r[0] * 0.7, r[0] * 0.18, b, j * 1.57, 1.35); m.rod([at[0], at[1] + r[1] * 0.9, at[2]], [at[0], at[1] + r[1] * 1.25, at[2]], 0.005, b); } }); };
const gourd = (r: number, h: number): Make => (m, a, b) => { for (let i = 0; i < 9; i++) { const az = (i / 9) * PI * 2; m.ball([r * 0.5, h, r * 0.5], lit(a, i % 2 ? 0.92 : 1.04), [Math.cos(az) * r * 0.56, h, Math.sin(az) * r * 0.56], 0.45); } bent(m, [[0, h * 1.85, 0], [0.01, h * 2.15, 0], [0.04, h * 2.3, 0.01]], 0.013, b, 0.2, 0.7); };
const head: Make = (m, a, b) => { m.ball([0.085, 0.08, 0.085], blend(a, "#dfe6b8", 0.35), [0, 0.085, 0], 0.3); for (let i = 0; i < 9; i++) { const az = i * 2.4, out = i < 4 ? 0.35 : 0.75; leaf(m, [Math.sin(az) * 0.035, 0.012, Math.cos(az) * 0.035], 0.15 - out * 0.02, 0.062, i % 4 ? a : b, az, out); } };
const bulbs: Make = (m, a, b) => { for (let i = 0; i < 5; i++) { const az = i * 2.5, x = Math.cos(az) * 0.045, z = Math.sin(az) * 0.045, y = -0.1 - i * 0.045; m.lathe([[0, -0.036], [0.028, -0.026], [0.04, 0], [0.028, 0.026], [0.008, 0.045], [0.006, 0.08]], lit(a, 0.9), [x, y, z], 1, 0.4, lit(a, 1.12), 12); m.rod([x, y + 0.07, z], [0, y + 0.13, 0], 0.005, b); } bent(m, [[0, 0.02, 0], [0.008, -0.1, 0], [-0.006, -0.2, 0]], 0.011, HUSK, 0.1); };
const vessel = (shape: "jar" | "jug" | "amphora" | "pot" | "bottle", s: number, gloss = 0.4): Make => (m, a, b) => {
  m.jar(s, a, [0, 0, 0], shape, gloss);
  const neck = shape === "amphora" ? 2.58 : shape === "pot" ? 1.15 : 1.71;
  const w = shape === "amphora" ? 0.32 : shape === "pot" ? 0.875 : shape === "jar" ? 0.56 : 0.4;
  m.ring(s * w, 0.072, b, [0, neck * s, 0], undefined, gloss);
  if (shape === "pot") return;
  const [y, r, slope] = shape === "amphora" ? [1.42, 0.74, 0.08] : shape === "jar" ? [1.13, 0.94, -0.12] : [0.91, 0.75, -0.2];
  m.out.push(sheet(32, 3, (u, v, p) => {
    const a = u * PI * 2, h = y - v * 0.29, radius = s * (r + (h - y) * slope + 0.018);
    p.set(Math.sin(a) * radius, h * s, Math.cos(a) * radius);
  }, b, { closed: true, gloss, weave: { kind: shape === "amphora" ? "meander" : "chevron", u: 10, v: 1, ink: blend(a, LINEN, 0.64) } }));
};
const spill = (grain: number): Make => (m, a) => pouch(m, 0.082, LINEN, a, grain);
const spice: Make = (m, a, b) => { bowl(m, 0.1, WOOD, 0.3); m.cone(0.074, 0.06, a, [0, 0.036, 0], { sides: 18, gloss: 0.1, top: blend(a, b, 0.2) }); };
const drink = (c: Tint): Make => (m, a, b) => { m.lathe([[0, 0], [0.62, 0], [0.8, 0.5], [0.86, 1.3], [0.78, 1.3], [0.7, 0.4], [0, 0.3]], a, [0, 0, 0], 0.062, 0.5, lit(a, 1.12), 20); liquid(m, 0.05, 0.07, c); m.ring(0.054, 0.07, b, [0, 0.066, 0], [PI / 2, 0, 0], 0.5); };
const tankard: Make = (m, a, b) => { staved(m, 0.058, 0.13, a, 0); hoops(m, 0.058, [0.025, 0.105], () => 1.06); m.out.push(part(new THREE.TorusGeometry(0.04, 0.0095, 7, 14, PI), a, [0.058, 0.066, 0], [0, 0, -PI / 2], 1, 0.3)); for (let i = 0; i < 7; i++) m.ball(0.02, b, [Math.cos(i * 0.9) * 0.032, 0.132, Math.sin(i * 0.9) * 0.032], 0.15); m.ball(0.026, b, [0, 0.14, 0], 0.15); };
const flask = (glass: boolean): Make => (m, a, b) => { m.lathe([[0, 0], [0.036, 0], [0.043, 0.012], [0.043, 0.1], [0.034, 0.128], [0.015, 0.155], [0.014, 0.2], [0.018, 0.204], [0.018, 0.214], [0, 0.214]], a, [0, -0.17, 0], 1, glass ? 0.82 : 0.5, lit(a, 1.15), 18).drum(0.012, 0.024, "#a3835a", [0, 0.04, 0], { gloss: 0.1 }); m.lathe([[0.0445, 0], [0.0445, 0.05]], b, [0, -0.135, 0], 1, 0.15, b, 18); };
const skinBag: Make = (m, a, b) => { m.out.push(strand(12, 12, (t, l) => { l.p.set(0, -0.12 - t * 0.24, 0.03 * Math.sin(t * PI)); l.o.set(0, 0, 1); const k = Math.sin((0.12 + t * 0.8) * PI); l.w = 0.02 + 0.075 * k; l.h = 0.016 + 0.048 * k; }, (t) => lit(a, 1.06 - t * 0.24), { gloss: HIDE })); m.drum(0.018, 0.045, b, [0, -0.14, 0]); for (const x of [-1, 1]) bent(m, [[0, 0, 0], [x * 0.05, -0.12, 0], [x * 0.055, -0.22, 0.01]], 0.006, b, HIDE); };
const loaf: Make = (m, a, b) => m.loaf([0, 0, 0], 1, lit(a, 0.94), blend(b, "#ecd9ad", 0.55));
const flats: Make = (m, a, b) => { for (let i = 0; i < 4; i++) m.ball([0.11 - i * 0.004, 0.011, 0.108], lit(a, 0.9 + i * 0.06), [m.r(i) * 0.014, 0.012 + i * 0.019, m.r(i + 5) * 0.014], 0.15); for (let i = 0; i < 8; i++) { const az = i * 2.4, k = Math.sqrt((i + 0.4) / 8) * 0.08; m.ball([0.011, 0.004, 0.009], blend(a, b, 0.75), [Math.cos(az) * k, 0.081, Math.sin(az) * k], 0.1); } };
const joint: Make = (m, a, b) => { m.rod([0, -0.07, 0], [0, 0.16, 0], 0.014, "#e2d8c0", 0.4).ball(0.02, "#e2d8c0", [0.012, -0.075, 0], 0.4).ball(0.02, "#e2d8c0", [-0.012, -0.075, 0], 0.4).ball([0.062, 0.095, 0.056], a, [0, 0.13, 0], 0.55).ball([0.05, 0.022, 0.045], blend(a, b, 0.6), [0, 0.215, 0], 0.4); };
const eggs: Make = (m, a) => { bowl(m, 0.105, HUSK, 0.15); for (let i = 0; i < 5; i++) m.ball([0.029, 0.037, 0.029], lit(a, 0.94 + m.r(i) * 0.1), [Math.cos(i * 1.26) * 0.046 * (i ? 1 : 0), 0.066 + (i ? 0 : 0.016), Math.sin(i * 1.26) * 0.046 * (i ? 1 : 0)], 0.4, [0.3, i, 0.2]); };
const cupped = (r: P3, n: number, gloss = 0.5): Make => (m, a, b) => { bowl(m, 0.09, WOOD, 0.3); for (let i = 0; i < n; i++) { const az = i * 2.4, k = Math.sqrt((i + 0.3) / n); m.ball(r, lit(i % 4 ? a : b, 0.86 + m.r(i) * 0.3), [Math.cos(az) * k * 0.064, 0.048 + 0.03 * (1 - k * k), Math.sin(az) * k * 0.064], gloss, [m.r(i + 9), az, 0]); } };
const stones = (sharp = false): Make => (m, a, b, id) => { if (sharp) for (const [x, y, k] of [[0, 0, 1], [0.055, -0.012, 0.6]]) { const g = new THREE.OctahedronGeometry(1, 0); g.computeVertexNormals(); m.out.push(part(g, a, [x, 0.07 + y, 0], [0.3, 0.7, 0.35], [0.034 * k, 0.085 * k, 0.05 * k], 0.86, blend(a, b, 0.5))); } else { const ore = /ore/.test(id); lump(m, 0.075, a, [0, 0.05, 0], 1, ore ? b : undefined); if (ore || /salt|resin|lime/.test(id)) lump(m, 0.04, blend(a, b, 0.2), [0.075, 0.026, 0.03], 4, ore ? b : undefined); } };
const clods: Make = (m, a, b) => { ([[0, 0.045, 0, 0.062], [0.058, 0.03, 0.03, 0.042], [-0.055, 0.03, 0.02, 0.046], [0.01, 0.09, 0.01, 0.04]] as const).forEach(([x, y, z, r], i) => m.ball([r, r * 0.8, r], lit(i % 2 ? a : blend(a, b, 0.3), 0.92 + m.r(i) * 0.16), [x, y, z], 0.14)); };
const skein = (fat: boolean): Make => (m, a, b) => { for (let i = 0; i < 5; i++) { const w = (i - 2) * 0.017; for (const q of [-1, 1]) bent(m, [[w, 0.06, 0], [w + 0.03 * q, 0, 0.012 * q], [w * 0.5 - 0.02 * q, -0.1, 0.012 * q], [w + 0.034 * q, -0.2, 0], [w, -0.25, 0]], fat ? 0.019 : 0.012, lit(a, 0.88 + m.r(i + q + 2) * 0.24), 0.1, 1, { kind: "rib", u: 1, v: 12, ink: lit(a, 0.72) }); } m.ring(0.045, 0.3, b, [0, 0.0, 0], [PI / 2, 0, 0], 0.15); };
const fleece: Make = (m, a) => { for (let i = 0; i < 16; i++) { const az = i * 2.4, y = 1 - (i + 0.5) / 8, k = Math.sqrt(1 - y * y); const n = m.out.length; m.ball(0.045, lit(a, 0.92 + m.r(i) * 0.14), [Math.cos(az) * k * 0.07, 0.085 + y * 0.052, Math.sin(az) * k * 0.07], 0.05); const g = m.out[n]; g.setAttribute("fab", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(STUFFS.wool), 1)); } };
const bolt: Make = (m, a, b) => { const r = 0.068; m.out.push(sheet(24, 6, (u, v, out) => { const az = u * PI * 2 - PI; out.set((v - 0.5) * 0.46, r + Math.sin(az) * r, Math.cos(az) * r); }, a, { gloss: 0.1, closed: true, weave: { kind: "diamond", u: 9, v: 11, ink: blend(b, a, 0.45) } })); for (const q of [-1, 1]) for (const [k, c] of [[1, lit(a, 0.86)], [0.7, lit(a, 1.05)], [0.42, lit(a, 0.8)], [0.18, DARK]] as [number, Hue][]) m.drum(r * k, 0.004 + (1 - k) * 0.004, c, [q * 0.23, r, 0], { rot: [0, 0, PI / 2], gloss: 0.1 }); m.box(0.4, 0.008, 0.07, lit(a, 0.94), [0, 0.02, 0.06], { rot: [0.9, 0, 0], gloss: 0.1 }); };
const hides: Make = (m, a, b) => { m.drum(0.075, 0.42, a, [0, 0.075, 0], { rot: [0, 0, PI / 2], gloss: HIDE }); for (const q of [-1, 1]) m.drum(0.06, 0.01, blend(b, LINEN, 0.5), [q * 0.21, 0.075, 0], { rot: [0, 0, PI / 2], gloss: 0.1 }); for (const x of [-0.12, 0.12]) m.ring(0.078, 0.1, CORD, [x, 0.075, 0], [0, PI / 2, 0], 0.2); };
const string: Make = (m, a, b) => { for (let i = 0; i < 24; i++) { const u = (i / 23) * PI * 2, big = i > 9 && i < 14; m.ball(big ? 0.018 : 0.012, big ? b : i % 3 ? a : lit(a, 1.25), [Math.sin(u) * 0.052, -0.12 + Math.cos(u) * 0.12, 0], 0.7); } };

const blade = (long: number, wide: number, curve = 0): Make => (m, _a, b) => { flat(m, [[0.055, 0, wide], [long * 0.4, curve * 0.3, wide], [long * 0.82, curve * 0.8, wide * 0.92], [long, curve * 1.1, 0.002]], 0.0085, STEEL); flat(m, [[0.06, 0, wide * 0.24], [long * 0.8, curve * 0.75, wide * 0.18]], 0.0105, lit(STEEL, 0.78)); m.box(0.03, 0.022, 0.13, BRASS, [0, 0.05, 0], { gloss: METAL, round: 0.4 }); bound(m, -0.055, 0.042, 0.0155, blend(b, LEATHER, 0.75)); m.ball(0.023, BRASS, [0, -0.07, 0], METAL); };
const pole = (low: number, high: number, tip: (m: Maker, y: number, a: Hue, b: Hue, id: string) => void): Make => (m, a, b, id) => { haft(m, low, high, 0.0155); tip(m, high, a, b, id); };
const spearhead = (m: Maker, y: number) => { flat(m, [[y - 0.01, 0, 0.012], [y + 0.05, 0, 0.034], [y + 0.17, 0, 0.002]], 0.009, STEEL); bound(m, y - 0.07, y - 0.005, 0.0165, CORD); };
const gun = (long: number, stock: number): Make => (m) => { flat(m, [[-0.02 - stock, -0.075, 0.05], [-0.07, -0.028, 0.03], [0.02, 0, 0.022], [long * 0.62, 0.004, 0.017], [long * 0.8, 0.006, 0.012]], 0.019, blend(WOOD, DARK, 0.45), 0.5); m.rod([0, 0.03, 0.024], [0, long, 0.024], 0.0115, IRON, METAL); for (const y of [0.25, 0.6]) if (long > 0.4) m.ring(0.024, 0.16, BRASS, [0, long * y, 0.008], [PI / 2, 0, 0], METAL); m.box(0.014, 0.07, 0.024, STEEL, [0.02, 0.03, 0.006], { gloss: METAL }).box(0.01, 0.03, 0.036, STEEL, [0.024, 0.008, 0.026], { gloss: METAL, rot: [0.5, 0, 0] }).ring(0.022, 0.13, BRASS, [0, -0.012, -0.045], [0, PI / 2, 0], METAL); };
const lamp = (c: Hue, tall: number): Make => (m) => { const y = -0.09 - tall; m.drum(0.054, 0.018, c, [0, y, 0], { gloss: METAL }).drum(0.052, 0.014, c, [0, y + tall - 0.012, 0], { gloss: METAL }).cone(0.056, 0.045, c, [0, y + tall, 0], { sides: 14, gloss: METAL }); for (let i = 0; i < 4; i++) m.rod([Math.cos(i * 1.571 + 0.78) * 0.045, y, Math.sin(i * 1.571 + 0.78) * 0.045], [Math.cos(i * 1.571 + 0.78) * 0.045, y + tall, Math.sin(i * 1.571 + 0.78) * 0.045], 0.005, c, METAL); m.glow(new THREE.CylinderGeometry(0.034, 0.038, tall * 0.76, 12), [0, y + tall * 0.5, 0]); m.ring(0.036, 0.1, c, [0, -0.034, 0], [0, 0, 0], METAL); };
const oil: Make = (m, a) => { m.lathe([[0, 0], [0.04, 0], [0.068, 0.026], [0.05, 0.046], [0.02, 0.05], [0, 0.046]], a, [0, 0, 0], 1, 0.4, lit(a, 1.12), 20).ball([0.02, 0.015, 0.034], a, [0, 0.034, 0.074], 0.4).ring(0.022, 0.26, a, [0, 0.034, -0.072], [0, PI / 2, 0], 0.4).fire([0, 0.125, 0.1], 0.15); };
const yoke = (goods: (m: Maker, x: number) => void): Make => (m) => { bent(m, [[-0.62, -0.02, 0], [-0.3, 0.025, 0], [0, 0.035, 0], [0.3, 0.025, 0], [0.62, -0.02, 0]], 0.021, WOOD, 0.35); for (const x of [-0.58, 0.58]) { for (const z of [-0.075, 0.075]) m.rod([x, -0.02, 0], [x, -0.36, z], 0.005, CORD, 0.1); goods(m, x); } };
const shifted = (make: (m: Maker) => void) => (m: Maker, x: number) => { const n = m.out.length; make(m); for (const g of m.out.slice(n)) g.translate(x, 0, 0); };

const steel = (make: Make): Make => (m, _a, b, id) => make(m, STEEL, b, id);
/** What each kind of item is like in the hand. The first that fits is used. */
const ITEMS: [RegExp, Bearing, Make][] = [
  [/^(sword)$/, "tool", blade(0.52, 0.027)], [/^dagger|knife$/, "tool", blade(0.24, 0.02)], [/^macuahuitl$/, "tool", (m, a) => { haft(m, -0.09, 0.1, 0.017, a); flat(m, [[0.08, 0, 0.026], [0.14, 0, 0.046], [0.42, 0, 0.05], [0.46, 0, 0.034]], 0.017, a, 0.35); for (let i = 0; i < 6; i++) for (const q of [-1, 1]) m.box(0.009, 0.042, 0.034, "#26272d", [0, 0.155 + i * 0.05, q * 0.056], { gloss: 0.85, round: 0.1 }); bound(m, -0.06, 0.05, 0.018); }],
  [/^spear$/, "fist", pole(-0.42, 0.7, spearhead)], [/^harpoon$/, "fist", pole(-0.4, 0.62, (m, y) => { flat(m, [[y, 0, 0.01], [y + 0.15, 0, 0.002]], 0.008, LINEN, 0.4); for (let i = 0; i < 3; i++) flat(m, [[y + 0.03 + i * 0.034, 0.008, 0.005], [y + 0.008 + i * 0.034, 0.032, 0.002]], 0.006, LINEN, 0.4); bound(m, y - 0.08, y, 0.0165, CORD); })],
  [/^halberd$/, "fist", pole(-0.42, 0.66, (m, y) => { spearhead(m, y); flat(m, [[y - 0.13, 0.05, 0.03], [y - 0.075, 0.075, 0.062], [y - 0.01, 0.05, 0.036]], 0.008, STEEL); flat(m, [[y - 0.07, -0.01, 0.018], [y - 0.09, -0.085, 0.002]], 0.008, STEEL); })], [/^glaive$/, "fist", pole(-0.42, 0.55, (m, y) => { flat(m, [[y, 0, 0.016], [y + 0.07, 0.008, 0.032], [y + 0.2, 0.022, 0.034], [y + 0.31, -0.008, 0.002]], 0.009, STEEL); m.drum(0.026, 0.02, BRASS, [0, y - 0.012, 0], { gloss: METAL }); bound(m, y - 0.09, y - 0.015, 0.0165, C("#7a2f26")); })],
  [/^(cudgel|club)$/, "tool", (m, a) => { m.rod([0, -0.09, 0], [0, 0.38, 0], 0.017, a, 0.3, 2.1); for (let i = 0; i < 5; i++) m.ball(0.014, lit(a, 0.76), [Math.cos(i * 2.4) * 0.027, 0.17 + i * 0.045, Math.sin(i * 2.4) * 0.027], 0.25); bound(m, -0.06, 0.05, 0.019); }], [/^throwing-stick$/, "tool", (m, a, b) => flat(m, [[-0.07, 0, 0.017], [0.13, 0.012, 0.025], [0.27, 0.075, 0.026], [0.37, 0.17, 0.014]], 0.009, blend(a, b, 0.12), 0.45)],
  [/^bow$/, "fist", (m, a) => { bent(m, [[0, -0.36, -0.11], [0, -0.22, -0.02], [0, 0, 0.012], [0, 0.22, -0.02], [0, 0.36, -0.11]], 0.0135, a, 0.45, 0.9); m.rod([0, -0.355, -0.11], [0, 0.355, -0.11], 0.003, LINEN, 0.1); bound(m, -0.04, 0.04, 0.0175); }], [/^crossbow$/, "tool", (m) => { flat(m, [[-0.14, -0.02, 0.03], [0, 0, 0.022], [0.34, 0, 0.018]], 0.02, WOOD, 0.4); bent(m, [[-0.2, 0.22, 0.012], [-0.09, 0.3, 0.012], [0, 0.32, 0.012], [0.09, 0.3, 0.012], [0.2, 0.22, 0.012]], 0.0125, IRON, METAL); m.rod([-0.2, 0.22, 0.02], [0, 0.12, 0.02], 0.003, LINEN, 0.1).rod([0.2, 0.22, 0.02], [0, 0.12, 0.02], 0.003, LINEN, 0.1); fletched(m, 0, 0.028, 0.1, 0.32, STEEL); }],
  [/^(arrow|bolt|dart)$/, "fist", (m, _a, _b, id) => { const l = id === "arrow" ? 0.3 : 0.17; for (const [x, z] of [[-0.014, 0], [0.014, 0.006], [0, -0.014]]) fletched(m, x, z, -l * 0.7, l, STEEL); }], [/^(musket|rifle)$/, "tool", gun(0.62, 0.19)], [/^pistol$/, "tool", gun(0.2, 0.05)], [/^blowgun$/, "fist", (m, a, b) => { haft(m, -0.4, 0.62, 0.014, a); for (const y of [-0.3, 0.1, 0.5]) tie(m, y, 0.015, b); }],
  [/^sling$/, "hang", (m, a) => { for (const x of [-1, 1]) bent(m, [[0.006 * x, 0.02, 0], [0.02 * x, -0.14, 0], [0.034 * x, -0.27, 0]], 0.005, CORD, 0.1); m.ball([0.045, 0.026, 0.026], a, [0, -0.29, 0], HIDE).ball(0.022, "#8c877d", [0, -0.274, 0], 0.3); }], [/^snare$/, "hang", (m) => { m.ring(0.075, 0.06, CORD, [0, -0.2, 0], [0, 0.5, 0], 0.2).rod([0, 0.02, 0], [0, -0.125, 0], 0.005, CORD, 0.1).drum(0.012, 0.09, WOOD, [0, -0.07, 0], { rot: [0, 0, PI / 2] }); }], [/^mail-shirt$/, "arms", (m) => { for (let i = 0; i < 3; i++) m.out.push(sheet(24, 2, (u, v, out) => { const az = u * PI * 2 - PI, q = (k: number) => Math.sign(k) * Math.abs(k) ** 0.5; out.set(q(Math.sin(az)) * (0.15 - i * 0.008), 0.05 + i * 0.045 - v * 0.046, q(Math.cos(az)) * (0.105 - i * 0.006)); }, STEEL, { gloss: METAL, closed: true, weave: { kind: "mail", u: 20, v: 2, ink: IRON } }), part(block(0.27 - i * 0.014, 0.006, 0.18 - i * 0.01), STEEL, [0, 0.05 + i * 0.045, 0], [0, 0, 0], 1, METAL)); }],
  [/^sickle$/, "tool", steel((m, a) => { flat(m, [[0.06, 0, 0.011], [0.14, -0.035, 0.019], [0.245, -0.01, 0.022], [0.3, 0.075, 0.017], [0.27, 0.165, 0.003]], 0.006, a); m.rod([0, -0.08, 0], [0, 0.065, 0], 0.017, WOOD, 0.35).ring(0.017, 0.3, BRASS, [0, 0.062, 0], [PI / 2, 0, 0], METAL); })], [/^(wooden-)?hoe$/, "fist", pole(-0.42, 0.42, (m, y, _a, _b, id) => { const wood = id === "wooden-hoe"; m.box(0.11, wood ? 0.022 : 0.012, 0.13, wood ? lit(WOOD, 1.2) : STEEL, [0, y - 0.045, 0.066], { gloss: wood ? 0.3 : METAL, rot: [0.55, 0, 0], round: 0.1 }).drum(0.024, 0.05, wood ? CORD : IRON, [0, y - 0.03, 0], { gloss: wood ? 0.1 : METAL }); })], [/^shears$/, "tool", (m) => { for (const q of [-1, 1]) flat(m, [[0.04, q * 0.016, 0.012], [0.12, q * 0.018, 0.018], [0.25, q * 0.003, 0.002]], 0.005, STEEL); m.out.push(part(new THREE.TorusGeometry(0.03, 0.006, 6, 14, PI * 1.35), IRON, [0, -0.005, 0], [0, PI / 2, 0.55], 1, METAL)); }],
  [/^tool$/, "tool", (m) => { m.rod([0, -0.09, 0], [0, 0.22, 0], 0.017, WOOD, 0.35).box(0.052, 0.06, 0.13, STEEL, [0, 0.225, 0.004], { gloss: METAL, round: 0.2 }); }], [/^scales$/, "hang", (m) => { m.rod([0, 0.01, 0], [0, -0.06, 0], 0.004, CORD).rod([-0.12, -0.065, 0], [0.12, -0.065, 0], 0.008, BRASS, METAL); for (const x of [-0.115, 0.115]) { for (const a of [0, 2.1, 4.2]) m.rod([x, -0.065, 0], [x + Math.cos(a) * 0.046, -0.21, Math.sin(a) * 0.046], 0.0025, CORD); m.lathe([[0, 0], [0.036, 0.004], [0.052, 0.02], [0.034, 0.012], [0, 0.008]], BRASS, [x, -0.225, 0], 1, METAL); } }],
  [/^nails$/, "palm", (m) => { for (let i = 0; i < 9; i++) { const a = i * 0.7; m.rod([Math.cos(a) * 0.05, 0.012 + (i % 3) * 0.012, Math.sin(a) * 0.05], [-Math.cos(a) * 0.04, 0.014 + (i % 3) * 0.012, -Math.sin(a) * 0.04], 0.0055, IRON, METAL, 0.3).ball([0.011, 0.005, 0.011], IRON, [Math.cos(a) * 0.05, 0.014 + (i % 3) * 0.012, Math.sin(a) * 0.05], METAL); } }], [/^horseshoe$/, "tool", (m) => { m.out.push(part(new THREE.TorusGeometry(0.056, 0.013, 7, 18, PI * 1.5), IRON, [0, 0.07, 0], [0, PI / 2, -PI / 4], 1, METAL)); }], [/^saddle$/, "arms", (m, a, b) => { m.ball([0.17, 0.06, 0.14], a, [0, 0.09, 0], HIDE).ball([0.05, 0.09, 0.11], lit(a, 0.86), [-0.15, 0.13, 0], HIDE).ball([0.03, 0.07, 0.05], lit(a, 0.86), [0.155, 0.14, 0], HIDE); for (const z of [-1, 1]) m.box(0.15, 0.17, 0.02, lit(a, 0.8), [0, 0.02, z * 0.135], { gloss: HIDE, rot: [z * -0.2, 0, 0], round: 0.4 }).ring(0.03, 0.18, b, [0, -0.09, z * 0.155], [0, 0, 0], METAL); }],
  [/^torch$/, "fist", (m) => { m.rod([0, -0.16, 0], [0, 0.2, 0], 0.016, DARK, 0.25, 1.35).ball([0.036, 0.055, 0.036], "#4a372a", [0, 0.215, 0], 0.1); for (let i = 0; i < 3; i++) m.ring(0.034, 0.24, i % 2 ? "#6a513a" : "#7d6246", [0, 0.185 + i * 0.024, 0], [PI / 2 + 0.2, 0, 0], 0.1); m.fire([0, 0.25, 0], 0.5); }], [/^(lantern|lamp-pole)$/, "hang", lamp(blend(IRON, BRASS, 0.25), 0.12)], [/^kerosene-lamp$/, "hang", lamp(C("#7c3b2e"), 0.13)], [/^oil-lamp$/, "palm", oil], [/^candles?$/, "fist", (m) => { for (const [x, z, h] of [[-0.018, 0, 0.12], [0.018, 0.006, 0.15], [0, -0.018, 0.17]]) m.drum(0.0145, h + 0.09, "#e6dcc0", [x, -0.09, z], { gloss: 0.42 }).rod([x, h, z], [x, h + 0.02, z], 0.003, DARK); tie(m, 0.01, 0.034); }], [/^matches$/, "palm", (m, a) => { m.box(0.09, 0.03, 0.055, a, [0, 0.016, 0], { round: 0.1 }); for (let i = 0; i < 4; i++) m.rod([-0.03 + i * 0.018, 0.034, -0.02], [-0.024 + i * 0.018, 0.034, 0.026], 0.0035, HUSK).ball(0.006, "#8c3427", [-0.024 + i * 0.018, 0.034, 0.028]); }],
  [/^(paper-umbrella)$/, "fist", (m, a, b) => canopy(m, blend(a, LINEN, 0.2), b, 12, 0.11)], [/^umbrella$/, "fist", (m, a, b) => canopy(m, a, blend(a, b, 0.3), 8, 0.17)], [/^(walking-cane|cane)$/, "fist", (m, a, b) => { haft(m, -0.42, 0.04, 0.013, a); m.out.push(part(new THREE.TorusGeometry(0.03, 0.0135, 7, 12, PI), a, [0, 0.036, 0.03], [0, PI / 2, 0], 1, 0.45)); m.ring(0.0135, 0.3, b, [0, -0.02, 0], [PI / 2, 0, 0], METAL); }], [/^sweep-brush$/, "fist", (m, a) => { haft(m, -0.3, 0.42, 0.014); for (let i = 0; i < 14; i++) { const az = i * 2.4, k = Math.sqrt(i / 14); m.rod([Math.cos(az) * 0.016 * k, -0.24, Math.sin(az) * 0.016 * k], [Math.cos(az) * 0.075 * k, -0.42, Math.sin(az) * 0.05 * k], 0.008, lit(a, 0.8 + m.r(i) * 0.3), 0.1); } tie(m, -0.27, 0.026); }], [/^paddle$/, "fist", (m, a) => { haft(m, -0.3, 0.42, 0.015, a); flat(m, [[-0.26, 0, 0.018], [-0.34, 0, 0.05], [-0.5, 0, 0.056], [-0.56, 0, 0.02]], 0.01, a, 0.4); m.rod([0, 0.42, -0.04], [0, 0.42, 0.04], 0.013, a); }],
  [/^fan$/, "fist", (m, a, b) => { m.rod([0, -0.07, 0], [0, 0.05, 0], 0.01, DARK).out.push(sheet(26, 2, (u, v, out) => { const az = (u - 0.5) * 2.7, r = 0.045 + v * 0.15; out.set(Math.sin(az) * r, 0.03 + Math.cos(az) * r, 0.007 * Math.cos(u * PI * 26)); }, (_u, v) => (v > 0.8 ? b : a), { gloss: 0.2, weave: { kind: "floral", u: 7, v: 2, ink: b } })); }], [/^balloons$/, "fist", (m, a, b) => { balloon(m, a, [0, 0.76, 0]); balloon(m, b, [0.15, 0.62, 0.05]); balloon(m, "#4c7f96", [-0.15, 0.64, 0.02]); }], [/^haw-pole$/, "fist", (m, a) => { haft(m, -0.2, 0.42, 0.013); for (let i = 0; i < 6; i++) { const az = i * 1.05; for (let j = 0; j < 4; j++) m.ball(0.0165, a, [Math.cos(az) * (0.055 + j * 0.03), 0.3 + j * 0.028, Math.sin(az) * (0.055 + j * 0.03)], 0.8); } m.drum(0.05, 0.15, HUSK, [0, 0.24, 0], { gloss: 0.1 }); }],
  [/^(water-pole|yoke)$/, "yoke", yoke(shifted((m) => pail(m, WOOD, -0.52)))], [/^carrying-pole$/, "yoke", yoke(shifted((m) => { wicker(m, 0.14, 0.13, HUSK, -0.49); m.ball([0.12, 0.06, 0.12], LEAF, [0, -0.37, 0], 0.2); }))],
  [/^hand-bell$/, "tool", (m, _a, b) => { m.rod([0, -0.05, 0], [0, 0.06, 0], 0.015, DARK).lathe([[0.012, 0], [0.026, 0.012], [0.034, 0.06], [0.056, 0.1], [0.046, 0.1], [0, 0.03]], blend(BRASS, b, 0.15), [0, 0.055, 0], 1, METAL).ball(0.013, IRON, [0, 0.155, 0], METAL); }], [/^clappers$/, "tool", (m, a) => { for (const z of [-1, 1]) m.box(0.032, 0.21, 0.02, a, [0, 0.07, z * 0.017], { rot: [z * 0.09, 0, 0], gloss: 0.45 }); tie(m, 0, 0.026); }], [/^drum$/, "arms", makeDrum],
  [/^flute$/, "tool", (m) => { makeFlute(m); for (const g of m.out) g.rotateX(-PI / 2); }],
  [/^lute$/, "tool", (m) => { makeLute(m); for (const g of m.out) g.translate(-0.254, 0, -0.044).rotateZ(PI / 2); }],
  [/^(ring)$/, "palm", (m) => { m.ring(0.03, 0.17, BRASS, [0, 0.034, 0], [0, 0.4, 0], METAL).ball(0.014, "#7c2a30", [0, 0.07, 0], 0.85); }], [/^coin$/, "palm", (m, a) => { for (let i = 0; i < 7; i++) m.drum(0.026, 0.0065, lit(blend(a, BRASS, 0.5), 0.9 + m.r(i) * 0.2), [i < 5 ? m.r(i) * 0.006 : 0.05, i < 5 ? i * 0.0075 : (i - 5) * 0.0075, i < 5 ? 0 : 0.012], { gloss: METAL }); }], [/^(beads|necklace)$/, "hang", string], [/^earrings$/, "palm", (m) => { for (const x of [-0.03, 0.03]) m.ring(0.024, 0.14, BRASS, [x, 0.026, 0], [0, 0.4, 0], METAL).ball(0.009, "#3f7d78", [x, 0.006, 0.01], 0.8); }], [/^shell$/, "palm", (m, a, b) => { for (let i = 0; i < 9; i++) leaf(m, [0, 0.008, -0.03], 0.1, 0.017, i % 2 ? a : blend(a, b, 0.35), 0, 0), m.out[m.out.length - 1].rotateZ((i - 4) * 0.24).rotateX(0.7); }], [/^feathers$/, "fist", (m, a, b) => { for (let i = 0; i < 5; i++) { const t = (i - 2) * 0.22; m.rod([0, -0.07, 0], [Math.sin(t) * 0.24, Math.cos(t) * 0.24, 0], 0.0035, LINEN); flat(m, [[0.03, 0, 0.01], [0.12, 0, 0.022], [0.22, 0, 0.018], [0.27, 0, 0.002]], 0.004, i % 2 ? a : blend(a, b, 0.4), 0.3); m.out[m.out.length - 1].rotateY(PI / 2).rotateZ(-t); } }],
  [/^hawk$/, "fist", (m, a, b) => { m.ball([0.05, 0.095, 0.058], a, [0, 0.13, 0], 0.2, [0.2, 0, 0]).ball([0.04, 0.07, 0.02], blend(b, LINEN, 0.5), [0, 0.13, 0.045], 0.2, [0.2, 0, 0]).ball(0.038, LEATHER, [0, 0.235, 0.026], HIDE).cone(0.012, 0.03, "#c99a3c", [0, 0.23, 0.066], { rot: [PI / 2 + 0.5, 0, 0] }).ball(0.012, "#7a2f26", [0, 0.28, 0.02], 0.3); for (const x of [-1, 1]) m.ball([0.016, 0.09, 0.044], lit(a, 0.8), [x * 0.046, 0.12, -0.012], 0.2, [0.32, 0, 0]).rod([x * 0.018, 0.05, 0.01], [x * 0.018, 0.02, 0.014], 0.008, "#c99a3c"); m.box(0.05, 0.13, 0.012, lit(a, 0.76), [0, 0.01, -0.05], { rot: [0.35, 0, 0] }); }], [/^hound$/, "hang", (m) => { bent(m, [[0, 0.02, 0], [0.06, -0.08, 0], [0, -0.17, 0], [-0.05, -0.08, 0], [0.01, 0.01, 0.01]], 0.0075, LEATHER, HIDE); m.ring(0.034, 0.2, LEATHER, [0, -0.2, 0], [0, 0.3, 0], HIDE); }], [/^lizard$/, "hang", (m, a, b) => { bent(m, [[0, 0.03, 0], [0.012, -0.07, 0.01], [-0.008, -0.15, 0]], 0.009, a, 0.45, 1.9); m.ball([0.03, 0.06, 0.02], a, [-0.004, -0.2, 0], 0.45).ball([0.02, 0.032, 0.016], b, [0, -0.275, 0.004], 0.45); for (const x of [-1, 1]) for (const y of [-0.17, -0.235]) m.rod([x * 0.02, y, 0], [x * 0.055, y - 0.02, 0.012], 0.006, a); }],
  [/^(book|ledger)$/, "palm", (m, a, b, id) => { page(m, 0.15, 0.2, 0.05, id === "ledger" ? blend(a, LEATHER, 0.3) : a, [0, 0.1, 0], b); for (const g of m.out) g.rotateX(-0.32); }], [/^newspaper$/, "palm", (m) => { for (let i = 0; i < 3; i++) m.box(0.19, 0.23, 0.009, lit(LINEN, 1.06 - i * 0.07), [i * 0.004, 0.115, -i * 0.011], { gloss: 0.1, round: 0.05 }); m.box(0.16, 0.026, 0.004, "#35312c", [0, 0.2, 0.006], { gloss: 0.1 }).box(0.075, 0.06, 0.004, "#77726a", [-0.042, 0.14, 0.006], { gloss: 0.1 }); for (let i = 0; i < 9; i++) m.box(i < 4 ? 0.07 : 0.15, 0.005, 0.004, "#8a8478", [i < 4 ? 0.043 : 0, 0.165 - i * 0.017, 0.006], { gloss: 0.1 }); for (const g of m.out) g.rotateX(-0.3); }], [/^papyrus$/, "palm", (m, a) => { m.drum(0.024, 0.24, a, [0, 0.026, 0], { rot: [0, 0, PI / 2], gloss: 0.15 }).drum(0.017, 0.25, lit(a, 0.7), [0, 0.026, 0], { rot: [0, 0, PI / 2], gloss: 0.1 }).ring(0.026, 0.16, "#7a2f26", [0, 0.026, 0], [0, PI / 2, 0], 0.3).ball(0.012, "#7a2f26", [0, 0.045, 0.02], 0.6); }],
  [/^briefcase$/, "hang", (m, a) => { flap(m, 0.05, 0.17, 0.25, a, -0.24); m.out.splice(1); m.box(0.056, 0.014, 0.255, lit(a, 0.72), [0, -0.15, 0], { gloss: HIDE }); for (const z of [-0.07, 0.07]) m.box(0.062, 0.03, 0.02, BRASS, [0, -0.145, z], { gloss: METAL }); handled(m, 0.05, -0.07, LEATHER, 0.14); }], [/^(doctor-bag|satchel|juice-urn)$/, "hang", (m, a) => { flap(m, 0.21, 0.15, 0.1, a, -0.25); bent(m, [[-0.09, -0.11, 0], [-0.06, -0.02, 0], [0, 0.012, 0], [0.06, -0.02, 0], [0.09, -0.11, 0]], 0.0095, lit(a, 0.8), HIDE); }],
  [/^(smartphone|phone-bar|phone-brick|phone-flip|pager|lcd-game|game-handheld)$/, "palm", (m, a, _b, id) => { const [w, h, t] = id === "smartphone" ? [0.06, 0.115, 0.011] : id === "phone-brick" ? [0.055, 0.15, 0.045] : /game/.test(id) ? [0.085, 0.12, 0.028] : [0.05, 0.1, 0.022]; slab(m, w, h, t, a, "#a9c3a2"); if (id !== "smartphone") for (let i = 0; i < 6; i++) m.ball([0.006, 0.0045, 0.003], "#d7d2c4", [(i % 3 - 1) * w * 0.26, h * (0.16 + Math.floor(i / 3) * 0.16), t / 2], 0.4); if (id === "phone-brick") m.rod([0.018, h, 0], [0.018, h + 0.06, 0], 0.006, DARK); }], [/^(pocket-radio|cassette-player)$/, "palm", (m, a, b, id) => { m.box(0.13, 0.09, 0.034, a, [0, 0.046, 0], { round: 0.25, gloss: 0.5 }).drum(0.024, 0.006, id === "pocket-radio" ? b : DARK, [0.036, 0.05, 0.018], { rot: [PI / 2, 0, 0], gloss: 0.6 }); if (id === "pocket-radio") { for (let i = 0; i < 5; i++) m.box(0.05, 0.004, 0.004, DARK, [-0.03, 0.03 + i * 0.01, 0.018]); m.rod([0.05, 0.09, 0], [0.085, 0.24, 0], 0.003, STEEL, METAL); } else m.drum(0.018, 0.006, DARK, [-0.03, 0.05, 0.018], { rot: [PI / 2, 0, 0] }).box(0.1, 0.05, 0.004, "#c9cfc9", [0, 0.05, 0.015], { gloss: 0.8 }); }],
  [/^pocket-watch$/, "hang", (m) => { bent(m, [[0, 0.02, 0], [0.006, -0.04, 0], [0, -0.09, 0]], 0.004, BRASS, METAL); m.drum(0.036, 0.016, BRASS, [0, -0.135, 0], { rot: [PI / 2, 0, 0], gloss: METAL }).drum(0.029, 0.004, "#eee6d2", [0, -0.135, 0.009], { rot: [PI / 2, 0, 0], gloss: 0.4 }).rod([0, -0.135, 0.012], [0, -0.115, 0.012], 0.002, DARK).rod([0, -0.135, 0.012], [0.012, -0.14, 0.012], 0.002, DARK).ring(0.009, 0.24, BRASS, [0, -0.096, 0], [0, 0, 0], METAL); }], [/^mantel-clock$/, "arms", (m, a) => { m.box(0.24, 0.05, 0.12, a, [0, 0.025, 0]).box(0.18, 0.18, 0.1, a, [0, 0.13, 0], { round: 0.4 }).drum(0.066, 0.01, "#ece4cf", [0, 0.14, 0.05], { rot: [PI / 2, 0, 0], gloss: 0.4 }).ring(0.068, 0.08, BRASS, [0, 0.14, 0.053], [0, 0, 0], METAL).rod([0, 0.14, 0.057], [0, 0.185, 0.057], 0.003, DARK).rod([0, 0.14, 0.057], [0.03, 0.13, 0.057], 0.003, DARK); }], [/^spray-paint$/, "fist", (m, a) => { m.drum(0.03, 0.14, a, [0, -0.06, 0], { gloss: 0.7 }).drum(0.031, 0.05, LINEN, [0, -0.02, 0], { gloss: 0.3 }).drum(0.02, 0.018, STEEL, [0, 0.08, 0], { gloss: METAL }).drum(0.011, 0.02, "#e6e2d6", [0, 0.098, 0]); }], [/^cartridge$/, "palm", (m, a, b) => { for (let i = 0; i < 3; i++) m.drum(0.013, 0.06, b, [(i - 1) * 0.034, 0, 0], { gloss: METAL }).cone(0.012, 0.03, a, [(i - 1) * 0.034, 0.06, 0], { gloss: METAL }); }], [/^gas-mask$/, "palm", (m, a) => { m.ball([0.08, 0.095, 0.06], a, [0, 0.09, 0], HIDE); for (const x of [-0.034, 0.034]) m.ring(0.024, 0.2, IRON, [x, 0.115, 0.05], [0, x * 6, 0], METAL).ball([0.022, 0.022, 0.006], "#9db4ae", [x, 0.115, 0.05], 0.85); m.drum(0.03, 0.05, IRON, [0, 0.045, 0.074], { rot: [PI / 2 + 0.3, 0, 0], gloss: METAL }); }],
  [/^(barrel-organ|grinder-bench|grinder-wheel)$/, "arms", (m, a, b) => { m.box(0.26, 0.18, 0.16, a, [0, 0.09, 0]).ring(0.07, 0.12, b, [0.15, 0.1, 0], [0, PI / 2, 0]).rod([0.15, 0.1, 0], [0.2, 0.16, 0], 0.008, IRON, METAL); for (let i = 0; i < 5; i++) m.drum(0.012, 0.08, BRASS, [-0.08 + i * 0.04, 0.05, 0.085], { gloss: METAL }); }],

  [/^(fish-tubs)$/, "arms", (m, a) => { staved(m, 0.14, 0.13, WOOD, 0); hoops(m, 0.14, [0.03, 0.1], () => 1.03); for (let i = 0; i < 6; i++) m.ball([0.024, 0.016, 0.08], lit(a, 0.9 + m.r(i) * 0.2), [-0.07 + i * 0.028, 0.13, (i % 2 ? 1 : -1) * 0.02], 0.7, [0, (m.r(i) - 0.5) * 0.7, 0]); }], [/^(salt-dried-fish)$/, "hang", (m, a, b) => { flat(m, [[0, 0, 0.012], [-0.05, 0, 0.055], [-0.18, 0, 0.066], [-0.26, 0, 0.02], [-0.33, 0, 0.045]], 0.007, blend(a, LINEN, 0.3), 0.2); for (let i = 0; i < 5; i++) for (const x of [-1, 1]) m.rod([0.009 * x, -0.07 - i * 0.032, 0], [0.009 * x, -0.055 - i * 0.032, 0.045], 0.003, b); for (const g of m.out) g.rotateY(PI / 2); }], [/^fish/, "hang", (m, a, b) => fish(m, a, b)],
  [/^bread$/, "palm", loaf], [/^(flatbread|tortillas)$/, "palm", flats], [/meat$/, "tool", joint], [/^eggs$/, "palm", eggs], [/^honeycomb$/, "palm", (m, a, b) => { m.box(0.15, 0.05, 0.11, a, [0, 0.026, 0], { round: 0.3, gloss: 0.75 }); for (let i = 0; i < 15; i++) m.drum(0.0125, 0.008, i % 4 ? lit(b, 0.8) : lit(a, 1.2), [-0.056 + (i % 5) * 0.028 + (Math.floor(i / 5) % 2) * 0.012, 0.049, -0.03 + Math.floor(i / 5) * 0.03], { sides: 6, gloss: 0.85 }); }], [/^mushroom$/, "palm", (m, a, b) => { for (const [x, z, s] of [[-0.03, 0, 1], [0.045, 0.02, 0.7], [0.01, -0.05, 0.6]]) m.rod([x, 0, z], [x, 0.06 * s, z], 0.014 * s, "#e0d4ba", 0.2).lathe([[0, 0], [0.05, 0], [0.046, 0.018], [0.026, 0.038], [0, 0.044]], a, [x, 0.052 * s, z], s, 0.35, blend(a, b, 0.2)); }],
  [/^(berries|capers|seeds|beads)$/, "palm", cupped([0.013, 0.013, 0.013], 26, 0.75)], [/^(acorn|pinecone)$/, "palm", (m, a, b, id) => { for (const [x, z] of [[-0.03, 0], [0.034, 0.014], [0, -0.04]]) if (id === "acorn") m.ball([0.021, 0.029, 0.021], a, [x, 0.028, z], 0.55, [0.5, x * 20, 0]).ball([0.023, 0.014, 0.023], b, [x, 0.047, z], 0.15, [0.5, x * 20, 0]); else for (let i = 0; i < 5; i++) m.lathe([[0.006, 0], [0.034 - i * 0.005, 0.006], [0.01, 0.018]], i % 2 ? a : b, [x, 0.004 + i * 0.013, z], 1, 0.25, a, 9); }],
  [/^(ale|chicha|palm-wine)$/, "palm", tankard], [/^(coffee)$/, "palm", drink("#2f1c12")], [/^(tea)$/, "palm", drink("#8a5a22")], [/^(beer-bottle|water-bottle)$/, "fist", flask(true)], [/^(wine|rice-wine|water)$/, "palm", vessel("jug", 0.085)], [/^(waterskin|water-skin)$/, "hang", skinBag],
  [/^amphora$/, "arms", vessel("amphora", 0.115)], [/^clay-pot$/, "arms", vessel("pot", 0.14)], [/^glazed-jar$/, "arms", vessel("jar", 0.115, 0.8)], [/^porcelain-bowl$/, "palm", (m, a, b) => bowl(m, 0.1, a, 0.8, b)], [/^(wooden-bowl|alms-bowl)$/, "palm", (m, a) => bowl(m, 0.105, a, 0.35)], [/^water-pail$/, "hang", (m, a) => pail(m, blend(a, WOOD, 0.4))], [/^basket$/, "hang", (m, a) => { wicker(m, 0.125, 0.12, a, -0.33); handled(m, 0.118, -0.21, lit(a, 0.8), 0.07); }], [/^barrel$/, "arms", (m, a) => void m.barrel(0.12, 0.24, a)], [/^cauldron$/, "hang", (m) => { m.lathe([[0, 0], [0.05, 0.004], [0.1, 0.05], [0.104, 0.09], [0.082, 0.13], [0.096, 0.144], [0.08, 0.144], [0.07, 0.12], [0, 0.03]], IRON, [0, -0.32, 0], 1, METAL); handled(m, 0.09, -0.178, IRON, 0.055); }], [/^censer$/, "hang", (m) => { for (let i = 0; i < 3; i++) m.rod([0, 0.01, 0], [Math.cos(i * 2.1) * 0.045, -0.2, Math.sin(i * 2.1) * 0.045], 0.003, BRASS, METAL); m.lathe([[0, 0], [0.026, 0.004], [0.056, 0.042], [0.05, 0.07], [0.03, 0.1], [0.008, 0.12], [0, 0.13]], BRASS, [0, -0.27, 0], 1, METAL); }],
  [/^axe$/, "tool", (m) => { m.rod([0, -0.1, 0], [0, 0.32, 0], 0.017, WOOD, 0.35); flat(m, [[0.225, 0.045, 0.026], [0.27, 0.06, 0.05], [0.315, 0.045, 0.034]], 0.0085, STEEL); m.box(0.036, 0.05, 0.05, IRON, [0, 0.27, 0.002], { gloss: METAL }); bound(m, -0.07, 0.03, 0.0185); }], [/^pick$/, "tool", (m) => { m.rod([0, -0.1, 0], [0, 0.34, 0], 0.017, WOOD, 0.35); bent(m, [[0, 0.27, -0.16], [0, 0.325, -0.06], [0, 0.335, 0.02], [0, 0.315, 0.09], [0, 0.26, 0.17]], 0.0165, IRON, METAL, 0.5); }], [/^scythe$/, "fist", pole(-0.36, 0.5, (m, y) => { flat(m, [[y - 0.01, 0.01, 0.012], [y + 0.012, 0.12, 0.022], [y - 0.02, 0.26, 0.018], [y - 0.09, 0.37, 0.003]], 0.006, STEEL); for (const h of [0.05, 0.27]) m.rod([0, h, 0], [0, h + 0.012, 0.075], 0.011, DARK); })],
  [/^(spade|shovel)$/, "fist", (m) => { haft(m, -0.24, 0.42, 0.016); m.box(0.012, 0.024, 0.09, DARK, [0, 0.42, 0]); flat(m, [[-0.22, 0, 0.03], [-0.26, 0, 0.056], [-0.36, 0.004, 0.056], [-0.42, 0.008, 0.02]], 0.008, STEEL); }], [/^rake$/, "fist", pole(-0.42, 0.44, (m, y) => { m.box(0.024, 0.022, 0.26, WOOD, [0, y, 0]); for (let i = 0; i < 7; i++) m.rod([0, y, (i - 3) * 0.038], [0.055, y - 0.012, (i - 3) * 0.038], 0.006, DARK); })], [/^pitchfork$/, "fist", pole(-0.42, 0.4, (m, y) => { for (const z of [-0.055, 0, 0.055]) bent(m, [[0, y - 0.01, z * 0.3], [0, y + 0.05, z], [0, y + 0.19, z]], 0.007, IRON, METAL, 0.5); })], [/^digging-stick$/, "fist", (m) => { m.rod([0, -0.42, 0], [0, 0.4, 0], 0.013, WOOD, 0.25, 1.3).cone(0.016, 0.06, DARK, [0, -0.45, 0], { rot: [PI, 0, 0] }); bound(m, -0.03, 0.05, 0.017); }],
  [/ore|^(stone|granite|limestone|river-rock|pebble|salt|resin)/, "palm", stones()], [/^(flint|obsidian)$/, "palm", stones(true)], [/^(clay|mud|dirt|sand)$|dung/, "palm", clods],
  [/^(hide)$/, "arms", hides], [/^(cloth-bolt)$/, "arms", bolt], [/^(wool|cotton)$/, "palm", fleece], [/^(silk|flax|hemp|bast|grass-fibre)$/, "hang", skein(false)], [/^wood$/, "arms", (m, a, b) => sheaf(m, 7, 0.44, 0.08, a, { fat: 0.034, ends: blend(b, "#d8b987", 0.6), rough: 0 })], [/^(stick)$/, "fist", (m, a) => { bent(m, [[0, -0.4, 0], [0.008, -0.1, 0], [-0.008, 0.2, 0.006], [0.012, 0.42, 0]], 0.017, a, 0.25, 0.8); m.rod([-0.006, 0.22, 0], [0.045, 0.32, 0.01], 0.009, a, 0.25, 0.7); }], [/^bark$/, "arms", (m, a, b) => { for (const [y, z] of [[0.04, -0.04], [0.04, 0.045], [0.1, 0]]) m.drum(0.042, 0.36, a, [0, y, z], { rot: [0, 0, PI / 2], gloss: 0.15 }).drum(0.03, 0.365, b, [0, y, z], { rot: [0, 0, PI / 2], gloss: 0.1 }); for (const x of [-0.1, 0.1]) m.ring(0.095, 0.06, CORD, [x, 0.07, 0], [0, PI / 2, 0], 0.2); }], [/^(straw|reeds|rushes|fodder|frond|banana-leaf|spider-plant)$/, "arms", (m, a, b, id) => sheaf(m, 26, 0.5, 0.068, a, { fat: /leaf|frond/.test(id) ? 0.018 : 0.0095, tips: id === "reeds" ? b : undefined, rough: 0.9 })],
  [/^(grain|amaranth|sesame|tarwi|egusi-melons)$|lentils|chickpeas|cowpeas|kidney-beans|common-beans/, "palm", spill(0.011)], [/^(annatto|coriander|turmeric|tobacco|pituri|coca|tea|khat|indigo|woad|weld|madder|gromwell|henna|cannabis)$/, "palm", spice],
  [/goldenrod|chamomile|sunflowers|safflower|saffron|roselle|poppy|ephedra/, "fist", flowers], [/^herbs$|dill|epazote|lemongrass|chives/, "fist", herbs], [/^(carrots|parsnips|daikon|roots|mashua|galangal|veg-root)$/, "fist", roots(0.21, 0.029)], [/radishes|turnips|sunchokes/, "fist", roots(0.105, 0.045)], [/potatoes|oca|ulluco|kumara/, "palm", fruit([0.05, 0.036, 0.04], false, 0.2)], [/chil|^aji$|yardlong|beans|^peas$|okra|veg-pod/, "hang", pods(0.13, 0.013)],
  [/onions|garlic|bulb|scallions|leeks/, "hang", bulbs], [/cabbage|lettuce|colewort|pak-choi|veg-head/, "palm", head], [/pumpkins|squash|chayote/, "arms", gourd(0.12, 0.085)], [/aubergines|brinjal|eggplants|cucumbers|bitter-gourds|bottle-gourds/, "palm", fruit([0.042, 0.04, 0.085])], [/fruit|tomat|garden-eggs/, "palm", fruit([0.048, 0.045, 0.048])], [/./, "fist", greens],
];
/** Clothes off the back: folded in the arms, or the thing itself where it has a shape of its own. */
const CLOTHES: [RegExp, Bearing, Make][] = [
  [/shoe|boot|sandal|clog|slipper/, "palm", (m, a) => { shoe(m, -0.045, blend(a, LEATHER, 0.5)); shoe(m, 0.045, blend(a, LEATHER, 0.5)); }], [/helmet/, "palm", (m) => { m.lathe([[0.125, 0], [0.13, 0.03], [0.118, 0.085], [0.07, 0.14], [0, 0.155]], STEEL, [0, 0, 0], 1, METAL).ring(0.128, 0.06, BRASS, [0, 0.012, 0], [PI / 2, 0, 0], METAL); }], [/hat|cap|beret|bonnet|bearskin|turban|wrap_head|fez|^(band|hood|brimmed|conical|fedora|boater|cloche|pillbox|bowler|plume|wig|crown|nemes|mian|tricorne|bicorne|gat|capotain|dastar|shako|kanmuri|visor)$/, "palm", (m, a, b, id) => { if (/hat|brimmed|conical|fedora|boater|bowler|gat|capotain|tricorne|bicorne/.test(id)) m.lathe([[0.16, 0], [0.165, 0.008], [0.085, 0.022], [0.08, 0.09], [0.04, 0.115], [0, 0.118]], a, [0, 0, 0], 1, 0.15, lit(a, 1.08), 26); else m.ball([0.11, 0.09, 0.11], a, [0, 0.03, 0], 0.1); m.ring(/hat|brimmed|conical|fedora|boater|bowler|gat|capotain|tricorne|bicorne/.test(id) ? 0.083 : 0.108, 0.1, b, [0, 0.034, 0], [PI / 2, 0, 0], 0.2); }],
  [/necklace/, "hang", string], [/earrings/, "palm", ITEMS.find(([k]) => k.test("earrings"))![2]], [/belt|cord|sash|leather/, "hang", (m, a, b) => { bent(m, [[-0.02, 0.03, 0], [-0.045, -0.14, 0], [-0.02, -0.28, 0.01]], 0.017, a, 0.2); bent(m, [[0.02, 0.03, 0], [0.04, -0.11, 0], [0.03, -0.22, 0.01]], 0.017, lit(a, 0.9), 0.2); m.ring(0.022, 0.24, b, [-0.02, -0.29, 0.01], [0, 0, 0], METAL); }], [/./, "arms", (m, a, b) => folded(m, a, b)],
];
/** The pixel view shares icons among several objects. Keep their actual identities in the hand. */
const SPECIAL: Record<string, [Bearing, Make]> = {
  khipu: ["hang", (m) => {
    bent(m, [[-0.17, -0.04, 0], [0, 0, 0], [0.17, -0.04, 0]], 0.011, CORD);
    const colours = [LINEN, C("#ad3c26"), C("#c99535"), C("#4b7474"), DARK];
    for (let i = 0; i < 13; i++) {
      const x = (i - 6) * 0.026, y = -1.6 * x * x, l = 0.19 + 0.15 * m.r(i), c = colours[Math.floor(i / 2) % colours.length];
      m.rod([x, y, 0], [x, y - l, 0], 0.0055, c, 0.14);
      for (let j = 0; j < 1 + i % 4; j++) m.out.push(part(ball(7, 5), lit(c, 0.8), [x, y - l + 0.035 + j * 0.033, 0], [0, 0, 0.3], [0.011, 0.013, 0.011], 0.14, c));
    }
  }],
  lota: ["palm", (m) => {
    m.lathe([[0, 0], [0.047, 0.002], [0.086, 0.044], [0.095, 0.076], [0.086, 0.11], [0.054, 0.133], [0.051, 0.154], [0.068, 0.161], [0.059, 0.166], [0.045, 0.15], [0, 0.114]], lit(BRASS, 0.55), [0, 0, 0], 1, 0.91, C("#ffdb87"), 28);
    hoops(m, 0.095, [0.066, 0.081], () => 0.99, BRASS); liquid(m, 0.043, 0.132, "#392821");
  }],
  "stone-knife": ["tool", (m) => {
    haft(m, -0.094, 0.085, 0.021);
    flat(m, [[0.058, 0, 0.019], [0.102, 0, 0.039], [0.193, -0.003, 0.026], [0.274, 0.014, 0.001]], 0.013, C("#5d5657"), 0.58);
    for (let i = 0; i < 5; i++) m.box(0.026, 0.016, 0.042, i % 2 ? "#83766c" : "#554f4e", [0, 0.105 + i * 0.022, 0], { rot: [0.55, 0, 0], round: 0.31 });
    bound(m, 0.034, 0.088, 0.024, CORD);
  }],
  knife: ["tool", blade(0.265, 0.024)],
  "ink-brush": ["fist", (m) => {
    haft(m, -0.13, 0.155, 0.012); tie(m, 0.146, 0.013, DARK);
    m.lathe([[0.011, 0], [0.016, 0.027], [0.009, 0.052], [0, 0.071]], LINEN, [0, 0.154, 0], 1, 0.12, C("#191326"));
  }],
  spindle: ["fist", (m) => {
    haft(m, -0.23, 0.155, 0.01);
    m.lathe([[0.014, 0], [0.06, 0.015], [0.06, 0.029], [0.028, 0.043], [0, 0.045]], DARK, [0, -0.19, 0], 1, 0.21, C("#ce8651"));
    for (let i = 0; i < 9; i++) m.ring(0.021 + 0.011 * Math.sin(i / 8 * PI), 0.25, LINEN, [0, -0.14 + i * 0.011, 0], [1.5 + m.r(i) * 0.17, 0, 0], 0.13);
  }],
  "clay-tablet": ["palm", (m) => {
    m.box(0.174, 0.039, 0.14, "#bd825b", [0, 0.019, 0], { round: 0.38, top: "#dda57a" });
    for (let i = 0; i < 18; i++) m.cone(0.0065, 0.018, "#965d45", [(i % 6 - 2.5) * 0.022, 0.037, (Math.floor(i / 6) - 1) * 0.03], { rot: [PI / 2, i * 0.41, 0], sides: 3 });
  }],
  "wax-tablet": ["palm", (m) => {
    m.box(0.17, 0.018, 0.22, WOOD, [0, 0.012, 0]).box(0.145, 0.008, 0.197, "#57433c", [0, 0.02, 0]);
    m.rod([-0.072, 0.032, -0.08], [0.065, 0.032, 0.073], 0.007, LINEN, 0.44, 0.36);
  }],
  shot: ["palm", cupped([0.021, 0.021, 0.021], 9, 0.8)],
  waders: ["arms", (m, a, b) => { folded(m, a, b, 2); shoe(m, -0.054, DARK); shoe(m, 0.054, DARK); for (const g of m.out.slice(-8)) g.translate(0, 0.095, 0); }],
};
const IMPLEMENT = /^(wooden-hoe|axe|pick|spade|shovel|scythe|rake|pitchfork|digging-stick)$/;
/** Small things are made a little large, to be read from where the camera stands. */
const SCALE: Partial<Record<Bearing, number>> = { palm: 1.22, hang: 1.28, tool: 1.15, arms: 1.1 };
export type Held = { model: Model; bearing: Bearing; scale?: number };
const made = new Map<string, Held | undefined>();
const tone = (hex: string) => { const c = dyed(hex), q = c.getHSL({ h: 0, s: 0, l: 0 }); return c.setHSL(q.h, q.s * 0.96, Math.max(0.1, q.l)); };
/** An item in the hand, by its id: `bread`, or `garment-tunic~wool.madder.1`. */
export function heldItem(id: string): Held | undefined {
  if (made.has(id)) return made.get(id);
  const cloth = parseCloth(id), base = cloth?.base ?? id, worn = garmentIconFor(base), icon = worn ?? (IMPLEMENT.test(base) ? base : itemIconFor(base) ?? base), special = Object.hasOwn(SPECIAL, base) ? SPECIAL[base] : undefined, pair = itemColors[icon] ?? (special || IMPLEMENT.test(icon) ? ["#8d6038", "#5c3b24"] : undefined);
  const row = special ? [undefined, ...special] as const : worn ? CLOTHES.find(([k]) => k.test(icon)) : pair && ITEMS.find(([k]) => k.test(icon));
  let held: Held | undefined;
  if (row) {
    const m = new Maker(seedOf(id) % 997), a = tone(worn ? dyes[cloth?.cloth.dye ?? "undyed"].hex : pair[0]), b = worn ? against(a) : tone(pair[1]);
    row[2](m, a, b, icon);
    held = { model: finish(m, true), bearing: row[1], scale: SCALE[row[1]] };
  }
  made.set(id, held);
  return held;
}
const against = (a: Hue) => (a.getHSL({ h: 0, s: 0, l: 0 }).l > 0.4 ? blend(a, DARK, 0.6) : blend(a, LINEN, 0.6));
/** Resolve and mount the same object in the character lab and in the world. */
export function heldFor(key: string, art: (sprite: string) => Pixels | undefined) {
  const [name, style] = key.split("@");
  if (name.startsWith("icon:")) return heldItem(name.slice(5));
  const sprite = name.split("+")[0];
  return heldLoad(name, style, () => thing(sprite, art(sprite)));
}

export function carry(who: Person, key: string | undefined, held: Held | undefined) {
  if (who.held?.key === (held && key)) return;
  if (!held) return who.take();
  const mesh = modelGroup(held.model);
  mesh.scale.setScalar(held.scale ?? 1);
  who.take(key, mesh, held.bearing);
}

/** A prop on the move, by its sprite: a tool is gripped, a pail or basket slung, the rest in the arms at a size that fits there. */
export function heldLoad(sprite: string, style: string | undefined, model: () => Model): Held | undefined {
  const key = `${sprite}@${style ?? ""}`;
  if (made.has(key)) return made.get(key);
  const [name, goods, fill] = sprite.split("+"), tool = /(?:^|-)(hoe|sickle|spear|stick|axe|pick|spade|shovel|scythe|rake|pitchfork|digging-stick)(?:-|$)/.exec(name)?.[1], worn = style === "head" || style === "back" ? style : undefined;
  let held: Held | undefined;
  // The second hoe in the props is the one with a wooden blade, for people without metal.
  if (tool) held = heldItem(name.includes("digging-stick") ? "digging-stick" : /hoe-1/.test(name) ? "wooden-hoe" : tool);
  else if (/^study-propb?-amphora-\d+$/.test(name) && !worn) held = heldItem("amphora");
  else if (/basket/.test(name)) {
    const m = new Maker(seedOf(name) % 997), y = worn ? 0 : -0.33, r = worn ? 0.17 : 0.125, h = worn ? 0.17 : 0.12;
    wicker(m, r, h, tone("#b98f55"), y);
    if (!worn) handled(m, 0.118, y + h, tone("#8d6a3c"), 0.07);
    else if (worn === "head") m.ring(r * 0.64, 0.19, "#a75038", [0, -0.012, 0]);
    else for (const side of [-1, 1]) bent(m, [[side * 0.08, h, 0.14], [side * 0.16, h + 0.17, 0.26], [side * 0.18, h + 0.19, 0.34], [side * 0.2, 0.04, 0.41], [side * 0.11, 0.02, 0.11]], 0.018, LEATHER, HIDE);
    if (goods) packBasket(m, goods, fill, r, y + h);
    held = { model: finish(m, true), bearing: worn ?? "hang", scale: worn ? 1 : 1.2 };
  } else if (/bucket/.test(name) && !worn) held = heldItem("water-pail");
  else {
    const built = model(), box = new THREE.Box3(), size = new THREE.Vector3();
    for (const { geo } of built) { geo.computeBoundingBox(); box.union(geo.boundingBox!); }
    box.getSize(size);
    held = { model: built, bearing: worn ?? "arms", scale: Math.min(0.78, 0.4 / Math.max(size.x, size.z), 0.42 / size.y) * (worn === "head" ? 1.35 : 1) };
  }
  made.set(key, held);
  return held;
}
