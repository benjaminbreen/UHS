import { FITS } from "./fits";

export type Trade = "household" | "weaver" | "merchant" | "potter" | "scholar" | "hunter" | "host" | "shopkeep";
export type Shape = "rect" | "L" | "round" | "oval" | "apse" | "courtyard" | "terrace";
export type WallPattern =
  | "plaster" | "brick" | "timber" | "panel" | "stripe" | "zellige" | "mud" | "stone"
  | "bark" | "hide" | "felt" | "canvas" | "shoji" | "reed" | "deco" | "wallpaper" | "fresco" | "whakairo" | "spathe" | "band" | "ashlar" | "frieze" | "niched" | "pointed" | "round-arched" | "horseshoe" | "tile-arch" | "bracketed" | "painted-brackets"
  | "wainscot" | "azulejo" | "log" | "coral-niche" | "taqcheh" | "tapa" | "kente-plaster";
export type FloorPattern =
  | "plank" | "tile" | "parquet" | "earth" | "mat" | "rushes" | "sand" | "flag" | "carpet" | "paper" | "terrazzo" | "linoleum" | "broadloom" | "overlook-hex" | "snow-ground" | "brick" | "lime" | "signinum"
  | "herringbone" | "terracotta" | "mosaic" | "woven-mat" | "checker-marble";
/** "lift": an upper floor of a tower, reached by its lift; no door and no ladder. */
export type Door = "door" | "flap" | "curtain" | "opening" | "none" | "lift";
export type WindowStyle = "shutter" | "glazed" | "lattice" | "shoji" | "stained" | "none";
export type Fire = "hearth" | "firepit" | "irori" | "brazier" | "stove" | "none";
/** 0 humble, 1 common, 2 elite: how finished the surfaces are. */
export type Finish = 0 | 1 | 2;
export type RoomParams = {
  childSleepsHere?: boolean;
  seed: number;
  /** Storeys above the street, in a tower: its windows look out over the city. */
  storey?: number;
  w: number;
  d: number;
  shape: Shape;
  finish: Finish;
  wall: string;
  trim: string;
  floor: string;
  wood: string;
  accent: string;
  wallPattern: WallPattern;
  floorPattern: FloorPattern;
  /** Lower-wall band on finished rooms; the plain wall pattern if unset. */
  dado?: WallPattern;
  door: Door;
  /** The way in, as a column of the front row; the room is then entered from
   * the bottom, as outside, and no door is set in the back wall. */
  entrance?: number;
  /** Floor cells kept clear for a doorway through to the next room. */
  openings?: [number, number][];
  /** Where a doorway from another room lets onto this one: kept clear in
   * front and joined to the way in by an aisle, as people keep them. */
  ports?: [number, number][];
  windows: number;
  windowStyle: WindowStyle;
  vatDyes?: number[][];
  fire: Fire;
  /** A roof opening over the fire (or the room's middle) that lets smoke out and light in. */
  smokehole: boolean;
  seating: "chair" | "floor";
  sleep: "bed" | "mat" | "boxbed" | "none";
  pole: boolean;
  /** Storage, work and decor to place, most important first; humble rooms keep fewer. */
  furnish: Kind[];
  /** Which form a kind takes here: a shelf as a niche, a tansu or a bookcase; a bed as a charpai. */
  styles: Partial<Record<Kind, string>>;
  /** Where and when the house stands, for what is on its television and its walls. */
  era?: { lon: number; lat: number; year: number };
  /** Film id playing on a cinema screen in this room. */
  film?: string;
  /** This household's work pieces, replacing the trade's default kit. */
  kit?: Kind[];
  /** Small things left about: which ones this household leaves. */
  clutter: string[];
  /** Optional lived-in household quirk centerpieces (`quirk:*` fixtures) placed in open corners. */
  quirkFixtures?: readonly { item: string; w: number; d: number }[];
  trade: Trade;
  /** What the room is for in a house of several rooms; a one-room house has none. */
  role?: "entry" | "hall" | "kitchen" | "work" | "sleep" | "store" | "lobby" | "sanctum" | "ward" | "classroom";
  /** False where the household eats in another room: no table is laid here. */
  dines?: boolean;
  /** Bedsteads in a chamber shared by children or servants; one where unset. */
  beds?: number;
  /** A public room's layout: `serve` sets a counter and seats about the
   * floor, `gather` rings the seats round the fire, `rows` faces them all to
   * an altar on the back wall. Absent in a dwelling. */
  program?: "serve" | "gather" | "rows" | "shop" | "works" | "ward" | "inn" | "corridor" | "passage";
  hour: number;
  wear: number;
  soot: number;
};
export type Kind =
  | "door" | "window" | "hearth" | "shelf" | "tapestry" | "pegs" | "plates" | "map" | "shrine" | "horns" | "dresser"
  | "loom" | "spinwheel" | "basket" | "bolts" | "vat"
  | "counter" | "jars" | "crate" | "sacks"
  | "throw" | "claybin" | "potrack"
  | "desk" | "scrolls"
  | "firewood" | "broom"
  | "bed" | "mat" | "boxbed" | "chest" | "table" | "stool" | "lowtable" | "cushions" | "divan"
  | "plant" | "lamp" | "lantern" | "rug" | "cat" | "nestbox" | "roost" | "stall" | "manger"
  | "firepit" | "irori" | "brazier" | "stove" | "pole" | "ladder"
  | "quern" | "hides" | "coolamon" | "screen" | "fountain" | "pack"
  | "armchair" | "sofa" | "radio" | "range" | "icebox" | "tv" | "fridge" | "cooker" | "sink" | "clock" | "elevator" | "clutter" | "frame"
  | "bar" | "casks" | "bench" | "settle" | "tankards" | "tally" | "ledge" | "sipapu" | "pool" | "slab" | "basin"
  | "altar" | "pew" | "prayer" | "font" | "pulpit" | "lectern"
  | "stock" | "shopcounter" | "fixture" | "anvil" | "machine" | "furnace" | "mainframe" | "tapers" | "display" | "effigy"
  | "votive" | "standard" | "offering" | "guardian" | "well";
export type Prop = {
  id: number;
  kind: Kind;
  x: number;
  y: number;
  w: number;
  d: number;
  wall: boolean;
  /** Stood end-on against the west or east wall, seen from its side. */
  side?: "w" | "e";
  /** Open, lit, awake, spinning or unmade, depending on the kind. */
  on: boolean;
  broken?: boolean;
  /** Smashed to pieces, knocked flat, or rocked to one side. */
  wrecked?: boolean;
  /** Actual storage vessel selected for this room by the world. */
  containerFamily?: string;
  /** Drawn from an entity's atlas frame rather than the room painter. */
  external?: boolean;
  /** Lifted or carried out of the room: omit without painting broken remains. */
  hidden?: boolean;
  tipped?: boolean;
  /** Decorative candle or floor saucer candle knocked over / extinguished. */
  snuffed?: boolean;
  lean?: -1 | 1;
  /** How many are asleep in it. */
  sleepers?: number;
  /** Which room of a building it stands in. */
  room?: number;
  /** For a television: the channel it is turned to. */
  channel?: number;
  /** For clutter: which small thing. */
  item?: string;
  seed: number;
};

const FIRE: [string, string] = ["Light the fire", "Let it burn down"];
export const interactive: Partial<Record<Kind, [string, string]>> = {
  door: ["Open the door", "Close the door"],
  window: ["Open the shutters", "Close the shutters"],
  hearth: ["Light the fire", "Bank the fire"],
  range: ["Stoke the range", "Let it cool"],
  radio: ["Switch on the radio", "Switch it off"],
  tv: ["Switch on the television", "Switch it off"],
  cooker: ["Light the cooker", "Turn it off"],
  firepit: FIRE, irori: FIRE, brazier: FIRE, stove: FIRE,
  chest: ["Open the chest", "Close the chest"],
  lamp: ["Light the lamp", "Snuff the lamp"],
  lantern: ["Light the lantern", "Put it out"],
  shrine: ["Light a candle", "Snuff the candle"],
  desk: ["Light the candle", "Snuff the candle"],
  cat: ["Wake the cat", "Let it sleep"],
  bed: ["Unmake the bed", "Make the bed"],
  mat: ["Unroll the bedding", "Roll it up"],
  spinwheel: ["Spin", "Stop spinning"],
  throw: ["Turn the wheel", "Stop the wheel"],
};
/** Kinds that give light while on; the hammer can break the small ones. */
export const lit: Kind[] = ["tapers", "range", "hearth", "firepit", "irori", "brazier", "stove", "lamp", "lantern", "shrine", "desk", "tv"];

export function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(x: number, y: number, s = 0) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Irregular stones: the nearest of a jittered grid of centres. `e` is the
 * distance to the next stone's border, `dx, dy` the offset from the centre. */
export function stones(u: number, v: number, cw: number, ch: number, s: number) {
  const gx = Math.floor(u / cw), gy = Math.floor(v / ch);
  let d1 = 1e9, d2 = 1e9, id = 0, sx = 0, sy = 0;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const cx = gx + i, cy = gy + j;
      const px = (cx + 0.2 + hash(cx, cy, s) * 0.6) * cw, py = (cy + 0.2 + hash(cx, cy, s + 1) * 0.6) * ch;
      const dd = (u + 0.5 - px) ** 2 + (v + 0.5 - py) ** 2;
      if (dd < d1) (d2 = d1), (d1 = dd), (id = cx * 7919 + cy), (sx = px), (sy = py);
      else if (dd < d2) d2 = dd;
    }
  return { e: Math.sqrt(d2) - Math.sqrt(d1), id, dx: u + 0.5 - sx, dy: v + 0.5 - sy };
}

/** Smooth value noise on a `cell`-sized lattice, 0–1. */
export function vnoise(x: number, y: number, cell: number, s: number) {
  const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy);
  const fx = gx - x0, fy = gy - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), d = hash(x0 + 1, y0 + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export const pack = (r: number, g: number, b: number) =>
  (Math.max(0, Math.min(255, Math.round(r))) << 16) |
  (Math.max(0, Math.min(255, Math.round(g))) << 8) |
  Math.max(0, Math.min(255, Math.round(b)));
export const mix = (a: number, b: number, t: number) =>
  pack(
    ((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t,
    ((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t,
    (a & 255) * (1 - t) + (b & 255) * t,
  );
export const scale = (c: number, k: number) =>
  pack(((c >> 16) & 255) * k, ((c >> 8) & 255) * k, (c & 255) * k);

function hsl(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2;
  if (hi === lo) return [0, 0, l];
  const dd = hi - lo, s = l > 0.5 ? dd / (2 - hi - lo) : dd / (hi + lo);
  const h = hi === r ? (g - b) / dd + (g < b ? 6 : 0) : hi === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
  return [h / 6, s, l];
}
function fromHsl(h: number, s: number, l: number) {
  h = ((h % 1) + 1) % 1;
  const f = (n: number) => {
    const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l);
    return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
  };
  return pack(f(0), f(8), f(4));
}
const toward = (h: number, target: number) => ((((target - h) % 1) + 1.5) % 1) - 0.5;

/** Six steps, darkest first. Shadows lean violet and highlights lean gold,
 * the hue shift that keeps a pixel ramp from reading as grey-and-white. */
export function ramp(hex: string) {
  const [h, s, l] = hsl(hex);
  const out: number[] = [];
  for (let i = 0; i < 6; i++) {
    const t = (i / 5) * 2 - 1;
    const hh = t < 0 ? h + toward(h, 0.75) * -t * 0.2 : h + toward(h, 0.12) * t * 0.1;
    const ll = t < 0 ? l * (1 + t * 0.6) : l + (0.94 - l) * t * 0.52;
    const ss = Math.min(1, t < 0 ? s * (1 - t * 0.12) : s * (1 - t * 0.22));
    out.push(fromHsl(hh, ss, ll));
  }
  return out;
}
export function shiftHue(hex: string, dh: number, dl = 0) {
  const [h, s, l] = hsl(hex);
  const c = fromHsl(h + dh, s, Math.max(0.05, Math.min(0.9, l + dl)));
  return "#" + c.toString(16).padStart(6, "0");
}

/** Browns pulled toward a saturated orange-brown, as Stardew's wood is; greys and colours are left alone. */
function warm(hex: string) {
  const [h, s, l] = hsl(hex);
  if (h < 0.02 || h > 0.16 || s < 0.08) return hex;
  const c = fromHsl(h + (0.065 - h) * 0.45, Math.min(0.72, s * 1.45 + 0.06), l);
  return "#" + c.toString(16).padStart(6, "0");
}
export type Palette = ReturnType<typeof palette>;
export function shopFixture({ stock, fixture }: RoomParams["styles"] = {}, item?: string) {
  if (item) return "general";
  if (fixture === "press") return "press";
  if (stock !== "bread") return stock ?? "general";
  return fixture === "tannur" || fixture === "metate" || fixture === "steamer" ? fixture : "oven";
}
const materials = {
  stone: ramp("#8f877d"), iron: ramp("#5f6470"), brass: ramp("#c99a3a"), clay: ramp("#b4643b"),
  pale: ramp("#cfae88"), leaf: ramp("#5f8e3a"), paper: ramp("#e4d6b2"), fur: ramp("#d98a3c"),
  linen: ramp("#d6ccb8"), straw: ramp("#c4a257"), dye: [ramp("#2d418f"), ramp("#a3302c"), ramp("#d4b23a")],
};

export const hasNoren = (p: RoomParams) => p.windowStyle === "shoji" && p.styles.stock === "cloth";

export function vatDye(p: RoomParams, seed: number) {
  const dyes = p.vatDyes ?? materials.dye;
  return dyes[seed % dyes.length];
}
export function dryingCloth(p: RoomParams, seed: number, i: number) {
  const dye = vatDye(p, seed);
  return { length: 15 + (seed + i * 3) % 7, colors: dye.map((c, n) => mix(c, materials.linen[n], [0.15, 0.72, 0.38][i])) };
}

/** Pigment and centre in floor tiles, just beyond the working edge. */
export function workResidue(p: RoomParams, q: Prop) {
  if (q.hidden || q.external || q.wrecked) return;
  let ink: number | undefined;
  if (q.kind === "vat" && p.styles?.vat === "dyevat") ink = vatDye(p, q.seed)[2];
  else if (q.kind === "throw" || q.kind === "claybin") ink = materials.clay[4];
  else if (q.kind === "quern") ink = materials.linen[5];
  else if (q.kind === "hearth" || q.kind === "furnace" || q.kind === "anvil" || q.kind === "firepit") ink = materials.iron[0];
  else if (q.kind === "fixture") {
    const style = shopFixture(p.styles, q.item);
    if (style === "oven" || style === "tannur" || style === "metate") ink = materials.linen[5];
    if (style === "tools") ink = materials.iron[0];
  }
  if (ink !== undefined) return { room: q.room ?? 0, x: q.x + (q.kind === "vat" ? 1 : q.w) / 2 + (q.seed % 7 - 3) / 16, z: q.y + q.d + 0.125, ink };
}
export function roomPropSprite(p: RoomParams, q: Prop): string {
  const style = (p.styles as Record<string, string | undefined>)[q.kind] ?? "";
  return `made:room:${q.kind}:${style}:${p.finish}:${p.wood.replace(/^#/, "")}:${p.accent.replace(/^#/, "")}:${q.seed}`;
}

export function palette(p: RoomParams) {
  // The darkest wood is what sprites are outlined in: kept a warm brown, a step off black.
  const wood = ramp(warm(p.wood));
  wood[0] = mix(wood[0], wood[1], 0.55);
  return {
    wall: ramp(p.wall), trim: ramp(warm(p.trim)), floor: ramp(warm(p.floor)), wood,
    acc: ramp(p.accent), acc2: ramp(shiftHue(p.accent, 0.36, 0.04)), acc3: ramp(shiftHue(p.accent, -0.22, 0.08)),
    ...materials,
  };
}

export function sky(hour: number, v: number) {
  const day = Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI));
  const dusk = Math.max(0, 1 - Math.abs(hour - 18.5) / 1.6) + Math.max(0, 1 - Math.abs(hour - 6) / 1.4);
  const top = mix(mix(0x141a36, 0x6fb3e6, day), 0xe0784a, Math.min(0.7, dusk * 0.6));
  const low = mix(mix(0x27315a, 0xc6e4f2, day), 0xf2b36a, Math.min(0.85, dusk * 0.8));
  return mix(top, low, v);
}
/** Daylight strength and a unit vector toward the sun, room-space: x across
 * the back wall, y from the back wall toward the viewer, z up. */
export function sun(hour: number) {
  // Daylight runs five to seven, as the outdoor wash does: a room at six is already lit, not at midnight.
  const up = Math.sin(((hour - 5) / 14) * Math.PI);
  const az = ((hour - 12) / 6) * 0.95;
  const el = 0.22 + Math.max(0, up) * 0.75;
  return {
    strength: Math.max(0, up) ** 0.6,
    dir: [Math.sin(az) * Math.cos(el), -Math.cos(az) * Math.cos(el), Math.sin(el)] as [number, number, number],
    color: mix(0xffa860, 0xfff2d8, Math.min(1, Math.max(0, up) * 1.6)),
  };
}


/** Which tiles are floor: 0 outside, 1 roofed floor, 2 floor open to the sky. */
export function roomMask(p: Pick<RoomParams, "w" | "d" | "shape">) {
  const { w, d } = p, m = new Uint8Array(w * d);
  const cx = w / 2, cy = d / 2;
  for (let y = 0; y < d; y++)
    for (let x = 0; x < w; x++) {
      const ex = (x + 0.5 - cx) / cx, ey = (y + 0.5 - cy) / cy;
      let inside = true;
      switch (p.shape) {
        case "L":
          inside = !(x >= Math.ceil(w * 0.58) && y < Math.max(3, Math.floor(d * 0.42)));
          break;
        case "round": {
          const r = Math.min(w, d) / 2;
          inside = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * (w / d > 1 ? 1 : 1)) <= r + 0.15 && Math.abs(x + 0.5 - cx) <= r;
          break;
        }
        case "oval":
          inside = ex * ex + ey * ey <= 1.08;
          break;
        case "apse": {
          const r = w / 2;
          inside = y + 0.5 >= r || Math.hypot(x + 0.5 - cx, y + 0.5 - r) <= r + 0.1;
          break;
        }
      }
      if (!inside) continue;
      const court = p.shape === "courtyard" && w >= 9 && d >= 8 && x >= 3 && x < w - 3 && y >= 3 && y < d - 2;
      m[y * w + x] = court || p.shape === "terrace" ? 2 : 1;
    }
  return m;
}

/** Wall and floor texture in 16-px-per-tile units: u across, v up the wall
 * from the floor (or down the floor from the back wall). Both renderers
 * sample these, so a pattern change reads the same in pixels and voxels. */
export function wallColor(p: RoomParams, P: Palette, u: number, v: number) {
  const Tr = P.trim;
  // A skirting board: a lit top edge, a face, a dark foot.
  if (v < 5) return v === 4 ? Tr[5] : v === 3 ? Tr[4] : v === 0 ? Tr[1] : Tr[2];
  let c = wallPattern(p.wallPattern, p, P, u, v);
  if (p.finish >= 1 && p.dado && v < 17) c = v >= 15 ? Tr[v === 16 ? 5 : 3] : wallPattern(p.dado, p, P, u, v);
  else if (p.finish >= 1 && p.dado && v === 17) c = scale(c, 0.84);
  if (p.finish >= 1 && v >= 45 && !["pointed", "round-arched", "tile-arch", "horseshoe", "bracketed", "painted-brackets", "whakairo", "spathe", "ashlar", "frieze", "niched", "shoji", "felt", "hide", "canvas", "bark", "reed"].includes(p.wallPattern)) {
    // Crown moulding or ceiling-joist shadow along the top of finished back walls.
    c = v === 47 ? Tr[4] : v === 46 ? Tr[2] : scale(c, 0.78);
  }
  if (p.finish === 2 && v >= 40 && v < 45 && !["pointed", "round-arched", "tile-arch", "horseshoe", "bracketed", "painted-brackets", "whakairo", "spathe", "ashlar", "frieze", "niched", "taqcheh", "coral-niche", "tapa"].includes(p.wallPattern)) {
    const band = v - 40;
    if (band === 0) c = Tr[4];
    else if (band === 1) c = Tr[1];
    else {
      const k = (((u + band * 2) % 8) + 8) % 8;
      c = k < 2 ? P.acc[4] : k < 4 ? Tr[3] : k === 4 ? P.acc2[3] : Tr[2];
    }
  }
  if (p.soot > 0 && v > 26) c = scale(c, 1 - Math.min(0.6, ((v - 26) / 22) * p.soot * (0.75 + hash(u >> 2, v >> 3, p.seed + 4) * 0.5)));
  if (p.wear > 0) {
    if (v < 12 && hash(u >> 3, 0, p.seed + 5) < p.wear * 0.9 && v < 4 + 9 * hash(u >> 1, 1, p.seed)) c = scale(c, 0.82);
    if (hash(u >> 1, v >> 1, p.seed + 9) < p.wear * 0.03) c = scale(c, 0.7);
  }
  return c;
}

function wallPattern(pat: WallPattern, p: RoomParams, P: Palette, u: number, v: number) {
  const W = P.wall, Tr = P.trim, A = P.acc;
  const blot = vnoise(u, v, 11, p.seed + 1), n = hash(u, v, p.seed);
  // A soft limewash-like drift of tone, never square blotches.
  const wash = mix(W[3], blot > 0.5 ? W[4] : W[2], Math.min(1, Math.abs(blot - 0.5) * 1.6) * 0.4);
  switch (pat) {
    case "pointed": case "round-arched": case "horseshoe": case "tile-arch": {
      const x = ((u % 40) + 40) % 40, a = Math.abs(x - 19.5), y = v - 21;
      const pointed = pat === "pointed" || pat === "tile-arch";
      const arch = y > 0 ? (pointed ? Math.hypot(a + 7, y) - 23 : Math.hypot(a, y) - 16) :
        a - (pat === "horseshoe" ? 14 + Math.max(0, 2 + y / 3) : 16);
      const tile = pat === "tile-arch", striped = pat === "horseshoe";
      if (v >= 44) return v === 44 ? Tr[1] : v === 45 ? W[5] : W[3];
      if (v > 5 && arch > -1 && arch < 4) {
        const joint = y > 0 ? Math.floor(Math.atan2(y, a + (pointed ? 7 : 0))*10) : Math.floor(v/5);
        if (arch < 0) return W[1];
        if (arch < 1) return x < 20 ? W[3] : W[5];
        if (arch > 3) return W[5];
        if (tile) return joint % 3 === 0 ? 0xbba35e : joint % 3 === 1 ? 0x267883 : 0x284c67;
        return striped && (joint & 1) ? 0xaf7057 : W[x < 20 ? 4 : 3];
      }
      if (arch < -1 && v < 40) return mix(wash, W[1], arch > -3 || y < 1 && x < 8 ? .33 : .12);
      if (tile && y > 0 && arch >= 4) {
        const l = Math.abs((x % 10)-5)+Math.abs((v % 10)-5);
        return l === 5 ? 0x709b9e : l < 3 ? 0x306e7a : 0x37556a;
      }
      return wash;
    }
    case "bracketed": case "painted-brackets": {
      const a = Math.abs((u+16)%32-16), painted = pat === "painted-brackets";
      if (v > 44) return v === 45 ? P.wood[1] : P.wood[3];
      if (v >= 39) return v === 39 ? Tr[1] : v === 40 ? (painted ? 0xc49b5d : P.wood[4]) :
        painted ? (a < 3 ? 0xb76d46 : 0x3d796b) : P.wood[3];
      const tier = v > 34 ? 11 : v > 30 ? 8 : v > 26 ? 5 : 2;
      if (a <= tier) return v === 35 || v === 31 || v === 27 ? (painted ? 0xb89a62 : P.wood[4]) :
        painted && v > 26 ? (a < tier-2 ? 0x47796a : 0x31544d) : P.wood[a < tier-1 ? 3 : 1];
      return wash;
    }
    case "niched": {
      // Recess and buttress, the temple wall from Uruk on: each recess stepped in twice, its left side in shadow.
      const x = ((u % 24) + 24) % 24, inner = x >= 11 && x < 19;
      if (x < 8 || x >= 22 || v > (inner ? 38 : 41)) return v === 42 && x >= 8 && x < 22 ? W[1] : wash;
      if (v === (inner ? 38 : 41)) return W[1];
      if (x === 8 || x === 11 && inner) return W[1];
      if (x === 21 || x === 18 && inner) return W[4];
      return mix(wash, inner ? W[1] : W[2], inner ? 0.5 : 0.35);
    }
    case "brick": {
      const row = v >> 2, bu = (u + (row & 1 ? 4 : 0)) & 7, bv = (v - 3) & 3;
      if (bv === 3 || bu === 0) return mix(Tr[4], W[3], 0.3);
      return W[1 + Math.floor(hash((u + (row & 1 ? 4 : 0)) >> 3, row, p.seed) * 3) + (bv === 0 ? 1 : 0)];
    }
    case "timber": {
      const pu = ((u % 32) + 32) % 32;
      const beam = pu < 3 || (v >= 25 && v < 28) || v >= 45;
      const brace = v > 28 && v < 45 && ((u >> 5) & 1) === 0 && Math.abs(pu - (v - 28) * 1.9) < 2.2;
      return beam || brace ? Tr[pu === 0 || v === 25 ? 3 : 1 + (n < 0.3 ? 1 : 0)] : wash;
    }
    case "panel": {
      if (v < 18) return v >= 16 ? Tr[4] : u % 8 === 0 ? Tr[1] : u % 8 === 1 ? Tr[3] : Tr[2];
      const mu = ((u % 16) + 16) % 16, mv = (v - 18) % 16, dm = Math.abs(mu - 8) + Math.abs(mv - 8);
      return dm === 4 ? A[3] : dm === 1 ? A[4] : wash;
    }
    case "stripe": {
      if (v > 39) return Math.abs((((u % 8) + 8) % 8) - 4) === (v - 40) % 5 ? A[4] : Tr[2];
      return u % 8 === 0 ? Tr[3] : ((u >> 3) & 1) === 1 ? A[3 + (n < 0.2 ? 1 : 0)] : W[4];
    }
    case "zellige": {
      if (p.wallPattern === "horseshoe") {
        const x = Math.abs((u & 15) - 8), y = Math.abs((v & 15) - 8);
        const star = Math.min(Math.max(x,y), (x+y)*.7);
        if (star < 2.3) return 0xc29d57;
        if (star < 4) return 0x2d6374;
        if (star < 5) return 0xe3d5b4;
        return x+y > 12 ? 0x305447 : x+y > 10 ? 0x739580 : 0x454e66;
      }
      const cu = u & 7, cv = v & 7;
      if (cu === 0 || cv === 0) return P.linen[4];
      const k = hash(u >> 3, v >> 3, p.seed + 2), dm = Math.abs(cu - 4) + Math.abs(cv - 4);
      const tile = k < 0.3 ? A : k < 0.55 ? P.acc2 : k < 0.75 ? Tr : P.linen;
      return dm <= 1 ? P.linen[5] : dm <= 3 ? tile[3] : tile[2 + (cu + cv) % 2];
    }
    case "mud": {
      const arc = Math.abs(Math.sin(u * 0.21 + Math.sin(v * 0.13) * 2 + (u >> 5)) ) > 0.985;
      if (n < 0.006) return mix(wash, P.straw[3], 0.5);
      return arc ? mix(wash, W[4], 0.4) : wash;
    }
    case "stone": {
      // Rubble walling: rounded stones in dark mortar, each lit on its upper left.
      const st = stones(u, v, 9, 6, p.seed + 40);
      if (st.e < 1.2) return scale(W[1], 0.75);
      const base = mix(P.stone[2 + Math.floor(hash(st.id, 1, p.seed) * 3)], W[3], 0.35);
      if (st.e < 2.2) return st.dy < 0 || st.dx < -1 ? mix(base, P.stone[5], 0.4) : mix(base, W[0], 0.4);
      return base;
    }
    case "bark": {
      if (v === 18 || v === 36) return Tr[1];
      const sheet = Math.floor((u + hash(v >> 4, 0, p.seed) * 5) / 12);
      const su = u + Math.floor(hash(v >> 4, 0, p.seed) * 5) - sheet * 12;
      if (su === 0) return W[0];
      return W[1 + Math.floor(hash(u, v >> 2, p.seed + sheet) * 3) + (su === 1 ? 1 : 0)];
    }
    case "hide": {
      const pv = Math.floor(v / 12), pu = (u + (pv & 1) * 8) % 16;
      if ((pu === 0 || v % 12 === 0) && ((u + v) & 1)) return Tr[1];
      return wash;
    }
    case "felt": {
      const lattice = v > 4 && v < 40 && ((((u + v) % 10) + 10) % 10 === 0 || (((u - v) % 10) + 10) % 10 === 0);
      if (lattice) return Tr[3];
      return wash;
    }
    case "canvas": {
      if (u % 24 === 0) return W[1];
      if (v < 6) return A[2 + (v === 5 ? 1 : 0)];
      return W[3 + (v > 26 ? 1 : 0) - (u % 24 > 20 ? 1 : 0)];
    }
    case "shoji": {
      if (v < 8) return Tr[v === 7 ? 4 : 2];
      if (u % 16 === 0 || u % 16 === 15) return Tr[3];
      if ((u % 16) % 5 === 0 || (v - 8) % 8 === 0) return Tr[4];
      return P.paper[n < 0.1 ? 4 : 5];
    }
    case "deco": {
      if (v < 30) {
        const f = ((u % 6) + 6) % 6;
        return v === 29 ? Tr[5] : v === 28 ? Tr[2] : f === 0 ? Tr[1] : f === 1 ? W[4] : f === 5 ? W[2] : W[3];
      }
      const k = ((u % 16) + 16) % 16, h = v - 30;
      return Math.abs(k - 8) === (h % 9) ? P.brass[4] : Math.abs(k - 8) === (h % 9) + 1 ? P.brass[2] : W[3 + (h > 12 ? 1 : 0)];
    }
    case "wallpaper": {
      const variant = Math.abs(p.seed) % 4;
      if (variant === 1) {
        // Damask trellis medallions on warm toned paper.
        const mu = ((u % 14) + 14) % 14 - 7, mv = ((v % 16) + 16) % 16 - 8;
        const d = Math.abs(mu) + Math.abs(mv);
        if (d === 7) return mix(wash, P.acc[2], 0.35);
        if (d <= 2) return d === 0 ? P.acc[5] : P.acc[3];
        if (Math.abs(mu) === 2 && Math.abs(mv) === 2) return P.acc2[3];
        return wash;
      }
      if (variant === 2) {
        // Regency satin stripes with tiny woven buds.
        const su = ((u % 10) + 10) % 10;
        if (su === 0) return mix(wash, Tr[3], 0.35);
        if (su === 5 && v % 10 === 5) return P.acc[4];
        if (su === 5 && (v % 10 === 4 || v % 10 === 6)) return P.leaf[3];
        return su < 5 ? mix(wash, W[4], 0.35) : mix(wash, P.acc[2], 0.22);
      }
      if (variant === 3) {
        // Arts & Crafts scrolling vertical vine.
        const mu = ((u % 16) + 16) % 16, mv = ((v % 16) + 16) % 16;
        const stem = Math.round(8 + Math.sin(v * 0.39) * 2.5);
        if (mu === stem) return P.leaf[2];
        if (Math.abs(mu - stem) === 2 && (mv === 4 || mv === 12)) return P.leaf[3];
        if (Math.abs(mu - (stem + (mv < 8 ? 3 : -3))) <= 1 && (mv === 2 || mv === 10)) return P.acc[4];
        return wash;
      }
      const row = Math.floor(v / 12), mu = (((u + (row & 1) * 6) % 12) + 12) % 12, mv = v % 12;
      if (u % 12 === 11 && (v & 1)) return W[3];
      if (mu === 6 && mv > 4 && mv < 10) return P.leaf[2];
      if ((mu === 5 || mu === 7) && mv === 7) return P.leaf[3];
      if (Math.abs(mu - 6) + Math.abs(mv - 4) <= 1) return mu === 6 && mv === 4 ? P.acc[5] : P.acc[3];
      return wash;
    }
    case "wainscot": {
      // Georgian / Victorian / Haussmannian recessed timber wainscot below a moulded chair rail.
      if (v >= 20) {
        if (Math.abs(p.seed) % 2 === 0) return wallPattern("wallpaper", p, P, u, v);
        // Subtle tonal Regency pinstripe above the chair rail rather than loud awning bars.
        return ((u % 6) + 6) % 6 < 2 ? mix(wash, P.acc[3], 0.14) : wash;
      }
      if (v === 19) return Tr[5];
      if (v === 18) return Tr[3];
      if (v === 17) return Tr[1];
      const pu = ((u % 18) + 18) % 18, pv = v - 5;
      if (pu === 0 || pu === 17) return Tr[1];
      if (pu >= 3 && pu <= 14 && pv >= 2 && pv <= 9) {
        if (pv === 9 || pu === 3) return Tr[1];
        if (pv === 2 || pu === 14) return Tr[4];
        return mix(Tr[2], P.wood[2], 0.35);
      }
      return pu === 1 ? Tr[4] : Tr[3];
    }
    case "azulejo": {
      // Iberian / Colonial / Delft tin-glazed cobalt & ochre ceramic tilework.
      const tu = ((u % 10) + 10) % 10, tv = ((v % 10) + 10) % 10;
      const glaze = 0xede8dc, cobalt = 0x264b8c, cobaltLt = 0x4c78b8, ochre = 0xc8963a;
      if (tu === 0 || tv === 0) return mix(glaze, P.stone[2], 0.32);
      const dx = Math.abs(tu - 5), dy = Math.abs(tv - 5), dm = dx + dy;
      if (dm === 0) return ochre;
      if (dm === 1 || dm === 2) return cobalt;
      if (dx === 2 && dy === 2) return cobaltLt;
      if (tu === 1 || tv === 1) return mix(glaze, 0xffffff, 0.25);
      return dm === 4 ? cobaltLt : glaze;
    }
    case "log": {
      // Horizontal peeled-timber logs (Russian izba, Nordic cabin) with rounded upper-lit cylinders and pale chinking.
      const lv = ((v - 5) % 9 + 9) % 9, row = Math.floor((v - 5) / 9);
      if (lv === 0) return mix(P.linen[3], W[1], 0.35);
      const grain = hash(u >> 3, row, p.seed + 17) < 0.2 ? -0.1 : 0;
      const band = lv === 1 ? W[1] : lv === 2 ? W[2] : lv <= 4 ? W[3] : lv <= 6 ? W[4] : lv === 7 ? W[5] : W[2];
      return grain ? scale(band, 0.9) : band;
    }
    case "coral-niche": {
      // Swahili zidaka carved coral-rag plaster niches in repeating pointed wall alcoves.
      const nu = ((u % 20) + 20) % 20;
      if (v >= 42) return v === 42 ? W[1] : v === 43 ? W[5] : wash;
      const dx = Math.abs(nu - 10);
      const inNiche = v >= 16 && v < 36 && dx < (v > 29 ? Math.max(0, 5.5 - (v - 29) * 0.85) : 5.5);
      if (inNiche) {
        if (dx >= (v > 29 ? Math.max(0, 4.5 - (v - 29) * 0.85) : 4.5) || v === 16) return W[1];
        return mix(W[1], P.stone[1], 0.45);
      }
      if (v === 15 && dx <= 5) return W[5];
      return wash;
    }
    case "taqcheh": {
      // Persian / Timurid / Ottoman pointed plaster wall alcoves with turquoise haft-rang spandrels.
      const nu = ((u % 24) + 24) % 24, dx = Math.abs(nu - 12);
      if (v < 16) return wallPattern("zellige", p, P, u, v);
      if (v === 16) return P.brass[4];
      const archLim = v > 31 ? Math.max(0, 7 - (v - 31) * 0.9) : 7;
      if (v >= 19 && v < 39 && dx < archLim) {
        if (dx >= archLim - 1.1) return nu < 12 ? W[1] : W[5];
        return mix(wash, W[1], 0.32);
      }
      if (v >= 31 && v < 41 && dx >= archLim && dx < 9) {
        return (u + v) % 3 === 0 ? 0x267c8c : 0x385e82;
      }
      return wash;
    }
    case "tapa": {
      // Polynesian lashed dark timber posts with warm geometric tapa barkcloth wall panels.
      const pu = ((u % 24) + 24) % 24;
      if (pu < 3) return pu === 0 ? P.wood[4] : pu === 2 ? P.wood[1] : P.wood[2];
      if (v === 16 || v === 34) return (u & 1) ? P.wood[1] : P.straw[4];
      const gu = ((pu - 3) % 7 + 7) % 7, gv = v % 8;
      const tri = Math.abs(gu - 3) + Math.abs(gv - 4) <= 2;
      return tri ? (Math.floor(u / 24) % 2 ? 0x3a241a : 0x8e3a24) : wash;
    }
    case "kente-plaster": {
      // West African sculpted earthen wall with red-ochre base dado and narrow woven indigo/gold strip hangings.
      if (v < 15) return v === 14 ? 0x5c2418 : mix(0x9a3d28, W[2], vnoise(u, v, 8, p.seed) * 0.35);
      const pu = ((u % 28) + 28) % 28;
      if (pu >= 11 && pu <= 16 && v >= 18 && v <= 41) {
        const band = Math.floor(v / 3) % 3;
        return band === 0 ? 0x22386c : band === 1 ? ((pu + v) & 1 ? 0xdca834 : 0x22386c) : 0xa43424;
      }
      if (pu === 0 || pu === 1) return pu === 0 ? W[4] : W[2];
      return wash;
    }
    case "fresco": {
      // Painted saints in a row above painted marble, as in a Byzantine or Romanesque church.
      if (v < 20) return v === 19 ? Tr[4] : vnoise(u, v, 6, p.seed) > 0.55 ? W[4] : mix(W[3], P.stone[4], 0.4);
      if (v < 22 || v > 45) return v > 45 ? A[1] : Tr[2];
      const k = ((u % 12) + 12) % 12 - 5.5, fv = v - 22, d = Math.hypot(k, fv - 16.5);
      if (d < 1.8) return d < 1.2 ? 0xd0a07a : 0x8a5a3a;
      if (d < 3.4) return d < 2.6 ? P.brass[4] : P.brass[2];
      if (fv >= 2 && fv < 14 && Math.abs(k) <= (fv < 5 ? 2.5 : 2)) {
        const R = Math.floor(u / 12) % 3 === 0 ? P.acc : Math.floor(u / 12) % 3 === 1 ? ramp("#2a4a9a") : ramp("#e8e0d0");
        return Math.abs(k) < 0.6 ? R[1] : k < 0 ? R[4] : R[2];
      }
      if (fv < 2) return mix(P.leaf[1], W[1], 0.4);
      return fv > 21 ? P.brass[3] : 0x24345e;
    }
    case "whakairo": {
      // A wharenui: carved poupou ancestors in red ochre, paua eyes, between
      // tukutuku lattice panels; kowhaiwhai scrolls painted on the rafters above.
      if (v >= 42) {
        const k = Math.abs(v - 45 - 2 * Math.sin(u * 0.39));
        if (k < 0.8) return 0xf0e8d8;
        if (Math.hypot((((u % 16) + 16) % 16) - 4, v - 45 + 1.5) < 1.6) return 0xf0e8d8;
        return v === 42 || v === 48 ? 0x1a1412 : 0x8a2418;
      }
      const pu = ((u % 24) + 24) % 24, panel = Math.floor(u / 24);
      if (pu === 10 || pu === 23) return Tr[1];
      if (pu < 10) {
        const x = pu, y = v - 5, red = 0x8a2a1e;
        if (y < 0) return Tr[1];
        const flute = (x + y) % 3 === 0 ? scale(red, 0.72) : x === 0 ? scale(red, 0.8) : x === 9 ? scale(red, 0.6) : red;
        const eye = Math.min(Math.hypot(x - 2.5, y - 31), Math.hypot(x - 6.5, y - 31));
        if (y >= 25) {
          if (Math.hypot((x - 4.5) / 4.6, (y - 30.5) / 5.6) > 1) return 0x2a1810;
          if (eye < 0.9) return 0x1a1412;
          if (eye < 1.9) return eye < 1.4 ? 0x6ac0b0 : 0x2a7a7a;
          if (y < 27 && x >= 4 && x <= 5) return 0xc04a2a;
          return flute;
        }
        if (y >= 12) {
          if (Math.abs(x - 4.5) > 3.6 + (y === 18 || y === 19 ? 1 : 0)) return 0x2a1810;
          if (y === 18 || y === 19) return y === 18 ? mix(red, 0xffffff, 0.15) : scale(red, 0.7);
          return flute;
        }
        if (x === 4 || x === 5 || x === 0 || x === 9) return 0x2a1810;
        return flute;
      }
      const x = pu - 11, y = v - 5, i = x >> 1, j = y >> 1;
      const reed = x % 2 ? P.straw[3] : P.straw[4];
      if (y < 0 || x > 11) return reed;
      const on = panel % 2
        ? ((j + Math.abs(i - 2.5) * 2) % 6 < 1.5)
        : ((j - (i >> 1) * 2) % 8 === 0 || ((i & 1) === 1 && (j - (i >> 1) * 2) % 8 === 1));
      if (!on) return (y & 1) ? reed : mix(reed, P.straw[2], 0.3);
      return (x + y) & 1 ? (panel % 4 < 2 ? 0xece4d0 : 0x1a1614) : (panel % 4 < 2 ? 0x1a1614 : 0xd8a040);
    }
    case "spathe": {
      // A Sepik haus tambaran: sheets of sago spathe sewn edge to edge, each painted with an ancestor's face in ochres.
      if (v >= 42) {
        const t = (((u % 8) + 8) % 8);
        return Math.abs(t - 4) < 48 - v - 1 ? (Math.floor(u / 8) % 2 ? 0xe8dcc4 : 0xa83a24) : 0x1e1612;
      }
      const pu = ((u % 16) + 16) % 16, x = pu, y = v - 5, panel = Math.floor(u / 16);
      if (pu === 0) return (v & 1) ? 0x8a7a5a : 0x1e1612;
      const ground = mix(0x2a1e16, W[1], 0.2);
      if (y < 0) return ground;
      const face = Math.hypot((x - 8) / 6.6, (y - 19) / 15.5);
      const ochre = panel % 2 ? 0xa8442a : 0xc89a3a, other = panel % 2 ? 0xc89a3a : 0xa8442a;
      if (face > 1.05) return (x + y) % 5 === 0 ? mix(ground, 0xe8dcc4, 0.25) : ground;
      if (face > 0.9) return 0xe8dcc4;
      const eye = Math.min(Math.hypot(x - 5, y - 24), Math.hypot(x - 11, y - 24));
      if (eye < 1) return 0x1a1412;
      if (eye < 2) return 0xe8dcc4;
      if (eye < 3) return other;
      if (eye < 3.8) return 0x1a1412;
      if ((x === 8 || x === 7) && y > 9 && y < 22) return 0xe8dcc4;
      if (y >= 8 && y <= 9 && Math.abs(x - 7.5) < 3) return 0xe8dcc4;
      if (y > 28 && Math.abs((y - 28) - Math.abs(x - 7.5)) < 0.8) return 0x1a1412;
      return (x + y) % 7 === 0 ? scale(ochre, 0.85) : ochre;
    }
    case "ashlar": {
      // Inca masonry: coursed blocks fitted without mortar, each face pillowed;
      // trapezoidal niches along it, and in a temple of the Sun a band of gold.
      const nu = ((u % 32) + 32) % 32, inset = (v - 12) * 0.08;
      if (v >= 12 && v < 36 && Math.abs(nu - 16) < 5.5 - inset) return Math.abs(nu - 16) > 4.5 - inset || v === 35 ? P.stone[1] : 0x2a2420;
      if (p.finish === 2 && v >= 38 && v < 42) return v === 38 ? P.brass[5] : v === 41 ? P.brass[2] : P.brass[(u + v) % 5 === 0 ? 5 : 4];
      const row = Math.floor(v / 7), off = Math.floor(hash(row, 3, p.seed) * 9), bw = 9 + Math.floor(hash(Math.floor((u + off) / 11), row, p.seed) * 4);
      const bu = (((u + off) % bw) + bw) % bw, bv = v % 7;
      if (bu === 0 || bv === 0) return scale(P.stone[1], 0.8);
      const edge = Math.min(bu, bw - bu, bv, 7 - bv);
      const base = mix(P.stone[2 + Math.floor(hash(Math.floor((u + off) / bw), row, p.seed + 3) * 2)], W[3], 0.3);
      return edge === 1 ? (bu === 1 || bv === 1 ? mix(base, P.stone[5], 0.35) : scale(base, 0.85)) : base;
    }
    case "frieze": {
      // Moche relief painted on adobe, as at the Huaca de la Luna: a register of
      // diamonds each holding a face, a register of stepped waves, red bands between.
      const red = 0xa83a24, yel = 0xe0b040, wht = 0xece4d0, blk = 0x1a1412;
      if (v < 17 || v >= 45) return v === 16 || v === 45 ? blk : v < 17 ? mix(red, W[2], 0.2) : red;
      if (v < 32) {
        const k = ((u % 16) + 16) % 16, h = v - 17, d = Math.abs(k - 8) + Math.abs(h - 7.5);
        if (d < 1.5) return blk;
        if (d < 3) return (Math.abs(k - 8) < 1 && h > 7) ? red : yel;
        if (d < 4) return blk;
        if (d < 6.5) return Math.floor(u / 16) % 2 ? wht : red;
        return d < 7.5 ? blk : yel;
      }
      if (v === 32 || v === 44) return blk;
      const k = ((u % 12) + 12) % 12, h = v - 33;
      const step = k < 6 ? Math.min(k, 3) * 3 : 9 - Math.min(k - 6, 3) * 3;
      return h >= step && h < step + 2 ? blk : h < step ? yel : wht;
    }
    case "band":
      // A lower wall painted one colour, as the red dadoes of Aztec and Pompeian rooms.
      return v === 14 ? A[1] : mix(A[2], A[3], vnoise(u, v, 7, p.seed) * 0.6);
    case "reed": {
      if (v % 12 === 0) return P.straw[4];
      return u % 2 === 0 ? W[2] : W[3 + (hash(u, v >> 3, p.seed) < 0.3 ? 1 : 0)];
    }
    default:
      return wash;
  }
}

/** Hand-knotted carpets in natural dyes: madder, indigo, weld, walnut, undyed
 * ivory. Each scheme follows a weaving tradition; the field design, border
 * motif and abrash (the banding of wool dyed in batches) vary by seed. */
const DYE = {
  madder: 0x9c2a24, deep: 0x6a1a1e, rose: 0xc46e5c, indigo: 0x1e2c5c, blue: 0x3a5a8e, sky: 0x86a4c4,
  ivory: 0xe4d8bc, camel: 0xb48e5a, weld: 0xcca23a, green: 0x3e6a4a, walnut: 0x4a3020, black: 0x221a1e,
};
type Scheme = { field: number; border: number; guard: number; medal: number; core: number; accent: number; line: number; designs: string[] };
const SCHEMES: Scheme[] = [
  { field: DYE.madder, border: DYE.indigo, guard: DYE.ivory, medal: DYE.indigo, core: DYE.ivory, accent: DYE.weld, line: DYE.walnut, designs: ["heriz", "herati", "medallion"] },
  { field: DYE.indigo, border: DYE.madder, guard: DYE.ivory, medal: DYE.madder, core: DYE.ivory, accent: DYE.sky, line: DYE.black, designs: ["medallion", "herati", "boteh"] },
  { field: DYE.ivory, border: DYE.deep, guard: DYE.indigo, medal: DYE.madder, core: DYE.indigo, accent: DYE.green, line: DYE.walnut, designs: ["medallion", "herati"] },
  { field: DYE.rose, border: DYE.walnut, guard: DYE.ivory, medal: DYE.indigo, core: DYE.weld, accent: DYE.ivory, line: DYE.black, designs: ["boteh", "garden", "heriz"] },
  { field: 0xd8b8a0, border: DYE.blue, guard: DYE.ivory, medal: DYE.rose, core: DYE.sky, accent: DYE.green, line: DYE.walnut, designs: ["medallion", "boteh"] },
  { field: DYE.deep, border: DYE.madder, guard: DYE.ivory, medal: DYE.ivory, core: DYE.indigo, accent: DYE.black, line: DYE.black, designs: ["gul"] },
  { field: DYE.deep, border: DYE.indigo, guard: DYE.weld, medal: DYE.ivory, core: DYE.madder, accent: DYE.green, line: DYE.black, designs: ["medallion", "garden"] },
];
const shade = (c: number, k: number) => (k > 0 ? mix(c, 0xffffff, k) : scale(c, 1 + k));

/** The colour of a carpet `w` by `h` px at (u, v); `design` forces one, as "prayer". */
export function carpetColor(u: number, v: number, w: number, h: number, seed: number, design?: string): number {
  const S = SCHEMES[seed % SCHEMES.length];
  const kind = design ?? S.designs[Math.floor(hash(seed, 7, 1) * S.designs.length)];
  if (kind === "prayer") {
    const dx = Math.abs(u - (w-1)/2), shoulder = 2 + Math.floor(dx*.75);
    if (v === 0 || v === h-1) return S.border;
    if (v === 1 || v === h-2) return u % 4 === 0 ? S.accent : S.guard;
    if (v < shoulder || dx > w/2-2) return S.border;
    if (v === shoulder) return mix(S.guard,S.field,.32);
    return (v & 3) === 1 ? shade(S.field,.07) : S.field;
  }
  if (v === 0 || v === h - 1) return u % 2 ? DYE.ivory : shade(DYE.ivory, -0.25);
  const e = Math.min(u, v - 1, w - 1 - u, h - 2 - v);
  const bw = Math.max(2, Math.min(7, Math.round(Math.min(w, h) * 0.12)));
  if (e === 0) return S.line;
  if (e === 1) return (u + v) % 4 < 2 ? S.guard : shade(S.guard, -0.2);
  if (e < 2 + bw) {
    // The main border: a rosette and leaf repeat running along it.
    const along = v - 1 === e || h - 2 - v === e ? u : v, across = e - 2, mid = (bw - 1) / 2;
    const k = ((along % 8) + 8) % 8, d = Math.abs(k - 4) + Math.abs(across - mid);
    if (d <= 0.6) return S.accent;
    if (d <= 1.6) return S.guard;
    if (Math.abs(across - mid) < 0.6 && (k === 0 || k === 7)) return S.medal;
    return S.border;
  }
  if (e === 2 + bw) return S.line;
  if (e === 3 + bw) return (u + v) % 3 ? S.guard : S.accent;
  const inset = 4 + bw, fu = u - inset, fv = v - 1 - inset, fw = w - 2 * inset, fh = h - 2 - 2 * inset;
  // Abrash: bands of the field a shade off where a fresh dye lot was used.
  const band = hash(Math.floor(fv / 5), seed, 3);
  const field = band < 0.25 ? shade(S.field, 0.07) : band > 0.85 ? shade(S.field, -0.1) : S.field;
  const cx = (fw - 1) / 2, cy = (fh - 1) / 2, dx = Math.abs(fu - cx), dy = Math.abs(fv - cy);
  switch (kind) {
    case "gul": {
      const cw = 14, ch = 10, gx = ((fu % cw) + cw) % cw - (cw - 1) / 2, gy = ((fv % ch) + ch) % ch - (ch - 1) / 2;
      const m = Math.max(Math.abs(gx) * 0.8 + Math.abs(gy) * 0.5, Math.abs(gx) * 0.55, Math.abs(gy) * 0.95);
      if (m > 4.3 && m < 4.9) return S.line;
      if (m < 4.3) return m < 1.3 ? S.accent : (gx > 0) !== (gy > 0) ? S.medal : S.core;
      return Math.abs(gx) < 0.6 && Math.abs(gy) > 4 ? S.line : field;
    }
    case "garden": {
      const cs = 10, gx = ((fu % cs) + cs) % cs, gy = ((fv % cs) + cs) % cs;
      if (gx === 0 || gy === 0) return S.guard;
      const panel = [S.field, S.medal, DYE.green, S.core][Math.floor(hash(Math.floor(fu / cs), Math.floor(fv / cs), seed) * 4)];
      const tx = Math.abs(gx - 5), ty = gy - 2;
      if (ty >= 0 && ty < 6 && tx <= ty * 0.5) return ty === 5 ? DYE.walnut : panel === DYE.green ? DYE.weld : DYE.green;
      return panel;
    }
    case "boteh": {
      const cw = 8, ch = 10, row = Math.floor(fv / ch), gx = ((fu + (row % 2) * 4) % cw + cw) % cw, gy = ((fv % ch) + ch) % ch;
      const body = Math.hypot(gx - 3.5, gy - 6) < 2.4, tip = gy >= 2 && gy < 5 && Math.abs(gx - (5 - (gy - 2) * 0.7)) < 0.8;
      if (body || tip) return Math.hypot(gx - 3.5, gy - 6) < 1 ? S.accent : row % 2 ? S.medal : S.core;
      return field;
    }
    case "herati": {
      const p = 8, a = ((fu + fv) % p + p) % p, b = ((fu - fv) % p + p) % p;
      if (a === 0 || b === 0) return S.border;
      const qx = ((fu % p) + p) % p, qy = ((fv % p) + p) % p;
      if (Math.abs(qx - 4) + Math.abs(qy - 0) <= 1 || Math.abs(qx - 0) + Math.abs(qy - 4) <= 1) return S.accent;
      return field;
    }
    default: {
      // A central medallion with pendants, quartered corner pieces, small flowers scattered over the field.
      const stepped = kind === "heriz" ? 2 : 1;
      const sx = Math.floor(dx / stepped) * stepped, sy = Math.floor(dy / stepped) * stepped;
      const m = sx / Math.max(3, fw * 0.3) + sy / Math.max(3, fh * 0.34);
      const pend = Math.abs(fu - cx) / Math.max(2, fw * 0.08) + Math.abs(dy - fh * 0.42) / Math.max(2, fh * 0.07);
      const corner = Math.min(fu, fw - 1 - fu) / Math.max(3, fw * 0.24) + Math.min(fv, fh - 1 - fv) / Math.max(3, fh * 0.24);
      if (m < 0.16) return S.accent;
      if (m < 0.48) return m > 0.42 ? S.line : S.core;
      if (m < 0.56) return S.guard;
      if (m < 1) return m > 0.94 ? S.line : (Math.floor(sx + sy) % 4 === 0 ? S.accent : S.medal);
      if (pend < 1) return pend > 0.7 ? S.line : S.medal;
      if (corner < 1) return corner > 0.88 ? S.line : corner < 0.4 ? S.accent : S.border;
      if (fu % 6 === 3 && fv % 6 === 3) return S.accent;
      if ((fu % 6 === 3 && (fv % 6 === 2 || fv % 6 === 4)) || (fv % 6 === 3 && (fu % 6 === 2 || fu % 6 === 4))) return S.guard;
      return field;
    }
  }
}

/** Open-air floor is paved whatever the rooms around it are floored with. */
const OPEN_FLOORS: FloorPattern[] = ["earth", "sand", "flag", "terrazzo", "tile", "brick", "lime", "signinum", "terracotta", "mosaic", "checker-marble"];
/** An open court keeps a floor that can lie under the sky; boards, mats and carpets become paving. */
export const courtParams = (p: RoomParams): RoomParams => p.shape === "terrace" ? p : ({ ...p, floorPattern: OPEN_FLOORS.includes(p.floorPattern) ? p.floorPattern : p.floorPattern === "rushes" ? "earth" : "flag", wear: p.wear * 0.5 });

/** Signed pixel distance from the outside edge of the processional path. */
export function stupaPathEdge(p: RoomParams, u: number, v: number) {
  return Math.hypot(u - p.w*8, (v - p.d*8)*1.15) - Math.min(p.w, p.d)*5;
}

export function floorColor(p: RoomParams, P: Palette, u: number, v: number) {
  // Floors stay quiet so the people on them read: every variation is within
  // one ramp step, seams are a single soft pixel, nothing is scattered.
  const F = P.floor, n = hash(u, v, p.seed + 3);
  const soft = (t: number) => mix(F[2], F[3], t);
  let c: number;
  switch (p.floorPattern) {
    case "tile": {
      const lu = ((u % 16) + 16) % 16, lv = ((v % 16) + 16) % 16, tu = Math.floor(u / 16), tv = Math.floor(v / 16);
      if (lu === 0 || lv === 0) c = mix(F[1], F[2], 0.45);
      else {
        c = soft((tu + tv) & 1 ? 0.35 : 0.7);
        if (hash(tu, tv, p.seed) < 0.07) c = mix(c, P.acc[3], 0.3);
        if (lu === 1 || lv === 1) c = mix(c, F[4], 0.18);
        else if (lu === 15 || lv === 15) c = mix(c, F[1], 0.12);
      }
      break;
    }
    case "brick": {
      // Square baked bricks set in bitumen, now and then one stamped with a king's name.
      const lu = ((u % 8) + 8) % 8, lv = ((v % 8) + 8) % 8, k = hash(Math.floor(u / 8), Math.floor(v / 8), p.seed);
      if (lu === 0 || lv === 0) c = mix(F[1], F[2], 0.7);
      else {
        c = soft(0.3 + k * 0.35);
        if (k < 0.05 && lu >= 3 && lu <= 5 && lv >= 3 && lv <= 4) c = mix(c, F[1], 0.3);
      }
      break;
    }
    case "lime": {
      // Lime plaster laid wet and trowelled smooth, with the odd hairline crack.
      c = mix(mix(F[3], 0xe8dcc0, 0.45), F[4], vnoise(u, v, 22, p.seed) * 0.3);
      if (Math.abs(vnoise(u, v, 40, p.seed + 9) - 0.5) < 0.008) c = mix(c, F[1], 0.18);
      break;
    }
    case "signinum": {
      // Opus signinum: crushed tile in lime, set with white tesserae in a lattice.
      c = mix(mix(F[2], 0xa8583c, 0.5), F[3], vnoise(u, v, 14, p.seed) * 0.35 + (hash(u, v, p.seed) < 0.1 ? 0.2 : 0));
      if ((u + v) % 12 === 0 && (u - v + 1200) % 24 === 0) c = mix(c, 0xe8e0d0, 0.75);
      break;
    }
    case "parquet": {
      const hz = (((u >> 4) + (v >> 4)) & 1) === 0, lu = u & 15, lv = v & 15;
      if (lu === 0 || lv === 0) c = mix(F[1], F[2], 0.5);
      else if (hz ? lv % 4 === 0 : lu % 4 === 0) c = mix(F[1], F[2], 0.7);
      else c = soft(0.3 + hash(hz ? lv >> 2 : lu >> 2, (u >> 4) * 31 + (v >> 4), p.seed) * 0.4);
      break;
    }
    case "earth":
    case "rushes":
      c = soft(0.2 + vnoise(u, v, 30, p.seed + 7) * 0.45 + vnoise(u, v, 9, p.seed + 8) * 0.12);
      break;
    case "mat": {
      // Tatami: mats of 1 by 2, turned alternately in blocks, cloth-edged on their long sides.
      const bu = Math.floor(u / 32), bv = Math.floor(v / 32), across = (bu + bv) % 2 === 0;
      const lu = ((u % 32) + 32) % 32, lv = ((v % 32) + 32) % 32;
      const long = across ? lv % 16 : lu % 16, short = across ? lu : lv;
      if (long < 2 || long > 13) c = long === 0 || long === 15 ? mix(P.acc[0], F[0], 0.6) : mix(P.acc[1], F[1], 0.65);
      else if (short === 0) c = mix(F[1], F[2], 0.6);
      else c = (across ? (lv & 1) : (lu & 1)) ? F[3] : mix(F[3], F[4], 0.4);
      break;
    }
    case "sand":
      c = mix(F[3], F[4], vnoise(u, v, 24, p.seed) * 0.35);
      if (Math.sin(u * 0.22 + v * 0.5 + Math.sin(u * 0.05) * 3) > 0.95) c = mix(c, F[4], 0.25);
      break;
    case "flag": {
      const st = stones(u, v, 17, 13, p.seed + 30);
      if (st.e < 1.1) c = mix(F[1], F[2], 0.5);
      else {
        c = soft(0.25 + hash(st.id, 0, p.seed) * 0.5);
        if (st.e < 2.2) c = st.dx + st.dy < 0 ? mix(c, F[4], 0.2) : mix(c, F[1], 0.15);
      }
      break;
    }
    case "carpet": {
      // Large rugs over felt: a flat field, one border, one medallion.
      const row = Math.floor(v / 44), off = Math.floor(hash(row, 3, p.seed) * 30), cu = Math.floor((u + off) / 60);
      const lu = (u + off) % 60, lv = v % 44;
      const e = Math.min(lu - 2, lv - 2, 57 - lu, 41 - lv);
      if (hash(cu, row, p.seed + 5) < 0.2 || e < 0) {
        c = soft(0.4);
        break;
      }
      c = carpetColor(lu, lv, 60, 44, Math.floor(hash(cu, row, p.seed) * 9973));
      break;
    }
    case "paper":
      c = u % 16 === 0 || v % 16 === 0 ? mix(F[2], F[3], 0.4) : mix(F[3], F[4], ((u + v) % 16) < 3 ? 0.35 : 0.15);
      break;
    case "terrazzo": {
      c = mix(F[3], F[4], vnoise(u, v, 24, p.seed) * 0.4);
      const chip = hash(u >> 1, v >> 1, p.seed + 4);
      if (chip < 0.05) c = mix(c, [P.linen[5], P.stone[2], P.acc[3], F[1]][Math.floor(chip * 80) % 4], 0.35);
      const dd = Math.abs((((u + 32) % 64) + 64) % 64 - 32) + Math.abs((((v + 32) % 64) + 64) % 64 - 32);
      if (dd === 26 || dd === 20) c = mix(P.brass[4], c, 0.2);
      break;
    }
    case "broadloom": {
      // Fitted carpet: one colour, a small diamond repeat, a pile that shades as it is walked.
      const du = ((u % 12) + 12) % 12 - 6, dv = ((v % 12) + 12) % 12 - 6, dm = Math.abs(du) + Math.abs(dv);
      c = dm === 3 ? mix(F[3], P.brass[3], 0.35) : dm < 2 ? F[4] : soft(0.45 + vnoise(u, v, 18, p.seed) * 0.2);
      break;
    }
    case "overlook-hex": {
      // David Hicks interlocking hexagon carpet: burnt-orange, crimson-red, and espresso-brown geometric repeat.
      const row = Math.round(v / 18);
      let bestH = 99, bestAx = 99, bestAy = 99;
      for (let dr = -1; dr <= 1; dr++) {
        const rr = row + dr, cy = rr * 18, shift = (rr & 1) ? 11 : 0;
        const col = Math.round((u - shift) / 22);
        for (let dc = -1; dc <= 1; dc++) {
          const cx = (col + dc) * 22 + shift;
          const ax = Math.abs(u - cx), ay = Math.abs(v - cy);
          const h = Math.max(ax, ax * 0.5 + ay * 0.866);
          if (h < bestH) (bestH = h), (bestAx = ax), (bestAy = ay);
        }
      }
      const pile = vnoise(u, v, 10, p.seed + 19);
      const bridge = bestAy > 6.2 && bestAx < 1.8;
      if (bestH < 3.6) c = mix(0x88141c, 0xb6242c, 0.35 + pile * 0.5);
      else if (bestH < 5.1 || bestH >= 8.9 || bridge) c = mix(0x2e160e, 0x4c2618, pile * 0.65);
      else c = mix(0xc84e18, 0xec782c, 0.3 + pile * 0.55);
      break;
    }
    case "snow-ground": {
      // Painterly Stardew alpine snow: crisp cool white-blue drifts and subtle wind ripples.
      const drift = vnoise(u, v, 26, p.seed + 5), fine = vnoise(u, v, 8, p.seed + 13);
      const ripple = Math.sin(u * 0.14 + v * 0.36 + drift * 3.2) > 0.88;
      c = drift > 0.62 ? 0xf2f8ff : drift > 0.32 ? 0xe0ecf8 : 0xcce0f2;
      if (ripple) c = mix(c, 0xffffff, 0.55);
      else if (fine < 0.22) c = mix(c, 0xb8cfe6, 0.45);
      if (hash(u, v, p.seed + 41) < 0.012) c = 0xffffff;
      break;
    }
    case "linoleum": {
      // Soft 16px vintage kitchen tiles: gentle alternating tone, fine grout, subtle corner diamond.
      const lu = ((u % 16) + 16) % 16, lv = ((v % 16) + 16) % 16;
      const tu = Math.floor(u / 16), tv = Math.floor(v / 16);
      const alt = ((tu + tv) & 1) === 0;
      const base = alt ? mix(F[3], P.linen[5], 0.52) : mix(F[3], P.linen[4], 0.24);
      const corner = Math.min(lu, 16 - lu) + Math.min(lv, 16 - lv);
      if (lu === 0 || lv === 0) c = mix(F[2], P.linen[3], 0.45);
      else if (corner <= 2) c = mix(P.acc[2], F[2], 0.45);
      else if (lu === 1 || lv === 1) c = mix(base, P.linen[5], 0.2);
      else c = mix(base, F[4], hash(tu, tv, p.seed) * 0.08);
      break;
    }
    case "herringbone": {
      // Interlocking oak/walnut herringbone parquet: quiet alternating blocks with subtle grain.
      const sx = Math.floor((u + v) / 10), sy = Math.floor((u - v + 4096) / 10);
      const lu = ((u + v) % 10 + 10) % 10, lv = ((u - v) % 10 + 10) % 10;
      const horiz = ((sx + sy) & 1) === 0;
      const seam = horiz ? (lu === 0 || lv === 0 || lv === 5) : (lv === 0 || lu === 0 || lu === 5);
      if (seam) c = mix(F[1], F[2], 0.65);
      else {
        const tone = 0.34 + hash(sx, sy, p.seed + 11) * 0.34;
        c = soft(tone + (horiz ? 0.06 : -0.04));
        if ((horiz && lv === 1) || (!horiz && lu === 1)) c = mix(c, F[4], 0.14);
      }
      break;
    }
    case "terracotta": {
      // Hand-pressed Mediterranean / Iberian quarry tiles with kiln tone drift and lime grout.
      const lu = ((u % 14) + 14) % 14, lv = ((v % 14) + 14) % 14;
      const tu = Math.floor(u / 14), tv = Math.floor(v / 14);
      if (lu === 0 || lv === 0) c = mix(P.linen[3], F[1], 0.52);
      else {
        const k = hash(tu, tv, p.seed + 23);
        c = mix(F[2], F[4], 0.25 + k * 0.45);
        if (lu === 1 || lv === 1) c = mix(c, F[5], 0.18);
        else if (lu === 13 || lv === 13) c = mix(c, F[1], 0.15);
      }
      break;
    }
    case "mosaic": {
      // Classical Roman / Byzantine quiet tesserae field with delicate border braid.
      const tu = ((u % 4) + 4) % 4, tv = ((v % 4) + 4) % 4;
      const bx = Math.min(u, p.w * 16 - 1 - u), by = Math.min(v, p.d * 16 - 1 - v), edge = Math.min(bx, by);
      if (edge >= 10 && edge <= 15) {
        c = (edge === 10 || edge === 15) ? F[1] : ((u + v) & 4) ? P.acc[3] : P.linen[4];
      } else if (tu === 0 || tv === 0) {
        c = mix(F[2], F[1], 0.35);
      } else {
        const k = hash(u >> 2, v >> 2, p.seed + 29);
        c = ((u >> 2) + (v >> 2)) % 8 === 0 && k < 0.35 ? mix(F[3], P.acc[3], 0.35) : soft(0.45 + k * 0.35);
      }
      break;
    }
    case "woven-mat": {
      // Braided palm / pandanus lauhala diagonal mat weave with dark border piping.
      const mu = ((u % 12) + 12) % 12, mv = ((v % 12) + 12) % 12;
      const diag = (((u + v) >> 2) & 1) === 0;
      if (u % 32 === 0 || v % 32 === 0) c = mix(F[1], P.wood[1], 0.55);
      else c = diag ? mix(F[3], F[4], (mu & 1) ? 0.45 : 0.2) : mix(F[2], F[3], (mv & 1) ? 0.5 : 0.25);
      break;
    }
    case "checker-marble": {
      // Dutch, Venetian or Georgian diagonal slabs, grey and cream: true black shouts down whoever stands on it.
      const su = Math.floor((u + v) / 18), sv = Math.floor((u - v + 4096) / 18);
      const lu = ((u + v) % 18 + 18) % 18, lv = ((u - v) % 18 + 18) % 18;
      const dark = ((su + sv) & 1) === 0;
      const vein = vnoise(u, v, 12, p.seed + 31);
      if (lu === 0 || lv === 0) c = mix(P.stone[1], F[1], 0.5);
      else if (dark) c = mix(0x958e90, 0xa9a2a3, vein * 0.6);
      else c = mix(0xdcd3c3, 0xe9e2d5, 0.2 + vein * 0.5);
      break;
    }
    default: {
      // Warm Stardew-style wood planks: seeded board width (6/8/10px) with staggered butt ends, soft bevel and grain.
      const bw = [6, 8, 10][Math.abs(p.seed) % 3];
      const row = Math.floor(v / bw), lv = v % bw, su = u + Math.floor(hash(row, 0, p.seed) * 96);
      const j = (i: number) => Math.floor((hash(i, row, p.seed + 3) - 0.5) * 24);
      let b = Math.floor(su / 64);
      if (su < b * 64 + j(b)) b--;
      const at = su - (b * 64 + j(b));
      if (lv === bw - 1 || at === 0) c = mix(F[1], F[2], 0.72);
      else {
        const tone = [0.36, 0.48, 0.6, 0.52][Math.floor(hash(b, row, p.seed) * 4)];
        c = soft(tone);
        if (lv === 0) c = mix(c, F[4], 0.16);
        else if (lv === bw - 2) c = mix(c, F[2], 0.1);
        else if (lv === (bw >> 1) && hash(b + (at >> 3), row, p.seed + 19) < 0.22) c = mix(c, F[2], 0.14);
        if ((at === 2 || at === 3) && (lv === 1 || lv === bw - 3) && hash(b, row, p.seed + 7) < 0.35) c = mix(c, F[1], 0.28);
      }
    }
  }
  if (p.wear > 0) c = mix(c, F[1], vnoise(u, v, 40, p.seed + 11) * p.wear * 0.18);
  void n;
  if (p.shape === "terrace" && ["stupa","dagoba","zedi"].includes(p.styles.altar ?? "")) {
    const edge = stupaPathEdge(p,u,v);
    if (Math.abs(edge)<2) return edge<0 ? F[1] : F[4];
    if (edge<0 && edge>-19) c=mix(c,F[4],.24);
  }
  return c;
}

type Rule = { w: number; d: number; place: "wall" | "corner" | "centre" | "any" | "fire" | "side"; by?: Kind[] };
const RULES: Partial<Record<Kind, Rule>> = {
  chest: { w: 1, d: 1, place: "wall" }, jars: { w: 2, d: 1, place: "wall", by: ["vat"] }, basket: { w: 1, d: 1, place: "any", by: ["loom", "spinwheel", "bolts", "sacks"] },
  crate: { w: 1, d: 1, place: "wall", by: ["sacks", "fixture"] }, sacks: { w: 1, d: 1, place: "corner", by: ["quern", "fixture", "crate"] }, plant: { w: 1, d: 1, place: "corner", by: ["window"] },
  lamp: { w: 1, d: 1, place: "corner", by: ["desk", "shopcounter", "table"] }, lantern: { w: 1, d: 1, place: "any", by: ["desk", "shopcounter", "table"] }, quern: { w: 1, d: 1, place: "fire", by: ["fixture"] },
  hides: { w: 1, d: 1, place: "side", by: ["vat", "fixture"] }, coolamon: { w: 1, d: 1, place: "fire" }, screen: { w: 2, d: 1, place: "wall" },
  divan: { w: 3, d: 1, place: "side" }, cushions: { w: 1, d: 1, place: "any" }, pack: { w: 1, d: 1, place: "side" },
  vat: { w: 1, d: 1, place: "wall" }, bolts: { w: 1, d: 1, place: "wall", by: ["loom", "vat", "spinwheel"] }, firewood: { w: 1, d: 1, place: "fire", by: ["fixture", "furnace"] },
  scrolls: { w: 1, d: 1, place: "wall", by: ["desk", "shelf"] }, stool: { w: 1, d: 1, place: "any", by: ["throw", "fixture", "desk"] }, broom: { w: 1, d: 1, place: "corner" },
  potrack: { w: 2, d: 1, place: "wall", by: ["throw"] }, nestbox: { w: 2, d: 1, place: "wall" }, roost: { w: 2, d: 1, place: "wall" },
  stall: { w: 2, d: 1, place: "wall" }, manger: { w: 2, d: 1, place: "wall" },
  armchair: { w: 1, d: 1, place: "any" }, sofa: { w: 3, d: 1, place: "side" }, radio: { w: 1, d: 1, place: "wall" },
  bench: { w: 2, d: 1, place: "wall" },
  offering: { w: 1, d: 1, place: "wall" }, votive: { w: 2, d: 1, place: "wall" },
  tv: { w: 2, d: 1, place: "wall" }, fridge: { w: 1, d: 1, place: "wall" }, cooker: { w: 1, d: 1, place: "wall" }, sink: { w: 2, d: 1, place: "wall" },
  range: { w: 2, d: 1, place: "wall" }, icebox: { w: 1, d: 1, place: "wall" }, counter: { w: 3, d: 1, place: "centre" },
  loom: { w: 3, d: 2, place: "wall" }, spinwheel: { w: 1, d: 1, place: "any" }, throw: { w: 1, d: 1, place: "any" },
  claybin: { w: 1, d: 1, place: "wall", by: ["throw"] }, desk: { w: 2, d: 1, place: "wall" }, table: { w: 2, d: 1, place: "centre" },
  settle: { w: 2, d: 1, place: "side" }, casks: { w: 3, d: 1, place: "wall" }, basin: { w: 1, d: 1, place: "wall", by: ["vat", "fixture"] }, tapers: { w: 1, d: 1, place: "wall" },
  furnace: { w: 2, d: 1, place: "wall" }, anvil: { w: 1, d: 1, place: "fire" },
};
/** How much of a room's floor its furniture covers, by what the room is for. */
const FULL: Partial<Record<NonNullable<RoomParams["role"]>, number>> = { store: 0.3, kitchen: 0.2, work: 0.2, sleep: 0.16, hall: 0.14, entry: 0.12, sanctum: 0.1, lobby: 0.08 };
// Lain on the floor or hung up: not furniture that fills a room.
/** Pieces a room has only as many of as it asks for: filling a bare floor never repeats them. */
const ONCE: Kind[] = ["offering", "font", "pulpit", "lectern", "well", "standard", "guardian", "fountain", "altar"];
const FLOORED: Kind[] = ["rug", "cat", "clutter", "mat", "cushions", "ladder", "prayer", "door", "window"];
/** What a shrine sets out round its altar, placed before anything else. */
const SHRINE: Kind[] = ["offering", "standard", "votive", "guardian"];
// Statues that stand along the side walls, as saints, arhats and icons do, not in rows down the floor.
const SIDE_VOTIVES = ["saints", "arhat", "icon"];
const HUNG: Kind[] = ["tapestry", "pegs", "plates", "map", "shrine", "horns", "clock", "frame", "tankards", "tally"];

export function planRoom(p: RoomParams): Prop[] {
  const r = rng(p.seed * 7919 + ["household", "weaver", "merchant", "potter", "scholar", "hunter", "host", "shopkeep"].indexOf(p.trade));
  const { w, d } = p;
  const mask = roomMask(p), has = (k: Kind) => p.furnish.includes(k);
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < d && mask[y * w + x] > 0;
  const props: Prop[] = [];
  const add = (kind: Kind, x: number, y: number, pw: number, pd: number, wall = false, on = false) => {
    const pr: Prop = { id: props.length, kind, x, y, w: pw, d: pd, wall, on, seed: Math.floor(r() * 1e9) };
    props.push(pr);
    return pr;
  };
  // Each column's back wall: the first floor tile from the top.
  const top = Array.from({ length: w }, (_, x) => {
    for (let y = 0; y < d; y++) if (inside(x, y)) return y;
    return -1;
  });
  const used: boolean[] = top.map((t) => t < 0);
  // 0 free, 1 blocked, 2 kept clear for walking.
  const occ = Array.from({ length: d }, (_, y) => Array.from({ length: w }, (_, x) => (inside(x, y) ? (mask[y * w + x] === 2 && p.shape !== "terrace" ? 2 : 0) : 1)));
  const onWall = (pw: number, score: (x: number) => number) => {
    let best = -1, bs = -Infinity;
    for (let x = 0; x + pw <= w; x++) {
      if (used.slice(x, x + pw).some(Boolean) || top.slice(x, x + pw).some((t) => t !== top[x])) continue;
      const s = score(x) + r() * 0.8;
      // Nothing is set into the wall where a doorway goes through it.
      if (occ[top[x]].slice(x, x + pw).some((o) => o === 2)) continue;
      if (s > bs) (bs = s), (best = x);
    }
    for (let i = 0; i < pw && best >= 0; i++) used[best + i] = true;
    return best;
  };
  const cols = top.filter((t) => t >= 0).length;
  const edge = (x: number) => (x <= 0 || x >= w - 1 || top[x - 1] !== top[x] || top[x + 1] !== top[x] ? -3 : 0);
  let doorX = -1;
  for (const [ox, oy] of p.openings ?? []) if (inside(ox, oy)) occ[oy][ox] = 2;
  if (p.entrance !== undefined) {
    doorX = p.entrance;
    for (const y of [d - 1, d - 2]) if (inside(doorX, y)) occ[y][doorX] = 2;
  } else if (!p.ports && p.door !== "none" && p.door !== "lift") {
    doorX = onWall(1, (x) => edge(x) + (p.shape === "round" || p.shape === "oval" ? -Math.abs(x + 0.5 - w / 2) * 0.3 : 0));
    add("door", doorX, top[doorX], 1, 0, true, p.door === "opening");
    occ[top[doorX]][doorX] = 2;
    if (inside(doorX, top[doorX] + 1)) occ[top[doorX] + 1][doorX] = 2;
  }
  const fromDoor = (x: number) => (doorX < 0 ? 2 : Math.min(Math.abs(x - doorX), 4));
  // Nobody sets a table across a doorway: each way in keeps an apron clear
  // three wide and two deep, and an aisle runs between the ways in.
  const lowest = (x: number) => { for (let y = d - 1; y >= 0; y--) if (inside(x, y)) return y; return 0; };
  const ports: [number, number][] = [...(p.ports ?? []).filter(([x, y]) => inside(x, y))];
  if (p.entrance !== undefined) ports.unshift([p.entrance, lowest(p.entrance)]);
  const clear = (x: number, y: number) => { if (inside(x, y) && occ[y][x] === 0) occ[y][x] = 2; };
  for (const [px, py] of ports) {
    const [ix, iy] = !inside(px, py + 1) ? [0, -1] : !inside(px, py - 1) ? [0, 1] : !inside(px - 1, py) ? [1, 0] : [-1, 0];
    for (let k = 0; k < 3; k++) for (let s2 = -1; s2 <= 1; s2++) clear(px + ix * k + (iy ? s2 : 0), py + iy * k + (ix ? s2 : 0));
  }
  for (let n = 1; n < ports.length; n++) {
    const [ax, ay] = ports[0], [bx, by] = ports[n];
    // The cheapest way, a step along the back wall costing several: an aisle
    // leaves a doorway into the room rather than running along the wall it is in.
    const prev = new Int32Array(w * d).fill(-1), cost = new Float64Array(w * d).fill(Infinity), done = new Uint8Array(w * d);
    const first = ay * w + ax;
    prev[first] = first;
    cost[first] = 0;
    for (;;) {
      let c = -1;
      for (let k = 0; k < w * d; k++) if (!done[k] && cost[k] < Infinity && (c < 0 || cost[k] < cost[c])) c = k;
      if (c < 0) break;
      done[c] = 1;
      const x = c % w, y = (c / w) | 0;
      if (x === bx && y === by) break;
      for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) {
        const nx = x + dx, ny = y + dy, k = ny * w + nx;
        if (!inside(nx, ny) || done[k] || occ[ny][nx] === 1) continue;
        const step = 1 + (ny === top[nx] && !(nx === bx && ny === by) ? 4 : 0);
        if (cost[c] + step < cost[k]) (cost[k] = cost[c] + step), (prev[k] = c);
      }
    }
    for (let k = by * w + bx; prev[k] >= 0 && prev[k] !== k; k = prev[k]) clear(k % w, (k / w) | 0);
  }

  const fits = (x: number, y: number, pw: number, pd: number) => {
    if (x < 0 || y < 0 || x + pw > w || y + pd > d) return false;
    for (let j = y; j < y + pd; j++) for (let i = x; i < x + pw; i++) if (occ[j][i] !== 0) return false;
    return true;
  };
  const start = (() => {
    if (p.entrance !== undefined) return lowest(p.entrance) * w + p.entrance;
    if (ports.length) return ports[0][1] * w + ports[0][0];
    if (doorX >= 0) return top[doorX] * w + doorX;
    for (let i = 0; i < w * d; i++) if (mask[i]) return i;
    return 0;
  })();
  const connected = () => {
    // A room entered by lift has no door cell, and the corner that stands in for it can be furnished over.
    const from = occ[(start / w) | 0][start % w] === 1 ? occ.flat().findIndex((o) => o !== 1) : start;
    if (from < 0) return true;
    const seen = new Set([from]);
    const q = [from];
    while (q.length) {
      const c = q.pop()!, x = c % w, y = (c / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= d || seen.has(k) || occ[ny][nx] === 1) continue;
        seen.add(k);
        q.push(k);
      }
    }
    let open = 0;
    for (const row of occ) for (const o of row) if (o !== 1) open++;
    return seen.size === open;
  };
  /** A loose piece with no free floor on any side cannot be got at. */
  const shutIn = (q: Prop) => {
    if (q.wall || q.kind === "rug" || q.kind === "cat") return false;
    const free = (x: number, y: number) => inside(x, y) && occ[y][x] !== 1, qd = Math.max(1, q.d);
    for (let i = 0; i < q.w; i++) if (free(q.x + i, q.y - 1) || free(q.x + i, q.y + qd)) return false;
    for (let j = 0; j < qd; j++) if (free(q.x - 1, q.y + j) || free(q.x + q.w, q.y + j)) return false;
    return true;
  };
  const shut = () => props.filter(shutIn).length;
  /** Strict placement takes only spots scored above zero, or nothing. Any other never shuts in a piece already there. */
  const place = (kind: Kind, pw: number, pd: number, score: (x: number, y: number) => number, on = false, strict = false) => {
    const cands: [number, number, number][] = [];
    for (let y = 0; y < d; y++)
      for (let x = 0; x < w; x++) {
        if (!fits(x, y, pw, pd)) continue;
        const s = score(x, y);
        if (!strict || s > 0) cands.push([s + r() * 0.7, x, y]);
      }
    cands.sort((a, b) => b[0] - a[0]);
    const was = strict ? 0 : shut();
    for (const [, x, y] of cands) {
      for (let j = y; j < y + pd; j++) for (let i = x; i < x + pw; i++) occ[j][i] = 1;
      if (connected() && (strict || shut() <= was)) return add(kind, x, y, pw, pd, false, on);
      for (let j = y; j < y + pd; j++) for (let i = x; i < x + pw; i++) occ[j][i] = 0;
    }
  };
  let hearth: Prop | undefined;
  const setHearth = () => {
    if (p.fire !== "hearth" || cols < 4) return;
    const tryWide = cols >= 8 && w >= 9 && !p.program && p.styles.hearth !== "firebox";
    const hw = tryWide ? 3 : 2;
    let hx = onWall(hw, (x) => -Math.abs(x + hw / 2 - w / 2) * 0.4 + fromDoor(x) * 0.5);
    let actualW = hw;
    if (hx < 0 && hw > 2) {
      hx = onWall(2, (x) => -Math.abs(x + 1 - w / 2) * 0.4 + fromDoor(x) * 0.5);
      actualW = 2;
    }
    if (hx < 0) return;
    const ty = top[hx];
    hearth = add("hearth", hx, ty, actualW, 1, true, true);
    for (let i = 0; i < actualW; i++) {
      occ[ty][hx + i] = 1;
      if (inside(hx + i, ty + 1)) occ[ty + 1][hx + i] = 2;
    }
  };
  // An altar takes the head of the room before anything is hung or shelved there.
  let altar: Prop | undefined;
  if (p.shape === "terrace" && p.styles.altar) {
    const centre = p.styles.altar === "ahu" ? 2 : d/2;
    altar = place("altar", 5, 3, (x,y) => 12 - Math.abs(x + 2.5 - w/2) - Math.abs(y + 1.5 - centre));
  } else if ((p.program === "rows" || p.program === "gather" || p.program === "shop") && p.styles.altar) {
    const grand = /^stage-(opera-grand|broadway)$/.test(p.styles.altar);
    const aw = Math.min(grand ? 15 : /^(stage|screen)/.test(p.styles.altar) ? 9 : p.styles.altar === "palki" ? 5 : 3, w - 4);
    const ad = grand ? 3 : 1;
    altar = place("altar", aw, ad, (x, y) => (y === top[x] && top[x + aw - 1] === y ? 6 - Math.abs(x + aw / 2 - w / 2) : -9), false, true);
    if (altar) for (let i = altar.x; i < altar.x + aw; i++) used[i] = true;
  }
  // A god's house: the offering table before the image with incense either side, its emblems on standards
  // flanking it, statues along the walls or in rows facing it, and guardians at the way in.
  if (altar && SHRINE.some(has)) {
    const head = altar.y + Math.max(1, altar.d), aisle = altar.x + Math.floor(altar.w / 2);
    const at = (k: Kind, x: number, y: number, on = false, pw = 1) => place(k, pw, 1, (cx, cy) => (cx === x && cy === y ? 1 : -1), on, true);
    if (has("offering")) at("offering", aisle, head + 1);
    if (has("brazier")) for (const x of p.styles.brazier === "censer" ? [aisle] : [aisle - 2, aisle + 2]) at("brazier", x, head + (p.styles.brazier === "censer" ? 3 : 1), true);
    if (has("standard")) for (const x of [altar.x - 1, altar.x + altar.w]) at("standard", x, altar.y);
    // Two benches against the back wall; the rest down the side walls, or in rows facing the god.
    let votives = p.furnish.filter((k) => k === "votive").length;
    for (const left of [true, false])
      if (votives && place("votive", 2, 1, (x, y) => (y === top[x] && top[x + 1] === y && (left ? x + 2 < altar.x - 1 : x > altar.x + altar.w) ? 9 - Math.abs(x + 1 - aisle) * 0.3 : -1), false, true)) votives--;
    const sides = SIDE_VOTIVES.includes(p.styles.votive ?? "") || p.seating === "chair";
    for (let y = head + (sides ? 2 : 3); votives > 0 && y < d - 3; y += sides ? 2 : 3)
      for (const x of sides ? [1, w - 3] : [aisle - 3, aisle + 2]) if (votives && at("votive", x, y, false, 2)) votives--;
    if (has("rug") && p.styles.rug === "reed" && d - head > 6) props.unshift({ id: -1, kind: "rug", x: aisle, y: head + 2, w: 1, d: d - head - 3, wall: false, on: false, seed: Math.floor(r() * 1e9) });
    if (has("guardian"))
      for (const [px, py] of ports) if (!inside(px, py + 1)) for (const x of [px - 2, px + 2]) at("guardian", x, py);
  }
  // A taproom sets its casks and bar first and fits the fire round them.
  if (p.program === "serve") {
    // The casks along the back wall, the bar a pace in front of them with the
    // keeper's walk between, open at an end. Tried together, best first, since
    // in a small room the aisles to the other doors leave few places for both.
    const tries: [number, number, number, number][] = [];
    for (let x = 0; x + 3 <= w; x++) {
      const y = top[x];
      if (y < 0 || top[x + 2] !== y || !fits(x, y, 3, 1) || occ[y + 1]?.slice(x, x + 3).some((o) => o === 1)) continue;
      for (const bw of new Set([Math.min(4, w - 3), 3]))
        for (const bx of new Set([x, x + 3 - bw]))
          if (fits(bx, y + 2, bw, 1)) tries.push([bw + r() * 0.5, x, bx, bw]);
    }
    tries.sort((a, b) => b[0] - a[0]);
    for (const [, x, bx, bw] of tries) {
      const y = top[x];
      if (!place("casks", 3, 1, (cx, cy) => (cx === x && cy === y ? 1 : -1), false, true)) continue;
      if (place("bar", bw, 1, (cx, cy) => (cx === bx && cy === y + 2 ? 1 : -1), false, true)) {
        for (let i = x; i < x + 3; i++) clear(i, y + 1);
        // Room to stand and order.
        for (let i = bx; i < bx + bw; i++) clear(i, y + 3);
        break;
      }
      props.pop();
      for (let i = x; i < x + 3; i++) occ[y][i] = 0;
    }
  }
  setHearth();
  const elevators: Prop[] = [];
  const elevCount = p.furnish.filter((k) => k === "elevator").length;
  for (let i = 0; i < elevCount; i++) {
    const ex = onWall(1, (x) => {
      const ty = top[x];
      if (occ[ty][x] !== 0 || !inside(x, ty + 1) || occ[ty + 1][x] === 1) return -999;
      if (p.program === "shop") return Math.abs(x - (w - 1) / 2) * 2 - (inside(x, ty + 2) && occ[ty + 2][x] === 1 ? 50 : 0);
      const bank = elevators.length ? -Math.min(...elevators.map((e) => Math.abs(x - e.x))) * 1.4 : -Math.abs(x + 0.5 - w / 2) * 0.4;
      return edge(x) * 2 + bank + fromDoor(x) * 0.3;
    });
    if (ex < 0) break;
    const ey = top[ex];
    elevators.push(add("elevator", ex, ey, 1, 0, true));
    clear(ex, ey);
    clear(ex, ey + 1);
    clear(ex, ey + 2);
    if (p.program !== "shop") {
      clear(ex - 1, ey + 1);
      clear(ex + 1, ey + 1);
      if (elevCount === 1) {
        clear(ex - 1, ey);
        clear(ex + 1, ey);
      }
    }
  }
  const dyehouse = p.program === "shop" && p.styles.vat === "dyevat" && has("vat");
  const windows: Prop[] = [];
  const nWin = p.windowStyle === "none" ? 0 : Math.min(p.windows, Math.max(1, Math.floor(cols / 5)));
  for (let i = 0; i < nWin; i++) {
    const x = onWall(1, (x) =>
      // A shop keeps its back wall for stock: its windows go to the ends of it.
      p.program === "shop" ? -Math.abs(Math.min(x, w - 1 - x) - (dyehouse && cols >= 10 ? 2 : 0)) * 2 - (windows.some((o) => Math.abs(o.x - x) < 3) ? 9 : 0) :
      fromDoor(x) * 0.6 + edge(x) * 0.3 + (hearth ? Math.min(Math.abs(x - hearth.x), 3) * 0.3 : 0) +
      windows.reduce((s, o) => s + Math.min(Math.abs(x - o.x), 4) * 0.5, 0) -
      // Spaced along the wall, not pushed into a corner.
      Math.abs(x + 0.5 - (w * (i + 1)) / (nWin + 1)) * 0.25);
    if (x >= 0) windows.push(add("window", x, top[x], 1, 0, true, true));
    // Its shutters or curtains spread past its own column: nothing hangs or stands hard against it.
    for (const n of [x - 1, x + 1]) if (x >= 0 && n >= 0 && n < w) used[n] = true;
  }
  const win = windows[0]?.x ?? w / 2;

  const near = (x: number, y: number, pw: number, pd: number, t?: { x: number; y: number; w: number; d: number }) =>
    t ? -Math.hypot(x + pw / 2 - (t.x + t.w / 2), y + pd / 2 - (t.y + t.d / 2)) : 0;
  // How many sides of the footprint touch a wall, the back one counting most.
  const walls = (x: number, y: number, pw: number, pd: number) => {
    let s = 0;
    for (let i = x; i < x + pw; i++) {
      // A house keeps its low pieces along the sides and the near wall as much as the back, where the tall ones stand.
      if (!inside(i, y - 1)) s += (p.program ? 1 : 0.5) / pw;
      if (!inside(i, y + pd)) s += (p.program ? 0.3 : 0.9) / pw;
    }
    for (let j = y; j < y + pd; j++) if (!inside(x - 1, j) || !inside(x + pw, j)) s += 1 / pd;
    return s;
  };
  const centre = { x: w / 2 - 1, y: d / 2 - 1, w: 2, d: 2 };
  const underWindow = (x: number, y: number, pw: number) => -Math.abs(x + pw / 2 - (win + 0.5)) * 0.8 - Math.abs(y - (top[Math.floor(win)] ?? 0)) * 1.5;

  let fire: Prop | undefined = hearth;
  if (p.fire === "firepit" || p.fire === "irori" || p.fire === "brazier" || p.fire === "stove") {
    const big = p.fire !== "brazier" && p.fire !== "stove" && w * d >= 30;
    const s = big ? 2 : 1;
    // Without a smoke hole a stove's pipe needs a wall to go up through.
    const byWall = p.fire === "stove" && !p.smokehole;
    // A room in rows keeps the head of the room for its altar: the stove goes to a side wall.
    fire = p.program === "rows" ? place(p.fire, s, s, (x, y) => (x === 0 || x === w - 1 ? 3 - Math.abs(y - d / 2) * 0.2 : -9), true) : place(p.fire, s, s, (x, y) => (byWall ? (inside(x, y - 1) ? -9 : 3) - Math.abs(x + 0.5 - w / 2) * 0.3 : near(x, y, s, s, centre) * 1.5), true);
    if (fire) for (let j = fire.y - 1; j <= fire.y + fire.d; j++) for (let i = fire.x - 1; i <= fire.x + fire.w; i++) if (inside(i, j) && occ[j][i] === 0) occ[j][i] = 2;
  }
  if (p.pole && p.program !== "rows") {
    const off = fire ? { x: fire.x + fire.w, y: fire.y - 1, w: 1, d: 1 } : centre;
    place("pole", 1, 1, (x, y) => near(x, y, 1, 1, off) * 2);
  }
  if (p.door === "none") place("ladder", 1, 1, (x, y) => near(x, y, 1, 1, fire ?? centre) * 1.2 + walls(x, y, 1, 1) * 0.5);

  const hanging: Record<Trade, Kind> = { household: "pegs", weaver: "tapestry", merchant: "pegs", potter: "plates", scholar: "map", hunter: "pegs", host: "tankards", shopkeep: "pegs" };
  const hungFromProfile = p.furnish.filter((k) => HUNG.includes(k));
  // A public room is dressed whatever the keeper's means: every hung piece it lists goes up.
  for (const k of [...hungFromProfile, hanging[p.trade]].slice(0, p.program ? hungFromProfile.length : 1 + p.finish)) {
    const hx = onWall(1, (x) => -Math.abs(x - win) * 0.2);
    if (hx >= 0) add(k, hx, top[hx], 1, 0, true, k === "shrine");
    // A column of bare wall to either side of whatever hangs in a house.
    if (!p.program) for (const n of [hx - 1, hx + 1]) if (hx >= 0 && n >= 0 && n < w) used[n] = true;
  }
  if (has("dresser") || has("shelf") || p.trade === "merchant" || p.trade === "scholar") {
    // One on the back wall of a house; any more stand end-on along the sides (below).
    const nShelf = has("dresser") || !p.program ? (p.trade === "merchant" || p.trade === "scholar" ? 2 : 1) : p.trade === "merchant" || p.trade === "scholar" ? 3 : p.finish + 1;
    for (let i = 0; i < nShelf; i++) {
      const span = r() < 0.6 ? 2 : 1;
      // A bedroom's press stands to one side: the middle of the wall is the bed's.
      const sx = onWall(span, (x) => (occ[top[x]].slice(x, x + span).every((o) => o === 0) ? (p.role === "sleep" ? Math.abs(x + span / 2 - w / 2) * 2 : 0) : -99));
      if (sx < 0) continue;
      const ty = top[sx];
      if (occ[ty].slice(sx, sx + span).some((o) => o !== 0)) {
        for (let k = 0; k < span; k++) used[sx + k] = false;
        continue;
      }
      add(p.furnish.includes("dresser") ? "dresser" : "shelf", sx, ty, span, 1, true);
      for (let k = 0; k < span; k++) occ[ty][sx + k] = 1;
    }
  }

  // Finer households hang more on their walls: pictures, plates, hangings.
  const decor = hungFromProfile.filter((k) => k === "frame" || k === "plates" || k === "tapestry" || k === "pegs");
  for (let i = 0; decor.length && !p.program && i < Math.floor(cols / 4) * p.finish; i++) {
    const hx = onWall(1, () => 0);
    if (hx >= 0) add(decor[i % decor.length], hx, top[hx], 1, 0, true);
    for (const n of [hx - 1, hx + 1]) if (hx >= 0 && n >= 0 && n < w) used[n] = true;
  }
  if (p.shape === "courtyard" && p.styles.pole && p.program === "passage") {
    for (const x of [2, w-3]) for (const y of [2,d-3])
      place("pole", 1, 1, (cx,cy) => cx === x && cy === y ? 1 : -1, false, true);
  }
  if (p.program === "ward") {
    const kind = p.sleep === "mat" ? "mat" : "bed";
    for (let y = 2; y < d - 2; y += 3)
      for (const x of [1, w - 3]) {
        const bed = place(kind, 2, 1, (cx, cy) => cx === x && cy === y ? 1 : -1, false, true);
        if (bed) {
          clear(bed.x, bed.y + 1);
          if (p.styles.screen === "privacy" && bed.seed % 3 === 0)
            place("screen", 2, 1, (cx,cy) => cx === x && cy === y-1 ? 1 : -1, false, true);
        }
      }
  } else if (p.program === "corridor") {
    // Hotel / grand inn hallway: runner carpet down the spine and spaced warm sconces along the walls.
    const lightKind: Kind = p.sleep === "mat" && !p.styles.lamp ? "lantern" : "lamp";
    const addRunner = p.floorPattern !== "carpet" && p.floorPattern !== "mat" && p.floorPattern !== "broadloom" && p.floorPattern !== "overlook-hex" && p.floorPattern !== "snow-ground";
    if (w >= d) {
      // One runner down the length of it.
      const ry = Math.floor(d / 2);
      if (addRunner && w >= 6) add("rug", 1, Math.max(0, ry - 1), w - 2, Math.min(2, d), false, false);
      for (let x = 2; x < w - 1; x += 5)
        place(lightKind, 1, 1, (cx, cy) => (cx === x && cy === top[x] ? 1 : -1), true, true);
    } else {
      const rx = Math.floor((w - 2) / 2);
      if (addRunner && d >= 6) add("rug", Math.max(0, rx), 1, Math.min(2, w), d - 2, false, false);
      for (let y = 1; y < d - 1; y += 4)
        place(lightKind, 1, 1, (cx, cy) => ((cx === 0 || cx === w - 1) && cy === y ? 1 : -1), true, true);
    }
  } else if (p.program === "inn") {
    const kind = p.sleep === "mat" ? "mat" : "bed";
    const mid = Math.floor(w / 2);
    const addRugs = p.floorPattern !== "carpet" && p.floorPattern !== "mat" && p.floorPattern !== "broadloom" && p.floorPattern !== "overlook-hex" && p.floorPattern !== "snow-ground";
    const lightKind: Kind = p.sleep === "mat" && !p.styles.lamp ? "lantern" : "lamp";
    if (w <= 7) {
      // Individual private guest room: one cozy bed/mat on a rug in a seeded corner, bedside chest, and a seeded room accent.
      const leftBed = (p.seed & 1) === 0;
      const bx = leftBed ? 1 : Math.max(1, w - 3);
      const by = 1;
      if (addRugs) add("rug", Math.max(0, bx - 1), by, Math.min(3, w), Math.min(2, d - by), false, false);
      const bed = place(kind, 2, 1, (cx, cy) => cx === bx && cy === by ? 1 : -1, false, true);
      if (bed) clear(bed.x, bed.y + 1);
      const oppX = leftBed ? w - 2 : 1;
      const accent = (p.seed >>> 2) % 4;
      if (accent === 0) {
        const dk = place("desk", 2, 1, (cx, cy) => (cy === by && cx === (leftBed ? w - 3 : 1) ? 1 : -1), false, true);
        if (dk) place("stool", 1, 1, (cx, cy) => (cx === dk.x && cy === dk.y + 1 ? 1 : -1), false, true);
      } else if (accent === 1) {
        place(p.seating === "floor" ? "lowtable" : "armchair", 1, 1, (cx, cy) => (cx === oppX && cy === by + 1 ? 1 : -1), false, true);
      } else if (accent === 2) {
        place("basin", 1, 1, (cx, cy) => (cx === oppX && cy === by ? 1 : -1), false, true);
        place("plant", 1, 1, (cx, cy) => (cx === oppX && cy === d - 2 ? 1 : -1), false, true);
      } else {
        place("chest", 1, 1, (cx, cy) => (cx === oppX && cy === by ? 1 : -1), false, true);
        place("shelf", 1, 1, (cx, cy) => (cx === oppX && cy === top[oppX] ? 1 : -1), false, true);
      }
      place(lightKind, 1, 1, (cx, cy) => (cx === (leftBed ? 1 : w - 2) && cy === top[cx] ? 1 : -1), true, true);
      place(lightKind, 1, 1, (cx, cy) => (cx === oppX && cy === top[cx] ? 1 : -1), true, true);
    } else {
      // Shared sleeping chamber: patterned rugs under neat bays of beds/mats, bedside chests, warm lamps, and a clear central aisle.
      for (let y = 2; y < d - 1; y += 3)
        for (const x of [1, w - 3]) {
          if (x + 2 > w - 1 || (x <= mid && x + 2 > mid && w >= 7)) continue;
          if (addRugs) {
            const rx = Math.max(0, x - 1), rw = Math.min(3, w - rx), rd = Math.min(2, d - y);
            if (rw >= 2 && rd >= 2) add("rug", rx, y, rw, rd, false, false);
          }
          const bed = place(kind, 2, 1, (cx, cy) => cx === x && cy === y ? 1 : -1, false, true);
          if (bed) {
            clear(bed.x, bed.y + 1);
            if (p.styles.screen === "privacy" && y > 2)
              place("screen", 2, 1, (cx, cy) => cx === x && cy === y - 1 ? 1 : -1, false, true);
            else if (y === 2) {
              const sideX = x === 1 ? x + 2 : x - 1;
              if (sideX > 0 && sideX < w - 1 && sideX !== mid)
                place("chest", 1, 1, (cx, cy) => cx === sideX && cy === y ? 1 : -1, false, true);
            }
          }
        }
      place(p.sleep === "mat" ? "shelf" : "dresser", 2, 1, (cx, cy) => (cy === top[cx] && top[cx + 1] === cy ? 4 - Math.abs(cx + 1 - w / 2) : -1), false, true);
      for (const lx of [1, mid, w - 2])
        place(lightKind, 1, 1, (cx, cy) => (cx === lx && cy === top[lx] ? 1 : -1), true, true);
      place(lightKind, 1, 1, (cx, cy) => (cx === mid && cy === Math.min(d - 2, 4) ? 1 : -1), true, true);
    }
  } else if (p.program === "works") {
    // Machines in spacious rows across the hall with a wide central gangway;
    // panoramic switchgear board or monumental furnace hearth at the north wall.
    const mach = p.styles.machine ?? "loom";
    const heavy = ["turbine", "still", "retort", "kiln", "moulds"].includes(mach);
    const grow = mach === "hydroponic" || mach === "growbed";
    const mw = mach === "turbine" ? 4 : heavy || grow || mach === "frame" ? 3 : 2;
    const md = heavy ? 2 : 1;
    const wide = p.styles.mainframe === "switchgear" ? Math.min(6, Math.max(4, w - 8)) : p.styles.mainframe === "climate" ? Math.min(4, Math.max(3, w - 10)) : p.styles.mainframe === "tape" ? 4 : 2;
    if (p.styles.mainframe) place("mainframe", wide, 1, (x, y) => (y === top[x] && top[x + wide - 1] === y ? 4 - Math.abs(x + wide / 2 - w / 2) : -1), true, true);
    if (mach === "moulds" || mach === "retort" || mach === "kiln") {
      const fw = Math.min(4, Math.max(2, w - 10));
      place("furnace", fw, 1, (x, y) => (y === top[x] && top[x + fw - 1] === y ? 4 - Math.abs(x + fw / 2 - w / 2) : -1), true, true);
    }
    const mid = Math.floor(w / 2);
    for (let x = 0; x < w; x++) clear(x, (top[x] ?? 0) + 1);
    const aisle = heavy ? 2 : 1;
    const rowStep = mach === "turbine" ? md + 1 : md + 2;
    const colGap = heavy || grow ? 1 : 0;
    for (let y = mach === "turbine" ? 2 : 3; y + md <= d - 2; y += rowStep)
      for (const [x0, x1] of [[1, mid - aisle], [mid + aisle, w - 1]] as const)
        for (let x = x0; x + mw <= x1; x += mw + colGap)
          place("machine", mw, md, (cx, cy) => (cx === x && cy === y ? 1 : -1), false, true);
  } else if (p.program === "shop") {
    // As shops were fitted: stock along the back wall, broken where a window lets the light in; a long
    // counter across the room two rows before it, the keeper's walk between and a flap at one end.
    const lit = new Set([...windows.map((q) => q.x), ...elevators.map((q) => q.x)]);
    // A doorway keeps the floor before it clear, not the wall beside it.
    const through = new Set([...(p.openings ?? []).map(([x, y]) => `${x},${y}`), ...elevators.map((q) => `${q.x},${q.y}`)]);
    for (let x = 0; x < w; x++) if (top[x] >= 0 && occ[top[x]][x] === 2 && !through.has(`${x},${top[x]}`)) occ[top[x]][x] = 0;
    const lane = p.entrance ?? Math.floor(w / 2);
    // Keep the rack beside a window, with space for the wet work in front.
    const rack = dyehouse && has("potrack") && place("potrack", 2, 1, (x, y) => {
      if (y !== top[x] || y !== top[x + 1] || lit.has(x) || lit.has(x + 1)) return -1;
      const sun = windows.some(q => q.x === x - 1 || q.x === x + 2);
      return 1 + (sun ? 4 : 0) + (x === 0 || x + 2 === w ? 2 : 0) + ((x < lane) === (lane < w / 2) ? 1 : 0);
    }, false, true);
    if (rack) for (let x = rack.x; x < rack.x + rack.w; x++) clear(x, rack.y + 1);
    const hung = new Set(props.filter(q => HUNG.includes(q.kind)).map(q => q.x));
    const slots = top.flatMap((y, x) => y >= 0 && y === top[x + 1] && !lit.has(x) && !lit.has(x + 1) && fits(x, y, 2, 1) ? [x] : []);
    const free = slots.filter(x => !hung.has(x) && !hung.has(x + 1));
    for (const x of FITS[p.styles.stock ?? ""] ? slots : free.length ? free : slots.slice(0, 1))
      place("stock", 2, 1, (cx, cy) => cx === x && cy === top[x] ? 1 : -1, false, true);
    // What was hung where the stock now stands moves to bare wall, or comes down.
    const bare = (x: number) => top[x] >= 0 && occ[top[x]][x] === 0 && !props.some((q) => q.wall && q.x === x);
    for (const q of props.filter((q) => HUNG.includes(q.kind) && props.some((o) => (o.kind === "stock" || o === rack) && q.x >= o.x && q.x < o.x + o.w))) {
      const x = top.findIndex((_, i) => bare(i));
      if (x >= 0) (q.x = x), (q.y = top[x]);
      else props.splice(props.indexOf(q), 1);
    }
    if (FITS[p.styles.stock ?? ""]?.narrow)
      for (let x = 0; x < w; x++) if (!lit.has(x) && bare(x)) place("stock", 1, 1, (cx, cy) => (cx === x && cy === top[x] ? 1 : -1), false, true);
    // As long as the room allows, shortened and slid off centre where a doorway's apron is in the way.
    const teller = p.styles.shopcounter === "teller";
    let row = 0;
    for (let cw = teller ? w - 3 : Math.min(8, Math.max(3, w - 6)); cw >= 3 && !row; cw--) {
      const mid = Math.floor((w - cw) / 2);
      const offsets = [0, ...Array.from({ length: Math.max(mid, w - 1 - cw - mid) }, (_, k) => [k + 1, -(k + 1)]).flat()];
      for (const side of teller ? [1, w - 1 - cw] : offsets.map((o) => mid + o).filter((x) => x >= 1 && x + cw <= w - 1)) {
        const want = Math.min(d - 3, (top[side] ?? 0) + 2);
        const got = place("shopcounter", cw, 1, (x, y) => (x === side && y >= want && y <= want + 2 ? 3 - (y - want) : -1), false, true);
        if (!got) continue;
        row = got.y;
        for (let x = side - 1; x <= side + cw; x++) clear(x, row - 1);
        break;
      }
    }
    const fixture = shopFixture(p.styles);
    for (let y = row + 1; y < d; y++) clear(lane, y);
    let workbench: Prop | undefined;
    for (const k of ["fixture", "throw", "vat", "loom"] as const) if (has(k)) {
      const pw = k === "fixture" ? 2 : RULES[k]!.w, pd = k === "loom" ? 2 : 1;
      const bank = k === "vat" && rack && w >= 9 && d >= 7 && place(k, 2, 1, (x, y) => {
        if ((x <= lane && x + 1 >= lane) || (x < lane) !== (rack.x < lane) || y < rack.y + 2 || y > d - 3) return -1;
        if (occ[y + 1][x] === 1 || occ[y + 1][x + 1] === 1) return -1;
        return 6 - Math.abs(x - rack.x - (x < lane ? 1 : -1)) - Math.abs(y - rack.y - 2);
      }, false, true);
      const tool = bank || place(k, pw, pd, (x, y) => {
        if (y <= row || !inside(x, y + pd)) return -10;
        return walls(x, y, pw, pd) * 2 - Math.abs(y - row - 2) * 0.7;
      }, k === "throw" || fixture === "oven" || fixture === "tannur");
      if (tool) {
        workbench ??= tool;
        for (let x = tool.x; x < tool.x + tool.w; x++) clear(x, tool.y + pd);
        if (rack && k === "vat") rack.seed = tool.seed;
      }
    }
    if (has("effigy")) place("effigy", 1, 1, (x, y) => (y >= d - 2 && Math.abs(x - lane) >= 2 && Math.abs(x - lane) <= 3 ? 1 + y * 0.1 : -1), false, true);
    const stock = p.styles.stock, fit = FITS[stock ?? ""];
    let island: Prop | undefined;
    if (stock && !fit && !teller && stock !== "apothecary" && w >= 10 && d >= 7) {
      // Lay out finished goods across the aisle from the work, with a clear browsing edge.
      island = place("display", 2, 1, (x, y) => {
        if (y < row + 2 || y > d - 3 || x < 1 || x + 2 >= w || (x < lane + 2 && x + 2 >= lane)) return -1;
        if (workbench && (x < lane) === (workbench.x < lane)) return -1;
        for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 2; i++) if (occ[j][i] === 1) return -1;
        const inset = x === 1 || x + 3 === w ? 0 : 0.6;
        return 4 + inset - Math.abs(y - (row + d) / 2) * 0.6 - Math.abs(x + 1 - (x < lane ? lane / 2 : (w + lane) / 2)) * 0.5;
      }, false, true);
      if (island) {
        const t = island;
        place(p.seating === "floor" ? "cushions" : "stool", 1, 1, (x, y) => {
          if (y === t.y - 1 && y > row + 1 && x >= t.x && x < t.x + t.w) return 2;
          return y === t.y && x === (t.x < lane ? t.x - 1 : t.x + t.w) ? 1 : -1;
        }, false, true);
        for (let y = t.y - 1; y <= t.y + 1; y++) for (let x = t.x - 1; x <= t.x + t.w; x++) clear(x, y);
      }
    }
    // An apothecary shows its globes in the window, not on the floor.
    if (stock !== "apothecary" && !(dyehouse && island))
      for (let n = island ? 1 : 0; n < (fit?.floor.length ?? 2); n++) {
        // By the door first, then back toward the counter, a clear row between.
        const t = place("display", 2, 1, (x, y) => (y <= row + 1 || y > d - 2 || (x !== 0 && x + 2 !== w) || Math.abs(x + 1 - lane) < 3 ? -1 : 1 + y), false, true);
        if (!t) break;
        for (let y = t.y - 1; y <= t.y; y++) for (let x = t.x - 1; x <= t.x + 2; x++) clear(x, y);
      }
    const forge = props.find((q) => q.kind === "fixture");
    if (has("anvil")) place("anvil", 1, 1, (x, y) => (forge && Math.abs(x - forge.x - 1) + Math.abs(y - forge.y) <= 2 && y > row ? 2 - Math.abs(x - forge.x - 1) * 0.3 : -1), false, true);
  } else if (p.program === "rows") {
    // The altar at the head, the floor before it kept clear, an aisle from the door.
    const head = (altar?.y ?? 0) + Math.max(1, altar?.d ?? 1);
    const deepStage = (altar?.d ?? 1) >= 3;
    const aisle = altar ? altar.x + Math.floor(altar.w / 2) : p.entrance ?? Math.floor(w / 2);
    for (let y = head; y < head + (deepStage ? 1 : 2); y++) for (let x = 1; x < w - 1; x++) clear(x, y);
    // A council sits round a long table before the dais; the public sits behind.
    let first = head + (deepStage ? 1 : 2);
    if (has("table")) {
      const tw = Math.min(6, w - 4), tx = Math.floor((w - tw) / 2), ty = head + 3;
      if (place("table", tw, 1, (x, y) => (x === tx && y === ty ? 1 : -1), false, true)) {
        for (let x = tx; x < tx + tw; x++) for (const cy of [ty - 1, ty + 1]) if (x !== aisle) place("stool", 1, 1, (cx, yy) => (cx === x && yy === cy ? 1 : -1), false, true);
        for (let x = tx - 1; x <= tx + tw; x++) clear(x, ty + 2);
        first = ty + 3;
      }
    }
    for (let y = head; y < d; y++) clear(aisle, y);
    if (has("pulpit")) place("pulpit", 1, 1, (x, y) => (y === head + 2 && (x === aisle - 3 || x === aisle + 3) ? 2 - walls(x, y, 1, 1) * 0.1 : -1), false, true);
    if (has("font")) place("font", 1, 1, (x, y) => (y >= d - 3 && Math.abs(x - aisle) === 2 ? 1 + y * 0.01 : -1), false, true);
    // Columns stand against the side walls, never in the way of the seats or the aisle.
    if (p.pole)
      for (let y = head + 1; y < d - 2; y += 3)
        for (const x of [0, w - 1]) place("pole", 1, 1, (cx, cy) => (cx === x && cy === y ? 1 : -1), false, true);
    const seat: Kind | undefined = p.seating === "chair" ? "pew" : has("prayer") ? "prayer" : has("cushions") ? "cushions" : undefined;
    const grandStalls = seat === "pew" && w >= 19;
    const banks: readonly [number, number][] = grandStalls
      ? [[2, aisle - 1], [aisle + 2, w - 2]]
      : [[1, aisle - 1], [aisle + 1, w - 1]];
    for (let y = first; seat && y < d - (deepStage ? 2 : 1); y += 2)
      for (const [x0, x1] of banks) {
        if (seat !== "pew") {
          for (let x = x0; x < x1; x++) place(seat, 1, 1, (cx, cy) => (cx === x && cy === y ? 1 : -1), false, true);
          continue;
        }
        for (let x = x0; x < x1; ) {
          const pw = Math.min(4, x1 - x);
          if (pw >= 2 && place("pew", pw, 1, (cx, cy) => (cx === x && cy === y ? 1 : -1), false, true)) x += pw;
          else x++;
        }
      }
  } else if (p.program === "gather") {
    // A bath gathers round its water or its hot stone; anywhere else round the fire.
    const [pw, pd] = has("pool") ? [Math.max(2, Math.min(6, w - 6)), Math.max(2, Math.min(4, d - 5))] : has("lectern") ? [p.styles.lectern === "bimah" ? 3 : 1, 1] : [Math.min(3, w - 6), Math.min(3, d - 5)];
    const at = (x: number, y: number) => -Math.abs(x + pw / 2 - w / 2) - Math.abs(y + pd / 2 - d * 0.55);
    const centrepiece: Kind | undefined = has("pool") ? "pool" : has("slab") ? "slab" : has("lectern") ? "lectern" : undefined;
    const pool = centrepiece ? place(centrepiece, pw, pd, at) : undefined;
    if (pool) for (let y = pool.y - 1; y <= pool.y + pool.d; y++) for (let x = pool.x - 1; x <= pool.x + pool.w; x++) clear(x, y);
    for (let i = 0; has("basin") && i < 2 + p.finish; i++) place("basin", 1, 1, (x, y) => walls(x, y, 1, 1) * 1.5 - (pool ? near(x, y, 1, 1, pool) * -0.1 : 0));
    const focus = pool ?? fire ?? centre, fx = focus.x + focus.w / 2, fy = focus.y + focus.d / 2;
    if (has("sipapu")) place("sipapu", 1, 1, (x, y) => (y < focus.y && Math.abs(x + 0.5 - fx) < 1 ? 2 - (focus.y - y) * 0.5 : -1), false, true);
    // A bench all round the wall, or seats on the ground in a ring about the fire.
    const ring = p.seating === "chair"
      ? (x: number, y: number) => (walls(x, y, 1, 1) > 0 ? 1 : -1)
      : (x: number, y: number) => (Math.min(w, d) < 9 ? 1 : 0.6) - Math.abs(Math.hypot(x + 0.5 - fx, (y + 0.5 - fy) * 1.2) - Math.min(w, d) * 0.32);
    const cells: [number, number][] = [];
    for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) if (fits(x, y, 1, 1) && ring(x, y) > 0) cells.push([x, y]);
    cells.sort((a, b) => Math.atan2(a[1] + 0.5 - fy, a[0] + 0.5 - fx) - Math.atan2(b[1] + 0.5 - fy, b[0] + 0.5 - fx));
    for (const [cx, cy] of cells) {
      if (p.styles.ledge === "bench" && (cx === 0 || cx === w-1 || cy === 0 || cy === d-1)) {
        const side = (cx === 0 || cx === w-1) && cy > 0 && cy < d-1;
        const len = [3,2,1].find(n => fits(cx,cy,side ? 1 : n,side ? n : 1));
        if (len) place("ledge",side ? 1 : len,side ? len : 1,(x,y) => x === cx && y === cy ? 1 : -1,false,true);
        continue;
      }
      place(p.seating === "chair" ? "ledge" : "cushions", 1, 1, (x, y) => (x === cx && y === cy ? 1 : -1), false, true);
    }
    // Synagogues with a central bimah also arrange inward-facing benches flanking the platform.
    if (p.styles.lectern === "bimah" && pool && w >= 11 && d >= 9) {
      for (const bx of [2, w - 3])
        for (let by = Math.max(2, pool.y - 1); by <= Math.min(d - 3, pool.y + pool.d + 1); by += 2)
          place("bench", 1, 1, (x, y) => (x === bx && y === by ? 1 : -1), false, true);
    }
  } else if (p.kit) {
    let run: Prop | undefined;
    for (const k of p.kit) {
      const rule = RULES[k] ?? { w: 1, d: 1, place: "any" };
      // Kitchen appliances stand side by side along the back wall with floor kept clear in front.
      if (k === "cooker" || k === "fridge" || k === "sink" || k === "range" || k === "icebox") {
        const last = run;
        const tryWidth = (pw: number) =>
          place(k, pw, 1, (x, y) => (y !== top[x] || top[x + pw - 1] !== y ? 0.1 : 9 - (last ? Math.min(Math.abs(x - last.x - last.w), Math.abs(x + pw - last.x)) * 3 : x * 0.3)), lit.includes(k));
        const placed = (k === "cooker" && w >= 10 ? tryWidth(2) : undefined) ?? tryWidth(rule.w);
        if (placed) {
          run = placed;
          for (let i = placed.x; i < placed.x + placed.w; i++) clear(i, placed.y + 1);
        }
        continue;
      }
      place(k, rule.w, rule.d, (x, y) => (rule.place === "wall" ? walls(x, y, rule.w, rule.d) * 1.5 : rule.place === "centre" ? near(x, y, rule.w, rule.d, centre) : underWindow(x, y, rule.w) * 0.3), lit.includes(k));
    }
  } else if (p.trade === "weaver") {
    const lw = w >= 7 ? 3 : 2;
    // In front of the window, not under it: the light falls on the cloth.
    const loom = place("loom", lw, 2, (x, y) => underWindow(x, y, lw) + (y === (top[x] ?? 0) + 1 ? 3 : 0));
    place("spinwheel", 1, 1, (x, y) => near(x, y, 1, 1, loom) * 0.8);
    place("basket", 1, 1, (x, y) => near(x, y, 1, 1, loom) * 0.6);
    place("bolts", 1, 1, (x, y) => walls(x, y, 1, 1));
    place("vat", 1, 1, (x, y) => walls(x, y, 1, 1) * 1.2);
  } else if (p.trade === "merchant") {
    const cw = Math.max(2, Math.min(4, w - 3));
    const row = Math.min(d - 2, Math.max(1, Math.round(d * 0.55)));
    place("counter", cw, 1, (x, y) => -Math.abs(y - row) * 2 - Math.abs(x + cw / 2 - w / 2) * 0.5);
    place("jars", 2, 1, (x, y) => walls(x, y, 2, 1) * 1.4);
    place("crate", 1, 1, (x, y) => walls(x, y, 1, 1));
    place("sacks", 1, 1, (x, y) => walls(x, y, 1, 1));
  } else if (p.trade === "potter") {
    const wheel = place("throw", 1, 1, (x, y) => underWindow(x, y, 1), true);
    place("claybin", 1, 1, (x, y) => near(x, y, 1, 1, wheel) * 0.7);
    place("potrack", 2, 1, (x, y) => walls(x, y, 2, 1) * 1.5);
  } else if (p.trade === "scholar") {
    const desk = place("desk", 2, 1, (x, y) => underWindow(x, y, 2) + 1, true);
    place("scrolls", 1, 1, (x, y) => near(x, y, 1, 1, desk) * 0.6);
    if (p.seating === "chair") place("stool", 1, 1, (x, y) => (desk && y === desk.y + 1 && x >= desk.x && x <= desk.x + 1 ? 5 : -9));
  } else if (p.program === "serve" && p.seating === "floor") {
    // Low tables with a cushion to each side, an aisle kept round each.
    const set: Prop[] = [];
    for (let n = 0; n < Math.max(1, Math.round((w * d) / 26)); n++) {
      const t = place("lowtable", 1, 1, (x, y) =>
        -Math.abs(y - d * 0.6) * 0.3 + set.reduce((s, o) => s + Math.min(3, Math.hypot(x - o.x, y - o.y)) * 0.6, 0));
      if (!t) break;
      set.push(t);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1]]) place("cushions", 1, 1, (x, y) => (x === t.x + dx && y === t.y + dy ? 1 : -1), false, true);
      for (let y = t.y - 1; y <= t.y + 2; y++) for (let x = t.x - 2; x <= t.x + 2; x++) clear(x, y);
    }
  } else if (p.program === "serve" && p.styles.table === "round") {
    // Small round tables, a chair at each side.
    const set: Prop[] = [];
    for (let n = 0; n < Math.max(2, Math.round((w * d) / 24)); n++) {
      const t = place("table", 2, 1, (x, y) =>
        (fits(x - 1, y, 1, 1) ? 2 : 0) + (fits(x + 2, y, 1, 1) ? 2 : 0) - Math.abs(y - d * 0.62) * 0.3 + set.reduce((s, o) => s + Math.min(4, Math.hypot(x - o.x, (y - o.y) * 1.5)) * 0.6, 0));
      if (!t) break;
      set.push(t);
      for (const sx of [t.x - 1, t.x + 2]) place("stool", 1, 1, (x, y) => (x === sx && y === t.y ? 1 : -1), false, true);
      for (let y = t.y - 1; y <= t.y + 1; y++) for (let x = t.x - 2; x <= t.x + 3; x++) clear(x, y);
    }
  } else if (p.program === "serve") {
    // Long tables with a form either side, an aisle kept round each.
    const tables = Math.max(1, Math.round((w * d) / 34));
    const set: Prop[] = [];
    for (let n = 0; n < tables; n++) {
      const t = place("table", 3, 1, (x, y) =>
        (fits(x, y - 1, 3, 1) ? 2 : 0) + (fits(x, y + 1, 3, 1) ? 2 : 0) - Math.abs(y - d * 0.62) * 0.4 + set.reduce((s, o) => s + Math.min(4, Math.hypot(x - o.x, (y - o.y) * 1.5)) * 0.6, 0));
      if (!t) break;
      set.push(t);
      for (const by of [t.y - 1, t.y + 1]) place("bench", 3, 1, (x, y) => (x === t.x && y === by ? 1 : -1), false, true);
      for (const sx of [t.x - 1, t.x + 3]) place("stool", 1, 1, (x, y) => (x === sx && y === t.y ? 1 : -1), false, true);
      for (let y = t.y - 2; y <= t.y + 2; y++) for (let x = t.x - 1; x <= t.x + 3; x++) clear(x, y);
    }
    if (hearth) place("settle", 2, 1, (x, y) => walls(x, y, 2, 1) + near(x, y, 2, 1, hearth) * 0.6);
  } else if (p.trade === "hunter") {
    place("hides", 1, 1, (x, y) => walls(x, y, 1, 1));
    place("hides", 1, 1, (x, y) => walls(x, y, 1, 1));
  }

  const sleepKind = p.sleep as Kind;
  // A bedstead stands out from the back wall, head to it: in the middle of a bedroom's wall, to one side where the room is lived in too.
  const plain = sleepKind === "bed" && (!p.styles.bed || p.styles.bed === "single");
  const back = (x: number, y: number, pw: number) => y === top[x] && Array.from({ length: pw }, (_, i) => top[x + i]).every((t) => t === y);
  const placedBeds: Prop[] = [];
  const gapScore = (x: number, pw: number) => placedBeds.reduce((acc, o) => {
    const gap = Math.max(x - (o.x + o.w), o.x - (x + pw));
    return acc + (gap >= 1 ? 1.5 : -2.5);
  }, 0);
  const stead = (again?: Prop) => (plain && !p.styles.bed && d >= 6 && w >= 7 ? place("bed", 3, 3, (x, y) =>
    (!back(x, y, 3) ? -1 : 4 + (p.role === "sleep" ? -Math.abs(x + 1.5 - w / 2) * 0.5 : Math.abs(x + 1.5 - w / 2) * 0.3) + fromDoor(x) * 0.3 - (again ? Math.max(0, 5 - Math.abs(x - again.x)) : 0)), false, true) : undefined);
  // A single bed, as long and half as wide again: `at` is how far along the back wall, 0 to 1.
  const single = (at: number) => (plain && d >= 6 ? place("bed", 2, 3, (x, y) => (back(x, y, 2) ? 6 - Math.abs(x + 1 - w * at) + gapScore(x, 2) : -1), false, true) : undefined);
  const cot = () => place(sleepKind, 2, 1, (x, y) => walls(x, y, 2, 1) * 1.5 + y * 0.3 - near(x, y, 2, 1, fire) * 0.1 + placedBeds.reduce((acc, o) => acc + Math.min(3, Math.hypot(x - o.x, y - o.y)) * 0.4, 0));
  const wantBeds = p.beds ?? 1;
  const bed = d >= 4 && p.sleep !== "none" && p.program !== "ward" && p.program !== "inn"
    ? ((wantBeds >= 2 || p.styles.bed === "single" ? single(wantBeds >= 3 ? 0.16 : 0.24) : stead()) ?? single(0.32) ?? cot())
    : undefined;
  const finishBed = (b?: Prop) => {
    if (!b) return;
    placedBeds.push(b);
    for (let x = b.x; x < b.x + b.w; x++) clear(x, b.y + b.d);
  };
  finishBed(bed);
  if (bed && has("chest")) place("chest", 1, 1, (x, y) => near(x, y, 1, 1, bed) * 0.8 + walls(x, y, 1, 1) * 0.3);
  if (bed && wantBeds >= 2) {
    const slots = wantBeds >= 3 ? [0.52, 0.86, 0.35, 0.68] : [0.78];
    for (let n = 1; n < wantBeds; n++) {
      const nextBed = (plain ? single(slots[(n - 1) % slots.length]) : undefined) ?? cot();
      finishBed(nextBed);
    }
  } else if (p.finish === 2 && bed && w * d > 90 && p.sleep !== "none") {
    finishBed(stead(bed) ?? cot());
  }
  // A press in a bedroom, a second cupboard in a better house: end-on against a side wall, clear of the corners.
  if (!p.program && p.seating === "chair" && (p.role === "sleep" ? p.sleep === "bed" : p.finish > 0 && has("shelf") && w >= 8)) {
    const q = place("shelf", 1, 2, (x, y) => ((x === 0 || x === w - 1) && y > (top[x] ?? 0) && y + 3 < d ? 2 - Math.abs(y - d * 0.35) * 0.3 : -1), false, true);
    if (q) q.side = q.x === 0 ? "w" : "e";
  }
  let table: Prop | undefined;
  if (p.program) table = props.find((q) => q.kind === "table" || q.kind === "lowtable");
  else if (p.seating === "chair" && p.dines !== false) {
    const bigTable = w >= 10 && d >= 8 && p.styles.table !== "round";
    const bigW = w >= 12 ? 4 : 3;
    const tw = w >= 8 && d >= 6 ? 3 : 2;
    table = props.find((q) => q.kind === "table")
      ?? (bigTable ? place("table", bigW, 2, (x, y) => -Math.abs(x + bigW / 2 - w * 0.52) * 0.35 - Math.abs(y + 1 - d * 0.58) * 0.4) : undefined)
      ?? place("table", tw, 1, (x, y) => -Math.abs(x + tw / 2 - w * 0.52) * 0.3 - Math.abs(y - d * 0.6) * 0.35);
    if (table) {
      // Chairs at both ends, along the near side, and along the far side so a whole family can sit down together.
      const t = table;
      const endY = t.d >= 2 ? t.y + 1 : t.y;
      const seats: [number, number][] = [
        [t.x - 1, endY],
        [t.x + t.w, endY],
        ...Array.from({ length: t.w }, (_, i): [number, number] => [t.x + i, t.y + t.d]),
        ...Array.from({ length: t.w }, (_, i): [number, number] => [t.x + i, t.y - 1]),
      ];
      const maxSeats = Math.min(t.d >= 2 ? 8 : 6, t.w + 2 + (t.d >= 2 ? 2 : p.finish > 0 ? 1 : 0));
      for (const [sx, sy] of seats.slice(0, maxSeats)) place("stool", 1, 1, (x, y) => (x === sx && y === sy ? 1 : -1), false, true);
    }
  } else if (p.seating === "chair" && (p.role === "entry" || p.role === "hall")) {
    // A settle and a central rug where the household eats in another room.
    if (!has("sofa")) {
      const sw = w >= 9 ? 3 : 2;
      const setScore = (pw: number) => (x: number, y: number) => ((x === 0 || x + pw === w) && y > (top[x] ?? 0) ? 2 - Math.abs(y - d / 2) * 0.2 : -1);
      (sw > 2 ? place("settle", sw, 1, setScore(sw), false, true) : undefined) ?? place("settle", 2, 1, setScore(2), false, true);
    }
    if (w >= 7 && d >= 6) {
      const rw = Math.min(has("sofa") && w >= 10 ? 6 : 4, w - 3), rd = Math.min(has("sofa") && d >= 8 ? 4 : 3, d - 3);
      const rx = Math.max(1, (w - rw) >> 1), ry = Math.max(1, Math.min(d - rd - 1, (d >> 1) - 1));
      let rugOk = true;
      for (let yy = ry; yy < ry + rd; yy++) for (let xx = rx; xx < rx + rw; xx++) if (!inside(xx, yy) || mask[yy * w + xx] === 2) rugOk = false;
      if (rugOk) props.unshift({ id: -1, kind: "rug", x: rx, y: ry, w: rw, d: rd, wall: false, on: false, seed: Math.floor(r() * 1e9) });
    }
  } else if (has("lowtable") || (p.seating === "floor" && p.dines !== false && (p.role === "hall" || p.role === "entry") && w >= 8 && d >= 7)) {
    const bigLow = w >= 10 && d >= 8;
    const medLow = w >= 8 && d >= 7;
    table = (bigLow ? place("lowtable", 3, 2, (x, y) => near(x, y, 3, 2, fire ?? centre) * 0.4 - Math.abs(y + 1 - d * 0.58) * 0.35) : undefined)
      ?? (medLow ? place("lowtable", 2, 1, (x, y) => near(x, y, 2, 1, fire ?? centre) * 0.4 - Math.abs(y - d * 0.6) * 0.3) : undefined)
      ?? place("lowtable", 1, 1, (x, y) => near(x, y, 1, 1, fire ?? centre) * 0.4 - Math.abs(y - d * 0.6) * 0.3);
    if (table) {
      const t = table;
      const ring: [number, number][] = [
        [t.x - 1, t.y],
        [t.x + t.w, t.y],
        ...Array.from({ length: t.w }, (_, i): [number, number] => [t.x + i, t.y + t.d]),
        ...Array.from({ length: t.w }, (_, i): [number, number] => [t.x + i, t.y - 1]),
      ];
      const maxCushions = t.w >= 3 ? 6 : t.w >= 2 ? 4 : 2 + Math.min(1, p.finish);
      for (const [cx, cy] of ring.slice(0, maxCushions)) place("cushions", 1, 1, (x, y) => (x === cx && y === cy ? 5 : -9), false, true);
    }
  }
  if (hearth && !p.program) {
    // Firewood beside the fire and a seat to either side of it.
    const h = hearth;
    place("firewood", 1, 1, (x, y) => (y === h.y && (x === h.x - 1 || x === h.x + h.w) ? 1 : -1), false, true);
    if (p.seating === "chair") for (const sx of [h.x - 1, h.x + h.w].slice(0, 1 + Math.min(1, p.finish))) place(has("armchair") ? "armchair" : "stool", 1, 1, (x, y) => (x === sx && y === h.y + 1 ? 1 : -1), false, true);
  }
  // A bedside or play rug in every bedroom, even modest ones.
  if (bed && bed.d > 1) {
    const x0 = Math.max(0, bed.x - 1), y0 = Math.min(d - 2, bed.y + bed.d - 1);
    const rw = Math.min(placedBeds.length >= 2 ? w - 2 : bed.w + 2, w - x0), rd = Math.min(2, d - y0);
    let ok = rw >= 2 && rd >= 2;
    for (let yy = y0; ok && yy < y0 + rd; yy++) for (let xx = x0; ok && xx < x0 + rw; xx++) if (!inside(xx, yy) || mask[yy * w + xx] === 2) ok = false;
    if (ok) props.unshift({ id: -1, kind: "rug", x: placedBeds.length >= 2 ? 1 : x0, y: y0, w: rw, d: rd, wall: false, on: false, seed: Math.floor(r() * 1e9) });
  }
  // A public room's layout has already placed what it is for.
  // A broom leans on the back wall, in a corner where one is free.
  if (has("broom") && !p.program) place("broom", 1, 1, (x, y) => (y === top[x] ? 1 + (x === 0 || x === w - 1 ? 2 : 0) : -1), false, true);
  const pool = p.furnish.filter((k) => RULES[k] && !(altar && SHRINE.includes(k)) && k !== "lowtable" && !(k === "table" && table && p.program !== "serve") && !(k === "broom" && !p.program) && !(k === "chest" && bed && p.finish > 0) && !(p.program === "shop" && ["loom", "vat", "anvil", "potrack"].includes(k) && props.some(q => q.kind === k)) && !(p.program && p.program !== "passage" && ["table", "cushions", "prayer", "throw"].includes(k)));
  const keep = Math.ceil(pool.length * [0.78, 0.9, 1][p.finish]), list = pool.slice(0, keep);
  // The list once over, then again until the room is as full as rooms for its use are: a store
  // crowded, a sanctum or a court mostly open floor. No more than a few of any one thing.
  let area = 0;
  for (const m of mask) if (m) area++;
  const want = area * (FULL[p.role ?? "hall"] ?? 0.12) * (p.shape === "courtyard" ? 0.4 : 1) * [0.75, 1, 1.15][p.finish];
  const count = new Map<Kind, number>();
  const filled = () => props.reduce((a, q) => a + (q.wall || FLOORED.includes(q.kind) ? 0 : q.w * Math.max(1, q.d)), 0);
  if (!p.program && p.shape !== "courtyard" && (!p.role || p.role === "hall" || p.role === "entry" || p.role === "work")) {
    const study = p.seating === "chair" && p.dines === false && p.finish > 0 && (!has("tv") || p.role === "hall");
    const reading = p.clutter.some(k => k === "book" || k === "books" || k === "letters");
    const sewing = p.clutter.includes("yarn") || p.clutter.includes("cloth");
    if ((study || (windows.length && area >= 64 && filled() < area * 0.18)) && !props.some(q => q.kind === "desk")) {
      const kind = study || reading ? "desk" : sewing ? "basket" : p.seating === "floor" && !table ? "lowtable" : undefined;
      if (kind) {
        const width = kind === "basket" ? 1 : 2;
        const side = place(kind, width, 1, (x, y) => {
          if (!fits(x, y + 1, width, 1)) return -1;
          return 4 + underWindow(x, y, width);
        }, kind === "desk", true);
        if (side) {
          place(p.seating === "floor" ? "cushions" : "stool", 1, 1, (x, y) =>
            y === side.y + 1 && x >= side.x && x < side.x + width ? 1 : -1, false, true);
          if (kind === "lowtable") table = side;
        }
      }
    }
  }
  for (let i = 0, misses = 0; list.length && misses < list.length && (i < list.length || filled() < want); i++) {
    const k = list[i % list.length];
    if (i >= list.length && ((count.get(k) ?? 0) >= 2 || ONCE.includes(k))) {
      misses++;
      continue;
    }
    const rule = RULES[k]!;
    if ((k === "tv" || k === "fridge" || k === "furnace" || k === "counter" || k === "sofa") && props.some((q) => q.kind === k)) {
      misses++;
      continue;
    }
    const tvProp = props.find((q) => q.kind === "tv");
    const rugProp = props.find((q) => q.kind === "rug");
    const anchor = p.program !== "rows" && rule.by && props.find(q => rule.by!.includes(q.kind));
    const scoreFor = (pw: number, pd: number) => (x: number, y: number) => {
      const wl = walls(x, y, pw, pd);
      // The set or workshop furnace stands against the back wall, centred in sight of the floor.
      if (k === "tv" || k === "furnace") return y === top[x] && top[x + pw - 1] === y ? 4 - Math.abs(x + pw / 2 - w / 2) * 0.2 : wl * 0.5;
      if (k === "sofa" && tvProp) {
        // Place the couch squarely facing the lounge rug with clear sightline to the TV (not shoved onto the back wall).
        const idealX = tvProp.x + tvProp.w / 2 - pw / 2;
        const idealY = Math.min(d - pd - 2, tvProp.y + 3);
        const dist = Math.hypot((x - idealX) * 0.7, y - idealY);
        return (y >= tvProp.y + 2 ? 3.5 : -2) - dist * 0.6 + (y + pd === d ? 0.3 : 0);
      }
      if (k === "armchair" && (tvProp || rugProp)) {
        const focus = rugProp ?? tvProp!;
        const coffee = props.find((q) => q.kind === "lowtable");
        const tight = coffee && y === coffee.y && (x === coffee.x - 1 || x === coffee.x + coffee.w) ? -2.2 : 0;
        return near(x, y, 1, 1, focus) * 0.6 + wl * 0.7 + tight;
      }
      if (k === "lamp" && bed) return near(x, y, 1, 1, bed) * 0.6 + wl * 1.1;
      if (k === "potrack" && p.styles.vat === "dyevat")
        return wl - Math.abs(x + pw / 2 - win) * 0.32 - Math.abs(y - top[x] - 1) * 0.3;
      if (anchor) {
        if (anchor.kind === "fixture" && y + pd === anchor.y && x < anchor.x + anchor.w && x + pw > anchor.x) return -3;
        const dx = Math.max(0, x - anchor.x - anchor.w, anchor.x - x - pw);
        const dy = Math.max(0, y - anchor.y - anchor.d, anchor.y - y - pd);
        return wl * 0.7 - Math.hypot(dx, dy) + (y === anchor.y ? 0.6 : 0);
      }
      // A room in rows keeps its floor for the congregation.
      switch (p.program === "rows" ? "wall" : rule.place) {
        case "wall": return wl * 1.5;
        case "corner": return wl * 1.2 + (wl > 1.2 ? 1 : 0);
        case "side": return wl * 1.2 - y * 0.05;
        case "centre": return near(x, y, pw, pd, centre);
        case "fire": return near(x, y, pw, pd, fire ?? centre) * 0.8;
        default: return r();
      }
    };
    const isOn = lit.includes(k) || k === "furnace";
    let placed: Prop | undefined;
    const deepFront = (x: number, y: number) =>
      y + 2 < d && occ[y + 2]?.[x + 1] === 0 && occ[y + 2]?.[x + 2] === 0 ? Math.max(0.1, scoreFor(4, 2)(x, y) + 2) : -1;
    if (k === "sofa" && p.styles.sofa === "modern" && w >= 10 && d >= 8) {
      placed = place(k, 4, 2, deepFront, isOn, true) ?? place(k, rule.w, rule.d, scoreFor(rule.w, rule.d), isOn);
      if (placed && placed.d >= 2) {
        for (let i = placed.x; i < placed.x + placed.w; i++) clear(i, placed.y + placed.d);
      }
    } else if (k === "divan" && w >= 9 && d >= 7 && !props.some((q) => q.kind === "divan" && q.d >= 2)) {
      placed = place(k, 4, 2, deepFront, isOn, true) ?? place(k, rule.w, rule.d, scoreFor(rule.w, rule.d), isOn);
      if (placed && placed.d >= 2) {
        for (let i = placed.x; i < placed.x + placed.w; i++) clear(i, placed.y + placed.d);
      }
    } else if (k === "tv" && w >= 10 && d >= 8) {
      placed = place(k, 3, 1, scoreFor(3, 1), isOn) ?? place(k, rule.w, rule.d, scoreFor(rule.w, rule.d), isOn);
      if (placed) for (let i = placed.x; i < placed.x + placed.w; i++) clear(i, placed.y + 1);
    } else {
      placed = place(k, rule.w, rule.d, scoreFor(rule.w, rule.d), isOn);
    }
    if (k === "sofa" && placed && p.styles.sofa === "modern" && w >= 10 && d >= 8 && !props.some((q) => q.kind === "table" || q.kind === "lowtable")) {
      // A sleek wooden coffee table set in front of the couch across a clear legroom aisle.
      const sx = placed.x + Math.max(0, Math.floor((placed.w - 2) / 2));
      const sy = placed.y + placed.d + 1;
      place("lowtable", 2, 1, (x, y) => (y === sy && Math.abs(x - sx) <= 1 ? 4 - Math.abs(x - sx) : -1), false, true);
    }
    if (placed && k === "potrack" && p.styles.vat === "dyevat") placed.seed = props.find(q => q.kind === "vat")?.seed ?? placed.seed;
    if (placed) (count.set(k, (count.get(k) ?? 0) + 1), (misses = 0));
    else misses++;
  }
  if (p.finish === 2) {
    if (has("plant")) place("plant", 1, 1, (x, y) => walls(x, y, 1, 1) * 1.4);
    if (p.furnish.includes("lamp") || p.furnish.includes("lantern")) place(p.furnish.includes("lamp") ? "lamp" : "lantern", 1, 1, (x, y) => walls(x, y, 1, 1) + near(x, y, 1, 1, bed ?? table) * 0.2, true);
  }
  if (hearth && p.program) {
    const h = hearth;
    place("firewood", 1, 1, (x, y) => (y === h.y && (x === h.x - 1 || x === h.x + 2) ? 5 : y === h.y + 1 ? -Math.abs(x - h.x) : -9));
  }
  if (doorX >= 0 && p.door === "door" && !p.program && !props.some((q) => q.kind === "broom")) place("broom", 1, 1, (x, y) => (y === top[x] ? 1 + (x === 0 || x === w - 1 ? 2 : 0) : -1), false, true);
  if (p.shape === "courtyard" && p.styles.fountain === "well") {
    // A temple court: its well to one side of the way through, an offering table on the other.
    const cy = Math.floor((3 + d - 2) / 2);
    for (const [k, side] of [["well", -1], ["offering", 1]] as const) {
      const x = [3, 2, 4].map((n) => Math.floor(w / 2) + side * n).find((x) => inside(x, cy) && mask[cy * w + x] === 2 && occ[cy][x] !== 1);
      if (x !== undefined && (k === "well" || has(k))) (add(k, x, cy, 1, 1), (occ[cy][x] = 1));
    }
  } else if (p.shape === "courtyard" && p.styles.fountain !== "none") {
    const court = { x: Math.floor(w / 2) - 1, y: Math.floor((3 + d - 2) / 2) - 1, w: 2, d: 2 };
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) if (inside(court.x + i, court.y + j)) occ[court.y + j][court.x + i] = 0;
    add("fountain", court.x, court.y, 2, 2);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) occ[court.y + j][court.x + i] = 1;
  }
  if (d >= 4 && has("rug") && !props.some((q) => q.kind === "rug")) {
    const t = table ?? props.find(q => q.kind === "display" && q.x > 0 && q.x + q.w < w) ?? props.find(q => q.kind === "shopcounter");
    if (t) {
      const margin = t.kind === "shopcounter" ? 0 : 1;
      const x0 = Math.max(0, t.x - margin), y0 = Math.max(0, t.y - margin), x1 = Math.min(w, t.x + t.w + margin), y1 = Math.min(d, t.y + t.d + 1);
      let ok = true;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (!inside(x, y) || mask[y * w + x] === 2) ok = false;
      if (ok) props.unshift({ id: -1, kind: "rug", x: x0, y: y0, w: x1 - x0, d: y1 - y0, wall: false, on: false, seed: Math.floor(r() * 1e9) });
    }
  }
  if (has("cat")) {
    if (hearth && inside(hearth.x, hearth.y + 1)) add("cat", hearth.x + (r() < 0.5 ? 0 : 1), hearth.y + 1, 1, 1);
    else if (fire && fire !== hearth) {
      const cx = fire.x + fire.w, cy = fire.y;
      if (inside(cx, cy) && occ[cy][cx] !== 1) add("cat", cx, cy, 1, 1);
    } else {
      const rug = props.find((q) => q.kind === "rug");
      const cozy = rug && (() => {
        for (let y = rug.y; y < rug.y + rug.d; y++)
          for (let x = rug.x; x < rug.x + rug.w; x++)
            if (inside(x, y) && occ[y][x] === 0) return [x, y] as const;
      })();
      if (cozy) add("cat", cozy[0], cozy[1], 1, 1);
      else {
        const perch = props.find((q) => q.kind === "sacks" || q.kind === "counter");
        if (perch) add("cat", perch.x, perch.y, 1, 1);
        else {
          for (let y = 1; y < d - 1; y++) {
            let found = false;
            for (let x = 1; x < w - 1; x++) if (inside(x, y) && occ[y][x] === 0) { add("cat", x, y, 1, 1); found = true; break; }
            if (found) break;
          }
        }
      }
    }
  }
  if (p.quirkFixtures?.length && w >= 6 && d >= 5) {
    for (const qf of p.quirkFixtures) {
      const placed = place("fixture", qf.w, qf.d, (x, y) => {
        const wl = walls(x, y, qf.w, qf.d);
        return wl > 0 ? wl * 1.4 - (y === (top[x] ?? 0) ? 0.2 : 0) : -1;
      }, true);
      if (placed) placed.item = qf.item;
    }
  }
  // Clutter lies near what it belongs to and never blocks a path.
  const near1 = (item: string) => {
    const want: Record<string, Kind[]> = {
      shoes: ["door"], grain: ["sacks", "quern", "basket"], bowl: ["firepit", "irori", "hearth", "brazier", "range", "sink"],
      pot: ["firepit", "irori", "hearth", "range", "stove", "cooker"], cloth: [sleepKind, "chest", "bolts", "basket"], cup: ["table", "lowtable"],
      toy: [sleepKind, "rug", "cushions"], blocks: [sleepKind, "rug"], yarn: ["loom", "spinwheel", "basket", "armchair"], book: ["desk", "armchair", "shelf"],
      books: ["desk", "armchair", "shelf", "table"], bottles: ["table", "bar", "counter", "shelf"],
      candles: ["table", "desk", "hearth", "lowtable"], "potted-herb": ["window", "table", "counter"],
      letters: ["desk", "table", "armchair"], "tea-set": ["table", "lowtable", "hearth"], chess: ["table", "lowtable", "armchair"],
      shards: ["throw", "potrack"], flowers: ["table", "lowtable", "window"], paper: ["desk", "counter", "radio"],
    };
    return props.find((q) => (want[item] ?? []).includes(q.kind)) ?? props.find(q => q.kind === "display");
  };
  // Nothing is kept that cannot be got at: a small piece shut in by others on every side comes out.
  for (const q of props.filter((q) => q.w * Math.max(1, q.d) === 1 && shutIn(q))) {
    props.splice(props.indexOf(q), 1);
    occ[q.y][q.x] = 0;
  }
  const taken = new Set<number>();
  const tradeClutter: Partial<Record<Trade, string[]>> = {
    weaver: ["yarn", "cloth"], potter: ["shards", "bowl"], scholar: ["books", "letters"],
    merchant: ["letters", "tea-set", "bottles"], hunter: ["bowl", "cloth"],
  };
  const extraClutter = !p.program && p.role !== "sleep" ? (tradeClutter[p.trade] ?? []) : [];
  const items = p.clutter.length || p.program ? [...p.clutter, ...extraClutter] : ["bowl", "cloth", "cup", ...extraClutter];
  const nClutter = [3, 3, 2][p.finish] + Math.floor((w * d) / 95) + (p.childSleepsHere ? 1 : 0);
  const childBed = p.childSleepsHere && props.find(q => q.kind === sleepKind);
  for (let i = 0; i < nClutter && (items.length || (i === 0 && childBed)); i++) {
    const toy = i === 0 && childBed;
    const blocks = i === 1 && childBed;
    const item = toy ? "toy" : blocks ? "blocks" : items.splice(Math.floor(r() * items.length), 1)[0], a = toy || blocks ? childBed : near1(item);
    const door = item === "shoes" ? p.entrance : undefined;
    const ax = door !== undefined ? door + 0.5 : a ? a.x + a.w / 2 : r() * w, ay = door !== undefined ? d - 1 : a ? a.y + (a.wall ? 0.5 : a.d / 2) : r() * d;
    let best = -1, bs = -Infinity;
    for (let y = 0; y < d; y++)
      for (let x = 0; x < w; x++) {
        const k = y * w + x;
        if (!inside(x, y) || occ[y][x] !== 0 || taken.has(k)) continue;
        const s = -Math.hypot(x + 0.5 - ax, y + 0.5 - ay) + r() * 1.5;
        if (s > bs) (bs = s), (best = k);
      }
    if (best < 0 || bs < -3.5) continue;
    taken.add(best);
    const q = add("clutter", best % w, Math.floor(best / w), 1, 1);
    q.item = item;
  }
  props.forEach((q, i) => (q.id = i));
  return props;
}

/** How much each tile is walked: shortest paths from the way in to where the
 * household spends its day, summed and scaled to 0–1. */
export function wornTiles(p: Pick<RoomParams, "w" | "d" | "shape" | "entrance">, props: Prop[], mask = roomMask(p)) {
  const { w, d } = p, out = new Float32Array(w * d);
  const block = new Uint8Array(w * d);
  for (const q of props)
    if (!q.wall && q.kind !== "rug" && q.kind !== "cat" && q.kind !== "clutter")
      for (let y = q.y; y < q.y + q.d; y++) for (let x = q.x; x < q.x + q.w; x++) block[y * w + x] = 1;
  // Entered from below: the lowest floor cell in the entrance's column.
  const low = (x: number) => { for (let y = d - 1; y >= 0; y--) if (mask[y * w + x]) return y; return 0; };
  const entry = p.entrance !== undefined ? { x: p.entrance, y: low(p.entrance) } : props.find((q) => q.kind === "door" || q.kind === "ladder");
  if (!entry) return out;
  const start = entry.y * w + entry.x;
  const prev = new Int32Array(w * d).fill(-1), seen = new Uint8Array(w * d), q = [start];
  seen[start] = 1;
  for (let h = 0; h < q.length; h++) {
    const c = q[h], x = c % w, y = (c / w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = ny * w + nx;
      if (nx < 0 || ny < 0 || nx >= w || ny >= d || seen[k] || !mask[k]) continue;
      seen[k] = 1;
      prev[k] = c;
      if (!block[k]) q.push(k);
    }
  }
  const goals: Kind[] = ["hearth", "firepit", "irori", "brazier", "stove", "range", "table", "lowtable", "bed", "mat", "boxbed", "loom", "counter", "desk", "throw", "sofa", "armchair", "divan",
    "shopcounter", "bar", "fixture", "vat", "anvil", "furnace", "machine", "quern", "sink", "cooker", "basin", "spinwheel"];
  for (const g of props.filter((q) => goals.includes(q.kind))) {
    let k = -1;
    for (let i = 0; i < g.w && k < 0; i++) {
      const front = (g.y + Math.max(1, g.d)) * w + g.x + i;
      if (seen[front] && !block[front]) k = front;
    }
    if (k < 0) k = prev[g.y * w + g.x];
    for (let steps = 0; k >= 0 && steps < w * d; steps++) {
      out[k] += 1;
      k = prev[k];
    }
  }
  let m = 0;
  for (const v of out) m = Math.max(m, v);
  if (m) for (let i = 0; i < out.length; i++) out[i] = Math.min(1, out[i] / Math.max(2, m * 0.6));
  return out;
}

export function wearAt(worn: Float32Array, w: number, d: number, x: number, y: number) {
  const gx = Math.min(w - 1, Math.max(0, x - 0.5)), gy = Math.min(d - 1, Math.max(0, y - 0.5));
  const x0 = Math.floor(gx), y0 = Math.floor(gy), x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(d - 1, y0 + 1);
  const fx = gx - x0, fy = gy - y0;
  return (worn[y0 * w + x0] * (1 - fx) + worn[y0 * w + x1] * fx) * (1 - fy)
    + (worn[y1 * w + x0] * (1 - fx) + worn[y1 * w + x1] * fx) * fy;
}
