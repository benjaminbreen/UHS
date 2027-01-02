import type {
  aprons,
  bags,
  neckwear,
  OrnamentMetal,
  trimPatterns,
  hairOrnaments,
  hatTrims,
  waistcoats,
  shawls,
  drapes,
  hairdresses,
  shaves,
  makeups,
  silhouettes,
  masks,
  headLoads,
  handwork,
  hoods,
  sidearms,
  armours,
  shields,
  shieldMarks,
  wristwear,
  eyewear,
  beltStyles,
  motifs,
  footwear,
  garments,
  headwear,
  leggings,
  sleeveStyles,
} from "../../../core/character";
import type { CharacterScope, Rank } from "../context-types";
import type { DyeId, Material } from "./cloth";
import type { neckStyles } from "../../../core/character";

export type Garment = (typeof garments)[number];
export type Headwear = (typeof headwear)[number];
export type Leggings = (typeof leggings)[number];
export type Footwear = (typeof footwear)[number];
export type Belt = (typeof beltStyles)[number];
export type Sleeves = (typeof sleeveStyles)[number];

export const ageBands = ["child", "youth", "adult", "elder"] as const;
export type AgeBand = (typeof ageBands)[number];
/** Not a researched class system: four rungs, enough to tell a bowler from a
 * flat cap. Societies without the distinction simply do not key on it.
 * `elite` is deliberately vanishingly rare — the emperor, not the merchant —
 * and anything offered to `wealthy` is also offered to them. */
export const means = ["poor", "common", "wealthy", "elite"] as const;
export type Means = (typeof means)[number];
export type Sex = "male" | "female" | "unspecified";

/** Who an option is for. An absent field means it applies to anyone, so the
 * common case stays one line. */
export type WearerScope = {
  sex?: readonly Sex[];
  ages?: readonly AgeBand[];
  means?: readonly Means[];
  /** For dress that marked station rather than purse: a rich grocer still
   * wore a bowler. */
  ranks?: readonly Rank[];
  standing?: readonly ("free" | "unfree")[];
  livelihoods?: readonly string[];
  /** Tags read off the person's stated role: soldier, sailor, astronaut,
   * aristocrat. How a world-weaver prompt reaches the wardrobe. */
  roles?: readonly string[];
  /** Younger than this many years: boys were breeched at about six. */
  under?: number;
};
/** One choice in a slot. `weight` defaults to 1. `share` offers it to only
 * that fraction of wearers, the same ones for every option with that share,
 * and leaves the rest to the next kit. A range picks a band of the same
 * roll, so looks that share a place can be kept apart. */
export type Option<T> = WearerScope & { value: T; weight?: number; garments?: readonly Garment[]; share?: number | readonly [number, number] };

/** Everything a kit may say about how people here dress. Every slot is
 * optional: a kit that only knows about hats says only that, and the rest
 * falls through to whatever covers this place and date more broadly. */
export type GarmentKit = {
  id: string;
  label: string;
  scope: CharacterScope;
  /** Overlays that beat ordinary regional dress whatever their scope: a
   * uniform, a pressure suit, court dress. Default 0. */
  priority?: number;
  /** Herding and village dress: someone in town, industrial or modern work
   * falls through to the next kit, so a railway labourer in Denver in 1880
   * is not in a breechcloth. */
  village?: boolean;
  garment?: readonly Option<Garment>[];
  headwear?: readonly Option<Headwear>[];
  leggings?: readonly Option<Leggings>[];
  footwear?: readonly Option<Footwear>[];
  belt?: readonly Option<Belt>[];
  sleeves?: readonly Option<Sleeves>[];
  cut?: readonly Option<"straight" | "fitted" | "full">[];
  front?: readonly Option<"closed" | "open" | "cross">[];
  /** Worn over the garment. A mantle stops at the elbow; a cloak falls to
   * the hem. */
  over?: readonly Option<"none" | "cloak" | "mantle" | "shoulder-cloth" | "kataginu" | "shroud">[];
  /** A hex colour for the cloak when it is not the garment's: the Dominican's black over white. */
  overColor?: readonly Option<string>[];
  /** What cloth was available here, and what could be got onto it. Resolved
   * per slot like everything else, so a kit can change the dyes and inherit
   * the silhouettes. */
  material?: readonly Option<Material>[];
  ornament?: readonly Option<OrnamentMetal>[];
  dye?: readonly Option<DyeId>[];
  /** The trim's dye where it was set rather than chosen: a regiment's facings. */
  trim?: readonly Option<DyeId>[];
  motif?: readonly Option<Motif>[];
  eyewear?: readonly Option<(typeof eyewear)[number]>[];
  /** A kit that says nothing leaves the base roll's necklace alone. */
  neck?: readonly Option<"none" | (typeof neckStyles)[number]>[];
  accessory?: readonly Option<Accessory>[];
  apron?: readonly Option<(typeof aprons)[number]>[];
  bag?: readonly Option<(typeof bags)[number]>[];
  wrist?: readonly Option<(typeof wristwear)[number]>[];
  neckwear?: readonly Option<(typeof neckwear)[number]>[];
  trimPattern?: readonly Option<(typeof trimPatterns)[number]>[];
  hairOrnament?: readonly Option<(typeof hairOrnaments)[number]>[];
  hatTrim?: readonly Option<(typeof hatTrims)[number]>[];
  waistcoat?: readonly Option<(typeof waistcoats)[number]>[];
  shawl?: readonly Option<(typeof shawls)[number]>[];
  drape?: readonly Option<(typeof drapes)[number]>[];
  hairdress?: readonly Option<(typeof hairdresses)[number]>[];
  shave?: readonly Option<(typeof shaves)[number]>[];
  makeup?: readonly Option<(typeof makeups)[number]>[];
  /** A hex colour the hair is dyed or bleached. */
  hairDye?: readonly Option<string>[];
  /** The colour of a draped cloth. */
  drapeDye?: readonly Option<string>[];
  silhouette?: readonly Option<(typeof silhouettes)[number]>[];
  mask?: readonly Option<(typeof masks)[number]>[];
  headLoad?: readonly Option<(typeof headLoads)[number]>[];
  handwork?: readonly Option<(typeof handwork)[number]>[];
  hood?: readonly Option<(typeof hoods)[number]>[];
  sidearm?: readonly Option<(typeof sidearms)[number]>[];
  armour?: readonly Option<(typeof armours)[number]>[];
  /** A hex colour: iron, bronze, lacquer or quilt. */
  armourColor?: readonly Option<string>[];
  shield?: readonly Option<(typeof shields)[number]>[];
  shieldColor?: readonly Option<string>[];
  shieldMark?: readonly Option<(typeof shieldMarks)[number]>[];
  backFlag?: readonly Option<string>[];
};
/** What a person goes about with in hand. The weapons are inventory items too. */
export type Accessory = "none" | "walking-cane" | "fan" | "spear" | "halberd" | "glaive" | "musket" | "bow" | "macuahuitl" | "crossbow" | "sling"
  | "beads" | "alms-bowl" | "censer" | "ledger" | "water-pole" | "carrying-pole" | "lamp-pole" | "sweep-brush" | "lute" | "drum" | "flute"
  | "rifle" | "harpoon" | "paddle" | "scales" | "briefcase" | "doctor-bag" | "cudgel" | "pistol"
  // The street trades' kit.
  | "hand-bell" | "clappers" | "lantern" | "grinder-wheel" | "grinder-bench" | "fish-tubs" | "juice-urn"
  | "balloons" | "barrel-organ" | "water-skin" | "haw-pole";
export type Motif = (typeof motifs)[number];
export type WardrobeSlot = Exclude<
  keyof GarmentKit,
  "id" | "label" | "scope" | "priority" | "village"
>;
export const wardrobeSlots = [
  "garment",
  "sleeves",
  "cut",
  "front",
  "headwear",
  "leggings",
  "footwear",
  "belt",
  "over",
  "material",
  "ornament",
  "dye",
  "trim",
  "motif",
  "eyewear",
  "neck",
  "accessory",
  "apron",
  "bag",
  "wrist",
  "neckwear",
  "trimPattern",
  "hairOrnament",
  "hatTrim",
  "waistcoat",
  "shawl",
  "drape",
  "hairdress",
  "shave",
  "makeup",
  "hairDye",
  "drapeDye",
  "silhouette",
  "mask",
  "headLoad",
  "handwork",
  "overColor",
  "hood",
  "sidearm",
  "armour",
  "armourColor",
  "shield",
  "shieldColor",
  "shieldMark",
  "backFlag",
] as const;

/** The person a kit is dressing. Everything but `id` is optional: an actor
 * generated before origins existed still gets dressed. */
export type Wearer = {
  id: string;
  /** The cut already chosen for this outfit, when buying its cloth. */
  garment?: Garment;
  sex?: Sex;
  age?: number;
  standing?: "free" | "unfree";
  livelihood?: string;
  /** Where the work places them; narrows the wealth roll when `means` is absent. */
  rank?: Rank;
  means?: Means;
  roles?: readonly string[];
  /** Matched against a kit's `scope.communities`; the place's own when absent. */
  community?: string;
};
export function ageBandOf(age: number | undefined): AgeBand {
  if (age === undefined) return "adult";
  return age < 13 ? "child" : age < 20 ? "youth" : age < 55 ? "adult" : "elder";
}
