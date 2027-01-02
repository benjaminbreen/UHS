import * as THREE from "three";
import type { CharacterAppearance } from "../../core/character";
import { ball as sphere, block, Build, cone, part, ring, tube, turned } from "./clay";
import { against, along, blend, dyed, FRAYLESS, lit, sheet, strand, type Weave } from "./cloth";
import { hash, seedOf } from "./pixels";

/** Which bones the head is hung on. */
export type HeadBones = Record<"HEAD" | "EYES" | "BROW_L" | "BROW_R" | "MOUTH" | "MAW" | "GLEE" | "HAT" | "HAIR", number>;
type V = THREE.Vector3;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const CROWN = v3(0, 1.18, 0), SKULL = v3(0.372, 0.345, 0.352);
const GOLD = new THREE.Color("#ffbc43"), INK = new THREE.Color("#1a1118");
const CLOTH = 0.16, SKIN = FRAYLESS.skin, HAIR_GLOSS = FRAYLESS.hair, METAL = FRAYLESS.metal, GEM = FRAYLESS.gem;
const ball = (w: number, h: number) => sphere(Math.max(6, Math.round(w * 0.78)), Math.max(4, Math.round(h * 0.76)));
const bump = (x: number, at: number, wide: number) => Math.exp(-(((x - at) / wide) ** 2));
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A direction from the middle of the head: `az` 0 is the face, `el` is up. */
const toward = (az: number, el: number) => v3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
const skull = (d: V, lift: number, out: V) => out.copy(d).multiply(SKULL).multiplyScalar(lift).add(CROWN);
export const metals: Record<string, string> = { gold: "#ffc14d", silver: "#d3ddea", copper: "#e58447", bone: "#fff1cb", shell: "#ffdcd0", jet: "#2a2430" };
/** Subtly rounded facets keep the silhouette legible on a small polished stone. */
const jewel = new THREE.OctahedronGeometry(1, 1);
const polish = jewel.attributes.normal.clone();
jewel.computeVertexNormals();
for (let i = 0; i < polish.count; i++) {
  const q = v3().fromBufferAttribute(jewel.attributes.normal, i).lerp(v3().fromBufferAttribute(polish, i), 0.46).normalize();
  jewel.attributes.normal.setXYZ(i, q.x, q.y, q.z);
}
export function stone(colour: THREE.Color | string, at: [number, number, number], size: [number, number, number]) {
  const c = new THREE.Color(colour);
  return part(jewel, lit(c, 1.35), at, [0.17, 0.31, 0], size, GEM, lit(c, 0.75));
}
export const finish = (a: CharacterAppearance) => a.adornment?.metal === "bone" ? 0.33 : a.adornment?.metal === "shell" || a.adornment?.metal === "jet" ? GEM : METAL;
/** Bends from the head into the hair's own bone between two heights. */
const bending = (upper: number, lower: number, from: number, to: number) => (_x: number, y: number): [number, number][] => { const k = Math.min(1, Math.max(0, (from - y) / (from - to))); return [[upper, 1 - k], [lower, k]]; };
/** The sheen on hair: its own colour, brighter and warmer. */
const sheen = (c: THREE.Color, k: number) => new THREE.Color(Math.min(1, c.r * (1 + 1.5 * k) + 0.045 * k), Math.min(1, c.g * (1 + 1.15 * k) + 0.022 * k), Math.min(1, c.b * (1 + 0.8 * k) + 0.012 * k));
const tint = (skin: THREE.Color, k: number) => new THREE.Color(Math.min(1, skin.r * (1 + 0.16 * k) + 0.05 * k), skin.g * (1 - 0.3 * k), skin.b * (1 - 0.3 * k));

/** Relatives share the fine proportions under the named traits. Stable across clothing, age and mood. */
function proportions(a: CharacterAppearance) {
  const family = seedOf(a.lineage ?? a.faceSeed ?? ""), own = seedOf(a.faceSeed ?? "");
  return (part: number) => (hash(family, part) - 0.5) * 1.38 + (hash(own, part) - 0.5) * 0.62;
}
/** The face's own shape: full cheeks low down, narrowing to the chin its owner has. */
function visage(a: CharacterAppearance, age: number, vary: ReturnType<typeof proportions>) {
  const mass = ((a.physique?.mass ?? 50) - 50) / 50, young = 1 - smooth(6, 22, age), mature = smooth(38, 84, age);
  const jaw = a.jaw, narrow = (jaw === "pointed" ? 0.36 : jaw === "small" ? 0.28 : jaw === "square" ? -0.16 : jaw === "soft" ? 0.02 : 0.16) + vary(1) * 0.12 - mass * 0.12;
  const chin = (a.face?.chin === "long" ? 0.041 : a.face?.chin === "short" ? -0.029 : 0) + 0.018 * vary(2) - 0.018 * young;
  const fullness = (a.head === "round" ? 0.03 : a.head === "long" ? 0.012 : 0.019) + mass * 0.012 + young * 0.015 - mature * 0.008;
  const cheekY = -0.305 + vary(3) * 0.095 - mature * 0.085, ridge = vary(4) * 0.032;
  return (d: V, out: V) => {
    skull(d, 1, out);
    const low = smooth(0.05, -0.95, d.y), front = Math.max(0, d.z);
    out.x *= 1 - narrow * low * low;
    out.y -= chin * smooth(-0.35, -0.9, d.y) * (0.48 + 0.52 * front);
    out.z += 0.016 * bump(d.y, -0.72, 0.26) * front;
    const cheek = bump(d.y, cheekY, 0.31) * bump(Math.abs(Math.atan2(d.x, d.z)), 0.85, 0.47) * fullness;
    out.x += Math.sign(d.x) * cheek; out.z += cheek * 0.7;
    out.z += ridge * bump(d.y, 0.32, 0.19) * front * front;
    return out;
  };
}
/** Puts something flat on the face, square to the skin there. */
function setter(b: Build, at: (d: V, out: V) => V) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), roll = new THREE.Quaternion();
  return (bone: number, g: THREE.BufferGeometry, az: number, el: number, lift: number, colour: THREE.Color | string, size: [number, number, number], gloss = SKIN, turn = 0) => {
    const p = at(toward(az, el), v3()), px = at(toward(az + 0.03, el), v3()).sub(p), py = at(toward(az, el + 0.03), v3()).sub(p), n = px.clone().cross(py).normalize(), up = py.normalize(), side = up.clone().cross(n).normalize();
    up.crossVectors(n, side);
    q.setFromRotationMatrix(m.makeBasis(side, up, n)).multiply(roll.setFromAxisAngle(v3(0, 0, 1), turn));
    const e = new THREE.Euler().setFromQuaternion(q);
    b.add(bone, part(g, colour, p.addScaledVector(n, lift).toArray(), [e.x, e.y, e.z], size, gloss));
  };
}
const happyEye = () => new THREE.TorusGeometry(0.034, 0.0085, 4, 8, 2.3).rotateZ(PI / 2 - 1.15).translate(0, -0.024, 0);

export function face(b: Build, B: HeadBones, a: CharacterAppearance, hair: THREE.Color, skin: THREE.Color, age: number) {
  const vary = proportions(a), at = visage(a, age, vary), put = setter(b, at);
  const w = a.wearing, woman = a.physique?.sex === "female", old = age > 58, f = a.face, make = w.makeup ?? "none", rouge = make === "rouge" || make === "whitened";
  const base = make === "whitened" || make === "rouge" ? blend(skin, "#fff4ea", make === "rouge" ? 0.5 : 0.82) : make === "ochre" ? blend(skin, "#b4452a", 0.55) : make === "goth" ? blend(skin, "#fff4f4", 0.5) : make === "ganguro" ? blend(skin, "#8a4a22", 0.5) : a.ill === "pale" ? blend(skin, "#e6e6da", 0.42) : skin;
  const fair = 0.61 + 0.39 * Math.min(1, base.g * 1.7), flush = tint(base, (a.ill === "fever" ? 1.5 : rouge ? 1.7 : 1) * fair), shadow = a.beard === "stubble" ? 0.42 : 0, dusk = blend(base, hair, 0.55), d = v3();
  const burn = a.injuryScar?.kind === "burn" ? { side: a.injuryScar.side, deep: tint(base, 1.68), pale: new THREE.Color("#f3ddd0") } : undefined;
  b.add(B.HEAD, sheet(40, 28, (u, v, out) => { const az = u * PI * 2 - PI, ph = v * PI; at(d.set(Math.sin(az) * Math.sin(ph), Math.cos(ph), Math.cos(az) * Math.sin(ph)), out); }, (u, v) => {
    const az = Math.abs(u * PI * 2 - PI), el = PI / 2 - v * PI, c = base.clone();
    // Weather and blood, not rouge: a little warmth over the cheekbones, shade in the sockets and under the jaw.
    c.lerp(flush, Math.min(1, (rouge || a.ill === "fever" ? 1.0 : 0.78) * bump(az, 0.64, 0.38) * bump(el, -0.17, 0.21) + 0.27 * bump(az, 0, 0.14) * bump(el, -0.16, 0.12)));
    c.multiplyScalar(1 - 0.13 * bump(az, 0.36, 0.24) * bump(el, 0.12, 0.14) - 0.17 * bump(az, 0, 0.13) * bump(el, -0.26, 0.08) - 0.22 * smooth(-0.6, -1.1, el) - (old ? 0.09 : 0) * bump(az, 0.52, 0.12) * bump(el, -0.3, 0.2));
    if (f?.detail === "weathered" || a.record?.sun) c.lerp(flush, (0.26 + (a.record?.sun ?? 0) * 0.17) * bump(el, -0.16, 0.29));
    if (burn) {
      const side = (u * PI * 2 - PI) * burn.side;
      const mark = bump(side, 0.68 + 0.07 * Math.sin(el * 19), 0.26) * bump(el, -0.24 + 0.085 * Math.cos(az * 16), 0.24);
      c.lerp(burn.deep, mark).lerp(burn.pale, mark * mark * 0.33);
    }
    if (shadow) c.lerp(dusk, shadow * smooth(1.45, 1.1, az) * smooth(-0.22, -0.42, el - 0.12 * bump(az, 0, 0.32)) * (1 - 0.85 * bump(az, 0, 0.14) * bump(el, -0.38, 0.06)));
    return c;
  }, { gloss: SKIN, closed: true }));
  // A single curved bridge merges into the tip. Width, projection and the direction of the tip are independent.
  const nose = f?.nose ?? "short", broadNose = nose === "broad" || nose === "flat", convex = nose === "aquiline" || nose === "hooked";
  const nw = (broadNose ? 0.061 : nose === "bulbous" ? 0.054 : nose === "narrow" ? 0.031 : 0.042) * (1 + vary(5) * 0.105);
  const reach = (nose === "flat" ? 0.027 : convex ? 0.065 : nose === "short" ? 0.035 : 0.048) * (1 + vary(6) * 0.13);
  const tip = (nose === "snub" ? -0.11 : nose === "hooked" ? -0.205 : convex || nose === "straight" ? -0.177 : -0.147) + vary(7) * 0.016;
  const rise = f?.noseBridge === "high" ? 0.016 : f?.noseBridge === "low" ? -0.012 : 0;
  b.add(B.HEAD, sheet(12, 11, (u, v, out) => {
    const x = 2 * u - 1, root = bump(v, 0.39, 0.24), point = bump(v, 0.78, nose === "bulbous" ? 0.22 : 0.18);
    const width = nw * ((broadNose ? 0.62 : 0.48) + 0.56 * point);
    const z = reach * point + root * (rise + (convex ? 0.037 : nose === "snub" || nose === "flat" ? 0.006 : 0.019));
    at(toward(x * width / SKULL.x, 0.16 + (tip - 0.16) * v / 0.78), out);
    out.z += z * Math.max(0, 1 - x * x) ** 1.4 - 0.004 - 0.022 * smooth(0.88, 1, v);
  }, (u, v) => lit(tint(base, 0.29 * fair * bump(v, 0.78, 0.19)), 1 + 0.085 * bump(u, 0.5, 0.19) - 0.19 * smooth(0.79, 1, v)), { gloss: SKIN }));
  for (const s of [-1, 1]) put(B.HEAD, ball(10, 7), s * nw * 2.04, tip - 0.018, 0.003, base, [nw * 0.38, 0.016, 0.018], SKIN);
  const shape = f?.eyeShape ?? "round", gap = (f?.eyeSpacing === "close" ? -0.052 : f?.eyeSpacing === "wide" ? 0.059 : 0) + vary(8) * 0.026;
  const size = (f?.eyeSize === "large" ? 1.09 : f?.eyeSize === "small" ? 0.86 : 1) * (age < 13 ? 1.03 : old ? 0.94 : 1);
  const tall = size * (shape === "round" ? 0.054 : shape === "almond" ? 0.042 : 0.029), broad = size * (shape === "round" ? 0.041 : 0.049);
  const iris = irisOf(a.eyeColor), kohl = make === "goth" || a.adornment?.marks === "kohl", EL = 0.031 + 0.045 * vary(9) - (age < 13 ? 0.028 : 0);
  const irisSize = a.eyeDetail?.irisSize === "large" ? 0.93 : 0.84, pupil = a.eyeDetail?.pupilSize === "large" ? 0.61 : 0.49;
  for (const s of [-1, 1]) {
    const az = s * (0.36 + gap), slant = s * ((shape === "round" ? 0.018 : 0.105) + 0.14 * vary(10)), sag = old || f?.detail === "lines" ? 0.35 : 0;
    const gaze = az + s * (a.eyeAlignment === "inward" ? -0.014 : a.eyeAlignment === "outward" ? 0.014 : 0);
    put(B.EYES, ball(14, 10), az, EL, 0.003, INK, [broad, tall, 0.016], 0.29, slant);
    put(B.EYES, ball(12, 9), gaze, EL - 0.011, 0.009, lit(iris, 1.63), [broad * irisSize, tall * 0.82, 0.014], 0.52, slant);
    put(B.EYES, ball(10, 8), gaze, EL + 0.015, 0.017, INK, [broad * pupil, tall * pupil, 0.01], 0.54);
    put(B.EYES, ball(8, 6), gaze - 0.036, EL + tall, 0.026, "#fffae7", [0.014 * size, 0.015 * size, 0.006], FRAYLESS.glint);
    const fold = f?.eyelid === "low-crease" ? 2.31 : 2.77;
    if (f?.eyelid !== "monolid") put(B.HEAD, ball(10, 6), az + s * 0.008, EL + tall * fold - sag * 0.03, 0, lit(base, 0.76), [broad * 1.24, 0.007 + sag * 0.012, 0.008], SKIN, slant - s * (0.08 + sag * 0.3));
    if (f?.epicanthus) put(B.HEAD, ball(9, 6), az - s * broad * 2.36, EL + tall * 1.1, 0.012, base, [0.011, tall * 0.67, 0.009], SKIN, -s * 0.53);
    if (woman || kohl) put(B.EYES, ball(10, 5), az + s * 0.038, EL + tall * 2.31, 0.011, INK, [broad * (kohl ? 1.26 : 1.07), kohl ? 0.012 : 0.008, 0.01], 0.3, slant + s * 0.08);
    if (kohl) put(B.EYES, ball(8, 5), az + s * 0.116, EL + 0.01, 0.006, INK, [0.022, 0.006, 0.008], 0.3, s * 0.12);
    if (sag || a.eyeDetail?.lowerLashes) put(B.EYES, ball(10, 5), az + s * 0.04, EL - tall * 2.82, 0.001, a.eyeDetail?.lowerLashes ? INK : lit(base, 0.78), [broad * 0.83, 0.006, 0.008], 0.3, s * 0.22);
    const brow = f?.brows ?? "straight", thick = brow === "heavy" ? 0.021 : woman ? 0.011 : 0.014, tone = a.hair === "bald" && !old ? blend(hair, skin, 0.25) : blend(hair, INK, 0.5);
    const bone = s > 0 ? B.BROW_L : B.BROW_R, height = EL + 0.244 + (tall - 0.05) * 1.1 + 0.036 * vary(11) + s * 0.019 * vary(12);
    const joined = a.browConnection === "joined", half = a.browConnection === "partial";
    const begin = joined ? -0.008 : Math.abs(az) - (half ? 0.255 : 0.161), end = Math.abs(az) + 0.229 + vary(13) * 0.032;
    b.add(bone, strand(10, 5, (t, l) => {
      const arch = (brow === "arched" ? 0.078 : brow === "heavy" ? 0.035 : 0.018) * Math.sin(PI * t);
      const rest = (a.restingPose?.inner ?? 0) * (1 - t) + (a.restingPose?.outer ?? 0) * t;
      const el = height + arch - 0.032 * rest - 0.043 * t * t + vary(14) * 0.044 * (t - 0.5);
      at(toward(s * (begin + (end - begin) * t), el), l.p);
      l.o.copy(l.p).sub(CROWN).normalize(); l.p.addScaledVector(l.o, 0.003);
      l.w = thick * (0.06 + Math.sin(PI * t) ** 0.58 + (joined ? 0.34 : 0.2) * (1 - t)); l.h = 0.008;
    }, tone, { gloss: HAIR_GLOSS }));
    // Ears, with the fold inside.
    const ear = lit(base, 0.97);
    if (!(COVERS.has(w.headwear) && w.headwear !== "wrap" && w.headwear !== "nemes" || w.shroud)) { b.add(B.HEAD, part(ball(12, 10), ear, [s * 0.374, 1.13, -0.012], [0, s * 0.35, s * 0.14], [0.043, 0.082, 0.062], SKIN)); b.add(B.HEAD, part(ball(8, 7), lit(base, 0.78), [s * 0.4, 1.135, 0.012], [0, s * 0.35, s * 0.14], [0.02, 0.05, 0.034], SKIN)); ornament(b, B, a, s); }
    b.add(B.GLEE, part(happyEye(), INK, [s * (0.121 + gap * 0.35), 1.186 + EL * 0.35, 0.341], [-0.02, s * 0.35, 0], 1, 0.4));
    // From the wing of the nose to the corner of the mouth, deeper with the years.
    if (age > 48 || f?.detail === "lines") put(B.HEAD, ball(8, 6), s * 0.2, -0.29, -0.003, lit(base, old ? 0.78 : 0.87), [0.007, 0.05, 0.008], SKIN, s * 0.42);
  }
  if (f?.detail === "freckles") for (let i = 0; i < 10; i++) put(B.HEAD, ball(6, 4), (i % 2 ? 1 : -1) * (0.36 + hash(i, 3) * 0.42), -0.2 - hash(i, 5) * 0.14, 0, lit(tint(base, 0.6), 0.75), [0.0075, 0.0065, 0.003], 0.3);
  if (make === "thanaka") for (const s of [-1, 1]) put(B.HEAD, ball(14, 6), s * 0.64, -0.27, 0.002, "#f0dc9c", [0.074, 0.062, 0.006], 0.05);
  marks(put, B, a, skin); wounds(b, B, a, base, at, put);
  if (a.ill === "pox") for (let i = 0; i < 12; i++) put(B.HEAD, ball(6, 5), (hash(i, 21) - 0.5) * 2, -0.5 + hash(i, 23) * 0.95, 0, tint(base, 1.8), [0.013, 0.012, 0.006], 0.4);
  const lip = make === "lipstick" || make === "whitened" || make === "rouge" ? new THREE.Color("#cf2238") : make === "goth" ? new THREE.Color("#3a1730") : blend(lit(base, 0.34), "#662132", 0.65), full = f?.mouth === "full", span = (f?.mouth === "wide" ? 0.071 : f?.mouth === "narrow" ? 0.038 : 0.052) * (1 + vary(15) * 0.11);
  b.add(B.MOUTH, strand(12, 5, (t, l) => {
    const x = t * 2 - 1, corner = a.restingPose?.corners[x < 0 ? 0 : 1] ?? 0;
    const lift = 0.029 + 0.015 * corner + x * vary(16) * 0.012;
    l.p.set(x * span, 1.039 + x * x * lift, 0.339 + (lift * 0.3 - span * 0.095) * x * x);
    l.o.set(0, 0, 1); l.w = (full ? 0.015 : 0.011) * (0.18 + 0.82 * Math.sin(t * PI) ** 0.44); l.h = 0.007;
  }, lip, { gloss: SKIN }));
  put(B.HEAD, ball(9, 6), 0, -0.425, 0.003, blend(lip, base, full || rouge ? 0.3 : 0.48), [span * 0.72, full ? 0.014 : 0.01, 0.009], SKIN);
  b.add(B.MAW, part(ball(12, 8), "#5a1420", [0, 1.04, 0.324], [0.2, 0, 0], [0.056, 0.053, 0.022], 0.5)); b.add(B.MAW, part(ball(8, 6), "#a8505a", [0, 1.014, 0.334], [0.2, 0, 0], [0.034, 0.02, 0.016], 0.6)); b.add(B.MAW, part(block(0.06, 0.018, 0.012, 0), "#fff8ec", [0, 1.078, 0.337], [0.2, 0, 0], 1, 0.7));
  if (w.eyewear && w.eyewear !== "none") {
    const dark = w.eyewear === "sunglasses", wire = dark ? INK : new THREE.Color("#c99a3a");
    for (const s of [-1, 1]) { put(B.HEAD, ring(0.12, 20), s * 0.385, EL, 0.05, wire, [0.086, 0.086, 0.086], 0.9); if (dark) put(B.HEAD, ball(16, 8), s * 0.385, EL, 0.046, "#1c2030", [0.084, 0.08, 0.01], 1); b.add(B.HEAD, part(tube(1, 1, 6), wire, [s * 0.292, 1.195, 0.2], [PI / 2, 0, -s * 0.52], [0.007, 0.26, 0.007], 0.9)); }
    b.add(B.HEAD, part(ring(0.2, 10), wire, [0, 1.201, 0.4], [0.3, 0, 0], [0.082, 0.016, 0.02], 0.9));
  }
}
function ornament(b: Build, B: HeadBones, a: CharacterAppearance, s: number) {
  const k = a.adornment?.ears && a.adornment.ears !== "none" ? a.adornment.ears : a.wearing.earrings ? "drop" : "none", c = new THREE.Color(metals[a.adornment?.metal ?? "gold"]), x = s * 0.402, y = 1.052, z = 0.008;
  if (k === "stud") b.add(B.HEAD, part(ball(8, 7), c, [x, y, z], [0, 0, 0], 0.026, finish(a)));
  if (k === "hoop") b.add(B.HAIR, part(ring(0.205, 18), c, [x, y - 0.045, z], [0, PI / 2 - s * 0.6, 0], 0.052, finish(a)));
  if (k === "drop") { b.add(B.HAIR, part(ball(8, 7), c, [x, y, z], [0, 0, 0], 0.017, finish(a))); b.add(B.HAIR, stone(a.adornment?.metal === "shell" ? c : blend(c, "#08bdb2", 0.93), [x + s * 0.006, y - 0.052, z], [0.033, 0.041, 0.028])); b.add(B.HAIR, part(ball(7, 6), c, [x + s * 0.006, y - 0.092, z], [0, 0, 0], 0.012, finish(a))); }
  if (k === "spool") { b.add(B.HEAD, part(tube(1, 1, 16), c, [x + s * 0.012, y + 0.01, z], [0, 0, PI / 2], [0.05, 0.034, 0.05], finish(a))); b.add(B.HEAD, part(ball(12, 6), blend(c, "#2f9c96", 0.6), [x + s * 0.03, y + 0.01, z], [0, 0, PI / 2], [0.03, 0.01, 0.03], GEM)); }
  if (k === "cuff") b.add(B.HEAD, part(ring(0.24, 14), c, [s * 0.408, 1.17, -0.01], [0.3, 0, 0], [0.03, 0.03, 0.05], finish(a)));
}
/** Eye colours are given as painted in a dark pixel; in the round they need more light and more colour to be told apart. */
function irisOf(hex = "#3a2418") { const c = new THREE.Color(hex), q = c.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace); const cool = q.h > 0.2 && q.h < 0.75; return c.setHSL(q.h, cool ? Math.min(0.55, q.s * 1.5) : Math.min(0.46, q.s * 0.95), q.l < 0.2 ? q.l * 1.05 : Math.min(0.46, q.l * (cool ? 1.3 : 1.12)), THREE.SRGBColorSpace); }
/** Old scars, and what a new wound is dressed with. */
function wounds(b: Build, B: HeadBones, a: CharacterAppearance, base: THREE.Color, at: ReturnType<typeof visage>, put: ReturnType<typeof setter>) {
  const k = a.injuryScar?.kind ?? "none", s = a.injuryScar?.side ?? 1, pale = blend(base, "#f3ddd0", 0.42), sore = blend(base, "#8a3f34", 0.4), linen = new THREE.Color("#ddd1b6"), blood = "#7d322a";
  const cut = (az: number, el: number, long: number, turn: number) => { put(B.HEAD, ball(9, 5), s * az, el, 0.001, sore, [long * 1.08, 0.0125, 0.005], 0.25, s * turn); put(B.HEAD, ball(9, 5), s * az, el, 0.0045, pale, [long, 0.006, 0.005], 0.35, s * turn); };
  if (k === "brow") cut(0.42, 0.27, 0.05, 1.25); if (k === "cheek") cut(0.62, -0.2, 0.068, -0.85); if (k === "temple") cut(0.84, 0.2, 0.048, 1.4); if (k === "lip") cut(0.13, -0.42, 0.034, 1.35);
  const round = (el: number, rise: number, off: number, wide: number) => strand(34, 5, (t, l) => { const az = t * PI * 2 - PI, e = el + rise * Math.cos(az); at(l.o.set(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)), l.p); l.o.copy(l.p).sub(new THREE.Vector3(0, 1.17, 0)).normalize(); l.p.addScaledVector(l.o, off); l.w = wide; l.h = 0.012; }, linen, { gloss: 0.14, closed: true });
  if (a.hurt === "head" && (a.wearing.headwear ?? "none") === "none") { b.add(B.HEAD, round(0.44, 0.05, 0.05, 0.042)); b.add(B.HEAD, round(0.5, -0.09, 0.055, 0.036)); put(B.HEAD, ball(9, 6), 0.5, 0.47, 0.06, blood, [0.03, 0.024, 0.008], 0.12); for (const q of [0.4, -0.3]) b.add(B.HAIR, part(ball(9, 6), linen, [0.36, 1.2 - Math.abs(q) * 0.1, -0.16 + q * 0.04], [0, 0.4, q], [0.02, 0.075, 0.012], 0.14)); }
  if (a.hurt === "face") { put(B.HEAD, block(1, 1, 1, 0.25), -0.62, -0.2, 0.003, linen, [0.1, 0.066, 0.012], 0.14, 0.35); put(B.HEAD, block(1, 1, 1, 0.25), -0.62, -0.2, 0.006, linen, [0.1, 0.066, 0.012], 0.14, -0.6); }
  if (a.hurt === "leper") { b.add(B.HEAD, sheet(22, 6, (u, v, out) => { const az = (u - 0.5) * 2.7, e = -0.02 - v * 0.62; at(new THREE.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)), out); out.x *= 1.04; out.z = out.z * 1.03 + 0.02 * Math.cos(az) + 0.045 * bump(az, 0, 0.3); }, (_u, v) => lit(linen, 1 - 0.18 * Math.abs(Math.sin(v * 9))), { gloss: 0.14 })); for (let i = 0; i < 4; i++) put(B.HEAD, ball(7, 5), -0.4 + i * 0.31, 0.4 + (i % 2) * 0.12, 0, sore, [0.022, 0.017, 0.005], 0.3); }
}
/** Paint, ink and scars, drawn as raised strokes. */
function marks(put: ReturnType<typeof setter>, B: HeadBones, a: CharacterAppearance, skin: THREE.Color) {
  const q = a.adornment, k = q?.marks ?? "none", metal = new THREE.Color(metals[q?.metal ?? "gold"]);
  if (q?.nose === "stud") put(B.HEAD, ball(7, 6), 0.115, -0.18, 0.018, metal, [0.011, 0.011, 0.008], finish(a));
  if (q?.nose === "ring" || q?.nose === "septum") put(B.HEAD, ring(0.2, 14), q.nose === "ring" ? 0.09 : 0, -0.235, 0.04, metal, [0.026, 0.026, 0.026], finish(a));
  if (q?.nose === "pin") put(B.HEAD, tube(1, 1, 7), 0, -0.2, 0.034, "#f1e4c8", [0.01, 0.15, 0.01], 0.5, PI / 2);
  if (q?.lip === "labret" || q?.lip === "plate") put(B.HEAD, ball(12, 8), 0, -0.52, 0.012, q.lip === "plate" ? "#b9683a" : metal, q.lip === "plate" ? [0.06, 0.02, 0.05] : [0.016, 0.018, 0.02], 0.7);
  if (k === "none" || k === "kohl") return;
  const c = q?.markStyle === "scar" ? lit(tint(skin, 0.4), 0.62) : new THREE.Color(q?.markColor ?? "#23407a"), dash = (az: number, el: number, long: number, turn = 0, thick = 0.0085) => put(B.HEAD, ball(8, 5), az, el, 0.001, c, [long, thick, 0.006], 0.25, turn), dot = (az: number, el: number, r = 0.013) => put(B.HEAD, ball(8, 5), az, el, 0.001, c, [r, r, 0.006], 0.25);
  for (const s of [-1, 1]) {
    if (k === "cheek-lines") for (let i = 0; i < 3; i++) dash(s * 0.72, -0.2 - i * 0.09, 0.044, s * 0.12);
    if (k === "cheek-dots") for (let i = 0; i < 4; i++) dot(s * (0.6 + i * 0.09), -0.22 - (i % 2) * 0.09);
    if (k === "temple-rays") for (let i = -1; i <= 1; i++) dash(s * 0.82, 0.08 + i * 0.1, 0.036, s * i * 0.5);
    if (k === "cheek-block") put(B.HEAD, block(1, 1, 1, 0.2), s * 0.7, -0.25, 0, c, [0.1, 0.075, 0.008], 0.2);
    if (k === "brow-dots") for (let i = 0; i < 4; i++) dot(s * (0.14 + i * 0.13), 0.46 - i * 0.02, 0.011);
    if (k === "moko") for (let i = 0; i < 3; i++) { dash(s * (0.5 + i * 0.12), -0.26 - i * 0.06, 0.05, s * (0.9 - i * 0.25)); dash(s * (0.16 + i * 0.12), 0.46, 0.045, s * 0.7); }
  }
  if (k === "chin-lines" || k === "lip-chin" || k === "moko") for (let i = -1; i <= 1; i++) dash(i * 0.09, -0.62, 0.032, PI / 2);
  if (k === "brow-band" || k === "forehead-lines") for (let i = 0; i < (k === "brow-band" ? 1 : 3); i++) for (let j = -2; j <= 2; j++) dash(j * 0.16, 0.5 + i * 0.075, 0.034, 0, k === "brow-band" ? 0.018 : 0.0075);
  if (k === "forehead-mark") dot(0, 0.46, 0.02);
  if (k === "nose-bar") dash(0, -0.1, 0.085, 0, 0.014);
}

/** How low hair grows, going round from the middle of the forehead. */
const naturalLine = (az: number) => { const a = Math.abs(az), p = [[0, 0.62], [0.55, 0.56], [0.95, 0.34], [1.25, 0.02], [1.5, -0.1], [1.8, -0.36], [2.2, -0.62], [PI, -0.74]]; let i = 0; while (i < p.length - 2 && a > p[i + 1][0]) i++; return p[i][1] + (p[i + 1][1] - p[i][1]) * smooth(p[i][0], p[i + 1][0], a); };
type Lock = { lift?: number; swell?: number; flick?: number; wave?: number; tip?: number };
/** One lock lying over the skull from one place to another, thick in the middle and drawn to a point. */
function lock(b: Build, bone: number, from: V, to: V, w: number, c: THREE.Color, o: Lock = {}) {
  const lift = o.lift ?? 1.05, swell = o.swell ?? 0.05, light = sheen(c, 0.88), dark = lit(c, 0.43), n = 5, side = from.clone().cross(to).normalize(), d = v3();
  b.add(bone, strand(n, 5, (t, l) => {
    d.copy(from).lerp(to, t).normalize(); if (o.wave) d.addScaledVector(side, Math.sin(t * PI * 2.2) * o.wave * t).normalize();
    skull(d, lift + swell * Math.sin(PI * Math.min(1, t * 1.05)) + (o.flick ?? 0.02) * t * t * t, l.p); l.o.copy(d);
    l.w = w * Math.max(o.tip ?? 0.12, Math.sin(PI * (0.16 + 0.84 * t)) ** 0.64); l.h = l.w * 0.45;
  }, (t, top) => { const k = Math.sin(PI * Math.min(1, t * 1.08)); return dark.clone().lerp(c, Math.max(0, top) * (0.44 + 0.56 * k)).lerp(light, bump(t, 0.43, 0.16) * Math.max(0, top)); }, { gloss: HAIR_GLOSS }));
}
/** A lock that leaves the head and hangs. */
function fall(b: Build, bone: number, points: V[], w: number, c: THREE.Color, o: { wave?: number; tip?: number; bend?: [number, number, number]; flat?: number } = {}) {
  const line = along(points), light = sheen(c, 0.8), dark = lit(c, 0.48), p = v3();
  const g = strand(8, 5, (t, l) => { line(t, l.p); if (o.wave) { l.p.x += Math.sin(t * 15) * o.wave * t; l.p.z += Math.cos(t * 13) * o.wave * 0.5 * t; } p.copy(l.p).setY(0); l.o.copy(p.lengthSq() > 1e-6 ? p.normalize() : p.set(0, 0, 1)); l.w = w * Math.max(o.tip ?? 0.16, Math.sin(PI * (0.2 + 0.77 * t)) ** 0.6); l.h = l.w * (o.flat ?? 0.6); }, (t, top) => dark.clone().lerp(c, 0.28 + Math.max(0, top) * 0.7 * Math.sin(PI * t)).lerp(light, Math.max(0, top) * 0.52 * bump(t, 0.37, 0.14)), { gloss: HAIR_GLOSS });
  b.add(bone, g, o.bend && bending(o.bend[0] | 0, bone, o.bend[1], o.bend[2]));
}
/** Two strands wound about each other, tied at the end. */
function plait(b: Build, bone: number, points: V[], w: number, c: THREE.Color, tie: THREE.Color, n = 7) {
  const line = along(points), p = v3(), q = v3(), light = sheen(c, 0.8);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    line((i + (s > 0 ? 0.5 : 0)) / n * 0.88, p); line(Math.min(1, (i + 0.6) / n), q); q.sub(p).normalize();
    const k = w * (1 - (i / n) * 0.35), a = Math.atan2(q.x, -q.y);
    b.add(bone, part(ball(9, 7), lit(c, 0.8), [p.x + s * k * 0.42, p.y, p.z], [0.15, 0, a - s * 0.65], [k * 0.72, k * 1.05, k * 0.72], HAIR_GLOSS, light));
  }
  line(0.9, p); b.add(bone, part(ring(0.4, 12), tie, p.toArray(), [PI / 2, 0, 0], w * 0.52, 0.4)); line(1, p); b.add(bone, part(cone(9), c, [p.x, p.y - w * 0.35, p.z], [PI, 0, 0], [w * 0.62, w * 1.3, w * 0.62], HAIR_GLOSS));
}
/** Hats and cloths that hide all the hair. */
const COVERS = new Set(["hood", "veil", "wig", "wrap", "helmet", "kabuto", "wimple", "nemes", "keffiyeh", "dastar", "jaguar", "eagle", "galea", "mobcap", "headscarf", "kerchief", "bonnet"]);
/** Of those, the ones that leave the hair at the brow to be seen. */
const BROWED = new Set(["headscarf", "kerchief", "bonnet", "hood", "veil", "keffiyeh"]);
const LIGHT_HATS = new Set(["none", "band", "fillet", "plume"]);

export function hair(b: Build, B: HeadBones, a: CharacterAppearance, c: THREE.Color, skin: THREE.Color, seed: number) {
  if (a.faceSeed) seed = seedOf(a.faceSeed);
  const w = a.wearing, dress = w.hairdress ?? "none", bare = LIGHT_HATS.has(w.headwear), H = B.HEAD, texture = a.face?.hairTexture ?? "straight", tie = dyed(w.trim), wave = texture === "wavy" ? 0.12 : 0;
  if (BROWED.has(w.headwear) && a.hair !== "bald" && !w.shroud) for (let i = 0; i < 7; i++) { const s = i < 3 ? -1 : 1, k = i < 3 ? i : i - 3; lock(b, H, toward(s * 0.04, 0.86), toward(s * (0.2 + k * 0.22), 0.6 - k * k * 0.05), 0.075, c, { lift: 1.015, swell: 0.03 }); }
  if (COVERS.has(w.headwear) || w.shroud || a.hair === "bald" && dress === "none" || dress === "shaven") { if (!COVERS.has(w.headwear) && !w.shroud && a.hair === "bald" && dress === "none") rim(b, B, c, 0.02, 1.02); return; }
  if (/powdered|periwig|pouf/.test(dress)) c = new THREE.Color("#eee7dc");
  const shaved = dress === "chonmage" || dress === "queue", part2 = hash(seed, 7) > 0.5 ? 1 : -1;
  const boundary = a.face?.hairline, sweep = 2 * hash(seed, 43) - 1;
  const fringeLift = (az: number) => (boundary === "high" ? 0.15 : boundary === "low" ? -0.083 : boundary === "widows-peak" ? 0.085 - 0.2 * bump(az, 0, 0.23) : 0) * bump(az, 0, 0.9);
  const hairline = (az: number) => naturalLine(az) + fringeLift(az) + Math.sin(az * 3.4) * sweep * 0.067;
  // What the scalp shows between the locks.
  const cap = (low = 0, top = PI / 2, front = 0) => b.add(H, sheet(26, 7, (u, v, out) => { const az = u * PI * 2 - PI, edge = hairline(az) + low; skull(toward(az, top + (Math.max(edge, front && Math.abs(az) < front ? 1.45 : -9) - top) * v), 1.03, out); }, lit(c, 0.62), { gloss: 0.25, closed: true }));
  // Short curled locks turn back into the hair. Stagger their ridges, direction and sheen.
  const curls = (r: number, n: number, lift: number, to = 9, steps = 8) => {
    const shadow = lit(c, 0.52), light = sheen(c, 0.68);
    for (let i = 0; i < n; i++) {
      const y = 1 - (i + 0.5) / n * 1.62, az = ((i * 2.4 + 0.4) % (PI * 2)) - PI, el = Math.asin(y);
      if (el < hairline(az) + 0.04 || el > to) continue;
      const d = toward(az, el), side = v3(Math.cos(az), 0, -Math.sin(az)), top = d.clone().cross(side);
      const k = r * (0.87 + hash(i, seed, 2) * 0.3), phase = hash(i, seed, 4) * PI;
      b.add(H, strand(steps, 5, (t, l) => {
        const a = t * PI * (az < 0 ? 1.2 : -1.2) + phase, swell = Math.sin(t * PI);
        skull(d, lift, l.p).addScaledVector(d, k * (0.53 * swell - 0.19)).addScaledVector(side, k * 0.59 * Math.cos(a)).addScaledVector(top, k * 0.66 * Math.sin(a));
        l.o.copy(d); l.w = k * (0.32 + 0.41 * swell); l.h = l.w * 0.79;
      }, (t, top) => shadow.clone().lerp(c, Math.sin(PI * t) * 0.74).lerp(light, Math.max(0, top) * bump(t, 0.51, 0.21)), { gloss: HAIR_GLOSS }));
    }
  };
  if (shaved) {
    b.add(H, sheet(20, 6, (u, v, out) => { const az = 1 + u * (PI * 2 - 2); skull(toward(az, 1.3 + (hairline(az > PI ? az - PI * 2 : az) - 1.3) * v), 1.03, out); }, blend(c, skin, 0.1), { gloss: 0.3 }));
    for (let i = 0; i < 15; i++) { const az = 1.0 + (i / 14) * (PI * 2 - 2.0); lock(b, H, toward(az, hairline(az > PI ? az - PI * 2 : az) + 0.04), toward(PI, 1.05), 0.075, c, { lift: 1.03, swell: 0.035, flick: 0.03 }); }
    if (dress === "queue") plait(b, B.HAIR, [v3(0, 1.3, -0.36), v3(0, 1.0, -0.42), v3(0, 0.7, -0.33), v3(0, 0.36, -0.36)], 0.075, c, tie, 9);
    else if (bare) { const p = [v3(0, 1.44, -0.27), v3(0, 1.57, -0.2), v3(0, 1.565, -0.06), v3(0, 1.545, 0.07)]; fall(b, H, p, 0.055, c, { tip: 0.6, flat: 0.9 }); b.add(H, part(tube(1, 1, 12), "#f6ead2", [0, 1.55, -0.2], [0.5, 0, 0], [0.056, 0.05, 0.056], 0.3)); }
    return;
  }
  if (dress === "sidelock" || dress === "tufts") {
    // The rest of the scalp is shaved.
    if (dress === "sidelock") { lock(b, H, toward(1.1, 0.75), toward(1.35, 0.1), 0.1, c, { lift: 1.03 }); plait(b, B.HAIR, [v3(0.35, 1.24, 0.04), v3(0.43, 1.06, 0.08), v3(0.37, 0.86, 0.11), v3(0.31, 0.72, 0.1)], 0.07, c, GOLD, 6); }
    else for (let i = 0; i < 5; i++) { const p = skull(toward(-1.5 + i * 0.75, 0.62 + (i % 2) * 0.35), 1.03, v3()); for (let k = 0; k < 5; k++) b.add(H, part(ball(9, 7), lit(c, 0.7), [p.x + Math.sin(k * 1.3) * 0.045, p.y + 0.02 + (k % 2) * 0.03, p.z + Math.cos(k * 1.3) * 0.045], [0, 0, 0], 0.055, 0.2, sheen(c, 0.5))); }
    return;
  }
  if (dress === "tonsure") { cap(0, 0.72); for (let i = 0; i < 24; i++) { const az = (i / 24) * PI * 2 - PI; lock(b, H, toward(az, 0.86), toward(az + 0.12, Math.max(0.42, hairline(az))), 0.075, c, { lift: 1.05, swell: 0.06 }); } return; }
  if (dress === "mohawk" || dress === "crest") { if (dress === "crest") cap(); for (let i = 0; i < 9; i++) { const el = 0.72 + i * 0.27, d = v3(0, Math.sin(el), Math.cos(el)), p = skull(d, 1.12, v3()); b.add(H, part(ball(10, 8), lit(c, 0.8), p.toArray(), [-el + PI / 2, 0, 0], [0.055, dress === "mohawk" ? 0.2 : 0.13, 0.09], HAIR_GLOSS, c)); } if (dress === "crest") for (const s of [-1, 1]) plait(b, B.HAIR, [v3(s * 0.36, 1.2, 0.05), v3(s * 0.4, 1.02, 0.08), v3(s * 0.36, 0.82, 0.1)], 0.05, c, GOLD, 5); return; }
  const up = /^(bun|shimada|pompadour|beehive|pouf|fontange|rolls|crown-braid|side-buns|horns|braid-loops|braids|hedgehog)$/.test(dress) || a.hair === "topknot" && dress === "none", long = a.hair === "long" || a.hair === "braid" || /^(heian|long|tied|locs|ringlets|braids)$/.test(dress), coily = texture === "coiled" || dress === "afro" || dress === "locs", curly = texture === "curly" || a.hair === "curls" || /^(close-curls|periwig|powdered|hedgehog)$/.test(dress);
  cap();
  if (dress === "afro") { curls(0.15, 60, 1.22, 9, 9); return; }
  if (up) {
    // Everything drawn up and back off the face to where it is tied.
    const knot = /side-buns|horns|braid-loops|braids/.test(dress) ? 0 : 1, goal = dress === "bun" || dress === "crown-braid" ? toward(PI, 0.05) : toward(PI, 1.12), tall = /shimada|pompadour|beehive|pouf|fontange|rolls|hedgehog/.test(dress), n = 22;
    for (let i = 0; i < n; i++) { const az = ((i + 0.5) / n) * PI * 2 - PI, from = toward(az, hairline(az) + (bare ? -0.02 : -0.05)), to = !bare ? toward(az, Math.max(0.2, hairline(az) + 0.2)) : knot ? goal.clone().lerp(from, 0.1).normalize() : toward(az * 0.9 + (az > 0 ? 0.2 : -0.2), 1.2); if (!bare && Math.abs(az) < 1) continue; lock(b, H, from, to, 0.082, c, { lift: bare ? 1.035 : 1.02, swell: tall && bare ? 0.16 : bare ? 0.055 : 0.03, flick: 0 }); }
    if (bare) for (const s of [-1, 1]) fall(b, H, [skull(toward(s * 1.05, 0.38), 1.03, v3()), skull(toward(s * 1.12, 0), 1.09, v3()), skull(toward(s * 1.08, -0.3), 1.1, v3())], 0.026, c, { wave: 0.02 });
    const coil = (x: number, y: number, z: number, r: number, tilt = 0) => { b.add(H, part(ball(14, 10), lit(c, 0.75), [x, y, z], [tilt, 0, 0], [r, r * 0.86, r], HAIR_GLOSS, sheen(c, 0.55))); for (let k = 0; k < 2; k++) b.add(H, part(ring(0.34, 16), lit(c, k ? 1.1 : 0.9), [x, y + r * (k ? 0.36 : -0.06), z], [PI / 2 + tilt + 0.16, 0.12, 0], r * (k ? 0.62 : 0.86), HAIR_GLOSS)); };
    if (!bare && /shimada|pompadour|beehive|pouf|fontange|rolls|hedgehog|side-buns|horns|crown-braid/.test(dress)) coil(0, 1.12, -0.4, 0.11, 0.9);
    else if (dress === "bun") { coil(0, 1.2, -0.44, 0.145, 0.9); b.add(H, part(ring(0.2, 16), tie, [0, 1.2, -0.375], [0, 0, 0], 0.105, 0.4)); }
    else if (dress === "crown-braid") for (let i = 0; i < 26; i++) { const az = (i / 26) * PI * 2, p = skull(toward(az, 0.72), 1.12, v3()); b.add(H, part(ball(9, 7), lit(c, 0.85), p.toArray(), [0.2, az, i % 2 ? 0.7 : -0.7], [0.062, 0.045, 0.05], HAIR_GLOSS, sheen(c, 0.55))); }
    else if (dress === "side-buns" || dress === "horns") for (const s of [-1, 1]) coil(s * 0.27, 1.47, -0.06, 0.125, 0);
    else if (dress === "braids" || dress === "braid-loops") for (const s of [-1, 1]) plait(b, B.HAIR, dress === "braids" ? [v3(s * 0.33, 1.2, 0.02), v3(s * 0.39, 1.0, 0.1), v3(s * 0.3, 0.8, 0.17), v3(s * 0.24, 0.58, 0.2)] : [v3(s * 0.36, 1.2, 0), v3(s * 0.45, 1.0, 0.06), v3(s * 0.4, 0.9, 0), v3(s * 0.38, 1.08, -0.1)], 0.07, c, tie, 7);
    else if (dress === "hedgehog") curls(0.13, 40, 1.24);
    else if (tall) { const hi = dress === "pouf" || dress === "beehive" || dress === "fontange" ? 0.3 : 0.2; for (let i = 0; i < 9; i++) { const t = (i / 9) * PI * 2; b.add(H, part(ball(12, 9), lit(c, 0.78), [Math.sin(t) * 0.17, 1.47 + hi * 0.35, Math.cos(t) * 0.15 - 0.08], [Math.cos(t) * 0.3, 0, -Math.sin(t) * 0.3], [0.1, 0.1 + hi * 0.5, 0.1], HAIR_GLOSS, sheen(c, 0.55))); } coil(0, 1.52 + hi * 0.7, -0.09, 0.15); if (dress === "shimada") coil(0, 1.32, -0.38, 0.14, 0.5); if (dress === "fontange") for (let i = -3; i <= 3; i++) b.add(H, part(ball(10, 8), "#fff8ee", [i * 0.055, 1.84 - Math.abs(i) * 0.028, 0.03], [-0.15, 0, -i * 0.16], [0.04, 0.17, 0.02], CLOTH)); }
    else if (bare) { coil(0, 1.55, -0.15, 0.125); b.add(H, part(ring(0.3, 14), tie, [0, 1.475, -0.13], [PI / 2 - 0.2, 0, 0], 0.09, 0.4)); }
    trinkets(b, B, a, tie, 1); return;
  }
  if (coily) { curls(0.068, 120, bare ? 1.05 : 1.02, bare ? 9 : 0.28, 7); }
  else if (curly) curls(!bare ? 0.066 : dress === "close-curls" ? 0.082 : 0.112, dress === "close-curls" || !bare ? 100 : 62, bare ? 1.07 : 1.0, bare ? 9 : 0.27, 9);
  else {
    // Shingled: a lower row to the hairline, an upper row over it from the whorl, then the fringe.
    const crown = toward(PI - part2 * 0.5, 1.22), rows = long ? 0.12 : 0;
    for (let i = 0; i < 16; i++) { const az = 0.98 + ((i + 0.5) / 16) * (PI * 2 - 1.96), at = az > PI ? az - PI * 2 : az; lock(b, H, toward(at, bare ? 0.62 : 0.26), toward(at + part2 * 0.1, hairline(at) - 0.1 - rows), 0.094, c, { lift: bare ? 1.045 : 1.02, swell: 0.04, flick: long ? 0 : 0.045, wave }); }
    if (bare) {
      for (let i = 0; i < 13; i++) { const at = -PI + ((i + 0.5) / 13) * PI * 2; if (Math.abs(at) < 0.6) continue; lock(b, H, crown, toward(at + part2 * 0.12, Math.max(0.12, hairline(at) + 0.42)), 0.118, c, { lift: 1.06, swell: 0.06, flick: 0.05, wave }); }
      const fringe = (woman(a) ? 0.43 : 0.41) + sweep * 0.058;
      for (const [az, drop, width] of [[-1.09, -0.29, 0.087], [-0.91, -0.12, 0.105], [-0.65, -0.04, 0.115], [-0.39, 0.025, 0.11], [-0.07, 0.005, 0.105], [0.57, 0.045, 0.1], [0.9, -0.09, 0.115]]) {
        const start = toward(part2 * (0.46 + sweep * 0.34 + az * 0.32), 1.27 - Math.abs(az) * 0.14);
        lock(b, H, start, toward(part2 * az, fringe + drop + fringeLift(az) + 0.071 * sweep * az), width, c, { lift: 1.061, swell: 0.066 + 0.025 * (1 - Math.abs(az)), flick: -0.024, wave: 0.074 + wave * 0.5 });
      }
    } else for (const s of [-1, 1]) for (let i = 0; i < 3; i++) lock(b, H, toward(s * (0.62 + i * 0.26), 0.36), toward(s * (0.74 + i * 0.24), 0.24 - i * 0.14), 0.062, c, { lift: 1.02, swell: 0.035, wave });
    if (dress === "spikes" || dress === "quiff") for (let i = 0; i < 9; i++) { const az = -1.2 + i * 0.3; lock(b, H, toward(az, 1.0), toward(az * 0.8, dress === "quiff" ? 0.95 : 1.3), 0.1, c, { lift: 1.08, swell: 0.12, flick: dress === "quiff" ? 0.18 : 0.42 }); }
  }
  if (a.hair === "bob" || dress === "bob") for (let i = 0; i < 13; i++) { const az = 0.92 + (i / 12) * (PI * 2 - 1.84), d = toward(az, 0.2), low = toward(az, -0.62); fall(b, H, [skull(d, 1.05, v3()), skull(toward(az, -0.2), 1.13, v3()), skull(low, 1.16, v3()), skull(low, 1.04, v3()).add(v3(0, -0.05, 0))], 0.085, c, { tip: 0.4 }); }
  if (dress === "ringlets" || dress === "periwig") for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) b.add(B.HAIR, part(ball(9, 7), lit(c, 0.82), [s * (0.375 - i * 0.03), 1.16 - k * 0.075, 0.13 - i * 0.12], [0, 0, k % 2 ? 0.4 : -0.4], [0.062, 0.046, 0.062], HAIR_GLOSS, sheen(c, 0.55)));
  if (a.hair === "long" && dress === "none" || /^(long|heian|locs)$/.test(dress)) {
    const low = dress === "heian" ? 0.2 : 0.56, n = dress === "locs" ? 15 : 11;
    for (let i = 0; i < n; i++) { const az = 1.28 + (i / (n - 1)) * (PI * 2 - 2.56), q = Math.sin(az), z = Math.cos(az), end = low + 0.09 * hash(i, seed, 9) + (Math.abs(q) > 0.75 ? 0.1 : 0); fall(b, B.HAIR, [skull(toward(az, 0.25), 1.05, v3()), skull(toward(az, -0.3), 1.1, v3()), v3(q * 0.345, 0.88, z * 0.31 - 0.05), v3(q * 0.3, end, z * 0.3 - 0.07)], dress === "locs" ? 0.034 : 0.098, c, { wave: coily ? 0.024 : curly ? 0.042 : texture === "wavy" ? 0.03 : 0.006, bend: [H, 1.15, 0.82], tip: dress === "locs" ? 0.8 : 0.2 }); }
  }
  if ((a.hair === "braid" && dress === "none") || dress === "tied") { if (dress === "tied") { b.add(H, part(ring(0.4, 14), tie, [0, 1.1, -0.38], [0.3, 0, 0], 0.07, 0.4)); for (let i = -1; i <= 1; i++) fall(b, B.HAIR, [v3(i * 0.03, 1.12, -0.37), v3(i * 0.08, 0.98, -0.45), v3(i * 0.09, 0.8, -0.38), v3(i * 0.05, 0.66, -0.36)], 0.07, c, { wave: 0.012 }); } else plait(b, B.HAIR, [v3(0, 1.1, -0.36), v3(0, 0.94, -0.42), v3(0, 0.74, -0.33), v3(0, 0.52, -0.3)], 0.092, c, tie, 7); }
  trinkets(b, B, a, tie, 0);
}
const woman = (a: CharacterAppearance) => a.physique?.sex === "female";
/** What is left to a bald man. */
function rim(b: Build, B: HeadBones, c: THREE.Color, top: number, lift: number) { for (let i = 0; i < 15; i++) { const az = 1.2 + (i / 14) * (PI * 2 - 2.4), at = az > PI ? az - PI * 2 : az; lock(b, B.HEAD, toward(at, top + 0.22), toward(at, naturalLine(at)), 0.066, c, { lift, swell: 0.03 }); } }
function trinkets(b: Build, B: HeadBones, a: CharacterAppearance, tie: THREE.Color, tied: number) {
  const k = a.wearing.hairOrnament ?? "none", H = B.HEAD; if (k === "none" || !LIGHT_HATS.has(a.wearing.headwear)) return;
  if (k === "flower") { const p = skull(toward(0.95, 0.5), 1.16, v3()); for (let i = 0; i < 6; i++) { const t = (i / 6) * PI * 2; b.add(H, part(ball(9, 6), tie, [p.x + Math.cos(t) * 0.02, p.y + Math.sin(t) * 0.05, p.z - Math.cos(t) * 0.045], [0, 0.95, t], [0.044, 0.03, 0.016], 0.3)); } b.add(H, part(ball(9, 7), GOLD, [p.x + 0.012, p.y, p.z + 0.012], [0, 0, 0], 0.024, 0.5)); }
  if (k === "ribbon") for (const s of [-1, 1]) { b.add(H, part(ball(12, 8), tie, [s * 0.075, tied ? 1.5 : 1.12, tied ? -0.3 : -0.42], [0, 0, s * 0.35], [0.078, 0.05, 0.028], 0.3)); b.add(B.HAIR, part(ball(10, 8), lit(tie, 0.85), [s * 0.045, (tied ? 1.5 : 1.12) - 0.12, tied ? -0.34 : -0.42], [0, 0, s * 0.25], [0.026, 0.1, 0.012], 0.3)); }
  if (k === "comb") { b.add(H, part(new THREE.TorusGeometry(0.1, 0.022, 7, 14, PI), "#d99a3c", [0, 1.52, -0.13], [-0.5, 0, 0], [1, 0.8, 1], 0.7)); for (let i = -2; i <= 2; i++) b.add(H, part(ball(7, 6), GOLD, [i * 0.045, 1.6 - Math.abs(i) * 0.018, -0.17], [0, 0, 0], 0.018, METAL)); }
  if (k === "pins" || k === "kanzashi") for (let i = 0; i < (k === "pins" ? 2 : 7); i++) {
    const s = k === "pins" ? (i ? 1.14 : 0.81) : (i - 3) * 0.36, at = (r: number): [number, number, number] => [Math.sin(s) * r, 1.406 + Math.cos(s) * r, -0.14];
    b.add(H, part(tube(1, 0.5, 7), GOLD, at(0.219), [0, 0, -s], [0.013, 0.38, 0.013], METAL));
    b.add(H, part(ball(8, 6), GOLD, at(0.383), [0, 0, -s], [0.031, 0.018, 0.031], METAL));
    b.add(H, part(ball(9, 7), i % 2 ? "#a91129" : "#f6e2b4", at(0.421), [0, 0, -s], [0.035, 0.041, 0.035], GEM, i % 2 ? "#ed3643" : "#fff6db"));
  }
  if (k === "net") b.add(H, sheet(18, 8, (u, v, out) => skull(toward(PI + (u - 0.5) * 2.4, 0.9 - v * 1.4), 1.14, out), lit(tie, 0.9), { gloss: 0.3, weave: { kind: "diamond", u: 8, v: 7, ink: GOLD } }));
  if (k === "feather") for (const s of [0, 1]) b.add(H, part(ball(9, 9), s ? tie : "#f7efe0", [0.03 + s * 0.05, 1.66, -0.25], [-0.25, 0, -0.1 - s * 0.24], [0.035, 0.22, 0.012], 0.3));
  if (k === "diadem") { b.add(H, part(ring(0.055, 30), GOLD, [0, 1.36, 0], [PI / 2 - 0.1, 0, 0], [0.35, 0.33, 0.6], METAL)); b.add(H, stone("#d2283c", [0, 1.37, 0.345], [0.035, 0.043, 0.023])); }
}

export function beard(b: Build, B: HeadBones, a: CharacterAppearance, c: THREE.Color) {
  const k = a.beard, H = B.HEAD; if (k === "none" || k === "stubble") return;
  const vary = proportions(a), length = 1 + 0.22 * vary(17), texture = a.face?.hairTexture;
  const wave = texture === "curly" || texture === "coiled" ? 0.053 : texture === "wavy" ? 0.026 : 0;
  // Locks laid from the sideburns round to the chin, longest in the middle.
  const row = (n: number, wide: number, top: number, len: number, mid: number, w: number, lift: number) => { for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, az = t * wide, m = 1 - Math.abs(t), el = top + 0.62 * Math.abs(t) ** 1.7, from = toward(az, el), tip = toward(az * 0.92, el - length * (len + mid * m) + 0.039 * Math.sin(i * 2.4)); lock(b, H, from, tip, w * (0.85 + 0.3 * m), c, { lift, swell: 0.067, flick: -0.025, tip: 0.18, wave }); } };
  if (/^(short|long|forked|chinstrap)$/.test(k)) { row(11, 1.32, k === "chinstrap" ? -0.68 : -0.5, 0.26, 0.2, k === "chinstrap" ? 0.07 : 0.092, 1.0); if (k !== "chinstrap") row(8, 1.0, -0.52, 0.34, 0.26, 0.1, 1.04); }
  if (k === "long" || k === "forked") for (let i = -2; i <= 2; i++) { if (k === "forked" && !i) continue; const fork = k === "forked" ? Math.sign(i) * 0.064 : 0, len = length * (0.25 - Math.abs(i) * 0.045); fall(b, H, [v3(i * 0.075, 0.96, 0.33 - Math.abs(i) * 0.03), v3(i * 0.075 + fork * 0.5, 0.87, 0.35 - Math.abs(i) * 0.03), v3(i * 0.05 + fork * 1.4, 0.93 - len, 0.33)], 0.088, c, { tip: 0.18, wave: wave * 0.5 }); }
  if (k === "goatee") for (let i = -1; i <= 1; i++) lock(b, H, toward(i * 0.12, -0.56), toward(i * 0.05, -1.02 + Math.abs(i) * 0.1), 0.055, c, { lift: 1.02, swell: 0.05 });
  if (k === "sideburns") for (const s of [-1, 1]) for (let i = 0; i < 3; i++) lock(b, H, toward(s * (1.36 - i * 0.1), 0.05 - i * 0.14), toward(s * (1.2 - i * 0.12), -0.32 - i * 0.1), 0.06, c, { lift: 1.02, swell: 0.04 });
  if (k !== "goatee" && k !== "sideburns" && k !== "chinstrap") for (const s of [-1, 1]) {
    const curl = k === "handlebar", width = (curl ? 0.215 : 0.155) * (1 + vary(18) * 0.17);
    const shadow = lit(c, 0.49), light = sheen(c, 0.79);
    b.add(H, strand(12, 7, (t, l) => {
      const turn = curl ? 0.129 * t ** 3 : 0.038 * vary(19) * t;
      l.p.set(s * (0.003 + width * t), 1.09 - t * 0.085 + turn, 0.367 - t * t * (curl ? 0.032 : 0.054));
      l.o.set(s * t * 0.36, 0, 1).normalize();
      l.w = (k === "moustache" ? 0.031 : 0.043) * (0.48 * (1 - t) + 0.69 * Math.sin(t * PI) ** 0.64 + 0.04);
      l.h = 0.77 * l.w;
    }, (t, top) => shadow.clone().lerp(c, 0.73 + 0.2 * top).lerp(light, Math.max(0, top) * bump(t, 0.34, 0.2)), { gloss: HAIR_GLOSS }));
  }
}

export function headgear(b: Build, B: HeadBones, a: CharacterAppearance, seed: number, fine: boolean) {
  const w = a.wearing, kind = w.headwear, trim = dyed(w.trim), c = dyed(w.headColor ?? w.trim), straw = dyed("#e8c069"), Y = 1.24, { HEAD, HAIR, HAT } = B, pattern = w.trimPattern && w.trimPattern !== "none" ? w.trimPattern : undefined;
  const seat = COVERS.has(kind) || /headscarf|kerchief|bonnet/.test(kind) ? HEAD : HAT, h = (g: THREE.BufferGeometry) => b.add(seat, g), band = (u: number, v = 1): Weave | undefined => pattern && { kind: pattern, u, v, ink: against(trim, dyed(w.color)) };
  const dome = (r: number, y: number, tall: number, colour: THREE.Color | string, gloss = CLOTH, cut = 1.45, back = 0.12) => h(part(new THREE.SphereGeometry(1, 22, 11, 0, PI * 2, 0, cut), colour, [0, y, -0.015], [-back, 0, 0], [r, tall, r], gloss));
  const brim = (r: number, y: number, colour: THREE.Color | string, thick = 0.035, sag = 0) => h(part(turned([[0.2, 0], [r * 0.7, -sag * 0.4], [r, -sag], [r, thick - sag], [r * 0.7, thick - sag * 0.4], [0.2, thick]], 28), colour, [0, y, -0.035], [-0.2, 0, 0], 1, 0.2));
  const crown = (r1: number, r2: number, y: number, tall: number, colour: THREE.Color | string, gloss = CLOTH) => h(part(turned([[r2 * 1.02, 0], [r2, tall * 0.2], [r1, tall * 0.9], [r1 * 0.88, tall], [0, tall]], 24), colour, [0, y, -0.04], [-0.2, 0, 0], 1, gloss));
  /** A cloth over the head, open round the face, falling in folds to the shoulders. */
  const drape = (colour: THREE.Color, o: { low?: number; wide?: number; open?: number; edge?: THREE.Color; pattern?: Weave } = {}) => {
    const low = o.low ?? 0.1, wide = o.wide ?? 1, open = o.open ?? 1, d = v3(), place = (t: number, k: number, out: V) => {
      const ph = open + k * (PI - open), ring = t * PI * 2, up = Math.cos(ring); d.set(Math.sin(ph) * Math.sin(ring), Math.sin(ph) * up + 0.1 * (1 - k), Math.cos(ph)).normalize(); skull(d, 1.115, out);
      const hang = smooth(-0.12, -0.95, d.y) * smooth(0, 0.3, k); if (hang) { const az = Math.atan2(d.x, d.z), flare = 1 + hang * (0.02 + 0.13 * wide); out.x = CROWN.x + (out.x - CROWN.x) * flare + Math.sin(az) * hang * 0.15 * wide; out.z = CROWN.z + (out.z - CROWN.z) * flare + Math.cos(az) * hang * 0.12 * wide; const fold = Math.cos(az * 11) * 0.017 * hang; out.x += Math.sin(az) * fold; out.z += Math.cos(az) * fold; out.y -= hang * low * (0.55 + 0.45 * smooth(-0.4, 0.9, -Math.cos(az))); }
      return out; };
    const bend = bending(HEAD, HAIR, 1.05, 0.7);
    b.add(HEAD, sheet(40, 13, (u, v, out) => { place(1 - u, v * 0.999, out); }, (u, v) => { const p = place(1 - u, v * 0.999, v3()), f = smooth(1.1, 0.8, p.y); return lit(colour, 1 - 0.2 * f * (0.5 - 0.5 * Math.cos(Math.atan2(p.x, p.z) * 11))); }, { gloss: CLOTH, closed: true, weave: o.pattern }), bend);
    b.add(HEAD, strand(40, 6, (t, l) => { place(t, 0, l.p); l.o.copy(l.p).sub(CROWN).setZ(0.35).normalize(); l.w = 0.024; l.h = 0.022; }, o.edge ?? lit(colour, 1.1), { gloss: 0.25, closed: true }), bend);
  };
  switch (kind) {
    case "none": break;
    case "band": case "fillet": h(sheet(30, 2, (u, v, out) => skull(toward(u * PI * 2 - PI, 0.62 - v * 0.17), 1.115, out), kind === "fillet" ? GOLD : c, { gloss: kind === "fillet" ? METAL : 0.25, closed: true, weave: kind === "band" ? band(20) : undefined })); if (kind === "fillet") h(part(ball(10, 8), "#2a8fa0", [0, 1.36, 0.36], [0, 0, 0], [0.03, 0.036, 0.016], 1)); else { h(part(ball(9, 7), c, [-0.05, 1.29, -0.41], [0, 0, 0.3], [0.05, 0.035, 0.03], CLOTH)); for (const s of [-1, 1]) b.add(HAIR, part(ball(9, 7), lit(c, 0.9), [s * 0.035 - 0.05, 1.19, -0.42], [0.1, 0, s * 0.22], [0.026, 0.1, 0.012], CLOTH)); } break;
    case "plume": h(sheet(30, 2, (u, v, out) => skull(toward(u * PI * 2 - PI, 0.62 - v * 0.2), 1.12, out), c, { gloss: 0.25, closed: true, weave: band(18) })); for (let i = -4; i <= 4; i++) { const k = 1 - Math.abs(i) * 0.09, col = i % 2 ? trim : dyed("#2f9a6a"); h(part(ball(10, 10), lit(col, 0.75), [i * 0.062, 1.62 - Math.abs(i) * 0.026, -0.17], [-0.22, 0, -i * 0.17], [0.043, 0.24 * k, 0.018], 0.35, col)); h(part(ball(8, 7), "#ffe39a", [i * 0.098, 1.8 - Math.abs(i) * 0.05, -0.2], [-0.22, 0, -i * 0.17], [0.022, 0.034, 0.02], 0.5)); } h(part(ball(12, 9), GOLD, [0, 1.41, 0.31], [0, 0, 0], [0.055, 0.055, 0.03], METAL)); break;
    case "conical": h(sheet(34, 8, (u, v, out) => { const az = u * PI * 2 - PI; out.set(Math.sin(az), 0, Math.cos(az)).multiplyScalar(0.012 + v * 0.55); out.y = Y + 0.44 - v * 0.36 - Math.sin(v * PI) * 0.035; }, (_u, v) => (Math.round(v * 8) % 2 ? dyed("#d9a845") : dyed("#eec878")), { gloss: 0.18, closed: true, weave: { kind: "chevron", u: 26, v: 9, ink: dyed("#b9812f") } })); h(part(ring(0.05, 34), "#b27a2c", [0, Y + 0.085, 0], [PI / 2, 0, 0], [0.56, 0.56, 0.6], 0.3)); h(part(ball(10, 8), "#b27a2c", [0, Y + 0.44, 0], [0, 0, 0], [0.03, 0.03, 0.03], 0.3)); for (const s of [-1, 1]) b.add(HEAD, part(tube(1, 1, 6), c, [s * 0.34, 1.12, 0.08], [0.25, 0, s * 0.12], [0.012, 0.46, 0.012], 0.3)); break;
    case "brimmed": { const felt = !!w.headColor, col = felt ? c : straw, plaitwork: Weave | undefined = felt ? undefined : { kind: "chevron", u: 30, v: 5, ink: dyed("#c08a34") };
      h(sheet(34, 7, (u, v, out) => { const az = u * PI * 2 - PI, r = 0.33 + v * 0.23; out.set(Math.sin(az) * r, Y + 0.14 - Math.sin(v * 1.9) * 0.045 + Math.cos(az * 2) * -0.028 * v * v, Math.cos(az) * r * 0.97 - 0.02); }, col, { gloss: 0.18, closed: true, weave: plaitwork })); h(part(ring(0.035, 34), lit(col, 0.8), [0, Y + 0.098, -0.02], [PI / 2, 0, 0], [0.56, 0.545, 0.6], 0.3));
      h(part(turned([[0.36, 0], [0.35, 0.13], [0.31, 0.25], [0.2, 0.305], [0.06, 0.285], [0, 0.275]], 26), col, [0, Y + 0.12, -0.02], [-0.06, 0, 0], 1, 0.18, lit(col, 1.08))); h(sheet(30, 1, (u, v, out) => { const az = u * PI * 2 - PI; out.set(Math.sin(az) * 0.366, Y + 0.225 - v * 0.085, Math.cos(az) * 0.366 - 0.02); }, trim, { gloss: 0.3, closed: true, weave: band(22) })); h(part(ball(9, 7), trim, [-0.36, Y + 0.19, 0.06], [0, -1.3, 0.3], [0.05, 0.034, 0.02], 0.3)); break; }
    case "fez": crown(0.235, 0.31, Y + 0.12, 0.29, w.headColor ? c : dyed("#c8322f")); h(part(ring(0.1, 24), lit(w.headColor ? c : dyed("#c8322f"), 0.75), [0, Y + 0.14, -0.04], [PI / 2 - 0.2, 0, 0], [0.31, 0.31, 0.3], 0.2)); h(part(ball(9, 7), GOLD, [0, Y + 0.415, -0.1], [0, 0, 0], [0.035, 0.018, 0.035], METAL)); h(strand(6, 5, (t, l) => { l.p.set(t * 0.25, Y + 0.425 + Math.sin(t * PI) * 0.03 - t * t * 0.15, -0.1 + t * 0.06); l.o.set(0, 1, 0.2); l.w = l.h = 0.012; }, new THREE.Color("#2a2230"), { gloss: 0.4 })); b.add(HAIR, part(cone(9), "#2a2230", [0.255, Y + 0.2, -0.035], [0, 0, 0.1], [0.035, 0.17, 0.035], 0.4)); break;
    case "cap": { h(sheet(30, 9, (u, v, out) => { const az = u * PI * 2 - PI; skull(toward(az, PI / 2 - v * 1.04 - 0.001), 1.13 + 0.012 * Math.cos(az * 6), out); out.y += 0.035 * (1 - v); }, (u, v) => lit(c, 1.06 - 0.16 * Math.max(0, Math.cos(u * PI * 12 + PI)) * v), { gloss: 0.2, closed: true })); h(sheet(30, 3, (u, v, out) => { const az = u * PI * 2 - PI; skull(toward(az, 0.62 - v * 0.24), 1.15 + 0.02 * Math.sin(v * PI), out); }, trim, { gloss: 0.25, closed: true, weave: band(18) })); h(part(ball(12, 8), fine ? GOLD : trim, [0, 1.602, 0], [0, 0, 0], [0.036, 0.026, 0.036], fine ? METAL : 0.3)); if (fine) for (let i = 0; i < 22; i++) { const p = skull(toward((i / 22) * PI * 2, 0.36), 1.165, v3()); h(part(ball(6, 5), "#fff4e0", p.toArray(), [0, 0, 0], 0.0145, 0.8)); } break; }
    case "flat-cap": case "ball-cap": { const flat = kind === "flat-cap"; h(sheet(28, 8, (u, v, out) => { const az = u * PI * 2 - PI, d = toward(az, PI / 2 - v * 1.12); skull(d, 1.145 + (flat ? 0.09 * Math.sin(v * PI) * (0.6 + 0.4 * Math.cos(az)) : 0), out); if (flat) { out.y += 0.012; out.z += 0.05 * (1 - v); } }, (u) => lit(c, 0.92 + 0.12 * Math.abs(Math.cos(u * PI * 6))), { gloss: CLOTH, closed: true, weave: flat ? { kind: "plaid", u: 14, v: 5, ink: lit(c, 0.72) } : undefined })); h(part(ball(20, 8), flat ? lit(c, 0.9) : trim, [0, flat ? 1.37 : 1.4, flat ? 0.4 : 0.42], [flat ? 0.2 : 0.02, 0, 0], [0.24, 0.022, flat ? 0.11 : 0.145], 0.25)); h(part(ball(9, 6), c, [0, flat ? 1.59 : 1.585, flat ? 0.05 : 0], [0, 0, 0], [0.03, 0.02, 0.03], 0.2)); break; }
    case "turban": case "dastar": { const n = kind === "dastar" ? 7 : 6, big = kind === "dastar" ? 1.08 : 1, pale = lit(c, 1.12), deep = lit(c, 0.82);
      // Cloth wound round and round, each turn crossing the last at the front.
      for (let i = 0; i < n; i++) { const lean = (i % 2 ? 1 : -1) * (0.2 - i * 0.012), t = i / (n - 1), r = (0.405 - t * 0.13) * big, y = Y + 0.085 + i * 0.056; h(strand(26, 8, (s, l) => { const az = (s * 2 + 1) * PI; l.p.set(Math.sin(az) * r, y + Math.sin(az) * r * lean + Math.cos(az) * 0.045 * (1 - t), Math.cos(az) * r * 0.97 - 0.02); l.o.set(Math.sin(az), 0.55 + t * 0.6, Math.cos(az)).normalize(); l.w = 0.078; l.h = 0.052; }, (_s, top) => blend(deep, i % 2 ? pale : c, 0.23 + 0.77 * Math.max(0, top)), { gloss: CLOTH, closed: true, weave: fine && i === 0 ? band(2, 22) : undefined })); }
      h(part(ball(18, 10), c, [0, Y + 0.37, -0.02], [0, 0, 0], [0.23 * big, 0.12, 0.22 * big], CLOTH, pale)); if (kind === "turban") h(part(ball(12, 8), trim, [0, Y + 0.455, -0.02], [0, 0, 0], [0.085, 0.06, 0.085], 0.25));
      if (fine || kind === "turban") { h(part(ball(12, 9), GOLD, [0, Y + 0.14, 0.448 * big], [0, 0, 0], [0.057, 0.067, 0.022], METAL)); h(stone("#049a98", [0, Y + 0.14, 0.468 * big], [0.041, 0.049, 0.028])); }
      b.add(HAIR, sheet(5, 6, (u, v, out) => out.set((u - 0.5) * (0.12 + v * 0.07) + 0.06, Y - v * 0.42, -0.38 - Math.sin(v * 2) * 0.05 + 0.02 * Math.cos(u * PI * 3)), c, { gloss: CLOTH, weave: { kind: "bars", u: 1, v: 1, ink: trim } })); break; }
    case "hood": drape(c, { low: 0.2, wide: 1.1, open: 1.02, edge: trim }); h(strand(8, 10, (t, l) => { l.p.set(0, 1.43 - t * 0.08 - t * t * 0.2, -0.2 - t * 0.27); l.o.set(0, 1, -0.4 - t).normalize(); l.w = 0.24 * (1 - t) ** 0.7 + 0.03; l.h = 0.11 * (1 - t) ** 0.7 + 0.028; }, c, { gloss: CLOTH })); break;
    case "wrap": h(sheet(28, 9, (u, v, out) => { const az = u * PI * 2 - PI; skull(toward(az, PI / 2 - v * (1.02 + 0.24 * (1 - Math.cos(az)) / 2)), 1.12 + 0.07 * (1 - v) ** 2 + 0.02 * Math.abs(Math.sin(v * 9 + az * 0.7)), out); }, (u, v) => lit(c, 0.88 + 0.22 * Math.abs(Math.sin(v * 9 + (u * PI * 2 - PI) * 0.7))), { gloss: CLOTH, closed: true })); for (const s of [-1, 1]) h(strand(20, 7, (t, l) => { const az = (t - 0.5) * PI * 1.9; skull(toward(az, 0.47 + s * 0.13 * Math.cos(az * 0.9)), 1.15, l.p); l.o.copy(l.p).sub(CROWN).normalize(); l.w = 0.062; l.h = 0.035; }, s > 0 ? lit(c, 1.1) : trim, { gloss: CLOTH, weave: s > 0 ? undefined : band(2, 14) })); h(part(ball(10, 8), c, [0, 1.25, -0.42], [0, 0, 0], [0.075, 0.06, 0.05], CLOTH)); for (const s of [-1, 1]) b.add(HAIR, part(ball(9, 7), c, [s * 0.05, 1.12, -0.43], [0.1, 0, s * 0.3], [0.034, 0.11, 0.014], CLOTH)); break;
    case "headscarf": drape(c, { low: 0.16, wide: 1, open: 1.0, edge: trim, pattern: { kind: hash(seed, 11) > 0.5 ? "dots" : "floral", u: 16, v: 8, ink: against(c, trim) } }); h(part(ball(10, 8), lit(c, 0.92), [0, 0.835, 0.27], [0, 0, 0], [0.055, 0.045, 0.045], CLOTH)); for (const s of [-1, 1]) b.add(HEAD, part(ball(9, 7), c, [s * 0.05, 0.755, 0.285], [-0.2, 0, s * 0.38], [0.034, 0.085, 0.018], CLOTH)); break;
    case "veil": drape(c, { low: 0.52, wide: 1.28, open: 0.94, edge: fine ? GOLD : trim }); h(sheet(26, 1, (u, v, out) => skull(toward((u - 0.5) * 2.1, 0.72 - v * 0.13), 1.13, out), fine ? GOLD : trim, { gloss: fine ? 0.8 : 0.3, weave: band(12) })); break;
    case "wig": { const white = new THREE.Color("#f2ebde"); h(sheet(26, 8, (u, v, out) => { const az = u * PI * 2 - PI; skull(toward(az, PI / 2 - v * 1.25), 1.12 + 0.012 * Math.cos(az * 14), out); }, (u) => lit(white, 0.92 + 0.08 * Math.cos(u * PI * 28)), { gloss: 0.15, closed: true })); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) h(part(tube(1, 1, 12), white, [s * (0.395 - k * 0.02), 1.24 - i * 0.1, 0.1 - k * 0.15], [PI / 2, 0, 0], [0.056, 0.13, 0.05], 0.15)); b.add(HAIR, part(ball(10, 9), white, [0, 0.98, -0.4], [0, 0, 0], [0.075, 0.17, 0.06], 0.15)); b.add(HAIR, part(ball(12, 7), "#2a2230", [0, 1.12, -0.41], [0, 0, 0], [0.13, 0.045, 0.04], 0.4)); break; }
    case "official-cap": crown(0.29, 0.37, Y + 0.09, 0.2, "#2a2532", 0.45); h(part(turned([[0.21, 0], [0.205, 0.13], [0.15, 0.17], [0, 0.175]], 22), "#2a2532", [0, Y + 0.25, -0.13], [-0.12, 0, 0], 1, 0.45, "#443c50")); for (const s of [-1, 1]) h(part(ball(16, 8), "#322c3c", [s * 0.52, Y + 0.17, -0.18], [0, 0, s * 0.05], [0.2, 0.052, 0.014], 0.5)); h(part(ball(10, 8), GOLD, [0, Y + 0.18, 0.345], [0, 0, 0], [0.036, 0.042, 0.018], METAL)); h(stone("#2fae8c", [0, Y + 0.18, 0.36], [0.025, 0.03, 0.017])); h(part(ring(0.05, 26), GOLD, [0, Y + 0.115, -0.035], [PI / 2 - 0.2, 0, 0], [0.368, 0.368, 0.4], METAL)); break;
    case "kerchief": case "bonnet": drape(c, { low: 0.02, wide: 0.86, open: 1.02, edge: kind === "bonnet" ? new THREE.Color("#fffaf0") : trim, pattern: { kind: "dots", u: 20, v: 9, ink: against(c, dyed("#fff4e0")) } }); h(part(ball(10, 7), c, [0, 0.845, 0.26], [0, 0, 0], [0.05, 0.04, 0.04], CLOTH)); for (const s of [-1, 1]) h(part(ball(10, 7), c, [s * 0.075, 0.81, 0.29], [0, 0, s * -0.5], [0.062, 0.03, 0.022], CLOTH)); if (kind === "bonnet") h(sheet(26, 3, (u, v, out) => { const t = -2.1 + u * 4.2; out.set(Math.sin(t) * (0.36 + v * 0.1), 1.24 + Math.cos(t) * (0.34 + v * 0.09), 0.16 + v * 0.24 + 0.012 * Math.cos(t * 16) * v); }, (_u, v) => lit(c, 0.9 + v * 0.15), { gloss: CLOTH })); break;
    case "skullcap": h(sheet(30, 8, (u, v, out) => skull(toward(u * PI * 2 - PI, PI / 2 - v * 0.98), 1.125, out), c, { gloss: 0.2, closed: true, weave: { kind: "roundel", u: 10, v: 3, ink: against(c, trim) } })); h(sheet(30, 2, (u, v, out) => skull(toward(u * PI * 2 - PI, 0.64 - v * 0.17), 1.142, out), trim, { gloss: 0.25, closed: true, weave: band(22) })); h(part(ball(9, 7), trim, [0, 1.575, 0], [0, 0, 0], [0.032, 0.022, 0.032], 0.4)); break;
    case "nemes": { const blue = dyed("#2a55b0"); drape(dyed("#efc044"), { low: 0.24, wide: 1.08, open: 0.98, edge: GOLD, pattern: { kind: "stripes", u: 1, v: 11, ink: blue } }); h(sheet(26, 2, (u, v, out) => skull(toward((u - 0.5) * 2.2, 0.66 - v * 0.17), 1.14, out), GOLD, { gloss: METAL })); h(strand(6, 6, (t, l) => { l.p.set(0, 1.36 + t * 0.17, 0.375 + Math.sin(t * PI) * 0.055); l.o.set(0, 0.2, 1); l.w = 0.022 + 0.024 * Math.sin(t * PI); l.h = 0.018; }, GOLD, { gloss: METAL })); break; }
    case "wimple": drape(new THREE.Color("#fdf8ec"), { low: 0.3, wide: 1.08, open: 0.86, edge: new THREE.Color("#fffdf6") }); h(sheet(22, 6, (u, v, out) => { const t = PI * 0.5 + (u - 0.5) * 2.9; out.set(Math.cos(t) * (0.3 - v * 0.02), 0.985 - Math.sin(t) * (0.02 + v * 0.16) - v * 0.03, 0.24 - (1 - Math.sin(t)) * 0.16 - v * 0.05); }, new THREE.Color("#f6efdf"), { gloss: CLOTH })); break;
    case "keffiyeh": drape(dyed(w.headColor ?? "#f4ede0"), { low: 0.26, wide: 1.16, open: 0.98, edge: trim, pattern: { kind: "diamond", u: 26, v: 12, ink: against(dyed(w.headColor ?? "#f4ede0"), trim) } }); for (const y of [0.115, 0.185]) h(part(ring(0.085, 30), "#26222c", [0, Y + y, -0.02], [PI / 2 - 0.12, 0, 0], [0.4 - y * 0.14, 0.38 - y * 0.14, 0.4], 0.3)); break;
    case "fedora": brim(0.5, Y + 0.12, c, 0.035, 0.03); crown(0.25, 0.33, Y + 0.13, 0.26, c); h(part(ring(0.1, 22), "#2a2230", [0, Y + 0.18, -0.02], [PI / 2 - 0.1, 0, 0], [0.335, 0.335, 0.4], 0.3)); break;
    case "bowler": brim(0.45, Y + 0.12, "#2b2630", 0.04, -0.03); dome(0.345, Y + 0.14, 0.32, "#2b2630", 0.5, 1.6); break;
    case "top-hat": brim(0.47, Y + 0.14, "#23202b", 0.04, -0.03); crown(0.3, 0.3, Y + 0.15, 0.46, "#23202b", 0.6); break;
    case "helmet": case "nasal": case "visor": case "kettle": case "kabuto": {
      const iron = new THREE.Color(kind === "kabuto" ? "#3a3140" : "#8b97a8"), edge = fine || kind === "kabuto" ? GOLD : lit(iron, 1.35);
      // Plates riveted to a frame: ribs up to the crown, a band round the brow.
      h(sheet(32, 9, (u, v, out) => { const az = u * PI * 2 - PI, el = PI / 2 - v * 1.28; skull(toward(az, el), 1.13 + 0.012 * Math.cos(az * 4) * v, out); if (kind !== "kettle") out.y += 0.05 * (1 - v) ** 3; }, (u, v) => lit(iron, 0.86 + 0.24 * (0.5 + 0.5 * Math.cos(u * PI * 8)) + (1 - v) * 0.1), { gloss: 0.82, closed: true }));
      for (let i = 0; i < 4; i++) h(strand(8, 5, (t, l) => { const d = toward((i / 4) * PI * 2 + PI / 4, 1.5 - t * 1.2); skull(d, 1.142, l.p); l.o.copy(d); l.w = 0.021; l.h = 0.013; }, edge, { gloss: METAL }));
      h(sheet(30, 1, (u, v, out) => skull(toward(u * PI * 2 - PI, 0.36 - v * 0.15), 1.155, out), edge, { gloss: METAL, closed: true })); for (let i = 0; i < 16; i++) h(part(ball(6, 5), lit(edge, 1.2), skull(toward((i / 16) * PI * 2, 0.285), 1.165, v3()).toArray(), [0, 0, 0], 0.013, METAL));
      if (kind === "helmet" || kind === "nasal") { h(part(cone(9), edge, [0, 1.635, 0], [0, 0, 0], [0.032, 0.09, 0.032], METAL)); }
      if (kind === "nasal") h(part(block(0.07, 0.24, 0.05, 0.3), iron, [0, Y - 0.02, 0.4], [0.05, 0, 0], 1, METAL));
      if (kind === "kettle") brim(0.58, Y + 0.05, iron, 0.03, 0.05);
      if (kind === "kabuto") { h(part(new THREE.CylinderGeometry(0.42, 0.56, 0.24, 20, 1, true, PI * 0.32, PI * 1.36), "#a3302c", [0, Y - 0.1, -0.03], [0, 0, 0], 1, 0.7)); for (const s of [-1, 1]) h(part(block(0.05, 0.36, 0.03, 0.4), "#f0c24a", [s * 0.12, Y + 0.42, 0.24], [0, 0, -s * 0.42], 1, METAL)); }
      break;
    }
    case "boater": brim(0.5, Y + 0.13, "#f0d28a", 0.045); crown(0.33, 0.33, Y + 0.15, 0.19, "#f3d891"); h(part(tube(1, 1, 24), trim, [0, Y + 0.215, -0.03], [-0.1, 0, 0], [0.337, 0.07, 0.337], 0.3)); break;
    case "capotain": case "gat": { const c2 = kind === "gat" ? "#26222c" : "#2b2733"; brim(kind === "gat" ? 0.56 : 0.48, Y + 0.13, c2, 0.035, 0.01); crown(kind === "gat" ? 0.19 : 0.23, kind === "gat" ? 0.22 : 0.33, Y + 0.14, kind === "gat" ? 0.36 : 0.44, c2, 0.35); h(part(tube(0.97, 1, 24), kind === "gat" ? "#3a3440" : "#8a5a36", [0, Y + 0.205, -0.03], [-0.1, 0, 0], [kind === "gat" ? 0.225 : 0.33, 0.085, kind === "gat" ? 0.225 : 0.33], 0.4)); if (kind === "capotain") h(part(block(0.1, 0.1, 0.03, 0.3), "#f2c14e", [0, Y + 0.24, 0.3], [-0.1, 0, 0], 1, METAL)); break; }
    case "tricorne": case "bicorne": {
      const three = kind === "tricorne", felt = dyed(w.headColor, "#292533");
      crown(0.285, 0.35, Y + 0.11, 0.225, felt, 0.23);
      // A continuous felt brim, cocked up at the sides, with a bound edge.
      const fold = (u: number, t: number, out: V) => {
        const az = u * PI * 2, point = (0.5 + 0.5 * Math.cos(three ? az * 3 : az * 2 + PI)) ** 2;
        const r = 0.28 + 0.099 * Math.sin(t * 2.58) + point * (three ? 0.189 : 0.242) * t;
        out.set(Math.sin(az) * r, Y + 0.105 + 0.036 * Math.cos(az) + t * t * ((three ? 0.222 : 0.296) - point * 0.158), Math.cos(az) * r - 0.024);
      };
      h(sheet(42, 7, (u, v, out) => fold(u, 1 - v, out), (_u, v) => lit(felt, 1.24 - v * 0.61), { gloss: CLOTH, closed: true }));
      h(strand(42, 5, (t, l) => { fold(t, 1, l.p); l.o.set(0, 1, 0); l.w = 0.015; l.h = 0.014; }, trim, { gloss: 0.48 }));
      break;
    }
    case "cloche": dome(0.42, Y - 0.03, 0.42, c, CLOTH, 1.72); h(part(tube(1, 1, 24), trim, [0, Y + 0.05, -0.02], [-0.14, 0, 0], [0.418, 0.09, 0.418], 0.3)); brim(0.47, Y - 0.05, c, 0.03, 0.05); break;
    case "beret": case "tam": h(part(ball(22, 12), c, [0.06, Y + (kind === "tam" ? 0.2 : 0.23), -0.05], [0, 0, -0.2], kind === "tam" ? [0.46, 0.24, 0.46] : [0.45, 0.14, 0.44], CLOTH)); h(part(tube(1, 1, 22), c.clone().multiplyScalar(0.8), [0, Y + 0.12, -0.01], [-0.12, 0, 0], [0.375, 0.07, 0.375], CLOTH)); if (kind === "beret") h(part(tube(1, 1, 8), c, [0.08, Y + 0.38, -0.05], [0, 0, -0.2], [0.018, 0.07, 0.018])); break;
    case "pillbox": crown(0.3, 0.32, Y + 0.18, 0.16, c, 0.25); break;
    case "peaked-cap": case "shako": { const tall = kind === "shako"; h(part(turned(tall ? [[0.36, 0], [0.35, 0.34], [0.37, 0.4], [0, 0.42]] : [[0.36, 0], [0.37, 0.08], [0.46, 0.18], [0.44, 0.23], [0, 0.24]], 24), c, [0, Y + 0.1, -0.02], [-0.12, 0, 0], 1, 0.2)); h(part(ball(18, 8), "#1f1b26", [0, Y + 0.09, 0.35], [0.32, 0, 0], [0.25, 0.022, 0.16], 0.9)); h(part(tube(1, 1, 24), tall ? trim : c.clone().multiplyScalar(0.6), [0, Y + 0.14, -0.02], [-0.12, 0, 0], [0.368, 0.07, 0.368], 0.4)); h(part(ball(10, 8), "#f2c14e", [0, Y + (tall ? 0.36 : 0.24), 0.36], [0, 0, 0], 0.05, METAL)); break; }
    case "pith-helmet": dome(0.42, Y + 0.06, 0.4, "#efe0bd", 0.25, 1.5); brim(0.56, Y + 0.06, "#efe0bd", 0.04, 0.07); h(part(tube(1, 1, 24), "#d8c49a", [0, Y + 0.13, -0.02], [-0.1, 0, 0], [0.415, 0.06, 0.415], 0.2)); break;
    case "crown": h(part(tube(1.08, 1, 26), "#f5c542", [0, Y + 0.2, -0.02], [-0.12, 0, 0], [0.33, 0.13, 0.33], METAL)); for (let i = 0; i < 8; i++) { const t = (i / 8) * PI * 2; h(part(cone(5), "#f5c542", [Math.cos(t) * 0.345, Y + 0.33, Math.sin(t) * 0.345 - 0.03], [0, 0, 0], [0.07, 0.18, 0.05], METAL)); h(part(ball(8, 6), i % 2 ? "#d3263a" : "#2f6fd0", [Math.cos(t) * 0.35, Y + 0.2, Math.sin(t) * 0.35 - 0.02], [0, 0, 0], 0.035, 1)); } break;
    case "mian": crown(0.3, 0.33, Y + 0.14, 0.2, "#231f2b", 0.4); h(part(block(0.5, 0.045, 0.98, 0.3), "#231f2b", [0, Y + 0.38, 0], [0.05, 0, 0], 1, 0.5)); for (const z of [-0.46, 0.46]) for (let i = -2; i <= 2; i++) h(part(tube(1, 1, 6), i % 2 ? "#e2553b" : "#f3d27a", [i * 0.09, Y + 0.26, z], [0, 0, 0], [0.012, 0.2, 0.012], 0.8)); break;
    case "kanmuri": case "eboshi": crown(kind === "eboshi" ? 0.2 : 0.24, 0.29, Y + 0.15, kind === "eboshi" ? 0.42 : 0.24, "#231f2b", 0.5); if (kind === "kanmuri") h(part(block(0.12, 0.62, 0.025, 0.4), "#231f2b", [0, Y + 0.44, -0.3], [-0.24, 0, 0], 1, 0.5)); break;
    case "hennin": h(part(cone(20), c, [0, Y + 0.5, -0.24], [-0.6, 0, 0], [0.32, 0.92, 0.32], 0.35)); h(part(new THREE.CylinderGeometry(0.05, 0.3, 1.1, 14, 3, true, PI * 0.6, PI * 0.8), "#fff6ee", [0, Y + 0.24, -0.56], [0.16, 0, 0], 1, CLOTH)); break;
    case "bork": h(part(turned([[0.34, 0], [0.33, 0.4], [0.26, 0.52], [0, 0.54]], 22), "#f7f1e2", [0, Y + 0.12, -0.04], [-0.16, 0, 0], 1, CLOTH)); h(part(block(0.5, 0.72, 0.08, 0.4), "#f7f1e2", [0, Y + 0.12, -0.44], [0.12, 0, 0], 1, CLOTH)); h(part(tube(1, 1, 24), "#e6b84a", [0, Y + 0.14, -0.03], [-0.14, 0, 0], [0.352, 0.09, 0.352], METAL)); break;
    case "mobcap": dome(0.43, Y + 0.04, 0.42, "#fbf6ea", CLOTH, 1.5, 0.44); for (let i = 0; i < 20; i++) { const t = (i / 20) * PI * 2; h(part(ball(8, 6), "#fffdf6", [Math.cos(t) * 0.42, Y + 0.06 + Math.sin(t) * 0.17, Math.sin(t) * 0.39 - 0.03], [0, 0, 0], [0.085, 0.06, 0.075], CLOTH)); } h(part(tube(1, 1, 24), trim, [0, Y + 0.13, -0.05], [-0.42, 0, 0], [0.41, 0.05, 0.41], 0.3)); break;
    case "bearskin": case "fur-hat": { const tall = kind === "bearskin", f = tall ? new THREE.Color("#28222c") : new THREE.Color("#7a5638"), rows = tall ? 6 : 2; for (let j = 0; j < rows; j++) for (let i = 0; i < 15; i++) { const t = ((i + (j % 2) * 0.5) / 15) * PI * 2, r = tall ? 0.36 - Math.max(0, j - 3) * 0.05 : 0.38; h(part(ball(8, 6), f.clone().multiplyScalar(0.9 + (i % 3) * 0.12), [Math.cos(t) * r, Y + 0.1 + j * 0.1, Math.sin(t) * r - 0.02], [0, 0, 0], 0.105, 0.03)); } if (tall) dome(0.33, Y + 0.44, 0.24, f, 0.03); else dome(0.36, Y + 0.12, 0.32, c, CLOTH, 1.5); break; }
    case "galea": case "morion": { const iron = new THREE.Color(kind === "galea" ? "#d2a24a" : "#b4bfce"); dome(0.42, Y + 0.01, 0.41, iron, METAL, 1.6); if (kind === "galea") { h(part(block(0.7, 0.06, 0.1, 0.4), iron, [0, Y + 0.1, 0.36], [0.2, 0, 0], 1, METAL)); for (const s of [-1, 1]) h(part(block(0.06, 0.3, 0.2, 0.4), iron, [s * 0.38, 1.05, 0.08], [0, 0, s * -0.08], 1, METAL)); for (let i = 0; i < 9; i++) { const t = -0.9 + i * 0.24; h(part(ball(9, 7), "#c9302c", [0, Y + 0.02 + Math.cos(t) * 0.52, Math.sin(-t) * 0.46], [0, 0, 0], [0.05, 0.12, 0.09], 0.1)); } } else { brim(0.52, Y + 0.05, iron, 0.03, -0.09); for (let i = 0; i < 8; i++) { const t = -0.85 + i * 0.24; h(part(ball(8, 6), iron, [0, Y + Math.cos(t) * 0.44, Math.sin(t) * 0.42], [0, 0, 0], [0.025, 0.09, 0.09], METAL)); } } break; }
    case "phrygian": case "chullo": dome(0.41, Y + 0.02, 0.4, c, CLOTH, 1.6); h(part(ball(14, 10), c, [0, Y + 0.4, kind === "phrygian" ? 0.1 : -0.02], [kind === "phrygian" ? 0.7 : 0, 0, 0], [0.16, 0.2, 0.15], CLOTH)); if (kind === "chullo") { for (const s of [-1, 1]) h(part(ball(10, 8), trim, [s * 0.38, 1.05, 0.02], [0, 0, 0], [0.06, 0.18, 0.12], CLOTH)); h(part(tube(1, 1, 24), trim, [0, Y + 0.08, -0.02], [-0.12, 0, 0], [0.415, 0.09, 0.415], CLOTH)); } break;
    case "headtie": dome(0.405, Y, 0.38, c, CLOTH, 1.55); for (const [x, y, z, r] of [[-0.18, 0.4, 0.06, 0.24], [0.2, 0.44, 0.04, 0.25], [0, 0.36, 0.18, 0.2], [0.02, 0.5, -0.08, 0.2]]) h(part(ball(14, 9), x > 0 ? c.clone().multiplyScalar(1.12) : c, [x, Y + y, z], [0.2, 0, x * -1.6], [r, r * 0.7, r * 0.42], 0.25)); break;
    case "jaguar": case "eagle": { const f = new THREE.Color(kind === "jaguar" ? "#e0a03c" : "#8a5a36"); dome(0.45, Y + 0.03, 0.44, f, 0.2, 1.7); if (kind === "jaguar") { for (const s of [-1, 1]) h(part(ball(10, 8), f, [s * 0.28, Y + 0.42, -0.02], [0, 0, 0], [0.1, 0.12, 0.06], 0.2)); for (let i = 0; i < 14; i++) { const t = i * 2.4; h(part(ball(7, 5), "#3a2618", [Math.cos(t) * 0.36, Y + 0.12 + (i / 14) * 0.26, Math.sin(t) * 0.36 - 0.05], [0, 0, 0], 0.045, 0.2)); } h(part(ball(14, 9), f, [0, Y + 0.26, 0.38], [0.2, 0, 0], [0.2, 0.11, 0.15], 0.3)); } else { h(part(cone(8), "#f2b63a", [0, Y + 0.18, 0.5], [1.9, 0, 0], [0.12, 0.34, 0.12], 0.7)); for (let i = -2; i <= 2; i++) h(part(ball(8, 7), i % 2 ? "#f3ead6" : f, [i * 0.1, Y + 0.44, -0.2], [-0.5, 0, -i * 0.2], [0.05, 0.22, 0.02], 0.2)); } break; }
    default: dome(0.4, Y + 0.02, 0.37, c, CLOTH, 1.5);
  }
  if (w.hatTrim === "feather") { h(strand(7, 5, (t, l) => { l.p.set(0.34 + Math.sin(t * 1.4) * 0.05, Y + 0.18 + t * 0.34, 0.05 - t * t * 0.42); l.o.set(1, 0.3, 0); l.w = 0.055 * Math.sin(PI * (0.12 + 0.86 * t)); l.h = 0.012; }, (t) => blend(trim, "#fff6e0", t * 0.7), { gloss: 0.4 })); h(part(ball(9, 7), GOLD, [0.35, Y + 0.18, 0.06], [0, 0, 0], 0.028, METAL)); }
  if (w.hatTrim === "cockade") { h(part(ball(14, 6), trim, [0.33, Y + 0.24, 0.13], [0, 1.2, 0], [0.065, 0.065, 0.02], 0.3)); h(part(ball(10, 6), "#fff6e6", [0.345, Y + 0.24, 0.138], [0, 1.2, 0], [0.036, 0.036, 0.018], 0.3)); }
  if (w.hatTrim === "ribbon") for (const s of [-1, 1]) b.add(HAIR, part(ball(9, 7), trim, [s * 0.05 - 0.02, Y - 0.05, -0.43], [0.15, 0, s * 0.2], [0.032, 0.14, 0.012], 0.3));
}
/** Cloth and masks over the face. */
export function masked(b: Build, B: HeadBones, a: CharacterAppearance) {
  const k = a.wearing.mask ?? "none", H = B.HEAD; if (k === "none") return;
  if (k === "beak" || k === "bauta") { const c = k === "beak" ? "#8a6a42" : "#fbf6ea"; b.add(H, sheet(18, 9, (u, v, out) => skull(toward((u - 0.5) * 2, 0.36 - v * 0.95), 1.08, out), new THREE.Color(c), { gloss: 0.5 })); b.add(H, part(cone(12), c, [0, 1.07, k === "beak" ? 0.56 : 0.45], [PI / 2 + (k === "beak" ? 0.3 : 0.5), 0, 0], [0.09, k === "beak" ? 0.42 : 0.16, 0.09], 0.5)); for (const s of [-1, 1]) b.add(H, part(ball(12, 7), "#17111a", [s * 0.135, 1.185, 0.368], [0, s * 0.36, 0], [0.055, 0.05, 0.014], 0.9)); return; }
  const c = k === "ruband" || k === "yashmak" ? new THREE.Color("#fbf6ea") : dyed(a.wearing.headColor ?? "#2c2733"), top = k === "ruband" || k === "grille" ? 0.5 : k === "litham" ? -0.16 : -0.14, low = k === "litham" ? -1.0 : -1.3;
  b.add(H, sheet(20, 8, (u, v, out) => { const az = (u - 0.5) * 2.7, el = top + (low - top) * v; skull(toward(az, el), 1.09 + v * 0.06, out); if (v > 0.55) out.y -= (v - 0.55) * (k === "litham" ? 0 : 0.35); out.z += 0.008 * Math.cos(az * 9) * v; }, (u, v) => lit(c, 0.9 + 0.1 * Math.cos((u - 0.5) * 24) * v), { gloss: CLOTH, weave: k === "grille" ? { kind: "dots", u: 14, v: 8, ink: lit(c, 0.35) } : undefined }));
}
