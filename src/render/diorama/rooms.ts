import * as THREE from "three";
import type { InteriorLayout } from "../../world/interior";
import type { Prop, RoomParams } from "../interiors/room";
import { ball, block, clay, cone, join, part, ring, tube, turned } from "./clay";
import { surfaces } from "./swatch";
import { hash, toy } from "./pixels";
import { clump } from "./leaves";
import { place, Press } from "./plants";
import { flame, lampGlass, thing, type Model } from "./things";

/** Room cell (0, 0) is game cell (1, 1). */
const O = 1, WALL = 2.5, THICK = 0.34;
type P = [number, number, number];
type Parts = THREE.BufferGeometry[];
type Fitting = { parts: Parts; wool?: Parts; glow?: Parts; pane?: Parts; light?: P; fire?: P; wall?: boolean };
let cloths: { boards: THREE.Material; plaster: THREE.Material; wool: THREE.Material } | undefined;
const finishes = () => {
  if (!cloths) { const s = surfaces(), of = (d: { map: THREE.Texture; relief: THREE.Texture }, scale: number, bump: number, boards?: number) => clay({ vertex: true, gloss: true, snow: false, detail: { ...d, scale, bump, boards } }); cloths = { boards: of(s.wood, 0.42, 0.5, 3), plaster: of(s.plaster, 0.34, 0.5), wool: of(s.wool, 0.8, 0.7) }; }
  return cloths;
};
/** Sunlight standing in the air under a window. */
let beam: THREE.MeshBasicMaterial | undefined;
export const sunbeam = () => (beam ??= new THREE.MeshBasicMaterial({ color: "#ffe9b8", vertexColors: true, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
function shaft() {
  const g = new THREE.BufferGeometry(), w = 0.36, top = 1.84, sill = 1.0, far = 2.5, pos = [-w, top, 0.12, w, top, 0.12, w * 1.5 + 0.5, 0.03, far, -w * 1.5 + 0.5, 0.03, far, -w, sill, 0.12, w, sill, 0.12, w * 1.4 + 0.3, 0.03, 1.1, -w * 1.4 + 0.3, 0.03, 1.1], f = [1, 1, 0.12, 0.12, 0.8, 0.8, 0.25, 0.25];
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(f.flatMap((v) => [v, v * 0.96, v * 0.86]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 3, 2, 6, 3, 6, 7]);
  return g;
}
let pane: THREE.MeshStandardMaterial | undefined;
export const windowGlass = () => (pane ??= new THREE.MeshStandardMaterial({ color: "#dff1ff", emissive: "#cfe9ff", emissiveIntensity: 1.4, roughness: 0.25 }));
const C = (c: THREE.ColorRepresentation) => new THREE.Color(c);
const JARS = ["#c0683b", "#3f7f9f", "#e3c78f", "#7c9a57", "#a8443c", "#d99a45"], CLOTHS = ["#c6403a", "#2f5aa0", "#e8b83c", "#3f8f6a", "#8a4c9c", "#f0e2c4"];

/** Furniture, by kind and footprint. The origin is the middle of the floor it stands on. */
function fitting(q: Prop, p: RoomParams): Fitting {
  const w = Math.max(0.6, q.w), d = Math.max(0.6, q.d), wood = toy(p.wood, 1.3, 1.02), dark = wood.clone().multiplyScalar(0.62), pale = wood.clone().lerp(C("#ffe6b8"), 0.3), acc = toy(p.accent, 1.45, 1.15), acc2 = acc.clone().offsetHSL(0.42, 0, 0.08), out: Parts = [], r = (k: number) => hash(q.seed, k, 5);
  const b = (sw: number, h: number, sd: number, c: THREE.ColorRepresentation, at: P, gloss = 0.3, rot: P = [0, 0, 0], round = 0.18, top?: THREE.ColorRepresentation) => out.push(part(block(sw, h, sd, round), c, at, rot, 1, gloss, top));
  const jar = (x: number, y: number, z: number, s: number, c: THREE.ColorRepresentation) => out.push(part(turned([[0, 0], [0.55, 0], [1, 0.7], [0.8, 1.3], [0.45, 1.5], [0.6, 1.7], [0.4, 1.7], [0, 1.4]], 16), c, [x, y, z], [0, 0, 0], s, 0.75));
  const legs = (sw: number, h: number, sd: number, c = dark) => { for (const x of [-1, 1]) for (const z of [-1, 1]) b(0.11, h, 0.11, c, [x * (sw / 2 - 0.12), h / 2, z * (sd / 2 - 0.12)]); };
  const goods = (x0: number, x1: number, y: number, z: number, k: number) => { for (let i = 0, n = Math.max(2, Math.round((x1 - x0) / 0.27)); i < n; i++) { const x = x0 + ((i + 0.5) / n) * (x1 - x0), t = r(i + k * 9); if (t < 0.45) jar(x, y, z, 0.1, JARS[(i + k + q.seed) % 6]); else if (t < 0.75) b(0.2, 0.2 + t * 0.1, 0.2, CLOTHS[(i * 5 + k + q.seed) % 6], [x, y + 0.13, z], 0.3); else for (let j = 0; j < 3; j++) b(0.06, 0.26, 0.2, CLOTHS[(i + j * 2 + k) % 6], [x + (j - 1) * 0.07, y + 0.13, z], 0.3, [0, 0, 0], 0.2); } };
  const bedding = (sw: number, sd: number, y: number) => { b(sw * 0.94, 0.2, sd * 0.94, "#f6eee0", [0, y, 0], 0.1, [0, 0, 0], 0.4); const n = Math.max(3, Math.round(sw / 0.24)); for (let i = 0; i < n; i++) b((sw / n) * 1.02, 0.17, sd * 0.64, i % 2 ? acc : "#f3d489", [-sw / 2 + ((i + 0.5) * sw) / n, y + 0.09, sd * 0.17], 0.12, [0, 0, 0], 0.34); out.push(part(ball(16, 10), "#fffaf0", [0, y + 0.19, -sd * 0.34], [0, 0, 0], [Math.min(0.42, sw * 0.36), 0.12, 0.2], 0.1)); };
  switch (q.kind) {
    case "window": return { parts: [part(block(0.9, 1.04, 0.14, 0.2), dark, [0, 1.42, -0.02], [0, 0, 0], 1, 0.3), part(block(1.04, 0.1, 0.26, 0.3), pale, [0, 0.9, 0.04]), part(block(0.05, 0.86, 0.17, 0.2), wood, [0, 1.42, 0]), part(block(0.74, 0.05, 0.17, 0.2), wood, [0, 1.42, 0])], pane: [new THREE.BoxGeometry(0.72, 0.86, 0.16).translate(0, 1.42, 0)], light: [0, 1.4, 0.8], wall: true };
    case "door": b(1, 2.02, 0.16, wood, [0, 1, 0]); b(0.8, 1.82, 0.2, dark, [0, 0.92, 0.01]); out.push(part(ball(9, 7), "#f0c24a", [0.27, 0.95, 0.13], [0, 0, 0], 0.055, 0.95)); return { parts: out, wall: true };
    case "hearth": case "range": case "furnace": {
      const sw = Math.max(1.2, w * 0.96); b(sw, 1.12, 0.8, "#a9684a", [0, 0.56, 0], 0.15, [0, 0, 0], 0.08, "#cf8a63"); b(sw + 0.16, 0.13, 0.94, "#e0c8a4", [0, 1.16, 0], 0.3); b(sw * 0.6, 1.4, 0.5, "#b87450", [0, 1.85, -0.12], 0.15, [0, 0, 0], 0.08, "#8b5740"); b(sw * 0.56, 0.66, 0.1, "#1b1116", [0, 0.42, 0.38], 0);
      for (let i = 0; i < 12; i++) b(0.24, 0.12, 0.05, i % 3 ? "#c67d58" : "#8f5640", [-sw / 2 + 0.18 + (i % 6) * ((sw - 0.36) / 5), 0.88 + (i > 5 ? 0.14 : 0), 0.4], 0.2, [0, 0, 0], 0.25);
      jar(-sw * 0.33, 1.22, 0.1, 0.13, "#5f6470"); jar(sw * 0.33, 1.22, 0.1, 0.1, JARS[q.seed % 6]); return { parts: out, fire: [0, 0.1, 0.36], light: [0, 0.6, 1] };
    }
    case "stove": case "cooker": case "machine": case "icebox": case "fridge": case "sink": case "mainframe": case "elevator": { const h = /fridge|icebox|mainframe|elevator/.test(q.kind) ? 1.7 : 0.95, c = q.kind === "stove" ? C("#3a3a46") : q.kind === "machine" ? acc : C("#eef2f0"); b(w * 0.88, h, d * 0.8, c, [0, h / 2, 0], 0.7, [0, 0, 0], 0.12); b(w * 0.6, h * 0.36, 0.06, c.clone().multiplyScalar(0.7), [0, h * 0.4, d * 0.4], 0.6); if (q.kind === "stove") { out.push(part(tube(1, 1, 14), "#3a3a46", [0, 1.7, -0.1], [0, 0, 0], [0.1, 1.6, 0.1], 0.5)); return { parts: out, light: [0, 0.6, 0.8] }; } return { parts: out }; }
    case "firepit": case "irori": { const s = Math.min(w, d) * 0.88; if (q.kind === "irori") { b(s * 1.1, 0.12, s * 1.1, wood, [0, 0.05, 0], 0.4); b(s * 0.84, 0.13, s * 0.84, "#c9bfae", [0, 0.07, 0], 0); out.push(part(tube(1, 1, 8), "#2b2630", [0, 1.5, 0], [0, 0, 0], [0.02, 1.9, 0.02], 0.4)); jar(0, 0.42, 0, 0.2, "#2f2c38"); } else for (let i = 0; i < 10; i++) out.push(part(ball(9, 7), i % 2 ? "#a49c90" : "#8a8378", [Math.cos(i * 0.628) * s * 0.44, 0.08, Math.sin(i * 0.628) * s * 0.44], [0, i, 0], [0.18, 0.14, 0.15], 0.15)); for (let i = 0; i < 4; i++) out.push(part(tube(1, 1, 8), "#6d4326", [Math.cos(i * 1.57) * 0.12, 0.17, Math.sin(i * 1.57) * 0.12], [0.95, i * 1.57, 0], [0.055, 0.5, 0.055], 0.1)); return { parts: out, fire: [0, 0.08, 0], light: [0, 0.7, 0.2] }; }
    case "brazier": out.push(part(turned([[0, 0.34], [0.12, 0.34], [0.34, 0.6], [0.38, 0.66], [0.3, 0.64], [0, 0.56]], 20), "#4b4652", [0, 0, 0], [0, 0, 0], 1, 0.7)); for (let i = 0; i < 3; i++) b(0.06, 0.4, 0.06, "#4b4652", [Math.cos(i * 2.1) * 0.2, 0.19, Math.sin(i * 2.1) * 0.2], 0.6); return { parts: out, fire: [0, 0.48, 0], light: [0, 1, 0.2] };
    case "shelf": case "stock": case "dresser": case "potrack": case "plates": case "bolts": case "scrolls": case "display": case "tankards": {
      const h = q.kind === "display" ? 0.95 : 1.95, sd = Math.min(0.6, d * 0.7), n = q.kind === "display" ? 2 : 4; b(w * 0.94, h, 0.09, dark, [0, h / 2, -sd / 2 + 0.05]); for (const x of [-1, 1]) b(0.09, h, sd, wood, [x * w * 0.45, h / 2, 0]);
      for (let i = 0; i <= n; i++) { const y = 0.07 + (i / n) * (h - 0.1); b(w * 0.95, 0.08, sd, pale, [0, y, 0], 0.35); if (i < n) goods(-w * 0.42, w * 0.42, y + 0.04, 0.02, i); } if (q.kind !== "display") b(w + 0.08, 0.13, sd + 0.12, wood, [0, h + 0.03, 0], 0.4); return { parts: out };
    }
    case "bar": case "counter": case "shopcounter": b(w * 0.96, 0.92, d * 0.66, wood, [0, 0.46, 0], 0.3, [0, 0, 0], 0.08); b(w * 1.02, 0.1, d * 0.84, pale, [0, 0.95, 0], 0.55); for (let i = 0; i < w; i++) b(0.72, 0.56, 0.05, acc, [-w / 2 + 0.5 + i, 0.46, d * 0.34], 0.15); goods(-w * 0.42, w * 0.05, 1, 0, 1); return { parts: out };
    case "desk": case "table": case "fixture": case "slab": case "altar": case "lectern": case "offering": {
      if (q.item?.includes("lute")) { out.push(part(ball(16, 10), "#c77b35", [0, 0.42, 0], [0, 0, 0.3], [0.26, 0.34, 0.12], 0.7)); b(0.08, 0.72, 0.06, dark, [-0.2, 0.92, 0], 0.4, [0, 0, 0.3]); return { parts: out }; }
      const h = q.kind === "altar" ? 0.96 : 0.76; if (q.kind === "altar" || q.kind === "slab") b(w * 0.86, h, d * 0.7, "#d9cfbd", [0, h / 2, 0], 0.2, [0, 0, 0], 0.08); else legs(w * 0.92, h, d * 0.86); b(w * 0.96, 0.11, d * 0.92, pale, [0, h, 0], 0.5, [0, 0, 0], 0.25); if (q.kind !== "slab") { b(w * 0.56, 0.02, d * 0.95, acc, [0, h + 0.065, 0], 0.1, [0, 0, 0], 0.3); jar(0, h + 0.08, 0, 0.12, JARS[q.seed % 6]); if (w > 1.4) { out.push(part(turned([[0, 0], [0.16, 0], [0.24, 0.1], [0.2, 0.1], [0, 0.04]], 16), "#c98f4a", [w * 0.24, h + 0.08, 0.04], [0, 0, 0], 1, 0.4)); for (let i = 0; i < 4; i++) out.push(part(ball(9, 7), i % 2 ? "#e2493c" : "#f0b63a", [w * 0.24 + Math.cos(i * 1.6) * 0.08, h + 0.19, 0.04 + Math.sin(i * 1.6) * 0.08], [0, 0, 0], 0.075, 0.75)); } } if (q.kind === "altar") for (const x of [-1, 1]) { out.push(part(tube(1, 1, 10), "#fff6e2", [x * w * 0.36, h + 0.24, 0], [0, 0, 0], [0.05, 0.34, 0.05], 0.4)); } return { parts: out, light: q.kind === "altar" || q.kind === "desk" ? [0, 1.5, 0.3] : undefined };
    }
    case "lowtable": legs(w * 0.88, 0.3, d * 0.8); b(w * 0.94, 0.09, d * 0.86, wood, [0, 0.33, 0], 0.7, [0, 0, 0], 0.25, pale); for (let i = 0; i < Math.round(w * 1.6); i++) { const x = -w * 0.3 + (i / Math.max(1, Math.round(w * 1.6) - 1)) * w * 0.6; if (i % 2) jar(x, 0.38, 0.05, 0.1, JARS[(q.seed + i) % 6]); else out.push(part(turned([[0, 0], [0.06, 0], [0.13, 0.1], [0.1, 0.1], [0, 0.04]], 14), i % 4 ? "#e8e2d2" : "#b2433a", [x, 0.38, -0.02], [0, 0, 0], 1, 0.8)); } return { parts: out };
    case "bed": case "boxbed": { b(w * 0.98, 0.3, d * 0.98, dark, [0, 0.22, 0]); b(w, 0.86, 0.12, wood, [0, 0.46, -d / 2 + 0.08], 0.4); b(w, 0.5, 0.1, wood, [0, 0.3, d / 2 - 0.06], 0.4); bedding(w * 0.96, d * 0.94, 0.42); for (const x of [-1, 1]) out.push(part(ball(10, 8), pale, [x * (w / 2 - 0.05), 0.95, -d / 2 + 0.08], [0, 0, 0], 0.09, 0.6)); return { parts: out }; }
    case "mat": b(w * 0.9, 0.07, d * 0.84, "#d9c58c", [0, 0.03, 0], 0.05); for (let i = 0; i < 3; i++) out.push(part(tube(1, 1, 16), i % 2 ? acc : "#f3ead8", [0, 0.16 + (i === 1 ? 0.18 : 0), (i - 1) * 0.17], [0, 0, Math.PI / 2], [0.15, w * 0.6, 0.15], 0.1)); return { parts: out };
    case "sofa": case "divan": case "settle": case "armchair": b(w * 0.96, 0.34, 0.76, dark, [0, 0.24, 0]); b(w * 0.9, 0.2, 0.66, acc, [0, 0.46, 0.04], 0.12, [0, 0, 0], 0.4); b(w * 0.94, 0.62, 0.2, acc, [0, 0.76, -0.3], 0.12, [-0.12, 0, 0], 0.35); for (const x of [-1, 1]) b(0.18, 0.52, 0.74, wood, [x * w * 0.46, 0.42, 0], 0.4, [0, 0, 0], 0.35); return { parts: out };
    case "bench": case "pew": case "stool": case "ledge": case "stall": if (q.kind === "stool") { out.push(part(tube(1, 0.94, 18), wood, [0, 0.44, 0], [0, 0, 0], [0.27, 0.1, 0.27], 0.4, pale), part(ball(14, 8), acc, [0, 0.5, 0], [0, 0, 0], [0.23, 0.07, 0.23], 0.1)); for (let i = 0; i < 3; i++) b(0.07, 0.42, 0.07, dark, [Math.cos(i * 2.1) * 0.17, 0.2, Math.sin(i * 2.1) * 0.17]); } else { b(w * 0.96, 0.11, 0.42, wood, [0, 0.46, 0.04], 0.4, [0, 0, 0], 0.25, pale); for (const x of [-1, 1]) b(0.12, 0.42, 0.36, dark, [x * w * 0.4, 0.21, 0.04]); if (q.kind === "pew") b(w * 0.96, 0.5, 0.09, wood, [0, 0.76, -0.17], 0.4); } return { parts: out };
    case "cushions": case "prayer": b(0.62, 0.15, 0.62, acc, [0, 0.09, 0], 0.1, [0, r(1) - 0.5, 0], 0.46); b(0.4, 0.16, 0.4, acc2, [0.03, 0.17, 0], 0.1, [0, r(2), 0], 0.46); return { parts: out };
    case "rug": {
      const W = w * 0.98, D = d * 0.98, cream = C("#f1dfb4"), deep = acc.clone().multiplyScalar(0.62), at: Parts = [], lay = (sw: number, sd: number, c: THREE.ColorRepresentation, x = 0, z = 0, turn = 0, y = 0) => at.push(part(block(sw, 0.03, sd, 0.4), c, [x, 0.022 + y, z], [0, turn, 0], 1, 0.02));
      lay(W, D, deep); lay(W - 0.14, D - 0.14, acc, 0, 0, 0, 0.004); lay(W - 0.42, D - 0.42, cream, 0, 0, 0, 0.008); lay(W - 0.54, D - 0.54, deep, 0, 0, 0, 0.012); lay(W - 0.7, D - 0.7, acc, 0, 0, 0, 0.016);
      // A guard band of small lozenges, a row of medallions, and leaves turned into the corners.
      for (const s of [-1, 1]) { for (let i = 0, n = Math.max(2, Math.round(W / 0.36)); i < n; i++) lay(0.1, 0.1, i % 2 ? cream : acc2, -W / 2 + 0.28 + (i / (n - 1)) * (W - 0.56), s * (D / 2 - 0.14), Math.PI / 4, 0.01); for (let i = 1, n = Math.max(2, Math.round(D / 0.36)); i < n - 1; i++) lay(0.1, 0.1, i % 2 ? cream : acc2, s * (W / 2 - 0.14), -D / 2 + 0.28 + (i / (n - 1)) * (D - 0.56), Math.PI / 4, 0.01); }
      const m = Math.max(1, Math.round((W - 1) / 0.95)), r2 = Math.min(0.34, (D - 0.8) * 0.36);
      for (let i = 0; i < m; i++) { const x = ((i + 0.5) / m - 0.5) * (W - 0.8); lay(r2 * 1.42, r2 * 1.42, cream, x, 0, Math.PI / 4, 0.02); lay(r2 * 1.14, r2 * 1.14, deep, x, 0, Math.PI / 4, 0.024); lay(r2 * 0.74, r2 * 0.74, acc2, x, 0, Math.PI / 4, 0.028); lay(r2 * 0.3, r2 * 0.3, cream, x, 0, 0, 0.032); }
      for (const x of [-1, 1]) for (const z of [-1, 1]) lay(0.3, 0.12, acc2, x * (W / 2 - 0.55), z * (D / 2 - 0.5), x * z * 0.78, 0.02);
      for (const s of [-1, 1]) for (let i = 0, n = Math.round(D / 0.085); i < n; i++) at.push(part(tube(1, 0.8, 5), "#efe2c2", [s * (W / 2 + 0.06), 0.014, -D / 2 + ((i + 0.5) / n) * D], [0, 0, Math.PI / 2 + (r(i) - 0.5) * 0.3], [0.014, 0.15, 0.018], 0));
      return { parts: [], wool: at };
    }
    case "chest": b(0.86, 0.4, 0.56, wood, [0, 0.22, 0], 0.4, [0, 0, 0], 0.1); out.push(part(new THREE.CylinderGeometry(0.28, 0.28, 0.86, 18, 1, false, -Math.PI / 2, Math.PI), pale, [0, 0.42, 0], [0, 0, Math.PI / 2], 1, 0.4)); for (const x of [-0.3, 0.3]) b(0.08, 0.44, 0.6, "#e6b84a", [x, 0.23, 0], 0.95); b(0.14, 0.17, 0.06, "#ffd45e", [0, 0.42, 0.3], 0.95); return { parts: out };
    case "jars": case "claybin": case "vat": case "casks": case "basin": case "font": if (q.kind === "casks") for (let i = 0; i < w; i++) { out.push(part(turned([[0, 0], [0.32, 0], [0.4, 0.45], [0.32, 0.9], [0, 0.9]], 18), wood, [-w / 2 + 0.5 + i, 0, 0], [0, 0, 0], 1, 0.35, pale)); for (const y of [0.18, 0.72]) out.push(part(ring(0.08, 22), "#5f6470", [-w / 2 + 0.5 + i, y, 0], [Math.PI / 2, 0, 0], 0.375, 0.8)); } else for (let i = 0; i < Math.max(1, Math.round(w * 1.4)); i++) jar(-w / 2 + 0.36 + i * 0.62, 0, (i % 2) * 0.2 - 0.1, 0.27 + r(i) * 0.09, JARS[(q.seed + i) % 6]); return { parts: out };
    case "plant": jar(0, 0, 0, 0.26, "#3f6fa8"); return { parts: [...out, ...clump(9, 1.15, 0.3, 0.12, 0.85, C("#1c6b34"), C("#7cc650"), q.seed % 99, 0.5, 5).map((g) => g.translate(0, 0.38, 0))] };
    case "lamp": case "lantern": case "tapers": out.push(part(turned([[0, 0], [0.2, 0], [0.17, 0.05], [0.04, 0.1], [0.04, 0.8], [0.12, 0.86], [0, 0.86]], 16), q.kind === "lantern" ? "#3a2b33" : "#d9a63e", [0, 0, 0], [0, 0, 0], 1, 0.8)); if (q.kind === "lantern") for (const x of [-1, 1]) for (const z of [-1, 1]) b(0.035, 0.46, 0.035, "#3a2b33", [x * 0.16, 1.06, z * 0.16]); return { parts: out, glow: [q.kind === "lantern" ? block(0.29, 0.4, 0.29, 0.2).clone().translate(0, 1.06, 0) : turned([[0, 0.86], [0.07, 0.94], [0, 1.16]], 10)], light: [0, 1.2, 0] };
    case "shrine": b(0.86, 0.09, 0.4, dark, [0, 0.92, 0.2], 0.4); b(0.66, 0.66, 0.3, "#a3302c", [0, 1.3, 0.14], 0.5); b(0.92, 0.1, 0.44, "#e6b84a", [0, 1.68, 0.16], 0.9); b(0.42, 0.46, 0.1, "#2a1a20", [0, 1.27, 0.28], 0); out.push(part(ball(12, 9), "#f0c24a", [0, 1.24, 0.33], [0, 0, 0], [0.1, 0.17, 0.07], 0.95)); return { parts: out, light: [0, 1.3, 0.7], wall: true };
    case "tapestry": case "map": case "frame": case "standard": case "hides": case "horns": case "tally": case "votive": case "effigy": { const sw = Math.min(w * 0.8, 1.5), sh = q.kind === "tapestry" || q.kind === "standard" ? 1.4 : 0.8; b(sw + 0.12, sh + 0.12, 0.07, q.kind === "tapestry" ? "#e6b84a" : dark, [0, 1.45, 0.03], 0.5); b(sw, sh, 0.09, q.kind === "map" ? "#efdcae" : q.kind === "tapestry" ? acc : "#8fc3df", [0, 1.45, 0.04], 0.15); if (q.kind === "tapestry") for (let i = 0; i < 3; i++) b(0.24, 0.24, 0.1, "#f3d489", [0, 1.05 + i * 0.4, 0.05], 0.1, [0, 0, Math.PI / 4]); else { b(sw * 0.96, sh * 0.34, 0.1, "#6fae58", [0, 1.45 - sh * 0.3, 0.045], 0.15); out.push(part(cone(4), "#e2b06a", [sw * 0.08, 1.5, 0.08], [0, Math.PI / 4, 0], [0.18, 0.34, 0.03], 0.2)); } return { parts: out, wall: true }; }
    case "pegs": case "clock": b(w * 0.8, 0.1, 0.08, dark, [0, 1.65, 0.04]); for (let i = 0; i < 3; i++) out.push(part(ball(12, 9), CLOTHS[(q.seed + i) % 6], [-w * 0.25 + i * w * 0.25, 1.38, 0.1], [0, 0, 0], [0.13, 0.26, 0.08], 0.1)); return { parts: out, wall: true };
    case "screen": for (let i = 0; i < Math.max(2, Math.round(w * 1.5)); i++) { const n = Math.max(2, Math.round(w * 1.5)), x = -w / 2 + ((i + 0.5) / n) * w; b((w / n) * 0.98, 1.4, 0.07, dark, [x, 0.72, 0], 0.4, [0, (i % 2 ? 1 : -1) * 0.38, 0]); b((w / n) * 0.8, 1.2, 0.09, i % 2 ? "#f3e6c4" : "#efd98f", [x, 0.72, 0], 0.15, [0, (i % 2 ? 1 : -1) * 0.38, 0]); } return { parts: out };
    case "loom": legs(w * 0.9, 1.5, d * 0.8, wood); b(w * 0.92, 0.12, 0.14, pale, [0, 1.5, -d * 0.36]); b(w * 0.92, 0.12, 0.14, pale, [0, 0.72, d * 0.36]); for (let i = 0; i < 9; i++) b(w * 0.076, 0.02, d * 0.9, i % 2 ? acc : "#f6ecd6", [-w * 0.36 + i * w * 0.09, 1.1, 0], 0.05, [0.7, 0, 0]); return { parts: out };
    case "spinwheel": case "throw": out.push(part(ring(0.09, 26), wood, [0, 0.72, 0], [0, 0, 0], 0.46, 0.4)); for (let i = 0; i < 4; i++) b(0.05, 0.86, 0.05, pale, [0, 0.72, 0], 0.3, [0, 0, (i * Math.PI) / 4]); b(0.9, 0.1, 0.34, dark, [0, 0.22, 0]); for (const x of [-0.35, 0.35]) b(0.08, 0.4, 0.08, dark, [x, 0.1, 0]); return { parts: out };
    case "anvil": b(0.4, 0.42, 0.4, dark, [0, 0.21, 0]); b(0.72, 0.2, 0.26, "#6b7280", [0, 0.54, 0], 0.95, [0, 0, 0], 0.3); return { parts: out };
    case "quern": out.push(part(tube(1, 1.05, 20), "#a39d92", [0, 0.16, 0], [0, 0, 0], [0.36, 0.2, 0.36], 0.2), part(tube(1, 1, 20), "#c2bbad", [0, 0.32, 0], [0, 0, 0], [0.31, 0.14, 0.31], 0.2)); b(0.05, 0.22, 0.05, wood, [0.2, 0.48, 0]); return { parts: out };
    case "broom": b(0.05, 1.3, 0.05, wood, [0, 0.75, 0], 0.3, [0, 0, 0.16]); out.push(part(cone(10), "#e0b857", [0.11, 0.2, 0], [0, 0, 0.16], [0.17, 0.4, 0.1], 0.1)); return { parts: out };
    case "ladder": for (const x of [-0.22, 0.22]) b(0.08, 2.4, 0.08, wood, [x, 1.16, -0.1], 0.3, [-0.18, 0, 0]); for (let i = 0; i < 6; i++) b(0.5, 0.07, 0.07, pale, [0, 0.3 + i * 0.37, 0.05 - i * 0.066]); return { parts: out };
    case "pole": out.push(part(tube(0.92, 1, 16), wood, [0, 1.25, 0], [0, 0, 0], [0.17, 2.5, 0.17], 0.3, pale)); return { parts: out };
    case "cat": out.push(part(ball(16, 12), "#e89a4a", [0, 0.13, 0], [0, 0, 0], [0.24, 0.13, 0.19], 0.15), part(ball(14, 10), "#f0a85a", [0.2, 0.17, 0.09], [0, 0, 0], 0.115, 0.2), part(ring(0.2, 16), "#e89a4a", [0, 0.07, 0.1], [Math.PI / 2, 0, 0.6], 0.2, 0.15)); for (const s of [-1, 1]) out.push(part(cone(6), "#e89a4a", [0.2 + s * 0.06, 0.28, 0.08], [0, 0, -s * 0.2], [0.04, 0.08, 0.03], 0.15)); return { parts: out };
    case "fountain": case "pool": case "well": out.push(part(turned([[0.36 * w, 0], [0.48 * w, 0], [0.48 * w, 0.42], [0.4 * w, 0.42], [0.38 * w, 0.12]], 28), "#e3dbc9", [0, 0, 0], [0, 0, 0], [1, 1, d / w], 0.3), part(tube(1, 1, 28), "#3fb0d6", [0, 0.3, 0], [0, 0, 0], [0.4 * w, 0.02, 0.4 * d], 1)); if (q.kind === "fountain") out.push(part(turned([[0, 0], [0.12, 0], [0.09, 0.7], [0.34, 0.86], [0.3, 0.88], [0, 0.8]], 20), "#efe8d8", [0, 0, 0], [0, 0, 0], 1, 0.3)); return { parts: out };
    case "tv": case "radio": b(0.9, 0.5, 0.5, dark, [0, 0.25, 0]); b(0.86, 0.6, 0.44, wood, [0, 0.8, 0], 0.5); return { parts: out, pane: [new THREE.BoxGeometry(0.6, 0.42, 0.06).translate(-0.06, 0.82, 0.21)], light: [0, 0.9, 0.8] };
    case "clutter": { const i = q.item ?? "", x = (r(3) - 0.5) * 0.3, z = (r(4) - 0.5) * 0.3; if (/candle/.test(i)) { for (let k = 0; k < 3; k++) out.push(part(tube(1, 1, 10), "#fff4da", [x + (k - 1) * 0.12, 0.08 + k * 0.03, z + (k % 2) * 0.08], [0, 0, 0], [0.04, 0.17 + k * 0.05, 0.04], 0.4)); return { parts: out, glow: [0, 1, 2].map((k) => turned([[0, 0], [0.026, 0.035], [0, 0.11]], 8).translate(x + (k - 1) * 0.12, 0.18 + k * 0.055, z + (k % 2) * 0.08)), light: [x, 0.5, z] }; } if (/flower/.test(i)) { jar(x, 0, z, 0.11, "#5b8fc0"); for (let k = 0; k < 5; k++) out.push(part(ball(8, 6), ["#ff7fa8", "#ffd84a", "#ffffff"][k % 3], [x + Math.cos(k * 1.26) * 0.1, 0.34 + (k % 2) * 0.07, z + Math.sin(k * 1.26) * 0.1], [0, 0, 0], 0.065, 0.3)); } else if (/pot|bottle|cup/.test(i)) for (let k = 0; k < 2; k++) jar(x + k * 0.2, 0, z + k * 0.08, 0.1, JARS[(q.seed + k) % 6]); else if (/book|letter|scroll|paper/.test(i)) for (let k = 0; k < 3; k++) b(0.3, 0.06, 0.22, CLOTHS[(q.seed + k) % 6], [x, 0.04 + k * 0.06, z], 0.3, [0, r(k + 8), 0]); else if (/shoe/.test(i)) for (const s of [-1, 1]) out.push(part(ball(10, 7), "#7a4a2a", [x + s * 0.09, 0.05, z], [0, 0.2, 0], [0.065, 0.05, 0.13], 0.5)); else for (let k = 0; k < 3; k++) b(0.15, 0.15, 0.15, CLOTHS[(q.seed + k * 2) % 6], [x + (k - 1) * 0.17, 0.075 + (k === 1 ? 0.15 : 0), z], 0.5, [0, k, 0]); return { parts: out }; }
    case "basket": case "sacks": case "crate": case "firewood": case "pack": { const m = thing(q.kind === "basket" ? "study-basket-plain" : q.kind === "sacks" ? "sack-grain-sacks" : q.kind === "crate" ? "crate" : q.kind === "firewood" ? "woodpile" : "sack", undefined); if (q.kind === "basket") { out.push(part(turned([[0, 0], [0.22, 0], [0.32, 0.34], [0.28, 0.34], [0.2, 0.1], [0, 0.1]], 20), "#c99a55", [0, 0, 0], [0, 0, 0], 1, 0.15, "#e5bf7a")); for (let i = 0; i < 6; i++) out.push(part(ball(10, 7), i % 2 ? "#e85d3c" : "#8fbf4a", [Math.cos(i * 1.05) * 0.14, 0.33, Math.sin(i * 1.05) * 0.14], [0, 0, 0], 0.095, 0.6)); return { parts: out }; } return { parts: [m[0].geo.clone()] }; }
    default: b(w * 0.86, 0.74, d * 0.74, wood, [0, 0.38, 0], 0.3, [0, 0, 0], 0.12, pale); b(w * 0.94, 0.1, d * 0.84, pale, [0, 0.78, 0], 0.4); return { parts: out };
  }
}
let resin: THREE.Material | undefined;
const mat = () => (resin ??= clay({ vertex: true, gloss: true, snow: false }));
export type Stand = { group: THREE.Group; q: Prop; light?: THREE.Vector3; fire?: THREE.Object3D; glow?: THREE.Object3D };
export type Room = { group: THREE.Group; stands: Stand[]; layout: InteriorLayout };

/** A house with its lid off. */
export function buildRoom(layout: InteriorLayout): Room {
  const { plan } = layout, group = new THREE.Group(), press = new Press(), hard: Parts = [], at = (x: number, y: number) => x >= 0 && y >= 0 && x < plan.w && y < plan.d && plan.mask[y * plan.w + x] !== 0, roomOf = (x: number, y: number) => plan.rooms[Math.max(0, plan.cells[y * plan.w + x])] ?? layout.params;
  for (let y = 0; y < plan.d; y++) for (let x = 0; x < plan.w; x++) {
    if (!at(x, y)) continue;
    const p = roomOf(x, y), c = toy(p.floor, 1.25, 1), X = x + O + 0.5, Z = y + O + 0.5, k = p.floorPattern, tone = (s: number) => c.clone().multiplyScalar(0.88 + s * 0.24);
    if (/plank|parquet|herring/.test(k)) for (let i = 0; i < 3; i++) press.put("floor-plank", () => ({ parts: [part(block(1, 0.1, 0.325, 0.14), "#ffffff", [0, 0, 0], [0, 0, 0], 1, 0.45)], mat: "solid", shadow: false }), place(X, -0.05, y + O + (i + 0.5) / 3), tone(hash(Math.floor((x + Math.floor(hash(y * 3 + i, 7, 2) * 5)) / 3), y * 3 + i, 3) * 1.5 - 0.25));
    else if (/mat$|woven/.test(k)) press.put("floor-mat", () => ({ parts: [part(block(0.985, 0.1, 0.985, 0.06), "#ffffff", [0, 0, 0], [0, 0, 0], 1, 0.12)], mat: "solid", shadow: false }), place(X, -0.05, Z), tone(hash(x >> 1, y, 4)).multiplyScalar(1.06));
    else if (/earth|sand|snow|lime|rush|carpet|broadloom|linoleum|paper/.test(k)) press.put("floor-flat", () => ({ parts: [part(new THREE.BoxGeometry(1.001, 0.1, 1.001), "#ffffff", [0, 0, 0], [0, 0, 0], 1, 0.05)], mat: "solid", shadow: false }), place(X, -0.05, Z), tone(0.4 + hash(x, y, 5) * 0.14));
    else for (let i = 0; i < 4; i++) { const check = /checker|marble/.test(k) && (x + y) % 2; press.put("floor-tile", () => ({ parts: [part(block(0.485, 0.1, 0.485, 0.14), "#ffffff", [0, 0, 0], [0, 0, 0], 1, 0.6)], mat: "solid", shadow: false }), place(x + O + 0.25 + (i % 2) * 0.5, -0.05, y + O + 0.25 + (i >> 1) * 0.5), check ? C("#4a4350") : tone(hash(x * 2 + (i % 2), y * 2 + (i >> 1), 6))); }
  }
  const wall = (len: number, p: RoomParams, x: number, z: number, turn: number, low = false) => {
    const base = toy(p.wall, 1.15, 1.02), beam = toy(p.trim, 1.2, 1.12), h = low ? 0.26 : WALL, g: Parts = [], end = new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z);
    g.push(part(new THREE.BoxGeometry(len, h, THICK), base.clone().multiplyScalar(0.84), [0, h / 2 - 0.05, 0], [0, 0, 0], 1, 0.1, base), part(block(len + 0.03, 0.14, THICK + 0.1, 0.2), beam, [0, h, 0], [0, 0, 0], 1, 0.35));
    if (!low) {
      const f = THICK / 2;
      g.push(part(block(len, 0.2, 0.07, 0.2), beam, [0, 0.1, f], [0, 0, 0], 1, 0.35), part(block(len, 0.12, 0.09, 0.2), beam, [0, 2.12, f], [0, 0, 0], 1, 0.35));
      if (/timber|mud|shoji|log|panel|wattle|bracket|plaster|reed/.test(p.wallPattern)) for (let i = 0, n = Math.max(1, Math.round(len / 2)); i <= n; i++) g.push(part(block(0.15, WALL, 0.13, 0.2), beam, [-len / 2 + (i / n) * len, WALL / 2 - 0.05, f], [0, 0, 0], 1, 0.3));
      if (/brick|stone|ashlar|coral/.test(p.wallPattern)) for (let i = 0; i < len * 3; i++) g.push(part(block(0.36, 0.16, 0.05, 0.3), base.clone().multiplyScalar(0.82 + hash(i, len, 2) * 0.3), [(hash(i, x * 9, 1) - 0.5) * (len - 0.5), 0.4 + Math.floor(hash(i, z * 9, 3) * 9) * 0.19, f + 0.005], [0, 0, 0], 1, 0.15));
      if (/zellige|azulejo|tile|wainscot|dado|panel/.test(`${p.wallPattern} ${p.dado ?? ""}`)) for (let i = 0; i < Math.round(len * 2); i++) g.push(part(block(0.44, 0.62, 0.06, 0.12), i % 2 ? toy(p.accent, 1.3, 1.1) : toy(p.accent, 1.1, 1.4), [-len / 2 + 0.25 + i * 0.5, 0.52, f], [0, 0, 0], 1, 0.6));
      if (/stripe|wallpaper|deco/.test(p.wallPattern)) for (let i = 0; i < Math.round(len * 2.5); i++) g.push(part(block(0.16, 1.7, 0.03, 0.1), toy(p.accent, 1, 1.5).lerp(base, 0.5), [-len / 2 + 0.2 + i * 0.4, 1.2, f], [0, 0, 0], 1, 0.1));
    }
    for (const q of g) hard.push(q.applyMatrix4(end));
  };
  for (let y = 0; y < plan.d; y++) for (const [dy, low] of [[-1, false], [1, true]] as const) for (let x = 0, s = -1; x <= plan.w; x++) {
    const edge = at(x, y) && !at(x, y + dy) && !(low && Math.abs(x - plan.entrance[0] + 0.5) < 1.1 && y === plan.entrance[1]);
    if (edge && s < 0) s = x;
    if (!edge && s >= 0) { const n = x - s; wall(n + (low ? 0 : THICK * 2 * +(n > 2)), roomOf(s, y), s + n / 2 + O, y + O + (dy < 0 ? -THICK / 2 : 1 + THICK / 2), 0, low); s = -1; }
  }
  for (let x = 0; x < plan.w; x++) for (const dx of [-1, 1]) for (let y = 0, s = -1; y <= plan.d; y++) {
    const edge = at(x, y) && !at(x + dx, y);
    if (edge && s < 0) s = y;
    if (!edge && s >= 0) { wall(y - s, roomOf(x, s), x + O + (dx < 0 ? -THICK / 2 : 1 + THICK / 2), (s + y) / 2 + O, dx < 0 ? Math.PI / 2 : -Math.PI / 2); s = -1; }
  }
  // The way out: a sill, a mat and daylight.
  const ex = plan.entrance[0] + O, ez = plan.entrance[1] + O + 1;
  hard.push(part(block(2, 0.12, 0.72, 0.2), "#c9a06a", [ex, -0.04, ez + 0.34], [0, 0, 0], 1, 0.3, "#f0cf98"), part(block(1.3, 0.04, 0.6, 0.3), "#b5563c", [ex, 0.02, ez - 0.42], [0, 0, 0], 1, 0.05));
  const shell = new THREE.Mesh(join(hard), finishes().plaster);
  shell.castShadow = shell.receiveShadow = true;
  group.add(shell);
  press.flush(group);
  for (const m of group.children as THREE.InstancedMesh[]) m.material = /plank/.test(m.name) ? finishes().boards : finishes().plaster;
  const stands: Stand[] = [];
  for (const q of layout.props) {
    const f = fitting(q, plan.rooms[q.room ?? 0] ?? layout.params), g = new THREE.Group(), add = (parts: Parts, m: THREE.Material, shadow = true) => { const k = new THREE.Mesh(join(parts), m); k.castShadow = shadow; k.receiveShadow = true; g.add(k); return k; };
    if (f.parts.length) add(f.parts, mat());
    if (f.wool) add(f.wool, finishes().wool, false);
    if (q.kind === "window") add([shaft()], sunbeam(), false).name = "beam";
    if (f.pane) add(f.pane.map(plain), windowGlass(), false);
    const s: Stand = { group: g, q };
    if (f.glow) s.glow = add(f.glow.map(plain), lampGlass(), false);
    if (f.fire) { const fl = new THREE.Group(); for (const m of flame(0.2, 0.52) as Model) fl.add(new THREE.Mesh(m.geo, m.mat)); fl.position.set(...f.fire); g.add(fl); s.fire = fl; }
    if (f.light) s.light = new THREE.Vector3(...f.light);
    g.userData.wall = !!f.wall;
    if (q.side) g.rotation.y = q.side === "w" ? Math.PI / 2 : -Math.PI / 2;
    group.add(g);
    stands.push(s);
    stand(s, q.x + O, q.y + O);
  }
  return { group, stands, layout };
}
const plain = (g: THREE.BufferGeometry) => { const c = g.clone(); for (const k of Object.keys(c.attributes)) if (k !== "position" && k !== "normal") c.deleteAttribute(k); return c; };
/** Puts a piece with its corner at a game cell. */
export function stand(s: Stand, x: number, y: number) {
  const wall = s.group.userData.wall as boolean, q = s.q;
  s.group.position.set(x + q.w / 2, 0, wall && q.d < 1 ? y + 0.04 : y + Math.max(q.d, wall ? 0 : 0.8) / 2);
  if (wall && q.d >= 1) s.group.position.z = y + 0.42;
}
