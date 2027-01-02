import * as THREE from "three";
import type { CharacterAppearance } from "../../core/character";
import { ball as sphere, block, Build, join, part, ring, tube, turned } from "./clay";
import { against, along, blend, drapeOf, dyed, folded, FRAYLESS, lit, outline, plain, pleats, sheet, strand, stuffOf, warmed, type Weave, type WEAVES } from "./cloth";
import { beard, face, finish, hair, headgear, masked, metals, smooth, stone } from "./heads";
import { hash, seedOf, toy } from "./pixels";

export const [HIPS, CHEST, HEAD, ARM_L, ARM_R, HAND_L, HAND_R, LEG_L, LEG_R, EYES, SHIN_L, SHIN_R, FOOT_L, FOOT_R, PALM_L, PALM_R, BROW_L, BROW_R, MOUTH, MAW, GLEE, HAT, HAIR, HEM, CAPE, CAPE_MID, CAPE_END] = Array.from({ length: 27 }, (_, i) => i);
/** Joint positions at rest: a big head on a small body. */
export const REST: [number, number, number, number][] = [
  [0, 0.42, 0, -1], [0, 0.56, 0, HIPS], [0, 0.86, 0, CHEST], [0.2, 0.82, 0, CHEST], [-0.2, 0.82, 0, CHEST], [0.255, 0.64, 0, ARM_L], [-0.255, 0.64, 0, ARM_R], [0.095, 0.4, 0, HIPS], [-0.095, 0.4, 0, HIPS], [0, 1.165, 0.33, HEAD],
  [0.097, 0.225, 0, LEG_L], [-0.097, 0.225, 0, LEG_R], [0.098, 0.075, 0, SHIN_L], [-0.098, 0.075, 0, SHIN_R], [0.274, 0.5, 0, HAND_L], [-0.274, 0.5, 0, HAND_R], [0.135, 1.29, 0.318, HEAD], [-0.135, 1.29, 0.318, HEAD], [0, 1.048, 0.327, HEAD], [0, 1.04, 0.32, HEAD], [0, 1.165, 0.33, HEAD],
  [0, 1.28, -0.02, HEAD], [0, 1.2, -0.28, HEAD], [0, 0.5, 0, HIPS], [0, 0.84, -0.14, CHEST], [0, 0.62, -0.3, CAPE], [0, 0.42, -0.37, CAPE_MID],
];
type V = THREE.Vector3;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
/** Small round things need few sides at this size. */
const ball = (w: number, h: number) => sphere(Math.max(6, Math.round(w * 0.78)), Math.max(4, Math.round(h * 0.76)));
const SKIN = FRAYLESS.skin, CLOTH = 0.14, LEATHER = FRAYLESS.hide, METAL = FRAYLESS.metal, GOLD = new THREE.Color("#ffbc43");
const bending = (upper: number, lower: number, from: number, to: number) => (_x: number, y: number): [number, number][] => { const k = Math.min(1, Math.max(0, (from - y) / (from - to))); return [[upper, 1 - k], [lower, k]]; };
/** Skirts follow both legs, more toward the hem, and swing a little of themselves. */
const skirtBlend = (top: number, hem: number, follow: number) => (x: number, y: number): [number, number][] => {
  const t = Math.min(1, Math.max(0, (top - y) / (top - hem))) * follow, side = Math.min(1, Math.max(0, 0.5 + x * 2.4));
  return [[HIPS, 1 - t], [LEG_L, t * side * 0.78], [LEG_R, t * (1 - side) * 0.78], [HEM, t * 0.22]];
};
/** A cloak hangs from the shoulders by three joints, so a wave can run down it. */
const cloakBlend = (_x: number, y: number): [number, number][] => { const at = (from: number) => Math.min(1, Math.max(0, (from - y) / 0.18)), a = at(0.86), b = Math.min(a, at(0.68)), c = Math.min(b, at(0.48)); return [[CHEST, 1 - a], [CAPE, a - b], [CAPE_MID, b - c], [CAPE_END, c]]; };
/** Clothes worn to the calf or below. */
export const FULL = new Set(["long-tunic", "robe", "dress", "open-robe", "gown", "wrap"]);
const bump = (x: number, at: number, wide: number) => Math.exp(-(((x - at) / wide) ** 2));

export function figure(a: CharacterAppearance, age: number | undefined, id: string) {
  const b = new Build(), w = a.wearing, years = age ?? 30, seed = seedOf(a.faceSeed ?? id), g = w.garment, woman = a.physique?.sex === "female", child = age !== undefined && age < 13, teen = a.growth === "teen";
  const skin = toy(a.skin, 0.93, 1.035), hairs = toy(w.hairDye ?? a.hairColor, 0.95, 1.06), body = dyed(w.color), lower = dyed(w.lowerColor ?? w.color), trim = dyed(w.trim), inner = dyed(w.innerColor, "#ddd2ba");
  const fine = (w.quality ?? 0) > 0, mass = (a.physique?.mass ?? (50 + 21 * (a.build ?? 0))) / 100, silk = /silk|satin|brocade|velvet/.test(w.material ?? ""), cloth = CLOTH, rich = (w.quality ?? 0) > 1, poor = (w.quality ?? 0) < 0, piping = rich ? GOLD : lit(against(body, trim), 1.12), pipe = rich ? METAL : 0.25;
  const bareTop = g === "none" || g === "loincloth", long = FULL.has(g), strapless = g === "wrap" && (w.sleeves ?? "none") === "none", legs = w.leggings ?? "none";
  // Keep cloth, limbs and joints on the same frame. Shoulder breadth, rib cage
  // and hips vary independently even between people in the same build category.
  const kin = a.lineage ? seedOf(a.lineage) : seed;
  const developed = child ? 0.35 : teen ? 0.65 : 1;
  const muscle = ((a.physique?.strength ?? 50) - 50) / 50 * developed;
  const breadth = ((a.build ?? 0) * 0.079 + (mass - 0.5) * 0.185) * developed;
  const wide = 1 + breadth + (hash(kin, 29) - 0.5) * 0.09 - (teen ? 0.075 : 0);
  const deep = 0.875 + ((mass - 0.5) * 0.2 + (hash(seed, 80) - 0.5) * 0.08) * developed;
  const limbSize = 1 + 0.48 * breadth + 0.09 * muscle;
  const hip = (hash(kin, 73) - 0.5) * 0.028 + (a.bodyShape === "rounded" ? 0.018 : 0) - (teen ? 0.009 : 0);
  const stance = Math.max(0.87, 1 + (wide - 1) * 0.67 + hip * 2.1);
  const pattern = (w.trimPattern && w.trimPattern !== "none" ? w.trimPattern : w.motif === "stitch" ? "cross-stitch" : undefined) as (typeof WEAVES)[number] | undefined, band = (u: number, v = 1): Weave | undefined => pattern && { kind: pattern, u, v, ink: blend(against(trim, rich ? GOLD : body), trim, poor ? 0.28 : 0.06) };
  const over = blend(against(body, trim), body, 0.09), motif: Weave | undefined = ({ stripes: { kind: "stripes", u: 1, v: 4, ink: over }, plaid: { kind: "plaid", u: 10, v: 4, ink: over }, floral: { kind: "floral", u: 11, v: 4, ink: over }, "tie-dye": { kind: "swirl", u: 4, v: 3, ink: over } } as Record<string, Weave>)[w.motif ?? ""] ?? (fine && silk && (!w.motif || w.motif === "auto") ? { kind: "roundel", u: 10, v: 4, ink: blend(body, rich ? against(body, GOLD) : against(body, trim), rich ? 0.74 : 0.39) } : undefined);
  const B = { HEAD, EYES, BROW_L, BROW_R, MOUTH, MAW, GLEE, HAT, HAIR };

  face(b, B, a, hairs, skin, years); hair(b, B, a, hairs, skin, seed); beard(b, B, a, hairs); headgear(b, B, a, seed, fine); masked(b, B, a);

  // The trunk, as a surface everything else can be laid on.
  const taper = a.bodyShape === "tapered", round = a.bodyShape === "rounded";
  const cut = bareTop ? 0 : w.cut === "fitted" ? -0.018 : w.cut === "full" ? 0.021 : 0;
  const middle = (woman ? 0.19 : 0.203) + (round ? 0.023 : taper ? -0.017 : 0) + cut + 0.014 * (mass - 0.5);
  const shoulder = (taper ? 0.029 : round ? -0.009 : 0) + 0.016 * muscle + (hash(seed, 28) - 0.5) * 0.024;
  const offset = Math.min(0.074, Math.max(-0.038, (wide - 1) * 0.2 + shoulder * 0.82 + Math.max(0, middle - 0.21) * 0.34));
  const belly = developed * (Math.max(0, mass - 0.48) * (taper ? 0.071 : 0.15) + (round ? 0.019 : 0));
  const girth = outline([[0.36, 0.19 + hip], [0.44, 0.212 + hip + cut * 0.4], [0.53, middle],
    [0.62, 0.105 + middle * 0.5], [0.72, 0.222 + shoulder * 0.67], [0.79, 0.212 + shoulder],
    [0.845, 0.168 + shoulder * 0.85], [0.885, 0.108], [0.91, 0.088]]);
  const torso = (az: number, y: number, lift: number, out: V) => { const front = Math.max(0, Math.cos(az)), r = girth(y) * wide + lift; return out.set(Math.sin(az) * r, y, (Math.cos(az) * r + front * ((woman && !child ? 0.022 * bump(y, 0.72, 0.065) : 0.006 * bump(y, 0.73, 0.08)) + belly * bump(y, 0.57, 0.11))) * deep); };
  const sit = (_x: number, y: number): [number, number][] => { const t = Math.min(1, Math.max(0, (y - 0.42) / 0.16)); return [[HIPS, 1 - t], [CHEST, t]]; };
  const wrapped = (bone: number, y0: number, y1: number, lift: number, colour: THREE.Color, o: { gloss?: number; weave?: Weave; blend?: typeof sit; from?: number; to?: number } = {}) => { const from = o.from ?? -PI, to = o.to ?? PI, all = to - from > 6.2; b.add(bone, sheet(all ? 30 : 16, Math.max(1, Math.round((y0 - y1) / 0.05)), (u, v, out) => torso(from + u * (to - from), y0 + (y1 - y0) * v, lift, out), colour, { gloss: o.gloss ?? cloth, weave: o.weave, closed: all }), o.blend ?? sit); };
  /** A strap over the trunk through places given as angle and height. */
  const strap = (bone: number, points: [az: number, y: number][], width: number, thick: number, colour: THREE.Color, o: { gloss?: number; weave?: Weave; lift?: number; taper?: number; steps?: number; bend?: typeof sit } = {}) => { const line = along(points.map(([z, y]) => v3(z, y, 0))), q = v3(), far = v3(); b.add(bone, strand(o.steps ?? 12, 5, (t, l) => { line(t, q); torso(q.x, q.y, (o.lift ?? 0.006), l.p); torso(q.x, q.y, 0.1, far); l.o.copy(far.sub(l.p)).normalize(); if (q.y > 0.8) l.o.y += (q.y - 0.8) * 9; l.o.normalize(); l.w = width * (1 - (o.taper ?? 0) * t); l.h = thick; }, colour, { gloss: o.gloss ?? 0.22, half: true, weave: o.weave }), o.bend ?? sit); };
  const chest = bareTop ? skin : body, top = strapless ? 0.765 : 0.905;
  if (bareTop || strapless) b.add(CHEST, sheet(28, 12, (u, v, out) => torso(u * PI * 2 - PI, 0.905 - v * 0.54, -0.004, out), skin, { gloss: SKIN, closed: true }), sit);
  const crease = pleats(7, seed + 3), tucked = w.belt && w.belt !== "none" ? 1 : 0;
  if (!bareTop) b.add(CHEST, sheet(36, 12, (u, v, out) => { const az = u * PI * 2 - PI, y = top - v * (top - 0.37); torso(az, y, 0.005 + tucked * 0.017 * bump(y, 0.612, 0.03) + (0.004 + 0.008 * bump(y, 0.6, 0.09)) * crease(az + (y - 0.6) * 1.7 * Math.sign(az)), out); }, (u, v) => { const az = u * PI * 2 - PI, y = top - v * (top - 0.37); return lit(folded(chest, crease(az + (y - 0.6) * 1.7 * Math.sign(az)), 0.3 + 0.55 * bump(y, 0.59, 0.09)), 1 - 0.2 * bump(Math.abs(az), PI / 2, 0.36) * bump(y, 0.73, 0.09) - 0.22 * tucked * bump(y, 0.572, 0.02)); }, { gloss: cloth, closed: true, weave: motif }), sit);
  b.add(CHEST, part(tube(), skin, [0, 0.9, 0], [0, 0, 0], [0.088, 0.1, 0.085], SKIN));

  const crossed = !bareTop && !strapless && (w.front === "cross" || /open-robe/.test(g) && w.front !== "open"), open = !bareTop && !strapless && (w.front === "open" || g === "coat" || g === "suit");
  if (strapless) {
    const edge = poor ? lit(body, 0.82) : over;
    wrapped(CHEST, top, top - 0.036, 0.014, edge, { weave: band(20) });
  } else if (crossed) {
    // Left over right, the collar running round the neck and down to the belt.
    wrapped(CHEST, 0.885, 0.745, 0.014, inner, { from: -0.42, to: 0.42 });
    for (const s of [-1, 1]) {
      const lapel: [number, number][] = [[s * PI * 0.99, 0.884], [s * 1.9, 0.89], [s * 0.95, 0.868], [s * 0.44, 0.78], [s * -0.02, 0.67], [s * -0.5, 0.57]];
      const lift = s > 0 ? 0.025 : 0.011;
      strap(CHEST, lapel, 0.051, 0.018, lit(against(body, trim), 0.7), { lift, steps: 16 });
      strap(CHEST, lapel, 0.033, 0.017, s > 0 ? trim : blend(trim, inner, 0.6), { lift: lift + 0.008, weave: band(1, 9), steps: 16 });
    }
  } else if (open) {
    wrapped(CHEST, 0.89, 0.46, 0.021, w.waistcoat && w.waistcoat !== "none" && w.waistcoat !== "jacket" ? dyed(w.vestColor ?? w.trim) : inner, { from: -0.36, to: 0.36, weave: w.waistcoat === "figured" ? { kind: "roundel", u: 3, v: 6, ink: GOLD } : undefined });
    for (const s of [-1, 1]) strap(CHEST, [[s * PI * 0.99, 0.888], [s * 1.7, 0.888], [s * 0.72, 0.866], [s * 0.4, 0.74], [s * 0.3, 0.6], [s * 0.36, 0.44]], 0.036, 0.019, g === "suit" ? lit(body, 0.8) : g === "coat" && !pattern ? lit(body, 0.78) : trim, { lift: 0.018, weave: band(1, 14), steps: 18, taper: 0.35 });
    // A folded facing has a narrow shadow at the roll and a notch where it meets the collar.
    if (g === "suit" || (g === "coat" && w.waistcoat && w.waistcoat !== "none")) for (const s of [-1, 1]) {
      const facing = g === "suit" ? body : blend(body, trim, 0.36);
      for (const collar of [false, true]) b.add(CHEST, sheet(4, 5, (u, v, out) => {
        const y = collar ? 0.88 - v * (0.07 + 0.018 * u) : 0.811 - 0.21 * v - 0.046 * u * (1 - v);
        const radius = collar ? 0.46 + 0.26 * (1 - v) + u * 0.39 : 0.46 - 0.21 * v + u * (0.48 - 0.44 * v);
        torso(s * radius, y, 0.037 + 0.013 * Math.sin(PI * u) + (collar ? 0.007 : 0), out);
      }, (u) => lit(facing, 0.74 + 0.48 * Math.sin(PI * u) + 0.15 * u), { gloss: silk ? 0.36 : 0.18 }));
    }
    if (g === "coat" || g === "suit" || w.waistcoat && w.waistcoat !== "none") for (let i = 0; i < 4; i++) { const p = torso(0, 0.5 + i * 0.075, 0.028, v3()); b.add(CHEST, part(ball(8, 6), GOLD, p.toArray(), [0, 0, 0], [0.0165, 0.0165, 0.01], METAL)); }
  } else if (!bareTop) {
    b.add(CHEST, strand(22, 5, (t, l) => { const az = t * PI * 2; l.p.set(Math.sin(az) * 0.112, 0.893 - 0.018 * Math.max(0, Math.cos(az)), Math.cos(az) * 0.104 * deep + 0.006); l.o.set(Math.sin(az), 0.5, Math.cos(az)).normalize(); l.w = 0.018; l.h = 0.013; }, pattern || !poor ? trim : lit(body, 0.84), { gloss: 0.25, closed: true, weave: band(1, 22) }));
    if (w.motif === "placket" || w.motif === "collar") {
      const edge = w.motif === "collar" ? inner : over;
      strap(CHEST, [[0, 0.875], [0, 0.78], [0, w.motif === "collar" ? 0.607 : 0.659]], 0.036, 0.009, edge, { lift: 0.022, weave: band(1, 5), steps: 9 });
      for (let i = 0; i < 3; i++) b.add(CHEST, part(ball(9, 6), rich ? GOLD : against(edge, body), torso(0, 0.824 - i * 0.062, 0.035, v3()).toArray(), [0, 0, 0], 0.014, pipe));
    }
    if (w.motif === "stitch") wrapped(CHEST, 0.803, 0.725, 0.019, lit(body, 0.87), { weave: { kind: "cross-stitch", u: 17, v: 1, ink: over } });
    if (w.motif === "band") wrapped(CHEST, 0.731, 0.652, 0.021, over, { weave: band(14) });
    if (w.motif === "yoke" || w.motif === "jersey") {
      wrapped(CHEST, 0.88, 0.748, 0.019, over, { weave: band(14) });
      wrapped(CHEST, 0.75, 0.73, 0.019, piping);
    }
    if (w.motif === "graphic" || w.motif === "jersey") b.add(CHEST, part(ball(14, 8), against(body, trim), torso(0, 0.68, 0.006, v3()).toArray(), [-0.05, 0, 0], [0.075, 0.075, 0.01], 0.3));
    if (w.motif === "collar") for (const s of [-1, 1]) {
      b.add(CHEST, sheet(7, 6, (u, v, out) => {
        const y = 0.877 - v * 0.111 - 0.044 * u * (1 - v);
        torso(s * (0.091 + 0.44 * v + 0.99 * u * (1 - v)), y, 0.032 + v * 0.022, out);
      }, (u, v) => lit(inner, 0.81 + 0.24 * Math.sin(PI * u) + 0.14 * v), { gloss: CLOTH }));
    }
  }
  const clavus = w.motif === "laticlave" ? 0.034 : w.motif === "clavi" ? 0.019 : 0;
  const waistBlend = bending(HIPS, CHEST, 0.5, 0.58);
  if (clavus) for (const s of [-1, 1]) strap(CHEST, [[s * PI * 0.86, 0.5], [s * PI * 0.84, 0.72], [s * 1.75, 0.862], [s * 0.62, 0.84], [s * 0.42, 0.7], [s * 0.42, 0.551]], clavus, 0.007, new THREE.Color("#7a1f52"), { steps: 24, lift: 0.023 });

  if (w.motif === "regimental") {
    for (const s of [-1, 1]) {
      strap(CHEST, [[s * 1.8, 0.89], [s * 0.84, 0.845], [s * 0.42, 0.77], [0, 0.695], [-s * 0.47, 0.615], [-s * 0.96, 0.54]], 0.03, 0.011, dyed("#fff4d5"), { lift: s > 0 ? 0.033 : 0.024 });
      strap(CHEST, [[s * 0.46, 0.885], [s * 1.3, 0.87], [s * 1.62, 0.825]], 0.049, 0.025, trim, { lift: 0.019, steps: 6 });
    }
    b.add(CHEST, part(block(0.069, 0.075, 0.018, 0.16), GOLD, torso(0, 0.695, 0.051, v3()).toArray(), [0, 0, 0], 1, METAL));
  }
  if (w.motif === "studs") for (const s of [-1, 1]) for (let i = 0; i < 5; i++)
    b.add(CHEST, part(ball(8, 6), "#d0d6df", torso(s * (0.42 + i * 0.2), 0.79 + 0.012 * i, 0.024, v3()).toArray(), [0, 0, 0], 0.016, METAL));
  if (w.motif === "tracksuit") {
    strap(CHEST, [[0, 0.87], [0, 0.74], [0, 0.555], [0, 0.44]], 0.009, 0.009, inner, { lift: 0.025 });
    for (const s of [-1, 1]) strap(CHEST, [[s * 1.2, 0.87], [s * 0.85, 0.75], [s * 0.83, 0.58], [s * 0.87, 0.45]], 0.021, 0.012, trim, { lift: 0.016 });
  }

  // Below the waist.
  const hoop = w.silhouette && w.silhouette !== "none" && w.silhouette !== "empire", swathed = !!w.drape && w.drape !== "none", covered = legs !== "none";
  const drape = drapeOf(w.material);
  let hem = 0;
  const outer: { at?: (az: number, y: number, out: V, lift: number) => V; blend?: ReturnType<typeof skirtBlend> } = {};
  const lay = (o: { hem: number; flare: number; colour: THREE.Color; top?: number; folds?: number; deep?: number; gap?: number; lift?: number; weave?: Weave; edge?: number; plain?: boolean; follow?: number; second?: number }) => {
    const y0 = o.top ?? 0.545, folds = Math.max(5, Math.round((o.folds ?? 10) * Math.sqrt(drape))), amp = (o.deep ?? 0.05) * drape, lift = o.lift ?? 0, at0 = girth(y0) * wide, waist = girth(0.46) * wide, bustle = w.silhouette === "bustle" ? 0.13 : 0, side = w.silhouette === "pannier" ? 0.16 : 0, pleat = pleats(folds, seed + (o.second ?? 0) * 7), cols = Math.min(64, folds * 5 + 4);
    const at = (az: number, y: number, out: V, more = 0) => {
      const t = Math.min(1, Math.max(0, (y0 - y) / (y0 - o.hem))), k = Math.min(1, t * 3), r0 = at0 + (waist - at0) * k, s = Math.max(0, t - 0.22) / 0.78, bell = hoop ? Math.sin(Math.min(1, t * 1.15) * PI / 2) : s ** 0.86;
      const r = r0 + ((o.flare + cut * 1.35) * wide - waist) * bell, h = pleat(az), f = h * amp * 1.15 * t ** 1.1 * r, z = Math.cos(az), front = Math.max(0, z);
      // A fitted waist can be narrower than a bent knee. Leave room for the
      // leading leg even when the wearer is thin and the cloth is cut close.
      const ease = smooth(0.46, 0.26, y);
      const radius = r + Math.max(0, (o.hem >= 0.18 ? 0.294 : 0.264) * stance - r) * ease;
      const depth = r * (deep + 0.04 * t);
      const clearance = Math.max(0, (o.hem >= 0.18 ? 0.27 : 0.242) * limbSize - depth) * ease;
      return out.set(Math.sin(az) * (radius + lift + more + f + side * bump(t, 0.35, 0.4)), y - 0.012 * t * h + (w.hem === "slanted" ? (1 + Math.sin(az)) * 0.043 * t * t : 0), z * (depth + clearance + (lift + more + f + bustle * bump(t, 0.3, 0.3) * Math.max(0, -z)) * (deep + 0.04 * t)) + front * belly * bump(y, 0.52, 0.09)); };
    const gapAt = (v: number) => (o.gap ?? 0) * v ** 1.1, span = (u: number, v: number) => { const q = gapAt(v); return o.gap ? q + u * (PI * 2 - q * 2) : u * PI * 2 - PI; }, follow = o.follow ?? 0.72, bl = skirtBlend(0.5, o.hem, follow), edge = o.edge ?? (pattern ? rich ? 0.096 : 0.082 : poor ? 0.024 : long ? 0.056 : 0.034);
    const banded = !!pattern || !poor && !o.second, hemmed = banded ? against(o.colour, trim) : lit(o.colour, 0.82);
    const shade = (az: number, v: number) => lit(folded(o.colour, pleat(az), 0.34 + 0.84 * Math.min(1, v * 1.6)), 1 - 0.22 * bump(v, 0.08, 0.12) - 0.13 * smooth(0.68, 1, v));
    b.add(HIPS, sheet(cols, o.second === 2 ? 3 : 7, (u, v, out) => { at(span(u, v), y0 + (o.hem - y0) * v, out); }, (u, v) => shade(span(u, v), v), { gloss: cloth, closed: !o.gap, weave: o.weave }), bl);
    // The dark inside, seen when it lifts.
    b.add(HIPS, sheet(24, 1, (u, v, out) => { at(u * PI * 2, o.hem + 0.012, out); out.x *= 1 - v * 0.7; out.z *= 1 - v * 0.7; }, lit(o.colour, 0.3), { gloss: 0 }), bl);
    if (!o.plain) {
      const y1 = o.hem + edge; b.add(HIPS, sheet(cols, 1, (u, v, out) => { const y = y1 + (o.hem - 0.004 - y1) * v; at(span(u, (y0 - y) / (y0 - o.hem)), y, out, 0.005); }, (u) => folded(hemmed, pleat(span(u, 1)), 0.85), { gloss: 0.25, closed: !o.gap, weave: band(Math.round(o.flare * 52), Math.max(1, Math.round(edge / 0.07))) }), bl);
      for (const y of rich ? [y1, o.hem + 0.002] : [o.hem + 0.002]) b.add(HIPS, strand(cols, 5, (t, l) => { const v = (y0 - y) / (y0 - o.hem); at(span(t, v), y, l.p, 0.004); l.o.copy(l.p).setY(0).normalize(); l.w = l.h = rich ? 0.01 : 0.007; }, (t) => folded(rich ? piping : lit(hemmed, 0.86), pleat(span(t, 1)), 0.7), { gloss: pipe, closed: !o.gap }), bl);
      if (o.gap) for (const s of [-1, 1]) b.add(HIPS, strand(10, 5, (t, l) => { at(s * gapAt(t), y0 + (o.hem - y0) * t, l.p, 0.006); l.o.copy(l.p).setY(0).normalize(); l.w = 0.02; l.h = 0.009; }, hemmed, { gloss: 0.25, weave: band(1, 14) }), bl);
      else if ((crossed || g === "wrap") && !o.second) {
        // The upper layer picks up at the waist and rolls over its selvage. Sample
        // the same pleats and bone weights as the skirt, right down to the border.
        const seam = (v: number) => -0.52 + (g === "wrap" ? 0.82 : 0.36) * v + 0.065 * Math.sin(v * PI);
        b.add(HIPS, sheet(7, 10, (u, v, out) => {
          const az = seam(v) + u * 0.72;
          at(az, y0 + (o.hem - y0) * v, out, (0.015 + 0.006 * Math.sin(u * 2 * PI)) * (1 - u));
        }, (u, v) => lit(shade(seam(v) + u * 0.72, v), 1 + 0.11 * (1 - u)), { gloss: cloth, weave: o.weave && { ...o.weave, u: 1 } }), bl);
        // An unbelted wrap has one continuous edge from bust to hem.
        const start = strapless && !tucked ? top - 0.01 : y0;
        b.add(HIPS, strand(start > y0 ? 18 : 12, 6, (t, l) => {
          const y = start + (o.hem - start) * t, v = (y0 - y) / (y0 - o.hem);
          if (y > y0) torso(-0.52 - 2 * (y - y0), y, 0.022, l.p);
          else at(seam(v), y, l.p, 0.016);
          l.o.copy(l.p).setY(0).normalize(); l.w = poor ? 0.009 : 0.019; l.h = 0.008;
        }, hemmed, { gloss: 0.25, weave: band(1, start > y0 ? 13 : 9) }), (x, y) => y > y0 ? sit(x, y) : bl(x, y));
      }
      if (clavus) for (const s of [-1, 1]) b.add(HIPS, strand(10, 6, (t, l) => {
        const y = 0.558 + (y1 - 0.558) * t;
        if (y >= y0) torso(s * 0.42, y, 0.023, l.p);
        else at(s * 0.42, y, l.p, 0.021);
        l.o.copy(l.p).setY(0).normalize(); l.w = clavus; l.h = 0.007;
      }, new THREE.Color("#7a1f52"), { gloss: cloth, half: true }), (x, y) => y > 0.5 ? waistBlend(x, y) : bl(x, y));
    }
    if (!o.second) { outer.at = at; outer.blend = bl; }
  };
  const calf = w.hem === "calf" ? 0.1 : 0;
  if (long || swathed) {
    const spec = { "long-tunic": [0.12, 0.305, 9, 0.045], robe: [0.06, 0.32, 9, 0.055], "open-robe": [0.075, 0.32, 8, 0.045], dress: [0.055, 0.365, 12, 0.055], gown: [0.045, 0.44, 14, 0.05], wrap: [0.09, 0.285, 6, 0.045] }[g as string] ?? [0.08, 0.31, 10, 0.06];
    hem = spec[0] + calf;
    if (open || w.hem === "split" && g !== "gown" && g !== "dress") { lay({ hem: hem + 0.03, flare: spec[1] * 0.88, colour: covered ? lower : inner, folds: 7, deep: 0.03, plain: true, second: 1 }); lay({ hem, flare: spec[1], colour: body, folds: spec[2], deep: spec[3], gap: 0.55, weave: motif, lift: 0.012 }); }
    else {
      // The shift under it shows at the hem of anyone who can afford two layers.
      if (!poor && !hoop && g !== "wrap" && hem > 0.05) lay({ hem: hem - 0.024, flare: spec[1], colour: inner, top: hem + 0.065, lift: -0.024, folds: spec[2], deep: spec[3], plain: true, second: 2 });
      lay({ hem, flare: hoop ? (w.silhouette === "bustle" ? 0.42 : 0.52) : spec[1], colour: body, folds: spec[2], deep: spec[3], weave: motif && { ...motif, u: motif.u + 3, v: motif.v } });
    }
  } else if (g === "tunic" || g === "skirt" || g === "loincloth" || g === "coat" || g === "poncho" && !covered || !covered) {
    hem = (g === "coat" ? 0.19 : g === "loincloth" || g === "none" ? 0.29 : g === "tunic" ? 0.235 : 0.15) + calf * 0.4; const own = g === "tunic" || g === "coat";
    lay({ hem, flare: g === "coat" ? 0.325 : g === "loincloth" ? 0.265 : g === "tunic" ? 0.305 : 0.335, colour: own ? body : lower, folds: g === "coat" ? 6 : 10, deep: g === "coat" ? 0.03 : 0.065, gap: g === "coat" ? 0.42 : 0, weave: own ? motif : undefined, follow: 0.6, lift: g === "coat" ? 0.01 : 0 });
    if (g === "loincloth") for (const z of [0, PI]) b.add(HIPS, sheet(5, 6, (u, v, out) => { const x = (u - 0.5) * (0.15 + v * 0.03); out.set(x, 0.53 - v * 0.36, (z ? -1 : 1) * (0.2 * deep + 0.02 + Math.sin(v * 1.5) * 0.065 + 0.006 * Math.cos(u * 14))); }, trim, { gloss: cloth, weave: band(3, 6) }), skirtBlend(0.5, 0.17, 0.6));
  } else { b.add(HIPS, sheet(26, 5, (u, v, out) => torso(u * PI * 2 - PI, 0.5 - v * 0.15, 0.002 - v * v * 0.03, out), lower, { gloss: CLOTH, closed: true })); if (g !== "none") b.add(HIPS, sheet(30, 2, (u, v, out) => { torso(u * PI * 2 - PI, 0.52 - v * 0.09, 0.012 + v * 0.012 + Math.cos(u * PI * 18) * 0.004 * v, out); }, lit(body, 0.94), { gloss: cloth, closed: true, weave: motif }), sit); }

  // Round the waist.
  const belt = w.belt ?? "none", hang = (x: number, len: number, colour: THREE.Color, wide2: number, weave?: Weave, tassel = false) => { const zed = 0.2 * wide * deep + belly * 0.8 + (w.apron && w.apron !== "none" ? 0.024 : 0); b.add(HEM, strand(7, 5, (t, l) => { l.p.set(x + (x < 0 ? -1 : 1) * t * 0.03, 0.53 - t * len, zed + 0.03 + t * 0.075 * (long ? 1 : 0.8)); l.o.set(0, 0.2, 1).normalize(); l.w = wide2 * (0.8 + 0.3 * t); l.h = 0.011; }, colour, { gloss: silk ? 0.4 : 0.2, weave }), (_x2, y) => { const t = Math.min(1, Math.max(0, (0.53 - y) / len)); return [[HIPS, 1 - t * 0.5], [HEM, t * 0.5]]; }); if (tassel) b.add(HEM, part(turned([[0, 0.05], [0.014, 0.045], [0.012, 0.03], [0.024, 0], [0, 0]], 9), piping, [x + (x < 0 ? -0.03 : 0.03), 0.485 - len, zed + 0.09], [0, 0, 0], 1, pipe)); };
  if (belt !== "none" && !strapless || belt === "sash") {
    const hide = belt === "leather" || belt === "wide", tone = hide ? new THREE.Color("#5f3a22") : belt === "cord" ? dyed("#e2c58d") : w.drape === "toga" ? body : against(body, trim), tallness = { obi: 0.085, wide: 0.055, sash: 0.05, leather: 0.036, cord: 0.016 }[belt as string] ?? 0.04;
    const lap = (y: number, h: number, lift: number, c: THREE.Color, weave?: Weave) => b.add(CHEST, strand(24, 6, (t, l) => { const az = t * PI * 2 - PI; torso(az, y, lift, l.p); l.o.set(Math.sin(az), 0, Math.cos(az)); l.w = h; l.h = 0.02; }, c, { gloss: hide ? LEATHER : silk ? 0.4 : 0.22, closed: true, weave }), sit);
    if (belt === "sash") { lap(0.565, 0.032, 0.012, tone); lap(0.525, 0.034, 0.016, lit(tone, 0.88)); const p = torso(0.32, 0.545, 0.036, v3()); b.add(CHEST, part(ball(12, 9), lit(tone, 1.08), p.toArray(), [0.2, 0.3, 0.5], [0.05, 0.042, 0.034], 0.25)); hang(0.075, long ? 0.27 : 0.2, tone, 0.029, band(1, 5)); hang(0.03, long ? 0.21 : 0.15, lit(tone, 0.86), 0.026); }
    else if (belt === "obi") {
      lap(0.585, tallness, 0.014, tone, { kind: pattern ?? "roundel", u: 1, v: 14, ink: against(tone, GOLD) });
      lap(0.585, 0.013, 0.034, piping);
      const z = torso(PI, 0.61, 0.046, v3()).z;
      // Loops of a single folded ribbon, with a pinched centre and a shaded lining.
      for (const s of [-1, 1]) b.add(CHEST, sheet(16, 6, (u, v, out) => {
        const spread = Math.sin(PI * u), t = v * 2 - 1;
        out.set(s * (0.014 + 0.158 * spread + 0.014 * t), 0.599 + 0.039 * spread + t * (0.029 + 0.037 * spread),
          z - 0.021 - 0.038 * Math.sin(2 * PI * u) + 0.01 * Math.cos(2 * PI * t));
      }, (u, v) => v === 0 || v === 1 ? piping : lit(tone, 0.81 + 0.32 * Math.sin(2 * PI * u)), { gloss: 0.24, closed: true, weave: band(6, 2) }));
      b.add(CHEST, part(block(0.072, 0.102, 0.074, 0.23), tone, [0, 0.604, z - 0.04], [0, 0, 0.12], 1, 0.24));
    }
    else if (belt === "cord") { lap(0.555, tallness, 0.01, tone); lap(0.53, tallness * 0.9, 0.012, lit(tone, 0.85)); hang(0.05, 0.2, tone, 0.011, undefined, true); hang(0.085, 0.15, tone, 0.011, undefined, true); }
    else { lap(0.55, tallness, 0.018, tone, { kind: "saddle", u: 1, v: 35, ink: dyed("#ba7848") }); if (belt === "wide") for (let i = 0; i < 12; i++) if (i) b.add(CHEST, part(ball(7, 5), GOLD, torso((i / 12) * PI * 2, 0.55, 0.036, v3()).toArray(), [0, 0, 0], 0.0145, METAL)); const p = torso(0, 0.55, 0.034, v3()); b.add(CHEST, part(ring(0.2, 14), GOLD, p.toArray(), [0, 0, PI / 4], [0.029, 0.029, 0.04], METAL)); b.add(CHEST, part(block(0.036, 0.008, 0.012, 0.4), GOLD, p.toArray(), [0, 0, 0], 1, METAL)); hang(0.055, 0.13, tone, 0.021); }
  }
  if (w.apron && w.apron !== "none") {
    const leather = w.apron === "leather", c = leather ? new THREE.Color("#9a6238") : w.apron === "overalls" ? lower : new THREE.Color("#ddd3bd"), ink = w.apron === "striped" ? dyed("#4a6fae") : against(c, trim), stripe: Weave | undefined = w.apron === "striped" ? { kind: "bars", u: 9, v: 1, ink } : undefined;
    const low = Math.max(0.15, hem + 0.076), wd = long ? 0.34 : 0.314, sitOnSkirt = outer.blend ?? skirtBlend(0.5, low, 0.66), gloss = leather ? LEATHER : CLOTH;
    const fold = (u: number, v: number) => Math.cos(u * 24 + 1.2 * v) * (0.58 + 0.38 * Math.sin(11 * u + 1.2)) * (leather ? 0.32 : 1);
    const apron = (u: number, v: number, out: V, lift = 0) => {
      const h = fold(u, v), az = (u - 0.5) * (1.98 - 0.38 * v), y = 0.521 + (low - 0.521) * v + (0.014 * h + 0.036 * (u - 0.5) ** 2) * v;
      if (outer.at) {
        // The apron rides on the outer folds, including the wrap's raised seam.
        outer.at(az, y, out, (crossed || strapless ? 0.041 : 0.028) + (0.005 + 0.007 * v) * h + lift);
        return;
      }
      const r = (0.219 + (wd - 0.219) * v ** 1.18) * wide + 0.018 + (0.006 + 0.013 * v) * h + lift;
      out.set(Math.sin(az) * r, y, Math.cos(az) * r * deep + belly * bump(y, 0.52, 0.1));
    };
    b.add(HIPS, sheet(22, 9, apron, (u, v) => lit(folded(c, fold(u, v), 1.12), 1 - 0.35 * bump(v, 0, 0.14) - 0.2 * bump(v, 0.97, 0.19) - 0.16 * Math.abs(2 * u - 1)), { gloss, weave: stripe }), sitOnSkirt);
    b.add(HIPS, sheet(22, 2, (u, v, out) => apron(u, 0.825 + 0.13 * v, out, 0.005), (u, v) => folded(v === 0.5 ? c : ink, fold(u, v), 0.85), { gloss, weave: leather ? { kind: "seam", u: 16, v: 1, ink: dyed("#efc594") } : stripe ? undefined : band(9) }), sitOnSkirt);
    b.add(HIPS, sheet(6, 3, (u, v, out) => apron(0.22 + 0.31 * u, 0.31 + 0.24 * v - (u - 0.5) ** 2 * v * 0.16, out, 0.007 + 0.017 * (1 - v) * Math.sin(u * PI)), (_u, v) => lit(c, v === 0 ? 0.48 : 1.04 - v * 0.24), { gloss, weave: leather ? { kind: "seam", u: 5, v: 1, ink: dyed("#efc594") } : stripe && { ...stripe, u: 3 } }), sitOnSkirt);
    if (w.apron !== "cloth") { wrapped(CHEST, 0.79, 0.53, 0.017, c, { from: -0.62, to: 0.62, gloss, weave: stripe }); for (const s of [-1, 1]) strap(CHEST, [[s * 0.52, 0.78], [s * 0.72, 0.862], [s * 1.6, 0.89], [s * PI * 0.95, 0.88]], 0.017, 0.013, lit(c, 0.88), { lift: 0.014, gloss, steps: 8 }); }
    for (const s of [-1, 1]) b.add(CHEST, part(ball(9, 7), c, [s * 0.05, 0.555, -0.2 * wide * deep - 0.035], [0, 0, s * 0.5], [0.05, 0.028, 0.02], CLOTH));
  }

  // Over everything.
  if (g === "poncho") { const at = (az: number, v: number, out: V) => { const c = Math.cos(az * 2), r = 0.1 + v * (0.3 + 0.035 * c) * wide; return out.set(Math.sin(az) * r, 0.9 - v ** 1.55 * (0.36 + 0.085 * Math.cos(az * 2)) - v * 0.02, Math.cos(az) * r * 0.86); }; b.add(CHEST, sheet(36, 10, (u, v, out) => { at(u * PI * 2 - PI, v, out); }, (u, v) => lit(body, 1.03 - 0.12 * v * (0.5 - 0.5 * Math.cos(u * PI * 16))), { gloss: cloth, closed: true, weave: { kind: "stripes", u: 1, v: 5, ink: against(body, trim) } })); b.add(CHEST, sheet(36, 1, (u, v, out) => { at(u * PI * 2 - PI, 0.86 + v * 0.15, out); out.multiplyScalar(1.012); }, trim, { gloss: 0.2, closed: true, weave: band(20) ?? { kind: "step", u: 20, v: 1, ink: against(trim, body) } })); for (let i = 0; i < 26; i++) { const p = at((i / 26) * PI * 2, 1.03, v3()); b.add(CHEST, part(ball(6, 5), i % 2 ? piping : body, p.toArray(), [0, 0, 0], [0.013, 0.026, 0.013], 0.15)); } }
  if (w.mantle || w.shoulderCloth || w.shawl && w.shawl !== "none") { const c = w.shawl === "patterned" || w.shoulderCloth ? trim : w.mantle ? dyed(w.cloakColor ?? w.trim) : trim, y1 = 0.6, at = (az: number, v: number, out: V, more = 0) => { const r = (0.115 + (0.285 - 0.115) * Math.sin(Math.min(1, v * 1.25) * PI / 2)) * wide + 0.02 + more + Math.cos(az * 9) * 0.01 * v; return out.set(Math.sin(az) * r, 0.9 - (0.9 - y1) * v ** 1.5 - 0.05 * v * Math.max(0, Math.cos(az)), Math.cos(az) * r * 0.86); }; b.add(CHEST, sheet(34, 8, (u, v, out) => { at(u * PI * 2 - PI, v, out); }, (u, v) => lit(c, 1.02 - 0.16 * v * (0.5 - 0.5 * Math.cos((u * PI * 2 - PI) * 9))), { gloss: cloth, closed: true, weave: w.shawl === "patterned" ? { kind: "floral", u: 12, v: 3, ink: against(c, body) } : undefined })); b.add(CHEST, strand(34, 5, (t, l) => { at(t * PI * 2, 1, l.p); l.o.copy(l.p).setY(0.2).normalize(); l.w = 0.017; l.h = 0.013; }, piping, { gloss: pipe, closed: true })); if (w.shawl === "fringed") for (let i = 0; i < 30; i++) b.add(CHEST, part(ball(6, 5), piping, at((i / 30) * PI * 2, 1.07, v3()).toArray(), [0, 0, 0], [0.009, 0.03, 0.009], 0.2)); const p = at(0, 0.24, v3(), 0.012); b.add(CHEST, part(ball(12, 8), GOLD, p.toArray(), [0, 0, 0], [0.032, 0.032, 0.018], METAL)); }
  if (w.cloak && !(w.infant && /back|board/.test(w.infantCarry ?? "back"))) {
    const hang8 = pleats(8, seed + 5), c = dyed(w.cloakColor ?? w.trim), low = long ? 0.12 : 0.2, half = 1.42, at = (u: number, v: number, out: V, more = 0) => { const az = PI + (u - 0.5) * 2 * (PI - half + 0.12 * Math.sin(v * PI)), r = (0.13 + 0.25 * Math.sin(Math.min(1, v * 2.2) * PI / 2) * 0.6 + 0.235 * v ** 1.1) * wide + 0.012 + more + hang8(az) * 0.034 * v ** 0.8 + 0.05 * bump(v, 0.45, 0.3) * Math.abs(Math.sin(az)); return out.set(Math.sin(az) * r, 0.9 - (0.9 - low) * v ** 1.12, Math.cos(az) * r * 0.92 - 0.012); };
    b.add(CHEST, sheet(50, 12, (u, v, out) => { at(u, v, out); }, (u, v) => folded(c, hang8(PI + (u - 0.5) * 2 * (PI - half + 0.12 * Math.sin(v * PI))), 0.3 + 0.6 * v), { gloss: cloth }), cloakBlend);
    if (pattern || !poor) b.add(CHEST, sheet(50, 1, (u, v, out) => { at(u, 0.94 + v * 0.062, out, 0.004); }, (u) => folded(trim, hang8(PI + (u - 0.5) * 2 * (PI - half)), 0.8), { gloss: 0.25, weave: band(38) }), cloakBlend);
    for (const u of [0, 1]) b.add(CHEST, strand(12, 5, (t, l) => { at(u, t, l.p, 0.004); l.o.set(u ? 0.4 : -0.4, 0.1, 1).normalize(); l.w = 0.011; l.h = 0.008; }, pattern || !poor ? trim : lit(c, 0.8), { gloss: 0.25 }), cloakBlend);
    b.add(CHEST, strand(24, 6, (t, l) => { const az = 0.6 + t * (PI * 2 - 1.2); l.p.set(Math.sin(az) * 0.142, 0.892, Math.cos(az) * 0.13); l.o.set(Math.sin(az), 0.6, Math.cos(az)).normalize(); l.w = 0.042; l.h = 0.03; }, lit(c, 1.1), { gloss: cloth }));
    b.add(CHEST, strand(10, 5, (t, l) => { torso(-0.62 + t * 1.24, 0.838 - Math.sin(t * PI) * 0.028, 0.03, l.p); l.o.set(0, 0.4, 1).normalize(); l.w = l.h = 0.009; }, GOLD, { gloss: METAL })); for (const s of [-1, 1]) b.add(CHEST, part(ball(12, 8), GOLD, torso(s * 0.62, 0.84, 0.034, v3()).toArray(), [0, s * 0.6, 0], [0.034, 0.034, 0.018], METAL));
  }
  if (w.kataginu) { const c = dyed(w.cloakColor ?? w.trim); for (const s of [-1, 1]) { b.add(CHEST, sheet(5, 6, (u, v, out) => { out.set(s * (0.06 + v * 0.34), 0.905 - v * v * 0.05 - Math.abs(u - 0.5) * 0.03, (0.5 - u) * (0.23 - v * 0.05)); }, lit(c, 1.04), { gloss: 0.3, weave: { kind: "bars", u: 3, v: 1, ink: lit(c, 0.8) } })); strap(CHEST, [[s * 0.75, 0.87], [s * 0.42, 0.74], [s * 0.2, 0.56]], 0.075, 0.014, c, { lift: 0.02, steps: 8, gloss: 0.3 }); } }
  if (swathed) {
    const c = w.drape === "cloth" ? dyed(w.drapeColor ?? w.trim) : new THREE.Color(w.quality && w.quality > 0 ? "#e9e1cf" : "#d8ccb2"), purple = new THREE.Color("#7a1f52"), edging = w.drape === "praetexta" ? purple : w.drape === "cloth" ? trim : lit(c, 0.86);
    // Up from the right hip, over the left shoulder and down the back, in a fan of folds.
    for (let i = 0; i < 6; i++) strap(CHEST, [[-1.5 - i * 0.05, 0.46 + i * 0.018], [-0.75, 0.5 + i * 0.03], [0.1, 0.62 + i * 0.03], [0.85, 0.77 + i * 0.016], [1.5 + i * 0.06, 0.868 + i * 0.004], [2.5, 0.8 - i * 0.02], [PI + 0.6, 0.6 - i * 0.02], [PI + 1.3, 0.48 + i * 0.01]], 0.05, 0.022, i % 2 ? c : lit(c, 0.93), { lift: 0.018 + i * 0.004, steps: 24, gloss: cloth });
    strap(CHEST, [[-1.5, 0.435], [-0.75, 0.47], [0.1, 0.585], [0.85, 0.74], [1.5, 0.862], [2.5, 0.79]], 0.014, 0.018, edging, { lift: 0.034, steps: 20 });
    b.add(CHEST, sheet(8, 9, (u, v, out) => { const az = 1.25 + u * 0.75; out.set(Math.sin(az) * (0.25 + v * 0.09) * wide, 0.86 - v * 0.62, Math.cos(az) * 0.2 + 0.1 * v + 0.012 * Math.cos(u * 18)); }, (u) => lit(c, 0.9 + 0.12 * Math.cos(u * 18)), { gloss: cloth, weave: w.drape === "cloth" ? band(3, 8) : undefined }), bending(CHEST, HEM, 0.7, 0.2));
  }
  if (w.shroud) b.add(HEAD, sheet(36, 16, (u, v, out) => { const az = PI + (u - 0.5) * (PI * 2 - 1.5 * (1 - v)), y = 1.57 - v * 1.5, r = (v < 0.32 ? 0.42 * Math.sin((v / 0.32) * PI / 2) : 0.42 - 0.07 * bump(v, 0.46, 0.09) + Math.max(0, v - 0.5) * 0.13) + Math.cos(az * 9) * 0.014 * v; out.set(Math.sin(az) * r, y, Math.cos(az) * r * 0.93); }, (u, v) => lit(dyed(w.cloakColor ?? w.color), 1.04 - 0.2 * v * (0.5 - 0.5 * Math.cos(u * PI * 18))), { gloss: silk ? 0.3 : 0.1 }), (_x, y) => (y > 0.92 ? [[HEAD, 1]] : y > 0.6 ? [[HEAD, (y - 0.6) / 0.32], [CHEST, 1 - (y - 0.6) / 0.32]] : [[CHEST, y / 0.6], [HEM, 1 - y / 0.6]]));

  // At the neck.
  if (w.necklace) {
    const material = a.adornment?.metal ?? "gold", gloss = finish(a);
    const mount = new THREE.Color(metals[material]);
    const k = w.neckStyle ?? "beads", bright = [new THREE.Color("#e14428"), mount, dyed("#0aab9e"), new THREE.Color("#fff0cd")];
    const row = (y: number, n: number, r: number, wide2 = 1.05, c?: THREE.Color) => { for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * 2 - 1, p = torso(t * wide2, y + 0.075 * t * t, 0.025, v3()), bead = c ?? bright[Math.abs(i - Math.floor(n / 2)) % 4]; b.add(CHEST, part(ball(9, 7), lit(bead, 0.85), p.toArray(), [0, 0, 0], r * (1 + 0.2 * bump(t, 0, 0.22)), bead === mount ? gloss : FRAYLESS.gem, lit(bead, 1.2))); } };
    if (k === "beads") row(0.759, 11, 0.025); else if (k === "strings") for (let i = 0; i < 3; i++) row(0.79 - i * 0.048, 10 + i * 2, 0.018, 1.05, bright[i]);
    else if (k === "collar") for (let i = 0; i < 4; i++) b.add(CHEST, strand(28, 4, (t, l) => { const az = t * PI * 2, y = 0.878 - i * 0.03; torso(az, y, 0.012, l.p); l.o.copy(torso(az, y, 0.1, v3()).sub(l.p)).setY(0.8).normalize(); l.w = 0.019; l.h = 0.012; }, bright[i], { gloss: i === 1 ? gloss : FRAYLESS.gem, closed: true, weave: { kind: "bars", u: 1, v: 30, ink: bright[(i + 1) % 4] } }));
    else if (k === "torc") b.add(CHEST, strand(20, 6, (t, l) => { const az = 0.35 + t * (PI * 2 - 0.7); l.p.set(Math.sin(az) * 0.145, 0.87 - 0.02 * Math.cos(az), Math.cos(az) * 0.135); l.o.set(Math.sin(az), 0.4, Math.cos(az)).normalize(); l.w = l.h = 0.02 + 0.012 * Math.abs(t * 2 - 1) ** 8; }, GOLD, { gloss: METAL }));
    else if (k === "rings") for (let i = 0; i < 4; i++) b.add(CHEST, part(ring(0.14, 22), GOLD, [0, 0.872 + i * 0.024, 0], [PI / 2, 0, 0], [0.118 - i * 0.006, 0.112 - i * 0.006, 0.11], METAL));
    else {
      b.add(CHEST, strand(16, 5, (t, l) => {
        const q = t * 2 - 1;
        torso(q, 0.733 + 0.117 * q * q, 0.047, l.p);
        l.o.set(0, 0.2, 1).normalize(); l.w = l.h = 0.009;
      }, k === "chain" ? mount : new THREE.Color("#4a2e22"), { gloss: k === "chain" ? gloss : LEATHER }));
      const p = torso(0, 0.703, 0.062, v3());
      b.add(CHEST, part(ball(14, 10), mount, p.toArray(), [0, 0, 0], [0.054, 0.064, 0.022], gloss));
      if (gloss === METAL) {
        b.add(CHEST, stone("#04a59a", p.setZ(p.z + 0.021).toArray(), [0.038, 0.047, 0.024]));
        b.add(CHEST, part(ring(0.14, 16), mount, p.toArray(), [0, 0, 0], [0.042, 0.05, 0.047], gloss));
      } else {
        // A pierced pendant hung directly from its cord.
        b.add(CHEST, part(ball(7, 5), new THREE.Color("#503526"), [p.x, p.y + 0.036, p.z + 0.019], [0, 0, 0], 0.009, LEATHER));
      }
    }
  }
  const nk = w.neckwear ?? "none", white = new THREE.Color("#e4dbc7");
  if (nk === "ruff") for (const [y, r] of [[0.905, 0.235], [0.878, 0.22]]) b.add(CHEST, sheet(72, 2, (u, v, out) => { const az = u * PI * 2, q = 0.1 + v * (r - 0.1); out.set(Math.sin(az) * q, y + Math.cos(az * 18) * 0.021 * v + 0.008, Math.cos(az) * q); }, (u) => lit(white, 0.86 + 0.14 * Math.cos(u * PI * 36)), { gloss: CLOTH, closed: true }));
  if (nk === "falling-band") for (const s of [-1, 1]) strap(CHEST, [[s * PI * 0.98, 0.89], [s * 1.6, 0.885], [s * 0.6, 0.845], [s * 0.14, 0.8]], 0.062, 0.016, white, { lift: 0.018, steps: 12 });
  if (nk === "cravat") { b.add(CHEST, part(ring(0.3, 20), white, [0, 0.892, 0.004], [PI / 2, 0, 0], [0.115, 0.108, 0.13], CLOTH)); for (let i = 0; i < 3; i++) b.add(CHEST, part(ball(11, 8), lit(white, 1 - i * 0.05), torso(0, 0.835 - i * 0.05, 0.024 - i * 0.004, v3()).toArray(), [0, 0, 0], [0.056 - i * 0.008, 0.04, 0.022], CLOTH)); }
  if (nk === "necktie") { b.add(CHEST, part(ball(9, 7), trim, torso(0, 0.852, 0.03, v3()).toArray(), [0, 0, 0], [0.026, 0.022, 0.018], 0.35)); strap(CHEST, [[0, 0.845], [0, 0.7], [0, 0.545]], 0.034, 0.013, trim, { lift: 0.018, weave: { kind: "chevron", u: 1, v: 6, ink: against(trim, dyed("#f0d8a0")) }, steps: 6, gloss: 0.35 }); for (const s of [-1, 1]) strap(CHEST, [[s * 1.5, 0.897], [s * 0.6, 0.888], [s * 0.2, 0.83]], 0.027, 0.014, white, { lift: 0.02, steps: 6, taper: 0.4 }); }
  if (nk === "bow-tie") { for (const s of [-1, 1]) b.add(CHEST, part(ball(10, 7), trim, torso(s * 0.32, 0.853, 0.03, v3()).toArray(), [0, 0, s * 0.1], [0.044, 0.032, 0.018], 0.35)); b.add(CHEST, part(ball(8, 6), lit(trim, 0.8), torso(0, 0.853, 0.036, v3()).toArray(), [0, 0, 0], 0.018, 0.35)); }
  if (nk === "neckerchief") { b.add(CHEST, part(ring(0.34, 20), "#de4430", [0, 0.888, 0.004], [PI / 2 - 0.14, 0, 0], [0.122, 0.115, 0.13], CLOTH)); b.add(CHEST, sheet(8, 4, (u, v, out) => { torso((u - 0.5) * 1.5 * (1 - v * 0.85), 0.868 - v * 0.13, 0.022, out); }, new THREE.Color("#de4430"), { gloss: CLOTH, weave: { kind: "dots", u: 7, v: 5, ink: white } })); }
  if (w.armour && w.armour !== "none") {
    const c = w.armourColor ? toy(w.armourColor, 1.1, 1.08) : new THREE.Color(w.armour === "quilted" ? "#c9b48a" : "#b9c3d1"), k = w.armour, plate: Weave | undefined = k === "mail" ? { kind: "mail", u: 34, v: 15, ink: lit(c, 0.34) } : k === "lamellar" ? { kind: "scale", u: 26, v: 9, ink: lit(c, 0.36) } : k === "quilted" ? { kind: "diamond", u: 12, v: 5, ink: lit(c, 0.72) } : undefined;
    wrapped(CHEST, 0.865, 0.47, 0.022, c, { gloss: k === "quilted" ? CLOTH : k === "cuirass" ? METAL : 0.75, weave: plate }); b.add(CHEST, part(ring(0.13, 26), k === "quilted" ? trim : GOLD, [0, 0.872, 0], [PI / 2 - 0.05, 0, 0], [0.145 * wide, 0.13, 0.16], METAL));
    if (k === "cuirass") { for (const s of [-1, 1]) { b.add(CHEST, part(ball(14, 10), c, torso(s * 0.42, 0.735, 0.006, v3()).toArray(), [0, s * 0.4, 0], [0.085, 0.058, 0.032], METAL)); strap(CHEST, [[s * 0.3, 0.82], [s * 0.8, 0.875], [s * 1.7, 0.888], [s * 2.6, 0.84]], 0.034, 0.018, lit(c, 0.92), { lift: 0.026, gloss: METAL, steps: 8 }); } for (let i = 0; i < 2; i++) for (const s of [-1, 1]) b.add(CHEST, part(ball(10, 8), c, torso(s * 0.17, 0.635 - i * 0.065, 0.014, v3()).toArray(), [0, 0, 0], [0.036, 0.03, 0.018], METAL)); }
    if (k !== "mail" && k !== "quilted") for (let i = 0; i < 16; i++) { const az = ((i + 0.5) / 16) * PI * 2, x = Math.sin(az), z = Math.cos(az); b.add(HIPS, part(block(0.062, 0.17, 0.016, 0.35), k === "lamellar" ? c : i % 2 ? "#8a4a28" : "#a35a30", [x * 0.262 * wide, 0.395, z * 0.262 * wide * deep], [-0.2 * z, az, 0], 1, LEATHER), skirtBlend(0.5, 0.29, 0.55)); if (k === "cuirass") b.add(HIPS, part(ball(7, 5), GOLD, [x * 0.292 * wide, 0.33, z * 0.292 * wide * deep], [0, 0, 0], 0.0135, METAL), skirtBlend(0.5, 0.29, 0.55)); }
    if (k !== "mail") for (const [s, arm] of [[1, ARM_L], [-1, ARM_R]]) for (let i = 0; i < 2; i++) b.add(arm, part(ball(14, 9), i ? lit(c, 0.85) : c, [s * (0.215 + offset + i * 0.018), 0.79 - i * 0.042, 0], [0, 0, s * -0.55], [0.1 - i * 0.006, 0.05, 0.1], k === "quilted" ? CLOTH : METAL));
  }

  // What they carry about them.
  const hide = new THREE.Color("#7d4f2e");
  if (w.bag === "satchel") { strap(CHEST, [[1.9, 0.5], [1.0, 0.6], [0.1, 0.735], [-0.75, 0.86], [-1.7, 0.885], [-2.6, 0.79], [-3.6, 0.6], [-4.3, 0.5]], 0.018, 0.012, lit(hide, 0.8), { lift: 0.022, gloss: LEATHER, steps: 24, weave: { kind: "saddle", u: 1, v: 40, ink: dyed("#dfb479") } }); const x = 0.265 * wide; b.add(HIPS, part(block(0.075, 0.15, 0.19, 0.35), hide, [x, 0.43, -0.01], [0, 0, 0.12], 1, LEATHER)); b.add(HIPS, part(block(0.03, 0.095, 0.2, 0.4), lit(hide, 0.76), [x + 0.036, 0.465, -0.01], [0, 0, 0.12], 1, LEATHER)); b.add(HIPS, part(ball(8, 6), GOLD, [x + 0.058, 0.43, -0.01], [0, 0, 0], [0.012, 0.018, 0.018], METAL)); }
  if (w.bag === "purse" || belt === "sash" && !w.bag && hash(seed, 5) > 0.4) {
    const x = -0.16 * wide, z = 0.185 * wide * deep + belly * 0.4 + 0.02, c = w.bag === "purse" ? hide : blend(trim, "#7a4526", 0.35);
    const loop = torso(-0.72, 0.56, 0.032, v3()), tie = v3(x, 0.475, z);
    b.add(HIPS, strand(5, 5, (t, l) => { l.p.lerpVectors(loop, tie, t); l.o.set(0, 0, 1); l.w = 0.013; l.h = 0.006; }, lit(c, 0.7), { gloss: LEATHER }), sit);
    b.add(HIPS, part(turned([[0, 0], [0.042, 0.008], [0.058, 0.045], [0.044, 0.082], [0.022, 0.098], [0.036, 0.118], [0, 0.112]], 14), c, [x, 0.375, z], [0.1, 0, 0.1], 1, LEATHER));
    b.add(HIPS, part(ring(0.3, 12), GOLD, [x - 0.008, 0.474, z + 0.01], [PI / 2, 0, 0], 0.025, METAL));
  }
  if (w.bag === "creel" || w.bag === "backpack") { const creel = w.bag === "creel", c = creel ? dyed("#c79a55") : dyed(w.trim); b.add(CHEST, sheet(24, 8, (u, v, out) => { const az = u * PI * 2, k = 0.8 + 0.2 * Math.cos(v * 2), n = 0.62; out.set(Math.sign(Math.sin(az)) * Math.abs(Math.sin(az)) ** n * 0.165 * k, 0.86 - v * 0.36, -0.29 + Math.sign(Math.cos(az)) * Math.abs(Math.cos(az)) ** n * 0.105 * k); }, c, { gloss: 0.2, closed: true, weave: creel ? { kind: "strip", u: 14, v: 8, ink: lit(c, 0.66) } : undefined })); b.add(CHEST, part(ball(16, 9), creel ? dyed("#7fb04a") : lit(c, 0.85), [0, 0.86, -0.29], [0, 0, 0], [0.15, 0.055, 0.1], 0.3)); for (const s of [-1, 1]) strap(CHEST, [[s * 2.5, 0.6], [s * 1.5, 0.66], [s * 0.72, 0.76], [s * 0.85, 0.862], [s * 2.0, 0.885]], 0.018, 0.013, lit(hide, 0.8), { lift: 0.02, gloss: LEATHER, steps: 14 }); }
  // The baby itself has a life of its own, in infant.ts; this is what ties it on.
  if (w.infant && (w.infantCarry ?? "back") === "back") for (const q of [1, -1]) strap(CHEST, [[q * 2.4, 0.63], [q * 1.5, 0.66], [q * 0.75, 0.7], [q * -0.05, 0.745], [q * -0.75, 0.83], [q * -1.6, 0.885], [q * -2.5, 0.84]], 0.034, 0.014, trim, { lift: q > 0 ? 0.02 : 0.026, steps: 18, weave: band(1, 12) });
  if (w.infant && w.infantCarry === "board") for (const q of [1, -1]) strap(CHEST, [[q * 2.5, 0.62], [q * 1.5, 0.66], [q * 0.72, 0.76], [q * 0.85, 0.862], [q * 2.0, 0.885]], 0.018, 0.013, lit(hide, 0.8), { lift: 0.02, gloss: LEATHER, steps: 14 });
  const hurt = a.hurt, linen = new THREE.Color("#ddd1b6"), blood = new THREE.Color("#7d322a");
  if (hurt === "sling") strap(CHEST, [[0.75, 0.6], [0.4, 0.68], [-0.1, 0.765], [-0.7, 0.852], [-1.7, 0.888], [-2.7, 0.87], [-3.6, 0.86], [-4.6, 0.8], [-5.2, 0.7]], 0.026, 0.012, linen, { lift: 0.03, steps: 24 });
  if (hurt === "ribs" && bareTop) for (let i = 0; i < 3; i++) strap(CHEST, Array.from({ length: 13 }, (_, k): [number, number] => [(k / 12) * PI * 2 - PI, 0.6 + i * 0.05 + 0.012 * Math.sin((k / 12) * PI * 2 + i * 2)]), 0.032, 0.01, lit(linen, 1 - i * 0.05), { lift: 0.014, steps: 28 });
  if (w.sidearm && w.sidearm !== "none") {
    const k = w.sidearm, long2 = k === "dagger" || k === "kris" ? 0.27 : k === "katana" ? 0.66 : 0.58, curve = k === "sabre" ? 0.1 : k === "katana" ? 0.05 : 0, x = 0.232 * wide, sheath = k === "katana" ? new THREE.Color("#2a2030") : new THREE.Color("#6d2f28");
    b.add(HIPS, strand(9, 7, (t, l) => { l.p.set(x + 0.02, 0.51 - t * long2 * 0.42 + curve * Math.sin(t * PI) * -1, 0.1 - t * long2 * 0.92); l.o.set(1, 0, 0); l.w = 0.026 * (1 - t * 0.35); l.h = 0.018; }, sheath, { gloss: 0.7 })); b.add(HIPS, part(ball(9, 7), GOLD, [x + 0.02, 0.51 - long2 * 0.42, 0.1 - long2 * 0.92], [0, 0, 0], 0.024, METAL));
    b.add(HIPS, strand(6, 7, (t, l) => { l.p.set(x + 0.02, 0.515 + t * 0.055, 0.115 + t * 0.13); l.o.set(1, 0, 0); l.w = l.h = 0.0165; }, k === "katana" ? new THREE.Color("#e9dcc0") : new THREE.Color("#3a2430"), { gloss: 0.4, weave: { kind: "diamond", u: 1, v: 5, ink: new THREE.Color("#2a2030") } })); b.add(HIPS, part(ball(12, 7), GOLD, [x + 0.02, 0.513, 0.113], [0.4, 0, 0], k === "katana" ? [0.038, 0.038, 0.012] : [0.018, 0.062, 0.014], METAL)); b.add(HIPS, part(ball(9, 7), GOLD, [x + 0.02, 0.575, 0.252], [0, 0, 0], 0.022, METAL));
  }

  // Limbs.
  const sleeves = bareTop || strapless || (w.sleeves ?? "none") === "none" ? 0 : w.sleeves === "short" ? 1 : w.sleeves === "loose" || g === "open-robe" && !child || g === "gown" ? 3 : 2, guard = w.wrist ?? "none";
  for (const [s, arm, hand, palm, leg, shin, sock] of [[1, ARM_L, HAND_L, PALM_L, LEG_L, SHIN_L, FOOT_L], [-1, ARM_R, HAND_R, PALM_R, LEG_R, SHIN_R, FOOT_R]]) {
    const gone = hurt === "empty-sleeve" && s > 0, peg = hurt === "peg" && s > 0;
    const firstArm = b.parts.length;
    const line = along([v3(s * 0.147, 0.836, 0), v3(s * 0.216, 0.775, 0), v3(s * 0.25, 0.65, 0), v3(s * 0.272, 0.51, 0.002)]), fold = bending(arm, hand, 0.68, 0.6), limb = (from: number, to: number, r: (t: number) => number, c: THREE.Color | ((t: number) => THREE.Color), o: { gloss?: number; weave?: Weave; steps?: number; drop?: number } = {}) => b.add(arm, strand(o.steps ?? 8, 10, (t, l) => {
      line(from + (to - from) * t, l.p);
      l.o.set(0, 0, 1);
      // Round the sleeve cap into the torso, even on broad shoulders.
      const cap = from <= 0 ? 1 - smooth(0, 0.18, t) : 0;
      l.p.x -= s * 0.071 * cap; l.p.y -= 0.023 * cap;
      l.w = r(t) * (1 + (limbSize - 1) * (1 - t * 0.84)) * (1 - 0.74 * cap);
      l.h = l.w * (1 + (o.drop ?? 0) * t);
    }, c, { gloss: o.gloss ?? cloth, weave: o.weave, closed: true }), fold);
    if (sleeves < 2) limb(0, gone ? 0.56 : 1, (t) => (0.071 - t * 0.012 + 0.006 * bump(t, 0.25, 0.2)) * (gone ? Math.sqrt(Math.max(0, 1 - t ** 8)) : 1), skin, { gloss: SKIN });
    if (sleeves === 1) { limb(-0.02, 0.44, (t) => 0.082 + 0.018 * t, (t) => lit(body, 1.02 - 0.1 * t), { weave: motif && { ...motif, u: 4, v: 1.5 } }); limb(0.38, 0.45, () => 0.099, pattern || !poor ? trim : lit(body, 0.82), { gloss: 0.25, steps: 2, weave: band(11) }); }
    if (sleeves > 1) {
      const bell = sleeves === 3, bent = (t: number) => (2 * Math.abs(Math.cos(t * 17)) ** 0.8 - 1) * bump(t, 0.55, bell ? 0.16 : 0.24), r = (t: number) => (bell ? 0.08 + 0.062 * t ** 1.7 : 0.081 - 0.013 * t) + 0.0065 * bent(t), end = bell ? 0.93 : 0.97, cuff = w.wrist === "cuffs" ? 0.19 : pattern ? (bell ? 0.15 : 0.085) : bell ? 0.126 : 0.066, edged = pattern || !poor ? against(body, trim) : lit(body, 0.82);
      limb(-0.02, end, gone ? (t) => r(t) * (1 - 0.5 * smooth(0.4, 0.62, t)) : r, (t) => lit(folded(body, 1 - (1 - bent(t)) * bump(t, 0.55, 0.3), 1.03), 1 - 0.17 * t), { weave: motif && { ...motif, u: 6, v: 4 }, drop: bell ? 0.32 : 0, steps: 16 });
      if (!gone) limb(end - cuff, end + 0.012, (t) => r(1 - (1 - t) * cuff) * 1.045 + (w.wrist === "cuffs" ? 0.018 : 0), (t) => lit(edged, 0.66 + 0.54 * Math.sin(t * PI)), { gloss: 0.25, steps: 3, weave: band(bell ? 11 : 8), drop: bell ? 0.3 : 0 });
      limb(end + 0.004, end + 0.014, (t) => (r(1) * 1.05) * (1 - t * 0.98), lit(bell ? inner : body, 0.42), { steps: 2, gloss: 0, drop: bell ? 0.3 : 0 });
      if (rich && !gone) b.add(hand, part(ring(0.1, 18), piping, line(end + 0.012, v3()).toArray(), [PI / 2, s * 0.14, 0], [r(1) * 1.07, r(1) * 1.07 * (bell ? 1.32 : 1), 0.09], pipe));
    }
    if (!gone && sleeves === 3) limb(0.79, 1, () => 0.059, skin, { gloss: SKIN, steps: 3 });
    if (!gone && guard === "ruffles") b.add(hand, sheet(30, 2, (u, v, out) => { const az = u * PI * 2, q = 0.058 + v * 0.05; out.set(s * 0.278 + Math.sin(az) * q, 0.51 - v * 0.035 + Math.cos(az * 8) * 0.012 * v, Math.cos(az) * q); }, white, { gloss: CLOTH, closed: true }));
    if (!gone && guard === "bangles") for (let i = 0; i < 3; i++) b.add(hand, part(ring(0.17, 16), i === 1 ? dyed("#d8402e") : GOLD, [s * (0.266 - i * 0.003), 0.545 + i * 0.027, 0], [PI / 2, s * 0.12, 0], 0.062, METAL));
    if (!gone && guard === "sleeve-guards") limb(0.55, 0.96, () => 0.083, new THREE.Color("#2a2530"), { gloss: 0.3, steps: 4 });
    if (hurt === "arm" && s > 0) { limb(0.2, 0.44, (t) => 0.099 + 0.004 * Math.cos(t * 19), linen, { steps: 9, gloss: CLOTH }); b.add(arm, part(ball(9, 6), blood, [0.318, 0.728, 0.03], [0, 0.9, 0.3], [0.024, 0.03, 0.012], CLOTH)); }
    if (hurt === "sling" && s > 0) limb(0.44, 0.99, (t) => (sleeves === 3 ? 0.142 : 0.104) + 0.022 * Math.sin(t * PI), (t) => lit(linen, 0.94 + 0.08 * Math.cos(t * 14)), { steps: 9, gloss: CLOTH, drop: 0.12 });
    if (hurt === "leper" || hurt === "hand" && s < 0) { b.add(palm, part(ball(14, 10), linen, [s * 0.281, 0.448, 0.004], [0, 0, s * 0.1], [0.075, 0.083, 0.08], CLOTH)); for (let i = 0; i < 3; i++) b.add(palm, part(ring(0.16, 16), lit(linen, i % 2 ? 0.9 : 1), [s * 0.28, 0.42 + i * 0.034, 0.004], [PI / 2 + (i - 1) * 0.3, 0, s * 0.1], [0.07, 0.074, 0.1], CLOTH)); }
    else if (!gone) {
      // Four curled fingertips, the short one slightly inset. Keep the grip
      // against the same palm joint for tools, handles and a carried baby.
      b.add(palm, part(ball(14, 10), skin, [s * 0.28, 0.46, 0.002], [0, 0, s * 0.1], [0.056, 0.068, 0.071], SKIN));
      const blush = blend(skin, "#bb4e37", 0.095);
      for (let i = 0; i < 4; i++) {
        const z = 0.052 - i * 0.032, y = 0.419 + (i === 3 ? 0.011 : i === 1 ? -0.004 : 0);
        b.add(palm, part(ball(8, 6), blush, [s * 0.293, y, z], [-0.06, 0, -s * 0.54], [0.033, 0.042, 0.019], SKIN));
      }
      b.add(palm, part(ball(9, 7), skin, [s * 0.244, 0.459, 0.058], [0.58, 0, s * 0.21], [0.027, 0.048, 0.026], SKIN));
    }
    for (let i = firstArm; i < b.parts.length; i++) b.parts[i].translate(s * offset, 0, 0);

    const loose = legs === "wide" || legs === "sarong", x = s * 0.098 * stance, bl = bending(leg, shin, 0.27, 0.185), shoe = w.footwear ?? "none", boots = shoe === "boots", bareLeg = legs === "none" || legs === "sarong" && long;
    const pants = legs === "jeans" ? dyed("#3f63a0") : lower, tubeLeg = (y0: number, y1: number, r: (t: number) => number, c: THREE.Color | ((u: number, v: number) => THREE.Color), o: { gloss?: number; weave?: Weave } = {}) => b.add(leg, sheet(14, 7, (u, v, out) => { const az = u * PI * 2, y = y0 + (y1 - y0) * v;
      const muscleTone = 1 + (limbSize - 1) * smooth(0.065, 0.3, y) - (g === "tunic" ? 0.12 * smooth(0.16, 0.28, y) : 0);
      const q = r(v) * muscleTone * (1 + 0.074 * bump(y, 0.17, 0.036) - 0.052 * bump(y, 0.222, 0.02)); out.set(x + Math.sin(az) * q, y0 + (y1 - y0) * v, Math.cos(az) * q); }, c, { gloss: o.gloss ?? CLOTH, closed: true, weave: o.weave }), bl);
    tubeLeg(0.36, peg ? 0.2 : 0.06, (t) => 0.078 - 0.018 * t, bareLeg || legs === "shorts" || legs === "breeches" ? (legs === "breeches" ? new THREE.Color("#f7f0e2") : skin) : pants, { gloss: bareLeg ? SKIN : CLOTH, weave: legs === "fishnet" ? { kind: "diamond", u: 5, v: 9, ink: new THREE.Color("#2a2430") } : undefined });
    if (!bareLeg && legs !== "hose" && legs !== "fishnet") {
      const end = peg || legs === "shorts" ? 0.22 : legs === "breeches" ? 0.185 : loose ? 0.1 : boots ? 0.17 : 0.075, r = (t: number) => (loose ? 0.1 + 0.05 * Math.sin(t * 2.5) - 0.012 * t : legs === "breeches" ? 0.092 + 0.02 * Math.sin(t * 3) : 0.09 - 0.006 * t);
      tubeLeg(0.4, end, r, (u, v) => folded(pants, Math.cos(u * PI * 10 + v * 3) * 0.7 + 0.5 * Math.cos(v * 26) * bump(v, 0.7, 0.3), 0.6)); if (legs !== "wrapped") b.add(shin, part(ring(0.16, 16), loose || legs === "breeches" ? trim : lit(pants, 0.8), [x, end + 0.006, 0], [PI / 2, 0, 0], [r(1) * 1.0, r(1) * 1.0, 0.11], 0.25));
      if (legs === "wrapped" && !peg) b.add(leg, strand(34, 5, (t, l) => { const az = t * PI * 9; l.p.set(x + Math.sin(az) * 0.082, 0.27 - t * 0.19, Math.cos(az) * 0.082); l.o.set(Math.sin(az), 0, Math.cos(az)); l.w = 0.0135; l.h = 0.01; }, blend(pants, "#f0e0bc", 0.6), { gloss: CLOTH }), bl);
    }
    const wood = new THREE.Color("#c79a5c"), leather = { sandals: "#a5713e", clogs: "#dbad66", geta: "#c79a5c", paduka: "#b98a52", sneakers: "#f6f4ee", moccasins: "#c08a50" }[shoe as string] ?? "#6a3f28", upper = shoe === "slippers" ? trim : new THREE.Color(leather), sole = lit(upper, 0.5), fx = s * 0.1 * stance, bareFoot = /^(none|sandals|geta|paduka)$/.test(shoe), toe = shoe === "slippers" ? 0.04 : 0;
    const foot = (g2: THREE.BufferGeometry, c: THREE.Color | string, at: [number, number, number], size: number | [number, number, number], gloss: number, turn: [number, number, number] = [0, 0, 0]) => peg || b.add(sock, part(g2, c, [fx + at[0], at[1], at[2]], [turn[0], s * 0.12 + turn[1], turn[2]], size, gloss));
    if (bareFoot) { foot(ball(14, 9), skin, [0, 0.058, 0.04], [0.074, 0.05, 0.125], SKIN); for (let i = 0; i < 3; i++) foot(ball(7, 5), skin, [(i - 1) * 0.034, 0.043, 0.155], [0.022, 0.022, 0.024], SKIN); }
    else { foot(ball(16, 10), upper, [0, 0.066, 0.045], [0.09, 0.062, 0.142 + toe * 0.4], shoe === "moccasins" ? 0.2 : LEATHER); if (toe) foot(ball(9, 7), upper, [0, 0.092, 0.195], [0.03, 0.036, 0.034], 0.35); }
    foot(block(0.175, 0.03, 0.3, 0.45), shoe === "sneakers" ? "#e6e2d8" : bareFoot && shoe === "none" ? skin : bareFoot ? upper : sole, [0, shoe === "none" ? 0.024 : 0.018, 0.042], shoe === "none" ? [0.7, 0.4, 0.85] : 1, 0.3);
    if (shoe === "sandals") for (const [z, y, q] of [[0.09, 0.083, 0.078], [0.0, 0.1, 0.07]]) foot(ring(0.17, 14), upper, [0, y - 0.05, z], [q, q * 0.78, 0.09], LEATHER, [0.1, 0, 0]);
    if (shoe === "geta" || shoe === "paduka") { for (const z of [-0.02, 0.1]) foot(block(0.16, 0.045, 0.035, 0.2), lit(wood, 0.8), [0, -0.008, z], 1, 0.2); foot(ring(0.16, 12), "#b8332e", [0, 0.06, 0.08], [0.066, 0.055, 0.08], 0.3, [0.3, 0, 0]); }
    if (shoe === "shoes" || shoe === "sneakers") { foot(ball(9, 6), shoe === "sneakers" ? trim : GOLD, [0, 0.118, 0.1], [0.026, 0.012, 0.02], shoe === "sneakers" ? 0.3 : METAL, [0.5, 0, 0]); foot(ring(0.2, 14), lit(upper, 0.8), [0, 0.1, -0.012], [0.07, 0.07, 0.08], LEATHER, [PI / 2, 0, 0]); }
    if (peg) { b.add(shin, part(turned([[0, 0.005], [0.024, 0.005], [0.026, 0.03], [0.021, 0.05], [0.036, 0.15], [0.07, 0.19], [0.082, 0.235], [0.07, 0.236]], 14), "#8d6038", [x, 0, 0], [0, 0, 0], 1, 0.35)); for (const y of [0.205, 0.226]) b.add(shin, part(ring(0.1, 16), "#5c3b24", [x, y, 0], [PI / 2, 0, 0], 0.081, LEATHER)); }
    if (hurt === "splint" && s > 0) { for (const [dx, dz] of [[0.112, 0], [-0.112, 0], [0, 0.114]]) b.add(shin, part(block(dx ? 0.02 : 0.05, 0.24, dx ? 0.05 : 0.02, 0.25), "#a97a4b", [x + dx, 0.2, dz], [0, 0, 0], 1, 0.3)); for (const y of [0.115, 0.2, 0.29]) b.add(shin, part(ring(0.2, 18), linen, [x, y, 0], [PI / 2, 0, 0], [0.112, 0.112, 0.12], CLOTH)); }
    if (boots && !peg) { b.add(shin, sheet(16, 4, (u, v, out) => { const az = u * PI * 2, q = 0.103 - 0.018 * Math.sin(v * PI * 0.9) - 0.006 * v; out.set(x + Math.sin(az) * q, 0.245 - v * 0.17, Math.cos(az) * q); }, upper, { gloss: LEATHER, closed: true })); b.add(shin, part(ring(0.2, 18), lit(upper, 1.35), [x, 0.238, 0], [PI / 2, 0, 0], [0.1, 0.1, 0.13], 0.4)); if (fine) b.add(shin, part(ring(0.09, 18), GOLD, [x, 0.21, 0], [PI / 2, 0, 0], [0.101, 0.101, 0.12], METAL)); }
    if (w.shield && w.shield !== "none" && s > 0) {
      const c = dyed(w.shieldColor ?? "#b0402f"), tall = w.shield === "tall", H = tall ? 0.4 : 0.27, W = tall ? 0.25 : 0.27, mark: Weave | undefined = w.shieldMark && w.shieldMark !== "none" && w.shieldMark !== "rim" ? { kind: w.shieldMark === "chevron" || w.shieldMark === "lambda" ? "chevron" : w.shieldMark === "bands" ? "stripes" : w.shieldMark === "cross" ? "plaid" : "floral", u: 1, v: w.shieldMark === "bands" ? 3 : 1, ink: against(c, GOLD) } : undefined, n = tall ? 0.45 : 1, at = v3(0.37, tall ? 0.52 : 0.6, 0.05);
      const g2 = sheet(tall ? 10 : 14, tall ? 10 : 14, (u, v, out) => { const p = u * 2 - 1, q = v * 2 - 1, k = tall ? 1 : Math.max(Math.abs(p), Math.abs(q)) / Math.max(1e-6, Math.hypot(p, q)); out.set(p * k * W, -q * k * H, (1 - (p * k) ** 2) * 0.07 + (tall ? 0 : (1 - (q * k) ** 2) * 0.03)); }, c, { gloss: 0.5, weave: mark }); b.add(hand, g2.rotateY(1.0).translate(at.x, at.y, at.z));
      b.add(hand, strand(36, 6, (t, l) => { const az = t * PI * 2, q = Math.sin(az), k = Math.cos(az), px = Math.sign(q) * Math.abs(q) ** n * W, py = Math.sign(k) * Math.abs(k) ** n * H; l.p.set(px, py, (1 - (px / W) ** 2) * 0.07); l.o.set(0, 0, 1); l.w = l.h = 0.017; }, w.shieldMark === "rim" || fine ? GOLD : lit(c, 0.6), { gloss: METAL, closed: true }).rotateY(1.0).translate(at.x, at.y, at.z)); b.add(hand, part(ball(14, 10), GOLD, [at.x + 0.075, at.y, at.z + 0.05], [0, 1.0, 0], [0.068, 0.068, 0.05], METAL));
    }
  }
  if (w.headLoad && w.headLoad !== "none") {
    const y = 1.56; b.add(HEAD, part(ring(0.38, 20), trim, [0, y - 0.01, -0.01], [PI / 2, 0, 0], [0.12, 0.12, 0.14], CLOTH));
    if (w.headLoad === "jar") { b.add(HEAD, part(turned([[0, 0], [0.1, 0.01], [0.2, 0.12], [0.205, 0.2], [0.13, 0.32], [0.09, 0.36], [0.095, 0.4], [0.13, 0.43], [0.125, 0.45], [0.08, 0.42]], 24), dyed("#c8683a"), [0, y + 0.02, 0], [0, 0, 0], 1, 0.5)); b.add(HEAD, sheet(26, 1, (u, v, out) => { const az = u * PI * 2; out.set(Math.sin(az) * 0.209, y + 0.235 - v * 0.09, Math.cos(az) * 0.209); }, dyed("#f0d9a4"), { gloss: 0.4, closed: true, weave: { kind: "chevron", u: 18, v: 1, ink: new THREE.Color("#4a2430") } })); }
    else { b.add(HEAD, sheet(28, 5, (u, v, out) => { const az = u * PI * 2, r = 0.16 + 0.15 * (1 - v) ** 0.7; out.set(Math.sin(az) * r, y + 0.19 - v * 0.17, Math.cos(az) * r); }, dyed("#d2a35a"), { gloss: 0.15, closed: true, weave: { kind: "strip", u: 20, v: 5, ink: dyed("#a8752f") } })); for (let i = 0; i < 12; i++) { const t = i * 2.4, r = Math.sqrt(i / 12) * 0.22; b.add(HEAD, part(ball(10, 8), [dyed("#e05a2c"), dyed("#e8a93a"), dyed("#8fb53c")][i % 3], [Math.sin(t) * r, y + 0.2 + (1 - i / 12) * 0.06, Math.cos(t) * r], [0, 0, 0], 0.074, 0.7)); } }
  }
  plain(b.parts, stuffOf(w.material), poor ? 0.85 : fine ? 0 : 0.3); warmed(b.parts, 0, 0.8);
  const stature = 1.265 + (child ? -0.08 : (a.height ?? 0) * 0.081) + (woman ? -0.02 : 0.02);
  const scale = (child ? 0.62 + Math.max(0, Math.min(12, years)) * 0.018 : teen ? 0.9 : 1) * stature * (0.974 + hash(seed, 3) * 0.052);
  return { geo: join(b.parts), scale, skin, hair: hairs, offset, stance };
}
