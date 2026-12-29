import * as THREE from "three";
import type { TopographyCell, TopographySample } from "../../core/topography";
import { ball, block, clay, join, part, ring, tube } from "./clay";
import { CHUNK, elevation, layAt, surfaceHeight, turfColour } from "./ground";
import { reliefOf } from "./relief";
import { bodyColour, bounds, hash, lum, palette, seedOf, toy, type Pixels } from "./pixels";

export type Mould = { geo: THREE.BufferGeometry; mat: THREE.Material; shadow: boolean; /** What casts the shadow, where the model is too fine to. */ cast?: THREE.BufferGeometry };
export type Sprite = (name: string) => Pixels | undefined;

const mats = {
  leaf: () => clay({ vertex: true, gloss: true, sway: 0.012, veil: true, double: true, thin: true }),
  blade: () => clay({ vertex: true, gloss: true, sway: 0.5, double: true, thin: true }),
  crop: () => clay({ vertex: true, gloss: true, sway: 0.24, double: true, thin: true }),
  solid: () => clay({ vertex: true, gloss: true, veil: false }),
};
const made: Partial<Record<keyof typeof mats, THREE.Material>> = {};
export const mat = (k: keyof typeof mats) => (made[k] ??= mats[k]());

/** One palm leaf: a rib that arches over, hung with a comb of narrow leaflets down each side. */
function frond(turn: number, rise: number, long: number, dark: THREE.Color, light: THREE.Color) {
  const out: THREE.BufferGeometry[] = [], n = 12, at = v3(0, 0, 0), up = v3(0, 1, 0), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1), angle = rise - s * s * 1.75 - s * 0.35, along = v3(Math.cos(angle), Math.sin(angle), 0), size = 0.2 + 0.52 * Math.sin(Math.PI * Math.min(1, 0.16 + s * 0.8));
    at.addScaledVector(along, long / n);
    for (const side of i === n - 1 ? [0] : [-1, 1]) {
      const dir = along.clone().multiplyScalar(side ? 0.62 : 1).add(v3(0, side ? -0.34 - s * 0.3 : -0.2, side)).normalize(), face = up.clone().addScaledVector(dir, -dir.y).normalize();
      out.push(blade(0, 0, size, 0.105, 0.14, 0, dark.clone().lerp(light, 0.1 + s * 0.2), dark.clone().lerp(light, 0.55 + s * 0.4), 0.5, 3).applyMatrix4(m.makeBasis(dir.clone().cross(face), dir, face).setPosition(at)));
    }
  }
  const rib = part(tube(0.35, 1, 6), light.clone().lerp(new THREE.Color("#c9b35a"), 0.4), [0, 0.32, 0], [0, 0, 0], [0.035, 0.64, 0.035], 0.4).rotateZ(rise - Math.PI / 2);
  return [...out, rib].map((g) => g.rotateY(turn));
}
/** Points spread evenly over a ball. */
function spread(n: number, i: number) {
  const y = 1 - ((i + 0.5) / n) * 2, r = Math.sqrt(1 - y * y), a = i * 2.3999632;
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
}
/** Pointed leaves laid over a ball like shingles, deep blue-green beneath and sunlit on top. The first part is the heart, which casts the shadow. */
function foliage(centre: THREE.Vector3, r: [number, number, number], leaf: number, dark: THREE.Color, light: THREE.Color, seed: number, count = 0, droop = 0.25) {
  const n = count || Math.min(520, Math.round(((r[0] * r[1] + r[0] * r[2] + r[1] * r[2]) * 9.2) / (leaf * leaf)));
  const pos: number[] = [], nor: number[] = [], colour: number[] = [], gloss: number[] = [], index: number[] = [], c = new THREE.Color(), size = v3(...r);
  const deep = dark.clone().multiplyScalar(0.55).lerp(new THREE.Color("#06303a"), 0.3), glow = light.clone().lerp(new THREE.Color("#eaff8a"), 0.07);
  for (let i = 0; i < n; i++) {
    const d = spread(n, i);
    if (d.y < -0.8) continue;
    const j = hash(i, seed, 1), q = hash(i, seed, 2), lift = 0.96 + hash(i, seed, 3) * 0.1, at = d.clone().multiply(size).multiplyScalar(lift).add(centre), down = v3(0, -1, 0).addScaledVector(d, d.y);
    // At the crown there is no downhill, so leaves there fan out as a rosette.
    if (down.length() < 0.28) down.set(Math.cos(i * 2.4), 0, Math.sin(i * 2.4)).addScaledVector(d, -d.dot(down));
    down.normalize().applyAxisAngle(d, (j - 0.5) * 1.3);
    const side = v3(0, 0, 0).crossVectors(d, down).normalize(), len = leaf * (0.95 + j * 0.45), wide = len * (0.29 + q * 0.07), base = pos.length / 3, sky = d.y * 0.5 + 0.5, hue = (q - 0.5) * 0.3;
    const put = (along: number, across: number, up: number, t: number) => {
      const p = at.clone().addScaledVector(down, along * len).addScaledVector(side, across * wide).addScaledVector(d, up * len);
      pos.push(p.x, p.y, p.z);
      const m = d.clone().addScaledVector(side, across * 0.5).addScaledVector(down, (along - 0.35) * 0.55).normalize();
      nor.push(m.x, m.y, m.z);
      const k = Math.min(1, Math.max(0, sky * 0.92 + t * 0.34 - 0.26 + hue * 0.6));
      c.copy(deep).lerp(dark, Math.min(1, k * 2)).lerp(k > 0.5 ? glow : dark, Math.max(0, k * 2 - 1));
      colour.push(c.r, c.g, c.b);
      gloss.push(0.16 + t * 0.2);
    };
    const tip = 0.3 - droop * 0.5;
    put(-0.12, 0, 0.02, 0); put(0.2, -0.86, 0.1, 0.35); put(0.2, 0, 0.17, 0.3); put(0.2, 0.86, 0.1, 0.35); put(0.55, -0.8, 0.08 + tip * 0.4, 0.7); put(0.55, 0, 0.16 + tip * 0.4, 0.62); put(0.55, 0.8, 0.08 + tip * 0.4, 0.7); put(1, 0, tip, 1);
    index.push(...[0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 4, 7, 5, 5, 7, 6].map((k) => base + k));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3));
  g.setAttribute("gloss", new THREE.Float32BufferAttribute(gloss, 1));
  g.setIndex(index);
  const heart = part(ball(14, 10), deep, centre.toArray(), [0, 0, 0], [r[0] * 0.95, r[1] * 0.93, r[2] * 0.95], 0, dark.clone().multiplyScalar(0.8));
  heart.userData.heart = true;
  return [heart, g];
}
/** A curved tapering blade from the ground. */
function blade(x: number, z: number, h: number, w: number, lean: number, turn: number, low: THREE.Color, high: THREE.Color, gloss = 0.45, steps = 3, power = 0.8) {
  const pos: number[] = [], nor: number[] = [], colour: number[] = [], g: number[] = [], index: number[] = [], c = new THREE.Color(), cs = Math.cos(turn), sn = Math.sin(turn);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, out = lean * t * t, y = h * (t - 0.18 * lean * t * t), half = (w / 2) * (1 - t ** 1.8) + 0.004;
    for (const s of i === steps ? [0] : [-1, 0, 1]) {
      const px = s * half, pz = out + (s ? 0 : half * 0.45);
      pos.push(x + px * cs + pz * sn, y, z - px * sn + pz * cs);
      const nx = s * 0.55, nz = 0.75, ny = 0.75 + t * 0.4, l = Math.hypot(nx, ny, nz);
      nor.push((nx * cs + nz * sn) / l, ny / l, (-nx * sn + nz * cs) / l);
      c.copy(low).lerp(high, t ** power);
      colour.push(c.r, c.g, c.b);
      g.push(gloss * (0.3 + t * 0.7));
    }
  }
  for (let i = 0; i < steps; i++) {
    const a = i * 3, b = a + 3;
    if (i === steps - 1) index.push(a, a + 1, b, a + 1, a + 2, b);
    else index.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3));
  geo.setAttribute("gloss", new THREE.Float32BufferAttribute(g, 1));
  geo.setIndex(index);
  return geo;
}
function clump(n: number, h: number, w: number, spreadBy: number, lean: number, low: THREE.Color, high: THREE.Color, seed: number, gloss = 0.45, steps = 3) {
  return Array.from({ length: n }, (_, i) => {
    const a = i * 2.3999632, r = Math.sqrt((i + 0.4) / n) * spreadBy, j = hash(i, seed, 7);
    return blade(Math.cos(a) * r, Math.sin(a) * r, h * (0.72 + j * 0.4) * (1 - (r / spreadBy) * 0.18), w * (0.85 + j * 0.3), lean * (0.4 + (r / spreadBy) * 0.8), Math.PI / 2 - a + (j - 0.5) * 0.9, low, high, gloss, steps);
  });
}
function trunk(h: number, r: number, bark: THREE.Color, lean = 0) {
  const g = new THREE.CylinderGeometry(r * 0.62, r, h, 9, 5), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + h / 2, t = y / h, a = Math.atan2(p.getZ(i), p.getX(i)), flare = 1 + Math.max(0, 0.24 - t) ** 2 * 13 * (1 + 0.6 * Math.cos(a * 5));
    p.setXYZ(i, p.getX(i) * flare + Math.sin(t * 2.2) * lean, y, p.getZ(i) * flare);
  }
  g.computeVertexNormals();
  return part(g, bark.clone().multiplyScalar(0.72), [0, 0, 0], [0, 0, 0], 1, 0.15, bark.clone().multiplyScalar(1.12));
}
const greens = (p: Pixels | undefined, dark: string, light: string): [THREE.Color, THREE.Color] => {
  if (!p) return [new THREE.Color(dark), new THREE.Color(light)];
  const b = bounds(p), leafy = palette(p, { l: b.l, r: b.r, t: b.t, b: b.t + Math.ceil((b.b - b.t) * 0.6) }, 26).filter((o) => o.n > 5 && Math.max(...o.c) - Math.min(...o.c) > 34 && !(o.c[0] > o.c[1] * 1.12 && o.c[0] < 150)).sort((x, y) => lum(x.c) - lum(y.c));
  // Bark and blossom share the upper sprite with the leaves; where green is a fair part of it, green is the leaf.
  const green = leafy.filter((o) => o.c[1] > o.c[0] * 0.92 && o.c[1] > o.c[2]), sum = (l: typeof leafy) => l.reduce((n, o) => n + o.n, 0);
  if (green.length > 1 && sum(green) > sum(leafy) * 0.35) leafy.splice(0, leafy.length, ...green);
  if (leafy.length < 2) return [new THREE.Color(dark), new THREE.Color(light)];
  const lo = leafy[Math.floor(leafy.length * 0.2)].c, hi = leafy[Math.floor(leafy.length * 0.8)].c;
  return [toy(lo, 1.25, 0.82), toy(hi, 1.22, 1.02)];
};
const barkOf = (p?: Pixels) => {
  if (!p) return new THREE.Color("#7a5334");
  const b = bounds(p), m = (b.l + b.r) >> 1;
  return toy(bodyColour(p, { l: m - 8, r: m + 8, t: b.b - Math.ceil((b.b - b.t) * 0.22), b: b.b }), 1.15, 1);
};
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function rock(seed: number, colour: THREE.Color, flat = 0.72) {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, d = v3(0, 0, 0);
  const planes = Array.from({ length: 9 }, (_, i) => ({ n: v3(hash(i, seed, 1) - 0.5, hash(i, seed, 2) - 0.35, hash(i, seed, 3) - 0.5).normalize(), k: 0.68 + hash(i, seed, 4) * 0.22 }));
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    let r = 1;
    for (const { n, k } of planes) { const c = d.dot(n); if (c > 0) r = Math.min(r, k / c); }
    p.setXYZ(i, d.x * r, d.y * r * flat, d.z * r);
  }
  g.computeVertexNormals();
  return part(g, colour.clone().multiplyScalar(0.72), [0, 0, 0], [0, 0, 0], 1, 0.2, colour.clone().multiplyScalar(1.15));
}

const CONIFER = /sugi|fir|spruce|cedar|cypress|hinoki|larch|juniper|pine|sequoia|hemlock|yew|araucaria/;
const PALM = /palm|date|cycad|banana|plantain|fern-tree|pandanus|coconut/;
const BUSH = /shrub|bush|scrub|heath|gorse|bramble|sage|broom|hazel|leafy|hedge|understory|juniper-low|maquis|thicket|tea|berry/;
export const isTree = (n: string) => /^(nature-|ecology-(fruit|berry|branches|acorns)|oak$|cypress$|acacia|palm|study-tree)/.test(n);

const tree = {
  broad(name: string, p: Pixels | undefined, seed: number) {
    const [dark, light] = greens(p, "#1a5a34", "#74bd3c"), bark = barkOf(p), W = Math.min(5.2, Math.max(2.6, (p?.w ?? 96) / 16)) * 0.74, H = Math.min(7.6, Math.max(3.2, (p?.h ?? 104) / 16)) * 0.76, slim = /ginkgo|poplar|birch|aspen|beech|elm|alder|willow/.test(name);
    const base = H * 0.44, out = [trunk(H * 0.72, 0.1 + W * 0.034, bark)], lobes: [number, number, number, number][] = slim
      ? [[0, 0.98, 0, 0.22], [0.2, 0.74, 0.1, 0.25], [-0.21, 0.7, 0.05, 0.25], [0.04, 0.6, -0.2, 0.24], [0.02, 0.48, 0.2, 0.26], [0.22, 0.36, -0.06, 0.22], [-0.2, 0.34, -0.08, 0.22]]
      : [[0, 0.78, 0, 0.33], [0.29, 0.56, 0.08, 0.25], [-0.3, 0.54, 0.05, 0.26], [0.06, 0.5, 0.3, 0.25], [-0.06, 0.58, -0.28, 0.26], [0.22, 0.32, 0.24, 0.2], [-0.24, 0.32, 0.22, 0.2], [0.27, 0.34, -0.2, 0.2], [-0.26, 0.34, -0.2, 0.2]];
    for (const [i, [x, y, z, r]] of lobes.entries()) {
      const k = r * W * (0.95 + hash(i, seed, 3) * 0.16);
      out.push(...foliage(v3(x * W, base + y * (H - base), z * W), [k, k * 0.88, k], 0.34 + W * 0.035, dark, light, seed + i));
    }
    for (const [x, z] of [[0.24, 0.12], [-0.25, 0.08], [0.04, -0.24]]) { const l = Math.hypot(x * W, H * 0.2, z * W); out.push(part(tube(0.6, 1, 7), bark, [0, l / 2, 0], [0, 0, 0], [0.09, l, 0.09], 0.15).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(x * W, H * 0.2, z * W).normalize())).translate(0, H * 0.38, 0)); }
    if (/fruit|apple|orange|citrus|plum|peach|persimmon|mulberry|fig|pomegranate/.test(name)) {
      const f = new THREE.Color(/orange|citrus|persimmon/.test(name) ? "#f58a1f" : "#e33b2e");
      for (let i = 0; i < 18; i++) { const d = spread(18, i); if (d.y > -0.6) out.push(part(ball(10, 8), f, [d.x * W * 0.5, base + (H - base) * 0.55 + d.y * (H - base) * 0.44, d.z * W * 0.5], [0, 0, 0], 0.13, 0.9)); }
    }
    return out;
  },
  conifer(name: string, p: Pixels | undefined, seed: number) {
    const [dark, light] = greens(p, "#12463a", "#3f9a5b"), bark = barkOf(p), W = Math.min(4.4, (p?.w ?? 64) / 16) * 0.8, H = Math.min(9, (p?.h ?? 130) / 16) * 0.74;
    const slim = /cypress/.test(name), out = [trunk(H * 0.5, 0.2, bark)], tiers = slim ? 7 : 6;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1), r = slim ? W * 0.24 * Math.sin(Math.PI * (0.25 + t * 0.7)) + 0.12 : W * 0.5 * (1 - t) ** 0.85 + 0.2, y = H * ((slim ? 0.12 : 0.24) + t * 0.72);
      out.push(...foliage(v3(0, y, 0), [r, H * 0.1, r], 0.46, dark, light, seed + i, Math.round(70 + r * 120), 0.85));
    }
    return out;
  },
  cloud(p: Pixels | undefined, seed: number) {
    const [dark, light] = greens(p, "#14513a", "#58a45c"), bark = barkOf(p), H = 5, out = [trunk(H * 0.86, 0.24, bark, 0.5)];
    for (const [i, [x, y, z, r]] of ([[0.5, 1, 0, 1.45], [-1.1, 0.78, 0.3, 1.05], [1.5, 0.74, -0.2, 1], [0.1, 0.84, 0.9, 0.95]] as const).entries()) out.push(...foliage(v3(x, y * H, z), [r, r * 0.4, r * 0.86], 0.36, dark, light, seed + i));
    return out;
  },
  palm(p: Pixels | undefined, seed: number, short: boolean) {
    const [d, l] = greens(p, "#1c6b2f", "#8ccb3f"), dark = d.lerp(new THREE.Color("#17602e"), 0.6), light = l.lerp(new THREE.Color("#86c943"), 0.6);
    if (short) return [trunk(1.7, 0.17, barkOf(p), 0.1), ...Array.from({ length: 11 }, (_, i) => blade(0, 0, 1.15, 0.62, 1.9 + hash(i, seed) * 0.4, (i / 11) * Math.PI * 2, dark, light, 0.5, 6).translate(0.1, 1.62, 0))];
    const H = 4.6, bark = barkOf(p).lerp(new THREE.Color("#a98c66"), 0.6), out = [trunk(H, 0.15, bark, 0.5)];
    for (let i = 0; i < 13; i++) out.push(...frond(i * 2.39996, 0.95 - (i / 13) * 1.15 + hash(i, seed) * 0.12, 1.85 + hash(i, seed, 2) * 0.35, dark, light).map((g) => g.translate(0.4, H - 0.06, 0)));
    for (let i = 0; i < 5; i++) out.push(part(ball(9, 7), i % 2 ? "#7a4e28" : "#5f8a34", [0.4 + Math.cos(i * 1.26) * 0.2, H - 0.2, Math.sin(i * 1.26) * 0.2], [0, 0, 0], [0.12, 0.14, 0.12], 0.55));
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

/** The model for a plant or stone the 2D world names by its sprite. */
export function plantMould(name: string, p: Pixels | undefined, variant: number, tone?: THREE.Color): { parts: THREE.BufferGeometry[]; mat: keyof typeof mats } | undefined {
  const seed = (seedOf(name) + variant * 977) % 100000;
  if (/grass-tuft|tussock|nature-grass|sedge/.test(name)) {
    const dry = /dry/.test(name), low = new THREE.Color(dry ? "#6b5418" : "#083a26"), high = new THREE.Color(dry ? "#f3de7c" : "#83d957"), parts: THREE.BufferGeometry[] = [];
    // Upright and close, so neighbouring tufts close up into one stand.
    for (let i = 0; i < 30; i++) {
      const a = i * 2.3999632, r = Math.sqrt((i + 0.5) / 30) * 0.44, j = hash(i, seed, 7), g = blade(Math.cos(a) * r, Math.sin(a) * r, 0.62 + j * 0.42, 0.105 + hash(i, seed, 8) * 0.035, 0.1 + r * 0.42 + j * 0.1, Math.PI / 2 - a + (j - 0.5) * 1.6, low, high, 0.42, 3, 1.7);
      const n = g.attributes.normal, y = g.attributes.position;
      for (let k = 0; k < n.count; k++) { const t = Math.min(1, y.getY(k) / 0.75), v = v3(n.getX(k) * 0.75, 0.25 + t * 0.95, n.getZ(k) * 0.75).normalize(); n.setXYZ(k, v.x, v.y, v.z); }
      parts.push(g);
    }
    return { parts, mat: "blade" };
  }
  if (/reed|cattail|papyrus|bulrush|cane$/.test(name)) return { parts: [...clump(12, 1.5, 0.1, 0.34, 0.24, new THREE.Color("#3f7a35"), new THREE.Color("#b5cc5a"), seed), ...[0, 1, 2].map((i) => part(tube(), "#7a4a22", [Math.cos(i * 2.1) * 0.16, 1.35 + i * 0.1, Math.sin(i * 2.1) * 0.16], [0, 0, 0], [0.045, 0.26, 0.045], 0.3))], mat: "crop" };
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
  if (/cactus|saguaro|nopal|agave|euphorbia|maguey/.test(name)) {
    if (/agave|maguey/.test(name)) return { parts: clump(13, 0.9, 0.24, 0.2, 0.8, new THREE.Color("#2f6f5b"), new THREE.Color("#8fc7a4"), seed, 0.5), mat: "solid" };
    return { parts: [part(new THREE.CapsuleGeometry(0.22, 1.2, 6, 10), "#2f8a4d", [0, 0.8, 0], [0, 0, 0], 1, 0.5, "#6cc06b"), part(new THREE.CapsuleGeometry(0.14, 0.4, 5, 9), "#2f8a4d", [0.42, 1, 0], [0, 0, 0], 1, 0.5, "#6cc06b"), part(new THREE.CapsuleGeometry(0.13, 0.3, 5, 9), "#2f8a4d", [-0.4, 0.8, 0], [0, 0, 0], 1, 0.5, "#6cc06b")], mat: "solid" };
  }
  if (/flower|poppy|iris|lily|rose|daisy|bloom|tulip|lavender|aster/.test(name)) return { parts: flowers(seed, p), mat: "blade" };
  if (/spreading-pine|umbrella|acacia|stone-pine|baobab|cedar-lebanon/.test(name)) return { parts: tree.cloud(p, seed), mat: "leaf" };
  if (/bamboo/.test(name)) return { parts: tree.bamboo(seed), mat: "leaf" };
  if (PALM.test(name)) return { parts: tree.palm(p, seed, /banana|plantain|cycad|low|small/.test(name)), mat: "leaf" };
  if (BUSH.test(name)) return { parts: tree.bush(name, p, seed), mat: "leaf" };
  if (/bare|dead|snag/.test(name)) return { parts: bare(p, seed), mat: "leaf" };
  if (CONIFER.test(name)) return { parts: tree.conifer(name, p, seed), mat: "leaf" };
  if (isTree(name)) return { parts: (p?.h ?? 100) < 44 ? tree.bush(name, p, seed) : tree.broad(name, p, seed), mat: "leaf" };
  return undefined;
}
function bare(p: Pixels | undefined, seed: number) {
  const bark = barkOf(p), out = [trunk(2.6, 0.24, bark)];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, y = 1.5 + i * 0.16, l = 1.5 - i * 0.09, tilt = 0.75 + hash(i, seed) * 0.3;
    const g = part(tube(0.25, 1, 6), bark, [0, l / 2, 0], [0, 0, 0], [0.085, l, 0.085], 0.1);
    out.push(g.rotateZ(-tilt).rotateY(a).translate(0, y, 0));
    for (const s of [-1, 1]) out.push(part(tube(0.2, 1, 5), bark, [0, l * 0.26, 0], [0, 0, 0], [0.045, l * 0.52, 0.045], 0.1).rotateX(s * 0.7).translate(0, l * 0.62, 0).rotateZ(-tilt).rotateY(a).translate(0, y, 0));
  }
  return out;
}
const PETALS = ["#ffffff", "#ffd84a", "#ff7fa8", "#c78bff", "#ff6b4a"];
function flowers(seed: number, p?: Pixels) {
  const vivid = p && palette(p).map((o) => o.c).find((c) => Math.max(...c) - Math.min(...c) > 70 && c[1] < Math.max(c[0], c[2])), petal = vivid ? toy(vivid, 1.2, 1.1) : new THREE.Color(PETALS[seed % PETALS.length]);
  return [0, 1, 2].flatMap((i) => {
    const x = Math.cos(i * 2.2 + seed) * 0.2, z = Math.sin(i * 2.2 + seed) * 0.2, h = 0.26 + hash(i, seed) * 0.16;
    return [part(tube(1, 1, 5), "#3f8f3a", [x, h / 2, z], [0, 0, 0], [0.018, h, 0.018], 0.2), blade(x, z, h * 0.7, 0.09, 0.5, i, new THREE.Color("#2f7a36"), new THREE.Color("#79c04a")),
      ...Array.from({ length: 5 }, (_, k) => part(ball(7, 5), petal, [x + Math.cos(k * 1.257) * 0.066, h, z + Math.sin(k * 1.257) * 0.066], [0, 0, 0], [0.054, 0.026, 0.054], 0.35)), part(ball(7, 5), "#ffb52e", [x, h + 0.018, z], [0, 0, 0], [0.036, 0.03, 0.036], 0.5)];
  });
}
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
        const name = g.season === "autumn" || g.season === "spring" || g.season === "winter" ? seasonal(d.sprite, g) : d.sprite, variant = Math.floor(r(3) * 3), size = tuft ? 0.8 + r(4) * 0.35 : 0.9 + r(4) * 0.22;
        const turf = tuft ? turfColour(c, g.season) : undefined;
        const stone = c.rock && /^rock$|nature-(rock|boulder|stone|outcrop|pebble)|boulder/.test(name) ? c.rock : undefined;
        const ok = press.put(`${name}:${variant}:${stone ?? ""}`, () => plantMould(name, g.sprite(name) ?? g.sprite(d.sprite), variant, stone && g.stone(stone)), place(x + px, y(px, pz) - 0.03, z + pz, r(5) * 6.28, size),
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
        if (g.season !== "winter" && !bare && c.surface !== "dry" && hash(x >> 2, z >> 2, 71) < 0.3 && r(72) < 0.2 && clear(r(74), r(75))) press.put(`bloom${Math.floor(hash(x >> 2, z >> 2, 73) * 5)}`, () => ({ parts: flowers(Math.floor(hash(x >> 2, z >> 2, 73) * 5)), mat: "blade", shadow: false }), place(x + r(74), y(r(74), r(75)), z + r(75), r(76) * 6, 0.9 + r(77) * 0.4));
      }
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
const seasonal = (sprite: string, g: Garden) => {
  const name = `${sprite}-${g.season === "winter" ? "bare" : g.season}`;
  return g.sprite(name) ? name : sprite;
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
