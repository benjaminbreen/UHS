import * as THREE from "three";
import { ball, cone, part, ring, tube, turned } from "./clay";
import { box as plain, rod as bar, type P3 as P, type Tint as Paint } from "./maker";
import { shell } from "./motors";
import { hash } from "./pixels";

type G = THREE.BufferGeometry[];
/** Liveries, a shade brighter than the sprites' middle tones (`scripts/art/trains.py`). */
const L: Record<string, string> = { green: "#2f7a4c", crimson: "#a32c3c", black: "#33363f", teak: "#a5602e", chocolate: "#6f4230", cream: "#f3e6c2", yellow: "#dfaa35", pullman: "#3b5f46", blue: "#2f5fa3", grey: "#8a919a", steel: "#c0c6cc", red: "#c4362b", white: "#eef0f1", orange: "#dd6c2f", sovietgreen: "#3a6f52", ochre: "#dda63a", teal: "#2f8a90" };
const IRON = "#2a2b33", STEEL = "#aab0b8", BRASS = "#e2b64c", COPPER = "#c97a42", GLASS = "#3c566c", GOLD = "#e8c15a";
const px = (n: number) => n / 16;
/** Paintwork and polished metal, so shinier than most things. */
const box = (out: G, w: number, h: number, d: number, c: Paint, at: P, gloss = 0.7, round = 0.14, rot?: P, top?: Paint) => plain(out, w, h, d, c, at, gloss, round, rot, top);
const rod = (out: G, a: P, b: P, r: number, c: Paint, gloss = 0.7) => bar(out, a, b, r, c, gloss);
/** A floor plan with rounded corners raised from one height to another. */
function slab(out: G, w: number, l: number, r: number, y0: number, y1: number, c: Paint, gloss = 0.8, z = 0, top?: Paint) {
  const K = 5, pts: [number, number][] = [];
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const) for (let i = 0; i <= K; i++) { const a = ((a0 + i / K) * Math.PI) / 2; pts.push([sx * (w / 2 - r) + Math.cos(a) * r, sz * (l / 2 - r) + Math.sin(a) * r]); }
  const n = pts.length, pos: number[] = [], nor: number[] = [], index: number[] = [], b = Math.min(0.03, (y1 - y0) / 3);
  const rows: [number, number, number][] = [[y0, 0, 0], [y1 - b, 0, 0], [y1, b, 0.8], [y1, b, 9]];
  for (const [y, inset, up] of rows) pts.forEach(([x, q], i) => { const a = pts[(i + n - 1) % n], d = pts[(i + 1) % n]; let nx = d[1] - a[1], nz = a[0] - d[0]; const k = Math.hypot(nx, nz) || 1; nx /= k; nz /= k; pos.push(x - nx * inset, y, q - nz * inset); const m = Math.hypot(1, up); nor.push(nx / m, up / m, nz / m); });
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a = j * n + i, e = j * n + ((i + 1) % n), f = a + n, g = e + n; index.push(a, f, e, e, f, g); }
  const c0 = pos.length / 3; pos.push(0, y1, 0); nor.push(0, 1, 0); for (let i = 0; i < n; i++) index.push(c0, 3 * n + ((i + 1) % n), 3 * n + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(index);
  out.push(part(g, c, [0, 0, z], [0, 0, 0], 1, gloss, top));
}
/** A wheel on the rail, with its flange, and spokes if it has them. */
function tread(out: G, x: number, z: number, r: number, spokes: number, c: Paint) {
  const s = Math.sign(x);
  out.push(part(ring(0.11, 28), "#6d7078", [x, r, z], [0, Math.PI / 2, 0], r * 0.92, 0.9));
  if (!spokes) { out.push(part(tube(1, 1, 22), "#44464f", [x, r, z], [0, 0, Math.PI / 2], [r * 0.9, 0.09, r * 0.9], 0.6), part(tube(1, 1, 12), STEEL, [x + s * 0.06, r, z], [0, 0, Math.PI / 2], [r * 0.3, 0.05, r * 0.3], 0.8)); return; }
  for (let i = 0; i < spokes / 2; i++) box(out, 0.05, r * 1.76, 0.045, c, [x, r, z], 0.6, 0.3, [(i / (spokes / 2)) * Math.PI, 0, 0]);
  out.push(part(tube(1, 1, 14), c, [x, r, z], [0, 0, Math.PI / 2], [r * 0.2, 0.13, r * 0.2], 0.7));
}
const axle = (out: G, z: number, r: number, spokes = 0, c: Paint = IRON) => { for (const s of [-1, 1]) tread(out, s * 0.4, z, r, spokes, c); };
/** Two axles in a sprung frame. */
const bogie = (out: G, z: number, r: number, reach = 0.5, wide = 0.56) => { axle(out, z - reach, r); axle(out, z + reach, r); for (const s of [-1, 1]) { box(out, 0.08, 0.14, reach * 2 + 0.44, IRON, [s * wide, r + 0.05, z], 0.4); for (const q of [-1, 0, 1]) box(out, 0.09, 0.2, 0.16, "#4b4d57", [s * (wide + 0.02), r + 0.03, z + q * reach], 0.5); } };
const buffers = (out: G, l: number, y: number, c: Paint = L.red) => { for (const s of [-1, 1]) { box(out, 1.6, 0.2, 0.1, c, [0, y, s * (l / 2 - 0.02)], 0.6); for (const x of [-0.55, 0.55]) { rod(out, [x, y, s * l / 2], [x, y, s * (l / 2 + 0.13)], 0.045, IRON); out.push(part(tube(1, 1, 16), STEEL, [x, y, s * (l / 2 + 0.15)], [Math.PI / 2, 0, 0], [0.11, 0.035, 0.11], 0.8)); } rod(out, [0, y - 0.02, s * l / 2], [0, y - 0.12, s * (l / 2 + 0.13)], 0.03, IRON); } };
/** Windows down both sides, each a pane in a frame. */
function windows(out: G, half: number, y: number, h: number, zs: number[], w: number, frame: Paint, arched = false) {
  for (const s of [-1, 1]) for (const z of zs) {
    box(out, 0.05, h + 0.09, w + 0.09, frame, [s * half, y, z], 0.6, 0.2);
    box(out, 0.06, h, w, GLASS, [s * (half + 0.004), y, z], 1, 0.16, [0, 0, 0], "#86a9c2");
    if (arched) box(out, 0.066, 0.09, w + 0.09, frame, [s * half, y + h / 2 + 0.01, z], 0.6, 0.5);
  }
}
const spread = (l: number, step: number) => { const n = Math.max(1, Math.round(l / step)); return Array.from({ length: n }, (_, i) => -l / 2 + ((i + 0.5) / n) * l); };

const TRAMS: Record<string, { kind: "horse" | "clerestory" | "vintage" | "double" | "pcc" | "lrv"; l: number; livery: string; roof: string; arm?: "bow" | "diamond" | "pole" | "single" }> = {
  "horse-cream": { kind: "horse", l: 72, livery: "green", roof: "cream" }, "clerestory-ochre": { kind: "clerestory", l: 88, livery: "ochre", roof: "grey", arm: "bow" }, "clerestory-crimson": { kind: "clerestory", l: 88, livery: "crimson", roof: "cream", arm: "bow" },
  "vintage-crimson": { kind: "vintage", l: 92, livery: "crimson", roof: "cream", arm: "diamond" }, "vintage-green": { kind: "vintage", l: 92, livery: "green", roof: "cream", arm: "diamond" }, "vintage-ochre": { kind: "vintage", l: 92, livery: "ochre", roof: "grey", arm: "diamond" },
  "double-crimson": { kind: "double", l: 88, livery: "crimson", roof: "cream", arm: "bow" }, "double-green": { kind: "double", l: 88, livery: "green", roof: "cream", arm: "bow" },
  "pcc-burgundy": { kind: "pcc", l: 98, livery: "crimson", roof: "grey", arm: "pole" }, "pcc-teal": { kind: "pcc", l: 98, livery: "teal", roof: "grey", arm: "diamond" }, "lrv-silver": { kind: "lrv", l: 108, livery: "crimson", roof: "grey", arm: "single" }, "lrv-teal": { kind: "lrv", l: 108, livery: "teal", roof: "grey", arm: "single" },
};
/** What reaches up from a roof to the wire, 3.95 above the ground. */
function collector(out: G, kind: string, roof: number) {
  const wire = 3.93;
  box(out, 0.62, 0.1, 0.7, IRON, [0, roof + 0.05, 0], 0.4);
  if (kind === "pole") { rod(out, [0, roof + 0.1, 0.1], [0, wire, -1.7], 0.028, IRON); out.push(part(ring(0.3, 14), BRASS, [0, wire, -1.7], [0, Math.PI / 2, 0], 0.07, 0.9)); return; }
  if (kind === "bow") { for (const x of [-0.36, 0.36]) rod(out, [x * 0.8, roof + 0.1, 0.2], [x, wire, -0.42], 0.024, IRON); rod(out, [-0.5, wire, -0.42], [0.5, wire, -0.42], 0.032, STEEL); return; }
  const mid = (roof + wire) / 2 + 0.05, one = kind === "single";
  for (const x of [-0.3, 0.3]) for (const s of one ? [1] : [-1, 1]) { rod(out, [x, roof + 0.1, s * 0.16], [x * 0.9, mid, s * 0.62], 0.024, one ? STEEL : L.red); rod(out, [x * 0.9, mid, s * 0.62], [x * 0.8, wire - 0.02, s * (one ? -0.1 : 0.06)], 0.02, one ? STEEL : L.red); }
  for (const s of one ? [1] : [-1, 1]) rod(out, [-0.28, mid, s * 0.62], [0.28, mid, s * 0.62], 0.02, IRON);
  rod(out, [-0.52, wire, one ? -0.1 : 0], [0.52, wire, one ? -0.1 : 0], 0.03, STEEL);
}
/** A tramcar, the same at either end. */
export function tram(key: string) {
  const t = TRAMS[key] ?? TRAMS["vintage-crimson"], out: G = [], l = px(t.l), w = 1.5, h = w / 2, coat = new THREE.Color(L[t.livery]), deep = coat.clone().multiplyScalar(0.6), cream = L.cream, floor = t.kind === "lrv" ? 0.36 : 0.56;
  if (t.kind === "pcc" || t.kind === "lrv") {
    const sleek = t.kind === "lrv", R = sleek ? 0.34 : 0.56, belt = floor + (sleek ? 0.62 : 0.74), eave = belt + (sleek ? 0.86 : 0.78), body = sleek ? L.white : coat;
    slab(out, w - 0.1, l - 0.3, R, 0.14, floor, IRON, 0.4);
    slab(out, w, l, R, floor - 0.14, belt, body, 0.95, 0, sleek ? L.white : coat);
    slab(out, w + 0.02, l + 0.02, R, belt - (sleek ? 0.3 : 0.1), belt - (sleek ? 0.16 : 0.03), sleek ? coat : cream, 0.95);
    slab(out, w - 0.05, l - 0.06, R, belt - 0.02, eave - (sleek ? 0.02 : 0.24), sleek ? "#273542" : GLASS, 1, 0, sleek ? "#4f6a80" : "#86a9c2");
    if (!sleek) { slab(out, w, l, R, eave - 0.27, eave, cream, 0.9); for (const s of [-1, 1]) for (const z of spread(l - 1.5, 0.42)) box(out, 0.03, 0.1, 0.3, GLASS, [s * (h + 0.005), eave - 0.14, z], 1, 0.3); }
    for (const s of [-1, 1]) for (const z of spread(l - (sleek ? 1 : 1.4), sleek ? 1.02 : 0.52).slice(0, -1)) box(out, 0.05, eave - belt, sleek ? 0.09 : 0.07, sleek ? L.white : cream, [s * (h - 0.012), (belt + eave) / 2 - 0.05, z + (sleek ? 0.51 : 0.26)], 0.9, 0.2);
    slab(out, w - 0.04, l - 0.08, R, eave - 0.03, eave + 0.09, L[t.roof], 0.5); slab(out, w - 0.34, l - 0.5, R * 0.7, eave + 0.05, eave + 0.17, "#a9b0b8", 0.5);
    for (const z of [-1.5, 1.4]) box(out, 0.8, 0.17, 0.9, "#c3c8cd", [0, eave + 0.24, z], 0.5, 0.2);
    for (const s of [-1, 1]) for (const z of sleek ? [-l * 0.3, l * 0.3, -l * 0.06] : [l * 0.27, -l * 0.02]) { box(out, 0.04, eave - floor - 0.08, 0.72, sleek ? coat : cream, [s * (h + 0.004), (eave + floor) / 2 - 0.04, z], 0.9, 0.1); for (const q of [-0.17, 0.17]) box(out, 0.05, eave - floor - 0.3, 0.27, GLASS, [s * (h + 0.008), (eave + floor) / 2, z + q], 1, 0.14, [0, 0, 0], "#86a9c2"); }
    if (sleek) { slab(out, w - 0.06, 0.34, 0.08, floor, eave + 0.05, "#3a3d46", 0.2, l * 0.13); for (let i = -2; i <= 2; i++) slab(out, w, 0.035, 0.015, floor, eave + 0.07, "#50545f", 0.2, l * 0.13 + i * 0.07); }
    for (const e of [-1, 1]) { const z = e * (l / 2 - 0.015); box(out, w * 0.62, 0.17, 0.08, "#1c2028", [0, eave - (sleek ? 0.12 : 0.15), z], 0.6, 0.2); box(out, w * 0.4, 0.1, 0.1, "#ffb84a", [0, eave - (sleek ? 0.12 : 0.15), z], 0.5, 0.2); if (sleek) for (const s of [-1, 1]) box(out, 0.26, 0.09, 0.08, "#fdf8e4", [s * 0.42, belt - 0.42, z], 1, 0.3); else { out.push(part(ball(14, 10), STEEL, [0, belt - 0.38, z], [0, 0, 0], [0.17, 0.17, 0.09], 1), part(ball(12, 9), "#fff6d8", [0, belt - 0.38, z + e * 0.045], [0, 0, 0], [0.12, 0.12, 0.07], 1)); for (const s of [-1, 1]) for (const k of [0.1, 0.18]) box(out, 0.4, 0.03, 0.06, STEEL, [s * 0.42, belt - 0.4 - k + 0.14, z - e * 0.03], 1, 0.4); } box(out, w * 0.8, 0.1, 0.14, sleek ? "#4a4e58" : STEEL, [0, 0.42, z], 0.8, 0.4); }
    bogie(out, l * 0.3, 0.24, 0.42, 0.5); bogie(out, -l * 0.3, 0.24, 0.42, 0.5);
    collector(out, t.arm!, eave + 0.17);
    return out;
  }
  // The older cars: a saloon between two open platforms.
  const deck = t.kind === "vintage" ? 0.62 : 0.72, cab = l - deck * 2, belt = floor + 0.68, eave = belt + 0.9, double = t.kind === "double";
  slab(out, w * 0.7, l * 0.62, 0.08, 0.26, 0.44, IRON, 0.35);
  slab(out, w - 0.06, l - 0.06, 0.3, 0.44, floor, "#5b4030", 0.3);
  slab(out, w, cab, 0.06, floor - 0.02, belt, coat, 0.9, 0, coat);
  for (const y of [floor + 0.1, belt - 0.08]) slab(out, w + 0.015, cab + 0.01, 0.06, y - 0.012, y + 0.012, GOLD, 0.8);
  slab(out, w - 0.08, cab - 0.06, 0.05, belt - 0.02, eave - 0.14, GLASS, 1, 0, "#86a9c2");
  slab(out, w + 0.05, cab + 0.02, 0.06, belt - 0.03, belt + 0.05, cream, 0.8);
  slab(out, w, cab, 0.06, eave - 0.2, eave, cream, 0.8);
  const bays = spread(cab, 0.56), step = bays.length > 1 ? bays[1] - bays[0] : cab;
  for (const s of [-1, 1]) for (let i = 0; i <= bays.length; i++) { box(out, 0.08, eave - belt, 0.085, cream, [s * (h - 0.03), (belt + eave) / 2, -cab / 2 + i * step + (i ? (i === bays.length ? -0.04 : 0) : 0.04)], 0.7, 0.2); if (i < bays.length && t.kind !== "vintage") box(out, 0.05, 0.1, step, cream, [s * (h - 0.03), eave - 0.25, bays[i]], 0.7, 0.5); }
  for (const s of [-1, 1]) box(out, 0.03, 0.26, cab * 0.42, cream, [s * (h + 0.005), floor + 0.35, 0], 0.7, 0.1), box(out, 0.04, 0.16, cab * 0.36, deep, [s * (h + 0.006), floor + 0.35, 0], 0.7, 0.1);
  const top = (y: number, len: number) => { slab(out, w + 0.1, len, 0.42, y, y + 0.07, cream, 0.6); out.push(shell(Array.from({ length: 9 }, (_, i) => { const q = i / 8, e = Math.sin(Math.min(1, Math.min(q, 1 - q) * 5 + 0.05) * Math.PI * 0.5); return { z: (q - 0.5) * (len - 0.06), w: (w / 2 + 0.02) * (0.7 + 0.3 * e), lo: y - 0.02, hi: y + 0.05 + 0.13 * e, n: 2.8 }; }), L[t.roof], 0.35)); };
  for (const e of [-1, 1]) {
    const z0 = e * (cab / 2), z1 = e * (l / 2), m = (z0 + z1) / 2;
    // A curved dash with its lamp and number, the brake and the controller behind it.
    for (let i = -4; i <= 4; i++) { const a = (i / 4) * 1.15; box(out, 0.25, 0.74, 0.06, coat, [Math.sin(a) * h * 0.92, floor + 0.36, z1 - e * (1 - Math.cos(a)) * deck * 0.62], 0.9, 0.2, [0, e * a, 0], coat); box(out, 0.26, 0.05, 0.08, BRASS, [Math.sin(a) * h * 0.92, floor + 0.74, z1 - e * (1 - Math.cos(a)) * deck * 0.62], 0.9, 0.4, [0, e * a, 0]); if (t.kind === "vintage") { box(out, 0.22, 0.62, 0.03, GLASS, [Math.sin(a) * h * 0.92, belt + 0.42, z1 - e * (1 - Math.cos(a)) * deck * 0.62], 1, 0.1, [0, e * a, 0], "#86a9c2"); if (i % 2 === 0) box(out, 0.05, 0.86, 0.07, cream, [Math.sin(a) * h * 0.92, belt + 0.42, z1 - e * (1 - Math.cos(a)) * deck * 0.62], 0.7, 0.3, [0, e * a, 0]); } }
    out.push(part(ball(14, 10), BRASS, [0, floor + 0.44, z1 + e * 0.03], [0, 0, 0], [0.14, 0.14, 0.08], 1), part(ball(12, 9), "#fff6d8", [0, floor + 0.44, z1 + e * 0.08], [0, 0, 0], [0.105, 0.105, 0.05], 1));
    if (t.kind !== "vintage") for (const s of [-1, 1]) { rod(out, [s * h * 0.9, floor, m + e * 0.1], [s * h * 0.9, eave, m + e * 0.1], 0.028, BRASS); rod(out, [s * h * 0.42, floor + 0.7, z1 - e * 0.04], [s * h * 0.42, eave, z1 - e * 0.04], 0.026, cream); }
    if (t.kind !== "horse") { box(out, 0.2, 0.5, 0.16, "#3b3f49", [-0.28, floor + 0.32, z1 - e * 0.2], 0.6); rod(out, [0.22, floor, z1 - e * 0.18], [0.22, floor + 0.86, z1 - e * 0.18], 0.025, BRASS); out.push(part(ring(0.12, 16), BRASS, [0.22, floor + 0.86, z1 - e * 0.18], [Math.PI / 2, 0, 0], 0.13, 0.9)); }
    for (const s of [-1, 1]) box(out, 0.28, 0.05, deck * 0.62, "#6b4c36", [s * (h - 0.02), 0.3, m], 0.2, 0.3);
    box(out, 1.24, 0.05, 0.3, "#6b4c36", [0, 0.15, z1 - e * 0.02], 0.2, 0.3, [e * 0.3, 0, 0]);
    box(out, w * 0.66, 0.2, 0.09, "#23252d", [0, eave + (double ? 1.62 : 0.02), z1 - e * (double ? deck * 0.5 : 0.1)], 0.6, 0.2); box(out, w * 0.56, 0.12, 0.11, cream, [0, eave + (double ? 1.62 : 0.02), z1 - e * (double ? deck * 0.5 : 0.1)], 0.6, 0.2);
  }
  let roof = eave;
  if (double) {
    // The upper saloon runs out over the platforms, with an advertisement along each side.
    const up = eave + 0.62; slab(out, w + 0.04, l - 0.08, 0.4, eave - 0.02, up - 0.02, coat, 0.9, 0, coat); slab(out, w + 0.06, l - 0.06, 0.4, up - 0.06, up + 0.03, cream, 0.8); slab(out, w - 0.05, l - 0.16, 0.38, up, up + 0.66, GLASS, 1, 0, "#86a9c2"); slab(out, w + 0.02, l - 0.1, 0.4, up + 0.56, up + 0.72, cream, 0.8);
    for (const s of [-1, 1]) { for (const z of spread(l - 0.7, 0.6)) box(out, 0.08, 0.66, 0.08, cream, [s * (h - 0.02), up + 0.33, z - 0.3], 0.7, 0.2); box(out, 0.04, 0.4, l * 0.62, t.livery === "crimson" ? "#f0c53f" : "#f3e6c2", [s * (h + 0.03), eave + 0.3, 0], 0.6, 0.1); for (const [i, z] of spread(l * 0.5, 0.32).entries()) box(out, 0.05, 0.2, 0.17 + (i % 3) * 0.04, t.livery === "crimson" ? "#22457c" : "#b4332c", [s * (h + 0.034), eave + 0.3, z], 0.6, 0.2); }
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) box(out, 0.36, 0.05, 0.2, "#8c6243", [0.5 - i * 0.02, floor + 0.2 + i * 0.27, e * (l / 2 - 0.62 + i * 0.06)], 0.3, 0.2);
    roof = up + 0.68;
  }
  top(roof, l - (double ? 0 : 0.02));
  if (t.kind === "clerestory" || t.kind === "horse") { const y = roof + 0.13; slab(out, w * 0.56, cab, 0.1, y, y + 0.2, cream, 0.7); for (const s of [-1, 1]) for (const z of spread(cab - 0.2, 0.36)) box(out, 0.03, 0.11, 0.25, "#a9cbe0", [s * w * 0.281, y + 0.1, z], 1, 0.2); slab(out, w * 0.66, cab + 0.24, 0.14, y + 0.19, y + 0.27, L[t.roof], 0.4); roof = y + 0.1; }
  else if (!double) for (const z of spread(cab, 0.9)) box(out, 0.26, 0.09, 0.34, "#c9c4b4", [0, roof + 0.2, z], 0.4, 0.3);
  for (const s of [-1, 1]) { box(out, 0.08, 0.16, 2.2, IRON, [s * 0.53, 0.34, 0], 0.4, 0.2); for (const z of [-0.8, 0.8]) box(out, 0.1, 0.22, 0.3, "#4b4d57", [s * 0.54, 0.32, z], 0.5, 0.2); }
  for (const z of [-0.8, 0.8]) axle(out, z, 0.27, t.kind === "horse" ? 10 : 0, "#8f2f2a");
  if (t.arm) collector(out, t.arm, roof + 0.17); else out.push(part(turned([[0, 0.13], [0.05, 0.12], [0.07, 0.05], [0.11, 0], [0, 0]].reverse() as [number, number][], 14), BRASS, [0, roof + 0.12, l / 2 - 0.3], [0, 0, 0], 1, 0.95));
  return out;
}

type Steam = { l: number; h: number; plate: number; r: number; pitch: number; smoke: number; cabAt: number; cabLen: number; cab: "open" | "wood" | "steel"; cabTop: number; stack: "flared" | "copper" | "balloon" | "lip"; stackTop: number; dome: number; domeR: number; brass: boolean; valves: number; drive: number[]; R: number; carry: [number, number][]; splash: boolean; livery: string; lined: boolean; bands: boolean; out?: boolean; bell?: number; sand?: number; pilot?: boolean; tender: { l: number; h: number; wheels: number[]; r: number; wood?: boolean; logs?: boolean } };
const EARLY: Steam = { l: 86, h: 80, plate: 15, r: 9, pitch: 3, smoke: 11, cabAt: 4, cabLen: 12, cab: "open", cabTop: 24, stack: "flared", stackTop: 4, dome: 48, domeR: 5, brass: true, valves: 19, drive: [45], R: 16, carry: [[72, 7], [17, 7]], splash: true, livery: "green", lined: true, bands: true, tender: { l: 46, h: 17, wheels: [11, 35], r: 7, wood: true } };
const VICTORIAN: Steam = { l: 116, h: 76, plate: 17, r: 12, pitch: 2, smoke: 16, cabAt: 4, cabLen: 23, cab: "steel", cabTop: 12, stack: "copper", stackTop: 10, dome: 60, domeR: 6, brass: true, valves: 31, drive: [40, 70], R: 15, carry: [[97, 7], [109, 7]], splash: true, livery: "green", lined: true, bands: false, tender: { l: 72, h: 24, wheels: [12, 36, 60], r: 7 } };
const AMERICAN: Steam = { l: 120, h: 84, plate: 19, r: 11, pitch: 3, smoke: 16, cabAt: 4, cabLen: 25, cab: "wood", cabTop: 14, stack: "balloon", stackTop: 6, dome: 56, domeR: 6, brass: true, valves: 36, bell: 74, sand: 44, drive: [42, 68], R: 15, carry: [[95, 7], [107, 7]], splash: false, out: true, pilot: true, livery: "red", lined: true, bands: true, tender: { l: 74, h: 19, wheels: [12, 24, 50, 62], r: 6, wood: true, logs: true } };
const BIG: Steam = { l: 152, h: 80, plate: 21, r: 15, pitch: 1, smoke: 21, cabAt: 4, cabLen: 27, cab: "steel", cabTop: 10, stack: "lip", stackTop: 16, dome: 78, domeR: 5, brass: false, valves: 46, drive: [50, 76, 102], R: 15, carry: [[23, 7], [124, 7], [137, 7]], splash: false, out: true, livery: "green", lined: true, bands: false, tender: { l: 84, h: 28, wheels: [14, 30, 54, 70], r: 7 } };
type Coach = { l: number; livery: string; upper: string; kind: "stage" | "open" | "compartment" | "saloon" | "steel" | "fluted" | "sleek"; roof: string; clerestory?: boolean };
type Wagon = { l: number; kind: "coal" | "van" | "tank" | "container" | "boxcar" | "brake"; livery: string; c1?: string; c2?: string };
type Diesel = { l: number; livery: string; second?: string; stripe?: string; nose: "box" | "nose" | "wedge"; reach: number; pantograph?: boolean; warning?: boolean; fluted?: boolean };
const WAGONS: Wagon[] = [{ l: 48, kind: "coal", livery: "grey" }, { l: 48, kind: "van", livery: "chocolate" }, { l: 48, kind: "tank", livery: "black" }], OLD: Wagon[] = [{ l: 46, kind: "coal", livery: "teak" }, { l: 46, kind: "van", livery: "teak" }], LATE: Wagon[] = [{ l: 100, kind: "container", livery: "grey", c1: "blue", c2: "red" }, { l: 100, kind: "container", livery: "grey", c1: "green", c2: "orange" }, { l: 60, kind: "tank", livery: "grey" }];
const saloon = (l: number, livery: string, upper: string, kind: Coach["kind"] = "saloon", roof = "grey", clerestory = false): Coach => ({ l, livery, upper, kind, roof, clerestory });
const SETS: Record<string, { steam?: Steam; diesel?: Diesel; coaches: Coach[]; wagons: Wagon[]; brake?: string }> = {
  early: { steam: EARLY, coaches: [saloon(64, "yellow", "yellow", "stage", "black"), saloon(58, "teak", "teak", "open")], wagons: OLD, brake: "teak" },
  victorian: { steam: VICTORIAN, coaches: [saloon(108, "teak", "teak", "compartment"), saloon(108, "chocolate", "cream", "compartment")], wagons: WAGONS, brake: "grey" },
  "victorian-crimson": { steam: { ...VICTORIAN, livery: "crimson" }, coaches: [saloon(108, "crimson", "crimson", "compartment")], wagons: WAGONS, brake: "grey" },
  american: { steam: AMERICAN, coaches: [saloon(128, "yellow", "yellow", "saloon", "black", true)], wagons: OLD, brake: "red" },
  "american-late": { steam: { ...AMERICAN, livery: "black", stack: "lip", stackTop: 12, cab: "steel", cabTop: 10, lined: false, bands: false, tender: { ...AMERICAN.tender, wood: false, logs: false } }, coaches: [saloon(140, "pullman", "pullman", "saloon", "black", true)], wagons: [WAGONS[0], { l: 112, kind: "boxcar", livery: "chocolate" }, WAGONS[2]], brake: "red" },
  edwardian: { steam: BIG, coaches: [saloon(144, "crimson", "crimson"), saloon(144, "teak", "teak")], wagons: WAGONS, brake: "grey" },
  "interwar-black": { steam: { ...BIG, livery: "black", lined: false }, coaches: [saloon(144, "chocolate", "cream")], wagons: WAGONS, brake: "grey" },
  diesel: { diesel: { l: 164, livery: "green", second: "sovietgreen", stripe: "cream", nose: "box", reach: 9, warning: true }, coaches: [saloon(150, "crimson", "cream", "steel")], wagons: WAGONS, brake: "grey" },
  "streamline-us": { diesel: { l: 150, livery: "steel", second: "red", nose: "nose", reach: 30, fluted: true }, coaches: [saloon(150, "steel", "steel", "fluted")], wagons: WAGONS, brake: "red" },
  soviet: { diesel: { l: 164, livery: "sovietgreen", second: "red", stripe: "yellow", nose: "nose", reach: 14 }, coaches: [saloon(150, "sovietgreen", "sovietgreen", "steel")], wagons: LATE },
  blue: { diesel: { l: 160, livery: "blue", stripe: "white", nose: "box", reach: 9, warning: true, pantograph: true }, coaches: [saloon(150, "blue", "white", "sleek")], wagons: LATE },
  modern: { diesel: { l: 150, livery: "white", second: "blue", stripe: "red", nose: "wedge", reach: 34, warning: true, pantograph: true }, coaches: [saloon(150, "white", "white", "sleek")], wagons: LATE },
};
const K = 0.92, W = 1.72;
/** Coal, heaped. */
const coal = (out: G, w: number, l: number, y: number, z = 0, logs = false) => { const n = Math.round(l * (logs ? 5 : 26)); for (let i = 0; i < n; i++) { const a = hash(i, n, 3) - 0.5, b = ((i + 0.5) / n - 0.5) * (l - 0.2); if (logs) rod(out, [-w * 0.42, y + (i % 3) * 0.12, b], [w * 0.42, y + (i % 3) * 0.12, b + a * 0.1], 0.07, i % 2 ? "#a0703f" : "#82552f", 0.1); else out.push(part(ball(7, 5), i % 3 ? "#26252b" : "#3b3a42", [a * w * 0.8, y + 0.1 * (1 - Math.abs(a) * 2) + (i % 2) * 0.05, z + b], [i, i * 2, 0], [0.17, 0.13, 0.16], 0.7)); } };
/** An engine with its nose toward +z. */
function steam(s: Steam) {
  const out: G = [], at = (x: number) => px(x - s.l / 2), coat = new THREE.Color(L[s.livery]), y0 = px(s.plate), cy = px(s.plate + s.pitch + s.r) * K + 0.06, r = px(s.r) * 0.96, line = s.lined ? GOLD : coat, front = at(s.l - 6), fire = at(s.cabAt + s.cabLen), high = (t: number) => px(s.h - t) * K, along = (z0: number, z1: number, rr: number, c: Paint, gloss = 0.9) => out.push(part(tube(1, 1, 28), c, [0, cy, (z0 + z1) / 2], [Math.PI / 2, 0, 0], [rr, z1 - z0, rr], gloss));
  box(out, 1.02, 0.24, px(s.l - 8), IRON, [0, y0 - 0.14, 0], 0.4); box(out, W, 0.07, px(s.l - 6), s.lined ? coat : IRON, [0, y0, 0], 0.7, 0.3); box(out, W + 0.01, 0.03, px(s.l - 6), "#8f2f2a", [0, y0 - 0.05, 0], 0.5);
  along(fire - 0.1, at(s.l - 6 - s.smoke), r, coat); along(at(s.l - 6 - s.smoke) - 0.02, front, r * 1.04, "#25262e", 0.55);
  // The smokebox door, a shallow dish on a hinge with a dart.
  out.push(part(ball(22, 12), "#34363f", [0, cy, front], [0, 0, 0], [r * 0.86, r * 0.86, 0.13], 0.6), part(ring(0.07, 24), "#4c4f5a", [0, cy, front + 0.01], [0, 0, 0], r * 0.88, 0.7)); rod(out, [-r * 0.72, cy + 0.12, front + 0.11], [r * 0.4, cy + 0.12, front + 0.13], 0.025, STEEL); out.push(part(ball(8, 6), BRASS, [0, cy, front + 0.15], [0, 0, 0], 0.06, 1));
  for (let i = 0, n = s.bands ? 5 : 3; i <= n; i++) { const z = fire + ((at(s.l - 6 - s.smoke) - fire) * i) / n; out.push(part(ring(0.022, 30), s.bands ? BRASS : line, [0, cy, z], [0, 0, 0], r * 1.005, 0.95)); }
  // Firebox, squared off below.
  box(out, r * 1.9, cy - y0, 0.72, coat, [0, (cy + y0) / 2, fire + 0.3], 0.85, 0.12);
  for (const q of [-1, 1]) rod(out, [q * r * 1.06, cy + r * 0.3, fire + 0.1], [q * r * 1.06, cy + r * 0.3, front - 0.05], 0.02, s.brass ? BRASS : STEEL, 1);
  const cz = at(s.l - 6 - s.smoke * 0.5), base = cy + r * 0.86, tall = Math.max(0.3, high(s.stackTop) - base), stack = (p: [number, number][], c: Paint, gloss = 0.6) => out.push(part(turned(p.map(([a, b]) => [a, b * tall] as [number, number]), 24), c, [0, base, cz], [0, 0, 0], 1, gloss));
  if (s.stack === "balloon") stack([[0.3, -0.02], [0.17, 0.08], [0.15, 0.36], [0.4, 0.7], [0.42, 0.76], [0.26, 0.98], [0.24, 1], [0.18, 0.98]], "#2a2b33"); else if (s.stack === "flared") { stack([[0.24, -0.02], [0.14, 0.08], [0.12, 0.84], [0.2, 0.97], [0.21, 1], [0.13, 1]], "#2a2b33"); stack([[0.125, 0.82], [0.205, 0.97], [0.215, 1.005], [0.13, 1.005]], BRASS, 1); } else { stack([[0.32, -0.04], [0.2, 0.12], [0.17, 0.78], [0.22, 0.93], [0.23, 1], [0.15, 1]], "#25262e"); if (s.stack === "copper") stack([[0.172, 0.76], [0.225, 0.92], [0.24, 1.005], [0.15, 1.005]], COPPER, 1); }
  out.push(part(ball(10, 6), "#121217", [0, base + tall * 0.99, cz], [0, 0, 0], [0.16, 0.03, 0.16], 0));
  const bell = (x: number, rr: number, h: number, c: Paint) => out.push(part(turned([[rr * 1.35, 0], [rr * 1.02, 0.1], [rr, h * 0.62], [rr * 0.72, h * 0.9], [0, h]], 22), c, [0, cy + r * 0.84, at(x)], [0, 0, 0], 1, 0.98));
  bell(s.dome, px(s.domeR) * 0.95, 0.62, s.brass ? BRASS : coat); if (s.sand) bell(s.sand, px(s.domeR) * 0.8, 0.5, coat);
  for (const q of [-0.08, 0.08]) rod(out, [q, cy + r * 0.8, at(s.valves)], [q, cy + r + 0.3, at(s.valves)], 0.035, BRASS, 1);
  if (s.bell) { for (const q of [-0.12, 0.12]) rod(out, [q, cy + r * 0.9, at(s.bell)], [q, cy + r + 0.3, at(s.bell)], 0.02, IRON); out.push(part(turned([[0.13, 0], [0.09, 0.05], [0.07, 0.14], [0, 0.18]], 16), BRASS, [0, cy + r + 0.14, at(s.bell)], [0, 0, 0], 1, 1)); }
  // Cab: a weatherboard on the first engines, timber in America, plate elsewhere.
  const c0 = at(s.cabAt), c1 = fire, ch = high(s.cabTop), wood = s.cab === "wood", shed = wood ? L.teak : coat;
  if (s.cab === "open") { box(out, W * 0.86, 1.1, 0.07, coat, [0, y0 + 1.05, c1], 0.9, 0.2); for (const q of [-0.32, 0.32]) out.push(part(tube(1, 1, 18), GLASS, [q, y0 + 1.34, c1 + 0.02], [Math.PI / 2, 0, 0], [0.15, 0.07, 0.15], 1), part(ring(0.12, 20), BRASS, [q, y0 + 1.34, c1 + 0.045], [0, 0, 0], 0.16, 1)); for (const q of [-1, 1]) { box(out, 0.05, 0.62, c1 - c0, coat, [q * W * 0.42, y0 + 0.34, (c0 + c1) / 2], 0.9, 0.2); rod(out, [q * W * 0.42, y0 + 0.68, c0], [q * W * 0.42, y0 + 0.68, c1], 0.025, BRASS, 1); } }
  else {
    const mid = (c0 + c1) / 2, len = c1 - c0; for (const q of [-1, 1]) { box(out, 0.06, 0.72, len, shed, [q * W * 0.46, y0 + 0.36, mid], 0.85, 0.12); box(out, 0.06, ch - y0 - 1.35, len, shed, [q * W * 0.46, (ch + y0 + 1.35) / 2, mid], 0.85, 0.1); for (const z of [c0 + 0.08, mid, c1 - 0.08]) box(out, 0.07, ch - y0, 0.13, shed, [q * W * 0.46, (ch + y0) / 2, z], 0.85, 0.2); for (const z of [-0.25, 0.25]) box(out, 0.05, 0.6, len * 0.36, GLASS, [q * W * 0.455, y0 + 1.03, mid + z * len], 1, 0.1, [0, 0, 0], "#86a9c2"); if (s.lined || wood) for (const y of [0.1, 0.62]) box(out, 0.068, 0.025, len * 0.86, GOLD, [q * W * 0.462, y0 + y, mid], 0.9, 0.3); }
    box(out, W * 0.94, ch - y0 - 0.2, 0.06, shed, [0, (ch + y0) / 2 + 0.1, c1], 0.85, 0.1); for (const q of [-1, 1]) box(out, 0.36, 0.44, 0.08, GLASS, [q * W * 0.3, ch - 0.42, c1 + 0.005], 1, 0.2);
    out.push(shell(Array.from({ length: 5 }, (_, i) => ({ z: c0 - 0.16 + ((len + 0.36) * i) / 4, w: W * 0.54, lo: ch - 0.06, hi: ch + 0.17, n: 2.6 })), wood ? L.red : s.lined ? "#e9e3d2" : "#3a3d47", 0.4));
  }
  // Driving wheels on their rods; splashers over them where the frames are inside.
  const R = px(s.R) * 0.94; for (const d of s.drive) { axle(out, at(d), R, 16, s.livery === "black" ? "#4a4c56" : wood || s.livery === "red" ? L.red : coat); if (s.splash) for (const q of [-1, 1]) for (let i = 0; i < 9; i++) { const a = 0.3 + (i / 8) * (Math.PI - 0.6); box(out, 0.24, 0.05, R * 0.42, coat, [q * W * 0.4, R + Math.sin(a) * R * 1.1, at(d) + Math.cos(a) * R * 1.1], 0.9, 0.3, [Math.PI / 2 - a, 0, 0]); if (i === 4) box(out, 0.02, 0.05, R * 1.2, s.brass ? BRASS : line, [q * (W * 0.4 + 0.12), y0 + 0.14, at(d)], 1, 0.3); } }
  for (const [x, rr] of s.carry) axle(out, at(x), px(rr), 10, s.livery === "black" ? "#4a4c56" : coat);
  if (s.drive.length > 1) for (const q of [-1, 1]) { rod(out, [q * 0.56, R * 0.72, at(s.drive[0])], [q * 0.56, R * 0.72, at(s.drive.at(-1)!)], 0.05, STEEL, 1); for (const d of s.drive) out.push(part(tube(1, 1, 12), STEEL, [q * 0.57, R * 0.72, at(d)], [0, 0, Math.PI / 2], [0.09, 0.08, 0.09], 1)); }
  if (s.out) for (const q of [-1, 1]) { const zz = at(s.carry.filter(([x]) => x > s.drive.at(-1)!).reduce((a, [x]) => a + x, 0) / Math.max(1, s.carry.filter(([x]) => x > s.drive.at(-1)!).length)); out.push(part(tube(1, 1, 20), coat, [q * 0.72, y0 - 0.12, zz], [Math.PI / 2, 0, 0], [0.24, 0.72, 0.24], 0.9), part(tube(1, 1, 20), STEEL, [q * 0.72, y0 - 0.12, zz], [Math.PI / 2, 0, 0], [0.2, 0.78, 0.2], 1)); rod(out, [q * 0.68, y0 - 0.12, zz - 0.3], [q * 0.62, R * 0.72, at(s.drive.at(-1)!) - 0.05], 0.045, STEEL, 1); box(out, 0.05, 0.05, 0.6, STEEL, [q * 0.72, y0 + 0.04, zz - 0.68], 1, 0.3); }
  const nose = px(s.l / 2);
  if (s.pilot) { for (let i = -4; i <= 4; i++) rod(out, [i * 0.09, y0 - 0.02, nose - 0.06], [i * 0.17, 0.1, nose + 0.52 - Math.abs(i) * 0.085], 0.035, L.red, 0.6); box(out, 1.5, 0.08, 0.1, L.red, [0, 0.12, nose + 0.1], 0.6, 0.3); box(out, 0.4, 0.46, 0.36, L.red, [0, cy + r + 0.24, front - 0.2], 0.8, 0.12); box(out, 0.46, 0.06, 0.42, BRASS, [0, cy + r + 0.5, front - 0.2], 1, 0.3); out.push(part(tube(1, 1, 20), "#fff4c8", [0, cy + r + 0.24, front], [Math.PI / 2, 0, 0], [0.155, 0.05, 0.155], 1)); }
  else { box(out, W, 0.24, 0.1, L.red, [0, y0 - 0.06, nose - 0.04], 0.8, 0.2); for (const q of [-0.55, 0.55]) { rod(out, [q, y0 - 0.06, nose], [q, y0 - 0.06, nose + 0.2], 0.06, IRON); out.push(part(tube(1, 1, 18), STEEL, [q, y0 - 0.06, nose + 0.22], [Math.PI / 2, 0, 0], [0.14, 0.04, 0.14], 1)); box(out, 0.15, 0.2, 0.14, "#e9e3d2", [q, y0 + 0.16, nose - 0.1], 0.6, 0.2); out.push(part(ball(10, 8), "#fff4c8", [q, y0 + 0.17, nose - 0.02], [0, 0, 0], 0.06, 1)); } }
  return out;
}
function tender(s: Steam) {
  const t = s.tender, out: G = [], l = px(t.l), y = px(s.plate), coat = L[s.livery], h = px(t.h) * K;
  box(out, 1.02, 0.22, l - 0.2, IRON, [0, y - 0.14, 0], 0.4); box(out, W, 0.07, l - 0.08, t.wood ? "#7c5232" : IRON, [0, y, 0], 0.5, 0.3);
  slab(out, W * 0.94, l - 0.24, 0.14, y, y + h, t.wood && !s.pilot ? L.teak : coat, 0.85, 0, t.wood && !s.pilot ? L.teak : coat); slab(out, W, l - 0.16, 0.18, y + h - 0.06, y + h + 0.02, s.lined ? GOLD : coat, 0.85); slab(out, W * 0.8, l - 0.5, 0.1, y + h - 0.02, y + h + 0.03, "#1c1b21", 0.3, 0.06);
  if (s.lined) for (const q of [0.14, h - 0.2]) slab(out, W * 0.95, l - 0.23, 0.14, y + q, y + q + 0.02, GOLD, 0.9);
  coal(out, W * 0.78, l - 0.6, y + h + 0.03, 0.08, t.logs); for (const x of t.wheels) axle(out, px(x - t.l / 2), px(t.r), 10, s.livery === "black" ? "#4a4c56" : coat); for (const q of [-1, 1]) box(out, 0.08, 0.2, l - 0.3, coat, [q * 0.62, px(t.r) + 0.14, 0], 0.7, 0.2); buffers(out, l - 0.04, y - 0.06);
  return out;
}
function coach(c: Coach) {
  const out: G = [], l = px(c.l), y = c.kind === "stage" || c.kind === "open" ? 0.82 : 0.8, h = c.kind === "stage" ? 1.7 : 2.18, half = W / 2, coat = L[c.livery], upper = L[c.upper], belt = y + (c.kind === "sleek" ? 0.62 : 0.94), eave = y + h, modern = /steel|fluted|sleek/.test(c.kind);
  if (c.kind === "stage" || c.kind === "open") {
    for (const z of [-l * 0.3, l * 0.3]) axle(out, z, 0.42, 12, "#8f2f2a"); box(out, 1.5, 0.18, l - 0.1, "#5b4030", [0, y - 0.1, 0], 0.4); buffers(out, l - 0.06, y - 0.1, "#5b4030");
    if (c.kind === "open") { for (const q of [-1, 1]) { box(out, 0.07, 0.72, l - 0.16, L.teak, [q * half * 0.94, y + 0.36, 0], 0.4, 0.1); box(out, 0.1, 0.07, l - 0.12, "#c98a4c", [q * half * 0.94, y + 0.74, 0], 0.5, 0.3); box(out, W, 0.72, 0.07, L.teak, [0, y + 0.36, q * (l / 2 - 0.1)], 0.4, 0.1); } for (const z of spread(l - 0.6, 0.85)) box(out, W * 0.84, 0.1, 0.32, "#b98350", [0, y + 0.42, z], 0.3, 0.2); return out; }
    // Three stage-coach bodies joined on one frame, their sides curving in to the floor.
    for (const z of [-l * 0.31, 0, l * 0.31]) { const w = l * 0.305; out.push(shell(Array.from({ length: 11 }, (_, i) => { const q = i / 10, e = Math.sin(Math.min(1, Math.min(q, 1 - q) * 3 + 0.3) * Math.PI * 0.5); return { z: z + (q - 0.5) * w, w: half * 0.96, lo: y + 0.34 * (1 - e), hi: eave - 0.06, n: 7 }; }), coat, 0.9)); for (const q of [-1, 1]) { box(out, 0.04, 1.3, 0.5, "#2b2a31", [q * half * 0.965, y + 0.86, z], 0.7, 0.1); box(out, 0.05, 0.74, 0.44, coat, [q * half * 0.97, y + 0.6, z], 0.9, 0.1); for (const k of [-0.42, 0, 0.42]) box(out, 0.055, 0.42, k ? 0.24 : 0.38, GLASS, [q * half * 0.972, y + 1.28, z + k * (w / 1.24)], 1, 0.3, [0, 0, 0], "#86a9c2"); out.push(part(ball(8, 6), BRASS, [q * half * 1.0, y + 0.86, z + 0.16], [0, 0, 0], 0.035, 1)); } }
    slab(out, W + 0.06, l - 0.1, 0.08, eave - 0.08, eave + 0.02, L[c.roof], 0.4); for (const q of [-1, 1]) rod(out, [q * half * 0.9, eave + 0.14, -l * 0.42], [q * half * 0.9, eave + 0.14, l * 0.42], 0.02, BRASS, 1); for (const [i, z] of [-0.9, -0.3, 0.5].entries()) box(out, 0.6 - i * 0.08, 0.26, 0.42, ["#8a5a32", "#5d3b26", "#a8763f"][i], [(i - 1) * 0.2, eave + 0.16, z], 0.4, 0.2);
    return out;
  }
  if (c.kind === "compartment") { for (const z of [-l * 0.36, 0, l * 0.36]) axle(out, z, 0.36, 10, "#5b4030"); for (const q of [-1, 1]) box(out, 0.08, 0.1, l - 0.4, "#5b4030", [q * 0.86, 0.5, 0], 0.4, 0.2); } else for (const z of [-l * 0.34, l * 0.34]) bogie(out, z, 0.31, 0.5, 0.6);
  box(out, 1.3, 0.2, l - 0.5, IRON, [0, y - 0.1, 0], 0.4); for (const z of [-0.7, 0.6]) box(out, 0.9, 0.3, 0.8, "#3b3e48", [0, y - 0.28, z], 0.4, 0.2); buffers(out, l - 0.1, y - 0.06, IRON);
  const R = modern ? 0.12 : 0.05; slab(out, W, l - 0.1, R, y - 0.04, belt, coat, 0.92, 0, coat); slab(out, W, l - 0.1, R, belt - 0.01, eave, upper, 0.92, 0, upper);
  if (c.kind === "fluted") for (let i = 0; i < 6; i++) slab(out, W + 0.03, l - 0.12, R, y + 0.06 + i * 0.13, y + 0.12 + i * 0.13, "#dfe4e8", 1); else if (!modern) for (const q of [y + 0.08, belt - 0.05, eave - 0.1]) slab(out, W + 0.02, l - 0.09, R, q, q + 0.025, GOLD, 0.9);
  if (c.kind === "sleek") { slab(out, W + 0.015, l - 0.4, R, belt, belt + 0.86, "#26323d", 1, 0, "#516b80"); slab(out, W + 0.02, l - 0.09, R, y + 0.12, y + 0.24, c.livery === "blue" ? L.white : L.red, 0.9); }
  else if (c.kind === "compartment") { const doors = spread(l - 0.3, 1.3); for (const z of doors) for (const q of [-1, 1]) { box(out, 0.03, 1.72, 0.018, "#3a2418", [q * (half + 0.004), y + 0.98, z - 0.24], 0.3, 0.1); box(out, 0.03, 1.72, 0.018, "#3a2418", [q * (half + 0.004), y + 0.98, z + 0.24], 0.3, 0.1); out.push(part(ball(8, 6), BRASS, [q * (half + 0.03), belt - 0.16, z + 0.17], [0, 0, 0], 0.035, 1)); } windows(out, half, belt + 0.5, 0.62, doors.flatMap((z) => [z - 0.42, z, z + 0.42]), 0.29, upper); }
  else { windows(out, half, belt + 0.48, 0.66, spread(l - 1.5, c.kind === "saloon" ? 0.78 : 0.86), 0.54, modern ? "#aab0b8" : upper, c.clerestory); for (const e of [-1, 1]) for (const q of [-1, 1]) { box(out, 0.05, 1.8, 0.5, new THREE.Color(coat).multiplyScalar(0.86), [q * (half + 0.004), y + 0.96, e * (l / 2 - 0.42)], 0.8, 0.08); box(out, 0.06, 0.6, 0.28, GLASS, [q * (half + 0.006), belt + 0.44, e * (l / 2 - 0.42)], 1, 0.14, [0, 0, 0], "#86a9c2"); } }
  for (const e of [-1, 1]) { box(out, 0.74, 1.9, 0.18, "#2c2d35", [0, y + 0.96, e * (l / 2 - 0.02)], 0.2, 0.12); }
  out.push(shell(Array.from({ length: 5 }, (_, i) => ({ z: (i / 4 - 0.5) * (l - 0.02), w: half + 0.05, lo: eave - 0.05, hi: eave + (c.clerestory ? 0.14 : 0.3), n: 2.5 })), L[c.roof], 0.4));
  if (c.clerestory) { slab(out, W * 0.54, l - 0.5, 0.2, eave + 0.06, eave + 0.38, upper, 0.7); for (const q of [-1, 1]) for (const z of spread(l - 0.9, 0.46)) box(out, 0.03, 0.14, 0.3, "#a9cbe0", [q * W * 0.272, eave + 0.24, z], 1, 0.2); slab(out, W * 0.62, l - 0.3, 0.24, eave + 0.36, eave + 0.46, L[c.roof], 0.4); }
  else for (const z of spread(l - 1, 1.2)) out.push(part(tube(0.7, 1, 12), "#b9bec5", [0, eave + 0.33, z], [0, 0, 0], [0.13, 0.1, 0.13], 0.5));
  return out;
}
function wagon(c: Wagon) {
  const out: G = [], l = px(c.l), y = 0.74, coat = new THREE.Color(L[c.livery]), dark = coat.clone().multiplyScalar(0.7), long = c.l > 80;
  if (long || c.l === 60) for (const z of [-l * 0.33, l * 0.33]) bogie(out, z, 0.3, 0.4, 0.58); else for (const z of [-l * 0.28, l * 0.28]) axle(out, z, 0.36, 8, "#4a4c56");
  box(out, 1.5, 0.2, l - 0.16, IRON, [0, y - 0.08, 0], 0.4); for (const q of [-1, 1]) for (const z of [-l * 0.28, l * 0.28]) box(out, 0.1, 0.3, 0.26, "#4b4d57", [q * 0.6, 0.42, z], 0.4, 0.2); buffers(out, l - 0.1, y - 0.06, IRON);
  if (c.kind === "tank") { out.push(part(tube(1, 1, 28), coat, [0, y + 0.76, 0], [Math.PI / 2, 0, 0], [0.7, l - 0.5, 0.7], 0.85)); for (const e of [-1, 1]) out.push(part(ball(22, 10), coat, [0, y + 0.76, e * (l / 2 - 0.25)], [0, 0, 0], [0.7, 0.7, 0.14], 0.85)); for (const z of [-l * 0.27, 0, l * 0.27]) out.push(part(ring(0.03, 28), STEEL, [0, y + 0.76, z], [0, 0, 0], 0.71, 0.8)); out.push(part(tube(1, 1.05, 18), dark, [0, y + 1.5, 0], [0, 0, 0], [0.22, 0.22, 0.22], 0.7)); for (const q of [-1, 1]) for (const z of [-0.18, 0.18]) rod(out, [q * 0.74, y, z], [q * 0.3, y + 1.52, z], 0.02, STEEL); return out; }
  if (c.kind === "container") { for (const [i, k] of [[-1, c.c1 ?? "blue"], [1, c.c2 ?? "red"]] as const) { const z = (i * (l - 0.2)) / 4, len = (l - 0.3) / 2 - 0.06, tone = new THREE.Color(L[k]); box(out, W * 0.96, 1.62, len, tone, [0, y + 0.86, z], 0.6, 0.05); for (const q of [-1, 1]) for (const s of spread(len - 0.12, 0.17)) box(out, 0.05, 1.4, 0.08, tone.clone().multiplyScalar(1.12), [q * W * 0.482, y + 0.86, z + s], 0.6, 0.2); for (const q of [-1, 1]) for (const s of [-1, 1]) box(out, 0.1, 1.66, 0.1, tone.clone().multiplyScalar(0.7), [q * W * 0.46, y + 0.86, z + s * (len / 2 - 0.04)], 0.6, 0.2); } return out; }
  if (c.kind === "coal") { for (const q of [-1, 1]) { for (const k of [0, 1, 2]) box(out, 0.07, 0.27, l - 0.24, k % 2 ? coat : coat.clone().multiplyScalar(0.9), [q * W * 0.46, y + 0.2 + k * 0.28, 0], 0.4, 0.14); for (const z of spread(l - 0.3, 0.8)) box(out, 0.05, 0.86, 0.09, IRON, [q * (W * 0.46 + 0.045), y + 0.46, z], 0.5, 0.2); for (const k of [0, 1, 2]) box(out, W * 0.92, 0.27, 0.07, coat, [0, y + 0.2 + k * 0.28, q * (l / 2 - 0.14)], 0.4, 0.14); } box(out, W * 0.86, 0.5, l - 0.36, "#1f1e24", [0, y + 0.4, 0], 0.4, 0.1); coal(out, W * 0.8, l - 0.4, y + 0.7); return out; }
  const h = c.kind === "brake" ? 1.72 : 1.76, brake = c.kind === "brake", cab = brake && c.livery === "red", len = brake ? l - 1.1 : l - 0.24; slab(out, W * 0.94, len, 0.04, y, y + h, coat, 0.55, 0, coat);
  for (const q of [-1, 1]) { for (const z of spread(len, 0.2)) box(out, 0.03, h - 0.1, 0.02, dark, [q * W * 0.471, y + h / 2, z - 0.1], 0.2, 0.1); for (const z of [-len / 2 + 0.05, len / 2 - 0.05, -0.5, 0.5]) box(out, 0.05, h, 0.09, dark, [q * W * 0.472, y + h / 2, z], 0.4, 0.2); if (!brake) { box(out, 0.06, h - 0.24, 0.92, coat.clone().multiplyScalar(1.12), [q * W * 0.48, y + h / 2, 0], 0.5, 0.06); box(out, 0.06, 0.05, 1.9, IRON, [q * W * 0.49, y + h - 0.08, 0.2], 0.6, 0.3); box(out, 0.08, 0.2, 0.05, STEEL, [q * W * 0.5, y + h / 2, 0.36], 0.9, 0.3); } else windows(out, W * 0.475, y + 1.16, 0.42, [-0.5, 0.5], 0.36, L.cream); }
  if (brake) for (const e of [-1, 1]) { box(out, W * 0.94, 0.06, 0.56, "#6b4c36", [0, y + 0.02, e * (l / 2 - 0.32)], 0.3, 0.2); for (const q of [-1, 1]) { rod(out, [q * W * 0.44, y, e * (l / 2 - 0.1)], [q * W * 0.44, y + h, e * (l / 2 - 0.1)], 0.03, cab ? L.yellow : IRON); rod(out, [q * W * 0.44, y + 0.5, e * (l / 2 - 0.1)], [q * 0.2, y + 0.5, e * (l / 2 - 0.1)], 0.025, cab ? L.yellow : IRON); } out.push(part(ball(10, 8), "#e33a2c", [0.6, y + 1.2, e * (l / 2 - 0.08)], [0, 0, 0], 0.09, 1)); }
  out.push(shell(Array.from({ length: 5 }, (_, i) => ({ z: (i / 4 - 0.5) * (l - 0.1), w: W * 0.51, lo: y + h - 0.05, hi: y + h + 0.2, n: 2.4 })), brake && !cab ? "#5b5f69" : "#8f949c", 0.3)); if (cab) { box(out, 1.1, 0.5, 1, coat, [0, y + h + 0.36, 0], 0.6, 0.08); box(out, 1.24, 0.09, 1.16, "#33353e", [0, y + h + 0.64, 0], 0.4, 0.3); for (const q of [-1, 1]) for (const z of [-0.24, 0.24]) box(out, 0.05, 0.24, 0.32, GLASS, [q * 0.545, y + h + 0.4, z], 1, 0.2); } if (brake) out.push(part(tube(1, 1, 12), IRON, [0.4, y + h + 0.42, -0.7], [0, 0, 0], [0.07, 0.5, 0.07], 0.5));
  return out;
}
function diesel(d: Diesel) {
  const out: G = [], l = px(d.l), y = 0.72, h = 2.3, half = W / 2, coat = L[d.livery], two = L[d.second ?? d.livery], reach = px(d.reach), roof = y + h, single = d.nose === "nose" && d.reach > 20 || d.nose === "wedge";
  for (const z of [-l * 0.32, l * 0.32]) { bogie(out, z, 0.33, 0.62, 0.62); axle(out, z, 0.33); } box(out, 1.3, 0.34, l * 0.34, "#3b3e48", [0, 0.5, 0], 0.4, 0.2); buffers(out, l - 0.02, y - 0.1, IRON);
  // The body is one shell, drawn down and in toward each driving end.
  const N = 30, at = Array.from({ length: N + 1 }, (_, i) => { const q = (i / N - 0.5) * (l - 0.1), f = Math.max(0, (Math.abs(q) - (l / 2 - 0.05 - reach)) / reach), end = q > 0 || !single ? Math.min(1, f) : 0, drop = d.nose === "nose" ? (end > 0.3 ? 0.82 * Math.sin(Math.min(1, (end - 0.3) / 0.42) * Math.PI * 0.5) ** 2 : 0) : d.nose === "wedge" ? 1.36 * end ** 1.5 : 0.22 * end ** 4; return { z: q, w: half * (1 - (d.nose === "box" ? 0.06 : 0.3) * end ** 3), lo: y - 0.1, hi: roof - drop, n: d.nose === "box" ? 9 : 5.5 }; });
  out.push(shell(at, coat, 0.95));
  const side = (y0: number, y1: number, c: Paint, z0 = -l / 2 + (single ? 0.1 : reach), z1 = l / 2 - reach, x = 0.012) => { for (const q of [-1, 1]) box(out, 0.03, y1 - y0, z1 - z0, c, [q * (half + x - 0.012), (y0 + y1) / 2, (z0 + z1) / 2], 0.95, 0.1); };
  if (d.second && !d.fluted) side(y, y + 0.46, two); if (d.stripe) side(y + 0.5, y + 0.6, L[d.stripe], undefined, undefined, 0.016); if (d.fluted) { for (let i = 0; i < 5; i++) side(y + 0.08 + i * 0.14, y + 0.15 + i * 0.14, "#e4e9ed"); side(y + 1.0, y + 1.16, L.red); }
  for (const q of [-1, 1]) { for (const z of spread(l - reach * 2 - 1.2, 1.3)) { if (Math.round(z * 3) % 2) { box(out, 0.04, 0.62, 0.86, "#4b4f5a", [q * (half + 0.004), y + 1.56, z], 0.5, 0.08); for (let i = 0; i < 6; i++) box(out, 0.05, 0.03, 0.8, "#7b8089", [q * (half + 0.012), y + 1.32 + i * 0.1, z], 0.7, 0.3); } else out.push(part(tube(1, 1, 18), GLASS, [q * half, y + 1.56, z], [0, 0, Math.PI / 2], [0.2, 0.05, 0.2], 1), part(ring(0.12, 20), STEEL, [q * (half + 0.02), y + 1.56, z], [0, Math.PI / 2, 0], 0.21, 1)); } for (const e of single ? [1] : [-1, 1]) { box(out, 0.05, 1.7, 0.44, new THREE.Color(coat).multiplyScalar(0.85), [q * (half + 0.002), y + 0.96, e * (l / 2 - reach - 0.36)], 0.8, 0.08); box(out, 0.06, 0.46, 0.5, GLASS, [q * (half + 0.004), y + 1.66, e * (l / 2 - reach - 0.02)], 1, 0.16, [0, 0, 0], "#86a9c2"); } }
  for (const e of single ? [1] : [-1, 1]) {
    const z = e * (l / 2 - 0.05), glass = d.nose === "box" ? [roof - 0.62, z - e * 0.06, 0.1] : d.nose === "nose" ? [roof - 0.36, z - e * reach * 0.6, 0.35] : [roof - 0.5, z - e * reach * 0.5, 0.75];
    for (const q of [-1, 1]) box(out, half * 0.82, d.nose === "wedge" ? 0.72 : 0.52, 0.12, "#2b3b4a", [q * half * 0.44, glass[0], glass[1] + e * 0.02], 1, 0.16, [e * -glass[2], e * q * 0.16, 0], "#7fa3bd");
    if (d.warning) box(out, half * 1.5, 0.66, 0.1, "#f3c62c", [0, y + 0.62, z + e * (d.nose === "wedge" ? -0.04 : 0.02)], 0.8, 0.16); if (d.fluted) { box(out, half * 1.2, 0.5, 0.1, L.red, [0, y + 0.86, z - e * 0.06], 0.9, 0.3); box(out, 0.5, 0.3, 0.12, L.yellow, [0, y + 0.86, z - e * 0.03], 0.9, 0.4); } if (d.livery === "sovietgreen") out.push(part(cone(5), "#e3362b", [0, y + 0.9, z + e * 0.02], [Math.PI / 2, 0, 0], [0.24, 0.05, 0.24], 0.9));
    for (const q of [-1, 1]) out.push(part(ball(12, 9), "#fff6d8", [q * half * 0.62, y + 0.26, z + e * 0.02], [0, 0, 0], [0.13, 0.1, 0.07], 1)); if (d.nose === "nose") out.push(part(ball(14, 10), "#fff6d8", [0, roof - 0.98, z - e * reach * 0.24], [0, 0, 0], [0.17, 0.17, 0.1], 1)); box(out, 1.3, 0.24, 0.12, IRON, [0, 0.34, z + e * 0.04], 0.4, 0.2);
  }
  slab(out, W * 0.62, l - reach * 2 - 0.6, 0.12, roof - 0.04, roof + 0.07, "#8f949c", 0.4); for (const z of [-l * 0.2, l * 0.06]) { out.push(part(tube(1, 1, 22), "#5b5f69", [0, roof + 0.1, z], [0, 0, 0], [0.42, 0.08, 0.42], 0.5)); for (let i = 0; i < 4; i++) box(out, 0.76, 0.02, 0.05, STEEL, [0, roof + 0.15, z], 0.7, 0.3, [0, (i * Math.PI) / 4, 0]); }
  if (d.pantograph) { const z = -l * 0.32, top = roof + 0.92; for (const x of [-0.4, 0.4]) { rod(out, [x, roof + 0.1, z], [x * 0.8, roof + 0.5, z + 0.62], 0.03, L.red); rod(out, [x * 0.8, roof + 0.5, z + 0.62], [x * 0.9, top, z - 0.05], 0.024, L.red); } rod(out, [-0.72, top, z - 0.05], [0.72, top, z - 0.05], 0.035, STEEL); for (const x of [-0.4, 0.4]) out.push(part(turned([[0.07, 0], [0.09, 0.05], [0.05, 0.08], [0.09, 0.12], [0.05, 0.16], [0, 0.16]], 12), "#8a4a34", [x, roof + 0.04, z], [0, 0, 0], 1, 0.8)); }
  return out;
}
/** A railway vehicle by its frame's own names, and whether its front matters. */
export function rolling(set: string, piece: string): G {
  const s = SETS[set] ?? SETS.victorian, n = Number(/\d+$/.exec(piece)?.[0] ?? 0);
  if (piece === "loco") return s.steam ? steam(s.steam) : diesel(s.diesel!);
  if (piece === "tender" && s.steam) return tender(s.steam);
  if (/^coach/.test(piece)) return coach(s.coaches[n % s.coaches.length]);
  if (piece === "brake") return wagon({ l: 48, kind: "brake", livery: s.brake ?? "grey" });
  return wagon(s.wagons[n % s.wagons.length]);
}
