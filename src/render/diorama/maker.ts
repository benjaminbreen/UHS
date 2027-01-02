import * as THREE from "three";
import { ball, block, cone, part, ring, tube, turned } from "./clay";
import { sheet, strand, type Weave } from "./cloth";
import { foliage } from "./leaves";
import { hash } from "./pixels";

export type Tint = THREE.ColorRepresentation;
export type P3 = [number, number, number];
// Millimetres across and out from a hanging metre of linen, sampled from a Blender cloth bake.
const folds = [
  [9, 10, 8, 49, 17, 42, -7, -30, -1, -32, 4, -17, 2, -8, 0, 35, 3, 64, 5, 21, -2, -41, -4, -32, -15, 23, -14, 52, -9, 52, -8, 30, -9, -10],
  [-4, 17, 1, 58, -6, 13, -6, -40, 0, -43, 4, -27, 9, -23, 1, 27, 2, 59, 1, 11, -7, -52, -3, -46, -9, 4, -8, 32, -3, 44, 1, 37, -1, -14],
  [-10, 23, -1, 55, -3, 16, -5, -40, -1, -51, 5, -39, 9, -28, 1, 22, 2, 55, 1, 6, -8, -57, -3, -54, -4, -10, -2, 14, 1, 33, 6, 36, 7, -9],
  [-14, 24, -2, 51, -3, 14, -6, -42, -1, -55, 4, -45, 8, -29, 1, 19, 2, 51, 1, 3, -9, -61, -4, -59, 0, -22, 3, 1, 5, 21, 9, 32, 16, -5],
  [-15, 22, -4, 47, -4, 10, -7, -45, -3, -59, 3, -46, 6, -30, 0, 17, 2, 47, 1, 0, -9, -64, -4, -63, 3, -33, 6, -12, 9, 9, 11, 24, 23, -3],
];
const UP = new THREE.Vector3(0, 1, 0), C = (c: Tint) => new THREE.Color(c);
/** Colours most things are made of. */
export const STUFF = { oak: "#a56a38", dark: "#6d4326", pale: "#cf9a5c", iron: "#3a3a44", steel: "#b4bac2", brass: "#dcae48", copper: "#c4703e", stone: "#b0a899", light: "#ddd4c2", granite: "#9a97a0", marble: "#eeeae0", clay: "#c2703f", mud: "#b98a58", straw: "#dcbb62", rope: "#d2b681", cloth: "#f0e6cf", leaf: "#2f7d3c", water: "#3fa7cf", glass: "#a9cbdc", red: "#c93b2f", blue: "#2f62a4", ochre: "#d99a3a", bronze: "#7a5a34", green: "#2f6b4c", soot: "#25232a", verdigris: "#5f9a82" };
/** A block with its edges eased, added to `out`. */
export const box = (out: THREE.BufferGeometry[], w: number, h: number, d: number, c: Tint, at: P3, gloss = 0.3, round = 0.16, rot: P3 = [0, 0, 0], top?: Tint) => void out.push(part(block(w, h, d, round), c, at, rot, 1, gloss, top));
/** A round bar from one point to another, `taper` times as thick at its far end. */
export const rod = (out: THREE.BufferGeometry[], a: P3, b: P3, r: number, c: Tint, gloss = 0.4, taper = 1) => {
  const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, v.clone().normalize()));
  out.push(part(tube(taper, 1, 9), c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [e.x, e.y, e.z], [r, v.length(), r], gloss));
};
/** Canvas in sewn widths, dipping between the rails, with a piped scallop below each seam. */
export function canopy(w: number, d: number, fall: number, a: Tint, b: Tint) {
  const n = Math.max(5, 1 + 2 * Math.round((w / 0.31 - 1) / 2)), edge = C(a).lerp(C(b), 0.25), cord = C("#edbc62");
  return Array.from({ length: n }, (_, i) => {
    const dye = C(i % 2 ? b : a);
    const g = sheet(6, 10, (u, v, p) => {
      const q = Math.min(1, v * 2), hem = Math.max(0, v * 2 - 1), wave = Math.sin(Math.PI * u);
      p.set(w * ((i + u) / n - 0.5), -fall * q - Math.sin(Math.PI * q) * d * (0.08 + 0.023 * wave) - hem * (0.11 + 0.085 * wave),
        d * q + hem * (0.025 + 0.03 * wave));
    }, (u, v) => {
      const trim = v === 0.4 || v >= 0.8, c = v === 0.9 ? cord : trim ? edge : dye;
      return c.clone().multiplyScalar((0.9 + 0.14 * Math.sin(Math.PI * u)) * (v === 0 ? 0.68 : v === 0.5 ? 1.11 : 1));
    }, { gloss: 0.09 });
    g.deleteAttribute("weave"); g.deleteAttribute("ink");
    return g;
  });
}

/** Builds one thing out of simple turned, planed and cast pieces. */
export class Maker {
  out: THREE.BufferGeometry[] = [];
  /** Glass that lights with the lamps, and where the light sits. */
  lit: THREE.BufferGeometry[] = []; light?: THREE.Vector3;
  /** Flames: a place and a size. */
  fires: [P3, number][] = [];
  constructor(readonly seed = 0) {}
  r = (k: number) => hash(this.seed, k, 5);
  box(w: number, h: number, d: number, c: Tint, at: P3, o: { gloss?: number; round?: number; rot?: P3; top?: Tint } = {}) { box(this.out, w, h, d, c, at, o.gloss ?? 0.28, o.round, o.rot, o.top); return this; }
  rod(a: P3, b: P3, r: number, c: Tint, gloss = 0.35, taper = 1) { rod(this.out, a, b, r, c, gloss, taper); return this; }
  /** Turned on a wheel or lathe: radii and heights from the foot. */
  lathe(p: [number, number][], c: Tint, at: P3 = [0, 0, 0], s: number | P3 = 1, gloss = 0.3, top?: Tint, sides = 20) { this.out.push(part(turned(p, sides), c, at, [0, 0, 0], s, gloss, top)); return this; }
  drum(r: number, h: number, c: Tint, at: P3, o: { gloss?: number; taper?: number; rot?: P3; sides?: number; top?: Tint } = {}) { this.out.push(part(tube(o.taper ?? 1, 1, o.sides ?? 20), c, [at[0], at[1] + (o.rot ? 0 : h / 2), at[2]], o.rot, [r, h, r], o.gloss ?? 0.3, o.top)); return this; }
  ball(r: number | P3, c: Tint, at: P3, gloss = 0.25, rot: P3 = [0, 0, 0]) { this.out.push(part(ball(14, 10), c, at, rot, r, gloss)); return this; }
  ring(r: number, fat: number, c: Tint, at: P3, rot: P3 = [Math.PI / 2, 0, 0], gloss = 0.5) { this.out.push(part(ring(fat, 24), c, at, rot, r, gloss)); return this; }
  cone(r: number, h: number, c: Tint, at: P3, o: { sides?: number; rot?: P3; gloss?: number; top?: Tint } = {}) { this.out.push(part(cone(o.sides ?? 16), c, [at[0], at[1] + (o.rot ? 0 : h / 2), at[2]], o.rot, [r, h, r], o.gloss ?? 0.25, o.top)); return this; }
  legs(w: number, h: number, d: number, c: Tint, t = 0.1) { for (const x of [-1, 1]) for (const z of [-1, 1]) this.box(t, h, t, c, [x * (w / 2 - t * 0.8), h / 2, z * (d / 2 - t * 0.8)]); return this; }
  /** Boards side by side: `n` of them across `w`, running along z, or along x when `along`. */
  boards(w: number, d: number, n: number, c: Tint, y: number, o: { thick?: number; along?: boolean; at?: [number, number]; rot?: P3 } = {}) { for (let i = 0; i < n; i++) { const k = (i + 0.5) / n - 0.5, t = C(c).multiplyScalar(0.9 + this.r(i + 40) * 0.2); this.box(o.along ? w : (w / n) * 0.97, o.thick ?? 0.07, o.along ? (d / n) * 0.97 : d, t, [(o.at?.[0] ?? 0) + (o.along ? 0 : k * w), y, (o.at?.[1] ?? 0) + (o.along ? k * d : 0)], { round: 0.14, rot: o.rot }); } return this; }
  /** Tiled, thatched or cloth slopes meeting at a ridge along x. */
  gable(w: number, d: number, y: number, rise: number, c: Tint, o: { rows?: number; straw?: boolean; at?: [number, number] } = {}) { const n = o.rows ?? 4, run = d / 2, a = Math.atan2(rise, run), l = Math.hypot(rise, run) / n; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; this.box(w, o.straw ? 0.14 : 0.075, l * 1.16, C(c).multiplyScalar(0.88 + (i % 2) * 0.1 + this.r(i) * 0.06), [o.at?.[0] ?? 0, y + rise * t, (o.at?.[1] ?? 0) + s * run * (1 - t)], { rot: [s * a, 0, 0], round: 0.3, gloss: o.straw ? 0.04 : 0.25 }); } this.rod([-w / 2 + (o.at?.[0] ?? 0), y + rise + 0.03, o.at?.[1] ?? 0], [w / 2 + (o.at?.[0] ?? 0), y + rise + 0.03, o.at?.[1] ?? 0], o.straw ? 0.11 : 0.06, C(c).multiplyScalar(0.8)); return this; }
  awning(w: number, d: number, back: number, front: number, a: Tint, b: Tint, z = 0) {
    for (const g of canopy(w, d, back - front, a, b)) this.out.push(g.translate(0, back, z - d / 2));
    return this;
  }
  parasol(r: number, y: number, a: Tint, b: Tint, at: [number, number] = [0, 0]) { this.rod([at[0], 0, at[1]], [at[0], y + r * 0.42, at[1]], 0.035, STUFF.pale); const n = 8, pos: number[] = []; for (let i = 0; i < n; i++) { pos.length = 0; const g = new THREE.BufferGeometry(), S = 4, ix: number[] = [], up = (t: number, k: number) => { const q = ((i + k) / n) * Math.PI * 2, sag = 1 - 0.07 * Math.sin(k * Math.PI) * t; return [Math.cos(q) * r * t * sag, r * 0.42 * (1 - t ** 1.7) - 0.02 * Math.sin(k * Math.PI) * t, Math.sin(q) * r * t * sag]; }; for (let u = 0; u <= S; u++) for (let k = 0; k <= 4; k++) pos.push(...up(u / S, k / 4)); for (let u = 0; u < S; u++) for (let k = 0; k < 4; k++) { const p = u * 5 + k; ix.push(p, p + 1, p + 5, p + 5, p + 1, p + 6, p, p + 5, p + 1, p + 5, p + 6, p + 1); } g.setAttribute("position", new THREE.Float32BufferAttribute(pos.slice(), 3)); g.setIndex(ix.filter((_, q) => q % 12 < 6)); g.computeVertexNormals(); this.out.push(part(g, i % 2 ? b : a, [at[0], y, at[1]], [0, 0, 0], 1, 0.1)); } this.ball(0.06, STUFF.brass, [at[0], y + r * 0.45, at[1]], 0.8); return this; }
  bush(at: P3, r: P3, low: Tint = "#1d6b34", high: Tint = "#7cc850", n = 90) { this.out.push(...foliage(new THREE.Vector3(...at), r, 0.2, C(low), C(high), this.seed + n, n)); return this; }
  flowers(at: P3, r: number, n: number, dyes: Tint[]) { for (let i = 0; i < n; i++) { const a = i * 2.4, k = Math.sqrt((i + 0.5) / n); this.ball([0.07, 0.05, 0.07], dyes[i % dyes.length], [at[0] + Math.cos(a) * k * r, at[1] + r * 0.62 * Math.sqrt(1 - k * k * 0.8), at[2] + Math.sin(a) * k * r], 0.35); } return this; }
  /** A mound of round things. */
  heap(at: P3, r: number, size: number, n: number, dyes: Tint[], gloss = 0.5) { for (let i = 0; i < n; i++) { const a = i * 2.4, k = Math.sqrt((i + 0.4) / n); const q = size * (0.85 + this.r(i) * 0.3), c = C(dyes[Math.floor(this.r(i + 7) * dyes.length)]);
    this.out.push(part(ball(8, 5), c.clone().multiplyScalar(0.57), [at[0] + Math.cos(a) * k * r, at[1] + (1 - k * k) * r * 0.7 + size * 0.5, at[2] + Math.sin(a) * k * r], [0, i, 0], [q, q * (0.91 + 0.24 * this.r(91 + i)), q], gloss, c.multiplyScalar(1.32))); } return this; }
  loaf([x, y, z]: P3, s = 1, crust: Tint = "#d9964a", crumb: Tint = "#f3cf96", round = false) {
    const a = s * 0.125, b = s * (round ? 0.089 : 0.068), d = s * (round ? 0.122 : 0.092);
    this.out.push(part(ball(16, 10), C(crust).multiplyScalar(0.38), [x, y + b * 0.88, z], [0, 0, 0], [a, b, d], 0.14, C(crust).lerp(C("#ffcc70"), 0.22)));
    for (const i of round ? [-1, 1] : [-1, 0, 1]) {
      const t = round ? 0.56 + i * Math.PI / 4 : 0.45, sin = Math.sin(t), cos = Math.cos(t);
      this.out.push(sheet(2, 6, (u, v, out) => {
        const w = (u - 0.5) * 0.28 * Math.sin(v * Math.PI), l = (v - 0.5) * (round ? 1.52 : 1.12);
        const dx = w * cos + l * sin + (round ? 0 : i * 0.44), dz = l * cos - w * sin;
        out.set(x + a * dx, y + b * (0.88 + Math.sqrt(1 - dx * dx - dz * dz) + (u === 0.5 ? 0.035 : -0.05)), z + d * dz);
      }, (u) => u === 0.5 ? C(crumb) : C(crust), { gloss: 0.06 }));
    }
    return this;
  }
  /** The belly, mouth and lining share a lathe. Rings of slip and the painted
   * strokes follow its actual profile, even on a differently thrown pot. */
  jar(s: number, c: Tint, at: P3 = [0, 0, 0], shape: "jar" | "jug" | "bowl" | "amphora" | "bottle" | "pot" = "jar", gloss = 0.5, family = "", lid?: Tint) {
    const [x, y, z] = at, roll = this.r(91 + Math.round(x * 57 + y * 23 + z * 89));
    const shoulder = 0.84 + roll * 0.31, neck = 0.46 + this.r(190 + Math.round(x * 45)) * 0.18;
    type Profile = [number, number][];
    let p: Profile;
    let ears = 0, lower = 0, upper = 0, span = 0.25, stand = 0;
    const grips = (n: number, lo: number, hi: number, bow: number) => { ears = n; lower = lo; upper = hi; span = bow; };
    switch (family) {
      case "urpu":
        p = [[0, 0], [0.12, 0], [0.74, 0.61], [0.94, 1], [0.93, 1.33], [0.81, 1.59], [0.58, 1.77], [0.27, 1.92], [0.24, 2.3], [0.32, 2.48], [0.47, 2.57]];
        grips(2, 0.67, 1.22, 0.27); stand = 0.43; break;
      case "canaanite-jar":
        p = [[0, 0], [0.12, 0], [0.5, 0.44], [0.72, 1.34], [0.78, 1.86], [0.32, 2.13], [0.22, 2.18], [0.24, 2.29]];
        grips(2, 1.4, 1.84, 0.26); stand = 0.35; break;
      case "egyptian-jar":
        p = [[0, 0], [0.15, 0], [0.45, 0.3], [0.64, 0.87], [0.73, 1.44], [0.72, 1.68], [0.59, 1.98], [0.32, 2.18], [0.33, 2.3]];
        stand = 0.41; break;
      case "majiayao-jar":
        p = [[0, 0], [0.38, 0], [0.83, 0.45], [1, 0.83], [0.98, 1.11], [0.81, 1.39], [0.46, 1.56], [0.43, 1.72], [0.49, 1.83]];
        grips(2, 0.55, 0.89, 0.23); break;
      case "onggi":
        p = [[0, 0], [0.56, 0], [0.69, 0.12], [0.9, 0.68], [1, 1.22], [0.97, 1.55], [0.87, 1.8], [0.67, 2.02], [0.69, 2.11]];
        break;
      case "trade-jar":
        p = [[0, 0], [0.57, 0], [0.62, 0.23], [0.91, 1.02], [0.96, 1.58], [0.89, 1.78], [0.41, 2.03], [0.43, 2.15]];
        grips(4, 1.68, 1.94, 0.17); break;
      case "stoneware-crock":
        p = [[0, 0], [0.82, 0], [0.91, 0.08], [0.94, 1.2], [0.87, 1.33], [0.79, 1.36], [0.84, 1.45]];
        grips(2, 0.99, 1.25, 0.19); break;
      case "olla":
        p = [[0, 0], [0.43, 0], [0.8, 0.17], [0.98, 0.46], [1, 0.73], [0.9, 0.97], [0.57, 1.22], [0.55, 1.33], [0.69, 1.44]];
        grips(2, 0.82, 1.09, 0.18); break;
      case "zir":
        p = [[0, 0], [0.18, 0], [0.78, 0.8], [0.97, 1.45], [0.9, 1.82], [0.64, 2], [0.67, 2.1]];
        stand = 0.43; break;
      case "pithos":
        p = [[0, 0], [0.45, 0], [0.72, 0.54], [0.95, 1.27], [1, 1.66], [0.95, 2], [0.65, 2.3], [0.69, 2.42]];
        grips(4, 1.78, 2.16, 0.23); break;
      default:
        if (shape === "jug") {
          p = [[0, 0], [0.42, 0], [0.7, 0.19], [0.82, 0.47], [0.77, 0.87], [0.57, shoulder + 0.18], [0.32, 1.38], [0.34, 1.64], [0.44, 1.72]];
          grips(1, 0.76, 1.55, 0.39);
        } else if (shape === "amphora") {
          p = [[0, 0], [0.11, 0], [0.22, 0.29], [0.68, 1.06], [0.78, 1.46], [0.69, 1.73], [0.32, 2], [0.24, 2.13], [0.25, 2.47], [0.35, 2.6]];
          grips(2, 1.79, 2.4, 0.28);
        } else if (shape === "bowl") p = [[0, 0], [0.36, 0], [0.42, 0.08], [0.75, 0.22], [0.94, 0.48], [1, 0.62]];
        else if (shape === "bottle") p = [[0, 0], [0.4, 0], [0.42, 0.89], [0.34, 1.11], [0.14, 1.3], [0.14, 1.67], [0.19, 1.74]];
        else if (shape === "pot") p = [[0, 0], [0.56, 0], [0.9, 0.17], [1, 0.49], [0.97, 0.78], [0.76, 0.99], [0.81, 1.09], [0.88, 1.16]];
        else p = [[0, 0], [0.49, 0], [0.72, 0.19], [0.95, 0.6], [0.99, shoulder], [0.87, 1.32], [neck - 0.07, 1.55], [neck, 1.74]];
    }
    const [mouth, height] = p[p.length - 1], bowl = shape === "bowl", sides = s < 0.13 ? 12 : s > 0.26 ? 24 : 16;
    const colour = C(c).multiplyScalar(0.9 + 0.18 * roll), ink = C(family === "porcelain" || family === "stoneware-crock" ? "#21478b" : "#422533");
    const pale = C("#f6dfab"), pattern = colour.getHSL({ h: 0, s: 0, l: 0 }).l > 0.32 ? ink : pale;
    const radius = (h: number) => {
      let i = 1;
      while (i < p.length - 1 && p[i][1] < h) i++;
      const [a, lo] = p[i - 1], [b, hi] = p[i];
      return a + (b - a) * Math.min(1, Math.max(0, (h - lo) / (hi - lo || 1)));
    };
    const lip = Math.min(0.077, mouth * 0.27);
    const inner: Profile = bowl ? [[0.93, 0.63], [0.78, 0.36], [0.42, 0.16], [0, 0.13]]
      : [[mouth - lip, height + 0.014], [mouth - lip * 1.4, height - 0.061], [radius(height - 0.17) - lip, height - 0.17], [0, height - 0.21]];
    const profile: Profile = [...p, ...inner];
    const clay = part(turned(profile, sides), colour, at, [0, 0, 0], s, gloss);
    const { color, position } = clay.attributes;
    for (let i = 0; i < position.count; i++) {
      const j = i % profile.length, v = profile[j][1] / height;
      const shade = j < p.length ? 0.51 + v * 0.72 : bowl ? 0.58 + v * 0.61 : [1.17, 0.52, 0.085, 0.032][j - p.length];
      const foot = family === "trade-jar" && j < 3, scorch = family === "olla" || family === "earthen-pot";
      const k = shade * (scorch ? 0.81 + 0.24 * Math.sin(3 * (position.getX(i) - x) / s + 4 * v) : 1);
      const dye = foot ? C("#d3a575") : colour;
      color.setXYZ(i, dye.r * k, dye.g * k, dye.b * k);
    }
    this.out.push(clay);
    const band = (h: number, width: number, dye: Tint, lift = 0.009) => {
      const bottom = h - width * 0.5, top = h + width * 0.5;
      const points: Profile = [[radius(bottom), bottom], ...p.filter(([, q]) => q > bottom && q < top), [radius(top), top]];
      this.lathe(points.map(([r, q]) => [r + lift, q]), dye, at, s, gloss, undefined, sides);
    };
    if (family === "urpu" || family === "majiayao-jar") {
      const spiral = family === "majiayao-jar", centre = spiral ? 1.16 : 1.27;
      for (const v of [-1, 1]) band(centre + v * 0.311, 0.063, ink);
      if (!spiral) {
        band(2.24, 0.37, "#9d3830");
        this.drum(s * 0.1, s * 0.17, colour, [x, y + 1.7 * s, z + 0.68 * s], { rot: [1.12, 0, 0], sides: 7 });
      }
      // Ribbons of paint on the shoulder, in local angle and height.
      for (let i = 0; i < (spiral ? 7 : 9); i++) {
        const mark = sheet(spiral ? 22 : 8, 1, (u, v, out) => {
          const t = u * Math.PI * (spiral ? 3.24 : 2), k = (spiral ? 0.032 + u * 0.209 : 0.2 / (Math.abs(Math.cos(t)) + Math.abs(Math.sin(t)))) + (v - 0.5) * 0.079;
          const az = i * Math.PI * 2 / (spiral ? 7 : 9) + Math.cos(t) * k * 1.37, h = centre + Math.sin(t) * k, r = radius(h) + 0.022;
          out.set(x + Math.sin(az) * r * s, y + h * s, z + Math.cos(az) * r * s);
        }, spiral ? ink : pale, { gloss });
        this.out.push(mark.deleteAttribute("ink").deleteAttribute("weave"));
      }
    } else if (family === "pithos") {
      for (const h of [0.6, 1.27, 1.65]) band(h, 0.085, colour.clone().multiplyScalar(1.27), 0.032);
    } else if (family === "onggi" || family === "trade-jar") {
      for (const h of [1.41, 1.52]) band(h, 0.046, colour.clone().multiplyScalar(1.72), 0.016);
    } else if (family === "porcelain" || family === "stoneware-crock" || family === "andean") {
      const trim = family === "andean" ? ink : C("#254793");
      band(height * 0.64, height * 0.112, trim);
      for (const h of [0.52, 0.95]) band(height * h, height * 0.033, trim);
    } else if (!family.match(/olla|canaanite|egyptian|zir|cooking|metal|earthen/) && roll < 0.71 && s >= 0.11 && shape !== "bottle") {
      band(height * 0.69, height * 0.104, pattern);
      band(height * 0.78, height * 0.036, pattern === ink ? pale : ink);
    }
    if (stand) this.lathe([[stand, 0], [stand + 0.042, 0.094], [stand, 0.18], [stand - 0.074, 0.18], [stand - 0.11, 0]], STUFF.rope, at, s, 0.15, STUFF.pale, 14);
    for (let i = 0; i < ears; i++) {
      const az = Math.PI / 2 + Math.PI * 2 * i / ears, a = radius(lower), b = radius(upper);
      const loop = strand(9, 6, (t, l) => {
        const rad = (a + (b - a) * t + span * Math.sin(t * Math.PI) - 0.035) * s;
        l.p.set(x + Math.sin(az) * rad, y + s * (lower + (upper - lower) * t), z + Math.cos(az) * rad);
        l.o.set(-Math.cos(az), 0, Math.sin(az)); l.w = s * 0.071; l.h = s * (family === "urpu" ? 0.135 : 0.087);
      }, colour, { gloss });
      this.out.push(loop.deleteAttribute("ink").deleteAttribute("weave"));
    }
    if (lid) {
      const cap: Profile = family === "onggi" ? [[1.16, 0], [1.05, 0.22], [0.68, 0.4], [0.61, 0.46], [0.54, 0.46], [0.49, 0.37], [0, 0.37]]
        : family === "egyptian-jar" ? [[1.06, -0.04], [1, 0.34], [0.25, 1.1], [0, 1.16]]
        : [[1.12, 0], [1.08, 0.14], [0.29, 0.29], [0.23, 0.43], [0, 0.43]];
      this.lathe(cap, lid, [x, y + s * (height - 0.016), z], s * mouth, gloss, C(lid).multiplyScalar(1.25), sides);
    }
    return this;
  }
  /** Cloth hung over an edge, facing the front, in soft folds with a border at its foot. */
  cloth(w: number, h: number, at: P3, c: Tint, weave: Weave, edge: Tint) {
    const hang = (u: number, v: number, out: THREE.Vector3, seam = 0) => {
      const i = Math.min(15, Math.floor(u * 16)), j = Math.min(3, Math.floor(v * 4)), t = u * 16 - i;
      const pick = (row: number, k: number) => folds[row][k] * (1 - t) + folds[row][k + 2] * t;
      const offset = (k: number) => THREE.MathUtils.lerp(pick(j, k), pick(j + 1, k), v * 4 - j) / 1000;
      out.set(at[0] + (u - 0.5 + offset(2 * i)) * w, at[1] - v * h, at[2] + 0.04 + seam + offset(2 * i + 1) * Math.min(h, w, 1.15));
    };
    this.out.push(sheet(16, 4, hang, (u, v) => C(c).multiplyScalar(0.93 + 0.095 * Math.sin(16 * u + 0.55) - 0.14 * (1 - v)), { gloss: 0.08, weave }),
      sheet(16, 1, (u, v, out) => hang(u, 0.89 + v * 0.11, out, 0.008), C(edge), { gloss: 0.1, weave: { kind: "diamond", u: Math.round(w * 9), v: 1, ink: C(c).multiplyScalar(0.7) } }));
    return this;
  }
  sack(s: number, c: Tint, [x, y, z]: P3 = [0, 0, 0], open?: Tint, stripe?: Tint) {
    const seam = C(c).multiplyScalar(0.66), fold = C(c).multiplyScalar(1.12);
    const lean = this.r(24 + Math.round(x * 38 + y * 17)) - 0.5;
    const cloth = sheet(28, 10, (u, v, out) => {
      const a = u * 2 * Math.PI, pleat = Math.sin(a * 8 + 2 * v + 3 * lean);
      const r = s * (0.75 + 0.247 * Math.sin(Math.PI * v) ** 0.58 + pleat * (0.024 + 0.05 * (1 - v) ** 4));
      out.set(x + Math.sin(a) * r + lean * s * Math.sin(Math.PI * v) * 0.21, y + 1.46 * s * (1 - v), z + r * 0.9 * Math.cos(a));
    }, (u, v) => {
      const t = Math.abs(u - Math.round(u)), band = Math.abs(t - 0.147) < 0.025 || Math.abs(t - 0.356) < 0.025;
      return C(band && stripe ? stripe : c).multiplyScalar((1.15 - v * v * 0.56) * (0.94 + 0.16 * Math.sin(16 * Math.PI * u + 2 * v + 3 * lean)));
    }, { closed: true, gloss: 0.04 });
    this.out.push(cloth.deleteAttribute("ink").deleteAttribute("weave"));
    this.drum(0.735 * s, s * 0.04, seam, [x, y, z], { sides: 12, gloss: 0.04 });
    if (open) {
      this.lathe([[0.81, 1.39], [0.83, 1.49], [0.83, 1.63], [0.77, 1.72], [0.65, 1.72], [0.6, 1.4]], c, [x, y, z], [s, s, s * 0.9], 0.05, fold, 14)
        .ball([s * 0.69, s * 0.25, s * 0.62], open, [x, y + s * 1.56, z], 0.07);
    } else {
      this.lathe([[0.81, 1.408], [0.76, 1.471], [0.56, 1.63], [0.2, 1.78], [0.36, 2.04], [0.31, 2.1], [0.07, 1.85]], c, [x, y, z], [s, s, s * 0.9], 0.04, fold, 14)
        .ring(s * 0.24, 0.31, STUFF.dark, [x, y + s * 1.78, z], undefined, 0.09);
      if (s > 0.17) this.rod([x, y + 1.8 * s, z + 0.21 * s], [x + s * 0.34, y + 1.5 * s, z + 0.64 * s], s * 0.044, STUFF.rope);
    }
    return this;
  }
  basket(r: number, h: number, c: Tint, [x, y, z]: P3 = [0, 0, 0], fill?: Tint[]) {
    // A plaited shell, doubled back over the lip. The reed alternates over and under the stakes.
    const flare = 0.13 + this.r(9 + Math.round(x * 22)) * 0.24, dyed = this.r(33) < 0.52;
    const wall = sheet(28, 10, (u, v, out) => {
      const turn = u * Math.PI * 2, plait = Math.cos(turn * 7) * Math.cos(v * Math.PI * 5);
      const rad = r * (0.97 - flare * v ** 1.5 + plait * 0.037);
      out.set(x + Math.sin(turn) * rad, y + h * (1 - v), z + Math.cos(turn) * rad);
    }, (u, v) => {
      const braid = Math.cos(u * 14 * Math.PI) * Math.cos(v * 5 * Math.PI);
      const band = Math.abs(v - 0.5 - braid * 0.09) < 0.078;
      return C(c).lerp(C("#722b23"), dyed && band ? 0.72 : 0).multiplyScalar(1.03 - 0.42 * v + 0.28 * braid + 0.11 * Math.cos(10 * Math.PI * v));
    }, { closed: true, gloss: 0.12 });
    this.out.push(wall.deleteAttribute("weave").deleteAttribute("ink"));
    this.lathe([[0.94, 0.87], [1.03, 0.92], [1.03, 0.99], [0.96, 1.04], [0.88, 1], [0.81, 0.67], [0, 0.64]], C(c).multiplyScalar(0.28), [x, y, z], [r, h, r], 0.1, C(c).multiplyScalar(1.18));
    if (fill) this.heap([x, y + h * 0.72, z], r * 0.7, r * 0.3, 9, fill);
    return this;
  }
  crate(w: number, h: number, d: number, c: Tint, at: P3 = [0, 0, 0], open?: Tint[]) { const [x, y, z] = at, e = C(c).multiplyScalar(0.72); this.box(w, h, d, C(c).multiplyScalar(0.9), [x, y + h / 2, z], { round: 0.04, top: c }); for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(0.07, h * 1.02, 0.07, e, [x + a * (w / 2 - 0.02), y + h / 2, z + b * (d / 2 - 0.02)]); for (const s of [0.12, 0.5, 0.88]) for (const b of [-1, 1]) this.box(w * 1.02, h * 0.2, 0.03, C(c).multiplyScalar(1.02 + s * 0.1), [x, y + h * s, z + b * (d / 2 + 0.004)], { round: 0.2 }); if (open) this.box(w * 0.86, 0.02, d * 0.86, STUFF.soot, [x, y + h + 0.004, z], { gloss: 0 }).heap([x, y + h - 0.04, z], Math.min(w, d) * 0.4, Math.min(w, d) * 0.15, 11, open); return this; }
  /** Coopered staves, a recessed head and hoops that sit flush on the curve. */
  barrel(r: number, h: number, c: Tint, [x, y, z]: P3 = [0, 0, 0], hoop: Tint = STUFF.iron, taru = false, open = false) {
    const stops = taru ? 3 : 6, n = 12 + 2 * Math.floor(3 * this.r(8)), edge = taru ? 1 : 0.808;
    const radius = (v: number) => r * (taru ? 1 - 0.145 * v : 1 - 0.192 * (2 * v - 1) ** 2);
    for (let i = 0; i < n; i++) {
      const shade = C(c).multiplyScalar(0.85 + 0.31 * this.r(i + 12));
      const plank = sheet(2, stops, (u, v, out) => {
        const a = Math.PI * 2 * (i + u) / n, w = radius(v) * (u === 0.5 ? 1.012 : 0.991);
        out.set(x + w * Math.sin(a), y + h * (1 - v), z + w * Math.cos(a));
      }, (u, v) => shade.clone().multiplyScalar((1 - v * 0.3) * (u === 0.5 ? 1.09 : 0.82)), { gloss: 0.22 });
      this.out.push(plank.deleteAttribute("ink").deleteAttribute("weave"));
    }
    this.lathe([[edge * 0.898, 0.55], [edge * 0.988, 0.98], [edge, 1], [edge - 0.088, 1], [edge - 0.088, open ? 0.62 : 0.946], [0, open ? 0.59 : 0.946]], C(c).multiplyScalar(open ? 0.06 : 0.81), [x, y, z], [r, h, r], 0.16, C(c).multiplyScalar(1.26), 2 * n);
    for (const v of taru ? [0.14, 0.22, 0.77, 0.85] : [0.079, 0.318, 0.682, 0.92]) {
      const h0 = taru ? 0.032 : 0.028;
      this.lathe([[-h0, 0], [-h0, 0.022], [h0, 0.022], [h0, 0]].map(([k, l]) => [radius(v - k) + (l + 0.008) * r, h * (1 - v + k)]), hoop, [x, y, z], 1, taru ? 0.1 : 0.68, C(hoop).multiplyScalar(1.54), 20);
    }
    if (!open) for (const a of [-1, 1]) {
      this.box(r * edge * 1.205, 0.008, r * 0.023, STUFF.dark, [x, y + h * 0.947, z + a * r * 0.326], {round:0});
      if (taru) this.box(r * 1.44, h * 0.082, r * 0.137, STUFF.pale, [x, y + h * 0.998, z + a * r * 0.379]);
    }
    return this;
  }
  wheel(r: number, at: P3, n = 10, c: Tint = STUFF.oak, turn = 0) { this.ring(r * 0.96, 0.08, STUFF.iron, at, [0, turn, 0], 0.5).ring(r * 0.86, 0.13, c, at, [0, turn, 0], 0.3); const x = Math.cos(turn), z = -Math.sin(turn); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, q = (k: number): P3 => [at[0] + Math.cos(a) * r * k * x, at[1] + Math.sin(a) * r * k, at[2] + Math.cos(a) * r * k * z]; this.rod(q(0.1), q(0.86), r * 0.055 + 0.008, c); } this.ball([0.07, 0.07, 0.07], STUFF.dark, at); return this; }
  /** Bricks or stones laid round a ring. */
  kerb(r: number, n: number, w: number, h: number, c: Tint, at: P3 = [0, 0, 0]) { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; this.box(((Math.PI * 2 * r) / n) * 0.94, h, w, C(c).multiplyScalar(0.86 + this.r(i) * 0.26), [at[0] + Math.cos(a) * r, at[1] + h / 2, at[2] + Math.sin(a) * r], { rot: [0, -a + Math.PI / 2, 0], round: 0.34, gloss: 0.15 }); } return this; }
  glow(g: THREE.BufferGeometry, at: P3) { const q = g.clone().translate(...at); for (const k of Object.keys(q.attributes)) if (k !== "position" && k !== "normal") q.deleteAttribute(k); this.lit.push(q); this.light ??= new THREE.Vector3(...at); return this; }
  fire(at: P3, s = 1) { this.fires.push([at, s]); this.light ??= new THREE.Vector3(at[0], at[1] + 0.35, at[2]); return this; }
}
/** A candle, and its flame if it is lit. */
export const candle = (m: Maker, at: P3, h = 0.2, lit = true) => { m.drum(0.032, h, "#fff6e0", at, { gloss: 0.4 }).ball([0.036, 0.012, 0.036], "#fff0cc", [at[0], at[1] + h, at[2]]); if (lit) m.glow(new THREE.SphereGeometry(0.028, 8, 6).scale(1, 1.9, 1), [at[0], at[1] + h + 0.055, at[2]]); };
export { C as dye };
