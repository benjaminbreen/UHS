import * as THREE from "three";
import type { InteriorLayout } from "../../world/interior";
import { hasNoren, shopFixture, vatDye, wearAt, workResidue, wornTiles, type Prop, type RoomParams } from "../interiors/room";
import { block, clay, join, part, shared } from "./clay";
import { furnish, type Piece } from "./furnish";
import { dye, Maker } from "./maker";
import { plain as weave, sheet, STUFFS, WEAVES } from "./cloth";
import { floorSwatch, surfaces, walls, type Floor, type Swatch } from "./swatch";
import { hash, noise, toy } from "./pixels";
import { flame, lampGlass, type Model } from "./things";

/** Room cell (0, 0) is game cell (1, 1). */
const O = 1, WALL = 3.3, THICK = 0.3;
/** How much of a wall is left standing when the camera looks over it. */
const STUMP = 0.1;
/** People stand at this against a room, or its furniture looks like a doll's. */
export const INDOORS = 0.8;
type Parts = THREE.BufferGeometry[];
/** Sunlight standing in the air under a window. */
let beam: THREE.ShaderMaterial | undefined;
export const sunbeam = () => (beam ??= new THREE.ShaderMaterial({
  uniforms: { uTime: shared.uTime, strength: { value: 0 } },
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `attribute vec3 light; varying vec3 ray;
    uniform float uTime;
    void main() {
      ray = light;
      vec3 p = position;
      if (ray.z > 0.) {
        float t = uTime * 0.52 + ray.z;
        p += vec3(0.065 * sin(t), 0.105 * cos(t * 0.76), 0.052 * sin(t * 1.4));
        ray.z = 0.58 + 0.36 * cos(t * 2.3);
      }
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
    }`,
  fragmentShader: `varying vec3 ray; uniform float strength;
    void main() {
      float mist = (1. - smoothstep(0.42, 1., abs(ray.x))) * (1. - smoothstep(0., 1., ray.y));
      float mote = ray.z * (1. - smoothstep(0.2, 1., length(ray.xy)));
      float a = ray.z > 0. ? mote : mist * (0.092 + 0.034 * cos(ray.x * 22.));
      gl_FragColor = vec4(1., 0.83, 0.51, strength * a);
    }`,
}));
function shaft(half: number, seed: number) {
  const pos: number[] = [], light: number[] = [], index: number[] = [];
  const quad = () => {
    const i = pos.length / 3;
    index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  for (const h of [1.44, 1.92]) {
    quad();
    for (const [u, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      const d = t * (h * 2 - 0.1);
      pos.push(half * u * (1.04 + 0.35 * t) - d * 0.41, h * (1 - t) + 0.01, 0.12 + d);
      light.push(u, t, 0);
    }
  }
  for (let i = 0; i < 31; i++) {
    const d = hash(i, seed, 17) * 1.8 + 0.23, y = 1.12 + hash(i, seed, 20) * 0.83 - d * 0.48;
    const x = (hash(i, seed, 26) * 2 - 1) * half - d * 0.41, r = 0.006 + hash(i, seed, 37) * 0.014;
    quad();
    for (const [u, v] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
      pos.push(x + u * r, y + v * r, d - v * r * 0.66);
      light.push(u, v, 1 + i * 13.7);
    }
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3))
    .setAttribute("light", new THREE.Float32BufferAttribute(light, 3)).setIndex(index);
}
let pane: THREE.MeshStandardMaterial | undefined, clear: THREE.MeshStandardMaterial | undefined;
/** A case or a tank you look into. */
const clearGlass = () => (clear ??= new THREE.MeshStandardMaterial({ color: "#dff1f6", transparent: true, opacity: 0.2, roughness: 0.08, depthWrite: false }));
export const windowGlass = () => (pane ??= new THREE.MeshStandardMaterial({ color: "#dff1ff", emissive: "#cfe9ff", emissiveIntensity: 1.4, roughness: 0.25 }));

let resin: THREE.Material | undefined;
const mat = () => (resin ??= clay({ vertex: true, gloss: true, snow: false }));
export type Stand = { group: THREE.Group; q: Prop; opening?: number; light?: THREE.Vector3; lit?: boolean; fire?: THREE.Object3D; glow?: THREE.Object3D; /** The wall it stands against, if it is tall enough to go when that wall does. */ hugs?: number };
/** North, east, south, west. */
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
type Side = { wall: THREE.Group; cap: THREE.Group; trim: THREE.Group; up: number };
export type Room = { group: THREE.Group; stands: Stand[]; layout: InteriorLayout; sides: Side[]; now?: number };

type Skin = "plaster" | "wood" | "brick" | "ashlar" | "mud" | "reed" | "cloth" | "wool";
const skins = new Map<Skin, THREE.Material>();
/** A surface's own grain, near-white, over whatever colour the room gives it. */
function skin(k: Skin) {
  let m = skins.get(k);
  if (!m) {
    const s = surfaces(), of: Record<Skin, () => [Swatch, number, number, number?]> = { plaster: () => [s.plaster, 0.23, 0.27], wood: () => [s.wood, 0.46, 0.26], wool: () => [s.wool, 0.8, 0.7], brick: () => [walls.brick(), 0.62, 0.9], ashlar: () => [walls.ashlar(), 0.42, 0.9], mud: () => [walls.mud(), 0.32, 0.8], reed: () => [walls.reed(), 0.55, 0.9], cloth: () => [walls.cloth(), 0.4, 0.5] }, [d, scale, bump, boards] = of[k]();
    skins.set(k, (m = clay({ vertex: true, gloss: true, snow: false, woven: k === "wool", double: k === "wool", detail: { map: d.map, relief: d.relief, scale, bump, boards } })));
  }
  return m;
}
const FLOORING: [RegExp, Floor][] = [[/plank/, "boards"], [/parquet|herring/, "herring"], [/^mat$/, "tatami"], [/woven|paper/, "weave"], [/overlook/, "hexes"], [/carpet|broadloom/, "wool"], [/mosaic/, "mosaic"], [/terrazzo|signinum/, "terrazzo"], [/linoleum/, "lino"], [/brick/, "brick"], [/lime|snow/, "lime"], [/rush/, "rushes"], [/earth|sand/, "earth"], [/flag/, "flag"], [/checker/, "marble"], [/terracotta/, "terracotta"]];
/** How far each shines, 0 matt to 1 polished. */
const SHEEN: Partial<Record<Floor, number>> = { boards: 0.46, herring: 0.52, tile: 0.55, marble: 0.66, mosaic: 0.42, terrazzo: 0.58, lino: 0.5, flag: 0.31, terracotta: 0.34, brick: 0.24 };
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
function dressing(m: Maker, p: RoomParams, len: number, seed: number, hangings: number[]) {
  const base = settled(p.wall, 1, 0.24, 0.8), trim = settled(p.trim, 1.1, 0.16, 0.62), acc = settled(p.accent, 1.2, 0.2, 0.52), k = `${p.wallPattern} ${p.dado ?? ""}`, dark = trim.clone().multiplyScalar(0.72), pale = base.clone().lerp(dye("#fff8e8"), 0.45), each = (step: number, f: (x: number, w: number, i: number) => void) => { const n = Math.max(1, Math.round(len / step)); for (let i = 0; i < n; i++) f(-len / 2 + ((i + 0.5) * len) / n, len / n, i); };
  const oiled = trim.clone().lerp(dye("#f5c88b"), 0.09);
  m.box(len, 0.17, 0.085, dark, [0, 0.08, 0.03], { round: 0.12, gloss: 0.3, top: trim }).box(len, 0.045, 0.125, trim, [0, 0.18, 0.04], { round: 0.3, gloss: 0.45, top: oiled });
  m.box(len, 0.15, 0.12, dark, [0, WALL - 0.14, 0.03], { round: 0.18, gloss: 0.35, top: oiled });
  if (p.windowStyle === "shoji" || p.wallPattern === "shoji") {
    const shadow = dark.clone().multiplyScalar(0.46);
    m.box(len, 0.56, 0.025, shadow, [0, 0.46, 0.014], { round: 0 })
      .box(len, 0.085, 0.13, trim, [0, 0.73, 0.048], { round: 0.15, top: oiled })
      .box(len, 0.14, 0.16, dark, [0, 2.74, 0.05], { top: oiled })
      .box(len, 0.31, 0.032, shadow, [0, 2.96, 0.016], { round: 0 });
    each(0.26, (x, w, i) => m.box(w - 0.016, 0.48, 0.046, trim.clone().multiplyScalar(0.82 + 0.44 * m.r(i)), [x, 0.45, 0.025], { round: 0 }));
    each(0.16, (x) => m.box(0.04, 0.3, 0.07, oiled, [x, 2.96, 0.04], { round: 0 }));
    const bays = Math.max(1, Math.round(len / 2));
    for (let i = 0; i <= bays; i++) {
      const x = (i / bays - 0.5) * (len - 0.14);
      if (i && i < bays && hangings.some((u) => Math.abs(x - u) < 0.78)) continue;
      m.box(0.15, WALL - 0.1, 0.15, trim, [x, 1.58, 0.074], { round: 0.075, gloss: 0.38, top: oiled })
        .box(0.3, 0.15, 0.24, dark, [x, 2.59, 0.09], { round: 0.12, top: oiled })
        .box(0.46, 0.065, 0.285, trim, [x, 2.68, 0.1], { round: 0, top: oiled })
        .box(0.087, 0.08, 0.04, oiled, [x, 2.59, 0.212], { round: 0 });
    }
    return;
  }
  // Above the height of a door the wall is plainer, under a rail.
  if (!/log|hide|felt|canvas|shoji|bracket|timber|wattle/.test(k)) m.box(len, 0.045, 0.07, trim, [0, 2.62, 0.03], { round: 0.35, gloss: 0.4 }).box(len, WALL - 2.8, 0.008, base.clone().lerp(dye("#fff4dc"), 0.22), [0, 2.62 + (WALL - 2.72) / 2, 0.004], { round: 0.02, gloss: 0.06 });
  const rail = (y: number) => m.box(len, 0.06, 0.09, trim, [0, y, 0.03], { round: 0.35, gloss: 0.45 });
  if (/log/.test(k)) { for (let i = 0; i < 12; i++) m.drum(0.15, len, base.clone().multiplyScalar(0.92 + hash(seed, i, 3) * 0.18), [0, 0.16 + i * 0.27, -0.02], { rot: [0, 0, Math.PI / 2], gloss: 0.15 }); return; }
  if (/timber|wattle/.test(k)) {
    each(1.35, (x, w, i) => {
      m.box(0.15, WALL, 0.12, dark, [x - w / 2, WALL / 2, 0.04], { round: 0.12, top: trim });
      if (i % 3 !== 1) m.box(Math.hypot(w - 0.14, 1.04), 0.12, 0.09, trim, [x, 0.71, 0.025], { rot: [0, 0, (i % 2 ? -1 : 1) * Math.atan2(1.04, w - 0.14)], round: 0.16 });
      m.box(0.045, 0.045, 0.03, oiled, [x - w / 2, 1.28, 0.123]);
    });
    m.box(0.15, WALL, 0.12, dark, [len / 2, WALL / 2, 0.04], { round: 0.12, top: trim }).box(len, 0.14, 0.12, trim, [0, 1.28, 0.055], { round: 0.14, top: oiled });
  }
  if (/bracket/.test(k)) {
    each(1.05, (x, w) => {
      m.box(0.1, WALL, 0.09, dark, [x - w / 2, WALL / 2, 0.03], { round: 0.1, gloss: 0.5 });
      for (let i = 0; i < 3; i++) m.box(0.16 + i * 0.15, 0.08, 0.12 + i * 0.05, i % 2 ? acc : dark, [x - w / 2, 2.04 + i * 0.1, 0.06 + i * 0.02], { round: 0.2 });
    });
    m.box(len, 0.09, 0.1, dark, [0, 1.84, 0.04], { gloss: 0.5 });
  }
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
  // Cutaway walls are solid behind the windows. The key enters at the pane.
  const lay = (parts: Parts, m: THREE.Material, to: THREE.Object3D = group) => { if (!parts.length) return; const k = new THREE.Mesh(join(parts), m); k.castShadow = to === group; k.receiveShadow = true; to.add(k); };
  const worn = wornTiles(layout.params, layout.props, plan.mask), floors = new Map<Floor, Parts>();
  const finishes = plan.rooms.map((p) => {
    const k = FLOORING.find(([q]) => q.test(p.floorPattern))?.[1] ?? "tile";
    const c = k === "hexes" ? dye("#ffffff") : k === "tatami" ? settled(p.floor, 1, 0.5, 0.64, 0.4).lerp(dye("#d3c491"), 0.6) : settled(p.floor, 1, 0.2, /snow|lime|marble/.test(p.floorPattern) ? 0.8 : 0.66, k === "rushes" ? 0.32 : 0.4);
    const motif = k === "wool" && !/broadloom/.test(p.floorPattern) ? WEAVES.indexOf((["roundel", "floral", "diamond"] as const)[Math.abs(p.seed) % 3]) : 0;
    return { k, c, motif, dark: c.clone().multiplyScalar(0.86), wear: 0.08 + (p.wear ?? 0) * 0.3, seed: p.seed };
  });
  const stains = layout.props.flatMap((q) => {
    const mark = workResidue(plan.rooms[q.room ?? 0] ?? layout.params, q);
    return mark ? [{ ...mark, ink: dye(mark.ink), wet: q.kind === "vat" }] : [];
  });
  const tile = new THREE.PlaneGeometry(1, 1, 3, 3).rotateX(-Math.PI / 2).deleteAttribute("uv"), tint = new THREE.Color();
  for (let y = 0; y < plan.d; y++) for (let x = 0; x < plan.w; x++) {
    if (!at(x, y)) continue;
    const room = plan.cells[y * plan.w + x], { k, c, motif, dark, wear, seed } = finishes[room] ?? finishes[0], sheen = SHEEN[k];
    const nearby = stains.filter((s) => s.room === room && Math.abs(s.x - x - 0.5) < 1.4 && Math.abs(s.z - y - 0.5) < 1.1);
    const g = tile.clone(), n = g.attributes.position.count, col = new Float32Array(n * 3), gloss = new Float32Array(n);
    const weave = k === "wool" ? new Float32Array(n * 3) : undefined, ink = weave && new Float32Array(n * 3);
    const edges = SIDES.map(([dx, dy]) => !at(x + dx, y + dy)), corners = SIDES.map(([dx, dy]) => !at(x + dx + dy, y + dy - dx));
    for (let i = 0; i < n; i++) {
      const u = 0.5 + g.attributes.position.getX(i), v = 0.5 + g.attributes.position.getZ(i), X = x + u, Z = y + v;
      const d = Math.min(edges[0] ? v : 1, edges[1] ? 1 - u : 1, edges[2] ? 1 - v : 1, edges[3] ? u : 1,
        corners[0] ? Math.hypot(u, v) : 1, corners[1] ? Math.hypot(1 - u, v) : 1, corners[2] ? Math.hypot(1 - u, 1 - v) : 1, corners[3] ? Math.hypot(u, 1 - v) : 1);
      const path = wearAt(worn, plan.w, plan.d, X, Z) * wear, grain = noise(X * 1.4, Z * 1.4, seed) - 0.5;
      const light = (1 - 0.46 * (1 - d) ** 2) * (1 + grain * 0.09 + path * (1 + grain));
      tint.copy(c);
      let wet = 0;
      for (const s of nearby) {
        const dz = Z - s.z, r = 2.45 * (X - s.x + dz * 0.5) ** 2 + 4 * dz ** 2;
        if (r >= 1.45) continue;
        const t = (1 - r / 1.45) * (0.36 + noise(X * 13, Z * 13, seed) * 0.56);
        tint.lerp(s.ink, t);
        if (s.wet) wet = Math.max(wet, t * 0.77);
      }
      col[i * 3] = tint.r * light; col[i * 3 + 1] = tint.g * light * (1 + path * 0.15); col[i * 3 + 2] = tint.b * light * (1 + path * 0.35);
      gloss[i] = Math.min(0.78, wet + (sheen === undefined ? 0.06 : sheen + path * 0.75 + grain * 0.09));
      if (weave && ink) { weave.set([motif, X * 1.5, Z * 1.5], i * 3); dark.toArray(ink, i * 3); }
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("gloss", new THREE.BufferAttribute(gloss, 1));
    if (weave && ink) { g.setAttribute("weave", new THREE.BufferAttribute(weave, 3)); g.setAttribute("ink", new THREE.BufferAttribute(ink, 3)); }
    let b = floors.get(k); if (!b) floors.set(k, (b = [])); b.push(g.translate(x + O + 0.5, 0, y + O + 0.5));
  }
  for (const [k, parts] of floors) lay(parts, flooring(k));
  const fires = layout.props.filter(q => !q.hidden && !q.external && (
    /^(hearth|firepit|irori|range|stove|brazier|furnace)$/.test(q.kind) ||
    (q.kind === "fixture" && ["oven", "tannur", "tools"].includes(shopFixture(plan.rooms[q.room ?? 0]?.styles, q.item)))
  ));
  // Each side of the house is its own piece, so whichever stands before the camera can sink out of the way.
  const sides: Side[] = SIDES.map(() => ({ wall: new THREE.Group(), cap: new THREE.Group(), trim: new THREE.Group(), up: 1 })), raw = SIDES.map(() => ({ wall: new Map<Skin, Parts>(), cap: [] as Parts, timber: [] as Parts, trim: [] as Parts }));
  const hung = layout.props.filter(q => q.wall && !q.hidden && !q.d);
  const wall = (side: number, len: number, p: RoomParams, x: number, z: number) => {
    const base = settled(p.wall, 1, 0.24, /mud|stone|brick/.test(p.wallPattern) ? 0.62 : 0.8), turn = [0, -Math.PI / 2, Math.PI, Math.PI / 2][side], end = new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z), of = WALLS.find(([k]) => k.test(p.wallPattern))?.[1] ?? "plaster", bins = raw[side], shell = (k: Skin, g: THREE.BufferGeometry) => { let b = bins.wall.get(k); if (!b) bins.wall.set(k, (b = [])); b.push(g.applyMatrix4(end)); };
    // Only the face toward the room is dressed: cut through, a wall shows dark, and so does its back.
    const soot: number[] = [], [dx, dz] = SIDES[side];
    for (const q of fires) {
      const u = q.x + O + q.w / 2 - x, v = q.y + O + q.d / 2 - z, dist = -dx * u - dz * v;
      if (dist > 0 && dist < 1.7) soot.push(dx * v - dz * u);
    }
    const face = part(new THREE.BoxGeometry(len, WALL, THICK, Math.ceil(len * 2), 5), base, [0, WALL / 2 - 0.05, 0], [0, 0, 0], 1, 0.1), cut = dye(CUT);
    const { normal, position, color } = face.attributes;
    for (let i = 0; i < normal.count; i++) {
      if (normal.getZ(i) < 0.5) { color.setXYZ(i, cut.r, cut.g, cut.b); continue; }
      const u = position.getX(i), h = position.getY(i), d = Math.min(1, h, len / 2 - Math.abs(u));
      let shade = 0.93 + 0.14 * noise(u, h, p.seed) - 0.38 * (1 - d) ** 2 - 0.32 * Math.max(0, h - 2.18);
      for (const t of soot) shade *= 1 - (0.16 + 0.42 * (p.soot ?? 0)) * Math.max(0, 1 - Math.abs(u - t) / (0.55 + h * 0.32)) * Math.min(1, h * 0.55);
      color.setXYZ(i, base.r * shade, base.g * shade, base.b * shade);
    }
    shell(of === "mud" && p.windowStyle === "shoji" ? "plaster" : of, face);
    bins.cap.push(part(block(len + 0.02, 0.07, THICK + 0.03, 0.3), CUT, [0, 0, 0], [0, 0, 0], 1, 0.3, settled(p.trim, 1, 0.26, 0.42)).applyMatrix4(end));
    const hangings: number[] = [];
    for (const q of hung) {
      const u = q.x + O + q.w / 2 - x, v = q.y + O - z;
      if (Math.abs(dx * u + dz * v) < 0.4) hangings.push(dx * v - dz * u);
    }
    const m = new Maker(Math.round(x * 7 + z * 13));
    dressing(m, p, len, Math.round(x * 3 + z * 5), hangings);
    const trim = p.windowStyle === "shoji" || /shoji|timber|log|wainscot|panel/.test(p.wallPattern) ? bins.timber : bins.trim;
    for (const g of m.out) trim.push(g.translate(0, 0, THICK / 2).applyMatrix4(end));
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
  const way = new Maker(layout.params.seed);
  for (const dw of plan.doorways) {
    if (dw.secret || dw.stairs || !dw.cells.length) continue;
    const [x, z] = dw.cells[0], along = dw.cells.length / 2, p = plan.rooms[dw.to];
    const trim = settled(p.trim, 1, 0.25, 0.48);
    way.box(dw.side ? 0.2 : 2, 0.052, dw.side ? 2 : 0.2, trim, [x + O + (dw.side ? 0 : 1), -0.01, z + O + (dw.side ? 1 : along)], { round: 0.28, top: trim.clone().multiplyScalar(1.35), gloss: 0.54 });
    const shop = plan.rooms[dw.from];
    if (dw.side || !hasNoren(shop)) continue;
    const frame = new Maker(shop.seed), cloth = new Maker(shop.seed), cx = x + O + 1, cz = z + O + along;
    const yarn = dye(vatDye(shop, shop.seed)[3]), bone = dye("#ffe7b2"), oak = dye(shop.trim), end = oak.clone().lerp(bone, 0.16);
    frame.box(2.36, 0.19, 0.34, oak, [cx, 2.86, cz], { top: end })
      .box(2.14, 0.08, 0.27, end, [cx, 2.72, cz + 0.045])
      .rod([cx - 1.16, 2.59, cz + 0.18], [cx + 1.16, 2.59, cz + 0.18], 0.038, "#ba7830");
    for (const s of [-1, 1]) {
      const edge = cx + s;
      frame.box(0.16, 2.92, 0.27, oak, [edge, 1.46, cz], { top: end })
        .box(0.22, 0.22, 0.32, oak, [edge, 0.11, cz], { top: end })
        .box(0.21, 0.11, 0.39, oak, [edge, 2.59, cz + 0.036], { top: end })
        .ball(0.057, "#deac52", [cx + s * 1.16, 2.59, cz + 0.18], 0.65);
      const mid = cx + s * 0.468;
      for (const t of [-0.41, -0.13, 0.13, 0.41]) frame.box(0.085, 0.14, 0.055, yarn, [mid + t, 2.56, cz + 0.21], { round: 0 });
      cloth.cloth(0.86, 1.01 + s * 0.018, [mid, 2.51, cz + 0.18], yarn, { kind: "diamond", u: 1, v: 1, ink: bone }, bone);
    }
    raw[0].timber.push(...frame.out);
    weave(cloth.out, STUFFS.plain);
    lay(cloth.out, skin("wool"), sides[0].trim);
  }
  raw.forEach((b, i) => { const s = sides[i]; for (const [k, parts] of b.wall) lay(parts, skin(k), s.wall); lay(b.cap, skin("wood"), s.cap); lay(b.timber, skin("wood"), s.trim); lay(b.trim, skin("plaster"), s.trim); group.add(s.wall, s.cap, s.trim); });
  if (plan.entrance[0] >= 0 && plan.entrance[1] >= 0) {
    const ex = plan.entrance[0] + O, ez = plan.entrance[1] + O + 1, p = roomOf(...plan.entrance);
    const jamb = settled(p.trim, 1, 0.23, 0.52), end = jamb.clone().lerp(dye("#e0b880"), 0.21);
    const masonry = /flag|brick|tile|terracotta|mosaic|lime|marble/.test(p.floorPattern);
    const tread = masonry ? settled(p.floor, 0.72, 0.36, 0.62) : settled(p.wood, 1, 0.34, 0.55);
    way.box(2.14, 0.14, 0.8, jamb, [ex, -0.115, ez + 0.4]);
    for (let i = -1; i <= 1; i++) {
      const c = tread.clone().multiplyScalar(i ? 0.88 : 1.08);
      way.box(masonry ? 0.7 : 2.13, 0.085, masonry ? 0.78 : 0.254, c, [ex + (masonry ? i * 0.71 : 0), -0.035, ez + 0.4 + (masonry ? 0 : i * 0.26)], { round: 0.24, gloss: 0.45 });
    }
    for (const s of [-1, 1]) {
      const x = ex + s * 1.08;
      way.box(0.21, 0.54, 0.36, jamb, [x, 0.26, ez + 0.15], { round: 0.08, top: end })
        .box(0.3, 0.14, 0.45, jamb, [x, 0.06, ez + 0.15], { round: 0.13, top: tread })
        .box(0.26, 0.065, 0.41, jamb, [x, 0.55, ez + 0.15], { round: 0.2, top: end, gloss: 0.43 });
    }
    if (p.door === "door" || p.door === "curtain") {
      const yarn = settled(p.accent, 1, 0.3, 0.46), hem = yarn.clone().multiplyScalar(0.52), stripe = yarn.clone().lerp(dye("#e7cc93"), 0.62);
      const mat = sheet(28, 14, (u, v, out) => out.set(ex + (u - 0.5) * 1.48, 0.023 + 0.004 * Math.cos(u * 88), ez - 0.45 + (v - 0.5) * 0.7), (u, v) => {
        const i = Math.round(Math.min(u, 1 - u) * 28), j = Math.round(Math.min(v, 1 - v) * 14);
        return !i || !j ? hem : i === 2 || i === 4 || (j === 2 && i > 4 && i % 2) ? stripe : yarn;
      }, { gloss: 0.03 });
      weave([mat], STUFFS.wool);
      lay([mat], skin("wool"));
    }
  }
  lay(way.out, skin("wood"));
  const stands: Stand[] = [], size = new THREE.Box3();
  for (const q of layout.props) {
    const f = furnish(q, plan.rooms[q.room ?? 0] ?? layout.params), g = dressed(f, q), s: Stand = { group: g, q };
    s.glow = g.getObjectByName("glow"); s.fire = g.getObjectByName("fire"); s.light = f.light;
    g.userData.wall = f.wall;
    if (q.side) g.rotation.y = q.side === "w" ? Math.PI / 2 : -Math.PI / 2;
    // What hangs on a wall is hung for the height of it.
    if (HUNG.test(q.kind) && f.wall) g.scale.set(q.kind === "window" && q.w === 1 ? 0.96 : 1.12, 1.24, 1.12);
    if (q.kind === "tapestry" && q.w === 1) g.scale.x = 0.78;
    if (q.kind === "window") s.opening = f.panes[0].parameters.width * g.scale.x / 2;
    group.add(g);
    stands.push(s);
    stand(s, q);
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
  if (f.wool.length) {
    weave(f.wool, STUFFS.wool);
    add(f.wool, skin("wool"), "", !/rug|prayer/.test(q.kind));
  }
  if (q.kind === "window") add([shaft(f.panes[0].parameters.width / 2, q.seed)], sunbeam(), "beam", false);
  if (f.shutters.length) add(f.shutters, mat(), "shutters").visible = !q.on;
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
function stand(s: Stand, q: Prop) {
  const wall = s.group.userData.wall as boolean, x = q.x + O, y = q.y + O;
  s.group.position.set(x + q.w / 2, 0, wall && q.d < 1 ? y + 0.04 : y + Math.max(q.d, wall ? 0 : 0.8) / 2);
  if (wall && q.d >= 1) s.group.position.z = y + 0.42;
}

const unlit = new THREE.MeshStandardMaterial({ color: "#d6b796", roughness: 0.5 });
export function updateStand(r: Room, s: Stand, q: Prop, t: number) {
  const moved = q.x !== s.q.x || q.y !== s.q.y, plan = r.layout.plan;
  const gone = !moved && s.hugs !== undefined && r.sides[s.hugs].up < 0.5;
  const window = q.kind === "window", present = !q.hidden && !q.broken && !q.wrecked;
  s.group.visible = present && (!gone || window);
  s.lit = false;
  if (!present || (!s.group.visible && !s.light)) return;
  stand(s, q);
  s.group.rotation.x = q.tipped ? 1.4 : 0;
  s.group.rotation.z = (q.lean ?? 0) * 0.16;
  const room = moved ? plan.cells[q.y * plan.w + q.x] : q.room ?? 0;
  const on = window ? q.on || plan.rooms[room]?.windowStyle !== "shutter"
    : !q.snuffed && (q.on || (q.kind === "clutter" && q.item === "candles"));
  const lit = s.lit = (r.now === -1 || room === r.now) && on;
  // A cutaway hides the frame, but only the shutters can stop the light.
  if (window) for (const c of s.group.children) {
    c.visible = c.name === "beam" ? lit : !gone && (c.name === "pane" ? lit : c.name === "shutters" ? !on : true);
  }
  if (s.fire) { s.fire.visible = lit; s.fire.scale.set(1 + Math.sin(t * 11 + q.id) * 0.1, 1 + Math.sin(t * 14 + q.id) * 0.16, 1); }
  if (s.glow instanceof THREE.Mesh) s.glow.material = lit ? lampGlass() : unlit;
}
