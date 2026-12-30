import * as THREE from "three";
import { ball, cone, part, ring, tube } from "./clay";
import { block, C, dim, type Face, type Works } from "./kit";

const OAK = "#6f4c32", IRON = "#3a3532", STRAW = "#c7ad74";
type Put = (g: THREE.BufferGeometry) => void;
/** What a household keeps against its walls. Each is made facing south with its back to the wall, so wide, and no deeper than the eaves. */
const KEPT: { wide: number; make: (w: Works, put: Put, k: number) => void }[] = [
  // Split logs, stacked for winter.
  { wide: 1.25, make: (w, put, k) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 7 - (j > 3 ? 3 : 0); i++) { const r = 0.075 + w.r(k + i, j) * 0.022, x = -0.52 + i * 0.165 + (j % 2) * 0.07, y = 0.08 + j * 0.135, c = dim(["#7d5a3c", "#8f6a48", "#6b4b32"][(i + j) % 3], 0.9 + w.r(k + j, i) * 0.2); put(part(tube(1, 1, 7), c, [x, y, 0.16], [Math.PI / 2, i, 0], [r, 0.3 + w.r(i, k) * 0.05, r], 0.1)); put(part(tube(1, 1, 7), "#d3b283", [x, y, 0.325], [Math.PI / 2, i, 0], [r * 0.84, 0.03, r * 0.84], 0.1)); } for (const x of [-0.66, 0.62]) put(part(tube(0.9, 1, 6), OAK, [x, 0.4, 0.17], [0, 0, x * 0.06], [0.035, 0.8, 0.035], 0.15)); } },
  // A butt under the eaves for rain.
  { wide: 0.62, make: (_w, put) => { for (const [y, r0, r1] of [[0.18, 0.225, 0.25], [0.45, 0.25, 0.225]]) put(part(tube(r1 / r0, 1, 14), "#7a5638", [0, y, 0.27], [0, 0.2, 0], [r0, 0.29, r0], 0.22, "#94704c")); for (const [y, r] of [[0.1, 0.236], [0.32, 0.256], [0.54, 0.236]]) put(part(tube(1, 1, 14), IRON, [0, y, 0.27], [0, 0, 0], [r, 0.035, r], 0.5)); put(part(tube(1, 1, 14), "#4c6a72", [0, 0.572, 0.27], [0, 0, 0], [0.2, 0.02, 0.2], 0.8)); } },
  // A bench worn in the middle.
  { wide: 1.15, make: (_w, put) => { put(part(block(1.05, 0.08, 0.27, 0.35), dim("#8a6444", 0.8), [0, 0.36, 0.2], [0.03, 0, 0], 1, 0.2, "#a87f58")); for (const x of [-0.38, 0.38]) for (const z of [0.12, 0.29]) put(part(tube(0.8, 1, 6), OAK, [x * 1.03, 0.17, z], [0, 0, -x * 0.25], [0.035, 0.36, 0.035], 0.15)); } },
  // A cartwheel waiting to be mended.
  { wide: 1.0, make: (_w, put) => { const lean = -0.22, at = (x: number, y: number): [number, number, number] => [x, y * Math.cos(lean), 0.2 + y * Math.sin(lean) * 0.7]; put(part(ring(0.11, 22), "#7a5638", at(0, 0.44), [lean, 0, 0], 0.38, 0.2)); put(part(ring(0.05, 22), IRON, at(0, 0.44), [lean, 0, 0], 0.42, 0.4)); put(part(tube(0.8, 1, 10), OAK, at(0, 0.44), [Math.PI / 2 + lean, 0, 0], [0.08, 0.16, 0.08], 0.2)); for (let i = 0; i < 4; i++) put(part(block(0.045, 0.72, 0.045, 0.2), "#8f6a48", at(0, 0.44), [lean, 0, (i * Math.PI) / 4 + 0.2], 1, 0.15)); } },
  // Two skeps on a stand, and nobody sits near them.
  { wide: 1.05, make: (_w, put) => { put(part(block(0.98, 0.07, 0.36, 0.3), "#7d5a3c", [0, 0.34, 0.21], [0, 0, 0], 1, 0.15, "#9a7452")); for (const x of [-0.4, 0.4]) put(part(tube(0.9, 1, 6), OAK, [x, 0.17, 0.21], [0, 0, 0], [0.05, 0.34, 0.05], 0.15)); for (const x of [-0.23, 0.24]) { for (let i = 0; i < 6; i++) { const t = i / 6, r = 0.185 * Math.sqrt(1 - t * t * 0.95); put(part(ring(0.2, 11), dim(STRAW, 0.84 + (i % 2) * 0.16), [x, 0.41 + i * 0.056, 0.21], [Math.PI / 2, 0, 0], [r, r, r * 0.95], 0.05)); } put(part(ball(9, 6), STRAW, [x, 0.7, 0.21], [0, 0, 0], [0.085, 0.05, 0.085], 0.05)); put(part(ball(7, 5), "#241a14", [x, 0.42, 0.395], [0, 0, 0], [0.045, 0.03, 0.02], 0.05)); } } },
  // A broom and a rake.
  { wide: 0.6, make: (_w, put) => { put(part(tube(0.9, 1, 6), "#94704c", [-0.1, 0.62, 0.1], [-0.1, 0, 0.1], [0.022, 1.1, 0.022], 0.15)); put(part(cone(9), "#a58a52", [-0.045, 0.17, 0.15], [-0.1, 0, 0.1], [0.12, 0.36, 0.08], 0.05, "#c4a868")); put(part(tube(0.9, 1, 6), "#7d5a3c", [0.17, 0.62, 0.1], [-0.12, 0, -0.08], [0.02, 1.15, 0.02], 0.15)); put(part(block(0.32, 0.045, 0.05, 0.3), OAK, [0.215, 1.18, 0.03], [0, 0, -0.08], 1, 0.15)); for (let i = 0; i < 5; i++) put(part(tube(0.5, 1, 4), OAK, [0.09 + i * 0.062, 1.13 - i * 0.004, 0.06], [0.5, 0, 0], [0.011, 0.11, 0.011], 0.1)); } },
  // A basket of apples and a churn.
  { wide: 0.78, make: (w, put, k) => { put(part(tube(1.3, 1, 14), "#a37e4a", [-0.16, 0.12, 0.22], [0, 0, 0], [0.16, 0.24, 0.16], 0.1, "#c29a60")); put(part(ring(0.13, 16), "#8a6638", [-0.16, 0.25, 0.22], [Math.PI / 2, 0, 0], 0.205, 0.1)); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.055 * Math.sqrt(i); put(part(ball(7, 5), ["#a63a2c", "#b8862e", "#86963a"][Math.floor(w.r(k, i) * 3)], [-0.16 + Math.cos(a) * r, 0.27 - r * 0.2, 0.22 + Math.sin(a) * r], [0, 0, 0], 0.055, 0.5)); } put(part(tube(0.72, 1, 12), "#8f6a48", [0.22, 0.24, 0.2], [0, 0, 0], [0.13, 0.48, 0.13], 0.2, "#ab8560")); for (const y of [0.1, 0.38]) put(part(tube(1, 1, 12), IRON, [0.22, y, 0.2], [0, 0, 0], [0.137 - y * 0.08, 0.028, 0.137 - y * 0.08], 0.5)); put(part(tube(1, 1, 6), "#a87f58", [0.22, 0.6, 0.2], [0, 0, 0], [0.016, 0.3, 0.016], 0.2)); } },
];
/** Sets out two or three of them along a front, in the gaps the door leaves, and hangs onions and herbs from the eaves. */
export function dooryard(w: Works, f: Face, door: number, eave: number) {
  const taken: [number, number][] = [[door - 1.0, door + 1.0]], many = Math.min(4, 1 + Math.floor(f.long / 3.2) + Math.floor(w.r(3, 130) * 1.6)), lot = Math.floor(w.r(1, 131) * 997), order = KEPT.map((_, i) => i).sort((a, b) => w.r(a * 53 + lot, 7) - w.r(b * 53 + lot, 7));
  let set = 0;
  for (const i of order) {
    const { wide, make } = KEPT[i]; if (set >= many) break;
    // Against the ends first: the middle of a wall is for windows.
    for (const u of [f.long - wide / 2 - 0.1, wide / 2 + 0.1, door + 1.0 + wide / 2, door - 1.0 - wide / 2].sort((a, b) => w.r(Math.round(a * 9), 132 + i) - w.r(Math.round(b * 9), 132 + i))) {
      const a = u - wide / 2, b = u + wide / 2; if (a < 0.02 || b > f.long - 0.02 || taken.some(([c, d]) => a < d && b > c)) continue;
      taken.push([a, b]); make(w, (g) => w.add(f.pin(g, u, 0)), i * 7); set++; break;
    }
  }
  for (let i = 0, n = Math.round(f.long * 0.7); i < n; i++) {
    const u = 0.4 + w.r(i, 133) * (f.long - 0.8); if (Math.abs(u - door) < 0.62 || w.r(i, 134) < 0.45) continue;
    const onions = w.r(i, 135) < 0.5, c = onions ? "#b98a4c" : ["#6f8048", "#8a7a5a", "#7d6a8a"][i % 3], put = (g: THREE.BufferGeometry) => w.add(f.pin(g, u, eave));
    put(part(tube(1, 1, 5), "#8a7348", [0, -0.09, 0.13], [0, 0, 0], [0.009, 0.18, 0.009], 0.1));
    if (onions) for (let k = 0; k < 6; k++) put(part(ball(7, 5), dim(c, 0.86 + (k % 3) * 0.12), [Math.cos(k * 2.4) * 0.04, -0.2 - k * 0.042, 0.13 + Math.sin(k * 2.4) * 0.04], [0, 0, 0], [0.042, 0.038, 0.042], 0.4)); else put(part(cone(7), c, [0, -0.29, 0.13], [0, 0, 0], [0.085, 0.24, 0.06], 0.05, dim(c, 0.6)));
  }
}
/** Rounded field stones half sunk along the foot of a wall. */
export function boulders(w: Works, f: Face, y: number, c: string, skip?: [number, number]) {
  for (let u = 0.02, i = 0; u < f.long; i++) {
    const r = 0.13 + w.r(i, 141 + Math.round(f.long)) * 0.11, m = u + r * 0.92; u += r * 1.72;
    if (skip && m > skip[0] && m < skip[1]) continue;
    const tone = C(c).lerp(C(["#8f8a80", "#b5a78e", "#7d776e"][i % 3]), 0.45).multiplyScalar(0.82 + w.r(i, 142) * 0.34); w.add(f.pin(part(ball(7, 6), tone.clone().multiplyScalar(0.7), [0, r * 0.48, 0.035], [w.r(i, 143) * 0.5, i, w.r(i, 144) * 0.4 - 0.2], [r, r * 0.8, r * 0.72], 0.2, tone), m, y));
    if (w.r(i, 145) < 0.34) w.add(f.pin(part(ball(6, 5), tone.clone().multiplyScalar(0.76), [r * 0.7, r * 1.12, 0.01], [0, i, 0], [r * 0.62, r * 0.46, r * 0.5], 0.2, tone), m, y));
  }
}
/** A flower as it looks from the street: a disc of petals with a bright eye. */
export const floret = (at: [number, number, number], r: number, petal: THREE.ColorRepresentation, face = 0.5) => { const g = new THREE.CircleGeometry(1, 10), p = g.attributes.position; g.deleteAttribute("uv"); for (let i = 1; i < p.count; i++) { const k = i % 2 ? 1 : 0.58; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, 0.18); } g.computeVertexNormals(); return [part(g, petal, at, [-face, 0, 0], r, 0.2), part(ball(6, 4), "#d9ad45", [at[0], at[1] + 0.1 * r, at[2] + 0.12 * r], [0, 0, 0], r * 0.3, 0.3)]; };
/** A trough under a window, planted and spilling over. */
export function flowerbox(w: Works, f: Face, u: number, y: number, W: number, hue: string, n: number) {
  const put = (g: THREE.BufferGeometry) => w.add(f.pin(g, u, y)); put(part(block(W + 0.14, 0.17, 0.2, 0.25), dim("#7d5a3c", 0.8), [0, -0.17, 0.17], [0, 0, 0], 1, 0.15, "#94704c"));
  const leaves = Math.round(W / 0.085); for (let i = 0; i < leaves; i++) { const x = -W / 2 + ((i + 0.5) / leaves) * W, k = w.r(i + n, 151); put(part(ball(7, 5), ["#3f6a2e", "#56853a", "#2f5a2c"][i % 3], [x, -0.07 + k * 0.06, 0.18 + (i % 2) * 0.07], [0.3, i, k - 0.5], [0.075, 0.07 + k * 0.03, 0.06], 0.25, "#8fb052")); if (k > 0.55) put(part(ball(6, 5), "#4c7a34", [x, -0.2 - k * 0.08, 0.27], [0, 0, 0], [0.045, 0.09, 0.03], 0.2, "#7fa048")); }
  const pale = C(hue).lerp(C("#fff1e0"), 0.45); for (let i = 0, m = Math.round(W / 0.13); i < m; i++) for (const g of floret([-W / 2 + ((i + 0.5) / m) * W + (w.r(i, 152 + n) - 0.5) * 0.05, 0.03 + w.r(i, 153 + n) * 0.07, 0.24 + (i % 2) * 0.06], 0.062 + w.r(i, 154) * 0.016, i % 3 ? hue : pale, 0.6)) put(g);
}
