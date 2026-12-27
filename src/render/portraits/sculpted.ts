import type { CharacterAppearance, CharacterFace } from "../../core/character";
import { generateEyeAlignment, generateEyeDetail, generateFace } from "../../core/character";
import { mix } from "../characters/pixels";

const luma = (c: string) => {
  const v = parseInt(c.slice(1, 7), 16);
  return (0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255;
};
import { clothColours, fabricLight } from "../characters/cloth";
import type { Expression as Face } from "./constructed";
import { MAT, Raster, tones, type Mat, type Pt, type Tones } from "./raster";
import { smallMemoryDevice } from "../../runtime/device";

export const SCULPTED_WIDTH = 64;
export const SCULPTED_HEIGHT = 80;

const HAT = 6 as Mat;
const SHIRT = 7 as Mat;
const INNER = 8 as Mat;
const COLLAR = 9 as Mat;
const CLOAK = 10 as Mat;
const VEST = 11 as Mat;
const SHAWL = 12 as Mat;
const PLUME = 13 as Mat;
const LOWER = 14 as Mat;
const APRON = 15 as Mat;
const FELT_BAND = 16 as Mat;
const LAPEL = 17 as Mat;
const CHAIN = 18 as Mat;
const PRINT = 19 as Mat;
const BEAD = 20 as Mat;
const DRAPE = 21 as Mat;
const PURPLE = 22 as Mat;

/** Screen position of the model origin (between the eyes, a little behind). */
const OX = 31;
const YAW = 0.5;
/** Screen pixels per model unit. */
const SCALE = 1.12;
const COS = Math.cos(YAW);
const SIN = Math.sin(YAW);
const LIGHT = norm([-0.5, 0.62, 0.6]);
const METAL_LIGHT = norm([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);

type V = [number, number, number];
type Hit = [number, number];

function norm([x, y, z]: V): V {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}
// Model coordinates are small enough to square directly in the ray marcher.
const len2 = (x: number, y: number) => Math.sqrt(x * x + y * y);
const len3 = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function sphere(p: V, cx: number, cy: number, cz: number, r: number) {
  return len3(p[0] - cx, p[1] - cy, p[2] - cz) - r;
}
function ellipsoid(p: V, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number) {
  const x = p[0] - cx, y = p[1] - cy, z = p[2] - cz;
  const k0 = len3(x / rx, y / ry, z / rz);
  const k1 = len3(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return (k0 * (k0 - 1)) / (k1 || 1e-6);
}
/** An ellipsoid whose outline in x and y runs from an ellipse (n = 2) toward a rounded box; its section at x = 0 does not change. */
function squaredEgg(p: V, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, n: number) {
  const x = p[0] - cx, y = p[1] - cy, z = p[2] - cz;
  const k0 = Math.hypot((Math.abs(x / rx) ** n + Math.abs(y / ry) ** n) ** (1 / n), z / rz);
  const k1 = len3(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return (k0 * (k0 - 1)) / (k1 || 1e-6);
}
function capsule(p: V, a: V, b: V, r: number) {
  const pa = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const h = clamp((pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2), 0, 1);
  return len3(pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h) - r;
}
/** Vertical capped cylinder centred at (cx, cy, cz). */
function cylinder(p: V, cx: number, cy: number, cz: number, r: number, h: number) {
  const dx = len2(p[0] - cx, p[2] - cz) - r, dy = Math.abs(p[1] - cy) - h;
  return Math.min(Math.max(dx, dy), 0) + len2(Math.max(dx, 0), Math.max(dy, 0));
}
/** A point turned about a level axis through height cy: front-to-back through cz, or side-to-side when `sideways`. */
function tip(p: V, cy: number, cz: number, a: number, sideways = false): V {
  const c = Math.cos(a), s = Math.sin(a), dy = p[1] - cy;
  if (sideways) return [p[0] * c - dy * s, cy + p[0] * s + dy * c, p[2]];
  const dz = p[2] - cz;
  return [p[0], cy + dy * c - dz * s, cz + dy * s + dz * c];
}
/** Torus lying flat around the vertical axis through (cx, cz). */
function torus(p: V, cx: number, cy: number, cz: number, R: number, r: number, sx = 1, sz = 1) {
  const q = len2((p[0] - cx) / sx, (p[2] - cz) / sz) - R;
  return len2(q, p[1] - cy) - r;
}
function smin(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
}
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

/** Headroom, in model units above the usual top of the frame, that a tall hat or dressed head needs.
 * The bust sits that much lower in the picture and loses the same off the chest. */
const TALL: Record<string, number> = { "top-hat": 5, gat: 3, eboshi: 5, headtie: 5, fontange: 5, pouf: 5, beehive: 3 };

type Model = {
  /** The highest a shape may stand, and how many pixels the bust is lowered to show it. */
  top: number;
  drop: number;
  a: CharacterAppearance;
  face: CharacterFace;
  age: number;
  female: boolean;
  child: boolean;
  seed: string;
  ramps: Record<number, Tones>;
  skin: Tones;
  hair: Tones;
  headW: number;
  headH: number;
  jawW: number;
  chinY: number;
  chinR: number;
  cheek: number;
  chinOut: number;
  chinW: number;
  jawCorner: number;
  socket: number;
  earOut: number;
  earSize: number;
  cleft: boolean;
  ridge: number;
  nose: { len: number; out: number; wide: number; tip: number; tipZ: number; hump: number; droop: number };
  mouthW: number;
  mouthY: number;
  neck: number;
  /** Adult ageing, with a stable individual onset. */
  old: number;
  sag: number;
  /** Heavy (+1) to lean (-1). */
  full: number;
  lip: Tones;
  upper: number;
  lower: number;
  eyeX: number;
  hairline: number;
  shoulder: number;
  iris: string;
};

function roll(m: { seed: string }, key: string) {
  let h = 2166136261;
  for (const ch of m.seed + key) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10007) / 10007;
}
/** A trait's roll: mostly the family's where there is a lineage, so kin share it, partly the person's own. */
const trait = (m: { seed: string; lineage?: string }, key: string) =>
  m.lineage ? roll({ seed: m.lineage }, key) * 0.7 + roll(m, key) * 0.3 : roll(m, key);
const spread = (m: { seed: string; lineage?: string }, key: string, span: number) => (trait(m, key) * 2 - 1) * span;

const NOSES: Record<string, [len: number, out: number, wide: number, tip: number, hump: number, droop: number]> = {
  straight: [7.5, 3.4, 1.15, 1.8, 0, 0],
  aquiline: [8.5, 4.4, 1.05, 1.6, 1.8, 0.5],
  hooked: [8.9, 4.5, 1.15, 1.9, 2, 1.8],
  broad: [6.6, 2.7, 2.7, 2.6, 0, 0],
  bulbous: [6.8, 3.4, 1.7, 3.4, 0, 0.4],
  snub: [5, 2.9, 1.25, 1.9, 0, -1.6],
  short: [5.2, 2.8, 1.2, 1.7, 0, 0],
  narrow: [8.3, 3.8, 0.75, 1.2, 0.4, 0],
  flat: [5.2, 1.5, 2.6, 2.3, 0, 0],
};
const MOUTHS: Record<string, [w: number, u: number, l: number]> = {
  narrow: [5.5, 0.8, 1.1],
  soft: [6.6, 1, 1.3],
  full: [7.2, 1.5, 1.9],
  wide: [8.6, 1, 1.3],
};

function nostrilAt(m: Model, side: number): V {
  return [side * (0.85 + m.nose.wide * 0.77), 1.1 - m.nose.len, m.nose.tipZ - m.nose.out * 0.55 + 0.1];
}

function identitySeed(a: CharacterAppearance, face: CharacterFace) {
  if (a.faceSeed) return a.faceSeed;
  const { hairTexture, ...anatomy } = face;
  return JSON.stringify([anatomy, a.head, a.jaw]);
}

/** Eye colour, from skin lightness and a roll on the face. Shared with the
 * map sprites so a person's eyes match in both. */
function portraitFace(a: CharacterAppearance): CharacterFace {
  return a.face ?? generateFace(a.faceSeed ?? `face:${a.skin}:${a.head}:${a.jaw}`, 0, 30);
}

export function irisOf(a: CharacterAppearance, face = portraitFace(a)) {
  if (a.eyeColor) return a.eyeColor;
  const lightness = [1, 3, 5].reduce((sum, i) => sum + parseInt(a.skin.slice(i, i + 2), 16), 0) / 3;
  const irises =
    lightness > 205 ? ["#3f5f7a", "#4a6a50", "#6a5030", "#3a2418", "#5a6a78"]
    : lightness > 175 ? ["#3a2418", "#5a4020", "#3a2418", "#4a6a50"]
    : ["#2a1810", "#2e1c14", "#3a2418"];
  const seed = identitySeed(a, face);
  return irises[Math.floor(roll({ seed }, "iris") * irises.length)];
}

function model(a: CharacterAppearance, age: number): Model {
  const face = portraitFace(a);
  const female = a.physique?.sex === "female";
  const child = age < 14;
  const seed = identitySeed(a, face);
  const s = { seed, lineage: a.lineage };
  const grey = clamp((age - 36 - trait(s, "grey-onset") * 14) / 42, 0, 0.85);
  const lightness = [1, 3, 5].reduce((sum, i) => sum + parseInt(a.skin.slice(i, i + 2), 16), 0) / 3;
  const rec = a.record ?? {};
  // Sun deepens and warms the skin; illness drains it toward grey, or a fever flushes it.
  const sunned = mix(a.skin, "#6a3a22", (rec.sun ?? 0) * 0.07);
  const skinHex = rec.sick === "fever" ? mix(sunned, "#cc4a3a", 0.22)
    : mix(sunned, rec.sick === "pallor" ? "#a2ac96" : "#b4ae9e", rec.sick === "pallor" ? 0.3 : rec.pale ? 0.2 : 0);
  const skin = tones(skinHex, "skin");
  const hair = tones(mix(a.hairColor, "#c8c4c0", grey), "hair");
  const old = clamp((age - 36 - trait(s, "age-onset") * 10) / 40, 0, 1);
  const sag = clamp((age - 56 - trait(s, "age-onset") * 8) / 24, 0, 1);
  const youth = !child ? clamp((38 - age) / 20, 0, 1) : 0;
  const painted = ["rouge", "lipstick", "whitened"].includes(a.wearing.makeup ?? "");
  const lipBase = painted ? mix(skinHex, "#b0242c", 0.72) : mix(skinHex, lightness > 170 ? "#c4506a" : "#7a2e3c", (female ? 0.35 : 0.25) * (1 - old * 0.4));
  const ph = a.physique ?? { strength: 50, sex: "unspecified" as const };
  const strength = ph.strength ?? 50, mass = ph.mass ?? 50, full = clamp((mass - 50) / 45, -1, 1);
  let headW = 13.8, headH = 16.5, jawW = 10.9, chinY = -15.5, chinR = 4.2;
  switch (a.head) {
    case "round": headW += 1.3; headH -= 1.3; jawW += 1.1; chinY += 0.5; break;
    case "long": headW -= 0.9; headH += 1.9; chinY -= 1.3; break;
    case "broad": headW += 2; jawW += 1.9; break;
    case "oval": jawW -= 1.2; chinY -= 0.8; break;
  }
  switch (a.jaw) {
    case "square": jawW += 2; chinR += 0.9; break;
    case "pointed": jawW -= 2.2; chinR -= 1.1; chinY -= 0.8; break;
    case "soft": jawW += 0.6; chinR += 0.4; break;
    case "small": jawW -= 1.1; chinY += 0.8; break;
  }
  if (face.chin === "long") chinY -= 1;
  if (face.chin === "short") chinY += 0.9;
  if (female) { jawW -= 1.9; chinR -= 0.9; chinY += 0.7; headW -= 0.4; }
  if (child) { jawW -= 2; chinY += 3; chinR -= 1; }
  jawW += full * 1.3 + sag * 0.4 - (rec.gaunt ?? 0) * 0.7;
  chinY -= sag * 0.5;
  // Every adult face keeps a chin between these; the extremes read as caricature.
  chinY = clamp(chinY, child ? -13.5 : -17.6, child ? -11 : -14.2);
  // A head nearer square, and a jaw that never narrows to a point.
  headH -= 2.4;
  jawW = Math.max(jawW, headW * (child ? 0.72 : female ? 0.7 : 0.75));
  chinR += 0.8;
  headW += spread(s, "head-w", 1.5);
  headH += spread(s, "head-h", 1.8);
  jawW += spread(s, "jaw-w", 1.9);
  chinR = Math.max(child ? 3 : 3.6, chinR + spread(s, "chin-r", 0.7));
  chinY += spread(s, "chin-y", 1.3);
  if (!child) jawW = clamp(jawW, headW * (female ? 0.63 : 0.67), headW * (female ? 0.9 : 0.97));
  const [len0, out, wide, tip, hump, droop] = NOSES[face.nose] ?? NOSES.straight;
  const len = len0 + old * 0.7;
  const noseLen = (len + spread(s, "nose-len", 1.3)) * (child ? 0.65 : female ? 0.88 : 1);
  const noseBase = 1.5 - noseLen + droop * -0.35;
  const bridge = face.noseBridge ?? "average";
  const projection = (out + (bridge === "high" ? 0.9 : bridge === "low" ? -0.8 : 0) + spread(s, "nose-out", 0.8)) * (child ? 0.6 : female ? 0.85 : 1);
  const cheekPlane = Math.max(12, -1.5 + (headW + 1) * Math.sqrt(Math.max(0, 1 - ((noseBase - 4.5) / headH) ** 2)));
  const [mw, u, l] = MOUTHS[face.mouth] ?? MOUTHS.soft;

  const c = clothColours(a.wearing);
  const cloth = tones(c.top, "cloth");
  const upper = Math.max(0.9, u + 0.1 + (female ? 0.2 : 0) + spread(s, "upper", 0.5) - old * 0.5);
  // The lower lip is usually a little fuller than the upper, never twice it.
  const lower = clamp(l + 0.3 + (female ? 0.2 : 0) + spread(s, "lower", 0.5) - old * 0.3, 1, upper * 1.3 + 0.2);
  const worn = a.wearing.headwear ?? "none";
  const room = child ? 0 : TALL[worn] ?? (worn === "none" ? TALL[a.wearing.hairdress ?? ""] ?? 0 : 0);
  return {
    top: 27 + room, drop: Math.round(room * SCALE),
    a, face, age, female, child, seed, skin, hair, lip: tones(lipBase, "skin"),
    ramps: {
      [MAT.skin]: skin,
      [MAT.hair]: hair,
      [MAT.cloth]: cloth,
      [CHAIN]: tones("#b5b9b8", "cloth"),
      [PRINT]: tones(c.trim, "cloth"),
      // Faience blue, carnelian or green stone, by wearer.
      [BEAD]: tones((["#3f8fa0", "#b5482f", "#3d7a5c"] as const)[Math.min(2, Math.floor(roll({ seed }, "bead") * 3))], "cloth"),
      [LAPEL]: tones(mix(c.top, cloth.light, 0.22), "cloth"),
      [MAT.trim]: tones(c.trim, "cloth"),
      [MAT.metal]: tones({ gold: "#d9a441", silver: "#c8ccd4", copper: "#c07040", bone: "#e8dcc0", shell: "#f0e0d0", jet: "#34303c" }[a.adornment?.metal ?? "gold"] ?? "#d9a441", "cloth"),
      [HAT]: tones(c.hat, "cloth"),
      [FELT_BAND]: tones(mix(c.hat, "#191824", 0.58), "cloth"),
      [SHIRT]: tones("#e8e4da", "cloth"),
      [INNER]: tones(c.inner, "cloth"),
      [COLLAR]: tones(a.wearing.garment === "coat" ? "#edeae2" : c.top, "cloth"),
      [CLOAK]: tones(c.cloak, "cloth"),
      [VEST]: tones(c.vest, "cloth"),
      [SHAWL]: tones(c.shawl, "cloth"),
      [PLUME]: tones(c.plume, "cloth"),
      [DRAPE]: tones(c.drape, "cloth"),
      [PURPLE]: tones("#6d2c52", "cloth"),
      [LOWER]: tones(c.lower, "cloth"),
      [APRON]: tones(c.apron, "cloth"),
    },
    headW, headH, jawW, chinY, chinR,
    // Most cheekbones are quiet; a few people have them high and sculpted.
    cheek: Math.max(1.4, 2.2 + trait(s, "cheekbone") ** 1.8 * (!child ? female ? 2.3 : 1.8 : 2.6) + full * 0.8 + youth * 0.65 - old + (female ? 0.4 : 0) - (rec.gaunt ?? 0) * 0.8),
    // From a chin that falls back under the lip to a firm one. Further forward than this it is a ball in three-quarter view.
    chinOut: child ? spread(s, "chin-out", 0.9)
      : trait(s, "chin-profile") < 0.07 ? -0.8 : (female ? 0.05 : 0.15) + trait(s, "chin-out") * (female ? 0.55 : 0.7),
    // Much wider than this and the chin's far side shows as a ball in three-quarter view.
    chinW: child ? 1.12 : 1 + trait(s, "chin-width") * 0.3 + (a.jaw === "square" ? 0.08 : a.jaw === "pointed" ? -0.1 : 0) - (female ? 0.05 : 0),
    // The angle of the jaw under the ear: absent on most faces, square and low on some.
    jawCorner: child ? 0 : clamp((trait(s, "jaw-angle") - 0.45) * 2.2 + (a.jaw === "square" ? 0.5 : a.jaw === "pointed" || a.jaw === "small" ? -0.4 : 0) - (female ? 0.3 : 0), 0, 1.3),
    socket: 2.9 + trait(s, "eye-depth") * 0.6,
    earOut: 1.4 + trait(s, "ear-out") ** 3 * 1.5,
    earSize: spread(s, "ear-size", 0.7),
    cleft: !female && !child && trait(s, "cleft") > 0.72,
    ridge: female || child ? 1.3 + trait(s, "brow-ridge") * 0.35 : 1.6 + trait(s, "brow-ridge") ** 1.5 * 1.6,
    nose: {
      len: noseLen,
      out: projection,
      tipZ: cheekPlane + 0.45 + projection * 0.66,
      // A low bridge goes with broad wings.
      wide: Math.max(0.7, wide + (bridge === "low" ? 0.45 : 0) + spread(s, "nose-wide", 0.4)) * (female ? 0.92 : 1),
      tip: tip + spread(s, "nose-tip", 0.45),
      hump, droop,
    },
    mouthW: (mw + 2 + spread(s, "mouth-w", 1.4)) * (child ? 0.75 : 1),
    // A short or a long upper lip.
    mouthY: noseBase + (chinY - chinR * 0.55 - noseBase) * (0.38 + trait(s, "philtrum") * 0.1),
    upper, lower,
    neck: (8.6 + (strength - 50) * 0.03 + full * 1 - (female ? 1.4 : 0)) * (child ? 0.85 : 1),
    old, sag, full,
    eyeX: 5.9 + (face.eyeSpacing === "wide" ? 0.7 : face.eyeSpacing === "close" ? -0.4 : 0) + spread(s, "eye-x", 0.5),
    hairline: 11.3 + ({ low: -1.5, average: 0, high: 1.8, "widows-peak": 0 }[face.hairline] ?? 0)
      + old * (female ? 0.5 : 1 + trait(s, "recession") * 2.3),
    shoulder: 21.5 + (strength - 50) * 0.07 + full * 2.2 + (a.height ?? 0) * 0.8 - (female ? 3 : 0) - old * 1.5 - (child ? 6 : 0),
    iris: irisOf(a, face),
  };
}

// ---------------------------------------------------------------- the bust as distance fields

const BARE = ["none", "loincloth", "skirt"];
// The sprite draws a skirt with a bodice or blouse above it unless it has no sleeves.
// A robe folded left over right and held by a sash (kosode, hanfu, deel) has the crossed collar of `robe`, not an open front.
const garmentOf = (w: CharacterAppearance["wearing"]) => (w.garment === "skirt" && w.sleeves !== "none" ? "shirt" : w.garment === "open-robe" && w.front === "cross" ? "robe" : w.garment);
/** Dressed hair in the styles the bust has: shaved, worn up or worn down. The rest keep the person's own. */
const DRESSED: Partial<Record<NonNullable<CharacterAppearance["wearing"]["hairdress"]>, CharacterAppearance["hair"]>> = {
  shaven: "bald", crest: "topknot",
  heian: "long", long: "long", locs: "long", bob: "bob", afro: "curls",
};
/** Hair and wigs the bust models as their own mass, not as a cut of the person's hair. */
const PERIOD = ["periwig", "ringlets", "fontange", "close-curls", "pouf", "hedgehog", "tied", "powdered", "chonmage", "queue", "tonsure", "shimada", "bun", "beehive",
  "braids", "braid-loops", "sidelock", "pompadour", "rolls", "crown-braid", "side-buns", "horns"];
const HIDES_HAIR = ["hood", "headscarf", "veil", "wrap", "turban", "helmet", "galea", "wig", "kabuto", "jaguar", "eagle", "nemes", "wimple", "hennin", "dastar", "keffiyeh", "headtie"];

/** Fibonacci points on a unit sphere, for placing curls. */
const DIRS: V[] = Array.from({ length: 90 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 90, r = Math.sqrt(1 - y * y), t = i * 2.39996;
  return [Math.cos(t) * r, y, Math.sin(t) * r];
});

/** Body-space point, head-space point: the head turns and nods on the neck while the body holds still. */
type Scene = (pb: V, ph: V) => Hit;

function build(m: Model): Scene {
  const a = m.a, n = m.nose, hw = a.wearing.headwear, style = DRESSED[a.wearing.hairdress ?? "none"] ?? a.hair;
  const tex = style === "curls" && m.face.hairTexture === "straight" ? "curly" : m.face.hairTexture;
  const garment = garmentOf(a.wearing);
  const curly = tex === "curly" || tex === "coiled" || style === "curls";
  const hidden = HIDES_HAIR.includes(hw);
  const hatted = !["none", "band", "fillet", "plume", "visor", "crown"].includes(hw);
  const nY = 1.5 - n.len; // nose tip height
  const mouthY = m.mouthY;

  const cranium = (p: V) => ellipsoid(p, 0, 4.5, -1.5, m.headW, m.headH, m.headW + 1);
  const adult = !m.child;
  const [jawY, jawHeight, jawDepth]: V = adult ? m.female ? [-5.5, 11, 10.2] : [-4.8, 11.7, 9.3] : [-6, 10.5, 10.5];
  const root: V = [0, 4.4, 10.3];
  const point: V = [0, nY + 0.65 - n.droop * 0.35, n.tipZ];
  const bridge: V = [0, (root[1] + point[1]) * 0.5, (root[2] + point[2]) * 0.5 + n.hump * 0.55];
  const head = (p: V) => {
    let d = cranium(p);
    // A square jaw is the same egg with a squarer outline from the front and the same profile from the
    // side. Added masses, at the corners or under the chin, read as swellings.
    d = smin(d, squaredEgg(p, 0, jawY, 2.5, m.jawW, jawHeight, jawDepth, 2 + m.jawCorner * 0.9), 6);
    const cz = (adult ? 8 : 6.3) + m.chinOut;
    d = smin(d, adult
      ? ellipsoid(p, 0, m.chinY + m.chinR * 0.45, cz, m.chinR * m.chinW, m.chinR * 0.85, m.chinR * 0.85)
      : sphere(p, 0, m.chinY + m.chinR * 0.6, cz, m.chinR), 3.5);
    if (m.cleft) d = smax(d, -capsule(p, [0, m.chinY + m.chinR * 0.9, cz + m.chinR - 0.2], [0, m.chinY - 0.2, cz + m.chinR * 0.7], 0.5), 0.4);
    const cheekY = (adult ? m.female ? -2 : -1.7 : -2.5) - m.sag * 1.2;
    // Inside the skull's width, or a narrow head grows lumps at the cheekbones.
    const cheekX = Math.min(m.eyeX + 2.5, m.headW * 0.93 - m.cheek);
    for (const side of [-1, 1]) d = smin(d, adult
      ? ellipsoid(p, side * cheekX, cheekY, 6.2, m.cheek * 0.95, m.cheek * (m.female ? 0.95 : 0.72), m.cheek)
      : sphere(p, side * cheekX, cheekY, 6.2, m.cheek), 4);
    if (m.sag > 0.1) for (const side of [-1, 1])
      d = smin(d, ellipsoid(p, side * (m.jawW - 2.8), -10 - m.sag, 5.2, 2 + m.sag * 0.5, 3.8, 3), 2 * m.sag);
    d = smin(d, capsule(p, [-7.5, 5.2, 9.2], [7.5, 5.2, 9.2], m.ridge), 3);

    d = smax(d, -sphere(p, -m.eyeX, 1.8, 13.2, m.socket), 1.6);
    d = smax(d, -sphere(p, m.eyeX, 1.8, 13.2, m.socket), 1.6);
    const ridge = Math.min(capsule(p, root, bridge, 1 + n.wide * 0.28), capsule(p, bridge, point, 0.86 + n.wide * 0.27));
    const tip = ellipsoid(p, 0, point[1], point[2] - 0.2, n.tip * 0.78, 1.1 + n.tip * 0.16, n.tip * 0.78);
    const wings = ellipsoid(p, 0, nY + 0.35, n.tipZ - n.out * 0.55 - 0.8, 1.4 + n.wide * 1.24, 1.1, 1.35);
    d = smin(d, smin(smin(ridge, tip, 1.25), wings, 1.4), 1.95);
    d = smin(d, ellipsoid(p, 0, mouthY, 9.1, m.mouthW * 0.69, 3.3, 3.1), 2.5);
    // Ears.
    const ear = 4.6 + m.earSize + m.old * 0.8;
    d = smin(d, ellipsoid(p, -m.headW + 0.4, -m.old * 0.6, -0.5, m.earOut, ear, 3), 1.2);
    d = smin(d, ellipsoid(p, m.headW - 0.4, -m.old * 0.6, -0.5, m.earOut, ear, 3), 1.2);

    return d;
  };
  const neck = (p: V) => capsule(p, [0, -10, -2], [0, -30, -2 - m.old * 1.5], m.neck + clamp((-p[1] - 17) / 13, 0, 1) * 1.2);
  const torso = (q: V) => {
    const s = m.shoulder;
    // Age rounds the upper back: the shoulders ride up and forward toward the head.
    const p: V = [q[0], q[1] - m.old * 1.8, q[2] + m.old * 1.2];
    // Shoulders slope from the neck, then the chest falls away out of frame.
    // Shoulders sit level and high, as the sprite's do.
    const sy = -29.5;
    const innerY = -26.5;
    let d = capsule(p, [-s, sy, -3], [-5, innerY, -2.5], 6);
    d = smin(d, capsule(p, [s, sy, -3], [5, innerY, -2.5], 6), 5);
    d = smin(d, ellipsoid(p, 0, -52, -2, s + 5, 20, 11), 7);
    d = smin(d, capsule(p, [-s - 1, -31, -3], [-s - 3, -62, -1], 6), 2.5);
    d = smin(d, capsule(p, [s + 1, -31, -3], [s + 3, -62, -1], 6), 2.5);
    // The neck flares into the shoulders along the trapezius.
    return smin(d, neck(p), 5.5);
  };

  // Hair: a shell over the cranium masked by the hairline, then the style's own masses.
  // Temple hair and sideburns come down in front of the ear to its middle, as the sprite's do.
  const temple = (p: V) => clamp((Math.abs(p[0]) - (m.headW - 4.5)) * 0.8, 0, 1) * clamp((6 - p[2]) * 0.4, 0, 1) * 6.5;
  const hairPhase = trait(m, "hairline-tufts") * Math.PI * 2;
  const part = trait(m, "hair-part") < 0.25 ? 0 : trait(m, "hair-part") < 0.75 ? -4 : 4;
  const fringe = trait(m, "fringe-length");
  const frontLine = m.hairline + 2.2;
  const hairMask = (p: V) => p[1] - (frontLine - clamp((3 - p[2]) * 0.9, 0, 26) - (Math.abs(p[0]) > m.headW - 3.5 ? 6 : 0) - temple(p) + Math.abs(Math.sin(p[0] * 0.9 + 1)) * 1.1 - Math.max(0, Math.sin(p[0] * 0.72 + hairPhase)) ** 6 * 1.2);
  // Hair stands out at the sides, as the sprite's mass does, without growing taller.
  /** How far the hair stands off the skull, which a band round it must clear. */
  const textureVolume = { straight: 0.85, wavy: 1.1, curly: 1.2, coiled: 1.5 }[tex];
  const hairDepth = (style === "bald" || hidden ? 0 : m.female && style === "original" ? 1.7 : { cropped: 1.3, original: 2.8, curls: 3.4, bob: 3, long: 2.6, braid: 1.4, topknot: 1.4 }[style] ?? 2.4) * textureVolume;
  /** The extra volume hair carries at the sides. */
  const sideVolume = { straight: 0.65, wavy: 1.3, curly: 1.8, coiled: 2.2 }[tex] * (style === "cropped" ? 0.4 : 1);
  const sides = (p: V) => (!hidden && style !== "bald" ? sideVolume * clamp(Math.abs(p[0]) / m.headW, 0, 1) : 0);
  const hairShell = (p: V, t: number) =>
    smax(cranium(p) - t - Math.max(0, p[1] - m.hairline + 2) * 0.12 - sides(p), -hairMask(p), 1);
  const curlSize = tex === "coiled" ? 1.25 : style === "cropped" ? 1.9 : 2.6;
  const curlCentres = curly && !hidden && style !== "bald" ? DIRS.map((dir): V => {
    const extra = hairDepth + sideVolume * Math.abs(dir[0]) + Math.max(0, dir[1]) * 1.2 - curlSize * 0.35;
    return [dir[0] * (m.headW + extra), 4.5 + dir[1] * (m.headH + extra), -1.5 + dir[2] * (m.headW + extra + 1)];
  }).filter(c => hairMask(c) >= -1 && (style === "curls" || c[1] > 4.5 - (m.headH + 1.5) * 0.3)) : [];
  if (curly && !hidden && (style === "bob" || style === "long"))
    for (const side of [-1, 1]) for (let k = 0; k < (style === "bob" ? 5 : 10); k++)
      curlCentres.push([side * (m.headW + 1.7 + Math.sin(k * 1.7 + hairPhase) * 0.6), -3 - k * 3.1, 4.5]);
  const curlRadii = curlCentres.map((_, i) => curlSize * (0.9 + Math.sin(i * 2.4 + hairPhase) * 0.18));
  const dress = a.wearing.hairdress ?? "none";
  const period = PERIOD.includes(dress) && !hidden && (!m.child || dress === "sidelock");
  /** A cap of hair from above the forehead, down over the temples and ears to the nape. */
  const coifLine = (x: number, z: number) => m.hairline + 2.6 - (x / m.headW) ** 2 * 5 - clamp((7.5 - z) * 3.2, 0, 27);
  const coif = (p: V, t: number) => smax(cranium(p) - t, coifLine(p[0], p[2]) - p[1], 1);
  /** Hair drawn back off the forehead into curls rolled over the ears and a queue behind: a man's own hair tied, or the powdered wig. */
  const rolled = (p: V, tiers: number): number => {
    const q: V = [-Math.abs(p[0]), p[1], p[2]], W = m.headW;
    let d = smin(coif(p, 2.5), ellipsoid(p, 0, m.hairline + 2.6, 4.5, W - 3, 3.4, 6.5), 2.2);
    if (d < 2 && p[1] > m.hairline - 2) d += 0.22 * Math.abs(Math.sin(p[0] * 1.5));
    for (let k = 0; k < tiers; k++) d = smin(d, capsule(q, [-W - 0.8, -0.5 - k * 4.6, 5.5], [-W - 1, -1 - k * 4.6, -6], 2.3), 0.4);
    return smin(d, capsule(p, [0, -5, -W - 1.5], [0, -21, -W - 3], 2.1), 2);
  };
  const periodHair = (p: V): number => {
    const q: V = [-Math.abs(p[0]), p[1], p[2]], W = m.headW, HL = m.hairline, top = 4.5 + m.headH;
    const parting = (depth: number) => depth * Math.exp(-(p[0] * p[0]) / 2) * clamp((p[1] - HL) / 3, 0, 1) * clamp((p[2] + 9) / 5, 0, 1);
    const ripple = (size: number) => Math.sin(p[0] * 1.3 + Math.sin(p[2] * 0.9 + hairPhase)) * Math.sin(p[1] * 1.2 + p[2] * 0.7) * size;
    switch (dress) {
      case "tied": case "powdered": return rolled(p, 1);
      // A plait from behind each ear, forward over the shoulder to the chest.
      case "braids": {
        let d = coif(p, 1.6) + parting(0.9);
        for (let k = 0; k < 11; k++) d = smin(d, sphere(q, -W - 0.8 - Math.min(k, 6) * 0.3, -1 - k * 3.3, -1 + Math.min(k, 6) * 1.25, 2.4 - k * 0.06), 0.3);
        return d;
      }
      // The crown shaved, a fringe left over the brow, and the side hair plaited into a loop behind each ear.
      case "braid-loops": {
        let d = smax(coif(p, 1.3), -ellipsoid(p, 0, top, -1, W * 0.72, 8.5, W + 2), 1);
        d = Math.min(d, smax(cranium(p) - 1.1, ellipsoid(p, 0, HL - 0.4, W, 6, 3.2, 9), 0.9));
        for (let k = 0; k < 9; k++) d = smin(d, sphere(q, -W - 2, -7 + Math.cos(k * 0.7) * 5.4, -3 + Math.sin(k * 0.7) * 3.2, 1.7), 0.25);
        return d;
      }
      // One plait left on the near side of a shaved head, curling at its end.
      case "sidelock": {
        let d = ellipsoid(p, -W + 1.5, 9, 0, 2.6, 3.4, 3.4);
        for (let k = 0; k < 8; k++) d = smin(d, sphere(p, -W - 1.1 - Math.sin(k * 0.5) * 0.9, 6 - k * 2.7, 0.5 + (k > 5 ? (k - 5) * 1.3 : 0), 2.3 - k * 0.05), 0.3);
        return d;
      }
      // Swept up full and soft from the face over a pad to a knot on the crown.
      case "pompadour": return smin(smin(coif(p, 2.2), ellipsoid(p, 0, HL + 3.6, 0.5, W + 1.6, 6.2, W + 1.2), 2.6), sphere(p, 0, top + 1.2, -4, 4.1), 1.2);
      // A roll pinned up each side of the parting, the rest in curls round the collar.
      case "rolls": {
        let d = smin(coif(p, 1.8), capsule(q, [-6.2, HL + 3.6, 0], [-3.6, HL + 4.8, 8], 2.9), 0.6);
        for (let k = 0; k < 6; k++) {
          const t = k * 0.32;
          d = smin(d, sphere(q, -(W + 1.6) * Math.cos(t), -9.5 + Math.sin(k * 2.1 + hairPhase) * 1.1, -1.5 - (W + 2.6) * Math.sin(t), 3.1), 0.35);
        }
        return smin(d, ellipsoid(p, 0, -3, -7, W + 0.8, 8, W - 1.5), 1.5) + parting(0.7);
      }
      // A thick plait wound round the head above the hairline.
      case "crown-braid": {
        let d = coif(p, 1.5) + parting(0.7);
        for (let k = 0; k < 16; k++) {
          const t = k * Math.PI / 8, y = HL + 2.6 + Math.cos(t) * 1.9, s = Math.sqrt(Math.max(0.05, 1 - ((y - 4.5) / m.headH) ** 2));
          d = smin(d, sphere(p, (W * s + 1) * Math.sin(t), y, -1.5 + ((W + 1) * s + 1) * Math.cos(t), 2.15), 0.2);
        }
        return d;
      }
      // A flat coil of hair standing off each ear.
      case "side-buns": return smin(coif(p, 1.5) + parting(0.9), ellipsoid(q, -W - 2.8, 0.5, -1, 3.3, 5.8, 5.8), 0.8);
      // Two bound plaits crossed over the head, their ends standing up above the brow.
      case "horns": {
        const d = smin(coif(p, 1.6) + parting(0.8), capsule(q, [-W + 1, HL + 2.4, -6], [-4, HL + 3.6, 5.5], 1.7), 0.5);
        return smin(d, capsule(q, [-4, HL + 3.6, 5.5], [-5.6, HL + 10, 6.8], 1.8), 0.4);
      }
      // The pate shaved from the brow to the crown, the rest oiled back into a tail folded forward along it.
      case "chonmage": {
        const sides = smax(coif(p, 1.4), -ellipsoid(p, 0, top, 3, W * 0.62, 7, W), 1);
        return Math.min(sides, capsule(p, [0, top - 0.2, -9.5], [0, top + 1.9, 3], 1.9), sphere(p, 0, top - 1.4, -10.5, 2.8));
      }
      // The Manchu queue: shaved back to the crown, the rest plaited down the back.
      case "queue": {
        let d = smax(coif(p, 1.8), p[2] - 2 + Math.max(0, p[1] - 9) * 0.55, 1.2);
        for (let k = 0; k < 9; k++) d = Math.min(d, sphere(p, 0, 1 - k * 3.8, -W - 1.8 - Math.min(k, 3) * 0.3, 2.3));
        return d;
      }
      // A ring of hair round a shaved crown.
      case "tonsure": return smax(smax(cranium(p) - 1.5, -hairMask(p), 1), -sphere(p, 0, top + 3.5, -2, 10.2), 0.8);
      // Edo: a puffed forelock, wings swept out over the ears, a folded knot on the crown and a roll at the nape.
      case "shimada": {
        let d = smin(coif(p, 1.8), ellipsoid(p, 0, HL + 3.2, 6, 6.8, 3, 5), 1.5);
        d = smin(d, ellipsoid(q, -W - 1, 3, -2.5, 3.6, 7, 6.5), 1.5);
        d = smin(d, ellipsoid(p, 0, top + 2.6, -6.5, 4.6, 3.2, 6.2), 1);
        return smin(d, ellipsoid(p, 0, -4.5, -W - 1, 6.5, 5, 4), 1.5);
      }
      // Drawn smooth from a parting into a knot high at the back.
      case "bun": return smin(coif(p, 1.6), sphere(p, 0, top - 1.8, -W + 3.5, 5), 1.3) + parting(0.8);
      // Backcombed into a dome over the crown.
      case "beehive": return smin(coif(p, 2), ellipsoid(p, 0, HL + 5.5, -2.5, W + 1.4, 13, W + 1.2), 3);
      case "periwig": {
        // Two peaks either side of the parting; curls in tiers over each shoulder and down the back.
        let d = smin(coif(p, 3.2), ellipsoid(q, -5, HL + 5.4, 2.5, 5.4, 5.2, 7), 2);
        d = smin(d, capsule(q, [-W - 1.5, 5, 0], [-W - 3.6, -31, 5.5], 5.2), 2.5);
        d = smin(d, ellipsoid(p, 0, -12, -8, W + 3.5, 27, W - 1), 2.5);
        for (let k = 0; k < 10; k++) {
          d = smin(d, sphere(q, -W - 3.4 - Math.sin(k * 2.1 + hairPhase) * 1.2, 7 - k * 3.9, 5.5 + Math.cos(k * 1.7) * 1.1, 3.1), 0.25);
          if (k > 1) d = smin(d, sphere(q, -W + 0.6 - Math.sin(k * 1.3) * 0.8, 5 - k * 3.9, 8.5 + k * 0.25, 2.5), 0.25);
        }
        return d + parting(1.7) + (d < 2 ? ripple(0.3) : 0);
      }
      case "ringlets": {
        // Flat over the crown from a centre parting, a knot high behind, ringlets bunched at each side to the shoulder.
        let d = smin(coif(p, 1.5), sphere(p, 0, HL + 3.5, -11, 4.6), 1.5);
        for (let k = 0; k < 6; k++)
          d = smin(d, sphere(q, -W - 2.6 - Math.sin(k * 2.3 + hairPhase) * 0.9, 3.5 - k * 3.4, 3.5 + Math.cos(k * 1.9), 3 - k * 0.12), 0.25);
        return d + parting(0.9);
      }
      case "fontange": {
        // Curls built up over the forehead, the rest drawn into a knot, a long curl on each side of the neck.
        let d = smin(coif(p, 2.2), sphere(p, 0, HL + 2, -12, 5), 1.5);
        for (let k = 0; k < 2; k++) d = smin(d, sphere(q, -4.2 - k * 4.6, HL + 3.6 - k * 2.4, 8 - k * 3, 2.7), 0.3);
        for (let k = 0; k < 5; k++) d = smin(d, sphere(q, -W + 0.6 - Math.sin(k * 2 + hairPhase) * 0.5, -7 - k * 3.3, -5 + k * 1.3, 2.3), 0.25);
        return d + parting(0.9) + (d < 2 ? ripple(0.2) : 0);
      }
      case "close-curls": {
        // Small curls all over, close to the head, off the forehead.
        let d = coif(p, 1.5);
        for (const c of closeCurls) d = smin(d, sphere(p, c[0], c[1], c[2], 1.9), 0.2);
        return smin(d, sphere(p, 0, -6, -13.5, 3.8), 1.2);
      }
      case "pouf": {
        // Raised high over a pad, rolls over the ears, a curl down each side of the neck.
        let d = smin(coif(p, 2.4), ellipsoid(p, 0, HL + 6, -3, W + 0.4 - clamp((p[1] - HL - 6) * 0.12, 0, 2), 14.2, W), 3);
        for (let k = 0; k < 2; k++) d = smin(d, capsule(q, [-W - 1.3, -1.5 - k * 4.8, 5], [-W - 1.5, -2 - k * 4.8, -6], 2.4), 0.25);
        for (let k = 0; k < 5; k++) d = smin(d, sphere(q, -W + 1.6 - Math.sin(k * 2 + hairPhase) * 0.5, -10 - k * 3.3, -4 + k * 1.5, 2.4), 0.25);
        return d;
      }
      default: {
        // The hedgehog: frizzed out wide all round, long curls loose behind.
        const halo = smax(ellipsoid(p, 0, 7, -3, W + 6.5, m.headH + 5.5, W + 4.5), -ellipsoid(p, 0, -2, 13, W - 1.2, 15.5, 11), 2);
        let d = smin(coif(p, 2.6), halo, 2);
        for (let k = 0; k < 2; k++) d = smin(d, capsule(q, [-W + 1 - k * 3, -5, -8], [-W - 2.5 + k * 4, -29, -4.5 - k], 3), 1.5);
        return d + (d < 3 ? ripple(0.7) : 0);
      }
    }
  };
  const closeCurls = dress === "close-curls" ? DIRS.map((dir): V => [dir[0] * (m.headW + 1.6), 4.5 + dir[1] * (m.headH + 1.6), -1.5 + dir[2] * (m.headW + 2.6)])
    .filter(c => c[1] > m.hairline + 1 - clamp((7.5 - c[2]) * 3.2, 0, 27)) : [];
  /** The fontange: pleated lace standing in tiers over the forehead, its lappets hanging behind. */
  const lace = (p: V): number => {
    if (dress !== "fontange" || !period || hatted) return 99;
    // Three tiers, each stepping in from the one below.
    const y0 = m.hairline + 3, tall = m.top - 0.4 - y0, t = clamp((p[1] - y0) / tall, 0, 1), step = Math.floor(Math.min(t * 3, 2.999));
    const half = 7.6 - step * 1.4 + (t * 3 - step) * 0.9;
    return Math.max(Math.abs(p[2] - 10.5) - 0.8, Math.abs(p[0]) - half, y0 - p[1], p[1] - y0 - tall) + 0.3 * Math.abs(Math.sin(p[0] * 2.3));
  };
  /** What is worn in the hair, where the three-quarter view sees it: on the near side of the crown. */
  const ornament = (p: V): [number, Mat] => {
    const kind = a.wearing.hairOrnament;
    if (!kind || kind === "none" || kind === "net" || hidden || hatted || m.child) return [99, MAT.trim];
    const W = m.headW, top = 4.5 + m.headH, at: V = [-W * 0.5, top - 0.4, 3];
    switch (kind) {
      // A bow: two loops and a knot.
      case "ribbon": return [Math.min(ellipsoid(p, at[0] - 2.6, at[1] + 1.4, at[2], 2.6, 1.7, 1.3), ellipsoid(p, at[0] + 2.6, at[1] + 1.6, at[2], 2.6, 1.7, 1.3), sphere(p, at[0], at[1] + 1.2, at[2] + 0.3, 1.1)), MAT.trim];
      case "flower": return [Math.min(...[0, 1, 2, 3, 4].map(k => sphere(p, at[0] + Math.cos(k * 1.257) * 1.7, at[1] + 1.2 + Math.sin(k * 1.257) * 1.7, at[2] + 1, 1.2))), MAT.trim];
      case "comb": return [Math.max(Math.abs(len2(p[0], p[1] - top + 5) - 6.2) - 0.8, Math.abs(p[2] + 6) - 0.9, top - 0.5 - p[1]), MAT.metal];
      // A feather tied upright at the back of the crown, leaning away.
      case "feather": {
        const lean = (p[1] - top) * 0.28, across = len2((p[0] + 2 + lean) * 0.55, (p[2] + 8 + lean * 0.5) * 2.2);
        return [Math.max(across - 1.15 + Math.max(0, p[1] - top - 7) * 0.35, top - 2 - p[1], p[1] - top - 10.5), PLUME];
      }
      // A band high on the brow, with a drop at the parting.
      case "diadem": {
        const y = m.hairline + 1.6, front = -1.5 + (W + 1) * Math.sqrt(Math.max(0.05, 1 - ((y - 4.5) / m.headH) ** 2));
        return [Math.min(Math.max(Math.abs(cranium(p) - 2.7) - 0.55, Math.abs(p[1] - y + Math.max(0, 6 - p[2]) * 0.12) - 0.75, -p[2] - 6), sphere(p, 0, y - 1.9, front + 1.6, 1.05)), MAT.metal];
      }
      case "pins": return [Math.min(capsule(p, [-3, top + 1, -7], [-9, top + 4.5, -8], 0.5), capsule(p, [3, top + 1, -7], [9, top + 4.5, -8], 0.5), sphere(p, -9, top + 4.5, -8, 1), sphere(p, 9, top + 4.5, -8, 1)), MAT.metal];
      default: return [Math.min(...[-2, -1, 0, 1, 2].map(k => capsule(p, [k * 1.5, top, -7], [k * 4.6, top + 6 - Math.abs(k), -8], 0.5))), MAT.metal];
    }
  };
  const hair = (p: V): number => {
    if (style === "bald" || hidden) return 99;
    if (period) {
      const d = periodHair(p);
      return hatted ? smax(smax(d, -(hatAt(p) - 0.7), 0.5), -cover(p), 0.4) : d;
    }
    if (tex === "wavy") p = [p[0] - Math.sin(p[1] * 0.55 + hairPhase) * (style === "cropped" ? 0.25 : 0.7), p[1], p[2]];
    const tall = hatted ? 0.7 : 1;
    let d = hairShell(p, hairDepth);
    // A parting on the near side of the crown.
    if (!curly && style !== "cropped" && p[2] > -4 && d < 2) d += 0.7 * Math.exp(-((p[0] - part) ** 2));
    if (tex === "coiled" && (style === "original" || style === "curls")) d = Math.min(d, smax(ellipsoid(p, 0, 7 * tall, -2, m.headW + 4, m.headH + 2 * tall, m.headW + 5), -hairMask(p), 1));
    if (!hatted && (style === "original" || style === "bob")) {
      if (part === 0) {
        d = smin(d, ellipsoid(p, -4.8, frontLine + 1.5 - fringe * 0.6, 10.5, 5.5, 2.6, 3), 1);
        d = smin(d, ellipsoid(p, 4.8, frontLine + 1.5 - fringe * 0.6, 10.5, 5.5, 2.6, 3), 1);
      } else d = smin(d, ellipsoid(p, -part * 0.6, frontLine + 1.5 - fringe * 0.6, 10.5, 9, 3, 3.5), 2);
    }
    if (style === "bob") {
      // Falls past the ears to the jaw, framing the face, with a fringe.
      d = smin(d, smax(smax(ellipsoid(p, 0, 1, -1.5, m.headW + 3, 17.5, m.headW + 3.2), p[2] - 7 + Math.max(0, -p[1] - 4) * 0.2, 1.5), -(p[1] - m.chinY - 3), 1), 2);
    }
    if (m.female && (style === "long" || style === "braid"))
      d = smin(d, smax(ellipsoid(p, 0, 3, -2, m.headW + 2.4, m.headH + 2, m.headW + 2.6), p[2] - 5, 1.5), 2);
    if (style === "long") {
      d = Math.min(d, smax(ellipsoid(p, 0, -12, -7, m.headW + 2, 32, m.headW - 1), p[2] + 3 - Math.max(0, Math.abs(p[0]) - 6) * 0.9, 2));
      d = smin(d, capsule(p, [-m.headW + 0.5, -2, 1], [-m.headW - 2.5, -40, 3], 2.6), 2);
    }
    if (style === "braid") for (let k = 0; k < 8; k++) d = Math.min(d, sphere(p, -m.headW + 0.5 - k * 0.35, -5 - k * 3.6, 3.5, 2.1 - k * 0.08));
    // Buns sit at the back: a topknot high on the crown, a woman's gathered hair low at the nape.
    if (style === "topknot") d = smin(d, sphere(p, 0, m.headH + 3.5, -7, 4.6), 1.2);
    if (style === "original" && m.female) d = smin(d, sphere(p, 0, -1, -15.5, 4.8), 1.5);
    if (curly && d < 5) {
      if (tex === "curly") d += 0.3;
      for (let i = 0; i < curlCentres.length; i++) {
        const c = curlCentres[i];
        d = smin(d, sphere(p, c[0], c[1], c[2], curlRadii[i]), 0.18);
      }
    } else if (!curly) {
      // Strands: shallow grooves radiating from the crown.
      const ang = Math.atan2(p[0], p[2] + 3);
      if (d < 2) d += (style === "cropped" ? 0.18 : tex === "wavy" ? 0.4 : 0.28) * Math.abs(Math.sin(ang * 5 + (tex === "wavy" ? Math.sin(p[1] * 0.5) * 1.8 : p[1] * 0.06)));
    }
    if (tex === "coiled" && d < 2)
      d += Math.sin(p[0] * 2.1 + Math.sin(p[2])) * Math.sin(p[1] * 1.7 + p[2] * 0.9) * 0.22;
    if (tex === "curly" && d < 2)
      d += Math.sin(p[0] * 1.2 + Math.sin(p[2] * 0.8)) * Math.sin(p[1] * 1.1 + p[2] * 0.7) * 0.45;
    if (hatted) d = smax(smax(d, -(hatAt(p) - 0.7), 0.5), -cover(p), 0.4);
    return d;
  };

  const beard = (p: V): number => {
    const b = a.beard;
    if (b === "none" || b === "stubble" || m.child) return 99;
    const jaw = head(p);
    const below = p[1] - (mouthY + 1.4 + clamp(Math.abs(p[0]) - m.mouthW / 2, 0, 9) * 0.95 - Math.max(0, p[2] - 9) * 0.6);
    const mouthHole = ellipsoid(p, 0, mouthY - 0.3, 11.5, m.mouthW / 2 + 0.6, 1.4, 4);
    let d = 99;
    const shell = (t: number) => smax(smax(jaw - t, below, 1), -mouthHole, 0.6);
    switch (b) {
      case "short": d = smax(shell(1.8), -p[2] - 6, 1); break;
      case "long": d = smin(smax(shell(2.2), -p[2] - 6, 1), ellipsoid(p, 0, m.chinY - 5, 6.5, 7, 9, 5.5), 3); break;
      case "forked": d = smin(smax(shell(2.2), -p[2] - 6, 1), Math.min(ellipsoid(p, -2.8, m.chinY - 5, 7, 3.4, 8, 4), ellipsoid(p, 2.8, m.chinY - 5, 7, 3.4, 8, 4)), 2.5); break;
      case "goatee": d = smax(shell(2), Math.abs(p[0]) - 3.6, 1); break;
      case "sideburns": d = smax(smax(jaw - 1.3, Math.abs(p[0]) > 0 ? m.headW - 5 - Math.abs(p[0]) : 0, 1), -p[1] - 8, 1); break;
      case "chinstrap": d = smax(shell(1.2), smax(-(jaw + 0.2) + 0 * p[1], p[1] - m.chinY - 3.5 + clamp(-p[2] + 6, 0, 8) * -0.9, 1), 1); break;
    }
    if (b !== "sideburns" && b !== "chinstrap") {
      const w = m.mouthW / 2 + 0.55;
      const u = clamp(Math.abs(p[0]) / w, 0, 1);
      const y = mouthY + 1.7 + 0.28 * Math.sin(u * Math.PI) - 1.25 * u * u;
      const z = 12.95 - 1.7 * u * u;
      const halfHeight = 0.65 + 0.65 * Math.sin(u * Math.PI);
      d = Math.min(d, len3(Math.max(0, Math.abs(p[0]) - (w - 0.65)) / 0.72, (p[1] - y) / halfHeight, (p[2] - z) / 1.12) * 0.72 - 0.72);
      if (b === "handlebar") {
        d = Math.min(d, capsule(p, [-w, mouthY + 1.2, 11.2], [-w - 1.8, mouthY + 3, 10.4], 0.8));
        d = Math.min(d, capsule(p, [w, mouthY + 1.2, 11.2], [w + 1.8, mouthY + 3, 10.4], 0.8));
      }
    }
    if (d > 3) return d;
    // Locks falling from the jaw: grooves that run down and in toward the chin.
    return d + (tex === "curly" || tex === "coiled" ? 0.32 : 0.22) * Math.sin(p[0] * 1.5 + Math.sin(p[1] * 0.45) * (tex === "wavy" || tex === "curly" ? 1.6 : 0.4));
  };

  // Clothing: a shell over the torso, opened at the neck to the garment's cut, over an under-layer where one shows.
  const mat = a.wearing.material ?? "wool";
  const thick = ["fur", "hide", "felt"].includes(mat) ? 1.5 : mat === "silk" ? 0.8 : 1.05;
  const collar = (p: V) => p[1] + 25 - Math.abs(p[0]) * 0.5;
  const crewEdge = (p: V) => p[1] + 22.5 + Math.max(0, p[2] + 2) * 0.53 - 0.073 * p[0] * p[0];
  const vee = (p: V, depth: number, slope: number, off = 0) => Math.max(-28 - depth + slope * Math.abs(p[0] - off) - p[1], -2 - p[2]);
  const round = (p: V) => ellipsoid(p, 0, -27.5, 6.5, 7, 4, 7);
  /** The neck opening: negative inside it. */
  // A collared dress or blouse buttons to a small round neck.
  const collared = garment !== "tee" && a.wearing.motif === "collar" && !["coat", "robe", "open-robe", "gown", "poncho", "suit"].includes(garment);
  const neckwear = a.wearing.neckwear;
  const tied = neckwear === "necktie" || neckwear === "bow-tie";
  const tailored = (garment === "coat" && a.wearing.cut === "fitted") || (tied && (garment === "coat" || garment === "shirt"));
  const cut = (p: V): number => {
    if (garment === "tee" || (tailored && garment === "shirt")) return 99;
    if (collared) return Math.min(round(p) + 1.5, Math.max(Math.abs(p[0]) - 0.8, -(p[1] + 32), -2 - p[2]));
    switch (garment) {
      case "shirt": return vee(p, 4, 1.4);
      case "coat": return tailored ? vee(p, 18, 1.8) : vee(p, 15, 0.95);
      case "robe": return vee(p, 13, 1.25, 2.5);
      case "open-robe": return Math.min(round(p), Math.max(Math.abs(p[0]) - 4.5, -2 - p[2]));
      case "dress": return a.wearing.hem === "calf" ? round(p) : ellipsoid(p, 0, -28, 7, 10, 5.5, 7);
      case "gown": return Math.max(Math.abs(p[0]) - 11, -(p[1] + 31.5), -2 - p[2]);
      // A head-hole, not a scoop: the poncho's own colour must fill the bust.
      case "poncho": return ellipsoid(p, 0, -27.5, 3, 4, 3, 4);
      case "suit": return ellipsoid(p, 0, -25, 2, 6.2, 2.4, 9);
      default:
        return a.wearing.motif === "placket" ? Math.min(round(p), Math.max(Math.abs(p[0]) - 0.9, -(p[1] + 36), -2 - p[2])) : round(p);
    }
  };
  const teeShell = (p: V) => smin(torso(p), ellipsoid(p, 0, -44, -1.6, m.shoulder + 1, 17, 9.5), 3) - thick;
  const cloth = (p: V): number => {
    if (BARE.includes(garment) || d0(p) > 6) return 99;
    if (garment === "tee") return smax(teeShell(p), crewEdge(p), 0.45);
    let d = smax(torso(p) - thick, collar(p), 1);
    if (garment === "wrap") {
      // Draped from the near shoulder across the chest; the far shoulder stays bare.
      d = smax(d, p[1] + 24 + (p[0] + 6) * 0.85, 1);
      if (d < 1.5) d += 0.35 * Math.sin((p[0] * 0.85 - p[1]) * 0.9);
      return d;
    }
    d = smax(d, -cut(p), 0.5);
    if (a.wearing.sleeves === "none") d = smax(d, Math.abs(p[0]) - (m.shoulder - 3), 1);
    if (garment === "gown") d = smin(d, Math.min(sphere(p, -m.shoulder + 2, -30, -2, 5), sphere(p, m.shoulder - 2, -30, -2, 5)), 2);
    if (garment === "poncho") d = smin(d, smax(ellipsoid(p, 0, -34, -2, m.shoulder + 9, 8, 12), collar(p) - 1, 1), 3);
    if (garment === "coat" && !tailored) {
      // Lapels: the cloth rolls back along the opening.
      const e = cut(p);
      const width = p[1] > -30 ? 2.7 : p[1] > -32 ? 1.3 : 3.6;
      if (p[2] > 1 && e > 0 && e < width) d -= 1.15 * (1 - e / width);
    }
    if (d < 1.5) {
      const r = len2(p[0], p[1] + 26);
      if (r > 8) d += (mat === "silk" ? 0.45 : 0.3) * Math.sin(Math.atan2(p[0], -(p[1] + 26)) * 9 + r * 0.15) * clamp((r - 8) / 8, 0, 1);
      if (mat === "fur" && -cut(p) < 2.5) d -= 0.5 * Math.abs(Math.sin(p[0] * 2.2) * Math.sin(p[1] * 2.2));
    }
    return d;
  };
  const d0 = (p: V) => torso(p);
  /** What shows inside the opening: a white shirt under a coat, an inner robe's collar, an open robe's inner garment. */
  const under = (p: V): number => {
    if (tailored) {
      const open = tied ? 0 : Math.max(0, 2.6 - Math.abs(p[0])) * clamp((p[2] + 1) / 6, 0, 1);
      const band = smax(neck(p) - thick, p[1] + 19.6 + Math.max(0, p[2] + 1) * 0.34 + open, 0.45);
      const inner = smin(band, smax(torso(p) - thick * 0.72, collar(p) + 0.5, 1), 0.65);
      return garment === "coat" ? Math.max(inner, Math.min(cut(p) - 0.15, -collar(p))) : inner;
    }
    if (!["coat", "robe", "open-robe"].includes(garment)) return 99;
    let d = smax(torso(p) - thick * 0.6, collar(p) + 0.5, 1);
    if (garment === "robe") d = smax(d, -(cut(p) + 2.2), 0.4);
    d = smax(d, -round(p) + (garment === "robe" ? 0 : 1.5), 0.5);
    if (garment === "coat") {
      // Shirt collar points either side of the knot.
      d = Math.min(d, capsule(p, [-4.5, -25.5, 5.5], [-1.8, -29.5, 8.4], 1), capsule(p, [4.5, -25.5, 5.5], [1.8, -29.5, 8.4], 1));
    }
    return garment === "coat" ? Math.max(d, cut(p) - 0.15) : d;
  };
  const shirtCollar = (p: V): number =>
    garment === "shirt" && !collared && !tailored ? Math.min(capsule(p, [-5, -25.5, 5], [-2.2, -30, 8.2], 1.15), capsule(p, [5, -25.5, 5], [2.2, -30, 8.2], 1.15)) : 99;
  /** A white turned-down collar lying flat round the neck, its points rounded. */
  const whiteCollar = (p: V): number =>
    collared && !tailored ? Math.min(capsule(p, [-5.6, -25.4, 4.6], [-1.4, -29.4, 8.6], 1.25), capsule(p, [5.6, -25.4, 4.6], [1.4, -29.4, 8.6], 1.25)) : 99;
  function tailoring(p: V, shell: number): Hit {
    const x = Math.abs(p[0]), y = p[1], z = p[2];
    if (tailored && z > -2 && y < -17 && y > -49) {
      // Two collar leaves fold from the neckband down to a point beside the knot.
      const tipY = -30.1 + Math.abs(x - (tied ? 4.1 : 5.4)) * 1.6;
      const leaf = Math.max(y + 20.3 + Math.max(z, 0) * 0.29, tipY - y, x - m.neck + 0.4, 1.6 - x);
      let hit: Hit = [Math.max(shell - thick - 0.7, leaf), COLLAR];
      const drop = -24 - y;
      if (tied && z > 1) {
        const knot = Math.max(x - (2.5 - clamp(drop, 0, 3) * 0.43), -drop - 0.8, drop - 2.8);
        const blade = Math.max(x - (0.95 + clamp(drop - 2.8, 0, 15) * 0.12), 2.55 - drop, drop - 23 + x);
        const bow = Math.max(x - 4.5, Math.abs(drop - 0.75) - 0.58 - x * 0.24);
        const pattern = neckwear === "bow-tie" ? bow : Math.min(knot, blade);
        const distance = Math.max(shell - thick - (drop < 2.8 ? 1.25 : 0.55), pattern, garment === "coat" ? cut(p) + 0.35 : -99, vested && w.waistcoat !== "cardigan" ? vestOpening(p) + 0.2 : -99);
        if (distance < hit[0]) hit = [distance, MAT.trim];
      }
      if (garment === "coat" && y < -23) {
        const edge = cut(p);
        const width = clamp((y + 46) * 0.37, 0, 6.5) - Math.max(0, 2.7 - Math.abs(y + 28.5) * 1.7);
        const lapel = Math.max(shell - thick - 0.72, -edge, edge - width, collar(p));
        if (lapel < hit[0]) hit = [lapel, LAPEL];
      }
      return hit;
    }
    if ((neckwear === "cravat" || neckwear === "neckerchief") && y < -17 && y > -34) {
      const top = y + 20.6 + Math.max(0, z) * 0.24;
      const hem = -25.5 - Math.max(0, 3.4 - x) * clamp(z / 6, 0, 1) - y;
      return [Math.max(neck(p) - 1.65, top, hem), neckwear === "cravat" ? SHIRT : MAT.trim];
    }
    return [99, MAT.trim];
  }
  const cape = (p: V): number => {
    if (!a.wearing.mantle && !a.wearing.cloak) return 99;
    let d = smax(torso(p) - thick - 1.3, collar(p) - (a.wearing.cloak ? 3 : 0.5), 1);
    d = smax(d, -(p[1] + 42 - Math.sin(p[0] * 0.5) * 1.2), 1);
    d = smax(d, -Math.max(Math.abs(p[0]) - 3.5, -2 - p[2]), 0.5);
    return d < 1.5 ? d + 0.3 * Math.sin(p[0] * 0.7) : d;
  };
  // The layers the G sprite draws over the garment, in the same colours.
  const w = a.wearing;
  const shawled = !!w.shawl && w.shawl !== "none";
  /** The shoulder cloth: a band over the left shoulder and across the chest toward the right hip. */
  const sash = (p: V): number => {
    if (!w.shoulderCloth || w.cloak || shawled) return 99;
    return smax(torso(p) - thick - 0.9, Math.abs(p[1] + 27 - 1.05 * (p[0] - 12)) / 1.45 - 2.4, 0.6);
  };
  /** A toga or palla: wool over the left shoulder and arm, across the chest and under the right arm. Its second value is the height above the band's middle. */
  const drape = (p: V): [number, number] => {
    if (!w.drape || w.drape === "none") return [99, 0];
    const u = (p[1] + 29 - 1.05 * (p[0] - 12)) / 1.45;
    const over = Math.max(-(u + 6.5), u - 3.6 - Math.max(0, p[0] - 5) * 2.4);
    const d = smax(torso(p) - thick - 1.25, over, 0.7);
    return [d < 1.5 ? d + 0.32 * Math.sin(u * 1.5 + p[0] * 0.25) : d, u];
  };
  /** A shawl over the shoulders to the elbow, opening in a V to the pin, its two ends falling below. */
  const shawl = (p: V): number => {
    if (!shawled) return 99;
    const s = smax(torso(p) - thick - 1.1, collar(p) - 1, 1);
    const open = Math.max(Math.abs(p[0]) - (p[1] + 38) * 0.8, 2 - p[2]);
    const upper = smax(smax(s, -(p[1] + 39), 1), -open, 0.5);
    const ends = Math.max(Math.abs(Math.abs(p[0]) - 1.7) - 1.5, -(p[1] + 52), 1 - p[2]);
    return Math.min(upper, smax(s, ends, 0.5));
  };
  const vested = !!w.waistcoat && w.waistcoat !== "none" && !BARE.includes(garment) && garment !== "poncho" && !(garment === "coat" && w.front === "closed");
  /** A waistcoat open in a V to its buttons: over a shirt, or inside an open coat. */
  const vestOpening = (p: V) => Math.max(Math.abs(p[0]) - (p[1] + 41) * 0.6, -2 - p[2]);
  const vest = (p: V): number => {
    if (!vested) return 99;
    if (w.waistcoat === "jacket") {
      const front = Math.max(Math.abs(p[0]) - (3.1 + clamp((p[1] + 40) * 0.2, 0, 4)), -2 - p[2]);
      const shell = garment === "tee" ? teeShell(p) : torso(p) - thick;
      return Math.max(shell - 1.25, collar(p) - 1.8, -front);
    }
    if (w.waistcoat === "cardigan") {
      let d = smax(torso(p) - thick - 1, collar(p) + 0.5, 1);
      d = smax(d, -Math.max(Math.abs(p[0]) - Math.max(1.4, (p[1] + 36) * 0.7), -2 - p[2]), 0.5);
      return d < 1 ? d + 0.12 * Math.abs(Math.sin(p[0] * 2.4)) : d;
    }
    let d = smax(torso(p) - (garment === "coat" ? thick * 0.8 : thick + 0.6), collar(p) + 1.5, 1);
    // Sleeveless: the shirt's sleeves show at the armholes.
    d = smax(d, Math.abs(p[0]) - (m.shoulder - 2.5), 1);
    if (garment === "coat") d = Math.max(d, cut(p) - 0.15);
    return smax(d, -vestOpening(p), 0.5);
  };
  const hooded = w.hood === "down" && hw !== "hood";
  /** A hood worn down: its bag bunched behind the neck with a roll round it, and on the
   * medieval hood a cape over the shoulders cut into tongues at the edge. */
  const hood = (p: V): number => {
    if (!hooded) return 99;
    let d = smin(ellipsoid(p, 0, -25, -7, 7.5, 4.5, 4.5), torus(p, 0, -27, -2.5, m.neck + 2.2, 1.8), 2);
    if (garment !== "shirt" && garment !== "tee") {
      const tongues = Math.sin(p[0] * 1.3) > 0 ? 1.6 : 0;
      d = Math.min(d, smax(smax(torso(p) - thick - 1.3, collar(p) - 0.5, 1), -(p[1] + 38 + tongues), 0.3));
    }
    return d;
  };
  /** A pinafore or overalls: two straps over the shoulders to a bib across the chest. */
  const bibbed = (w.apron === "pinafore" || w.apron === "overalls") && !BARE.includes(garment);
  const bib = (p: V): number => {
    if (!bibbed) return 99;
    const shell = smax(torso(p) - thick - (vested ? 1.8 : 1.1), collar(p) + 1, 1);
    const panel = Math.max(Math.abs(p[0]) - (w.apron === "overalls" ? 5.5 : 7), p[1] + 37, -p[2]);
    const straps = Math.max(Math.abs(Math.abs(p[0]) - 5.5) - 1.1, -(p[1] + 37));
    return smax(shell, Math.min(panel, straps), 0.4);
  };
  const skinExtra = (p: V): number => {
    if (!BARE.includes(garment) && garment !== "wrap") return 99;
    // Collarbones, and a chest that follows strength.
    let d = Math.min(capsule(p, [-2, -28.5, 5.2], [-11, -27, 2.5], 0.6), capsule(p, [2, -28.5, 5.2], [11, -27, 2.5], 0.6));
    if (!m.female && !m.child) {
      const k = clamp(((a.physique?.strength ?? 50) - 40) / 50, 0, 1);
      if (k > 0) d = smin(d, ellipsoid(p, 0, -37, 5.2, 10, 4, 1 + k * 0.6), 3);
    }
    return d;
  };

  /** A cap's peak: a disc `r` across, centred over the brow, cut off behind `back`. */
  // The camera is level, so a flat peak is seen edge-on: it needs thickness and a tilt to read.
  const peak = (p: V, y: number, r: number, back: number, droop = 0.12, thick = 0.55) =>
    Math.max(Math.abs(p[1] - y + Math.max(0, p[2] - back) * droop) - thick, len2(p[0], p[2] - back) - r, back - p[2]) - 0.2;
  /** Crown, brim and band of a fedora: a tapering crown creased down the middle and pinched at the front, the brim snapped down over the eyes. */
  const fedora = (p: V): [number, number, number] => {
    const W = m.headW, q = tip(p, m.hairline, -1.5, -0.1), base = m.hairline - 2.4, top = 22.4 - (q[2] + 1.5) * 0.16;
    const t = clamp((q[1] - base) / (top - base), 0, 1), rx = W + 1.4 - t * 2.6, rz = W + 2.4 - t * 2;
    let side = (len2(q[0] / rx, (q[2] + 1.5) / rz) - 1) * rx;
    side += Math.exp(-((Math.abs(q[0]) - 5) ** 2) / 4) * Math.exp(-((q[2] - W + 1) ** 2) / 8) * t * 3;
    const crown = smax(smax(side, q[1] - top + Math.exp(-((q[0] + 1.4) ** 2) / 9) * 3.2, 2), base - q[1], 0.3);
    const lip = base + 0.2 - Math.max(0, q[2] - 3) * 0.17 + Math.max(0, -q[2] - 6) * 0.15 + Math.max(0, Math.abs(q[0]) - 10) * 0.12;
    const brim = Math.max(Math.abs(q[1] - lip) - 0.5, len2(q[0], q[2] + 1.5) - (W + 6.6)) - 0.2;
    return [crown, brim, smax(side - 0.35, Math.abs(q[1] - base - 1.5) - 1.2, 0.3)];
  };
  /** The lower edge of a snug cap: at the brow in front, dropping over the ears to the nape. */
  const capLine = (p: V, front: number, fall: number) => front - clamp((3 - p[2]) * fall, 0, 8);
  const clocheEdge = (p: V) => 3.2 - clamp((9 - p[2]) * 0.4, 0, 8);
  const clocheBell = (p: V) => ellipsoid(p, 0, 5.5, -1.5, m.headW + 1.5 - Math.max(0, p[1] - 12) * 0.2, m.headH + 3.6, m.headW + 2.4 - Math.max(0, p[1] - 12) * 0.15);
  /** Negative where the scarf can lie: behind the rolled front edge and clear of the face. */
  const kerchiefOpen = (p: V) => Math.max(p[2] - 11 - clamp(12 - p[1], 0, 10) * 0.2, -ellipsoid(p, 0, -3, 12, m.headW - 2.3, m.headH - 1, 10));
  /** Where a hat presses the hair flat: positive outside it. */
  const cover = (p: V): number => {
    switch (hw) {
      case "conical": return m.headH - 4 - p[1];
      case "tricorne": return m.hairline - 0.8 - p[1];
      case "fedora": return m.hairline - 2.4 - tip(p, m.hairline, -1.5, -0.1)[1];
      case "boater": return m.hairline + 1 - tip(p, m.hairline, -1.5, -0.1)[1];
      case "cloche": return clocheEdge(p) - 0.5 - p[1];
      case "beret": return m.hairline - clamp((2 - p[2]) * 0.2, 0, 3) - p[1];
      case "flat-cap": return m.hairline - 1.5 - clamp((4 - p[2]) * 0.25, 0, 3) - p[1];
      case "kerchief": return Math.max(kerchiefOpen(p) + 0.5, -(p[1] + 9));
      case "pillbox": return 20.5 - tip(p, 21, -1, 0.2)[1];
      case "ball-cap": return capLine(p, m.hairline - 0.6, 0.3) - p[1];
      case "cap": return capLine(p, m.hairline + 0.5, 0.45) - p[1];
      case "mobcap": return capLine(p, m.hairline + 1.5, 0.5) - p[1];
      case "tam": return capLine(p, m.hairline - 0.3, 0.3) - p[1];
      case "fez": case "bork": case "official-cap": case "shako": return m.hairline - 0.5 - p[1];
      case "nasal": case "kettle": case "bicorne": case "bearskin": case "morion": case "fur-hat": return m.hairline - 1.2 - p[1];
      case "phrygian": case "chullo": return capLine(p, m.hairline - 0.5, 0.45) - p[1];
      case "eboshi": return m.hairline + 0.5 - p[1];
      case "skullcap": return 4.5 + m.headH * 0.56 - (p[2] + 1.5) * 0.14 - p[1];
      case "bonnet": return Math.max(m.hairline - 2 - p[1], p[2] - 3);
      case "mian": return m.hairline + 1 - p[1];
      case "gat": return m.hairline + 0.5 - p[1];
      case "capotain": return m.hairline - 0.5 - p[1];
      case "kanmuri": return m.hairline + 2 - p[1];
      default: return 99;
    }
  };
  /** A steel bowl: clear of the skull, and never shallower than a dome a hand above the brow. */
  const steel = (p: V) => Math.min(cranium(p) - 2.3, ellipsoid(p, 0, m.hairline - 1.5, -1.5, m.headW + 1.8, 13.5, m.headW + 2.8));
  const hat = (p: V): number => {
    const T = m.headH + 1;
    const W = m.headW;
    switch (hw) {
      case "brimmed": {
        const brim = m.hairline - 0.5, top = brim + 10;
        // Crown narrowing to a creased top, pinched at the front; brim turned up at the sides.
        const crown = ellipsoid(p, 0, brim + 4.5, -1.5, W - 0.2 - (p[1] - brim) * 0.08, 6.5, W + 0.6);
        let d = smax(crown, p[1] - top + Math.exp(-(p[0] ** 2) / 6) * 1.6 + Math.exp(-((p[2] - W) ** 2) / 6) * 1.2, 1);
        d = smax(d, brim - p[1], 0.5);
        return Math.min(d, cylinder(p, 0, brim + Math.abs(p[0]) * 0.07 - Math.max(0, p[2]) * 0.06, -1.5, W + 7.5, 0.9) - 0.25);
      }
      case "bowler": return Math.min(smax(sphere(p, 0, T - 3, -1.5, W + 0.5), -(p[1] - (T - 4)), 1), torus(p, 0, T - 4, -1.5, W + 2.4, 1.1));
      case "fedora": return Math.min(fedora(p)[0], fedora(p)[1]);
      case "boater": {
        const q = tip(p, m.hairline, -1.5, -0.1), base = m.hairline + 1.5;
        return Math.min(cylinder(q, 0, (base + 23.5) / 2, -1.5, W + 0.6, (23.5 - base) / 2) - 0.3, cylinder(q, 0, base, -1.5, W + 6.5, 0.45) - 0.2);
      }
      // A felt bell pulled down to the brows and over the ears, its edge flared.
      case "cloche": {
        const e = clocheEdge(p);
        const b = clocheBell(p);
        const bell = smax(b, e - p[1], 0.6);
        // A skirt flaring out and down from the edge, standing off the brow.
        const skirt = Math.max(Math.abs(p[1] - e + 0.2) - 1.3, b - clamp(e + 1.1 - p[1], 0, 2.6) * 1.1 - 0.5, -b - 0.2);
        return smin(bell, skirt, 0.5);
      }
      // A felt disc pulled to one side over a snug band, with the stalk on top.
      case "beret": {
        const line = m.hairline + 0.5 - clamp((2 - p[2]) * 0.2, 0, 3);
        const band = smax(cranium(p) - 1.3, line - p[1], 0.5);
        const q = tip(p, 19, -2, -0.3, true);
        return Math.min(smin(band, ellipsoid(q, 1.5, 19, -1.5, W + 3, 4.6, W + 3.4), 3), capsule(p, [-0.5, 23, -1.5], [-0.3, 24.8, -1.5], 0.55));
      }
      // Pinned on top of the hair, tipped back.
      case "pillbox": return cylinder(tip(p, 21, -1, 0.2), 0, 23.2, -1, 9.2, 3) - 0.5;
      // Tied under the chin, the front edge rolled back to show the hair, folds running down to the knot.
      case "kerchief": {
        const open = kerchiefOpen(p);
        const over = cranium(p) - hairDepth * 0.7 - sides(p) - 1.8;
        let d = smax(smax(over, open, 0.8), -(p[1] + 9), 1);
        d = smin(d, smax(over - 0.7, Math.abs(open + 0.9) - 0.9, 0.4), 0.5);
        d += 0.3 * Math.abs(Math.sin(Math.atan2(p[0], p[1] - m.chinY) * 9));
        const knot = Math.min(sphere(p, -1.2, m.chinY - 1.6, 7, 1.5), sphere(p, 1.2, m.chinY - 1.6, 7, 1.5), capsule(p, [0.5, m.chinY - 2.4, 7], [2.5, m.chinY - 6.5, 6.5], 0.8));
        const ties = Math.min(capsule(p, [-W - 0.8, -7.5, 2], [-1.5, m.chinY - 1.2, 6.5], 1), capsule(p, [W + 0.8, -7.5, 2], [1.5, m.chinY - 1.2, 6.5], 1));
        return Math.min(d, ties, knot);
      }
      case "top-hat": {
        const brim = m.hairline - 0.5;
        return Math.min(cylinder(p, 0, brim + 9, -1.5, W - 0.5 + (p[1] - brim) * 0.03, 9) - 0.5, cylinder(p, 0, brim + Math.abs(p[0]) * 0.1, -1.5, W + 4.5, 0.5) - 0.25);
      }
      // Peaks as flat discs: a very flat ellipsoid's distance estimate let the march step clean over it.
      // A slab of cloth sloping forward from the crown and snapped down over a short stiff peak.
      case "flat-cap": {
        const line = m.hairline - 1.2 - clamp((4 - p[2]) * 0.25, 0, 3);
        const top = ellipsoid(tip(p, m.hairline, -1.5, -0.16), 0, 16.5, 1.5, W + 2.2, 5.5, W + 4.2);
        const body = smax(smax(smin(cranium(p) - 1.4, top, 2), line - p[1], 0.5), p[1] - 22.6, 0.8);
        return Math.min(body, peak(p, m.hairline - 0.9, 6.5, W - 1, 0.35));
      }
      // Six stiff panels, the front two standing taller than a dome, over a long bill curved down at its sides.
      case "ball-cap": {
        const lift = clamp(p[2] / W, 0, 1) * clamp((p[1] - m.hairline) / 5, 0, 1) * 1.4;
        const crown = smax(cranium(p) - 1.6 - lift, capLine(p, m.hairline - 0.6, 0.3) - p[1], 0.5);
        // Tipped well down: a level camera sees a flat bill edge-on and loses it.
        const z0 = W - 3.5, bill = m.hairline - 0.2 - Math.max(0, p[2] - z0) * 0.48 - p[0] * p[0] * 0.03;
        return Math.min(crown, Math.max(Math.abs(p[1] - bill) - 0.7, (len2(p[0] / (W - 2), (p[2] - z0) / 10) - 1) * 6, z0 - p[2]) - 0.15);
      }
      case "tricorne": {
        const base = m.hairline, x = p[0], z = p[2] + 1.5;
        const radius = len2(x, z);
        const corner = (1 + Math.cos(3 * Math.atan2(x, z))) / 2;
        const edge = W + 2.5 + corner * 6;
        const brim = base + clamp((radius - W + 2) / (edge - W + 2), 0, 1) * (6.5 - 5 * corner);
        const crown = smax(ellipsoid(p, 0, base + 2, -1.5, W, 8, W + 1), base - p[1], 0.6);
        return Math.min(crown, Math.max(Math.abs(p[1] - brim) - 0.8, radius - edge) - 0.3);
      }
      case "conical": {
        const y = p[1] - (p[2] + 1.5) * 0.13 - p[0] * 0.065;
        const apex = T + 10, base = T - 2, h = apex - y;
        const radius = len2(p[0], p[2] + 1.5);
        const side = (radius - h * ((W + 7) / (apex - base))) * 0.48;
        return Math.max(side, -h, base - 1 - y);
      }
      // A tall truncated cone on the crown, as the sprite has it.
      case "fez": return cylinder(p, 0, m.hairline + 6.5, -1.5, W + 1 - (p[1] - m.hairline) * 0.2, 6.5) - 0.5;
      // A snug skullcap pressing the hair flat, set back from the hairline so the hair shows beneath it.
      case "cap": return smax(cranium(p) - 1.7, capLine(p, m.hairline + 0.5, 0.45) - p[1], 0.8);
      // A plain bowl to the brow, lower at the nape, with a turned rim.
      case "helmet": {
        const edge = capLine(p, m.hairline - 1.5, 0.45);
        return Math.min(smax(steel(p), edge - p[1], 0.5), Math.max(Math.abs(steel(p) + 0.2) - 0.7, Math.abs(p[1] - edge - 0.6) - 0.7));
      }
      // A band over the brow under a flat crown that stands proud of it, and a short peak.
      case "peaked-cap": {
        const band = smax(cranium(p) - 1.6, Math.abs(p[1] - m.hairline - 2.2) - 2.4, 0.4);
        const crown = cylinder(tip(p, m.hairline, -1.5, -0.12), 0, m.hairline + 6.2, -2, W + 2.6, 1.6) - 0.4;
        return Math.min(smin(band, crown, 1.2), peak(p, m.hairline - 0.3, 6.5, W - 1, 0.4));
      }
      // A dome over the head and a brim dipping front and back.
      case "pith-helmet": {
        const dome = smax(ellipsoid(p, 0, m.hairline + 2, -1.5, W + 1.4, 11, W + 2.2), m.hairline - 0.5 - p[1], 0.6);
        const lip = m.hairline - 0.5 - Math.abs(p[2] + 1.5) * 0.12;
        return Math.min(dome, Math.max(Math.abs(p[1] - lip) - 0.5, ellipsoid(p, 0, lip, -1.5, W + 4, 9, W + 6.5)) - 0.2);
      }
      // Linen round the face, chin and throat under a veil.
      case "wimple": {
        const shell = smax(Math.min(ellipsoid(p, 0, 2, -2, W + 2.6, m.headH + 4.5, W + 3), capsule(p, [0, -16, -2], [0, -32, -3], 13)), -ellipsoid(p, 0, -2.5, 12, W - 4.4, 10.5, 9), 1.2);
        return smax(shell, p[2] - 10, 1);
      }
      // Over the crown and hanging loose down both sides and the back; the face and throat stay open.
      case "keffiyeh": {
        const dome = smax(cranium(p) - 1.7, m.hairline - 0.5 - clamp((3 - p[2]) * 0.3, 0, 4) - p[1], 0.8);
        const fall = Math.max(capsule(p, [0, 4, -3], [0, -31, -6], W + 2.9 + Math.max(0, -p[1]) * 0.1), p[2] - 2.6 - Math.max(0, -14 - p[1]) * 0.25, p[1] - m.hairline - 1);
        return smin(dome, fall, 1) + (p[1] < 0 ? 0.3 * Math.abs(Math.sin(p[0] * 0.8 + p[2] * 0.5)) : 0);
      }
      case "hood": case "headscarf": case "veil": {
        const shell = smax(Math.min(ellipsoid(p, 0, 2, -2, W + 3.2, m.headH + 5, W + 3.6), capsule(p, [0, -20, -4], [0, hw === "veil" ? -50 : -38, -6], hw === "hood" ? 15 : 12)), -ellipsoid(p, 0, -4, 12, W - 3.5, m.headH - 2, 10), 1.5);
        return smax(shell, p[2] - 8.5, 1);
      }
      // A cloth tied close round the head and knotted over one ear: not a small turban.
      case "wrap": {
        const edge = m.hairline - 0.3 - clamp((3 - p[2]) * 0.55, 0, 9);
        const cloth = smax(ellipsoid(p, 0, 4.5, -1.5, W + 1.3, m.headH + 1.7, W + 2.3), edge - p[1], 0.8) + 0.3 * Math.abs(Math.sin((p[1] - m.hairline - (p[0] + 2) * 0.35) * 0.9));
        return Math.min(cloth, sphere(p, -(W + 0.7), m.hairline - 1.5, -3, 1.9), capsule(p, [-(W + 0.9), m.hairline - 2, -3.5], [-(W + 1.4), m.hairline - 6.5, -5], 1));
      }
      case "turban": {
        const big = 2.6;
        let d = smax(ellipsoid(p, 0, m.hairline + 3 + big, -2, W + 1.5 + big, 9 + big * 1.5, W + 2.5 + big), -(p[1] - m.hairline + 1 + clamp((3 - p[2]) * 0.7, 0, 10)), 1.2);
        // Wound bands crossing the front on a slant.
        const slant = p[1] - m.hairline - (p[0] + 2) * 0.55;
        d += 0.55 * Math.abs(Math.sin(slant * 0.75));
        return d;
      }
      // Outside the hair's volume, or the hair swallows it.
      // Bands hug the head over the hair.
      case "band": case "plume": return smax(cranium(p) - hairDepth - sides(p) - 0.9, Math.abs(p[1] - m.hairline - 0.5) - 1.6, 0.5);
      case "fillet": return smax(cranium(p) - hairDepth - sides(p) - 0.7, Math.abs(p[1] - m.hairline - 0.3) - 1.3, 0.4);
      case "wig": return rolled(p, 2);
      // A bowl to the brow and down to the nape, with a guard hinged down each cheek.
      case "galea": {
        const base = m.hairline - 1.5;
        const bowl = Math.min(smax(steel(p), capLine(p, base, 0.7) - p[1], 0.6), sphere(p, 0, Math.max(4.5 + m.headH + 2.6, m.hairline + 12.3), -1.5, 1.3));
        const guard = Math.max(ellipsoid(p, 0, -1, 0.5, W + 1.5, 13, 9), W - 3.2 - Math.abs(p[0]), p[1] - base - 1, m.chinY + 4 - p[1] + Math.max(0, p[2] - 3) * 0.9, -1.5 - p[2]);
        return Math.min(bowl, guard);
      }
      // A tall bowl under a comb; the brim dips at the sides and rises to a point fore and aft.
      case "morion": {
        const base = m.hairline - 1.2, z = p[2] + 1.5;
        const rise = Math.max(4.5 + m.headH + 3 - base, 14.5);
        const bowl = smax(ellipsoid(p, 0, base, -1.5, W + 1.2, rise, W + 2), base - p[1], 0.6);
        const comb = Math.max(ellipsoid(p, 0, base, -1.5, 1.5, Math.min(rise + 4, 26.4 - base), W + 3.4), base - p[1]);
        const lip = base - 2 + z * z * 0.021;
        const brim = Math.max(Math.abs(p[1] - lip) - 0.5, (len2(p[0] / (W + 2.4), z / (W + 8.5)) - 1) * (W + 2.4)) - 0.2;
        return Math.min(bowl, comb, brim);
      }
      // A soft cap to the brow; its point stands up and falls forward.
      case "phrygian": {
        const top = 4.5 + m.headH;
        const cap = smax(cranium(p) - 1.8, capLine(p, m.hairline - 0.5, 0.45) - p[1], 0.8);
        return smin(smin(cap, capsule(p, [0, top - 2, -4], [0, top + 3, 1], 3.4), 2.5), capsule(p, [0, top + 3, 1], [0, top + 0.5, 7.5], 2.7), 1.5);
      }
      // A small round cap on the crown, tipped back.
      case "skullcap": return smax(cranium(p) - 1.5, 4.5 + m.headH * 0.56 - (p[2] + 1.5) * 0.14 - p[1], 0.6);
      // Stiff cloth tied up wide and tall above the brow, pleated where it is folded.
      case "headtie": {
        const base = -(p[1] - m.hairline + 1 + clamp((3 - p[2]) * 0.7, 0, 10));
        const fan = ellipsoid(p, 0, m.hairline + 7.5, -2.5, W + 1.6 + Math.max(0, p[1] - m.hairline - 3) * 0.36, 13.5, W + 3);
        // The tied ends stand up in a fold at the front.
        const fold = ellipsoid(p, -3, m.hairline + 11, W - 1, 6.5, 7, 2.2);
        return smin(smax(fan, base, 1.2), fold, 1) + 0.5 * Math.abs(Math.sin((p[0] * 0.9 + (p[1] - m.hairline) * 0.5) * 0.8));
      }
      // Knitted: a point on the crown, a flap over each ear, a cord from each flap.
      case "chullo": {
        const top = 4.5 + m.headH, q: V = [-Math.abs(p[0]), p[1], p[2]];
        const cap = smax(cranium(p) - 1.8, capLine(p, m.hairline - 0.5, 0.45) - p[1], 0.8);
        const point = capsule(p, [0, top - 1, -2], [0, top + 3.6, -2.4], 2.5 - clamp(p[1] - top, 0, 4) * 0.42);
        const flap = ellipsoid(q, -W - 0.7, -1.2, -1.5, 1.7, 6.8, 4.6);
        return Math.min(smin(smin(cap, point, 1.6), flap, 0.8), capsule(q, [-W - 0.9, -7.5, -1.5], [-W - 1.1, -15.5, -0.5], 0.6));
      }
      // Stiffened black gauze standing tall and narrow, leaning back, on a band round the head.
      case "eboshi": {
        const lean = (p[1] - m.hairline) * 0.2;
        const cap = smax(ellipsoid([p[0], p[1], p[2] + lean], 0, m.hairline + 6, -2, W * 0.66, 17, W * 0.86), p[1] - m.hairline - 19, 1.8);
        return smax(cap, m.hairline + 1.6 - p[1], 0.6);
      }
      // A crown over the back of the head and a stiff brim standing round the face.
      case "bonnet": {
        const crown = smax(cranium(p) - 1.7, p[2] - 3, 0.8);
        const ring = (len2(p[0] / (W + 2.2), (p[1] - 2) / (m.headH + 4.2)) - 1) * (W + 2);
        const brim = Math.max(Math.abs(ring) - 0.8, 1.5 - p[2], p[2] - 10.5 + Math.max(0, 4 - p[1]) * 0.4, -9 - p[1]);
        return Math.min(crown, brim - 0.15);
      }
      // A deep roll of fur round a cloth crown.
      case "fur-hat": {
        const base = m.hairline - 1.2;
        const fur = cylinder(p, 0, base + 2.6, -1.5, W + 1.6, 2.2) - 1.3;
        const crown = smax(ellipsoid(p, 0, base + 2, -1.5, W + 0.6, Math.max(4.5 + m.headH + 4.5 - base, 13), W + 1.4), base + 2 - p[1], 0.5);
        return Math.min(fur + 0.22 * Math.sin(p[0] * 2.3 + p[1]) * Math.sin(p[2] * 2.1 - p[1] * 1.3), crown);
      }
      // A pointed iron cap with a bar down over the nose.
      case "nasal": {
        const base = m.hairline - 1.2, t = clamp((p[1] - base) / (27 - base), 0, 1);
        const cone = Math.max((len2(p[0], p[2] + 1.5) - (W + 1.8) * (1 - t ** 1.8)) * 0.7, base - p[1], p[1] - 27);
        return Math.min(cone, capsule(p, [0, base + 1, W + 1.6], [0, -3, 15.3], 0.9));
      }
      // An iron bowl over a brim sloping down all round.
      case "kettle": {
        const base = m.hairline - 1.2, r = len2(p[0], p[2] + 1.5);
        const bowl = smax(ellipsoid(p, 0, base, -1.5, W + 1.6, 12, W + 2.4), base - p[1], 0.6);
        return Math.min(bowl, Math.max(Math.abs(p[1] - base + 0.5 + Math.max(0, r - W - 1) * 0.35) - 0.5, r - W - 7) - 0.2);
      }
      // A low bowl over a neck guard flaring out at the sides and back.
      case "kabuto": {
        const base = m.hairline - 0.5, r = len2(p[0], p[2] + 1.5);
        const bowl = smax(cranium(p) - 2.2, base - p[1], 0.5);
        const guard = Math.max(Math.abs(r - (W + 2.6 + (base - p[1]) * 0.35)) - 0.7, p[1] - base, -5 - p[1], p[2] - 2);
        return Math.min(bowl, guard - 0.2);
      }
      // The animal's head over the warrior's: a pelt or feathered crown down the cheeks, the jaw or beak over the brow.
      case "jaguar": case "eagle": {
        const shell = smax(smax(ellipsoid(p, 0, 2, -2, W + 2.6, m.headH + 4, W + 3), -ellipsoid(p, 0, -3, 12, W - 3.5, m.headH - 3, 10), 1.2), -11 - p[1], 1);
        let d = smax(shell, p[2] - 9, 1);
        if (hw === "jaguar") {
          d = smin(d, ellipsoid(p, 0, m.hairline + 1.5, W - 1, 7.5, 3.4, 6), 2);
          return Math.min(d, sphere(p, -7, 20, 1, 2.4), sphere(p, 7, 20, 1, 2.4));
        }
        d += 0.3 * Math.abs(Math.sin(p[1] * 1.4 + Math.abs(p[0]) * 0.5));
        return d;
      }
      // Black gauze: a low front, a tall back, a stiff wing out at each side.
      case "official-cap": {
        const cap = smin(smax(cranium(p) - 1.6, m.hairline - 0.5 - p[1], 0.5), ellipsoid(p, 0, m.hairline + 8, -6, W - 3, 7, 6), 2);
        const wing = Math.max(Math.abs(p[1] - m.hairline - 4) - 1.6, Math.abs(p[2] + 8) - 0.5, Math.abs(p[0]) - W - 9, W - 4 - Math.abs(p[0])) - 0.2;
        return Math.min(cap, wing);
      }
      // A gold circlet rising to five points.
      case "crown": {
        const u = Math.atan2(p[0], p[2] + 1.5) * 5 / (2 * Math.PI), spike = 1 - 2 * Math.abs(u - Math.round(u));
        const top = m.hairline + 2.2 + spike ** 2 * 6;
        return Math.max(cranium(p) - hairDepth - sides(p) - 1.1, p[1] - top, m.hairline - 1 - p[1]);
      }
      // A striped headcloth close over the skull to the brow, its lappets falling to the chest.
      case "nemes": {
        const cloth = smax(smax(ellipsoid(p, 0, 2, -2.5, W + 2.4, m.headH + 3.4, W + 2.4), -ellipsoid(p, 0, -6, 11, W - 1.6, m.headH - 0.5, 12), 1), -12 - p[1], 1);
        const lappets = Math.min(capsule(p, [-W, 2, 1.5], [-W + 2, -27, 5], 2.4), capsule(p, [W, 2, 1.5], [W - 2, -27, 5], 2.4));
        return Math.min(cloth, lappets);
      }
      // A cap under a flat board, strings of beads hanging before and behind.
      case "mian": {
        const cap = smax(cranium(p) - 1.6, m.hairline + 1 - p[1], 0.5);
        const board = Math.max(Math.abs(p[0]) - 6.5, Math.abs(p[1] - 23.5 + p[2] * 0.12) - 0.7, Math.abs(p[2] + 1.5) - 15) - 0.2;
        return Math.min(cap, board);
      }
      // Black lacquered gauze high on the topknot, the stiff tail standing up behind.
      case "kanmuri": {
        const cap = smin(smax(cranium(p) - 1.5, m.hairline + 2 - p[1] + Math.max(0, p[2] - 2) * 0.25, 0.5), ellipsoid(p, 0, 21.5, -5, 4.8, 4.5, 4.5), 1.5);
        const t = clamp((p[1] - 19) / 9, 0, 1), tail = Math.max(Math.abs(p[0]) - 2.4, Math.abs(p[2] + 12 + t * 4) - 0.5, Math.abs(p[1] - 23.5) - 4.5) - 0.2;
        return Math.min(cap, tail);
      }
      // A half-moon worn crosswise, the points out over the ears.
      case "bicorne": {
        const base = m.hairline - 1, h = (p[1] - base) / 14;
        const moon = (len2(p[0] / (W + 6), h) - 1) * 8;
        // Thick enough at the base to take the head, the two flaps meeting at the top.
        return Math.max(moon, Math.abs(p[2] + 1.5) - (W + 2.5) * clamp(1 - h, 0, 1) ** 0.8 - 0.6, base - p[1]) - 0.2;
      }
      // A tall narrow crown on a wide flat brim.
      case "gat": {
        const brim = m.hairline + 0.5, r = len2(p[0], p[2] + 1.5);
        const crown = cylinder(p, 0, (brim + m.top) / 2, -1.5, W - 4 - (p[1] - brim) * 0.06, (m.top - brim) / 2) - 0.3;
        return Math.min(crown, Math.max(Math.abs(p[1] - brim + Math.max(0, r - W - 4) * 0.12) - 0.45, r - W - 10) - 0.2);
      }
      // A tall tapering black crown on a flat brim.
      case "capotain": {
        const brim = m.hairline - 0.5;
        return Math.min(cylinder(p, 0, brim + 8, -1.5, W - 0.3 - (p[1] - brim) * 0.14, 8) - 0.5, cylinder(p, 0, brim, -1.5, W + 5.5, 0.5) - 0.25);
      }
      // White felt standing a hand high, its back folded down over the nape.
      case "bork": {
        const tall = cylinder(p, 0, m.hairline + 8, -1.5, W + 0.6 - (p[1] - m.hairline) * 0.1, 8.5) - 0.5;
        const fold = Math.max(Math.abs(p[2] + W + 2.6 + (p[1] - 10) * 0.05) - 0.7, Math.abs(p[0]) - W + 4, p[1] - 26, -6 - p[1]) - 0.2;
        return Math.min(tall, fold);
      }
      // Wound to a peak over the brow, the folds meeting in a V.
      case "dastar": {
        let d = smax(ellipsoid(p, 0, m.hairline + 5, -2, W + 3.4, 12.5, W + 4.4), -(p[1] - m.hairline + 1 + clamp((3 - p[2]) * 0.7, 0, 10)), 1.2);
        d = smin(d, ellipsoid(p, 0, m.hairline + 8, 6, 6, 8, 7), 3);
        return d + 0.55 * Math.abs(Math.sin((p[1] - m.hairline + Math.abs(p[0]) * 0.6) * 0.75));
      }
      // Gathered linen over the crown, its frilled edge set back from the brow.
      case "mobcap": {
        const edge = capLine(p, m.hairline + 1.5, 0.5);
        let d = smax(ellipsoid(p, 0, m.hairline + 3.5, -3, W + 2.4, 11, W + 3.2), edge - p[1], 0.6);
        d += 0.25 * Math.abs(Math.sin(Math.atan2(p[0], p[2] + 3) * 9 + p[1] * 0.3));
        const frill = Math.max(cranium(p) - hairDepth - sides(p) - 3.2 - Math.abs(Math.sin(Math.atan2(p[0], p[2] + 1.5) * 16)) * 0.7, Math.abs(p[1] - edge + 0.3) - 1.3);
        return Math.min(d, frill - 0.1);
      }
      // A tall cone tipped back off the head.
      case "hennin": {
        const dir = norm([0, 0.6, -0.8]), q: V = [p[0], p[1] - m.hairline - 3, p[2] + 4];
        const t = q[1] * dir[1] + q[2] * dir[2], r = len3(q[0], q[1] - dir[1] * t, q[2] - dir[2] * t);
        const cone = Math.max((r - (W + 0.5) * (1 - t / 30)) * 0.9, -t, t - 30);
        return smin(smax(cranium(p) - 1.4, m.hairline - 0.5 - p[1], 0.5), cone, 1.5);
      }
      // A felt drum a little wider at the top over a leather peak.
      case "shako": {
        const drum = cylinder(p, 0, m.hairline + 7.5, -1.5, W + 0.2 + (p[1] - m.hairline) * 0.07, 7.5) - 0.5;
        return drum;
      }
      // Black fur standing twice the head's height.
      case "bearskin": {
        const d = smax(smin(cylinder(p, 0, m.hairline + 10, -1.5, W + 1.8, 11) - 0.8, ellipsoid(p, 0, m.hairline + 15, -1.5, W + 3, 10, W + 3.4), 3), m.hairline - 1.2 - p[1], 0.6);
        return d < 1.5 ? d + 0.22 * Math.sin(p[0] * 2.3 + Math.sin(p[1] * 0.9) * 2) * Math.sin(p[1] * 0.7 + p[2] * 1.9) : d;
      }
      // A big slouched knit bag falling back from a ribbed band.
      case "tam": {
        const line = capLine(p, m.hairline - 0.3, 0.3);
        const band = smax(cranium(p) - 2, Math.max(line - p[1], p[1] - line - 2.6), 0.4);
        let bag = smax(ellipsoid(p, 0, m.hairline + 6, -7, W + 3.8, 10, W + 6.5), line + 1.5 - p[1], 1);
        if (bag < 1.5) bag += 0.18 * Math.abs(Math.sin(Math.atan2(p[0], p[2] + 1.5) * 16));
        return smin(band, bag, 1);
      }
      default: return 99;
    }
  };
  const band = hw === "plume" ? SHIRT : hw === "fedora" ? FELT_BAND : MAT.trim;
  /** Where the hat itself lies, a shade inside its surface: for patterns painted on it. */
  const on = (p: V, mask: number) => Math.max(hat(p) - 0.12, mask);
  const hatBand = (p: V): Hit => {
    const T = m.headH + 1, W = m.headW;
    switch (hw) {
      case "brimmed": return [smax(cylinder(p, 0, m.hairline + 1.4, -1.5, W + 0.1, 1.2) - 0.2, -(p[1] - m.hairline + 0.4), 0.3), band];
      case "top-hat": return [cylinder(p, 0, m.hairline + 1.6, -1.5, W, 1.3) - 0.2, band];
      case "bowler": return [cylinder(p, 0, T - 2.8, -1.5, W + 0.9, 1) - 0.2, band];
      case "fez": return [Math.min(capsule(p, [0, m.hairline + 13.2, -1.5], [-(W - 1.2), m.hairline + 8, 2], 0.6), sphere(p, -(W - 1), m.hairline + 6.8, 2.4, 1.2)), band];
      case "fedora": return [fedora(p)[2], band];
      case "boater": return [cylinder(tip(p, m.hairline, -1.5, -0.1), 0, m.hairline + 3.1, -1.5, W + 0.85, 1.3) - 0.1, band];
      // A petersham band, and a flat rosette at the side.
      case "cloche": {
        const e = clocheEdge(p);
        return [Math.min(Math.max(clocheBell(p) - 0.4, Math.abs(p[1] - e - 3.2) - 1.1), ellipsoid(p, -W - 1.6, clocheEdge([-W, 0, 3]) + 3.5, 3, 1.2, 2.2, 2.2)), band];
      }
      // Rising from behind the crown to the top of the frame.
      case "plume": return [Math.min(capsule(p, [-6, 14, -7], [-15, 24, -5], 1.7), capsule(p, [-5, 15, -8], [-10, 27, -7], 1.9), capsule(p, [-3, 16, -8], [-3.5, 27.5, -9], 1.6)), band];
      case "fillet": return [sphere(p, 0, m.hairline + 0.5, 13.6, 1.1), band];
      case "peaked-cap": return [smax(cranium(p) - 1.4, Math.abs(p[1] - m.hairline - 1.6) - 1.1, 0.3), band];
      case "pith-helmet": return [smax(ellipsoid(p, 0, m.hairline + 2, -1.5, W + 1.6, 11, W + 2.4), Math.abs(p[1] - m.hairline - 1) - 0.9, 0.3), band];
      case "ball-cap": return [sphere(p, 0, 4.5 + m.headH + 1.8, -1.5, 1.1), FELT_BAND];
      case "nasal": return [smax(cranium(p) - 3.3, Math.abs(p[1] - m.hairline + 0.2) - 0.9, 0.3), FELT_BAND];
      case "galea": return [smax(steel(p) - 0.25, Math.max(Math.abs(p[1] - m.hairline + 0.6) - 1, -p[2]), 0.3), FELT_BAND];
      case "fur-hat": return [smax(ellipsoid(p, 0, m.hairline + 0.8, -1.5, W + 0.6, Math.max(4.5 + m.headH + 5.7 - m.hairline, 13), W + 1.4) - 0.12, m.hairline + 4.6 - p[1], 0.3), band];
      case "bonnet": return [Math.max(cranium(p) - 2, Math.abs(p[2] - 2.2) - 0.9), band];
      // The doubled cord that holds the cloth on.
      case "keffiyeh": return [Math.max(Math.abs(cranium(p) - 2.1) - 0.75, Math.abs(Math.abs(p[1] - m.hairline - 3.4 + (p[2] - 3) * 0.1) - 0.95) - 0.6), FELT_BAND];
      case "chullo": return [smax(cranium(p) - 2.05, Math.abs(p[1] - m.hairline - 2.4 + clamp((3 - p[2]) * 0.3, 0, 5)) - 1.1, 0.3), band];
      // Tied under the chin with a white cord.
      case "eboshi": return [capsule([-Math.abs(p[0]), p[1], p[2]], [-W + 0.6, m.hairline + 1, 1], [-3.2, m.chinY - 1.2, 7.5], 0.5), SHIRT];
      case "kabuto": return [Math.min(capsule(p, [-1.2, m.hairline + 0.5, W + 1.4], [-6, m.hairline + 9, W + 1], 0.6), capsule(p, [1.2, m.hairline + 0.5, W + 1.4], [6, m.hairline + 9, W + 1], 0.6)), MAT.metal];
      case "jaguar": {
        const fangs = Math.min(capsule(p, [-3.2, m.hairline - 0.5, W + 3.2], [-3.2, m.hairline - 2.6, W + 3], 0.55), capsule(p, [3.2, m.hairline - 0.5, W + 3.2], [3.2, m.hairline - 2.6, W + 3], 0.55));
        const spots = on(p, (0.85 - Math.sin(p[0] * 1.3 + p[2] * 0.4) * Math.sin(p[1] * 1.3 + p[2] * 0.5)) * 2);
        return fangs < spots ? [fangs, SHIRT] : [spots, FELT_BAND];
      }
      case "eagle": return [Math.min(capsule(p, [0, m.hairline + 1.5, W], [0, m.hairline - 1.5, W + 6], 1.6), capsule(p, [0, m.hairline - 1.5, W + 6], [0, m.hairline - 3.5, W + 5.3], 0.9)), MAT.metal];
      case "crown": {
        const y = m.hairline + 0.9, k = Math.sqrt(1 - ((y - 4.5) / m.headH) ** 2), out = hairDepth + 1.3;
        return [Math.min(...[-0.55, 0, 0.55].map((a) => sphere(p, Math.sin(a) * (W * k + out), y, Math.cos(a) * ((W + 1) * k + out) - 1.5, 0.9))), MAT.trim];
      }
      case "nemes": {
        const stripe = Math.abs((((p[1] / 2) % 1) + 1) % 1 - 0.15) - 0.15;
        return [Math.min(on(p, Math.min(stripe * 2, Math.abs(p[1] - m.hairline + 0.8) - 0.9)), sphere(p, 0, m.hairline + 0.2, W + 2.3, 1.1)), MAT.metal];
      }
      case "mian": {
        const x = clamp(Math.round((p[0] - 1.5) / 3) * 3 + 1.5, -4.5, 4.5);
        return [Math.min(capsule(p, [x, 21.5, 14.6], [x, 14.5, 14.6], 0.4), sphere(p, x, 14, 14.6, 0.9)), SHIRT];
      }
      case "bicorne": return [sphere(p, -W * 0.45, m.hairline + 5.5, 9.5, 1.9), MAT.trim];
      case "gat": return [Math.min(capsule(p, [-(W - 2.5), m.hairline, 3], [-2.2, m.chinY - 1, 7], 0.45), capsule(p, [W - 2.5, m.hairline, 3], [2.2, m.chinY - 1, 7], 0.45)), FELT_BAND];
      case "capotain": return [cylinder(p, 0, m.hairline + 0.9, -1.5, W - 0.1, 1.2) - 0.2, band];
      case "bork": return [capsule(p, [0, m.hairline + 1.5, W - 0.7], [0, m.hairline + 7, W - 1.3], 1.1), MAT.metal];
      case "shako": {
        const plate = ellipsoid(p, 0, m.hairline + 6, W - 1.2, 2.6, 3.2, 0.9), tuft = sphere(p, 0, m.hairline + 15.6, W - 3.5, 1.6);
        const visor = peak(p, m.hairline - 0.3, 7, W - 1, 0.4);
        return visor < Math.min(plate, tuft) ? [visor, FELT_BAND] : plate < tuft ? [plate, MAT.metal] : [tuft, MAT.trim];
      }
      case "bearskin": return [Math.min(capsule(p, [-(W - 0.6), m.hairline - 1.5, 1], [-1.5, m.chinY - 1.2, 7.5], 0.5), capsule(p, [W - 0.6, m.hairline - 1.5, 1], [1.5, m.chinY - 1.2, 7.5], 0.5)), MAT.metal];
      // Bands of the knit's colours round the bag.
      case "tam": {
        const k = (p[1] - m.hairline - 2) / 2.4, row = ((Math.floor(k) % 3) + 3) % 3;
        return [on(p, row === 0 ? 99 : 0.4 - p[1] + m.hairline + 2), row === 1 ? MAT.trim : INNER];
      }
      default: return [99, band];
    }
  };
  // Hats a size up, made to sit over the fuller hair rather than inside it.
  const grow = ["brimmed", "bowler", "top-hat", "turban", "wrap", "helmet"].includes(hw) ? 1.16 : 1;
  const hatAt = (p: V) => grow === 1 ? hat(p) : hat([p[0] / grow, (p[1] - m.hairline) / grow + m.hairline, (p[2] + 1.5) / grow - 1.5]) * grow;
  // Bands in the hat colour, as the sprite paints them.
  const hatMat = (): Mat => (hw === "fillet" || hw === "crown" ? MAT.metal : HAT);
  const trimmed = ["brimmed", "bowler", "top-hat", "capotain", "cap", "flat-cap", "conical", "turban", "wrap", "fez", "fedora", "boater", "cloche", "pillbox"].includes(hw);
  /** A hat's trim, as the sprite pins it: a feather curling up and back from the side of
   * the crown, a cockade, or a ribbon round the crown. */
  const hatTrim = (p: V): number => {
    const t = a.wearing.hatTrim;
    // A crest of dyed horsehair fore and aft over the bowl.
    if (t === "feather" && hw === "galea") return Math.max(steel(p) - 2.6, Math.abs(p[0]) - 1.3, m.hairline + 3.5 - p[1] - Math.max(0, -p[2]) * 0.5);
    if (!t || t === "none" || !trimmed) return 99;
    const W = (m.headW + (hw === "turban" ? 3 : hw === "wrap" ? 2 : ["fedora", "boater", "cloche"].includes(hw) ? 1.8 : 0.4)) * grow, y = m.hairline + (hw === "conical" ? 0 : 2.5);
    if (t === "ribbon") return ["brimmed", "top-hat", "bowler"].includes(hw) ? cylinder(p, 0, m.hairline + 1.6, -1.5, W, 1.3) - 0.1 : 99;
    // On the front quarter of the crown, where the three-quarter view sees it.
    if (t === "cockade") return sphere(p, -W * 0.72, y + 1.5, W * 0.62, 2.3);
    return Math.min(
      capsule(p, [-W * 0.8, y, W * 0.4], [-W - 1, y + 7, -2], 1.7),
      capsule(p, [-W - 1, y + 7, -2], [-W + 1, y + 12, -8], 1.4),
      capsule(p, [-W + 1, y + 12, -8], [-W + 4, y + 11, -12.5], 0.9),
    );
  };

  const earring = (p: V): number => {
    const ear = a.adornment?.ears && a.adornment.ears !== "none" ? a.adornment.ears : a.wearing.earrings ? "drop" : "none";
    if (ear === "none" || ["hood", "headscarf", "veil", "wig", "kerchief", "cloche"].includes(hw)) return 99;
    const side = p[0] > 0 ? 1 : -1;
    const x = side * (m.headW + 0.2), y = -4.8 - m.old * 1.2, z = 0.8;
    switch (ear) {
      case "hoop": return Math.min(sphere(p, x, y, z + 1.2, 0.6), torus([p[0], p[2], p[1]], x, z + 1.2, y - 2.3, 1.6, 0.5, 1, 1.3));
      case "drop": return Math.min(sphere(p, x, y, z, 0.65), capsule(p, [x, y, z], [x, y - 2, z], 0.35), ellipsoid(p, x, y - 3.2, z, 1.1, 1.4, 0.8));
      // A disc set into a stretched lobe.
      case "spool": return cylinder([p[1], p[0], p[2]] as V, y - 0.5, x, z, 1.7, 0.5);
      // Rings climbing the rim of the ear.
      case "cuff": return Math.min(sphere(p, x - side * 0.2, 2.5, -1.5, 0.7), sphere(p, x - side * 0.2, 1, -2.2, 0.7));
      default: return sphere(p, x, y, z, 0.8);
    }
  };
  const neckStyle = w.necklace ? a.wearing.neckStyle ?? "beads" : "none";
  // A pendant hangs on a cord that lies as a chain does.
  const chain = neckStyle === "chain" || neckStyle === "pendant";
  const beadCount = 6;
  const shell = (p: V) => (garment === "tee" ? teeShell(p) : torso(p) - thick);
  /** A string hanging to `drop` on the front of this wearer's chest, wider by `out` at the neck. */
  const hung = (drop: number, out: number): V[] => Array.from({ length: beadCount * 2 + 1 }, (_, k) => {
    const t = (k - beadCount) / beadCount;
    const x = t * (m.neck + out), y = drop + (-23.5 - drop) * Math.pow(Math.abs(t), 1.55);
    let lo = -2, hi = 18;
    for (let i = 0; i < 9; i++) {
      const z = (lo + hi) / 2;
      if (shell([x, y, z]) < 0) lo = z;
      else hi = z;
    }
    return [x, y, hi + 0.35];
  });
  const strings: V[][] = neckStyle === "none" || neckStyle === "collar" || neckStyle === "torc" || neckStyle === "rings" ? []
    : chain ? [hung(-35.5, 0.7)]
    : neckStyle === "strings" ? [hung(-29.5, 0.4), hung(-33, 1.4), hung(-36.5, 2.4)]
    : [Array.from({ length: beadCount * 2 + 1 }, (_, k) => {
      const t = (k - beadCount) / beadCount;
      return [Math.sin(t * 1.15) * (m.neck + 2), -25.5 - Math.cos(t * 1.15) * 5.2, 7.8 + Math.cos(t * 1.15) * 3.2] as V;
    })];
  /** The nearest part of what hangs at the neck, and which material it is. */
  const bead = (p: V): Hit => {
    // Coils stacked from the collarbone up under the jaw.
    if (neckStyle === "rings")
      return [Math.max(Math.abs(len2(p[0], p[2] + 2) - m.neck - 1) - 0.95, p[1] - m.chinY - 1.5, -24.5 - p[1]) + 0.32 * Math.abs(Math.sin(p[1] * 2.1)), MAT.metal];
    if (neckStyle === "none" || p[1] > -20 || p[1] < -41 || Math.abs(p[0]) > m.neck + 12) return [99, MAT.metal];
    // A rigid ring open at the throat, a knob on each end.
    if (neckStyle === "torc") {
      const q: V = [p[0], p[1] + (p[2] + 2) * 0.22, p[2]];
      const ring = Math.max(torus(q, 0, -22, -2, m.neck + 1.2, 1.05), 1.1 - Math.abs(p[0]) - Math.max(0, -p[2]) * 9);
      const z = m.neck - 0.7, y = -22 - (z + 2) * 0.22;
      return [Math.min(ring, sphere(p, -1.7, y, z, 1.35), sphere(p, 1.7, y, z, 1.35)), MAT.metal];
    }
    // Rows of beads lying flat from the neck out over the shoulders and chest.
    if (neckStyle === "collar") {
      const r = len3(p[0], p[1] + 19, p[2] + 2) - m.neck - 2.9;
      return [Math.max(shell(p) - 0.55, Math.abs(r - 3.6) - 3.6, p[1] + 22), [MAT.metal, BEAD, MAT.trim, BEAD][clamp(Math.floor(r / 1.8), 0, 3)]];
    }
    let best: Hit = [99, MAT.metal];
    strings.forEach((string, row) => {
      for (let k = 0; k < string.length; k++) {
        const c = string[k];
        const d = chain && k > 0 ? capsule(p, string[k - 1], c, 0.5) : sphere(p, c[0], c[1], c[2], chain ? 0.5 : 0.85);
        if (d < best[0]) best = [d, chain ? CHAIN : (k + row) % 2 ? (row === 1 ? BEAD : MAT.metal) : MAT.trim];
      }
    });
    if (neckStyle === "pendant") {
      const c = strings[0][beadCount];
      const d = ellipsoid(p, c[0], c[1] - 1.2, c[2] + 0.3, 1.5, 1.9, 0.9);
      if (d < best[0]) best = [d, MAT.metal];
    }
    return best;
  };

  return (p: V, q: V): Hit => {
    let best: Hit = [head(q), MAT.skin];
    const take = (d: number, mat: number) => {
      if (d < best[0]) best = [d, mat];
    };
    take(smin(torso(p), skinExtra(p), 1.5), MAT.skin);
    take(hair(q), MAT.hair);
    take(lace(q), SHIRT);
    const [od, ornamentMat] = ornament(q);
    take(od, ornamentMat);
    take(beard(q), MAT.hair);
    const c = cloth(p);
    if (c < best[0]) best = [c, garmentMat(p)];
    take(under(p), garment === "coat" ? SHIRT : tailored ? MAT.cloth : INNER);
    take(shirtCollar(p), MAT.cloth);
    take(whiteCollar(p), SHIRT);
    take(vest(p), VEST);
    take(bib(p), w.apron === "overalls" ? LOWER : APRON);
    if (p[1] < -16 && p[1] > -50 && (tailored || neckwear === "cravat" || neckwear === "neckerchief")) {
      const [d, material] = tailoring(p, torso(p));
      take(d, material);
    }
    take(sash(p), CLOAK);
    const [fold, across] = drape(p);
    // The praetexta's purple runs along the straight edge that crosses the chest.
    take(fold, w.drape === "praetexta" && across > 2.2 && p[0] < 6 ? PURPLE : DRAPE);
    const sh = shawl(p);
    if (sh < best[0]) best = [sh, shawlMat(p)];
    take(hood(p), garment === "shirt" || garment === "tee" ? MAT.cloth : CLOAK);
    take(cape(p), CLOAK);
    if (w.shroud && p[1] < -10) {
      const fall = clamp((-p[1] - 10) / 22, 0, 1);
      const width = m.headW + 2 + fall * (m.shoulder - m.headW + 4);
      const z = 9 + 5 * fall + Math.cos(p[0] * 0.42 + fall * 1.6) * 0.8;
      const sheet = (len2(p[0] / width, (p[2] + 1) / z) - 1) * z;
      const opening = -p[1] - 10 - Math.max(0, m.headW - Math.abs(p[0])) * 0.83;
      take(smax(Math.min(sheet, torso(p) - thick - 2.5), -opening, 1), HAT);
    }
    take(hatAt(q), hatMat());
    take(hatTrim(q), PLUME);
    // A plume headdress is white feathers, as the sprite draws it.
    const [bd0, bandMat] = hatBand(q);
    take(bd0, bandMat);
    take(earring(q), MAT.metal);
    const [bd, beadMat] = bead(p);
    take(bd, beadMat);
    return best;
  };

  /** Andean stripes, or paisley sprigs on the ground. */
  function shawlMat(p: V): number {
    if (w.shawl !== "patterned") return SHAWL;
    if (["step", "strip", "chevron"].includes(w.trimPattern ?? "")) return ((Math.floor((p[1] + 30) / 2.2) % 2) + 2) % 2 ? MAT.trim : SHAWL;
    return Math.sin(p[0] * 2.1) * Math.sin(p[1] * 2.1) > 0.82 ? MAT.trim : SHAWL;
  }

  function garmentMat(p: V): number {
    const motif = a.wearing.motif ?? "auto";
    // Distance out from the neck opening: cloth lies where the cut is positive.
    const edge = cut(p);
    if (garment === "wrap") return Math.abs(p[1] + 24 + (p[0] + 6) * 0.85) < 1.4 ? MAT.trim : MAT.cloth;
    if (garment === "tee") {
      if (crewEdge(p) > -1.2) return motif === "jersey" ? MAT.trim : COLLAR;
      const x = p[0], y = -p[1] - 33;
      if (p[2] > 0 && motif === "graphic" && Math.abs(x) < 5.2 && y >= 0 && y < 7) {
        if (x * x + (y - 3.4) ** 2 < 14 && y < 3.4) return PRINT;
        if (Math.abs(y - 4.6 + x * 0.21) < 0.8 || Math.abs(y - 7 + x * 0.21) < 0.65) return PRINT;
      }
      if (motif === "jersey" && ((Math.abs(x) > m.shoulder - 2 && Math.abs(y - 0.5) < 0.9) ||
          (p[2] > 0 && y >= 0 && y < 7 && (y < 1.7 ? Math.abs(x) < 3 : Math.abs(x - 2.5 + y * 0.55) < 0.9)))) return PRINT;
    }
    const trimmed = !["tee", "shirt", "coat", "suit"].includes(garment) && !collared;
    const band = garment === "robe" || garment === "open-robe" ? 2.4 : garment === "poncho" ? 0.9 : 1.3;
    if (trimmed && edge < band) return motif === "stitch" && Math.sin(p[0] * 3 + p[1] * 3) > 0.3 ? MAT.cloth : MAT.trim;
    if (garment === "open-robe" && Math.abs(p[0]) < 7.5 && p[1] < -28) return MAT.trim;
    if (motif === "jersey" && (edge < 1.3 || (Math.abs(Math.abs(p[0]) - m.shoulder) < 1.2 && p[1] < -33))) return MAT.trim;
    switch (garment === "poncho" && motif === "auto" ? "stripes" : motif) {
      case "band": if (Math.abs(p[1] + 40) < 1 || Math.abs(p[1] + 44.5) < 1) return MAT.trim; break;
      case "yoke": if (p[1] > -34 + Math.sin(p[0] * 0.9) * 0.8) return MAT.trim; break;
      case "stripes": {
        const k = (p[1] + 30 + Math.abs(Math.sin(p[0] * 0.6)) * 1.2) / 3.2;
        // A poncho as the sprite draws it: stripes alternating trim and inner, its own colour between.
        if (garment === "poncho") {
          if (p[1] < -31 && k - Math.floor(k) < 0.5) return ((Math.floor(k) % 2) + 2) % 2 ? INNER : MAT.trim;
          break;
        }
        const row = ((Math.floor(k) % 3) + 3) % 3;
        if (p[1] < -31 && k - Math.floor(k) < 0.55) return row === 0 ? MAT.trim : row === 1 ? INNER : MAT.cloth;
        break;
      }
      case "plaid": {
        const gx = ((p[0] % 5) + 5) % 5 < 0.9, gy = ((p[1] % 5) + 5) % 5 < 0.9;
        if (gx && gy) return INNER;
        if (gx || gy) return MAT.trim;
        break;
      }
    }
    return MAT.cloth;
  }
}

// ---------------------------------------------------------------- rendering

/** 1 is the resting three-quarter view, 0 faces the viewer. Pitch 1 is a nod's lowest point. */
export type HeadPose = { turn: number; pitch: number };
const PIVOT: V = [0, -12, -2];
const NOD = 0.22;

function frame({ turn, pitch }: HeadPose, drop = 0) {
  const OY = 31 + drop;
  const c = Math.cos(YAW * turn), s = Math.sin(YAW * turn), a = pitch * NOD;
  const ca = Math.cos(a), sa = Math.sin(a);
  const tilt = ([x, y, z]: V, k: number): V => {
    const dy = y - PIVOT[1], dz = z - PIVOT[2];
    return [x, PIVOT[1] + dy * ca - dz * sa * k, PIVOT[2] + dy * sa * k + dz * ca];
  };
  return {
    body: (wx: number, wy: number, wz: number): V => [(wx * COS - wz * SIN) / SCALE, wy / SCALE, (wx * SIN + wz * COS) / SCALE],
    head: (wx: number, wy: number, wz: number): V => tilt([(wx * c - wz * s) / SCALE, wy / SCALE, (wx * s + wz * c) / SCALE], -1),
    /** Screen pixel of a head-space point, and its depth toward the viewer. */
    projectHead(p: V): [number, number, number] {
      const [x, y, z] = tilt(p, 1);
      return [Math.round(OX + (x * c + z * s) * SCALE - 0.5), Math.round(OY - y * SCALE - 0.5), (-x * s + z * c) * SCALE];
    },
    projectBody([x, y, z]: V): [number, number, number] {
      return [Math.round(OX + (x * COS + z * SIN) * SCALE - 0.5), Math.round(OY - y * SCALE - 0.5), (-x * SIN + z * COS) * SCALE];
    },
  };
}
type Frame = ReturnType<typeof frame>;

export type SculptedOptions = {
  /** 0 open, 1 half shut, 2 shut. */
  blink?: 0 | 1 | 2;
  /** Idle breathing: 1 lifts the chest and shoulders a pixel. */
  breath?: 0 | 1;
  /** 1 three-quarter (rest) to 0 facing the viewer; traced at quarter steps. */
  turn?: number;
  /** 0 level to 1 nodded down. */
  pitch?: number;
  /** Where the eyes look: x toward the viewer's right, y down. -1..1. */
  gazeX?: number;
  gazeY?: number;
  /** 0 shut, 1 parted, 2 open: the talking mouth. */
  mouth?: 0 | 1 | 2;
  expression?: Face;
  intensity?: number;
};

/** What the brows, lids and mouth are doing. */
type Mood = { inner: number; outer: number; raise: number; open: number; heavy: boolean; corners: [number, number]; part: number; teeth: boolean; gazeY: number; flush: number };
const calm: Mood = { inner: 0, outer: 0, raise: 0, open: 0, heavy: false, corners: [0, 0], part: 0, teeth: false, gazeY: 0, flush: 0 };
const SHOWN: Record<Face, Partial<Mood>> = {
  neutral: {},
  smile: { corners: [1, 1] },
  happy: { corners: [1, 1], open: -1 },
  laugh: { corners: [1, 1], open: -1, part: 2, teeth: true },
  sad: { inner: -1, corners: [-1, -1], gazeY: 0.5 },
  // Brows down hard, lids narrowed, mouth pulled down and a flush in the face.
  angry: { inner: 2, open: -1, heavy: true, corners: [-1, -1], flush: 0.2 },
  stern: { inner: 1, corners: [-1, -1] },
  surprised: { raise: 2, open: 1, part: 1 },
  worried: { inner: -1, raise: 1, corners: [-1, 0] },
  thoughtful: { corners: [0, 1], gazeY: -0.6 },
  wry: { corners: [0, 1], inner: 0 },
  tired: { heavy: true, gazeY: 0.4 },
};
function moodFor(m: Model, face: Face, intensity: number): Mood {
  const rest = { ...calm, ...m.a.restingPose };
  if (face === "neutral" || intensity <= 0) return rest;
  const shown = { ...calm, ...SHOWN[face] };
  if (intensity >= 1) return shown;
  // Halfway: round the numbers toward the resting face.
  const half = (a: number, b: number) => Math.trunc((a + b) / 2);
  return {
    inner: half(rest.inner, shown.inner), outer: half(rest.outer, shown.outer), raise: half(rest.raise, shown.raise), open: half(rest.open, shown.open),
    heavy: shown.heavy, corners: [half(rest.corners[0], shown.corners[0]), half(rest.corners[1], shown.corners[1])],
    part: half(rest.part, shown.part), teeth: false, gazeY: shown.gazeY / 2, flush: shown.flush / 2,
  };
}

export function drawSculptedPortrait(ctx: CanvasRenderingContext2D, appearance: CharacterAppearance, age = 30, options: SculptedOptions = {}) {
  ctx.clearRect(0, 0, SCULPTED_WIDTH, SCULPTED_HEIGHT);
  ctx.imageSmoothingEnabled = false;
  paintSculpted(appearance, age, options).blit(ctx);
}

type Base = { m: Model; f: Frame; color: string[]; mat: Uint8Array; layer: Uint16Array; depth: Float32Array };
const bases = new Map<string, Base>();
const headPose = (turn = 1, pitch = 0): HeadPose => ({
  turn: Math.round(clamp(turn, 0, 1) * 4) / 4,
  pitch: Math.round(clamp(pitch, 0, 1) * 2) / 2,
});
export function sculptedPoseReady(appearance: CharacterAppearance, age: number, turn: number, pitch: number) {
  const pose = headPose(turn, pitch);
  return bases.has(JSON.stringify([appearance, age, pose.turn, pose.pitch]));
}

/** The lit bust is traced once per person and pose; blinks, mouths and breaths only repaint over a copy. */
export function paintSculpted(appearance: CharacterAppearance, age = 30, options: SculptedOptions = {}): Raster {
  const pose = headPose(options.turn, options.pitch);
  const key = JSON.stringify([appearance, age, pose.turn, pose.pitch]);
  let base = bases.get(key);
  const limit = smallMemoryDevice() ? 16 : 96;
  if (!base) {
    base = trace(appearance, age, pose);
    bases.set(key, base);
    if (bases.size > limit) bases.delete(bases.keys().next().value!);
  } else {
    bases.delete(key);
    bases.set(key, base);
  }
  const r = new Raster(SCULPTED_WIDTH, SCULPTED_HEIGHT);
  r.color.splice(0, r.color.length, ...base.color);
  r.mat.set(base.mat);
  r.layer.set(base.layer);
  features(r, base.depth, base.m, base.f, pose, options);
  if (options.breath) {
    // Everything below the chin rises a pixel; the head stays put.
    const { w } = r, from = 51 + base.m.drop;
    for (let y = from - 1; y < r.h - 1; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x, j = i + w;
        if (y === from - 1 && r.mat[i] && r.mat[i] !== MAT.cloth && r.mat[i] !== SHIRT && r.mat[i] !== INNER) continue;
        r.color[i] = r.color[j];
        r.mat[i] = r.mat[j];
      }
  }
  return r;
}

let tracer: Worker | undefined;
let tracerIdle: ReturnType<typeof setTimeout> | undefined;
const tracing = new Map<string, [CharacterAppearance, number, HeadPose]>();
function scheduleTracerIdle() {
  clearTimeout(tracerIdle);
  if (tracing.size || !tracer || !smallMemoryDevice()) return;
  tracerIdle = setTimeout(() => {
    if (tracing.size || !tracer) return;
    tracer.terminate();
    tracer = undefined;
  }, 5000);
}
/** Trace the turn's in-between angles off the main thread: each is a few hundred
 * ms of sphere marching, which stalled the game even from an idle callback. */
export function warmSculpted(appearance: CharacterAppearance, age = 30, rest = 1, turns = true) {
  clearTimeout(tracerIdle);
  if (!tracer) {
    tracer = new Worker(new URL("./sculpted-worker.ts", import.meta.url), { type: "module" });
    tracer.onmessage = ({ data: { key, color, mat, layer, depth } }) => {
      const job = tracing.get(key);
      tracing.delete(key);
      scheduleTracerIdle();
      if (!job || bases.has(key)) return;
      const m = model(job[0], job[1]);
      bases.set(key, { m, f: frame(job[2], m.drop), color, mat, layer, depth });
      const limit = smallMemoryDevice() ? 16 : 96;
      if (bases.size > limit) bases.delete(bases.keys().next().value!);
    };
    tracer.onerror = () => {
      clearTimeout(tracerIdle);
      tracer?.terminate();
      tracer = undefined;
      tracing.clear();
    };
  }
  const poses = [headPose(rest, 0.5), ...(turns ? [0.75, 0.5, 0.25, 0, 1].map((turn) => headPose(turn)) : [])];
  for (const pose of poses) {
    const key = JSON.stringify([appearance, age, pose.turn, pose.pitch]);
    if (bases.has(key) || tracing.has(key)) continue;
    tracing.set(key, [appearance, age, pose]);
    tracer.postMessage({ key, appearance, age, pose });
  }
  scheduleTracerIdle();
}

export function trace(appearance: CharacterAppearance, age: number, pose: HeadPose): Base {
  const m = model(appearance, age);
  const scene = build(m);
  const f = frame(pose, m.drop), OY = 31 + m.drop;
  const W = SCULPTED_WIDTH, H = SCULPTED_HEIGHT;
  const r = new Raster(W, H);
  const depth = new Float32Array(W * H).fill(-999);
  const halfShade = mix(m.skin.shade, m.skin.base, 0.74);
  const chinFoot = f.projectHead([0, m.chinY - m.chinR * 0.4, 8 + m.chinOut]);
  // Distances in screen units, so marching, normals and shadows all happen in one space.
  const at = (x: number, y: number, z: number) => scene(f.body(x, y, z), f.head(x, y, z));
  const d = (x: number, y: number, z: number) => at(x, y, z)[0] * SCALE;
  for (let py = 0; py < H; py++)
    for (let px = 0; px < W; px++) {
      const wx = px + 0.5 - OX, wy = OY - (py + 0.5);
      let wz = 45, hit: Hit | undefined;
      for (let k = 0; k < 100 && wz > -45; k++) {
        const h = at(wx, wy, wz);
        if (h[0] < 0.04) { hit = h; break; }
        wz -= Math.max(0.05, h[0] * SCALE * 0.85);
      }
      if (!hit) continue;
      const e = 0.28;
      const nm = norm([
        d(wx + e, wy, wz) - d(wx - e, wy, wz),
        d(wx, wy + e, wz) - d(wx, wy - e, wz),
        d(wx, wy, wz + e) - d(wx, wy, wz - e),
      ]);
      const diff = Math.max(0, nm[0] * LIGHT[0] + nm[1] * LIGHT[1] + nm[2] * LIGHT[2]);
      const skin = hit[1] === MAT.skin;
      let ao = 1;
      for (let s = 1; s <= 3; s++) ao -= (s - d(wx + nm[0] * s, wy + nm[1] * s, wz + nm[2] * s)) * 0.08;
      // Skin takes little occlusion and no shadow from itself: nose, brow and cheek shadows banded into blotches.
      if (skin) ao = 1 - (1 - ao) * 0.35;
      let shadow = 1;
      for (let t = 0.9; t < 34; ) {
        const x = wx + nm[0] * 0.45 + LIGHT[0] * t, y = wy + nm[1] * 0.45 + LIGHT[1] * t, z = wz + nm[2] * 0.45 + LIGHT[2] * t;
        const q = d(x, y, z);
        if (q < 0.05) { if (!skin || at(x, y, z)[1] !== MAT.skin) shadow = skin ? 0.55 : 0.35; break; }
        if (!skin) shadow = Math.min(shadow, 0.35 + 0.65 * clamp((6 * q) / t, 0, 1));
        t += Math.max(0.34, q);
      }
      // Silk and linen catch the light; wool, felt and hide stay matte.
      const sheen = fabricLight[m.a.wearing.material ?? "wool"];
      const gloss = hit[1] === MAT.cloth ? 0.95 + sheen * 0.7 : 1;
      const v = clamp(((hit[1] === MAT.skin ? 0.34 : 0.28) + 0.8 * diff * shadow) * clamp(ao, 0.45, 1) * gloss, 0, 1.2);
      const ramp = m.ramps[hit[1]];
      // Hair sits a step darker, so it reads as its own colour, as on the sprite, not a lit pale.
      // Hats too, or a red cap lit from above reads as skin.
      const shine = hit[1] === CHAIN || (hit[1] === MAT.metal && !["bone", "shell"].includes(m.a.adornment?.metal ?? "gold"))
        ? Math.pow(Math.max(0, nm[0] * METAL_LIGHT[0] + nm[1] * METAL_LIGHT[1] + nm[2] * METAL_LIGHT[2]), 12) * 0.45 : 0;
      let lit = hit[1] === MAT.hair ? v - 0.3 : hit[1] === HAT ? v - 0.15 : v + shine;
      if (hit[1] === MAT.hair) {
        const p = f.head(wx, wy, wz), tex = m.face.hairTexture;
        if (p[1] > m.mouthY + 2 || p[2] < 8 || Math.abs(p[0]) > m.headW - 2) {
          if (tex === "coiled") lit = v - 0.25;
          else if (tex === "curly" || m.a.hair === "curls") {
            const u = p[0] + Math.sin(p[1] * 0.55) * 1.1;
            const w = p[1] + Math.sin(p[2] * 0.8 + p[0] * 0.33) * 0.8;
            const x = ((u % 4 + 4) % 4) - 2, y = ((w % 4 + 4) % 4) - 2;
            const ring = Math.hypot(x, y);
            if (ring > 0.8 && ring < 1.65 && !(x > 0.4 && y > 0)) lit += x < 0 ? 0.12 : -0.14;
          }
          else if (tex === "wavy") lit += Math.sin(p[1] * 0.45 + p[0] * 0.15) * 0.05;
          else if (tex === "straight") {
            const sweep = Math.cos(p[0] * 0.29 + p[1] * 0.10 + p[2] * 0.14);
            if (sweep > 0.2 && nm[0] < -0.1) lit += 0.14;
          }
        }
      }
      const tone = skin && lit >= 0.44 && lit < 0.52 ? halfShade : lit < (skin ? 0.2 : 0.3) ? ramp.deep : lit < 0.47 ? ramp.shade : lit < 0.7 ? ramp.base : lit < 0.92 || hit[1] === MAT.skin || (hit[1] === MAT.cloth && sheen < 0.2) ? ramp.light : ramp.high;
      const i = py * W + px;
      r.color[i] = hit[1] === MAT.hair && tone === ramp.light ? mix(ramp.base, ramp.light, m.face.hairTexture === "coiled" ? 0.45 : 0.65) : tone;
      if (!m.child && hit[1] === MAT.skin && py >= chinFoot[1] && py < chinFoot[1] + 6) {
        const p = f.body(wx, wy, wz);
        if (p[1] < -14 && p[2] < 8.5) {
          const fade = (1 - (py - chinFoot[1]) / 6) * clamp((m.neck + 1 - Math.abs(p[0])) / (m.neck * 0.65), 0, 1);
          r.color[i] = mix(r.color[i], ramp.deep, fade * 0.35);
        }
      }
      r.mat[i] = hit[1] === CHAIN ? MAT.metal : hit[1] === PRINT ? MAT.cloth : hit[1];
      // Nearer pixels take a higher layer, so the contour lands on the front form.
      r.layer[i] = Math.round((wz + 50) * 20);
      depth[i] = wz;
    }

  // Lone skin pixels take the colour all round them.
  for (let i = W; i < W * H - W; i++) {
    if (r.mat[i] !== MAT.skin) continue;
    const n = [i - 1, i + 1, i - W, i + W];
    if (n.every((j) => r.mat[j] === MAT.skin && r.color[j] === r.color[n[0]]) && r.color[i] !== r.color[n[0]]) r.color[i] = r.color[n[0]];
  }
  folds(r, depth, m);
  r.contour({ ...m.ramps, [MAT.skin]: { edge: m.skin.edge, deep: m.skin.edge }, [MAT.metal]: undefined, [COLLAR]: { edge: m.ramps[COLLAR].shade, deep: m.ramps[COLLAR].shade } } as unknown as Record<Mat, { edge: string; deep: string }>);
  rim(r);
  return { m, f, color: r.color, mat: r.mat, layer: r.layer, depth };
}

/** Where one form passes in front of another of the same material (jaw over neck, nose over cheek), a line. */
function folds(r: Raster, depth: Float32Array, m: Model) {
  const { w, h } = r;
  const out: [number, string][] = [];
  for (let i = w; i < w * h - w; i++) {
    const mat = r.mat[i];
    if (!mat) continue;
    for (const j of [i + 1, i - 1, i + w, i - w])
      // Skin needs a deeper step: the nose over the cheek drew a crease from brow to nostril.
      if (r.mat[j] === mat && depth[i] - depth[j] > (mat === MAT.skin ? 7 : 3.5)) {
        out.push([i, m.ramps[mat] ? mix(m.ramps[mat].shade, m.ramps[mat].edge, 0.5) : r.color[i]]);
        break;
      }
  }
  for (const [i, c] of out) r.color[i] = c;
}

function rim(r: Raster) {
  const { w, h } = r;
  const out = r.color.slice();
  for (let y = 0; y < h; y++)
    for (let x = 1; x < w - 2; x++) {
      const i = y * w + x, m = r.mat[i];
      if (!m || m === MAT.metal || r.mat[i + 2] || !r.mat[i + 1] || r.mat[i - 1] !== m) continue;
      out[i] = mix(r.color[i], "#8fa4e0", 0.3);
    }
  for (let i = 0; i < w * h; i++) r.color[i] = out[i];
}

// ---------------------------------------------------------------- painted features

function features(r: Raster, depth: Float32Array, m: Model, fr: Frame, pose: HeadPose, o: SculptedOptions) {
  const s = m.skin, f = m.face;
  const blink = o.blink ?? 0;
  const mood = moodFor(m, o.expression ?? "neutral", o.intensity ?? 1);
  const gazeY = clamp((o.gazeY ?? 0) + mood.gazeY, -1, 1);
  const visible = (p: V) => {
    const [x, y, z] = fr.projectHead(p);
    return r.inside(x, y) && depth[y * r.w + x] - z < 1.8 ? [x, y] as const : undefined;
  };
  const onFace = (p: V) => {
    const [x, y] = fr.projectHead(p);
    return r.matAt(x, y) === MAT.skin ? [x, y] as const : undefined;
  };
  const put = (x: number, y: number, c: string, only: number[] = [MAT.skin]) => {
    if (only.includes(r.matAt(x, y))) r.put(x, y, c);
  };
  const line = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) put(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), c, [MAT.skin]);
  };
  // Lines drawn from the skin's own shades vanish on dark skin; hold them a step below it.
  const apart = (c: string, gap: number) => {
    const d = luma(s.base) - luma(c);
    return d >= gap ? c : mix(c, "#0a0608", clamp((gap - d) / Math.max(0.05, luma(c)), 0, 1));
  };
  const lash = apart(mix(s.edge, "#140c10", 0.6), 0.3);
  const crease = mix(s.base, s.shade, 0.75);
  const fold = mix(s.base, s.shade, 0.6);
  const sclera = mix("#f1e8dc", s.shade, 0.22);
  const size = m.child || f.eyeSize === "large" ? 1 : f.eyeSize === "small" ? -1 : 0;
  // Rows of visible eye: never a slit, more for large, wary or young eyes.
  // Size and shape set the eye's height, so small, narrow, large and round eyes differ.
  const agedLid = m.old > 0.45 && trait(m, "age-lid") > 0.35 ? 1 : 0;
  // Three rows at least: only a squinting expression narrows the eye to two.
  const open = clamp(3 + size - (f.eyeShape === "narrow" ? 1 : 0) - agedLid + (m.child ? 1 : 0) + mood.open, (SHOWN[o.expression ?? "neutral"]?.open ?? 0) < 0 ? 2 : 3, 4);
  const tilt = f.eyeShape === "almond" ? 1 : f.eyeShape === "round" ? 0 : roll(m, "eye-tilt") < 0.3 ? -1 : 0;
  const rec = m.a.record ?? {};
  const heavy = mood.heavy || !!rec.tired || gazeY > 0.3;
  const creased = !heavy && f.eyelid !== "low-crease" && f.eyelid !== "monolid";
  // Eye traits run in families: iris size, how the iris is marked, the lashes and the weight of the lid line.
  const eyeDetail = m.a.eyeDetail ?? generateEyeDetail(m.seed, 0, m.female ? "female" : "male");
  const irisW = (trait(m, "iris-size") > (m.child ? 0.35 : 0.62) ? 3 : 2) + (eyeDetail.irisSize === "large" ? 1 : 0);
  const rimmed = trait(m, "iris-rim") > 0.5;
  const lashRoll = trait(m, "lash-style") * 0.8 + (m.female ? 0.35 : 0);
  // 0 none, 1 a flick at the corner, 2 a defined upper line, 3 full, with a lower line.
  const lashStyle = lashRoll > 0.95 ? 3 : lashRoll > 0.7 ? 2 : lashRoll > 0.45 ? 1 : 0;
  const lidWeight = trait(m, "lid-line") > 0.7;
  // Long or short eyes, by family.
  const eyeWide = trait(m, "eye-width") > 0.76 ? 1 : trait(m, "eye-width") < 0.2 ? -1 : 0;

  const browEnds: [number, number][] = [];
  const brows = (near: boolean, x0: number, w: number, y0: number) => {
    const brow = apart(mix(m.hair.edge, m.hair.shade, 0.25), 0.2);
    const thick = Math.max(1, Math.min(3, (f.brows === "heavy" ? 2 : 1) + (trait(m, "brow-weight") > (m.female ? 0.75 : 0.4) ? 1 : 0)));
    // By family: brows that rise to the outer end, run level, or fall away; some taper thin.
    const slope = (trait(m, "brow-slope") < 0.3 ? 1 : trait(m, "brow-slope") > 0.8 ? -1 : 0) + mood.outer;
    const taper = m.female || trait(m, "brow-taper") > 0.6;
    const arch = f.brows === "arched" ? 1 : 0;
    // A clear band of lid and brow bone between eye and brow; women's sit higher still.
    const by = y0 - 4 - mood.raise - (creased ? 1 : 0) - (m.female ? 1 : 0) - thick + 1;
    const bw = w + 1;
    for (let k = 0; k < bw; k++) {
      // t runs from the outer end (0) to the inner end (1).
      const t = near ? k / (bw - 1) : 1 - k / (bw - 1);
      const x = (near ? x0 - 1 : x0) + k;
      const y = by + Math.round(t * mood.inner) - (arch && t > 0.2 && t < 0.7 ? 1 : 0) - (t < 0.35 ? slope : 0);
      if (t === 1) browEnds.push([x, y]);
      for (let j = 0; j < thick; j++) {
        if ((j && (t < 0.3 || t > 0.9)) || (taper && j && t < 0.4)) continue;
        const c = mix(brow, s.shade, t < 0.15 ? 0.45 : t > 0.85 ? 0.3 : j === thick - 1 ? 0.18 : 0);
        put(x, y + j, c, [MAT.skin, MAT.hair]);
      }
    }
  };

  for (const side of [-1, 1]) {
    const c = visible([side * m.eyeX, 1.8, 11.2]);
    if (!c) continue;
    const near = side < 0;
    const white = near ? sclera : mix(sclera, s.shade, 0.34 * pose.turn);
    // Width from the projected corners, so it narrows as the eye turns away and evens out face-on.
    const inner = fr.projectHead([side * (m.eyeX - 2.4), 1.8, 11.8]), outerP = fr.projectHead([side * (m.eyeX + 2.6), 1.8, 10.2]);
    const w = clamp(Math.abs(outerP[0] - inner[0]) + 1 + (size > 0 ? 1 : 0) + eyeWide, 3, 7);
    const x0 = c[0] - Math.floor(w / 2), y0 = c[1] - 1;
    const outer = near ? x0 : x0 + w - 1;
    const lift = (x: number) => (x === outer ? tilt : 0);
    if (blink === 2) {
      for (let k = 0; k < w; k++) {
        const x = x0 + k;
        for (let j = -1; j < open; j++) r.put(x, y0 + j - lift(x), mix(s.base, s.shade, 0.35));
        r.put(x, y0 + open - 1 - lift(x) + (k === 0 || k === w - 1 ? 0 : 1), lash);
      }
      brows(near, x0, w, y0 + 1);
      continue;
    }
    const shut = blink === 1 ? Math.max(0, open - 2) : 0;
    for (let k = 0; k < w; k++) {
      const x = x0 + k;
      for (let j = 0; j < open; j++) r.put(x, y0 + j - lift(x), j < shut ? mix(s.base, s.shade, 0.35) : j === shut ? mix(white, s.shade, 0.2) : white);
      if (k === 0 || k === w - 1) {
        r.put(x, y0 + open - 1 - lift(x), mix(white, s.shade, 0.5));
        if (!shut) r.put(x, y0 - lift(x), mix(s.base, s.shade, 0.35));
      }
      // A soft lid line unless the face's traits call for a dark one.
      r.put(x, y0 - 1 - lift(x) + shut, apart(mix(lash, s.shade, lashStyle === 0 && !lidWeight && !heavy ? 0.6 : 0.25), 0.14));
      if (heavy) r.put(x, y0 - lift(x) + shut, mix(s.shade, s.edge, 0.3));
      if (creased && k > 0 && k < w - 1) put(x, y0 - 2 - lift(x), crease);
      if (!heavy && f.eyelid === "low-crease" && k > 1 && k < w - 1)
        put(x, y0 - 2 - lift(x), mix(s.base, crease, 0.4));
    }
    // Correct the old inward pull in three-quarter while keeping normal eyes centred face-on.
    // A narrow far eye cannot hold a wide iris.
    const iw = Math.min(irisW, w - 1);
    const turned = near ? x0 + w - iw - 1 : x0 + 1, centred = x0 + Math.round((w - iw) / 2);
    const alignment = m.a.eyeAlignment ?? generateEyeAlignment(m.seed);
    const spread = side * (pose.turn + (alignment === "inward" ? -1 : alignment === "outward" ? 1 : 0));
    const ix = clamp(Math.round(centred + (turned - centred) * pose.turn + spread + (o.gazeX ?? 0) * 1.5), x0, x0 + w - iw);
    const top = heavy && open > 2 ? 1 : 0;
    const from = gazeY < -0.3 ? 0 : top;
    const rim = mix(m.iris, "#080406", 0.45);
    for (let j = Math.max(shut, from); j < open; j++) {
      const low = gazeY > 0.3 && j === Math.max(shut, from) && open > 2;
      for (let k = 0; k < iw; k++) {
        const edge = k === 0 || k === iw - 1;
        // The pupil is the second column; a wide iris gets a darker rim and a lighter lower ring.
        const pupil = (k === 1 || (eyeDetail.pupilSize === "large" && iw >= 3 && k === 2)) && j < open - 1;
        const c = low ? mix(s.shade, s.edge, 0.3)
          : pupil ? mix(m.iris, "#080406", 0.75)
          : rimmed && edge && iw === 3 ? rim
          : j === open - 1 ? mix(m.iris, "#ffffff", iw === 3 ? 0.28 : 0.15)
          : m.iris;
        r.put(ix + k, y0 + j - lift(ix + k), c);
      }
    }
    if (!shut && gazeY <= 0.3 && (near || pose.turn < 0.5)) {
      r.put(ix, y0 + from - lift(ix), mix(white, "#ffffff", 0.45));
    }
    if (lidWeight || lashStyle >= 2)
      for (let k = near ? 0 : 1; k < w - (near ? 1 : 0); k++) r.put(x0 + k, y0 - 1 - lift(x0 + k) + shut, mix(lash, s.shade, 0.15));
    if (lashStyle >= 1) r.put(near ? x0 - 1 : x0 + w, y0 - tilt, lash);
    if (lashStyle >= 2 && near) put(x0 - 1, y0 - 1 - tilt, lash);
    if (lashStyle === 3) {
      r.put(near ? x0 - 1 : x0 + w, y0 - 2 - tilt, lash);
    }
    for (let k = 0; k < w; k++) {
      const x = x0 + k;
      // Paint after the iris so the lower lid covers its bottom row too, except on a three-row eye, where it shows only at the corners.
      if (open > 3 || lashStyle === 3 || k === 0 || k === w - 1) r.put(x, y0 + open - 1 - lift(x), mix(s.base, s.shade, lashStyle === 3 ? 0.45 : 0.3));
      if (k === 0 || k === w - 1) r.put(x, y0 + open - 2 - lift(x), mix(s.base, s.shade, 0.3));
      if (!shut && (k === 0 || k === w - 1)) r.put(x, y0 - lift(x), mix(lash, s.shade, 0.4));
    }
    if (f.epicanthus && !shut) {
      const inner = near ? x0 + w - 1 : x0;
      r.put(inner, y0, mix(s.base, s.shade, 0.25));
      r.put(inner, y0 - 1, fold);
    }
    brows(near, x0, w, y0);
    // A shadow under the eye with age or tiredness.
    if (m.age > 38 || rec.tired) for (let k = near ? 0 : 1; k < w - (near ? 1 : 0); k++) put(x0 + k, y0 + open + 1, mix(s.base, s.shade, rec.tired ? 0.4 : 0.15 + m.old * 0.3), [MAT.skin]);
    if (m.age > 55 || mood.heavy || rec.tired || rec.gaunt === 2)
      for (let k = 1; k < w - 1; k++) put(x0 + k, y0 + open + 2, rec.tired || rec.gaunt === 2 ? mix(s.shade, "#4a3450", 0.25) : fold, [MAT.skin]);
    // One pixel off the outer corner: spaced dots under the eye read as freckles.
    if (eyeDetail.lowerLashes) {
      const x = near ? x0 : x0 + w - 1;
      put(x, y0 + open - lift(x), mix(lash, s.shade, 0.6), [MAT.skin]);
    }
  }

  if (m.a.browConnection && m.a.browConnection !== "none" && browEnds.length === 2) {
    const [left, right] = browEnds.sort((a, b) => a[0] - b[0]);
    const partial = m.a.browConnection === "partial";
    const brow = apart(mix(m.hair.edge, m.hair.shade, 0.25), 0.2);
    for (let x = left[0] + 1; x < right[0]; x++) {
      const t = (x - left[0]) / (right[0] - left[0]);
      const centre = 1 - Math.abs(t * 2 - 1);
      if (partial && centre > 0.5 && (x + Math.floor(trait(m, "brow-bridge") * 5)) % 3 === 0) continue;
      const y = Math.round(left[1] + (right[1] - left[1]) * t);
      put(x, y, mix(s.base, brow, partial ? 0.6 - centre * (0.2 + trait(m, "brow-bridge") * 0.2) : 0.85 - centre * 0.15), [MAT.skin]);
      if (!partial && f.brows === "heavy" && centre < 0.8) put(x, y + 1, mix(s.base, brow, 0.45), [MAT.skin]);
    }
  }

  const nose = m.nose;
  const tipY = 2.15 - nose.len - nose.droop * 0.35;
  const tipZ = nose.tipZ + nose.tip * 0.72;
  const [tx, ty] = fr.projectHead([-0.35, tipY + 0.6, tipZ]);
  const [bx, by] = fr.projectHead([0, tipY - 2.15, tipZ - 0.55]);
  const underside = mix(s.shade, s.deep, 0.7);
  // The bridge: a soft light down the ridge and a soft shade on its far side, from below the eyes to the
  // tip, stronger and longer on a high or humped nose. A dark line here read as a scar.
  {
    const root: V = [0, 4.4, 10.3], point: V = [0, 2.15 - nose.len - nose.droop * 0.35, nose.tipZ];
    const mid: V = [0, (root[1] + point[1]) / 2, (root[2] + point[2]) / 2 + nose.hump * 1.1];
    const high = clamp((nose.out - 2.4) / 2.2 + nose.hump * 0.12, 0, 1);
    const from = -0.6 + high * 2.4;
    const ridge = new Map<number, number>(), side = new Map<number, number>();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, u = 1 - t;
      const y = u * u * root[1] + 2 * u * t * mid[1] + t * t * point[1];
      if (y > from || t > 0.9) continue;
      const z = u * u * root[2] + 2 * u * t * mid[2] + t * t * point[2];
      const [lx, ly] = fr.projectHead([-0.2, y, z]);
      ridge.set(ly, lx);
      const [sx, sy] = fr.projectHead([0.8 + nose.wide * 0.3 + t * 0.35, y, z - 0.6]);
      side.set(sy, sx);
    }
    for (const [py, px] of side) if (ridge.get(py) !== px) put(px, py, mix(r.at(px, py) || s.base, s.shade, 0.22 + high * 0.3), [MAT.skin]);
    for (const [py, px] of ridge) put(px, py, mix(r.at(px, py) || s.base, s.light, 0.2 + high * 0.35), [MAT.skin]);
  }
  for (const side of [-1, 1]) {
    const wing = fr.projectHead(nostrilAt(m, side));
    if (side < 0 && nose.wide > 1.45)
      put(wing[0] - 1, wing[1] - 1, mix(r.at(wing[0] - 1, wing[1] - 1) || s.base, s.shade, 0.68));
    const span = Math.abs(bx - wing[0]);
    for (let i = 0; i < span; i++) {
      const x = wing[0] + Math.sign(bx - wing[0]) * i;
      const y = Math.round(wing[1] + (by - wing[1]) * i / span);
      if (i > 0) put(x, y - 1, mix(r.at(x, y - 1) || s.base, s.shade, 0.65));
      put(x, y, i === 0 ? mix(s.deep, s.edge, 0.38) : underside);
    }
  }
  put(bx, by, mix(s.shade, s.deep, 0.4));
  put(bx, by - 1, s.shade);
  put(bx + 1, by, mix(s.shade, s.deep, 0.48));
  put(tx, ty, mix(r.at(tx, ty) || s.base, s.high, 0.54));
  if (nose.tip > 1.8) put(tx - 1, ty, mix(r.at(tx - 1, ty) || s.base, s.light, 0.56));

  const mouthY = m.mouthY;
  const half = m.mouthW / 2;
  const [lx, ly] = fr.projectHead([-half, mouthY, 10.65]);
  const [rx, ry] = fr.projectHead([half, mouthY, 10.65]);
  const [cx, cy] = fr.projectHead([0, mouthY, 12.6]);
  const lip = m.lip;
  const part = Math.max(mood.part, o.mouth ?? 0);
  const inside = mix(lip.deep, "#271922", 0.48);
  const arc = m.face.mouth === "soft" || m.face.mouth === "full" ? 0.78 : 0.52;
  for (let x = lx; x <= rx; x++) {
    const left = x < cx;
    const t = clamp(Math.abs(x - cx) / Math.max(1, left ? cx - lx : rx - cx), 0, 1);
    const y = Math.round(cy + ((left ? ly : ry) - cy - mood.corners[left ? 0 : 1] - arc) * t * t);
    const opening = Math.round(part * (1 - t * t) ** 1.6);
    const bow = t > 0.12 && t < clamp(m.upper * 0.43, 0.38, 0.8);
    if (bow) put(x, y - 1, mix(lip.base, lip.shade, left ? 0.18 : 0.38));
    put(x, y, t > 0.84 ? apart(mix(s.base, lip.shade, 0.67), 0.08) : apart(mix(lip.shade, lip.deep, left ? 0.43 : 0.65), 0.16));
    for (let k = 1; k <= opening; k++)
      put(x, y + k, k === 1 && ((mood.teeth && t < 0.57) || (part === 2 && t < 0.36)) ? mix(s.light, "#f0d5bf", mood.teeth ? 0.62 : 0.38) : inside);
    if (t < (m.lower > 1.55 ? 0.78 : 0.62)) {
      put(x, y + opening + 1, mix(lip.base, left ? s.light : lip.shade, left ? 0.21 : 0.25));
      if (t < 0.34 && m.lower > 1.48) put(x, y + opening + 2, mix(s.base, s.shade, 0.48));
    }
  }

  const brow = onFace([0, 8, 12.5]);
  if (brow) {
    const lines = Math.floor(clamp((m.age - 32) / 18 + trait(m, "age-lines") * 0.4, 0, 3));
    for (let k = 0; k < lines + (mood.raise > 1 ? 1 : 0); k++) {
      const c = mix(s.base, s.shade, 0.25 + m.old * 0.3);
      line(brow[0] - 7, brow[1] - k * 2, brow[0] - 2, brow[1] - k * 2 - 1, c);
      line(brow[0] + 1, brow[1] - k * 2 - 1, brow[0] + 4, brow[1] - k * 2 - 1, c);
    }
  }
  if (mood.inner > 1 && brow) line(brow[0] - 1, brow[1] + 3, brow[0] - 1, brow[1] + 5, fold);
  if (m.age > 65)
    for (const [x, y] of [[-9, 6], [-2, 10], [8, 4]]) {
      const c = onFace([x, y, 11]);
      if (c) put(c[0], c[1], mix(s.base, s.edge, 0.25), [MAT.skin]);
    }

  garmentDetail(r, m, fr.projectBody);
  bodyRecord(r, m, fr, put, onFace);

  const ruddy = rec.sick === "fever" ? 0.8 : rec.pale || rec.sick === "pallor" ? 0.02 : (m.child ? 0.32 : m.female ? 0.26 : roll(m, "ruddy") > 0.5 || m.old > 0.4 ? 0.2 : 0.08) + mood.flush + (rec.sun ?? 0) * 0.05;
  const pigment = rec.powder ?? "#ca5653";
  const cheek = visible([-m.eyeX - 1.5, -4.5, 9.8]);
  if (cheek) for (const [dx, dy] of [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2], [2, 2]]) put(cheek[0] + dx, cheek[1] + dy, mix(r.at(cheek[0] + dx, cheek[1] + dy) || s.base, pigment, rec.powder ? 0.82 : ruddy * (dy === 1 ? 0.72 : 0.42)), [MAT.skin]);
  const farCheek = visible([m.eyeX + 2, -4.5, 9.5]);
  if (farCheek) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) put(farCheek[0] + dx, farCheek[1] + dy, mix(r.at(farCheek[0] + dx, farCheek[1] + dy) || s.shade, pigment, rec.powder ? 0.67 : ruddy * 0.58), [MAT.skin]);
  accessories(r, m, fr, put, visible, onFace);
  if (rec.sick === "fever")
    // Beads of sweat standing on the brow.
    for (const [x, y] of [[-7, 8], [-3, 10], [1, 11], [5, 9], [8, 7], [-5, 5], [7, 4]]) {
      const c = onFace([x, y, 11]);
      if (c) put(c[0], c[1], mix(s.base, "#f4f8ff", 0.85), [MAT.skin]);
    }
  if (rec.sick === "pallor")
    // Hollows under the eyes.
    for (const side of [-1, 1])
      for (const dx of [-1, 0, 1]) {
        const c = onFace([side * m.eyeX + dx, -0.4, 11]);
        if (c) put(c[0], c[1], mix(s.base, "#4a4458", 0.5), [MAT.skin]);
      }
  if (rec.sick === "rash")
    // Spots over the face, thickest on the cheeks and brow.
    for (let k = 0; k < 44; k++) {
      const c = onFace([Math.sin(k * 2.39) * 10, Math.cos(k * 1.7) * 10 + 1, 10]);
      if (c) put(c[0], c[1], mix(s.base, "#a81e2e", 0.8), [MAT.skin]);
    }
  if (f.detail === "freckles" && cheek)
    for (const [dx, dy] of [[-1, -1], [2, -1], [4, 0], [1, 2], [6, -1], [8, 0]]) put(cheek[0] + dx, cheek[1] + dy, mix(r.at(cheek[0] + dx, cheek[1] + dy) || s.base, s.shade, 0.52), [MAT.skin]);
  if (m.a.beard === "stubble")
    for (let i = 0; i < r.w * r.h; i++) {
      const x = i % r.w, y = (i - x) / r.w;
      if (r.mat[i] === MAT.skin && y > cy - 3 && y < cy + 9 && Math.abs(x - cx) < 13 && depth[i] > 6)
        r.color[i] = mix(r.color[i], m.hair.shade, 0.22);
    }
  if (m.age > 60) {
    const n = onFace([0, m.chinY - 7, 5]);
    if (n) line(n[0] - 3, n[1], n[0] + 3, n[1] + 1, fold);
  }
  faceCover(r, m, fr);
}

function faceCover(r: Raster, m: Model, fr: Frame) {
  const mask = m.a.wearing.mask;
  if (!mask || !["ruband", "yashmak", "niqab", "haik", "grille", "litham"].includes(mask)) return;
  const pt = (x: number, y: number, z: number): Pt => {
    const [px, py] = fr.projectHead([x, y, z]);
    return [px, py];
  };
  const lattice = mask === "grille" || mask === "ruband";
  const top = lattice || mask === "haik" ? 7 : mask === "litham" ? -2.6 : -1.2;
  const width = m.headW - 2;
  const left = pt(-width, top, 7), right = pt(width, top, 8);
  const bridge = pt(0, top + 1, 15);
  const hem = m.chinY - (mask === "ruband" || mask === "niqab" ? 12 : 5);
  const nearHem = pt(-width + 2, hem, 9), farHem = pt(width - 1, hem + 2, 9);
  const fold = pt(-width * 0.45, hem - 1, 13);
  const shades = m.ramps[mask === "ruband" || mask === "yashmak" ? SHIRT : HAT];
  r.poly([left, bridge, right, pt(width, -6, 10), farHem, fold, nearHem], shades.base, HAT);
  r.poly([pt(width * 0.61, top, 12), right, pt(width, -6, 10), farHem, pt(width * 0.44, hem + 1, 11)], shades.shade, HAT);
  r.stroke([pt(-width * 0.55, -7, 10), pt(-width * 0.57, hem + 3, 10)], shades.light);
  r.stroke([left, bridge, right], shades.light);
  if (lattice) {
    const [lx, ly] = pt(-m.eyeX - 2, 3, 11), [rx, ry] = pt(m.eyeX + 2, 3, 11);
    for (let x = lx; x <= rx; x++) for (let j = 0; j < 3; j++) {
      const y = ly + Math.round((ry - ly) * (x - lx) / Math.max(1, rx - lx)) + j;
      r.put(x, y, (x + j) % 2 ? shades.base : shades.deep);
    }
  } else if (mask === "haik") {
    const [x, y] = pt(-m.eyeX, 1.8, 11);
    r.stroke([[x - 2, y], [x, y - 1], [x + 2, y]], m.skin.edge);
  }
}

type Put = (x: number, y: number, c: string, only?: number[]) => void;
type Find = (p: V) => readonly [number, number] | undefined;

function accessories(r: Raster, m: Model, fr: Frame, put: Put, visible: Find, onFace: Find) {
  const s = m.skin, a = m.a, metal = m.ramps[MAT.metal];
  const scar = a.injuryScar;
  if (scar && scar.kind !== "none" && m.age >= 18) {
    const side = scar.side;
    const stroke = (p: V, pts: number[][], brow = false) => {
      const c = onFace(p);
      if (!c) return;
      const mats = brow ? [MAT.skin, MAT.hair] : [MAT.skin];
      for (const [dx, dy] of pts) put(c[0] + dx * side + 1, c[1] + dy + 1, mix(r.at(c[0] + dx * side + 1, c[1] + dy + 1) || s.base, s.shade, 0.3), mats);
      for (const [dx, dy] of pts) put(c[0] + dx * side, c[1] + dy, mix(s.base, s.high, 0.65), mats);
    };
    switch (scar.kind) {
      case "brow": stroke([side * m.eyeX, 5.2, 11.4], [[0, -4], [0, -3], [0, -2], [1, -1]], true); break;
      case "cheek": stroke([side * (m.eyeX + 2), -5, 9.6], [[-2, -2], [-1, -1], [0, 0], [1, 1]], false); break;
      case "temple": stroke([side * (m.headW - 3), 2, 10], [[0, -2], [0, -1], [1, 0]], true); break;
      case "lip": stroke([side * (m.mouthW / 2 - 0.8), m.mouthY, 11.5], [[0, -1], [0, 0], [0, 1]]); break;
      case "burn": stroke([side * (m.eyeX + 2), -6, 9.6], [[-1, -2], [0, -2], [-2, -1], [-1, -1], [0, 0], [1, 0], [-1, 1], [0, 1]]); break;
    }
  }
  // A mole on one face in five, somewhere of its own.
  if (roll(m, "mole") > 0.8) {
    const spots: V[] = [[-m.eyeX - 1, -5, 10], [m.eyeX + 1, -4, 9.5], [3, m.chinY + 2.5, 9], [-3, m.mouthY + 2, 11.5]];
    const at = onFace(spots[Math.floor(roll(m, "mole-at") * spots.length)]);
    if (at) put(at[0], at[1], mix(s.edge, "#2a1810", 0.4), [MAT.skin]);
  }
  if (a.wearing.headwear === "visor") {
    // The space helmet's glass, as the sprite rings it: a pale bubble round the head with a glint.
    const R = (m.headH + 4) * SCALE;
    for (let t = 0; t < 360; t += 1.5) {
      const ang = (t * Math.PI) / 180;
      r.put(Math.round(OX + Math.cos(ang) * R), Math.round(28 - Math.sin(ang) * R * 1.05), t > 100 && t < 150 ? "#f4fbff" : "#9ec2d4");
    }
  }
  const e = a.wearing.eyewear;
  if (e && e !== "none") {
    const dark = e === "sunglasses", wire = !dark && roll(m, "frames") < 0.5;
    const frame = dark ? "#141018" : wire ? "#b39a62" : "#3a2a20";
    // Lens edges projected from the head, so the far lens narrows as the head turns.
    const lenses = [-1, 1].flatMap((side) => {
      const c = visible([side * m.eyeX, 1.8, 11.2]);
      if (!c) return [];
      const [xa] = fr.projectHead([side * m.eyeX - 3, 1.8, side < 0 ? 10.6 : 11.6]);
      const [xb] = fr.projectHead([side * m.eyeX + 3, 1.8, side < 0 ? 11.6 : 10.6]);
      return [{ side, x0: Math.min(xa, xb), x1: Math.max(xa, xb), y0: c[1] - 2, y1: c[1] + 2 }];
    }).sort((p, q) => p.x0 - q.x0);
    for (const { x0, x1, y0, y1 } of lenses) {
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
        const side = x === x0 || x === x1, rim = side || y === y0 || y === y1;
        if (side && (y === y0 || y === y1) && (wire || dark)) continue;
        if (rim) r.put(x, y, frame);
        else if (dark) r.put(x, y, y === y0 + 1 && x < x0 + 3 ? "#7a8aa0" : "#1c1824");
        else if (r.matAt(x, y) === MAT.skin) r.put(x, y, mix(r.at(x, y)!, "#cfe0ea", 0.16));
      }
      if (!dark && x1 - x0 > 3) r.put(x1 - 1, y0 + 1, "#eef6fa");
    }
    if (lenses.length === 2) r.stroke([[lenses[0].x1, lenses[0].y0 + 1], [lenses[1].x0, lenses[1].y0 + 1]], frame);
    // The arms run back level to the ear and pass behind the hair.
    for (const l of lenses) {
      const ear = fr.projectHead([l.side * (m.headW - 0.8), 1.2, 0.5]);
      const from = l.x0 < ear[0] === l.x1 < ear[0] ? (ear[0] < l.x0 ? l.x0 : l.x1) : undefined;
      if (from === undefined || Math.abs(ear[0] - from) < 2) continue;
      const n = Math.abs(ear[0] - from);
      for (let k = 1; k <= n; k++) put(from + Math.sign(ear[0] - from) * k, Math.round(l.y0 + 1 + (ear[1] - l.y0 - 1) * (k / n)), frame);
    }
  }
  const nose = a.adornment?.nose;
  const nostril = onFace(nostrilAt(m, -1));
  if (nostril && nose === "stud") r.put(nostril[0] - 1, nostril[1] - 1, metal.high);
  if (nostril && nose === "ring") for (const [dx, dy] of [[-1, 0], [-2, 1], [-1, 2], [0, 1]]) r.put(nostril[0] + dx, nostril[1] + dy, dy === 0 ? metal.high : dy === 2 ? metal.shade : metal.base);
  if (nostril && nose === "septum") for (const dx of [1, 2, 3]) r.put(nostril[0] + dx, nostril[1] + 1, metal.base);
  if (nostril && nose === "pin") for (let dx = -2; dx <= 6; dx++) r.put(nostril[0] + dx, nostril[1] + 1, dx === -2 || dx === 6 ? "#b8ab8c" : "#ece2c8");
  const lip = a.adornment?.lip, below = onFace([0, m.mouthY - 2.7, 11.6]);
  if (below && lip === "labret") { r.put(below[0], below[1], metal.high); r.put(below[0], below[1] + 1, metal.shade); }
  if (below && lip === "plate") for (let dy = -1; dy <= 1; dy++) for (let dx = -3; dx <= 3; dx++)
    if (Math.abs(dx) < 3 || dy === 0) r.put(below[0] + dx, below[1] + dy, dy < 0 ? "#d2a67c" : dy ? "#8a5f42" : "#b98558");
  // Cosmetics that sit in patches: a round of red on each cheek, or a square of pale paste.
  const makeup = a.wearing.makeup;
  if (makeup === "rouge" || makeup === "thanaka") for (const side of [-1, 1]) {
    const at = onFace([side * (m.eyeX + 2.2), -4.2, 9.8]);
    if (!at) continue;
    const tint = makeup === "rouge" ? "#c8404a" : "#ead9a0", strength = makeup === "rouge" ? 0.42 : 0.6, reach = makeup === "rouge" ? 2 : 3;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -reach; dx <= reach; dx++)
      if ((makeup === "thanaka" || dx * dx + dy * dy <= 5) && r.matAt(at[0] + dx, at[1] + dy) === MAT.skin)
        r.put(at[0] + dx, at[1] + dy, mix(r.at(at[0] + dx, at[1] + dy) ?? s.base, tint, strength));
    // A black silk patch on one cheek, for about half of those who paint.
    if (makeup === "rouge" && side < 0 && roll(m, "patch") < 0.5) for (const [dx, dy] of [[2, -3], [3, -3], [2, -2], [3, -2]]) if (r.matAt(at[0] + dx, at[1] + dy) === MAT.skin) r.put(at[0] + dx, at[1] + dy, "#1c1a22");
  }
  const marks = a.adornment?.marks;
  if (marks && marks !== "none") {
    const scar = a.adornment?.markStyle === "scar";
    const ink = scar ? mix(s.light, "#fff0d2", 0.25) : a.adornment?.markColor ?? (a.adornment?.markStyle === "paint" ? "#b8352c" : "#2a3550");
    const cheek = onFace([-m.eyeX - 2, -3.5, 9.8]);
    const brow = onFace([0, 6.5, 13]);
    const chin = onFace([0, m.chinY - 0.5, 10]);
    const dots = (c: readonly [number, number] | undefined, pts: number[][]) => {
      if (!c) return;
      if (scar) for (const [dx, dy] of pts) put(c[0] + dx + 1, c[1] + dy + 1, mix(s.base, s.shade, 0.6), [MAT.skin]);
      for (const [dx, dy] of pts) put(c[0] + dx, c[1] + dy, ink, [MAT.skin]);
    };
    /** A line through points on the head, a pixel every `step`. */
    const trace = (pts: V[], step = 1) => {
      for (let i = 1; i < pts.length; i++) {
        const a0 = fr.projectHead(pts[i - 1]), b0 = fr.projectHead(pts[i]);
        const n = Math.max(1, Math.round(Math.max(Math.abs(b0[0] - a0[0]), Math.abs(b0[1] - a0[1])) / step));
        for (let k = 0; k <= n; k++) {
          const x = Math.round(a0[0] + (b0[0] - a0[0]) * k / n), y = Math.round(a0[1] + (b0[1] - a0[1]) * k / n);
          if (r.matAt(x, y) === MAT.skin) dots([x, y], [[0, 0]]);
        }
      }
    };
    switch (marks) {
      case "cheek-lines": dots(cheek, [[-2, 0], [-1, 0], [0, 0], [1, 0], [-2, 2], [-1, 2], [0, 2], [1, 2]]); break;
      case "cheek-dots": dots(cheek, [[-2, 0], [0, 0], [2, 0], [-1, 2], [1, 2]]); break;
      case "cheek-block": dots(cheek, [[-2, 0], [-1, 0], [0, 0], [1, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [-1, 2], [0, 2]]); break;
      case "chin-lines": dots(chin, [[-2, -2], [-2, -1], [-2, 0], [0, -2], [0, -1], [0, 0], [2, -2], [2, -1], [2, 0]]); break;
      case "forehead-mark": dots(brow, [[0, 0], [1, 0], [0, 1], [1, 1]]); break;
      case "brow-band": dots(brow, [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8].flatMap((dx) => [[dx, 0], [dx + 1, 0]])); break;
      case "temple-rays": dots(onFace([-m.headW + 3, 3, 8]), [[0, 0], [1, 1], [0, 3], [1, 3], [0, 6], [1, 5]]); break;
      case "nose-bar": dots(onFace([0, -1, 12]), [[-8, 0], [-7, 0], [-6, 0], [-5, 0], [-4, 0], [4, 0], [5, 0], [6, 0]]); break;
      case "moko":
        for (const side of [-1, 1]) {
          const cx = side * (m.eyeX + 2.2);
          trace([[side * 1.2, 4.6, 13.2], [side * 3.6, 7.4, 12.6], [side * 6.6, 9, 11.2]]);
          trace([[side * 2.4, 4.4, 13], [side * 5.4, 6.2, 12], [side * 8, 6.8, 10.4]]);
          trace([[cx - side * 2, -2.2, 10.4], [cx, -1.2, 10], [cx + side * 2.2, -3, 9], [cx + side * 1.4, -5.6, 9], [cx - side * 1, -6.2, 9.8], [cx - side * 1.6, -4.4, 10.2]]);
          trace([[side * 3.2, m.mouthY + 3.6, 11.4], [side * (m.mouthW / 2 + 1.6), m.mouthY + 0.4, 10.6], [side * (m.mouthW / 2 + 1), m.mouthY - 2.6, 10.2]]);
          trace([[side * 1.4, m.mouthY - 2.6, 11], [side * 2.6, m.chinY + 2.4, 10.4], [side * 1, m.chinY + 0.8, 10.4]]);
        }
        break;
      case "lip-chin":
        trace([[-m.mouthW / 2 + 0.8, m.mouthY, 11.8], [0, m.mouthY - 0.3, 12.6], [m.mouthW / 2 - 0.8, m.mouthY, 11.8]]);
        for (const x of [-2.4, 0, 2.4]) trace([[x, m.mouthY - 2.4, 11.4], [x * 0.8, m.chinY + 1, 10.2]]);
        break;
      case "forehead-lines":
        for (const y of [5.6, 7.8, 10]) trace([-7.5, -5, -2.5, 0, 2.5, 5, 7.5].map((x) => [x, y, 13.2 - x * x * 0.045] as V), scar ? 2 : 1);
        break;
      case "brow-dots":
        trace([-9, -6, -3, 0, 3, 6, 9].map((x) => [x, 5.2 + Math.abs(x) * 0.05, 13.2 - x * x * 0.045] as V), 2.6);
        break;
      case "kohl":
        for (const side of [-1, 1]) trace([[side * (m.eyeX + 2.6), 0.9, 10.6], [side * (m.eyeX + 4.4), 1.3, 9.6], [side * (m.eyeX + 5.6), 2, 8.6]]);
        break;
    }
  }
}

/**
 * Fastenings and finishing that make a garment recognisable at this size:
 * buttons, lacing, stitching, embroidery, ribbing. Placed by projecting points
 * on the chest and kept to cloth pixels.
 */
function garmentDetail(r: Raster, m: Model, project: Frame["projectBody"]) {
  const a = m.a, g = garmentOf(a.wearing), cloth = m.ramps[MAT.cloth], trim = m.ramps[MAT.trim], metal = m.ramps[MAT.metal];
  const onCloth = [MAT.cloth, MAT.trim, INNER, SHIRT, CLOAK];
  const mark = (x: number, y: number, z: number, c: string) => {
    const [px, py] = project([x, y, z]);
    if (onCloth.includes(r.matAt(px, py))) r.put(px, py, c);
    return [px, py] as const;
  };
  const button = (x: number, y: number, z: number, c = metal) => {
    const [px, py] = mark(x, y, z, c.light);
    if (onCloth.includes(r.matAt(px, py + 1))) r.put(px, py + 1, c.shade);
  };
  const fine = (a.wearing.quality ?? 0) > 0;
  const on = (mats: number[]) => (x: number, y: number, z: number, c: string) => {
    const [px, py] = project([x, y, z]);
    if (mats.includes(r.matAt(px, py))) r.put(px, py, c);
  };
  const w = a.wearing;
  if (w.waistcoat && w.waistcoat !== "none") {
    const vest = on([VEST]);
    if (w.waistcoat === "figured") for (let y = -31; y > -46; y -= 2.6) for (let x = -9; x <= 9; x += 2.6) vest(x + (Math.round(y) % 2 ? 1.3 : 0), y, 9.2, metal.light);
    if (w.waistcoat !== "jacket") for (const y of [-42, -45]) vest(0, y, 9.7, metal.high);
  }
  if (w.shawl && w.shawl !== "none") {
    on([SHAWL, MAT.trim, MAT.cloth, INNER])(0, -38, 10.2, metal.high);
    // Loose warp where the shawl ends on the upper arm.
    if (w.shawl === "fringed" || (w.shawl === "patterned" && !["step", "strip", "chevron"].includes(w.trimPattern ?? "")))
      for (const side of [-1, 1]) for (let x = 9; x <= 16; x += 1.4) on([MAT.cloth, MAT.trim, INNER, SHIRT, CLOAK, MAT.skin])(side * x, -40, 4, m.ramps[SHAWL].shade);
  }
  // A hoodie's drawstrings.
  if (w.hood === "down" && (g === "shirt" || g === "tee") && w.headwear !== "hood")
    for (const side of [-1, 1]) for (let y = -29; y > -38; y -= 0.8) mark(side * 1.7, y, 9.2 + (-29 - y) * 0.05, trim.base);
  switch (g) {
    case "tee": break;
    case "shirt":
      for (const y of [-33, -38, -43]) button(0.2, y, 9.4, tones("#e8e4da", "cloth"));
      break;
    case "coat":
      if (a.wearing.motif !== "plain") for (const y of [-41, -46]) button(-3.2, y, 9.8, fine ? metal : tones(cloth.deep, "cloth"));
      break;
    case "robe":
      // Running stitch along the overlapping edge, and a tie at the side.
      for (let y = -30; y > -48; y -= 2.4) mark(2.5 + (-(y + 28) - 13) / 1.25 * -1 + 1.2, y, 8.8, trim.high);
      mark(6, -43, 8.8, trim.deep);
      mark(6.8, -44, 8.6, trim.deep);
      break;
    case "open-robe":
      for (let y = -31; y > -50; y -= 2.2) {
        mark(-6, y, 9, fine ? metal.base : trim.high);
        mark(6, y, 8, fine ? metal.base : trim.high);
      }
      break;
    case "dress": {
      // Lacing crossing down the front of the bodice; a plain dress is pinned or sewn shut.
      if (a.wearing.motif !== "plain") for (let k = 0; k < 4; k++) {
        const y = -35 - k * 2.4;
        mark(-1, y, 9.2, trim.base);
        mark(1, y - 1.2, 9.2, trim.base);
      }
      break;
    }
    case "gown":
      // Lace along the neckline, unless a cape or cloak lies over it.
      if (!w.mantle && !w.cloak && !w.shoulderCloth) for (let x = -10; x <= 10; x += 2) mark(x, -32.2, 8.6 - Math.abs(x) * 0.2, "#f4f0e8");
      break;
    case "suit":
      for (let y = -27; y > -48; y -= 1) mark(0.3, y, 9.4, cloth.deep);
      break;
    case "poncho":
      for (let x = -5; x <= 5; x += 2) mark(x, -31.5, 8.8, trim.high);
      break;
    default: {
      if (["none", "loincloth", "skirt", "wrap"].includes(g)) break;
      const motif = a.wearing.motif ?? "auto";
      if (motif === "placket" || motif === "auto") {
        // Ties at the neck slit.
        mark(-0.8, -32.5, 9.3, trim.deep);
        mark(-1.4, -33.5, 9.3, trim.deep);
      }
      if (motif === "stitch" || fine)
        for (let t = -1; t <= 1.001; t += 0.2) mark(Math.sin(t * 1.2) * 9.2, -27.5 - Math.cos(t * 1.2) * 5.6, 7.4, fine ? metal.base : trim.high);
      if (motif === "jersey") for (let x = -6; x <= 6; x += 1.5) mark(x, -29, 8.2, trim.shade);
    }
  }
}

/** What the life has left on the body: hunger, soot, a healing hurt, and the scars that stay. */
function bodyRecord(r: Raster, m: Model, fr: Frame, put: Put, onFace: Find) {
  const rec = m.a.record;
  if (!rec) return;
  const s = m.skin;
  const on = (c: readonly [number, number] | undefined, pts: number[][], color: string | ((x: number, y: number) => string), mats: number[] = [MAT.skin]) =>
    c && pts.forEach(([dx, dy]) => put(c[0] + dx, c[1] + dy, typeof color === "string" ? color : color(dx, dy), mats));
  const tint = (hex: string, t: number) => (x: number, y: number) => mix(r.at(x, y) || s.base, hex, t);
  const at = (x: number, y: number, z: number) => onFace([x, y, z]);
  const cheek = at(-m.eyeX - 2, -4, 9.6), jaw = at(-m.jawW + 3, -11, 5.5), brow = at(-m.eyeX, 5.2, 11.4);
  if (rec.gaunt) {
    // Hollows under the cheekbones.
    for (const side of [-1, 1]) {
      const c = at(side * (m.eyeX + 1.5), -7.5, 8);
      on(c, rec.gaunt === 2 ? [[0, -1], [0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2], [0, 3]] : [[0, 0], [0, 1], [1, 1], [0, 2]], mix(s.shade, s.edge, rec.gaunt === 2 ? 0.25 : 0.1));
    }
  }
  if (rec.soot) {
    const c = cheek ?? jaw;
    if (c) for (const [dx, dy] of [[-1, 0], [0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [3, 2]]) put(c[0] + dx, c[1] + dy, mix(r.at(c[0] + dx, c[1] + dy) || s.base, "#241c1a", dx + dy > 2 ? 0.3 : 0.55), [MAT.skin]);
    const f = at(-2, 9, 12.4);
    if (f) for (const [dx, dy] of [[0, 0], [1, 0], [2, 1], [3, 1], [5, 1], [1, 1]]) put(f[0] + dx, f[1] + dy, mix(r.at(f[0] + dx, f[1] + dy) || s.base, "#241c1a", 0.45), [MAT.skin]);
    const nose = at(0.5, 1 - m.nose.len, 12.4 + m.nose.out * 0.6);
    if (nose) put(nose[0], nose[1], mix(s.base, "#241c1a", 0.4), [MAT.skin]);
  }
  const pale = mix(s.base, "#fbe8dc", 0.6), seam = mix(s.shade, s.edge, 0.3);
  for (const scar of rec.scars ?? []) {
    if (scar === "burn") on(jaw, [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], (dx, dy) => ((dx + dy) % 2 ? pale : mix(s.base, "#e8b0a8", 0.3)));
    if (scar === "broken-leg" || scar === "gored-thigh" || scar === "concussion") {
      // A split through the brow from the fall: a gap in the hair and a pale seam across it.
      on(brow, [[0, -4], [0, -3], [0, -2], [0, -1], [0, 0], [1, 1], [1, 2]], (_, dy) => (dy >= -3 && dy <= 0 ? pale : seam), [MAT.skin, MAT.hair]);
    }
    if (scar === "mauling") {
      const c = fr.projectBody([-m.shoulder + 4, -33, 3]);
      for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) put(c[0] + k * 2 + j, c[1] + j, pale, [MAT.skin]);
    }
  }
  switch (rec.injury) {
    case "burn":
      on(jaw ?? cheek, [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]], (dx, dy) => (dx === 1 && dy === 1 ? "#f0c8a8" : mix(s.base, "#c83424", 0.45)));
      break;
    case "bite":
    case "mauling":
    case "broken-arm":
    case "broken-collarbone": {
      // A bandage bound over the near shoulder, spotted through.
      for (let j = 0; j < 6; j++)
        for (let k = -5; k <= 5; k++) {
          const c = fr.projectBody([-m.shoulder + 2 + k * 0.8, -30.5 - j * 1 - k * 0.35, 5.5]);
          put(c[0], c[1], j === 0 || j === 5 || k === -5 || k === 5 ? "#b8ae98" : j === 3 ? "#d8d0bc" : (k === 1 || k === 2) && j === 2 ? "#a8323a" : "#f0eadc", [MAT.skin, MAT.cloth, MAT.trim, INNER, SHIRT, CLOAK]);
        }
      break;
    }
    case "broken-leg":
    case "broken-ankle":
    case "gored-thigh":
    case "concussion":
    case "sprained-ankle": {
      // Came down hard: a graze on the cheekbone and, for the bad falls, a bruise below the eye.
      on(cheek, [[0, -1], [1, -1], [2, -2], [1, 0]], tint("#b8403a", 0.4));
      if (rec.injury !== "sprained-ankle") on(at(-m.eyeX, -1.2, 11.2), [[-1, 0], [0, 0], [1, 0], [0, 1]], tint("#5a3a78", 0.35));
      break;
    }
  }
}
