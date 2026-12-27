import { signpostDefs, wallSignDefs } from "./signage";
import { detailProps } from "./settlement-details";
import { urbanProps } from "./urban";
import { furnitureProps } from "./furniture";
import { containerProps } from "./containers";
import { equipmentProps } from "./equipment";
import { lotProps } from "./lots";
import { exhibitProps } from "./exhibits";
import { palaceProps } from "./palace";
import type { Inventory, Point } from "../../core/types";
import type { ShoveDef } from "../../core/shove";
import propAtlas from "../../render/generated/props.json" with { type: "json" };
import natureAtlas from "../../render/generated/nature-atlas.json" with { type: "json" };
import packAtlas from "../../render/generated/atlas.json" with { type: "json" };

export type PropDef = {
  name: string;
  family: string;
  sprite?: string;
  portable?: boolean;
  /** Occupies its ground tile while intact and on the ground. */
  solid?: boolean;
  container?: boolean;
  /** Drawn with a lid: looking inside lifts it off, and it can go back on.
   * A pair names the two acts when it is not a lid (drawers pulled out and pushed shut). */
  lid?: boolean | [string, string];
  /** Soft enough to fall into: walking into it puts you down in it, leaves
   * your print (its `-dented` frame) and costs a little health. */
  muck?: boolean;
  /** Has a door that opens and shuts; its `-open` sprite shows the inside. */
  door?: boolean;
  /** What it leaves on the ground when it breaks. */
  breakable?:
    | "clay"
    | "glaze"
    | "wood"
    | "fiber"
    | "metal"
    | "plastic"
    | "paper";
  drink?: boolean;
  strike?: boolean;
  attack?: "thrust" | "rake" | "hook";
  /** What this tool does to the ground in front of you. */
  tool?: "axe" | "spade" | "scythe" | "pick";
  /** How wide a bite it takes: one cell, or a swathe of them. */
  sweep?: number;
  contents?: Inventory;
  /** The settlement's shared fire. Keeps the `fire` object kind. */
  fire?: boolean;
  /** Sprite variants the family has; three unless said otherwise. */
  variants?: number;
  /** Lies on the ground and is drawn under everyone standing on it. */
  underfoot?: boolean;
  /** Too solid to break: a blow knocks it over instead. */
  tips?: boolean;
  /** A running shoulder loosens it; a second push lays it down. */
  topples?: boolean;
  /** How often the picker should land on this, relative to 1. A street of
   * pots is what an even roll gives you: the common vessels are damped so the
   * rarer yard furniture gets a turn. */
  rarity?: number;
  /** Whether a shoulder moves it, and how. Absent means it stands fast. */
  shove?: ShoveDef;
  /** Where this belongs. A washing line hangs behind a house, not on the
   * square; a crate stands at a works or a farm, not on a shopping street. */
  where?: "backyard" | "worksite" | "privy" | "trade";
  /** Cells blocked either side of its own, [x, y], for a prop wider than a
   * cell: a village hearth is three cells of stone and fire, not one. */
  span?: [number, number];
  /** Visual breathing room around the anchor: left, right, behind and in
   * front, in tiles. Yard composition uses this wider silhouette even when
   * the object's walk collision still occupies one cell. */
  visualClearance?: [number, number, number, number];
  /** What people sit on round it, set out when the settlement is placed. */
  seats?: "log" | "stone" | "mat";
  /** It can be sat on, by this many. */
  seat?: number;
  /** It would burn, and as what. Read by the fire system (`core/fire.ts`). */
  burns?: "cloth" | "wood" | "thatch" | "paper" | "oil" | "leaf";
  /** Something to do at it beyond handling it: read it, listen, drink from it. */
  act?: PropAct;
};

/** What a prop offers: the words on the button, what is told when it is done, how long it takes and what it does for you. */
export type PropAct = {
  verb: string;
  /** On/off labels `[whenOff, whenOn]` for toggleable props (lamps, radios, braziers). */
  toggle?: readonly [string, string];
  /** Specialised indoor prop behaviour handled by `core/room-props.ts`. */
  room?: "radio" | "light" | "fire" | "window" | "wheel" | "bed" | "shrine" | "map" | "clock" | "book" | "desk" | "drink" | "cat" | "birdcage" | "terrarium" | "instrument" | "computer" | "meal";
  /** Opens an interactive work/trade station modal (`ComputerPanel`) when used. */
  station?: import("../computers").ComputerSite;
  /** Told when done. Left out, the thing's own description is told: a sign says what is written on it. */
  text?: string;
  minutes?: number;
  /** Exact duration in game seconds, when the act does not round to whole minutes. */
  seconds?: number;
  /** Fills the water you carry, as a well does. */
  water?: boolean;
  /** Rest it gives. */
  rest?: number;
  /** What it costs, in coin, each time. */
  price?: number;
  /** What it hands you. */
  gives?: Inventory;
  /** Health it restores. */
  heal?: number;
  /** Seconds of lamp fuel it restores underground. */
  fuel?: number;
  /** Done once, it has no more to offer. */
  once?: boolean;
  /** Once done, it no longer blocks movement. */
  clears?: boolean;
  /** Once done, it disappears from the space. */
  vanishes?: boolean;
  /** How it is told: as something that happened in the world, or as a small thing you did. */
  told?: "world" | "action";
};

type Frame = { frame: { w: number; h: number }; pivot?: { x: number; y: number } };
const frames: Record<string, Frame> = Object.assign({},
  ...[packAtlas, natureAtlas, propAtlas].map((a) => (a as unknown as { frames: Record<string, Frame> }).frames));
/** How far a drawing reaches past its cell, read off the sprite with half a
 * cell of slack: a crate keeps to its cell, a bench takes three, a privy the
 * rows behind it. Without this every prop claimed one cell, and a well and a
 * bench beside it were drawn over each other. */
function spriteReach(sprite: string | undefined): [number, number, number, number] {
  const f = sprite && frames[sprite];
  if (!f) return [0, 0, 0, 0];
  const { w, h } = f.frame, px = (f.pivot?.x ?? 0.5) * w, py = (f.pivot?.y ?? 1) * h;
  const reach = (n: number) => Math.max(0, Math.round(n / 16));
  return [reach(px - 8), reach(w - px - 8), reach(py - 16), 0];
}
const cellsAround = (at: Point, [left, right, behind, front]: [number, number, number, number]) => {
  const cells: Point[] = [];
  for (let y = at.y - behind; y <= at.y + front; y++)
    for (let x = at.x - left; x <= at.x + right; x++) cells.push({ x, y });
  return cells;
};
/** The cells a placed sprite covers, for things drawn without a prop entry. */
export const spriteVisualCells = (sprite: string | undefined, at: Point) => cellsAround(at, spriteReach(sprite));

export function facingPropFrame(sprite: string, at: Point, target?: Point): string {
  if (!target || !/^study-propb-(spade|rake|pitchfork|wheelbarrow)-\d+$/.test(sprite)) return sprite;
  const dx = target.x - at.x, dy = target.y - at.y;
  if (!dx && !dy) return sprite;
  return sprite + "-" + (Math.abs(dx) > Math.abs(dy) ? dx < 0 ? "west" : "east" : dy < 0 ? "north" : "south");
}

/** Tiles covered by the readable silhouette of a placed prop. This is an art
 * composition envelope, not its movement collision footprint. */
export function propVisualCells(key: string, at: Point, sprite?: string): Point[] {
  const def = propDefs[key];
  return cellsAround(at, def?.visualClearance ??
    spriteReach(sprite ?? def?.sprite ?? (def && (frames[`study-propb-${def.family}-0`] ? `study-propb-${def.family}-0` : `study-prop-${def.family}-0`))));
}
/** A sign is read: the action tells what is written on it. */
const read = (defs: Record<string, PropDef>) => Object.fromEntries(Object.entries(defs).map(([k, d]) => [k, { ...d, act: { verb: "Read it", minutes: 1 } }]));

export const propDefs: Record<string, PropDef> = {
  ...read(signpostDefs),
  ...read(wallSignDefs),
  ...palaceProps,
  ...exhibitProps,
  ...detailProps,
  ...urbanProps,
  ...containerProps,
  ...equipmentProps,
  ...lotProps,
  hideBag: {
    shove: { as: "free", mass: 0.5 },
    solid: true,
    name: "Hide bag",
    family: "sack",
    portable: true,
    container: true,
  },
  pot: {
    shove: { as: "free", mass: 0.5, rolls: true },
    rarity: 0.3,
    solid: true,
    name: "Earthen pot",
    family: "earthen-pot",
    portable: true,
    container: true,
    breakable: "clay",
  },
  jar: {
    shove: { as: "free", mass: 0.5, rolls: true },
    rarity: 0.4,
    solid: true,
    name: "Storage jar",
    family: "storage-jar",
    portable: true,
    container: true,
    breakable: "clay",
  },
  jug: {
    shove: { as: "free", mass: 0.4, rolls: true },
    rarity: 0.4,
    solid: true,
    name: "Water jug",
    family: "water-jug",
    portable: true,
    container: true,
    breakable: "clay",
    contents: { water: 2 },
  },
  amphora: {
    shove: { as: "free", mass: 0.6, rolls: true },
    rarity: 0.6,
    solid: true,
    name: "Transport amphora",
    family: "amphora",
    portable: true,
    container: true,
    breakable: "clay",
  },
  vat: {
    shove: { as: "free", mass: 1.8 },
    solid: true,
    name: "Storage vat",
    family: "pithos",
    container: true,
    breakable: "clay",
    contents: { grain: 4 },
  },
  flask: {
    shove: { as: "free", mass: 0.3 },
    rarity: 0.5,
    solid: true,
    name: "Stoppered flask",
    family: "flask",
    portable: true,
    container: true,
    breakable: "clay",
    contents: { water: 1 },
  },
  bowl: {
    shove: { as: "free", mass: 0.3 },
    rarity: 0.5,
    solid: true,
    name: "Open bowl",
    family: "bowl",
    portable: true,
    container: true,
    breakable: "clay",
  },
  glazed: {
    shove: { as: "free", mass: 0.5 },
    solid: true,
    name: "Glazed jar",
    family: "glazed-jar",
    portable: true,
    container: true,
    breakable: "glaze",
  },
  basket: {
    shove: { as: "free", mass: 0.4 },
    rarity: 0.6,
    solid: true,
    name: "Woven basket",
    family: "open-basket",
    portable: true,
    container: true,
    breakable: "fiber",
    tips: true,
  },
  liddedBasket: {
    shove: { as: "free", mass: 0.5 },
    solid: true,
    name: "Lidded basket",
    family: "lidded-basket",
    portable: true,
    container: true,
    breakable: "fiber",
    tips: true,
  },
  sack: {
    shove: { as: "free", mass: 0.6 },
    solid: true,
    name: "Cloth sack",
    family: "sack",
    portable: true,
    container: true,
    burns: "cloth",
  },
  shellMidden: {
    solid: false,
    name: "Shell midden",
    family: "shell-midden",
  },
  fishWeir: {
    solid: true,
    name: "Fish weir",
    family: "fish-weir",
  },
  standingStone: {
    topples: true,
    solid: true,
    name: "Standing stone",
    family: "standing-stone",
    variants: 5,
  },
  waymark: {
    solid: true,
    name: "Waymark",
    family: "waymark",
    variants: 6,
  },
  waysideShrine: {
    solid: true,
    name: "Wayside shrine",
    family: "wayside-shrine",
    variants: 6,
  },
  hayRick: {
    solid: true,
    name: "Hay rick",
    family: "hay-rick",
    span: [1, 0],
    container: true,
    burns: "thatch",
    visualClearance: [1, 1, 3, 0],
  },
  dovecote: {
    solid: true,
    name: "Dovecote",
    family: "dovecote",
  },
  crateStack: {
    rarity: 0.6,
    solid: true,
    name: "Stacked crates",
    family: "crate-stack",
    container: true,
  },
  grainSacks: {
    shove: { as: "free", mass: 1.4 },
    solid: true,
    name: "Grain sacks",
    family: "grain-sacks",
    container: true,
    burns: "cloth",
    contents: { grain: 2 },
  },
  flowerTub: {
    shove: { as: "free", mass: 1 },
    rarity: 0.8,
    solid: true,
    name: "Planted tub",
    family: "flower-tub",
    variants: 4,
  },
  chest: {
    shove: { as: "free", mass: 1.4 },
    solid: true,
    name: "Wooden chest",
    family: "bound-chest",
    portable: true,
    container: true,
    breakable: "wood",
  },
  cookingPot: {
    shove: { as: "free", mass: 0.7 },
    solid: true,
    name: "Cooking pot",
    family: "cooking-pot",
    portable: true,
    container: true,
    tips: true,
  },
  strappedChest: {
    shove: { as: "free", mass: 1.6 },
    solid: true,
    name: "Strapped chest",
    family: "strapped-chest",
    portable: true,
    container: true,
    breakable: "wood",
  },
  paintedChest: {
    shove: { as: "free", mass: 1.4 },
    solid: true,
    name: "Painted chest",
    family: "painted-chest",
    portable: true,
    container: true,
    breakable: "wood",
  },
  /** Wild stone, not yard furniture: placed by the land rather than a
   * settlement, and drawn from the nature atlas in the local stone colour. */
  boulder: {
    solid: true,
    portable: true,
    name: "Boulder",
    family: "boulder",
    shove: { as: "free", mass: 2.6, rolls: true },
  },
  outcrop: {
    solid: true,
    name: "Rock outcrop",
    family: "boulder",
  },
  /** A field rock lifted off the ground, which it was drawn as. */
  fieldStone: {
    solid: true,
    portable: true,
    name: "Rock",
    family: "boulder",
    shove: { as: "free", mass: 1.2, rolls: true },
  },
  crate: {
    shove: { as: "free", mass: 1 },
    rarity: 0.7,
    where: "worksite",
    solid: true,
    name: "Transport crate",
    family: "crate",
    portable: true,
    container: true,
    breakable: "wood",
  },
  barrel: {
    shove: { as: "free", mass: 1 },
    solid: true,
    name: "Wooden barrel",
    family: "barrel",
    portable: true,
    container: true,
    breakable: "wood",
  },
  bucket: {
    shove: { as: "free", mass: 0.5, rolls: true },
    rarity: 0.6,
    solid: true,
    name: "Wooden pail",
    family: "bucket",
    portable: true,
    container: true,
    breakable: "wood",
    tips: true,
  },
  well: {
    solid: true,
    name: "Communal well",
    family: "well",
    drink: true,
  },
  roofedWell: {
    solid: true,
    name: "Roofed well",
    family: "framed-well",
    drink: true,
  },
  spring: {
    solid: true,
    name: "Spring-water basin",
    family: "trough",
    drink: true,
  },
  trough: {
    shove: { as: "free", mass: 2 },
    solid: true,
    name: "Animal trough",
    family: "trough",
    container: true,
    contents: { water: 4 },
  },
  townWell: {
    solid: true,
    name: "Public well",
    family: "town-well",
    drink: true,
  },
  sickle: {
    shove: { as: "free", mass: 0.3 },
    solid: true,
    name: "Sickle",
    family: "sickle",
    portable: true,
    strike: true,
    attack: "hook",
    tool: "scythe",
  },
  axe: {
    shove: { as: "free", mass: 0.4 },
    solid: true,
    name: "Hafted axe",
    family: "hoe",
    portable: true,
    strike: true,
    tool: "axe",
  },
  pick: {
    shove: { as: "free", mass: 0.4 },
    solid: true,
    name: "Pickaxe",
    family: "pick",
    portable: true,
    strike: true,
    tool: "pick",
  },
  dryingRack: {
    where: "worksite",
    solid: true,
    name: "Drying rack",
    family: "drying-rack",
    burns: "wood",
    visualClearance: [2, 2, 3, 0],
    container: true,
    variants: 4,
  },
  pump: {
    solid: true,
    name: "Hand pump",
    family: "pump",
    drink: true,
  },
  spade: {
    shove: { as: "free", mass: 0.4 },
    solid: true,
    name: "Spade",
    family: "spade",
    portable: true,
    strike: true,
    tool: "spade",
  },
  shovel: {
    shove: { as: "free", mass: 0.4 },
    solid: true,
    name: "Long shovel",
    family: "shovel",
    portable: true,
    strike: true,
    tool: "spade",
    // A navvy's shovel opens the cell you face and the one beyond it.
    sweep: 2,
    where: "worksite",
  },
  scythe: {
    shove: { as: "free", mass: 0.4 },
    solid: true,
    name: "Scythe",
    family: "scythe",
    portable: true,
    strike: true,
    tool: "scythe",
    // A swathe, not a handful: four cells to the sickle's one.
    sweep: 2,
    where: "worksite",
  },
  sheaf: {
    solid: true,
    name: "Sheaf of grain",
    family: "sheaf",
    container: true,
    breakable: "fiber",
    contents: { grain: 2 },
  },
  anvil: {
    shove: { as: "free", mass: 3.2 },
    solid: true,
    name: "Anvil and block",
    family: "anvil",
  },
  loom: {
    solid: true,
    name: "Upright loom",
    family: "loom",
    burns: "wood",
  },
  bench: {
    shove: { as: "free", mass: 1.2 },
    solid: true,
    name: "Bench",
    family: "bench",
    burns: "wood",
  },
  stool: {
    topples: true,
    shove: { as: "free", mass: 0.5 },
    solid: true,
    name: "Stool",
    family: "stool",
    portable: true,
    burns: "wood",
    tips: true,
  },
  privyShed: {
    solid: true,
    name: "Privy",
    family: "privy-shed",
    where: "privy",
    door: true,
    burns: "wood",
  },
  privyScreen: {
    solid: true,
    name: "Screened pit",
    family: "privy-screen",
    where: "privy",
  },
  privyBench: {
    solid: true,
    name: "Public latrine",
    family: "privy-bench",
    where: "privy",
  },
  privyStone: {
    solid: true,
    name: "Stone privy",
    family: "privy-stone",
    where: "privy",
    door: true,
  },
  privyNightSoil: {
    solid: true,
    name: "Privy",
    family: "privy-nightsoil",
    where: "privy",
    door: true,
  },
  privyOuthouse: {
    solid: true,
    name: "Outhouse",
    family: "privy-outhouse",
    where: "privy",
    door: true,
  },
  privyMidden: {
    solid: true,
    name: "Midden",
    family: "privy-midden",
    muck: true,
    where: "privy",
    variants: 6,
  },
  communalMidden: {
    solid: true,
    name: "Midden",
    family: "midden",
    muck: true,
    variants: 6,
    span: [1, 0],
    visualClearance: [2, 2, 1, 0],
  },
  privyDung: {
    solid: true,
    name: "Dung heap",
    family: "privy-dung",
    where: "privy",
  },
  granaryStaddle: {
    solid: true,
    name: "Granary",
    family: "granary-staddle",
    container: true,
    contents: { grain: 12 },
    where: "worksite",
  },
  granaryMud: {
    solid: true,
    name: "Granary",
    family: "granary-mud",
    container: true,
    contents: { grain: 12 },
    where: "worksite",
  },
  granaryStilt: {
    solid: true,
    name: "Granary",
    family: "granary-stilt",
    container: true,
    contents: { grain: 12 },
    where: "worksite",
  },
  granaryClay: {
    solid: true,
    name: "Grain silo",
    family: "granary-clay",
    container: true,
    contents: { grain: 12 },
    where: "worksite",
  },
  // Both hang above head height, so neither blocks the cell it stands on.
  shopSignEuro: {
    solid: false,
    name: "Shop sign",
    family: "sign-hanging",
    // One board per trade, plus a bell for a house that is not a shop.
    variants: 7,
  },
  shopSignSouk: {
    solid: false,
    name: "Shop sign",
    family: "sign-souk",
    // The same seven trades as the European board, hung rather than painted.
    variants: 7,
  },
  doorLantern: {
    solid: false,
    name: "Door lanterns",
    family: "door-lantern",
  },
  hitchingPost: {
    solid: true,
    name: "Hitching post",
    family: "hitching-post",
  },
  beamScale: {
    solid: true,
    name: "Beam scale",
    family: "beam-scale",
  },
  plough: {
    shove: { as: "axle", axis: "x", mass: 2.2 },
    solid: true,
    name: "Plough",
    family: "plough",
    where: "worksite",
  },
  waterButt: {
    solid: true,
    name: "Water butt",
    family: "water-butt",
    container: true,
    contents: { water: 6 },
    where: "backyard",
  },
  rake: {
    shove: { as: "free", mass: 0.3 },
    solid: true,
    name: "Rake",
    family: "rake",
    portable: true,
    strike: true,
    attack: "rake",
    where: "backyard",
  },
  pitchfork: {
    shove: { as: "free", mass: 0.3 },
    solid: true,
    name: "Pitchfork",
    family: "pitchfork",
    portable: true,
    strike: true,
    attack: "thrust",
    where: "backyard",
  },
  beehive: {
    solid: true,
    name: "Beehive",
    family: "beehive",
    where: "worksite",
  },
  hideFrame: {
    solid: true,
    name: "Hide on a drying frame",
    family: "hide-frame",
    visualClearance: [1, 1, 3, 0],
    where: "worksite",
  },
  knappingFloor: {
    solid: false,
    name: "Knapping floor",
    family: "knapping-floor",
    where: "worksite",
  },
  warpLoom: {
    solid: true,
    name: "Warp-weighted loom",
    family: "warp-loom",
    where: "worksite",
  },
  grainPit: {
    solid: false,
    name: "Storage pit",
    family: "grain-pit",
    container: true,
    contents: { grain: 3 },
  },
  skullPost: {
    solid: true,
    name: "Skull on a post",
    family: "skull-post",
    variants: 4,
  },
  shaduf: {
    solid: true,
    name: "Shaduf",
    family: "shaduf",
    drink: true,
  },
  zir: {
    shove: { as: "free", mass: 1.8 },
    solid: true,
    name: "Zir water jar",
    family: "zir",
    container: true,
    breakable: "clay",
    contents: { water: 4 },
  },
  pipeHive: {
    solid: true,
    name: "Clay pipe hives",
    family: "pipe-hive",
    where: "worksite",
  },
  logHive: {
    solid: true,
    name: "Log hive",
    family: "log-hive",
    where: "worksite",
  },
  calabash: {
    shove: { as: "free", mass: 0.3, rolls: true },
    rarity: 0.5,
    solid: true,
    name: "Calabash",
    family: "calabash",
    portable: true,
    container: true,
    breakable: "wood",
    contents: { water: 2 },
  },
  poundingMortar: {
    shove: { as: "free", mass: 1.4 },
    solid: true,
    name: "Mortar and pestle",
    family: "pounding-mortar",
    container: true,
    tips: true,
  },
  metate: {
    shove: { as: "free", mass: 1.4 },
    solid: true,
    name: "Metate and mano",
    family: "metate",
    tips: true,
    variants: 4,
  },
  quern: {
    solid: true,
    name: "Rotary quern",
    family: "quern",
    variants: 2,
    tips: true,
  },
  choppingBlock: {
    solid: true,
    name: "Chopping block",
    family: "chopping-block",
    where: "backyard",
  },
  tripHammer: {
    solid: true,
    name: "Foot trip-hammer",
    family: "trip-hammer",
    where: "worksite",
    span: [1, 0],
    visualClearance: [1, 2, 1, 0],
    variants: 4,
  },
  travois: {
    solid: true,
    name: "Travois",
    family: "travois",
    variants: 1,
    span: [2, 0],
    visualClearance: [2, 2, 1, 0],
  },
  washTub: {
    shove: { as: "free", mass: 1.2 },
    solid: true,
    name: "Wash tub",
    family: "wash-tub",
    where: "backyard",
    breakable: "wood",
    variants: 4,
  },
  grindstone: {
    solid: true,
    name: "Grindstone",
    family: "grindstone",
    where: "worksite",
    variants: 4,
  },
  backstrapLoom: {
    name: "Backstrap loom",
    family: "backstrap-loom",
    variants: 2,
    where: "backyard",
    visualClearance: [1, 1, 0, 0],
  },
  dungStack: {
    solid: true,
    name: "Dung-cake stack",
    family: "dung-stack",
    variants: 2,
    where: "backyard",
  },
  dugout: {
    solid: true,
    name: "Dugout canoe",
    family: "dugout",
    variants: 2,
    span: [2, 0],
    visualClearance: [3, 3, 1, 0],
  },
  kiln: {
    solid: true,
    where: "worksite",
    name: "Pottery kiln",
    family: "kiln",
    variants: 2,
    visualClearance: [2, 2, 5, 0],
  },
  mudBricks: {
    where: "worksite",
    span: [1, 0],
    name: "Drying mud bricks",
    family: "mud-bricks",
    variants: 2,
  },
  fishingNets: {
    solid: true,
    span: [1, 0],
    name: "Nets on drying poles",
    family: "fishing-nets",
    variants: 4,
  },
  threshingFloor: {
    where: "worksite",
    visualClearance: [1, 1, 0, 0],
    name: "Threshing floor",
    family: "threshing-floor",
    variants: 1,
  },
  leverPress: {
    solid: true,
    where: "worksite",
    span: [1, 0],
    name: "Beam press",
    family: "lever-press",
    variants: 2,
    visualClearance: [3, 4, 4, 1],
  },
  tanningPits: {
    solid: true,
    where: "worksite",
    span: [1, 0],
    name: "Tanning pits",
    family: "tanning-pits",
    variants: 2,
  },
  dyeVats: {
    solid: true,
    where: "worksite",
    name: "Indigo dye vats",
    family: "dye-vats",
    variants: 6,
  },
  riceRack: {
    solid: true,
    span: [1, 0],
    name: "Rice-drying rack",
    family: "rice-rack",
    variants: 2,
  },
  bloomery: {
    solid: true,
    where: "worksite",
    name: "Bloomery furnace",
    family: "bloomery",
    variants: 2,
    visualClearance: [2, 4, 5, 1],
  },
  saddleStand: {
    shove: { as: "free", mass: 0.8 },
    solid: true,
    where: "backyard",
    name: "Saddle on a stand",
    family: "saddle-stand",
    variants: 4,
  },
  charpoy: {
    shove: { as: "free", mass: 1.0 },
    solid: true,
    name: "Rope bed",
    family: "charpoy",
    where: "backyard",
    visualClearance: [2, 2, 2, 0],
  },
  milkChurn: {
    shove: { as: "free", mass: 1.2, rolls: true },
    solid: true,
    name: "Milk churn",
    family: "milk-churn",
    container: true,
    lid: true,
    tips: true,
    portable: true,
    where: "worksite",
  },
  farmCart: {
    shove: { as: "axle", axis: "x", mass: 2.4 },
    solid: true,
    name: "Farm cart",
    family: "farm-cart",
    container: true,
    where: "worksite",
  },
  firepit: {
    solid: true,
    name: "Shared firepit",
    family: "hearth",
    fire: true,
    variants: 1,
    visualClearance: [2, 2, 2, 1],
  },
  campHearth: {
    solid: true,
    name: "Camp fire",
    family: "camp-hearth",
    fire: true,
    variants: 1,
    span: [1, 0],
    seats: "stone",
  },
  communalHearth: {
    solid: true,
    name: "Village hearth",
    family: "communal-hearth",
    fire: true,
    variants: 1,
    span: [1, 0],
    seats: "log",
  },
  councilFire: {
    solid: true,
    name: "Council fire",
    family: "council-fire",
    fire: true,
    variants: 1,
    span: [1, 0],
    seats: "log",
  },
  earthOven: {
    solid: true,
    name: "Earth oven",
    family: "earth-oven",
    fire: true,
    variants: 1,
    span: [1, 0],
    seats: "mat",
  },
  threeStoneHearth: {
    solid: true,
    name: "Three-stone hearth",
    family: "three-stone-hearth",
    fire: true,
    variants: 1,
    visualClearance: [2, 2, 3, 1],
  },
  longFire: {
    solid: true,
    name: "Long fire",
    family: "long-fire",
    fire: true,
    variants: 1,
    span: [2, 0],
    seats: "log",
  },
  /** Seating set round a big fire. */
  seatLog: {
    shove: { as: "free", mass: 1.6 },
    solid: true,
    name: "Log seat",
    family: "seat-log",
  },
  seatStone: {
    solid: true,
    name: "Sitting stone",
    family: "seat-stone",
  },
  seatMat: {
    solid: false,
    name: "Woven mat",
    family: "seat-mat",
  },
  // Set out for a gathering and taken in again; never placed with a settlement.
  trestleTable: {
    solid: true,
    span: [1, 0],
    name: "Trestle table",
    family: "trestle-table",
  },
  roundTable: {
    solid: true,
    name: "Round table",
    family: "round-table",
  },
  foodTray: {
    solid: false,
    name: "Shared meal",
    family: "food-tray",
  },
  floorCarpet: {
    solid: false,
    name: "Carpet",
    family: "floor-carpet",
  },
  diningCouch: {
    solid: true,
    name: "Dining couch",
    family: "dining-couch",
  },
  festoon: {
    solid: false,
    name: "Festoon",
    family: "festoon",
  },
  wrestlingRing: {
    solid: false,
    name: "Wrestling ring",
    family: "wrestling-ring",
    variants: 4,
    underfoot: true,
  },
  graveMound: {
    solid: true,
    name: "Grave",
    family: "grave-mound",
  },
  festivalDrum: {
    solid: true,
    name: "Drum",
    family: "festival-drum",
  },
  censer: {
    solid: false,
    name: "Incense burner",
    family: "censer",
    variants: 2,
  },
  tradeGoods: {
    solid: true,
    name: "Trade goods",
    family: "trade-goods",
  },
  bakeOven: {
    solid: true,
    name: "Communal bake oven",
    family: "oven",
    fire: true,
    visualClearance: [2, 2, 4, 0],
  },
  fireBasket: {
    solid: true,
    name: "Iron fire basket",
    family: "fire-basket",
    fire: true,
    variants: 1,
  },
  drumFire: {
    solid: true,
    name: "Oil-drum fire",
    family: "oil-drum",
    fire: true,
    variants: 1,
  },
  woodpile: {
    where: "worksite",
    solid: true,
    name: "Firewood stack",
    family: "woodpile",
    burns: "wood",
    visualClearance: [1, 1, 2, 0],
    container: true,
    contents: { wood: 3 },
  },
  grinder: {
    solid: true,
    name: "Grinding stone",
    family: "grinder",
    // The atlas only carries two; the default of three asked for a frame
    // that does not exist and Phaser warned on every draw.
    variants: 2,
  },
  dustbin: {
    topples: true,
    shove: { as: "free", mass: 0.8 },
    rarity: 0.5,
    where: "backyard",
    solid: true,
    name: "Galvanised bin",
    family: "dustbin",
    container: true,
    lid: true,
    breakable: "metal",
    tips: true,
  },
  wheelieBin: {
    topples: true,
    shove: { as: "free", mass: 0.6 },
    solid: true,
    name: "Wheeled bin",
    family: "wheelie-bin",
    container: true,
    lid: true,
    tips: true,
    variants: 4,
  },
  streetBin: {
    solid: true,
    name: "Litter bin",
    family: "street-bin",
    container: true,
  },
  pavementBoard: {
    topples: true,
    solid: true,
    name: "Pavement board",
    family: "pavement-board",
  },
  drum: {
    topples: true,
    shove: { as: "free", mass: 1.5 },
    where: "worksite",
    solid: true,
    name: "Steel drum",
    family: "steel-drum",
    container: true,
    contents: { water: 6 },
    tips: true,
  },
  barrow: {
    shove: { as: "axle", axis: "x", mass: 1.4 },
    where: "worksite",
    solid: true,
    name: "Wheelbarrow",
    family: "wheelbarrow",
    container: true,
  },
  handcart: {
    shove: { as: "axle", axis: "x", mass: 1.6 },
    where: "worksite",
    solid: true,
    name: "Handcart",
    family: "handcart",
    container: true,
  },
  stencilCrate: {
    shove: { as: "free", mass: 0.8 },
    solid: true,
    name: "Shipping case",
    family: "stencil-crate",
    container: true,
    breakable: "wood",
  },
  coalSacks: {
    shove: { as: "free", mass: 1.4 },
    solid: true,
    name: "Coal sacks",
    family: "coal-sacks",
    container: true,
  },
  newspapers: {
    shove: { as: "free", mass: 0.4 },
    rarity: 0.5,
    solid: true,
    name: "Bundled newspapers",
    family: "newspapers",
    breakable: "paper",
  },
  bikeRack: {
    solid: false,
    name: "Bicycle rack",
    family: "bike-rack",
  },
  bikePump: {
    solid: true,
    name: "Bicycle pump",
    family: "bike-pump",
  },
  bikeRamp: {
    solid: false,
    name: "Jump",
    family: "bike-ramp",
  },
  jerrycans: {
    shove: { as: "free", mass: 0.7 },
    rarity: 0.6,
    solid: true,
    name: "Jerrycans",
    family: "jerrycans",
    container: true,
    contents: { water: 4 },
  },
  pallets: {
    shove: { as: "free", mass: 0.8 },
    where: "worksite",
    solid: true,
    name: "Stacked pallets",
    family: "pallets",
  },
  amphoraStack: {
    solid: true,
    name: "Amphorae in sand",
    family: "amphora-stack",
    container: true,
  },
  hurdle: {
    shove: { as: "free", mass: 0.6 },
    solid: true,
    name: "Wattle hurdle",
    family: "hurdle",
  },
  logPile: {
    solid: true,
    name: "Log pile",
    family: "log-pile",
  },
  washingLine: {
    where: "backyard",
    solid: true,
    name: "Washing line",
    family: "washing-line",
    burns: "cloth",
    variants: 6,
  },
  plastic: {
    shove: { as: "free", mass: 0.3 },
    rarity: 0.35,
    solid: true,
    name: "Plastic bucket",
    family: "plastic-bin",
    portable: true,
    container: true,
    breakable: "plastic",
    tips: true,
  },
  carton: {
    shove: { as: "free", mass: 0.3 },
    solid: true,
    name: "Cardboard carton",
    family: "cardboard-box",
    portable: true,
    container: true,
    lid: true,
    breakable: "paper",
  },
  iceChest: {
    solid: true,
    name: "Ice chest",
    family: "ice-chest",
    container: true,
    lid: true,
    variants: 2,
  },
  /** Carried out to the rows and home again, never left lying in a yard. */
  hoe: {
    solid: false,
    name: "Hoe",
    family: "hoe",
    portable: true,
    strike: true,
  },
  "digging-stick": {
    solid: false,
    name: "Digging stick",
    family: "stick",
    portable: true,
    strike: true,
    burns: "wood",
    variants: 1,
  },
  stick: {
    solid: false,
    name: "Stout stick",
    family: "stick",
    burns: "wood",
    portable: true,
    strike: true,
    variants: 1,
  },
  /** The hunting weapon of every period before the gun, and most after. */
  spear: {
    solid: false,
    name: "Spear",
    family: "spear",
    portable: true,
    strike: true,
    attack: "thrust",
    where: "backyard",
  },
  /** The same length of wood, found rather than kept: it lies under trees in
   * every period, so there is always something to hand to swing. */
  branch: {
    solid: false,
    name: "Fallen branch",
    family: "stick",
    portable: true,
    strike: true,
    variants: 1,
  },
  ...furnitureProps,
};
export { propKit } from "./selection";
export type { PropContext, PropKit } from "./selection";
