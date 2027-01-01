import type { PersonBrief } from "./brief";
import type { CharacterAppearance, WearSlot } from "./character";
import type { Flop, Form, Made, Take } from "./making";
import type { LandscapeStyle } from "../content/graphics/landscapes";
import type { WorldSetting } from "../content/geography/types";
export type PackId = string;
export type Point = { x: number; y: number };
export type TownGateway = {
  opening: Point[];
  outward: Point;
  jambs: [Point, Point];
  covered: boolean;
};
export type Position = Point & { space: string };
/** Built-in ids are plain words; items invented during play are prefixed "x-". */
export type ItemId = string;
export type Inventory = Partial<Record<ItemId, number>>;
export type Evidence = {
  id: string;
  title: string;
  statement: string;
  /** Omitted by content that cites a source instead of grading itself. */
  status?: "documented" | "inferred" | "hypothesis" | "fictional";
  url: string;
  limitation?: string;
};
export type ItemDef = {
  id: ItemId;
  name: string;
  sprite: string;
  value: number;
  /** A wearable: the slot it occupies and the look it adds when worn. */
  wear?: { slot: WearSlot; look: Partial<CharacterAppearance["wearing"]>; ornament?: Pick<NonNullable<CharacterAppearance["adornment"]>, "ears" | "nose" | "lip"> };
  /** Can be taken in hand. `strike` means it swings; `edge` means it cuts
   * rather than thumps. */
  hand?: { strike?: boolean; edge?: boolean; weapon?: "spear" };
  /** Hunger relieved when eaten. */
  edible?: number;
  /** Health change when eaten. */
  health?: number;
  description?: string;
  flammable?: boolean;
  floats?: boolean;
  /** Made by hand from two things; picks its shape and colours. */
  made?: Made;
};
/** All 0-100. The first four drive checks; the rest colour dialogue. */
export type Stats = {
  strength: number;
  agility: number;
  endurance: number;
  wit: number;
  openness: number;
  conscientiousness: number;
  extraversion: number;
  agreeableness: number;
  neuroticism: number;
};
export type HouseholdPurchase = {
  good: string;
  from: string;
  seller?: string;
  product?: string;
};
export type Household = {
  id: string;
  members: string[];
  residence?: string;
  home: Position;
  storeId: string;
  /** What has happened to it, oldest first. Generated as a life story, and
   * added to when something is taken from it. */
  history?: HouseholdEvent[];
  /** 0-1: what it has to spend once its history is counted, not its rank. */
  fortune?: number;
  /** Children too small to be out in the street, counted rather than drawn. */
  infants?: number;
  /** How many of those are under two: carried, and at the breast. */
  babies?: number;
  /** A baby sent out of the house to a wet nurse. */
  nurse?: "out";
  familyPlans?: { kind: "seek-match"; subject: string }[];
  /** Someone of the house died in play; the house keeps to itself until then. */
  /** `since` is the death, where it happened in play: the burial is the day after. */
  mourning?: { name: string; until: number; since?: number };
  /** A member put to a public punishment until then. */
  sentence?: { who: string; how: string; until: number };
  /** Goods from `goods.ts` it makes for others. */
  makes?: string[];
  producers?: Record<string, string>;
  products?: Record<string, string>;
  needs?: string[];
  /** Where it gets what it does not make: a good and the household it buys from. */
  buys?: HouseholdPurchase[];
  owes?: string;
  credit?: HouseholdPurchase & {
    debtor: string;
    amount: number;
    reason: "household" | "hardship";
    repayment: "money" | "produce";
  };
};
export type Economy = {
  /** Hour the ledger has been run up to. */
  hour: number;
  /** Goods on hand, by household. */
  stock: Record<string, Record<string, number>>;
  /** Needed goods each household's seller could not supply this hour. */
  short: Record<string, string[]>;
  /** The player's place in today's work: stages done, on which day; how it
   * is going, what the wage has gained or lost, the lines kept from its
   * cards, and the card still waiting for an answer. */
  work?: { day: number; stage: number; cart?: string; delivered?: boolean; quality?: number; pay?: number; lines?: string[]; card?: string; who?: string; /** Where the waiting card happens, as its text names it. */ place?: string; done?: boolean; drawn?: number; catch?: number; landed?: Inventory; harvest?: number; since?: number; tubs?: number };
  /** The day the household plot was last seen to. */
  side?: number;
  /** The seasons the household's field was last sown and weeded, which the harvest pays back. */
  farm?: { sown?: number; weeded?: number };
  /** The season the year's claim on the grain was last collected. */
  collected?: number;
  /** Grain each household could not spare at the last collection, still owed. */
  arrears?: Record<string, number>;
  /** The collector's day: the farms still to visit, in order; when they
   * reached the first, and whether the player has been asked and has paid. */
  rounds?: { by: string; stops: string[]; since?: number; met?: "asked" | "paid" };
};
/** The account of a day, shown on waking. */
export type Evening = {
  day: number;
  /** What happened, in the order it did: the day's choices and the plot's turns. */
  chain?: string[];
  owing?: { title: string; line: string };
  season?: string;
  work?: {
    activity: string;
    stages: number;
    done: number;
    made: Record<string, number>;
  };
  stock: { good: string; n: number; cap: number }[];
  regard: { id: string; delta: number }[];
  pests?: number;
  short: Record<string, number>;
  households: number;
  tomorrow: { condition: string; label: string; tempC: number };
  inn?: { name: string; room?: string; healed: number; fatigueCleared: number; injuryEased?: boolean; meal?: string };
};
export type HouseholdEvent = {
  year: number;
  kind:
    | "wed"
    | "born"
    | "died"
    | "left"
    | "joined"
    | "built"
    | "inherited"
    | "moved"
    | "fire"
    | "good-year"
    | "bad-year"
    | "robbed";
  name?: string;
  /** Who they were to the householder: "wife", "son", "mother"; for a bad year, what went wrong. */
  as?: string;
  /** What a death in play was of, as `Actor.dead` words it. */
  cause?: string;
};
/** Where someone who has had enough of the player goes. */
export type WalkOff = "home" | "friend" | "authority" | "away";
export type SocialRelation = {
  other: string;
  /** The reverse link, needed because a master may have servants or apprentices. */
  reciprocal?: SocialRelation["kind"];
  /** What `other` is to this person. */
  kind:
    | "partner"
    | "parent"
    | "child"
    | "co-resident"
    | "servant"
    | "apprentice"
    | "master"
    | "friend"
    | "parent-in-law"
    | "child-in-law"
    /** Godparent, wedding sponsor or sworn sibling: kin by ceremony. */
    | "ritual-kin";
};
export type Resource = {
  item: ItemId;
  capacity: number;
  regrowSeconds: number;
  seasons: string[];
  readyAt: number;
  /** Recent taking, halving each week; slows the next regrowth. */
  strain?: number;
  takenAt?: number;
};
export type CharacterOrigin = {
  revision: 1;
  profile: string;
  community: string;
  belief?: string;
  nameKit?: string;
  nameTradition?: string;
  nameRegion?: string;
  sex?: "unspecified" | "male" | "female";
  standing?: "free" | "unfree";
  nameFormat?: string;
  nameFamilies?: string[];
  namePersonal?: string;
  nameParentPersonal?: string;
  livelihood: string;
  /** The title as drawn; a belief-driven office resolves per person. */
  roleLabel?: string;
  specialty?: string;
  notes: string[];
};
export type Fire = {
  x: number;
  y: number;
  /** Space the fire burns in; `"outside"` when omitted. */
  space?: string;
  /** A building alight; a cell of vegetation when absent. */
  place?: string;
  /** A specific prop/object alight. */
  object?: string;
  until: number;
};
export type Actor = {
  /** A lasting condition asked for at the start, on top of the seeded roll. */
  condition?: import("../content/health/conditions").RequestedCondition;
  exchanges?: Record<string,import("./exchange").ExchangeBook>;
  /** Clock when the torch in hand burns out. */
  torchOut?: number;
  afloat?: "raft" | "boat" | "swimming";
  /** The moored boat they have out on the water. */
  boat?: string;
  /** Overrides the name-derived roll in Engine.canSwim. */
  canSwim?: boolean;
  /** Tiles swum since last rested on land; drowning comes at SWIM_RANGE. */
  swum?: number;
  stats?: Stats;
  health?: number;
  dead?: string;
  /** Experience by skill. The player's only; residents have none stored. */
  skills?: import("./skills").Skills;
  /** Techniques chosen at skill milestones. */
  techniques?: import("./techniques").TechniqueId[];
  /** Days spent helping others at their work, by the skill it used. */
  helped?: Partial<Record<import("./skills").SkillId, number>>;
  /** Skills someone has taught the player enough of to choose a technique in, whatever their level. */
  taught?: import("./skills").SkillId[];
  /** A hurt that outlasts the fight, until the clock passes `until`. The
   * player's carry an `id` from `src/content/health/injuries.ts`; `set` is a
   * broken bone seen to by a healer. */
  injury?: { id?: string; name: string; until: number; open?: boolean; since?: number; cleanUntil?: number; set?: boolean };
  immune?: Record<string, number>;
  preparedFoodUntil?: number;
  medicalStock?: { antibiotic: number; rehydration: number };
  /** Personal context carried between maps; local scenery keeps its own seed. */
  identity?: {
    seed: string;
    setting?: WorldSetting;
    concern: string;
    household?: { size: number; people: { id: string; name: string; age?: number }[] };
    /** What was left on the map they set out from, as of leaving it. */
    holdings?: { map: string; home: Point; herd?: { species: string; count: number; at: Point } };
  };
  origin?: CharacterOrigin;
  appearance?: CharacterAppearance;
  /** Injuries that left a mark, oldest first. */
  scars?: string[];
  /** Items on the body, by slot. Not counted in `inventory`; `wearing` derives from these. */
  worn?: Partial<Record<WearSlot, ItemId>>;
  age?: number;
  /** A gender other than man or woman, in the words of the time and place. */
  gender?: { term: string; pronoun?: "they" };
  householdId?: string;
  relations?: SocialRelation[];
  basket?: { item: ItemId; count: number };
  knownResources?: string[];
  task?: { target: string; until: number };
  /** Somewhere they have taken themselves off to, off their routine until `until`. */
  errand?: { to: Position; label: string; until: number; /** An actor to walk to wherever they have got to. */ chase?: string; pose?: "sit" | "sit-seat" | "idle" | "sway" | "work"; face?: Point; /** `shelter`: out of the weather, held until it clears. `wander`: gone off for a look at something. `chat`: stopped to talk with `chase`. */ why?: "shelter" | "wander" | "chat" };
  id: string;
  name: string;
  role: string;
  kind: "human" | "sheep" | "goat" | "lizard" | "chicken";
  pos: Position;
  home: Position;
  work: Position;
  sprite: string;
  inventory: Inventory;
  activity: string;
  fatigue: number;
  hunger: number;
  hungerDebt?: number;
  sharedMealHour?: number;
  /** The day the player last got through some tobacco or betel. */
  smoked?: number;
  encounterAfter?: number;
  trust: number;
  /** When the player last cost them trust. */
  wronged?: number;
  /** Until when they refuse to speak to the player at all. */
  shuns?: number;
  /** A day's help the player gave them and can call in. */
  owes?: boolean;
  /** What they have to sell today, once the player has bought or sold. */
  shop?: import("./shop").Shop;
  stockroom?: string;
  /** Stories about the player this person would pass on; hops 0 is what they saw. */
  word?: Word[];
  /** Serving a sentence (stocks, labour, a cell) until then. */
  stocked?: number;
  owner?: string;
  follows?: string;
  consentUntil?: number;
  memories: string[];
  encounters?: GameEvent[];
  direction: number;
  /** Render-only eight-way facing; `direction` remains authoritative. */
  facing?: number;
  /** Perched on top of something: one cell, no roaming. `rise` is the sprite
   * lift in world pixels. `drop` is the physical height in terrain tiers. */
  /** `roof`: up on a flat roof, where `at` walks across the footprint. */
  perch?: { on: string; label: string; rise: number; at?: Point; drop?: number; roof?: boolean; by?: "ladder" | "stairs" };
  /** Sitting on `on` (or on the ground where they are) until the next command.
   * `door`: the privy door they opened going in, shut again as they get up. */
  seated?: { on?: string; pose: "sit" | "sit-seat"; door?: boolean; from?: Point };
  /** Bees from a robbed hive at `at`, after the player until the clock passes `until`. */
  bees?: { until: number; at: Point };
  held?: string;
  /** An inventory item taken in hand. A carried world object wins over this,
   * and the engine never lets both be set. */
  heldItem?: ItemId;
  deliveryLoad?: string;
  /** Met below the street: who they are generated from, where they keep to,
   * when they next act, and whether they have spoken to the player. */
  underground?: { person: string; home: Point; next: number; goal?: Point; met?: boolean };
  /** At work on this tower storey, there while the player is. */
  staff?: string;
  /** Set while a need has pulled this actor off their daily routine. Absent is
   * the normal case, so a resident is drawn from the schedule from the first
   * frame, before the simulation has ticked at all. */
  offRoutine?: boolean;
  /** Someone the start brief named: a real person where `real`, what they are to the player, and their story today. */
  figure?: { real: boolean; tie?: string; about?: string };
  lastUpdated?: number;
  goal?: Position;
  /** Out with a herd at grass: stays by it, at a place of their own. */
  tends?: { herd: string; seat: number };
  /** Passing through: off the map, and out of the snapshot, after `until`. */
  /** `train`: the pack animals the lead walker drives, as fauna. */
  /** `street`: the street trade whose round they walk. */
  workVisit?: string;
  workedAt?: number;
  workSeconds?: number;
  workMaterial?: number;
  wayfarer?: { until: number; workshop?:string; train?: { species: string; count: number }; street?: string };
  /** The bicycle or motorcycle they ride when out of doors. */
  cycle?: import("./cycles").CycleLook;
  plough?: { vehicle: string; step: number; at: number; resting?: boolean; sown?: number };
  freight?: { grain: number; day: number; to: string };
  guidingPlough?: string;
  drivingVehicle?: string;
  riding?: import("./riding").PlayerMount;
  drivingCart?: { vehicle: string; haltedAt?: number };
  cartOffsets?: Record<string, number>;
  /** In a vehicle, in one of its crew places; the vehicle moves them. */
  mount?: { vehicle: string; place: number };
  /** Stepped down from a vehicle for a while, to go back to it after. */
  dismounted?: { vehicle: string; place: number };
  /** Walking a beat on the town wall walk, placed from the clock as a
   * vehicle is (see vehicleAt). Always up on the wall. */
  watch?: { path: Point[]; loop: boolean; speed: number; waits: [number, number]; phase: number };
  /** On watch over warded ground. `since` is when they last saw a stranger
   * on it; `warned` when they last told one to go. */
  guard?: { ward: string; since?: number; warned?: number };
  /** Keeping a town gate, precinct post, or walking the streets by night. On shift they
   * stand at `at`, or go round `round`; off it they rest at `rest`. */
  post?: {
    at: Point;
    rest: Point;
    night?: boolean;
    torch?: boolean;
    face?: number;
    round?: Point[];
    leg?: number;
    called?: number;
    arrive?: number;
    doing?: string;
    with?: string;
    beside?: number;
    precinct?: {
      id: string;
      name: string;
      kind: "gov" | "palace" | "castle" | "customs" | "scholar";
      govId?: import("../content/settlements/government").GovComplexId;
      strict?: boolean;
      bureaucrat?: boolean;
    };
  };
  /** Terrified by someone breaking into their home: until when, which home,
   * whether they fight or cower, and when a blow last set them back. */
  /** Someone on the player's side of a fight: piling in on `foe`, or cheering. */
  defends?: { foe: string; until: number; cheer?: boolean };
  terror?: { until: number; place: string; fight: boolean; staggered?: number; strikeAfter?: number; windup?: number; cause?: "assault" | "anger" | "fright" };
};
/** A cell of a town wall's walk. `corner` is where a diagonal's band crosses
 * the cell, which is where someone walking it stands. */
export type WallWalk = { kind: "wall" | "tower" | "gate"; corner?: "nw" | "ne" | "se" | "sw"; low?: true };
export type Place = {
  shopKind?: string;
  venueRoom?: { venue: string; room: string };
  worshipSchool?: string;
  institution?: import("../content/characters/workplace").Institution;
  workCapacity?: number;
  workRoles?: readonly string[];
  id: string;
  name: string;
  description: string;
  x: number;
  y: number;
  w: number;
  h: number;
  sprite: string;
  entrance: Point;
  /** The doorway cell, where the town was built with the painted door in mind. */
  door?: Point;
  access: "public" | "household";
  owner: string;
  claim: string;
  entranceLabel: string;
  structure?: import("./time/structure").Structure;
  /** Snapshot date; construction remains unknown until an event establishes it. */
  baselineYear?: number;
  modifiedAt?: number;
  abandonedAt?: number;
  condition?: number;
  /** 0-1. How a trading place is doing, from its holder's means and the
   * traffic the quarter brings past the door. */
  trade?: number;
  /** What the block it stands in became as an industrial-age city grew. */
  landUse?: import("../content/settlements/zoning").LandUse;
};
export type WorldObject = {
  /** A car in the vehicle catalogue. `rect` is the ground it was planned on, solid in the
   * plan, until it is first driven; after that it is `freed` and the car stands where `motor` says. */
  car?: { model: string; paint: number; rect?: [number, number, number, number]; freed?: [number, number, number, number]; fuel?: number; dents?: number; hot?: boolean; yours?: boolean; smashed?: boolean };
  /** `slim`: a body one cell wide reaching that many cells ahead and behind, not a lorry's. */
  motor?: { facing: number; long: boolean; slim?: number; taken?: boolean; lastCall?: number; handled?: number; intakeDay?: number; delay?: number; yielding?: boolean };
  terminalVehicle?: "feeder" | "carrier";
  passage?: { destination: Point; back: boolean };
  freight?: { store: string; call: number; local?: boolean; good?: ItemId; label?: string; boxes?: { picked: number; landed: number; hook: number; delivered: number; inbound: number } };
  vessel?: { form: "merchant" | "lighter"; site: string; skipper: string; finish: number; canvas?: number; heading: number; manual?: boolean; underway?: boolean; lastMove?: number; loadCall?: number };
  curing?: { counter: string; fish?: ItemId; count?: number; ready?: number; keeper?: string; intakeDay?: number };
  quayGoods?: string[];
  shopSupply?: { source: string; input: ItemId; item: ItemId; yield: number; limit: number };
  market?: { kind: import("../content/economy/exchanges").MarketKind; store?: string };
  consignment?: { item: ItemId; days: number; units: number };
  quayStock?: { item:ItemId; source:string; received:number; collected:number; carrying?:number };
  hoistedAt?: number;
  lighterage?: { cargo: ItemId; visual?: "sack" | "bale"; label?: string; store: string; porter: string; site: string; lift: number };
  /** Quayside passage board / harbormaster's manifest desk: lets players book sea voyages and inspect manifests. */
  seaPassage?: { portName: string; family: import("../content/settlements/waterfronts").PortFamilyId; cargoLabel?: string; duesPaid?: boolean };
  resource?: Resource;
  prop?: string;
  carriedBy?: "player";
  broken?: boolean;
  /** Went into water over its head. Still drawn, on the bed, but out of play. */
  submerged?: boolean;
  /** A moored boat out on the water with someone in it. */
  away?: boolean;
  mooring?: Point;
  damage?: number;
  id: string;
  name: string;
  /** What it is, where the kind's stock line would say nothing. */
  description?: string;
  /** The good a market stall's keeper sells there. */
  sells?: string;
  sellerStand?: Point;
  marketReserve?: Inventory;
  marketDisplay?: "packed" | "unpacking" | "open";
  workshop?: { input:string; output:string; store:string; door:Point; gate:Point; stand:Point; pile:Point; receipt:Point; frame:string; trade:string; waiting?:number };

  placeId?: string;
  /** Clock at the last knock on this door; drives the rattle the scene draws. */
  knocked?: number;
  kind:
    | "container"
    | "gate"
    /** A gate in a building wall; `placeId` is what it lets you into. */
    | "door"
    | "well"
    | "fire"
    | "crop"
    | "tree"
    | "exit"
    | "bed"
    /** Looked at, not used. Carries no interaction of its own. */
    | "monument"
    /** An inventory item set down on the ground, waiting to be picked up. */
    | "item";
  pos: Position;
  sprite: string;
  inventory: Inventory;
  /** What a `kind: "item"` object is: the id that goes back into a pocket. */
  item?: ItemId;
  /** A thrown shaft keeps its flight direction and may be lodged in an animal. */
  projectile?: { dx: number; dy: number; lodgedIn?: { group: string; n: number } };
  owner?: string;
  open?: boolean;
  /** The channel a television is turned to. */
  channel?: number;
  /** When the player last made up this oven or stove's fire. */
  fired?: number;
  /** Clock when a lit torch or burning brand left on the ground goes out. */
  lit?: number;
  /** Scorched or charred by fire. */
  charred?: boolean;
  depleted?: boolean;
  claim?: string;
  /** Seasons when this object stands on the map. */
  seasons?: string[];
  /** Dung, by how it lies; `laid` is the clock it fell. */
  dung?: import("../content/fauna/dung").DungKind;
  laid?: number;
  /** The species that left it. */
  from?: string;
  /** Stepped in. */
  trodden?: boolean;
  /** What a kill left: `from` is the prey, `by` the hunter, `laid` when. */
  remains?: import("../content/fauna/remains").RemainsKind;
  by?: string;
  /** Knocked over: draws its fallen sprite and spills what it held. */
  tipped?: boolean;
  /** A bicycle or motorcycle that can be ridden; the scene draws it from this. */
  cycle?: import("./cycles").CycleLook;
  /** Asking price in coin while it stands for sale. */
  price?: number;
  /** A cycle with hard tyres and an oiled chain: a little faster until it is next spilled. */
  /** Who carries the other end of a chair. */
  mate?: string;
  tuned?: boolean;
  lean?: -1 | 1;
  /** Cells it stands on, across and down from `pos`, when more than one. */
  size?: [number, number];
};
export type Decoration = Point & {
  id: string;
  sprite: string;
  solid: boolean;
  /** A pole's wires run on to the pole at this cell. */
  wire?: Point;
  /** Explicit horizontal flip (e.g. highway lamps facing inward over the road). */
  flipX?: boolean;
};
export type Terrain =
  | "grass"
  | "dry"
  | "dirt"
  | "sand"
  | "water"
  | "paving"
  | "bridge"
  | "field"
  | "floor"
  | "snow"
  | "rock"
  | "marsh";
export type Settlement = Point & { id: string; name: string; size: number };
export type Pack = {
  setting?: WorldSetting;
  id: PackId;
  name: string;
  region: string;
  date: string;
  year: number;
  subtitle: string;
  characterName: string;
  role: string;
  concern: string;
  ground: "grass" | "dry";
  road: "paving" | "dirt";
  buildings: string[];
  buildingClaim: string;
  landscape: LandscapeStyle;
  layout: "streets" | "clusters";
  trees: string[];
  buildingNames: string[];
  names: string[];
  roles: string[];
  currency?: ItemId;
  startInventory: Inventory;
  trade: { give: ItemId; take: ItemId; cost: number };
  evidence: Evidence[];
  anchor: { lon: number; lat: number; label: string };
  settlementNames: string[];
  species: Actor["kind"][];
  greeting: string;
  commodities: ItemId[];
  entryLabel: string;
  defaultSeed: string;
  description: string;
  playerSprite: string;
  geography?: {
    projection: string;
    origin: number[];
    segments: number[][][];
    limitations: string;
  };
};
export type WorldManifest = {
  seed: string;
  pack: PackId;
  schema: 1 | 2;
  simulation: 1 | 2;
  /** Absent in older saves and replays, which retain harmless impacts. */
  hazards?: 1 | 2;
  survival?: 1;
  disease?: 1;
  watchRouting?: 1;
  generator: 1 | 3;
  content: 1 | 2;
  atlas: 1 | 2;
  setting?: WorldSetting;
  /** Seeds the weather for a whole journey, so the sky does not change at a
   * map border; each map keeps its own seed for everything else. */
  sky?: string;
};
export type GameEvent = {
  interaction?:
    | { actor: string; kind: "gift"; item: ItemId; accepted: boolean }
    | { actor: string; kind: "warning" | "welcome"; place: string }
    | { actor: string; kind: "wares"; item: ItemId; price?: number }
    | { actor: string; kind: "game" };
  id: number;
  time: number;
  text: string;
  kind: "action" | "social" | "world" | "system";
  pos?: Position;
};
export type PlayerCommand =
  | import("./exchange").MarketOrder
  | {
      type: "move";
      dx: number;
      dy: number;
      /** Driving: the way the vehicle faces after the step, when it is not the way it moves. */
      heading?: number;
      traverse?: boolean;
      jump?: "short" | "long";
      run?: boolean;
    }
  /** `run` is a throw taken at a sprint: it carries twice as far. */
  | {
      type: "throw";
      dx: number;
      dy: number;
      run?: boolean;
      /** Cells aimed for. Absent is a snap throw: three, or six at a run. */
      reach?: number;
      target?: Point;
    }
  | { type: "shoot"; target: Point; power?: number }
  /** A monkey makes off with one of the player's things. */
  | { type: "snatched"; item: ItemId }
  /** A swing of whatever is in hand, at whatever the arc finds. Takes no
   * target: the cone in front of the player is the target. */
  | { type: "swing"; power?: 1 | 2; plunge?: boolean; direction?: number }
  | { type: "learn"; technique: import("./techniques").TechniqueId }
  | { type: "wait"; seconds: number }
  | { type: "care"; target: string; treatment: import("../content/health/infections").Treatment }
  /** Clinical examination and treatment of a ward or outpatient case from a hospital clinic desk. */
  | { type: "triage"; target: string; treatment: import("../content/health/infections").Treatment; note?: string }
  /** Astronomical sighting or compiled star-table publication at an observatory instrument. */
  | { type: "observe"; targetId: string; name: string; line: string; notable?: string; compile?: boolean }
  /** A sitting at a gaming table, settled when the player gets up: coin won or lost and the time it took. */
  | { type: "gamble"; game: string; net: number; minutes: number; outcome?: "caught" | "thrown-out" }
  /** A spell at the fishing grounds, settled when the player stops: what came out of the water and the time it took. */
  | { type: "fish"; caught: { id: ItemId; kg: number }[]; minutes: number }
  /** A spell of desk work at a computer: how many of its rounds were answered right. */
  | { type: "deskwork"; right: number; of: number }
  /** A batch finished or botched at a workshop/factory station: grants XP, work quality, pay and NPC reactions. */
  | { type: "craftwork"; site: string; ok: boolean; label: string }
  /** Time passing while the player stands still. Logged so a replay keeps the
   * same clock, but it raises no event of its own. */
  | { type: "pass"; seconds: number }
  /** Goes to the plot's gathering and waits there for it to begin. */
  | { type: "attend" }
  /** The one thing the baby needs now: feed, rock, cover, hand over, take back. */
  | { type: "tend" }
  /** How the baby was got to sleep for the night, 0-1. */
  | { type: "settle"; quality: number }
  | {
      type: "interact";
      target: string;
      uninvited?: true;
      action:
        | "talk"
        /** Keeping your own house: serve a caller, draw at the bar, see to the pot, count the till. */
        | "host"
        /** Whatever a way into a cave, sewer or mine offers, or a thing inside one: go in, climb, take, read. */
        | "complex"
        /** A ladder or hatch aboard ship, the rail, or the way ashore. */
        | "ship"
        | "enter"
        | "exit"
        /** Ride a tower's lift to the storey named by the target. */
        | "lift"
        | "open"
        | "close"
        | "drink"
        | "attend"
        | "cook"
        | "store"
        | "work"
        | "harvest"
        | "gather"
        | "tend-plot"
        | "load-cart"
        | "unload-cart"
        | "gather-work"
        | "fieldwork"
        | "sow-strip"
        | "drive-vehicle"
        | "leave-vehicle"
        | "mount-animal"
        | "mount-cycle"
        | "ring-bell"
        | "cycle-spill"
        | "cycle-trick"
        | "cycle-service"
        | "buy-cycle"
        | "car-horn"
        | "car-crash"
        | "tram-hit"
        | "car-fuel"
        | "car-fare"
        | "car-busted"
        | "dismount-animal"
        | "spur-mount"
        | "calm-mount"
        | "rear-mount"
        | "feed-mount"
        | "stable-service"
        | "take-reins"
        | "walk-on"
        | "halt-cart"
        | "return-reins"
        | "guide-plough"
        | "yoke"
        | "use-prop"
        | "participate"
        | "capture"
        | "herd"
        | "knock"
        | "follow"
        | "pay"
        | "take"
        | "rest"
        | "sleep"
        | "return"
        | "pickup"
        | "drop"
        | "strike"
        | "climb"
        | "descend"
        | "passage" | "unload" | "salt-fish" | "gather-fish"
        | "launch"
        | "chop"
        | "dig"
        | "reap"
        | "mine"
        | "right"
        | "close"
        | "topple"
        | "heave"
        | "rob"
        | "light"
        | "burn"
        | "fill"
        | "douse"
        | "snare"
        | "look";
      item?: ItemId;
      /** A descent taken over an edge rather than back the way you came. */
      dx?: number;
      dy?: number;
      /** Cells a second at the moment of a crash. */
      speed?: number;
    }
  | {
      type: "trade";
      target: string;
      give: ItemId;
      giveQuantity: number;
      take: ItemId;
      takeQuantity: number;
    }
  /** Goods both ways at once: a purchase, a sale, or a barter. */
  | { type: "deal"; target: string; give: Inventory; take: Inventory }
  /** Dishes off the menu of the house `target` serves in, by name, eaten and drunk there. */
  | { type: "order"; target: string; dishes: string[] }
  | { type: "use"; item: ItemId }
  /** Put a wearable from the inventory on; whatever held the slot comes off. */
  | { type: "wear"; item: ItemId }
  /** Take an inventory item in hand, so it is drawn and can be swung. */
  | { type: "hold"; item: ItemId }
  /** Put whatever is in hand away: an item back into the inventory, a
   * carried object down on the ground. */
  | { type: "stow" }
  /** Set the item in hand down on the ground, where anyone can take it. */
  | { type: "drop" }
  /** Hand the item in hand to somebody. They keep it. */
  | { type: "give"; target: string; item: ItemId }
  /** Take the item in a slot off, into the inventory. */
  | { type: "remove"; slot: WearSlot }
  /** Sleep or long rest. Time passes in one step, the night can leave a mark,
   * and shelter decides how much good it does. */
  | { type: "sleep"; seconds: number }
  | { type: "lodge"; place: string; meal?: boolean; sleep?: boolean }
  /** An answer to the work card on screen. */
  | { type: "choose"; card: string; choice: number }
  | { type: "become"; heir: string }
  | { type: "narrate"; intents: Intent[] };
export type CommandRequest = {
  actionId: string;
  expectedRevision: number;
  command: PlayerCommand;
};
export type CommandResult = {
  actionId: string;
  revision: number;
  status: "completed" | "interrupted" | "rejected";
  elapsedSeconds: number;
  events: GameEvent[];
  reason?: string;
};
export type Receipt = { payload: string; result: CommandResult };
/** Something taken from a household that nobody of theirs saw go. They find
 * out when one of them next comes by. */
/** A story someone would pass on: about the player, or about `about` when set.
 * `tone` is how good or bad it is; it halves with each telling. */
export type Word = { act: string; object?: string; victim?: string; tone: number; at: number; hops: number; from?: string; about?: string;
  /** About how its subject behaved, to their credit or not; mere news about them is not. */
  conduct?: true };
/** A favour someone has asked of the player, in a form the engine can see
 * done: an item handed over, a person spoken to, a place gone into. `what`
 * is the asker's own words for it, read after "asks you to". */
export type Ask = {
  id: string; by: string; kind: "bring" | "food" | "talk-to" | "go-to" | "help"; item?: string; to?: string; place?: string; what: string; at: number; until: number; accepted?: boolean;
  /** Help with their work: where it is done, and the step of their day it is. */
  meet?: Position; task?: string; offered?: number;
};
/** What the player can ask in return for help given. */
export type CallIn = "work" | "lend" | "speak";
export type Favour = { kind: "bring" | "talk-to" | "go-to" | "help"; target: string; what: string };
export type Loss = {
  owner: string;
  pos: Position;
  what: string;
  clock: number;
  /** The player was about, so whoever finds it has somebody to blame. */
  suspect: boolean;
};
export type Snapshot = {
  households?: Household[];
  losses?: Loss[];
  asks?: Ask[];
  /** What one household makes of another, keyed `from>to`; only where it is not indifferent. */
  houseRegard?: Record<string, number>;
  /** The wrong behind a bad regard, same key: what `to` did, as `from` tells it. */
  houseWrongs?: Record<string, string>;
  /** Taken to whoever keeps order, waiting to be dealt with. */
  complaints?: { by: string; story: Word; at: number; spokenFor?: string; seen?: boolean }[];
  /** Animal groups: wild ones spawned as districts open, kept ones from pens. */
  /** The trip through a cave, sewer or mine in progress, and what each one remembers, by kind and site. */
  complex?: import("./complex").ComplexRun;
  /** Set when the player breaks out of confinement illegally; cleared on legal release. */
  fugitive?: { since: number; prison: string; charge: string };
  complexes?: Record<string, import("./complex").ComplexRecord>;
  /** A life begun at sea, until the player goes ashore. */
  voyage?: import("./ship").Voyage;
  /** Roof that has come down in a mine, by level space: the cells, as y * w + x. */
  mineFalls?: Record<string, number[]>;
  /** People underground the player has already worked, traded or prayed with, by actor id. */
  folkDealt?: string[];
  /** Manhole lids left open, by street cell. */
  lids?: Record<string, number>;
  fauna?: import("./fauna").FaunaGroup[];
  /** Animals the district has a name for, by group and member number. */
  legends?: Record<string, import("./combat").Legend>;
  baby?: import("./baby").Baby;
  manifest: WorldManifest;
  clock: number;
  revision: number;
  randomCounter: number;
  player: Actor;
  actors: Actor[];
  objects: WorldObject[];
  events: GameEvent[];
  notes: { id: number; text: string; time: number; evidence?: string }[];
  visited: string[];
  receipts: Record<string, Receipt>;
  log: CommandRequest[];
  permissions: Record<string, number>;
  /** Items invented during play. */
  catalog?: Record<ItemId, ItemDef>;
  /** Ground the player has worked: felled plants, cut grass, dug furrows.
   * Keyed by cell. */
  tiles?: import("./tile-edits").TileEdits;
  /** Bumped with every tile edit, so the scenery cache knows to rebuild. */
  tilesRevision?: number;
  /** Cells and buildings alight now. `until` is the clock when it burns out. */
  fires?: Fire[];
  /** Buildings the player has changed, by place id: the structure replaces
   * the generated one, so a burnt house stays burnt on reload. */
  places?: Record<string, import("./time/structure").Structure>;
  /** Standing facts the narrator has established. Newest last. */
  ledger?: string[];
  /** Narrator turns, oldest first. */
  narration?: { clock: number; input: string; text: string }[];
  goals?: import("../content/goals/types").DailyGoal[];
  goalDay?: number;
  lifeAim?: import("../content/goals/types").PersonalAim;
  plot?: import("./plot").PlotState;
  kin?: import("./kin").KinState;
  /** Inns where the player has taken a bed: until when, whether supper was served, nights stayed, and assigned room. */
  lodging?: Record<string, { until: number; meal?: boolean; nights: number; room?: string }>;
  /** The opening card has been shown for this life. */
  introduced?: boolean;
  /** How the first day opened, for the opening card: `at` names where the player was put, `kept` why they are not at work. */
  start?: { moment: "waking" | "work" | "evening"; at?: string; kept?: "ill" | "old"; /** The first day an ill start is up again. */ until?: number };
  /** Illnesses and hurts under way, anyone's. */
  ailments?: import("./health").Ailment[];
  disease?: import("./health").DiseaseState;
  /** Who the player loves, is matched with, is at odds with. */
  bonds?: import("./bonds").Bond[];
  relationships?: Record<string, import("./bonds").Relationship>;
  /** Household stocks, run by `core/economy.ts`. */
  economy?: Economy;
  /** Every kind of fish the player has landed: how many, and the heaviest. */
  fishLog?: Record<ItemId, { n: number; best: number }>;
  /** Dated astronomical sightings recorded at observatories across this life. */
  skyLog?: { id: string; name: string; line: string; day: number; year: number; notable?: string }[];
  /** A computer the player has sat down at and the screen has not yet opened for. */
  computer?: import("../content/computers").ComputerSite;
  /** What the player's day has held so far, for the evening's account. */
  today?: {
    day: number;
    made: Record<string, number>;
    trust: Record<string, number>;
    /** Raids on the crops the player turned back. */
    pests?: number;
  };
  /** The account of the day just slept on. */
  evening?: Evening;
  /** The day's work places and people, fixed at its first command. */
  /** The player's own inn or taproom today: who is in it and what they want. */
  house?: import("./hosting").House;
  workday?: { day: number; field?: import("./work-places").FieldPass; patch?: string; patchChoices?: { card: string; ids: string[] }; places: Record<string, { pos: Position; label: string; patient?: string; crop?: string; board?: string } | null> };
  /** Everything the player has made by hand, with what they said they were doing. */
  made?: { item: ItemId; clock: number; said: string }[];
  /** Every choice made at work over the life, for the account of it. */
  record?: { day: number; clock: number; card: string; choice: number; line: string }[];
  openingDue?: number;
  /** A card about someone's illness, the player's own or kin's, waiting on an answer. */
  care?: { card: string; who: string; ailment: string; at: number };
  encounter?: { card: string; at: Position; clock: number };
  /** Cards to come back with the same person: due `at`, or, once asked, last brought `at`. */
  later?: { card: string; at: number; who: string; asked?: number }[];
  /** What the player has done today that goals can't read off state. */
  goalFlags?: {
    participated?: string[];
    traded: boolean;
    talked: boolean;
    visited: string[];
    worked?: boolean;
    talkedTo?: string[];
  };
};
/** What a narrator turn may do to the world. Each one resolves
 * deterministically in the engine; the model only proposes. */
export type Intent =
  | {
      type: "attempt";
      check: "strength" | "agility" | "wit";
      difficulty: number;
      success: string;
      failure: string;
      minutes?: number;
    }
  | { type: "forage"; item?: ItemId }
  /** Puts the player on top of something the narrator has just described them
   * climbing. Without it a granted climb is prose and nothing else. */
  | { type: "climb"; target: string }
  | {
      type: "invent";
      item: {
        name: string;
        description: string;
        value: number;
        edible?: number;
        health?: number;
        flammable?: boolean;
        floats?: boolean;
        look:
          | "rock"
          | "plant"
          | "food"
          | "wood"
          | "cloth"
          | "tool"
          | "vessel"
          | "creature";
      };
      consumes?: { item: ItemId; quantity: number }[];
    }
  /** Two carried things worked into a new one; `from` is body, then trim. */
  | { type: "make"; from: [ItemId, ItemId]; name: string; description: string; form: Form | "nothing"; difficulty: number; minutes?: number; flop?: Flop; crude?: Take; fine?: Take; said?: string }
  | { type: "pass"; minutes: number }
  | { type: "travel"; direction: "north" | "south" | "east" | "west" }
  | { type: "regard"; delta: number; reason: string }
  | { type: "fact"; text: string }
  | { type: "converse"; with: string; said: string; told?: string; delta: number; trespass?: "warned" | "refused" | "leaving"; side?: "join" | "cheer" | "stop" | "leave"; leave?: WalkOff; ask?: "made" | "accepted" | "declined"; favour?: Favour; callIn?: CallIn }
  | {
      type: "receive";
      from: string;
      item: {
        name: string;
        description: string;
        value: number;
        look:
          | "rock"
          | "plant"
          | "food"
          | "wood"
          | "cloth"
          | "tool"
          | "vessel"
          | "creature";
      };
    };
export type Affordance = {
  label: string;
  command: PlayerCommand;
  enabled: boolean;
  reason?: string;
  /** The player walks to the target first, then runs the command. */
  approach?: boolean;
};
export type Inspection = {
  sprite?: string;
  /** Humans only: the focus card's two lines, already split for colouring. */
  brief?: PersonBrief;
  id: string;
  name: string;
  /** A plant's botanical name, shown beside the common one. */
  latin?: string;
  description: string;
  kind: string;
  pos: Position;
  source?: { url: string; label: string; photo?: { url: string; label: string } };
  exhibits?: readonly { id: string; name: string }[];
  claim?: string;
  affordances: Affordance[];
  inventory?: Inventory;
  /** A tree's root fungi and the web they make. */
  underground?: import("../content/ecology/mycorrhiza").Underground;
};
export type NearbyThing = {
  /** Absent for things that cannot be selected, such as wild animals. */
  id?: string;
  name: string;
  detail?: string;
  kind: "person" | "animal" | "object" | "place" | "plant";
  sprite?: string;
  dist: number;
  count?: number;
};
export type Observation = {
  revision: number;
  clock: number;
  player: Actor;
  actors: Pick<
    Actor,
    | "id"
    | "name"
    | "role"
    | "kind"
    | "pos"
    | "sprite"
    | "activity"
    | "direction"
    | "age"
    | "appearance"
    | "origin"
    | "held"
    | "errand"
  >[];
  objects: WorldObject[];
  places: Place[];
  events: GameEvent[];
  manifest: WorldManifest;
};
export interface WorldModel {
  anchorage?: (site?: string) => import("../world/v3/harbor").Anchorage | undefined;
  terminal?: () => import("../world/v3/harbor").ContainerTerminal | undefined;
  harbor?: () => import("../world/v3/harbor").Harbor | undefined;
  temporal?: { origin: import("../content/geography/types").WorldSetting; year: number };
  geography?: import("./geography").WorldGeography;
  households?: Household[];
  generatorVersion?: 3;
  topography?(x: number, y: number): import("./topography").TopographyCell;
  /** The season and tide (`tideAt`) on the clock, so fields stand at this
   * season's stage and the water freezes, floods and ebbs with it. */
  setSeason?(season: string, tide?: number): void;
  canCross?(from: Point, to: Point): boolean;
  navigationCost?(x: number, y: number, actorId?: string): number;
  protectedCell?(x: number, y: number): boolean;
  /** `furnished`: the yard kit laid this yard, so only a trade's fitting is added. */
  /** Where a hand-lit lamp comes in its lamplighter's round, in `lampOn`'s order units. */
  lampRound?(id: string): number | undefined;
  propSlots?(placeId: string): { yard: Point[]; work: Point[]; furnished?: boolean } | undefined;
  /** Whose household plot a cell lies in. */
  yardOwner?(x: number, y: number): string | undefined;
  /** A resident's whole day as a route. Built on demand and cached by the
   * world: sampling it costs a binary search, not a path search. */
  outing?: { actor: string; route: import("./itinerary").Itinerary; tick: (clock: number) => void };
  /** Zero reads a cached route. A positive budget advances an unfinished search by that many slices. */
  itinerary?(actorId: string, searchSlices?: number): import("./itinerary").Itinerary | undefined;
  /** A vehicle working a settlement, by id, and warded ground by id. */
  vehicle?(id: string): import("../world/v3/conveyances").Vehicle | undefined;
  ward?(id: string): import("../world/v3/conveyances").Ward | undefined;
  /** Rebuild the starting settlement's routes after its furniture is placed. */
  refreshRoutines?(): void;
  /** The day's own doings for one person, and the day the settlement keeps,
   * with where each happens. */
  agenda?(
    actor: Actor,
    clock: number,
  ):
    | {
        festival?: import("../content/days/types").Festival & { pos?: Point };
        items: (import("./agenda").AgendaItem & { pos?: Point })[];
      }
    | undefined;
  /** True while a routine is still queued to be built. */
  routinePending?(actorId: string): boolean;
  /** Counts the residents given a full routine from here rather than the player's home. */
  focusRoutines?(x: number, y: number, clock: number): void;
  /** True for a resident outside the routine budget: they stay home and are
   * not simulated until the budget rotates to them. */
  dormant?(actorId: string): boolean;
  /** Retires one resting resident per settlement and wakes a dormant one.
   * Called once per game hour. */
  /** `opening`: nobody has been seen yet, so changed days are rebuilt at once. */
  rotateRoutines?(clock: number, conditions?: Map<string, import("./household").HouseholdCondition>, opening?: boolean): void;
  activitySites?(actorId: string):
    | {
        employment?: { id: string; kind: import("../content/characters/workplace").Institution; label: string };
        role?: string;
        home: Point;
        work: Point;
        water: Point;
        social: Point;
        pasture?: Point;
        gateId?: string;
        rackId?: string;
        label: string;
        offset: number;
      }
    | undefined;
  elevation?(x: number, y: number): number;
  moisture?(x: number, y: number): number;
  activate?(x: number, y: number): void;
  /** Works out, a spot at a time, the ground that `activate` and `fauna` will ask about there. */
  scout?(x: number, y: number): Generator<void, void>;
  /** Animal groups for the districts round (x, y); ids repeat, the engine keeps the first. */
  fauna?(x: number, y: number, unchangedTerrain?: boolean): import("./fauna").FaunaGroup[];
  /** Let a 64-cell block spawn its wild groups again after the engine has
   * dropped them for being far away. */
  forgetFauna?(block: string): void;
  /** People passing through who are on the map at this clock or soon will be. */
  wayfarers?(clock: number): Actor[];
  restoreDistricts?(entityIds: string[]): void;
  regionExtent?: number;
  overview?(x: number, y: number): Terrain;
  habitatAt?(
    x: number,
    y: number,
  ): import("../content/ecology/communities").HabitatSite | undefined;
  /** Undefined past the playable map where no neighbouring region is sited. */
  mapTerrain?(
    x: number,
    y: number,
  ):
    | { terrain: Terrain; habitat?: import("../world/v3/habitats").Habitat }
    | undefined;
  pack: Pack;
  settlements: Settlement[];
  enclosures: {
    x: number;
    y: number;
    w: number;
    h: number;
    gate: Point;
    /** Explicit per-cell frames, for a circuit that is not a plain fence run. */
    parts?: { x: number; y: number; frame: string }[];
    /** A town wall's gateways, each the run of road cells through it. */
    gates?: TownGateway[];
    precinct?: string;
  }[];
  places: Place[];
  initialActors: Actor[];
  initialObjects: WorldObject[];
  spawn: Position;
  terrain(x: number, y: number, space?: string): Terrain;
  decoration(x: number, y: number): Decoration | undefined;
  /** Lets the engine rewrite what grows on a cell after generation, so the
   * renderer, collision and pathing all see a felled tree. */
  overrideDecoration?(
    fn: (
      x: number,
      y: number,
      base: Decoration | undefined,
    ) => Decoration | undefined,
  ): void;
  blocked(x: number, y: number, space: string): boolean;
  chunk(cx: number, cy: number): Terrain[];
  riverX(y: number): number;
  place(id: string): Place | undefined;
}
export const TILE_METRES = 2;
export const CHUNK_SIZE = 64;
export const SIGHT = 19;
export function distance(a: Position, b: Position) {
  return a.space === b.space ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity;
}
