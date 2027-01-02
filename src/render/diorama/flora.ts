import * as THREE from "three";
import type { BloomLook } from "../../content/ecology/flora";
import { ball, part, ring, tube } from "./clay";
import { barkOf, blade, clump, foliage, frond, greens, paddle, rock, spread, trunk, v3 } from "./leaves";
import { bodyColour, hash, palette, seedOf, toy, type Pixels } from "./pixels";

type Parts = THREE.BufferGeometry[];
export type Kind = "leaf" | "blade" | "crop" | "solid" | "afloat" | "flower" | "mound";
const C = (c: THREE.ColorRepresentation) => new THREE.Color(c);
const BUSH = /shrub|bush|scrub|heath|gorse|bramble|sage|broom|hazel|leafy|hedge|understory|juniper-low|maquis|thicket|tea|berry/;
export const isTree = (n: string) => /^(nature-|ecology-(fruit|berry|branches|acorns)|oak$|cypress$|acacia|palm|study-tree)/.test(n);

/** A bough from one point to another. */
function limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, bark: THREE.Color, sides = 7) {
  const d = b.clone().sub(a), l = d.length();
  return part(new THREE.CylinderGeometry(r1, r0, l, sides, 1), bark.clone().multiplyScalar(0.74), [0, 0, 0], [0, 0, 0], 1, 0.15, bark.clone().multiplyScalar(1.1)).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}
/** Stiff leaves standing out from one point all round, as a yucca or aloe holds them. */
export function rosette(at: THREE.Vector3, n: number, long: number, wide: number, up: number, low: THREE.Color, high: THREE.Color, gloss = 0.4, bend = 0.12): Parts {
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n, tilt = up + (1.32 - up) * t ** 0.85, b = paddle(long * (0.78 + 0.22 * Math.sin(Math.PI * t)), wide, bend, low, high, 0.3, gloss);
    return b.rotateX(tilt).rotateY(i * 2.39996).translate(at.x, at.y, at.z);
  });
}
/** A ribbed, round-headed column. */
function pillar(h: number, r: number, ribs: number, low: THREE.Color, high: THREE.Color) {
  const rows = 12, cols = ribs * 4, pos: number[] = [], colour: number[] = [], index: number[] = [], gloss: number[] = [], c = C(0);
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const t = j / rows, a = (i / cols) * Math.PI * 2, rib = Math.cos(a * ribs), cap = Math.min(1, ((1 - t) * h) / r), round = Math.sqrt(Math.max(0, 1 - (1 - cap) ** 2)), q = r * round * (0.86 + 0.14 * rib) * (0.86 + 0.14 * Math.min(1, t * 4));
    pos.push(Math.cos(a) * q, t * h, Math.sin(a) * q);
    c.copy(low).lerp(high, 0.25 + 0.4 * (rib * 0.5 + 0.5) + 0.35 * t);
    colour.push(c.r, c.g, c.b); gloss.push(0.35);
    if (j < rows && i < cols) { const k = j * (cols + 1) + i; index.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3)); g.setAttribute("gloss", new THREE.Float32BufferAttribute(gloss, 1));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}
/** The petals share one cupped surface, a darker throat and translucent tips. */
export function bloom(at: THREE.Vector3, r: number, petal: THREE.ColorRepresentation, heart: THREE.ColorRepresentation, n = 5, cup = 0.35): Parts {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], paint = C(petal), rim = paint.clone().lerp(C("#fff7db"), 0.24), throat = paint.clone().multiplyScalar(0.42);
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n, x = Math.cos(a), z = Math.sin(a), w = 2.65 / n, k = pos.length / 3;
    const point = (u: number, v: number, h: number, c: THREE.Color) => {
      pos.push(r * (x * u + z * v * w), r * (h + u * u * cup), r * (z * u - x * v * w));
      col.push(c.r, c.g, c.b);
    };
    point(0.04, 0, 0, throat);
    point(0.52, -0.7, 0.12, paint); point(0.52, 0, 0.03, paint); point(0.52, 0.7, 0.12, paint);
    point(0.84, -0.66, 0.04, rim); point(1, 0, -0.055, paint); point(0.84, 0.66, 0.04, rim);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5, k + 2, k + 5, k + 6, k + 2, k + 6, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("gloss", new THREE.BufferAttribute(new Float32Array(n * 7).fill(0.26), 1));
  g.setIndex(idx); g.computeVertexNormals();
  return [g.translate(at.x, at.y, at.z), part(ball(7, 5), heart, [at.x, at.y + r * 0.15, at.z], [0, 0, 0], [r * 0.28, r * 0.22, r * 0.28], 0.32)];
}
export function wildflower({ habit, petal, centre, size }: BloomLook, seed: number) {
  const h = (habit === "mat" ? 0.14 : habit === "spike" ? 0.55 : 0.38) * (1 + size * 0.24), low = C("#36502b"), high = C("#94b452");
  const out = clump(6, h * 0.48, 0.075, 0.046, 0.15, low, high, seed, 0.23);
  const top = v3(0.05, h, 0);
  if (habit !== "mat") out.push(limb(v3(0, 0, 0), top, 0.016, 0.01, low, 5));
  if (habit === "head") out.push(...bloom(top, 0.14 + size * 0.024, petal, centre, 6 + seed % 4));
  if (habit === "spike") for (let i = 0; i < 10; i++) {
    const a = i * 2.4, s = 0.062 - i * 0.003;
    out.push(part(ball(6, 4), petal, [0.05 + Math.sin(a) * s * 0.68, h - (9 - i) * h * 0.035, Math.cos(a) * s * 0.68], [0.7, a, 0], [s * 0.68, s, s * 0.72], 0.25, centre));
  }
  if (habit === "bell") for (const side of [-1, 1]) {
    const tip = v3(0.05 + side * 0.14, h * (0.86 + side * 0.12), 0);
    out.push(limb(top.clone().multiplyScalar(0.86 + side * 0.12), tip, 0.011, 0.008, low, 5),
      ...bloom(v3(0, 0, 0), 0.074, petal, centre, 5, 1.2).map((g) => g.rotateZ(-side * 2.38).translate(tip.x, tip.y, 0)));
  }
  if (habit === "mat" || habit === "umbel") for (let i = 0; i < 5; i++) {
    const a = i * 2.4, flat = habit === "mat", q = (flat ? 0.21 : 0.13) * Math.sqrt(i / 4);
    const tip = v3(Math.cos(a) * q + (flat ? 0 : top.x), h * (1 - q * 0.75), Math.sin(a) * q);
    if (i || flat) out.push(limb(top.clone().multiplyScalar(flat ? 0 : 0.7), tip, 0.009, 0.006, low, 5));
    out.push(...bloom(tip, flat ? 0.085 : 0.064, petal, centre));
  }
  return out;
}
/** Broad glossy leaves with a rib, in a low whorl: the big-leaved undergrowth of the tropics. */
function paddles(n: number, long: number, wide: number, up: number, low: THREE.Color, high: THREE.Color, y = 0, bend = 0.5, seed = 0): Parts {
  return Array.from({ length: n }, (_, i) => paddle(long * (0.8 + hash(i, seed, 3) * 0.35), wide, bend, low, high).rotateX(up * (0.55 + (i / n) * 0.8)).rotateY(i * 2.39996 + hash(i, seed) * 0.4).translate(0, y, 0));
}
type Make = (p: Pixels | undefined, seed: number, name: string, variant: number) => Parts;
/** Leaves flung out level on a few boughs: thorn trees, umbrella pines and cedars of Lebanon. */
const parasol = (o: { h: number; r: number; dark: string; light: string; bark: string; discs: number; thick: number; stem: number; leaf?: number; own?: boolean; /** All at one level, as if browsed or storm-cut. */ flat?: boolean }): Make => (p, seed) => {
  const [d, l] = o.own ? greens(p, o.dark, o.light) : [C(o.dark), C(o.light)], bark = C(o.bark), fork = v3(0.1, o.h * o.stem, 0), out: Parts = [];
  for (let i = 0; i < o.discs; i++) {
    const a = i * 2.39996 + seed, far = i ? o.r * (o.flat ? 0.58 + 0.12 * hash(i, seed) : 0.42 + 0.2 * hash(i, seed)) : 0, y = o.h * (o.flat ? (i ? 0.93 + hash(i, seed, 2) * 0.05 : 1) : i ? 0.84 + hash(i, seed, 2) * 0.12 : 1), at = v3(Math.cos(a) * far + 0.1, y, Math.sin(a) * far), k = o.r * (i ? 0.52 : 0.62) * (0.9 + hash(i, seed, 3) * 0.2);
    out.push(...foliage(at, [k, k * o.thick, k], o.leaf ?? 0.3, d, l, seed + i), limb(fork, at.clone().setY(y - k * o.thick * 0.5), 0.1, 0.045, bark));
  }
  // The heart that casts the shadow must come first.
  return [...out.slice(0, 1), limb(v3(0, 0, 0), fork, 0.2, 0.13, bark, 9), ...out.slice(1)];
};
const spires = (o: { h: number; r: number; tiers: number; from: number; dark: string; light: string; bark: string; stem?: number; thick?: number; leaf?: number; lean?: number; own?: boolean }): Make => (p, seed) => {
  const [d, l] = o.own === false ? [C(o.dark), C(o.light)] : greens(p, o.dark, o.light), H = o.h * (0.92 + hash(seed, 1) * 0.16), out = [trunk(H * 0.86, o.stem ?? 0.18, C(o.bark))];
  for (let i = 0; i < o.tiers; i++) { const t = i / (o.tiers - 1), r = o.r * (1 - t) ** 0.82 + 0.16; out.push(...foliage(v3(Math.sin(i * 2.1) * 0.06, H * (o.from + t * (0.97 - o.from)), Math.cos(i * 2.1) * 0.06), [r, H * (o.thick ?? 0.075), r], o.leaf ?? 0.42, d, l, seed + i, Math.round(60 + r * 115), 0.9)); }
  return out;
};
const blossom = (dark: string, light: string, under: [string, string], when: RegExp): Make => (p, seed, name) => {
  const flush = when.test(name) || !/-(autumn|bare|spring|summer)$/.test(name) && !when.source.includes("only"), [gd, gl] = greens(p, ...under), bark = C("#6e5648"), out: Parts = [], top = v3(0, 1.5, 0);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.39996, far = i ? 1.15 + hash(i, seed) * 0.35 : 0, at = v3(Math.cos(a) * far, i ? 2.75 + hash(i, seed, 2) * 0.6 : 3.7, Math.sin(a) * far), k = 0.95 + hash(i, seed, 3) * 0.25, leafy = !flush || i % 4 === 3;
    out.push(...foliage(at, [k, k * 0.66, k], 0.3, leafy ? gd : C(dark), leafy ? gl : C(light), seed + i), limb(top, at.clone().add(v3(0, -0.3, 0)), 0.1, 0.05, bark));
  }
  return [...out.slice(0, 1), limb(v3(0, 0, 0), top, 0.22, 0.15, bark, 9), ...out.slice(1)];
};
const palmTree = (o: { h: number; stem: number; lean: number; n: number; long: number; rise: number; dark: string; light: string; bark: string; fruit?: [string, string, number]; rings?: boolean }): Make => (_p, seed) => {
  const d = C(o.dark), l = C(o.light), bark = C(o.bark), H = o.h * (0.88 + hash(seed, 3) * 0.24), x = Math.sin(2.2) * o.lean, out = [trunk(H, o.stem, bark, o.lean)];
  if (o.rings) for (let i = 1; i < 13; i++) { const t = i / 13; out.push(part(ring(0.22, 9), bark.clone().multiplyScalar(0.62), [Math.sin(t * 2.2) * o.lean, t * H, 0], [Math.PI / 2, 0, 0], o.stem * (1.02 - t * 0.36), 0.1)); }
  for (let i = 0; i < o.n; i++) out.push(...frond(i * 2.39996, o.rise - (i / o.n) * 1.25 + hash(i, seed) * 0.12, o.long * (0.9 + hash(i, seed, 2) * 0.2), d, l).map((g) => g.translate(x, H - 0.06, 0)));
  if (o.fruit) for (let i = 0; i < o.fruit[2]; i++) { const a = i * 2.39996, r = 0.14 + (i % 3) * 0.05; out.push(part(ball(8, 6), i % 2 ? o.fruit[0] : o.fruit[1], [x + Math.cos(a) * r, H - 0.2 - (i % 4) * 0.09, Math.sin(a) * r], [0, 0, 0], o.fruit[2] > 9 ? 0.065 : 0.125, 0.6)); }
  return out;
};
/** Boughs that fork and fork again, each ending in a head of spikes. */
const heads = (o: { h: number; forks: number; bark: string; stem: number; low: string; high: string; long: number; wide: number; n: number; open: number }): Make => (_p, seed) => {
  const bark = C(o.bark), out: Parts = [];
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, l: number, r: number, left: number, id: number) => {
    const to = from.clone().addScaledVector(dir, l);
    out.push(limb(from, to, r, r * 0.76, bark, 8), part(ball(8, 6), bark, [to.x, to.y, to.z], [0, 0, 0], r * 0.8, 0.15));
    if (!left) return void out.push(...rosette(to, o.n, o.long, o.wide, 0.1, C(o.low), C(o.high), 0.35, 0.05));
    const n = left === o.forks ? 3 : 2;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + id * 1.7 + hash(id, i, seed % 997) * 1.2; grow(to, dir.clone().add(v3(Math.cos(a) * o.open, 0.12, Math.sin(a) * o.open)).normalize(), l * 0.72, r * 0.74, left - 1, id * 3 + i + 1); }
  };
  grow(v3(0, 0, 0), v3(0.05, 1, 0).normalize(), o.h, o.stem, o.forks, 1);
  return out;
};

const tree = {
  broad(name: string, p: Pixels | undefined, seed: number) {
    const [dark, light] = greens(p, "#1a5a34", "#74bd3c"), bark = barkOf(p), W = Math.min(5.2, Math.max(2.6, (p?.w ?? 96) / 16)) * 0.74, H = Math.min(7.6, Math.max(3.2, (p?.h ?? 104) / 16)) * 0.76, slim = /ginkgo|poplar|birch|aspen|beech|elm|alder|willow/.test(name);
    const lean = (hash(seed, 3) - 0.5) * 0.38, base = H * 0.44, out = [trunk(H * 0.76, 0.1 + W * 0.034, bark, lean)], lobes: [number, number, number, number][] = slim
      ? [[0, 0.98, 0, 0.22], [0.2, 0.74, 0.1, 0.25], [-0.21, 0.7, 0.05, 0.25], [0.04, 0.6, -0.2, 0.24], [0.02, 0.48, 0.2, 0.26], [0.22, 0.36, -0.06, 0.22], [-0.2, 0.34, -0.08, 0.22]]
      : [[0, 0.78, 0, 0.33], [0.29, 0.56, 0.08, 0.25], [-0.3, 0.54, 0.05, 0.26], [0.06, 0.5, 0.3, 0.25], [-0.06, 0.58, -0.28, 0.26], [0.22, 0.32, 0.24, 0.2], [-0.24, 0.32, 0.22, 0.2], [0.27, 0.34, -0.2, 0.2], [-0.26, 0.34, -0.2, 0.2]];
    for (const [i, [x, y, z, r]] of lobes.entries()) {
      const k = r * W * (0.88 + hash(i, seed, 3) * 0.26), dx = (hash(i, seed, 4) - 0.5) * 0.09;
      const at = v3((x + dx) * W + lean, base + (y + dx) * (H - base), z * W);
      out.push(...foliage(at, [k, k * 0.88, k], 0.24 + W * 0.039, dark, light.clone().lerp(dark, 0.28 * (1 - y)), seed + i));
      if (i > 0 && i < 5) out.push(limb(v3(lean, H * 0.37, 0), at, 0.12, 0.045, bark));
    }
    if (/fruit|apple|orange|citrus|plum|peach|persimmon|mulberry|fig|pomegranate/.test(name)) {
      const f = new THREE.Color(/orange|citrus|persimmon/.test(name) ? "#f58a1f" : "#e33b2e");
      for (let i = 0; i < 18; i++) { const d = spread(18, i); if (d.y > -0.6) out.push(part(ball(10, 8), f, [d.x * W * 0.5, base + (H - base) * 0.55 + d.y * (H - base) * 0.44, d.z * W * 0.5], [0, 0, 0], 0.13, 0.9)); }
    }
    return out;
  },
  bamboo(seed: number) {
    const out: THREE.BufferGeometry[] = [], dark = new THREE.Color("#2d7a3a"), light = new THREE.Color("#a8d455"), cane = new THREE.Color("#8fb84a");
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, x = Math.cos(a) * 0.2 * Math.sqrt(i), z = Math.sin(a) * 0.2 * Math.sqrt(i), h = 3.6 + hash(i, seed) * 1.6;
      for (let k = 0; k < 6; k++) out.push(part(tube(0.94, 1, 7), cane.clone().multiplyScalar(0.8 + (k % 2) * 0.14), [x, (k + 0.5) * (h / 6), z], [0, 0, 0], [0.055, h / 6, 0.055], 0.6), ...(k ? [part(ring(0.35, 7), "#d9dc8c", [x, k * (h / 6), z], [Math.PI / 2, 0, 0], 0.056, 0.4)] : []));
      out.push(...foliage(v3(x * 1.8, h * 0.82, z * 1.8), [0.5, h * 0.2, 0.5], 0.42, dark, light, seed + i, 34, 0.8));
    }
    return out;
  },
  bush(name: string, p: Pixels | undefined, seed: number) {
    const [dark, light] = greens(p, "#0f5040", "#4fae58"), r = Math.min(0.8, Math.max(0.42, (p ? Math.max(p.w, p.h) : 24) / 42)), out = foliage(v3(0, r * 0.74, 0), [r, r * 0.88, r], 0.32, dark, light, seed);
    if (/berry|bramble|holly/.test(name)) for (let i = 0; i < 12; i++) { const d = spread(12, i); if (d.y > -0.2) out.push(part(ball(8, 6), i % 3 ? "#d6304a" : "#7a2a8c", [d.x * r * 1.02, r * 0.72 + d.y * r * 0.9, d.z * r * 1.02], [0, 0, 0], 0.075, 0.9)); }
    if (/gorse|broom|heath/.test(name)) for (let i = 0; i < 18; i++) { const d = spread(18, i); if (d.y > 0) out.push(part(ball(6, 5), /heath/.test(name) ? "#c65bb0" : "#ffd23d", [d.x * r * 1.05, r * 0.75 + d.y * r * 0.92, d.z * r * 1.05], [0, 0, 0], 0.07, 0.4)); }
    return out;
  },
};
/** Every tree and shrub the world grows by name, in the shape it really has. First match wins. */
const SPECIES: [RegExp, Make, Kind?][] = [
  [/acacia|umbrella-tree/, parasol({ h: 4.5, r: 2.2, dark: "#3c5a1f", light: "#a9bf4a", bark: "#7a5a40", discs: 7, thick: 0.17, stem: 0.36, leaf: 0.25, flat: true })],
  [/sahel-thorn|mesquite/, parasol({ h: 2.7, r: 1.7, dark: "#4e5f2a", light: "#b3b865", bark: "#8a6c52", discs: 5, thick: 0.2, stem: 0.3, leaf: 0.2, flat: true })],
  [/stone-pine/, parasol({ h: 5.4, r: 2, dark: "#123f2b", light: "#5a9a45", bark: "#8d6650", discs: 5, thick: 0.42, stem: 0.62, leaf: 0.3 })],
  [/spreading-pine|cedar-lebanon|nature-cedar/, parasol({ h: 5, r: 2.4, dark: "#16463a", light: "#5a9c6a", bark: "#7d5a48", discs: 7, thick: 0.3, stem: 0.3, leaf: 0.33 })],
  [/shea|neem|sal$|teak/, parasol({ h: 4.4, r: 1.9, dark: "#27551f", light: "#8fb63d", bark: "#6f5a48", discs: 6, thick: 0.6, stem: 0.4, leaf: 0.38, own: true })],
  [/baobab/, (p, seed) => {
    const bark = C("#b59a8c"), [d, l] = greens(p, "#3d6b24", "#9cc24a"), prof = [[1.2, -0.1], [1.06, 0.25], [1.0, 0.9], [1.02, 1.7], [0.86, 2.6], [0.5, 3.3], [0.05, 3.5]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(18), 40), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = 1 + 0.045 * Math.cos(a * 5 + q.getY(i) * 0.6) * (1 - q.getY(i) / 4); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); }
    g.deleteAttribute("uv"); g.computeVertexNormals();
    const out: Parts = [];
    for (let i = 0; i < 9; i++) { const a = i * 2.39996, r = i ? 1.35 + hash(i, seed) * 0.5 : 0.1, y = i ? 3.9 + hash(i, seed, 2) * 0.7 : 4.7, tip = v3(Math.cos(a) * r, y, Math.sin(a) * r); out.push(...foliage(tip, [0.62, 0.34, 0.62], 0.26, d, l, seed + i), limb(v3(Math.cos(a) * 0.36, 3, Math.sin(a) * 0.36), tip.clone().add(v3(0, -0.12, 0)), 0.24, 0.06, bark)); }
    return [...out.slice(0, 1), part(g, bark.clone().multiplyScalar(0.74), [0, 0, 0], [0, 0, 0], 1, 0.2, bark.clone().multiplyScalar(1.12)), ...out.slice(1)];
  }],
  [/banyan|nature-fig|ceiba|ombu/, (p, seed, name) => {
    const tall = /ceiba/.test(name), low = /ombu/.test(name), bark = C(tall ? "#a7a08c" : "#8b7762"), [d, l] = greens(p, "#174f27", "#6fae3a"), H = tall ? 6.4 : low ? 3.4 : 4.3, out: Parts = [], W = tall ? 2.1 : 2.5;
    for (let i = 0; i < 9; i++) { const a = i * 2.39996, r = i ? W * (0.45 + 0.28 * hash(i, seed)) : 0, k = W * (0.4 + hash(i, seed, 3) * 0.1); out.push(...foliage(v3(Math.cos(a) * r, H * (i ? 0.86 + 0.1 * hash(i, seed, 2) : 1.04), Math.sin(a) * r), [k, k * 0.7, k], 0.42, d, l, seed + i)); }
    const stem = [trunk(H * 0.9, low ? 0.6 : 0.42, bark)];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.0472 + hash(i, seed, 11) * 0.4, reach = (tall ? 1.28 : 0.92) * (0.76 + hash(i, seed, 10) * 0.38);
      const root = part(new THREE.CylinderGeometry(0.55, 1, 1, 8, 5), bark.clone().multiplyScalar(0.54), [0, 0.45, 0], [0, 0, 0], [0.19, 1.1, 1], 0.16, bark), p = root.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const t = (p.getY(j) + 0.1) / 1.1;
        p.setXYZ(j, p.getX(j), p.getY(j) * (tall ? 1.84 : 1.16), 0.19 + (p.getZ(j) + 1) * (0.05 + reach * 0.42 * (1 - t) ** 2));
      }
      root.computeVertexNormals(); stem.push(root.rotateY(a));
    }
    if (/banyan|fig/.test(name)) for (let i = 0; i < 12; i++) { const a = i * 2.39996 + 0.5, r = 0.75 + hash(i, seed, 5) * 1.35, x = Math.cos(a) * r, z = Math.sin(a) * r; stem.push(limb(v3(x, -0.05, z), v3(x * 0.92, H * 0.8, z * 0.92), 0.075 + hash(i, seed, 6) * 0.05, 0.04, bark, 6)); }
    return [...out.slice(0, 1), ...stem, ...out.slice(1)];
  }],
  [/mangrove|pandanus/, (p, seed, name) => {
    const screw = /pandanus/.test(name), bark = C(screw ? "#a08a6a" : "#7b5b49"), [d, l] = greens(p, "#1d5a2c", "#7dbb45"), out: Parts = [], H = screw ? 2.6 : 2.9;
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + hash(i, seed) * 0.4, r = 0.75 + hash(i, seed, 2) * 0.35, mid = v3(Math.cos(a) * r * 0.72, 0.62, Math.sin(a) * r * 0.72); out.push(limb(v3(Math.cos(a) * r, -0.3, Math.sin(a) * r), mid, 0.045, 0.055, bark, 6), limb(mid, v3(Math.cos(a) * 0.08, 1.15, Math.sin(a) * 0.08), 0.055, 0.075, bark, 6)); }
    out.push(limb(v3(0, 1, 0), v3(0.12, H * 0.86, 0), 0.15, 0.11, bark));
    if (screw) { for (const [x, y, z] of [[0.12, H, 0], [0.75, H * 0.88, 0.3], [-0.6, H * 0.92, 0.35], [0.05, H * 0.9, -0.7]]) out.push(limb(v3(0.1, H * 0.62, 0), v3(x, y, z), 0.09, 0.07, bark), ...rosette(v3(x, y, z), 22, 1.15, 0.12, 0.25, d, l, 0.5, 0.4)); return out; }
    const crown: Parts = []; for (let i = 0; i < 7; i++) { const a = i * 2.39996, r = i ? 0.85 : 0; crown.push(...foliage(v3(Math.cos(a) * r, H * (i ? 0.92 : 1.12), Math.sin(a) * r), [0.8, 0.56, 0.8], 0.3, d, l, seed + i)); }
    return [...crown.slice(0, 1), ...out, ...crown.slice(1)];
  }],
  [/birch|aspen/, (p, seed) => {
    const [d, l] = greens(p, "#3a7a35", "#b7d95a"), out: Parts = [], stems: Parts = [];
    for (const [k, [x, z, lean, H]] of ([[0, 0, 0.15, 5.4], [0.42, 0.18, 0.5, 4.5]] as const).entries()) {
      const at = (t: number) => v3(x + Math.sin(t * 2.2) * lean, t * H, z);
      stems.push(trunk(H * 0.94, 0.11, C("#f3efe6"), lean).translate(x, 0, z));
      for (let i = 0; i < 11; i++) { const q = at((i + 0.6 + hash(i, seed + k)) / 14); stems.push(part(tube(1, 1, 8), "#2f2a2a", [q.x + 0.012, q.y, q.z + 0.03], [0, i * 1.9, 0], [0.098 - i * 0.003, 0.02 + hash(i, seed, 4) * 0.03, 0.082 - i * 0.003], 0.2)); }
      for (let i = 0; i < 6; i++) { const t = 0.46 + i * 0.105, q = at(t), a = i * 2.4 + k, r = 0.72 * Math.sin(Math.PI * (0.22 + i * 0.13)) + 0.12; out.push(...foliage(v3(q.x + Math.cos(a) * 0.32, q.y, q.z + Math.sin(a) * 0.32), [r, r * 0.86, r], 0.21, d, l, seed + i + k * 9, Math.round(r * 170), 0.6)); }
    }
    return [...out.slice(0, 1), ...stems, ...out.slice(1)];
  }],
  [/willow|casuarina|tamarisk/, (p, seed, name) => {
    const [d, l] = greens(p, "#3f7a35", "#b9d65c"), wispy = !/willow/.test(name), H = wispy ? 3.1 : 3.9, W = wispy ? 1.1 : 1.75, out = foliage(v3(0, H, 0), [W * 0.86, 0.85, W * 0.86], 0.36, d, l, seed), stem = trunk(H, 0.24, C("#77604a"), 0.2);
    // Withies hang in a curtain, longest at the back of the crown.
    for (let i = 0; i < (wispy ? 70 : 170); i++) { const a = i * 2.39996, r = W * (0.62 + 0.42 * hash(i, seed)), y = H + 0.25 - r * 0.34, long = (wispy ? 1.2 : 2.3) * (0.7 + hash(i, seed, 2) * 0.42); out.push(blade(0, 0, long, wispy ? 0.09 : 0.13, 0.2, 0, l.clone().lerp(d, 0.1), d.clone().lerp(l, 0.35 + hash(i, seed, 3) * 0.5), 0.35, 5, 0.5).rotateX(Math.PI - 0.22).rotateY(a).translate(Math.sin(a) * r, y, Math.cos(a) * r)); const n = out[out.length - 1].attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, Math.sin(a) * 0.72, 0.62, Math.cos(a) * 0.72); }
    return [out[0], stem, ...out.slice(1)];
  }],
  [/eucalyptus/, (p, seed) => {
    const [d, l] = greens(p, "#3d6a50", "#a3bf84"), bark = C("#e3d3c0"), out: Parts = [], stem = [limb(v3(0, 0, 0), v3(0.12, 2.2, 0), 0.22, 0.17, bark, 10)];
    for (let i = 0; i < 7; i++) { const a = i * 2.39996, r = 0.7 + hash(i, seed) * 0.8, tip = v3(Math.cos(a) * r, 3.9 + hash(i, seed, 2) * 1.6, Math.sin(a) * r); stem.push(limb(v3(0.12, 2.1, 0), tip, 0.13, 0.05, i % 3 ? bark : C("#c9a68c"))); out.push(...foliage(tip.clone().add(v3(0, 0.2, 0)), [0.72, 0.4, 0.72], 0.32, d, l, seed + i, 0, 0.9)); }
    return [...out.slice(0, 1), ...stem, ...out.slice(1)];
  }],
  [/jacaranda/, blossom("#5a3fb0", "#c3a6ff", ["#2b6a34", "#86b84a"], /spring|summer/)],
  [/flamboyant/, blossom("#b3211a", "#ff7d3b", ["#1f5f2c", "#7fbb45"], /summer|spring/)],
  [/cherry|plum|peach|almond/, blossom("#d9709a", "#ffd9e6", ["#2f6a38", "#8cc24e"], /spring|only/)],
  [/protea/, (_p, seed) => [...foliage(v3(0, 0.5, 0), [0.62, 0.5, 0.62], 0.24, C("#3f6b4a"), C("#a9bf8a"), seed), ...[0, 1, 2, 3, 4].flatMap((i) => { const a = i * 1.257, at = v3(Math.cos(a) * 0.36, 0.92, Math.sin(a) * 0.36); return [...rosette(at, 11, 0.24, 0.08, 0.12, C("#b23a62"), C("#ffb3c4"), 0.4, 0.02), part(ball(8, 6), "#fff0dc", [at.x, at.y + 0.08, at.z], [0, 0, 0], 0.08, 0.3)]; })]],
  [/olive|polylepis/, (_p, seed, name) => {
    const red = /polylepis/.test(name), bark = C(red ? "#93583f" : "#8d8070"), d = C(red ? "#35603a" : "#4d6b4c"), l = C(red ? "#8fae5c" : "#b8c79c"), out: Parts = [], stem: Parts = [];
    for (const [i, [x, y, z]] of ([[0, 2.9, 0], [0.85, 2.3, 0.2], [-0.8, 2.4, 0.3], [0.2, 2.2, 0.85], [-0.15, 2.35, -0.8]] as const).entries()) { const tip = v3(x, y, z), knee = v3(x * 0.55 + (i % 2 ? 0.16 : -0.14), 1.05 + i * 0.05, z * 0.5); out.push(...foliage(tip, [0.82, 0.6, 0.82], 0.23, d, l, seed + i)); stem.push(limb(v3((i - 2) * 0.05, 0, (i % 2) * 0.1), knee, 0.2, 0.13, bark), limb(knee, tip.clone().add(v3(0, -0.2, 0)), 0.13, 0.05, bark)); }
    return [...out.slice(0, 1), ...stem, ...out.slice(1)];
  }],
  [/araucaria/, (_p, seed) => {
    const bark = C("#8a7466"), d = C("#154a33"), l = C("#5fa352"), H = 6.6, out = [trunk(H, 0.2, bark)];
    for (let t = 0; t < 4; t++) { const y = H * (0.66 + t * 0.105), r = 1.75 - t * 0.38, n = 9 - t; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + t * 0.5, tip = v3(Math.cos(a) * r, y + 0.42, Math.sin(a) * r); out.push(limb(v3(0, y, 0), tip, 0.05, 0.03, bark, 5), ...foliage(tip, [0.34, 0.24, 0.34], 0.2, d, l, seed + i + t * 11, 44)); } }
    return out;
  }],
  [/redwood|sequoia/, spires({ h: 10.5, r: 1.7, tiers: 8, from: 0.36, dark: "#0f3f2e", light: "#4b9450", bark: "#8a5844", stem: 0.44, thick: 0.06, own: false })],
  [/larch/, spires({ h: 6.4, r: 1.35, tiers: 7, from: 0.2, dark: "#3f7a35", light: "#b5cf52", bark: "#80604a", thick: 0.05, leaf: 0.3 })],
  [/spruce|fir|hemlock/, spires({ h: 7, r: 1.65, tiers: 7, from: 0.15, dark: "#0c3b33", light: "#3f8d5c", bark: "#5f4638", own: false })],
  [/sugi|red-cedar|ahuehuete|hinoki/, spires({ h: 7.4, r: 1.45, tiers: 8, from: 0.2, dark: "#123f2d", light: "#4f9348", bark: "#94553b", stem: 0.28 })],
  [/cypress|poplar/, spires({ h: 6.6, r: 0.62, tiers: 9, from: 0.1, dark: "#17462e", light: "#5f9f45", bark: "#6e543f", thick: 0.09, leaf: 0.3 })],
  [/yew|juniper/, spires({ h: 3.2, r: 1.15, tiers: 5, from: 0.2, dark: "#173f30", light: "#5b8f5a", bark: "#7a4a3a", thick: 0.13, leaf: 0.26 })],
  [/pine|conifer/, spires({ h: 6.4, r: 1.5, tiers: 6, from: 0.32, dark: "#124234", light: "#4f9a58", bark: "#94603f", thick: 0.09 })],
  [/date/, palmTree({ h: 4.8, stem: 0.24, lean: 0.12, n: 20, long: 1.75, rise: 1.15, dark: "#3a6646", light: "#a8bf74", bark: "#8d6b48", fruit: ["#c9702a", "#e8a23e", 30], rings: true })],
  [/coconut/, palmTree({ h: 5.4, stem: 0.16, lean: 1.05, n: 15, long: 2.05, rise: 0.95, dark: "#17602e", light: "#86c943", bark: "#b0977a", fruit: ["#7a4e28", "#6d9a38", 6], rings: true })],
  [/oil-palm/, palmTree({ h: 3.6, stem: 0.34, lean: 0.1, n: 20, long: 1.9, rise: 1.05, dark: "#1c5a2c", light: "#79b13f", bark: "#6a4f3a", fruit: ["#c2341f", "#3a1a16", 22] })],
  [/doum/, (_p, seed) => { const bark = C("#9a7a5a"), out: Parts = [limb(v3(0, 0, 0), v3(0, 1.7, 0), 0.2, 0.17, bark)]; for (const [x, z, y] of [[0.8, 0.1, 3.3], [-0.75, 0.25, 3.6], [0.05, -0.6, 4]]) { const tip = v3(x, y, z); out.push(limb(v3(0, 1.6, 0), tip, 0.15, 0.12, bark)); for (let i = 0; i < 9; i++) { const a = i * 2.4, up = 0.5 + (i / 9) * 1.1; for (let k = -3; k <= 3; k++) out.push(blade(0, 0, 0.62, 0.11, 0.1, 0, C("#35663a"), C("#a9c267"), 0.4, 3).rotateZ(k * 0.26).translate(0, 0.42, 0).rotateX(up).rotateY(a).translate(tip.x, tip.y, tip.z)); } } void seed; return out; }],
  [/palm/, palmTree({ h: 4.6, stem: 0.16, lean: 0.5, n: 14, long: 1.95, rise: 0.95, dark: "#17602e", light: "#86c943", bark: "#a98c66", rings: true })],
  [/tree-fern|cycad/, (_p, seed) => { const H = 2.5, d = C("#1c5f30"), l = C("#8ccf52"), out = [trunk(H, 0.17, C("#4e3a2c"), 0.12)]; for (let i = 0; i < 15; i++) out.push(...frond(i * 2.39996, 0.62 - (i / 15) * 0.6, 1.6 + hash(i, seed) * 0.25, d, l).map((g) => g.translate(0.1, H, 0))); return out; }],
  [/banana|enset|plantain/, (_p, seed, name) => {
    const wide = /enset/.test(name), stalk = C(wide ? "#8f5a4a" : "#8fae4c"), out: Parts = [part(tube(0.66, 1, 10), stalk.clone().multiplyScalar(0.7), [0, 0.6, 0], [0, 0, 0], [wide ? 0.3 : 0.17, 1.25, wide ? 0.3 : 0.17], 0.45, stalk)];
    out.push(...paddles(9, wide ? 2.2 : 1.9, wide ? 0.72 : 0.56, 0.62, C("#1c6e2f"), C("#9bd84c"), 1.1, 0.62, seed));
    if (!wide) { for (let i = 0; i < 16; i++) { const a = i * 1.05, y = 1.12 - Math.floor(i / 6) * 0.13; out.push(part(ball(8, 6), i % 5 ? "#ffd23e" : "#c7d14a", [0.36 + Math.cos(a) * 0.1, y, 0.1 + Math.sin(a) * 0.1], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], [0.04, 0.095, 0.04], 0.6)); } out.push(part(ball(9, 7), "#8a2d5c", [0.4, 0.68, 0.1], [0, 0, 0], [0.075, 0.13, 0.075], 0.6)); }
    return out;
  }],
  [/joshua/, heads({ h: 0.95, forks: 3, bark: "#8a6e55", stem: 0.17, low: "#4a6b3a", high: "#b9c77c", long: 0.62, wide: 0.1, n: 30, open: 0.78 }), "solid"],
  [/quiver/, heads({ h: 1.25, forks: 3, bark: "#d9b074", stem: 0.26, low: "#3f7a6a", high: "#a9d0ac", long: 0.62, wide: 0.15, n: 18, open: 0.66 }), "solid"],
  [/candelabra/, (_p, seed) => { const d = C("#2c6a3c"), l = C("#86bb5f"), out: Parts = [limb(v3(0, 0, 0), v3(0, 1.3, 0), 0.2, 0.17, C("#8a7a5e"))]; for (let i = 0; i < 14; i++) { const a = i * 2.39996, r = 0.25 + (i / 14) * 0.95, h = 2.1 - r * 0.62 + hash(i, seed) * 0.3, foot = v3(Math.cos(a) * r, 1.35 + r * 0.28, Math.sin(a) * r); out.push(limb(v3(0, 1.2, 0), foot, 0.11, 0.09, d, 6), pillar(h, 0.1, 4, d, l).translate(foot.x, foot.y - 0.05, foot.z)); } return out; }, "solid"],
  [/saguaro|columnar/, (_p, seed, name) => {
    const d = C("#256043"), l = C("#86b866"), many = /columnar/.test(name), out: Parts = [];
    if (many) { for (let i = 0; i < 8; i++) { const a = i * 2.39996, r = Math.sqrt(i) * 0.2, h = 2.9 - r * 1.7 + hash(i, seed) * 0.5; out.push(pillar(h, 0.17, 7, d, l).translate(Math.cos(a) * r, 0, Math.sin(a) * r)); } return out; }
    const H = 3.6 + hash(seed, 2) * 0.8; out.push(pillar(H, 0.31, 11, d, l));
    for (const [s, y, up] of [[1, 1.35, 1.35], [-1, 1.8, 1.05], ...(hash(seed, 5) > 0.5 ? [[0.2, 2.2, 0.8]] : [])]) { const x = s * 0.72; out.push(limb(v3(0, y, 0), v3(x, y + 0.12, 0.05), 0.16, 0.18, d.clone().lerp(l, 0.4), 9), part(ball(10, 8), d.clone().lerp(l, 0.4), [x, y + 0.12, 0.05], [0, 0, 0], 0.185, 0.35), pillar(up, 0.19, 8, d, l).translate(x, y + 0.08, 0.05)); }
    for (let i = 0; i < 5; i++) out.push(...bloom(v3(Math.cos(i * 1.257) * 0.17, H - 0.03, Math.sin(i * 1.257) * 0.17), 0.09, "#fff7ea", "#ffd34d"));
    return out;
  }, "solid"],
  [/prickly|nopal/, (_p, seed) => {
    const out: Parts = [], d = C("#2f7a4a"), l = C("#9ccb6a");
    const pad = (at: THREE.Vector3, tilt: number, turn: number, size: number, left: number, id: number) => { const up = v3(Math.sin(tilt) * Math.cos(turn), Math.cos(tilt), Math.sin(tilt) * Math.sin(turn)), mid = at.clone().addScaledVector(up, size * 0.86); out.push(part(ball(14, 10), d, [0, 0, 0], [0, 0, 0], [size * 0.72, size, size * 0.2], 0.35, l).rotateY(turn + id).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), up)).translate(mid.x, mid.y, mid.z)); const tip = at.clone().addScaledVector(up, size * 1.7); if (left) for (const s of [-1, 1]) pad(tip.clone().add(v3(s * size * 0.2, -size * 0.1, 0)), tilt * 0.6 + s * (0.42 + hash(id, s + 2, seed % 97) * 0.2), turn + s * 0.5, size * 0.82, left - 1, id * 2 + (s > 0 ? 1 : 0)); else out.push(part(ball(8, 6), hash(id, 3, seed % 97) > 0.4 ? "#d9365a" : "#ffcf3d", [tip.x, tip.y + 0.02, tip.z], [0, 0, 0], [0.06, 0.09, 0.06], 0.6)); };
    pad(v3(0, -0.05, 0), 0.1, 0, 0.62, 3, 1); pad(v3(0.25, -0.05, 0.18), 0.75, 0.5, 0.5, 2, 40);
    return out;
  }, "solid"],
  [/grass-tree/, (_p, seed) => { const tip = v3(0.06, 1.25, 0), out: Parts = [trunk(1.3, 0.2, C("#33291f"), 0.06), limb(tip, v3(0.1, 3.1, 0), 0.05, 0.035, C("#9b7a48"), 6), part(tube(0.8, 1, 8), "#c9a86a", [0.1, 2.75, 0], [0, 0, 0], [0.075, 0.9, 0.075], 0.2)]; for (let i = 0; i < 130; i++) out.push(blade(0, 0, 1.15 + hash(i, seed) * 0.25, 0.035, 0.75, 0, C("#2f6238"), C("#a5c667"), 0.35, 4).rotateX(0.2 + (i / 130) * 1.25).rotateY(i * 2.39996).translate(tip.x, tip.y, tip.z)); return out; }],
  [/agave|maguey/, (_p, seed) => rosette(v3(0, 0.03, 0), 26, 0.86 + hash(seed, 1) * 0.2, 0.24, 0.12, C("#5b8f80"), C("#c3dccb"), 0.35, 0.1), "solid"],
  [/cactus|euphorbia/, (_p, seed) => [pillar(0.62, 0.34, 13, C("#2d6b41"), C("#93c26c")), pillar(0.4, 0.22, 11, C("#2d6b41"), C("#93c26c")).translate(0.46, 0, 0.14), ...bloom(v3(0, 0.6, 0), 0.12, seed % 2 ? "#ff6fa5" : "#ffd34d", "#fff3c4", 7)], "solid"],
  [/woodland-fern|bracken/, (_p, seed) => {
    const out: Parts = [], n = 6 + seed % 3;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      out.push(...frond(i * 2.39996 + hash(i, seed) * 0.35, 1.45 - t * 0.82, 0.58 + hash(i, seed, 2) * 0.3, C("#30502c"), C("#aabd58").lerp(C("#75974e"), t)));
    }
    return out;
  }],
  [/tropical-ginger/, (_p, seed) => [...paddles(9, 0.86, 0.36, 0.7, C("#0f5a35"), C("#5fbf57"), 0.02, 0.45, seed), ...(seed % 3 ? [0, 1, 2].flatMap((i) => { const a = i * 2.2 + seed, at = v3(Math.cos(a) * 0.24, 0.5 + i * 0.07, Math.sin(a) * 0.24); return [...bloom(at, 0.17, seed % 2 ? "#ff8a78" : "#ffb0c0", "#ffd84a"), part(tube(0.5, 1, 6), "#ffd84a", [at.x, at.y + 0.11, at.z], [0.25, 0, 0.2], [0.016, 0.16, 0.016], 0.4)]; }) : [limb(v3(0, 0, 0), v3(0.03, 0.72, 0), 0.03, 0.03, C("#4d8a3a"), 6), ...rosette(v3(0.03, 0.7, 0), 16, 0.2, 0.08, 0.1, C("#a81f2c"), C("#ff6a4a"), 0.6, 0.02)])]],
  [/sagebrush|lavender/, (_p, seed) => [...[[0, 0.26, 0, 0.36], [0.3, 0.19, 0.12, 0.25], [-0.26, 0.2, 0.16, 0.26], [0.04, 0.18, -0.28, 0.24]].flatMap(([x, y, z, k], i) => foliage(v3(x, y, z), [k, k * 0.8, k], 0.12, C("#7f9387"), C("#c9d3bc"), seed + i, Math.round(k * 210))), ...Array.from({ length: 16 }, (_, i) => blade(Math.cos(i * 2.4) * 0.24, Math.sin(i * 2.4) * 0.24, 0.66 + hash(i, seed) * 0.16, 0.035, 0.12, i, C("#7d8f7a"), C(seed % 2 ? "#e6d98a" : "#b9a0dc"), 0.2, 2))]],
  [/flowering-heath|low-heath/, (_p, seed, name) => { const out = foliage(v3(0, 0.16, 0), [0.52, 0.24, 0.52], 0.13, C("#2c5538"), C("#7fa457"), seed, 190); if (/flowering/.test(name)) for (let i = 0; i < 46; i++) { const d = spread(46, i); if (d.y > 0.05) out.push(part(ball(6, 5), i % 3 ? "#c768bd" : "#eaa9dd", [d.x * 0.54, 0.17 + d.y * 0.27, d.z * 0.54], [0, 0, 0], [0.036, 0.05, 0.036], 0.3)); } else for (let i = 0; i < 12; i++) { const d = spread(12, i); if (d.y > 0) out.push(part(ball(6, 5), "#c23a45", [d.x * 0.5, 0.18 + d.y * 0.24, d.z * 0.5], [0, 0, 0], 0.034, 0.8)); } return out; }],
  [/dry-(thorn-)?scrub/, (_p, seed, name) => {
    const out: Parts = [], bark = C("#8b7355"), low = C("#5f6636"), high = C("#bcba7a");
    const size = /small/.test(name) ? 0.55 : /medium/.test(name) ? 0.78 : 1;
    for (let i = 0; i < 6 + seed % 3; i++) {
      const a = i * 2.4, reach = 0.32 + 0.26 * hash(i, seed, 1), k = 0.17 + 0.11 * hash(i, seed, 2);
      const tip = v3(Math.cos(a) * reach, 0.32 + hash(i, seed) * 0.45, Math.sin(a) * reach);
      out.push(limb(v3(0, 0, 0), tip, 0.027, 0.012, bark, 5), ...foliage(tip, [k, k * 0.7, k], 0.12, low, high, seed + i, 32));
    }
    out.push(...foliage(v3(0, 0.34, 0), [0.34, 0.24, 0.34], 0.13, low, high, seed + 40, 70));
    return out.map((g) => g.scale(size, size, size));
  }],
  [/grass-tuft|tussock|nature-grass|sedge|bunchgrass/, (_p, seed, name, variant) => {
    // Low grazed clumps, a few upright stalks, then the fans drooping as seed sets.
    const dry = /dry/.test(name), bunch = /bunchgrass|sedge/.test(name), low = C(dry ? "#71512b" : "#34502d");
    const form = variant % 3, high = C((dry ? ["#ccb775", "#f0d492", "#dba567"] : ["#93b45c", "#b9c962", "#a2bb66"])[form]);
    const parts: Parts = [], n = (bunch ? 21 : 13) + seed % 6;
    const height = [0.45, 0.86, 0.68][form] * (bunch ? 1.18 : 1);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + hash(i, seed, 1) * 0.33, t = Math.sqrt((i + 0.5) / n), j = hash(i, seed, 7);
      const r = t * (form === 1 ? 0.15 : 0.23), h = height * (0.87 + j * 0.44 - t * 0.32);
      const lean = (0.05 + t * 0.31 + j * 0.1) * [1, 0.78, 1.26][form], tip = high.clone().lerp(low, hash(i, seed, 5) * 0.4);
      parts.push(blade(Math.cos(a) * r, Math.sin(a) * r, h, 0.056 + hash(i, seed, 8) * 0.05, lean, Math.PI / 2 - a + (j - 0.5) * 1.26, low, tip, 0.25, 3, 1.22));
    }
    const heads = form === 0 || (!dry && form !== 1) ? 0 : (form === 1 ? 4 : 2) + (bunch ? 2 : 0);
    for (let i = 0; i < heads; i++) {
      const a = i * 2.4, h = height * (1.12 + 0.25 * hash(i, seed)), bend = (form === 1 ? 0.17 : 0.4) + hash(i, seed, 3) * 0.18;
      const x = Math.cos(a), z = Math.sin(a), knee = v3(x * bend * 0.29, h * 0.62, z * bend * 0.29), tip = v3(x * bend, h, z * bend);
      const tilt = Math.atan2(bend * 0.71, h * 0.38), plume = part(ball(5, 4), dry ? "#b77938" : "#b49e51", [0, 0, 0], [0, 0, 0], [0.034, 0.114, 0.034], 0.18, "#fae4b2");
      parts.push(limb(v3(0, 0, 0), knee, 0.013, 0.011, high, 4), limb(knee, tip, 0.011, 0.009, high, 4), plume.rotateZ(-tilt).rotateY(-a).translate(tip.x, tip.y, tip.z));
    }
    return parts;
  }, "blade"],
];

/** The model for a plant or stone the 2D world names by its sprite. */
export function plantMould(name: string, p: Pixels | undefined, variant: number, tone?: THREE.Color): { parts: Parts; mat: Kind } | undefined {
  const seed = (seedOf(name) + variant * 977) % 100000;
  if (!/-bare$|dead|snag|stump|logs?$|rock|boulder/.test(name)) for (const [q, make, kind] of SPECIES) if (q.test(name)) return { parts: make(p, seed, name, variant), mat: kind ?? "leaf" };
  // The game replaces a cut plant with its remains. Handle these before the general "nature-" tree rule.
  if (name === "nature-stubble") return { parts: clump(17, 0.17, 0.05, 0.31, 0.06, C("#796037"), C("#dfcb81"), seed, 0.16, 2), mat: "blade" };
  if (name === "nature-cut-stems" || name === "nature-cut-thorns") {
    const dry = name.endsWith("thorns");
    return { parts: Array.from({ length: 7 }, (_, i) => {
      const a = i * 2.4, h = 0.12 + hash(i, seed) * 0.14;
      return part(tube(0.72, 1, 5), dry ? "#785744" : "#5c6537", [0, h * 0.5, 0], [0, 0, 0], [0.035, h, 0.035], 0.13, dry ? "#c5a273" : "#afb46a")
        .rotateX(i * 0.12).rotateY(a).translate(0.15 * Math.sin(a), 0, 0.15 * Math.cos(a));
    }), mat: "solid" };
  }
  if (name === "nature-furrow") return { parts: [-1, 0, 1].map((i) => part(ball(10, 6), "#71432f", [i * 0.27, 0, 0], [0, 0, 0], [0.17, 0.11, 0.45], 0.12, "#ab754c")), mat: "solid" };
  if (name === "nature-rubble") return { parts: Array.from({ length: 5 }, (_, i) => {
    const a = i * 2.4, size = 0.09 + hash(i, seed) * 0.09;
    return rock(seed + i, tone ?? C("#a79e8a")).scale(size, size, size).translate(Math.sin(a) * 0.24, size * 0.24, Math.cos(a) * 0.24);
  }), mat: "solid" };
  if (/reed|cattail|papyrus|bulrush|cane$|cane-bare/.test(name)) return { parts: [...clump(12, 1.5, 0.1, 0.34, 0.24, C(/bare/.test(name) ? "#8f6c34" : "#3f7a35"), C(/bare/.test(name) ? "#e6cd8c" : "#b5cc5a"), seed), ...[0, 1, 2].map((i) => part(tube(), "#7a4a22", [Math.cos(i * 2.1) * 0.16, 1.35 + i * 0.1, Math.sin(i * 2.1) * 0.16], [0, 0, 0], [0.045, 0.26, 0.045], 0.3))], mat: "crop" };
  if (/fern|bracken|greens|roots|herb|nettle|seedling|sprout|grazing|clover/.test(name)) {
    const [d, l] = greens(p, "#1d6b30", "#79c04a");
    return { parts: clump(11, /fern|bracken/.test(name) ? 0.75 : 0.4, 0.17, 0.2, 0.34, d, l, seed, 0.4, 4), mat: "blade" };
  }
  if (/branches|sticks|kindling/.test(name)) return { parts: Array.from({ length: 7 }, (_, i) => part(tube(0.7, 1, 7), i % 2 ? "#8a5d38" : "#a87546", [Math.cos(i * 2.4) * 0.1, 0.07 + i * 0.035, Math.sin(i * 2.4) * 0.1], [0, i * 1.1, Math.PI / 2 + (hash(i, seed) - 0.5) * 0.3], [0.045, 0.85 + hash(i, seed, 2) * 0.4, 0.045], 0.12)), mat: "solid" };
  if (/acorn/.test(name)) return { parts: Array.from({ length: 6 }, (_, i) => part(ball(9, 7), i % 3 ? "#b5763a" : "#7f9a3c", [Math.cos(i * 2.4) * 0.2, 0.06, Math.sin(i * 2.4) * 0.2], [0, i, 0.6], [0.07, 0.09, 0.07], 0.7)), mat: "solid" };
  if (/fungi|mushroom/.test(name)) return { parts: [0, 1, 2].flatMap((i) => { const s = 0.75 + hash(i, seed) * 0.5, x = Math.cos(i * 2.2) * 0.17, z = Math.sin(i * 2.2) * 0.17; return [part(tube(0.8, 1), "#f3e6cf", [x, 0.09 * s, z], [0, 0, 0], [0.05 * s, 0.18 * s, 0.05 * s], 0.4), part(new THREE.SphereGeometry(1, 12, 6, 0, 7, 0, 1.6), i ? "#d9583b" : "#c98a4b", [x, 0.15 * s, z], [0, 0, 0], [0.14 * s, 0.12 * s, 0.14 * s], 0.8)]; }), mat: "solid" };
  if (/^rock$|nature-(rock|boulder|stone|outcrop|pebble)|boulder/.test(name)) {
    const c = (p ? toy(bodyColour(p), 1.05, 1.05) : new THREE.Color("#9b9a94")).lerp(tone ?? new THREE.Color(), tone ? 0.85 : 0), big = Math.min(1.5, Math.max(0.42, (p?.w ?? 20) / 36));
    return { parts: [rock(seed, c).scale(big * 0.66, big * 0.66, big * 0.6).translate(0, big * 0.22, 0), rock(seed + 5, c).scale(big * 0.3, big * 0.3, big * 0.3).translate(big * 0.55, big * 0.08, big * 0.2)], mat: "solid" };
  }
  if (/^log$|nature-log|fallen/.test(name)) return { parts: [part(tube(1, 1, 12), "#8a5c37", [0, 0.2, 0], [0, 0.3, Math.PI / 2], [0.21, 1.4, 0.21], 0.15), part(tube(1, 1, 12), "#e2b980", [0, 0.2, 0], [0, 0.3, Math.PI / 2], [0.17, 1.42, 0.17], 0.2)], mat: "solid" };
  if (/stump/.test(name)) return { parts: [part(tube(0.86, 1.15, 12), "#7d5434", [0, 0.2, 0], [0, 0, 0], [0.32, 0.4, 0.32], 0.15), part(tube(1, 1, 12), "#e6bf87", [0, 0.405, 0], [0, 0, 0], [0.25, 0.02, 0.25], 0.2)], mat: "solid" };
  if (/flower|poppy|iris|lily|rose|daisy|bloom|tulip|aster/.test(name)) return { parts: flowers(seed, p), mat: "blade" };
  if (/-bare$|dead|snag/.test(name)) return { parts: bare(p, seed, name), mat: "leaf" };
  if (/bamboo/.test(name)) return { parts: tree.bamboo(seed), mat: "leaf" };
  if (BUSH.test(name)) return { parts: tree.bush(name, p, seed), mat: "leaf" };
  if (isTree(name)) return { parts: (p?.h ?? 100) < 44 ? tree.bush(name, p, seed) : tree.broad(name, p, seed), mat: "leaf" };
  return undefined;
}
/** Boughs, forks and twigs, with no leaf on them. */
function bare(p: Pixels | undefined, seed: number, name: string): Parts {
  const own = p && barkOf(p), brown = own && own.r > own.g * 1.05, birch = /birch|aspen/.test(name), spire = /larch|poplar/.test(name), low = /shrub|bush|hazel|berry/.test(name), bark = birch ? C("#efe8dc") : brown ? own : C(spire ? "#7d604c" : "#77624f"), out: Parts = [];
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, l: number, r: number, left: number, id: number) => {
    const to = from.clone().addScaledVector(dir, l);
    out.push(limb(from, to, r, r * 0.68, birch && left < 2 ? C("#8a6a5c") : bark, left > 1 ? 7 : 5));
    if (!left) return;
    const n = left > 2 ? 4 : 3;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + id * 1.9 + hash(id, i, seed % 997), out2 = 0.62 + hash(id, i + 9, seed % 997) * 0.4; grow(from.clone().lerp(to, i ? 0.62 + hash(i, id, 4) * 0.3 : 1), dir.clone().add(v3(Math.cos(a) * out2, 0.16, Math.sin(a) * out2)).normalize(), l * (0.58 + hash(id, i, 6) * 0.16), r * 0.56, left - 1, id * 4 + i + 1); }
  };
  if (low) { for (let i = 0; i < 5; i++) grow(v3(0, 0, 0), v3(Math.cos(i * 1.257) * 0.6, 1, Math.sin(i * 1.257) * 0.6).normalize(), 0.36, 0.03, 2, i + 1); return out; }
  if (spire) {
    const H = 5.4; out.push(limb(v3(0, 0, 0), v3(0, H * 0.45, 0), 0.17, 0.11, bark, 9), limb(v3(0, H * 0.45, 0), v3(0, H, 0), 0.11, 0.012, bark, 8));
    for (let i = 0; i < 34; i++) { const t = 0.2 + (i / 34) * 0.78, a = i * 2.39996, l = 1.45 * (1 - t) ** 0.8 + 0.12, from = v3(0, t * H, 0), to = v3(Math.cos(a) * l, t * H - l * 0.12, Math.sin(a) * l); out.push(limb(from, to, 0.034, 0.012, bark, 5)); for (const s of [-1, 1]) out.push(limb(from.clone().lerp(to, 0.5), v3(Math.cos(a + s * 0.34) * l * 0.86, t * H - l * 0.02, Math.sin(a + s * 0.34) * l * 0.86), 0.016, 0.008, bark, 4)); }
    return out;
  }
  grow(v3(0, 0, 0), v3(0.04, 1, 0.02).normalize(), birch ? 1.9 : 1.5, birch ? 0.12 : 0.21, 4, 1);
  return out;
}
const PETALS = ["#ffffff", "#ffd84a", "#ff7fa8", "#c78bff", "#ff6b4a"];
export function flowers(seed: number, p?: Pixels) {
  const vivid = p && palette(p).map((o) => o.c).find((c) => Math.max(...c) - Math.min(...c) > 70 && c[1] < Math.max(c[0], c[2])), petal = vivid ? toy(vivid, 1.2, 1.1) : new THREE.Color(PETALS[seed % PETALS.length]);
  return [0, 1, 2].flatMap((i) => {
    const x = Math.cos(i * 2.2 + seed) * 0.2, z = Math.sin(i * 2.2 + seed) * 0.2, h = 0.26 + hash(i, seed) * 0.16;
    return [limb(v3(x, 0, z), v3(x, h, z), 0.018, 0.012, C("#437639"), 5), blade(x, z, h * 0.7, 0.09, 0.35, i, C("#3e652e"), C("#87aa4e")),
      ...bloom(v3(x, h, z), 0.12, petal, "#ffb52e")];
  });
}
const SNOW = C("#b9c8e0");
/** The same plant under a fall of snow: white wherever it faces up. */
export function snowed(parts: Parts) {
  const c = C(0);
  for (const g of parts) {
    const n = g.attributes.normal, q = g.attributes.color;
    for (let i = 0; i < n.count; i++) { const k = Math.min(1, Math.max(0, (n.getY(i) - 0.22) / 0.4)); c.setRGB(q.getX(i), q.getY(i), q.getZ(i)).lerp(SNOW, k * 0.94); q.setXYZ(i, c.r, c.g, c.b); }
  }
  return parts;
}
/** Trees that stand bare in a cold winter. */
export const SHEDS = /oak|maple|beech|chestnut|birch|aspen|willow|poplar|cottonwood|plane|ginkgo|cherry|larch|broadleaf|fig|jacaranda|mulberry|elm|alder|hazel|leafy-shrub|fruit|berry-bush|reed|cattail|bulrush/;
