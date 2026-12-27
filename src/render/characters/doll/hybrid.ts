import type { CharacterAppearance } from "../../../core/character";
import { clothColours, fabricLight, jacketSleeves } from "../cloth";
import { brims, hides, headSpans, LIP_PAINT, markCells, profileNose, scarPixels, type View } from "./head";
import * as G from "./hybrid-parts";
import { spriteLight } from "../v2/pixels";
import { irisOf } from "../../portraits/sculpted";

// Hand-drawn garment and head grids share the doll's rig. B uses its original head.

export type DollStyle = "a" | "b" | "c";
const STYLE_KEY = "uhs.dollStyle";
export let dollStyle: DollStyle = (() => {
  try {
    const stored = localStorage.getItem(STYLE_KEY);
    return stored === "a" || stored === "b" ? stored : "c";
  } catch {
    // No storage: a worker, which is told the style with each frame, or a test, which checks the doll.
    return "a";
  }
})();
export function setDollStyle(style: DollStyle, remember = false) {
  dollStyle = style;
  if (remember)
    try {
      localStorage.setItem(STYLE_KEY, style);
    } catch {
      /* A private window keeps it for the session. */
    }
}

type P3 = readonly number[];
type Limb = { root: P3; mid: P3; end: P3 };
export type HybridRig = {
  view: View; sx: number; rise: number; prevRise: number; headRise: number; nod: number; near: number; sway: number; blink: boolean;
  /** The rig's held expression: talking, an "o" of effort, gritted teeth, a squint. */
  face?: "o" | "squint" | "grit" | "talk" | "glee" | "wail" | "glare" | "agape" | "blush" | "glum";
  mood?: string;
  headTurn: { view: View; sx: number }; gaze: number; drift: number;
  feet: Uint8ClampedArray[]; palmIndex: number; palm?: "pay" | "give" | "receive";
  arms: Limb[]; legs: Limb[]; shoulderY: number; hipY: number; groundY: number; cTop: number; cHip: number; hx: number;
  /** Sitting, kneeling or riding: the garment stops at the hip and the legs are drawn as cloth. */
  folded?: boolean;
  /** Which hands close on something held. */
  grip?: boolean[];
  /** Arms across the chest, drawn whole rather than as two strokes: 1 folded, 2 hugged tight. */
  crossed?: number;
  /** A child: the head is drawn smaller. */
  small?: boolean;
  /** Build: columns added to each side of the drawn garment, or taken away when negative. */
  wide?: number;
};
type Fig = {
  garment: string; sleeves: string;
  /** What shows on the leg below the hem: cloth, bare skin, shorts or breeches to the knee; `wide` legs are a pixel wider. */
  legs: "cloth" | "bare" | "shorts" | "breeches"; wide: boolean;
  /** How far down the leg the garment falls, 0 at the hip to 1 at the ground; none for the drawn length. */
  drop?: number;
  /** Below the hip the garment is a wrapped lower cloth in its own colour. */
  wrap: boolean; skirt: boolean; armsUnder: boolean; tail: boolean;
  cowl: boolean; dagger: boolean; distaff: boolean; peg: boolean; emptySleeve: boolean;
  /** Bare above the waist, over trousers or a wrap ("chest") or a loincloth ("loin"). */
  cut?: "chest" | "loin"; bow?: string; apron?: string; belt: string;
  /** The C head's parts, or none where the doll's head is used. */
  head?: string[];
  /** The doll's hat or hair ornament goes on the C head. */
  hat: boolean;
};

const on = (v: string | boolean | undefined) => !!v && v !== "none";

/** Soft cloth round the face is drawn here; every other hat is the doll's, set on this head. */
const SCARVES = new Set(["hood", "veil", "headscarf", "kerchief", "wimple"]);

export function hybridFigure(a: CharacterAppearance, ownHead: boolean): Fig | undefined {
  const w = a.wearing;
  const g = w.garment;
  const garment = g === "shirt" || g === "tee" || g === "wrap" ? g : g === "coat" || g === "tunic" || g === "suit" || g === "none" || g === "loincloth" ? "coat"
    : g === "open-robe" || g === "robe" || g === "long-tunic" ? (w.front === "cross" ? "kimono" : "boubou")
    : g === "dress" || g === "gown" || g === "skirt" ? "gown"
    : g === "poncho" ? "quechquemitl"
    : undefined;
  if (!garment || w.shroud) return;
  const poncho = garment === "quechquemitl";
  const lg = w.leggings ?? "none";
  // A top with no skirts of its own stops at the hip, over legs or a wrapped cloth.
  const top = g === "shirt" || g === "tee" || g === "suit" || g === "none";
  const ankle = 0.84;
  const drops: Partial<Record<typeof g, number>> = { tunic: 0.5, coat: 0.55, "long-tunic": 0.7, wrap: 0.72, robe: ankle, "open-robe": ankle,
    dress: w.hem === "calf" ? 0.62 : ankle, skirt: w.hem === "calf" ? 0.62 : ankle };
  const hooped = ["farthingale", "crinoline", "pannier"].includes(w.silhouette ?? "");
  const apron = on(w.apron) ? (w.apron === "leather" ? "#8c5c3a" : "#ece4d0") : undefined;
  let head: string[] | undefined;
  // A bandaged head, a blind man's cloth, a leper's veil or a veil over the face is drawn by the doll's head.
  if (ownHead && !["head", "face", "blind", "leper"].includes(a.hurt ?? "") && !["ruband", "yashmak", "niqab", "haik", "grille", "litham"].includes(w.mask ?? "")) {
    const hw = w.headwear ?? "none", hd = w.hairdress ?? "none";
    const dressed: Record<string, string> = { shimada: "shimada", chonmage: "chonmage", bun: "bun", queue: "braid", tied: "braid", powdered: "braid", shaven: "bald",
      tonsure: "bald", tufts: "bald", bob: "bob", heian: "long", locs: "locs", long: "long", crest: "crest", beehive: "bun", pouf: "curls", afro: "curls",
      mohawk: "cropped", spikes: "cropped", quiff: "cropped", periwig: "long", ringlets: "curls", hedgehog: "curls", fontange: "bun", "close-curls": "bun",
      braids: "braids", "braid-loops": "braid-loops", sidelock: "sidelock", "crown-braid": "crown-braid", "side-buns": "side-buns", horns: "horns", pompadour: "pompadour", rolls: "rolls" };
    const cut: Record<string, string> = { cropped: "cropped", curls: "curls", bob: "bob", long: "long", braid: "braid", topknot: "topknot", bald: "bald",
      original: a.physique?.sex === "female" ? "bun" : "cropped" };
    const styleCut = dressed[hd] ?? cut[a.hair] ?? "cropped";
    const hairdo = styleCut === "curls" && a.face?.hairTexture === "coiled" ? "coils" : styleCut;
    // The doll's own hat goes over this head; hair shows unless the hat covers the whole head.
    const style = hw === "kerchief" ? [hairdo, hw] : SCARVES.has(hw) ? [hw] : hides.all.has(hw) ? [hairdo === "bald" ? "bald" : "cropped"] : hw === "band" && (a.hair === "long" || a.hair === "braid") ? ["long-band"] : [hairdo];
    const chin = w.shave === "clean" || a.beard === "none" ? "" : a.beard === "long" ? "long-beard" : a.beard;
    head = [...style, ...(chin ? [chin] : []), ...(w.earrings ? ["stud"] : [])];
  }
  return {
    garment,
    cut: g === "none" ? "chest" : g === "loincloth" ? "loin" : undefined,
    drop: top ? (lg === "sarong" ? ankle : g === "suit" ? 0.16 : g === "shirt" ? 0.02 : g === "tee" ? 0.25 : 0.1) : hooped ? undefined : drops[g],
    wrap: lg === "sarong" && (top || g === "wrap" || g === "tunic" || g === "coat"),
    wide: ["trousers", "jeans", "wide", "shorts", "breeches"].includes(lg) || g === "suit",
    sleeves: g === "none" || g === "loincloth" || w.sleeves === "none" ? "bare" : w.sleeves === "loose" ? "loose" : w.sleeves === "short" ? "short" : "fitted",
    legs: g === "suit" ? "cloth" : lg === "none" || lg === "fishnet" || g === "loincloth" ? "bare" : lg === "shorts" || lg === "breeches" ? lg : "cloth",
    skirt: poncho,
    armsUnder: poncho,
    tail: head?.includes("long-band") ?? false,
    cowl: w.hood === "down",
    dagger: w.sidearm === "dagger",
    distaff: w.handwork === "distaff",
    peg: a.hurt === "peg",
    emptySleeve: a.hurt === "empty-sleeve",
    bow: w.belt === "obi" ? "obi" : apron && garment === "gown" ? "apron" : undefined,
    apron,
    belt: w.belt === "sash" || w.belt === "obi" || w.belt === "cord" ? w.trim : "#5a3a28",
    head,
    hat: !!head && !SCARVES.has(w.headwear ?? "none") && (on(w.headwear) || on(w.hairOrnament)),
  };
}

// ---- colour, as Python's colorsys does it, so the art matches its review sheets

/** Python's round: halves go to the even neighbour. */
export const round = (v: number) => {
  const f = Math.floor(v), d = v - f;
  return d > 0.5 || (d === 0.5 && f % 2 !== 0) ? f + 1 : f;
};
const mod1 = (v: number) => ((v % 1) + 1) % 1;
type RGB = [number, number, number];
const rgb = (hex: string): RGB => [0, 2, 4].map((i) => parseInt(hex.replace("#", "").slice(i, i + 2), 16) / 255) as RGB;
const byte = (v: number) => Math.max(0, Math.min(255, round(v * 255)));

function toHls([r, g, b]: RGB): RGB {
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2;
  if (hi === lo) return [0, l, 0];
  const span = hi - lo;
  const s = l <= 0.5 ? span / (hi + lo) : span / (2 - hi - lo);
  const rc = (hi - r) / span, gc = (hi - g) / span, bc = (hi - b) / span;
  const h = r === hi ? bc - gc : g === hi ? 2 + rc - bc : 4 + gc - rc;
  return [mod1(h / 6), l, s];
}
function fromHls([h, l, s]: RGB): RGB {
  if (s === 0) return [l, l, l];
  const m2 = l <= 0.5 ? l * (1 + s) : l + s - l * s, m1 = 2 * l - m2;
  const v = (hue: number) => {
    hue = mod1(hue);
    return hue < 1 / 6 ? m1 + (m2 - m1) * hue * 6 : hue < 0.5 ? m2 : hue < 2 / 3 ? m1 + (m2 - m1) * (2 / 3 - hue) * 6 : m1;
  };
  return [v(h + 1 / 3), v(h), v(h - 1 / 3)];
}
const quantise = (c: RGB): RGB => c.map((v) => byte(v) / 255) as RGB;
const mixedRgb = (x: RGB, y: RGB, t: number) => quantise(x.map((v, i) => v + (y[i] - v) * t) as RGB);
const mixed = (a: string, b: string, t: number) => mixedRgb(rgb(a), rgb(b), t);

/** Lighter tones turn warm, darker ones cool, as the doll's own ramps do. */
function tone(base: RGB, dl: number, warm: number, sat = 1.4): RGB {
  let [h, l, s] = toHls(base);
  // Whites and greys keep their hue in shadow; pulled toward violet through red, they go pink.
  if (s < 0.2 && dl < 0) return quantise(fromHls([h, Math.max(0.03, l + dl), s]));
  // Cream and yellow would too: they stay on their own hue.
  if (dl < 0 && l > 0.6 && h > 0.05 && h < 0.2) warm *= 0.15;
  // Blue warmed toward gold goes through mint.
  if (dl > 0 && h > 0.4 && h < 0.75) warm *= 0.3;
  const target = dl > 0 ? 0.13 : 0.72;
  const d = mod1(target - h + 0.5) - 0.5;
  h = mod1(h + d * Math.min(1, Math.abs(dl) * 1.6) * warm);
  s = Math.max(0, Math.min(1, s * (dl > 0 ? 0.92 : 1 - dl * sat)));
  return quantise(fromHls([h, Math.max(0.03, Math.min(0.96, l + dl)), s]));
}

const FIXED: Record<string, string> = {
  E: "#fbf8f0", P: "#2c2034", I: "#eef0ec", i: "#aab0b6", K: "#646878", W: "#b8834e", x: "#744b34",
  "@": "#b8343a", "~": "#e2b24a", "%": "#c8443a", "&": "#e8a23a", $: "#6e9a3c",
};

function palette(a: CharacterAppearance, f: Fig) {
  const w = a.wearing;
  const p: Record<string, RGB> = {};
  for (const [k, v] of Object.entries(FIXED)) p[k] = rgb(v);
  const ramp = (base: RGB, letters: string, steps: number[], warm = 0.35, sat = 1.4) =>
    [...letters].forEach((ch, i) => (p[ch] = tone(base, steps[i], warm, sat)));
  const hairHex = w.hairDye ?? a.hairColor;
  const black = toHls(rgb(hairHex))[1] < 0.12;
  const hair = toHls(rgb(hairHex))[1] < 0.16 ? quantise(rgb(hairHex).map((v) => v * 0.75 + 0.3 * 0.25) as RGB) : rgb(hairHex);
  // Illness first shows as the blood leaving the face.
  const skin = a.ill === "pale" || a.ill === "pox" ? mixed(a.skin, "#b8bca0", 0.28) : a.ill === "fever" ? mixed(a.skin, "#e07860", 0.12) : rgb(a.skin);
  ramp(skin, "1SzZ", [0.07, 0, -0.09, -0.18], 0.3, 0.4);
  ramp(hair, "hHjJ", [0.19, 0.04, -0.06, -0.14], 0.5);
  // Black hair shines blue, as in ukiyo-e and most pixel art.
  if (black) Object.assign(p, { h: mixed(hairHex, "#8a94b8", 0.55), H: mixed(hairHex, "#4a5068", 0.4), j: mixed(hairHex, "#2a2c3c", 0.3) });
  const cloth = clothColours(w), sheen = fabricLight[w.material ?? "cotton"];
  ramp(rgb(cloth.top), "vcCDd", [0.05 + sheen * 0.55, 0.015, -0.07, -0.14 - sheen * 0.2, -0.24], 0.45);
  ramp(rgb(cloth.vest), "VXNg", [0.10, 0.02, -0.09, -0.19]);
  // Denim from raw indigo to stonewash, and black, picked as the doll picks it.
  const outfit = [...(w.color + w.trim)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 3);
  const lower = w.leggings === "jeans" ? ["#3f5f8f", "#2f4468", "#6f8fb4", "#3f5f8f", "#2c2e38"][(outfit + 4) % 5] : w.lowerColor || w.color;
  ramp(rgb(lower), "lLmn", [0.11, 0.02, -0.1, -0.21], 0.5);
  ramp(rgb(w.trim || w.color), "tTr", [0.09, 0, -0.1]);
  ramp(rgb(w.innerColor || "#ded0b0"), "qQp", [0.06, 0, -0.1]);
  ramp(rgb(w.headColor || w.color), "yYw9", [0.08, 0, -0.12, -0.24]);
  ramp(rgb(f.apron ?? "#e6dcc4"), "aAB", [0.05, -0.02, -0.14]);
  ramp(rgb(f.belt), "kuU", [0.08, 0, -0.1]);

  // Quilted armour is undyed cotton or linen; the rest is the metal or lacquer it was made of.
  ramp(rgb(w.armour === "quilted" ? "#d9cfb2" : w.armourColor ?? "#8e959c"), "5678", [0.14, 0.03, -0.1, -0.22], 0.3, 0.6);
  p.e = rgb(irisOf(a));
  // A light eye's pupil takes the iris colour too, or one pixel of it is lost beside the white.
  if (toHls(p.e)[1] > 0.3) p.P = mixedRgb(p.e, p.P, 0.45);
  p.E = mixedRgb(skin, rgb("#fbf8ed"), 0.86);
  p["("] = mixedRgb(skin, p.j, 0.65);
  // A pale face needs more red and more depth in the mouth for it to show at all.
  const pale = Math.max(0, toHls(skin)[1] - 0.6);
  p.M = LIP_PAINT[w.makeup ?? ""] ? rgb(LIP_PAINT[w.makeup!]) : tone(mixed(a.skin, "#a04850", 0.35 + pale * 0.6), -0.12 - pale * 0.2, 0, 0.2);
  p[":"] = mixedRgb(skin, p.M, 0.46);
  const ad = a.adornment;
  p["^"] = rgb(ad?.markColor ?? (ad?.markStyle === "paint" ? "#b8352c" : "#2a3550"));
  p["*"] = rgb({ gold: "#d9a441", silver: "#c8ccd4", copper: "#c07040", bone: "#e8dcc0", shell: "#f0e0d0", jet: "#34303c" }[ad?.metal ?? "gold"] ?? "#d9a441");
  p["!"] = mixed(a.skin, "#ecd9a0", 0.7);
  p[";"] = mixedRgb(skin, rgb("#221924"), 0.56);
  p.b = tone(rgb(a.skin), -0.3, 0.3);
  p.R = tone(mixed(a.skin, "#e8706a", a.ill === "fever" ? 0.5 : a.ill === "pox" ? 0.45 : 0.28), a.ill === "pox" ? -0.08 : 0, 0);
  p["+"] = mixed(a.skin, "#cf4a58", 0.6);
  // The scene's light, as the doll's ramps take it: shadows lean to its cool,
  // lit tones to its warm, and at night the steps close up toward the middle.
  const { warm, cool, contrast } = spriteLight();
  const darker = new Set("zZjJCDdmnrQpwBUgb78"), lighter = new Set("1hvltqyak5");
  const lit = (c: RGB, k: string) => {
    let out = darker.has(k) ? mixedRgb(c, rgb(cool), 0.12) : lighter.has(k) ? mixedRgb(c, rgb(warm), 0.1) : c;
    if (contrast < 1) out = mixedRgb(out, mixedRgb(out, rgb(cool), 0.25), 1 - contrast);
    return out;
  };
  const out: Record<string, number[]> = {};
  for (const [k, c] of Object.entries(p)) out[k] = lit(c, k).map(byte);
  out.OUTLINE = mixedRgb(rgb("#2a1c26"), rgb(cool), 0.15 * (2 - contrast)).map(byte);
  return out;
}

// ---- a small RGBA image

const FW = 80;
class Img {
  d: Uint8ClampedArray<ArrayBuffer>;
  constructor(public w = FW, public h = FW, data?: Uint8ClampedArray) {
    this.d = data ? new Uint8ClampedArray(data) : new Uint8ClampedArray(w * h * 4);
  }
  in(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  alpha(x: number, y: number) {
    return this.in(x, y) ? this.d[(y * this.w + x) * 4 + 3] : 0;
  }
  get(x: number, y: number) {
    const o = (y * this.w + x) * 4;
    return [this.d[o], this.d[o + 1], this.d[o + 2], this.d[o + 3]];
  }
  set(x: number, y: number, c: readonly number[]) {
    if (!this.in(x, y)) return;
    const o = (y * this.w + x) * 4;
    this.d[o] = c[0]; this.d[o + 1] = c[1]; this.d[o + 2] = c[2]; this.d[o + 3] = c[3] ?? 255;
  }
  clear(x: number, y: number) {
    if (this.in(x, y)) this.d[(y * this.w + x) * 4 + 3] = 0;
  }
  clone() {
    return new Img(this.w, this.h, this.d);
  }
  /** Source-over, with the other image's corner at (dx, dy). */
  over(o: Img, dx = 0, dy = 0) {
    for (let y = 0; y < o.h; y++)
      for (let x = 0; x < o.w; x++) {
        const [r, g, b, a] = o.get(x, y);
        if (!a || !this.in(x + dx, y + dy)) continue;
        if (a === 255) { this.set(x + dx, y + dy, [r, g, b, 255]); continue; }
        const [R, G2, B, A] = this.get(x + dx, y + dy), t = a / 255, out = t + (A / 255) * (1 - t);
        const blend = (s: number, d: number) => (s * t + (d * A / 255) * (1 - t)) / out;
        this.set(x + dx, y + dy, [blend(r, R), blend(g, G2), blend(b, B), out * 255]);
      }
  }
}

/** Selective outline: each edge takes a deep shade of what it bounds, darker below and on the right. */
function outline(img: Img, OUTLINE: readonly number[], inked?: Img) {
  const src = img.clone();
  const own = (x: number, y: number) => {
    if (!src.alpha(x, y)) return false;
    if (!inked?.alpha(x, y)) return true;
    const o = (y * src.w + x) * 4;
    return [0, 1, 2].some((i) => src.d[o + i] !== inked.d[o + i]);
  };
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      if (src.alpha(x, y)) continue;
      const ns = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).filter(([dx, dy]) => own(x + dx, y + dy));
      if (!ns.length) continue;
      const lit = ns.some(([dx, dy]) => dx === 1 || dy === 1) && !ns.some(([dx, dy]) => dx === -1 || dy === -1);
      const avg = [0, 1, 2].map((i) => ns.reduce((s, [dx, dy]) => s + src.get(x + dx, y + dy)[i], 0) / ns.length);
      const k = lit ? 0.46 : 0.2;
      img.set(x, y, [
        Math.trunc(OUTLINE[0] * (1 - k) + avg[0] * k * 0.9),
        Math.trunc(OUTLINE[1] * (1 - k) + avg[1] * k * 0.85),
        Math.trunc(OUTLINE[2] * (1 - k) + avg[2] * k),
      ]);
    }
}

function pts(a: P3, b: P3) {
  const n = Math.max(1, round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const p: [number, number] = [round(a[0] + ((b[0] - a[0]) * i) / n), round(a[1] + ((b[1] - a[1]) * i) / n)];
    const last = out[out.length - 1];
    if (!last || last[0] !== p[0] || last[1] !== p[1]) out.push(p);
  }
  return out;
}

const STRIPE: Record<string, string> = { v: "t", c: "t", C: "T", D: "r", d: "r" };
const NO_APRON: Record<string, string> = { a: "c", A: "C", B: "D" };
function trimFill(pattern: string | undefined, x: number, y: number) {
  if (pattern === "cross-stitch") return (x + y) % 2 ? "t" : "r";
  if (pattern === "step") return x % 4 < 2 ? "q" : "T";
  if (pattern === "diamond") return x % 3 === 1 ? "t" : "T";
  if (pattern === "dots") return x % 3 === 1 ? "q" : "T";
  return "T";
}

const BARE: Record<string, string> = {
  v: "1", c: "S", a: "S", A: "S", B: "S", C: "S", D: "z", d: "Z", t: "1", T: "S", r: "z", q: "S", Q: "S", p: "z", w: "z", L: "S", l: "1", "=": "S", "~": "S",
};
const LOWER: Record<string, string> = { v: "l", c: "l", a: "l", C: "L", A: "L", B: "m", D: "m", d: "n", t: "l", T: "L", r: "m", "=": "L", "~": "L" };

class Painter {
  pal: Record<string, number[]>;
  pattern?: string;
  stripes: boolean;
  rig!: HybridRig;
  constructor(public a: CharacterAppearance, public f: Fig) {
    this.pal = palette(a, f);
    // A tear.
    this.pal.$ = [150, 205, 240, 255];
    this.pattern = a.wearing.trimPattern;
    this.stripes = a.wearing.motif === "stripes";
  }

  stamp(img: Img, g: readonly string[], x0: number, y0: number, mirror = false, tr?: Record<string, string>, band = false) {
    const w = Math.max(0, ...g.map((r) => r.length));
    g.forEach((r, y) => {
      let row = r.padEnd(w, ".");
      if (mirror) row = [...row].reverse().join("");
      [...row].forEach((c, x) => {
        let ch = tr?.[c] ?? c;
        if (ch === "." || ch === " ") return;
        const X = x0 + x, Y = y0 + y;
        if (ch === "=") ch = trimFill(this.pattern, X, Y);
        else if (band && this.stripes && Math.floor(Y / 2) % 3 === 0) ch = STRIPE[ch] ?? ch;
        if (this.pal[ch]) img.set(X, Y, this.pal[ch]);
      });
    });
  }

  limb(img: Img, a: P3, b: P3, ramp: string) {
    const vertical = Math.abs(b[1] - a[1]) >= Math.abs(b[0] - a[0]);
    const lo = -Math.floor(ramp.length / 2);
    for (const [x, y] of pts(a, b))
      [...ramp].forEach((ch, i) => {
        if (ch === ".") return;
        const k = lo + i;
        if (vertical) img.set(x + k, y, this.pal[ch]);
        else img.set(x, y + k, this.pal[ch]);
      });
  }

  /** Draws on its own layer, then shades what it covers beside and below it, so a limb reads over cloth of its own colour. */
  lined(img: Img, draw: (layer: Img) => void) {
    const layer = new Img();
    draw(layer);
    const ink = this.pal.OUTLINE;
    for (let y = 0; y < FW; y++)
      for (let x = 0; x < FW; x++) {
        if (layer.alpha(x, y) || !img.alpha(x, y)) continue;
        if (![[1, 0], [-1, 0], [0, -1]].some(([dx, dy]) => layer.alpha(x + dx, y + dy))) continue;
        const c = img.get(x, y);
        img.set(x, y, [0, 1, 2].map((i) => Math.round(c[i] * 0.5 + ink[i] * 0.5)));
      }
    img.over(layer);
  }

  arm(layer: Img, a: Limb, far: boolean, backView: boolean, empty = false, grip = false) {
    const w = this.a.wearing;
    const jacket = jacketSleeves(w);
    const sl = jacket ? "fitted" : this.f.sleeves;
    // The edge toward the body is in its shadow, the outer edge catches the light.
    const outer = a.root[0] >= this.rig.cTop ? 1 : -1;
    const cloth = jacket ? far ? "Ngg" : outer > 0 ? "gNX" : "VXN" : far ? "Cdd" : outer > 0 ? "DCc" : "cCD";
    if (empty) {
      const { root } = a;
      this.limb(layer, root, [root[0], root[1] + 7], cloth);
      return;
    }
    const skin = far ? "zZZ" : outer > 0 ? "zS1" : "1Sz";
    const { root, mid, end } = a;
    const cuff = [mid[0] + (end[0] - mid[0]) * 0.72, mid[1] + (end[1] - mid[1]) * 0.72];
    // A hand lifted to the shoulder or above: the arm leaves a rounded shoulder, and a slanting stretch of it is drawn a
    // pixel wider, since three across a diagonal is two thick.
    const lifted = !far && end[1] < root[1] + 2;
    const limb = (p: P3, q: P3, ramp: string) => {
      const dx = Math.abs(q[0] - p[0]), dy = Math.abs(q[1] - p[1]);
      this.limb(layer, p, q, lifted && Math.min(dx, dy) > Math.max(dx, dy) * 0.45 ? ramp[0] + ramp[1] + ramp.slice(1) : ramp);
    };
    if (lifted) for (const dx of [-1, 0, 1]) for (const dy of [0, 1]) layer.set(round(root[0]) + dx, round(root[1]) + dy, this.pal[(sl === "bare" ? skin : cloth)[1]]);
    if (sl === "bare") {
      limb(root, mid, skin); limb(mid, end, skin);
    } else if (sl === "short") {
      const elbow = [root[0] + (mid[0] - root[0]) * 0.85, root[1] + (mid[1] - root[1]) * 0.85];
      limb(root, elbow, cloth);
      limb(mid, end, skin);
      limb(elbow, mid, far ? "Qpp" : "qQp");
    } else if (sl === "loose") {
      limb(root, mid, cloth);
      limb(mid, cuff, cloth);
      this.sleeveBag(layer, mid, cuff, far);
    } else {
      limb(root, mid, cloth);
      limb(mid, cuff, cloth);
      limb(cuff, end, jacket ? far ? "Ngg" : "XNg" : far ? "rrr" : "tTr");
    }
    // Two strokes meeting at an angle can leave a lone pixel out at the elbow.
    const [ex, ey] = [round(mid[0]), round(mid[1])];
    for (let y = ey - 2; y <= ey + 2; y++) for (let x = ex - 3; x <= ex + 3; x++)
      if (layer.alpha(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => layer.alpha(x + dx, y + dy)).length < 2) layer.clear(x, y);
    this.hand(layer, end, mid, far || backView, grip);
  }

  /** A feeling drawn large on the face: the eyes and brows redrawn and the mouth opened or set.
   * glee: eyes shut in a line, brows up, mouth wide. wail: eyes screwed shut, tears, mouth wide. glare: brows
   * slanted down to the nose, teeth. agape: whites all round a small pupil, brows up, mouth a hole.
   * blush: eyes shut, red under them. glum: brows slanted up to the nose, mouth turned down. */
  feeling(face: string[][], kind: string) {
    const r = face.findIndex((row) => row.includes("P")), m = face.findIndex((row) => row.includes("M"));
    if (r < 1 || m < 0 || !["glee", "wail", "glare", "agape", "blush", "glum"].includes(kind)) return false;
    const mx = face[m].flatMap((ch, x) => (ch === "M" ? [x] : []));
    const mid = (mx[0] + mx[mx.length - 1]) / 2;
    const runs: [number, number][] = [];
    face[r].forEach((ch, x) => {
      if (!"PEe".includes(ch)) return;
      const last = runs[runs.length - 1];
      if (last && last[1] === x - 1) last[1] = x;
      else runs.push([x, x]);
    });
    const set = (y: number, x: number, ch: string) => {
      if (face[y]?.[x] && face[y][x] !== ".") face[y][x] = ch;
    };
    for (const [a, b] of runs) {
      for (let y = r - 2; y <= r + 1; y++) for (let x = a - 1; x <= b + 1; x++) if ("(jJEPe".includes(face[y]?.[x] ?? ".")) face[y][x] = "S";
      // Toward the nose, and away from it.
      const inn = Math.abs(a - mid) <= Math.abs(b - mid) ? a : b, out = inn === a ? b : a;
      if (kind === "glee" || kind === "blush") {
        set(r, a, "P"); set(r, b, "P");
        if (kind === "glee") { set(r - 2, a, "j"); set(r - 2, b, "j"); }
        else { set(r + 2, a, "R"); set(r + 2, b, "R"); set(r + 1, out, "R"); }
      } else if (kind === "wail") {
        set(r, inn, "P"); set(r - 1, out, "P");
        set(r + 1, out, "$"); set(r + 2, out, "$");
      } else if (kind === "glare") {
        set(r - 2, out, "J"); set(r - 1, inn, "J"); set(r - 1, out, "S");
        set(r, inn, "P"); set(r, out, "E");
      } else if (kind === "agape") {
        set(r - 2, a, "j"); set(r - 2, b, "j");
        set(r - 1, a, "E"); set(r - 1, b, "E"); set(r, out, "E"); set(r, inn, "P"); set(r + 1, a, "E"); set(r + 1, b, "E");
      } else {
        set(r - 2, inn, "j"); set(r - 1, out, "j");
        set(r, inn, "P"); set(r, out, "E"); set(r + 1, inn, "e");
      }
    }
    const [x0, x1] = [mx[0], mx[mx.length - 1]];
    if (kind === "glee" || kind === "wail") {
      for (let x = x0 - 1; x <= x1 + 1; x++) set(m, x, "P");
      for (let x = x0; x <= x1; x++) set(m + 1, x, kind === "glee" ? "R" : "P");
    } else if (kind === "glare") {
      set(m, x0 - 1, "P"); set(m, x1 + 1, "P");
      for (let x = x0; x <= x1; x++) set(m, x, "E");
    } else if (kind === "agape") {
      for (let x = x0; x <= x1; x++) { set(m, x, "P"); set(m + 1, x, "P"); }
    } else if (kind === "glum") {
      for (let x = x0; x <= x1; x++) set(m, x, "P");
      set(m + 1, x0 - 1, "P"); set(m + 1, x1 + 1, "P");
    }
    return true;
  }

  /** Arms folded or hugged across the chest: the upper arms down the sides, the forearms one band over the other with a
   * seam where they cross, and a hand showing at each end. Hugged, the band rises to the shoulders at either end. */
  crossedArms(layer: Img, hug: boolean, backView: boolean) {
    const { view: v, sx, arms } = this.rig;
    const jacket = jacketSleeves(this.a.wearing), sl = jacket ? "fitted" : this.f.sleeves;
    const [A, lit, dark] = sl === "bare" || sl === "short" ? ["S", "1", "z"] : jacket ? ["N", "X", "g"] : ["C", "c", "D"];
    const upper = sl === "bare" ? ["S", "1", "z"] : jacket ? ["N", "X", "g"] : ["C", "c", "D"];
    const y = round(this.rig.shoulderY) + (hug ? 2 : 3);
    const put = (x: number, yy: number, ch: string) => layer.set(x, yy, this.pal[ch]);
    const xs = arms.map((a) => round(a.root[0]));
    for (const x of v === "side" ? [xs[this.rig.near]] : xs) {
      const out = x >= this.rig.cTop ? 1 : -1;
      for (let yy = round(this.rig.shoulderY) + 1; yy <= y + (backView ? 2 : 0); yy++)
        [dark, upper[0], upper[1]].forEach((ch, k) => put(x + (k - 1) * out, yy, ch));
    }
    if (backView) return;
    const [x0, x1] = v === "side"
      ? [xs[this.rig.near] - (sx > 0 ? 1 : 4), xs[this.rig.near] + (sx > 0 ? 4 : 1)]
      : [Math.min(...xs) - (hug ? 0 : 1), Math.max(...xs) + (hug ? 0 : 1)];
    const mid = (x0 + x1) / 2;
    for (let x = x0; x <= x1; x++) {
      const lift = hug && Math.abs(x - mid) > 2.5 ? -1 : 0;
      put(x, y + lift, x === x0 || x === x1 ? A : lit);
      put(x, y + 1 + lift, A);
      put(x, y + 2 + lift, x === x0 || x === x1 ? dark : A);
    }
    if (v === "side") {
      const tip = sx > 0 ? x1 : x0;
      put(tip, y + 1, "S"); put(tip, y + 2, "z");
      return;
    }
    // One forearm over the other, and each hand on the opposite arm.
    const m = round(mid);
    put(m, y + 1, dark); put(m + 1, y + 2, dark);
    const up = hug ? -1 : 0;
    put(x0, y + 1 + up, "S"); put(x0 + 1, y + 1 + up, "S"); put(x0, y + 2 + up, "z");
    put(x1, y + 2 + up, "S"); put(x1 - 1, y + 2 + up, "S"); put(x1, y + 1 + up, "1");
  }

  /** A fist round what it holds, an open hand raised, the edge of a hanging hand side on, or the hand at rest. */
  hand(layer: Img, end: P3, mid: P3, away: boolean, grip: boolean) {
    const v = this.rig.view, x = round(end[0]), y = round(end[1]);
    const palm = this.rig.palm;
    if (palm && !grip && end === this.rig.arms[this.rig.palmIndex].end) {
      const right = this.rig.sx > 0;
      this.stamp(layer, palm === "receive" ? ["S...", "1SS1", ".zz."] : [".1S.", "SSz.", ".z.."], x - (right ? 0 : 3), y - 1, !right);
      return;
    }
    const raised = end[1] < mid[1] - 1;
    if (grip) this.stamp(layer, away ? G.HAND_BACK : G.FIST, x - 1, y);
    else if (raised && !away) this.stamp(layer, G.HAND_OPEN, x - 1, y - 1);
    else if (v === "side") this.stamp(layer, G.HAND_SIDE, x - (this.rig.sx > 0 ? 0 : 1), y, this.rig.sx < 0);
    else this.stamp(layer, away ? G.HAND_BACK : G.HAND, x - 1, y);
  }

  /** A wide sleeve hangs as a bag under the forearm and trails the swing by a pixel. */
  sleeveBag(layer: Img, mid: P3, cuff: P3, far: boolean) {
    const v = this.rig.view;
    const out = cuff[0] >= this.rig.cTop ? 1 : -1;
    const swing = cuff[0] - mid[0];
    const lag = Math.abs(swing) < 1.2 ? 0 : swing > 0 ? -1 : 1;
    let [x0, x1] = [round(mid[0]), round(cuff[0])].sort((p, q) => p - q);
    if (v === "front" || v === "back") {
      if (out > 0) x1 += 2;
      else x0 -= 2;
    } else {
      x0 -= 1; x1 += 1;
    }
    const top = round(mid[1]) + 1, bottom = round(Math.max(mid[1], cuff[1])) + (v === "front" || v === "back" ? 3 : 2);
    for (let y = top; y <= bottom; y++) {
      const d = y >= bottom - 1 ? lag : 0;
      for (let x = x0 + d; x <= x1 + d; x++) {
        if (y === bottom && (x === x0 + d || x === x1 + d)) continue;
        const edge = x === (out > 0 ? x1 + d : x0 + d), inner = x === (out > 0 ? x0 + d : x1 + d);
        const ch = far ? "d" : y === bottom ? "d" : edge || y === bottom - 1 ? "D" : inner ? "c" : "C";
        layer.set(x, y, this.pal[ch]);
      }
    }
    if (!far) layer.set(round(cuff[0]), round(cuff[1]), this.pal.q);
  }

  figure(rig: HybridRig, ahead: Img, abehind?: Img, mid?: Img) {
    const f = this.f;
    this.rig = rig;
    const { view: v, sx } = rig;
    const mir = sx < 0 && (v === "q" || v === "side" || v === "bq");
    const backView = v === "back" || v === "bq";
    const im = new Img();
    const collar = round(rig.shoulderY) - 1;
    const z = (i: number) => rig.arms[i].end[2] + rig.arms[i].mid[2] * 0.5;
    const arms = [0, 1].sort((p, q) => z(p) - z(q));
    // Seen from behind, only a hand reaching back toward the viewer is over the body; arms at the sides go under it.
    const behind = (i: number) => z(i) < (v === "back" ? 1.2 : -1.2);
    const legs = [0, 1].sort((p, q) => rig.legs[p].end[2] + rig.legs[p].mid[2] - (rig.legs[q].end[2] + rig.legs[q].mid[2]));
    const flip = (g: readonly string[], anc: number) => (mir ? Math.max(...g.map((r) => r.length)) - 1 - anc : anc);
    const apron = f.apron ? undefined : NO_APRON;

    const folded = !!rig.folded;
    // The garment's rows, cut to its length: the hem band and the shadow under it move up with the cut.
    const [g0, anc0] = fit(G.GARMENTS[f.garment][v]!, v, (rig.wide ?? 0) + (f.garment === "boubou" && this.a.wearing.cut === "full" ? 1 : 0));
    let g = g0;
    const hipRow = round(rig.hipY) - collar;
    const rowAt = (drop: number) => hipRow + Math.max(1, round(drop * (rig.groundY - rig.hipY)));
    if (f.drop !== undefined) {
      const last = rowAt(f.drop);
      const band = g0.findIndex((row) => row.includes("="));
      const tail = f.drop < 0.3 || band < 0 ? [g0[band < 0 ? g0.length - 1 : band + 1]] : g0.slice(band, band + 2);
      if (last < g0.length - 1) g = [...g0.slice(0, last + 1 - tail.length), ...tail];
    }
    const long = (f.drop ?? 1) > 0.6 || f.skirt;
    const short = (f.drop ?? 1) < 0.3;
    const leg = (i: number, far: boolean) => {
      const l = rig.legs[i];
      const skin = far ? "zZZ" : "1Sz";
      const cloth = f.wide ? (far ? "LLmn" : "lLLm") : far ? "Lmn" : "lLm";
      const upper = f.legs === "bare" ? skin : cloth;
      const lower = f.legs === "bare" || f.legs === "shorts" ? skin : f.legs === "breeches" ? (far ? "Qpp" : "qQp") : cloth;
      if (f.peg && i === 0) {
        this.limb(im, long ? l.mid : l.root, l.mid, upper);
        this.limb(im, l.mid, [l.end[0], l.end[1] + 1], "Wx");
        return;
      }
      if (folded) {
        const lap = short ? upper : far ? "CDDd" : "vcCD";
        this.limb(im, [rig.cHip + (l.root[0] - rig.cHip) * 0.6, l.root[1]], l.mid, lap);
        this.limb(im, l.mid, [l.end[0], l.end[1] + (long ? 0 : 1)], long ? lap : lower);
      } else {
        this.limb(im, long ? l.mid : l.root, l.mid, upper);
        this.limb(im, l.mid, [l.end[0], l.end[1] + 1], lower);
      }
      im.over(new Img(FW, FW, rig.feet[i]));
    };
    const farLeg = (n: number) => n === 0 && v !== "front" && v !== "back";
    legs.forEach((i, n) => (!folded || farLeg(n) || backView) && leg(i, farLeg(n)));

    const crossed = rig.crossed && !rig.grip?.some(Boolean) && !f.emptySleeve ? rig.crossed : 0;
    for (const i of arms) if (behind(i) && !crossed) this.arm(im, rig.arms[i], true, backView, f.emptySleeve && i === 0, rig.grip?.[i]);
    if (abehind) im.over(abehind);
    const near = crossed ? [] : arms.filter((i) => !behind(i));
    const raised = (i: number) => rig.arms[i].end[1] < rig.shoulderY - 3;

    if (f.skirt && !folded && G.SKIRT[v]) {
      const [g, anc] = fit(G.SKIRT[v]!, v, rig.wide ?? 0);
      this.stamp(im, g, round(rig.cHip) - flip(g, anc), round(rig.hipY) - 1, mir);
      this.flare(im, round(rig.hipY) - 1 + g.length - 3, 2, "end");
    }
    // An arm under the garment still comes out over it, and over the head, when it is raised.
    if (f.armsUnder) for (const i of near) if (!raised(i)) this.lined(im, (L) => this.arm(L, rig.arms[i], false, backView, f.emptySleeve && i === 0, rig.grip?.[i]));
    const width = Math.max(...g.map((r) => r.length));
    const anc = mir ? width - 1 - anc0 : anc0;
    const lag = Math.abs(rig.sway) < 0.6 ? 0 : (rig.sway > 0 ? -1 : 1) * (v === "front" || v === "back" ? 1 : -sx);
    const armour = this.a.wearing.armour;
    const plate = armour && armour !== "none" ? round(rig.hipY) - collar + (armour === "mail" || armour === "lamellar" ? 3 : armour === "quilted" ? 2 : 0) : -1;
    const cloth = this.cloth(lit(g, mir, hipRow), anc0, v, plate, hipRow, f.wrap ? hipRow + 1 : 99);
    cloth.forEach((row, r) => {
      if (folded && collar + r > round(rig.hipY) + 1) return;
      const k = Math.min(1, r / 10);
      // A long hem trails the sway, the last row furthest, and further at a run.
      const trail = !long || r < g.length - 3 ? 0 : r === g.length - 1 && Math.abs(rig.sway) >= 1.2 ? lag * 2 : lag;
      const cx = round(rig.cTop + (rig.cHip - rig.cTop) * k) + trail;
      this.stamp(im, [row.padEnd(width, ".")], cx - anc, collar + r, mir, apron, f.garment !== "quechquemitl");
    });
    if (folded) {
      legs.forEach((i, n) => !farLeg(n) && !backView && leg(i, false));
      if (v === "front") this.lap(im);
    }
    else this.folds(im, collar + g.length - 2);
    if (f.armsUnder)
      for (const i of near) {
        if (raised(i)) continue;
        const e = rig.arms[i].end;
        this.stamp(im, backView ? G.HAND_BACK : G.HAND, round(e[0]) - 1, round(e[1]));
      }
    if (f.garment !== "quechquemitl" && !folded && !short) this.flare(im, collar + g.length - 3, 2, long ? "end" : "mid");

    if (f.tail && G.TAIL[v]) {
      const [t, ta] = G.TAIL[v]!;
      this.stamp(im, t, round(rig.cTop) - flip(t, ta) + (v !== "side" ? 0 : mir ? 3 : -3), collar + 2 + round(rig.rise - rig.prevRise), mir);
    }
    if (f.bow && v !== "front") this.bow(im, collar);
    if (f.dagger && (v === "side" || v === "q" || v === "bq")) this.stamp(im, G.DAGGER, round(rig.cHip - sx * 4) - 1, round(rig.hipY) - 3);
    if (mid) im.over(mid);
    if (!f.armsUnder) for (const i of near) if (!raised(i)) this.lined(im, (L) => this.arm(L, rig.arms[i], false, backView, f.emptySleeve && i === 0, rig.grip?.[i]));
    if (crossed) this.lined(im, (L) => this.crossedArms(L, crossed === 2, backView));
    if (f.cowl && G.COWL[v]) {
      const [c, ca] = fit(G.COWL[v]!, v, rig.wide ?? 0);
      this.stamp(im, c, round(rig.cTop) - flip(c, ca), collar + 1, mir);
    }

    // Raised arms go over the head; everything else under it, each outlined on its own.
    const pre = im.clone();
    for (const i of near) if (raised(i)) this.lined(im, (L) => this.arm(L, rig.arms[i], false, backView, f.emptySleeve && i === 0, rig.grip?.[i]));
    const top = new Img();
    for (let i = 0; i < im.d.length; i += 4)
      if (im.d[i] !== pre.d[i] || im.d[i + 1] !== pre.d[i + 1] || im.d[i + 2] !== pre.d[i + 2] || im.d[i + 3] !== pre.d[i + 3])
        top.d.set(im.d.subarray(i, i + 4), i);
    // The doll's kit comes inked; only the body gets this outline.
    outline(pre, this.pal.OUTLINE, mid);
    outline(top, this.pal.OUTLINE);
    pre.over(ahead);
    pre.over(top);
    if (f.distaff) {
      const d = new Img();
      this.distaff(d);
      pre.over(d);
    }
    return pre;
  }

  /** The generated motif and the cloth's quality, worked into the drawn garment. */
  cloth(g: readonly string[], anc: number, v: View, plate = -1, hip = 99, wrap = 99) {
    const w = this.a.wearing, motif = w.motif ?? "plain", quality = w.quality ?? 0, armour = w.armour;
    const metal: Record<string, number> = { v: 0, c: 1, a: 1, C: 1, A: 1, D: 2, B: 2, d: 3 };
    const body = "vcCD", darker: Record<string, string> = { v: "c", c: "C", C: "D", D: "d" };
    const trim: Record<string, string> = { v: "t", c: "t", C: "T", D: "r", d: "r" };
    const square = v === "front" || v === "back";
    const hemWidth = this.f.garment === "wrap" && w.hem === "slanted" ? Math.max(1, ...g.map(row => row.length - 1)) : 0;
    const jacketBack = jacketSleeves(w) &&
      (w.garment === "shirt" || w.garment === "tee" || w.garment === "none") && (v === "back" || v === "bq");
    return g.map((row, r) => [...row].map((ch, x) => {
      const dx = x - anc, last = g.length - 1;
      const cut = this.f.cut;
      if (cut === "loin" && r > hip + 1) return Math.abs(dx) > 1 || r > hip + 5 ? "." : LOWER[ch] ?? ch;
      if (ch === ".") return ch;
      if (jacketBack && r <= hip) return dx < 0 ? "X" : "N";
      if (hemWidth) {
        const hem = last - Math.floor(3 * x / hemWidth);
        if (r > hem) return ".";
        if (r === hem) return r > wrap ? "m" : "D";
      }
      if (r > wrap) return LOWER[ch] ?? ch;
      if ((cut === "chest" || cut === "loin") && r <= hip + 1 && !"UuIik".includes(ch)) return BARE[ch] ?? ch;
      if (r <= plate && r >= 1 && ch in metal) {
        let k = metal[ch];
        if (r === plate) k = 3;
        else if (armour === "mail") k += (x + r) % 2;
        else if (armour === "lamellar") k += r % 2 === 0 || (x % 2 === 0 && r % 4 === 1) ? 1 : 0;
        else if (armour === "quilted") k += x % 2;
        else if (dx === 0 && v !== "side" && v !== "back") k = 0;
        return "5678"[Math.min(3, k)];
      }
      const belt = w.belt ?? "none";
      if (this.f.garment === "kimono") {
        if (r >= 7 && r <= 9 && "kuUr".includes(ch) && belt !== "obi") {
          if (belt !== "none" && (r === 8 || (belt === "wide" && r === 9)))
            return v === "front" && dx === 0 && belt === "leather" ? "i" : "u";
          return dx < 0 ? "c" : "C";
        }
        if (!this.f.apron && "aAB".includes(ch))
          ch = dx === Math.max(1, 4 - ((r - 9) >> 2)) && (v === "q" || v === "front") ? "D" : dx < 0 ? "c" : "C";
      }
      if (this.f.garment === "coat" && r >= 7 && r <= 11 && "tTr".includes(ch))
        return belt === "none" ? "c" : belt === "leather" ? dx === 0 && v === "front" ? "i" : "u" : ch;
      if (this.f.garment === "wrap" && r === hip && belt !== "none") return "u";
      if (this.f.garment === "boubou" && r > 2 && "qQpT".includes(ch))
        ch = w.front === "open" && (v === "front" || v === "q") ? ch === "q" ? "Q" : "D" : dx < 0 ? "c" : "C";
      if (ch === "=" && quality >= 2 && x % 3 === 1) return "~";
      if (!body.includes(ch)) return ch;
      if (motif === "plaid") return x % 4 === 0 && r % 4 === 2 ? "T" : x % 4 === 0 || r % 4 === 2 ? darker[ch] : ch;
      if ((motif === "clavi" || motif === "laticlave") && square && (Math.abs(dx) === 2 || (motif === "laticlave" && Math.abs(dx) === 3))) return trim[ch];
      if (motif === "yoke" && r <= 3) return trim[ch];
      if (motif === "placket" && v === "front" && dx === 0 && r <= 9) return r % 3 === 1 ? "p" : "q";
      if (motif === "collar" && v === "front" && r <= 1 && Math.abs(dx) <= 2) return "q";
      if (motif === "band" && (r === last - 2 || r === last - 3)) return trim[ch];
      if (motif === "stitch" && r === last - 1 && x % 2 === 0) return "q";
      if (r > hip && last - r > 1 && dx === -2 - Math.min(2, (r - hip) >> 2)) {
        if (w.material === "silk" && r < hip + 7) return "v";
        if ((w.material === "linen" || w.material === "ramie") && r < hip + 5) return "C";
      }
      if ((w.material === "wool" || w.material === "felt") && r > 3) {
        const fold = 1 + Math.min(2, Math.max(0, r - hip) >> 2);
        if (r > hip && r < last - 1 && (dx === fold || dx === fold + 1)) return dx === fold ? "C" : "D";
        if (ch === "v") return "c";
      }
      // Worn cloth: a patch in another stuff and a frayed hem.
      if (quality < 0 && r === 11 && (dx === -2 || dx === -3)) return "p";
      if (quality < 0 && r === last && x % 3 === 0) return ".";
      return ch;
    }).join(""));
  }

  folds(im: Img, hem: number) {
    const rig = this.rig;
    const rev = new Map<string, string>();
    for (const ch of "vcCDdlLmn") rev.set(this.pal[ch].join(), ch);
    const down: Record<string, string> = { v: "C", c: "D", C: "D", D: "d", l: "m", L: "m", m: "n" };
    const up: Record<string, string> = { C: "c", D: "C", c: "v", m: "L", L: "l" };
    const legs = rig.legs;
    const near = legs[1].mid[2] > legs[0].mid[2] ? 1 : 0;
    const at = (l: Limb, y: number) => {
      const p = [l.root, l.mid, l.end];
      for (let i = 0; i < 2; i++) {
        const a = p[i], b = p[i + 1];
        if (a[1] <= y && y <= b[1] && b[1] > a[1]) return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
      }
      return undefined;
    };
    const shift = (x: number, y: number, map: Record<string, string>) => {
      if (!im.alpha(x, y)) return;
      const ch = rev.get(im.get(x, y).slice(0, 3).join());
      if (ch && map[ch]) im.set(x, y, this.pal[map[ch]]);
    };
    const top = round(rig.hipY) + 2;
    for (let y = top; y < hem; y++) {
      const xs = legs.map((l) => at(l, y));
      if (xs[0] === undefined || xs[1] === undefined) continue;
      const gap = Math.abs(xs[0] - xs[1]);
      if (gap >= 1.5 && y > top) shift(round((xs[0] + xs[1]) / 2), y, down);
      if (gap >= 1.5 && Math.abs(y - legs[near].mid[1]) <= 1.5) shift(round(xs[near]!), y, up);
    }
  }

  /** Seen from the front, the thighs come straight at the viewer: one block of cloth from the hip to the knees. */
  lap(im: Img) {
    const { legs, hipY } = this.rig;
    const x0 = round(Math.min(legs[0].mid[0], legs[1].mid[0])) - 2, x1 = round(Math.max(legs[0].mid[0], legs[1].mid[0])) + 2;
    const y0 = round(hipY), y1 = Math.max(y0 + 1, round(Math.max(legs[0].mid[1], legs[1].mid[1])));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const ch = y === y1 ? "D" : x === x1 ? "D" : x === x0 || y === y0 ? "c" : (x - x0) % 4 === 2 && y > y0 + 1 ? "C" : "c";
        im.set(x, y, this.pal[ch]);
      }
  }

  /** Skirts swing out over a leg that has stepped past their edge. */
  flare(im: Img, y0: number, rows: number, joint: "mid" | "end") {
    const xs_ = [0, 1].map((i) => this.rig.legs[i][joint][0]);
    for (let y = y0; y < y0 + rows; y++) {
      const xs: number[] = [];
      for (let x = 0; x < FW; x++) if (im.alpha(x, y)) xs.push(x);
      if (!xs.length) continue;
      const lo = xs[0], hi = xs[xs.length - 1];
      if (Math.min(...xs_) < lo - 0.5) for (let x = Math.max(lo - 2, round(Math.min(...xs_))); x < lo; x++) im.set(x, y, im.get(lo, y));
      if (Math.max(...xs_) > hi + 0.5) for (let x = hi + 1; x < Math.min(hi + 3, round(Math.max(...xs_)) + 1); x++) im.set(x, y, im.get(hi, y));
    }
  }

  /** Apron strings or an obi tied at the back; the loose ends trail the step and the sway. */
  bow(im: Img, collar: number) {
    const rig = this.rig, { view: v, sx } = rig;
    const part = G.BOWS[this.f.bow!][v];
    if (!part) return;
    const [knot, tails] = part;
    const mir = sx < 0 && (v === "q" || v === "side" || v === "bq");
    const y = collar + 8;
    const lag = Math.max(-1, Math.min(1, round(rig.rise - rig.prevRise)));
    let drift = Math.abs(rig.sway) < 0.6 ? 0 : rig.sway > 0 ? -1 : 1;
    let x: number;
    if (v === "back") x = round(rig.cHip) - Math.floor(knot[0].length / 2);
    else {
      const back = sx > 0 ? -1 : 1;
      x = round(rig.cHip) + back * (v === "side" ? 5 : 3) - Math.floor(knot[0].length / 2);
      if (Math.abs(rig.rise - rig.prevRise) > 0) drift += back;
    }
    this.stamp(im, knot, x, y - 1, mir);
    this.stamp(im, tails, x + drift, y - 1 + knot.length + lag, mir);
  }

  /** Spinning on the move: a distaff of wool up past the shoulder in one hand, the spindle turning below the other. */
  distaff(layer: Img) {
    const { view: v, sx, arms, cTop } = this.rig;
    const [a0, a1] = arms;
    const [held, other] = (a0.end[0] - a1.end[0]) * (v !== "front" && v !== "back" ? sx : 1) > 0 ? [a0, a1] : [a1, a0];
    const e = held.end, o = other.end;
    const side = e[0] >= cTop ? 1 : -1;
    const x0 = round(e[0]) + side, y0 = round(e[1]) + 2, x1 = x0 + side * 3, y1 = y0 - 25;
    this.limb(layer, [x0, y0], [x1, y1], "Wx");
    this.stamp(layer, [".qq.", "qQQq", "qQQp", "qQQp", "qQQp", ".Qp."], x1 - 2, y1 - 5);
    this.stamp(layer, ["q", "q", "x", "WxW", ".x."], round(o[0]) - 1, round(o[1]) + 2);
  }

  /** The C head at the doll's size, placed on the rig and outlined on its own. */
  head(rig: HybridRig, parts: string[], hat?: Img) {
    const { view: v, sx } = rig.headTurn;
    const mir = sx < 0 && (v === "q" || v === "side" || v === "bq");
    const blank = () => [...Array(22)].map(() => Array<string>(20).fill("."));
    const face = blank(), hair = blank();
    const put = (g: string[][], rows: readonly string[], ox = 0, oy = 0) =>
      rows.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch !== "." && ch !== " " && x + ox >= 0 && x + ox < 20 && y + oy >= 0 && y + oy < 22) g[y + oy][x + ox] = ch;
      }));
    put(face, G.FACE[v] ?? [], 4, 5);
    const f = this.a.face;
    const visible = v !== "back" && v !== "bq";
    if (visible) {
      const jaw = headSpans({ a: this.a, view: v }).slice(-3);
      const low = this.a.head === "long" || this.a.head === "oval" || f?.chin === "long" ? 1 : 0;
      for (let i = 0; i < 3; i++) {
        const row = face[15 + low + i], [left, right] = jaw[i];
        const l = Math.max(4 + Math.round(left * 0.85), v === "q" ? face[14 + low + i].findIndex(c => c !== ".") : 0), r = 4 + Math.round(right * 0.85);
        for (let x = 0; x < 20; x++)
          if (x < l || x > r) row[x] = ".";
          else if (row[x] === "." || i === 2) row[x] = x === l || x === r || i === 2 ? "z" : "S";
      }
      if (v === "side") {
        face[13][16] = ".";
        // profileNose counts columns on the old 16-wide head; its column 13 is the first one past this face's edge.
        for (const [x, y] of profileNose(this.a)) face[11 + y][x + 3] = y === 3 ? "z" : "S";
      } else {
        // Seen from in front the nose is its shadow: one pixel, two across for a broad nose, two down for a long one.
        const x = v === "front" ? 10 : 12;
        if (f?.nose === "broad" || f?.nose === "flat" || f?.nose === "bulbous") face[13][x - 1] = "z";
        else if (f?.nose === "aquiline" || f?.nose === "hooked") face[12][x] = "z";
      }
      const light = v === "front" ? 8 : v === "q" ? 11 : 13;
      for (const [x, y] of [[light - 1, 13], [light, 13], [light + 2, 12]]) if (face[y][x] === "S") face[y][x] = "1";
      if (f?.detail === "lines" || f?.detail === "weathered") {
        face[13][light - 2] = "z";
        if (f.detail === "weathered" && face[14][light - 3] === "S") face[14][light - 3] = "z";
      } else if (rig.small && face[14][light - 1] === "S") face[14][light - 1] = "R";
      if (f?.detail === "freckles") {
        for (const x of v === "front" ? [6, 8, 13] : [light - 2, light]) if (face[14][x] === "S") face[14][x] = ":";
      }
      for (const [col, row] of scarPixels(this.a, v, sx)) {
        const x = col + 4, y = row + 5;
        if (face[y] && "1SzZM".includes(face[y][x])) face[y][x] = "R";
      }
      const skinAt = (x: number, y: number) => "1SzZR:".includes(face[y]?.[x] ?? ".");
      const dab = (x: number, y: number, ink: string) => { if (skinAt(x, y)) face[y][x] = ink; };
      const ink = this.a.adornment?.markStyle === "scar" ? "R" : "^";
      for (const [col, row] of markCells(this.a, v)) dab(col + (v === "front" ? 3 : 4), row + 5, ink);
      // The cheeks: the near one alone when the head is turned.
      const cheeks = v === "front" ? [[5, 1], [14, -1]] : [[light + 1, -1]];
      const paint = this.a.wearing.makeup;
      for (const [x, inward] of cheeks) {
        if (paint === "rouge") dab(x, 14, "+"), dab(x + inward, 14, "+");
        if (paint === "thanaka") for (const y of [13, 14]) dab(x, y, "!"), dab(x + inward, y, "!");
      }
      const worn = this.a.adornment;
      const lobes = v === "front" ? [4, 15] : v === "q" ? [6] : [7];
      const ear = worn?.ears && worn.ears !== "none" ? worn.ears : this.a.wearing.earrings ? "stud" : undefined;
      if (ear) for (const x of lobes) {
        dab(x, ear === "cuff" ? 12 : 13, "*");
        if (ear === "spool") dab(x, 12, "*");
        if (ear === "hoop" || ear === "drop") dab(x, 14, "*");
      }
      const bridge = v === "front" ? 10 : v === "q" ? 12 : 15;
      if (worn?.nose === "stud") dab(bridge + 1, 13, "*");
      if (worn?.nose === "ring") dab(bridge + 1, 14, "*");
      if (worn?.nose === "septum" || (worn?.nose === "pin" && v === "side")) dab(bridge, 14, "*");
      // The pin's two ends show either side of the nose; a full bar reads as bared teeth.
      else if (worn?.nose === "pin") dab(bridge - 1, 14, "*"), dab(bridge + 1, 14, "*");
    }
    const lenses: number[] = [];
    if (f && visible) {
      // Each eye is its pupil P on row 11 with the white beside it; the brow runs sit on row 10.
      const eyes = face[11].flatMap((ch, x) => (ch === "P" ? [[x, face[11][x - 1] === "E" ? x - 1 : x + 1]] : []));
      const brows = face[10].flatMap((ch, x) => (ch === "j" ? [x] : []));
      for (const y of [10, 11, 12]) face[y] = face[y].map((ch) => ("jEP".includes(ch) ? "S" : ch));
      const sp = f.eyeSpacing === "close" ? 1 : f.eyeSpacing === "wide" ? -1 : 0;
      const lidded = f.eyeShape === "narrow" || f.eyelid === "monolid";
      eyes.forEach(([p, w], i) => {
        // Spacing moves both eyes in front, only the far one on a turned head.
        const d = v === "front" ? (p < 10 ? sp : -sp) : v === "q" && i === 0 ? sp : 0;
        const gaze = mir ? -rig.gaze : rig.gaze;
        const P = (gaze < 0 ? Math.min(p, w) : gaze > 0 ? Math.max(p, w) : p) + d, W = P === w + d ? p + d : w + d;
        lenses.push(Math.min(P, W) - 1);
        // A narrow eye or monolid is a dark lid line over the white and iris; otherwise the white
        // beside the pupil, the iris below it, a taller white for large eyes and one row for small.
        if (lidded) [face[11][P], face[11][W], face[12][P], face[12][W]] = ["P", "P", "e", "E"];
        else {
          face[11][P] = "P";
          face[11][W] = f.eyeShape === "almond" && f.eyeSize === "large" ? "S" : "E";
          if (f.eyeSize !== "small") face[12][P] = "e";
          if (f.eyeSize === "large") face[12][W] = "E";
        }
        const [b0, b1] = [brows[2 * i] + d, brows[2 * i + 1] + d];
        const [inner, outer] = w > p ? [b0, b1] : [b1, b0];
        // A brow dark and close over the eye scowls, so only a heavy or a serious one sits there.
        const low = f.brows === "heavy" || (!rig.face && rig.mood === "serious"), ink = f.brows === "heavy" ? "J" : "(";
        face[low ? 10 : 9][inner] = ink;
        face[low ? 10 : 9][outer] = f.brows === "arched" ? "j" : ink;
        if (!rig.face && rig.mood === "concerned") {
          face[low ? 10 : 9][outer] = "S"; face[10][inner] = "S";
          face[9][inner] = face[10][outer] = "j";
        }
        if (f.brows === "heavy" && face[10][outer + (outer - inner)] === "S") face[10][outer + (outer - inner)] = "J";
      });
      if (v === "front" && this.a.browConnection === "joined") for (let x = brows[1] + sp; x < brows[2] - sp; x++) face[f.brows === "heavy" ? 10 : 9][x] = "j";
    }
    if (rig.blink) for (const y of [11, 12]) face[y] = face[y].map(ch => "PEe".includes(ch) ? y === 11 ? ";" : "S" : ch);
    if (visible && f) {
      const row = face[15];
      let end = row.length - 1;
      while (end > 0 && row[end] === ".") end--;
      const x = Math.min(end - 1, v === "front" ? 9 : v === "q" ? 13 : 14);
      for (let i = 0; i < row.length; i++) if (row[i] === "M") row[i] = "S";
      row[x] = "M";
      // In profile the line runs back from the lips, so the second pixel goes behind the first.
      if (f.mouth !== "narrow") row[v === "side" ? x - 1 : x + 1] = "M";
      if (f.mouth === "wide" && v !== "side") row[x - 1] = "M";
      if (f.mouth === "full" && !rig.face && face[16][x] !== ".") face[16][x] = ":";
      if (rig.face === "talk" && face[16][x] !== ".") face[16][x] = ":";
      const lip = this.a.adornment?.lip;
      if (lip && lip !== "none" && face[16][x] !== ".") {
        face[16][x] = "*";
        if (lip === "plate" && face[16][x + 1] !== ".") face[16][x + 1] = "*";
      }
    }
    const look: Record<string, Record<string, string>> = { talk: { M: ";" }, o: { M: "b" }, grit: { M: "E" }, squint: { E: "S" } };
    const swap = rig.face && look[rig.face];
    if (swap) for (const row of face) row.forEach((ch, x) => (row[x] = swap[ch] ?? ch));
    if (rig.face && !swap && visible) this.feeling(face, rig.face);
    const mouth = face.findIndex((row) => row.includes("M"));
    if (!rig.face && mouth > 0) {
      const xs = face[mouth].flatMap((ch, x) => (ch === "M" ? [x] : []));
      const left = xs[0] - 1, right = xs[xs.length - 1] + 1;
      const corner = (x: number, y: number, ink: string) => {
        if (["S", "z", "1", "R", ":"].includes(face[y][x])) face[y][x] = ink;
      };
      if (rig.mood === "soft" || rig.mood === "smile") {
        corner(v === "front" ? right : left, mouth - 1, "M");
        if (rig.mood === "smile") corner(v === "front" ? left : right, mouth - 1, ":");
      } else if (rig.mood === "concerned") corner(left, mouth + 1, ":");
      else if (rig.mood === "serious") for (const x of xs) face[mouth][x] = ";";
    }
    const eyes = face.findIndex((row) => row.includes("P"));
    if (this.a.ill === "fever" && eyes >= 0)
      face[eyes].forEach((ch, x) => {
        if (ch === "P" && face[eyes + 2]?.[x] === "S") face[eyes + 2][x] = "R";
      });
    if (this.a.ill === "pox")
      face.forEach((row, y) => row.forEach((ch, x) => {
        if (ch === "S" && y > 6 && (x * 7 + y * 5) % 9 === 0) row[x] = "R";
      }));
    const eyewear = this.a.wearing.eyewear;
    if (visible && eyewear && eyewear !== "none") {
      if (!lenses.length) lenses.push(...(v === "front" ? [5, 11] : v === "q" ? [8, 13] : [13]));
      const dark = eyewear === "sunglasses";
      for (const l of lenses) for (let y = 11; y <= 12; y++) for (let x = l; x <= l + 3; x++)
        if (dark || x === l || x === l + 3) face[y][x] = dark && !(y === 11 && x === l + 1) ? "P" : "K";
      if (lenses.length > 1) for (let x = lenses[0] + 4; x < lenses[1]; x++) face[11][x] = "K";
      if (v === "side") for (let x = lenses[0] - 3; x < lenses[0]; x++) face[11][x] = "K";
    }
    for (const part of parts) {
      const chin = part in G.CHINS;
      const laid = G.HEAD_OVERLAYS[part];
      // Between a hat and a bald man's fringe, bare skin seen from behind reads as a face with nothing on it.
      const drawn = part === "locs" ? "long" : part === "bald" && hat && !visible ? "cropped" : laid?.from ?? part;
      let rows = (chin ? G.CHINS : G.HEADS)[drawn]?.[v];
      const over = laid?.over[v];
      if (rows && over) {
        rows = [...rows];
        over[1].forEach((line, i) => {
          const y = over[0] + i;
          while (rows!.length <= y) rows!.push(".".repeat(20));
          rows![y] = [...line].map((ch, x) => (ch === " " ? rows![y][x] : ch)).join("");
        });
      }
      if (part === "locs" && rows) rows = rows.map((row, y) => [...row].map((ch, x) =>
        ch === "." || y < 7 ? ch : y >= 15 + x % 5 && x % 3 === 2 ? "." : x % 3 === 1 ? "j" : ch).join(""));
      // A kerchief binds the crown: no hair stands above or beside its cloth.
      if (part === "kerchief") rows?.forEach((row, y) => row.replace(/\./g, "").length > 7 && hair[y].fill("."));
      if (rows) put(chin ? face : hair, rows);
      if (visible && f && f.hairline !== "average" && ["cropped", "bun", "braid", "topknot", "long"].includes(part)) {
        const mid = v === "front" ? 9 : v === "q" ? 12 : 14;
        for (let x = mid - 3; x <= Math.min(mid + 3, 15); x++) {
          let y = 9;
          while (y > 5 && hair[y][x] === ".") y--;
          if (face[y][x] !== "S" || !["H", "j", "J", "h"].includes(hair[y][x])) continue;
          if (f.hairline === "high") hair[y][x] = ".";
          else if (y < 9 && face[y + 1][x] === "S" && (f.hairline === "low" || x === mid)) hair[y + 1][x] = "j";
        }
      }
    }
    const collar = round(rig.shoulderY) - 1;
    const y0 = collar - 15 - round(rig.headRise - rig.rise) + round(rig.nod);
    const x0 = round(rig.hx) - 10;
    const hw = this.a.wearing.headwear;
    // A crown hat is drawn for the doll's skull; two columns beside the centre are doubled so it spans the C head and its hair.
    if (hat && hides.top.has(hw) && !rig.small) {
      const src = hat, wide = new Img(src.w, src.h);
      // Seen from the side a feather stands at the centre, so the doubled columns move out to the brim.
      const in0 = v === "side" ? 4 : 1;
      for (let y = 0; y < src.h; y++)
        for (let x = 0; x < src.w; x++) {
          const from = x < x0 + 9 - in0 ? x + 1 : x > x0 + 10 + in0 ? x - 1 : x;
          if (src.alpha(from, y)) wide.set(x, y, src.get(from, y));
        }
      hat = wide;
    }
    // The hat's pixel over a cell of the head grid.
    const hatAt = (x: number, y: number) => !!hat?.alpha(x0 + (mir ? 19 - x : x), y0 + y);
    const under = Array<number>(20).fill(-1);
    if (hat) {
      for (let x = 0; x < 20; x++) for (let y = 0; y < 22; y++) if (hatAt(x, y)) under[x] = y;
      // Hair tucks under a hat that covers the crown: nothing shows above its edge, nor beside it above the edge's end.
      if (hides.top.has(hw) || hides.all.has(hw)) {
        const cols = under.flatMap((y, x) => (y >= 0 ? [x] : []));
        if (cols.length)
          for (let x = 0; x < 20; x++) {
            const edge = under[Math.max(cols[0], Math.min(cols[cols.length - 1], x))];
            for (let y = 0; y <= edge; y++) hair[y][x] = ".";
          }
      }
    }
    if (v === "back" || v === "bq") for (let y = 15; y < 22; y++) face[y].fill(".");
    const both = hair.map((row, y) => row.map((h, x) => (h !== "." ? h : face[y][x])));
    // The drawn J edge gives way to the shared outline, so the head has one line round it like the body.
    for (const g of [face, hair]) {
      const edge: [number, number][] = [];
      g.forEach((row, y) => row.forEach((ch, x) => {
        if (ch === "J" && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !(x + dx >= 0 && x + dx < 20 && y + dy >= 0 && y + dy < 22) || both[y + dy][x + dx] === "."))
          edge.push([x, y]);
      }));
      for (const [x, y] of edge) g[y][x] = ".";
    }
    // Seen from behind, a dark line where hair meets cheek reads as a stroke across the head.
    if (v === "bq")
      hair.forEach((row, y) => row.forEach((ch, x) => {
        if (ch === "J" && [-1, 1].some((d) => x + d >= 0 && x + d < 20 && face[y][x + d] !== "." && hair[y][x + d] === ".")) row[x] = "H";
      }));
    const fimg = new Img(20, 22), himg0 = new Img(20, 22);
    this.stamp(fimg, face.map((r) => r.join("")), 0, 0);
    this.stamp(himg0, hair.map((r) => r.join("")), 0, 0);
    let himg = himg0;
    // Loose ends below the jaw swing with the stride; anything above it stays put, or it opens a seam.
    if (Math.abs(rig.drift) >= 0.7 && parts.some((p) => ["long-band", "long", "locs", "crest", "braid", "braids", "headscarf", "bob", "hood", "veil", "wimple"].includes(p))) {
      himg = new Img(20, 22);
      const dx = Math.sign(rig.drift) * (mir ? -1 : 1);
      for (let y = 0; y < 22; y++)
        for (let x = 0; x < 20; x++) {
          const sxp = y >= 15 ? x - dx : x;
          if (sxp >= 0 && sxp < 20 && himg0.alpha(sxp, y)) himg.set(x, y, himg0.get(sxp, y));
        }
    }
    const head = fimg;
    head.over(himg);
    // A hat shades the face and hair under it, deeper under a brim; the eyes keep their whites.
    if (hat && v !== "back" && v !== "bq") {
      const shade = new Map([["S", "z"], ["1", "z"], ["h", "H"], ["H", "j"]].map(([from, to]) => [this.pal[from].join(), this.pal[to]]));
      const depth = brims[hw] ? 2 : 1;
      for (let x = 0; x < 20; x++)
        for (let d = 1; under[x] >= 0 && d <= depth && under[x] + d < 22; d++) {
          const to = head.alpha(x, under[x] + d) ? shade.get(head.get(x, under[x] + d).slice(0, 3).join()) : undefined;
          if (to) head.set(x, under[x] + d, to);
        }
    }
    const layer = new Img();
    // A child's head is two columns and a row smaller: the cheeks come in on a head seen square, the back of the
    // skull on one turned, and the forehead is a row shorter. The eyes and mouth keep their places.
    const square = v === "front" || v === "back";
    const col = (x: number) => (!rig.small ? x : square ? (x <= 5 ? x - 1 : x >= 15 ? x + 1 : x) : x <= 6 ? x - 2 : x === 7 ? 6 : x);
    const row = (y: number) => (rig.small && y <= 8 ? y - 1 : y);
    for (let y = 0; y < 22; y++)
      for (let x = 0; x < 20; x++) {
        const gx = col(x), gy = row(y);
        if (gx < 0 || gy < 0 || gx > 19) continue;
        if (head.alpha(gx, gy)) layer.set(x0 + (mir ? 19 - x : x), y0 + y, head.get(gx, gy));
      }
    if (hat) layer.over(hat);
    outline(layer, this.pal.OUTLINE, hat);
    return layer;
  }
}

/** A drawn garment let out or taken in for the build, a column or two at each side of every row; turned, half that, the belly first. */
function fit([g, anc]: readonly [readonly string[], number], v: View, wide: number): [readonly string[], number] {
  if (!wide) return [g, anc];
  const n = Math.abs(wide), square = v === "front" || v === "back", back = square ? n : n >> 1, front = square ? n : n - back;
  const rows = g.map((row) => {
    const l = row.search(/[^.]/), body = row.slice(l).replace(/\.+$/, ""), lead = ".".repeat(Math.max(0, l));
    // A neck or a point keeps its width.
    if (body.length < 7) return wide > 0 ? ".".repeat(back) + row : row.slice(back);
    return lead + (wide > 0 ? body.slice(0, 2) + body[1].repeat(back) + body.slice(2, -2) + body.at(-2)!.repeat(front) + body.slice(-2)
      : body.slice(0, 2) + body.slice(2 + back, body.length - 2 - front) + body.slice(-2));
  });
  return [rows, anc + (wide > 0 ? back : -back)];
}

/** Cloth is lit here, not in the drawings, so it falls from the upper left whichever way the figure faces: a lit
 * shoulder, a broad middle, a shaded side, one long fold below the hip and a dark hem. */
function lit(rows: readonly string[], mir: boolean, hip: number) {
  const last = rows.length - 1;
  return rows.map((row, y) => {
    const l = row.search(/[^.]/), span = row.replace(/\.+$/, "").length - 1 - l;
    return [...row].map((ch, x) => {
      if (!"vcCDd".includes(ch)) return ch;
      const t = (mir ? span - x + l : x - l) / Math.max(1, span), low = y > hip ? 0.06 : 0;
      let k = t < (y < 4 ? 0.3 : 0.14) && y <= hip + 1 ? 0 : t < 0.6 - low ? 1 : t < 0.86 - low ? 2 : 3;
      if (y > hip + 1 && y < last - 1 && Math.abs(t - 0.38 + (y - hip) * 0.012) * span < 0.5) k = 2;
      return "vcCDd"[y === last ? k + 1 : k];
    }).join("");
  });
}

/** Draws B or C into the frame. `head` and `behind` are the doll's own head
 * layers, used where the figure has no C head. */
export function drawHybrid(
  ctx: CanvasRenderingContext2D, a: CharacterAppearance, f: Fig, rig: HybridRig,
  head?: Uint8ClampedArray, behind?: Uint8ClampedArray, over?: Uint8ClampedArray, under?: Uint8ClampedArray, mid?: Uint8ClampedArray,
  hat?: Uint8ClampedArray,
) {
  const p = new Painter(a, f);
  const ahead = f.head ? p.head(rig, f.head, hat && new Img(FW, FW, hat)) : new Img(FW, FW, head);
  let out = p.figure(rig, ahead, f.head || !behind ? undefined : new Img(FW, FW, behind), mid && new Img(FW, FW, mid));
  if (over) out.over(new Img(FW, FW, over));
  // Motion lines and kit behind the body go under it.
  if (under) {
    const trail = new Img(FW, FW, under);
    trail.over(out);
    out = trail;
  }
  ctx.putImageData(new ImageData(out.d, FW, FW), 0, 0);
}
