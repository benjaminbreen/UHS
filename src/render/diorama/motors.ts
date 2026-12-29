import * as THREE from "three";
import { ball, block, part, ring, tube, turned } from "./clay";

type V2 = readonly [number, number];
/** A motor vehicle in metres, nose at 0, from the same measurements as its sprite (`scripts/art/props_b/vehicles.py`). */
export type Motor = {
  L: number; W: number; H: number; belt: number; r: number; wheels: V2;
  /** The deck line, nose to tail. */
  line: readonly V2[];
  /** The windscreen's foot and head, then the rear window's head and foot. */
  cabin: readonly [number, number, number, number];
  tuck: number; nose: number; tail: number; clear?: number; hub: "spoke" | "wire" | "white" | "cap" | "steel" | "alloy"; lamp?: "twin" | "rect" | "bar"; lampZ: number; lampIn?: number;
  grille?: number; grilleZ?: V2; bumper?: "none" | "black"; seams: readonly number[]; paints: readonly string[]; top?: string;
  /** Bonnet narrower than the body, with wings and running boards standing clear. */
  hood?: number; fin?: boolean; trim?: number; bed?: number; blind?: boolean; pod?: readonly [number, number, number]; canvas?: boolean;
};
const PAINT: Record<string, string> = { black: "#2b2b33", green: "#2f6b4a", maroon: "#7d2733", navy: "#2d4170", brown: "#7a4f34", beige: "#dcc7a0", turquoise: "#3fb5b0", pink: "#ec8f9c", red: "#cc3a32", mint: "#a4d6b4", sky: "#86b9d8", gold: "#c69a45", blue: "#2f62a8", white: "#efece2", silver: "#b7bcc3", grey: "#868c94", olive: "#7b7d46", cream: "#f0e2bb", yellow: "#eebf3c", orange: "#df7a35", teal: "#2f8488" };
export const MOTORS: Record<string, Motor> = {
  "tourer-1915": { L: 3.4, W: 1.68, H: 2, belt: 1.12, r: 0.4, wheels: [0.72, 2.8], line: [[0, 0.95], [0.1, 1.2], [1.05, 1.24], [1.15, 1.12], [3.4, 1.12]], cabin: [1.2, 1.3, 3.05, 3.35], tuck: 0, nose: 0.1, tail: 0.2, clear: 0.5, hub: "spoke", lampZ: 0.95, lampIn: -0.1, grille: 0.3, grilleZ: [0.5, 1.18], bumper: "none", seams: [2.1], paints: ["black", "black", "green"], hood: 0.34, canvas: true },
  "sedan-1935": { L: 4.5, W: 1.75, H: 1.72, belt: 1.08, r: 0.36, wheels: [0.95, 3.75], line: [[0, 0.95], [0.15, 1.12], [1.5, 1.14], [1.6, 1.08], [3.9, 1.05], [4.5, 0.8]], cabin: [1.6, 1.85, 3.35, 4.1], tuck: 0.08, nose: 0.25, tail: 0.55, clear: 0.46, hub: "wire", lampZ: 0.95, lampIn: 0.02, grille: 0.3, grilleZ: [0.5, 1.05], seams: [2.6, 3.4], paints: ["black", "maroon", "navy", "brown"], hood: 0.46 },
  "fastback-1948": { L: 5, W: 1.9, H: 1.58, belt: 0.98, r: 0.36, wheels: [1.1, 4], line: [[0, 0.72], [0.2, 0.9], [1.7, 0.98], [4.2, 0.9], [5, 0.6]], cabin: [1.8, 2.15, 3, 4.6], tuck: 0.12, nose: 0.5, tail: 0.8, hub: "white", lampZ: 0.72, grille: 0.55, grilleZ: [0.46, 0.66], trim: 0.62, seams: [2.4, 3.3], paints: ["green", "maroon", "beige", "navy"] },
  "hardtop-1957": { L: 5.1, W: 1.95, H: 1.44, belt: 0.92, r: 0.36, wheels: [1.05, 4], line: [[0, 0.78], [0.15, 0.88], [1.8, 0.9], [4.4, 0.9], [5.1, 0.82]], cabin: [1.85, 2.2, 3.1, 3.9], tuck: 0.14, nose: 0.2, tail: 0.2, hub: "white", lamp: "twin", lampZ: 0.74, lampIn: 0.12, grille: 0.7, grilleZ: [0.46, 0.7], trim: 0.66, seams: [2.45, 3.4], paints: ["turquoise", "pink", "red", "mint", "sky"], top: "white", fin: true },
  "sedan-1968": { L: 5.4, W: 2, H: 1.4, belt: 0.9, r: 0.36, wheels: [1.2, 4.2], line: [[0, 0.82], [0.1, 0.86], [2, 0.88], [4.8, 0.88], [5.4, 0.84]], cabin: [2, 2.4, 3.4, 4], tuck: 0.14, nose: 0.15, tail: 0.15, hub: "cap", lamp: "twin", lampZ: 0.68, lampIn: 0.12, grille: 0.8, grilleZ: [0.46, 0.76], trim: 0.6, seams: [2.6, 3.6], paints: ["gold", "green", "blue", "maroon", "white", "brown"], top: "black" },
  "compact-1985": { L: 4.4, W: 1.7, H: 1.4, belt: 0.9, r: 0.31, wheels: [0.95, 3.45], line: [[0, 0.7], [0.1, 0.78], [1.4, 0.84], [3.9, 0.86], [4.4, 0.84]], cabin: [1.45, 1.95, 3, 3.75], tuck: 0.12, nose: 0.18, tail: 0.12, hub: "steel", lamp: "rect", lampZ: 0.62, lampIn: 0.2, grille: 0.45, grilleZ: [0.5, 0.7], bumper: "black", seams: [2.05, 3], paints: ["silver", "red", "navy", "beige", "white"] },
  "sedan-2005": { L: 4.8, W: 1.8, H: 1.46, belt: 0.98, r: 0.33, wheels: [0.98, 3.75], line: [[0, 0.6], [0.2, 0.78], [1.3, 0.9], [4.2, 0.98], [4.8, 0.9]], cabin: [1.35, 2.05, 3.1, 4.1], tuck: 0.16, nose: 0.55, tail: 0.45, hub: "alloy", lamp: "rect", lampZ: 0.7, lampIn: 0.24, grille: 0.4, grilleZ: [0.52, 0.66], bumper: "none", seams: [2.2, 3.1], paints: ["silver", "grey", "white", "blue", "black", "red"] },
  "suv-2010": { L: 4.9, W: 1.95, H: 1.82, belt: 1.2, r: 0.4, wheels: [1, 3.95], line: [[0, 0.85], [0.2, 1.05], [1.2, 1.15], [4.8, 1.2], [4.9, 1.1]], cabin: [1.25, 1.95, 4.6, 4.85], tuck: 0.1, nose: 0.35, tail: 0.18, clear: 0.28, hub: "alloy", lamp: "rect", lampZ: 0.98, lampIn: 0.25, grille: 0.5, grilleZ: [0.7, 0.95], bumper: "black", seams: [2.3, 3.3], paints: ["black", "white", "silver", "navy", "grey"] },
  "pickup-1975": { L: 5.2, W: 2, H: 1.75, belt: 1.12, r: 0.38, wheels: [1.1, 4.1], line: [[0, 1], [0.1, 1.08], [1.8, 1.12], [5.2, 1.12]], cabin: [1.8, 2.2, 2.75, 2.9], tuck: 0.08, nose: 0.15, tail: 0.05, clear: 0.28, hub: "steel", lampZ: 0.85, lampIn: 0.15, grille: 0.8, grilleZ: [0.55, 0.98], seams: [2.75], paints: ["olive", "brown", "white", "sky", "red"], bed: 2.95 },
  beetle: { L: 4.05, W: 1.55, H: 1.5, belt: 0.95, r: 0.33, wheels: [0.72, 3.1], line: [[0, 0.55], [0.25, 0.78], [0.9, 0.9], [1.2, 0.93], [3.3, 0.95], [4.05, 0.6]], cabin: [1.2, 1.6, 2.4, 3.9], tuck: 0.18, nose: 0.6, tail: 0.7, hub: "steel", lampZ: 0.72, lampIn: 0.14, seams: [1.95], paints: ["beige", "sky", "red", "green", "yellow", "white"], hood: 0.62 },
  "city-car": { L: 3, W: 1.32, H: 1.32, belt: 0.78, r: 0.26, wheels: [0.58, 2.42], line: [[0, 0.5], [0.2, 0.62], [0.7, 0.72], [2.5, 0.76], [3, 0.62]], cabin: [0.75, 1.1, 2.1, 2.85], tuck: 0.14, nose: 0.45, tail: 0.55, hub: "steel", lampZ: 0.56, lampIn: 0.12, seams: [1.5], paints: ["cream", "red", "sky", "mint", "white"] },
  "deux-chevaux": { L: 3.85, W: 1.48, H: 1.6, belt: 0.92, r: 0.32, wheels: [0.72, 3.1], line: [[0, 0.7], [0.15, 0.78], [1.1, 0.88], [1.25, 0.9], [3.5, 0.9], [3.85, 0.75]], cabin: [1.25, 1.55, 2.5, 3.7], tuck: 0.1, nose: 0.3, tail: 0.5, clear: 0.28, hub: "steel", lampZ: 0.88, lampIn: 0, grille: 0.3, grilleZ: [0.45, 0.72], seams: [2, 2.7], paints: ["grey", "beige", "yellow", "maroon"], top: "grey", hood: 0.6 },
  mini: { L: 3.05, W: 1.4, H: 1.35, belt: 0.84, r: 0.24, wheels: [0.4, 2.45], line: [[0, 0.62], [0.1, 0.72], [0.8, 0.78], [2.9, 0.8], [3.05, 0.7]], cabin: [0.85, 1.15, 2.6, 2.95], tuck: 0.12, nose: 0.15, tail: 0.12, hub: "steel", lampZ: 0.64, lampIn: 0.12, grille: 0.3, grilleZ: [0.38, 0.62], seams: [1.6], paints: ["red", "green", "sky", "cream", "black"], top: "white" },
  "cab-uk": { L: 4.6, W: 1.75, H: 1.78, belt: 1.02, r: 0.33, wheels: [0.95, 3.8], line: [[0, 0.85], [0.15, 0.98], [1.3, 1], [3.9, 1], [4.6, 0.85]], cabin: [1.35, 1.65, 3.9, 4.35], tuck: 0.08, nose: 0.3, tail: 0.45, hub: "steel", lampZ: 0.85, lampIn: 0.1, grille: 0.3, grilleZ: [0.5, 0.92], seams: [1.9, 3.2], paints: ["black", "black", "maroon"], hood: 0.62, pod: [1.7, 0.14, 0.12] },
  volga: { L: 4.8, W: 1.8, H: 1.6, belt: 0.98, r: 0.36, wheels: [1.05, 3.75], line: [[0, 0.8], [0.15, 0.92], [1.6, 0.96], [4.2, 0.92], [4.8, 0.78]], cabin: [1.7, 2.05, 3, 4.1], tuck: 0.12, nose: 0.4, tail: 0.6, hub: "white", lampZ: 0.78, grille: 0.55, grilleZ: [0.46, 0.75], trim: 0.66, seams: [2.35, 3.25], paints: ["black", "cream", "mint", "grey"] },
  lada: { L: 4.1, W: 1.61, H: 1.44, belt: 0.92, r: 0.3, wheels: [0.85, 3.25], line: [[0, 0.72], [0.1, 0.8], [1.3, 0.84], [3.6, 0.88], [4.1, 0.84]], cabin: [1.35, 1.8, 2.75, 3.45], tuck: 0.12, nose: 0.12, tail: 0.1, hub: "steel", lamp: "twin", lampZ: 0.64, lampIn: 0.1, grille: 0.55, grilleZ: [0.5, 0.72], seams: [1.95, 2.8], paints: ["white", "beige", "orange", "sky", "green", "red"] },
  ambassador: { L: 4.33, W: 1.66, H: 1.6, belt: 1, r: 0.34, wheels: [0.95, 3.5], line: [[0, 0.82], [0.2, 0.95], [1.4, 0.98], [3.9, 0.95], [4.33, 0.8]], cabin: [1.45, 1.8, 2.8, 3.8], tuck: 0.1, nose: 0.45, tail: 0.5, hub: "cap", lampZ: 0.82, lampIn: 0.1, grille: 0.5, grilleZ: [0.46, 0.8], seams: [2.1, 2.95], paints: ["white", "white", "black", "cream"] },
  kei: { L: 3.39, W: 1.47, H: 1.6, belt: 0.95, r: 0.27, wheels: [0.55, 2.8], line: [[0, 0.7], [0.2, 0.82], [0.55, 0.88], [3.3, 0.92], [3.39, 0.85]], cabin: [0.6, 1.05, 3.1, 3.35], tuck: 0.08, nose: 0.25, tail: 0.08, hub: "steel", lamp: "rect", lampZ: 0.74, lampIn: 0.14, grille: 0.2, grilleZ: [0.55, 0.7], bumper: "black", seams: [1.6, 2.5], paints: ["white", "silver", "mint", "cream", "blue"] },
  van: { L: 4.5, W: 1.75, H: 1.95, belt: 1.08, r: 0.33, wheels: [0.7, 3.4], line: [[0, 0.95], [0.15, 1.02], [0.4, 1.06], [4.5, 1.06]], cabin: [0.4, 0.75, 4.35, 4.5], tuck: 0.05, nose: 0.35, tail: 0.1, hub: "steel", lampZ: 0.8, lampIn: 0.12, grille: 0.3, grilleZ: [0.55, 0.78], trim: 0.72, seams: [1.45, 2.45, 3.45], paints: ["sky", "orange", "green", "red", "cream"], top: "white" },
  "ev-2030": { L: 4.6, W: 1.88, H: 1.6, belt: 0.95, r: 0.36, wheels: [0.95, 3.85], line: [[0, 0.62], [0.25, 0.8], [1.25, 0.92], [4.3, 1], [4.6, 0.9]], cabin: [1.25, 2.05, 3.3, 4.45], tuck: 0.16, nose: 0.6, tail: 0.45, hub: "alloy", lamp: "bar", lampZ: 0.74, bumper: "none", seams: [2.3, 3.3], paints: ["white", "silver", "grey", "black", "teal", "blue"] },
  "ev-mini": { L: 2.95, W: 1.5, H: 1.62, belt: 0.92, r: 0.27, wheels: [0.5, 2.45], line: [[0, 0.66], [0.15, 0.78], [0.5, 0.84], [2.85, 0.88], [2.95, 0.82]], cabin: [0.55, 0.95, 2.7, 2.9], tuck: 0.08, nose: 0.25, tail: 0.1, hub: "alloy", lamp: "rect", lampZ: 0.72, lampIn: 0.14, bumper: "black", seams: [1.55], paints: ["mint", "pink", "sky", "white", "yellow"], top: "white" },
  robotaxi: { L: 4.5, W: 1.92, H: 1.74, belt: 0.95, r: 0.36, wheels: [0.85, 3.65], line: [[0, 0.7], [0.3, 0.9], [0.7, 0.95], [3.9, 0.98], [4.5, 0.86]], cabin: [0.75, 1.35, 3.6, 4.3], tuck: 0.12, nose: 0.55, tail: 0.5, hub: "alloy", lamp: "bar", lampZ: 0.8, bumper: "none", seams: [2.3], paints: ["white", "white", "sky"], pod: [2.5, 0.2, 0.18] },
  "delivery-pod": { L: 2.7, W: 1.12, H: 1.7, belt: 0.9, r: 0.25, wheels: [0.45, 2.25], line: [[0, 0.8], [0.1, 0.88], [2.7, 0.9]], cabin: [0.12, 0.45, 2.6, 2.7], tuck: 0.03, nose: 0.25, tail: 0.1, hub: "steel", lamp: "bar", lampZ: 0.7, bumper: "black", seams: [1, 1.55, 2.1], paints: ["white", "orange", "sky"], top: "white", blind: true, pod: [0.5, 0.12, 0.12] },
};
const CHROME = "#dfe3e8", RUBBER = "#24222a", GLASS = new THREE.Color("#33475a");
const along = (l: readonly V2[], x: number) => { let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const [a, b] = [l[i - 1], l[i]], t = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0] || 1))); return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t); };
/** A closed shell drawn through cross-sections, each a rounded box `w` to a side between two heights. `n` squares its shoulders. */
function shell(at: { z: number; w: number; lo: number; hi: number; n: number }[], colour: THREE.ColorRepresentation, gloss: number, shade: THREE.ColorRepresentation = colour) {
  // The stations may run nose to tail or tail to nose.
  const M = 22, fore = at[0].z < at[at.length - 1].z, pos: number[] = [], index: number[] = [];
  for (const s of at) for (let j = 0; j <= M; j++) { const a = (j / M) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), k = 2 / s.n; pos.push(Math.sign(c) * Math.abs(c) ** k * s.w, (s.lo + s.hi) / 2 + Math.sign(d) * Math.abs(d) ** k * ((s.hi - s.lo) / 2), s.z); }
  for (let i = 0; i < at.length - 1; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; index.push(...(fore ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, a + 1, b, b + 1])); }
  for (const [i, flip] of [[0, fore], [at.length - 1, !fore]] as const) { const c = pos.length / 3, s = at[i]; pos.push(0, (s.lo + s.hi) / 2, s.z); for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; index.push(c, ...(flip ? [a + 1, a] : [a, a + 1])); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // The seam's two edges share a normal.
  const q = g.attributes.normal; for (let i = 0; i < at.length; i++) { const a = i * (M + 1), b = a + M; const v = new THREE.Vector3().fromBufferAttribute(q, a).add(new THREE.Vector3().fromBufferAttribute(q, b)).normalize(); q.setXYZ(a, v.x, v.y, v.z); q.setXYZ(b, v.x, v.y, v.z); }
  return part(g, shade, [0, 0, 0], [0, 0, 0], 1, gloss, colour);
}
export { shell };
export function wheel(out: THREE.BufferGeometry[], x: number, y: number, z: number, r: number, hub: Motor["hub"], paint: THREE.ColorRepresentation, thick = 0.2) {
  const s = Math.sign(x), on = (c: THREE.ColorRepresentation, k: number, w: number, o: number, gloss = 0.9) => out.push(part(tube(1, 1, 22), c, [x + s * o, y, z], [0, 0, Math.PI / 2], [r * k, w, r * k], gloss));
  if (hub === "spoke" || hub === "wire") {
    out.push(part(ring(0.15, 28), RUBBER, [x, y, z], [0, Math.PI / 2, 0], r * 0.87, 0.25), part(ring(0.09, 26), hub === "wire" ? CHROME : "#a57a45", [x, y, z], [0, Math.PI / 2, 0], r * 0.72, 0.5));
    for (let i = 0, n = hub === "wire" ? 9 : 6; i < n; i++) out.push(part(block(0.035, r * 1.46, hub === "wire" ? 0.02 : 0.05, 0.3), hub === "wire" ? CHROME : "#b98a50", [x, y, z], [(i / n) * Math.PI, 0, 0], 1, 0.5));
    on(hub === "wire" ? CHROME : "#d1b25c", 0.2, thick + 0.05, 0.02);
    return;
  }
  out.push(part(turned([[0.55, -0.5], [0.9, -0.5], [1, -0.34], [1, 0.34], [0.9, 0.5], [0.55, 0.5]], 26), RUBBER, [x, y, z], [0, 0, Math.PI / 2], [r, thick, r], 0.25));
  if (hub === "white") { on("#f3efe4", 0.8, thick, 0.012, 0.4); on(RUBBER, 0.62, thick, 0.018, 0.4); }
  on(hub === "steel" ? new THREE.Color(paint).lerp(new THREE.Color("#c9ccd2"), 0.55) : "#aeb3bb", 0.58, thick, 0.022);
  if (hub === "alloy") for (let i = 0; i < 5; i++) out.push(part(block(0.02, r * 0.5, r * 0.17, 0.3), "#e8ebef", [x + s * (thick / 2 + 0.035), y + Math.cos(i * 1.257) * r * 0.29, z + Math.sin(i * 1.257) * r * 0.29], [i * 1.257, 0, 0], 1, 0.95));
  else out.push(part(ball(14, 8), CHROME, [x + s * (thick / 2 + 0.02), y, z], [0, 0, 0], [0.05, r * 0.32, r * 0.32], 1));
}
/** A car facing +z, standing on its wheels. */
export function motor(name: string, dye: number) {
  const m = MOTORS[name] ?? MOTORS["sedan-1968"], out: THREE.BufferGeometry[] = [], paint = new THREE.Color(PAINT[m.paints[dye % m.paints.length]]), deep = paint.clone().multiplyScalar(0.62), lid = m.top ? new THREE.Color(PAINT[m.top]) : m.canvas ? new THREE.Color("#4b4038") : paint, clear = m.clear ?? 0.2, z = (x: number) => m.L / 2 - x, half = m.W / 2, chrome = m.bumper === "black" ? "#3a3a42" : CHROME;
  // Seen from above, how far in the side comes at the nose and tail.
  const plan = (x: number) => { const a = Math.max(0, 1 - x / Math.max(0.12, m.nose)), b = Math.max(0, 1 - (m.L - x) / Math.max(0.12, m.tail)); return Math.sqrt(Math.max(0.12, 1 - 0.55 * a * a - 0.55 * b * b)); };
  const winged = !!m.hood, n = m.nose > 0.38 ? 3.6 : 5.2, hoodEnd = m.cabin[0] + 0.02, stop = m.bed ?? m.L;
  const stations: number[] = [];
  for (let x = 0; x <= 1; x += 1 / 22) stations.push(x * m.L);
  if (winged) {
    // A narrow bonnet between wings, then the body proper.
    const w = m.hood! * (m.hood! > 0.55 ? 1 : 1);
    out.push(shell(stations.filter((x) => x < hoodEnd).concat(hoodEnd).map((x) => ({ z: z(x), w: w * (0.86 + 0.14 * Math.min(1, x / 0.5)) * (x < 0.02 ? 0.82 : 1), lo: clear, hi: along(m.line, x) - (x < 0.02 ? 0.08 : 0), n: 3.2 })), paint, 0.95, deep));
    out.push(shell([hoodEnd - 0.06, ...stations.filter((x) => x > hoodEnd), m.L].map((x) => ({ z: z(x), w: (half - 0.2) * (x > m.L - 0.6 ? 0.72 + 0.28 * Math.sqrt(Math.max(0, (m.L - x) / 0.6)) : 1), lo: clear, hi: along(m.line, x), n: m.canvas ? 6 : 4 })), paint, 0.95, deep));
    for (const s of [-1, 1]) for (const wx of m.wheels) {
      const R = m.r * 1.3, K = 9, pts = Array.from({ length: K + 1 }, (_, i) => { const a = -0.42 + (i / K) * (Math.PI * 0.94); return { y: m.r + Math.sin(a) * R * 0.94, z: z(wx) + Math.cos(a) * R }; });
      for (let i = 0; i < K; i++) { const p = pts[i], q = pts[i + 1], l = Math.hypot(q.y - p.y, q.z - p.z); out.push(part(block(0.32, 0.06, l * 1.16, 0.42), m.canvas ? "#24232a" : paint, [s * (half - 0.13), (p.y + q.y) / 2, (p.z + q.z) / 2], [Math.atan2(-(q.y - p.y), q.z - p.z), 0, 0], 1, 0.9)); }
    }
    for (const s of [-1, 1]) out.push(part(block(0.26, 0.05, m.wheels[1] - m.wheels[0] - m.r * 2.3, 0.3), "#2b2a31", [s * (half - 0.13), clear - 0.1, z((m.wheels[0] + m.wheels[1]) / 2)], [0, 0, 0], 1, 0.4));
  } else {
    out.push(shell(stations.filter((x) => x < stop).concat(stop).map((x) => ({ z: z(x), w: half * plan(x), lo: clear + 0.05 * (1 - plan(x)), hi: along(m.line, x), n })), paint, 0.95, deep));
    if (m.bed) { const l = m.L - m.bed, c = z((m.bed + m.L) / 2); out.push(part(block(m.W - 0.1, 0.36, l, 0.1), deep, [0, 0.5, c], [0, 0, 0], 1, 0.6), part(block(m.W - 0.3, 0.05, l - 0.1, 0.1), "#4d4a52", [0, 0.71, c], [0, 0, 0], 1, 0.3)); for (const s of [-1, 1]) out.push(part(block(0.13, 0.5, l, 0.3), paint, [s * (half - 0.08), 0.87, c], [0, 0, 0], 1, 0.95, paint)); out.push(part(block(m.W - 0.12, 0.5, 0.1, 0.3), paint, [0, 0.87, z(m.L) + 0.05], [0, 0, 0], 1, 0.95)); for (let i = 0; i < 3; i++) out.push(part(block(0.5, 0.34, 0.42, 0.2), i % 2 ? "#b98a50" : "#8f6a40", [(i - 1) * 0.52, 0.9, c - 0.4 + (i % 2) * 0.5], [0, i * 0.3, 0], 1, 0.2)); }
    // Wheel arches: a dark well with the body's lip rolled round it.
    for (const s of [-1, 1]) for (const wx of m.wheels) out.push(part(tube(1, 1, 24), "#1b1a20", [s * (half - 0.09), m.r + 0.02, z(wx)], [0, 0, Math.PI / 2], [m.r * 1.2, 0.2, m.r * 1.2], 0.1), part(ring(0.075, 28), paint, [s * (half + 0.006), m.r + 0.02, z(wx)], [0, Math.PI / 2, 0], m.r * 1.2, 0.95));
  }
  // The greenhouse: glass all round, a roof on it, and the pillars that carry it.
  const [a, b, c, d] = m.cabin, base = winged ? half - 0.24 : half - 0.07, head = base - m.tuck, foot = (x: number) => along(m.line, x) - 0.03, roof = m.H - 0.075;
  if (m.canvas) {
    // Open sides, two bench seats and a folding top on bows.
    for (const x of [a + 0.5, a + 1.35]) out.push(part(block(base * 1.7, 0.16, 0.5, 0.3), "#6b2f2a", [0, 1.12, z(x)], [0, 0, 0], 1, 0.4), part(block(base * 1.7, 0.42, 0.14, 0.3), "#7a3730", [0, 1.32, z(x + 0.26)], [0.14, 0, 0], 1, 0.4));
    for (const s of [-1, 1]) for (const x of [a + 0.06, 2.1, d - 0.1]) out.push(part(tube(1, 1, 8), "#c9a24a", [s * base * 0.94, (1.1 + roof) / 2, z(x)], [0, 0, 0], [0.022, roof - 1.1, 0.022], 0.8));
    out.push(part(block(base * 1.8, 0.46, 0.03, 0.1), "#a9c4d4", [0, 1.42, z(a + 0.04)], [0, 0, 0], 1, 1), part(ring(0.09, 18), "#2b2126", [-0.32, 1.26, z(a + 0.24)], [0.9, 0, 0], 0.16, 0.5));
  } else {
    const mid = (x: number) => (x < b ? (x - a) / (b - a) : x > c ? (d - x) / (d - c) : 1), rows: { z: number; w: number; lo: number; hi: number; n: number }[] = [];
    for (let i = 0; i <= 14; i++) { const x = a + ((d - a) * i) / 14, t = Math.max(0.02, mid(x)), hi = foot(x) + (roof - foot(x)) * Math.sin(Math.min(1, t) * Math.PI * 0.5) ** 0.8; rows.push({ z: z(x), w: base + (head - base) * t * 0.72, lo: foot(x) - 0.12, hi, n: 5.5 }); }
    out.push(shell(rows, m.blind ? lid : GLASS, 1, m.blind ? lid : new THREE.Color("#5f7f98")));
    out.push(shell(Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = b - 0.1 + (c - b + 0.2) * t, e = Math.sin(Math.max(0.05, Math.min(1, Math.min(t, 1 - t) * 5)) * Math.PI * 0.5); return { z: z(x), w: (head + 0.035) * (0.86 + 0.14 * e), lo: roof - 0.05, hi: roof - 0.02 + 0.09 * e, n: 3.4 }; }), lid, 0.95));
    const post = (x0: number, x1: number, wide: number) => { for (const s of [-1, 1]) { const y0 = foot(x0) + 0.0, y1 = roof, dx = s * (head - base) * 0.9, l = Math.hypot(y1 - y0, x1 - x0, dx); const g = part(block(0.07, l, wide, 0.3), lid, [0, 0, 0], [0, 0, 0], 1, 0.95); const m4 = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, y1 - y0, -(x1 - x0)).normalize())).setPosition(s * base + dx / 2, (y0 + y1) / 2, z((x0 + x1) / 2)); out.push(g.applyMatrix4(m4)); } };
    post(a + 0.02, b, 0.075); post(d - 0.06, c, Math.min(0.16, 0.08 + (d - c) * 0.1)); for (const x of m.seams) if (x > b + 0.1 && x < c - 0.05) post(x, x, 0.085);
    if (m.blind) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) out.push(part(block(0.02, 0.24, 0.46, 0.12), i % 4 ? "#f6f4ee" : paint, [s * (base + 0.03), 0.66 + Math.floor(i / 3) * 0.29, z(0.82 + (i % 3) * 0.54)], [0, 0, 0], 1, 0.6));
  }
  if (m.canvas) out.push(shell(Array.from({ length: 9 }, (_, i) => { const t = i / 8, e = Math.sin(Math.min(1, Math.min(t, 1 - t) * 6 + 0.12) * Math.PI * 0.5); return { z: z(a + (d - a) * t), w: base + 0.02, lo: roof - 0.1, hi: roof - 0.02 + 0.09 * e, n: 5 }; }), lid, 0.15));
  // Doors, handles, trim.
  const side = winged ? half - 0.2 : half;
  for (const s of [-1, 1]) { for (const x of [...m.seams, b - 0.12]) out.push(part(block(0.012, along(m.line, x) - clear - 0.2, 0.022, 0.1), deep, [s * (side * (winged ? 1 : plan(x)) + 0.001), (along(m.line, x) + clear) / 2, z(x)], [0, 0, 0], 1, 0.3)); for (const x of m.seams) out.push(part(block(0.045, 0.045, 0.2, 0.4), CHROME, [s * (side + 0.012), along(m.line, x) - 0.16, z(x - 0.2)], [0, 0, 0], 1, 1)); if (m.trim) out.push(part(block(0.03, 0.04, m.L * 0.8, 0.4), m.top === "white" && m.H > 1.9 ? "#f6f2e6" : CHROME, [s * (half + 0.005), m.trim, 0], [0, 0, 0], 1, 1)); if (!winged || m.H < 1.8) out.push(part(ball(10, 8), paint, [s * (side + 0.08), foot(a) + 0.12, z(a + 0.24)], [0, 0, 0], [0.09, 0.065, 0.045], 0.95)); }
  if (m.fin) for (const s of [-1, 1]) out.push(part(block(0.07, 0.2, 1.3, 0.4), paint, [s * (half - 0.09), 0.98, z(m.L - 0.66)], [-0.09, 0, s * -0.14], 1, 0.95));
  if (m.bumper !== "none") for (const [x, h] of [[-0.02, 0.38], [m.L + 0.02, 0.4]] as const) { out.push(part(tube(1, 1, 12), chrome, [0, h, z(x)], [0, 0, Math.PI / 2], [0.065, m.W * (winged ? 0.86 : 0.84), 0.05], m.bumper ? 0.35 : 1)); for (const s of [-1, 1]) out.push(part(ball(10, 8), chrome, [s * m.W * 0.42, h, z(x)], [0, 0, 0], [0.09, 0.066, 0.075], m.bumper ? 0.35 : 1), part(block(0.06, 0.16, 0.07, 0.4), chrome, [s * 0.34, h, z(x)], [0, 0, 0], 1, m.bumper ? 0.35 : 1)); }
  if (m.grille && m.grilleZ) { const w = m.grille * (winged ? 1.5 : m.W * 0.72), [g0, g1] = m.grilleZ, y = (g0 + g1) / 2, fz = z(-0.012); out.push(part(block(w, g1 - g0, 0.05, 0.2), "#1d1c22", [0, y, fz - 0.03], [0, 0, 0], 1, 0.4), part(block(w + 0.06, 0.045, 0.07, 0.4), CHROME, [0, g1, fz - 0.02], [0, 0, 0], 1, 1)); if (winged) for (let i = -3; i <= 3; i++) out.push(part(block(0.024, g1 - g0, 0.05, 0.3), CHROME, [(i / 6.6) * w, y, fz - 0.008], [0, 0, 0], 1, 1)); else for (let i = 1; i < 4; i++) out.push(part(block(w, 0.022, 0.05, 0.3), CHROME, [0, g0 + ((g1 - g0) * i) / 4, fz - 0.008], [0, 0, 0], 1, 1)); }
  const lx = Math.min(half - 0.16, winged ? (m.hood ?? 0) + 0.14 : half * plan(0.05) - (m.lampIn ?? 0.1) - 0.02), lz = z(m.nose > 0.38 ? 0.12 : 0.01), eye = "#fff7dc";
  if (m.lamp === "bar") { out.push(part(block(m.W * 0.74, 0.06, 0.06, 0.4), "#f2fbff", [0, m.lampZ, z(0.05)], [0, 0, 0], 1, 1), part(block(m.W * 0.76, 0.06, 0.06, 0.4), "#e0352c", [0, m.lampZ + 0.06, z(m.L - 0.03)], [0, 0, 0], 1, 1)); }
  else for (const s of [-1, 1]) {
    if (m.lamp === "rect") out.push(part(block(0.36, 0.16, 0.1, 0.3), eye, [s * lx, m.lampZ, lz - 0.02], [0, s * 0.2, 0], 1, 1));
    else for (const k of m.lamp === "twin" ? [0, 0.22] : [0]) out.push(part(ball(14, 10), CHROME, [s * (lx - k), m.lampZ, lz - 0.02], [0, 0, 0], winged ? [0.13, 0.13, 0.16] : [0.125, 0.125, 0.07], 1), part(ball(12, 9), eye, [s * (lx - k), m.lampZ, lz + (winged ? 0.06 : 0.02)], [0, 0, 0], [0.095, 0.095, 0.06], 1));
    out.push(part(block(m.lamp === "rect" ? 0.3 : 0.13, 0.14, 0.07, 0.35), "#cf2f2a", [s * (half * plan(m.L - 0.05) - 0.16), along(m.line, m.L) - 0.12, z(m.L - 0.03)], [0, 0, 0], 1, 1), part(ball(8, 6), "#f59a2f", [s * (half * plan(0.05) - 0.08), m.lampZ - 0.17, lz - 0.05], [0, 0, 0], [0.05, 0.035, 0.05], 1));
  }
  for (const x of [-0.05, m.L + 0.05]) out.push(part(block(0.42, 0.13, 0.02, 0.2), "#f4efdd", [0, x < 0 ? 0.36 : 0.52, z(x)], [0, 0, 0], 1, 0.6));
  if (m.pod) { const [x, w, h] = m.pod, cab = name === "cab-uk"; out.push(cab ? part(block(0.56, 0.17, 0.13, 0.4), "#ffb63d", [0, m.H + 0.08, z(x)], [0, 0, 0], 1, 0.9) : part(tube(1, 1.05, 18), "#2e3340", [0, m.H + h / 2 + 0.03, z(x)], [0, 0, 0], [w, h, w], 0.95)); }
  if (m.hood && m.hood < 0.5 && m.L < 5) out.push(part(turned([[0.5, -0.5], [0.95, -0.5], [1, 0], [0.95, 0.5], [0.5, 0.5]], 22), RUBBER, [0, 0.95, z(m.L + 0.12)], [Math.PI / 2 - 0.12, 0, 0], [0.36, 0.17, 0.36], 0.25), part(tube(1, 1, 18), paint, [0, 0.95, z(m.L + 0.14)], [Math.PI / 2 - 0.12, 0, 0], [0.22, 0.17, 0.22], 0.9));
  for (const s of [-1, 1]) for (const wx of m.wheels) wheel(out, s * (half - 0.12), m.r, z(wx), m.r, m.hub, paint, m.hub === "spoke" ? 0.1 : 0.2);
  return out;
}
