import * as THREE from "three";
import { trainPart } from "../../world/v3/railway";
import { tramPart } from "../../core/trams";
import type { CycleLook } from "../../core/cycles";
import { ball, block, clay, cone, join, part, ring, tube, turned } from "./clay";
import { rolling, tram } from "./coaches";
import { box, rod, type P3 as P } from "./maker";
import { motor, wheel } from "./motors";
import { boat, ship } from "./ships";
import { hash } from "./pixels";
import type { Model } from "./things";

/** Images the scene keeps outside its entity list, told apart by frame or, for painted canvases, by texture. */
export const MOVER = /^(vehicle-|vv-(?!.*-front$)|vcab-|boat-(?!ground)|train-(?!.*glow$)|harbor-(?!box|case|grain|cloth|steel|\w+-rig|rig)|cycle:.*:u$)/;
type G = THREE.BufferGeometry[];
export type Mover = {
  model: Model; key: string; yaw: number;
  /** From the image's own point to the middle of what it draws, in pixels, and how high that rides. */
  dx: number; dy: number; up: number;
  afloat?: boolean;
  /** Animals in harness, by how far ahead and to the side they go. */
  team?: { species: string; art: string; ahead: number; side: number }[];
};
const HEADINGS = ["n", "ne", "e", "se", "s", "sw", "w", "nw"], VIEWS: Record<string, number> = { side: Math.PI / 2, quarter: Math.PI / 4, "quarter-back": (Math.PI * 3) / 4, front: 0, back: Math.PI };
const turn = (i: number) => Math.PI - (Math.max(0, i) * Math.PI) / 4;
let resin: THREE.Material | undefined, floats: THREE.Material | undefined;
const models = new Map<string, Model>();

/** What a frame shows, and where. */
export function mover(frame: string, flip = false): Mover | undefined {
  const make = (key: string, build: () => G, o: Partial<Mover> = {}): Mover => { let m = models.get(key); if (!m) models.set(key, (m = [{ geo: join(build()), mat: o.afloat ? (floats ??= clay({ vertex: true, gloss: true })) : (resin ??= clay({ vertex: true, gloss: true })) }])); return { model: m, key, yaw: 0, dx: 0, dy: 0, up: 0, ...o }; };
  let m = /^vehicle-(.+)-(\d+)-([a-z]+)$/.exec(frame);
  if (m) { const [, name, paint, way] = m; return make(`car:${name}:${paint}`, () => (/lorry|truck/.test(name) ? lorry(Number(paint)) : /plough|cart|chariot/.test(name) ? cart(name) : motor(name, Number(paint))), { yaw: turn(HEADINGS.indexOf(way)) }); }
  m = /^vv-(.+)-(walk|trot)-(\d)-/.exec(frame);
  if (m) { const name = m[1]; return make(`cart:${name}`, () => cart(name), { yaw: turn(Number(m[3])), dy: -4, team: TEAMS[name] }); }
  m = /^vcab-.*-(\d)-\d+$/.exec(frame);
  if (m) return make("cab", () => cart("hansom"), { yaw: turn(Number(m[1])), dy: -4, team: TEAMS.hansom });
  m = /^train-tram-(.+?)-(top-([ns])|top|\d+)$/.exec(frame);
  if (m) { const key = m[1]; return make(`tram:${key}`, () => tram(key), { yaw: m[2].startsWith("top") ? (m[3] === "n" ? Math.PI : 0) : flip ? -Math.PI / 2 : Math.PI / 2, dy: m[2].startsWith("top") ? -tramPart(key as never).topLength / 2 : -7 }); }
  m = /^train-(.+?)-(loco|tender|coach\d|wagon\d|brake)-(top-([ns])|top|\d+)$/.exec(frame);
  if (m) { const [, set, piece, view, way] = m, p = trainPart(set as never, piece as never), end = view.startsWith("top"), long = p?.length ?? 100; return make(`train:${set}:${piece}`, () => rolling(set, piece), { yaw: end ? (way === "n" ? Math.PI : 0) : flip ? -Math.PI / 2 : Math.PI / 2, dx: 1 + (end ? (p?.width ?? 30) / 2 : long / 2), dy: end ? -long / 2 : -8, up: 0.2 }); }
  m = /^boat-(?:moored-)?([a-z]+)(-[a-z]+)*?-(\d|north|east|south|west)(-[a-z]+)?$/.exec(frame);
  if (m) { const way = m[3]; if (m[4] && !/back|under|far/.test(m[4])) return undefined; return make(`boat:${m[1]}${m[2] ?? ""}`, () => boat(m![1], m![2]), { yaw: turn(/\d/.test(way) ? Number(way) : ["north", "", "east", "", "south", "", "west"].indexOf(way)), afloat: true }); }
  if (frame.startsWith("harbor-")) {
    if (/gantry|chassis|exchange|beacon|lighthouse/.test(frame)) return undefined;
    const way = Number(/-(\d+)$/.exec(frame)?.[1] ?? 2), name = frame.replace(/-\d+$/, "");
    return make(`ship:${name}`, () => ship(name), { yaw: turn(way), afloat: true });
  }
  if (frame.startsWith("cycle:")) {
    const end = frame.lastIndexOf("}:"), look = JSON.parse(frame.slice(6, end + 1)) as CycleLook, view = frame.slice(end + 2).split(":")[0], yaw = VIEWS[view] ?? Math.PI / 2;
    return make(`cycle:${frame.slice(6, end + 1)}`, () => cycle(look), { yaw: flip ? -yaw : yaw });
  }
  return undefined;
}

const TEAMS: Record<string, Mover["team"]> = { "farm-cart-pony": [{ species: "pony", art: "pony", ahead: 0.95, side: 0 }], "buffalo-cart": [{ species: "water-buffalo", art: "water-buffalo", ahead: 0.95, side: 0 }], "ox-plough": [{ species: "cattle", art: "cattle", ahead: 0.85, side: -0.58 }, { species: "cattle", art: "cattle", ahead: 0.85, side: 0.58 }], "hittite-chariot": [{ species: "horse", art: "horse", ahead: 1.05, side: -0.42 }, { species: "horse", art: "horse", ahead: 1.05, side: 0.42 }], hansom: [{ species: "horse", art: "horse", ahead: 1.35, side: 0 }] };
/** A wooden wheel with felloes, spokes and an iron tyre. */
function spoked(out: G, x: number, y: number, z: number, r: number, n: number, c = "#a56a38", thick = 0.1) {
  out.push(part(ring(0.09, 30), "#4b4652", [x, y, z], [0, Math.PI / 2, 0], r * 0.97, 0.5), part(ring(0.13, 28), c, [x, y, z], [0, Math.PI / 2, 0], r * 0.86, 0.3), part(turned([[0.4, -0.5], [1, -0.3], [1, 0.3], [0.4, 0.5]], 14), "#6d4326", [x, y, z], [0, 0, Math.PI / 2], [r * 0.2, thick * 2.4, r * 0.2], 0.4));
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; rod(out, [x, y + Math.cos(a) * r * 0.14, z + Math.sin(a) * r * 0.14], [x, y + Math.cos(a) * r * 0.86, z + Math.sin(a) * r * 0.86], 0.034, c); }
}
/** Carts and carriages, drawn about the point between the load and the animals. */
function cart(name: string): G {
  const out: G = [], wood = "#a56a38", dark = "#6d4326", pale = "#cf9553";
  if (/plough/.test(name)) { rod(out, [0, 0.62, 0.5], [0, 0.34, -1.3], 0.06, wood); rod(out, [0, 0.12, -1.0], [0, 0.98, -1.9], 0.055, wood); rod(out, [0, 0.9, -1.8], [-0.22, 1, -1.96], 0.04, wood); rod(out, [0, 0.9, -1.8], [0.22, 1, -1.96], 0.04, wood); out.push(part(cone(4), "#7d828c", [0, 0.08, -0.86], [1.9, 0, 0], [0.16, 0.5, 0.07], 0.8)); rod(out, [-1, 1.16, 1.02], [1, 1.16, 1.02], 0.07, dark); rod(out, [0, 0.6, 0.5], [0, 1.12, 1.02], 0.05, wood); for (const s of [-1, 1]) for (const q of [-0.18, 0.18]) rod(out, [s * 0.58 + q, 1.16, 1.02], [s * 0.58 + q * 0.8, 0.78, 1.02], 0.026, pale); return out; }
  if (/chariot/.test(name)) { const z = -1.1; for (const s of [-1, 1]) spoked(out, s * 0.86, 0.52, z, 0.52, 6); rod(out, [-0.86, 0.52, z], [0.86, 0.52, z], 0.05, dark); box(out, 1.3, 0.07, 0.86, pale, [0, 0.6, z + 0.12], 0.2); for (let i = -5; i <= 5; i++) { const a = (i / 5) * 1.35; box(out, 0.2, 0.66, 0.06, i % 2 ? "#b5402c" : "#c94f36", [Math.sin(a) * 0.62, 0.96, z + 0.1 + Math.cos(a) * 0.44], 0.4, 0.2, [0, a, 0]); if (i < 5) rod(out, [Math.sin(a) * 0.63, 1.31, z + 0.1 + Math.cos(a) * 0.45], [Math.sin(a + 0.27) * 0.63, 1.31, z + 0.1 + Math.cos(a + 0.27) * 0.45], 0.035, "#d9a63c", 0.8); } rod(out, [0, 0.56, z + 0.5], [0, 1.0, 1.1], 0.05, wood); rod(out, [-0.7, 1.08, 1.1], [0.7, 1.08, 1.1], 0.05, dark); for (const s of [-1, 1]) { rod(out, [s * 0.6, 0.9, z - 0.2], [s * 0.72, 1.8, z - 0.1], 0.02, wood); out.push(part(cone(6), "#d9a63c", [s * 0.725, 1.86, z - 0.095], [0, 0, 0], [0.04, 0.14, 0.04], 0.9)); } return out; }
  if (name === "hansom") {
    const z = -0.9, coat = "#23242c", r = 0.72; for (const s of [-1, 1]) { spoked(out, s * 0.78, r, z, r, 12, "#c8a03c", 0.09); for (let i = 0; i < 7; i++) { const a = 0.35 + (i / 6) * 2.3; box(out, 0.24, 0.045, 0.34, coat, [s * 0.74, r + Math.sin(a) * r * 1.13, z + Math.cos(a) * r * 1.13], 0.8, 0.3, [Math.PI / 2 - a, 0, 0]); } }
    box(out, 1.06, 0.72, 0.9, coat, [0, 1.0, z - 0.02], 0.95, 0.1); box(out, 1.08, 0.03, 0.92, "#c8a03c", [0, 1.18, z - 0.02], 0.9, 0.2); box(out, 1.02, 0.86, 0.62, coat, [0, 1.76, z - 0.16], 0.95, 0.12); for (const s of [-1, 1]) { box(out, 0.05, 0.42, 0.38, "#3c566c", [s * 0.5, 1.8, z - 0.14], 1, 0.14, [0, 0, 0], "#86a9c2"); out.push(part(block(0.13, 0.22, 0.13, 0.2), "#d9a63c", [s * 0.62, 1.42, z + 0.34], [0, 0, 0], 1, 0.95), part(ball(9, 7), "#fff3cc", [s * 0.62, 1.42, z + 0.42], [0, 0, 0], [0.05, 0.07, 0.03], 1)); }
    box(out, 0.9, 0.62, 0.05, "#3c566c", [0, 1.84, z + 0.17], 1, 0.1, [0, 0, 0], "#86a9c2"); box(out, 1.16, 0.09, 1.0, coat, [0, 2.22, z], 0.9, 0.4); box(out, 0.9, 0.5, 0.06, "#7a2f3a", [0, 1.14, z + 0.44], 0.5, 0.2, [-0.12, 0, 0]);
    box(out, 0.6, 0.1, 0.34, "#5a2f2a", [0, 2.02, z - 0.68], 0.5, 0.3); for (const s of [-1, 1]) rod(out, [s * 0.26, 1.0, z - 0.5], [s * 0.26, 2.0, z - 0.7], 0.025, "#4b4652", 0.7); box(out, 0.56, 0.04, 0.3, dark, [0, 1.4, z - 0.76], 0.3, 0.2); for (const s of [-1, 1]) { rod(out, [s * 0.44, 0.86, z + 0.4], [s * 0.36, 1.04, 1.9], 0.035, "#c8a03c"); } return out;
  }
  const z = -1.35, buffalo = /buffalo/.test(name), r = buffalo ? 0.72 : 0.56; for (const s of [-1, 1]) spoked(out, s * 0.76, r, z, r, buffalo ? 12 : 10); rod(out, [-0.76, r, z], [0.76, r, z], 0.06, dark);
  for (let i = 0; i < 5; i++) box(out, 0.22, 0.07, 1.9, i % 2 ? pale : "#c28a4c", [(i - 2) * 0.235, r + 0.12, z], 0.2, 0.2); for (const s of [-1, 1]) { for (const k of [0, 1]) box(out, 0.05, 0.17, 1.9, k ? pale : wood, [s * 0.58, r + 0.27 + k * 0.2, z], 0.3, 0.2, [0, 0, s * -0.12]); for (const q of [-0.8, 0, 0.8]) box(out, 0.07, 0.5, 0.08, dark, [s * 0.61, r + 0.32, z + q], 0.3, 0.2); rod(out, [s * 0.42, r + 0.1, z + 0.9], [s * 0.36, buffalo ? 1.06 : 0.98, 1.4], 0.04, wood); } box(out, 1.14, 0.38, 0.05, wood, [0, r + 0.33, z - 0.94], 0.3, 0.2);
  if (buffalo) { for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; box(out, 0.27, 0.05, 1.7, i % 2 ? "#c9a862" : "#b5924c", [Math.cos(a) * 0.62, r + 0.5 + Math.sin(a) * 0.72, z - 0.05], 0.1, 0.3, [0, 0, a + Math.PI / 2]); } for (const q of [-0.85, 0.75]) out.push(part(new THREE.TorusGeometry(0.66, 0.035, 8, 20, Math.PI), "#7d5a30", [0, r + 0.5, z + q], [0, 0, 0], [0.98, 1.12, 1], 0.2)); rod(out, [-0.4, 1.12, 1.4], [0.4, 1.12, 1.4], 0.06, dark); for (let i = 0; i < 3; i++) out.push(part(ball(12, 9), "#dcc08a", [(i - 1) * 0.3, r + 0.3, z - 0.3 + i * 0.2], [0, i, 0], [0.24, 0.19, 0.3], 0.1)); }
  else { box(out, 1, 0.08, 0.3, pale, [0, r + 0.62, z + 0.72], 0.3, 0.3); for (let i = 0; i < 6; i++) out.push(part(ball(12, 9), i % 2 ? "#d9b853" : "#c7a344", [((i % 2) - 0.5) * 0.42, r + 0.42, z - 0.7 + Math.floor(i / 2) * 0.5], [0, i, 0], [0.38, 0.3, 0.36], 0.05)); for (let i = 0; i < 44; i++) { const a = (hash(i, 1, 3) - 0.5) * 0.9, q = (hash(i, 2, 3) - 0.5) * 1.36; rod(out, [a, r + 0.3, z - 0.2 + q], [a * 1.24 + Math.sin(i) * 0.14, r + 0.64 + Math.cos(i * 3) * 0.12, z - 0.2 + q * 1.1], 0.045, i % 3 ? "#e3c463" : "#c7a344", 0.1); } }
  return out;
}
function lorry(dye: number): G {
  const out: G = [], paint = ["#7d2733", "#2f6b4a", "#2d4170", "#4b4b55"][dye % 4], l = 5.2, front = l / 2;
  box(out, 1.4, 0.2, l - 0.2, "#2a2b33", [0, 0.62, 0], 0.4); box(out, 1.86, 0.1, 3.4, "#8a5d38", [0, 0.8, -0.8], 0.3, 0.1); box(out, 1.86, 1.5, 3.3, "#d3b580", [0, 1.62, -0.82], 0.15, 0.08, [0, 0, 0], "#e6d2a4"); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) box(out, 0.05, 1.4, 0.07, "#a18258", [s * 0.94, 1.6, -2.3 + i * 0.74], 0.2, 0.2); for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; box(out, 0.4, 0.05, 3.36, "#dcc596", [Math.cos(a) * 0.86, 2.34 + Math.sin(a) * 0.26, -0.82], 0.1, 0.3, [0, 0, a + Math.PI / 2]); }
  box(out, 1.6, 0.5, 1.0, paint, [0, 1.06, front - 1.5], 0.9, 0.12); box(out, 1.6, 0.86, 0.84, paint, [0, 1.72, front - 1.6], 0.9, 0.12); box(out, 1.36, 0.46, 0.06, "#3c566c", [0, 1.84, front - 1.18], 1, 0.12, [0, 0, 0], "#86a9c2"); for (const s of [-1, 1]) box(out, 0.05, 0.42, 0.5, "#3c566c", [s * 0.8, 1.84, front - 1.6], 1, 0.12, [0, 0, 0], "#86a9c2"); box(out, 0.96, 0.6, 1.1, paint, [0, 1.12, front - 0.62], 0.95, 0.2); box(out, 0.76, 0.6, 0.08, "#dfe3e8", [0, 1.08, front - 0.06], 1, 0.2); for (let i = -3; i <= 3; i++) box(out, 0.03, 0.5, 0.06, "#2a2b33", [i * 0.1, 1.08, front - 0.02], 0.6, 0.2);
  for (const s of [-1, 1]) { out.push(part(ball(12, 9), "#dfe3e8", [s * 0.66, 1.1, front - 0.14], [0, 0, 0], [0.14, 0.14, 0.16], 1), part(ball(10, 8), "#fff6d8", [s * 0.66, 1.1, front - 0.03], [0, 0, 0], [0.1, 0.1, 0.05], 1)); for (let i = 0; i < 6; i++) { const a = -0.1 + (i / 5) * 2.7; box(out, 0.36, 0.06, 0.32, "#2a2b33", [s * 0.76, 0.46 + Math.sin(a) * 0.55, front - 0.72 + Math.cos(a) * 0.55], 0.8, 0.3, [Math.PI / 2 - a, 0, 0]); } } box(out, 1.7, 0.13, 0.12, "#aab0b8", [0, 0.6, front + 0.06], 0.9, 0.4);
  for (const s of [-1, 1]) for (const z of [front - 0.72, -front + 1.1]) wheel(out, s * 0.78, 0.44, z, 0.44, "steel", "#c8362c", 0.24);
  return out;
}
/** Two wheels and what joins them, or a chair carried or pulled. Forward is +z. */
function cycle(l: CycleLook): G {
  const out: G = [], k = l.kind as string, paint = l.paint, steel = "#c8ccd2", tyre = l.tyre === "white" ? "#eadfc2" : l.tyre === "gum" ? "#b98a56" : "#26242b";
  const bar = (a: P, b: P, r = 0.026, c: THREE.ColorRepresentation = paint) => rod(out, a, b, r, c, 0.9), round = (z: number, r: number, fat: number, spokes = 9, c: THREE.ColorRepresentation = steel) => { out.push(part(ring(fat, 28), tyre, [0, r, z], [0, Math.PI / 2, 0], r * (1 - fat), 0.3), part(ring(0.045, 26), c, [0, r, z], [0, Math.PI / 2, 0], r * (1 - fat * 2.3), 0.9), part(tube(1, 1, 10), steel, [0, r, z], [0, 0, Math.PI / 2], [0.045, 0.16, 0.045], 0.9)); for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI; box(out, 0.012, r * 1.72, 0.014, steel, [0, r, z], 0.9, 0.3, [a, 0, 0]); } };
  if (k === "sedan" || k === "palanquin") { const y = k === "sedan" ? 0.5 : 0.42; box(out, 0.9, 0.08, 1, "#6d4326", [0, y, 0], 0.3); if (k === "sedan") { box(out, 0.86, 1.3, 0.94, paint, [0, y + 0.68, 0], 0.85, 0.06); for (const s of [-1, 1]) { box(out, 0.05, 0.5, 0.56, l.accent, [s * 0.42, y + 0.88, 0], 0.3, 0.1); box(out, 0.03, 0.03, 0.8, "#d9a63c", [s * 0.44, y + 0.52, 0], 0.9, 0.3); } box(out, 0.56, 0.9, 0.05, l.accent, [0, y + 0.62, 0.46], 0.2, 0.1); box(out, 1.04, 0.09, 1.12, "#23242c", [0, y + 1.38, 0], 0.7, 0.3); out.push(part(cone(4), "#23242c", [0, y + 1.53, 0], [0, Math.PI / 4, 0], [0.66, 0.24, 0.66], 0.6), part(ball(10, 8), "#d9a63c", [0, y + 1.68, 0], [0, 0, 0], 0.07, 0.95)); } else { for (const s of [-1, 1]) for (const z of [-0.45, 0.45]) rod(out, [s * 0.4, y, z], [s * 0.36, y + 1.06, z * 0.9], 0.03, paint); out.push(part(new THREE.CylinderGeometry(0.56, 0.56, 1.2, 14, 1, true, -Math.PI / 2, Math.PI), l.accent, [0, y + 0.84, 0], [Math.PI / 2, Math.PI, Math.PI], 1, 0.1)); box(out, 0.8, 0.16, 0.9, l.accent, [0, y + 0.12, 0], 0.1, 0.4); } for (const s of k === "sedan" ? [-1, 1] : [0]) rod(out, [s * 0.5, k === "sedan" ? y + 0.56 : y + 1.3, -1.7], [s * 0.5, k === "sedan" ? y + 0.56 : y + 1.3, 1.7], 0.05, "#a56a38"); return out; }
  if (k === "rickshaw") { for (const s of [-1, 1]) { spoked(out, s * 0.46, 0.5, -0.3, 0.5, 14, "#3a2a22", 0.06); rod(out, [s * 0.36, 0.5, -0.4], [s * 0.36, 0.72, 1.7], 0.03, "#2b2126"); } rod(out, [-0.36, 0.72, 1.7], [0.36, 0.72, 1.7], 0.03, "#2b2126"); box(out, 0.74, 0.3, 0.6, paint, [0, 0.72, -0.34], 0.95, 0.2); box(out, 0.66, 0.12, 0.5, l.accent, [0, 0.92, -0.3], 0.2, 0.45); box(out, 0.7, 0.56, 0.12, l.accent, [0, 1.16, -0.6], 0.2, 0.4, [-0.14, 0, 0]); box(out, 0.6, 0.04, 0.4, paint, [0, 0.46, 0.2], 0.8, 0.2); for (let i = 0; i < 5; i++) { const a = 0.3 + (i / 4) * 1.5; box(out, 0.84, 0.05, 0.34, "#23242c", [0, 1.0 + Math.sin(a) * 0.76, -0.42 - Math.cos(a) * 0.5 + 0.2], 0.4, 0.3, [a - Math.PI / 2, 0, 0]); } return out; }
  if (/^moto|scooter|cub|dirt|sport/.test(k)) {
    const scoot = k === "scooter", small = scoot || k === "cub", r = scoot ? 0.24 : k === "cub" ? 0.33 : k === "dirtbike" ? 0.4 : 0.36, w = scoot ? 0.6 : 0.7, fat = scoot ? 0.24 : 0.19, old = k === "moto-early"; for (const z of [w, -w]) { round(z, r, fat, old ? 9 : 6, steel); out.push(part(tube(1, 1, 16), "#4b4e58", [0, r, z], [0, 0, Math.PI / 2], [r * 0.36, 0.1, r * 0.36], 0.8)); for (let i = 0; i < 5; i++) { const a = 0.5 + (i / 4) * 1.9; box(out, 0.17, 0.03, r * 0.66, paint, [0, r + Math.sin(a) * r * 1.16, z + Math.cos(a) * r * 1.16], 0.95, 0.4, [Math.PI / 2 - a, 0, 0]); } }
    for (const s of [-1, 1]) rod(out, [s * 0.09, r, w], [s * 0.11, 0.98, w - 0.28], 0.03, steel, 1); rod(out, [-0.36, 1.06, w - 0.36], [0.36, 1.06, w - 0.36], 0.024, steel, 1); for (const s of [-1, 1]) rod(out, [s * 0.26, 1.06, w - 0.36], [s * 0.38, 1.03, w - 0.46], 0.036, "#26242b"); out.push(part(ball(14, 10), scoot ? paint : steel, [0, 0.92, w - 0.16], [0, 0, 0], [0.12, 0.12, 0.13], 1), part(ball(12, 9), "#fff6d8", [0, 0.92, w - 0.06], [0, 0, 0], [0.095, 0.095, 0.05], 1));
    if (scoot) { box(out, 0.44, 0.62, 0.08, paint, [0, 0.62, 0.36], 0.95, 0.3, [-0.16, 0, 0]); box(out, 0.36, 0.06, 0.5, paint, [0, 0.3, 0.08], 0.9, 0.3); for (const s of [-1, 1]) out.push(part(ball(18, 12), paint, [s * 0.13, 0.46, -0.46], [0, 0, 0], [0.15, 0.24, 0.4], 0.95)); }
    else if (k === "cub") { box(out, 0.34, 0.5, 0.07, "#f4efe0", [0, 0.56, 0.34], 0.9, 0.3, [-0.2, 0, 0]); rod(out, [0, 0.5, 0.4], [0, 0.52, -0.5], 0.06, paint, 0.9); box(out, 0.2, 0.2, 0.4, "#8b9099", [0, 0.32, 0.05], 0.8, 0.3); }
    else { rod(out, [0, 0.86, w - 0.3], [0, 0.38, 0.1], 0.03, "#26242b"); rod(out, [0, 0.8, w - 0.34], [0, 0.66, -0.4], 0.034, "#26242b"); rod(out, [0, 0.38, 0.1], [0, r, -w], 0.03, "#26242b"); out.push(part(ball(18, 12), paint, [0, old ? 0.78 : 0.82, 0.12], [0.1, 0, 0], [old ? 0.09 : 0.16, 0.13, 0.33], 0.98)); box(out, 0.24, 0.24, 0.34, "#7d828c", [0, 0.36, 0.0], 0.8, 0.2); for (let i = 0; i < 5; i++) box(out, 0.24, 0.022, 0.24, "#a9aeb7", [0, 0.5 + i * 0.045, 0.06], 0.9, 0.2); rod(out, [0.14, 0.34, 0.16], [0.16, r * 0.9, -w - 0.18], 0.045, steel, 1); if (k === "sportbike") { box(out, 0.36, 0.42, 0.5, paint, [0, 0.78, w - 0.26], 0.98, 0.4, [-0.4, 0, 0]); box(out, 0.26, 0.26, 0.06, "#86a9c2", [0, 1.04, w - 0.2], 1, 0.3, [-0.7, 0, 0]); } }
    out.push(part(ball(16, 10), l.saddle, [0, small ? 0.78 : 0.76, -0.3], [0, 0, 0], [0.14, 0.07, k === "moto-early" ? 0.16 : 0.34], 0.4)); out.push(part(ball(8, 6), "#e0352c", [0, 0.66, -w - 0.12], [0, 0, 0], [0.05, 0.045, 0.03], 1)); return out;
  }
  if (k === "penny") { round(0.24, 0.72, 0.05, 16); round(-0.66, 0.24, 0.09, 8); bar([0, 1.52, 0.2], [0, 1.4, -0.04], 0.03); bar([0, 1.4, -0.04], [0, 0.9, -0.46], 0.03); bar([0, 0.9, -0.46], [0, 0.24, -0.66], 0.026); for (const s of [-1, 1]) bar([s * 0.07, 0.72, 0.24], [s * 0.05, 1.52, 0.2]); bar([-0.32, 1.54, 0.24], [0.32, 1.54, 0.24], 0.02, "#2b2d33"); out.push(part(ball(12, 8), l.saddle, [0, 1.52, -0.02], [0, 0, 0], [0.1, 0.05, 0.17], 0.4)); return out; }
  const wood = /draisine|boneshaker/.test(k), little = /bmx|folder/.test(k), r = little ? 0.26 : k === "chopper" ? 0.3 : 0.36, w = little ? 0.46 : 0.54, fat = /mtb|cruiser|bmx/.test(k) ? 0.12 : 0.07;
  if (wood) { for (const z of [w, -w]) spoked(out, 0, r, z, r, 10, "#8a5d38", 0.06); rod(out, [0, 0.74, w - 0.06], [0, 0.72, -w], 0.06, paint, 0.6); for (const z of [w, -w]) for (const s of [-1, 1]) rod(out, [s * 0.07, r, z], [s * 0.05, 0.76, z * 0.94], 0.03, paint, 0.6); rod(out, [0, 0.76, w - 0.05], [0, 1.04, w - 0.14], 0.03, paint); rod(out, [-0.3, 1.04, w - 0.14], [0.3, 1.04, w - 0.14], 0.03, "#8a5d38"); box(out, 0.2, 0.09, 0.4, l.saddle, [0, 0.86, -0.12], 0.4, 0.4); return out; }
  round(w, r, fat); round(-w, r, fat); const crank: P = [0, r * 0.86, -0.06], seat: P = [0, 0.82, -0.2], head: P = [0, 0.86, w - 0.2], loop = /loop|cruiser/.test(k);
  if (loop) { bar(head, [0, 0.46, 0.14], 0.03); bar([0, 0.46, 0.14], crank, 0.03); } else { bar(head, crank, 0.028); bar([0, head[1] - 0.05, head[2]], [0, seat[1] - 0.04, seat[2]], 0.026); } bar(seat, crank, 0.028); for (const s of [-1, 1]) { bar([s * 0.03, seat[1] - 0.06, seat[2]], [s * 0.06, r, -w], 0.016); bar([s * 0.03, crank[1], crank[2]], [s * 0.06, r, -w], 0.018); bar([s * 0.04, head[1] - 0.12, head[2] + 0.03], [s * 0.06, r, w], 0.018); }
  bar(head, [0, k === "chopper" ? 1.26 : 1.04, head[2] - 0.06], 0.022, steel); const hy = k === "chopper" ? 1.28 : k === "racer" ? 0.96 : 1.05; bar([-0.27, hy, head[2] - (k === "racer" ? -0.06 : 0.1)], [0.27, hy, head[2] - (k === "racer" ? -0.06 : 0.1)], 0.018, steel); for (const s of [-1, 1]) bar([s * 0.27, hy, head[2] - 0.1], [s * 0.28, hy - 0.02, head[2] - 0.24], 0.026, "#26242b"); bar(seat, [0, 0.96, -0.24], 0.018, steel); out.push(part(ball(12, 8), l.saddle, [0, 0.99, -0.23], [0, 0, 0], [0.09, 0.045, 0.15], 0.4));
  out.push(part(ring(0.13, 20), steel, [0.05, crank[1], crank[2]], [0, Math.PI / 2, 0], 0.095, 0.95)); for (const s of [-1, 1]) { bar([s * 0.08, crank[1], crank[2]], [s * 0.1, crank[1] - s * 0.15, crank[2] + 0.04], 0.014, steel); box(out, 0.1, 0.025, 0.08, "#26242b", [s * 0.15, crank[1] - s * 0.15, crank[2] + 0.04], 0.4, 0.3); }
  if (l.fenders || loop) for (const z of [w, -w]) for (let i = 0; i < 6; i++) { const a = 0.35 + (i / 5) * 2.1; box(out, 0.075, 0.018, r * 0.52, paint, [0, r + Math.sin(a) * r * 1.09, z - Math.cos(a) * r * 1.09], 0.95, 0.4, [a - Math.PI / 2, 0, 0]); }
  if (l.rear) { box(out, 0.22, 0.025, 0.4, steel, [0, r * 2 + 0.08, -w - 0.02], 0.9, 0.2); if (l.rear === "panniers") for (const s of [-1, 1]) box(out, 0.12, 0.3, 0.34, "#7a4a2a", [s * 0.17, r + 0.2, -w - 0.04], 0.4, 0.2); } if (l.front) { box(out, 0.32, 0.2, 0.2, "#c99a55", [0, 0.9, w - 0.02], 0.15, 0.2, [0, 0, 0], "#e5bf7a"); if (l.cargo) box(out, 0.28, 0.18, 0.2, "#e6d2a4", [0, 1.08, w + 0.02], 0.2, 0.12); } out.push(part(ball(10, 8), "#fff6d8", [0, 0.84, w - 0.08], [0, 0, 0], [0.05, 0.05, 0.05], 1));
  return out;
}
