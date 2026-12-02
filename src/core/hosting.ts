import { hawkers, inspectorFor, type HouseKind } from "../content/economy/houses";
import type { Menu } from "../content/economy/menus";
import { propDefs } from "../content/props/catalog";
import type { WorldSetting } from "../content/geography/types";
import type { Wayfarer } from "../content/wayfarers";
import { random } from "./random";
import type { SkillId } from "./skills";
import type { Actor, GameEvent, Household, Point, Position, Snapshot, WorldObject } from "./types";

/**
 * A day kept for whoever comes in. People arrive, ask for things, wait and
 * leave; the keeper answers by fetching and carrying, by the chores done
 * before they came, and by what the house charges. Nothing here asks a
 * question. A trade gets this day by naming a `HouseKind` in its recipe, and
 * the engine supplies the room through `HouseHost`.
 */

/** What a house sells: from the bar (drink, cold food) or from the pot over the fire. */
export type Fare = { name: string; from: "bar" | "pot"; price: number; drink: boolean; strong: boolean };
export const fareOf = (menu: Menu): Fare[] =>
  menu.dishes.map((d) => ({ name: d.name, from: (d.fills ?? 0) >= 30 ? "pot" : "bar", price: d.price / menu.coin, drink: !d.fills, strong: !!d.strong }));

/** How a traveller differs from the rest of the room. */
export const quirks = ["song", "tidings", "generous", "forgetful", "runner", "sour"] as const;
export type Quirk = (typeof quirks)[number];

export type Want = { kind: "bar" | "pot" | "bed"; dish: string; since: number; grumbled?: true };
export type Caller = {
  /** A traveller, generated from this; a neighbour has none. */
  guest?: { dress: string; label: string; sex: "male" | "female"; age: number; night: boolean; party?: number };
  from: number;
  until: number;
  want?: Want;
  /** The clock before which they ask for nothing more. */
  next: number;
  /** What they owe, in coins and parts of a coin. */
  tab: number;
  had: number;
  /** Strong drinks had, which is what quarrels come from. */
  strong?: number;
  mood: number;
  quirk?: Quirk;
  lodged?: true;
  /** A quirk that has played. */
  played?: true;
  /** Making for the door with the tab unpaid, until this clock. */
  bolting?: number;
  /** The keeper was in the room while they were. */
  seen?: true;
  /** On their feet: coming in to a seat, or going out by the door. */
  walk?: "in" | "out";
  /** A neighbour who has been and gone today. */
  gone?: true;
  /** Come to sell, not to buy: so many of a thing, for so much. */
  sells?: { item: string; n: number; price: number };
  /** Here to taste the drink and read the board. */
  official?: true;
  /** Squaring up to this other caller. */
  angry?: string;
};
export type House = {
  day: number;
  space: string;
  callers: Record<string, Caller>;
  /** Dishes in the keeper's hands. */
  tray: string[];
  /** `good`: meat, fish or seasoning in it, which people notice. */
  pot?: { ready: number; left: number; good?: true };
  /** Measures of drink left in the house. */
  cask: number;
  /** Potfuls of provisions put by, and how many of them are meat or fish. */
  larder: number;
  fine: number;
  /** Paid over the day, and what the drink and bread drawn cost to make. */
  till: number;
  costs: number;
  /** What callers left over their tabs. */
  tips: number;
  served: number;
  lost: number;
  /** Mud and spills on the floor, 0 to 10. */
  dirt: number;
  /** Beds slept in and not yet made. */
  beds: number;
  /** The board: cheap, fair or dear. */
  price: -1 | 0 | 1;
  /** The drink was stretched with water this morning. */
  watered?: true;
  /** How the house is spoken of, 0 to 1. It decides how many come tomorrow. */
  repute: number;
  /** What has happened today, each once. */
  done: string[];
  /** A quarrel that breaks into a fight at this clock unless someone steps in. */
  quarrel?: number;
  closed?: true;
};

export const TRAY = 4;
export const POT_BOWLS = 8;
export const POT_MINUTES = 40;
/** Minutes a caller waits before grumbling, and twice this before giving up. */
export const PATIENCE = 30;
const PRICE = { [-1]: 0.75, 0: 1, 1: 1.35 } as const;
const boardWord = { [-1]: "cheap", 0: "fair", 1: "dear" } as const;
const HOUR = 3600;

export type Hosting = {
  household: Household;
  space: string;
  room: { entry: Point; regulars?: { hours: [number, number] } };
  menu: Menu;
  fare: Fare[];
  kind: HouseKind;
  /** The keeper is in the room. */
  here: boolean;
  /** Their own house: its prices, stock, till and name are theirs. */
  owner: boolean;
  /** The day's work is still open. */
  working: boolean;
};
export type HouseHost = {
  state: Snapshot;
  setting: WorldSetting;
  event(text: string, kind?: GameEvent["kind"], at?: Position): void;
  say(who: string, text: string): void;
  cue(id: string, kind: "pay" | "take", at: Position): void;
  actor(id: string): Actor | undefined;
  regard(a: Actor, delta: number): void;
  grantXp(skill: SkillId, n: number): void;
  skill(skill: SkillId): number;
  advance(seconds: number): void;
  face(a: Actor): void;
  /** One step of coming in to a seat or going out by the door; true once there. */
  arrive(a: Actor): boolean;
  depart(a: Actor): boolean;
  /** Puts someone where the label belongs, a bed for "Sleeping"; true if they got a bed. */
  place(a: Actor, label: string): boolean;
  stand(a: Actor, at: Point): void;
  /** The room's people have changed. */
  refresh(): void;
  /** The neighbours who would be in the room at this hour. */
  regulars(): readonly string[];
  /** What one of an item is worth here today, in coins. */
  worth(item: string): number;
  itemName(item: string): string | undefined;
  money(coins: number): string | undefined;
  cold(clock: number): boolean;
  wet(clock: number): boolean;
  market(clock: number): boolean;
  wayfarers(): readonly Wayfarer[];
  /** The household makes its own drink, so the cask fills overnight and each measure costs its grain. */
  brews(): boolean;
  sound(kind: "drink" | "fire"): void;
};
export type HouseAct = { label: string; enabled: boolean; reason?: string; run: () => void | "close" };

const r = (seed: string, ...k: (string | number)[]) => random(seed, "house", ...k);

/** The day's travellers: when each comes in, how long they stay, and what is
 * odd about them. `busy` is 1 on a plain day in a town. */
export function travellers(seed: string, space: string, day: number, kinds: readonly Wayfarer[], busy: number, lodges = true): Record<string, Caller> {
  const roll = (...k: (string | number)[]) => r(seed, space, day, ...k);
  const out: Record<string, Caller> = {};
  if (!kinds.length) return out;
  const total = kinds.reduce((n, w) => n + w.weight, 0);
  const kind = (k: string | number) => {
    let at = roll("kind", k) * total;
    return kinds.find((w) => (at -= w.weight) < 0) ?? kinds[0];
  };
  const add = (i: number, w: Wayfarer, at: number, party?: number) => {
    const hour = (at / HOUR) % 24, night = lodges && hour >= 15 && roll("night", i) < 0.6;
    const q = roll("quirk", i);
    out[`guest-${space}-${day}-${i}`] = {
      guest: { dress: w.dress, label: w.label, sex: roll("sex", i) < w.women ? "female" : "male", age: 18 + Math.floor(roll("age", i) ** 1.4 * 45), night, ...(party !== undefined ? { party } : {}) },
      from: at,
      until: night ? (day + 1) * 86400 + (5 + roll("wake", i) * 3) * HOUR : at + (0.75 + roll("stay", i) * 2) * HOUR,
      next: at + (2 + roll("first", i) * 8) * 60,
      tab: 0, had: 0, mood: 0,
      ...(q < 0.36 ? { quirk: quirks[Math.floor((q / 0.36) * quirks.length)] } : {}),
    };
  };
  const alone = Math.round(busy * (3 + roll("count") * 4));
  // Three swells in turn, so there is trade all day: the midday halt, dusk,
  // and people on the road at first light who want something before they go.
  const swells = [[12, 3], [18.5, 2.5], [7.5, 1.5]];
  for (let i = 0; i < alone; i++) {
    const [peak, spread] = swells[i % 3];
    add(i, kind(i), day * 86400 + (peak + (roll("spread", i) + roll("spread2", i) - 1) * spread) * HOUR);
  }
  // One day in five a party comes in together and wants everything at once.
  if (roll("party") < 0.2 * busy) {
    const w = kind("party"), at = day * 86400 + (11 + roll("party-at") * 8) * HOUR, n = 3 + Math.floor(roll("party-n") * 3);
    for (let i = 0; i < n; i++) add(alone + i, w, at + i * 40, alone);
  }
  return out;
}

/** What someone in the room asks for next, if anything yet. */
export function nextWant(seed: string, id: string, c: Caller, fare: readonly Fare[], now: number): Want | undefined {
  if (c.want || c.walk || c.sells || c.angry || c.gone || c.bolting !== undefined || now < c.next) return;
  const hour = (now / HOUR) % 24, roll = (k: string) => random(seed, "want", id, Math.floor(now / 60), k);
  if (c.lodged && now < c.until - HOUR) return;
  if (c.guest?.night && !c.lodged && hour >= 19) return { kind: "bed", dish: "a place for the night", since: now };
  const pot = fare.filter((f) => f.from === "pot"), bar = fare.filter((f) => f.from === "bar");
  if (c.official) return c.had || !bar.length ? undefined : { kind: "bar", dish: (bar.find((f) => f.drink) ?? bar[0]).name, since: now };
  const mealtime = (hour >= 11 && hour < 14) || (hour >= 17 && hour < 21) || !!c.lodged;
  const list = pot.length && ((mealtime && !c.had) || roll("meal") < (mealtime ? 0.35 : 0.08)) ? pot : bar.length ? bar : pot;
  if (!list.length) return;
  // The first thing on the board is what most people have.
  const dish = list[Math.floor(roll("dish") ** 2 * list.length)];
  return { kind: dish.from, dish: dish.name, since: now };
}

/** What a caller hands over as they go: the tab, more from an open hand,
 * less from someone kept waiting. */
export function reckoning(c: Caller) {
  const tip = c.quirk === "generous" ? c.tab : c.mood >= 2 ? c.tab * 0.25 : 0;
  return c.mood <= -2 ? c.tab * 0.75 : c.tab + tip;
}

/** How the house is spoken of after a day: by who went away served and who
 * went away wanting, the floor, and the board. */
export function reputeAfter(h: Pick<House, "repute" | "served" | "lost" | "dirt" | "price">) {
  const n = h.served + h.lost;
  const day = n ? ((h.served - 2 * h.lost) / n) * 0.08 : 0;
  return Math.max(0, Math.min(1, h.repute + day - (h.dirt >= 7 ? 0.03 : 0) - h.price * 0.03));
}
const reputeWord = (x: number) => (x < 0.25 ? "ill spoken of" : x < 0.55 ? "known" : x < 0.8 ? "well spoken of" : "the best house for miles");

const asks: Record<Want["kind"], readonly string[]> = {
  bar: ["{Dish} over here!", "{Dish}, when you can.", "Another {dish}?", "{Dish} for me."],
  pot: ["Is there {dish}?", "{Dish}, if it's hot.", "I could eat. {Dish}?"],
  bed: ["Have you room for the night?", "I'll need somewhere to sleep.", "A place by the fire tonight?"],
};
const grumbles = ["Am I to sit here dry all night?", "Hello? Still waiting.", "Is anybody serving?", "I asked a while ago."];
const thanks = ["Thank you.", "That's better.", "Good.", "About time.", "Just what I wanted."];
const say = (kind: "ask" | "grumble" | "thanks", seed: string, id: string, now: number, want?: Want) => {
  const list = kind === "ask" ? asks[want!.kind] : kind === "grumble" ? grumbles : thanks;
  return list[Math.floor(random(seed, "house-line", id, Math.floor(now / 60)) * list.length)].replace("{Dish}", want?.dish ?? "").replace("{dish}", want?.dish.toLowerCase() ?? "");
};

const first = (a: Actor) => a.name.split(" ")[0];
const goods = (host: HouseHost, x: NonNullable<Caller["sells"]>) => (x.item === "drink" ? "a fresh barrel" : `${x.n > 1 ? `${x.n} measures of ` : ""}${host.itemName(x.item)!.toLowerCase()}`);
const an = (word: string) => `${/^[aeiou]/i.test(word) ? "An" : "A"} ${word.toLowerCase()}`;
const inRoom = (c: Caller, now: number) => !!c.seen && !c.gone && now >= c.from;
const props = (host: HouseHost, h: Hosting) => host.state.objects.filter((o) => o.pos.space === h.space);
const fires = (host: HouseHost, h: Hosting) => props(host, h).filter((o) => propDefs[o.prop ?? ""]?.fire);

function begin(host: HouseHost, h: Hosting, day: number) {
  const s = host.state, old = s.house?.space === h.space ? s.house : undefined, noon = day * 86400 + 12 * HOUR;
  const repute = old ? reputeAfter(old) : 0.5;
  const size = { city: 1.4, port: 1.4, village: 0.6, farm: 0.4, camp: 0.4 }[host.setting.settlement] ?? 1;
  const busy = size * (host.market(noon) ? 1.5 : 1) * (host.wet(noon) ? 1.3 : 1) * (0.6 + 0.8 * repute);
  const kept = Object.fromEntries(Object.entries(old?.callers ?? {}).filter(([, c]) => c.lodged && c.until > s.clock));
  s.house = {
    day, space: h.space, callers: { ...kept, ...travellers(s.manifest.seed, h.space, day, host.wayfarers(), busy, !!h.kind.lodges) },
    tray: [], cask: Math.min(60, (old?.cask ?? 30) + (host.brews() ? 25 : 0)), larder: old?.larder ?? 6, fine: old?.fine ?? 2, till: old?.till ?? 0, costs: old?.costs ?? 0, tips: old?.tips ?? 0,
    served: 0, lost: 0, dirt: old?.dirt ?? 3, beds: old?.beds ?? 0, price: old?.price ?? 0, repute, done: [],
    ...(old?.pot?.left ? { pot: old.pot } : {}),
  };
  host.refresh();
}

/** A caller settles what they owe and makes for the door. */
function leave(host: HouseHost, id: string, c: Caller, a: Actor, paying = true) {
  const house = host.state.house!, due = paying ? reckoning(c) : 0, name = first(a);
  house.till += due;
  house.tips += Math.max(0, due - c.tab);
  if (due) host.cue(id, "pay", host.state.player.pos);
  const left = paying && c.quirk === "forgetful" ? Object.keys(a.inventory).find((k) => k !== "water" && k !== "coin" && (a.inventory[k] ?? 0) > 0 && host.itemName(k)) : undefined;
  const sum = host.money(due), pays = sum ? `pays ${sum}` : "pays";
  if (left) {
    host.state.player.inventory[left] = (host.state.player.inventory[left] ?? 0) + 1;
    host.event(`${name} ${pays} and goes, leaving ${host.itemName(left)!.toLowerCase()} behind on the bench. You put it by.`, "social");
  } else if (c.quirk === "generous" && c.tab) host.event(`${name} ${pays}, twice what was owed, and wishes the house well.`, "social");
  else if (due) host.event(c.mood <= -2 ? `${name} ${pays}, short of the tab, and goes without a word.` : `${name} ${pays} and goes.`, "social");
  if (!c.guest && (c.had || c.mood < 0)) host.regard(a, c.mood >= 0 ? 1 : -1);
  if (c.lodged) house.beds = Math.min(4, house.beds + 1);
  delete c.want;
  delete c.bolting;
  delete c.angry;
  c.tab = 0;
  c.walk = "out";
}

/** Two people who have drunk enough to mean it come to blows. */
function brawl(host: HouseHost) {
  const house = host.state.house!;
  delete house.quarrel;
  const pair = Object.entries(house.callers).filter(([, c]) => c.angry);
  const names = pair.map(([id]) => host.actor(id)).filter((a): a is Actor => !!a);
  for (const [id, c] of pair) {
    const a = host.actor(id);
    house.lost++;
    if (a) leave(host, id, c, a, false);
  }
  house.dirt = Math.min(10, house.dirt + 3);
  if (names.length === 2) host.event(`${first(names[0])} swings at ${first(names[1])}. A bench goes over, ale goes across the floor, and the pair of them are out in the street with nothing paid.`, "social");
}

/** Something from the day's list of things that can happen, at most one a minute. */
function happen(host: HouseHost, h: Hosting, minute: number) {
  const s = host.state, house = s.house!, now = s.clock, seed = s.manifest.seed, hour = (now / HOUR) % 24;
  const can = (id: string) => (h.kind.events as readonly string[]).includes(id) && !house.done.includes(id);
  const roll = (id: string) => r(seed, "event", id, minute);
  const present = Object.entries(house.callers).filter(([id, c]) => inRoom(c, now) && !c.walk && !c.sells && !c.official && host.actor(id));
  const visitor = (id: string, label: string, extra: Partial<Caller>, stay: number, dress?: string) => {
    const kinds = host.wayfarers(), w = kinds.find((k) => k.halt === "trade") ?? kinds[0];
    if (!w) return;
    house.done.push(id);
    house.callers[`guest-${h.space}-${house.day}-${id}`] = {
      guest: { dress: dress ?? w.dress, label, sex: r(seed, id, house.day, "sex") < 0.4 ? "female" : "male", age: 20 + Math.floor(r(seed, id, house.day, "age") * 40), night: false },
      from: now, until: now + stay * 60, next: now + 3 * 60, tab: 0, had: 0, mood: 0, ...extra,
    };
  };
  if (h.owner && can("rat") && hour < 10 && roll("rat") < 0.0007 && house.larder > 0) {
    house.done.push("rat");
    if (props(host, h).some((o) => propDefs[o.prop ?? ""]?.act?.room === "cat")) host.event("The cat has left a dead rat on the hearth, and looks pleased. The larder is untouched.");
    else {
      house.larder--;
      house.fine = Math.min(house.fine, house.larder);
      host.event("Something has been at the larder in the night. A potful of provisions is spoiled.");
    }
  } else if (h.owner && can("hawker") && hour >= 6.5 && hour < 11 && roll("hawker") < 0.012) {
    const sold = hawkers.filter((x) => host.itemName(x.item));
    const x = sold[Math.floor(r(seed, "hawker", house.day) * sold.length)];
    // A house that is running dry gets the drayman before anyone else.
    if (house.cask < 20) visitor("hawker", "Drayman", { sells: { item: "drink", n: 30, price: Math.max(2, Math.round(3 * host.worth("grain"))) } }, 25);
    else if (!x) house.done.push("hawker");
    else {
      const n = "carried" in x ? 1 : 2 + Math.floor(r(seed, "hawker-n", house.day) * 3);
      // Sold at the door for less than the market asks: the seller is saved the walk.
      visitor("hawker", x.label, { sells: { item: x.item, n, price: Math.max(1, Math.round(host.worth(x.item) * n * 0.7)) } }, 25);
    }
  } else if (h.owner && can("official") && hour >= 11 && hour < 16 && roll("official") < 0.0012)
    visitor("official", inspectorFor(host.setting).title, { official: true }, 50);
  else if (can("quarrel") && roll("quarrel") < 0.03) {
    const hot = present.filter(([, c]) => (c.strong ?? 0) >= 2 && !c.want && !c.lodged);
    if (hot.length < 2) return;
    const [[a, ca], [b, cb]] = hot;
    house.done.push("quarrel");
    ca.angry = b;
    cb.angry = a;
    house.quarrel = now + 8 * 60;
    host.say(a, "You've been cheating me all night.");
    host.say(b, "Say that again.");
    host.event(`${first(host.actor(a)!)} and ${first(host.actor(b)!)} are on their feet and shouting. It will come to blows unless someone steps in.`, "social", host.actor(a)!.pos);
  } else if (can("dice") && hour >= 18 && present.length >= 4 && roll("dice") < 0.02) {
    house.done.push("dice");
    for (const [, c] of present) if (!c.lodged) { c.until += 45 * 60; c.next = Math.min(c.next, now + 5 * 60); }
    host.event("Somebody brings out the dice. Nobody at that table is going home soon, and they will want their cups kept full.", "social");
  } else if (!house.done.includes("cat") && roll("cat") < 0.01 && props(host, h).some((o) => propDefs[o.prop ?? ""]?.act?.room === "cat")) {
    const lap = present.find(([, c]) => !c.lodged && c.bolting === undefined);
    if (!lap) return;
    house.done.push("cat");
    lap[1].mood++;
    host.event(`The cat climbs into ${first(host.actor(lap[0])!)}'s lap and goes to sleep there.`, "social");
  }
}

/** Runs the house: every step moves whoever is on their feet, and once a
 * minute, while the keeper is in the room, people come in, ask, wait and go.
 * Nobody is simulated in a room the keeper is not in. */
export function houseTick(host: HouseHost, h: Hosting, lastMinute: number | undefined): number | undefined {
  const s = host.state, now = s.clock, seed = s.manifest.seed;
  // The house's day turns over at four, after the last of the night.
  const day = Math.floor((now - 4 * HOUR) / 86400);
  if (s.house?.day !== day || s.house.space !== h.space) begin(host, h, day);
  const house = s.house!;
  if (!h.here) return lastMinute;
  for (const [id, c] of Object.entries(house.callers)) {
    const a = c.walk && host.actor(id);
    if (!a) continue;
    if (c.walk === "in" ? host.arrive(a) : host.depart(a)) {
      if (c.walk === "in") delete c.walk;
      else {
        if (c.guest) delete house.callers[id];
        else { c.gone = true; delete c.walk; }
        host.refresh();
      }
    }
  }
  const minute = Math.floor(now / 60);
  if (lastMinute === minute) return minute;
  const hour = (now / HOUR) % 24, shut = h.room.regulars?.hours[1] ?? 23;
  if (!house.closed)
    for (const id of host.regulars())
      house.callers[id] ??= { from: now + r(seed, "regular-in", id, day) * 90 * 60, until: Math.floor(now / 86400) * 86400 + Math.min(shut, hour + 1.5 + r(seed, "regular-stay", id, day) * 5) * HOUR, next: 0, tab: 0, had: 0, mood: 0 };
  let moved = false;
  const cold = host.cold(now), wet = host.wet(now), fire = fires(host, h).some((o) => o.open);
  if (house.quarrel !== undefined && now >= house.quarrel) brawl(host);
  for (const [id, c] of Object.entries(house.callers)) {
    if (now < c.from || c.gone || c.walk === "out") continue;
    if (!c.seen) {
      // Someone who came and went while the keeper was out was served by the household, or not at all.
      if (now >= c.until) {
        if (c.guest && h.owner && h.household.members.length > 1) house.till += 0.5;
        if (c.guest) delete house.callers[id];
        else c.gone = true;
        continue;
      }
      c.seen = true;
      c.next = Math.max(c.next, now + (2 + r(seed, "settle", id, day) * 8) * 60);
      if (!c.lodged) {
        c.walk = "in";
        house.dirt = Math.min(10, house.dirt + (wet ? 0.8 : 0.3));
        if (house.dirt >= 7 && !c.sells) c.mood--;
      }
      moved = true;
      if (c.sells) host.event(`${an(c.guest!.label)} is at the door with ${goods(host, c.sells)} to sell.`, "social");
      else if (c.official) {
        const { title, gloss } = inspectorFor(host.setting);
        host.event(`The ${title.toLowerCase()}${gloss ? `, ${gloss},` : ""} comes in to try the drink and read your board.`, "social");
      } else if (c.guest && !c.lodged && c.guest.party === undefined)
        host.event(`${an(c.guest.label)} comes in from the road${wet ? ", dripping" : cold && fire ? " and makes for the fire" : ""}${house.dirt >= 7 ? ", and looks at the state of the floor" : ""}.`, "social");
      else if (c.guest && !c.lodged && id.endsWith(`-${c.guest.party}`))
        host.event(`A whole party comes in together, all wanting something at once.`, "social");
      continue;
    }
    const a = host.actor(id);
    if (!a || c.walk) continue;
    if (c.bolting !== undefined) {
      if (now < c.bolting) continue;
      house.lost++;
      host.event(`${first(a)} is out of the door and away without paying.`, "social");
      leave(host, id, c, a, false);
      continue;
    }
    if (c.angry) continue;
    if (now >= c.until || (house.closed && !c.lodged)) {
      if (c.quirk === "runner" && !c.played && c.tab > 0 && !house.closed) {
        c.played = true;
        c.bolting = now + 4 * 60;
        delete c.want;
        host.stand(a, h.room.entry);
        host.event(`${first(a)} is edging toward the door without paying.`, "social", a.pos);
        continue;
      }
      if (c.official && !c.had) {
        house.till = Math.max(0, house.till - 1);
        house.repute = Math.max(0, house.repute - 0.05);
        host.event(`The ${c.guest!.label.toLowerCase()} was kept waiting and never served. That is a fine, and it will be remembered.`, "social");
      }
      leave(host, id, c, a, !c.sells && !c.official);
      continue;
    }
    if (c.lodged && a.activity === "Sleeping" && now >= c.until - HOUR) {
      a.activity = "Up and about";
      host.place(a, a.activity);
    }
    if (c.want) {
      const waited = now - c.want.since, limit = PATIENCE * 60 * (c.quirk === "sour" || c.official ? 0.5 : 1) * (cold && !fire ? 0.7 : 1);
      if (waited >= limit * 2) {
        delete c.want;
        c.mood--;
        c.next = now + 30 * 60;
        house.lost++;
        host.say(id, c.mood <= -2 ? "I'll take my custom elsewhere." : "Never mind, then.");
        if (c.official || (c.mood <= -2 && !c.lodged)) c.until = now;
      } else if (waited >= limit && !c.want.grumbled) {
        c.want.grumbled = true;
        c.mood--;
        host.say(id, say("grumble", seed, id, now));
      }
      continue;
    }
    const want = house.closed || (hour >= shut - 0.25 && !c.lodged) ? undefined : nextWant(seed, id, c, h.fare, now);
    if (want) {
      c.want = want;
      host.say(id, say("ask", seed, id, now, want));
      host.event(`${first(a)} asks for ${want.kind === "bed" ? want.dish : want.dish.toLowerCase()}.`, "social", a.pos);
    }
  }
  if (moved) host.refresh();
  if (!house.closed) happen(host, h, minute);
  return minute;
}

const listed = (xs: string[]) => {
  const names = [...new Set(xs)].map((d) => { const n = xs.filter((x) => x === d).length; return `${n > 1 ? `${n} × ` : ""}${d.toLowerCase()}`; });
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
};
/** What is asked for from a source and not yet in hand, oldest first, as far as the hands hold. */
function fetch(house: House, now: number, from: "bar" | "pot") {
  const held = [...house.tray];
  return Object.values(house.callers).filter((c) => inRoom(c, now) && c.want?.kind === from).sort((a, b) => a.want!.since - b.want!.since).map((c) => c.want!.dish)
    .filter((d) => { const i = held.indexOf(d); if (i < 0) return true; held.splice(i, 1); return false; }).slice(0, TRAY - house.tray.length);
}
const larder = (host: HouseHost, house: House) => ["meat", "fish", "grain", "eggs"].reduce((n, id) => n + (host.state.player.inventory[id] ?? 0), house.larder);

/** What the keeper can do for a caller, or at the bar, the fire, the broom,
 * a bed or the till, right now. `run` does it; "close" ends the day's work. */
export function houseAction(host: HouseHost, h: Hosting, target: string, cell: (o: WorldObject) => Position): HouseAct | undefined {
  const s = host.state, house = s.house;
  if (!h.here || !house) return;
  const p = s.player, now = s.clock, seed = s.manifest.seed, hour = (now / HOUR) % 24;
  const reach = (at: Position, d: number) => Math.hypot(p.pos.x - at.x, p.pos.y - at.y) <= d;
  const c = house.callers[target], a = c && inRoom(c, now) ? host.actor(target) : undefined;
  if (c && a) {
    const name = first(a), close = reach(a.pos, 2.2);
    if (c.walk === "out") return;
    if (c.bolting !== undefined)
      return { label: `Stop ${name} at the door`, enabled: close, reason: "Get to the door", run: () => {
        c.mood = Math.min(c.mood, -1);
        host.face(a);
        host.say(a.id, "I was just coming to pay.");
        host.advance(30);
        leave(host, target, c, a);
      } };
    if (c.angry) {
      const other = host.actor(c.angry), odds = Math.min(0.9, 0.4 + 0.08 * host.skill("speech"));
      return { label: `Step between ${name} and ${other ? first(other) : "the other"}`, enabled: close, reason: "Get over there", run: () => {
        host.advance(60);
        if (r(seed, "peace", house.day, Math.floor(now / 60)) >= odds) return void (host.grantXp("speech", 3), brawl(host));
        delete house.quarrel;
        for (const x of Object.values(house.callers)) if (x.angry) { delete x.angry; x.mood++; x.next = now + 10 * 60; }
        host.grantXp("speech", 8);
        host.event(`You get a hand on each of them and talk until they sit down again. Somebody laughs, and it is over.`, "social");
      } };
    }
    if (c.sells) {
      const { item, n, price } = c.sells, word = goods(host, c.sells), paid = Math.min(p.inventory.coin ?? 0, price);
      return { label: `Buy ${word} from ${name} for ${host.money(price) ?? "small change"}`, enabled: close, reason: "Walk closer", run: () => {
        // What the purse cannot cover goes on account, and comes out when the till is counted.
        p.inventory.coin = (p.inventory.coin ?? 0) - paid;
        house.costs += price - paid;
        const x = hawkers.find((k) => k.item === item);
        if (!x) house.cask += n;
        else if ("carried" in x) p.inventory[item] = (p.inventory[item] ?? 0) + n;
        else { house.larder += n; if ("fine" in x) house.fine += n; }
        host.face(a);
        host.cue("player", "pay", a.pos);
        host.advance(60);
        host.event(`You buy ${word}${paid < price ? ", on account until the till is counted," : ""} and ${!x ? "have it rolled in behind the bar" : "carried" in x ? "set it aside for the next pot" : "put it in the larder"}.`);
        leave(host, target, c, a, false);
      } };
    }
    const want = c.want;
    if (!want) return;
    if (want.kind === "bed")
      return { label: `Show ${name} where to sleep`, enabled: close, reason: "Walk closer", run: () => {
        delete c.want;
        c.lodged = true;
        c.next = c.until - HOUR;
        a.activity = "Sleeping";
        const bed = host.place(a, "Sleeping"), fresh = bed && house.beds === 0;
        c.tab += (fresh ? 1 : 0.5) * PRICE[house.price];
        if (fresh) c.mood++;
        host.advance(120);
        house.served++;
        host.event(`${name} beds down for the night${!bed ? " on the floor by the fire" : fresh ? "" : " in a bed nobody has made since the last sleeper"}.`, "social");
      } };
    const at = house.tray.indexOf(want.dish);
    if (at < 0) return { label: `${name} wants ${want.dish.toLowerCase()}`, enabled: false, reason: want.kind === "pot" ? "Fetch it from the pot" : "Fetch it from the bar", run: () => {} };
    return { label: `Serve ${name} the ${want.dish.toLowerCase()}`, enabled: close, reason: "Walk closer", run: () => {
      house.tray.splice(at, 1);
      const item = h.fare.find((f) => f.name === want.dish)!, quick = now - want.since < PATIENCE * 30;
      delete c.want;
      c.had++;
      if (item.strong) c.strong = (c.strong ?? 0) + 1;
      if (!c.official) c.tab += item.price * PRICE[house.price] * (want.kind === "pot" && house.pot?.good ? 1.25 : 1);
      if (quick || (want.kind === "pot" && house.pot?.good)) c.mood++;
      c.next = now + (20 + r(seed, "next", target, Math.floor(now / 60)) * 40) * 60 * (house.price > 0 ? 1.4 : house.price < 0 ? 0.75 : 1);
      house.served++;
      host.face(a);
      host.cue(a.id, "take", p.pos);
      host.advance(20);
      host.grantXp("trade", 2);
      const thin = !!house.watered && item.drink && (c.quirk === "sour" || c.official || r(seed, "thin", target, house.served) < 0.25);
      if (c.official) {
        c.until = now + 4 * 60;
        if (house.watered) {
          house.till = Math.max(0, house.till - 2);
          house.repute = Math.max(0, house.repute - 0.1);
          host.event(`The ${c.guest!.label.toLowerCase()} tastes it, spits, and names the fine for watered drink. It comes out of the till, and the whole room heard.`, "social", a.pos);
        } else if (house.price > 0) {
          house.till = Math.max(0, house.till - 1);
          host.event(`The ${c.guest!.label.toLowerCase()} finds the drink sound but your board above the fixed price. A smaller fine, out of the till.`, "social", a.pos);
        } else {
          house.repute = Math.min(1, house.repute + 0.08);
          host.event(`The ${c.guest!.label.toLowerCase()} tastes it twice and pronounces it good. People will hear of that.`, "social", a.pos);
        }
      } else if (thin) {
        c.mood--;
        host.say(a.id, "This is half water.");
      } else if (!c.played && c.quirk === "song") {
        c.played = true;
        c.tab = 0;
        for (const o of Object.values(house.callers)) if (o !== c && inRoom(o, now)) { o.mood++; o.next = Math.min(o.next, now + 5 * 60); }
        host.event(`${name} has no money, but sings for the ${item.drink ? "drink" : "supper"}. The room turns to listen, and people start calling for more.`, "social", a.pos);
      } else if (!c.played && c.quirk === "tidings") {
        c.played = true;
        const news = host.market(now + 86400) ? "the roads are full of carts for tomorrow's market" : host.wet(now + 86400) ? "there is rain coming in behind them, a day off" : host.cold(now + 86400) ? "it is bitter cold up the road" : "the road is dry and busy";
        host.event(`${name} has come a long way and says ${news}.`, "social", a.pos);
      } else if (c.quirk === "sour" && !c.played) {
        c.played = true;
        host.say(a.id, item.drink ? "I've had better." : "It'll do, I suppose.");
      } else host.say(a.id, say("thanks", seed, target, now));
    } };
  }
  const o = s.objects.find((x) => x.id === target);
  if (!o || o.pos.space !== h.space) return;
  const close = reach(cell(o), 1.6), def = propDefs[o.prop ?? ""];
  const bars = props(host, h).filter((x) => propDefs[x.prop ?? ""]?.act?.room === "drink");
  const station = o.id === `${h.space}-work`;
  if (bars.length ? bars.includes(o) : station) {
    const drinks = (d: string) => h.fare.find((f) => f.name === d)!.drink;
    // Staff draw on the landlord's cellar; a keeper has only what is in their own.
    const asked = fetch(house, now, "bar"), take = h.owner ? asked.filter((d, i) => !drinks(d) || asked.slice(0, i).filter(drinks).length < Math.floor(house.cask)) : asked;
    if (asked.length)
      return { label: take.length ? `Draw ${listed(take)}` : "The cask is dry", enabled: close && take.length > 0, reason: take.length ? "Walk closer" : "No drink in the house until the drayman calls", run: () => {
        for (const dish of take) {
          if (h.owner && drinks(dish)) house.cask--;
          // What a home-brewed measure or a plate of bread cost the house to make.
          // Dear grain squeezes the margin, but never past half the price.
          const price = h.fare.find((f) => f.name === dish)!.price;
          if (h.owner) house.costs += Math.min(0.45 * price, !drinks(dish) ? 0.1 * host.worth("bread") : host.brews() ? 0.06 * host.worth("grain") : 0);
          house.tray.push(dish);
        }
        host.sound("drink");
        host.advance(20 * take.length);
        if (h.owner && house.cask < 1) host.event("That is the last of the cask.");
      } };
    if (h.owner && !house.watered && !house.closed && hour >= 4 && hour < 12 && house.cask >= 1)
      return { label: "Water the drink to make it go further", enabled: close, reason: "Walk closer", run: () => {
        house.watered = true;
        house.cask += 10;
        host.advance(300);
        host.event("You let a bucket of water into the cask. Ten more measures today, if nobody with a tongue notices.");
      } };
  }
  if (def?.fire) {
    const pot = house.pot;
    if (!pot?.left) {
      if (house.closed) return;
      const have = larder(host, house), water = (p.inventory.water ?? 0) > 0;
      return { label: o.open ? "Put the pot on" : "Kindle the fire and put the pot on", enabled: close && have >= 2 && water,
        reason: have < 2 ? "Nothing in the house to cook: buy meat, fish or grain" : water ? "Walk closer" : "Fetch water for the pot first", run: () => {
          const inv = p.inventory;
          let good = false;
          for (let need = 2; need > 0; need--) {
            const carried = ["meat", "fish", "eggs", "grain"].find((id) => (inv[id] ?? 0) > 0);
            if (carried) { inv[carried]!--; good ||= carried !== "grain"; }
            else { house.larder--; if (house.fine > 0) { house.fine--; good = true; } }
          }
          const season = (inv.herbs ?? 0) > 0 ? "herbs" : (inv.salt ?? 0) > 0 ? "salt" : undefined;
          if (season) { inv[season]!--; good = true; }
          inv.water!--;
          house.pot = { ready: now + POT_MINUTES * 60, left: POT_BOWLS, ...(good ? { good: true as const } : {}) };
          if (!o.open) host.sound("fire");
          o.open = true;
          o.fired = now;
          host.advance(300);
          host.event(`You fill the pot${season ? ", season it" : ""} and hang it over the fire. ${good ? "It will be a good one" : "Plain fare, but hot"}, and ready in a little while.`);
        } };
    }
    if (now < pot.ready) return { label: `The pot needs ${Math.ceil((pot.ready - now) / 60)} more minutes`, enabled: false, reason: "Wait for it to cook", run: () => {} };
    const take = fetch(house, now, "pot").slice(0, pot.left);
    if (take.length)
      return { label: `Ladle ${listed(take)}`, enabled: close, reason: "Walk closer", run: () => {
        pot.left -= take.length;
        house.tray.push(...take);
        host.advance(20 * take.length);
        if (!pot.left) host.event("That is the last of the pot.");
      } };
  }
  if (o.prop === "room-broom" && house.dirt >= 2)
    return { label: "Sweep the floor", enabled: close, reason: "Walk closer", run: () => {
      host.advance(Math.round(house.dirt * 2) * 60);
      house.dirt = 0;
      host.event("You sweep the floor through to the door and put down what clean rushes there are.");
    } };
  if (def?.act?.room === "bed" && house.beds > 0 && h.kind.lodges)
    return { label: "Shake out the bedding", enabled: close, reason: "Walk closer", run: () => {
      house.beds--;
      host.advance(600);
      host.event(house.beds ? "You shake out the bedding and make the bed up fresh. There is another still to do." : "You shake out the bedding and make the bed up fresh.");
    } };
  if (station && !house.closed && h.working) {
    const late = hour >= (h.room.regulars?.hours[1] ?? 24) - 4 || hour < 4;
    if (late) return { label: h.kind.close, enabled: close, reason: "Walk closer", run: () => houseClose(host, h) };
    if (h.owner) {
      const next = house.price === 0 ? 1 : house.price === 1 ? -1 : 0;
      return { label: `Chalk the board ${boardWord[next]} (now ${boardWord[house.price]})`, enabled: close, reason: "Walk closer", run: () => {
        house.price = next;
        host.advance(60);
        host.event(next > 0 ? "You chalk the prices up. More on every cup, and people will drink slower and say so." : next < 0 ? "You chalk the prices down. Less on every cup, a fuller room and a better name." : "You chalk the board back to the usual prices.");
      } };
    }
  }
}

/** Shuts the house: everyone still in pays and goes, lodgers stay till morning. */
function houseClose(host: HouseHost, h: Hosting): "close" {
  const house = host.state.house!;
  delete house.quarrel;
  house.closed = true;
  house.tray = [];
  for (const [id, c] of Object.entries(house.callers)) {
    const a = host.actor(id);
    if (inRoom(c, host.state.clock) && a && !c.lodged && c.walk !== "out") leave(host, id, c, a, c.bolting === undefined && !c.angry && !c.sells && !c.official);
  }
  const lodgers = Object.values(house.callers).filter((c) => c.lodged).length;
  host.event(`${h.owner ? "You bar the door" : "Your shift is over"}. ${house.served} served today${house.lost ? `, ${house.lost} left wanting` : ""}${lodgers ? `, ${lodgers} sleeping under the roof` : ""}.`);
  return "close";
}

/** What the day came to once the house is shut: the keeper's own coins and
 * the line that says where the rest went. An owner keeps the till less what
 * the drink and bread cost; anyone else keeps what callers left them. */
export function settle(host: HouseHost, h: Hosting) {
  const house = host.state.house!;
  if (!h.owner) {
    const coins = Math.floor(house.tips);
    house.tips -= coins;
    house.till = house.costs = 0;
    return { coins, line: coins ? `People left you ${host.money(coins)} over their tabs.` : undefined };
  }
  const profit = Math.max(0, house.till - house.costs), coins = Math.floor(profit);
  const line = `The till holds ${host.money(house.till) ?? "small change"}. What you drew and bought cost ${host.money(house.costs) ?? "next to nothing"}${house.watered ? ", less for the water in the cask" : ""}, and the house is ${reputeWord(reputeAfter(house))}.${coins ? "" : " What is left stays in the box for tomorrow."}`;
  house.till = profit - coins;
  house.costs = house.tips = 0;
  return { coins, line };
}

const rank = (c: Caller | undefined) => (c?.bolting !== undefined || c?.angry ? 0 : c ? 1 : 2);
/** What the keeper should see to next and where, short of closing up or
 * changing how the house is run: `ready` if it can be done from here. */
export function houseNext(host: HouseHost, h: Hosting, cell: (o: WorldObject) => Position, reachOnly = false) {
  const house = host.state.house;
  if (!h.here || !house) return;
  const ids = [...Object.keys(house.callers), ...props(host, h).map((o) => o.id)];
  let best: { id: string; label: string; pos: Position; ready: boolean; rank: number } | undefined;
  for (const id of ids) {
    const c = house.callers[id];
    if (best && rank(c) >= best.rank) continue;
    const act = houseAction(host, h, id, cell);
    if (!act || (!act.enabled && (reachOnly || !/closer|door|over there/.test(act.reason ?? "")))) continue;
    // Never on the keeper's behalf: shutting, repricing, watering, or spending.
    if (!reachOnly && (c?.sells || /^(Chalk|Water|Count|Finish)/.test(act.label))) continue;
    if (!reachOnly && /pot on$/.test(act.label) && !Object.values(house.callers).some((x) => x.want?.kind === "pot")) continue;
    const o = host.state.objects.find((x) => x.id === id);
    best = { id, label: act.label, pos: o ? cell(o) : host.actor(id)!.pos, ready: act.enabled, rank: rank(c) };
  }
  return best;
}

/** Who in the house is waiting, where they are and for what, for the marks over their heads. */
export function houseMarks(host: HouseHost) {
  const house = host.state.house, space = host.state.player.pos.space, now = host.state.clock;
  if (!house || space !== house.space) return [];
  return Object.entries(house.callers).flatMap(([id, c]) => {
    if (!inRoom(c, now) || c.walk) return [];
    const kind = c.bolting !== undefined || c.angry ? "door" as const : c.sells ? "sell" as const : c.want?.kind;
    const a = kind && host.actor(id);
    return a && a.pos.space === space ? [{ pos: a.pos, kind: kind!, sore: !!c.want?.grumbled }] : [];
  });
}

/** The house for the HUD: who wants what, what is in hand and in store, and what could be seen to. */
export function houseView(host: HouseHost, h: Hosting) {
  const house = host.state.house;
  if (!house || house.space !== h.space) return;
  const now = host.state.clock, inside = Object.entries(house.callers).filter(([id, c]) => inRoom(c, now) && c.walk !== "out" && host.actor(id));
  const chores = [
    house.dirt >= 7 ? "the floor is filthy" : house.dirt >= 4 ? "the floor wants sweeping" : undefined,
    house.beds && h.kind.lodges ? `${house.beds} ${house.beds === 1 ? "bed" : "beds"} to make` : undefined,
    !house.pot?.left && larder(host, house) < 2 ? "nothing to cook" : undefined,
    !house.pot?.left && !(host.state.player.inventory.water ?? 0) ? "no water for the pot" : undefined,
    h.owner && house.cask < 8 ? "the cask is nearly dry" : undefined,
  ].filter((x): x is string => !!x);
  return {
    here: h.here, closed: !!house.closed, owner: h.owner,
    guests: inside.length,
    wants: inside.filter(([, c]) => c.want || c.bolting !== undefined || c.sells || c.angry).map(([id, c]) => ({
      id, name: first(host.actor(id)!),
      dish: c.bolting !== undefined ? "leaving without paying" : c.angry ? "about to fight" : c.sells ? `selling ${host.itemName(c.sells.item)!.toLowerCase()}` : c.want!.dish,
      kind: c.bolting !== undefined || c.angry ? "door" as const : c.sells ? "sell" as const : c.want!.kind,
      minutes: Math.floor((now - (c.want?.since ?? now)) / 60), sore: !!c.want?.grumbled,
    })).sort((a, b) => b.minutes - a.minutes),
    tray: [...house.tray],
    pot: !house.pot?.left ? "empty" as const : now < house.pot.ready ? Math.ceil((house.pot.ready - now) / 60) : `${house.pot.left} bowls`,
    fire: fires(host, h).some((o) => o.open),
    drink: h.owner ? Math.floor(house.cask) : undefined,
    larder: larder(host, house),
    till: host.money(h.owner ? house.till : house.tips) ?? "small change",
    board: boardWord[house.price], repute: reputeWord(house.repute), watered: !!house.watered,
    chores, served: house.served, lost: house.lost,
  };
}
