import { CYCLE_SEATS, type CyclePose } from "../../../core/cycles";
import type { CharacterAppearance } from "../../../core/character";
import type { RestingExpression } from "../../../core/persona";
import { frameCount, type CharacterPose } from "../poses";
import type { CarriedArt } from "../props";
import { flush, luma, mix, ramp, type Ramp } from "../v2/pixels";
import { drawHead, hairBehind, headSpans, hides as hatHides, LIP_PAINT, type Head, type View } from "./head";
import { dollStyle, drawHybrid, hybridFigure, round as roundEven } from "./hybrid";
import { irisOf } from "../../portraits/sculpted";
import { clothColours, fabricLight, jacketSleeves } from "../cloth";
import { apron, bag, bangles, creel, hoodDown, infant, neckwear, shawl, shoulderCloth, toga, type Figure } from "./extras";
import type { Material } from "../../../content/characters/wardrobe/cloth";
import {
  ACCENT, APRON, BLUSH, DECO, MARK, ORN, PLUME, SMEAR, BOOT, CLOAK, CX, EYE, GLASS, H, HAIR, HAT, INNER, IRIS, KERCHIEF, LEATHER, LEG, LIP, LOWER, PATCH,
  ARMOUR, BALLOON, BRASS, CANDY, CLAY, DRAPE, FISH, JUICE, SKY, EMBLEM, FLAG, LIQUID, MATS, PURPLE, STRAW, WOOD, METAL, Mask, SHAWL, SHEATH, SHIELD, STEEL, SKIN, SOLE, STUBBLE, Sheet, TOP, TRIM, VEST, W, WHITE, flat, rnd,
} from "./paint";

// Renderer F, the paper doll. A figure is a few joints in body space, turned
// to one of eight facings and projected straight onto the native grid. Every
// shape is drawn at its final pixel size, so there is nothing to resample:
// a body part is a flat field with a shade band on the side away from the
// light and a dark line round it. Garments, hair and hats are rules over those
// joints, so every kit works in every facing and pose.

/** Feet stand on this row. */
const GY = 77;
/** Body-space row a swimmer's shoulders are sunk to; `SWIM_IMMERSION` is the matching waterline. */
const SWIM_SHOULDER = 13;
export const SWIM_IMMERSION = H - GY + SWIM_SHOULDER - 1;
/** A step forward drops the foot this far down the screen. */
const TILT = 0.25;

type J = [number, number, number];
type Limb = { root: J; mid: J; end: J };
type Rig = {
  legs: Limb[];
  arms: Limb[];
  /** Upper body raised (+) or sunk (-), pixels. */
  rise: number;
  /** Upper body carried forward, pixels at the shoulder. */
  lean: number;
  nod: number;
  seated: boolean;
  blink: boolean;
  /** Which way the stride is swinging, -1 to 1, and whether the body travels:
   * loose cloth and hair follow both a frame late. */
  sway: number;
  moving: boolean;
  /** A held expression that overrides the resting one. */
  face?: Face;
  /** Hair and loose cloth lifted (+) or trailing (-) by the motion. */
  lift: number;
  tilt: number;
  smear?: "hands" | "tool" | "feet";
  /** A held tool's direction from the working hand, in body space. */
  tool?: J;
  /** Which arm is the working one. */
  near: number;
  look: number;
  /** Leaning on a crutch under the right arm. */
  crutch?: boolean;
  /** A stick in the near hand: the lame, the old, the blind feeling ahead. */
  cane?: boolean;
};

export type Face = "o" | "squint" | "grit" | "talk" | "glee" | "wail" | "glare" | "agape" | "blush" | "glum";
/** Style A draws four held faces; the large feelings fall back to the nearest. */
const plainFace = (f?: Face) => (f === "glee" || f === "wail" || f === "blush" || f === "glum" ? "squint" : f === "glare" ? "grit" : f === "agape" ? "o" : f);
/** Hand targets out from the shoulder, up from it, and forward; foot targets
 * out from the hip, up from the ground, and forward. One entry serves both sides. */
type Rel = readonly [number, number, number];
type Key = {
  rise?: number;
  lean?: number;
  nod?: number;
  knee?: number;
  hands?: readonly [Rel, Rel?];
  feet?: readonly [Rel, Rel?];
  face?: Face;
  lift?: number;
  /** The working hand alone, relative to its own shoulder; inward is negative. */
  one?: Rel;
  /** The other hand, the same way. */
  off?: Rel;
  /** Both hands pulled in to within this of the centre line: clasped. */
  mid?: number;
  /** Both hands on one haft: the working hand here, the other lower down it. */
  grip?: Rel;
  /** Where a held tool points from the hand: toward the working side, up, forward. */
  tool?: Rel;
  /** Weight shifted sideways: the shoulders this far over, in pixels. */
  tilt?: number;
  /** Shoulders raised, in pixels. */
  shoulders?: number;
  /** Motion lines behind what moved fastest into this frame. */
  smear?: "hands" | "tool" | "feet";
  /** The head turned a facing to the working side (+) or away (-). */
  look?: number;
};
/**
 * The scene carries a jump through its arc and squashes the sprite at either
 * end; these keys are only the body: anticipation, the stretch of the
 * launch, the tuck at the apex, the reach for the ground, and the weight
 * taken on landing. Four keys a pose, one a frame.
 */
// Tools, by how they are used. `grip` and `tool` are in the working hand's
// frame, so one table serves either hand and every facing. Frame 2 is the
// contact the gameplay waits for.
const chop: readonly Key[] = [
  { grip: [-1.5, 5, -2], tool: [0, 0.5, -1], lean: -0.6 },
  { grip: [-1.5, 6, 0.6], tool: [0, 1, 0.3], lean: 0.3 },
  { grip: [-1.8, -3, 3.6], tool: [0, -0.7, 1], lean: 1.8, rise: -1, knee: 2, smear: "tool" },
  { grip: [-1.5, -1, 2.6], tool: [0, 0.1, 1], lean: 0.6 },
];
const dig: readonly Key[] = [
  { grip: [-1.5, -1, 2], tool: [0, -1, 0.3] },
  { grip: [-1.5, -4, 2.4], tool: [0, -1, 0.15], rise: -1, feet: [[0, 0, 0], [0, 1.6, 1.2]], knee: 2, smear: "hands" },
  { grip: [-1.5, -2, 1], tool: [0, -0.7, 0.7], lean: -0.6 },
  { grip: [-1.5, 0, 2.6], tool: [0, -0.3, 1], lean: 0.3 },
];
const rake: readonly Key[] = [
  { grip: [-1.5, -3, 4.2], tool: [0, -0.5, 1], lean: 1.5, knee: 1.5 },
  { grip: [-1.5, -3, 2.4], tool: [0, -0.6, 1], lean: 0.7 },
  { grip: [-1.5, -3.5, 0.6], tool: [0, -0.7, 1], lean: -0.3, smear: "tool" },
  { grip: [-1.5, -3, 2.8], tool: [0, -0.5, 1], lean: 0.8 },
];
const sickle: readonly Key[] = [
  { one: [2.5, -4, 2], tool: [1, 0.2, 0.6], rise: -2, lean: 1.5, knee: 3 },
  { one: [0, -5, 3], tool: [0.3, 0, 1], rise: -2, lean: 1.6, knee: 3 },
  { one: [-2.6, -5, 2.6], tool: [-1, 0, 0.6], rise: -2, lean: 1.6, knee: 3, smear: "tool" },
  { one: [0, -4, 2], tool: [0.4, 0.2, 1], rise: -1, lean: 1, knee: 2 },
];
const scythe: readonly Key[] = [
  { grip: [2, -2, 0.6], tool: [1, -0.6, 0.4], lean: 0.4, knee: 1.5 },
  { grip: [1, -3, 2], tool: [0.4, -0.7, 1], lean: 0.8, knee: 1.5 },
  { grip: [-2, -3, 2], tool: [-1, -0.6, 0.5], lean: 0.9, knee: 2, smear: "tool" },
  { grip: [-1, -2, 1.2], tool: [-0.4, -0.5, 1], lean: 0.4 },
];
const thrust: readonly Key[] = [
  { grip: [-1.5, -1.5, -1], tool: [0, 0.1, 1], lean: -0.5 },
  { grip: [-1.5, -1, 1], tool: [0, 0.05, 1] },
  { grip: [-1.5, -1, 5.6], tool: [0, 0, 1], lean: 1.8, feet: [[0, 0, 2.6], [0, 0, -1.6]], smear: "hands" },
  { grip: [-1.5, -1.5, 2], tool: [0, 0.1, 1], lean: 0.5 },
];
const stick: readonly Key[] = [
  { one: [2, 0, -1.5], tool: [1, 0.2, -0.5], lean: -0.3 },
  { one: [1, 0, 1], tool: [0.6, 0, 1] },
  { one: [-2, -1, 3], tool: [-0.6, 0, 1], lean: 1.2, smear: "tool" },
  { one: [-1, -2, 2], tool: [-0.2, -0.3, 1], lean: 0.4 },
];

// Trades at their work. Each table is a loop: frame 2 is the stroke that
// lands, where the scene puts its sparks, chips and splashes.
const circle = (i: number, r: number) => [[r, 0], [0, r], [-r, 0], [0, -r]][i];
const trades: Partial<Record<CharacterPose, readonly Key[]>> = {
  // Both hands on a paddle round the pot.
  "work-stir": [0, 1, 2, 3].map((i): Key => {
    const [dx, dz] = circle(i, 1.4);
    return { one: [-4.2 + dx, -4.5, 3.6 + dz], off: [-5 - dx, -7, 3.4 + dz], lean: 0.9, nod: 1, tilt: dx * 0.25 };
  }),
  "work-knead": [
    { hands: [[-3.6, -5, 2.6]], lean: 0.6, nod: 1 },
    { hands: [[-3.6, -5.8, 4]], lean: 1.2, nod: 1 },
    { hands: [[-3.2, -6.8, 5]], lean: 1.9, rise: -1, nod: 1, shoulders: -1 },
    { hands: [[-3.6, -5.6, 3.4]], lean: 1, nod: 1 },
  ],
  // A pestle lifted high and driven down into the mortar.
  "work-pound": [
    { hands: [[-4.6, -3.5, 3.2]], lean: 0.3 },
    { hands: [[-4.6, -1, 3]], lean: -0.3, rise: 1, shoulders: 1 },
    { hands: [[-4.6, -7.5, 3.4]], lean: 1.1, rise: -1, knee: 1.6, nod: 1, smear: "hands" },
    { hands: [[-4.6, -6.5, 3.2]], lean: 0.7, nod: 1 },
  ],
  // The far hand holds the work on the anvil; the hammer comes over from behind the shoulder.
  "work-hammer": [
    { one: [0.5, 2.5, 0.5], off: [-3, -6.5, 4.2], lean: -0.1 },
    { one: [0.6, 7.2, -0.4], off: [-3, -6.5, 4.2], lean: -0.5, shoulders: 1 },
    { one: [-2.2, -6, 5], off: [-3, -6.8, 4.4], lean: 1.2, rise: -1, knee: 1.5, nod: 1, smear: "hands" },
    { one: [-1.6, -4, 4.2], off: [-3, -6.5, 4.2], lean: 0.6, nod: 1 },
  ],
  "work-saw": [0, 1, 2, 3].map((i): Key => {
    const z = [1, 3, 5.2, 3][i];
    return { one: [-1.8, -5 - z * 0.25, z], off: [-3.4, -7.2, 4.6], lean: 0.6 + z * 0.15, nod: 1, smear: i === 2 ? "hands" : undefined };
  }),
  // Low hand driving, high hand steering: the broom's foot sweeps twice as far.
  "work-sweep": [0, 1, 2, 3].map((i): Key => {
    const dx = [-2, -0.5, 2.4, 1][i];
    return { one: [-3 + dx, -6.5, 3], off: [-4.5 - dx, -3, 1.6], lean: 0.8, nod: 1, tilt: dx * 0.3 };
  }),
  "work-write": [0, 1, 2, 3].map((i): Key => ({
    one: [-4 + [0, 0.6, 1.2, 0.5][i], -4.2 + [0, 0.3, -0.2, 0.2][i], 3.8], off: [-4.4, -4.6, 3.4], lean: 0.4, nod: 2,
  })),
  "work-pour": [
    { one: [-2.4, -4.5, 3.4], off: [-4, -6, 4.2] },
    { one: [-2.6, -1, 4], off: [-4, -6, 4.2], nod: 1 },
    { one: [-2.8, -0.6, 4.4], off: [-4, -6, 4.4], nod: 1, lean: 0.4 },
    { one: [-2.6, -3.6, 3.8], off: [-4, -6, 4.2] },
  ],
  // Standing hand-crank circle (silk-reeling swift, ropewalk wheel, windlass); off hand guides the thread.
  "work-crank": [0, 1, 2, 3].map((i): Key => {
    const [dy, dz] = [[2.6, 0], [0, 2.6], [-2.6, 0], [0, -2.6]][i];
    return {
      one: [-2.2, -3.6 + dy, 4.2 + dz],
      off: [-3.6, -5.0, 3.6],
      lean: 0.5 + dz * 0.14,
      nod: 1,
      tilt: dz * 0.18,
    };
  }),
  // Two-handed vertical push-pull stroke (fleshing stretched hides, brushing paper boards, planing beams).
  "work-scrape": [
    { one: [-2.2, -2.0, 4.6], off: [-3.8, -2.0, 4.6], lean: 0.3, rise: 1 },
    { one: [-2.2, -4.4, 5.1], off: [-3.8, -4.4, 5.1], lean: 1.0, nod: 1, smear: "hands" },
    { one: [-2.2, -7.0, 4.5], off: [-3.8, -7.0, 4.5], lean: 1.5, rise: -1, knee: 1.4, nod: 1 },
    { one: [-2.2, -4.2, 3.6], off: [-3.8, -4.2, 3.6], lean: 0.7, nod: 1 },
  ],
  // Off hand braces a steel chisel; near hand raises a wooden mallet to shoulder height and taps cleanly.
  "work-chisel": [
    { one: [0.1, 1.4, 1.4], off: [-3.2, -5.8, 4.4], lean: 0.1 },
    { one: [0.4, 4.4, 0.9], off: [-3.2, -5.8, 4.4], lean: -0.2, shoulders: 1 },
    { one: [-2.0, -4.8, 4.6], off: [-3.2, -6.0, 4.5], lean: 0.9, rise: -1, knee: 1, nod: 1, smear: "hands" },
    { one: [-1.4, -3.2, 3.8], off: [-3.2, -5.8, 4.4], lean: 0.5, nod: 1 },
  ],
  // Low seated/stooped wheel-throwing: both cupped hands rise and narrow around wet clay.
  "work-throw": [
    { one: [-2.4, -7.0, 4.2], off: [-3.8, -7.0, 4.2], rise: -3, knee: 3.5, lean: 1.1, nod: 2 },
    { one: [-2.6, -5.7, 4.4], off: [-3.6, -5.7, 4.4], rise: -3, knee: 3.5, lean: 1.0, nod: 2 },
    { one: [-2.8, -4.4, 4.3], off: [-3.4, -4.4, 4.3], rise: -2, knee: 3.2, lean: 0.8, nod: 1, shoulders: 1 },
    { one: [-2.5, -5.9, 4.2], off: [-3.7, -5.9, 4.2], rise: -3, knee: 3.5, lean: 1.1, nod: 2 },
  ],
  // Kneeling at the hand mill, turning the handle round; the other hand feeds the grain.
  "work-quern": [0, 1, 2, 3].map((i): Key => {
    const [dx, dz] = circle(i, 1.4);
    return { one: [-2.6 + dx, -6, 4.2 + dz], off: [-4, -6.5, 3], rise: -4, knee: 4, lean: 1.2, nod: 1, tilt: dx * 0.2 };
  }),
  // On the knees at the metate: the mano pushed out along the stone and drawn back.
  "work-grind": [0, 1, 2, 3].map((i): Key => {
    const z = [2.6, 4, 5.6, 4][i];
    return { hands: [[-3.8, -6.6 - (z - 2.6) * 0.2, z]], rise: -5, knee: 5, lean: 1.6 + z * 0.2, nod: 1, smear: i === 2 ? "hands" : undefined };
  }),
  "work-weave": [
    { one: [-3.4, -5, 4], off: [-3.4, -5, 4], nod: 1, lean: 0.5 },
    { one: [-0.4, -5, 4.2], off: [-3.4, -5, 4], nod: 1, lean: 0.5, tilt: 0.4 },
    // The weft beaten in.
    { one: [-3.6, -5.4, 2.8], off: [-3.6, -5.4, 2.8], nod: 1, lean: 0.2, shoulders: -1 },
    { one: [-3.4, -5, 4], off: [-0.6, -5, 4.2], nod: 1, lean: 0.5, tilt: -0.4 },
  ],
  "work-scrub": [0, 1, 2, 3].map((i): Key => {
    const z = [0, 1.5, 3, 1.5][i];
    return { one: [-3, -7, 2.4 + z], off: [-3.4, -7.2, 5.4 - z], rise: -3, knee: 3, lean: 1.7, nod: 1, tilt: (z - 1.5) * 0.2 };
  }),
  "work-rinse": [
    { hands: [[-3.4, -7, 3.6]], rise: -3, knee: 3, lean: 1.6, nod: 1 },
    { hands: [[-3.3, -9.2, 4.3]], rise: -3, knee: 3, lean: 2.2, nod: 2 },
    { hands: [[-3.6, -6, 3.4]], rise: -3, knee: 3, lean: 1.4, nod: 1, shoulders: 1 },
    { hands: [[-3.4, -7.4, 3.8]], rise: -3, knee: 3, lean: 1.7, nod: 1 },
  ],
  // Hauling a line hand over hand.
  "work-fish": [0, 1, 2, 3].map((i): Key => {
    const p = [0, 0.5, 1, 0.5][i];
    return { one: [-3.2, -3 - 3 * p, 4 - p], off: [-3.2, -6 + 3 * p, 3 + p], rise: -2, knee: 2.5, lean: 1 - p * 0.8, nod: 1 };
  }),
  "work-hang": [
    { hands: [[-2.6, -4, 3.2]] },
    { hands: [[-2.2, 2, 3.4]], lean: -0.3 },
    { hands: [[-1.8, 4.2, 3.6]], lean: -0.5, rise: 1, shoulders: 1, nod: -1 },
    { hands: [[-2.2, 1, 3.4]], lean: -0.2 },
  ],
  // Squatting along the row: reach, pick, lift it to the other hand.
  "work-tend": [
    { one: [-2.4, -7.6, 4], off: [-1.4, -6.4, 2], rise: -3, knee: 3, lean: 1.5, nod: 1 },
    { one: [-2.8, -9, 5.2], off: [-1.4, -6.4, 2], rise: -3, knee: 3, lean: 2, nod: 2 },
    { one: [-2.6, -9.4, 5], off: [-1.4, -6.4, 2], rise: -3, knee: 3, lean: 2.1, nod: 2, tilt: 0.4 },
    { one: [-1.6, -5.6, 2.6], off: [-1.4, -6.4, 2], rise: -2, knee: 2.5, lean: 1.2, nod: 1 },
  ],
  "work-sort": [
    { one: [-3.6, -5, 4], off: [-3, -5.6, 3.2], nod: 1, lean: 0.4 },
    { one: [-2.6, -4.6, 4.6], off: [-3, -5.6, 3.2], nod: 1, lean: 0.5 },
    { one: [-0.6, -5.2, 4.2], off: [-3, -5.6, 3.2], nod: 1, lean: 0.5, tilt: 0.5 },
    { one: [-2.2, -5, 3.6], off: [-3, -5.6, 3.2], nod: 1, lean: 0.4 },
  ],
  // Hands behind the back, bent to look the work over.
  "work-check": [
    { hands: [[-2.6, -6, -1.6]], lean: 0.5 },
    { hands: [[-2.6, -6, -1.6]], lean: 0.9, nod: 1 },
    { hands: [[-2.6, -6, -1.6]], lean: 1, nod: 2 },
    { hands: [[-2.6, -6, -1.6]], lean: 0.6, nod: 1, tilt: 0.4 },
  ],
  // The lute across the body: strumming hand at the bowl, the other up the neck.
  "play-strum": [0, 1, 2, 3].map((i): Key => ({
    one: [-2.4, -5.6 + [0, -1.2, 0.6, -0.6][i], 3.4], off: [-0.6, -1.6, 3.6 + [0, 0.3, 0, -0.3][i]],
    nod: i === 2 ? 1 : 0, tilt: [0, 0.4, 0.6, 0.2][i],
  })),
  "play-drum": [0, 1, 2, 3].map((i): Key => {
    const up = i % 2 === 0;
    return { one: [-3.4, up ? -3.6 : -5.8, 3.8], off: [-3.4, up ? -5.8 : -3.6, 3.8], nod: i === 2 ? 1 : 0, rise: i === 2 ? -1 : 0 };
  }),
  // Held out to the working side from the lips; the far hand crosses to the mouth.
  "play-flute": [0, 1, 2, 3].map((i): Key => ({
    one: [-2.4, 3.4 + [0, 0.3, 0, -0.3][i], 3], off: [-6.4, 3.6, 2.6], tilt: [0, 0.5, 0.8, 0.3][i], lean: -0.2,
  })),
  pray: [
    { hands: [[-4, -2, 2.6]], mid: 0.6 },
    { hands: [[-4, -1.6, 2.8]], mid: 0.6, nod: 1, lean: 0.8 },
    { hands: [[-4, -1.4, 3]], mid: 0.6, nod: 2, lean: 2.2 },
    { hands: [[-4, -1.8, 2.8]], mid: 0.6, nod: 1, lean: 0.9 },
  ],
  cense: [0, 1, 2, 3].map((i): Key => ({ one: [-1.4, -1.5 + [0, 0.6, 1.2, 0.6][i], 3 + [0, 1, 2, 1][i]], off: [-4.4, -3, 2.4], nod: 1 })),
  call: [
    { one: [-3.6, 2, 2.4], off: [-0.5, -6, 2], face: "talk" },
    { one: [-3.8, 3, 2.8], off: [-0.5, -6, 2], lean: -0.6, shoulders: 1, face: "o" },
    { one: [-3.8, 3.2, 2.8], off: [-0.5, -6, 2], lean: -0.9, shoulders: 1, nod: -1, face: "o" },
    { one: [-3.6, 2.2, 2.4], off: [-0.5, -6, 2], lean: -0.2, face: "talk" },
  ],
};

// Greetings and the give and take between two people. One-handed gestures
// use the far hand, so a held spear or ledger stays where it is.
const social: Partial<Record<CharacterPose, readonly Key[]>> = {
  bow: [{ nod: 1, lean: 0.6 }, { nod: 2, lean: 2.2 }, { nod: 2, lean: 3.2, rise: -1 }, { nod: 1, lean: 1 }],
  "fist-salute": [
    { hands: [[-3, -4, 2.6]], mid: 1 },
    { hands: [[-4, -1, 3.6]], mid: 0.8, nod: 1, lean: 0.6 },
    { hands: [[-4, -0.6, 3.9]], mid: 0.8, nod: 2, lean: 1.6 },
    { hands: [[-4, -1, 3.4]], mid: 0.8, nod: 1, lean: 0.5 },
  ],
  palms: [
    { hands: [[-3, -3, 2]], mid: 1 },
    { hands: [[-4, 0.5, 2.4]], mid: 0.5, nod: 1 },
    { hands: [[-4, 1, 2.4]], mid: 0.5, nod: 2, lean: 1.3 },
    { hands: [[-4, 0.5, 2.2]], mid: 0.5, nod: 1, lean: 0.4 },
  ],
  salaam: [
    { one: [-2, -5, 1.5] },
    { one: [-4.2, -1.4, 2.4], nod: 1 },
    { one: [-4.2, -1.2, 2.4], nod: 2, lean: 1.3 },
    { one: [-4.2, -1.4, 2.4], nod: 1, lean: 0.4 },
  ],
  doff: [
    { one: [-1, 1, 2] },
    { one: [-0.8, 7, 1.8], nod: 1 },
    { one: [0.6, 6, 3.4], nod: 1, lean: 0.9 },
    { one: [-0.5, 6.6, 1.8], lean: 0.3 },
  ],
  // The skirt held out at either side, a knee bent behind the other.
  curtsy: [
    { hands: [[0.6, -7.5, 1.2]] },
    { hands: [[1, -7, 1.6]], rise: -1, knee: 2, nod: 1, feet: [[0, 0, 0], [0, 0.4, -1.2]] },
    { hands: [[1.2, -7, 1.8]], rise: -2, knee: 3, nod: 2, lean: 0.4, feet: [[0, 0, 0.4], [0, 0.6, -1.8]] },
    { hands: [[0.8, -7.2, 1.4]], rise: -1, knee: 1, nod: 1 },
  ],
  clap: [
    { hands: [[-1, -2.5, 3.4]] },
    { hands: [[-4, -2.5, 3.4]], mid: 0.4, nod: 1 },
    { hands: [[-1, -2.5, 3.4]], nod: 1, lean: 0.5 },
    { hands: [[-4, -2.5, 3.4]], mid: 0.4, nod: 1, lean: 0.7 },
  ],
  transcend: [
    { hands: [[1.8, 3, 1]], nod: -1 },
    { hands: [[3.2, 6.5, 0.8]], nod: -1, rise: 1 },
    { hands: [[3.8, 8.5, 0.6]], nod: -1, rise: 2, shoulders: 1 },
    { hands: [[3.6, 7.8, 0.6]], nod: -1, rise: 1 },
  ],
  "raise-hand": [{ one: [0, 0, 1.5] }, { one: [0.6, 5, 1.6] }, { one: [0.6, 5.4, 1.8], nod: 1 }, { one: [0.6, 5, 1.6] }],
  "halt-hand": [
    { one: [-1, -1, 3] },
    { one: [-1.2, 3.4, 5], lean: -0.3 },
    { one: [-1.2, 3.8, 5.2], lean: -0.4, nod: -1 },
    { one: [-1.2, 3.4, 5], lean: -0.3 },
  ],
  listen: [
    { hands: [[-4, -6, 2]], mid: 0.6 },
    { hands: [[-4, -6, 2]], mid: 0.6, nod: 1, lean: 0.6 },
    { hands: [[-4, -6, 2]], mid: 0.6 },
    { hands: [[-4, -6, 2]], mid: 0.6, tilt: 0.6, feet: [[0, 0, 0], [0, 0.6, 0.6]], knee: 1 },
  ],
  "fold-arms": [
    { hands: [[-5.6, -4, 2.4]] },
    { hands: [[-5.6, -4, 2.4]], tilt: 0.6, feet: [[0, 0, 0], [0, 0.6, 0.6]], knee: 1 },
    { hands: [[-5.6, -4, 2.4]], tilt: 0.6, nod: -1, feet: [[0, 0, 0], [0, 0.6, 0.6]], knee: 1 },
    { hands: [[-5.6, -4, 2.4]] },
  ],
  gesture: [
    { hands: [[0.6, -5, 3.6]] },
    { one: [0, -3, 4.2], off: [0.6, -5, 3.4], face: "talk" },
    { hands: [[1.2, -4, 3.6]], nod: 1, shoulders: 1 },
    { one: [0.4, -4.6, 3.8], off: [0, -3.4, 4], face: "talk" },
  ],
  "shake-head": [-1, 1, -1, 0].map((look): Key => ({ look, off: [0.8, -4, 3.6] })),
};
/** Poses whose tool the painter draws itself, so a held icon is put away. */
const tooled = new Set<CharacterPose>(["work-stir", "work-pound", "work-hammer", "work-saw", "work-sweep", "work-write", "work-pour", "work-crank", "work-scrape", "work-chisel", "work-throw", "play-strum", "play-drum", "play-flute", "pray", "cense"]);

const actions: Partial<Record<CharacterPose, readonly Key[]>> = {
  ...trades,
  ...social,
  ...Object.fromEntries((["chop", "axe-chop", "pick-strike", "swing", "carve"] as const).map((p) => [p, chop])),
  ...Object.fromEntries((["dig", "shovel-dig", "till"] as const).map((p) => [p, dig])),
  ...Object.fromEntries((["sickle-cut", "reap", "slash"] as const).map((p) => [p, sickle])),
  ...Object.fromEntries((["thrust", "spear-thrust", "pitchfork-jab", "knife-thrust"] as const).map((p) => [p, thrust])),
  "rake-pull": rake,
  "scythe-sweep": scythe,
  "stick-swing": stick,
  "spear-throw": [
    { one: [0.5, 3, -2.6], tool: [0, 0.3, 1], lean: -0.8 },
    { one: [0, 4, -1], tool: [0, 0.4, 1], lean: -0.3 },
    { one: [0, 1, 4.2], lean: 1.8, feet: [[0, 0, 2.4], [0, 0, -1.4]], smear: "hands" },
    { one: [-1, -3, 3], lean: 0.8 },
  ],
  // Bow in the far hand, string hand to the cheek, then the snap back past the ear.
  draw: [
    { off: [-2.2, -2, 4], one: [-3, -2.5, 3.4], feet: [[0, 0, 1.4], [0, 0, -1.4]] },
    { off: [-2.4, 0, 5.6], one: [-3.2, 0.6, 2.4], lean: -0.2, feet: [[0, 0, 1.6], [0, 0, -1.6]] },
    { off: [-2.4, 0.6, 6.2], one: [-3.6, 2.4, 0.2], lean: -0.5, face: "squint", feet: [[0, 0, 1.6], [0, 0, -1.6]] },
    { off: [-2.4, 1.4, 5.8], one: [-2.2, 3.2, -2.6], lean: -1, smear: "hands", feet: [[0, 0, 1.6], [0, 0, -1.6]] },
  ],
  cast: [
    { grip: [-1.5, 4, -1.6], tool: [0, 0.8, -0.6], lean: -0.5 },
    { grip: [-1.5, 5, 0.4], tool: [0, 1, 0.2] },
    { grip: [-1.5, 0, 3], tool: [0, 0.3, 1], lean: 1, smear: "tool" },
    { grip: [-1.5, -1, 2.6], tool: [0, 0.2, 1], lean: 0.4 },
  ],
  // The pauses between other things: weight shifted, clothes tugged straight,
  // a hat set right, a hand to the chin, a look at what is held.
  sway: [{}, { tilt: 1, feet: [[0, 0, 0], [0, 0.6, 0.6]], knee: 1 }, { tilt: 1.2, feet: [[0, 0, 0], [0, 0.6, 0.6]], knee: 1 }, { tilt: 0.4 }],
  straighten: [
    { hands: [[-2, -6, 1.5]] },
    { hands: [[-2.4, -7, 1.8]], shoulders: 1 },
    { hands: [[-2.4, -6.5, 1.6]], nod: 1 },
    {},
  ],
  "adjust-hat": [
    { one: [0, 3, 1.5] },
    { one: [-0.5, 7, 1.6], nod: 1 },
    { one: [-0.5, 7, 2], nod: 1 },
    { one: [0.3, 2, 1] },
  ],
  "touch-face": [
    { one: [-1, 0, 2] },
    { one: [-2.6, 3, 2.6], nod: 1 },
    { one: [-2.6, 3.4, 2.6], nod: 1, tilt: 0.5 },
    { one: [-1, -2, 1.5] },
  ],
  "inspect-held": [
    { one: [-1.5, -2, 3] },
    { one: [-2, -1, 3.6], nod: 2 },
    { one: [-2, -0.5, 3.6], nod: 2 },
    { one: [-1, -3, 2.6], nod: 1 },
  ],
  shrug: [{}, { hands: [[1.6, -2, 1.8]], shoulders: 1, nod: -1 }, { hands: [[2, -1.5, 2]], shoulders: 1, nod: -1 }, { shoulders: 0 }],
  nod: [{}, { nod: 1 }, { nod: 2 }, { nod: 1 }],
  breathe: [{}, { shoulders: 1 }, { shoulders: 1 }, {}],
  jump: [
    { rise: -5, lean: 2.2, knee: 5, hands: [[0.3, -5, -3.2]], lift: 0 },
    { rise: 1, lean: 0.6, feet: [[0, 1.5, -1.2]], hands: [[3, 2.5, -1.2]], lift: -1, smear: "feet" },
    { rise: 1, knee: 4, feet: [[0.4, 4.5, 1]], hands: [[2.6, 1.5, 0.5]], lift: 2 },
    { feet: [[0.3, 1, 0.6]], knee: 1, hands: [[1.6, 2, 1]], lift: 1 },
  ],
  land: [
    { rise: -6, lean: 2.6, knee: 6, hands: [[1.8, -5.5, 3]], lift: -2 },
    { rise: -4, lean: 1.6, knee: 4, hands: [[1.2, -6, 2.4]], lift: -1 },
    { rise: -1, lean: 0.4, knee: 1 },
    { rise: 0 },
  ],
  stumble: [
    { rise: -1, lean: 3, feet: [[0, 0, 3.8], [0, 1.5, -2.6]], knee: 2, hands: [[2.4, 1, 2.6], [2.8, -1, -1.8]], face: "o" },
    { rise: -2, lean: 3.6, feet: [[0, 0, 1.4], [0, 2.5, 2.6]], knee: 3, hands: [[2.8, 2, 1.8], [2.4, 0, 2.6]], face: "o" },
    { rise: -1, lean: 1.2, feet: [[0, 0, 0.6], [0, 0, -0.6]], hands: [[1.2, -4, 1.6]] },
    { lean: 0.3 },
  ],
  startle: [
    { lean: -0.5, hands: [[0.8, -3, 1.5]], face: "o" },
    { rise: 2, lean: -2.2, feet: [[0.3, 1, -0.8]], hands: [[1.4, 3.5, 0.8]], face: "o", lift: 2 },
    { lean: -1, hands: [[1.1, -1, 1.5]], face: "o" },
    { lean: -0.3, hands: [[0.6, -4.5, 0.8]] },
  ],
  hurt: [
    { lean: -1.5, nod: -1, hands: [[0.4, -3, 1.6]], face: "squint" },
    { rise: -1, lean: -2.6, knee: 1.5, nod: -1, hands: [[0.2, -3.5, 2.2]], face: "grit" },
    { lean: -1, hands: [[0.5, -4.5, 1.2]], face: "squint" },
    { lean: -0.3 },
  ],
  wince: [
    { rise: -1, lean: 2, knee: 2, hands: [[0.4, -3.2, 2.4]], face: "grit" },
    { rise: -4, lean: 2.6, knee: 5, nod: 1, hands: [[0.2, -4, 2.6]], face: "squint" },
    { rise: -5, lean: 2.2, knee: 6, nod: 2, hands: [[0.2, -4.2, 2.4]], face: "squint" },
    { rise: -5, lean: 2.5, knee: 6, nod: 2, shoulders: 1, hands: [[0.2, -3.8, 2.4]], face: "squint" },
  ],
  skid: [
    { rise: -1, lean: -1.6, knee: 2, feet: [[0, 0, 3], [0, 0, -1.2]], hands: [[1.6, -2, -2.2]] },
    { rise: -2, lean: -2.4, knee: 2.5, feet: [[0, 0, 3.6], [0, 0, -1]], hands: [[2, -1, -2.6]] },
    { rise: -1, lean: -1.2, knee: 2, feet: [[0, 0, 2.6], [0, 0, -0.8]], hands: [[1.4, -2.5, -1.6]] },
    { lean: -0.4, feet: [[0, 0, 1], [0, 0, -0.4]] },
  ],
  climb: [
    { lean: 0.6, hands: [[0.2, 7, 1.4], [0.8, 3, 1.4]], feet: [[0, 4, 1], [0, 0, 0]], knee: 3 },
    { rise: 1, lean: 0.6, hands: [[0.4, 5, 1.4], [0.6, 5, 1.4]], feet: [[0, 2.5, 0.8], [0, 1, 0.4]], knee: 2 },
    { lean: 0.6, hands: [[0.8, 3, 1.4], [0.2, 7, 1.4]], feet: [[0, 0, 0], [0, 4, 1]], knee: 3 },
    { rise: 1, lean: 0.6, hands: [[0.6, 5, 1.4], [0.4, 5, 1.4]], feet: [[0, 1, 0.4], [0, 2.5, 0.8]], knee: 2 },
  ],
  hang: [
    { hands: [[0.2, 7.5, 1.2]], feet: [[0.2, 1, 0.4]], lift: -1 },
    { hands: [[0.2, 7.5, 1.2]], feet: [[0.2, 1, 1.4]], knee: 1.5 },
    { rise: 2, hands: [[0.8, 4.5, 1.6]], feet: [[0, 4, 1.2]], knee: 3 },
    { rise: 3, lean: 2, hands: [[1, 2, 2.5]], feet: [[0, 6, 2], [0, 2, 0]], knee: 3 },
  ],
  kick: [
    { lean: 1.5, feet: [[0, 1.5, 2], [0, 0, -1.5]], hands: [[1, -3, -1.5], [1, -3, 1.5]] },
    { rise: 1, lean: -0.5, feet: [[0, 6, 3], [0, 0, -0.5]], knee: 3, hands: [[1.4, -2, -2]] },
    { rise: 2, lean: -1, feet: [[0, 3, -2], [0, 2, -1]], hands: [[1.6, 5, 0.5]], lift: 1 },
    { rise: 0, feet: [[0, 1, 0.5]], hands: [[1, 4, 2]] },
  ],
  fall: [
    { rise: 1, lean: 0.8, hands: [[3.4, 3, 8], [3.8, 1, -8]], feet: [[0.4, 2, -1.6], [0.4, 1, 1.4]], face: "o", lift: 1 },
    { rise: 1, lean: 1, hands: [[3.8, 4, 7.4], [4.2, 2.5, -7.4]], feet: [[0.5, 1, 1.2], [0.5, 2.5, -1.4]], knee: 1.5, face: "o", lift: 2 },
    { rise: 1, lean: 0.8, hands: [[3.8, 1, -8], [3.4, 3, 8]], feet: [[0.4, 1, 1.4], [0.4, 2, -1.6]], face: "o", lift: 1 },
    { rise: 1, lean: 1, hands: [[4.2, 2.5, -7.4], [3.8, 4, 7.4]], feet: [[0.5, 2.5, -1.4], [0.5, 1, 1.2]], knee: 1.5, face: "o", lift: 2 },
  ],
  flail: [
    { rise: 1, lean: 1.8, hands: [[3.6, 4, 8], [4.4, -3, -7.4]], feet: [[0.4, 4, 3], [0.4, 1, -3]], knee: 3, face: "o", lift: 2, smear: "hands" },
    { rise: 1, lean: -1, hands: [[4.4, -1, -8.4], [3.6, 3, 8]], feet: [[0.4, 1.5, -2.4], [0.4, 5, 2.2]], knee: 3, face: "o", lift: 2 },
    { rise: 1, lean: 2.2, hands: [[4.4, -3, -7.4], [3.6, 4, 8]], feet: [[0.4, 1, -3], [0.4, 4, 3]], knee: 3, face: "grit", lift: 2, smear: "feet" },
    { rise: 1, lean: -0.6, hands: [[3.6, 3, 8], [4.4, -1, -8.4]], feet: [[0.4, 5, 2.2], [0.4, 1.5, -2.4]], knee: 3, face: "o", lift: 2 },
  ],
  crouch: [
    { rise: -8, lean: 3, knee: 8, nod: 2, hands: [[1.6, -8, 3], [2.4, -3, -1.5]], face: "grit" },
    { rise: -9, lean: 3.2, knee: 9, nod: 2, hands: [[1.4, -8.5, 3.2], [2.6, -2, -2]], face: "grit" },
    { rise: -6, lean: 2.2, knee: 6, nod: 1, hands: [[1, -6, 2.4]] },
    { rise: -2, lean: 0.8, knee: 2 },
  ],
  // The last three frames are drawn standing and laid flat: up is along the ground, forward is into it.
  sprawl: [
    { rise: -2, lean: 4, feet: [[0, 0, -2], [0, 2, -3.4]], hands: [[2, 3, 3.4]], face: "o" },
    { hands: [[1.6, 7, 2.6], [2.2, 5, 3.2]], feet: [[0.8, 2, 0.6], [0.6, 0, -2.4]], knee: 2, face: "o" },
    { hands: [[2, 7, 2.2], [2.6, 3, 2.8]], feet: [[0.8, 0, 0.6], [0.6, 0, -0.8]], face: "squint" },
    { hands: [[2, 7, 2.2], [2.6, 3, 2.8]], feet: [[0.8, 0, 0.6], [0.6, 0, -0.8]], nod: 2, face: "squint" },
  ],
  // On the back, forward is up: the legs kick in the air as the body lands.
  supine: [
    { rise: -1, lean: -3.4, hands: [[3, 4, -2]], feet: [[0, 2, 2.6], [0, 0, 0.6]], face: "o" },
    { hands: [[3.4, 3, -0.6]], feet: [[0.6, 0, 3.4], [0.4, 0, 1.6]], knee: 3, face: "o" },
    { hands: [[3.2, 1, 0]], feet: [[0.8, 0, 0.8], [0.6, 0, 0]], face: "squint" },
    { hands: [[3.2, 1, 0]], feet: [[0.8, 0, 0.8], [0.6, 0, 0]], nod: -1, face: "squint" },
  ],
  getup: [
    { hands: [[1.8, -1, 1.6]], feet: [[0.8, 0, 0.6], [0.6, 0, -0.8]], face: "grit" },
    { rise: -9, lean: 3.4, knee: 9, nod: 2, hands: [[1, -9, 3.4]], face: "grit" },
    { rise: -6, lean: 2.4, knee: 6, hands: [[0.6, -5, 2.6], [1.6, -4, 0]] },
    { rise: -2, lean: 1, knee: 2 },
  ],
  "getup-back": [
    { hands: [[2.6, -2, -1]], feet: [[0.6, 0, 3]], knee: 4, face: "grit" },
    { rise: -9, lean: -1, knee: 9, hands: [[2.4, -8, -2.4]], face: "grit" },
    { rise: -6, lean: 2, knee: 6, hands: [[1, -6, 2.4]] },
    { rise: -2, lean: 0.8, knee: 2 },
  ],
  teeter: [
    { rise: 1, lean: 2.6, hands: [[3.4, 1, -8], [3.2, -1, -7]], face: "o" },
    { rise: 1, lean: 3.2, hands: [[3.6, 3, -7.6], [3.4, 2, -8]], face: "o", smear: "hands" },
    { lean: 1.6, hands: [[3.6, -1, -8.4], [3.2, 3, -7]], face: "o" },
    { lean: -0.8, knee: 1, hands: [[2.4, -6, -3]] },
  ],
  pivot: [
    { rise: -2, lean: -2.6, knee: 3, feet: [[0, 0, 3.4], [0, 0, -0.6]], hands: [[2.4, -1, -2.6], [2.2, 1, 2]], smear: "feet" },
    { rise: -3, lean: -1, knee: 4, feet: [[0.6, 0, 2], [0.6, 0, -1]], hands: [[2.8, 0, 0]] },
    { rise: -3, lean: 1.6, knee: 4, feet: [[0.4, 0, -1.6], [0.4, 1, 1.2]], hands: [[2, -2, 1.6], [2, -1, -2]] },
    { rise: -1, lean: 2.4, knee: 2, feet: [[0, 0, -2.4], [0, 2, 1.6]], hands: [[1.6, -3, 2.6], [1.8, -2, -2.4]] },
  ],
  // Tucked: `LIE` turns the middle frames over, so the ball goes head down, right over, and comes up.
  roll: [
    { rise: -4, lean: 2.2, knee: 4, nod: 2, hands: [[0.4, -5, 2.6]] },
    { rise: -5, lean: 2.6, knee: 5, nod: 2, hands: [[0.2, -5.5, 2.8]] },
    { rise: -5, lean: 2.6, knee: 5, nod: 2, hands: [[0.2, -5.5, 2.8]] },
    { rise: -4, lean: 2, knee: 4, nod: 1, hands: [[1, -5, 2]] },
  ],
  surface: [
    { rise: -6, hands: [[3, 5, 2]], face: "o", knee: 2 },
    { rise: 2, hands: [[4.4, 4, 2]], face: "o", nod: -1 },
    { rise: 0, hands: [[5, 0, 2]], face: "o" },
    { rise: -1, hands: [[5, -2, 2]], face: "grit" },
  ],
  laugh: [
    { rise: -1, lean: -1.4, nod: -2, knee: 1, hands: [[-3.4, -5, 2.4], [1.6, -6, 0.4]], face: "glee" },
    { rise: 2, lean: -2.2, nod: -3, shoulders: 1, hands: [[-3.4, -4.4, 2.4], [2.6, -4.6, 0.4]], face: "glee" },
    { rise: -1, lean: -1.4, nod: -2, knee: 1, hands: [[-3.4, -5, 2.4], [1.6, -6, 0.4]], face: "glee" },
    { rise: 2, lean: -2.2, nod: -3, shoulders: 1, hands: [[-3.4, -4.4, 2.4], [2.6, -4.6, 0.4]], face: "glee" },
  ],
  cry: [
    { lean: 1, nod: 2, hands: [[-2.4, 5.4, 2.6]], face: "wail" },
    { rise: -2, lean: 1.6, nod: 3, shoulders: 1, knee: 1.4, hands: [[-2.6, 5, 2.6]], face: "wail" },
    { lean: 1.2, nod: 2, hands: [[-2.4, 5.4, 2.6]], face: "wail" },
    { rise: -2, lean: 1.6, nod: 3, shoulders: 1, knee: 1.4, hands: [[-2.6, 5, 2.6]], face: "wail" },
  ],
  rage: [
    { rise: 2, lean: 1.2, hands: [[2.4, -6, -0.6]], feet: [[0.4, 3.4, 0.4], [0.3, 0, 0]], shoulders: 1, face: "glare" },
    { rise: -2, lean: 1.6, knee: 2.2, hands: [[3, -7, -0.6]], face: "glare" },
    { rise: 2, lean: 1.2, hands: [[2.4, -6, -0.6]], feet: [[0.3, 0, 0], [0.4, 3.4, 0.4]], shoulders: 1, face: "glare" },
    { rise: -2, lean: 1.6, knee: 2.2, hands: [[3, -7, -0.6]], face: "glare" },
  ],
  shock: [
    { rise: -1, lean: -1, knee: 2, hands: [[1, -3, 1]], face: "agape" },
    { rise: 4, lean: -1.6, nod: -1, hands: [[5.6, 2.6, 0]], feet: [[2.2, 2.4, 0]], lift: 3, face: "agape" },
    { rise: 3, lean: -1.6, nod: -1, hands: [[5.6, 3.2, 0]], feet: [[2.4, 2, 0]], lift: 2, face: "agape" },
    { rise: -1, lean: -0.6, knee: 2, hands: [[3.4, -2, 1]], face: "agape" },
  ],
  tremble: [
    { rise: -2, lean: -1, knee: 2.4, tilt: 0.6, shoulders: 1, hands: [[-3, 2.4, 2.4]], face: "agape" },
    { rise: -2, lean: -1, knee: 3, tilt: -0.6, shoulders: 1, hands: [[-2.8, 2.8, 2.4]], face: "agape" },
    { rise: -2, lean: -1.2, knee: 2.4, tilt: 0.6, shoulders: 1, hands: [[-3, 2.4, 2.4]], face: "agape" },
    { rise: -2, lean: -1, knee: 3, tilt: -0.6, shoulders: 1, hands: [[-2.8, 2.8, 2.4]], face: "agape" },
  ],
  cheer: [
    { rise: -1, knee: 2, hands: [[2, -4, 1]], face: "glee" },
    { rise: 3, nod: -1, hands: [[4, 9, 0.6]], feet: [[0.6, 1.6, 0]], lift: 2, face: "glee" },
    { rise: 2, nod: -1, hands: [[4.6, 8, 0.6]], feet: [[0.8, 1, 0]], lift: 1, face: "glee" },
    { hands: [[4, 7, 0.6]], face: "glee" },
  ],
  sag: [
    { lean: 0.8, nod: 2, hands: [[-0.4, -8.4, 0.6]], face: "glum" },
    { rise: -2, lean: 1.6, nod: 3, knee: 1.4, hands: [[-0.8, -9, 1]], face: "glum" },
    { rise: -3, lean: 2.2, nod: 4, knee: 2, hands: [[-0.8, -9.4, 1.4]], face: "glum" },
    { rise: -3, lean: 2.2, nod: 4, knee: 2, hands: [[-0.8, -9.4, 1.4]], face: "glum" },
  ],
  abashed: [
    { one: [1.4, 5.6, 0.2], nod: 1, face: "blush" },
    { one: [2, 6.2, 0.2], nod: 1, tilt: 0.6, feet: [[0, 0, 0], [0.4, 0.6, 0.8]], face: "blush" },
    { one: [1.2, 5.8, 0.2], nod: 1, tilt: 0.6, feet: [[0, 0, 0], [0.4, 0.6, 0.8]], face: "blush" },
    { one: [2, 6.2, 0.2], nod: 1, face: "blush" },
  ],
  shiver: [
    { hands: [[-5.4, -3, 2.4]], shoulders: 1, nod: 1, lean: 0.5, knee: 1, tilt: 0.5 },
    { hands: [[-5.4, -2.8, 2.4]], shoulders: 2, nod: 1, lean: 0.6, knee: 1.5, tilt: -0.5, feet: [[0, 1.4, 0], [0, 0, 0]] },
    { hands: [[-5.4, -3, 2.4]], shoulders: 1, nod: 1, lean: 0.5, knee: 1, tilt: 0.5 },
    { hands: [[-5.4, -2.8, 2.4]], shoulders: 2, nod: 1, lean: 0.6, knee: 1.5, tilt: -0.5, feet: [[0, 0, 0], [0, 1.4, 0]] },
  ],
  cower: [
    { one: [-1, 5, 2], shoulders: 1, nod: 1 },
    { one: [-1.4, 8, 1.6], off: [-3, -3, 2.4], shoulders: 2, nod: 2, lean: 0.8, knee: 1 },
    { one: [-1.6, 8.2, 1.6], off: [-3, -3, 2.4], shoulders: 2, nod: 2, lean: 1, knee: 1.5 },
    { one: [-1.4, 8, 1.6], off: [-3, -3, 2.4], shoulders: 2, nod: 2, lean: 0.8, knee: 1 },
  ],
  "wipe-brow": [
    { one: [-0.6, 4, 2.2] },
    { one: [-1.2, 6, 2.4], nod: -1 },
    { one: [-3.6, 6, 2.4], nod: -1, shoulders: 1, face: "squint" },
    { one: [-1, -1, 1.6], face: "squint" },
  ],
  fan: [
    { one: [-1.4, 3.4, 3.2], nod: -1 },
    { one: [-2.6, 4.6, 3.4], nod: -1 },
    { one: [-1.4, 3.4, 3.2], nod: -1 },
    { one: [-2.6, 4.6, 3.4], nod: -1, face: "squint" },
  ],
  nurse: [
    { one: [-1.6, -5.5, 2.2], lean: 0.4 },
    { one: [-2, -5, 2.4], lean: 0.8, nod: 1, face: "grit", knee: 1 },
    { one: [-2, -5, 2.4], lean: 0.8, nod: 1, face: "squint", knee: 1 },
    { one: [-1.6, -5.5, 2.2], lean: 0.4 },
  ],
};

type Dims = {
  child: boolean;
  female: boolean;
  leg: number;
  /** The leg garments are cut to; the extra length shows below the hem. */
  cut: number;
  torso: number;
  hip: number;
  shoulder: number;
  shoulderW: number;
  waistW: number;
  hipW: number;
  chestD: number;
  bellyD: number;
  upper: number;
  fore: number;
  wide: number;
};

function dims(a: CharacterAppearance): Dims {
  const child = a.height === -2;
  const toddler = child && a.growth === "toddler", teen = !child && a.growth === "teen";
  const female = a.physique?.sex === "female" && !child;
  // Short, medium, tall and tallest; a toddler and a child each have one size.
  const step = Math.max(0, a.height + 1);
  const leg = (toddler ? 4 : child ? 5 : (female ? [6, 7, 8, 9] : [7, 8, 9, 9])[step]) + (child ? 1 : 3);
  const torso = toddler ? 5 : child ? 7 : (female ? [8, 9, 10, 11] : [9, 10, 11, 12])[step];
  const build = child ? 0 : [-0.5, 0, 0.5, 1, 1.5][a.build + 2] - (teen ? 0.5 : 0);
  const shape = a.bodyShape ?? "straight";
  const shoulderW = (toddler ? 4.5 : child ? 5 : female ? 6 : 7) + build + (shape === "tapered" ? 0.5 : 0);
  const hip = 2 + leg;
  return {
    child,
    female,
    leg,
    cut: leg - (child ? 1 : 3),
    torso,
    hip,
    shoulder: hip + torso,
    shoulderW,
    waistW: (child ? 4.5 : female ? 5.25 : 6.25) + build + (shape === "rounded" ? 1 : shape === "tapered" ? -0.5 : 0) - (child ? 0 : 0.75),
    hipW: (child ? 4.5 : female ? 6 : 5.75) + build,
    chestD: 3.5 + build / 2,
    bellyD: 3 + build / 2 + (shape === "rounded" ? 1 : 0),
    upper: toddler ? 2 : child ? 2.6 : 4,
    fore: toddler ? 2 : child ? 2.6 : 4,
    // Columns style C adds to each side of its drawn garments, or takes away.
    wide: child || teen && a.build < 1 ? -1 : a.build >= 2 ? 2 : a.build === 1 ? 1 : a.build === -2 ? -1 : 0,
  };
}

// ------------------------------------------------------------------ the pose

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sub = (a: J, b: J): J => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: J) => Math.hypot(a[0], a[1], a[2]);

/** Two bones from root toward a target, the middle joint bent toward `pole`. */
function ik(root: J, target: J, l1: number, l2: number, pole: J): Limb {
  let d = sub(target, root);
  let dist = len(d);
  if (dist > l1 + l2 - 0.01) {
    const k = (l1 + l2 - 0.01) / dist;
    d = [d[0] * k, d[1] * k, d[2] * k];
    dist = l1 + l2 - 0.01;
  }
  const end: J = [root[0] + d[0], root[1] + d[1], root[2] + d[2]];
  const u: J = [d[0] / (dist || 1), d[1] / (dist || 1), d[2] / (dist || 1)];
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * (dist || 1));
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const pd = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2];
  let b: J = [pole[0] - u[0] * pd, pole[1] - u[1] * pd, pole[2] - u[2] * pd];
  const bl = len(b) || 1;
  b = [b[0] / bl, b[1] / bl, b[2] / bl];
  return { root, end, mid: [root[0] + u[0] * a + b[0] * h, root[1] + u[1] * a + b[1] * h, root[2] + u[2] * a + b[2] * h] };
}

const swings = new Set<CharacterPose>([
  "swing", "chop", "dig", "reap", "till", "axe-chop", "pick-strike", "stick-swing", "shovel-dig", "rake-pull",
  "sickle-cut", "scythe-sweep", "slash", "carve", "cast", "whirl", "spin", "plunge",
]);
// A crossbow or a gun brought up level to the shoulder, then the kick.
const levelled: readonly Key[] = [
  { one: [-2.6, -2, 3], off: [-2.4, -1.5, 5], tool: [0, 0.6, 1], feet: [[0, 0, 1.2], [0, 0, -1.2]] },
  { one: [-3, 0.6, 2], off: [-2.4, 0.4, 5.2], tool: [0, 0.08, 1], feet: [[0, 0, 1.4], [0, 0, -1.4]] },
  { one: [-3, 0.6, 2], off: [-2.4, 0.4, 5.2], tool: [0, 0.08, 1], face: "squint", feet: [[0, 0, 1.4], [0, 0, -1.4]] },
  { one: [-3, 1.6, 0.8], off: [-2.4, 1.8, 4.4], tool: [0, 0.5, 1], lean: -1, face: "squint", feet: [[0, 0, 1.4], [0, 0, -1.4]] },
];
// A blowgun held at the lips in both hands, the far one out along the tube.
const blowing: readonly Key[] = [
  { one: [-3.4, 1, 2.4], off: [-3, 0.6, 4], tool: [0, 0.4, 1] },
  { one: [-3.6, 2.6, 1.6], off: [-3.2, 2.2, 4.4], tool: [0, 0.12, 1] },
  { one: [-3.6, 2.6, 1.6], off: [-3.2, 2.2, 4.4], tool: [0, 0.12, 1], face: "squint" },
  { one: [-3.6, 2.6, 1.6], off: [-3.2, 2.2, 4.4], tool: [0, 0.12, 1], face: "o", lean: 0.4 },
];
const thrusts = new Set<CharacterPose>(["thrust", "spear-thrust", "spear-throw", "knife-thrust", "pitchfork-jab"]);
const crouches = new Set<CharacterPose>(["pickup", "drop", "stoop", "kneel", "work-fish", "work-rinse", "work-tend", "work-throw"]);

function posed(d: Dims, a: CharacterAppearance, pose: CharacterPose, frame: number, sx: 1 | -1, prop?: CarriedArt, condition = 0): Rig {
  const hipX = d.child ? 2 : 2.5 + Math.max(0, d.wide) * 0.4;
  const sh = d.shoulder - 1;
  const shX = d.shoulderW - 0.6;
  let rise = 0,
    lean = 0,
    nod = 0,
    seated = false,
    blink = false,
    sway = 0,
    moving = false,
    face: Face | undefined,
    lift = 0,
    tilt = 0,
    shoulders = 0,
    smear: Key["smear"],
    tool: J | undefined,
    look = 0;
  const feet: { at: J; knee?: number }[] = [
    { at: [hipX, 2, 0] },
    { at: [-hipX, 2, 0] },
  ];
  // Hands hang just clear of the hip.
  const hang = (side: number, fz = 0, dy = 0): J => [side * (d.shoulderW + 0.4), sh - d.upper - d.fore + 0.8 + dy, fz];
  const hands: J[] = [hang(1), hang(-1)];
  // The working hand is the one on the viewer's side when the figure turns.
  const near = sx > 0 ? 1 : 0,
    ns = near ? -1 : 1;
  const tired = condition >= 3;
  // Age shows in the body: lined and weathered faces are 55 and over.
  const elder = !d.child && (a.face?.detail === "lines" || a.face?.detail === "weathered");
  const load = Math.min(2, condition % 3);
  const posture = a.posture ?? "upright";
  const step = (stride: number, lift: number, swing: number, run: boolean) => {
    const p = (frame / 8) * Math.PI * 2;
    for (const [i, side] of [[0, 1], [1, -1]] as const) {
      const ph = side > 0 ? p : p + Math.PI;
      const fz = stride * Math.sin(ph);
      const up = Math.max(0, Math.cos(ph)) * lift;
      feet[i] = { at: [side * hipX * 0.9, 2 + up, fz], knee: 0.6 + up * 0.5 };
      const s = -swing * Math.sin(ph);
      hands[i] = run
        ? [side * (d.shoulderW + 0.3), sh - d.upper - 0.5 + Math.max(0, s) * 0.4, s]
        : hang(side, s, Math.abs(s) * 0.35);
      // The forward hand crosses the body and the back one swings wide, so the swing shows head-on.
      if (!run) hands[i][0] -= side * s * 0.35;
    }
    const contact = frame % 4 === 2;
    rise = run ? (frame % 4 === 0 ? 1 : contact ? -1 : 0) : contact ? -1 : 0;
    sway = Math.sin(p) * (run ? 1.4 : 1);
    // The shoulders rock over the leading foot.
    tilt = Math.sin(p) * 0.6;
    moving = true;
    // The run's passing frames leave the ground: both feet up.
    if (run && frame % 4 === 0) for (const f of feet) f.at[1] += 1;
  };

  const key = (pose === "draw" && prop && prop.kind !== "bow" ? (prop.sprite === "icon:blowgun" ? blowing : levelled) : actions[pose])?.[frame & 3];
  if (key) {
    // Two-sided targets: index 0 is the figure's left.
    const hand = (side: number, r: Rel): J => [side * (d.shoulderW + r[0]), sh + r[1], r[2]];
    const foot = (side: number, r: Rel): J => [side * (hipX + r[0]), 2 + r[1], r[2]];
    if (key.hands) [1, -1].forEach((side, i) => (hands[i] = hand(side, key.hands![i] ?? key.hands![0])));
    [1, -1].forEach((side, i) => {
      const r = key.feet?.[i] ?? key.feet?.[0];
      feet[i] = { at: r ? foot(side, r) : feet[i].at, knee: key.knee ?? 0.6 };
    });
    rise = key.rise ?? 0;
    lean = key.lean ?? 0;
    nod = key.nod ?? 0;
    face = key.face;
    lift = key.lift ?? 0;
    tilt = key.tilt ?? 0;
    shoulders = key.shoulders ?? 0;
    smear = key.smear;
    look = key.look ?? 0;
    if (key.one && prop && pose in social && !key.off) hands[1 - near] = hand(-ns, key.one);
    else if (key.one) hands[near] = hand(ns, key.one);
    if (key.off) hands[1 - near] = hand(-ns, key.off);
    if (key.mid !== undefined) for (const h of hands) h[0] = Math.sign(h[0]) * Math.min(Math.abs(h[0]), key.mid);
    if (key.tool) tool = [ns * key.tool[0], key.tool[1], key.tool[2]];
    if (key.grip) {
      hands[near] = hand(ns, key.grip);
      // The other hand lower on the haft, along the tool.
      const ax = tool ?? [0, -1, 0];
      const n = Math.hypot(ax[0], ax[1], ax[2]) || 1;
      hands[1 - near] = [hands[near][0] - (ax[0] / n) * 2, hands[near][1] - (ax[1] / n) * 2, hands[near][2] - (ax[2] / n) * 2];
    }
  } else if (pose === "walk" || pose === "setoff" || pose === "halt" || pose === "wade" || pose === "carry") {
    const f = pose === "walk" || pose === "carry" ? frame : pose === "setoff" ? [1, 2, 3, 3][frame & 3] : [2, 1, 0, 0][frame & 3];
    frame = f;
    const kind = prop?.sprite.slice(5);
    const yoked = shouldered(kind), armed = !!kind && /^(spear|halberd|glaive|musket|rifle|crossbow|macuahuitl)$/.test(kind);
    const devout = kind === "beads" || kind === "alms-bowl" || kind === "censer";
    const slow = (1 - load * 0.15 - (tired ? 0.15 : 0)) * (yoked ? 0.72 : devout ? 0.75 : 1);
    const old = elder ? 0.75 : 1;
    step((pose === "wade" ? 2 : 5) * slow * old, 2.4 * old * (yoked ? 0.6 : 1), 4.4 * slow * old * old * (armed ? 1.25 : 1), false);
    if (tired || elder) nod = 1;
    if (elder) lean = 0.5;
    // A yoke rides on bent knees and drops hard on each footfall; the pole springs it back.
    if (yoked) {
      for (const f of feet) f.knee = (f.knee ?? 0.6) + 1.4;
      rise = frame % 4 === 2 ? -2 : frame % 4 === 3 ? -1 : 0;
      lean = Math.max(lean, 0.6);
    }
    // A march: the head held level and the free arm swung stiff.
    if (armed) {
      nod = 0;
      tilt = 0;
      lean = -0.2;
      rise = frame % 4 === 2 ? -1 : 0;
    }
    if (devout) nod = 1;
    // The cane goes down with the far foot, so it and the near foot alternate.
    if (kind === "walking-cane") hands[near] = [ns * (d.shoulderW + 0.6), hands[near][1], feet[1 - near].at[2] * 0.8 + 1.5];
    // Setting off leans into the push; halting braces back against it.
    if (pose === "setoff") lean = 0.9;
    if (pose === "halt") lean = -0.7;
  } else if (pose === "run") {
    step(6.2, 4, 4.6, true);
    lean = 2.8;
    // Bent arms pump high and the head drives forward.
    for (const h of hands) h[1] += 1.5;
    nod = 1;
  } else if (pose === "swim" || pose === "tread") {
    // Sunk to one shoulder height for every body, so the scene's waterline is a constant.
    const beat = frame & 3, w = d.shoulderW;
    rise = SWIM_SHOULDER - sh + (pose === "swim" ? [0, 0, 1, 1] : [0, 1, 1, 0])[beat];
    const hip = d.hip + rise;
    if (pose === "swim") {
      // Breaststroke: glide, sweep out, pull to the chest, shoot forward. A frog kick behind.
      // Raised by TILT times the reach so the hands break the surface in front, where reach drops them down the screen.
      const reach: J[] = [[1, sh + 0.5 + 7 * TILT, 7], [w + 4, sh + 0.5 + 4 * TILT, 4], [w - 1, sh - 2.5, 1.5], [1.5, sh - 0.5, 4]];
      const kick: J[] = [[hipX * 0.6, hip, -9], [hipX, hip + 1, -8], [hipX + 2.5, hip, -5], [hipX + 4, hip, -8]];
      const [hx, hy, hz] = reach[beat], [fx, fy, fz] = kick[beat];
      hands[0] = [hx, hy, hz];
      hands[1] = [-hx, hy, hz];
      feet[0] = { at: [fx, fy, fz], knee: beat === 2 ? 3 : 0.6 };
      feet[1] = { at: [-fx, fy, fz], knee: beat === 2 ? 3 : 0.6 };
      lean = 1.2;
    } else {
      const out = [w + 2.5, w + 1, w + 2.5, w + 4][beat];
      hands[0] = [out, sh - 3.5, 2.5];
      hands[1] = [-out, sh - 3.5, 2.5];
      feet[0] = { at: [hipX + 1, hip - 6 + (beat & 1), 2 - (beat & 1) * 2], knee: 2 };
      feet[1] = { at: [-hipX - 1, hip - 6 + (~beat & 1), (beat & 1) * 2], knee: 2 };
    }
    blink = pose === "tread" && beat === 3;
    moving = pose === "swim";
  } else if (pose === "idle" || pose === "breathe" || pose === "straighten" || pose === "recover") {
    blink = frame === 3;
    if (pose === "breathe" && (frame === 1 || frame === 2)) rise = 1;
    // Idle: a breath in, then weight settled on one leg (the scene holds each).
    if (pose === "idle" && frame === 1) rise = 1;
    if (elder) (lean = Math.max(lean, 0.5)), (nod = 1);
    // A sword at the hip gets a hand resting on its hilt.
    const blade = a.wearing.sidearm;
    if (!prop && posture === "upright" && (blade === "sword" || blade === "sabre" || blade === "katana")) hands[0] = [d.hipW + 1, d.hip + 3.2, 3];
    if (pose === "idle" && frame === 2) {
      tilt = 0.6;
      feet[1] = { at: [-hipX, 2.6, 0.8], knee: 1.6 };
    }
    if (posture === "hands-together") hands[0] = hands[1] = [0, sh - d.upper - 2, 1.8];
    if (posture === "hand-on-hip") hands[near] = [ns * (d.waistW + 1.2), d.hip + 1.5, 0];
    if (posture === "attentive") { lean += 0.9; hands[near] = [ns * (d.shoulderW - 1), sh - 6, 2.4]; }
    if (posture === "relaxed") { tilt -= 1.2; feet[near].at[2] += 1.6; hands[near] = [ns * (d.shoulderW + 1), sh - 7.3, 0.5]; }
    if (pose === "straighten" && a.wearing.apron && a.wearing.apron !== "none" && !prop) {
      hands[near] = [ns * [3, 1.5, 3, 4][frame & 3], d.hip + [1, 3, 1, 0][frame & 3], [2, 3.8, 4.5, 2][frame & 3]];
      nod = frame === 1 || frame === 2 ? 1 : 0;
    }
    if (posture === "stooped") (lean = 1), (nod = 1);
  } else if (pose === "talk" || pose === "point" || pose === "beckon" || pose === "inspect-held") {
    const up = frame === 1 || frame === 2;
    if (pose === "talk") hands[near] = up ? [ns * (1.5 + d.shoulderW * 0.5), sh - 3, 2.5] : hands[near];
    // A talker moves the mouth on alternate frames and nods on the stress.
    if (pose === "talk") {
      if (frame & 1) face = "talk";
      if (frame === 2) nod = 1;
    }
    else if (pose === "point") hands[near] = [ns * d.shoulderW * 0.6, sh - (up ? 1 : 2.5), up ? 6 : 4];
    else if (pose === "beckon") hands[near] = [ns * d.shoulderW * 0.7, sh - (frame & 1 ? 1 : 2.5), 4];
    else hands[near] = [ns * 1.5, sh - 3, 3];
  } else if (pose === "wave") {
    hands[near] = [ns * (d.shoulderW + (frame & 1 ? 2.2 : 0.8)), sh + 3.5, frame & 1 ? 4.5 : 2];
  } else if (pose === "nod") {
    nod = frame === 1 || frame === 2 ? 1 : 0;
  } else if (pose === "adjust-hat" || pose === "touch-face") {
    hands[near] = pose === "adjust-hat" ? [ns * d.shoulderW * 0.6, sh + 7, 1.5] : [ns * 2.5, sh + 2, 2.5];
  } else if (pose === "shrug") {
    const up = frame === 1 || frame === 2;
    hands[0] = [d.shoulderW + 2, sh - (up ? 2 : 4), 1.5];
    hands[1] = [-(d.shoulderW + 2), sh - (up ? 2 : 4), 1.5];
  } else if (pose === "ride" || pose === "ride-gallop") {
    seated = true;
    const gallop = pose === "ride-gallop";
    const bob = gallop ? [0, 2, 1, -1][frame & 3] : [0, 1, 0, 0][frame & 3];
    rise = -Math.round(d.leg * (gallop ? 0.36 : 0.42)) + bob;
    lean = gallop ? 3.8 + (frame % 2 ? 0.7 : 0) : 1.4 + (frame === 1 ? 0.4 : 0);
    // Astride: knees slightly wide around the mount's barrel, feet down in stirrups.
    const spread = hipX + 1.4;
    feet[0] = { at: [spread, 1 + (gallop ? 1 : 0), gallop ? 2 : 1], knee: gallop ? 4.2 : 3.2 };
    feet[1] = { at: [-spread, 1 + (gallop ? 1 : 0), gallop ? 2 : 1], knee: gallop ? 4.2 : 3.2 };
    // Hands forward holding the reins, pumping subtly at gallop.
    const reach = gallop ? 6.5 + (frame % 2 ? 0.8 : 0) : 5.2;
    const handY = sh - (gallop ? 4.5 : 3.8) + bob * 0.5;
    hands[0] = [2.6, handY, reach];
    hands[1] = [-2.6, handY, reach];
    blink = !gallop && frame === 3;
  } else if (pose === "pull" || pose === "bear") {
    // Between a rickshaw's shafts or a chair's poles: a short quick stride, leaning into the load, a hand on each.
    // Under a palanquin's pole the knees stay bent and one hand steadies it on the shoulder.
    // Frame 8 is standing with the load.
    const yoke = pose === "bear";
    if (frame < 8) step(yoke ? 3.6 : 4.4, yoke ? 1.6 : 2, 0, false);
    lean = yoke ? 0.4 : frame < 8 ? 2 : 0.6;
    tilt = 0;
    if (yoke) {
      for (const f of feet) f.knee = (f.knee ?? 0.6) + 1;
      hands[0] = [2.5, sh - 1, 1.5];
    } else for (const [i, side] of [[0, 1], [1, -1]] as const) hands[i] = [side * 4.4, CYCLE_SEATS.pull.hand, 1.5];
    moving = true;
  } else if (pose in CYCLE_SEATS) {
    // Astride a cycle: the hip at the saddle, the feet going round with the cranks, the hands on the grips.
    const c = CYCLE_SEATS[pose as CyclePose];
    seated = pose !== "cycle-stand";
    lean = { cycle: 1.4, "cycle-tuck": 4, "cycle-high": 0.8, "cycle-ape": -0.4, "cycle-scoot": 1.6, "cycle-stand": 3.2, moto: 1.8 }[pose as Exclude<CyclePose, "pull" | "bear">];
    if (pose === "cycle-scoot") step(4.2, 1.6, 0, false);
    rise = c.hip - d.hip;
    tilt = sway = 0;
    const turn = (frame / 8) * Math.PI * 2;
    if (pose !== "cycle-scoot")
      for (const [i, side] of [[0, 1], [1, -1]] as const) {
        const a = side > 0 ? turn : turn + Math.PI;
        feet[i] = { at: [side * (hipX + 0.8), c.pedalUp + 2 + Math.cos(a) * c.crank, c.ahead + Math.sin(a) * c.crank], knee: 3 };
      }
    for (const [i, side] of [[0, 1], [1, -1]] as const) hands[i] = [side * (pose === "cycle-tuck" ? 2 : 3), c.hand - rise, c.reach - lean * 0.6];
    if (pose === "cycle-stand") rise += frame % 4 === 0 ? 1 : 0;
    moving = true;
  } else if (pose === "drive-cart" || pose === "guide-plough") {
    seated = pose === "drive-cart";
    if (seated) {
      rise = -Math.round(d.leg * 0.45);
      for (const [i, side] of [[0, 1], [1, -1]] as const)
        feet[i] = { at: [side * hipX, 2, 4], knee: 3 };
    } else if (frame) {
      step(3.6, 1.3, 0, false);
      rise = tilt = 0;
    }
    lean = seated ? 1.6 + (frame === 2 ? 0.5 : 0) : 2.6;
    for (const [i, side] of [[0, 1], [1, -1]] as const)
      hands[i] = [side * (seated ? 3 : 4), sh - (seated ? 4 : 6), seated ? 6 : 5];
  } else if (pose === "sit" || pose === "sit-seat") {
    seated = true;
    const drop = pose === "sit" ? d.leg - 1 : Math.round(d.leg * 0.45);
    rise = -drop;
    feet[0] = { at: [hipX, 2, pose === "sit" ? d.leg * 0.9 : 3], knee: 3 };
    feet[1] = { at: [-hipX, 2, pose === "sit" ? d.leg * 0.9 : 3], knee: 3 };
    hands[0] = [d.shoulderW * 0.7, d.hip - drop + 1, 2.5];
    hands[1] = [-d.shoulderW * 0.7, d.hip - drop + 1, 2.5];
    blink = frame === 3;
  } else if (crouches.has(pose)) {
    const depth = [1, 3, 3, 2][frame & 3];
    rise = -depth;
    lean = depth * 0.6;
    feet[0] = { at: [hipX, 2, 0], knee: 1.5 + depth };
    feet[1] = { at: [-hipX, 2, 0], knee: 1.5 + depth };
    hands[0] = [d.shoulderW * 0.5, sh - d.upper - d.fore + 2 - depth, 2 + depth];
    hands[1] = [-d.shoulderW * 0.5, sh - d.upper - d.fore + 2 - depth, 2 + depth];
  } else if (swings.has(pose)) {
    // Wind up behind the head, over, strike low in front, recover.
    const keys: J[] = [[1.5, sh + 5, -1.5], [1, sh + 6, 2], [1, sh - 5, 5], [1.5, sh - 3, 3]];
    const k = keys[frame & 3];
    hands[0] = [k[0] + 0.5, k[1], k[2]];
    hands[1] = [-k[0] + 1.5, k[1] - 1, k[2] - 0.5];
    lean = frame & 3 ? (frame & 3) === 2 ? 1.5 : 0.5 : -0.5;
    feet[0] = { at: [hipX, 2, 1.5] };
    feet[1] = { at: [-hipX, 2, -1.5] };
  } else if (thrusts.has(pose)) {
    const out = [0, 1, 6, 2][frame & 3];
    hands[near] = [ns * d.shoulderW * 0.4, sh - 2, out - 1];
    hands[1 - near] = [ns * (d.shoulderW * 0.2 + 1), sh - 2.5, out - 2.5];
    lean = out > 4 ? 1.2 : 0;
    feet[0] = { at: [hipX, 2, 2] };
    feet[1] = { at: [-hipX, 2, -1.5] };
  } else if (pose.startsWith("work") || pose === "tug" || pose === "lift" || pose === "sway") {
    const beat = frame & 3;
    const dy = pose === "lift" ? [0, 3, 6, 3][beat] : [0, -1.5, 0, 1][beat];
    const fz = pose === "tug" ? [3, 1.5, 3, 4][beat] : 3;
    hands[0] = [d.shoulderW * 0.45, sh - 5 + dy + (beat === 1 ? -1 : 0), fz];
    hands[1] = [-d.shoulderW * 0.45, sh - 5 + dy + (beat === 3 ? -1 : 0), fz];
    lean = pose === "tug" ? -0.6 : 0.8;
    if (pose === "work-pound" || pose === "work-check") nod = 1;
  } else if (pose === "push") {
    const beat = frame & 3, fz = [5, 5.6, 5, 4.4][beat];
    hands[0] = [d.shoulderW * 0.5, sh - 6, fz];
    hands[1] = [-d.shoulderW * 0.5, sh - 6, fz];
    lean = 1 + (beat === 1 ? 0.3 : 0);
    feet[0] = { at: [hipX, 2, 1.5] };
    feet[1] = { at: [-hipX, 2, -1.5] };
  } else {
    blink = frame === 3;
  }
  const trade = pose in trades;
  // Walking or standing behind a pram: the hands stay on its bar.
  if (a.wearing.infant && a.wearing.infantCarry === "pram" && pose !== "push" && !swings.has(pose) && !thrusts.has(pose) && !key?.grip && !trade) {
    hands[0] = [d.shoulderW * 0.5, sh - 6, 5];
    hands[1] = [-d.shoulderW * 0.5, sh - 6, 5];
    lean += 0.5;
  }
  if (prop?.kind === "both" && !swings.has(pose) && !thrusts.has(pose) && !key?.grip && !tool && !trade) {
    hands[0] = [d.shoulderW - 1, sh - 4, 2.5];
    hands[1] = [-(d.shoulderW - 1), sh - 4, 2.5];
  }
  if (prop?.kind === "head") {
    hands[0] = [d.shoulderW + 0.5, sh + 8, 0];
    hands[1] = [-(d.shoulderW + 0.5), sh + 8, 0];
  }
  // A guard's pole stands upright in the hand, at rest and on the march alike.
  // A yoke's chains are steadied with a hand on each.
  if (prop?.sprite === "icon:yoke" && !swings.has(pose) && !thrusts.has(pose) && !key?.grip && !tool && !trade) {
    hands[0] = [d.shoulderW + 1.5, sh + 7, 0];
    hands[1] = [-(d.shoulderW + 1.5), sh + 7, 0];
  } else if (prop && sheltering(prop.sprite) && !swings.has(pose) && !thrusts.has(pose) && !key?.grip && !tool && !trade) {
    // Held up before the chest, the shaft past the face to the canopy.
    hands[near] = [ns * (d.shoulderW - 1.5), sh + 2, 3];
  } else if (prop && shouldered(prop.sprite.slice(5)) && !swings.has(pose) && !thrusts.has(pose) && !key?.grip && !tool && !trade)
    hands[near] = [ns * (d.shoulderW - 0.5), sh - 1, 3];
  else if (prop && upright(prop) && !swings.has(pose) && !thrusts.has(pose) && !key?.grip && !tool && !trade)
    hands[near] = [ns * (d.shoulderW + 0.6), sh - (prop.sprite === "icon:musket" || prop.sprite === "icon:rifle" || prop.sprite === "icon:crossbow" ? 9 : prop.sprite === "icon:macuahuitl" ? 12 : 6), 1.5];
  // An injury worn. The left arm rides in its sling and does nothing; the
  // weight goes on a crutch under the right arm, the bad left foot held
  // clear and swung through with it; a splinted leg will not bend; a hand
  // guards cracked ribs.
  const free = !swings.has(pose) && !thrusts.has(pose) && !key?.grip && !tool && !seated && pose !== "hurt" && pose !== "wince";
  const walking = pose === "walk" || pose === "setoff" || pose === "halt";
  if (a.hurt === "sling" && pose !== "hurt" && pose !== "wince") hands[0] = [0.8, sh - 5, 2.6];
  if (a.hurt === "ribs" && free && (walking || pose === "idle" || pose === "breathe")) {
    hands[0] = [d.shoulderW - 0.4, sh - 6.5, 1.2];
    lean += 0.4;
  }
  const onCrutch = a.hurt === "crutch" && free;
  if (onCrutch) {
    const p = (frame / 8) * Math.PI * 2, z = walking ? 2.2 * Math.sin(p) + 0.6 : 1.4;
    hands[1] = [-(d.shoulderW + 1.4), sh - 8.5, z];
    feet[0] = { at: [hipX * 0.9, 4.5, z * 0.5 - 1], knee: 3 };
    tilt -= 0.6;
    // A hop on the good leg as the crutch takes the weight.
    if (walking) rise = Math.cos(p) > 0.7 ? -1 : Math.cos(p) < -0.7 ? 1 : 0;
  }
  if ((a.hurt === "splint" || a.hurt === "peg") && !seated) feet[0] = { ...feet[0], knee: 0 };
  if (a.hurt === "empty-sleeve" && pose !== "hurt" && pose !== "wince") hands[0] = hang(1);
  const cane = (a.hurt === "stick" || a.hurt === "blind") && free && !prop;
  if (cane) {
    const ahead = walking ? feet[1 - near].at[2] * 0.8 + 1.5 : 1.5;
    hands[near] = a.hurt === "blind" ? [ns * (d.shoulderW - 0.5), sh - 6, 4 + (walking ? Math.sin((frame / 8) * Math.PI * 2) : 0)] : [ns * (d.shoulderW + 0.6), hands[near][1], ahead];
  }
  // In a wheelchair: sat at chair height, feet on the footrest, hands on the
  // rims, pushing them round as it rolls.
  if (a.hurt === "wheelchair" && free) {
    seated = true;
    rise = -Math.round(d.leg * 0.45);
    lean = 0.4;
    tilt = sway = 0;
    feet[0] = { at: [hipX, 3, 4.5], knee: 3 };
    feet[1] = { at: [-hipX, 3, 4.5], knee: 3 };
    const R = rim(d.hip + rise), p = (frame / 8) * Math.PI * 2;
    for (const [i, side] of [[0, 1], [1, -1]] as const)
      hands[i] = [side * (d.hipW + 1.6), 2 * R - 0.5 - rise - (walking ? Math.max(0, -Math.cos(p)) : 0), walking ? 2.2 * Math.sin(p) : 0.5];
  }
  // Withered legs: sat on a low wheeled board, the legs out in front, the
  // hands on wooden blocks rowing it along the ground.
  if (a.hurt === "trolley" && free) {
    seated = true;
    rise = -(d.hip - 4);
    lean = 1.2;
    tilt = sway = 0;
    feet[0] = { at: [hipX, 2.5, d.leg * 0.75], knee: 0.4 };
    feet[1] = { at: [-hipX, 2.5, d.leg * 0.75], knee: 0.4 };
    const p = (frame / 8) * Math.PI * 2;
    for (const [i, side] of [[0, 1], [1, -1]] as const)
      hands[i] = walking ? [side * (d.shoulderW + 1.2), 2 - rise + Math.max(0, Math.sin(p)) * 2.5, 2.5 * Math.cos(p)] : [side * (d.shoulderW + 1), 2 - rise, 1];
  }
  if (pose === "give" || pose === "pay" || pose === "receive") {
    const b = frame & 3, hand = exchangeHand(a, near, !!prop), side = hand === 0 ? 1 : -1;
    if (prop?.kind !== "both") {
      const taking = pose === "receive";
      hands[hand] = [side * (d.shoulderW - 1.3), sh - (taking ? [5.8, 5, 4.8, 6.5] : [6, 4.2, 3.8, 6.6])[b], [1, 4.6, 7.9, 1.3][b]];
      lean += [0, 0.12, 0.28, 0][b];
      nod = taking && b === 0 || !taking && b === 3 ? 1 : 0;
    }
  }
  const legs = feet.map(({ at, knee = 0.6 }, i) => {
    const side = i === 0 ? 1 : -1;
    const hip: J = [side * hipX, d.hip + Math.min(0, rise), 0];
    return ik(hip, at, (d.hip - 2) / 2 + 0.3, (d.hip - 2) / 2 + 0.3, [0, 0, 1 + knee]);
  });
  const arms = hands.map((hand, i) => {
    const side = i === 0 ? 1 : -1;
    const shoulder: J = [side * shX + tilt, sh + rise + shoulders, lean];
    const target: J = [hand[0], hand[1] + rise, hand[2] + lean * 0.6];
    // The elbow hangs: down first, then back and a little out, so a hand brought to the chest or the face leaves it by the ribs.
    return ik(shoulder, target, d.upper, d.fore, [side * 0.5, -1.2, -0.8]);
  });
  return { legs, arms, rise, lean, nod, seated, blink, sway, moving, face, lift, tilt, smear, tool, near, look, crutch: onCrutch, cane };
}

/** Polearms and long guns a figure stands with: drawn by the painter, not from the icon. */
const upright = (prop: CarriedArt) => /^icon:(spear|halberd|glaive|musket|rifle|harpoon|paddle|macuahuitl|crossbow|lamp-pole|sweep-brush|haw-pole|balloons|water-pole|carrying-pole|fish-tubs|grinder-bench|yoke|umbrella|paper-umbrella|banana-leaf)$/.test(prop.sprite);
const sheltering = (sprite: string) => /^icon:(umbrella|paper-umbrella|banana-leaf)$/.test(sprite);
const shouldered = (kind?: string) => kind === "water-pole" || kind === "carrying-pole" || kind === "yoke" || kind === "fish-tubs" || kind === "grinder-bench";
const EMBLEMS: Record<string, string> = { cowhide: "#ece4d4", lambda: "#8a2a22", cross: "#ece4d4", chevron: "#d8b04a", tiger: "#d8a03a", bands: "#ece4d4", rim: "#a4aab0" };

/** The pole from the ground (or the hip, for a gun) to above the head, with
 * its head on the side away from the body. */
function pole(sheet: Sheet, kind: string, hand: J, trail = 0, bob = 0) {
  // A pole pivots in the fist: the head trails the stride and lags the bob,
  // the foot swings the other way.
  const pivot = Math.round(hand[1]);
  const lean = (y: number) => (y < pivot ? Math.round((trail * (pivot - y)) / 30) : -Math.round((trail * (y - pivot)) / 60));
  const lift = (y: number) => (y < pivot - 8 ? Math.round(bob) : 0);
  const s = {
    put: (mask: Mask, mat: number, o: Parameters<Sheet["put"]>[2]) => {
      const out = new Mask();
      for (let i = 0; i < mask.bits.length; i++) if (mask.bits[i]) {
        const x = i % W, y = Math.floor(i / W);
        out.set(x + lean(y), y + lift(y));
      }
      sheet.put(out, mat, o);
    },
    px: (x: number, y: number, mat: number, tone?: number) => sheet.px(x + lean(y), y + lift(y), mat, tone),
  };
  const x = rnd(hand[0]),
    hy = Math.round(hand[1]),
    side = hand[0] >= CX ? 1 : -1;
  if (/umbrella|banana-leaf/.test(kind)) return;
  if (kind === "walking-cane") {
    s.put(new Mask().line(x, hy - 1, x, GY - 1, 1).set(x + side, hy - 2).set(x + side * 2, hy - 1), LEATHER, { ring: "ink", shade: 0, light: 0.3 });
    return;
  }
  if (kind === "musket") {
    const top = hy - 21,
      butt = hy + 5;
    s.put(new Mask().span(top, x, x).line(x, top, x, hy - 3, 1), STEEL, { ring: "ink", shade: 0, light: 0.3 });
    const stock = new Mask().line(x, hy - 3, x, butt - 2, 2).span(butt - 1, x - 1, x + 1).span(butt, x - 1, x + 1);
    s.put(stock, LEATHER, { ring: "ink", shade: 0.3, light: 0.3 });
    return;
  }
  if (kind === "rifle") {
    // At order arms, butt by the foot; the fixed bayonet is what clears the big head.
    const r = x + side,
      butt = Math.min(GY - 1, hy + 12),
      top = butt - 34;
    s.put(new Mask().set(r, top - 7).line(r, top - 6, r, top + 2, 1).set(r, top + 12).set(r, hy - 3).set(r, hy - 2), STEEL, { ring: "ink", shade: 0, light: 0.4 });
    const wood = new Mask().line(r, top + 3, r, top + 11, 1).line(r, top + 13, r, hy - 4, 1).line(r, hy - 1, r, butt - 2, 2).span(butt - 1, r - 1, r + 1).span(butt, r - 1, r + 1);
    s.put(wood, LEATHER, { ring: "ink", shade: 0.3, light: 0.3 });
    return;
  }
  if (kind === "paddle") {
    // Grip up, the leaf of the blade down by the feet.
    const top = hy - 20, foot = Math.min(GY - 1, hy + 15);
    s.put(new Mask().span(top, x - 1, x + 1).line(x, top + 1, x, foot - 9, 1), LEATHER, { ring: "ink", shade: 0, light: 0.3 });
    const blade = new Mask().span(foot - 9, x - 1, x + 1).span(foot - 1, x - 1, x + 1).set(x, foot);
    for (let y = foot - 8; y <= foot - 2; y++) blade.span(y, x - 2, x + 2);
    s.put(blade, LEATHER, { ring: "ink", shade: 0.35, light: 0.3, top: true, bottom: true });
    for (let y = foot - 8; y <= foot - 2; y += 2) s.px(x, y, LEATHER, 1);
    return;
  }
  if (kind === "harpoon") {
    // An iron foreshaft and a barbed head; the line coiled at the hand.
    const top = hy - 34, foot = Math.min(GY - 1, hy + 15);
    s.put(new Mask().line(x, top + 7, x, foot, 1), LEATHER, { ring: "ink", shade: 0, light: 0.3 });
    const head = new Mask().set(x, top - 1).span(top, x - 1, x + 1).line(x, top + 1, x, top + 6, 1).set(x - side, top + 2).set(x - side * 2, top + 3);
    s.put(head, STEEL, { ring: "ink", shade: 0.3, light: 0.4, top: true });
    for (const [dx, dy] of [[1, 8], [2, 9], [2, 10], [1, 11], [2, 12], [3, 13], [3, 14], [2, 15]]) s.px(x - side * dx, top + dy, WHITE, 2);
    return;
  }
  if (kind === "haw-pole") {
    // A sheaf of straw bound to the top of the pole, stuck all round with
    // skewers of candied haws, the sugar glaze catching the light.
    const top = hy - 33, foot = Math.min(GY - 1, hy + 15);
    s.put(new Mask().line(x, top + 8, x, foot, 1), LEATHER, { ring: "ink", shade: 0, light: 0.3 });
    const sheaf = new Mask();
    [1, 2, 2, 3, 3, 3, 3, 2, 2, 1].forEach((w, i) => sheaf.span(top + i, x - w + 1, x + w - 1));
    s.put(sheaf, STRAW, { ring: "ink", shade: 0.35, light: 0.3, top: true, tone: (xx, yy, tn) => ((xx + yy) % 3 === 0 && tn > 2 ? tn - 1 : tn) });
    const sticks: [number, number, number][] = [[-1, 1, -1], [1, 2, -1], [-1, 4, 0], [1, 5, 0], [-1, 7, 1], [1, 8, 1], [0, 0, -1]];
    const haws = new Mask(), glints: [number, number][] = [];
    for (const [sx, dy, slope] of sticks) {
      const bx = x + sx * 3, by = top + dy;
      if (sx === 0) haws.set(x, top - 2).set(x, top - 3), glints.push([x, top - 3]);
      else for (let k = 0; k < 3; k++) {
        haws.set(bx + sx * k, by + slope * k);
        if (k === 1) glints.push([bx + sx * k, by + slope * k]);
      }
    }
    s.put(haws, CANDY, { ring: "ink", shade: 0.3, light: 0.4, top: true });
    glints.forEach(([gx, gy]) => s.px(gx, gy, WHITE, 4));
    return;
  }
  if (kind === "balloons") {
    // The strings bunch in the fist; the balloons lag the walk and bob above the head.
    const bunch: [number, number, number][] = [[-5, -28, SKY], [5, -27, BALLOON], [0, -31, CANDY], [-3, -24, BALLOON], [3, -23, CANDY], [-7, -22, CANDY], [7, -21, SKY]];
    for (const [dx, dy, mat] of bunch) {
      const bx = x + dx + Math.round(trail * (dy / -30)), by = hy + dy + Math.round(bob);
      const n = Math.max(Math.abs(bx - x), Math.abs(by - hy));
      for (let i = 1; i < n; i++) sheet.px(rnd(x + ((bx - x) * i) / n), Math.round(hy - 1 + ((by + 2 - hy + 1) * i) / n), WHITE, 2);
      const b = new Mask().span(by - 4, bx - 1, bx + 1).span(by - 3, bx - 2, bx + 2).span(by - 2, bx - 2, bx + 2).span(by - 1, bx - 2, bx + 2).span(by, bx - 1, bx + 1).set(bx, by + 1);
      sheet.put(b, mat, { ring: "ink", shade: 0.35, light: 0.3, top: true });
      sheet.px(bx - 1, by - 3, WHITE, 4);
    }
    return;
  }
  if (kind === "lamp-pole" || kind === "sweep-brush") {
    const top = hy - 30, foot = Math.min(GY - 1, hy + 15);
    s.put(new Mask().line(x, top + 2, x, foot, 1), LEATHER, { ring: "ink", shade: 0, light: 0.3 });
    if (kind === "lamp-pole") {
      s.put(new Mask().set(x, top + 1).set(x + side, top).set(x + side * 2, top + 1), STEEL, { ring: "ink", shade: 0, light: 0.3 });
      s.px(x, top, WHITE, 4);
    } else s.put(new Mask().span(top - 1, x - 1, x + 1).span(top, x - 2, x + 2).span(top + 1, x - 2, x + 2).span(top + 2, x - 1, x + 1), HAIR, { ring: "ink", shade: 0.4, light: 0.1 });
    return;
  }
  if (kind === "crossbow") {
    const top = hy - 16, butt = hy + 4;
    s.put(new Mask().line(x, top, x, butt, 2), LEATHER, { ring: "ink", shade: 0.3, light: 0.3 });
    s.put(new Mask().span(top + 1, x - 4, x + 4).set(x - 4, top + 2).set(x + 4, top + 2), STEEL, { ring: "ink", shade: 0.2, light: 0.3 });
    return;
  }
  if (kind === "macuahuitl") {
    // Carried blade up: a paddle of wood with obsidian set in both edges.
    const top = hy - 13;
    s.put(new Mask().line(x, top, x, hy + 2, 1).line(x, top, x, hy - 4, 2), LEATHER, { ring: "ink", shade: 0.3, light: 0.3, top: true });
    for (let y = top + 1; y < hy - 4; y += 2) [x - 2, x + 2].forEach((ex) => s.px(ex, y, STEEL, 1));
    return;
  }
  const top = hy - 34,
    foot = Math.min(GY - 1, hy + 15);
  const head = new Mask();
  if (kind === "spear") head.span(top, x, x).span(top + 1, x - 1, x + 1).span(top + 2, x - 1, x + 1).span(top + 3, x, x);
  else if (kind === "halberd") {
    head.line(x, top - 1, x, top + 7, 1);
    [[1, 2], [1, 4], [1, 4], [1, 4], [1, 3]].forEach(([a, b], i) => head.span(top + 3 + i, side > 0 ? x + a : x - b, side > 0 ? x + b : x - a));
    head.set(x - side, top + 5).set(x - side * 2, top + 4).set(x - side * 2, top + 3);
  } else head.line(x + side * 2, top - 1, x, top + 6, 2);
  s.put(new Mask().line(x, top + 3, x, foot, 1), LEATHER, { ring: "ink", shade: 0, light: 0.3 });
  s.put(head, STEEL, { ring: "ink", shade: 0.3, light: 0.4, top: true });
}

/** A wooden crutch from the right armpit to the ground, padded at the top. */
function crutch(s: Sheet, t: Turn, r: Rig) {
  const arm = r.arms[1];
  const [tx, ty] = project(t, [arm.root[0] - 0.6, arm.root[1] - 1.5, arm.root[2] + 0.2]);
  const [fx, fy] = project(t, [arm.end[0] - 0.6, 0.4, arm.end[2] + 1.2]);
  const wood = new Mask().line(rnd(tx), Math.round(ty), rnd(fx), Math.min(GY - 1, Math.round(fy)), 1);
  s.put(wood, WOOD, { ring: "ink", shade: 0.2, light: 0.3 });
  s.put(new Mask().span(Math.round(ty) - 1, rnd(tx) - 1, rnd(tx) + 1), WHITE, { ring: "ink", shade: 0.3 });
}

/** Two sticks bound along the shin, with linen ties. */
function splint(s: Sheet, t: Turn, leg: Limb) {
  const [x0, y0] = project(t, leg.mid), [x1, y1] = project(t, leg.end);
  const sticks = new Mask().line(rnd(x0) - 1, Math.round(y0) - 1, rnd(x1) - 1, Math.round(y1) - 1, 1).line(rnd(x0) + 1, Math.round(y0) - 1, rnd(x1) + 1, Math.round(y1) - 1, 1);
  s.put(sticks, WOOD, { ring: "none", shade: 0.3, light: 0.2 });
  for (const k of [0.25, 0.7]) {
    const y = Math.round(y0 + (y1 - y0) * k), x = rnd(x0 + (x1 - x0) * k);
    s.put(new Mask().span(y, x - 1, x + 1), WHITE, { ring: "none", shade: 0.2 });
  }
}

const rim = (seat: number) => Math.max(4, Math.round(seat * 0.75) + 1);

/** A folding wheelchair: two big wheels at the hips, a sling seat and back,
 * a footrest. `near` draws the wheel on the viewer's side, and the back when
 * it is turned to the viewer; otherwise the rest. */
function wheelchair(s: Sheet, t: Turn, d: Dims, r: Rig, near: boolean) {
  const seat = d.hip + r.rise, R = rim(seat), wx = d.hipW + 1.6;
  const P = (p: J) => project(t, p);
  const frame = { ring: "ink", shade: 0.3, light: 0.3 } as const;
  for (const side of [1, -1]) {
    if ((P([side * wx, R, -0.5])[2] > P([-side * wx, R, -0.5])[2]) !== near) continue;
    // Head on, a wheel is a tyre's thickness: two pixels, so it survives the outline.
    const thick = Math.abs(t.sin) < 0.5 ? 1 : 0;
    const wheel = new Mask();
    for (const k of [R, R - 1]) for (let a = 0; a < Math.PI * 2; a += 0.12) {
      const [x, y] = P([side * wx, R + k * Math.cos(a), -0.5 + k * Math.sin(a)]);
      wheel.set(rnd(x), Math.min(GY, Math.round(y))).set(rnd(x) + thick * side * (t.cos >= 0 ? 1 : -1), Math.min(GY, Math.round(y)));
    }
    s.put(wheel, BOOT, { ring: "none", shade: 0 });
    const [hx, hy] = P([side * wx, R, -0.5]);
    s.px(rnd(hx), Math.round(hy), STEEL, 3);
  }
  const [, , bz] = P([0, seat + 4, -2.6]);
  if ((bz < -1.2) === near) return;
  const back = new Mask();
  for (let x = -d.hipW; x <= d.hipW; x += 0.5) {
    const [x0, y0] = P([x, seat, -2.6]), [x1, y1] = P([x, seat + 7, -2.6]);
    back.line(rnd(x0), Math.round(y0), rnd(x1), Math.round(y1), 1);
  }
  s.put(back, LEATHER, frame);
  if (near) return;
  const under = new Mask();
  for (let x = -d.hipW; x <= d.hipW; x += 0.5) {
    const [x0, y0] = P([x, seat - 0.5, -2.4]), [x1, y1] = P([x, seat - 0.5, 2.5]);
    under.line(rnd(x0), Math.round(y0), rnd(x1), Math.round(y1), 1);
    const [fx, fy] = P([x, 2, 5]);
    under.set(rnd(fx), Math.round(fy));
  }
  s.put(under, STEEL, frame);
}

/** A cripple's low board on four small wheels, under the hips. */
function board(s: Sheet, t: Turn, d: Dims) {
  const w = d.hipW + 1, back = -3, front = d.leg * 0.6;
  const plank = new Mask();
  for (let x = -w; x <= w; x += 0.5) {
    const [x0, y0] = project(t, [x, 2.5, back]), [x1, y1] = project(t, [x, 2.5, front]);
    plank.line(rnd(x0), Math.round(y0), rnd(x1), Math.round(y1), 1);
  }
  s.put(plank, WOOD, { ring: "ink", shade: 0.35, light: 0.25, bottom: true });
  for (const x of [-w, w]) for (const z of [back + 0.5, front - 0.5]) {
    const [wx, wy] = project(t, [x, 1, z]);
    s.px(rnd(wx), Math.min(GY, Math.round(wy)), WOOD, 0);
  }
}

/** Linen on the body: the sling and its strap, a bound hand, a wrapped arm. */
function dressing(s: Sheet, t: Turn, r: Rig, hurt: NonNullable<CharacterAppearance["hurt"]>, behind: (z: number) => boolean) {
  const P = (p: J) => project(t, p);
  if (hurt === "sling") {
    const arm = r.arms[0], [ex, ey, ez] = P(arm.mid), [hx, hy, hz] = P(arm.end);
    if (behind((ez + hz) / 2)) return;
    // A cradle of cloth under the forearm, and the strap up to the far shoulder.
    const cradle = new Mask().line(rnd(ex), Math.round(ey), rnd(hx), Math.round(hy), 2).line(rnd(ex), Math.round(ey) + 1, rnd(hx), Math.round(hy) + 1, 2);
    s.put(cradle, WHITE, { ring: "ink", shade: 0.35, light: 0.1, bottom: true });
    const [nx, ny] = P([-(Math.abs(r.arms[1].root[0]) - 1.5), r.arms[1].root[1] - 0.5, r.arms[1].root[2] + 0.8]);
    s.put(new Mask().line(rnd(hx), Math.round(hy) - 1, rnd(nx), Math.round(ny), 1), WHITE, { ring: "none", shade: 0.4 });
    return;
  }
  if (hurt === "leper" || hurt === "trolley") {
    // Rag-bound hands, or the wooden blocks that row a board along.
    for (const arm of r.arms) {
      const [x, y, z] = P(arm.end);
      if (behind(z)) continue;
      const m = hurt === "leper" ? new Mask().span(Math.round(y) - 1, rnd(x) - 1, rnd(x)).span(Math.round(y), rnd(x) - 1, rnd(x)) : new Mask().span(Math.round(y) + 1, rnd(x) - 1, rnd(x) + 1).span(Math.round(y) + 2, rnd(x) - 1, rnd(x) + 1);
      s.put(m, hurt === "leper" ? WHITE : WOOD, { ring: "ink", shade: 0.3 });
    }
    return;
  }
  if (hurt === "hand") {
    const [x, y, z] = P(r.arms[1].end);
    if (behind(z)) return;
    s.put(new Mask().span(Math.round(y) - 1, rnd(x) - 1, rnd(x) + 1).span(Math.round(y), rnd(x) - 1, rnd(x) + 1).span(Math.round(y) + 1, rnd(x) - 1, rnd(x) + 1), WHITE, { ring: "ink", shade: 0.3 });
    return;
  }
  if (hurt === "arm") {
    const arm = r.arms[0], [x0, y0, z0] = P(arm.root), [x1, y1] = P(arm.mid);
    if (behind(z0)) return;
    const x = rnd((x0 + x1) / 2), y = Math.round((y0 + y1) / 2);
    s.put(new Mask().span(y, x - 1, x + 1).span(y + 1, x - 1, x + 1), WHITE, { ring: "ink", shade: 0.3 });
    s.px(x, y, CLAY, 2);
  }
}

/** On the forearm that does not hold the weapon: a disc with a boss, or a tall
 * shield with the stick down its back showing as a ridge. */
function shield(s: Sheet, t: Turn, kind: "round" | "tall", elbow: J, hand: J, mark = "none") {
  const cx = (elbow[0] + hand[0] * 2) / 3,
    cy = (elbow[1] + hand[1] * 2) / 3 - (kind === "tall" ? 1 : 0);
  const [rx, ry] = kind === "round" ? [4.6, 4.6] : [3.6, 7.5];
  const wx = Math.max(1.2, rx * Math.abs(t.cos));
  const m = new Mask();
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    const f = 1 - ((y + 0.5 - cy) / ry) ** 2;
    if (f <= 0) continue;
    const w = kind === "round" ? wx * Math.sqrt(f) : wx * (0.75 + 0.25 * Math.sqrt(f));
    m.span(y, rnd(cx - w + 0.5), rnd(cx + w - 0.5));
  }
  const mid = rnd(cx);
  s.put(m, SHIELD, {
    ring: "ink",
    shade: 0.35,
    light: 0.25,
    top: true,
    bottom: true,
    tone: kind === "tall" && Math.abs(t.cos) > 0.5 ? (x, _y, tn) => (x === mid ? Math.max(2, tn - 1) : tn) : undefined,
  });
  if (Math.abs(t.cos) <= 0.5) return;
  const c = Math.round(cy), on = (x: number, y: number) => m.has(x, y);
  const paint = (pts: number[][], mat = EMBLEM, tone = 3) => pts.forEach(([dx, dy]) => on(mid + dx, c + dy) && s.px(mid + dx, c + dy, mat, tone));
  if (mark === "cowhide") paint([[-1, -5], [-2, -4], [1, -2], [2, -1], [-1, 1], [-2, 2], [1, 4], [2, 5], [-1, 5]]);
  else if (mark === "lambda") paint([[0, -2], [-1, -1], [1, -1], [-1, 0], [1, 0], [-2, 1], [2, 1], [-2, 2], [2, 2]]);
  else if (mark === "cross") paint([[0, -5], [0, -4], [0, -3], [0, -2], [0, -1], [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [-2, -2], [-1, -2], [1, -2], [2, -2]]);
  else if (mark === "chevron") paint([[-2, -1], [-1, -2], [0, -3], [1, -2], [2, -1], [-2, 0], [-1, -1], [0, -2], [1, -1], [2, 0]]);
  else if (mark === "tiger") {
    paint([[-2, -1], [2, -1]]);
    paint([[-2, -2], [2, -2], [-1, 2], [0, 2], [1, 2]], WHITE, 3);
    paint([[0, 0], [-1, 1], [1, 1]], LEATHER, 1);
  } else if (mark === "bands") for (let y = -5; y <= 5; y += 3) for (let x = -4; x <= 4; x++) paint([[x, y]]);
  else if (mark === "rim") for (let y = Math.floor(cy - 5); y <= Math.ceil(cy + 5); y++) for (let x = mid - 5; x <= mid + 5; x++)
    if (on(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !on(x + dx, y + dy))) s.px(x, y, EMBLEM, 3);
  if (kind === "round" && mark !== "tiger" && mark !== "lambda") s.px(mid, c, STEEL, 4);
}

/** A pole over the shoulder with a pail or basket at each end. Side on, both
 * loads show; from the front or back only the near one, hanging before the chest. */
function shoulderPole(s: Sheet, t: Turn, kind: string, x: number, y: number, side: number, near: boolean, swing = 0, bounce = 0) {
  // A yoke lies across both shoulders, square to the pole's line of travel.
  const yoke = kind === "yoke";
  const pails = kind === "water-pole" || yoke;
  if (kind === "grinder-bench") return bench(s, t, x, y, side, near, bounce);
  // Loads hang on cords: they swing behind the stride and bounce against the step.
  const load = (hang: number, at: number) => {
    const cx = hang + Math.round(swing), top = at + Math.round(bounce);
    if (kind === "fish-tubs") {
      const cx = rnd(hang + swing);
      // Shallow tubs of water with the goldfish turning in them.
      s.put(new Mask().rect(cx - 4, top + 1, cx + 4, top + 4), WOOD, { ring: "ink", shade: 0.3, light: 0.3, bottom: true });
      for (let xx = cx - 3; xx <= cx + 3; xx++) for (const yy of [top + 1, top + 2]) s.px(xx, yy, LIQUID, yy === top + 1 ? 4 : 3);
      const darts = Math.round(swing) & 1;
      s.put(new Mask().span(top + 1, cx - 2 + darts, cx - 1 + darts).set(cx + 2 - darts, top + 2), FISH, { ring: "none", shade: 0, light: 0.5 });
      [cx - 4, cx + 4].forEach((cx2) => s.put(new Mask().line(rnd(hang), y + 1, cx2, top, 1), LEATHER, { ring: "none", shade: 0, light: 0 }));
      return;
    }
    const m = new Mask();
    for (let r = 0; r < 5; r++) m.span(top + r, rnd(cx - 2.5 + (r === 4 ? 0.5 : 0)), rnd(cx + 2.5 - (r === 4 ? 0.5 : 0)));
    s.put(m, LEATHER, { ring: "ink", shade: 0.3, light: 0.3, top: true, bottom: true,
      tone: pails ? (_x, yy, tn) => (yy === top + 1 ? 4 : tn) : (xx, yy, tn) => ((xx + yy) % 2 === 0 ? Math.max(1, tn - 1) : tn) });
    if (pails) s.put(new Mask().span(top + 3, rnd(cx - 2.5), rnd(cx + 2.5)), STEEL, { ring: "none", shade: 0, light: 0 });
    s.put(new Mask().line(rnd(hang), y + 1, rnd(cx), top - 1, 1), LEATHER, { ring: "none", shade: 0, light: 0 });
  };
  if (yoke ? Math.abs(t.cos) > 0.3 : t.view !== "front" && t.view !== "back") {
    // Foreshortened in three-quarter: the far end rides higher.
    const reach = yoke ? 7 * Math.abs(t.cos) : 11 * Math.abs(t.sin), rise = Math.round((yoke ? 2 : 3) * Math.abs(yoke ? t.sin : t.cos));
    s.put(new Mask().line(rnd(x - reach), y + rise, rnd(x + reach), y - rise, 1), LEATHER, { ring: "ink", shade: 0, light: 0.3 });
    if (near) [[x - reach + 1, y + rise], [x + reach - 1, y - rise]].forEach(([cx, cy]) => load(cx, cy + (yoke ? 13 : 7)));
    return;
  }
  if (!near) return;
  const cx = x + side * (yoke ? 1 : 3);
  // Side on, the yoke is seen end-on as a block on the shoulder.
  if (yoke) s.put(new Mask().span(y - 1, rnd(x - 1.5), rnd(x + 1.5)).span(y, rnd(x - 1.5), rnd(x + 1.5)), LEATHER, { ring: "ink", shade: 0, light: 0.3 });
  else s.put(new Mask().line(rnd(x + side), y - 1, rnd(cx), y + 3, 1), LEATHER, { ring: "ink", shade: 0, light: 0.3 });
  load(cx, y + (yoke ? 13 : 8));
}

/** The Chinese grinder's bench on the shoulder: a plank with its legs hanging
 * behind and the whetstone lashed to the front end. */
function bench(s: Sheet, t: Turn, x: number, y: number, side: number, near: boolean, bounce = 0) {
  if (!near) return;
  const wood = { ring: "ink", shade: 0.3, light: 0.3, top: true } as const;
  if (t.view === "front" || t.view === "back") {
    // End on: the plank's end on the shoulder and a leg hanging either side.
    const cx = x + side * 3;
    s.put(new Mask().rect(rnd(cx - 1), y - 1, rnd(cx + 1), y + 1), WOOD, wood);
    s.put(new Mask().line(cx - 2, y + 2, cx - 3, y + 7 + bounce, 1).line(cx + 2, y + 2, cx + 3, y + 7 + bounce, 1), WOOD, wood);
    return;
  }
  const fwd = t.sx * (t.sin >= 0 ? 1 : -1), reach = 7 + 6 * Math.abs(t.sin), rise = Math.round(2 * Math.abs(t.cos));
  const front = [rnd(x + fwd * reach), y - 1 - rise] as const, rear = [rnd(x - fwd * reach), y + 1 + rise] as const;
  s.put(new Mask().line(rear[0], rear[1], front[0], front[1], 2), WOOD, wood);
  // The legs splay down from the back end and swing a little with the step.
  const b = Math.round(bounce);
  s.put(new Mask().line(rear[0], rear[1] + 1, rear[0] - fwd, rear[1] + 6 + b, 1).line(rear[0] + fwd * 2, rear[1], rear[0] + fwd * 3, rear[1] + 5 + b, 1), WOOD, wood);
  s.put(new Mask().rect(front[0] - 2, front[1] - 2, front[0] + 1, front[1] - 1), STEEL, { ring: "ink", shade: 0.4, light: 0.3, top: true });
}

/** Trade kit worn on the body rather than held: a grindstone on a back frame,
 * a water skin, a licorice urn or a barrel organ slung in front. */
const BORNE: Record<string, "back" | "front"> = { "grinder-wheel": "back", "water-skin": "back", "juice-urn": "front", "barrel-organ": "front" };
/** At work the grinders set their stone down and the sparks fly. */
const SETS_DOWN = new Set(["grinder-wheel", "grinder-bench"]);

function borne(s: Sheet, t: Turn, kind: string, x: number, sy: number, hy: number, pose: CharacterPose, frame: number, hands: J[]) {
  const fwd = t.sx * t.sin, wide = Math.abs(t.cos);
  const wood = { ring: "ink", shade: 0.3, light: 0.3, top: true } as const;
  const disc = (cx: number, cy: number, r: number) => {
    const m = new Mask();
    for (let yy = -r; yy <= r; yy++) {
      const w = Math.round(Math.sqrt(Math.max(0, r * r - yy * yy)) - 0.15);
      m.span(cy + yy, cx - w, cx + w);
    }
    return m;
  };
  if (SETS_DOWN.has(kind) && /^work-/.test(pose)) {
    // Set down in front, the blade held to the stone in both hands.
    const hx = rnd((hands[0][0] + hands[1][0]) / 2), hy2 = Math.round((hands[0][1] + hands[1][1]) / 2);
    const sx = hx + (t.view === "side" ? t.sx * 4 : 0), sy2 = hy2 + 3;
    if (kind === "grinder-wheel") {
      s.put(new Mask().line(sx - 3, sy2, sx - 4, GY - 1, 1).line(sx + 3, sy2, sx + 4, GY - 1, 1).span(GY - 4, sx - 4, sx + 4), WOOD, wood);
      s.put(disc(sx, sy2, 4), STEEL, { ring: "ink", shade: 0.35, light: 0.35, top: true });
      // A notch on the rim goes round: the stone is turning.
      const notch = [[0, -3], [3, 0], [0, 3], [-3, 0]][frame & 3];
      s.px(sx + notch[0], sy2 + notch[1], STEEL, 1);
      s.px(sx, sy2, WOOD, 2);
      const fly = [[[2, -2], [4, -3], [5, -1]], [[3, -1], [5, -2], [6, 0]], [[2, -3], [3, -5], [6, -2]], [[4, -2], [6, -3], [7, -1]]][frame & 3];
      const dir = t.view === "side" ? -t.sx : 1;
      fly.forEach(([dx, dy], i) => s.px(sx + dir * (4 + dx), sy2 - 3 + dy, i === 0 ? BALLOON : FISH, 4));
    } else {
      // The bench on the ground and the whetstone under the blade, wet.
      const y0 = Math.min(GY - 5, sy2 + 2);
      s.put(new Mask().rect(sx - 7, y0, sx + 7, y0 + 1), WOOD, wood);
      s.put(new Mask().line(sx - 6, y0 + 2, sx - 7, GY - 1, 1).line(sx + 6, y0 + 2, sx + 7, GY - 1, 1), WOOD, wood);
      s.put(new Mask().rect(sx - 2, y0 - 2, sx + 2, y0 - 1), STEEL, { ring: "ink", shade: 0.3, light: 0.4, top: true });
      s.px(sx - 2 + (frame & 3), y0 - 2, LIQUID, 4);
    }
    return;
  }
  if (kind === "grinder-wheel") {
    const bx = rnd(x - fwd * 4);
    if (wide > 0.35) {
      const half = Math.max(2, Math.round(3.5 * wide));
      s.put(new Mask().line(bx - half, sy - 4, bx - half, hy + 4, 1).line(bx + half, sy - 4, bx + half, hy + 4, 1).span(sy + 1, bx - half, bx + half).span(hy + 2, bx - half, bx + half), WOOD, wood);
      // The stone edge on, standing up past the shoulders.
      s.put(new Mask().rect(bx - 1, sy - 8, bx, sy + 1), STEEL, { ring: "ink", shade: 0.4, light: 0.4, top: true });
    } else {
      // Side on: a narrow ladder frame standing off the back, the stone hung in it.
      const near = bx, far = rnd(bx - fwd * 6), x0 = Math.min(near, far), x1 = Math.max(near, far);
      const cx = rnd((near + far) / 2), cy = sy + 3;
      s.put(new Mask().line(near, sy - 3, near, hy + 6, 1).line(far, sy - 3, far, hy + 6, 1).span(sy - 3, x0, x1).span(hy + 6, x0, x1), WOOD, wood);
      s.put(disc(cx, cy, 3), STEEL, { ring: "ink", shade: 0.35, light: 0.35, top: true });
      s.px(cx, cy, WOOD, 2);
      s.px(cx - 1, cy - 2, STEEL, 4);
    }
    // The drip can that wets the stone.
    s.put(new Mask().rect(bx + (wide > 0.35 ? 2 : -fwd * 3) - 1, hy + 2, bx + (wide > 0.35 ? 2 : -fwd * 3), hy + 4), METAL, { ring: "ink", shade: 0.3, light: 0.3 });
    return;
  }
  if (kind === "water-skin") {
    const back = t.view === "back" || t.view === "bq";
    if (!back && wide > 0.6) {
      // From the front only the strap across the chest shows.
      s.put(new Mask().line(x - 3, sy, x + 3, hy, 1), LEATHER, { ring: "none", shade: 0, light: 0, dark: 1 });
      return;
    }
    const cx = rnd(x - fwd * 4), cy = Math.round((sy + hy) / 2) + 1, rx = Math.max(2, Math.round(1.5 + 3.5 * wide)), ry = 6;
    const m = new Mask();
    for (let yy = -ry; yy <= ry; yy++) {
      const f = 1 - (yy / ry) ** 2, sag = yy > 0 ? 1 : 0;
      m.span(cy + yy, rnd(cx - rx * Math.sqrt(f) - sag), rnd(cx + rx * Math.sqrt(f) + sag));
    }
    // A whole goatskin: the tied legs stand up at the shoulders, the neck is the spout.
    m.set(cx - rx, cy - ry - 1).set(cx + rx, cy - ry - 1);
    s.put(m, JUICE, { ring: "ink", shade: 0.4, light: 0.25, top: true, tone: (xx, yy, tn) => (tn === 4 && (xx + yy) % 4 === 0 ? 3 : tn) });
    s.px(cx - 1, cy - 3, JUICE, 4);
    s.put(new Mask().set(cx + rx, cy + ry - 1).set(cx + rx + 1, cy + ry), BRASS, { ring: "ink", shade: 0, light: 0.5 });
    return;
  }
  if (kind === "juice-urn") {
    // The licorice seller's urn: a big glass belly in a brass collar and lid,
    // its long brass spout curving out over the shoulder.
    const ux = rnd(t.view === "side" ? x + fwd * 4 : x + 2.5 * wide * (t.sx || 1)), top = sy + 1;
    const belly = new Mask();
    [2, 3, 3, 4, 4, 4, 4, 3, 2].forEach((w, i) => belly.span(top + i, ux - w + 1, ux + w - 1));
    s.put(belly, BRASS, { ring: "ink", shade: 0.4, light: 0.3, top: true });
    s.px(ux - 2, top + 3, WHITE, 4);
    s.px(ux - 1, top + 2, BRASS, 4);
    s.put(new Mask().span(top + 5, ux - 3, ux + 3), CANDY, { ring: "none", shade: 0.3, light: 0.3 });
    s.put(new Mask().span(top + 3, ux - 2, ux + 2), JUICE, { ring: "none", shade: 0.3, light: 0 });
    s.put(new Mask().span(top - 1, ux - 1, ux + 1).set(ux, top - 2), BRASS, { ring: "ink", shade: 0.3, light: 0.5, top: true });
    const out = t.view === "side" ? t.sx : 1;
    const spout = new Mask().set(ux + out, top - 2).set(ux + out * 2, top - 3).set(ux + out * 3, top - 3).set(ux + out * 4, top - 2).set(ux + out * 5, top - 1);
    s.put(spout, BRASS, { ring: "ink", shade: 0, light: 0.5 });
    if (pose === "work-pour") for (let k = 0; k < 6; k++) s.px(ux + out * 5, top + k, JUICE, k % 2 ? 2 : 3);
    return;
  }
  if (kind === "barrel-organ") {
    // A box organ on its strap, a crank at the side, and the monkey riding on top.
    const side = t.view === "side";
    const x0 = side ? rnd(Math.min(x + fwd * 2, x + fwd * 8)) : rnd(x - 6), x1 = side ? x0 + 6 : rnd(x + 6);
    const y0 = hy - 4, y1 = hy + 3;
    s.put(new Mask().line(x - 3, sy, x0 + 1, y0, 1).line(x + 3, sy, x1 - 1, y0, 1), LEATHER, { ring: "none", shade: 0, light: 0, dark: 1 });
    s.put(new Mask().rect(x0, y0, x1, y1), WOOD, wood);
    if (!side) {
      s.put(new Mask().rect(x0 + 2, y0 + 2, x1 - 2, y1 - 2), CANDY, { ring: "none", shade: 0.3, light: 0.3, tone: (xx, _yy, tn) => ((xx - x0) % 2 ? Math.max(1, tn - 1) : tn) });
      s.put(new Mask().span(y0 + 1, x0 + 1, x1 - 1), BRASS, { ring: "none", shade: 0, light: 0.4 });
    }
    const turning = pose === "work-crank";
    const crank = turning ? [[1, -2], [2, 0], [1, 2], [0, 0]][frame & 3] : [1, 0];
    const cx = side && fwd < 0 ? x0 - 1 : x1 + 1, dir = side && fwd < 0 ? -1 : 1;
    s.put(new Mask().set(cx, y0 + 3).line(cx, y0 + 3, cx + dir * crank[0], y0 + 3 + crank[1], 1), METAL, { ring: "ink", shade: 0, light: 0.4 });
    // The monkey: cap, head, body, tail down the box's side. It looks about,
    // and holds out its cup while the tune plays.
    // Dressed as they were, in a red jacket and cap; the pale face is what reads.
    const mx = side ? rnd((x0 + x1) / 2) : x0 + 2, my = y0 - 1, flip = side ? fwd < 0 : false;
    const look = (frame >> 1) & 1, f = flip ? -1 : 1;
    s.put(new Mask().rect(mx - 1, my - 2, mx + 1, my), CANDY, { ring: "ink", shade: 0.3, light: 0.3, top: true });
    s.put(new Mask().rect(mx - 1, my - 5, mx + 1, my - 3), JUICE, { ring: "ink", shade: 0.2, light: 0.3, top: true });
    s.put(new Mask().span(my - 4, mx - 1 + (side ? f : 0), mx + (side ? f : 0)).set(mx + (side ? f : 0) + (look && !side ? 1 : 0), my - 3), WHITE, { ring: "none", shade: 0, light: 0, dark: 1 });
    s.put(new Mask().span(my - 6, mx - 1, mx).set(mx + f, my - 6), CANDY, { ring: "ink", shade: 0, light: 0.4 });
    const tail = [[-2, 0], [-3, 1], [-3, 3], [-2, 4 + (frame & 1)]].map(([dx, dy]) => [mx + (flip ? -dx : dx), my + dy] as const);
    s.put(tail.reduce((m, [tx, ty]) => m.set(tx, ty), new Mask()), JUICE, { ring: "none", shade: 0, light: 0, dark: 1 });
    if (turning && frame & 1) s.put(new Mask().set(mx + (flip ? -2 : 2), my - 3).set(mx + (flip ? -3 : 3), my - 3), BRASS, { ring: "ink", shade: 0, light: 0.5 });
  }
}

/** What a trade works with, drawn from where the hands are. `body` is a
 * point fixed to the body at waist height, for what does not move with the hands. */
type Rest<F> = F extends (s: Sheet, ...rest: infer R) => void ? R : never;

function implement(s: Sheet, t: Turn, pose: CharacterPose, frame: number, [hn, hf]: J[], [en, ef]: J[], body: J, held?: string) {
  const wood = { ring: "ink", shade: 0.3, light: 0.35 } as const;
  const beyond = (a: J, b: J, k: number) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
    return [b[0] + (dx / n) * k, b[1] + (dy / n) * k] as const;
  };
  const dots = (pts: readonly (readonly [number, number])[], mat: number, tone: number) => pts.forEach(([x, y]) => s.px(rnd(x), Math.round(y), mat, tone));
  if (pose === "work-stir" || pose === "work-sweep") {
    const [hi, lo] = hn[1] < hf[1] ? [hn, hf] : [hf, hn];
    // Never level: a paddle or broom always points down to the work.
    const dx = lo[0] - hi[0], dy = Math.max(Math.abs(dx) * 0.8, lo[1] - hi[1], 1);
    const k = pose === "work-sweep" ? (GY - 1 - lo[1]) / dy : 6 / Math.hypot(dx, dy);
    const foot = [lo[0] + dx * k, lo[1] + dy * k] as const;
    s.put(new Mask().line(hi[0], hi[1] - 1, foot[0], foot[1], 1), WOOD, wood);
    if (pose === "work-sweep") {
      const x = rnd(foot[0]), y = Math.round(foot[1]);
      s.put(new Mask().span(y - 2, x - 1, x + 1).span(y - 1, x - 2, x + 2).span(y, x - 3, x + 3), STRAW, { ring: "ink", shade: 0.4, light: 0.2, top: true });
    }
  } else if (pose === "work-pound") {
    const x = (hn[0] + hf[0]) / 2;
    s.put(new Mask().line(x, Math.min(hn[1], hf[1]) - 3, x, Math.max(hn[1], hf[1]) + 6, 2), WOOD, wood);
  } else if (pose === "work-hammer") {
    const end = beyond(en, hn, 4.5), dx = end[0] - hn[0], dy = end[1] - hn[1], n = Math.hypot(dx, dy) || 1;
    s.put(new Mask().line(hn[0], hn[1], end[0], end[1], 1), WOOD, wood);
    s.put(new Mask().line(end[0] - (dy / n) * 2, end[1] + (dx / n) * 2, end[0] + (dy / n) * 2, end[1] - (dx / n) * 2, 2), STEEL, { ring: "ink", shade: 0.3, light: 0.4 });
    const tongs = beyond(ef, hf, 4);
    s.put(new Mask().line(hf[0], hf[1], tongs[0], tongs[1], 1), STEEL, { ring: "ink", shade: 0, light: 0.3 });
  } else if (pose === "work-saw") {
    const tip = beyond(en, hn, 8);
    s.put(new Mask().line(hn[0], hn[1], tip[0], tip[1], 2), STEEL, { ring: "ink", shade: 0.2, light: 0.4, bottom: true });
    s.put(new Mask().rect(rnd(hn[0]) - 1, Math.round(hn[1]) - 1, rnd(hn[0]), Math.round(hn[1])), WOOD, wood);
  } else if (pose === "work-write") {
    const x = rnd(hf[0]) - 3, y = Math.round(hf[1]) - 2;
    s.put(new Mask().rect(x, y, x + 5, y + 1), WHITE, { ring: "ink", shade: 0.5 });
    s.put(new Mask().span(y + 2, x, x + 5), LEATHER, { ring: "ink", shade: 0.3 });
    s.px(x + 3, y, WHITE, 2);
    const side = hn[0] >= hf[0] ? 1 : -1;
    dots([[hn[0] + side, hn[1] - 1], [hn[0] + side, hn[1] - 2], [hn[0] + side * 2, hn[1] - 3]], LEATHER, 1);
  } else if (pose === "work-pour") {
    const dir = hf[0] === hn[0] ? t.sx : Math.sign(hf[0] - hn[0]);
    const tipped = frame === 1 || frame === 2;
    const x0 = rnd(hn[0]) - 2, y0 = Math.round(hn[1]) - 1;
    s.put(new Mask().glyph(x0, y0, tipped ? ["...##", "..###", ".####", "####.", "###..", ".#..."] : ["..#.", ".###", "####", "####", "####", ".##."], dir < 0), WOOD, { ring: "ink", shade: 0.35, light: 0.3, top: true });
    const cx = rnd(hf[0]), cy = Math.round(hf[1]);
    s.put(new Mask().rect(cx - 1, cy - 1, cx + 1, cy), WOOD, wood);
    if (frame === 2) for (let y = y0 + 1; y < cy - 1; y++) s.px(dir > 0 ? x0 + 5 : x0 - 1, y, LIQUID, 3);
  } else if (pose === "work-crank") {
    const end = beyond(en, hn, 3.5);
    s.put(new Mask().line(hn[0], hn[1], end[0], end[1], 1), WOOD, wood);
    s.px(rnd(end[0]), Math.round(end[1]), METAL, 2);
  } else if (pose === "work-scrape") {
    // Two-handed fleshing knife / paper brush / joiner's plane spanning between the hands.
    s.put(new Mask().line(hn[0], hn[1], hf[0], hf[1], 2), WOOD, wood);
    s.put(new Mask().line(hn[0], hn[1] + 1, hf[0], hf[1] + 1, 1), STEEL, { ring: "ink", shade: 0.2, light: 0.4 });
  } else if (pose === "work-chisel") {
    const end = beyond(en, hn, 3.5), dx = end[0] - hn[0], dy = end[1] - hn[1], n = Math.hypot(dx, dy) || 1;
    s.put(new Mask().line(hn[0], hn[1], end[0], end[1], 1), WOOD, wood);
    // Cylindrical wooden mallet head + steel chisel braced in the off hand.
    s.put(new Mask().line(end[0] - (dy / n) * 2.2, end[1] + (dx / n) * 2.2, end[0] + (dy / n) * 2.2, end[1] - (dx / n) * 2.2, 2), WOOD, { ring: "ink", shade: 0.35, light: 0.3, top: true });
    const tip = beyond(ef, hf, 4);
    s.put(new Mask().line(hf[0], hf[1], tip[0], tip[1], 1), STEEL, { ring: "ink", shade: 0.1, light: 0.4 });
  } else if (pose === "work-throw") {
    // Wet clay vessel rising slightly between the cupped hands.
    const cx = rnd((hn[0] + hf[0]) / 2), cy = Math.round((hn[1] + hf[1]) / 2);
    const h = frame === 2 ? 4 : frame === 1 ? 3 : 2;
    s.put(new Mask().rect(cx - 2, cy - h + 1, cx + 2, cy + 1), LEATHER, { ring: "ink", shade: 0.35, light: 0.3, top: true });
  } else if (pose === "play-strum") {
    // The strumming hand rests on the bowl's upper rim.
    const c = [hn[0] + Math.sign(hf[0] - hn[0]) * 0.5, hn[1] + 2.5] as const;
    const head = beyond(c as unknown as J, hf, 4);
    s.put(new Mask().line(c[0], c[1], head[0], head[1], 1), WOOD, { ring: "ink", shade: 0, light: 0.2 });
    s.px(rnd(head[0]), Math.round(head[1]), WOOD, 1);
    const rx = 2.4 + 1.6 * Math.abs(t.cos), bowl = new Mask();
    for (let y = -3; y <= 3; y++) bowl.span(Math.round(c[1]) + y, rnd(c[0] - rx * Math.sqrt(1 - (y / 4) ** 2)), rnd(c[0] + rx * Math.sqrt(1 - (y / 4) ** 2)));
    s.put(bowl, WOOD, { ring: "ink", shade: 0.35, light: 0.4, top: true, bottom: true });
    if (Math.abs(t.cos) > 0.4) s.px(rnd(c[0]), Math.round(c[1]) - 1, WOOD, 0);
  } else if (pose === "play-drum") {
    const x = rnd(body[0]), y = Math.round(body[1]);
    s.put(new Mask().rect(x - 3, y + 1, x + 3, y + 4), WOOD, { ring: "ink", shade: 0.35, light: 0.3, bottom: true, tone: (px, py, tn) => ((px + py) % 3 === 0 && tn > 1 ? 2 : tn) });
    s.put(new Mask().span(y, x - 3, x + 3).span(y + 1, x - 2, x + 2), WHITE, { ring: "ink", shade: 0.3 });
  } else if (pose === "play-flute") {
    const out = beyond(hf, hn, 5), lip = beyond(hn, hf, 1);
    s.put(new Mask().line(lip[0], lip[1], out[0], out[1], 1), WOOD, { ring: "ink", shade: 0, light: 0.3 });
  } else if (pose === "pray" && held === "beads") {
    const x = (hn[0] + hf[0]) / 2, y = Math.max(hn[1], hf[1]) + 1;
    dots([[x - 1, y], [x + 1, y], [x - 1, y + 1], [x + 1, y + 1], [x, y + 2]], WOOD, 2);
    s.px(rnd(x), Math.round(y) + 3, TRIM, 3);
  } else if (pose === "cense") {
    // The pot swings ahead of the hand on its chains, and smoke trails it.
    const swing = [-4, 0, 4, 0][frame & 3];
    const x = hn[0] + swing * (t.sx * t.sin + Math.abs(t.cos) * 0.7), y = hn[1] + 8 - Math.abs(swing) * 0.4;
    for (let i = 1; i < 7; i++) s.px(rnd(hn[0] + ((x - hn[0]) * i) / 7), Math.round(hn[1] + ((y - hn[1]) * i) / 7), METAL, 2);
    s.put(new Mask().glyph(rnd(x) - 1, Math.round(y) - 1, [".#.", "###", "###", ".#."]), METAL, { ring: "ink", shade: 0.35, light: 0.4, top: true });
    const back = -Math.sign(swing || 1);
    dots([[x + back, y - 2], [x + back * 2, y - 3 - (frame & 1)], [x + back * 2, y - 4 - (frame & 1)], [x + back * 3, y - 6]], WHITE, 3);
  }
}

/** A small flag on a pole from the back, above the head: the sashimono. */
function backFlag(s: Sheet, t: Turn, x: number, foot: number, head: number, flap = 0) {
  const back = rnd(x - t.sx * t.sin * 2.5), tip = back + Math.round(flap * 0.4);
  s.put(new Mask().line(tip, head, back, foot, 1), LEATHER, { ring: "ink", shade: 0, light: 0.2 });
  const flag = new Mask();
  const w = Math.max(1, Math.round(4 * Math.abs(t.cos))), dir = t.view === "side" ? -t.sx : 1;
  // The cloth streams out behind, most at the free bottom corner.
  for (let y = head + 1; y <= head + 7; y++) {
    const o = Math.round((flap * (y - head)) / 7);
    flag.span(y, (dir > 0 ? tip + 1 : tip - w) + o, (dir > 0 ? tip + w : tip - 1) + o);
  }
  s.put(flag, FLAG, { ring: "ink", shade: 0.2, light: 0.3, top: true });
}

// ------------------------------------------------------------- the facing

type Turn = { view: View; sx: 1 | -1; cos: number; sin: number };
const facings: [View, number, 1 | -1][] = [
  ["back", 180, 1], ["bq", 135, 1], ["side", 90, 1], ["q", 45, 1],
  ["front", 0, 1], ["q", 45, -1], ["side", 90, -1], ["bq", 135, -1],
];
function turnOf(face8: number): Turn {
  const [view, deg, sx] = facings[((face8 % 8) + 8) % 8];
  const r = (deg * Math.PI) / 180;
  return { view, sx, cos: Math.cos(r), sin: Math.sin(r) };
}
/** Halfway between a facing and the next, for the body mid-turn: the head has
 * already come round, the shoulders are on their way. */
function turnBetween(face8: number, sign: number): Turn {
  const signed = (f: number) => 180 - 45 * f;
  let deg = signed(face8 + sign * 0.5);
  deg = ((deg + 540) % 360) - 180;
  const sx: 1 | -1 = deg < 0 ? -1 : 1;
  const a = Math.abs(deg);
  const view: View = a < 22.5 ? "front" : a < 67.5 ? "q" : a < 112.5 ? "side" : a < 157.5 ? "bq" : "back";
  const r = (a * Math.PI) / 180;
  return { view, sx, cos: Math.cos(r), sin: Math.sin(r) };
}
/** Body space (figure's left, up, forward) to screen x, y and nearness. */
function project(t: Turn, p: J): J {
  const z = -p[0] * t.sx * t.sin + p[2] * t.cos;
  // The near side of a turned body sits a little lower on the screen: on a
  // diagonal or in profile the near foot stands a pixel below the far one.
  return [CX + p[0] * t.cos + p[2] * t.sx * t.sin, GY - p[1] + p[2] * t.cos * TILT + Math.max(0, -p[0] * t.sx * t.sin) * 0.3, z];
}

function exchangeHand(a: CharacterAppearance, near: number, held: boolean) {
  return a.hurt === "crutch" ? 0 : a.hurt === "sling" || a.hurt === "empty-sleeve" ? 1
    : held || a.hurt === "blind" || a.hurt === "stick" ? 1 - near : near;
}

/** Reins and handles end at the same projected joints that paint the fingers. */
export function projectedHands(a: CharacterAppearance, pose: CharacterPose, facing: number, frame: number, prop?: CarriedArt) {
  const t = turnOf(facing);
  const r = posed(dims(a), a, pose, frame, t.sx, prop);
  return r.arms.map((arm, i) => {
    const [x, y] = project(t, arm.end);
    return { x: Math.round(x - W / 2), y: Math.round(y - H), exchange: prop?.kind !== "both" && i === exchangeHand(a, r.near, !!prop) };
  });
}

// ---------------------------------------------------------------- the kit

type Kit = {
  g: CharacterAppearance["wearing"]["garment"];
  sleeves: "short" | "long" | "loose" | "none";
  /** Body-space row the garment stops at; undefined for none below the waist. */
  hem?: number;
  flare: number;
  legs: number;
  feet: CharacterAppearance["wearing"]["footwear"];
  guards: boolean;
  fishnet: boolean;
  belt: NonNullable<CharacterAppearance["wearing"]["belt"]>;
  motif: string;
  band: boolean;
  material?: Material;
  pattern?: CharacterAppearance["wearing"]["trimPattern"];
  /** -1 worn to 3 the finest; 0 ordinary. */
  quality: number;
  wideLegs: boolean;
  wrapped: boolean;
  sarong: boolean;
  /** What the sleeves are made of: the garment's cloth, or a cardigan's knit over it. */
  sleeve: number;
  silhouette: NonNullable<CharacterAppearance["wearing"]["silhouette"]>;
  breeches: boolean;
  jeans: boolean;
  trouserHem: boolean;
  shorts: boolean;
  /** A coat cut full: nipped at the waist, its skirts standing out to the knee. */
  skirted: boolean;
  cuffs: boolean;
  ruffles: boolean;
};

function kit(a: CharacterAppearance, d: Dims): Kit {
  const w = a.wearing;
  const g = w.garment;
  const bare = g === "none" || g === "loincloth";
  const leggings = w.leggings ?? "none";
  const sleeves = bare || g === "poncho" ? "none" : (w.sleeves ?? (g === "shirt" || g === "coat" || g === "robe" || g === "suit" ? "long" : "short"));
  const leg = d.cut;
  const knee = 2 + Math.round(leg * 0.45);
  const hems: Partial<Record<typeof g, [number, number]>> = {
    tunic: [2 + Math.round(leg * 0.55), 1],
    "long-tunic": [2 + Math.round(leg * 0.32), 1.5],
    skirt: [3, 2],
    robe: [3, 1],
    dress: [3, 2.5],
    coat: [knee, 1.5],
    wrap: [2 + Math.round(leg * 0.3), 1.5],
    "open-robe": [3, 1.5],
    gown: [0, 5],
  };
  let [hem, flare] = hems[g] ?? [undefined, 0];
  // Below the knee over stockings: the twentieth century's dress and skirt.
  const calf = w.hem === "calf" && (g === "dress" || g === "skirt");
  if (calf) [hem, flare] = [2 + Math.round(leg * 0.42), 1.5];
  if (leggings === "sarong" && hem === undefined) [hem, flare] = [2, 1];
  if (hem !== undefined) flare += w.cut === "full" ? 1 : w.cut === "fitted" ? -0.5 : 0;
  const silhouette = hem !== undefined && ["dress", "gown", "skirt"].includes(g) ? (w.silhouette ?? "none") : "none";
  // Hooped skirts sweep the ground.
  if (silhouette === "farthingale" || silhouette === "crinoline" || silhouette === "pannier") hem = 0;
  const skirted = g === "coat" && w.cut === "full";
  if (skirted) flare = 3;
  // A column of muslin from under the bust.
  if (silhouette === "empire") [hem, flare] = [1, 0.8];
  const outfit = [...(w.color + w.trim + g + w.belt)].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7);
  const named = w.motif ?? (g === "tee" ? "plain" : "auto");
  const cardigan = jacketSleeves(w);
  return {
    g,
    sleeves: cardigan ? "long" : sleeves,
    hem,
    flare,
    legs: g === "suit" ? TOP : leggings === "none" || leggings === "fishnet" ? SKIN : calf && leggings === "hose" ? LEG : LOWER,
    fishnet: leggings === "fishnet",
    feet: w.footwear ?? "shoes",
    guards: w.wrist === "sleeve-guards",
    belt: bare || g === "gown" || g === "poncho" || silhouette === "empire" || silhouette === "pannier" || (skirted && w.belt !== "sash") ? "none" : (w.belt ?? "leather"),
    motif: g === "wrap" || bare ? "plain" : named === "auto" ? ["plain", "placket", "band", "yoke", "stitch"][outfit % 5] : named,
    // Most hemmed garments carry a band at the hem, whatever their motif.
    band: (outfit >> 3) % 3 !== 0,
    material: w.material,
    pattern: w.trimPattern && w.trimPattern !== "none" ? w.trimPattern : undefined,
    quality: w.quality ?? 0,
    wideLegs: leggings === "wide",
    wrapped: leggings === "wrapped",
    sarong: leggings === "sarong",
    sleeve: cardigan ? VEST : TOP,
    silhouette,
    breeches: leggings === "breeches",
    jeans: leggings === "jeans",
    trouserHem: leggings === "trousers" || leggings === "jeans" || leggings === "wide",
    shorts: leggings === "shorts",
    skirted,
    cuffs: w.wrist === "cuffs",
    ruffles: w.wrist === "ruffles" || (w.wrist === "cuffs" && (w.quality ?? 0) >= 1),
  };
}


function palette(a: CharacterAppearance): Ramp[] {
  const w = a.wearing;
  const hat = w.headwear;
  const c = clothColours(w);
  const hatColor = c.hat;
  // Dyes a tenth richer than the record's swatch: at this size a muted cloth
  // reads as mud, and the ramp keeps the shadows honest.
  const vivid = (hex: string, k: number) => {
    const v = parseInt(hex.slice(1), 16),
      rgb = [v >> 16, (v >> 8) & 255, v & 255],
      l = 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2];
    return `#${rgb.map((c) => Math.round(Math.max(0, Math.min(255, l + (c - l) * k))).toString(16).padStart(2, "0")).join("")}`;
  };
  const dye = (hex: string, k = 1.1) => ramp(vivid(hex, k));
  const p: Ramp[] = new Array(MATS);
  p[SKIN] = ramp(a.skin, "skin");
  p[HAIR] = ramp(a.hairColor, "hair");
  p[TOP] = dye(c.top);
  p[LOWER] = dye(w.lowerColor);
  // Trim that sits too close to the cloth in value vanishes at this size:
  // push it lighter or darker until the band reads.
  const gap = luma(w.trim) - luma(w.color);
  p[TRIM] = dye(Math.abs(gap) >= 0.14 ? w.trim : mix(w.trim, gap >= 0 || luma(w.color) < 0.3 ? "#f4ecd8" : "#1e1a24", 0.45));
  p[INNER] = dye(c.inner);
  p[HAT] = dye(hatColor);
  p[CLOAK] = dye(w.cloakColor);
  p[LEATHER] = ramp("#5c3f2c");
  p[BOOT] = ramp("#3d2e27");
  p[METAL] = ramp("#d8b35a");
  p[WHITE] = flat("#f6f1e4", "#cfc8b8");
  p[SOLE] = ramp("#e2ddd2");
  // Lips as the portrait paints them: coloured on women, a shade line on men.
  const light = [1, 3, 5].reduce((sum, i) => sum + parseInt(a.skin.slice(i, i + 2), 16), 0) / 3;
  const female = a.physique?.sex === "female";
  p[LIP] = LIP_PAINT[w.makeup ?? ""] ? ramp(LIP_PAINT[w.makeup!])
    : ramp(mix(a.skin, light > 170 ? "#c4506a" : "#7a2e3c", female ? 0.6 : 0.42), "skin");
  p[IRIS] = flat(irisOf(a), mix(irisOf(a), "#231a2b", 0.4));
  p[BLUSH] = flat(w.makeup === "rouge" ? "#cf5560" : mix(a.record?.powder ?? flush(a.skin), a.skin, 0.25));
  p[EYE] = flat("#231a2b");
  p[GLASS] = ramp(hat === "visor" ? "#b8d8e8" : "#2c3440");
  p[STUBBLE] = ramp(mix(a.skin, a.hairColor, 0.4), "skin");
  // Stockings under a calf-length hem: skin seen through tan silk or rayon.
  p[LEG] = w.hem === "calf" && w.leggings === "hose" ? ramp(mix(a.skin, "#b08a6a", 0.4), "skin") : p[SKIN];
  p[SMEAR] = flat("#fff4d8");
  // A patch is whatever came to hand: duller, browner.
  p[PATCH] = ramp(mix(w.color, "#7a6a52", 0.5));
  const n = [...(w.color + w.trim)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 3);
  // Turkey red, indigo, ochre and green: the printed cottons of the trade.
  p[KERCHIEF] = dye(["#a8322e", "#2e4c8c", "#c08a2e", "#3a6a3a"][n % 4]);
  // Ornament in its own metal; marks in their ink or paint.
  const ad = a.adornment;
  p[ORN] = ramp({ gold: "#d9a441", silver: "#c8ccd4", copper: "#c07040", bone: "#e8dcc0", shell: "#f0e0d0", jet: "#34303c" }[ad?.metal ?? "gold"] ?? "#d9a441");
  p[MARK] = ramp(ad?.markColor ?? (ad?.markStyle === "paint" ? "#b8352c" : "#2a3550"));
  const pick = <T,>(list: readonly T[], salt: number) => list[(n + salt) % list.length];
  // Denim from raw indigo to stonewash, and black.
  if (w.leggings === "jeans") p[LOWER] = ramp(pick(["#3f5f8f", "#2f4468", "#6f8fb4", "#3f5f8f", "#2c2e38"], 4));
  // What a hair ornament is made of: tortoiseshell or gold combs, gold pins,
  // flowers, a gold net, a dyed ribbon.
  const ornament = w.hairOrnament;
  p[DECO] = ramp(
    ornament === "flower" ? pick(["#e8455e", "#f4f1e6", "#f5c53d", "#e889b6"], 1)
      : ornament === "ribbon" ? pick(["#c23a3a", "#2f5fae", "#e0a93a", "#3a8a5a"], 2)
      : ornament === "comb" ? ((w.quality ?? 0) >= 2 ? "#d9a441" : "#7a4626")
      : ornament === "feather" ? "#efe9dc"
      : "#d9a441",
  );
  // Plumes are white, black or dyed; a cockade is a pale rosette; a ribbon band is dark.
  p[PLUME] = ramp(c.plume);
  // Stitches that stand out from the band they are worked on; gold on fine cloth.
  p[ACCENT] = ramp((w.quality ?? 0) >= 2 ? "#e0bc5e" : luma(w.trim) > 0.45 ? "#2c2a44" : "#efe6d0");
  p[APRON] = w.apron === "leather" ? ramp("#7a5236") : w.apron === "striped" ? ramp("#3e5f9c") : ramp(c.apron);
  p[VEST] = dye(c.vest);
  p[SHAWL] = dye(c.shawl);
  // Ndyed wool for a toga, worked white for the candidate; a palla takes the shawl's dyes.
  p[DRAPE] = w.drape === "toga" || w.drape === "praetexta" ? ramp(c.drape) : dye(c.drape);
  p[PURPLE] = dye("#6e2348", 1.1);
  p[CLAY] = ramp("#a85a3a");
  // Black lacquer for a Japanese scabbard, pale wood for a kris, leather for the rest.
  p[SHEATH] = ramp(w.sidearm === "katana" ? "#2a2430" : w.sidearm === "kris" ? "#9a6a38" : "#4a3020");
  // Quilted armour is undyed cotton or linen; the rest is the metal or lacquer it was made of.
  p[ARMOUR] = ramp(w.armour === "quilted" ? "#d9cfb2" : w.armourColor ?? "#8e959c");
  p[SHIELD] = dye(w.shieldColor ?? "#8a6440", 1);
  p[STEEL] = ramp("#a4aab0");
  p[EMBLEM] = ramp(EMBLEMS[w.shieldMark ?? "none"] ?? "#e8dcc0");
  p[FLAG] = dye(w.backFlag ?? "#e8dcc0", 1);
  p[WOOD] = ramp("#9c6c3e");
  p[STRAW] = ramp("#d4b05c");
  p[LIQUID] = ramp("#9ccad6");
  p[BRASS] = ramp("#d8a640");
  p[CANDY] = ramp("#d8342c");
  p[BALLOON] = ramp("#f0c838");
  p[SKY] = ramp("#4a8ad8");
  p[FISH] = ramp("#f07a28");
  p[JUICE] = ramp("#4e2c1e");
  return p;
}

// ------------------------------------------------------------------ drawing

/** Frames drawn lying down: 1 on the front, -1 on the back. */
const LIE: Partial<Record<CharacterPose, readonly number[]>> = {
  sprawl: [0, 1, 1, 1], supine: [0, -1, -1, -1], getup: [1, 0, 0, 0], "getup-back": [-1, 0, 0, 0],
  roll: [0, 1, 2, -1],
};
export function drawCharacterG(
  ctx: CanvasRenderingContext2D,
  a: CharacterAppearance,
  direction: number,
  pose: CharacterPose,
  frame: number,
  prop?: CarriedArt,
  facing?: number,
  expression: RestingExpression = "neutral",
  turn = 0,
  condition = 0,
  gaze = 0,
) {
  const lie = LIE[pose]?.[frame] ?? 0;
  if (!lie) return drawUpright(ctx, a, direction, pose, frame, prop, facing, expression, turn, condition, gaze);
  // The figure is drawn standing and laid over a quarter turn. Facing east or west it falls along its facing, head
  // first when prone; facing north or south it lies across the view, back up when prone and face up when supine.
  const side = direction === 1 || direction === 3, way = direction === 3 ? -1 : 1;
  drawUpright(ctx, a, side ? direction : lie > 0 ? 0 : 2, pose, frame, prop, undefined, expression, 0, condition);
  const src = ctx.getImageData(0, 0, W, H), out = ctx.createImageData(W, H);
  // Half a turn: upside down about the middle of a tucked body.
  if (lie === 2) {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4, ny = 2 * GY - 26 - y;
        if (src.data[i + 3] && ny >= 0 && ny < H) out.data.set(src.data.subarray(i, i + 4), (ny * W + (W - 1 - x)) * 4);
      }
    return ctx.putImageData(out, 0, 0);
  }
  const head = side ? way * lie : 1, down = side ? way * lie : 1, half = side ? 5 : 8;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (!src.data[i + 3]) continue;
      const nx = Math.floor(CX + head * (GY - y - 19)), ny = Math.floor(GY - half + down * (x - CX));
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      out.data.set(src.data.subarray(i, i + 4), (ny * W + nx) * 4);
    }
  ctx.putImageData(out, 0, 0);
}
function drawUpright(
  ctx: CanvasRenderingContext2D,
  a: CharacterAppearance,
  direction: number,
  pose: CharacterPose,
  frame: number,
  prop?: CarriedArt,
  facing?: number,
  expression: RestingExpression = "neutral",
  turn = 0,
  condition = 0,
  gaze = 0,
) {
  ctx.clearRect(0, 0, W, H);
  const face8 = facing ?? [0, 2, 4, 6][direction & 3];
  // A turn in three beats. The scene passes the old facing on the first beat
  // and the new one on the second and third: the head leads into the new
  // facing, the shoulders are still halfway back toward the old one, then
  // the cloth settles.
  const t = Math.abs(turn) === 2 ? turnBetween(face8, -Math.sign(turn)) : turnOf(face8);
  const d = dims(a);
  const k = kit(a, d);
  const r = posed(d, a, pose, frame, t.sx, prop, condition);
  // The frame before, for what trails the body: head, hair and hem.
  const n = frameCount(pose);
  const prev = posed(d, a, pose, (frame + n - 1) % n, t.sx, prop, condition);
  // Loose sleeves belly out on a run.
  const flare = pose === "run" && k.sleeves === "loose" ? 1 : 0;
  const s = new Sheet();
  const P = (p: J) => project(t, p);
  const backView = t.view === "back" || t.view === "bq";

  // Pper-body rows are measured in body space and moved with the rig.
  const yOf = (y: number) => GY - y - r.rise;
  // Lean shears the torso from the hips; a pixel figure needs it overstated to read.
  const leanAt = (y: number) => (r.lean * 1.5 * (y - d.hip)) / Math.max(1, d.torso);
  // Lean carries the shoulders forward; tilt carries them over to one side.
  const centre = (y: number) => CX + leanAt(y) * t.sx * t.sin + ((r.tilt * (y - d.hip)) / Math.max(1, d.torso)) * t.cos;

  const top = d.shoulder,
    hip = d.hip;
  const width = (y: number) => {
    const f = y >= top - 1 ? d.shoulderW - (y >= top ? 1 : 0) : y >= hip + 2 ? lerp(d.waistW, d.shoulderW, (y - hip - 2) / Math.max(1, top - 1 - hip - 2)) : lerp(d.hipW, d.waistW, (y - hip) / 2);
    const dz = y >= top - 1 ? d.chestD - (y >= top ? 0.8 : 0) : y >= hip + 3 ? d.chestD : d.bellyD;
    return Math.hypot(f * t.cos, dz * t.sin);
  };

  // ---- the head box, which other parts need for hair and hoods
  const headShift = t.view === "side" ? t.sx : t.view === "q" ? t.sx * 0.5 : 0;
  const hx = CX + headShift + r.lean * t.sx * t.sin * 1.9 + r.tilt * t.cos;
  // A turn leads with the head: it faces the new way a beat before the body.
  const ht = Math.abs(turn) === 3 ? turnOf(face8 + Math.sign(turn)) : turnOf(face8 + r.look * t.sx);
  const headArgs: Head = {
    s,
    a,
    view: ht.view,
    sx: ht.sx,
    x0: rnd(hx - 6.5),
    y0: 0,
    expression,
    blink: r.blink,
    shoulder: yOf(d.shoulder),
    child: d.child,
    shoulderW: d.shoulderW,
    bodyC: 6.5 - (t.view === "side" || t.view === "q" ? headShift : 0),
    lag: prev.rise - r.rise + r.lift,
    drift: 0,
    face: plainFace(r.face),
    gaze,
  };
  // The head sinks with the body and rises a frame late, so a step lands.
  const headRise = Math.min(r.rise, prev.rise);
  // Seen head-on, leaning toward or away from the viewer shows as the head
  // dropping or lifting against the shoulders.
  const foreshorten = Math.round(r.lean * 0.5 * Math.abs(t.cos));
  headArgs.y0 = GY - (d.shoulder + 1) - headRise - (headSpans(headArgs).length - 1) + r.nod + foreshorten;

  // ---- motion lines first, so the body covers all but the trail
  if (r.smear) smears(s, t, r, prev);

  // ---- cloak behind everything but the far side of the face
  // How far loose cloth's free end has swung: trailing as the body travels,
  // swinging with the last frame's stride.
  const settle = Math.abs(turn) === 1 ? Math.sign(turn) * t.cos : 0;
  const drift = (f: number) => f * ((r.moving ? -t.sx * t.sin * (pose === "run" ? 2 : 1.2) : 0) + prev.sway * t.cos - settle);
  // Hair and a cloak swing wider than a sash end.
  const loose = (f: number) => drift(f * 1.6);
  headArgs.drift = loose(1);

  const cloakMask = a.wearing.cloak ? cloak(t, d, yOf, centre, loose) : undefined;
  const behind = (z: number) => z < -1.2;
  const arms = sidearmAt(d, a.wearing.sidearm, r, prev, pose === "run");
  // A guard's pole in the working hand, a shield on the other forearm.
  const carried = prop && upright(prop) && !r.tool && !tooled.has(pose) ? prop.sprite.slice(5) : undefined;
  const shoulderLoad = shouldered(carried) ? carried : undefined;
  const held = shoulderLoad ? undefined : carried ?? ((prop?.sprite === "icon:walking-cane" && !r.tool && !tooled.has(pose)) || r.cane ? "walking-cane" : undefined);
  const poleHand = P(r.arms[r.near].end);
  const crutchAt = r.crutch ? P(r.arms[1].end) : undefined;
  const work = tooled.has(pose)
    ? [t, pose, frame & 3, [r.near, 1 - r.near].map((i) => P(r.arms[i].end)), [r.near, 1 - r.near].map((i) => P(r.arms[i].mid)),
      P([0, d.shoulder - 7.6 + r.rise, 3.8 + r.lean * 0.6]), prop?.sprite.slice(5)] as Rest<typeof implement>
    : undefined;
  const workBehind = work && Math.max(work[3][0][2], work[3][1][2]) < -1.2;
  // What is held up in the hand goes over the arms and face; what the hands work on, under them.
  const workOver = work && !workBehind && /^(work-write|work-pour|work-hammer|work-saw|work-crank|work-scrape|work-chisel|work-throw|play-strum|play-flute|cense|pray)$/.test(pose);
  const shieldKind = a.wearing.shield && a.wearing.shield !== "none" && !d.child ? a.wearing.shield : undefined;
  const offArm = r.arms[1 - r.near];
  const shieldAt = [P(offArm.mid), P(offArm.end)] as const;
  const flagFrom = a.wearing.backFlag && !d.child ? [centre(d.shoulder), yOf(d.shoulder - 3), yOf(d.shoulder + 26)] as const : undefined;
  const kitName = prop?.sprite.startsWith("icon:") ? prop.sprite.slice(5) : "";
  const kitAt = SETS_DOWN.has(kitName) && /^work-/.test(pose) ? "front" : BORNE[kitName];
  const kitOver = kitAt === "back" ? backView : !backView;
  const kitArgs = kitAt ? [t, kitName, centre(d.shoulder), yOf(d.shoulder), yOf(d.hip), pose, frame, r.arms.map((arm) => P(arm.end))] as Rest<typeof borne> : undefined;
  const carrying = a.wearing.infant;
  const bowDrawn = prop?.kind === "bow" && pose === "draw";
  const levelled = pose === "draw" && r.tool && /^icon:(crossbow|musket|rifle|blowgun)$/.exec(prop?.sprite ?? "")?.[1];
  const loose_ = prop && !held && !shoulderLoad && !kitAt && !work && !(pose === "spear-throw" && (frame & 3) >= 2);

  // The B and C art, drawn with the doll's kit around it.
  const vest = a.wearing.waistcoat;
  const vested = vest && vest !== "none" && !a.wearing.shroud && !(k.g === "coat" && a.wearing.front === "closed") && k.g !== "poncho";
  const trial = dollStyle !== "a" ? hybridFigure(a, dollStyle === "c") : undefined;
  if (trial) {
    const limb = (l: Limb) => ({ root: P(l.root), mid: P(l.mid), end: P(l.end) });
    const colours = palette(a);
    const layer = (draw: (s: Sheet) => void) => {
      const sheet = new Sheet(), out = new Uint8ClampedArray(W * H * 4);
      draw(sheet);
      sheet.resolve(colours, out);
      return out;
    };
    const ownHead = !trial.head;
    const w = a.wearing;
    const figOn = (sheet: Sheet): Figure => ({ s: sheet, cos: t.cos, sin: t.sin, sx: t.sx, yOf, centre, hip: d.hip, shoulder: d.shoulder, leg: d.cut,
      shoulderW: d.shoulderW, waistW: d.waistW, bellyD: d.bellyD, chestD: d.chestD, drift });
    const under = layer((sheet) => {
      if (r.smear) smears(sheet, t, r, prev);
      if (cloakMask && !backView) sheet.put(cloakMask, CLOAK, { shade: 0.4, bottom: true, dark: 1 });
      arms.forEach((h, i) => drawSidearm(sheet, t, w.sidearm!, h, i > 0, "back"));
      if (held && behind(poleHand[2])) pole(sheet, held, poleHand, held === "walking-cane" ? 0 : drift(2.4), prev.rise - r.rise);
      if (crutchAt && behind(crutchAt[2])) crutch(sheet, t, r);
      if (work && workBehind) implement(sheet, ...work);
      if (shieldKind && behind(shieldAt[1][2])) shield(sheet, t, shieldKind, shieldAt[0], shieldAt[1], w.shieldMark);
      if (flagFrom && !backView) backFlag(sheet, t, ...flagFrom, drift(1.5));
      if (kitArgs && !kitOver) borne(sheet, ...kitArgs);
      if (a.hurt === "trolley" && r.seated) board(sheet, t, d);
      if (a.hurt === "wheelchair" && r.seated) wheelchair(sheet, t, d, r, false);
      if (carrying) infant(figOn(sheet), backView ? "under" : "behind", w.infantMood, w.infantCarry);
      if ((w.bag === "creel" || w.bag === "backpack") && !carrying) creel(figOn(sheet), "behind", w.bag);
    });
    // Over the body and under the near arms: what hangs from the shoulders or is held low.
    const mid = layer((sheet) => {
      const fig = figOn(sheet);
      if (vested) waistcoat(sheet, k, t, d, yOf, centre, width, vest);
      arms.forEach((h, i) => drawSidearm(sheet, t, w.sidearm!, h, i > 0, "front"));
      if (held && !behind(poleHand[2])) pole(sheet, held, poleHand, held === "walking-cane" ? 0 : drift(2.4), prev.rise - r.rise);
      if (work && !workBehind && !workOver) implement(sheet, ...work);
      if (flagFrom && backView) backFlag(sheet, t, ...flagFrom, drift(1.5));
      if (kitArgs && kitOver && kitAt === "back") borne(sheet, ...kitArgs);
      if (w.kataginu) kataginu(sheet, t, d, yOf, centre);
      if (w.mantle) mantle(sheet, t, d, yOf, centre, drift);
      if (w.drape && w.drape !== "none") toga(fig, w.drape);
      else if (w.shawl && w.shawl !== "none") shawl(fig, w.shawl, ["step", "strip", "chevron"].includes(w.trimPattern ?? ""));
      else if (w.shoulderCloth && !w.cloak) shoulderCloth(fig);
      if (cloakMask && backView) cloakBack(sheet, cloakMask, yOf(d.shoulder) + 3);
      // From the front a cloak lies over the shoulders and falls past the arms, pinned at the throat.
      else if (cloakMask) {
        const top = yOf(d.shoulder), c = rnd(centre(d.shoulder)), front = new Mask();
        for (let y = top; y < H; y++) {
          let x0 = -1, x1 = -1;
          for (let x = 0; x < W; x++) if (cloakMask.has(x, y)) (x0 = x0 < 0 ? x : x0), (x1 = x);
          if (x0 < 0) continue;
          for (let x = x0; x <= x1; x++)
            if ((y - top < 3 && Math.abs(x - c) > 1 + (y - top)) || (t.cos > 0.5 && (x - x0 < 2 || x1 - x < 2)) || (t.cos <= 0.5 && x === (t.sx > 0 ? x0 : x1)))
              front.set(x, y);
        }
        sheet.put(front, CLOAK, { shade: 0.35, light: 0.25, top: true, bottom: true });
        sheet.px(c, top + 1, METAL, 4);
      }
      if (carrying) infant(fig, backView ? "behind" : "over", w.infantMood, w.infantCarry);
      if ((w.bag === "creel" || w.bag === "backpack") && !carrying) creel(fig, "over", w.bag);
    });
    // Over everything: jewellery, neckwear, a bag, dressings, and what is held up or borne in front.
    const over = layer((sheet) => {
      const fig = figOn(sheet);
      if (shoulderLoad) shoulderPole(sheet, t, shoulderLoad, centre(d.shoulder), yOf(d.shoulder) - 1, poleHand[0] >= CX ? 1 : -1, true, drift(1.4), prev.rise - r.rise);
      if (shieldKind && !behind(shieldAt[1][2])) shield(sheet, t, shieldKind, shieldAt[0], shieldAt[1], w.shieldMark);
      if (w.headLoad && w.headLoad !== "none") headLoad(sheet, w.headLoad, headArgs.x0, headArgs.y0);
      if (carrying && backView) infant(fig, "over", w.infantMood, w.infantCarry);
      if (kitArgs && kitOver && kitAt === "front") borne(sheet, ...kitArgs);
      if (crutchAt && !behind(crutchAt[2])) crutch(sheet, t, r);
      if (a.hurt === "wheelchair" && r.seated) wheelchair(sheet, t, d, r, true);
      if (workOver) implement(sheet, ...work!);
      if (w.necklace) necklace(sheet, t, d, yOf, centre, w.neckStyle === "chain" || w.neckStyle === "pendant" || w.neckStyle === "torc");
      if (w.bag === "purse" || w.bag === "satchel") bag(fig, w.bag);
      if (w.neckwear && w.neckwear !== "none" && !["hood", "headscarf", "veil"].includes(w.headwear)) neckwear(fig, w.neckwear);
      if (w.wrist === "bangles") bangles(fig, r.arms.map((arm) => project(t, arm.end)).map(([x, y]) => [x, y] as const));
      if (a.hurt === "splint" && !behind(P(r.legs[0].mid)[2])) splint(sheet, t, r.legs[0]);
      if (a.hurt) dressing(sheet, t, r, a.hurt, behind);
    });
    // The doll's hat and hair ornament, fitted to the C head: its face is two rows lower and as wide as a broad
    // skull, and a hat that sits on the crown rides two rows higher, clear of the brow.
    const hat = trial.hat ? layer((sheet) => {
      const top = roundEven(yOf(d.shoulder)) - 11 - roundEven(headRise - r.rise) + roundEven(r.nod) - (hatHides.top.has(w.headwear) ? 2 : 0) + (d.child ? 1 : 0);
      const visor = w.headwear === "visor";
      sheet.keepAfter(drawHead({ ...headArgs, s: sheet,
        a: { ...a, head: "broad", face: a.face && { ...a.face, chin: "average" }, wearing: visor ? { ...a.wearing, headwear: "none" } : a.wearing },
        view: ht.view, sx: ht.sx, x0: roundEven(hx) - 7, y0: top }));
      // The bubble clears the C head and its hair.
      if (visor) {
        const ring = new Mask(), cx = roundEven(hx) - 0.5, cy = top + 6;
        for (let i = 0; i < 96; i++) ring.set(Math.round(cx + Math.cos((i / 48) * Math.PI) * 11), Math.round(cy + Math.sin((i / 48) * Math.PI) * 11));
        sheet.put(ring, GLASS, { ring: "none", shade: 0, light: 0 });
        sheet.px(Math.round(cx) - 6, cy - 8, WHITE, 3);
        sheet.px(Math.round(cx) - 7, cy - 7, WHITE, 3);
      }
    }) : undefined;
    drawHybrid(ctx, a, trial, {
      view: t.view, sx: t.sx, headTurn: ht, gaze, drift: headArgs.drift, rise: r.rise, prevRise: prev.rise, headRise, nod: r.nod, near: r.near, sway: r.sway, blink: r.blink, face: r.face, mood: expression,
      arms: r.arms.map(limb), legs: r.legs.map(limb), shoulderY: yOf(d.shoulder), hipY: yOf(d.hip), groundY: yOf(0), cTop: centre(d.shoulder), cHip: centre(d.hip), hx, wide: d.wide, small: d.child,
      feet: r.legs.map((leg, i) => layer((sheet) => drawFoot(sheet, t, leg, k, Number(i !== r.near), true))),
      palmIndex: exchangeHand(a, r.near, !!prop),
      palm: (pose === "pay" || pose === "give" || pose === "receive") && (frame === 1 || frame === 2) ? pose : undefined,
      crossed: pose === "fold-arms" ? 1 : pose === "shiver" ? 2 : 0,
      folded: r.seated || pose === "kneel",
      grip: [0, 1].map((i) => !!(r.tool || work || (crutchAt && i === 1) || (prop && !bowDrawn && (i === r.near || prop.kind === "both")))),
    }, ownHead ? layer((sheet) => drawHead({ ...headArgs, s: sheet })) : undefined,
    ownHead && !backView ? layer((sheet) => hairBehind({ ...headArgs, s: sheet })) : undefined, over, under, mid, hat);
    if (bowDrawn) drawBow(ctx, t, r, frame & 3);
    else if (levelled) drawLevelled(ctx, t, r, levelled);
    else if (loose_) drawProp(ctx, prop, t, r, d);
    if (held && /umbrella|banana-leaf/.test(held)) canopy(ctx, held, poleHand, headArgs.x0 + 6.5, headArgs.y0, t.view === "side" ? t.sx : 0, behind(poleHand[2]));
    return;
  }
  // Its inside, in the body's shadow: a step darker, or pale cloth reads as an outline.
  if (cloakMask && !backView) s.put(cloakMask, CLOAK, { shade: 0.4, bottom: true, dark: 1 });
  if (!backView) hairBehind(headArgs);

  // ---- limbs, far to near
  const legParts = r.legs.map((leg, i) => ({ leg, i, z: P(leg.end)[2] + P(leg.mid)[2] }));
  legParts.sort((p, q) => p.z - q.z);
  const armParts = r.arms.map((arm, i) => ({ arm, i, z: P(arm.end)[2] + P(arm.mid)[2] * 0.5, shoulder: P(arm.root)[2] }));
  const deep = t.view === "side" || t.view === "q" || t.view === "bq";

  // Arms go by depth in every view: facing away, a hand held forward is
  // behind the body, and the far arm of a diagonal is half hidden by it.
  // A sidearm's scabbard behind the body, where it hangs on the far side or out behind.
  arms.forEach((h, i) => drawSidearm(s, t, a.wearing.sidearm!, h, i > 0, "back"));
  const empty = (i: number) => a.hurt === "empty-sleeve" && i === 0;
  for (const { arm, z, i } of armParts) if (behind(z)) drawArm(s, t, arm, k, deep ? 1 : 0, empty(i), flare);
  if (held && behind(poleHand[2])) pole(s, held, poleHand, held === "walking-cane" ? 0 : drift(2.4), prev.rise - r.rise);
  if (crutchAt && behind(crutchAt[2])) crutch(s, t, r);
  if (work && workBehind) implement(s, ...work);
  if (shieldKind && behind(shieldAt[1][2])) shield(s, t, shieldKind, shieldAt[0], shieldAt[1], a.wearing.shieldMark);
  if (flagFrom && t.view !== "back" && t.view !== "bq") backFlag(s, t, ...flagFrom, drift(1.5));
  if (kitArgs && !kitOver) borne(s, ...kitArgs);
  if (a.hurt === "trolley" && r.seated) board(s, t, d);
  if (a.hurt === "wheelchair" && r.seated) wheelchair(s, t, d, r, false);
  legParts.forEach(({ leg, i }, n) => drawLeg(s, t, leg, k, deep && n === 0 ? 1 : 0, a.hurt === "peg" && i === 0));

  // ---- the garment: torso and anything hanging below it, as one silhouette
  const body = new Mask();
  for (let y = hip; y <= top; y++) {
    const c = centre(y),
      w = width(y);
    body.span(yOf(y), rnd(c - w + 0.5), rnd(c + w - 0.5));
  }
  const hem = r.seated && k.hem !== undefined ? Math.max(k.hem, hip - 3) : k.hem;
  if (hem !== undefined) {
    const legX = (y: number, rig: Rig) =>
      rig.legs.flatMap((leg) => {
        const pts = [leg.root, leg.mid, leg.end].map(P);
        for (let i = 0; i < 2; i++) {
          const [x0, y0] = pts[i],
            [x1, y1] = pts[i + 1];
          if ((y - y0) * (y - y1) <= 0 && y1 !== y0) return [x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)];
        }
        return [];
      });
    for (let y = hip - 1; y >= hem; y--) {
      const f = (hip - y) / Math.max(1, hip - hem);
      const sy = yOf(y);
      const sil = k.silhouette;
      // A cone straight from the waist, a dome, or a plain skirt bunched up behind.
      // Side hoops stand straight out from the hip and hang flat front and back.
      const out = sil === "farthingale" ? (k.flare + 3) * f : sil === "crinoline" ? (k.flare + 5) * Math.sqrt(f)
        : sil === "pannier" ? (k.flare + 2) * Math.min(1, f * 5) : k.skirted ? k.flare * Math.sqrt(f) : k.flare * f * f * (sil === "bustle" ? 0.4 : 1);
      const base = d.hipW + out;
      const deep = d.bellyD + (sil === "pannier" ? 1 + f : sil === "none" || sil === "bustle" ? k.flare * 0.6 * f : out * 0.75);
      const c = centre(hip);
      // A skirt seen head-on swings to the side a frame after the step.
      const swing = prev.sway * t.cos * f;
      let x0 = c + swing - Math.hypot(base * t.cos, deep * t.sin),
        x1 = c + swing + Math.hypot(base * t.cos, deep * t.sin);
      if (sil === "bustle") {
        // Puffed out just under the waist, then falling in a train behind.
        const bump = t.sx * t.sin * (f < 0.2 ? 5 + f * 8 : 6.6 - (f - 0.2) * 6);
        if (bump < 0) x0 += bump;
        else x1 += bump;
      }
      // The bottom of the hem follows where the legs were a frame ago.
      for (const x of legX(Math.min(sy, GY - 1), y <= hem + 1 ? prev : r)) {
        x0 = Math.min(x0, x - 1.2);
        x1 = Math.max(x1, x + 1.2);
      }
      body.span(Math.min(sy, GY - (k.g === "gown" ? 0 : 1)), rnd(x0 + 0.5), rnd(x1 - 0.5));
    }
  }
  // A shirt hangs one row past the hip.
  if (k.g === "tee" || k.g === "shirt" || k.g === "suit") {
    const c = centre(hip),
      w = Math.hypot(d.hipW * t.cos, d.bellyD * t.sin);
    body.span(yOf(hip - 1), rnd(c - w + 0.5), rnd(c + w - 0.5));
  }
  const bare = k.g === "none" || k.g === "loincloth";
  if (hem !== undefined && !bare) {
    // Hide is cut into a fringe at the hem; worn cloth frays ragged.
    let last = -1;
    for (let y = 0; y < GY; y++) for (let x = 0; x < W; x++) if (body.has(x, y)) last = y;
    for (let x = 0; x < W; x++) {
      if (!body.has(x, last)) continue;
      if ((k.material === "hide" || k.material === "fur") && x % 2 === 0 && last + 1 < GY) body.set(x, last + 1);
      else if (k.quality < 0 && x % 3 === 0) body.clear(x, last);
    }
  }
  const fig: Figure = { s, cos: t.cos, sin: t.sin, sx: t.sx, yOf, centre, hip: d.hip, shoulder: d.shoulder, leg: d.cut,
    shoulderW: d.shoulderW, waistW: d.waistW, bellyD: d.bellyD, chestD: d.chestD, drift };
  if (carrying && !backView) infant(fig, "behind", a.wearing.infantMood, a.wearing.infantCarry);
  if (carrying && backView) infant(fig, "under", a.wearing.infantMood, a.wearing.infantCarry);
  if ((a.wearing.bag === "creel" || a.wearing.bag === "backpack") && !carrying) creel(fig, "behind", a.wearing.bag);
  const { zone, tone } = garment(k, d, t, yOf, centre, hem, bare, s.key);
  s.put(body, TOP, { zone, tone, shade: 0.34, light: fabricLight[k.material ?? "cotton"], top: true, bottom: hem !== undefined });
  if (hem !== undefined) hemDetail(s, a, t, yOf(hem), centre(hip));
  const armour = a.wearing.armour;
  if (armour && armour !== "none") {
    // Over the torso, and down over the hips for mail and lamellar.
    const low = yOf(hip - (armour === "mail" || armour === "lamellar" ? 3 : armour === "quilted" ? 2 : 0));
    const plate = new Mask();
    for (let y = yOf(top); y <= low; y++) for (let x = 0; x < W; x++) if (body.has(x, y)) plate.set(x, y);
    const ridge = rnd(centre(top - 2) + (t.view === "q" ? t.sx : 0));
    s.put(plate, ARMOUR, {
      ring: "ink",
      shade: 0.35,
      light: armour === "cuirass" ? 0.45 : 0.25,
      top: true,
      bottom: true,
      tone: (x, y, tn) =>
        tn < 3 ? tn
        : armour === "mail" ? ((x + y) % 2 === 0 ? 2 : tn)
        : armour === "lamellar" ? ((y - low) % 2 === 0 || x % 2 === 0 && (y - low) % 4 === 1 ? 2 : tn)
        : armour === "quilted" ? (x % 2 === 0 ? 2 : tn)
        : t.cos > 0.3 && x === ridge ? 4 : tn,
    });
  }
  belt(s, k, t, d, yOf, centre, width, drift);
  if (vested) waistcoat(s, k, t, d, yOf, centre, width, vest);
  if (k.g === "loincloth" || (bare && k.legs === SKIN)) loincloth(s, k, t, d, yOf, centre);
  if (a.wearing.necklace) necklace(s, t, d, yOf, centre, a.wearing.neckStyle === "chain" || a.wearing.neckStyle === "pendant" || a.wearing.neckStyle === "torc");
  const w = a.wearing;
  if (w.apron && w.apron !== "none" && !bare) apron(fig, w.apron);
  if (w.bag === "purse" || w.bag === "satchel") bag(fig, w.bag);
  // A watch chain looped from the middle button to the waistcoat pocket.
  if ((k.g === "suit" || (vested && vest !== "cardigan" && vest !== "jacket")) && t.cos > 0.3) {
    const y = yOf(hip + 3), c = centre(hip + 3), side = s.key;
    [[1, 0], [2, 1], [3, 1], [4, 0]].forEach(([dx, dy], i) => s.px(rnd(c + side * dx * t.cos), y + dy, METAL, i === 0 || i === 3 ? 3 : 4));
  }

  arms.forEach((h, i) => drawSidearm(s, t, a.wearing.sidearm!, h, i > 0, "front"));
  if (held && !behind(poleHand[2])) pole(s, held, poleHand, held === "walking-cane" ? 0 : drift(2.4), prev.rise - r.rise);
  if (a.hurt === "splint" && !behind(P(r.legs[0].mid)[2])) splint(s, t, r.legs[0]);
  if (work && !workBehind && !workOver) implement(s, ...work);

  // ---- near arms, then what goes over them
  for (const { arm, z, shoulder, i } of armParts)
    if (!behind(z) && arm.end[1] <= d.shoulder + 1) drawArm(s, t, arm, k, 0, empty(i), flare);
    // Hands held in front of a body seen from behind: the upper arm still shows.
    else if (behind(z) && !behind(shoulder)) drawArm(s, t, arm, k, 0, true);
  if (shieldKind && !behind(shieldAt[1][2])) shield(s, t, shieldKind, shieldAt[0], shieldAt[1], a.wearing.shieldMark);
  if (flagFrom && (t.view === "back" || t.view === "bq")) backFlag(s, t, ...flagFrom, drift(1.5));
  if (shoulderLoad) shoulderPole(s, t, shoulderLoad, centre(d.shoulder), yOf(d.shoulder) - 1, poleHand[0] >= CX ? 1 : -1, true, drift(1.4), prev.rise - r.rise);
  // A back frame seen from behind goes over the coat but under the head.
  if (kitArgs && kitOver && kitAt === "back") borne(s, ...kitArgs);
  if (k.g === "poncho") poncho(s, t, d, yOf, centre, a);
  if (a.wearing.kataginu) kataginu(s, t, d, yOf, centre);
  if (a.wearing.mantle) mantle(s, t, d, yOf, centre, drift);
  else if (k.pattern === "cloud") cloudCollar(s, t, d, yOf, centre);
  if (w.drape && w.drape !== "none") toga(fig, w.drape);
  else if (w.shawl && w.shawl !== "none") shawl(fig, w.shawl, ["step", "strip", "chevron"].includes(w.trimPattern ?? ""));
  else if (w.shoulderCloth && !a.wearing.cloak) shoulderCloth(fig);
  if (w.hood === "down" && w.headwear !== "hood") hoodDown(fig, k.g === "shirt" || k.g === "tee");
  if (cloakMask && backView) cloakBack(s, cloakMask, yOf(d.shoulder) + 3);
  if (carrying && backView) infant(fig, "behind", a.wearing.infantMood, a.wearing.infantCarry);
  if (carrying && !backView) infant(fig, "over", a.wearing.infantMood, a.wearing.infantCarry);
  if ((w.bag === "creel" || w.bag === "backpack") && !carrying) creel(fig, "over", w.bag);

  if (w.shroud) shroud(s, t, d, yOf, centre, w.mask === "grille");

  // ---- the head, then anything raised above it
  drawHead(headArgs);
  if (w.headLoad && w.headLoad !== "none") headLoad(s, w.headLoad, headArgs.x0, headArgs.y0);
  if (carrying && backView) infant(fig, "over", a.wearing.infantMood, a.wearing.infantCarry);
  if (w.neckwear && w.neckwear !== "none" && !["hood", "headscarf", "veil"].includes(w.headwear) && !w.shroud) neckwear(fig, w.neckwear);
  // Slung in front, it hangs over the coat and the tie; the hanging arms come after.
  if (kitArgs && kitOver && kitAt === "front") borne(s, ...kitArgs);
  // Nder a street wrap the arms hold it shut from inside.
  if (!w.shroud) for (const { arm, z, i } of armParts) if (!behind(z) && arm.end[1] > d.shoulder + 1) drawArm(s, t, arm, k, 0, empty(i), flare);
  if (crutchAt && !behind(crutchAt[2])) crutch(s, t, r);
  if (a.hurt === "wheelchair" && r.seated) wheelchair(s, t, d, r, true);
  if (a.hurt) dressing(s, t, r, a.hurt, behind);
  if (w.wrist === "bangles") bangles(fig, r.arms.map((arm) => project(t, arm.end)).map(([x, y]) => [x, y] as const));
  if (w.handwork === "distaff" && !prop && !w.shroud) distaff(s, t, r, d);
  if (workOver) implement(s, ...work!);

  const image = ctx.getImageData(0, 0, W, H);
  s.resolve(palette(a), image.data);
  ctx.putImageData(image, 0, 0);
  // A thrown spear has left the hand.
  if (bowDrawn) drawBow(ctx, t, r, frame & 3);
  else if (levelled) drawLevelled(ctx, t, r, levelled);
  else if (loose_) drawProp(ctx, prop, t, r, d);
  if (held && /umbrella|banana-leaf/.test(held)) canopy(ctx, held, poleHand, headArgs.x0 + 6.5, headArgs.y0, t.view === "side" ? t.sx : 0, behind(poleHand[2]));
}

/** A cloak seen from behind: two folds hanging from the shoulder blades, or the back is one flat slab. */
function cloakBack(s: Sheet, cloakMask: Mask, top: number) {
  s.put(cloakMask, CLOAK, {
    shade: 0.4,
    light: 0.2,
    bottom: true,
    tone: (x, y, tone) => {
      if (tone < 3 || y < top) return tone;
      let x0 = x, x1 = x;
      while (cloakMask.has(x0 - 1, y)) x0--;
      while (cloakMask.has(x1 + 1, y)) x1++;
      const w = x1 - x0;
      return w >= 6 && (x - x0 === Math.round(w * 0.3) || x - x0 === Math.round(w * 0.68)) ? 2 : tone;
    },
  });
}

/** An umbrella or a leaf held over the head: the shaft from the fist, the
 * canopy clear of the crown and tipped into the rain when walking side on. */
function canopy(ctx: CanvasRenderingContext2D, kind: string, hand: J, headX: number, headTop: number, ahead: number, hidden: boolean) {
  const px = (c: string, x: number, y: number, w = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, 1); };
  const hx = Math.round(hand[0]), hy = Math.round(hand[1]);
  // Clear of the tallest hat, not just the head.
  const band = ctx.getImageData(Math.round(headX) - 6, 0, 13, headTop + 1).data;
  for (let y = 0; y <= headTop; y++)
    if ([...Array(13).keys()].some((i) => band[(y * 13 + i) * 4 + 3] > 0)) {
      headTop = y;
      break;
    }
  if (kind === "banana-leaf") {
    // Flat over the head, the far end drooping, held up by its stalk.
    const cx = Math.round(headX + ahead * 2), y = headTop - 5, end = ahead || (hx >= headX ? 1 : -1);
    if (!hidden) for (let j = hy; j > y + 2; j--) px("#5a7a2e", hx + Math.round(((cx - hx) * (hy - j)) / (hy - y)), j);
    for (let i = -10; i <= 10; i++) {
      // Arched over the head, the far end drooping past the shoulder.
      const a = Math.abs(i), lift = a < 4 ? 0 : a < 8 ? 1 : 2, droop = i * end > 6 ? i * end - 6 : 0;
      const top = y + lift + droop, thick = a < 7 ? 3 : 2;
      px("#2e5a26", cx + i, top - 1);
      for (let k = 0; k < thick; k++) px(k === 0 ? "#6aa84a" : (i + k) % 3 ? "#4a8a3a" : "#3e7a32", cx + i, top + k);
      px("#2e5a26", cx + i, top + thick);
    }
    for (let i = -8; i <= 8; i++) px("#b8dc8a", cx + i, y + 1 + (Math.abs(i) < 4 ? 0 : Math.abs(i) < 8 ? 1 : 2) + (i * end > 6 ? i * end - 6 : 0));
    return;
  }
  const paper = kind === "paper-umbrella";
  const [body, lit, rim, shaft] = paper ? ["#c0703a", "#e09a5a", "#8a4a26", "#a8884a"] : ["#33333c", "#50505c", "#1e1e26", "#4a3a2a"];
  const cx = Math.round(headX + (hx - headX) * 0.35 + ahead * 2), top = headTop - 10;
  if (!hidden) for (let j = hy + 3; j > top + 5; j--) px(shaft, hx + Math.round(((cx - hx) * (hy + 3 - j)) / (hy + 3 - top - 5)), j);
  px(paper ? "#5a3a1e" : "#2a2a30", cx, top - 1);
  [2, 5, 8, 10, 11, 12].forEach((half, r) => {
    px(r === 5 ? rim : body, cx - half, top + r, half * 2 + 1);
    if (r && r < 4) px(lit, cx - half + 1, top + r, Math.max(2, half - 3));
  });
  // A paper umbrella shows its spokes; a cloth one hangs in points at the ribs.
  if (paper) for (let k = -10; k <= 10; k += 4) px("#8a4a26", cx + k, top + 4);
  else for (const k of [-12, -7, -2, 3, 8]) px(rim, cx + k, top + 6, 2);
}

/** A gun, a crossbow or a blowgun along the line of aim, drawn as a few
 * strokes: the icons are drawn on the diagonal and do not turn cleanly. */
function drawLevelled(ctx: CanvasRenderingContext2D, t: Turn, r: Rig, kind: string) {
  const hand = r.arms[r.near].end, n = len(r.tool!) || 1;
  const dir: J = [r.tool![0] / n, r.tool![1] / n, r.tool![2] / n];
  const at = (k: number): J => [hand[0] + dir[0] * k, hand[1] + dir[1] * k, hand[2] + dir[2] * k];
  const line = (a: J, b: J, color: string, dy = 0) => {
    const [x0, y0] = project(t, a), [x1, y1] = project(t, b);
    const steps = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    ctx.fillStyle = color;
    for (let i = 0; i <= steps; i++) ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps) + dy, 1, 1);
  };
  ctx.save();
  if (t.cos < -0.3) ctx.globalCompositeOperation = "destination-over";
  if (kind === "blowgun") {
    line(at(-1), at(15), "#2a1c14", 1);
    line(at(-1), at(15), "#a8955a");
    for (const k of [4, 9, 14]) line(at(k), at(k), "#d8c890");
  } else {
    const reach = kind === "crossbow" ? 10 : kind === "rifle" ? 12 : 13;
    line(at(-3), at(reach), "#2a1c14", 1);
    line(at(-3), at(kind === "crossbow" ? reach : 3), "#7a5232");
    if (kind !== "crossbow") line(at(3), at(reach), "#5e6268");
    else {
      // The prod across the front, and its string drawn back to the nut.
      const prod = (side: number): J => [at(reach)[0] + side * 3.5, at(reach)[1], at(reach)[2] - 1.2];
      line(prod(-1), prod(1), "#2a1c14", 1);
      line(prod(-1), at(reach), "#a8733a");
      line(at(reach), prod(1), "#a8733a");
      line(prod(-1), at(reach - 3), "#d6ccb2");
      line(at(reach - 3), prod(1), "#d6ccb2");
    }
  }
  ctx.restore();
}

/** The bow at full stretch is drawn, not pasted: the stave bends with the
 * pull and the string runs to the hand. */
function drawBow(ctx: CanvasRenderingContext2D, t: Turn, r: Rig, frame: number) {
  const grip = r.arms[1 - r.near].end,
    pull = r.arms[r.near].end;
  const bend = [1.4, 2.2, 3, 1.2][frame];
  const at = (u: number): J => [grip[0], grip[1] + u * 8, grip[2] + 2.5 - u * u * bend];
  const line = (a: J, b: J, color: string, dx = 0) => {
    const [x0, y0] = project(t, a), [x1, y1] = project(t, b);
    const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    ctx.fillStyle = color;
    for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / n) + dx, Math.round(y0 + ((y1 - y0) * i) / n), 1, 1);
  };
  ctx.save();
  // Held out in front, so only a figure turned away hides it.
  if (t.cos < -0.3) ctx.globalCompositeOperation = "destination-over";
  const top = at(-1), bottom = at(1);
  if (frame === 1 || frame === 2) {
    line(top, pull, "#d6ccb2");
    line(pull, bottom, "#d6ccb2");
    line(pull, [grip[0], grip[1] + 0.5, grip[2] + 4], "#b9955c");
    line([grip[0], grip[1] + 0.5, grip[2] + 4], [grip[0], grip[1] + 0.5, grip[2] + 5], "#ded9bd");
    line(pull, [pull[0], pull[1], pull[2] + 1], "#b9a4a0");
  } else line(top, bottom, "#d6ccb2");
  const out = project(t, at(0))[0] >= project(t, pull)[0] ? 1 : -1;
  for (let i = 0; i < 6; i++) line(at(-1 + i / 3), at(-1 + (i + 1) / 3), "#2a1c14", out);
  for (let i = 0; i < 6; i++) line(at(-1 + i / 3), at(-1 + (i + 1) / 3), i === 2 || i === 3 ? "#3a2618" : "#a8733a");
  ctx.restore();
}

type Sidearm = NonNullable<CharacterAppearance["wearing"]["sidearm"]>;
/** A scabbard in body space: its mouth at the belt, the hilt standing out of
 * it, the tip, and how far its middle sags (−) or arches (+). */
type Hang = { mouth: J; hilt: J; tip: J; bend: number };

/** Where a sidearm hangs. The scabbard swings a beat behind the stride and
 * kicks as a step lands; at a run it streams out level behind. */
function sidearmAt(d: Dims, kind: CharacterAppearance["wearing"]["sidearm"], r: Rig, prev: Rig, run: boolean): Hang[] {
  if (!kind || kind === "none") return [];
  const swing = -prev.sway * 1.4,
    bounce = prev.rise - r.rise;
  const lx = d.hipW + 0.9;
  // `drop` is the scabbard's angle below level, back from the mouth; `out`
  // how far the tip stands off the leg, so it reads beside the body head-on.
  const hang = (mouth: J, grip: J, length: number, drop: number, bend: number, out: number): Hang => {
    const a = run ? drop * 0.45 : drop;
    return {
      mouth,
      hilt: [mouth[0] + grip[0], mouth[1] + grip[1], mouth[2] + grip[2]],
      tip: [mouth[0] + out, mouth[1] - length * Math.sin(a) + bounce, mouth[2] - length * Math.cos(a) + swing],
      bend,
    };
  };
  switch (kind) {
    case "sword":
      return [hang([lx, d.hip + 1, 1.5], [0, 2, 2], 13, 0.85, 0, 2)];
    case "sabre":
      return [hang([lx, d.hip + 1, 1.5], [0, 2, 2], 12, 0.8, -1.3, 2)];
    // Thrust through the sash edge up, nearly level: the long sword and the short.
    case "katana":
      return [hang([lx - 0.4, d.hip + 2, 1.2], [0, 1.4, 3.2], 12, 0.55, 0.9, 3), hang([lx - 0.9, d.hip + 1.4, 0.8], [0, 1, 2.4], 8, 0.65, 0.6, 2)];
    case "dagger":
      return [hang([-(d.hipW + 0.6), d.hip + 1, 1.2], [0, 2.2, 0.6], 4.5, 1.25, 0, -0.6)];
    case "kris": {
      // In the back of the sash, slanting down to the left, hilt to the right.
      const mouth: J = [-1, d.hip + 2, -(d.bellyD + 0.6)];
      return [{ mouth, hilt: [mouth[0] - 1.5, mouth[1] + 1.8, mouth[2]], tip: [mouth[0] + 3.5 + swing * 0.3, mouth[1] - 6 + bounce, mouth[2]], bend: 0 }];
    }
  }
}

/** One layer of a sidearm: the parts behind the body, or those in front of it. */
function drawSidearm(s: Sheet, t: Turn, kind: Sidearm, h: Hang, short: boolean, layer: "back" | "front") {
  const P = (p: J) => project(t, p);
  const mid: J = [(h.mouth[0] + h.tip[0]) / 2, (h.mouth[1] + h.tip[1]) / 2 + h.bend, (h.mouth[2] + h.tip[2]) / 2];
  const back = (p: J) => P(p)[2] < -1.2;
  const [mx, my] = P(h.mouth),
    [cx, cy] = P(mid),
    [tx, ty] = P(h.tip),
    [hx, hy] = P(h.hilt);
  // The scabbard hangs outside the clothes: it goes behind only on the body's far side.
  if (back(h.mouth) === (layer === "back")) {
    const w = short || kind === "dagger" || kind === "kris" ? 1 : 2;
    const sheath = new Mask().line(mx, my, cx, cy, w).line(cx, cy, tx, ty, w);
    // Lacquer takes a hard glint down its length; leather stays soft.
    s.put(sheath, SHEATH, { shade: 0.45, light: kind === "katana" ? 0.45 : 0.3, top: true });
    if (kind !== "kris") s.px(rnd(tx), Math.round(ty), METAL, 3);
    if (kind === "kris") {
      // The wrangka: the boat-shaped head of the sheath, wider than the blade.
      const [ax, ay] = P([h.mouth[0] - 1.5, h.mouth[1] - 0.5, h.mouth[2]]),
        [bx, by] = P([h.mouth[0] + 2.5, h.mouth[1] + 0.6, h.mouth[2]]);
      s.put(new Mask().line(ax, ay, bx, by, 2), SHEATH, { shade: 0.3, light: 0.5, top: true });
    }
  }
  if (back(h.hilt) !== (layer === "back")) return;
  const gx = hx - mx,
    gy = hy - my,
    gl = Math.hypot(gx, gy) || 1;
  const nx = -gy / gl,
    ny = gx / gl;
  const grip = new Mask().line(mx, my, hx, hy, kind === "katana" && !short ? 2 : 1);
  // A katana's grip is dark silk crossed over white ray-skin; a sword's is wire-bound.
  s.put(grip, kind === "katana" ? SHEATH : LEATHER, {
    shade: 0.3,
    zone: (x, y) => (kind === "katana" && (x + y) % 2 === 0 ? WHITE : kind === "katana" ? SHEATH : LEATHER),
    tone: (x, y, tn) => (kind !== "katana" && (x + y) % 2 === 0 ? Math.min(4, tn + 1) : tn),
  });
  const guard = new Mask();
  if (kind === "sword") guard.line(mx - nx * 1.6, my - ny * 1.6, mx + nx * 1.6, my + ny * 1.6, 1);
  if (kind === "dagger") guard.line(mx - nx, my - ny, mx + nx, my + ny, 1);
  // A sabre's knuckle-bow sweeps from the guard round the hand to the pommel.
  if (kind === "sabre") guard.line(mx - nx, my - ny, mx + nx * 1.4, my + ny * 1.4, 1).line(mx + nx * 1.4, my + ny * 1.4, hx + nx * 1.1, hy + ny * 1.1, 1);
  if (kind === "katana") guard.rect(rnd(mx - 0.5), Math.round(my - 0.5), rnd(mx - 0.5) + 1, Math.round(my - 0.5) + 1);
  if (!guard.empty()) s.put(guard, METAL, { ring: "line", shade: 0.3, light: 0.4, tone: (_x, _y, tn) => (kind === "katana" ? Math.min(tn, 2) : tn) });
  // The pommel, or the kris's carved hilt bent over like a bird's head.
  if (kind === "kris") s.px(rnd(hx - 1), Math.round(hy), LEATHER, 2);
  else s.px(rnd(hx), Math.round(hy), METAL, kind === "katana" ? 2 : 4);
}

/** A waistcoat over the shirt: two fronts open in a V at the neck, buttoned
 * below it, with welted pockets and two points at the waist. The back is the
 * cheaper lining, drawn in with a buckled strap. Under an open coat only the
 * opening shows it. */
function waistcoat(s: Sheet, k: Kit, t: Turn, d: Dims, yOf: (y: number) => number, centre: (y: number) => number, width: (y: number) => number, kind: "plain" | "figured" | "cardigan" | "jacket") {
  const m = new Mask();
  const front = t.cos > 0.2,
    back = t.cos < -0.2,
    coat = k.g === "coat";
  // A cardigan and a zipped jacket hang the same way: sleeved, open, past the waist.
  const knit = kind === "cardigan" || kind === "jacket";
  // Under a coat only the front shows.
  if (coat && !front) return;
  const fc = (y: number) => centre(y) + d.chestD * 0.9 * t.sx * t.sin;
  const vee = d.shoulder - 4;
  // A cardigan hangs past the waist and stays open a finger's width below its V.
  // Under a skirted coat the waistcoat is long, to the thigh, and shows broad between the fronts.
  for (let y = d.hip - (knit ? 2 : k.skirted ? 3 : 1); y <= d.shoulder - (knit ? 0 : 1); y++) {
    const c = centre(y),
      w = width(y) + (knit ? 0.3 : 0);
    for (let x = rnd(c - w + 0.5); x <= rnd(c + w - 0.5); x++) {
      const off = Math.abs(x + 0.5 - fc(y) - 0.5);
      if (front && y > vee && off < (y - vee) * 0.75) continue;
      if (front && knit && off < 0.9) continue;
      if (coat && front && off > (k.skirted ? 2.4 : 1.5) * t.cos + 0.8) continue;
      m.set(x, yOf(y));
    }
  }
  if (front && !coat && !knit) for (const side of [-1, 1]) m.set(rnd(fc(d.hip) + side * 1.4 * t.cos), yOf(d.hip - 2));
  s.put(m, VEST, {
    shade: 0.38,
    light: kind === "figured" ? 0.3 : knit ? 0.12 : 0.2,
    top: true,
    bottom: true,
    zone: (x, y) => (back && !knit ? INNER : kind === "figured" && y % 2 === 0 && (x + 2 * y) % 4 === 0 ? ACCENT : VEST),
    // Knit ribbing at the hem.
    tone: knit ? (x, y, tn) => (y === yOf(d.hip - 2) && x % 2 === 0 ? Math.min(tn, 2) : tn) : undefined,
  });
  if (front && kind === "cardigan") {
    for (let y = d.hip; y <= vee; y += 2) s.px(rnd(fc(y) - 1.2 * t.cos), yOf(y), METAL, 3);
  } else if (front && !knit) {
    for (let y = d.hip; y <= vee; y += 2) s.px(rnd(fc(y)), yOf(y), METAL, 4);
    if (!coat) for (const side of [-1, 1]) for (const dx of [2, 3]) s.px(rnd(fc(d.hip + 1) + side * dx * t.cos), yOf(d.hip + 1), VEST, 1);
  } else if (back && !knit) {
    const c = centre(d.hip + 1);
    for (const dx of [-2, -1, 1, 2]) s.px(rnd(c + dx), yOf(d.hip + 1), INNER, 1);
    s.px(rnd(c), yOf(d.hip + 1), METAL, 4);
  }
}

function drawLeg(s: Sheet, t: Turn, leg: Limb, k: Kit, dark: number, peg = false) {
  const [hx, hy] = project(t, [leg.root[0], leg.root[1], leg.root[2]]);
  const [kx, ky] = project(t, leg.mid);
  const [ax, ay] = project(t, leg.end);
  const m = new Mask();
  const w = (k.wideLegs ? 1 : 0) + (Math.abs(t.sin) > 0.9 ? 2 : 3);
  if (peg) {
    // The trouser leg folded up at the knee, a wooden peg down to the ground.
    s.put(new Mask().line(kx, ky + 1, ax, ay + 2, 1), WOOD, { ring: "ink", shade: 0.3, light: 0.2, dark });
    s.put(new Mask().line(hx, hy, kx, ky + 1, w), k.legs, { shade: 0.45, light: k.legs === SKIN ? 0 : 0.3, dark });
    return;
  }
  m.line(hx, hy, kx, ky, w).line(kx, ky, ax, ay, w);
  const boots = k.feet === "boots";
  const shin = (y: number) => y >= Math.round(ay) - 2;
  const wrapped = k.wrapped;
  s.put(m, k.legs, {
    shade: 0.45,
    // Bare legs stay unlit, as bare arms do.
    light: k.legs === SKIN ? 0 : 0.3,
    dark,
    zone: (x, y) => (boots && shin(y) ? BOOT : k.fishnet && (x + y) % 2 === 0 ? EYE : k.breeches && y > ky ? SOLE : k.shorts && y > ky - 1 ? SKIN : k.legs),
    tone: (x, y, tone) =>
      wrapped && y < ay - 1 && y > ky - 2 && y % 2 === 0 ? Math.min(tone, 2)
      // A bare knee.
      : k.legs === SKIN && !k.fishnet && tone === 3 && y === Math.round(ky) && x === rnd(kx) ? 2
      // Denim worn pale on the thigh.
      : k.jeans && tone === 3 && y === Math.round((hy + ky) / 2) && x === rnd((hx + kx) / 2) ? 4
      // The knee band.
      : k.breeches && y === Math.round(ky) ? Math.min(tone, 1)
      // A boot's top turns down in a lighter cuff.
      : boots && y === Math.round(ay) - 2 && tone >= 2 ? 4
      : tone,
  });
  drawFoot(s, t, leg, k, dark);
}

function drawFoot(s: Sheet, t: Turn, leg: Limb, k: Kit, dark: number, outlined = false) {
  const [ax, ay] = project(t, leg.end);
  const foot = new Mask();
  // The ankle is two rows up; the shoe fills the two below it.
  const fy = Math.round(ay) + 2;
  const along = t.sx * t.sin;
  // The shoe: three wide head-on, reaching forward as the body turns.
  const fx0 = rnd(ax - 1 + Math.min(0, along * 1.5)),
    fx1 = rnd(ax + 1 + Math.max(0, along * 1.5));
  const geta = k.feet === "geta";
  foot.span(fy - 1, fx0, fx1);
  // Geta stand on two teeth; clogs rise high over the instep.
  if (geta) foot.span(fy - 2, fx0, fx1).set(fx0, fy).set(fx1, fy);
  else foot.span(fy, fx0, fx1);
  if (k.feet === "sneakers" && Math.abs(along) > 0.5) {
    const toe = along > 0 ? fx1 + 1 : fx0 - 1;
    foot.set(toe, fy).set(toe, fy - 1);
  }
  if (k.feet === "clogs") foot.span(fy - 2, rnd(ax - 1), rnd(ax + 1));
  const tip = along > 0.5 ? fx1 + 1 : along < -0.5 ? fx0 - 1 : undefined;
  if (k.feet === "slippers" && tip !== undefined) foot.set(tip, fy - 1).set(tip, fy - 2);
  if (Math.abs(along) > 0.5 && !geta) foot.clear(along > 0 ? fx0 : fx1, fy - 1);
  const shoe = k.feet === "none" || k.feet === "sandals" || k.feet === "geta" || k.feet === "paduka" ? SKIN : k.feet === "boots" ? BOOT
    : k.feet === "sneakers" ? TOP : k.feet === "clogs" ? WOOD : k.feet === "slippers" ? TRIM : LEATHER;
  const toe = along > 0.3 ? fx1 : along < -0.3 ? fx0 : rnd(ax + 0.5 * s.key);
  if (k.feet === "boots" && outlined) {
    const sy = Math.round(ay);
    s.put(new Mask().rect(rnd(ax) - 1, sy - 2, rnd(ax) + 1, sy + 1), BOOT, { ring: "none", dark, top: true });
  }
  s.put(foot, shoe, {
    ring: outlined ? "none" : "line",
    shade: 0.4,
    dark,
    // A glint on the toe of anything but bare feet.
    tone: (x, y, tn) => (shoe !== SKIN && x === toe && y === fy - 1 && tn >= 3 ? 4 : tn),
    bottom: k.feet === "none",
    // Sneakers on a white sole; sandals a leather sole and a strap over the foot.
    zone: (x, y) =>
      k.feet === "sneakers" && y === fy ? SOLE
      : k.feet === "sandals" && (y === fy || (y === fy - 1 && x === rnd(ax))) ? LEATHER
      : (geta && y >= fy - 1) || (k.feet === "paduka" && y === fy) ? WOOD
      // Beadwork across the vamp.
      : k.feet === "moccasins" && y === fy - 1 && x === toe ? KERCHIEF
      // A buckle on the instep.
      : k.breeches && shoe === LEATHER && y === fy - 1 && x === rnd(ax) ? METAL
      : shoe,
  });
  if (k.trouserHem && k.feet !== "boots") {
    const edge = rnd(ax) + (along > 0.5 ? -1 : along < -0.5 ? 1 : 0);
    s.px(edge - 1, fy - 2, k.legs, dark ? 1 : 2);
    s.px(edge, fy - 2, k.legs, dark ? 2 : 3);
    s.px(edge + 1, fy - 2, k.legs, 2);
  }
}

function drawArm(s: Sheet, t: Turn, arm: Limb, k: Kit, dark: number, upperOnly = false, flare = 0) {
  const [sx, sy] = project(t, arm.root);
  const [ex, ey] = project(t, arm.mid);
  const [hx, hy] = project(t, arm.end);
  const upper = new Mask().line(sx, sy, ex, ey, 2);
  const fore = new Mask().line(ex, ey, hx, hy, (k.sleeves === "loose" ? 3 : 2) + flare);
  const hand = new Mask().line(hx, hy, hx, hy + 0.6, 2);
  const sleeved = k.sleeves === "long" || k.sleeves === "loose";
  const h0 = Math.round(hy - 0.5);
  const frill = new Mask(), cuff = new Mask();
  // Lace at the wrist, or falling from an elbow-length sleeve.
  if (k.ruffles && sleeved) frill.bar(h0 - 1, hx, 3);
  else if (k.ruffles && k.sleeves === "short") frill.bar(Math.round(ey), ex, 3).bar(Math.round(ey) + 1, ex, 4);
  if (k.cuffs && sleeved) cuff.line(hx, h0 - 2 - (k.ruffles ? 1 : 0), hx, h0 - 2 - (k.ruffles ? 1 : 0), 3);
  const all = upperOnly ? upper : new Mask().add(upper).add(fore).add(hand).add(frill).add(cuff);
  // Sleeves end in a cuff, or a band at the elbow when short.
  const cuffed = k.sleeves === "loose" || (k.sleeves === "long" && k.g !== "shirt" && k.g !== "suit");
  s.put(all, SKIN, {
    // Over the body the arm's line is its own dark, so sleeve and coat read as one mass.
    ring: "line",
    shade: 0.5,
    // Bare arms take no highlight: pale skin lit went nearly white.
    light: 0,
    dark,
    cast: !dark,
    zone: (x, y) => {
      if (!upperOnly && frill.has(x, y)) return WHITE;
      if (!upperOnly && cuff.has(x, y)) return TRIM;
      if (hand.has(x, y) && !(fore.has(x, y) && y < hy - 0.5)) return SKIN;
      if (fore.has(x, y) && !upper.has(x, y)) {
        if (k.guards && k.sleeves === "long" && Math.abs(y - ey) >= Math.abs(hy - ey) * 0.3 && y < Math.round(hy)) return BOOT;
        if (k.sleeves === "long" || k.sleeves === "loose") return cuffed && y >= Math.round(hy) - 1 && k.sleeve === TOP ? TRIM : k.sleeve;
        return SKIN;
      }
      if (k.sleeves === "short" && y >= Math.round(ey) && !upper.has(x, y + 1)) return TRIM;
      return k.sleeves === "none" ? SKIN : k.sleeve;
    },
  });
}

/** Pattern tiles, three rows deep, repeating along a band. */
const tiles: Record<string, readonly string[]> = {
  "cross-stitch": ["x.x..", ".x...", "x.x.."],
  meander: ["xxx.", "x.x.", "x.xx"],
  chevron: ["x...", ".x.x", "..x."],
  diamond: [".x..", "x.x.", ".x.."],
  step: ["xx..", ".xx.", "..xx"],
  dots: ["....", ".x..", "...."],
  strip: ["xx..", "xx..", "xx.."],
};

/** Which material each pixel of the garment silhouette is, and the extra
 * tones that make it read as made: collars, plackets, lapels, pockets,
 * lacing, hem bands, folds that open with the stride, light on the shoulders. */
function garment(
  k: Kit,
  d: Dims,
  t: Turn,
  yOf: (y: number) => number,
  centre: (y: number) => number,
  hem: number | undefined,
  bare: boolean,
  key: number,
) {
  const top = yOf(d.shoulder),
    waist = yOf(d.hip + 1),
    hipRow = yOf(d.hip),
    hemRow = yOf(hem ?? d.hip - 1);
  const facing = t.cos > 0.1;
  const off = t.sx * t.sin * (d.shoulderW - 1.5);
  const g = k.g;
  const open = g === "coat" || g === "open-robe";
  const long = hem !== undefined && hem <= 3;
  const flared = hem !== undefined && ["dress", "gown", "robe", "skirt", "long-tunic", "open-robe", "tunic", "wrap"].includes(g);
  const tee = g === "tee";
  const buttoned = !tee && (g === "shirt" || g === "suit" || (g === "coat" && !open) || k.motif === "placket" || k.motif === "collar");
  const laced = (g === "dress" || g === "gown") && k.motif !== "collar";
  const banded = !k.skirted && (k.motif === "band" || (hem !== undefined && (k.band || !!k.pattern)));
  const tile = k.pattern && k.pattern !== "cloud" ? tiles[k.pattern] : undefined;
  // A patterned band is three rows deep, a plain one two.
  const bandRows = tile ? 2 : 1;
  // Only the tile's middle row, between plain rows: all three at one pixel a stitch read as dither.
  const stitch = (x: number, y: number, y0: number) => {
    if ((((y - y0) % 3) + 3) % 3 !== 1) return false;
    const row = tile![1];
    return row[(((x - Math.round(centreAt())) % row.length) + row.length) % row.length] === "x";
  };
  const panel = !!tile && ["tunic", "long-tunic", "robe", "dress", "gown", "skirt", "wrap", "poncho"].includes(g);
  const centreAt = () => centre(d.hip) + (facing ? off * 0.8 : 0);
  const seed = [...(k.g + k.motif + k.material)].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 5);
  const patchX = (seed % 3) - 1.5,
    patchY = hem !== undefined && hem < d.hip - 2 ? yOf(d.hip - 2 - (seed % 2)) : yOf(d.hip + 2);
  const zone = (x: number, y: number) => {
    const c = centreAt();
    const dx = x - c,
      ax = Math.abs(dx);
    if (bare && y <= hipRow) return SKIN;
    if (bare) return k.legs === SKIN ? LOWER : k.legs;
    // Worn cloth is patched where it gave out first: the front of the skirt or the belly.
    if (k.quality < 0 && facing && Math.abs(dx - patchX) < 1 && (y === patchY || y === patchY + 1)) return PATCH;
    if ((k.motif === "clavi" || k.motif === "laticlave") && Math.abs(t.cos) > 0.3 && y >= top && y < hemRow - 1)
      if (k.motif === "clavi" ? ax > 1.4 && ax < 2.4 : ax > 0.9 && ax < 2.6) return PURPLE;
    // Fine work is embroidered in gold at the neck and along the hem band.
    if (!tee && k.quality >= 2 && facing && y === top && ax < 2.6 && x % 2 === 0) return METAL;
    if (k.quality >= 2 && banded && y === hemRow - 1 && y > hipRow && x % 2 === 0) return METAL;
    if (!tee && k.quality >= 3 && facing && y === top + 2 && ax < 3 && x % 2 === 1) return METAL;
    if (k.sarong && y > hipRow && !["robe", "dress", "gown", "open-robe", "long-tunic"].includes(g)) return LOWER;
    if (g === "skirt" && y > waist) return LOWER;
    if ((tee || g === "shirt") && y > waist + 1 && k.legs !== SKIN) return LOWER;
    if (banded && y >= hemRow - bandRows && y > hipRow) return tile && stitch(x, y, hemRow - 2) ? ACCENT : TRIM;
    if (facing && panel && y > top && y <= top + 3 && ax < 2.6) return stitch(x, y, top + 1) ? ACCENT : TRIM;
    // A white turned-down collar, its points either side of the neck.
    if (!tee && k.motif === "collar" && facing && !open && ((y === top && ax < 2.6) || (y === top + 1 && ax > 0.6 && ax < 2.1))) return WHITE;
    if (facing && k.silhouette === "pannier") {
      // A low square neck, a stomacher laddered with bows, and the gown open over the petticoat.
      if (y === top && ax < 2.6) return SKIN;
      if (y > top && y < waist && ax < 0.6 + (waist - y) * 0.45) return ax < 0.6 && (y - top) % 2 === 1 ? ACCENT : TRIM;
      const gap = 0.8 + (y - waist) * 0.42;
      if (y > waist && ax < gap) return INNER;
      if (y > waist && ax < gap + 1) return TRIM;
    }
    if (facing && k.skirted) {
      // Below the waistcoat the fronts fall away from each other over the breeches.
      const gap = 1.1 + (y - hipRow - 2) * 0.35;
      if (y > hipRow + 2 && ax < gap) return LOWER;
      // Gold lace down both edges of a court coat.
      if (k.quality >= 2 && y > top + 3 && y < hemRow && (y - top) % 2 === 0 && ax >= Math.max(gap, 3) && ax < Math.max(gap, 3) + 1) return METAL;
    }
    if (facing) {
      // Open fronts: the inner layer, edged its whole length.
      if (open && ax < 1.1 && y > top) return INNER;
      if (open && ax < 2.1 && y > top && (g === "open-robe" || y < top + 4)) return TRIM;
      // Necklines: a V on shirts and robes, a square on dresses, a band otherwise.
      if (y === top && ax < 1.6) return tee || g === "shirt" || g === "robe" || laced ? SKIN : TRIM;
      if (y === top + 1 && ax < 0.6 && (g === "robe" || g === "shirt")) return g === "shirt" ? SKIN : TRIM;
      if (g === "robe" && y > top && y <= top + 3 && Math.abs(ax - (y - top) * 0.5 - 0.3) < 0.5) return TRIM;
      if ((g === "shirt" || g === "suit") && y === top && ax < 2.6) return TRIM;
      // A print across the chest.
      if (k.motif === "graphic" && y >= top + 3 && y <= top + 4 && ax < 1.6) return TRIM;
      if (buttoned && ax < 0.6 && y > top + 1 && y < waist && (y - top) % 2 === 0) return g === "shirt" ? TRIM : METAL;
      if (laced && ax < 0.6 && y > top && y < waist && (y - top) % 2 === 1) return TRIM;
      if (g === "wrap") {
        // A band from the left shoulder across to the right hip.
        const u = (y - top) * 0.9 - (dx + d.shoulderW * 0.6) * t.cos;
        if (Math.abs(u) < 1.1 && y < hipRow + 1) return TRIM;
      }
      if (g === "suit" && ax < 0.6 && y < waist) return TRIM;
    }
    if (k.silhouette === "empire") {
      if (y === yOf(d.shoulder - 3)) return TRIM;
    } else if ((g === "gown" || (laced && k.belt === "none")) && y === waist) return TRIM;
    const m = k.motif;
    // Two white belts crossing the chest and the back: cartridge box and bayonet.
    if (m === "regimental" && Math.abs(t.cos) > 0.1 && y > top && y <= hipRow) {
      const r = (y - top) * 0.75, w = d.shoulderW * 0.7;
      if (Math.abs(dx + w - r) < 0.6 || Math.abs(dx - w + r) < 0.6) return WHITE;
    }
    if (m === "studs" && y <= top + 2 && ax > 1.4 && (x + y) % 2 === 0) return METAL;
    if (m === "tracksuit" && y <= hipRow && ((facing && ax < 0.6 && y > top) || Math.abs(ax - (d.shoulderW * Math.abs(t.cos) - 1.2)) < 0.5)) return WHITE;
    if (m === "tie-dye" && y <= hemRow && Math.round(Math.hypot(dx, y - top - 4)) % 3 === 0) return TRIM;
    if (m === "stitch" && y === hemRow - 2 && x % 2 === 0) return TRIM;
    if (m === "floral" && y % 2 === 0 && (((x + 2 * y) % 5) + 5) % 5 === 0) return TRIM;
    if (m === "yoke" && y <= top + 1) return TRIM;
    if (m === "stripes" && (y - top) % 3 === 2) return TRIM;
    if (m === "plaid" && ((y - top) % 3 === 2 || (x - Math.round(c)) % 3 === 0)) return TRIM;
    if (m === "jersey" && (y <= top + 1 || (facing && y >= top + 3 && y <= top + 4 && ax < 1.5))) return TRIM;
    return TOP;
  };
  const tone = (x: number, y: number, tn: number) => {
    const c = centreAt();
    const dx = x - c;
    // Light lies along the shoulders on the side it comes from.
    if (tee && facing && y === top + 1 && Math.abs(dx) < 2) return 2;
    if (tn === 3 && y <= top + 1 && dx * key > 1) return 4;
    // Fur's pale tips at the collar and the hem.
    if (k.material === "fur" && tn >= 2 && (y === top || y >= hemRow)) return 4;
    if (tn !== 3) return tn;
    // Silk throws a sheen down the side toward the light.
    if (k.material === "silk" && Math.round(dx) === Math.round(key * 2)) return 4;
    // Barkcloth is painted: bands of dark pigment, ticked between.
    if (k.material === "barkcloth" && ((y - top) % 4 === 3 || ((y - top) % 8 < 3 && (x - Math.round(c)) % 4 === 0))) return 1;
    // Bare to the waist: the line under the chest, and the navel.
    if (bare && facing && y === top + 3 && Math.abs(dx) > 0.6 && Math.abs(dx) < 3.2) return 2;
    if (bare && facing && y === yOf(d.hip + 1) && Math.abs(dx) < 0.6) return 2;
    // The cloth blouses over a belt.
    if (k.belt !== "none" && !bare && y === yOf(d.hip + 2)) return 2;
    // Pockets on a coat, either side below the belt.
    if (g === "coat" && facing && y === waist + 2 && Math.abs(Math.abs(dx) - (d.waistW - 2)) < 1) return 1;
    // Folds below the waist, opening out toward the hem and on the shade side deeper.
    if (flared && y > hipRow + 1 && y < hemRow - (banded ? 1 : 0)) {
      const spread = 1.5 + (y - hipRow) * (long ? 0.28 : 0.4);
      if (Math.abs(Math.abs(dx) - spread) < 0.5) return 2;
    }
    // From behind: a fold between the shoulder blades, the spine on a bare back, a tailored coat's seam to its vent.
    if (t.cos < -0.1 && Math.abs(dx + off * 0.8) < 0.6 && y >= top + 2 &&
      y < (bare ? hipRow : g === "coat" || g === "suit" ? hemRow : top + 5)) return 2;
    return tn;
  };
  return { zone, tone };
}

function hemDetail(s: Sheet, a: CharacterAppearance, t: Turn, row: number, c: number) {
  if (a.wearing.hem === "split" && t.cos > 0.5) {
    const x = rnd(c);
    s.retone(x, row, 1);
    s.retone(x, row - 1, 1);
  }
}

function belt(s: Sheet, k: Kit, t: Turn, d: Dims, yOf: (y: number) => number, centre: (y: number) => number, width: (y: number) => number, drift: (f: number) => number) {
  if (k.belt === "none" || k.g === "dress" || k.g === "robe" && k.belt === "leather") return;
  const m = new Mask();
  const rows = k.belt === "wide" || k.belt === "sash" || k.belt === "obi" ? [d.hip + 1, d.hip + 2] : [d.hip + 1];
  for (const y of rows) {
    const c = centre(y),
      w = width(y);
    m.span(yOf(y), rnd(c - w + 0.5), rnd(c + w - 0.5));
  }
  const mat = k.belt === "cord" || k.belt === "sash" || k.belt === "obi" ? TRIM : LEATHER;
  s.put(m, mat, { ring: "none", shade: 0.4, light: 0.2 });
  if (t.cos > 0.1 && (k.belt === "leather" || k.belt === "wide")) {
    const bx = rnd(centre(d.hip + 1) + t.sx * t.sin * (d.waistW - 1.5));
    s.px(bx, yOf(d.hip + 1), METAL, 4);
  }
  if (k.belt === "sash" && t.cos > -0.5) {
    const side = rnd(centre(d.hip) + (t.sin > 0.5 ? -t.sx : 1) * (d.waistW - 1));
    const tail = new Mask().line(side, yOf(d.hip), side + drift(1), yOf(d.hip - 3), 1);
    s.put(tail, TRIM, { ring: "line", shade: 0.5 });
  }
}

function loincloth(s: Sheet, k: Kit, t: Turn, d: Dims, yOf: (y: number) => number, centre: (y: number) => number) {
  const m = new Mask();
  const c = centre(d.hip);
  const w = Math.max(1, 1.5 * Math.abs(t.cos) + 1.2 * t.sin);
  for (let y = d.hip; y >= d.hip - Math.round(d.leg * 0.5); y--) m.span(yOf(y), rnd(c - w + 0.5), rnd(c + w - 0.5));
  const band = new Mask();
  const hw = Math.hypot(d.hipW * t.cos, d.bellyD * t.sin);
  band.span(yOf(d.hip), rnd(c - hw + 0.5), rnd(c + hw - 0.5)).span(yOf(d.hip - 1), rnd(c - hw + 0.5), rnd(c + hw - 0.5));
  s.put(band, k.g === "loincloth" ? TOP : LOWER, { shade: 0.4 });
  if (k.g === "loincloth") s.put(m, TOP, { shade: 0.4, ring: "line" });
}

function necklace(s: Sheet, t: Turn, d: Dims, yOf: (y: number) => number, centre: (y: number) => number, chain: boolean) {
  if (t.cos < 0.1) return;
  const c = centre(d.shoulder) + t.sx * t.sin * 2;
  const y = yOf(d.shoulder - 1);
  if (chain) {
    s.px(rnd(c - 1), y, STEEL, 2);
    s.px(rnd(c), y + 1, STEEL, 4);
    s.px(rnd(c + 1), y, STEEL, 3);
    return;
  }
  [[-2, 0], [-1, 1], [0, 1], [1, 0]].forEach(([dx, dy], i) => s.px(rnd(c + dx), y + dy, i % 2 ? TRIM : METAL, 4));
}

function poncho(s: Sheet, t: Turn, d: Dims, yOf: (y: number) => number, centre: (y: number) => number, a: CharacterAppearance) {
  const m = new Mask();
  for (let y = d.shoulder; y >= d.hip - 1; y--) {
    const w = Math.hypot((d.shoulderW + 1.5 - (y === d.shoulder ? 1.5 : 0)) * t.cos, (d.chestD + 1) * t.sin);
    m.span(yOf(y), rnd(centre(y) - w + 0.5), rnd(centre(y) + w - 0.5));
  }
  const motif = a.wearing.motif ?? "auto";
  const pattern = a.wearing.trimPattern;
  const tile = pattern && pattern !== "none" && pattern !== "cloud" ? tiles[pattern] : undefined;
  // A fringe of loose warp along the hem.
  const last = yOf(d.hip - 1);
  for (let x = 0; x < W; x += 2) if (m.has(x, last)) m.set(x, last + 1);
  const top = yOf(d.shoulder);
  const front = t.cos > 0.2 || t.cos < -0.2;
  s.put(m, TOP, {
    shade: 0.36,
    light: 0.2,
    top: true,
    bottom: true,
    // Matched to the portrait: a trim collar round the head-hole, then by
    // motif a yoke, one band, or two-row stripes alternating trim and inner
    // with the poncho's own colour between.
    zone: (x, y) => {
      const r = y - top;
      if (r === 0 && front && Math.abs(x + 0.5 - centre(d.shoulder)) < 2.5) return TRIM;
      if (motif === "plain" || r < 2) return TOP;
      if (motif === "yoke") return r < 4 ? TRIM : TOP;
      if (motif === "band") return r === 5 || r === 6 ? TRIM : TOP;
      const band = (r - 2) % 4;
      if (band < 2) return TOP;
      if (Math.floor((r - 2) / 4) % 2) return INNER;
      if (tile) return tile[band - 2][(((x - Math.round(centre(d.hip))) % tile[0].length) + tile[0].length) % tile[0].length] === "x" ? ACCENT : TRIM;
      return TRIM;
    },
  });
}

function mantle(s: Sheet, t: Turn, d: Dims, yOf: (y: number) => number, centre: (y: number) => number, drift: (f: number) => number) {
  const m = new Mask();
  for (let y = d.shoulder; y >= d.shoulder - 4; y--) {
    const w = Math.hypot((d.shoulderW + 1.5 - (y === d.shoulder ? 1.5 : 0)) * t.cos, (d.chestD + 1) * t.sin);
    // The hem lifts and trails; the yoke stays on the shoulders.
    const o = Math.round(drift((d.shoulder - y) / 4));
    m.span(yOf(y), rnd(centre(y) - w + 0.5) + Math.min(0, o), rnd(centre(y) + w - 0.5) + Math.max(0, o));
  }
  s.put(m, CLOAK, { shade: 0.36, light: 0.2, top: true, bottom: true });
}

/** A woman's street wrap: from the crown to the ground, held closed in front,
 * the arms inside it. A burqa falls in fine pleats. */
function shroud(s: Sheet, t: Turn, d: Dims, yOf: (y: number) => number, centre: (y: number) => number, pleated: boolean) {
  const m = new Mask();
  for (let y = d.shoulder + 1; y >= 0; y--) {
    const f = (d.shoulder + 1 - y) / (d.shoulder + 1);
    const w = Math.hypot((d.shoulderW + 1 + f * 2) * t.cos, (d.chestD + 1 + f * 1.5) * t.sin);
    const c = centre(Math.max(y, d.hip));
    m.span(Math.min(GY - 1, yOf(y)), rnd(c - w + 0.5), rnd(c + w - 0.5));
  }
  const top = yOf(d.shoulder - 2);
  s.put(m, CLOAK, {
    shade: 0.38,
    light: 0.2,
    bottom: true,
    tone: (x, y, tone) => {
      if (tone < 3 || y < top) return tone;
      if (pleated) return x % 2 === 0 ? 2 : tone;
      // The edge it is held shut by, and a fold either side.
      const c = rnd(centre(d.hip) + t.sx * t.sin * d.chestD * 0.5);
      return t.cos > 0.3 && (x === c || x === c - 3 || x === c + 3) ? 2 : tone;
    },
  });
}

/** A distaff of wool or flax under the far arm and a drop spindle turning
 * below the near hand, the thread running between. */
function distaff(s: Sheet, t: Turn, r: Rig, d: Dims) {
  const [nx, ny] = project(t, r.arms[r.near].end);
  const [fx, fy] = project(t, r.arms[1 - r.near].end);
  const out = fx < nx ? -1 : 1;
  const stick = new Mask().line(fx, fy + 2, fx + out * 2, fy - d.shoulder + d.hip - 8, 1);
  const tip = [rnd(fx + out * 2), rnd(fy - d.shoulder + d.hip - 8)];
  s.put(stick, WOOD, { ring: "none", shade: 0, light: 0 });
  s.put(new Mask().rect(tip[0] - 1, tip[1] - 3, tip[0] + 1, tip[1]).span(tip[1] - 4, tip[0], tip[0]), WHITE, { ring: "ink", shade: 0.3, light: 0.3 });
  const spin = new Mask().line(nx, ny + 4, nx, ny + 7, 1).span(rnd(ny + 7), rnd(nx - 1), rnd(nx + 1));
  s.put(new Mask().line(nx, ny + 1, nx, ny + 3, 1), WHITE, { ring: "none", shade: 0, light: 0 });
  s.put(spin, WOOD, { ring: "line", shade: 0, light: 0 });
}

/** Carried on the head on a ring of cloth: a water jar, a shallow basket, a bundle. */
function headLoad(s: Sheet, kind: "jar" | "basket" | "bundle", x0: number, y0: number) {
  const c = x0 + 6.5;
  const rows = (top: number, halves: number[]) => {
    const m = new Mask();
    halves.forEach((h, i) => m.span(top - i, rnd(c - h + 0.5), rnd(c + h - 0.5)));
    return m;
  };
  s.put(rows(y0 - 1, [3]), KERCHIEF, { ring: "line", shade: 0.3, light: 0.2 });
  if (kind === "jar") s.put(rows(y0 - 2, [3, 4, 4.5, 4.5, 4, 2.5, 1.5, 2]), CLAY, { ring: "ink", shade: 0.35, light: 0.3, top: true });
  else if (kind === "basket") {
    s.put(rows(y0 - 2, [4.5, 5.5, 6, 6]), STRAW, { ring: "ink", shade: 0.3, light: 0.25, tone: (x, y, tn) => (tn >= 3 && (x + y) % 3 === 0 ? 2 : tn) });
    s.put(new Mask().span(y0 - 6, rnd(c - 4), rnd(c - 2)).span(y0 - 6, rnd(c), rnd(c + 1)).span(y0 - 6, rnd(c + 3), rnd(c + 4)), ACCENT, { ring: "line", shade: 0, light: 0.4 });
  } else s.put(rows(y0 - 2, [4, 5, 5, 4]), KERCHIEF, { ring: "ink", shade: 0.35, light: 0.25, top: true });
}

/** The kamishimo's kataginu: stiff wings standing past the shoulders, the
 * front panels narrowing into the hakama at the waist. */
function kataginu(s: Sheet, t: Turn, d: Dims, yOf: (y: number) => number, centre: (y: number) => number) {
  const m = new Mask();
  const back = t.view === "back" || t.view === "bq";
  for (let y = d.shoulder; y >= d.hip; y--) {
    const f = (d.shoulder - y) / Math.max(1, d.shoulder - d.hip);
    const wide = y >= d.shoulder - 1 ? d.shoulderW + 2.5 : lerp(d.shoulderW, d.waistW, f);
    const w = Math.hypot(wide * t.cos, (d.chestD + 0.5) * t.sin);
    const c = centre(y);
    // The kimono shows in a V between the front panels.
    const gap = back || y >= d.shoulder ? 0 : (1 - f) * 2 + 0.5;
    for (let x = rnd(c - w + 0.5); x <= rnd(c + w - 0.5); x++) if (Math.abs(x - c - t.sx * t.sin * d.chestD * 0.6) >= gap || t.cos < 0.3) m.set(x, yOf(y));
  }
  s.put(m, CLOAK, { shade: 0.3, light: 0.25, top: true, ring: "line" });
}

/** The cloud collar: four lobes lying over the shoulders, front and back. */
function cloudCollar(s: Sheet, t: Turn, d: Dims, yOf: (y: number) => number, centre: (y: number) => number) {
  const m = new Mask();
  const c = centre(d.shoulder);
  for (let i = 0; i < 4; i++) {
    const y = d.shoulder - i;
    const w = Math.hypot((d.shoulderW + 1 - (i === 0 ? 1 : 0)) * t.cos, (d.chestD + 1) * t.sin);
    for (let x = rnd(c - w + 0.5); x <= rnd(c + w - 0.5); x++) {
      // Notches between the lobes in the lower two rows.
      const u = (((x - c) / Math.max(1, w)) * 2 + 2) % 1;
      if (i >= 2 && (u < 0.18 || u > 0.82) && i === 3) continue;
      if (i === 3 && Math.abs(x - c) < 1 && t.cos > 0.3) continue;
      m.set(x, yOf(y));
    }
  }
  s.put(m, TRIM, { shade: 0.36, light: 0.2, top: true, tone: (x, y, tn) => (y === yOf(d.shoulder - 3) || y === yOf(d.shoulder - 2) && tn === 3 && (x + y) % 3 === 0 ? 2 : tn), zone: (_x, y) => (y === yOf(d.shoulder - 3) ? ACCENT : TRIM) });
}

function cloak(t: Turn, d: Dims, yOf: (y: number) => number, centre: (y: number) => number, drift: (f: number) => number) {
  const m = new Mask();
  const end = 2 + Math.round(d.leg * 0.2);
  for (let y = d.shoulder; y >= end; y--) {
    const f = (d.shoulder - y) / (d.shoulder - end);
    const w = Math.hypot((d.shoulderW + 0.5 + f * 2) * t.cos, (d.chestD + 0.5 + f) * t.sin);
    // Hung from the shoulders, it trails behind the body as it turns.
    const c = centre(Math.max(y, d.hip)) - t.sx * t.sin * 1.5 + drift(Math.max(0, (d.hip - y) / Math.max(1, d.hip - end)));
    m.span(Math.min(GY - 1, yOf(y)), rnd(c - w + 0.5), rnd(c + w - 0.5));
  }
  return m;
}

/** Where a tool's head is, a haft's length out from the working hand. */
function toolTip(t: Turn, r: Rig, length = 9): J | undefined {
  if (!r.tool) return undefined;
  const hand = r.arms[r.near].end,
    n = len(r.tool) || 1;
  return project(t, [hand[0] + (r.tool[0] / n) * length, hand[1] + (r.tool[1] / n) * length, hand[2] + (r.tool[2] / n) * length]);
}

/** The path the fastest thing took into this frame, as a pale trail. */
function smears(s: Sheet, t: Turn, r: Rig, prev: Rig) {
  const m = new Mask();
  if (r.smear === "feet")
    for (const leg of r.legs) {
      const [x, y] = project(t, leg.end);
      m.line(x, y + 3, x, y + 6, 1);
    }
  else {
    const now = project(t, r.arms[r.near].end),
      was = project(t, prev.arms[r.near].end);
    m.line(was[0], was[1], now[0], now[1], 3);
    const tip = toolTip(t, r),
      before = toolTip(t, prev) ?? was;
    if (r.smear === "tool" && tip) {
      m.line(before[0], before[1], tip[0], tip[1], 2);
      m.line((before[0] + was[0]) / 2, (before[1] + was[1]) / 2, (tip[0] + now[0]) / 2, (tip[1] + now[1]) / 2, 2);
    }
  }
  s.put(m, SMEAR, { ring: "none", shade: 0 });
}

function drawProp(ctx: CanvasRenderingContext2D, prop: CarriedArt, t: Turn, r: Rig, d: Dims) {
  const arms = r.arms.map((arm) => project(t, arm.end));
  if (r.tool) {
    // Turned along the tool: every screen pixel near the haft looks back into
    // the art, so a rotated tool has no holes.
    const hand = arms[r.near],
      tip = toolTip(t, r)!;
    let vx = tip[0] - hand[0],
      vy = tip[1] - hand[1];
    const n = Math.hypot(vx, vy) || 1;
    vx /= n;
    vy /= n;
    // Digging tools are drawn head-down in the atlas, cutting ones head-up.
    const down = /shovel|rake|scythe|spade|hoe|pitchfork/.test(prop.sprite);
    const k = Math.min(1, 27 / prop.height),
      px = (prop.width - 1) / 2,
      py = prop.height * (down ? 0.28 : 0.72);
    const src = prop.image.getContext("2d")!.getImageData(0, 0, prop.width, prop.height).data;
    const reach = Math.hypot(prop.width, prop.height) * k;
    ctx.save();
    if (hand[2] < -1.2) ctx.globalCompositeOperation = "destination-over";
    for (let y = Math.floor(hand[1] - reach); y <= hand[1] + reach; y++)
      for (let x = Math.floor(hand[0] - reach); x <= hand[0] + reach; x++) {
        const rx = x + 0.5 - hand[0],
          ry = y + 0.5 - hand[1];
        const along = (rx * vx + ry * vy) / k;
        const sx = Math.round(px + (rx * -vy + ry * vx) / k),
          sy = Math.round(down ? py + along : py - along);
        if (sx < 0 || sy < 0 || sx >= prop.width || sy >= prop.height) continue;
        const i = (sy * prop.width + sx) * 4;
        if (src[i + 3] < 128) continue;
        ctx.fillStyle = `rgb(${src[i]},${src[i + 1]},${src[i + 2]})`;
        ctx.fillRect(x, y, 1, 1);
      }
    ctx.restore();
    return;
  }
  const near = arms[1][2] >= arms[0][2] ? arms[1] : arms[0];
  const hand = prop.kind === "both" ? [(arms[0][0] + arms[1][0]) / 2, (arms[0][1] + arms[1][1]) / 2, 1] : near;
  let x = Math.round(hand[0] - prop.width / 2),
    y = Math.round(hand[1] - prop.height * 0.7);
  if (prop.kind === "both") y = Math.round(hand[1] - prop.height * 0.6);
  if (prop.kind === "side") y = Math.round(hand[1] - 2);
  if (prop.kind === "head") y = Math.round(GY - d.shoulder - 14 - r.rise - prop.height + 3);
  if (prop.kind === "back") {
    x = Math.round(CX - prop.width / 2);
    y = Math.round(GY - d.shoulder - r.rise - 1);
  }
  const under = prop.kind === "back" ? t.view !== "back" && t.view !== "bq" : hand[2] < -1.2;
  ctx.save();
  if (under) ctx.globalCompositeOperation = "destination-over";
  ctx.drawImage(prop.image, x, y);
  ctx.restore();
}
