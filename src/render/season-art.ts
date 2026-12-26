/** Seasonal dress for scenery: which trees turn, what colour they turn, and
 * what blows through the air. The ground palette turns in habitat-appearance. */
import type Phaser from "phaser";
import { cellHash as hash } from "../core/noise";

const evergreen = [
  "pine",
  "spruce",
  "juniper",
  "palm",
  "saguaro",
  "quiver",
  "spurge",
  "mangrove",
  "eucalyptus",
  "bamboo",
  "tropical",
  "teak",
  "thorn",
  "baobab",
  "redwood",
  "douglas-fir",
  "cedar",
  "cypress",
  "olive",
  "acacia",
  "banyan",
  "ceiba",
  "yew",
  "mahogany",
  "fig",
  "umbrella-tree",
  "mango",
  "banana",
  "sugi",
  "casuarina",
  "pandanus",
  "enset",
  "grass-tree",
  "nature-sal",
  "neem",
  "breadfruit",
  "shea",
  "ahuehuete",
  "mesquite",
  "cactus",
  "prickly-pear",
  "joshua-tree",
  "polylepis",
  "araucaria",
  "tree-fern",
  "ombu",
  "tamarisk",
  "protea",
  "jacaranda",
  "flamboyant",
];
// Evergreen in the temperate sense, but they shed in the tropical dry season
// (the world's winter, hemisphere-flipped) and are thin until the rains.
const dryDeciduous = ["teak", "baobab", "ceiba", "nature-sal", "shea"];
export function turnsColour(sprite: string) {
  return !evergreen.some((k) => sprite.includes(k));
}

/** Shrubs are placed as a generic sprite and named afterwards; where that
 * species has a drawing of its own, show the plant the label will name. The
 * berry bush keeps its sprite: its picked and unpicked states are drawn. */
export function namedShrub(
  sprite: string,
  species: string | undefined,
  has: (frame: string) => boolean,
) {
  if (!species || sprite === "ecology-berry-bush") return sprite;
  const named =
    sprite === "nature-understory-fungi"
      ? `nature-fungus-${species}`
      : `nature-shrub-${species}`;
  return has(named) ? named : sprite;
}

/** A fungus stepped on, where its squashed frame is drawn. */
export function trodden(
  sprite: string,
  flat: boolean,
  has: (frame: string) => boolean,
) {
  return flat && has(`${sprite}-trodden`) ? `${sprite}-trodden` : sprite;
}

/** One of a sprite's drawn variants (`-2`, `-3`), so a wood is not one tree
 * stamped and mirrored. */
export function treeVariant(
  sprite: string,
  roll: number,
  has: (frame: string) => boolean,
) {
  if (sprite === "nature-shrub-broom" && has(`${sprite}-2`))
    return roll < 0.5 ? sprite : `${sprite}-2`;
  const n = 1 + Math.floor(roll * 3);
  return n > 1 && has(`${sprite}-${n}`) ? `${sprite}-${n}` : sprite;
}

export const crateFrame = (roll: number) => roll < 0.5 ? "nature-crate-b" : "nature-crate-c";
/** The frame drawn for the season, where one exists: leafless in winter,
 * turned in autumn, in blossom in spring. Returns the frame and whether it is already dressed, in
 * which case no tint should be laid over it. */
export function seasonFrame(
  sprite: string,
  season: string,
  ecology: string,
  has: (frame: string) => boolean,
): [string, boolean] {
  if (
    ecology === "tropical-woodland" ||
    ecology === "desert" ||
    !turnsColour(sprite)
  )
    return [sprite, false];
  const dressed =
    season === "winter"
      ? `${sprite}-bare`
      : season === "autumn"
        ? `${sprite}-autumn`
        : season === "spring"
          ? `${sprite}-spring`
          : "";
  return dressed && has(dressed) ? [dressed, true] : [sprite, false];
}

// Multiply tints, so each is read against the canopy's own green rather than
// replacing it. Autumn picks one per tree so a wood is mixed, not uniform.
const autumnTints = [0xffb457, 0xf0954a, 0xffd06a, 0xd9793f, 0xe8b96a];
const winterTint = 0xa79d86;

/** Tint for a tree canopy, or undefined to leave the sprite alone. */
export function foliageTint(
  sprite: string,
  season: string,
  ecology: string,
  variation: number,
): number | undefined {
  if (dryDeciduous.some((k) => sprite.includes(k)))
    return season === "winter" ? 0xd2a868 : season === "spring" ? 0xe6cf98 : undefined;
  if (ecology === "tropical-woodland" || ecology === "desert") return undefined;
  if (!turnsColour(sprite)) return season === "winter" ? 0xc8d2d8 : undefined;
  if (season === "autumn")
    return autumnTints[
      Math.floor(variation * autumnTints.length) % autumnTints.length
    ];
  if (season === "winter") return winterTint;
  if (season === "spring") return 0xd8ffc8;
  return undefined;
}

export type DriftKind = "leaf" | "blossom" | "snow" | "rain" | "hail" | "dust";
export type DriftStyle = {
  kind: DriftKind;
  colors: string[];
  /** Motes per million world pixels of view, so density holds at any zoom. */
  density: number;
  /** Fall speed range in world pixels per second. */
  fall: [number, number];
  /** How hard the wind carries it sideways, px/s at full strength. */
  windPull: number;
  /** Lateral wobble on the gust, in pixels. */
  sway: number;
  /** Frames per second of tumble; 0 leaves the frame to the wind. */
  spin: number;
  alpha: number;
  splash?: boolean;
  /** Lands as a stone that hops once and lies where it fell until it melts. */
  bounce?: boolean;
  /** Falls from the trees in view, this many at a time per tree, rather
   * than filling the air; with no tree in sight there is none. */
  perTree?: number;
};

const styles: Record<DriftKind, Omit<DriftStyle, "colors" | "density">> = {
  leaf: {
    kind: "leaf",
    fall: [14, 30],
    windPull: 70,
    sway: 7,
    spin: 3,
    alpha: 0.85,
    perTree: 0.7,
  },
  blossom: {
    kind: "blossom",
    fall: [10, 22],
    windPull: 60,
    sway: 9,
    spin: 2,
    alpha: 0.8,
    perTree: 0.4,
  },
  snow: {
    kind: "snow",
    fall: [12, 26],
    windPull: 48,
    sway: 6,
    spin: 1,
    alpha: 0.9,
  },
  rain: {
    kind: "rain",
    fall: [330, 470],
    windPull: 190,
    sway: 0,
    spin: 0,
    alpha: 0.45,
    splash: true,
  },
  hail: {
    kind: "hail",
    fall: [520, 700],
    windPull: 130,
    sway: 0,
    spin: 0,
    alpha: 0.95,
    bounce: true,
  },
  // Grit goes with the wind, not down: some of it is rising.
  dust: {
    kind: "dust",
    fall: [-10, 26],
    windPull: 400,
    sway: 9,
    spin: 0,
    alpha: 0.8,
  },
};
const drift = (
  kind: DriftKind,
  colors: string[],
  density: number,
): DriftStyle => ({ ...styles[kind], colors, density });
const SNOW = ["#ffffff", "#e4eef6", "#cfe0ee"];
/** Hailstones falling through the rain that brings them. */
export const hailStyle = (hail: number): DriftStyle | undefined =>
  hail > 0.05 ? drift("hail", ["#ffffff", "#e9f3fb", "#cfe2f2"], 70 + 50 * Math.round(hail * 10)) : undefined;

/** Sideways over downward speed of a falling mote in this wind, east positive:
 * the slant the scene's drift moves at, for skies drawn outside the scene. */
export function driftLean(kind: DriftKind, wind: { angle: number; strength: number }) {
  const { fall, windPull } = styles[kind];
  const push = windPull * wind.strength;
  const down = Math.max(fall[0], (fall[0] + fall[1]) / 2 + push * Math.sin(wind.angle));
  return Math.max(-2, Math.min(2, (push * Math.cos(wind.angle)) / down));
}

const woodland = ["temperate-woodland", "boreal-woodland", "riparian-woodland"];

/** What is in the air here, if anything. Falling weather outranks the
 * season's debris: nothing blows blossom about in a downpour. Quiet by
 * default, because a mote storm in every scene would be worse than a clear
 * sky. */
export function driftStyle(
  season: string,
  ecology: string,
  climate: string,
  condition: string,
  tempC: number,
  rain = 0.6,
  blizzard = 0,
  dust = 0,
  culture?: string,
): DriftStyle | undefined {
  // A blizzard's snow comes sideways, and far more of it.
  if (condition === "snow" && blizzard > 0.3)
    return { ...drift("snow", SNOW, 500 + 100 * Math.round(blizzard * 6)), fall: [26, 60], windPull: 340, sway: 10, spin: 2 };
  if (condition === "dust")
    return drift("dust", ["#f0d9a8", "#dcb878", "#c99a5a"], 150 + 90 * Math.round(dust * 8));
  if (condition === "snow")
    return drift("snow", SNOW, 260);
  if (condition === "rain")
    return tempC <= 0
      ? drift("snow", SNOW, 230)
      : drift("rain", ["#cfe0ef", "#b9d0e4"], 120 + 65 * Math.round(rain * 10));
  const wooded = woodland.includes(ecology);
  if (
    season === "winter" &&
    tempC < 2 &&
    (climate === "boreal" || climate === "tundra")
  )
    return drift("snow", SNOW, 90);
  if (ecology === "desert") return undefined;
  if (season === "autumn" && climate !== "tropical")
    return drift(
      "leaf",
      ["#d98a3f", "#e0a84e", "#c9673a", "#b9903f"],
      wooded ? 130 : 55,
    );
  if (season === "spring" && ecology !== "tropical-woodland") {
    // Save pink sakura petals for East Asian settings; elsewhere use hawthorn/apple ivory petals.
    const petals = culture === "east-asian"
      ? ["#f4c3d6", "#f8dbe6", "#e9a6c1"]
      : ["#f7f3e4", "#ebe5ce", "#f6e6b8"];
    return drift("blossom", petals, wooded ? 95 : 42);
  }
  if (
    (season === "summer" || ecology === "tropical-woodland" || ecology === "savanna") &&
    condition !== "overcast" &&
    tempC >= 16
  )
    return {
      ...drift(
        "blossom",
        ecology === "savanna" ? ["#f2e4b0", "#e6d08e"] : ["#faf5d4", "#ede8b6", "#f8f4e2"],
        wooded ? 55 : 28,
      ),
      fall: [6, 13],
      alpha: 0.62,
      perTree: 0.28,
    };
  return undefined;
}

/** Fallen leaves, what a turned tree drops round its foot. */
export const LEAF_COLOURS = [0xd8662e, 0xe8a03a, 0xf2c45a, 0xb8452a, 0x9a6a3a];
export const LITTER_W = 52,
  LITTER_H = 26;
/** A drift of fallen leaves round a tree's foot, thick by the trunk and
 * scattered at the edge, each leaf a lit pixel or two over a dark one. */
export function leafLitter(scene: Phaser.Scene, variant: number) {
  const key = `leaf-litter-${variant}`;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, LITTER_W, LITTER_H)!;
  const ctx = tex.getContext();
  for (let i = 0; i < 90; i++) {
    const a = hash(i, variant, 861) * Math.PI * 2,
      r = Math.sqrt(hash(i, variant, 863)) * (0.35 + hash(i, variant, 865) * 0.65);
    const x = Math.round(LITTER_W / 2 + Math.cos(a) * r * (LITTER_W / 2 - 2)),
      y = Math.round(LITTER_H / 2 + Math.sin(a) * r * (LITTER_H / 2 - 2));
    const colour = LEAF_COLOURS[Math.floor(hash(i, variant, 867) * LEAF_COLOURS.length)];
    ctx.fillStyle = "rgba(58,40,24,0.55)";
    ctx.fillRect(x, y + 1, 2, 1);
    ctx.fillStyle = `#${colour.toString(16).padStart(6, "0")}`;
    ctx.fillRect(x, y, hash(i, variant, 869) < 0.5 ? 2 : 1, 1);
  }
  tex.refresh();
  return key;
}

export type RootTuftStyle = "lush" | "savanna" | "autumn";
const ROOT_TUFT_PAL: Record<RootTuftStyle, [string, string, string, string]> = {
  lush: ["#274c1d", "#447828", "#6da438", "#98c84e"],
  savanna: ["#4c4620", "#766e30", "#9e9442", "#c6ba5e"],
  autumn: ["#3e4820", "#646c2a", "#8e8836", "#b89c46"],
};
/** Small hand-clustered grass and clover blades tucked across a tree's flared
 * root toes, so trunks sit inside the meadow turf rather than on top of it. */
export function rootTufts(scene: Phaser.Scene, style: RootTuftStyle, variant: number) {
  const key = `root-tufts-${style}-${variant}`;
  if (scene.textures.exists(key)) return key;
  const w = 48, h = 18;
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  const [dark, mid, lit, tip] = ROOT_TUFT_PAL[style];
  const clusters = 7 + (variant % 2);
  for (let i = 0; i < clusters; i++) {
    const u = (i / Math.max(1, clusters - 1)) * 2 - 1;
    const cx = Math.round(w / 2 + u * 16 + (hash(i, variant, 881) - 0.5) * 4);
    const cy = Math.round(12 + Math.cos(u * 1.4) * 3 + (hash(i, variant, 883) - 0.5) * 2);
    // Tiny soft contact cushion under each root tuft.
    ctx.fillStyle = "rgba(24,38,16,0.45)";
    ctx.fillRect(cx - 2, cy + 1, 5, 1);
    const blades = 3 + Math.floor(hash(i, variant, 885) * 2);
    for (let b = 0; b < blades; b++) {
      const dx = b - Math.floor(blades / 2);
      const tall = 2 + Math.floor(hash(i * 7 + b, variant, 887) * 3);
      const lean = dx < 0 ? -1 : dx > 0 ? 1 : 0;
      for (let k = 0; k < tall; k++) {
        const px = cx + dx + (k >= tall - 1 ? lean : 0);
        const py = cy - k;
        ctx.fillStyle = k === 0 ? dark : k === tall - 1 ? (dx <= 0 ? tip : lit) : mid;
        ctx.fillRect(px, py, 1, 1);
      }
    }
    if (style === "lush" && hash(i, variant, 889) < 0.28) {
      ctx.fillStyle = hash(i, variant, 891) < 0.65 ? "#f5f0dc" : "#f2d256";
      ctx.fillRect(cx, cy - 3, 1, 1);
      ctx.fillRect(cx + 1, cy - 2, 1, 1);
    }
  }
  tex.refresh();
  return key;
}
