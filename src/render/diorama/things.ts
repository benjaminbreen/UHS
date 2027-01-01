import * as THREE from "three";
import { ball, block, clay, dressed, join, part, tube, turned } from "./clay";
import { plantMould } from "./flora";
import { fenceParts, mat as plantMat } from "./plants";
import { bleed, bodyColour, bounds, unline, lum, painted, paintTexture, palette, reliefTexture, seedOf, toy, type Pixels } from "./pixels";
import { CIVIC, type Look } from "./civic";
import { plain } from "./cloth";
import { CRAFT } from "./craft";
import { Maker } from "./maker";
import { mover } from "./movers";
import props from "../../content/graphics/props.json" with { type: "json" };
import { plump, revolve, symmetry } from "./solids";

export type Model = { geo: THREE.BufferGeometry; mat: THREE.Material; /** Where a flame or bulb sits. */ light?: THREE.Vector3 }[];
const PX = 1 / 16;
let solid: THREE.Material | undefined, fabric: THREE.Material | undefined, glow: THREE.MeshStandardMaterial | undefined;
const resin = () => (solid ??= clay({ vertex: true, gloss: true })), stuffed = () => (fabric ??= clay({ vertex: true, gloss: true, woven: true, double: true }));
/** Shared by every lamp glass; the hour sets how hard it shines. */
export const lampGlass = () => (glow ??= new THREE.MeshStandardMaterial({ color: "#ffd9a0", emissive: "#ffab4a", emissiveIntensity: 0.2, roughness: 0.4 }));
export const thingMats = [resin, stuffed, lampGlass];
const made = new Map<string, Model>();
const one = (parts: THREE.BufferGeometry[]): Model => [{ geo: join(parts), mat: resin() }];
const TURNED = /jar|jug|pot(-|$)|barrel|taru|amphora|basket|bucket|tub|churn|vase|urn|olla|onggi|pithos|crock|drum|keg|cask|planter|hay|rick|straw|stone-lantern|mortar|cauldron|brazier|milestone|bollard|hive|oven|tannur|kiln|dung|midden|zir|bin(-|$)|cone|flask|vessel|column|obelisk|stupa|samovar|fountain|bell/;

const FAMILIES = new Map(props.families.map((f) => [f.id, (f as { variants?: string[] }).variants ?? []]));
/** What a sprite's name and art say it is. */
function look(n: string, tones: THREE.Color[], c: THREE.Color, hue: THREE.Color, W: number, H: number): Look {
  const m = /^study-propb?-(.+?)-(\d+)(?:-|$)/.exec(n), i = Number(m?.[2] ?? 0);
  return { n, i, v: FAMILIES.get(m?.[1] ?? "")?.[i] ?? "", tones, c, hue, W, H };
}
export function finish(m: Maker, borne = false): Model {
  const cloth = borne || m.out.some((g) => g.attributes.weave);
  if (cloth) plain(m.out);
  const out: Model = m.out.length ? [{ geo: join(m.out), mat: borne ? dressed() : cloth ? stuffed() : resin(), light: m.light }] : [];
  if (m.lit.length) out.push({ geo: join(m.lit), mat: lampGlass(), light: m.light });
  for (const [[x, y, z], s] of m.fires) for (const f of flame(0.2 * s, 0.62 * s)) out.push({ geo: f.geo.clone().translate(x, y - 0.14 * (1 - s) - 0.1, z), mat: f.mat });
  return out;
}
/** Anything with a model of its own. */
function made3d(n: string, o: Look): Model | undefined {
  const build = [...CIVIC, ...CRAFT].find(([k]) => k.test(n) || (o.v && /street-fixture/.test(n) && k.test(o.v)))?.[1];
  if (!build || (/exhibit|palace-|^room-|cave-|sewer-|mine-|tomb-|catacomb/.test(n))) return undefined;
  const m = new Maker(seedOf(n) % 997);
  build(m, o);
  if (/-fallen/.test(n)) for (const g of m.out) g.rotateZ(Math.PI / 2 - 0.1).translate(0.3, 0.26, 0);
  else if (/-lean-/.test(n)) for (const g of m.out) g.rotateZ(/left/.test(n) ? 0.16 : -0.16);
  return finish(m);
}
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
  const boat = /boat|raft|canoe|skiff|dhow-hull|punt/.test(n) && !/shed|gear|house/.test(n) && mover(`boat-${/raft/.test(n) ? "raft" : /bark|canoe/.test(n) ? "bark" : "clinker"}-0-back`);
  if (boat) return boat.model;
  const plant = !/study-prop|furniture|planter|lot-/.test(n) && plantMould(n, art, 0);
  if (plant) return [{ geo: join(plant.parts), mat: plantMat(plant.mat) }];
  if (/^gate|^fence/.test(n)) return one(fenceParts().parts.concat(/gate/.test(n) ? [part(block(0.1, 0.1, 0.9, 0.3), "#b87d44", [0, 0.5, 0.05], [0.6, 0, Math.PI / 2])] : []));
  const known = made3d(n, look(n, tones, c, vivid, W, H));
  if (known) return known;
  if (/framed-well|roofed-well|town-well|(^|-)well(-|$)/.test(n)) {
    const roofed = /framed|roof/.test(n), out = [part(turned([[0.5, 0], [0.62, 0.02], [0.6, 0.56], [0.64, 0.6], [0.62, 0.7], [0.46, 0.7], [0.44, 0.1], [0, 0.1]], 22), "#a8a39a", [0, 0, 0], [0, 0, 0], 1, 0.2, "#d2ccbf"), part(tube(1, 1, 18), "#2f7fae", [0, 0.42, 0], [0, 0, 0], [0.45, 0.02, 0.45], 1)];
    for (let i = 0; i < 11; i++) out.push(part(block(0.32, 0.2, 0.16, 0.4), i % 2 ? "#c9c2b4" : "#a69f93", [Math.cos(i * 0.571) * 0.55, 0.63 + (i % 2) * 0.012, Math.sin(i * 0.571) * 0.55], [0, -i * 0.571 + Math.PI / 2, 0], 1, 0.2));
    for (const s of [-1, 1]) out.push(part(block(0.12, 1.5, 0.12, 0.3), wood, [s * 0.58, 0.95, 0]));
    out.push(part(tube(1, 1, 10), dark, [0, 1.5, 0], [0, 0, Math.PI / 2], [0.06, 1.2, 0.06]), part(tube(1, 1, 6), "#d8c08a", [0.08, 1.2, 0], [0, 0, 0], [0.018, 0.56, 0.018]), part(tube(1, 0.8, 12), wood, [0.08, 0.88, 0], [0, 0, 0], [0.13, 0.2, 0.13]));
    if (roofed) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) out.push(part(block(1.7, 0.07, 0.3, 0.3), k % 2 ? "#b5563c" : "#c76a4a", [0, 1.66 + k * 0.1, s * (0.5 - k * 0.14)], [s * 0.62, 0, 0], 1, 0.3));
    return one(out);
  }
  if (/flower-tub|flowerbed|window-box/.test(n)) { const m = new Maker(seed), clay = !/Oak/.test(n); m.lathe([[0, 0], [0.26, 0], [0.34, 0.3], [0.38, 0.44], [0.32, 0.44]], clay ? "#c2703f" : wood, [0, 0, 0], 1, 0.3).bush([0, 0.56, 0], [0.36, 0.26, 0.36], "#1d6b34", "#7cc850", 90).flowers([0, 0.58, 0], 0.32, 13, ["#ff5a5f", "#ffd23d", "#ffffff"]); return finish(m); }
  if (/pitch|market-|stall|counter|booth/.test(n)) return one(stall(W, tones, vivid, seed, H > 1.7 || /pitch/.test(n)));
  if (/(^|-)branch(-|$)/.test(n)) { const m = new Maker(seed), bark = "#8a5d38"; m.rod([-0.5, 0.06, 0], [0.04, 0.06, 0.04], 0.06, bark).rod([0, 0.06, 0.04], [0.5, 0.07, -0.08], 0.05, bark, 0.2, 0.7).rod([0.05, 0.06, 0.03], [0.32, 0.1, 0.24], 0.03, bark).rod([-0.2, 0.06, 0.02], [-0.06, 0.1, -0.22], 0.026, bark).ball([0.09, 0.015, 0.05], "#6fae45", [0.34, 0.12, 0.26]).ball([0.085, 0.015, 0.045], "#8cc255", [0.5, 0.1, 0]); return finish(m); }
  if (/fire|hearth|campfire|bonfire|stove|forge/.test(n) && H < 2.2) { const m = new Maker(seed); m.kerb(0.42, 9, 0.17, 0.17, "#a59d90"); for (let i = 0; i < 4; i++) m.rod([Math.cos(i * 1.57) * 0.3, 0.05, Math.sin(i * 1.57) * 0.3], [0, 0.26, 0], 0.055, "#6d4326"); return finish(m.fire([0, 0.06, 0])); }
  if (!art) return one([part(block(0.5, 0.5, 0.5, 0.2), c, [0, 0.25, 0])]);
  const full = bleed(unline(art)), map = paintTexture(painted(full)), normal = reliefTexture(full, 0.9), up = (art.h - box.b) * PX * (/wallsign/.test(n) ? 1 : 0.2);
  if (TURNED.test(n) && symmetry(art) > 0.78) { const g = revolve(art, PX * 0.92, 24); if (g) return [{ geo: g.translate(0, up, 0), mat: clay({ map, normal, rough: /jar|amphora|onggi|glaze|vase|zir|urn/.test(n) ? 0.32 : 0.62 }) }]; }
  const thick = /wallsign|signpost|board|notice|banner|flag|screen|drying|net|rail|line|torii|square-focus|arch/.test(n) ? 0.2 : Math.min(0.9, Math.max(0.16, Math.min(W, H) * 0.55)), g = plump(art, PX * 0.92, thick, /wallsign|board|sign/.test(n) ? 1.6 : Math.max(2.5, Math.min(W, H) * 5));
  return g ? [{ geo: g.translate(0, up, 0), mat: clay({ map, normal, rough: 0.55 }) }] : one([part(ball(8, 6), c, [0, 0.1, 0], [0, 0, 0], 0.12)]);
}
export function flame(r: number, h: number): Model {
  const g = turned([[0, 0], [r * 0.8, h * 0.12], [r, h * 0.3], [r * 0.62, h * 0.62], [r * 0.2, h * 0.88], [0, h]], 12).translate(0, 0.14, 0), core = turned([[0, 0], [r * 0.45, h * 0.12], [r * 0.5, h * 0.25], [r * 0.2, h * 0.5], [0, h * 0.62]], 10).translate(0, 0.16, 0);
  return [{ geo: g, mat: fire("#ff7412", 1.7, 0.86) }, { geo: core, mat: fire("#ffcf3a", 2.6, 1) }];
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
