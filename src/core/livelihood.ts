import { callingItems } from "../content/characters/livelihoods";
import {
  distance,
  type Actor,
  type ItemDef,
  type ItemId,
  type Position,
  type Resource,
  type Snapshot,
  type WorldObject,
} from "./types";
/** Seasons since the clock began, at 28 days each. */
export const seasonIndex = (clock: number) => Math.floor(Math.max(0, clock - 32400) / (28 * 86400));
export function seasonAt(initial: string, clock: number) {
  const seasons = ["spring", "summer", "autumn", "winter"];
  return seasons[(Math.max(0, seasons.indexOf(initial)) + seasonIndex(clock)) % 4];
}
export function refreshResource(o: WorldObject, clock: number, season: string) {
  if (!o.resource) return;
  const r = o.resource;
  if (!r.seasons.includes(season)) {
    o.inventory[r.item] = 0;
    o.depleted = true;
    return;
  }
  if (o.depleted && clock >= r.readyAt) {
    o.inventory[r.item] = r.capacity;
    o.depleted = false;
  }
}
/** Each take within a week or so of the last slows the next regrowth. */
function strain(r: Resource, clock: number) {
  const weeks = r.takenAt === undefined ? 0 : (clock - r.takenAt) / (7 * 86400);
  r.strain = (r.strain ?? 0) * 0.5 ** weeks + 1;
  r.takenAt = clock;
  r.readyAt = clock + r.regrowSeconds * (1 + 0.25 * (r.strain - 1));
}
export const BASKET_SIZE = 6;
export function foodPatch(o: WorldObject, season: string) {
  const r = o.resource;
  return r && ["berries", "fruit", "greens", "roots", "acorn"].includes(r.item) && r.seasons.includes(season);
}
function takeFromPatch(o: WorldObject, item: ItemId, count: number, clock: number) {
  o.inventory[item] = (o.inventory[item] ?? 0) - count;
  o.depleted = !Object.values(o.inventory).some(n => n && n > 0);
  if (o.depleted && o.resource) strain(o.resource, clock);
}
export function pickHandful(a: Actor, o: WorldObject, clock: number, season: string) {
  const item = o.resource?.item;
  if (!item || !foodPatch(o, season) || o.depleted || !(o.inventory[item] ?? 0) || distance(a.pos, o.pos) > 1.5 ||
    a.basket && (a.basket.item !== item || a.basket.count >= BASKET_SIZE)) return false;
  takeFromPatch(o, item, 1, clock);
  (a.basket ??= { item, count: 0 }).count++;
  return true;
}
export function emptyBasket(a: Actor, store: WorldObject) {
  const b = a.basket;
  if (!b || distance(a.pos, store.pos) > 2.2) return;
  store.inventory[b.item] = (store.inventory[b.item] ?? 0) + b.count;
  store.depleted = false;
  delete a.basket;
  return b;
}
/** The same finite transfer is used by player harvesting and NPC work. */
export function harvestResource(a: Actor, o: WorldObject, clock: number) {
  if (o.depleted || distance(a.pos, o.pos) > 2.2) return false;
  let amount = 0;
  for (const [key, n] of Object.entries(o.inventory)) {
    const item = key as ItemId;
    a.inventory[item] = (a.inventory[item] ?? 0) + (n ?? 0);
    amount += n ?? 0;
    if (n) takeFromPatch(o, item, n, clock);
  }
  if (!amount) return false;
  return true;
}
const arms = ["rifle", "spear", "halberd", "glaive", "musket", "bow", "macuahuitl", "crossbow", "sling"];
/** What someone goes about with in hand when not carrying a load: a stick, a
 * fan, the tool of a calling, and a guard's weapon. */
export function personalItem(a: Pick<Actor, "inventory" | "origin">) {
  // A musician's fan, beads or walking stick should not displace their actual instrument.
  if (/^(musician|storyteller|griot|entertainer)$/.test(a.origin?.livelihood ?? "")) {
    const instrument = ["lute", "drum", "flute"].find(id => (a.inventory[id] ?? 0) > 0);
    if (instrument) return instrument;
  }
  const armed = ["warrior", "young-warrior", "soldier", "guerrilla", "town-watchman", "gate-keeper", "retainer"].includes(a.origin?.livelihood ?? "");
  return [...callingItems, ...(armed ? arms : [])].find((id) => (a.inventory[id] ?? 0) > 0);
}
export function householdActivity(
  a: Actor,
  s: Snapshot,
  items: Record<ItemId, ItemDef>,
  move: (p: Position) => void,
  reachable: (p: Position) => boolean = () => true,
  /** What this place carries water, gatherings and bundles in. */
  loads?: { vessel: string; basket: string },
  /** Where in the house a resident goes to bed; a fixed row without one. */
  indoors: (a: Actor, residence: string, index: number) => Position = (_a, residence, index) => ({ x: 3 + (index % 4), y: 3, space: residence }),
): boolean {
  const personal = personalItem(a);
  if (personal) a.heldItem = personal;
  else delete a.heldItem;
  const bear = (load?: string) => load && (a.heldItem = load);
  const h = s.households?.find((h) => h.id === a.householdId);
  if (!h) return false;
  const store = s.objects.find((o) => o.id === h.storeId);
  if (!store) return false;
  const hour = (s.clock / 3600) % 24;
  const home = { ...h.home };
  if (hour < 7 || hour >= 18) {
    a.task = undefined;
    a.activity = "Sleeping at home";
    if ((a.pos.space === h.residence || distance(a.pos, home) < 2.2) && h.residence) {
      if (a.pos.space !== h.residence) a.pos = indoors(a, h.residence, Math.max(0, h.members.indexOf(a.id)));
      a.fatigue = Math.max(0, a.fatigue - 0.1);
    } else if (a.pos.space === "outside") move(home);
    return true;
  }
  if (a.pos.space !== "outside") {
    a.pos = { ...home };
    a.activity = "Leaving home";
    return true;
  }
  // Only learn resource locations actually encountered within sight.
  a.knownResources ??= [];
  for (const o of s.objects)
    if (
      o.resource &&
      distance(a.pos, o.pos) < 19 &&
      !a.knownResources.includes(o.id)
    )
      a.knownResources.push(o.id);
  const carried = (Object.keys(a.inventory) as ItemId[]).filter(
    (k) =>
      !["tool", "water", "coin", "obsidian", "walking-cane", "fan"].includes(k) &&
      (a.inventory[k] ?? 0) > 0,
  );
  if (carried.length) {
    a.activity = "Bringing supplies home";
    bear(carried.length === 1 && carried[0] === "wood" ? "wood" : loads?.basket);
    if (distance(a.pos, store.pos) > 2.2) move(store.pos);
    else depositSupplies(a, store, false);
    return true;
  }
  const food = (Object.keys(store.inventory) as ItemId[]).find(
    (k) => items[k]?.edible && (store.inventory[k] ?? 0) > 0,
  );
  if (a.hunger > 40 && food) {
    a.activity = "Eating with the household";
    if (distance(a.pos, store.pos) > 2.2) move(store.pos);
    else {
      store.inventory[food]!--;
      if ((store.inventory.water ?? 0) > 0) store.inventory.water!--;
      a.hunger = Math.max(0, a.hunger - (items[food].edible ?? 0));
    }
    return true;
  }
  if ((a.age ?? 30) < 16) {
    a.activity = "Near the household";
    if (distance(a.pos, home) > 3) move(home);
    return true;
  }
  const foodStock = (Object.keys(store.inventory) as ItemId[]).reduce(
    (sum, k) => sum + (items[k]?.edible ? (store.inventory[k] ?? 0) : 0),
    0,
  );
  if ((store.inventory.water ?? 0) < h.members.length && (a.age ?? 30) >= 16) {
    const well = s.objects
      .filter((o) => o.kind === "well" && distance(a.pos, o.pos) < 19)
      .sort((u, v) => distance(a.pos, u.pos) - distance(a.pos, v.pos))[0];
    if (well && (a.inventory.water ?? 0) < 2) {
      a.activity = "Fetching household water";
      bear(loads?.vessel);
      if (distance(a.pos, well.pos) > 2.2) move(well.pos);
      else a.inventory.water = 2;
      return true;
    }
    if ((a.inventory.water ?? 0) >= 2) {
      a.activity = "Carrying water home";
      bear(loads?.vessel);
      if (distance(a.pos, store.pos) > 2.2) move(store.pos);
      else {
        store.inventory.water = (store.inventory.water ?? 0) + 2;
        a.inventory.water! -= 2;
      }
      return true;
    }
  }
  const needFood = foodStock < h.members.length * 4;
  const needWood = (store.inventory.wood ?? 0) < h.members.length * 2;
  if (!needFood && !needWood) {
    a.task = undefined;
    return false;
  }
  let target = a.task
    ? s.objects.find((o) => o.id === a.task!.target && !o.depleted)
    : undefined;
  if (!target) {
    a.task = undefined;
    target = s.objects
      .filter(
        (o) =>
          !o.depleted &&
          o.resource &&
          a.knownResources!.includes(o.id) &&
          (!o.owner || h.members.includes(o.owner)) &&
          (needFood
            ? !!items[o.resource.item]?.edible
            : o.resource.item === "wood"),
      )
      .sort(
        (a1, b) =>
          distance(a.pos, a1.pos) - distance(a.pos, b.pos) ||
          a1.id.localeCompare(b.id),
      )
      .find((o) => reachable(o.pos));
  }
  if (!target) {
    a.activity = "Looking for household supplies";
    return false;
  }
  a.activity = `Gathering ${target.name.toLowerCase()}`;
  if (target.resource?.item !== "wood") bear(loads?.basket);
  if (distance(a.pos, target.pos) > 2.2) {
    a.task = { target: target.id, until: 0 };
    move(target.pos);
  } else if (!a.task?.until)
    a.task = { target: target.id, until: s.clock + 180 };
  else if (s.clock >= a.task.until) {
    harvestResource(a, target, s.clock);
    a.task = undefined;
  }
  return true;
}
/** Grazers consume the same finite patches a person can gather as fodder. */
export function grazeActivity(
  a: Actor,
  s: Snapshot,
  move: (p: Position) => void,
): boolean {
  if (
    !s.households ||
    (a.kind !== "sheep" && a.kind !== "goat") ||
    a.hunger < 9 ||
    distance(a.pos, s.player.pos) < 2
  )
    return false;
  const patch = s.objects
    .filter(
      (o) =>
        o.resource?.item === "fodder" &&
        !o.depleted &&
        distance(a.pos, o.pos) < 19,
    )
    .sort((u, v) => distance(a.pos, u.pos) - distance(a.pos, v.pos))[0];
  if (!patch) return false;
  a.activity = "Seeking grazing";
  if (distance(a.pos, patch.pos) > 2.2) {
    move(patch.pos);
    return true;
  }
  a.activity = "Grazing";
  if (s.clock % 60 === 0) {
    patch.inventory.fodder = Math.max(0, (patch.inventory.fodder ?? 0) - 1);
    a.hunger = Math.max(0, a.hunger - 5);
    if (!patch.inventory.fodder) {
      patch.depleted = true;
      strain(patch.resource!, s.clock);
    }
  }
  return true;
}
export function depositSupplies(
  a: Actor,
  store: WorldObject,
  includeWater = true,
) {
  if (distance(a.pos, store.pos) > 2.2) return 0;
  let total = 0;
  for (const key of Object.keys(a.inventory) as ItemId[]) {
    if (
      ["tool", "coin", "obsidian", "walking-cane", "fan"].includes(key) ||
      (!includeWater && key === "water")
    )
      continue;
    const n = a.inventory[key] ?? 0;
    store.inventory[key] = (store.inventory[key] ?? 0) + n;
    a.inventory[key] = 0;
    total += n;
  }
  if (total) store.depleted = false;
  return total;
}
