import * as THREE from "three";
import { ball, block, clay, dressed, join, part, shared, turned } from "./clay";
import { plantMould } from "./flora";
import { fenceParts, mat as plantMat } from "./plants";
import { bleed, bodyColour, bounds, unline, lum, painted, paintTexture, palette, reliefTexture, seedOf, toy, type Pixels } from "./pixels";
import { CIVIC, pump, type Look } from "./civic";
import { plain, sheet } from "./cloth";
import { CRAFT } from "./craft";
import { Maker, STUFF as S, dye, type P3 } from "./maker";
import { mover } from "./movers";
import props from "../../content/graphics/props.json" with { type: "json" };
import { plump, revolve, symmetry } from "./solids";

export type Model = { geo: THREE.BufferGeometry; mat: THREE.Material; /** Where a flame or bulb sits. */ light?: THREE.Vector3 }[];
/** Place a fresh instance of a model, sharing the geometry and materials. */
export function modelGroup(model: Model) {
  const group = new THREE.Group();
  for (const part of model) {
    const mesh = new THREE.Mesh(part.geo, part.mat);
    mesh.castShadow = !(part.mat instanceof THREE.MeshBasicMaterial);
    mesh.receiveShadow = true;
    group.add(mesh);
    if (part.light) group.userData.light = part.light;
  }
  return group;
}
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
function made3d(n: string, o: Look, seed: number): Model | undefined {
  const build = [...CIVIC, ...CRAFT].find(([k]) => k.test(n) || (o.v && /street-fixture/.test(n) && k.test(o.v)))?.[1];
  if (!build || (/exhibit|palace-|^room-|cave-|sewer-|mine-|tomb-|catacomb/.test(n))) return undefined;
  const m = new Maker(seed);
  build(m, o);
  const tilt = /-fallen/.test(n) ? Math.PI / 2 - 0.1 : /-lean-/.test(n) ? (/left/.test(n) ? 0.16 : -0.16) : 0;
  if (tilt) {
    // Keep handles and bands on the same axis as the body, whatever its profile.
    let foot = Infinity;
    for (const g of m.out) {
      g.rotateZ(tilt).computeBoundingBox();
      foot = Math.min(foot, g.boundingBox!.min.y);
    }
    for (const g of m.out) g.translate(tilt > 1 ? 0.3 : 0, -foot, 0);
  }
  return finish(m);
}
// Repeated wares keep their authored kind, with up to three shared moulds. Moving an
// object doesn't change its finish. Machinery and unique art keep one model.
const HANDMADE = /bench|grain-sacks|wallsign-(split|noren)|loom|pitch-|barrel|basket|amphora|jug|olla|onggi|jar|pottery|stall|flower-tub/;
export function thing(sprite: string, art: Pixels | undefined, instance?: string): Model {
  const variant = instance && HANDMADE.test(sprite) ? seedOf(instance) % 3 : 0;
  const key = variant ? `${sprite}:${variant}` : sprite;
  let m = made.get(key);
  if (!m) made.set(key, (m = make(sprite, art, (seedOf(sprite) + variant * 367) % 997)));
  return m;
}
function make(n: string, art: Pixels | undefined, seed: number): Model {
  const box = art ? bounds(art) : { l: 0, r: 16, t: 0, b: 16 }, W = Math.max(0.2, (box.r - box.l) * PX), H = Math.max(0.2, (box.b - box.t) * PX);
  const tones = art ? palette(art, undefined, 30).filter((o) => lum(o.c) > 0.16).map((o) => toy(o.c, 1.2, 1.08)) : [], c = art ? toy(bodyColour(art), 1.2, 1.1) : new THREE.Color("#a5713e");
  const vivid = tones.slice().sort((a, b) => b.getHSL({ h: 0, s: 0, l: 0 }).s - a.getHSL({ h: 0, s: 0, l: 0 }).s)[0] ?? c, wood = new THREE.Color("#a56a38");
  const boat = /boat|raft|canoe|skiff|dhow-hull|punt/.test(n) && !/shed|gear|house/.test(n) && mover(`boat-${/raft/.test(n) ? "raft" : /bark|canoe/.test(n) ? "bark" : "clinker"}-0-back`);
  if (boat) return boat.model;
  if (n.startsWith("nature-well-")) return finish(well(new Maker(seed), look(n, tones, c, vivid, W, H)));
  const plant = !/study-prop|furniture|planter|lot-/.test(n) && plantMould(n, art, 0);
  if (plant) return [{ geo: join(plant.parts), mat: plantMat(plant.mat) }];
  if (/^gate|^fence/.test(n)) return one(fenceParts().parts.concat(/gate/.test(n) ? [part(block(0.1, 0.1, 0.9, 0.3), "#b87d44", [0, 0.5, 0.05], [0.6, 0, Math.PI / 2])] : []));
  const o = look(n, tones, c, vivid, W, H), known = made3d(n, o, seed);
  if (known) return known;
  if (/framed-well|roofed-well|town-well|(^|-)well(-|$)/.test(n)) return finish(well(new Maker(seed), o));
  if (/flower-tub|flowerbed|window-box/.test(n)) { const m = new Maker(seed), clay = !/Oak/.test(n); m.lathe([[0, 0], [0.26, 0], [0.34, 0.3], [0.38, 0.44], [0.32, 0.44]], clay ? "#c2703f" : wood, [0, 0, 0], 1, 0.3).bush([0, 0.56, 0], [0.36, 0.26, 0.36], "#1d6b34", "#7cc850", 90).flowers([0, 0.58, 0], 0.32, 13, ["#ff5a5f", "#ffd23d", "#ffffff"]); return finish(m); }
  if (/pitch|market-|stall|counter|booth/.test(n)) return finish(stall(new Maker(seed), o));
  if (/(^|-)branch(-|$)/.test(n)) { const m = new Maker(seed), bark = "#8a5d38"; m.rod([-0.5, 0.06, 0], [0.04, 0.06, 0.04], 0.06, bark).rod([0, 0.06, 0.04], [0.5, 0.07, -0.08], 0.05, bark, 0.2, 0.7).rod([0.05, 0.06, 0.03], [0.32, 0.1, 0.24], 0.03, bark).rod([-0.2, 0.06, 0.02], [-0.06, 0.1, -0.22], 0.026, bark).ball([0.09, 0.015, 0.05], "#6fae45", [0.34, 0.12, 0.26]).ball([0.085, 0.015, 0.045], "#8cc255", [0.5, 0.1, 0]); return finish(m); }
  if (/fire|hearth|campfire|bonfire|stove|forge/.test(n) && H < 2.2) { const m = new Maker(seed); m.kerb(0.42, 9, 0.17, 0.17, "#a59d90"); for (let i = 0; i < 4; i++) m.rod([Math.cos(i * 1.57) * 0.3, 0.05, Math.sin(i * 1.57) * 0.3], [0, 0.26, 0], 0.055, "#6d4326"); return finish(m.fire([0, 0.06, 0])); }
  if (!art) return one([part(block(0.5, 0.5, 0.5, 0.2), c, [0, 0.25, 0])]);
  const full = bleed(unline(art)), map = paintTexture(painted(full)), normal = reliefTexture(full, 0.9), up = (art.h - box.b) * PX * (/wallsign/.test(n) ? 1 : 0.2);
  if (TURNED.test(n) && symmetry(art) > 0.78) { const g = revolve(art, PX * 0.92, 24); if (g) return [{ geo: g.translate(0, up, 0), mat: clay({ map, normal, rough: /jar|amphora|onggi|glaze|vase|zir|urn/.test(n) ? 0.32 : 0.62 }) }]; }
  const thick = /wallsign|signpost|board|notice|banner|flag|screen|drying|net|rail|line|torii|square-focus|arch/.test(n) ? 0.2 : Math.min(0.9, Math.max(0.16, Math.min(W, H) * 0.55)), g = plump(art, PX * 0.92, thick, /wallsign|board|sign/.test(n) ? 1.6 : Math.max(2.5, Math.min(W, H) * 5));
  return g ? [{ geo: g.translate(0, up, 0), mat: clay({ map, normal, rough: 0.55 }) }] : one([part(ball(8, 6), c, [0, 0.1, 0], [0, 0, 0], 0.12)]);
}
/** Three curling tongues and sparks share one draw. Lift is local to each fire, including hearths with several fires. */
let ember: THREE.MeshBasicMaterial | undefined;
export function flame(r: number, h: number): Model {
  if (!ember) {
    ember = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
    ember.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shared.uTime;
      shader.vertexShader = "uniform float uTime; attribute vec3 lift;\n" + shader.vertexShader.replace("#include <begin_vertex>", [
        "#include <begin_vertex>",
        "float t = uTime + modelMatrix[3].x * .19 + modelMatrix[3].z * .23;",
        "float p = lift.y + 7. * t - lift.x * 5.;",
        "float rise = lift.z * lift.x;",
        "transformed.xz += vec2(sin(p), cos(p * .76)) * rise * .14;",
        "transformed.y += rise * .12 * sin(p * 1.4);",
        "if (lift.x < 0.) {",
        "  float f = fract(t * 1.17 + lift.y);",
        "  transformed.y += f * lift.z;",
        "  vColor.a *= 1. - smoothstep(.56, 1., f);",
        "}",
      ].join("\n"));
    };
  }
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const spark = i > 2, height = i === 0 ? 1 : i === 1 ? 0.56 : 0.73, sign = i % 2 ? -1 : 1;
    const g = spark ? ball(6, 5).clone().scale(r * 0.068, r * 0.11, r * 0.068).translate(r * Math.cos(i * 2.4), 0.14 + h * 0.38, r * Math.sin(i * 2.4))
      : turned([[0, 0], [0.84, 0.08], [1, 0.24], [0.82, 0.43], [0.49, 0.63], [0.26, 0.82], [0, 1]], 10);
    const p = g.attributes.position, col = new THREE.BufferAttribute(new Float32Array(p.count * 4), 4), lift = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
    for (let j = 0; j < p.count; j++) {
      const q = spark ? 0.23 : p.getY(j), size = r * (i ? 0.49 : 0.68);
      if (!spark) p.setXYZ(j, p.getX(j) * size + r * sign * ((i ? 0.6 : 0) + Math.sin(q * 5) * 0.24), 0.14 + q * height * h, p.getZ(j) * size + r * (i ? 0.21 : -0.13));
      col.setXYZW(j, 2.8, 1.52 * (1 - q) ** 2.4 + 0.04, 0.18 * (1 - q) ** 4, spark ? 1 : 0.96 - 0.72 * q ** 3);
      lift.setXYZ(j, spark ? -0.65 : q * q, i * 2.37, spark ? h : height * h);
    }
    parts.push(g.setAttribute("color", col).setAttribute("lift", lift));
  }
  return [{ geo: join(parts), mat: ember }];
}
function well(m: Maker, o: Look) {
  const { n, v } = o, kind = /^nature-well-(\w+)/.exec(n)?.[1];
  const sand = /sandstone/i.test(v) || kind === "arid", brick = kind === "indus" || kind === "westasia";
  const stone = brick ? "#b4704f" : sand ? "#d09a62" : /limestone|plaster/i.test(v) || kind === "roman" ? "#d9cdb2" : "#999894";
  const water = "#396c73";
  if (/tsukubai|spring basin/i.test(v)) {
    const basin = /tsukubai/i.test(v), r = basin ? 0.43 : 0.56;
    m.lathe([[0, 0], [0.32, 0], [r, 0.17], [r * 0.93, 0.38], [r * 0.77, 0.42], [r * 0.61, 0.4], [r * 0.52, 0.12], [0, 0.12]],
      "#767875", [0, 0, 0], 1, 0.12, "#c5beaa", 11).drum(r * 0.61, 0.015, water, [0, 0.342, 0], { gloss: 1 });
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9, h = 0.055 + m.r(i) * 0.07;
      m.ball([0.19, h, 0.11], i % 2 ? "#786c5d" : "#a7a499", [Math.sin(a) * (r + 0.1), h, Math.cos(a) * (r + 0.1)], 0.12, [0, a, 0]);
    }
    if (basin) {
      const bamboo = "#b3a052";
      m.rod([0, 0, -0.48], [0, 0.82, -0.48], 0.058, bamboo)
        .rod([0, 0.75, -0.57], [0, 0.69, -0.065], 0.052, bamboo)
        .rod([0, 0.691, -0.067], [0, 0.69, -0.061], 0.039, S.dark)
        .rod([0, 0.69, -0.075], [0, 0.35, -0.075], 0.01, "#aae1ee", 1)
        .ring(0.057, 0.18, S.dark, [0, 0.618, -0.48]);
    }
    return m;
  }
  // The dated wellheads in props/wells.ts use the same lifting gear as the pixel art.
  if (kind === "pump") { pump(m, "#314a42"); return m; }
  if (kind === "timber" || kind === "japan") {
    for (const d of [-1, 1]) for (let i = 0; i < 4; i++) {
      const c = i % 2 ? S.oak : "#99603a", y = 0.075 + i * 0.15;
      m.box(1.25, 0.15, 0.13, c, [0, y, d * 0.52]).box(0.13, 0.15, 1.26, c, [d * 0.52, y, 0]);
    }
    m.drum(0.49, 0.018, water, [0, 0.29, 0], { gloss: 1, sides: 8 });
    if (kind === "timber") return m;
  }
  if (kind === "venice") {
    m.drum(0.74, 0.12, "#dec8a8", [0, 0, 0], { sides: 8 })
      .lathe([[0.38, 0.11], [0.46, 0.16], [0.6, 0.71], [0.64, 0.73], [0.64, 0.78], [0.5, 0.78], [0.35, 0.15]], "#637e66", [0, 0, 0], 1, 0.68, "#d2b674")
      .drum(0.36, 0.02, water, [0, 0.15, 0]);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      m.box(0.135, 0.135, 0.047, "#b4a065", [0.533 * Math.sin(a), 0.46, 0.533 * Math.cos(a)], { rot: [0, a, 0.785], gloss: 0.7 });
    }
    return m;
  }
  if (kind === "maya") return m.lathe([[0.84, 0], [0.5, 0.085], [0.35, 0.15], [0.31, 0.23], [0.23, 0.23], [0.23, 0]], "#e1c99c")
    .drum(0.235, 0.018, water, [0, 0, 0]).drum(0.31, 0.055, "#a98462", [0.54, 0.083, 0], { sides: 10 });
  const framed = /framed|roof/.test(n) || kind === "han", plain = /plaster/i.test(v) || kind === "roman";
  const h = kind === "japan" ? 0.6 : sand || kind === "rahat" ? 0.54 : 0.72;
  if (kind !== "japan") {
    m.lathe([[0.59, 0], [0.59, h - 0.07], [0.45, h - 0.07], [0.44, 0.04], [0, 0.04]], dye(stone).multiplyScalar(plain ? 1 : 0.55))
      .drum(0.45, 0.02, water, [0, h - 0.34, 0], { gloss: 1 });
    const n = brick ? 16 : 11, rows = brick ? 4 : 3;
    if (!plain) for (let row = 0; row < rows; row++) {
      const start = m.out.length;
      m.kerb(0.54, n, 0.18, (h - 0.16) / rows, stone, [0, row * (h - 0.16) / rows, 0]);
      if (row % 2) for (let j = start; j < m.out.length; j++) m.out[j].rotateY(Math.PI / n);
    }
    m.kerb(0.54, brick ? n : plain ? 8 : 12, 0.23, 0.16, dye(stone).multiplyScalar(1.17), [0, h - 0.16, 0]);
  }
  if (kind === "roman" || kind === "indus") return m;
  if (kind === "arid") return m.ring(0.19, 0.13, S.rope, [0.61, 0.03, 0.58])
    .ring(0.154, 0.15, S.rope, [0.61, 0.04, 0.58]).jar(0.18, S.clay, [-0.51, 0, 0.51], "jug");
  if (kind === "rahat") {
    for (const d of [-1, 1]) m.rod([0.51 * d, h, 0], [0.51 * d, 1.07, 0], 0.055, S.dark);
    m.rod([-0.61, 1.01, 0], [0.61, 1.01, 0], 0.046, S.oak).wheel(0.49, [0, 1.01, 0], 8, S.oak, Math.PI / 2);
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * i / 5;
      m.drum(0.082, 0.18, S.clay, [0, 1.01 + Math.cos(a) * 0.49, Math.sin(a) * 0.49], { rot: [a + 1.57, 0, 0], taper: 0.7, sides: 9 });
    }
    return m;
  }
  if (/cistern/i.test(v)) return m.jar(0.17, S.clay, [0.55, 0, 0.49], "jug");
  for (const side of [-1, 1]) {
    const x = side * 0.56;
    m.box(brick ? 0.19 : 0.124, 1.72 - h, brick ? 0.2 : 0.13, brick ? stone : S.oak, [x, (1.72 + h) / 2, 0])
      .box(0.143, 0.09, 0.15, S.dark, [x, h + 0.06, 0]);
    if (framed) for (const z of [-1, 1]) m.rod([x, 1.55, 0], [x, 1.79, 0.39 * z], 0.034, S.dark);
  }
  if (kind === "japan" || kind === "westasia") {
    m.box(1.53, 0.14, 0.16, S.dark, [0, 1.75, 0]).wheel(0.13, [0, 1.59, 0], 5);
    for (const x of [-0.13, 0.13]) m.rod([x, 1.61, 0], [x, x > 0 ? 1.07 : 0.36, 0], 0.014, S.rope);
    return m.barrel(0.146, 0.26, S.oak, [0.13, 0.82, 0], S.rope, kind === "japan", true);
  }
  m.rod([-0.7, 1.48, 0], [0.73, 1.48, 0], 0.076, S.dark)
    .rod([0.7, 1.48, 0], [0.7, 1.29, 0.1], 0.03, S.iron)
    .rod([0.7, 1.29, 0.1], [0.89, 1.29, 0.1], 0.036, S.pale);
  for (let i = -3; i <= 3; i++) m.ring(0.086, 0.17, S.rope, [0.03 * i, 1.48, 0], [0, Math.PI / 2, 0], 0.08);
  m.rod([0.09, 1.47, 0.083], [0.09, 1.06, 0.083], 0.016, S.rope)
    .barrel(0.15, 0.25, S.oak, [0.09, 0.7, 0.083], S.iron, false, true);
  for (const d of [-1, 1]) m.rod([0.09, 1.06, 0.083], [0.09 + d * 0.12, 0.918, 0.083], 0.014, S.iron);
  if (framed) m.gable(1.73, 1.29, 1.68, 0.39, kind === "han" ? "#526473" : sand ? S.ochre : plain ? S.pale : "#a55838", { straw: plain });
  return m;
}

/** Match the mats, trestles and shades in scripts/art/props_b/pitches.py. */
function stall(m: Maker, o: Look) {
  const kit = /-pitch-([a-z]+)-/.exec(o.n)?.[1], form = kit ? o.i % 3 : 1, trade = o.v.split(" · ")[0];
  const w = kit ? [1.55, 2.05, 2.4][form] : Math.min(2.4, Math.max(1.35, o.W * 0.95));
  const mat = kit === "tianguis" || (kit === "andean" && form < 2) || (form === 0 && /souk|bazaar|westafrica/.test(kit ?? ""));
  const colors = kit === "andean" ? ["#b53340", "#a02830", "#264868"] : kit === "tianguis" ? ["#d7a250", "#e0b963", "#c7924e"]
    : kit === "eastasia" ? ["#294873", "#a8392c", "#205d55"] : kit === "roman" ? ["#ae4631", "#bd7930", "#743045"]
    : kit === "westafrica" ? ["#204983", "#b08039", "#8e3932"] : kit === "souk" || kit === "bazaar" ? ["#983532", "#16564f", "#b2762d"] : undefined;
  const cloth = colors ? colors[Math.floor(m.r(67) * colors.length)] : o.hue;
  const trim = "#f4cb70", y = mat ? 0.045 : kit === "souk" || kit === "bazaar" && form === 1 ? 0.36 : form === 0 ? 0.55 : 0.75;
  if (mat) {
    m.box(w, y - 0.004, 0.96, cloth, [0, (y - 0.004) / 2, 0], { gloss: 0.06 });
    const kind = kit === "tianguis" ? "chevron" : kit === "andean" ? "step" : "diamond";
    m.out.push(sheet(4, 2, (u, v, p) => p.set((u - 0.5) * w, y, (v - 0.5) * 0.96), dye(cloth),
      { gloss: 0.05, weave: { kind, u: Math.round(w * (kit === "tianguis" ? 9 : 4)), v: kit === "tianguis" ? 12 : 4, ink: dye(cloth).multiplyScalar(0.65) } }));
    for (const side of [-1, 1]) for (let j = 0; j < 10; j++) {
      const z = (j - 4.5) * 0.092;
      m.rod([side * w / 2, 0.024, z], [side * (w / 2 + 0.04 + m.r(j) * 0.046), 0.014, z + 0.018], 0.012, j % 3 ? S.pale : S.cloth, 0.05);
    }
    for (const side of [-1, 1]) for (const dz of [0.36, 0.43]) m.box(w, 0.008, 0.044, dz > 0.4 ? "#783539" : S.cloth, [0, y + 0.003, side * dz]);
  } else {
    if (kit === "roman" && form === 2) m.box(w - 0.1, y - 0.06, 0.74, "#dbbd92", [0, (y - 0.06) / 2, 0]);
    else m.legs(w, y, 0.76, S.dark);
    m.boards(w, 0.86, 4, S.pale, y - 0.04, { along: true, thick: 0.08 });
    if (form) m.cloth(w - 0.14, y * 0.72, [0, y, 0.44], cloth, { kind: kit === "eastasia" ? "roundel" : "step", u: 6, v: 2, ink: dye(cloth).multiplyScalar(0.66) }, trim);
  }
  const parasol = kit === "eastasia" && form === 0 || kit === "westafrica" && form === 1;
  if (parasol) m.parasol(0.87, 1.67, cloth, S.cloth, [-w * 0.18, -0.35]);
  else if (kit ? form : o.H > 1.7) {
    const booth = form === 2 && (kit === "eastasia" || kit === "medieval"), palm = (kit === "tianguis" || kit === "westafrica") && form === 2;
    const h = mat ? 1.59 : 1.84, fall = booth || palm ? 0 : 0.2;
    for (const d of [-1, 1]) {
      const top = h - (d === 1 ? fall : 0), z = d * 0.33 - 0.1;
      for (const x of [-1, 1]) m.rod([x * (w / 2 - 0.08), y, z], [x * (w / 2 - 0.08), top, z], 0.043, S.dark);
      m.rod([-w / 2, top - 0.03, z], [w / 2, top - 0.03, z], 0.035, S.oak);
    }
    if (booth || palm) m.gable(w + 0.18, 1.02, h - 0.08, palm ? 0.22 : 0.32, palm ? "#b0994f" : kit === "eastasia" ? "#596175" : S.oak, { straw: palm, at: [0, -0.1] });
    else m.awning(w + 0.18, 0.84, h, h - fall, kit === "tianguis" ? S.cloth : cloth, S.cloth, -0.1);
  }
  const count = Math.max(2, Math.floor(w / 0.53));
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 0.53, z = 0.1 + m.r(i) * 0.09, at: P3 = [x, y, z];
    if (/cloth|rugs|silk|mantas|leather/.test(trade)) {
      const colors = trade === "leather" ? [S.dark, S.pale, "#823e2a"] : ["#be3945", "#235590", "#e6ad38", "#397e6e"];
      const layers = 2 + Math.floor(m.r(i + 14) * 3);
      for (let j = 0; j < layers; j++) {
        const dy = y + j * 0.092, angle = (m.r(j + i) - 0.5) * 0.19, tint = colors[(j + i) % colors.length];
        m.box(0.44, 0.093, 0.43, tint, [x, dy + 0.045, z], { round: 0.4, rot: [0, angle, 0], gloss: trade === "silk" ? 0.58 : 0.13 });
        if (trade === "leather") continue;
        if (j === layers - 1) {
          const kind = trade === "silk" ? "cloud" : trade === "rugs" ? "diamond" : trade === "mantas" ? "step" : "bars";
          m.out.push(sheet(2, 2, (u, v, p) => p.set((u - 0.5) * 0.36, 0.094, (v - 0.5) * 0.35), dye(tint),
            { weave: { kind, u: 3, v: 3, ink: dye(trim) }, gloss: trade === "silk" ? 0.58 : 0.1 }).rotateY(angle).translate(x, dy, z));
        }
        m.box(0.34, 0.016, 0.009, trim, [x + Math.sin(angle) * 0.215, dy + 0.05, z + Math.cos(angle) * 0.215], { rot: [0, angle, 0] });
      }
    } else if (trade === "obsidian") {
      for (let k = 0; k < 5; k++) {
        const dx = x + (k - 2) * 0.087, length = 0.33 + 0.11 * m.r(k + i * 7);
        m.drum(0.047, length, k % 2 ? "#272336" : "#163837", [dx, y + 0.04, z], { sides: 4, taper: 0.46, rot: [Math.PI / 2, 0, 0], gloss: 0.93 });
      }
    } else if (trade === "feathers") {
      const plumes = ["#097965", "#32a783", "#2e578a", "#c64429", "#f2bc46"];
      for (let k = -2; k <= 2; k++) {
        const tilt = -k * 0.29, tip = plumes[(k + 2 + i) % 5];
        m.out.push(part(ball(8, 6), tip, [x - Math.sin(tilt) * 0.29, y + Math.cos(tilt) * 0.29, z], [0, 0, tilt], [0.056, 0.22, 0.022], 0.65));
        m.rod([x, y, z + 0.015], [x - Math.sin(tilt) * 0.38, y + Math.cos(tilt) * 0.38, z + 0.024], 0.009, S.pale);
      }
      m.drum(0.074, 0.09, S.rope, at);
    } else if (/amphorae|pottery|jugs|brass|porcelain|ironware|calabashes/.test(trade)) {
      const c = trade === "brass" ? S.brass : trade === "ironware" ? S.iron : trade === "porcelain" ? "#e8eef8" : trade === "calabashes" ? "#e2b351" : [S.clay, "#9d472d", "#e0a260"][i % 3];
      const shape = trade === "amphorae" ? "amphora" : trade === "jugs" ? "jug" : /ironware|calabashes/.test(trade) ? "bowl" : i % 2 ? "pot" : "jar";
      if (shape === "amphora") m.ring(0.078, 0.36, S.rope, [x, y + 0.029, z], undefined, 0.12);
      m.jar(0.19 + m.r(i) * 0.04, c, at, shape, /porcelain|brass|ironware/.test(trade) ? 0.85 : 0.28,
        trade === "porcelain" ? "porcelain" : kit === "tianguis" ? "olla" : kit === "andean" ? "andean" : undefined);
    } else if (/grain|spices|tea|salt|rice|cacao|shea/.test(trade)) {
      const c = trade === "spices" ? ["#ba3922", "#f2ae2d", "#974130", "#bba34b"][i] : trade === "tea" ? "#627247" : trade === "cacao" ? "#714033" : trade === "grain" ? "#d6a251" : "#ebdfbc";
      m.jar(0.245, S.clay, at, "bowl").cone(0.21, 0.19 + 0.08 * m.r(i), c, [x, y + 0.14, z], { top: dye(c).multiplyScalar(1.25), gloss: 0.06 });
    } else if (trade === "bread") m.loaf(at, 1.59, S.ochre, S.cloth, i % 2 === 0);
    else if (trade === "cheese") m.drum(0.22, 0.18 + m.r(i) * 0.08, "#d68d32", at, { top: trim });
    else if (trade === "fish") {
      for (const k of [-1, 1]) m.ball([0.08, 0.062, 0.22], i % 2 ? "#91b4b6" : "#6497ad", [x + k * 0.105, y + 0.066, z], 0.84)
        .cone(0.08, 0.15, "#466983", [x + k * 0.105, y + 0.066, z - 0.23], { sides: 3, rot: [Math.PI / 2, 0, 0] });
    } else if (trade === "lanterns") m.ball([0.18, 0.24, 0.18], S.red, [x, y + 0.24, z]).drum(0.09, 0.5, S.iron, at, { top: trim });
    else if (trade === "fowl") m.ball([0.16, 0.17, 0.22], i % 2 ? S.pale : S.cloth, [x, y + 0.18, z]).ball(0.092, S.pale, [x, y + 0.34, z + 0.13]).ball(0.046, S.red, [x, y + 0.43, z + 0.13]);
    else {
      const long = /maize|greens|yams|coca|chiles/.test(trade), c = trade === "maize" ? S.ochre : /chiles|kola/.test(trade) ? S.red : /greens|coca/.test(trade) ? S.leaf : trade === "dates" ? "#9a4428" : /potatoes|yams/.test(trade) ? S.pale : o.tones[i] ?? cloth;
      m.basket(0.235, 0.18, "#bc9054", at);
      for (let j = 0; j < 7; j++) {
        const a = j * Math.PI / 3, r = j ? 0.126 : 0, b = long ? 0.17 : 0.085;
        m.out.push(part(ball(8, 6), dye(c).multiplyScalar(0.78 + m.r(j) * 0.41), [x + Math.cos(a) * r, y + 0.12 + b + (j ? 0 : 0.06), z + Math.sin(a) * r], [Math.sin(a) * 0.33, 0, -Math.cos(a) * 0.33], [0.073, b, 0.073], 0.32));
      }
    }
  }
  return m;
}
