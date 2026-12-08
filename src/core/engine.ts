import { markets } from "../content/economy/exchanges";
import { billingOf, decodeTheatreRoom, filmById, playById } from "../content/interiors/performances";
import { theatres } from "../content/interiors/theatres";
import type { InteriorProfile } from "../content/interiors/types";
import { innProfileFor, innTerms } from "../content/settlements/worksites/inns";
import { blankBook, callSeconds, exchangeDesks, fillOrder, landedOrder, orderProblem } from "./exchange";
import { foraged, gathersPlants } from "../content/characters/livelihoods";
import { industrialized } from "../content/settlements/modernity";
import { FERRY_PERIOD, anchorageAt, openClothBale, serviceAnchorage, transferCargo, releasePortStock, serviceFreight } from "../world/v3/harbor";
import { updateRelationships } from "./bonds";
import { dangerAt, npcDanger } from "./danger";
import { afloatAt, hullOverlap, navigableHull } from "./watercraft";
import { wornFromWearing } from "./wearing";
import {
  clothName,
  clothWorth,
  parseCloth,
} from "../content/characters/wardrobe/cloth";
import { waterDepthAt, wadingCost, MAX_WADING_DEPTH } from "./water-field";
import { trimCache } from "./cache";
import {
  BASKET_SIZE, emptyBasket, foodPatch, pickHandful,
  depositSupplies,
  harvestResource,
  householdActivity,
  personalItem,
  refreshResource,
  seasonAt,
  seasonIndex,
  grazeActivity,
} from "./livelihood";
import { foul, skyFor, skySeed, weatherAt } from "./weather";
import { propDefs } from "../content/props/catalog";
import { regionalContainer } from "../content/props/containers";
import { about } from "../content/props/about";
import { burials, graveLine } from "./graves";
import { atWork, briefText, personBrief, sexOf } from "./brief";
import { placeBrief } from "./place-brief";
import { propAffordances, heldObject, lowProp } from "./props";
import { hasShutters, initialRoomPropState, performRoomAct, reactRoomProp, roomPropVerb, tickRoomProps, type RoomPropHost } from "./room-props";
import type { InstrumentId } from "../audio/instruments";
import {
  planShove,
  type ShovePlan,
  type ShoveRefusal,
  type ShoveWorld,
} from "./shove";
import { rollStats, statsOf } from "./stats";
import {
  energyOf,
  rollPath,
  settle,
  type Landing,
  type RollWorld,
  type SettleWorld,
} from "./settle";

/** Which pile of remains, and which arrangement of it. Three per material, so
 * a yard of broken crockery is not the same pile stamped out three times. */
function brokenSprite(id: string, material: string) {
  let hash = 7;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `prop-broken-${material}-${hash % 3}`;
}
import {
  distance,
  SIGHT,
  type Actor,
  type Affordance,
  type Decoration,
  type CommandRequest,
  type CommandResult,
  type GameEvent,
  type Household,
  type Inspection,
  type Inventory,
  type ItemDef,
  type ItemId,
  type Observation,
  type NearbyThing,
  type PlayerCommand,
  type Position,
  type Snapshot,
  type SocialRelation,
  type WorldModel,
  type WorldObject,
} from "./types";
import { canonical, random, stateHash } from "./random";
import { isDeskJob } from "../content/characters/city-work";
import { officeFor } from "../content/interiors/offices";
import { DESK_TASK_NAMES, MACHINE_WORK, deskMachine, deskTaskFor } from "../content/desk-work";
import { MACHINE_SITES, type ComputerSite } from "../content/computers";
import { askLines, hear, telling, tidings } from "./word";
import { orderKeeper, type Penalty } from "../content/history/order";
import { rockFrame } from "../content/ecology/rocks";
import { BUILDING_BURN, BURN_SECONDS, oreAt, TORCH_SECONDS } from "../content/ecology/metals";
import { BURN_PROPS, fireSpace, isFlameSource, propBurnKind, windSpreadBias } from "./fire";
import { caveAct, caveBeastAt, caveMouthsNear, caveLevelOf, caveStrike } from "./cave";
import { caveLight } from "../content/caves";
import { fairEnter } from "./fair";
import { churchBelow, tombEnter, tombMouthAt, tombMouthsNear } from "./tomb";
import { prisonDailyGoals, prisonEnter, prisonNight, prisonServe } from "./prison";
import { prisonAt, prisonFromPrompt, prisonStyles } from "../content/prisons";
import { fairAt, fairById, marketRoomForRole } from "../content/fairs";
import { tombAt, tombStyle } from "../content/tombs";
import { complexAct, complexGround, complexInspect, complexMap, complexTime, complexVerb, isComplexId, walkedArea, type ComplexHost } from "./complex";
import { folkOffer, folkRobbed, type FolkHost } from "./tunnel-folk";
import { shipAct, shipGround, shipInspect, shipLevelOf, shipStart, shipTime, shipVerb, voyageLook, type ShipHost } from "./ship";
import { catacombEnter, catacombStairs, lidAt, mineEnter, mineLeave, minePeril, minePlace, sewerAct, sewerLevelOf, tunnelRun } from "./sewer";
import { conditionOf, damageStructure, fabricOf, roofless, weatherStructure, type Structure } from "./time/structure";
import { regardCue, WARM, WARY } from "./regard";
import { resolveIntents, validateIntents } from "./intents";
import { findPath } from "./pathfinding";
import { addStock, collectClaim, dayOfWork, dearness, grainDays, importShare, openStock, runEconomy, stockOf } from "./economy";
import { goodsOf } from "../content/economy/goods";
import { keepsShop, sellsTrade, stockFor, TRADER } from "./shop";
import { served, shopKinds } from "../content/interiors/shops";
import { isStallholder, isWayfarer, person } from "../world/v3/wayfarers";
import { periodLook, wares } from "../content/economy/wares";
import { goodName } from "../content/economy/products";
import { carryKit } from "../content/economy/carrying";
import { processFor, type PlaceRole, type ProcessFamily, type Step } from "../content/economy/processes";
import { pieceOf, recipeFor } from "../content/economy/recipes";
import { CARDS, type CardChoice, type ChoiceCard } from "../content/cards";
import { FORD_CARD, ICE_CARD } from "../content/cards/hazards";
import { ICE_THIN, iceAt } from "./ice";
import { accosterAt, accosters, cutpurseAt } from "../content/accosters";
import { bossTitle, cardText, oddsOf, pickCard } from "./cards";
import { giftOf, type Form } from "./making";
import { cellJobs, fieldJobs, fieldMinutes, fieldParcels, fieldWords, onParcel, type FieldJob, findPlace, waterfrontMember, type StepPlace } from "./work-places";
import { biting, collectDried, cureFish, trophyFish, fishItemId, fishOf, catchFate, catchOf, fishingPractice, fishingWords, isFishingFind, preserveWords, waterOf, type Preserve } from "../content/economy/fishing";
import { dangerOf, gameOf, GIVE_UP_HOURS, huntFate, huntWeapon, huntWords, keepsTraps } from "../content/economy/hunting";
import { itineraryAt, type Itinerary, DAY_MINUTES } from "./itinerary";
import { goalDone, heldCount, pickGoals } from "./goals";
import { calendarOf, commissionFor, marketDay } from "./agenda";
import { fareOf, houseAction, houseMarks, houseNext, houseTick, houseView, settle as settleHouse, type HouseHost, type Hosting } from "./hosting";
import { houseKinds } from "../content/economy/houses";
import { wayfarersAt } from "../content/wayfarers";
import { advanceLifeAim, ensureLifeAim } from "./life-aim";
import { stanceOf } from "../content/plots/stance";
import { endPlot, plotKnown, plotLine, plotTemplate, startPlot, stepPlot, syncPlotAim, type PlotCard, type PlotState } from "./plot";
import { claimFor, shareWords, type Claim } from "../content/economy/claims";
import { resourceName, sourceOf, tradeOf, type Resource } from "../content/economy/endowments";
import type { Effect, PlotChoice, PlotScene } from "../content/plots/types";
import { groundFor, sceneFor, type Occasion, type Scene } from "../content/plots/scenes";
import { kinCall, kinOf } from "./kin";
import { babyTime, canNurse, her, jolt, minded, minders, newBaby, she, tendOf, type Baby, type Motion, type Tend } from "./baby";
import { composeIntro, introText, settlementName } from "./intro";
import { type Ailment, bodilyLimits, ailing, ailmentDef, healthPerson, residentLook, conditionBody, nameFor, onsets, severity, start as startAilment, infect, exposure, diseaseTime, diseaseEvent, mealExposure, observedIllnesses, symptomsOf, updateCourse, resolvedInfection, practitioner, illnessProgress, bedridden } from "./health";
import { householdConditions, houseTalk, seedHouseholds, settleRegard, AT_ODDS, regardBetween, swayRegard, worstGrievance } from "./household";
import { standingOf } from "./standing";
import { ranks } from "../content/characters/context-types";
import { treatments, type Treatment } from "../content/health/infections";
import { hurtLook, injuryDef, injuryLimits, injuryLines, type InjuryDef, type InjuryId } from "../content/health/injuries";
import { inWords, kinWord } from "./concerns";
import { GOAL_TEMPLATES } from "../content/goals/templates";
import type { SeasonId } from "./season";
import { livelihoodOf } from "../world/v3/routines";
import { floorName, floorSpace, parseFloor, towerPlan, type Tower } from "../world/tower";
import { towerStyleFor } from "../content/towers";
import type { Staff } from "../content/towers/tenants";
import { wardDuties } from "../content/settlements/worksites/hospitals";
import { worshipAct, worshipHours } from "../content/interiors/worship";
import { passageOn } from "../content/interiors/scripture";
import { beliefsForActor } from "../content/beliefs";
import { localCongregation, sanctuaryAt } from "../content/settlements/religious";
import { roomPropSprite, stupaPathEdge } from "../render/interiors/room";
import { OVERLOOK_CAST_LINES, OVERLOOK_CLEARING, OVERLOOK_ROOM_NOTES } from "../content/interiors/overlook";
import { buildInterior, ROOM_ORIGIN, roomAt, spotsAt, type InteriorLayout, type Spot, type SpotRole } from "../world/interior";
import { buildingUse } from "../content/interiors/select";
import { deliveryAt, motorBody, truckBody, truckOffset, besideTeam, vehicleAt, vehicleSchedule, type Vehicle } from "../world/v3/conveyances";
import type { DailyGoal, GoalContext } from "../content/goals/types";
import { finishSteps, routeSteps, type RouteResult } from "./routing";
import { acrossFieldRow, terrainJump, terrainLeap, type LeapResult } from "./topography";
import { boundaryGraph } from "../render/fence-pass";
import { advanceFauna, stepAllowed } from "./fauna-sim";
import { ageDung, capDung, dungObject } from "./dung";
import { ageRemains, pruneRemains, remainsObject } from "./remains";
import { remainsOf } from "../content/fauna/remains";
import { dungOf, dungPerDay } from "../content/fauna/dung";
import { aerialStates, type FaunaGroup, type FaunaMember } from "./fauna";
import {
  ensureVitals,
  faunaName,
  maxHp,
  legendKey,
  memberAt,
  TIERS,
  missileOf,
  launchers,
  weaponOf,
  type CueKind,
  type Signal,
  type SignalInput,
  type CreatureHit,
  type FaunaTier,
  type Weapon,
} from "./combat";
import { WOUNDS, type FightResult } from "./skirmish-bridge";
import { faunaAt, faunaCombat, faunaLook, faunaProfile } from "../content/fauna";
import {
  cycleSpecies,
  isMountTreat,
  isRideableSpecies,
  mountLabel,
  mountSpec,
  SPUR_COST,
  SPUR_PERFECT_COST,
  type MountVoice,
  type PlayerMount,
} from "./riding";
import { pestArrival, pestNoun, pestOf, pestsFor, type CropPest } from "../content/agriculture/pests";
import { livelihoodById } from "../content/characters/livelihoods";
import { smokingFrom } from "../content/characters/smoking";
import { capabilitiesFor, matchesCharacterScope } from "../content/characters/resolve";
import { amountIn, moneyFor } from "../content/economy/money";
import { coinsFor, menuFor, type Dish } from "../content/economy/menus";
import { CYCLE_SPECS, cycleDescription, cycleLabel } from "./cycles";
import { openGameFor, tableGames } from "../content/games";
import { venueOfClaim } from "../content/venues";
import { beastOf } from "../content/economy/carrying";
import { climbable, useOf } from "../content/props/uses";
import { workplaceFor } from "../content/characters/workplace";
import { propSprite } from "../content/props/place";
import { buildingModel, buildingRoofCells, walkableRoof } from "../content/graphics/models";
import {
  levelOf,
  marksmanReach,
  PER_LEVEL,
  SKILLS,
  rankOf,
  startingSkills,
  type SkillGain,
  type SkillId,
} from "./skills";
import { optionsAt, pendingPicks, technique, TIERS as TECHNIQUE_TIERS, type TechniqueId } from "./techniques";
import { faunaBlockOf, habitatScorer, standingCrop } from "../world/v3/fauna";
import { timetable, trainOver, type Run } from "../world/v3/railway";
import { herdNoun, herdWords, keptSpecies } from "../content/fauna/herding";
import { crops, pickable } from "../content/agriculture/crops";
import { cropStage } from "../content/agriculture";
import type { CropId, Season } from "../content/agriculture/types";
import { gardenPlant, vegetableId } from "../content/agriculture/gardens";

/** How a crop's stage reads in a prompt that is telling you to come back. */
const STAGE_WORD: Record<string, string> = {
  bare: "not sown yet",
  sown: "only just up",
  green: "still green",
  stubble: "already cut",
  ripe: "ready",
};

/** Cells either side of the player whose animal groups stay in the save. */
const FAUNA_KEEP = 160;
/** Grain from one reaped field cell, and the parcel size an ordinary farm works. */
const GRAIN_PER_CELL = 6;
const PARCEL_CELLS = 45;
/** Seconds the collector spends at each farm's door. */
const ROUND_STOP = 900;
/** Store grain, in days of one person's bread, to a sack on the counter. */
const GRAIN_PER_SACK = 20;
/** Items priced by the grain in local stores. */
const TOLLED = new Set(["grain", "wood", "salt", "wool", "cloth", "fish", "hide", "ore", ...wares.map((w) => w.id)]);
const BLESSINGS: Record<string, string> = {
  european: "God keep you.",
  "north-african-west-asian": "God reward you.",
  "south-asian": "May the gods favour you.",
  "east-asian": "May you be well and at peace.",
  "southeast-asian": "May you be well and happy.",
  "inner-eurasian": "May your road be open.",
  mesoamerican: "The gods see what you give.",
};
const GUARD_ARMS = ["spear", "halberd", "glaive", "musket", "bow", "macuahuitl", "crossbow", "sling"];
/** A watchman's own weapon, wherever in their kit it is. */
const armsOf = (a: Actor) => GUARD_ARMS.find((id) => (a.inventory[id] ?? 0) > 0);
/** Lamp-lighting to dawn: when a watch goes on with a light. */
const dark = (clock: number) => {
  const hour = (((clock / 3600) % 24) + 24) % 24;
  return hour >= 19 || hour < 6;
};
const STAPLES = new Set(["grain", "bread", ...wares.filter((w) => w.good === "grain" || w.good === "bread").map((w) => w.id)]);
/** The season the grain comes in. Mediterranean wheat is cut in early summer,
 * Nile and Mesopotamian barley in spring, the monsoon's crop after the rains. */
const HARVEST: Partial<Record<string, string>> = { temperate: "autumn", boreal: "autumn", mediterranean: "summer", arid: "spring", tropical: "autumn", monsoon: "autumn" };
/** The items that cost more where the place lacks what they are made of. */
const IMPORTED: Partial<Record<Resource, Set<ItemId>>> = {
  grain: STAPLES,
  fish: new Set(["fish"]),
  timber: new Set(["wood", "walking-cane", ...wares.filter((w) => w.good === "timber").map((w) => w.id)]),
  ore: new Set(["tool", "arrow", "headwear-helmet", ...wares.filter((w) => w.good === "ironwork").map((w) => w.id)]),
  herds: new Set(["wool", "hide", "meat"]),
  salt: new Set(["salt"]),
};
/** Carriage by sea was cheapest and over land dearest by far: Diocletian's
 * price edict puts sea, river and land at roughly 1, 5 and 28 for the same
 * distance. Compressed here to markups a player can still afford. */
const ROUTE_MARKUP: Record<string, number> = { "by sea": 1.25, "by river": 1.5, "by road": 2, overland: 2.5 };
// How an illness looks to the sick and to their family: symptoms, never a diagnosis.
const SICK: Record<string, [own: string, other: string]> = {
  fever: ["Your head aches and your whole body is hot and heavy. It is hard to stand for long.", "{Name} has a fever and has gone to lie down."],
  cough: ["You woke with a tight chest and a cough that won't settle. Now you're hot one minute and shivering the next.", "{Name} has a hacking cough and is hot to the touch."],
  flux: ["Your stomach turned in the night and you've had diarrhea ever since. Now you're weak and very thirsty.", "{Name} has diarrhea and cramps and can barely keep water down."],
  wound: ["The cut has gone red and swollen, and it throbs. You feel feverish.", "{Name}'s wound has gone red and swollen, and {name} is feverish."],
  childbed: ["Since the birth you have been weak, and now a fever has set in.", "Since the birth {name} has been weak, and now a fever has set in."],
  smallpox: ["You are burning with fever and your back aches. Red spots are coming up on your face.", "{Name} is burning with fever, and red spots are coming up on {name}'s face."],
  measles: ["Your eyes are red and streaming, you have a fever, and a blotchy rash is spreading from your face.", "{Name} has red, streaming eyes, a fever, and a blotchy rash spreading from the face down."],
  plague: ["You are burning with fever, and there is a hard, painful swelling in your groin.", "{Name} is burning with fever and has a hard, painful swelling under one arm."],
  break: ["Your arm is broken. It hurts to move at all.", "{Name} has broken an arm and is in a lot of pain."],
};
/** Clock seconds between looks for a new raid, and the odds each time. A game
 * minute is about three real seconds. */
const RAID_CHECK = 60;
const RAID_CHANCE = 0.3;
const RAID_CAP = 2;
const RAID_REACH = 22;
/** Cells a raid eats before it has had its fill, and the longest it stays. */
const RAID_FILL = 30;
const RAID_STAY = 1500;
/** Seconds before grass closes over a hole an animal dug. */
const SCRAPE_HEALS = 5 * 86400;
import {
  axeWork,
  pickWork,
  type ToolAction,
  ROCK_BLOWS,
  AXE_ROCK_BLOWS,
  STUMP_BLOWS,
  editedDecoration,
  fellingSwings,
  plantClass,
  tileKey,
  woodYield,
  isWorkedGround,
  isRock,
  LOGS_SPRITE,
  plantName,
  STUMP_SPRITE,
  type TileEdit,
} from "./tile-edits";

/** Elevation carried by one altitude step, matching the terrain renderer. */
const TERRAIN_STEP = 14;
// About a map and a half: half a map of open water is easy, two maps is not.
const SWIM_RANGE = 450;
const SWIM_WARNINGS: [number, string][] = [
  [0.5, "Your arms are growing heavy."],
  [0.75, "You are tiring badly. Make for shore."],
  [0.9, "You are swallowing water. You cannot keep this up much longer."],
];
const FORD_DEPTH = 0.55;
/** Clock seconds: leaning on someone this soon after is the same collision. */
const BUMP_GAP = 2;
export type TreeFind = "nest" | "hive" | "fruit" | "cones";
const TREE_FINDS: Record<TreeFind, { loot: { item: string; n: number }[]; told: string }> = {
  nest: { loot: [{ item: "eggs", n: 3 }, { item: "feathers", n: 1 }], told: "A nest tumbles out of the branches. Three speckled eggs, unbroken!" },
  hive: { loot: [], told: "A wild hive drops out of the tree and lands at its foot, humming. The bees are still on the comb." },
  fruit: { loot: [{ item: "fruit", n: 4 }], told: "Ripe fruit comes pattering down out of the crown." },
  cones: { loot: [{ item: "pinecone", n: 3 }, { item: "resin", n: 1 }], told: "Cones rattle down through the needles, sticky with resin." },
};
const AUTHORITY = /basilica|meeting hall|guild hall|council|palace|temple|chapel|church|shrine|mosque|synagogue/i;
/** Clock seconds: offence taken again this soon costs no more trust. */
const AFFRONT_GAP = 30;
import { facingFromStep } from "./facing";
import { carFacing, carFrame, carReach, carSpec } from "./cars";
import {
  doorAccess,
  clearDoorsteps,
  doorApproach,
  isShutBarrier,
  townGateShut,
  type DoorVerdict,
} from "./doors";

/** North, east, south, west: the order `direction` is stored in. */
const CARDINALS: [number, number][] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
import {
  isSolid,
  reactionFor,
  toolClass,
  toughness,
  type Hit,
  type HitClass,
  type ToolClass,
} from "./reactions";
import type { Ask, CallIn, Favour, Fire, Place, Point, Stats, WalkOff, WallWalk, Word } from "./types";
import { momentRooms, type StartBrief, type WorldSetting } from "../content/geography/types";
const GROUND_HIT: Record<string, HitClass> = {
  water: "water",
  marsh: "marsh",
  sand: "sand",
  snow: "snow",
  dirt: "soil",
  dry: "soil",
  field: "soil",
  grass: "grass",
  rock: "stone",
  paving: "stone",
  bridge: "timber",
  floor: "timber",
};
import {
  floraRegion,
  speciesAt,
  speciesById,
  type FloraRegion,
  type Species,
} from "../content/ecology/flora";
import { bloomsAt } from "../content/ecology/blooms";
import { isGrassTuft } from "../content/ecology/vegetation";
import { treeAt, underground, undergroundLine, WEB_REACH, type Underground, type UndergroundSite } from "../content/ecology/mycorrhiza";
import { tideAt } from "../content/geography/waterscapes";

const HEN_RAIDERS = ["red-fox", "grey-fox", "golden-jackal", "coyote"];
const copy = <T>(x: T): T => structuredClone(x);
/** Building claims (`civic-…`, `venue-venue.…`) that serve as each kind of room in a staged opening. */
const MOMENT_ROOMS: Partial<Record<(typeof momentRooms)[number], RegExp>> = {
  hall: /^civic-|town-hall|guild-hall|union-hall|meeting-house|assembly|longhouse-council|mens-house|age-set-house/,
  temple: /^religious-|mosque|sufi-lodge|\.wat$|\.kiva$/,
  tavern: /tavern|alehouse|teahouse|coffee-house|kahvehane|izakaya|pulqueria|chicheria|chaikhana/,
  bath: /bath-house|hammam|sento|sweat|temazcal/,
  school: /school|terakoya|madrasa|gurukula|calmecac|telpochcalli/,
  theatre: /playhouse|opera-house|theatre|cinema|noh-stage/,
  hotel: /overlook|hotel/,
};
const listing = (xs: string[]) =>
  xs.length < 2
    ? xs.join("")
    : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;
/** Routines built in one call to `advance`. */
const ROUTINE_BUILDS_PER_ADVANCE = 32;
/** A routine averages 0.17 s to build in London and can take over a second,
 * so a crowd woken at once is spread over steps rather than built in one. */
const ROUTINE_BUILDS_PER_STEP = 2;
/** The generated decoration function of each world, before any engine wrapped
 * it in its own tile edits. */
const baseTopography = new WeakMap<WorldModel, NonNullable<WorldModel["topography"]>>();
const grownDecoration = new WeakMap<WorldModel, WorldModel["decoration"]>();
function reverseRelation(actor: Actor, relation: SocialRelation): SocialRelation["kind"] {
  if (relation.reciprocal) return relation.reciprocal;
  switch (relation.kind) {
    case "parent": return "child";
    case "child": return "parent";
    case "servant":
    case "apprentice": return "master";
    case "parent-in-law": return "child-in-law";
    case "child-in-law": return "parent-in-law";
    // Older generators did not retain the reverse link.
    case "master": return actor.origin?.livelihood === "apprentice" || /^apprentice\b/i.test(actor.role)
      ? "apprentice" : "servant";
    default: return relation.kind;
  }
}
/** "Old mahua", "Young ash", "Hazel sapling": the species with its growth stage. */
const treeLabel = (tree: string, sprite: string) => {
  const stage = /-(sapling|young|giant)$/.exec(sprite)?.[1];
  const label = stage === "sapling" ? `${tree} sapling` : stage === "giant" ? `old ${tree}` : stage === "young" ? `young ${tree}` : tree;
  return label.replace(/^./, (c) => c.toUpperCase());
};
const treeName = (sprite: string) =>
  sprite
    .replace(/^(nature-understory|nature|ecology)-/, "")
    .replaceAll("-", " ")
    .replace(/^./, (c) => c.toUpperCase());
/** Saves from before wearables carry an authored look; give them the matching worn slots. */
function migrateWorn(snapshot: Snapshot): Snapshot {
  for (const actor of [snapshot.player, ...snapshot.actors])
    if (actor.kind === "human" && actor.appearance && !actor.worn)
      actor.worn = wornFromWearing(actor.appearance.wearing, undefined, undefined, actor.appearance.adornment);
  return snapshot;
}

/** Whether an object stands on a cell. A wide prop, such as a big hearth,
 * covers the cells its `span` reaches either side of its own. */
const covers = (o: WorldObject, x: number, y: number) => {
  if (o.size) return x >= o.pos.x && x < o.pos.x + o.size[0] && y >= o.pos.y && y < o.pos.y + o.size[1];
  const span = o.prop ? propDefs[o.prop]?.span : undefined;
  return span
    ? Math.abs(o.pos.x - x) <= span[0] && Math.abs(o.pos.y - y) <= span[1]
    : o.pos.x === x && o.pos.y === y;
};
function indexObstacle(cells: Map<string, WorldObject[]>, o: WorldObject) {
  if (o.kind !== "gate" && o.kind !== "door" && !o.prop) return;
  const [sx, sy] = (o.prop && propDefs[o.prop]?.span) || [0, 0];
  const [w, h] = o.size ?? [sx + 1, sy + 1];
  for (let dy = o.size ? 0 : -sy; dy < h; dy++)
    for (let dx = o.size ? 0 : -sx; dx < w; dx++) {
      const key = `${o.pos.space}:${o.pos.x + dx},${o.pos.y + dy}`;
      const here = cells.get(key);
      if (here) here.push(o);
      else cells.set(key, [o]);
    }
}
export const nearestCell = (o: WorldObject, at: Position): Position =>
  o.size
    ? {
        x: Math.max(o.pos.x, Math.min(o.pos.x + o.size[0] - 1, at.x)),
        y: Math.max(o.pos.y, Math.min(o.pos.y + o.size[1] - 1, at.y)),
        space: o.pos.space,
      }
    : o.pos;
const softProp = (d: { breakable?: string; family?: string } | undefined) =>
  d?.breakable === "fiber" || d?.breakable === "paper" || d?.breakable === "plastic" ||
  d?.family === "sack" || d?.family === "palace-zabuton";
const HEAVY_ITEM_SPRITES = new Set([
  "rock", "rock-1", "rock-2", "obsidian", "flint", "ore", "log", "tool",
  "rifle", "musket", "pistol", "crossbow", "walking-cane", "throwing-stick",
  "paddle", "water-pole", "carrying-pole", "lamp-pole", "yoke", "mantel-clock", "censer",
]);
const HEAVY_ITEM_IDS = new Set([
  "stick", "stone-lamp", "clay-pot", "amphora", "glazed-jar", "barrel",
  "cauldron", "silver-ingot", "copper-ingot", "horseshoe", "shears", "kalashnikov",
]);
const heavyItem = (item: ItemDef) =>
  !!item.hand?.strike || HEAVY_ITEM_SPRITES.has(item.sprite) || HEAVY_ITEM_IDS.has(item.id);
const UNCLIMBABLE_OBJECT = /\b(sign|signal|lamp|post|pole|bin|mailbox|hoop|well|pump|hydrant|bollard|meter)\b/i;
/** Where the work itself is done when the map gave the trade no tool of its own. */
const PROPLESS: Record<ProcessFamily, string> = {
  tend: "your yard",
  gather: "your yard",
  transform: "your workshop",
  carry: "your yard",
  serve: "your house",
};
/** How the player can pitch in on someone else's work. */
const HELP: { label: string; stat: keyof import("./types").Stats; odds?: number; minutes: number; fatigue: number; xp: number; bonus?: number; line: string; lost?: string }[] = [
  { label: "Keep pace with {name}", stat: "endurance", odds: 0.45, minutes: 150, fatigue: 18, xp: 6, bonus: 1,
    line: "You keep pace with {name} the whole way through. {name} says nothing, which is praise.",
    lost: "You tire long before {name} does, but between you the work gets done." },
  { label: "Do what you're shown", stat: "wit", minutes: 120, fatigue: 10, xp: 4,
    line: "You do as {name} shows you, and the work goes quicker for two." },
  { label: "Ask {name} to teach you", stat: "wit", minutes: 150, fatigue: 8, xp: 9,
    line: "{name} talks you through it as you go. You'll know how next time." },
];
const WALL_ANSWERS: { kind: "down" | "explain" | "bribe" | "run"; label: string; stat?: keyof import("./types").Stats; odds?: number; coin?: number; line: string; lost?: string }[] = [
  { kind: "down", label: "Come down", line: "You go back down. {name} watches you all the way to the ground." },
  { kind: "explain", label: "Explain yourself", stat: "wit", odds: 0.4,
    line: "{name} hears you out, grumbles, and lets you stay. \"Half an hour. Then you're gone.\"",
    lost: "{name} isn't having any of it. \"Tell it to the magistrate. Now get down.\"" },
  { kind: "bribe", label: "Pay him to look away", coin: 2,
    line: "{name} pockets the coins and turns to look out over the fields.",
    lost: "{name} knocks the coins out of your hand. \"Trying to buy the watch? You'll be reported for that.\"" },
  { kind: "run", label: "Run along the wall", line: "You turn and run along the wall. {name} comes after you, shouting." },
];
const TOLL_ANSWERS: { kind: "pay" | "bribe" | "talk" | "slip"; label: string; stat?: keyof import("./types").Stats; odds?: number; line: string; lost?: string }[] = [
  { kind: "pay", label: "Pay the toll", line: "You pay, and {name} waves you through." },
  { kind: "bribe", label: "Pay half to look the other way",
    line: "{name} pockets it and looks the other way.",
    lost: "{name} hands it back. \"Not from you. The full toll, and I'll remember your face.\"" },
  { kind: "talk", label: "Say it's for your own household", stat: "wit", odds: 0.35,
    line: "{name} looks you over. \"Go on, then.\"",
    lost: "\"That's what they all say.\" {name} takes the toll." },
  { kind: "slip", label: "Keep walking into the crowd", stat: "agility", odds: 0.4,
    line: "You keep walking. Nobody shouts after you.",
    lost: "{name} catches your arm. \"Smuggling? Then the goods are forfeit.\" A quarter of your load is taken." },
];
/** What the duty on goods at a town gate was called, glossed where the word is not English. */
function tollName(s: import("./types").Pack["setting"]) {
  if (!s) return "the toll";
  if (s.culture === "north-african-west-asian" && s.year >= 650) return "the ushr, the customs tenth";
  if (s.year >= -30 && s.year < 480 && (s.culture === "european" || s.culture === "north-african-west-asian")) return "the portorium, the customs duty";
  if (s.culture === "european" && s.year >= 1650) return "the octroi, the town's duty on goods";
  if (s.culture === "east-asian" && s.year >= 1853) return "the likin, the transit tax";
  return "the toll";
}
const workSkill: Record<ProcessFamily, SkillId> = {
  tend: "farming",
  gather: "foraging",
  transform: "crafting",
  carry: "wayfaring",
  serve: "speech",
};

/** Trades outside the office whose first step of the day is at a machine. */
const FLOOR_JOBS = new Set(["printer", "power-loom-weaver", "mill-worker"]);

export class Engine {
  state: Snapshot;
  /** Set by a chronicle to witness every command, human or agent. */
  onAct?: (request: CommandRequest, result: CommandResult) => void;
  constructor(
    readonly world: WorldModel,
    readonly items: Record<ItemId, ItemDef>,
    snapshot?: Snapshot,
  ) {
    this.state = snapshot
      ? migrateWorn(copy(snapshot))
      : {
          manifest: {
            seed: "",
            pack: world.pack.id,
            schema: world.pack.setting ? 2 : 1,
            simulation: world.generatorVersion === 3 ? 2 : 1,
            hazards: 2,
            survival: 1,
            disease: 1,
            ...(world.generatorVersion === 3 ? { watchRouting: 1 as const } : {}),
            generator: world.generatorVersion ?? 1,
            content: 1,
            atlas: world.pack.setting ? 2 : 1,
            ...(world.pack.setting
              ? { setting: copy(world.pack.setting) }
              : {}),
          },
          clock: 9 * 3600,
          revision: 0,
          randomCounter: 0,
          player: {
            id: "player",
            name: world.pack.characterName,
            role: world.pack.role,
            condition: world.pack.setting?.condition,
            kind: "human",
            pos: copy(world.spawn),
            home: copy(world.spawn),
            work: copy(world.spawn),
            sprite: world.pack.playerSprite,
            inventory: copy(world.pack.startInventory),
            activity: world.pack.setting?.situation?.support === "raft" ? "Afloat on a raft" : "Exploring",
            ...(world.pack.setting?.situation && world.pack.setting.situation.support !== "land"
              ? { afloat: world.pack.setting.situation.support } : {}),
            fatigue: 0,
            hunger: 12,
            trust: 0,
            memories: [],
            direction: 2,
          },
          ...(world.households ? { households: copy(world.households) } : {}),
          actors: copy(world.initialActors).map((a) => ({
            ...a,
            lastUpdated: 9 * 3600,
          })),
          objects: copy(world.initialObjects),
          events: [],
          notes: [],
          visited: ["0,0"],
          receipts: {},
          log: [],
          permissions: {},
        };
    // Old snapshots copied the NPC's "master" link back onto the player.
    if (snapshot) {
      for (const relation of this.state.player.relations ?? []) {
        if (relation.kind !== "master") continue;
        const actor = this.state.actors.find((a) => a.id === relation.other);
        const back = actor?.relations?.find((r) => r.other === "player" && r.kind === "master");
        if (!actor || !back) continue;
        const original = world.initialActors.find((a) => a.id === actor.id)
          ?.relations?.find((r) => r.other === "player" && r.kind === "master");
        relation.kind = original?.reciprocal ?? reverseRelation(actor, back);
        relation.reciprocal = "master";
      }
    }
    const edited = (x: number, y: number, base: Decoration | undefined) =>
      editedDecoration(base, this.state.tiles?.[tileKey(x, y)], x, y);
    // The generator hook is what lets collision and pathing see a felled tree;
    // wrapping the public function covers worlds built without it. A world
    // outlives the engine that first wrapped it — map travel builds a new
    // engine on the same world — so wrap the original each time rather than
    // stacking one engine's edits on the last one's.
    world.overrideDecoration?.(edited);
    const grown = (grownDecoration.get(world) ??
      grownDecoration
        .set(world, world.decoration.bind(world))
        .get(world)!) as WorldModel["decoration"];
    world.decoration = (x, y) => edited(x, y, grown(x, y));
    if (world.topography) {
      const base = baseTopography.get(world) ?? world.topography.bind(world);
      baseTopography.set(world, base);
      world.topography = (x, y) => {
        const land = base(x, y), edit = land.field && this.state.tiles?.[tileKey(x, y)];
        const seed = edit?.sowing, setting = world.pack.setting;
        if (!land.field || !seed || !setting) return land;
        const season = seasonIndex(this.state.clock);
        const stage = season === seed.season ? "sown" : this.pickedNow(edit) ? "stubble" :
          cropStage(seed.crop, seasonAt(setting.season, this.state.clock) as Season, setting.lat);
        return { ...land, field: { ...land.field, owner: seed.owner, crop: seed.crop, stage } };
      };
    }
    for (const [id, structure] of Object.entries(this.state.places ?? {})) {
      const place = world.place(id);
      if (place) this.setStructure(place, structure);
    }
    clearDoorsteps(this.state.objects, world.places, (x, y) => world.blocked(x, y, "outside"));
    this.syncSeason();
  }
  /** Tells the world the season and tide on the clock, for its fields and water. */
  private fieldDay = -1;
  private objectSeason?: string;
  private syncSeason() {
    const season = seasonIndex(this.state.clock);
    const day = Math.floor(this.state.clock / 86400);
    if (this.fieldDay !== day) {
      this.fieldDay = day;
      let changed = false;
      for (const edit of Object.values(this.state.tiles ?? {})) {
        if (edit.watered !== undefined && edit.watered !== day) {
          delete edit.watered;
          changed = true;
        }
        if (edit.fieldSeason === undefined || edit.fieldSeason === season) continue;
        delete edit.cut; delete edit.banked;
        if (season - edit.fieldSeason >= 4) {
          delete edit.dug; delete edit.puddled; delete edit.furrow; delete edit.sowing; delete edit.fieldSeason;
        }
        changed = true;
      }
      if (changed) this.tilesChanged();
    }
    const setting = this.world.pack.setting;
    if (setting) {
      const now = seasonAt(setting.season, this.state.clock);
      this.world.setSeason?.(now, tideAt(setting, this.state.clock));
      if (now !== this.objectSeason) {
        this.objectSeason = now;
        this.state.objects = this.state.objects.filter(o => !o.seasons || o.seasons.includes(now) || o.carriedBy);
        const present = new Set(this.state.objects.map(o => o.id));
        for (const o of this.world.initialObjects)
          if (o.seasons?.includes(now) && !present.has(o.id)) this.state.objects.push(copy(o));
      }
    }
  }
  /** A cell picked this season; the crop stands again the next. */
  private pickedNow(edit?: TileEdit) {
    return edit?.picked !== undefined && seasonIndex(edit.picked) === seasonIndex(this.state.clock);
  }
  initialize(seed: string) {
    this.state.manifest.seed = seed;
    const asked = this.world.pack.setting;
    if (asked?.weather) this.state.manifest.sky = skyFor(seed, asked.climate, asked.season, asked.weather, this.state.clock);
    if (this.world.pack.setting?.environment) {
      const season = seasonAt(this.world.pack.setting.season, this.state.clock);
      for (const o of this.state.objects)
        refreshResource(o, this.state.clock, season);
    }
    const sites = this.world.activitySites?.("player");
    if (sites) {
      this.state.player.home = { ...sites.home, space: "outside" };
      this.state.player.work = { ...sites.work, space: "outside" };
    }
    const household = this.state.households?.find((h) =>
      h.members.includes("player"),
    );
    if (household) {
      Object.assign(this.state.player, {
        householdId: household.id,
        age: this.world.pack.setting?.character?.age ?? 34,
        knownResources: [],
        relations: this.state.actors.flatMap((a) =>
          (a.relations ?? [])
            .filter((r) => r.other === "player")
            .map((r) => ({
              other: a.id,
              reciprocal: r.kind,
              kind: reverseRelation(a, r),
            })),
        ),
      });
    }
    if (this.world.pack.setting?.below !== "prison") {
      this.event(
        this.state.player.afloat
          ? `Open water stretches to the horizon. You are ${this.state.player.afloat === "swimming" ? "swimming" : `afloat in a ${this.state.player.afloat}`}. Use the movement keys or click the water to move.`
          : this.world.pack.setting?.situation?.landform === "islet"
            ? "You stand on a small island surrounded by ocean."
            : "You arrive as the morning’s work begins. Walk, meet someone, or find your own way.",
        "system",
      );
    }
  }
  private money?: ItemDef;
  item(id: ItemId): ItemDef | undefined {
    const known = this.items[id] ?? this.state.catalog?.[id];
    const setting = this.world.pack.setting;
    if (id === "coin" && known && setting)
      return (this.money ??= { ...known, name: moneyFor(setting).name, description: moneyFor(setting).about });
    const look = known && periodLook(id, this.world.pack.year, setting?.culture);
    if (look) return { ...known, name: look.name, description: look.description };
    if (known) return known;
    const beast = beastOf(id);
    if (beast) return { id, name: beast.day === undefined ? beast.name : `${beast.name}, hired for the day`, sprite: "hide", value: beast.day === undefined ? beast.value : Math.ceil(beast.value / 10) };
    // A garment carries its cloth in its id. Everything a worn item does —
    // the look it adds, the slot it fills — comes from the base definition;
    // the cloth only changes what it is called and what it is worth.
    const q = parseCloth(id);
    const base = q && (this.items[q.base] ?? this.state.catalog?.[q.base]);
    if (!base) return undefined;
    return {
      ...base,
      id,
      name: clothName(base.name, q!.cloth, id, {
        year: this.world.pack.year,
        id: q!.base,
      }),
      value: Math.max(1, Math.round(base.value * clothWorth(q!.cloth))),
    };
  }
  hash() {
    const { receipts, log, notes, narration, ...physical } = this.state;
    return stateHash(physical);
  }
  snapshot() {
    return copy(this.state);
  }
  /** Bring household stocks up to the clock; also the catch-up after an absence. */
  runEconomy() {
    const s = this.state;
    const hour = Math.floor(s.clock / 3600);
    if (!s.households?.length) return;
    if (!s.economy) {
      s.economy = { hour, stock: {}, short: {} };
      seedHouseholds(s, this.world.pack.setting?.year);
      this.seedTidings(s.clock);
      this.world.rotateRoutines?.(s.clock, householdConditions(s), true);
      return;
    }
    const yesterday = Math.floor(s.economy.hour / 24);
    const adults = new Set(
      s.actors.filter((a) => (a.age ?? 20) >= 14).map((a) => a.id),
    );
    runEconomy(
      s.households,
      s.economy,
      hour,
      // Someone laid up makes nothing: a sick miller is a town short of flour.
      (h) => h.members.filter((m) => adults.has(m) && !this.laidUp(m)).length,
      importShare[this.world.pack.setting?.settlement ?? ""],
      // Only the crew fishes, however many grown hands the house has.
      (h, good, at) => good === "grain" ? this.harvestYield(h, at) : good === "fish"
        ? this.catchYield(h, at) * Math.min(1, (this.practices.get(h.id)?.crew ?? 1) / Math.max(1, h.members.filter((m) => adults.has(m)).length))
        : h.makes?.includes("hide") ? this.gameYield(h, at) : 1,
      s.objects.filter(o=>!o.broken && (o.prop==="clothCounter" || o.prop==="grainHoist" || o.shopSupply || o.consignment)),
    );
    if (Math.floor(hour / 24) === yesterday) return;
    this.collectClaim();
    settleRegard(s, householdConditions(s), this.world.pack.setting?.year);
    this.hearCase();
    // At dawn, whoever buys from the player's house and went short holds it
    // against them.
    const mine = s.households.find((h) => h.members.includes("player"));
    if (!mine) return;
    for (const h of s.households) {
      const short = s.economy.short[h.id];
      const letDown = h.buys?.some(
        (b) => b.from === mine.id && short?.includes(b.good),
      );
      const head = letDown && s.actors.find((a) => a.id === h.members[0]);
      if (head) this.regard(head, -1);
    }
  }
  /** Who comes round for the year's claim: the role it names, else the head
   * of the richest household other than the player's. */
  private collector(claim: Claim) {
    const s = this.state, mine = s.player.householdId;
    const named = s.actors.find((a) => a.kind === "human" && !a.dead && a.householdId !== mine && claim.collector.test(a.role));
    if (named) return named;
    const rich = s.households?.filter((h) => h.id !== mine).sort((a, b) => (b.fortune ?? 0) - (a.fortune ?? 0))[0];
    return rich && s.actors.find((a) => a.id === rich.members[0]);
  }
  /** Once a year, in its season, the collector sets out for every farm,
   * nearest door next. With nobody to send, the share is simply taken. */
  private collectClaim() {
    const s = this.state, setting = this.world.pack.setting, claim = setting && claimFor(setting);
    const season = seasonIndex(s.clock);
    if (!setting || !claim?.share || !s.economy || seasonAt(setting.season, s.clock) !== claim.due || s.economy.collected === season) return;
    if (s.economy.rounds) this.finishRounds(claim);
    s.economy.collected = season;
    const collector = this.collector(claim);
    const left = (s.households ?? []).filter((h) => h.makes?.includes("grain") && h.id !== collector?.householdId);
    if (!collector) {
      for (const h of left) this.collectFrom(claim, h);
      return;
    }
    const stops: string[] = [];
    let at = this.farmDoor(this.household(collector.householdId)) ?? collector.home;
    while (left.length) {
      left.sort((a, b) => distance(at, this.farmDoor(a)) - distance(at, this.farmDoor(b)));
      const h = left.shift()!;
      stops.push(h.id);
      at = this.farmDoor(h);
    }
    s.economy.rounds = { by: collector.id, stops };
  }
  private farmDoor(h: Household): Position;
  private farmDoor(h: Household | undefined): Position | undefined;
  private farmDoor(h: Household | undefined) {
    const place = h && this.world.places.find((p) => p.id === h.residence);
    return place ? { ...doorApproach(place), space: "outside" } : h?.home;
  }
  /** The collector's day from eight: a quarter hour at each farm's door,
   * walking where the player might see and stepping over the rest. At the
   * player's own door they come to find the player, if the player is near. */
  private roundsStep(clock: number) {
    const s = this.state, r = s.economy!.rounds!, setting = this.world.pack.setting, claim = setting && claimFor(setting);
    const a = s.actors.find((x) => x.id === r.by);
    if (!claim?.share || !a || a.dead) return claim && this.finishRounds(claim);
    if (Math.floor(clock / 3600) % 24 < 8) return;
    const h = this.household(r.stops[0]), door = this.farmDoor(h);
    const mine = !!h?.members.includes(s.player.id), label = `Collecting ${claim.to}'s share`;
    if (!h || !door) return void this.nextStop();
    if (r.since === undefined) {
      const p = s.player.pos, near = (q: Position) => q.space === p.space && distance(q, p) <= 40;
      if (a.pos.space === door.space && distance(a.pos, door) > 1.6 && !this.world.dormant?.(a.id) && (near(a.pos) || near(door))) {
        a.errand = { to: copy(door), label, until: clock + 120 };
        return;
      }
      if (a.pos.space !== door.space || distance(a.pos, door) > 1.6) this.moveActor(a, copy(door));
      r.since = clock;
      a.errand = { to: copy(door), label, until: clock + ROUND_STOP, pose: "idle" };
      const home = p.space === h.residence || (p.space === door.space && distance(p, door) <= 25);
      if (mine && home && !this.approaching) {
        r.met = "asked";
        this.approaching = {
          id: a.id,
          title: "Collection Day",
          line: `I've come for ${claim.to}'s share: ${shareWords(claim.share)} of your grain.`,
          until: clock + 1800,
          onArrive: () => {
            r.met = "paid";
            this.collectFrom(claim, h, a, true);
          },
        };
      }
      return;
    }
    if (clock - r.since < ROUND_STOP || (mine && this.approaching?.id === a.id)) return;
    if (!mine || r.met !== "paid") this.collectFrom(claim, h, a);
    this.nextStop();
  }
  private nextStop() {
    const e = this.state.economy!, r = e.rounds!;
    r.stops.shift();
    delete r.since;
    delete r.met;
    if (!r.stops.length) delete e.rounds;
  }
  /** Whatever farms the rounds did not reach are collected all the same. */
  private finishRounds(claim: Claim) {
    const e = this.state.economy!, r = e.rounds!;
    const a = this.state.actors.find((x) => x.id === r.by);
    for (const id of r.stops) {
      const h = this.household(id);
      if (h && !(h.members.includes(this.state.player.id) && r.met === "paid")) this.collectFrom(claim, h, a);
    }
    delete e.rounds;
  }
  /** Takes the share from one farm into the collector's store. For the
   * player's own, says what went, and a debt to a landlord starts the rent plot. */
  private collectFrom(claim: Claim, h: Household, collector?: Actor, met = false) {
    const s = this.state, setting = this.world.pack.setting;
    const own = collectClaim(s.economy!, [h], claim.share, this.household(collector?.householdId))[h.id];
    if (!own || !h.members.includes(s.player.id)) return;
    const who = collector?.name ?? "The collector", share = shareWords(claim.share);
    const short = own.owing > 0 ? " The store couldn't spare all of it, and the rest is still owed." : "";
    this.event(met ? `${who} takes ${share} of the grain for ${claim.to}.${short}` : `While you were out, ${who} took ${share} of the grain for ${claim.to}.${short}`);
    const before = s.plot;
    const plot = own.owing > 0 && claim.landlord ? startPlot(s, setting, "rent") : undefined;
    if (plot && plot !== before) this.cards.push({ kind: "turn", title: plot.title, text: plotLine(plot, "intro"), focus: plot.cast.landlord });
  }
  /** The household's yearly due, for Today: the share, to whom, and when. */
  claimDue(): { text: string; when: string; collector?: string } | undefined {
    const s = this.state, setting = this.world.pack.setting, claim = setting && claimFor(setting);
    const mine = this.household(s.player.householdId);
    if (!setting || !claim?.share || !mine?.makes?.includes("grain")) return;
    const order = ["spring", "summer", "autumn", "winter"], now = seasonIndex(s.clock);
    let k = (order.indexOf(claim.due) - order.indexOf(seasonAt(setting.season, s.clock)) + 4) % 4;
    if (k === 0 && s.economy?.collected === now) k = 4;
    // Seasons start at 9 a.m. on day 0, every 28 days, as `seasonIndex` counts them.
    const days = Math.ceil((32400 + (now + k) * 28 * 86400 - s.clock) / 86400);
    const text = `${shareWords(claim.share).replace(/^./, (c) => c.toUpperCase())} of the grain to ${claim.to}`;
    const rounds = s.economy?.rounds, by = rounds && s.actors.find((a) => a.id === rounds.by);
    const when = rounds?.stops.includes(mine.id) ? `${by?.name.split(" ")[0] ?? "The collector"} is coming round today`
      : s.economy?.arrears?.[mine.id] ? "Still owed from the last collection"
      : k === 0 ? "Collected this season" : `Collected in ${days} day${days === 1 ? "" : "s"}`;
    return { text, when, collector: by?.id ?? this.collector(claim)?.id };
  }
  /** The player's trade, their household, and how far into today's work. */
  private trade() {
    const s = this.state;
    const household = s.households?.find((h) => h.members.includes("player"));
    const kit = livelihoodOf(this.world.pack, s.player);
    const setting = this.world.pack.setting;
    const w = s.economy?.work, now = Math.floor(s.clock / 86400);
    // A day's work begun and not finished carries on through the night, until
    // the next morning; its steps, places and wage stay that day's.
    const employment = this.world.activitySites?.("player")?.employment, employer = employment?.kind;
    const recipe = kit && recipeFor(kit, employer);
    const morning = Math.min(6, recipe?.rises ?? 6);
    const day = w && w.day === now - 1 && !w.done && (w.stage > 0 || w.card) && s.clock < now * 86400 + morning * 3600 ? w.day : now;
    const season = (setting ? seasonAt(setting.season, day * 86400 + 43200) : "spring") as SeasonId;
    const today = setting && { employer, faith:kit?.activity === "At the rite" ? (employment?.kind === "worship" ? sanctuaryAt(this.world.place(employment.id))?.faith : beliefsForActor(setting,s.player).worship?.[0]) ?? "" : undefined,
      service:employment?.kind === "worship" ? this.interiorOf(employment.id)?.observance?.service?.label : undefined,
      pick: random(s.manifest.seed, "workday", day), year: setting.year, lon: setting.lon, lat: setting.lat, terminal: kit?.id==="dockworker" && !!this.world.terminal?.(), steel:kit?.id==="dockworker" && this.world.terminal?.()?.steel, lighterage: kit?.id === "porter" ? this.world.anchorage?.()?.cargo : undefined };
    // A farm's day goes by its own crop's calendar, not by the name of the season.
    const process = kit && processFor(kit, setting?.economyRevision,
      household && recipe && !Array.isArray(recipe.day) && !("title" in recipe.day) && recipe.skill === "farming" ? this.cropSeason(household, season) : season, today);
    if (!household || !kit || !process) return;
    const stage = w?.day === day ? w.stage : 0;
    const piece = recipe && pieceOf(recipe, season, today, random(s.manifest.seed, "piece", day));
    return { household, kit, process, day, stage, piece };
  }
  private workAt(o: WorldObject, close: boolean, t = this.trade()): Affordance[] {
    if (!t) return [];
    const { process, stage } = t;
    if (this.placeStep(t) || this.hosting(t)) return [];
    const clientStore = process.steps[stage]?.client ? this.client(t)?.storeId : undefined;
    // The bench in your own house, or a tool or hearth that is no one else's.
    // The store is not a forge: work with no tool here goes to the house.
    const station = clientStore ? o.id === clientStore :
      (o.owner === "player" && o.pos.space !== "outside" && o.id === `${o.pos.space}-work`) ||
      ((!o.owner || o.owner === "player") &&
        process.stations.includes(propDefs[o.prop ?? ""]?.family ?? ""));
    if (!station) return [];
    const done = stage >= process.stages.length;
    return [
      {
        label: done ? "Today's work is done" : this.stepTask(process.steps[stage]),
        command: { type: "interact", target: o.id, action: "work" },
        enabled: close && !done,
        reason: done ? "Come back tomorrow" : close ? undefined : "Walk closer",
      },
    ];
  }
  /** The nearest station where today's work can go on, "done" once it is
   * finished, or undefined for a player with no trade or no station. */
  workStation(): WorldObject | "done" | undefined {
    const p = this.state.player.pos;
    // A station behind a door is still a station, just a long walk away.
    // An indoor trade goes to the bench in the house, past any in the yard.
    const far = (o: WorldObject) =>
      o.id === `${o.pos.space}-work` ? -1 : Math.min(distance(o.pos, p), 1e6);
    let best: WorldObject | undefined,
      done = false;
    const t = this.trade();
    if (!t) return undefined;
    for (const o of this.state.objects) {
      const work = this.workAt(o, true, t)[0];
      if (!work) continue;
      if (!work.enabled) done = true;
      else if (!best || far(o) < far(best)) best = o;
    }
    return best ?? (done ? "done" : undefined);
  }
  /** The household a call-out trade works for today: one of the nearest
   * neighbours, a different one most days. */
  private client(t: NonNullable<ReturnType<Engine["trade"]>>) {
    const near = (this.state.households ?? [])
      .filter((h) => h !== t.household && h.residence && !h.members.includes("player"))
      .sort((a, b) => distance(a.home, t.household.home) - distance(b.home, t.household.home))
      .slice(0, 8);
    return near.length ? near[Math.floor(random(this.state.manifest.seed, "client", t.day) * near.length)] : undefined;
  }
  /** Today's work for the HUD: the stages, how far along, and where the next
   * one is done, named for a person rather than by whatever prop stands there. */
  workPlan() {
    const t = this.trade();
    // The day a staged opening is set on is not a working day.
    if (!t || (this.world.pack.setting?.brief?.moment && this.state.clock < 86400)) return undefined;
    const work = this.state.economy?.work?.day === t.day ? this.state.economy.work : undefined;
    const steps = t.process.steps.map(st => {
      const team = this.teamJob(st, t);
      const task = team && ({ plant: team.a.mount ? "Puddle the rice bed with the buffalo" : "Transplant the worked rice bed", break: "Plough the strip with the oxen", load: "Load the grain cart at the farm", road: "Drive the grain cart to market", unload: "Deliver the grain and step down" } as Record<string, string>)[st.name];
      return { ...st, task: task ?? this.stepTask(st) };
    });
    const field = this.handField(t);
    if (field?.scheduled) steps[t.stage] = { ...steps[t.stage], task: field.words?.title ?? (field.here ? "Choose fieldwork" : "Work your field") };
    const gather = this.gathering(t);
    if (gather) steps[t.stage] = { ...steps[t.stage], task: gather.title };
    const today = {
      gather, field, title: this.dayTitle(t),
      places: t.process.steps.map((st) => {
        if (gathersPlants(t.kit)) {
          const place = st.name === "home" ? this.object(t.household.storeId) : this.state.workday?.patch && this.object(this.state.workday.patch);
          return place ? { pos:place.pos, label:st.name === "home" ? "your household store" : place.name } : undefined;
        }
        return this.stepWhere(st, t) ?? undefined;
      }),
      quality: work?.quality ?? 0,
      pay: work?.pay ?? 0,
      lines: work?.lines ?? [],
      waiting: !!this.waitingCard(),
      /** Who is walking over with the waiting card. */
      coming: this.approaching?.card && this.approaching.card === this.waitingCard() ? this.actorsById?.get(this.approaching.id)?.name.split(" ")[0] : undefined,
      boss: t.process.paid === "wage" ? t.process.boss ?? bossTitle(this.world.pack.setting) : undefined,
      hours: t.process.steps.map((st) => st.hours ?? t.process.hours / t.process.stages.length),
      deadline: this.state.plot && !this.state.plot.ended ? this.state.plot.deadline : undefined,
      expect: this.hosting(t) ? undefined : t.process.paid === "wage" || t.process.paid === "takings"
        ? Math.max(0, Math.round((t.process.paid === "wage" ? 3 : 2) * this.payRate(t)) + (work?.quality ?? 0) + (work?.pay ?? 0)) : undefined,
      skill: t.process.skill,
      wiki: t.process.wiki,
      house: this.houseView(),
    };
    const ps = this.placeStep(t);
    // Out on the water is reached by the boat, from the water's edge.
    const launch = ps?.at.board && !this.state.player.afloat ? waterfrontMember(this.world, t.household)?.launch : undefined;
    if (field || gather || ps)
      return { activity: t.kit.activity, stages: t.process.stages, steps, done: t.stage, station: undefined,
        where: gather?.label ?? field?.label ?? (launch ? "your boat" : ps!.at.label),
        door: gather ? gather.target : field ? { ...(field.target ?? field.parcel.access), space: "outside" } : launch ? { x: launch.water.x - launch.direction.x, y: launch.water.y - launch.direction.y, space: "outside" } : ps!.at.pos,
        side: this.sideJob(), ...today };
    const station = this.workStation();
    const target = typeof station === "object" ? station : undefined;
    const step = t.process.steps[t.stage];
    const client = step?.client ? this.client(t) : undefined;
    const place = target && target.pos.space !== "outside" ? this.world.place(target.pos.space) : undefined;
    const host = client && this.state.actors.find((a) => client.members.includes(a.id));
    const where = !target ? undefined
      : client ? `${host?.name ?? "A neighbour"}'s house`
      : place ? place.owner === "player" ? "your house" : place.name
      : target.id === t.household.storeId ? "your yard"
      : target.owner === "player" ? "your yard" : target.name;
    return {
      activity: t.kit.activity,
      stages: t.process.stages,
      steps,
      done: t.stage,
      station: target,
      where,
      // Where to walk to from outside: the door of a house, else the spot.
      door: place ? { ...place.entrance, space: "outside" } : target?.pos,
      side: this.sideJob(),
      ...today,
    };
  }
  /** The player's own serving house, or the one they work in, where the
   * trade's day is whoever comes in (`src/core/hosting.ts`). */
  private hosting(t = this.trade()): Hosting | undefined {
    const setting = this.world.pack.setting, kind = t?.process.hosts && houseKinds[t.process.hosts];
    if (!t || !kind || !setting) return;
    const space = [t.household.residence, this.world.activitySites?.("player")?.employment?.id]
      .find((id) => id && ["serve", "inn"].includes(this.interiorOf(id)?.params.program ?? ""));
    const room = space && this.interiorOf(space);
    const menu = room && menuFor(setting, room.params.styles.bar ?? served({ id: "pub" }, setting)[0]);
    if (!space || !room || !menu) return;
    return { household: t.household, space, room, menu, fare: fareOf(menu), kind, here: this.state.player.pos.space === space,
      owner: t.process.paid === "takings", working: t.stage < t.process.stages.length };
  }
  private houseWalks = new Map<string, { seat?: Position; to?: Position; direction?: Actor["direction"]; use?: ReturnType<Engine["indoorUses"]["get"]>; steps: number }>();
  /** One step across the room; false once there, or once the way has stayed shut for a few steps. */
  private houseStep(a: Actor, w: { steps: number }, to: Position) {
    if (a.pos.x === to.x && a.pos.y === to.y) return false;
    const { x, y } = a.pos;
    this.stepToward(a, to);
    w.steps = a.pos.x === x && a.pos.y === y ? w.steps + 1 : 0;
    return w.steps < 8;
  }
  private hostFor?: { space: string; host: HouseHost };
  /** What the house module needs of the engine, for the house `h`. */
  private houseHost(h: Hosting): HouseHost {
    if (this.hostFor?.space === h.space) return this.hostFor.host;
    const setting = this.world.pack.setting!, engine = this;
    const sky = (clock: number) => weatherAt(skySeed(this.state.manifest), setting.climate ?? "temperate", setting.season ?? "spring", clock);
    const door = { ...h.room.entry, space: h.space };
    const kinds = wayfarersAt(setting);
    const host: HouseHost = {
      get state() { return engine.state; },
      setting,
      event: (text, kind, at) => this.event(text, kind, at),
      say: (who, text) => this.signal({ kind: "say", who, text }),
      cue: (id, kind, at) => this.cue(id, kind, at),
      actor: (id) => this.actorsById?.get(id) ?? this.state.actors.find((a) => a.id === id),
      regard: (a, delta) => this.regard(a, delta),
      grantXp: (skill, n) => this.grantXp(skill, n),
      skill: (skill) => this.skillLevel(skill),
      advance: (seconds) => this.advance(seconds),
      face: (a) => this.faceEachOther(a),
      arrive: (a) => {
        if (a.pos.space !== h.space) return false;
        let w = this.houseWalks.get(a.id);
        if (!w) {
          // The room has seated them already: keep the seat and start them at the door.
          // A seat is a piece of furniture: walk to the floor beside it.
          const seat = { ...a.pos }, beside = [[0, 0], [0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
            .map(([x, y]) => ({ ...seat, x: seat.x + x, y: seat.y + y })).find((p) => !this.blocked(p.x, p.y, p.space));
          w = { seat, to: beside ?? seat, direction: a.direction, use: this.indoorUses.get(a.id), steps: 0 };
          this.houseWalks.set(a.id, w);
          this.indoorUses.delete(a.id);
          this.moveActor(a, { ...door });
          return false;
        }
        const seat = w.seat!, to = w.to!;
        if (this.houseStep(a, w, to)) return false;
        this.moveActor(a, seat);
        a.direction = w.direction!;
        if (w.use) this.indoorUses.set(a.id, w.use);
        this.houseWalks.delete(a.id);
        return true;
      },
      depart: (a) => {
        const w = this.houseWalks.get(a.id) ?? { steps: 0 };
        this.houseWalks.set(a.id, w);
        this.indoorUses.delete(a.id);
        if (a.pos.space === h.space && Math.max(Math.abs(a.pos.x - door.x), Math.abs(a.pos.y - door.y)) > 1 && this.houseStep(a, w, door)) return false;
        this.houseWalks.delete(a.id);
        return true;
      },
      place: (a, label) => {
        this.moveActor(a, this.indoorSpot(a, h.space, label, Object.keys(this.state.house?.callers ?? {}).indexOf(a.id)));
        return this.indoorUse(a.id, a.pos)?.role === "bed";
      },
      stand: (a, at) => {
        this.indoorUses.delete(a.id);
        this.moveActor(a, { ...at, space: h.space });
      },
      refresh: () => {
        this.staffed = undefined;
        this.regulars = undefined;
      },
      regulars: () => (this.regularsAt(), this.regulars?.raw ?? []),
      worth: (item) => (this.item(item) ? this.value(item) : 0),
      itemName: (item) => this.item(item)?.name,
      money: (coins) => {
        const written = Math.round(coins * h.menu.coin * 100) / 100;
        if (h.menu.money) return written > 0 ? h.menu.money(written) : undefined;
        return coins < 1 ? undefined : amountIn(setting, Math.round(coins), this.coined());
      },
      cold: (clock) => sky(clock).tempC < 8,
      wet: (clock) => sky(clock).rain > 0.25,
      market: (clock) => !!marketDay(setting, clock),
      wayfarers: () => kinds,
      brews: () => !!h.household.makes?.includes("drink"),
      sound: (kind) => void (this.lastRoomSound = kind),
    };
    this.hostFor = { space: h.space, host };
    return host;
  }
  private houseMinute?: number;
  private keeps?: { day: number; hosts: boolean };
  private tickHouse() {
    // Asked once a day: most players keep no house, and the trade is not cheap to work out.
    const today = Math.floor(this.state.clock / 86400);
    if (this.keeps?.day !== today) this.keeps = { day: today, hosts: !!this.trade()?.process.hosts };
    const h = this.keeps.hosts ? this.hosting() : undefined;
    if (h) this.houseMinute = houseTick(this.houseHost(h), h, this.houseMinute);
  }
  private houseCell = (o: WorldObject) => nearestCell(o, this.state.player.pos);
  private hostAction(target: string) {
    const h = this.state.house && this.hosting();
    return h ? houseAction(this.houseHost(h), h, target, this.houseCell) : undefined;
  }
  /** The nearest thing the keeper can do from where they stand. */
  private hostHere() {
    const h = this.state.house && this.hosting(), next = h && houseNext(this.houseHost(h), h, this.houseCell, true);
    return next && { label: next.label, command: { type: "interact" as const, target: next.id, action: "host" as const } };
  }
  /** What the keeper should see to next and where, for the autopilot. */
  hostNext() {
    const h = this.state.house && this.hosting();
    return h ? houseNext(this.houseHost(h), h, this.houseCell) : undefined;
  }
  houseMarks() {
    const h = this.state.house && this.state.player.pos.space === this.state.house.space ? this.hosting() : undefined;
    return h ? houseMarks(this.houseHost(h)) : [];
  }
  private houseView() {
    const h = this.state.house && this.hosting();
    return h ? houseView(this.houseHost(h), h) : undefined;
  }
  private holdings = new Map<string, ReturnType<typeof fieldParcels>>();
  private farmParcels(h: Household) {
    let parcels = this.holdings.get(h.id);
    if (!parcels) {
      parcels = fieldParcels(this.world, h);
      if (parcels.length) this.holdings.set(h.id, parcels);
    }
    return parcels;
  }
  private handField(t = this.trade()) {
    const step = t?.process.steps[t.stage], setting = this.world.pack.setting;
    if (!t || !setting || !this.farming(t) || (setting.brief?.moment && this.state.clock < 86400)) return;
    const team = step && this.teamJob(step, t);
    const scheduled = step?.at === "field" && !team;
    const parcels = this.farmParcels(t.household);
    if (!parcels.length) return;
    const p = this.state.player.pos;
    const pass = this.state.workday?.day === t.day ? this.state.workday.field : undefined;
    const idOf = (q: typeof parcels[number]) => `field:${t.day}:${t.stage}:${q.access.x},${q.access.y}`;
    const current = pass && parcels.find(q => idOf(q) === pass.id);
    const nearby = parcels.find(q => onParcel(this.world, q, p));
    if (!scheduled && !current) {
      if (!nearby) return;
      const due = step && this.stepWhere(step, t);
      if (due && distance(p, due.pos) <= 2.5) return;
    }
    const parcel = current ?? nearby ?? parcels[0];
    const id = idOf(parcel);
    const household = this.state.households?.find(h => parcel.owner && h.members.includes(parcel.owner)) ?? t.household;
    const stored = pass?.id === id ? pass : undefined;
    const season = seasonAt(setting.season, this.state.clock) as Season;
    const stock = this.state.economy?.stock[household.id]?.grain ?? 0;
    const fromPlayer = (q: Point) => Math.hypot(q.x - p.x, q.y - p.y);
    const available = stored?.cells.filter(q => cellJobs(this.world, this.state, q, season, stock).includes(stored.job));
    const selected = stored;
    const here = onParcel(this.world, parcel, p) || p.space === "outside" && fromPlayer(parcel.access) <= 1.5;
    const wet = !!this.world.topography?.(parcel.access.x, parcel.access.y)?.field?.wet || crops[parcel.crop].wet === true;
    const words = selected && fieldWords(selected.job, parcel.crop, wet, setting);
    const target = available?.reduce<Point | undefined>((best, q) => !best || fromPlayer(q) < fromPlayer(best) ? q : best, undefined);
    const label = parcel.owner && t.household.members.includes(parcel.owner) ? "your field" : "the hired field";
    return { parcel, household, scheduled, id, here, selected, available, wet, words, target, label };
  }
  private gathering(t = this.trade()) {
    if (!t || !gathersPlants(t.kit) || t.stage >= t.process.stages.length) return;
    const s = this.state, p = s.player, day = s.workday;
    const patch = day?.day === t.day && day.patch ? this.object(day.patch) : undefined;
    const season = seasonAt(this.world.pack.setting?.season ?? "spring", s.clock);
    const available = !!patch && foodPatch(patch, season) && !patch.depleted && (patch.inventory[patch.resource!.item] ?? 0) > 0;
    const home = t.stage === 2 || !!p.basket && (!available || p.basket.count >= BASKET_SIZE);
    const store = this.object(t.household.storeId);
    const target = home ? store?.pos : available ? patch!.pos : undefined;
    const choosing = !target;
    const label = home ? "your household store" : patch && available ? patch.name.toLowerCase() : "seasonal wild food";
    const verb = home ? "Empty basket" : patch?.resource?.item === "roots" ? "Dig a root" : "Pick a handful";
    const title = choosing ? "Choose a gathering patch" : home ? "Bring the basket home" : patch!.name;
    return { choosing, home, target, patch, store, season, title, label, verb,
      here: !target || distance(p.pos, target) <= 1.5, count: p.basket?.count ?? 0,
      id: `gather:${t.day}:${day?.patch ?? ""}` };
  }
  private showPatches() {
    const t = this.trade(), g = this.gathering(t);
    if (!t || !g?.choosing) return;
    const p = this.state.player.pos;
    const from = p.space === "outside" ? p : { ...(this.world.place(p.space)?.entrance ?? t.household.home), space: "outside" };
    const candidates = this.state.objects.filter(o => foodPatch(o, g.season) && !o.depleted &&
      (o.inventory[o.resource!.item] ?? 0) > 0 && (!o.owner || t.household.members.includes(o.owner)) && distance(from, o.pos) <= 110)
      .sort((a, b) => distance(from, a.pos) - distance(from, b.pos) || a.id.localeCompare(b.id));
    const options: WorldObject[] = [];
    for (const o of [...candidates.filter((o,i) => candidates.findIndex(q => q.resource!.item === o.resource!.item) === i), ...candidates]) {
      if (options.includes(o)) continue;
      const stand = [o.pos, { ...o.pos, y:o.pos.y+1 }, { ...o.pos, x:o.pos.x-1 }, { ...o.pos, x:o.pos.x+1 }, { ...o.pos, y:o.pos.y-1 }];
      if (distance(from,o.pos) > 1.5 && !stand.some(q => !this.playerBlocked(q.x,q.y,"outside") && this.findRoute(from,q,"player",4800).status === "found")) continue;
      options.push(o);
      if (options.length === 3) break;
    }
    const card = `patch:${t.day}:${this.state.revision}`;
    this.fixDay();
    this.state.workday!.patchChoices = { card, ids:options.map(o => o.id) };
    if (this.cards.some(c => c.choose?.card === card)) return;
    const choices = options.map((o,index) => {
      const bearing = ["east","southeast","south","southwest","west","northwest","north","northeast"][(Math.round(Math.atan2(o.pos.y-from.y,o.pos.x-from.x)/(Math.PI/4))+8)%8];
      const n = o.inventory[o.resource!.item]!;
      return { index, label: o.name, note: `${Math.round(distance(from,o.pos))} paces ${bearing} · ${n} handful${n === 1 ? "" : "s"}` };
    });
    this.cards.push({ kind: "speech", title: "Gathering wild food",
      text: choices.length ? "Where will you take your basket?" : "Nothing ripe is within reach here. Try farther along the settlement edge.",
      choose: { card, choices: choices.length ? choices : [{ index: 0, label: "Keep looking" }] } });
  }
  private *gatherWork() {
    const t = this.trade(), g = this.gathering(t);
    if (!t || !g?.here) return;
    if (g.choosing) { this.showPatches(); return; }
    const p = this.state.player;
    if (g.home && g.store) {
      const load = emptyBasket(p, g.store);
      if (load) {
        const made = this.today().made;
        made[load.item] = (made[load.item] ?? 0) + load.count;
        this.event(`You leave ${load.count} handfuls of ${this.item(load.item)?.name.toLowerCase() ?? load.item} in the household store.`);
      }
      if (t.stage === 0) return;
      if (t.stage === 1) yield* this.doWork(false, true);
      yield* this.doWork(false, true);
    } else if (g.patch && pickHandful(p, g.patch, this.state.clock, g.season)) {
      p.direction = this.directionTo(p.pos, g.patch.pos);
      p.facing = facingFromStep(g.patch.pos.x-p.pos.x,g.patch.pos.y-p.pos.y,p.direction);
      this.grantXp("foraging", 2);
      yield* this.advanceSteps(this.knows("quick-picker") ? 90 : 180);
      if (p.basket!.count === BASKET_SIZE || g.patch.depleted) {
        yield* this.doWork(false, true);
        this.event("Time to bring the basket home.");
      }
    }
  }
  private fieldOptions(field: NonNullable<ReturnType<Engine["handField"]>>) {
    const { parcel } = field, { rect } = parcel, p = this.state.player.pos;
    const setting = this.world.pack.setting!;
    const season = seasonAt(setting.season, this.state.clock) as Season;
    const stock = this.state.economy?.stock[field.household.id]?.grain ?? 0;
    const reachable = new Set([tileKey(p.x, p.y)]), queue: Point[] = [p];
    const inReach = new Set<string>();
    for (let i = 0; i < queue.length; i++) {
      const from = queue[i];
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const at = { x: from.x + dx, y: from.y + dy }, key = tileKey(at.x, at.y);
        inReach.add(key);
        if (dx && dy || reachable.has(key) || !onParcel(this.world, parcel, { ...at, space: "outside" }) ||
            this.playerBlocked(at.x, at.y) || !this.playerCanCross(from, at)) continue;
        reachable.add(key);
        queue.push(at);
      }
    }
    const targets: Record<FieldJob, Point[]> = { weed: [], prepare: [], plant: [], harvest: [], bank: [], water: [] };
    for (let y = rect.y; y < rect.y + rect.h; y++) for (let x = rect.x; x < rect.x + rect.w; x++) {
      if (!inReach.has(tileKey(x, y)) || this.world.topography?.(x, y)?.field?.parcel !== parcel.id) continue;
      for (const job of cellJobs(this.world, this.state, { x, y }, season, stock)) targets[job].push({ x, y });
    }
    const options = [];
    const fromPlayer = (q: Point) => Math.hypot(q.x - p.x, q.y - p.y);
    for (const job of ["harvest", "plant", "water", "weed", "prepare", "bank"] as const) {
      const limit = job === "plant" ? Math.min(6, Math.floor(stock)) : 6;
      const patches = targets[job].sort((a, b) => fromPlayer(a) - fromPlayer(b));
      if (!patches.length) continue;
      const first = patches[0], soil = this.world.topography!(first.x, first.y).field!;
      const rowDistance = (q: Point) => Math.abs(acrossFieldRow(soil, q.x - first.x, q.y - first.y));
      if (job !== "weed") patches.sort((a, b) => rowDistance(a) - rowDistance(b));
      options.push({ job, cells: patches.slice(0, limit), ...fieldWords(job, parcel.crop, soil.wet, setting) });
      if (options.length === 3) break;
    }
    return options;
  }
  private showFieldJobs() {
    const t = this.trade(), field = this.handField(t);
    if (!t || !field?.here || field.selected) return;
    this.householdStore(field.household);
    const choices = this.fieldOptions(field).map(o => ({
      index: fieldJobs.indexOf(o.job), label: o.title, note: o.note, minutes: o.cells.length * fieldMinutes[o.job],
    }));
    if (!choices.length) choices.push({ index: fieldJobs.length, label: "Finish the field round", note: "There is no more work ready on this parcel.", minutes: 0 });
    if (!this.cards.some(c => c.choose?.card === field.id))
      this.cards.push({ kind: "speech", title: field.label, text: `What will you work on in the ${crops[field.parcel.crop].label.toLowerCase()} field?`,
        choose: { card: field.id, choices } });
  }
  lastFieldStroke?: FieldJob;
  private applyFieldCell(job: FieldJob, q: Point, h: Household, clock = this.state.clock) {
    const field = this.world.topography!(q.x, q.y).field!, edit = this.editAt(q.x, q.y);
    edit.fieldSeason = seasonIndex(clock);
    edit.tended = { at: clock, job };
    if (job === "water") {
      edit.watered = Math.floor(clock / 86400);
      edit.furrow = field.axis;
    }
    if (job === "weed") edit.cut = true;
    if (job === "bank") { edit.banked = edit.fieldSeason; edit.furrow = field.axis; }
    if (job === "prepare") {
      edit.dug = true; edit.furrow = field.axis;
      if (field.wet) edit.puddled = true;
    }
    if (job === "plant") {
      this.householdStore(h).grain -= 1;
      edit.sowing = { crop: field.crop, owner: field.owner ?? h.members[0], season: edit.fieldSeason };
      delete edit.dug; delete edit.puddled; delete edit.furrow;
    }
    if (job === "harvest") edit.picked = clock;
    this.tilesChanged();
  }
  private *fieldStroke() {
    const t = this.trade(), field = this.handField(t);
    if (!t || !field) return;
    const pass = field.selected, q = field.target;
    if (!pass) { this.showFieldJobs(); return; }
    if (!q) {
      this.event("There are no more patches ready on this row.");
      if (field.scheduled && pass.count) yield* this.doWork(false, true, pass.job);
      if (this.state.workday?.field === pass) delete this.state.workday.field;
      return;
    }
    const p = this.state.player;
    if (p.pos.x !== q.x || p.pos.y !== q.y) {
      p.direction = this.directionTo(p.pos, q);
      p.facing = facingFromStep(q.x - p.pos.x, q.y - p.pos.y, p.direction);
    }
    this.applyFieldCell(pass.job, q, field.household);
    const econ = this.state.economy ??= { hour: Math.floor(this.state.clock / 3600), stock: {}, short: {} };
    if (econ.work?.day !== t.day) econ.work = { day: t.day, stage: t.stage };
    if (pass.job === "harvest") {
      const good = crops[field.parcel.crop].yields!;
      if (good === "grain" && field.scheduled && field.household.id === t.household.id) econ.work.harvest = (econ.work.harvest ?? 0) + 1;
      else addStock(econ, field.household, good, good === "grain" ? GRAIN_PER_CELL : 1);
    }
    if (field.household.id === t.household.id && (pass.job === "weed" || pass.job === "plant"))
      (econ.farm ??= {})[pass.job === "weed" ? "weeded" : "sown"] = seasonIndex(this.state.clock);
    pass.cells = field.available!.filter(cell => cell !== q);
    pass.count++;
    this.lastFieldStroke = pass.job;
    p.fatigue = Math.min(100, p.fatigue + 1);
    this.grantXp("farming", 2);
    yield* this.advanceSteps(fieldMinutes[pass.job] * 60);
    if (!pass.cells.length) {
      this.event(`${field.words!.title} — ${pass.count} ${field.words!.unit}.`);
      if (field.scheduled && this.trade()?.day === t.day) yield* this.doWork(false, true, pass.job);
      if (this.state.workday?.field === pass) delete this.state.workday.field;
    }
  }
  private dayTitle(t = this.trade()) {
    return t?.process.title && cardText(t.process.title, this.cardWords());
  }
  stepTask(step: Step) {
    return cardText(step.barter && !this.markets() ? step.barter : step.task, this.cardWords());
  }
  /** Whether people here bought and sold in a market at all. */
  private markets() {
    const setting = this.world.pack.setting;
    const can = setting ? capabilitiesFor(setting) : undefined;
    return !can || can.has("market_exchange") || can.has("coinage") || can.has("urban_settlement");
  }
  /** The words a card or step is filled with, for today's work. */
  private cardWords(name?: string) {
    const t = this.trade();
    const made = t?.process.makes[0];
    return {
      boss: t?.process.boss ?? bossTitle(this.world.pack.setting),
      name: name ?? "they",
      work: t?.kit.activity.toLowerCase(),
      good: made ? (t.household.products?.[made] ? goodName(made, t.household.products[made]) : goodName(made)) : "work",
      piece: t?.piece ?? "the work",
      crop: (t && this.stepPlace({ name: "field", task: "", at: "field" }, t)?.crop) ?? "crop",
      ...this.fishingWords(t),
      ...this.mineWords(t),
      ...(t?.process.steps.some((st) => st.scene === "hunt") ? this.huntingWords(t.household, this.state.player) : {}),
      ...herdWords(t?.kit.activity === "Tending animals" ? this.herdSpecies(this.state.player.origin?.roleLabel ?? t.kit.label) : undefined),
    };
  }
  /** The day's mine in the miners' words: what they dig and what they fill. */
  private mineWords(t: ReturnType<Engine["trade"]>): Record<string, string> {
    const at = t?.process.steps.some((st) => st.at === "face") ? this.stepPlace({ name: "face", task: "", at: "face" }, t) : undefined;
    const level = at && this.sewerOf(at.pos.space), top = at && this.sewerOf(at.pos.space.replace(/:\d+$/, ":1"));
    if (!level) return { pit: "pit", out: "come up", hew: "dig", stuff: "ore", tub: "load" };
    const year = this.world.pack.setting?.year ?? 1900, kind = level.kind;
    return {
      pit: top?.mouth === "cage" ? "pit bottom" : "adit level",
      out: top?.mouth === "cage" ? "ride up" : "walk out",
      hew: kind === "coal" ? "hew coal" : kind === "salt" ? "cut salt" : "break ore",
      stuff: kind === "coal" ? "coal" : kind === "salt" ? "salt" : "ore",
      tub: year < 1750 ? "sack" : "tub",
      mine: kind,
      // Spanish-run mines had their mayordomo; Cornish and colonial metal mines a captain.
      boss: kind === "coal" ? "deputy" : this.world.pack.setting && this.world.pack.setting.lon < -30 && this.world.pack.setting.lat < 15 && year < 1830 ? "mayordomo" : year < 1880 ? "mine captain" : "shift boss",
    };
  }
  private fishingWords(t: ReturnType<Engine["trade"]>) {
    return t ? this.fishingWordsFor(t.household, t.process.steps) : {};
  }
  private fishingWordsFor(household: Household | undefined, steps: Step[]): Record<string, string> {
    const practice = household && steps.some((st) => st.at === "grounds") ? this.fishing(household) : undefined;
    if (!practice) return {};
    const words = fishingWords[practice.method];
    const fate = catchFate(this.world.pack.setting!);
    return {
      ready: words.ready, fishing: practice.hull && waterfrontMember(this.world, household!) ? words.fish : words.shore, gear: words.gear,
      land: fate.owed ? `Land the catch and set aside ${fate.owed.to}'s share` : fate.sold ? `Land the catch and sell it to ${fate.buyer}` : "Land the catch and share it out",
      owed: fate.owed?.to ?? "", buyer: fate.buyer,
    };
  }
  private herds = new Map<string, string | undefined>();
  private herdSpecies(trade: string) {
    const setting = this.world.pack.setting;
    if (!setting) return;
    if (!this.herds.has(trade))
      this.herds.set(trade, this.state.fauna?.find((g) => g.owner === "player")?.speciesId ?? keptSpecies(setting, this.state.manifest.seed, trade));
    return this.herds.get(trade);
  }
  private previews = new Map<string, StepPlace | null>();
  /** Where a recipe's step is done today, or null when this map has no such
   * place and the work falls back to a prop. Read from the day's fixed places
   * once the day has begun; before that, worked out from the world as it is. */
  stepPlace(step: Step, t = this.trade()) {
    if (!step.at || !t) return null;
    const fixed = this.state.workday?.day === t.day ? this.state.workday.places[step.at] : undefined;
    let found = fixed === undefined ? undefined : fixed && { ...fixed, pos: { ...fixed.pos } };
    if (found === undefined) {
      const key = `${t.day}:${step.at}:${this.state.revision}`;
      found = this.previews.get(key);
      if (found === undefined) {
        if (this.previews.size > 64) this.previews.clear();
        this.previews.set(key, (found = this.findPlace(step.at, t)));
      }
    }
    const bench = this.object(`${t.household.residence}-work`)?.name.toLowerCase() ?? "hearth";
    return found && step.label ? { ...found, label: step.label.replace("{bench}", bench) } : found;
  }
  private findPlace(role: PlaceRole, t: NonNullable<ReturnType<Engine["trade"]>>) {
    return findPlace(role, {
      state: this.state,
      world: this.world,
      household: t.household,
      day: t.day,
      client: () => this.client(t),
      markets: this.markets(),
      below: (role) => minePlace(this.complex, t.household.home, role, t.day),
      jobStation: role => this.jobStation(role),
      outbuilding: (kind) => this.outbuildingSpot(t.household, kind),
      inside: () => {
        const space = t.household.residence;
        const room = space && this.world.place(space) ? this.interiorOf(space) : undefined;
        if (!space || !room) return;
        const bench = this.object(`${space}-work`);
        const at = bench && bench.pos.space === space ? bench.pos : room.fire[0] ?? room.workCell;
        return { x: at.x, y: at.y, space };
      },
    });
  }
  /** Where to stand to work in a household's byre or henhouse. */
  private outbuildingSpot(household: Household, kind: "byre" | "henhouse"): Position | undefined {
    const place = this.world.places.find((b) => b.claim === `yard-${kind}` && !!b.owner && household.members.includes(b.owner));
    const room = place && this.interiorOf(place.id);
    const at = room?.work[0] ?? room?.entry;
    return place && at ? { x: at.x, y: at.y, space: place.id } : undefined;
  }
  /** Market stallkeepers, butchers, caravan merchants and bazaar trades in a city with a covered market begin at their stall. */
  private startInMarket(): boolean {
    const placed = this.world.places.find((b) => b.venueRoom && fairById(b.venueRoom.venue)?.market);
    if (!placed?.venueRoom) return false;
    const fair = fairById(placed.venueRoom.venue);
    if (!fair) return false;
    const p = this.state.player, t = this.trade(), work = t?.kit.id ?? "";
    const role = `${p.role} ${this.world.pack.setting?.role ?? ""}`;
    const specialty = /\b(?:spice\s+merchant|silk\s+(?:merchant|broker)|caravan\s+(?:merchant|driver|trader)|flower\s+seller|fishmonger|market\s+(?:seller|inspector|butcher|greengrocer)|stallkeeper|costermonger|tea\s+(?:merchant|master)|coffee\s*(?:seller|house)|barista|carpet\s+dealer|draper|auctioneer|weighmaster|shambles|sarraf|money\s*changer)\b/i.test(role);
    const primary = specialty || ["market-seller", "costermonger", "caravaneer", "butcher", "money-changer"].includes(work);
    const secondary = ["merchant", "grocer", "shopkeeper", "hawker", "street-vendor", "trader"].includes(work);
    if (!primary && !secondary) return false;
    const share = specialty ? 1 : primary ? 0.7 : 0.35;
    if (share < 1 && random(this.state.manifest.seed, "market-work-start", p.role) >= share) return false;
    const host = { ...this.complex, advance() {} };
    const room = marketRoomForRole(fair, role, work);
    fairEnter(host, fair, true, room, doorApproach(placed));
    return !!this.state.complex;
  }
  /** Some trades begin the first morning inside their workplace. */
  startAtWork() {
    const p = this.state.player, t = this.trade();
    if (this.startAtDesk()) { p.activity = "Indoors"; return true; }
    if (this.startInMarket()) return true;
    if (t?.process.steps.some(st => st.at === "supplies") ||
      t?.process.steps[0]?.at === "workplace" && this.world.activitySites?.("player")?.employment?.kind === "worship") {
      const station = this.jobStation("workplace");
      if (station) { p.pos = station.pos; p.activity = "Indoors"; return true; }
    }
    // The dairy trades work in the byre; a smallholder sees to the hens first.
    const kind = !t ? undefined : t.process.steps.some((s) => s.at === "byre") ? "byre" : t.kit.activity === "Working the smallholding" ? "henhouse" : undefined;
    const at = t && kind && random(this.state.manifest.seed, "start-at-work") <= 0.5 && this.outbuildingSpot(t.household, kind);
    if (at) { p.pos = at; return true; }
    // Otherwise the day begins at home, not on the doorstep.
    const home = this.world.place(this.household(p.householdId)?.residence ?? "");
    if (!home || !this.interiorOf(home.id)) return false;
    p.pos = this.indoorSpot(p, home.id);
    p.activity = "Indoors";
    return true;
  }
  /** Fixes the day's places and people at its first command, so a replay that
   * never drew the panel finds the same patient, field and client. */
  private fixDay() {
    const t = this.trade();
    if (!t || this.state.workday?.day === t.day) return;
    const work = this.state.economy?.work;
    const lapsed = work?.card && work.day !== t.day && this.choiceCard(work.card);
    if (lapsed) {
      delete work!.card;
      this.lapse(lapsed, this.state.actors.find((a) => a.id === work!.who && !a.dead), work!.day * 86400);
    }
    const places: Record<string, StepPlace | null> = {};
    for (const role of new Set([...t.process.steps.flatMap((st) => (st.at ? [st.at] : [])), this.fallback(t)]))
      places[role] = this.findPlace(role, t);
    this.state.workday = { day: t.day, places };
  }
  /** Today's step, when it is done at a place rather than at a prop. */
  private placeStep(t = this.trade()) {
    const step = t?.process.steps[t.stage];
    const at = step && this.stepWhere(step, t!);
    return at ? { step: step!, at } : undefined;
  }
  private teamJob(step: Step, t: NonNullable<ReturnType<Engine["trade"]>>) {
    const plough = t.process.skill === "farming" && ["break", "sow", "plant"].includes(step.name);
    const cart = t.kit.id === "carter" && ["load", "road", "unload"].includes(step.name);
    if (!plough && !cart) return;
    const world = this.world as Partial<import("../world/v3/generate").SettlementWorld>;
    const home = t.household.home;
    const plan = world.planAt?.(home.x, home.y);
    for (const v of plan?.vehicles ?? []) {
      if (plough ? !v.rowLength : !v.farmOwner) continue;
      const a = this.state.actors.find(actor => actor.id === v.crew[0]);
      if (!a || a.dead) continue;
      let point: Point, label: string;
      if (plough) {
        if ((step.name === "plant") !== (v.seedCrop === "rice")) continue;
        if (!a.plough || a.plough.sown !== undefined || a.plough.resting) continue;
        if (step.name === "break" && !a.mount || step.name !== "break" && !a.mount && a.plough.step !== v.path.length - 1) continue;
        if (step.name === "sow" && a.mount) continue;
        const setting = world.pack?.setting;
        if (step.name !== "break" && (!setting || !v.seedCrop ||
          cropStage(v.seedCrop, seasonAt(setting.season, this.state.clock) as Season, setting.lat) !== "sown")) continue;
        point = v.path[a.plough.step];
        label = v.seedCrop === "rice" ? "the buffalo’s rice bed" : "the ox-ploughed strip";
      } else {
        const work = this.state.economy?.work;
        if (t.stage && work?.cart !== v.id) continue;
        if (!t.stage && !a.freight?.grain) {
          const source = this.state.households?.find(h => h.members.includes(v.farmOwner!));
          if (!source || (this.state.economy?.stock[source.id]?.grain ?? Infinity) < source.members.length * 7 + 1) continue;
        }
        const riding = this.state.player.drivingCart?.vehicle === v.id;
        const market = step.name === "unload" || (step.name === "road" && t.stage > 0 && work?.delivered);
        point = market ? v.path[0] : (step.name === "road" && riding) ? this.state.player.pos : v.path[v.path.length - 1];
        label = market ? "the grain cart at market" : riding && step.name === "road" ? "the loaded cart" : "the farm loading lane";
      }
      return { v, a, pos: { ...point, space: "outside" }, label };
    }
  }
  /** Where a step is done: its place, or for work at a tool the trade has no
   * tool for here, the house or yard. Null means at the trade's own prop. */
  private stepWhere(step: Step, t: NonNullable<ReturnType<Engine["trade"]>>) {
    if (step.name==="lift-load" || step.name==="stack-load") {
      const dock=this.world.anchorage?.();
      if (dock) return {pos:{...(step.name==="lift-load" ? dock.landing : dock.porterPath.at(-2) ?? dock.store),space:"outside"},
        label:step.name==="lift-load" ? "the lighter landing" : dock.cargo==="grain" ? "the grain warehouse hoist" : "the cloth landing counter"};
    }
    const job = this.teamJob(step, t);
    if (job) return { pos: job.pos, label: job.label };
    return this.stepPlace(step, t) ??
      (!step.at && !this.hasProp(t) ? this.stepPlace({ ...step, at: this.fallback(t), label: PROPLESS[t.process.family] }, t) : null);
  }
  /** Where work with no tool of its own goes: the yard for the land, the stock
   * and the loads, the house for the rest. */
  private fallback(t: NonNullable<ReturnType<Engine["trade"]>>): PlaceRole {
    return t.process.family === "transform" || t.process.family === "serve" ? "home" : "yard";
  }
  /** Whether the trade has its own tool or bench here: a prop of its kind that
   * is nobody's or the player's, or the bench in the player's own house. */
  private hasProp(t: NonNullable<ReturnType<Engine["trade"]>>) {
    return this.state.objects.some((o) =>
      (o.owner === "player" && o.pos.space !== "outside" && o.id === `${o.pos.space}-work`) ||
      ((!o.owner || o.owner === "player") && t.process.stations.includes(propDefs[o.prop ?? ""]?.family ?? "")));
  }
  /** The step the player can do where they stand, at a recipe's place. */
  workHere() {
    if (tunnelRun(this.state)?.peril || tunnelRun(this.state)?.trapped) return;
    const t = this.trade(), ps = this.placeStep(t);
    if (this.hosting(t)) return this.hostHere();
    const p = this.state.player.pos;
    if (ps && (ps.step.name==="lift-load" || ps.step.name==="stack-load")) {
      const dock=this.world.anchorage?.();
      const at=dock && (ps.step.name==="lift-load" ? dock.landing : dock.store);
      if (!at || p.space!=="outside" || Math.hypot(p.x-at.x,p.y-at.y)>2.5 || this.waitingCard()) return;
      const wait=ps.step.name==="lift-load" && !this.state.objects.some(o=>o.lighterage?.site===dock!.site && o.inventory[dock!.cargo]);
      return {label:wait ? "Wait for the lighter" : ps.step.task, command:{type:"interact" as const,
        target:Engine.tileTarget(ps.at.pos.x,ps.at.pos.y),action:"work" as const}};
    }
    const gather = this.gathering(t);
    if (gather) {
      if (!gather.here || this.waitingCard()) return;
      return { label: gather.choosing ? gather.title : gather.verb, command: { type: "interact" as const,
        target: gather.choosing ? "player" : (gather.home ? gather.store! : gather.patch!).id, action: "gather-work" as const } };
    }
    const field = this.handField(t);
    if (field) {
      if (this.waitingCard() || !field.here) return;
      const q = field.target ?? p;
      if (field.selected && Math.hypot(q.x-p.x,q.y-p.y)>1.5) return;
      const label = field.selected && !field.target ? "Finish row" : field.words?.verb ?? "Choose fieldwork";
      return { label, command: { type: "interact" as const, target: Engine.tileTarget(q.x, q.y), action: "fieldwork" as const } };
    }
    // A hunt ends on a kill, or once it has gone on long enough, wherever the hunter is.
    if (ps?.step.scene === "hunt")
      return this.huntOver() && !this.waitingCard() && p.space === "outside"
        ? { label: "Give up and head home", command: { type: "interact" as const, target: Engine.tileTarget(p.x, p.y), action: "work" as const } }
        : undefined;
    if (!ps || this.waitingCard() || p.space !== ps.at.pos.space || distance(p, ps.at.pos) > 2.5) return;
    const team = t && this.teamJob(ps.step, t);
    return {
      label: team?.v.seedCrop === "rice" ? (team.a.mount ? "Guide the buffalo along the bed" : "Transplant the rice seedlings") : team?.v.rowLength && ps.step.name === "break" ? "Guide the oxen along the row" : this.stepTask(ps.step),
      command: { type: "interact" as const, target: Engine.tileTarget(ps.at.pos.x, ps.at.pos.y), action: "work" as const },
    };
  }
  /** The household's fishing, when the player stands at the day's fishing
   * grounds with the fishing still to do. */
  fishingHere() {
    const t = this.trade(), ps = this.placeStep(t), p = this.state.player;
    if (!t || !ps || ps.step.at !== "grounds" || this.waitingCard() || p.pos.space !== "outside" || distance(p.pos, ps.at.pos) > 2.5) return;
    const practice = this.fishing(t.household);
    return practice && { practice, afloat: p.afloat === "boat" };
  }
  /** A grown man of another household, the same one every day for a seed and
   * a purpose: whoever the player answers to at work, or an official. Picked
   * from the generated people, so a replay finds the same man. */
  private grownMan(salt: string) {
    const mine = this.state.households?.find((h) => h.members.includes("player"));
    const men = this.world.initialActors
      .filter((a) => a.kind === "human" && a.householdId && !mine?.members.includes(a.id) &&
        (a.age ?? 0) >= 30 && (a.age ?? 0) < 62 && sexOf(a) === "male")
      .sort((a, b) => a.id.localeCompare(b.id));
    const id = men.length ? men[Math.floor(random(this.state.manifest.seed, salt) * men.length)].id : undefined;
    return this.state.actors.find((a) => a.id === id && !a.dead);
  }
  /** Who a card is said by or of: each official his own man, a neighbour
   * one of the four nearest households, varying by card and day. */
  /** The follow-up card `id` while it is being asked. */
  private laterAsked(id: string) {
    return this.state.later?.find((l) => l.asked !== undefined && l.card === id);
  }
  /** Who a day's or a follow-up card is with: whoever was cast when it was drawn. */
  private speaker(card: ChoiceCard) {
    const s = this.state, id = this.laterAsked(card.id)?.who ?? (this.waitingCard() === card.id ? s.economy?.work?.who : undefined);
    return id ? s.actors.find((a) => a.id === id && !a.dead) : this.cardPerson(card);
  }
  private houseOf(a?: Actor) {
    return a && this.state.households?.find((h) => h.members.includes(a.id));
  }
  /** A card with someone in it waits until they have walked over; if they
   * cannot come, it is told without them. */
  private bringCard(card: ChoiceCard, who?: Actor) {
    const p = this.state.player;
    if (!who || card.who === "patient" || this.approaching || (this.below && who.pos.space !== p.pos.space) ||
      (who.pos.space === p.pos.space && distance(who.pos, p.pos) <= 2.5)) return this.offerCard(card);
    const open = () => !this.question(card.id).gone;
    this.approaching = {
      id: who.id, line: "", until: this.state.clock + 1800, valid: open, card: card.id,
      onArrive: () => this.offerCard(card),
      late: () => { if (open()) this.offerCard(card); },
    };
  }
  /** A follow-up that has come due is brought by its person, one at a time,
   * in waking hours. */
  private laterStep(clock: number) {
    const s = this.state, hour = (clock / 3600) % 24, asked = s.later?.find((l) => l.asked !== undefined);
    // One put away unanswered is brought again; left a day, it lapses.
    if (asked) {
      const card = this.choiceCard(asked.card), who = s.actors.find((a) => a.id === asked.who && !a.dead);
      if (!card || clock - asked.asked! > 86400) {
        s.later = s.later!.filter((l) => l !== asked);
        if (card) this.lapse(card, who, asked.asked!);
        if (card?.owes && who && this.houseOf(who)?.credit?.from === this.houseOf(s.player)?.id)
          s.later.push({ card: card.id, at: clock + 7 * 86400, who: who.id });
      } else if (clock - asked.at > 3600 && this.mayCall(clock) && ![...this.cards, ...this.held].some((c) => c.choose?.card === card.id)) {
        asked.at = clock;
        this.bringCard(card, who);
      }
      return;
    }
    const due = s.later?.find((l) => l.at <= clock);
    if (!due || hour < 7 || hour >= 20 || !this.mayCall(clock) || this.below ||
      s.player.dead || s.encounter || s.care || this.waitingCard()) return;
    const card = this.choiceCard(due.card), who = s.actors.find((a) => a.id === due.who && !a.dead);
    if (!card || !who || (card.owes && this.houseOf(who)?.credit?.from !== this.houseOf(s.player)?.id)) {
      s.later = s.later!.filter((l) => l !== due);
      return;
    }
    due.asked = due.at = clock;
    this.bringCard(card, who);
  }
  /** A card left unanswered too long: said, and done. */
  private lapse(card: ChoiceCard, a: Actor | undefined, day: number) {
    const s = this.state;
    if (a && card.lapse?.regard) this.regard(a, card.lapse.regard);
    const line = cardText(card.lapse?.line ?? (a ? "{Name} stopped waiting for your answer." : "The day ended before you decided."), this.cardWords(a?.name.split(" ")[0]));
    this.event(line);
    (s.record ??= []).push({ day: Math.floor(day / 86400), clock: s.clock, card: card.id, choice: -1, line });
  }
  private cardPerson(card: ChoiceCard, t = this.trade()) {
    const s = this.state, who = card.who;
    if (who === "boss") return this.grownMan("boss");
    if (who === "official") return this.grownMan(`official:${card.as ?? card.id}`);
    if (!t) return;
    const adult = (h?: Household) => s.actors.find((a) => !a.dead && (a.age ?? 0) >= 16 && !!h?.members.includes(a.id));
    if (who === "patient") {
      const id = t.process.steps.map((st) => this.stepPlace(st, t)).find((p) => p?.patient)?.patient;
      return s.actors.find((a) => a.id === id && !a.dead);
    }
    if (who === "client") return adult(this.client(t));
    if (who === "neighbour") {
      const lends = card.choices.some((c) => c.then.some((e) => e.type === "credit"));
      const near = (s.households ?? []).filter((o) => o !== t.household && o.residence &&
        (!card.hungry || (o.fortune ?? 0.5) < 0.35 || (s.economy?.short[o.id] ?? []).some((g) => g === "bread" || g === "grain")) &&
        (!lends || ((o.owes ?? t.household.id) === t.household.id && (o.credit?.from ?? t.household.id) === t.household.id)))
        .sort((a, b) => distance(a.home, t.household.home) - distance(b.home, t.household.home))
        .filter((h) => adult(h)).slice(0, 4);
      return adult(near[Math.floor(random(s.manifest.seed, "neighbour", card.id, t.day) * near.length)]);
    }
  }
  /** Why a choice cannot be taken: something this world never had, or
   * something the player has not got. */
  private forfeitItem() {
    const p = this.state.player;
    return [...Object.keys(p.inventory).filter((id) => (p.inventory[id] ?? 0) > 0), ...(p.heldItem ? [p.heldItem] : [])]
      .filter((id) => id !== "water")
      .sort((a, b) => (this.item(b)?.value ?? 0) - (this.item(a)?.value ?? 0) || a.localeCompare(b))[0];
  }
  private choiceProblem(c: CardChoice) {
    const care = c.then.find((e) => e.type === "care");
    if (care?.type === "care") return this.careOptions(this.state.care?.who ?? "player").find((o) => o.treatment === care.treatment)?.unavailable;
    if (c.then.some((e) => e.type === "forfeit") && !this.forfeitItem()) return "You have no item to hand over.";
    for (const e of c.then)
      if (e.type === "item") {
        const def = this.item(e.item);
        if (!def) return "Nobody here has such a thing.";
        if (e.n < 0 && (this.state.player.inventory[e.item] ?? 0) < -e.n) return `You have no ${def.name.toLowerCase()}.`;
      }
  }
  private absent(c: CardChoice) {
    return c.then.some((e) => e.type === "item" && !this.item(e.item));
  }
  /** A card that can be shown here: its person exists, the society could do
   * what it asks, and at least two of its choices make sense in this world. */
  private usableCard(card: ChoiceCard, t = this.trade()) {
    const setting = this.world.pack.setting;
    return (!card.hazards || card.hazards === this.state.manifest.hazards) &&
      (!card.work || card.work.includes(t?.kit.activity ?? "")) &&
      (!card.who || !!this.cardPerson(card, t)) &&
      (!card.needs || (!!setting && card.needs.every((n) => capabilitiesFor(setting).has(n)))) &&
      (!card.fishing || this.fishingFits(card.fishing, t)) &&
      (!card.hunting || this.huntingFits(card.hunting, t)) &&
      (!card.mine || card.mine.some((k) => k === this.mineWords(t).mine)) &&
      card.choices.filter((c) => !this.absent(c)).length >= 2;
  }
  /** The card waiting on the current day's work; one left from a day gone by
   * lapses. */
  private waitingCard() {
    const t = this.trade(), work = this.state.economy?.work;
    return t && work?.day === t.day ? work.card : undefined;
  }
  /** Every question put to the player, by its card id: `gone` once it no
   * longer stands, `away` while it stands but cannot be answered from here and
   * now, what is wrong with answer `n`, and how to give it. */
  private question(id: string): { gone?: string; away?: string; problem: (n: number) => string | undefined; answer: (n: number) => void } {
    const s = this.state, none = "There is nothing to answer.", kind = id.split(":")[0];
    if (kind === "patch") {
      const t = this.trade(), options = s.workday?.patchChoices, ended = "This gathering round has ended.";
      return {
        gone: !t || !this.gathering(t)?.choosing || options?.card !== id || s.workday?.day !== t.day ? ended : undefined,
        away: this.waitingCard() ? ended : undefined,
        problem: (n) => {
          if (!options!.ids.length && n === 0) return;
          const o = this.object(options!.ids[n]);
          return o && foodPatch(o, this.gathering(t)!.season) && !o.depleted && (!o.owner || t!.household.members.includes(o.owner)) ? undefined : "That patch is no longer ready.";
        },
        answer: (n) => this.answerPatch(n),
      };
    }
    if (kind === "field") {
      const t = this.trade(), field = this.handField(t), back = "Return to the field to choose your work.";
      return {
        gone: !t || !field || field.selected || id !== field.id ? back : undefined,
        away: !field?.here || this.waitingCard() ? back : undefined,
        problem: (n) => {
          const options = this.fieldOptions(field!);
          return (options.length ? options.some((o) => fieldJobs.indexOf(o.job) === n) : n === fieldJobs.length) ? undefined : "That work is no longer available.";
        },
        answer: (n) => this.answerField(id, n),
      };
    }
    if (kind === "wall") {
      const w = this.wallChallenge;
      return {
        gone: !w || id !== `wall:${w.id}` || w.warnedAt === undefined || w.answered || w.chase || !this.onWall() ? none : undefined,
        problem: (n) => this.wallAnswerProblem(n),
        answer: (n) => this.wallAnswer(n),
      };
    }
    if (kind === "toll") {
      const t = this.toll;
      return { gone: !t || id !== `toll:${t.id}` || t.answered ? none : undefined, problem: (n) => this.tollAnswerProblem(n), answer: (n) => this.tollAnswer(n) };
    }
    if (kind === "plot") {
      const plot = s.plot, ask = plot?.asking;
      return {
        gone: !plot || !ask || plot.ended || id !== this.plotQuestionId(plot) || (plotTemplate(plot)?.journal && !ask.scene) ? none : undefined,
        away: ask?.scene && (s.clock >= plot!.deadline || !this.atPlotScene(plot!, ask.scene) || (ask.by && !this.withinPlotReach(ask.by))) ? "You need to be there to answer." : undefined,
        problem: (n) => (ask!.choices[n] ? undefined : none),
        answer: (n) => this.plotChoose(id, n),
      };
    }
    if (kind === "help")
      return { gone: s.asks?.some((x) => `help:${x.id}` === id && x.offered !== undefined) ? undefined : none, problem: (n) => (HELP[n] ? undefined : none), answer: (n) => this.helpChoose(id, n) };
    const choices = this.choiceCard(id)?.choices;
    return {
      gone: this.waitingCard() === id || s.care?.card === id || s.encounter?.card === id || this.laterAsked(id) ? undefined : none,
      problem: (n) => (choices?.[n] ? this.choiceProblem(choices[n]) : none),
      answer: (n) => this.answerCard(id, n),
    };
  }
  /** Whether a question has lapsed or been answered, so its card need not be shown. */
  questionGone(id: string) {
    return !!this.question(id).gone;
  }
  /** Puts the card waiting on today's work back on screen. */
  reofferCard() {
    const plot = this.state.plot;
    if (plot?.asking && plot.asking.due === undefined && this.askPlot(plot)) return;
    const id = this.state.encounter?.card ?? this.state.care?.card ?? this.state.later?.find((l) => l.asked !== undefined)?.card ?? this.waitingCard();
    const card = id && this.choiceCard(id);
    if (card && ![...this.cards, ...this.held].some((c) => c.choose?.card === id)) this.offerCard(card, this.state.care?.card === id ? this.state.care : undefined);
  }
  /** Puts a card on screen. A card about an illness waits apart from the
   * day's work, so it can come whenever someone falls ill. */
  private offerCard(card: ChoiceCard, care?: { who: string; ailment: string }) {
    const s = this.state, boss = this.mineWords(this.trade()).boss ?? this.trade()?.process.boss ?? bossTitle(this.world.pack.setting);
    const encounter = s.encounter?.card === card.id;
    const ford = encounter && (card.id === FORD_CARD.id || card.id === ICE_CARD.id);
    const person = care ? s.actors.find((a) => a.id === care.who) : ford ? undefined : encounter ? s.actors.find((a) => a.id.startsWith("robber-")) : this.speaker(card);
    const words = care ? this.careWords(person, care.ailment) : this.cardWords(person?.name.split(" ")[0]);
    const kin = care && kinOf(s).find((k) => k.actor.id === care.who);
    if (care) s.care = { card: card.id, who: care.who, ailment: care.ailment, at: s.care?.card === card.id && s.care.who === care.who ? s.care.at : s.clock };
    else if (!encounter && !this.laterAsked(card.id)) s.economy!.work!.card = card.id;
    const drawnStep = this.trade()?.process.steps[s.economy?.work?.drawn ?? -1];
    const shown: PlotCard = {
      kind: "speech",
      title: card.id === ICE_CARD.id ? "Through the ice" : ford ? "At the river" : encounter ? "On the road" : care ? (kin ? `your ${kinWord(kin.kind, kin.actor)}` : "Unwell") : !person ? (drawnStep ? this.stepTask(drawnStep) : this.dayTitle() ?? s.player.role) : card.who === "boss" ? boss : (card.as ?? (card.who === "patient" ? "unwell" : person.role.toLowerCase())),
      text: cardText(card.text, words),
      speaker: person?.id,
      choose: {
        card: card.id,
        choices: card.choices.flatMap((c, index) => {
          if (this.absent(c)) return [];
          const careEffect = c.then.find((e) => e.type === "care");
          const careOption = careEffect?.type === "care" ? this.careOptions(care?.who).find((o) => o.treatment === careEffect.treatment) : undefined;
          // For the sick, the odds shown are of the care turning a dying illness.
          const tend = c.then.find((e) => e.type === "tend");
          const odds = c.check ? this.choiceOdds(c, person) : !s.manifest.disease && tend?.type === "tend" ? tend.odds : undefined;
          const note = c.note && cardText(c.note, words);
          const minutes = careOption?.minutes ?? c.then.reduce((n, e) => n + (e.type === "minutes" || e.type === "sleep" ? e.n : 0), 0);
          const coin = careOption ? -careOption.coin : c.then.reduce((n, e) => n + (e.type === "item" && e.item === "coin" ? e.n : 0), 0);
          return [{ index, label: cardText(c.label, words), note, odds, minutes: minutes || undefined, coin: coin || undefined, unavailable: this.choiceProblem(c) }];
        }),
      },
    };
    if (care && care.who !== s.player.id) this.bring(shown, true);
    else this.cards.unshift(shown);
  }
  private answerPatch(n: number) {
    const patch = this.state.workday?.patchChoices?.ids[n];
    delete this.state.workday!.patchChoices;
    if (patch) {
      this.fixDay();
      this.state.workday!.patch = patch;
      if (this.trade()?.stage === 0) for (const _ of this.doWork(false, true)) {}
    }
    this.lastChoice = undefined;
  }
  private answerField(id: string, n: number) {
    const field = this.handField()!;
    this.fixDay();
    const option = this.fieldOptions(field).find(o => fieldJobs.indexOf(o.job) === n);
    if (option) this.state.workday!.field = { id, job: option.job, cells: option.cells, count: 0 };
    else if (n === fieldJobs.length && field.scheduled) for (const _ of this.doWork(false, true, "finished")) {}
    this.lastChoice = undefined;
  }
  private answerCard(id: string, n: number) {
    const s = this.state, p = s.player;
    const care = s.care?.card === id ? s.care : undefined;
    const encounter = s.encounter?.card === id ? s.encounter : undefined;
    const ford = id === FORD_CARD.id ? encounter : undefined;
    const later = this.laterAsked(id);
    const work = care || encounter || later ? undefined : s.economy!.work!;
    const card = this.choiceCard(id)!, c = card.choices[n];
    const person = care ? s.actors.find((a) => a.id === care.who) : this.speaker(card);
    const mine = this.houseOf(p), theirs = care ? undefined : this.houseOf(person);
    const owed = mine && theirs?.credit?.from === mine.id ? theirs.credit : undefined;
    const good = this.trade()?.process.makes[0];
    if (care) delete s.care;
    else if (encounter) {
      delete s.encounter;
      if (!ford && id !== ICE_CARD.id) {
        p.encounterAfter = s.clock + 86400;
        this.robbersLeave();
      }
    } else if (later) s.later = s.later!.filter((l) => l !== later);
    else delete work!.card;
    const won = !c.check || this.rng(`card:${id}`) < this.choiceOdds(c, person)!;
    const effects = won ? c.then : (c.otherwise ?? []);
    const careEffect = effects.find((e) => e.type === "care");
    const careOption = careEffect?.type === "care" ? this.careOptions(care?.who).find((o) => o.treatment === careEffect.treatment) : undefined;
    let go: string | undefined;
    const sum = (type: string) => effects.reduce((n, e) => n + (e.type === type ? ("delta" in e ? e.delta : "n" in e ? e.n : 0) : 0), 0);
    const changes = [
      { kind: "time", delta: careOption?.minutes ?? sum("minutes") + sum("sleep") },
      { kind: "coin", delta: careOption ? -careOption.coin : effects.reduce((n, e) => n + (e.type === "item" && e.item === "coin" ? e.n : e.type === "collect" && owed?.repayment === "money" ? owed.amount : 0), 0) },
      { kind: "pay", delta: sum("pay") - sum("give") },
      { kind: "day", delta: sum("day") },
      { kind: "regard", delta: person ? sum("regard") + (careOption && care && !s.ailments?.find((a) => a.who === care.who)?.cared && kinOf(s).some((k) => k.actor.id === care.who) ? 1 : 0) : 0, who: person?.name.split(" ")[0] },
      { kind: "hurt", delta: sum("hurt") },
    ].filter((ch) => ch.delta);
    for (const e of effects)
      if (e.type === "day") {
        if (work) {
          work.quality = Math.max(-2, Math.min(2, (work.quality ?? 0) + e.delta));
          // The day turning out as good or as bad as it can shows on the player.
          if (Math.abs(work.quality) === 2 && Math.sign(e.delta) === Math.sign(work.quality)) this.cue("player", work.quality > 0 ? "joy" : "sag");
        }
      }
      else if (e.type === "pay") { if (work) work.pay = (work.pay ?? 0) + e.delta; }
      else if (e.type === "risk") {
        if (s.manifest.disease) exposure(s, p, e.ailment, `activity:${id}:${s.clock}`, "activity", -Math.log1p(-Math.min(0.999, e.odds)), s.clock);
        else if (this.rng(`risk:${id}`) < e.odds) this.fallIll(e.ailment);
      }
      else if (e.type === "minutes") this.advance(e.n * 60);
      else if (e.type === "sleep") { if (s.manifest.survival) this.sleep(e.n * 60); else this.advance(e.n * 60); }
      else if (e.type === "fatigue") p.fatigue = Math.max(0, Math.min(100, p.fatigue + e.n));
      else if (e.type === "item") p.inventory[e.item] = Math.max(0, (p.inventory[e.item] ?? 0) + e.n);
      else if (e.type === "forfeit") {
        const item = this.forfeitItem();
        if (item) {
          if (p.heldItem === item) delete p.heldItem;
          else p.inventory[item]!--;
          this.event(`They took your ${this.item(item)?.name.toLowerCase() ?? item}.`);
          this.cue("player", "shock");
        }
      }
      else if (e.type === "hurt") this.hurt(e.n, e.cause, e.injury);
      else if (e.type === "fight") this.setUpon();
      else if (e.type === "pressed") {
        // Held on the tender until a captain found them useless or a friend paid: two days, and a beating.
        this.event("They march you down to the tender. It is two days before you talk or buy your way off it.");
        this.advance(2 * 86400);
        this.hurt(10, "the press gang", "bruises");
      }
      else if (e.type === "peril") minePeril(this.complex, e.kind);
      else if (e.type === "care") this.giveCare(care?.who ?? "player", e.treatment);
      else if (e.type === "go") {
        // Still waiting on an answer, to be asked again on arrival.
        if (care) s.care = care;
        go = e.who;
      }
      else if (e.type === "give") {
        if (work) work.pay = (work.pay ?? 0) - e.n;
        if (theirs && good && s.economy) addStock(s.economy, theirs, good, e.n);
      }
      // A house owes one lender at a time; one already in another's debt gets the goods all the same.
      else if (e.type === "credit") {
        if (mine && theirs && good && person && (owed || (!theirs.credit && !theirs.owes))) {
          const product = theirs.buys?.find((b) => b.from === mine.id && b.good === good)?.product;
          theirs.owes = mine.id;
          theirs.credit = { good, from: mine.id, seller: p.id, ...(product && { product }), debtor: person.id, amount: (owed?.amount ?? 0) + e.n, reason: "hardship", repayment: this.coined() ? "money" : "produce" };
        }
      }
      else if (e.type === "collect") {
        if (owed) {
          delete theirs!.credit;
          delete theirs!.owes;
          this.cue("player", "joy");
          if (owed.repayment === "money") p.inventory.coin = (p.inventory.coin ?? 0) + owed.amount;
          else if (s.economy) addStock(s.economy, mine!, owed.good, owed.amount);
        }
      }
      else if (e.type === "forgive") {
        if (owed) {
          delete theirs!.credit;
          delete theirs!.owes;
        }
      }
      else if (e.type === "later") { if (person) (s.later ??= []).push({ card: e.card, at: s.clock + e.days * 86400, who: person.id }); }
      else if (e.type === "tend") {
        const who = care ? care.who : person?.id;
        const ail = who && s.ailments?.find((a) => a.who === who && !a.tended);
        if (ail) {
          ail.tended = true;
          if (ail.course === "die" && this.rng(`tend:${ail.who}`) < e.odds) ail.course = "mend";
        }
      } else if (person) this.regard(person, e.delta);
    const words = care ? this.careWords(person, care.ailment) : this.cardWords(person?.name.split(" ")[0]);
    const line = cardText(won ? c.line : (c.otherwiseLine ?? c.line), words);
    const tone = 2 * sum("regard");
    if (c.word && person && tone)
      for (const a of [person, ...this.witnesses().filter((w) => w !== person)])
        hear(a, { act: cardText(c.word, words), victim: person.id, tone, at: s.clock, hops: 0 });
    if (work) work.lines = [...(work.lines ?? []), line];
    const record = (s.record ??= []);
    record.push({ day: work?.day ?? Math.floor(s.clock / 86400), clock: s.clock, card: id, choice: n, line });
    if (record.length > 5000) record.shift();
    if (!careOption) this.event(line);
    this.lastChoice = { card: id, line, won: c.check ? won : undefined, changes, go };
    if (id === ICE_CARD.id && encounter && !p.dead) {
      if (won) {
        p.pos = { ...encounter.at };
        delete p.afloat;
        delete p.swum;
        p.activity = "Exploring";
      } else {
        s.encounter = { ...encounter, clock: s.clock };
        this.offerCard(this.choiceCard(id)!);
      }
    }
    if (ford && n === 0 && !p.dead) {
      const step = { type: "move" as const, dx: ford.at.x - p.pos.x, dy: ford.at.y - p.pos.y };
      if (!this.validate(step)) this.execute(step, true);
    }
    const t = this.trade();
    if (work && t && t.stage >= t.process.stages.length) this.finishWork(t);
  }
  private choiceOdds(c: CardChoice, person?: Actor) {
    const k = c.check;
    if (!k) return;
    // Whether a debt is paid goes by how the debtor's house is doing, not by the player.
    if ("debtor" in k) return Math.min(0.95, Math.max(0.05, k.odds + (this.houseOf(person)?.fortune ?? 0.5) - 0.5));
    return oddsOf(k, this.stats(), k.skill ? this.skillLevel(k.skill) : 0);
  }
  /** The player's stats as they are today: an illness at its worst takes
   * half their strength, and an injury some more. */
  stats() {
    const s = this.state, p = s.player, base = statsOf(s.manifest.seed, p);
    const k = bodilyLimits(s);
    return { ...base, strength: base.strength * k.physical, agility: base.agility * k.physical, endurance: base.endurance * k.physical, wit: base.wit * k.mental };
  }
  private careWords(person: Actor | undefined, ailment: string) {
    const setting = this.world.pack.setting;
    return {
      ...this.cardWords(person?.name.split(" ")[0]),
      ailment: this.state.manifest.disease ? symptomsOf({ id: ailment }).join(", ") : nameFor(ailmentDef(ailment), setting),
      healer: (setting?.year ?? 0) < 1880 ? "healer" : "doctor",
    };
  }
  /** Someone falls ill: the player, of something a card risked, or anyone
   * the hour's onsets chose. The player and their own are asked what to do. */
  private fallIll(ailment: string, who: Actor = this.state.player) {
    const s = this.state, setting = this.world.pack.setting;
    if ((s.ailments ?? []).some((a) => a.who === who.id)) return;
    const ail = s.manifest.disease ? infect(s, ailment, who, setting, s.clock, "scripted event", "outside") : startAilment(s.manifest.seed, ailmentDef(ailment), who, healthPerson(who, setting), s.clock, false, true);
    (s.ailments ??= []).push(ail);
    if (ail.since <= s.clock) this.offerCare(ail);
  }
  private offerCare(ail: Ailment) {
    const s = this.state, setting = this.world.pack.setting;
    const own = ail.who === s.player.id;
    // One at a time; one left unanswered a day lapses.
    if ((s.care && s.clock - s.care.at < 86400) || s.player.dead || (!own && !kinOf(s).some((k) => k.actor.id === ail.who))) return;
    ail.asked = true;
    if (s.manifest.disease) {
      s.care = { card: "care-symptoms", who: ail.who, ailment: ail.id, at: s.clock };
      this.offerCard(this.choiceCard("care-symptoms")!, s.care);
      return;
    }
    const card = pickCard(own ? "care-self" : "care-kin", setting,
      weatherAt(skySeed(s.manifest), setting?.climate ?? "temperate", setting?.season ?? "spring", s.clock), s.manifest.seed,
      Math.floor(s.clock / 86400), (c) => c.choices.filter((x) => !this.absent(x)).length >= 2, new Set());
    if (card) this.offerCard(card, { who: ail.who, ailment: ail.id });
  }

  private choiceCard(id: string): ChoiceCard | undefined {
    if (id === FORD_CARD.id) {
      const [cross, retreat] = FORD_CARD.choices, check = cross.check!;
      const p = this.state.player;
      const load = p.held ? 0.15 : p.heldItem ? 0.05 : 0;
      const swimming = this.knows("swimmer") ? 0.12 : this.canSwim() ? 0.05 : 0;
      return {
        ...FORD_CARD,
        text: FORD_CARD.text + (load ? " What you're holding will make it harder to keep your balance." : ""),
        choices: [{ ...cross, check: { ...check, odds: check.odds + swimming - load } }, retreat],
      };
    }
    if (id === ICE_CARD.id) {
      const p = this.state.player, [roll, smash, shout] = ICE_CARD.choices;
      const near = this.state.actors.some((a) => a.kind === "human" && !a.dead && a.pos.space === "outside" && distance(a.pos, p.pos) <= 14);
      return {
        ...ICE_CARD,
        choices: [roll, smash, { ...shout, note: near ? "someone is close enough to hear" : "nobody is in sight", check: { stat: "extraversion", odds: near ? 0.8 : 0.04 } }],
      };
    }
    if (id.startsWith("accost:")) return this.accostCard(id);
    if (id !== "care-symptoms") return CARDS.find((c) => c.id === id);
    const s = this.state, care = s.care, p = s.player;
    if (!care) return;
    const a = care.who === p.id ? p : s.actors.find((x) => x.id === care.who);
    const own = a === p, near = own || (!!a && distance(a.pos, p.pos) <= 2.5);
    const [mine, theirs] = SICK[care.ailment] ?? SICK.fever;
    const home = s.households?.find((h) => a && h.members.includes(a.id))?.residence;
    const athome = !!home && a?.pos.space === home;
    const text = own ? mine : near || (athome && (p.pos.space === home || distance(p.pos, p.home) < 8)) ? theirs
      : `${athome ? "Word comes from home" : "Word reaches you"}: ${theirs.charAt(0).toLowerCase() + theirs.slice(1)}`;
    const options = this.careOptions(care.who), doctor = options.find((o) => o.treatment === "consult")?.practitioner;
    const role = doctor && s.actors.find((x) => x.id === doctor.id)?.role.toLowerCase();
    const far = own && !!doctor && distance(doctor.pos, p.pos) > 2.5;
    const choices: ChoiceCard["choices"] = near ? options.filter((o) => o.fits && !(far && o.treatment === "consult"))
      .map((o) => ({ label: o.label, note: o.note, then: [{ type: "care" as const, treatment: o.treatment }], line: o.line })) : [];
    if (!near && a) choices.push({ label: "Go to {name}", note: "Walk there now.", then: [{ type: "go", who: a.id }], line: "You set off to see {name}." });
    else if (far) choices.push({ label: `Go to ${doctor.name}, the ${role}`, note: "Walk there now and ask for help.", then: [{ type: "go", who: doctor.id }], line: `You set off to find ${doctor.name}.` });
    choices.push(own ? { label: "Push on", note: "Carry on as you are. You can rest or get help later.", then: [], line: "You pushed on, ill as you were." }
      : near ? { label: "Let {name} rest", note: "You can sit with {name} later.", then: [], line: "You left {name} to rest." }
      : { label: "Carry on with your day", note: "You can go to {name} later, but {name} will notice if you never come.", then: [], line: "You carried on with your day." });
    return { id, slot: "care-self", evidence: "inferred", text, choices };
  }

  /** What can be done for someone ill, worded for the card and the panels;
   * `fits` marks what applies to this illness at all. */
  careOptions(target = "player") {
    if (!this.state.manifest.disease) return [];
    const s = this.state, p = s.player, a = target === p.id ? p : s.actors.find((a) => a.id === target);
    const own = a === p, clock = s.clock, ill = s.ailments?.find((ail) => ail.who === target && severity(ail, clock) > 0);
    const providers = s.actors.filter(practitioner).sort((a, b) => distance(a.pos, p.pos) - distance(b.pos, p.pos) || a.id.localeCompare(b.id));
    const provider = providers.find((a) => distance(a.pos, p.pos) <= 2.5);
    const antibiotic = providers.find((a) => distance(a.pos, p.pos) <= 2.5 && (a.medicalStock?.antibiotic ?? 0) > 0);
    const fluids = providers.find((a) => distance(a.pos, p.pos) <= 2.5 && (a.medicalStock?.rehydration ?? 0) > 0);
    const home = s.households?.find((h) => h.members.includes(p.id));
    const atHome = !!home && (p.pos.space === home.residence || distance(p.pos, home.home) <= 3);
    const hearth = s.objects.some((o) => o.kind === "fire" && !o.broken && !o.depleted && distance(o.pos, p.pos) <= 3);
    const name = own ? "you" : a?.name.split(" ")[0] ?? "them";
    const doctor = provider ?? providers[0], role = doctor?.role.toLowerCase();
    const wound = !!a?.injury?.open && a.injury.until > clock;
    const bone = own && !!injuryDef(p.injury?.id)?.bone && !p.injury!.set && p.injury!.until > clock;
    const common = !a || a.dead || a.kind !== "human" ? "There is nobody here to look after." : !own && distance(a.pos, p.pos) > 2.5 ? `${name} is not here.` : undefined;
    const options: Record<Treatment, { label: string; note: string; line: string; minutes: number; coin: number; fits: boolean; problem?: string }> = {
      rest: { label: "Go to bed", note: "Six hours in bed. Rest helps you mend; the work will wait.", line: "You went to bed.", minutes: 360, coin: 0, fits: own && !!ill,
        problem: !own ? "You can only rest yourself." : undefined },
      nurse: { label: `Sit with ${name}`, note: `An hour at the bedside. Being looked after helps, and ${name} will remember it, but you may catch it.`, line: `You sat with ${name} for an hour.`, minutes: 60, coin: 0, fits: !own && !!ill,
        problem: own ? "You can't nurse yourself; go to bed instead." : !ill ? `${name} is not ill.` : undefined },
      "clean-wound": { label: "Wash and bind the wound", note: "Keeps it clean for a day. It won't cure an infection that has taken hold.", line: "You washed and bound the wound.", minutes: 20, coin: 0, fits: wound,
        problem: !wound ? "There is no open wound." : undefined },
      consult: bone && !ill
        ? { label: `Have ${doctor?.name ?? "a healer"} set the bone`, note: "An hour of pulling and binding. It mends sooner, and straight.", line: `${doctor?.name ?? "The healer"} set the bone and bound it.`, minutes: 60, coin: 2, fits: !!doctor,
          problem: !provider ? doctor ? `${doctor.name} the ${role} is not here.` : "There is no healer here." : undefined }
        : { label: `Ask ${doctor?.name ?? "a healer"} to look at ${name}`, note: `An hour, and the ${role ?? "healer"} looks after ${name} for a day.`, line: `${doctor?.name ?? "The healer"} looked at ${name}.`, minutes: 60, coin: 2, fits: !!ill && !!doctor,
        problem: !ill ? `${own ? "You are" : `${name} is`} not ill.` : !provider ? doctor ? `${doctor.name} the ${role} is not here.` : "There is no healer here." : undefined },
      medicine: ill?.id === "venom"
        ? { label: "Get antivenom", note: antibiotic ? `${antibiotic.name} can give it now.` : "If a doctor nearby keeps it.", line: "You were given antivenom.", minutes: 60, coin: 3, fits: (this.world.pack.setting?.year ?? 0) >= 1900,
          problem: !antibiotic ? "No doctor nearby has any." : (ill.infection?.medicineUntil ?? 0) > clock ? "You have already had it." : undefined }
        : { label: "Get antibiotics for the wound", note: antibiotic ? `${antibiotic.name} has a week's course to spare.` : "A week's course, if a doctor has one to spare.", line: "You got a course of antibiotics.", minutes: 60, coin: 3, fits: ill?.id === "wound",
          problem: ill?.id !== "wound" ? "Only for an infected wound." : !antibiotic ? "No doctor nearby has any." : (ill.infection?.medicineUntil ?? 0) > clock ? "A course is already under way." : undefined },
      rehydration: { label: "Get rehydration salts", note: "Mixed with clean water, they keep someone with diarrhea from drying out.", line: "You got rehydration salts.", minutes: 30, coin: 1, fits: ill?.id === "flux",
        problem: ill?.id !== "flux" ? "Only for diarrhea." : !fluids ? "No doctor nearby has any." : (ill.infection?.fluidsUntil ?? 0) > clock ? "That's already done for today." : undefined },
      "prepare-food": { label: "Take care over food and water", note: "For a day the household drinks clean water and eats food cooked through.", line: "You saw to the household's food and water.", minutes: 30, coin: 0, fits: own && (!ill || ill.id === "flux"),
        problem: !own ? "Only for your own household." : !atHome && !hearth ? "Go home or find a cooking fire." : (p.preparedFoodUntil ?? 0) > clock ? "That's already done for today." : undefined },
    };
    const year = this.world.pack.setting?.year ?? 1500;
    return treatments.filter((t) => (t !== "medicine" || year >= 1945) && (t !== "rehydration" || year >= 1970)).map((treatment) => {
      const o = options[treatment];
      return { treatment, label: o.label, note: o.note, line: o.line, fits: o.fits, minutes: o.minutes, coin: o.coin, practitioner: ["consult", "medicine", "rehydration"].includes(treatment) && providers[0] ? { id: providers[0].id, name: providers[0].name, pos: { ...providers[0].pos } } : undefined, unavailable: common ?? o.problem ?? ((p.inventory.coin ?? 0) < o.coin ? `You need ${o.coin} coins.` : undefined), command: { type: "care" as const, target, treatment } };
    });
  }

  private giveCare(target: string, treatment: Treatment) {
    const s = this.state, p = s.player, clock = s.clock;
    const a = target === p.id ? p : s.actors.find((a) => a.id === target)!;
    const option = this.careOptions(target).find((o) => o.treatment === treatment)!;
    const ail = s.ailments?.find((ail) => ail.who === target && severity(ail, clock) > 0), i = ail?.infection;
    if (s.care?.who === target) delete s.care;
    p.inventory.coin = Math.max(0, (p.inventory.coin ?? 0) - option.coin);
    if (treatment === "clean-wound" && a.injury) a.injury.cleanUntil = clock + 86400;
    if (treatment === "consult" && !ail && a === p && p.injury && injuryDef(p.injury.id)?.bone && !p.injury.set) {
      p.injury.set = true;
      p.injury.until = clock + (p.injury.until - clock) * 0.7;
    }
    if (treatment === "prepare-food") {
      p.preparedFoodUntil = clock + 86400;
      for (const member of s.actors) if (p.householdId && member.householdId === p.householdId) member.preparedFoodUntil = clock + 86400;
    }
    if (i) {
      if (treatment === "nurse" && ail.id === "flux")
        exposure(s, p, "flux", `${s.manifest.seed}:${a.id}:${i.exposed}`, "care", 0.06, clock);
      if (treatment === "nurse" || treatment === "consult") i.careUntil = clock + 86400;
      if (treatment === "consult") {
        const provider = s.actors.find((x) => practitioner(x) && distance(x.pos, p.pos) <= 2.5)!;
        i.assessment = { by: provider.name, at: clock, text: `The symptoms suggest ${ail.id === "wound" ? "a wound that is infected" : ail.id === "flux" ? "an illness of the bowels" : ail.id === "cough" ? "an illness of the chest" : "an illness requiring observation"}; the cause is uncertain.` };
      }
      if (treatment === "medicine" || treatment === "rehydration") {
        const key = treatment === "medicine" ? "antibiotic" : "rehydration";
        const provider = s.actors.find((x) => practitioner(x) && distance(x.pos, p.pos) <= 2.5 && (x.medicalStock?.[key] ?? 0) > 0)!;
        provider.medicalStock![key]--;
        if (treatment === "medicine") i.medicineUntil = clock + 7 * 86400;
        else i.fluidsUntil = clock + 86400;
      }
    }
    diseaseEvent(s, { clock, kind: "treatment", who: target, disease: ail?.id ?? "prevention", treatment });
    if (treatment === "rest") this.sleep(option.minutes * 60);
    else {
      const before = p.activity;
      p.activity = treatment === "nurse" ? "Caring for the sick" : "Arranging care";
      this.advance(option.minutes * 60, target === p.id ? undefined : target);
      if (!p.dead) p.activity = before;
    }
    if (ail && a !== p && !ail.cared && kinOf(s).some((k) => k.actor.id === a.id)) {
      ail.cared = true;
      this.regard(a, 1);
    }
    this.event(option.line);
  }
  private today() {
    const s = this.state;
    const day = Math.floor(s.clock / 86400);
    if (s.today?.day !== day) s.today = { day, made: {}, trust: {} };
    return s.today;
  }
  /** The day's account, for the card shown on waking. */
  private evening(day: NonNullable<Snapshot["today"]> | undefined, inn?: import("./types").Evening["inn"]) {
    const s = this.state;
    const t = this.trade();
    const closed = day?.day ?? Math.floor(s.clock / 86400) - 1;
    const short: Record<string, number> = {};
    for (const goods of Object.values(s.economy?.short ?? {}))
      for (const g of goods) short[g] = (short[g] ?? 0) + 1;
    const setting = this.world.pack.setting;
    const w = weatherAt(
      skySeed(s.manifest),
      setting?.climate ?? "temperate",
      setting?.season ?? "spring",
      s.clock + 3 * 3600,
    );
    const plot = s.plot && !s.plot.ended && s.plot.owed && s.plot.total ? s.plot : undefined;
    s.evening = {
      day: closed,
      chain: (s.record ?? []).filter((r) => r.day === closed).map((r) => r.line),
      owing: plot && {
        title: plot.title,
        line: plot.owed === plot.total || !setting ? `Nothing paid yet of the ${plot.words.amount}.` : `Still to pay: ${amountIn(setting, plot.owed ?? 0, this.coined())}.`,
      },
      season: setting ? seasonAt(setting.season, closed * 86400 + 43200) : undefined,
      work: t && {
        activity: t.kit.activity,
        stages: t.process.stages.length,
        done: s.economy?.work?.day === closed ? s.economy.work.stage : 0,
        made: day?.made ?? {},
      },
      stock: t && s.economy ? stockOf(s.economy, t.household) : [],
      regard: Object.entries(day?.trust ?? {})
        .filter(([, delta]) => delta)
        .map(([id, delta]) => ({ id, delta })),
      pests: day?.pests,
      short,
      households: s.households?.length ?? 0,
      tomorrow: { condition: w.condition, label: w.label, tempC: w.tempC },
      ...(inn ? { inn } : {}),
    };
  }
  private handleConsignment(o: WorldObject) {
    const p=this.state.player;
    if (o.lighterage && !p.deliveryLoad && (o.inventory[o.lighterage.cargo]??0)>0) {
      o.inventory[o.lighterage.cargo]!--;
      p.deliveryLoad=o.lighterage.store;
      this.event(o.lighterage.cargo==="grain" ? "You shoulder a grain sack. Take it to the warehouse hoist." : "You shoulder a cloth bale. Carry it to the cloth counter beside the shore store.");
      return "lift-load";
    }
    if (p.deliveryLoad===o.id) {
      delete p.deliveryLoad;
      const good=o.prop==="grainHoist" ? "grain" : "cloth";
      o.inventory[good]=(o.inventory[good]??0)+1;
      if (good==="grain") o.hoistedAt=this.state.clock;
      p.inventory.coin=(p.inventory.coin??0)+1;
      this.event(good==="grain" ? "You hook the sack onto the rope. The crew hauls it into the loft and pays your carrying fee." : "You stack the bale under cover and collect your carrying fee.");
      if(good==="grain"){const receipt=landedOrder(p,o,true);if(receipt)this.event(receipt);}
      return "stack-load";
    }
  }

  private *doWork(hunted = false, performed = false, hand?: FieldJob | "finished") {
    const t = this.trade();
    if (!t || t.stage >= t.process.stages.length) return;
    const s = this.state;
    const { process } = t;
    const step = process.steps[t.stage], job = this.teamJob(step, t);
    let cart: string | undefined;
    if (!performed && (step.name==="lift-load" || step.name==="stack-load")) {
      const dock=this.world.anchorage?.(), pile=dock && s.objects.find(o=>o.lighterage?.site===dock.site);
      const target=step.name==="lift-load" ? pile : pile?.lighterage && this.object(pile.lighterage.store);
      if (target && distance(s.player.pos,target.pos)<=2.5) {
        if (step.name==="lift-load" && !s.player.deliveryLoad && dock && !(target.inventory[dock.cargo]??0)) {
          const ships=[this.object(dock.site+"-merchant"),this.object(dock.site+"-lighter")];
          if (ships.every(o=>o?.vessel && !o.vessel.manual)) {
            this.event("You wait on the skids for the lighter to come ashore.");
            yield* this.advanceSteps((1680-(s.clock%3600)+3600)%3600+2);
          }
        }
        if (!this.handleConsignment(target)) {
          this.event("There is no consignment to move here yet.");
          return;
        }
        performed=true;
      } else return;
    }
    const terminal=t.kit.id==="dockworker" && this.world.terminal?.();
    if(terminal && step.name==="transfer"){
      const phase=s.clock%3600;
      if(phase>=676)this.event("You wait for the inbound feeder.");
      yield* this.advanceSteps((676-phase+3600)%3600);
      const boxes=this.object(terminal.manifest)?.freight?.boxes;
      if(boxes?.delivered!==3)return;
      this.event(terminal.steel ? "The last coil settles onto its chocks. All three coil numbers match the manifest." : "The last box clears the exchange rack. All three seals match the manifest.");
      performed=true;
    }
    if(terminal && step.name==="release"){
      const store=this.object(terminal.store), road=this.object(terminal.store.replace(/-store$/,"-delivery-dispatch"));
      const good=terminal.steel ? "steel-coil" : "grain";
      if(store && road && store.inventory[good]){
        const units=releasePortStock(store,road,good);
        this.event(`You release ${units} ${terminal.steel ? "steel coils" : "measures of bagged grain"} for road collection.`);
      }
    }
    if (!performed && this.gathering(t)) return;
    if (job && !performed) {
      const { v, a } = job, p = s.player;
      if ((step.name === "break" || step.name === "plant" && a.mount) && a.plough) {
        if (!this.ploughStock(a)?.hitch) this.populateNearby();
        if (!this.ploughStock(a)?.hitch) { this.event("Bring the draft team back to the plough first."); return; }
        p.guidingPlough = a.id;
        p.pos = { ...v.path[a.plough.step], space: "outside" };
        const pace = this.fieldPace(18);
        this.turnFurrow(a, v, s.clock + pace);
        yield* this.advanceSteps(pace);
        if (a.mount || step.name === "plant") return;
        performed = true;
      } else if (step.name === "sow" || step.name === "plant") {
        if (!this.sowStrip(a, v)) { this.event("The farm needs seed grain to sow this strip."); return; }
        this.event(v.seedCrop === "rice" ? "You press the nursery seedlings into the soft mud in small clumps." : "You scatter seed along the turned rows.");
      } else if (step.name === "load") {
        if (p.drivingCart && p.drivingCart.vehicle !== v.id) return;
        if (p.drivingCart?.haltedAt !== undefined) {
          (p.cartOffsets ??= {})[v.id] = this.cartClock(v.id, s.clock) - s.clock;
          delete p.drivingCart.haltedAt;
        }
        const end = v.path[v.path.length - 1];
        const { phase, drive, cycle } = vehicleSchedule(v, this.cartClock(v.id, s.clock));
        if (phase < drive || phase >= drive + v.waits[0]) yield* this.advanceSteps(Math.ceil((drive - phase + cycle) % cycle));
        if (a.freight?.grain || this.cartFreight(a, v, true, true)) {
          cart = v.id;
          p.drivingCart = { vehicle: v.id, haltedAt: s.clock };
          p.pos = { ...end, space: "outside" };
          this.event(`You take the reins with ${a.freight!.grain} measures of grain aboard.`);
          performed = true;
        } else this.event("There is no grain consignment today. You load the other goods.");
      } else if (step.name === "road" && s.economy?.work?.delivered) {
        performed = true;
      } else if (step.name === "road") {
        if (p.drivingCart?.vehicle !== v.id) { this.event("Take the reins of the loaded cart first."); return; }
        const t0 = this.cartClock(v.id, s.clock), at = vehicleAt(v, t0);
        const n = v.path.length - 1;
        if (at.along < n) { this.event("Bring the cart to the farm loading lane first."); return; }
        const { drive, phase } = vehicleSchedule(v, t0);
        const resume = t0 + Math.max(0, drive + v.waits[0] - phase);
        (p.cartOffsets ??= {})[v.id] = resume - s.clock;
        delete p.drivingCart.haltedAt;
        yield* this.advanceSteps(Math.ceil((2 * n - at.along) / v.speed) + 1);
        p.drivingCart.haltedAt = s.clock;
        this.event("The cart reaches the market.");
        performed = true;
      } else if (step.name === "unload") {
        if (!s.economy?.work?.delivered && (p.drivingCart?.vehicle !== v.id || !this.cartFreight(a, v, false, true) || a.freight?.grain)) return;
        if (p.drivingCart?.vehicle === v.id) {
          (p.cartOffsets ??= {})[v.id] = this.cartClock(v.id, s.clock) - s.clock;
          delete p.drivingCart;
        }
        performed = true;
      }
    }
    const empty = process.steps[t.stage].scene === "hunt" && !hunted;
    if (empty && !this.huntOver()) return;
    if (empty) this.emptyHanded(t);
    // The pen stands open while the work is out at grass and while the herd
    // is brought back, so the herd goes out and comes home with you.
    const gate = s.objects.find((o) => o.kind === "gate" && o.owner === "player" && /-pen\d+-gate$/.test(o.id));
    const grazing = (i: number) => process.steps[i]?.at === "pasture" || process.steps[i - 1]?.at === "pasture";
    const herd = gate && s.fauna?.find((g) => g.gateId === gate.id);
    // A pen with no paddock of its own grazes wherever the day's grass is.
    if (herd && !herd.pasture && process.steps[t.stage].at === "pasture") herd.pasture = this.placeStep(t)?.at.pos;
    if (gate) gate.open = grazing(t.stage);
    if (herd) herd.fold = gate!.open && process.steps[t.stage].at !== "pasture";
    // The fish feed at dawn and dusk and run by the season: the hour the
    // boat goes out decides the catch as much as the work does.
    const setting = this.world.pack.setting, practice = process.steps[t.stage].at === "grounds" ? this.fishing(t.household) : undefined;
    const caught = practice && setting && catchOf(setting, practice, (seasonAt(setting.season, s.clock) ?? "spring") as SeasonId,
      (s.clock / 3600) % 24, random(s.manifest.seed, "catch", t.household.id, t.day));
    this.working = process.steps[t.stage];
    try {
      if (!performed) yield* this.advanceSteps((process.steps[t.stage].hours ?? process.hours / process.stages.length) * 3600);
    } finally {
      this.working = undefined;
    }
    const reaped = !hand && this.farming(t) && !(performed && (step.name === "reap" || step.name === "cut"))
      ? this.tendFarm(t, step.name) : undefined;
    s.economy ??= { hour: Math.floor(s.clock / 3600), stock: {}, short: {} };
    const was = s.economy.work?.day === t.day ? s.economy.work : undefined;
    s.economy.work = { ...was, day: t.day, stage: t.stage + 1, ...(cart ? { cart } : {}), ...(caught ? { catch: caught.factor } : {}),
      ...(reaped !== undefined ? { harvest: (was?.harvest ?? 0) + reaped } : {}),
      ...(process.steps[t.stage + 1]?.scene === "hunt" ? { since: s.clock } : {}) };
    if (caught) {
      this.event(caught.line);
      if (this.object(t.household.storeId+"-counter")?.prop==="fishCounter") {
        const fish=this.ordinaryFish(practice!.water,t.household.id,s.clock);
        if (fish) {
          const count=Math.max(1,Math.round(caught.factor*3));
          s.player.inventory[fish]=(s.player.inventory[fish]??0)+count;
          s.economy.work.landed={[fish]:count};
        }
      }
    }
    if (process.steps[t.stage].at === "face") this.fillTubs(t, s.economy.work);
    if (gate) gate.open = grazing(t.stage + 1);
    if (herd) herd.fold = gate!.open && process.steps[t.stage + 1]?.at !== "pasture";
    // Walked here, the card came on arrival; set down here, it comes now.
    const handEvent = hand && (s.workday?.field?.count ?? 0) >= 3 &&
      ({ harvest: "reap", plant: "sow", weed: "weed", prepare: "break", bank: "tend", water: "water", finished: "" })[hand] === step.name;
    const card = (!hand || handEvent) && this.drawCard(t, t.stage);
    if (t.stage + 1 < process.stages.length) return;
    if (process.steps[t.stage].at === "pit") mineLeave(this.complex);
    // The wage waits for the last card's answer.
    if (!card) this.finishWork({ ...t, stage: t.stage + 1 });
  }
  /** A shift at the face, counted the way hewers were paid: by the tub,
   * each with the hewer's own check hung on it. Now and then the shift ends
   * with the roof coming in. */
  private fillTubs(t: NonNullable<ReturnType<Engine["trade"]>>, work: { quality?: number; pay?: number; tubs?: number }) {
    const roll = (k: string) => random(this.state.manifest.seed, "tubs", k, t.day);
    const tubs = Math.max(3, Math.round((8 + this.skillLevel("stonework") * 0.5 + roll("n") * 5) * (1 + 0.15 * (work.quality ?? 0))));
    work.tubs = tubs;
    work.pay = (work.pay ?? 0) + Math.round((tubs - 10) / 3);
    const w = this.mineWords(t);
    this.event(`By the end of the shift you have filled ${tubs} ${w.tub ?? "tub"}s of ${w.stuff ?? "ore"}${w.tub === "tub" ? ", each with your check hung on it" : ""}.`);
    if (roll("roof") < 0.18) minePeril(this.complex, "fall");
  }
  /** Draws the card for a step, once: on arriving where it is done, or else
   * when it is done. */
  private drawCard(t: NonNullable<ReturnType<Engine["trade"]>>, index: number) {
    const s = this.state, step = t.process.steps[index], work = s.economy?.work;
    if (!step?.card || !work || work.day !== t.day || work.drawn === index) return;
    work.drawn = index;
    const setting = this.world.pack.setting;
    const card = pickCard(step.card, setting,
      weatherAt(skySeed(s.manifest), setting?.climate ?? "temperate", setting?.season ?? "spring", s.clock), s.manifest.seed, t.day,
      (c) => this.usableCard(c, t), new Set((s.record ?? []).map((r) => r.card)));
    if (card) {
      const who = this.cardPerson(card, t);
      work.card = card.id;
      work.who = who?.id;
      this.bringCard(card, who);
    }
    return card;
  }
  /** Arriving where the day's next step is done brings its card, so the
   * trouble comes before the work rather than after it. */
  /** Goods carried in through a town gate pay toll to the guard on it: a coin
   * for every ten loads where there is coin, one load in kind where not. */
  private tolled = new Set<string>();
  private gateToll(dx: number, dy: number) {
    const p = this.state.player;
    const gate = p.pos.space === "outside" && !this.onWall() ? this.walls().gates.get(`${p.pos.x},${p.pos.y}`) : undefined;
    if (!gate?.toll || (gate.dx ? dx !== gate.dx : dy !== gate.dy)) return;
    const key = `${gate.id}:${Math.floor(this.state.clock / 86400)}`;
    if (this.tolled.has(key)) return;
    const guard = this.state.actors.find((a) => a.post && !a.post.round && !a.dead && a.pos.space === "outside" &&
      a.pos.x === a.post.at.x && a.pos.y === a.post.at.y && distance(a.pos, p.pos) < 6);
    const goods = Object.entries(p.inventory).filter(([id, n]) => (n ?? 0) > 0 && TOLLED.has(id));
    const loads = goods.reduce((n, [, k]) => n + (k ?? 0), 0);
    if (!guard || !loads) return;
    this.tolled.add(key);
    const [most] = goods.sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0];
    const what = this.item(most)?.name.toLowerCase() ?? most;
    const setting = this.world.pack.setting;
    const coins = (setting ? capabilitiesFor(setting).has("coinage") : !!this.world.pack.currency) ? Math.max(1, Math.round(loads / 10)) : 0;
    guard.direction = this.directionTo(guard.pos, p.pos);
    guard.offRoutine = true;
    this.toll = { id: guard.id, coins, most, at: this.state.clock };
    this.cue(guard.id, "halt", p.pos);
    const due = !coins ? `one ${what}` : setting ? amountIn(setting, coins, true) : coins === 1 ? "a coin" : `${coins} coins`;
    const lines = [
      `Hold on. That ${what} is coming in? Then it pays ${tollName(setting)}: ${due}.`,
      `Goods through the gate pay ${tollName(setting)}. For that ${what}, ${due}.`,
    ];
    const stats = this.stats(), level = this.skillLevel("speech");
    this.cards.push({
      kind: "speech",
      title: "the gate",
      text: lines[guard.id.length % lines.length],
      speaker: guard.id,
      choose: {
        card: `toll:${guard.id}`,
        choices: TOLL_ANSWERS.map((x, index) => {
          const cost = x.kind === "pay" ? coins : x.kind === "bribe" ? Math.ceil(coins / 2) : 0;
          return {
            index,
            label: x.kind === "pay" && !coins ? `Hand over one ${what}` : x.label,
            odds: x.odds ? oddsOf({ stat: x.stat!, skill: x.kind === "slip" ? "wayfaring" : "speech", odds: x.odds }, stats, level) : undefined,
            coin: cost ? -cost : undefined,
            unavailable: x.kind === "bribe" && !coins ? "Nobody here pays in coin." : cost > (p.inventory.coin ?? 0) ? "You don't have the coin." : undefined,
          };
        }),
      },
    });
  }
  private toll?: { id: string; coins: number; most: ItemId; at: number; answered?: boolean };
  private tollAnswerProblem(n: number) {
    const t = this.toll!, x = TOLL_ANSWERS[n];
    if (!x) return "There is nothing to answer.";
    const cost = x.kind === "pay" ? t.coins : x.kind === "bribe" ? Math.ceil(t.coins / 2) : 0;
    if (x.kind === "bribe" && !t.coins) return "Nobody here pays in coin.";
    if (cost > (this.state.player.inventory.coin ?? 0)) return "You don't have the coin.";
  }
  private tollAnswer(n: number) {
    const t = this.toll!, p = this.state.player, x = TOLL_ANSWERS[n], clock = this.state.clock;
    const a = this.state.actors.find((o) => o.id === t.id)!, first = a.name.split(" ")[0];
    t.answered = true;
    a.offRoutine = false;
    let regard = 0, paid = 0;
    const pay = (coins: number) => {
      if (coins) this.cue("player", "pay", a.pos);
      this.cue(a.id, coins ? "take-coin" : "take", p.pos);
      if (!coins) {
        p.inventory[t.most] = (p.inventory[t.most] ?? 0) - 1;
        a.inventory[t.most] = (a.inventory[t.most] ?? 0) + 1;
        return;
      }
      p.inventory.coin = (p.inventory.coin ?? 0) - coins;
      a.inventory.coin = (a.inventory.coin ?? 0) + coins;
      paid += coins;
    };
    let won = !x.odds || this.rng(`toll:${t.id}:${clock}`) < oddsOf({ stat: x.stat!, skill: x.kind === "slip" ? "wayfaring" : "speech", odds: x.odds }, this.stats(), this.skillLevel(x.kind === "slip" ? "wayfaring" : "speech"));
    if (x.kind === "pay") pay(t.coins);
    else if (x.kind === "bribe") {
      won = statsOf(this.state.manifest.seed, a).conscientiousness < 70;
      if (won) pay(Math.ceil(t.coins / 2));
      else {
        pay(t.coins);
        regard = -3;
        this.complain(a, { act: "tried to bribe the watch at", object: "the town gate", victim: a.id, tone: -3, at: clock, hops: 0 });
      }
    } else if (x.kind === "talk") {
      this.grantXp("speech", won ? 6 : 3);
      if (!won) pay(t.coins), regard = -1;
    } else {
      this.grantXp("wayfaring", won ? 6 : 2);
      if (!won) {
        // Smuggled goods are forfeit: a quarter of every load the toll is on.
        for (const [id, k = 0] of Object.entries(p.inventory))
          if (TOLLED.has(id) && k > 0) {
            const seized = Math.ceil(k / 4);
            p.inventory[id] = k - seized;
            a.inventory[id] = (a.inventory[id] ?? 0) + seized;
          }
        regard = -3;
        this.complain(a, { act: "smuggled goods past", object: "the town gate", victim: a.id, tone: -4, at: clock, hops: 0 });
      }
    }
    if (regard) this.regard(a, regard, "anger");
    const line = (won ? x.line : x.lost!).replaceAll("{name}", first);
    this.event(line, "social");
    this.lastChoice = {
      card: `toll:${t.id}`, line, won: x.odds || x.kind === "bribe" ? won : undefined,
      changes: [...(paid ? [{ kind: "coin", delta: -paid }] : []), ...(regard ? [{ kind: "regard", delta: regard, who: first }] : [])],
    };
  }
  private arrive() {
    const t = this.trade();
    if (!t || t.stage >= t.process.stages.length || this.waitingCard() || !t.process.steps[t.stage].card || this.handField(t) || this.gathering(t)) return;
    const ps = this.placeStep(t), p = this.state.player.pos;
    const station = ps ? undefined : this.workStation();
    const at = ps ? ps.at.pos : typeof station === "object" ? station.pos : undefined;
    if (!at || at.space !== p.space || distance(p, at) > (ps ? 2.5 : 1.6)) return;
    const s = this.state;
    s.economy ??= { hour: Math.floor(s.clock / 3600), stock: {}, short: {} };
    if (s.economy.work?.day !== t.day) s.economy.work = { day: t.day, stage: t.stage };
    this.drawCard(t, t.stage);
  }
  private finishWork(t: NonNullable<ReturnType<Engine["trade"]>>) {
    const s = this.state;
    const { process, kit, household } = t;
    s.economy ??= { hour: Math.floor(s.clock / 3600), stock: {}, short: {} };
    const work = s.economy.work?.day === t.day ? s.economy.work : undefined;
    if (work) work.done = true;
    const skill = process.skill ?? workSkill[process.family];
    const craft = skill === "crafting" ? 1 + this.skillLevel("crafting") * PER_LEVEL.craftingYield : 1;
    const physicalCatch = work?.catch !== undefined && this.object(household.storeId+"-counter")?.prop==="fishCounter";
    const made: Record<string, number> = physicalCatch ? {} : process.steps.at(-1)?.name==="stack-load" ? {coin:1} : gathersPlants(kit) ? {} : kit.activity === "Looking for game" ? this.settleHunt(t) : process.paid === "wage" ? this.takings(3 * this.payRate(t), (amount) => this.mineWords(t).mine ? `At the office window the pay clerk counts out ${amount} for your ${work?.tubs ?? "day's"} ${work?.tubs ? `${this.mineWords(t).tub}s` : "work"}.` : `The ${process.boss ?? bossTitle(this.world.pack.setting)} pays you ${amount}.`)
      : process.paid === "fee" ? this.pay(t, this.patientHousehold(t))
      : process.steps.some((st) => st.client) ? this.pay(t)
      : this.farming(t) ? this.settleHarvest(t)
      : dayOfWork(s.economy, household, craft * (1 + 0.25 * (work?.quality ?? 0)) * (work?.catch ?? 1) * (1 - this.catchOwed()));
    const shift = process.hosts && process.paid === "wage" && s.house?.closed ? this.hosting(t) : undefined, tips = shift && settleHouse(this.houseHost(shift), shift);
    if (tips?.coins) {
      s.player.inventory.coin = (s.player.inventory.coin ?? 0) + tips.coins;
      made.coin = (made.coin ?? 0) + tips.coins;
      this.event(tips.line!);
    }
    if (physicalCatch) this.event("You bring your basket to the sorting trays. Keep the fish, sell them at the counter, or take them to the curing shed.");
    else if (work?.catch !== undefined) Object.assign(made, this.settleCatch(t));
    if (process.paid === "takings") {
      const kept = process.hosts && s.house?.closed ? this.hosting(t) : undefined, due = kept && settleHouse(this.houseHost(kept), kept);
      if (due?.line) this.event(due.line);
      const coin = due ? (due.coins ? this.takings(due.coins, (amount) => `That leaves you ${amount}.`) : {}) : this.takings(2 * this.payRate(t), (amount) => `You took ${amount} over the day.`);
      for (const [g, n] of Object.entries(dayOfWork(s.economy, household, craft * (1 + 0.25 * (work?.quality ?? 0))))) made[g] = n;
      Object.assign(made, coin);
    }
    // Work that makes nothing the town trades in, a forager's or a fisher's,
    // comes home in the hand instead.
    if (!physicalCatch && !work?.landed && kit.activity !== "Looking for game" && !gathersPlants(kit) && !this.farming(t) && !Object.keys(made).length)
      for (const [item, n] of Object.entries(kit.inventory ?? {}))
        if (n && item !== "tool" && item !== "water" && this.item(item)) {
          s.player.inventory[item] = (s.player.inventory[item] ?? 0) + n;
          made[item] = n;
        }
    const today = this.today().made;
    if (physicalCatch) for (const [id,n] of Object.entries(work?.landed??{})) today[id]=(today[id]??0)+(n??0);
    for (const [g, n] of Object.entries(made)) today[g] = (today[g] ?? 0) + n;
    this.grantXp(skill, 20);
    if (s.goalFlags) s.goalFlags.worked = true;
    // Money has its own line from whoever paid it; this one names what was made.
    const goods = Object.keys(made).filter((g) => g !== "coin");
    if (goods.length)
      this.event(`You made ${goods.map((g) => household.products?.[g] ? goodName(g, household.products[g]) : this.item(g)?.name.toLowerCase() ?? goodName(g)).join(" and ")}.`);
    else if (!made.coin) this.event("That is the day's work done.");
    if (advanceLifeAim(s, { type: "work" }))
      this.event("You have completed a step toward your life aim.");
    if (s.plot && !s.plot.ended) {
      s.plot.fired.push("worked");
      this.runPlot();
    }
  }
  /** Most households kept a garden beside whatever their trade was. The
   * day's turn in it, for anyone whose trade is not already the land. */
  sideJob() {
    const t = this.trade();
    if (!t || t.process.family === "tend") return;
    const cell = this.garden(t.household);
    if (!cell) return;
    return {
      task: "Weed and water the kitchen garden",
      id: `crop-${cell.x}-${cell.y}`,
      pos: { ...cell, space: "outside" } as Position,
      done: this.state.economy?.side === t.day,
    };
  }
  private gardens = new Map<string, Point | null>();
  /** The household's garden cell nearest its door, or null if it has none. */
  private garden(h: Household) {
    if (this.gardens.has(h.id)) return this.gardens.get(h.id)!;
    let best: Point | null = null,
      far = Infinity;
    for (let dy = -16; dy <= 16; dy++)
      for (let dx = -16; dx <= 16; dx++) {
        const x = h.home.x + dx,
          y = h.home.y + dy;
        const field = this.world.topography?.(x, y)?.field;
        if (!field?.garden || !field.owner || !h.members.includes(field.owner)) continue;
        const d = Math.abs(dx) + Math.abs(dy);
        if (d < far) (best = { x, y }), (far = d);
      }
    this.gardens.set(h.id, best);
    return best;
  }
  private tendGarden() {
    const t = this.trade();
    const side = this.sideJob();
    if (!t || !side || side.done) return;
    const s = this.state;
    s.economy ??= { hour: Math.floor(s.clock / 3600), stock: {}, short: {} };
    s.economy.side = t.day;
    this.advance(90 * 60);
    s.player.fatigue = Math.min(100, s.player.fatigue + 6);
    this.grantXp("farming", 10);
    const field = this.world.topography?.(side.pos.x, side.pos.y)?.field;
    const crop = field && crops[field.crop];
    const item = crop && (this.cropPlant(crop, side.pos.y).yields ?? crop.yields);
    if (item && this.item(item)) {
      s.player.inventory[item] = (s.player.inventory[item] ?? 0) + 1;
      this.today().made[item] = (this.today().made[item] ?? 0) + 1;
      this.event(`You weed and water the garden, and bring in ${this.lootName(item, 1)}.`);
    } else this.event("You weed and water the garden. It will repay the care.");
  }
  private gamble(c: Extract<PlayerCommand, { type: "gamble" }>) {
    const p = this.state.player, setting = this.world.pack.setting;
    const title = tableGames.find((g) => g.id === c.game)!.title.toLowerCase();
    p.inventory.coin = (p.inventory.coin ?? 0) + c.net;
    this.advance(c.minutes * 60);
    const amount = (n: number) => (setting ? amountIn(setting, n, true) : `${n} coins`);
    const time = c.minutes < 50 ? `${Math.round(c.minutes / 5) * 5 || 5} minutes` : c.minutes < 90 ? "an hour" : `${Math.round(c.minutes / 60)} hours`;
    const result = c.net > 0 ? `come away ${amount(c.net)} up` : c.net < 0 ? `lose ${amount(-c.net)}` : "come away even";
    const end = c.outcome === "caught" ? " You caught a cheat at the table." : c.outcome === "thrown-out" ? " You accused an honest player and were shown the door." : "";
    this.event(`You spend ${time} at ${title} and ${result}.${end}`);
  }
  /** A spell at the fishing grounds as the player played it: the clock moves
   * on by the time it took, and the catch, weighed against an ordinary day's,
   * sets what the day brings in. */
  private landFish(c: Extract<PlayerCommand, { type: "fish" }>) {
    const t = this.trade()!, s = this.state, inv = s.player.inventory, log = (s.fishLog ??= {});
    const fish = c.caught.filter((f) => f.id.startsWith("fish-"));
    const landed: Inventory = {};
    const kg = fish.reduce((n, f) => n + f.kg, 0), count = fish.length, firsts: string[] = [];
    for (const f of c.caught) {
      inv[f.id] = (inv[f.id] ?? 0) + 1;
      if (!f.id.startsWith("fish-")) continue;
      landed[f.id]=(landed[f.id]??0)+1;
      if (trophyFish.has(f.id)) this.event(`Legendary catch! ${this.item(f.id)!.name}, ${f.kg.toFixed(1)} kg.`);
      if (!log[f.id]) firsts.push(this.item(f.id)!.name.toLowerCase());
      const was = log[f.id];
      log[f.id] = { n: (was?.n ?? 0) + 1, best: Math.max(was?.best ?? 0, f.kg) };
    }
    this.advance(c.minutes * 60);
    s.economy ??= { hour: Math.floor(s.clock / 3600), stock: {}, short: {} };
    const was = s.economy.work?.day === t.day ? s.economy.work : undefined;
    // An ordinary day's catch for one boat, about four kilograms an hour on the water.
    const factor = Math.max(0.25, Math.min(2.5, kg / Math.max(6, (c.minutes / 60) * 4)));
    s.economy.work = { ...was, day: t.day, stage: t.stage + 1, catch: factor, landed };
    const time = c.minutes < 50 ? `${Math.round(c.minutes / 5) * 5 || 5} minutes` : c.minutes < 90 ? "an hour" : `${Math.round(c.minutes / 60)} hours`;
    this.event(!count ? `You fish for ${time} and land nothing.`
      : `You fish for ${time} and land ${count === 1 ? "one fish" : `${count} fish`}, ${kg < 1 ? "under a kilogram" : `${Math.round(kg)} kilograms`} in all.`);
    if (firsts.length) this.event(`Your first ever ${new Intl.ListFormat("en").format(firsts)}.`);
    this.grantXp("foraging", Math.min(30, 4 + count));
    const card = this.drawCard(t, t.stage);
    if (t.stage + 1 < t.process.stages.length) return;
    if (!card) this.finishWork({ ...t, stage: t.stage + 1 });
  }
  /** A wage or a day's takings in coin, moved by how the day went. */
  private takings(base: number, say: (amount: string) => string): Record<string, number> {
    const s = this.state, setting = this.world.pack.setting;
    const work = s.economy?.work;
    if (!setting || !capabilitiesFor(setting).has("coinage") || !this.item("coin")) return {};
    const n = Math.max(0, Math.round(base) + (work?.quality ?? 0) + (work?.pay ?? 0));
    s.player.inventory.coin = (s.player.inventory.coin ?? 0) + n;
    this.event(say(amountIn(setting, n, true)));
    return n ? { coin: n } : {};
  }
  /** The trade's pay against a labourer's, rising with the player's skill in it. */
  private payRate(t: NonNullable<ReturnType<Engine["trade"]>>) {
    return t.process.rate * (1 + PER_LEVEL.tradePay * (t.process.skill ? this.skillLevel(t.process.skill) : 0));
  }
  /** The household of whoever the day's sick call was to. */
  private patientHousehold(t: NonNullable<ReturnType<Engine["trade"]>>) {
    const id = t.process.steps.map((st) => this.stepPlace(st, t)).find((p) => p?.patient)?.patient;
    return id ? this.state.households?.find((h) => h.members.includes(id)) : undefined;
  }
  /** A client settles for the day: coin where there is coinage, otherwise
   * something from their own stores. Returns what changed hands. */
  private pay(t: NonNullable<ReturnType<Engine["trade"]>>, client = this.client(t)): Record<string, number> {
    const s = this.state;
    const work = s.economy?.work?.day === t.day ? s.economy.work : undefined;
    const bonus = (work?.quality ?? 0) + (work?.pay ?? 0);
    const host = client && s.actors.find((a) => client.members.includes(a.id));
    const name = host?.name ?? "The household";
    if (host) this.regard(host, 1);
    const setting = this.world.pack.setting;
    if (setting && capabilitiesFor(setting).has("coinage") && this.item("coin")) {
      // A labourer's day, a few small coins; a better-off client pays a little more.
      const n = Math.max(0, Math.round((2 + Math.floor(this.rng("wage") * 2) + Math.round((client?.fortune ?? 0.5) * 2)) * this.payRate(t)) + bonus);
      if (!n) return {};
      s.player.inventory.coin = (s.player.inventory.coin ?? 0) + n;
      this.event(`${name} pays you ${amountIn(setting, n, true)} for the work.`);
      return { coin: n };
    }
    const store = client && s.objects.find((o) => o.id === client.storeId);
    const kind = store && Object.entries(store.inventory ?? {}).find(([id, n]) => n && id !== "tool" && this.item(id)?.edible);
    if (!store || !kind) {
      this.event(`${name} has nothing to spare today, but will remember the work.`);
      if (host) this.regard(host, 1);
      return {};
    }
    const [item, have] = kind;
    const n = Math.min(have!, Math.max(0, Math.round(2 * this.payRate(t)) + Math.sign(bonus)));
    if (!n) return {};
    store.inventory![item] = have! - n;
    s.player.inventory[item] = (s.player.inventory[item] ?? 0) + n;
    this.event(`${name} pays you in ${this.item(item)!.name.toLowerCase()}.`);
    return { [item]: n };
  }
  /** Today's goals, picked at the first call of each game day. */
  dailyGoals() {
    const s = this.state,
      p = s.player,
      pack = this.world.pack;
    if (s.complex?.kind === "prison") return prisonDailyGoals(this.complex);
    const today = Math.floor(s.clock / (DAY_MINUTES * 60));
    if (s.goalDay !== today) {
      const kit = livelihoodOf(pack, p);
      const context: GoalContext = {
        activity: kit?.activity ?? p.role,
        role: p.role,
        workplace: kit?.workplace,
        season: (pack.setting
          ? seasonAt(pack.setting.season, s.clock)
          : "spring") as SeasonId,
        year: pack.year,
        commodities: pack.commodities,
        currency: pack.currency,
        inventory: p.inventory,
        hunger: p.hunger,
        fatigue: p.fatigue,
        places: this.world.places
          .filter(
            (b) => distance({ ...b.entrance, space: "outside" }, p.pos) < 60,
          )
          .map((b) => ({ name: b.name, sprite: b.sprite })),
      };
      const isolated = pack.setting?.situation?.people === 0;
      const templates = isolated ? GOAL_TEMPLATES.filter(t => t.id === "eat" || t.id === "sleep") : GOAL_TEMPLATES;
      const picked = pickGoals(s.manifest.seed, today, context, templates);
      const day = isolated ? undefined : this.world.agenda?.(p, s.clock);
      const own: DailyGoal[] = (day?.items ?? []).flatMap((item): DailyGoal[] => {
        let participation: string | undefined;
        if (item.participate) {
          const place = this.world.places.find(b => b.entrance.x === item.pos?.x && b.entrance.y === item.pos?.y && b.claim.startsWith("religious-"));
          const {action,claim} = item.participate;
          if (!place || claim && place.claim !== claim) return [];
          const rite = this.interiorOf(place.id)?.observance;
          if (!rite || action === "row" && !rite.gathering.row || action === "meal" && !rite.diner) return [];
          participation = `${place.id}/${action}`;
        }
        return [{
          id: item.id,
          slot: "own",
          text: item.text,
          check: item.subject
            ? { type: "talk-to", actor: item.subject }
            : item.pos
              ? { type: "reach", x: item.pos.x, y: item.pos.y, ...(participation && {participation}) }
              : { type: "talk" },
        }];
      });
      const below = isolated ? undefined : this.belowErrand(today);
      if (below) own.push(below);
      const feast = day?.festival;
      if (feast)
        own.unshift({
          id: feast.id,
          slot: "own",
          text: feast.text,
          check: feast.pos
            ? { type: "reach", x: feast.pos.x, y: feast.pos.y }
            : { type: "talk" },
        });
      const made = goodsOf(kit, pack.setting?.economyRevision)[0];
      const product = s.households?.find((h) => h.members.includes(p.id))?.products?.[made];
      const good = made && goodName(made, product);
      // The order names someone from the household the day's client steps go to.
      const orders = kit && (kit.workplace === "workshop" || kit.workplace === "market");
      const t = orders ? this.trade() : undefined;
      const regular = t && this.client(t);
      const theirs = regular ? s.actors.filter((a) => regular.members.includes(a.id) && (a.age ?? 0) >= 18) : [];
      const job = orders ? commissionFor(s.manifest.seed, today, p, theirs.length ? theirs : s.actors, good) : undefined;
      // The day is its work and its occasions; hunger and company look after themselves.
      const title = this.dayTitle();
      // A trade with a day of its own is that day, whichever work template was picked.
      const work = picked.filter((g) => g.slot === "work" && !feast?.rest);
      s.goals = [
        ...(title && work.length
          ? [{ id: "day-of-work", slot: "work" as const, text: title, check: { type: "work" as const } }]
          : work.map((g) => (g.id === "day-of-work" && job ? { ...g, text: job } : g))),
        ...own,
      ].slice(0, 8);
      for (const g of s.goals)
        if (g.check.type === "gain") g.base = heldCount(p, g.check.items);
      s.goalDay = today;
      s.goalFlags = { traded: false, talked: false, visited: [], talkedTo: [] };
    }
    // Inside a building counts as standing at its door, where errand points are.
    const door = p.pos.space === "outside" ? undefined : this.world.place(p.pos.space)?.entrance;
    const at = door ? { ...p, pos: { ...door, space: "outside" } } : p;
    for (const g of s.goals ?? [])
      if (!g.done && goalDone(g, at, s.goalFlags!)) g.done = true;
    return s.goals ?? [];
  }
  private dropSpot(): Position | undefined {
    const p = this.state.player,
      dir = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ][p.direction];
    return [
      dir,
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]
      .map(([x, y]) => ({ ...p.pos, x: p.pos.x + x, y: p.pos.y + y }))
      .find(
        (pos) =>
          !this.blocked(pos.x, pos.y, pos.space) &&
          this.visible(pos) &&
          !this.state.objects.some(
            (o) => !o.carriedBy && distance(o.pos, pos) < 1,
          ) &&
          !this.state.actors.some((a) => distance(a.pos, pos) < 1) &&
          !this.world.places.some(
            (b) =>
              pos.space === "outside" &&
              distance({ ...b.entrance, space: "outside" }, pos) < 1.5,
          ),
      );
  }
  private propOwnership(o: import("./types").WorldObject, action: string) {
    const p = this.state.player;
    if (o.owner === "player" || o.owner === p.id || (!o.owner && action !== "strike")) return;
    // Smashing things inside an occupied home is a break-in however the door was opened.
    const home = (action === "break" || action === "topple") && p.pos.space !== "outside" ? this.world.place(p.pos.space) : undefined;
    if (home && this.state.households?.some((h) => h.residence === home.id && h.id !== p.householdId))
      this.breakIn(home, `Saw player smash things in ${home.name.toLowerCase()} with an axe`, "smashed things in");
    const memory = `property:${o.id}`;
    if (p.memories.includes(memory)) return;
    p.memories.push(memory);
    this.offend({
      owner: o.owner,
      at: o.pos,
      cost: (theirs) => o.owner ? (theirs ? 8 : 4) : 1,
      memory: () => `Saw player ${action} ${o.id}`,
      story: { act: ({ break: "smashed", topple: "knocked over", "pick up": "made off with" } as Record<string, string>)[action] ?? action, object: o.name.toLowerCase() },
      text: (w) => `${w.name} saw you ${action} ${o.name.toLowerCase()}.`,
    });
  }
  /** People near enough, and with a clear enough view, to have seen what the
   * player just did. */
  witnesses(radius = 7, at = this.state.player.pos) {
    return this.state.actors.filter(
      (a) =>
        a.kind === "human" && !a.dead &&
        a.pos.space === at.space && !this.world.dormant?.(a.id) &&
        distance(a.pos, at) <= radius &&
        this.visibleFrom(a.pos, at),
    );
  }
  /** The one place a person's trust in the player changes. How they take it
   * shows on them: losing trust angers, a real gain warms, an ordinary
   * friendly exchange is a nod. */
  regard(a: Actor, delta: number, cue?: CueKind, bystander = false) {
    if (!delta) return;
    updateRelationships(this.state, a);
    a.trust += delta;
    updateRelationships(this.state, a);
    if (delta < 0) a.wronged = this.state.clock;
    if (delta <= -2 && a.terror?.fight && a.terror.cause === "anger")
      a.terror.strikeAfter = Math.min(a.terror.strikeAfter ?? Infinity, this.state.clock + 12);
    else if (delta > 0 && a.terror?.cause === "anger" && a.trust > -3) {
      delete a.terror;
      a.offRoutine = false;
      this.event(`${a.name} lowers their fists.`, "social");
    }
    // Someone who only watched needs to have already disliked the player to wade in.
    else if (delta < 0 && a.trust <= (bystander ? -6 : -3) && (delta <= -3 || a.trust <= (bystander ? -8 : -5))) this.retaliate(a);
    const t = this.today().trust;
    t[a.id] = (t[a.id] ?? 0) + delta;
    this.cue(a.id, cue ?? regardCue(delta, a.trust), this.state.player.pos);
  }
  /** Something done in front of people that they hold against the player.
   * Whoever it belonged to minds most; the rest are startled by it. */
  private offend(o: {
    owner?: string;
    radius?: number;
    at?: Position;
    cost: (theirs: boolean) => number;
    memory: (theirs: boolean) => string;
    /** What was done, for retelling: "smashed" and "cooking pot", the owner being whose. */
    story: { act: string; object?: string };
    text: (witness: Actor, theirs: boolean) => string;
    /** Named when the owner should find out later if none of theirs saw. */
    lost?: { what: string; pos: Position };
  }) {
    let seen = false, caught = false;
    for (const w of this.witnesses(o.radius ?? 15, o.at)) {
      const theirs = this.minds(w, o.owner);
      seen ||= theirs;
      if (o.cost(theirs) <= 0) continue;
      if (!caught) this.cue("player", "abashed", w.pos);
      caught = true;
      this.witnessReaction(w, o.memory(theirs), o.cost(theirs));
      this.regard(w, -o.cost(theirs), theirs || !o.owner ? "anger" : "alarm", !theirs);
      if (o.cost(theirs) >= 3) this.provoke(w, `${o.story.act} ${o.story.object ?? "property"}`);
      w.memories.push(o.memory(theirs));
      hear(w, { ...o.story, victim: o.owner, tone: -o.cost(theirs), at: this.state.clock, hops: 0 });
      if (theirs && o.cost(true) >= 8 && random(this.state.manifest.seed, "complain", w.id, this.state.clock) < 0.5)
        this.complain(w, { ...o.story, victim: o.owner, tone: -o.cost(true), at: this.state.clock, hops: 0 });
      this.event(o.text(w, theirs), "social");
    }
    if (seen || !o.owner || !o.lost) return;
    const p = this.state.player;
    // Anyone about, seeing or not, is someone who can say the player was there.
    const suspect = this.state.actors.some(
      (a) => a.kind === "human" && distance(a.pos, p.pos) < 25,
    );
    (this.state.losses ??= []).push({
      owner: o.owner,
      ...o.lost,
      pos: copy(o.lost.pos),
      clock: this.state.clock,
      suspect,
    });
  }
  witnessedOffense?: { id: string; at: number; situation: string; severity: number };
  private witnessReaction(w: Actor, what: string, severity: number) {
    if (this.fighting()) {
      if (w.terror?.fight) this.shout(w);
      else this.shout(w, w.terror ? "Help! Somebody help!" : "Stop it! Stop!");
      return;
    }
    const pending = this.witnessedOffense;
    if (pending && this.state.clock - pending.at < 10 && pending.severity > severity) return;
    this.witnessedOffense = {
      id: w.id, at: this.state.clock, severity,
      situation: `Just now: ${what}. You witnessed this yourself. React immediately to the player, in character. Let fear, anger, concern for the victim, ownership and your temperament shape your response. Demand they stop, protect what matters, call for help or back away as appropriate. Ordinary work and lawful hunting need not cause outrage. Do not greet them or continue casual small talk. Describe only your own reaction; do not invent injuries, punishment or actions by other people.`,
    };
  }
  /** A household member who comes near a loss finds it, and holds it against
   * the player if anyone had seen them about. */
  private discover(a: Actor) {
    const losses = this.state.losses;
    if (!losses?.length || a.pos.space !== "outside") return;
    for (let i = losses.length - 1; i >= 0; i--) {
      const l = losses[i];
      if (distance(a.pos, l.pos) > 6 || !this.minds(a, l.owner)) continue;
      losses.splice(i, 1);
      const h = this.household(a.householdId);
      if (h) {
        (h.history ??= []).push({
          year: this.state.manifest.setting?.year ?? 0,
          kind: "robbed",
        });
        h.fortune = Math.max(0.02, (h.fortune ?? 0.5) - 0.03);
      }
      if (!l.suspect) {
        a.memories.push(`Found ${l.what} gone, and no idea who took it`);
        continue;
      }
      a.memories.push(`Found ${l.what} gone; the player was seen about`);
      this.regard(a, -3, "anger");
      this.complain(a, { act: "stole from", object: "household", victim: a.id, tone: -6, at: this.state.clock, hops: 0 });
      this.event(
        `${a.name} has found ${l.what} gone, and has heard you were about.`,
        "social",
      );
    }
  }
  /** Asks the renderer to act something out. Cosmetic: nothing reads it back. */
  /** People talking or handing something over look at each other. */
  private faceEachOther(a: Actor) {
    const p = this.state.player;
    p.direction = this.directionTo(p.pos, a.pos);
    a.direction = this.directionTo(a.pos, p.pos);
    delete p.facing;
    delete a.facing;
  }
  cue(who: string, cue: CueKind, toward?: Point) {
    this.signal({
      kind: "cue",
      who,
      cue,
      toward: toward && { x: toward.x, y: toward.y },
    });
  }
  rng(purpose: string) {
    return random(
      this.state.manifest.seed,
      "simulation",
      purpose,
      this.state.randomCounter++,
    );
  }
  event(text: string, kind: GameEvent["kind"] = "action", pos?: Position, interaction?: GameEvent["interaction"]) {
    const e = {
      ...(interaction && { interaction }),
      id: (this.state.events.at(-1)?.id ?? 0) + 1,
      time: this.state.clock,
      text,
      kind,
      pos: pos ? copy(pos) : undefined,
    };
    this.state.events.push(e);
    if (this.state.events.length > 160) this.state.events.shift();
    return e;
  }
  private rememberExchange(a: Actor, text: string, interaction: NonNullable<GameEvent["interaction"]>) {
    const events = (a.encounters ??= []);
    events.push(this.event(text, "social", a.pos, interaction));
    if (events.length > 4) events.shift();
  }
  private tickObstacles?: Map<string, typeof this.state.objects>;
  private actorsAt?: Map<string, Actor[]>;
  private actorCell?: Map<string, string>;
  private actorsById?: Map<string, Actor>;
  private objectsById?: Map<string, WorldObject>;
  private householdsById?: Map<string, Household>;
  private loads?: ReturnType<typeof carryKit>;
  gatheringBasket() { return (this.loads ??= carryKit(this.world.pack)).basket; }
  fieldLoad(job?: FieldJob) {
    if (job === "prepare" || job === "bank") return (this.loads ??= carryKit(this.world.pack)).tool;
    if (job === "water") return (this.loads ??= carryKit(this.world.pack)).vessel;
  }
  private resourceObjects?: WorldObject[];
  private terrainCollision = new Map<string, boolean>();
  private folkHost: FolkHost = {
    state: undefined as never,
    world: undefined as never,
    event: (text, kind, at) => this.event(text, kind, at),
    advance: (seconds) => this.advance(seconds),
    hurt: (damage, cause, injury) => this.hurt(damage, cause, injury),
    join: (a) => {
      if (!this.state.actors.includes(a)) this.state.actors.push(a);
      this.actorsById?.set(a.id, a);
      this.syncActor(a);
    },
    part: (id) => {
      this.state.actors = this.state.actors.filter((a) => a.id !== id);
      this.actorsById?.delete(id);
    },
    itemName: (id) => this.item(id)?.name ?? id,
    value: (id) => this.item(id)?.value ?? 0,
    edible: (id) => !!this.item(id)?.edible,
    coined: () => this.coined(),
    provoke: (a, fight) => {
      const clock = this.state.clock;
      a.terror = { until: clock + 600, place: a.pos.space, fight, strikeAfter: clock + (fight ? 6 : 0), cause: fight ? "assault" : "fright" };
      a.offRoutine = true;
      if (fight) this.combatUntil = Math.max(this.combatUntil, clock + 600);
    },
    remember: (line) => {
      const s = this.state;
      (s.record ??= []).push({ day: this.trade()?.day ?? Math.floor(s.clock / 86400), clock: s.clock, card: "underground", choice: 0, line });
    },
  };
  private get folk() {
    this.folkHost.state = this.state;
    this.folkHost.world = this.world;
    return this.folkHost;
  }
  private complexHost: ComplexHost = {
    state: undefined as never,
    world: undefined as never,
    event: (text, kind, at) => this.event(text, kind, at),
    advance: (seconds) => this.advance(seconds),
    hurt: (damage, cause, injury) => this.hurt(damage, cause, injury),
    cue: (who, kind, toward) => this.cue(who, kind, toward),
    say: (who, text) => this.signal({ kind: "say", who, text }),
    itemName: (id) => this.item(id)?.name ?? id,
    interior: (space) => this.interiorOf(space),
    unblock: (space, x, y) => void this.terrainCollision.delete(`${space}:${x},${y}`),
    rain: () => {
      const setting = this.world.pack.setting;
      return weatherAt(skySeed(this.state.manifest), setting?.climate ?? "temperate", setting?.season ?? "spring", this.state.clock).rain;
    },
    folk: undefined as never,
    busy: () => !!this.working,
    remember: (line) => {
      const s = this.state, t = this.trade(), work = s.economy?.work;
      if (work && t && work.day === t.day) work.lines = [...(work.lines ?? []), line];
      (s.record ??= []).push({ day: t?.day ?? Math.floor(s.clock / 86400), clock: s.clock, card: "mine-accident", choice: 0, line });
    },
    caveSites: new Map(),
    caveLevels: new Map(),
    sewerSites: new Map(),
    sewerLevels: new Map(),
    areas: new Map(),
  };
  private get complex() {
    this.complexHost.state = this.state;
    this.complexHost.world = this.world;
    this.complexHost.folk = this.folk;
    return this.complexHost;
  }
  private shipHost: ShipHost = {
    state: undefined as never,
    world: undefined as never,
    event: (text, kind, at) => this.event(text, kind, at),
    advance: (seconds) => this.advance(seconds),
    folk: undefined as never,
    levels: new Map(),
  };
  private get ships() {
    this.shipHost.state = this.state;
    this.shipHost.world = this.world;
    this.shipHost.folk = this.folk;
    return this.shipHost;
  }
  /** The deck a space is, aboard the ship a life began on. */
  shipOf(space: string) {
    return space.startsWith("ship:") ? shipLevelOf(this.ships, space)?.level : undefined;
  }
  shipLook() {
    return voyageLook(this.ships);
  }
  shipVerb() {
    return this.state.voyage ? shipVerb(this.ships) : undefined;
  }
  /** The sewer level a space is, if it is one. */
  sewerOf(space: string) {
    return /^(sewer|mine|catacomb):/.test(space) ? sewerLevelOf(this.complex, space)?.level : undefined;
  }
  /** Cells of a tunnel level no one can stand in: solid finds and fallen roof. */
  sewerSolid(space: string): ReadonlySet<number> {
    return sewerLevelOf(this.complex, space)?.solid ?? new Set();
  }
  /** Put a new player down the nearest mine, sewer or cave: a start that
   * asked to begin underground. Stays in the open when there is none near. */
  /** Begins the life in the room the brief names, with its people already sitting round. */
  startMoment(m: NonNullable<StartBrief["moment"]>) {
    const s = this.state, p = s.player;
    if (m.hour !== undefined) {
      s.clock = Math.floor(s.clock / 86400) * 86400 + m.hour * 3600;
      for (const e of s.events) e.time = s.clock;
    }
    // A village with no such building holds it at the player's house.
    const home = this.world.place(this.household(p.householdId)?.residence ?? "");
    if (!this.startIn(m.where) && m.where !== "outside" && home && this.interiorOf(home.id)) p.pos = this.indoorSpot(p, home.id);
    const until = s.clock + 3 * 3600, { x, y, space } = p.pos, walk = this.interiorOf(space)?.walk;
    // Standing close round the player, nearest places first.
    const round = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 1], [-2, 1], [2, -1], [-2, -1]]
      .map(([dx, dy]) => ({ x: x + dx, y: y + dy, space }))
      .filter((c) => (!walk || walk.has(`${c.x},${c.y}`)) && !this.blocked(c.x, c.y, space));
    for (const a of m.with.flatMap((name) => s.actors.find((a) => a.name === name && !a.dead) ?? [])) {
      const to = round.shift();
      if (!to) break;
      this.moveActor(a, to);
      a.errand = { to: copy(to), label: m.doing, until, face: { x, y } };
      a.activity = m.doing;
      a.offRoutine = true;
      this.routes.delete(a.id);
    }
    p.activity = m.doing;
  }
  /** Puts the player inside the nearest building of a kind, if the map has one. */
  startIn(where: (typeof momentRooms)[number]) {
    const p = this.state.player, d = (b: Place) => distance({ ...doorApproach(b), space: "outside" }, p.pos), kind = MOMENT_ROOMS[where];
    if (where === "theatre") return this.startInTheatre();
    const place = kind && this.world.places.filter((b) => kind.test(b.claim) && this.interiorOf(b.id)).sort((a, b) => d(a) - d(b))[0];
    if (place) {
      const room = this.interiorOf(place.id);
      const asked = this.world.pack.setting?.venueRoom;
      const wing = asked && room?.rooms.find((r) => r.label === asked);
      if (room && wing) {
        const tx = wing.label === "Overlook Hedge Maze" ? wing.x + ROOM_ORIGIN + 15 : wing.x + ROOM_ORIGIN + Math.floor(wing.w / 2);
        const ty = wing.label === "Overlook Hedge Maze" ? wing.y + ROOM_ORIGIN + 15 : wing.y + ROOM_ORIGIN + Math.floor(wing.d / 2) + 1;
        const spot = [...room.walk].map((k) => k.split(",").map(Number))
          .filter(([x, y]) => roomAt(room, x, y) === wing && !(x === room.exit.x && y === room.exit.y))
          .sort(([x, y], [u, v]) => Math.hypot(x - tx, y - ty) - Math.hypot(u - tx, v - ty))[0];
        p.pos = spot ? { x: spot[0], y: spot[1], space: place.id } : this.indoorSpot(p, place.id);
        p.direction = wing.label === "Overlook Hedge Maze" ? 0 : 2;
      } else {
        p.pos = this.indoorSpot(p, place.id);
      }
    }
    return !!place;
  }
  private startInTheatre(): boolean {
    const p = this.state.player, s = this.world.pack.setting;
    const d = (b: Place) => distance({ ...doorApproach(b), space: "outside" }, p.pos);
    const wantProfile = s?.venue ? theatres.find((t) => t.id === s.venue) : undefined;
    const isCinemaSprite = (b: Place) => /^(mod-theatre-\d|theatre-picture-house)/.test(b.sprite ?? "");
    const matchesWant = (b: Place) => {
      if (!wantProfile) return MOMENT_ROOMS.theatre!.test(b.claim) || isCinemaSprite(b);
      if (wantProfile.uses?.some((u) => b.claim === `venue-${u}`)) return true;
      return wantProfile.uses?.includes("venue.cinema") && isCinemaSprite(b);
    };
    let place = this.world.places.filter((b) => matchesWant(b) && this.interiorOf(b.id)).sort((a, b) => d(a) - d(b))[0];
    if (!place) {
      const fallback =
        this.world.places.filter((b) => !b.claim.startsWith("religious-") && b.access === "public").sort((a, b) => d(a) - d(b))[0]
        ?? this.world.places.filter((b) => !b.claim.startsWith("religious-")).sort((a, b) => d(a) - d(b))[0]
        ?? this.world.places[0];
      if (!fallback) return false;
      const profile = wantProfile ?? theatres.find((t) => t.id === ((s?.year ?? 1900) >= 1910 ? "cinema" : "proscenium-playhouse"))!;
      fallback.claim = `venue-${profile.uses?.[0] ?? "venue.playhouse"}`;
      fallback.access = "public";
      fallback.name = profile.label;
      this.forcedProfiles.set(fallback.id, profile);
      this.interiors.delete(fallback.id);
      place = fallback;
    } else if (wantProfile) {
      // Ensure the matched building builds the exact requested era/venue profile.
      this.forcedProfiles.set(place.id, wantProfile);
      this.interiors.delete(place.id);
    }
    const room = this.interiorOf(place.id);
    if (!room) return false;

    const spec = decodeTheatreRoom(s?.venueRoom);
    let targetRoomIdx = room.props.find((q) => q.kind === "altar")?.room ?? 0;
    if (spec.film) {
      const f = filmById(spec.film);
      const screenIdx = room.plan.rooms.findIndex((r) => r.styles.altar?.startsWith("stage-cinema"));
      if (f && screenIdx >= 0) {
        room.plan.rooms[screenIdx].film = f.id;
        (room.films ??= {})[screenIdx] = f;
        targetRoomIdx = screenIdx;
      }
    }
    if (spec.play) {
      const pl = playById(spec.play);
      if (pl) room.play = pl;
    }

    // Set clock to prime showtime so audiences, staff, films, and stage actors are live.
    const showHour = room.regulars ? Math.min(room.regulars.hours[1] - 1, room.regulars.hours[0] + 1) : 20;
    this.state.clock = Math.floor(this.state.clock / 86400) * 86400 + showHour * 3600;
    for (const ev of this.state.events) ev.time = this.state.clock;

    p.pos = { ...room.entry, space: place.id };
    this.staffed = undefined;
    this.perfBeat = undefined;
    this.indoorStaff();

    const hallRoom = room.rooms[targetRoomIdx];
    const film = room.films?.[targetRoomIdx];
    const play = room.play;
    const occupied = (x: number, y: number) =>
      this.state.actors.some((a) => a.pos.space === place!.id && a.pos.x === x && a.pos.y === y);

    if (spec.mode === "stage") {
      const stage = room.props.find((q) => q.kind === "altar" && (q.room ?? 0) === targetRoomIdx) ?? room.props.find((q) => q.kind === "altar");
      const deck = room.stage;
      const tx = deck ? Math.floor((deck.x0 + deck.x1) / 2) : stage ? stage.x + ROOM_ORIGIN + Math.floor(stage.w / 2) : room.entry.x;
      const ty = deck ? deck.y : stage ? stage.y + ROOM_ORIGIN + Math.max(1, stage.d) : room.entry.y;
      const onDeck = deck
        ? Array.from({ length: deck.x1 - deck.x0 + 1 }, (_, i) => [deck.x0 + i, deck.y] as [number, number])
            .filter(([x, y]) => !occupied(x, y))
            .sort(([x], [u]) => Math.abs(x - tx) - Math.abs(u - tx))[0]
        : undefined;
      const spot = onDeck ?? [...room.walk].map((k) => k.split(",").map(Number))
        .filter(([x, y]) => (!hallRoom || roomAt(room, x, y) === hallRoom) && !occupied(x, y))
        .sort(([x, y], [u, v]) => Math.hypot(x - tx, (y - ty) * 2) - Math.hypot(u - tx, (v - ty) * 2))[0];
      p.pos = spot ? { x: spot[0], y: spot[1], space: place.id } : { ...room.entry, space: place.id };
      p.direction = 2;
      p.activity = play ? `On stage for "${play.title}"` : film?.benshi ? `Narrating "${film.title}"` : "On stage";
      this.event(play ? `You step into the footlights for "${play.title}" (${billingOf(play)}).` : film ? `You take your place beside the screen for "${film.title}" (${billingOf(film)}).` : "You step onto the stage.");
    } else if (spec.mode === "foyer") {
      const work = s?.brief?.work;
      const counter = (work === "ticket-taker" || work === "concession-seller") ? room.work.find((w) => !occupied(w.x, w.y)) : undefined;
      if (counter) {
        p.pos = { x: counter.x, y: counter.y, space: place.id };
        p.direction = counter.facing;
        this.indoorUses.set("player", { ...counter, role: "work", space: place.id });
      } else {
        p.pos = { ...room.entry, space: place.id };
        p.direction = 0;
      }
      p.activity = `On duty at ${place.name}`;
      this.event(film ? `Evening showtime at ${place.name}. Now playing: "${film.title}" (${billingOf(film)}).` : play ? `Curtain time at ${place.name}. Tonight's bill: "${play.title}" (${billingOf(play)}).` : `You are on duty at ${place.name}.`);
    } else {
      // Audience start: settle into a central open seat facing the screen or stage (or stand in a pit like the Globe).
      const cx = hallRoom ? hallRoom.x + ROOM_ORIGIN + Math.floor(hallRoom.w / 2) : room.entry.x;
      const cy = hallRoom ? hallRoom.y + ROOM_ORIGIN + Math.floor(hallRoom.d * 0.6) : room.entry.y;
      const adjWalk = (sx: number, sy: number) =>
        [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => ({ x: sx + dx, y: sy + dy })).find((q) => room.walk.has(`${q.x},${q.y}`) && !occupied(q.x, q.y));
      const seat = room.seats
        .filter((st) => st.on && (st.kind === "pew" || st.kind === "cushions") && (!hallRoom || roomAt(room, st.x, st.y) === hallRoom) && !occupied(st.x, st.y) && adjWalk(st.x, st.y))
        .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0];
      if (seat) {
        const from = adjWalk(seat.x, seat.y)!;
        p.pos = { x: seat.x, y: seat.y, space: place.id };
        p.direction = seat.facing;
        delete p.facing;
        p.seated = { on: `room-seat:${seat.x},${seat.y}`, pose: seat.on === "floor" ? "sit" : "sit-seat", from };
        this.indoorUses.set("player", { ...seat, role: "seat", space: place.id });
      } else {
        const spot = [...room.walk].map((k) => k.split(",").map(Number))
          .filter(([x, y]) => (!hallRoom || roomAt(room, x, y) === hallRoom) && !occupied(x, y))
          .sort(([x, y], [u, v]) => Math.hypot(x - cx, y - cy) - Math.hypot(u - cx, v - cy))[0];
        p.pos = spot ? { x: spot[0], y: spot[1], space: place.id } : { ...room.entry, space: place.id };
        p.direction = 0;
      }
      p.activity = film ? `Watching "${film.title}"` : play ? `Watching "${play.title}"` : "Watching the performance";
      this.event(
        film
          ? `The house lights dim. Now playing: "${film.title}" (${billingOf(film)}).`
          : play
            ? `The curtain rises on "${play.title}" (${billingOf(play)}).`
            : `You take your place for the show at ${place.name}.`,
      );
    }
    this.tickPerformance();
    return true;
  }
  /** Haul the player into the local prison on a magistrate's charge (e.g. hostile speech to a guard or noble). */
  arrest(charge: string, days = 7, by?: Actor): boolean {
    if (this.state.complex?.kind === "prison") return false;
    const s = this.world.pack.setting;
    const style = (s && prisonAt(s.lon, s.lat, s.year, s.culture)) ?? prisonStyles[0];
    const p = this.state.player;
    if (!style || p.afloat || p.drivingVehicle) return false;
    const indoors = p.pos.space !== "outside" ? this.world.place(p.pos.space) : undefined;
    const out = this.state.complex && "out" in this.state.complex ? { ...this.state.complex.out } : indoors ? doorApproach(indoors) : { x: p.pos.x, y: p.pos.y };
    if (by) {
      this.cue(by.id, "shove", p.pos);
      this.signal({ kind: "say", who: by.id, text: "Grab them! Lock them up!" });
    }
    if (p.riding) {
      if (p.riding.cycle) this.parkCycle(p.riding, out);
      else this.restoreMount(p.riding, out);
      delete p.riding;
    }
    delete p.perch;
    for (const a of [...this.state.actors]) if (a.underground) this.complex.folk.part(a.id);
    prisonEnter(this.complex, style, { kind: "fixed", daysLeft: days, charge }, out);
    return true;
  }
  /** Serve out a short prison sentence (<= 365 days) and step back outside. */
  serveSentence(): boolean {
    return prisonServe(this.complex);
  }
  startBelow(where: NonNullable<WorldSetting["below"]>) {
    const p = this.state.player.pos, d = (q: Point) => Math.hypot(q.x - p.x, q.y - p.y);
    if (where === "ship") return void shipStart(this.ships);
    // The life begins already down there: the climb takes none of the day.
    const host = { ...this.complex, advance() {} };
    if (where === "prison") {
      const s = this.world.pack.setting;
      const role = s?.role ?? "";
      const style = (s && (prisonAt(s.lon, s.lat, s.year, s.culture) ?? prisonFromPrompt(role))) ?? prisonStyles[0];
      const sentence = /\b(life|lifer|political|forgotten|decades)\b/i.test(role)
        ? { kind: "life" as const, daysLeft: 9999, charge: "held at the crown's pleasure" }
        : /\bdebtor\b/i.test(role)
          ? { kind: "debt" as const, daysLeft: 730, debtOwed: 18, charge: "unpaid debt" }
          : /\b(convict|felon)\b/i.test(role)
            ? { kind: "fixed" as const, daysLeft: 365 * 5, charge: "sentenced to five years' hard labour" }
            : { kind: "fixed" as const, daysLeft: 90, charge: "held on magistrate's warrant" };
      prisonEnter(host, style, sentence);
      return;
    }
    if (where === "fair") {
      const s = this.world.pack.setting;
      let fair = s && ((s.venue ? fairById(s.venue) : undefined) ?? fairAt(s.lon, s.lat, s.year));
      let out: Point | undefined;
      if (fair?.market) {
        const placed =
          this.world.places.find((b) => b.venueRoom && fairById(b.venueRoom.venue)?.market === fair!.market) ??
          this.world.places.find((b) => b.venueRoom && fairById(b.venueRoom.venue)?.market);
        if (placed?.venueRoom) {
          fair = fairById(placed.venueRoom.venue) ?? fair;
          out = doorApproach(placed);
        }
      }
      const room = s?.venueRoom && fair?.areas.some((a) => a.id === s.venueRoom) ? s.venueRoom : fair?.entry;
      if (fair) fairEnter(host, fair, true, room, out);
      return;
    }
    if (where === "tomb") {
      const mouth = [...tombMouthsNear(this.world, p, 96)].sort((a, b) => d(a) - d(b))[0];
      if (mouth) this.state.player.pos = { x: mouth.x, y: mouth.y, space: "outside" };
      const s = this.world.pack.setting, style = (s?.venue && tombStyle(s.venue)) || mouth?.style || (s && tombAt(s.lon, s.lat, s.year));
      if (style) tombEnter(host, style);
      return;
    }
    if (where === "catacomb") return void catacombEnter(host, p);
    if (where === "mine") {
      const b = this.world.places.filter((b) => b.institution === "mine").sort((a, b) => d(doorApproach(a)) - d(doorApproach(b)))[0];
      if (b) mineEnter(host, b);
      return;
    }
    if (where === "cave") {
      const mouth = [...caveMouthsNear(this.world, p, 96)].sort((a, b) => d(a) - d(b))[0];
      if (mouth) caveAct(host, `cave-mouth:${mouth.x},${mouth.y}`);
      return;
    }
    for (let r = 0; r < 80; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !lidAt(this.world, p.x + dx, p.y + dy)) continue;
          const id = `sewer-lid:${p.x + dx},${p.y + dy}`;
          sewerAct(host, id);
          sewerAct(host, id);
          if (this.state.complex) return;
        }
  }
  /** What the action key does at a cave mouth, manhole or mine door, or beside something below. */
  churchBelow(space: string) {
    return churchBelow(this.complex, space);
  }
  catacombStairs() {
    return catacombStairs(this.complex);
  }
  /** Now and then, and daily for the people whose work is there, an errand down
   * into the crypt or catacombs under the nearest church, or to a tomb in the cliffs. */
  private belowErrand(day: number): DailyGoal | undefined {
    const p = this.state.player, role = p.role.toLowerCase(), d = (q: Point) => Math.hypot(q.x - p.pos.x, q.y - p.pos.y);
    const keen = /sexton|fossor|pilgrim|relic|archaeolog|priest|monk|nun|canon|chaplain|deacon|gravedigger/.test(role);
    if (/tomb robber/.test(role)) {
      const mouth = [...tombMouthsNear(this.world, p.pos, 96)].sort((a, b) => d(a) - d(b))[0];
      return mouth && { id: "below", slot: "own", text: "Find a way into the tombs cut in the cliffs.", check: { type: "reach", x: mouth.x, y: mouth.y } };
    }
    if (!keen && random(this.state.manifest.seed, "below-errand", day) > 0.2) return undefined;
    let b: Place | undefined, below: ReturnType<typeof churchBelow>;
    for (const c of this.world.places.filter((c) => d(c.entrance) < 90 && /^religious-/.test(c.claim)).sort((x, y) => d(x.entrance) - d(y.entrance)))
      if ((below = churchBelow(this.complex, c.id))) {
        b = c;
        break;
      }
    if (!b || !below) {
      const stair = catacombStairs(this.complex).sort((x, y) => d(x) - d(y))[0];
      if (!stair || d(stair) > 120) return undefined;
      const text = /fossor/.test(role) ? "Cut a new grave in the catacombs under the burial ground." : /relic|archaeolog/.test(role) ? "Search the catacombs under the burial ground." : keen ? "Pray at the martyrs' graves in the catacombs." : "Take a lamp and food to the family grave in the catacombs.";
      return { id: "below", slot: "own", text, check: { type: "reach", x: stair.x, y: stair.y } };
    }
    const name = b.name;
    const text = below.kind === "catacomb"
      ? /fossor/.test(role) ? `Cut a new grave in the galleries under ${name}.` : /relic|archaeolog/.test(role) ? `Search the catacombs under ${name}.` : /pilgrim|priest|monk|nun|deacon/.test(role) ? `Pray at the martyrs' graves in the catacombs under ${name}.` : `Light a lamp at the family grave in the catacombs under ${name}.`
      : /sexton/.test(role) ? `Trim the candles in the crypt under ${name}.` : keen ? `Pray at the saint's tomb in the crypt of ${name}.` : `Light a candle at the saint's tomb in the crypt of ${name}.`;
    return { id: "below", slot: "own", text, check: { type: "reach", x: b.entrance.x, y: b.entrance.y } };
  }
  complexVerb() {
    return complexVerb(this.complex);
  }
  /** The cave level a space is, if it is one. */
  caveOf(space: string) {
    return space.startsWith("cave:") ? caveLevelOf(this.complex, space)?.level : undefined;
  }
  /** The area of a fair or a tomb a space is, if it is one. */
  areaOf(space: string) {
    return walkedArea(this.complex, space);
  }
  /** The map of the fair or tomb the player is in, as far as they have walked it. */
  complexMap() {
    return complexMap(this.complex);
  }
  private interiors = new Map<string, InteriorLayout | null>();
  private forcedProfiles = new Map<string, InteriorProfile>();
  private wallIndex?: {
    cells: Set<string>;
    fences: Set<string>;
    walk: Map<string, WallWalk>;
    stairs: Map<string, { step: number; onto?: Point }>;
    gates: Map<string, { id: string; dx: number; dy: number; toll: boolean }>;
  };
  private wallIndexFor = -1;
  private walls() {
    const all = this.world.enclosures ?? [];
    if (this.wallIndex && this.wallIndexFor === all.length) return this.wallIndex;
    const cells = new Set<string>();
    const fences = new Set<string>();
    const walk = new Map<string, WallWalk>();
    const stairs = new Map<string, { step: number; onto?: Point }>();
    // The road through each town gate, and which way along it is into town.
    const gates = new Map<string, { id: string; dx: number; dy: number; toll: boolean }>();
    const corners: Record<string, WallWalk["corner"]> = { "9": "nw", "3": "ne", "6": "se", "12": "sw" };
    for (const e of all)
      for (const { x, y, frame } of e.parts ?? []) {
        const k = `${x},${y}`;
        let m: RegExpMatchArray | null;
        if ((m = frame.match(/^wall-[a-z]+-(\d+)(d?)-\d$/))) {
          cells.add(k);
          walk.set(k, m[2] ? { kind: "wall", corner: corners[m[1]] } : { kind: "wall" });
        } else if (frame.startsWith("tower-")) walk.set(k, { kind: "tower" });
        else if (frame.startsWith("gate-")) continue;
        else if ((m = frame.match(/^stair-[a-z]+-[a-z]+-(\d)([new]?)$/))) {
          const onto = m[2] && { x: x + (m[2] === "e" ? 1 : m[2] === "w" ? -1 : 0), y: y - (m[2] === "n" ? 1 : 0) };
          stairs.set(k, { step: Number(m[1]), ...(onto ? { onto } : {}) });
        } else {
          // Field walls, hedges and pens: anything else an enclosure is made of.
          cells.add(k);
          if (frame.includes("fence")) fences.add(k);
          if (!walk.has(k)) walk.set(k, { kind: "wall", low: true });
        }
      }
    for (const e of all)
      for (const [i, gate] of (e.gates ?? []).entries()) {
        const entry = { id: `${e.x},${e.y}:${i}`, toll: !e.precinct, dx: -gate.outward.x, dy: -gate.outward.y };
        for (const q of gate.opening) {
          gates.set(`${q.x},${q.y}`, entry);
          if (gate.covered) walk.set(`${q.x},${q.y}`, { kind: "gate" });
        }
        if (gate.covered)
          for (const q of gate.jambs) walk.set(`${q.x},${q.y}`, { kind: "gate" });
      }
    this.wallIndexFor = all.length;
    return (this.wallIndex = { cells, fences, walk, stairs, gates });
  }
  /** A cell belonging to an enclosure circuit: a wall you can stand on, as
   * opposed to a building footprint or a tree. A gate's span is not one: the
   * road runs under it. */
  wallAt(x: number, y: number, space = this.state.player.pos.space) {
    return space === "outside" && this.walls().cells.has(`${x},${y}`);
  }
  /** A town gate's road at night, for anyone below the wall walk. */
  gateShut(x: number, y: number) {
    return townGateShut(this.state.clock) && this.walls().gates.has(`${x},${y}`);
  }
  /** What the wall walk is at a cell, for someone up on it. */
  walkAt(x: number, y: number): WallWalk | undefined {
    return this.walls().walk.get(`${x},${y}`);
  }
  /** Which step of a flight up the wall a cell is, for anyone on it. */
  stairAt(x: number, y: number) {
    return this.walls().stairs.get(`${x},${y}`);
  }
  /** The gate cell the player is up on, if they are: a span is road for
   * whoever is below it, so being on it takes having walked there. Any other
   * way of reaching the cell leaves this stale, and then they are below. */
  private aloftAt?: string;
  /** How a step from the player's cell meets the wall walk: up a flight onto
   * it, along it, down off it onto the stairs, or off its edge into the air. */
  private wallStep(dx: number, dy: number): "up" | "along" | "down" | "drop" | undefined {
    const p = this.state.player.pos;
    if (p.space !== "outside") return undefined;
    if (dx && dy) return this.onWall() ? "drop" : undefined;
    const to = { x: p.x + dx, y: p.y + dy };
    const onto = this.stairAt(p.x, p.y)?.onto;
    if (!this.onWall())
      return onto && onto.x === to.x && onto.y === to.y && this.walkAt(to.x, to.y) ? "up" : undefined;
    if (this.walkAt(to.x, to.y)) return "along";
    const below = this.stairAt(to.x, to.y)?.onto;
    return below && below.x === p.x && below.y === p.y ? "down" : "drop";
  }
  /** Past the edge of the playable map: map travel's business, not a wall to climb. */
  offMap(x: number, y: number) {
    const size = this.world.pack.setting?.playableMap?.size;
    if (size === undefined || this.state.player.pos.space !== "outside") return false;
    const half = size / 2;
    return x < -half || x >= half || y < -half || y >= half;
  }
  /** Standing on top of a wall, rather than beside it. */
  onWall() {
    const p = this.state.player.pos;
    return this.wallAt(p.x, p.y, p.space) ||
      (p.space === "outside" && this.aloftAt === `${p.x},${p.y}`);
  }
  /** Re-files an actor in actorsAt after any write to a.pos, including ones
   * made by livelihood callbacks the engine does not own. */
  private syncActor(a: Actor) {
    if (!this.actorsAt || !this.actorCell) return;
    const key = `${a.pos.space}:${a.pos.x},${a.pos.y}`;
    const old = this.actorCell.get(a.id);
    if (old === key) return;
    if (old !== undefined) {
      const bucket = this.actorsAt.get(old);
      if (bucket) {
        const i = bucket.indexOf(a);
        if (i >= 0) bucket.splice(i, 1);
      }
    }
    const bucket = this.actorsAt.get(key);
    if (bucket) bucket.push(a);
    else this.actorsAt.set(key, [a]);
    this.actorCell.set(a.id, key);
  }
  private moveActor(a: Actor, pos: Position) {
    a.pos = pos;
    this.syncActor(a);
    if (a.kind === "human" && pos.space === "outside") this.mindSnake(a);
  }
  /** Venomous snakes out in the open, by cell; rebuilt each tick. */
  private snakesAt?: Map<string, { g: FaunaGroup; m: FaunaMember }>;
  /** The nearest snake in sight within `r`. One lying hidden in cover is
   * only found from `close` cells or nearer; route planning never knows it. */
  private snakeNear(x: number, y: number, r: number, close = 1) {
    if (!this.snakesAt) {
      this.snakesAt = new Map();
      for (const g of this.state.fauna ?? [])
        if (faunaCombat(faunaProfile(g.speciesId) ?? ({ id: g.speciesId } as never)).venom)
          for (const m of g.members) this.snakesAt.set(`${m.x},${m.y}`, { g, m });
    }
    if (!this.snakesAt.size) return undefined;
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const s = this.snakesAt.get(`${x + dx},${y + dy}`);
        if (s && (!s.m.hidden || Math.max(Math.abs(dx), Math.abs(dy)) <= close)) return s;
      }
    return undefined;
  }
  /** When each person last saw each snake, `who:group`. Never saved. */
  private snakeSeen = new Map<string, number>();
  /** The player, coming on a snake: a "!" over their head, once a sighting. */
  private snakeWatch() {
    const p = this.state.player;
    if (p.pos.space !== "outside" || p.dead) return;
    const s = this.snakeNear(p.pos.x, p.pos.y, 3);
    const key = s && `player:${s.g.id}`;
    if (!s || (this.snakeSeen.get(key!) ?? -Infinity) > this.state.clock - 300) return;
    this.snakeSeen.set(key!, this.state.clock);
    this.cue("player", "alarm", { x: s.m.x, y: s.m.y });
  }
  /** Someone walking who comes on a snake: they start, cry out and go round.
   * Too close, and it may bite: most often a viper, which gives no warning. */
  private mindSnake(a: Actor) {
    const s = this.snakeNear(a.pos.x, a.pos.y, 2);
    if (!s || a.dead) return;
    const clock = this.state.clock, key = `${a.id}:${s.g.id}`, seed = this.state.manifest.seed;
    const close = Math.max(Math.abs(s.m.x - a.pos.x), Math.abs(s.m.y - a.pos.y)) <= 1;
    if ((this.snakeSeen.get(key) ?? -Infinity) <= clock - 600) {
      this.cue(a.id, "alarm", { x: s.m.x, y: s.m.y });
      if (random(seed, "snake-cry", a.id, clock) < 0.6) this.signal({ kind: "say", who: a.id, text: "Snake!" });
      this.routes.delete(a.id);
    } else if (this.snakeSeen.get(key)! < 0) return;
    this.snakeSeen.set(key, clock);
    if (!close || random(seed, "snake-bite", a.id, s.g.id, clock) >= (/viper|adder/.test(s.g.speciesId) ? 0.35 : 0.1)) return;
    // Bitten once a meeting: marked so a second step past it does not roll again.
    this.snakeSeen.set(key, -clock - 1);
    this.signal({ kind: "say", who: a.id, text: "It bit me!" });
    const ail = this.poison(a, s.g);
    if (distance(a.pos, this.state.player.pos) < 20)
      this.event(`A ${faunaProfile(s.g.speciesId)!.label.toLowerCase()} bites ${a.name}.`, "social");
    if (ail) this.offerCare(ail);
  }
  /** Same-cell test standing in for `actors.some(o => distance(o.pos, p) < 1)`;
   * positions are integer cells, so the two agree. */
  /** Someone in the player's path who will not step aside: anyone but the
   * player's own household, who trade places with them. */
  inPlayerWay(p: Position) {
    const home = this.state.player.householdId;
    return this.state.actors.some((o) =>
      o.pos.space === p.space && o.pos.x === p.x && o.pos.y === p.y &&
      (p.space !== "outside" || this.walkAt(p.x, p.y)?.kind !== "gate" || !!o.watch === this.onWall()) &&
      !(home && o.householdId === home && o.id !== this.conversing));
  }
  actorAt(p: Position, excludeId: string, aloft = false) {
    const occupies = (o: Actor) => o.id !== excludeId &&
      (p.space !== "outside" || !!o.watch === aloft || this.walkAt(p.x, p.y)?.kind !== "gate");
    if (this.actorsAt) return this.actorsAt.get(`${p.space}:${p.x},${p.y}`)?.some(occupies) ?? false;
    return this.state.actors.some(o => o.pos.space === p.space && o.pos.x === p.x && o.pos.y === p.y && occupies(o));
  }
  private reapForHousehold(x: number, y: number) {
    const t = this.trade(), step = t?.process.steps[t.stage];
    if (!t || !step || !["cut", "reap"].includes(step.name) || !this.farming(t) || this.waitingCard()) return false;
    const field = this.world.topography?.(x, y)?.field, parcel = this.farmParcels(t.household)[0];
    if (!field || !parcel || field.parcel !== parcel.id || !this.worksFor(field.owner) ||
        x < parcel.rect.x || y < parcel.rect.y || x >= parcel.rect.x + parcel.rect.w || y >= parcel.rect.y + parcel.rect.h) return false;
    const econ = this.state.economy ??= { hour: Math.floor(this.state.clock / 3600), stock: {}, short: {} };
    if (econ.work?.day !== t.day) econ.work = { day: t.day, stage: t.stage };
    econ.work.harvest = (econ.work.harvest ?? 0) + 1;
    return true;
  }
  private finishReapingStroke() {
    const n = this.state.economy?.work?.harvest ?? 0;
    this.event(`You lay the cut stalks together for the household (${n} patches reaped).`);
    if (n >= 4) for (const _ of this.doWork(false, true)) {}
  }
  /** Take the crop off one cell. Your own ground is work and pays in skill;
   * somebody else's is theft, and the neighbours mind it. */
  private pickCrop(x: number, y: number) {
    const p = this.state.player;
    const field = this.world.topography?.(x, y)?.field;
    if (!field) return;
    const crop = crops[field.crop];
    if (!pickable(crop)) return;
    const edit = this.editAt(x, y);
    edit.picked = this.state.clock;
    this.tilesChanged();
    if (this.reapForHousehold(x, y)) {
      this.grantXp("farming", 6);
      this.advance(this.fieldPace(20));
      this.finishReapingStroke();
      return;
    }
    // A practised hand gets more off the same plant.
    const extra =
      this.rng("harvest") <
      this.skillLevel("farming") * PER_LEVEL.harvestExtra +
        (this.knows("good-seed") ? 0.25 : 0)
        ? 1
        : 0;
    const taken = 1 + extra;
    const plant = this.cropPlant(crop, y);
    const item = plant.yields ?? crop.yields;
    p.inventory[item] = (p.inventory[item] ?? 0) + taken;
    const what = this.lootName(item, taken);
    const picking = plant.name;
    if (this.worksFor(field.owner)) {
      this.grantXp("farming", 8);
      this.event(`You take ${what} off the ${picking.toLowerCase()}.`);
      this.advance(20);
      return;
    }
    this.grantXp("farming", 3);
    this.event(`You take ${what} from a crop that is not yours.`);
    p.memories.push(`theft:crop-${x}-${y}:${item}`);
    // Judged before the clock moves: whoever is standing there now is who
    // saw it, not whoever has wandered past twenty seconds later.
    this.offend({
      owner: field.owner,
      cost: (theirs) => (theirs ? 6 : 3),
      story: { act: "stole from", object: "field" },
      memory: (theirs) =>
        theirs
          ? `Saw player take my crop at ${x},${y}`
          : `Saw player take a neighbour's crop at ${x},${y}`,
      text: (w, theirs) =>
        theirs
          ? `${w.name} catches you taking from their own crop.`
          : `${w.name} sees you taking a crop that is not yours.`,
      lost: {
        what: `the ${picking.toLowerCase()} stripped`,
        pos: { x, y, space: "outside" },
      },
    });
    this.advance(20);
  }
  /** What is growing in a cell: a kitchen garden's bed is a particular
   * vegetable of its place and time, a field is its crop. */
  cropPlant(crop: (typeof crops)[keyof typeof crops], y: number) {
    const setting = this.state.manifest.setting;
    const bed = crop.id === "vegetables" && setting
      ? gardenPlant(setting, this.state.manifest.seed, y)
      : undefined;
    return {
      name: bed?.name ?? crop.plant ?? crop.label,
      latin: bed?.latin ?? crop.latin,
      yields: bed ? vegetableId(bed) : crop.yields,
    };
  }
  /** A swing through standing crops cuts them down; a ripe one is gathered
   * as it falls. Someone else's is a loss they will notice. */
  private cutCrops(hits: Hit[]) {
    const p = this.state.player;
    let cut: { name: string; x: number; y: number; owner?: string } | undefined;
    const got: Record<string, number> = {};
    let household = false;
    for (const h of hits) {
      if (h.solid) continue;
      const { x, y } = h.at;
      const field = this.world.topography?.(x, y)?.field;
      const crop = field && crops[field.crop];
      if (!field || !pickable(crop) || (field.stage !== "green" && field.stage !== "ripe")) continue;
      const edit = this.editAt(x, y);
      if (this.pickedNow(edit)) continue;
      edit.picked = this.state.clock;
      h.damaged = true;
      const plant = this.cropPlant(crop, y);
      if (!cut || (!this.worksFor(field.owner) && this.worksFor(cut.owner)))
        cut = { name: plant.name, x, y, owner: field.owner };
      if (field.stage !== "ripe") continue;
      if (this.reapForHousehold(x, y)) { household = true; continue; }
      const item = plant.yields ?? crop.yields;
      got[item] = (got[item] ?? 0) + 1;
      h.loot = [...(h.loot ?? []), { item, n: 1 }];
    }
    if (!cut) return undefined;
    this.tilesChanged();
    for (const [item, n] of Object.entries(got))
      p.inventory[item] = (p.inventory[item] ?? 0) + n;
    const name = cut.name.toLowerCase();
    if (!this.worksFor(cut.owner)) {
      const at = cut;
      this.offend({
        owner: at.owner,
        cost: (theirs) => (theirs ? 8 : 3),
        story: { act: "cut down", object: name },
        memory: (theirs) =>
          theirs
            ? `Saw player cut down my ${name} at ${at.x},${at.y}`
            : `Saw player cut down a neighbour's ${name} at ${at.x},${at.y}`,
        text: (w, theirs) =>
          theirs
            ? `${w.name} sees you hack down their ${name}.`
            : `${w.name} sees you hack down a crop that is not yours.`,
        lost: { what: `the ${name} cut down`, pos: { x: at.x, y: at.y, space: "outside" } },
      });
    } else this.grantXp("farming", 2);
    if (household) this.finishReapingStroke();
    if (household && !Object.keys(got).length) return `You cut a swathe of ${name} for the household.`;
    const gathered = Object.entries(got).map(([item, n]) => this.lootName(item, n));
    return gathered.length
      ? `You cut down the ${name} and gather ${listing(gathered)}.`
      : `You cut down the ${name}, green as it is.`;
  }
  /** Whether ground held by `owner` is the player's to work: their own, their
   * household's, or nobody's. Anything else is somebody else's crop. */
  private worksFor(owner: string | undefined) {
    return !owner || owner === "player" || this.minds(this.state.player, owner);
  }
  /** Whether a loss falls on this person: they hold the thing, or they share
   * the household that does. A wife minds about her husband's cow. */
  private minds(who: Actor, owner: string | undefined) {
    if (!owner) return false;
    return (
      who.id === owner ||
      !!this.household(who.householdId)?.members.includes(owner)
    );
  }
  /** Whose a thing is, said as a person would: by the household's name. */
  belongsTo(owner: string | undefined) {
    if (!owner) return "";
    if (owner.endsWith("-community")) return "It is shared by the whole settlement.";
    if (this.minds(this.state.player, owner) || owner === "player")
      return "It is your household's.";
    const house = this.state.households?.find((h) => h.members.includes(owner));
    const head = [this.state.player, ...this.state.actors].find(
      (a) => a.id === (house?.members[0] ?? owner),
    );
    return head
      ? `It belongs to ${head.name}'s household.`
      : "It belongs to someone here.";
  }
  private household(id: string | undefined) {
    return this.householdsById
      ? id === undefined
        ? undefined
        : this.householdsById.get(id)
      : this.state.households?.find((h) => h.id === id);
  }
  private object(id: string | undefined) {
    return this.objectsById
      ? id === undefined
        ? undefined
        : this.objectsById.get(id)
      : this.state.objects.find((o) => o.id === id);
  }
  private motorIndex?: { objects: WorldObject[]; size: number; trucks: WorldObject[] };
  private motorVehicles() {
    const objects = this.state.objects;
    if (this.motorIndex?.objects !== objects || this.motorIndex.size !== objects.length)
      this.motorIndex = { objects, size: objects.length, trucks: objects.filter((o) => o.motor) };
    return this.motorIndex.trucks;
  }
  /** Cells under moving traffic, supplied by whoever is running it. Not saved, and absent headless. */
  trafficAt?: (x: number, y: number) => boolean;
  /** Counts horn blasts, for the renderer to sound. Not saved. */
  carHorn = 0;
  private freedCars?: { objects: WorldObject[]; cells: Set<string> };
  /** Ground the plan made solid under a parked car that has since been driven off. */
  private carGone(x: number, y: number) {
    const objects = this.state.objects;
    if (this.freedCars?.objects !== objects) {
      const cells = new Set<string>();
      for (const o of objects) if (o.car?.freed) for (let cy = o.car.freed[1]; cy <= o.car.freed[3]; cy++) for (let cx = o.car.freed[0]; cx <= o.car.freed[2]; cx++) cells.add(`${cx},${cy}`);
      this.freedCars = { objects, cells };
    }
    return this.freedCars.cells.size > 0 && this.freedCars.cells.has(`${x},${y}`);
  }
  /** Cells of driving left in the tank. A car nobody has driven has whatever its owner left in it. */
  carFuel(o: WorldObject) {
    return o.car!.fuel ?? Math.round(carSpec(o.car!.model).range * (0.3 + 0.6 * random(this.state.manifest.seed, "fuel", o.id)));
  }
  /** Petrol pumps within reach of a car's filler. */
  carPump(o: WorldObject) {
    return this.state.objects.find((x) => x.sprite.includes("pump-island") && Math.abs(x.pos.x - o.pos.x) <= 5 && Math.abs(x.pos.y - o.pos.y) <= 4);
  }
  fuelPrice(o: WorldObject) {
    const range = carSpec(o.car!.model).range;
    return Math.ceil((1 - this.carFuel(o) / range) * 6 - 0.05);
  }
  /** Standing beside a car nobody has moved yet. */
  carDoor(o: WorldObject) {
    const r = o.car?.rect, p = this.state.player;
    if (!r || o.motor || p.pos.space !== "outside" || p.perch || p.afloat || p.guidingPlough || p.drivingCart || p.riding) return false;
    return p.pos.x >= r[0] - 1 && p.pos.x <= r[2] + 1 && p.pos.y >= r[1] - 1 && p.pos.y <= r[3] + 1;
  }
  /** Someone else's car is locked: what the player holds that would break its window, "" for a thief who
   * can work the lock quietly, null for no way in, undefined when it is not locked. */
  carBreaker(o: WorldObject) {
    if (!o.car || o.car.yours || o.car.smashed || o.motor) return undefined;
    const p = this.state.player;
    if (p.origin?.livelihood === "car-thief") return "";
    const held = p.held && this.object(p.held), def = held && propDefs[held.prop ?? ""];
    if (held && (def?.strike || def?.tool || !softProp(def))) return held.name.toLowerCase();
    const item = !held && p.heldItem ? this.item(p.heldItem) : undefined;
    return item && heavyItem(item) ? item.name.toLowerCase() : null;
  }
  vehicleCab(o: WorldObject) {
    const m = o.motor,
      p = this.state.player;
    if (!m || p.pos.space !== "outside" || p.held || p.perch || p.afloat || p.guidingPlough || p.drivingCart) return false;
    if (!m.taken) {
      const v = this.world.vehicle?.(o.id);
      if (v?.delivery && deliveryAt(v, this.state.clock - (m.delay ?? 0)).cab) return false;
    }
    if (m.slim !== undefined) return motorBody(o.pos, m).some((c) => Math.max(Math.abs(c.x - p.pos.x), Math.abs(c.y - p.pos.y)) <= 1);
    return [2, -2].some((side) => distance(p.pos, { ...truckOffset(o.pos, m.facing, 2, side), space: "outside" }) <= 1.5);
  }
  private cabExit(o: WorldObject) {
    const slim = o.motor!.slim !== undefined;
    for (const side of slim ? [1, -1, 2, -2] : [2, -2, 3, -3]) {
      const pos = { ...truckOffset(o.pos, o.motor!.facing, slim ? 0 : 2, side), space: "outside" };
      if (
        !this.blocked(pos.x, pos.y, pos.space) &&
        !this.actorAt(pos, "player") &&
        this.world.terrain(pos.x, pos.y) !== "water"
      )
        return pos;
    }
  }
  private driveBlocked(o: WorldObject, dx: number, dy: number, heading?: number) {
    if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.max(Math.abs(dx), Math.abs(dy)) !== 1) return true;
    const f = heading ?? facingFromStep(dx, dy, 0),
      m = o.motor!;
    const clear = (x: number, y: number, face: number) =>
      motorBody({ x, y }, { ...m, facing: face }).every((cell) => {
        const { x, y } = cell;
        return (
          !this.blocked(x, y, "outside", o.id) &&
          this.world.terrain(x, y) !== "water" &&
          !this.actorAt({ ...cell, space: "outside" }, "player")
        );
      });
    const { x, y } = o.pos;
    if (this.world.canCross && !motorBody(o.pos, { ...m, facing: f }).every(cell =>
      this.world.canCross!(cell, {x:cell.x+dx, y:cell.y+dy}))) return true;
    return !clear(x + dx, y + dy, f) || !clear(x, y, f) || !!(dx && dy && (!clear(x + dx, y, f) || !clear(x, y + dy, f)));
  }
  private serviceDelivery(o: WorldObject, v: Vehicle, driver: Actor, clock: number, elapsed: number) {
    const m = o.motor!,
      job = v.delivery!, good=job.good ?? "grain";
    if (m.taken) return;
    if (driver.dead) {
      m.taken = true;
      return;
    }
    const at = deliveryAt(v, clock - (m.delay ?? 0)),
      t = at.truck;
    const occupied =
      t.moving &&
      truckBody(t, t.facing, m.long).some(
        (p) => this.playerOn({ ...p, space: "outside" }) || this.actorAt({ ...p, space: "outside" }, driver.id),
      );
    if (occupied) {
      m.yielding = true;
      m.delay = (m.delay ?? 0) + elapsed;
      return;
    }
    delete m.yielding;
    o.pos = { x: Math.round(t.x), y: Math.round(t.y), space: "outside" };
    m.facing = t.facing;
    o.sprite = o.sprite.replace(/-\d$/, "-" + t.facing);
    const pos = at.cab
      ? { ...o.pos, space: "cab:" + v.id }
      : at.inOffice
        ? { ...(this.interiorOf(job.place)?.entry ?? { x: 1, y: 1 }), space: job.place }
        : { ...at.person, space: "outside" };
    if (pos.x !== driver.pos.x || pos.y !== driver.pos.y || pos.space !== driver.pos.space) {
      driver.direction = this.directionTo(driver.pos, pos);
      this.moveActor(driver, pos);
    }
    driver.heldItem = !job.good && at.working && Math.floor(clock / 4) % 2 === 0 ? "prop:sack@hand" : undefined;
    driver.offRoutine = true;
    driver.activity = at.cab
      ? v.doing
      : at.inOffice
        ? "Checking the delivery paperwork"
        : at.working
          ? at.depot
            ? "Loading the truck"
            : "Unloading the truck"
          : at.walking ? "Walking the delivery round" : "Checking the load";
    if (!at.handled) return;
    const other = this.object(at.depot ? job.store : job.customer);
    if (!other) return;
    const day = Math.floor(clock / 86400);
    if (at.depot && m.intakeDay !== day) {
      if (m.intakeDay !== undefined && !this.object(o.id.replace(/-delivery$/, "-manifest"))) {
        other.inventory[good] = Math.max(other.inventory[good] ?? 0, 18);
        other.depleted = false;
      }
      m.intakeDay = day;
    }
    if (m.lastCall !== at.call) {
      m.lastCall = at.call;
      m.handled = 0;
    }
    const capacity = m.long ? 8 : 5;
    const due = Math.floor(at.handled * capacity);
    const [from, to] = at.depot ? [other, o] : [o, other];
    const count = Math.min(
      from.inventory[good] ?? 0,
      due - (m.handled ?? 0),
      at.depot ? capacity - (o.inventory[good] ?? 0) : capacity,
    );
    if (count > 0) {
      from.inventory[good]! -= count;
      to.inventory[good] = (to.inventory[good] ?? 0) + count;
      to.depleted = false;
    }
    m.handled = due;
  }
  /** Rolled from the name so it follows the player across maps without being saved. */
  canSwim() {
    const p = this.state.player;
    return p.canSwim ?? (p.afloat === "swimming" || random("can-swim", p.name) < 0.5);
  }
  private deep(x: number, y: number) {
    return !!this.world.topography &&
      waterDepthAt(this.world.topography, x + 0.5, y + 0.5) > MAX_WADING_DEPTH;
  }
  /** The player as they would float: a swimmer counts as afloat in deep water. */
  private floater(deep: boolean) {
    const p = this.state.player;
    if (!deep || p.afloat) return p;
    return this.carriesMade("raft") ? { ...p, afloat: "raft" as const } : this.canSwim() ? { ...p, afloat: "swimming" as const } : p;
  }
  /** Whether the player carries a sound hand-made thing of this shape. */
  private carriesMade(form: Form) {
    const p = this.state.player;
    return Object.values(this.state.catalog ?? {}).some((d) =>
      d.made?.form === form && !d.made?.flop && ((p.inventory[d.id] ?? 0) > 0 || p.heldItem === d.id));
  }
  /** A wheelchair needs level ground or a slope: no bank up or down. */
  private chairBank(from: Point, to: Point) {
    if (this.body().look !== "wheelchair" || this.state.player.pos.space !== "outside" || this.state.player.riding) return false;
    const a = this.world.topography?.(from.x, from.y), b = this.world.topography?.(to.x, to.y);
    return !!a && !!b && a.height !== b.height && !a.ramp && !b.ramp;
  }
  playerCanCross(from: Point, to: Point) {
    if (this.chairBank(from, to)) return false;
    if (this.onWall() && this.walkAt(from.x, from.y) && this.walkAt(to.x, to.y)) return true;
    const ship=this.state.player.boat && this.object(this.state.player.boat)?.vessel;
    if(ship){
      const heading=facingFromStep(to.x-from.x,to.y-from.y,0),large=ship.form==="merchant";
      if(!navigableHull(to,heading,large,(x,y)=>!this.offMap(x,y) && this.wet(x,y)))return false;
      const other=this.object(ship.site+(ship.form==="merchant" ? "-lighter" : "-merchant"));
      if(other?.vessel){
        const v=other.vessel;
        const overlap=hullOverlap(to,heading,large,other.pos,v.heading,!large);
        if(overlap>0 && overlap>=hullOverlap(from,ship.heading,large,other.pos,v.heading,!large))return false;
      }
      return true;
    }
    const deep = this.deep(from.x, from.y) || this.deep(to.x, to.y);
    const p = this.floater(deep);
    if (afloatAt(this.world, p, from.x, from.y) && afloatAt(this.world, p, to.x, to.y))
      return (!((from.x !== to.x) && (from.y !== to.y)) ||
        (afloatAt(this.world, p, from.x, to.y) && afloatAt(this.world, p, to.x, from.y)));
    // Hauling out of deep water onto a bank the wading rule would refuse.
    if ((p.afloat === "swimming" || (p.afloat === "raft" && this.carriesMade("raft"))) && afloatAt(this.world, p, from.x, from.y) &&
      (from.x === to.x || from.y === to.y) && !this.deep(to.x, to.y))
      return !this.blocked(to.x, to.y, "outside");
    return this.world.canCross?.(from, to) ?? true;
  }
  playerBlocked(x: number, y: number, space = this.state.player.pos.space) {
    if (space === "outside" && this.onWall() && this.walkAt(x, y)) return false;
    if (space !== "outside" && this.interiorOf(space)?.locks.has(`${x},${y}`) && !this.welcomeIn(space)) return true;
    return space === "outside" && afloatAt(this.world, this.floater(this.deep(x, y)), x, y)
      ? false : this.blocked(x, y, space);
  }
  /** A household's private rooms open to its own, and to anyone one of them
   * trusts well: Stardew's two hearts. */
  welcomeIn(space: string) {
    const place = this.world.place(parseFloor(space).place);
    const h = place && this.state.households?.find(g => g.residence === place.id);
    return !place || !h || this.householdWelcome(h, place);
  }
  private householdWelcome(h: Household, place: Place) {
    const s = this.state;
    return h.id === s.player.householdId || h.members.includes(s.player.id) || place.owner === s.player.id ||
      (s.permissions[place.owner] ?? 0) > s.clock ||
      s.actors.some(a => !a.dead && h.members.includes(a.id) && (a.trust >= 2 ||
        (a.trust >= 0 && a.relations?.some(r => r.other === s.player.id && ["friend", "partner", "parent", "child"].includes(r.kind)))));
  }
  /** The generated room of a house, built the first time anyone needs it.
   * The household's bed, chest, work station and way out move onto the
   * room's own pieces, so what is drawn is what is used. */
  interiorOf(space: string): InteriorLayout | undefined {
    if (space === "outside" || space.startsWith("cave:")) return undefined;
    const known = this.interiors.get(space);
    if (known !== undefined) return known ?? undefined;
    const storey = parseFloor(space);
    const place = this.world.place(storey.place);
    const floor = place && this.towerOf(place.id)?.floors[storey.n];
    const entrance = place?.entrance;
    const s = (entrance && this.world.geography?.packAt(entrance.x,entrance.y)?.setting) ?? this.world.pack.setting;
    const houses = this.state.households?.filter(h => h.residence === space);
    const household = houses?.find(h => h.members.includes(place?.owner ?? "")) ?? houses?.[0];
    // An office block or a works is a workplace whether or not a household keeps it.
    const office = place?.landUse === "industrial" || (place?.landUse === "downtown" && !!s && !!officeFor(place.name, s.year));
    if (!place || (storey.n && !floor) || (!floor && place.access !== "household" && !household && !buildingUse(place.claim) && !office) || !s) {
      this.interiors.set(space, null);
      return undefined;
    }
    const head = [this.state.player, ...this.state.actors].find((a) => a.id === (household?.members[0] ?? place.owner));
    const kit = head && livelihoodOf(this.world.pack, head);
    const bench = kit?.id === "printer" ? "press" : propDefs[this.object(`${space}-work`)?.prop ?? ""]?.family ?? (kit && processFor(kit)?.stations[0]);
    const exit = this.state.objects.find((o) => o.kind === "exit" && o.pos.space === space);
    const room = buildInterior(
      floor ? { ...place, id: space, name: floor.name } : place,
      {
        lon: s.lon,
        lat: s.lat,
        year: s.year,
        settlement: s.settlement,
        camp: s.settlement === "camp" || (!!s.situation && s.situation.camp !== "none"),
        roofHatch: exit?.sprite === "ladder",
        use: buildingUse(place.claim),
        frame: place.sprite,
        climate: s.climate,
      },
      { seed: this.state.manifest.seed, fortune: household?.fortune,
        childResident: houses?.some(h => (h.infants ?? 0) > 0 || h.members.some(id => {
          const a = id === "player" ? this.state.player : this.actorsById?.get(id) ?? this.state.actors.find(a => a.id === id);
          return a && !a.dead && (a.age ?? 99) < 12;
        })), activity: kit?.activity, ownerRole: head?.role, hour: (this.state.clock / 3600) % 24, good: household?.makes?.[0], bench, profile: floor?.profile ?? this.forcedProfiles.get(place.id), colorway: floor?.colorway, storey: floor && storey.n,
        lift: floor?.kind === "home" ? (this.towerOf(place.id)!.style.lift.name === "Stairs" ? "stair" : "lift") : undefined },
    );
    this.interiors.set(space, room);
    const move = (id: string, p: Point) => {
      const o = this.object(id);
      if (o) o.pos = { x: p.x, y: p.y, space };
    };
    move(`${space}-exit`, room.exit);
    move(`${space}-bed`, room.bedCell);
    move(`${space}-chest`, room.store);
    move(`${space}-work`, room.benchCell ?? room.workCell);
    // A room met again, from a save or a second engine, keeps the furniture it has.
    if (!this.state.objects.some((o) => o.id.startsWith(`${space}-room-`)))
      for (const f of room.furniture) {
        const key = regionalContainer(s,f.def,random(this.state.manifest.seed,"room-container",space,f.propId)) ?? f.def;
        const def = propDefs[key];
        const q = room.props[f.propId];
        const rp = room.plan.rooms[q?.room ?? 0] ?? room.params;
        const init = initialRoomPropState(key, q, room, this.state.clock, this.state.manifest.seed, (id) => !!this.item(id), this.complex.rain());
        this.state.objects.push({
          id: `${space}-room-${f.propId}`,
          name: def.name,
          kind: def.container ? "container" : "monument",
          prop: key,
          pos: { ...f.pos, space },
          sprite: key === f.def && q ? roomPropSprite(rp, q) : propSprite(key) ?? "",
          inventory: init.inventory ?? {},
          ...(init.open !== undefined ? { open: init.open } : {}),
          owner: place.owner,
          ...(f.size[0] * f.size[1] > 1 ? { size: f.size } : {}),
        });
      }
    for (const k of [...this.terrainCollision.keys()]) if (k.startsWith(`${space}:`)) this.terrainCollision.delete(k);
    return room;
  }
  private towers = new Map<string, Tower | null>();
  /** The storeys of a building that is a tower, planned once. */
  towerOf(placeId: string) {
    let t = this.towers.get(placeId);
    if (t === undefined) {
      const place = this.world.place(placeId), setting = this.world.pack.setting;
      this.towers.set(placeId, (t = (place && setting && towerPlan(place, this.state.manifest.seed, setting)) ?? null));
    }
    return t ?? undefined;
  }
  private jobStation(role: "workplace" | "supplies"): StepPlace | undefined {
    const employment = this.world.activitySites?.("player")?.employment;
    if (!employment) return;
    const job = employment.id, at = parseFloor(job);
    if (employment.kind === "worship" && role === "workplace") {
      const layout = this.interiorOf(job), rite = layout?.observance;
      if (!layout || !rite) return;
      const station = layout.work.find(s => roomAt(layout,s.x,s.y)?.role === (rite.service ?? rite.gathering).room &&
        (!rite.service?.at || s.kind === rite.service.at) && !this.blocked(s.x,s.y,job) && !this.actorAt({...s,space:job},"player"));
      const at = station ?? layout.entry;
      return {pos:{x:at.x,y:at.y,space:job},label:roomAt(layout,at.x,at.y)?.label ?? employment.label};
    }
    if (employment.kind === "administration" && role === "workplace" && !at.n) {
      const room = this.interiorOf(job);
      if (room?.institution === "school" || room?.institution === "magistracy") {
        const desk = room.work.find(s => s.kind === "desk" && roomAt(room,s.x,s.y)?.role === "work");
        if (desk) return {pos:{x:desk.x,y:desk.y,space:job},label:roomAt(room,desk.x,desk.y)!.label};
      }
    }
    if (employment.kind === "hospital" || employment.kind === "school") {
      const room = this.interiorOf(job);
      if (!room) return;
      const kinds = role === "supplies" ? ["basin"] : employment.kind === "hospital" ? ["bed","mat"] : ["altar","desk","lectern"];
      const spot = room.work.find(p => kinds.includes(p.kind));
      const station = spot ?? (employment.kind === "school" ? room.work[0] ?? room.entry : undefined);
      if (!station) return;
      const wing = roomAt(room, station.x, station.y);
      return { pos: { x:station.x, y:station.y, space:job }, label: wing?.label ?? employment.label };
    }
    if (role === "supplies") return;
    const outdoorStation = this.state.objects.find((o) => o.id === `${job}-station` && o.pos.space === "outside");
    if (outdoorStation && !this.blocked(outdoorStation.pos.x, outdoorStation.pos.y + 1, "outside")) {
      return {
        pos: { x: outdoorStation.pos.x, y: outdoorStation.pos.y + 1, space: "outside" },
        label: outdoorStation.name.toLowerCase(),
      };
    }
    const floor = at && this.towerOf(at.place)?.floors[at.n], room = floor && this.interiorOf(job);
    const seat = room && (room.seats[room.seats.length - 1] ?? room.workCell);
    return seat ? { pos: { x: seat.x, y: seat.y, space: job }, label: at.n ? `${floor.name}, ${floorName(at.n)}` : floor.name } : undefined;
  }
  private marketBoards?: { source: WorldObject[]; size: number; boards: WorldObject[] };
  exchangePlace() {
    const {player:p,objects}=this.state;
    if(p.pos.space!=="outside"){
      const place=this.world.place(p.pos.space);
      if(place && this.interiorOf(place.id)?.institution==="exchange")return {place,kind:"beurs" as const};
      return;
    }
    if(this.marketBoards?.source!==objects || this.marketBoards.size!==objects.length)
      this.marketBoards={source:objects,size:objects.length,boards:objects.filter(o=>o.market)};
    const board=this.marketBoards.boards.find(o=>!o.broken && distance(o.pos,p.pos)<=5);
    if(board?.market)return {place:board,kind:board.market.kind,board};
  }
  exchangeFloor() {
    const venue=this.exchangePlace();if(!venue)return;
    const {place,kind,board}=venue,s=this.state,p=s.player;
    const site=place.id.replace(/-(beurs|civic)$/,"");
    const store=board ? board.market?.store ? this.object(board.market.store) : board :
      this.object(s.objects.find(o=>o.lighterage?.site===site)?.lighterage?.store ?? "");
    const book=p.exchanges?.[place.id]??blankBook();
    const desks=kind==="beurs" ? exchangeDesks : markets[kind].listings;
    const people=desks.map((_,i)=>{const id=board ? place.id+"-market-desk-"+i : `staff-${place.id}-desk${i}`;
      const a=s.actors.find(a=>a.id===id);
      return a && !a.dead && (board ? distance(a.pos,board.pos)<=7 : a.pos.space===place.id) ? a : undefined;});
    if(kind==="corn" && !s.fauna)this.syncFauna();
    const animals=kind==="corn" ? s.fauna??[] : [];
    const currency=this.world.pack.setting && moneyFor(this.world.pack.setting);
    return {place,kind,marketId:place.id,stand:board?.pos,animals,currency,book,stock:store && !store.broken ? store.inventory : undefined,warehouse:store?.id,
      seed:s.manifest.seed+place.id,clock:s.clock,purse:p.inventory,carryRoom:this.capacity()-this.load(),people,desks:people.map(Boolean)};
  }
  private staffed?: string;
  private indoorStaff() {
    const s = this.state, space = s.player.pos.space, hour = Math.floor(s.clock / 3600);
    if (this.staffed === `${space}:${hour}`) return;
    this.staffed = `${space}:${hour}`;
    const at = parseFloor(space), floor = space === "outside" ? undefined : this.towerOf(at.place)?.floors[at.n];
    const room = space==="outside" ? undefined : this.interiorOf(space), setting = this.world.pack.setting;
    const exchange = room?.institution==="exchange";
    const want = new Map<string, { work: string; doing: string; role?:string; name?:string; age?:number; desk?:number; room?:string; roomLabel?:string; spot?:"work"|"seat"|"stage"; sex?:"female"|"male" }>();
    if(exchange && room)exchangeDesks.forEach((d,i)=>want.set(`staff-${space}-desk${i}`,{
      work:d.trade,role:d.desk,doing:`${d.desk} at pillar ${i+1}`,desk:i}));
    if (room?.staff?.length && setting) {
      const h = hour % 24;
      const open = (hours: [number, number]) => (hours[0] <= hours[1] ? h >= hours[0] && h < hours[1] : h >= hours[0] || h < hours[1]);
      const base: [number, number] = room.regulars ? [Math.max(8, room.regulars.hours[0] - 2), room.regulars.hours[1]] : [9, 23];
      const benshiFilm = room.films && Object.values(room.films).some((f) => f.benshi);
      const place = this.world.place(space);
      const trades = new Set(room.staff.map(st => benshiFilm && st.work === "musician" && st.spot === "stage" ? "benshi" : st.work));
      const assigned = [s.player, ...s.actors].filter(a => a.kind === "human" && !a.dead && !a.staff &&
        trades.has(a.origin?.livelihood ?? "") &&
        (a.id === place?.owner || this.world.activitySites?.(a.id)?.employment?.id === space));
      room.staff.forEach((st, i) => {
        if (!open(st.hours ?? base)) return;
        if (st.name && s.player.name === st.name) return;
        const n = st.count ?? 1;
        const isBenshi = benshiFilm && st.work === "musician" && st.spot === "stage";
        for (let k = 0; k < n; k++) {
          const worker = assigned.findIndex(a => st.name ? a.name === st.name : a.origin?.livelihood === (isBenshi ? "benshi" : st.work));
          if (worker >= 0) {
            assigned.splice(worker, 1);
            continue;
          }
          want.set(`staff-${space}-v${i}-${k}`, {
            work: isBenshi ? "benshi" : st.work,
            doing: isBenshi ? "Narrating the silent picture" : st.doing,
            role: isBenshi ? "Benshi" : st.role,
            name: st.name,
            age: st.age,
            room: st.room,
            roomLabel: st.roomLabel,
            spot: st.spot,
            sex: st.sex,
          });
        }
      });
      // Top up showtime audiences in large theatres, opera houses and cinemas so grand halls feel packed while always leaving open seats for the player.
      if (room.regulars && open(room.regulars.hours)) {
        const pewSeats = room.seats.filter((p) => p.kind === "pew" || p.kind === "cushions");
        const takenSeats = pewSeats.filter((p) => s.actors.some((a) => !a.staff && a.kind === "human" && a.id !== s.player.id && a.pos.space === space && a.pos.x === p.x && a.pos.y === p.y)).length;
        const targetAudience = Math.min(32, Math.round(pewSeats.length * 0.55));
        const maxAdd = Math.max(0, pewSeats.length - takenSeats - 8);
        const need = Math.min(maxAdd, Math.max(0, targetAudience - takenSeats));
        const altar = room.props.find((q) => q.kind === "altar");
        const style = altar ? room.plan.rooms[altar.room ?? 0]?.styles.altar : undefined;
        const watching = style?.startsWith("stage-cinema") ? "Watching the film" : style?.startsWith("stage-opera") ? "Watching the opera" : "Watching the performance";
        for (let i = 0; i < need; i++)
          want.set(`staff-${space}-aud-${i}`, { work: "", doing: watching, room: "hall", spot: "seat" });
      }
    }
    if (floor && room && setting) {
      const [from, to] = floor.hours, h = hour % 24, name = floor.name.replace(/^The /, "the ");
      const open = (h: number) => (from <= to ? h >= from && h < to : h >= from || h < to);
      const night = !open(h), late = night && [1, 2, 3].some((k) => open((h - k + 24) % 24));
      const r = (...k: (string | number)[]) => random(s.manifest.seed, "staff", space, ...k);
      const pick = (roster: readonly Staff[], k: string) => {
        let roll = r(k) * roster.reduce((n, w) => n + w.weight, 0);
        return (roster.find((w) => (roll -= w.weight) < 0) ?? roster[0]).work;
      };
      const day = floor.staff.filter((w) => !w.night), after = floor.staff.filter((w) => w.night);
      const places = Math.max(room.seats.length, Math.floor(room.walk.size / 6));
      const present = s.actors.filter((a) => !a.staff && a.kind === "human" && a.id !== s.player.id && a.pos.space === space).length;
      const desks = !day.length ? 0 : floor.customers || floor.stay ? 1 + Math.floor(r("count") * 3) : Math.min(18, Math.round(places * (floor.profile?.regulars?.fill ?? 0.4)));
      const staying = night && late ? Math.round(desks * floor.late) : night ? 0 : desks - present;
      for (let i = 0; i < staying; i++) want.set(`staff-${space}-d${i}`, { work: pick(day, `day-${i}`), doing: `${night ? "Working late" : "At work"}: ${name}` });
      for (let i = 0; night && after.length && i < 1 + Math.floor(r("night") * 2); i++) want.set(`staff-${space}-n${i}`, { work: pick(after, `night-${i}`), doing: `On the night shift: ${name}` });
      // Their own work, whatever it is: the people who live or stay here.
      for (let i = 0; floor.stay && i < 2 + Math.floor(r("stay") * 3); i++)
        want.set(`staff-${space}-h${i}`, { work: "", doing: floor.stay === "home" ? "At home" : `Staying at ${name}` });
    }
    if (s.house?.space === space)
      for (const [id, c] of Object.entries(s.house.callers))
        if (c.guest && c.seen) want.set(id, { work: c.guest.dress, role: c.guest.label, sex: c.guest.sex, age: c.guest.age,
          doing: c.lodged && s.clock < c.until - 3600 ? "Sleeping" : `Stopping at ${this.world.place(space)?.name ?? "the house"}` });
    for (const a of s.actors.filter((a) => a.staff && !want.has(a.id))) this.folk.part(a.id);
    [...want].forEach(([id, w], index) => {
      const known = s.actors.find((a) => a.id === id);
      if (known) return void (known.activity = w.doing);
      const r = (k: string) => random(s.manifest.seed, "staff", id, k);
      const ages = livelihoodById(w.work)?.ages ?? [18, 66];
      const age = w.age ?? (ages[0] + Math.floor(r("age") ** 1.3 * (Math.min(ages[1], 66) - ages[0])));
      const sex = w.sex ?? (livelihoodById(w.work)?.sex && r("sex") > (livelihoodById(w.work)?.sexShare ?? 0) ? livelihoodById(w.work)!.sex! : r("sex") < 0.5 ? "female" : "male");
      const a = person(s.manifest.seed, setting!, id, w.work, w.role, sex, age, { x: 0, y: 0 }, Number.MAX_SAFE_INTEGER);
      if (w.name) a.name = w.name;
      delete a.wayfarer;
      a.staff = space;
      a.offRoutine = true;
      a.activity = w.doing;
      a.pos = this.indoorSpot(a, space, w.doing, index);
      if (room && (w.room || w.roomLabel || w.spot)) {
        const taken = new Set([s.player, ...s.actors].filter((o) => o !== a && o.pos.space === space).map((o) => `${o.pos.x},${o.pos.y}`));
        const wings = w.roomLabel
          ? room.rooms.filter((b) => b.label === w.roomLabel)
          : w.room ? room.rooms.filter((b) => b.role === w.room) : room.rooms;
        const inWings = (p: Point) => !wings.length || wings.some((b) => roomAt(room, p.x, p.y) === b);
        const free = (list: Spot[]) => list.filter((p) => inWings(p) && !taken.has(`${p.x},${p.y}`) && (p.on || !this.blocked(p.x, p.y, space)));
        if (w.spot === "work") {
          const at = free(room.work.filter((p) => p.kind === "shopcounter" || p.kind === "bar"))[0] ?? free(room.work)[0];
          if (at) {
            a.pos = { x: at.x, y: at.y, space };
            a.direction = at.facing;
            this.indoorUses.set(a.id, { ...at, role: "work", space });
          } else if (wings.length) {
            const wing = wings[0];
            const counter = room.props.find((q) => (q.kind === "shopcounter" || q.kind === "bar") && room.rooms[q.room ?? 0] === wing);
            const tx = counter ? counter.x + ROOM_ORIGIN + Math.floor(counter.w / 2) : wing.x + ROOM_ORIGIN + Math.floor(wing.w / 2);
            const ty = counter ? counter.y + ROOM_ORIGIN - 1 : wing.y + ROOM_ORIGIN + Math.floor(wing.d / 2);
            const spot = [...room.walk].map((k) => k.split(",").map(Number)).filter(([x, y]) => roomAt(room, x, y) === wing && !taken.has(`${x},${y}`))
              .sort(([x, y], [u, v]) => Math.hypot(x - tx, y - ty) - Math.hypot(u - tx, v - ty))[0];
            if (spot) {
              a.pos = { x: spot[0], y: spot[1], space };
              a.direction = 2;
              this.indoorUses.delete(a.id);
            }
          }
        } else if (w.spot === "seat") {
          const seats = free(room.seats.filter((p) => p.kind === "pew" || p.kind === "cushions"));
          const at = seats[Math.floor(r("seat") * seats.length)] ?? free(room.seats)[0];
          if (at) {
            a.pos = { x: at.x, y: at.y, space };
            a.direction = at.facing;
            this.indoorUses.set(a.id, { ...at, role: "seat", space });
          }
        } else if (w.spot === "stage") {
          const piano = w.work === "pianist"
            ? room.props.find((q) => (q.item === "backroom:speakeasy-piano" || q.item === "quirk:piano") && (!wings.length || wings.includes(room.rooms[q.room ?? 0])))
            : undefined;
          const stage = piano ?? room.props.find((q) => q.kind === "altar" && (!wings.length || wings.includes(room.rooms[q.room ?? 0])));
          const deck = room.stage;
          const isPerformer = ["actor", "opera-singer", "classical-actor", "opera-performer-east", "theatre-director", "ballerina", "chorus-dancer"].includes(w.work);
          if (deck && isPerformer) {
            const cx = Math.floor((deck.x0 + deck.x1) / 2);
            const onDeck = Array.from({ length: deck.x1 - deck.x0 + 1 }, (_, i) => [deck.x0 + i, deck.y] as [number, number])
              .filter(([x, y]) => !taken.has(`${x},${y}`))
              .sort(([x], [u]) => Math.abs(x - cx) - Math.abs(u - cx))[0];
            if (onDeck) {
              a.pos = { x: onDeck[0], y: onDeck[1], space };
              a.direction = 2;
              this.indoorUses.delete(a.id);
            }
          } else if (stage) {
            const sideApron = w.work === "benshi" || (w.work === "musician" && !deck);
            const target = {
              x: sideApron ? stage.x + ROOM_ORIGIN : stage.x + ROOM_ORIGIN + Math.floor(stage.w / 2),
              y: stage.y + ROOM_ORIGIN + Math.max(1, stage.d),
            };
            const spot = [...room.walk].map((k) => k.split(",").map(Number)).filter(([x, y]) => inWings({ x, y }) && !taken.has(`${x},${y}`) && (!deck || y !== deck.y))
              .sort(([x, y], [u, v]) => Math.hypot(x - target.x, y - target.y) - Math.hypot(u - target.x, v - target.y))[0];
            if (spot) {
              a.pos = { x: spot[0], y: spot[1], space };
              a.direction = piano ? 0 : 2;
              this.indoorUses.delete(a.id);
            }
          }
        } else if (wings.length) {
          const wing = wings[Math.floor(r("wing") * wings.length)];
          const twin = wing.label === "Second-Floor Corridor" && w.name?.includes("Grady");
          const cx = twin ? wing.x + ROOM_ORIGIN + wing.w - (w.name === "Alexia Grady" ? 4 : 3) : wing.x + ROOM_ORIGIN + Math.floor(wing.w / 2);
          const cy = wing.y + ROOM_ORIGIN + Math.floor(wing.d / 2);
          const spot = [...room.walk].map((k) => k.split(",").map(Number)).filter(([x, y]) => roomAt(room, x, y) === wing && !taken.has(`${x},${y}`) && !(x === room.exit.x && y === room.exit.y) && !(x === room.entry.x && y === room.entry.y))
            .sort(([x, y], [u, v]) => Math.hypot(x - cx, y - cy) - Math.hypot(u - cx, v - cy))[0];
          if (spot) {
            a.pos = { x: spot[0], y: spot[1], space };
            a.direction = twin ? 3 : 2;
            this.indoorUses.delete(a.id);
          }
        }
      }
      if(room && w.desk!==undefined){
        const wing=room.rooms.find(b=>b.label.startsWith(w.desk!<2 ? "Freight" : w.desk===2 ? "Share" : "Lenders"));
        if(wing){
          const at={x:wing.x+ROOM_ORIGIN+Math.floor(wing.w*(w.desk%2 ? .7 : .3)),y:wing.y+ROOM_ORIGIN+Math.floor(wing.d/2)};
          const spot=[...room.walk].map(k=>k.split(",").map(Number)).filter(([x,y])=>roomAt(room,x,y)===wing &&
            !s.actors.some(o=>o.pos.space===space && o.pos.x===x && o.pos.y===y))
            .sort(([x,y],[u,v])=>Math.hypot(x-at.x,y-at.y)-Math.hypot(u-at.x,v-at.y))[0];
          if(spot)a.pos={x:spot[0],y:spot[1],space};
        }
      }
      a.home = { ...a.pos };
      a.work = { ...a.pos };
      this.folk.join(a);
    });
  }
  private perfBeat?: string;
  private overlookSeen = new Set<string>();
  private tickPerformance() {
    const s = this.state, space = s.player.pos.space;
    if (space === "outside") return void (this.perfBeat = undefined);
    const room = this.interiorOf(space);
    if (!room) return;
    if (room.profileId === "overlook-hotel") {
      const wing = roomAt(room, s.player.pos.x, s.player.pos.y);
      if (wing) {
        const seenKey = `${space}:${wing.label}`;
        if (!this.overlookSeen.has(seenKey) && OVERLOOK_ROOM_NOTES[wing.label]) {
          this.overlookSeen.add(seenKey);
          this.event(OVERLOOK_ROOM_NOTES[wing.label]);
        }
        const gx = s.player.pos.x - ROOM_ORIGIN, gy = s.player.pos.y - ROOM_ORIGIN;
        if (gx >= OVERLOOK_CLEARING.x0 && gx <= OVERLOOK_CLEARING.x1 && gy >= OVERLOOK_CLEARING.y0 && gy <= OVERLOOK_CLEARING.y1) {
          const heartKey = `${space}:clearing`;
          if (!this.overlookSeen.has(heartKey)) {
            this.overlookSeen.add(heartKey);
            this.event("You reach the heart of the Overlook Hedge Maze. Under a frosted globe lantern, a snow-drifted bench sits beside a fire axe buried in a frozen stump.");
          }
        }
        const castHere = s.actors.filter((a) => a.staff === space && a.pos.space === space && roomAt(room, a.pos.x, a.pos.y) === wing && OVERLOOK_CAST_LINES[a.name]);
        if (castHere.length) {
          const beatIdx = Math.floor(s.clock / 14);
          const key = `overlook:${space}:${wing.label}:${beatIdx}`;
          if (this.perfBeat !== key) {
            this.perfBeat = key;
            const speaker = castHere[beatIdx % castHere.length];
            const lines = OVERLOOK_CAST_LINES[speaker.name];
            speaker.direction = this.directionTo(speaker.pos, s.player.pos);
            this.signal({ kind: "say", who: speaker.id, text: lines[beatIdx % lines.length] });
          }
        }
      }
      return;
    }
    if (room.backroom) {
      const wing = roomAt(room, s.player.pos.x, s.player.pos.y);
      if (wing?.label === room.backroom.label) {
        const seenKey = `${space}:backroom:${room.backroom.id}`;
        if (!this.overlookSeen.has(seenKey)) {
          this.overlookSeen.add(seenKey);
          this.event(room.backroom.note);
        }
      }
    }
    if (!room.play && !room.films) return;
    const h = Math.floor(s.clock / 3600) % 24;
    const hours: [number, number] = room.regulars ? [Math.max(8, room.regulars.hours[0] - 2), room.regulars.hours[1]] : [10, 23];
    const open = hours[0] <= hours[1] ? h >= hours[0] && h < hours[1] : h >= hours[0] || h < hours[1];
    if (!open) return;

    if (room.play) {
      const play = room.play;
      const stage = room.props.find((q) => q.kind === "altar");
      if (!stage) return;
      const stageRoom = room.rooms[stage.room ?? 0];
      const deck = room.stage;
      const castWorks = new Set(["actor", "opera-singer", "classical-actor", "opera-performer-east", "theatre-director", "ballerina", "chorus-dancer"]);
      const stageY = deck ? deck.y : stage.y + ROOM_ORIGIN + Math.max(1, stage.d);
      const minX = deck ? deck.x0 : stage.x + ROOM_ORIGIN + 1;
      const maxX = deck ? deck.x1 : stage.x + stage.w + ROOM_ORIGIN - 2;
      const cast = s.actors
        .filter((a) => a.staff === space && a.pos.space === space && castWorks.has(a.origin?.livelihood ?? ""))
        .sort((a, b) => (Math.abs(a.pos.y - stageY) - Math.abs(b.pos.y - stageY)) || a.id.localeCompare(b.id));
      if (!cast.length) return;
      // 90 game-seconds = 4.5 real seconds at idle ambientRate (20), giving each line room to read without overlap.
      const beatIdx = Math.floor(s.clock / 90) % play.beats.length;
      const key = `play:${space}:${beatIdx}`;
      if (this.perfBeat === key) return;
      this.perfBeat = key;
      const beat = play.beats[beatIdx];
      const speaker = cast[beat.speaker % cast.length];
      const partner = beat.partner && cast.length > 1 ? cast[beat.partner.who % cast.length] : undefined;
      const stageX = (pos: string) => {
        const span = Math.max(2, maxX - minX);
        if (pos === "wing-l") return minX;
        if (pos === "left") return minX + Math.round(span * 0.28);
        if (pos === "right") return minX + Math.round(span * 0.72);
        if (pos === "wing-r") return maxX;
        return minX + Math.floor(span / 2);
      };
      const placeStage = (actor: Actor, tx: number) => {
        const taken = new Set([s.player, ...s.actors].filter((o) => o !== actor && o.pos.space === space).map((o) => `${o.pos.x},${o.pos.y}`));
        const deckSpot = deck
          ? Array.from({ length: maxX - minX + 1 }, (_, i) => [minX + i, stageY] as [number, number])
              .filter(([x, y]) => !taken.has(`${x},${y}`))
              .sort(([x], [u]) => Math.abs(x - tx) - Math.abs(u - tx))[0]
          : undefined;
        const best = deckSpot ?? [...room.walk]
          .map((k) => k.split(",").map(Number))
          .filter(([x, y]) => (!stageRoom || roomAt(room, x, y) === stageRoom) && !taken.has(`${x},${y}`))
          .sort(([x, y], [u, v]) => Math.hypot(x - tx, (y - stageY) * 2) - Math.hypot(u - tx, (v - stageY) * 2))[0];
        if (best) {
          actor.pos = { x: best[0], y: best[1], space };
          this.indoorUses.delete(actor.id);
        }
      };
      placeStage(speaker, stageX(beat.pos));
      if (partner && partner !== speaker && beat.partner) {
        placeStage(partner, stageX(beat.partner.pos));
        partner.direction = this.directionTo(partner.pos, speaker.pos);
      }
      speaker.direction = beat.face === "partner" && partner && partner !== speaker ? this.directionTo(speaker.pos, partner.pos) : 2;
      const role = play.cast[beat.speaker % play.cast.length];
      speaker.activity = `${role} in "${play.title}"`;
      this.signal({ kind: "say", who: speaker.id, text: beat.line });
      if (beat.cue) this.signal({ kind: "cue", who: speaker.id, cue: beat.cue, toward: partner && partner !== speaker ? partner.pos : undefined });
      if (beat.stageDir && s.player.seated?.on?.startsWith("room-seat:") && roomAt(room, s.player.pos.x, s.player.pos.y) === stageRoom) {
        this.event(beat.stageDir);
      }
      return;
    }

    if (room.films) {
      const pr = roomAt(room, s.player.pos.x, s.player.pos.y);
      const ri = pr ? room.rooms.indexOf(pr) : -1;
      const film = ri >= 0 ? room.films[ri] : undefined;
      if (!film) return;
      const sceneIdx = Math.floor(s.clock / 90) % film.scenes.length;
      const key = `film:${space}:${ri}:${sceneIdx}`;
      if (this.perfBeat === key) return;
      this.perfBeat = key;
      const scene = film.scenes[sceneIdx];
      if (film.benshi) {
        const benshi = s.actors.find((a) => a.staff === space && a.pos.space === space && a.origin?.livelihood === "benshi");
        if (benshi) {
          this.signal({ kind: "say", who: benshi.id, text: scene.caption });
          this.signal({ kind: "cue", who: benshi.id, cue: "point" });
        }
      }
      if (s.player.seated?.on?.startsWith("room-seat:")) {
        this.event(`[${film.title}] ${scene.caption}`);
      }
    }
  }
  /** The tower and storey the player stands in, when they are beside a lift door there. */
  towerLift() {
    const p = this.state.player, at = parseFloor(p.pos.space), tower = this.towerOf(at.place);
    const room = tower && this.interiorOf(p.pos.space);
    if (!room || !room.props.some((q) => q.kind === "elevator" && Math.abs(q.x + ROOM_ORIGIN - p.pos.x) <= 1 && Math.abs(q.y + ROOM_ORIGIN - p.pos.y) <= 2)) return undefined;
    return { tower, n: at.n };
  }
  /** Up or down to storey `to`: some seconds a floor, and out beside the lift there. */
  private rideLift(to: number) {
    const at = this.towerLift(), floor = at?.tower.floors[to];
    if (!at || !floor || to === at.n) return;
    const space = floorSpace(at.tower.place, to), room = this.interiorOf(space);
    if (!room) return;
    this.advance(Math.round(10 + Math.abs(to - at.n) * at.tower.style.lift.perFloor));
    const door = room.props.find((q) => q.kind === "elevator");
    const spot = door && [1, 2, 0].map((dy) => ({ x: door.x + ROOM_ORIGIN, y: door.y + ROOM_ORIGIN + dy })).find((q) => room.walk.has(`${q.x},${q.y}`));
    const p = this.state.player;
    p.pos = { ...(spot ?? room.entry), space };
    p.direction = 2;
    this.event(`The lift takes you ${to > at.n ? "up" : "down"} to ${floorName(to)}: ${floor.name}.`);
  }
  private indoorUses = new Map<string, Spot & { role: SpotRole; space: string; cooking?: boolean }>();
  private movedFurnishings(room: InteriorLayout, space: string) {
    return new Set(room.furniture.filter(f => {
      const o = this.object(`${space}-room-${f.propId}`);
      return !o || o.broken || o.tipped || !!o.carriedBy || o.pos.space !== space || o.pos.x !== f.pos.x || o.pos.y !== f.pos.y;
    }).map(f => f.propId));
  }
  /** What someone indoors is at: the bed they lie in, the seat they sit on,
   * the work or fire they stand at. Undefined for anyone just standing about. */
  indoorUse(id: string, pos: Position): (Spot & { role: SpotRole; cooking?: boolean }) | undefined {
    const room = pos.space === "outside" ? undefined : this.interiorOf(pos.space);
    if (!room) return undefined;
    const sent = this.indoorUses.get(id);
    if (sent && sent.space === pos.space && sent.x === pos.x && sent.y === pos.y) return sent;
    // Placed before this engine was: read it off where they are.
    return spotsAt(room, pos.x, pos.y)[0];
  }
  /** Where someone indoors stands: by their bed at night, at the household's
   * work while working, at the fire to cook or eat, else a seat; never on
   * top of anyone else, and facing what they are at. */
  indoorSpot(a: Actor, space: string, label = "", index = 0): Position {
    const room = this.interiorOf(space);
    if (!room) return { x: 3 + (index % 4), y: 3, space };
    const l = label.toLowerCase();
    const trade = livelihoodOf(this.world.pack, a)?.activity.toLowerCase().split(/\s+/)[0];
    // In a taproom the household serves while it is up, and nobody else is put to bed.
    const serving = room.params.program === "serve" || room.params.program === "shop", resident = this.household(a.householdId)?.residence === space;
    const rite = worshipAct(room.observance, label, this.state.clock);
    const wing = rite && (room.rooms.find(b => b.role === rite.room) ?? room.rooms[0]);
    const inWing = (p: Point) => !wing || roomAt(room, p.x, p.y) === wing;
    const duty = wardDuties.find(d => d.label === label);
    const duties = duty && (duty.supplies ? ["basin"] : ["bed","mat"]);
    const teaching = room.rooms.some(b => b.role === "classroom") && this.world.activitySites?.(a.id)?.employment?.kind === "school";
    const stall = room.institution === "bazaar" && (label === "Minding the stall" || label === "Looking over the wares");
    const clerk = room.institution === "magistracy" && /record|writing/i.test(label);
    const hearing = room.institution === "magistracy" && /holding (court|office)/i.test(label);
    // In a house kept as a shop one person minds the counter by day; the rest of the household keeps to the rooms behind.
    const keeper = this.shopKeeper(space, a);
    const minding = this.mindsCounter(a, space, l);
    const crafting = room.craft.length > 0 && label === livelihoodOf(this.world.pack, a)?.activity;
    const stations = minding ? room.work.filter(s => s.kind === "shopcounter" || s.kind === "bar") : crafting ? room.craft : stall ? room.work.filter(s => s.kind === "shopcounter" && s.facing === (label === "Minding the stall" ? 2 : 0)) :
      clerk || hearing ? room.work.filter(s => roomAt(room,s.x,s.y)?.role === (clerk ? "work" : "hall")) :
      duties || teaching ? room.work.filter(s => (duties || ["altar"]).includes(s.kind)) : room.work;
    const sleeping = this.asleep(a, space, label);
    const cooking = !sleeping && !minding && /cook|eat|meal|supper|breakfast|dinner|hearth|fire|kitchen/.test(l);
    const working = !sleeping && !cooking && (!!duties || teaching || stall || clerk || hearing || minding || (serving && resident && !keeper && (a.age ?? 30) >= 14) || (!!trade && l.includes(trade)) || /work|weav|spin|pott|writ|sew|mend|grind|count|trad|keep|craft|carv|brew|bak/.test(l));
    const pupil = l === "at school" && room.rooms.some(b => b.role === "classroom");
    const servingMeal = !!room.observance?.diner && rite === room.observance.visit;
    const order = rite ? [servingMeal ? room.fire.filter(inWing) : rite.at ? room.work.filter(s => s.kind === rite.at && inWing(s)) : room.seats.filter(s => inWing(s))] : pupil ? [room.seats.filter(s => s.kind === "pew"), room.seats] : sleeping ? [room.beds] : working ? [stations, room.fire, room.seats] : cooking ? [room.fire, room.seats]
      : serving && !resident ? [room.seats.filter((s) => s.on), room.seats, room.fire] : [room.seats, room.fire, room.work];
    const front = !crafting && keeper && keeper !== a.id && (resident || working) ? room.rooms[0] : undefined;
    const lists = front ? order.map(list => list.filter(s => s.kind !== "shopcounter" && roomAt(room, s.x, s.y) !== front)) : order;
    const taken = new Set(
      [this.state.player, ...this.state.actors]
        .filter((o) => o !== a && o.pos.space === space)
        .map((o) => `${o.pos.x},${o.pos.y}`),
    );
    const moved = this.movedFurnishings(room,space);
    for (const [n, list] of lists.entries()) {
      const free = list.filter((p) => !taken.has(`${p.x},${p.y}`) && !moved.has(p.propId) && (p.on || !this.blocked(p.x, p.y, space)));
      if (!free.length) continue;
      // The front of the work goes to whoever works it; seats and beds are shared out.
      const row = rite?.row && free.filter(s => s.kind === "prayer").sort((a,b) => a.y-b.y || a.x-b.x)[0];
      const beds = sleeping ? free.filter(s => !!room.plan.rooms[room.props[s.propId]?.room ?? 0]?.childSleepsHere === ((a.age ?? 99) < 12)) : [];
      const spot = beds.length ? beds[index % beds.length] : row || (rite || duties || teaching || stall ? free[Math.floor(random(this.state.manifest.seed, "shift-station", a.id, label) * free.length)] : n === 0 && working ? free[0] : free[index % free.length]);
      a.direction = spot.facing;
      delete a.facing;
      const of = order[n];
      this.indoorUses.set(a.id, { ...spot, on: rite && spot.kind === "prayer" ? undefined : spot.on, role: of === room.beds ? "bed" : rite?.at || of === stations ? "work" : servingMeal || of === room.fire ? "fire" : "seat", space, cooking });
      return { x: spot.x, y: spot.y, space };
    }
    const exit = `${room.exit.x},${room.exit.y}`;
    // Whoever has no bed sleeps on the floor, near the fire if there is one.
    const warm = room.fire[0] ?? room.entry;
    const floor = [...room.walk]
      .map((k) => k.split(",").map(Number))
      .filter(([x, y]) => !taken.has(`${x},${y}`) && `${x},${y}` !== exit && !this.blocked(x, y, space) && !(x === room.entry.x && y === room.entry.y) && inWing({x,y}) && (!front || roomAt(room, x, y) !== front))
      .sort(([ax, ay], [bx, by]) => (sleeping ? Math.hypot(ax - warm.x, ay - warm.y) - Math.hypot(bx - warm.x, by - warm.y) : 0));
    // A standing congregation fills the nave below the chancel, front rows first, facing the altar.
    const altar = wing ? room.props.find(q => room.rooms[q.room ?? 0] === wing && q.kind === "altar") :
      room.params.program === "rows" ? room.props.find(q => q.kind === "altar") : undefined;
    if (altar && room.params.shape === "terrace" && room.params.styles.altar !== "ahu") {
      const path = floor.filter(([x,y]) => {
        const edge = stupaPathEdge(room.params, (x-ROOM_ORIGIN)*16+8, (y-ROOM_ORIGIN)*16+8);
        return edge >= -19 && edge <= 0;
      });
      if (path.length) {
        const [x,y] = path[index % path.length];
        const dx = x-ROOM_ORIGIN+.5-room.params.w/2, dy = y-ROOM_ORIGIN+.5-room.params.d/2;
        a.direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 0) : dy > 0 ? 3 : 1;
        return {x,y,space};
      }
    }
    if (altar && !sleeping && room.params.shape !== "terrace") {
      const head = altar.y + ROOM_ORIGIN + 3, mid = altar.x + ROOM_ORIGIN + altar.w / 2;
      const nave = floor.filter(([, y]) => y >= head).sort(([ax, ay], [bx, by]) => ay - by || Math.abs(ax + 0.5 - mid) - Math.abs(bx + 0.5 - mid));
      if (nave.length) {
        a.direction = 0;
        const at = rite ? Math.floor(random(this.state.manifest.seed, "nave", space, a.id) * Math.ceil(nave.length * .72)) : 0;
        return { x: nave[at][0], y: nave[at][1], space };
      }
    }
    if (rite) a.direction = 0;
    const [x, y] = floor[rite && floor.length ? (index * 13 + 7) % floor.length : sleeping ? index % Math.min(3, floor.length || 1) : 0] ?? exit.split(",").map(Number);
    if (sleeping) this.indoorUses.set(a.id, { x, y, facing: 2, kind: "mat", propId: -1, on: "bed", role: "bed", space });
    else if (rite && rite === room.observance?.diner) this.indoorUses.set(a.id, {x,y,facing:2,kind:"mat",propId:-1,on:"floor",role:"seat",space});
    else this.indoorUses.delete(a.id);
    return { x, y, space };
  }
  /** Walls, water and built-in pieces: what stands there whatever anyone moves. */
  private ground(x: number, y: number, space: string) {
    const key = `${space}:${x},${y}`;
    let fixed = this.terrainCollision.get(key);
    if (fixed === undefined) {
      const cave = complexGround(this.complex, space, x, y) ?? (space.startsWith("ship:") ? shipGround(this.ships, space, x, y) : undefined);
      const room = space === "outside" || cave !== undefined ? undefined : this.interiorOf(space);
      fixed = cave ?? (room ? !room.floor.has(`${x},${y}`) : this.world.blocked(x, y, space));
      trimCache(this.terrainCollision, 16384);
      this.terrainCollision.set(key, fixed);
    }
    return fixed;
  }
  blocked(x: number, y: number, space = this.state.player.pos.space, exceptVehicle?: string) {
    const key = `${space}:${x},${y}`;
    return (
      (this.ground(x, y, space) && !(space === "outside" && this.carGone(x, y))) ||
      (space === "outside" && !!this.trafficAt?.(x, y)) ||
      (space==="outside" && this.motorVehicles().some(o=>o.motor && o.id!==exceptVehicle &&
        Math.abs(o.pos.x-x)<=4 && Math.abs(o.pos.y-y)<=4 &&
        motorBody(o.pos,o.motor).some(c=>c.x===x && c.y===y))) ||
      (space === "outside" && this.gateShut(x, y)) ||
      (!!caveBeastAt(this.state, space, x, y)) ||
      (
        this.tickObstacles?.get(key) ??
        (this.tickObstacles ? [] : this.state.objects)
      ).some(
        (o) =>
          (isShutBarrier(o) ||
            (!!o.prop &&
              !!propDefs[o.prop]?.solid &&
              !o.carriedBy &&
              !o.broken &&
              !o.depleted &&
              !(o.open && propDefs[o.prop]?.act?.clears) &&
              !o.submerged)) &&
          o.pos.space === space &&
          covers(o, x, y),
      )
    );
  }
  traversal(
    from: Position,
    dx: number,
    dy: number,
    jump?: "short" | "long",
    running?: boolean,
  ): LeapResult | { kind: "blocked"; reason: string } {
    const to = { x: from.x + dx, y: from.y + dy };
    const clear = (p: Point) => !this.blocked(p.x, p.y, from.space);
    if (jump) {
      const sample = (x: number, y: number) => {
        const cell =
          from.space === "outside" && this.world.topography
            ? this.world.topography(x, y)
            : { height: 0, surface: "grass" as const };
        if (!cell) return cell;
        const water = cell.surface === "water" && !cell.bridge;
        const blocking = this.state.objects.filter(
          (o) =>
            o.pos.space === from.space &&
            o.pos.x === x &&
            o.pos.y === y &&
            (isShutBarrier(o) ||
              (!!o.prop &&
                !!propDefs[o.prop]?.solid &&
                !o.carriedBy &&
                !o.broken)),
        );
        // A pot or a basket is cleared in the air; a loom or a well is not.
        // A hen is cleared in the air like a pot; a sheep is not.
        const beast = from.space === "outside" ? this.faunaAt(x, y) : undefined;
        const beastMass = beast
          ? faunaCombat(faunaProfile(beast.g.speciesId)!).mass
          : 0;
        // A boulder is vaulted like a pot.
        const rock =
          from.space === "outside" &&
          isRock(this.world.decoration(x, y)?.sprite);
        const fence = x === to.x && y === to.y && this.fenceAhead(dx, dy);
        const overable =
          (blocking.length > 0 || !!beast || rock || fence) &&
          blocking.every((o) => lowProp(o)) &&
          beastMass === 0;
        const obstacle = (blocking.length > 0 || !!beast) && !overable;
        return {
          ...cell,
          over: overable || undefined,
          solid:
            (cell.solid && !((rock || fence) && overable)) ||
            obstacle ||
            (!water && !overable && !clear({ x, y })),
        };
      };
      const result = terrainJump(sample, from, to, jump, running);
      if (result.kind === "blocked") return result;
      const landing = {
        x: from.x + dx * result.distance,
        y: from.y + dy * result.distance,
      };
      return clear(landing) &&
        !(from.space === "outside" && this.faunaAt(landing.x, landing.y))
        ? result
        : { kind: "blocked", reason: "Something is in the way." };
    }
    if (from.space === "outside" && this.world.topography) {
      const sample = (x: number, y: number) => this.world.topography!(x, y);
      const result = terrainLeap(sample, from, to);
      // Props and gates sit above the terrain contract and still block a landing.
      if (result.kind === "blocked") return result;
      const landing =
        result.distance === 2 ? { x: to.x + dx, y: to.y + dy } : to;
      return clear(landing) &&
        !(from.space === "outside" && this.faunaAt(landing.x, landing.y))
        ? result
        : { kind: "blocked", reason: "Something is in the way." };
    }
    if (
      clear(to) &&
      !(
        dx &&
        dy &&
        (!clear({ x: to.x, y: from.y }) || !clear({ x: from.x, y: to.y }))
      )
    )
      return {
        kind: "hop",
        distance: 1,
        seconds: 3,
        reason: "You hop forward.",
      };
    // Without a terrain contract there is no way to tell a ditch from a wall,
    // so a jump reaches open ground only.
    return { kind: "blocked", reason: "There is no way over that." };
  }
  /** A knee-high prop in the next cell: what a step bumps into and a hop
   * clears. Diagonals count the corners too, since those block the step. */
  /** Something a running jump carries the player over: a low prop or a
   * boulder in the next cell. */
  vaultAhead(dx: number, dy: number) {
    const p = this.state.player.pos;
    return (
      !!this.lowPropAhead(dx, dy) ||
      this.fenceAhead(dx, dy) ||
      this.ditchAhead(dx, dy) ||
      (p.space === "outside" &&
        isRock(this.world.decoration(p.x + dx, p.y + dy)?.sprite))
    );
  }
  /** An irrigation channel in the next cell: a stride wide. */
  ditchAhead(dx: number, dy: number) {
    const p = this.state.player.pos;
    const c = p.space === "outside" ? this.world.topography?.(p.x + dx, p.y + dy) : undefined;
    return c?.surface === "water" && !c.bridge && c.waterVisual?.kind === "canal";
  }
  fenceAhead(dx: number, dy: number) {
    const p = this.state.player.pos;
    if (p.space !== "outside" || !this.world.topography) return false;
    const x = p.x + dx, y = p.y + dy;
    const field = (cx: number, cy: number) => this.world.topography!(cx, cy)?.field;
    const tier = (cx: number, cy: number) => this.world.topography!(cx, cy)?.height;
    return [...boundaryGraph(field, x, y, x + 1, y + 1, tier).values()].some(
      (node) => node.cx === x && node.cy === y && node.links !== 0,
    );
  }
  lowPropAhead(dx: number, dy: number) {
    const p = this.state.player.pos;
    const at = (x: number, y: number) =>
      this.state.objects.find(
        (o) =>
          o.pos.space === p.space &&
          o.pos.x === x &&
          o.pos.y === y &&
          lowProp(o),
      );
    return at(p.x + dx, p.y + dy);
  }
  /** What the player could climb from where they stand: a solid prop, a tree,
   * a building or wall, or ground one to three steps higher. Adjacent only —
   * you climb what you can reach. Ordered nearest first so the prompt is
   * predictable. A `to` cell means the climb ends standing there rather than
   * perched on top. */
  /** The cell a held tool lands on: the one the player faces. */
  facingCell(): Point {
    const p = this.state.player,
      d = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ][p.direction];
    return { x: p.pos.x + d[0], y: p.pos.y + d[1] };
  }
  heldTool() {
    return propDefs[heldObject(this.state)?.prop ?? ""]?.tool;
  }
  /** What a blow landing on this cell would find. Props first, then whoever
   * is standing there, then what grows on it, then the ground itself. */
  hitClass(
    x: number,
    y: number,
    space: string,
  ): { hit: HitClass; sprite?: string; prop?: WorldObject } {
    const prop = this.state.objects.find(
      (o) =>
        o.prop &&
        !o.carriedBy &&
        o.pos.space === space &&
        covers(o, x, y) &&
        o.id !== this.state.player.held,
    );
    if (prop) {
      const def = propDefs[prop.prop!];
      const material: Record<string, HitClass> = {
        clay: "pottery",
        glaze: "pottery",
        wood: "timber",
        metal: "metal",
        fiber: "fiber",
        plastic: "fiber",
        paper: "fiber",
      };
      const hit: HitClass = def?.fire
        ? "fire"
        : (material[def?.breakable ?? ""] ?? "timber");
      return { hit, sprite: prop.sprite, prop };
    }
    const actor = this.state.actors.find(
      (a) => a.pos.x === x && a.pos.y === y && a.pos.space === space,
    );
    if (actor) return { hit: "creature", sprite: actor.id };
    if (space === "outside") {
      if (this.faunaAt(x, y)) return { hit: "creature" };
      const plant = this.world.decoration(x, y);
      if (plant) {
        if (isRock(plant.sprite)) return { hit: "rock", sprite: plant.sprite };
        if (plant.sprite === STUMP_SPRITE || plant.sprite === LOGS_SPRITE)
          return { hit: "trunk", sprite: plant.sprite };
        const c = plantClass(plant.sprite);
        if (c === "grass") return { hit: "grass", sprite: plant.sprite };
        if (c === "shrub") return { hit: "brush", sprite: plant.sprite };
        if (c !== "none") return { hit: "tree", sprite: plant.sprite };
      }
      if (this.cropAt(x, y)) return { hit: "crop" };
    }
    return { hit: this.groundClass(x, y, space) };
  }
  /** The bare surface of a cell, with nothing standing on it. */
  groundClass(x: number, y: number, space: string): HitClass {
    return GROUND_HIT[this.world.terrain(x, y, space)] ?? "air";
  }
  /** The three cells a swing sweeps: what you face, and the corner to each
   * side of it. */
  private swingCone(direction: number, power = 0, reach = 0) {
    const p = this.state.player.pos;
    const d = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ][direction];
    // Perpendicular, for the two corners.
    const s = [-d[1], d[0]];
    // A spear: the cell faced and those beyond it, nothing to the sides.
    if (reach)
      return Array.from({ length: reach + (power ? 1 : 0) }, (_, i) => ({
        x: p.x + d[0] * (i + 1),
        y: p.y + d[1] * (i + 1),
      }));
    const front = [
      { x: p.x + d[0], y: p.y + d[1] },
      { x: p.x + d[0] - s[0], y: p.y + d[1] - s[1] },
      { x: p.x + d[0] + s[0], y: p.y + d[1] + s[1] },
    ];
    if (!power) return front;
    const sides = [
      { x: p.x - s[0], y: p.y - s[1] },
      { x: p.x + s[0], y: p.y + s[1] },
    ];
    if (power === 1) return [...front, ...sides];
    return [
      ...front,
      ...sides,
      { x: p.x - d[0], y: p.y - d[1] },
      { x: p.x - d[0] - s[0], y: p.y - d[1] - s[1] },
      { x: p.x - d[0] + s[0], y: p.y - d[1] + s[1] },
    ];
  }
  /** Frees the hand, whichever system was using it: an item goes back into
   * the inventory, a carried object down on the ground. */
  /** Empties a prop into the player's pack, for the renderer to throw out. */
  private spill(prop: WorldObject) {
    const p = this.state.player;
    const loot = Object.entries(prop.inventory)
      .filter(([, n]) => n! > 0)
      .map(([item, n]) => ({ item, n: n! }));
    for (const { item, n } of loot) {
      p.inventory[item] = (p.inventory[item] ?? 0) + n;
      prop.inventory[item] = 0;
    }
    return loot;
  }
  /** Why the rock on this tile cannot be lifted, or undefined if it can. */
  heaveProblem(target: string) {
    const at = this.tileAt(target);
    const p = this.state.player;
    if (!at || p.pos.space !== "outside") return "There is no rock there.";
    if (Math.max(Math.abs(at.x - p.pos.x), Math.abs(at.y - p.pos.y)) !== 1)
      return "Walk closer.";
    if (!isRock(this.world.decoration(at.x, at.y)?.sprite))
      return "There is no rock there.";
    return undefined;
  }
  /** Scenery rock to carried prop. Sometimes something was living under it. */
  private heave(target: string) {
    const at = this.tileAt(target)!;
    const p = this.state.player;
    this.emptyHands();
    this.editAt(at.x, at.y).stage = "clear";
    this.tilesChanged();
    const rock: WorldObject = {
      id: `stone-${at.x}-${at.y}-${this.state.clock}`,
      name: "Rock",
      kind: "monument",
      prop: "fieldStone",
      sprite: rockFrame(
        this.world.topography?.(at.x, at.y)?.habitat,
        random(this.state.manifest.seed, "rock-art", at.x, at.y),
        this.world.topography?.(at.x, at.y)?.rock,
      ),
      inventory: {},
      pos: copy(p.pos),
      carriedBy: "player",
    };
    this.state.objects.push(rock);
    p.held = rock.id;
    p.fatigue = Math.min(100, p.fatigue + 0.5);
    const loot: { item: string; n: number }[] = [];
    if (this.rng("heave") < 0.4) {
      const roll = this.rng("heave-find");
      const [item, n] =
        roll < 0.4
          ? ["pebble", 1 + Math.floor(this.rng("heave-n") * 3)]
          : roll < 0.62
            ? ["flint", 1]
            : roll < 0.8
              ? ["shell", 1]
              : roll < 0.9
                ? ["clay", 1]
                : roll < 0.97
                  ? ["obsidian", 1]
                  : ["coin", 1];
      if (this.item(item as string)) {
        p.inventory[item as string] =
          (p.inventory[item as string] ?? 0) + (n as number);
        loot.push({ item: item as string, n: n as number });
      }
    }
    this.lastHeave = { at, loot };
    this.advance(3);
    this.event(
      loot.length
        ? `You heave the rock up. Underneath: ${listing(loot.map(({ item, n }) => this.lootName(item, n)))}.`
        : "You heave the rock up over your head.",
    );
  }
  /** The last rock lifted, for the renderer's strain and spill. */
  lastHeave?: { at: Point; loot: { item: string; n: number }[] };
  private emptyHands() {
    const p = this.state.player;
    if (p.heldItem) {
      if (p.heldItem === "torch" && p.torchOut !== undefined) {
        delete p.torchOut;
        p.inventory.torch = Math.max(0, (p.inventory.torch ?? 0) - 1);
        if (!p.inventory.torch) delete p.inventory.torch;
      } else {
        p.inventory[p.heldItem] = (p.inventory[p.heldItem] ?? 0) + 1;
      }
      delete p.heldItem;
    }
    const carried = this.state.objects.find((o) => o.id === p.held);
    if (carried) {
      carried.pos = this.dropSpot() ?? copy(p.pos);
      delete carried.carriedBy;
    }
    delete p.held;
  }
  /** One blow's worth of damage to a prop. Returns what became of it. */
  private hurtProp(
    prop: WorldObject,
    hit: HitClass,
    blows = 1,
    push?: readonly number[],
  ): "broke" | "damaged" | "tipped" | "leaned" | undefined {
    const def = propDefs[prop.prop!];
    if (!def) return undefined;
    if (def.topples && !prop.tipped && !prop.broken) {
      // A bin dents as it goes over; the next blows break it where it lies.
      if (def.breakable) prop.damage = (prop.damage ?? 0) + blows;
      const [dx, dy] = push ?? [[0, -1], [1, 0], [0, 1], [-1, 0]][this.state.player.direction];
      return this.tiltProp(prop, dx, dy);
    }
    if (def.breakable && !prop.broken) {
      this.propOwnership(prop, "break");
      prop.damage = (prop.damage ?? 0) + blows;
      if (prop.damage < (toughness(hit) ?? 2)) return "damaged";
      prop.broken = true;
      prop.open = true;
      prop.depleted = false;
      prop.sprite = brokenSprite(prop.id, def.breakable);
      return "broke";
    }
    if (def.tips && !prop.tipped) {
      this.propOwnership(prop, "break");
      prop.tipped = true;
      prop.open = true;
      return "tipped";
    }
    return undefined;
  }
  /** The last swing's hits, for the renderer. Read by serial, like a leap. */
  lastSwing?: {
    hits: Hit[];
    tool: ToolClass;
    direction: number;
    creatures: CreatureHit[];
    /** 0 a plain swing, 1 a half circle, 2 all the way round. */
    power: number;
    /** A spear goes straight in rather than round. */
    thrust: boolean;
    /** Brought down out of a jump. */
    plunge: boolean;
  };
  /** Clock until which a fight is on. The runtime keeps the world ticking
   * through it instead of letting an idle player freeze the animals. */
  combatUntil = 0;
  private rangeBonus() {
    const strength = (this.state.manifest.survival ? this.stats() : statsOf(this.state.manifest.seed, this.state.player)).strength;
    return (
      (strength >= 70 ? 2 : strength >= 45 ? 1 : 0) +
      marksmanReach(this.skillLevel("marksmanship")) +
      (this.knows("long-arm") ? 1 : 0)
    );
  }
  bowRange() {
    const held = this.state.player.heldItem ?? "";
    return (launchers[held]?.range ?? (held === "sling" ? 8 : 10)) + this.rangeBonus();
  }
  /** What a bow or sling in hand would loose next. */
  ammo() {
    const p = this.state.player;
    const launcher = launchers[p.heldItem ?? ""];
    if (launcher) return p.inventory[launcher.ammo] ? launcher.ammo : undefined;
    if (p.heldItem === "sling")
      return ["pebble", "river-rock", "flint", "obsidian"].find((i) => p.inventory[i]);
  }
  /** What is in the hand, as something to throw. */
  missile() {
    const held = heldObject(this.state);
    const missile = missileOf({
      prop: held?.prop,
      item: held ? undefined : this.state.player.heldItem,
      mass: propDefs[held?.prop ?? ""]?.shove?.mass,
    });
    return { ...missile, range: missile.range + this.rangeBonus() };
  }
  /** The cells a throw crosses, ending where it comes down: short of a wall,
   * or on the first animal in the way. The renderer aims with this too. */
  throwPath(dx: number, dy: number, reach?: number, run?: boolean) {
    const p = this.state.player.pos;
    const most = Math.min(reach ?? (run ? 6 : 3) + this.rangeBonus(), this.missile().range);
    return this.projectilePath({ x: p.x + dx * most, y: p.y + dy * most }, most);
  }
  projectilePath(target: Point, range: number) {
    const p = this.state.player.pos;
    const dx = target.x - p.x, dy = target.y - p.y;
    const distance = Math.max(Math.abs(dx), Math.abs(dy));
    if (!distance) return [];
    const scale = Math.min(1, range / distance);
    const end = { x: Math.round(p.x + dx * scale), y: Math.round(p.y + dy * scale) };
    const cells: Point[] = [];
    let x = p.x, y = p.y;
    const sx = Math.sign(end.x - x), sy = Math.sign(end.y - y);
    const ax = Math.abs(end.x - x), ay = Math.abs(end.y - y);
    let error = ax - ay;
    while (x !== end.x || y !== end.y) {
      const twice = error * 2;
      if (twice > -ay) { error -= ay; x += sx; }
      if (twice < ax) { error += ax; y += sy; }
      if (this.blocked(x, y, p.space)) break;
      cells.push({ x, y });
      if (p.space === "outside" && this.faunaAt(x, y)) break;
    }
    return cells;
  }
  /** Something within a swing's reach that a swing would do anything to. */
  swingFinds() {
    const p = this.state.player;
    const held = heldObject(this.state);
    const item = !held && p.heldItem ? this.item(p.heldItem)?.hand : undefined;
    const reach = weaponOf(held?.prop, item).reach;
    return [0, 1, 3].some((turn) =>
      this.swingCone((p.direction + turn) % 4, 0, reach).some(
        (c) =>
          !["air", "grass", "soil", "sand", "snow", "stone"].includes(
            this.hitClass(c.x, c.y, p.pos.space).hit,
          ),
      ),
    );
  }
  /** Holding something made to be swung, which is no bar to jumping. */
  armed() {
    const def = propDefs[heldObject(this.state)?.prop ?? ""];
    return !!def?.strike && !def.container;
  }
  /** Whoever is standing on a cell: a person, or an animal, or neither. The
   * renderer asks after a refused step, to know what the player walked into. */
  creatureAt(x: number, y: number, space = this.state.player.pos.space) {
    const actor = this.state.actors.find(
      (a) => a.pos.space === space && a.pos.x === x && a.pos.y === y,
    );
    if (actor) return { actor };
    const beast = space === "outside" ? this.faunaAt(x, y) : undefined;
    return beast ? { species: beast.g.speciesId } : undefined;
  }
  /** An animal standing on a cell. One in the air is out of reach. */
  private faunaAt(x: number, y: number) {
    for (const g of this.state.fauna ?? []) {
      if (Math.abs(g.pos.x - x) > 24 || Math.abs(g.pos.y - y) > 24) continue;
      if (aerialStates.has(g.state)) continue;
      const m = memberAt(g, x, y);
      if (m) return { g, m };
    }
    return undefined;
  }
  /** One blow on one animal: damage, the shove, and what the herd makes of
   * it. `share` is 1 for the cell faced and less for the corners of the arc. */
  private strikeFauna(
    g: FaunaGroup,
    m: FaunaMember,
    weapon: Weapon,
    d: readonly number[],
    share: number,
  ): CreatureHit | undefined {
    // A spear set against a charge takes the animal's own weight.
    const braced =
      !!weapon.brace && g.attack?.phase === "charge" && g.attack.n === m.n;
    const profile = faunaProfile(g.speciesId);
    if (!profile) return undefined;
    const seed = this.state.manifest.seed;
    ensureVitals(seed, g);
    const combat = faunaCombat(profile);
    const strength = (this.state.manifest.survival ? this.stats() : statsOf(this.state.manifest.seed, this.state.player)).strength;
    const crit = this.rng("combat-crit") < (this.knows("clean-kill") ? 0.2 : 0.1);
    let damage = Math.max(
      1,
      Math.round(
        weapon.damage *
          (0.7 + strength * 0.006) *
          (0.8 + this.rng("combat-roll") * 0.4) *
          share *
          (crit ? 2 : 1) *
          (braced ? weapon.brace! : 1) *
          (1 + this.skillLevel("hunting") * PER_LEVEL.huntingDamage) *
          (combat.mass >= 2 && this.knows("big-game") ? 1.33 : 1) *
          (this.injured() ? 0.7 : 1),
      ),
    );
    const reach = Math.min(
      3,
      Math.max(0, weapon.knock + 1 + (crit ? 1 : 0) - combat.mass),
    );
    const from = { x: m.x, y: m.y };
    let to = from,
      slammed = false;
    for (let i = 1; i <= reach; i++) {
      const next = { x: from.x + d[0] * i, y: from.y + d[1] * i };
      if (
        this.actorAt({ ...next, space: "outside" }, "") ||
        this.faunaAt(next.x, next.y) ||
        !stepAllowed(
          {
            blocked: (x, y) => this.blocked(x, y, "outside"),
            canCross: this.world.canCross
              ? (a, b) => this.world.canCross!(a, b)
              : undefined,
            topography: this.world.topography
              ? (x, y) => this.world.topography!(x, y)
              : undefined,
          },
          profile,
          to,
          next,
        )
      ) {
        slammed = true;
        break;
      }
      to = next;
    }
    // Thrown against a wall or another animal hurts more than the blow did.
    if (slammed) damage += Math.ceil(weapon.damage / 2);
    const clock = this.state.clock;
    const full = maxHp(g.speciesId, m.tier ?? "ordinary");
    m.hp = (m.hp ?? full) - damage;
    m.x = to.x;
    m.y = to.y;
    // A blow staggers a deer. It does not stagger an elephant, and nothing
    // is kept reeling by blow after blow: it gets its feet under it between.
    const reels = combat.mass < 4 && (m.stun ?? 0) + 12 <= clock;
    if (reels) m.stun = clock + (weapon.stun ?? 6);
    const killed = m.hp <= 0;
    if (killed && g.members.length === 1 && this.state.plot?.refs?.beast === g.id) this.state.plot.fired.push("beast:slain");
    const hit: CreatureHit = {
      group: g.id,
      n: m.n!,
      species: g.speciesId,
      tier: m.tier ?? "ordinary",
      from,
      to,
      damage,
      crit,
      slammed,
      killed,
      hp: Math.max(0, m.hp),
      maxHp: full,
      feathered: profile.locomotion === "ground-and-flight",
      drops: [],
    };
    for (const o of this.state.objects) {
      const inAnimal = o.projectile?.lodgedIn;
      if (inAnimal?.group !== g.id || inAnimal.n !== m.n) continue;
      o.pos.x = to.x;
      o.pos.y = to.y;
    }
    // A fight breaking out turns heads, once, not on every blow.
    if (clock >= this.combatUntil)
      for (const w of this.witnesses(12)) this.cue(w.id, "alarm", from);
    this.combatUntil = clock + 90;
    // A blow breaks whatever it was in the middle of.
    if (reels && g.attack?.n === m.n) {
      g.attack = { n: m.n!, phase: "recover", until: clock + 12 };
      m.pose = undefined;
    }
    this.strikeOwned(g, killed, { ...from, space: "outside" });
    // Practice is the blow that lands; the lesson is the animal brought down.
    if (!g.owner)
      this.grantXp(
        "hunting",
        Math.min(damage, full) * 0.5 +
          (killed ? full * 1.5 * TIERS[m.tier ?? "ordinary"].yield : 0),
      );
    if (killed) {
      g.members.splice(g.members.indexOf(m), 1);
      const p = this.state.player;
      for (const [item, n] of Object.entries(combat.yields)) {
        const def = this.items[item];
        const count = Math.max(
          1,
          Math.round(n * TIERS[m.tier ?? "ordinary"].yield),
        ) + (this.knows("butcher") ? 1 : 0);
        if (!def) continue;
        p.inventory[item] = (p.inventory[item] ?? 0) + count;
        hit.drops.push({ item, count, sprite: def.sprite });
      }
      const took = hit.drops
        .map((d) => `${d.count} ${this.items[d.item].name.toLowerCase()}`)
        .join(", ");
      this.event(
        `You kill ${m.name ?? `the ${faunaName(g, m)}`}.${took ? ` You take ${took}.` : ""}`,
      );
      const trade = this.trade();
      if (!g.owner && profile?.category === "wild" && combat.yields.meat && trade?.process.steps[trade.stage]?.scene === "hunt")
        for (const _ of this.doWork(true)) {}
      const legend = this.state.legends?.[legendKey(g.id, m.n!)];
      if (legend) legend.slain = clock;
    }
    const lead = g.members[0];
    if (lead) g.pos = { x: lead.x, y: lead.y, space: "outside" };
    // An animal that fights does so until it is badly hurt or one of its own
    // is down. Everything else bolts. A kept one runs from the first blow and
    // only turns if it is struck again while it is still running.
    const fights =
      combat.temper !== "bolt" &&
      !killed &&
      m.hp > full * 0.3 &&
      (profile.category === "wild" || (g.hurtUntil ?? 0) > clock);
    if (!killed) this.cue(`${g.id}-${m.n}`, fights ? "anger" : "alarm", from);
    if (fights) {
      g.provoked = clock + 240;
      g.hurtUntil = undefined;
    } else {
      g.provoked = undefined;
      g.attack = undefined;
      for (const o of g.members) o.pose = undefined;
      g.hurtUntil = clock + 180;
      g.panic = 1;
      g.alarm = clock;
      g.target = undefined;
      g.fright = { ...from, space: "outside" };
      if (profile.locomotion !== "ground-and-flight" && profile.art.flee) {
        g.state = "flee";
        g.since = clock;
      }
    }
    return hit;
  }
  /** What a set snare has caught by now. A night out is the usual set; a
   * snare looked at after an hour has caught nothing. */
  private checkSnare(snare: WorldObject) {
    const hours = (this.state.clock - snare.laid!) / 3600;
    const setting = this.state.manifest.setting;
    const game = (setting ? faunaAt(setting) : []).filter((f) => f.category === "wild" && f.prey === "small-animal" && faunaCombat(f).yields.meat);
    const odds = hours < 3 ? 0 : Math.min(0.75, (hours / 12) * 0.6);
    const caught = game.length && this.rng(`snare-${snare.id}`) < odds
      ? game[Math.floor(this.rng(`snare-kind-${snare.id}`) * game.length)]
      : undefined;
    if (!caught) {
      this.event(hours < 3 ? "You take up the snare. It has had no time to catch anything." : "The snare is empty. You take it up.");
      return;
    }
    const took: string[] = [];
    for (const [item, n] of Object.entries(faunaCombat(caught).yields)) {
      if (!this.items[item] || !n) continue;
      this.state.player.inventory[item] = (this.state.player.inventory[item] ?? 0) + n;
      took.push(`${n} ${this.items[item].name.toLowerCase()}`);
    }
    this.grantXp("hunting", 6);
    const name = caught.label.replace(/ study$/, "").toLowerCase();
    this.event(`The snare has caught ${/^[aeiou]/.test(name) ? "an" : "a"} ${name}. You take ${took.join(", ")}.`);
  }
  /** The hawk off the fist at whatever is nearest the mark, a bird or
   * something the size of a hare. It binds to it or misses, and comes back. */
  private flyHawk(target: Point) {
    const p = this.state.player;
    const from = { x: p.pos.x, y: p.pos.y };
    const span = Math.hypot(target.x - from.x, target.y - from.y) || 1;
    const k = Math.min(1, 12 / span);
    const mark = { x: Math.round(from.x + (target.x - from.x) * k), y: Math.round(from.y + (target.y - from.y) * k) };
    p.direction = Math.abs(mark.y - from.y) > Math.abs(mark.x - from.x) ? (mark.y < from.y ? 0 : 2) : mark.x > from.x ? 1 : 3;
    let found: { g: FaunaGroup; m: FaunaMember; d: number } | undefined;
    if (p.pos.space === "outside")
      for (const g of this.state.fauna ?? []) {
        const profile = faunaProfile(g.speciesId);
        if (!profile || g.owner || profile.category !== "wild" || faunaCombat(profile).mass >= 2) continue;
        if (profile.prey !== "small-animal" && profile.locomotion !== "ground-and-flight") continue;
        for (const m of g.members) {
          const d = Math.hypot(m.x - mark.x, m.y - mark.y);
          if (d <= 3 && (!found || d < found.d)) found = { g, m, d };
        }
      }
    const binds = !!found && this.rng("hawk") < 0.55 + this.skillLevel("hunting") * 0.05;
    const creature = binds ? this.strikeFauna(found!.g, found!.m, { damage: 999, knock: 0 }, [0, 0], 1) : undefined;
    if (creature) this.state.fauna = this.state.fauna?.filter((g) => g.members.length);
    else if (found) {
      found.g.panic = 1;
      found.g.alarm = this.state.clock;
    }
    const to = found ? { x: found.m.x, y: found.m.y } : mark;
    this.lastThrow = {
      from, to, sprite: "hawk", launcher: "hawk", creature,
      hit: { at: to, hit: creature ? "creature" : "air", kind: creature ? "flinch" : "whoosh", solid: false, damaged: !!creature },
    };
    this.grantXp("hunting", creature ? 6 : 1);
    if (!found) this.event("You cast off the hawk. It finds nothing and comes back to the fist.");
    else if (!creature) this.event("The hawk stoops and misses, and comes back to the fist.");
    this.advance(10);
  }
  /** Skill gains since the UI last looked. Never saved. */
  skillGains: SkillGain[] = [];
  private gainSerial = 0;
  /** The player's skills, rolled from their occupation the first time. */
  skills() {
    const p = this.state.player;
    return (p.skills ??= startingSkills(this.state.manifest.seed, p));
  }
  skillLevel(skill: SkillId) {
    return levelOf(this.skills()[skill]);
  }
  knows(id: TechniqueId) {
    return !!this.state.player.techniques?.includes(id);
  }
  /** Milestones reached with a technique still to choose. */
  pendingPicks() {
    const known = this.state.player.techniques ?? [];
    const picks = pendingPicks(this.skills(), known);
    // What someone taught by working alongside: the first choice in that skill not yet made.
    for (const skill of this.state.player.taught ?? []) {
      if (picks.some((x) => x.skill === skill)) continue;
      for (const tier of TECHNIQUE_TIERS) {
        const all = optionsAt(skill, tier);
        if (all.some((id) => known.includes(id))) continue;
        const options = all.filter((id) => technique(id).ready !== false);
        if (options.length >= 2) picks.push({ skill, tier, options });
        break;
      }
    }
    return picks;
  }
  /** Experience for work done. The attribute behind a skill makes it come a
   * little easier or harder: 0.8 to 1.2 across the range. */
  grantXp(skill: SkillId, amount: number) {
    if (amount <= 0) return;
    const skills = this.skills();
    const aptitude =
      0.8 +
      (this.state.manifest.survival ? this.stats() : statsOf(this.state.manifest.seed, this.state.player))[SKILLS[skill].stat] *
        0.004;
    const before = skills[skill] ?? 0;
    const xp = before + amount * aptitude;
    const b = this.state.baby;
    if (b?.with === "player" && b.mood !== "asleep" && skill !== "wayfaring")
      (b.seen ??= {})[skill] = (b.seen[skill] ?? 0) + amount;
    skills[skill] = xp;
    const level = levelOf(xp);
    const rose = level > levelOf(before);
    // Small gains from walking would drown the toast; they still count.
    if (amount >= 1 || rose) {
      this.skillGains.push({
        serial: ++this.gainSerial,
        skill,
        amount,
        xp,
        level: rose ? level : undefined,
      });
      if (this.skillGains.length > 12) this.skillGains.shift();
    }
    if (rose)
      this.event(
        `${SKILLS[skill].name} ${level}: ${rankOf(level).toLowerCase()}. ${SKILLS[skill].perk(level)}.`,
      );
  }
  /** A practised hand sometimes gets two blows' work out of one. */
  private deft(skill: SkillId) {
    const twice =
      (skill === "woodcraft" && this.knows("clean-cut")) ||
      (skill === "stonework" && this.knows("heavy-hand"));
    return this.rng(`deft-${skill}`) <
      this.skillLevel(skill) * PER_LEVEL.deftBlow * (twice ? 2 : 1)
      ? 1
      : 0;
  }
  private injured() {
    const injury = this.state.player.injury;
    if (injury && injury.until <= this.state.clock) {
      delete this.state.player.injury;
      const def = injuryDef(injury.id), year = this.world.pack.setting?.year ?? 1500;
      // An unset leg before modern surgery knits as it lies, often short or bent.
      if (def?.bone && def.part === "leg" && def.grade === 3 && !injury.set && this.rng(`knit:${injury.since}`) < (year >= 1900 ? 0.2 : 0.5)) {
        this.scar("crooked-leg");
        this.event(`Your ${def.name.replace(/^an? /, "")} has knit, but crooked. You will limp for the rest of your life.`);
      } else this.event(`Your ${injury.name.replace(/^an? /, "")} has mended.`);
      return false;
    }
    return !!injury;
  }
  /** How loud the player is to an animal: 1 is a person walking in plain
   * view. Running carries; standing still, and practice, do not. */
  private noise() {
    const since = this.state.clock - this.lastStep.clock;
    const gait = since > 4 ? 0.55 : this.lastStep.run ? 1.3 : 0.8;
    const b = this.state.baby;
    const baby = b?.with !== "player" ? 1 : b.mood === "crying" ? 2.4 : b.mood === "fussing" ? 1.4 : 1;
    return (
      gait * baby *
      (1 - this.skillLevel("hunting") * PER_LEVEL.huntingQuiet) *
      (this.knows("stalker") ? 0.7 : 1) *
      (this.knows("calm-hand") && !this.lastStep.run ? 0.8 : 1)
    );
  }
  private lastStep = { clock: -99, run: false, dx: 0, dy: 0, steps: 0 };
  /** "slide" a turn that did not take on ice, "slip" a fall on it, "creak"
   * thin ice cracking underfoot, "plunge" going through. */
  lastImpact?: "collision" | "muck" | "slide" | "slip" | "creak" | "plunge";
  /** Ice the player has cracked or gone through, by "x,y", for the renderer. */
  iceBreaks = new Map<string, { x: number; y: number; hole: boolean; at: number }>();
  private rideEventSerial = 0;
  lastRideEvent?: {
    serial: number;
    kind: "mount" | "dismount" | "spur" | "calm" | "rear" | "buck" | "break" | "stubborn" | "feed" | "leap" | "crash";
    speciesId: string;
    voice: MountVoice;
    perfect?: boolean;
    combo?: number;
    from?: Point;
    to?: Point;
  };
  private emitRideEvent(
    kind: NonNullable<Engine["lastRideEvent"]>["kind"],
    speciesId: string,
    extra?: { perfect?: boolean; combo?: number; from?: Point; to?: Point },
  ) {
    const spec = mountSpec(speciesId);
    this.lastRideEvent = {
      serial: ++this.rideEventSerial,
      kind,
      speciesId,
      voice: spec?.voice ?? "horse",
      ...extra,
    };
  }
  /** Closest rideable animal within reach (2.2 tiles), preferring what the player faces. */
  mountableNear(): {
    target: string;
    groupId: string;
    memberN: number;
    speciesId: string;
    label: string;
    wild: boolean;
    x: number;
    y: number;
    blocked?: string;
  } | undefined {
    const p = this.state.player;
    if (p.pos.space !== "outside" || p.riding || p.drivingVehicle || p.afloat || p.perch || p.mount) return undefined;
    const facing = this.facingCell();
    let best: {
      score: number;
      entry: NonNullable<ReturnType<Engine["mountableNear"]>>;
    } | undefined;
    for (const g of this.state.fauna ?? []) {
      if (!isRideableSpecies(g.speciesId) || aerialStates.has(g.state)) continue;
      if (Math.abs(g.pos.x - p.pos.x) > 14 || Math.abs(g.pos.y - p.pos.y) > 14) continue;
      ensureVitals(this.state.manifest.seed, g);
      for (const m of g.members) {
        const d = Math.hypot(m.x - p.pos.x, m.y - p.pos.y);
        if (d > 2.25) continue;
        const n = m.n ?? 0;
        const look = faunaLook(g.speciesId, this.state.manifest.seed, g.id, String(n), this.world.pack.setting);
        const label = mountLabel({ speciesId: g.speciesId, form: g.form ?? look?.form, coat: g.coat ?? look?.coat, name: m.name });
        const blocked = m.young
          ? "Too young to carry a rider."
          : g.hitch
            ? "It is still in harness."
            : g.burrowed && g.burrowed > this.state.clock
              ? "It is indoors."
              : undefined;
        const onFacing = m.x === facing.x && m.y === facing.y;
        const score = (blocked ? 20 : 0) + (onFacing ? -2 : 0) + d;
        if (!best || score < best.score) {
          best = {
            score,
            entry: {
              target: `fauna:${g.id}:${n}`,
              groupId: g.id,
              memberN: n,
              speciesId: g.speciesId,
              label,
              wild: !g.owner && faunaProfile(g.speciesId)?.category === "wild",
              x: m.x,
              y: m.y,
              blocked,
            },
          };
        }
      }
    }
    return best?.entry;
  }
  /** A bicycle or motorcycle within arm's reach, preferring the one the player faces. */
  cycleNear(): { target: string; label: string; x: number; y: number; price?: number; theirs?: string; down: boolean } | undefined {
    const p = this.state.player;
    if (p.pos.space !== "outside" || p.riding || p.drivingVehicle || p.afloat || p.perch || p.mount) return undefined;
    const facing = this.facingCell();
    let best: { score: number; o: WorldObject } | undefined;
    for (const o of this.state.objects) {
      if (!o.cycle || o.carriedBy || o.pos.space !== "outside" || o.submerged) continue;
      const d = Math.max(Math.abs(o.pos.x - p.pos.x), Math.abs(o.pos.y - p.pos.y));
      if (d > 1) continue;
      const score = d + (o.pos.x === facing.x && o.pos.y === facing.y ? -2 : 0);
      if (!best || score < best.score) best = { score, o };
    }
    const o = best?.o;
    return o && { target: o.id, label: cycleLabel(o.cycle!), x: o.pos.x, y: o.pos.y, price: o.price, theirs: o.owner && o.owner !== "player" ? o.owner : undefined, down: !!o.tipped };
  }
  /** Stands the ridden cycle back on the map at `at`, or lays it down there. */
  private parkCycle(mount: PlayerMount, at: Point, down = false) {
    const { look, id, tuned } = mount.cycle!;
    let o = this.state.objects.find((x) => x.id === id);
    // Ridden in from another map: it has no object here yet.
    if (!o) this.state.objects.push((o = { id, name: cycleLabel(look), kind: "monument", sprite: "cycle", cycle: look, pos: { ...this.state.player.pos }, inventory: {}, claim: "landscape", owner: mount.owner }));
    delete o.carriedBy;
    o.pos = { space: "outside", x: at.x, y: at.y };
    if (down) o.tipped = true;
    else delete o.tipped;
    if (tuned) o.tuned = true;
    else delete o.tuned;
  }
  /** A ramp or mound under the wheels throws a cycle further than its rider could hop it. */
  cycleRampAt(x: number, y: number) {
    return this.state.objects.some((o) => o.pos.space === "outside" && o.pos.x === x && o.pos.y === y && propDefs[o.prop ?? ""]?.family === "bike-ramp");
  }
  private resolveMountTarget(target: string) {
    const parts = target.split(":");
    if (parts[0] === "fauna" && parts.length >= 3) {
      const n = Number(parts.at(-1));
      const groupId = parts.slice(1, -1).join(":");
      const g = this.state.fauna?.find((f) => f.id === groupId);
      if (g) {
        ensureVitals(this.state.manifest.seed, g);
        const m = g.members.find((x) => (x.n ?? 0) === n);
        if (m) return { g, m };
      }
    }
    const near = this.mountableNear();
    if (!near) return undefined;
    const g = this.state.fauna?.find((f) => f.id === near.groupId);
    if (!g) return undefined;
    const m = g.members.find((x) => (x.n ?? 0) === near.memberN);
    return m ? { g, m } : undefined;
  }
  /** Free adjacent cell to step down onto when dismounting an animal. */
  dismountMountCell(): Point | undefined {
    const p = this.state.player;
    const dirs: Point[] = [
      { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
      { x: 1, y: 1 }, { x: -1, y: 1 }, { x: 1, y: -1 }, { x: -1, y: -1 },
    ];
    for (const d of dirs) {
      const x = p.pos.x + d.x, y = p.pos.y + d.y;
      if (!this.offMap(x, y) && !this.blocked(x, y, "outside") && !this.faunaAt(x, y)) return { x, y };
    }
    return undefined;
  }
  /** Best treat available in hand or inventory to feed a mount. */
  mountTreatAvailable(): ItemId | undefined {
    const p = this.state.player;
    if (isMountTreat(p.heldItem)) return p.heldItem;
    for (const [id, count] of Object.entries(p.inventory)) {
      if ((count ?? 0) > 0 && isMountTreat(id as ItemId)) return id as ItemId;
    }
    return undefined;
  }
  /** Nearest hitching post, watering trough, or manger within 2 tiles of the player. */
  nearbyHorseFixture(family: "hitching-post" | "trough" | "manger" | "bike-rack" | "bike-pump") {
    const p = this.state.player;
    let best: { obj: WorldObject; dist: number } | undefined;
    for (const obj of this.state.objects) {
      if (obj.pos.space !== p.pos.space) continue;
      if (propDefs[obj.prop ?? ""]?.family !== family) continue;
      const dist = Math.max(Math.abs(obj.pos.x - p.pos.x), Math.abs(obj.pos.y - p.pos.y));
      if (dist <= 2 && (!best || dist < best.dist)) best = { obj, dist };
    }
    return best?.obj;
  }
  /** Nearest ostler, farrier, groom, horse-dealer, coachman, master-of-horse, or innkeeper within 3 tiles. */
  nearbyStablekeeper() {
    const p = this.state.player;
    let best: { actor: Actor; dist: number } | undefined;
    for (const a of this.state.actors) {
      if (a.kind !== "human" || a.dead || a.pos.space !== p.pos.space) continue;
      if (!/ostler|innkeeper|farrier|groom|caravaneer|muleteer|stable|horse|coachman|equerry|mir-akhor|saddler|domador/i.test(`${a.role} ${a.activity ?? ""}`)) continue;
      const dist = Math.hypot(a.pos.x - p.pos.x, a.pos.y - p.pos.y);
      if (dist <= 3.2 && (!best || dist < best.dist)) best = { actor: a, dist };
    }
    return best?.actor;
  }
  private restoreMount(mount: PlayerMount, at: Point, spooked = false, tetheredTo?: string) {
    const p = this.state.player;
    const dir = p.direction as 0 | 1 | 2 | 3;
    const member: FaunaMember = {
      x: at.x,
      y: at.y,
      direction: dir,
      n: mount.memberN,
      tier: mount.tier,
      hp: mount.hp,
      name: mount.name,
    };
    const existing = mount.groupId
      ? this.state.fauna?.find((g) => g.id === mount.groupId)
      : undefined;
    const rejoin =
      existing && !tetheredTo && Math.hypot(existing.pos.x - at.x, existing.pos.y - at.y) <= 8
        ? existing
        : undefined;
    if (rejoin) {
      rejoin.members.push(member);
      rejoin.pos = { space: "outside", x: at.x, y: at.y };
      rejoin.state = spooked ? "flee" : "idle";
      delete rejoin.tethered;
      if (spooked) {
        rejoin.panic = 0.85;
        rejoin.fright = { ...p.pos };
      } else if (mount.tamed) {
        rejoin.owner = mount.owner ?? "player";
        rejoin.home = { space: "outside", x: at.x, y: at.y };
        rejoin.homeRadius = Math.max(rejoin.homeRadius, 5);
        rejoin.nextDecisionAt = this.state.clock + 45;
      }
      return;
    }
    const id = existing || !mount.groupId ? `mount-${mount.speciesId}-${this.state.revision}` : mount.groupId;
    const group: FaunaGroup = {
      id,
      speciesId: mount.speciesId,
      members: [member],
      pos: { space: "outside", x: at.x, y: at.y },
      home: { space: "outside", x: at.x, y: at.y },
      homeRadius: tetheredTo ? 1 : 6,
      state: spooked ? "flee" : "idle",
      nextDecisionAt: this.state.clock + (spooked ? 2 : 55),
      stride: 0,
      since: this.state.clock,
      serial: mount.memberN + 1,
      ...(tetheredTo ? { tethered: tetheredTo } : {}),
      ...(mount.form ? { form: mount.form } : {}),
      ...(mount.coat ? { coat: mount.coat } : {}),
      ...(spooked ? { panic: 0.85, fright: { ...p.pos } } : {}),
      ...(mount.tamed ? { owner: mount.owner ?? "player" } : mount.owner ? { owner: mount.owner } : {}),
    };
    (this.state.fauna ??= []).push(group);
  }
  /** Eject the rider in a dramatic tumble and put the animal back on the ground. */
  private buckOff(message: string, dx = 0, dy = 0) {
    const p = this.state.player;
    const mount = p.riding;
    if (!mount) return;
    const from = { x: p.pos.x, y: p.pos.y };
    const [fx, fy] = dx || dy ? [dx, dy] : [[0, -1], [1, 0], [0, 1], [-1, 0]][p.direction]!;
    let land: Point | undefined;
    for (const dist of [2, 1]) {
      const tx = p.pos.x + fx * dist, ty = p.pos.y + fy * dist;
      if (!this.offMap(tx, ty) && !this.blocked(tx, ty, "outside") && !this.faunaAt(tx, ty)) {
        land = { x: tx, y: ty };
        break;
      }
    }
    land ??= this.dismountMountCell() ?? from;
    this.restoreMount(mount, from, true);
    delete p.riding;
    p.pos = { space: "outside", x: land.x, y: land.y };
    if (this.state.manifest.survival || this.state.manifest.hazards) {
      const dmg = Math.min(4, Math.max(0, (p.health ?? 100) - 5));
      if (dmg > 0) this.hurt(dmg, "being thrown from a mount", this.pickInjury("thrown",
        [["broken-collarbone", 0.08], ["broken-arm", 0.05], ["concussion", 0.06], ["sprained-ankle", 0.06], ["bruises", 0.4]]));
    }
    this.emitRideEvent("buck", mount.speciesId, { from, to: land });
    this.event(message);
  }
  /** Galloping past poultry or small wildlife sends them scattering with a flurry. */
  private scatterSmallFauna(at: Point) {
    for (const g of this.state.fauna ?? []) {
      if (Math.abs(g.pos.x - at.x) > 5 || Math.abs(g.pos.y - at.y) > 5) continue;
      const prof = faunaProfile(g.speciesId);
      if (!prof || prof.prey !== "small-animal") continue;
      if (g.state === "flee" || aerialStates.has(g.state)) continue;
      if (g.members.some((m) => Math.hypot(m.x - at.x, m.y - at.y) <= 3.2)) {
        g.state = "flee";
        g.panic = 0.8;
        g.fright = { space: "outside", x: at.x, y: at.y };
        g.nextDecisionAt = this.state.clock + 2;
      }
    }
  }
  /** Mounted leap: clears fences, hedges, low walls, ditches, streams, and boulders up to spec.jumpReach. */
  private mountedLeap(from: Position, dx: number, dy: number, running: boolean): LeapResult | { kind: "blocked"; reason: string } {
    const p = this.state.player;
    const spec = mountSpec(p.riding?.speciesId, p.riding?.form);
    if (!spec || from.space !== "outside") return { kind: "blocked", reason: "Cannot leap here." };
    const ramp = !!spec.cycle && this.cycleRampAt(from.x, from.y);
    const maxReach = ramp ? 3 : Math.min(3, spec.jumpReach + (this.knows("rider") && spec.jumpReach >= 2 ? 1 : 0));
    const desired = running || ramp ? maxReach : Math.min(2, maxReach);
    let bestDist = 0;
    let clearedObstacle = false;
    for (let dist = desired; dist >= 1; dist--) {
      const lx = from.x + dx * dist, ly = from.y + dy * dist;
      if (this.offMap(lx, ly) || this.blocked(lx, ly, "outside") || this.faunaAt(lx, ly)) continue;
      // Ensure intermediate cells aren't tall buildings or impassable cliffs.
      let blockedMid = false;
      let sawObstacle = false;
      for (let step = 1; step < dist; step++) {
        const mx = from.x + dx * step, my = from.y + dy * step;
        if (this.offMap(mx, my)) { blockedMid = true; break; }
        const cell = this.world.topography?.(mx, my);
        const startH = this.world.topography?.(from.x, from.y)?.height ?? 0;
        if (cell && cell.height - startH > TERRAIN_STEP * 1.4) { blockedMid = true; break; }
        const onBuilding = this.world.places.some(
          (pl) => mx >= pl.x && mx < pl.x + pl.w && my >= pl.y && my < pl.y + pl.h,
        );
        if (onBuilding) { blockedMid = true; break; }
        if (this.blocked(mx, my, "outside") || cell?.surface === "water" || this.faunaAt(mx, my)) {
          sawObstacle = true;
        }
      }
      if (!blockedMid) {
        bestDist = dist;
        clearedObstacle = sawObstacle;
        break;
      }
    }
    if (!bestDist) return { kind: "blocked", reason: "No clear landing ahead." };
    return {
      kind: clearedObstacle ? "leap" : "hop",
      distance: bestDist as 1 | 2 | 3,
      seconds: bestDist >= 3 ? 2 : 1,
      reason: clearedObstacle ? "Clean leap!" : "You bound forward.",
    };
  }
  /** At a run, a lone tree, rock or post ahead is dodged a pace to one side
   * rather than slammed into, if the way beyond it is open on that side. */
  private sidestep(c: Extract<PlayerCommand, { type: "move" }>) {
    const p = this.state.player;
    if (!c.run || c.jump || c.traverse || p.perch || p.afloat || (c.dx && c.dy)) return undefined;
    const x = p.pos.x + c.dx, y = p.pos.y + c.dy;
    if (!this.playerBlocked(x, y) || this.offMap(x, y) || this.toppleTarget(c.dx, c.dy, true)) return undefined;
    if (p.pos.space === "outside" && this.treeFind(x, y)) return undefined;
    // Up on the wall there is nowhere to dodge to but the air.
    if (this.onWall() || this.wallStep(c.dx, c.dy) === "up") return undefined;
    const push = this.shovePlan(c.dx, c.dy);
    if (push && !("refused" in push)) return undefined;
    const sides = [{ x: c.dy, y: c.dx }, { x: -c.dy, y: -c.dx }];
    if ((x + y) & 1) sides.reverse();
    const sx = (side: Point) => p.pos.x + side.x, sy = (side: Point) => p.pos.y + side.y;
    return sides.find(
      (side) =>
        !this.playerBlocked(sx(side), sy(side)) &&
        !this.playerBlocked(sx(side) + c.dx, sy(side) + c.dy) &&
        !this.state.actors.some((a) => a.pos.space === p.pos.space && a.pos.x === sx(side) && a.pos.y === sy(side)) &&
        (!this.world.canCross || this.playerCanCross(p.pos, { x: sx(side), y: sy(side) })) &&
        !(p.pos.space === "outside" && this.world.topography &&
          waterDepthAt(this.world.topography, sx(side) + 0.5, sy(side) + 0.5) > MAX_WADING_DEPTH),
    );
  }
  private runningCollision(c: Extract<PlayerCommand, { type: "move" }>) {
    if (this.sidestep(c)) return false;
    const p = this.state.player;
    if (!this.state.manifest.hazards || !c.run || c.jump || c.traverse || p.perch ||
        p.afloat || this.lastStep.steps < 2 || this.state.clock - this.lastStep.clock > 4 ||
        c.dx !== this.lastStep.dx || c.dy !== this.lastStep.dy) return false;
    const x = p.pos.x + c.dx, y = p.pos.y + c.dy;
    if (!this.playerBlocked(x, y) || this.offMap(x, y) || this.lowPropAhead(c.dx, c.dy) ||
        this.toppleTarget(c.dx, c.dy, true) || this.onWall() || this.wallStep(c.dx, c.dy) === "up") return false;
    const push = this.shovePlan(c.dx, c.dy);
    if (push && !("refused" in push)) return false;
    // Let diagonal input slide along an open side without taking an impact.
    return !(c.dx && c.dy) || this.playerBlocked(x, p.pos.y) && this.playerBlocked(p.pos.x, y);
  }
  /** A midden in the way: soft enough that walking into it puts you in it. */
  private muckAhead(c: Extract<PlayerCommand, { type: "move" }>) {
    const p = this.state.player;
    if (!this.state.manifest.hazards || c.jump || c.traverse || p.perch || p.afloat || p.mount || (c.dx && c.dy)) return undefined;
    const o = this.solidPropAt(p.pos.x + c.dx, p.pos.y + c.dy, p.pos.space);
    return o && propDefs[o.prop ?? ""]?.muck ? o : undefined;
  }
  private scar(injury: string) {
    const p = this.state.player;
    // A crooked leg is for life; the other marks give way to newer ones.
    if (!p.scars?.includes(injury)) p.scars = [...(p.scars ?? []).filter((s) => s !== "crooked-leg"), injury].slice(-4).concat(p.scars?.includes("crooked-leg") ? ["crooked-leg"] : []);
  }
  /** One blow of a heavy tool at a shut door. Three blows' worth and it gives:
   * it stands open for good, and the household inside is terrified. */
  private bashDoor(at: Point, space: string, blows: number) {
    if (space !== "outside") return undefined;
    const door = this.barrierAt(at, space);
    if (!door || door.kind !== "door" || door.open || door.broken) return undefined;
    door.damage = Math.min(3, (door.damage ?? 0) + blows);
    door.knocked = this.state.clock;
    const place = door.placeId ? this.world.place(door.placeId) : undefined;
    if (door.damage < 3) return "The door shudders under the blow and splinters. Someone inside screams.";
    door.broken = true;
    door.open = true;
    if (place) this.breakIn(place);
    return "THE DOOR BURSTS INWARD. Screams from inside!";
  }
  /** Everyone at home when the door comes in: the able-bodied grown come at
   * the intruder, children and the old cower and run. Nobody forgets it. */
  private breakIn(place: Place, memory = `Saw player break down the door of ${place.name.toLowerCase()} with an axe`, act = "broke down the door of") {
    const household = this.state.households?.find((h) => h.residence === place.id);
    const home = (a: Actor) => a.pos.space === place.id || (household?.members.includes(a.id) && a.pos.space === "outside" && distance(a.pos, this.state.player.pos) < 12);
    for (const a of this.state.actors) {
      if (a.kind !== "human" || !home(a) || a.terror) continue;
      const age = a.age ?? 30;
      a.terror = { until: this.state.clock + 2 * 3600, place: place.id, fight: age >= 15 && age < 65 && !a.injury };
      a.offRoutine = true;
      a.memories.push(memory);
      hear(a, { act, object: "home", victim: place.owner, tone: -10, at: this.state.clock, hops: 0 });
      this.regard(a, -4, "fury");
      this.cue(a.id, "alarm", this.state.player.pos);
    }
    const owner = this.state.actors.find((a) => a.id === place.owner);
    if (owner) this.complain(owner, { act, object: "home", victim: owner.id, tone: -10, at: this.state.clock, hops: 0 });
  }
  trespassing(a: Actor) {
    const space = this.state.player.pos.space;
    const place = space !== "outside" && this.world.place(parseFloor(space).place);
    return !!place && place.access !== "public" && a.pos.space === space &&
      !!this.state.households?.some(h => h.id === a.householdId && h.residence === place.id && !this.householdWelcome(h, place));
  }
  withinEarshot(a: Actor, radius: number) {
    const p = this.state.player.pos;
    if (a.dead || distance(p, a.pos) > radius || !this.visible(a.pos)) return false;
    const room = p.space !== "outside" && this.interiorOf(p.space);
    if (!room) return true;
    const dx = a.pos.x - p.x, dy = a.pos.y - p.y, steps = Math.max(Math.abs(dx), Math.abs(dy));
    for (let i = 1; i < steps; i++)
      if (!room.floor.has(`${Math.round(p.x + dx * i / steps)},${Math.round(p.y + dy * i / steps)}`)) return false;
    return true;
  }
  canAnswerWarning(a: Actor) {
    return !/sleep/i.test(a.activity) && this.intrusion?.by === a.id && this.intrusion.done && !this.intrusion.escalated &&
      this.trespassing(a) && this.withinEarshot(a, 6);
  }
  trespassContext(a: Actor) {
    if (!this.trespassing(a)) return "";
    const warned = this.intrusion?.place === parseFloor(a.pos.space).place && this.intrusion.by === a.id && this.intrusion.done;
    if (this.intrusion?.done && !warned) return "Someone else in your household already asked the player to leave.";
    return warned
      ? "You have ALREADY told the player to leave your private home. They are still inside. A refusal or deliberate evasion now escalates this encounter; do not restart with a greeting."
      : "The player is inside your private home without permission. Tell them to leave; set trespass to warned when you do.";
  }
  trespassReply(a: Actor, response: "warned" | "refused" | "leaving") {
    if (!this.trespassing(a) || response === "leaving") return;
    const clock = this.state.clock, place = parseFloor(a.pos.space).place;
    if (this.intrusion?.place !== place) this.intrusion = { place, since: clock };
    const i = this.intrusion;
    if (i.done && (response === "warned" || i.by !== a.id)) return;
    if (!i.done && response === "warned") this.rememberExchange(a, `${a.name} asks you to leave their home.`, { actor: a.id, kind: "warning", place });
    i.by = a.id;
    i.done = true;
    i.warnedAt ??= clock;
    a.offRoutine = true;
    this.confronting = a.id;
    if (response === "refused") this.escalateIntrusion(a);
  }
  private escalateIntrusion(a: Actor) {
    if (!this.intrusion || this.intrusion.escalated) return;
    this.intrusion.escalated = true;
    a.memories.push("The player stayed in my home after being told to leave");
    this.regard(a, -3, "fury");
    this.provoke(a, "refused to leave my home");
    if (a.terror?.fight) a.terror.strikeAfter = Math.min(a.terror.strikeAfter ?? Infinity, this.state.clock + 6);
  }
  standsGround(a: Actor) {
    const stats = statsOf(this.state.manifest.seed, a);
    return (a.age ?? 30) >= 16 && (a.age ?? 30) < 65 && (a.health ?? 100) > 25 &&
      !(a.injury && a.injury.until > this.state.clock) && !this.laidUp(a.id) &&
      stats.neuroticism < 65 && stats.extraversion + 100 - stats.agreeableness >= 110;
  }
  provoke(a: Actor, reason: string) {
    if (a.dead || a.kind !== "human") return;
    const story = { act: reason, victim: a.id, tone: -4, at: this.state.clock, hops: 0 };
    hear(a, story);
    this.retaliate(a, false, true);
    if (!a.terror?.fight) {
      this.complain(a, story);
      this.walkOff(a, "authority");
      this.event(`${a.name} calls for help and goes to report you.`, "social");
    }
  }
  /** Up on the wall without business there: the nearest watchman comes along
   * the walk to order the player down, and goes back to his round after. */
  private challengeFromWall(a: Actor, clock: number) {
    const p = this.state.player, c = this.wallChallenge;
    if (c && c.id !== a.id) return false;
    const up = this.onWall() && !p.dead && !/watch|guard|soldier|sentry/i.test(p.role ?? "");
    const off = (x: number, y: number) => !this.walkAt(x, y) || this.actorAt({ x, y, space: "outside" }, a.id, true);
    const stepTo = (to: Point) => {
      const step = findPath(a.pos, to, off, 400)[0];
      if (!step) return false;
      a.direction = this.directionTo(a.pos, step);
      this.moveActor(a, { x: step.x, y: step.y, space: "outside" });
      return true;
    };
    const backToRound = () => {
      const home = vehicleAt(a.watch!, clock);
      const to = { x: Math.round(home.x), y: Math.round(home.y) };
      if ((a.pos.x === to.x && a.pos.y === to.y) || !stepTo(to)) return false;
      a.activity = "Going back to the round";
      return true;
    };
    if (c?.chase && (!up || distance(a.pos, p.pos) > 16)) {
      c.chase = undefined;
      this.reportFromWall(a, "ran from the watch along");
      this.event(`${a.name} gives up the chase and shouts after you that you'll be reported.`, "social");
    }
    if (!up || (c?.leave ?? 0) > clock) {
      if (!c) return false;
      if (backToRound()) return true;
      if (!up) this.wallChallenge = undefined;
      return false;
    }
    if (!c) {
      const near = (o: Actor) => distance(o.pos, p.pos);
      if (a.pos.space !== "outside" || near(a) > 40 ||
        this.state.actors.some((o) => o !== a && o.watch && !o.dead && near(o) < near(a))) return false;
      this.wallChallenge = { id: a.id };
      this.event(`${a.name} has seen you on the wall and is coming your way.`, "social");
    }
    const w = this.wallChallenge!;
    a.offRoutine = true;
    if (distance(a.pos, p.pos) > 1.6) {
      a.activity = w.chase ? "Chasing you along the wall" : "Coming to turn you off the wall";
      // Running, he gains a step a second on a walker.
      for (let i = w.chase ? 2 : 1; i > 0 && distance(a.pos, p.pos) > 1.6; i--)
        if (!stepTo(p.pos)) a.direction = this.directionTo(a.pos, p.pos);
      if (distance(a.pos, p.pos) > 1.6) return true;
    }
    a.direction = this.directionTo(a.pos, p.pos);
    a.activity = "Ordering you off the wall";
    if (w.chase) {
      // A head start: he can't grab someone who has only just turned to run.
      if (clock - w.chase.from < 3) return true;
      w.chase = undefined;
      this.descend();
      this.regard(a, -3, "fury");
      this.reportFromWall(a, "ran from the watch along");
      this.cards.push({ kind: "speech", title: a.name, text: "Got you! Down you go. The magistrate is going to hear about this.", speaker: a.id });
      this.event(`${a.name} catches you and hauls you down off the wall.`, "social");
    } else if (w.warnedAt === undefined) {
      w.warnedAt = clock;
      this.regard(a, -2, "anger");
      this.cue(a.id, "beckon", p.pos);
      const lines = [
        "Hey! What do you think you're doing up here? The wall is for the watch. Get down, now!",
        "You! Off the wall! Nobody comes up here without leave from the council.",
        "Who let you up here? Down the stairs, right now, before I drag you down.",
      ];
      const stats = this.stats(), level = this.skillLevel("speech");
      this.cards.push({
        kind: "speech",
        title: "the watch",
        text: lines[a.id.length % lines.length],
        speaker: a.id,
        choose: {
          card: `wall:${a.id}`,
          choices: WALL_ANSWERS.map((x, index) => ({
            index,
            label: x.label,
            odds: x.odds ? oddsOf({ stat: x.stat!, skill: "speech", odds: x.odds }, stats, level) : undefined,
            coin: x.coin ? -x.coin : undefined,
            unavailable: x.coin && (p.inventory.coin ?? 0) < x.coin ? "You don't have the coin." : undefined,
          })),
        },
      });
      this.approacher = {
        id: a.id,
        situation: "YOU ARE A TOWN WATCHMAN and the player has climbed onto the town wall, where only the watch may go. You have marched along the wall walk straight up to them. Order them down, angrily. Demand who they are and what they are up to. Do not be polite.",
        until: clock + 300,
      };
    } else if (!w.escalated && !w.answered && clock - w.warnedAt >= 90) {
      this.reportFromWall(a, "refused to come down from");
      this.cards.push({ kind: "speech", title: a.name, text: "Right, that's it. I'm reporting you. You'll answer for this.", speaker: a.id });
    }
    return true;
  }
  private reportFromWall(a: Actor, act: string) {
    const w = this.wallChallenge;
    if (!w || w.escalated) return;
    w.escalated = true;
    this.regard(a, -3, "fury");
    a.memories.push(`The player ${act} the town wall`);
    this.complain(a, { act, object: "the town wall", victim: a.id, tone: -4, at: this.state.clock, hops: 0 });
  }
  private wallAnswerProblem(n: number) {
    const x = WALL_ANSWERS[n];
    if (!x) return "There is nothing to answer.";
    if (x.coin && (this.state.player.inventory.coin ?? 0) < x.coin) return "You don't have the coin.";
  }
  private wallAnswer(n: number) {
    const w = this.wallChallenge!, p = this.state.player, clock = this.state.clock;
    const a = this.actorsById?.get(w.id) ?? this.state.actors.find((o) => o.id === w.id)!;
    const x = WALL_ANSWERS[n], first = a.name.split(" ")[0];
    w.answered = true;
    this.approacher = undefined;
    let won = !x.odds || this.rng(`wall:${w.id}:${clock}`) < oddsOf({ stat: x.stat!, skill: "speech", odds: x.odds }, this.stats(), this.skillLevel("speech"));
    let regard = 0, coin = 0;
    if (x.kind === "down") {
      this.descend();
      regard = 1;
    } else if (x.kind === "explain") {
      this.grantXp("speech", won ? 6 : 3);
      if (won) w.leave = clock + 1800;
      else this.reportFromWall(a, "argued with the watch on");
      regard = won ? 1 : -3;
    } else if (x.kind === "bribe") {
      // A dutiful man takes offence; anyone else takes the money.
      won = statsOf(this.state.manifest.seed, a).conscientiousness < 70;
      if (won) {
        p.inventory.coin = (p.inventory.coin ?? 0) - x.coin!;
        a.inventory.coin = (a.inventory.coin ?? 0) + x.coin!;
        w.leave = clock + 3600;
        coin = -x.coin!;
      } else this.reportFromWall(a, "tried to bribe the watch on");
      regard = won ? 0 : -3;
    } else {
      w.chase = { from: clock };
      w.answered = false;
    }
    if (regard > 0) this.regard(a, regard, "warm");
    const line = (won ? x.line : x.lost!).replaceAll("{name}", first);
    this.event(line, "social");
    this.lastChoice = {
      card: `wall:${w.id}`, line, won: x.odds || x.kind === "bribe" ? won : undefined,
      changes: [
        ...(coin ? [{ kind: "coin", delta: coin }] : []),
        ...(regard || !won ? [{ kind: "regard", delta: regard, who: first }] : []),
      ],
    };
  }
  private confront(clock: number) {
    const p = this.state.player;
    const space = p.pos.space;
    const place = space !== "outside" && this.world.place(parseFloor(space).place);
    const h = place && this.state.households?.find(x => x.residence === place.id);
    if (this.intrusion && (this.intrusion.place !== (place && place.id) || p.dead)) {
      const by = this.state.actors.find(a => a.id === this.intrusion?.by);
      if (by && !by.terror) by.offRoutine = false;
      this.intrusion = this.confronting = undefined;
    }
    if (!place || !h || place.access === "public" || place.owner === p.id || h.id === p.householdId || h.members.includes(p.id) || p.dead) return;
    const i = this.intrusion ??= { place: place.id, since: clock };
    if (i.welcomed) return;
    if (i.done) {
      const by = this.state.actors.find((a) => a.id === i.by);
      const hour = (clock / 3600) % 24;
      // Told to go and still there: at night that is a fight in seconds.
      if (by && this.canAnswerWarning(by) && clock - (i.warnedAt ?? i.since) >= (hour >= 21 || hour < 5 ? 15 : 45)) this.escalateIntrusion(by);
      return;
    }
    const home = this.state.actors.filter(a => a.kind === "human" && h.members.includes(a.id) &&
      a.pos.space === space && !/sleep/i.test(a.activity) && this.withinEarshot(a, 6) && this.indoorUse(a.id, a.pos)?.role !== "bed");
    if (!home.length || home.some(a => a.terror) || this.fighting()) return;
    const a = home.find(a => a.id === place.owner) ?? home.sort((a, b) => distance(a.pos, p.pos) - distance(b.pos, p.pos))[0];
    a.direction = this.directionTo(a.pos, p.pos);
    if (this.householdWelcome(h, place)) {
      i.welcomed = true;
      this.cue(a.id, "greet", p.pos);
      this.rememberExchange(a, `${a.name} looks up. “Come in.”`, { actor: a.id, kind: "welcome", place: space });
      return;
    }
    i.by = a.id;
    a.offRoutine = true;
    i.done = true;
    i.warnedAt = clock;
    const familiar = a.trust > 0 || a.relations?.some(r => r.other === p.id) || a.memories.some(m => m.startsWith("spoke:")) || a.encounters?.length;
    this.regard(a, -2, "anger");
    const line = familiar ? `${p.name.split(" ")[0]}, knock next time. I need you to leave.`
      : (a.age ?? 30) < 15 ? "Who are you? Get out!" : this.standsGround(a) ? "Get out of my house!" : "Who let you in? Please leave.";
    this.rememberExchange(a, `${a.name} spots you. “${line}”`, { actor: a.id, kind: "warning", place: space });
    this.cue("player", "abashed", a.pos);
    hear(a, { act: "walked uninvited into", object: "home", victim: a.id, tone: -3, at: clock, hops: 0 });
    this.confronting = a.id;
  }
  private witnessAssault(person: Actor) {
    person.memories.push("The player struck me");
    this.witnessReaction(person, "The player struck you", 12);
    const side = new Set([...kinOf(this.state).map((k) => k.actor.id), ...this.state.actors.filter((a) => a.defends).map((a) => a.id)]);
    for (const w of this.witnesses(15, person.pos)) {
      if (w.id === person.id) continue;
      // The player's own people see a fight they are part of, not a crime to report.
      if (side.has(w.id) && this.fighting()) continue;
      const memory = `Saw player strike ${person.name}`;
      w.memories.push(memory);
      this.witnessReaction(w, memory, 6);
      this.regard(w, -4, "alarm", true);
      hear(w, { act: "struck", object: person.name, victim: person.id, tone: -4, at: this.state.clock, hops: 0 });
    }
  }

  private strikePerson(person: Actor, force: number, push: readonly number[]) {
    const damage = Math.max(3, Math.round(force * (0.7 + this.stats().strength / 100) * 4));
    person.health = Math.max(0, (person.health ?? 100) - damage);
    // A stray blow in a fight lands on your own side: they yell, they don't turn on you.
    if (this.fighting() && !person.terror && (person.defends || person.trust >= 3 || kinOf(this.state).some((k) => k.actor.id === person.id))) {
      this.cue(person.id, "struck", this.state.player.pos);
      this.stagger(person, push);
      this.regard(person, -1);
      this.shout(person, "Hey! Watch it, it's me!");
      this.event(`You catch ${person.name} by mistake.`);
      return;
    }
    if (this.state.manifest.disease && this.item(this.state.player.heldItem ?? "")?.hand?.edge)
      person.injury = { name: "a cut", until: this.state.clock + 3 * 86400, since: this.state.clock, open: true };
    this.cue(person.id, "struck", this.state.player.pos);
    this.witnessAssault(person);
    this.regard(person, -6, "fury");
    if (person.terror?.cause === "anger") delete person.terror;
    this.retaliate(person, true);
    this.stagger(person, push);
    this.complain(person, { act: "struck", object: person.name, victim: person.id, tone: -6, at: this.state.clock, hops: 0 });
    this.event(`You hit ${person.name}.`);
    if (person.health <= 0) this.dies(person, "of injuries after an assault");
  }

  private retaliate(a: Actor, assault = false, provoked = false) {
    if (a.terror || a.kind !== "human" || a.dead) return;
    const clock = this.state.clock, stats = statsOf(this.state.manifest.seed, a);
    const able = (a.age ?? 30) >= 16 && (a.age ?? 30) < 65 && (a.health ?? 100) > 25 && !(a.injury && a.injury.until > clock);
    const fight = able && !this.laidUp(a.id) && (assault || (stats.neuroticism < 65 && (provoked
      ? this.standsGround(a)
      : random(this.state.manifest.seed, "retaliation", a.id, clock) < Math.max(0.1, 0.35 + (50 - stats.agreeableness) / 150 + (stats.extraversion - 50) / 250))));
    if (!assault && !fight) return;
    a.terror = { until: clock + 300, place: a.pos.space, fight, strikeAfter: clock + (assault ? 12 : 90), cause: assault ? "assault" : "anger" };
    a.offRoutine = true;
    a.activity = fight ? "Squaring up to you" : "Backing away from you";
    if (fight) this.drawCrowd(a);
    this.event(`${a.name} ${fight ? "squares up to you. Back off before they start swinging." : "backs away, calling for help."}`, "social");
    if (fight) this.combatUntil = Math.max(this.combatUntil, clock + 300);
  }

  /** Anyone free nearby stops to watch a fight, in a loose ring. */
  private drawCrowd(a: Actor) {
    const watchers = this.witnesses(12, a.pos).filter((w) => w.id !== a.id && !w.terror && !w.offRoutine && w.id !== this.conversing);
    for (const w of watchers) {
      this.crowd.set(w.id, this.state.clock + 180);
      w.offRoutine = true;
      w.activity = statsOf(this.state.manifest.seed, w).agreeableness < 35 ? "Egging the fight on" : "Watching the fight";
      this.cue(w.id, "alarm", a.pos);
    }
    if (!watchers.length) return;
    this.event(`${watchers.length > 1 ? "People stop" : `${watchers[0].name} stops`} to watch.`, "social");
    // Someone runs for whoever keeps order.
    this.complain(a, { act: "picked a fight with", object: a.name, victim: a.id, tone: -5, at: this.state.clock, hops: 0 }, true);
  }
  /** The onlookers start back at a blow. */
  private flinch(at: Position) {
    for (const id of this.crowd.keys()) this.cue(id, "alarm", at);
  }
  private watch() {
    const p = this.state.player;
    const fighting = this.state.actors.some((a) => a.terror?.fight && a.pos.space === p.pos.space);
    for (const [id, until] of this.crowd) {
      const w = this.state.actors.find((a) => a.id === id);
      if (!w || w.dead || w.terror || !fighting || this.state.clock > until || w.pos.space !== p.pos.space) {
        this.crowd.delete(id);
        if (w && !w.terror) w.offRoutine = false;
        continue;
      }
      const d = distance(w.pos, p.pos);
      const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([dx, dy]) => ({ ...w.pos, x: w.pos.x + dx, y: w.pos.y + dy }))
        .filter((c) => !this.blocked(c.x, c.y, c.space) && !this.actorAt(c, w.id) && !(c.x === p.pos.x && c.y === p.pos.y))
        .sort((c1, c2) => Math.abs(distance(c1, p.pos) - 4) - Math.abs(distance(c2, p.pos) - 4));
      if ((d > 5 || d < 3) && steps[0] && Math.abs(distance(steps[0], p.pos) - 4) < Math.abs(d - 4)) this.moveActor(w, steps[0]);
      w.direction = this.directionTo(w.pos, p.pos);
    }
  }
  /** People the player walks past show what they make of them: a wave or a
   * nod from those who like them, a look away from the wary, and a hard look
   * from anyone who has heard something bad. */
  private passersBy() {
    const p = this.state.player, clock = this.state.clock;
    for (const a of this.witnesses(3)) {
      if (a.id === this.conversing || a.terror || this.crowd.has(a.id) || a.pos.space !== p.pos.space) continue;
      if (clock < (this.passed.get(a.id) ?? -Infinity)) continue;
      const heard = a.word?.find((w) => w.hops > 0 && !w.about && w.tone <= -3);
      if (heard) {
        this.passed.set(a.id, clock + 86400);
        a.direction = this.directionTo(a.pos, p.pos);
        this.cue(a.id, "anger", p.pos);
        const name = (id: string) => this.state.actors.find((x) => x.id === id)?.name;
        this.event(`${a.name} gives you a hard look. They've heard you ${telling(heard, name)}.`, "social");
      } else if (a.trust >= 1) {
        this.passed.set(a.id, clock + 1800);
        a.direction = this.directionTo(a.pos, p.pos);
        this.cue(a.id, a.trust >= WARM ? "wave" : "greet", p.pos);
      } else if (a.trust < WARY) {
        this.passed.set(a.id, clock + 1800);
        a.direction = (this.directionTo(a.pos, p.pos) + 2) % 4;
      }
    }
  }
  private wavedAt = new Map<string, number>();
  /** Probability (0..0.92) an NPC walks over to talk when waved at, combining
   * their relationship and trust with their Big Five personality traits. */
  waveApproachChance(a: Actor): number {
    if (a.dead || a.kind !== "human" || a.terror || a.id === this.conversing || a.trust < WARY) return 0;
    const stats = statsOf(this.state.manifest.seed, a);
    const p = this.state.player;
    const rel =
      a.relations?.find((r) => r.other === p.id)?.kind ??
      p.relations?.find((r) => r.other === a.id)?.kind;
    const kin = kinOf(this.state).some((k) => k.actor.id === a.id);
    let chance = 0.22;
    if (rel === "partner" || rel === "child" || rel === "parent") chance += 0.42;
    else if (rel === "friend" || rel === "ritual-kin" || kin) chance += 0.32;
    else if (rel) chance += 0.2;
    chance += Math.min(0.28, a.trust * 0.08);
    chance += (stats.extraversion - 50) / 140;
    chance += (stats.agreeableness - 50) / 260;
    if (!kin && !rel) chance -= Math.max(0, stats.neuroticism - 50) / 280;
    if (/work|labour|tend|sell|guard/i.test(a.activity ?? ""))
      chance -= Math.max(0, stats.conscientiousness - 40) / 360;
    return Math.max(0.04, Math.min(0.92, chance));
  }
  /** Wave at someone within earshot (or into empty air). Depending on trust,
   * relationship, and personality they may walk over to start a conversation,
   * wave or nod back, or ignore the gesture. */
  wave(targetId?: string): "alone" | "approaching" | "waved" | "nodded" | "stall" | "cold" {
    const p = this.state.player, clock = this.state.clock;
    const a = targetId
      ? this.state.actors.find((x) => x.id === targetId && x.kind === "human" && !x.dead && x.pos.space === p.pos.space)
      : undefined;
    if (a) p.direction = this.directionTo(p.pos, a.pos);
    this.cue("player", "wave", a?.pos);
    if (!a) {
      this.event("You raise a hand, though nobody nearby is looking.", "social");
      return "alone";
    }
    if (this.approaching?.id === a.id) {
      this.event(`${a.name} is already heading over.`, "social");
      return "approaching";
    }
    if (a.trust < WARY) {
      if (a.trust <= -3) {
        a.direction = this.directionTo(a.pos, p.pos);
        this.cue(a.id, "anger", p.pos);
        this.event(`You wave to ${a.name}, who gives you a cold look and keeps going.`, "social");
      } else {
        a.direction = (this.directionTo(a.pos, p.pos) + 2) % 4;
        this.event(`You wave to ${a.name}, who pretends not to notice.`, "social");
      }
      return "cold";
    }
    a.direction = this.directionTo(a.pos, p.pos);
    const stats = statsOf(this.state.manifest.seed, a);
    const recent = clock < (this.wavedAt.get(a.id) ?? -Infinity);
    this.wavedAt.set(a.id, clock + 60);
    if (keepsShop(this.world.pack, a)) {
      this.cue(a.id, "beckon", p.pos);
      this.event(`You wave to ${a.name}, who waves back from their stall.`, "social");
      return "stall";
    }
    const free = !recent && !this.approaching && !a.terror && !a.guard && !a.watch && !a.mount && !a.tends && a.id !== this.conversing;
    if (free && this.rng(`wave:${a.id}:${clock}`) < this.waveApproachChance(a)) {
      this.cue(a.id, "wave", p.pos);
      const rel =
        a.relations?.find((r) => r.other === p.id)?.kind ??
        p.relations?.find((r) => r.other === a.id)?.kind;
      const kin = kinOf(this.state).some((k) => k.actor.id === a.id);
      const hour = Math.floor(clock / 3600) % 24;
      const greeting = hour < 12 ? "Morning" : hour < 18 ? "Afternoon" : "Evening";
      const line =
        rel === "partner" || rel === "child" || rel === "parent" || kin
          ? "Hey—good to catch you out here. How's your day going?"
          : rel === "friend" || rel === "ritual-kin" || a.trust >= WARM
            ? "Good to see you! Have you got a minute?"
            : `${greeting}—saw you wave. Everything alright?`;
      this.approaching = {
        id: a.id,
        title: a.name,
        line,
        situation: "The player waved to you from across the way, so you walked over to say hello and start a conversation.",
        until: clock + 120,
        valid: () => !a.dead && a.pos.space === p.pos.space && distance(a.pos, p.pos) <= 18,
      };
      this.event(`You wave to ${a.name}. They wave back and head over to talk.`, "social");
      return "approaching";
    }
    if (a.trust >= WARM || stats.extraversion >= 55) {
      this.cue(a.id, "wave", p.pos);
      this.event(`You wave to ${a.name}, and they wave back.`, "social");
      return "waved";
    }
    this.cue(a.id, "nod", p.pos);
    this.event(`You wave to ${a.name}, who gives you a polite nod.`, "social");
    return "nodded";
  }
  /** In rain, snow or a dust storm people out of doors make for cover: the
   * eaves of a house or a big tree if one is near, home if not. A drizzle
   * moves only the nervous, and a few work on in anything. */
  private runIndoors(clock: number) {
    const setting = this.world.pack.setting, seed = this.state.manifest.seed;
    const sky = weatherAt(skySeed(this.state.manifest), setting?.climate ?? "temperate", setting?.season ?? "spring", clock);
    if (!foul(sky.condition)) return;
    const what = sky.condition;
    // Rain runs from 0 to 1, a drizzle under 0.25; snow and dust have no such scale.
    const hard = what === "rain" ? 0.2 + sky.rain * 1.6 : 1.2;
    const taken = new Set<string>();
    for (const a of this.state.actors) {
      if (a.errand?.why !== "shelter") continue;
      taken.add(`${a.errand.to.x},${a.errand.to.y}`);
      // Held while it lasts, then let go a few at a time, not all at once.
      a.errand.until = Math.max(a.errand.until, clock + 600 + Math.floor(random(seed, "shelter-leave", a.id) * 600));
    }
    for (const a of this.state.actors) {
      if (a.kind !== "human" || a.dead || a.pos.space !== "outside" || a.offRoutine || a.errand || a.tends || a.guard || a.mount) continue;
      // A stall has its awning and a seller's living is the day's trade.
      if (keepsShop(this.world.pack, a)) continue;
      const hour = Math.floor(clock / 3600), roll = random(seed, "shelter", a.id, hour);
      // The diligent and those who cannot afford a lost day work on in it; the well-off never do.
      const rank = standingOf(seed, a)?.rank, t = statsOf(seed, a);
      const stays = rank === "gentry" || rank === "elite" ? 0 : 0.03 + t.conscientiousness / 400 + (rank === "destitute" ? 0.1 : 0);
      if (a.id === this.conversing || roll < stays || random(seed, "shelter-minds", a.id, hour) >= hard + (t.neuroticism - 50) / 200) continue;
      const walk = distance(a.home, a.pos);
      // Cover on the spot beats a long wet walk; otherwise most would sooner be home.
      const cover = walk > 2 && (roll < 0.4 || walk > 30) ? this.coverNear(a, taken, what !== "dust") : undefined;
      if (cover) taken.add(`${cover.to.x},${cover.to.y}`);
      a.errand = cover
        ? { to: cover.to, label: `Sheltering under ${cover.under} from the ${what}`, until: clock + 1200, pose: "idle", face: { x: cover.to.x, y: cover.to.y + 1 }, why: "shelter" }
        : { to: copy(a.home), label: `Hurrying home out of the ${what}`, until: clock + 1200, why: "shelter" };
      a.activity = a.errand.label;
      a.offRoutine = true;
      this.routes.delete(a.id);
    }
  }
  /** The nearest dry standing room within ten cells: the row under a building's
   * front eaves, or beside the trunk of a big tree. */
  private coverNear(a: Actor, taken: Set<string>, trees: boolean) {
    const free = (x: number, y: number) =>
      !taken.has(`${x},${y}`) && !this.blocked(x, y, "outside") && !this.actorAt({ x, y, space: "outside" }, a.id) && !this.playerOn({ x, y, space: "outside" });
    const spots: { x: number; y: number; under: string }[] = [];
    for (const pl of this.world.places) {
      const y = pl.y + pl.h;
      if (Math.abs(y - a.pos.y) > 10 || pl.x > a.pos.x + 10 || pl.x + pl.w < a.pos.x - 10) continue;
      const door = doorApproach(pl);
      // The doorstep is left clear for people going in and out.
      for (let x = pl.x; x < pl.x + pl.w; x++) if (!(x === door.x && y === door.y)) spots.push({ x, y, under: "the eaves" });
    }
    if (trees)
      for (let dy = -6; dy <= 6; dy++)
        for (let dx = -6; dx <= 6; dx++) {
          const x = a.pos.x + dx, y = a.pos.y + dy, plant = this.world.decoration(x, y);
          if (plant?.solid && plantClass(plant.sprite) === "large")
            for (const [ox, oy] of [[0, 1], [-1, 1], [1, 1], [-1, 0], [1, 0]]) spots.push({ x: x + ox, y: y + oy, under: "a tree" });
        }
    const far = (q: Point) => Math.hypot(q.x - a.pos.x, q.y - a.pos.y);
    const best = spots
      .filter((q) => far(q) <= 10)
      .sort((q, r) => far(q) - far(r))
      // A row behind a yard fence is no use to someone in the street.
      .find((q) => free(q.x, q.y) && this.findRoute(a.pos, q, a.id, 600).path.length > 0);
    return best && { to: { x: best.x, y: best.y, space: "outside" as const }, under: best.under };
  }
  /** Free to be drawn off their day: on their routine, with no post, charge or stall to keep, and not in mourning. */
  private atLeisure(a: Actor) {
    return !(a.offRoutine || a.errand || a.tends || a.guard || a.mount || a.staff || a.task || a.post || a.watch || a.follows || a.perch || a.seated || a.figure) &&
      !keepsShop(this.world.pack, a) && !this.conditions?.get(a.householdId ?? "")?.mourning;
  }
  /** Where each person near the player stood at the last look, to tell who is passing from who is standing about. */
  private chatSeen = new Map<string, string>();
  /** Two people who pass in the street may stop and talk a few minutes, the
   * sociable and the friendly most; households at odds never do. A talker
   * tells the other something they have heard, and a third may join. */
  private stopToChat(clock: number) {
    const s = this.state, p = s.player.pos, seed = s.manifest.seed, setting = this.world.pack.setting;
    const chatting = s.actors.filter((a) => a.errand?.why === "chat");
    // Whoever is left talking to someone called away gives it up.
    for (const a of chatting) if (this.actorsById?.get(a.errand!.chase!)?.errand?.why !== "chat") a.errand!.until = clock;
    const hour = Math.floor(clock / 3600) % 24;
    if (p.space !== "outside" || hour < 6 || hour >= 22) return this.chatSeen.clear();
    if (foul(weatherAt(skySeed(s.manifest), setting?.climate ?? "temperate", setting?.season ?? "spring", clock).condition)) return;
    const near = s.actors.filter((a) => a.kind === "human" && !a.dead && a.pos.space === "outside" && (a.age ?? 30) >= 6 && a.id !== this.conversing && distance(a.pos, p) <= 25);
    const was = this.chatSeen;
    this.chatSeen = new Map(near.map((a) => [a.id, `${a.pos.x},${a.pos.y}`]));
    const passing = (a: Actor) => was.has(a.id) && was.get(a.id) !== `${a.pos.x},${a.pos.y}`;
    for (const a of near) {
      if (!this.atLeisure(a) || !passing(a)) continue;
      const mine = statsOf(seed, a);
      for (const b of near) {
        const joining = b.errand?.why === "chat";
        if (b === a || distance(a.pos, b.pos) > 3 || !(joining ? chatting.filter((c) => c.errand!.chase === b.id).length < 2 : this.atLeisure(b))) continue;
        const [ha, hb] = [a.householdId ?? "", b.householdId ?? ""];
        const regard = Math.min(regardBetween(s, ha, hb), regardBetween(s, hb, ha));
        if (regard <= AT_ODDS) continue;
        const theirs = statsOf(seed, b);
        const keen = ((mine.extraversion + theirs.extraversion) / 200) * (ha === hb ? 0.9 : 0.6) + regard / 12;
        // One roll for the pair each ten minutes, however often they are looked at.
        if (random(seed, "chat", a.id < b.id ? a.id : b.id, a.id < b.id ? b.id : a.id, Math.floor(clock / 600)) >= (joining ? keen / 2 : keen)) continue;
        const until = joining ? b.errand!.until : clock + (3 + Math.floor((mine.extraversion + theirs.extraversion) / 25)) * 60;
        for (const [x, y] of joining ? [[a, b]] : [[a, b], [b, a]]) {
          x.errand = { to: copy(y.pos), chase: y.id, label: `Talking with ${y.name}`, until, why: "chat" };
          x.activity = x.errand.label;
          x.offRoutine = true;
          this.routes.delete(x.id);
          // The talkative tell; the kind keep a story to themselves more often.
          const t = x === a ? mine : theirs;
          if (x.word?.length && random(seed, "chat-tell", x.id, clock) < 0.3 + t.extraversion / 150 - Math.max(0, t.agreeableness - 60) / 100) this.pass(x, y, clock);
        }
        chatting.push(a, ...(joining ? [] : [b]));
        break;
      }
    }
  }
  /** Now and then someone curious and in no hurry drops their day and walks out
   * past the houses to high ground or the water, looks a while, and comes back. */
  private wanderOff(clock: number) {
    const s = this.state, p = s.player.pos, seed = s.manifest.seed, setting = this.world.pack.setting;
    const hour = Math.floor(clock / 3600);
    if (p.space !== "outside" || hour % 24 < 8 || hour % 24 >= 19) return;
    if (foul(weatherAt(skySeed(s.manifest), setting?.climate ?? "temperate", setting?.season ?? "spring", clock).condition)) return;
    if (s.actors.filter((a) => a.errand?.why === "wander").length >= 2) return;
    for (const a of s.actors) {
      if (a.kind !== "human" || a.dead || a.pos.space !== "outside" || (a.age ?? 30) < 12 || a.id === this.conversing || distance(a.pos, p) > 30 || !this.atLeisure(a)) continue;
      const t = statsOf(seed, a);
      // About one hour in five for the most curious and least dutiful; never for the incurious.
      if (random(seed, "wander", a.id, hour) >= (t.openness - 55) / 180 + (50 - t.conscientiousness) / 500) continue;
      const spot = this.prospect(a, hour);
      if (!spot) continue;
      const until = clock + (20 + Math.floor(random(seed, "wander-stay", a.id, hour) * 25)) * 60;
      a.errand = {
        to: spot.to, label: spot.label, until, why: "wander",
        // The dreamier half sit down to it.
        pose: t.conscientiousness < 45 ? "sit" : "idle",
        face: { x: spot.to.x + Math.sign(spot.to.x - a.pos.x), y: spot.to.y + Math.sign(spot.to.y - a.pos.y) },
      };
      a.activity = spot.label;
      a.offRoutine = true;
      this.routes.delete(a.id);
      return;
    }
  }
  /** Somewhere worth walking out to, 25 to 50 cells off and clear of the
   * houses: best by water, next best on higher ground. */
  private prospect(a: Actor, hour: number) {
    const seed = this.state.manifest.seed;
    const height = (x: number, y: number) => this.world.topography?.(x, y)?.height ?? 0;
    const water = (x: number, y: number) => [[0, -2], [2, 0], [0, 2], [-2, 0], [0, -4], [4, 0], [0, 4], [-4, 0]]
      .some(([dx, dy]) => this.world.terrain(x + dx, y + dy) === "water");
    const here = height(a.pos.x, a.pos.y);
    const spots = Array.from({ length: 16 }, (_, i) => {
      const turn = (i / 16 + random(seed, "wander-turn", a.id, hour)) * Math.PI * 2, far = 25 + random(seed, "wander-far", a.id, hour, i) * 25;
      const x = Math.round(a.pos.x + Math.cos(turn) * far), y = Math.round(a.pos.y + Math.sin(turn) * far);
      const wet = water(x, y), rise = height(x, y) - here;
      return { x, y, wet, rise, worth: (wet ? 3 : 0) + Math.max(0, rise) + random(seed, "wander-worth", a.id, hour, i) };
    })
      .filter((q) => !this.blocked(q.x, q.y, "outside") && !this.world.places.some((pl) => q.x > pl.x - 6 && q.x < pl.x + pl.w + 6 && q.y > pl.y - 6 && q.y < pl.y + pl.h + 6))
      .sort((q, r) => r.worth - q.worth);
    // The three best only: each is a long search, and a walk nobody can make is not worth a fourth.
    const best = spots.slice(0, 3).find((q) => this.findRoute(a.pos, q, a.id, 5000).path.length > 0);
    return best && {
      to: { x: best.x, y: best.y, space: "outside" as const },
      label: best.wet ? "Gone to look at the water" : best.rise > 0 ? "Gone up to look at the view" : "Gone for a walk out of town",
    };
  }
  /** Through the day a few idle people near the player sit down in the street
   * or at the dice pitch to the local game, two or three to a board. */
  private sitDownToPlay(clock: number) {
    const s = this.state, p = s.player.pos, game = openGameFor(this.world.pack.setting);
    const hour = Math.floor(clock / 3600) % 24;
    if (!game || p.space !== "outside" || hour < 9 || hour >= 21) return;
    const setting = this.world.pack.setting;
    const sky = weatherAt(skySeed(s.manifest), setting?.climate ?? "temperate", setting?.season ?? "spring", clock).condition;
    if (foul(sky)) return;
    const plan = (this.world as Partial<import("../world/v3/generate").SettlementWorld>).planAt?.(p.x, p.y);
    if (!plan) return;
    const pitch = new Set((plan.venues ?? []).filter((v) => v.venue.open && v.venue.kind === "gaming-house").map((v) => `${v.pos.x},${v.pos.y}`));
    const spots = [...(plan.venues ?? []).filter((v) => pitch.has(`${v.pos.x},${v.pos.y}`)).map((v) => v.pos), ...(plan.gatherings ?? [])]
      .map((q) => ({ x: q.x, y: q.y, space: "outside" }))
      .filter((q, i, all) => distance(q, p) < 36 && all.findIndex((o) => o.x === q.x && o.y === q.y) === i);
    const circles = this.gameCircles();
    const size = Math.min(game.seats + 1, 3);
    // Across the board from each other, and a third behind it facing the street, so the board shows.
    const ring = [[-1, 0], [1, 0], [0, -1]].slice(0, size);
    for (const spot of spots) {
      if (circles.length >= 3) return;
      if (circles.some((c) => distance(c.at, spot) < 6)) continue;
      const chance = pitch.has(`${spot.x},${spot.y}`) ? (hour >= 17 ? 0.9 : 0.5) : 0.35;
      if (random(s.manifest.seed, "street-game", spot.x, spot.y, Math.floor(clock / 3600)) >= chance) continue;
      const free = (x: number, y: number) => !this.blocked(x, y, "outside") && !this.actorAt({ x, y, space: "outside" }, "") && !(p.x === x && p.y === y);
      const at = [[0, 0], [0, 2], [2, 0], [-2, 0], [0, -2], [2, 2], [-2, 2]]
        .map(([dx, dy]) => ({ x: spot.x + dx, y: spot.y + dy, space: "outside" }))
        .find((c) => free(c.x, c.y) && ring.every(([dx, dy]) => free(c.x + dx, c.y + dy)));
      if (!at) continue;
      const keen = (a: Actor) => { const t = statsOf(s.manifest.seed, a); return distance(a.pos, at) + (t.conscientiousness - t.extraversion) / 10; };
      const players = s.actors
        .filter((a) => a.kind === "human" && !a.dead && a.pos.space === "outside" && (a.age ?? 30) >= 16 && a.id !== this.conversing &&
          this.atLeisure(a) && distance(a.pos, at) < 22)
        // The sociable and the easygoing are the ones who stop for a game.
        .sort((a, b) => keen(a) - keen(b))
        .slice(0, size);
      if (players.length < size) continue;
      const until = clock + (40 + Math.floor(random(s.manifest.seed, "street-game-length", at.x, at.y, clock) * 50)) * 60;
      const label = `Playing ${game.title.toLowerCase()}`;
      players.forEach((a, i) => {
        a.errand = { to: { x: at.x + ring[i][0], y: at.y + ring[i][1], space: "outside" }, label, until, pose: "sit", face: { ...at } };
        a.activity = label;
        a.offRoutine = true;
        this.routes.delete(a.id);
      });
      circles.push({ game, at, players });
    }
  }
  /** The street games going on outside: where the board is and who is round it. */
  gameCircles() {
    const game = openGameFor(this.world.pack.setting);
    if (!game) return [];
    const label = `Playing ${game.title.toLowerCase()}`;
    const circles: { game: typeof game; at: Position; players: Actor[] }[] = [];
    for (const a of this.state.actors) {
      const e = a.errand;
      if (a.dead || e?.label !== label || !e.face || a.pos.space !== "outside") continue;
      const c = circles.find((c) => c.at.x === e.face!.x && c.at.y === e.face!.y);
      if (c) c.players.push(a);
      else circles.push({ game, at: { x: e.face.x, y: e.face.y, space: "outside" }, players: [a] });
    }
    return circles;
  }
  /** The street game the player is close enough to sit in on. */
  gameCircleHere() {
    const p = this.state.player.pos;
    if (p.space !== "outside") return;
    return this.gameCircles().find((c) => distance(c.at, p) <= 2.5 && c.players.every((a) => a.pos.x === a.errand!.to.x && a.pos.y === a.errand!.to.y));
  }
  /** Keeps the street game going while the player sits in on it. */
  holdGameCircle() {
    const c = this.gameCircleHere();
    for (const a of c?.players ?? []) a.errand!.until = Math.max(a.errand!.until, this.state.clock + 2 * 3600);
    return c;
  }
  /** Tells the player once when they come within sight of a game. */
  private noticeGames() {
    const p = this.state.player.pos;
    for (const c of this.gameCircles()) {
      const key = `${c.at.x},${c.at.y},${c.players[0].errand!.until}`;
      if (this.noticedGames.has(key) || distance(c.at, p) > 9 || c.players.some((a) => distance(a.pos, c.at) > 1.5)) continue;
      this.noticedGames.add(key);
      const names = c.players.map((a) => a.name.split(" ")[0]);
      const who = names.length > 2 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join(" and ");
      this.event(`${who} are playing ${c.game.title.toLowerCase()} in the street.`, "social", c.at, { actor: c.players[0].id, kind: "game" });
    }
  }
  private noticedGames = new Set<string>();
  /** A dog sounds off at a stranger who comes near, and at anyone in a fight. */
  private bark(groups: FaunaGroup[], clock: number) {
    const p = this.state.player;
    if (p.pos.space !== "outside") return;
    this.barks = this.barks.filter((b) => clock - b.at < 30);
    for (const g of groups) {
      if (g.speciesId !== "dog" || clock < (this.barked.get(g.id) ?? -Infinity)) continue;
      const owner = g.owner ? this.state.actors.find((a) => a.id === g.owner) : undefined;
      const stranger = g.owner !== "player" && (!owner || (owner.householdId !== p.householdId && owner.trust < WARM));
      const fighter = this.state.actors.find((a) => a.terror?.fight && a.pos.space === "outside" && distance(a.pos, g.pos) < 12);
      const fight = !!fighter;
      const near = g.members.filter((m) => fight || (stranger && Math.hypot(m.x - p.pos.x, m.y - p.pos.y) < 6));
      // At night one dog sets off the next, and the next, down the village.
      const hour = (clock / 3600) % 24;
      const answering =
        !near.length && (hour >= 21 || hour < 5)
          ? this.barks.find((b) => b.group !== g.id && clock - b.at < 30 && clock - b.at >= 4 && Math.hypot(b.x - g.pos.x, b.y - g.pos.y) < 14)
          : undefined;
      const barking = answering ? g.members.slice(0, 1) : near;
      if (answering) {
        this.barked.set(g.id, clock + 40 + Math.floor(random(this.state.manifest.seed, "bark", g.id, clock) * 40));
        this.barks.push({ group: g.id, x: g.pos.x, y: g.pos.y, at: clock });
        this.signal({ kind: "bark", group: g.id, n: 0 });
        continue;
      }
      if (!barking.length) {
        this.noticed.delete(g.id);
        continue;
      }
      // Head up and a long look first; the barking starts on the next tick.
      if (!this.noticed.has(g.id)) {
        this.noticed.add(g.id);
        for (const m of barking) m.direction = this.directionTo(m, fighter?.pos ?? p.pos);
        continue;
      }
      this.barked.set(g.id, clock + 20 + Math.floor(random(this.state.manifest.seed, "bark", g.id, clock) * 20));
      for (const m of barking) this.signal({ kind: "bark", group: g.id, n: g.members.indexOf(m) });
      this.barks.push({ group: g.id, x: g.pos.x, y: g.pos.y, at: clock });
      // The leader comes out to meet a stranger and stands off a couple of
      // paces, unless it is busy running from or after something.
      const lead = g.members[0], d = Math.hypot(lead.x - p.pos.x, lead.y - p.pos.y);
      if (!stranger || fight || d <= 3 || !["idle", "rest", "wander", "forage"].includes(g.state)) continue;
      const to = { x: Math.round(p.pos.x + ((lead.x - p.pos.x) / d) * 2.5), y: Math.round(p.pos.y + ((lead.y - p.pos.y) / d) * 2.5), space: "outside" };
      if (this.blocked(to.x, to.y, "outside")) continue;
      g.target = to;
      g.state = "wander";
      g.since = clock;
      g.nextDecisionAt = clock + 18;
    }
  }
  private stagger(a: Actor, push: readonly number[]) {
    const to = { ...a.pos, x: a.pos.x + push[0], y: a.pos.y + push[1] };
    if (!this.blocked(to.x, to.y, to.space) && !this.actorAt(to, a.id)) this.moveActor(a, to);
    if (a.terror) a.terror.staggered = this.state.clock;
  }
  /** Each tick of a break-in: whoever fights closes on the player and hits
   * them; whoever cannot backs away into a corner. It ends in a couple of
   * hours, or at once when the player is gone. */
  private brawl() {
    const p = this.state.player;
    for (const a of this.state.actors) {
      if (a.defends) this.defend(a);
      const t = a.terror;
      if (!t) continue;
      if (this.state.clock > t.until) {
        delete a.terror;
        a.offRoutine = false;
        if (t.fight && a.pos.space === p.pos.space && distance(a.pos, p.pos) < 10)
          this.event(`${a.name} lowers their fists and turns away.`, "social");
        continue;
      }
      if (a.pos.space !== p.pos.space || p.dead || distance(a.pos, p.pos) > 10) continue;
      const near = Math.max(Math.abs(a.pos.x - p.pos.x), Math.abs(a.pos.y - p.pos.y));
      if (t.fight && (a.health ?? 100) < 30) {
        t.fight = false;
        t.cause = "fright";
        t.windup = undefined;
        this.shout(a, "Enough! Enough!");
        this.event(`${a.name} has had enough and backs away.`, "social");
      }
      a.activity = t.fight ? (this.state.clock >= (t.strikeAfter ?? 0) ? "Attacking you" : "Squaring up to you") : t.cause === "fright" ? "Running from you" : "Backing away";
      // Temper sets the pace: the hot-headed rush and swing fast, the wary
      // wind up slowly and step back after each blow. A long tool keeps its distance.
      const stats = statsOf(this.state.manifest.seed, a);
      const hot = stats.agreeableness < 35 || stats.extraversion > 70, wary = !hot && stats.neuroticism > 55;
      const reach = weaponOf(undefined, this.item(a.heldItem ?? "")?.hand).reach ?? 1;
      const away = [Math.sign(a.pos.x - p.pos.x), Math.sign(a.pos.y - p.pos.y)];
      if (t.fight && t.windup !== undefined) {
        a.direction = this.directionTo(a.pos, p.pos);
        if (this.state.clock < t.windup) continue;
        t.windup = undefined;
        this.struckBy(a, reach);
        if (wary) this.stagger(a, away);
        continue;
      }
      if (t.fight && reach > 1 && near <= 1 && this.state.clock >= (t.strikeAfter ?? 0)) {
        this.stagger(a, away);
        continue;
      }
      if (t.fight && near <= reach) {
        // Ticks are six seconds: half a household swings on the off beat, so their blows do not land as one.
        const beat = (this.state.clock + (random(this.state.manifest.seed, "blow-beat", a.id) < 0.5 ? 0 : 6)) % 12 === 0;
        if (this.state.clock < (t.strikeAfter ?? 0)) {
          if (beat) this.shovedBy(a);
          continue;
        }
        // A blow every twelve seconds, and none just after being driven back.
        if (!beat || this.state.clock - (t.staggered ?? -99) < 12) continue;
        // About a real second to jump clear, step out of reach or raise a guard.
        t.windup = this.state.clock + (hot ? 12 : wary ? 24 : 18);
        this.cue(a.id, "windup", p.pos);
        if (random(this.state.manifest.seed, "fight-shout", a.id, this.state.clock) < 0.3) this.shout(a);
        continue;
      }
      if (t.fight) {
        // Round the furniture, not just straight at you.
        // The player's own cell is the goal, not an obstacle; blocking it made every search fail at full cost.
        const path = findPath(a.pos, p.pos, (x, y) => !(x === p.pos.x && y === p.pos.y) && (this.blocked(x, y, a.pos.space) || !!this.actorAt({ ...a.pos, x, y }, a.id)), 400);
        for (const step of path.slice(0, hot ? 2 : 1))
          if (!(step.x === p.pos.x && step.y === p.pos.y)) this.moveActor(a, { ...a.pos, ...step });
        a.direction = Math.abs(p.pos.x - a.pos.x) > Math.abs(p.pos.y - a.pos.y) ? (p.pos.x > a.pos.x ? 1 : 3) : p.pos.y > a.pos.y ? 2 : 0;
        continue;
      }
      const toward = -1;
      // Backing off is a step a tick; a fright is a run.
      for (let i = t.cause === "fright" ? 3 : 1; i > 0; i--) {
        const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]]
          .map(([dx, dy]) => ({ ...a.pos, x: a.pos.x + dx, y: a.pos.y + dy }))
          .filter((c) => !this.blocked(c.x, c.y, c.space) && !this.actorAt(c, a.id) && !(c.x === p.pos.x && c.y === p.pos.y))
          .sort((c1, c2) => toward * (distance(c1, p.pos) - distance(c2, p.pos)));
        if (steps[0] && toward * (distance(steps[0], p.pos) - distance(a.pos, p.pos)) < 0) this.moveActor(a, steps[0]);
      }
      a.direction = Math.abs(p.pos.x - a.pos.x) > Math.abs(p.pos.y - a.pos.y) ? (p.pos.x > a.pos.x ? 1 : 3) : p.pos.y > a.pos.y ? 2 : 0;
    }
  }
  /** Something thrown lands within a few paces of people or animals. Everyone
   * jumps; then the timid run, the hot-tempered who don't like you come at you,
   * and the nearest of the rest marches over to have it out. */
  private nearMiss(at: Position, struckGroup?: string) {
    const clock = this.state.clock, seed = this.state.manifest.seed;
    const close = (q: Point) => Math.max(Math.abs(q.x - at.x), Math.abs(q.y - at.y)) <= 3;
    const people = this.state.actors
      .filter((a) => a.kind === "human" && !a.dead && !a.terror && a.id !== this.conversing && a.pos.space === at.space && close(a.pos))
      .sort((a, b) => distance(a.pos, at) - distance(b.pos, at));
    let spoken = !!this.approaching;
    for (const a of people) {
      this.cue(a.id, "alarm", at);
      this.nuisance.set(a.id, { what: "threw a rock that nearly hit you", at: clock });
      hear(a, { act: "nearly hit with a thrown rock", object: a.name, victim: a.id, tone: -2, at: clock, hops: 0 });
      const age = a.age ?? 30, stats = statsOf(seed, a);
      if (age < 14 || age >= 65 || stats.neuroticism >= 65 || (a.health ?? 100) <= 25) {
        a.terror = { until: clock + 45, place: a.pos.space, fight: false, cause: "fright" };
        a.offRoutine = true;
        this.event(`${a.name} yelps and runs.`, "social");
        continue;
      }
      const warmth = a.trust, friend = warmth >= 3;
      this.regard(a, friend ? -1 : -2);
      if (warmth < 0 && this.standsGround(a)) {
        this.retaliate(a, false, true);
        if (a.terror?.fight) a.terror.strikeAfter = clock + 12;
        continue;
      }
      if (spoken) continue;
      spoken = true;
      a.offRoutine = true;
      this.approaching = {
        id: a.id,
        line: friend ? "Hey! Watch where you're throwing those. You nearly hit me!" : "What do you think you're doing? That nearly took my head off!",
        situation: `The player just threw a rock that landed right beside you and nearly hit you, and you have marched straight over about it. ${friend ? "You like them, so you are more shaken and exasperated than hostile." : "You don't much like or know them, and you are angry."} Let your temperament decide how hard you come at them. Say it to their face; do not greet them or make small talk.`,
        until: clock + 300,
      };
    }
    for (const g of this.state.fauna ?? []) {
      if (g.id === struckGroup || aerialStates.has(g.state) || !g.members.some(close)) continue;
      const profile = faunaProfile(g.speciesId);
      if (!profile) continue;
      const temper = faunaCombat(profile).temper;
      const lead = g.members.find(close)!;
      const charges = temper !== "bolt" && (profile.category === "wild" || random(seed, "near-miss", g.id, clock) < 0.3);
      this.cue(`${g.id}-${lead.n}`, charges ? "anger" : "alarm", at);
      if (charges) {
        g.provoked = clock + 240;
        continue;
      }
      g.panic = 1;
      g.alarm = clock;
      g.target = undefined;
      if (profile.locomotion !== "ground-and-flight" && profile.art.flee) {
        g.state = "flee";
        g.since = clock;
      }
    }
  }
  /** The clock the player first walked out of earshot mid-conversation. */
  private walkingOff?: number;
  /** The player walking off mid-conversation. Someone who wants something of
   * them follows a little way, then gives up; anyone else lets them go. */
  private walkAway(clock: number) {
    const a = this.conversing ? this.actorsById?.get(this.conversing) : undefined;
    const p = this.state.player;
    const gap = a && a.pos.space === p.pos.space ? distance(a.pos, p.pos) : Infinity;
    if (!a || gap <= 3) {
      this.walkingOff = undefined;
      return;
    }
    const plot = this.state.plot;
    const owed = !!plot && !plot.ended && (plot.owed ?? 0) > 0 && plot.cast[plotTemplate(plot)?.payee ?? "creditor"] === a.id;
    const pursues = owed || this.approacher?.id === a.id || this.confronting === a.id || !!a.terror?.fight || (a.wronged ?? -Infinity) > clock - 300;
    this.walkingOff ??= clock;
    if (pursues && gap <= 8 && clock - this.walkingOff < 30) {
      // A brisk walk: three paces a tick, the player's own walking pace.
      for (let i = 0; i < 3 && distance(a.pos, p.pos) > 1.6; i++) {
        // Where the player stands is the goal, even if it is a wall top or a doorstep.
        const step = findPath(a.pos, p.pos, (x, y) => !(x === p.pos.x && y === p.pos.y) && (this.blocked(x, y, a.pos.space) || !!this.actorAt({ ...a.pos, x, y }, a.id)), 400)[0];
        if (!step || (step.x === p.pos.x && step.y === p.pos.y)) break;
        this.moveActor(a, { ...a.pos, ...step });
      }
      a.activity = "Following you";
      return;
    }
    const line = owed ? "This isn't over. I'll be back for what you owe." :
      pursues ? (a.trust < 0 ? "Don't you walk away from me!" : "Hey! I wasn't finished!") :
      a.trust >= 3 ? "Oh. Alright then." : "Fine. Go, then.";
    this.event(`${a.name} calls after you: “${line}”`, "social");
    this.cue(a.id, pursues ? "anger" : "refuse", p.pos);
    a.memories.push("The player walked off in the middle of talking to me");
    hear(a, { act: "walked off mid-conversation with", object: a.name, victim: a.id, tone: pursues ? -2 : -1, at: clock, hops: 0 });
    const warmth = a.trust;
    this.regard(a, pursues || statsOf(this.state.manifest.seed, a).neuroticism >= 60 ? -2 : -1);
    if (pursues && warmth < 0 && this.standsGround(a)) this.retaliate(a, false, true);
    if (this.approacher?.id === a.id) this.approacher = undefined;
    if (this.confronting === a.id) this.confronting = undefined;
    this.brokeOff = a.id;
    this.conversing = undefined;
    this.walkingOff = undefined;
  }
  /** A householder's blow: a fist, or whatever they are holding. It knocks
   * the player back a step; enough of them and the player goes down, to wake
   * wherever someone carries them. */
  private struckBy(a: Actor, reach = 1) {
    const p = this.state.player;
    this.brokeOff = a.id;
    const armed = !!a.heldItem;
    this.cue(a.id, "strike", p.pos);
    if (p.pos.space !== a.pos.space || Math.max(Math.abs(a.pos.x - p.pos.x), Math.abs(a.pos.y - p.pos.y)) > reach || this.state.clock - this.lastJump <= 6) {
      this.event(`${a.name} swings and misses.`);
      return;
    }
    if (this.state.clock - this.hurtAt < 20) return;
    if (this.state.clock <= this.guardUntil && p.direction === this.directionTo(p.pos, a.pos)) {
      this.cue("player", "block", a.pos);
      this.stagger(a, [Math.sign(a.pos.x - p.pos.x), Math.sign(a.pos.y - p.pos.y)]);
      if (a.terror) a.terror.staggered = this.state.clock;
      this.event(`You block ${a.name}'s blow and drive them back.`);
      return;
    }
    const damage = (armed ? 10 : 5) + Math.floor(random(this.state.manifest.seed, "blow", a.id, this.state.clock) * 5);
    const dir = { x: Math.sign(p.pos.x - a.pos.x), y: Math.sign(p.pos.y - a.pos.y) };
    const next = { ...p.pos, x: p.pos.x + dir.x, y: p.pos.y + dir.y };
    if (!this.blocked(next.x, next.y, next.space) && !this.actorAt(next, "player")) p.pos = next;
    p.health = Math.max(0, (p.health ?? 100) - damage);
    this.hurtAt = this.state.clock;
    const edge = !!this.item(a.heldItem ?? "")?.hand?.edge;
    const mark = p.health > 0 && this.pickInjury(`blow:${a.id}`, edge ? [["gash", 0.2], ["cut", 0.6]]
      : armed ? [["concussion", 0.06], ["broken-arm", 0.03], ["cracked-ribs", 0.05], ["bruises", 0.3]]
      : [["broken-nose", 0.03], ["black-eye", 0.08], ["split-lip", 0.06]]);
    this.cue("player", "struck", a.pos);
    this.flinch(p.pos);
    this.event(`${a.name.toUpperCase()} HITS YOU${armed ? ` WITH THE ${this.item(a.heldItem!)?.name.toUpperCase() ?? "WEAPON"}` : ""}! (-${damage})`);
    if (mark) this.injure(mark);
    // A beating puts you down; a blade kills.
    if (p.health <= 0 && this.item(a.heldItem ?? "")?.hand?.edge) this.die(`wounds from a fight with ${a.name}`);
    else if (p.health <= 0) this.pendingCollapse = { by: a.name, part: this.pickInjury("beaten", [["cracked-ribs", 0.45], ["concussion", 0.25], ["broken-nose-bad", 0.15], ["broken-arm", 0.15]]) ?? "bruises" };
  }
  /** Kin or a friend who sees the player in a fight. Once a fight, the nearest
   * steps in and has their say; what they say decides what they do. */
  allyCall?: string;
  private allySide?: { id: string; foe: string; at: number };
  private sideWith(clock: number) {
    if (!this.fighting() || this.conversing || (this.allySide && clock - this.allySide.at < 600)) return;
    const p = this.state.player;
    const foe = this.state.actors.find((a) => a.terror?.fight && a.pos.space === p.pos.space && distance(a.pos, p.pos) <= 10);
    if (!foe) return;
    const kin = new Set(kinOf(this.state).map((k) => k.actor.id));
    const ally = this.state.actors
      .filter((a) => a.kind === "human" && !a.dead && !a.terror && !a.defends && a.id !== foe.id && (a.age ?? 30) >= 12 &&
        a.pos.space === p.pos.space && distance(a.pos, p.pos) <= 8 && (kin.has(a.id) || a.trust >= 3))
      .sort((x, y) => distance(x.pos, p.pos) - distance(y.pos, p.pos))[0];
    if (!ally) return;
    this.allySide = { id: ally.id, foe: foe.id, at: clock };
    this.allyCall = ally.id;
    ally.offRoutine = true;
    ally.direction = this.directionTo(ally.pos, p.pos);
    this.cue(ally.id, "alarm", p.pos);
  }
  allyContext(a: Actor) {
    const side = this.allySide, foe = side?.id === a.id ? this.state.actors.find((x) => x.id === side.foe) : undefined;
    if (!foe?.terror?.fight) return "";
    const kin = kinOf(this.state).find((k) => k.actor.id === a.id)?.kind;
    const who = kin ? `your ${kin === "partner" ? "spouse" : kin === "child" ? "parent" : kin === "parent" ? "child" : "sibling"}` : "your friend";
    const started = foe.terror.cause === "assault" ? `and the player threw the first blow at ${foe.name}` : `and ${foe.name} came at the player`;
    return `A FIGHT IS HAPPENING RIGHT NOW in front of you. The player, ${who}, is trading blows with ${foe.name}, ${started}. React at once in one or two short lines, as this person really would, from your temperament and how you feel about each of them: egg them on, scream at them to stop, or wade in yourself. No greeting. Set side.`;
  }
  sideReply(a: Actor, side: "join" | "cheer" | "stop" | "leave") {
    const foe = this.allySide?.id === a.id ? this.state.actors.find((x) => x.id === this.allySide!.foe) : undefined;
    if (!foe?.terror?.fight) return;
    const clock = this.state.clock;
    if (side === "join" || side === "cheer") {
      a.defends = { foe: foe.id, until: clock + 900, cheer: side === "cheer" || undefined };
      a.offRoutine = true;
      if (side === "join") {
        this.event(`${a.name} wades in against ${foe.name}!`, "social");
        this.combatUntil = Math.max(this.combatUntil, clock + 300);
      }
      return;
    }
    if (side === "leave") {
      this.event(`${a.name} wants no part of it and walks off.`, "social");
      this.walkOff(a, "home");
      return;
    }
    for (const f of this.state.actors) {
      if (!f.terror?.fight || f.pos.space !== a.pos.space) continue;
      delete f.terror;
      f.offRoutine = false;
    }
    this.combatUntil = clock;
    a.offRoutine = false;
    this.event(`${a.name} pulls you away from ${foe.name}.`, "social");
  }
  /** An ally's tick: closes on the foe and hits them, or stands by and cheers. */
  private defend(a: Actor) {
    const d = a.defends!, clock = this.state.clock;
    const foe = this.state.actors.find((x) => x.id === d.foe);
    if (!foe || foe.dead || !foe.terror?.fight || clock > d.until || a.pos.space !== foe.pos.space) {
      delete a.defends;
      a.offRoutine = false;
      return;
    }
    a.direction = this.directionTo(a.pos, foe.pos);
    if (d.cheer) {
      a.activity = "Cheering you on";
      const lines = ["Go on! Hit them!", "Don't let up!", "Get them!", "You've got this!"];
      if (random(this.state.manifest.seed, "cheer", a.id, clock) < 0.12)
        this.shout(a, lines[Math.floor(random(this.state.manifest.seed, "cheer-line", a.id, clock) * lines.length)]);
      return;
    }
    a.activity = `Fighting ${foe.name}`;
    if (Math.max(Math.abs(a.pos.x - foe.pos.x), Math.abs(a.pos.y - foe.pos.y)) > 1) {
      const step = findPath(a.pos, foe.pos, (x, y) => !(x === foe.pos.x && y === foe.pos.y) && (this.blocked(x, y, a.pos.space) || !!this.actorAt({ ...a.pos, x, y }, a.id)), 400)[0];
      if (step && !(step.x === foe.pos.x && step.y === foe.pos.y)) this.moveActor(a, { ...a.pos, ...step });
      return;
    }
    if (clock % 12 !== 6) return;
    const damage = 5 + Math.floor(random(this.state.manifest.seed, "ally-blow", a.id, clock) * 5);
    foe.health = Math.max(0, (foe.health ?? 100) - damage);
    this.cue(a.id, "strike", foe.pos);
    this.cue(foe.id, "struck", a.pos);
    this.stagger(foe, [Math.sign(foe.pos.x - a.pos.x), Math.sign(foe.pos.y - a.pos.y)]);
    this.event(`${a.name} hits ${foe.name}.`, "social");
    if (foe.health <= 0) this.dies(foe, "of injuries after a fight");
  }
  /** Raise a guard: a blow from in front that lands in the next second is caught. */
  guard() {
    this.guardUntil = this.state.clock + 18;
    this.cue("player", "halt");
  }
  /** After a blow lands, about a real second in which no other can. */
  private hurtAt = -99;
  private guardUntil = -99;
  /** Write a skirmish's result back onto the people who fought it: health,
   * the marks it left on the player, the dead, and a player beaten down. */
  settleFight(results: readonly FightResult[], by = "someone") {
    for (const r of results) {
      const me = r.id === this.state.player.id;
      const a = me ? this.state.player : this.state.actors.find((x) => x.id === r.id);
      if (!a || a.dead) continue;
      a.health = Math.max(r.dead || r.down ? 0 : 1, Math.round((a.health ?? 100) * r.left));
      if (!me) {
        if (r.dead) this.dies(a, "of injuries after a fight");
        continue;
      }
      for (const hurt of r.wounds) {
        const mark = this.pickInjury(`fight:${hurt}:${r.wounds.length}`, WOUNDS[hurt]);
        if (mark) this.injure(mark);
      }
      if (r.dead) this.die(`wounds from a fight with ${by}`);
      else if (r.down) this.pendingCollapse = { by, part: this.pickInjury("beaten", WOUNDS.crush) ?? "bruises" };
    }
  }
  fighting() {
    return this.state.clock < this.combatUntil && this.state.actors.some((a) => a.terror?.fight && a.pos.space === this.state.player.pos.space);
  }
  /** What someone yells mid-fight, over their head. */
  private shout(a: Actor, text?: string) {
    const lines = a.terror?.cause === "fright" ? ["Help! Somebody help!", "Leave us alone!"]
      : this.intrusion?.place === parseFloor(a.pos.space).place ? ["Get out of my house!", "Out! Now!", "Thief!", "You'll regret this!"]
      : ["Come on, then!", "You asked for this!", "Had enough?", "Stay down!"];
    text ??= lines[Math.floor(random(this.state.manifest.seed, "shout", a.id, this.state.clock) * lines.length)];
    this.signal({ kind: "say", who: a.id, text });
  }
  /** Squaring up before the first blow: chest to chest, a push, no harm. */
  private shovedBy(a: Actor) {
    const p = this.state.player;
    const next = { ...p.pos, x: p.pos.x + Math.sign(p.pos.x - a.pos.x), y: p.pos.y + Math.sign(p.pos.y - a.pos.y) };
    if (!this.blocked(next.x, next.y, next.space) && !this.actorAt(next, "player")) p.pos = next;
    this.cue(a.id, "anger", p.pos);
    this.flinch(p.pos);
    this.event(`${a.name} shoves you back.`, "social");
  }
  private heal(amount: number) {
    const p = this.state.player, current = p.health ?? 100;
    const ceiling = this.state.manifest.survival ? Math.max(current, Math.round(100 - 70 * ailing(this.state, p.id, this.state.clock))) : 100;
    p.health = Math.min(ceiling, current + amount);
  }
  private hurt(damage: number, cause: string, injury?: InjuryId) {
    const p = this.state.player;
    if (p.dead || damage <= 0) return;
    p.health = Math.max(0, (p.health ?? 100) - damage);
    if (this.state.baby) jolt(this.state.baby, 45);
    if (p.health <= 0) return this.die(cause);
    if (injury) this.injure(injury);
  }
  /** Picks one of `odds` ([id, chance] in turn) or nothing. */
  private pickInjury(purpose: string, odds: readonly (readonly [InjuryId, number])[]) {
    let roll = this.rng(`injury:${purpose}:${this.state.clock}`);
    for (const [id, chance] of odds) if ((roll -= chance) < 0) return id;
    return undefined;
  }
  /** An injury to the player. A worse one than they have takes its place; a
   * serious one stops the world for a moment (the `injured` signal) and then
   * a card says what it means. `quiet` leaves the card to whoever calls. */
  private injure(id: InjuryId, quiet = false) {
    const p = this.state.player, def = injuryDef(id)!, clock = this.state.clock;
    const had = this.injuryNow();
    if (had && (had.def.grade > def.grade || had.def.id === id)) return;
    const [lo, hi] = def.days;
    const days = Math.round(lo + (hi - lo) * this.rng(`injury-days:${id}:${clock}`));
    p.injury = { id, name: def.name, since: clock, until: clock + days * 86400, ...(def.open ? { open: true } : {}) };
    if (def.grade === 3 || def.id === "burn") this.scar(def.id);
    if (def.grade < 2) return void this.event(`${def.felt} (${def.name})`);
    if (quiet) return;
    this.signal({ kind: "injured", id, grade: def.grade });
    this.event(`${def.felt} You have ${def.name}.`);
    this.setback = {
      serial: (this.setback?.serial ?? 0) + 1,
      kicker: "INJURED",
      title: def.name.replace(/^an? /, "").replace(/^./, (c) => c.toUpperCase()),
      text: def.felt,
      lines: injuryLines(def, days, this.world.pack.setting?.year ?? 1500),
      injury: id,
    };
  }
  /** The injury still mending, how far along, and what it stops. */
  injuryNow(): { def: InjuryDef; mended: number } | undefined {
    const i = this.state.player.injury, clock = this.state.clock;
    const def = injuryDef(i?.id);
    if (!i || !def || i.until <= clock) return undefined;
    return { def, mended: (clock - (i.since ?? clock)) / Math.max(1, i.until - (i.since ?? clock)) };
  }
  private bodyMemo?: { key: string; body: ReturnType<typeof conditionBody> };
  /** What the player was born with or has lived with for years. */
  body() {
    const p = this.state.player, setting = this.world.pack.setting;
    const key = `${this.state.manifest.seed}|${setting?.year}|${p.age}|${p.role}|${p.condition}`;
    if (this.bodyMemo?.key !== key) this.bodyMemo = { key, body: conditionBody(this.state.manifest.seed, p, setting) };
    return this.bodyMemo.body;
  }
  /** What the player's figure wears: a wheelchair or a peg over any injury, else the injury's sling or crutch, else a lasting stick. */
  hurtLook() {
    const now = this.injuryNow(), lasting = this.body().look;
    if (lasting === "wheelchair" || lasting === "trolley" || lasting === "peg") return lasting;
    return hurtLook(now?.def, now?.mended) ?? lasting;
  }
  /** How the player can move today: the injury mending, a leg that knit crooked, and what they live with. */
  gait() {
    const now = this.injuryNow(), l = injuryLimits(now?.def, now?.mended), b = this.body();
    const crooked = this.state.player.scars?.includes("crooked-leg");
    return {
      ...l,
      pace: Math.min(l.pace, b.pace, crooked ? 0.88 : 1),
      run: l.run && b.run,
      climb: l.climb && b.climb,
      ride: l.ride && b.ride,
      lame: Math.max(l.lame, b.lame, crooked ? 1 : 0) as 0 | 1 | 2,
    };
  }
  /** Tiers the ground falls away in the next cell: what a step off this edge would drop. */
  dropAhead(dx: number, dy: number) {
    const p = this.state.player;
    if (p.pos.space !== "outside" || p.perch || p.afloat) return 0;
    const height = (x: number, y: number) => this.world.topography?.(x, y)?.height ?? (this.world.elevation?.(x, y) ?? 0) / TERRAIN_STEP;
    return Math.max(0, height(p.pos.x, p.pos.y) - height(p.pos.x + dx, p.pos.y + dy));
  }
  /** The old, small children and the hurt fall harder: a drop a fit adult takes on bent legs can break them. */
  private frailty(age: number, health: number, hurt: boolean) {
    return (age >= 70 ? 1.6 : age >= 55 ? 1.3 : age < 10 ? 1.15 : 1) * (health < 30 ? 1.4 : health < 60 ? 1.2 : 1) * (hurt ? 1.2 : 1);
  }
  /** Two tiers is safe for the fit, three breaks something, four (about ten metres) kills. Deep water takes most of it.
   * The nimble break a fall; the clumsy take it whole. */
  private fallHarm(to: Position, drop: number, frail: number, agility: number) {
    const ground = this.groundClass(to.x, to.y, to.space);
    const cushion = ground === "sand" || ground === "snow" ? 0.8 : ground === "stone" || ground === "rock" ? 1.25 : 1;
    const depth = to.space === "outside" && this.world.topography ? waterDepthAt(this.world.topography, to.x + 0.5, to.y + 0.5) : 0;
    const deep = depth > MAX_WADING_DEPTH, reach = drop * frail;
    const nimble = agility >= 70 ? 0.85 : agility < 35 ? 1.15 : 1;
    const damage = reach <= 2.05 ? 0 : Math.round(22 * Math.pow(reach - 1.6, 1.75) * cushion * nimble * (deep ? 0.15 : depth > 0.05 ? 0.6 : 1));
    return { damage, deep, nimble };
  }
  /** A running collision between two people. Either may go down, by how fast the player was going and how steady
   * each is: age, health, an injury, strength and agility. Someone knocked down next to a drop may go over it. */
  private knock(a: Actor, dx: number, dy: number) {
    const s = this.state, p = s.player, seed = s.manifest.seed, now = s.clock, setting = this.world.pack.setting;
    const mine = s.manifest.survival ? this.stats() : statsOf(seed, p), theirs = statsOf(seed, a);
    const steady = (st: { strength: number; agility: number }) =>
      (st.agility >= 70 ? 0.8 : st.agility < 35 ? 1.2 : 1) * (st.strength >= 70 ? 0.85 : st.strength < 35 ? 1.15 : 1);
    const age = a.age ?? 30, look = residentLook(seed, a, setting, now);
    const frail = this.frailty(age, a.health ?? 100, !!look.hurt || look.lame > 0);
    const them = frail * steady(theirs) * (age < 12 ? 1.4 : 1);
    const me = this.frailty(p.age ?? 30, p.health ?? 100, !!(this.injuryNow() || this.body().look)) * steady(mine) * ((p.age ?? 30) < 12 ? 1.4 : 1);
    const push = 0.7 + Math.min(4, this.lastStep.steps) * 0.1 + (mine.strength - theirs.strength) / 200;
    // Two fit adults at a full run: about one time in four they go down, one in eight the runner does.
    const theyFall = this.rng("knock") < Math.min(0.95, 0.24 * push * them);
    const iFall = this.rng("knock-self") < Math.min(0.9, (0.12 * me) / push);
    if (!theyFall && !iFall) return false;
    const height = (q: Point) => this.world.topography?.(q.x, q.y)?.height ?? (this.world.elevation?.(q.x, q.y) ?? 0) / TERRAIN_STEP;
    const outside = p.pos.space === "outside";
    const first = a.name.split(" ")[0];
    let drop = 0, landing: "sprawl" | "supine" | undefined, self: "sprawl" | "supine" | undefined, seconds = 1.6;
    if (theyFall) {
      landing = this.rng("knock-way") < 0.6 ? "supine" : "sprawl";
      const beyond = { ...a.pos, x: a.pos.x + dx, y: a.pos.y + dy };
      const edge = outside ? Math.max(0, height(a.pos) - height(beyond)) : 0;
      const open = !this.blocked(beyond.x, beyond.y, beyond.space) && !this.actorAt(beyond, a.id) || edge >= 2 && !this.offMap(beyond.x, beyond.y) && !this.actorAt(beyond, a.id);
      // Sent a step back; over the lip if that is where the step is.
      if (open && (edge >= 1 || this.rng("knock-back") < 0.5)) {
        this.moveActor(a, beyond);
        drop = edge;
      }
      const harm = drop >= 2 ? this.fallHarm(beyond, drop, frail, theirs.agility).damage : them >= 1.3 && this.rng("knock-hurt") < 0.35 * them ? Math.round(6 * them) : 0;
      a.health = Math.max(0, (a.health ?? 100) - harm);
      const id: InjuryId | undefined = !harm ? undefined : this.pickInjury(`knock:${a.id}`, harm >= 35
        ? [["broken-leg", 0.45], ["broken-ankle", 0.2], ["broken-arm", 0.15], ["cracked-ribs", 0.2]]
        : harm >= 15 ? [["sprained-ankle", 0.35], ["wrenched-knee", 0.2], ["broken-wrist", 0.2], ["cracked-ribs", 0.1]]
        : [["broken-wrist", 0.25], ["wrenched-knee", 0.2], ["sprained-ankle", 0.2], ["bruised-knee", 0.35]]);
      seconds = 1.6 + Math.min(3, harm / 12) + (them > 1.3 ? 0.8 : 0);
      if (a.health <= 0) {
        this.event(`${a.name} goes over the edge and does not get up.`, "social");
        this.signal({ kind: "knocked", who: a.id, landing, drop, seconds: 6 });
        this.dies(a, "of a fall");
        landing = undefined;
      } else {
        const def = id && injuryDef(id);
        if (def) {
          const days = def.days[0] + this.rng("knock-days") * (def.days[1] - def.days[0]);
          a.injury = { id, name: def.name, since: now, until: now + days * 86400 };
        }
        // Down for as long as the scene shows it; clock seconds run about seven to the real one.
        a.errand ??= { to: { ...a.pos }, label: "Getting up", until: now + Math.ceil(seconds * 7) + 4, pose: "idle" };
        this.regard(a, def ? -4 : -2, "fury");
        this.event(drop >= 2 ? `You knock ${a.name} off the edge. ${first} falls ${Math.round(drop)} levels${def ? ` and is hurt: ${def.name}` : ""}.`
          : `You knock ${a.name} to the ground${def ? `. ${first} is hurt: ${def.name}` : ""}.`, "social");
      }
    }
    if (iFall) {
      self = this.rng("knock-self-way") < 0.5 ? "supine" : "sprawl";
      const damage = Math.round(3 * me + this.rng("knock-self-hurt") * 4);
      const back = { ...p.pos, x: p.pos.x - dx, y: p.pos.y - dy };
      const edge = outside && !p.perch && !p.afloat ? Math.max(0, height(p.pos) - height(back)) : 0;
      this.event(theyFall ? "You both go down." : `You bounce off ${a.name} and go down.`, "social");
      if (edge >= 2 && !this.offMap(back.x, back.y) && !this.actorAt(back, "player") && this.rng("knock-self-back") < 0.5) {
        // Thrown back over the lip behind: the fall does the rest.
        const from = { ...p.pos };
        p.pos = back;
        this.fall(from, back);
        self = undefined;
      } else {
        this.lastFall = { drop: 0, damage, frail: me, landing: self };
        this.hurt(damage, "a collision", me >= 1.3 ? this.pickInjury("knock-self", [["broken-wrist", 0.12 * me], ["sprained-ankle", 0.1 * me], ["bruised-knee", 0.2], ["bruises", 0.3]]) : this.pickInjury("knock-self", [["bruises", 0.25]]));
      }
    }
    if (landing || self) this.signal({ kind: "knocked", who: a.id, landing, drop, self, seconds });
    return theyFall;
  }
  private fall(from: Position, to: Position, extra = 0, off?: string) {
    if (!this.state.manifest.hazards) return;
    const height = (q: Position) => q.space !== "outside" ? 0 :
      this.world.topography?.(q.x, q.y)?.height ?? (this.world.elevation?.(q.x, q.y) ?? 0) / TERRAIN_STEP;
    const drop = Math.max(0, height(from) + extra - height(to));
    if (drop <= 1) return;
    const p = this.state.player;
    const frail = this.frailty(p.age ?? 30, p.health ?? 100, !!(this.injuryNow() || this.body().look)) * ((p.fatigue ?? 0) > 65 ? 1.1 : 1);
    const agility = (this.state.manifest.survival ? this.stats() : statsOf(this.state.manifest.seed, p)).agility;
    const { damage, deep, nimble } = this.fallHarm(to, drop, frail, agility);
    const luck = this.rng("fall-landing");
    // Every fall is a drop the scene can show, whatever step led to it.
    this.lastLeap ??= { kind: "drop", distance: 1, seconds: 0, drop: Math.round(drop), reason: "You drop down." };
    this.lastFall = {
      drop, damage, frail,
      landing: deep ? "splash" : !damage ? (drop >= 2 ? "crouch" : "land") : damage < 15 ? "stumble"
        : damage < 35 && frail <= 1.2 && luck < (nimble < 1 ? 0.8 : nimble > 1 ? 0.35 : 0.6) ? "roll" : luck < 0.7 ? "sprawl" : "supine",
    };
    if (!damage) return;
    const flat = this.lastFall.landing === "sprawl" ? "You go down flat on your front" : this.lastFall.landing === "supine" ? "You land on your back" : "You hit the ground hard";
    // A storey and you may turn an ankle; from higher something gives.
    this.hurt(damage, off ? `a fall from ${off}` : "a fall", this.pickInjury("fall", damage >= 35
      ? [["broken-leg", 0.4], ["broken-ankle", 0.2], ["broken-arm", 0.12], ["cracked-ribs", 0.12], ["concussion", 0.1], ["broken-wrist", 0.06]]
      : damage >= 15 ? [["sprained-ankle", 0.3], ["broken-ankle", 0.07], ["broken-wrist", 0.07], ["wrenched-knee", 0.08], ["bruises", 0.3]]
      : [["sprained-ankle", 0.08], ["bruised-knee", 0.25]]));
    this.lastStep.steps = 0;
    if (!this.state.player.dead) this.event(`${flat} and lose ${damage} health.`);
  }
  /** How the last drop ended, for the scene: on the feet, on bent legs, staggering, rolled out of, flat on the front or
   * back, or into deep water. */
  lastFall?: { drop: number; damage: number; /** 1 for a fit adult; higher falls harder and gets up slower. */ frail: number; landing: "land" | "crouch" | "stumble" | "roll" | "sprawl" | "supine" | "splash" };
  fireUntil(now = this.state.clock) {
    if (!this.state.manifest.hazards) return 0;
    const p = this.state.player;
    const at = p.perch?.at ?? p.pos;
    const fires = (this.state.fires ?? []).filter((f) => f.until > now &&
      (f.place ? p.pos.space === f.place || p.pos.space === "outside" &&
        this.buildingAt(at.x, at.y)?.id === f.place :
        fireSpace(f) === p.pos.space && f.x === at.x && f.y === at.y));
    const hearth = this.state.objects.some((o) => o.kind === "fire" && !o.carriedBy &&
      isFlameSource(o, now) && o.pos.space === p.pos.space && covers(o, at.x, at.y));
    return hearth ? Infinity : Math.max(0, ...fires.map((f) => f.until));
  }
  private fireExposure(seconds: number, started: number) {
    const duration = Math.min(seconds, Math.max(0, this.fireUntil(started) - started));
    if (!duration) return;
    const p = this.state.player;
    const fatal = duration * 5 >= (p.health ?? 100);
    if (fatal) this.state.clock = started + Math.max(1, Math.ceil((p.health ?? 100) / 5));
    if (started - this.lastBurnNotice >= 15 || fatal) {
      this.event("The flames burn you. Get clear of the fire!");
      this.lastBurnNotice = started;
    }
    this.hurt(duration * 5, "burns", "burn");
  }
  private lastBurnNotice = -Infinity;
  /** Out in hail. Big stones bruise anyone caught in the open; a roof, a
   * closed car or a tree overhead keeps them off. Once a storm. */
  private hailExposure(started: number) {
    const s = this.state, p = s.player, setting = this.world.pack.setting;
    if (!s.manifest.hazards || !setting || p.dead || p.pos.space !== "outside" || p.drivingVehicle) return;
    const day = Math.floor(started / 86400);
    if (this.hailed === day || weatherAt(skySeed(s.manifest), setting.climate, setting.season, started).hail < 0.6) return;
    this.hailed = day;
    const tree = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
      const d = this.world.decoration(p.pos.x + dx, p.pos.y + dy);
      return !!d?.solid && d.sprite !== "rock";
    });
    if (tree) return this.event("Hail rattles down through the branches over you. Under the tree only a few stones reach you.");
    this.hurt(3 + Math.round(random(s.manifest.seed, "hail", started) * 4), "hailstones", "bruises");
    if (!p.dead) this.event("Hailstones the size of walnuts are coming down. They sting your head and shoulders before you can get under anything.");
  }
  private hailed?: number;
  /** Out in a thunderstorm. Being struck is rare in the open, likelier up a
   * tree or a roof, under a lone tree, on the water or on horseback; a closed
   * car is safe. About one in three struck dies; the rest are burned and
   * knocked flat. */
  private lightningExposure(seconds: number, started: number) {
    const s = this.state, p = s.player, setting = this.world.pack.setting;
    if (!s.manifest.hazards || !setting || p.dead || p.pos.space !== "outside" || p.drivingVehicle) return;
    const storm = weatherAt(skySeed(s.manifest), setting.climate, setting.season, started).storm;
    if (storm < 0.05) return;
    const at = p.perch?.at ?? p.pos;
    const tree = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
      const d = this.world.decoration(at.x + dx, at.y + dy);
      return !!d?.solid && d.sprite !== "rock";
    });
    const exposure = (p.perch ? 8 : tree ? 4 : 1) * (p.afloat ? 4 : 1) * (p.riding && !p.riding.cycle ? 2 : 1);
    if (random(s.manifest.seed, "lightning", started) >= 1 - Math.exp(-4e-6 * storm * exposure * seconds)) return;
    this.signal({ kind: "lightning", at: { x: at.x, y: at.y } });
    if (random(s.manifest.seed, "lightning-kills", started) < 0.35) return this.die("being struck by lightning");
    this.hurt(35 + Math.round(random(s.manifest.seed, "lightning-burn", started) * 25), "being struck by lightning", "burn");
    if (p.dead) return;
    p.perch = undefined;
    this.event("Lightning strikes you. You come to on the ground with your ears ringing and your skin burned in fern-like marks.");
  }
  private timetables = new Map<string, Run[]>();
  /** A train running over the line kills whoever is on it: the player, or
   * someone who ran onto it in a fright or a fight. Townsfolk going about
   * their day wait for it to pass. */
  private trainExposure(started: number, now: number) {
    const s = this.state, setting = this.world.pack.setting;
    if (!s.manifest.hazards || !setting) return;
    const at = s.player.pos;
    const plan = (this.world as Partial<import("../world/v3/generate").SettlementWorld>).planAt?.(at.x, at.y);
    const line = plan?.railway;
    if (!line || at.space !== "outside") return;
    let runs = this.timetables.get(plan.site.id);
    if (!runs) this.timetables.set(plan.site.id, (runs = timetable(s.manifest.seed, plan.site.id, setting, line)));
    for (const a of s.actors)
      if (a.kind === "human" && !a.dead && (a.terror || a.offRoutine) && a.pos.space === "outside" && trainOver(line, runs, started, now, a.pos))
        this.dies(a, "after being hit by a train");
    const p = s.player;
    if (p.dead || p.perch || p.afloat || !trainOver(line, runs, started, now, p.pos)) return;
    this.die("being hit by a train");
  }
  private lastJump = -99;
  /** Striking a kept animal is striking its keeper's property. Anyone who
   * sees it thinks less of you; the keeper most of all, and they say so. */
  private strikeOwned(g: FaunaGroup, killed: boolean, at: Position) {
    if (!g.owner && g.speciesId === "dog" && g.id.endsWith("-dog"))
      g.owner = this.state.actors.find((a) => a.id === `${g.id.slice(0, -4)}-herder-0`)?.id;
    if (g.owner === "player") return;
    const p = this.state.player;
    const memory = `${killed ? "killed" : "struck"}:${g.id}`;
    if (p.memories.includes(memory)) return;
    p.memories.push(memory);
    const label = faunaProfile(g.speciesId)?.label.toLowerCase() ?? "animal";
    const did = killed ? "kill" : "strike";
    if (!g.owner) {
      for (const w of this.witnesses(15, at)) {
        const memory = `Saw player ${did} a wild ${label}`;
        w.memories.push(memory);
        this.witnessReaction(w, memory, 1);
      }
      return;
    }
    this.offend({
      owner: g.owner,
      radius: 15,
      at,
      cost: (theirs) => (theirs ? 10 : 4) * (killed ? 2 : 1),
      story: { act: killed ? "killed" : "struck", object: label },
      memory: (theirs) =>
        `Saw player ${did} ${theirs ? "my" : "a neighbour's"} ${label}`,
      text: (w, theirs) =>
        theirs
          ? `${w.name} shouts at you: that ${label} is theirs.`
          : `${w.name} saw you ${did} a ${label} that is not yours.`,
      ...(killed
        ? { lost: { what: `a ${label} dead`, pos: this.state.player.pos } }
        : {}),
    });
  }
  private directionTo(from: Point, to: Point) {
    const dx = to.x - from.x,
      dy = to.y - from.y;
    return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
  }
  /** What the renderer should play: what the animals did and how people took
   * things, in the order it happened. */
  signals: Signal[] = [];
  private combatSerial = 0;
  private signal(event: SignalInput) {
    this.signals.push({
      ...event,
      serial: ++this.combatSerial,
    } as Signal);
    if (this.signals.length > 32) this.signals.shift();
  }
  /** An animal has run the player down: the hurt, and being thrown by it. */
  private mauled(g: FaunaGroup, m: FaunaMember, dir: Point, damage: number) {
    const p = this.state.player;
    if (p.pos.space !== "outside") return;
    const from = { x: p.pos.x, y: p.pos.y };
    for (let i = 0; i < 2; i++) {
      const next = { ...p.pos, x: p.pos.x + dir.x, y: p.pos.y + dir.y };
      if (
        this.blocked(next.x, next.y, next.space) ||
        this.actorAt(next, "") ||
        this.faunaAt(next.x, next.y)
      )
        break;
      p.pos = next;
    }
    damage *=
      (1 - this.skillLevel("animals") * 0.02) *
      (this.knows("steady-nerve") ? 0.75 : 1);
    p.health = Math.max(0, (p.health ?? 100) - damage);
    const horned = /boar|aurochs|bull|bison|buffalo|rhino|elephant|moose|elk|cattle|ox\b|deer|stag/.test(g.speciesId);
    const wound: InjuryId | undefined = p.health <= 0 || faunaCombat(faunaProfile(g.speciesId)!).venom ? undefined
      : g.rabid ? "rabid-bite"
      : horned ? this.pickInjury(`gored:${g.id}`, damage >= 15 ? [["gored-thigh", 0.35], ["cracked-ribs", 0.3], ["broken-leg", 0.1], ["broken-arm", 0.1]] : [["bruises", 0.5], ["cracked-ribs", 0.15], ["sprained-ankle", 0.1]])
      : this.pickInjury(`mauled:${g.id}`, damage >= 20 ? [["mauling", 0.5], ["gash", 0.35]] : damage >= 8 ? [["bite", 0.35], ["gash", 0.2]] : [["bite", 0.15], ["cut", 0.2]]);
    this.signal({
      kind: "mauled",
      group: g.id,
      n: m.n!,
      damage,
      from,
      to: { x: p.pos.x, y: p.pos.y },
    });
    const name = m.name ?? `the ${faunaName(g, m)}`;
    const Name = `${name[0].toUpperCase()}${name.slice(1)}`;
    if (p.health > 0) {
      if (!this.envenom(g)) this.event(`${Name} hits you hard.`);
      if (wound) this.injure(wound);
      return;
    }
    for (const o of this.state.fauna ?? []) {
      o.provoked = undefined;
      o.attack = undefined;
      for (const om of o.members) om.pose = undefined;
    }
    const how = /crocodile|alligator|caiman/.test(g.speciesId) ? "taken in the water by"
      : /boar|aurochs|bull|bison|buffalo|rhino|elephant|moose|elk|cattle|ox\b/.test(g.speciesId) ? "gored by" : "mauled by";
    const beast = faunaName(g, m);
    this.die(`${how} ${m.name ?? `${/^[aeiou]/.test(beast) ? "an" : "a"} ${beast}`}`);
  }
  /** A venomous snake's bite. Most inject; the venom then runs its course
   * over hours as an illness, which rest and, from 1900, antivenom can turn. */
  private envenom(g: FaunaGroup) {
    if (!faunaCombat(faunaProfile(g.speciesId)!).venom) return false;
    const snake = faunaProfile(g.speciesId)!.label.toLowerCase(), ail = this.poison(this.state.player, g);
    this.event(ail
      ? `The ${snake} bites you. Within minutes the bite is burning and the swelling is spreading up the limb.`
      : `The ${snake} bites you. Two small punctures, and it stings.`);
    if (ail) this.offerCare(ail);
    return true;
  }
  /** Venom into someone, as an illness that runs over hours; undefined for a
   * dry bite or where illness is not simulated. */
  private poison(who: Actor, g: FaunaGroup) {
    const v = faunaCombat(faunaProfile(g.speciesId)!).venom, s = this.state;
    if (!v || !s.manifest.disease || s.ailments?.some((a) => a.who === who.id && a.id === "venom") ||
        random(s.manifest.seed, "venom", g.id, who.id === s.player.id ? "" : who.id, s.clock) >= v.wet) return undefined;
    const ail = infect(s, "venom", who, this.world.pack.setting, s.clock, g.speciesId, "wound");
    ail.days = v.hours / 24;
    ail.infection!.mortality = v.deadly;
    (s.ailments ??= []).unshift(ail);
    return ail;
  }
  private pendingCollapse?: { by: string; part: InjuryId };
  /** What the player reads when they come round. Never saved. */
  setback?: { serial: number; kicker: string; title: string; text: string; lines?: string[]; injury?: InjuryId };
  /** Beaten down in a brawl: it costs the day, what was in hand, some of the
   * game in the bag, and a hurt that takes days to mend. Someone near enough
   * carries them home. Animals and blades kill instead (`die`). */
  private collapse(by: string, part: InjuryId) {
    const p = this.state.player;
    const rescuer = this.state.actors
      .filter((a) => a.kind === "human" && a.pos.space === "outside")
      .map((a) => ({ a, d: distance(a.pos, p.pos) }))
      .filter((e) => e.d < 60)
      .sort((x, y) => x.d - y.d)[0]?.a;
    this.emptyHands();
    const lost: string[] = [];
    // Robbers who beat you take the money first.
    const robbed = this.state.actors.some((a) => a.id.startsWith("robber-") && a.terror?.fight);
    for (const item of robbed ? ["coin", "meat", "hide", "feathers"] : ["meat", "hide", "feathers"]) {
      const n = p.inventory[item] ?? 0;
      const gone = Math.ceil(n / 2);
      if (!gone) continue;
      p.inventory[item] = n - gone;
      lost.push(`${gone} ${this.items[item]?.name.toLowerCase() ?? item}`);
    }
    if (rescuer) p.pos = copy(p.home);
    p.perch = undefined;
    p.activity = "Resting";
    this.outUntil = Infinity;
    if (this.state.manifest.survival) {
      p.health = rescuer ? 35 : 20;
      for (const actor of this.state.actors) if (actor.terror) { delete actor.terror; actor.offRoutine = false; }
    }
    this.advance((rescuer ? 10 : 5) * 3600);
    if (this.state.manifest.survival && p.dead) return;
    p.activity = "Exploring";
    if (!this.state.manifest.survival) p.health = rescuer ? 35 : 20;
    p.hunger = Math.min(100, p.hunger + 15);
    this.injure(part, true);
    const hurt = this.injuryNow()?.def ?? injuryDef(part)!;
    const text = [
      `${by} put you on the ground.`,
      rescuer
        ? `${rescuer.name} found you and had you carried home. You wake ten hours later.`
        : "Nobody came. You come round where you fell, hours later, cold and alone.",
      lost.length ? `Gone from your bag: ${lost.join(", ")}.` : "",
      `You have ${hurt.name}.`,
    ]
      .filter(Boolean)
      .join(" ");
    this.event(text);
    this.outUntil = this.state.clock + 3600;
    this.setback = {
      serial: (this.setback?.serial ?? 0) + 1,
      kicker: "YOU WAKE",
      title: rescuer ? "Carried home" : "Left for dead",
      text,
      lines: hurt.grade > 1 ? injuryLines(hurt, Math.round((p.injury!.until - this.state.clock) / 86400), this.world.pack.setting?.year ?? 1500) : undefined,
    };
  }
  private swimStep(depth: number) {
    const p = this.state.player;
    const deep = depth > MAX_WADING_DEPTH;
    if (!p.afloat && deep && this.carriesMade("raft")) {
      p.afloat = "raft";
      this.event("You push your raft out and climb on.");
    } else if (p.afloat === "raft" && !deep && this.carriesMade("raft")) {
      delete p.afloat;
      this.event("You drag your raft up the bank.");
    } else if (!p.afloat && deep && this.canSwim()) p.afloat = "swimming";
    else if (p.afloat === "swimming" && !deep) delete p.afloat;
    if (p.afloat !== "swimming") {
      if (p.swum) p.swum = Math.max(0, p.swum - 8) || undefined;
      return;
    }
    const before = p.swum ?? 0;
    p.swum = before + 1;
    for (const [at, text] of SWIM_WARNINGS)
      if (before < at * SWIM_RANGE && p.swum >= at * SWIM_RANGE) this.event(text);
  }
  /** How well the ice at a cell bears, or nothing where there is none. */
  iceUnder(x: number, y: number, space = "outside") {
    const sample = this.world.topography;
    return space === "outside" && sample ? iceAt(sample, x, y) : undefined;
  }
  /** On ice a turn made in motion often does not take: the feet carry on the
   * way they were going. */
  private iceCarry(c: { dx: number; dy: number; run?: boolean }) {
    const p = this.state.player, l = this.lastStep;
    if (p.mount || p.afloat || p.perch || p.pos.space !== "outside" || (!l.dx && !l.dy) || (l.dx === c.dx && l.dy === c.dy) ||
        this.state.clock - l.clock > 4 || this.iceUnder(p.pos.x, p.pos.y) === undefined ||
        this.iceUnder(p.pos.x - l.dx, p.pos.y - l.dy) === undefined ||
        this.playerBlocked(p.pos.x + l.dx, p.pos.y + l.dy) || this.rng("ice-turn") >= (c.run ? 0.8 : 0.3)) return undefined;
    return { dx: l.dx, dy: l.dy };
  }
  private iceFall(run: boolean) {
    const p = this.state.player, damage = run ? 6 : 3;
    this.lastImpact = "slip";
    this.lastStep.steps = 0;
    // Odds in turn: mostly bruises, now and then a wrist put out to break the fall.
    let roll = this.rng("ice-injury");
    const odds = run
      ? ([["bruises", 0.3], ["bruised-knee", 0.15], ["sprained-ankle", 0.06], ["broken-wrist", 0.04], ["concussion", 0.03]] as const)
      : ([["bruises", 0.25], ["bruised-knee", 0.1], ["broken-wrist", 0.015]] as const);
    this.hurt(damage, "a fall on the ice", odds.find(([, chance]) => (roll -= chance) < 0)?.[0]);
    if (!p.dead) this.event(`Your feet go out from under you and you land hard on the ice. You lose ${damage} health.`);
  }
  /** A step that ended on ice. Thin ice cracks once as a warning, unless it
   * is run or ridden onto, and then goes; over deep water that is a card. */
  private onIce(c: { run?: boolean }, from: Position) {
    const s = this.state, p = s.player, { x, y } = p.pos, key = `${x},${y}`;
    // A hole skins over again by the next morning.
    for (const [k, b] of this.iceBreaks)
      if (s.clock - b.at > 8 * 3600) {
        const v = this.world.topography?.(b.x, b.y)?.waterVisual;
        if (b.hole && v?.frost !== undefined) v.ice = "solid";
        this.iceBreaks.delete(k);
      }
    const strength = this.iceUnder(x, y);
    if (strength === undefined || !s.manifest.hazards) return;
    if (strength - (c.run ? 0.05 : 0) - (p.mount ? 0.14 : 0) - (p.held ? 0.04 : 0) >= ICE_THIN) {
      if (c.run && !p.mount && this.lastImpact === undefined && this.rng("ice-run") < 0.05) this.iceFall(true);
      return;
    }
    this.lastStep.steps = 0;
    if (!this.iceBreaks.has(key) && !c.run && !p.mount && this.rng("ice-holds") < 0.75) {
      this.iceBreaks.set(key, { x, y, hole: false, at: s.clock });
      this.lastImpact = "creak";
      this.event("The ice cracks under your feet. It is thin here.");
      return;
    }
    this.iceBreaks.set(key, { x, y, hole: true, at: s.clock });
    delete this.world.topography!(x, y).waterVisual!.ice;
    this.lastImpact = "plunge";
    if (waterDepthAt(this.world.topography!, x + 0.5, y + 0.5) <= MAX_WADING_DEPTH) {
      this.hurt(4, "falling through the ice");
      if (!p.dead) this.event("The ice breaks and you drop to your knees in freezing water. You lose 4 health.");
      return;
    }
    if (p.mount) this.event("The ice breaks under the weight and you are thrown into the water.");
    p.afloat = "swimming";
    p.activity = "Swimming";
    s.encounter = { card: ICE_CARD.id, at: { ...from }, clock: s.clock };
    this.offerCard(this.choiceCard(ICE_CARD.id)!);
  }
  private offerFord(x: number, y: number) {
    const s = this.state, p = s.player, sample = this.world.topography;
    if (s.manifest.hazards !== 2 || p.pos.space !== "outside" || p.afloat || p.mount || !sample ||
        sample(x, y)?.waterVisual?.kind !== "river" ||
        waterDepthAt(sample, x + 0.5, y + 0.5) < FORD_DEPTH ||
        waterDepthAt(sample, p.pos.x + 0.5, p.pos.y + 0.5) >= FORD_DEPTH) return false;
    s.encounter = { card: FORD_CARD.id, at: { x, y, space: p.pos.space }, clock: s.clock };
    this.lastStep.steps = 0;
    delete this.lastLeap;
    this.event("You stop at the edge of the current.");
    this.offerCard(this.choiceCard(FORD_CARD.id)!);
    return true;
  }
  private washAshore() {
    const p = this.state.player;
    // Someone already spent does not come round on the shore.
    if (this.state.manifest.hazards && (p.health ?? 100) <= 30) return this.die("drowning");
    const size = this.state.manifest.setting?.playableMap?.size ?? 400;
    let shore: Point | undefined;
    for (let r = 1; r < size && !shore; r++)
      for (let i = -r; i <= r && !shore; i++)
        for (const [x, y] of [[p.pos.x + i, p.pos.y - r], [p.pos.x + i, p.pos.y + r], [p.pos.x - r, p.pos.y + i], [p.pos.x + r, p.pos.y + i]])
          if (this.world.terrain(x, y) !== "water" && !this.deep(x, y) && !this.blocked(x, y, "outside")) {
            shore = { x, y };
            break;
          }
    if (!shore) {
      p.swum = SWIM_RANGE / 2;
      this.event("Your strength gives out, but you catch hold of drifting wood and cling to it until it returns.");
      return;
    }
    this.emptyHands();
    p.pos = { ...shore, space: "outside" };
    delete p.afloat;
    delete p.swum;
    p.activity = "Resting";
    this.outUntil = Infinity;
    this.advance(6 * 3600);
    if (this.state.manifest.survival && p.dead) return;
    p.activity = "Exploring";
    p.health = Math.min(p.health ?? 100, 30);
    p.hunger = Math.min(100, p.hunger + 15);
    const text =
      "Your strength gives out and the water closes over you. Hours later you wake on the shore, coughing up water, with nothing left in your hands.";
    this.event(text);
    this.outUntil = this.state.clock + 3600;
    this.setback = {
      serial: (this.setback?.serial ?? 0) + 1,
      kicker: "YOU WAKE",
      title: "Washed ashore",
      text,
    };
  }
  /** The last thrown prop's flight, for the renderer to arc it over. */
  lastThrow?: {
    from: { x: number; y: number };
    to: { x: number; y: number };
    sprite?: string;
    hit: Hit;
    /** An animal it struck on the way. */
    creature?: CreatureHit;
    id?: string;
    small?: boolean;
    /** Where it skipped on to after landing. */
    bounce?: Point;
    /** A spear: point first, no tumbling. */
    straight?: boolean;
    arrow?: boolean;
    sling?: boolean;
    /** A thrown rock that broke into pieces and is gone. */
    crumbles?: boolean;
    /** What loosed it, when it was not a bow: crossbow, musket, rifle, blowgun, hawk. */
    launcher?: string;
    /** Thrown while burning, so it trails flame through the air. */
    lit?: boolean;
    /** Hit water and hissed out on impact. */
    quenched?: boolean;
  };
  /** A tree that has just given up what it kept in its crown. `taken` is the
   * comb pulled out of a hive, which is what sets the bees off. */
  lastTreeFind?: { x: number; y: number; kind: TreeFind; loot: { item: string; n: number }[]; taken?: boolean };
  /** One standing tree in twenty holds a wild hive, in any season. One in
   * forty of the rest keeps a nest in spring, fruit or cones later on. */
  treeFind(x: number, y: number): TreeFind | undefined {
    const plant = this.world.decoration(x, y);
    const size = plantClass(plant?.sprite);
    if (size !== "small" && size !== "medium" && size !== "large") return undefined;
    const edit = this.state.tiles?.[tileKey(x, y)];
    if (edit?.stage || edit?.shaken) return undefined;
    const seed = this.state.manifest.seed;
    if (random(seed, "tree-hive", x, y) < 1 / 20) return "hive";
    if (random(seed, "tree-find", x, y) >= 1 / 40) return undefined;
    const season = seasonAt(this.world.pack.setting?.season ?? "spring", this.state.clock) ?? "spring";
    const conifer = /pine|spruce|fir|cedar|larch|conifer|cypress|juniper/.test(plant!.sprite);
    const roll = random(seed, "tree-find-kind", x, y);
    if (season === "winter") return undefined;
    if (season === "spring" || (season === "summer" && roll < 0.55)) return "nest";
    return conifer ? "cones" : "fruit";
  }
  /** Knocks a tree's find loose into the player's hands. */
  private shakeTree(x: number, y: number) {
    const kind = this.treeFind(x, y);
    if (!kind) return false;
    const edit = this.editAt(x, y);
    edit.shaken = true;
    if (kind === "hive") edit.hive = true;
    const loot = TREE_FINDS[kind].loot;
    const p = this.state.player;
    for (const { item, n } of loot) p.inventory[item] = (p.inventory[item] ?? 0) + n;
    this.lastTreeFind = { x, y, kind, loot };
    this.event(TREE_FINDS[kind].told);
    return true;
  }
  /** The tree cell of a hive within reach to take comb from: one lying at
   * the foot of a tree next to you, or one in the crown you are up. */
  hiveInReach(): string | undefined {
    const p = this.state.player;
    if (p.pos.space !== "outside") return undefined;
    const up = p.perch?.at;
    if (up) return this.treeFind(up.x, up.y) === "hive" ? Engine.tileTarget(up.x, up.y) : undefined;
    const ahead = this.facingCell();
    for (const q of [ahead, ...[-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ x: p.pos.x + dx, y: p.pos.y + dy })))])
      if (this.state.tiles?.[tileKey(q.x, q.y)]?.hive) return Engine.tileTarget(q.x, q.y);
    return undefined;
  }
  /** Cells where a knocked-down hive still lies with its comb in it. */
  fallenHives(): Point[] {
    return Object.entries(this.state.tiles ?? {})
      .filter(([, e]) => e.hive)
      .map(([k]) => this.tileAt(`tile:${k}`)!);
  }
  private robHive(target: string) {
    const at = this.tileAt(target)!;
    const p = this.state.player;
    const edit = this.editAt(at.x, at.y);
    edit.shaken = true;
    delete edit.hive;
    const loot = [{ item: "honeycomb", n: 2 }];
    for (const { item, n } of loot) p.inventory[item] = (p.inventory[item] ?? 0) + n;
    this.lastTreeFind = { ...at, kind: "hive", loot, taken: true };
    p.bees = { until: this.state.clock + 60, at };
    this.event("You pull the honeycomb out, and the bees pour out after you. Run!");
    this.advance(4);
  }
  /** An angry swarm, each tick. Shut a door on it, get into the water,
   * smoke it off with a torch or outrun it; otherwise it stings. */
  private beeStep(now: number) {
    const p = this.state.player;
    const bees = p.bees;
    if (!bees) return;
    const away = Math.max(Math.abs(p.pos.x - bees.at.x), Math.abs(p.pos.y - bees.at.y));
    const lost =
      p.pos.space !== "outside" ? "You shut the bees out." :
      p.afloat ? "The bees lose you on the water." :
      p.heldItem === "torch" ? "The smoke from your torch drives the bees off." :
      away > 12 ? "You outrun the bees. They drift back to their comb." :
      now >= bees.until ? "The bees give up and drift back to their comb." : undefined;
    if (lost) {
      delete p.bees;
      this.event(lost);
      return;
    }
    if (random(this.state.manifest.seed, "sting", now) >= 0.7) return;
    const damage = 2 + Math.floor(random(this.state.manifest.seed, "sting-hurt", now) * 3);
    this.flinch(p.pos);
    this.event(`A bee stings you! (-${damage})`);
    this.hurt(damage, "bee stings");
  }
  /** The last animal walked into, for the hop it makes out of the way.
   * `yielded` is false when it stood its ground. */
  lastJostle?: {
    group: string;
    species: string;
    n: number;
    yielded: boolean;
    small: boolean;
  };
  /** Walking into an animal. Small ones scatter from under your feet and you
   * keep going; middling ones are shouldered aside and you take the step
   * after; an ox does not move for anybody. Returns where it would go. */
  private jostle(dx: number, dy: number) {
    const p = this.state.player;
    if (p.pos.space !== "outside") return undefined;
    const at = { x: p.pos.x + dx, y: p.pos.y + dy };
    const found = this.faunaAt(at.x, at.y) ?? this.faunaCrossing(at.x, at.y);
    if (!found) return undefined;
    const { g, m } = found;
    const profile = faunaProfile(g.speciesId);
    const mass = profile ? faunaCombat(profile).mass : 3;
    const label = (profile?.label ?? "animal").replace(/ study$/, "");
    const stands = {
      found,
      label,
      small: false,
      to: undefined,
      crossing: false,
    };
    // Still clearing the cell it just left: a bump, and nothing to push.
    if (m.x !== at.x || m.y !== at.y)
      return mass === 0 ? undefined : { ...stands, crossing: true };
    // A fight is not the moment, and nor is one still reeling from a blow.
    if (mass >= 3 || g.provoked || g.attack || (m.stun ?? 0) > this.state.clock)
      return stands;
    // Onward first, then to either side of that, then square to the side.
    const side =
      dx && dy
        ? [
            [dx, 0],
            [0, dy],
          ]
        : [
            [dx + dy, dy + dx],
            [dx - dy, dy - dx],
          ];
    const square =
      dx && dy
        ? [
            [dx, -dy],
            [-dx, dy],
          ]
        : [
            [dy, dx],
            [-dy, -dx],
          ];
    // Validation asks this too, so it must not draw from the counted stream.
    const flip =
      random(this.state.manifest.seed, "jostle", g.id, m.n ?? 0, m.x, m.y) <
      0.5;
    const order = [
      [dx, dy],
      ...(flip ? side.slice().reverse() : side),
      ...(flip ? square.slice().reverse() : square),
    ];
    const world = {
      blocked: (x: number, y: number) => this.blocked(x, y, "outside"),
      canCross: this.world.canCross
        ? (a: Point, b: Point) => this.world.canCross!(a, b)
        : undefined,
      topography: this.world.topography
        ? (x: number, y: number) => this.world.topography!(x, y)
        : undefined,
    };
    const to = order
      .map(([ox, oy]) => ({ x: at.x + ox, y: at.y + oy }))
      .find(
        (c) =>
          !(c.x === p.pos.x && c.y === p.pos.y) &&
          stepAllowed(world, profile ?? {}, at, c) &&
          !this.faunaAt(c.x, c.y) &&
          !this.actorAt({ ...c, space: "outside" }, ""),
      );
    return { found, label, small: mass === 0, to, crossing: false };
  }
  /** An animal part-way out of this cell. Hens are under your feet anyway. */
  private faunaCrossing(x: number, y: number) {
    for (const g of this.state.fauna ?? []) {
      if (Math.abs(g.pos.x - x) > 24 || Math.abs(g.pos.y - y) > 24) continue;
      if (aerialStates.has(g.state)) continue;
      const m = g.members.find(
        (m) =>
          m.trail &&
          m.trail.x === x &&
          m.trail.y === y &&
          m.trail.until > this.state.clock,
      );
      if (m) return { g, m };
    }
    return undefined;
  }
  /** The last shove, for the scuff it leaves and the sound it makes. */
  lastShove?: {
    from: { x: number; y: number };
    to: { x: number; y: number };
    ids: string[];
    ground: HitClass;
    /** Cells a rolling stone passed through, when it did more than shift. */
    path?: Point[];
    /** What it found where it stopped. */
    landing?: Landing;
    refused?: ShoveRefusal["refused"];
  };
  /** A solid prop standing on the cell, whether or not it can be moved.
   * Reads the per-tick cell index when there is one, like `blocked` does. */
  private solidPropAt(x: number, y: number, space: string) {
    const key = `${space}:${x},${y}`;
    const here =
      this.tickObstacles?.get(key) ??
      (this.tickObstacles ? [] : this.state.objects);
    return here.find(
      (o) =>
        !!o.prop &&
        !!propDefs[o.prop]?.solid &&
        !o.carriedBy &&
        !o.broken &&
        !o.submerged &&
        o.pos.space === space &&
        covers(o, x, y),
    );
  }
  private shoveWorld(): ShoveWorld {
    return {
      ground: (x, y, space) => this.ground(x, y, space),
      propAt: (x, y, space) => this.solidPropAt(x, y, space),
      actorAt: (x, y, space) =>
        this.state.actors.some(
          (a) => a.pos.space === space && a.pos.x === x && a.pos.y === y,
        ),
      crossable: (from, to, space) =>
        space !== "outside" ||
        !this.world.canCross ||
        this.world.canCross({ ...this.state.player.pos, ...from }, to),
      shoveOf: (o) => propDefs[o.prop ?? ""]?.shove,
    };
  }
  private toppleTarget(dx: number, dy: number, run = false) {
    if (this.state.player.perch || (dx !== 0 && dy !== 0)) return undefined;
    const p = this.state.player.pos;
    const o = this.solidPropAt(p.x + dx, p.y + dy, p.space);
    return o && !o.tipped && propDefs[o.prop!]?.topples && (run || o.lean) &&
      !this.ground(o.pos.x, o.pos.y, o.pos.space) ? o : undefined;
  }
  private tiltProp(o: WorldObject, dx: number, dy: number): "leaned" | "tipped" {
    this.propOwnership(o, "topple");
    if (o.lean) {
      o.tipped = true;
      o.open = true;
      delete o.lean;
      return "tipped";
    }
    o.lean = dx < 0 || (!dx && dy < 0) ? -1 : 1;
    return "leaned";
  }
  /** What a step in this direction would do to whatever is standing there.
   * Undefined when the cell holds nothing a shoulder could ever move, so the
   * ordinary blocked path still answers for walls, wells and shut gates. */
  shovePlan(dx: number, dy: number): ShovePlan | ShoveRefusal | undefined {
    const p = this.state.player;
    if (p.perch || (dx !== 0 && dy !== 0)) return undefined;
    const target = this.solidPropAt(p.pos.x + dx, p.pos.y + dy, p.pos.space);
    if (!target || !propDefs[target.prop ?? ""]?.shove) return undefined;
    return planShove(
      this.shoveWorld(),
      target,
      { dx, dy },
      (this.state.manifest.survival ? this.stats() : statsOf(this.state.manifest.seed, p)).strength,
    );
  }
  private settleWorld(): SettleWorld {
    return {
      depth: (x, y, space) =>
        space === "outside" && this.world.topography
          ? waterDepthAt(this.world.topography, x + 0.5, y + 0.5)
          : 0,
      groundHit: (x, y, space) => this.groundClass(x, y, space),
      actorAt: (x, y, space) =>
        this.state.actors.find(
          (a) => a.pos.space === space && a.pos.x === x && a.pos.y === y,
        ),
      fireAt: (x, y, space) =>
        this.state.objects.some(
          (o) =>
            o.kind === "fire" &&
            o.pos.space === space &&
            o.pos.x === x &&
            o.pos.y === y,
        ),
      cropAt: (x, y, space) => space === "outside" && !!this.cropAt(x, y),
    };
  }
  private rollWorld(space: string): RollWorld {
    return {
      elevation: (x, y) =>
        space === "outside" && this.world.elevation
          ? this.world.elevation(x, y)
          : 0,
      // A person stops a stone: the roll ends against them, and the landing
      // table is what decides whether that hurt.
      clear: (x, y) =>
        !this.ground(x, y, space) &&
        !this.solidPropAt(x, y, space) &&
        !this.state.actors.some(
          (a) => a.pos.space === space && a.pos.x === x && a.pos.y === y,
        ),
    };
  }
  /** Applies a landing to the world and reports it. A stone in deep water is
   * gone: it keeps its cell so the renderer can show it on the bed, but it
   * stops blocking and stops answering to a shoulder. */
  private land(object: WorldObject, cell: Point, energy: number): Landing {
    const space = object.pos.space;
    const def = propDefs[object.prop ?? ""];
    const result = settle(
      this.settleWorld(),
      !!def?.breakable && !object.broken,
      cell,
      space,
      energy,
    );
    if (result.kind === "sink") object.submerged = true;
    if (result.kind === "shatter" && def?.breakable) {
      this.propOwnership(object, "break");
      object.broken = true;
      object.open = true;
      object.depleted = false;
      object.sprite = brokenSprite(object.id, def.breakable);
    }
    if (result.kind === "crush" && result.victim) {
      const victim = this.state.actors.find((a) => a.id === result.victim);
      if (victim) {
        victim.health = Math.max(
          0,
          (victim.health ?? 100) - (result.damage ?? 1) * 6,
        );
        victim.memories.push(`Struck by ${object.name.toLowerCase()}`);
        this.regard(victim, -4);
        this.event(`${victim.name} is caught by ${object.name.toLowerCase()}.`);
      }
    }
    // A flattened crop is spent, not harvested: it stands there depleted.
    const crop = result.kind === "flatten" && this.cropAt(cell.x, cell.y);
    if (crop) crop.depleted = true;
    return result;
  }
  /** A stone let go on a slope runs to the foot of it and settles there. */
  private rollOn(object: WorldObject, dx: number, dy: number) {
    const space = object.pos.space;
    const run = rollPath(
      this.rollWorld(space),
      { x: object.pos.x, y: object.pos.y },
      { dx, dy },
      TERRAIN_STEP,
    );
    const end = run.path[run.path.length - 1];
    if (end) object.pos = { ...object.pos, x: end.x, y: end.y };
    const mass = propDefs[object.prop ?? ""]?.shove?.mass ?? 1;
    // What it ran into takes the blow; otherwise the ground it stopped on does.
    const target = run.against ?? end;
    const landing = target
      ? this.land(object, target, energyOf(mass, run.fell))
      : undefined;
    return { run, landing };
  }
  /** The thing a step in this direction would lean on. */
  shoveTargetId(dx: number, dy: number) {
    const p = this.state.player.pos;
    return this.solidPropAt(p.x + dx, p.y + dy, p.space)?.id;
  }
  /** Moves the pile and reports what the step should cost on top of a walk. */
  private applyShove(plan: ShovePlan, dx: number, dy: number) {
    const p = this.state.player.pos;
    const first = this.object(plan.moves[plan.moves.length - 1].id)!;
    const from = { x: first.pos.x, y: first.pos.y };
    const rolls = !!propDefs[first.prop ?? ""]?.shove?.rolls;
    for (const move of plan.moves) {
      // A roller finds its own cell: the plan only proves the first one is free.
      if (rolls && move.id === first.id) continue;
      const o = this.object(move.id);
      if (!o) continue;
      o.pos = { ...o.pos, x: move.to.x, y: move.to.y };
    }
    const rolled = rolls ? this.rollOn(first, dx, dy) : undefined;
    this.lastShove = {
      from,
      to: { x: first.pos.x, y: first.pos.y },
      ids: plan.moves.map((m) => m.id),
      ground: this.groundClass(from.x, from.y, p.space),
      ...(rolled?.run.path.length ? { path: rolled.run.path } : {}),
      ...(rolled?.landing ? { landing: rolled.landing } : {}),
    };
    const ran = rolled?.run.path.length ?? 0;
    this.event(
      rolled?.landing?.kind === "sink"
        ? `${first.name} rolls ${ran} pace${ran === 1 ? "" : "s"} and goes under the water.`
        : rolled?.landing?.kind === "crush"
          ? `${first.name} rolls away and catches someone.`
          : ran > 1
            ? `You set ${first.name.toLowerCase()} rolling. It runs ${ran} paces before it stops.`
            : plan.moves.length > 1
              ? `You shove ${first.name.toLowerCase()} along, and what is behind it with it.`
              : `You shove ${first.name.toLowerCase()} one pace.`,
    );
    return plan.seconds;
  }
  /** Aim assist: if the cone is empty but something solid stands to either
   * side, turn to it. Forgiving aim is most of what makes a swing feel good. */
  private aimAt(direction: number, reach = 0) {
    const space = this.state.player.pos.space;
    const solid = (dir: number) =>
      this.swingCone(dir, 0, reach).some(
        (c) =>
          !!this.barrierAt(c, space) || !["air", "grass", "soil", "sand", "snow"].includes(
            this.hitClass(c.x, c.y, space).hit,
          ),
      );
    if (solid(direction)) return direction;
    for (const turn of [1, 3]) {
      const dir = (direction + turn) % 4;
      if (solid(dir)) return dir;
    }
    return direction;
  }
  /** `tile:x,y`. Tool work has no object to address, only ground. */
  /** A dead log lying on the woodland floor: firewood for the taking. */
  gatherable(x: number, y: number) {
    return this.state.player.pos.space === "outside" && this.world.decoration(x, y)?.sprite === "log";
  }
  static tileTarget(x: number, y: number) {
    return `tile:${x},${y}`;
  }
  tileAt(target: string): Point | undefined {
    const m = /^tile:(-?\d+),(-?\d+)$/.exec(target);
    return m ? { x: Number(m[1]), y: Number(m[2]) } : undefined;
  }
  private editAt(x: number, y: number): TileEdit {
    const tiles = (this.state.tiles ??= {});
    return (tiles[tileKey(x, y)] ??= {});
  }
  private floraCache?: FloraRegion;
  private get flora() {
    const a = this.world.pack.anchor;
    return (this.floraCache ??= a ? floraRegion(a.lon, a.lat) : "europe");
  }
  /** The bloom colony growing on a bare cell, unless it has been cut. */
  bloomSpecies(x: number, y: number): Species | undefined {
    const t = this.world.topography;
    const edit = this.state.tiles?.[tileKey(x, y)];
    if (!t || edit?.cut || edit?.dug || edit?.stage) return undefined;
    const spots = bloomsAt((a, b) => t(a, b), x, y, 0, 0, 0, this.flora);
    return spots.length ? speciesById.get(spots[0].kind) : undefined;
  }
  private undergroundCache?: { key: string; at: Underground | undefined };
  /** The fungi in a tree's roots and the neighbours they join it to. */
  underground(x: number, y: number): Underground | undefined {
    const setting = this.world.pack.setting;
    const season = setting ? seasonAt(setting.season, this.state.clock) : "summer";
    const key = `${x},${y},${season}`;
    if (this.undergroundCache?.key === key) return this.undergroundCache.at;
    const plant = this.world.decoration(x, y);
    const cell = this.world.topography?.(x, y);
    let at: Underground | undefined;
    if (plant?.solid && !isWorkedGround(plant.sprite) && plantClass(plant.sprite) !== "none") {
      const around: UndergroundSite["around"] = [];
      for (let b = y - WEB_REACH; b <= y + WEB_REACH; b++)
        for (let a = x - WEB_REACH; a <= x + WEB_REACH; a++) {
          const d = this.world.decoration(a, b);
          if (!d || isWorkedGround(d.sprite) || plantClass(d.sprite) === "none") continue;
          around.push({ x: a, y: b, sprite: d.sprite, tree: d.solid && plantClass(d.sprite) !== "shrub" });
        }
      const habitat = cell?.habitat;
      at = underground({
        seed: this.state.manifest.seed,
        sprite: plant.sprite,
        x,
        y,
        region: this.flora,
        ecology: habitat?.ecology ?? "temperate-woodland",
        season,
        moisture: cell?.moisture ?? 0.5,
        waterlogged: habitat?.ecology === "wetland" && (habitat.wet ?? 0) > 0.6 || /mangrove|ahuehuete/.test(plant.sprite),
        around,
      });
    }
    this.undergroundCache = { key, at };
    return at;
  }
  /** The named plant a decoration stands for, if it is one we name. */
  plantSpecies(sprite: string | undefined, x: number, y: number) {
    const ecology = this.world.topography?.(x, y).habitat?.ecology;
    return speciesAt(sprite, this.flora, ecology ?? "grassland", x, y);
  }
  /** A swing through low growth: grass and reeds to stubble, brush to
   * stems, blooms away. Returns the plant cut, or false if nothing was. */
  private cutGrowth(x: number, y: number, power = 0): Species | undefined | false {
    const plant = this.world.decoration(x, y);
    const c = plantClass(plant?.sprite);
    if (plant && (c === "grass" || c === "shrub")) {
      const species = isGrassTuft(plant.sprite)
        ? this.bloomSpecies(x, y)
        : this.plantSpecies(plant.sprite, x, y);
      if (c === "grass") this.editAt(x, y).cut = true;
      // A wound-up swing takes brush to the ground, not only to stems.
      else this.editAt(x, y).stage = power ? "clear" : "stems";
      return species;
    }
    if (plant) return false;
    const bloom = this.bloomSpecies(x, y);
    if (!bloom) return false;
    this.editAt(x, y).cut = true;
    return bloom;
  }
  /** Rolls what a cut plant gives up and pockets it. */
  private gather(cut: Species[]) {
    const p = this.state.player;
    const got: Record<string, number> = {};
    for (const s of cut)
      for (const [item, chance, n = 1] of s.yields)
        if (this.rng("gather") < chance + this.skillLevel("foraging") * 0.02)
          got[item] = (got[item] ?? 0) + n;
    for (const [item, n] of Object.entries(got))
      p.inventory[item] = (p.inventory[item] ?? 0) + n;
    if (cut.length) this.grantXp("foraging", Object.keys(got).length * 3 + 1);
    this.gathered = got;
    return Object.entries(got).map(([item, n]) => this.lootName(item, n));
  }
  /** The last `gather`, by item. */
  private gathered: Record<string, number> = {};
  private lootName(item: string, n: number) {
    const name = this.item(item)?.name.toLowerCase() ?? item;
    return n > 1 ? `${n} ${name}` : name;
  }
  /** A foot on a fungus leaves it squashed, and one in a pat leaves it flat. */
  private tread(x: number, y: number) {
    const pat = this.state.objects.find(
      (o) => o.dung === "pat" && !o.carriedBy && o.pos.space === "outside" && o.pos.x === x && o.pos.y === y,
    );
    if (pat && !pat.trodden) {
      pat.trodden = true;
      ageDung(pat, this.state.clock);
    }
    if (this.world.decoration(x, y)?.sprite !== "nature-understory-fungi") return;
    const edit = this.editAt(x, y);
    if (edit.trodden) return;
    edit.trodden = true;
    this.tilesChanged();
  }
  cartClock(id: string, clock: number) {
    const p = this.state.player;
    return (p.drivingCart?.vehicle === id ? p.drivingCart.haltedAt ?? clock : clock) + (p.cartOffsets?.[id] ?? 0);
  }

  private householdStore(h: Household) {
    const s = this.state;
    const econ = s.economy ??= { hour: Math.floor(s.clock / 3600), stock: {}, short: {} };
    return econ.stock[h.id] ?? openStock(econ, h, h.members.filter(id =>
      id === "player" || s.actors.some(a => a.id === id && (a.age ?? 20) >= 14)).length);
  }

  private riceBedFarmer(x: number, y: number) {
    const world = this.world as Partial<import("../world/v3/generate").SettlementWorld>;
    const v = world.planAt?.(x, y)?.vehicles?.find(v => v.seedCrop === "rice" && v.path.some(q => q.x === x && q.y === y));
    return v && this.state.actors.find(a => a.id === v.crew[0] && !a.dead);
  }

  private sowStrip(a: Actor, v: Vehicle, cell?: Point) {
    const work = a.plough, crop = v.seedCrop, setting = this.world.pack.setting;
    if (!work || !crop || work.sown !== undefined || work.step !== v.path.length - 1 || !setting) return false;
    const now = this.state.clock, season = seasonAt(setting.season, now) as Season;
    if (cropStage(crop, season, setting.lat) !== "sown") return false;
    const h = this.household(a.householdId), stock = h && this.householdStore(h);
    const remaining = v.path.filter(q => !this.state.tiles?.[tileKey(q.x, q.y)]?.sowing);
    const batch = cell ? remaining.filter(q => q.x === cell.x && q.y === cell.y) : remaining;
    if (!batch.length || !stock) return false;
    if (remaining.length === v.path.length) {
      if ((stock.grain ?? 0) < 1) return false;
      stock.grain--;
    }
    const planted = seasonIndex(now);
    if (batch.length === remaining.length) work.sown = planted;
    work.at = now;
    for (const q of batch) {
      const edit = this.editAt(q.x, q.y);
      delete edit.dug;
      delete edit.furrow;
      delete edit.puddled;
      delete edit.picked;
      edit.sowing = { crop, owner: a.id, season: planted };
    }
    this.tilesChanged();
    return true;
  }

  private tendStrip(a: Actor, clock: number) {
    const work = a.plough!, v = this.world.vehicle?.(work.vehicle);
    if (!v?.seedCrop) return;
    if (work.step < v.path.length - 1) {
      const setting = this.world.pack.setting;
      if (v.seedCrop === "rice" && work.step === 0 && setting &&
          cropStage("rice", seasonAt(setting.season, clock) as Season, setting.lat) === "sown") {
        const team = this.state.fauna?.find(g => g.id === v.team);
        if (team?.members.length === 1) {
          a.mount = { vehicle: v.id, place: 0 };
          team.hitch = v.id;
          work.at = clock;
          this.moveActor(a, { ...v.path[0], space: "outside" });
        }
      }
      return;
    }
    if (work.sown === undefined) {
      if (clock - work.at >= (v.seedCrop === "rice" ? 600 : 86400)) this.sowStrip(a, v);
      return;
    }
    const h = this.household(a.householdId), econ = this.state.economy;
    if (!h || !econ) return;
    const season = seasonIndex(clock);
    const crop = this.world.topography?.(v.path[0].x, v.path[0].y)?.field;
    const setting = this.world.pack.setting!;
    if (season > work.sown && season < work.sown + 4 && cropStage(v.seedCrop, seasonAt(setting.season, clock) as Season, setting.lat) === "ripe") {
      for (const q of v.path) {
        const edit = this.editAt(q.x, q.y);
        if (edit.sowing && !this.pickedNow(edit) && addStock(econ, h, "grain", GRAIN_PER_CELL) > 0) {
          edit.picked = clock;
          this.tilesChanged();
        }
      }
    } else if (crop && season >= work.sown + 4 && (v.seedCrop !== "rice" || cropStage("rice", seasonAt(setting.season, clock) as Season, setting.lat) === "sown")) {
      const team = this.state.fauna?.find(g => g.id === v.team);
      if (!team || team.members.length !== (v.seedCrop === "rice" ? 1 : 2)) return;
      for (const q of v.path) delete this.editAt(q.x, q.y).sowing;
      a.plough = { vehicle: v.id, step: 0, at: clock };
      a.mount = { vehicle: v.id, place: 0 };
      team.hitch = v.id;
      this.moveActor(a, { ...v.path[0], space: "outside" });
      this.tilesChanged();
    }
  }

  private cartFreight(a: Actor, v: Vehicle, load: boolean, player: boolean) {
    const s = this.state, econ = s.economy;
    if (!v.farmOwner) return 0;
    if (load) {
      const day = Math.floor(s.clock / 86400);
      if (a.freight?.grain || !player && a.freight?.day === day) return 0;
      const farm = s.households?.find(h => h.members.includes(v.farmOwner!));
      const stock = farm && this.householdStore(farm);
      if (!stock || !farm) return 0;
      const grain = Math.min(12, Math.floor((stock.grain ?? 0) - farm.members.length * 7));
      if (grain <= 0) return 0;
      const market = v.path[0];
      const buyer = s.households?.filter(h => h !== farm && !h.makes?.includes("grain") &&
        Math.hypot(h.home.x - market.x, h.home.y - market.y) <= 64 && (s.economy?.stock[h.id]?.grain ?? 0) < 24)
        .sort((a,b) => Number(!!b.makes?.includes("bread")) - Number(!!a.makes?.includes("bread")) ||
          Math.hypot(a.home.x-market.x,a.home.y-market.y) - Math.hypot(b.home.x-market.x,b.home.y-market.y))[0];
      if (!buyer) return 0;
      stock.grain -= grain;
      a.freight = { grain, day, to: buyer.id };
      return grain;
    }
    const cargo = a.freight, buyer = cargo && this.household(cargo.to);
    if (!buyer || !cargo?.grain || !econ) return 0;
    this.householdStore(buyer);
    const delivered = addStock(econ, buyer, "grain", cargo.grain);
    cargo.grain -= delivered;
    if (!cargo.grain && econ.work?.cart === v.id) econ.work.delivered = true;
    if (player && delivered) {
      this.grantXp("wayfaring", Math.ceil(delivered / 2));
      this.event(`You deliver ${delivered} measures of grain at the market.`);
    }
    return delivered;
  }

  private ploughStock(a: Actor) {
    const id = a.mount && this.world.vehicle?.(a.mount.vehicle)?.team;
    return id ? this.state.fauna?.find(g => g.id === id) : undefined;
  }

  private turnFurrow(a: Actor, v: Vehicle, clock: number) {
    const work = a.plough!, team = this.state.fauna?.find(g => g.hitch === v.id);
    if (!team || team.members.length < (v.seedCrop === "rice" ? 1 : 2) || work.step >= v.path.length - 1) return;
    const old = v.path[work.step], q = v.path[++work.step];
    work.at = clock;
    if (work.step + 1 === v.rowLength && this.state.player.guidingPlough === a.id) {
      const turn = v.path[work.step + 1];
      this.event(`The row ends. Lift the share and turn ${turn.x > q.x ? "east" : turn.x < q.x ? "west" : turn.y < q.y ? "north" : "south"} for the return pass.`);
    }
    if (work.step !== v.rowLength) {
      const axis = old.x === q.x ? "y" : "x";
      for (const cell of [old, q]) Object.assign(this.editAt(cell.x, cell.y), v.seedCrop === "rice" ? { puddled: true, furrow: axis } : { dug: true, furrow: axis });
      this.tilesChanged();
    }
    if (this.state.player.guidingPlough === a.id) {
      const p = this.state.player;
      p.pos = { ...q, space: "outside" };
      p.direction = q.y < old.y ? 0 : q.x > old.x ? 1 : q.y > old.y ? 2 : 3;
      p.facing = facingFromStep(q.x - old.x, q.y - old.y, p.direction);
      this.grantXp("farming", 1);
    }
    if (work.step === v.path.length - 1) {
      if (this.state.player.guidingPlough === a.id) this.event(v.seedCrop === "rice" ? "At the bund you lift the share and unyoke the buffalo. The bed is ready for seedlings." : "At the headland you lift the share. The oxen are unyoked.");
      if (this.state.player.guidingPlough === a.id) delete this.state.player.guidingPlough;
      delete team.hitch;
      team.home = { ...q, space: "outside" };
      delete a.mount;
      this.moveActor(a, { ...q, space: "outside" });
    }
  }

  /** Scenery is cached until something tells the renderer the ground changed. */
  private tilesChanged() {
    this.state.tilesRevision = (this.state.tilesRevision ?? 0) + 1;
  }
  cropAt(x: number, y: number) {
    return this.state.objects.find(
      (o) =>
        o.kind === "crop" &&
        !o.depleted &&
        o.pos.space === "outside" &&
        o.pos.x === x &&
        o.pos.y === y,
    );
  }
  /** Why this tool cannot be used on this cell, or undefined if it can. */
  toolProblem(action: ToolAction, target: string): string | undefined {
    const tool = this.heldTool();
    const needed = {
      chop: "axe",
      dig: "spade",
      reap: "scythe",
      mine: "pick",
    }[action];
    if (tool !== needed)
      return `You need ${needed === "axe" ? "an axe" : `a ${needed}`} in hand.`;
    const at = this.tileAt(target);
    const p = this.state.player;
    if (!at) return "Aim at a patch of ground.";
    if (p.pos.space !== "outside") return "There is no ground to work indoors.";
    if (p.perch) return `Climb down from ${p.perch.label} first.`;
    const reach = Math.max(Math.abs(at.x - p.pos.x), Math.abs(at.y - p.pos.y));
    if (reach > 1) return "Stand next to it.";
    const plant = this.world.decoration(at.x, at.y);
    if (action === "chop")
      return reach === 0
        ? "Face what you mean to fell."
        : axeWork(plant?.sprite)
          ? undefined
          : "There is nothing here to fell.";
    if (action === "mine")
      return reach === 0
        ? "Face what you mean to break."
        : pickWork(plant?.sprite)
          ? undefined
          : "There is no rock here to break.";
    const edit = this.state.tiles?.[tileKey(at.x, at.y)];
    if (action === "dig") {
      if (edit?.dug && edit.scraped === undefined) return "This ground is already turned.";
      // A spade turns grass under; anything woodier has to come out first.
      if (plant && plantClass(plant.sprite) !== "grass")
        return plant.sprite === STUMP_SPRITE
          ? "A stump is rooted here."
          : `${this.plantName(plant.sprite, true)} is in the way.`;
      const surface = this.world.terrain(at.x, at.y, "outside");
      return ["grass", "dry", "dirt", "sand", "field"].includes(surface)
        ? undefined
        : `You cannot dig ${surface}.`;
    }
    if (this.reapable(at) || this.cropAt(at.x, at.y)) return undefined;
    return plantClass(plant?.sprite) === "grass"
      ? undefined
      : "Nothing here to cut.";
  }
  /** The cells a tool takes in one stroke. A long shovel opens the cell you
   * face and the one beyond it; a scythe lays a two-by-two swathe. Anything
   * in the swathe that cannot be worked is simply skipped. */
  private swathe(action: ToolAction, at: Point): Point[] {
    const sweep = propDefs[heldObject(this.state)?.prop ?? ""]?.sweep ?? 1;
    if (sweep < 2) return [at];
    const p = this.state.player;
    const d = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ][p.direction];
    const beyond = { x: at.x + d[0], y: at.y + d[1] };
    if (action === "dig") return [at, beyond];
    const side = { x: -d[1], y: d[0] };
    return [
      at,
      { x: at.x + side.x, y: at.y + side.y },
      beyond,
      { x: beyond.x + side.x, y: beyond.y + side.y },
    ];
  }
  lastToolCells?: Point[];
  /** Whether a cell in the swathe beyond the aimed one can take the stroke. */
  private reapable(at: Point) {
    const f = this.world.topography?.(at.x, at.y)?.field;
    return f && crops[f.crop]?.kind === "grain" && f.stage === "ripe" && !this.pickedNow(this.state.tiles?.[tileKey(at.x, at.y)]);
  }
  private workable(action: ToolAction, at: Point) {
    if (this.world.blocked(at.x, at.y, "outside")) return false;
    const plant = this.world.decoration(at.x, at.y);
    if (action === "dig") {
      const edit = this.state.tiles?.[tileKey(at.x, at.y)];
      if (edit?.dug && edit.scraped === undefined) return false;
      if (plant && plantClass(plant.sprite) !== "grass") return false;
      return ["grass", "dry", "dirt", "sand", "field"].includes(
        this.world.terrain(at.x, at.y, "outside"),
      );
    }
    return !!this.reapable(at) || !!this.cropAt(at.x, at.y) || plantClass(plant?.sprite) === "grass";
  }
  /** Axe, spade and scythe. Validation has already run on the aimed cell. */
  private useTool(action: ToolAction, target: string) {
    const at = this.tileAt(target)!;
    this.lastToolCells = [at];
    const p = this.state.player;
    const edit = this.editAt(at.x, at.y);
    if (action === "dig") {
      const cells = this.swathe(action, at).filter(
        (q) => (q.x === at.x && q.y === at.y) || this.workable(action, q),
      );
      this.lastToolCells = cells;
      for (const q of cells) {
        const turned = this.editAt(q.x, q.y);
        turned.dug = true;
        delete turned.scraped;
      }
      this.tilesChanged();
      this.advance(this.fieldPace(cells.length > 1 ? 70 : 45));
      this.grantXp("farming", 5 * cells.length);
      this.event(
        cells.length > 1
          ? "You drive the shovel through two spits of earth."
          : "You turn the earth into a furrow of broken soil.",
      );
      return;
    }
    if (action === "reap") {
      const cells = this.swathe(action, at).filter(
        (q) => (q.x === at.x && q.y === at.y) || this.workable(action, q),
      );
      this.lastToolCells = cells;
      const grain: Hit[] = cells.filter(q => this.reapable(q)).map(at => ({ at, hit: "crop", kind: "swish", solid: false }));
      const reaped = grain.length ? this.cutCrops(grain) : undefined;
      const cut: string[] = [];
      const wild: Species[] = [];
      let stubble = false;
      for (const q of cells) {
        if (grain.some(h => h.at === q)) continue;
        const crop = this.cropAt(q.x, q.y);
        if (crop) {
          harvestResource(p, crop, this.state.clock);
          crop.depleted = true;
          cut.push(crop.name.toLowerCase());
        } else {
          const species = this.cutGrowth(q.x, q.y);
          if (species === false) this.editAt(q.x, q.y).cut = true;
          else if (species) wild.push(species);
          stubble = true;
        }
      }
      if (stubble) this.tilesChanged();
      const got = this.gather(wild);
      this.advance(this.fieldPace(cut.length || reaped ? 30 : 15));
      this.grantXp("farming", cut.length * 6 + (cells.length - cut.length));
      this.event(
        reaped ?? (cut.length > 1
          ? `You lay a swathe of ${cut[0]} and gather it.`
          : cut.length
            ? `You cut the ${cut[0]} and gather it.`
            : got.length
              ? `You cut the ${wild[0].common.toLowerCase()} and gather ${listing(got)}.`
              : "You cut the growth back to stubble."),
      );
      return;
    }
    const plant = this.world.decoration(at.x, at.y);
    if (action === "mine") return this.usePick(plant, edit, at);
    const work = axeWork(plant?.sprite);
    if (work === "buck") {
      const wood = (edit.wood ?? 1) + (this.knows("timber") ? 1 : 0);
      edit.stage = "stump";
      edit.wood = 0;
      p.inventory.wood = (p.inventory.wood ?? 0) + wood;
      this.tilesChanged();
      this.advance(60);
      this.grantXp("woodcraft", 8 + wood * 2);
      this.event(
        `You buck the fallen trunk into ${wood} firewood. A stump is left in the ground.`,
      );
      return;
    }
    if (work === "clear") {
      edit.stage = "clear";
      p.inventory.wood = (p.inventory.wood ?? 0) + 1;
      this.tilesChanged();
      this.advance(20);
      this.grantXp("woodcraft", 3);
      this.event("You clear the cut stems away. The ground is bare.");
      return;
    }
    if (work === "split") return this.splitRock(plant, edit);
    const needed = fellingSwings(plant?.sprite);
    this.shakeTree(at.x, at.y);
    edit.chops = (edit.chops ?? 0) + 1 + this.deft("woodcraft");
    this.advance(30);
    this.grantXp("woodcraft", 4);
    if (edit.chops < needed) {
      const left = needed - edit.chops;
      // Nine blows on an oak should not fill the log with nine lines: the
      // first one and the last one before it goes are the ones worth keeping.
      if (edit.chops === 1 || left === 1)
        this.event(
          `You sink the axe into ${this.plantName(plant?.sprite)}. ${left} more ${left === 1 ? "blow" : "blows"} will bring it down.`,
        );
      return;
    }
    edit.chops = 0;
    if (plantClass(plant?.sprite) === "shrub") {
      edit.stage = "stems";
      this.tilesChanged();
      this.event(`You cut ${this.plantName(plant?.sprite)} off at the root.`);
      return;
    }
    edit.stage = "logs";
    edit.wood = woodYield(plant?.sprite);
    this.grantXp("woodcraft", 6 + needed * 2);
    this.tilesChanged();
    this.event(
      `${this.plantName(plant?.sprite, true)} comes down with a crash and lies where it fell.`,
    );
  }
  /** An axe on stone. It works, in the sense that the rock does open, but it
   * takes half as long again and the edge pays for every blow. */
  private splitRock(plant: Decoration | undefined, edit: TileEdit) {
    const p = this.state.player;
    edit.chops = (edit.chops ?? 0) + 1 + this.deft("stonework");
    this.advance(45);
    this.grantXp("stonework", 5);
    const axe = heldObject(this.state);
    // The haft survives; the edge does not. A blunted axe still fells trees,
    // so this is a cost the player can feel without losing the tool outright.
    const blunted =
      axe && this.rng("blunt") < 0.45
        ? ((axe.damage = Math.min(3, (axe.damage ?? 0) + 1)), true)
        : false;
    const needed = AXE_ROCK_BLOWS;
    if (edit.chops < needed) {
      const left = needed - edit.chops;
      if (edit.chops === 1 || left === 1 || blunted)
        this.event(
          edit.chops === 1
            ? `You swing the axe at ${this.plantName(plant?.sprite)}. It is not the tool for this, and it will take ${left} more ${left === 1 ? "blow" : "blows"}.`
            : blunted
              ? "The axe rings off the stone and turns its edge."
              : `${left} more ${left === 1 ? "blow" : "blows"} will split it.`,
        );
      return;
    }
    edit.chops = 0;
    edit.stage = "rubble";
    this.grantXp("stonework", 15);
    p.inventory.stone = (p.inventory.stone ?? 0) + 2;
    this.tilesChanged();
    this.event(
      "The rock splits open at last. Broken stone lies where it stood, and the axe is the worse for it.",
    );
  }
  /** The pick: boulders open into rubble, rubble clears, stumps come out. */
  private usePick(plant: Decoration | undefined, edit: TileEdit, at: Point) {
    const p = this.state.player;
    const work = pickWork(plant?.sprite);
    const take = (item: ItemId, n: number) =>
      (p.inventory[item] = (p.inventory[item] ?? 0) + n);
    if (work === "clear") {
      edit.stage = "clear";
      edit.chops = 0;
      take("stone", 1);
      if (this.rng("flint") < 0.3) take("flint", 1);
      this.tilesChanged();
      this.advance(40);
      this.grantXp("stonework", 4);
      this.event(
        "You clear the broken stone away and pocket what is worth keeping.",
      );
      return;
    }
    const needed = work === "grub" ? STUMP_BLOWS : ROCK_BLOWS;
    const skill = work === "grub" ? "woodcraft" : "stonework";
    edit.chops = (edit.chops ?? 0) + 1 + this.deft(skill);
    this.advance(40);
    this.grantXp(skill, 5);
    if (edit.chops < needed) {
      const left = needed - edit.chops;
      if (edit.chops === 1 || left === 1)
        this.event(
          work === "grub"
            ? `You lever at the stump. ${left} more ${left === 1 ? "heave" : "heaves"} will have it out.`
            : `The pick rings off the rock. ${left} more ${left === 1 ? "blow" : "blows"} will split it.`,
        );
      return;
    }
    edit.chops = 0;
    if (work === "grub") {
      edit.stage = "clear";
      take("wood", 1);
      this.tilesChanged();
      this.event("You lever the stump out of the ground. The cell is clear.");
      return;
    }
    edit.stage = "rubble";
    take("stone", 2);
    this.grantXp("stonework", 15);
    this.tilesChanged();
    const ore = this.oreAt(at);
    if (ore) {
      take(ore.item, ore.yield + (this.knows("deep-seam") ? 1 : 0));
      this.grantXp("stonework", 10 * ore.yield);
      this.event(
        `The rock splits along the vein. You pick out ${this.lootName(ore.item, ore.yield)}.`,
      );
      return;
    }
    this.event("The rock splits open. Broken stone lies where it stood.");
  }
  /** The worked ore in a boulder, if there is a boulder and a vein in it. */
  oreAt(at: Point) {
    if (!isRock(this.world.decoration(at.x, at.y)?.sprite) && this.state.tiles?.[tileKey(at.x, at.y)]?.stage !== "rubble")
      return undefined;
    return oreAt(this.state.manifest.seed, at.x, at.y, this.world.pack.setting?.year ?? 0);
  }
  private holdingStick() {
    const p = this.state.player;
    const held = heldObject(this.state);
    return p.heldItem === "stick" || p.heldItem === "wood" || p.heldItem === "bark" || (!!held?.prop && /stick|branch/.test(held.prop));
  }
  private holdingBrand() {
    if (this.holdingStick()) return true;
    const held = heldObject(this.state);
    if (!held || held.broken || held.inventory.water || (held.lit !== undefined && held.lit > this.state.clock)) return false;
    const kind = propBurnKind(held.prop);
    return !!kind && !!BURN_PROPS[kind].brand;
  }
  /** True when the player holds a lit torch or burning flammable prop. */
  holdingFlame() {
    const p = this.state.player;
    if (p.heldItem === "torch") return true;
    const held = heldObject(this.state);
    return !!held && held.lit !== undefined && held.lit > this.state.clock;
  }
  private flameTarget(target: string): { kind: "object"; obj: WorldObject } | { kind: "fire"; fire: Fire } | undefined {
    const p = this.state.player;
    const obj = this.state.objects.find((o) => o.id === target);
    if (obj && isFlameSource(obj, this.state.clock)) return { kind: "object", obj };
    const at = this.tileAt(target);
    if (!at) return undefined;
    const fire = this.fireAt(at.x, at.y, p.pos.space);
    return fire ? { kind: "fire", fire } : undefined;
  }
  private lightProblem(target: string) {
    const p = this.state.player;
    const source = this.flameTarget(target);
    if (!source) return "There is no fire there.";
    if (!this.holdingBrand()) return "Hold a stick or something flammable to the fire to light it.";
    if (this.holdingStick() && p.torchOut !== undefined) return "You already have a torch alight.";
    if (source.kind === "object") {
      if (source.obj.pos.space !== p.pos.space || distance(source.obj.pos, p.pos) > 1.5) return "Stand by the fire.";
    } else if (Math.max(Math.abs(source.fire.x - p.pos.x), Math.abs(source.fire.y - p.pos.y)) > 1) {
      return "Stand by the fire.";
    }
  }
  /** A stick or flammable prop held to any flame catches fire. */
  private lightTorch(target: string) {
    const p = this.state.player;
    const source = this.flameTarget(target);
    const sourceName =
      source?.kind === "object"
        ? source.obj.name.toLowerCase()
        : source?.fire.place
          ? (this.world.place(source.fire.place)?.name.toLowerCase() ?? "the flames")
          : "the flames";
    const held = heldObject(this.state);
    if (this.holdingStick()) {
      if (held) {
        this.state.objects = this.state.objects.filter((o) => o.id !== held.id);
        delete p.held;
      } else {
        const fuel = p.heldItem!;
        p.inventory[fuel] = (p.inventory[fuel] ?? 0) - 1;
      }
      p.inventory.torch = (p.inventory.torch ?? 0) + 1;
      p.heldItem = "torch";
      p.torchOut = this.state.clock + TORCH_SECONDS;
      this.advance(15);
      this.event(`You hold the stick in ${sourceName} until it catches. It burns as a torch.`);
      return;
    }
    if (held) {
      const kind = propBurnKind(held.prop) ?? "wood";
      held.lit = this.state.clock + Math.min(TORCH_SECONDS, BURN_PROPS[kind].seconds);
      this.advance(15);
      this.event(`You hold ${held.name.toLowerCase()} to ${sourceName} until it catches fire.`);
    }
  }
  private torchBurnsOut() {
    const p = this.state.player;
    delete p.torchOut;
    p.inventory.torch = Math.max(0, (p.inventory.torch ?? 0) - 1);
    if (!p.inventory.torch) delete p.inventory.torch;
    if (p.heldItem === "torch") delete p.heldItem;
    this.event("Your torch gutters and goes out.");
  }
  private unlitHearthAt(x: number, y: number, space: string) {
    return this.state.objects.find((o) => {
      if (o.pos.space !== space || o.carriedBy || o.broken || o.open || !covers(o, x, y)) return false;
      const room = propDefs[o.prop ?? ""]?.act?.room;
      return (room === "fire" || room === "light") && o.prop !== "room-fan";
    });
  }
  private flammablePropAt(x: number, y: number, space: string) {
    return this.state.objects.find(
      (o) =>
        o.pos.space === space &&
        !o.carriedBy &&
        !o.broken &&
        !o.submerged &&
        !o.depleted &&
        covers(o, x, y) &&
        !!propBurnKind(o.prop),
    );
  }
  private burnProblem(target: string) {
    const p = this.state.player;
    if (!this.holdingFlame()) return "You need a lit torch or flame in hand.";
    const at = this.tileAt(target);
    if (!at) return "Aim at something nearby.";
    if (Math.max(Math.abs(at.x - p.pos.x), Math.abs(at.y - p.pos.y)) > 1) return "Stand next to it.";
    const space = p.pos.space;
    if (this.unlitHearthAt(at.x, at.y, space) || this.flammablePropAt(at.x, at.y, space)) return undefined;
    if (space === "outside" && (this.flammableAt(at.x, at.y) || this.buildingAt(at.x, at.y))) return undefined;
    return "There is nothing here that will burn.";
  }
  private buildingAt(x: number, y: number) {
    return this.world.places?.find(
      (q) => x >= q.x && y >= q.y && x < q.x + q.w && y < q.y + q.h,
    );
  }
  /** Vegetation that would catch, by how big it is, or undefined. */
  private flammableAt(x: number, y: number) {
    const edit = this.state.tiles?.[tileKey(x, y)];
    if (edit?.burnt || edit?.dug || edit?.stage === "clear" || edit?.stage === "rubble") return undefined;
    const sprite = this.world.decoration(x, y)?.sprite;
    if (!sprite || isRock(sprite)) return undefined;
    if (edit?.stage === "logs") return "medium";
    if (edit?.stage === "stump") return "small";
    const size = plantClass(sprite);
    return size === "none" ? undefined : size;
  }
  private burningAt(x: number, y: number, place?: string, object?: string, space = "outside") {
    return (this.state.fires ?? []).some((f) =>
      place
        ? f.place === place
        : object
          ? f.object === object
          : !f.place && !f.object && fireSpace(f) === space && f.x === x && f.y === y,
    );
  }
  /** Set a prop, building, or cell alight (or kindle a cold hearth/lamp). Returns
   * what to tell the player, or undefined if nothing caught. */
  ignite(x: number, y: number, space = "outside", byPlayer = false): string | undefined {
    const cold = this.unlitHearthAt(x, y, space);
    if (cold) {
      cold.open = true;
      if (propDefs[cold.prop ?? ""]?.fire) cold.fired = this.state.clock;
      return `You touch the flame to ${cold.name.toLowerCase()}. It catches.`;
    }
    const fires = (this.state.fires ??= []);
    if (fires.length >= 120) return undefined;
    const prop = this.flammablePropAt(x, y, space);
    if (prop && !this.burningAt(x, y, undefined, prop.id, space)) {
      const kind = propBurnKind(prop.prop)!;
      fires.push({
        x: prop.pos.x,
        y: prop.pos.y,
        ...(space !== "outside" ? { space } : {}),
        object: prop.id,
        until: this.state.clock + BURN_PROPS[kind].seconds,
      });
      this.propOwnership(prop, "burn");
      if (byPlayer && prop.owner !== "player" && prop.owner !== this.state.player.id)
        this.arsonAlarm(prop.pos, prop.name.toLowerCase(), prop.owner, false);
      if (space !== "outside") this.alarmRoom(space, prop.name);
      return kind === "oil"
        ? `${prop.name} flares up in a sheet of flame.`
        : kind === "thatch" || kind === "paper"
          ? `${prop.name} catches with a sudden roar.`
          : `Flames take hold of ${prop.name.toLowerCase()}.`;
    }
    if (space !== "outside") return undefined;
    const building = this.buildingAt(x, y);
    // A building generated before structures were kept starts sound.
    if (building && !building.structure) {
      const year = this.world.pack.setting?.year ?? 0;
      this.setStructure(
        building,
        weatherStructure(this.state.manifest.seed, building.id, fabricOf(building.sprite), year, year, 1),
      );
    }
    if (building?.structure && building.structure.roof > 0.02) {
      if (this.burningAt(x, y, building.id)) return undefined;
      const seconds = BUILDING_BURN[building.structure.fabric];
      fires.push({ x, y, place: building.id, until: this.state.clock + seconds });
      this.evacuate(building);
      if (byPlayer) {
        const owner = this.state.households?.find((h) => h.residence === building.id)?.id;
        this.arsonAlarm({ x, y, space: "outside" }, building.name.toLowerCase(), owner, true);
      }
      return building.structure.fabric === "masonry"
        ? `The roof of ${building.name.toLowerCase()} catches. The stone walls will outlast it.`
        : `Flames take hold of ${building.name.toLowerCase()}.`;
    }
    const size = this.flammableAt(x, y);
    if (!size || this.burningAt(x, y)) return undefined;
    fires.push({ x, y, until: this.state.clock + BURN_SECONDS[size] });
    this.tilesChanged();
    return `The ${plantName(this.world.decoration(x, y)?.sprite)} catches.`;
  }
  /** Active town bucket-brigade responders: fetches water from the nearest well
   * or shore and throws it on nearby outdoor fires. */
  private brigade = new Map<string, { role: "fetch" | "fill" | "douse"; water: Point; prevItem?: string; shouted?: number }>();
  private fireAlarmedAt = -Infinity;
  /** Witnesses and nearby watchmen react to deliberate arson and summon the regional keeper of order. */
  private arsonAlarm(at: Position, what: string, owner: string | undefined, severe: boolean) {
    const p = this.state.player, clock = this.state.clock;
    const seen = this.witnesses(severe ? 20 : 15, at);
    let reported = false;
    for (const [i, w] of seen.entries()) {
      const theirs = this.minds(w, owner);
      const cost = theirs ? (severe ? 12 : 8) : severe ? 6 : 3;
      this.regard(w, -cost, "anger", !theirs);
      w.direction = this.directionTo(w.pos, p.pos);
      w.memories.push(`Saw player set fire to ${what}`);
      const story: Word = { act: "set fire to", object: what, victim: owner, tone: severe ? -12 : -7, at: clock, hops: 0 };
      hear(w, story);
      if (i === 0) {
        this.shout(w, severe ? "Arson! They set the building on fire!" : "Hey! They just set that alight!");
        this.event(`${w.name} saw you set fire to ${what} and raises the alarm!`, "social");
      }
      if (!reported && (severe || theirs)) {
        this.complain(w, story, true);
        reported = true;
      }
    }
    // Nearby watchmen or guards on duty also hear the hue and cry.
    for (const a of this.state.actors) {
      if (a.kind !== "human" || a.dead || a.pos.space !== at.space || (!a.post && !a.guard && !a.watch)) continue;
      if (distance(a.pos, at) > 24 || (!seen.length && !this.visibleFrom(a.pos, at))) continue;
      a.direction = this.directionTo(a.pos, p.pos);
      this.cue(a.id, "anger", p.pos);
      this.shout(a, "Halt! Arson!");
      const story: Word = { act: "set fire to", object: what, victim: owner, tone: severe ? -12 : -8, at: clock, hops: 0 };
      hear(a, story);
      if (!reported) {
        this.complain(a, story, true);
        reported = true;
      }
      break;
    }
  }
  /** Helping douse a neighbour's fire earns regard from witnesses who didn't see you start it. */
  private praiseFirefighter(at: Position) {
    let thanked = false;
    for (const w of this.witnesses(14, at)) {
      if (w.memories.some((m) => m.startsWith("Saw player set fire"))) continue;
      this.regard(w, 2, "fond");
      if (!thanked) {
        thanked = true;
        this.shout(w, "Good work with that pail!");
      }
    }
  }
  private nearestWater(at: Point): Point | undefined {
    let best: { pt: Point; d: number } | undefined;
    for (const o of this.state.objects) {
      if (o.pos.space !== "outside" || o.broken || o.carriedBy) continue;
      if (o.kind !== "well" && !propDefs[o.prop ?? ""]?.drink) continue;
      const d = Math.hypot(o.pos.x - at.x, o.pos.y - at.y);
      if (d <= 48 && (!best || d < best.d)) best = { pt: { x: o.pos.x, y: o.pos.y }, d };
    }
    if (best) return best.pt;
    for (let r = 2; r <= 20; r += 2) {
      for (let dx = -r; dx <= r; dx += 2) {
        for (const [x, y] of [[at.x + dx, at.y - r], [at.x + dx, at.y + r], [at.x - r, at.y + dx], [at.x + r, at.y + dx]]) {
          const surface = this.world.topography?.(x, y)?.surface ?? this.world.terrain(x, y);
          if (surface === "water") return { x, y };
        }
      }
    }
    return undefined;
  }
  private fireGoal(f: Fire): Point {
    if (f.place) {
      const place = this.world.place(f.place);
      if (place) return doorApproach(place);
    }
    return { x: f.x, y: f.y };
  }
  private nearFire(pos: Point, f: Fire): boolean {
    if (f.place) {
      const place = this.world.place(f.place);
      if (place) {
        const cx = Math.max(place.x, Math.min(place.x + place.w - 1, pos.x));
        const cy = Math.max(place.y, Math.min(place.y + place.h - 1, pos.y));
        return Math.hypot(pos.x - cx, pos.y - cy) <= 2.2;
      }
    }
    return Math.hypot(pos.x - f.x, pos.y - f.y) <= 2.2;
  }
  private stepBrigadeActor(a: Actor, target: Point, steps = 2) {
    const path = findPath(
      a.pos,
      target,
      (x, y) =>
        !(x === target.x && y === target.y) &&
        (this.blocked(x, y, "outside") || !!this.actorAt({ x, y, space: "outside" }, a.id) || !!this.fireAt(x, y, "outside")),
      400,
    );
    for (const step of path.slice(0, steps)) {
      if (step.x === target.x && step.y === target.y) break;
      a.direction = this.directionTo(a.pos, step);
      this.moveActor(a, { x: step.x, y: step.y, space: "outside" });
    }
  }
  private releaseBrigade() {
    for (const [id, b] of this.brigade) {
      const a = this.state.actors.find((x) => x.id === id);
      if (a && !a.dead) {
        a.heldItem = b.prevItem;
        a.offRoutine = false;
        if (/water|fire/i.test(a.activity)) a.activity = "";
      }
    }
    this.brigade.clear();
  }
  /** Townspeople respond to outdoor fires by grabbing regional water vessels,
   * running to the nearest well or shore, and throwing water on the flames. */
  private brigadeStep() {
    const now = this.state.clock;
    const outdoor = (this.state.fires ?? []).filter((f) => fireSpace(f) === "outside");
    if (!outdoor.length) {
      if (this.brigade.size) this.releaseBrigade();
      return;
    }
    const primary = outdoor.find((f) => f.place) ?? outdoor.find((f) => f.object) ?? outdoor[0];
    const primaryGoal = this.fireGoal(primary);
    const water = this.nearestWater(primaryGoal);
    const cap = Math.min(4, outdoor.some((f) => f.place) ? 4 : Math.max(2, outdoor.length * 2));
    if (water && this.brigade.size < cap) {
      const candidates = this.state.actors
        .filter(
          (a) =>
            a.kind === "human" &&
            !a.dead &&
            !a.terror &&
            !a.post &&
            !a.watch &&
            !a.guard &&
            !a.underground &&
            !a.staff &&
            (a.age ?? 20) >= 13 &&
            a.id !== this.conversing &&
            !this.brigade.has(a.id) &&
            !this.crowd.has(a.id) &&
            a.pos.space === "outside" &&
            !this.world.dormant?.(a.id) &&
            Math.hypot(a.pos.x - primaryGoal.x, a.pos.y - primaryGoal.y) <= 32,
        )
        .sort((a, b) => Math.hypot(a.pos.x - primaryGoal.x, a.pos.y - primaryGoal.y) - Math.hypot(b.pos.x - primaryGoal.x, b.pos.y - primaryGoal.y));
      const vessel = (this.loads ??= carryKit(this.world.pack)).vessel;
      for (const a of candidates.slice(0, cap - this.brigade.size)) {
        this.brigade.set(a.id, { role: "fetch", water, prevItem: a.heldItem });
        a.heldItem = vessel;
        a.offRoutine = true;
        a.activity = "Running for water";
        if (now - this.fireAlarmedAt > 120) {
          this.fireAlarmedAt = now;
          this.cue(a.id, "alarm", primaryGoal);
          this.shout(a, "Fire! Bring water!");
          this.event("Fire! Neighbours grab vessels and form a bucket brigade.", "social");
        }
      }
    }
    for (const [id, b] of [...this.brigade]) {
      const a = this.state.actors.find((x) => x.id === id);
      if (!a || a.dead || a.terror || a.pos.space !== "outside") {
        this.brigade.delete(id);
        continue;
      }
      const fires = (this.state.fires ?? []).filter((f) => fireSpace(f) === "outside");
      if (!fires.length) break;
      const fire = [...fires].sort(
        (f1, f2) =>
          (f1.place ? 0 : f1.object ? 1 : 2) - (f2.place ? 0 : f2.object ? 1 : 2) ||
          Math.hypot(a.pos.x - f1.x, a.pos.y - f1.y) - Math.hypot(a.pos.x - f2.x, a.pos.y - f2.y),
      )[0];
      const goal = this.fireGoal(fire);
      if (b.role === "fetch") {
        a.activity = "Running for water";
        if (Math.hypot(a.pos.x - b.water.x, a.pos.y - b.water.y) <= 2) {
          b.role = "fill";
          a.activity = "Drawing water";
          a.direction = this.directionTo(a.pos, b.water);
        } else {
          this.stepBrigadeActor(a, b.water, 2);
        }
      } else if (b.role === "fill") {
        b.role = "douse";
        a.activity = "Carrying water to the fire";
        a.direction = this.directionTo(a.pos, goal);
        if (now - (b.shouted ?? -Infinity) > 45 && this.rng("brigade-cry") < 0.35) {
          b.shouted = now;
          this.shout(a, this.rng("brigade-line") < 0.5 ? "Water coming!" : "Make way!");
        }
      } else {
        a.activity = "Carrying water to the fire";
        if (this.nearFire(a.pos, fire)) {
          a.direction = this.directionTo(a.pos, { x: fire.x, y: fire.y });
          this.signal({ kind: "splash", at: { x: fire.x, y: fire.y }, from: copy(a.pos), steam: true });
          if (fire.place) {
            fire.until -= 140;
            if (fire.until <= now + 60) {
              const place = this.world.place(fire.place);
              this.state.fires = this.state.fires!.filter((f) => f !== fire);
              this.tilesChanged();
              this.shout(a, "We've got it out!");
              this.event(`The bucket brigade puts out the fire in ${place?.name.toLowerCase() ?? "the building"}.`, "social");
            }
          } else if (fire.object) {
            fire.until -= 450;
            if (fire.until <= now + 60) {
              this.state.fires = this.state.fires!.filter((f) => f !== fire);
              const obj = this.state.objects.find((o) => o.id === fire.object);
              if (obj) obj.charred = true;
              if (!(this.state.fires ?? []).some((f) => fireSpace(f) === "outside")) {
                this.shout(a, "That's out!");
                this.event("The bucket brigade puts out the fire.", "social");
              }
            }
          } else {
            this.state.fires = this.state.fires!.filter((f) => f !== fire);
            this.editAt(fire.x, fire.y).burnt = true;
            this.tilesChanged();
          }
          b.role = "fetch";
          a.activity = "Running for water";
        } else {
          // A full vessel is heavier than an empty one.
          this.stepBrigadeActor(a, goal, 1);
        }
      }
    }
    if (!(this.state.fires ?? []).some((f) => fireSpace(f) === "outside") && this.brigade.size)
      this.releaseBrigade();
  }
  /** Residents inside a room where furniture catches fire flee outside. */
  private alarmRoom(space: string, what: string) {
    const place = this.world.place(space);
    if (!place) return;
    const door = { ...doorApproach(place), space: "outside" };
    let fled = 0;
    for (const a of this.state.actors) {
      if (a.pos.space !== space || a.dead) continue;
      this.moveActor(a, { ...door, x: door.x + (fled % 3) - 1, y: door.y + 1 + Math.floor(fled / 3) });
      a.activity = "Fleeing the fire";
      a.offRoutine = true;
      fled++;
    }
    if (fled) this.event(`${fled === 1 ? "Someone bolts" : `${fled} people bolt`} for the door as ${what.toLowerCase()} goes up in flames!`);
  }
  /** Every six seconds: buildings char and lose their roofs, burning props
   * crumble to ash, fires reach downwind neighbours unless wet, rain wears
   * flames down, and spent fires leave ash. */
  private burnStep() {
    const now = this.state.clock;
    const p = this.state.player;
    const setting = this.world.pack.setting;
    const sky = setting ? weatherAt(skySeed(this.state.manifest), setting.climate, setting.season, now) : undefined;
    const rain = sky?.rain ?? 0;
    // Stepping into water puts out a carried flame; heavy rain wears it down outdoors.
    if (p.afloat === "swimming") {
      if (p.torchOut !== undefined) {
        this.torchBurnsOut();
      }
      const held = heldObject(this.state);
      if (held?.lit !== undefined) {
        delete held.lit;
        this.event(`The water puts out ${held.name.toLowerCase()}.`);
      }
    } else if (rain > 0.45 && p.pos.space === "outside") {
      if (p.torchOut !== undefined) p.torchOut -= Math.round(rain * 18);
      const held = heldObject(this.state);
      if (held?.lit !== undefined) held.lit -= Math.round(rain * 18);
    }
    const caught: [number, number, string][] = [];
    // Tick dropped/carried lit torches and burning brands.
    const expiredIds = new Set<string>();
    for (const o of this.state.objects) {
      if (o.lit === undefined) continue;
      if (rain > 0.45 && o.pos.space === "outside") o.lit -= Math.round(rain * 24);
      if (now >= o.lit) {
        delete o.lit;
        if (o.kind === "item" && o.item === "torch") {
          expiredIds.add(o.id);
        } else {
          o.broken = true;
          o.charred = true;
          if (o.carriedBy === "player") {
            delete o.carriedBy;
            delete p.held;
            o.pos = this.dropSpot() ?? copy(p.pos);
            this.event(`The burning ${o.name.toLowerCase()} crumbles to ash in your hand.`);
          }
        }
        continue;
      }
      if (!o.carriedBy) {
        const wet = o.pos.space === "outside" ? Math.max(this.world.topography?.(o.pos.x, o.pos.y)?.habitat?.wet ?? 0.3, rain) : 0;
        if (this.rng("brand-catch") < 0.04 * (1 - wet)) {
          const [dx, dy] = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(this.rng("brand-dir") * 5)];
          caught.push([o.pos.x + dx, o.pos.y + dy, o.pos.space]);
        }
      }
    }
    if (expiredIds.size) this.state.objects = this.state.objects.filter((o) => !expiredIds.has(o.id));
    const fires = this.state.fires;
    if (!fires?.length) {
      for (const [x, y, sp] of caught) this.ignite(x, y, sp);
      return;
    }
    const kept: typeof fires = [];
    const wind = sky?.wind;
    const rainDamp = Math.max(0.1, 1 - rain);
    for (const f of fires) {
      const sp = fireSpace(f);
      if (f.place) {
        const place = this.world.place(f.place);
        if (!place?.structure) continue;
        // Paced so the roof is gone about when the fire burns out; a stone
        // house keeps its walls through it, `damageStructure` sees to that.
        const next = damageStructure(place.structure, {
          kind: "fire",
          section: Math.floor(this.rng("burn") * place.structure.walls.length),
          amount: (6 / BUILDING_BURN[place.structure.fabric]) * 1.1,
        });
        const gone = next.roof <= 0.02;
        if (gone && next.abandoned === undefined) {
          const year = this.world.pack.setting?.year ?? 0;
          next.abandoned = year;
        }
        this.setStructure(place, next);
        if (gone) this.burntOut(place);
        if (now < f.until && !gone) {
          kept.push(f);
          // Sparks off a burning roof drift downwind round it.
          if (this.rng("roof-spread") < 0.02 * rainDamp) {
            const side = Math.floor(this.rng("roof-side") * (place.w + place.h) * 2);
            const driftX = wind ? Math.round(Math.cos(wind.angle) * wind.strength * 2) : 0;
            const driftY = wind ? Math.round(Math.sin(wind.angle) * wind.strength * 2) : 0;
            const x = place.x - 1 + (side % (place.w + 2)) + driftX,
              y = (side < place.w + 2 ? place.y - 1 : place.y + place.h) + driftY;
            caught.push([x, y, "outside"]);
          }
        } else this.tilesChanged();
        continue;
      }
      if (f.object) {
        const obj = this.state.objects.find((o) => o.id === f.object);
        if (!obj || obj.broken || obj.carriedBy) continue;
        if (rain > 0.55 && sp === "outside") f.until -= Math.round(rain * 18);
        const kind = propBurnKind(obj.prop) ?? "wood";
        if (now >= f.until) {
          obj.broken = true;
          obj.charred = true;
          delete obj.lit;
          if (sp !== "outside") {
            const place = this.world.place(sp);
            if (place && (kind === "wood" || kind === "thatch" || kind === "oil") && this.rng("room-catch") < 0.45) {
              caught.push([place.x, place.y, "outside"]);
            }
          }
          continue;
        }
        kept.push(f);
        const wet = sp === "outside" ? Math.max(this.world.topography?.(f.x, f.y)?.habitat?.wet ?? 0.3, rain) : 0;
        const baseSpread = BURN_PROPS[kind].spread;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const x = f.x + dx, y = f.y + dy;
          const bias = sp === "outside" ? windSpreadBias(dx, dy, wind) : 1;
          const chance = baseSpread * bias * (1 - wet);
          if (chance > 0 && this.rng("prop-spread") < chance) caught.push([x, y, sp]);
        }
        if (sp !== "outside") {
          const place = this.world.place(sp);
          if (place && this.rng("room-escalate") < (kind === "oil" ? 0.06 : 0.025)) {
            caught.push([place.x, place.y, "outside"]);
          }
        }
        continue;
      }
      if (rain > 0.55 && sp === "outside") f.until -= Math.round(rain * 18);
      if (now >= f.until) {
        this.burnOut(f.x, f.y);
        continue;
      }
      kept.push(f);
      const wet = Math.max(this.world.topography?.(f.x, f.y)?.habitat?.wet ?? 0.5, rain);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const x = f.x + dx,
          y = f.y + dy;
        const size = this.flammableAt(x, y);
        const hasProp = !!this.flammablePropAt(x, y, "outside");
        const base = size === "grass" ? 0.025 : size ? 0.012 : hasProp ? 0.02 : this.buildingAt(x, y) ? 0.01 : 0;
        const chance = base * windSpreadBias(dx, dy, wind) * (1 - wet);
        if (chance > 0 && this.rng("spread") < chance) caught.push([x, y, "outside"]);
      }
    }
    this.state.fires = kept;
    for (const [x, y, sp] of caught) this.ignite(x, y, sp);
  }
  private burnOut(x: number, y: number) {
    const edit = this.editAt(x, y);
    const size = plantClass(this.world.decoration(x, y)?.sprite);
    if (edit.stage === "logs" || edit.stage === "stump" || size === "shrub") edit.stage = "clear";
    else if (size === "grass") edit.cut = true;
    else edit.stage = "stump";
    edit.burnt = true;
    this.tilesChanged();
  }
  /** A pail or bucket in hand, full when it holds water. */
  private pail() {
    const held = heldObject(this.state);
    return held && (held.prop === "bucket" || held.prop === "plastic") ? held : undefined;
  }
  private fillProblem(target: string) {
    const pail = this.pail();
    if (!pail) return "You need a pail in hand.";
    if (pail.inventory.water) return "The pail is already full.";
    const p = this.state.player;
    const source = this.state.objects.find((o) => o.id === target);
    if (source)
      return propDefs[source.prop ?? ""]?.drink && source.pos.space === p.pos.space && distance(source.pos, p.pos) <= 1.5
        ? undefined
        : "There is no water there.";
    const at = this.tileAt(target);
    if (!at || p.pos.space !== "outside") return "There is no water there.";
    if (Math.max(Math.abs(at.x - p.pos.x), Math.abs(at.y - p.pos.y)) > 1) return "Stand at the water's edge.";
    return this.world.topography?.(at.x, at.y)?.surface === "water" ? undefined : "There is no water there.";
  }
  private douseProblem(target: string) {
    const pail = this.pail();
    if (!pail) return "You need a pail in hand.";
    if (!pail.inventory.water) return "The pail is empty.";
    const at = this.tileAt(target);
    const p = this.state.player;
    if (!at) return "Aim at the fire.";
    if (Math.max(Math.abs(at.x - p.pos.x), Math.abs(at.y - p.pos.y)) > 1) return "Stand next to it.";
    if (!this.fireAt(at.x, at.y, p.pos.space) && !this.litObjectAt(at.x, at.y, p.pos.space)) return "Nothing is burning there.";
  }
  private litObjectAt(x: number, y: number, space: string) {
    return this.state.objects.find(
      (o) => o.pos.space === space && !o.carriedBy && o.lit !== undefined && o.lit > this.state.clock && o.pos.x === x && o.pos.y === y,
    );
  }
  /** The fire on a cell: a burning prop, the cell's own, or the building standing on it. */
  private fireAt(x: number, y: number, space = "outside") {
    const propFire = this.state.fires?.find((f) => f.object && fireSpace(f) === space && f.x === x && f.y === y);
    if (propFire) return propFire;
    if (space !== "outside") return undefined;
    const place = this.buildingAt(x, y)?.id;
    return this.state.fires?.find((f) => (place ? f.place === place : !f.place && !f.object && fireSpace(f) === "outside" && f.x === x && f.y === y));
  }
  /** Splash water across a tile and its neighbours (e.g. a thrown full pail). */
  private douseArea(at: Point, space: string): number {
    let putOut = 0;
    const now = this.state.clock;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = at.x + dx, y = at.y + dy;
      const lit = this.litObjectAt(x, y, space);
      if (lit) {
        delete lit.lit;
        if (lit.kind === "item" && lit.item === "torch") this.state.objects = this.state.objects.filter((o) => o !== lit);
        putOut++;
      }
      const fire = this.fireAt(x, y, space);
      if (!fire) continue;
      if (fire.place) {
        fire.until -= 600;
        if (fire.until <= now + 60) {
          this.state.fires = this.state.fires!.filter((f) => f !== fire);
          this.tilesChanged();
        }
        putOut++;
      } else {
        this.state.fires = this.state.fires!.filter((f) => f !== fire);
        if (fire.object) {
          const obj = this.state.objects.find((o) => o.id === fire.object);
          if (obj) obj.charred = true;
        } else {
          this.editAt(x, y).burnt = true;
          this.tilesChanged();
        }
        putOut++;
      }
    }
    if (putOut) {
      this.signal({ kind: "splash", at: copy(at), from: copy(this.state.player.pos), steam: true });
      this.praiseFirefighter(this.state.player.pos);
    }
    return putOut;
  }
  /** One pailful. It puts out a burning plant or prop, scorched but standing; a
   * house takes several, each one holding the fire back. */
  private douse(at: Point) {
    const pail = this.pail()!;
    delete pail.inventory.water;
    const space = this.state.player.pos.space;
    const lit = this.litObjectAt(at.x, at.y, space);
    const fire = this.fireAt(at.x, at.y, space);
    this.advance(10);
    this.grantXp("wayfaring", 3);
    this.signal({ kind: "splash", at: copy(at), from: copy(this.state.player.pos), steam: true });
    if (fire?.place || fire?.object) this.praiseFirefighter(this.state.player.pos);
    if (!fire && lit) {
      delete lit.lit;
      if (lit.kind === "item" && lit.item === "torch") this.state.objects = this.state.objects.filter((o) => o !== lit);
      this.event(`Water hisses over ${lit.name.toLowerCase()} and puts it out.`);
      return;
    }
    if (!fire) return;
    const now = this.state.clock;
    if (fire.place) {
      const place = this.world.place(fire.place)!;
      fire.until -= 600;
      if (fire.until > now + 60) {
        this.event(`The water hisses on ${place.name.toLowerCase()}. The fire falls back, but it still burns.`);
        return;
      }
      this.state.fires = this.state.fires!.filter((f) => f !== fire);
      this.tilesChanged();
      this.event(`You put out the fire in ${place.name.toLowerCase()}. Smoke rises from the wet thatch and timbers.`);
      return;
    }
    if (fire.object) {
      this.state.fires = this.state.fires!.filter((f) => f !== fire);
      const obj = this.state.objects.find((o) => o.id === fire.object);
      if (obj) obj.charred = true;
      this.event(`You put out the flames on ${obj?.name.toLowerCase() ?? "it"}. Smoke curls off the charred surface.`);
      return;
    }
    this.state.fires = this.state.fires!.filter((f) => f !== fire);
    this.editAt(at.x, at.y).burnt = true;
    this.tilesChanged();
    this.event(`You put out the ${plantName(this.world.decoration(at.x, at.y)?.sprite)}. It stands scorched.`);
  }
  private burningPlace(id: string | undefined) {
    return !!id && !!this.state.fires?.some((f) => f.place === id);
  }
  /** Everyone inside a burning house comes out of the door and away. */
  private evacuate(place: Place) {
    const door = { ...doorApproach(place), space: "outside" };
    let fled = 0;
    for (const a of this.state.actors) {
      if (a.pos.space !== place.id) continue;
      this.moveActor(a, { ...door, x: door.x + (fled % 3) - 1, y: door.y + 1 + Math.floor(fled / 3) });
      a.activity = "Fleeing the fire";
      a.offRoutine = true;
      fled++;
    }
    const p = this.state.player;
    if (p.pos.space === place.id) {
      p.pos = copy(door);
      this.event("Smoke fills the room. You get out through the door.");
    }
    if (fled)
      this.event(
        `${fled === 1 ? "Someone runs" : `${fled} people run`} out of ${place.name.toLowerCase()} as the fire takes hold.`,
      );
  }
  /** The roof is gone: nobody lives there now. The household keeps its
   * members and its story, and sleeps out until it finds somewhere. */
  private burntOut(place: Place) {
    for (const h of this.state.households ?? []) {
      if (h.residence !== place.id) continue;
      delete h.residence;
      h.home = { ...doorApproach(place), space: "outside" };
      (h.history ??= []).push({ year: this.world.pack.setting?.year ?? 0, kind: "fire" });
    }
  }
  /** A building the player has changed: it keeps the change across a save. */
  private setStructure(place: Place, structure: Structure) {
    place.structure = structure;
    place.condition = conditionOf(structure);
    if (structure.abandoned !== undefined && place.abandonedAt === undefined) {
      place.abandonedAt = structure.abandoned;
      place.name = `Remains of ${place.name.toLowerCase()}`;
    }
    (this.state.places ??= {})[place.id] = structure;
  }
  /** Seconds of field work, less for someone who has done a lot of it. */
  private fieldPace(seconds: number) {
    return Math.round(
      seconds *
        (1 - this.skillLevel("farming") * PER_LEVEL.farmingPace) *
        (this.knows("green-thumb") ? 0.67 : 1),
    );
  }
  private plantName(sprite: string | undefined, capital = false) {
    const name = plantName(sprite);
    return capital ? `The ${name}` : `the ${name}`;
  }
  private worshipRoom() {
    const pos = this.state.player.pos;
    const layout = pos.space !== "outside" && this.interiorOf(pos.space);
    if (!layout || !layout.observance) return;
    const wing = roomAt(layout,pos.x,pos.y);
    if (!wing) return;
    const present = this.state.actors.filter(a => a.kind === "human" && !a.dead && !a.terror && a.pos.space === pos.space && roomAt(layout,a.pos.x,a.pos.y) === wing);
    return {layout, rite:layout.observance, wing, present};
  }
  overheardReading() {
    const room = this.worshipRoom();
    if (!room) return;
    const {rite, wing, present} = room;
    for (const part of [rite.service, rite.gathering, rite.visit]) {
      if (!part?.passage || part.room !== wing.role) continue;
      const passage = worshipAct(rite, part.label, this.state.clock)?.passage;
      if (!passage) continue;
      const reader = present.find(a => a.activity === part.label && this.withinEarshot(a,8) &&
        !!rite.tradition && beliefsForActor(this.world.pack.setting,a).worship?.includes(rite.tradition));
      if (reader) {
        const setting = this.world.pack.setting;
        return {reader, passage:setting ? passageOn(passage,calendarOf(setting,this.state.clock)) : passage};
      }
    }
  }
  worshipAction() {
    const p = this.state.player, {space} = p.pos;
    const room = this.worshipRoom();
    if (!room || p.perch || heldObject(this.state)) return;
    const {layout, rite, wing, present} = room;
    const action = (kind: "leave" | "meal" | "row" | "listen", label: string, spot?: Spot, person?: Actor) => ({
      kind, label, spot, person, command:{type:"interact",action:"participate",target:`${space}/${kind}`} as const,
    });
    if (p.activity === "Sitting and listening" || p.activity === "Standing and listening" || p.activity === "Standing in the prayer row")
      return action("leave", p.activity === "Sitting and listening" ? "Stand up" : p.activity === "Standing in the prayer row" ? "Step out of the row" : "Stop listening");
    if (rite.diner?.room === wing.role && !p.heldItem) {
      const diner = present.filter(a => a.activity === rite.diner!.label && a.sharedMealHour !== Math.floor(this.state.clock/3600))
        .sort((a,b) => distance(a.pos,p.pos) - distance(b.pos,p.pos))[0];
      const server = present.find(a => a.activity === rite.visit.label && distance(a.pos,p.pos) <= 2);
      if (diner && (distance(diner.pos,p.pos) <= 2 || server)) return action("meal","Help serve the meal",undefined,diner);
    }
    const praying = rite.gathering.row && present.some(a => a.activity === rite.gathering.label);
    const voice = present.find(a => {
      const sound = worshipAct(rite,a.activity,this.state.clock)?.sound;
      return sound && ["recitation","unison","strings","woodbeat"].includes(sound) && this.withinEarshot(a,8);
    });
    if (!praying && !voice) return;
    const moved = this.movedFurnishings(layout,space);
    const seats = layout.seats.filter(s => s.on && Math.hypot(s.x-p.pos.x,s.y-p.pos.y) <= 1 &&
      roomAt(layout,s.x,s.y) === wing && !this.actorAt({...p.pos,x:s.x,y:s.y},"player") && !moved.has(s.propId))
      .sort((a,b) => Math.hypot(a.x-p.pos.x,a.y-p.pos.y)-Math.hypot(b.x-p.pos.x,b.y-p.pos.y));
    const row = seats.find(s => s.kind === "prayer");
    if (row && praying)
      return action("row","Join the prayer row",row);
    if (voice) {
      let seat = seats.find(s => s.kind !== "prayer");
      if (!seat && layout.seats.some(s => s.kind === "cushions" && roomAt(layout,s.x,s.y) === wing) && layout.walk.has(`${p.pos.x},${p.pos.y}`))
        seat = {x:p.pos.x,y:p.pos.y,facing:0,kind:"mat",propId:-1,on:"floor"};
      return action("listen",seat ? "Sit and listen" : "Stand and listen",seat,voice);
    }
  }
  private participate(target: string) {
    const a = this.worshipAction();
    if (!a || target !== a.command.target) return;
    const p = this.state.player;
    if (a.kind === "leave") {
      const space = p.pos.space;
      if (this.blocked(p.pos.x,p.pos.y,space)) {
        const clear = [[0,1],[0,-1],[1,0],[-1,0]].map(([dx,dy]) => ({x:p.pos.x+dx,y:p.pos.y+dy,space}))
          .find(q => !this.blocked(q.x,q.y,space) && !this.actorAt(q,"player"));
        if (clear) p.pos = clear;
      }
      p.activity = "Indoors";
      this.indoorUses.delete("player");
      return void this.event("You step away.");
    }
    this.dailyGoals();
    const joined = this.state.goalFlags!.participated ??= [];
    if (!joined.includes(target)) joined.push(target);
    if (a.kind === "meal" && a.person) {
      a.person.sharedMealHour = Math.floor(this.state.clock/3600);
      a.person.hunger = Math.max(0,a.person.hunger - 18);
      this.advance(5 * 60);
      return void this.event(`You spend five minutes passing out bowls. ${a.person.name} takes a helping.`);
    }
    if (a.spot) {
      p.pos = {...p.pos,x:a.spot.x,y:a.spot.y};
      p.direction = a.spot.facing;
      if (a.kind === "listen") this.indoorUses.set("player",{...a.spot,role:"seat",space:p.pos.space});
    } else if (a.person) {
      const dx = a.person.pos.x-p.pos.x, dy = a.person.pos.y-p.pos.y;
      p.direction = Math.abs(dx)>Math.abs(dy) ? dx>0 ? 1 : 3 : dy>0 ? 2 : 0;
    }
    delete p.facing;
    const row = a.kind === "row";
    p.activity = row ? "Standing in the prayer row" : a.spot ? "Sitting and listening" : "Standing and listening";
    this.event(row ? "You take an open place in the row and face the prayer niche." : a.spot ? "You take a seat and listen." : "You stand quietly and listen.");
  }
  /** The nearest prop within reach that can be used, and how. */
  /** The thing beside the player to use, or with `target` that one thing;
   * `anywhere` asks as if the player stood beside it. */
  usable(target?: string, anywhere = false) {
    const p = this.state.player;
    if (p.perch) return undefined;
    const chore = (o: WorldObject) => /^(collect|roost|milk|fodder)$/.test(useOf(propDefs[o.prop ?? ""]?.family)?.use ?? "");
    const object = this.state.objects
      .filter((o) => {
        if ((target && o.id !== target) || o.pos.space !== p.pos.space || o.carriedBy || o.broken || o.depleted) return false;
        const at = nearestCell(o, p.pos);
        return (anywhere || Math.max(Math.abs(at.x - p.pos.x), Math.abs(at.y - p.pos.y)) <= 1) &&
          (!!useOf(propDefs[o.prop ?? ""]?.family) || this.attendable(o)) && !this.workAt(o, true).length;
      })
      // The stall or the nest box before the stool that stands beside it.
      .sort((a, b) => +!chore(a) - +!chore(b) || distance(p.pos, nearestCell(a, p.pos)) - distance(p.pos, nearestCell(b, p.pos)))[0];
    const act = object && propDefs[object.prop!].act;
    const actVerb = object && act ? roomPropVerb(object, propDefs[object.prop!], this.interiorOf(p.pos.space), this.world.pack.year) : undefined;
    // A prop's own interactive station (`computer` modal) takes precedence over generic family uses like warming at a hearth.
    const attend = act && { use: "attend" as const, verb: actVerb!, pose: "work-tend" as const, minutes: act.minutes ?? 1, families: [] };
    const use = object && (act?.room === "computer" ? attend : useOf(propDefs[object.prop!].family) ?? attend);
    const label = use?.use === "attend" ? use.verb : use?.use === "roost"
      ? this.state.fauna?.find((g) => g.house === p.pos.space)?.shut ? "Let the hens out" : "Shut the hens in"
      : use && `${use.verb} the ${object.name.toLowerCase()}`;
    if (object && use && label) return { id: object.id, label, ...use, ...(act?.room === "computer" ? { station: true } : {}) };
    if (p.pos.space !== "outside" && (!target || target.startsWith("room-seat:"))) {
      const room = this.interiorOf(p.pos.space);
      if (room) {
        const moved = this.movedFurnishings(room, p.pos.space);
        const seat = room.seats
          .filter((s) => s.on && Math.max(Math.abs(s.x - p.pos.x), Math.abs(s.y - p.pos.y)) <= 1 && !moved.has(s.propId) && !this.actorAt({ ...p.pos, x: s.x, y: s.y }, "player"))
          .sort((a, b) => Math.hypot(a.x - p.pos.x, a.y - p.pos.y) - Math.hypot(b.x - p.pos.x, b.y - p.pos.y))[0];
        if (seat) {
          const stage = room.props.some((q) => q.kind === "altar");
          return {
            id: `room-seat:${seat.x},${seat.y}`,
            label: stage ? "Take a seat" : "Sit down",
            use: "sit" as const,
            verb: "Sit",
            pose: seat.on === "floor" ? ("sit" as const) : ("sit-seat" as const),
            minutes: 1,
            families: [],
          };
        }
      }
    }
    return undefined;
  }
  private attendable(o: WorldObject) {
    const act = propDefs[o.prop ?? ""]?.act;
    return !!act && !(act.once && o.open) && (this.state.player.inventory.coin ?? 0) >= (act.price ?? 0);
  }
  lastRoomSound?: "switch" | "radio" | "fire" | "shutter" | "drink" | "cat" | "rest" | "bird";
  pendingInstrument?: { objectId: string; instrument: InstrumentId; name: string };
  get pendingComputer() { return this.state.computer; }
  set pendingComputer(site: ComputerSite | undefined) { this.state.computer = site; }
  /** The step of the day a desk worker or a printer can do at their machine now, if any, and which machine. */
  deskJob() {
    const t = this.trade(), year = this.world.pack.setting?.year ?? 0;
    // A printer sets the type at the case; inking and hanging the sheets are done on the floor.
    const site = t && (isDeskJob(t.kit.id) || (FLOOR_JOBS.has(t.kit.id) && t.stage === 0)) ? deskMachine(t.kit.id, year) : undefined;
    if (!t || !site) return undefined;
    const step = t.process.steps[t.stage];
    // On a computer the first hour is the inbox whatever the job; a step spent talking is not done at the machine.
    return step && step.scene !== "talk" && (step.at === "workplace" || site === "loom")
      ? { job: t.kit.id, stage: t.stage, step: ["telegraph", "switchboard", "keypunch"].includes(site) ? DESK_TASK_NAMES[deskTaskFor(t.kit.id, year)].title : step.task, site, task: t.stage === 0 && year >= 1985 && site === "office" ? "triage" as const : deskTaskFor(t.kit.id, year) }
      : undefined;
  }
  /** A desk worker's first day opens at the desk at nine, the machine ready. False where the workplace has no machine for the job. */
  private startAtDesk() {
    // Their employer's, or the shop they keep themselves.
    const at = this.world.activitySites?.("player")?.employment ?? this.world.places.find((p) => p.owner === "player" && p.access === "public");
    const room = at && this.interiorOf(at.id), want = this.deskJob()?.site;
    if (!room || !want) return false;
    const machines = room.furniture.filter((f) => MACHINE_SITES[f.def]?.includes(want));
    const spots = machines.flatMap((f) => {
      const seat = [...room.seats, ...room.work].find((s) => s.propId === f.propId);
      const beside = seat ?? [[0, 1], [1, 1], [-1, 0], [f.size[0], 0]].map(([dx, dy]) => ({ x: f.pos.x + dx, y: f.pos.y + dy })).find((c) => room.floor.has(`${c.x},${c.y}`));
      return beside ? [{ x: beside.x, y: beside.y, site: f.def === "room-mainframe" ? "mainframe" as const : want }] : [];
    });
    if (!spots.length) return false;
    const spot = spots[Math.floor(random(this.state.manifest.seed, "own-desk") * spots.length)];
    this.state.player.pos = { space: at.id, x: spot.x, y: spot.y };
    this.state.computer = spot.site;
    this.state.clock = 9 * 3600;
    for (const e of this.state.events) e.time = this.state.clock;
    return true;
  }
  /** A step of the day done at the screen: the clock moves on by the step's hours and the score moves how the day is going. */
  private deskWork(c: Extract<PlayerCommand, { type: "deskwork" }>) {
    const t = this.trade()!, s = this.state, job = this.deskJob()!;
    const hours = t.process.steps[t.stage].hours ?? t.process.hours / t.process.stages.length;
    this.advance(hours * 3600);
    s.economy ??= { hour: Math.floor(s.clock / 3600), stock: {}, short: {} };
    const was = s.economy.work?.day === t.day ? s.economy.work : undefined;
    const share = c.right / Math.max(1, c.of), delta = share >= 0.8 ? 1 : share < 0.5 ? -1 : 0;
    const line = `${DESK_TASK_NAMES[job.task].title}: ${c.right} of ${c.of} right.`;
    s.economy.work = { ...was, day: t.day, stage: t.stage + 1, quality: Math.max(-2, Math.min(2, (was?.quality ?? 0) + delta)), lines: [...(was?.lines ?? []), line] };
    this.event(`${line} ${delta > 0 ? "A good spell of work." : delta < 0 ? "Someone will have to go over it again." : "It will do."}`);
    this.grantXp(t.process.skill ?? "speech", 4 + c.right);
    const card = this.drawCard(t, t.stage);
    if (t.stage + 1 < t.process.stages.length) return;
    if (!card) this.finishWork({ ...t, stage: t.stage + 1 });
  }
  private lastCraftNote?: { who?: string; text: string; ok: boolean; payoff: string };
  get craftFeedback() { return this.lastCraftNote; }
  /** A batch completed or botched at a workshop/factory station: moves time,
   * grants craft XP, shapes the day's work quality/pay, and draws live remarks & trust from witnesses. */
  private craftWork(c: Extract<PlayerCommand, { type: "craftwork" }>) {
    const s = this.state, p = s.player;
    const witness = s.actors
      .filter((a) => a.kind === "human" && !a.dead && a.id !== p.id && a.pos.space === p.pos.space && !this.asleep(a, p.pos.space, a.activity ?? ""))
      .sort((a, b) => distance(a.pos, p.pos) - distance(b.pos, p.pos))[0];
    this.advance((c.ok ? 15 : 8) * 60);
    p.fatigue = Math.min(100, p.fatigue + (c.ok ? 2 : 3));
    p.hunger = Math.min(100, p.hunger + 1);
    const skill: SkillId = c.site === "joinery" || c.site === "shipyard" ? "woodcraft"
      : c.site === "dairy" ? "animals"
      : ["thresh", "nursery", "sluice"].includes(c.site) ? "farming"
      : ["marketscale", "marketauction"].includes(c.site) ? "trade"
      : c.site === "markettea" ? "speech"
      : ["mason", "minehoist", "potterykiln", "limekiln", "glasskiln", "kiln"].includes(c.site) ? "stonework"
      : "crafting";
    this.grantXp(skill, c.ok ? 6 : 2);

    const bits: string[] = [`+${c.ok ? 6 : 2} ${skill}`];
    // Feed into today's work card quality (and advance the shift if at the player's own workplace).
    const t = this.trade();
    if (t) {
      s.economy ??= { hour: Math.floor(s.clock / 3600), stock: {}, short: {} };
      const was = s.economy.work?.day === t.day ? s.economy.work : undefined;
      if (!was?.done) {
        const atOwnWork = t.household.residence === p.pos.space || this.world.activitySites?.("player")?.employment?.id === p.pos.space || this.world.place(p.pos.space)?.owner === "player";
        const delta = c.ok ? 1 : -1;
        const quality = Math.max(-2, Math.min(2, (was?.quality ?? 0) + delta));
        const nextStage = c.ok && atOwnWork && t.stage < t.process.stages.length ? t.stage + 1 : (was?.stage ?? t.stage);
        s.economy.work = { ...was, day: t.day, stage: nextStage, quality, lines: [...(was?.lines ?? []), c.label] };
        bits.push(c.ok ? "work quality +1" : "work quality −1");
        if (nextStage > t.stage) {
          bits.push("shift advanced");
          if (nextStage >= t.process.stages.length) this.finishWork({ ...t, stage: nextStage });
        }
      }
    }
    if (c.ok) {
      // Piece-rate coin tip when helping at a workshop, plus a fresh loaf from a bakehouse.
      if (c.site === "bake" && this.item("bread")) {
        p.inventory.bread = (p.inventory.bread ?? 0) + 1;
        bits.push("+1 bread");
      } else if (c.site === "dairy" && (this.item("milk") || this.item("cheese"))) {
        const give = this.item("milk") ? "milk" : "cheese";
        p.inventory[give] = (p.inventory[give] ?? 0) + 1;
        bits.push(`+1 ${give}`);
      } else if ((c.site === "thresh" || c.site === "sluice") && this.item("grain")) {
        p.inventory.grain = (p.inventory.grain ?? 0) + 2;
        bits.push("+2 grain");
      } else if (c.site === "nursery" && (this.item("herbs") || this.item("vegetables"))) {
        const give = this.item("herbs") ? "herbs" : "vegetables";
        p.inventory[give] = (p.inventory[give] ?? 0) + 1;
        bits.push(`+1 ${give}`);
      } else if ((c.site === "marketscale" || c.site === "marketauction") && this.item("coin")) {
        const commission = c.site === "marketauction" ? 4 : 3;
        p.inventory.coin = (p.inventory.coin ?? 0) + commission;
        bits.push(`+${commission} coin`);
      } else if (c.site === "markettea" && (this.item("drink") || this.item("coin"))) {
        if (this.item("drink")) {
          p.inventory.drink = (p.inventory.drink ?? 0) + 1;
          bits.push("+1 drink");
        }
        if (this.item("coin")) {
          p.inventory.coin = (p.inventory.coin ?? 0) + 2;
          bits.push("+2 coin");
        }
      } else if (this.item("coin") && this.world.place(p.pos.space)?.owner !== "player") {
        const tip = 2;
        p.inventory.coin = (p.inventory.coin ?? 0) + tip;
        bits.push(`+${tip} coin`);
      }
    }

    const goodLines: Record<string, readonly string[]> = {
      bake: ["That crust has a proper ring to it.", "Clean bake — smells like a good morning."],
      potterykiln: ["Clear glaze, not a hairline crack.", "Sound firing — those pots will ring true."],
      glasskiln: ["Bright clear gather — fine annealing.", "Not a bubble in that glass."],
      limekiln: ["Even calcine through the whole shaft.", "Hard clinker, well fired."],
      foundry: ["Good heat — clean grain on that metal.", "Solid draw off the hearth."],
      mill: ["Fine flour, not a hint of scorch.", "Steady stone work — clean meal."],
      dyevat: ["Deep, even shade — well steeped.", "Clean vat work, not a streak on it."],
      tanpit: ["Supple cure — well turned in the pit.", "Clean hide, evenly tanned."],
      boiler: ["Skimmed clear and drawn right on the strike.", "Not a trace of scorch in the copper."],
      oilpress: ["Clear first-press oil — steady hand on the screw.", "Not a mat split — fine yield."],
      papermill: ["Even sheet, pressed smooth between the felts.", "Clean deckle edge on that ream."],
      sugarpress: ["Steady crush — the trough is brimming.", "Clean run through the rollers."],
      minehoist: ["Clean skip off the shaft — solid ore.", "Good wash on that concentrate."],
      apothecary: ["Measured to the grain — fine compounding.", "Clear distillation, well sealed."],
      clockmaker: ["Dead on the beat — steady hand.", "Not a second off true time."],
      joinery: ["Flush fit, tight as a drum.", "Clean joint — well planed."],
      shipyard: ["Tight seam — she'll keep the sea out.", "Clean adze work on that strake."],
      mason: ["True to the square — clean ashlar.", "Fine chisel draft on that block."],
      turbine: ["Right on phase — clean tie to the grid.", "Steady hand on the governor."],
      refinery: ["Right on spec — clean distillate cut.", "Steady column pressure, good run."],
      lathe: ["Dead on gauge — clean turn.", "Smooth finish right to the mark."],
      dairy: ["Sweet cream and rich yellow butter — calm hand in the stalls.", "Not a drop spilt — fine morning milking."],
      thresh: ["Clean grain, hardly a speck of chaff left.", "Dry, bright kernels ready for the bin."],
      nursery: ["Healthy roots and bright blooms — crisp glasshouse work.", "Lush tray — you kept the beds right in the sweet spot."],
      sluice: ["Every terrace drank its fill without a breach.", "Even water across all three basins — well timed."],
      marketscale: ["Dead level to the grain — fair measure every customer trusts.", "True weights and a steady beam — the market inspector would nod."],
      marketauction: ["Sharp call — you drew every last coin out of the floor!", "Clean strike of the gavel — the whole hall heard that sale."],
      markettea: ["Fragrant to the last drop — best cup in the whole market.", "Perfect steep — brings half the merchants straight to the counter."],
    };
    const badLines: Record<string, readonly string[]> = {
      bake: ["That batch is black as coal — pull it sooner!", "Burnt through — watch the hearth heat!"],
      lathe: ["Too deep on the cut — that blank is scrap.", "Undersize! Ease off the feed next time."],
      oilpress: ["Easy on the screw — you split the frails!", "Too fast on the capstan!"],
      papermill: ["Too hard on the press — you tore the sheet!", "Easy — that pulp needs a lighter hand."],
      sugarpress: ["Jammed the rollers! Feed the cane slower.", "Easy — you'll strip the gears!"],
      minehoist: ["Steady on the windlass — the cable slipped!", "Watch the tension on that hoist!"],
      turbine: ["Out of phase! Watch the synchroscope before closing!", "Wait for twelve o'clock on the dial!"],
      dairy: ["Easy there! You startled the cow and spilt the pail.", "Give her hay next time before you rush the milking!"],
      thresh: ["Too hot in the dryer — you scorched the grain!", "Watch the burner heat before you auger the bin!"],
      sluice: ["Shut the sluice! You washed out the earth bund!", "Too much headwater — close the gate before a basin tops over!"],
      marketscale: ["Watch the pointer! A short weight gets you fined by the market clerk.", "The beam is tipping — check your weights before you tie the parcel."],
      marketauction: ["Pushed them a shilling too far — the buyers walked out!", "Watch the crowd's mood before calling another raise."],
      markettea: ["Boiled right over the lip — bitter as gall!", "Lift the pot off the coals once the foam rises!"],
    };
    let remark: string | undefined;
    if (witness && !witness.dead) {
      const pool = c.ok
        ? (goodLines[c.site] ?? ["Solid work at the station.", "Clean run — well handled."])
        : (badLines[c.site] ?? ["Careful! That lot is ruined.", "Easy there — watch your gauge!"]);
      remark = pool[Math.floor(random(s.manifest.seed, "craft-remark", s.clock, witness.id) * pool.length)];
      this.regard(witness, c.ok ? 1 : -1);
      witness.memories = [...witness.memories.slice(-14), c.ok ? `saw clean craft: ${c.label}` : `saw mishap: ${c.label}`];
      this.signal({ kind: "say", who: witness.id, text: remark });
    }
    const payoff = bits.join(" · ");
    this.lastCraftNote = { who: witness?.name, text: remark ?? c.label, ok: c.ok, payoff };
    this.event(`${c.label} (${payoff})${witness && remark ? ` ${witness.name}: "${remark}"` : ""}`, "action");
  }
  private roomPropSlots = new Map<string, number>();
  private lieDown(o: WorldObject) {
    const p = this.state.player, space = o.pos.space, room = this.interiorOf(space);
    const idMatch = /-room-(\d+)$/.exec(o.id);
    const propId = idMatch ? Number(idMatch[1]) : undefined;
    const spots = room
      ? (propId !== undefined ? room.beds.filter((b) => b.propId === propId) : room.beds)
      : [];
    const open = spots.find((b) => !this.actorAt({ x: b.x, y: b.y, space }, "player"));
    const target = open ?? (!spots.length && !this.actorAt(o.pos, "player")
      ? { x: o.pos.x, y: o.pos.y, facing: 2 as const, kind: "bed" as const, propId: propId ?? -1, on: "bed" as const }
      : undefined);
    if (!target) return "There is no room on the bed right now.";
    const from = p.seated?.from ?? { x: p.pos.x, y: p.pos.y };
    p.pos = { x: target.x, y: target.y, space };
    p.direction = target.facing;
    delete p.facing;
    p.seated = { on: o.id, pose: "sit", from };
    this.indoorUses.set("player", { ...target, role: "bed", space });
    return o.prop === "room-mat"
      ? "You stretch out on the sleeping mat to rest."
      : `You lie down on the ${o.name.toLowerCase()} and pull up the covers.`;
  }
  private roomPropHost(): RoomPropHost {
    return {
      seed: this.state.manifest.seed,
      clock: this.state.clock,
      setting: this.world.pack.setting,
      year: this.world.pack.year,
      places: this.world.places,
      objects: this.state.objects,
      actors: this.state.actors,
      playerPos: this.state.player.pos,
      playerHouseholdId: this.state.player.householdId,
      hasItem: (id) => !!this.item(id),
      interiorOf: (space) => this.interiorOf(space),
      blocked: (x, y, space) => this.blocked(x, y, space),
      actorAt: (pos, ignore) => this.actorAt(pos, ignore),
      moveActor: (a, pos) => this.moveActor(a, pos),
      asleep: (a, space, label) => this.asleep(a, space, label),
      mindsCounter: (a, space, label) => this.mindsCounter(a, space, label),
      livesIn: (a, space) => this.household(a.householdId)?.residence === space,
      rain: () => this.complex.rain(),
      storm: () => {
        const setting = this.world.pack.setting;
        return weatherAt(skySeed(this.state.manifest), setting?.climate ?? "temperate", setting?.season ?? "spring", this.state.clock).storm;
      },
      say: (who, text) => this.signal({ kind: "say", who, text }),
      lieDown: (o) => this.lieDown(o),
      event: (text) => this.event(text),
    };
  }
  /** Doing what a prop offers: a sign read, a fountain drunk from, a plate bought, a book signed, a find searched. */
  private propAct(o: WorldObject) {
    const act = propDefs[o.prop ?? ""]?.act, p = this.state.player;
    if (!act) return;
    if (act.room) {
      const res = performRoomAct(this.roomPropHost(), o, act);
      if (res.openInstrument) {
        this.pendingInstrument = { objectId: o.id, instrument: res.openInstrument, name: o.name };
        return;
      }
      if (res.openComputer) {
        const want = this.deskJob()?.site;
        this.pendingComputer = want && want !== "office" && MACHINE_SITES[o.prop ?? ""]?.includes(want) ? want : res.openComputer;
      }
      if (res.sound) this.lastRoomSound = res.sound;
      if (res.water) p.inventory.water = Math.max(p.inventory.water ?? 0, this.carriesMade("vessel") ? 4 : 2);
      if (res.rest) p.fatigue = Math.max(0, p.fatigue - res.rest);
      this.advance(res.seconds);
      this.event(res.text);
      return;
    }
    if (act.station) {
      this.pendingComputer = act.station;
      this.advance(60);
      this.event(act.text ?? `You step up to ${o.name.toLowerCase()}.`);
      return;
    }
    if ((p.inventory.coin ?? 0) < (act.price ?? 0)) return void this.event("You don't have the money.");
    if (act.price) p.inventory.coin = (p.inventory.coin ?? 0) - act.price;
    const first = !o.open;
    const got: string[] = [];
    const gained: Inventory = {};
    const loot = act.price ? act.gives : first ? (Object.keys(o.inventory).length ? o.inventory : act.gives) : undefined;
    if (loot) {
      for (const [item, n] of Object.entries(loot)) {
        if (!n) continue;
        p.inventory[item] = (p.inventory[item] ?? 0) + n;
        gained[item] = (gained[item] ?? 0) + n;
        got.push(`${n} ${this.item(item)?.name.toLowerCase() ?? item}`);
      }
      if (!act.price && Object.keys(o.inventory).length) o.inventory = {};
    }
    if (first && act.fuel) {
      const run = this.state.complex;
      if (run && "left" in run && "light" in run) {
        const add = run.kind === "cave" ? (run.left > 0 ? act.fuel * 3 : 0) : act.fuel;
        if (add > 0) {
          run.left = Math.min(caveLight(run.light).burns * 1.5, run.left + add);
          run.low = false;
        }
      }
    }
    if (act.water) p.inventory.water = Math.max(p.inventory.water ?? 0, this.carriesMade("vessel") ? 4 : 2);
    if (act.rest) p.fatigue = Math.max(0, p.fatigue - act.rest);
    if (act.heal) p.health = Math.min(100, (p.health ?? 100) + act.heal);
    o.open = true;
    if (act.vanishes) o.depleted = true;
    this.advance(act.seconds ?? (act.minutes ?? 1) * 60);
    if (first && Object.keys(gained).length && this.state.complex) {
      this.state.complex.took = { at: { x: o.pos.x, y: o.pos.y }, items: gained, clock: this.state.clock };
      if (this.state.complex.kind === "cave" && o.prop?.startsWith("cave-")) {
        folkRobbed(this.complex.folk, o.pos.space, o.prop.slice(5));
      }
    }
    this.event(`${act.text ?? o.description ?? `${o.name}.`}${got.length ? ` You take ${got.join(", ")}.` : ""}`, act.told ?? "action");
  }
  /** Records the outcome after the player finishes playing an indoor instrument panel. */
  finishInstrument(objectId: string, instrument: InstrumentId, notesPlayed: number, completedTune?: string) {
    const o = this.object(objectId);
    const p = this.state.player;
    if (o && o.prop !== "room-piano" && !o.id.includes("speakeasy")) o.open = false;
    else if (o) {
      const room = this.interiorOf(o.pos.space);
      const idMatch = /-room-(\d+)$/.exec(o.id);
      const prop = idMatch ? room?.props[Number(idMatch[1])] : undefined;
      if (prop?.item !== "backroom:speakeasy-piano") o.open = false;
    }
    if (notesPlayed < 3) return;
    const label = instrument === "lute" ? "lute" : instrument === "guitar" ? "guitar" : "piano";
    p.fatigue = Math.max(0, p.fatigue - (completedTune ? 5 : 3));
    this.advance(completedTune ? 300 : 120);
    this.event(
      completedTune
        ? `You play "${completedTune}" on the ${label}. The last notes linger warmly through the room.`
        : `You spend a few minutes picking out melodies on the ${label}.`,
    );
    const listener = this.state.actors.find(
      (a) => a.kind === "human" && !a.dead && a.pos.space === p.pos.space && !this.asleep(a, p.pos.space, a.activity),
    );
    if (listener && (completedTune || notesPlayed >= 8)) {
      listener.direction = this.directionTo(listener.pos, p.pos);
      this.signal({
        kind: "say",
        who: listener.id,
        text: completedTune ? "Lovely playing! That tune suits this room." : "Nice to hear music in here.",
      });
    }
  }
  private standUp() {
    const p = this.state.player, door = p.seated?.door && this.state.objects.find((o) => o.id === p.seated!.on);
    if (door) door.open = false;
    if (p.seated?.from) {
      p.pos = { ...p.pos, x: p.seated.from.x, y: p.seated.from.y };
      this.indoorUses.delete("player");
    }
    delete p.seated;
  }
  private useProp(target?: string) {
    const u = this.usable(target);
    if (!u) return;
    const p = this.state.player;
    if (u.id.startsWith("room-seat:")) {
      const [sx, sy] = u.id.slice(10).split(",").map(Number);
      const room = this.interiorOf(p.pos.space);
      const seat = room?.seats.find((s) => s.x === sx && s.y === sy && s.on);
      if (!room || !seat) return;
      const from = { x: p.pos.x, y: p.pos.y };
      this.advance(u.minutes * 60);
      p.pos = { ...p.pos, x: seat.x, y: seat.y };
      p.direction = seat.facing;
      delete p.facing;
      p.fatigue = Math.max(0, p.fatigue - 8);
      p.seated = { on: u.id, pose: u.pose === "sit" ? "sit" : "sit-seat", from };
      this.indoorUses.set("player", { ...seat, role: "seat", space: p.pos.space });
      const seatRoom = roomAt(room, seat.x, seat.y);
      const ri = seatRoom ? room.rooms.indexOf(seatRoom) : -1;
      const film = ri >= 0 ? room.films?.[ri] : undefined;
      const altar = room.props.find((q) => q.kind === "altar");
      const style = altar ? room.plan.rooms[altar.room ?? 0]?.styles.altar : undefined;
      this.event(
        film
          ? `You settle into a plush seat. Now playing: "${film.title}" (${billingOf(film)}).`
          : room.play
            ? `You settle into a plush seat facing the stage. On stage: "${room.play.title}" (${billingOf(room.play)}).`
            : style?.startsWith("stage-cinema")
              ? "You settle into a plush seat facing the screen."
              : style?.startsWith("stage-")
                ? "You settle into a plush seat facing the stage."
                : "You take a seat.",
      );
      return;
    }
    const used = this.state.objects.find((o) => o.id === u.id)!;
    if (u.use === "attend") return void this.propAct(used);
    if (propDefs[used.prop ?? ""]?.fire) used.fired = this.state.clock;
    this.advance(u.minutes * 60);
    const name = this.state.objects.find((o) => o.id === u.id)?.name.toLowerCase() ?? "it";
    switch (u.use) {
      case "draw":
        if (this.item("water")) p.inventory.water = Math.max(p.inventory.water ?? 0, this.carriesMade("vessel") ? 4 : 2);
        p.fatigue = Math.min(100, p.fatigue + 1);
        this.event(`You draw water at the ${name} and fill your vessel.`);
        break;
      case "sit":
      case "mat":
      case "warm":
        p.fatigue = Math.max(0, p.fatigue - 8);
        p.seated = u.use === "warm" ? { pose: "sit" } : { on: used.id, pose: u.pose === "sit" ? "sit" : "sit-seat" };
        this.event(u.use === "warm" ? `You sit down and warm your hands at the ${name}.` : `You sit down on the ${name}.`);
        break;
      case "relieve":
        p.seated = { on: used.id, pose: "sit-seat", ...(propDefs[used.prop ?? ""]?.door && !used.open ? { door: true } : {}) };
        if (p.seated.door) used.open = true;
        this.event(`You use the ${name}.`);
        break;
      case "pray":
        this.event(`You stand before the ${name} and make your prayer.`);
        break;
      case "milk":
      case "fodder": {
        const herd = this.state.fauna?.find((g) => g.house === p.pos.space);
        const day = Math.floor(this.state.clock / 86400);
        const equine = !!herd && ["horse", "pony", "donkey"].includes(herd.speciesId);
        if (!herd?.members.length) this.event(this.world.place(p.pos.space)?.claim === "yard-stable" ? "No horses are stabled here." : "No cattle are kept here.");
        else if (u.use === "fodder") {
          this.event(
            herd.fed === day
              ? "The manger is already full."
              : equine
                ? "You fork fresh hay and oats into the stable manger. The horses will be strong for the road."
                : "You fork hay into the manger. The cows will milk better for it tomorrow.",
          );
          herd.fed = day;
        } else if (equine) this.event("The horses are stabled here—brush them down or fill their manger.");
        else if (herd.burrowed === undefined) this.event("The cows are out at grass. They are milked here in the evening and first thing in the morning.");
        else {
          const n = herd.milk ?? 0;
          herd.milk = 0;
          if (n) p.inventory.milk = (p.inventory.milk ?? 0) + n;
          this.event(!n ? "She has been milked dry already." : `You milk into the pail: ${n} ${n === 1 ? "measure" : "measures"} of warm milk.`);
        }
        break;
      }
      case "collect":
      case "roost": {
        const flock = this.state.fauna?.find((g) => g.house === p.pos.space);
        if (!flock?.members.length) this.event("No hens are kept here.");
        else if (u.use === "collect") {
          const n = flock.eggs ?? 0;
          flock.eggs = 0;
          if (n) p.inventory.eggs = (p.inventory.eggs ?? 0) + n;
          this.event(!n ? "The nest boxes are empty. The hens lay in the morning." : n === 1 ? "You take one warm egg from the straw." : `You take ${n} eggs from the straw.`);
        } else if (flock.shut) {
          flock.shut = false;
          this.event("You open the pop-hole. The hens will go out when it is light.");
        } else if (flock.burrowed === undefined) this.event("The hens are still out in the yard. They come in at dusk.");
        else {
          flock.shut = true;
          this.event("You shut the pop-hole. The hens are safe for the night.");
        }
        break;
      }
      default:
        p.fatigue = Math.min(100, p.fatigue + 3);
        // Anyone learns a little by putting their hands to it, trade or no trade.
        if (u.use !== "tend") this.grantXp("crafting", 4);
        this.event(`You ${u.verb.toLowerCase().replace(/ (at|on)$/, "")} the ${name} a while.`);
    }
  }
  private vehicleAt(x: number, y: number): WorldObject | undefined {
    for (const o of this.state.objects) {
      if (o.pos.space !== "outside") continue;
      if (o.motor) {
        if (
          Math.abs(o.pos.x - x) <= 4 &&
          Math.abs(o.pos.y - y) <= 4 &&
          motorBody(o.pos, o.motor).some((c) => c.x === x && c.y === y)
        )
          return o;
      } else if (o.car?.rect) {
        const r = o.car.rect;
        if (x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]) return o;
      }
    }
    return undefined;
  }
  private boundaryLabel(x: number, y: number): string | undefined {
    if (!this.world.topography) return undefined;
    const field = (cx: number, cy: number) => this.world.topography!(cx, cy)?.field;
    const tier = (cx: number, cy: number) => this.world.topography!(cx, cy)?.height;
    const node = [...boundaryGraph(field, x, y, x + 1, y + 1, tier).values()].find(
      (n) => n.cx === x && n.cy === y && n.links !== 0,
    );
    if (!node) return undefined;
    if (node.kind === "hedge" || node.kind === "thorn") return "the hedge";
    if (["fence", "wire", "wattle", "paling", "picket", "palisade", "bamboo", "reed"].includes(node.kind)) return "the fence";
    return "the wall";
  }
  climbable():
    | { id: string; label: string; rise: number; at: Point; to?: Point; drop?: number; roof?: boolean; by?: "ladder" | "stairs" }
    | undefined {
    const p = this.state.player;
    if (p.perch || this.onWall() || p.drivingVehicle) return undefined;
    const near = (q: Point) =>
      Math.max(Math.abs(q.x - p.pos.x), Math.abs(q.y - p.pos.y)) <= 1;
    const object = this.state.objects
      .filter(
        (o) =>
          o.pos.space === p.pos.space &&
          near(o.pos) &&
          !o.carriedBy &&
          !o.broken &&
          !!o.prop &&
          !!propDefs[o.prop]?.solid &&
          climbable.has(propDefs[o.prop].family) &&
          !this.workAt(o, true).length,
      )
      .sort((a, b) => distance(p.pos, a.pos) - distance(p.pos, b.pos))[0];
    // object.name, not inspect(): inspect() asks this method for its climb
    // affordance, so reaching back into it recurses until the stack blows.
    if (object)
      return {
        id: object.id,
        label: `the ${object.name.toLowerCase()}`,
        rise: 12,
        drop: 0.75,
        at: { x: object.pos.x, y: object.pos.y },
      };
    if (p.pos.space === "outside") {
      const ring: Point[] = [];
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ])
        ring.push({ x: p.pos.x + dx, y: p.pos.y + dy });
      for (const q of ring) {
        const plant = this.world.decoration(q.x, q.y);
        if (plant?.solid && plant.sprite !== "rock")
          return {
            id: plant.id,
            label: treeLabel(treeAt(this.state.manifest.seed, plant.sprite, this.flora, this.world.topography?.(q.x, q.y).habitat?.ecology ?? "temperate-woodland", q.x, q.y).label, plant.sprite),
            rise: 24,
            drop: plantClass(plant.sprite) === "large" ? 5 : plantClass(plant.sprite) === "small" ? 2 : 3,
            at: q,
          };
      }
      for (const q of ring) {
        const vehicle = this.vehicleAt(q.x, q.y);
        if (vehicle)
          return {
            id: vehicle.id,
            label: `the ${vehicle.name.toLowerCase()}`,
            rise: 14,
            drop: 1,
            at: q,
          };
        if (!this.world.blocked(q.x, q.y, "outside") || this.carGone(q.x, q.y)) continue;
        if (this.world.decoration(q.x, q.y)?.solid || this.offMap(q.x, q.y)) continue;
        if (this.world.terrain(q.x, q.y) === "water") continue;
        const place = (this.world.places ?? []).find(
          (r) => q.x >= r.x && q.x < r.x + r.w && q.y >= r.y && q.y < r.y + r.h,
        );
        // Nobody scales a skyscraper; its roof is the lift's top floor.
        if (place) return towerStyleFor(place.sprite) ? undefined : this.roofClimb(place, q);
        // A wall walk is a surface, not a perch: step onto it and the wall
        // top is ground until you climb down the far side.
        if (this.wallAt(q.x, q.y, "outside"))
          return {
            id: `wall:${q.x},${q.y}`,
            label: this.walls().fences.has(`${q.x},${q.y}`) ? "the fence" : "the wall",
            rise: 20,
            at: q,
            to: q,
          };
        const obj = this.state.objects.find(
          (o) => !o.carriedBy && !o.broken && o.pos.space === "outside" && covers(o, q.x, q.y),
        );
        if (obj) {
          if (obj.kind === "tree")
            return {
              id: obj.id,
              label: /^(nature|ecology)-/.test(obj.sprite) ? treeName(obj.sprite) : `the ${obj.name.toLowerCase()}`,
              rise: 24,
              drop: plantClass(obj.sprite) === "large" ? 5 : plantClass(obj.sprite) === "small" ? 2 : 3,
              at: q,
            };
          if (obj.prop || UNCLIMBABLE_OBJECT.test(obj.name)) continue;
          return {
            id: obj.id,
            label: `the ${obj.name.toLowerCase()}`,
            rise: 14,
            drop: 1,
            at: q,
          };
        }
        // Wide street/park furniture (e.g. a 3-cell bench or stall) marks cells
        // beside its centre in plan.solid without setting `size`.
        const wide = this.state.objects.find(
          (o) => !o.carriedBy && !o.broken && o.pos.space === "outside" && o.pos.y === q.y && Math.abs(o.pos.x - q.x) <= 1,
        );
        if (wide) {
          if (wide.prop || wide.kind === "tree" || UNCLIMBABLE_OBJECT.test(wide.name)) continue;
          return {
            id: wide.id,
            label: `the ${wide.name.toLowerCase()}`,
            rise: 14,
            drop: 1,
            at: q,
          };
        }
        const boundary = this.boundaryLabel(q.x, q.y);
        if (boundary)
          return {
            id: `wall:${q.x},${q.y}`,
            label: boundary,
            rise: 16,
            drop: 1,
            at: q,
          };
        return {
          id: `wall:${q.x},${q.y}`,
          label: "the wall",
          rise: 20,
          at: q,
        };
      }
    }
    if (p.pos.space !== "outside") return;
    const place = (this.world.places ?? []).find((q) => near(q.entrance) && !towerStyleFor(q.sprite));
    if (place)
      return {
        id: place.id,
        label: place.name,
        rise: 22,
        at: { ...place.entrance },
      };
    if (this.world.topography) {
      const here = this.world.topography(p.pos.x, p.pos.y);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const to = { x: p.pos.x + dx, y: p.pos.y + dy };
        const cell = this.world.topography(to.x, to.y);
        const rise = here && cell ? cell.height - here.height : 0;
        // A one-tier step is already a walk; only a real face needs climbing.
        if (cell && !cell.solid && rise >= 2 && rise <= 3)
          return {
            id: `ledge:${to.x},${to.y}`,
            label: "the ledge",
            rise: rise * 8,
            at: to,
            to,
          };
      }
    }
    return undefined;
  }
  /** Something tall and solid in this cell: what a jump at it meets, and can
   * kick off. The same things `climbable` offers, asked of one cell. */
  tallAt(q: Point): { label: string } | undefined {
    const p = this.state.player;
    const object = this.state.objects.find(
      (o) =>
        o.pos.space === p.pos.space &&
        o.pos.x === q.x &&
        o.pos.y === q.y &&
        !o.carriedBy &&
        !o.broken &&
        !!o.prop &&
        !!propDefs[o.prop]?.solid &&
        !lowProp(o),
    );
    if (object) return { label: `the ${object.name.toLowerCase()}` };
    if (p.pos.space !== "outside") return undefined;
    const plant = this.world.decoration(q.x, q.y);
    if (plant?.solid)
      return plant.sprite === "rock"
        ? undefined
        : { label: treeName(plant.sprite) };
    const vehicle = this.vehicleAt(q.x, q.y);
    if (vehicle) return { label: `the ${vehicle.name.toLowerCase()}` };
    if (!this.world.blocked(q.x, q.y, "outside") || this.carGone(q.x, q.y) || this.offMap(q.x, q.y)) return undefined;
    if (this.world.terrain(q.x, q.y) === "water") return undefined;
    const place = (this.world.places ?? []).find(
      (r) => q.x >= r.x && q.x < r.x + r.w && q.y >= r.y && q.y < r.y + r.h,
    );
    if (place) return { label: place.name };
    const obj = this.state.objects.find(
      (o) => !o.carriedBy && !o.broken && o.pos.space === "outside" && covers(o, q.x, q.y),
    );
    if (obj)
      return {
        label: obj.kind === "tree" && /^(nature|ecology)-/.test(obj.sprite)
          ? treeName(obj.sprite)
          : `the ${obj.name.toLowerCase()}`,
      };
    if (this.wallAt(q.x, q.y, "outside"))
      return { label: this.walls().fences.has(`${q.x},${q.y}`) ? "the fence" : "the wall" };
    return { label: this.boundaryLabel(q.x, q.y) ?? "the wall" };
  }
  /** Shared by the C key, the affordance and the narrator's climb intent. */
  perch(target: {
    id: string;
    label: string;
    rise: number;
    drop?: number;
    at?: Point;
    to?: Point;
    roof?: boolean;
    by?: "ladder" | "stairs";
  }) {
    const p = this.state.player;
    if (target.to) {
      p.pos = { ...target.to, space: p.pos.space };
      this.advance(40);
      this.event(`You scramble up ${target.label}.`);
      return;
    }
    p.perch = {
      on: target.id,
      label: target.label,
      rise: target.rise,
      drop: target.drop ?? (target.rise <= 12 ? 0.75 : 2),
      // Standing on the thing, not beside it: the renderer draws the player
      // over this cell while pos, and so collision, stays put.
      ...(target.at ? { at: { ...target.at } } : {}),
      ...(target.roof ? { roof: true } : {}),
      ...(target.by ? { by: target.by } : {}),
    };
    if (target.by) {
      this.advance(15);
      this.event(`You go up the ${target.by === "ladder" ? "ladder" : "stairs"} onto the roof.`);
      return;
    }
    this.advance(40);
    this.event(`You climb ${target.label} and settle at the top.`);
  }
  /** Up onto a building: by its ladder or stairs where the house has them,
   * otherwise a scramble. A fall is from as many storeys as it stands. */
  private roofClimb(place: Place, at: Point) {
    const m = buildingModel(place.sprite) as { roofAccess?: string; stories?: number; height?: number };
    const access: "ladder" | "stairs" | undefined = m.roofAccess === "ladder" || m.roofAccess === "stairs" ? m.roofAccess : undefined;
    return {
      id: place.id,
      label: "the roof",
      rise: 22,
      at,
      drop: 1 + (m.stories ?? ((m.height ?? 40) >= 80 ? 2 : 1)),
      roof: walkableRoof(place.sprite),
      ...(access ? { by: access } : {}),
    };
  }
  /** Across a one-cell alley onto the next flat roof, landing on its edge. */
  roofLeap(dx: number, dy: number) {
    const at = this.state.player.perch?.at;
    if (!at || !dx === !dy || this.roofStep(dx, dy)) return undefined;
    const run = this.roofRun?.dx === dx && this.roofRun.dy === dy ? this.roofRun.n : 0;
    // A standing jump clears one cell of alley; a sprint along the roof, a street.
    const reach = run >= 3 ? 5 : run >= 1 ? 3 : 1;
    for (let k = 1; k <= reach + 1; k++) {
      const x = at.x + k * dx, y = at.y + k * dy;
      const place = this.world.places?.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
      if (!place) continue;
      return k > 1 && walkableRoof(place.sprite) ? { x, y, place, distance: k } : undefined;
    }
    return undefined;
  }
  /** Steps sprinted in a row along a roof, for how far the next leap carries. */
  private roofRun?: { dx: number; dy: number; n: number };
  private leapRoof(leap: NonNullable<ReturnType<Engine["roofLeap"]>>, dx: number, dy: number) {
    const p = this.state.player;
    if (!p.perch) return;
    p.perch.at = { x: leap.x, y: leap.y };
    p.perch.on = leap.place.id;
    p.direction = dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3;
    p.facing = facingFromStep(dx, dy, p.direction);
    const distance = Math.min(4, leap.distance) as 2 | 3 | 4;
    this.lastLeap = { kind: "leap", distance, seconds: 1, reason: "You jump the gap." };
    this.advance(1 + leap.distance * 0.3);
    const across = leap.distance - 1;
    this.event(across >= 3
      ? `You fly ${across} cells over the street and land rolling on the roof of ${leap.place.name}.`
      : across === 2 ? `You clear the lane in one bound onto the roof of ${leap.place.name}.`
        : `You jump the alley onto the roof of ${leap.place.name}.`);
  }
  /** The next cell along a flat roof, which may be a neighbour's roof that
   * touches this one. */
  roofStep(dx: number, dy: number) {
    const at = this.state.player.perch?.at;
    if (!at || (!dx && !dy)) return undefined;
    const x = at.x + dx, y = at.y + dy;
    const place = (this.world.places ?? []).find(
      (r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h,
    );
    return place && walkableRoof(place.sprite) ? { x, y, place } : undefined;
  }
  /** Where a directional dismount would land, or undefined if that side is
   * shut. A perch is left from the cell climbed, not the one walked in from,
   * so a tree can be left on any side. */
  dismountCell(dx: number, dy: number) {
    const p = this.state.player;
    if (!dx && !dy) return undefined;
    const from = p.perch?.at ?? p.pos;
    const to = { x: from.x + dx, y: from.y + dy };
    if (this.blocked(to.x, to.y, p.pos.space)) return undefined;
    if (!p.perch && this.wallAt(to.x, to.y, p.pos.space)) return undefined;
    return to;
  }
  descend(dir?: { dx: number; dy: number }) {
    const p = this.state.player;
    delete this.lastLeap;
    const leap = dir && p.perch?.roof ? this.roofLeap(dir.dx, dir.dy) : undefined;
    if (leap) {
      this.leapRoof(leap, dir!.dx, dir!.dy);
      return;
    }
    this.roofRun = undefined;
    // Mid-roof, a jump is a hop along it; only the edge drops to the street.
    const along = dir && p.perch?.roof ? this.roofStep(dir.dx, dir.dy) : undefined;
    if (along && p.perch) {
      p.perch.at = { x: along.x, y: along.y };
      p.perch.on = along.place.id;
      p.direction = dir!.dy < 0 ? 0 : dir!.dx > 0 ? 1 : dir!.dy > 0 ? 2 : 3;
      p.facing = facingFromStep(dir!.dx, dir!.dy, p.direction);
      this.lastLeap = { kind: "leap", distance: 2, seconds: 1, reason: "You hop along the roof." };
      this.advance(1);
      return;
    }
    const jump = dir && this.dismountCell(dir.dx, dir.dy);
    if (jump) {
      const label = p.perch?.label ?? "the wall";
      const off = p.perch?.roof ? "a roof" : label;
      const height = p.perch?.rise ?? 1;
      const from = { ...p.pos, ...(p.perch?.at ?? {}) };
      const walk = this.walkAt(from.x, from.y);
      // A town wall is two storeys or so and a tower a storey more; a field wall is a hop.
      const drop = p.perch?.drop ?? (p.perch ? 2 : walk?.kind === "tower" ? 3.5 : walk && !walk.low ? 2.5 : 1.5);
      p.perch = undefined;
      p.pos = { ...jump, space: p.pos.space };
      p.direction = dir.dy < 0 ? 0 : dir.dx > 0 ? 1 : dir.dy > 0 ? 2 : 3;
      p.facing = facingFromStep(dir.dx, dir.dy, p.direction);
      this.lastLeap = {
        kind: "drop",
        distance: 1,
        seconds: 0,
        drop: height >= 10 ? 2 : 1,
        reason: `You drop clear of ${label}.`,
      };
      this.fall(from, p.pos, drop, off);
      if (p.dead) return;
      this.advance(12);
      this.event(`You jump down from ${label} and land clear of it.`);
      return;
    }
    if (!p.perch && this.onWall()) {
      const down = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]
        .map(([dx, dy]) => ({ x: p.pos.x + dx, y: p.pos.y + dy }))
        .find(
          (q) =>
            !this.wallAt(q.x, q.y, "outside") &&
            !this.blocked(q.x, q.y, "outside"),
        );
      if (!down) return;
      p.pos = { ...down, space: p.pos.space };
      this.advance(20);
      this.event("You climb down off the wall.");
      return;
    }
    if (!p.perch) return;
    const label = p.perch.by ? `the ${p.perch.by}` : p.perch.label;
    const at = p.perch.roof ? p.perch.at : undefined;
    const beside = at && [[0, 1], [1, 0], [-1, 0], [0, -1]]
      .map(([dx, dy]) => ({ x: at.x + dx, y: at.y + dy }))
      .find((q) => !this.blocked(q.x, q.y, "outside"));
    if (beside) p.pos = { ...beside, space: p.pos.space };
    p.perch = undefined;
    this.advance(20);
    this.event(`You climb down from ${label}.`);
  }
  /** The door within reach, preferring the one the player faces. Deliberately
   * not the strict cardinal test buildings use: a doorstep is a place you
   * stand near, not a cell you have to land on. */
  doorNear(p: Point, direction?: number, radius = 2) {
    this.doorOf("");
    let best: WorldObject | undefined,
      bestScore = Infinity;
    const d = direction === undefined ? undefined : CARDINALS[direction];
    for (let dx = -radius; dx <= radius; dx++)
      for (let dy = -radius; dy <= radius; dy++) {
        const door = this.doorsByCell!.get(`${p.x + dx},${p.y + dy}`);
        if (!door) continue;
        const ahead = d && dx * d[0] + dy * d[1] > 0 ? 0 : 1;
        const score = ahead * 8 + Math.abs(dx) + Math.abs(dy);
        if (score < bestScore) ((bestScore = score), (best = door));
      }
    return best;
  }
  /** Stepping into an open doorway is how you go in; a shut door is solid, so
   * this can only ever fire on one somebody opened. */
  private walkThroughDoor() {
    const p = this.state.player;
    if (p.pos.space === "outside") {
      // The cell index is built with the place index; ask for one to be sure of both.
      this.doorOf("");
      const door = this.doorsByCell?.get(`${p.pos.x},${p.pos.y}`);
      if (!door?.open || !door.placeId) return;
      const place = this.world.place(door.placeId);
      if (!place) return;
      const room = this.interiorOf(place.id);
      p.pos = room ? { ...room.entry, space: place.id } : { x: 6, y: 8, space: place.id };
      p.activity = "Indoors";
      if(room?.institution==="exchange")this.indoorStaff();
      this.state.goalFlags?.visited.push(
        `${place.name} ${place.sprite}`.toLowerCase(),
      );
      this.event(
        `You ${this.world.pack.entryLabel.toLowerCase()} ${place.name.toLowerCase()}.`,
      );
      return;
    }
    // Indoors, the way out is the exit every interior is built with.
    const place = this.world.place(p.pos.space);
    if (!place) return;
    const out = this.state.objects.some(
      (o) =>
        o.kind === "exit" &&
        o.pos.space === p.pos.space &&
        o.pos.x === p.pos.x &&
        o.pos.y === p.pos.y,
    );
    if (!out) return;
    const door = this.doorOf(place.id);
    if (door) door.open = true;
    p.pos = { ...doorApproach(place), space: "outside" };
    p.activity = "Exploring";
    this.event("You step back out into the open air.");
  }
  doorOf(placeId: string) {
    if (!this.doorsByPlace) {
      this.doorsByPlace = new Map();
      this.doorsByCell = new Map();
      for (const o of this.state.objects)
        if (o.kind === "door" && o.placeId) {
          this.doorsByPlace.set(o.placeId, o);
          this.doorsByCell.set(`${o.pos.x},${o.pos.y}`, o);
        }
    }
    return this.doorsByPlace.get(placeId);
  }
  /** Doors are created with the world and never added or removed, so the
   * index only has to survive a reload. */
  private doorsByPlace?: Map<string, WorldObject>;
  private doorsByCell?: Map<string, WorldObject>;
  /** Who just answered a knock, for the UI to open the conversation on. Read
   * once and cleared; never part of the saved state. */
  doorAnswer?: string;
  /** A guard who has just barred the player's way, for the dialogue to open on. */
  /** Someone the plot sent to the player, and what they came to say. Talking
   * to them in time opens on it. */
  approacher?: { id: string; situation: string; until: number };
  private approaching?: { id: string; line: string; until: number; title?: string; situation?: string; with?: string[]; onArrive?: () => void; valid?: () => boolean;
    /** If they never get there, while still `valid`. */
    late?: () => void;
    /** The card they bring. */
    card?: string };
  /** Cards someone has to bring, kept back while nobody can reach the player. */
  private held: PlotCard[] = [];
  /** Until when the player is out cold, and then an hour coming round: nobody brings news. */
  private outUntil = -Infinity;
  private get below() {
    return !!this.state.complex || !!this.state.voyage || this.state.clock < this.outUntil;
  }
  /** A card from home, the plot or kin: it waits while the player is underground or out cold. */
  private bring(card: PlotCard, first = false) {
    this.called(this.state.clock);
    if (this.below) this.held.push(card);
    else if (first) this.cards.unshift(card);
    else this.cards.push(card);
  }
  /** Back above ground: what was kept back comes out, less questions no longer asked. */
  private surface() {
    const plot = this.state.plot, asked = plot && !plot.ended && plot.asking && this.plotQuestionId(plot);
    this.cards.push(...this.held.splice(0).filter((c) => !c.choose?.card.startsWith("plot:") || c.choose.card === asked));
  }
  /** The step of the day's work in hand. */
  private working?: Step;
  /** Plot cards waiting to be shown, oldest first. */
  cards: PlotCard[] = [];
  /** What the last answer to a work card did, for the card to show. Never saved. */
  lastChoice?: { card: string; line: string; won?: boolean; changes: { kind: string; delta: number; who?: string }[]; go?: string };
  /** Whether a door opens for this caller right now. The rules are in
   * doors.ts; the engine only supplies who is inside and who is welcome. */
  doorVerdict(place: Place, actorId: string): DoorVerdict {
    // A shop's own household still gets in after the shop shuts.
    const invited =
      place.owner === actorId ||
      (actorId === "player" &&
        this.state.manifest.simulation === 2 &&
        place.owner === this.state.player.id) ||
      !!this.state.households?.some(
        (h) =>
          h.members.includes(actorId) && h.members.includes(place.owner),
      ) ||
      (actorId === "player" &&
        ((this.state.permissions[place.owner] ?? 0) > this.state.clock ||
          !!this.state.households?.some(h => h.residence === place.id && this.householdWelcome(h, place))));
    return doorAccess({
      access: place.access,
      invited,
      occupied: this.state.actors.some((a) => a.pos.space === place.id),
      hour: (this.state.clock / 3600) % 24,
    });
  }
  barrierAt(p: Point, space = this.state.player.pos.space) {
    const here = this.tickObstacles ? this.tickObstacles.get(`${space}:${p.x},${p.y}`) : this.state.objects;
    return here?.find(
      (o) =>
        isShutBarrier(o) &&
        o.pos.space === space &&
        o.pos.x === p.x &&
        o.pos.y === p.y,
    );
  }
  findRoute(...args: Parameters<Engine["findRouteSteps"]>): RouteResult {
    return finishSteps(this.findRouteSteps(...args));
  }
  *findRouteSteps(
    start: Position,
    target: Point,
    actorId = "player",
    maxNodes = 18000,
  ): Generator<void, RouteResult> {
    // Hoisted out of the cost callback: both were rescanning the whole actor
    // list at every explored node.
    const human =
      actorId === "player" ||
      (this.actorsById
        ? this.actorsById.get(actorId)?.kind === "human"
        : this.state.actors.some(
            (a) => a.id === actorId && a.kind === "human",
          ));
    // Inside advance the per-cell actor index answers this directly, so the
    // route callback never rebuilds a set over every actor.
    const cellOccupied = (p: Point) =>
      actorId === "player" ? this.inPlayerWay({ ...p, space: start.space }) : this.actorAt({ ...p, space: start.space }, actorId);
    const occupied = this.actorsAt ? undefined : new Set<string>();
    if (occupied && actorId !== "player")
      for (const a of this.state.actors)
        if (a.id !== actorId && a.pos.space === start.space && !(a.watch && start.space === "outside" && this.walkAt(a.pos.x, a.pos.y)?.kind === "gate"))
          occupied.add(`${a.pos.x},${a.pos.y}`);
    const outdoors = actorId === "player" && start.space === "outside";
    if (outdoors && this.onWall() && this.walkAt(target.x, target.y))
      return yield* routeSteps(start, target, to => this.walkAt(to.x, to.y) ? (cellOccupied(to) ? 40 : 1) : Infinity, { maxNodes });
    if (outdoors) this.doorOf("");
    const costAt = (to: Point) => {
      // Crossing this threshold would end the outdoor leg inside a house.
      if (outdoors && (to.x !== target.x || to.y !== target.y) && this.doorsByCell?.has(tileKey(to.x,to.y))) return Infinity;
      if (actorId === "player" ? this.playerBlocked(to.x, to.y, start.space) : this.blocked(to.x, to.y, start.space)) {
        const gate = this.barrierAt(to, start.space);
        // Humans can open a gate; animals must wait for an actual open gate.
        if (
          !gate ||
          !human ||
          (actorId !== "player" && gate.owner && gate.owner !== actorId) ||
          this.ground(to.x, to.y, start.space)
        )
          return Infinity;
        return 5;
      }
      if (
        actorId !== "player" &&
        (occupied ? occupied.has(`${to.x},${to.y}`) : cellOccupied(to))
      )
        return Infinity;
      // The player steps round anyone close by; farther off they will have moved.
      if (actorId === "player" && Math.abs(to.x - start.x) + Math.abs(to.y - start.y) <= 6 &&
        cellOccupied(to))
        return 40;
      // Round the player where that is cheap; through them, and a
      // collision, where it is the only way.
      if (actorId !== "player" && this.playerOn({ ...to, space: start.space }))
        return 12;
      if (actorId === "player" && start.space === "outside" && afloatAt(this.world, this.state.player, to.x, to.y)) return this.state.player.afloat === "swimming" ? 2.5 : 1.4;
      // People give a snake a wide berth and never step on one.
      const snake = human && start.space === "outside" ? this.snakeNear(to.x, to.y, 1, -1) : undefined;
      if (snake) return snake.m.x === to.x && snake.m.y === to.y ? Infinity : 30;
      return start.space === "outside"
        ? (this.world.navigationCost?.(to.x, to.y, actorId) ?? 1) *
            (this.world.topography
              ? wadingCost(
                  waterDepthAt(this.world.topography, to.x + 0.5, to.y + 0.5),
                )
              : 1)
        : 1;
    };
    const costs = new Map<string, number>();
    const search = routeSteps(
      start,
      target,
      (to, from) => {
        const key = tileKey(to.x, to.y);
        let cost = costs.get(key);
        if (cost === undefined) {
          cost = costAt(to);
          costs.set(key, cost);
        }
        if (cost !== Infinity && start.space === "outside" && this.world.canCross &&
          !(actorId === "player" ? this.playerCanCross(from, to) : this.world.canCross(from, to))) return Infinity;
        return cost;
      },
      {
        maxNodes,
        bounds: {
          x: Math.min(start.x, target.x) - 48,
          y: Math.min(start.y, target.y) - 48,
          w: Math.abs(start.x - target.x) + 96,
          h: Math.abs(start.y - target.y) + 96,
        },
      },
    );
    // A room's first collision check can place its furniture.
    if (this.tickObstacles || (start.space !== "outside" && !this.interiors.has(start.space))) return yield* search;
    const cells = new Map<string, WorldObject[]>();
    for (const o of this.state.objects) if (o.pos.space === start.space) indexObstacle(cells, o);
    while (true) {
      // Rendering and simulation between slices must see their own obstacles.
      this.tickObstacles = cells;
      let step;
      try { step = search.next(); }
      finally { this.tickObstacles = undefined; }
      if (step.done) return step.value;
      yield;
    }
  }
  private routes = new Map<
    string,
    { target: string; tx: number; ty: number; from: string; path: Point[]; retryAt?: number; gateShut?: boolean }
  >();
  visible(pos: Position) {
    return this.visibleFrom(this.state.player.pos, pos);
  }
  visibleFrom(
    p: Position,
    pos: Position,
    places: WorldModel["places"] = this.world.places,
  ) {
    if (distance(p, pos) > SIGHT) return false;
    if (p.space !== "outside") return true;
    const steps = Math.max(Math.abs(p.x - pos.x), Math.abs(p.y - pos.y));
    if (steps < 2) return true;
    // Only places overlapping the sight line's bounds can block it; without
    // this the whole place list is rescanned for every step of every ray.
    const minX = Math.min(p.x, pos.x),
      maxX = Math.max(p.x, pos.x),
      minY = Math.min(p.y, pos.y),
      maxY = Math.max(p.y, pos.y),
      blockers = places.filter(
        (b) =>
          b.x <= maxX && b.x + b.w > minX && b.y <= maxY && b.y + b.h > minY,
      );
    if (!blockers.length) return true;
    for (let i = 1; i < steps; i++) {
      const x = Math.round(p.x + ((pos.x - p.x) * i) / steps),
        y = Math.round(p.y + ((pos.y - p.y) * i) / steps);
      for (const b of blockers)
        if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)
          return false;
    }
    return true;
  }
  observe(): Observation {
    const s = this.state;
    const p = s.player.pos;
    const places =
      p.space === "outside"
        ? this.world.places.filter(
            (b) =>
              b.x <= p.x + SIGHT &&
              b.x + b.w > p.x - SIGHT &&
              b.y <= p.y + SIGHT &&
              b.y + b.h > p.y - SIGHT,
          )
        : [];
    const visible = (pos: Position) => this.visibleFrom(p, pos, places);
    return copy({
      revision: s.revision,
      clock: s.clock,
      player: s.player,
      actors: s.actors
        .filter((a) => visible(a.pos))
        .map((a) => ({
          id: a.id,
          name: a.name,
          role: a.role,
          kind: a.kind,
          pos: a.pos,
          sprite: a.sprite,
          appearance: a.appearance,
          origin: a.origin,
          age: a.age,
          held: a.held,
          activity: a.activity,
          direction: a.direction,
          errand: a.errand,
        })),
      objects: s.objects
        .filter((o) => visible(o.pos))
        .map((o) => ({
          ...o,
          inventory: o.prop
            ? o.open
              ? o.inventory
              : {}
            : o.owner && o.owner !== "player"
              ? {}
              : o.inventory,
        })),
      places: this.world.places.filter((p) =>
        visible({ ...p.entrance, space: "outside" }),
      ),
      events: s.events.slice(-12),
      manifest: s.manifest,
    });
  }
  private nearbyPlants?: { key: string; items: NearbyThing[] };
  /** What stands within a few cells, nearest first, one row per kind of
   * thing. The plant scan is cached per player cell. */
  nearby(radius = 5, limit = 8): NearbyThing[] {
    const p = this.state.player.pos;
    const d = (x: number, y: number) => Math.hypot(x - p.x, y - p.y);
    const out: NearbyThing[] = [];
    for (const a of this.state.actors)
      if (
        a.id !== this.state.player.id &&
        d(a.pos.x, a.pos.y) <= radius &&
        a.pos.space === p.space &&
        this.visible(a.pos)
      )
        out.push({
          id: a.id,
          name: a.name,
          detail: a.kind === "human" ? a.role : undefined,
          kind: a.kind === "human" ? "person" : "animal",
          sprite: a.sprite,
          dist: d(a.pos.x, a.pos.y),
        });
    if (p.space === "outside")
      for (const g of this.state.fauna ?? []) {
        if (
          Math.abs(g.pos.x - p.x) > radius + 24 ||
          Math.abs(g.pos.y - p.y) > radius + 24
        )
          continue;
        for (const m of g.members)
          if (d(m.x, m.y) <= radius)
            out.push({
              name: faunaName(g, m).replace(/^./, (c) => c.toUpperCase()),
              kind: "animal",
              dist: d(m.x, m.y),
            });
      }
    for (const o of this.state.objects)
      if (
        !o.carriedBy &&
        !o.submerged &&
        !o.depleted &&
        o.pos.space === p.space &&
        d(o.pos.x, o.pos.y) <= radius &&
        this.visible(o.pos)
      )
        out.push({
          id: o.id,
          name: o.name,
          kind: "object",
          sprite: o.sprite,
          dist: d(o.pos.x, o.pos.y),
        });
    const stair = p.space !== "outside" && !this.state.complex ? churchBelow(this.complex, p.space) : undefined;
    if (stair && d(stair.at.x, stair.at.y) <= radius)
      out.push({ id: `tomb-church:${p.space}`, name: stair.kind === "crypt" ? "Crypt stair" : "Stair to the catacombs", kind: "place", dist: d(stair.at.x, stair.at.y) });
    if (p.space === "outside") {
      for (const pl of this.world.places)
        if (d(pl.entrance.x, pl.entrance.y) <= radius)
          out.push({
            id: pl.id,
            name: pl.name,
            kind: "place",
            sprite: pl.sprite,
            dist: d(pl.entrance.x, pl.entrance.y),
          });
      for (const m of catacombStairs(this.complex))
        if (d(m.x, m.y) <= radius) out.push({ id: `sewer-stair:${m.x},${m.y}`, name: "Stair to the catacombs", kind: "place", dist: d(m.x, m.y) });
      for (const m of caveMouthsNear(this.world, p, radius)) {
        const tomb = tombMouthAt(this.world, m.x, m.y);
        if (d(m.x, m.y) <= radius) out.push({ id: `${tomb ? "tomb" : "cave"}-mouth:${m.x},${m.y}`, name: tomb ? "Rock-cut tomb" : "Cave mouth", kind: "place", dist: d(m.x, m.y) });
      }
      const key = `${p.x},${p.y}`;
      if (this.nearbyPlants?.key !== key) {
        const items: NearbyThing[] = [];
        for (let y = p.y - radius; y <= p.y + radius; y++)
          for (let x = p.x - radius; x <= p.x + radius; x++) {
            if (d(x, y) > radius) continue;
            const plant = this.world.decoration(x, y);
            const seen = this.inspect(plant ? plant.id : `bloom-${x}-${y}`);
            if (seen)
              items.push({
                id: seen.id,
                name: seen.name,
                detail: seen.latin,
                kind: "plant",
                sprite: seen.sprite,
                dist: d(x, y),
              });
          }
        this.nearbyPlants = { key, items };
      }
      out.push(...this.nearbyPlants.items);
    }
    out.sort((a, b) => a.dist - b.dist);
    const rows = new Map<string, NearbyThing>();
    for (const t of out) {
      const k = t.kind === "person" ? t.id! : `${t.kind}:${t.name}`;
      const row = rows.get(k);
      if (row) row.count = (row.count ?? 1) + 1;
      else rows.set(k, { ...t });
    }
    return [...rows.values()].slice(0, limit);
  }
  /** The domestic animals these people own, counted by species, for a house's card. */
  private keptBy(members: string[]) {
    const n = new Map<string, number>();
    for (const g of this.state.fauna ?? [])
      if (g.owner && members.includes(g.owner) && faunaProfile(g.speciesId)?.category === "domestic")
        n.set(g.speciesId, (n.get(g.speciesId) ?? 0) + g.members.length);
    return [...n].map(([species, k]) => ({ species, n: k }));
  }
  /** The focus panel's view: an action that only needs the player nearer is
   * offered anyway, marked to walk over first. */
  focus(id: string): Inspection | undefined {
    const seen = this.inspect(id);
    if (!seen || seen.affordances.every((a) => a.enabled)) return seen;
    const near = this.inspect(id, true)?.affordances;
    if (near) seen.affordances = seen.affordances.map((a, i) =>
      !a.enabled && near[i]?.enabled && near[i].label === a.label ? { ...near[i], approach: true } : a);
    return seen;
  }
  /** `near` answers as if the player stood beside it. */
  inspect(id: string, near = false): Inspection | undefined {
    if (isComplexId(id)) return complexInspect(this.complex, id);
    if (id.startsWith("ship-")) return shipInspect(this.ships, id);
    const coordinates = /^decor-(-?\d+)-(-?\d+)$/.exec(id);
    if (coordinates) {
      const x = Number(coordinates[1]),
        y = Number(coordinates[2]);
      const pos = { x, y, space: "outside" };
      if (!this.visible(pos)) return;
      const plant = this.world.decoration(x, y);
      if (!plant || plant.id !== id || plant.sprite === "rock") return;
      const worked = isWorkedGround(plant.sprite);
      const puddled = !!this.state.tiles?.[tileKey(x, y)]?.puddled;
      const farmer = puddled && this.riceBedFarmer(x, y);
      const ready = farmer && !farmer.mount && farmer.plough?.sown === undefined;
      const planting = ready && this.world.pack.setting && cropStage("rice", seasonAt(this.world.pack.setting.season, this.state.clock) as Season, this.world.pack.setting.lat) === "sown";
      const species = worked
        ? undefined
        : this.plantSpecies(plant.sprite, x, y);
      const below = plant.solid && !worked ? this.underground(x, y) : undefined;
      const name = worked
        ? plantName(plant.sprite).replace(/^./, (c) => c.toUpperCase())
        : (species?.common ?? (below ? treeLabel(below.tree, plant.sprite) : treeName(plant.sprite)));
      return {
        id,
        pos,
        name,
        latin: species?.latin ?? below?.latin,
        sprite: plant.sprite,
        kind: "vegetation",
        description: puddled ? (ready ? "The buffalo has finished. This soft mud can take rice seedlings in the planting season." : "The buffalo is mixing the submerged soil. The bund holds the water in.") : worked
          ? "Ground you have worked."
          : below
            ? undergroundLine(below)
            : plant.solid
            ? "A tree growing in the surrounding landscape."
            : "Low vegetation growing in the surrounding landscape.",
        underground: below,
        affordances: planting ? [{ label: "Transplant rice seedlings", command: { type: "interact", action: "sow-strip", target: id }, enabled: distance(this.state.player.pos, pos) <= 1.5 && this.state.player.pos.space === "outside" }] : [],
      };
    }
    const bloom = /^bloom-(-?\d+)-(-?\d+)$/.exec(id);
    if (bloom) {
      const pos = {
        x: Number(bloom[1]),
        y: Number(bloom[2]),
        space: "outside",
      };
      if (!this.visible(pos)) return;
      const plant = this.world.decoration(pos.x, pos.y);
      const species =
        !plant || isGrassTuft(plant.sprite)
          ? this.bloomSpecies(pos.x, pos.y)
          : undefined;
      if (!species) return;
      return {
        id,
        pos,
        name: species.common,
        latin: species.latin,
        kind: "vegetation",
        description: "Wildflowers growing in the surrounding landscape.",
        affordances: [],
      };
    }

    const planted = /^crop-(-?\d+)-(-?\d+)$/.exec(id);
    if (planted) {
      const pos = {
        x: Number(planted[1]),
        y: Number(planted[2]),
        space: "outside",
      };
      const field = this.visible(pos)
        ? this.world.topography?.(pos.x, pos.y)?.field
        : undefined;
      const sown = field && crops[field.crop];
      const side = this.sideJob();
      if (!sown || (!pickable(sown) && side?.id !== id)) return;
      const mine = this.worksFor(field.owner);
      const picked = this.pickedNow(this.state.tiles?.[tileKey(pos.x, pos.y)]);
      const near = distance(this.state.player.pos, pos) <= 1.5;
      const plant = this.cropPlant(sown, pos.y);
      const what = plant.name.toLowerCase();
      const enabled = near && field.stage === "ripe" && !picked;
      return {
        id,
        pos,
        name: plant.name,
        latin: plant.latin,
        kind: "vegetation",
        claim: field.owner && !mine ? "owned" : undefined,
        description: field.garden
          ? "Planted in a kitchen garden beside the houses."
          : "Growing in a worked field.",
        affordances: [
          ...(side && side.id === id
            ? [{
                label: side.task,
                command: { type: "interact" as const, target: id, action: "tend-plot" as const },
                enabled: near && !side.done,
                reason: side.done ? "Done for today" : near ? undefined : "Walk closer to reach it",
              }]
            : []),
          {
            label: mine
              ? `Harvest the ${what}`
              : `Take the ${what} without asking`,
            command: { type: "interact", target: id, action: "harvest" },
            enabled,
            reason: enabled
              ? undefined
              : picked
                ? "This plant has been picked"
                : field.stage !== "ripe"
                  ? `Not ready: the ${what} is ${STAGE_WORD[field.stage]}`
                  : "Walk closer to reach it",
          },
        ],
      };
    }
    // Wild animals are hovered and selected by their group: a herd on the
    // move has no standing identity beyond its species.
    const herd = this.state.fauna?.find((g) => g.id === id);
    if (herd) {
      const near = herd.members.reduce((best, m) =>
        distance(this.state.player.pos, { ...m, space: "outside" }) <
        distance(this.state.player.pos, { ...best, space: "outside" })
          ? m
          : best,
      );
      const at = { x: near.x, y: near.y, space: "outside" };
      if (!this.visible(at)) return;
      const profile = faunaProfile(herd.speciesId);
      return {
        id,
        pos: at,
        name: faunaName(herd, near).replace(/^./, (c) => c.toUpperCase()),
        latin: profile?.latin,
        kind: "animal",
        description:
          herd.members.length > 1
            ? `One of a ${
                profile?.social === "flock"
                  ? "flock"
                  : profile?.social === "pack"
                    ? "pack"
                    : "herd"
              } of ${herd.members.length}.`
            : "A wild animal going about its own business.",
        affordances: [],
      };
    }
    const actor = this.state.actors.find((a) => a.id === id);
    const object = this.state.objects.find((o) => o.id === id);
    if (object?.depleted && propDefs[object.prop ?? ""]?.act?.vanishes) return;
    const place = this.world.place(id);
    const mounted = actor?.mount && this.world.vehicle?.(actor.mount.vehicle);
    const onCart = mounted && mounted.team && !mounted.rowLength ? vehicleAt(mounted, this.cartClock(mounted.id, this.state.clock)) : undefined;
    const crew = onCart && (mounted && mounted.crew[0] === id && this.state.player.drivingCart?.vehicle === mounted.id ? besideTeam(onCart) : onCart);
    const pos =
      (crew ? { x: crew.x, y: crew.y, space: "outside" } : undefined) ?? actor?.pos ??
      (object?.carriedBy === "player" ? this.state.player.pos : object?.pos) ??
      (place ? { ...place.entrance, space: "outside" } : undefined);
    if (!pos || (!place && !this.visible(pos))) return;
    const close = near || distance(this.state.player.pos, object?.size ? nearestCell(object, this.state.player.pos) : pos) <= 2.5;
    const affordances: Affordance[] = [];
    const add = (
      label: string,
      command: PlayerCommand,
      enabled = close,
      reason = "Walk closer to interact",
    ) =>
      affordances.push({
        label,
        command,
        enabled,
        reason: enabled ? undefined : reason,
      });
    const interact = (
      action: Extract<PlayerCommand, { type: "interact" }>["action"],
      label: string,
      enabled = close,
      reason?: string,
    ) => add(label, { type: "interact", target: id, action }, enabled, reason);
    const reachable = this.climbable();
    if (reachable?.id === id) interact("climb", `Climb ${reachable.label}`);
    const host = this.hostAction(id);
    if (host) interact("host", host.label, host.enabled, host.reason);
    const use = object && !object.carriedBy ? this.usable(id, near) : undefined;
    if (use) {
      const at = nearestCell(object!, this.state.player.pos);
      interact("use-prop", use.label, near || Math.max(Math.abs(at.x - this.state.player.pos.x), Math.abs(at.y - this.state.player.pos.y)) <= 1, "Walk closer");
    }
    if (actor && actor.pos.space === this.state.player.pos.space && actor.pos.space !== "outside" &&
      worshipAct(this.interiorOf(actor.pos.space)?.observance,actor.activity,this.state.clock)) {
      const join = this.worshipAction();
      if (join && (!join.person || join.person === actor)) add(join.label,join.command,true);
    }
    if (this.state.player.perch?.on === id)
      interact("descend", "Climb down", true);
    if (actor) {
      if (actor.kind === "human") {
        const cart = actor.mount?.place === 0 && mounted;
        if (cart && cart.team && !cart.rowLength) {
          const p = this.state.player, drive = p.drivingCart;
          const rolling = vehicleAt(cart, this.cartClock(cart.id, this.state.clock)).moving && drive?.haltedAt === undefined;
          if (drive?.vehicle === cart.id) {
            const end = cart.path[cart.path.length - 1], at = vehicleAt(cart, this.cartClock(cart.id, this.state.clock));
            if (cart.farmOwner && !rolling && !actor.freight?.grain && at.x === end.x && at.y === end.y)
              interact("load-cart", "Load grain from the farm", true);
            if (cart.farmOwner && !rolling && actor.freight?.grain && at.x === cart.path[0].x && at.y === cart.path[0].y)
              interact("unload-cart", "Deliver the grain", true);
            if (rolling) interact("halt-cart", "Halt the cart", true);
            else {
              interact("walk-on", "Walk on", true);
              interact("return-reins", "Hand back the reins and step down", true);
            }
          } else if (!drive && !p.guidingPlough && !p.perch && !p.afloat)
            interact("take-reins", "Take the reins", close && !rolling, rolling ? "Wait for the cart to stop" : "Walk closer");
        }
        if (actor.plough && !actor.mount && actor.plough.sown === undefined) {
          const v = this.world.vehicle?.(actor.plough.vehicle), setting = this.world.pack.setting;
          if (v?.seedCrop && actor.plough.step === v.path.length - 1 && (v.seedCrop !== "rice" || (pos.space === "outside" && distance(pos, { ...v.path[v.path.length - 1], space: "outside" }) <= 2)) && setting && cropStage(v.seedCrop, seasonAt(setting.season, this.state.clock) as Season, setting.lat) === "sown")
            interact("sow-strip", v.seedCrop === "rice" ? "Transplant rice seedlings into the puddled bed" : `Sow the worked strip with ${crops[v.seedCrop].label.toLowerCase()}`, close && (this.state.economy?.stock[actor.householdId ?? ""]?.grain ?? 0) >= 1, "The farm needs seed grain");
        }
        if (actor.plough && actor.mount && !this.state.player.drivingCart) {
          const team = this.ploughStock(actor);
          const buffalo = team?.speciesId === "water-buffalo";
          if (team?.members.length === (buffalo ? 1 : 2)) {
            if (team.hitch) interact("guide-plough", this.state.player.guidingPlough === id ? "Hand back the plough" : "Take the plough handles");
            interact("yoke", `${team.hitch ? "Unyoke" : "Yoke"} the ${buffalo ? "buffalo" : "oxen"}`,
              close && (Boolean(team.hitch) || distance(team.pos, pos) <= 6), "Bring the team close to the plough");
          }
        }
        interact("talk", "Talk");
        const offer = actor.underground && folkOffer(this.folk, actor);
        if (offer) interact(this.state.voyage ? "ship" : "complex", offer.label, close && offer.enabled, close ? offer.reason : "Walk closer");
        for (const o of this.careOptions(actor.id).filter((o) => o.fits))
          add(o.label, o.command, !o.unavailable, o.unavailable);
        if (this.state.manifest.survival) interact("strike", "Strike (may provoke a fight)", distance(this.state.player.pos, pos) <= 1.5, "Move within arm’s reach");
        const plot = this.state.plot;
        if (plot && !plot.ended && plot.cast[plotTemplate(plot)?.payee ?? "creditor"] === id && (plot.owed ?? 0) > 0)
          interact("pay", "Pay", close && this.payable().length > 0,
            close ? "You have nothing they will take" : undefined);
        interact(
          "follow",
          "Ask to accompany",
          close && actor.trust >= 0,
          actor.trust < 0 ? "They decline your company" : "Walk closer",
        );
      } else if (actor.kind === "lizard")
        interact("capture", "Attempt capture");
      else interact("herd", "Guide toward the enclosure");
      const brief =
        actor.kind === "human"
          ? personBrief(
              actor,
              (other) =>
                [this.state.player, ...this.state.actors].find(
                  (a) => a.id === other,
                )?.name,
              (item) => this.items[item]?.name.toLowerCase(),
              actor.held
                ? this.object(actor.held)?.name.toLowerCase()
                : undefined,
            )
          : undefined;
      return {
        id,
        name: actor.name,
        brief,
        description: actor.freight?.grain ? `The cart carries ${actor.freight.grain} measures of grain for the market.` : brief
          ? `${briefText(brief)}${observedIllnesses(this.state, actor.id, this.world.pack.setting).map((a) => ` Symptoms: ${a.name}; ${a.trend ?? "ongoing"}.`).join("")}${npcDanger(actor, this.state.clock) !== "none" ? ` Danger: ${npcDanger(actor, this.state.clock)}.` : ""}`
          : `${actor.activity}. ${actor.owner ? "Part of a household’s flock." : "Moving through the landscape."}`,
        kind: actor.kind,
        pos,
        affordances,
      };
    }
    if (place) {
      const door = this.doorOf(place.id);
      const verdict = this.doorVerdict(place, "player");
      if (!roofless(place)) interact(
        "enter",
        place.entranceLabel,
        close && !!door?.open,
        door?.open
          ? "Walk to the entrance"
          : verdict === "barred"
            ? "The door is shut against you"
            : "Open the door first",
      );
      const home = this.state.households?.find(
        (h) => h.residence === place.id,
      );
      const resident = (who: string) =>
        [this.state.player, ...this.state.actors].find((a) => a.id === who);
      const brief = placeBrief(
        place,
        this.state.manifest.setting?.year ?? 0,
        resident(place.owner),
        (home?.members ?? []).map(resident).filter((a): a is Actor => !!a),
        home,
        (id, sellerId) => {
          const supplier = this.household(id);
          const head = sellerId ?? supplier?.members[0];
          const actor = head && supplier?.members.includes(head) ? resident(head) : undefined;
          return actor && !actor.dead ? actor : undefined;
        },
        home && this.state.economy?.short[home.id],
        home ? this.keptBy(home.members) : [],
        home && !home.members.includes(this.state.player.id) ? houseTalk(this.state, home, (this.conditions ??= householdConditions(this.state)).get(home.id)) : undefined,
      );
      return {
        id,
        name: place.name,
        brief,
        description: brief ? briefText(brief) : place.description,
        kind: "building",
        pos,
        claim: place.claim,
        affordances,
      };
    }
    if (!object) return;
    if(object.motor) {
      const aboard=this.state.player.drivingVehicle===id;
      interact(aboard ? "leave-vehicle" : "drive-vehicle",aboard ? (object.car ? "Get out" : "Step out of the cab") : object.car ? "Drive it" : "Drive the truck",
        aboard ? !!this.cabExit(object) : this.vehicleCab(object),object.car ? "Walk up to the car" : "Walk up to an unattended cab");
    } else if (object.car) {
      const breaker = this.carBreaker(object);
      interact("drive-vehicle", breaker ? `Smash the window with the ${breaker}` : "Drive it", this.carDoor(object) && breaker !== null, breaker === null ? "Locked: hold something heavy" : "Walk up to the car");
    }
    if (object.prop) {
      const def = propDefs[object.prop];
      return {
        id,
        name: object.broken
          ? `Broken ${object.name.toLowerCase()}`
          : object.name,
        pos,
        kind: object.kind,
        claim: object.claim,
        description: [
          object.broken
            ? "Broken remains; spilled contents can be recovered."
            : object.open && def?.act?.clears && !object.depleted
              ? "You have already been through this."
              : (object.description ??
                about[object.prop] ??
                (def?.drink ? "A place to get water." : def?.name ?? "")),
          !object.broken && def?.container
            ? object.open
              ? "It is open."
              : "Look inside to see what it holds."
            : "",
          object.curing ? (object.curing.fish ? `${object.curing.count} ${this.item(object.curing.fish)!.name.toLowerCase()} on the rack. ${this.state.clock>=object.curing.ready! ? "Ready to take down." : `Ready in ${Math.ceil((object.curing.ready!-this.state.clock)/60)} minutes.`}` : `Empty rack. Salt left in the tub: ${object.inventory.salt??0}.`) : "",
          object.prop==="grainHoist" ? `The warehouse holds ${object.inventory.grain??0} sacks of grain and ${object.inventory.pepper??0} measures of pepper.` : "",
          object.shopSupply ? `${object.inventory[object.shopSupply.item]??0} ${object.shopSupply.item==="bread" ? "loaves" : "measures of pepper"} on the counter. The shop opens from six in the morning to six in the evening.` : "",
          object.prop==="clothCounter" ? `Tied bales: ${object.inventory.cloth??0}. Bolts on sale: ${object.inventory["cloth-bolt"]??0}. Open from six in the morning to six in the evening.` : "",
          !object.broken && def?.act?.room === "radio"
            ? (object.open ? "It is playing." : "It is switched off.")
            : !object.broken && def?.act?.room === "light"
              ? (object.open ? "It is lit." : "It is out.")
              : !object.broken && def?.act?.room === "fire"
                ? (object.prop === "room-cooker" ? (object.open ? "A ring is on." : "It is off.") : object.open ? "A fire burns inside." : "The ashes are banked cold.")
                : !object.broken && def?.act?.room === "window" && hasShutters(this.interiorOf(object.pos.space))
                  ? (object.open ? "The shutters stand open." : "The shutters are closed.")
                  : !object.broken && def?.act?.room === "wheel" && object.open
                    ? "The wheel is spinning."
                    : !object.broken && def?.act?.room === "cat"
                      ? (object.open ? "It is awake, watching the room." : "It is curled up asleep.")
                      : !object.broken && def?.act?.room === "terrarium"
                        ? (object.open ? "Its brass heat lamp is switched on, warming a small basking frog." : "Its heat lamp is switched off.")
                        : !object.broken && def?.act?.room === "birdcage"
                          ? (object.open ? "The songbird is chirping cheerfully on its perch." : "The songbird hops quietly along its perch.")
                          : "",
          object.carriedBy ? "You are holding it." : "",
          object.prop === "graveMound" && !object.broken ? this.graveLine(object) : "",
          this.belongsTo(object.owner),
        ]
          .filter(Boolean)
          .join(" "),
        affordances: [
          ...affordances.filter(a => a.command.type === "interact" && (a.command.action === "host" || a.command.action === "use-prop" && use?.use !== "attend")),
          ...propAffordances(this.state, object, close, def?.act ? roomPropVerb(object, def, this.interiorOf(object.pos.space), this.world.pack.year) : undefined),
          ...this.workAt(object, close),
          ...(this.state.households?.some(
            (h) => h.storeId === object.id && h.members.includes("player"),
          )
            ? [
                {
                  label: "Contribute supplies",
                  command: {
                    type: "interact" as const,
                    target: object.id,
                    action: "store" as const,
                  },
                  enabled: close,
                  reason: close ? undefined : "Walk closer",
                },
              ]
            : []),
          ...(this.state.player.memories.some((m) =>
            m.startsWith(`theft:${id}:`),
          )
            ? [
                {
                  label: "Return what you took",
                  command: {
                    type: "interact" as const,
                    target: id,
                    action: "return" as const,
                  },
                  enabled: close,
                },
              ]
            : []),
        ],
        inventory: object.open ? copy(object.inventory) : undefined,
      };
    }

    if (object.kind === "item")
      interact(
        "pickup",
        this.state.player.heldItem ? "Swap for this" : "Pick up",
      );
    if (object.kind === "gate")
      interact(
        object.open ? "close" : "open",
        object.open ? "Close gate" : "Open gate",
      );
    if (object.kind === "door") {
      const place = object.placeId
        ? this.world.place(object.placeId)
        : undefined;
      const verdict = place ? this.doorVerdict(place, "player") : "open";
      if (object.broken) interact("close", "Close the door", false, "It hangs off its hinges");
      else if (object.open) interact("close", "Close the door");
      else if (verdict === "open") interact("open", "Open the door");
      // A door that will not open can still be knocked on. Whether anything
      // answers is the knock's business, not the prompt's.
      else interact("knock", "Knock and wait");
    }
    if (object.passage) {
      const fare = object.passage.back || (this.state.player.inventory["ferry-ticket"] ?? 0) > 0;
      interact("passage", object.passage.back ? "Take the free return ferry" : "Board with a ferry ticket",
        close && !this.state.player.afloat && fare, !fare ? "Buy a ticket at the booth" : "Walk to the boarding gate");
    }
    if(object.vessel) {
      const p=this.state.player, dock=this.world.anchorage?.(object.vessel.site);
      if(p.boat===object.id && dock){
        const nearShore=Math.hypot(object.pos.x-dock.shore.x,object.pos.y-dock.shore.y)<=3;
        if(nearShore) interact("launch","Tie up and step ashore",true);
        if(object.vessel.form==="lighter"){
          const trader=this.object(object.vessel.site+"-merchant");
          const good=dock.cargo;
          if(nearShore && object.inventory[good])interact("unload",good==="grain" ? "Land the grain sacks" : "Land the cloth bales",true);
          else if(trader && distance(object.pos,trader.pos)<=6 && (trader.inventory[good]??0)>0 && (object.inventory[good]??0)<3)
            interact("unload",`Load ${good} from the ${trader.sprite.startsWith("harbor-fluyt-") ? "fluyt" : "dhow"}`,true);
        }
      } else if(this.atBoat(object)) interact("launch","Take the tiller of the "+object.name.toLowerCase(),true);
    }
    if(object.lighterage) interact("unload",object.lighterage.cargo==="grain" ? "Carry a sack to the grain warehouse" : "Take a bale to the shore store",close && !this.state.player.deliveryLoad && (object.inventory[object.lighterage.cargo]??0)>0,
      this.state.player.deliveryLoad ? "Deliver the load you are carrying" : "Wait for the lighter to land its cargo");
    if(object.freight?.boxes)interact("unload","Read the vessel manifest",close,"Walk to the manifest desk");
    else if(object.freight)interact("unload","Work the cargo sling",close && (object.inventory.grain??0)>0,"Waiting for the next consignment");
    const boat = this.ownBoat(object);
    if (boat) {
      const p = this.state.player;
      interact("launch", "Take the boat out", this.atBoat(object) && !object.away && !p.afloat,
        object.away ? "It is out on the water" : p.afloat ? "You are already afloat" : "Walk down to the water's edge");
    }
    if (object.cycle && !object.carriedBy) {
      const p = this.state.player;
      const why = p.riding ? "You are already riding." : object.pos.space !== p.pos.space ? "It is outside." : heldObject(this.state) ? "Put down what you are carrying first." : undefined;
      const reach = near || Math.max(Math.abs(object.pos.x - p.pos.x), Math.abs(object.pos.y - p.pos.y)) <= 1;
      const ride = (label: string, action: "mount-cycle" | "buy-cycle") =>
        interact(action, label, !why && reach, why ?? "Walk closer");
      ride(object.tipped ? "Pick it up and ride" : "Ride it", "mount-cycle");
      const setting = this.world.pack.setting;
      if (object.price && object.owner !== "player")
        ride(`Buy it (${setting ? amountIn(setting, object.price, true) : `${object.price} coin`})`, "buy-cycle");
    }
    if (object.kind === "well") interact("drink", "Drink and refill water");
    if (object.kind === "fire")
      interact("rest", "Warm yourself for 20 minutes");
    if (object.kind === "bed") {
      interact("attend", "Lie down");
      interact("rest", "Rest for 20 minutes");
      interact("sleep", "Sleep until morning");
    }
    if (object.kind === "tree") {
      const gathering = this.state.workday?.patch === id && this.gathering();
      if (gathering && !gathering.home && !gathering.choosing) interact("gather-work",gathering.verb,gathering.here,"Walk up to the patch");
      else interact(
        "harvest",
        object.resource
          ? `Gather ${this.items[object.resource.item].name.toLowerCase()}`
          : "Gather fallen branches",
        close && !object.depleted,
        object.depleted ? "Already gathered" : "Walk closer",
      );
    }
    if (object.kind === "crop")
      interact(
        "harvest",
        "Gather grain",
        close && !object.depleted,
        object.depleted ? "Already gathered" : "Walk closer",
      );
    if (object.kind === "container" && !object.depleted)
      interact(
        "take",
        object.owner && object.owner !== "player"
          ? "Take without permission"
          : "Take",
      );
    if (
      object.kind === "container" &&
      this.state.player.memories.some((m) => m.startsWith(`theft:${id}:`))
    )
      interact("return", "Return what you took");
    if (object.kind === "exit") interact("exit", "Return outside");
    return {
      id,
      name: object.name,
      description: object.resource
        ? `${object.name}. ${object.depleted ? "Currently depleted or out of season." : `${object.inventory[object.resource.item] ?? 0} available.`} Harvest season: ${object.resource.seasons.join(", ")}.`
        : object.vessel
          ? `${object.description} ${object.inventory.cloth ? `${object.inventory.cloth} cloth bale${object.inventory.cloth===1 ? "" : "s"} aboard.` : "The hold is empty."}`
          : object.motor
          ? [object.description, object.inventory["steel-coil"] ? `The truck carries ${object.inventory["steel-coil"]} steel coil${object.inventory["steel-coil"]===1 ? "" : "s"}.` : object.inventory.grain ? `The truck carries ${object.inventory.grain} ${object.inventory.grain===1 ? "sack" : "sacks"} of grain.` : "The freight body is empty."].join(" ")
          : object.cycle
          ? [cycleDescription(object.cycle, object.tipped), this.belongsTo(object.owner)].filter(Boolean).join(" ")
          : object.description
          ? object.description
          : object.kind === "tree"
            ? object.depleted
              ? "The fallen wood has been gathered. The tree remains."
              : "A little shade. Dry branches lie beneath the canopy."
            : object.depleted
              ? "The container or plot has been emptied."
              : object.kind === "door"
                ? object.open
                  ? "The door stands open."
                  : "The door is shut."
                : object.kind === "gate"
                  ? object.open
                    ? "The gate stands open."
                    : "The gate keeps animals inside."
                  : object.owner
                    ? "These possessions belong to a household. Access does not grant ownership."
                    : "A shared resource in the settlement.",
      kind: object.kind,
      pos,
      claim: object.claim,
      affordances,
      inventory: object.owner || object.cycle ? undefined : copy(object.inventory),
    };
  }
  act(request: CommandRequest): CommandResult {
    const action = this.actionSteps(request);
    let step = action.next();
    while (!step.done) step = action.next();
    return step.value;
  }
  async actSliced(request: CommandRequest, nextFrame: () => Promise<void>): Promise<CommandResult> {
    const action = this.actionSteps(request);
    const frameBudget = 8;
    let deadline = performance.now() + frameBudget;
    try {
      for (let step = action.next(); ; step = action.next()) {
        if (step.done) return step.value;
        if (performance.now() >= deadline) {
          await nextFrame();
          deadline = performance.now() + frameBudget;
        }
      }
    } catch (error) {
      action.throw(error);
      throw error;
    }
  }
  private *actionSteps(request: CommandRequest): Generator<void, CommandResult> {
    this.lastRoomSound = undefined;
    // A bad leg turns a run into a walk rather than refusing it, so autopilot keeps going.
    const c = request.command;
    if (c.type === "move" && c.run && !this.state.player.riding && !this.gait().run) request = { ...request, command: { ...c, run: false } };
    const payload = canonical(request.command);
    const prior = Object.hasOwn(this.state.receipts, request.actionId)
      ? this.state.receipts[request.actionId]
      : undefined;
    if (prior)
      return prior.payload === payload
        ? copy(prior.result)
        : {
            actionId: request.actionId,
            revision: this.state.revision,
            status: "rejected",
            elapsedSeconds: 0,
            events: [],
            reason: "That action ID was already used with another command.",
          };
    if (
      !/^[a-zA-Z0-9_-]{1,100}$/.test(request.actionId) ||
      ["__proto__", "constructor", "prototype"].includes(request.actionId)
    )
      return {
        actionId: request.actionId,
        revision: this.state.revision,
        status: "rejected",
        elapsedSeconds: 0,
        events: [],
        reason: "Invalid action ID.",
      };
    let result: CommandResult;
    if (request.expectedRevision !== this.state.revision) {
      result = {
        actionId: request.actionId,
        revision: this.state.revision,
        status: "rejected",
        elapsedSeconds: 0,
        events: [],
        reason:
          "The world has changed. Read the current view and try a new action.",
      };
    } else {
      const before = this.state.clock,
        lastEvent = this.state.events.at(-1)?.id ?? 0;
      // Time passing leaves you sitting; trying anything else gets you up.
      if (this.state.player.seated && !/^(wait|pass)$/.test(request.command.type)) this.standUp();
      const reason = this.validate(request.command);
      // An offer actually made and turned down shows on whoever turned it down.
      if (reason && (request.command.type === "trade" || request.command.type === "deal"))
        this.cue(
          request.command.target,
          /unresolved/.test(reason) ? "anger" : "refuse",
          this.state.player.pos,
        );
      if (reason)
        result = {
          actionId: request.actionId,
          revision: this.state.revision,
          status: "rejected",
          elapsedSeconds: 0,
          events: [],
          reason,
        };
      else {
        this.fixDay();
        this.returnHired();
        const command = request.command;
        const beforeFord = command.type === "choose" && command.card === FORD_CARD.id ? copy(this.state.player.pos) : undefined;
        yield* this.executeSteps(command);
        const move = command.type === "move" && this.state.encounter?.card !== FORD_CARD.id;
        const crossed = beforeFord && distance(beforeFord, this.state.player.pos) > 0;
        if (move || crossed) this.arrive();
        if ((move || crossed) || (command.type === "interact" && ["enter", "exit", "lift"].includes(command.action))) {
          this.confront(this.state.clock);
          this.marketCall();
        }
        if (move) this.gateToll(command.dx, command.dy);
        if (this.state.plot && !this.state.plot.ended && plotTemplate(this.state.plot)?.journal &&
            (move || crossed || (command.type === "interact" && (command.action === "enter" || command.action === "exit"))))
          this.runPlot();
        const held = heldObject(this.state);
        if (held) held.pos = copy(this.state.player.pos);
        this.state.revision++;
        this.state.log.push(copy(request));
        result = {
          actionId: request.actionId,
          revision: this.state.revision,
          status: "completed",
          elapsedSeconds: this.state.clock - before,
          events: copy(this.state.events.filter((e) => e.id > lastEvent)),
        };
      }
    }
    this.state.receipts[request.actionId] = { payload, result: copy(result) };
    this.onAct?.(request, result);
    return result;
  }
  validate(c: PlayerCommand): string | undefined {
    const p = this.state.player;
    if (c.type === "become") return p.dead && this.heirs().some((a) => a.id === c.heir) ? undefined : "There is no one to go on as.";
    if (p.dead) return `You are dead from ${p.dead}. Start a new world or load an earlier save.`;
    if ((p.stocked ?? 0) > this.state.clock && c.type !== "wait" && c.type !== "sleep" && !(c.type === "interact" && c.action === "talk"))
      return "You are serving your sentence.";
    if (this.state.encounter && !(c.type === "choose" && c.card === this.state.encounter.card)) return "Answer the encounter before doing anything else.";
    if (c.type === "interact" && c.action === "leave-vehicle") {
      const o = this.object(c.target);
      return p.drivingVehicle === c.target && o?.motor && this.cabExit(o)
        ? undefined
        : "There is no clear space beside the cab.";
    }
    if (p.drivingVehicle) {
      const o = this.object(p.drivingVehicle);
      if (c.type === "move" && o?.car && this.carFuel(o) <= 0) return "The tank is dry.";
      if (c.type === "move")
        return !c.jump && o?.motor && !this.driveBlocked(o, c.dx, c.dy, c.heading) ? undefined : o?.car ? "The car cannot pass there." : "The truck cannot pass there.";
      if (c.type === "interact" && (c.action === "car-horn" || c.action === "car-crash" || c.action === "car-fare" || c.action === "car-busted")) return undefined;
      if (c.type === "interact" && c.action === "car-fuel")
        return !o?.car ? "It does not take petrol from a pump." : !this.carPump(o) ? "Pull up to a pump." : (p.inventory.coin ?? 0) < this.fuelPrice(o) ? "You don't have the coin." : this.fuelPrice(o) ? undefined : "The tank is full.";
      if (c.type !== "pass" && c.type !== "wait" && c.type !== "choose") return o?.car ? "Get out of the car first." : "Step out of the cab first.";
    }
    const hurt = this.injuryNow()?.def.name ?? this.body().name;
    if (hurt && !p.riding) {
      const gait = this.gait();
      if (c.type === "move" && c.jump && !gait.climb) return `Not with ${hurt}.`;
      if (c.type === "interact" && ((c.action === "climb" && !gait.climb) || ((c.action === "mount-cycle" || c.action === "mount-animal") && !gait.ride)))
        return `Not with ${hurt}.`;
    }
    if (this.body().look === "wheelchair" && !p.riding) {
      if (c.type === "move" && !c.jump && !c.traverse && this.chairBank(p.pos, { x: p.pos.x + c.dx, y: p.pos.y + c.dy }))
        return "Too steep for the chair. Find a slope.";
      if (c.type === "move" && this.wallStep(c.dx, c.dy) === "up") return "The chair can't take the stairs.";
      if (c.type === "interact" && c.action === "lift" && this.towerLift()?.tower.style.lift.name === "Stairs")
        return "There is no lift here, only stairs, and the chair can't take them.";
    }
    if (c.type === "interact" && c.action === "drive-vehicle") {
      if (p.riding) return "Dismount first.";
      const o = this.object(c.target);
      if (o?.car) return !(o.motor ? this.vehicleCab(o) : this.carDoor(o)) ? "Walk up to the car." : this.carBreaker(o) === null ? "It's locked. Hold something heavy to break the window." : undefined;
      return o && this.vehicleCab(o) ? undefined : "Walk up to the cab while the driver is away.";
    }
    if (c.type === "interact" && (c.action === "mount-cycle" || c.action === "buy-cycle")) {
      if (p.riding) return "You are already riding.";
      const o = this.state.objects.find((x) => x.id === c.target && x.cycle && !x.carriedBy);
      if (!o || o.pos.space !== p.pos.space || p.pos.space !== "outside") return "There is nothing to ride here.";
      if (Math.max(Math.abs(o.pos.x - p.pos.x), Math.abs(o.pos.y - p.pos.y)) > 1) return "Move closer.";
      if (p.afloat || p.perch || p.mount || p.drivingVehicle || p.drivingCart) return "Get clear first.";
      if (heldObject(this.state)) return "Put down what you are carrying first.";
      if (c.action === "buy-cycle") {
        if (!o.price || o.owner === "player") return "It is not for sale.";
        if ((p.inventory.coin ?? 0) < o.price) return "You don't have the coin.";
      }
      return undefined;
    }
    if (c.type === "interact" && (c.action === "ring-bell" || c.action === "cycle-spill" || c.action === "cycle-trick")) {
      return p.riding?.cycle ? undefined : "You are not riding.";
    }
    if (c.type === "interact" && c.action === "cycle-service") {
      if (!p.riding?.cycle) return "Bring a cycle.";
      return this.nearbyHorseFixture("bike-pump") ? undefined : "There is no pump here.";
    }
    if (c.type === "interact" && c.action === "mount-animal") {
      if (p.riding) return "You are already mounted.";
      if (p.pos.space !== "outside") return "You cannot mount indoors.";
      if (p.afloat || p.perch || p.mount || p.drivingVehicle || p.drivingCart) return "Get clear first.";
      const found = this.resolveMountTarget(c.target);
      if (!found) return "Move closer to an animal you can ride.";
      if (!isRideableSpecies(found.g.speciesId)) return "That animal cannot carry a rider.";
      if (found.m.young) return "Too young to carry a rider.";
      if (found.g.hitch) return "It is still in harness.";
      if (Math.hypot(found.m.x - p.pos.x, found.m.y - p.pos.y) > 2.5) return "Move closer to mount it.";
      return undefined;
    }
    if (c.type === "interact" && c.action === "dismount-animal") {
      if (!p.riding) return "You are not riding.";
      return this.dismountMountCell() ? undefined : "There is no clear ground beside you to dismount.";
    }
    if (c.type === "interact" && (c.action === "spur-mount" || c.action === "calm-mount" || c.action === "rear-mount")) {
      if (c.action === "calm-mount" && p.riding?.cycle) return "You are not riding an animal.";
      if (c.action === "spur-mount" && p.riding?.cycle && !CYCLE_SPECS[p.riding.cycle.look.kind].motor && p.riding.stamina < SPUR_PERFECT_COST)
        return "Your legs have nothing left. Ease off for a moment.";
      return p.riding ? undefined : "You are not riding.";
    }
    if (c.type === "interact" && c.action === "feed-mount") {
      if (!p.riding || p.riding.cycle) return "You are not riding an animal.";
      return this.nearbyHorseFixture("trough") || this.nearbyHorseFixture("manger") || this.mountTreatAvailable()
        ? undefined
        : "You have nothing suitable to feed it.";
    }
    if (c.type === "interact" && c.action === "stable-service") {
      if (!this.nearbyStablekeeper()) return "There is no ostler or stablekeeper here.";
      if (p.riding?.cycle) return "They tend horses, not machines.";
      if (!p.riding) {
        if (p.pos.space !== "outside") return "Step outside to take a mount.";
        const setting = this.world.pack.setting;
        if (setting && !faunaAt(setting).some((f) => f.id === "horse" || f.id === "pony")) {
          return "There are no riding horses to hire here.";
        }
      }
      return undefined;
    }
    if (p.riding && c.type === "interact" && (c.action === "enter" || c.action === "climb" || c.action === "launch")) {
      return "Dismount first.";
    }
    if (p.drivingCart && (c.type === "move" || c.type === "interact" && c.action === "enter"))
      return "Halt the cart and hand back the reins to step down.";
    if(c.type==="exchange"){
      const f=this.exchangeFloor();
      return f ? orderProblem(f,c) : "Walk to the market counter or enter the exchange first.";
    }
    if (c.type === "gamble") {
      const kind = p.pos.space === "outside" ? undefined : venueOfClaim(this.world.place(p.pos.space)?.claim ?? "")?.kind;
      if (!tableGames.some((g) => g.id === c.game && g.kinds.includes(kind!)) && this.gameCircleHere()?.game.id !== c.game) return "There is no game here.";
      return -c.net > (p.inventory.coin ?? 0) ? "You can't lose more than you have." : undefined;
    }
    if (c.type === "deskwork") return !this.deskJob() ? "There is no desk work waiting." : c.right > c.of || c.of > 12 ? "That is not a score." : undefined;
    if (c.type === "craftwork") return !c.label.trim() ? "Nothing was worked." : undefined;
    if (c.type === "fish")
      return !this.fishingHere() ? "You are not at your fishing grounds."
        : c.caught.length > c.minutes * 3 + 6 ? "That is more fish than the time allows."
        : c.caught.some((f) => !(f.id.startsWith("fish-") || isFishingFind(f.id)) || !this.item(f.id)) ? "That is not a fish." : undefined;
    if (c.type === "care") {
      const option = this.careOptions(c.target).find((o) => o.treatment === c.treatment);
      return option ? option.unavailable : "That care option is unavailable in this world.";
    }
    if (this.state.manifest.survival && c.type === "move" && c.run && p.fatigue >= 95) return "You are too exhausted to run; walk or rest.";
    if (c.type === "interact" && c.action === "descend")
      return p.perch || this.onWall() ? undefined : "You are not up anything.";
    if (
      c.type === "interact" &&
      (c.action === "chop" ||
        c.action === "dig" ||
        c.action === "reap" ||
        c.action === "mine")
    )
      return this.toolProblem(c.action, c.target);
    if (c.type === "interact" && c.action === "heave")
      return this.heaveProblem(c.target);
    if (c.type === "interact" && c.action === "rob")
      return c.target === this.hiveInReach() ? undefined : "There is no hive within reach.";
    if (c.type === "interact" && c.action === "enter" && this.burningPlace(c.target))
      return "It is on fire.";
    if (c.type === "interact" && c.action === "talk") {
      const a = this.actorsById?.get(c.target);
      if (a && (a.shuns ?? 0) > this.state.clock) {
        this.cue(a.id, "refuse", this.state.player.pos);
        return `${a.name} turns their back on you and will not say a word.`;
      }
    }
    if (c.type === "interact" && c.action === "fill") return this.fillProblem(c.target);
    if (c.type === "interact" && (c.action === "gather-work" || c.action === "fieldwork" || c.action === "work" && this.tileAt(c.target))) {
      const here = this.workHere()?.command;
      if (here?.action !== c.action || here.target !== c.target)
        return c.action === "fieldwork" ? "Walk to the marked patch in the field." : "There is no work for you here.";
      return;
    }
    if (c.type === "choose") {
      const q = this.question(c.card);
      return q.gone ?? q.away ?? q.problem(c.choice);
    }
    if (c.type === "interact" && c.action === "douse") return this.douseProblem(c.target);
    if (c.type === "interact" && c.action === "snare") {
      const at = this.tileAt(c.target);
      if (p.heldItem !== "snare") return "Take a snare in hand first.";
      if (!at || p.pos.space !== "outside") return "Set it on open ground outside.";
      if (Math.max(Math.abs(at.x - p.pos.x), Math.abs(at.y - p.pos.y)) > 1) return "Stand next to the spot.";
      if (this.blocked(at.x, at.y, "outside") || this.state.objects.some((o) => o.pos.space === "outside" && o.pos.x === at.x && o.pos.y === at.y))
        return "There is no room for a snare there.";
    }
    if (c.type === "interact" && c.action === "light")
      return this.lightProblem(c.target);
    if (c.type === "interact" && c.action === "burn")
      return this.burnProblem(c.target);
    if (c.type === "interact" && c.action === "host") {
      const act = this.hostAction(c.target);
      return act?.enabled ? undefined : act?.reason ?? "There is nothing to do for the house there.";
    }
    if (c.type === "interact" && c.action === "use-prop")
      return this.usable(c.target)?.id === c.target ? undefined : "There is nothing here to use.";
    if (c.type === "interact" && c.action === "participate")
      return this.worshipAction()?.command.target === c.target ? undefined : "That activity is no longer within reach.";
    if (c.type === "interact" && c.action === "gather") {
      const at = this.tileAt(c.target);
      if (!at || !this.gatherable(at.x, at.y)) return "There is nothing here to gather.";
      return distance(p.pos, { ...at, space: p.pos.space }) <= 1.5 ? undefined : "Walk closer to reach it.";
    }
    if (c.type === "interact" && c.action === "lift") {
      const at = this.towerLift();
      return !at ? "There is no lift here." : !at.tower.floors[Number(c.target)] || Number(c.target) === at.n ? "The lift does not go there." : undefined;
    }
    if (c.type === "interact" && c.action === "climb") {
      if (p.perch) return `You are already up ${p.perch.label}.`;
      return this.climbable() ? undefined : "There is nothing here to climb.";
    }
    if (c.type === "shoot") {
      if (p.heldItem === "hawk") return undefined;
      const launcher = launchers[p.heldItem ?? ""];
      if (!launcher && p.heldItem !== "sling")
        return "Take a bow, a gun or a sling in hand first.";
      if (!this.ammo())
        return launcher ? `You have no ${this.items[launcher.ammo].name.toLowerCase()} left.` : "You have no stones to sling.";
      if (c.target.x === p.pos.x && c.target.y === p.pos.y)
        return "Aim away from yourself.";
      return undefined;
    }
    if (p.perch?.roof && c.type === "move" && !c.jump && !c.traverse)
      return this.roofStep(c.dx, c.dy) || (c.run && this.roofLeap(c.dx, c.dy)) ? undefined
        : c.run ? "Nothing to land on that way." : "That's the edge of the roof. Jump or climb down.";
    if (p.perch && (c.type === "move" || c.type === "throw"))
      return `Climb down from ${p.perch.label} first.`;
    if (c.type === "move" || c.type === "throw") {
      if (
        !Number.isInteger(c.dx) ||
        !Number.isInteger(c.dy) ||
        Math.max(Math.abs(c.dx), Math.abs(c.dy)) !== 1
      )
        return c.type === "throw"
          ? "Throw in one direction."
          : "Move one adjacent step.";
      if (c.type === "throw")
        return heldObject(this.state) || p.heldItem
          ? undefined
          : "You are not holding anything to throw.";
      // A stick or a spear goes with you; a crate does not.
      if (c.jump && heldObject(this.state) && !this.armed())
        return "Put down the held object before jumping.";
      if (c.jump && c.traverse) return "Choose one movement style.";
      if (p.riding && c.type === "move") {
        const mount = p.riding;
        if (mount.bucking) return "Hold on! Press F to steady your seat or E to bail off.";
        if (mount.stubbornUntil && this.state.clock < mount.stubbornUntil) {
          return `The ${mountLabel(mount)} plants its hooves and refuses to budge. Spur or pat it!`;
        }
        if ((c.jump || c.traverse) && mount.cycle && !CYCLE_SPECS[mount.cycle.look.kind].hop && !this.cycleRampAt(p.pos.x, p.pos.y))
          return `A ${cycleLabel(mount.cycle.look)} will not leave the ground.`;
        if (c.jump || c.traverse) {
          const leap = this.mountedLeap(p.pos, c.dx, c.dy, !!c.run);
          if (leap.kind === "blocked") return leap.reason;
          const landing = { x: p.pos.x + c.dx * leap.distance, y: p.pos.y + c.dy * leap.distance };
          const there = this.state.actors.find(
            (a) => a.pos.space === p.pos.space && a.pos.x === landing.x && a.pos.y === landing.y,
          );
          return there ? `${there.name} is standing there.` : undefined;
        }
        const nx = p.pos.x + c.dx, ny = p.pos.y + c.dy;
        if (this.offMap(nx, ny)) return "You cannot ride past the edge.";
        const spec = mountSpec(mount.speciesId, mount.form);
        const depth = this.world.topography ? waterDepthAt(this.world.topography, nx + 0.5, ny + 0.5) : 0;
        if (mount.cycle && depth > 0.3) return "The water is too deep to ride through.";
        if (depth > (spec?.amphibious ? 1.8 : 0.58)) return "The water is too deep for your mount.";
        if (this.blocked(nx, ny, "outside")) {
          // Heavy mounts (elephants, water buffalo) crash through low props.
          const blocking = this.state.objects.filter(
            (o) => o.pos.space === "outside" && o.pos.x === nx && o.pos.y === ny && !!o.prop && !!propDefs[o.prop]?.solid && !o.carriedBy && !o.broken,
          );
          if (spec?.heavy && blocking.length > 0 && blocking.every((o) => lowProp(o))) return undefined;
          return "The way is blocked.";
        }
        return undefined;
      }
      const vessel=c.type==="move" && p.boat ? this.object(p.boat)?.vessel : undefined;
      if(vessel && c.type==="move"){
        if(!this.playerCanCross(p.pos,{x:p.pos.x+c.dx,y:p.pos.y+c.dy})) return "The hull needs more clear water.";
        if(c.traverse || c.jump) return "Use the movement keys to steer.";
        return;
      }
      if (p.afloat && (c.traverse || c.jump)) return "Paddle or swim with the movement keys while afloat.";
      if (c.traverse || c.jump) {
        const leap = this.traversal(p.pos, c.dx, c.dy, c.jump, c.run);
        if (leap.kind === "blocked") return leap.reason;
        const landing = {
          x: p.pos.x + c.dx * leap.distance,
          y: p.pos.y + c.dy * leap.distance,
        };
        const there = this.state.actors.find(
          (a) =>
            a.pos.space === p.pos.space &&
            a.pos.x === landing.x &&
            a.pos.y === landing.y,
        );
        return there ? `${there.name} is standing there.` : undefined;
      }
      if (
        !p.afloat &&
        !this.canSwim() &&
        p.pos.space === "outside" &&
        this.world.topography &&
        waterDepthAt(
          this.world.topography,
          p.pos.x + c.dx + 0.5,
          p.pos.y + c.dy + 0.5,
        ) > MAX_WADING_DEPTH
      )
        return "Too deep to wade — find a shallower crossing or a bridge.";
      if (this.wallStep(c.dx, c.dy) === "drop")
        return "It is a long drop from the wall. Jump, or go down by the stairs.";
      if (p.pos.space === "outside" && !this.onWall() && this.gateShut(p.pos.x + c.dx, p.pos.y + c.dy))
        return "The town gate is shut for the night. It opens at first light.";
      if (this.muckAhead(c) || this.runningCollision(c) || this.sidestep(c)) return;
      if (!(c.dx && c.dy) && p.pos.space === "outside" && this.treeFind(p.pos.x + c.dx, p.pos.y + c.dy)) return;
      const push = this.shovePlan(c.dx, c.dy);
      const toppling = this.toppleTarget(c.dx, c.dy, c.run);
      if (!toppling && push && "refused" in push) return push.reason;
      if (
        (p.pos.space === "outside" &&
          this.world.canCross &&
          !this.playerCanCross(p.pos, {
            x: p.pos.x + c.dx,
            y: p.pos.y + c.dy,
          })) ||
        (!push && !toppling &&
          this.playerBlocked(p.pos.x + c.dx, p.pos.y + c.dy) &&
          !["up", "along"].includes(this.wallStep(c.dx, c.dy) ?? "")) ||
        (c.dx !== 0 &&
          c.dy !== 0 &&
          (this.playerBlocked(p.pos.x + c.dx, p.pos.y) ||
            this.playerBlocked(p.pos.x, p.pos.y + c.dy)))
      )
        return "The way is blocked.";
      const occupant = this.state.actors.find(
        (a) =>
          a.pos.space === p.pos.space &&
          a.pos.x === p.pos.x + c.dx &&
          a.pos.y === p.pos.y + c.dy,
      );
      if (occupant) return;
      const beast = this.jostle(c.dx, c.dy);
      if (beast?.found.g.hitch && p.guidingPlough === beast.found.g.owner) return;
      if (beast && !beast.to && !beast.small && !beast.crossing)
        return `The ${beast.label.toLowerCase()} does not move for you.`;
      return;
    }
    if (c.type === "sleep")
      return Number.isInteger(c.seconds) &&
        c.seconds >= 600 &&
        c.seconds <= 24 * 3600
        ? undefined
        : "Sleep between 10 minutes and a full day.";
    if (c.type === "lodge") {
      const info = this.innInfo(c.place);
      if (!info || p.pos.space !== c.place) return "You need to be inside the inn to take a room.";
      if (this.burningPlace(c.place)) return "The building is on fire.";
      const cost = info.terms.roomCost + (c.meal ? info.terms.mealCost : 0);
      if (cost > 0 && (p.inventory.coin ?? 0) < cost)
        return `You need ${cost} coin${cost === 1 ? "" : "s"}.`;
      return undefined;
    }
    if (c.type === "attend") {
      const g = this.state.plot && !this.state.plot.ended ? this.state.plot.gathering : undefined;
      if (!g || this.state.clock >= g.until) return "There is nothing to go to.";
      return p.afloat || p.perch || p.mount ? "Get down first." : undefined;
    }
    if (c.type === "tend") return this.tendNow() ? undefined : "There is nothing the baby needs.";
    if (c.type === "settle") return this.state.baby?.with === "player" && c.quality >= 0 && c.quality <= 1 ? undefined : "There is no baby to settle.";
    if (c.type === "wait" || c.type === "pass")
      return Number.isInteger(c.seconds) && c.seconds > 0 && c.seconds <= 3600
        ? undefined
        : "Wait between 1 and 3,600 seconds.";
    if (c.type === "use")
      return this.item(c.item)?.edible && (p.inventory[c.item] ?? 0) > 0
        ? undefined
        : "You cannot eat that item.";
    if (c.type === "wear")
      return this.item(c.item)?.wear && (p.inventory[c.item] ?? 0) > 0
        ? undefined
        : "You cannot wear that item.";
    if (c.type === "remove")
      return p.worn?.[c.slot]
        ? undefined
        : "There is nothing there to take off.";
    if (c.type === "snatched") return this.state.player.inventory[c.item] ? undefined : "There is nothing to take.";
    if (c.type === "narrate") return validateIntents(this, c.intents);
    if (c.type === "swing")
      return p.perch ? `Climb down from ${p.perch.label} first.` : undefined;
    if (c.type === "learn")
      return this.pendingPicks().some((pick) =>
        pick.options.includes(c.technique),
      )
        ? undefined
        : "That technique is not yours to choose yet.";
    if (c.type === "hold") {
      const def = this.item(c.item);
      if (!def) return "That is not something you can take in hand.";
      if ((p.inventory[c.item] ?? 0) < 1) return "You have none of those.";
      return p.held && !this.dropSpot()
        ? "There is no clear place to set down what you are holding."
        : undefined;
    }
    if (c.type === "stow") {
      if (!p.held && !p.heldItem) return "Your hands are already empty.";
      return p.held && !this.dropSpot()
        ? "There is no clear adjacent place to put it down."
        : undefined;
    }
    if (c.type === "drop") {
      if (!p.heldItem) return "You are holding nothing to set down.";
      return this.dropSpot()
        ? undefined
        : "There is no clear adjacent place to set it down.";
    }
    if (c.type === "interact" && c.action === "drop" && !this.dropSpot())
      return "There is no clear adjacent place to put it down.";
    const target = this.inspect(c.target);
    if (!target) return "That target is not visible.";
    if (c.type === "interact" && c.action === "talk" && this.confronting === c.target) {
      const witness = this.state.actors.find(a => a.id === c.target);
      if (witness && this.canAnswerWarning(witness)) return;
    }
    // A boat is boarded from the water's edge, not from beside its hull.
    const launch = c.type === "interact" && c.action === "launch" ? this.object(c.target) : undefined;
    const merchant = c.type==="deal" && this.state.actors.find(a=>a.id===c.target);
    const counter = merchant && merchant.stockroom && this.object(merchant.stockroom);
    const atCounter = counter && distance(p.pos,counter.pos)<=2.5;
    const objTarget = c.type === "interact" ? this.object(c.target) : undefined;
    const targetPos = objTarget?.size ? nearestCell(objTarget, p.pos) : target.pos;
    if (launch ? !this.atBoat(launch) : !atCounter && distance(p.pos, targetPos) > 2.5) return "Move closer first.";
    if (c.type === "give") {
      const a = this.state.actors.find((a) => a.id === c.target);
      if (!a || a.dead || a.kind !== "human") return "There is nobody there to take it.";
      if (p.heldItem !== c.item) return "You are not holding that.";
      return undefined;
    }
    if (c.type === "order") {
      const served = this.menuOf(c.target);
      if (!served) return "Nobody is serving here.";
      if (served.actor.trust < 0) return "They will not serve you.";
      if (distance(served.actor.pos, p.pos) > 3) return "Walk up to the counter to order.";
      const dishes = c.dishes.map((n) => served.menu.dishes.find((d) => d.name === n));
      if (dishes.some((d) => !d)) return "That is not on the menu.";
      if ((p.inventory.coin ?? 0) < coinsFor(served.menu, dishes as Dish[])) return "You cannot pay for that.";
      return;
    }
    if (c.type === "deal") {
      const shop = this.shopOf(c.target, true);
      if (!shop) return "You cannot trade with this target.";
      const a = shop.actor;
      if (a.trust < 0) return "They will not trade while the loss remains unresolved.";
      if (!atCounter && distance(a.pos, p.pos) > 3) return "Walk closer to trade.";
      const lines = [...Object.entries(c.give), ...Object.entries(c.take)];
      if (!lines.some(([, n]) => (n ?? 0) > 0) || lines.some(([id, n]) => !Number.isSafeInteger(n) || (n ?? 0) < 0 || !this.item(id)))
        return "Invalid quantities or items.";
      if (Object.entries(c.give).some(([id, n]) => (p.inventory[id] ?? 0) < (n ?? 0)))
        return "You do not have the offered goods.";
      if (Object.entries(c.take).some(([id, n]) => (id === "coin" ? shop.purse : (shop.stock[id] ?? 0)) < (n ?? 0)))
        return "They do not have that to give.";
      if (this.worth(c.give, "sell", a.id) < this.worth(c.take, "buy", a.id)) return "They decline those terms.";
      const gain = (inv: Inventory) => Object.entries(inv).reduce((n, [id, k]) => n + (id === "coin" || beastOf(id) ? 0 : k ?? 0), 0);
      const room = Object.entries(c.take).reduce((n, [id, k]) => n + (beastOf(id)?.load ?? 0) * (k ?? 0), 0);
      if (gain(c.take) > gain(c.give) && this.load() + gain(c.take) - gain(c.give) > this.capacity() + room)
        return "You can't carry that much. A pack animal would help.";
      return;
    }
    if (c.type === "trade") {
      const a = this.state.actors.find((a) => a.id === c.target);
      if (!a || a.kind !== "human") return "You cannot trade with this target.";
      if (a.trust < 0)
        return "They will not trade while the loss remains unresolved.";
      if (
        !Number.isSafeInteger(c.giveQuantity) ||
        !Number.isSafeInteger(c.takeQuantity) ||
        c.giveQuantity < 1 ||
        c.takeQuantity < 1 ||
        c.giveQuantity > 999 ||
        c.takeQuantity > 999 ||
        c.give === c.take
      )
        return "Invalid quantities or items.";
      const give = this.item(c.give),
        take = this.item(c.take);
      if (
        !give ||
        !take ||
        (p.inventory[c.give] ?? 0) < c.giveQuantity ||
        (a.inventory[c.take] ?? 0) < c.takeQuantity
      )
        return "One side does not have the offered goods.";
      if (
        give.value *
          c.giveQuantity *
          (1 +
            this.skillLevel("trade") * PER_LEVEL.tradeTerms +
            (this.knows("haggler") ? 0.15 : 0)) <
        take.value * c.takeQuantity
      )
        return "They decline those terms.";
      return;
    }
    const offered = target.affordances.find(
      (a) => a.command.type === "interact" && a.command.action === c.action && (c.action !== "salt-fish" || a.command.item === c.item),
    );
    if (!offered?.enabled)
      return offered?.reason ?? "That action is not available.";
  }
  private populatedDistrict = "";
  /** One line per intent from the last narrate command. */
  lastOutcomes: string[] = [];
  populateNearby(p = this.state.player.pos) {
    if (!this.world.activate) return;
    if (p.space !== "outside") return;
    this.world.focusRoutines?.(p.x, p.y, this.state.clock);
    const key = `${Math.floor(p.x / 128)},${Math.floor(p.y / 128)}`;
    if (key === this.populatedDistrict) return;
    this.populatedDistrict = key;
    this.world.activate(p.x, p.y);
    if (this.world.households)
      for (const h of this.world.households) {
        this.state.households ??= [];
        if (!this.state.households.some((old) => old.id === h.id))
          this.state.households.push(copy(h));
      }
    const ids = new Set(
      [...this.state.actors, ...this.state.objects].map((o) => o.id),
    );
    for (const actor of this.world.initialActors)
      if (!ids.has(actor.id) && actor.id !== this.world.outing?.actor)
        this.state.actors.push({
          ...copy(actor),
          lastUpdated: this.state.clock,
        });
    for (const object of this.world.initialObjects)
      if (!ids.has(object.id) && (!object.seasons || object.seasons.includes(this.objectSeason ?? ""))) {
        const next = copy(object);
        if (this.world.pack.setting?.environment)
          refreshResource(
            next,
            this.state.clock,
            seasonAt(this.world.pack.setting.season, this.state.clock),
          );
        this.state.objects.push(next);
      }
    clearDoorsteps(this.state.objects, this.world.places, (x, y) => this.world.blocked(x, y, "outside"));
    this.syncFauna();
  }
  /** Copies the animal groups near the player into the snapshot and drops the
   * ones left behind. Safe to call at any time: groups are matched by id, and
   * `world.fauna` only hands out a block it has not handed out before. */
  syncFauna() {
    if (!this.world.fauna) return;
    const p = this.state.player.pos;
    this.state.fauna ??= [];
    // Groups far behind the player are dropped and their block released, so
    // a long walk does not grow the save without bound; coming back spawns
    // the same animals from the same seed.
    const stale = new Set<string>();
    this.state.fauna = this.state.fauna.filter((g) => {
      if (
        Math.abs(g.pos.x - p.x) <= FAUNA_KEEP &&
        Math.abs(g.pos.y - p.y) <= FAUNA_KEEP
      )
        return true;
      if (g.market || g.hitch || g.draft || g.train || g.owner === "player") return true;
      const plotted = (g.maneater ?? g.stockRaid)?.plot;
      if (plotted) return plotted === this.state.plot?.id && !this.state.plot.ended;
      if (!g.gateId) stale.add(faunaBlockOf(g.home.x, g.home.y));
      return !!g.gateId;
    });
    for (const key of stale) this.world.forgetFauna?.(key);
    const known = new Set(this.state.fauna.map((g) => g.id));
    const unchangedTerrain = !Object.keys(this.state.tiles ?? {}).length && !Object.keys(this.state.places ?? {}).length;
    for (const g of this.world.fauna(p.x, p.y, unchangedTerrain))
      if (!known.has(g.id)) {
        known.add(g.id);
        this.state.fauna.push(copy(g));
        this.soil(g);
      }
    for (const g of this.state.fauna) this.enrol(g);
    // A herd at grass brings its herders with it: they join the world's list
    // as the herd is made, which is after that list was last read.
    const here = new Set(this.state.actors.map((a) => a.id));
    for (const actor of this.world.initialActors)
      if (actor.tends && !here.has(actor.id))
        this.state.actors.push({
          ...copy(actor),
          lastUpdated: this.state.clock,
        });
    this.syncWayfarers(this.state.clock);
  }
  /** Lets in whoever is coming down the road and drops whoever has gone on. */
  private syncWayfarers(clock: number) {
    this.state.actors = this.state.actors.filter((a) => !a.wayfarer || a.wayfarer.until > clock);
    if (!this.world.wayfarers) return;
    const leading = new Set(this.state.actors.map((a) => `${a.id}-train`));
    this.state.fauna = this.state.fauna?.filter((g) => !g.train || g.members.length || leading.has(g.id));
    const here = new Set(this.state.actors.map((a) => a.id));
    for (const actor of this.world.wayfarers(clock))
      if (!here.has(actor.id)) {
        this.state.actors.push({ ...copy(actor), lastUpdated: clock });
        const train = actor.wayfarer!.train;
        if (!train) continue;
        const g: FaunaGroup = {
          id: `${actor.id}-train`,
          speciesId: train.species,
          members: [],
          pos: { ...actor.pos },
          home: { ...actor.pos },
          homeRadius: 4,
          state: "wander",
          nextDecisionAt: 0,
          stride: 0,
          since: clock,
          train: true,
        };
        this.enrol(g);
        this.walkTrain(g, clock);
        (this.state.fauna ??= []).push(g);
      }
  }
  private trainJoined = new Map<string, number>();
  /** Pack animals keep to their own day on the road, and are gone at the
   * border with the people driving them. */
  private walkTrain(g: FaunaGroup, clock: number) {
    const side = !faunaProfile(g.speciesId)?.directions;
    const leader = this.state.actors.find((a) => `${a.id}-train` === g.id);
    const count = leader?.wayfarer?.train?.count ?? Math.max(0, ...g.members.map((m) => (m.n ?? 0) + 1));
    const was = new Map(g.members.map((m) => [m.n, m]));
    // How many have come on so far; one gone from the list after that was killed.
    let joined = this.trainJoined.get(g.id) ?? Math.max(0, ...g.members.map((m) => (m.n ?? 0) + 1));
    let moving = false;
    // A beast is on the map from when its own walk begins: waiting at the
    // road's end, the whole string stood in one cell.
    g.members = [];
    for (let n = 0; n < count; n++) {
      const day = this.world.itinerary?.(`${g.id}-${n}`);
      if (!day || clock / 60 < day.start || (n < joined && !was.has(n))) continue;
      joined = Math.max(joined, n + 1);
      const at = itineraryAt(day, clock);
      if (at.activity === "rest") continue;
      const m = was.get(n) ?? { x: 0, y: 0, direction: 1, n };
      m.x = Math.round(at.x);
      m.y = Math.round(at.y);
      moving ||= at.moving;
      // Side-view art has no north or south: it keeps the last way it faced.
      if (at.moving && !(side && at.direction % 2 === 0)) m.direction = at.direction as FaunaMember["direction"];
      g.members.push(m);
    }
    this.trainJoined.set(g.id, joined);
    if (g.members[0]) g.pos = { x: g.members[0].x, y: g.members[0].y, space: "outside" };
    g.state = moving ? "wander" : "graze";
  }
  /** A herder's day is the herd's: keep to a place beside it, move when it
   * moves, and sit up with it at night. They eat what they carry. */
  private tendHerd(a: Actor, clock: number) {
    const herd = this.state.fauna?.find((g) => g.id === a.tends!.herd);
    a.hunger = Math.min(a.hunger, 30);
    a.offRoutine = true;
    const hour = (clock / 3600) % 24;
    const label = herd ? herdNoun(herd.speciesId) : "herd";
    a.activity =
      hour < 5 || hour >= 20
        ? `Watching the ${label} by night`
        : herd && ["flee", "chase"].includes(herd.state)
          ? `Going after the ${label}`
          : `Minding the ${label}`;
    if (!herd?.members.length) return;
    // The middle of the animals as they stand, not where the herd began.
    const cx = herd.members.reduce((s, m) => s + m.x, 0) / herd.members.length,
      cy = herd.members.reduce((s, m) => s + m.y, 0) / herd.members.length;
    const centre = { x: cx, y: cy };
    const apart = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);
    const profile = faunaProfile(herd.speciesId);
    // One that has wandered off, or into someone's crop: the first herder
    // goes round beyond it and turns it back with the stick.
    const stray = a.tends!.seat % 3 === 0 && profile
      ? herd.members
          .filter((m) => apart(m, centre) > profile.cohesionRadius + 2 || standingCrop(this.world, m.x, m.y))
          .sort((m, n) => apart(n, centre) - apart(m, centre))[0]
      : undefined;
    let target: Point;
    if (stray) {
      const d = Math.max(1, apart(stray, centre));
      target = {
        x: Math.round(stray.x + ((stray.x - cx) / d) * 2),
        y: Math.round(stray.y + ((stray.y - cy) / d) * 2),
      };
      if (apart(a.pos, target) <= 2.5 && !(stray.shy && stray.shy.until > clock)) {
        stray.shy = { x: a.pos.x, y: a.pos.y, until: clock + 30 };
        this.cue(a.id, "wave", stray);
      }
    } else if (herd.target && herd.state === "wander") {
      // On the move the herders walk behind, spread across the line.
      const ahead = herd.route?.[0] ?? herd.target;
      const d = Math.max(1, apart(ahead, centre));
      const ux = (ahead.x - cx) / d,
        uy = (ahead.y - cy) / d,
        side = [0, -2, 2][a.tends!.seat % 3];
      target = {
        x: Math.round(cx - ux * 4 - uy * side),
        y: Math.round(cy - uy * 4 + ux * side),
      };
    } else {
      const [dx, dy] = (
        [
          [3, 1],
          [-3, 2],
          [1, -3],
        ] as const
      )[a.tends!.seat % 3];
      target = { x: Math.round(cx) + dx, y: Math.round(cy) + dy };
    }
    if (apart(a.pos, target) > (stray ? 1.5 : 2.5)) this.stepToward(a, { ...target, space: "outside" });
    else {
      const fx = cx - a.pos.x,
        fy = cy - a.pos.y;
      a.direction =
        Math.abs(fx) >= Math.abs(fy) ? (fx > 0 ? 1 : 3) : fy > 0 ? 2 : 0;
    }
  }
  /** Vitals for new arrivals, and the legends among them onto the register.
   * One already slain does not come back with its block. */
  private enrol(g: FaunaGroup) {
    if (g.members.every((m) => m.n !== undefined)) return;
    const seed = this.state.manifest.seed;
    const calves = g.members.every((m) => m.n === undefined) ? this.calvesFor(g) : [];
    ensureVitals(seed, g);
    for (const [calf, mother] of calves) calf.mother = mother.n;
    const legends = (this.state.legends ??= {});
    g.members = g.members.filter((m) => {
      if (!m.name) return true;
      const key = legendKey(g.id, m.n!);
      if (legends[key]?.slain !== undefined) return false;
      legends[key] ??= {
        name: m.name,
        species: g.speciesId,
        at: { x: g.home.x, y: g.home.y },
      };
      return true;
    });
  }
  /** Rain and wind as the animals feel them. */
  private faunaSky(clock: number) {
    const setting = this.world.pack.setting;
    const w = weatherAt(skySeed(this.state.manifest), setting?.climate ?? "temperate", setting?.season ?? "spring", clock);
    return { rain: foul(w.condition), wind: w.wind.angle, tempC: w.tempC };
  }
  /** Calves for a herd of big stock whose species has no young art of its
   * own: a quarter of the cows have one at foot, drawn small beside her.
   * In spring and summer a duck or goose flock may have a brood, which
   * follows her in a line. */
  private calvesFor(g: FaunaGroup) {
    const p = faunaProfile(g.speciesId);
    if (!p || g.draft || g.train || p.young) return [];
    const seed = this.state.manifest.seed;
    const out: [FaunaMember, FaunaMember][] = [];
    const season = this.world.pack.setting?.season;
    if (p.swims && p.social === "flock") {
      if ((season !== "spring" && season !== "summer") || random(seed, "brood", g.id) >= 0.5) return [];
      const n = 3 + Math.floor(random(seed, "brood-size", g.id) * 3);
      let ahead = g.members[0];
      for (let i = 1; i <= n; i++) {
        const at = { x: g.members[0].x - i, y: g.members[0].y };
        if (this.blocked(at.x, at.y, "outside") && !this.world.topography?.(at.x, at.y)?.waterDepth) break;
        const chick: FaunaMember = { ...at, direction: ahead.direction, young: true };
        g.members.push(chick);
        out.push([chick, ahead]);
        ahead = chick;
      }
      return out;
    }
    if (p.social !== "herd" || !p.art.graze || !(p.body?.[0] ?? 0)) return [];
    for (const [i, mother] of [...g.members].entries()) {
      if (out.length >= 2 || random(seed, "calf", g.id, i) >= 0.25) continue;
      const at = [[0, 1], [-2, 0], [2, 0], [-1, 1], [1, 1]]
        .map(([dx, dy]) => ({ x: mother.x + dx, y: mother.y + dy }))
        .find((c) => !this.blocked(c.x, c.y, "outside") && !g.members.some((m) => m.x === c.x && m.y === c.y));
      if (!at) continue;
      const calf: FaunaMember = { ...at, direction: mother.direction, young: true };
      g.members.push(calf);
      out.push([calf, mother]);
    }
    return out;
  }
  /** Plots: a predator come in from well off, by the player or `near`, to hunt
   * people (`maneater`) or the stock at `stockRaid.at`. Returns its group id. */
  loosePredator(speciesId: string, opts: { maneater?: FaunaGroup["maneater"]; stockRaid?: FaunaGroup["stockRaid"]; near?: Point }) {
    const profile = faunaProfile(speciesId);
    const from = opts.near ?? opts.stockRaid?.at ?? this.state.player.pos;
    if (!profile) return;
    const [lo, hi] = profile.groupSize;
    const count = opts.maneater ? 1 : Math.min(hi, lo + Math.floor(this.rng("loose-size") * 2));
    const angle = this.rng("loose-angle") * 2 * Math.PI;
    let entry: Point | undefined;
    for (let r = 30; r >= 10 && !entry; r -= 2) {
      const x = Math.round(from.x + Math.cos(angle) * r), y = Math.round(from.y + Math.sin(angle) * r);
      if (!this.blocked(x, y, "outside") && !this.faunaAt(x, y)) entry = { x, y };
    }
    if (!entry) return;
    const members: FaunaMember[] = [];
    for (let ring = 0; ring <= 3 && members.length < count; ring++)
      for (let dy = -ring; dy <= ring && members.length < count; dy++)
        for (let dx = -ring; dx <= ring && members.length < count; dx++) {
          const x = entry.x + dx, y = entry.y + dy;
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring || this.blocked(x, y, "outside") || this.faunaAt(x, y)) continue;
          members.push({ x, y, direction: from.x < x ? 3 : 1, ...(opts.maneater ? { tier: "strong" as const, name: opts.maneater.name } : {}) });
        }
    const clock = this.state.clock, pos = { ...entry, space: "outside" };
    const group: FaunaGroup = {
      id: `loose-${speciesId}-${clock}-${this.raidSerial++}`,
      speciesId, members, pos, home: { ...pos }, homeRadius: 24,
      state: "wander", nextDecisionAt: clock + 30, stride: 0, since: clock,
      ...(opts.maneater ? { maneater: opts.maneater } : {}),
      ...(opts.stockRaid ? { stockRaid: opts.stockRaid } : {}),
    };
    this.enrol(group);
    (this.state.fauna ??= []).push(group);
    this.state.revision++;
    return group.id;
  }
  /** What became of a loosed predator once the player has not killed it (that fires `beast:slain`). */
  predatorFate(id: string): "alive" | "took" | "repelled" | "gone" {
    const g = this.state.fauna?.find((o) => o.id === id);
    if (!g?.members.length) return "gone";
    return g.stockRaid?.took !== undefined ? "took" : g.stockRaid?.repelled !== undefined ? "repelled" : "alive";
  }
  /** Where the household keeps its animals: the herd's home, the pen gate, else the house. */
  keptPen(): Position {
    const s = this.state;
    const herd = s.fauna?.find((g) => g.owner === "player");
    const gate = s.objects.find((o) => o.kind === "gate" && o.owner === "player" && /-pen\d+-gate$/.test(o.id));
    return copy(herd?.home ?? gate?.pos ?? s.player.home);
  }
  private devSerial = 0;
  /** Dev panel: real, simulated animals in a ring round the player. */
  devSpawnFauna(speciesId: string, count: number, tier?: FaunaTier) {
    const profile = faunaProfile(speciesId);
    const at = this.state.player.pos;
    if (!profile || at.space !== "outside") return 0;
    const members: FaunaMember[] = [];
    for (let ring = 3; ring <= 9 && members.length < count; ring++)
      for (let dy = -ring; dy <= ring && members.length < count; dy++)
        for (let dx = -ring; dx <= ring && members.length < count; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
          if ((dx + dy) % 2) continue;
          const x = at.x + dx,
            y = at.y + dy;
          if (this.blocked(x, y, "outside") || this.faunaAt(x, y)) continue;
          members.push({ x, y, direction: dx < 0 ? 1 : 3, tier });
        }
    if (!members.length) return 0;
    const pos = { x: members[0].x, y: members[0].y, space: "outside" };
    while (
      this.state.fauna?.some((g) => g.id === `dev-fauna-${this.devSerial}`)
    )
      this.devSerial++;
    const group: FaunaGroup = {
      id: `dev-fauna-${this.devSerial++}`,
      speciesId,
      members,
      pos,
      home: { ...pos },
      homeRadius: 10,
      state: profile.art.idle ? "idle" : profile.art.perch ? "perch" : "rest",
      nextDecisionAt: this.state.clock + 30,
      stride: 0,
      since: this.state.clock,
    };
    this.enrol(group);
    (this.state.fauna ??= []).push(group);
    this.state.revision++;
    return members.length;
  }
  devClearFauna() {
    this.state.fauna = this.state.fauna?.filter(
      (g) => !g.id.startsWith("dev-fauna-"),
    );
    this.state.revision++;
  }
  /** Dev panel: put a prop straight into the player's hands, or empty them. */
  devArm(prop?: string) {
    const p = this.state.player;
    const old = heldObject(this.state);
    if (old?.id.startsWith("dev-weapon-"))
      this.state.objects = this.state.objects.filter((o) => o !== old);
    this.emptyHands();
    const def = prop ? propDefs[prop] : undefined;
    const sprite = prop && propSprite(prop);
    if (prop && def && sprite) {
      const id = `dev-weapon-${this.devSerial++}`;
      this.state.objects.push({
        id,
        name: def.name,
        kind: "container",
        prop,
        sprite,
        inventory: {},
        pos: copy(p.pos),
        carriedBy: "player",
      });
      p.held = id;
    }
    this.state.revision++;
  }
  /** The player's hunting dog, put down beside them when it is not already
   * near: at the start of a life, and after a journey or a spell indoors. */
  private keepHound() {
    const p = this.state.player.pos;
    if (p.space !== "outside") return;
    const fauna = (this.state.fauna ??= []);
    let dog = fauna.find((g) => g.hound && g.owner === "player");
    if (dog?.members.length && Math.hypot(dog.pos.x - p.x, dog.pos.y - p.y) < 30) return;
    const spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]
      .map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy }))
      .find((c) => !this.blocked(c.x, c.y, "outside") && !this.faunaAt(c.x, c.y));
    if (!spot) return;
    if (!dog) {
      dog = {
        id: "player-hound", speciesId: "dog", owner: "player", hound: true, members: [],
        pos: { ...p }, home: { ...p }, homeRadius: 2, state: "idle", nextDecisionAt: 0, stride: 0, since: 0,
      };
      fauna.push(dog);
    }
    dog.members = [{ x: spot.x, y: spot.y, direction: 2 }];
    dog.pos = { x: spot.x, y: spot.y, space: "outside" };
    dog.home = { ...dog.pos };
  }
  /** The dog has caught something: it brings it in. */
  private houndKill(prey: FaunaGroup) {
    const profile = faunaProfile(prey.speciesId);
    if (!profile) return;
    const took: string[] = [];
    for (const [item, n] of Object.entries(faunaCombat(profile).yields)) {
      if (!this.items[item] || !n) continue;
      this.state.player.inventory[item] = (this.state.player.inventory[item] ?? 0) + n;
      took.push(`${n} ${this.items[item].name.toLowerCase()}`);
    }
    const name = profile.label.replace(/ study$/, "").toLowerCase();
    this.grantXp("hunting", 4);
    this.event(`Your dog catches ${/^[aeiou]/.test(name) ? "an" : "a"} ${name}${took.length ? ` and brings it in. You take ${took.join(", ")}` : ""}.`);
  }
  /** Habitat suitability per species and cell, built on first use and kept:
   * the sim asks for it several times per animal per tick. */
  private habitat?: (speciesId: string, x: number, y: number) => number;
  /** One six-second step for the animal groups near the player. Their pace
   * is their own: a wolf outruns a person, a sheep does not keep up. */
  /** Where the player stood at the last animal tick. */
  private faunaSaw: Point = { x: 0, y: 0 };
  /** The cells each animal stood on, tick by tick, for the renderer to walk it
   * through: a block of standing still runs many ticks in one frame. Not saved. */
  readonly faunaTrails = new Map<string, { clock: number; x: number; y: number }[]>();
  /** A pop-hole left open while the hens roost is an open door to the local fox. */
  private nightRaid(near: FaunaGroup[], clock: number) {
    const hour = (clock / 3600) % 24, setting = this.world.pack.setting;
    if (hour >= 5 || !setting) return;
    const night = Math.floor(clock / 86400);
    for (const g of near) {
      if (g.owner !== "player" || !g.house || g.shut || g.burrowed === undefined || g.members.length < 2) continue;
      const id = `remains-${g.id}-raid-${night}`;
      if (this.state.objects.some((o) => o.id === id) || random(this.state.manifest.seed, "night-raid", g.id, night) >= 0.25) continue;
      const raider = faunaAt(setting).find((f) => HEN_RAIDERS.includes(f.id));
      if (!raider) continue;
      g.members.pop();
      const at = this.world.place(g.house)?.entrance ?? g.home, kind = remainsOf(g.speciesId);
      if (at && kind) this.state.objects.push(remainsObject(kind, g.speciesId, raider.id, { x: at.x, y: at.y, space: "outside" }, clock, id));
      const name = raider.id.includes("fox") ? "fox" : raider.id.includes("jackal") ? "jackal" : "coyote";
      this.event(`A ${name} got into the henhouse in the night. One hen is gone, and there are feathers by the door. Shut the pop-hole at dusk.`, "world");
    }
  }
  private stepFauna(clock: number) {
    if (this.state.player.inventory.hound) this.keepHound();
    const groups = this.state.fauna;
    if (!groups?.length) return;
    const player = this.state.player;
    const focus =
      player.pos.space === "outside"
        ? player.pos
        : {
            ...(this.world.place(player.pos.space)?.entrance ?? player.pos),
            space: "outside",
          };
    for (const g of groups) if (g.train) this.walkTrain(g, clock);
    const near = groups.filter(
      (g) =>
        !g.train &&
        Math.abs(g.pos.x - focus.x) <= 80 && Math.abs(g.pos.y - focus.y) <= 80,
    );
    if (!near.length) return;
    const about = this.state.actors.filter(
      (a) =>
        a.kind === "human" &&
        a.pos.space === "outside" &&
        Math.abs(a.pos.x - focus.x) <= 90 &&
        Math.abs(a.pos.y - focus.y) <= 90,
    );
    const humans = [
      // Indoors the player's cell is in the house's own grid, which the
      // animals outside would read as a spot in the field and charge.
      player.pos.space === "outside" ? player.pos : { x: -1e6, y: -1e6, space: "outside" },
      ...about.map((a) => a.pos),
    ];
    // A scuffle or someone running among them sends even a kept flock off,
    // the way a blow would.
    const fighters = this.state.actors.filter((a) => a.terror?.fight && a.pos.space === "outside");
    const running = player.pos.space === "outside" && this.lastStep.run && clock - this.lastStep.clock <= 4;
    const tended = new Set(this.state.actors.map((a) => a.tends?.herd));
    for (const g of near) {
      if (g.speciesId === "dog" || faunaProfile(g.speciesId)?.category === "wild") continue;
      const startled = fighters.some((a) => distance(a.pos, g.pos) < 12) ||
        (running && g.owner !== "player" && !tended.has(g.id) && distance(g.pos, player.pos) < 5);
      if (startled) g.hurtUntil = Math.max(g.hurtUntil ?? 0, clock + 30);
    }
    this.bark(near, clock);
    for (const g of near)
      for (const m of [...g.members])
        if (m.poisoned !== undefined && m.poisoned <= clock) {
          m.poisoned = undefined;
          const hit = this.strikeFauna(g, m, { damage: 999, knock: 0 }, [0, 0], 1);
          if (hit?.killed) {
            const pos = { x: hit.to.x, y: hit.to.y, space: "outside" as const };
            const kind = remainsOf(g.speciesId);
            if (kind) this.state.objects.push(remainsObject(kind, g.speciesId, undefined, pos, clock, `remains-${g.id}-${m.n}-${clock}`));
          }
        }
    if (near.some((g) => !g.members.length)) this.state.fauna = this.state.fauna?.filter((g) => g.members.length);
    this.nightRaid(near, clock);
    advanceFauna(
      near.filter(g => !g.hitch),
      {
        blocked: (x, y) => this.blocked(x, y, "outside"),
        canCross: this.world.canCross
          ? (from, to) => this.world.canCross!(from, to)
          : undefined,
        topography: this.world.topography
          ? (x, y) => this.world.topography!(x, y)
          : undefined,
        // The player is not among the actors, and is as solid as they are.
        occupied: (x, y) =>
          this.actorAt({ x, y, space: "outside" }, "") ||
          (this.state.player.pos.space === "outside" &&
            this.state.player.pos.x === x &&
            this.state.player.pos.y === y),
        gateOpen: (id) => !!this.object(id)?.open,
        humans,
        owners: new Map(about.map((a) => [a.id, a.pos])),
        rng: (purpose) => this.rng(purpose),
        hour: (clock / 3600) % 24,
        habitat: (this.habitat ??= habitatScorer(this.world)),
        // In growth or by a rock, or at the foot of a wall, a tree or a house.
        cover: (x, y) => !!this.world.decoration(x, y) ||
          [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => this.world.blocked(x + dx, y + dy, "outside")),
        crop: (x, y) => standingCrop(this.world, x, y),
        carrion: this.state.objects.filter((o) => o.remains === "carcass").map((o) => o.pos),
        ...this.faunaSky(clock),
        noise: this.noise(),
        quarry: {
          hurt: 1 - (player.health ?? 100) / 100,
          meat: (player.inventory.meat ?? 0) > 0,
          light: player.torchOut !== undefined,
          company: humans.slice(1).filter((h) => distance(h, player.pos) <= 6).length,
        },
        lights: this.state.objects.filter((o) => o.kind === "fire" && o.pos.space === "outside").map((o) => o.pos),
        season: this.world.pack.setting ? seasonAt(this.world.pack.setting.season, clock) : undefined,
        pressed: Math.hypot(player.pos.x - this.faunaSaw.x, player.pos.y - this.faunaSaw.y),
        dodging: clock - this.lastJump <= 6,
        onMaul: (g, m, dir, damage) => this.mauled(g, m, dir, damage),
        onKill: (g, prey, at) => {
          if (g.stockRaid) g.stockRaid.took = clock;
          if (g.hound) this.houndKill(prey);
          const kind = remainsOf(prey.speciesId);
          if (!kind) return;
          const pos = { x: at.x, y: at.y, space: "outside" as const };
          this.state.objects.push(
            remainsObject(kind, prey.speciesId, g.speciesId, pos, clock, `remains-${prey.id}-${clock}`),
          );
        },
        canDig: (x, y) =>
          !this.state.tiles?.[tileKey(x, y)]?.dug &&
          !this.cropAt(x, y) &&
          this.workable("dig", { x, y }),
        // The same broken ground a spade leaves, but it grows over.
        onDig: (_, at) => {
          const edit = this.editAt(at.x, at.y);
          if (edit.dug) return;
          edit.dug = true;
          edit.scraped = clock;
          this.tilesChanged();
        },
        // A fox eats at the den; a cat leaves a mouse for the household.
        onDrop: (g, prey, at) => {
          if (g.speciesId !== "cat" || this.blocked(at.x, at.y, "outside")) return;
          const pos = { x: at.x, y: at.y, space: "outside" as const };
          this.state.objects.push(
            remainsObject("gift", prey, g.speciesId, pos, clock, `gift-${g.id}-${clock}`),
          );
        },
        emit: (event) => {
          this.signal(event);
          // The moment to be somewhere else.
          if (event.kind === "windup") {
            const g = near.find((o) => o.id === event.group);
            this.cue("player", "fear", g?.pos);
          }
        },
      },
      clock,
    );
    this.faunaSaw = { x: player.pos.x, y: player.pos.y };
    for (const g of near)
      for (const m of g.members) {
        const id = `${g.id}-${m.n}`, trail = this.faunaTrails.get(id), last = trail?.at(-1);
        if (last && last.x === m.x && last.y === m.y) continue;
        if (!trail) this.faunaTrails.set(id, [{ clock, x: m.x, y: m.y }]);
        else if (trail.push({ clock, x: m.x, y: m.y }) > 48) trail.shift();
      }
    if (clock % 600 === 0)
      for (const [id, trail] of this.faunaTrails) if (clock - trail.at(-1)!.clock > 600) this.faunaTrails.delete(id);
    for (const g of near)
      for (const m of g.members) {
        if (!m.name || Math.hypot(m.x - focus.x, m.y - focus.y) > 12) continue;
        const memory = `seen:${legendKey(g.id, m.n!)}`;
        if (player.memories.includes(memory)) continue;
        player.memories.push(memory);
        this.event(`You catch sight of ${m.name}.`);
        this.cue("player", "alarm", m);
      }
    if (near.some((g) => g.provoked !== undefined))
      this.combatUntil = Math.max(this.combatUntil, clock + 30);
    this.dropDung(near, clock);
    // A herd eaten down to nothing leaves no group behind.
    this.state.fauna = groups.filter((g) => g.members.length);
    for (const o of this.state.objects) {
      const inAnimal = o.projectile?.lodgedIn;
      if (!inAnimal) continue;
      const m = groups.find((g) => g.id === inAnimal.group)
        ?.members.find((member) => member.n === inAnimal.n);
      if (m) { o.pos.x = m.x; o.pos.y = m.y; }
      else if (clock > this.combatUntil) delete o.projectile!.lodgedIn;
    }
  }
  /** Species that could come down on a crop here, by range and date. */
  private pestSpecies?: Set<string>;
  private nextRaidCheck = 0;
  private raidSerial = 0;
  /** Pests come down on growing crops near the player, eat until someone
   * drives them off or they have had their fill, and come back another day. */
  private raidCrops(clock: number) {
    const raids = (this.state.fauna ?? []).filter((g) => g.raid);
    for (const g of raids) this.raidStep(g, clock);
    const setting = this.state.manifest.setting;
    const sample = this.world.topography;
    const p = this.state.player.pos;
    if (!setting || !sample || p.space !== "outside" || clock < this.nextRaidCheck) return;
    this.nextRaidCheck = clock + RAID_CHECK;
    if (raids.filter((g) => !g.raid!.left).length >= RAID_CAP) return;
    if (this.rng("raid") > RAID_CHANCE) return;
    const present = (this.pestSpecies ??= new Set(faunaAt(setting).map((f) => f.id)));
    const hour = (clock / 3600) % 24;
    for (let i = 0; i < 40; i++) {
      const x = p.x + Math.round((this.rng("raid-x") - 0.5) * 2 * RAID_REACH),
        y = p.y + Math.round((this.rng("raid-y") - 0.5) * 2 * RAID_REACH);
      if (Math.hypot(x - p.x, y - p.y) < 7) continue;
      const field = sample(x, y)?.field;
      const crop = field && crops[field.crop];
      if (!field || !pickable(crop) || this.pickedNow(this.state.tiles?.[tileKey(x, y)])) continue;
      const pests = pestsFor(crop, field.stage, hour, present);
      if (!pests.length) continue;
      let roll = this.rng("raid-pest") * pests.reduce((n, q) => n + q.weight, 0);
      const pest = pests.find((q) => (roll -= q.weight) < 0) ?? pests[0];
      this.startRaid(pest, { x, y }, clock);
      return;
    }
  }
  private startRaid(pest: CropPest, at: Point, clock: number) {
    const profile = faunaProfile(pest.species);
    if (!profile) return;
    const [lo, hi] = profile.groupSize;
    const count = lo + Math.floor(this.rng("raid-size") * (hi - lo + 1));
    // In from the far side, so they are seen arriving rather than appearing.
    const p = this.state.player.pos;
    const away = Math.atan2(at.y - p.y, at.x - p.x) + (this.rng("raid-angle") - 0.5) * 1.4;
    const entry = { x: at.x + Math.round(Math.cos(away) * 9), y: at.y + Math.round(Math.sin(away) * 9) };
    const members: FaunaMember[] = [];
    for (let ring = 0; ring <= 4 && members.length < count; ring++)
      for (let dy = -ring; dy <= ring && members.length < count; dy++)
        for (let dx = -ring; dx <= ring && members.length < count; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
          const x = entry.x + dx, y = entry.y + dy;
          if (this.blocked(x, y, "outside") || this.faunaAt(x, y)) continue;
          members.push({ x, y, direction: at.x < x ? 3 : 1 });
        }
    if (!members.length) return;
    const bird = profile.locomotion === "ground-and-flight";
    const target = { x: at.x, y: at.y, space: "outside" };
    const group: FaunaGroup = {
      id: `raid-${clock}-${this.raidSerial++}`,
      speciesId: pest.species,
      members,
      pos: { x: members[0].x, y: members[0].y, space: "outside" },
      home: { ...target },
      homeRadius: 2,
      state: bird ? "takeoff" : "wander",
      target,
      nextDecisionAt: clock + (bird ? 6 : 40),
      stride: 0,
      since: clock,
      raid: { x: at.x, y: at.y, since: clock, eaten: 0 },
    };
    this.enrol(group);
    (this.state.fauna ??= []).push(group);
    this.state.revision++;
    if (distance(p, target) > 20) return;
    const field = this.world.topography?.(at.x, at.y)?.field;
    const what = field ? this.cropPlant(crops[field.crop], at.y).name.toLowerCase() : "crop";
    this.event(`${pestArrival(pest.species)} ${what}.`);
    this.cue("player", "alarm", at);
  }
  /** One tick of a raid: feed on the crop underfoot, or, once put up, go. */
  private raidStep(g: FaunaGroup, clock: number) {
    const r = g.raid!;
    const sample = this.world.topography;
    if (r.left !== undefined) {
      const far = Math.hypot(g.pos.x - r.x, g.pos.y - r.y) > 22;
      if (far || clock - r.left > 120 || !g.members.length) {
        this.state.fauna = this.state.fauna?.filter((o) => o !== g);
        this.state.revision++;
      }
      return;
    }
    if ((g.panic ?? 0) > 0.3 || (g.hurtUntil ?? 0) > clock) return this.raidRouted(g, clock);
    const pest = sample ? pestOf(g.speciesId) : undefined;
    if (!pest || aerialStates.has(g.state) || g.state === "flee") return;
    let changed = false;
    for (const m of g.members) {
      const field = sample!(m.x, m.y)?.field;
      const crop = field && crops[field.crop];
      if (!field || !pickable(crop) || (field.stage !== "green" && field.stage !== "ripe")) continue;
      const edit = this.editAt(m.x, m.y);
      if (this.pickedNow(edit) || this.rng("raid-bite") > 0.35) continue;
      edit.nibbled = (edit.nibbled ?? 0) + 1;
      if (edit.nibbled < pest.bites) continue;
      edit.picked = clock;
      r.eaten++;
      changed = true;
      this.signal({ kind: "eaten", at: { x: m.x, y: m.y }, species: g.speciesId });
    }
    if (changed) this.tilesChanged();
    // Keep to what is left of the crop, not the patch already stripped.
    if (this.pickedNow(this.state.tiles?.[tileKey(g.home.x, g.home.y)])) {
      const next = this.uneatenNear(g.home, 4);
      if (next) g.home = { ...next, space: "outside" };
    }
    if (r.eaten >= RAID_FILL || clock - r.since > RAID_STAY) {
      r.left = clock;
      this.sendOff(g, g.home);
    }
  }
  private uneatenNear(at: Point, radius: number) {
    const sample = this.world.topography;
    for (let ring = 1; ring <= radius; ring++)
      for (let dy = -ring; dy <= ring; dy++)
        for (let dx = -ring; dx <= ring; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
          const x = at.x + dx, y = at.y + dy;
          const field = sample?.(x, y)?.field;
          if (field && pickable(crops[field.crop]) && !this.pickedNow(this.state.tiles?.[tileKey(x, y)]))
            return { x, y };
        }
    return undefined;
  }
  /** Off the crop and away from whoever put them up. */
  private sendOff(g: FaunaGroup, from: Point) {
    const a = Math.atan2(g.pos.y - from.y, g.pos.x - from.x) || this.rng("raid-off") * 6.28;
    g.home = { x: Math.round(g.pos.x + Math.cos(a) * 28), y: Math.round(g.pos.y + Math.sin(a) * 28), space: "outside" };
    g.homeRadius = 4;
    g.target = { ...g.home };
  }
  /** Someone has put the raid up. The player is thanked for it; someone
   * else doing it is worth a line if the player saw. */
  private raidRouted(g: FaunaGroup, clock: number) {
    const r = g.raid!;
    r.left = clock;
    const p = this.state.player;
    const chasers = this.state.actors.filter(
      (a) => a.kind === "human" && a.pos.space === "outside" && distance(a.pos, g.pos) < 7,
    );
    const player = p.pos.space === "outside" && distance(p.pos, g.pos) < 8;
    const by = player ? p.pos : chasers[0]?.pos;
    this.sendOff(g, by ?? g.pos);
    const field = this.world.topography?.(r.x, r.y)?.field;
    if (!field) return;
    const crop = this.cropPlant(crops[field.crop], r.y).name.toLowerCase();
    const pest = pestOf(g.speciesId);
    const them = pestNoun(g.speciesId);
    if (!player) {
      const a = chasers[0];
      if (a && distance(p.pos, a.pos) < 16)
        this.event(`${a.name} ${pest?.verb ?? "drives"}s the ${them} off the ${crop}.`, "social");
      return;
    }
    const mine = this.worksFor(field.owner);
    const owner = field.owner ? this.state.actors.find((a) => a.id === field.owner) : undefined;
    const day = this.today();
    day.pests = (day.pests ?? 0) + 1;
    this.grantXp("farming", 3 + g.members.length);
    const whose = mine ? "your" : owner ? `${owner.name}'s` : "the";
    const saved = r.eaten ? "" : " before they have taken any of it";
    this.event(`You ${pest?.verb ?? "drive"} the ${them} off ${whose} ${crop}${saved}.`);
    if (day.pests > 1 && [3, 5, 10].includes(day.pests))
      this.event(`That is ${day.pests} raids you have turned back today.`);
    if (mine) return;
    let thanked = false;
    for (const w of this.witnesses(14)) {
      if (!this.minds(w, field.owner)) continue;
      this.regard(w, 2, "warm");
      if (!thanked) this.event(`${w.name} calls out their thanks.`, "social");
      thanked = true;
    }
    if (!thanked && owner) {
      owner.memories.push(`The player drove the ${them} off my ${crop}`);
      this.regard(owner, 1, "nod");
    }
  }
  /** A farmer, a crop watcher or anyone whose field it is goes after a raid
   * they can see. The animals do the rest: a person coming at them is a
   * threat, and they go. */
  private shooPests(a: Actor, clock: number) {
    if (a.pos.space !== "outside" || a.age !== undefined && a.age < 7) return false;
    const raids = this.state.fauna?.filter((g) => g.raid && g.raid.left === undefined);
    if (!raids?.length) return false;
    const kit = a.origin && livelihoodById(a.origin.livelihood);
    const watcher = kit?.id === "crop-watcher";
    const farmer = watcher || (!!kit && workplaceFor(kit.activity) === "field");
    const hour = (clock / 3600) % 24;
    if (!watcher && (hour < 6 || hour >= 20)) return false;
    const reach = watcher ? 30 : 16;
    const raid = raids
      .filter((g) => {
        if (distance(a.pos, g.pos) > reach) return false;
        const owner = this.world.topography?.(g.raid!.x, g.raid!.y)?.field?.owner;
        return farmer || this.minds(a, owner) || owner === a.id;
      })
      .sort((m, n) => distance(a.pos, m.pos) - distance(a.pos, n.pos))[0];
    if (!raid) return false;
    const field = this.world.topography?.(raid.raid!.x, raid.raid!.y)?.field;
    const crop = field ? this.cropPlant(crops[field.crop], raid.raid!.y).name.toLowerCase() : "crop";
    a.offRoutine = true;
    a.activity = `Chasing the ${pestNoun(raid.speciesId)} off the ${crop}`;
    if (clock % 6 === 0)
      for (let i = 0; i < 2 && distance(a.pos, raid.pos) > 1.5; i++) {
        const bx = a.pos.x, by = a.pos.y;
        this.stepToward(a, raid.pos);
        if (a.pos.x === bx && a.pos.y === by) break;
      }
    if (clock % 18 === 0 && distance(a.pos, raid.pos) < 6) this.cue(a.id, "point", raid.pos);
    return true;
  }
  /** Where a group has been living is not clean ground: a few days' dung
   * round its home, the older the further from the fold. */
  private soil(g: FaunaGroup) {
    const kind = dungOf[g.speciesId];
    if (!kind) return;
    const clock = this.state.clock;
    const n = Math.min(12, g.members.length * 2);
    for (let i = 0; i < n; i++) {
      const r = this.rng("dung-r") * Math.min(g.homeRadius, 6);
      const a = this.rng("dung-a") * Math.PI * 2;
      const x = Math.round(g.home.x + Math.cos(a) * r),
        y = Math.round(g.home.y + Math.sin(a) * r);
      if (this.blocked(x, y, "outside")) continue;
      const laid = clock - this.rng("dung-age") * 4 * 86400;
      this.state.objects.push(
        dungObject(kind, { x, y, space: "outside" }, laid, `dung-${g.id}-${i}`, g.speciesId, i % 2),
      );
    }
    this.state.objects = capDung(this.state.objects);
  }
  /** Where a dog or a wolf dug, the grass is back in five days. */
  private healScrapes(clock: number) {
    let healed = false;
    for (const [key, edit] of Object.entries(this.state.tiles ?? {}))
      if (edit.scraped !== undefined && clock - edit.scraped > SCRAPE_HEALS) {
        delete edit.dug;
        delete edit.scraped;
        if (!Object.keys(edit).length) delete this.state.tiles![key];
        healed = true;
      }
    if (healed) this.tilesChanged();
  }
  /** Animals relieve themselves where they stand, a dozen times a day for a
   * cow; each hour what lies about dries a little further. */
  private dropDung(groups: FaunaGroup[], clock: number) {
    let dropped = false;
    for (const g of groups) {
      const kind = dungOf[g.speciesId];
      if (!kind || aerialStates.has(g.state)) continue;
      const chance = (dungPerDay[kind] * 6) / 86400;
      for (const m of g.members) {
        if (this.rng("dung") >= chance) continue;
        const x = m.trail?.x ?? m.x,
          y = m.trail?.y ?? m.y;
        if (this.blocked(x, y, "outside")) continue;
        this.state.objects.push(
          dungObject(kind, { x, y, space: "outside" }, clock, `dung-${g.id}-${m.n ?? 0}-${clock}`, g.speciesId, clock % 2),
        );
        dropped = true;
      }
    }
    if (Math.floor(clock / 3600) !== Math.floor((clock - 6) / 3600)) {
      for (const o of this.state.objects) {
        if (o.dung) ageDung(o, clock);
        if (o.remains) ageRemains(o, clock);
      }
      this.state.objects = pruneRemains(this.state.objects, clock);
      this.healScrapes(clock);
      dropped = true;
    }
    if (dropped) this.state.objects = capDung(this.state.objects);
  }
  /** The traversal a move resolved to, for the renderer to animate. Cleared
   * once read, so a walked step never inherits the previous jump's arc. */
  lastLeap?: LeapResult;
  /** Tiles cleared by the last traversal; 1 for a plain step. */
  leapDistance() {
    return this.lastLeap?.distance ?? 1;
  }
  execute(c: PlayerCommand, crossingFord = false) {
    for (const _ of this.executeSteps(c, crossingFord)) {}
  }
  private *executeSteps(c: PlayerCommand, crossingFord = false) {
    const p = this.state.player;
    if (c.type === "become") {
      this.becomeKin(c.heir);
      return;
    }
    if (p.dead) return;
    if (c.type === "interact" && (c.action === "drive-vehicle" || c.action === "leave-vehicle")) {
      const o = this.object(c.target)!;
      if (c.action === "leave-vehicle") {
        const exit = this.cabExit(o);
        if (!exit) return;
        p.pos = exit;
        delete p.drivingVehicle;
        this.event(o.car ? `You park the ${o.name.toLowerCase()} and get out.` : "You park the truck and step down.");
      } else if (o.car) {
        const breaker = this.carBreaker(o);
        if (!o.motor) {
          const r = o.car.rect!;
          o.car.freed = r;
          delete o.car.rect;
          o.motor = { facing: carFacing(o.sprite), long: false, taken: true, slim: carReach(o.car.model) };
          o.pos = { x: (r[0] + r[2]) >> 1, y: (r[1] + r[3]) >> 1, space: "outside" };
          this.freedCars = this.motorIndex = undefined;
        }
        if (breaker) {
          o.car.smashed = true;
          for (const w of this.witnesses(14, o.pos)) this.cue(w.id, "alarm", o.pos);
        }
        if (!o.car.yours && !o.car.hot) {
          // Breaking glass carries further than a quiet door.
          o.car.hot = this.witnesses(breaker ? 14 : 10, o.pos).length > 0;
          this.offend({
            radius: breaker ? 14 : 10,
            at: { ...o.pos },
            cost: () => 3,
            story: { act: "took", object: "a car" },
            memory: () => "Saw player take " + o.id,
            text: (w) => `${w.name} saw you take the ${o.name.toLowerCase()}.`,
          });
        }
        p.drivingVehicle = o.id;
        p.pos = { ...o.pos };
        p.facing = o.motor!.facing;
        this.event(breaker ? `You smash the window with the ${breaker} and get into the ${o.name.toLowerCase()}.` : breaker === "" ? `You work the lock and get into the ${o.name.toLowerCase()}.` : `You get into the ${o.name.toLowerCase()}.`);
      } else {
        const v = this.world.vehicle?.(o.id),
          driver = v && this.state.actors.find((a) => a.id === v.crew[0]);
        if (driver && !o.motor!.taken) {
          delete driver.mount;
          driver.offRoutine = false;
          delete driver.heldItem;
          this.offend({
            owner: driver.id,
            at: { ...o.pos },
            lost: { what: "the delivery truck", pos: { ...o.pos } },
            cost: (theirs) => (theirs ? 8 : 3),
            story: { act: "took", object: "the delivery truck" },
            memory: () => "Saw player take " + o.id,
            text: (w) => w.name + " saw you take the truck.",
          });
        }
        o.motor!.taken = true;
        p.drivingVehicle = o.id;
        p.pos = { ...o.pos };
        p.facing = o.motor!.facing;
        this.event("You climb into the cab.");
      }
      this.advance(1);
      return;
    }
    if (p.drivingVehicle && c.type === "move") {
      const o = this.object(p.drivingVehicle)!;
      const f = c.heading ?? facingFromStep(c.dx, c.dy, 0);
      o.pos = { space: "outside", x: o.pos.x + c.dx, y: o.pos.y + c.dy };
      o.motor!.facing = p.facing = f;
      o.sprite = o.car ? carFrame(o.sprite, f) : o.sprite.replace(/-\d$/, "-" + f);
      if (o.car) o.car.fuel = Math.max(0, this.carFuel(o) - 1);
      p.direction = Math.round(f / 2) % 4;
      p.pos = { ...o.pos };
      this.advance(1);
      return;
    }
    if (c.type === "interact" && (c.action === "mount-cycle" || c.action === "buy-cycle")) {
      const o = this.state.objects.find((x) => x.id === c.target && x.cycle);
      if (!o?.cycle) return;
      const label = cycleLabel(o.cycle);
      if (c.action === "buy-cycle") {
        const price = o.price ?? 0, seller = this.state.actors.find((a) => a.id === o.owner);
        p.inventory.coin = (p.inventory.coin ?? 0) - price;
        if (seller) seller.inventory.coin = (seller.inventory.coin ?? 0) + price;
        o.owner = "player";
        delete o.price;
        this.event(`You buy the ${label}${seller ? ` from ${seller.name}` : ""}. It is yours now.`);
        this.advance(2);
        return;
      }
      const from = { x: p.pos.x, y: p.pos.y }, to = { x: o.pos.x, y: o.pos.y };
      const down = !!o.tipped;
      delete o.tipped;
      // Kept in the list, as a carried thing is, so the world does not stand a fresh one in its place.
      o.carriedBy = "player";
      const mount: PlayerMount = { speciesId: cycleSpecies(o.cycle.kind), memberN: 0, tamed: true, stamina: 100, maxStamina: 100, bond: 50, owner: o.owner, cycle: { look: o.cycle, id: o.id, ...(o.tuned ? { tuned: true } : {}) } };
      p.riding = mount;
      p.pos = { space: "outside", x: to.x, y: to.y };
      p.activity = `Riding a ${label}`;
      delete p.seated;
      const owner = o.owner && o.owner !== "player" ? this.state.actors.find((a) => a.id === o.owner) : undefined;
      if (owner)
        this.offend({
          owner: owner.id,
          at: { space: "outside", ...to },
          lost: { what: `the ${label}`, pos: { space: "outside", ...to } },
          cost: (theirs) => (theirs ? 5 : 2),
          story: { act: "took", object: `the ${label}` },
          memory: () => `Saw player ride off on ${o.id}`,
          text: (w) => `${w.name} shouts after you for taking the ${label}.`,
        });
      this.emitRideEvent("mount", mount.speciesId, { from, to });
      const motor = CYCLE_SPECS[o.cycle.kind].motor;
      this.event(down ? `You pick the ${label} up and get on.` : motor ? `You swing a leg over the ${label} and kick it into life.` : `You get on the ${label}.`);
      this.advance(1);
      return;
    }
    if (c.type === "interact" && (c.action === "car-horn" || c.action === "car-crash" || c.action === "car-fuel" || c.action === "car-fare" || c.action === "car-busted")) {
      const o = this.object(p.drivingVehicle ?? "");
      if (!o?.motor) return;
      if (c.action === "car-busted") {
        // Caught by the police car: out of the seat, and to the cells if the place has any.
        const stolen = !!o.car && !o.car.yours && !!o.car.hot;
        p.pos = this.cabExit(o) ?? { ...o.pos };
        delete p.drivingVehicle;
        if (this.arrest(stolen ? "taking a car that was not yours" : "dangerous driving", stolen ? 5 : 2)) return;
        const fine = Math.min(p.inventory.coin ?? 0, stolen ? 8 : 4);
        if (fine) p.inventory.coin = (p.inventory.coin ?? 0) - fine;
        this.event(`The police pull you out of the ${o.name.toLowerCase()}${fine ? ` and fine you ${fine} coin` : ""}.`);
        this.cue("player", "abashed");
        return;
      }
      if (c.action === "car-horn") {
        this.carHorn++;
        this.scatterSmallFauna(p.pos);
        for (const w of this.witnesses(6, o.pos)) this.cue(w.id, "alarm", o.pos);
      } else if (c.action === "car-fare") {
        // The fare is run by whoever draws the street; the engine only settles it.
        const pay = Math.max(0, Math.min(12, Math.round(Number(c.target)) || 0));
        if (pay) {
          p.inventory.coin = (p.inventory.coin ?? 0) + pay;
          this.grantXp("wayfaring", 1);
          this.event(`You drop your passenger at the door. They pay you ${pay} coin.`);
        } else this.event("You took too long. Your passenger gets out and walks, without paying.");
      } else if (c.action === "car-fuel") {
        const price = this.fuelPrice(o);
        p.inventory.coin = (p.inventory.coin ?? 0) - price;
        o.car!.fuel = carSpec(o.car!.model).range;
        this.event(`You fill the tank for ${price} coin.`);
        this.advance(30);
      } else {
        const hard = c.target === "crash";
        if (o.car) o.car.dents = Math.min(9, (o.car.dents ?? 0) + (hard ? 2 : 1));
        if (hard) {
          if (this.crashKills(c.speed ?? 0, 15, 10, (this.world.pack.setting?.year ?? 2000) < 1970 ? 0.75 : 0.5)) return this.die(`a car crash in a ${o.name.toLowerCase()}`);
          const old = (this.world.pack.setting?.year ?? 2000) < 1970, hit = Math.max(0, (c.speed ?? 0) - 8);
          // `crashKills` decides a death; the knock itself leaves them standing.
          this.hurt(Math.min(1 + hit * 2, Math.max(1, (p.health ?? 100) - 5)), "a car crash", this.pickInjury("car", hit > 4
            ? [["concussion", old ? 0.3 : 0.2], ["cracked-ribs", 0.25], ["broken-leg", old ? 0.15 : 0.08], ["broken-arm", 0.1], ["bruises", 0.2]]
            : [["bruises", 0.4], ["concussion", 0.05]]));
          this.event(o.car && o.car.dents! >= 6 ? `The ${o.name.toLowerCase()} is a wreck, but it still runs.` : "You hit something hard. The front is pushed in.");
          for (const w of this.witnesses(9, o.pos)) this.cue(w.id, "alarm", o.pos);
        }
      }
      return;
    }
    if (c.type === "interact" && c.action === "ring-bell") {
      const mount = p.riding;
      if (!mount?.cycle) return;
      this.emitRideEvent("calm", mount.speciesId);
      this.scatterSmallFauna(p.pos);
      return;
    }
    if (c.type === "interact" && c.action === "cycle-trick") {
      const mount = p.riding;
      if (!mount?.cycle) return;
      mount.stamina = mount.maxStamina;
      this.grantXp("wayfaring", 1);
      this.event(`You land ${/^[aeiou]/i.test(c.target) ? "an" : "a"} ${c.target}.`);
      return;
    }
    if (c.type === "interact" && c.action === "cycle-spill") {
      const mount = p.riding;
      if (!mount?.cycle) return;
      const from = { x: p.pos.x, y: p.pos.y }, label = cycleLabel(mount.cycle.look);
      const [fx, fy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][p.direction]!;
      const ahead = { x: from.x + fx, y: from.y + fy };
      // Over the bars if there is ground ahead to land on, otherwise off to the side.
      const land = c.target === "header" && !this.offMap(ahead.x, ahead.y) && !this.blocked(ahead.x, ahead.y, "outside") && !this.faunaAt(ahead.x, ahead.y)
        ? ahead
        : this.dismountMountCell() ?? from;
      // A spill knocks it out of true until it is seen to again.
      delete mount.cycle.tuned;
      this.parkCycle(mount, from, true);
      delete p.riding;
      p.pos = { space: "outside", x: land.x, y: land.y };
      p.activity = "Exploring";
      const noun = CYCLE_SPECS[mount.cycle.look.kind].noun;
      if (c.target !== "trick" && this.crashKills(c.speed ?? 0, 9, 16, 0.6)) {
        this.emitRideEvent("buck", mount.speciesId, { from, to: land });
        return this.die(`a crash on a ${noun}`);
      }
      if (this.state.manifest.survival || this.state.manifest.hazards) {
        const fast = Math.max(0, (c.speed ?? 0) - 9);
        const dmg = Math.min((c.target === "header" ? 4 : 2) + Math.round(fast * 3), Math.max(0, (p.health ?? 100) - 5));
        if (dmg > 0) this.hurt(dmg, "coming off a cycle", this.pickInjury("spill", fast > 4
          ? [["broken-collarbone", 0.25], ["broken-wrist", 0.2], ["concussion", 0.15], ["broken-arm", 0.1], ["cracked-ribs", 0.1], ["graze", 0.2]]
          : fast > 1 ? [["graze", 0.5], ["broken-wrist", 0.05], ["sprained-ankle", 0.05], ["bruises", 0.3]]
          : [["graze", 0.3], ["bruises", 0.3]]));
      }
      this.emitRideEvent("buck", mount.speciesId, { from, to: land });
      this.event(
        c.target === "header"
          ? `The ${label} stops dead and you go over the handlebars.`
          : c.target === "trick"
            ? `You come down sideways and the ${label} goes out from under you.`
            : `You hit it too fast and come off the ${label}.`,
      );
      this.advance(1);
      return;
    }
    if (c.type === "interact" && c.action === "cycle-service") {
      const mount = p.riding;
      if (!mount?.cycle) return;
      mount.stamina = mount.maxStamina;
      mount.cycle.tuned = true;
      this.emitRideEvent("feed", mount.speciesId);
      this.event(
        CYCLE_SPECS[mount.cycle.look.kind].motor
          ? "You check the plugs, top up the oil and tighten the chain. It pulls harder."
          : "You pump the tyres hard and oil the chain. It runs sweeter.",
      );
      this.advance(4);
      return;
    }
    if (c.type === "interact" && c.action === "mount-animal") {
      const found = this.resolveMountTarget(c.target);
      if (!found) return;
      const { g, m } = found;
      const n = m.n ?? 0;
      const look = faunaLook(g.speciesId, this.state.manifest.seed, g.id, String(n), this.world.pack.setting);
      const mountForm = g.form ?? look?.form;
      const mountCoat = g.coat ?? look?.coat;
      const spec = mountSpec(g.speciesId, mountForm);
      if (!spec) return;
      const wild = !g.owner && faunaProfile(g.speciesId)?.category === "wild";
      const from = { x: p.pos.x, y: p.pos.y };
      const to = { x: m.x, y: m.y };
      // Remove this animal from its world group while ridden.
      g.members = g.members.filter((x) => x !== m);
      this.state.fauna = this.state.fauna?.filter((grp) => grp.members.length > 0);
      const riderBonus = this.knows("rider") ? 1 : 0;
      const breakBeats = Math.max(2, spec.breakBeats - riderBonus);
      const mount: PlayerMount = {
        speciesId: g.speciesId,
        groupId: g.id,
        memberN: n,
        form: mountForm,
        coat: mountCoat,
        name: m.name,
        owner: g.owner,
        tier: m.tier,
        hp: m.hp,
        wild,
        tamed: !wild,
        stamina: spec.maxStamina,
        maxStamina: spec.maxStamina,
        bond: wild ? 10 : g.owner === "player" ? 65 : 35,
        ...(wild
          ? {
              bucking: {
                holds: 0,
                needed: breakBeats,
                until: this.state.clock + 12,
                tries: 0,
              },
            }
          : {}),
      };
      p.riding = mount;
      p.pos = { space: "outside", x: to.x, y: to.y };
      p.direction = m.direction;
      p.facing = (m.direction * 2) as 0 | 2 | 4 | 6;
      p.activity = `Riding ${mountLabel(mount)}`;
      delete p.seated;
      if (g.owner && g.owner !== "player") {
        const ownerActor = this.state.actors.find((a) => a.id === g.owner);
        if (ownerActor) {
          this.offend({
            owner: ownerActor.id,
            at: { space: "outside", ...to },
            lost: { what: `the ${mountLabel(mount)}`, pos: { space: "outside", ...to } },
            cost: (theirs) => (theirs ? 5 : 2),
            story: { act: "took", object: `the ${mountLabel(mount)}` },
            memory: () => `Saw player ride off on ${g.id}`,
            text: (w) => `${w.name} shouts after you for taking the ${mountLabel(mount)}.`,
          });
        }
      }
      const wasTethered = !!g.tethered;
      delete g.tethered;
      this.emitRideEvent("mount", g.speciesId, { from, to });
      this.event(
        wild
          ? `You vault onto the ${mountLabel(mount)}! It bucks wildly—press F in rhythm to hold on!`
          : wasTethered
            ? `You untie the ${mountLabel(mount)} from the post and swing into the saddle.`
            : `You swing up onto the ${mountLabel(mount)}.`,
      );
      this.advance(1);
      return;
    }
    if (c.type === "interact" && c.action === "dismount-animal") {
      const mount = p.riding;
      if (!mount) return;
      const exit = this.dismountMountCell();
      if (!exit) return;
      const from = { x: p.pos.x, y: p.pos.y };
      if (mount.cycle) {
        const rack = this.nearbyHorseFixture("bike-rack"), label = cycleLabel(mount.cycle.look);
        this.parkCycle(mount, from);
        delete p.riding;
        p.pos = { space: "outside", x: exit.x, y: exit.y };
        p.activity = "Exploring";
        this.emitRideEvent("dismount", mount.speciesId, { from, to: exit });
        this.event(rack ? `You get off and lock the ${label} to the rack.` : `You get off and stand the ${label} up.`);
        this.advance(1);
        return;
      }
      const bailed = !!mount.bucking;
      const post = bailed ? undefined : this.nearbyHorseFixture("hitching-post");
      this.restoreMount(mount, from, bailed, post?.id);
      delete p.riding;
      p.pos = { space: "outside", x: exit.x, y: exit.y };
      p.activity = "Exploring";
      this.emitRideEvent("dismount", mount.speciesId, { from, to: exit });
      this.event(
        bailed
          ? `You throw yourself clear of the bucking ${mountLabel(mount)}.`
          : post
            ? `You swing down and tie the ${mountLabel(mount)} to the hitching post.`
            : `You swing down from the ${mountLabel(mount)}.`,
      );
      this.advance(1);
      return;
    }
    if (c.type === "interact" && c.action === "spur-mount") {
      const mount = p.riding;
      if (!mount) return;
      const spec = mountSpec(mount.speciesId, mount.form);
      if (!spec) return;
      if (mount.cycle) {
        // A burst of effort: free on a motor, paid for in breath on the pedals.
        const perfect = c.target.startsWith("perfect"), combo = Number(c.target.split(":")[1]) || 1;
        const cost = CYCLE_SPECS[mount.cycle.look.kind].motor ? 0 : perfect ? SPUR_PERFECT_COST : SPUR_COST;
        if (mount.stamina < cost) {
          this.emitRideEvent("stubborn", mount.speciesId);
          this.event("Your legs have nothing left. Ease off for a moment.");
          return;
        }
        mount.stamina -= cost;
        this.emitRideEvent("spur", mount.speciesId, { perfect, combo });
        return;
      }
      if (mount.bucking) {
        // Pressing F during wild rodeo steadies your seat!
        mount.bucking.holds += 1;
        mount.bucking.until = this.state.clock + 10;
        if (mount.bucking.holds >= mount.bucking.needed) {
          delete mount.bucking;
          mount.tamed = true;
          mount.bond = Math.min(100, mount.bond + 35);
          this.grantXp("animals", 24);
          this.emitRideEvent("break", mount.speciesId);
          this.event(`The ${mountLabel(mount)} settles under your knees—you have broken it to your hand!`);
        } else {
          this.emitRideEvent("calm", mount.speciesId);
          this.event(`You grip tight as the ${mountLabel(mount)} bucks! (${mount.bucking.holds}/${mount.bucking.needed})`);
        }
        this.advance(1);
        return;
      }
      const perfect = c.target.startsWith("perfect");
      const combo = Number(c.target.split(":")[1] ?? 1) || 1;
      const cost = Math.round((perfect ? SPUR_PERFECT_COST : SPUR_COST) * (this.knows("rider") ? 0.78 : 1));
      if (mount.stubbornUntil && this.state.clock < mount.stubbornUntil) {
        delete mount.stubbornUntil;
        mount.stamina = Math.max(0, mount.stamina - 10);
        this.emitRideEvent("spur", mount.speciesId, { perfect: true, combo: 1 });
        this.event(`You click your tongue and nudge the ${mountLabel(mount)} forward.`);
        this.advance(1);
        return;
      }
      if (mount.stamina < cost) {
        mount.strained = (mount.strained ?? 0) + 1;
        if (mount.strained >= 2) {
          if (spec.spits) {
            mount.strained = 0;
            mount.stubbornUntil = this.state.clock + 5;
            this.emitRideEvent("stubborn", mount.speciesId);
            this.event(`The ${mountLabel(mount)} whips its head round and spits indignantly, halting in its tracks!`);
          } else {
            this.buckOff(`Pushed past its wind, the ${mountLabel(mount)} pitches you clean out of the saddle!`);
          }
        } else {
          this.emitRideEvent("stubborn", mount.speciesId);
          this.event(`The ${mountLabel(mount)} is blowing hard—ease off or it will throw you!`);
        }
        this.advance(1);
        return;
      }
      mount.stamina = Math.max(0, mount.stamina - cost);
      mount.strained = 0;
      if (perfect) {
        mount.bond = Math.min(100, mount.bond + 3);
        this.grantXp("animals", 3 + Math.min(4, combo));
      }
      this.emitRideEvent("spur", mount.speciesId, { perfect, combo });
      if (perfect && combo >= 2) {
        this.event(`In stride! ×${combo} cadence with your ${mountLabel(mount)}.`);
      }
      return;
    }
    if (c.type === "interact" && c.action === "calm-mount") {
      const mount = p.riding;
      if (!mount) return;
      if (mount.bucking) {
        mount.bucking.holds += 1;
        mount.bucking.until = this.state.clock + 10;
        if (mount.bucking.holds >= mount.bucking.needed) {
          delete mount.bucking;
          mount.tamed = true;
          mount.bond = Math.min(100, mount.bond + 35);
          this.grantXp("animals", 24);
          this.emitRideEvent("break", mount.speciesId);
          this.event(`You talk low and sit deep—the ${mountLabel(mount)} calms and accepts your hand!`);
        } else {
          this.emitRideEvent("calm", mount.speciesId);
          this.event(`You hold your seat through the buck! (${mount.bucking.holds}/${mount.bucking.needed})`);
        }
        this.advance(1);
        return;
      }
      delete mount.stubbornUntil;
      mount.strained = 0;
      mount.stamina = Math.min(mount.maxStamina, mount.stamina + 22);
      mount.bond = Math.min(100, mount.bond + 5);
      this.grantXp("animals", 2);
      this.emitRideEvent("calm", mount.speciesId);
      this.event(`You pat the ${mountLabel(mount)}'s neck. It blows softly and steadies.`);
      this.advance(1);
      return;
    }
    if (c.type === "interact" && c.action === "feed-mount") {
      const mount = p.riding;
      if (!mount) return;
      const trough = this.nearbyHorseFixture("trough");
      const manger = trough ? undefined : this.nearbyHorseFixture("manger");
      if (trough || manger) {
        delete mount.stubbornUntil;
        mount.strained = 0;
        mount.stamina = mount.maxStamina;
        mount.bond = Math.min(100, mount.bond + 10);
        this.grantXp("animals", 4);
        this.emitRideEvent("feed", mount.speciesId);
        this.event(
          trough
            ? `Your ${mountLabel(mount)} lowers its head and drinks deeply from the trough.`
            : `Your ${mountLabel(mount)} munches fresh hay from the manger.`,
        );
        this.advance(2);
        return;
      }
      const treat = this.mountTreatAvailable();
      if (!treat) return;
      if (p.heldItem === treat) delete p.heldItem;
      else {
        p.inventory[treat] = (p.inventory[treat] ?? 1) - 1;
        if (!p.inventory[treat]) delete p.inventory[treat];
      }
      delete mount.stubbornUntil;
      mount.strained = 0;
      mount.stamina = mount.maxStamina;
      mount.bond = Math.min(100, mount.bond + 14);
      this.grantXp("animals", 5);
      this.emitRideEvent("feed", mount.speciesId);
      const treatName = (this.item(treat)?.name ?? treat).toLowerCase();
      this.event(`You feed ${treatName} to your ${mountLabel(mount)}. It munches eagerly and perks up!`);
      this.advance(2);
      return;
    }
    if (c.type === "interact" && c.action === "stable-service") {
      const keeper = this.nearbyStablekeeper();
      if (!keeper) return;
      if (p.riding) {
        const mount = p.riding;
        delete mount.stubbornUntil;
        mount.strained = 0;
        mount.stamina = mount.maxStamina;
        mount.bond = Math.min(100, mount.bond + 15);
        this.grantXp("animals", 5);
        this.emitRideEvent("feed", mount.speciesId);
        const isFarrier = /farrier|shoe/i.test(keeper.role);
        this.event(
          isFarrier
            ? `${keeper.name} trims your ${mountLabel(mount)}'s hooves and sets fresh iron shoes.`
            : `${keeper.name} rubs down your ${mountLabel(mount)}, checks its hooves, and waters it.`,
        );
        this.advance(3);
        return;
      }
      // Hire / take a fresh mount suited to the player's role or requested build
      const req = c.target;
      const role = p.role.toLowerCase();
      const speciesId = req === "pony" ? "pony" : "horse";
      const form =
        req === "work" || req === "war" || req === "race" || req === "horse"
          ? req
          : /courier|messenger|post|rider/.test(role)
            ? "race"
            : /soldier|guard|knight|cavalry|captain|samurai/.test(role)
              ? "war"
              : /carter|farmer|miller|smith|mason|wagon|teamster/.test(role)
                ? "work"
                : "horse";
      const spec = mountSpec(speciesId, form)!;
      const look = faunaLook(speciesId, this.state.manifest.seed, `hire-${keeper.id}`, String(this.state.clock), this.world.pack.setting);
      const mount: PlayerMount = {
        speciesId,
        memberN: this.state.revision,
        form: speciesId === "horse" ? form : "pony",
        coat: look?.coat ?? "bay",
        owner: "player",
        tamed: true,
        stamina: spec.maxStamina,
        maxStamina: spec.maxStamina,
        bond: 60,
      };
      p.riding = mount;
      p.activity = `Riding ${mountLabel(mount)}`;
      delete p.seated;
      this.emitRideEvent("mount", speciesId, { from: { x: p.pos.x, y: p.pos.y }, to: { x: p.pos.x, y: p.pos.y } });
      this.event(`${keeper.name} leads out a fresh ${mountLabel(mount)} and holds the stirrup as you mount.`);
      this.advance(2);
      return;
    }
    if (c.type === "interact" && c.action === "rear-mount") {
      const mount = p.riding;
      if (!mount) return;
      this.scatterSmallFauna(p.pos);
      for (const a of this.state.actors) {
        if (a.kind === "human" && !a.dead && a.pos.space === "outside" && Math.hypot(a.pos.x - p.pos.x, a.pos.y - p.pos.y) <= 4) {
          this.cue(a.id, "alarm", p.pos);
        }
      }
      this.emitRideEvent("rear", mount.speciesId);
      if (!mount.cycle) this.event(`Your ${mountLabel(mount)} rears up with a dramatic flourish!`);
      this.advance(1);
      return;
    }
    if (c.type === "care") { this.giveCare(c.target, c.treatment); return; }
    if(c.type==="exchange"){
      const f=this.exchangeFloor();
      if(!f || orderProblem(f,c))return;
      if(c.action==="call"){
        this.advance(callSeconds-this.state.clock%callSeconds);
        this.event(fillOrder(f,c));
      } else {
        (p.exchanges??={})[f.place.id]=f.book;
        if(f.kind==="beurs")f.book.warehouse=f.warehouse;
        this.event(fillOrder(f,c));
        this.advance(12);
      }
      return;
    }
    if (c.type === "gamble") { this.gamble(c); return; }
    if (c.type === "fish") { this.landFish(c); return; }
    if (c.type === "deskwork") { this.deskWork(c); return; }
    if (c.type === "craftwork") { this.craftWork(c); return; }
    this.lastImpact = undefined;
    this.lastFall = undefined;
    delete this.lastTreeFind;
    this.motion = c.type === "move" ? (c.run ? "run" : "walk") : c.type === "swing" || c.type === "interact" ? "work" : "still";
    if (c.type === "move" && c.run && this.state.baby && this.rng("jostle") < 0.2) jolt(this.state.baby, 12);
    if (c.type === "tend") { this.tend(); return; }
    if (c.type === "snatched") {
      if (!p.inventory[c.item]) return;
      p.inventory[c.item]! -= 1;
      if (!p.inventory[c.item]) delete p.inventory[c.item];
      this.event(`A monkey snatches your ${(this.item(c.item)?.name ?? c.item).toLowerCase()} and is up a tree with it.`, "world");
      this.cue("player", "shock");
      return;
    }
    if (c.type === "settle") {
      if (this.state.baby) this.state.baby.night = { day: Math.floor(this.state.clock / 86400), quality: c.quality };
      return;
    }
    if (c.type !== "move" && c.type !== "pass") this.lastStep.steps = 0;
    if (c.type === "learn") {
      (p.techniques ??= []).push(c.technique);
      const t = technique(c.technique);
      this.event(`You learn ${t.name}: ${t.does.toLowerCase()}.`);
      return;
    }
    if (c.type === "swing") {
      const held = heldObject(this.state);
      const def = propDefs[held?.prop ?? ""];
      const inHand = p.heldItem ? this.item(p.heldItem)?.hand : undefined;
      const tool = held
        ? toolClass(def.tool, def.strike)
        : toolClass(undefined, inHand?.strike, inHand?.edge);
      const weapon = weaponOf(held?.prop, held ? undefined : inHand);
      p.direction = c.direction ?? this.aimAt(p.direction, weapon.reach);
      const swung = held?.name ?? (p.heldItem ? this.item(p.heldItem)?.name : undefined) ?? "fists";
      for (const w of this.witnesses(3))
        if (Math.max(Math.abs(w.pos.x - p.pos.x), Math.abs(w.pos.y - p.pos.y)) <= 2) {
          this.nuisance.set(w.id, { what: `swung ${tool === "bare" ? "their" : "a"} ${swung.toLowerCase()} close to you`, at: this.state.clock });
          if (tool !== "bare") this.affront(w);
        }
      const power = c.plunge ? 2 : (c.power ?? 0);
      // Coming down out of a jump, the ring lands all at once and at any reach.
      const cone = this.swingCone(p.direction, power, c.plunge ? 0 : weapon.reach);
      const hits: Hit[] = [];
      const creatures: CreatureHit[] = [];
      const force = c.plunge ? 2.5 : [1, 1.5, 2][power];
      const push = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ][p.direction];
      let told: string | undefined;
      for (const [i, at] of cone.entries()) {
        // A heavy tool takes a shut door off its hinges in a few blows.
        if ((i === 0 || power) && (tool === "blade" || tool === "blunt")) {
          const broke = this.bashDoor(at, p.pos.space, 1 + power);
          if (broke) {
            told = broke;
            continue;
          }
        }
        const person = this.state.actors.find((a) => a.kind === "human" && !a.dead && a.pos.space === p.pos.space && a.pos.x === at.x && a.pos.y === at.y);
        if (person && this.state.manifest.survival) {
          this.strikePerson(person, weapon.damage * force, push);
          told = `You strike ${person.name}.`;
          continue;
        }
        if (person) this.witnessAssault(person);
        if (person?.terror?.fight && tool !== "bare") {
          this.stagger(person, push);
          told = `You drive ${person.name} back!`;
        }
        const animal =
          p.pos.space === "outside" ? this.faunaAt(at.x, at.y) : undefined;
        if (caveStrike(this.complex, at, weapon.damage * force * (1 + this.skillLevel("arms") * PER_LEVEL.armsDamage))) {
          this.grantXp("arms", 4);
          continue;
        }
        const found = this.hitClass(at.x, at.y, p.pos.space);
        if (animal) {
          // A wound-up swing throws things outward from the player, not
          // along the way they happen to be facing.
          const out = power
            ? [Math.sign(at.x - p.pos.x), Math.sign(at.y - p.pos.y)]
            : push;
          const struck = this.strikeFauna(
            animal.g,
            animal.m,
            {
              ...weapon,
              damage:
                weapon.damage *
                (1 + this.skillLevel("arms") * PER_LEVEL.armsDamage) *
                (this.knows("sure-grip") ? 1.2 : 1),
              knock:
                weapon.knock +
                (power ? 1 : 0) +
                (c.plunge ? 1 : 0) +
                (this.knows("heavy-swing") ? 1 : 0),
            },
            out,
            (i === 0 || power || weapon.reach ? 1 : 0.6) * force,
          );
          if (struck) {
            creatures.push(struck);
            this.grantXp("arms", 4);
          }
        }
        if (found.prop) this.propOwnership(found.prop, "strike");
        const kind = reactionFor(found.hit, tool);
        const h: Hit = {
          at,
          hit: found.hit,
          kind,
          solid: isSolid(kind),
          sprite: found.sprite,
          id: found.prop?.id,
        };
        // The cell you face takes the blow; the corners only rattle, so a
        // plain arc never breaks three pots at once. A wound-up one breaks
        // the lot, and hard enough to do with bare hands what a tool would.
        if (
          (i === 0 || power || (weapon.reach && !hits.some((hit) => hit.solid))) &&
          found.prop &&
          (tool !== "bare" || power || found.hit === "pottery")
        ) {
          const outcome = this.hurtProp(
            found.prop,
            found.hit,
            1 + power,
            power ? [Math.sign(at.x - p.pos.x), Math.sign(at.y - p.pos.y)] : undefined,
          );
          h.damaged = !!outcome;
          const name = found.prop.name.toLowerCase();
          // What spills goes straight to the player, as it would in an
          // arcade game; the renderer throws it out and back.
          if (outcome === "broke" || outcome === "tipped") {
            const loot = this.spill(found.prop);
            if (loot.length) h.loot = loot;
          }
          const spilled = h.loot?.length
            ? ` Out comes ${listing(h.loot.map(({ item, n }) => this.lootName(item, n)))}.`
            : "";
          told =
            outcome === "broke"
              ? `You break ${name}.${spilled || " It was empty."}`
              : outcome === "tipped"
                ? `You knock ${name} over.${spilled || " Nothing in it."}`
                : outcome === "leaned"
                  ? `You loosen ${name}. It stands at a slant; another push will topple it.`
                : outcome === "damaged"
                  ? `You strike ${name}. It is damaged but still holds together.`
                  : undefined;
        }
        hits.push(h);
        if (p.pos.space === "outside" && !this.lastTreeFind) this.shakeTree(at.x, at.y);
      }
      const holdingFlame = this.holdingFlame();
      if (holdingFlame) {
        const lit = this.ignite(cone[0].x, cone[0].y, p.pos.space, true);
        if (lit) told = lit;
      }
      if (p.pos.space === "outside" && !holdingFlame) {
        const cut: Species[] = [];
        let changed = false;
        const got: string[] = [];
        for (const h of hits) {
          if (h.solid) continue;
          const species = this.cutGrowth(h.at.x, h.at.y, power);
          if (species === false) continue;
          changed = true;
          h.damaged = true;
          if (!species) continue;
          cut.push(species);
          got.push(...this.gather([species]));
          const loot = Object.entries(this.gathered).map(([item, n]) => ({
            item,
            n,
          }));
          if (loot.length) h.loot = loot;
        }
        if (changed) this.tilesChanged();
        if (got.length && !told)
          told = `You cut ${cut[0].common.toLowerCase()} and gather ${listing(got)}.`;
        const reaped = this.cutCrops(hits);
        if (reaped && !told) told = reaped;
      }
      this.lastSwing = {
        hits,
        tool,
        direction: p.direction,
        creatures,
        power,
        thrust: !!weapon.reach && !c.plunge,
        plunge: !!c.plunge,
      };
      if (power) p.fatigue = Math.min(100, p.fatigue + power * 0.6);
      if (creatures.length)
        this.state.fauna = this.state.fauna?.filter((g) => g.members.length);
      const solid = hits.find((h) => h.solid);
      if (told) this.event(told);
      else if (solid && solid.hit !== "creature")
        this.event(
          `Your swing ${solid.kind === "thwock" ? "rings off" : "thumps into"} ${solid.id ? `the ${(this.state.objects.find((o) => o.id === solid.id)?.name ?? "thing").toLowerCase()}` : solid.sprite ? `the ${plantName(solid.sprite)}` : "something solid"}.`,
        );
      this.advance((solid ? 3 : 2) + power * 2);
      return;
    }
    if (c.type === "shoot") {
      const from = { x: p.pos.x, y: p.pos.y };
      const dx = Math.sign(c.target.x - from.x), dy = Math.sign(c.target.y - from.y);
      p.direction = Math.abs(c.target.y - from.y) > Math.abs(c.target.x - from.x)
        ? dy < 0 ? 0 : 2 : dx > 0 ? 1 : 3;
      p.facing = facingFromStep(dx, dy, p.direction);
      const path = this.projectilePath(c.target, this.bowRange());
      const to = path.at(-1) ?? from;
      const hit = this.hitClass(to.x, to.y, p.pos.space);
      const found = p.pos.space === "outside" ? this.faunaAt(to.x, to.y) : undefined;
      if (p.heldItem === "hawk") return this.flyHawk(c.target);
      const shot = this.ammo()!;
      if (p.heldItem === "sling") {
        // A stone stuns more than it wounds, and lies where it falls.
        const creature = found && this.strikeFauna(
          found.g, found.m,
          {
            damage: 2 + 4 * (c.power ?? 1) + (this.knows("heavy-draw") ? 2 : 0),
            knock: 2,
            stun: this.knows("pinning-shot") ? 16 : 8,
          },
          [dx, dy], 1,
        );
        if (!--p.inventory[shot]!) delete p.inventory[shot];
        this.grantXp("marksmanship", creature ? 7 : 1);
        if (creature)
          this.state.fauna = this.state.fauna?.filter((g) => g.members.length);
        const def = this.item(shot)!;
        const id = `slung-${shot}-${this.state.revision}`;
        if (path.length && hit.hit !== "water")
          this.state.objects.push({
            id, name: def.name, kind: "item", item: shot, sprite: def.sprite,
            pos: { ...p.pos, x: to.x, y: to.y }, inventory: {},
          });
        const kind = creature ? "flinch" : reactionFor(hit.hit, "thrown");
        this.lastThrow = {
          from, to, sprite: def.sprite, small: true, sling: true, creature,
          id: path.length && hit.hit !== "water" ? id : undefined,
          hit: { at: to, hit: creature ? "creature" : hit.hit, kind, solid: isSolid(kind), damaged: !!creature },
        };
        this.event(creature ? "Your stone cracks home." : "You let fly a stone.");
        this.advance(2);
        return;
      }
      const held = p.heldItem!, launcher = launchers[held];
      const creature = found && this.strikeFauna(
        found.g, found.m,
        {
          damage: launcher.damage + launcher.perDraw * (c.power ?? 1) + (held === "bow" && this.knows("heavy-draw") ? 3 : 0),
          knock: launcher.damage >= 9 ? 2 : launcher.poison ? 0 : 1,
          stun: launcher.stun * (this.knows("pinning-shot") ? 2 : 1),
        },
        [dx, dy], 1,
      );
      if (creature && !creature.killed && launcher.poison) {
        const struck = found!.g.members.find((m) => m.n === creature.n);
        // Curare kills a monkey in a few minutes; it runs on until then.
        if (struck) struck.poisoned = this.state.clock + 90 + Math.round(this.rng("poison") * 120);
      }
      p.inventory[shot]!--;
      if (!p.inventory[shot]) delete p.inventory[shot];
      this.grantXp("marksmanship", creature ? 7 : 1);
      // A bullet is not picked up again; an arrow, a bolt or a dart is.
      const spentId = path.length && (shot === "arrow" || shot === "bolt" || shot === "dart")
        ? `spent-${shot}-${this.state.revision}` : undefined;
      if (spentId)
        this.state.objects.push({
          id: spentId,
          name: this.items[shot].name,
          kind: "item",
          item: shot,
          sprite: shot,
          pos: { ...p.pos, x: creature?.to.x ?? to.x, y: creature?.to.y ?? to.y },
          inventory: {},
          projectile: {
            dx: to.x - from.x, dy: to.y - from.y,
            ...(creature
              ? { lodgedIn: { group: creature.group, n: creature.n } }
              : {}),
          },
        });
      if (creature)
        this.state.fauna = this.state.fauna?.filter((g) => g.members.length);
      const kind = creature ? "flinch" : reactionFor(hit.hit, "thrown");
      this.lastThrow = {
        from, to, sprite: shot, arrow: true, straight: true, creature, id: spentId,
        ...(held !== "bow" ? { launcher: held } : {}),
        hit: { at: to, hit: creature ? "creature" : hit.hit, kind, solid: isSolid(kind), damaged: !!creature },
      };
      const words: Record<string, [string, string]> = {
        bow: ["Your arrow finds its mark.", "You loose an arrow."],
        crossbow: ["Your bolt strikes home.", "You loose a bolt and span the crossbow again."],
        musket: ["Your shot strikes home.", "You fire, and stop to load again."],
        pistol: ["Your shot strikes home.", "You fire, and stop to load again."],
        rifle: ["Your shot strikes home.", "You fire."],
        blowgun: ["Your dart sticks. The poison will take a few minutes.", "Your dart flies wide."],
      };
      this.event(words[held][creature ? 0 : 1]);
      this.advance(launcher.reload);
      return;
    }
    if (c.type === "throw") {
      const item = heldObject(this.state) ? undefined : p.heldItem;
      const missile = this.missile();
      const thrownLit = item === "torch" ? (p.torchOut ?? this.state.clock + TORCH_SECONDS) : heldObject(this.state)?.lit;
      const isLit = thrownLit !== undefined && thrownLit > this.state.clock;
      // An item leaves the hand as an object on the ground, like one set down.
      const prop =
        heldObject(this.state) ??
        (item && {
          id: `thrown-${item}-${this.state.revision}`,
          name: this.item(item)!.name,
          kind: "item" as const,
          item,
          sprite: this.item(item)!.sprite,
          pos: copy(p.pos),
          inventory: {},
        });
      if (!prop) throw Error("Throw validation failed");
      if (item) {
        this.state.objects.push(prop);
        delete p.heldItem;
        if (item === "torch") {
          delete p.torchOut;
          p.inventory.torch = Math.max(0, (p.inventory.torch ?? 0) - 1);
          if (!p.inventory.torch) delete p.inventory.torch;
        }
      }
      p.direction = c.dy < 0 ? 0 : c.dx > 0 ? 1 : c.dy > 0 ? 2 : 3;
      p.facing = facingFromStep(c.dx, c.dy, p.direction);
      const path = c.target
        ? this.projectilePath(c.target, missile.range)
        : this.throwPath(c.dx, c.dy, c.reach, c.run);
      const landed = { ...p.pos, ...(path.at(-1) ?? p.pos) };
      const quarry =
        landed.space === "outside"
          ? this.faunaAt(landed.x, landed.y)
          : undefined;
      const distance = Math.max(
        Math.abs(landed.x - p.pos.x),
        Math.abs(landed.y - p.pos.y),
      );
      // Read the landing cell before the prop is standing in it.
      const ground = this.hitClass(landed.x, landed.y, landed.space);
      const sprite = prop.sprite;
      prop.pos = landed;
      delete prop.carriedBy;
      delete p.held;
      const def = propDefs[prop.prop ?? ""];
      // A throw carries force of its own, and a throw from a height carries
      // the drop as well. Both feed the one number the landing table reads.
      const fell =
        landed.space === "outside" && this.world.elevation
          ? Math.max(
              0,
              Math.floor(
                (this.world.elevation(p.pos.x, p.pos.y) -
                  this.world.elevation(landed.x, landed.y)) /
                  TERRAIN_STEP,
              ),
            )
          : 0;
      const landing = distance
        ? this.land(
            prop,
            landed,
            energyOf((def?.shove?.mass ?? 1) * (c.run ? 3 : 2), fell),
          )
        : undefined;
      const kind = landing?.reaction ?? reactionFor(ground.hit, "thrown");
      const bursts = landing?.kind === "shatter";
      const hurl = (at: { g: FaunaGroup; m: FaunaMember }, share: number) =>
        this.strikeFauna(
          at.g,
          at.m,
          {
            damage:
              missile.damage *
              (c.run ? 1.3 : 1) *
              (this.knows("hurler") ? 1.33 : 1),
            knock: 1,
            stun: missile.stun * (this.knows("pinning-shot") ? 2 : 1),
          },
          [c.dx, c.dy],
          share,
        );
      let struck = quarry && distance ? hurl(quarry, 1) : undefined;
      // A stone that lands clean skips on a pace, and may find something there.
      let bounce: Point | undefined;
      const rests =
        distance >= 2 &&
        !struck &&
        !bursts &&
        landing?.kind !== "sink" &&
        kind !== "splash";
      const next = { ...landed, x: landed.x + c.dx, y: landed.y + c.dy };
      if (
        rests &&
        !!item && ["pebble", "flint", "obsidian", "stone", "river-rock"].includes(item) &&
        !this.blocked(next.x, next.y, next.space)
      ) {
        bounce = { x: next.x, y: next.y };
        const beyond =
          next.space === "outside" ? this.faunaAt(next.x, next.y) : undefined;
        if (beyond) struck = hurl(beyond, 0.6);
        prop.pos = next;
      }
      if (item && landing?.kind === "sink")
        this.state.objects = this.state.objects.filter((o) => o !== prop);
      // The next stone comes to hand without asking.
      if (item && (p.inventory[item] ?? 0) > 0) {
        p.inventory[item]!--;
        if (!p.inventory[item]) delete p.inventory[item];
        p.heldItem = item;
      }
      if (distance) this.grantXp("marksmanship", struck ? 7 : 1);
      if (struck)
        this.state.fauna = this.state.fauna?.filter((g) => g.members.length);
      if ((item === "spear" || item === "harpoon" || item === "stick" || prop.prop === "spear" || prop.prop === "stick") &&
          landing?.kind !== "sink" && !bursts) {
        prop.projectile = {
          dx: landed.x - p.pos.x, dy: landed.y - p.pos.y,
          ...(struck && (item === "spear" || item === "harpoon" || prop.prop === "spear")
            ? { lodgedIn: { group: struck.group, n: struck.n } }
            : {}),
        };
        if (struck) {
          prop.pos.x = struck.to.x;
          prop.pos.y = struck.to.y;
        }
      }
      // A pot that bursts gives up what it held, as one broken by a swing does.
      const loot = bursts ? this.spill(prop) : [];
      if (distance) this.nearMiss(prop.pos, struck?.group);
      const impactKind = struck ? "flinch" : kind;
      // A lifted rock comes down in pieces, as rocks do in arcade games.
      const crumbles = prop.prop === "fieldStone" && !!distance && landing?.kind !== "sink" && kind !== "splash";
      if (crumbles) this.state.objects = this.state.objects.filter((o) => o !== prop);
      // A thrown flaming torch or brand quenches in water, otherwise sets alight
      // whatever it hits (or lies burning where it lands).
      let quenched = false;
      let litNote: string | undefined;
      if (isLit) {
        if (landing?.kind === "sink" || kind === "splash") {
          delete prop.lit;
          quenched = true;
          if (item === "torch") this.state.objects = this.state.objects.filter((o) => o !== prop);
        } else if (!bursts) {
          prop.lit = thrownLit;
          const beyond = { x: landed.x + c.dx, y: landed.y + c.dy };
          litNote =
            (distance && this.blocked(beyond.x, beyond.y, landed.space) ? this.ignite(beyond.x, beyond.y, landed.space, true) : undefined) ??
            this.ignite(landed.x, landed.y, landed.space, true);
        }
      }
      // A thrown full pail splashes water across the landing spot and fights fires.
      let splashedFires = 0;
      if (distance && (prop.prop === "bucket" || prop.prop === "plastic") && prop.inventory.water) {
        delete prop.inventory.water;
        splashedFires = this.douseArea(landed, landed.space);
      }
      this.lastThrow = {
        crumbles,
        creature: struck,
        id: prop.id,
        small: !!item,
        bounce,
        straight: item === "spear" || item === "harpoon" || (!!prop.prop && (weaponOf(prop.prop).thrown ?? 0) > 1),
        lit: isLit || undefined,
        quenched: quenched || undefined,
        from: { x: p.pos.x, y: p.pos.y },
        to: { x: landed.x, y: landed.y },
        sprite,
        hit: {
          at: { x: landed.x, y: landed.y },
          hit: struck ? "creature" : landing?.hit ?? ground.hit,
          kind: impactKind,
          solid: isSolid(impactKind),
          damaged: !!struck || bursts || landing?.kind === "crush",
          loot: loot.length ? loot : undefined,
        },
      };
      if (!distance)
        this.event(`You have no room to throw ${prop.name.toLowerCase()}.`);
      else if (quenched)
        this.event(`You hurl ${prop.name.toLowerCase()}. It hisses out in the water.`);
      else if (litNote)
        this.event(`You hurl ${prop.name.toLowerCase()} ${distance} pace${distance > 1 ? "s" : ""} away. ${litNote}`);
      else if (splashedFires)
        this.event(`Water bursts from the thrown pail and beats back the fire!`);
      else if (bursts)
        this.event(
          `You hurl ${prop.name.toLowerCase()}. It shatters where it lands.`,
        );
      else if (crumbles)
        this.event(`You hurl the rock. It breaks apart where it lands.`);
      else if (landing?.kind === "sink")
        this.event(
          `You hurl ${prop.name.toLowerCase()}. It goes under and does not come back.`,
        );
      else if (kind === "splash")
        this.event(
          `You hurl ${prop.name.toLowerCase()}. It lands with a splash.`,
        );
      else
        this.event(
          `You ${c.run ? "fling" : "throw"} ${prop.name.toLowerCase()} ${distance} pace${distance > 1 ? "s" : ""} away.`,
        );
      this.advance(3);
      return;
    }
    if (c.type === "move" && p.perch?.roof) {
      const to = this.roofStep(c.dx, c.dy);
      // Sprinting off the edge is the jump itself, if there is a roof to reach.
      const leap = !to && c.run ? this.roofLeap(c.dx, c.dy) : undefined;
      if (leap) {
        this.leapRoof(leap, c.dx, c.dy);
        return;
      }
      const run = this.roofRun;
      this.roofRun = c.run && to ? { dx: c.dx, dy: c.dy, n: run?.dx === c.dx && run.dy === c.dy ? run.n + 1 : 1 } : undefined;
      if (to) {
        p.perch.at = { x: to.x, y: to.y };
        p.perch.on = to.place.id;
      }
      p.direction = c.dy < 0 ? 0 : c.dx > 0 ? 1 : c.dy > 0 ? 2 : 3;
      p.facing = facingFromStep(c.dx, c.dy, p.direction);
      this.advance((c.dx && c.dy ? 1.4 : 1) * (c.run ? 0.5 : 1));
      return;
    }
    if (c.type === "move") {
      if (p.riding) {
        const mount = p.riding;
        const spec = mountSpec(mount.speciesId, mount.form)!;
        const from = { ...p.pos };
        p.direction = c.dy < 0 ? 0 : c.dx > 0 ? 1 : c.dy > 0 ? 2 : 3;
        p.facing = facingFromStep(c.dx, c.dy, p.direction);
        if (c.jump || c.traverse) {
          const leap = this.mountedLeap(p.pos, c.dx, c.dy, !!c.run);
          if (leap.kind !== "blocked") {
            this.lastLeap = leap;
            this.lastJump = this.state.clock;
            p.pos.x += c.dx * leap.distance;
            p.pos.y += c.dy * leap.distance;
            p.activity = `Riding ${mountLabel(mount)}`;
            const clean = leap.kind === "leap";
            if (clean) {
              mount.stamina = Math.min(mount.maxStamina, mount.stamina + 8);
              mount.bond = Math.min(100, mount.bond + 2);
              this.grantXp("animals", 4);
            } else {
              mount.stamina = Math.max(0, mount.stamina - 4);
            }
            this.emitRideEvent("leap", mount.speciesId, { perfect: clean, from, to: { x: p.pos.x, y: p.pos.y } });
            if (clean) this.event(`Clean leap over the obstacle on your ${mountLabel(mount)}!`);
            this.populateNearby();
            this.advance(leap.seconds);
            const key = `${Math.floor(p.pos.x / 64)},${Math.floor(p.pos.y / 64)}`;
            if (!this.state.visited.includes(key)) this.state.visited.push(key);
            return;
          }
        }
        delete this.lastLeap;
        const nx = p.pos.x + c.dx, ny = p.pos.y + c.dy;
        // Heavy mounts smash through low props in their path.
        if (spec.heavy) {
          for (const o of this.state.objects) {
            if (o.pos.space === "outside" && o.pos.x === nx && o.pos.y === ny && o.prop && propDefs[o.prop]?.solid && !o.carriedBy && !o.broken && lowProp(o)) {
              o.broken = true;
              this.event(`Your ${mountLabel(mount)} crashes straight through ${o.name.toLowerCase()}!`);
            }
          }
        }
        // Step aside or jostle any human on the destination cell.
        const occupant = this.state.actors.find(
          (a) => a.pos.space === "outside" && a.pos.x === nx && a.pos.y === ny && !a.watch,
        );
        if (occupant) {
          occupant.pos = { ...from };
          if (c.run) {
            this.cue(occupant.id, "alarm", p.pos);
            this.event(`${occupant.name} jumps clear of your galloping ${mountLabel(mount)}!`);
          }
        }
        p.pos = { space: "outside", x: nx, y: ny };
        p.activity = `Riding ${mountLabel(mount)}`;
        if (c.run) {
          mount.stamina = Math.max(0, mount.stamina - (this.knows("rider") ? 1.2 : 1.8));
          this.scatterSmallFauna(p.pos);
          // Occasional lively reaction from nearby townsfolk when thundering past.
          if (this.rng("ride-bystander") < 0.08) {
            const near = this.state.actors.find(
              (a) => a.kind === "human" && !a.dead && a.pos.space === "outside" && Math.hypot(a.pos.x - nx, a.pos.y - ny) <= 2.5,
            );
            if (near) this.cue(near.id, "alarm", p.pos);
          }
          // Stubborn donkeys occasionally plant their hooves at gallop!
          if (spec.stubborn && mount.bond < 80 && this.rng("mount-stubborn") < spec.stubborn * 0.12) {
            mount.stubbornUntil = this.state.clock + 4;
            this.emitRideEvent("stubborn", mount.speciesId);
            this.event(`The ${mountLabel(mount)} suddenly plants all four hooves and brays! Spur or pat it to get moving.`);
          }
        } else {
          mount.stamina = Math.min(mount.maxStamina, mount.stamina + 2.5);
        }
        if (this.rng("ride-xp") < (c.run ? 0.14 : 0.04)) {
          this.grantXp("animals", 1);
          mount.bond = Math.min(100, mount.bond + 0.5);
        }
        this.populateNearby();
        this.advance(c.run ? 1 : 2);
        const key = `${Math.floor(p.pos.x / 64)},${Math.floor(p.pos.y / 64)}`;
        if (!this.state.visited.includes(key)) this.state.visited.push(key);
        return;
      }
      const ship=p.boat ? this.object(p.boat) : undefined;
      if(ship?.vessel){
        p.pos={...p.pos,x:p.pos.x+c.dx,y:p.pos.y+c.dy};
        ship.pos={...p.pos};ship.vessel.heading=facingFromStep(c.dx,c.dy,p.direction);
        p.facing=ship.vessel.heading;p.direction=Math.floor((p.facing+1)/2)%4;
        ship.vessel.underway=true;ship.vessel.lastMove=this.state.clock;p.activity=ship.vessel.form==="merchant" ? "Sailing" : "Rowing";
        this.populateNearby();this.advance(4);return;
      }

      const ploughman = p.guidingPlough && this.state.actors.find(a => a.id === p.guidingPlough);
      if (ploughman && ploughman.mount && ploughman.plough) {
        const v = this.world.vehicle?.(ploughman.mount.vehicle);
        const q = v?.path[ploughman.plough.step + 1];
        const after = v?.path[ploughman.plough.step + 2];
        const early = v && q && after && ploughman.plough.step + 2 === v.rowLength &&
          c.dx === after.x - q.x && c.dy === after.y - q.y;
        if (early) {
          const pace = this.fieldPace(18);
          this.turnFurrow(ploughman, v, this.state.clock + pace);
          this.advance(pace);
        }
        const dest = early ? after : q;
        if (v && dest && p.pos.space === "outside" && dest.x === p.pos.x + c.dx && dest.y === p.pos.y + c.dy) {
          const pace = this.fieldPace(18);
          const t = ploughman.plough.step === v.path.length - 2 ? this.trade() : undefined;
          const stage = t?.process.steps[t.stage];
          const paidWork = t && stage?.name === "break" && !this.waitingCard() && this.teamJob(stage, t)?.v.id === v.id;
          this.turnFurrow(ploughman, v, this.state.clock + pace);
          this.advance(pace);
          if (paidWork && !ploughman.mount) for (const _ of this.doWork(false, true)) {}
          return;
        }
        return;
      }
      delete this.lastShove;
      if (!c.jump && !c.traverse && !(c.dx && c.dy) && p.pos.space === "outside" &&
          this.shakeTree(p.pos.x + c.dx, p.pos.y + c.dy)) {
        p.direction = c.dy < 0 ? 0 : c.dx > 0 ? 1 : c.dy > 0 ? 2 : 3;
        p.facing = facingFromStep(c.dx, c.dy, p.direction);
        this.advance(2);
        return;
      }
      if (this.state.encounter?.card === ICE_CARD.id) return;
      const carried = !c.jump && !c.traverse && this.iceCarry(c);
      if (carried) {
        this.execute({ ...c, ...carried });
        if (this.lastImpact === undefined && !p.dead) {
          this.lastImpact = "slide";
          if (this.state.manifest.hazards && this.rng("ice-fall") < (c.run ? 0.4 : 0.1)) this.iceFall(!!c.run);
        }
        return;
      }
      const muck = this.muckAhead(c);
      if (muck) {
        this.lastImpact = "muck";
        delete this.lastLeap;
        delete this.lastJostle;
        this.lastStep.steps = 0;
        muck.damage = 1;
        p.direction = c.dy < 0 ? 0 : c.dx > 0 ? 1 : c.dy > 0 ? 2 : 3;
        p.facing = facingFromStep(c.dx, c.dy, p.direction);
        const damage = c.run ? 5 : 2;
        this.hurt(damage, "a fall into a midden");
        this.event(`You trip into the ${muck.name.toLowerCase()} and go down in the muck, leaving a print of yourself. You lose ${damage} health.`);
        this.advance(c.run ? 4 : 3);
        return;
      }
      const dodge = this.sidestep(c);
      if (dodge) {
        this.execute({ ...c, dx: dodge.x, dy: dodge.y });
        p.direction = c.dy < 0 ? 0 : c.dx > 0 ? 1 : c.dy > 0 ? 2 : 3;
        p.facing = facingFromStep(c.dx, c.dy, p.direction);
        return;
      }
      if (this.runningCollision(c)) {
        this.lastImpact = "collision";
        delete this.lastLeap;
        delete this.lastJostle;
        const damage = 6 + Math.min(9, this.lastStep.steps * 2);
        this.lastStep.steps = 0;
        this.hurt(damage, "a collision");
        this.event(`You slam into the obstacle and lose ${damage} health.`);
        this.advance(2);
        return;
      }
      const from = { ...p.pos };
      const toppling = !c.jump && !c.traverse && this.toppleTarget(c.dx, c.dy, c.run);
      if (toppling) {
        const outcome = this.tiltProp(toppling, c.dx, c.dy);
        p.direction = c.dy < 0 ? 0 : c.dx > 0 ? 1 : c.dy > 0 ? 2 : 3;
        p.facing = facingFromStep(c.dx, c.dy, p.direction);
        this.event(outcome === "leaned"
          ? `You shoulder ${toppling.name.toLowerCase()}. It tilts and stays at a slant.`
          : `You push ${toppling.name.toLowerCase()} over.`);
        this.advance(2);
        return;
      }
      const leap =
        c.traverse || c.jump
          ? this.traversal(p.pos, c.dx, c.dy, c.jump, c.run)
          : undefined;
      if (leap && leap.kind !== "blocked") {
        if (c.traverse && leap.kind === "hop" && this.offerFord(p.pos.x + c.dx, p.pos.y + c.dy)) return;
        this.lastLeap = leap;
        if (c.jump) this.lastJump = this.state.clock;
        p.pos.x += c.dx * leap.distance;
        p.pos.y += c.dy * leap.distance;
        p.direction = c.dy < 0 ? 0 : c.dx > 0 ? 1 : c.dy > 0 ? 2 : 3;
        p.facing = facingFromStep(c.dx, c.dy, p.direction);
        const depth =
          p.pos.space === "outside" && this.world.topography
            ? waterDepthAt(this.world.topography, p.pos.x + 0.5, p.pos.y + 0.5)
            : 0;
        p.activity = p.afloat ? p.afloat === "swimming" ? "Swimming" : "Paddling" : depth > 0 ? "Wading" : "Exploring";
        this.populateNearby();
        this.fall(from, p.pos);
        this.advance(leap.seconds);
        if (p.dead) return;
        const key = `${Math.floor(p.pos.x / 64)},${Math.floor(p.pos.y / 64)}`;
        if (!this.state.visited.includes(key)) this.state.visited.push(key);
        return;
      }
      delete this.lastLeap;
      delete this.lastJostle;
      const step = this.wallStep(c.dx, c.dy);
      const aloft = step === "up" || step === "along";
      // The watch on the wall and whoever is passing under a gate share a
      // cell without meeting.
      const occupant = this.state.actors.find(
        (a) =>
          a.pos.space === p.pos.space &&
          a.pos.x === p.pos.x + c.dx &&
          a.pos.y === p.pos.y + c.dy &&
          !!a.watch === aloft,
      );
      if (occupant && !this.inPlayerWay(occupant.pos)) occupant.pos = { ...p.pos };
      else if (occupant) {
        p.direction = c.dy < 0 ? 0 : c.dx > 0 ? 1 : c.dy > 0 ? 2 : 3;
        p.facing = facingFromStep(c.dx, c.dy, p.direction);
        this.collide(occupant, "player", !!c.run);
        this.advance(1);
        return;
      }
      const beast = this.jostle(c.dx, c.dy);
      if (beast?.crossing) {
        // Its body is still in the way; a moment and it is gone.
        const { g, m } = beast.found;
        this.lastJostle = {
          group: g.id,
          species: g.speciesId,
          n: m.n ?? 0,
          yielded: false,
          small: false,
        };
        p.direction = c.dy < 0 ? 0 : c.dx > 0 ? 1 : c.dy > 0 ? 2 : 3;
        p.facing = facingFromStep(c.dx, c.dy, p.direction);
        this.advance(2);
        return;
      }
      if (!crossingFord && !aloft && this.offerFord(p.pos.x + c.dx, p.pos.y + c.dy)) return;
      if (beast) {
        const { g, m } = beast.found;
        const from = { x: m.x, y: m.y };
        // Nowhere for a hen to go: it ducks round behind you.
        const to = beast.to ?? { ...p.pos };
        m.x = to.x;
        m.y = to.y;
        // The player takes the cell it left, so that cell is not held; and it
        // does not stop one square off, it goes.
        delete m.trail;
        m.shy = { x: p.pos.x, y: p.pos.y, until: this.state.clock + 40 };
        const sx = to.x - from.x,
          sy = to.y - from.y;
        if (sx) m.direction = sx > 0 ? 1 : 3;
        else if (faunaProfile(g.speciesId)?.directions)
          m.direction = sy > 0 ? 2 : 0;
        this.lastJostle = {
          group: g.id,
          species: g.speciesId,
          n: m.n ?? 0,
          yielded: true,
          small: beast.small,
        };
        p.direction = c.dy < 0 ? 0 : c.dx > 0 ? 1 : c.dy > 0 ? 2 : 3;
        p.facing = facingFromStep(c.dx, c.dy, p.direction);
        // Shouldering something aside is the step; the next one goes through.
        if (!beast.small) {
          this.advance(1);
          return;
        }
      }
      const push = this.shovePlan(c.dx, c.dy);
      const effort =
        push && !("refused" in push) ? this.applyShove(push, c.dx, c.dy) : 0;
      p.pos.x += c.dx;
      p.pos.y += c.dy;
      this.aloftAt = aloft ? `${p.pos.x},${p.pos.y}` : undefined;
      if (step === "up") this.event("You climb the stairs onto the wall walk.");
      else if (step === "down") this.event("You go down the stairs off the wall.");
      p.direction = c.dy < 0 ? 0 : c.dx > 0 ? 1 : c.dy > 0 ? 2 : 3;
      p.facing = facingFromStep(c.dx, c.dy, p.direction);
      if (p.pos.space === "outside" && !aloft) this.tread(p.pos.x, p.pos.y);
      const depth =
        p.pos.space === "outside" && this.world.topography
          ? waterDepthAt(this.world.topography, p.pos.x + 0.5, p.pos.y + 0.5)
          : 0;
      if (p.boat && p.pos.space === "outside" && !this.wet(p.pos.x, p.pos.y)) {
        this.aboard(p, undefined, p.pos.x, p.pos.y);
        this.event("You run the boat back to its mooring and step ashore.");
      }
      if (p.pos.space === "outside") this.swimStep(depth);
      p.activity = p.afloat ? p.afloat === "swimming" ? "Swimming" : "Paddling" : depth > 0 ? "Wading" : "Exploring";
      const steps = c.run && this.lastStep.run && this.state.clock - this.lastStep.clock <= 4 &&
        c.dx === this.lastStep.dx && c.dy === this.lastStep.dy ? this.lastStep.steps + 1 : 1;
      this.lastStep = { clock: this.state.clock, run: !!c.run, dx: c.dx, dy: c.dy, steps: c.run ? steps : 0 };
      if (p.pos.space === "outside" && !aloft && !p.afloat) this.onIce(c, from);
      if (p.pos.space === "outside")
        this.grantXp(
          "wayfaring",
          depth > 0 ? 0.6 : 0.15,
        );
      if (
        p.pos.space === "outside" &&
        this.state.fauna?.some(
          (g) =>
            g.owner &&
            Math.max(Math.abs(g.pos.x - p.pos.x), Math.abs(g.pos.y - p.pos.y)) <= 3,
        )
      )
        this.grantXp("animals", 0.4);
      this.populateNearby();
      const rise =
        p.pos.space === "outside" && this.world.elevation
          ? this.world.elevation(p.pos.x, p.pos.y) -
            this.world.elevation(p.pos.x - c.dx, p.pos.y - c.dy)
          : 0;
      const slope = Math.abs(rise);
      // Tier changes animate even without an explicit jump.
      if (slope >= TERRAIN_STEP)
        this.lastLeap = {
          kind: rise > 0 ? "climb" : "drop",
          distance: 1,
          seconds: 0,
          reason: rise > 0 ? "You scramble up." : "You drop down.",
        };
      this.fall(from, p.pos);
      this.advance(
        Math.ceil(
          (c.run && !depth ? (c.dx && c.dy ? 2 : 1) : c.dx && c.dy ? 3 : 2) *
            (1 +
              ((p.afloat ? p.afloat === "swimming" ? 2.5 : 1.4 : wadingCost(depth)) - 1) *
                (1 - this.skillLevel("wayfaring") * PER_LEVEL.watercraftPace) *
                  (this.knows("swimmer") ? 0.67 : 1)),
        ) +
          (slope > 1 ? 1 : 0) +
          effort + (this.state.manifest.survival ? Math.floor((1 - bodilyLimits(this.state).physical) * 3) : 0),
      );
      const key = `${Math.floor(p.pos.x / 64)},${Math.floor(p.pos.y / 64)}`;
      if (!this.state.visited.includes(key)) this.state.visited.push(key);
      if (p.dead) return;
      this.walkThroughDoor();
      if ((p.swum ?? 0) >= SWIM_RANGE) this.washAshore();
      return;
    }
    if (c.type === "pass") {
      this.advance(c.seconds);
      return;
    }
    if (c.type === "wait") {
      this.advance(c.seconds);
      if (p.dead) return;
      this.event(
        `You wait ${c.seconds >= 60 ? Math.round(c.seconds / 60) + " minutes" : c.seconds + " seconds"}.`,
      );
      return;
    }
    if (c.type === "sleep") {
      this.sleep(c.seconds);
      return;
    }
    if (c.type === "lodge") {
      this.lodge(c.place, !!c.meal, !!c.sleep);
      return;
    }
    if (c.type === "attend") {
      this.attend();
      return;
    }
    if (c.type === "use") {
      const def = this.item(c.item)!;
      p.inventory[c.item] = (p.inventory[c.item] ?? 0) - 1;
      p.hunger = Math.max(0, p.hunger - (def.edible ?? 0));
      if (def.health && def.health > 0) this.heal(def.health);
      else if (def.health && this.state.manifest.survival) this.hurt(-def.health, "something you ate");
      else if (def.health) p.health = Math.max(0, (p.health ?? 100) + def.health);
      mealExposure(this.state, p, this.state.clock);
      this.advance(60);
      this.event(
        `You eat some ${def.name.toLowerCase()}.${def.health && def.health < 0 ? " It does not sit well." : ""}`,
      );
      return;
    }
    if (c.type === "wear") {
      const def = this.item(c.item)!;
      const slot = def.wear!.slot;
      p.worn ??= {};
      const previous = p.worn[slot];
      p.inventory[c.item] = (p.inventory[c.item] ?? 0) - 1;
      if (previous) p.inventory[previous] = (p.inventory[previous] ?? 0) + 1;
      p.worn[slot] = c.item;
      this.advance(20);
      this.event(`You put on the ${def.name.toLowerCase()}.`);
      return;
    }
    if (c.type === "hold") {
      this.emptyHands();
      p.inventory[c.item] = (p.inventory[c.item] ?? 0) - 1;
      if (!p.inventory[c.item]) delete p.inventory[c.item];
      p.heldItem = c.item;
      this.advance(4);
      this.event(`You take ${this.item(c.item)!.name.toLowerCase()} in hand.`);
      return;
    }
    if (c.type === "stow") {
      const what = p.heldItem
        ? this.item(p.heldItem)!.name.toLowerCase()
        : (this.state.objects
            .find((o) => o.id === p.held)
            ?.name.toLowerCase() ?? "it");
      const wasItem = !!p.heldItem;
      this.emptyHands();
      this.advance(4);
      this.event(wasItem ? `You put ${what} away.` : `You put down ${what}.`);
      return;
    }
    if (c.type === "drop") {
      const id = p.heldItem!;
      const def = this.item(id)!;
      const spot = this.dropSpot()!;
      const torchLit = id === "torch" ? (p.torchOut ?? this.state.clock + TORCH_SECONDS) : undefined;
      delete p.heldItem;
      if (id === "torch") {
        delete p.torchOut;
        p.inventory.torch = Math.max(0, (p.inventory.torch ?? 0) - 1);
        if (!p.inventory.torch) delete p.inventory.torch;
      }
      this.state.objects.push({
        id: `dropped-${id}-${this.state.revision}`,
        name: def.name,
        kind: "item",
        item: id,
        sprite: def.made ? `made:${id}` : def.sprite,
        pos: spot,
        inventory: {},
        ...(torchLit !== undefined ? { lit: torchLit } : {}),
      });
      const caught = torchLit !== undefined ? this.ignite(spot.x, spot.y, spot.space, true) : undefined;
      this.advance(4);
      this.event(caught ? `You set ${def.name.toLowerCase()} down. ${caught}` : `You set ${def.name.toLowerCase()} down.`);
      return;
    }
    if (c.type === "give") {
      const a = this.state.actors.find((a) => a.id === c.target)!;
      const def = this.item(c.item)!;
      if (a.trust < 0 && (a.trust <= -6 || this.state.clock - (a.wronged ?? 0) < 86400)) {
        this.cue(a.id, "refuse", p.pos);
        this.rememberExchange(a, `${a.name} refuses your offer of ${def.name.toLowerCase()}. They are still upset with you.`, { actor: a.id, kind: "gift", item: c.item, accepted: false });
        return;
      }
      delete p.heldItem;
      this.faceEachOther(a);
      this.cue(a.id, c.item === "coin" ? "take-coin" : "take", p.pos);
      a.inventory[c.item] = (a.inventory[c.item] ?? 0) + 1;
      // Someone hungry eats what they are handed, there and then.
      const eaten = a.hunger > 40 ? def.edible : 0;
      if (eaten) {
        a.inventory[c.item]!--;
        a.hunger = Math.max(0, a.hunger - eaten);
      }
      if (this.state.kin) this.state.kin.talked[a.id] = this.state.clock;
      const peace = a.trust < 0;
      this.regard(a, peace ? 3 : 1);
      const gift = def.made && giftOf(def, a.name, a.age);
      if (gift) this.regard(a, gift.regard);
      if (peace) {
        a.word = a.word?.filter((w) => w.hops > 0 || w.tone >= 0);
        if (this.state.complaints) this.state.complaints = this.state.complaints.filter((x) => x.by !== a.id);
      }
      const ask = this.state.asks?.find((x) => x.by === a.id && (x.kind === "food" ? !!def.edible : x.item === c.item));
      if (ask) this.grant(ask, a);
      const alms = a.origin?.livelihood === "religious-specialist" && (c.item === "coin" || !!def.edible) && !peace;
      if (alms) this.regard(a, 1);
      const response = alms
        ? `"${BLESSINGS[this.world.pack.setting?.culture ?? ""] ?? "Bless you for it."}"`
        : gift?.line;
      const text = [
        `${a.name} accepts your ${gift ? "handmade " : ""}${def.name.toLowerCase()}${peace ? " as an offer to make peace" : ""}.`,
        response,
        eaten ? "They eat it right away." : "",
      ].filter(Boolean).join(" ");
      this.rememberExchange(a, text, { actor: a.id, kind: "gift", item: c.item, accepted: true });
      this.advance(20, a.id);
      if (advanceLifeAim(this.state, { type: "give", actor: a.id, item: c.item }))
        this.event("You have completed a step toward your life aim.");
      return;
    }
    if (c.type === "remove") {
      const id = p.worn![c.slot]!;
      delete p.worn![c.slot];
      p.inventory[id] = (p.inventory[id] ?? 0) + 1;
      this.advance(20);
      this.event(
        `You take off the ${(this.item(id)?.name ?? id).toLowerCase()}.`,
      );
      return;
    }
    if (c.type === "choose") {
      this.question(c.card).answer(c.choice);
      return;
    }
    if (c.type === "narrate") {
      this.grantXp("speech", 3);
      this.lastOutcomes = resolveIntents(this, c.intents);
      return;
    }
    if (c.type === "interact" && c.action === "pickup") {
      const loose = this.state.objects.find(
        (o) => o.id === c.target && o.kind === "item",
      );
      if (loose) {
        this.emptyHands();
        p.heldItem = loose.item;
        if (loose.item === "torch" && loose.lit !== undefined && loose.lit > this.state.clock) {
          p.torchOut = loose.lit;
          p.inventory.torch = (p.inventory.torch ?? 0) + 1;
        }
        this.state.objects = this.state.objects.filter((o) => o !== loose);
        this.advance(2);
        if (loose.item === "snare" && loose.laid !== undefined) this.checkSnare(loose);
        else this.event(`You pick up ${loose.name.toLowerCase()}.`);
        return;
      }
    }
    if (c.type === "interact" && c.action === "tend-plot") {
      this.tendGarden();
      return;
    }
    if (c.type === "interact" && c.action === "gather") {
      const at = this.tileAt(c.target)!;
      this.editAt(at.x, at.y).stage = "clear";
      p.inventory.wood = (p.inventory.wood ?? 0) + 2;
      p.inventory.bark = (p.inventory.bark ?? 0) + 1;
      this.tilesChanged();
      this.advance(40);
      this.grantXp("woodcraft", 2);
      this.event("You drag the fallen log free of the moss and break it into firewood, peeling a strip of bark as you go.");
      return;
    }
    if (c.type === "interact" && c.action === "harvest") {
      const at = /^crop-(-?\d+)-(-?\d+)$/.exec(c.target);
      if (at) {
        this.pickCrop(Number(at[1]), Number(at[2]));
        return;
      }
    }
    if (c.type === "interact") {
      const prop = this.state.objects.find((o) => o.id === c.target && o.prop);
      if (
        prop &&
        ["pickup", "drop", "strike", "look", "open", "close", "right", "topple"].includes(
          c.action,
        )
      ) {
        const def = propDefs[prop.prop!];
        if (c.action === "pickup") {
          this.emptyHands();
          delete prop.projectile;
          delete prop.tipped;
          delete prop.lean;
          prop.carriedBy = "player";
          if (prop.prop === "room-radio") prop.open = false;
          // Lifted off a table, it is no longer drawn standing on one.
          prop.sprite = prop.sprite.replace(/@\d+$/, "");
          p.held = prop.id;
          prop.pos = copy(p.pos);
          this.propOwnership(prop, "pick up");
          this.event(
            `You pick up ${prop.name.toLowerCase()}. ${def.attack === "thrust" ? "F thrusts it." : def.attack === "rake" ? "F rakes with it." : def.attack === "hook" ? "F cuts with it." : def.strike ? "F swings it." : "F throws it; E puts it down."}`,
          );
        } else if (c.action === "drop") {
          const spot = this.dropSpot();
          if (!spot) throw Error("Drop validation failed");
          prop.pos = spot;
          delete prop.carriedBy;
          delete p.held;
          this.event(`You put down ${prop.name.toLowerCase()}.`);
        } else if (c.action === "look") {
          if (
            (def.act?.room === "radio" && prop.open) ||
            (def.act?.room === "fire" && prop.open) ||
            def.act?.room === "window"
          ) {
            const res = performRoomAct(this.roomPropHost(), prop, def.act, true);
            if (res.sound) this.lastRoomSound = res.sound;
            if (res.rest) p.fatigue = Math.max(0, p.fatigue - res.rest);
            this.advance(res.seconds);
            this.event(res.text);
          } else {
            prop.open = true;
            if (prop.prop === "room-icebox" || prop.prop === "room-fridge" || prop.prop === "room-dresser" || prop.prop === "room-chest")
              reactRoomProp(this.roomPropHost(), prop, "rummage");
            const contents = Object.entries(prop.inventory)
              .filter(([, n]) => n! > 0)
              .map(
                ([id, n]) =>
                  `${n} ${this.items[id as ItemId].name.toLowerCase()}`,
              );
            this.event(
              contents.length
                ? `Inside ${prop.name.toLowerCase()}: ${contents.join(", ")}.`
                : `${prop.name} is empty.`,
            );
          }
        } else if (c.action === "open") {
          prop.open = true;
          this.event(`You open the door of the ${prop.name.toLowerCase()}.`);
        } else if (c.action === "close") {
          prop.open = false;
          this.event(def.door ? `You shut the door of the ${prop.name.toLowerCase()}.` : Array.isArray(def.lid) ? `You close the ${prop.name.toLowerCase()}.` : `You put the lid back on ${prop.name.toLowerCase()}.`);
        } else if (c.action === "right") {
          prop.tipped = false;
          delete prop.lean;
          this.event(`You stand ${prop.name.toLowerCase()} back up.`);
        } else if (c.action === "topple") {
          // Knocked over, not broken: it empties where it lies.
          this.propOwnership(prop, "break");
          prop.tipped = true;
          delete prop.lean;
          prop.open = true;
          this.event(
            `You knock ${prop.name.toLowerCase()} over. What it held rolls out.`,
          );
        } else if (c.action === "strike" && def.breakable) {
          this.propOwnership(prop, "break");
          prop.damage = (prop.damage ?? 0) + 1;
          const resistance =
            def.breakable === "wood" || def.breakable === "metal"
              ? 3
              : def.breakable === "fiber" || def.breakable === "plastic"
                ? 2
                : 1;
          if (prop.damage >= resistance) {
            prop.broken = true;
            prop.open = true;
            prop.depleted = false;
            prop.sprite = brokenSprite(prop.id, def.breakable);
            this.event(
              `You break ${prop.name.toLowerCase()}. Its contents spill onto the ground.`,
            );
          } else
            this.event(
              `You strike ${prop.name.toLowerCase()}. It is damaged but still holds together.`,
            );
        }
        this.advance(c.action === "strike" || c.action === "topple" ? 4 : 2);
        return;
      }
    }
    const a = this.state.actors.find((a) => a.id === c.target),
      o = this.state.objects.find((o) => o.id === c.target),
      b = this.world.place(c.target);
    if (c.type === "order" && a) {
      const { menu } = this.menuOf(a.id)!, dishes = c.dishes.map((n) => menu.dishes.find((d) => d.name === n)!);
      const coins = coinsFor(menu, dishes), shop = this.shopOf(a.id, true);
      p.inventory.coin = (p.inventory.coin ?? 0) - coins;
      if (shop && !a.stockroom) a.shop = { day: shop.day, stock: { ...shop.held }, purse: shop.purse + coins, opening: shop.opening };
      for (const d of dishes) {
        p.hunger = Math.max(0, p.hunger - (d.fills ?? 0));
        p.fatigue = Math.max(0, p.fatigue - (d.wakes ?? 0));
      }
      this.faceEachOther(a);
      this.cue(a.id, "take-coin", p.pos);
      this.advance(Math.min(30, 5 * dishes.length) * 60, a.id);
      this.regard(a, 1);
      const names = dishes.map((d) => d.name.toLowerCase()), list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
      const paid = this.world.pack.setting ? amountIn(this.world.pack.setting, coins, this.coined()) : `${coins} coins`;
      this.event(`${a.name} serves you ${list}. You pay ${paid}${dishes.some((d) => d.strong) ? " and feel the drink" : ""}.`, "social");
      return;
    }
    if (c.type === "deal" && a) {
      const shop = this.shopOf(a.id, true)!;
      const stock = { ...shop.held };
      let purse = shop.purse;
      for (const [id, n = 0] of Object.entries(c.give)) {
        p.inventory[id] = (p.inventory[id] ?? 0) - n;
        if (id === "coin") purse += n;
        else stock[id] = (stock[id] ?? 0) + n;
      }
      for (const [id, n = 0] of Object.entries(c.take)) {
        p.inventory[id] = (p.inventory[id] ?? 0) + n;
        if (id === "coin") purse -= n;
        else stock[id] = (stock[id] ?? 0) - n;
      }
      if (a.stockroom) {
        const store = this.object(a.stockroom)!;
        store.inventory = { ...stock, ...(store.prop==="clothCounter" ? {cloth:store.inventory.cloth??0} : {}), coin: purse };
      } else a.shop = { day: shop.day, stock, purse, opening: shop.opening };
      this.faceEachOther(a);
      this.cue(a.id, c.give.coin ? "take-coin" : "take", p.pos);
      if (this.state.goalFlags) this.state.goalFlags.traded = true;
      this.advance(60, a.id);
      this.regard(a, this.knows("fair-dealer") ? 2 : 1);
      this.grantXp("trade", Math.min(40, 5 + this.worth(c.take, "buy")));
      const list = (inv: Inventory) =>
        Object.entries(inv).filter(([, n]) => (n ?? 0) > 0)
          .map(([id, n]) => id === "coin" && this.world.pack.setting
            ? amountIn(this.world.pack.setting, n!, true)
            : `${n} ${this.items[id]?.name.toLowerCase() ?? this.item(id)?.name.toLowerCase() ?? id}`)
          .join(", ");
      const gave = list(c.give), got = list(c.take);
      this.event(gave && got ? `${a.name} takes ${gave} for ${got}.` : got ? `${a.name} gives you ${got}.` : `${a.name} takes ${gave}.`, "social");
      return;
    }
    if (c.type === "trade" && a) {
      if (this.state.goalFlags) this.state.goalFlags.traded = true;
      // Reserve both participants for this short exchange; commit both transfers together.
      p.inventory[c.give] = (p.inventory[c.give] ?? 0) - c.giveQuantity;
      a.inventory[c.give] = (a.inventory[c.give] ?? 0) + c.giveQuantity;
      a.inventory[c.take] = (a.inventory[c.take] ?? 0) - c.takeQuantity;
      p.inventory[c.take] = (p.inventory[c.take] ?? 0) + c.takeQuantity;
      this.faceEachOther(a);
      this.cue(a.id, c.give === "coin" ? "take-coin" : "take", p.pos);
      this.advance(60, a.id);
      this.regard(a, this.knows("fair-dealer") ? 2 : 1);
      this.grantXp(
        "trade",
        Math.min(40, 5 + this.items[c.take].value * c.takeQuantity),
      );
      this.event(
        `${a.name} accepts: ${c.giveQuantity} ${this.items[c.give].name.toLowerCase()} for ${c.takeQuantity} ${this.items[c.take].name.toLowerCase()}.`,
        "social",
      );
      return;
    }
    if (c.type !== "interact") return;
    if (o && ["work", "cook"].includes(c.action) && propDefs[o.prop ?? ""]?.fire) o.fired = this.state.clock;
    if (c.action === "strike" && a?.kind === "human" && this.state.manifest.survival) {
      const held = heldObject(this.state);
      const weapon = weaponOf(held?.prop, p.heldItem ? this.item(p.heldItem)?.hand : undefined);
      p.direction = this.directionTo(p.pos, a.pos);
      this.strikePerson(a, weapon.damage, [Math.sign(a.pos.x - p.pos.x), Math.sign(a.pos.y - p.pos.y)]);
      this.advance(4);
      return;
    }
    switch (c.action) {
      case "talk":
        if (a) {
          if (this.intrusion?.done && this.intrusion.by === a.id && this.trespassing(a)) {
            this.faceEachOther(a);
            return;
          }
          const b = this.state.baby;
          if (b?.with === "player" && b.mood === "watching" && a.kind === "human" && !this.cooed.has(a.id)) {
            this.cooed.add(a.id);
            a.trust += 1;
            this.cue(a.id, "warm", p.pos);
            this.event(`${a.name} makes a face at ${b.name}, who stares back.`);
          }
          const prevKinTalk = this.state.kin?.talked[a.id] ?? -Infinity;
          if (this.state.kin) this.state.kin.talked[a.id] = this.state.clock;
          if (
            this.state.clock - prevKinTalk >= 3 * 3600 &&
            !(a.shuns && a.shuns > this.state.clock) &&
            p.relations?.some((r) => r.other === a.id && r.kind === "child")
          )
            this.regard(a, 1);
          const errand = this.state.asks?.find((x) => x.kind === "talk-to" && x.to === a.id);
          const sender = errand && this.state.actors.find((x) => x.id === errand.by);
          if (errand && sender) {
            a.memories.push(`The player came on behalf of ${sender.name}, who asked them to ${errand.what}`);
            this.grant(errand, sender);
          }
          const plot = this.state.plot;
          const role = plot && !plot.ended && Object.keys(plot.cast).find((r) => plot.cast[r] === a.id);
          // Talking again after the day's work counts again: that is the work brought over.
          if (role) {
            const first = plot.fired.lastIndexOf(`talked:${role}`) <= plot.fired.lastIndexOf("worked");
            if (first) plot.fired.push(`talked:${role}`);
            if (plotTemplate(plot)?.journal) {
              this.runPlot();
              if (!plot.ended) this.runPlot(a.id);
              if (plot.asking?.scene && plot.asking.by === a.id) this.askPlot(plot);
            } else if (first) this.runPlot();
          }
          if (this.state.goalFlags) {
            this.state.goalFlags.talked = true;
            (this.state.goalFlags.talkedTo ??= []).push(a.id);
          }
          this.advance(90, a.id);
          this.faceEachOther(a);
          if (a.trust >= 0) this.cue(a.id, "greet", p.pos);
          if (a.trust >= 0)
            this.regard(
              a,
              (this.rng("speech") <
              this.skillLevel("speech") *
                PER_LEVEL.speechWarmth *
                (this.knows("warm-word") ? 2 : 1)
                ? 2
                : 1) +
                (a.trust === 0 && this.knows("first-impression") ? 1 : 0),
            );
          // Still holding a loss against you: asking again does not help.
          else this.cue(a.id, "anger", p.pos);
          this.grantXp("speech", 8);
          if (a.trust >= 2) this.state.permissions[a.id] = this.state.clock + 3600 * 3;
          if (a.trust >= 0 && advanceLifeAim(this.state, { type: "talk", actor: a.id }))
            this.event("You have completed a step toward your life aim.");
        }
        break;
      case "pay":
        if (a) {
          const given = this.settle(p.inventory, a, this.payable());
          this.cue(a.id, "take-coin", p.pos);
          this.advance(30, a.id);
          this.regard(a, 1);
          const owed = this.state.plot?.owed ?? 0;
          this.event(
            `You pay ${a.name} ${given}.${owed > 0 ? " It is not yet enough." : ""}`,
            "social",
          );
          this.runPlot();
        }
        break;
      case "yoke":
        if (a?.plough && a.mount) {
          const team = this.ploughStock(a);
          if (!team) break;
          if (team.hitch) {
            delete team.hitch;
            a.plough.resting = true;
            team.home = { ...a.pos };
            if (p.guidingPlough === a.id) delete p.guidingPlough;
            this.event("You lift off the yoke and let the team graze.");
          } else {
            team.hitch = a.mount.vehicle;
            delete a.plough.resting;
            a.plough.at = this.state.clock;
            this.event("You fasten the yoke to the plough beam.");
          }
          this.advance(12);
        }
        break;
      case "load-cart":
      case "unload-cart": {
        const v = a?.mount && this.world.vehicle?.(a.mount.vehicle);
        if (a && v) {
          const amount = this.cartFreight(a, v, c.action === "load-cart", true);
          if (c.action === "load-cart") this.event(amount ? `You load ${amount} measures of grain for the market.` : "There is no surplus grain consigned to market.");
        }
        break;
      }
      case "sow-strip": {
        const at = /^decor-(-?\d+)-(-?\d+)$/.exec(c.target);
        const farmer = a ?? (at ? this.riceBedFarmer(+at[1], +at[2]) : undefined);
        const v = farmer?.plough && this.world.vehicle?.(farmer.plough.vehicle);
        const trade = this.trade(), step = trade?.process.steps[trade.stage];
        const paid = v && trade && step && !this.waitingCard() && this.teamJob(step, trade)?.v.id === v.id;
        if (farmer && v && this.sowStrip(farmer, v, at ? { x: +at[1], y: +at[2] } : undefined)) {
          this.grantXp("farming", 8);
          this.event(v.seedCrop === "rice" ? "You set clumps of rice seedlings into the puddled bed." : "You scatter the farm’s seed grain along the furrows.");
          if (paid && farmer.plough?.sown !== undefined) for (const _ of this.doWork(false, true)) {}
        } else this.event("The farm needs seed stock before this bed can be planted.");
        break;
      }
      case "take-reins":
      case "walk-on":
      case "halt-cart":
      case "return-reins": {
        const cart = a?.mount && this.world.vehicle?.(a.mount.vehicle);
        if (!cart || !a) break;
        const now = this.state.clock, t = this.cartClock(cart.id, now);
        const at = vehicleAt(cart, t);
        if (c.action === "take-reins") {
          p.drivingCart = { vehicle: cart.id, haltedAt: now };
          p.pos = { x: Math.round(at.x), y: Math.round(at.y), space: "outside" };
          this.event("You climb onto the front board and take the reins. Tell the team to walk on when you are ready.");
        } else if (c.action === "halt-cart") {
          p.drivingCart!.haltedAt = now;
          this.event("You draw in the reins and the cart stops.");
        } else {
          let resume = t;
          if (c.action === "walk-on" && !at.moving) {
            const { drive, cycle, phase } = vehicleSchedule(cart, t);
            resume += (phase < drive + cart.waits[0] ? drive + cart.waits[0] : cycle) - phase + 0.001;
          }
          (p.cartOffsets ??= {})[cart.id] = resume - now;
          if (c.action === "walk-on") {
            delete p.drivingCart!.haltedAt;
            this.event("The team walks on along the lane.");
          } else {
            delete p.drivingCart;
            const step = [[0,1],[1,0],[-1,0],[0,-1]].find(([dx,dy]) => !this.playerBlocked(p.pos.x+dx, p.pos.y+dy));
            if (step) p.pos = { ...p.pos, x: p.pos.x + step[0], y: p.pos.y + step[1] };
            this.event("You step down and the carter takes the reins.");
          }
        }
        break;
      }
      case "guide-plough":
        if (a?.plough && a.mount) {
          if (p.guidingPlough === a.id) {
            delete p.guidingPlough;
            this.event("You hand back the plough.");
          } else {
            const v = this.world.vehicle!(a.mount.vehicle)!;
            p.guidingPlough = a.id;
            p.pos = { ...v.path[a.plough.step], space: "outside" };
            const next = v.path[a.plough.step + 1];
            const direction = next.x > p.pos.x ? "east" : next.x < p.pos.x ? "west" : next.y < p.pos.y ? "north" : "south";
            this.event(`You take the handles. Walk ${direction} along the strip, or step away to hand them back.`);
          }
        }
        break;
      case "follow":
        if (a) {
          this.advance(30, a.id);
          a.consentUntil = this.state.clock + 600;
          p.follows = a.id;
          this.cue(a.id, "beckon", p.pos);
          this.event(
            `${a.name} agrees to your company on the way to work. The invitation lasts ten minutes.`,
            "social",
          );
        }
        break;
      case "complex":
        complexAct(this.complex, c.target);
        break;
      case "ship":
        shipAct(this.ships, c.target);
        break;
      case "enter":
        if (b?.venueRoom) {
          const venue = fairById(b.venueRoom.venue);
          if (venue) {
            this.advance(10);
            fairEnter(this.complex, venue, !!venue.palace || venue.ticket === 0, b.venueRoom.room);
            break;
          }
        }
        if (b && mineEnter(this.complex, b)) break;
        if (b && roofless(b)) break;
        if (b) {
          const errand = this.state.asks?.find((x) => x.kind === "go-to" && x.place === b.id);
          const sender = errand && this.state.actors.find((x) => x.id === errand.by);
          if (errand && sender) this.grant(errand, sender);
          this.advance(10);
          const room = this.interiorOf(b.id);
          p.pos = room ? { ...room.entry, space: b.id } : { x: 6, y: 8, space: b.id };
          p.activity = room?.institution==="exchange" ? "Visiting the exchange" : "Visiting a household";
          if(room?.institution==="exchange")this.indoorStaff();
          const mine = this.state.households?.some((h) => h.residence === b.id && h.members.includes(p.id));
          this.event(
            `You ${this.world.pack.entryLabel.toLowerCase()} ${mine ? "your home" : b.name.toLowerCase()}.`,
          );
          // Before the access laws (the ADA, 1990), most doors had a step: your own is ramped.
          if (!mine && this.body().look === "wheelchair" && (this.world.pack.setting?.year ?? 2000) < 1990) {
            this.advance(40);
            this.event("There is a step at the door. Getting the chair over it takes a while, and a hand from inside.");
          }
          const here = kinOf(this.state).filter((k) => k.actor.pos.space === b.id)
            .map(({ actor, kind }) => `your ${kinWord(kind, actor)} ${actor.name}${kind === "child" && actor.age !== undefined && actor.age < 16 ? `, ${actor.age},` : ""}`);
          if (here.length) {
            const who = here.length > 3 ? [...here.slice(0, 2), `${inWords(here.length - 2)} others`] : here;
            let line = who[0];
            for (let i = 1; i < who.length; i++)
              line += `${who.length > 2 && !line.endsWith(",") ? ", " : " "}${i === who.length - 1 ? "and " : ""}${who[i]}`;
            this.event(`${line[0].toUpperCase()}${line.slice(1)} ${here.length > 1 ? "are" : "is"} here.`, "social");
          }
        }
        break;
      case "lift":
        this.rideLift(Number(c.target));
        break;
      case "exit": {
        const home = this.world.place(p.pos.space);
        if (home) {
          // Out through the door that was drawn, not the lot's street corner.
          p.pos = { ...doorApproach(home), space: "outside" };
          const out = this.doorOf(home.id);
          if (out) out.open = true;
          this.advance(10);
          this.event("You return to the open air.");
        }
        break;
      }
      case "open":
      case "close":
        if (o?.broken) break;
        if (o) {
          o.open = c.action === "open";
          this.advance(3);
          this.event(
            o.kind === "door"
              ? `You ${c.action} the door.`
              : `You ${c.action} the gate.`,
          );
        }
        break;
      case "knock": {
        const place = o?.placeId ? this.world.place(o.placeId) : undefined;
        this.advance(30);
        if (!place || !o) break;
        // The rattle the renderer draws; cleared when the door next moves.
        o.knocked = this.state.clock;
        const inside = this.state.actors
          .filter((a) => a.pos.space === place.id && a.kind === "human")
          .sort((a, b) => (a.id < b.id ? -1 : 1));
        const hour = (this.state.clock / 3600) % 24;
        const answerer = inside[0];
        if (!answerer) {
          this.event(
            `You knock at ${place.name.toLowerCase()}. Nobody answers.`,
          );
          break;
        }
        if (hour < 6 || hour >= 22) {
          this.event(
            `A voice inside tells you to come back in daylight. The door stays shut.`,
          );
          break;
        }
        if (answerer.trust < 0) {
          this.event(
            `${answerer.name} calls through the door for you to go away.`,
          );
          break;
        }
        // Answering is standing granted, the same way a conversation grants it,
        // and it lapses the same way.
        this.state.permissions[place.owner] = this.state.clock + 3600;
        o.open = true;
        this.moveActor(answerer, { ...place.entrance, space: "outside" });
        answerer.activity = "Answering the door";
        this.doorAnswer = answerer.id;
        this.event(`${answerer.name} opens the door and looks you over.`);
        break;
      }
      case "use-prop":
        this.useProp(c.target);
        break;
      case "participate":
        this.participate(c.target);
        break;
      case "climb": {
        const target = this.climbable();
        if (target) this.perch(target);
        break;
      }
      case "descend":
        this.descend(c.dx || c.dy ? { dx: c.dx ?? 0, dy: c.dy ?? 0 } : undefined);
        break;
      case "attend": {
        const at = this.state.objects.find((o) => o.id === c.target);
        if (at && at.kind === "bed" && !at.prop) {
          const msg = this.lieDown(at);
          p.fatigue = Math.max(0, p.fatigue - 10);
          this.lastRoomSound = "rest";
          this.advance(60);
          this.event(msg);
        } else if (at) this.propAct(at);
        break;
      }
      case "drink":
        p.inventory.water = Math.max(p.inventory.water ?? 0, this.carriesMade("vessel") ? 4 : 2);
        if (!this.state.manifest.survival) p.fatigue = Math.max(0, p.fatigue - 2);
        this.advance(30);
        this.event("You drink cool water and refill your vessel.");
        break;
      case "sleep":
        this.sleep(this.untilMorning());
        break;
      case "rest":
        p.activity = "Resting";
        this.advance(1200);
        p.fatigue = Math.max(0, p.fatigue - (this.state.manifest.survival ? 4 : 35));
        const depth =
          p.pos.space === "outside" && this.world.topography
            ? waterDepthAt(this.world.topography, p.pos.x + 0.5, p.pos.y + 0.5)
            : 0;
        p.activity = p.afloat ? p.afloat === "swimming" ? "Swimming" : "Paddling" : depth > 0 ? "Wading" : "Exploring";
        this.event("You rest beside the household’s work. Your fatigue eases.");
        break;
      case "gather-work":
        yield* this.gatherWork();
        break;
      case "fieldwork":
        this.lastFieldStroke = undefined;
        yield* this.fieldStroke();
        break;
      case "work":
        yield* this.doWork();
        break;
      case "host":
        if (this.hostAction(c.target)?.run() === "close") yield* this.doWork(false, true);
        break;
      case "passage":
        if(o?.passage){
          if (!o.passage.back) {
            if (!(p.inventory["ferry-ticket"] ?? 0)) break;
            p.inventory["ferry-ticket"]!--;
            this.event("The conductor punches your ticket and waves you aboard.");
          }
          const phase=(this.state.clock+(o.passage.back?600:0))%FERRY_PERIOD;
          const journey=(phase<240?600-phase:FERRY_PERIOD+600-phase);
          yield* this.advanceSteps(Math.ceil(journey));
          if(!p.dead){p.pos={...o.passage.destination,space:"outside"};this.event("You step off the cross-river ferry.");}
        }
        break;
      case "salt-fish":
        if (o && c.item && cureFish(o,p.inventory,c.item,"player",this.state.clock))
          this.event(`You salt the ${this.item(c.item)!.name.toLowerCase()} and hang them under the reed roof.`);
        break;
      case "gather-fish": {
        const id=o && collectDried(o,p.inventory,"player",this.state.clock);
        if(id)this.event(`You wrap the ${this.item(id)!.name.toLowerCase()} and put them in your basket.`);
        break;
      }
      case "unload":
        if(o?.vessel?.form==="lighter" && p.boat===o.id){
          const dock=this.world.anchorage?.(o.vessel.site),trader=this.object(o.vessel.site+"-merchant");
          const landing=this.state.objects.find(x=>x.lighterage?.site===o.vessel!.site);
          if(!dock || !landing) break;
          const good=dock.cargo;
          const landed= Math.hypot(o.pos.x-dock.shore.x,o.pos.y-dock.shore.y)<=3 && o.inventory[good];
          const n=landed ? transferCargo(o,landing,good,3) : trader && distance(o.pos,trader.pos)<=6 ? transferCargo(trader,o,good,3-(o.inventory[good]??0)) : 0;
          if(n)this.event(landed ? "You set the load down at the landing." : "You stow the load in the lighter.");
        } else if(o && (o.lighterage || p.deliveryLoad===o.id)){
          const task=this.handleConsignment(o);
          const t=task && this.trade();
          if(t && t.process.steps[t.stage]?.name===task) yield* this.doWork(false,true);
        } else if(o?.prop==="clothCounter" && openClothBale(o)){
          this.event("You untie the bale and lay three bolts of cloth across the counter.");
        } else if(o?.freight?.boxes){
          const count=o.freight.boxes.delivered;
          this.event(o.freight.good ? `Berth manifest · ${count} of 3 steel coils received at row B.` : `Berth manifest · ${count} of 3 containers received at row B. Each holds three measures of bagged grain.`);
          const shift=this.trade();
          if(shift?.process.steps[shift.stage]?.name==="manifest")yield* this.doWork(false,true);
        } else if(o?.freight && (o.inventory.grain??0)>0){
          const store=this.object(o.freight.store);
          if(store){o.inventory.grain!--;store.inventory.grain=(store.inventory.grain??0)+1;
            this.advance(60);this.event("You land a sling of grain and enter it in the warehouse tally.");}
        }
        break;
      case "launch":
        if(o?.vessel && this.atBoat(o)){
          const a=this.world.anchorage?.(o.vessel.site);
          if(!a)break;
          if(p.boat===o.id){
            p.pos={...a.landing,space:"outside"};this.aboard(p,undefined,p.pos.x,p.pos.y);
            this.event("You make the boat fast and step ashore.");
          } else {
            this.aboard(p,o.id,o.pos.x,o.pos.y);p.pos={...o.pos};o.vessel.manual=true;
            p.facing=o.vessel.heading;this.event("You take the tiller. Use the movement keys to steer.");
          }
        } else if (o && this.atBoat(o) && !o.away && !p.afloat) {
          p.pos = { x: o.pos.x, y: o.pos.y, space: "outside" };
          this.aboard(p, o.id, o.pos.x, o.pos.y);
          p.activity = "Paddling";
          this.advance(60);
          this.event(`You push the ${o.name.toLowerCase()} off and climb in.`);
        }
        break;
      case "store":
        if (o) {
          const amount = depositSupplies(p, o);
          this.advance(30);
          this.event(
            `You contribute ${amount} supplies to the household stores.`,
          );
        }
        break;
      case "chop":
      case "dig":
      case "reap":
      case "mine":
        this.useTool(c.action, c.target);
        break;
      case "heave":
        this.heave(c.target);
        break;
      case "rob":
        this.robHive(c.target);
        break;
      case "light":
        this.lightTorch(c.target);
        break;
      case "fill": {
        this.pail()!.inventory.water = 1;
        this.advance(20);
        this.event("You fill the pail.");
        break;
      }
      case "douse":
        this.douse(this.tileAt(c.target)!);
        break;
      case "snare": {
        const at = this.tileAt(c.target)!;
        this.state.objects.push({
          id: `snare-${this.state.revision}`, name: "Snare", kind: "item", item: "snare", sprite: "snare",
          pos: { x: at.x, y: at.y, space: "outside" }, inventory: {}, laid: this.state.clock,
        });
        if (p.inventory.snare) {
          p.inventory.snare--;
          if (!p.inventory.snare) delete p.inventory.snare;
        } else delete p.heldItem;
        this.grantXp("hunting", 1);
        this.advance(60);
        this.event("You set the snare. Leave it overnight and come back to check it.");
        break;
      }
      case "burn": {
        const at = this.tileAt(c.target)!;
        this.advance(20);
        this.event(this.ignite(at.x, at.y, p.pos.space, true) ?? "It will not catch.");
        break;
      }
      case "cook":
        if (o) {
          if (o.prop && propDefs[o.prop]?.act?.room === "fire" && !o.open) {
            this.event("Kindle the fire first.");
            break;
          }
          const raw = Math.min(4, p.inventory.meat ?? 0);
          if (!raw) break;
          p.inventory.meat = (p.inventory.meat ?? 0) - raw;
          p.inventory["cooked-meat"] = (p.inventory["cooked-meat"] ?? 0) + raw;
          this.advance(240 * raw);
          this.event(
            `You cook ${raw} ${raw === 1 ? "piece" : "pieces"} of meat over ${o.name.toLowerCase()}.`,
          );
        }
        break;
      case "harvest":
        if (o) {
          if (!harvestResource(p, o, this.state.clock)) break;
          this.advance(this.knows("quick-picker") ? 90 : 180);
          if (o.resource || o.kind === "tree") {
            if (o.resource) {
              const extra =
                (this.knows("gentle-hands") ? 1 : 0) +
                (this.rng("forage") <
                this.skillLevel("foraging") *
                  PER_LEVEL.foragingExtra *
                  (this.knows("second-helping") ? 2 : 1)
                  ? 1
                  : 0);
              p.inventory[o.resource.item] =
                (p.inventory[o.resource.item] ?? 0) + extra;
            }
            this.grantXp("foraging", o.resource ? 12 : 6);
          } else this.grantXp("farming", 10);
          this.event(
            o.resource
              ? `You gather ${this.items[o.resource.item].name.toLowerCase()}. The resource is depleted until it replenishes in season.`
              : o.kind === "tree"
                ? "You gather fallen branches for firewood. The tree remains standing."
                : "You gather ripe grain. The harvested plot remains bare.",
          );
        }
        break;
      case "take":
        if (o) {
          const taken = copy(o.inventory);
          this.transfer(o.inventory, p.inventory);
          o.depleted = !o.prop;
          this.advance(6);
          this.event(`You take the contents of ${o.name.toLowerCase()}.`);
          if (o.owner && o.owner !== "player" && o.owner !== p.id) {
            p.memories.push(`theft:${o.id}:${JSON.stringify(taken)}`);
            this.offend({
              owner: o.owner,
              at: o.pos,
              lost: { what: `${o.name.toLowerCase()} emptied`, pos: o.pos },
              cost: (theirs) => (theirs ? 8 : 4),
              story: { act: "emptied", object: o.name.toLowerCase() },
              memory: () => `Saw player take ${o.id}`,
              text: (w) =>
                `${w.name} saw you take property belonging to the household.`,
            });
          }
        }
        break;
      case "return":
        if (o) {
          const key = p.memories.find((m) => m.startsWith(`theft:${o.id}:`));
          if (key) {
            const inv = JSON.parse(
              key.slice(`theft:${o.id}:`.length),
            ) as Inventory;
            for (const [k, v] of Object.entries(inv)) {
              const item = k as ItemId;
              const n = Math.min(v ?? 0, p.inventory[item] ?? 0);
              o.inventory[item] = (o.inventory[item] ?? 0) + n;
              p.inventory[item] = (p.inventory[item] ?? 0) - n;
            }
            o.depleted = !o.prop && Object.values(o.inventory).every((v) => !v);
            p.memories = p.memories.filter((m) => m !== key);
            this.advance(10);
            this.event("You return the goods you still carry.");
            for (const a of this.state.actors.filter((a) =>
              a.memories.some((m) => m.includes(o.id)),
            )) {
              this.regard(a, Math.max(0, a.trust + 2) - a.trust);
              a.memories.push(`Restitution for ${o.id}`);
            }
          }
        }
        break;
      case "capture":
        if (a) {
          const success = this.rng("capture") < 0.48;
          this.advance(12, a.id);
          if (success) {
            this.state.actors = this.state.actors.filter((e) => e.id !== a.id);
            p.inventory.lizard = (p.inventory.lizard ?? 0) + 1;
            this.event("You catch the lizard. It is now in your possession.");
          } else {
            this.stepAway(a, p.pos);
            this.stepAway(a, p.pos);
            a.activity = "Fleeing";
            this.event("The lizard slips away into cover.");
          }
        }
        break;
      case "herd":
        if (a) {
          a.goal = copy(a.home);
          a.activity = "Moving toward the enclosure";
          this.advance(12);
          this.event(
            `You guide the ${a.kind} toward its enclosure. Open the gate to let it through.`,
          );
        }
        break;
    }
  }
  private transfer(from: Inventory, to: Inventory) {
    for (const [k, n] of Object.entries(from)) {
      const id = k as ItemId;
      to[id] = (to[id] ?? 0) + (n ?? 0);
      from[id] = 0;
    }
  }
  /** How long each actor has had the player square in its way, in clock
   * seconds, and the one that has finally had enough of it. */
  private blockedSince = new Map<string, number>();
  blockComplaint?: { id: string; at: number; bumped?: boolean };
  /** Whoever the player is in conversation with stands still, facing them. */
  conversing?: string;
  /** The householder who has come to throw the player out; the UI opens the talk. */
  /** Who just hit the player, so the UI drops any conversation with them. */
  brokeOff?: string;
  /** Onlookers to a fight, and when they lose interest. */
  private crowd = new Map<string, number>();
  /** When each passer-by will next react to the player. */
  private passed = new Map<string, number>();
  /** When each dog may bark again. */
  private barked = new Map<string, number>();
  /** Recent barking, for the dogs that answer it. */
  private barks: { group: string; x: number; y: number; at: number }[] = [];
  /** Dogs that have already looked up at whoever is about. */
  private noticed = new Set<string>();
  /** Who is ordering the player out of their house right now; they shout. */
  confronting?: string;
  private intrusion?: { place: string; since: number; by?: string; welcomed?: boolean; done?: boolean; warnedAt?: number; escalated?: boolean };
  private wallChallenge?: { id: string; warnedAt?: number; escalated?: boolean; answered?: boolean; leave?: number; chase?: { from: number } };
  /** Clock second each actor last took offence at a collision or a swing,
   * so leaning on them or swinging again does not keep costing trust. */
  private affronts = new Map<string, number>();
  private bumpedAt = new Map<string, number>();
  /** The last small rudeness each person suffered from the player, for dialogue.
   * Not saved: it only matters for the next minute or two. */
  nuisance = new Map<string, { what: string; at: number }>();
  private collide(a: Actor, by: "player" | "actor", run = false) {
    const p = this.state.player;
    const now = this.state.clock;
    const last = this.bumpedAt.get(a.id) ?? -Infinity;
    if (now - last < BUMP_GAP) return;
    this.bumpedAt.set(a.id, now);
    this.signal({
      kind: "bump",
      who: a.id,
      dx: Math.sign(a.pos.x - p.pos.x),
      dy: Math.sign(a.pos.y - p.pos.y),
      by,
      run,
    });
    if (a.kind !== "human") return;
    if (by === "player") {
      this.nuisance.set(a.id, { what: run ? "ran full into you" : "bumped into you", at: now });
      // Bumped twice in a few game minutes, anyone turns and says something.
      if (now - last < 180 && !this.blockComplaint)
        this.blockComplaint = { id: a.id, at: now, bumped: true };
    }
    if (!run) {
      this.cue(a.id, "alarm", p.pos);
      this.event(`You collide with ${a.name}, who starts.`, "social");
      return;
    }
    this.event(`You run full into ${a.name}, who rounds on you.`, "social");
    // Someone knocked down holds it against the player more than someone jostled; either way, one show of it.
    if (!(by === "player" && this.state.manifest.hazards && !a.mount && !a.seated &&
        this.knock(a, Math.sign(a.pos.x - p.pos.x), Math.sign(a.pos.y - p.pos.y)))) this.affront(a);
  }
  private laid?: Map<string, string>;
  /** The hour's `householdConditions`, for what residents do between agenda rebuilds. */
  private conditions?: ReturnType<typeof householdConditions>;
  /** What keeps someone in bed today, if anything. */
  laidUp(id: string) {
    const clock = this.state.clock;
    this.laid ??= new Map((this.state.ailments ?? [])
      .filter((x) => bedridden(x, clock))
      .map((x) => [x.who, x.infection ? `Resting with ${symptomsOf(x).join(", ")}` : ailmentDef(x.id).laid]));
    return this.laid.get(id);
  }
  /** Hourly symptoms, outcomes and new cases; travel settles courses alone. */
  healthStep(clock: number, newCases = true) {
    const s = this.state, setting = this.world.pack.setting;
    const spare = new Set(!s.manifest.disease && s.plot && !s.plot.ended ? Object.values(s.plot.cast) : []);
    const list = (s.ailments ??= []);
    for (const ail of [...list]) {
      updateCourse(ail, clock);
      if (ail.infection && !ail.infection.announced && clock >= ail.since) {
        ail.infection.announced = true;
        diseaseEvent(s, { clock, kind: "symptoms", who: ail.who, disease: ail.id });
        this.offerCare(ail);
      }
      if (!s.manifest.disease && ail.course === "die" && !ail.tended && severity(ail, clock) > 0.6 && (s.kin?.talked[ail.who] ?? -Infinity) >= ail.since) {
        ail.tended = true;
        if (random(s.manifest.seed, "tended", ail.who, ail.id) < 0.4) ail.course = "mend";
      }
      if (illnessProgress(ail, clock) < ail.days * 86400) continue;
      list.splice(list.indexOf(ail), 1);
      resolvedInfection(s, ail, ail.who === s.player.id ? s.player : s.actors.find((a) => a.id === ail.who), clock);
      if (s.care?.who === ail.who) delete s.care;
      if (ail.who === s.player.id) {
        if (ail.course === "die") this.die(this.diedOf(ail.id));
        continue;
      }
      const a = s.actors.find((x) => x.id === ail.who);
      if (a && ail.course === "die" && !spare.has(a.id)) this.dies(a, this.diedOf(ail.id));
      // Kin who got through it without you remember that you never came.
      else if (a && ail.course !== "die" && ail.infection?.announced && !ail.cared && kinOf(s).some((k) => k.actor.id === a.id)) this.regard(a, -1);
    }
    // An illness wears the player down as it worsens.
    const p = s.player, sick = ailing(s, p.id, clock);
    if (sick) p.health = Math.min(p.health ?? 100, Math.round(100 - 70 * sick));
    if (s.manifest.survival) {
      this.injured();
      if ((p.hungerDebt ?? 0) >= 2 * 86400) {
        this.hurt(0.25, "prolonged hunger");
        if (p.hungerDebt! < 2 * 86400 + 3600) this.event("Days without enough food are damaging your health.");
      }
      if (p.dead) return;
    }
    const fresh = newCases ? onsets(s, setting, spare) : [];
    list.push(...fresh);
    for (const ail of fresh) if (ail.since <= clock) this.offerCare(ail);
    // One held back while another was being asked about comes next.
    const kin = new Set([s.player.id, ...kinOf(s).map((k) => k.actor.id)]);
    const next = list.find((a) => kin.has(a.who) && !a.asked && a.since <= clock && clock - a.since < 86400 && (!a.infection || a.infection.announced));
    if (next) this.offerCare(next);
    this.laid = undefined;
  }
  danger(pos: Position = this.state.player.pos) {
    const s = this.state;
    const actors = s.actors.filter((a) => a.kind === "human" && distance(a.pos, pos) <= 12 && this.visibleFrom(a.pos, s.player.pos));
    return dangerAt(this.world, { ...s, actors }, pos);
  }

  nearbyDanger() {
    const p = this.state.player.pos;
    return p.space !== "outside" ? [] : ([["north", 0, -16], ["east", 16, 0], ["south", 0, 16], ["west", -16, 0]] as const)
      .map(([bearing, dx, dy]) => ({ bearing, pos: { ...p, x: p.x + dx, y: p.y + dy }, ...this.danger({ ...p, x: p.x + dx, y: p.y + dy }) }));
  }

  /** Robbers, footpads, press gangs: who stops the player depends on where and
   * when they are. A lonely road is the old danger; a town's dark streets the
   * other. The chance is checked every five minutes out of doors. */
  private roadEncounter() {
    const s = this.state, p = s.player, setting = this.world.pack.setting;
    if (!setting || p.dead || p.pos.space !== "outside" || p.activity === "Sleeping" || p.activity === "Resting" ||
      this.conversing || this.fighting() || s.encounter || s.care || this.waitingCard() || (p.encounterAfter ?? 0) > s.clock) return;
    const risk = this.danger();
    if (risk.threats.length) return;
    const night = risk.reasons.includes("After dark");
    const town = setting.settlement === "city" || setting.settlement === "port";
    const roll = (what: string, hourly: number) => random(s.manifest.seed, what, risk.area, Math.floor(s.clock / 300)) < hourly / 12;
    if (!risk.areaRisk) {
      if (!town || !risk.reasons.includes("Close to buildings")) return;
      if (!night) {
        const cutpurse = cutpurseAt(setting);
        if (cutpurse && (p.inventory.coin ?? 0) > 0 && roll("cutpurse", 0.03 * cutpurse.rate)) {
          const n = Math.min(p.inventory.coin!, 1 + Math.floor(this.rng("cutpurse") * 3));
          p.inventory.coin! -= n;
          p.encounterAfter = s.clock + 6 * 3600;
          this.event(`Someone bumps into you in the crowd. Later you find your purse lighter by ${n} coin${n > 1 ? "s" : ""}.`, "world");
        }
        return;
      }
    }
    const where = risk.areaRisk ? "road" : "street";
    const who = accosterAt(setting, where, s.manifest.seed, `${risk.area}:${Math.floor(s.clock / 86400)}`);
    if (!who) return;
    const base = where === "road" ? risk.hourlyRisk : setting.year >= 1900 ? 0.02 : 0.05;
    if (!roll("roadside", Math.min(0.6, base * who.rate))) return;
    p.encounterAfter = s.clock + 12 * 3600;
    const card = `accost:${who.id}`;
    const stop = () => {
      s.encounter = { card, at: copy(p.pos), clock: s.clock };
      this.event(`${who.label} stop you.`, "world");
      this.offerCard(this.choiceCard(card)!);
    };
    // Just out of sight, so they are seen coming.
    const from = !this.approaching && Array.from({ length: 8 }, (_, i) => {
      const t = ((i + Math.floor(this.rng("robbers") * 8)) * Math.PI) / 4;
      return { x: Math.round(p.pos.x + Math.cos(t) * (SIGHT + 2)), y: Math.round(p.pos.y + Math.sin(t) * (SIGHT + 2)), space: "outside" as const };
    }).find((q) => !this.blocked(q.x, q.y, q.space) && !this.blocked(q.x + 1, q.y, q.space) &&
      this.findRoute(q, this.beside(p.pos), "robber", 5000).path.length);
    if (!from) return stop();
    const [lo, hi] = who.party;
    const n = lo + Math.floor(this.rng("party") * (hi - lo + 1));
    const robbers = Array.from({ length: n }, (_, i) => ({
      ...person(s.manifest.seed, setting, `robber-${s.clock}-${i}`, who.livelihood, "Stranger", "male", 19 + Math.floor(this.rng(`robber:${i}`) * 20), { x: from.x + (i % 3), y: from.y + Math.floor(i / 3) }, s.clock + 900),
      trust: -2,
      lastUpdated: s.clock,
    }));
    for (const a of robbers) {
      s.actors.push(a);
      this.actorsById?.set(a.id, a);
      this.syncActor(a);
    }
    this.event(n === 1 ? "A stranger is heading straight for you." : `${n} strangers are heading straight for you.`, "world");
    this.approaching = { id: robbers[0].id, line: "", until: s.clock + 600, with: robbers.slice(1).map((a) => a.id), onArrive: stop };
    return true;
  }
  /** What the player can do when stopped, by what the accosters want. */
  private accostCard(id: string): ChoiceCard | undefined {
    const who = accosters.find((a) => `accost:${a.id}` === id);
    if (!who) return;
    const coin = this.state.player.inventory.coin ?? 0, take = Math.min(coin, who.aim === "forage" ? 1 : 3);
    const fight: CardChoice = { label: "Fight them", note: "a real fight · there are more of them", then: [{ type: "fight" }], line: `You fought the ${who.label.toLowerCase()}.` };
    const run: CardChoice = {
      label: "Run for it", note: "easier when fed and rested · a fight if they catch you",
      check: { stat: "agility", skill: "wayfaring", odds: who.aim === "press" ? 0.5 : 0.55 },
      then: [{ type: "minutes", n: 10 }, { type: "fatigue", n: 12 }], line: `You got away from the ${who.label.toLowerCase()}.`,
      otherwise: [{ type: "fight" }], otherwiseLine: "They caught you.",
    };
    const choices: CardChoice[] = who.aim === "press"
      ? [
          { label: "Insist you are no seaman", note: "your wits against their quota", check: { stat: "wit", skill: "speech", odds: 0.5 },
            then: [{ type: "minutes", n: 10 }], line: "You talked the press gang out of taking you.",
            otherwise: [{ type: "pressed" }], otherwiseLine: "They took you anyway." },
          run, fight,
        ]
      : [
          take
            ? { label: who.aim === "forage" ? "Give them your food and a coin" : `Hand over ${take} coin${take > 1 ? "s" : ""}`, note: "lose it · avoid a fight",
                then: [{ type: "item", item: "coin", n: -take }, ...(who.aim === "forage" ? [{ type: "forfeit" } as const] : []), { type: "minutes", n: 5 }], line: `You paid the ${who.label.toLowerCase()} and they let you pass.` }
            : { label: "Give them something you carry", note: "lose one item · avoid a fight", then: [{ type: "forfeit" }, { type: "minutes", n: 5 }], line: "You gave up a possession and were allowed to go." },
          run, fight,
        ];
    return { id, slot: "roadside", evidence: who.evidence, text: who.demand, choices };
  }
  /** Refused, or caught running: the accosters set on the player for real. */
  private setUpon() {
    const s = this.state, clock = s.clock;
    for (const a of s.actors) {
      if (!a.id.startsWith("robber-") || a.dead) continue;
      delete a.errand;
      delete a.wayfarer;
      a.offRoutine = true;
      a.terror = { until: clock + 1200, place: a.pos.space, fight: true, strikeAfter: clock + 6, cause: "anger" };
    }
    this.combatUntil = Math.max(this.combatUntil, clock + 1200);
  }
  /** The robbers go their way once it is settled, and are dropped past the next rise. */
  private robbersLeave() {
    const s = this.state, p = s.player.pos;
    for (const a of s.actors) {
      if (!a.id.startsWith("robber-")) continue;
      const d = distance(a.pos, p) || 1;
      a.errand = { to: { x: Math.round(a.pos.x + ((a.pos.x - p.x) / d) * 40), y: Math.round(a.pos.y + ((a.pos.y - p.y) / d) * 40), space: "outside" }, label: "Making off", until: s.clock + 600 };
      a.wayfarer = { until: s.clock + 300 };
    }
  }

  /** Those of the dead player's household who could go on as them: alive,
   * twelve or older, eldest first. */
  private motion: Motion = "still";
  private babyKey?: string;
  private babyRain?: { at: number; wet: boolean };
  private cooed = new Set<string>();
  private syncBaby() {
    const s = this.state, h = this.household(s.player.householdId);
    const key = `${s.player.name}:${h?.id}:${h?.infants ?? 0}`;
    if (key === this.babyKey) return;
    this.babyKey = key;
    if (!h?.infants) delete s.baby;
    else if (!s.baby?.id.startsWith(`${h.id}-`)) {
      const b = newBaby(s, this.world.pack.setting);
      if (b) s.baby = b;
      else delete s.baby;
    }
  }
  private babyStep(b: Baby, elapsed: number, auto: boolean) {
    const s = this.state, p = s.player, before = b.mood, needed = b.need;
    if (b.with !== "player") {
      const carer = this.actorsById?.get(b.with);
      if (!carer || carer.dead) {
        b.with = "player";
        return;
      }
      minded(b, elapsed, canNurse(s, b.with));
      if (b.mood === "crying" && !b.sent) {
        b.sent = true;
        this.event(`${carer.name} sends word: ${b.name} is hungry and will not settle.`);
      }
      return;
    }
    const slot = Math.floor(s.clock / 300);
    if (this.babyRain?.at !== slot) {
      const setting = this.world.pack.setting;
      const sky = weatherAt(skySeed(s.manifest), setting?.climate ?? "temperate", setting?.season ?? "spring", s.clock).condition;
      this.babyRain = { at: slot, wet: foul(sky) };
    }
    babyTime(b, elapsed, {
      motion: p.activity === "Sleeping" ? "work" : this.motion,
      rain: this.babyRain.wet && p.pos.space === "outside",
      nurse: canNurse(s, "player"),
      auto,
    });
    if (auto || (b.mood === before && b.need === needed)) return;
    const why = b.need === "milk" ? `${she(b)} is hungry` : b.need === "wet" ? `the rain is getting to ${her(b)}`
      : b.need === "tired" ? `${she(b)} is worn out and cannot drop off` : b.need === "bored" ? `${she(b)} wants to be moving` : "something startled " + her(b);
    const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
    if (b.mood === "crying" && before !== "crying") this.event(`${b.name} is crying: ${why}.`);
    else if (b.mood === "fussing" && before !== "crying" && (before !== "fussing" || b.need !== needed)) this.event(`${b.name} starts to fuss. ${cap(why)}.`);
    else if (b.mood === "asleep" && before !== "asleep") this.event(`${b.name} has fallen asleep.`);
  }
  /** Whoever is in reach and would mind the baby. */
  private minderNear() {
    const p = this.state.player;
    return minders(this.state)
      .filter((a) => a.pos.space === p.pos.space && distance(a.pos, p.pos) <= 1.6)
      .sort((a, b) => distance(a.pos, p.pos) - distance(b.pos, p.pos))[0];
  }
  tendNow(): (Tend & { label: string }) | undefined {
    const s = this.state, b = s.baby, p = s.player;
    if (!b || p.dead) return undefined;
    const carer = b.with === "player" ? undefined : s.actors.find((a) => a.id === b.with);
    const near = !!carer && carer.pos.space === p.pos.space && distance(carer.pos, p.pos) <= 1.6;
    const t = tendOf(s, this.minderNear()?.id, near);
    if (!t) return undefined;
    const first = (id: string) => { const a = s.actors.find((x) => x.id === id)!; return a.origin?.namePersonal ?? a.name.split(" ")[0]; };
    const label = t.kind === "take" ? `Take ${b.name} back from ${first(t.who)}`
      : t.kind === "give" ? `Give ${b.name} to ${first(t.who)}`
      : t.kind === "cover" ? `Cover ${b.name} from the rain`
      : t.kind === "nurse" ? `Feed ${b.name}`
      : t.kind === "rock" ? `Rock ${b.name}`
      : `Play with ${b.name}`;
    return { ...t, label };
  }
  private tend() {
    const s = this.state, b = s.baby!, t = this.tendNow()!;
    const S = she(b)[0].toUpperCase() + she(b).slice(1);
    if (t.kind === "give") {
      const a = s.actors.find((x) => x.id === t.who)!;
      b.with = a.id;
      delete b.sent;
      delete b.need;
      b.calm = Math.max(b.calm, 70);
      b.mood = b.mood === "asleep" ? "asleep" : "watching";
      this.cue(a.id, "take", s.player.pos);
      this.advance(30);
      this.event(`You hand ${b.name} to ${a.name}.${canNurse(s, a.id) ? "" : ` ${S} will want you back when ${she(b)} is hungry.`}`);
    } else if (t.kind === "take") {
      const a = s.actors.find((x) => x.id === t.who)!;
      b.with = "player";
      delete b.sent;
      b.still = b.lull = 0;
      this.cue("player", "take", a.pos);
      this.advance(30);
      this.event(`${a.name} hands ${b.name} back to you.${b.need === "milk" ? ` ${S} is hungry.` : ""}`);
    } else if (t.kind === "cover") {
      b.covered = true;
      b.wet = 0;
      b.calm = Math.min(100, b.calm + 25);
      this.advance(6);
      this.event(`You pull a cloth up over ${b.name}'s head.`);
    } else if (t.kind === "nurse") {
      this.advance(480);
      b.milk = 0;
      b.calm = 95;
      delete b.need;
      b.mood = b.tired >= 50 ? "asleep" : "watching";
      b.still = b.lull = 0;
      this.event(`You stop and feed ${b.name}.${b.mood === "asleep" ? ` ${S} falls asleep before ${she(b)} has finished.` : ""}`);
    } else if (t.kind === "rock") {
      const hungry = b.need === "milk";
      this.advance(20);
      b.calm = Math.min(hungry ? 45 : 100, b.calm + 30);
      b.lull += 50;
      if (!hungry && b.need !== "wet" && b.calm >= 55) {
        const sleepy = b.tired >= 60;
        delete b.need;
        b.mood = sleepy ? "asleep" : "watching";
        if (sleepy) b.lull = b.still = 0;
        this.event(sleepy ? `You sway until ${b.name} goes heavy and sleeps.` : `${b.name} quiets.`);
      } else {
        b.mood = b.calm < 20 ? "crying" : "fussing";
        if (hungry && b.calm >= 45) this.event(`Rocking only does so much: ${b.name} is hungry.`);
      }
    } else {
      b.played = s.clock;
      b.calm = 100;
      this.cue("player", "warm");
      this.advance(10);
      const lines = [
        `${b.name} grabs your finger and will not let go.`,
        `You pull a face over your shoulder, and ${b.name} laughs.`,
        `${b.name} pats your neck with a wet hand.`,
        `You hum, and ${b.name} hums something back.`,
      ];
      this.event(lines[Math.floor(this.rng("play") * lines.length)]);
    }
  }
  private graveLine(o: WorldObject) {
    const s = this.state, b = burials(s.households ?? [], s.objects).get(o.id);
    const head = b?.household.members[0];
    const name = head === "player" ? undefined : s.actors.find((a) => a.id === head && !a.dead)?.name;
    return graveLine(o, b, this.world.pack.setting?.year ?? 0, name, head === "player");
  }
  heirs() {
    const s = this.state, h = this.household(s.player.householdId);
    return s.actors.filter((a) => a.kind === "human" && !a.dead && (a.age ?? 0) >= 12 && !!h?.members.includes(a.id))
      .sort((a, b) => (b.age ?? 0) - (a.age ?? 0));
  }
  /** Goes on as one of the dead player's household: their name, body, place
   * and memories become the player's, and the household, plot, record and
   * year carry on. The id stays "player"; every tie to the heir is moved
   * onto it, and the dead go into the household's history. */
  becomeKin(id: string) {
    const s = this.state, dead = s.player, heir = this.heirs().find((a) => a.id === id);
    const h = this.household(dead.householdId);
    if (!dead.dead || !heir || !h) return false;
    const year = this.world.pack.setting?.year;
    if (year !== undefined) (h.history ??= []).push({ year, kind: "died", name: dead.name, cause: dead.dead });
    h.members = h.members.filter((m) => m !== id);
    s.actors = s.actors.filter((a) => a.id !== id);
    for (const a of s.actors)
      a.relations = (a.relations ?? []).filter((r) => r.other !== "player").map((r) => (r.other === id ? { ...r, other: "player" } : r));
    const { dead: _d, errand: _e, ...body } = heir;
    s.player = {
      ...body,
      id: "player",
      householdId: h.id,
      relations: (heir.relations ?? []).filter((r) => r.other !== "player"),
      stats: rollStats(s.manifest.seed, heir),
      knownResources: dead.knownResources ?? [],
      health: 100,
      activity: "Exploring",
    };
    s.ailments = (s.ailments ?? []).filter((a) => a.who !== "player").map((a) => (a.who === id ? { ...a, who: "player" } : a));
    s.bonds = s.bonds?.filter((b) => b.with !== id);
    if (s.baby?.with === id) s.baby.with = "player";
    if (s.plot) for (const [role, who] of Object.entries(s.plot.cast)) if (who === id) delete s.plot.cast[role];
    s.relationships = undefined;
    s.kin = undefined;
    s.care = undefined;
    s.workday = undefined;
    if (s.economy) delete s.economy.work;
    s.goalDay = undefined;
    s.lifeAim = undefined;
    // A new life gets its own trouble once the old one is over.
    if (s.plot?.ended) {
      s.plot = undefined;
      startPlot(s, this.world.pack.setting, undefined, (year ?? 0) + 1, this.world.activitySites);
    }
    ensureLifeAim(s, this.world.pack.setting);
    s.introduced = false;
    this.routes.delete(id);
    this.laid = undefined;
    this.cards.length = 0;
    this.event(`You go on as ${s.player.name}.`, "system");
    return true;
  }
  /** Whether a crash at this speed kills: no chance below `from` cells a
   * second, rising with the square of the excess over `span`, up to `cap`. */
  private crashKills(speed: number, from: number, span: number, cap: number) {
    if (!this.state.manifest.hazards || speed <= from) return false;
    return this.rng(`crash:${this.state.clock}`) < Math.min(cap, ((speed - from) / span) ** 2);
  }
  /** "of the bloody flux": how an illness kills, in the place's words. */
  private diedOf(ailment: string) {
    const def = ailmentDef(ailment);
    return def.died.replace("{name}", nameFor(def, this.world.pack.setting));
  }
  /** The player dies, of an illness, a fall, the water. */
  private die(cause: string) {
    const p = this.state.player;
    if (p.dead) return;
    p.health = 0;
    p.dead = cause;
    p.activity = "Dead";
    this.pendingCollapse = undefined;
    this.event(`You die${/^(mauled|gored|taken) /.test(cause) ? `, ${cause}` : /^(of|from|in) /.test(cause) ? ` ${cause}` : ` from ${cause}`}.`);
  }
  /** Someone dies of an illness: gone from the world, written into their
   * household's history, and a card if they were the player's own. */
  private dies(a: Actor, how: string) {
    const s = this.state, year = this.world.pack.setting?.year;
    const own = kinOf(s).find((k) => k.actor.id === a.id);
    const word = own && kinWord(own.kind, a);
    const h = this.household(a.householdId);
    const home = !!h?.members.includes(s.player.id);
    if (h) {
      h.members = h.members.filter((id) => id !== a.id);
      if (year !== undefined) (h.history ??= []).push({ year, kind: "died", name: a.name, cause: how, ...(home && word ? { as: word } : {}) });
      h.mourning = { name: a.name, since: s.clock, until: s.clock + 3 * 86400 };
    }
    a.dead = how;
    // Whoever is near sees it: the household and kin weep, anyone else starts back.
    for (const x of s.actors)
      if (x.id !== a.id && x.kind === "human" && x.pos.space === a.pos.space && Math.hypot(x.pos.x - a.pos.x, x.pos.y - a.pos.y) <= 9)
        this.cue(x.id, x.householdId && x.householdId === a.householdId ? "cry" : "shock", a.pos);
    if (own || home) this.cue("player", "sag", a.pos);
    else if (s.player.pos.space === a.pos.space && Math.hypot(s.player.pos.x - a.pos.x, s.player.pos.y - a.pos.y) <= 9) this.cue("player", "shock", a.pos);
    s.actors = s.actors.filter((x) => x.id !== a.id);
    this.routes.delete(a.id);
    if (own || home) this.bring({ kind: "turn", title: "A Death", text: `${a.name}${word ? `, your ${word},` : ""} has died ${how}.` });
    else this.event(`Word goes round that ${a.name} has died ${how}.`, "social");
  }
  /** The opening card, once a life: who and where you are, and the plot. */
  private introduce() {
    const s = this.state, setting = this.world.pack.setting;
    const place = settlementName(this.world.pack.name);
    s.introduced = true;
    const intro = composeIntro(s, setting, place);
    this.cards.unshift({
      kind: "title",
      title: s.plot && plotKnown(s.plot) ? s.plot.title : place,
      text: introText(intro),
      intro,
      aim: s.plot && !s.plot.ended && plotKnown(s.plot) ? s.plot.aim?.text ?? s.lifeAim?.text : s.lifeAim?.text,
    });
  }
  /** Who runs to tell you: the nearest of the household able to, else of the cast, never the one it is about. */
  private messenger(plot: PlotState, about?: string) {
    const s = this.state, p = s.player.pos, h = this.household(s.player.householdId);
    const able = (a: Actor) => !a.dead && a.id !== s.player.id && a.id !== about && (a.age ?? 30) >= 8 && a.id !== plot.cast.kin;
    const near = (ids: string[]) => ids.map((id) => this.actorsById?.get(id)).filter((a): a is Actor => !!a && able(a))
      .sort((a, b) => distance(a.pos, p) - distance(b.pos, p))[0];
    return (near(h?.members ?? []) ?? near(Object.values(plot.cast)))?.id;
  }
  private withinPlotReach(id: string) {
    const actor = this.actorsById?.get(id) ?? this.state.actors.find((a) => a.id === id);
    return !!actor && !actor.dead && distance(this.state.player.pos, actor.pos) <= 2.5 && this.visible(actor.pos);
  }
  private atPlotScene(plot: PlotState, scene: PlotScene) {
    if (scene === "workplace") {
      const { pos, work } = this.state.player;
      const employer = this.world.activitySites?.("player")?.employment;
      if (employer?.kind === "hospital") {
        if (pos.space !== employer.id) return false;
        if (plot.id !== "shift" || livelihoodOf(this.world.pack, this.state.player)?.activity !== "Tending the sick") return true;
        const room = this.interiorOf(pos.space), ward = roomAt(room, pos.x, pos.y);
        const peer = this.state.actors.find(a => a.id === plot.cast.friend)?.pos;
        return ward?.role === "ward" && peer?.space === pos.space && roomAt(room, peer.x, peer.y) === ward;
      }
      if (employer?.kind === "school") return pos.space === employer.id;
      if (distance(pos, work) <= 6) return true;
      if (pos.space === "outside") return false;
      if (employer) return employer.id === pos.space;
      const place = this.world.place(pos.space);
      return !!place && distance({ ...place.entrance, space: "outside" }, work) <= 2;
    }
    if (scene === "shore" || scene === "field") {
      const t = this.trade(), place = t && this.findPlace(scene, t), p = this.state.player.pos;
      return !place || (p.space === "outside" && distance(p, place.pos) <= 10);
    }
    if (scene !== "doorstep") return this.withinPlotReach(plot.cast[scene]);
    const p = this.state.player, h = this.household(p.householdId);
    const door = this.farmDoor(h);
    return door?.space === "outside" && distance(p.pos, door) <= 2.5 && this.visible(door);
  }
  private plotQuestionId(plot: PlotState) {
    return plot.asking?.scene ? `plot:${plot.id}:${plot.asking.line}` : `plot:${plot.id}`;
  }
  canShowCard(card: PlotCard) {
    const scene = card.scene, plot = this.state.plot, q = card.choose && this.question(card.choose.card);
    // A question still queued when it lapses (its day over while asleep, say) would only be refused.
    if (!scene) return !q?.gone;
    return !!plot && !plot.ended && plot.id === scene.plot && plot.began === scene.began &&
      this.atPlotScene(plot, scene.at) && (!card.speaker || this.withinPlotReach(card.speaker)) && (!q || (!q.gone && !q.away));
  }
  private askPlot(plot: PlotState) {
    const s = this.state, a = plot.asking;
    if (!a || plot.ended || (plotTemplate(plot)?.journal && !a.scene)) return false;
    const scene = a.scene, card = this.plotQuestionId(plot), p = s.player.pos;
    if (scene && (s.clock >= plot.deadline || !this.atPlotScene(plot, scene))) return false;
    if (scene && a.by && !this.withinPlotReach(a.by)) {
      const by = this.actorsById?.get(a.by);
      if (!this.approaching && by && !by.dead) {
        this.approaching = {
          id: by.id, line: "", until: Math.min(s.clock + 1800, plot.deadline),
          valid: () => s.plot === plot && !plot.ended && plot.asking === a && this.atPlotScene(plot, scene),
          onArrive: () => this.askPlot(plot),
        };
      }
      return false;
    }
    a.at = this.state.clock;
    a.shown = true;
    if ([...this.cards, ...this.held].some((c) => c.choose?.card === card)) return true;
    // Family on their way over would arrive on top of the question; they come another time.
    const k = s.kin;
    if (k) {
      if (k.waiting && this.approaching?.id === k.waiting.id && !this.approaching.onArrive) this.approaching = k.waiting = undefined;
      k.last = s.clock;
    }
    const stats = this.stats(), by = a.by && this.actorsById?.get(a.by);
    const speaker = scene ? a.by : by && !by.dead && distance(by.pos, p) <= 8 ? by.id : undefined;
    if (scene && speaker && !plot.fired.includes(`offered:${a.line}`)) {
      plot.fired.push(`offered:${a.line}`);
      syncPlotAim(s, plot);
    }
    this.bring({
      kind: speaker ? "speech" : "turn", title: plot.title, text: plotLine(plot, a.line, s), moment: speaker && scene === "workplace" ? undefined : a.line, focus: a.focus, speaker,
      ...(scene ? { scene: { plot: plot.id, began: plot.began, at: scene } } : {}),
      choose: { card, choices: a.choices.map((c, index) => ({
        index, label: plotLine(plot, `${c.id}:label`, s), minutes: c.minutes,
        odds: c.check && this.plotOdds(plot, c.check, stats),
      })) },
    });
    return true;
  }
  private plotOdds(plot: PlotState, check: NonNullable<PlotChoice["check"]>, stats: Stats) {
    const stat = (check.stat.startsWith("{") ? plot.words[check.stat.slice(1, -1)] : check.stat) as keyof Stats;
    return oddsOf({ ...check, stat }, stats, check.skill ? this.skillLevel(check.skill) : 0);
  }
  private plotChoose(id: string, n: number) {
    const s = this.state, plot = s.plot!, ask = plot.asking!, c = ask.choices[n];
    delete plot.asking;
    const won = !c.check || this.rng(`${id}:${plot.fired.length}`) < this.plotOdds(plot, c.check, this.stats());
    plot.fired.push(c.id);
    if (ask.scene) (plot.firedAt ??= {})[c.id] = s.clock;
    if (!won) plot.fired.push(`${c.id}:failed`);
    const line = plotLine(plot, won ? `${c.id}:then` : `${c.id}:failed`, s);
    (s.record ??= []).push({ day: Math.floor(s.clock / 86400), clock: s.clock, card: id, choice: n, line });
    this.lastChoice = line ? { card: id, line, won: c.check ? won : undefined, changes: [] } : undefined;
    if (line) this.event(line);
    this.runPlot();
    if (c.minutes) this.advance(c.minutes * 60);
  }
  private runPlot(speaker?: string) {
    const s = this.state, plot = s.plot!, g = plot.gathering;
    const journal = plotTemplate(plot)?.journal, wasKnown = plotKnown(plot), fired = plot.fired.length;
    if (journal && !plot.asking?.scene) delete plot.asking;
    const ask = plot.asking, by = ask?.by && this.actorsById?.get(ask.by);
    const urgent = !!plotTemplate(plot)?.urgent, free = this.plotMayCall(plot);
    this.plotVisits = this.plotVisits.filter((v) => v.plot === plot.id && !plot.ended);
    if (free && !this.approaching && this.plotVisits.length) {
      const v = this.plotVisits.shift()!;
      if (this.actorsById?.get(v.id) && !this.actorsById.get(v.id)!.dead) this.approaching = { id: v.id, line: v.line, until: s.clock + 7200 };
    }
    if (ask?.due !== undefined && s.clock >= ask.due && free) {
      // Brought by the one it is about; if they have not found you in half an hour, it comes anyway.
      delete ask.due;
      ask.at = s.clock;
      if (by && !by.dead && !this.approaching) this.approaching = { id: by.id, line: "", until: s.clock + 1800, onArrive: () => this.askPlot(plot) };
      else this.askPlot(plot);
    }
    // A decision put away unanswered comes back after half an hour, or three hours unless it is
    // an emergency; one waiting on a place comes when you get there.
    else if (ask && ask.due === undefined && !(ask.scene === "workplace" && ask.shown) &&
      ((s.clock >= ask.at + (urgent ? 1800 : 3 * 3600) && free) || (ask.scene && !ask.shown && this.atPlotScene(plot, ask.scene)))) this.askPlot(plot);
    // People set out a little early, so the place is full when it starts.
    if (g && s.clock >= g.start - 1200 && s.clock < g.until) {
      if (!g.met) this.convene(plot, g);
      const p = s.player.pos;
      for (const a of s.actors)
        if (a.errand?.label === g.label && distance(a.pos, a.errand.to) > 2 && (a.pos.space !== p.space || distance(a.pos, p) > 20) && distance(a.errand.to, p) > 20)
          this.moveActor(a, copy(a.errand.to));
      if (s.clock >= g.start && !plot.fired.includes("came") && (p.space === "outside" ? distance(p, g.at) <= 6 : p.space === g.place)) plot.fired.push("came");
    }
    if (g?.props && s.clock >= g.until) {
      const set = new Set(g.props);
      s.objects = s.objects.filter((o) => !set.has(o.id));
      delete g.props;
    }
    const scene = { at: (scene: PlotScene) => this.atPlotScene(plot, scene), speaker, working: this.working && (this.working.at ?? "") };
    const fate = plot.refs?.beast && this.predatorFate(plot.refs.beast);
    if (fate && fate !== "alive" && !plot.fired.includes("beast:slain") && !plot.fired.includes(`beast:${fate}`)) plot.fired.push(`beast:${fate}`);
    for (const e of stepPlot(s, scene)) {
      const who = "role" in e ? s.actors.find((a) => a.id === plot.cast[e.role]) : undefined;
      if (e.type === "card")
        this.bring({
          kind: e.from ? "speech" : "turn", title: plot.title, text: plotLine(plot, e.line, s), moment: e.line, focus: e.focus && plot.cast[e.focus],
          speaker: e.from && plot.cast[e.from], ...(e.at ? { scene: { plot: plot.id, began: plot.began, at: e.at } } : {}),
        });
      else if (e.type === "note") this.event(plotLine(plot, e.line, s), "social");
      else if (e.type === "approach" && who) {
        // A seizure that cleared the debt is told by the ending, not by "the rest is still owed".
        if (e.line === "seize" && (plot.owed ?? 0) <= 0) continue;
        const line = plotLine(plot, e.line, undefined, stanceOf(statsOf(s.manifest.seed, who), who.trust));
        if (!free) this.plotVisits.push({ plot: plot.id, id: who.id, line });
        // Someone else already on their way keeps their errand; this is said without the walk.
        else if (this.approaching) this.bring({ kind: "speech", title: plot.title, text: line, speaker: who.id });
        else this.approaching = { id: who.id, line, until: s.clock + 7200 };
        if (s.kin) s.kin.last = s.clock;
      }
      else if (e.type === "regard" && who) this.regard(who, e.delta);
      else if (e.type === "seize" && who) {
        const h = this.household(s.player.householdId);
        const store = h && s.objects.find((o) => o.id === h.storeId);
        if (store) {
          const before = plot.owed ?? 0;
          this.settle((store.inventory ??= {}), who, Object.keys(store.inventory));
          plot.seized = (plot.seized ?? 0) + before - (plot.owed ?? 0);
        }
      } else if (e.type === "walk-off" && who) this.walkOff(who, e.to);
      else if (e.type === "extend") plot.deadline += e.hours * 3600;
      else if (e.type === "loose") {
        const id = this.loosePredator(plot.words.species, e.as === "maneater"
          ? { maneater: { name: plot.words.beast, plot: plot.id } }
          : { stockRaid: { at: this.keptPen(), plot: plot.id, night: true } });
        if (id) (plot.refs ??= {}).beast = id;
      }
      else if (e.type === "owe" && plot.owed) plot.owed = Math.max(1, Math.round(plot.owed * e.times));
      else if (e.type === "choose") {
        // The day's first decision waits a minute or three of play.
        const by = e.from ? plot.cast[e.from] : e.brought ? this.messenger(plot, e.focus && plot.cast[e.focus]) : undefined;
        const due = !e.at && s.clock - plot.began < 1800 ? plot.began + 1200 + Math.floor(this.rng(`${plot.id}:due`) * 2400) : !e.at && ((e.brought && by) || !urgent) ? s.clock : undefined;
        plot.asking = { line: e.line, focus: e.focus && plot.cast[e.focus], by, choices: e.choices, at: s.clock, scene: e.at, ...(due ? { due } : {}) };
        if (!due) this.askPlot(plot);
      }
      else if (e.type === "gather") this.appoint(plot, e);
    }
    if (journal && fired !== plot.fired.length && plotKnown(plot)) {
      if (!wasKnown) plot.aim = s.lifeAim;
      syncPlotAim(s, plot);
    }
    const ending = endPlot(s, scene);
    if (ending && journal) delete plot.asking;
    if (ending && plot.refs?.beast) s.fauna = s.fauna?.filter((g) => g.id !== plot.refs!.beast);
    if (ending && plotKnown(plot)) {
      const line = plotLine(plot, ending.id, s);
      if (ending.quiet) this.event(line, "social");
      else this.bring({ kind: "ending", title: plot.title, text: line, ending: ending.id });
      (s.record ??= []).push({ day: Math.floor(s.clock / 86400), clock: s.clock, card: `plot:${ending.id}`, choice: -1, line });
    }
  }
  /** Walks the player to the plot's gathering and waits there until it starts.
   * Anything that comes up on the way, a card or someone coming over, stops the wait. */
  private attend() {
    const s = this.state, p = s.player, g = s.plot!.gathering!;
    const scene = g.scene && sceneFor(this.world.pack.setting, g.scene, s.plot?.words);
    const yours = scene?.spots.find((o) => o.role === "you");
    const spot = yours ? { x: g.at.x + yours.dx, y: g.at.y + yours.dy, space: "outside" } : { x: g.at.x, y: g.at.y + 2, space: "outside" };
    const door = p.pos.space !== "outside" && this.world.place(p.pos.space)?.entrance;
    const from = door ? { ...door, space: "outside" } : p.pos;
    // About walking pace, a metre a cell.
    const walk = Math.round(distance(from, spot) / 1.3);
    const cards = this.cards.length, approaching = this.approaching;
    p.pos = this.blocked(spot.x, spot.y, "outside") ? { ...g.at, space: "outside" } : spot;
    this.advance(Math.max(60, walk));
    while (s.clock < g.start && !p.dead && this.cards.length === cards && this.approaching === approaching)
      this.advance(Math.min(600, g.start - s.clock));
    if (p.dead) return;
    this.event(s.clock < g.start ? "You go over to wait, but something comes up." : s.clock - g.start > 600 ? "You arrive late; it has already begun." : "You arrive as it begins.");
  }
  /** Fixes where and when a plot's people will meet. Before the authority
   * that is the court's building if the place has one, else the keeper's door. */
  private appoint(plot: PlotState, e: Extract<Effect, { type: "gather" }>) {
    const s = this.state, court = e.at === "authority", common = court || e.at === "green";
    const office = orderKeeper(this.world.pack.setting);
    const whose = common ? this.keeper() : s.actors.find((a) => a.id === plot.cast[e.at]);
    const hall = common ? this.world.places.find((p) => office.hall?.test(p.name)) ?? this.world.places.find((p) => AUTHORITY.test(p.name)) : undefined;
    const residence = whose && this.household(whose.householdId)?.residence;
    const place = hall ?? this.world.places.find((p) => p.id === residence);
    const scene = (plot.words.scene as Occasion | undefined) ?? e.scene;
    const ground = this.townGround(scene, plot.words, !!hall);
    if (ground?.exact) plot.words.ground = "1";
    else delete plot.words.ground;
    const at = ground?.at ?? (e.at === "edge" ? this.townEdge() : place ? { ...doorApproach(place), space: "outside" } : whose?.home.space === "outside" ? copy(whose.home) : undefined);
    if (!at) return;
    const day = Math.floor(s.clock / 86400) * 86400;
    const next = (hour: number, lead: number) => day + hour * 3600 + (s.clock + lead > day + hour * 3600 ? 86400 : 0);
    const start = typeof e.when === "number" ? Math.round((s.clock + e.when * 3600) / 900) * 900
      : e.when === "deadline" ? plot.deadline : e.when === "evening" ? next(18, 1800) : next(9, 3600);
    const hour = ((start - day) / 3600) % 24, part = typeof e.when === "number" ? (hour < 11 ? "morning" : hour < 13 ? "midday" : hour < 17 ? "afternoon" : "evening") : e.when;
    plot.words.meet = e.when === "deadline" ? plot.words.due ?? "" : `${start - day < 86400 ? part === "midday" ? "at" : "this" : "tomorrow"} ${part}`;
    if (court && whose) {
      plot.cast.official ??= whose.id;
      plot.words.keeper = whose.name;
    }
    plot.deadline = start;
    const clearing = ground?.exact ? at : this.clearing(at, sceneFor(this.world.pack.setting, scene, plot.words));
    plot.gathering = { at: clearing ?? at, place: ground ? undefined : place?.id, start, until: start + 3 * 3600, label: plotLine(plot, e.label), ...(clearing ? { scene } : {}) };
    if (e.aim && s.lifeAim) s.lifeAim = { ...s.lifeAim, text: plotLine(plot, e.aim), subjects: Object.values(plot.cast) };
  }
  /** The town's own ground for an occasion, if it keeps one: the wrestling
   * ring, the assembly ground where there is no hall, the burial ground, the
   * market ground, else the market stalls to set up beside. `exact` when the
   * scene lands on furniture laid out for it. */
  private townGround(scene: Occasion, words: Record<string, string>, hall: boolean): { at: Position; exact: boolean } | undefined {
    const setting = this.world.pack.setting, s = this.state;
    if (!setting) return;
    const me = s.player.pos.space === "outside" ? s.player.pos : { ...(this.world.place(s.player.pos.space)?.entrance ?? s.player.pos), space: "outside" };
    const nearest = (test: (o: import("./types").WorldObject) => boolean) =>
      s.objects.filter(test).sort((a, b) => distance(a.pos, me) - distance(b.pos, me))[0];
    const ids = scene === "match" && words.ring ? ["venue.wrestling-ground"] : scene === "hearing" && !hall ? ["venue.kgotla", "venue.assembly"]
      : scene === "graves" ? ["burial"] : scene === "market" ? ["venue.market-ground"] : [];
    for (const id of ids) {
      const key = nearest((o) => o.id === `${id}-ground`), first = groundFor(setting, id)?.props[0];
      if (key && first) return { at: { x: key.pos.x - first.dx, y: key.pos.y - first.dy, space: "outside" }, exact: true };
    }
    const stall = scene === "market" && nearest((o) => o.prop === "marketCounter");
    if (stall) return { at: { ...stall.pos, space: "outside" }, exact: false };
  }
  /** Past the last houses: a few steps beyond the door farthest from the middle of the place. */
  private townEdge(): Position | undefined {
    const doors = this.world.places.filter((p) => p.entrance).map((p) => p.entrance);
    if (!doors.length) return;
    const mx = doors.reduce((t, d) => t + d.x, 0) / doors.length, my = doors.reduce((t, d) => t + d.y, 0) / doors.length;
    const far = doors.reduce((a, b) => (Math.hypot(b.x - mx, b.y - my) > Math.hypot(a.x - mx, a.y - my) ? b : a));
    const d = Math.hypot(far.x - mx, far.y - my) || 1;
    return { x: Math.round(far.x + ((far.x - mx) / d) * 10), y: Math.round(far.y + ((far.y - my) / d) * 10), space: "outside" };
  }
  /** Open, level ground near `door` where every cell of the scene is free,
   * none of it on the doorstep. */
  private clearing(door: Position, scene?: Scene) {
    if (!scene) return;
    // A ring lies over the cells behind its anchor as well as its own.
    const under = scene.props.filter((o) => propDefs[o.prop]?.underfoot)
      .flatMap((o) => [-2, -1, 0, 1, 2].flatMap((dx) => [-3, -2, -1].map((dy) => ({ dx: o.dx + dx, dy: o.dy + dy }))));
    const cells = [...scene.props, ...scene.spots, ...under];
    const level = (x: number, y: number) => this.world.topography?.(x, y)?.height ?? 0;
    // Ground behind a building is under its roof in this view, a doorway is
    // for walking through, and a town wall's towers stand out past its cells.
    const kept = new Set<string>();
    for (const b of this.world.places) {
      if (Math.abs(b.x - door.x) > 24 || Math.abs(b.y - door.y) > 24) continue;
      for (const p of buildingRoofCells(b.sprite, b)) kept.add(`${p.x},${p.y}`);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) kept.add(`${b.entrance.x + dx},${b.entrance.y + dy}`);
    }
    const nearWall = (x: number, y: number) => {
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (this.wallAt(x + dx, y + dy, "outside")) return true;
      return false;
    };
    // A clear step all round, so the company does not press against a stall or a fence.
    const open = (x: number, y: number) => {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (this.blocked(x + dx, y + dy, "outside")) return false;
      return true;
    };
    for (let r = 3; r <= 16; r++)
      for (let dx = -r; dx <= r; dx++)
        for (let dy = -r; dy <= r; dy++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = door.x + dx, y = door.y + dy, h = level(x, y);
          if (cells.every((c) => open(x + c.dx, y + c.dy) && level(x + c.dx, y + c.dy) === h && !kept.has(`${x + c.dx},${y + c.dy}`) && !nearWall(x + c.dx, y + c.dy) &&
            distance({ x: x + c.dx, y: y + c.dy, space: "outside" }, door) >= 2))
            return { x, y, space: "outside" };
        }
  }
  /** Those named in the plot and the nearest few neighbours stop what they
   * are doing and take their places: the one hosting or judging at the head,
   * the other side of a case before them, one place kept for the player. */
  private convene(plot: PlotState, g: NonNullable<PlotState["gathering"]>) {
    const s = this.state, at = g.at;
    g.met = true;
    const scene = g.scene && sceneFor(this.world.pack.setting, g.scene, s.plot?.words);
    if (scene) {
      g.props = [];
      scene.props.forEach(({ prop, dx, dy, v }, i) => {
        const pos = { x: at.x + dx, y: at.y + dy, space: "outside" };
        const sprite = v === undefined ? propSprite(prop) : propSprite(prop)?.replace(/-\d+$/, `-${v}`);
        // The town's own ground already has it standing there.
        if (!sprite || this.blocked(pos.x, pos.y, "outside") || s.objects.some((o) => o.prop === prop && o.pos.x === pos.x && o.pos.y === pos.y)) return;
        const id = `gathering-${g.start}-${i}`;
        s.objects.push({ id, prop, name: propDefs[prop].name, kind: "monument", sprite, inventory: {}, pos });
        g.props!.push(id);
      });
    }
    const payee = plot.cast[plotTemplate(plot)?.payee ?? "creditor"];
    const head = g.scene === "hearing" ? plot.cast.official ?? payee : g.scene === "match" ? plot.cast.rival ?? payee : payee;
    const named = new Set([...Object.values(plot.cast), ...Object.values(plot.refs ?? {})]);
    const free = (a: Actor) => a.kind === "human" && !a.dead && a.id !== s.player.id && !a.terror && !a.tends && !a.guard && !a.mount && (a.age ?? 30) >= 13 && !this.laidUp(a.id);
    const spots = (scene?.spots ?? []).filter((p) => p.role !== "you");
    const cast = s.actors.filter((a) => named.has(a.id) && free(a));
    // Enough to fill the places and two or three standing round, no more,
    // called out of the nearest houses as well as off the street.
    const from = (a: Actor): Position | undefined => {
      const door = a.pos.space === "outside" ? undefined : this.world.place(a.pos.space)?.entrance;
      return a.pos.space === "outside" ? a.pos : door && { ...door, space: "outside" };
    };
    const people = [
      ...cast,
      ...s.actors
        .filter((a) => !named.has(a.id) && free(a) && from(a))
        .sort((x, y) => distance(from(x)!, at) - distance(from(y)!, at))
        .slice(0, Math.max(3, spots.length + 2 - cast.length)),
    ];
    const take = (who?: string, role?: string) => {
      const i = spots.findIndex((p) => p.role === role);
      const a = people.find((x) => x.id === who);
      if (i < 0 || !a) return;
      place(a, spots.splice(i, 1)[0]);
      people.splice(people.indexOf(a), 1);
    };
    const place = (a: Actor, p?: (typeof spots)[number], to?: Position) => {
      const inside = a.pos.space !== "outside" ? this.world.place(a.pos.space) : undefined;
      if (inside) this.moveActor(a, { ...doorApproach(inside), space: "outside" });
      a.errand = p
        ? { to: { x: at.x + p.dx, y: at.y + p.dy, space: "outside" }, label: g.label, until: g.until, pose: p.pose, face: { x: at.x + p.face[0], y: at.y + p.face[1] } }
        : { to: to ?? copy(at), label: g.label, until: g.until, face: { x: at.x, y: at.y } };
      a.activity = g.label;
      a.offRoutine = true;
      this.routes.delete(a.id);
    };
    take(head, "head");
    if (g.scene === "hearing") take(payee, "party");
    for (const p of spots.filter((p) => !p.role || p.role === "head" || p.role === "party")) {
      const a = people.shift();
      if (!a) break;
      place(a, p);
    }
    // Anyone left over stands round the edge.
    const ring: Position[] = [];
    for (let r = 6; r <= 8 && ring.length < people.length; r++)
      for (let dx = -r; dx <= r; dx += 2)
        for (let dy = -r; dy <= r; dy += 2)
          if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !this.blocked(at.x + dx, at.y + dy, "outside"))
            ring.push({ x: at.x + dx, y: at.y + dy, space: "outside" });
    people.forEach((a, i) => place(a, undefined, ring[Math.floor((i * ring.length) / people.length)]));
  }
  /** The player's own people: whether one of them has reason to come over,
   * and what it costs to leave them unanswered. */
  private kinStep(clock: number) {
    const s = this.state, p = s.player;
    const k = (s.kin ??= { since: clock, said: {}, talked: {} });
    const h = this.household(p.householdId);
    if (h && (p.pos.space === h.residence || (p.pos.space === "outside" && distance(p.pos, h.home) < 8))) k.home = clock;
    const wait = k.waiting;
    if (wait && clock - wait.at >= 3600 && this.approaching?.id !== wait.id) {
      const a = s.actors.find((x) => x.id === wait.id);
      if (a && (k.talked[wait.id] ?? -1) < wait.at) {
        this.regard(a, -1, "refuse");
        a.memories.push("Went to the player and was not answered");
      }
      k.waiting = undefined;
    }
    const hour = Math.floor(clock / 3600) % 24;
    const since = clock - (k.last ?? -Infinity);
    if (this.approaching || p.dead || hour < 6 || hour >= 21 || since < 5400) return;
    const morning = Math.floor((clock - 6 * 3600) / 86400) * 86400 + 6 * 3600;
    const today = Object.entries(k.said).filter(([key, at]) => at >= morning && !key.endsWith(":plot")).length;
    // Past three calls a day, three hours apart, or with work in hand, only
    // hunger and the plot bring anyone over.
    const urgent = today >= 3 || since < 3 * 3600 || !!this.working || !!this.waitingCard();
    const store = h && s.objects.find((o) => o.id === h.storeId);
    const food = Object.entries(store?.inventory ?? {}).reduce((n, [id, c]) => n + (this.item(id)?.edible ? c ?? 0 : 0), 0);
    const free = this.mayCall(clock);
    const call = kinCall(s, k, clock, food, (id) => !!this.laidUp(id), urgent || !free);
    if (!call || (call.need === "plot" && !free && !(s.plot && this.plotMayCall(s.plot)))) return;
    k.said[`${call.id}:${call.need}`] = clock;
    k.last = clock;
    k.waiting = { id: call.id, need: call.need, at: clock };
    this.approaching = { id: call.id, line: call.line, until: clock + 3600, title: this.actorsById?.get(call.id)?.name };
  }
  /** What the player can hand over toward a debt: money where there is
   * coinage, food where there is not. */
  /** Someone's goods for sale today: a shopkeeper's, a craftsperson's at
   * their work, a merchant's on the road, or, with `anyone`, whatever a
   * person agreed in conversation to sell. */
  shopOf(id: string, anyone = false) {
    const a = this.state.actors.find((a) => a.id === id && a.kind === "human" && !a.dead);
    const granary = a && this.granary(a);
    if (!a || (!anyone && !granary && !this.sellsNow(a))) return undefined;
    const day = Math.floor(this.state.clock / (DAY_MINUTES * 60));
    const coined = this.coined();
    if (a.stockroom) {
      const store = this.object(a.stockroom);
      if (!store || !this.sellsNow(a)) return undefined;
      const { coin: purse = 0, ...stock } = store.inventory;
      if (store.prop==="clothCounter") delete stock.cloth;
      return { actor: a, coined, day, purse, stock, held: stock, opening: stock };
    }
    const shop = a.shop?.day === day ? a.shop
      : stockFor(this.world.pack, this.state.manifest.seed, a, day, coined, (i) => this.item(i), [...this.imported().keys()].filter((i) => this.carried(i)), this.counterGoods(a));
    if (granary && a.shop?.day !== day) shop.stock = { ...shop.stock, grain: granary };
    const opening = shop.opening ?? shop.stock, sold = this.soldToday(a, opening);
    const stock = Object.fromEntries(Object.entries(shop.stock).map(([i, n]) => [i, Math.max(0, (n ?? 0) - (sold[i] ?? 0))]));
    return { actor: a, coined, ...shop, opening, stock, held: shop.stock };
  }
  /** What the day's other customers have bought of a seller's morning stock
   * by now, and what a caravan in today has put back of the goods it brings. */
  private soldToday(a: Actor, opening: Inventory) {
    const hour = (this.state.clock / 3600) % 24, caravan = this.caravan(), sold: Inventory = {};
    const day = Math.floor(this.state.clock / (DAY_MINUTES * 60)), merchant = this.merchant(a.id);
    const through = Math.min(1, Math.max(0, (hour - 7) / 11));
    for (const [id, n = 0] of Object.entries(opening)) {
      if (beastOf(id)) continue;
      const roll = (k: string) => random(this.state.manifest.seed, "sold", a.id, day, id, k);
      // Bread and fish go by noon; a smith's tools may sit all week.
      const pace = (this.item(id)?.edible ? 0.9 : 0.5) * (0.4 + 0.6 * roll("pace"));
      let k = Math.floor(n * through * pace + roll("frac"));
      if (!merchant && caravan && hour >= caravan.hour && this.imported().has(id)) k -= 2 + Math.floor(roll("caravan") * 3);
      if (k) sold[id] = k;
    }
    return sold;
  }
  /** The day a merchant came in, the hour, and where from. Prices of what
   * they bring ease while it lasts. */
  private caravan() {
    const day = Math.floor(this.state.clock / (DAY_MINUTES * 60));
    if (this.caravanIn?.day === day && this.caravanIn.minute === Math.floor(this.state.clock / 60)) return this.caravanIn.at;
    const at = this.caravanIn?.day === day ? this.caravanIn.at : undefined;
    const here = !at && this.state.actors.find((a) => !a.dead && this.merchant(a.id));
    this.caravanIn = { day, minute: Math.floor(this.state.clock / 60), at: at ?? (here ? { hour: (this.state.clock / 3600) % 24, name: here.name } : undefined) };
    return this.caravanIn.at;
  }
  private caravanIn?: { day: number; minute: number; at?: { hour: number; name: string } };
  /** Everyone who would trade now, and where they show: themselves, or the
   * door of the building they sell in. Rechecked once a game minute. */
  traders(include?: (actor: Actor, at: Point, door?: string) => boolean) {
    const s = this.state, minute = Math.floor(s.clock / 60);
    if (this.tradersAt?.minute !== minute || this.tradersAt.count !== s.actors.length) {
      const setting = this.world.pack.setting, claim = setting && claimFor(setting);
      const list = s.actors.map(actor => {
        const place = actor.pos.space !== "outside" ? this.world.place(actor.pos.space) : undefined;
        return { actor, at: place?.door ?? place?.entrance ?? actor.pos, door: place?.id, merchant: isWayfarer(actor.id) && !isStallholder(actor.id) };
      });
      this.tradersAt = { minute, count: s.actors.length, list, collector: claim?.share ? this.collector(claim) : undefined };
    }
    const { list, collector } = this.tradersAt;
    return list.filter(t => (!include || include(t.actor, t.at, t.door)) &&
      (t.open ??= this.sellsNow(t.actor) || (t.actor === collector && this.granary(t.actor) > 0)));
  }
  private tradersAt?: { minute: number; count: number; collector?: Actor; list: { actor: Actor; at: Point; door?: string; merchant: boolean; open?: boolean }[] };
  shopKeeper(space: string, placing?: Actor) {
    const room = this.interiorOf(space);
    if ((room?.params.program !== "shop" && room?.params.program !== "serve") || room.institution) return undefined;
    const place = this.world.place(parseFloor(space).place);
    const h = this.state.households?.find(g => g.residence === space && g.members.includes(place?.owner ?? ""));
    const ids = [...new Set([place?.owner, ...(h?.members ?? [])])];
    const grown = ids.map((id) => id === "player" ? this.state.player : this.actorsById?.get(id!) ?? this.state.actors.find((a) => a.id === id))
      .filter((a): a is Actor => !!a && !a.dead && a.kind === "human" && (a.age ?? 30) >= 14);
    const awake = (a: Actor) => (a === placing || a.pos.space === space) && !/sleep|^resting/i.test(a.activity) && !this.laidUp(a.id);
    const present = grown.filter(awake);
    return (present.find(a => a.id === place?.owner) ??
      present.find(a => a.relations?.some(r => r.other === place?.owner && r.kind === "master" && r.reciprocal === "apprentice")) ??
      present[0] ?? grown[0])?.id;
  }
  /** The menu of the house `id` is serving in now, if they keep its bar or wait on its tables. */
  menuOf(id: string) {
    const a = this.state.actors.find((a) => a.id === id && a.kind === "human" && !a.dead), setting = this.world.pack.setting;
    if (!a || !setting || a.pos.space === "outside") return undefined;
    const room = this.interiorOf(a.pos.space), bar = room?.params.styles.bar ?? served({ id: "pub" }, setting)[0];
    if (room?.params.program !== "serve" || this.state.house?.callers[a.id] || (a.staff !== a.pos.space && this.shopKeeper(a.pos.space) !== a.id)) return undefined;
    if (!this.counterOpen(a.pos.space, this.state.clock / 3600 % 24) || /sleep|^resting/i.test(a.activity)) return undefined;
    const menu = menuFor(setting, bar);
    return menu && { actor: a, menu };
  }
  /** Whether someone should be behind their shop's counter now. */
  private mindsCounter(a: Actor, space: string, label: string) {
    const hour = this.state.clock / 3600 % 24;
    if (this.world.place(space)?.owner === a.id && this.interiorOf(space)?.craft.length && label.toLowerCase() === livelihoodOf(this.world.pack,a)?.activity.toLowerCase()) return false;
    return this.counterOpen(space, hour) && !/sleep|^resting|\bbed\b/i.test(label) && !this.laidUp(a.id) && this.shopKeeper(space, a) === a.id;
  }
  /** A shop's counter is kept 08:00 to 18:00; a serving room's while its regulars come in. */
  private counterOpen(space: string, hour: number) {
    const room = this.interiorOf(space);
    const [from, to] = room?.params.program === "serve" ? room.regulars?.hours ?? [11, 23] : [8, 18];
    return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
  }
  /** Whether someone indoors should be in bed now: told to sleep, or it is
   * night and this is their home or nobody's place of business. */
  private asleep(a: Actor, space: string, label: string) {
    const room = this.interiorOf(space), hour = this.state.clock / 3600 % 24;
    if (!room || this.mindsCounter(a, space, label)) return false;
    const serving = room.params.program === "serve" || room.params.program === "shop", resident = this.household(a.householdId)?.residence === space;
    return /sleep|night|\bbed\b/i.test(label) || ((resident || !serving) && (hour < 5.5 || hour >= 22));
  }
  /** Whether where someone was put no longer fits the hour: abed by day, up at
   * night, or at a counter the shop has shut. */
  private misplaced(a: Actor, space: string, label: string) {
    const use = this.indoorUses.get(a.id);
    return (use?.kind === "shopcounter" || use?.kind === "bar") !== this.mindsCounter(a, space, label) || (use?.role === "bed") !== this.asleep(a, space, label);
  }
  /** What the shop someone is keeping right now sells. */
  private counterGoods(a: Actor) {
    if (a.pos.space === "outside" || this.shopKeeper(a.pos.space) !== a.id) return undefined;
    const room = this.interiorOf(a.pos.space)!;
    const stock = room.shopKind ?? room.params.styles.stock ?? (room.params.program === "serve" ? "pub" : undefined);
    return shopKinds.find((k) => k.id === stock)?.goods;
  }
  /** Open for trade now: at the stall, or by day in a workshop at home,
   * which is where most crafts sold from. Never asleep or ill in bed. */
  private sellsNow(a: Actor) {
    if(a.staff && this.interiorOf(a.staff)?.institution==="exchange")return false;
    if (a.dead || /sleep|^resting/i.test(a.activity)) return false;
    if (this.counterGoods(a)) return this.counterOpen(a.pos.space, this.state.clock / 3600 % 24);
    if (!sellsTrade(this.world.pack, a)) return false;
    if (a.stockroom) {
      const store = this.object(a.stockroom), hour = this.state.clock / 3600 % 24;
      return !!store && !store.broken && hour >= 6 && hour < 18 && distance(a.pos, store.pos) <= 2.5;
    }
    const day = this.world.itinerary?.(a.id, 0);
    if (day && itineraryAt(day, this.state.clock).activity === "rest" && a.activity !== "At home") return false;
    if (keepsShop(this.world.pack, a)) return a.activity !== "At home";
    const hour = Math.floor(this.state.clock / 3600) % 24;
    if (hour < 8 || hour >= 18) return false;
    const home = this.household(a.householdId)?.residence;
    if (a.pos.space !== "outside") return a.pos.space === home;
    // On the front step of their own workshop counts: crafts sold from the doorway.
    const house = home ? this.world.place(home) : undefined, door = house && (house.door ?? house.entrance);
    return !!door && Math.abs(a.pos.x - door.x) + Math.abs(a.pos.y - door.y) <= 3;
  }
  recentMarketCall(id: string) {
    return this.state.events.filter(e => e.interaction?.kind === "wares" && e.interaction.actor === id && this.state.clock - e.time < 300).at(-1);
  }
  private heardStalls = new Set<string>();
  private marketCall() {
    const s = this.state, p = s.player;
    if (this.conversing || this.confronting || this.working || s.encounter || p.dead || this.fighting()) return;
    const traders = this.traders(a => !a.terror && a.trust >= 0 && this.withinEarshot(a, 8)).map(t => t.actor);
    const near = traders.filter(a => distance(p.pos, a.pos) <= 5);
    const fresh = near.filter(a => !this.heardStalls.has(a.id));
    this.heardStalls = new Set(traders.filter(a => near.includes(a) || this.heardStalls.has(a.id)).map(a => a.id));
    for (const a of fresh.sort((a, b) => distance(p.pos, a.pos) - distance(p.pos, b.pos) || a.id.localeCompare(b.id))) {
      if (this.recentMarketCall(a.id)) continue;
      const shop = this.shopOf(a.id);
      if (!shop || this.trespassing(a) || (a.pos.space !== "outside" && this.indoorUse(a.id, a.pos)?.role === "bed")) continue;
      const goods = Object.keys(shop.stock).filter(id => id !== "coin" && (shop.stock[id] ?? 0) > 0 && (this.item(id)?.value ?? 0) > 0);
      if (!goods.length) continue;
      const item = goods[Math.floor(random(s.manifest.seed, "market-call", a.id, Math.floor(s.clock / 3600)) * goods.length)];
      const name = this.item(item)!.name;
      const price = shop.coined ? this.buyPrice(item, a.id) : undefined;
      const money = price && (this.world.pack.setting ? amountIn(this.world.pack.setting, price, true) : `${price} ${price === 1 ? "coin" : "coins"}`);
      const lines = money ? [`${name} for ${money}!`, `${name} here! Just ${money}.`, `Looking for ${name.toLowerCase()}? ${money}!`]
        : [`${name} for barter!`, `Looking for ${name.toLowerCase()}? I’ll barter.`];
      const line = lines[Math.floor(random(s.manifest.seed, "stall-voice", a.id, Math.floor(s.clock / 3600)) * lines.length)];
      this.event(`${a.name} calls out, “${line}”`, "social", a.pos,
        { actor: a.id, kind: "wares", item, price });
      return;
    }
  }
  /** A seller's wares in a line: "Sells salt, wool and cloth · buys rice". */
  tradeLine(id: string) {
    if (this.state.actors.find(a=>a.id===id)?.stockroom) return this.describeTrade(id);
    const key = `${id}:${Math.floor(this.state.clock / (DAY_MINUTES * 60))}`;
    if (!this.tradeLines.has(key)) this.tradeLines.set(key, this.describeTrade(id));
    return this.tradeLines.get(key);
  }
  private tradeLines = new Map<string, string | undefined>();
  private describeTrade(id: string) {
    const shop = this.shopOf(id, true);
    if (!shop) return;
    const list = (xs: string[]) => xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0];
    const name = (i: ItemId) => (this.item(i)?.name ?? i).toLowerCase();
    const sells = Object.entries(shop.stock).filter(([i, n]) => i !== "coin" && (n ?? 0) > 0)
      .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).slice(0, 3).map(([i]) => name(i));
    const buys = this.merchant(id) ? [...this.plenty()].filter((i) => this.item(i)).slice(0, 2).map(name) : [];
    return [sells.length && `Sells ${list(sells)}`, buys.length && `buys ${list(buys)}`].filter(Boolean).join(" · ") || undefined;
  }
  /** Sacks the collector sells today from what the claim brought in: a
   * dozen at most, fewer as the store empties. */
  private granary(a: Actor) {
    const s = this.state, setting = this.world.pack.setting, claim = setting && claimFor(setting);
    if (!claim?.share || !s.economy || this.collector(claim)?.id !== a.id) return 0;
    return Math.min(12, Math.floor((s.economy.stock[a.householdId ?? ""]?.grain ?? 0) / GRAIN_PER_SACK));
  }
  /** How dear staples are here: the grain in the town's stores, less what the
   * collector holds back, against the mouths not fed by grain brought in. */
  stapleDearness() {
    const s = this.state, setting = this.world.pack.setting;
    // Stores fill on the economy's first hour; before that nothing is known.
    if (!s.economy || !s.households?.length || !Object.keys(s.economy.stock).length) return 1;
    const claim = setting && claimFor(setting);
    const held = claim?.share ? this.collector(claim)?.householdId : undefined;
    const fed = 1 - (importShare[setting?.settlement ?? ""] ?? 0);
    return dearness(grainDays(s.economy, s.households.filter((h) => h.id !== held), fed));
  }
  /** One line on the price of staples, when a shop sells them and they are
   * well off their ordinary price. */
  priceNote(stock: Inventory, seller?: string) {
    if (seller && this.merchant(seller)) return this.merchantNote();
    const brought = Object.keys(stock).map((id) => ({ id, from: this.imported().get(id) })).find((x) => x.from && !STAPLES.has(x.id));
    const caravan = this.caravan(), what = brought && (this.item(brought.id)?.name ?? brought.id);
    const carried = brought && (caravan
      ? `${what} is cheaper today: ${caravan.name.split(" ")[0]}'s train came in ${brought.from!.from}.`
      : `${what} costs more here: it comes ${brought.from!.from}.`);
    return [this.stapleNote(stock), carried].filter(Boolean).join(" ") || undefined;
  }
  private stapleNote(stock: Inventory) {
    if (!Object.keys(stock).some((id) => STAPLES.has(id))) return;
    const f = this.stapleDearness() * this.lean() * (this.imported().get("grain")?.factor ?? 1), setting = this.world.pack.setting, claim = setting && claimFor(setting);
    const name = (this.item("grain")?.name ?? "Grain").toLowerCase().replace(/^./, (c) => c.toUpperCase());
    if (f <= 0.85) return `${name} is cheap${this.lean() < 1 ? ": the harvest is in" : "; the stores are full"}.`;
    if (f < 1.3) return this.lean() > 1.1 ? `${name} costs more in the weeks before the harvest.` : undefined;
    const grain = this.imported().get("grain");
    if (grain && this.stapleDearness() < 1.3) return `${name} is dear: it comes ${grain.from}.`;
    const taken = claim?.share && this.state.economy?.collected !== undefined && seasonIndex(this.state.clock) - this.state.economy.collected <= 1;
    const seller = claim?.share && this.collector(claim);
    return `${name} is dear${taken ? ` since ${claim.to} took its share` : "; the stores are running low"}.` +
      (seller && this.granary(seller) ? ` ${seller.name} sells from the store.` : "");
  }
  /** Items this place has to bring in, with the markup its route puts on
   * them and where they come from in words. Fixed for the world. */
  private imported() {
    const setting = this.world.pack.setting;
    if (this.imports && this.imports.setting === setting) return this.imports.items;
    const items = new Map<ItemId, { factor: number; from: string }>();
    this.imports = { setting, items };
    if (!setting) return items;
    const ground = { ...setting, ecology: setting.environment?.ecology };
    const { lacks } = tradeOf(ground, capabilitiesFor(setting).has("settled_agriculture"));
    // With no neighbour that has it, a shore or a river still brings it from afar by water.
    const far = setting.water.startsWith("river") ? "by river" : setting.water === "none" ? "overland" : "by sea";
    for (const r of lacks) {
      const source = sourceOf(setting, r);
      const markup = ROUTE_MARKUP[source?.by ?? far] + (source ? 0 : 0.25);
      const from = source ? `from the ${source.direction}, ${source.by}` : far === "overland" ? "from far off" : `from far off, ${far}`;
      // A smith's work is mostly labour; only the iron in it was carried.
      const factor = r === "ore" ? 1 + (markup - 1) / 2 : markup;
      for (const id of IMPORTED[r] ?? []) items.set(id, { factor, from });
    }
    return items;
  }
  private imports?: { setting: Engine["world"]["pack"]["setting"]; items: Map<ItemId, { factor: number; from: string }> };
  /** Whether an imported item is one this era makes at all: a mail shirt is not a nineteenth-century good. */
  private carried(id: ItemId) {
    const ware = wares.find((w) => w.id === id), setting = this.world.pack.setting;
    return !!this.item(id) && (!ware || (!!setting && matchesCharacterScope(ware.scope, setting)));
  }
  /** Items made from what this place has in plenty, which a merchant buys to carry on. */
  private plenty() {
    const setting = this.world.pack.setting;
    if (this.plentiful && this.plentiful.setting === setting) return this.plentiful.items;
    const ground = setting && { ...setting, ecology: setting.environment?.ecology };
    const known = ground ? tradeOf(ground).known : [];
    this.plentiful = { setting, items: new Set(known.flatMap((r) => [...(IMPORTED[r] ?? [])])), known };
    return this.plentiful.items;
  }
  private plentiful?: { setting: Engine["world"]["pack"]["setting"]; items: Set<ItemId>; known: Resource[] };
  private merchant(id: string) {
    const a = this.state.actors.find((x) => x.id === id);
    return !!a && isWayfarer(a.id) && TRADER.test(a.role);
  }
  private merchantNote() {
    const setting = this.world.pack.setting, ground = setting && { ...setting, ecology: setting.environment?.ecology };
    if (!setting || !ground) return;
    const word = (r: Resource) => (r === "ore" ? "iron goods" : resourceName(r, ground));
    const list = (xs: string[]) => xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0];
    const brought = tradeOf(ground, capabilitiesFor(setting).has("settled_agriculture")).lacks
      .filter((r) => [...(IMPORTED[r] ?? [])].some((id) => this.carried(id)));
    const from = brought.length ? this.imported().get([...IMPORTED[brought[0]]!][0])?.from : undefined;
    this.plenty();
    const wants = this.plentiful!.known.filter((r) => IMPORTED[r]).map(word);
    return [
      brought.length > 0 && `Brings ${list(brought.map(word))}${from ? ` ${from}` : ""}.`,
      wants.length > 0 && `Pays well for ${list(wants)} to carry on.`,
      this.walls().gates.size > 0 && `Grumbles that ${tollName(setting)} at the gate comes out of every load.`,
    ].filter(Boolean).join(" ") || undefined;
  }
  /** What another place charges for the goods of what it has (`known`) and
   * has to bring in (`lacks`), against the price here, where the gap is
   * worth a trader's walk. */
  pricesThere(known: Resource[], lacks: Resource[]) {
    return [...known, ...lacks].flatMap((r) => {
      const id = [...(IMPORTED[r] ?? [])].find((i) => this.carried(i)), def = id && this.item(id);
      if (!def || def.value <= 0) return [];
      const there = Math.max(1, Math.round(def.value * (known.includes(r) ? 1 : ROUTE_MARKUP["by road"])));
      const here = this.buyPrice(id!);
      return Math.max(there, here) >= 1.5 * Math.min(there, here) ? [{ id: id!, name: def.name, there, here }] : [];
    }).sort((a, b) => Math.max(b.here / b.there, b.there / b.here) - Math.max(a.here / a.there, a.there / a.here)).slice(0, 2);
  }
  /** Goods the player has about them; money and beasts are not a load. */
  load() {
    return Object.entries(this.state.player.inventory).reduce((n, [id, k]) => n + (id === "coin" || beastOf(id) ? 0 : Math.max(0, k ?? 0)), 0);
  }
  /** What they can carry: their own back, and whatever beasts they lead. */
  capacity() {
    return 16 + Math.round(this.stats().strength / 10) + Object.entries(this.state.player.inventory)
      .reduce((n, [id, k]) => n + (beastOf(id)?.load ?? 0) * Math.max(0, k ?? 0), 0);
  }
  /** A hired beast goes back to its owner when the day it was hired for is over. */
  private returnHired() {
    const inv = this.state.player.inventory, day = Math.floor(this.state.clock / (DAY_MINUTES * 60));
    for (const id of Object.keys(inv)) {
      const b = beastOf(id);
      if (b?.day === undefined || b.day === day || !inv[id]) continue;
      delete inv[id];
      this.event(`The hired ${b.name.toLowerCase()} goes back to its owner.`, "system");
    }
  }
  private terms() {
    return 1 + this.skillLevel("trade") * PER_LEVEL.tradeTerms + (this.knows("haggler") ? 0.15 : 0);
  }
  /** What one costs from a seller, in coin or, where nobody uses coin, in worth. */
  buyPrice(id: ItemId, from?: string) {
    const v = this.value(id, from);
    return id === "coin" ? 1 : v <= 0 ? 0 : Math.max(1, Math.ceil(v / this.terms()));
  }
  /** What a seller pays for one. A shop pays half, a merchant most of its
   * worth for what this place has plenty of; bartered goods go at their worth. */
  sellPrice(id: ItemId, to?: string) {
    const v = this.value(id, to);
    if (id === "coin") return 1;
    if (v <= 0) return 0;
    const share = to && this.plenty().has(id) && this.merchant(to) ? 0.8 : 0.5;
    return this.coined() ? Math.max(1, Math.min(this.buyPrice(id, to), Math.floor(v * this.terms() * share))) : v;
  }
  /** An item's worth here today: staples follow the stores and the harvest,
   * carried goods ease while a train is in, and a seller's last few cost more. */
  private value(id: ItemId, seller?: string) {
    const v = this.item(id)?.value ?? 0, scarce = seller ? this.scarcity(id, seller) : 1;
    let carried = this.imported().get(id)?.factor ?? 1;
    if (carried > 1 && this.caravan()) carried = 1 + (carried - 1) / 2;
    if (v <= 0 || (carried === 1 && scarce === 1 && !STAPLES.has(id))) return v;
    return Math.max(1, Math.round(v * carried * scarce * (STAPLES.has(id) ? this.stapleDearness() * this.lean() : 1)));
  }
  /** Half as much again for the last of a seller's morning stock. */
  private scarcity(id: ItemId, seller: string) {
    const shop = this.shopOf(seller, true), was = shop?.opening[id] ?? 0;
    if (id.startsWith("fish-") && shop?.actor.stockroom && this.object(shop.actor.stockroom)?.prop==="fishCounter")
      return Math.max(.7, 1.4 - Math.min(7,shop.stock[id]??0)*.1);
    return was < 2 ? 1 : 1 + 0.5 * Math.max(0, 1 - (shop!.stock[id] ?? 0) / was);
  }
  /** Grain dearest in the season before the harvest, cheapest once it is in. */
  private lean() {
    const setting = this.world.pack.setting, harvest = setting && HARVEST[setting.climate];
    if (!harvest) return 1;
    const order = ["spring", "summer", "autumn", "winter"];
    return [0.85, 0.95, 1.05, 1.2][(order.indexOf(seasonAt(setting.season, this.state.clock)) - order.indexOf(harvest) + 4) % 4];
  }
  worth(inv: Inventory, side: "buy" | "sell", to?: string) {
    return Object.entries(inv).reduce((sum, [id, n]) => sum + (n ?? 0) * (side === "buy" ? this.buyPrice(id, to) : this.sellPrice(id, to)), 0);
  }
  coined() {
    const setting = this.world.pack.setting;
    const credit = this.state.households?.find((h) => h.members.includes(this.state.player.id))?.credit;
    return credit ? credit.repayment === "money" : !!setting && capabilitiesFor(setting).has("coinage");
  }
  private payable() {
    const coined = this.coined();
    return Object.keys(this.state.player.inventory).filter((id) =>
      (this.state.player.inventory[id] ?? 0) > 0 && (this.item(id)?.value ?? 0) > 0 &&
      (coined ? id === "coin" : !!this.item(id)?.edible));
  }
  /** Moves goods from `from` to `to` until the plot's debt is met, money first
   * and then the dearest. Returns what changed hands, for the line. */
  private settle(from: Inventory, to: Actor, ids: ItemId[]) {
    const plot = this.state.plot!;
    const handed: string[] = [];
    const order = [...ids].sort((a, b) =>
      Number(b === "coin") - Number(a === "coin") || (this.item(b)?.value ?? 0) - (this.item(a)?.value ?? 0));
    for (const id of order) {
      const value = this.item(id)?.value ?? 0;
      let n = 0;
      while ((plot.owed ?? 0) > 0 && (from[id] ?? 0) > 0 && value > 0) {
        from[id]!--;
        to.inventory[id] = (to.inventory[id] ?? 0) + 1;
        plot.owed = (plot.owed ?? 0) - value;
        n++;
      }
      if (n) handed.push(`${n} ${this.item(id)!.name.toLowerCase()}`);
    }
    const credit = this.state.households?.find((h) => h.members.includes(this.state.player.id))?.credit;
    if (credit?.seller === to.id) credit.amount = Math.max(0, plot.owed ?? 0);
    return handed.join(", ") || "nothing";
  }
  /** A stranger with no household is not routed round an occupied cell: the
   * cell itself, or a free one next to it. */
  private beside(at: Position): Position {
    return !this.blocked(at.x, at.y, at.space) ? at
      : [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, y]) => ({ ...at, x: at.x + x, y: at.y + y })).find((q) => !this.blocked(q.x, q.y, q.space)) ?? at;
  }
  /** The plot's messenger walks over and says their piece. */
  private approach(clock: number) {
    const ap = this.approaching!, p = this.state.player;
    const a = this.actorsById?.get(ap.id);
    if (!a || a.dead || clock > ap.until || ap.valid?.() === false) {
      this.approaching = undefined;
      if (ap.valid?.() !== false) ap.late?.();
      return;
    }
    if (p.dead || this.conversing) return;
    if (this.fighting()) {
      ap.until = Math.max(ap.until, clock + 600);
      return;
    }
    // Nobody follows the player down; they come once the player is back up.
    if (this.below && (a.pos.space !== p.pos.space || this.state.clock < this.outUntil)) {
      ap.until = Math.max(ap.until, clock + 1800);
      return;
    }
    const inside = p.pos.space !== "outside" ? this.world.place(p.pos.space) : undefined;
    const at: Position = inside ? { ...doorApproach(inside), space: "outside" } : p.pos;
    // At the door of the building the player is in, they come in.
    if (inside && a.pos.space === "outside" && distance(a.pos, at) <= 1.6) {
      const near = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]
        .map(([x, y]) => ({ ...p.pos, x: p.pos.x + x, y: p.pos.y + y })).find((q) => !this.blocked(q.x, q.y, q.space));
      if (near) this.moveActor(a, near);
    }
    if (a.pos.space === p.pos.space && distance(a.pos, p.pos) <= 1.6) {
      this.approaching = undefined;
      this.called(clock);
      a.errand = { to: copy(a.pos), label: "Waiting for an answer", until: clock + 120 };
      if (this.state.kin?.waiting?.id === a.id) this.state.kin.waiting.at = clock;
      a.direction = this.directionTo(a.pos, p.pos);
      delete a.facing;
      this.cue(a.id, "beckon", p.pos);
      if (ap.line) {
        this.cards.push({ kind: "speech", title: ap.title ?? this.state.plot?.title ?? "", text: ap.line, speaker: a.id });
        this.approacher = {
          id: a.id,
          situation: ap.situation ?? `You have just walked up to the player and said: “${ap.line}” You want an answer.`,
          until: clock + 300,
        };
      }
      ap.onArrive?.();
      return;
    }
    const to = a.householdId ? at : this.beside(at);
    const from = a.pos.space !== to.space && this.world.place(a.pos.space);
    if (from) this.moveActor(a, { ...doorApproach(from), space: "outside" });
    // Beyond the simulated ring nobody walks; they have come most of the way unseen.
    const d = distance(a.pos, to);
    if (a.pos.space === to.space && d > 60)
      for (const r of [30, 34, 38, 42]) {
        const q = {
          x: Math.round(to.x + ((a.pos.x - to.x) / d) * r),
          y: Math.round(to.y + ((a.pos.y - to.y) / d) * r),
          space: to.space,
        };
        if (this.blocked(q.x, q.y, q.space) || this.visible(q)) continue;
        this.moveActor(a, q);
        break;
      }
    a.errand = { to: copy(to), label: "Coming to find you", until: clock + 60 };
    for (const id of ap.with ?? []) {
      const b = this.actorsById?.get(id);
      if (b) b.errand = { to: copy(a.pos), label: a.errand.label, until: clock + 60 };
    }
  }
  /** Stories move about an hour per hop of company, and a household pools
   * what it heard each evening. Each retelling is half as strong; one about
   * the player shifts the listener's opinion by half that again. */
  private spreadWord(clock: number) {
    const s = this.state, seed = s.manifest.seed;
    if (clock % 86400 === 7 * 3600) this.seedTidings(clock);
    for (const a of s.actors) {
      if (a.kind !== "human" || a.dead || !a.word?.length || (a.age ?? 30) < 8 || this.world.dormant?.(a.id)) continue;
      const chance = (0.5 + statsOf(seed, a).extraversion / 100) / 6;
      for (const b of s.actors)
        if (b !== a && b.kind === "human" && !b.dead && b.pos.space === a.pos.space && distance(a.pos, b.pos) <= 3 && random(seed, "word", a.id, b.id, clock) < chance)
          this.pass(a, b, clock);
    }
    if (clock % 86400 !== 20 * 3600) return;
    for (const h of s.households ?? []) {
      const home = h.members.map((id) => this.actorsById?.get(id)).filter((a): a is Actor => !!a && !a.dead);
      for (const a of home) for (const b of home) if (a !== b) this.pass(a, b, clock, true);
    }
  }
  /** Each morning, a neighbour of every household with news from the last
   * year or so has heard it, and so has someone near a household in debt. */
  private seedTidings(clock: number) {
    const s = this.state, seed = s.manifest.seed, year = this.world.pack.setting?.year;
    if (year === undefined) return;
    for (const h of s.households ?? []) {
      const head = h.members.map((id) => s.actors.find((a) => a.id === id)).find((a) => a && !a.dead && a.kind === "human");
      if (!head || h.members.includes(s.player.id)) continue;
      const near = s.actors.filter((o) => o.kind === "human" && !o.dead && (o.age ?? 30) >= 13 && o.householdId && o.householdId !== h.id && distance(o.home, h.home) < 25);
      const tell = (what: string, tone: number, key: string, conduct?: true) => {
        const o = near[Math.floor(random(seed, "tiding", h.id, key) * near.length)];
        if (o) hear(o, { act: what, tone, at: clock, hops: 1, about: head.id, ...(conduct && { conduct }) });
      };
      for (const e of (h.history ?? []).filter((e) => year - e.year <= 1).slice(-2)) {
        const t = tidings[e.kind];
        if (t) tell(t[0](head.name, e), t[1], `${e.kind}${e.year}`);
      }
      const lender = h.credit && s.households?.find((x) => x.id === h.credit!.from);
      const creditor = lender && s.actors.find((a) => a.id === lender.members[0]);
      if (creditor) tell(`${head.name}'s household owes ${creditor.name} and cannot pay`, -3, "debt", true);
    }
  }
  private pass(a: Actor, b: Actor, clock: number, all = false) {
    const told = all ? a.word ?? [] : [a.word![Math.floor(random(this.state.manifest.seed, "tell", a.id, clock) * a.word!.length)]];
    for (const w of [...told]) {
      const tone = w.tone / 2;
      if (Math.abs(tone) < 0.5 || w.from === b.id) continue;
      // Nobody tells a family its own scandal.
      if (w.about && (w.about === b.id || this.state.actors.find((x) => x.id === w.about)?.householdId === b.householdId)) continue;
      if (!hear(b, { ...w, tone, at: clock, hops: w.hops + 1, from: a.id })) continue;
      if (w.about) {
        if (w.conduct) swayRegard(this.state, b.householdId, this.state.actors.find((x) => x.id === w.about)?.householdId, tone / 2);
        continue;
      }
      updateRelationships(this.state, b);
      b.trust += tone / 2;
      updateRelationships(this.state, b);
    }
  }
  /** A favour this person could fairly ask of the player when the model does
   * not offer one of its own. */
  askFor(a: Actor): Omit<Ask, "id" | "at" | "until"> | undefined {
    const s = this.state;
    if (a.kind !== "human" || a.dead || (a.age ?? 30) < 12 || a.householdId === s.player.householdId) return;
    if (a.hunger > 60) return { by: a.id, kind: "food", what: "bring something to eat" };
    const good = s.economy?.short[a.householdId ?? ""]?.find((g) => this.item(g));
    if (good) return { by: a.id, kind: "bring", item: good, what: `bring some ${this.item(good)!.name.toLowerCase()}` };
    const kin = (a.relations ?? [])
      .map((r) => this.actorsById?.get(r.other))
      .find((o) => o && !o.dead && o.kind === "human" && o.householdId !== a.householdId);
    if (kin && random(s.manifest.seed, "message", a.id, Math.floor(s.clock / 86400)) < 0.4)
      return { by: a.id, kind: "talk-to", to: kin.id, what: `carry word to ${kin.name}` };
  }
  /** Who and what a favour could name, for the model to choose among. */
  favourTargets(a: Actor) {
    const s = this.state;
    const people = [
      ...(a.relations ?? []).map((r) => this.actorsById?.get(r.other)),
      ...s.actors.filter((o) => o.kind === "human" && o.householdId !== a.householdId && distance(o.home, a.home) < 30),
    ].filter((o): o is Actor => !!o && !o.dead && o.kind === "human" && o.id !== a.id && o.householdId !== s.player.householdId);
    const goods = new Set<string>();
    const setting = this.world.pack.setting;
    const asked = (id: string) => this.item(id) && !(setting && industrialized(setting) && foraged.includes(id));
    for (const g of s.economy?.short[a.householdId ?? ""] ?? []) if (asked(g)) goods.add(this.item(g)!.name.toLowerCase());
    for (const o of s.objects) for (const id of Object.keys(o.inventory ?? {})) if (goods.size < 12 && asked(id)) goods.add(this.item(id)!.name.toLowerCase());
    return {
      people: [...new Map(people.map((o) => [o.id, `${o.name} (${o.role.toLowerCase()})`])).values()].slice(0, 8),
      // "Household" and "Household stores" name nowhere in particular.
      places: [...new Set(this.world.places.filter((p) => p.owner !== s.player.id && !/^(household|remains)\b/i.test(p.name)).map((p) => p.name))].slice(0, 10),
      goods: [...goods],
    };
  }
  /** The model's favour, if it names someone, somewhere or something real. */
  private resolveFavour(a: Actor, f: Favour): Omit<Ask, "id" | "at" | "until"> | undefined {
    const name = f.target.trim().toLowerCase().replace(/\s*\(.*\)$/, "").replace(/^the /, "");
    const what = f.what.trim().replace(/^(to|please|could you|would you)\s+/i, "").replace(/[.?!]+$/, "");
    if (!name || !what) return;
    if (f.kind === "talk-to") {
      const people = this.state.actors.filter((o) => o.kind === "human" && !o.dead && o.id !== a.id);
      const to = people.find((o) => o.name.toLowerCase() === name) ??
        people.find((o) => o.name.toLowerCase().split(" ")[0] === name.split(" ")[0] && (a.relations?.some((r) => r.other === o.id) || distance(o.home, a.home) < 30));
      return to && { by: a.id, kind: "talk-to", to: to.id, what };
    }
    if (f.kind === "help") return this.helpWith(a, what);
    if (f.kind === "go-to") {
      const place = this.world.places.find((p) => p.name.toLowerCase().replace(/^the /, "") === name) ??
        this.world.places.find((p) => p.name.toLowerCase().includes(name));
      return place && { by: a.id, kind: "go-to", place: place.id, what };
    }
    const defs = [...Object.values(this.items), ...Object.values(this.state.catalog ?? {})];
    const item = defs.find((d) => d.name.toLowerCase() === name) ??
      defs.filter((d) => name.includes(d.name.toLowerCase())).sort((x, y) => y.name.length - x.name.length)[0];
    return item && { by: a.id, kind: "bring", item: item.id, what };
  }
  /** Help with this person's own day's work: the step of it the model named,
   * or its main step, done where they work. Nothing if they have no trade. */
  private helpWith(a: Actor, what: string): Omit<Ask, "id" | "at" | "until"> | undefined {
    const setting = this.world.pack.setting, kit = livelihoodOf(this.world.pack, a);
    const season = (setting ? seasonAt(setting.season, this.state.clock) : "spring") as SeasonId;
    const process = kit && processFor(kit, setting?.economyRevision, season);
    const steps = process?.steps.filter((st) => !st.client);
    if (!steps?.length) return;
    const words = what.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
    const step = steps.find((st) => words.some((w) => st.task.toLowerCase().includes(w))) ?? steps[Math.min(1, steps.length - 1)];
    const household = this.household(a.householdId);
    return { by: a.id, kind: "help", what, meet: { ...a.work }, task: cardText(step.task, { ...this.fishingWordsFor(household, steps),
      ...(steps.some((st) => st.scene === "hunt") ? this.huntingWords(household, a) : {}) }) };
  }
  /** Someone the player has promised to help sets off for their work, and
   * waits there. */
  private leadTo(a: Actor, ask: Ask) {
    if (!ask.meet || distance(a.pos, ask.meet) < 2 || a.errand) return;
    a.errand = { to: { ...ask.meet }, label: `Going to ${ask.task?.toLowerCase() ?? "work"}`, until: this.state.clock + 7200 };
  }
  /** "Come, I'll take you to her": they set off for a person or place they
   * named and the player walks behind. False if the name is nobody here. */
  leadPlayer(a: Actor, target: string) {
    const name = target.trim().toLowerCase().replace(/\s*\(.*\)$/, "").replace(/^(the|my|our) /, "");
    const people = this.state.actors.filter((o) => o.kind === "human" && !o.dead && o.id !== a.id && o.id !== this.state.player.id);
    const kin = people.filter((o) => a.relations?.some((r) => r.other === o.id));
    const first = (o: Actor) => o.name.toLowerCase().split(" ")[0];
    const person = [kin, people].map((list) => list.find((o) => o.name.toLowerCase() === name || first(o) === name.split(" ")[0])).find(Boolean) ??
      (/^(wife|husband|mother|father|son|daughter|brother|sister|family)/.test(name) ? kin[0] : undefined);
    const place = person ? undefined : /^(home|house)$/.test(name) ? this.world.places.find((p) => p.owner === a.id) :
      this.world.places.find((p) => p.name.toLowerCase().replace(/^the /, "") === name) ?? this.world.places.find((p) => p.name.toLowerCase().includes(name));
    const to = person ? (person.pos.space === "outside" ? copy(person.pos) : copy(person.home)) : place ? { ...doorApproach(place), space: "outside" } : undefined;
    if (!to) return false;
    a.errand = { to, label: `Showing you the way to ${person?.name ?? place!.name}`, until: this.state.clock + 1200, chase: person?.id };
    a.activity = a.errand.label;
    a.offRoutine = true;
    a.consentUntil = this.state.clock + 1200;
    this.event(`${a.name} sets off to show you the way. You follow.`, "social");
    return true;
  }
  /** Once the player has followed them there, the work itself, in their words. */
  private offerHelp(ask: Ask, a: Actor) {
    ask.offered = this.state.clock;
    const first = this.state.player.name.split(" ")[0], skill = this.helpSkill(a);
    const stats = this.stats(), level = this.skillLevel(skill);
    this.cards.unshift({
      kind: "speech",
      title: a.role.toLowerCase(),
      text: `Here we are. ${ask.task}: watch how I do it, ${first}, then take the other end.`,
      speaker: a.id,
      choose: {
        card: `help:${ask.id}`,
        choices: HELP.map((c, index) => ({
          index,
          label: c.label.replace("{name}", a.name.split(" ")[0]),
          odds: c.odds ? oddsOf({ stat: c.stat, skill, odds: c.odds }, stats, level) : undefined,
          minutes: c.minutes,
        })),
      },
    });
    this.event(`You reach ${a.name}'s work.`, "social");
  }
  private helpSkill(a: Actor): SkillId {
    const kit = livelihoodOf(this.world.pack, a), process = kit && processFor(kit, this.world.pack.setting?.economyRevision);
    return process?.skill ?? (process ? workSkill[process.family] : "farming");
  }
  private helpChoose(id: string, n: number) {
    const s = this.state, p = s.player, ask = s.asks?.find((x) => `help:${x.id}` === id);
    const a = ask && s.actors.find((x) => x.id === ask.by);
    const c = HELP[n];
    if (!ask || !a || !c) return;
    const skill = this.helpSkill(a), first = a.name.split(" ")[0];
    const won = !c.odds || this.rng(id) < oddsOf({ stat: c.stat, skill, odds: c.odds }, this.stats(), this.skillLevel(skill));
    this.advance(c.minutes * 60);
    p.fatigue = Math.min(100, p.fatigue + c.fatigue);
    this.grantXp(skill, c.xp);
    this.grant(ask, a);
    a.owes = true;
    const helped = (p.helped ??= {});
    helped[skill] = (helped[skill] ?? 0) + 1;
    let taught = helped[skill] === 3 && !p.taught?.includes(skill);
    if (taught) {
      const before = this.pendingPicks().some((x) => x.skill === skill);
      (p.taught ??= []).push(skill);
      taught = !before && this.pendingPicks().some((x) => x.skill === skill);
    }
    if (won && c.bonus) this.regard(a, c.bonus, "warm");
    // A share of what the work makes, where it makes something you can carry.
    const kit = livelihoodOf(this.world.pack, a);
    const share = kit && processFor(kit, this.world.pack.setting?.economyRevision)?.makes.find((m) => this.item(m));
    if (share) p.inventory[share] = (p.inventory[share] ?? 0) + 1;
    const line = (won ? c.line : c.lost!).replaceAll("{name}", first) +
      (share ? ` ${first} sends you off with some ${this.item(share)!.name.toLowerCase()}.` : "");
    this.event(line);
    if (taught) this.event(`You have worked beside people at this enough to choose a ${skill} technique of your own.`);
    this.lastChoice = {
      card: id, line, won: c.odds ? won : undefined,
      changes: [
        { kind: "time", delta: c.minutes },
        { kind: "regard", delta: 3 + (won ? c.bonus ?? 0 : 0), who: first },
      ],
    };
  }
  /** What the player said to a favour, as the conversation settled it. */
  answerAsk(a: Actor, how: "made" | "accepted" | "declined", favour?: Favour) {
    const asks = (this.state.asks ??= []), clock = this.state.clock;
    let ask = asks.find((x) => x.by === a.id);
    if (!ask && how !== "declined") {
      // A favour the engine could not see done is only talk.
      const want = favour ? this.resolveFavour(a, favour) : this.askFor(a);
      if (!want || asks.length >= 3) return;
      ask = { ...want, id: `ask-${a.id}-${clock}`, at: clock, until: clock + 86400 };
      asks.push(ask);
    }
    if (!ask) return;
    if (how === "accepted") {
      ask.accepted = true;
      if (ask.kind === "help") {
        this.leadTo(a, ask);
        this.event(`${a.name} sets off. Follow them to help.`, "social");
      }
    }
    if (how === "declined") {
      asks.splice(asks.indexOf(ask), 1);
      this.regard(a, -1, "refuse");
    }
  }
  private grant(ask: Ask, a: Actor) {
    this.state.asks!.splice(this.state.asks!.indexOf(ask), 1);
    this.regard(a, 3, "warm");
    a.memories.push(`The player did what I asked: ${ask.what}`);
    hear(a, { act: "did a favour for", victim: a.id, tone: 4, at: this.state.clock, hops: 0 });
    this.event(`${a.name} is grateful.`, "social");
  }
  /** What a person who owes the player could do for them now, and why not where they can't. */
  callInProblem(a: Actor, kind: CallIn) {
    if (!a.owes) return `${a.name} owes you nothing.`;
    if (kind === "work") {
      const t = this.trade();
      return !t || t.stage >= t.process.stages.length ? "You have no work today for anyone to help with." : undefined;
    }
    if (kind === "lend") return this.lendable(a) ? undefined : `${a.name}'s household has nothing to spare.`;
    return this.state.complaints?.some((c) => c.by !== a.id && !c.spokenFor) ? undefined : "Nobody has complained about you.";
  }
  private lendable(a: Actor) {
    const h = this.state.households?.find((x) => x.id === a.householdId);
    const store = h && this.state.objects.find((o) => o.id === h.storeId);
    const id = store && Object.entries(store.inventory ?? {}).find(([id, n]) => (n ?? 0) > 0 && id !== "coin" && this.item(id))?.[0];
    return id && store ? { store, id } : undefined;
  }
  /** The player calls in the day's help they gave. */
  callIn(a: Actor, kind: CallIn) {
    const problem = this.callInProblem(a, kind);
    if (problem) return problem;
    const s = this.state, first = a.name.split(" ")[0];
    if (a.trust < 0) {
      delete a.owes;
      this.regard(a, -1, "refuse");
      const near = s.actors.filter((o) => o.kind === "human" && !o.dead && o.householdId !== a.householdId && o.pos.space === a.pos.space && distance(o.pos, a.pos) < 12);
      for (const o of near.slice(0, 3)) hear(o, { act: `${a.name} would not pay back help they were given`, tone: -3, at: s.clock, hops: 1, about: a.id });
      const line = `${first} won't hear of it. Whatever they owed you, they mean to forget it.`;
      this.event(line, "social");
      return line;
    }
    let line: string;
    if (kind === "work") {
      const w = s.economy!.work!;
      w.quality = Math.min(2, (w.quality ?? 0) + 1);
      a.errand = { to: { ...s.player.pos }, label: "Helping with your work", until: s.clock + 3600 };
      line = `${first} comes to work beside you. Today's work will go better for it.`;
    } else if (kind === "lend") {
      const { store, id } = this.lendable(a)!;
      const n = Math.min(2, store.inventory![id] ?? 0);
      store.inventory![id]! -= n;
      s.player.inventory[id] = (s.player.inventory[id] ?? 0) + n;
      line = `${first} gives you ${n === 1 ? "some" : n} ${this.item(id)!.name.toLowerCase()} from their stores.`;
    } else {
      const c = s.complaints!.find((x) => x.by !== a.id && !x.spokenFor)!;
      c.spokenFor = a.id;
      line = `${first} will speak for you when the complaint is heard.`;
    }
    delete a.owes;
    this.regard(a, 1);
    a.memories.push("I paid back the help the player gave me");
    hear(a, { act: "was owed help and asked for it fairly", tone: 1, at: s.clock, hops: 0 });
    this.event(line, "social");
    return line;
  }
  /** Someone the player promised to help waits at their work until the player turns up. */
  private helpStep() {
    const s = this.state, p = s.player;
    for (const ask of s.asks ?? []) {
      // Put away, it is asked again while the player is still there.
      const waiting = ask.offered !== undefined && (s.clock - ask.offered < 600 || [...this.cards, ...this.held].some((c) => c.choose?.card === `help:${ask.id}`));
      const a = ask.kind === "help" && ask.accepted && !waiting ? s.actors.find((x) => x.id === ask.by) : undefined;
      if (!a || !ask.meet) continue;
      this.leadTo(a, ask);
      if (!this.conversing && a.pos.space === p.pos.space && distance(a.pos, ask.meet) < 3 && distance(a.pos, p.pos) < 4) this.offerHelp(ask, a);
    }
  }
  /** Promises run out, and now and then someone nearby who likes the player
   * comes over to ask a favour. */
  private askStep(clock: number) {
    const s = this.state, p = s.player;
    for (const ask of [...(s.asks ?? [])]) {
      if (clock <= ask.until) continue;
      s.asks!.splice(s.asks!.indexOf(ask), 1);
      const a = this.actorsById?.get(ask.by);
      if (!ask.accepted || !a) continue;
      this.regard(a, -2, "anger");
      a.memories.push(`The player promised to ${ask.what} and never did`);
      hear(a, { act: "broke a promise to", victim: a.id, tone: -3, at: clock, hops: 0 });
    }
    const hour = Math.floor(clock / 3600) % 24;
    const morning = Math.floor(clock / 86400) * 86400;
    const today = (s.asks ?? []).filter((x) => x.at >= morning).length;
    if (!this.mayCall(clock) || p.dead || hour < 8 || hour >= 19 || today >= 1 || (s.asks?.length ?? 0) >= 3) return;
    if (random(s.manifest.seed, "ask", clock) > 0.25) return;
    const a = s.actors.find((x) => x.trust >= 1 && x.pos.space === p.pos.space && distance(x.pos, p.pos) < 30 && !this.world.dormant?.(x.id) && !x.terror && !x.errand && !s.asks?.some((k) => k.by === x.id) && this.askFor(x));
    if (!a) return;
    this.answerAsk(a, "made");
    const ask = s.asks?.find((x) => x.by === a.id);
    if (!ask) return;
    this.approaching = { id: a.id, line: askLines[ask.kind](ask.what), until: clock + 1800, title: a.name };
  }
  /** When people last came up to the player. */
  private calls: number[] = [];
  /** Someone may come over unbidden: not during a stage of work, two hours
   * after the last caller at the soonest, and not after three in a day. */
  private called(clock: number) {
    this.calls = [...this.calls.filter((t) => t > clock - 86400), clock];
  }
  private mayCall(clock: number, daily = true) {
    return !this.working && !this.approaching && !this.conversing &&
      clock - (this.calls.at(-1) ?? -Infinity) >= 2 * 3600 && (!daily || this.calls.filter((t) => t > clock - 86400).length < 3);
  }
  /** A plot's people come when it is an emergency, when its hour is nearly up,
   * or when anyone might; they are not held to the day's count. */
  private plotMayCall(plot: PlotState) {
    const clock = this.state.clock;
    return !!plotTemplate(plot)?.urgent || plot.deadline - clock < 3600 || this.mayCall(clock, false);
  }
  /** A plot's visits waiting on `plotMayCall`. */
  private plotVisits: { plot: string; id: string; line: string }[] = [];
  /** Whoever keeps order here: someone whose role says so, or else the
   * eldest head of a household in their prime. */
  keeper(): Actor | undefined {
    const s = this.state;
    if (this.keeperId) {
      const known = s.actors.find((a) => a.id === this.keeperId);
      if (known && !known.dead) return known;
    }
    const able = s.actors.filter((a) => a.kind === "human" && !a.dead && (a.age ?? 30) >= 25 && (a.age ?? 30) < 72 && a.householdId !== s.player.householdId);
    const heads = new Set((s.households ?? []).map((h) => h.members[0]));
    const k = able.find((a) => /headman|chief|elder|sheriff|constable|reeve|magistrat|official|alcalde|curaca|steward|bailiff|watchman|police|judge|qadi|kadi|podest|archon|headwoman/i.test(a.role)) ??
      able.filter((a) => heads.has(a.id)).sort((x, y) => (y.age ?? 30) - (x.age ?? 30) || x.id.localeCompare(y.id))[0];
    this.keeperId = k?.id;
    return k;
  }
  private keeperId?: string;
  /** Someone takes a grievance against the player to whoever keeps order. */
  complain(a: Actor, story: Word, seen = false) {
    const list = (this.state.complaints ??= []);
    const had = list.find((c) => c.by === a.id);
    if (had) {
      // A fight in the street goes to the head of the queue.
      if (seen && !had.seen) list.splice(list.indexOf(had), 1), list.unshift({ ...had, seen });
      return;
    }
    if (list.length >= 4) return;
    const c = { by: a.id, story: { ...story, hops: 0 }, at: this.state.clock, ...(seen ? { seen } : {}) };
    if (seen) list.unshift(c);
    else list.push(c);
  }
  /**
   * Once a day the keeper hears the sorest quarrel between two households that
   * are not the player's, and it is settled in the ledger: a debt seized, a
   * fine, or a day in the stocks, with the town told of it.
   */
  private hearCase() {
    const s = this.state, setting = this.world.pack.setting, seed = s.manifest.seed;
    const g = worstGrievance(s, s.player.householdId), keeper = this.keeper();
    const by = g && s.actors.find((a) => a.id === g.by.members[0]), accused = g && s.actors.find((a) => a.id === g.against.members[0]);
    if (!g || !keeper || !by || !accused || [by, accused].some((a) => a.name === keeper.name || a.householdId === keeper.householdId)) return;
    const law = orderKeeper(setting);
    const rank = (a: Actor) => ranks.indexOf(standingOf(seed, a)?.rank ?? "labouring");
    // Before equality at law the same wrong weighed heavier on the lower-ranked, and lighter on their betters.
    const severity = -g.regard + ((setting?.year ?? 0) < 1850 ? 2 : 1) * (rank(by) - rank(accused));
    const penalty: Penalty | undefined = severity < 4 ? undefined : severity < 8 ? law.penalties[0] : law.penalties.at(-1);
    const charge = g.wrong;
    const shame = law.shaming ?? "the stocks";
    const done = !penalty ? "sent away with a warning" : {
      compensation: `made to make it good to ${by.name}`,
      fine: "fined",
      shaming: `put in ${shame}`,
      beating: `given ${law.beating ?? "a beating"}`,
      labour: "set to forced labour",
      confinement: "locked up",
      exile: "cast out",
    }[penalty];
    if (penalty) {
      if (g.debt && s.economy) {
        const stock = s.economy.stock[g.against.id], taken = Math.min(stock?.grain ?? 0, g.against.credit!.amount);
        if (stock && taken) stock.grain -= addStock(s.economy, g.by, "grain", taken);
        delete g.against.credit;
        delete g.against.owes;
      }
      if (penalty === "compensation" || penalty === "fine") {
        g.against.fortune = Math.max(0, (g.against.fortune ?? 0.5) - 0.05);
        if (penalty === "compensation") g.by.fortune = Math.min(1, (g.by.fortune ?? 0.5) + 0.05);
      } else if (penalty === "shaming" || penalty === "labour")
        g.against.sentence = { who: accused.id, how: penalty === "shaming" ? `in ${shame}` : "at forced labour", until: s.clock + 86400 };
      swayRegard(s, g.against.id, g.by.id, -2);
    }
    // Heard, the quarrel cools: satisfied if they won, resigned if they did not.
    swayRegard(s, g.by.id, g.against.id, (penalty ? -1 : -3) - g.regard);
    const story = { act: `${accused.name} was ${done} by ${keeper.name}: ${by.name} said they ${charge}`, tone: -4, at: s.clock, about: accused.id, conduct: true as const };
    hear(by, { ...story, hops: 0 });
    for (const o of s.actors.filter((o) => o.kind === "human" && o.householdId !== g.against.id && distance(o.home, g.against.home) < 25).slice(0, 3))
      hear(o, { ...story, hops: 1 });
    by.memories.push(`Took ${accused.name} to ${keeper.name}; they were ${done}`);
    accused.memories.push(`Was ${done} by ${keeper.name} on ${by.name}'s complaint`);
    this.event(`Word goes round that ${accused.name} was ${done} by ${keeper.name}. ${by.name} said they ${charge}.`, "social");
  }
  /** An hour or so after a complaint, the keeper of order finds the player
   * and gives judgement: a warning, a fine paid to whoever was wronged, or
   * the rest of the day in the stocks. */
  private keeperStep(clock: number) {
    const s = this.state, p = s.player, c = s.complaints?.[0];
    if (!c || clock - c.at < (c.seen ? 60 : 3600) || this.approaching || this.conversing || p.dead || (p.stocked ?? 0) > clock) return;
    const hour = Math.floor(clock / 3600) % 24;
    if ((hour < 7 || hour >= 20) && !(c.seen && Math.abs(c.story.tone) >= 10)) return;
    s.complaints!.shift();
    const keeper = this.keeper(), by = s.actors.find((a) => a.id === c.by);
    if (!keeper || !by || by.dead || keeper.id === by.id) return;
    const law = orderKeeper(this.world.pack.setting), office = law.who;
    const charge = telling({ ...c.story, hops: 1 }, (id) => s.actors.find((a) => a.id === id)?.name);
    const voucher = c.spokenFor ? s.actors.find((a) => a.id === c.spokenFor && !a.dead) : undefined;
    // The complaint of someone above you weighs more, and of someone below you less, before equality at law.
    const seed = s.manifest.seed, rank = (a: Actor) => ranks.indexOf(standingOf(seed, a)?.rank ?? "labouring");
    const severity = Math.abs(c.story.tone) - Math.max(0, keeper.trust) - (voucher ? 4 : 0) + ((this.world.pack.setting?.year ?? 0) < 1850 ? rank(by) - rank(p) : 0);
    const amount = Math.max(1, Math.round(severity / 2));
    const worth = Object.entries(p.inventory).reduce((n, [id, k]) => n + (this.item(id)?.value ?? 0) * (k ?? 0), 0);
    const pays = (k: Penalty) => k === "compensation" || k === "fine";
    // Light wrongs get the lightest penalty, heavy ones the heaviest; what
    // the player cannot pay becomes the next thing they can be made to suffer.
    let penalty: Penalty | undefined = severity < 4 ? undefined : severity < 8 ? law.penalties[0] : law.penalties.at(-1);
    if (penalty && pays(penalty) && worth < amount) penalty = law.penalties.find((k) => !pays(k)) ?? "exile";
    const days = severity >= 10 ? 3 : 1;
    const money = this.item("coin")?.name.toLowerCase() ?? "coin";
    const shame = law.shaming ?? "the stocks", blows = law.beating ?? "a beating";
    const sentence = !penalty ? "I don't want to hear about this again." : {
      compensation: `You'll make it good to ${by.name}, ${amount} ${money}'s worth, here and now.`,
      fine: `You'll pay a fine of ${amount} ${money}'s worth.`,
      shaming: `You'll be put in ${shame} till evening, where everyone can see you.`,
      beating: `You'll take ${blows}, here and now.`,
      labour: "You'll work off the wrong for a day, at whatever you're set to.",
      confinement: "You'll be locked up until tomorrow.",
      exile: `You're not wanted here. Nobody will speak to you or deal with you for ${days === 1 ? "a day" : `${days} days`}.`,
    }[penalty];
    const line = `${by.name} came to me. They say you ${charge}.${voucher ? ` ${voucher.name} spoke for you, and I've weighed that.` : ""} ${sentence}`;
    const told = (act: string) => { for (const w of this.witnesses(12)) hear(w, { act, tone: -4, at: clock, hops: 0 }); };
    const hold = (until: number, activity: string) => {
      p.stocked = until;
      p.activity = activity;
    };
    this.approaching = {
      id: keeper.id,
      line,
      title: `${keeper.name}, ${office}`,
      until: clock + 3600,
      situation: `You keep order here, as ${office}. ${by.name} complained to you that the player ${charge}. You have found the player and given your judgement: “${line}” Hold to it; you may hear them out, but you do not take it back.`,
      onArrive: () => {
        if (c.seen && s.actors.some((a) => a.terror?.cause)) {
          for (const a of s.actors) if (a.terror?.cause) { delete a.terror; a.offRoutine = false; }
          this.event(`${keeper.name} pulls you apart.`, "social");
        }
        by.memories.push(`Took my complaint to ${keeper.name}, who dealt with the player`);
        this.regard(by, penalty ? 2 : 1);
        if (penalty === "compensation" || penalty === "fine") {
          const handed = this.handOver(penalty === "fine" ? keeper : by, amount);
          this.event(`You hand over ${handed}.`);
        } else if (penalty === "shaming") {
          hold(Math.max(clock + 3 * 3600, Math.floor(clock / 86400) * 86400 + 19 * 3600), `In ${shame}`);
          told(`was put in ${shame}`);
          this.event(`You are put in ${shame}. People stop to look.`);
        } else if (penalty === "beating") {
          this.hurt(Math.min(30, (p.health ?? 100) - 10), "beating", "welts");
          told(`was given ${blows}`);
          this.event(`You are given ${blows}.`);
        } else if (penalty === "labour") {
          hold(clock + 10 * 3600, "Working off a sentence");
          p.fatigue = Math.min(100, p.fatigue + 40);
          told("was put to forced labour");
          this.event("You are set to work under watch until evening.");
        } else if (penalty === "confinement") {
          hold(clock + 20 * 3600, "Locked up");
          told("was locked up");
          this.event("You are locked up.");
        } else if (penalty === "exile") {
          for (const a of s.actors) if (a.kind === "human" && a.householdId !== p.householdId) a.shuns = clock + days * 86400;
          told("was cast out");
          this.event("People turn their backs on you. You are cast out.");
        }
      },
    };
  }
  /** Goods worth `amount` from the player to `to`, money first. */
  private handOver(to: Actor, amount: number) {
    const p = this.state.player, given: string[] = [];
    const order = Object.keys(p.inventory)
      .filter((id) => (this.item(id)?.value ?? 0) > 0)
      .sort((a, b) => Number(b === "coin") - Number(a === "coin") || (this.item(b)?.value ?? 0) - (this.item(a)?.value ?? 0));
    for (const id of order) {
      let n = 0;
      while (amount > 0 && (p.inventory[id] ?? 0) > 0) {
        p.inventory[id]!--;
        to.inventory[id] = (to.inventory[id] ?? 0) + 1;
        amount -= this.item(id)!.value;
        n++;
      }
      if (n) given.push(`${n} ${this.item(id)!.name.toLowerCase()}`);
    }
    return given.join(", ") || "nothing";
  }
  /** Someone who has had enough of the player goes elsewhere for an hour. */
  walkOff(a: Actor, where: WalkOff) {
    if (a.terror?.cause) { delete a.terror; a.offRoutine = false; }
    const clock = this.state.clock;
    if (a.trust < -10) a.shuns = clock + 3600;
    const inside = a.pos.space !== "outside" ? this.world.place(a.pos.space) : undefined;
    if (inside) this.moveActor(a, { ...doorApproach(inside), space: "outside" });
    let to: Position | undefined;
    let label = "";
    if (where === "friend") {
      const kin = (a.relations ?? [])
        .map((r) => this.state.actors.find((o) => o.id === r.other))
        .find((o) => o?.pos.space === "outside" && o.householdId !== a.householdId);
      const friend =
        kin ??
        this.state.actors
          .filter((o) => o.kind === "human" && o.id !== a.id && o.pos.space === "outside" && o.householdId !== a.householdId && (o.age ?? 30) >= 13)
          .sort((x, y) => distance(x.pos, a.pos) - distance(y.pos, a.pos))[0];
      if (friend) {
        to = copy(friend.pos);
        label = `Off to talk it over with ${friend.name}`;
        this.pass(a, friend, clock, true);
      }
    } else if (where === "authority") {
      const office = orderKeeper(this.world.pack.setting), keeper = this.keeper();
      const hall = this.world.places.find((p) => office.hall?.test(p.name)) ?? this.world.places.find((p) => AUTHORITY.test(p.name));
      if (keeper?.pos.space === "outside") to = copy(keeper.pos);
      else if (hall) to = { ...doorApproach(hall), space: "outside" };
      if (to) label = `Going to complain to ${keeper ? `${keeper.name}, ` : ""}${office.who}`;
      const grudge = a.word?.find((w) => !w.about && w.tone < 0 && !w.hops) ?? a.word?.find((w) => !w.about && w.tone < 0);
      if (grudge) this.complain(a, grudge);
    }
    // Anyone who lives with the player has no home to storm off to.
    if (where === "away" || (!to && a.householdId === this.state.player.householdId)) {
      const p = this.state.player.pos;
      const d = Math.hypot(a.pos.x - p.x, a.pos.y - p.y) || 1;
      to = {
        x: Math.round(a.pos.x + ((a.pos.x - p.x) / d) * 40),
        y: Math.round(a.pos.y + ((a.pos.y - p.y) / d) * 40),
        space: "outside",
      };
      label = "Walking it off";
    }
    if (!to) {
      to = copy(a.home);
      label = "Gone home in a temper";
    }
    a.errand = { to, label, until: clock + 3600 };
    a.activity = label;
    a.offRoutine = true;
    this.routes.delete(a.id);
  }
  /** The full fit, and trust lost once per `AFFRONT_GAP`. */
  private affront(a: Actor) {
    const now = this.state.clock;
    if (now - (this.affronts.get(a.id) ?? -Infinity) < AFFRONT_GAP)
      return this.cue(a.id, "fury", this.state.player.pos);
    this.affronts.set(a.id, now);
    this.regard(a, -1, "fury");
  }
  private playerOn(p: Position) {
    const at = this.state.player.pos;
    return at.space === p.space && at.x === p.x && at.y === p.y;
  }
  /** Returns true once an actor has been stuck behind the player for a second. */
  private blockedByPlayer(a: Actor, step: { x: number; y: number }) {
    const p = this.state.player;
    if (
      p.pos.space !== a.pos.space ||
      p.pos.x !== step.x ||
      p.pos.y !== step.y
    ) {
      this.blockedSince.delete(a.id);
      return;
    }
    const since = this.blockedSince.get(a.id) ?? this.state.clock;
    this.blockedSince.set(a.id, since);
    if (this.state.clock - since < 1 || this.blockComplaint) return;
    this.blockedSince.delete(a.id);
    this.blockComplaint = { id: a.id, at: this.state.clock };
    this.cue(a.id, "anger");
  }
  private stepToward(a: Actor, target: Position, watchPost = false) {
    // Livelihood callbacks write a.pos behind the engine's back.
    this.syncActor(a);
    if (a.pos.space !== target.space) return;
    if (this.state.manifest.simulation === 2) {
      if (a.pos.x === target.x && a.pos.y === target.y) return;
      if (
        ((a.householdId || watchPost) &&
          this.blocked(target.x, target.y, target.space) &&
          !this.barrierAt(target, target.space)) ||
        this.actorAt(target, a.id)
      ) {
        const alternative = [
          [0, 1],
          [1, 0],
          [0, -1],
          [-1, 0],
        ]
          .map(([x, y]) => ({ ...target, x: target.x + x, y: target.y + y }))
          .find(
            (p) => !this.blocked(p.x, p.y, p.space) && !this.actorAt(p, a.id),
          );
        if (!alternative) return;
        target = alternative;
      }
      if (watchPost && a.pos.x === target.x && a.pos.y === target.y) return;
      const key = `${target.space}:${target.x},${target.y}`;
      const fromKey = `${a.pos.x},${a.pos.y}`;
      const shut = townGateShut(this.state.clock);
      const failed = watchPost && `${a.id}:${fromKey}:${key}:${shut}`;
      if (failed && this.failedWatchRoutes.has(failed)) return;
      let cached = this.routes.get(a.id);
      if (
        cached?.retryAt !== undefined &&
        this.state.clock < cached.retryAt &&
        cached.gateShut === shut &&
        cached.from === fromKey &&
        (cached.target === key || Math.hypot(target.x - cached.tx, target.y - cached.ty) <= 4)
      )
        return;
      if (
        !cached ||
        cached.target !== key ||
        !cached.path.length ||
        (cached.path[0] &&
          this.blocked(cached.path[0].x, cached.path[0].y, a.pos.space) &&
          !this.barrierAt(cached.path[0], a.pos.space))
      ) {
        const path = this.findRoute(a.pos, target, a.id, 5000).path;
        cached = {
          target: key,
          tx: target.x,
          ty: target.y,
          from: fromKey,
          path,
          gateShut: shut,
          retryAt: path.length ? undefined : a.householdId || watchPost ? Infinity : this.state.clock + 180,
        };
        this.routes.set(a.id, cached);
        if (failed && !path.length) this.failedWatchRoutes.add(failed);
      }
      const step = cached.path[0];
      if (!step) return;
      const gate = this.barrierAt(step, a.pos.space);
      if (gate && a.kind === "human" && (!gate.owner || gate.owner === a.id)) {
        gate.open = true;
        return;
      }
      if (this.blocked(step.x, step.y, a.pos.space)) {
        cached.path = [];
        cached.from = fromKey;
        cached.gateShut = shut;
        cached.retryAt = this.state.clock + 18;
        return;
      }
      if (this.playerOn({ ...step, space: a.pos.space })) {
        this.collide(a, "actor");
        if (a.kind === "human") this.blockedByPlayer(a, step);
        cached.path = [];
        cached.from = fromKey;
        cached.gateShut = shut;
        cached.retryAt = this.state.clock + 18;
        return;
      }
      if (this.actorAt({ ...step, space: a.pos.space }, a.id)) {
        cached.path = [];
        cached.from = fromKey;
        cached.gateShut = shut;
        cached.retryAt = this.state.clock + 18;
        return;
      }
      cached.path.shift();
      a.direction =
        step.y < a.pos.y ? 0 : step.x > a.pos.x ? 1 : step.y > a.pos.y ? 2 : 3;
      this.moveActor(a, { ...step, space: a.pos.space });
      return;
    }
    const dx = Math.sign(target.x - a.pos.x),
      dy = Math.sign(target.y - a.pos.y);
    const steps =
      Math.abs(target.x - a.pos.x) > Math.abs(target.y - a.pos.y)
        ? [
            [dx, 0],
            [0, dy],
          ]
        : [
            [0, dy],
            [dx, 0],
          ];
    for (const [x, y] of steps) {
      if (!x && !y) continue;
      const to = { x: a.pos.x + x, y: a.pos.y + y, space: a.pos.space };
      if (this.playerOn(to)) {
        this.collide(a, "actor");
        return;
      }
      if (!this.blocked(to.x, to.y, a.pos.space)) {
        a.pos.x += x;
        a.pos.y += y;
        a.direction = y < 0 ? 0 : x > 0 ? 1 : y > 0 ? 2 : 3;
        this.syncActor(a);
        return;
      }
    }
    const step = findPath(
      a.pos,
      target,
      (x, y) => this.blocked(x, y, a.pos.space),
      800,
    )[0];
    if (step && !this.playerOn({ ...step, space: a.pos.space })) {
      a.pos.x = step.x;
      a.pos.y = step.y;
      this.syncActor(a);
    }
  }
  private stepAway(a: Actor, p: Position) {
    const dx = Math.sign(a.pos.x - p.x) || 1,
      dy = Math.sign(a.pos.y - p.y);
    this.stepToward(a, {
      x: a.pos.x + dx * 3,
      y: a.pos.y + dy * 3,
      space: a.pos.space,
    });
  }
  /** Eats one edible from the actor's own bag, else from the household store.
   * Returns false when there is nothing to eat. */
  /**
   * A resident's meal at home. The ledger has already bought the household's
   * bread for the hour, so a house that is not short simply eats; only one
   * that is short falls back on what is actually in its chest.
   */
  private eatAtHome(a: Actor, household?: Household) {
    if (!household || household.members.includes(this.state.player.id) || this.conditions?.get(household.id)?.short) return this.feed(a, household);
    a.hunger = Math.max(0, a.hunger - 40);
    return true;
  }
  private feed(a: Actor, household?: Household) {
    const store = household ? this.object(household.storeId) : undefined;
    for (const bag of [a.inventory, store?.inventory]) {
      if (!bag) continue;
      const food = (Object.keys(bag) as ItemId[]).find(
        (k) => this.items[k].edible && (bag[k] ?? 0) > 0,
      );
      if (!food) continue;
      bag[food] = (bag[food] ?? 0) - 1;
      a.hunger = Math.max(0, a.hunger - (this.items[food].edible ?? 0));
      return true;
    }
    return false;
  }
  private ordinaryFish(water: "sea" | "river" | "lake", id: string, clock: number) {
    const setting=this.world.pack.setting!;
    const kinds=fishOf(setting,water).filter(k=>!k.rarity && !k.trap && biting(k,clock/3600,(seasonAt(setting.season,clock)??"spring") as SeasonId,0));
    const fish=kinds[Math.floor(random(this.state.manifest.seed,id,Math.floor(clock/86400),"landed-fish")*kinds.length)];
    return fish && fishItemId(fish);
  }
  /** Places an actor from their precomputed day. Sleeping moves them inside
   * the house, so nobody stands at the door overnight. */
  private followRoutine(a: Actor, routine: Itinerary, clock: number, tick = true) {
    const at = itineraryAt(routine, clock);
    this.aboard(a, at.boat, Math.round(at.x), Math.round(at.y));
    const household = this.household(a.householdId);
    a.offRoutine = false;
    const own = at.carry ?? personalItem(a);
    if (own) a.heldItem = own;
    else delete a.heldItem;
    const sites = this.world.activitySites?.(a.id);
    const gateId = sites?.gateId;
    if (gateId) {
      const gate = this.object(gateId);
      if (gate) gate.open = at.activity !== "rest";
    }
    // The catch hangs while the household is up. The routine puts them at the
    // rack at both ends of the day, so the change happens where you can see it.
    if (sites?.rackId) {
      const rack = this.object(sites.rackId);
      if (rack?.curing && household && tick && !at.moving) {
        const bag=a.inventory ??= {}, day=Math.floor(clock/86400);
        if (at.target?.family==="fish-sorting" && rack.curing.intakeDay!==day) {
          const stock=this.state.economy?.stock[household.id], count=Math.min(5,Math.floor(stock?.fish??0));
          const water=waterfrontMember(this.world,household)?.practice?.water;
          const id=water && this.ordinaryFish(water,a.id,clock);
          if (stock && id && count>0) {
            stock.fish-=count;
            bag[id]=(bag[id]??0)+count;
            rack.curing.intakeDay=day;
          }
        } else if(at.activity==="haul-catch" && Math.hypot(at.x-rack.pos.x,at.y-rack.pos.y)<=3) {
          collectDried(rack,bag,household.id,clock);
          const fish=Object.keys(bag).find(id=>id.startsWith("fish-") && (bag[id]??0)>1);
          if(fish)cureFish(rack,bag,fish,household.id,clock);
        } else if(at.target?.family==="fish-counter" && at.target.id===rack.curing.counter) {
          const stall=this.object(at.target.id);
          if(stall) for(const [id,n] of Object.entries(bag)) {
            if(!n || !(id.startsWith("fish-") || id.startsWith("dried-fish-")))continue;
            stall.inventory[id]=(stall.inventory[id]??0)+n;
            delete bag[id];
          }
        }
      } else if(rack && !rack.curing) rack.open = at.activity !== "rest";
    }
    // A tower storey is a space of its own under the building's id.
    const indoorPlace = at.placeId && this.world.place(parseFloor(at.placeId).place);
    const homeRest = at.activity === "rest" && !at.placeId;
    const room = indoorPlace && !this.burningPlace(indoorPlace.id)
      ? at.placeId
      : homeRest && household?.residence && !this.burningPlace(household.residence)
        ? household.residence
        : undefined;
    if (homeRest && a.basket && household) {
      const store = this.object(household.storeId);
      if (store && distance(store.pos, { x:at.x, y:at.y, space:"outside" }) <= 2.2) {
        this.moveActor(a, { x:Math.round(at.x), y:Math.round(at.y), space:"outside" });
        emptyBasket(a, store);
      }
    }
    if (room && !at.moving && sites?.employment?.kind === "worship" && sites.employment.id === room) {
      const layout = this.interiorOf(room), rite = layout?.observance;
      if (rite && layout.regulars) {
        const now = worshipHours(rite, Math.floor(clock / 86400), Math.floor(clock / 3600) % 24, layout.regulars.hours);
        const doing = (now.peak && rite.service || rite.visit).label;
        if (a.pos.space !== room || a.activity !== doing) this.moveActor(a, this.indoorSpot(a, room, doing));
        a.activity = doing;
        a.offRoutine = true;
        return;
      }
    }
    if (at.activity === "rest" && room) {
      const index = Math.max(0, household?.members.indexOf(a.id) ?? 0);
      if (a.pos.space !== room || a.activity !== at.label || this.misplaced(a, room, at.label)) this.moveActor(a, this.indoorSpot(a, room, at.label, index));
      a.activity = at.label;
      if (homeRest) a.fatigue = Math.max(0, a.fatigue - 0.1);
      // Eating at home is what keeps a resident under the hunger gate below and
      // so on their routine at all. Without it the whole settlement drifts onto
      // the pathfinding fallback over a long session.
      // High enough that one meal covers the night's ~16 points of hunger:
      // followRoutine runs every 12 seconds, and a lower gate empties the
      // household store in a few days.
      // A house short of a staple eats late and little.
      if (homeRest && household && a.hunger > (this.conditions?.get(household.id)?.short ? 65 : 35)) this.eatAtHome(a, household);
      // Indoors the routine's outdoor coordinates mean nothing: let the drawn
      // position fall back to the simulated one.
      a.offRoutine = true;
      return;
    }
    this.moveActor(a, {
      x: Math.round(at.x),
      y: Math.round(at.y),
      space: "outside",
    });
    a.direction = at.direction;
    a.activity = at.label;
    if (tick && !at.moving && at.target?.family === "wild-food" && clock % 120 === 0) {
      const patch = this.object(at.target.id);
      if (patch) pickHandful(a, patch, clock, seasonAt(this.world.pack.setting?.season ?? "spring", clock));
    }
    if (!at.moving && at.target?.family === "food-store") {
      const store = this.object(at.target.id);
      if (store) emptyBasket(a, store);
    }
    if (a.basket) a.heldItem = this.gatheringBasket();
    if (!at.moving && at.activity === "tend" && at.target?.family === "crop" && household &&
        Math.hypot(at.target.x - at.x, at.target.y - at.y) <= 1.5) {
      const q = at.target, key = tileKey(q.x, q.y), setting = this.world.pack.setting;
      if (clock % 300 === 0 && setting && this.state.tiles?.[key]?.tended?.at !== clock) {
        const soil = this.world.topography?.(q.x, q.y)?.field, day = this.state.workday;
        const reserved = day?.day === Math.floor(clock / 86400) && day.field?.cells.some(c => c.x === q.x && c.y === q.y);
        if (soil && !reserved) {
          const farm = this.state.households?.find(h => soil.owner && h.members.includes(soil.owner)) ?? household;
          const season = seasonAt(setting.season, clock) as Season;
          const jobs = cellJobs(this.world, this.state, q, season, this.householdStore(farm).grain ?? 0);
          const job = jobs.includes("harvest") ? "harvest" : jobs[0];
          if (job) {
            this.applyFieldCell(job, q, farm, clock);
            if (job === "harvest") {
              const good = crops[soil.crop].yields!;
              addStock(this.state.economy!, farm, good, good === "grain" ? GRAIN_PER_CELL : 1);
            }
          }
        }
      }
      const mark = this.state.tiles?.[key]?.tended;
      if (mark && clock - mark.at < 30 * 60) {
        a.activity = { weed: "Pulling weeds", prepare: "Opening a planting bed", plant: "Setting seed",
          harvest: "Gathering the crop", water: "Watering seedlings", bank: "Earthing up the row" }[mark.job];
        a.heldItem = this.fieldLoad(mark.job);
      }
    }
    if (at.activity !== "rest" && ["lute", "drum", "flute"].includes(a.heldItem ?? "") && a.origin?.livelihood === "musician")
      a.activity = `Playing the ${this.item(a.heldItem!)?.name.toLowerCase()}`;
  }
  /** The player's household's place on the waterfront, if this is its boat. */
  private ownBoat(o: WorldObject) {
    const h = this.state.households?.find((x) => x.members.includes("player"));
    const m = h && waterfrontMember(this.world, h);
    return m && m.boatId === o.id ? m : undefined;
  }
  private atBoat(o: WorldObject) {
    if(o.vessel) {
      const p=this.state.player,a=this.world.anchorage?.(o.vessel.site);
      if(!a || p.pos.space!=="outside" || p.drivingCart || p.mount || p.perch || p.held || p.deliveryLoad) return false;
      if(p.boat===o.id) return true;
      if(o.vessel.underway && !o.vessel.manual) return false;
      const from=this.object(p.boat);
      if(from?.vessel)return from.vessel.site===o.vessel.site && distance(from.pos,o.pos)<=6;
      return distance(p.pos,o.pos)<=2.5 || o.vessel.form==="lighter" &&
        Math.hypot(o.pos.x-a.shore.x,o.pos.y-a.shore.y)<=3 && distance(p.pos,{...a.landing,space:"outside"})<=2.5;
    }
    const boat = this.ownBoat(o), p = this.state.player.pos;
    return !!boat && Math.min(distance(p, o.pos), distance(p, { ...boat.launch.water, space: "outside" })) <= 2.5;
  }
  private fishingFits(want: NonNullable<ChoiceCard["fishing"]>, t = this.trade()) {
    const setting = this.world.pack.setting;
    if (!t || !setting || !t.process.steps.some((st) => st.at === "grounds")) return false;
    const fate = catchFate(setting), member = waterfrontMember(this.world, t.household);
    return (want.boat === undefined || want.boat === !!member?.practice?.hull) &&
      (want.owed === undefined || want.owed === !!fate.owed) &&
      (want.sold === undefined || want.sold === fate.sold);
  }
  /** A day on the household's own field: its grain comes from the harvest, not the day. */
  private farming(t: NonNullable<ReturnType<Engine["trade"]>>) {
    return t.process.skill === "farming" && t.process.steps.some((st) => st.at === "field");
  }
  /** Notes the sowing and weeding the harvest will repay; on the reaping step,
   * cuts the parcel's standing ripe crop and returns how many cells it was. */
  private tendFarm(t: NonNullable<ReturnType<Engine["trade"]>>, step: string) {
    const s = this.state, now = seasonIndex(s.clock);
    const farm = ((s.economy ??= { hour: Math.floor(s.clock / 3600), stock: {}, short: {} }).farm ??= {});
    if (step === "sow" || step === "plant") farm.sown = now;
    if (step === "weed") farm.weeded = now;
    if (step !== "reap" && step !== "cut") return;
    const parcel = this.farmParcels(t.household)[0];
    if (!parcel) return 0;
    let cells = 0;
    for (let y = parcel.rect.y; y < parcel.rect.y + parcel.rect.h; y++)
      for (let x = parcel.rect.x; x < parcel.rect.x + parcel.rect.w; x++) {
        const f = this.world.topography?.(x, y)?.field;
        if (!f || f.parcel !== parcel.id || f.stage !== "ripe") continue;
        const edit = this.editAt(x, y);
        if (this.pickedNow(edit)) continue;
        edit.picked = s.clock;
        cells++;
      }
    if (cells) this.tilesChanged();
    return cells;
  }
  /** The harvest into the granary: what was standing to reap, how well it
   * was sown and weeded, the year's weather, less the landlord's share. */
  private settleHarvest(t: NonNullable<ReturnType<Engine["trade"]>>): Record<string, number> {
    const s = this.state, setting = this.world.pack.setting, work = s.economy?.work;
    const cells = work?.harvest;
    if (cells === undefined || !s.economy) return {};
    if (!cells) {
      this.event("There was nothing left standing to reap.");
      return {};
    }
    const now = seasonIndex(s.clock), farm = s.economy.farm ?? {};
    const sown = farm.sown !== undefined && now - farm.sown <= 3, weeded = farm.weeded !== undefined && now - farm.weeded <= 2;
    const tended = 0.6 + (sown ? 0.25 : 0) + (weeded ? 0.15 : 0);
    const luck = this.harvestLuck(now);
    const claim = setting && claimFor(setting);
    const grain = cells * GRAIN_PER_CELL * tended * luck * (1 + 0.25 * (work.quality ?? 0));
    const kept = addStock(s.economy, t.household, "grain", grain);
    const weeks = Math.round(kept / Math.max(1, t.household.members.length) / 7);
    const crop = crops[this.farmParcels(t.household)[0]?.crop as CropId]?.label.toLowerCase() ?? "grain";
    this.event(`${luck < 0.85 ? "A poor year." : luck > 1.2 ? "A good year." : "An ordinary year."} You bring in ${cells} rows of ${crop}: enough to feed the house for about ${weeks} weeks.`);
    if (claim?.share) this.event(`${shareWords(claim.share).replace(/^./, (c) => c.toUpperCase())} of it is owed to ${claim.to}, collected in the ${claim.due}.`);
    if (!sown) this.event("The field was never properly sown this year, and it shows.");
    else if (!weeded) this.event("The weeds took their share.");
    return kept ? { grain: kept } : {};
  }
  /** A farm's making this hour against an ordinary hour's: the grain comes in
   * when its crop is ripe, by the size of its field and the year it was. */
  harvestYield(h: Household, hour: number) {
    const setting = this.world.pack.setting;
    if (!setting) return 1;
    const parcel = this.farmParcels(h)[0], crop = parcel && crops[parcel.crop as CropId];
    const ripe = crop ? Object.values(crop.calendar).filter((st) => st === "ripe").length : 0;
    if (!parcel || !ripe) return 1;
    const clock = hour * 3600;
    if (cropStage(parcel.crop as CropId, seasonAt(setting.season, clock) as Season, setting.lat) !== "ripe") return 0;
    return (4 / ripe) * this.harvestLuck(seasonIndex(clock)) * Math.min(1.5, Math.max(0.5, parcel.cells / PARCEL_CELLS));
  }
  /** One year's harvest weather for the whole country, from poor to good. */
  private harvestLuck(season: number) {
    return 0.6 + 0.8 * random(this.state.manifest.seed, "harvest-year", Math.floor(season / 4));
  }
  /** The farm day a crop's stage this season calls for: sowing, weeding,
   * harvest, or the slack season when the field is bare. */
  private cropSeason(household: Household, season: SeasonId): SeasonId {
    const crop = this.farmParcels(household)[0]?.crop;
    if (!crop || !crops[crop]) return season;
    const stage = cropStage(crop as CropId, season, this.world.pack.setting?.lat ?? 0);
    return stage === "sown" ? "spring" : stage === "green" ? "summer" : stage === "ripe" ? "autumn" : "winter";
  }
  /** The share of a catch that goes to whoever holds the water, as a fraction. */
  private catchOwed() {
    const setting = this.world.pack.setting;
    return this.state.economy?.work?.catch !== undefined && setting ? catchFate(setting).owed?.share ?? 0 : 0;
  }
  /** The catch handed over, sold or shared out at the end of a day's fishing. */
  private settleCatch(t: NonNullable<ReturnType<Engine["trade"]>>): Record<string, number> {
    const setting = this.world.pack.setting;
    if (!setting) return {};
    const fate = catchFate(setting), preserve = waterfrontMember(this.world, t.household) && this.preserve(t.household);
    // A catch the player fished by hand is the fish they carry home.
    const inv = this.state.player.inventory, landed = this.state.economy?.work?.landed;
    let sale = 0, count = 0;
    for (const [id, n] of Object.entries(landed ?? {})) {
      const have = Math.min(inv[id] ?? 0, n ?? 0);
      if (!have) continue;
      if (trophyFish.has(id)) { this.event("You set your trophy catch aside to keep."); continue; }
      sale += (have - Math.round(have * (fate.owed?.share ?? 0))) * this.sellPrice(id);
      count += have; inv[id]! -= have;
      if (!inv[id]) delete inv[id];
    }
    if (landed && !count) return {};
    if (fate.owed) this.event(`${fate.owed.share >= 0.25 ? "A quarter" : "A tenth"} of the catch goes to ${fate.owed.to}.`);
    if ((preserve === "salt" || preserve === "ferment") && !this.saltFor(t.household))
      this.event("There is no salt in the house, so the rest has to be eaten or sold fresh today.");
    else if (preserve && preserve !== "fresh") this.event(`The rest is put by: ${preserveWords[preserve].doing.toLowerCase()}.`);
    if (fate.sold && landed && this.coined()) {
      inv.coin = (inv.coin ?? 0) + sale;
      this.event(`${fate.buyer.replace(/^./, (c) => c.toUpperCase())} buys the rest of the catch for ${amountIn(setting, sale, true)}.`);
      return sale ? { coin: sale } : {};
    }
    if (fate.sold) {
      const coin = this.takings(2, (amount) => `${fate.buyer.replace(/^./, (c) => c.toUpperCase())} pays you ${amount} for the fish.`);
      if (!coin.coin) this.event("You trade the fish at the market for what the house needs.");
      return coin;
    }
    const kin = this.state.player.relations
      ?.map((r) => this.state.actors.find((a) => a.id === r.other && !a.dead && !t.household.members.includes(a.id)))
      .find((a) => a && a.kind === "human");
    if (kin) this.regard(kin, 1, "warm");
    this.event(kin ? `You share out the catch. ${kin.name.split(" ")[0]}'s family gets a good part of it.` : "You share out the catch with the neighbours.");
    return {};
  }
  /** A day's catch takes a measure of salt: the player's own, else bought from
   * the house's salt-maker or the market. */
  private saltFor(h: Household) {
    const inv = this.state.player.inventory, economy = this.state.economy;
    if (inv.salt) {
      inv.salt -= 1;
      return true;
    }
    const SALTING = 5;
    for (const id of [h.id, h.buys?.find((b) => b.good === "salt")?.from, "import"]) {
      const stock = id ? economy?.stock[id] : undefined;
      if (stock?.salt && stock.salt >= SALTING) {
        stock.salt -= SALTING;
        return true;
      }
    }
    return false;
  }
  private preserve(household: Household) {
    const h = household.residence?.includes("-waterfront-") ? household.residence.split("-waterfront-")[0] : undefined;
    const plan = h ? (this.world as { planOf?: (id: string) => { waterfront?: { preserve?: Preserve } } | undefined }).planOf?.(h) : undefined;
    return plan?.waterfront?.preserve;
  }
  private practices = new Map<string, ReturnType<Engine["fishing"]>>();
  /** A fishing household's catch this hour against an ordinary one, by the
   * same season, hour and daily luck as the player's own day on the water. */
  catchYield(h: Household, hour: number) {
    const setting = this.world.pack.setting;
    if (!setting) return 1;
    if (!this.practices.has(h.id)) this.practices.set(h.id, this.fishing(h));
    const practice = this.practices.get(h.id);
    if (!practice) return 1;
    const day = Math.floor(hour / 24);
    return catchOf(setting, practice, (seasonAt(setting.season, hour * 3600) ?? "spring") as SeasonId,
      hour % 24, random(this.state.manifest.seed, "catch", h.id, day)).factor;
  }
  /** A hunting household's game this hour against an ordinary one, by season, hour and daily luck. */
  gameYield(h: Household, hour: number) {
    const setting = this.world.pack.setting;
    return setting ? gameOf(setting, (seasonAt(setting.season, hour * 3600) ?? "spring") as SeasonId, hour % 24,
      random(this.state.manifest.seed, "game", h.id, Math.floor(hour / 24))).factor : 1;
  }
  /** The words for a hunter's day: their weapon, their snares, and where the kill goes. */
  private huntingWords(household: Household | undefined, a: Actor): Record<string, string> {
    const setting = this.world.pack.setting;
    if (!setting) return {};
    const seed = this.state.manifest.seed, salt = household?.id ?? a.id;
    const weapon = huntWeapon(setting, random(seed, "weapon", salt), a.inventory.bow || a.inventory.crossbow || a.inventory.musket || a.inventory.rifle || a.inventory.blowgun ? "bow" : a.inventory.spear || a.inventory.harpoon ? "spear" : undefined);
    const fate = huntFate(setting);
    return {
      ready: huntWords[weapon].ready, weapon: huntWords[weapon].weapon, danger: dangerOf(setting), lord: fate.owed?.to ?? "the lord",
      hunt: keepsTraps(setting, random(seed, "traps", salt), a.origin?.roleLabel ?? a.role) ? "Check the snares, then track game" : "Track and hunt wild game",
      home: fate.owed ? `Bring the kill home and set aside ${fate.owed.to}'s share` : fate.sold ? `Bring the kill home and sell the meat to ${fate.buyer}` : "Bring the kill home and share it out",
    };
  }
  private huntingFits(want: NonNullable<ChoiceCard["hunting"]>, t = this.trade()) {
    const setting = this.world.pack.setting;
    if (!t || !setting || !t.process.steps.some((st) => st.scene === "hunt")) return false;
    const fate = huntFate(setting);
    return (want.owed === undefined || want.owed === !!fate.owed) &&
      (want.sold === undefined || want.sold === fate.sold) &&
      // A kill worth a card is a big one, not a snared hare.
      (want.kill === undefined || want.kill === (this.state.player.inventory.meat ?? 0) >= 3);
  }
  /** Whether today's hunt has gone on long enough to give up. */
  huntOver() {
    const t = this.trade(), work = this.state.economy?.work;
    return !!t && t.process.steps[t.stage]?.scene === "hunt" && work?.day === t.day && work.since !== undefined &&
      this.state.clock - work.since >= GIVE_UP_HOURS * 3600;
  }
  /** A hunt given up: why the game was not there, and whatever the snares held. */
  private emptyHanded(t: NonNullable<ReturnType<Engine["trade"]>>) {
    const s = this.state, p = s.player, setting = this.world.pack.setting;
    if (!setting) return;
    const game = gameOf(setting, (seasonAt(setting.season, s.clock) ?? "spring") as SeasonId, (s.clock / 3600) % 24,
      random(s.manifest.seed, "game", t.household.id, t.day));
    const snared = keepsTraps(setting, random(s.manifest.seed, "traps", t.household.id), p.origin?.roleLabel ?? p.role) &&
      random(s.manifest.seed, "snare", t.household.id, t.day) < game.factor / 2;
    if (snared) {
      p.inventory.meat = (p.inventory.meat ?? 0) + 1;
      p.inventory.hide = (p.inventory.hide ?? 0) + 1;
    }
    this.event(`${snared ? "You give up on bigger game, but the snares held something small." : "You give up and head home empty-handed."} ${game.lean ? game.why : "The tracks you found were old ones."}`);
  }
  /** The day's meat and hides, out of the bag and into the house's store:
   * a share to whoever held the game, then sold or shared round the kin. */
  private settleHunt(t: NonNullable<ReturnType<Engine["trade"]>>): Record<string, number> {
    const s = this.state, p = s.player, setting = this.world.pack.setting;
    const meat = p.inventory.meat ?? 0, hide = p.inventory.hide ?? 0;
    if (!setting || (!meat && !hide)) return {};
    delete p.inventory.meat;
    delete p.inventory.hide;
    const fate = huntFate(setting);
    const made = { meat: Math.round(meat * (1 - (fate.owed?.share ?? 0))), hide };
    if (fate.owed && meat) this.event(`A quarter of the meat goes to ${fate.owed.to}.`);
    const stock = (s.economy!.stock[t.household.id] ??= {});
    for (const [g, n] of Object.entries(made)) if (n) stock[g] = (stock[g] ?? 0) + n;
    if (fate.sold) {
      const coin = this.takings(Math.max(1, Math.round(made.meat / 3)), (amount) => `${fate.buyer.replace(/^./, (c) => c.toUpperCase())} pays you ${amount} for the meat.`);
      if (!coin.coin) this.event("You trade the meat at the market for what the house needs.");
      return { ...made, ...coin };
    }
    const kin = p.relations
      ?.map((r) => s.actors.find((a) => a.id === r.other && !a.dead && !t.household.members.includes(a.id)))
      .find((a) => a && a.kind === "human");
    if (kin) this.regard(kin, 1, "warm");
    this.event(kin ? `You share out the meat. ${kin.name.split(" ")[0]}'s family gets a good part of it.` : "You share out the meat with the neighbours.");
    return made;
  }
  /** How the player's household fishes: its waterfront practice, else from the bank. */
  private fishing(household: Household) {
    const setting = this.world.pack.setting;
    const water = setting && waterOf(setting);
    return waterfrontMember(this.world, household)?.practice ??
      (setting ? fishingPractice(setting, water ?? "river", `${this.state.manifest.seed}:${household.id}`, 0) : undefined);
  }
  /** In the boat while over water with it, and the boat gone from its
   * mooring meanwhile; back at the mooring once ashore. */
  private aboard(a: Actor, boat: string | undefined, x: number, y: number) {
    const on = !!boat && this.wet(x, y);
    if (a.boat && (!on || a.boat !== boat)) {
      const moored = this.object(a.boat);
      if (moored) delete moored.away;
      delete a.boat;
      if (a.afloat === "boat") delete a.afloat;
    }
    if (!on) return;
    a.boat = boat;
    a.afloat = "boat";
    const out = this.object(boat!);
    if (out) out.away = true;
  }
  private wet(x: number, y: number) {
    return this.world.topography
      ? waterDepthAt(this.world.topography, x + 0.5, y + 0.5) > 0.2
      : this.world.terrain(x, y) === "water";
  }
  /** A guard's watch over warded ground. A stranger coming close to it, or
   * going in, brings them down off their vehicle -- all but the driver, who
   * keeps the team -- and across: to bar the way outside, or in through the
   * gate after them. One who stays after the warning is walked out through the
   * gate. With the ground clear again they go back and climb aboard. */
  /** A gate guard or the night round: to the post or round on shift, to the
   * rest spot off it, walking when anyone could see, placed when nobody can. */
  private keepPost(a: Actor, post: NonNullable<Actor["post"]>, clock: number) {
    const night = dark(clock);
    const on = !!post.night === night;
    // A patrol keeps step with its leader, a cell to the side.
    const lead = on && post.with ? this.state.actors.find((o) => o.id === post.with) : undefined;
    if (lead && lead.pos.space === "outside") {
      const to = { x: lead.pos.x + (post.beside ?? 1), y: lead.pos.y, space: "outside" as const };
      a.heldItem = armsOf(a);
      a.offRoutine = false;
      a.activity = lead.activity;
      if (a.pos.x === to.x && a.pos.y === to.y && a.pos.space === "outside") a.direction = lead.direction;
      else if (!this.visible(a.pos) && !this.visible(to)) {
        if (!this.blocked(to.x, to.y, "outside") && !this.actorAt(to, a.id)) this.moveActor(a, to);
      } else this.stepToward(a, to, !!this.state.manifest.watchRouting);
      return;
    }
    const round = on && post.round;
    if (!round) delete post.arrive;
    if (round && a.pos.x === round[post.leg ?? 0].x && a.pos.y === round[post.leg ?? 0].y) {
      post.leg = ((post.leg ?? 0) + 1) % round.length;
      delete post.arrive;
    }
    const to = { ...(round ? round[post.leg ?? 0] : on ? post.at : post.rest), space: "outside" as const };
    a.heldItem = on && post.torch && night ? "torch" : armsOf(a);
    const hour = Math.floor(clock / 3600);
    if (round && post.night && post.called !== hour && this.state.player.pos.space === "outside" && distance(a.pos, this.state.player.pos) < 14) {
      post.called = hour;
      this.event(`${a.name} ${this.hourCall(hour % 24)}`, "social", a.pos);
    }
    a.offRoutine = false;
    // Someone else on the rest spot: beside it will do.
    const there = a.pos.space === "outside" && (a.pos.x === to.x && a.pos.y === to.y || (!on && distance(a.pos, to) < 1.5));
    if (!there) {
      const unseen = !this.visible(a.pos) && !this.visible(to);
      const watchRouting = !!this.state.manifest.watchRouting;
      if (watchRouting && (unseen || this.working)) {
        // Unseen patrols and work time skips keep the walking time between posts.
        if (round) post.arrive ??= clock + 6 * (Math.abs(a.pos.x - to.x) + Math.abs(a.pos.y - to.y));
        if (post.arrive === undefined || clock >= post.arrive) {
          if (!this.blocked(to.x, to.y, "outside") && !this.actorAt(to, a.id)) this.moveActor(a, to);
          else if (round) post.leg = ((post.leg ?? 0) + 1) % round.length;
          delete post.arrive;
        }
      } else {
        delete post.arrive;
        if (unseen && !round && !this.blocked(to.x, to.y, "outside") && !this.actorAt(to, a.id))
          this.moveActor(a, to);
        else this.stepToward(a, to, watchRouting);
      }
      a.activity = post.doing ?? (round ? "Walking the night round" : on ? "Going on watch" : "Coming off watch");
      return;
    }
    if (on && post.face !== undefined) a.direction = post.face;
    a.activity = post.doing ?? (!on ? "Off watch, resting by the gate" : this.gateShutNear(a) ? "Keeping the shut gate" : "Keeping the gate");
  }
  /** What a night watch calls or strikes on the hour, by where the town is. */
  private hourCall(hour: number) {
    const s = this.world.pack.setting, clock = hour % 12 || 12;
    if (s?.culture === "east-asian" && s.lon > 128) return `knocks the clappers together and calls, "Watch out for fire!"`;
    if (s?.culture === "east-asian") return `beats the watch drum: the ${["first", "second", "third", "fourth", "fifth"][Math.min(4, Math.floor(((hour + 5) % 24) / 2))]} watch of the night.`;
    if (s?.culture === "european") return `calls out, "${clock} o'clock, and all's well!"`;
    return `calls out the hour and that all is quiet.`;
  }
  private gateShutNear(a: Actor) {
    return townGateShut(this.state.clock) && [...this.walls().gates.keys()].some((k) => {
      const [x, y] = k.split(",").map(Number);
      return Math.hypot(a.pos.x - x, a.pos.y - y) < 3;
    });
  }
  private keepWatch(a: Actor, clock: number) {
    const guard = a.guard!;
    const ward = this.world.ward?.(guard.ward);
    if (!ward) return;
    const p = this.state.player.pos;
    const r = ward.rect;
    const inside = p.space === ward.placeId;
    const near = p.space === "outside" && p.x >= r.x - 3 && p.x < r.x + r.w + 3 && p.y >= r.y - 3 && p.y < r.y + r.h + 3;
    if (inside || near) guard.since = clock;
    const alarmed = guard.since !== undefined && clock - guard.since < 90;
    const mount = a.mount ?? a.dismounted;
    const v = mount && this.world.vehicle?.(mount.vehicle);
    const gate = { x: ward.gate.x, y: ward.gate.y, space: "outside" };
    if (alarmed && a.mount) {
      const to = inside ? gate : p;
      if (Math.hypot(a.pos.x - to.x, a.pos.y - to.y) > 40) return;
      if (a.mount.place === 0 && v && v.crew.length > 1) return;
      a.dismounted = a.mount;
      delete a.mount;
      const step = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]
        .map(([dx, dy]) => ({ x: a.pos.x + dx, y: a.pos.y + dy }))
        .find((q) => !this.blocked(q.x, q.y, "outside"));
      if (step) this.moveActor(a, { ...step, space: "outside" });
      this.event(`${a.name} leaps down from the ${(v?.label ?? "cart").toLowerCase()} and comes striding toward you.`);
      this.cue(a.id, "alarm", to);
      return;
    }
    if (alarmed && !a.mount) {
      // Following in: from the gate, through it, to the stranger's side.
      if (inside && a.pos.space === "outside" && Math.hypot(a.pos.x - gate.x, a.pos.y - gate.y) <= 1.6) {
        const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]]
          .map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy }))
          .find((q) => !this.blocked(q.x, q.y, ward.placeId)) ?? { x: p.x, y: p.y + 1 };
        this.moveActor(a, { ...beside, space: ward.placeId });
        this.event(`${a.name} comes in through the gate after you.`);
      }
      const here = a.pos.space === p.space;
      const to = here ? p : gate;
      a.errand = { to: { ...to }, label: "Coming to turn a stranger back", until: clock + 120 };
      a.offRoutine = true;
      if (here && Math.hypot(a.pos.x - p.x, a.pos.y - p.y) <= 1.6) {
        if (guard.warned === undefined || clock - guard.warned > 300) {
          guard.warned = clock;
          this.cue(a.id, "point", p);
          this.cards.push({ kind: "speech", title: a.name, speaker: a.id,
            text: inside ? "This is the god's house. Out, the way you came." : "Keep back from the god's gate, stranger." });
          this.approacher = { id: a.id, until: clock + 300,
            situation: "The player has walked onto the sacred ground you guard. You have come down to bar their way and order them out, and you will not be talked round." };
        } else if (inside && clock - guard.warned > 45) {
          guard.warned = clock;
          // Out past the ground they watch, so a stranger who walks on is let be.
          const out = { x: ward.gate.x, y: ward.gate.y + 4, space: "outside" as const };
          if (!this.blocked(out.x, out.y, "outside")) this.moveActor(this.state.player, out);
          this.moveActor(a, { x: ward.gate.x + 1, y: ward.gate.y + 1, space: "outside" });
          this.cue(a.id, "anger", out);
          this.event(`${a.name} takes you hard by the arm and marches you out through the gate.`);
        }
      }
      return;
    }
    if (!alarmed && a.dismounted && v) {
      // Out of a precinct first, then back to the vehicle.
      if (a.pos.space !== "outside") {
        this.moveActor(a, { x: ward.gate.x, y: ward.gate.y + 1, space: "outside" });
        return;
      }
      const at = vehicleAt(v, clock);
      const to = { x: Math.round(at.x), y: Math.round(at.y), space: "outside" as const };
      if (Math.hypot(a.pos.x - to.x, a.pos.y - to.y) <= 2.2) {
        a.mount = a.dismounted;
        delete a.dismounted;
        delete a.errand;
        a.offRoutine = false;
      } else {
        a.errand = { to, label: `Going back to the ${v.label.toLowerCase()}`, until: clock + 120 };
        a.offRoutine = true;
      }
    }
  }
  private restInWard(a: Actor) {
    if (a.pos.space !== "outside" && this.world.place(a.pos.space)?.institution === "hospital" && this.indoorUses.get(a.id)?.role === "bed") return true;
    const range = (p: Place) => Math.hypot(p.entrance.x - a.home.x, p.entrance.y - a.home.y);
    const wards = this.world.places.filter(p => p.institution === "hospital" && range(p) <= 60 && !this.burningPlace(p.id))
      .sort((p,q) => range(p) - range(q));
    for (const ward of wards) {
      const room = this.interiorOf(ward.id);
      const free = room?.beds.some(b => {
        const pos = {x:b.x,y:b.y,space:ward.id};
        return !this.actorAt(pos,a.id) && !this.playerOn(pos);
      });
      if (!free) continue;
      this.moveActor(a, this.indoorSpot(a, ward.id, "Resting in a ward bed"));
      a.offRoutine = true;
      return true;
    }
    return false;
  }
  /** Keeps a dormant resident indoors at their household, or at their door
   * when the house has no interior. */
  private park(a: Actor) {
    const household = this.household(a.householdId);
    const room = this.regularsAt()?.get(a.id);
    if (room) {
      a.offRoutine = true;
      if (a.pos.space !== room.space || a.activity !== room.label) {
        a.activity = room.label;
        this.moveActor(a, this.indoorSpot(a, room.space, room.label, room.index));
      }
      return;
    }
    a.offRoutine = true;
    a.activity = "At home";
    a.hunger = Math.min(a.hunger, 30);
    a.fatigue = Math.max(0, a.fatigue - 0.1);
    if (household?.residence && !this.burningPlace(household.residence)) {
      const index = Math.max(0, household.members.indexOf(a.id));
      if (a.pos.space !== household.residence || this.misplaced(a, household.residence, a.activity)) this.moveActor(a, this.indoorSpot(a, household.residence, a.activity, index));
    } else if (a.pos.space === "outside" && distance(a.pos, a.home) > 0) {
      this.moveActor(a, copy(a.home));
    }
  }
  private regulars?: { key: string; seated?: Map<string, { space: string; label: string; index: number }>; raw?: string[] };
  /** Who is in the communal room the player stands in, beyond those whose
   * day is simulated: grown neighbours off the routine budget, a fresh draw
   * each day and hour, enough to fill the room's share of seats. Only while
   * the player is inside, since nobody else sees the room. */
  private regularsAt() {
    const space = this.state.player.pos.space, hour = Math.floor((this.state.clock / 3600) % 24);
    const key = `${space}:${Math.floor(this.state.clock / 3600)}`;
    if (this.regulars?.key === key) return this.regulars.seated;
    this.regulars = { key };
    const room = space === "outside" ? undefined : this.interiorOf(space);
    const storey = parseFloor(space), place = room?.regulars && this.world.place(storey.place);
    if (!room?.regulars || !place) return;
    // An office floor has its own staff and no callers off the street.
    const floor = this.towerOf(place.id)?.floors[storey.n];
    if (floor && !floor.customers) return;
    const [from, to] = room.regulars.hours;
    const day = Math.floor(this.state.clock / 86400);
    const rite = room.observance, service = rite && worshipHours(rite, day, hour, [from,to]);
    if (service ? !service.fill : from <= to ? hour < from || hour >= to : hour < from && hour >= to) return;
    const classrooms = room.rooms.some(b => b.role === "classroom");
    const seated = new Map<string, { space: string; label: string; index: number }>();
    const staff = rite?.service ? "worship" : classrooms ? "school" : place.institution === "hospital" ? "hospital" : room.institution === "magistracy" ? "administration" : undefined;
    if (staff) {
      for (const a of this.state.actors) {
        if (a.dead || a.terror || this.laidUp(a.id) || a.work.x !== place.entrance.x || a.work.y !== place.entrance.y) continue;
        const job = this.world.activitySites?.(a.id)?.employment;
        if (job?.id !== space || job.kind !== staff) continue;
        const i = seated.size, label = rite ? (service?.peak && i === 0 && rite.service || rite.visit).label : staff === "school" ? "Teaching a class" : staff === "hospital" ? wardDuties[(i + hour) % wardDuties.length].label :
          /magistrate|governor|judge/i.test(a.role) ? "Holding court" : "Writing in the register";
        seated.set(a.id, {space,label,index:i});
      }
    }
    this.regulars.seated = seated;
    if (!room.regulars.fill) return seated;
    const near = this.state.actors
      .filter((a) => a.kind === "human" && (classrooms ? (a.age ?? 30) >= 6 && (a.age ?? 30) < 16 : (a.age ?? 30) >= 16) && !a.terror && !a.dead &&
        (rite ? !(a.staff || a.task || a.underground || a.post || a.watch || a.mount || a.tends || a.errand || this.laidUp(a.id)) : this.world.dormant?.(a.id)) &&
        this.household(a.householdId)?.residence !== space && Math.hypot(a.home.x - place.entrance.x, a.home.y - place.entrance.y) <= 60)
      .sort((a, b) => random(this.state.manifest.seed, "regular", a.id, day) - random(this.state.manifest.seed, "regular", b.id, day));
    const label = classrooms ? "At school" : MACHINE_WORK[room.params.styles.machine ?? ""] ?? `At ${(floor?.name ?? place.name).replace(/^The /, "the ")}`;
    // Where people stand, as in a medieval nave or a playhouse pit, the floor sets the count.
    const places = Math.max(room.seats.length, Math.floor(room.walk.size / 6));
    const pewCount = room.seats.filter((s) => s.kind === "pew").length;
    const capacity = classrooms || (room.staff?.length && pewCount > 0) ? pewCount : places;
    const tradition = rite?.tradition;
    const attends = (a:Actor) => !!tradition && !!beliefsForActor(this.world.pack.setting,a).worship?.includes(tradition);
    const rawCount = Math.round(capacity * room.regulars.fill * (service?.fill ?? 1));
    const count = room.staff?.length && pewCount > 8 ? Math.min(rawCount, Math.max(0, pewCount - 8)) : rawCount;
    let visitors = near.slice(0, count);
    if (tradition && service?.peak) {
      const peers = sanctuaryAt(place) ? this.world.places.filter(p => (p.worshipSchool ?? sanctuaryAt(p)?.faith) === tradition) : [];
      const members = [], guests = [];
      for (const a of near) {
        if (attends(a)) {
          if (peers.length < 2 || localCongregation(peers,a.home,[tradition])?.id === space) members.push(a);
        } else if (rite?.diner || !guests.length) guests.push(a);
      }
      visitors = [...members, ...guests].slice(0, count);
    }
    const leader = !seated.size && service?.peak && rite?.layLeader && visitors.find(a =>
      attends(a) && (rite.layLeader === "adult" || (a.origin?.sex ?? a.appearance?.physique?.sex) === "male"));
    visitors.forEach((a,index) => {
      if (seated.has(a.id)) return;
      let doing = rite ? (a === leader && rite.service ? rite.service : service?.peak && index % 4 !== 3 ? rite.gathering : rite.visit).label : label;
      if (rite?.diner && doing === rite.visit.label && (service?.peak ? index % 8 === 3 : index % 3 !== 0)) doing = rite.diner.label;
      if (rite && !attends(a) && doing !== rite.diner?.label) doing = "Visiting quietly";
      if (room.institution === "bazaar")
        doing = /merchant|trader|seller|shopkeeper|potter|draper/i.test(a.role) ? "Minding the stall" : "Looking over the wares";
      if (room.institution === "magistracy")
        doing = /clerk|scribe|registrar/i.test(a.role) ? "Writing in the register" : "Waiting to be heard";
      seated.set(a.id, {space,label:doing,index});
    });
    // In the player's own house the neighbours come in one by one and go when they have paid.
    const house = this.state.house;
    if (house?.space === space) {
      this.regulars.raw = [...seated.keys()];
      for (const id of this.regulars.raw) {
        const c = house.callers[id];
        if (!c || c.gone || c.from > this.state.clock) seated.delete(id);
      }
    }
    return seated;
  }
  /** Seconds from now until the next morning, for a night's sleep. */
  /** The hour the player's day starts: their trade's, or six. */
  rises() {
    return this.trade()?.process.rises ?? 6;
  }
  untilMorning(hour = this.rises()) {
    const now = this.state.clock;
    const target = Math.floor(now / 86400) * 86400 + hour * 3600;
    return Math.max(600, (target > now ? target : target + 86400) - now);
  }

  /** Lodging details if the player is inside an inn or caravanserai. */
  innInfo(placeId = this.state.player.pos.space) {
    if (!placeId || placeId === "outside") return undefined;
    const place = this.world.place(placeId);
    const profile = place && innProfileFor(place.claim);
    if (!place || !profile?.inn) return undefined;
    const stay = this.state.lodging?.[placeId];
    const checkedIn = !!stay && stay.until > this.state.clock;
    const nights = stay?.nights ?? 0;
    const terms = innTerms(profile, nights, this.coined());
    const keeper = this.state.actors.find(
      (a) =>
        a.kind === "human" &&
        !a.dead &&
        a.pos.space === placeId &&
        /innkeeper|publican|porter|host/i.test(a.role),
    );
    const coins = this.state.player.inventory.coin ?? 0;
    return {
      place,
      profile,
      keeper,
      terms,
      checkedIn,
      room: stay?.room,
      canAffordRoom: coins >= terms.roomCost,
      canAffordMeal: coins >= terms.roomCost + terms.mealCost,
    };
  }

  /** Check into an inn for the night, optionally taking supper and sleeping until morning. */
  lodge(placeId: string, meal = false, sleepNow = false) {
    const info = this.innInfo(placeId);
    const p = this.state.player;
    if (!info || p.dead) return;
    const { profile, keeper, terms } = info;
    const servesMeal = meal || terms.mealIncluded;
    const cost = terms.roomCost + (meal ? terms.mealCost : 0);
    if (cost > 0) {
      p.inventory.coin = Math.max(0, (p.inventory.coin ?? 0) - cost);
      this.cue(keeper?.id ?? "player", "take-coin", keeper?.pos ?? p.pos);
    }
    const prev = this.state.lodging?.[placeId];
    const nights = (prev?.nights ?? 0) + 1;
    const layout = this.interiorOf(placeId);
    const sleepRooms = layout?.rooms.filter((r) => r.role === "sleep") ?? [];
    const chosenRoom = sleepRooms.length
      ? sleepRooms[Math.floor(random(this.state.manifest.seed, "inn-room", placeId, nights) * sleepRooms.length)].label
      : terms.grand
        ? `Room ${((nights - 1) % 6) + 1}`
        : "Guest chamber";
    (this.state.lodging ??= {})[placeId] = {
      until: this.state.clock + this.untilMorning() + 3600,
      meal: servesMeal,
      nights,
      room: chosenRoom,
    };
    const hostLine =
      terms.endowedLeft > 0
        ? `The foundation covers three nights for travellers — ${chosenRoom} is yours.`
        : terms.gift
          ? `The host welcomes you into the compound and shows you to ${chosenRoom}.`
          : profile.inn?.modern
            ? `The clerk enters your name in the register and hands you the key to ${chosenRoom}.`
            : terms.mealIncluded
              ? `The innkeeper prepares ${chosenRoom} and sets out ${terms.mealName}.`
              : `The innkeeper takes your ${cost ? `${cost} coin${cost === 1 ? "" : "s"}` : "word"} and points you to ${chosenRoom}.`;
    this.event(hostLine);
    if (servesMeal) {
      p.hunger = Math.max(0, p.hunger - 45);
      this.cue("player", "warm", p.pos);
      if (!terms.mealIncluded) this.event(`You sit down to ${terms.mealName}.`);
    } else {
      this.cue(keeper?.id ?? "player", "warm", keeper?.pos ?? p.pos);
    }
    if (keeper) this.regard(keeper, 1);
    if (sleepNow) this.sleep(this.untilMorning());
  }

  /** Where the player would lie down: their own bed, an inn bed they checked into, any bed in reach, or the
   * ground. */
  shelter() {
    const p = this.state.player;
    const bed = this.state.objects.find(
      (o) =>
        o.kind === "bed" &&
        o.pos.space === p.pos.space &&
        distance(o.pos, p.pos) <= 2.5,
    );
    const household = this.state.households?.find((h) =>
      h.members.includes("player"),
    );
    const own =
      !!bed &&
      (!bed.owner ||
        bed.owner === "player" ||
        (!!household && household.residence === p.pos.space));
    const inn = this.innInfo(p.pos.space);
    const lodged = !!inn?.checkedIn;
    return {
      bed,
      own,
      lodged,
      innLabel: lodged ? inn.place.name : undefined,
      innRoom: lodged ? inn.room : undefined,
      indoors: p.pos.space !== "outside",
      /** Under a roof of some kind, whether or not it is yours. */
      covered: p.pos.space !== "outside" || !!bed,
    };
  }

  /**
   * Sleep or long rest. One step of the clock, then the night's account:
   * shelter decides how much good it did, and a night in the open can cost
   * something. Every roll is seeded, so a replay spends the same night.
   */
  sleep(seconds: number) {
    const p = this.state.player;
    if (p.dead) return;
    const started = this.state.clock;
    const { bed, own, lodged, innLabel, innRoom, indoors, covered } = this.shelter();
    const innBefore = lodged ? this.innInfo(p.pos.space) : undefined;
    const fatigueBefore = p.fatigue;
    const healthBefore = p.health ?? 100;
    const setting = this.world.pack.setting;
    const seed = this.state.manifest.seed;
    const before = p.activity;
    const day = this.state.today;
    p.activity = "Sleeping";
    this.advance(seconds);
    if (p.dead) return;
    p.activity = before === "Sleeping" ? "Exploring" : before;

    const hours = seconds / 3600;
    // A proper inn bed clears fatigue completely; your own bed is worth roughly twice the bare ground.
    const quality = lodged ? 1.2 : own ? 1 : bed ? 0.85 : indoors ? 0.7 : 0.45;
    p.fatigue = Math.max(0, p.fatigue - hours * 14 * quality);

    // The same fallbacks the scene shows, so a night in the visible rain is a
    // night in the rain.
    const weather = weatherAt(
      skySeed(this.state.manifest),
      setting?.climate ?? "temperate",
      setting?.season ?? "spring",
      started + seconds / 2,
    );
    const roll = (key: string) => random(seed, "sleep", started, key);
    const cold = weather.tempC < 8;
    const wet = weather.condition === "rain" || weather.condition === "snow";
    const rough = !covered && hours >= 3;

    const startHour = Math.floor(started / 3600) % 24;
    const overnight = hours >= 5 && (startHour >= 18 || startHour < 4);
    if (this.state.complex?.kind === "prison" && hours >= 5) {
      prisonNight(this.complex);
    } else {
      this.event(
        lodged && hours >= 5
          ? `You wake rested in ${innRoom ?? "your room"} at the ${innLabel?.toLowerCase() ?? "inn"}, warm from a full night's sleep.`
          : hours >= 5
            ? `You sleep ${own ? "in your own bed" : bed ? "on a bed not your own" : indoors ? "under a roof" : "on the ground"}.`
            : `You lie down and rest ${Math.round(hours)} hour${hours >= 2 ? "s" : ""}.`,
      );
    }

    const b = this.state.baby;
    if (b?.with === "player" && hours >= 5) {
      const q = b.night?.day === Math.floor(started / 86400) ? b.night.quality : 0.5;
      p.fatigue = Math.max(0, Math.min(100, p.fatigue + (q >= 0.7 ? -6 : q >= 0.35 ? 3 : 8)));
      this.event(q >= 0.7 ? `${b.name} sleeps through until first light.` : q >= 0.35 ? `${b.name} wakes you once in the night to be fed.` : `${b.name} wakes you again and again, and you get up tired.`);
      Object.assign(b, { milk: 25, tired: 5, calm: 90, wet: 0, mood: "watching", still: 0, lull: 0 });
      delete b.need;
    }
    // A proper night is the one thing that mends you; an inn's warm hearth and linen mend you faster.
    const canMend = !this.state.manifest.survival || p.hunger < 75;
    let injuryEased = false;
    if (covered && hours >= 5 && canMend) {
      this.heal(lodged ? 14 : own ? 6 : 4);
      if (lodged) {
        const stay = this.state.lodging?.[p.pos.space];
        if (stay) stay.until = this.state.clock;
        this.cue("player", "warm", p.pos);
        if (p.injury) {
          p.injury.until = Math.max(this.state.clock, p.injury.until - 6 * 3600);
          p.injury.cleanUntil = Math.max(p.injury.cleanUntil ?? 0, this.state.clock + 86400);
          injuryEased = true;
          this.event("Clean linen, warmth and a full night's rest ease your injury.");
        }
      }
    } else if (covered && hours >= 5 && !canMend) this.event("You rest, but need a meal before your body can mend.");

    if (rough && (cold || wet)) {
      const harm = Math.round(4 + (cold ? 4 : 0) + (wet ? 3 : 0));
      if (this.state.manifest.survival) this.hurt(harm, "exposure");
      else p.health = Math.max(0, Math.min(100, (p.health ?? 100) - harm));
      if (p.dead) return;
      this.event(
        `You wake stiff and ${cold ? "cold" : "soaked"} from ${
          overnight ? "a night in the open" : "lying out unsheltered"
        }.`,
      );
      if (!this.state.manifest.disease && roll("illness") < 0.18) {
        if (this.state.manifest.survival) this.fallIll("cough");
        else p.health = Math.max(0, (p.health ?? 100) - 12);
        this.event("Something has settled in your chest.");
      }
    }
    if (rough && roll("theft") < 0.14) {
      const worth = Object.entries(p.inventory)
        .filter(([, n]) => (n ?? 0) > 0)
        .sort(
          (a, b) =>
            (this.item(b[0])?.value ?? 0) - (this.item(a[0])?.value ?? 0),
        )[0];
      if (worth && (this.item(worth[0])?.value ?? 0) > 0) {
        p.inventory[worth[0]] = (p.inventory[worth[0]] ?? 0) - 1;
        this.event(
          `Someone went through your things while you slept. Your ${(
            this.item(worth[0])?.name ?? worth[0]
          ).toLowerCase()} is gone.`,
        );
      }
    }
    // Any long sleep that wakes into a morning closes the day, whenever it began.
    const woke = Math.floor(this.state.clock / 3600) % 24;
    if ((hours >= 5 || lodged) && woke >= 2 && woke < 12) {
      const innSummary = lodged && innLabel
        ? {
            name: innLabel,
            room: innRoom,
            healed: Math.max(0, Math.round((p.health ?? 100) - healthBefore)),
            fatigueCleared: Math.max(0, Math.round(fatigueBefore - p.fatigue)),
            injuryEased,
            meal: this.state.lodging?.[p.pos.space]?.meal ? innBefore?.terms.mealName : undefined,
          }
        : undefined;
      this.evening(day, innSummary);
    }
  }

  advance(seconds: number, heldActor?: string) {
    for (const _ of this.advanceSteps(seconds, heldActor)) {}
  }
  private failedWatchRoutes = new Set<string>();
  private *advanceSteps(seconds: number, heldActor?: string) {
    if (this.state.player.dead) return;
    if (this.state.player.riding) {
      const m = this.state.player.riding;
      const spec = mountSpec(m.speciesId, m.form);
      if (spec && this.motion !== "run") {
        m.stamina = Math.min(m.maxStamina, m.stamina + Math.min(seconds, 6) * (spec.regenPerSec * 0.35));
      }
      if (m.stamina > m.maxStamina * 0.4) m.strained = 0;
      if (m.bucking && this.state.clock + seconds >= m.bucking.until) {
        this.buckOff(`The wild ${mountLabel(m)} bucks you high into the air and bolts!`);
      }
    }
    this.syncSeason();
    // Derived paths never survive a command boundary: saves and replays need no hidden routing state.
    this.routes.clear();
    this.failedWatchRoutes.clear();
    this.tickObstacles = new Map();
    this.objectsById = new Map();
    this.resourceObjects = [];
    const slings:WorldObject[]=[], lighterLandings:WorldObject[]=[], quayCounters:WorldObject[]=[];
    for (const o of this.state.objects) {
      if(o.freight)slings.push(o);
      if(o.lighterage)lighterLandings.push(o);
      if(o.quayStock)quayCounters.push(o);
      if (!this.objectsById.has(o.id)) this.objectsById.set(o.id, o);
      if (o.resource) this.resourceObjects.push(o);
      indexObstacle(this.tickObstacles, o);
    }
    this.householdsById = new Map();
    for (const h of this.state.households ?? [])
      if (!this.householdsById.has(h.id)) this.householdsById.set(h.id, h);
    this.actorsById = new Map();
    this.actorsAt = new Map();
    this.actorCell = new Map();
    for (const a of this.state.actors) {
      if (!this.actorsById.has(a.id)) this.actorsById.set(a.id, a);
      this.syncActor(a);
    }
    const actors = [...this.state.actors].sort((a, b) =>
      a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
    );
    updateRelationships(this.state);
    this.syncBaby();
    this.snakesAt = undefined;
    this.snakeWatch();
    const deliveries=this.motorVehicles().flatMap(o=>{
      const v=this.world.vehicle?.(o.id), driver=v && this.actorsById!.get(v.crew[0]);
      return v?.delivery && driver && !o.motor!.taken ? [{o,v,driver}] : [];
    });
    const quayTraders=quayCounters.flatMap(counter=>{
      const job=counter.quayStock!, source=this.objectsById!.get(job.source), seller=counter.owner && this.actorsById!.get(counter.owner);
      return source && seller ? [{counter,job,source,seller}] : [];
    });
    const drivers=new Set(deliveries.map(d=>d.driver.id));
    const anchorages=lighterLandings.flatMap(pile=>{
      const job=pile.lighterage!,a=this.world.anchorage?.(job.site),store=this.objectsById!.get(job.store);
      const merchant=this.objectsById!.get(job.site+"-merchant"),lighter=this.objectsById!.get(job.site+"-lighter");
      if(!a || !store || !merchant?.vessel || !lighter?.vessel)return [];
      const crew=[merchant,lighter].map(o=>{
        const pilot=this.actorsById!.get(o.vessel!.skipper);
        if(pilot)drivers.add(pilot.id);
        return {o,pilot};
      });
      return [{pile,a,store,merchant,lighter,crew,porter:this.actorsById!.get(job.porter),seller:this.actorsById!.get(a.site+"-quay-merchant")}];
    });
    const end = this.state.clock + seconds;
    const player = this.state.player;
    // Building a routine costs a path search per station, and a city has a
    // couple of hundred residents wanting one at once. Capped per advance and
    // spent in the actors' fixed order, so a cold city fills in over a few
    // ticks and every replay spends the budget on the same people.
    let routineBuilds = 0, stepBuilds = 0;
    while (this.state.clock < end) {
      yield;
      stepBuilds = 0;
      const next = Math.min(end, (Math.floor(this.state.clock / 6) + 1) * 6),
        elapsed = next - this.state.clock;
      this.state.clock = next;
      for(const {pile,a,store,merchant,lighter,crew,porter,seller} of anchorages){
        const sailing=anchorageAt(a,next);
        for(const {o,pilot} of crew){
          const v=o.vessel!,pose=sailing[v.form],atHelm=player.boat===o.id;
          if(!atHelm && v.manual && !pose.moving && Math.hypot(o.pos.x-pose.x,o.pos.y-pose.y)<1.6)v.manual=false;
          if(!pilot || pilot.dead)v.manual=true;
          if(v.manual)v.underway=next-(v.lastMove??-Infinity)<8;
          if(!v.manual){
            o.pos.x=Math.round(pose.x);o.pos.y=Math.round(pose.y);v.heading=pose.heading;v.underway=pose.moving;
          }
          if(pilot && !pilot.dead){
            pilot.pos={...o.pos};pilot.boat=o.id;pilot.afloat="boat";pilot.facing=v.heading;
            pilot.offRoutine=true;this.syncActor(pilot);
          }
        }
        const landed=store.inventory.grain;
        serviceAnchorage(pile,store,merchant,lighter,next,porter);
        if((store.inventory.grain??0)>(landed??0)){const receipt=landedOrder(player,store,false);if(receipt)this.event(receipt);}
        if (a.cargo==="cloth" && !store.broken && (store.inventory.cloth??0)>0 && !(store.inventory["cloth-bolt"]??0) && seller && !seller.dead &&
            next/3600%24>=6 && next/3600%24<18 && distance(seller.pos,store.pos)<=2.5)
          openClothBale(store);
      }
      for(const {counter,job,source,seller} of quayTraders){
        const day=Math.floor(next/86400),minute=next%86400/60;
        if (minute<420 || seller.dead || counter.broken) continue;
        if (job.received<day) {
          const waiting=source.inventory[job.item]??0;
          if(waiting<12)source.inventory[job.item]=Math.min(12,waiting+4);
          job.received=day;
        }
        if (minute<445 && job.collected<day && !job.carrying && distance(seller.pos,source.pos)<=2.5) {
          const count=Math.min(4,source.inventory[job.item]??0,Math.max(0,10-(counter.inventory[job.item]??0)));
          if(count>0){job.carrying=count;source.inventory[job.item]!-=count;seller.inventory[job.item]=(seller.inventory[job.item]??0)+count;}
          job.collected=day;
        }
        if (job.carrying && distance(seller.pos,counter.pos)<=2.5) {
          const delivered=Math.min(job.carrying,seller.inventory[job.item]??0);
          counter.inventory[job.item]=(counter.inventory[job.item]??0)+delivered;
          seller.inventory[job.item]=(seller.inventory[job.item]??0)-delivered;
          delete job.carrying;
        }
      }
      for(const sling of slings){
        const store=this.objectsById.get(sling.freight!.store),wagon=this.objectsById.get(sling.freight!.store.replace(/-store$/,"-wagon"));
        if(store && wagon)serviceFreight(sling,store,wagon,next,this.objectsById.get(store.id.replace(/-store$/,"-delivery-dispatch")),
          sling.freight!.boxes ? this.objectsById.get(store.id.replace(/-store$/,"-feeder")) : undefined);
      }
      for(const {o,v,driver} of deliveries)this.serviceDelivery(o,v,driver,next,elapsed);
      if (player.drivingCart) {
        const cart = this.world.vehicle?.(player.drivingCart.vehicle);
        if (cart) {
          const at = vehicleAt(cart, this.cartClock(cart.id, next));
          player.pos = { x: Math.round(at.x), y: Math.round(at.y), space: "outside" };
          player.facing = at.facing;
        } else delete player.drivingCart;
      }
      complexTime(this.complex, elapsed);
      this.tickHouse();
      this.indoorStaff();
      this.tickPerformance();
      if (this.state.voyage) shipTime(this.ships);
      diseaseTime(this.state, elapsed, next - elapsed);
      if (this.state.baby) this.babyStep(this.state.baby, elapsed, seconds > 240);
      this.fireExposure(elapsed, next - elapsed);
      this.lightningExposure(elapsed, next - elapsed);
      this.hailExposure(next - elapsed);
      this.trainExposure(next - elapsed, next);
      if (player.dead) break;
      player.hunger = Math.min(100, player.hunger + elapsed / 1800);
      const day = Math.floor(next / 86400);
      if (player.smoked !== day) {
        const smoking = player.smoked === undefined ? undefined : smokingFrom(player.inventory, this.world.pack.setting);
        if (smoking) player.inventory[smoking.item] = (player.inventory[smoking.item] ?? 0) - 1;
        player.smoked = day;
      }
      if (this.state.manifest.survival)
        player.hungerDebt = Math.max(0, (player.hungerDebt ?? 0) + elapsed * (player.hunger >= 100 ? 1 : -3));
      player.fatigue = Math.min(
        100,
        player.fatigue +
          (this.state.manifest.survival && (player.activity === "Resting" || player.activity === "Sleeping") ? 0 : elapsed) /
            (player.activity === "Resting" || player.activity === "Sleeping"
              ? 100000
              : ((this.state.manifest.survival ? 1200 : 2400) / (player.injury && (!this.state.manifest.survival || player.injury.until > next) ? 1.5 : 1)) *
                (1 +
                  levelOf(player.skills?.wayfaring) *
                    PER_LEVEL.wayfaringStamina) *
                (this.knows("long-stride") ? 1.25 : 1)),
      );
      if (next % 6 !== 0) continue;
      if (!this.state.introduced) this.introduce();
      if (next % 3600 === 0) this.healthStep(next);
      if (player.dead) break;
      if (next % 60 === 0 && this.state.plot && (!this.state.plot.ended || this.state.plot.gathering?.props)) this.runPlot();
      if (this.held.length && !this.below) this.surface();
      if (this.state.asks?.length) this.helpStep();
      if (next % 600 === 0) {
        this.kinStep(next);
        this.spreadWord(next);
        this.askStep(next);
        this.keeperStep(next);
        this.laterStep(next);
      } else if (next % 60 === 0 && this.state.complaints?.[0]?.seen) this.keeperStep(next);
      if (this.approaching) this.approach(next);
      if (next % 60 === 0 && this.state.economy?.rounds) this.roundsStep(next);
      if (next % 300 === 0) this.syncWayfarers(next);
      this.burnStep();
      this.brigadeStep();
      this.brawl();
      this.sideWith(this.state.clock);
      this.watch();
      this.passersBy();
      if (next % 600 === 0) this.runIndoors(next);
      if (next % 600 === 0) this.sitDownToPlay(next);
      if (next % 600 === 0) this.wanderOff(next);
      if (next % 30 === 0) this.stopToChat(next);
      if (next % 30 === 0) this.noticeGames();
      this.confront(next);
      this.beeStep(next);
      if ((next % 300 === 0 && this.roadEncounter()) || this.state.encounter) break;
      if (player.torchOut !== undefined && next >= player.torchOut) this.torchBurnsOut();
      if (next % 3600 === 0) {
        this.runEconomy();
        this.world.rotateRoutines?.(next, this.conditions = householdConditions(this.state, next));
      }
      if (this.world.pack.setting?.environment) {
        const season = seasonAt(this.world.pack.setting.season, next);
        for (const o of this.resourceObjects) refreshResource(o, next, season);
      }
      this.world.outing?.tick(next);
      this.walkAway(next);
      const partner = this.conversing ? actors.find((a) => a.id === this.conversing) : undefined;
      if (partner && partner.pos.space === player.pos.space && distance(partner.pos, player.pos) <= 3) player.direction = this.directionTo(player.pos, partner.pos);
      for (const a of actors) {
        if (drivers.has(a.id) || a.id === heldActor || a.id === this.world.outing?.actor || a.underground || a.staff) continue;
        if (a.id === this.conversing && a.pos.space === player.pos.space) {
          a.direction = this.directionTo(a.pos, player.pos);
          delete a.facing;
          continue;
        }
        const focus =
          this.state.manifest.simulation === 2 && player.pos.space !== "outside"
            ? {
                ...(this.world.place(player.pos.space)?.entrance ?? player.pos),
                space: "outside",
              }
            : player.pos;
        if (
          distance(
            a.pos.space === "outside"
              ? a.pos
              : (this.household(a.householdId)?.home ??
                  // Inside a building not their own: where its door is.
                  (this.world.place(a.pos.space)
                    ? { ...this.world.place(a.pos.space)!.entrance, space: "outside" }
                    : a.pos)),
            focus,
          ) > (this.state.manifest.simulation === 2 ? 220 : 80)
        )
          continue;
        const gap = Math.max(0, next - (a.lastUpdated ?? next - 6));
        a.lastUpdated = next;
        a.hunger = Math.min(100, a.hunger + gap / 1800);
        // Catch up returning distant residents before either endpoint becomes visible.
        if (
          this.state.manifest.simulation === 1 &&
          gap > 600 &&
          a.kind === "human"
        ) {
          const hour = (next / 3600) % 24,
            target = hour < 7 || hour > 18 ? a.home : a.work;
          if (
            !this.visible(a.pos) &&
            !this.visible(target) &&
            distance(a.pos, target) * 18 < gap &&
            !this.blocked(target.x, target.y, target.space)
          )
            this.moveActor(a, copy(target));
        }
        // A fight, a scuffle to watch, or a fire brigade outranks the day's round.
        if ((a.terror && a.terror.until >= next) || this.crowd.has(a.id) || this.brigade.has(a.id)) continue;
        if (a.kind === "human" && next % 60 === 0) this.discover(a);
        if (a.kind === "human" && a.guard) this.keepWatch(a, next);
        if (a.kind === "human" && a.post) {
          this.keepPost(a, a.post, next);
          continue;
        }
        if (a.kind === "human" && a.watch) {
          a.heldItem = dark(next) ? "torch" : armsOf(a);
          if (this.challengeFromWall(a, next)) continue;
          const at = vehicleAt(a.watch, next);
          const x = Math.round(at.x), y = Math.round(at.y);
          if (a.pos.x !== x || a.pos.y !== y || a.pos.space !== "outside") {
            a.direction = y < a.pos.y ? 0 : x > a.pos.x ? 1 : y > a.pos.y ? 2 : 3;
            this.moveActor(a, { x, y, space: "outside" });
          } else if (!at.moving) a.direction = 2;
          a.activity = at.moving ? "Walking the wall" : "Keeping watch from the wall";
          a.offRoutine = false;
          continue;
        }
        if (a.plough && !a.mount && next % 3600 === 0 && next % 86400 >= 6 * 3600 && next % 86400 < 18 * 3600)
          this.tendStrip(a, next);
        if (a.plough && !a.mount && a.plough.step > 0 && a.plough.sown === undefined && next - a.plough.at < 3600 && this.world.vehicle?.(a.plough.vehicle)?.seedCrop === "rice") {
          a.activity = "Sorting rice seedlings at the bund";
          continue;
        }
        if (a.kind === "human" && a.mount) {
          const v = this.world.vehicle?.(a.mount.vehicle);
          if (v) {
            if (a.plough && !a.plough.resting && player.guidingPlough !== a.id && next - a.plough.at >= 24 &&
                (next % 86400) >= 6 * 3600 && (next % 86400) < 18 * 3600 &&
                distance(player.pos, a.pos) < 24)
              this.turnFurrow(a, v, next);
            const at = vehicleAt(v, this.cartClock(v.id, next), a.plough?.step);
            if (v.farmOwner && a.id === v.crew[0] && !at.moving && next % 60 === 0) {
              const end = v.path[v.path.length - 1];
              const load = at.x === end.x && at.y === end.y;
              const driving = player.drivingCart?.vehicle === v.id;
              if (!driving) this.cartFreight(a, v, load, false);
            }
            if (v.team && a.id === v.crew[0]) {
              const team = this.state.fauna?.find(g => g.hitch === v.id);
              if (team?.members.length) {
                const dx = Math.sin(at.heading), dy = -Math.cos(at.heading);
                team.members.forEach((m, i) => {
                  const side = team.members.length > 1 ? (i ? 0.65 : -0.65) : 0;
                  const lead = v.rowLength ? 2 : 0.8;
                  m.x = Math.round(at.x + dx * lead - dy * side);
                  m.y = Math.round(at.y + dy * lead + dx * side);
                  m.direction = (Math.round(at.facing / 2) % 4) as 0 | 1 | 2 | 3;
                });
                team.pos = { x: team.members[0].x, y: team.members[0].y, space: "outside" };
              }
            }
            const helping = a.id === v.crew[0] && (player.guidingPlough === a.id || player.drivingCart?.vehicle === v.id);
            const person = helping ? besideTeam(at) : at;
            const x = Math.round(person.x), y = Math.round(person.y);
            if (a.pos.x !== x || a.pos.y !== y || a.pos.space !== "outside")
              this.moveActor(a, { x, y, space: "outside" });
            a.activity = helping ? "Walking alongside the team" : v.doing;
            a.offRoutine = false;
          }
          continue;
        }
        if (a.kind === "human" && a.tends) {
          if (next % 12 === 0) this.tendHerd(a, next);
          continue;
        }
        if (a.kind === "human" && this.shooPests(a, next)) continue;
        if (a.kind === "human" && a.errand) {
          if (next < a.errand.until) {
            const chased = a.errand.chase && this.actorsById?.get(a.errand.chase);
            if (chased && !chased.dead) a.errand.to = chased.pos.space === "outside" ? copy(chased.pos) : copy(chased.home);
            a.activity = a.errand.label;
            a.offRoutine = true;
            // A brisk walk, not the one step an idle resident takes per tick.
            for (let i = 0; i < 3 && distance(a.pos, a.errand.to) >= 1.5; i++) {
              const bx = a.pos.x, by = a.pos.y;
              this.stepToward(a, a.errand.to);
              if (a.pos.x === bx && a.pos.y === by) break;
            }
            const { to, pose } = a.errand, face = a.errand.face ?? (chased && !chased.dead ? chased.pos : undefined);
            // A seat is often a solid bench or stool, which walking stops short of.
            if (pose && distance(a.pos, to) < 1.5 && (a.pos.x !== to.x || a.pos.y !== to.y) && !this.actorAt(to, a.id) && !this.playerOn(to))
              this.moveActor(a, copy(to));
            if (face && distance(a.pos, to) < 1.5) a.direction = this.directionTo(a.pos, face);
            continue;
          }
          delete a.errand;
        }
        const laid = a.kind === "human" && a.id !== player.id ? this.laidUp(a.id) : undefined;
        if (laid) {
          if ((a.activity !== laid || next % 3600 === 0) && !this.restInWard(a)) this.park(a);
          a.activity = laid;
          continue;
        }
        if (a.kind === "human") {
          // Past the routine budget a resident is furniture: home, fed, and
          // never routed. The budget rotates them back in over the days.
          if (this.world.dormant?.(a.id) || (player.pos.space !== "outside" && this.interiorOf(player.pos.space)?.observance && this.regularsAt()?.has(a.id))) {
            this.park(a);
            continue;
          }
          if (this.world.routinePending?.(a.id)) {
            if (routineBuilds >= ROUTINE_BUILDS_PER_ADVANCE || stepBuilds >= ROUTINE_BUILDS_PER_STEP) continue;
            routineBuilds++;
            stepBuilds++;
          }
          // A resident on their routine costs a binary search, not a path
          // search. Needs pull them off it; everything else is the day's round.
          const routine = this.world.itinerary?.(a.id, 16);
          if (!routine && this.world.routinePending?.(a.id)) continue;
          // A house short of bread goes hungry on its round rather than off it.
          if (routine && a.hunger <= (this.conditions?.get(a.householdId ?? "")?.short ? 80 : 45) && !a.task) {
            if (next % 12 === 0) this.followRoutine(a, routine, next);
            continue;
          }
          if (next % 18 !== 0) continue;
          a.offRoutine = true;
          const hour = (next / 3600) % 24;
          const dutyGate =
            a.origin && a.role === "Herder"
              ? this.world.activitySites?.(a.id)?.gateId
              : undefined;
          const penDuty =
            dutyGate &&
            a.hunger <= 55 &&
            ((hour >= 7 && hour < 17) ||
              this.state.objects.some((o) => o.id === dutyGate && o.open));
          const busy =
            !penDuty &&
            householdActivity(
              a,
              this.state,
              this.items,
              (target) => this.stepToward(a, target),
              (target) =>
                this.findRoute(a.pos, target, a.id, 1500).status === "found",
              (this.loads ??= carryKit(this.world.pack)),
              (who, residence, index) => this.indoorSpot(who, residence, "Sleeping at home", index),
            );
          // householdActivity moves residents indoors itself.
          this.syncActor(a);
          if (busy) continue;
          if (a.hunger > 55) {
            a.activity = "Finding something to eat";
            this.stepToward(a, a.home);
            if (
              distance(a.pos, a.home) < 2 &&
              this.eatAtHome(a, this.household(a.householdId))
            )
              a.activity = "Eating at home";
          } else if (this.world.activitySites?.(a.id)) {
            const sites = this.world.activitySites(a.id)!;
            const minute = (next / 60 + sites.offset) % 1440;
            const resting = minute < 420 || minute >= 1080;
            const fetching = minute >= 660 && minute < 700;
            const social = minute >= 1020 && minute < 1080;
            const target = resting
              ? sites.home
              : fetching
                ? sites.water
                : social
                  ? sites.social
                  : sites.work;
            a.activity = resting
              ? "Returning to the household"
              : fetching
                ? "Fetching water"
                : social
                  ? "At the common"
                  : sites.label;
            if (sites.gateId) {
              const gate = this.object(sites.gateId);
              if (gate && distance(a.pos, gate.pos) < 2.5) {
                if (!resting && !social) gate.open = true;
                const animals = this.state.actors.filter(
                  (b) => b.owner === a.id && b.kind !== "human",
                );
                const herds = (this.state.fauna ?? []).filter(
                  (g) => g.owner === a.id,
                );
                if (
                  resting &&
                  animals.every((b) => distance(b.pos, b.home) < 2) &&
                  herds.every((g) =>
                    g.members.every(
                      (m) => Math.hypot(m.x - g.home.x, m.y - g.home.y) < 3.5,
                    ),
                  )
                )
                  gate.open = false;
              }
              // Check the pen before returning home for the night.
              if (resting && gate?.open) {
                this.stepToward(a, { ...sites.work, space: "outside" });
                continue;
              }
            }
            this.stepToward(a, { ...target, space: "outside" });
            if (resting && distance(a.pos, a.home) < 1)
              a.activity = "Resting at home";
          } else if (hour < 7 || hour > 18) {
            a.activity = "Returning to the household";
            this.stepToward(a, a.home);
          } else {
            a.activity =
              distance(a.pos, a.work) > 2 ? "Walking to work" : atWork(a.role);
            if (distance(a.pos, a.work) > 2) this.stepToward(a, a.work);
            else if (next % 90 === 0) {
              const dx = Math.floor(this.rng("routine") * 3) - 1,
                dy = Math.floor(this.rng("routine") * 3) - 1;
              this.stepToward(a, {
                ...a.pos,
                x: a.pos.x + dx,
                y: a.pos.y + dy,
              });
            }
          }
          if (next % 1800 === 0)
            for (const o of this.state.objects.filter(
              (o) =>
                o.owner === a.id && o.depleted && distance(o.pos, a.pos) < 3,
            )) {
              const memory = `Found missing contents: ${o.id}`;
              if (!a.memories.includes(memory)) {
                a.memories.push(memory);
                if (this.visible(a.pos))
                  this.event(
                    `${a.name} notices missing household supplies. They do not know who took them.`,
                    "social",
                  );
              }
            }
        } else if (a.goal) {
          this.stepToward(a, a.goal);
          if (distance(a.pos, a.goal) < 1) {
            a.goal = undefined;
            a.activity = "Grazing inside the enclosure";
          }
        } else if (
          grazeActivity(a, this.state, (target) => this.stepToward(a, target))
        ) {
          // Food comes from finite, replenishing pasture patches.
        } else if (this.world.activitySites?.(a.id)) {
          const sites = this.world.activitySites(a.id)!;
          const gate = this.object(sites.gateId);
          const hour = (next / 3600) % 24;
          const grazing = hour >= 8 && hour < 17 && gate?.open;
          const target = grazing ? sites.work : sites.home;
          a.activity = grazing
            ? "Grazing in the pasture"
            : "Returning to the enclosure";
          if (next % 18 === 0)
            this.stepToward(a, { ...target, space: "outside" });
          if (distance(a.pos, { ...target, space: "outside" }) < 1)
            a.activity = grazing ? "Grazing" : "Resting in the enclosure";
        } else if (
          (a.kind === "lizard" || a.kind === "sheep" || a.kind === "goat") &&
          distance(a.pos, player.pos) < 2
        ) {
          this.stepAway(a, player.pos);
          a.activity = "Fleeing";
        } else if (next % 30 === 0 && this.rng("graze") < 0.5) {
          const dx = Math.floor(this.rng("animal-x") * 3) - 1,
            dy = Math.floor(this.rng("animal-y") * 3) - 1;
          this.stepToward(a, { ...a.pos, x: a.pos.x + dx, y: a.pos.y + dy });
        }
      }
      this.stepFauna(next);
      this.raidCrops(next);
    }
    // Commands can end between routine ticks; collision must use the same
    // itinerary time that the renderer draws after the command.
    for (const a of actors) {
      if (
        a.id === heldActor || a.id === this.conversing || a.id === this.world.outing?.actor ||
        a.kind !== "human" || a.offRoutine || a.task || a.tends || a.errand ||
        a.hunger > 45 || this.world.routinePending?.(a.id)
      )
        continue;
      const routine = this.world.itinerary?.(a.id);
      if (routine) this.followRoutine(a, routine, this.state.clock, false);
    }
    if (player.activity === "Standing in the prayer row" && !actors.some(a =>
      !a.dead && a.pos.space === player.pos.space && a.activity === player.activity)) {
      player.activity = "Indoors";
      this.event("The others step away and the prayer row breaks up.");
    }
    updateRelationships(this.state);
    this.snakesAt = undefined;
    this.tickObstacles = undefined;
    this.actorsAt = undefined;
    this.actorCell = undefined;
    this.actorsById = undefined;
    this.objectsById = undefined;
    this.householdsById = undefined;
    this.resourceObjects = undefined;
    if (this.world.pack.setting && seasonAt(this.world.pack.setting.season, this.state.clock) !== this.objectSeason)
      this.syncSeason();
    if (player.pos.space !== "outside") {
      const room = this.interiorOf(player.pos.space);
      if (room) tickRoomProps(this.roomPropHost(), player.pos.space, room, this.roomPropSlots);
    }
    const fallen = this.pendingCollapse;
    if (fallen) {
      this.pendingCollapse = undefined;
      this.collapse(fallen.by, fallen.part);
    }
  }
}
