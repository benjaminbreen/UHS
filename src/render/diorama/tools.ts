import * as THREE from "three";
import { ball, block, dressed, join, part, ring, tube, turned } from "./clay";
import { plain } from "./cloth";

const WOOD = "#8d6038", DARK = "#5c3b24", STEEL = "#a4a9b0";
type P = [number, number, number];
const stick = (r: number, l: number, at: P, rot: P = [0, 0, 0], c = WOOD) => part(tube(0.9, 1, 8), c, at, rot, [r, l, r], 0.35, "#a97a4b");
/** How a tool sits: in one hand along the grip; reaching from the right hand through the left; hung between them; upright between them; or worn on the chest. */
type Sit = "right" | "left" | "through" | "between" | "upright" | "chest" | "hung";
type Tool = { sit: Sit; make: () => THREE.BufferGeometry[] };
/** In a hand, a tool runs down -y and forward +z; reaching, it runs along +z from the right hand. */
const GRIP: P = [-0.8, 0, 0];
const TOOLS: Record<string, Tool[]> = {
  "work-hammer": [{ sit: "right", make: () => [stick(0.018, 0.34, [0, -0.09, 0.09], GRIP), part(block(0.09, 0.085, 0.17, 0.25), STEEL, [0, -0.2, 0.21], GRIP, 1, 0.95)] }, { sit: "left", make: () => [stick(0.012, 0.3, [0, -0.1, 0.08], [-0.7, 0, 0], "#5a626c"), part(block(0.06, 0.04, 0.09, 0.2), "#ff9a4a", [0, -0.22, 0.19], [-0.7, 0, 0], 1, 0.7)] }],
  "work-chisel": [{ sit: "right", make: () => [stick(0.018, 0.24, [0, -0.06, 0.06], GRIP), part(tube(1, 1, 12), "#c99a63", [0, -0.15, 0.155], [0.77, 0, 0], [0.062, 0.14, 0.062], 0.2)] }, { sit: "left", make: () => [part(tube(0.7, 1, 8), WOOD, [0, 0.01, 0.02], [0.3, 0, 0], [0.02, 0.1, 0.02], 0.3), part(block(0.03, 0.15, 0.014, 0.2), STEEL, [0, -0.1, -0.01], [0.3, 0, 0], 1, 0.95)] }],
  "work-saw": [{ sit: "right", make: () => [part(block(0.012, 0.13, 0.5, 0.1), STEEL, [0, -0.05, 0.3], [-0.3, 0, 0], 1, 0.95), part(block(0.035, 0.13, 0.09, 0.4), DARK, [0, -0.01, 0.02], [-0.3, 0, 0], 1, 0.3)] }],
  "work-stir": [{ sit: "through", make: () => [stick(0.018, 0.74, [0, 0, 0.27], [Math.PI / 2, 0, 0]), part(ball(10, 7), "#c08a52", [0, 0, 0.68], [0, 0, 0], [0.06, 0.02, 0.1], 0.3)] }],
  "work-sweep": [{ sit: "through", make: () => [stick(0.018, 1.0, [0, 0, 0.32], [Math.PI / 2, 0, 0]), part(tube(1.9, 1, 12), "#a8874c", [0, 0, 0.92], [Math.PI / 2, 0, 0], [0.06, 0.24, 0.045], 0.1, "#c9ae72"), part(ring(0.2, 12), "#8a3a2a", [0, 0, 0.82], [0, 0, 0], [0.06, 0.045, 0.07], 0.3)] }],
  "work-pound": [{ sit: "upright", make: () => [stick(0.03, 0.8, [0, -0.14, 0]), part(ball(12, 9), DARK, [0, -0.52, 0], [0, 0, 0], [0.055, 0.09, 0.055], 0.3), part(ball(12, 9), DARK, [0, 0.24, 0], [0, 0, 0], [0.05, 0.08, 0.05], 0.3)] }],
  "work-scrape": [{ sit: "between", make: () => [part(block(0.52, 0.05, 0.02, 0.2), STEEL, [0, -0.03, 0.02], [0.4, 0, 0], 1, 0.95), stick(0.024, 0.11, [-0.29, 0, 0], [0, 0, Math.PI / 2], DARK), stick(0.024, 0.11, [0.29, 0, 0], [0, 0, Math.PI / 2], DARK)] }],
  "work-write": [{ sit: "left", make: () => [part(block(0.24, 0.02, 0.18, 0.15), DARK, [-0.05, -0.06, 0.06], [-0.5, 0.2, 0]), part(block(0.2, 0.012, 0.15, 0.1), "#e3d8bd", [-0.05, -0.046, 0.065], [-0.5, 0.2, 0], 1, 0.1)] }, { sit: "right", make: () => [part(ball(8, 6), "#fbf6ea", [0, 0.09, 0.05], [0.4, 0, 0.35], [0.012, 0.11, 0.034], 0.2), stick(0.006, 0.13, [0.02, -0.02, 0.03], [0.4, 0, 0.35], "#e9dcc0")] }],
  "work-check": [{ sit: "left", make: () => [part(block(0.24, 0.02, 0.2, 0.15), "#a98a5c", [-0.06, -0.06, 0.05], [-0.5, 0.2, 0])] }],
  "work-pour": [{ sit: "right", make: () => [part(turned([[0, 0], [0.055, 0.01], [0.085, 0.08], [0.07, 0.15], [0.036, 0.19], [0.05, 0.22]], 16), "#a4623f", [0, -0.16, 0.06], [0, 0, 0], 1, 0.6), part(ring(0.22, 12), "#8d5030", [0, -0.05, 0.13], [0, Math.PI / 2, 0], 0.045, 0.5)] }, { sit: "left", make: () => [part(turned([[0, 0], [0.045, 0.01], [0.055, 0.08], [0.05, 0.08], [0.04, 0.02], [0, 0.015]], 14), "#8a5a34", [0, -0.09, 0.03], [0, 0, 0], 1, 0.4)] }],
  "work-throw": [{ sit: "upright", make: () => [part(turned([[0, -0.1], [0.09, -0.09], [0.12, 0], [0.08, 0.08], [0.1, 0.12], [0.085, 0.12], [0.065, 0.07], [0, 0]], 18), "#b5764c", [0, -0.03, 0.02], [0, 0, 0], 1, 0.75), part(tube(1, 1, 20), "#8f8578", [0, -0.16, 0.02], [0, 0, 0], [0.17, 0.03, 0.17], 0.3)] }],
  "work-rinse": [{ sit: "between", make: () => cloth("#d6ccb6") }], "work-hang": [{ sit: "between", make: () => cloth("#96493c") }], "work-scrub": [{ sit: "between", make: () => cloth("#6b87a0") }],
  "work-weave": [{ sit: "right", make: () => [part(ball(10, 7), "#a8713f", [0, -0.07, 0.04], [0, 0, 0], [0.028, 0.02, 0.1], 0.5), part(ball(8, 6), "#96402f", [0, -0.06, 0.04], [0, 0, 0], [0.018, 0.02, 0.055], 0.1)] }],
  "work-crank": [{ sit: "right", make: () => [stick(0.022, 0.13, [0, -0.05, 0], [0, 0, Math.PI / 2]), stick(0.018, 0.22, [0.08, -0.05, 0.1], [Math.PI / 2, 0, 0], "#5a626c")] }],
  "work-fish": [{ sit: "right", make: () => [part(tube(0.25, 1, 7), "#b98a4e", [0, -0.35, 0.62], [-1.05, 0, 0], [0.018, 1.5, 0.018], 0.4, "#e2bd7c"), part(tube(1, 1, 4), "#f3f0e4", [0, -1.0, 1.27], [0, 0, 0], [0.003, 0.6, 0.003], 0.2), part(ball(8, 6), "#a43c2b", [0, -1.3, 1.27], [0, 0, 0], [0.025, 0.035, 0.025], 0.7)] }],
  "play-strum": [{ sit: "chest", make: () => [part(ball(18, 12), "#8f5a30", [0.0, 0.62, 0.27], [0, 0, 0.5], [0.16, 0.13, 0.075], 0.6, "#b98a54"), part(tube(1, 1, 16), "#cba873", [0, 0.62, 0.325], [Math.PI / 2, 0, 0], [0.105, 0.04, 0.09], 0.5), part(tube(1, 1, 12), "#3a2418", [0, 0.625, 0.347], [Math.PI / 2, 0, 0], [0.032, 0.006, 0.032]), part(block(0.42, 0.035, 0.025, 0.2), DARK, [0.27, 0.75, 0.28], [0, 0.1, 0.45]), part(block(0.1, 0.055, 0.03, 0.3), DARK, [0.5, 0.86, 0.25], [0, 0.1, 0.75])] }],
  "play-drum": [{ sit: "chest", make: () => [part(tube(0.8, 1, 18), "#8d4230", [0, 0.44, 0.34], [0.12, 0, 0], [0.17, 0.22, 0.17], 0.4, "#a85a42"), part(tube(1, 1, 18), "#e3d9c0", [0, 0.555, 0.355], [0.12, 0, 0], [0.142, 0.02, 0.142], 0.3), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => stick(0.006, 0.22, [Math.cos(i * 0.785) * 0.155, 0.44, 0.34 + Math.sin(i * 0.785) * 0.155], [0.12, 0, (i % 2 ? 1 : -1) * 0.22], "#f3e6c4"))] }],
  "play-flute": [{ sit: "through", make: () => [stick(0.016, 0.5, [0, 0, 0.06], [Math.PI / 2, 0, 0], "#a67c46"), ...[0, 1, 2, 3].map((i) => part(ball(6, 5), "#2a1c14", [0, 0.016, 0.06 + i * 0.055], [0, 0, 0], 0.006))] }],
  cense: [{ sit: "hung", make: () => [...[0, 1, 2].map((i) => stick(0.004, 0.42, [Math.cos(i * 2.1) * 0.03, -0.22, Math.sin(i * 2.1) * 0.03], [0, 0, 0], "#b48c3e")), part(turned([[0, 0], [0.05, 0.01], [0.075, 0.06], [0.06, 0.11], [0.035, 0.15], [0, 0.17]], 14), "#b48c3e", [0, -0.56, 0], [0, 0, 0], 1, 0.95)] }],
};
/** A length of wet cloth, slack in the middle. */
function cloth(c: string) {
  const g = new THREE.PlaneGeometry(0.5, 0.26, 10, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) - 0.13; p.setXYZ(i, x, y - (0.0625 - x * x) * 0.9, Math.sin(x * 22) * 0.018 * (0.3 - y * 3)); }
  g.computeVertexNormals();
  return [part(g, c, [0, 0, 0.02], [0, 0, 0], 1, 0.3, new THREE.Color(c).lerp(new THREE.Color("#ffffff"), 0.25))];
}
const made = new Map<string, { sit: Sit; geo: THREE.BufferGeometry }[]>();
const stuffed = (parts: THREE.BufferGeometry[]) => { plain(parts); return join(parts); };
/** What a job needs in hand, where whoever does it is not already holding it. */
export function toolsFor(pose: string) {
  const list = TOOLS[pose]; if (!list) return undefined;
  let m = made.get(pose);
  if (!m) made.set(pose, (m = list.map((t) => ({ sit: t.sit, geo: stuffed(t.make()) }))));
  return m.map((t) => { const mesh = new THREE.Mesh(t.geo, dressed()); mesh.castShadow = true; return { sit: t.sit, mesh }; });
}
