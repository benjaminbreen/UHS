import * as THREE from "three";
import type { InteriorLayout } from "../../world/interior";
import type { Prop, RoomParams } from "../interiors/room";
import { block, clay, join, part } from "./clay";
import { furnish, type Piece } from "./furnish";
import { dye, Maker } from "./maker";
import { WEAVES } from "./cloth";
import { floorSwatch, surfaces, walls, type Floor, type Swatch } from "./swatch";
import { hash, toy } from "./pixels";
import { flame, lampGlass, type Model } from "./things";

/** Room cell (0, 0) is game cell (1, 1). */
const O = 1, WALL = 3.3, THICK = 0.3;
/** How much of a wall is left standing when the camera looks over it. */
const STUMP = 0.1;
/** People stand at this against a room, or its furniture looks like a doll's. */
export const INDOORS = 0.8;
type Parts = THREE.BufferGeometry[];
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
/** The same sun where it lands, crossed by the bars of the window. */
let pool: THREE.MeshBasicMaterial | undefined;
export const sunpool = () => {
  if (pool) return pool;
  const n = 64, px = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / (n - 1), v = y / (n - 1), edge = Math.min(1, Math.min(u, 1 - u) * 14, Math.min(v, 1 - v) * 11), bar = Math.min(1, Math.max(0, Math.abs(u - 0.5) * 26 - 0.5)) * Math.min(1, Math.max(0, Math.abs(v - 0.5) * 22 - 0.5)), k = Math.max(0, edge) * (0.25 + 0.75 * bar) * (1 - v * 0.35); px.set([255 * k, 226 * k, 168 * k, 255], (y * n + x) * 4); }
  const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return (pool = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
};
function puddle() {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-0.42 + 0.26, 0.012, 0.75, 0.42 + 0.26, 0.012, 0.75, 0.66 + 0.62, 0.012, 2.5, -0.5 + 0.62, 0.012, 2.5], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 3, 2, 0, 2, 1]);
  return g;
}
let pane: THREE.MeshStandardMaterial | undefined, clear: THREE.MeshStandardMaterial | undefined;
/** A case or a tank you look into. */
const clearGlass = () => (clear ??= new THREE.MeshStandardMaterial({ color: "#dff1f6", transparent: true, opacity: 0.2, roughness: 0.08, depthWrite: false }));
export const windowGlass = () => (pane ??= new THREE.MeshStandardMaterial({ color: "#dff1ff", emissive: "#cfe9ff", emissiveIntensity: 1.4, roughness: 0.25 }));

let resin: THREE.Material | undefined;
const mat = () => (resin ??= clay({ vertex: true, gloss: true, snow: false }));
export type Stand = { group: THREE.Group; q: Prop; light?: THREE.Vector3; fire?: THREE.Object3D; glow?: THREE.Object3D; /** The wall it stands against, if it is tall enough to go when that wall does. */ hugs?: number };
/** North, east, south, west. */
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
type Side = { wall: THREE.Group; cap: THREE.Group; trim: THREE.Group; up: number };
export type Room = { group: THREE.Group; stands: Stand[]; layout: InteriorLayout; sides: Side[] };

type Skin = "plaster" | "brick" | "ashlar" | "mud" | "reed" | "cloth" | "wool";
const skins = new Map<Skin, THREE.Material>();
/** A surface's own grain, near-white, over whatever colour the room gives it. */
function skin(k: Skin) {
  let m = skins.get(k);
  if (!m) {
    const s = surfaces(), of: Record<Skin, () => [Swatch, number, number, number?]> = { plaster: () => { const f = floorSwatch("lime"); return [f, f.scale * 1.3, 0.35]; }, wool: () => [s.wool, 0.8, 0.7], brick: () => [walls.brick(), 0.62, 0.9], ashlar: () => [walls.ashlar(), 0.42, 0.9], mud: () => [walls.mud(), 0.32, 0.8], reed: () => [walls.reed(), 0.55, 0.9], cloth: () => [walls.cloth(), 0.4, 0.5] }, [d, scale, bump, boards] = of[k]();
    skins.set(k, (m = clay({ vertex: true, gloss: true, snow: false, detail: { map: d.map, relief: d.relief, scale, bump, boards } })));
  }
  return m;
}
const FLOORING: [RegExp, Floor][] = [[/plank/, "boards"], [/parquet|herring/, "herring"], [/^mat$/, "tatami"], [/woven|paper/, "weave"], [/overlook/, "hexes"], [/carpet|broadloom/, "wool"], [/mosaic/, "mosaic"], [/terrazzo|signinum/, "terrazzo"], [/linoleum/, "lino"], [/brick/, "brick"], [/lime|snow/, "lime"], [/rush/, "rushes"], [/earth|sand/, "earth"], [/flag/, "flag"], [/checker/, "marble"], [/terracotta/, "terracotta"]];
/** How far each shines, 0 matt to 1 polished. */
const SHEEN: Partial<Record<Floor, number>> = { boards: 0.4, herring: 0.46, tile: 0.55, marble: 0.66, mosaic: 0.42, terrazzo: 0.58, lino: 0.5, flag: 0.22, terracotta: 0.3 };
const laid = new Map<Floor, THREE.Material>();
function flooring(k: Floor) {
  let m = laid.get(k);
  if (!m) { const f = floorSwatch(k); laid.set(k, (m = clay({ vertex: true, gloss: true, snow: false, woven: k === "wool", detail: { map: f.map, relief: f.relief, scale: f.scale, bump: 0.55 } }))); }
  return m;
}
/** A colour brought into the middle of the scale, where things set on it or against it still show. */
function settled(hex: string, sat: number, low: number, high: number, vivid = 0.6) { const c = toy(hex, sat, 1), q = { h: 0, s: 0, l: 0 }; c.getHSL(q, THREE.SRGBColorSpace); return c.setHSL(q.h, Math.min(vivid, q.s), Math.max(low, Math.min(high, q.l)), THREE.SRGBColorSpace); }
const WALLS: [RegExp, Skin][] = [[/brick/, "brick"], [/stone|ashlar|coral|arched|pointed|horseshoe/, "ashlar"], [/mud|niched|wattle/, "mud"], [/reed|spathe|bark/, "reed"], [/hide|felt|canvas/, "cloth"]];
/** What a wall is dressed with, on its own face at z = 0, from -len/2 to len/2. */
function dressing(m: Maker, p: RoomParams, len: number, seed: number) {
  const base = settled(p.wall, 1, 0.24, 0.8), trim = settled(p.trim, 1.1, 0.16, 0.62), acc = settled(p.accent, 1.2, 0.2, 0.52), k = `${p.wallPattern} ${p.dado ?? ""}`, dark = trim.clone().multiplyScalar(0.72), pale = base.clone().lerp(dye("#fff8e8"), 0.45), each = (step: number, f: (x: number, w: number, i: number) => void) => { const n = Math.max(1, Math.round(len / step)); for (let i = 0; i < n; i++) f(-len / 2 + ((i + 0.5) * len) / n, len / n, i); };
  m.box(len, 0.17, 0.05, trim, [0, 0.08, 0.02], { round: 0.2, gloss: 0.4 }).box(len, 0.035, 0.075, trim, [0, 0.18, 0.02], { round: 0.4, gloss: 0.4 });
  m.box(len, 0.12, 0.1, trim, [0, WALL - 0.14, 0.03], { round: 0.25, gloss: 0.35 });
  // Above the height of a door the wall is plainer, under a rail.
  if (!/log|hide|felt|canvas|shoji|bracket|timber|wattle/.test(k)) m.box(len, 0.045, 0.07, trim, [0, 2.62, 0.03], { round: 0.35, gloss: 0.4 }).box(len, WALL - 2.8, 0.008, base.clone().lerp(dye("#fff4dc"), 0.22), [0, 2.62 + (WALL - 2.72) / 2, 0.004], { round: 0.02, gloss: 0.06 });
  const rail = (y: number) => m.box(len, 0.06, 0.09, trim, [0, y, 0.03], { round: 0.35, gloss: 0.45 });
  if (/log/.test(k)) { for (let i = 0; i < 12; i++) m.drum(0.15, len, base.clone().multiplyScalar(0.92 + hash(seed, i, 3) * 0.18), [0, 0.16 + i * 0.27, -0.02], { rot: [0, 0, Math.PI / 2], gloss: 0.15 }); return; }
  if (/timber|wattle/.test(k)) { each(1.35, (x, w, i) => { m.box(0.14, WALL, 0.09, trim, [x - w / 2, WALL / 2, 0.03], { round: 0.14 }); if (i % 3 !== 1) m.rod([x - w / 2 + 0.1, i % 2 ? 1.22 : 0.2, 0.03], [x + w / 2 - 0.1, i % 2 ? 0.2 : 1.22, 0.03], 0.055, trim, 0.25); }); m.box(0.14, WALL, 0.09, trim, [len / 2, WALL / 2, 0.03], { round: 0.14 }).box(len, 0.13, 0.09, trim, [0, 1.28, 0.03], { round: 0.14 }); }
  if (/shoji|bracket/.test(k)) { each(1.05, (x, w) => { m.box(0.1, WALL, 0.09, dark, [x - w / 2, WALL / 2, 0.03], { round: 0.1, gloss: 0.5 }); if (/bracket/.test(k)) { for (let i = 0; i < 3; i++) m.box(0.16 + i * 0.15, 0.08, 0.12 + i * 0.05, i % 2 ? acc : dark, [x - w / 2, 2.04 + i * 0.1, 0.06 + i * 0.02], { round: 0.2 }); } else for (let i = 1; i < 6; i++) m.box(0.018, 0.34, 0.03, dark, [x - w / 2 + (i * w) / 6, 2.08, 0.02]); }); m.box(len, 0.09, 0.1, dark, [0, 1.84, 0.04], { gloss: 0.5 }); if (/shoji/.test(k)) m.box(len, 0.018, 0.03, dark, [0, 2.08, 0.02]); }
  if (/panel|wainscot/.test(k)) { rail(1.02); each(0.62, (x, w) => m.box(w - 0.02, 0.8, 0.035, trim, [x, 0.6, 0.02], { round: 0.03, gloss: 0.4 }).box(w - 0.17, 0.62, 0.05, trim.clone().multiplyScalar(1.12), [x, 0.6, 0.024], { round: 0.12, gloss: 0.45 }).box(w - 0.13, 0.66, 0.042, dark, [x, 0.6, 0.02], { round: 0.05 })); }
  if (/zellige|azulejo|tile/.test(k)) { const y1 = 1.16, blue = /azulejo/.test(k); m.box(len, y1 - 0.18, 0.03, blue ? "#f6f4ec" : acc.clone().multiplyScalar(0.7), [0, 0.18 + (y1 - 0.18) / 2, 0.012], { round: 0.02, gloss: 0.8 }); each(0.24, (x, w, i) => { for (let r = 0; r < 4; r++) m.box(w * 0.66, w * 0.66, 0.026, blue ? "#2f5aa0" : (i + r) % 2 ? "#f3ead6" : acc, [x, 0.31 + r * 0.24, 0.024], { rot: [0, 0, 0.785], round: 0.1, gloss: 0.9 }).box(w * 0.26, w * 0.26, 0.03, blue ? "#f3c94e" : (i + r) % 2 ? "#d8a23c" : "#f3ead6", [x, 0.31 + r * 0.24, 0.026], { rot: [0, 0, 0.785], round: 0.1, gloss: 0.9 }); }); rail(y1 + 0.02); }
  if (/stripe|wallpaper|deco/.test(k)) each(0.3, (x, w, i) => { m.box(w * 0.42, 2.42, 0.008, base.clone().lerp(acc, 0.14), [x, 1.41, 0.004], { round: 0.02, gloss: 0.08 }); for (let r = 0; r < 4; r++) m.box(0.07, 0.07, 0.012, pale, [x, 0.6 + r * 0.48 + (i % 2) * 0.24, 0.008], { rot: [0, 0, 0.785], round: 0.2, gloss: 0.08 }).box(0.03, 0.03, 0.016, acc, [x, 0.6 + r * 0.48 + (i % 2) * 0.24, 0.01], { rot: [0, 0, 0.785], gloss: 0.08 }); });
  if (/fresco|frieze|painted/.test(k)) { m.box(len, 0.72, 0.012, dye("#a8432f"), [0, 0.54, 0.006], { gloss: 0.12, round: 0.02 }).box(len, 0.04, 0.02, "#f3d489", [0, 0.92, 0.01]).box(len, 0.34, 0.012, "#f3e6c6", [0, 1.98, 0.006], { gloss: 0.1, round: 0.02 }).box(len, 0.03, 0.02, "#a8432f", [0, 1.8, 0.01]).box(len, 0.03, 0.02, "#a8432f", [0, 2.16, 0.01]); each(0.34, (x, _w, i) => { m.ball([0.085, 0.085, 0.012], i % 2 ? "#c8503c" : "#2f7f8f", [x, 1.98, 0.012], 0.1).ball([0.035, 0.035, 0.02], "#f3d489", [x, 1.98, 0.014], 0.1); m.rod([x + 0.09, 1.94, 0.012], [x + 0.25, 2.02, 0.012], 0.012, "#5f8a45"); }); each(1.2, (x, w) => m.box(w - 0.24, 0.5, 0.016, "#c25a40", [x, 0.54, 0.01], { round: 0.03, gloss: 0.12 })); }
  if (/niche|taqcheh/.test(k)) each(1.25, (x, _w, i) => { m.box(0.62, 0.62, 0.02, base.clone().multiplyScalar(0.5), [x, 1.36, 0.005], { gloss: 0, round: 0.02 }).ball([0.31, 0.24, 0.012], base.clone().multiplyScalar(0.5), [x, 1.66, 0.006], 0).box(0.78, 0.06, 0.2, pale, [x, 1.03, 0.08], { round: 0.3 }); for (let a = 0; a < 7; a++) { const t = Math.PI * ((a + 0.5) / 7); m.box(0.1, 0.17, 0.05, pale, [x + Math.cos(t) * 0.35, 1.66 + Math.sin(t) * 0.28, 0.02], { rot: [0, 0, t], round: 0.2 }); } for (const s of [-1, 1]) m.box(0.07, 0.64, 0.05, pale, [x + s * 0.35, 1.36, 0.02], { round: 0.2 }); m.jar(0.1, ["#3f7f9f", "#c0683b", "#e3c78f"][(i + seed) % 3], [x - 0.1, 1.06, 0.09], i % 2 ? "jug" : "jar", 0.8); if (i % 2) m.jar(0.08, "#7c9a57", [x + 0.14, 1.06, 0.09], "bowl", 0.8); });
  if (/arched|pointed|horseshoe/.test(k)) { const sharp = /pointed/.test(k), shoe = /horse/.test(k); each(1.3, (x, w) => { m.lathe([[0.1, 0], [0.1, 0.06], [0.065, 0.12], [0.06, 1.3], [0.1, 1.4], [0.12, 1.48]], pale, [x - w / 2, 0.16, 0.05], 1, 0.4, undefined, 14); for (let a = 0; a < 11; a++) { const t = Math.PI * ((a + 0.5) / 11), r = w * 0.42, up = sharp ? 0.6 : shoe ? 0.44 : 0.42, y = 1.66 + Math.sin(t) * up + (sharp ? (1 - Math.abs(Math.cos(t))) * 0.1 : 0); m.box(0.13, w * 0.16, 0.08, a % 2 && shoe ? "#c25a40" : pale, [x + Math.cos(t) * r, y, 0.03], { rot: [0, 0, sharp ? (t < Math.PI / 2 ? t * 0.8 : Math.PI - (Math.PI - t) * 0.8) : t], round: 0.14 }); } }); }
  if (/whakairo|tapa|kente|band/.test(k)) { const dyes = /kente/.test(k) ? ["#e8b52c", "#c8362c", "#2f7a4a", "#23222a"] : /tapa/.test(k) ? ["#e6d2a8", "#7a4a2c", "#c99a62"] : ["#a53a2c", "#f3ead6", "#23222a"]; each(0.24, (x, w, i) => { for (let r = 0; r < 2; r++) m.box(w * 0.98, 0.22, 0.02, dyes[(i + r * 2) % dyes.length], [x, 0.72 + r * 0.23, 0.01], { round: 0.03, gloss: 0.08 }).box(w * 0.5, 0.11, 0.026, dyes[(i + r * 2 + 1) % dyes.length], [x, 0.72 + r * 0.23, 0.012], { rot: [0, 0, 0.785], round: 0.03, gloss: 0.08 }); }); rail(0.58); rail(1.08); }
  if (/^(plaster|mud|kente-plaster)/.test(p.wallPattern) && !p.dado && p.finish) { m.box(len, 0.62, 0.01, base.clone().lerp(acc, 0.24), [0, 0.5, 0.004], { round: 0.02, gloss: 0.1 }).box(len, 0.035, 0.018, acc, [0, 0.83, 0.008], { gloss: 0.1 }); }
  if (/hide|felt|canvas/.test(k)) { for (let i = 0; i < Math.round(len / 0.3); i++) for (const t of [-1, 1]) m.box(0.035, 1.3, 0.025, trim, [-len / 2 + 0.15 + i * 0.3, 0.75, 0.02], { rot: [0, 0, t * 0.5], round: 0.3 }); m.box(len, 0.16, 0.03, acc, [0, 1.62, 0.02], { gloss: 0.03 }); }
}
/** A house with its lid off. */
export function buildRoom(layout: InteriorLayout): Room {
  const { plan } = layout, group = new THREE.Group(), at = (x: number, y: number) => x >= 0 && y >= 0 && x < plan.w && y < plan.d && plan.mask[y * plan.w + x] !== 0, roomOf = (x: number, y: number) => plan.rooms[Math.max(0, plan.cells[y * plan.w + x])] ?? layout.params;
  const lay = (parts: Parts, m: THREE.Material, to: THREE.Object3D = group) => { if (!parts.length) return; const k = new THREE.Mesh(join(parts), m); k.castShadow = k.receiveShadow = true; to.add(k); };
  // Floors run unbroken from wall to wall, and darken as they near one.
  const floors = new Map<Floor, Parts>(), nearest = (x: number, z: number) => { let d = 1.4; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const cx = Math.floor(x) + i, cz = Math.floor(z) + j; if (!at(cx, cz)) d = Math.min(d, Math.hypot(Math.max(cx - x, 0, x - cx - 1), Math.max(cz - z, 0, z - cz - 1))); } return d; };
  for (let y = 0; y < plan.d; y++) for (let x = 0; x < plan.w; x++) {
    if (!at(x, y)) continue;
    const p = roomOf(x, y), k = FLOORING.find(([q]) => q.test(p.floorPattern))?.[1] ?? "tile", c = k === "hexes" ? dye("#ffffff") : k === "tatami" ? settled(p.floor, 1, 0.5, 0.64, 0.4).lerp(dye("#d3c491"), 0.6) : settled(p.floor, 1.05, 0.2, /snow|lime|marble/.test(p.floorPattern) ? 0.8 : 0.66, 0.4), g = new THREE.PlaneGeometry(1, 1, 3, 3).rotateX(-Math.PI / 2), n = g.attributes.position.count, col = new Float32Array(n * 3), weave = new Float32Array(n * 3), ink = new Float32Array(n * 3), dark = c.clone().multiplyScalar(0.86), motif = k === "wool" && !/broadloom/.test(p.floorPattern) ? WEAVES.indexOf((["roundel", "floral", "diamond"] as const)[(p.seed ?? 0) % 3]) : 0;
    for (let i = 0; i < n; i++) {
      const X = x + 0.5 + g.attributes.position.getX(i), Z = y + 0.5 + g.attributes.position.getZ(i), d = Math.min(1, nearest(X, Z) / 1.25), v = 0.62 + 0.38 * d * (2 - d);
      col.set([c.r * v, c.g * v * (0.96 + v * 0.04), c.b * v], i * 3); weave.set([motif, X * 1.5, Z * 1.5], i * 3); dark.toArray(ink, i * 3);
    }
    g.deleteAttribute("uv"); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("gloss", new THREE.BufferAttribute(new Float32Array(n).fill(SHEEN[k] ?? 0.06), 1)); g.setAttribute("weave", new THREE.BufferAttribute(weave, 3)); g.setAttribute("ink", new THREE.BufferAttribute(ink, 3));
    let b = floors.get(k); if (!b) floors.set(k, (b = [])); b.push(g.translate(x + O + 0.5, 0, y + O + 0.5));
  }
  for (const [k, parts] of floors) lay(parts, flooring(k));
  // Each side of the house is its own piece, so whichever stands before the camera can sink out of the way.
  const sides: Side[] = SIDES.map(() => ({ wall: new THREE.Group(), cap: new THREE.Group(), trim: new THREE.Group(), up: 1 })), raw = SIDES.map(() => ({ wall: new Map<Skin, Parts>(), cap: [] as Parts, trim: [] as Parts }));
  const wall = (side: number, len: number, p: RoomParams, x: number, z: number) => {
    const base = settled(p.wall, 1, 0.24, /mud|stone|brick/.test(p.wallPattern) ? 0.62 : 0.8), turn = [0, -Math.PI / 2, Math.PI, Math.PI / 2][side], end = new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z), of = WALLS.find(([k]) => k.test(p.wallPattern))?.[1] ?? "plaster", bins = raw[side], shell = (k: Skin, g: THREE.BufferGeometry) => { let b = bins.wall.get(k); if (!b) bins.wall.set(k, (b = [])); b.push(g.applyMatrix4(end)); };
    // Only the face toward the room is dressed: cut through, a wall shows dark, and so does its back.
    const face = part(new THREE.BoxGeometry(len, WALL, THICK), base.clone().multiplyScalar(0.7), [0, WALL / 2 - 0.05, 0], [0, 0, 0], 1, 0.1, base), cut = dye(CUT);
    for (let i = 0; i < face.attributes.normal.count; i++) if (face.attributes.normal.getZ(i) < 0.5) face.attributes.color.setXYZ(i, cut.r, cut.g, cut.b);
    shell(of, face);
    bins.cap.push(part(block(len + 0.02, 0.07, THICK + 0.03, 0.3), CUT, [0, 0, 0], [0, 0, 0], 1, 0.12).applyMatrix4(end));
    const m = new Maker(Math.round(x * 7 + z * 13)); dressing(m, p, len, Math.round(x * 3 + z * 5));
    for (const g of m.out) bins.trim.push(g.translate(0, 0, THICK / 2).applyMatrix4(end));
  };
  const door = (x: number, y: number) => y === plan.entrance[1] && Math.abs(x - plan.entrance[0] + 0.5) < 1.1;
  SIDES.forEach(([dx, dy], side) => {
    const along = dy ? plan.w : plan.d, lines = dy ? plan.d : plan.w;
    for (let q = 0; q < lines; q++) for (let i = 0, from = -1; i <= along; i++) {
      const x = dy ? i : q, y = dy ? q : i, edge = i < along && at(x, y) && !at(x + dx, y + dy) && !(side === 2 && door(x, y));
      if (edge && from < 0) from = i;
      if (edge || from < 0) continue;
      // Runs on round an outside corner, but stops where the floor goes on through a doorway.
      const n = i - from, a = dy && !at(from - 1, q) ? THICK : 0, b = dy && !at(i, q) ? THICK : 0, mid = (from + i + b - a) / 2 + O, off = q + O + 0.5 + (dx + dy) * (0.5 + THICK / 2);
      wall(side, n + a + b - 0.004, dy ? roomOf(from, q) : roomOf(q, from), dy ? mid : off, dy ? off : mid); from = -1;
    }
  });
  raw.forEach((b, i) => { const s = sides[i]; for (const [k, parts] of b.wall) lay(parts, skin(k), s.wall); lay(b.cap, skin("plaster"), s.cap); lay(b.trim, skin("plaster"), s.trim); group.add(s.wall, s.cap, s.trim); });
  // The way out: a sill between two posts, and a mat.
  const ex = plan.entrance[0] + O, ez = plan.entrance[1] + O + 1, way = new Maker(3), jamb = settled(layout.params.trim, 1.1, 0.2, 0.55), dyed = settled(layout.params.accent, 1.2, 0.25, 0.5);
  way.box(2.1, 0.12, 0.74, "#c9a06a", [ex, -0.06, ez + 0.36], { top: "#e8c48c" });
  for (const s of [-1, 1]) way.box(0.2, 0.62, 0.42, jamb, [ex + s * 1.08, 0.28, ez + 0.17], { round: 0.14 }).ball([0.12, 0.1, 0.12], jamb, [ex + s * 1.08, 0.64, ez + 0.17], 0.4);
  lay(way.out, skin("plaster"));
  const mat2 = new Maker(4); mat2.box(1.4, 0.035, 0.66, dyed.clone().multiplyScalar(0.62), [ex, 0.016, ez - 0.44], { gloss: 0.02 }).box(1.24, 0.04, 0.5, dyed, [ex, 0.017, ez - 0.44], { gloss: 0.02 }); for (let i = 0; i < 5; i++) mat2.box(0.13, 0.044, 0.13, "#f3e2b4", [ex + (i - 2) * 0.23, 0.018, ez - 0.44], { rot: [0, 0.785, 0], gloss: 0.02 });
  lay(mat2.out, skin("wool"));
  const stands: Stand[] = [], size = new THREE.Box3();
  for (const q of layout.props) {
    const f = furnish(q, plan.rooms[q.room ?? 0] ?? layout.params), g = dressed(f, q), s: Stand = { group: g, q };
    s.glow = g.getObjectByName("glow"); s.fire = g.getObjectByName("fire"); s.light = f.light;
    g.userData.wall = f.wall;
    if (q.side) g.rotation.y = q.side === "w" ? Math.PI / 2 : -Math.PI / 2;
    // What hangs on a wall is hung for the height of it.
    if (HUNG.test(q.kind) && f.wall) g.scale.set(1.12, 1.24, 1.12);
    group.add(g);
    stands.push(s);
    stand(s, q.x + O, q.y + O);
    if (f.wall || size.setFromObject(g).max.y > 1.35) { const near = q.side ? (q.side === "w" ? 3 : 1) : SIDES.findIndex(([dx, dy]) => { const cx = dx > 0 ? q.x + q.w : dx < 0 ? q.x - 1 : q.x + q.w / 2, cy = dy > 0 ? q.y + q.d : dy < 0 ? q.y - 1 : q.y + q.d / 2; return !at(Math.floor(cx), Math.floor(cy)); }); if (near >= 0) s.hugs = near; }
  }
  // The room and its furnishings have their own joined geometry. Their paints are shared.
  group.addEventListener("removed", () => group.traverse((m) => { if (m instanceof THREE.Mesh) m.geometry.dispose(); }));
  return { group, stands, layout, sides };
}
const CUT = "#1d151d", HUNG = /^(window|map|clock|shrine|pegs|plates|horns)$/;
/** Lowers whichever walls stand between the camera and the room, and raises them again. `view` points along the ground toward the camera. */
export function sink(room: Room, view: THREE.Vector2, dt: number) {
  room.sides.forEach((s, i) => {
    const goal = SIDES[i][0] * view.x + SIDES[i][1] * view.y > 0.3 ? 0 : 1;
    s.up += (goal - s.up) * (dt ? 1 - Math.exp(-dt * 9) : 1); if (Math.abs(goal - s.up) < 0.004) s.up = goal;
    const k = STUMP + (1 - STUMP) * s.up; s.wall.scale.y = s.trim.scale.y = k; s.cap.position.y = (WALL - 0.05) * k; s.trim.visible = s.up > 0.4;
  });
}
/** A piece as it stands in the scene. */
function dressed(f: Piece, q: Prop) {
  const g = new THREE.Group(), add = (parts: Parts, m: THREE.Material, name = "", shadow = true) => { const k = new THREE.Mesh(join(parts), m); k.castShadow = shadow; k.receiveShadow = true; k.name = name; g.add(k); return k; };
  if (f.out.length) add(f.out, mat());
  if (f.wool.length) add(f.wool, skin("wool"), "", !/rug|prayer/.test(q.kind));
  if (q.kind === "window") { add([shaft()], sunbeam(), "beam", false); const m = new THREE.Mesh(puddle(), sunpool()); m.name = "beam"; m.renderOrder = 2; g.add(m); }
  if (f.panes.length) add(f.panes.map(plain), /window|tv/.test(q.kind) ? windowGlass() : clearGlass(), "pane", false);
  if (f.lit.length) add(f.lit, lampGlass(), "glow", false);
  if (f.fires.length) { const all = new THREE.Group(); all.name = "fire"; for (const [[x, y, z], s] of f.fires) for (const m of flame(0.2 * s, 0.55 * s) as Model) { const k = new THREE.Mesh(m.geo, m.mat); k.position.set(x, y - 0.12, z); all.add(k); } g.add(all); }
  return g;
}
/** One piece by itself, for review: kind[/style][:item][@WxD][#seed]. */
export function piece(name: string) {
  const m = /^([a-z]+)(?:\/([a-z-]+))?(?::([a-z:-]+))?(?:@([\d.]+)x([\d.]+))?(?:#(\d+))?$/.exec(name)!, q = { id: 0, kind: m[1], w: Number(m[4] ?? 1), d: Number(m[5] ?? 1), x: 0, y: 0, wall: false, on: false, seed: Number(m[6] ?? 5), item: m[3] } as unknown as Prop, p = { wood: "#8a5a34", accent: "#b5402f", wall: "#e6d6b4", trim: "#7a4a2a", floor: "#b98a54", styles: m[2] ? { [m[1]]: m[2] } : {}, finish: 1, windowStyle: m[1] === "window" ? m[2] ?? "glazed" : "glazed", door: "door" } as unknown as RoomParams;
  return dressed(furnish(q, p), q);
}
const plain = (g: THREE.BufferGeometry) => { const c = g.clone(); for (const k of Object.keys(c.attributes)) if (k !== "position" && k !== "normal") c.deleteAttribute(k); return c; };
/** Puts a piece with its corner at a game cell. */
export function stand(s: Stand, x: number, y: number) {
  const wall = s.group.userData.wall as boolean, q = s.q;
  s.group.position.set(x + q.w / 2, 0, wall && q.d < 1 ? y + 0.04 : y + Math.max(q.d, wall ? 0 : 0.8) / 2);
  if (wall && q.d >= 1) s.group.position.z = y + 0.42;
}
