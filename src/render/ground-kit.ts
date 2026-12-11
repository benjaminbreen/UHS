import type Phaser from "phaser";
import { cellHash as hash, valueNoise as noise } from "../core/noise";
import { groundStyle } from "./ground-style";

/** A ground-cover kit for turf, its plants and paths. Altitude, banks and ramps
 * stay with the contour renderer; a kit only colours their lips. */

export type Hex = string;

/** A drift of taller grass: a lighter patch whose top edge breaks into
 * blades and whose foot casts a thin shade, read from above at an angle. */
export type Drift = {
  tone: Hex;
  shade: Hex;
  coverage: number;
  scale: number;
  /** Tallest blade spike on the drift's top edge, in pixels. */
  blade: number;
  shadeDepth: number;
};

export type TuftForm = {
  weight: number;
  blades: number;
  height: number;
  /** Horizontal reach of the outermost blade tips, in pixels. */
  spread: number;
  /** 0 fans straight; 1 arches the outer blades over and down. */
  curl: number;
  /** Chance of a seed stalk standing out of the clump. */
  stalk: number;
};

/** How a season changes the kit as authored: multipliers on clump density,
 * clump height and flowers, and how far blades cure to straw. Most kits are
 * authored as high summer; summer-dry ones as their green season. */
export type SeasonShift = { density: number; height: number; flowers: number; cure: number };
export const kitSeasons = ["spring", "summer", "autumn", "winter"] as const;

export type GroundKit = {
  id: string;
  name: string;
  note: string;
  /** Where the kit grows: an ecology, `ecology:colourway`, or `vegetation:steppe`. */
  match: string[];
  /** Short open grass where people live: no clumps, few flowers. It begins
   * where the trodden field passes `clearAt`, behind a fringe of wild blades. */
  commons: { base: Hex; grainLight: Hex; clearAt: number; fringe: number; flowers: number };
  /** How hard foot traffic near doors, hearths and work spots thins plants. */
  wear: number;
  seasons: Record<(typeof kitSeasons)[number], SeasonShift>;
  turf: { base: Hex; grainDark: Hex; grainLight: Hex; grain: number; grainSize: number };
  drifts: Drift[];
  tufts: {
    heart: Hex;
    dark: Hex;
    mid: Hex;
    light: Hex;
    tip: Hex;
    seedHead: Hex;
    /** Cured blade colour for autumn, the dry season and winter. */
    straw: Hex;
    shadow: Hex;
    shadowAlpha: number;
    density: number;
    spacing: number;
    colony: number;
    colonyScale: number;
    forms: TuftForm[];
  };
  flowers: { petals: Hex[]; center: Hex; stem: Hex; density: number; cluster: number };
  /** Worn ground, darkest to lightest: contact edge, shoulder, tread, centre, grit. */
  soil: { edge: Hex; shoulder: Hex; tread: Hex; centre: Hex; grit: Hex };
};

type Rgb = number[];
/** How trodden the ground is at a world pixel, 0 wild to 1 bare, smooth across cells. */
type Trod = (wx: number, wy: number) => number;
type Pixel = { c: Rgb; a: number };
const rgb = (hex: Hex): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: Rgb, b: Rgb, t: number) => a.map((v, k) => Math.round(v + (b[k] - v) * t));

/** Colours resolved once per kit object; the lab replaces the object on every edit. */
type Resolved = {
  kit: GroundKit;
  base: Rgb;
  commons: Rgb;
  commonsLight: Rgb;
  commonsPatch: Rgb;
  commonsShade: Rgb;
  commonsSun: Rgb;
  wildShade: Rgb;
  wildSun: Rgb;
  whisperLight: Rgb;
  whisperDark: Rgb;
  grainDark: Rgb;
  grainLight: Rgb;
  drifts: (Drift & { k: number; toneRgb: Rgb; shadeRgb: Rgb; threshold: number })[];
  stamps: Map<string, Map<number, Pixel>>;
  miniStamps: Map<string, Map<number, Pixel>>;
  bouquets: Map<string, Map<number, Pixel>>;
  florets: Map<string, Map<number, Pixel>>;
  petals: Rgb[];
};
/** Any kit on unwatered ground under a dry climate: the Mediterranean kit's
 * year, green from the winter rains and cured by midsummer. */
const drySeasons: GroundKit["seasons"] = {
  spring: { density: 1, height: 1, flowers: 1.6, cure: 0 },
  summer: { density: 0.8, height: 0.9, flowers: 0.2, cure: 0.75 },
  autumn: { density: 0.85, height: 0.9, flowers: 0.3, cure: 0.55 },
  winter: { density: 1, height: 0.85, flowers: 0.8, cure: 0.05 },
};
const resolved = new WeakMap<GroundKit, Map<string, Resolved>>();
/** The kit as it stands in one season: summer is the kit as authored. */
function resolve(authored: GroundKit, season: string): Resolved {
  let bySeason = resolved.get(authored);
  if (!bySeason) resolved.set(authored, (bySeason = new Map()));
  let r = bySeason.get(season);
  if (r) return r;
  const shift: SeasonShift = (season.endsWith("-dry") ? drySeasons : authored.seasons)[season.replace("-dry", "") as keyof GroundKit["seasons"]] ?? { density: 1, height: 1, flowers: 1, cure: 0 };
  const straw = rgb(authored.tufts.straw);
  const cure = (hex: Hex, t: number) => {
    const c = rgb(hex);
    return t > 0 ? mix(c, straw, t) : c;
  };
  const toHex = (c: Rgb) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  // Blades cure from the tip down; the turf beneath only dulls.
  const t = authored.tufts;
  const kit: GroundKit = {
    ...authored,
    tufts: {
      ...t,
      dark: toHex(cure(t.dark, shift.cure * 0.45)),
      mid: toHex(cure(t.mid, shift.cure * 0.8)),
      light: toHex(cure(t.light, shift.cure)),
      tip: toHex(cure(t.tip, shift.cure)),
      density: t.density * shift.density,
      forms: t.forms.map((f) => ({ ...f, height: Math.max(1, f.height * shift.height) })),
    },
    flowers: { ...authored.flowers, density: authored.flowers.density * shift.flowers },
  };
  const turf = (hex: Hex) => cure(hex, shift.cure * 0.55);
  const base = turf(kit.turf.base);
  const commonsBase = turf(kit.commons.base);
  const commonsLight = turf(kit.commons.grainLight);
  const drift0Tone = kit.drifts[0] ? cure(kit.drifts[0].tone, shift.cure * 0.7) : commonsLight;
  const drift0Shade = kit.drifts[0] ? turf(kit.drifts[0].shade) : turf(kit.turf.grainDark);
  r = {
    kit,
    base,
    commons: commonsBase,
    commonsLight,
    commonsPatch: mix(commonsBase, base, 0.5),
    commonsShade: mix(commonsBase, drift0Shade, 0.34),
    commonsSun: mix(commonsBase, drift0Tone, 0.54),
    wildShade: mix(base, drift0Shade, 0.42),
    wildSun: mix(base, drift0Tone, 0.52),
    whisperLight: mix(commonsLight, rgb(kit.tufts.light), 0.28),
    whisperDark: mix(commonsBase, rgb(kit.tufts.dark), 0.36),
    grainDark: turf(kit.turf.grainDark),
    grainLight: turf(kit.turf.grainLight),
    drifts: kit.drifts.map((d, k) => ({
      ...d,
      k,
      toneRgb: cure(d.tone, shift.cure * 0.7),
      shadeRgb: turf(d.shade),
      threshold: 0.5 + (0.5 - d.coverage) * 0.62,
    })),
    stamps: new Map(),
    miniStamps: new Map(),
    bouquets: new Map(),
    florets: new Map(),
    petals: kit.flowers.petals.map(rgb),
  };
  bySeason.set(season, r);
  return r;
}

/** The nine-row ramp the contour and ramp painters read for lips and turf. */
export function kitPalette(kit: GroundKit): Rgb[] {
  const t = kit.tufts;
  return [
    rgb(kit.turf.base),
    rgb(kit.drifts[0]?.tone ?? kit.turf.grainLight),
    rgb(t.dark),
    rgb(kit.soil.grit),
    rgb(kit.soil.edge),
    rgb(t.heart),
    rgb(t.light),
    rgb(kit.drifts[0]?.shade ?? kit.turf.grainDark),
    rgb(kit.soil.shoulder),
  ];
}
export const kitSoil = (kit: GroundKit): Rgb[] =>
  [kit.soil.edge, kit.soil.shoulder, kit.soil.tread, kit.soil.centre, kit.soil.grit].map(rgb);

const spike = (x: number, salt: number, max: number) =>
  max > 0 ? Math.floor(hash(x, 0, salt) ** 0.8 * (max + 1)) : 0;
const field = (x: number, y: number, scale: number, salt: number) =>
  noise(x, y, scale, salt) * 0.7 + noise(x, y, scale / 2.3, salt + 1) * 0.3;

/** Stretches of richer and quieter ground a few cells across, so a kit is
 * not equally busy everywhere. */
const lush = (x: number, y: number) => Math.min(1.6, Math.max(0.2, (field(x, y, 150, 1250) - 0.5) * 3 + 1));

/** Ground trodden past the kit's threshold: a lobed edge, not a ring. */
const commonsAt = (kit: GroundKit, trod: Trod, x: number, y: number) =>
  trod(x, y) + (noise(x, y, 11, 1401) - 0.5) * 0.2 > kit.commons.clearAt;

/** Turf without its plants: base, drifts with bladed tops and shaded feet,
 * grain; on the commons, short plain grass that wild blades fringe. */
function turfPixel(kit: GroundKit, r: Resolved, wx: number, wy: number, trod: Trod): Rgb {
  const g = Math.max(1, Math.round(kit.turf.grainSize));
  const n = hash(Math.floor(wx / g), Math.floor(wy / g), 1109);
  if (commonsAt(kit, trod, wx, wy) && commonsAt(kit, trod, wx, wy + spike(wx, 1403, kit.commons.fringe))) {
    if (n > 1 - kit.turf.grain / 3) return r.commonsLight;
    // Broad soft patches of the wild turf's tone keep a cleared green from reading as a flat fill.
    return field(wx, wy, 30, 1407) > 0.6 ? r.commonsPatch : r.commons;
  }
  const raw = (d: Resolved["drifts"][number], x: number, y: number) =>
    field(x, y, d.scale, 1100 + d.k * 13) > d.threshold;
  const inside = (d: Resolved["drifts"][number], x: number, y: number) =>
    raw(d, x, y) || raw(d, x, y + spike(x + d.k * 997, 1155 + d.k, d.blade));
  let c = r.base;
  for (const d of r.drifts) {
    if (inside(d, wx, wy)) c = d.toneRgb;
    else
      for (let i = 1; i <= d.shadeDepth; i++)
        if (inside(d, wx, wy - i)) {
          c = d.shadeRgb;
          break;
        }
  }
  if (n < kit.turf.grain / 2) return mix(c, r.grainDark, 0.7);
  if (n > 1 - kit.turf.grain / 2) return mix(c, r.grainLight, 0.7);
  return c;
}

// Subtle hand-authored 2-3 px blade accents clustered gently in organic meadow sweeps.
const WHISPERS = [
  ["l.m", ".d."],
  ["m..l", ".dd."],
  [".l.", "d.m"],
  ["t..", ".lm"],
];

/** Calm velvety Stardew-style pixel turf: broad gentle sunlit rolls stepped in
 * four close greens with fine pixel-blade feathering (no camo islands, no Bayer
 * mesh, no airbrushed gradients) plus organic hand-pixeled blade accents. */
function softTurfPixel(kit: GroundKit, r: Resolved, wx: number, wy: number, trod: Trod): Rgb {
  const tRaw = trod(wx, wy);
  const cleared = Math.max(0, Math.min(1, (tRaw - (kit.commons.clearAt - 0.14)) / 0.28));
  // Very broad sunlit swells (~125 px) broken only by fine 1x3 vertical blade offsets at transitions.
  const bladeJitter = (hash(wx, Math.floor(wy / 3), 1413) - 0.5) * 0.09;
  const sun = field(wx, wy, 128, 1411) * 0.76 + field(wx, wy, 58, 1407) * 0.24 + bladeJitter;
  const shadeCol = mix(r.wildShade, r.commonsShade, cleared);
  const midCol = mix(r.base, r.commons, cleared);
  const litCol = mix(midCol, mix(r.wildSun, r.commonsSun, cleared), 0.52);
  const sunCol = mix(r.wildSun, r.commonsSun, cleared);
  let c = sun < 0.42 ? shadeCol : sun < 0.55 ? midCol : sun < 0.66 ? litCol : sunCol;
  // Gentle organic sweeps of hand-pixeled blade accents; slightly fuller in wild turf than grazed clearings.
  const gx = Math.floor(wx / 10),
    gy = Math.floor(wy / 9);
  const wRoll = hash(gx, gy, 1423);
  if (wRoll < (cleared > 0.5 ? 0.42 : 0.58)) {
    const ox = gx * 10 + 2 + Math.floor(hash(gx, gy, 1427) * 5);
    const oy = gy * 9 + 2 + Math.floor(hash(gx, gy, 1429) * 4);
    const lx = wx - ox,
      ly = wy - oy;
    if (ly >= 0 && ly < 2 && lx >= 0 && lx < 4) {
      const sweep = field(ox, oy, 46, 1431);
      const limit = cleared > 0.5 ? (sweep > 0.48 ? 0.38 : 0.12) : (sweep > 0.42 ? 0.56 : 0.26);
      if (wRoll < limit) {
        const glyph = WHISPERS[Math.floor(hash(gx, gy, 1425) * WHISPERS.length)];
        if (lx < glyph[ly].length) {
          const ch = glyph[ly][lx];
          const k = cleared > 0.5 ? 1 : 1.25;
          if (ch === "t") return mix(c, r.whisperLight, Math.min(0.68, 0.46 * k));
          if (ch === "l") return mix(c, r.whisperLight, Math.min(0.58, 0.38 * k));
          if (ch === "m") return mix(c, r.commonsLight, Math.min(0.52, 0.34 * k));
          if (ch === "d") return mix(c, r.whisperDark, Math.min(0.54, 0.36 * k));
        }
      }
    }
  }
  return c;
}

// Hand-authored Stardew-style pixel grass clumps (rooted at bottom centre).
// s = soft ground shade, k = deep lush base, d = shaded leaf, m = fresh blade mid, l = sunlit blade, t = bright tip.
const TUFT_GLYPHS: string[][] = [
  [
    "..t..t.",
    "l.m.ml.",
    ".mmmdm.",
    ".dkdkd.",
    "..ssss.",
  ],
  [
    ".t...t.",
    "lm.t.ml",
    ".mmmmm.",
    "ddkdkdd",
    "..ssss.",
  ],
  [
    "..t.t...",
    "t.m.ml.t",
    "lmmmmm.l",
    ".dkdkdd.",
    "..sssss.",
  ],
  [
    "...t...t..",
    ".t.lm.tl..",
    "lm.mmmmm.t",
    ".mddmddml.",
    ".dkdkdkdd.",
    "..ssssss..",
  ],
  [
    "..t...t...t.",
    ".lm.t.ml.lm.",
    "t.mmmmmmmml.",
    ".mddmddmddm.",
    "..dkdkdkdk..",
    "...ssssss...",
  ],
  [
    "...t....t...",
    ".t.lm.t.ml.t",
    "lm.mmmmmm.ml",
    ".mmdmdmdmdm.",
    "..dkdkdkdk..",
    "...ssssss...",
  ],
];

// Hand-authored compact wildflower bouquets (p = crisp lit petal, u = shaded petal, c = warm centre, l = leaf, d = dark leaf, s = soft shadow).
const BOUQUET_GLYPHS: string[][] = [
  [
    "....p......",
    "...pcp..p..",
    "....u..pcp.",
    ".p..d...u..",
    "pcp.ld.d...",
    ".u.dld..p..",
    "..dsdsdpcp.",
    "...s..s.u..",
  ],
  [
    "..p....p...",
    ".pcp..pcp..",
    "..u..l.u...",
    "...d.d..p..",
    ".p.dld.pcp.",
    "pcp.dd..u..",
    ".u..ss.ds..",
  ],
  [
    "....p....",
    "...pcp...",
    ".p..u..p.",
    "pcp.d.pcp",
    ".u.dld.u.",
    "..dsdsd..",
  ],
  [
    "...p...p...",
    "..pcp.pcp..",
    "...u.l.u.p.",
    ".p.dld..pcp",
    "pcp.dd...u.",
    ".u.dsdsd...",
  ],
];

function stampFromGlyph(
  glyph: string[],
  palette: Record<string, Pixel>,
  flip = false,
): Map<number, Pixel> {
  const out = new Map<number, Pixel>();
  const h = glyph.length,
    w = glyph[0].length;
  const cx = w >> 1,
    cy = h - 2;
  for (let gy = 0; gy < h; gy++) {
    const row = glyph[gy];
    for (let gx = 0; gx < w; gx++) {
      const ch = row[flip ? w - 1 - gx : gx];
      const p = palette[ch];
      if (p) out.set((gx - cx) * 64 + (gy - cy), p);
    }
  }
  return out;
}

/** Authored Stardew-style pixel grass clump in the kit's seasonal foliage tones. */
function miniTuftStamp(kit: GroundKit, variant: number, flip: boolean) {
  const t = kit.tufts;
  const deep = mix(rgb(t.heart), rgb(t.dark), 0.55),
    dark = rgb(t.dark),
    mid = rgb(t.mid),
    light = rgb(t.light),
    tip = rgb(t.tip),
    shadow = rgb(t.shadow);
  const glyph = TUFT_GLYPHS[variant % TUFT_GLYPHS.length];
  return stampFromGlyph(
    glyph,
    {
      s: { c: shadow, a: t.shadowAlpha * 0.72 },
      k: { c: deep, a: 1 },
      d: { c: dark, a: 1 },
      m: { c: mid, a: 1 },
      l: { c: light, a: 1 },
      t: { c: tip, a: 1 },
    },
    flip,
  );
}

/** Authored miniature wildflower bouquet with crisp petals over a dark-green leaf cushion. */
function bouquetStamp(kit: GroundKit, petal: Rgb, variant: number, flip: boolean) {
  const stem = mix(rgb(kit.flowers.stem), rgb(kit.tufts.heart), 0.25);
  const leaf = mix(rgb(kit.flowers.stem), rgb(kit.tufts.light), 0.35);
  const under = mix(petal, stem, 0.24);
  const glyph = BOUQUET_GLYPHS[variant % BOUQUET_GLYPHS.length];
  return stampFromGlyph(
    glyph,
    {
      p: { c: petal, a: 1 },
      u: { c: under, a: 1 },
      c: { c: rgb(kit.flowers.center), a: 1 },
      l: { c: leaf, a: 1 },
      d: { c: stem, a: 1 },
      s: { c: rgb(kit.tufts.shadow), a: kit.tufts.shadowAlpha * 0.65 },
    },
    flip,
  );
}

/** One clump: blades fanned from a dense dark heart, dark at the root to lit
 * tips, the sun side a step lighter, sitting in a small pool of shadow. */
function tuftStamp(kit: GroundKit, form: TuftForm, variant: number) {
  const t = kit.tufts;
  const tones = [rgb(t.dark), rgb(t.mid), rgb(t.light), rgb(t.tip)];
  const out = new Map<number, Pixel>();
  const set = (dx: number, dy: number, c: Rgb, a = 1) => out.set(dx * 64 + dy, { c, a });
  const n = Math.max(1, Math.round(form.blades));
  const rootHalf = Math.floor((n - 1) / 4);
  const reach = rootHalf + Math.ceil(form.spread) + 1;
  for (let dx = -reach; dx <= reach; dx++)
    for (let dy = -1; dy <= 1; dy++)
      if ((dx / reach) ** 2 + (dy / 1.6) ** 2 <= 1) set(dx, dy + 1, rgb(t.shadow), t.shadowAlpha);
  const order = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2),
  );
  for (const i of order) {
    const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    const root = Math.round(u * rootHalf);
    const length = Math.max(2, Math.round(form.height * (1 - 0.4 * Math.abs(u)) * (0.8 + 0.4 * hash(variant, i, 31))));
    // Sun from the upper left: west blades a tone up, east blades a tone down.
    const lift = u < -0.3 ? 1 : u > 0.3 ? -1 : 0;
    for (let s = 0; s < length; s++) {
      const f = length === 1 ? 1 : s / (length - 1);
      const droop = form.curl * Math.abs(u) * length * 0.5 * f * f;
      let k = f < 0.3 ? 0 : f < 0.65 ? 1 : f < 0.9 ? 2 : 3;
      if (k > 0 && k < 3) k = Math.max(0, Math.min(2, k + lift));
      set(root + Math.round(u * form.spread * f + form.curl * u * f * f * 1.5), -Math.round(s - droop), tones[k]);
    }
  }
  if (hash(variant, n, 41) < form.stalk) {
    const sx = hash(variant, 9, 43) < 0.5 ? -1 : 1;
    const tall = Math.round(form.height * 1.3);
    const lean = (s: number) => sx * Math.round((s / tall) ** 2 * 2);
    for (let s = 0; s < tall; s++) set(sx + lean(s), -s, tones[s < tall * 0.4 ? 0 : 1]);
    const hx = sx + lean(tall);
    set(hx, -tall, tones[3]);
    set(hx, -tall - 1, rgb(t.seedHead));
    set(hx + sx, -tall - 1, tones[2]);
    set(hx, -tall - 2, rgb(t.seedHead));
  }
  for (let dx = -rootHalf - 1; dx <= rootHalf + 1; dx++) set(dx, 0, rgb(t.heart));
  for (let dx = -rootHalf; dx <= rootHalf; dx++) set(dx, -1, rgb(t.heart));
  return out;
}

export function kitTuftFrame(scene: Phaser.Scene, kit: GroundKit, season: string, roll: number) {
  const { kit: dressed } = resolve(kit, season);
  const forms = dressed.tufts.forms.filter((f) => f.weight > 0);
  if (!forms.length) return undefined;
  const variants = 5;
  const key = `tuft-kit-${kit.id}-${season}`;
  if (!scene.textures.exists(key)) {
    const width = 21, height = Math.ceil(Math.max(...forms.map((f) => f.height)) * 1.3) + 6;
    const atlas = scene.textures.createCanvas(key, width * variants, height * forms.length)!;
    const ctx = atlas.getContext();
    forms.forEach((form, row) => {
      for (let i = 0; i < variants; i++) {
        for (const [offset, { c, a }] of tuftStamp(dressed, form, i * 7 + row)) {
          const x = Math.round(offset / 64), y = offset - x * 64;
          ctx.fillStyle = `rgba(${c.join(",")},${a})`;
          ctx.fillRect(i * width + width / 2 - 0.5 + x, (row + 1) * height - 3 + y, 1, 1);
        }
        atlas.add(`${key}-${row * variants + i}`, 0, i * width, row * height, width, height);
      }
    });
    atlas.refresh();
  }
  let pick = roll * forms.reduce((sum, f) => sum + f.weight, 0), row = 0;
  while (row < forms.length - 1 && pick >= forms[row].weight) pick -= forms[row++].weight;
  return `${key}-${row * variants + Math.min(variants - 1, Math.floor(pick / forms[row].weight * variants))}`;
}

function floretStamp(kit: GroundKit, petal: Rgb, small: boolean) {
  const soft = !!groundStyle()?.soft;
  const out = new Map<number, Pixel>();
  const set = (dx: number, dy: number, c: Rgb, a = 1) => out.set(dx * 64 + dy, { c, a });
  const stem = rgb(kit.flowers.stem),
    leaf = mix(stem, rgb(kit.tufts.light), soft ? 0.42 : 0.45),
    under = mix(petal, stem, soft ? 0.34 : 0.4);
  const top = small ? -2 : soft ? -3 : -4;
  for (const dx of [-1, 0, 1]) set(dx, 1, rgb(kit.tufts.shadow), kit.tufts.shadowAlpha * 0.7);
  for (let dy = 0; dy > top; dy--) set(0, dy, stem);
  set(-1, 0, stem);
  set(1, 0, leaf);
  if (!small) {
    if (soft) set(-1, -1, stem);
    set(1, -1, leaf);
  }
  // A cross of petals, the lower one in shade, round a lit centre.
  set(-1, top, petal);
  set(1, top, petal);
  set(0, top - 1, petal);
  set(0, top + 1, under);
  set(0, top, rgb(kit.flowers.center));
  return out;
}

const CLEARING_TUFT_STEP = 18;
const CLEARING_FLOWER_STEP = 50;

/** Hand-authored grass clumps and tight wildflower bouquets on village greens,
 * giving cleared meadows Stardew-style charm without visual clutter. */
function clearingPlantPixel(r: Resolved, wx: number, wy: number, wild: (x: number, y: number) => number, trod: Trod) {
  const kit = r.kit;
  let best: Pixel | undefined,
    bestY = -Infinity;
  const consider = (stamp: Map<number, Pixel>, rx: number, ry: number) => {
    if (ry < bestY) return;
    const p = stamp.get((wx - rx) * 64 + (wy - ry));
    if (!p || (best && best.a >= 1 && p.a < 1)) return;
    best = p;
    bestY = ry;
  };
  for (let gy = Math.floor((wy - 3) / CLEARING_TUFT_STEP); gy <= Math.floor((wy + 7) / CLEARING_TUFT_STEP); gy++)
    for (let gx = Math.floor((wx - 7) / CLEARING_TUFT_STEP); gx <= Math.floor((wx + 7) / CLEARING_TUFT_STEP); gx++) {
      const roll = hash(gx, gy, 1453);
      if (roll > 0.46) continue;
      const rx = Math.floor(gx * CLEARING_TUFT_STEP + 3 + hash(gx, gy, 1455) * (CLEARING_TUFT_STEP - 6)),
        ry = Math.floor(gy * CLEARING_TUFT_STEP + 3 + hash(gx, gy, 1457) * (CLEARING_TUFT_STEP - 6));
      if (Math.abs(wx - rx) > 7 || wy > ry + 2 || wy < ry - 7) continue;
      const tVal = trod(rx, ry);
      if (tVal <= 0.14) continue;
      const pocket = field(rx, ry, 56, 1451);
      // Lush clumps hug path/yard edges and gather in organic pockets, keeping broad stretches of meadow calm.
      const nearEdge = wild(rx - 14, ry) === 0 || wild(rx + 14, ry) === 0 || wild(rx, ry - 14) === 0 || wild(rx, ry + 14) === 0;
      const chance = (pocket > 0.5 ? 0.3 : 0.08) + (nearEdge ? 0.18 : 0);
      if (roll > chance) continue;
      if (wild(rx, ry) <= 0.04) continue;
      const lush = nearEdge || pocket > 0.62;
      const variant = lush
        ? 3 + Math.floor(hash(gx, gy, 1461) * 3)
        : Math.floor(hash(gx, gy, 1459) * 3);
      const flip = hash(gx, gy, 1463) < 0.5;
      const key = `m:${variant}:${flip}`;
      let stamp = r.miniStamps.get(key);
      if (!stamp) r.miniStamps.set(key, (stamp = miniTuftStamp(kit, variant, flip)));
      consider(stamp, rx, ry);
    }
  if (r.petals.length && kit.commons.flowers > 0)
    for (let gy = Math.floor((wy - 8) / CLEARING_FLOWER_STEP); gy <= Math.floor((wy + 8) / CLEARING_FLOWER_STEP); gy++)
      for (let gx = Math.floor((wx - 7) / CLEARING_FLOWER_STEP); gx <= Math.floor((wx + 7) / CLEARING_FLOWER_STEP); gx++) {
        if (hash(gx, gy, 1471) > kit.commons.flowers * 0.9) continue;
        const rx = Math.floor(gx * CLEARING_FLOWER_STEP + 10 + hash(gx, gy, 1473) * (CLEARING_FLOWER_STEP - 20)),
          ry = Math.floor(gy * CLEARING_FLOWER_STEP + 10 + hash(gx, gy, 1475) * (CLEARING_FLOWER_STEP - 20));
        if (Math.abs(wx - rx) > 6 || wy > ry + 2 || wy < ry - 7) continue;
        if (trod(rx, ry) <= 0.18 || wild(rx, ry) <= 0.07) continue;
        const pi = Math.floor(hash(gx, gy, 1477) * r.petals.length);
        const variant = Math.floor(hash(gx, gy, 1479) * BOUQUET_GLYPHS.length);
        const flip = hash(gx, gy, 1481) < 0.5;
        const key = `b:${pi}:${variant}:${flip}`;
        let stamp = r.bouquets.get(key);
        if (!stamp) r.bouquets.set(key, (stamp = bouquetStamp(kit, r.petals[pi], variant, flip)));
        consider(stamp, rx, ry);
      }
  return best;
}

const FLOWER_STEP = 22;

/** Tufts and flowers over turf, topmost first: of the plants whose stamp
 * covers this pixel, the one rooted furthest south stands in front.
 * `wild` is 0 where nothing may grow, 1 on untrodden ground. */
function plantPixel(r: Resolved, wx: number, wy: number, wild: (x: number, y: number) => number, trod: Trod) {
  const kit = r.kit;
  let best: Pixel | undefined,
    bestY = -Infinity;
  const rooted = new Map<number, boolean>();
  const consider = (stamp: Map<number, Pixel>, rx: number, ry: number) => {
    if (ry < bestY) return;
    const p = stamp.get((wx - rx) * 64 + (wy - ry));
    // A shadow pool never darkens blades already standing behind it.
    if (!p || (best && best.a >= 1 && p.a < 1)) return;
    if (!rooted.get(rx * 4096 + ry)) return;
    best = p;
    bestY = ry;
  };
  const tf = kit.tufts;
  const forms = tf.forms.filter((f) => f.weight > 0);
  const total = forms.reduce((s, f) => s + f.weight, 0);
  const step = Math.max(6, Math.round(tf.spacing));
  if (forms.length)
    for (let gy = Math.floor((wy - 2) / step); gy <= Math.floor((wy + 18) / step); gy++)
      for (let gx = Math.floor((wx - 9) / step); gx <= Math.floor((wx + 9) / step); gx++) {
        const cx = gx * step + step / 2,
          cy = gy * step + step / 2;
        // Clumps gather in and just around the taller-grass drifts and a few
        // colonies of their own; `colony` is how much of the kit's density is
        // held back for those places rather than scattered evenly.
        const d = r.drifts[0];
        const drift = d ? (field(cx, cy, d.scale, 1100) - d.threshold + 0.06) * 9 : 0;
        const own = (field(cx, cy, tf.colonyScale, 1200) - 0.6) * 8;
        const gather = Math.min(1, Math.max(0, drift, own));
        const chance = tf.density * (1 - tf.colony + tf.colony * gather) * lush(cx, cy);
        const roll = hash(gx, gy, 1201);
        if (roll > chance) continue;
        const rx = Math.floor(gx * step + hash(gx, gy, 1202) * step),
          ry = Math.floor(gy * step + hash(gx, gy, 1203) * step);
        const dx = wx - rx;
        if (Math.abs(dx) > 9 || wy > ry + 2 || wy < ry - 18) continue;
        // Trodden ground keeps fewer clumps, and those it keeps are cropped short.
        const w = commonsAt(kit, trod, rx, ry) ? 0 : wild(rx, ry);
        if (roll > chance * w) continue;
        rooted.set(rx * 4096 + ry, true);
        let pick = hash(gx, gy, 1204) * total,
          fi = 0;
        while (fi < forms.length - 1 && pick > forms[fi].weight) pick -= forms[fi++].weight;
        if (hash(gx, gy, 1207) > w) fi = forms.length - 1;
        const variant = Math.floor(hash(gx, gy, 1205) * 5);
        const flip = hash(gx, gy, 1206) < 0.5;
        const key = `${fi}:${variant}:${flip}`;
        let stamp = r.stamps.get(key);
        if (!stamp) {
          const s = tuftStamp(kit, forms[fi], variant * 7 + fi);
          stamp = flip ? new Map([...s].map(([k, p]) => {
            const ddx = Math.round(k / 64),
              ddy = k - ddx * 64;
            return [-ddx * 64 + ddy, p];
          })) : s;
          r.stamps.set(key, stamp);
        }
        consider(stamp, rx, ry);
      }
  const fl = kit.flowers;
  if (r.petals.length)
    for (let gy = Math.floor((wy - 8) / FLOWER_STEP); gy <= Math.floor((wy + 12) / FLOWER_STEP); gy++)
      for (let gx = Math.floor((wx - 9) / FLOWER_STEP); gx <= Math.floor((wx + 9) / FLOWER_STEP); gx++) {
        const cx = gx * FLOWER_STEP, cy = gy * FLOWER_STEP;
        const patch = Math.min(2, Math.max(0, (field(cx, cy, 48, 1310) - 0.42) * 5));
        if (hash(gx, gy, 1301) > fl.density * 2 * patch * lush(cx, cy)) continue;
        const pi = Math.floor(hash(gx, gy, 1302) * r.petals.length);
        const small = hash(gx, gy, 1303) < 0.4;
        const key = `${pi}:${small}`;
        let stamp = r.florets.get(key);
        if (!stamp) r.florets.set(key, (stamp = floretStamp(kit, r.petals[pi], small)));
        for (let i = 0; i < fl.cluster; i++) {
          const rx = Math.floor(gx * FLOWER_STEP + FLOWER_STEP / 2 + (hash(gx * 9 + i, gy, 1304) - 0.5) * 12),
            ry = Math.floor(gy * FLOWER_STEP + FLOWER_STEP / 2 + (hash(gx, gy * 9 + i, 1305) - 0.5) * 9);
          if (Math.abs(wx - rx) > 1 || wy > ry + 1 || wy < ry - 5) continue;
          const w = commonsAt(kit, trod, rx, ry) ? kit.commons.flowers : wild(rx, ry) ** 2;
          if (hash(rx, ry, 1306) > w) continue;
          rooted.set(rx * 4096 + ry, true);
          consider(stamp, rx, ry);
        }
      }
  return best;
}

/** The finished turf pixel at a world position. */
export function kitGroundPixel(
  kit: GroundKit,
  season: string,
  wx: number,
  wy: number,
  wild: (x: number, y: number) => number,
  trod: Trod,
  paintPlants = true,
): Rgb {
  const r = resolve(kit, season);
  const soft = !!groundStyle()?.soft;
  const ground = (soft ? softTurfPixel : turfPixel)(r.kit, r, wx, wy, trod);
  if (!paintPlants) {
    if (!soft) return ground;
    // Clearing greens suppress tall wild sprites, so keep low grazed tufts and daisy pockets in the ground raster.
    const clearing = trod(wx, wy) > 0.15 ? clearingPlantPixel(r, wx, wy, wild, trod) : undefined;
    return clearing ? (clearing.a >= 1 ? clearing.c : mix(ground, clearing.c, clearing.a)) : ground;
  }
  const plant = plantPixel(r, wx, wy, wild, trod);
  return plant ? (plant.a >= 1 ? plant.c : mix(ground, plant.c, plant.a)) : ground;
}

/** The kit for a place: a growth pattern first, then the exact colourway,
 * then the ecology. A lone kit is forced everywhere, which is how the lab
 * compares one against the shipped ground. */
export function pickKit(
  kits: GroundKit[] | undefined,
  ecology: string | undefined,
  colorway?: string,
  vegetation?: string,
): GroundKit | undefined {
  if (!kits?.length) return undefined;
  if (kits.length === 1) return kits[0];
  const keys = [vegetation && `vegetation:${vegetation}`, colorway && `${ecology}:${colorway}`, ecology];
  for (const key of keys) {
    if (!key) continue;
    const kit = kits.find((k) => k.match.includes(key));
    if (kit) return kit;
  }
  return undefined;
}
