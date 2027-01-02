import { crops } from "../content/agriculture/crops";
import { vehicleAt } from "../world/v3/conveyances";
import type { TimeTravel } from "../core/time/travel";
import { roofless } from "../core/time/structure";
import { launchers, weaponOf, type FaunaTier } from "../core/combat";
import { gameAudio } from "../audio/director";
import { bodily, type EventId } from "../audio/sfx";
import { voiceOf } from "../audio/voices";
import {
  barter,
  biteOf,
  drink,
  eat,
  handle,
  materialOf,
  moneyOf,
  pay,
  propMaterial,
  takeUp,
  writing,
  writingTool,
} from "../audio/handling";
import { timed } from "../render/perf-switches";
import { communityLabels } from "../content/ecology/communities";
import { faunaProfile } from "../content/fauna";
import {
  mountLabel,
  SPUR_SURGE_MS,
  SPUR_SWEET_END_MS,
  SPUR_SWEET_START_MS,
  type MountGait,
} from "../core/riding";
import { CYCLE_SPECS } from "../core/cycles";
import { populateCharacter } from "../content/geography/character";
import { generateCharacter } from "../content/characters/generate";
import { resolveCharacterContext } from "../content/characters/resolve";
import { livelihoodById } from "../content/characters/livelihoods";
import { releaseTerrainWorker } from "./terrain-worker-owner";
import { startChronicle, type Chronicle } from "../chronicle/chronicle";
import type { PreparedSettlement } from "../world/v3/prepared";
import {
  outfitFor,
  rolesFrom,
  groomed,
  type Sex,
} from "../content/characters/wardrobes";
import { composeWearing, wornFromWearing } from "../core/wearing";
import { festivalOf } from "../core/agenda";
import { restingPortraitPoseOf } from "../core/persona";
import { statsOf } from "../core/stats";
import { smokingHabit, supplyFor } from "../content/characters/smoking";
import { healthPerson } from "../core/health";
import { nameBriefedPeople } from "../core/kin";
import {
  actorAppearance,
  generateAppearance,
  type AppearancePalette,
} from "../core/character";
import type { Actor, Intent, ItemId, Position } from "../core/types";
import { guessMaking, type Making } from "../core/making";
import { useOf } from "../content/props/uses";
import { fieldPose, poseContactMs, poseTiming, workPoseFor, worksiteStationFamily, type CharacterPose } from "../render/characters/poses";
import { livelihoodOf } from "../world/v3/routines";
import { workplaceFor } from "../content/characters/workplace";
import { infantCarry } from "../content/characters/wardrobe/regions/work-dress";
import { carriers } from "../core/baby";
import type {
  ToolEffect,
  SwingEffect,
  ThrowEffect,
  GainEffect,
  ShoveEffect,
} from "../render/tool-effects";
import { allowedHeights, type BodyRecord, type CharacterAppearance } from "../core/character";
import { characterAppearanceSchema } from "./schema";
import { heldObject, nearbyProp, pickupLabel } from "../core/props";
import { withProps } from "../content/props/place";
import { amountIn } from "../content/economy/money";
import { propDefs } from "../content/props/catalog";
import { isFlameSource } from "../core/fire";
import { Engine, nearestCell } from "../core/engine";
import { doorApproach } from "../core/doors";
import { caveMouthsNear } from "../core/cave";
import {
  axeWork,
  pickWork,
  plantName,
  TOOL_ACTIONS,
  type ToolAction,
} from "../core/tile-edits";
/** A pick swings overhead like an axe. */
export type Verb = {
  kind:
    | "talk"
    | "wave"
    | "pickup"
    | "strike"
    | "shoot"
    | "throw"
    | "drop"
    | "give"
    | "set-down"
    | "look"
    | "drink"
    | "climb"
    /** Select a building, as clicking it does: outline, and the sidebar. */
    | "inspect"
    /** Work the door of the building in front of you. */
    | "door"
    /** Step aboard the train standing at the platform. */
    | "board"
    /** A stage of the day's work at your station; held, it goes on. */
    | "work"
    /** Work a prop that is too heavy to lift: a quern, a well, a bench. */
    | "use"
    /** Mid-fight: catch the next blow from in front. */
    | "guard"
    /** At a tower's lift door: the UI opens the section to pick a floor. */
    | "lift";
  /** What the HUD prints beside the key. */
  label: string;
  /** Talk: whom to open the dialogue panel on. Inspect: what to select. */
  actor?: string;
  command?: Extract<PlayerCommand, { type: "interact" }>;
  /** What it is done to, where neither of those says: a thing, or a `tile:x,y`. */
  over?: string;
};
export const WORK_STAGE_MS = 1100;
const TOOL_POSES: Record<ToolAction, CharacterPose> = {
  chop: "axe-chop",
  dig: "shovel-dig",
  reap: "scythe-sweep",
  mine: "pick-strike",
};
import { DAY, timetable, trainsAt } from "../world/v3/railway";
import { finishSteps, routeSteps, type RouteResult } from "../core/routing";
import {
  distance,
  type CommandRequest,
  type PlayerCommand,
  type Point,
  type Snapshot,
  type Observation,
} from "../core/types";
import { items, packs } from "../content/packs";
import { rollStats } from "../core/stats";
import { random } from "../core/random";
import { narratorTurn, type Turn } from "../narrator/turn";
import { herdCount } from "../content/fauna/herding";
import { Autopilot, parsePlan, type Plan } from "./autopilot";
import { routePlan } from "./router";
import {
  findNearest,
  namedAnimal,
  parseFind,
  type FindTarget,
} from "./find";
import { createWorld } from "../world/generate";
import { parseFairSpace } from "../world/fair";
import { floorName, floorSpace, parseFloor } from "../world/tower";
import { commandSchema, snapshotSchema } from "./schema";
import { ChunkCache } from "./chunks";
import { LifeBook } from "./lives";
import { z } from "zod";
import { settingSchema, type WorldSetting } from "../content/geography/types";
import { packForSetting } from "../content/geography/pack";
import { createSettlementWorld, type SettlementWorld } from "../world/v3/generate";
import { integratedSetting } from "../content/geography/defaults";
import { ecologyProfiles } from "../content/ecology/profiles";
import { colorwayLabels } from "../content/ecology/variants";
import { biomeNames, ecoregionNear } from "../content/geography/ecoregions";
import { fromAtlas, toAtlas } from "../world/geography/coordinates";
import { ensureLifeAim, lifeAimOf } from "../core/life-aim";
import { regardLabel } from "../core/regard";
import { plotTemplate, startPlot, type PlotCard } from "../core/plot";
import { washdayDebt } from "../content/plots/debt";
import { processFor } from "../content/economy/processes";
import { seasonAt } from "../core/livelihood";
import type { SeasonId } from "../core/season";
import { ailmentDef, infect, seedAilments, severity, start as startAilment } from "../core/health";
import { bondsFor } from "../core/bonds";
import { GOAL_TEMPLATES } from "../content/goals/templates";
import { readQuick, writeQuick } from "../ui/start-mode";
export type SessionOptions = {
  snapshot?: Snapshot;
  setting?: WorldSetting;
  content?: 1 | 2;
  prepared?: PreparedSettlement;
};

/** Authored packs and pinned versions; fresh playable worlds use prepareConnectedStart. */
export function createSession(
  packId = "roman",
  seed = packs[packId]?.defaultSeed ?? "earth-2",
  { snapshot, setting, content = 2, prepared }: SessionOptions = {},
) {
  const resolved = setting ?? snapshot?.manifest.setting;
  const source = resolved
    ? packForSetting(settingSchema.parse(resolved))
    : packs[packId];
  if (!source) throw Error("Unsupported content pack.");
  const pack = { ...source };
  // A start the setting places itself: a scene, a building, or below ground.
  const moment = pack.setting?.brief?.moment;
  const opening = !!(moment || pack.setting?.brief?.choices);
  const staged = !!(opening || pack.setting?.below || pack.setting?.startIn);
  let world = resolved
    ? createSettlementWorld(pack, seed, prepared)
    : createWorld(pack, seed);
  const version = snapshot?.manifest.content ?? content;
  if (version === 2) world = withProps(world, seed, prepared?.props);
  if (snapshot)
    world.restoreDistricts?.(
      [...snapshot.actors, ...snapshot.objects].map((e) => e.id),
    );
  const engine = new Engine(world, items, snapshot);
  if (!snapshot) {
    engine.state.manifest.content = version;
    engine.initialize(seed);
    if (resolved?.characterRevision) {
      for (const actor of engine.state.actors) {
        if (actor.kind !== "human" || actor.appearance) continue;
        const local =
          world.geography?.packAt(actor.home.x, actor.home.y).setting ??
          resolved;
        Object.assign(
          actor,
          generateCharacter(local, seed, actor.id, actor.age ?? 34, actor.role),
        );
      }
      Object.assign(
        engine.state.player,
        generateCharacter(
          resolved,
          resolved.character?.appearanceSeed ?? seed,
          "player",
          resolved.character?.age ?? engine.state.player.age ?? 34,
          world.activitySites?.("player")?.role ?? resolved.role,
          resolved.characterName,
        ),
      );
    }
    const localWork=world.activitySites?.("player");
    if(localWork?.employment?.kind==="fishery" && localWork.role) {
      engine.state.player.role=localWork.role;
      if(engine.state.player.origin)engine.state.player.origin.roleLabel=localWork.role;
    }
    if (resolved?.character) {
      engine.state.player.age ??= resolved.character.age;
      engine.state.player.hunger = resolved.character.hunger;
      engine.state.player.fatigue = resolved.character.fatigue;
      if (resolved.character.appearanceSeed && !resolved.characterRevision) {
        const appearance = generateAppearance(
          resolved.character.appearanceSeed,
          0,
          engine.state.player.age ?? 34,
        );
        const origin = engine.state.player.origin;
        const wearer = {
          id: resolved.character.appearanceSeed,
          age: engine.state.player.age,
          sex: wearerSex(origin?.sex, appearance.physique?.sex),
          standing: origin?.standing,
          livelihood: origin?.livelihood,
          rank: origin && livelihoodById(origin.livelihood)?.rank,
          roles: rolesFrom(engine.state.player.role, origin?.roleLabel),
          community: origin?.community,
        };
        const { wearing, cloth, fibres, ornament } = outfitFor(wearer, pack, appearance.wearing);
        if (ornament) appearance.adornment = { ...appearance.adornment, metal: ornament };
        appearance.wearing = wearing;
        engine.state.player.appearance = groomed(appearance);
        engine.state.player.worn = wornFromWearing(
          wearing, cloth, fibres(),
          appearance.adornment,
        );
      }
    }
    // The day starts at the trade's hour, known once the player has a trade.
    if (resolved && staged) {
      engine.state.clock = engine.rises() * 3600;
      for (const e of engine.state.events) e.time = engine.state.clock;
    } else if (resolved) engine.openDay();
    if (resolved?.situation?.landform === "open-ocean") engine.state.player.inventory = { water: 2, bread: 2 };
    engine.state.player.stats = rollStats(seed, engine.state.player);
    // A habitual smoker or chewer starts with a few days' supply.
    const habit = smokingHabit(pack.setting, healthPerson(engine.state.player, pack.setting), random(seed, "smokes", "player"), random(seed, "smoke-form", "player"));
    if (habit) {
      const supply = supplyFor(habit, pack.year), inv = engine.state.player.inventory;
      inv[supply] = (inv[supply] ?? 0) + 3;
    }
    engine.state.player.health = 100;
  }
  for (const goal of engine.state.goals ?? []) {
    goal.slot ??= GOAL_TEMPLATES.find((template) => template.id === goal.id)?.slot ??
      (["eat", "food-store", "sleep", "water", "firewood"].includes(goal.id) ? "need" : "social");
  }
  nameBriefedPeople(engine.state, pack.setting?.brief);
  const seedAil = !engine.state.ailments;
  const asked = seedAil ? pack.setting?.ailment ??
    (!snapshot && resolved && !staged && !pack.setting?.brief && random(seed, "start-ill") < 0.04 ? (["fever", "flux", "cough", "break"] as const)[Math.floor(random(seed, "start-ill", "which") * 4)] : undefined) : undefined;
  const playerAil = asked ? (engine.state.manifest.disease
    ? infect(engine.state, asked, engine.state.player, pack.setting, engine.state.clock, "initial", "outside", true)
    : startAilment(seed, ailmentDef(asked), engine.state.player, healthPerson(engine.state.player, pack.setting), engine.state.clock, true, false)) : undefined;
  if (playerAil) engine.state.ailments = [playerAil];
  // A staged scene or a named figure's day is the story: no drawn plot beside it. Nobody is down with a fever beside any opening.
  const plot = moment || pack.setting?.brief?.figure || pack.setting?.below === "ship" || pack.setting?.situation || (snapshot && !snapshot.plot)
    ? undefined : startPlot(engine.state, pack.setting, undefined, undefined, world.activitySites,
      !snapshot && !staged ? () => openingWorkSteps(engine) : undefined);
  if (seedAil) {
    const s = engine.state;
    s.ailments = opening ? [] : seedAilments(s, pack.setting, new Set(Object.values(s.plot?.cast ?? {})));
    // A start that asked to be ill ("the Black Death") begins a day or two into it.
    if (playerAil) s.ailments = [...s.ailments.filter((a) => a.who !== s.player.id), playerAil];
  }
  if (!snapshot) engine.runEconomy();
  if (!snapshot && plot && plotTemplate(plot) === washdayDebt && engine.state.economy && !engine.state.economy.work)
    engine.state.economy.work = { day: Math.floor(plot.began / 86400), stage: 0, drawn: 0 };
  engine.state.bonds ??= bondsFor(engine.state, pack.setting);
  if (plot && !plot.ended && !plot.aim?.revision) {
    plot.aim = lifeAimOf(seed, pack.setting, engine.state.player, engine.state.actors, engine.state.households, engine.state);
  }
  ensureLifeAim(engine.state, pack.setting);
  if (!snapshot && pack.setting?.below) engine.startBelow(pack.setting.below);
  if (!snapshot && moment) engine.startMoment(moment);
  else if (!snapshot && !pack.setting?.below && !(pack.setting?.startIn && engine.startIn(pack.setting.startIn)) && !opening) engine.startDay();
  if (!snapshot && !pack.setting?.below && !pack.setting?.situation) engine.standTradeMachine();
  return engine;
}
/** Reads day-zero process steps without calling workPlan(), so engine.previews stays empty before startPlot. */
function openingWorkSteps(engine: Engine) {
  const s = engine.state, setting = engine.world.pack.setting;
  if (engine.awayFromRoutine) return;
  const kit = livelihoodOf(engine.world.pack, s.player);
  if (!kit || !s.households?.some((h) => h.members.includes("player"))) return;
  const day = Math.floor(s.clock / 86400);
  const season = (setting ? seasonAt(setting.season, day * 86400 + 43200) : "spring") as SeasonId;
  const today = setting && {
    employer: engine.world.activitySites?.("player")?.employment?.kind,
    pick: random(s.manifest.seed, "workday", day),
    year: setting.year, lon: setting.lon, lat: setting.lat,
  };
  return processFor(kit, setting?.economyRevision, season, today)?.steps;
}
/** Origin records "unspecified" where the name kit decided sex; the drawn
 * body still has one, and dressing without it puts men in dresses. */
function wearerSex(origin?: Sex, body?: Sex): Sex | undefined {
  return origin && origin !== "unspecified" ? origin : body;
}
/** Synchronous local scene for tests/reviews; connected map bounds are not added. */
export function createSettingSession(setting: WorldSetting, seed = "earth-2") {
  return createSession(
    "atlas",
    seed,
    { setting: populateCharacter(integratedSetting(setting), seed) },
  );
}
export function restoreSession(value: unknown) {
  const save = snapshotSchema.parse(value);
  if (save.manifest.generator === 3) save.manifest.watchRouting = 1;
  const engine = createSession(save.manifest.pack, save.manifest.seed, { snapshot: save });
  const ids = new Set<string>();
  for (const e of [save.player, ...save.actors, ...save.objects]) {
    if (ids.has(e.id)) throw Error("Duplicate entity identity in save.");
    ids.add(e.id);
    const { space } = e.pos;
    if (space === "outside" || engine.world.place(space)) continue;
    const room = parseFairSpace(space);
    if (room && (e !== save.player || (save.complex?.kind === "fair" && save.complex.fair === room.fair)) && engine.areaOf(space)) continue;
    const { place, n } = parseFloor(space);
    if (!n || floorSpace(place, n) !== space || !engine.towerOf(place)?.floors[n])
      throw Error("Unknown interior in save.");
  }
  if (save.player.id !== "player") throw Error("Invalid player identity.");
  for (const o of save.objects) {
    if (o.prop && !propDefs[o.prop])
      throw Error("Unknown prop definition in save.");
    if (o.carriedBy && (save.player.held !== o.id || o.broken))
      throw Error("Invalid carried prop in save.");
  }
  if (
    save.player.held &&
    !save.objects.some(
      (o) =>
        o.id === save.player.held &&
        o.carriedBy === "player" &&
        propDefs[o.prop ?? ""]?.portable,
    )
  )
    throw Error("Missing carried object in save.");
  return engine;
}
/** Game seconds the idle clock hands to the simulation at a time. Every block
 * is one logged command and one retained receipt, neither of which is ever
 * trimmed, so this trades log growth against how coarsely an actor the engine
 * rather than a routine moves steps across the screen. */
const IDLE_BLOCK = 12;
const ROUTE_LIMIT_NOTICE = "Route search reached its limit. Try a closer spot.";
export const JUMP_CHARGE_MS = 240;
/** Airtime by tiles cleared, long enough to strike from the air. Off a run it
 * is timed from `stride`, the milliseconds a tile was taking, so the jump
 * covers ground about as fast as the run did. */
export const jumpMs = (distance: number, stride?: number) =>
  stride
    ? Math.min(300 + 50 * distance, Math.max(distance * stride, 230 + 20 * distance))
    : 300 + 50 * distance;
/** A cycle hangs in the air longer than a jumper on foot: time enough for a trick. */
export const CYCLE_AIR = 1.5;
// Whole steps only: at 1.5x some art pixels draw 1 screen pixel wide and others 2.
export const ZOOM_STEPS = [1, 2, 3, 4, 6];
type VisibleActor = Pick<Actor, "id" | "sprite" | "appearance" | "age" | "worn"> &
      Partial<Pick<Actor, "role" | "origin" | "health" | "hunger" | "fatigue" | "injury" | "scars" | "householdId" | "stats" | "pos">>;

/** What the actor's life has done to their body, in steps coarse enough to key a portrait. */
function bodyRecord(engine: Engine, actor: VisibleActor): BodyRecord | undefined {
  const r: BodyRecord = {};
  const fortune = actor.householdId
    ? engine.state.households?.find((h) => h.id === actor.householdId)?.fortune
    : undefined;
  if ((actor.hunger ?? 0) > 70) r.gaunt = fortune !== undefined && fortune < 0.25 ? 2 : 1;
  if ((actor.fatigue ?? 0) > 65) r.tired = true;
  if ((actor.health ?? 100) < 40) r.pale = true;
  const clock = engine.state.clock;
  if (actor.pos?.space === "outside" && clock % 86400 >= 8 * 3600) {
    const powders = festivalOf(engine.world.pack.setting, clock)?.facePowders;
    if (powders?.length) {
      const roll = random(engine.state.manifest.seed, "festival-powder", actor.id, Math.floor(clock / 86400));
      if (roll < 0.7) r.powder = powders[Math.floor(roll / 0.7 * powders.length)];
    }
  }
  const ill = (engine.state.ailments ?? [])
    .filter((x) => x.who === actor.id && severity(x, clock) >= 0.3)
    .sort((a, b) => severity(b, clock) - severity(a, clock))[0];
  const look = ill && ailmentDef(ill.id).look;
  if (look) r.sick = look;
  if (actor.injury && actor.injury.until > engine.state.clock) r.injury = actor.injury.id ?? actor.injury.name;
  if (actor.scars?.length) r.scars = actor.scars;
  const kit = livelihoodOf(engine.world.pack, actor as Actor);
  if (kit) {
    const place = kit.workplace ?? workplaceFor(kit.activity);
    if (["wild", "water", "field", "pasture", "carrying", "extraction"].includes(place))
      r.sun = (actor.age ?? 30) > 35 ? 2 : 1;
    if (place === "extraction" || /smith|charcoal|coll|forge|miner|kiln|lime|found/.test(kit.id)) r.soot = true;
  }
  return Object.keys(r).length ? r : undefined;
}
export function resolvedAppearance(engine: Engine, actor: VisibleActor, drawn: CharacterAppearance): CharacterAppearance {
  const record = bodyRecord(engine, actor);
  return {
    ...drawn,
    ...(record ? { record } : {}),
    restingPose: restingPortraitPoseOf(statsOf(engine.state.manifest.seed, actor)),
    adornment: actor.worn ? {
      ...drawn.adornment,
      ears: (actor.worn.ears && engine.item(actor.worn.ears)?.wear?.ornament?.ears) || "none",
      nose: (actor.worn.nose && engine.item(actor.worn.nose)?.wear?.ornament?.nose) || "none",
      lip: (actor.worn.lip && engine.item(actor.worn.lip)?.wear?.ornament?.lip) || "none",
    } : drawn.adornment,
    wearing: actor.worn ? composeWearing(drawn.wearing, actor.worn, id => engine.item(id)) : drawn.wearing,
  };
}

export type AimAction = {
  aim: NonNullable<Snapshot["lifeAim"]>;
  step: Extract<NonNullable<AimAction["aim"]["step"]>, { actor: string }>;
  person?: Actor;
  verb: "find" | "talk" | "hold" | "give" | "blocked";
  label?: string;
  hint?: string;
  item?: ItemId;
};

export class Runtime {
  timeTravel?: TimeTravel;
  timeTravelLocked = false;
  timeVisualClock?: number;
  engine: Engine;
  /** The written record of this playthrough. Human play produces the same
   * document an agent does, minus the stated reasoning. */
  chronicle!: Chronicle;
  readonly lives: LifeBook;
  journey?: import("./map-travel").MapTravel;
  /** Set while the player holds a ticket for the train at the platform: the
   * map then plans the journey by rail. */
  rail?: { departs: number; label: string };
  /** Quick pace: errands walk four times as fast, worked hours pass quicker,
   * and the day keeps to one occasion. */
  quick = readQuick();
  setQuick(on: boolean) {
    this.quick = on;
    writeQuick(on);
    this.emit();
  }
  /** The day's goals as the player sees them, trimmed to one occasion at Quick pace. */
  dayGoals() {
    const goals = this.engine.dailyGoals();
    const first = goals.find((g) => g.slot === "own");
    return this.quick ? goals.filter((g) => g.slot !== "own" || g === first) : goals;
  }
  aimAction(): AimAction | undefined {
    const { lifeAim: aim, player, actors } = this.engine.state;
    const step = aim?.step;
    if (!aim || !step || step.type === "work" || step.done || this.engine.awayFromRoutine) return;
    const person = actors.find(a => a.id === step.actor && a.kind === "human" && !a.dead);
    if (!person || (person.pos.space !== player.pos.space && person.pos.space !== "outside" && !this.engine.placeOf(person.pos.space)))
      return { aim, step, verb: "blocked", hint: "You can’t reach this person here." };
    const { name } = person;
    const hint = step.type === "talk" && person.trust < 0
      ? `${name} is ${regardLabel(person.trust).toLowerCase()}. A greeting counts when they feel neutral or friendlier.` : undefined;
    if (distance(player.pos, person.pos) > 2.5 || !this.engine.visible(person.pos))
      return { aim, step, person, verb: "find", label: `Find ${name}`, hint };
    if (step.type === "talk") return { aim, step, person, verb: "talk", label: `Talk to ${name}`, hint };
    const held = player.heldItem && step.items.includes(player.heldItem) ? player.heldItem : undefined;
    const item = held ?? step.items.find(id => (player.inventory[id] ?? 0) > 0);
    const what = item && this.item(item)?.name.toLowerCase();
    if (!what) return { aim, step, person, verb: "blocked", hint: "You need food or water to give." };
    return { aim, step, person, item, verb: held ? "give" : "hold", label: held ? `Give ${what} to ${name}` : `Hold ${what}` };
  }
  runAimAction(shown: AimAction, onFound: () => void) {
    if (this.replay || this.workInProgress || this.timeTravelLocked) return;
    this.flushAmbient();
    const now = this.aimAction();
    if (!now?.person || now.aim !== shown.aim || now.step !== shown.step || now.person !== shown.person ||
        now.verb !== shown.verb || now.item !== shown.item) {
      this.emit();
      return;
    }
    const { id, name } = now.person;
    if (now.verb === "find") {
      this.setOff({ kind: "seek", actor: id, label: name });
      this.arrival = onFound;
      this.setGuide(undefined);
    } else if (now.verb === "talk") return id;
    else if (now.verb === "hold" && now.item) {
      if (this.command({ type: "hold", item: now.item })?.status === "completed") this.syncAmbient(6000);
    }
    else if (now.verb === "give" && now.item) this.command({ type: "give", target: id, item: now.item });
  }
  /** Developer setting: the player is drawn as a horse. */
  devHorse = (() => {
    try {
      return localStorage.getItem("uhs.devHorse") === "1";
    } catch {
      return false;
    }
  })();
  /** Real-time arcade riding momentum & cadence state (not serialized). */
  rideGait: MountGait = 0;
  rideSpurAt = 0;
  rideSpurUntil = 0;
  rideCombo = 0;
  rideMovingUntil = 0;
  /** Points from tricks landed on a cycle since it was mounted. */
  rideStyle = 0;
  /** The car being driven, as the dashboard shows it. Not saved. */
  drive: { speed: number; top: number; style: number; chain: number; call: string; fare?: { text: string; cells: number; way: string; seconds?: number }; police?: boolean } = { speed: 0, top: 1, style: 0, chain: 0, call: "" };
  inSpurSweetSpot(now = performance.now()): boolean {
    if (!this.rideSpurAt || !this.engine.state.player.riding) return false;
    const elapsed = now - this.rideSpurAt;
    const bonus = this.engine.knows("rider") ? 100 : 0;
    return elapsed >= SPUR_SWEET_START_MS - bonus && elapsed <= SPUR_SWEET_END_MS + bonus;
  }
  spurMount() {
    const p = this.engine.state.player;
    if (!p.riding) return;
    const now = performance.now();
    const perfect = this.inSpurSweetSpot(now);
    const combo = perfect ? Math.min(8, this.rideCombo + 1) : 1;
    const res = this.command({
      type: "interact",
      action: "spur-mount",
      target: perfect ? `perfect:${combo}` : "normal",
    });
    if (res?.status === "completed" && p.riding && !p.riding.bucking && !p.riding.stubbornUntil) {
      this.rideSpurAt = now;
      this.rideSpurUntil = now + SPUR_SURGE_MS + (perfect ? 220 : 0);
      this.rideCombo = perfect ? combo : 1;
      this.rideGait = 4;
      this.rideMovingUntil = now + 900;
      this.emit(false);
    }
    return res;
  }
  rearMount() {
    if (!this.engine.state.player.riding) return;
    return this.command({ type: "interact", action: "rear-mount", target: "mount" });
  }
  selected?: string;
  notice = "";
  running = false;
  zoom = 2;
  route: Point[] = [];
  private tappedWalk?: {
    target: Point;
    from: Position;
    replan: boolean;
    search?: Generator<void, Pick<RouteResult, "status" | "path">>;
  };
  /** A standing errand typed into the narrator: roam, walk far, work. */
  autopilot?: Autopilot;
  private follow?: string;
  private steps = 0;
  private serial = 0;
  private chunks: ChunkCache;
  replay?: {
    commands: CommandRequest[];
    index: number;
    playing: boolean;
    manifest: Snapshot["manifest"];
    expectedHash?: string;
  };
  private appearanceDefaults = new Map<
    string,
    { signature: string; value: CharacterAppearance }
  >();
  private cachedPalette?: { key: string; value: AppearancePalette | undefined };
  /** This world's complexion and hair range, for anyone spawned without one. */
  palette(): AppearancePalette | undefined {
    const setting = this.engine.world.pack.setting;
    if (!setting) return undefined;
    const key = `${setting.placeId}:${setting.year}:${setting.culture}`;
    if (this.cachedPalette?.key !== key)
      this.cachedPalette = {
        key,
        value: resolveCharacterContext(setting).appearance,
      };
    return this.cachedPalette.value;
  }
  appearanceFor(actor: VisibleActor): CharacterAppearance {
    const drawn = actor.appearance ? actorAppearance(actor) : this.defaultAppearance(actor);
    const base = resolvedAppearance(this.engine, actor, drawn);
    const setting = this.engine.world.pack.setting;
    const carry = infantCarry(setting?.culture, setting?.year);
    if (carry && this.carriesInfant(actor)) base.wearing = { ...base.wearing, infant: true, infantMood: this.infantMood(actor.id), infantCarry: carry };
    return base;
  }
  private infantCarriers = new Map<string, { key: string; ids: string[] }>();
  /** The player's baby shows its mood; other people's doze and wake by the half hour. */
  private infantMood(id: string) {
    const b = this.engine.state.baby;
    if (b?.with === id) return b.mood;
    return random(this.engine.state.manifest.seed, "infant", id, Math.floor(this.engine.state.clock / 1800)) < 0.6 ? "asleep" as const : "watching" as const;
  }
  private carriesInfant(actor: Partial<Pick<Actor, "id" | "householdId">>) {
    const s = this.engine.state;
    if (!actor.householdId || !actor.id) return false;
    const h = s.households?.find((x) => x.id === actor.householdId);
    if (!h?.infants) return false;
    const key = `${Math.floor(s.clock / 86400)}:${h.babies}:${h.infants}:${s.baby?.with}:${h.members.join()}`;
    let hit = this.infantCarriers.get(h.id);
    if (hit?.key !== key) {
      const people = [s.player, ...s.actors];
      this.infantCarriers.set(h.id, (hit = { key, ids: carriers(s, h, (id) => people.find((p) => p.id === id)) }));
    }
    return hit.ids.includes(actor.id);
  }
  private defaultAppearance(
    actor: Pick<Actor, "id" | "sprite" | "appearance" | "age"> &
      Partial<Pick<Actor, "role" | "origin">>,
  ): CharacterAppearance {
    const pack = this.engine.world.pack;
    // Origin is part of the signature now: a wardrobe keyed to sex, standing
    // and livelihood must redraw when those resolve.
    const signature = `${actor.sprite}:${actor.age}:${pack.id}:${pack.year}:${actor.origin?.sex ?? ""}:${actor.origin?.standing ?? ""}:${actor.origin?.livelihood ?? ""}:${actor.role ?? ""}`;
    const cached = this.appearanceDefaults.get(actor.id);
    if (cached?.signature === signature) return cached.value;
    const base = actorAppearance(actor, this.palette());
    const wearer = {
      id: `${this.engine.state.manifest.seed}:dress:${actor.id}`,
      age: actor.age,
      sex: wearerSex(actor.origin?.sex, base.physique?.sex),
      standing: actor.origin?.standing,
      livelihood: actor.origin?.livelihood,
      rank: actor.origin && livelihoodById(actor.origin.livelihood)?.rank,
      roles: rolesFrom(actor.role, actor.origin?.roleLabel),
      community: actor.origin?.community,
    };
    const { wearing, ornament } = outfitFor(wearer, pack, base.wearing);
    const value = groomed({ ...base, wearing, ...(ornament && { adornment: { ...base.adornment, metal: ornament } }) });
    this.appearanceDefaults.set(actor.id, { signature, value });
    return value;
  }
  /** The face the person in conversation is wearing, set by the dialogue so their sprite wears it too. */
  conversingMood?: import("../render/portraits/constructed").Expression;
  characterAction?: {
    serial: number;
    pose: CharacterPose;
    at: number;
    prop?: string;
    target?: string;
    /** Sprite arc for a jump: the shadow stays on the ground beneath it. */
    arc?: { height: number; duration: number };
    /** What follows the arc. A fall of two tiers, or a long running jump,
     * staggers on; three tiers rolls out of it; a near miss hangs. */
    after?: "land" | "stumble" | "roll" | "hang" | "crouch" | "sprawl" | "supine" | "splash";
    /** The body in the air off a drop, in place of the jump's own frames. */
    air?: "fall" | "flail";
    /** How long the player lies where they landed before getting up, in ms. */
    down?: number;
    /** The get-up takes this many times as long: the old and the hurt rise slowly. */
    slow?: number;
    /** F came during the jump: it lands as a blow. */
    plunge?: boolean;
  };
  /** How the engine says the last drop ended, or the scene's own guess when it kept no record. */
  private landing(otherwise: "land" | "stumble" | "roll" | "hang") {
    const f = this.engine.lastFall;
    if (!f || otherwise === "hang") return { after: otherwise };
    return {
      after: f.landing === "land" ? otherwise : f.landing,
      air: f.drop >= 3 ? "flail" as const : f.drop >= 2 ? "fall" as const : undefined,
      down: f.landing === "sprawl" || f.landing === "supine" ? 500 + Math.min(1600, f.damage * 25) : undefined,
      slow: f.frail,
    };
  }
  /** A real drop hangs in the air longer than a hop. */
  private fallArc(arc: { height: number; duration: number }) {
    const f = this.engine.lastFall;
    return f && f.drop >= 2 ? { height: arc.height, duration: arc.duration + Math.min(3, f.drop - 1) * 130 } : arc;
  }
  private characterSerial = 0;
  /** What the last tool blow did, for the scene to throw chips and drop a
   * tree. Read once by serial, like `characterAction`. */
  toolEffect?: ToolEffect;
  /** The arc of the last swing and everything it found, for the scene to
   * throw chips, rock scenery and sound off. */
  swingEffect?: SwingEffect;
  /** The last rock lifted: the strain, and whatever was under it. */
  heaveEffect?: {
    serial: number;
    at: { x: number; y: number };
    loot: { item: string; n: number }[];
    boulder: boolean;
  };
  /** The last thrown prop's flight, read once by serial. */
  throwEffect?: ThrowEffect;
  /** What the last action put in or took out of the player's pack, and the
   * object it was done to, for the scene to show. Read once by serial. */
  gainEffect?: GainEffect;
  /** The last shove, or the last one that came to nothing. */
  shoveEffect?: ShoveEffect;
  /** A tree's hidden find knocked loose, read once by serial. */
  treeFindEffect?: { serial: number } & NonNullable<Engine["lastTreeFind"]>;
  /** An animal the player has just walked into. */
  jostleEffect?: {
    serial: number;
    group: string;
    species: string;
    n: number;
    yielded: boolean;
    small: boolean;
  };
  /** The plant a chop is about to land on, read before the engine takes it. */
  private toolTargetPlant(command: PlayerCommand) {
    if (command.type !== "interact" || command.action !== "chop") return;
    const at = this.engine.tileAt(command.target);
    return at && this.engine.world.decoration(at.x, at.y)?.sprite;
  }
  private recordToolEffect(command: PlayerCommand, previousPlant?: string) {
    if (command.type !== "interact") return;
    const action = command.action;
    if (action === "sow-strip" || action === "harvest") {
      const cell = /^(?:decor|crop)-(-?\d+)-(-?\d+)$/.exec(command.target);
      if (cell) {
        const p = this.engine.state.player;
        this.toolEffect = { serial: ++this.characterSerial, kind: action === "sow-strip" ? "plant" : "gather",
          at: { x: +cell[1], y: +cell[2] }, from: p.pos, facing: p.direction, contactMs: 150 };
      }
      return;
    }
    if (
      action !== "chop" &&
      action !== "dig" &&
      action !== "reap" &&
      action !== "mine" &&
      action !== "douse" &&
      action !== "fill"
    )
      return;
    const at = this.engine.tileAt(command.target);
    if (!at) return;
    const stage = this.engine.state.tiles?.[`${at.x},${at.y}`]?.stage;
    const kind: ToolEffect["kind"] =
      action === "douse" || action === "fill"
        ? action
        : action === "dig"
        ? "dig"
        : action === "reap"
          ? "reap"
          : action === "mine"
            ? stage === "rubble" || stage === "clear"
              ? "shatter"
              : "mine"
            : // An axe can open a rock too, and that wants the shatter, not a
              // chop's chips.
              stage === "rubble"
              ? "shatter"
              : stage === "logs"
                ? "fell"
                : stage === "stump"
                  ? "buck"
                  : stage === "stems" || stage === "clear"
                    ? "cut"
                    : "hit";
    const p = this.engine.state.player.pos;
    this.toolEffect = {
      serial: ++this.characterSerial,
      kind,
      pose: action === "douse" || action === "fill" ? undefined : this.toolPose(action as ToolAction),
      at,
      cells:
        action === "dig" || action === "reap"
          ? this.engine.lastToolCells
          : undefined,
      contactMs:
        action === "douse" || action === "fill"
          ? 150
          : poseContactMs(this.toolPose(action as ToolAction)),
      from: { x: p.x, y: p.y },
      facing: this.engine.state.player.direction,
      sprite: action === "reap" && this.engine.world.topography?.(at.x, at.y)?.field ? "grain" : previousPlant,
      ...(action === "mine" && this.engine.oreAt(at) ? { ore: true } : {}),
    };
  }
  customizeCharacter(id: string, appearance: CharacterAppearance) {
    const parsed = characterAppearanceSchema.parse(appearance);
    const actor =
      id === "player"
        ? this.engine.state.player
        : this.engine.state.actors.find((a) => a.id === id);
    if (!actor || actor.kind !== "human" || this.replay) return;
    if (!allowedHeights(actor.age).includes(parsed.height))
      throw Error("That height is not available for this character’s age.");
    actor.appearance = parsed;
    actor.worn = wornFromWearing(parsed.wearing, undefined, undefined, parsed.adornment);
    this.onChange?.();
    this.emit();
  }
  private animateCommand(
    command: PlayerCommand,
    accepted: boolean,
    previousProp?: string,
    previousPlant?: string,
  ) {
    // A refused step still has something to show if it was a failed shove.
    if (!accepted) {
      if (command.type === "move" && !command.jump && !command.traverse) {
        const push = this.engine.shovePlan(command.dx, command.dy);
        const at = push && "refused" in push ? push : undefined;
        if (at) {
          const p = this.engine.state.player.pos;
          const cell = { x: p.x + command.dx, y: p.y + command.dy };
          this.shoveEffect = {
            serial: ++this.characterSerial,
            from: cell,
            to: cell,
            ground: this.engine.groundClass(cell.x, cell.y, p.space),
            ids: [this.engine.shoveTargetId(command.dx, command.dy) ?? ""],
            refused: at.refused,
          };
        }
      }
      return;
    }
    if (command.type === "interact" && command.action === "gather-work") {
      const patch = this.engine.state.objects.find(o => o.id === command.target);
      if (patch?.resource) {
        const p = this.engine.state.player, at = patch.pos;
        const pose = patch.resource.item === "roots" ? fieldPose.prepare : fieldPose.weed;
        this.characterAction = { serial: ++this.characterSerial, pose, at: performance.now(), target: patch.id };
        this.toolEffect = { serial: ++this.characterSerial, kind: "gather", at, from: { ...p.pos }, facing: p.direction,
          pose, contactMs: poseContactMs(pose), sprite: this.engine.item(patch.resource.item)?.sprite };
      }
      return;
    }
    if (command.type === "interact" && command.action === "fieldwork") {
      const job = this.engine.lastFieldStroke, at = this.engine.tileAt(command.target);
      if (!job || !at) return;
      const p = this.engine.state.player, field = this.engine.world.topography?.(at.x, at.y)?.field;
      const pose = fieldPose[job];
      const kind = { weed: "gather", prepare: "dig", bank: "dig", plant: "plant", harvest: "reap", water: "fill" } as const;
      this.characterAction = { serial: ++this.characterSerial, pose, at: performance.now() };
      this.toolEffect = {
        serial: ++this.characterSerial, kind: kind[job], at, from: { x: p.pos.x, y: p.pos.y }, facing: p.direction,
        pose, contactMs: poseContactMs(pose), soil: field?.wet ? "water" : "soil",
        sprite: job === "harvest" && field && crops[field.crop].kind === "grain" ? "grain" : undefined,
      };
      return;
    }
    this.recordToolEffect(command, previousPlant);
    const find = this.engine.lastTreeFind;
    if (find) this.treeFindEffect = { serial: ++this.characterSerial, ...find };
    if (command.type === "move") {
      const shove = this.engine.lastShove;
      if (shove)
        this.shoveEffect = { serial: ++this.characterSerial, ...shove };
      const jostle = this.engine.lastJostle;
      if (jostle)
        this.jostleEffect = { serial: ++this.characterSerial, ...jostle };
      const leap = this.engine.lastLeap;
      if (leap && this.engine.state.player.perch?.roof) this.characterAction = this.roofLeapAction(leap);
      else if (leap)
        this.characterAction = {
          serial: ++this.characterSerial,
          // A ledge scramble already reports itself as a climb; it was
          // animating as a jump because there was no climb pose to play.
          pose: leap.kind === "climb" && !command.jump ? "climb" : "jump",
          at: performance.now(),
          arc: this.fallArc({
            height: command.jump
              ? 14 + leap.distance * 7 + this.leapLift + (this.engine.state.player.riding?.cycle ? 4 : this.engine.state.player.riding ? 10 : 0)
              : leap.kind === "leap"
                ? 15
                : leap.kind === "drop"
                  ? 8
                  : leap.kind === "climb"
                    ? 6
                    : 11,
            duration: command.jump
              ? jumpMs(leap.distance, this.leapStride) * (this.engine.state.player.riding?.cycle ? CYCLE_AIR : 1)
              : command.run
                ? 210
                : leap.distance === 2
                  ? 400
                  : 340,
          }),
          ...this.landing(leap.caught
            ? "hang"
            : (leap.drop ?? 0) >= 3
              ? "roll"
              // At full stretch the landing staggers, unless a sprint carries it through.
              : (leap.drop ?? 0) === 2 || (command.run && leap.distance >= 4 && !this.leapStride)
                ? "stumble"
                : "land"),
        };
      return;
    }
    if (command.type === "interact") {
      const lifted = heldObject(this.engine.state);
      const heavy =
        command.action === "heave" ||
        (command.action === "pickup" &&
          (lifted?.prop === "boulder" || lifted?.prop === "fieldStone"));
      if (heavy) {
        const heave =
          command.action === "heave" ? this.engine.lastHeave : undefined;
        this.heaveEffect = {
          serial: ++this.characterSerial,
          at: heave?.at ?? { x: lifted!.pos.x, y: lifted!.pos.y },
          loot: heave?.loot ?? [],
          boulder: lifted?.prop === "boulder",
        };
      }
    }
    const throwPose: CharacterPose = command.type === "throw" && this.engine.lastThrow?.straight ? "spear-throw" : "cast";
    if (command.type === "throw" || command.type === "shoot") {
      const flight = this.engine.lastThrow;
      if (flight)
        this.throwEffect = {
          serial: ++this.characterSerial,
          ...flight,
          launchMs: command.type === "shoot" ? (flight.sling ? 30 : 75) : poseContactMs(throwPose),
        };
      if (command.type === "shoot") {
        this.characterAction = {
          serial: ++this.characterSerial,
          pose: flight?.sling ? "whirl" : flight?.launcher === "hawk" ? "cast" : "draw",
          at: performance.now() - poseTiming(flight?.sling ? "whirl" : flight?.launcher === "hawk" ? "cast" : "draw") * (flight?.launcher === "hawk" ? 2 : 3),
          prop: previousProp,
        };
        return;
      }
    }
    if (command.type === "swing") {
      const swing = this.engine.lastSwing;
      const held = heldObject(this.engine.state);
      const item = this.engine.state.player.heldItem;
      const pose = swing?.plunge
        ? "plunge"
        : swing?.power && !swing.thrust
          ? "spin"
          : this.swingPose(swing?.thrust);
      this.characterAction = {
        serial: ++this.characterSerial,
        pose,
        // A plunge already raised and dived in the air: land on the blow.
        at: performance.now() - (pose === "plunge" ? poseTiming(pose) * 2 : 0),
        prop:
          held?.sprite ?? (item ? this.engine.item(item)?.sprite : undefined),
      };
      if (swing) {
        const p = this.engine.state.player.pos;
        this.swingEffect = {
          serial: ++this.characterSerial,
          pose,
          from: { x: p.x, y: p.y },
          facing: swing.direction,
          tool: swing.tool,
          sprite: held?.sprite,
          hits: swing.hits,
          creatures: swing.creatures,
          power: swing.power,
          thrust: swing.thrust,
          plunge: swing.plunge,
          knife: pose === "slash" || pose === "knife-thrust",
          contactMs: pose === "plunge" ? 0 : pose === "spin" ? 30 : poseContactMs(pose),
        };
      }
      return;
    }
    if (command.type === "interact" && command.action === "descend") {
      // A directional dismount is a jump off the edge; a plain one is a
      // climb back down the way you came.
      const leap = this.engine.lastLeap;
      if (leap && this.engine.state.player.perch?.roof) {
        this.characterAction = this.roofLeapAction(leap);
        return;
      }
      this.characterAction = {
        serial: ++this.characterSerial,
        pose: leap ? "jump" : "climb",
        at: performance.now(),
        ...(leap
          ? {
              arc: { height: 11 + (leap.drop ?? 1) * 5, duration: 280 },
              ...this.landing((leap.drop ?? 1) >= 2 ? "roll" : "land"),
            }
          : {}),
      };
      return;
    }
    const action = command.type === "interact" ? command.action : command.type;
    const target = command.type === "interact" ? this.engine.state.objects.find((o) => o.id === command.target) : undefined;
    const usePose = action === "use-prop" ? useOf(propDefs[target?.prop ?? ""]?.family)?.pose : undefined;
    const workPose = action === "work" ? this.poseAtWork(target) : undefined;
    const pose: CharacterPose | undefined = (
      {
        "sow-strip": "stoop",
        pickup: "pickup",
        drop: "drop",
        climb: "climb",
        descend: "climb",
        throw: throwPose,
        strike: "swing",
        chop: this.toolPose("chop"),
        dig: this.toolPose("dig"),
        reap: this.toolPose("reap"),
        mine: this.toolPose("mine"),
        talk: "talk",
        trade: command.type === "trade" && command.give === "coin" ? "pay" : "give",
        deal: command.type === "deal" && command.give.coin ? "pay" : "give",
        give: "give",
        pay: "pay",
        work: workPose ?? "work",
        "use-prop": usePose ?? "give",
        host: "give",
        participate: command.type === "interact" && command.target.endsWith("/meal") ? "give" : undefined,
        cook: "work-stir",
        // A knife in hand makes it close, careful work.
        harvest: this.engine.state.player.heldItem === "tool" ? "carve" : "work-tend",
        drink: "give",
        rest: "sit",
        use: "give",
      } as Record<string, CharacterPose>
    )[action];
    const event = (
      {
        pickup: "pickup",
        drop: "drop",
        harvest: "harvest",
        drink: "drink",
        trade: "trade",
        deal: "trade",
        pay: "trade",
        give: "use",
        store: "drop",
        use: "use",
        rest: "rest",
        talk: "talk",
      } as Record<string, EventId>
    )[action];
    if (event) this.confirm(command, event);
    if (pose)
      this.characterAction = {
        serial: ++this.characterSerial,
        pose,
        at: performance.now(),
        prop: previousProp,
        target: target?.id,
      };
  }
  private poseAtWork(target?: { prop?: string; sprite: string }): CharacterPose {
    const { state, world } = this.engine, p = state.player;
    const station = !target && p.pos.space === "outside" ? state.objects.find(o =>
      o.pos.space === "outside" && worksiteStationFamily(o.sprite) &&
      Math.hypot(o.pos.x - p.pos.x, o.pos.y - p.pos.y) < 3.5) : undefined;
    const family = propDefs[target?.prop ?? ""]?.family ?? worksiteStationFamily(target?.sprite ?? station?.sprite);
    return workPoseFor("work", livelihoodOf(world.pack, p)?.activity ?? "", family, p.origin?.livelihood, p.heldItem) ?? "work";
  }
  private swingPose(thrust = false): CharacterPose {
    const held = heldObject(this.engine.state);
    const item = this.engine.state.player.heldItem;
    const def = propDefs[held?.prop ?? ""];
    if (held?.prop === "sickle") return "sickle-cut";
    if (def?.tool) return this.toolPose(TOOL_ACTIONS[def.tool]);
    if (held?.prop === "spear") return "spear-thrust";
    if (held?.prop === "branch") return "stick-swing";
    if (def?.attack === "rake") return "rake-pull";
    if (def?.attack === "hook") return "sickle-cut";
    if (held?.prop === "pitchfork") return "pitchfork-jab";
    if (!held && item === "tool") return "knife-thrust";
    return def?.attack === "thrust" || item === "torch" || thrust
      ? "thrust"
      : "swing";
  }
  private toolPose(action: ToolAction): CharacterPose {
    const prop = heldObject(this.engine.state)?.prop;
    if (prop === "sickle") return "sickle-cut";
    return TOOL_POSES[action];
  }
  private subscribers = new Set<() => void>();
  private disposed = false;
  private lastView: ReturnType<Runtime["view"]>;
  modelFetch: typeof fetch = (...args) => globalThis.fetch(...args);
  onChange?: () => void;
  onRecord?: (kind: "world" | "command" | "text" | "note" | "selection" | "dialogue", data: Record<string, unknown>) => void;
  private observation?: Observation;
  constructor(engine: Engine, options: { cacheTerrain?: boolean } = {}) {
    this.chunks = new ChunkCache(options.cacheTerrain !== false);
    this.engine = engine;
    this.lives = new LifeBook(this);
    this.attachChronicle(engine);
    this.warmRoads(engine);
    this.syncAmbient();
    this.lastView = this.view();
    this.startJourney(engine);
  }
  /** Routes the day's travellers while the world is still loading; the world
   * keeps them, so the first step does not stall on the pathfinding. Reads
   * only: the snapshot is untouched and replays are unaffected. */
  private warmRoads(engine: Engine) {
    engine.world.wayfarers?.(engine.state.clock);
  }
  private attachChronicle(engine: Engine) {
    this.chronicle = startChronicle(engine, "human");
    const chronicle = engine.onAct;
    engine.onAct = (request, result) => {
      chronicle?.(request, result);
      this.onRecord?.("command", { request, result });
    };
  }
  /** Map travel reaches h3-js, a multi-megabyte emscripten build. Loading it
   * on demand keeps it off the startup path; nothing can issue a command
   * before the import settles. */
  private startJourney(engine: Engine) {
    const map = engine.state.manifest.setting?.playableMap;
    if (!map) return;
    const id = map.id,
      year = engine.state.manifest.setting!.year;
    void import("./map-travel").then(({ MapTravel }) => {
      // A replacement world may have arrived while the module loaded.
      if (!this.disposed && this.engine === engine) new MapTravel(this, id, year);
    });
  }
  private view(refresh = true) {
    const pos = this.engine.state.player.pos;
    const outside =
      pos.space === "outside"
        ? pos
        : this.engine.placeOf(pos.space)?.entrance;
    const observation =
      refresh || !this.observation
        ? (this.observation = this.engine.observe())
        : this.observation;
    return {
      observation: {
        ...observation,
        player: {
          ...observation.player,
          appearance: this.appearanceFor(observation.player),
        },
        actors: observation.actors.map((actor) =>
          actor.kind === "human"
            ? { ...actor, appearance: this.appearanceFor(actor) }
            : actor,
        ),
      },
      selection: this.selected ? this.engine.focus(this.selected) : undefined,
      // Drives the C prompt. Recomputed per view so it follows the player.
      climbable: this.engine.climbable(),
      // A wall walk is not a perch, but it offers the same way back down.
      perch:
        observation.player.perch ??
        (this.engine.onWall()
          ? { on: "wall", label: "the wall", rise: 0 }
          : undefined),
      notice: this.notice,
      running: this.running,
      zoom: this.zoom,
      pack:
        (outside &&
          this.engine.world.geography?.packAt(outside.x, outside.y)) ||
        this.engine.world.pack,
      replay: this.replay
        ? {
            index: this.replay.index,
            total: this.replay.commands.length,
            playing: this.replay.playing,
          }
        : undefined,
    };
  }
  dispose() {
    this.disposed = true;
    this.lives.dispose();
    this.journey?.dispose();
    releaseTerrainWorker(this.engine.world);
    this.stop(false);
    this.chunks.dispose();
    this.subscribers.clear();
  }
  getSnapshot = () => this.cached;
  /** What the interface sees. Worked out when it is read, which on a walk is less often than the world changes. */
  private get cached() {
    if (this.unread) {
      const { observe } = this.unread;
      this.unread = undefined;
      this.lastView = timed("runtime view", () => this.view(observe));
    }
    return this.lastView;
  }
  private unread?: { observe: boolean };
  /** The observation as of now, for a caller who will keep it. */
  private observed() {
    void this.cached;
    return this.observation!;
  }
  subscribe = (listener: () => void) => {
    this.subscribers.add(listener);
    return () => {
      this.subscribers.delete(listener);
    };
  };
  emit(refresh = true) {
    // Relief rendering streams its own cell data; the legacy tile worker
    // would otherwise regenerate the same settlement without any consumer.
    if (!this.engine.world.topography)
      this.chunks.prefetch(
        this.engine.world.pack.id,
        this.engine.state.manifest.seed,
        this.engine.state.player.pos.x,
        this.engine.state.player.pos.y,
        this.engine.state.manifest.setting,
      );
    if (!this.workInProgress) this.journey?.observe();
    this.unread = { observe: !!this.unread?.observe || (refresh && !this.workInProgress) };
    for (const listener of this.subscribers) listener();
  }
  /** Counts clicks on what is already selected, which open its photograph. */
  reselected = 0;
  select(id?: string) {
    if (id) this.flushAmbient();
    if (id && id === this.selected) this.reselected++;
    this.selected = id;
    this.onRecord?.("selection", { targetId: id ?? null, name: id ? this.engine.inspect(id)?.name : undefined });
    this.emit(false);
  }
  setZoom(z: number) {
    const near = (v: number) => Math.abs(Math.log(v / z));
    this.zoom = ZOOM_STEPS.reduce((a, b) => (near(b) < near(a) ? b : a));
    this.emit(false);
  }
  /** Move `steps` notches along ZOOM_STEPS from wherever we currently sit. */
  stepZoom(steps: number) {
    let i = ZOOM_STEPS.findIndex((v) => v >= this.zoom - 1e-4);
    if (i < 0) i = ZOOM_STEPS.length - 1;
    this.setZoom(
      ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, Math.max(0, i + steps))],
    );
  }
  replace(engine: Engine, preserveJourney = false, preserveTime = false, lives?: unknown) {
    this.work = undefined;
    this.workHold = undefined;
    if (preserveJourney) this.timeTravel?.rebase(engine);
    else if (!preserveTime) this.timeTravel = undefined;
    if (!preserveJourney) this.journey?.dispose();
    releaseTerrainWorker(this.engine.world, engine.world);
    this.replay = undefined;
    this.offer = undefined;
    this.visit = undefined;
    this.stop(false);
    this.engine = engine;
    this.attachChronicle(engine);
    this.warmRoads(engine);
    this.onRecord?.("world", { manifest: engine.state.manifest });
    if (!preserveJourney) this.startJourney(engine);
    this.selected = undefined;
    this.syncAmbient();
    this.notice = "A new day, a different world.";
    if (!preserveJourney && !preserveTime) {
      if (lives !== undefined) this.lives.restore(lives);
      else this.lives.reset();
    }
    this.emit();
    this.onChange?.();
  }
  /** Game seconds per real second while the player stands still. Matches the
   * rate that walking already advances the clock, so the settlement keeps one
   * pace whether or not the player is moving. */
  ambientRate = 20;
  private ambientBase = 0;
  private ambientAt = 0;
  /** What the renderer draws: the world clock plus the time that has passed
   * since the last command. Monotonic, and never behind the simulation. */
  displayClock() {
    if (this.work) return this.work.clock;
    if (this.timeVisualClock !== undefined) return this.timeVisualClock;
    if (this.timeTravelLocked || this.held || this.visit || this.engine.state.player.dead) return this.engine.state.clock;
    if (this.journey?.busy) return this.engine.state.clock;
    // A short grace period means the gaps between walking steps contribute
    // nothing; only actually standing still lets the clock run on.
    const idle = (performance.now() - this.ambientAt) / 1000 - 0.25;
    return Math.max(
      this.engine.state.clock,
      // Something coming down a mine runs at about walking pace, so standing still buys no time.
      this.ambientBase + (idle > 0 ? idle * (this.engine.state.complex?.kind === "mine" && this.engine.state.complex.peril ? 8 : this.ambientRate) : 0),
    );
  }
  resumeAmbient() {
    this.syncAmbient();
  }
  /** Stops the world under a card without locking out commands. */
  held = false;
  hold(on: boolean) {
    if (on) this.flushAmbient();
    this.held = on;
    this.syncAmbient();
  }
  private syncAmbient(graceMs = 0) {
    this.ambientBase = this.engine.state.clock;
    this.ambientAt = performance.now() + graceMs;
  }
  /** Hands the drawn time back to the simulation, so positions the player can
   * click on agree with the ones on screen. `standing` is a player still doing
   * nothing: starting their grace period over would freeze the town for it. */
  flushAmbient(standing = false) {
    if (this.timeTravelLocked || this.workInProgress) return;
    if (this.journey?.busy) return;
    const shown = this.displayClock(), seconds = Math.floor(shown - this.engine.state.clock);
    if (seconds >= 1)
      this.dispatch({ type: "pass", seconds: Math.min(3600, seconds) });
    this.syncAmbient();
    if (standing) {
      this.ambientBase = Math.max(this.engine.state.clock, shown);
      this.ambientAt = performance.now() - 250;
    }
  }
  item(id: ItemId) {
    return this.engine.item(id);
  }
  beginDialogue(id: string, opening?: string) {
    const sent = this.engine.approacher;
    const approached = !opening && sent?.id === id && this.engine.state.clock < sent.until;
    const situation = opening || (approached ? sent.situation : undefined);
    if (approached) this.engine.approacher = undefined;
    const actor = this.engine.state.actors.find((a) => a.id === id && a.kind === "human");
    if (!actor) return { situation, result: undefined };
    const result = this.command({ type: "interact", target: id, action: "talk" });
    return { situation, result };
  }
  /** One narrator turn from free text. "Find the goats" and its kin are
   * answered here instead, from the loaded world: no model call, the same
   * answer every time, and the player walks off at once. */
  async say(input: string): Promise<Turn> {
    if (this.visit) return { text: "", outcomes: [] };
    const engine = this.engine;
    const terms = parseFind(input);
    const plan = parsePlan(input, this.engine);
    let turn: Turn;
    if (terms && /^caves?(?: (?:mouth|entrance)s?)?$/.test(terms.join(" "))) {
      turn = this.findCave(input);
    } else if (plan?.kind === "missing-kin") {
      turn = this.log(input, "There’s no record of anyone here matching that relationship. Try their name.");
    } else {
      let found: FindTarget | undefined;
      if (!plan && terms) {
        this.engine.syncFauna();
        found = findNearest(this.engine.state, terms);
      }
      const animal = terms && namedAnimal(terms);
      const routed = plan || found || animal ? undefined : await routePlan(this.engine, input, this.modelFetch);
      if (this.visit || this.engine !== engine) return { text: "", outcomes: [] };
      if (plan ?? routed) turn = this.startPlan(input, (plan ?? routed)!);
      else if (found && !(animal && /\b(my|our)\b/i.test(input) && this.leftBehind(animal))) turn = this.walkToFound(input, found);
      else if (animal) turn = this.noneFound(input, animal);
      else turn = await narratorTurn(this, input);
    }
    this.onRecord?.("text", { input: input.trim().slice(0, 600), response: turn.text, error: turn.error });
    return turn;
  }
  private findCave(input: string): Turn {
    const e = this.engine, p = e.state.player.pos;
    if (p.space.startsWith("cave:")) return this.log(input, "You are already inside a cave.");
    if (p.space !== "outside") return this.log(input, "Step outside to look for a cave.");
    const size = e.world.pack.setting?.playableMap?.size;
    let found = false;
    for (const mouth of caveMouthsNear(e.world, p, size ?? 96)) {
      if (!e.inspect(`cave-mouth:${mouth.x},${mouth.y}`)) continue;
      found = true;
      if (mouth.x === p.x && mouth.y === p.y) return this.log(input, "You are already at a cave entrance.");
      if (e.playerBlocked(mouth.x, mouth.y)) continue;
      const path = this.pathTo(mouth);
      if (!path.length) continue;
      this.stop(false);
      this.route = path;
      this.running = true;
      this.notice = "";
      return this.log(input, "You set off toward a cave entrance.");
    }
    return this.log(input, found ? "You can't find a walkable route to a cave entrance." : size ? "There are no cave entrances on this map." : "There are no cave entrances nearby.");
  }
  private startPlan(input: string, plan: Plan): Turn {
    this.setOff(plan);
    const text =
      plan.kind === "go"
        ? `You set off for ${plan.label}.`
        : plan.kind === "workday"
          ? "You set about the day's work."
          : plan.kind === "seek"
            ? `You go looking for ${plan.label}.`
            : plan.kind === "roam"
            ? plan.run
              ? "You break into a run."
              : "You wander about."
            : `You wander off to gather${plan.item ? ` ${this.engine.item(plan.item)?.name.toLowerCase() ?? plan.item}` : ""}.`;
    return this.log(input, text);
  }
  /** Starts a standing errand; the narrator uses this when its turn sends the
   * player somewhere. */
  private offer?: () => void;
  /** Puts a yes/no question from the narrator on screen; yes runs `yes`. */
  propose(question: string, yes: () => void) {
    const cards = this.engine.cards;
    for (let i = cards.length; i--; ) if (cards[i].choose?.card === "offer") cards.splice(i, 1);
    this.offer = yes;
    cards.push({ kind: "speech", title: "Narrator", text: question, choose: { card: "offer", choices: [{ index: 0, label: "Yes" }, { index: 1, label: "Not now" }] } });
  }
  /** Whether a card's question is answered or lapsed: the narrator's offer here, the rest in the engine. */
  questionGone(id: string) {
    return id === "offer" ? !this.offer : this.engine.questionGone(id);
  }
  canShowCard(card: PlotCard) {
    return card.choose?.card === "offer" ? !!this.offer : this.engine.canShowCard(card);
  }
  setOff(plan: Plan) {
    if (this.workInProgress || this.visit) return;
    this.flushAmbient();
    this.stop(false);
    this.autopilot = new Autopilot(plan, this.engine);
    this.running = true;
  }
  private log(input: string, text: string): Turn {
    const s = this.engine.state;
    s.narration = [...(s.narration ?? []), { clock: s.clock, input, text }].slice(-200);
    this.touch();
    return { text, outcomes: [] };
  }
  /** One step of a standing errand, taken when the last route has run out. */
  private pilot() {
    const step = this.autopilot!.next();
    // Waiting, say for someone walking over with a card, spends time as standing still does.
    if ("wait" in step) {
      if (this.displayClock() - this.engine.state.clock >= IDLE_BLOCK) this.flushAmbient(true);
    } else if ("route" in step) this.route = step.route;
    else if ("command" in step) {
      const result = this.command(step.command);
      if (step.command.type === "interact" && step.command.action === "knock") this.engine.doorAnswer = undefined;
      // A shut door or a refused harvest ends the errand with the engine's reason.
      if (result?.status === "rejected") this.finish(result.reason ?? "You can go no further.");
      else if (step.end) this.stop();
    } else if ("done" in step) {
      const plan = this.autopilot!.plan, arrive = this.arrival;
      if (arrive && step.done.startsWith("You reach")) {
        this.stop(false);
        return arrive();
      }
      this.finish(step.done);
      // Arriving at someone the sick card sent you to asks it again.
      if (plan.kind === "seek" && this.engine.state.care) {
        this.engine.reofferCard();
        this.emit(false);
      }
      if (step.found && arrive) {
        if (!this.engine.cards.some((c) => c.kind !== "title" && this.canShowCard(c))) this.syncAmbient(6000);
        arrive();
      }
    }
  }
  private finish(text: string) {
    this.stop(false);
    this.log("", text);
    this.notice = text;
    this.emit();
  }
  /** Walks to a found target and logs it as a narration turn, so the search
   * reads back in the log beside everything else the player has said. */
  /** The player's own herd of this animal, when it is on another map. */
  private leftBehind(animal: string) {
    const away = this.journey?.away();
    return away?.herd && new RegExp(`\\b${away.herd.species}s?\\b`).test(animal) ? away : undefined;
  }
  private noneFound(input: string, animal: string): Turn {
    const mine = this.leftBehind(animal);
    const text = mine
      ? `Your ${herdCount(mine.herd!.species, mine.herd!.count)} are not here. You left them at ${mine.name}, ${mine.time} to the ${mine.bearing}.`
      : `There is no ${animal} anywhere nearby.`;
    if (mine) this.propose(`Go back to them, ${mine.time} to the ${mine.bearing}?`, () => void this.journey?.goBack());
    const s = this.engine.state;
    s.narration = [
      ...(s.narration ?? []),
      { clock: s.clock, input, text },
    ].slice(-200);
    this.touch();
    return { text, outcomes: [] };
  }
  private walkToFound(input: string, found: FindTarget): Turn {
    const p = this.engine.state.player.pos;
    const steps = Math.round(
      Math.hypot(found.point.x - p.x, found.point.y - p.y),
    );
    this.walkTo(found.point);
    this.engine.cue("player", this.running ? "point" : "question", found.point);
    const text = this.running
      ? `You set off toward the ${found.label.toLowerCase()}, ${steps} paces away.`
      : `You can see the ${found.label.toLowerCase()} ${steps} paces off, but there is no way through.`;
    const s = this.engine.state;
    s.narration = [
      ...(s.narration ?? []),
      { clock: s.clock, input, text },
    ].slice(-200);
    this.touch();
    return { text, outcomes: [] };
  }
  /** Marks state changed outside a command, such as the narration log. */
  touch() {
    this.onChange?.();
    this.emit();
  }
  /** Runs narrator intents and reports what the engine made of each. */
  narrate(intents: Intent[]) {
    const result = this.command({ type: "narrate", intents });
    return {
      result,
      outcomes: result?.status === "completed" ? this.engine.lastOutcomes : [],
    };
  }
  private makings = new Map<string, Making>();
  /** Two carried things and what the player does with them. The model, or a
   * plain guess without one, says what that would make; the engine rolls it.
   * The same things and words get the same answer for the whole session. */
  async craft(a: ItemId, b: ItemId, text: string): Promise<{ id?: ItemId; text: string }> {
    const e = this.engine, da = e.item(a), db = e.item(b), pack = e.world.pack;
    if (!da || !db) return { text: "You do not have those." };
    const intent = text.trim().slice(0, 200) || "put them together";
    const key = `${a}|${b}|${intent.toLowerCase()}`;
    let making = this.makings.get(key);
    if (!making) {
      try {
        const res = await this.modelFetch("/api/craft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            a: { name: da.name, description: da.description ?? "" },
            b: { name: db.name, description: db.description ?? "" },
            intent,
            place: `${pack.name}, ${pack.region}`.slice(0, 120),
            year: pack.year,
          }),
        });
        if (res.ok) {
          const m = (await res.json()) as Omit<Making, "body"> & { body: "a" | "b" };
          making = { ...m, body: m.body === "b" ? 1 : 0 };
        }
      } catch {
        // No model: the plain guess below.
      }
      making ??= guessMaking(da, db, intent);
      this.makings.set(key, making);
    }
    const before = { ...e.state.player.inventory };
    const { result } = this.narrate([{
      type: "make",
      from: making.body ? [b, a] : [a, b],
      name: making.name,
      description: making.description,
      form: making.form,
      difficulty: making.difficulty,
      minutes: making.minutes,
      flop: making.flop,
      crude: making.crude,
      fine: making.fine,
      said: intent,
    }]);
    if (result?.status !== "completed") return { text: (result?.status === "rejected" && result.reason) || "You cannot do that just now." };
    const held = e.state.player.inventory;
    const id = Object.keys(held).find((k) => (held[k] ?? 0) > (before[k] ?? 0));
    return { id, text: making.description };
  }
  visit?: NonNullable<ReturnType<Engine["visitDoor"]>> & {
    title: string; from: Position; revision: number; open: boolean;
    phase: "ask" | "confirm" | "reply"; reply?: string; speaker?: Actor; invited?: boolean;
  };
  visitChoice(shown: NonNullable<Runtime["visit"]>, choice: "ask" | "leave" | "enter" | "risk" | "confirm" | "talk") {
    if (this.visit !== shown) return;
    const { door, place, phase, speaker } = shown;
    const e = this.engine, s = e.state;
    this.visit = undefined;
    this.syncAmbient();
    const enter = { type: "interact", action: "enter", target: place.id } as const;
    if (choice === "leave" || s.revision !== shown.revision || distance(s.player.pos, shown.from) ||
      e.doorOf(place.id) !== door || !!door.open !== shown.open || s.encounter || s.player.dead ||
      !!e.visitDoor(enter) === !!shown.invited) {
      this.emit(false);
      return;
    }
    if (choice === "risk" && door.open && !shown.invited) this.visit = { ...shown, phase: "confirm", reply: undefined, speaker: undefined };
    if (choice === "confirm" && phase === "confirm" && door.open) this.command({ ...enter, uninvited: true });
    if (choice === "enter" && shown.invited) this.command(enter);
    const canTalk = (a?: Actor) => !!a && (a.shuns ?? 0) <= s.clock && !e.validate({ type: "interact", action: "talk", target: a.id });
    if (choice === "talk" && phase === "reply" && canTalk(speaker)) {
      this.emit(false);
      return speaker!.id;
    }
    if (choice === "ask" && phase === "ask") {
      const result = this.dispatch({ type: "interact", action: "knock", target: door.id });
      if (result?.status === "completed" && e.doorReply) {
        const actor = s.actors.find(a => a.id === e.doorAnswer);
        this.visit = { ...shown, phase: "reply", revision: s.revision, open: !!door.open,
          reply: e.doorReply, invited: !!door.open && !e.visitDoor(enter) && e.doorVerdict(place, "player") === "open",
          speaker: canTalk(actor) ? actor : undefined };
      }
      e.doorAnswer = e.doorReply = undefined;
      this.syncAmbient();
    }
    this.emit(false);
  }
  command(command: PlayerCommand) {
    if (this.timeTravelLocked || this.workInProgress || this.visit) return;
    if (this.passing && command.type === "interact" && command.action === "work") return;
    if (this.replay) {
      this.notice = "Continue from this point before taking a new action.";
      this.emit();
      return;
    }
    if (this.bedtime(command)) return;
    const parsed = commandSchema.safeParse(command);
    if (!parsed.success) {
      this.notice = "That command is not supported.";
      this.emit();
      return;
    }
    if (this.tappedWalk?.search) this.stop(false);
    if (parsed.data.type !== "pass") this.flushAmbient();
    const home = this.engine.visitDoor(parsed.data);
    if (home && !(parsed.data.type === "interact" && parsed.data.uninvited && parsed.data.action === "enter")) {
      this.stop(false);
      this.selected = undefined;
      const s = this.engine.state;
      const owner = s.actors.find(a => a.id === home.place.owner && !a.dead &&
        s.households?.some(h => h.residence === home.place.id && h.members.includes(a.id)));
      this.visit = { ...home, phase: "ask", revision: s.revision, from: { ...s.player.pos }, open: !!home.door.open,
        title: owner ? `${owner.name}’s home` : "Private home" };
      this.notice = "";
      this.emit(false);
      return;
    }
    const result = this.dispatch(parsed.data);
    this.syncAmbient();
    return result;
  }
  private dispatch(command: PlayerCommand) {
    if (command.type === "choose" && command.card === "offer") {
      const yes = this.offer;
      this.offer = undefined;
      if (command.choice === 0) yes?.();
      this.emit();
      return {
        actionId: "offer-" + ++this.serial,
        revision: this.engine.state.revision,
        status: "completed" as const,
        elapsedSeconds: 0,
        events: [],
      };
    }
    if (!this.engine.state.player.dead && this.journey?.intercept(command)) {
      this.emit(false);
      return {
        actionId: "travel-" + ++this.serial,
        revision: this.engine.state.revision,
        status: "interrupted" as const,
        elapsedSeconds: 0,
        events: [],
        reason: this.notice,
      };
    }
    const request = {
      actionId: `ui-${this.engine.state.revision}-${++this.serial}`,
      expectedRevision: this.engine.state.revision,
      command,
    };
    if (command.type === "interact" && command.action === "work" && typeof requestAnimationFrame !== "undefined") {
      void this.workStage(request);
      return;
    }
    return this.completeDispatch(command, this.actAndPresent(request));
  }
  private work?: { clock: number; pose: CharacterPose };
  private heldWorkPose?: CharacterPose;
  /** The wind-up while F is down and the stage while simulation yields to the renderer. */
  get workingPose() {
    return this.work?.pose ?? (this.workHold === undefined ? undefined : this.heldWorkPose);
  }
  get workInProgress() {
    return this.work !== undefined;
  }
  private async workStage(request: CommandRequest) {
    const engine = this.engine;
    const target = request.command.type === "interact" ? request.command.target : undefined;
    const work = this.work = { clock: engine.state.clock, pose: this.poseAtWork(engine.state.objects.find(o => o.id === target)) };
    const pack = { ...engine.state.player.inventory }, mark = this.characterSerial;
    try {
      this.emit(false);
      const result = await engine.actSliced(request, async () => {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        if (this.disposed || this.work !== work) throw new Error("Work stage cancelled.");
      });
      if (this.disposed || this.work !== work) return;
      this.work = undefined;
      this.syncAmbient();
      this.animateCommand(request.command, result.status !== "rejected");
      if (result.status === "completed") this.showGains(request.command, pack, mark);
      if (result.status === "rejected" && this.autopilot) this.finish(result.reason ?? "You can go no further.");
      this.completeDispatch(request.command, result);
    } catch (error) {
      if (this.disposed || this.work !== work) return;
      this.work = undefined;
      this.workHold = undefined;
      this.stop(false);
      this.syncAmbient();
      this.notice = error instanceof Error ? error.message : "Work could not finish.";
      this.emit();
    }
  }
  private completeDispatch(command: PlayerCommand, result: ReturnType<Engine["act"]>) {
    if (command.type === "choose" && (command.card.startsWith("field:") || command.card.startsWith("patch:")) && result.status === "completed") this.guide = "work";
    this.notice = result.reason ?? "";
    if (result.status !== "rejected") this.onChange?.();
    if (command.type === "interact" && command.action === "work") {
      if (this.workHold !== undefined)
        this.workHold = result.status === "completed" && this.verbs().primary?.kind === "work" ? performance.now() : undefined;
      if (result.status === "completed" && result.elapsedSeconds >= 1200)
        this.passHours(this.engine.state.clock - result.elapsedSeconds, this.engine.state.clock);
    }
    this.emit();
    return result;
  }
  /** Set while the hours a piece of work took run past on the sky. */
  passing = false;
  private passHours(from: number, to: number) {
    if (typeof requestAnimationFrame === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now(), ms = Math.min(1800, 700 + ((to - from) / 3600) * 150) * (this.quick ? 0.5 : 1);
    this.passing = true;
    const frame = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      this.timeVisualClock = from + (to - from) * (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
      if (k < 1) requestAnimationFrame(frame);
      else {
        this.timeVisualClock = undefined;
        this.passing = false;
        this.syncAmbient();
      }
      this.emit(false);
    };
    requestAnimationFrame(frame);
  }
  /** Save this playthrough's record. The markdown is for reading, the JSONL
   * for analysis. */
  downloadChronicle() {
    const { id } = this.chronicle.header;
    for (const [name, body] of [
      [`${id}.md`, this.chronicle.markdown()],
      [`${id}.jsonl`, this.chronicle.jsonl()],
    ]) {
      const url = URL.createObjectURL(new Blob([body], { type: "text/plain" }));
      const link = Object.assign(document.createElement("a"), {
        href: url,
        download: name,
      });
      link.click();
      URL.revokeObjectURL(url);
    }
  }
  act(request: CommandRequest) {
    if (this.workInProgress) throw Error("A work stage is in progress.");
    if (this.timeTravelLocked) throw Error("Time travel is in progress.");
    if (this.replay)
      throw Error("Continue from this replay point before acting.");
    const command = commandSchema.parse(request.command);
    if (
      request.expectedRevision === this.engine.state.revision &&
      this.journey?.intercept(command)
    ) {
      this.emit(false);
      return {
        actionId: request.actionId,
        revision: this.engine.state.revision,
        status: "interrupted" as const,
        elapsedSeconds: 0,
        events: [],
        reason: this.notice,
        observation: structuredClone(this.observed()),
      };
    }
    const result = this.actAndPresent({ ...request, command });
    if (result.status !== "rejected") this.onChange?.();
    this.emit();
    return { ...result, observation: structuredClone(this.observed()) };
  }
  private actAndPresent(request: CommandRequest) {
    const { command } = request;
    const state = this.engine.state;
    if (Object.hasOwn(state.receipts, request.actionId)) return this.engine.act(request);
    const player = state.player;
    const held = heldObject(state);
    const previousProp = held?.sprite ?? (player.heldItem ? `icon:${player.heldItem}` : undefined);
    const previousPlant = this.toolTargetPlant(command);
    const previousBoat = player.boat;
    const previousItem = command.type === "remove" ? player.worn?.[command.slot] : player.heldItem;
    const door = command.type === "interact" && (command.action === "open" || command.action === "close")
      ? state.objects.find((o) => o.id === command.target && (o.kind === "door" || o.kind === "gate"))
      : undefined;
    const wasOpen = !!door?.open;
    const unset = !player.injury?.set;
    const pack = { ...player.inventory }, mark = this.characterSerial;
    const result = this.engine.act(request);
    this.animateCommand(command, result.status !== "rejected", previousProp, previousPlant);
    if (result.status === "completed") this.showGains(command, pack, mark);
    const audio = gameAudio();
    if (result.status === "rejected" && result.reason?.startsWith("Not with "))
      void audio?.sound(() => bodily.wince(voiceOf(player)), "wince", 0, 6000);
    if (result.status !== "completed" || !audio) return result;
    if (unset && player.injury?.set) void audio.sound(() => bodily.setBone(voiceOf(player)), "set-bone");
    const preyHits = command.type === "swing" ? this.engine.lastSwing?.creatures ?? [] :
      (command.type === "shoot" || command.type === "throw") && this.engine.lastThrow?.creature ? [this.engine.lastThrow.creature] : [];
    if (preyHits.some((hit) => {
      const animal = faunaProfile(hit.species);
      return hit.killed && animal && animal.category !== "domestic" && !animal.preyTags?.length &&
        !state.fauna?.find((g) => g.id === hit.group)?.owner;
    })) void audio.event("preyCaught");
    if (door && !!door.open !== wasOpen)
      void audio.event(door.open ? "door" : "doorClose");
    else if (this.engine.lastRoomSound) {
      const s = this.engine.lastRoomSound;
      if (s === "bird") void audio.call("warbler", 0, 0.85);
      else
        void audio.event(
          s === "switch" ? "switchClick"
            : s === "radio" ? "radioTune"
              : s === "fire" ? "warm"
                : s === "shutter" ? "shutter"
                  : s === "drink" ? "drink"
                    : s === "cat" ? "purr"
                      : "rest",
        );
    } else if (command.type === "interact" && command.action === "knock" &&
      state.objects.some(o => o.id === command.target && o.knocked === state.clock))
      void audio.event("knock");
    else if (command.type === "interact" && command.action === "launch" && !previousBoat && state.player.boat)
      void audio.event("boatLaunch");
    else if (command.type === "move" && previousBoat && !state.player.boat)
      void audio.event("boatLand");
    else if (command.type === "hold" || command.type === "wear" || command.type === "stow" || command.type === "remove") {
      const item = command.type === "hold" || command.type === "wear" ? command.item : previousItem;
      void audio.sound(() => handle(item
        ? materialOf(item, this.engine.item(item))
        : propMaterial(propDefs[held?.prop ?? ""])), "gear");
    }
    return result;
  }
  /** One key for both directions: climb what is in reach, or come back down. */
  climb(dx = 0, dy = 0) {
    const p = this.engine.state.player;
    if (p.perch || this.engine.onWall())
      return this.command({
        type: "interact",
        target: p.perch?.on ?? "wall",
        action: "descend",
        ...(dx || dy ? { dx, dy } : {}),
      });
    const target = this.engine.climbable();
    if (target)
      this.command({ type: "interact", target: target.id, action: "climb" });
  }
  nearbyPeople() {
    const e = this.engine, p = e.state.player.pos, people: Actor[] = [];
    const clock = this.displayClock();
    for (const a of e.state.actors) {
      if (a.kind !== "human" || a.dead || a.pos.space !== p.space) continue;
      const pos = e.actorTile(a, clock);
      if (!pos) continue;
      const dx = pos.x - p.x, dy = pos.y - p.y;
      if (dx * dx + dy * dy <= 10 * 10 && e.visible(pos))
        people.push(pos === a.pos ? a : { ...a, pos });
    }
    return people.sort((a, b) => distance(a.pos, p) - distance(b.pos, p));
  }
  nearestTrader(people = this.nearbyPeople()) {
    const p = this.engine.state.player.pos;
    return people.find((a) => distance(a.pos, p) <= 3 && a.trust >= 0 && this.engine.shopOf(a.id));
  }
  nearestSpeaker(people = this.nearbyPeople()) {
    const p = this.engine.state.player.pos;
    return people.find((a) => distance(a.pos, p) <= 2.5);
  }
  /** Nearest visible human in waving range (across the street, not right in
   * front of you where Talk applies), preferring someone roughly ahead. */
  waveTarget(people = this.nearbyPeople()) {
    const s = this.engine.state, p = s.player;
    const f = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ][p.direction];
    let target: Actor | undefined, best = Infinity;
    for (const a of people) {
      const d = distance(a.pos, p.pos);
      if (a.terror || d <= 1.6) continue;
      const ahead = ((a.pos.x - p.pos.x) * f[0] + (a.pos.y - p.pos.y) * f[1]) / d;
      const score = d - ahead * 2.5;
      if (score < best) { target = a; best = score; }
    }
    return target;
  }
  /** Two prop scans over everything the player can see. The UI asks on every
   * React render, which is every step; the answer only changes when the view
   * does. */
  private propCache?: {
    view: unknown;
    revision: number;
    value: ReturnType<Runtime["buildPropControls"]>;
  };
  propControls() {
    const revision = this.engine.state.revision;
    if (
      this.propCache?.view === this.cached &&
      this.propCache.revision === revision
    )
      return this.propCache.value;
    const value = this.buildPropControls();
    this.propCache = { view: this.cached, revision, value };
    return value;
  }
  private buildPropControls() {
    const s = this.engine.state,
      held = heldObject(s);
    const target = nearbyProp(
      s,
      (p) => this.engine.visible(p),
      (o) =>
        held
          ? !!propDefs[o.prop!]?.breakable && !o.broken
          : o.kind === "item" || (!!propDefs[o.prop!]?.portable && !o.broken),
    );
    const nearby = nearbyProp(
      s,
      (p) => this.engine.visible(p),
      (o) =>
        !!propDefs[o.prop!]?.drink ||
        !!propDefs[o.prop!]?.container ||
        (!!propDefs[o.prop!]?.fire && (s.player.inventory.meat ?? 0) > 0),
    );
    const context =
      nearby && propDefs[nearby.prop!]?.drink
        ? nearby
        : held && propDefs[held.prop!]?.container
          ? held
          : nearby;
    const tool = propDefs[held?.prop ?? ""]?.tool;
    const toolAction = tool ? TOOL_ACTIONS[tool] : undefined;
    let toolCommand:
      | { type: "interact"; target: string; action: ToolAction }
      | undefined;
    let toolProblem: string | undefined;
    let toolLabel: string | undefined;
    if (toolAction) {
      const p = s.player.pos;
      const facing = this.engine.facingCell();
      // A spade or scythe also works the cell underfoot; an axe needs a target
      // in front of it.
      const cells =
        toolAction === "chop" ? [facing] : [facing, { x: p.x, y: p.y }];
      for (const at of cells) {
        const target = Engine.tileTarget(at.x, at.y);
        const problem = this.engine.toolProblem(toolAction, target);
        toolProblem ??= problem;
        if (!problem) {
          toolProblem = undefined;
          toolCommand = { type: "interact", target, action: toolAction };
          toolLabel = this.toolLabel(toolAction, at);
          break;
        }
      }
    }
    const primary = target
      ? {
          type: "interact" as const,
          target: target.id,
          action: held ? ("strike" as const) : ("pickup" as const),
        }
      : undefined;
    const p = s.player.pos;
    const log = !held && !primary
      ? [this.engine.facingCell(), { x: p.x, y: p.y }].find((at) => this.engine.gatherable(at.x, at.y))
      : undefined;
    const gather = log
      ? { type: "interact" as const, target: Engine.tileTarget(log.x, log.y), action: "gather" as const }
      : undefined;
    const secondary = context
      ? {
          type: "interact" as const,
          target: context.id,
          action: propDefs[context.prop!]?.drink
            ? ("drink" as const)
            : propDefs[context.prop!]?.fire
              ? ("cook" as const)
              : ("look" as const),
        }
      : undefined;
    return {
      held,
      primary: toolCommand ?? primary ?? gather,
      secondary,
      // A tool with nothing in front of it still leaves the ordinary prop
      // actions; only when there is nothing else to do does the label explain
      // why the tool will not bite.
      primaryLabel: toolCommand
        ? toolLabel!
        : primary
          ? held ? `Strike ${target!.name.toLowerCase()}` : pickupLabel(s, target!, `Pick up ${target!.name.toLowerCase()}`)
          : gather
            ? "Gather the fallen log"
          : toolAction
            ? (toolProblem ?? "")
            : held
              ? `Swing ${held.name.toLowerCase()}`
              : "Move near a portable object",
      secondaryLabel: context
        ? propDefs[context.prop!]?.drink
          ? "Drink water"
          : propDefs[context.prop!]?.fire
            ? "Cook meat"
            : `Look inside ${context.name.toLowerCase()}`
        : undefined,
    };
  }
  private toolLabel(action: ToolAction, at: { x: number; y: number }) {
    if (action === "dig") return "Dig a furrow";
    if (action === "mine") {
      const rock = this.engine.world.decoration(at.x, at.y);
      const work = pickWork(rock?.sprite);
      return work === "clear"
        ? "Clear the broken rock"
        : work === "grub"
          ? "Grub out the stump"
          : `Break the ${plantName(rock?.sprite)}`;
    }
    const crop = this.engine.cropAt(at.x, at.y);
    if (action === "reap")
      return crop ? `Cut the ${crop.name.toLowerCase()}` : "Cut the growth";
    const plant = this.engine.world.decoration(at.x, at.y);
    const work = axeWork(plant?.sprite);
    return work === "buck"
      ? "Buck the fallen trunk"
      : work === "clear"
        ? "Clear the cut stems"
        : work === "split"
          ? `Split the ${plantName(plant?.sprite)}`
          : `Chop the ${plantName(plant?.sprite)}`;
  }
  private inSwingReach(a: Actor) {
    const s = this.engine.state,
      p = s.player,
      d = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ][p.direction],
      side = [-d[1], d[0]],
      dx = a.pos.x - p.pos.x,
      dy = a.pos.y - p.pos.y,
      fwd = dx * d[0] + dy * d[1],
      lat = dx * side[0] + dy * side[1],
      reach = weaponOf(heldObject(s)?.prop, p.heldItem ? this.engine.item(p.heldItem)?.hand : undefined).reach ?? 0;
    return reach ? fwd >= 1 && fwd <= reach && lat === 0 : fwd === 1 && Math.abs(lat) <= 1;
  }
  /** The one speaker the action key will reach: in range, and roughly in
   * front, so walking past someone does not hijack F. */
  facingSpeaker(people = this.nearbyPeople()) {
    const s = this.engine.state,
      p = s.player,
      d = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ][p.direction];
    const visible = people.filter((a) => distance(a.pos, p.pos) <= 2.5 &&
      (a.pos.x - p.pos.x) * d[0] + (a.pos.y - p.pos.y) * d[1] > 0);
    if (this.engine.fighting()) {
      const fighter = visible.find((a) => a.terror?.fight && s.clock <= a.terror.until && this.inSwingReach(a));
      if (fighter) return fighter;
    }
    return visible[0];
  }
  /** The building the player is facing, within a stride of its wall. Same
   * footprint test a click uses, so F picks what a click would. */
  facingPlace() {
    const p = this.engine.state.player;
    if (p.pos.space !== "outside") return undefined;
    const d = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ][p.direction];
    for (const step of [1, 2]) {
      const x = p.pos.x + d[0] * step,
        y = p.pos.y + d[1] * step;
      const place = this.engine.world.places.find(
        (b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h,
      );
      if (place) return place;
    }
    return undefined;
  }
  /** Open, knock at, or step through the door of the building in front of the
   * player. Undefined when there is no door within a stride, or when it will
   * not answer them at all. */
  doorVerb(): Verb | undefined {
    const p = this.engine.state.player;
    if (p.pos.space !== "outside") return undefined;
    const door = this.engine.doorNear(p.pos, p.direction);
    const place = door?.placeId
      ? this.engine.world.place(door.placeId)
      : undefined;
    if (!door || !place || roofless(place)) return undefined;
    const command = (action: "open" | "knock") =>
      ({ type: "interact", target: door.id, action }) as Verb["command"];
    if (this.engine.visitDoor({ type: "interact", target: place.id, action: "enter" }))
      return { kind: "door", label: this.engine.visitLabel(door), command: command("knock") };
    if (door.open)
      return {
        kind: "door",
        label: `${place.entranceLabel} ${place.name.toLowerCase()}`,
        command: { type: "interact", target: place.id, action: "enter" },
      };
    return this.engine.doorVerdict(place, "player") === "open"
      ? { kind: "door", label: "Open the door", command: command("open") }
      : {
          kind: "door",
          label: `Knock at ${place.name.toLowerCase()}`,
          command: command("knock"),
        };
  }
  /** What F and E do right now. Two slots, resolved in a fixed order so the
   * player can learn it, and labelled so they never have to guess. */
  /** The train the player could step aboard: a stopping train standing at the
   * platform they are on, on a map with somewhere else to go. */
  boardable() {
    const p = this.engine.state.player.pos;
    const setting = this.engine.world.pack.setting;
    if (!this.journey || p.space !== "outside" || !setting) return;
    const w = this.engine.world as SettlementWorld;
    const plan = w.planAt?.(Math.round(p.x), Math.round(p.y));
    const line = plan?.railway;
    const r = line?.station?.platform;
    if (!line || !r || p.x < r.x - 1 || p.y < r.y - 1 || p.x > r.x + r.w || p.y > r.y + r.h) return;
    const clock = this.displayClock();
    const runs = timetable(this.engine.state.manifest.seed, plan.site.id, setting, line);
    const train = trainsAt(line, runs, clock).find((t) => t.standing);
    if (!train) return;
    const departs = Math.floor(clock / DAY) * DAY + train.run.at + train.run.dwell;
    const m = Math.round(((departs % DAY) + DAY) % DAY / 60);
    return { departs, label: `${Math.floor(m / 60) % 24}.${String(m % 60).padStart(2, "0")}` };
  }
  fieldVerb(aim?: { x: number; y: number }): Verb | undefined {
    const e = this.engine, p = e.state.player;
    if (p.pos.space !== "outside" || p.perch || p.afloat || e.fighting()) return;
    const verb = (action: NonNullable<Verb["command"]>["action"], target: string, label: string): Verb =>
      ({ kind: "use", label, command: { type: "interact", target, action } });
    if (p.guidingPlough) return aim ? undefined : verb("guide-plough", p.guidingPlough, "Hand back the handles");
    const driver = e.state.actors.find(a => {
      if (!a.mount || a.mount.place !== 0) return false;
      const v = e.world.vehicle?.(a.mount.vehicle);
      if (!v?.team) return false;
      const at = a.plough ? v.path[a.plough.step] : vehicleAt(v, e.cartClock(v.id, e.state.clock));
      return Math.hypot(at.x - p.pos.x, at.y - p.pos.y) <= 2.5 && (!aim || Math.round(at.x) === aim.x && Math.round(at.y) === aim.y);
    });
    if (driver && !p.held && !p.heldItem) {
      const choices = e.inspect(driver.id)?.affordances;
      const actions = p.drivingCart ? ["load-cart", "unload-cart", "halt-cart", "walk-on"] : ["guide-plough", "take-reins"];
      const offer = actions.map(action => choices?.find(o => o.enabled && o.command.type === "interact" && o.command.action === action)).find(Boolean);
      if (offer?.command.type === "interact") return verb(offer.command.action, driver.id, offer.label);
    }
    if (p.drivingCart || p.heldItem || (p.held && e.heldTool() !== "scythe")) return;
    const ahead = e.facingCell();
    const cells = aim ? [aim] : [ahead, p.pos, { x: p.pos.x - 1, y: p.pos.y }, { x: p.pos.x + 1, y: p.pos.y },
      { x: p.pos.x, y: p.pos.y - 1 }, { x: p.pos.x, y: p.pos.y + 1 }];
    for (const q of cells) {
      if (Math.hypot(p.pos.x - q.x, p.pos.y - q.y) > 1.5) continue;
      const key = q.x + "," + q.y;
      if (!p.held && e.state.tiles?.[key]?.puddled) {
        const target = `decor-${q.x}-${q.y}`;
        if (e.inspect(target)?.affordances.some(a => a.enabled && a.command.type === "interact" && a.command.action === "sow-strip"))
          return verb("sow-strip", target, "Plant rice seedlings");
      }
      const field = e.world.topography?.(q.x, q.y)?.field;
      if (field?.stage !== "ripe") continue;
      const target = `crop-${q.x}-${q.y}`, crop = e.inspect(target);
      if (!crop || crop.claim === "owned" || !crop.affordances.some(a => a.enabled && a.command.type === "interact" && a.command.action === "harvest")) continue;
      if (p.held) {
        const tile = Engine.tileTarget(q.x, q.y);
        if (!e.toolProblem("reap", tile)) return verb("reap", tile, `Reap ${crop.name.toLowerCase()}`);
      } else return verb("harvest", target, `Gather ${crop.name.toLowerCase()}`);
    }
  }
  verbs(nearby?: Actor[]): { primary?: Verb; alternate?: Verb } {
    const c = this.propControls();
    const p = this.engine.state.player;
    if (p.riding?.cycle) {
      const { motor, pulled } = CYCLE_SPECS[p.riding.cycle.look.kind];
      const pump = this.rideGait === 0 && !p.riding.cycle.tuned ? this.engine.nearbyHorseFixture("bike-pump") : undefined;
      return {
        primary: pump
          ? { kind: "use", label: motor ? "Oil and tighten it" : "Pump the tyres", command: { type: "interact", action: "cycle-service", target: pump.id } }
          : { kind: "use", label: motor ? "Sound the horn" : "Ring the bell", command: { type: "interact", action: "ring-bell", target: "mount" } },
        alternate: {
          kind: "use",
          label: pulled ? "Set it down" : this.engine.nearbyHorseFixture("bike-rack") ? "Lock up & get off" : "Get off",
          command: { type: "interact", action: "dismount-animal", target: "mount" },
        },
      };
    }
    if (p.riding) {
      const mount = p.riding;
      const now = performance.now();
      const label = mountLabel(mount);
      if (mount.bucking) {
        return {
          primary: {
            kind: "use",
            label: `Hold on! (${mount.bucking.holds}/${mount.bucking.needed})`,
            command: { type: "interact", action: "calm-mount", target: "mount" },
          },
          alternate: {
            kind: "use",
            label: "Bail off",
            command: { type: "interact", action: "dismount-animal", target: "mount" },
          },
        };
      }
      const moving = now < this.rideMovingUntil || this.rideGait >= 2;
      const stubborn = !!(mount.stubbornUntil && this.engine.state.clock < mount.stubbornUntil);
      const sweet = this.inSpurSweetSpot(now);
      const trough = !moving && !stubborn ? this.engine.nearbyHorseFixture("trough") : undefined;
      const manger = !moving && !stubborn && !trough ? this.engine.nearbyHorseFixture("manger") : undefined;
      const keeper = !moving && !stubborn && !trough && !manger ? this.engine.nearbyStablekeeper() : undefined;
      const treat = !moving && !stubborn && !trough && !manger && !keeper ? this.engine.mountTreatAvailable() : undefined;
      const post = this.engine.nearbyHorseFixture("hitching-post");
      const primary: Verb =
        moving || stubborn
          ? {
              kind: "use",
              label: sweet ? "Spur! ★" : stubborn ? "Spur onward" : "Spur",
              command: { type: "interact", action: "spur-mount", target: "mount" },
            }
          : trough
            ? {
                kind: "use",
                label: `Water ${label}`,
                command: { type: "interact", action: "feed-mount", target: trough.id },
              }
            : manger
              ? {
                  kind: "use",
                  label: `Feed at manger`,
                  command: { type: "interact", action: "feed-mount", target: manger.id },
                }
              : keeper
                ? {
                    kind: "use",
                    label: /farrier|shoe/i.test(keeper.role) ? `Shoe ${label}` : `Groom ${label}`,
                    command: { type: "interact", action: "stable-service", target: "groom" },
                  }
                : treat
                  ? {
                      kind: "use",
                      label: `Feed ${(this.engine.item(treat)?.name ?? treat).toLowerCase()}`,
                      command: { type: "interact", action: "feed-mount", target: "mount" },
                    }
                  : {
                      kind: "use",
                      label: `Pat ${label}`,
                      command: { type: "interact", action: "calm-mount", target: "mount" },
                    };
      return {
        primary,
        alternate: {
          kind: "use",
          label: post ? "Hitch & Dismount" : "Dismount",
          command: { type: "interact", action: "dismount-animal", target: "mount" },
        },
      };
    }
    const truck = p.drivingVehicle
      ? this.engine.state.objects.find((o) => o.id === p.drivingVehicle)
      : this.engine.state.objects.find((o) => (o.motor ? this.engine.vehicleCab(o) : o.car && this.engine.carDoor(o) && this.engine.carBreaker(o) !== null));
    if (truck)
      return {
        primary: {
          kind: "use",
          label: truck.car
            ? p.drivingVehicle ? (this.engine.carPump(truck) && this.engine.fuelPrice(truck) ? `Fill up (${this.engine.fuelPrice(truck)})` : "Sound the horn") : this.engine.carBreaker(truck) ? "Smash the window" : `${truck.car.yours || truck.car.hot ? "Drive" : "Take"} the ${truck.name.toLowerCase()}`
            : p.drivingVehicle ? "Park and step out" : truck.motor!.taken ? "Drive the truck" : "Take the truck",
          command: p.drivingVehicle && truck.car
            ? { type: "interact", action: this.engine.carPump(truck) && this.engine.fuelPrice(truck) ? "car-fuel" : "car-horn", target: truck.id }
            : { type: "interact", action: p.drivingVehicle ? "leave-vehicle" : "drive-vehicle", target: truck.id },
        },
        ...(p.drivingVehicle && truck.car ? { alternate: { kind: "use" as const, label: "Park and get out", command: { type: "interact" as const, action: "leave-vehicle" as const, target: truck.id } } } : {}),
      };
    const held = c.held;
    const def = propDefs[held?.prop ?? ""];
    // An inventory item taken in hand stands in for a carried prop.
    const item = !held && p.heldItem ? this.engine.item(p.heldItem) : undefined;
    const hands = held
      ? {
          name: held.name,
          swingable: !!(def?.strike || def?.tool),
          attack: def?.attack,
        }
      : item
        ? {
            name: item.name,
            swingable: !!item.hand?.strike,
            attack:
              item.id === "torch"
                ? "brand"
                : item.hand?.edge
                  ? "slice"
                  : undefined,
          }
        : undefined;
    const people = nearby ?? this.nearbyPeople();
    const speaker = this.facingSpeaker(people);
    const fighting = this.engine.fighting();
    const other = speaker ? undefined : this.nearestSpeaker(people);
    const place = this.facingPlace();
    const door = this.doorVerb();
    const descend = !p.afloat && (!!p.perch || this.engine.onWall());
    const climbTarget = descend || p.afloat ? undefined : this.engine.climbable();
    const use = descend || p.afloat || held || item ? undefined : this.engine.usable();
    const climb: Verb | undefined =
      descend || climbTarget
        ? {
            kind: "climb",
            label: descend
              ? `Climb down from ${p.perch?.label ?? "the wall"}`
              : `Climb ${climbTarget!.label.toLowerCase()}`,
            over: descend ? p.id : climbTarget!.roof ? Engine.tileTarget(climbTarget!.at.x, climbTarget!.at.y) : climbTarget!.id,
          }
        : undefined;
    let primary: Verb | undefined;
    const nearbyWork = this.engine.workHere();
    const here = held || item ? (nearbyWork?.command.action === "fieldwork" || nearbyWork?.command.action === "gather-work" || nearbyWork?.command.action === "host") && !held ? nearbyWork : undefined : nearbyWork;
    const work = here ? { ...here, enabled: true } : held || item ? undefined : this.engine.state.objects
      .filter((o) => distance(o.pos, p.pos) < 1.6)
      .flatMap((o) => this.engine.inspect(o.id)?.affordances ?? [])
      .find((a) => a.command.type === "interact" && a.command.action === "work");
    const launch = held || item || p.afloat ? undefined : this.engine.state.objects
      .filter((o) => o.owner === "player" && distance(o.pos, p.pos) < 6)
      .flatMap((o) => this.engine.inspect(o.id)?.affordances ?? [])
      .find((a) => a.enabled && a.command.type === "interact" && a.command.action === "launch");
    const tiller=!held && !p.mount && !p.drivingCart && this.engine.state.objects
      .filter(o=>o.vessel && distance(o.pos,p.pos)<=12)
      .flatMap(o=>this.engine.inspect(o.id)?.affordances??[])
      .filter(a=>a.enabled && a.command.type==="interact" && (a.command.action==="launch" || a.command.action==="unload"))
      .sort((a,b)=>Number(b.command.type==="interact" && b.command.action==="unload")-Number(a.command.type==="interact" && a.command.action==="unload"))[0];
    const train = this.boardable();
    const facing = this.engine.facingCell();
    const fixture = !fighting && !descend && !p.afloat && this.engine.state.objects.find(o =>
      o.pos.space===p.pos.space && o.pos.x===facing.x && o.pos.y===facing.y && (o.kind==="gate" || o.prop==="ferryTicketBooth" || o.freight?.boxes || o.lighterage || o.prop==="clothCounter" || o.id===p.deliveryLoad));
    const burn = {
      type: "interact" as const,
      target: Engine.tileTarget(facing.x, facing.y),
      action: "burn" as const,
    };
    const buildCamp = {
      type: "interact" as const,
      target: Engine.tileTarget(facing.x, facing.y),
      action: "light" as const,
    };
    const cookFire = {
      type: "interact" as const,
      target: Engine.tileTarget(facing.x, facing.y),
      action: "cook" as const,
    };
    const light = [
      ...this.engine.state.objects
        .filter((o) => isFlameSource(o, this.engine.state.clock) && distance(o.pos, p.pos) <= 1.5)
        .map((o) => ({ type: "interact" as const, target: o.id, action: "light" as const })),
      ...(this.engine.state.fires ?? [])
        .filter((f) => (f.space ?? "outside") === p.pos.space && Math.max(Math.abs(f.x - p.pos.x), Math.abs(f.y - p.pos.y)) <= 1)
        .map((f) => ({ type: "interact" as const, target: Engine.tileTarget(f.x, f.y), action: "light" as const })),
      buildCamp,
    ].find((command) => !this.engine.validate(command));
    const douse = { ...burn, action: "douse" as const };
    const fill = p.held && [
      { ...burn, action: "fill" as const },
      ...this.engine.state.objects
        .filter((o) => propDefs[o.prop ?? ""]?.drink && distance(o.pos, p.pos) <= 1.5)
        .map((o) => ({ type: "interact" as const, target: o.id, action: "fill" as const })),
    ].find((command) => !this.engine.validate(command));
    const hive = this.engine.hiveInReach();
    const farm = this.fieldVerb();
    if (!this.engine.validate(douse))
      primary = { kind: "strike", label: "Douse the fire", command: douse };
    else if (hive)
      primary = { kind: "pickup", label: "Take the honeycomb", command: { type: "interact", target: hive, action: "rob" } };
    else if ((this.engine.holdingFlame() || p.heldItem === "flint") && !this.engine.validate(burn))
      primary = { kind: "strike", label: this.engine.holdingFlame() ? "Set it alight" : "Strike fire with flint", command: burn };
    else if (item?.id === "bow")
      primary = { kind: "shoot", label: (p.inventory.arrow ?? 0) > 0 ? "Draw bow" : "No arrows" };
    else if (item && launchers[item.id])
      primary = { kind: "shoot", label: this.engine.ammo() ? { crossbow: "Aim crossbow", musket: "Aim gun", pistol: "Aim pistol", rifle: "Aim rifle", blowgun: "Raise blowgun" }[item.id]! : `No ${this.engine.items[launchers[item.id].ammo].name.toLowerCase()}` };
    else if (item?.id === "hawk")
      primary = { kind: "shoot", label: "Cast off the hawk" };
    else if (item?.id === "snare")
      primary = { kind: "strike", label: "Set a snare", command: { type: "interact", target: Engine.tileTarget(facing.x, facing.y), action: "snare" } };
    else if (item?.id === "sling")
      primary = { kind: "shoot", label: this.engine.ammo() ? "Whirl sling" : "No stones" };
    else if (fixture && fixture.kind==="gate")
      primary = { kind:"door", label:fixture.open ? "Close gate" : "Open gate", command:{type:"interact",target:fixture.id,action:fixture.open ? "close" : "open"} };
    else if (fixture && (fixture.freight?.boxes || fixture.lighterage || fixture.prop==="clothCounter" || p.deliveryLoad===fixture.id)) {
      const job=this.engine.inspect(fixture.id)?.affordances.find(a=>a.command.type==="interact" && a.command.action==="unload");
      if(job?.enabled && job.command.type==="interact") primary={kind:"use",label:job.label,command:job.command};
    }
    else if (fixture && fixture.prop==="ferryTicketBooth") {
      const act=propDefs[fixture.prop].act!, setting=this.engine.world.pack.setting;
      const price=setting ? amountIn(setting,act.price!,true) : "one coin";
      primary={kind:"use",label:act.verb+" · "+price,command:{type:"interact",target:fixture.id,action:"attend"}};
    }
    else if (tiller && tiller.command.type==="interact" && !(here && !p.afloat && p.origin?.livelihood==="porter"))primary={kind:"use",label:tiller.label,command:tiller.command};
    else if (train) primary = { kind: "board", label: `Board the ${train.label} train` };
    // At the day's place F does the day's work; whoever is there is still on Enter.
    else if (here?.command.action === "fieldwork" || here?.command.action === "gather-work" || here?.command.action === "host") primary = {kind:"use", label:here.label, command:here.command};
    else if (this.engine.state.workday?.field && !held && this.engine.workPlan()?.field?.here)
      primary = {kind:"use", label:"Walk to the next patch"};
    else if (farm) primary = farm;
    else if (here) primary = { kind: "work", label: here.label, command: here.command };
    else if (launch?.command.type === "interact") primary = { kind: "use", label: launch.label, command: launch.command };
    else if (
      speaker &&
      !(
        fighting &&
        ((speaker.terror && speaker.terror.until >= this.engine.state.clock) ||
          (speaker.defends && speaker.defends.until >= this.engine.state.clock))
      )
    )
      primary = {
        kind: "talk",
        label: `Talk to ${speaker.name}`,
        actor: speaker.id,
      };
    else if (work?.command.type === "interact" && work.enabled)
      // Without the stage, so the button keeps its identity through a held run.
      primary = { kind: "work", label: work.label.split(":")[0], command: work.command };
    else if (
      c.primary &&
      ["chop", "dig", "reap", "mine"].includes(c.primary.action)
    )
      primary = { kind: "strike", label: c.primaryLabel, command: c.primary };
    else if (hands?.swingable)
      // A tool is never thrown. Swinging at nothing is the answer, so the
      // player learns the arc before they learn what it bites.
      primary = {
        kind: "strike",
        label:
          held && c.primary?.action === "strike"
            ? hands.attack === "thrust"
              ? c.primaryLabel.replace(/^Strike /, "Thrust at ")
              : c.primaryLabel
            : hands.attack === "thrust"
              ? `Thrust ${hands.name.toLowerCase()}`
              : hands.attack === "rake"
                ? `Rake with the ${hands.name.toLowerCase()}`
                : hands.attack === "hook" || hands.attack === "slice"
                  ? `${item?.id === "tool" ? "Thrust" : "Slash"} with ${hands.name.toLowerCase()}`
                  : hands.attack === "brand"
                    ? `Brand with ${hands.name.toLowerCase()}`
                    : `Swing ${hands.name.toLowerCase()}`,
      };
    else if (speaker && !held && !item && speaker.terror?.fight && this.engine.state.clock <= speaker.terror.until && this.inSwingReach(speaker))
      primary = { kind: "strike", label: `Hit ${speaker.name}` };
    else if (held)
      primary = { kind: "throw", label: `Throw ${held.name.toLowerCase()}` };
    else if (item)
      primary = { kind: "drop", label: `Put ${item.name.toLowerCase()} away` };
    else if (door) primary = door;
    else if (place)
      primary = {
        kind: "inspect",
        label: `Look at ${place.name}`,
        actor: place.id,
      };
    else if (
      !fighting &&
      (use?.use === "sit" || use?.use === "attend") &&
      p.seated?.on !== use.id &&
      propDefs[this.engine.state.objects.find((o) => o.id === use.id)?.prop ?? ""]?.portable
    )
      primary = {
        kind: "use",
        label: use.label,
        command: { type: "interact", target: use.id, action: "use-prop" },
      };
    else if (fighting) primary = { kind: "strike", label: "Take a swing" };
    else {
      const waver = this.waveTarget(people);
      primary = {
        kind: "wave",
        label: waver ? `Wave to ${waver.name.split(" ")[0]}` : "Wave",
        actor: waver?.id,
      };
    }
    const ahead = this.engine.facingCell();
    const pickup: Verb | undefined =
      !held && !item && (c.primary?.action === "pickup" || c.primary?.action === "gather")
        ? { kind: "pickup", label: c.primaryLabel, command: c.primary }
        : !held &&
            !item &&
            !this.engine.heaveProblem(Engine.tileTarget(ahead.x, ahead.y))
          ? {
              kind: "pickup",
              label: "Lift the rock",
              command: {
                type: "interact",
                target: Engine.tileTarget(ahead.x, ahead.y),
                action: "heave",
              },
            }
          : undefined;
    let alternate: Verb | undefined;
    // Something in hand and somebody in front of you: handing it over is what
    // the second slot is for, ahead of any scenery.
    // A fire and raw meat: cooking comes before putting the stick down.
    const below = this.engine.complexVerb();
    const ship = below ? undefined : this.engine.shipVerb();
    const lift = this.engine.towerLift();
    const worship = !fighting && !descend && !held && this.engine.worshipAction();
    if (fighting) alternate = { kind: "guard", label: "Guard" };
    else if (lift) alternate = { kind: "lift", label: lift.tower.style.lift.name === "Stairs" ? "Take the stairs" : "Take the lift" };
    else if (below)
      alternate = { kind: "climb", label: below.label, command: { type: "interact", target: below.target, action: "complex" } };
    else if (ship)
      alternate = { kind: "climb", label: ship.label, command: { type: "interact", target: ship.target, action: "ship" } };
    else if (worship) alternate = {kind:"use",label:worship.label,command:worship.command};
    else if (fill) alternate = { kind: "look", label: "Fill the pail", command: fill };
    else if (light)
      alternate = {
        kind: "look",
        label:
          light === buildCamp
            ? "Build a campfire"
            : held && !/stick|branch/.test(held.prop ?? "")
              ? `Light ${held.name.toLowerCase()} in the fire`
              : "Light the stick in the fire",
        command: light,
      };
    else if (!this.engine.validate(cookFire))
      alternate = { kind: "look", label: "Roast meat over the flames", command: cookFire };
    else if (c.secondary?.action === "cook")
      alternate = {
        kind: "look",
        label: c.secondaryLabel!,
        command: c.secondary,
      };
    else if (item && speaker)
      alternate = {
        kind: "give",
        label: `Give ${item.name.toLowerCase()} to ${speaker.name}`,
        actor: speaker.id,
      };
    // E lifts or climbs; operating a fixed machine/craft station beats picking up a loose basket beside it.
    else if (use && "station" in use && use.station)
      alternate = { kind: "use", label: use.label, command: { type: "interact", target: use.id, action: "use-prop" } };
    else if (pickup) alternate = pickup;
    else if (use) alternate = { kind: "use", label: use.label, command: { type: "interact", target: use.id, action: "use-prop" } };
    else if (climb) alternate = climb;
    else if (held)
      alternate = {
        kind: "drop",
        label: `Put down ${held.name.toLowerCase()}`,
        command: { type: "interact", target: held.id, action: "drop" },
      };
    else if (item)
      // Away is the pocket; down is the ground, where anyone can take it.
      alternate = {
        kind: "set-down",
        label: `Set ${item.name.toLowerCase()} down`,
      };
    else if (c.secondary)
      alternate = {
        kind: c.secondary.action === "drink" ? "drink" : "look",
        label: c.secondaryLabel!,
        command: c.secondary,
      };
    else if (other)
      alternate = {
        kind: "talk",
        label: `Talk to ${other.name}`,
        actor: other.id,
      };
    const mountable = !fighting && !descend && !p.afloat ? this.engine.mountableNear() : undefined;
    const mountVerb: Verb | undefined =
      mountable && !mountable.blocked
        ? {
            kind: "use",
            label: `Mount ${mountable.label}`,
            command: { type: "interact", action: "mount-animal", target: mountable.target },
          }
        : undefined;
    const cycle = !mountVerb && !fighting && !descend && !p.afloat ? this.engine.cycleNear() : undefined;
    if (cycle) {
      const price = cycle.price && cycle.theirs && this.engine.world.pack.setting ? amountIn(this.engine.world.pack.setting, cycle.price, true) : cycle.price ? `${cycle.price} coin` : undefined;
      const ride: Verb = { kind: "use", label: cycle.down ? `Pick up ${cycle.label}` : `${cycle.borne ? "Carry" : cycle.pulled ? "Pull" : "Ride"} ${cycle.label}`, command: { type: "interact", action: "mount-cycle", target: cycle.target } };
      if (price) alternate = { kind: "use", label: `Buy ${cycle.label} (${price})`, command: { type: "interact", action: "buy-cycle", target: cycle.target } };
      if (primary?.kind === "strike" && !primary.command) primary = ride;
      // A machine at your elbow is more likely wanted than the roof behind it.
      else if (!price && (!alternate || alternate.kind === "talk" || alternate.kind === "look" || alternate.kind === "climb")) alternate = ride;
    }
    if (mountVerb && (!alternate || alternate.kind === "talk" || alternate.kind === "look" || alternate.kind === "set-down" || alternate.kind === "pickup")) alternate = mountVerb;
    const stablekeeper = !mountVerb && !fighting && !descend && !p.afloat && p.pos.space === "outside" ? this.engine.nearbyStablekeeper() : undefined;
    if (
      stablekeeper &&
      (!alternate || alternate.kind === "talk" || alternate.kind === "look" || alternate.kind === "set-down" || alternate.kind === "pickup") &&
      !this.engine.validate({ type: "interact", action: "stable-service", target: "hire" })
    ) {
      alternate = {
        kind: "use",
        label: "Hire a mount",
        command: { type: "interact", action: "stable-service", target: "hire" },
      };
    }
    if (worship && worship.kind === "leave" && !item && primary?.kind === "strike" && !primary.command) primary = undefined;
    return { primary, alternate };
  }
  /** Runs a slot and hands the verb back. Talk is returned unrun: the
   * dialogue panel is React's, not the engine's. */
  runVerb(slot: "primary" | "alternate"): Verb | undefined {
    if (this.workInProgress) return;
    const verb = this.verbs()[slot];
    if (!verb) {
      this.notice =
        slot === "primary"
          ? "Nothing to reach here."
          : "No second action here.";
      this.emit();
      return undefined;
    }
    this.stop(false);
    if (verb.kind === "use" && !verb.command && this.engine.state.workday?.field) {
      this.setOff({kind:"workday",workPass:this.engine.state.workday.field.id,single:true});
      this.emit(false);
      return verb;
    }
    if (verb.command?.type === "interact" && verb.command.action === "spur-mount") {
      this.spurMount();
      return verb;
    }
    if (verb.kind === "talk") return verb;
    if (verb.kind === "lift") {
      const lift = this.engine.towerLift();
      const problem = lift && this.engine.validate({ type: "interact", action: "lift", target: String(lift.n ? 0 : 1) });
      if (problem) {
        this.notice = problem;
        this.emit();
        return undefined;
      }
      return verb;
    }
    if (verb.kind === "wave") {
      this.flushAmbient();
      this.engine.wave(verb.actor);
      this.characterAction = {
        serial: ++this.characterSerial,
        pose: "wave",
        at: performance.now(),
      };
      this.emit();
      return verb;
    }
    if (verb.kind === "guard") {
      this.engine.guard();
      this.emit();
      return verb;
    }
    if (verb.kind === "board") {
      const train = this.boardable();
      this.rail = train;
      return train ? verb : undefined;
    }
    if (verb.kind === "inspect") {
      this.select(verb.actor);
      return verb;
    }
    if (verb.kind === "climb" && !verb.command) {
      this.climb();
      return verb;
    }
    if (verb.kind === "throw") {
      const at = this.engine.facingCell(),
        p = this.engine.state.player.pos;
      this.throwHeld(at.x - p.x, at.y - p.y, this.running);
      return verb;
    }
    if (verb.kind === "shoot") {
      const at = this.engine.facingCell(), p = this.engine.state.player.pos;
      const range = this.engine.bowRange();
      this.shootBow({ x: p.x + (at.x - p.x) * range, y: p.y + (at.y - p.y) * range });
      return verb;
    }
    if (verb.command) {
      if (verb.kind !== "work" && verb.kind !== "use") this.selected = verb.command.target;
      this.command(verb.command);
      return verb;
    }
    if (verb.kind === "drop") {
      this.command({ type: "stow" });
      return verb;
    }
    if (verb.kind === "set-down") {
      this.command({ type: "drop" });
      return verb;
    }
    if (verb.kind === "give") {
      const item = this.engine.state.player.heldItem;
      if (item) this.command({ type: "give", target: verb.actor!, item });
      return verb;
    }
    this.command({ type: "swing" });
    return verb;
  }
  /** A pose for the player that no command asked for: a flinch, say. */
  /** The UI's night scene: shown before a night's sleep with a baby to settle; it calls `go` when done. */
  onBedtime?: (go: () => void) => void;
  private bedtime(command: PlayerCommand) {
    const s = this.engine.state, b = s.baby;
    if (!this.onBedtime || b?.with !== "player" || s.player.dead) return false;
    const night = command.type === "sleep" ? command.seconds >= 5 * 3600 : command.type === "interact" && command.action === "sleep";
    const hour = Math.floor(s.clock / 3600) % 24;
    if (!night || (hour >= 4 && hour < 18) || b.night?.day === Math.floor(s.clock / 86400)) return false;
    if (this.engine.validate(command)) return false;
    this.onBedtime(() => this.command(command));
    return true;
  }
  /** The baby's key: does what is needed and plays the body's part of it. */
  tend() {
    const t = this.engine.tendNow();
    if (!t) return;
    this.command({ type: "tend" });
    this.playPose(t.kind === "give" ? "pay" : t.kind === "take" ? "receive" : "sway");
    return t;
  }
  playPose(pose: CharacterPose) {
    const action = this.characterAction;
    if (pose === "startle" && action && this.toolEffect?.pose === action.pose &&
        this.toolEffect.serial === action.serial + 1 && performance.now() - action.at < poseTiming(action.pose) * 4) return;
    this.characterAction = {
      serial: ++this.characterSerial,
      pose,
      at: performance.now(),
    };
  }
  /** F held after a swing: the wind-up for a wide one. `half` and `full` are
   * the milliseconds at which it becomes a half circle and a whole one. */
  charge?: { at: number; half: number; full: number };
  beginCharge() {
    if (this.replay) return;
    this.chargeSwung = false;
    const quick = this.engine.knows("quick-windup") ? 0.75 : 1;
    this.charge = {
      at: performance.now(),
      half: 550 * quick,
      full: 1100 * quick,
    };
  }
  /** When F went down at a work station; each WORK_STAGE_MS held is a stage. */
  workHold?: number;
  /** A marked destination, or "work" to follow the day's work from stage to
   * stage. Drawn on the minimap and, when in view, in the world. */
  guide?: (Position & { label?: string }) | "work";
  setGuide(guide: (Position & { label?: string }) | "work" | undefined) {
    this.guide = guide;
    this.emit(false);
  }
  /** Where the guide points now, and what to call it. A fixed point clears
   * once reached; the work guide once the day's work is done. */
  guideTarget(): { pos: Position; label?: string; work?: boolean } | undefined {
    const g = this.guide;
    const p = this.engine.state.player.pos;
    if (!g) return;
    if (g !== "work") {
      if (g.space === p.space && Math.hypot(p.x - g.x, p.y - g.y) < 3) this.guide = undefined;
      return this.guide && { pos: g, label: g.label };
    }
    const plan = this.engine.workPlan();
    const station = plan?.station;
    const garden = plan && plan.done >= plan.stages.length && plan.side && !plan.side.done ? plan.side : undefined;
    if (garden && !plan?.field) return p.space === "outside" ? { pos: garden.pos, label: "Your garden", work: true } : undefined;
    if (!plan || !plan.field && plan.done >= plan.stages.length) {
      this.guide = undefined;
      return;
    }
    let pos = station?.pos.space === p.space ? station.pos : plan.door;
    if (pos && pos.space !== p.space && pos.space !== "outside") {
      const here = parseFloor(p.space), dest = parseFloor(pos.space);
      if (p.space !== "outside" && here.place === dest.place) {
        const room = this.engine.interiorOf(p.space), elev = room?.props.find((q) => q.kind === "elevator");
        const tower = this.engine.towerOf(here.place);
        if (elev && tower) {
          const verb = tower.style.lift.name === "Stairs" ? "Take the stairs" : "Take the lift";
          const label = floorName(dest.n, tower.floors[dest.n]?.kind === "home" ? "the ground floor" : undefined);
          return { pos: { x: elev.x + 1, y: elev.y + 2, space: p.space }, label: `${verb} to ${label}`, work: true };
        }
      }
      const entrance = this.engine.placeOf(pos.space)?.entrance;
      pos = entrance ? { ...entrance, space: "outside" } : undefined;
    }
    return pos && { pos, label: plan.field?.words?.verb ?? plan.where, work: true };
  }
  releaseCharge() {
    if (this.workHold !== undefined) {
      this.workHold = undefined;
      if (!this.workInProgress) this.emit(false);
    }
    const c = this.charge;
    this.charge = undefined;
    if (!c) return;
    const held = performance.now() - c.at;
    const power = held >= c.full ? 2 : held >= c.half ? 1 : 0;
    // A press that found nothing to hit held its swing back for this.
    if (power) this.command({ type: "swing", power });
    else if (!this.chargeSwung) this.command({ type: "swing" });
  }
  /** A touch screen has no F to hold: one tap works stage after stage, the next stops. */
  toggleWork() {
    if (this.workHold !== undefined) this.releaseCharge();
    else this.pressSwing();
  }
  /** X is held and a throw is being aimed. Set by the scene. */
  aiming = false;
  /** Set when the press that began the wind-up already swung. */
  chargeSwung = false;
  /** F: swing at once if there is anything to hit. With nothing in reach the
   * swing waits for the release, so a wind-up does not start with a flail
   * that sends the game running before the wide one lands. */
  pressSwing(): Verb | undefined {
    if (this.workInProgress) return;
    if (!this.replay && this.armPlunge()) return undefined;
    const verb = this.verbs().primary;
    if (verb?.kind === "work" && this.openFishing()) return verb;
    if (verb?.kind === "work") {
      this.stop(false);
      const target = verb.command?.type === "interact" ? verb.command.target : undefined;
      this.heldWorkPose = this.poseAtWork(this.engine.state.objects.find(o => o.id === target));
      this.workHold = performance.now();
      this.emit();
      return verb;
    }
    if (verb?.kind !== "strike" || verb.command) return this.runVerb("primary");
    const now = this.engine.swingFinds();
    if (now) this.runVerb("primary");
    this.beginCharge();
    this.chargeSwung = now;
    if (!now) {
      this.stop(false);
      this.characterAction = {
        serial: ++this.characterSerial,
        pose: this.swingPose(),
        at: performance.now(),
      };
      this.emit();
    }
    return verb;
  }
  /** Dev panel hooks. Outside the command log, so a replay will not have them. */
  devSpawnFauna(species: string, count: number, tier?: FaunaTier) {
    this.flushAmbient();
    const added = this.engine.devSpawnFauna(species, count, tier);
    this.emit();
    return added;
  }
  devClearFauna() {
    this.engine.devClearFauna();
    this.emit();
  }
  devHeal() {
    this.engine.state.player.health = 100;
    delete this.engine.state.player.injury;
    delete this.engine.state.player.dead;
    this.engine.state.revision++;
    this.emit();
  }
  devArm(prop?: string) {
    // "item:pebble": a pocketful of something to throw, one in the hand.
    if (prop?.startsWith("item:")) {
      const item = prop.slice(5);
      this.engine.devArm();
      const bag = this.engine.state.player.inventory;
      bag[item] = (bag[item] ?? 0) + (item === "bow" || item === "sling" ? 1 : 10);
      if (item === "bow") bag.arrow = (bag.arrow ?? 0) + 20;
      if (item === "sling") bag.pebble = (bag.pebble ?? 0) + 20;
      this.command({ type: "hold", item });
      return;
    }
    this.engine.devArm(prop);
    this.emit();
  }
  propAction(key: "KeyE" | "KeyF") {
    return this.runVerb(key === "KeyF" ? "primary" : "alternate");
  }
  /** Turns to a blocked step without taking it, so F and E act that way. */
  face(dx: number, dy: number) {
    if (this.workInProgress) return;
    const p = this.engine.state.player;
    if (p.perch || (!dx && !dy)) return;
    const direction = dx === 0 ? (dy < 0 ? 0 : 2) : dx > 0 ? 1 : 3;
    if (p.direction === direction) return;
    p.direction = direction;
    this.emit(false);
  }
  /** The way a driven car should face after its next step; the scene sets it before each one. */
  driveHeading?: number;
  move(dx: number, dy: number, traverse = false, run = false) {
    this.stop(false);
    const player = this.engine.state.player;
    if (player.drivingVehicle) return this.command({ type: "move", dx, dy, heading: this.driveHeading });
    if (player.riding) return this.command({ type: "move", dx, dy, run });
    this.flushAmbient();
    const running = run && this.engine.gait().run;
    const stepCmd = traverse
      ? { type: "move" as const, dx, dy, traverse }
      : running
        ? { type: "move" as const, dx, dy, run: true }
        : { type: "move" as const, dx, dy };
    if (
      !traverse &&
      !player.seated &&
      !player.perch &&
      !player.boat &&
      !player.guidingPlough &&
      !player.drivingCart &&
      (!running || !this.engine.hasRunUp(dx, dy)) &&
      this.engine.blockingHumanAhead(dx, dy) &&
      !this.engine.validate(stepCmd)
    ) {
      this.bump = undefined;
      this.engine.clearRunUp();
      this.face(dx, dy);
      return this.command({ type: "pass", seconds: 1 });
    }
    // A pot stops you once, which is long enough to read what it is and to
    // pick it up if that is what you wanted. Walk into it again and you step
    // over it: a yard of vessels should cost a hop, not a detour. A crate is
    // shoved first — only a shove that goes nowhere becomes a hop.
    const small =
      !traverse &&
      !heldObject(this.engine.state) &&
      !!this.engine.validate({ type: "move", dx, dy }) &&
      this.engine.lowPropAhead(dx, dy);
    if (small && this.bump?.dx === dx && this.bump?.dy === dy) {
      this.bump = undefined;
      return this.command({ type: "move", dx, dy, jump: "short", run });
    }
    this.bump = small ? { dx, dy } : undefined;
    const result = this.command(
      traverse
        ? { type: "move", dx, dy, traverse }
        : run
          ? { type: "move", dx, dy, run }
          : { type: "move", dx, dy },
    );
    if (small && this.notice) this.notice += " Step again to go over it.";
    return result;
  }
  /** Roof to roof: the further the leap, the higher and longer the flight. */
  private roofLeapAction(leap: NonNullable<Engine["lastLeap"]>) {
    return {
      serial: ++this.characterSerial,
      pose: "jump" as const,
      at: performance.now(),
      arc: { height: 6 + leap.distance * 9, duration: 180 + leap.distance * 120 },
      ...this.landing(leap.distance >= 4 ? "roll" : "land"),
    };
  }
  /** The last step refused by something small enough to step over. */
  private bump?: { dx: number; dy: number };
  /** Returns the tiles actually cleared, so the renderer can time the arc. */
  jump(
    dx: number,
    dy: number,
    power: "short" | "long",
    running = false,
    /** Extra arc height in pixels: a kick off a wall starts above the ground. */
    lift = 0,
    /** See `jumpMs`. */
    stride?: number,
  ) {
    this.stop(false);
    this.engine.lastLeap = undefined;
    this.leapLift = lift;
    this.leapStride = stride;
    this.command({ type: "move", dx, dy, jump: power, run: running });
    this.leapLift = 0;
    this.leapStride = undefined;
    // F already held as the jump goes: it comes down as a blow.
    if (this.charge) this.armPlunge();
    return this.engine.leapDistance();
  }
  /** Turns the jump in the air into a plunge, landing as a ring blow. */
  private armPlunge() {
    const action = this.characterAction;
    if (action?.pose !== "jump" || !action.arc || action.plunge || action.after === "hang")
      return false;
    // A press a moment after touching down still counts: late is forgiven.
    const left = action.at + action.arc.duration - performance.now();
    if (left < -120) return false;
    action.plunge = true;
    this.charge = undefined;
    setTimeout(() => {
      if (this.characterAction === action) this.command({ type: "swing", plunge: true });
    }, Math.max(0, left));
    return true;
  }
  private leapLift = 0;
  private leapStride?: number;
  /** A line for the event bar that no command produced. */
  remark(text: string) {
    this.notice = text;
    this.emit();
  }
  throwHeld(dx: number, dy: number, running = false, reach?: number, target?: Point) {
    this.stop(false);
    return this.command({
      type: "throw",
      dx,
      dy,
      run: running,
      ...(reach ? { reach } : {}),
      ...(target ? { target } : {}),
    });
  }
  shootBow(target: Point, power = 1) {
    this.stop(false);
    return this.command({ type: "shoot", target, power });
  }
  /** A jump at something tall runs a step up it, and a second press kicks
   * off. Nothing to the engine until the kick, which is an ordinary jump. */
  wallAhead(dx: number, dy: number) {
    const p = this.engine.state.player;
    if (this.replay || p.perch || (dx !== 0) === (dy !== 0)) return undefined;
    const wall = this.engine.tallAt({ x: p.pos.x + dx, y: p.pos.y + dy });
    if (!wall) return undefined;
    // Not with full arms, a bad leg, or nothing left; not the very young or old.
    const able =
      !heldObject(this.engine.state) &&
      !p.injury &&
      p.fatigue < 80 &&
      (p.age ?? 30) >= 8 &&
      (p.age ?? 30) <= 60;
    return { ...wall, able };
  }
  /** Jump on the spot. Expression only, like a strike that hits nothing. */
  hop() {
    if (this.replay || (heldObject(this.engine.state) && !this.engine.armed()))
      return;
    this.stop(false);
    this.characterAction = {
      serial: ++this.characterSerial,
      pose: "jump",
      at: performance.now(),
      arc: { height: 11, duration: 320 },
    };
    this.emit();
  }
  /** Command-click: what the ground here is, in the event bar. */
  inspectCell(x: number, y: number) {
    const w = this.engine.world;
    const s = w.pack.setting;
    const cell = w.topography?.(x, y);
    const h = cell?.habitat;
    const parts: string[] = [];
    if (h) {
      const region = h.site?.region ?? h;
      const label = ecologyProfiles[region.ecology]?.label ?? region.ecology;
      parts.push(
        region.colorway
          ? `${label} · ${colorwayLabels[region.colorway]}`
          : label,
      );
      if (h.site) {
        const c = h.site.conditions;
        parts.push(
          communityLabels[h.site.primary],
          c.inundated
            ? "Inundated ground"
            : c.saturation > 0.45
              ? "Saturated ground"
              : "Drained ground",
          c.canopy > 0.6
            ? "Dense vegetation"
            : c.canopy > 0.3
              ? "Open vegetation"
              : "Sparse vegetation",
        );
      } else
        parts.push(
          `${h.kind}${h.vegetation ? ` (${h.vegetation})` : ""}, wet ${h.wet.toFixed(2)}, cover ${h.cover.toFixed(2)}, exposed ${h.exposed.toFixed(2)}`,
        );
    }
    if (cell) {
      parts.push(
        `tier ${cell.height}, ${cell.surface}${cell.feature ? ` ${cell.feature}` : ""}${cell.waterVisual ? `, ${cell.waterVisual.kind} ${cell.waterVisual.distance.toFixed(1)} cells` : ""}`,
      );
      if (cell.pathArt?.length) parts.push("path");
      if (cell.field)
        parts.push(`field ${cell.field.crop} ${cell.field.stage}`);
    }
    const d = w.decoration?.(x, y);
    if (d) parts.push(d.sprite.replace(/^(nature-|ecology-)/, ""));
    if (s && typeof s.lon === "number") {
      const o = toAtlas(s.lon, s.lat);
      const ll = fromAtlas(x + o.x, y + o.y);
      const region = ecoregionNear(ll.lon, ll.lat);
      parts.push(
        `${ll.lat.toFixed(3)}, ${ll.lon.toFixed(3)}` +
          (region
            ? ` · ${region.sourceName} (${biomeNames[region.biome] ?? "unmapped"})`
            : ""),
      );
    }
    this.engine.event(`Cell ${x},${y}: ${parts.join(" · ")}`, "action");
    this.emit(false);
  }
  private walkSteps(start: Position, target: Point) {
    return this.engine.state.manifest.simulation === 2
      ? this.engine.findRouteSteps(start, target)
      : routeSteps(start, target, p => this.engine.playerBlocked(p.x, p.y, start.space) ? Infinity : 1);
  }
  private pathTo(target: Point) {
    return finishSteps(this.walkSteps(this.engine.state.player.pos, target)).path;
  }
  private *walkPath(here: Position, target: Point, adjacent: boolean): Generator<void, Pick<RouteResult, "status" | "path">> {
    if (here.x === target.x && here.y === target.y) return { status: "found", path: [] };
    let candidates = [target];
    if (adjacent && this.engine.playerBlocked(target.x, target.y))
      candidates = [
        { x: target.x, y: target.y + 1 },
        { x: target.x + 1, y: target.y },
        { x: target.x - 1, y: target.y },
        { x: target.x, y: target.y - 1 },
      ];
    let status: RouteResult["status"] = "unreachable";
    for (const end of candidates) {
      if (adjacent && this.engine.playerBlocked(end.x, end.y)) continue;
      const result = yield* this.walkSteps(here, end);
      if (result.path.length) return result;
      if (result.status === "budget") status = "budget";
    }
    return { status, path: [] };
  }
  private acceptWalk({ status, path }: Pick<RouteResult, "status" | "path">, replan = false) {
    this.route = path;
    this.running = !!path.length;
    this.notice = status === "found" ? "" : status === "budget" ? ROUTE_LIMIT_NOTICE
      : replan ? "The route is now blocked." : "No walkable route to that spot.";
    this.emit(false);
    return status === "found";
  }
  walkTo(target: Point) {
    if (this.visit) return false;
    this.stop(false);
    return this.acceptWalk(finishSteps(this.walkPath(this.engine.state.player.pos, target, true)));
  }
  tapToWalk(target: Point) {
    if (this.visit) return;
    this.stop(false);
    this.startTapSearch(target, false);
  }
  private startTapSearch(target: Point, replan: boolean) {
    const from = { ...this.engine.state.player.pos };
    this.route = [];
    this.tappedWalk = { target, from, replan, search: this.walkPath(from, target, !replan) };
  }
  get pendingWalkTarget() {
    return this.tappedWalk?.search ? this.tappedWalk.target : undefined;
  }
  advanceTapWalk(deadline: number) {
    const tap = this.tappedWalk;
    if (!tap?.search) return;
    const p = this.engine.state.player.pos;
    if (p.space !== tap.from.space || p.x !== tap.from.x || p.y !== tap.from.y) {
      this.stop(false);
      return;
    }
    do {
      const result = tap.search.next();
      if (!result.done) continue;
      tap.search = undefined;
      if (!result.value.path.length) this.tappedWalk = undefined;
      const found = this.acceptWalk(result.value, tap.replan);
      if (tap.replan && this.route[0] && this.engine.inPlayerWay({ ...this.route[0], space: p.space }))
        this.command({ type: "wait", seconds: 1 });
      return found;
    } while (performance.now() < deadline);
  }
  /** Walks up to a thing. With `arrive`, does it there: the focus panel's
   * actions that only need the player nearer. */
  approach(id: string, arrive?: () => void) {
    if (this.visit) return;
    this.flushAmbient();
    const target = this.engine.inspect(id);
    if (!target) return;
    if (arrive) {
      const s = this.engine.state;
      const object = s.objects.find((o) => o.id === id);
      const place = !object && this.engine.world.places.find((pl) => pl.id === id);
      const to = object ? nearestCell(object, s.player.pos) : place ? { ...doorApproach(place), space: "outside" } : target.pos;
      this.setOff({ kind: "go", to, label: `the ${target.name.toLowerCase()}`, field: true });
      this.arrival = arrive;
      return void this.emit();
    }
    const p = this.engine.state.player.pos;
    const candidates = [];
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++)
        if (Math.hypot(dx, dy) <= 2)
          candidates.push({ x: target.pos.x + dx, y: target.pos.y + dy });
    candidates.sort(
      (a, b) =>
        Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y),
    );
    for (const end of candidates) {
      if (this.engine.playerBlocked(end.x, end.y)) continue;
      const path = this.pathTo(end);
      if (path.length) {
        this.stop(false);
        this.route = path;
        this.running = true;
        this.emit();
        return;
      }
    }
  }
  /** Walks to the nearest privy and uses it. */
  toPrivy() {
    const p = this.engine.state.player.pos;
    const privy = this.engine.state.objects
      .filter((o) => (o.pos.space === "outside" || o.pos.space === p.space) && !o.broken &&
        useOf(propDefs[o.prop ?? ""]?.family)?.use === "relieve")
      .sort((a, b) => +(a.pos.space !== p.space) - +(b.pos.space !== p.space) || distance(a.pos, p) - distance(b.pos, p))[0];
    if (!privy) {
      this.notice = "There is no privy nearby.";
      return void this.emit();
    }
    this.setOff({ kind: "go", to: privy.pos, label: `the ${privy.name.toLowerCase()}`, field: true });
    this.arrival = () => this.command({ type: "interact", target: privy.id, action: "use-prop" });
  }
  startFollow(id: string) {
    this.flushAmbient();
    const result = this.command({
      type: "interact",
      target: id,
      action: "follow",
    });
    if (result?.status === "completed") {
      this.follow = id;
      this.steps = 0;
      this.running = true;
      this.emit();
    }
  }
  /** Walk behind someone who is showing the player the way. */
  escort(id: string) {
    this.stop(false);
    this.follow = id;
    this.steps = 0;
    this.running = true;
    this.emit();
  }
  /** The fishing game, while it is open: the world's clock waits for its
   * settlement, as it does for a day's work. `practice` is a dev test away
   * from any grounds, which settles nothing. */
  fishing?: { practice: boolean };
  openFishing(practice = false) {
    if (!practice && !this.engine.fishingHere()) return false;
    this.stop(false);
    this.workHold = undefined;
    this.fishing = { practice };
    this.emit();
    return true;
  }
  closeFishing(spell?: { caught: { id: ItemId; kg: number }[]; minutes: number }) {
    const practice = this.fishing?.practice;
    this.fishing = undefined;
    if (spell && !practice) this.command({ type: "fish", ...spell });
    else this.emit();
  }
  finishInstrument(objectId: string, instrument: "piano" | "lute" | "guitar", notesPlayed: number, completedTune?: string) {
    this.engine.finishInstrument(objectId, instrument, notesPlayed, completedTune);
    this.emit();
  }
  tick() {
    if (this.visit || this.timeTravelLocked || this.workInProgress || this.passing || this.fishing || this.engine.state.player.dead) return;
    if (this.tappedWalk?.search) return;
    if (this.replay) {
      if (this.replay.playing) this.stepReplay();
      return;
    }
    if (!this.running) {
      if (this.workHold !== undefined && performance.now() - this.workHold >= WORK_STAGE_MS) {
        const verb = this.verbs().primary;
        if (verb?.kind === "work" && verb.command) {
          this.command(verb.command);
          return;
        }
        this.workHold = undefined;
        this.emit(false);
      }
      // Standing still still spends time. Small blocks, because the whole block
      // is simulated in one frame: 600 seconds at once is a visible hitch, and
      // anyone the engine rather than a routine moves stands frozen until it
      // lands.
      // In a fight the block is one animal tick, or the quarry stands frozen
      // whenever the player does.
      // The same while winding up or aiming: otherwise the wait is handed to
      // the world in one lump just before the blow, and the quarry is gone.
      const block =
        this.engine.state.clock < this.engine.combatUntil ||
        this.engine.fighting() ||
        this.engine.fireUntil() > this.engine.state.clock ||
        this.charge ||
        this.aiming ||
        this.engine.state.complex?.kind === "mine" && this.engine.state.complex.peril
          ? 6
          : IDLE_BLOCK;
      if (this.displayClock() - this.engine.state.clock >= block)
        this.flushAmbient(true);
      return;
    }
    if (this.autopilot && !this.route.length) {
      this.pilot();
      return;
    }
    const p = this.engine.state.player.pos;
    if (this.follow) {
      const a = this.engine.state.actors.find((a) => a.id === this.follow);
      if (
        !a ||
        !this.engine.visible(a.pos) ||
        a.trust < 0 ||
        (a.consentUntil ?? 0) < this.engine.state.clock ||
        this.steps++ > 400 ||
        (a.errand?.label.startsWith("Showing you") && distance(a.pos, a.errand.to) < 1.5 && distance(p, a.pos) <= 2.2)
      ) {
        const there = a?.errand?.label.startsWith("Showing you");
        this.stop();
        this.notice = there ? "You have arrived." : "The accompanying walk has ended.";
        this.emit();
        return;
      }
      if (distance(p, a.pos) > 2.2) {
        this.route = this.pathTo(a.pos).slice(0, 1);
      } else {
        this.command({ type: "wait", seconds: 6 });
        return;
      }
    }
    const upcoming = this.route[0];
    if (upcoming && this.engine.state.manifest.simulation === 2) {
      const gate = this.engine.barrierAt(upcoming);
      if (gate) {
        const result = this.command({
          type: "interact",
          target: gate.id,
          action: "open",
        });
        if (result?.status !== "completed") this.stop();
        return;
      }
      if (this.engine.playerBlocked(upcoming.x, upcoming.y) || this.engine.inPlayerWay({ ...upcoming, space: p.space })) {
        const goal = this.route.at(-1)!;
        if (this.tappedWalk) return this.startTapSearch(goal, true);
        const result = this.engine.findRoute(p, goal);
        this.route = result.path;
        if (!this.route.length) this.notice = result.status === "budget" ? ROUTE_LIMIT_NOTICE : "The route is now blocked.";
        else if (this.engine.inPlayerWay({ ...this.route[0], space: p.space })) {
          // An errand re-plans from here, and is done if it is already beside its person.
          if (this.autopilot) this.route = [];
          this.command({ type: "wait", seconds: 1 });
          return;
        }
      }
    }
    const step = this.route.shift();
    if (!step) {
      this.stop();
      return;
    }
    const plan = this.autopilot?.plan;
    const work = plan?.kind === "workday" ? this.engine.workPlan() : undefined;
    const result = this.command({
      type: "move",
      dx: step.x - p.x,
      dy: step.y - p.y,
      ...((plan?.kind === "roam" && plan.run) ||
        (plan?.kind === "workday" && work?.steps[work.done]?.scene === "hunt" && this.engine.state.player.heldItem === "spear") ? { run: true } : {}),
    });
    if (this.engine.state.encounter) {
      this.stop();
      return;
    }
    const reached = this.engine.state.player.pos;
    if (result?.status === "completed" && this.running && reached.space === p.space &&
        (reached.x !== step.x || reached.y !== step.y)) {
      const end = this.route.at(-1) ?? step;
      if (this.tappedWalk) return this.startTapSearch(end, true);
      this.route = this.pathTo(end);
    }
    if (result?.status === "rejected") {
      if (this.autopilot) {
        this.route = [];
        this.autopilot.blocked();
      } else this.stop();
    }
    if (!this.route.length && !this.follow && !this.autopilot) this.stop();
  }
  /** What to do on reaching the end of a `go` errand. */
  private arrival?: () => void;
  stop(emit = true) {
    this.tappedWalk = undefined;
    this.arrival = undefined;
    this.route = [];
    this.follow = undefined;
    this.autopilot = undefined;
    this.running = false;
    if (emit) this.emit(false);
  }
  terrainAt(x: number, y: number, space = "outside") {
    return (
      (space === "outside" && !this.engine.world.topography
        ? this.chunks.at(x, y)
        : undefined) ?? this.engine.world.terrain(x, y, space)
    );
  }
  loadReplay(value: unknown) {
    const envelope = z
      .object({
        manifest: snapshotSchema.shape.manifest,
        commands: z
          .array(
            z.object({
              actionId: z.string(),
              expectedRevision: z.number(),
              command: commandSchema,
            }),
          )
          .max(20000)
          .optional(),
        entries: z
          .array(
            z.object({
              request: z.object({
                actionId: z.string(),
                expectedRevision: z.number(),
                command: commandSchema,
              }),
            }),
          )
          .max(20000)
          .optional(),
        hash: z.string().optional(),
        finalHash: z.string().optional(),
      })
      .parse(value);
    const commands =
      envelope.commands ?? envelope.entries?.map((e) => e.request);
    if (!commands) throw Error("Missing trajectory commands.");
    this.visit = undefined;
    this.stop(false);
    this.engine = createSession(
      envelope.manifest.pack,
      envelope.manifest.seed,
      {
        setting: envelope.manifest.generator !== 1 ? envelope.manifest.setting : undefined,
        content: envelope.manifest.content,
      },
    );
    this.engine.state.manifest = structuredClone(envelope.manifest);
    this.selected = undefined;
    this.replay = {
      commands,
      index: 0,
      playing: false,
      manifest: envelope.manifest,
      expectedHash: envelope.hash ?? envelope.finalHash,
    };
    this.notice =
      "Recorded journey loaded. Play it back, step through, or continue from any point.";
    this.emit();
  }
  stepReplay() {
    const replay = this.replay;
    if (!replay) return;
    const request = replay.commands[replay.index];
    if (!request) {
      replay.playing = false;
      this.notice =
        replay.expectedHash && replay.expectedHash !== this.engine.hash()
          ? "Replay finished with a state mismatch."
          : replay.expectedHash
            ? "Journey complete. The recorded state matches."
            : "Journey complete.";
      this.emit();
      return;
    }
    this.engine.act(request);
    replay.index++;
    if (replay.index === replay.commands.length) {
      replay.playing = false;
      this.notice =
        replay.expectedHash && replay.expectedHash !== this.engine.hash()
          ? "Replay finished with a state mismatch."
          : replay.expectedHash
            ? "Journey complete. The recorded state matches."
            : "Journey complete.";
    }
    this.emit();
  }
  toggleReplay() {
    if (!this.replay) return;
    this.replay.playing = !this.replay.playing;
    this.emit();
  }
  seekReplay(index: number) {
    const replay = this.replay;
    if (!replay) return;
    replay.playing = false;
    this.engine = createSession(
      replay.manifest.pack,
      replay.manifest.seed,
      {
        setting: replay.manifest.setting,
        content: replay.manifest.content,
      },
    );
    this.engine.state.manifest = structuredClone(replay.manifest);
    replay.index = 0;
    for (
      let i = 0;
      i < Math.min(Math.max(0, index), replay.commands.length);
      i++
    ) {
      this.engine.act(replay.commands[i]);
      replay.index++;
    }
    this.emit();
  }
  branchReplay() {
    if (!this.replay) return;
    this.replay = undefined;
    this.notice =
      "Your journey continues from this point. The imported recording is unchanged.";
    this.onChange?.();
    this.emit();
  }
  private showGains(command: PlayerCommand, pack: Partial<Record<string, number>>, mark: number) {
    // Moving things between hand, body and pack is not gaining them, and eating has its own show.
    if (["hold", "stow", "wear", "remove", "drop", "use"].includes(command.type)) return;
    const shown: Record<string, number> = {};
    const fresh = <T extends { serial: number }>(e: T | undefined) => (e && e.serial > mark ? e : undefined);
    const loot = [
      ...(fresh(this.swingEffect)?.hits ?? []).flatMap((h) => h.loot ?? []),
      ...(fresh(this.throwEffect)?.hit.loot ?? []),
      ...(fresh(this.heaveEffect)?.loot ?? []),
      ...(fresh(this.treeFindEffect)?.loot ?? []),
    ];
    for (const { item, n } of loot) shown[item] = (shown[item] ?? 0) + n;
    const now = this.engine.state.player.inventory;
    const gained: { item: string; n: number }[] = [], spent: { item: string; n: number }[] = [];
    for (const item of new Set([...Object.keys(pack), ...Object.keys(now)])) {
      const d = (now[item] ?? 0) - (pack[item] ?? 0);
      if (d > 0 && d > (shown[item] ?? 0)) gained.push({ item, n: d - (shown[item] ?? 0) });
      else if (d < 0) spent.push({ item, n: -d });
    }
    const id = "target" in command && typeof command.target === "string" ? command.target : undefined;
    const object = id ? this.engine.state.objects.find((o) => o.id === id) : undefined;
    const source = object ?? (id ? this.engine.state.actors.find((a) => a.id === id) : undefined);
    const touched = command.type === "interact" && object && !object.carriedBy && object.pos.space === this.engine.state.player.pos.space ? object.id : undefined;
    if (!gained.length && !spent.length && !touched) return;
    this.gainEffect = {
      serial: ++this.characterSerial,
      from: source && source.pos.space === this.engine.state.player.pos.space ? { x: source.pos.x, y: source.pos.y } : undefined,
      touched,
      gained: gained.sort((a, b) => b.n - a.n).slice(0, 3),
      spent: spent.sort((a, b) => b.n - a.n).slice(0, 2),
    };
  }
  /** The action's sound, told what was handled, eaten or paid where it matters. */
  private confirm(command: PlayerCommand, event: EventId) {
    const audio = gameAudio();
    if (!audio) return;
    const state = this.engine.state;
    if (command.type === "use") {
      const food = this.engine.item(command.item);
      if (food?.edible)
        return void audio.sound(eat(biteOf(food.id), (food.health ?? 0) < 0), "eat");
    }
    if (command.type === "order") {
      const money = moneyOf("coin");
      if (money) return void audio.sound(pay(money, 1, false), "trade");
    }
    if (command.type === "deal") {
      const coin = (inv: Record<string, number | undefined>) => Object.keys(inv).find((id) => (inv[id] ?? 0) > 0 && moneyOf(id));
      const paid = coin(command.give) ?? coin(command.take);
      const first = (inv: Record<string, number | undefined>) => Object.keys(inv).find((id) => (inv[id] ?? 0) > 0) ?? "coin";
      const a = first(command.give), b = first(command.take);
      return void audio.sound(
        paid
          ? pay(moneyOf(paid)!, (command.give[paid] ?? 0) + (command.take[paid] ?? 0), !coin(command.give))
          : barter(materialOf(a, this.engine.item(a)), materialOf(b, this.engine.item(b))),
        "trade",
      );
    }
    if (command.type === "trade") {
      const give = moneyOf(command.give),
        take = moneyOf(command.take);
      return void audio.sound(
        give || take
          ? pay((give ?? take)!, give ? command.giveQuantity : command.takeQuantity, !give)
          : barter(
              materialOf(command.give, this.engine.item(command.give)),
              materialOf(command.take, this.engine.item(command.take)),
            ),
        "trade",
      );
    }
    if (event === "drink") return void audio.sound(drink(), "drink");
    if (event === "pickup") {
      const prop = heldObject(state),
        item = state.player.heldItem;
      if (prop || item)
        return void audio.sound(
          takeUp(prop ? propMaterial(propDefs[prop.prop ?? ""]) : materialOf(item!, this.engine.item(item!))),
          "pickup",
        );
    }
    void audio.event(event);
  }
  addNote(text: string, evidence?: string) {
    if (!text.trim()) return;
    const setting = this.engine.world.pack.setting;
    void gameAudio()?.sound(writing(writingTool(setting?.year, setting?.culture)), "write");
    const entry = {
      id: this.engine.state.notes.length + 1,
      text: text.trim().slice(0, 4000),
      time: this.engine.state.clock,
      evidence,
    };
    this.engine.state.notes.push(entry);
    this.onRecord?.("note", { note: entry });
    this.onChange?.();
    this.emit();
  }
}
