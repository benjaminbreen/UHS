import * as THREE from "three";
import { ball, block, clay, cone, join, part, ring, tube, turned } from "./clay";
import { plantMould } from "./flora";
import { foliage } from "./leaves";
import { fenceParts, mat as plantMat } from "./plants";
import { bleed, bodyColour, bounds, unline, lum, painted, paintTexture, palette, reliefTexture, seedOf, toy, type Pixels } from "./pixels";
import { mover } from "./movers";
import { plump, revolve, symmetry } from "./solids";

export type Model = { geo: THREE.BufferGeometry; mat: THREE.Material; /** Where a flame or bulb sits. */ light?: THREE.Vector3 }[];
const PX = 1 / 16;
let solid: THREE.Material | undefined, glow: THREE.MeshStandardMaterial | undefined;
const resin = () => (solid ??= clay({ vertex: true, gloss: true }));
/** Shared by every lamp glass; the hour sets how hard it shines. */
export const lampGlass = () => (glow ??= new THREE.MeshStandardMaterial({ color: "#ffd9a0", emissive: "#ffab4a", emissiveIntensity: 0.2, roughness: 0.4 }));
const made = new Map<string, Model>();
const one = (parts: THREE.BufferGeometry[]): Model => [{ geo: join(parts), mat: resin() }];
const TURNED = /jar|jug|pot(-|$)|barrel|taru|amphora|basket|bucket|tub|churn|vase|urn|olla|onggi|pithos|crock|drum|keg|cask|planter|hay|rick|straw|stone-lantern|mortar|cauldron|brazier|milestone|bollard|hive|oven|tannur|kiln|dung|midden|zir|bin(-|$)|cone|flask|vessel|column|obelisk|stupa|samovar|fountain|bell/;

/** A model for anything the game sets down, by its sprite. */
export function thing(sprite: string, art: Pixels | undefined): Model {
  let m = made.get(sprite);
  if (!m) made.set(sprite, (m = make(sprite, art)));
  return m;
}
function make(n: string, art: Pixels | undefined): Model {
  const seed = seedOf(n) % 997, box = art ? bounds(art) : { l: 0, r: 16, t: 0, b: 16 }, W = Math.max(0.2, (box.r - box.l) * PX), H = Math.max(0.2, (box.b - box.t) * PX);
  const tones = art ? palette(art, undefined, 30).filter((o) => lum(o.c) > 0.16).map((o) => toy(o.c, 1.2, 1.08)) : [], c = art ? toy(bodyColour(art), 1.2, 1.1) : new THREE.Color("#a5713e");
  const vivid = tones.slice().sort((a, b) => b.getHSL({ h: 0, s: 0, l: 0 }).s - a.getHSL({ h: 0, s: 0, l: 0 }).s)[0] ?? c, wood = new THREE.Color("#a56a38"), dark = new THREE.Color("#6d4326");
  const boat = /boat|raft|canoe|skiff|dhow-hull|punt/.test(n) && !/shed|gear|house/.test(n) && mover(`boat-${/raft/.test(n) ? "raft" : /bark|canoe/.test(n) ? "bark" : "clinker"}-0-back`, art);
  if (boat) return boat.model;
  const plant = !/study-prop|furniture|planter|lot-/.test(n) && plantMould(n, art, 0);
  if (plant) return [{ geo: join(plant.parts), mat: plantMat(plant.mat) }];
  if (/^gate|^fence|hurdle/.test(n)) return one(fenceParts().parts.concat(/gate/.test(n) ? [part(block(0.1, 0.1, 0.9, 0.3), "#b87d44", [0, 0.5, 0.05], [0.6, 0, Math.PI / 2])] : []));
  if (/framed-well|roofed-well|town-well|(^|-)well(-|$)/.test(n)) {
    const roofed = /framed|roof/.test(n), out = [part(turned([[0.5, 0], [0.62, 0.02], [0.6, 0.56], [0.64, 0.6], [0.62, 0.7], [0.46, 0.7], [0.44, 0.1], [0, 0.1]], 22), "#a8a39a", [0, 0, 0], [0, 0, 0], 1, 0.2, "#d2ccbf"), part(tube(1, 1, 18), "#2f7fae", [0, 0.42, 0], [0, 0, 0], [0.45, 0.02, 0.45], 1)];
    for (let i = 0; i < 11; i++) out.push(part(block(0.32, 0.2, 0.16, 0.4), i % 2 ? "#c9c2b4" : "#a69f93", [Math.cos(i * 0.571) * 0.55, 0.63 + (i % 2) * 0.012, Math.sin(i * 0.571) * 0.55], [0, -i * 0.571 + Math.PI / 2, 0], 1, 0.2));
    for (const s of [-1, 1]) out.push(part(block(0.12, 1.5, 0.12, 0.3), wood, [s * 0.58, 0.95, 0]));
    out.push(part(tube(1, 1, 10), dark, [0, 1.5, 0], [0, 0, Math.PI / 2], [0.06, 1.2, 0.06]), part(tube(1, 1, 6), "#d8c08a", [0.08, 1.2, 0], [0, 0, 0], [0.018, 0.56, 0.018]), part(tube(1, 0.8, 12), wood, [0.08, 0.88, 0], [0, 0, 0], [0.13, 0.2, 0.13]));
    if (roofed) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) out.push(part(block(1.7, 0.07, 0.3, 0.3), k % 2 ? "#b5563c" : "#c76a4a", [0, 1.66 + k * 0.1, s * (0.5 - k * 0.14)], [s * 0.62, 0, 0], 1, 0.3));
    return one(out);
  }
  if (/flower-tub|street-planter|planter|flowerbed|window-box/.test(n) && H < 2.6) {
    const r = Math.min(0.42, W * 0.3), clayPot = !/tub/.test(n), pot = clayPot ? new THREE.Color("#d8cdb8") : wood, y = 0.46, leaf = foliage(new THREE.Vector3(0, y + r * 0.62, 0), [r * 0.98, r * 0.74, r * 0.98], 0.2, new THREE.Color("#1d6b34"), new THREE.Color("#7cc850"), seed, 70), blooms = tones.filter((t) => { const h = t.getHSL({ h: 0, s: 0, l: 0 }); return h.s > 0.4 && (h.h < 0.16 || h.h > 0.7); });
    const out = [part(turned([[0, 0], [r * 0.72, 0], [r * 0.9, y * 0.55], [r, y], [r * 1.1, y + 0.03], [r * 1.1, y + 0.1], [r * 0.9, y + 0.1], [r * 0.86, y - 0.04], [0, y - 0.04]], 22), pot.clone().multiplyScalar(0.85), [0, 0, 0], [0, 0, 0], 1, 0.35, pot), ...leaf];
    if (!clayPot) for (const k of [0.12, 0.36]) out.push(part(ring(0.07, 22), "#4b4652", [0, k, 0], [Math.PI / 2, 0, 0], r * (0.8 + k * 0.42), 0.8));
    for (let i = 0; i < 13; i++) { const a = i * 2.4, k = Math.sqrt((i + 0.5) / 13), c3 = blooms[i % Math.max(1, blooms.length)] ?? ["#ff5a5f", "#ffd23d", "#ffffff"][i % 3]; out.push(part(ball(8, 6), c3, [Math.cos(a) * k * r * 0.86, y + r * (0.7 + 0.72 * Math.sqrt(1 - k * k * 0.8)), Math.sin(a) * k * r * 0.86], [0, 0, 0], [0.075, 0.05, 0.075], 0.4)); }
    return one(out);
  }
  if (/fountain/.test(n) && !/drink/.test(n)) {
    const r = Math.min(1.9, Math.max(0.7, W * 0.46)), pale = new THREE.Color("#ddd5c4"), out = [part(turned([[0, 0.06], [r * 0.86, 0.06], [r * 0.88, 0.44], [r, 0.46], [r * 1.04, 0.36], [r, 0], [r * 1.12, 0]].reverse() as [number, number][], 34), pale.clone().multiplyScalar(0.86), [0, 0, 0], [0, 0, 0], 1, 0.3, pale), part(tube(1, 1, 34), "#38b4dc", [0, 0.33, 0], [0, 0, 0], [r * 0.88, 0.02, r * 0.88], 1), part(turned([[0, 0], [0.26, 0], [0.16, 0.2], [0.13, 0.84], [r * 0.42, 1.02], [r * 0.45, 1.1], [r * 0.38, 1.06], [0, 0.98]], 24), pale, [0, 0.1, 0], [0, 0, 0], 1, 0.35), part(tube(1, 1, 24), "#58c8e8", [0, 1.15, 0], [0, 0, 0], [r * 0.38, 0.02, r * 0.38], 1), part(turned([[0, 0], [0.14, 0], [0.08, 0.3], [0.17, 0.42], [0.07, 0.56], [0, 0.62]], 16), pale.clone().multiplyScalar(1.08), [0, 1.14, 0], [0, 0, 0], 1, 0.4)];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; for (let k = 0; k < 5; k++) out.push(part(ball(6, 5), "#d8f4ff", [Math.cos(a) * r * (0.42 + k * 0.07), 1.12 - k * k * 0.05, Math.sin(a) * r * (0.42 + k * 0.07)], [0, 0, 0], [0.035, 0.07, 0.035], 1)); }
    return one(out);
  }
  if (/pitch|market-(counter|display)|stall|counter|booth/.test(n)) return one(stall(W, tones, vivid, seed, H > 1.7 || /pitch/.test(n)));
  if (/prop-stick|(^|-)branch(-|$)/.test(n)) {
    // A fallen branch: a crooked limb, two twigs and a leaf or two still on.
    const bark = new THREE.Color("#8a5d38"), pale = new THREE.Color("#b98552"), limb = (x: number, z: number, l: number, r: number, turn: number, up: number) => part(tube(0.72, 1, 9), bark, [x, r + 0.01 + Math.sin(up) * l * 0.5, z], [0, turn, Math.PI / 2 - up], [r, l, r], 0.15, pale);
    return one([limb(-0.24, 0, 0.56, 0.06, 0.12, 0), limb(0.24, -0.03, 0.52, 0.048, -0.22, 0.05), limb(0.14, 0.13, 0.32, 0.03, -0.95, 0.12), limb(-0.12, -0.12, 0.26, 0.026, 0.9, 0.16), part(ball(8, 6), "#6fae45", [0.27, 0.11, 0.24], [0.4, 0.6, 0.2], [0.09, 0.015, 0.05], 0.2), part(ball(8, 6), "#8cc255", [0.5, 0.1, 0.04], [0.2, -0.5, 0.3], [0.085, 0.015, 0.045], 0.2)]);
  }
  if (/crate|chest|box|coffer|bale|trunk/.test(n)) {
    const w = Math.min(1.1, W * 0.9), h = Math.min(0.9, H * 0.58), d = Math.min(0.8, w * 0.8), out = [part(block(w, h, d, 0.08), c.clone().multiplyScalar(0.86), [0, h / 2, 0], [0, 0, 0], 1, 0.2, c)];
    if (/bale/.test(n)) for (const x of [-0.25, 0.25]) out.push(part(block(0.06, h * 1.05, d * 1.06, 0.3), "#8a6a3a", [x * w, h / 2, 0]));
    else { for (const x of [-1, 1]) for (const z of [-1, 1]) out.push(part(block(0.09, h * 1.03, 0.09, 0.3), c.clone().multiplyScalar(0.7), [x * (w / 2 - 0.02), h / 2, z * (d / 2 - 0.02)])); for (const y of [0.06, h - 0.05]) out.push(part(block(w * 1.05, 0.09, d * 1.06, 0.25), c.clone().multiplyScalar(1.12), [0, y, 0])); }
    if (/chest|coffer|trunk/.test(n)) out.push(part(new THREE.CylinderGeometry(d / 2, d / 2, w, 14, 1, false, -Math.PI / 2, Math.PI), c.clone().multiplyScalar(1.05), [0, h, 0], [0, 0, Math.PI / 2], 1, 0.3), part(block(0.14, 0.16, 0.05, 0.3), "#f0c24a", [0, h - 0.02, d / 2 + 0.02], [0, 0, 0], 1, 0.95));
    return one(out);
  }
  if (/trough/.test(n)) { const w = Math.min(2, W * 0.85), h = 0.46; return one([part(block(w, h, 0.62, 0.16), c.clone().multiplyScalar(0.85), [0, h / 2, 0], [0, 0, 0], 1, 0.2, c.clone().multiplyScalar(1.15)), part(block(w - 0.24, 0.06, 0.38, 0.2), "#3fa7cf", [0, h + 0.005, 0], [0, 0, 0], 1, 1)]); }
  if (/bench|pew|settle/.test(n)) { const w = Math.min(2.2, Math.max(1, W * 0.85)); return one([part(block(w, 0.12, 0.42, 0.25), c, [0, 0.46, 0], [0, 0, 0], 1, 0.35, c.clone().multiplyScalar(1.12)), ...[-1, 1].map((s) => part(block(0.14, 0.42, 0.34, 0.2), c.clone().multiplyScalar(0.7), [s * (w / 2 - 0.2), 0.21, 0]))]); }
  if (/table|desk|bench|workbench|loom|rack|press|saw|quern|metate/.test(n) && W / H > 1.1) {
    const w = Math.min(2.6, W * 0.85), out = [part(block(w, 0.12, 0.74, 0.22), wood, [0, 0.72, 0], [0, 0, 0], 1, 0.35, "#d79d5c")];
    for (const x of [-1, 1]) for (const z of [-1, 1]) out.push(part(block(0.1, 0.7, 0.1, 0.3), dark, [x * (w / 2 - 0.12), 0.35, z * 0.28]));
    for (let i = 0; i < Math.round(w * 2); i++) out.push(part(block(0.22, 0.1 + (i % 3) * 0.05, 0.24, 0.3), tones[(i + 1) % Math.max(1, tones.length)] ?? vivid, [-w / 2 + 0.28 + i * 0.46, 0.84, (i % 2 ? 0.12 : -0.12)], [0, i * 0.5, 0], 1, 0.5));
    return one(out);
  }
  if (/cart|wagon|barrow|carriage|rickshaw/.test(n) && !/drop/.test(n)) return one(cart(Math.min(2.6, W * 0.62), wood, dark, vivid, /hand|barrow/.test(n)));
  if (/lantern-post|lamp|streetlight|gaslight|torch|candelab/.test(n) && H > 1.2) {
    const h = Math.min(3, H * 0.92), y = h - 0.3, frame = tones.find((t) => t.getHSL({ h: 0, s: 0, l: 0 }).l < 0.4) ?? dark;
    return [{ geo: join([part(tube(0.8, 1, 12), frame, [0, h / 2 - 0.2, 0], [0, 0, 0], [0.07, h - 0.4, 0.07], 0.5), part(turned([[0.26, 0], [0.24, 0.1], [0.12, 0.2], [0, 0.2]], 16), frame, [0, 0, 0], [0, 0, 0], 1, 0.4), part(cone(4), frame, [0, y + 0.36, 0], [0, Math.PI / 4, 0], [0.34, 0.24, 0.34], 0.4), part(block(0.36, 0.06, 0.36, 0.3), frame, [0, y - 0.2, 0]), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => part(block(0.045, 0.44, 0.045, 0.3), frame, [a * 0.15, y + 0.02, b * 0.15])))]), mat: resin(), light: new THREE.Vector3(0, y, 0) }, { geo: block(0.27, 0.36, 0.27, 0.25).clone().translate(0, y, 0), mat: lampGlass() }];
  }
  if (/fire|hearth|campfire|bonfire|stove|forge/.test(n) && H < 2.2) { const out = Array.from({ length: 8 }, (_, i) => part(ball(9, 7), i % 2 ? "#8d877e" : "#aaa399", [Math.cos(i * 0.785) * 0.42, 0.1, Math.sin(i * 0.785) * 0.42], [0, i, 0], [0.17, 0.13, 0.15], 0.15)); for (let i = 0; i < 4; i++) out.push(part(tube(0.9, 1, 9), "#6d4326", [Math.cos(i * 1.57) * 0.12, 0.17, Math.sin(i * 1.57) * 0.12], [0.9, i * 1.57, 0], [0.065, 0.62, 0.065], 0.1)); return [{ geo: join(out), mat: resin(), light: new THREE.Vector3(0, 0.4, 0) }, ...flame(0.2, 0.62)]; }
  if (/woodpile|log-pile|firewood|cordwood/.test(n)) return one(Array.from({ length: 12 }, (_, i) => { const row = i < 5 ? 0 : i < 9 ? 1 : 2, k = i - [0, 5, 9][row], x = (k - (5 - row - 1) / 2) * 0.27; return [part(tube(1, 1, 10), i % 2 ? "#96643a" : "#83552f", [x, 0.14 + row * 0.23, 0], [Math.PI / 2, 0, 0], [0.13, 0.9, 0.13], 0.1), part(tube(1, 1, 10), "#ecc78d", [x, 0.14 + row * 0.23, 0], [Math.PI / 2, 0, 0], [0.105, 0.92, 0.105], 0.2)]; }).flat());
  if (/sack|grain-sacks|rice-bale/.test(n)) return one([[-0.24, 0, 0], [0.24, 0, 0.04], [0.02, 0.34, -0.02]].slice(0, /sacks|bale/.test(n) ? 3 : 1).flatMap(([x, y, z], i) => [part(ball(16, 12), c.clone().multiplyScalar(0.92 + i * 0.07), [x, 0.22 + y, z], [0, i, (i - 1) * 0.14], [0.27, 0.27, 0.23], 0.1), part(cone(9), c.clone().multiplyScalar(1.1), [x, 0.5 + y, z], [Math.PI, 0, 0], [0.09, 0.14, 0.09], 0.1), part(ring(0.3, 12), "#b0843f", [x, 0.45 + y, z], [Math.PI / 2, 0, 0], 0.055, 0.2)]));
  if (/wheel(?!ie)/.test(n)) return one([part(ring(0.13, 22), wood, [0, 0.5, 0], [0, 0, 0], 0.45, 0.3), ...[0, 1, 2].map((i) => part(block(0.07, 0.86, 0.06, 0.3), dark, [0, 0.5, 0], [0, 0, (i * Math.PI) / 3]))]);
  if (!art) return one([part(block(0.5, 0.5, 0.5, 0.2), c, [0, 0.25, 0])]);
  const full = bleed(unline(art)), map = paintTexture(painted(full)), normal = reliefTexture(full, 0.9), up = (art.h - box.b) * PX * (/wallsign/.test(n) ? 1 : 0.2);
  if (TURNED.test(n) && symmetry(art) > 0.78) { const g = revolve(art, PX * 0.92, 24); if (g) return [{ geo: g.translate(0, up, 0), mat: clay({ map, normal, rough: /jar|amphora|onggi|glaze|vase|zir|urn/.test(n) ? 0.32 : 0.62 }) }]; }
  const thick = /wallsign|signpost|board|notice|banner|flag|screen|drying|net|rail|line|torii|square-focus|arch/.test(n) ? 0.2 : Math.min(0.9, Math.max(0.16, Math.min(W, H) * 0.55)), g = plump(art, PX * 0.92, thick, /wallsign|board|sign/.test(n) ? 1.6 : Math.max(2.5, Math.min(W, H) * 5));
  return g ? [{ geo: g.translate(0, up, 0), mat: clay({ map, normal, rough: 0.55 }) }] : one([part(ball(8, 6), c, [0, 0.1, 0], [0, 0, 0], 0.12)]);
}
export function flame(r: number, h: number): Model {
  const g = turned([[0, 0], [r * 0.8, h * 0.12], [r, h * 0.3], [r * 0.62, h * 0.62], [r * 0.2, h * 0.88], [0, h]], 12).translate(0, 0.14, 0), core = turned([[0, 0], [r * 0.45, h * 0.12], [r * 0.5, h * 0.25], [r * 0.2, h * 0.5], [0, h * 0.62]], 10).translate(0, 0.16, 0);
  return [{ geo: g, mat: fire("#ff6a1c", 3.2, 0.82) }, { geo: core, mat: fire("#ffe27a", 5, 1) }];
}
const fires = new Map<string, THREE.MeshBasicMaterial>();
function fire(c: string, k: number, opacity: number) {
  let m = fires.get(c);
  if (!m) { fires.set(c, (m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: opacity < 1, opacity, depthWrite: opacity === 1 }))); }
  return m;
}
function stall(W: number, tones: THREE.Color[], vivid: THREE.Color, seed: number, roofed: boolean) {
  const w = Math.min(2.4, Math.max(1.35, W * 0.95)), out = [part(block(w, 0.12, 0.8, 0.2), "#c48a4c", [0, 0.68, 0], [0, 0, 0], 1, 0.3, "#dba262"), part(block(w - 0.1, 0.56, 0.06, 0.2), vivid, [0, 0.38, 0.35], [0, 0, 0], 1, 0.15)];
  for (const x of [-1, 1]) for (const z of [-1, 1]) out.push(part(block(0.1, roofed ? (z > 0 ? 1.7 : 2) : 0.66, 0.1, 0.3), "#8a5930", [x * (w / 2 - 0.07), roofed ? (z > 0 ? 0.85 : 1) : 0.33, z * 0.34]));
  if (roofed) { const n = Math.round(w / 0.3), pale = new THREE.Color("#fff4dc"); for (let i = 0; i < n; i++) { const x = -w / 2 - 0.1 + ((i + 0.5) / n) * (w + 0.2), c = i % 2 ? pale : vivid, bw = (w + 0.2) / n; out.push(part(block(bw * 1.02, 0.06, 1.12, 0.2), c, [x, 1.93, 0.05], [0.3, 0, 0], 1, 0.12), part(ball(10, 6), c, [x, 1.74, 0.58], [0, 0, 0], [bw * 0.5, 0.12, 0.035], 0.12)); } }
  const goods = tones.length > 1 ? tones : [vivid];
  for (let i = 0, n = Math.round(w * 2.4); i < n; i++) {
    const x = -w / 2 + 0.24 + (i / Math.max(1, n - 1)) * (w - 0.48), c = goods[(i + seed) % goods.length];
    if ((i + seed) % 3) { out.push(part(turned([[0, 0], [0.13, 0], [0.18, 0.12], [0.16, 0.12], [0, 0.07]], 14), "#c89a55", [x, 0.74, 0.12], [0, 0, 0], 1, 0.15)); for (let k = 0; k < 6; k++) out.push(part(ball(8, 6), c, [x + Math.cos(k * 1.05) * 0.085 * (k ? 1 : 0), 0.86 + (k ? 0 : 0.05), 0.12 + Math.sin(k * 1.05) * 0.085 * (k ? 1 : 0)], [0, 0, 0], 0.066, 0.7)); }
    else out.push(part(turned([[0, 0], [0.08, 0], [0.12, 0.12], [0.06, 0.24], [0.08, 0.28], [0, 0.28]], 14), c, [x, 0.74, -0.12], [0, 0, 0], 1, 0.75));
  }
  return out;
}
function cart(l: number, wood: THREE.Color, dark: THREE.Color, load: THREE.Color, hand: boolean) {
  const r = hand ? 0.36 : 0.48, out = [part(block(l, 0.1, 0.86, 0.2), wood, [0, r + 0.12, 0]), part(block(l, 0.34, 0.07, 0.25), wood, [0, r + 0.32, 0.42], [0, 0, 0], 1, 0.25, "#cf9553"), part(block(l, 0.34, 0.07, 0.25), wood, [0, r + 0.32, -0.42], [0, 0, 0], 1, 0.25, "#cf9553"), part(block(0.07, 0.34, 0.86, 0.25), wood, [-l / 2, r + 0.32, 0])];
  for (const s of [-1, 1]) { const z = s * 0.54; out.push(part(ring(0.13, 24), dark, [-0.05, r, z], [0, 0, 0], r * 0.88, 0.3), part(tube(1, 1, 12), "#c98f52", [-0.05, r, z], [Math.PI / 2, 0, 0], [0.09, 0.14, 0.09])); for (let i = 0; i < 4; i++) out.push(part(block(0.055, r * 1.7, 0.05, 0.3), wood, [-0.05, r, z], [0, 0, (i * Math.PI) / 4])); out.push(part(tube(1, 1, 8), dark, [l / 2 + 0.5, r + 0.02, s * 0.3], [0, 0, Math.PI / 2 - 0.1], [0.04, 1.1, 0.04])); }
  for (let i = 0; i < 5; i++) out.push(part(ball(12, 9), i % 2 ? "#dcc08a" : load, [-l / 2 + 0.3 + (i % 3) * 0.42, r + 0.42 + (i > 2 ? 0.2 : 0), (i % 2 ? 0.16 : -0.16)], [0, i, 0], [0.25, 0.21, 0.22], 0.15));
  return out;
}
