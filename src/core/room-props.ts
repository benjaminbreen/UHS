import { MACHINE_SITES, type ComputerSite } from "../content/computers";
import type { WorldSetting } from "../content/geography/types";
import type { PropAct, PropDef } from "../content/props/catalog";
import { tvShowAt } from "../content/interiors/television";
import { instrumentForProp, type InstrumentId } from "../audio/instruments";
import type { Prop } from "../render/interiors/room";
import { ROOM_ORIGIN, roomAt, type InteriorLayout, type Spot, type SpotRole } from "../world/interior";
import { INCENSE } from "../content/props/senses";
import { random } from "./random";
import type { Actor, Inventory, Place, Point, Position, WorldObject } from "./types";

export type IndoorWalkGoal = {
  facing: 0 | 1 | 2 | 3;
  activity: string;
  use?: Spot & { role: SpotRole; space: string; cooking?: boolean };
  onArrive?: () => void;
  immediate?: boolean;
};

export type RoomPropHost = {
  seed: string;
  clock: number;
  setting?: WorldSetting;
  year: number;
  places: readonly Place[];
  objects: WorldObject[];
  actors: Actor[];
  playerPos: Position;
  playerHouseholdId?: string;
  hasItem(id: string): boolean;
  interiorOf(space: string): InteriorLayout | undefined;
  blocked(x: number, y: number, space: string): boolean;
  actorAt(pos: Position, ignore: string): boolean;
  moveActor(a: Actor, pos: Position): void;
  walkActor?(a: Actor, target: Position, opts: IndoorWalkGoal): void;
  asleep(a: Actor, space: string, label: string): boolean;
  mindsCounter(a: Actor, space: string, label: string): boolean;
  livesIn(a: Actor, space: string): boolean;
  laidUp?(actorId: string): boolean;
  walking?(actorId: string): boolean;
  isGuest?(actorId: string): boolean;
  conversing?: string;
  player?: Actor;
  rain(): number;
  storm(): number;
  temp?(): number;
  smoke?(space: string): number;
  shortOnFood?(space: string): boolean;
  eatHomeMeal?(space: string): { ate: boolean; itemName?: string; shared?: boolean; nutrition?: number };
  say(who: string, text: string): void;
  lieDown(o: WorldObject): string;
  event(text: string): void;
};

const LIGHT_PROPS = new Set(["room-lamp", "room-lantern", "room-tapers", "room-brazier"]);
const FIRE_PROPS = new Set(["room-hearth", "room-firepit", "room-irori", "room-stove", "room-range", "room-cooker"]);
const PET_PROPS = new Set(["room-cat", "room-dog", "room-birdcage", "room-fishtank", "room-terrarium"]);
const NPC_PROPS = new Set([
  "room-radio",
  "room-tv",
  "room-fridge",
  "room-sink",
  "room-shrine",
  "room-scrolls",
  "room-desk",
  "room-computer",
  "room-icebox",
  "room-jars",
  "room-casks",
  "room-fountain",
  "room-basin",
  "room-map",
  "room-clock",
  "room-cat",
  "room-dog",
  "room-birdcage",
  "room-fishtank",
  "room-terrarium",
  "room-broom",
  "room-plant",
  "room-dresser",
  "room-piano",
  "room-lute",
  "room-guitar",
]);

export const isElectricLamp = (o: WorldObject, room: InteriorLayout | undefined, year: number) =>
  o.prop === "room-lamp" && (!!room?.params.styles.lamp || (!room && year >= 1910));

export const hasShutters = (room: InteriorLayout | undefined) => room?.params.windowStyle === "shutter";

/** Dynamic button label for an indoor prop act (adapting to electric vs flame lights, shutters, toggles, and era). */
export function roomPropVerb(o: WorldObject, def: PropDef, room: InteriorLayout | undefined, year: number) {
  const act = def.act;
  if (!act) return "";
  if (o.prop === "room-lamp" && isElectricLamp(o, room, year))
    return o.open ? "Switch off the lamp" : "Switch on the lamp";
  if (o.prop === "room-window")
    return hasShutters(room) ? (o.open ? "Shut the shutters" : "Open the shutters") : "Look out the window";
  if (o.prop === "room-scrolls") return year < 500 ? "Unroll a scroll" : "Read a book";
  if (o.prop === "room-table" || o.prop === "room-lowtable") {
    if (room && isHomeTable(room, o)) return o.open ? "Join the family meal" : "Sit down for a meal";
    return "Sit at the table";
  }
  if (act.toggle) return o.open ? act.toggle[1] : act.toggle[0];
  return act.verb;
}

/** Initial state (lit/playing/awake/open/stocked) when a room's furniture objects are first spawned. */
export function initialRoomPropState(
  key: string,
  q: Prop | undefined,
  room: InteriorLayout,
  clock: number,
  seed: string,
  hasItem: (id: string) => boolean,
  rain = 0,
): { open?: boolean; inventory?: Inventory } {
  const hour = ((clock / 3600) % 24 + 24) % 24;
  const dark = hour < 6 || hour >= 18 || room.params.windows === 0;
  const roll = random(seed, "room-init", key, q?.id ?? 0);
  // A temple's incense burns from morning to night, whatever the light.
  if (key === "room-brazier" && q && INCENSE.includes(room.plan.rooms[q.room ?? 0]?.styles.brazier ?? "")) return { open: hour >= 6 && hour < 21 };
  if (LIGHT_PROPS.has(key)) return { open: dark };
  if (key === "room-cooker") return { open: (hour >= 6 && hour < 8) || (hour >= 17 && hour < 19) };
  if (FIRE_PROPS.has(key)) return { open: hour < 10 || hour >= 16 };
  if (key === "room-window") return { open: !hasShutters(room) || (hour >= 6 && hour < 19 && rain < 0.4) };
  if (key === "room-shrine") return { open: !!q?.on || dark };
  if (key === "room-radio") return { open: hour >= 7 && hour < 22 && roll < 0.35 };
  if (key === "room-tv") return { open: hour >= 7 && hour < 23 && roll < (hour >= 18 ? 0.7 : 0.2) };
  if (key === "room-cat" || key === "room-dog") return { open: hour >= 7 && hour < 21 && roll < 0.45 };
  if (key === "room-terrarium" || key === "room-fishtank") return { open: hour >= 6 && hour < 22 };
  if (key === "room-fan") return { open: hour >= 10 && hour < 21 && roll < 0.7 };
  if (key === "room-birdcage") return { open: false };
  if (key === "room-bed") return { open: hour < 6 || hour >= 10 };
  if (key === "room-table" || key === "room-lowtable") {
    const inPublicTaproom = room.params.program === "serve" && q !== undefined && (q.room ?? 0) === 0;
    return { open: hasHomeQuarters(room) && !inPublicTaproom && ((hour >= 6.5 && hour < 8.2) || (hour >= 12.2 && hour < 13.5) || (hour >= 18.2 && hour < 20.0)) };
  }
  if (key === "room-piano" || key === "room-lute" || key === "room-guitar") return { open: q?.item === "backroom:speakeasy-piano" };
  if (key === "room-icebox" || key === "room-fridge" || key === "room-dresser") {
    const inv: Inventory = {};
    if (hasItem("bread")) inv.bread = 1;
    if (key !== "room-dresser" && hasItem("milk") && roll < 0.6) inv.milk = 1;
    else if (hasItem("fish") && roll < 0.5) inv.fish = 1;
    if (hasItem("water") && roll > 0.4) inv.water = 1;
    return { open: false, inventory: inv };
  }
  return {};
}

function formatClockTime(clock: number) {
  const total = Math.floor((((clock % 86400) + 86400) % 86400) / 60);
  const h24 = Math.floor(total / 60), min = total % 60;
  const h12 = h24 % 12 || 12;
  const words = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const next = words[(h12 % 12) + 1];
  const part = h24 < 5 ? "in the night" : h24 < 12 ? "in the morning" : h24 < 17 ? "in the afternoon" : h24 < 21 ? "in the evening" : "at night";
  if (min < 4 || min > 56) {
    const hr = min > 56 ? next : words[h12];
    if ((h24 === 0 && min < 4) || (h24 === 23 && min > 56)) return "midnight";
    if ((h24 === 12 && min < 4) || (h24 === 11 && min > 56)) return "noon";
    return `${hr} o'clock ${part}`;
  }
  if (min >= 12 && min <= 18) return `quarter past ${words[h12]} ${part}`;
  if (min >= 27 && min <= 33) return `half past ${words[h12]} ${part}`;
  if (min >= 42 && min <= 48) return `quarter to ${next} ${part}`;
  return `${h12}:${String(min).padStart(2, "0")} ${h24 < 12 ? "in the morning" : h24 < 18 ? "in the afternoon" : "at night"}`;
}

/** What a television shows now, told in a sentence: the same programme the room draws. */
export function tvBroadcast(setting: WorldSetting | undefined, clock: number, channel: number): string {
  const hour = ((clock / 3600) % 24 + 24) % 24;
  return tvShowAt({ lon: setting?.lon ?? 0, lat: setting?.lat ?? 45, year: setting?.year ?? 1970 }, hour, channel).line;
}

/** Period- and place-aware broadcast line from a working radio. */
export function radioBroadcast(setting: WorldSetting | undefined, clock: number, seed: string, slot: number): string {
  const year = setting?.year ?? 1950;
  const place = setting?.location ?? "the city";
  const hour = ((clock / 3600) % 24 + 24) % 24;
  const tod = hour < 11 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const pick = <T>(list: readonly T[]) => list[Math.floor(random(seed, "radio", slot, Math.floor(clock / 900)) * list.length)];
  if (year < 1930) {
    return pick([
      `Through a crackle of static, a dance band plays a foxtrot from a hotel ballroom in ${place}.`,
      `An announcer's thin voice reads the ${tod} grain and shipping prices out of ${place}.`,
      `A string trio fades in and out through the hiss, followed by the time pips.`,
      `You catch a lecture on household wireless sets before the signal drifts into static.`,
    ]);
  }
  if (year < 1946) {
    return pick([
      `A calm announcer reads the ${tod} news bulletin and weather outlook for ${place}.`,
      `A big band swings through a brassy dance number, live from a studio hall.`,
      `Voices play out a tense serial drama over footsteps and a studio door slam.`,
      `A pianist finishes a waltz, and the studio announcer gives the station call sign and the hour.`,
    ]);
  }
  if (year < 1970) {
    return pick([
      `The announcer reads the ${tod} weather and regional headlines for ${place}, followed by a chime.`,
      `A bright guitar-and-piano record spins over the speaker, the bass humming warm in the cabinet.`,
      `A commentator calls the score of a local match over the roar of a distant crowd.`,
      `A host introduces a request hour for listeners across ${place} and the surrounding towns.`,
    ]);
  }
  return pick([
    `An announcer runs through the ${tod} headlines, local transit delays, and the forecast for ${place}.`,
    `A studio DJ fades out a pop single and takes a caller's song request from across town.`,
    `Two hosts trade sharp opinions on a local call-in talk show before cutting to the weather.`,
    `A familiar melody fills the room, punctuated by the station jingle on the half-hour.`,
  ]);
}

function bookReading(room: InteriorLayout | undefined, setting: WorldSetting | undefined, clock: number, seed: string, isDesk: boolean): string {
  const year = setting?.year ?? 1600;
  const trade = room?.params.trade ?? "household";
  const place = setting?.location ?? "the district";
  const pick = <T>(list: readonly T[]) => list[Math.floor(random(seed, isDesk ? "desk" : "book", trade, Math.floor(clock / 600)) * list.length)];
  if (isDesk) {
    if (trade === "merchant" || trade === "shopkeep")
      return pick([
        `Columns of weights, debts, and deliveries from suppliers round ${place}, ticked off in neat ink.`,
        `A half-written invoice, a bundle of receipts, and a wax-sealed letter quoting prices for next month.`,
      ]);
    if (trade === "scholar")
      return pick([
        `Notes crowded into the margins of a commentary, with a fresh nib and an inkwell beside them.`,
        `Letters from correspondents in neighbouring towns, folded flat beneath a smooth river stone.`,
      ]);
    return pick([
      `Household accounts, rent tallies, and a short letter left half-finished beside the pen.`,
      `Lists of seasonal stores, chores, and small sums owed to neighbours in ${place}.`,
    ]);
  }
  if (year < 500) {
    return pick([
      `You unroll a tightly wound scroll of poetry and speeches, its ink faded at the edges from handling.`,
      `You read a treatise on farming, stars, and the seasons, copied in a steady hand.`,
      `You scan a roll of local annals and names of magistrates who held office in ${place}.`,
    ]);
  }
  if (year < 1500) {
    return pick([
      `You leaf through a bound herbal describing bitter roots, poultices, and garden simples.`,
      `You read a page of a local chronicle noting bad harvests, fairs, and comets seen over ${place}.`,
      `You open a well-thumbed collection of proverbs, prayers, and calendar tables.`,
    ]);
  }
  if (year < 1850) {
    return pick([
      `You browse a printed almanac filled with tide tables, market days, and weather maxims for ${place}.`,
      `You dip into a travel account describing ports, customs, and roads far beyond ${place}.`,
      `You read a chapter of essays and verse, its pages marked with a slip of ribbon.`,
    ]);
  }
  return pick([
    `You flip through a worn novel, a household manual, and a stack of local newspapers from ${place}.`,
    `You read an illustrated history of the region, tucked beside an atlas and a trade directory.`,
    `You skim a magazine article and a paperback left dog-eared on the shelf.`,
  ]);
}

function shrineLine(room: InteriorLayout | undefined, setting: WorldSetting | undefined, wasLit: boolean): string {
  const faith = room?.observance?.tradition ?? setting?.culture ?? "";
  const lit = wasLit ? "The small candle burns steady." : "You light the candle and set it straight.";
  if (/shinto|buddh|east-asian|japanese|chinese|korean/i.test(faith))
    return `${lit} You bow your head before the household altar and take a quiet breath.`;
  if (/hindu|south-asian|indian/i.test(faith))
    return `${lit} You pause before the painted shrine, smelling faint incense and marigold petals.`;
  if (/roman|greek|mediterranean/i.test(faith) && (setting?.year ?? 0) < 400)
    return `${lit} You pause before the household spirits' niche and leave a quiet wish for the house.`;
  return `${lit} You stand a moment in quiet reflection before the house shrine.`;
}

function mapLine(host: RoomPropHost): string {
  const s = host.setting;
  const place = s?.location ?? "the area";
  const named = host.places
    .map((p) => p.name)
    .filter((n) => n && !/^House/i.test(n))
    .slice(0, 3);
  const landmarks = named.length ? ` Marks pick out ${named.join(", ")} and the roads linking them.` : "";
  const note = (s?.year ?? 1600) < 1500
    ? `Ink roads, rivers, and coastal headlands round ${place} are drawn out in a careful hand.`
    : `Roads, rivers, and neighbouring towns round ${place} are charted in fine lines.`;
  return `You study the wall map. ${note}${landmarks}`;
}

function drinkLine(o: WorldObject, room: InteriorLayout | undefined, setting: WorldSetting | undefined): string {
  if (o.prop === "room-fountain") return "You cup cool water from the courtyard fountain and drink, then top up what you carry.";
  if (o.prop === "room-basin") return "You splash cool water over your hands and face at the basin and take a drink.";
  if (o.prop === "room-casks" || o.prop === "room-tankards") {
    const culture = setting?.culture ?? "";
    const drink = /mediterranean|latin|iberian/i.test(culture) ? "table wine" : /east-asian/i.test(culture) ? "warm tea" : /north-african|west-asian/i.test(culture) ? "spiced water" : "small beer";
    return `You draw a mug of ${drink} and take a long, refreshing swallow.`;
  }
  return room?.params.trade === "host"
    ? "You ladle a cool drink from the jar and wet your throat."
    : "You dip a cup of cool drinking water from the clay jar and refill what you carry.";
}

function windowView(host: RoomPropHost, room: InteriorLayout | undefined): string {
  const hour = ((host.clock / 3600) % 24 + 24) % 24;
  const rain = host.rain(), storm = host.storm();
  const skyText = storm > 0.45
    ? "dark storm clouds and sheets of driving rain"
    : rain > 0.35
      ? "steady rain streaking down past the eaves"
      : rain > 0.1
        ? "a damp grey sky and light drizzle"
        : hour < 5 || hour >= 21
          ? "night sky and faint stars"
          : hour < 7
            ? "pale dawn light"
            : hour < 17
              ? "clear daylight"
              : "low golden evening light";
  const place = host.setting?.location ?? "the town";
  const storey = room?.params.storey;
  if (storey !== undefined && storey >= 3)
    return `You look out from floor ${storey + 1}. Rooftops and towers of ${place} stretch away beneath ${skyText}.`;
  return `You look out the window over ${place}. Outside there is ${skyText}.`;
}

/** Mild verbal reaction from an awake resident when the player meddles with their lights, radio, fire, shutters, or cupboards. */
export function reactRoomProp(
  host: RoomPropHost,
  o: WorldObject,
  kind: "light-off" | "radio-off" | "fire-off" | "shutter-shut" | "rummage",
) {
  if (!o.owner || o.owner === "player") return;
  const space = o.pos.space;
  if (space === "outside") return;
  const place = host.places.find((p) => p.id === space);
  if (place?.owner === "player") return;
  const room = host.interiorOf(space);
  const hour = ((host.clock / 3600) % 24 + 24) % 24;
  const dark = hour < 6 || hour >= 18 || (room?.params.windows ?? 1) === 0;
  if (kind === "light-off" && !dark) return;
  if (kind === "shutter-shut" && (dark || host.rain() >= 0.35)) return;

  const witness = host.actors
    .filter(
      (a) =>
        a.kind === "human" &&
        !a.dead &&
        !a.terror &&
        a.pos.space === space &&
        (!host.playerHouseholdId || a.householdId !== host.playerHouseholdId) &&
        !host.asleep(a, space, a.activity),
    )
    .sort((a, b) => Math.hypot(a.pos.x - host.playerPos.x, a.pos.y - host.playerPos.y) - Math.hypot(b.pos.x - host.playerPos.x, b.pos.y - host.playerPos.y))[0];
  if (!witness) return;

  witness.direction = faceToward(witness.pos, host.playerPos);
  const line =
    kind === "light-off"
      ? "Leave the light on, it's dark in here."
      : kind === "radio-off"
        ? o.prop === "room-tv" ? "Hey, I was watching that." : "Hey, I was listening to that."
        : kind === "fire-off"
          ? o.prop === "room-cooker" ? "Leave that on, I'm cooking." : "Don't put the fire out—we're still using it."
          : kind === "shutter-shut"
            ? "Leave the shutters open, we need the daylight."
            : `Keep out of our ${o.name.toLowerCase()}.`;
  if (kind === "rummage") witness.trust = Math.max(-10, witness.trust - 1);
  host.say(witness.id, line);
  host.event(`${witness.name} glances over. "${line}"`);
}

/** Executes a specialised indoor prop act (radio, lights, fires, windows, wheels, beds, shrine, map, clock, books, drinks, cat). */
export function performRoomAct(
  host: RoomPropHost,
  o: WorldObject,
  act: PropAct,
  secondary = false,
): { text: string; seconds: number; water?: boolean; rest?: number; feed?: number; sound?: "switch" | "radio" | "fire" | "shutter" | "drink" | "cat" | "rest" | "bird"; openInstrument?: InstrumentId; openComputer?: ComputerSite } {
  const room = host.interiorOf(o.pos.space);
  const kind = act.room!;
  if (kind === "radio" && o.prop === "room-tv") {
    if (secondary && o.open) {
      o.channel = (o.channel ?? 0) + 1;
      return { text: `You change the channel. ${tvBroadcast(host.setting, host.clock, o.channel)}`, seconds: 60, rest: 2, sound: "switch" };
    }
    o.open = !o.open;
    o.fired = host.clock;
    if (o.open) return { text: `You turn the television on. ${tvBroadcast(host.setting, host.clock, o.channel ?? 0)}`, seconds: 60, rest: 2, sound: "switch" };
    reactRoomProp(host, o, "radio-off");
    return { text: "You turn the television off.", seconds: 10, sound: "switch" };
  }
  if (kind === "radio") {
    if (secondary && o.open) {
      o.fired = host.clock;
      const slot = Math.floor(host.clock / 60) + (o.id.length * 7);
      return {
        text: `You nudge the tuning dial. ${radioBroadcast(host.setting, host.clock, host.seed, slot)}`,
        seconds: 60,
        rest: 2,
        sound: "radio",
      };
    }
    o.open = !o.open;
    o.fired = host.clock;
    if (!o.open) {
      reactRoomProp(host, o, "radio-off");
      return { text: "You click the radio dial off. The room settles into quiet.", seconds: 10, sound: "switch" };
    }
    const slot = Math.floor(host.clock / 120) + o.pos.x * 13 + o.pos.y;
    return {
      text: `You turn the radio on. The dial glows warm amber. ${radioBroadcast(host.setting, host.clock, host.seed, slot)}`,
      seconds: 60,
      rest: 2,
      sound: "radio",
    };
  }
  if (kind === "light") {
    o.open = !o.open;
    o.fired = host.clock;
    if (!o.open) reactRoomProp(host, o, "light-off");
    if (o.prop === "room-lamp" && isElectricLamp(o, room, host.year)) {
      return {
        text: o.open ? "You click the switch. Warm electric light fills the room." : "You switch off the lamp.",
        seconds: 10,
        sound: "switch",
      };
    }
    if (o.prop === "room-brazier") {
      return {
        text: o.open ? "You rake the charcoal and kindle the brazier until it glows warm." : "You bank the brazier down to grey ash.",
        seconds: 30,
        sound: "fire",
      };
    }
    if (o.prop === "room-tapers") {
      return {
        text: o.open ? "You touch flame to the tapers. Soft candlelight flickers across the walls." : "You pinch the tapers out; thin threads of wax smoke rise.",
        seconds: 20,
        sound: "fire",
      };
    }
    const label = o.prop === "room-lantern" ? "lantern" : "lamp";
    return {
      text: o.open ? `You light the ${label}. A steady warm glow spreads across the room.` : `You put out the ${label}.`,
      seconds: 20,
      sound: "fire",
    };
  }
  if (kind === "fire" && o.prop === "room-cooker") {
    o.open = !o.open;
    o.fired = host.clock;
    if (!o.open) reactRoomProp(host, o, "fire-off");
    return { text: o.open ? "You turn a ring on. It ticks and catches." : "You turn the cooker off.", seconds: 10, sound: "switch" };
  }
  if (kind === "fire") {
    if (secondary && o.open) {
      return { text: `You hold your hands out to the ${o.name.toLowerCase()}. Warmth sinks into your bones.`, seconds: 90, rest: 5, sound: "fire" };
    }
    o.open = !o.open;
    o.fired = host.clock;
    if (!o.open) {
      reactRoomProp(host, o, "fire-off");
      return { text: `You rake ash over the coals and bank the ${o.name.toLowerCase()} down.`, seconds: 30, sound: "fire" };
    }
    return { text: `You lay kindling and coax the ${o.name.toLowerCase()} back into a warm blaze.`, seconds: 60, rest: 3, sound: "fire" };
  }
  if (kind === "window") {
    if (secondary || !hasShutters(room)) {
      return { text: windowView(host, room), seconds: 20 };
    }
    o.open = !o.open;
    o.fired = host.clock;
    if (!o.open) {
      reactRoomProp(host, o, "shutter-shut");
      return { text: "You pull the wooden shutters closed and drop the latch.", seconds: 15, sound: "shutter" };
    }
    const smoky = (host.smoke?.(o.pos.space) ?? 0) > 0.15;
    return {
      text: smoky
        ? "You throw the shutters open. Smoke streams out into the open air."
        : `You throw the shutters open. ${windowView(host, room)}`,
      seconds: 15,
      sound: "shutter",
    };
  }
  if (kind === "wheel") {
    o.open = true;
    o.fired = host.clock;
    return {
      text: o.prop === "room-throw"
        ? "You kick the potter's wheel into a steady spin, feeling the flywheel catch its rhythm."
        : "You treadle the spinning wheel; the wooden rim whirs and twists a neat length of yarn.",
      seconds: 120,
    };
  }
  if (kind === "bed") {
    return { text: host.lieDown(o), seconds: 60, rest: 10, sound: "rest" };
  }
  if (kind === "shrine") {
    const wasLit = !!o.open;
    o.open = true;
    o.fired = host.clock;
    return { text: shrineLine(room, host.setting, wasLit), seconds: 120, rest: 4, sound: wasLit ? undefined : "fire" };
  }
  if (kind === "computer") {
    const site = MACHINE_SITES[o.prop ?? ""]?.[0] ?? "home";
    const text = site === "mainframe" ? "You go to the operator's console." : site === "home" || site === "office" ? "You sit down at the screen." : `You sit down at the ${(o.name ?? "machine").toLowerCase()}.`;
    return { text, seconds: 60, openComputer: site };
  }
  if (kind === "map") {
    return { text: mapLine(host), seconds: 60 };
  }
  if (kind === "clock") {
    return { text: `You glance at the clock. It shows ${formatClockTime(host.clock)}.`, seconds: 10 };
  }
  if (kind === "book" || kind === "desk") {
    return { text: bookReading(room, host.setting, host.clock, host.seed, kind === "desk"), seconds: kind === "desk" ? 120 : 180, rest: 3 };
  }
  if (kind === "drink") {
    return { text: drinkLine(o, room, host.setting), seconds: 45, water: true, rest: 2, sound: "drink" };
  }
  if (kind === "terrarium") {
    o.open = !o.open;
    o.fired = host.clock;
    if (o.prop === "room-fishtank") return { text: o.open ? "You switch on the tank light. The goldfish come up to the glass." : "You switch off the tank light. The fish drift down among the weed.", seconds: 10, sound: "switch" };
    if (o.prop === "room-fan") return { text: o.open ? "You switch on the fan. It starts to turn its head from side to side." : "You switch off the fan. The blades slow and stop.", seconds: 10, sound: "switch" };
    return {
      text: o.open
        ? "You click the brass heat lamp on. Warm golden light floods the glass terrarium, and a small green frog creeps onto the stone to bask."
        : "You switch off the terrarium's heat lamp. The damp ferns settle into cool green shade.",
      seconds: 10,
      sound: "switch",
    };
  }
  if (kind === "birdcage") {
    o.open = true;
    o.fired = host.clock;
    return {
      text: "You whistle softly by the brass bars. The songbird hops along its perch, flutters its wings, and answers with a bright cascade of notes.",
      seconds: 15,
      rest: 2,
      sound: "bird",
    };
  }
  if (kind === "instrument") {
    const inst = instrumentForProp(o.prop) ?? "piano";
    o.open = true;
    o.fired = host.clock;
    return { text: "", seconds: 0, openInstrument: inst };
  }
  if (kind === "meal") {
    const space = o.pos.space;
    if (!room || !isHomeTable(room, o)) {
      return { text: "You take a seat at the table and catch your breath.", seconds: 180, rest: 6 };
    }
    const meal = host.eatHomeMeal?.(space);
    if (!meal?.ate) {
      return { text: "You sit at the bare table for a quiet minute. There's nothing set out to eat right now.", seconds: 120, rest: 4 };
    }
    o.open = true;
    o.fired = host.clock;
    const kin = host.actors.filter(
      (a) =>
        a.kind === "human" &&
        !a.dead &&
        !a.terror &&
        a.pos.space === space &&
        !host.asleep(a, space, a.activity) &&
        !host.laidUp?.(a.id) &&
        (host.livesIn(a, space) || (host.playerHouseholdId && a.householdId === host.playerHouseholdId)),
    );
    for (const k of kin) k.trust = Math.min(100, k.trust + 2);
    if (kin.length) {
      const speaker = kin[Math.floor(random(host.seed, "meal-join", space, host.clock) * kin.length)];
      const lines = [
        "Pull up a seat — there's plenty left.",
        "Good to have everyone at the table.",
        "Eat while it's still warm.",
        "Pass the bread when you're ready.",
      ];
      host.say(speaker.id, lines[Math.floor(random(host.seed, "meal-line", speaker.id, host.clock) * lines.length)]);
    }
    const dish = meal.itemName ? ` of ${meal.itemName}` : "";
    const withWho = kin.length > 1 ? " with the family" : kin.length === 1 ? ` with ${kin[0].name}` : "";
    return {
      text: `You sit down for a warm meal${dish}${withWho}.`,
      seconds: 600,
      feed: meal.nutrition ?? 28,
      rest: 8,
      sound: "drink",
    };
  }
  // cat or dog
  const wasAwake = !!o.open;
  o.open = true;
  o.fired = host.clock;
  if (o.prop === "room-dog") {
    return {
      text: wasAwake
        ? "The dog leans happily against your knee, tail thumping on the woven mat."
        : "You scratch behind the dog's ears. It blinks awake, sits up, and wags its tail eagerly.",
      seconds: 20,
      rest: 2,
      sound: "cat",
    };
  }
  return {
    text: wasAwake
      ? "The cat leans into your hand, purring steadily, its tail flicking against the floor."
      : "You stroke the cat behind its ears. It stretches, blinks awake, and begins to purr.",
    seconds: 20,
    rest: 2,
    sound: "cat",
  };
}

function adjacentStand(host: RoomPropHost, o: Pick<WorldObject,"pos"|"size">, actorId: string, claimed?: Set<string>, allowed?: (p:Point)=>boolean): Point | undefined {
  const [w, h] = o.size ?? [1, 1];
  const candidates: Point[] = [];
  for (let x = o.pos.x; x < o.pos.x + w; x++) candidates.push({ x, y: o.pos.y + h });
  for (let y = o.pos.y; y < o.pos.y + h; y++) candidates.push({ x: o.pos.x - 1, y }, { x: o.pos.x + w, y });
  for (let x = o.pos.x; x < o.pos.x + w; x++) candidates.push({ x, y: o.pos.y - 1 });
  return candidates.find((pt) => {
    const pos = { ...pt, space: o.pos.space };
    if (claimed?.has(`${pt.x},${pt.y}`) || (allowed && !allowed(pt))) return false;
    if (pt.x === host.playerPos.x && pt.y === host.playerPos.y && o.pos.space === host.playerPos.space) return false;
    return !host.blocked(pt.x, pt.y, o.pos.space) && !host.actorAt(pos, actorId);
  });
}

function adjacentToPoint(host: RoomPropHost, pt: Point, space: string, actorId: string, claimed?: Set<string>): Point | undefined {
  const candidates: Point[] = [
    { x: pt.x, y: pt.y + 1 },
    { x: pt.x - 1, y: pt.y },
    { x: pt.x + 1, y: pt.y },
    { x: pt.x, y: pt.y - 1 },
    { x: pt.x, y: pt.y },
  ];
  return candidates.find((p) => {
    if (claimed?.has(`${p.x},${p.y}`)) return false;
    if (p.x === host.playerPos.x && p.y === host.playerPos.y && space === host.playerPos.space) return false;
    return !host.blocked(p.x, p.y, space) && !host.actorAt({ ...p, space }, actorId);
  });
}

function faceToward(from: Point, to: Point): 0 | 1 | 2 | 3 {
  const dx = to.x - from.x, dy = to.y - from.y;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
}

function sendActor(host: RoomPropHost, a: Actor, target: Position, opts: IndoorWalkGoal) {
  if (host.walkActor) {
    host.walkActor(a, target, opts);
    return;
  }
  host.moveActor(a, target);
  a.direction = opts.facing;
  a.activity = opts.activity;
  opts.onArrive?.();
}

const hasHomeQuarters = (room: InteriorLayout) =>
  !room.institution && !room.observance && !room.stage && (room.beds.length > 0 || !room.params.program);

const isHomeTable = (room: InteriorLayout, o: WorldObject) => {
  if (!hasHomeQuarters(room)) return false;
  if (room.params.program === "serve") {
    const rm = roomAt(room, o.pos.x, o.pos.y);
    return !rm || rm !== room.rooms[0];
  }
  return true;
};

const isBathVenue = (room: InteriorLayout) =>
  room.props.some((q) => q.kind === "pool") || /bath|hammam|onsen|thermae|sauna/i.test(room.profileId ?? "");

const isPublicVenue = (room: InteriorLayout) =>
  room.params.program === "serve" || room.params.program === "shop" || isBathVenue(room);

const DINING_KINDS = new Set(["stool", "chair", "bench", "cushions"]);
const LOUNGE_KINDS = new Set(["sofa", "armchair", "divan", "settle", "cushions"]);

function diningSeats(room: InteriorLayout): Spot[] {
  const allTables = room.props.filter((q) => q.kind === "table" || q.kind === "lowtable");
  const homeTables = room.params.program === "serve" ? allTables.filter((q) => (q.room ?? 0) !== 0) : allTables;
  const tables = homeTables.length ? homeTables : allTables;
  if (!tables.length) return [];
  const nearTable = (s: Spot) => tables.some((t) => {
    const tx = t.x + ROOM_ORIGIN, ty = t.y + ROOM_ORIGIN, tw = t.w, td = Math.max(1, t.d);
    const dx = Math.max(tx - s.x, 0, s.x - (tx + tw - 1));
    const dy = Math.max(ty - s.y, 0, s.y - (ty + td - 1));
    return dx + dy <= 1;
  });
  const onSeats = room.seats.filter((s) => s.on && DINING_KINDS.has(s.kind) && nearTable(s));
  if (onSeats.length) return onSeats;
  return room.seats.filter((s) => nearTable(s));
}

function tvViewingSpots(room: InteriorLayout, tvObj: WorldObject): Spot[] {
  const tvRoom = roomAt(room, tvObj.pos.x, tvObj.pos.y);
  const inSameRoom = (p: Point) => !tvRoom || roomAt(room, p.x, p.y) === tvRoom;
  const tvCenter = { x: tvObj.pos.x + ((tvObj.size?.[0] ?? 2) - 1) / 2, y: tvObj.pos.y };
  const lounge = room.seats
    .filter((s) => s.on && LOUNGE_KINDS.has(s.kind) && inSameRoom(s))
    .sort((a, b) => Math.hypot(a.x - tvCenter.x, a.y - tvCenter.y) - Math.hypot(b.x - tvCenter.x, b.y - tvCenter.y))
    .map((s) => ({ ...s, facing: s.kind === "sofa" || s.kind === "armchair" ? s.facing : faceToward(s, tvCenter) }));
  // Cozy floor spots on the living rug directly facing the television (especially for children!).
  const rugSpots: Spot[] = [];
  const rugs = room.props.filter((q) => q.kind === "rug" && inSameRoom({ x: q.x + ROOM_ORIGIN, y: q.y + ROOM_ORIGIN }));
  for (const rug of rugs) {
    for (let ry = rug.y + rug.d - 1; ry >= rug.y; ry--) {
      for (let rx = rug.x; rx < rug.x + rug.w; rx++) {
        const gx = rx + ROOM_ORIGIN, gy = ry + ROOM_ORIGIN;
        if (gy <= tvObj.pos.y || !room.walk.has(`${gx},${gy}`)) continue;
        rugSpots.push({ x: gx, y: gy, facing: faceToward({ x: gx, y: gy }, tvCenter), kind: "cushions", propId: -1, on: "floor" });
      }
    }
  }
  return [...lounge, ...rugSpots];
}

function playFloorSpots(room: InteriorLayout): Point[] {
  const out: Point[] = [];
  const add = (x: number, y: number) => {
    if (room.walk.has(`${x},${y}`) && !out.some((p) => p.x === x && p.y === y)) out.push({ x, y });
  };
  for (const q of room.props) {
    if (q.kind === "clutter" && (q.item === "toy" || q.item === "blocks")) {
      add(q.x + ROOM_ORIGIN, q.y + ROOM_ORIGIN);
      add(q.x + ROOM_ORIGIN + 1, q.y + ROOM_ORIGIN);
      add(q.x + ROOM_ORIGIN - 1, q.y + ROOM_ORIGIN);
    }
  }
  for (const q of room.props) {
    if (q.kind !== "rug") continue;
    const role = room.rooms[q.room ?? 0]?.role;
    if (role === "kitchen" || role === "store") continue;
    for (let dy = 0; dy < q.d; dy++) for (let dx = 0; dx < q.w; dx++) add(q.x + ROOM_ORIGIN + dx, q.y + ROOM_ORIGIN + dy);
  }
  return out;
}

function petLabel(o: WorldObject, feeding: boolean) {
  if (o.prop === "room-dog") return feeding ? "Feeding the dog" : "Petting the dog";
  if (o.prop === "room-cat") return feeding ? "Feeding the cat" : "Petting the cat";
  if (o.prop === "room-birdcage") return feeding ? "Feeding the songbird" : "Whistling to the songbird";
  if (o.prop === "room-fishtank") return feeding ? "Feeding the goldfish" : "Watching the goldfish";
  return "Tending the terrarium";
}

function petLine(o: WorldObject, feeding: boolean, roll: number) {
  if (o.prop === "room-dog") return feeding ? (roll < 0.5 ? "Dinner time, good boy." : "Here you go, eat up.") : "Good dog, settle down.";
  if (o.prop === "room-cat") return feeding ? (roll < 0.5 ? "Here you go, kitty." : "Fresh bowl for you.") : "Look at you purring.";
  if (o.prop === "room-birdcage") return "Fresh seed and water for you.";
  if (o.prop === "room-fishtank") return "Just a pinch of food for the fish.";
  return "Mist keeps the ferns green.";
}

/** Gentle autonomous room life & coordinated family routines: cooking for kids, shared family meals, kids playing, evening TV/hearth time, and feeding pets. */
export function tickRoomProps(host: RoomPropHost, space: string, room: InteriorLayout, lastSlot: Map<string, number>, immediate = false) {
  const slot = Math.floor(host.clock / 120);
  if (!immediate && lastSlot.get(space) === slot) return;
  lastSlot.set(space, slot);

  const props = host.objects.filter((o) => o.pos.space === space && o.prop && !o.carriedBy && !o.broken);
  if (!props.length) return;

  // Cats & dogs eventually curl back up for a nap (~20 min); spun craft wheels coast to a stop (~3 min); songbirds settle down.
  for (const o of props) {
    if ((o.prop === "room-cat" || o.prop === "room-dog" || o.prop === "room-birdcage") && o.open && host.clock - (o.fired ?? 0) >= 1200) o.open = false;
    if ((o.prop === "room-spinwheel" || o.prop === "room-throw") && o.open && host.clock - (o.fired ?? 0) >= 180) o.open = false;
  }

  const inRoom = host.actors.filter((a) => a.kind === "human" && !a.dead && !a.terror && a.pos.space === space);
  if (!inRoom.length) return;
  const awake = inRoom.filter((a) => !host.asleep(a, space, a.activity) && !host.laidUp?.(a.id));
  const hour = ((host.clock / 3600) % 24 + 24) % 24;
  const rain = host.rain();
  const dark = hour < 6 || hour >= 18 || room.params.windows === 0;
  const brightDay = hour >= 7 && hour < 17 && room.params.windows > 0;
  const untouched = (o: WorldObject) => host.clock - (o.fired ?? -9999) >= 1800;

  // Bedtime: if everyone in the house is asleep, shut off unattended lamps, fires, shutters, TVs, and radios.
  if (!awake.length) {
    for (const o of props) {
      if ((LIGHT_PROPS.has(o.prop!) || FIRE_PROPS.has(o.prop!) || o.prop === "room-radio" || o.prop === "room-tv" || (o.prop === "room-window" && hasShutters(room))) && o.open && untouched(o)) {
        o.open = false;
        o.fired = host.clock;
      }
    }
    return;
  }

  const home = awake.filter((a) => host.livesIn(a, space));
  const busy = (a: Actor) => !!a.terror || !!a.errand || host.conversing === a.id || host.walking?.(a.id) || host.mindsCounter(a, space, a.activity.toLowerCase());
  const freeHome = home.filter((a) => !busy(a));
  const freeActors = (home.length ? home : awake).filter((a) => !a.offRoutine && !busy(a));
  const helper = freeHome[0] ?? freeActors[0] ?? home[0] ?? awake[0];

  // Dusk / dawn lamp switching and storm/dusk shutters first.
  for (const o of props) {
    if (!untouched(o) || !LIGHT_PROPS.has(o.prop!)) continue;
    if (dark && !o.open) {
      const electric = isElectricLamp(o, room, host.year);
      const act = electric ? "Switching on the lamp" : "Lighting the lamp";
      o.open = true;
      o.fired = host.clock;
      if (!immediate) host.event(electric ? `${helper.name} switches on the lamp.` : `${helper.name} lights the ${o.name.toLowerCase()}.`);
      const spot = adjacentStand(host, o, helper.id);
      if (spot && !busy(helper)) {
        sendActor(host, helper, { ...spot, space }, { facing: faceToward(spot, o.pos), activity: act, immediate });
      }
      if (!immediate) return;
      break;
    }
    if (brightDay && o.open && o.prop !== "room-brazier") {
      o.open = false;
      o.fired = host.clock;
      if (!immediate) {
        const electric = isElectricLamp(o, room, host.year);
        host.event(electric ? `${helper.name} switches off the lamp.` : `${helper.name} puts out the ${o.name.toLowerCase()}.`);
        return;
      }
    }
  }
  for (const o of props) {
    if (!untouched(o)) continue;
    if (o.prop === "room-window" && hasShutters(room)) {
      const wantShut = hour >= 19 || hour < 6 || rain >= 0.4;
      if (wantShut && o.open) {
        o.open = false;
        o.fired = host.clock;
        if (!immediate) {
          host.event(rain >= 0.4 ? `${helper.name} pulls the shutters tight against the rain.` : `${helper.name} closes the shutters for the evening.`);
          return;
        }
      }
      if (!wantShut && !o.open && hour >= 6 && hour < 18 && rain < 0.35) {
        o.open = true;
        o.fired = host.clock;
        if (!immediate) {
          host.event(`${helper.name} throws the shutters open to the daylight.`);
          return;
        }
      }
    }
  }

  // Coordinated household routines for homes and live-in shopfront / tavern quarters.
  const ranHome = hasHomeQuarters(room) && freeHome.length > 0;
  const isVenue = isPublicVenue(room) && !room.institution && !room.observance && !room.stage;
  if (ranHome || isVenue) {
    if (!immediate && slot % 5 !== 0) return;
    const venueAssigned = isVenue
      ? runPublicVenueRoutine(host, space, room, props, awake, home, hour, slot, untouched, immediate)
      : new Set<string>();
    if (ranHome) {
      const domesticFree = freeHome.filter((a) => !venueAssigned.has(a.id) && !host.walking?.(a.id));
      if (domesticFree.length) runHouseholdRoutine(host, space, room, props, domesticFree, inRoom, hour, slot, untouched, immediate);
    }
    return;
  }

  // Other non-residential interiors (offices, temples, schools, halls): keep hearth kindled & gentle prop potter every ~12 minutes.
  for (const o of props) {
    if (!untouched(o)) continue;
    if (FIRE_PROPS.has(o.prop!) && !o.open && ((hour >= 6 && hour < 9) || (hour >= 17 && hour < 21))) {
      o.open = true;
      o.fired = host.clock;
      helper.activity = "Tending the fire";
      if (!immediate) host.event(`${helper.name} kindles the ${o.name.toLowerCase()}.`);
      return;
    }
  }
  if (!immediate && slot % 6 !== 0) return;
  if (!freeActors.length) return;
  const usable = props.filter((o) => NPC_PROPS.has(o.prop!));
  if (!usable.length) return;

  const actor = freeActors[Math.floor(random(host.seed, "room-npc", space, slot) * freeActors.length)];
  const target = usable[Math.floor(random(host.seed, "room-prop", space, slot) * usable.length)];
  const spot = adjacentStand(host, target, actor.id);
  if (spot) {
    sendActor(host, actor, { ...spot, space }, {
      facing: faceToward(spot, target.pos),
      activity: propInteractionActivity(host, target, hour, slot, untouched, immediate),
      immediate,
    });
  }
}

function propInteractionActivity(
  host: RoomPropHost,
  target: WorldObject,
  hour: number,
  slot: number,
  untouched: (o: WorldObject) => boolean,
  immediate: boolean,
): string {
  if (target.prop === "room-radio") {
    if (!target.open && hour >= 7 && hour < 22 && untouched(target)) {
      target.open = true;
      target.fired = host.clock;
      if (!immediate) host.event(`The radio comes on. ${radioBroadcast(host.setting, host.clock, host.seed, slot)}`);
    }
    return "Listening to the radio";
  }
  if (target.prop === "room-tv") {
    if (!target.open && hour >= 7 && hour < 23 && untouched(target)) {
      target.open = true;
      target.fired = host.clock;
      if (!immediate) host.event(`The television switches on. ${tvBroadcast(host.setting, host.clock, target.channel ?? 0)}`);
    }
    return "Watching television";
  }
  if (target.prop === "room-shrine") {
    target.open = true;
    target.fired = host.clock;
    return "Praying at the shrine";
  }
  if (target.prop === "room-scrolls" || target.prop === "room-desk" || target.prop === "room-computer")
    return target.prop === "room-computer" ? "At the computer" : target.prop === "room-desk" ? "Looking over papers" : "Reading";
  if (target.prop === "room-icebox" || target.prop === "room-fridge")
    return target.prop === "room-fridge" ? "Looking in the fridge" : "Checking the icebox";
  if (target.prop === "room-sink" || target.prop === "room-jars" || target.prop === "room-casks" || target.prop === "room-fountain" || target.prop === "room-basin")
    return "Getting a drink";
  if (target.prop === "room-map") return "Studying the map";
  if (target.prop === "room-clock") return "Checking the time";
  if (target.prop === "room-broom") return "Sweeping the floor";
  if (target.prop === "room-plant") return "Watering the plants";
  if (target.prop === "room-dresser") return "Tidying the cupboard";
  if (target.prop === "room-piano") return "Playing the piano";
  if (target.prop === "room-lute") return "Playing the lute";
  if (target.prop === "room-guitar") return "Playing the guitar";
  if (PET_PROPS.has(target.prop ?? "")) {
    target.open = true;
    target.fired = host.clock;
    return petLabel(target, hour < 9 || (hour >= 17 && hour < 19));
  }
  return "At home";
}

function runHouseholdRoutine(
  host: RoomPropHost,
  space: string,
  room: InteriorLayout,
  props: WorldObject[],
  freeHome: Actor[],
  allInRoom: Actor[],
  hour: number,
  slot: number,
  untouched: (o: WorldObject) => boolean,
  immediate: boolean,
) {
  const claimed = new Set<string>();
  const claim = (p: Point) => claimed.add(`${p.x},${p.y}`);
  const freeSpot = (p: Point, actorId: string) =>
    !claimed.has(`${p.x},${p.y}`) &&
    !(p.x === host.playerPos.x && p.y === host.playerPos.y && space === host.playerPos.space) &&
    !host.actorAt({ ...p, space }, actorId);

  const adults = freeHome.filter((a) => (a.age ?? 30) >= 14);
  const kids = freeHome.filter((a) => (a.age ?? 30) < 14);
  const hasKids = kids.length > 0 || allInRoom.some((a) => (a.age ?? 30) < 14);
  const sickMember = allInRoom.find((a) => host.laidUp?.(a.id));

  // Pick the household cook among awake adults (prefer homemaker/partner/elder at home).
  const cook = adults.find((a) => /householder|homemaker|mother|wife|grandmother/i.test(a.role)) ?? adults[0];
  const stove = props.find((o) => FIRE_PROPS.has(o.prop!));
  const hearth = props.find((o) => FIRE_PROPS.has(o.prop!) && o.prop !== "room-cooker") ?? props.find((o) => o.prop === "room-brazier");
  const tables = props.filter((o) => (o.prop === "room-table" || o.prop === "room-lowtable") && isHomeTable(room, o));
  const beds = props.filter((o) => o.prop === "room-bed");
  const shrine = props.find((o) => o.prop === "room-shrine");
  const fridge = props.find((o) => o.prop === "room-fridge" || o.prop === "room-icebox");
  const sink = props.find((o) => o.prop === "room-sink" || o.prop === "room-basin");
  const tv = props.find((o) => o.prop === "room-tv");
  const radio = props.find((o) => o.prop === "room-radio");
  const pets = props.filter((o) => PET_PROPS.has(o.prop!));
  const tableSeats = diningSeats(room);
  const playSpots = playFloorSpots(room);

  // Beat phase by time of day.
  const breakfastPrep = hour >= 5.7 && hour < 6.6;
  const breakfastMeal = hour >= 6.6 && hour < 7.8;
  const lunchPrep = hour >= 11.75 && hour < 12.5;
  const lunchMeal = hour >= 12.5 && hour < 13.3;
  const dinnerPrep = hour >= 17.5 && hour < 18.5;
  const dinnerMeal = hour >= 18.5 && hour < 19.75;
  const mealTime = breakfastMeal || lunchMeal || dinnerMeal;
  const afterDinnerCleanup = hour >= 19.75 && hour < 20.15;
  const eveningLounge = hour >= 19.85 && hour < 22;
  const kidsBedtimePrep = hour >= 20.8 && hour < 21.1;
  const petFeedWindow = (hour >= 6.0 && hour < 8.5) || (hour >= 17.0 && hour < 18.6);
  const sayRoll = random(host.seed, "house-say", space, Math.floor(slot / 10));
  const canSpeak = !immediate && slot % 10 === 0;
  let spoke = false;
  const maybeSay = (who: Actor, line: string) => {
    if (!canSpeak || spoke || sayRoll > 0.55) return;
    spoke = true;
    host.say(who.id, line);
  };

  // Sync steaming meal dishes on dining tables and dawn unmade bed state.
  for (const t of tables) {
    if (mealTime && !t.open) {
      t.open = true;
      t.fired = host.clock;
    } else if (!mealTime && t.open && (afterDinnerCleanup || untouched(t))) {
      t.open = false;
      t.fired = host.clock;
    }
  }
  if (hour >= 5.5 && hour < 6.2) {
    for (const b of beds) {
      if (b.open && untouched(b)) {
        b.open = false;
        b.fired = host.clock;
      }
    }
  }

  // Turn off the cooker outside cooking windows when nobody is tending it.
  if (stove && stove.prop === "room-cooker" && stove.open && !breakfastPrep && !lunchPrep && !dinnerPrep && untouched(stove)) {
    stove.open = false;
    stove.fired = host.clock;
  }

  // Roaming house cats and dogs: move gently between cozy spots (table at meals, hearth at night/cold, kids/rugs by day).
  if (immediate || slot % 8 === 0) {
    roamHousePets(host, space, room, props, tables, hearth, playSpots, mealTime, eveningLounge, slot);
  }

  const assigned = new Set<string>();

  // 1. Meal preparation (breakfast, lunch, dinner, or afternoon kids' snack).
  const snackPrep = hasKids && hour >= 15.0 && hour < 15.5;
  if ((breakfastPrep || lunchPrep || dinnerPrep || snackPrep) && cook) {
    const station = stove ?? fridge ?? sink;
    const spot = station && adjacentStand(host, station, cook.id, claimed);
    if (station && spot) {
      claim(spot);
      assigned.add(cook.id);
      const act = breakfastPrep
        ? (hasKids ? "Fixing breakfast for the children" : "Making breakfast")
        : lunchPrep
          ? (hasKids ? "Fixing lunch for the children" : "Making lunch")
          : snackPrep
            ? "Fixing a snack for the children"
            : (hasKids ? "Cooking dinner for the family" : "Cooking dinner");
      const fireSpot = room.fire.find((f) => f.x === spot.x && f.y === spot.y)
        ?? (FIRE_PROPS.has(station.prop!) ? { x: spot.x, y: spot.y, facing: faceToward(spot, station.pos), kind: "cooker" as const, propId: -1 } : undefined);
      sendActor(host, cook, { ...spot, space }, {
        facing: faceToward(spot, station.pos),
        activity: act,
        use: fireSpot ? { ...fireSpot, role: "fire", space, cooking: true } : undefined,
        onArrive: () => {
          if (FIRE_PROPS.has(station.prop!) && !station.open) {
            station.open = true;
            station.fired = host.clock;
          }
          const line = breakfastPrep
            ? (hasKids ? "Breakfast is almost ready, kids." : "Coffee and breakfast will be ready in a minute.")
            : snackPrep
              ? "Come get a bite to eat, kids."
              : "Wash your hands, dinner's nearly on the table.";
          maybeSay(cook, line);
        },
        immediate,
      });
    }
  }

  // 2. Family sitting down together for breakfast, lunch, or dinner!
  if ((breakfastMeal || lunchMeal || dinnerMeal) && tableSeats.length) {
    // Keep partnered couples together at the table, followed by elders and children.
    const diners = [...adults, ...kids].filter((a) => !assigned.has(a.id));
    for (const diner of diners) {
      const seat = tableSeats.find((s) => freeSpot(s, diner.id) && (s.on || !host.blocked(s.x, s.y, space)));
      if (!seat) break;
      claim(seat);
      assigned.add(diner.id);
      const hasPartnerHere = diners.some((o) => o !== diner && diner.relations?.some((r) => r.other === o.id && r.kind === "partner"));
      const act = breakfastMeal
        ? (diners.length > 1 ? "Having breakfast with the family" : "Eating breakfast")
        : lunchMeal
          ? "Having lunch"
          : hasPartnerHere
            ? "Sitting down for dinner together"
            : (diners.length > 1 ? "Having dinner with the family" : "Eating dinner");
      sendActor(host, diner, { x: seat.x, y: seat.y, space }, {
        facing: seat.facing as 0 | 1 | 2 | 3,
        activity: act,
        use: { ...seat, role: "seat", space },
        onArrive: () => {
          const r = random(host.seed, "meal-say", diner.id, slot);
          const lines = dinnerMeal
            ? ["Pass the bread, please.", "How did your day go?", "Eat up while it's still warm.", "This turned out really well."]
            : ["Good morning. Eat up before it gets cold.", "Want another slice of bread?", "Take your time, there's plenty."];
          maybeSay(diner, lines[Math.floor(r * lines.length)]);
        },
        immediate,
      });
    }
  }

  // 3. Washing up right after dinner.
  if (afterDinnerCleanup && sink && cook && !assigned.has(cook.id)) {
    const spot = adjacentStand(host, sink, cook.id, claimed);
    if (spot) {
      claim(spot);
      assigned.add(cook.id);
      sendActor(host, cook, { ...spot, space }, {
        facing: faceToward(spot, sink.pos),
        activity: "Washing up after dinner",
        onArrive: () => {
          if (stove && stove.prop === "room-cooker" && stove.open) {
            stove.open = false;
            stove.fired = host.clock;
          }
        },
        immediate,
      });
    }
  }

  // 4. Feeding pets in morning/evening window (one family member feeds the pet!).
  if (petFeedWindow && pets.length) {
    const feeder = freeHome.find((a) => !assigned.has(a.id) && (slot % 10 === 0 || !breakfastMeal && !dinnerMeal));
    const pet = pets[Math.floor(random(host.seed, "pet-pick", space, Math.floor(hour)) * pets.length)];
    const spot = feeder && adjacentStand(host, pet, feeder.id, claimed);
    if (feeder && spot) {
      claim(spot);
      assigned.add(feeder.id);
      sendActor(host, feeder, { ...spot, space }, {
        facing: faceToward(spot, pet.pos),
        activity: petLabel(pet, true),
        onArrive: () => {
          pet.open = true;
          pet.fired = host.clock;
          maybeSay(feeder, petLine(pet, true, random(host.seed, "pet-say", feeder.id, slot)));
        },
        immediate,
      });
    }
  }

  // 5. Tucking kids into bed (~20:50–21:05).
  if (kidsBedtimePrep && adults.length && allInRoom.some((a) => (a.age ?? 30) < 14)) {
    const parent = adults.find((a) => !assigned.has(a.id));
    const kidsBed = room.beds.find((b) => !!room.plan.rooms[room.props[b.propId]?.room ?? 0]?.childSleepsHere);
    const spot = parent && kidsBed && adjacentToPoint(host, kidsBed, space, parent.id, claimed);
    if (parent && kidsBed && spot) {
      claim(spot);
      assigned.add(parent.id);
      sendActor(host, parent, { ...spot, space }, {
        facing: faceToward(spot, kidsBed),
        activity: "Tucking the children in",
        onArrive: () => maybeSay(parent, "Time for sleep now. Good night."),
        immediate,
      });
    }
  }

  // 6. Evening TV / radio / hearth relaxation (~19:50–22:00)!
  if (eveningLounge) {
    const viewers = freeHome.filter((a) => !assigned.has(a.id));
    if (tv && viewers.length) {
      const spots = tvViewingSpots(room, tv);
      if (!tv.open && untouched(tv)) {
        tv.open = true;
        tv.fired = host.clock;
        if (!immediate) host.event(`${viewers[0].name} switches on the television. ${tvBroadcast(host.setting, host.clock, tv.channel ?? 0)}`);
      }
      for (const viewer of viewers) {
        const isChild = (viewer.age ?? 30) < 14;
        const preferred = isChild ? [...spots.filter((s) => s.on === "floor"), ...spots.filter((s) => s.on !== "floor")] : spots;
        const seat = preferred.find((s) => freeSpot(s, viewer.id) && (s.on || !host.blocked(s.x, s.y, space)));
        if (!seat) continue;
        claim(seat);
        assigned.add(viewer.id);
        sendActor(host, viewer, { x: seat.x, y: seat.y, space }, {
          facing: seat.facing as 0 | 1 | 2 | 3,
          activity: viewers.length > 1 ? "Watching television together" : "Watching television",
          use: { ...seat, role: "seat", space },
          onArrive: () => {
            const lines = ["Shh, this programme is starting.", "Did you hear what they said on the news?", "Turn it up just a bit."];
            maybeSay(viewer, lines[Math.floor(random(host.seed, "tv-say", viewer.id, slot) * lines.length)]);
          },
          immediate,
        });
      }
    } else if (viewers.length) {
      // Pre-TV evening: gather by the radio or warm hearth / irori / firepit for stories!
      if (radio && !radio.open && untouched(radio)) {
        radio.open = true;
        radio.fired = host.clock;
        if (!immediate) host.event(`${viewers[0].name} turns on the radio. ${radioBroadcast(host.setting, host.clock, host.seed, slot)}`);
      }
      if (!radio?.open && hearth && !hearth.open && untouched(hearth)) {
        hearth.open = true;
        hearth.fired = host.clock;
      }
      const focus = radio?.open ? radio.pos : hearth?.pos;
      const storyCircle = !radio?.open && !!hearth && viewers.length >= 2 && hour >= 19.75 && hour < 21.4;
      const elder = storyCircle ? [...viewers].sort((a, b) => (b.age ?? 30) - (a.age ?? 30))[0] : undefined;
      const baseSeats = [...room.seats]
        .filter((s) => s.on)
        .sort((a, b) => focus ? Math.hypot(a.x - focus.x, a.y - focus.y) - Math.hypot(b.x - focus.x, b.y - focus.y) : 0);
      const fireFloor: Spot[] = focus
        ? playSpots
            .filter((p) => Math.hypot(p.x - focus.x, p.y - focus.y) <= 4.5)
            .sort((a, b) => Math.hypot(a.x - focus.x, a.y - focus.y) - Math.hypot(b.x - focus.x, b.y - focus.y))
            .map((p) => ({ ...p, facing: faceToward(p, focus), kind: "cushions", propId: -1, on: "floor" }))
        : [];
      const orderedViewers = elder ? [elder, ...viewers.filter((v) => v !== elder)] : viewers;
      for (const viewer of orderedViewers) {
        const isChild = (viewer.age ?? 30) < 14;
        const pool = isChild && fireFloor.length ? [...fireFloor, ...baseSeats] : [...baseSeats, ...fireFloor];
        const seat = pool.find((s) => freeSpot(s, viewer.id) && (s.on !== "floor" || !host.blocked(s.x, s.y, space)));
        if (!seat) continue;
        claim(seat);
        assigned.add(viewer.id);
        const isTeller = viewer === elder;
        const act = radio?.open
          ? "Listening to the evening radio"
          : isTeller
            ? "Telling stories by the fire"
            : storyCircle
              ? "Listening to stories by the fire"
              : hearth
                ? "Warming by the fire"
                : "Relaxing for the evening";
        sendActor(host, viewer, { x: seat.x, y: seat.y, space }, {
          facing: focus ? faceToward(seat, focus) : (seat.facing as 0 | 1 | 2 | 3),
          activity: act,
          use: { ...seat, role: "seat", space },
          onArrive: isTeller
            ? () => {
                const stories = [
                  "Listen close — I'll tell you how your grandfather crossed the pass.",
                  "Every winter an old pedlar used to stop right at this door.",
                  "Stay by the fire and I'll finish the tale from last night.",
                  "The frost was so thick that year you could hear the beams crack.",
                ];
                maybeSay(viewer, stories[Math.floor(random(host.seed, "hearth-tale", viewer.id, slot) * stories.length)]);
              }
            : undefined,
          immediate,
        });
      }
    }
  }

  // 6b. Morning bed-making (06:45–10:00) and morning/dusk household shrine offerings.
  if (hour >= 6.75 && hour < 10.0) {
    const unmade = beds.find((b) => !b.open);
    const maker = adults.find((a) => !assigned.has(a.id));
    const spot = unmade && maker && adjacentStand(host, unmade, maker.id, claimed);
    if (unmade && maker && spot) {
      claim(spot);
      assigned.add(maker.id);
      sendActor(host, maker, { ...spot, space }, {
        facing: faceToward(spot, unmade.pos),
        activity: "Making the bed",
        onArrive: () => {
          unmade.open = true;
          unmade.fired = host.clock;
        },
        immediate,
      });
    }
  }
  if (shrine && ((hour >= 6.1 && hour < 8.5) || (hour >= 17.8 && hour < 19.5)) && untouched(shrine)) {
    const tender = adults.find((a) => !assigned.has(a.id));
    const spot = tender && adjacentStand(host, shrine, tender.id, claimed);
    if (tender && spot) {
      claim(spot);
      assigned.add(tender.id);
      const act = shrine.open ? "Paying respects at the shrine" : "Lighting the household shrine";
      sendActor(host, tender, { ...spot, space }, {
        facing: faceToward(spot, shrine.pos),
        activity: act,
        onArrive: () => {
          shrine.open = true;
          shrine.fired = host.clock;
        },
        immediate,
      });
    }
  }

  // 6c. Daytime parent-child craft or reading session (10:00–16:30).
  if (hour >= 10.0 && hour < 16.5 && random(host.seed, "teach-window", space, Math.floor(slot / 8)) < 0.42) {
    const teacher = adults.find((a) => !assigned.has(a.id));
    const pupil = kids.find((k) => !assigned.has(k.id));
    const station = props.find((o) => o.prop === "room-loom" || o.prop === "room-spinwheel" || o.prop === "room-throw" || o.prop === "room-desk" || o.prop === "room-scrolls" || o.prop === "room-table");
    if (teacher && pupil && station) {
      const tSpot = adjacentStand(host, station, teacher.id, claimed);
      if (tSpot) {
        claim(tSpot);
        const pSpot = adjacentStand(host, station, pupil.id, claimed) ?? adjacentToPoint(host, tSpot, space, pupil.id, claimed);
        if (pSpot) {
          claim(pSpot);
          assigned.add(teacher.id);
          assigned.add(pupil.id);
          const reading = station.prop === "room-desk" || station.prop === "room-scrolls";
          sendActor(host, teacher, { ...tSpot, space }, {
            facing: faceToward(tSpot, station.pos),
            activity: reading ? `Reading with ${pupil.name}` : `Showing ${pupil.name} the craft`,
            onArrive: () => maybeSay(teacher, reading ? "Take that line slowly — you've got it." : "Keep your hands steady and watch how I turn it."),
            immediate,
          });
          sendActor(host, pupil, { ...pSpot, space }, {
            facing: faceToward(pSpot, station.pos),
            activity: reading ? `Listening to ${teacher.name} read` : `Learning beside ${teacher.name}`,
            immediate,
          });
        }
      }
    }
  }

  // 6d. Condition-aware household worry when the family is short on food.
  if (hour >= 8.0 && hour < 18.0 && host.shortOnFood?.(space)) {
    const worrier = adults.find((a) => !assigned.has(a.id));
    const larder = fridge ?? props.find((o) => o.prop === "room-dresser" || o.prop === "room-chest") ?? tables[0];
    const spot = worrier && larder && adjacentStand(host, larder, worrier.id, claimed);
    if (worrier && larder && spot && random(host.seed, "short-worry", worrier.id, Math.floor(slot / 8)) < 0.45) {
      claim(spot);
      assigned.add(worrier.id);
      sendActor(host, worrier, { ...spot, space }, {
        facing: faceToward(spot, larder.pos),
        activity: "Counting the household stores",
        onArrive: () => maybeSay(worrier, "We'll need to stretch what's left until market day."),
        immediate,
      });
    }
  }

  // 7. Kids' indoor play routines (toys, blocks, playing with pets, afternoon cartoons, drawing at table, playing together!).
  for (const [ki, kid] of kids.entries()) {
    if (assigned.has(kid.id)) continue;
    const phase = Math.floor(slot / 6) + ki * 3;
    const roll = random(host.seed, "kid-play", kid.id, phase);

    // Afternoon cartoons on TV (15:15–17:20).
    if (tv && hour >= 15.25 && hour < 17.35 && roll < 0.45) {
      const spots = tvViewingSpots(room, tv);
      const preferred = [...spots.filter((s) => s.on === "floor"), ...spots.filter((s) => s.on !== "floor")];
      const seat = preferred.find((s) => freeSpot(s, kid.id) && (s.on || !host.blocked(s.x, s.y, space)));
      if (seat) {
        claim(seat);
        assigned.add(kid.id);
        sendActor(host, kid, { x: seat.x, y: seat.y, space }, {
          facing: seat.facing as 0 | 1 | 2 | 3,
          activity: "Watching cartoons",
          use: { ...seat, role: "seat", space },
          onArrive: () => {
            if (!tv.open && untouched(tv)) { tv.open = true; tv.fired = host.clock; }
          },
          immediate,
        });
        continue;
      }
    }

    // Playing with the house cat or dog!
    if (pets.length && roll >= 0.45 && roll < 0.68) {
      const pet = pets[Math.floor(random(host.seed, "kid-pet", kid.id, phase) * pets.length)];
      const spot = adjacentStand(host, pet, kid.id, claimed);
      if (spot) {
        claim(spot);
        assigned.add(kid.id);
        const label = pet.prop === "room-dog" ? "Playing with the dog" : pet.prop === "room-cat" ? "Playing with the cat" : petLabel(pet, false);
        sendActor(host, kid, { ...spot, space }, {
          facing: faceToward(spot, pet.pos),
          activity: label,
          onArrive: () => {
            pet.open = true;
            pet.fired = host.clock;
            maybeSay(kid, pet.prop === "room-dog" ? "Fetch! Good boy!" : "Here kitty, kitty!");
          },
          immediate,
        });
        continue;
      }
    }

    // Drawing / homework at the table or desk!
    if (tableSeats.length && roll >= 0.68 && roll < 0.84) {
      const seat = tableSeats.find((s) => freeSpot(s, kid.id) && (s.on || !host.blocked(s.x, s.y, space)));
      if (seat) {
        claim(seat);
        assigned.add(kid.id);
        sendActor(host, kid, { x: seat.x, y: seat.y, space }, {
          facing: seat.facing as 0 | 1 | 2 | 3,
          activity: host.year >= 1880 && hour >= 15 ? "Doing homework" : "Drawing at the table",
          use: { ...seat, role: "seat", space },
          immediate,
        });
        continue;
      }
    }

    // Playing with toys / building blocks / playing together on the rug!
    if (playSpots.length) {
      const idx = Math.floor(random(host.seed, "kid-spot", kid.id, phase) * playSpots.length);
      const pick = playSpots.slice(idx).concat(playSpots.slice(0, idx)).find((p) => freeSpot(p, kid.id) && !host.blocked(p.x, p.y, space));
      if (pick) {
        claim(pick);
        assigned.add(kid.id);
        const act = kids.length > 1 && roll < 0.25 ? "Playing together" : roll < 0.5 ? "Building with blocks" : "Playing with toys";
        sendActor(host, kid, { x: pick.x, y: pick.y, space }, {
          facing: (Math.floor(roll * 4) % 4) as 0 | 1 | 2 | 3,
          activity: act,
          onArrive: () => {
            const lines = ["Look what I built!", "Your turn!", "Catch me!", "Watch this!"];
            maybeSay(kid, lines[Math.floor(random(host.seed, "kid-say", kid.id, slot) * lines.length)]);
          },
          immediate,
        });
      }
    }
  }

  // 8. Daytime chores, tending sick family members, pet care, and reading/leisure for remaining adults.
  const choreProps = props.filter((o) => NPC_PROPS.has(o.prop!) && o.prop !== "room-clock");
  for (const [ai, adult] of adults.entries()) {
    if (assigned.has(adult.id)) continue;
    const phase = Math.floor(slot / 8) + ai * 5;
    const roll = random(host.seed, "adult-home", adult.id, phase);

    // Periodically check in on a sick family member in bed!
    if (sickMember && roll < 0.28) {
      const spot = adjacentToPoint(host, sickMember.pos, space, adult.id, claimed);
      if (spot) {
        claim(spot);
        assigned.add(adult.id);
        sendActor(host, adult, { ...spot, space }, {
          facing: faceToward(spot, sickMember.pos),
          activity: `Checking on ${sickMember.name}`,
          onArrive: () => maybeSay(adult, "How are you feeling? Stay in bed and rest."),
          immediate,
        });
        continue;
      }
    }

    // Rotate through real home chores & props (sweeping, plants, fridge, sink, pets, books, desk, radio, piano/guitar).
    if (choreProps.length) {
      const pickIdx = Math.floor(random(host.seed, "adult-prop", adult.id, phase) * choreProps.length);
      let matched = false;
      for (let k = 0; k < choreProps.length; k++) {
        const target = choreProps[(pickIdx + k) % choreProps.length];
        const spot = adjacentStand(host, target, adult.id, claimed);
        if (!spot) continue;
        claim(spot);
        assigned.add(adult.id);
        sendActor(host, adult, { ...spot, space }, {
          facing: faceToward(spot, target.pos),
          activity: propInteractionActivity(host, target, hour, slot + ai, untouched, immediate),
          onArrive: () => {
            if (PET_PROPS.has(target.prop ?? "")) {
              maybeSay(adult, petLine(target, false, roll));
            }
          },
          immediate,
        });
        matched = true;
        break;
      }
      if (matched) continue;
    }

    // Fallback: take a comfortable seat in the living room or hall.
    const seat = room.seats.find((s) => s.on && freeSpot(s, adult.id));
    if (seat) {
      claim(seat);
      assigned.add(adult.id);
      sendActor(host, adult, { x: seat.x, y: seat.y, space }, {
        facing: seat.facing as 0 | 1 | 2 | 3,
        activity: "Resting at home",
        use: { ...seat, role: "seat", space },
        immediate,
      });
    } else if (adult.activity === "Making the bed" && hour >= 10.5) {
      adult.activity = "At home";
    }
  }
}

function roamHousePets(
  host: RoomPropHost,
  space: string,
  room: InteriorLayout,
  props: WorldObject[],
  tables: WorldObject[],
  hearth: WorldObject | undefined,
  playSpots: Point[],
  mealTime: boolean,
  eveningLounge: boolean,
  slot: number,
) {
  const roamers = props.filter((o) => (o.prop === "room-cat" || o.prop === "room-dog") && host.clock - (o.fired ?? -9999) >= 300);
  if (!roamers.length) return;
  const blockedTiles = new Set<string>([`${room.exit.x},${room.exit.y}`, `${room.entry.x},${room.entry.y}`, ...room.locks]);
  for (const o of props) {
    if (o.prop === "room-cat" || o.prop === "room-dog") continue;
    const [w, h] = o.size ?? [1, 1];
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) blockedTiles.add(`${o.pos.x + dx},${o.pos.y + dy}`);
  }
  const canRestAt = (p: Point) => {
    const k = `${p.x},${p.y}`;
    if (!room.walk.has(k) || blockedTiles.has(k)) return false;
    if (p.x === host.playerPos.x && p.y === host.playerPos.y && space === host.playerPos.space) return false;
    return !host.actorAt({ ...p, space }, "");
  };
  const cold = (host.temp?.() ?? 15) <= 8;
  const used = new Set<string>();
  for (const pet of roamers) {
    const anchor = mealTime && tables[0]
      ? tables[0].pos
      : (eveningLounge || cold) && hearth
        ? hearth.pos
        : playSpots.length
          ? playSpots[Math.floor(random(host.seed, "pet-roam", pet.id, Math.floor(slot / 8)) * playSpots.length)]
          : undefined;
    if (!anchor) continue;
    const candidates: Point[] = [];
    for (const k of room.walk) {
      const [x, y] = k.split(",").map(Number);
      if (used.has(k) || !canRestAt({ x, y })) continue;
      if (Math.hypot(x - anchor.x, y - anchor.y) <= 3.5) candidates.push({ x, y });
    }
    if (!candidates.length) continue;
    candidates.sort((a, b) => Math.hypot(a.x - anchor.x, a.y - anchor.y) - Math.hypot(b.x - anchor.x, b.y - anchor.y));
    const pick = candidates[Math.floor(random(host.seed, "pet-cell", pet.id, Math.floor(slot / 8)) * Math.min(4, candidates.length))];
    used.add(`${pick.x},${pick.y}`);
    pet.pos = { x: pick.x, y: pick.y, space };
    if (mealTime && pet.prop === "room-dog") pet.open = true;
    else if ((eveningLounge || cold) && hearth) pet.open = false;
  }
}

function runPublicVenueRoutine(
  host: RoomPropHost,
  space: string,
  room: InteriorLayout,
  props: WorldObject[],
  awake: Actor[],
  home: Actor[],
  hour: number,
  slot: number,
  untouched: (o: WorldObject) => boolean,
  immediate: boolean,
): Set<string> {
  const claimed = new Set<string>();
  const assigned = new Set<string>();
  const claim = (p: Point) => claimed.add(`${p.x},${p.y}`);
  const freeSpot = (p: Point, actorId: string) =>
    !claimed.has(`${p.x},${p.y}`) &&
    !(p.x === host.playerPos.x && p.y === host.playerPos.y && space === host.playerPos.space) &&
    !host.actorAt({ ...p, space }, actorId);

  const busy = (a: Actor) => !!a.terror || !!a.errand || host.conversing === a.id || host.walking?.(a.id);
  const canSpeak = !immediate && slot % 10 === 0;
  const sayRoll = random(host.seed, "venue-say", space, Math.floor(slot / 10));
  let spoke = false;
  const maybeSay = (who: Actor, line: string) => {
    if (!canSpeak || spoke || sayRoll > 0.5) return;
    spoke = true;
    host.say(who.id, line);
  };

  // Keep fires kindled in serving halls and bathhouses.
  const hearth = props.find((o) => FIRE_PROPS.has(o.prop!) && o.prop !== "room-cooker") ?? props.find((o) => FIRE_PROPS.has(o.prop!));
  if (hearth && !hearth.open && untouched(hearth) && (hour < 10 || hour >= 16 || isBathVenue(room))) {
    hearth.open = true;
    hearth.fired = host.clock;
  }

  const phase = Math.floor(slot / 5);
  const barStyle = room.params.styles.bar ?? "";
  const culture = host.setting?.culture ?? "";
  const isTeaVenue = /tea|coffee/i.test(barStyle) || (/east-asian|north-african|west-asian/i.test(culture) && !/pub|saloon|tavern/i.test(barStyle));

  // 1. Bathhouses / Hammams / Onsen.
  if (isBathVenue(room)) {
    const staff = awake.filter((a) => !busy(a) && (a.staff === space || host.livesIn(a, space)));
    const bathers = awake.filter((a) => !busy(a) && !staff.includes(a));
    const basin = props.find((o) => o.prop === "room-basin" || o.prop === "room-fountain");
    const linen = props.find((o) => o.prop === "room-chest" || o.prop === "room-dresser");
    for (const [si, keeper] of staff.entries()) {
      const cycle = (phase + si) % 3;
      const target = cycle === 0 ? (hearth ?? basin ?? linen) : cycle === 1 ? (basin ?? linen ?? hearth) : (linen ?? hearth ?? basin);
      const spot = target && adjacentStand(host, target, keeper.id, claimed);
      if (!target || !spot) continue;
      claim(spot);
      assigned.add(keeper.id);
      const act = target === hearth ? "Stoking the bath furnace" : target === basin ? "Checking the bath water" : "Setting out fresh linens";
      sendActor(host, keeper, { ...spot, space }, { facing: faceToward(spot, target.pos), activity: act, immediate });
    }
    const pool = room.props.find((q) => q.kind === "pool");
    const poolCenter = pool ? { x: pool.x + ROOM_ORIGIN + pool.w / 2, y: pool.y + ROOM_ORIGIN + pool.d / 2 } : undefined;
    const seats = [...room.seats].sort((a, b) =>
      poolCenter ? Math.hypot(a.x - poolCenter.x, a.y - poolCenter.y) - Math.hypot(b.x - poolCenter.x, b.y - poolCenter.y) : 0,
    );
    for (const [bi, bather] of bathers.entries()) {
      const seat = seats.find((s) => freeSpot(s, bather.id) && (s.on || !host.blocked(s.x, s.y, space)));
      if (!seat) continue;
      claim(seat);
      assigned.add(bather.id);
      const act = (phase + bi) % 3 === 0 ? "Chatting in the steam" : (phase + bi) % 3 === 1 ? "Soaking in the warm bath" : "Resting after the bath";
      sendActor(host, bather, { x: seat.x, y: seat.y, space }, {
        facing: poolCenter ? faceToward(seat, poolCenter) : (seat.facing as 0 | 1 | 2 | 3),
        activity: act,
        use: { ...seat, role: "seat", space },
        onArrive: () => {
          const lines = ["Just the heat I needed after a long week.", "The water's hot today.", "My shoulders feel lighter already."];
          maybeSay(bather, lines[Math.floor(random(host.seed, "bath-say", bather.id, phase) * lines.length)]);
        },
        immediate,
      });
    }
    return assigned;
  }

  // 2. Serving Venues (taverns, inns, teahouses, cafés, diners, speakeasies).
  if (room.params.program === "serve") {
    const isGuest = (a: Actor) => !!host.isGuest?.(a.id);
    const minders = awake.filter((a) => !busy(a) && !isGuest(a) && host.mindsCounter(a, space, a.activity.toLowerCase()));
    const floorHelpers = awake.filter(
      (a) => !busy(a) && !isGuest(a) && !minders.includes(a) && (a.staff === space || (home.includes(a) && (a.age ?? 30) >= 14 && (minders.length > 0 || roomAt(room, a.pos.x, a.pos.y) === room.rooms[0]))),
    );
    const patrons = awake.filter((a) => !busy(a) && !minders.includes(a) && (isGuest(a) || (!home.includes(a) && a.staff !== space)));

    // Keep the counter keeper behind the bar (never disrupting buying/misplaced), animating lively bar work.
    for (const [mi, minder] of minders.entries()) {
      const barActs = isTeaVenue
        ? ["Pouring drinks", "Wiping down the counter", "Rinsing the cups", "Minding the bar"]
        : host.year >= 1650
          ? ["Pouring drinks", "Wiping down the counter", "Polishing glasses", "Minding the bar"]
          : ["Pouring drinks", "Wiping down the counter", "Rinsing the cups", "Minding the bar"];
      minder.activity = barActs[(phase + mi) % barActs.length];
      assigned.add(minder.id);
      if (patrons.length || host.playerPos.space === space) {
        const lines = isTeaVenue
          ? ["Fresh pot of tea on the brazier.", "Take any seat you like.", "Warm cup to take the chill off?"]
          : ["What can I pour you?", "Fresh barrel tapped this morning.", "Take any open seat — I'll be right with you."];
        maybeSay(minder, lines[Math.floor(random(host.seed, "bar-say", minder.id, phase) * lines.length)]);
      }
    }

    // Seat patrons in the taproom (room 0) and coordinate table clusters for toasting, games, stories, or music.
    const taproomSeats = room.seats.filter((s) => {
      const rm = roomAt(room, s.x, s.y);
      return !rm || rm === room.rooms[0];
    });
    const seats = taproomSeats.length ? taproomSeats : room.seats;
    const seatedPatrons: { actor: Actor; seat: Spot }[] = [];
    for (const patron of patrons) {
      if (isGuest(patron)) {
        // Road/hosting guests keep the seat hosting.ts gave them so orders and tabs stay intact.
        const current = seats.find((s) => s.x === patron.pos.x && s.y === patron.pos.y);
        if (current) {
          claim(current);
          seatedPatrons.push({ actor: patron, seat: current });
        }
        continue;
      }
      const current = seats.find((s) => s.x === patron.pos.x && s.y === patron.pos.y);
      const seat = (current && !claimed.has(`${current.x},${current.y}`) ? current : undefined)
        ?? seats.find((s) => freeSpot(s, patron.id) && (s.on || !host.blocked(s.x, s.y, space)));
      if (!seat) continue;
      claim(seat);
      seatedPatrons.push({ actor: patron, seat });
    }
    const musicLive = props.some((o) => (o.prop === "room-piano" || o.prop === "room-lute" || o.prop === "room-guitar") && o.open);
    const gameLabel = host.year >= 1700 ? "Playing cards at the table" : "Playing dice at the table";
    for (const [pi, { actor: patron, seat }] of seatedPatrons.entries()) {
      if (isGuest(patron)) continue;
      const mates = seatedPatrons.filter((other) => other.actor !== patron && Math.hypot(other.seat.x - seat.x, other.seat.y - seat.y) <= 2.6);
      const beat = (phase + Math.floor(random(host.seed, "patron-beat", patron.id, Math.floor(phase / 2)) * 4) + pi) % 4;
      const act = musicLive && beat === 3
        ? "Listening to the music"
        : mates.length > 0
          ? (beat === 0 ? "Toasting at the table" : beat === 1 ? gameLabel : "Swapping stories over drinks")
          : (beat === 0 ? "Sipping a drink" : hearth && beat === 1 ? "Warming by the fire" : "Watching the room");
      const sameTile = patron.pos.x === seat.x && patron.pos.y === seat.y;
      sendActor(host, patron, { x: seat.x, y: seat.y, space }, {
        facing: seat.facing as 0 | 1 | 2 | 3,
        activity: act,
        use: { ...seat, role: "seat", space },
        onArrive: () => {
          const lines = isTeaVenue
            ? ["Pour another cup while the pot's hot.", "Sit a while — there's no rush today.", "Heard the market road is busy this week."]
            : act === gameLabel
              ? ["Roll them again — you can't get that lucky twice.", "Your turn, let's see what you've got.", "Fair play, that round is yours."]
              : ["Cheers — to dry boots and full purses.", "Heard the road north is muddy clear to the ford.", "Best brew in town, whatever people say."];
          maybeSay(patron, lines[Math.floor(random(host.seed, "patron-say", patron.id, phase) * lines.length)]);
        },
        immediate: immediate || sameTile,
      });
    }

    // Active floor server / helper (or off-hours keeper): carries drinks to occupied tables, draws from casks, sweeps taproom!
    const caskOrFire = props.find((o) => o.prop === "room-casks" || o.prop === "room-tankards") ?? hearth;
    const broom = props.find((o) => o.prop === "room-broom");
    const tapTables = props.filter((o) => (o.prop === "room-table" || o.prop === "room-lowtable") && roomAt(room, o.pos.x, o.pos.y) === room.rooms[0]);
    for (const [hi, helper] of floorHelpers.entries()) {
      // Leave home family helpers free for home meals/chores unless they are staff or there are seated patrons to serve.
      if (home.includes(helper) && helper.staff !== space && !seatedPatrons.length && minders.length > 0) continue;
      if (seatedPatrons.length) {
        const serveStep = (phase + hi) % 3;
        if (serveStep === 0 && caskOrFire) {
          const spot = adjacentStand(host, caskOrFire, helper.id, claimed);
          if (spot) {
            claim(spot);
            assigned.add(helper.id);
            sendActor(host, helper, { ...spot, space }, {
              facing: faceToward(spot, caskOrFire.pos),
              activity: caskOrFire === hearth ? "Checking the kitchen pot" : "Drawing fresh drinks",
              immediate,
            });
            continue;
          }
        }
        const targetPatron = seatedPatrons[(phase + hi) % seatedPatrons.length];
        const spot = adjacentToPoint(host, targetPatron.seat, space, helper.id, claimed);
        if (spot) {
          claim(spot);
          assigned.add(helper.id);
          const act = serveStep === 2 ? "Clearing empty cups" : "Serving drinks at the table";
          sendActor(host, helper, { ...spot, space }, {
            facing: faceToward(spot, targetPatron.seat),
            activity: act,
            onArrive: () => maybeSay(helper, isTeaVenue ? "Fresh tea for the table." : "Fresh round for the table."),
            immediate,
          });
          continue;
        }
      } else {
        const choreTarget = (phase + hi) % 2 === 0 ? (tapTables[0] ?? broom ?? caskOrFire) : (broom ?? caskOrFire ?? tapTables[0]);
        const spot = choreTarget && adjacentStand(host, choreTarget, helper.id, claimed);
        if (choreTarget && spot) {
          claim(spot);
          assigned.add(helper.id);
          const act = choreTarget === broom ? "Sweeping the taproom" : choreTarget === caskOrFire ? "Checking the casks" : "Wiping down the tables";
          sendActor(host, helper, { ...spot, space }, { facing: faceToward(spot, choreTarget.pos), activity: act, immediate });
        }
      }
    }
    return assigned;
  }

  // 3. Shops (draperies, bakeries, grocers, apothecaries, general stores).
  if (room.params.program === "shop") {
    const minders = awake.filter((a) => !busy(a) && host.mindsCounter(a, space, a.activity.toLowerCase()));
    const shopRoom = room.rooms[0];
    const inShop = (o: WorldObject) => !shopRoom || roomAt(room, o.pos.x, o.pos.y) === shopRoom;
    const stockProps = props.filter((o) => inShop(o) && (o.prop === "room-stock" || o.prop === "room-goods" || o.prop === "room-dresser" || o.prop === "room-crate" || o.prop === "room-counter"));
    for (const [mi, minder] of minders.entries()) {
      const shopActs = ["Minding the counter", "Sorting the stock", "Checking the ledger", "Wrapping parcels"];
      minder.activity = shopActs[(phase + mi) % shopActs.length];
      assigned.add(minder.id);
    }
    const helpers = awake.filter((a) => !busy(a) && !minders.includes(a) && a.staff === space);
    for (const [hi, helper] of helpers.entries()) {
      const target = stockProps[(phase + hi) % Math.max(1, stockProps.length)];
      const spot = target && adjacentStand(host, target, helper.id, claimed);
      if (target && spot) {
        claim(spot);
        assigned.add(helper.id);
        sendActor(host, helper, { ...spot, space }, {
          facing: faceToward(spot, target.pos),
          activity: (phase + hi) % 2 === 0 ? "Straightening the shelves" : "Checking the stock",
          immediate,
        });
      }
    }
    const counter = room.props.find(q => q.kind === "shopcounter" && (!shopRoom || room.rooms[q.room ?? 0] === shopRoom));
    const displays = room.props.filter(q => q.kind === "display" && (!shopRoom || room.rooms[q.room ?? 0] === shopRoom));
    const browsers = awake.filter((a) => !busy(a) && !minders.includes(a) && !home.includes(a) && a.staff !== space);
    for (const [bi, browser] of browsers.entries()) {
      const shelf = stockProps[(phase + bi * 2) % Math.max(1, stockProps.length)];
      const piece = displays.length ? displays[(phase+bi)%displays.length] : counter;
      const target = piece ? {pos:{x:piece.x+ROOM_ORIGIN,y:piece.y+ROOM_ORIGIN,space},size:[piece.w,Math.max(1,piece.d)] as [number,number]} : shelf;
      const spot = target && adjacentStand(host,target,browser.id,claimed,
        p => (!counter || p.y>counter.y+ROOM_ORIGIN) && room.walk.has(`${p.x},${p.y}`));
      if (target && spot) {
        claim(spot);
        assigned.add(browser.id);
        sendActor(host, browser, { ...spot, space }, {
          facing: faceToward(spot, target.pos),
          activity: (phase + bi) % 2 === 0 ? "Browsing the shelves" : "Examining the wares",
          onArrive: () => {
            const lines = ["Good quality this season.", "Just having a look round, thanks.", "How much for a bundle of this?"];
            maybeSay(browser, lines[Math.floor(random(host.seed, "shop-say", browser.id, phase) * lines.length)]);
          },
          immediate,
        });
      }
    }
  }
  return assigned;
}
