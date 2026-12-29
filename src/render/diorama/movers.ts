import * as THREE from "three";
import boats from "../../content/graphics/boats.generated.json" with { type: "json" };
import vehicles from "../../content/graphics/vehicles.generated.json" with { type: "json" };
import { ball, block, clay, join, part, ring, tube } from "./clay";
import { bodyColour, palette, toy, type Pixels } from "./pixels";
import type { Model } from "./things";

/** Images the scene keeps outside its entity list, told apart by frame name. */
export const MOVER = /^(vehicle-|boat-(?!ground)|train-|tram-)/;
const HEADINGS = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];
let resin: THREE.Material | undefined;
const mat = () => (resin ??= clay({ vertex: true, gloss: true }));
const models = new Map<string, Model>();

/** The model for a vehicle's frame, and which way it points. Layers past the first of a boat are its near side, already modelled. */
export function mover(frame: string, art: Pixels | undefined): { model: Model; yaw: number; key: string } | undefined {
  const boat = /^boat-([a-z]+)(-.*)?-(\d)-([a-z]+|\d)$/.exec(frame), car = /^vehicle-(.+?)-(\d+)-([a-z]+)$/.exec(frame);
  const make = (key: string, yaw: number, build: () => THREE.BufferGeometry[]) => { let m = models.get(key); if (!m) models.set(key, (m = [{ geo: join(build()), mat: mat() }])); return { model: m, yaw, key }; };
  if (boat) {
    if (!/^(back|hull|0|under|far)$/.test(boat[4])) return undefined;
    const spec = (boats as Record<string, { length?: number; beam?: number }>)[boat[1]] ?? {};
    return make(`boat:${boat[1]}`, Math.PI - (Number(boat[3]) * Math.PI) / 4, () => hull(spec.length ?? 5, spec.beam ?? 1.6, art));
  }
  if (car) {
    const spec = (vehicles as Record<string, { cells: { x: number }; wide: number; era?: number[] }>)[car[1]], yaw = Math.PI - (Math.max(0, HEADINGS.indexOf(car[3])) * Math.PI) / 4;
    return make(`car:${car[1]}:${car[2]}`, yaw, () => spec ? motor(spec.cells.x, spec.wide, (spec.era?.[0] ?? 1960) < 1930, art) : wagon(art));
  }
  if (/^(train|tram)-/.test(frame)) { const across = (art?.w ?? 60) > (art?.h ?? 40) * 1.15; return make(`coach:${frame.replace(/-(glow|\d+)$/, "")}`, across ? Math.PI / 2 : 0, () => coach(Math.min(6.4, (across ? (art?.w ?? 60) : (art?.h ?? 60)) / 16), art, /loco|engine/.test(frame))); }
  return undefined;
}
function motor(long: number, wide: number, old: boolean, art?: Pixels) {
  const paint = art ? toy(bodyColour(art), 1.35, 1.1) : new THREE.Color("#c8402f"), glass = "#22303f", l = long * 0.94, w = wide * 0.92, r = 0.34, out = [part(block(w, 0.46, l, 0.42), paint, [0, r + 0.24, 0], [0, 0, 0], 1, 0.95), part(block(w * 0.86, old ? 0.74 : 0.5, l * 0.48, 0.36), old ? "#2c2630" : paint, [0, r + (old ? 0.78 : 0.62), -l * 0.06], [0, 0, 0], 1, 0.9), part(block(w * 0.9, 0.32, l * 0.4, 0.2), glass, [0, r + 0.65, -l * 0.06], [0, 0, 0], 1, 1), part(block(w * 1.02, 0.12, 0.16, 0.4), "#d9dde3", [0, r + 0.02, l / 2], [0, 0, 0], 1, 1), part(block(w * 1.02, 0.12, 0.16, 0.4), "#d9dde3", [0, r + 0.02, -l / 2], [0, 0, 0], 1, 1)];
  for (const s of [-1, 1]) { out.push(part(ball(10, 8), "#fff6cf", [s * w * 0.34, r + 0.28, l * 0.48], [0, 0, 0], [0.13, 0.13, 0.07], 1), part(ball(9, 7), "#d8322c", [s * w * 0.36, r + 0.28, -l * 0.48], [0, 0, 0], [0.1, 0.09, 0.05], 1)); for (const z of [-0.3, 0.3]) out.push(part(tube(1, 1, 20), "#211d24", [s * w * 0.47, r, z * l], [0, 0, Math.PI / 2], [r, 0.22, r], 0.3), part(tube(1, 1, 14), "#d3d7dd", [s * w * 0.5, r, z * l], [0, 0, Math.PI / 2], [r * 0.52, 0.2, r * 0.52], 0.95)); }
  return out;
}
function wagon(art?: Pixels) {
  const wood = new THREE.Color("#a56a38"), load = art ? toy(bodyColour(art), 1.2, 1.1) : wood, out = [part(block(1.1, 0.1, 2, 0.2), wood, [0, 0.62, 0]), part(block(0.9, 0.5, 1.5, 0.4), load, [0, 0.92, -0.1], [0, 0, 0], 1, 0.15)];
  for (const s of [-1, 1]) { out.push(part(block(0.07, 0.34, 2, 0.3), "#cf9553", [s * 0.54, 0.82, 0]), part(ring(0.13, 24), "#6d4326", [s * 0.66, 0.5, -0.1], [0, Math.PI / 2, 0], 0.44, 0.3)); for (let i = 0; i < 4; i++) out.push(part(block(0.05, 0.84, 0.05, 0.3), wood, [s * 0.66, 0.5, -0.1], [(i * Math.PI) / 4, 0, 0])); out.push(part(tube(1, 1, 8), "#6d4326", [s * 0.32, 0.6, 1.5], [Math.PI / 2, 0, 0], [0.045, 1.3, 0.045])); }
  return out;
}
/** An open boat, pointed at both ends, bow toward +z. */
function hull(long: number, beam: number, art?: Pixels) {
  const tone = art ? toy(palette(art)[0]?.c ?? [150, 95, 55], 1.2, 1.1) : new THREE.Color("#a5683a"), pos: number[] = [], index: number[] = [], N = 18, R = 8;
  for (const [k, inner] of [[0, 0], [1, 0.1]] as const) for (let i = 0; i <= N; i++) for (let j = 0; j <= R; j++) {
    const t = (i / N) * 2 - 1, half = (beam / 2) * (1 - Math.abs(t) ** 2.6) + 0.03, a = (j / R - 0.5) * Math.PI, rise = 0.5 + Math.abs(t) ** 3 * 0.42;
    pos.push(Math.sin(a) * Math.max(0.01, half - inner), rise - Math.cos(a) * (0.66 + Math.abs(t) ** 3 * 0.3 - inner), (t * long) / 2 * (k ? 0.97 : 1));
  }
  const S = R + 1, base = (N + 1) * S;
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * S + j, b = a + S; index.push(a, b, a + 1, a + 1, b, b + 1, base + a, base + a + 1, base + b, base + a + 1, base + b + 1, base + b); }
  for (let i = 0; i < N; i++) for (const j of [0, R]) { const a = i * S + j, b = a + S; if (j) index.push(a, b, base + a, base + a, b, base + b); else index.push(a, base + a, b, base + a, base + b, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const out = [part(g, tone.clone().multiplyScalar(0.72), [0, 0, 0], [0, 0, 0], 1, 0.4, tone.clone().multiplyScalar(1.12))];
  for (const z of [-0.24, 0.02, 0.28]) out.push(part(block(beam * 0.86, 0.08, 0.3, 0.25), "#d9a263", [0, 0.34, z * long]));
  for (const s of [-1, 1]) out.push(part(tube(1, 1, 8), "#e2b577", [s * beam * 0.62, 0.5, 0], [0.9, 0, s * 1.05], [0.03, 1.9, 0.03]));
  return out;
}
function coach(long: number, art: Pixels | undefined, engine: boolean) {
  const paint = art ? toy(bodyColour(art), 1.25, 1.1) : new THREE.Color("#7a2f2c"), out = [part(block(1.7, engine ? 1 : 1.6, long * 0.96, 0.14), paint, [0, engine ? 1.05 : 1.4, 0], [0, 0, 0], 1, 0.75), part(block(1.84, 0.16, long * 0.98, 0.4), "#3a3540", [0, engine ? 1.6 : 2.25, 0], [0, 0, 0], 1, 0.5)];
  for (let i = 0, n = Math.max(2, Math.round(long / 0.9)); i < n; i++) for (const s of [-1, 1]) { const z = -long * 0.42 + ((i + 0.5) / n) * long * 0.84; if (!engine) out.push(part(block(0.06, 0.6, (long / n) * 0.56, 0.2), "#ffe9ae", [s * 0.86, 1.62, z], [0, 0, 0], 1, 0.95)); out.push(part(tube(1, 1, 18), "#26222a", [s * 0.74, 0.34, z], [0, 0, Math.PI / 2], [0.34, 0.14, 0.34], 0.7)); }
  if (engine) out.push(part(tube(1, 1, 16), "#26222a", [0, 2, long * 0.3], [0, 0, 0], [0.2, 0.8, 0.2], 0.6), part(ball(12, 9), "#fff2be", [0, 1.4, long * 0.49], [0, 0, 0], [0.2, 0.2, 0.08], 1));
  return out;
}
