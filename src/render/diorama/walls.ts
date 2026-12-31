import * as THREE from "three";
import type { StagePosition } from "../WorldScene";
import { block, cone, part, tube, turned } from "./clay";
import { hash } from "./pixels";
import { fenceParts, place, Press } from "./plants";
import { thing } from "./things";

export type WallPart = { x: number; y: number; frame: string };
type Stuff = { low: string; high: string; mat: "ashlar" | "bricks" | "rubble" | "daub" | "timber"; /** Square merlons, pointed ones, or a plain rounded top. */ top: "square" | "swallow" | "step" | "plain" };
const STUFFS: [RegExp, Stuff][] = [
  [/limestone/, { low: "#c4ad84", high: "#e2cfa6", mat: "ashlar", top: "square" }], [/laterite/, { low: "#a5583c", high: "#c67a54", mat: "ashlar", top: "square" }], [/drystone/, { low: "#a59b8a", high: "#c4baa6", mat: "rubble", top: "plain" }],
  [/mudbrick/, { low: "#b98a5c", high: "#d8ae7c", mat: "daub", top: "step" }], [/brick/, { low: "#a8563f", high: "#c67355", mat: "bricks", top: "swallow" }], [/earth|turf|pise|rammed/, { low: "#a98458", high: "#c8a474", mat: "daub", top: "plain" }], [/palis|timber|wood|stock/, { low: "#7d5230", high: "#b98048", mat: "timber", top: "plain" }], [/./, { low: "#a8a198", high: "#ccc4b8", mat: "ashlar", top: "square" }],
];
/** How high the walk along a town wall stands. */
const WALK = 2.05, TOWER = 3.05, GATE = 3.3, PIER = 2.9;

export function walkHeight(wall: NonNullable<StagePosition["wall"]>, frame?: string) {
  if (typeof wall === "number") return ((wall - 0.25) / 3) * (WALK + 0.05);
  if (wall.low) return 0.74;
  if (wall.kind === "tower") return frame && /^tower-(palis|timber|wood|stock)/.test(frame) ? 2.6 : TOWER;
  if (wall.kind === "gate") return frame && /-side-|-pier-/.test(frame) ? PIER : GATE;
  return WALK;
}
type G = THREE.BufferGeometry[];
const box = (out: G, w: number, h: number, d: number, c: string, at: [number, number, number], round = 0.05, top?: string) => out.push(part(block(w, h, d, round), c, at, [0, 0, 0], 1, 0.12, top));
/** The parapet along one side of a cell, standing on the walk: a low wall, then merlons with gaps to shoot through. `z` is the side it faces. */
function parapet(out: G, s: Stuff, w: number, y: number, z: number, back = 0.13) {
  const n = Math.round(w / 0.5);
  if (s.top === "plain") { box(out, w + 0.02, 0.32, 0.26, s.low, [0, y + 0.12, z - back], 0.2, s.high); box(out, w + 0.02, 0.09, 0.34, s.high, [0, y + 0.31, z - back], 0.3); return; }
  box(out, w + 0.02, 0.28, 0.24, s.low, [0, y + 0.1, z - back], 0.06, s.high);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w;
    box(out, 0.31, 0.34, 0.25, s.low, [x, y + 0.4, z - back], 0.08, s.high);
    if (s.top === "square") box(out, 0.36, 0.07, 0.31, s.high, [x, y + 0.6, z - back], 0.3);
    else if (s.top === "step") box(out, 0.17, 0.14, 0.24, s.high, [x, y + 0.62, z - back], 0.14);
    else for (const q of [-1, 1]) out.push(part(block(0.13, 0.17, 0.25, 0.2), s.high, [x + q * 0.09, y + 0.63, z - back], [0, 0, q * -0.24], 1, 0.12));
  }
}
function cloister(pier: boolean) {
  const g: G = [];
  if (pier) { box(g, 0.7, 2.1, 0.7, "#c4ad84", [0, 1.05, 0], 0.04, "#e2cfa6"); box(g, 0.9, 0.16, 0.9, "#e2cfa6", [0, 2.14, 0], 0.2); g.push(part(turned([[0.12, 0], [0.24, 0.12], [0.26, 0.3], [0.12, 0.46], [0, 0.52]], 16), "#e2cfa6", [0, 2.2, 0], [0, 0, 0], 1, 0.15)); return g; }
  box(g, 1.02, 0.4, 0.34, "#c4ad84", [0, 0.2, 0], 0.06, "#e2cfa6");
  for (let i = 0; i < 6; i++) { g.push(part(tube(1, 1, 7), "#2c3438", [(i - 2.5) * 0.17, 0.98, 0], [0, 0, 0], [0.018, 1.16, 0.018], 0.6), part(cone(4), "#d9ab44", [(i - 2.5) * 0.17, 1.62, 0], [0, 0, 0], [0.04, 0.14, 0.04], 0.8)); }
  for (const h of [0.5, 1.44]) g.push(part(block(1.02, 0.045, 0.05, 0.2), "#2c3438", [0, h, 0], [0, 0, 0], 1, 0.6));
  return g;
}
const slit = (out: G, y: number, z: number, x = 0) => { box(out, 0.2, 0.56, 0.05, "#8f8272", [x, y, z], 0.1); box(out, 0.075, 0.46, 0.06, "#1b1720", [x, y, z + 0.005], 0.1); };
const SIDES = [[1, Math.PI], [2, Math.PI / 2], [4, 0], [8, -Math.PI / 2]] as const;

/** Town walls, towers, gates and stairs, a tile at a time. */
export function wallPiece(press: Press, p: WallPart, y: number) {
  const x = p.x + 0.5, z = p.y + 0.5, tint = new THREE.Color().setScalar(0.94 + hash(p.x, p.y, 3) * 0.08), kind = p.frame.split("-")[1] ?? "", s = STUFFS.find(([k]) => k.test(kind))![1];
  if (p.frame === "wall-none") return;
  if (/works-fence/.test(p.frame)) return void press.put(`works:${p.frame.at(-1)}`, () => ({ parts: [thing(p.frame, undefined)[0].geo], mat: "solid" }), place(x, y, z));
  // A palace cloister's own railings and piers.
  if (p.frame.startsWith("made:")) { const piece = p.frame.split(":").slice(-2, -1)[0] ?? ""; press.put(`cloister:${/pier/.test(piece) ? "pier" : "grille"}`, () => ({ parts: cloister(/pier/.test(piece)), mat: "solid" }), place(x, y, z, /ns/.test(piece) ? Math.PI / 2 : 0)); return; }
  if (/^(fence|hedge|wattle|hurdle|picket|bamboo)/.test(p.frame) || /^gate-(open|picket|bamboo|wattle)/.test(p.frame)) return void (p.frame.startsWith("gate-") || press.put("fence", fenceParts, place(x, y, z)));
  const put = (key: string, make: () => G, turn = 0, dx = 0, dz = 0) => press.put(`${key}:${kind}`, () => ({ parts: make(), mat: s.mat }), place(x + dx, y - 0.06, z + dz, turn), tint);
  if (p.frame.startsWith("wall-")) {
    const mask = Number(/-(\d+)/.exec(p.frame)?.[1] ?? 10);
    if (s.mat === "timber") { const vert = !!(mask & 5) && !(mask & 10); for (let i = 0; i < 4; i++) press.put("stake", () => ({ parts: [part(tube(0.94, 1, 9), s.low, [0, 1.1, 0], [0, 0, 0], [0.14, 2.2, 0.14], 0.15, s.high), part(cone(9), "#e2b57c", [0, 2.36, 0], [0, 0, 0], [0.135, 0.34, 0.135], 0.15)], mat: "solid" }), place(x + (vert ? 0 : (i - 1.5) / 4), y - 0.05, z + (vert ? (i - 1.5) / 4 : 0), hash(p.x, i, 5) * 6, [1, 0.94 + hash(p.x * 4 + i, p.y, 6) * 0.12, 1]), tint); put("lace", () => [part(tube(1, 1, 7), "#5c3b22", [0, 1.6, 0.15], [0, 0, Math.PI / 2], [0.05, 1.04, 0.05], 0.15), part(tube(1, 1, 7), "#5c3b22", [0, 0.7, 0.15], [0, 0, Math.PI / 2], [0.05, 1.04, 0.05], 0.15)], vert ? Math.PI / 2 : 0); return; }
    put("curtain", () => { const g: G = []; box(g, 1.02, WALK + 0.1, 1.02, s.low, [0, WALK / 2, 0], 0.01, s.high); box(g, 1.0, 0.05, 0.92, s.high, [0, WALK + 0.06, 0], 0.1); return g; });
    // What shows on each side with no wall beyond it: a battered foot, a string course and the parapet.
    for (const [bit, turn] of SIDES) if (!(mask & bit)) put(hash(p.x, p.y, bit) < 0.16 && (bit & 6) ? "face-slit" : "face", () => { const g: G = []; g.push(part(block(1.04, 0.44, 0.2, 0.06), s.low, [0, 0.18, 0.55], [-0.2, 0, 0], 1, 0.1)); box(g, 1.03, 0.09, 0.12, s.high, [0, WALK - 0.06, 0.54], 0.3); parapet(g, s, 1, WALK + 0.06, 0.56); if (hash(p.x, p.y, bit) < 0.16 && (bit & 6)) slit(g, 1.2, 0.52); return g; }, turn);
    return;
  }
  if (p.frame.startsWith("tower-")) {
    if (s.mat === "timber") { put("bastion", () => { const g: G = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; g.push(part(tube(0.94, 1, 9), s.low, [Math.cos(a) * 0.78, 1.5, Math.sin(a) * 0.78], [0, 0, 0], [0.18, 3, 0.18], 0.15, s.high), part(cone(9), "#e2b57c", [Math.cos(a) * 0.78, 3.16, Math.sin(a) * 0.78], [0, 0, 0], [0.17, 0.36, 0.17], 0.15)); } g.push(part(tube(1, 1, 14), "#a9713d", [0, 2.6, 0], [0, 0, 0], [0.8, 0.1, 0.8], 0.15)); return g; }); return; }
    const round = /-b$/.test(p.frame), T = TOWER;
    put(round ? "drum" : "keep", () => {
      const g: G = [];
      if (round) { g.push(part(turned([[1.12, 0], [1.0, 0.5], [0.95, 2.6], [1.08, 2.86], [1.08, T], [0, T]], 28), s.low, [0, 0, 0], [0, 0, 0], 1, 0.12, s.high)); for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, at: [number, number, number] = [Math.cos(a) * 0.96, T + 0.24, Math.sin(a) * 0.96]; g.push(part(block(0.34, 0.5, 0.24, 0.08), s.low, at, [0, Math.PI / 2 - a, 0], 1, 0.12, s.high)); if (s.top === "square") g.push(part(block(0.38, 0.07, 0.3, 0.3), s.high, [at[0], T + 0.52, at[2]], [0, Math.PI / 2 - a, 0], 1, 0.12)); } }
      else { box(g, 1.82, T, 1.82, s.low, [0, T / 2, 0], 0.015, s.high); for (const [, turn] of SIDES) { const f: G = []; f.push(part(block(1.96, 0.6, 0.2, 0.05), s.low, [0, 0.26, 0.92], [-0.16, 0, 0], 1, 0.1)); for (let i = 0; i < 5; i++) box(f, 0.14, 0.24, 0.16, s.low, [(i - 2) * 0.4, T - 0.16, 0.97], 0.1); box(f, 2.06, 0.12, 0.2, s.high, [0, T + 0.02, 0.97], 0.2); parapet(f, s, 2, T + 0.06, 1.05); for (const q of f) g.push(q.rotateY(turn)); } }
      for (const [, turn] of SIDES.slice(1, 3)) { const f: G = []; slit(f, 1.9, round ? 0.96 : 0.92); for (const q of f) g.push(q.rotateY(turn)); }
      if (hash(p.x, p.y, 9) < 0.5) { g.push(part(tube(1, 1, 7), "#6d4326", [0, T + 0.9, 0], [0, 0, 0], [0.035, 1.8, 0.035], 0.3)); for (let i = 0; i < 4; i++) g.push(part(block(0.17, 0.34 - i * 0.05, 0.02, 0.2), i % 2 ? "#e8b83c" : "#c23b30", [0.1 + i * 0.16, T + 1.6, Math.sin(i * 1.3) * 0.05], [0, Math.cos(i * 1.3) * -0.35, 0], 1, 0.05)); }
      return g;
    });
    return;
  }
  if (p.frame.startsWith("stair-")) {
    const m = /-(east|west|north)-(\d)/.exec(p.frame), step = Number(m?.[2] ?? 1) - 1;
    // Three tiles of climb along the wall's inner face, up toward the way it is named for.
    put(`stair${step}`, () => { const g: G = []; for (let i = 0; i < 4; i++) { const h = ((step * 4 + i + 1) / 12) * (WALK + 0.05); box(g, 0.255, h, 1, s.low, [-0.375 + i * 0.25, h / 2, 0], 0.03, s.high); box(g, 0.27, 0.05, 1.02, s.high, [-0.375 + i * 0.25, h, 0], 0.2); } return g; }, m?.[1] === "west" ? Math.PI : m?.[1] === "north" ? Math.PI / 2 : 0);
    return;
  }
  if (!p.frame.startsWith("gate-")) return;
  if (/pier/.test(p.frame)) return void put("pier", () => { const g: G = []; box(g, 1.3, PIER, 1.14, s.low, [0, PIER / 2, 0], 0.02, s.high); for (const [, turn] of SIDES) { const f: G = []; parapet(f, s, 1.1, PIER, 0.66); for (const q of f) g.push(q.rotateY(turn)); } return g; });
  const side = /-side-(\d+)-(\d+)/.exec(p.frame);
  if (side) { const n = Number(side[1]), i = Number(side[2]); // The span over a gateway you pass through east to west.
    put(`span${n}-${i}`, () => { const g: G = [], u = ((i + 0.5) / n) * 2 - 1, rise = 1.55 + 0.62 * Math.sqrt(Math.max(0, 1 - u * u)); box(g, 1.2, PIER - rise, 1.01, s.low, [0, (PIER + rise) / 2, 0], 0.01, s.high); for (const t of [Math.PI / 2, -Math.PI / 2]) { const f: G = []; parapet(f, s, 1, PIER, 0.62); box(f, 1, 0.1, 0.1, s.high, [0, 2.86, 0.62], 0.3); for (const q of f) g.push(q.rotateY(t)); } return g; }); return; }
  const n = Number(/-(\d+)$/.exec(p.frame)?.[1] ?? 4) || 4;
  put(`gatehouse${n}`, () => {
    const g: G = [], H = GATE, W = n + 2;
    for (const q of [-1, 1]) { box(g, 1.24, H, 1.5, s.low, [q * (n / 2 + 0.56), H / 2, 0], 0.015, s.high); g.push(part(block(1.32, 0.5, 0.2, 0.05), s.low, [q * (n / 2 + 0.56), 0.2, 0.78], [-0.18, 0, 0], 1, 0.1)); slit(g, 2, 0.76, q * (n / 2 + 0.56)); }
    // The arch, cut from a stack of voussoirs, with the wall above it.
    const K = 13, R = n / 2, up = Math.min(1.0, R * 0.7), foot = 1.45;
    for (let i = 0; i < K; i++) { const u0 = -1 + (2 * i) / K, u = u0 + 1 / K, rise = foot + up * Math.sqrt(1 - u * u); box(g, (n / K) * 1.03, H - rise, 1.2, s.low, [u * R, (H + rise) / 2, 0], 0.01, s.high); const a = Math.PI * (1 - (i + 0.5) / K); g.push(part(block(0.3, (Math.PI * (R + up) * 0.5) / K, 1.34, 0.14), i % 2 ? s.high : new THREE.Color(s.high).multiplyScalar(0.9), [Math.cos(a) * (R + 0.02), foot + Math.sin(a) * (up + 0.02), 0], [0, 0, a], 1, 0.15)); }
    box(g, W + 0.5, 0.14, 1.62, s.high, [0, H + 0.02, 0], 0.2);
    for (const t of [0, Math.PI]) { const f: G = []; parapet(f, s, W + 0.4, H + 0.08, 0.8); for (const q of f) g.push(q.rotateY(t)); }
    for (const t of [Math.PI / 2, -Math.PI / 2]) { const f: G = []; parapet(f, s, 1.4, H + 0.08, (W + 0.4) / 2); for (const q of f) g.push(q.rotateY(t)); }
    // Both leaves stand open against the passage walls.
    for (const q of [-1, 1]) { for (let i = 0; i < 4; i++) box(g, 0.09, 1.9, 0.26, i % 2 ? "#7a4f2e" : "#8a5c36", [q * (R - 0.09), 0.98, 0.72 + i * 0.27], 0.1); for (const h of [0.4, 1.5]) box(g, 0.12, 0.09, 1.1, "#3b3a44", [q * (R - 0.09), h, 1.12], 0.2); }
    return g;
  });
}
