import type { WorldModel, WorldObject, Position } from "../../core/types";
import { route } from "../../core/routing";
import { random } from "../../core/random";
import { isRuin } from "../../core/time/structure";
import { plantClass } from "../ecology/vegetation";
import {
  facingPropFrame,
  propDefs,
  propKit,
  propVisualCells,
  spriteVisualCells,
  type PropContext,
} from "./catalog";
import { techFor } from "./selection";
import { historicalWell } from "./wells";
import { regionalContainer } from "./containers";
import { equipmentVariant, equipmentChoices, equipmentProps } from "./equipment";
import { doorwayFor } from "../settlements/ornaments";
import { venueOfClaim } from "../venues";
import bFamilies from "../../render/generated/props-b.json" with { type: "json" };
import { buildingArtCells } from "../graphics/models";
import { mediterraneanProp } from "../graphics/mediterranean-buildings";

import { signFor, emblemFor, signLabels, wallSignFor } from "./signage";
import { rareScale } from "./settlement-details";
import { placeSettlementDetails } from "./settlement-details/place";
import { middenContents, middenYears } from "./midden";
import { faunaAt } from "../fauna";
import type { FaunaGroup } from "../../core/fauna";
import { livelihoodOf } from "../../world/v3/routines";
import { processFor } from "../economy/processes";
import { workplaceFor } from "../characters/workplace";
import { lifeway } from "../settlements/lifeways";

const redrawn = new Set<string>(bFamilies);
/** Works that only the household of that trade builds: a rice farmer has no kiln. */
const tradeWorks: Record<string, RegExp> = {
  kiln: /potter/i, bloomery: /smith|smelt/i, tripHammer: /smith|forge/i, tanningPits: /tann/i, dyeVats: /dyer/i,
};
/** The one fitting a trade cannot work without. Keyed off the building's own
 * name, which is where the generator records the household's trade. */
function tradeFitting(name: string, iron: boolean, loom: string | undefined, scale: boolean) {
  if (scale) return "beamScale";
  if (/smith|forge|founder|farrier/i.test(name)) return iron ? "anvil" : undefined;
  if (/weav|loom|spin|cloth|draper|fuller/i.test(name)) return loom;
  return undefined;
}
/** Work premises: a spade leans here, a chest does not. */
const worksite =
  /farm|field|herd|garden|workshop|shop|stores|yard|smith|mason|potter|tann|brew|mill|weav|carpent/i;
/** Goods packed for carrying belong where goods are bought, sold or shipped. */
const trading = /merchant|trader|pedlar|peddler|shop|market|stores|warehouse|chandler|carrier|carter|caravan|quay|wharf|dock/i;

/** Pick from a list by each prop's rarity rather than evenly. */
function weighted(list: string[], roll: number) {
  let total = 0;
  for (const key of list) total += propDefs[key]?.rarity ?? 1;
  let at = roll * total;
  for (const key of list) {
    at -= propDefs[key]?.rarity ?? 1;
    if (at <= 0) return key;
  }
  return list[list.length - 1];
}
/** Which colourway. The first is the plain one every household had; the rest
 * are the glazed, painted or faded ones, and they share what is left. */
function variantOf(variants: number, roll: number) {
  if (variants <= 1) return 0;
  const plain = 0.58;
  if (roll < plain) return 0;
  return 1 + Math.floor(((roll - plain) / (1 - plain)) * (variants - 1));
}

/** The first colourway of a prop's sprite, for a prop made outside placement. */
export function propSprite(key: string) {
  const def = propDefs[key];
  return (
    def &&
    (def.sprite ?? `study-prop${redrawn.has(def.family) ? "b" : ""}-${def.family}-${equipmentVariant(undefined,key,0)}`)
  );
}
/** What placement has already done, so a world whose objects arrived from the
 * preparation worker can carry on placing without placing them again. */
export type PropState = {
  done: Set<string>;
  places: Set<string>;
  reserved: Set<string>;
  privies: Position[];
  scavengers: FaunaGroup[];
  scales: Position[];
};
export const propState = (): PropState => ({
  done: new Set(), places: new Set(), reserved: new Set(), privies: [], scavengers: [], scales: [],
});
/** Versioned content overlay: neither old terrain nor district RNG is changed.
 * Existing storage locations become real props; extra work objects hug buildings.
 * This runs for initial districts and each newly activated district. */
export function withProps(world: WorldModel, seed: string, state = propState()): WorldModel {
  if (world.pack.setting?.situation) return world;
  const kit = propKit(world.pack),
    { done, places, reserved, privies, scavengers, scales } = state;
  const tech = techFor(world.pack);
  const sign = signFor(world.pack);
  const loom = [...kit.contexts.work, ...kit.contexts.yard].find((k) => /loom/.test(propDefs[k]?.family ?? ""));
  const doorway = doorwayFor(world.pack);
  const urbanPack =
    world.pack.setting?.settlement === "city" ||
    world.pack.setting?.settlement === "port";
  // How far out the middle of town reaches, from how far the buildings spread.
  let inner = 14;
  // The player starts at their own door, so the middle of town is the
  // settlement nearest that door, not the door itself.
  const middle =
    [...world.settlements].sort(
      (a, b) =>
        Math.hypot(a.x - world.spawn.x, a.y - world.spawn.y) -
        Math.hypot(b.x - world.spawn.x, b.y - world.spawn.y),
    )[0] ?? world.spawn;
  const coast =
    world.pack.setting?.settlement === "port" ||
    world.initialObjects.some((o) => o.prop === "shellMidden");
  const regionalKits = new WeakMap<object, ReturnType<typeof propKit>>();
  const pick = (
    id: string,
    context: PropContext,
    pos: Position,
    allow?: (key: string) => boolean,
    /** The object already exists and must get something: fall back to the
     * props that belong anywhere rather than leaving it without a sprite. */
    required = false,
  ) => {
    const entrance =
      pos.space === "outside" ? pos : world.place(pos.space)?.entrance;
    const localPack =
      entrance && world.geography?.packAt(entrance.x, entrance.y);
    let selected = kit;
    if (localPack) {
      selected = regionalKits.get(localPack) ?? propKit(localPack);
      regionalKits.set(localPack, selected);
    }
    const all = selected.contexts[context].filter(k=>!required || propDefs[k]?.family !== "chicken-coop");
    let list = allow ? all.filter(allow) : all;
    if (!list.length && required)
      list = all.filter(
        (k) => !propDefs[k]?.where && (!allow || !!propDefs[k]?.container),
      );
    if (!list.length && required) list = all;
    // A siting rule that leaves one candidate is not a rule, it is a stamp:
    // the 1950s city yard kit reduces to the plastic bucket alone. Take back
    // what belongs at a house — a bin, a tub — but not the works crates.
    if (list.length < 3 && required)
      list = all.filter(
        (k) =>
          !!propDefs[k]?.container &&
          (!propDefs[k]?.where || propDefs[k]?.where === "backyard"),
      );
    // Nothing in this kit belongs here: leave the corner empty rather than
    // putting a washing line on the market square.
    if (!list.length)
      return allow ? undefined : context === "water" ? "spring" : "stick";
    return weighted(list, random(seed, "props-1", id, context));
  };
  const dressWell = (o: WorldObject, key: string | undefined) => {
    key ??= o.sprite === "study-classical-wellhead" || o.sprite === "farm-well-shadoof" ? "well"
      : /^study-propb-pump-\d$/.test(o.sprite) ? "pump" : undefined;
    if (!key || !["well", "roofedWell", "townWell", "pump"].includes(key)) return;
    const local = world.geography?.packAt(o.pos.x, o.pos.y)?.setting ?? world.pack.setting;
    const irrigation = o.sprite === "farm-well-shadoof" || local?.settlement === "farm" || (local?.settlement === "village" &&
      [[-4,0],[4,0],[0,-4],[0,4]].some(([dx,dy]) => world.terrain(o.pos.x+dx,o.pos.y+dy,"outside")==="field"));
    const art = historicalWell(local, key, random(seed, "historical-well", o.id), irrigation);
    if (art) { o.sprite = art.sprite; o.name = art.name; }
  };
  const stamp = (o: WorldObject, key: string | undefined) => {
    const entrance = o.pos.space === "outside" ? o.pos : world.place(o.pos.space)?.entrance;
    const local = (entrance && world.geography?.packAt(entrance.x, entrance.y)?.setting) ?? world.pack.setting;
    const def = key ? propDefs[key] : undefined;
    if (!key || !def) return;
    o.prop = key;
    o.name = def.name;
    const variants = def.family === "stick" ? 1 : (def.variants ?? 3);
    const variant = equipmentVariant(local, key,
      (key === "privyMidden" || key === "communalMidden") && local
        ? middenContents(local, coast)
        : variantOf(variants, random(seed, "prop-color", o.id)));
    const native = ({ vat: "dolium", amphoraStack: "amphorae", well: "wellhead", townWell: "wellhead" } as Record<string, string>)[key];
    o.sprite = def.sprite ?? ((native && mediterraneanProp(local, native)) || `study-prop${redrawn.has(def.family) ? "b" : ""}-${def.family}-${variant}`);
    o.kind = def.drink ? "well" : def.fire ? "fire" : "container";
    if (key === "leverPress" && variant === 1) o.name = "Screw press";
    if (key === "well" && variant === 3) o.name = "Fieldstone spring basin";
    o.open = false;
    if (def.contents && !Object.values(o.inventory).some(Boolean)) o.inventory = { ...def.contents };
    dressWell(o, key);
  };
  // Indexed by cell: a city has a thousand objects and asks about each one.
  const at = (p: Position) => `${p.space}:${p.x},${p.y}`;
  const objectsAt = new Map<string, WorldObject[]>();
  const visualAt = new Map<string, WorldObject[]>();
  const visualKeys = (o: WorldObject) =>
    (o.prop ? propVisualCells(o.prop, o.pos, o.sprite) : spriteVisualCells(o.sprite, o.pos)).map((p) =>
      at({ ...p, space: o.pos.space }),
    );
  const index = (o: WorldObject) => {
    const k = at(o.pos),
      list = objectsAt.get(k) ?? [];
    list.push(o);
    objectsAt.set(k, list);
    for (const visual of visualKeys(o)) {
      const occupants = visualAt.get(visual) ?? [];
      occupants.push(o);
      visualAt.set(visual, occupants);
    }
  };
  const unindex = (o: WorldObject) => {
    const list = objectsAt.get(at(o.pos));
    const anchorIndex = list?.indexOf(o) ?? -1;
    if (list && anchorIndex >= 0) list.splice(anchorIndex, 1);
    for (const visual of visualKeys(o)) {
      const occupants = visualAt.get(visual);
      const visualIndex = occupants?.indexOf(o) ?? -1;
      if (occupants && visualIndex >= 0) occupants.splice(visualIndex, 1);
    }
  };
  for (const o of world.initialObjects) index(o);
  const roofCells = new Set<string>();
  const buildingCells = new Set<string>();
  const actorsAt = new Set<string>();
  const actorById = new Map<string, (typeof world.initialActors)[number]>();
  const doorsAt = new Set<string>();
  const occupied = (p: Position, ignore?: string, prop?: string, sprite?: string, frontY?: number) => {
    const footprint = prop ? propVisualCells(prop, p, sprite) : [p];
    for (const q of footprint) {
      // Only a planned frontage may overlap the three pixels of step below a facade.
      if (p.space === "outside" && (roofCells.has(at({ ...q, space: p.space })) ||
        (q.y >= p.y && q.y !== frontY && buildingCells.has(at({ ...q, space: p.space })))))
        return true;
      if (
        (visualAt.get(at({ ...q, space: p.space })) ?? []).some(
          (o) => o.id !== ignore,
        )
      )
        return true;
    }
    return false;
  };
  const workFrame = (sprite: string, p: Position, work?: Position, owner?: string) => {
    if (p.space !== "outside") return sprite;
    if (sprite.startsWith("study-propb-wheelbarrow-")) return facingPropFrame(sprite, p, work);
    if (!/^study-propb-(spade|rake|pitchfork)-\d+$/.test(sprite)) return sprite;
    const neighbors = [[0,-1],[-1,0],[1,0],[0,1]].map(([dx,dy]) => ({...p,x:p.x+dx,y:p.y+dy})).filter(q => !doorsAt.has(at(q)));
    const support = neighbors.find(q => buildingCells.has(at(q)) &&
      world.places.some(b => (!owner || b.owner === owner) && q.x >= b.x && q.x < b.x + b.w && q.y >= b.y && q.y < b.y + b.h)) ??
      neighbors.find(q => objectsAt.get(at(q))?.some(o => (!owner || !o.owner || o.owner === owner) &&
        /(?:^|-)(?:bale|hay-rick|crate-stack|woodpile|grain-sacks|workbench)(?:-|$)/.test(o.sprite)));
    return facingPropFrame(sprite, p, support);
  };
  const publicGround = (p: Position, prop?: string) => p.space === "outside" &&
    (prop ? propVisualCells(prop, p) : [p]).some((q) => {
      const c = world.topography?.(q.x, q.y);
      return !!(c?.wharf || c?.loadingBay || c?.track || c?.lane) || urbanPack && ((c?.feature === "paving" && !c.pavement) ||
        ["footway", "lane", "verge", "square", "dais", "court", "platform", "rail"].includes(c?.pavement ?? ""));
    });
  const onCliff = (p: Position, prop?: string) => {
    if (p.space !== "outside" || !world.topography) return false;
    return (prop ? propVisualCells(prop, p) : [p]).some((q) => {
      const h = world.topography!(q.x, q.y)?.height;
      if (h === undefined) return false;
      return [
        [-1, -1], [0, -1], [1, -1],
        [-1, 0], [1, 0],
        [-1, 1], [0, 1], [1, 1],
        [0, -2],
      ].some(([dx, dy]) => {
        const nh = world.topography!(q.x + dx, q.y + dy)?.height;
        return nh !== undefined && nh !== h;
      });
    });
  };
  // A house's platform, or the face it shows in the row below, is the house's.
  const onPlatform = (p: Position, prop?: string) => p.space === "outside" && !!world.topography &&
    (prop ? propVisualCells(prop, p) : [p]).some((q) =>
      !!world.topography!(q.x, q.y)?.plinth || !!world.topography!(q.x, q.y - 1)?.plinth);
  const usable = (p: Position, ignore?: string, prop?: string, sprite?: string) =>
    fits(p, ignore, prop, sprite) && !onPlatform(p, prop);
  const fits = (p: Position, ignore?: string, prop?: string, sprite?: string) =>
    !world.blocked(p.x, p.y, p.space) &&
    !onCliff(p, prop) &&
    !publicGround(p, prop) &&
    !reserved.has(at(p)) &&
    !(p.space === "outside" && world.protectedCell?.(p.x, p.y)) &&
    !occupied(p, ignore, prop, sprite) &&
    !actorsAt.has(at(p)) &&
    !doorsAt.has(at(p)) &&
    [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ].some(([x, y]) => !world.blocked(p.x + x, p.y + y, p.space));
  const workingRoute = (p: Position, prop: string, sprite: string, work: {x:number;y:number}, door: {x:number;y:number}) => {
    const footprint = propVisualCells(prop,p,sprite);
    if (!footprint.some(q => Math.abs(q.x-work.x)+Math.abs(q.y-work.y) === 1) ||
      footprint.some(q=>q.x===work.x && q.y===work.y)) return;
    const access = { ...work,space:"outside" };
    if (world.blocked(work.x,work.y,"outside") || Math.hypot(door.x-work.x,door.y-work.y)>18) return;
    const blocked = (q:{x:number;y:number}) => footprint.some(v=>v.x===q.x && v.y===q.y) ||
      world.blocked(q.x,q.y,"outside") || objectsAt.get(at({...q,space:"outside"}))?.some(o=>o.prop && propDefs[o.prop]?.solid);
    const path = route(door,work,q=>blocked(q) ? Infinity : 1,{maxNodes:160});
    return path.status === "found" ? [access,...path.path.map(q=>({...q,space:"outside"}))] : undefined;
  };
  /** Everything the settlement drinks from. A privy is kept away from these,
   * which is the one siting rule people actually observed. */
  const waters = () =>
    world.initialObjects
      .filter((o) => o.kind === "well" && o.pos.space === "outside")
      .map((o) => o.pos);
  /** Whether a prop with a `where` rule belongs at this spot. */
  const belongs = (key: string, at: Position, works: boolean, trades = false) => {
    const where = propDefs[key]?.where;
    if (!where) return true;
    if (where === "trade") return trades;
    const central =
      Math.hypot(at.x - middle.x, at.y - middle.y) < inner;
    if (where === "backyard") return !central;
    return works || !urbanPack;
  };
  /** A cell beside a doorway. The general test refuses anything within a step
   * of an entrance, which is precisely where a sign or a lantern hangs. */
  const freeAtDoor = (p: Position) =>
    !world.blocked(p.x, p.y, p.space) &&
    // A board hangs over the street and a lantern above the step, so neither
    // needs the cell kept clear the way a barrel does.
    !objectsAt.get(at(p))?.length;
  const populate = () => {
    for (const a of world.initialActors) {
      actorsAt.add(at(a.pos));
      actorById.set(a.id, a);
    }
    for (const b of world.places) {
      for (const p of buildingArtCells(b.sprite, b))
        (p.y < b.y ? roofCells : buildingCells).add(at({ ...p, space: "outside" }));
      for (let y=b.y;y<b.y+b.h;y++)
        for (let x=b.x;x<b.x+b.w;x++) buildingCells.add(at({x,y,space:"outside"}));
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          doorsAt.add(at({ x: b.entrance.x + dx, y: b.entrance.y + dy, space: "outside" }));
    }
    if (world.places.length) {
      let far = 0;
      for (const b of world.places)
        far = Math.max(
          far,
          Math.hypot(b.x - middle.x, b.y - middle.y),
        );
      inner = Math.max(14, far * 0.45);
    }
    for (const o of [...world.initialObjects]) {
      if (done.has(o.id)) continue;
      done.add(o.id);
      unindex(o);
      const planned = world.generatorVersion === 3 &&
        (!!o.prop || /^study-(prop|classical)/.test(o.sprite) || o.sprite.startsWith("worksite-") || o.sprite.startsWith("harbor-"));
      if (planned) {
        /* Explicit settlement furniture retains its function. */
        if (o.prop) {
          const entrance = o.pos.space === "outside" ? o.pos : world.place(o.pos.space)?.entrance;
          const local = (entrance && world.geography?.packAt(entrance.x,entrance.y)?.setting) ?? world.pack.setting;
          const key = regionalContainer(local,o.prop,random(seed,"regional-container",o.id));
          if (key && (o.pos.space !== "outside" || fits(o.pos,o.id,key) && belongs(key,o.pos,false))) {
            stamp(o,key);
          }
        }
      } else if (o.kind === "container")
        stamp(
          o,
          pick(
            o.id,
            o.pos.space === "outside" ? "yard" : "household",
            o.pos,
            // This object is a container: it can become a barrel or a bin,
            // never a washing line, and one that fits where it was planned.
            (key) => !!propDefs[key]?.container && belongs(key, o.pos, false) && !occupied(o.pos, o.id, key),
            true,
          ),
        );
      // A square's fountain keeps its own sprite; only the plain well is a prop.
      else if (o.kind === "well" && o.sprite === "well")
        stamp(o, pick(o.id, "water", o.pos));
      // The shared fire takes its period form the same way.
      else if (o.kind === "fire" && o.sprite === "fire")
        stamp(o, pick(o.id, "fire", o.pos));
      if (o.kind === "well") dressWell(o, o.prop);
      if (planned && o.prop && /^study-propb?-/.test(o.sprite)) {
        // A yard's privy takes the form and contents of its place and day.
        if (propDefs[o.prop]?.where === "privy") stamp(o, o.prop);
        const entrance = o.pos.space === "outside" ? o.pos : world.place(o.pos.space)?.entrance;
        const local = (entrance && world.geography?.packAt(entrance.x,entrance.y)?.setting) ?? world.pack.setting;
        if (equipmentProps[o.prop]) {
          const choices = equipmentChoices(local,o.prop);
          const key = o.sprite.startsWith("study-prop-equipment-") ? o.prop : choices[Math.floor(random(seed,"equipment-kind",o.id)*choices.length)] ?? o.prop;
          stamp(o,key);
        }
        const old = Number(/-(\d+)$/.exec(o.sprite)?.[1] ?? 0);
        const variant = equipmentVariant(local,o.prop,old);
        if (variant !== old) o.sprite = o.sprite.replace(/-\d+$/,`-${variant}`);
        if (o.prop === "leverPress" && variant === 1) o.name = "Screw press";
        if (o.prop === "well" && variant === 3) o.name = "Fieldstone spring basin";
      }
      index(o);
      if ((!planned || !!equipmentProps[o.prop ?? ""]) && o.prop && !usable(o.pos, o.id, o.prop, o.sprite)) {
        const original = { ...o.pos };
        const choices: Position[] = [];
        for (let r = 1; r <= (urbanPack ? 2 : 6); r++)
          for (let dy = -r; dy <= r; dy++)
            for (let dx = -r; dx <= r; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dy)) === r)
                choices.push({
                  ...original,
                  x: original.x + dx,
                  y: original.y + dy,
                });
            }
        const free = choices.find((p) => usable(p, o.id, o.prop, o.sprite));
        if (free) {
          unindex(o);
          o.pos = free;
          index(o);
        } else if (urbanPack && world.generatorVersion === 3 && o.pos.space === "outside" && o.kind === "container") {
          const household = world.households?.find((h) => h.storeId === o.id);
          const inside = household?.residence && [[2, 3], [8, 5], [2, 5], [2, 7], [8, 7], [4, 7]]
            .map(([x, y]) => ({ x, y, space: household.residence! }))
            .find((p) => usable(p, o.id, o.prop, o.sprite) && propVisualCells(o.prop!, p)
              .every((q) => !world.blocked(q.x, q.y, p.space)));
          if (inside) {
            unindex(o);
            o.pos = inside;
            index(o);
          } else if (!household) {
            unindex(o);
            world.initialObjects.splice(world.initialObjects.indexOf(o), 1);
          }
        }
      }
      const facing = workFrame(o.sprite, o.pos, undefined, o.owner);
      if (facing !== o.sprite && !occupied(o.pos, o.id, o.prop, facing)) {
        unindex(o); o.sprite = facing; index(o);
      }
    }
    // Seats round a big fire: a log behind and one in front, a stump or a
    // stone at each side. Close to the ring, so the general one-step clearance
    // does not apply; only the seat's own cell has to be free.
    const seatFree = (p: Position, prop: string) =>
      !world.blocked(p.x, p.y, p.space) &&
      !onCliff(p, prop) &&
      !(p.space === "outside" && world.protectedCell?.(p.x, p.y)) &&
      !occupied(p, undefined, prop) &&
      !actorsAt.has(at(p)) &&
      !doorsAt.has(at(p));
    for (const o of [...world.initialObjects]) {
      const def = o.prop ? propDefs[o.prop] : undefined;
      if (!def?.seats || done.has(`${o.id}-seats`)) continue;
      done.add(`${o.id}-seats`);
      const side = (def.span?.[0] ?? 0) + 1;
      const spots: [number, number, number][] = [
        [-side, 0, 2],
        [side, 0, 2],
        [0, -2, 0],
        [0, 2, 1],
      ];
      const key =
        def.seats === "log"
          ? "seatLog"
          : def.seats === "stone"
            ? "seatStone"
            : "seatMat";
      spots.forEach(([dx, dy, variant], n) => {
        const spot = { ...o.pos, x: o.pos.x + dx, y: o.pos.y + dy };
        if (!seatFree(spot, key) || random(seed, "seat", o.id, n) < 0.1) return;
        const seat: WorldObject = {
          id: `${o.id}-seat-${n}`,
          name: "",
          kind: "container",
          pos: spot,
          sprite: "",
          inventory: {},
        };
        stamp(seat, key);
        // A log turns its end to the fire at the sides; the stones and mats
        // take whichever shape they rolled.
        if (key === "seatLog") seat.sprite = `study-propb-seat-log-${variant}`;
        world.initialObjects.push(seat);
        index(seat);
        done.add(seat.id);
      });
      if (o.pos.space === "outside") {
        const local = world.geography?.packAt(o.pos.x, o.pos.y)?.setting ?? world.pack.setting;
        const woodSpot = ([
          [side + 1, 3],
          [-side - 1, 3],
          [side + 2, 3],
          [-side - 2, 3],
          [side + 1, -3],
          [-side - 1, -3],
          [0, 5],
          [0, -4],
        ] as const)
          .map(([dx, dy]) => ({ ...o.pos, x: o.pos.x + dx, y: o.pos.y + dy }))
          .find((p) => seatFree(p, "woodpile"));
        if (woodSpot) {
          const stack: WorldObject = {
            id: `${o.id}-firewood`,
            name: "",
            kind: "container",
            pos: woodSpot,
            sprite: "",
            inventory: {},
          };
          stamp(stack, "woodpile");
          stack.sprite = "study-propb-woodpile-2";
          world.initialObjects.push(stack);
          index(stack);
          done.add(stack.id);
        }
        if ((local?.year ?? 0) >= -6000 && o.prop !== "threeStoneHearth") {
          const potSpot = ([
            [side, 1],
            [-side, 1],
            [1, 1],
            [-1, 1],
            [side, -1],
            [-side, -1],
            [side + 1, 0],
            [-side - 1, 0],
          ] as const)
            .map(([dx, dy]) => ({ ...o.pos, x: o.pos.x + dx, y: o.pos.y + dy }))
            .find((p) => seatFree(p, "pot"));
          if (potSpot) {
            const pot: WorldObject = {
              id: `${o.id}-pot`,
              name: "",
              kind: "container",
              pos: potSpot,
              sprite: "",
              inventory: {},
            };
            stamp(pot, "pot");
            pot.sprite = "study-propb-earthen-pot-0";
            world.initialObjects.push(pot);
            index(pot);
            done.add(pot.id);
          }
        }
      }
    }
    // A band's shelter sprite already carries its fire and gear.
    const bare = urbanPack ? 0.75 : lifeway(world.pack.setting)?.camp.form === "band" ? 0.9 : 0.2;
    for (const b of world.places) {
      if (places.has(b.id) || isRuin(b) || (b.claim.startsWith("worksite-") || b.claim.startsWith("waterfront-"))) continue;
      places.add(b.id);
      const worker = actorById.get(b.owner);
      const livelihood = worker && livelihoodOf(world.pack, worker);
      const process = livelihood && processFor(livelihood);
      const fittingChoices = process?.family === "transform" && workplaceFor(livelihood!.activity) === "workshop"
        ? process.stations.flatMap((family) =>
            [...kit.contexts.work, ...kit.contexts.tool, ...kit.contexts.yard, ...kit.contexts.household]
              .filter((key) => propDefs[key]?.family === family))
        : [];
      const fitting = tradeFitting(
        b.name, tech.iron, loom,
        tech.balance && rareScale(b.name, random(seed, "scale", b.id)) &&
          scales.every((p) => Math.hypot(p.x - b.x, p.y - b.y) >= 24),
      ) ?? kit.contexts.work.find((k) => tradeWorks[k]?.test(`${b.name} ${livelihood?.id ?? ""}`)) ?? fittingChoices[0];
      const alreadyFitted = fitting && world.initialObjects.some((o) =>
        propDefs[o.prop ?? ""]?.family === propDefs[fitting]?.family &&
        (!o.owner || o.owner === b.owner) &&
        Math.hypot(o.pos.x - b.entrance.x, o.pos.y - b.entrance.y) < 5);
      // Half the buildings in a town get nothing in the yard at all. Every
      // house with its own bin and washing line is what made a street read as
      // a back yard. The frontage below is placed either way.
      // Side-of-house and yard pockets, never entrance tiles or street centers.
      const planned = world.propSlots?.(b.id);
      const bareYard = !fitting || alreadyFitted
        ? planned?.furnished || b.landUse === "industrial" || b.landUse === "downtown" ||
          b.landUse === "commercial" || random(seed, "yard-empty", b.id) < bare
        : false;
      const pockets: Position[] = planned
        ? [...planned.work, ...planned.yard].map((p) => ({
            ...p,
            space: "outside",
          }))
        : [
            { x: b.x - 2, y: b.y + b.h - 1, space: "outside" },
            { x: b.x + b.w + 2, y: b.y + b.h - 1, space: "outside" },
            { x: b.x - 2, y: b.y + b.h + 2, space: "outside" },
            { x: b.x + b.w + 2, y: b.y + b.h + 2, space: "outside" },
          ];
      // A broad prop may not fit on the slot's anchor even though the same
      // work pocket has clear ground a few steps away. Search outward inside
      // that local zone before dropping the object from the composition.
      // Where the household has a plot the search stays on it; without one it
      // keeps close, or a kiln walks out onto the green.
      const plotted = !!world.yardOwner && pockets.some((p) => world.yardOwner!(p.x, p.y) === b.owner);
      const seenCandidates = new Set<string>();
      const candidates: Position[] = [];
      for (const pocket of pockets)
        for (let r = 0; r <= (urbanPack || !plotted ? 1 : 4); r++)
          for (let dy = -r; dy <= r; dy++)
            for (let dx = -r; dx <= r; dx++) {
              if (r && Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
              const p = { ...pocket, x: pocket.x + dx, y: pocket.y + dy };
              const key = at(p);
              if (seenCandidates.has(key) || plotted && world.yardOwner!(p.x, p.y) !== b.owner) continue;
              seenCandidates.add(key);
              candidates.push(p);
            }
      const domestic = b.access === "household";
      if (!bareYard && candidates.length) {
        const id = `${b.id}-prop0`;
        const works = worksite.test(`${b.name} ${b.entranceLabel}`);
        const trades = trading.test(`${b.name} ${b.entranceLabel} ${worker?.role ?? ""}`);
        const tools = works || random(seed, "tool-slot", id) < 0.16;
        const chosen = (!alreadyFitted && fitting) || pick(id, tools ? "tool" : "work", candidates[0],
          key => !tradeWorks[key] && belongs(key, candidates[0], works, trades) &&
            (propDefs[key]?.where !== "backyard" || domestic));
        if (chosen) {
          const o: WorldObject = { id, name: "", kind: "container", pos: candidates[0], sprite: "", inventory: {}, owner: b.owner };
          stamp(o, chosen);
          const wallDistance = (p: Position) => Math.max(b.x - p.x, 0, p.x - (b.x + b.w - 1)) +
            Math.max(b.y - p.y, 0, p.y - (b.y + b.h - 1));
          const byWall = /^study-propb-(spade|rake|pitchfork)-/.test(o.sprite) || chosen === "grainPit" || (!fitting && propDefs[chosen].container);
          const spots = byWall ? [...candidates].sort((a, c) => wallDistance(a) - wallDistance(c)) : candidates;
          const work = planned?.work[0] ?? b.entrance;
          const target = { ...work, space: "outside" };
          const frameAt = (p: Position) => workFrame(o.sprite, p, p.x === target.x && p.y === target.y ? { ...b.entrance, space: "outside" } : target, b.owner);
          const site = fitting === chosen && world.generatorVersion === 3 ? world.activitySites?.(b.owner) : undefined;
          let approach: Position[] | undefined;
          const pos = site ? spots.find(p => usable(p,undefined,chosen,frameAt(p)) &&
            (approach=workingRoute(p,chosen,frameAt(p),site.work,b.entrance))) : (/^study-propb-(spade|rake|pitchfork)-/.test(o.sprite) &&
            spots.find(p => frameAt(p) !== o.sprite && usable(p, undefined, chosen, frameAt(p)))) ||
            spots.find(p => usable(p, undefined, chosen, frameAt(p)));
          if (pos) {
            approach?.forEach(q=>reserved.add(at(q)));
            o.pos = pos;
            o.sprite = frameAt(pos);
            if (chosen === "beamScale") scales.push(pos);
            world.initialObjects.push(o);
            index(o);
            done.add(o.id);
          }
        }
      }
      const venue = venueOfClaim(b.claim);
      const owner = actorById.get(b.owner);
      const emblem = emblemFor(
        venue?.kind,
        owner?.origin?.livelihood,
        owner?.role,
        b.name,
      );
      if (sign || venue || doorway !== undefined) {
        // Most household workshops stay unsigned; a named shop is signed only
        // when its trade has a mark of its own.
        // The player's own shop is always signed: it is the one they look for.
        const mine = b.owner === "player" && b.access === "public";
        const trades =
          emblem !== undefined &&
          (mine ||
            random(seed, "board", b.id) <
              // Whole words: "workshop" is not a shop.
              (/\b(shop|store|market|stall|apothecary|tea)\b/i.test(b.name)
                ? 0.8
                : 0.4));
        const hung = sign && emblem !== undefined ? wallSignFor(world.pack, sign, emblem, venue?.kind, mine) : undefined;
        const boardable = !!hung;
        // Signs keep apart, and the same mark further apart still: a row
        // of identical tea boards reads as wallpaper.
        const nearbySign = world.initialObjects.some((o) => {
          if (!o.prop?.startsWith("wallsign-")) return false;
          const d = Math.hypot(o.pos.x - b.entrance.x, o.pos.y - b.entrance.y);
          return d < 4 || (d < 14 && o.sprite.endsWith(`-${emblem}`));
        });
        const wanted = venue?.marker
          ? "marker"
          : venue && !venue.open && boardable
            ? hung!.key
            : venue?.sign === "lantern" && doorway !== undefined
              ? "doorLantern"
              : !venue && trades && boardable && (mine || !nearbySign)
                ? hung!.key
                : undefined;
        // A wall sign hangs right of the door, off a wall of this house.
        const walled = wanted?.startsWith("wallsign-");
        const beside = wanted
          ? (walled ? [[1, 0], [2, 0]] : [
              [1, 0],
              [-1, 0],
              [1, 1],
              [-1, 1],
              [0, 1],
              [2, 0],
              [-2, 0],
            ])
              .map(([dx, dy]) => ({
                x: b.entrance.x + dx,
                y: b.entrance.y + dy,
                space: "outside" as const,
              }))
              .find(
                (p) =>
                  freeAtDoor(p) &&
                  (!walled ||
                    (p.x < b.x + b.w &&
                      !world.places.some(
                        (place) => place.entrance.x === p.x && Math.abs(place.entrance.y - p.y) <= 1,
                      ))),
              )
          : undefined;
        if (wanted && beside) {
          const o: WorldObject = {
            id: `${b.id}-frontage`,
            name: "",
            kind: "container",
            pos: beside,
            sprite: "",
            inventory: {},
            owner: b.owner,
          };
          if (wanted === "marker" && venue?.marker) {
            o.kind = "monument";
            o.name = venue.marker.name;
            o.description = venue.marker.description;
            o.sprite = `study-propb-sacred-marker-${venue.marker.variant}`;
          } else {
            stamp(o, wanted);
            if (venue)
              o.description = `Hung at the door of ${venue.label.replace(/^The /, "the ")}.`;
            o.sprite =
              hung && wanted === hung.key
                ? `study-propb-${propDefs[hung.key].family}-${hung.variant}`
                : `study-propb-door-lantern-${doorway}`;
          }
          if (walled) {
            o.name = `${signLabels[emblem!]} sign · ${b.name}`;
            o.description = `A sign hung from the wall beside the door of ${b.name}.`;
          }
          world.initialObjects.push(o);
          index(o);
          done.add(o.id);
        }
      }
      // One privy per household, at the far end of the yard and at least half
      // a dozen paces from the water. Downwind is not modelled; distance is.
      // A terrace shares one, which is what a town actually had; a farmstead
      // builds its own. Spacing does the sharing: the first house on a block
      // to roll one takes it, and its neighbours find the ground taken.
      const spacing = urbanPack ? 11 : 5;
      if (
        domestic && !b.claim.startsWith("yard-") && !planned?.furnished &&
        random(seed, "privy-here", b.id) < (urbanPack ? 0.4 : 0.55) &&
        !privies.some((p) => Math.hypot(p.x - b.x, p.y - b.y) < spacing)
      ) {
        // Clear of the shared fire as well as the water: people eat there.
        const drink = [...waters(), ...world.initialObjects
          .filter((o) => o.kind === "fire" && o.pos.space === "outside").map((o) => o.pos)];
        // The planned slots are the household's own ground. Off them the
        // search stays tight to the wall, or a privy ends up in the street.
        const around: Position[] = [...candidates];
        const reach = urbanPack ? 1 : 3;
        for (let dy = -reach; dy <= reach + 1; dy++)
          for (let dx = -reach; dx <= reach; dx++)
            around.push({
              x: b.x + (dx < 0 ? dx : b.w + dx),
              y: b.y + (dy < 0 ? dy : b.h + dy),
              space: "outside",
            });
        const fromWater = (p: Position) =>
          Math.min(
            ...drink.map((q) => Math.hypot(q.x - p.x, q.y - p.y)),
            Infinity,
          );
        const cx = b.x + b.w / 2,
          cy = b.y + b.h / 2;
        // Across the house from its door, where the street does not see it.
        const behind = (p: Position) =>
          (p.x + 0.5 - cx) * (b.entrance.x + 0.5 - cx) + (p.y + 0.5 - cy) * (b.entrance.y + 0.5 - cy) < 0;
        // A yard has one of whatever this place does; where the kit offers
        // both a midden and a muck heap, which one is the household's.
        const kinds = kit.contexts.privy;
        const key = kinds.length
          ? weighted(kinds, random(seed, "privy-kind", b.id))
          : undefined;
        const far = key && around
          .filter((p) => usable(p, undefined, key))
          // Half a dozen paces from the water, then behind the house, then
          // furthest from the door: the bottom of the yard, not beside the well.
          .sort(
            (p, q) =>
              Math.min(fromWater(q), 6) - Math.min(fromWater(p), 6) ||
              Number(behind(q)) - Number(behind(p)) ||
              Math.hypot(q.x - b.entrance.x, q.y - b.entrance.y) -
                Math.hypot(p.x - b.entrance.x, p.y - b.entrance.y),
          )[0];
        if (far && key) {
          const o: WorldObject = {
            id: `${b.id}-privy`,
            name: "",
            kind: "container",
            pos: far,
            sprite: "",
            inventory: {},
            owner: b.owner,
          };
          stamp(o, key);
          world.initialObjects.push(o);
          index(o);
          privies.push(far);
          done.add(o.id);
        }
      }
    }
    // Each settlement's own midden, out past its last house and away from the
    // water, with whatever scavenges it living there.
    const setting = world.pack.setting;
    if (setting && middenYears(setting)) {
      const towns = world.settlements.length
        ? world.settlements
        : [{ id: "local", ...world.spawn }];
      const houses = world.places.filter((b) => !isRuin(b) && b.w >= 2 && !b.claim.startsWith("worksite-"));
      const drink = waters();
      for (const town of towns) {
        const id = `${town.id}-midden`;
        if (done.has(id)) continue;
        const mine = houses.filter(
          (b) =>
            towns.reduce((a, t) =>
              Math.hypot(b.x - a.x, b.y - a.y) <=
              Math.hypot(b.x - t.x, b.y - t.y)
                ? a
                : t,
            ) === town,
        );
        if (mine.length < 3) continue;
        const far = mine.reduce((a, b) =>
          Math.hypot(a.x - town.x, a.y - town.y) >=
          Math.hypot(b.x - town.x, b.y - town.y)
            ? a
            : b,
        );
        const out = Math.atan2(far.y - town.y, far.x - town.x);
        let spot: Position | undefined;
        for (let away = 3; away <= 9 && !spot; away++)
          for (const turn of [0, 0.4, -0.4, 0.8, -0.8]) {
            const p: Position = {
              x: Math.round(
                far.x + far.w / 2 + Math.cos(out + turn) * (away + far.w / 2),
              ),
              y: Math.round(
                far.y + far.h / 2 + Math.sin(out + turn) * (away + far.h / 2),
              ),
              space: "outside",
            };
            if (
              propVisualCells("communalMidden", p).every((q) =>
                usable({ ...q, space: "outside" }),
              ) &&
              drink.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= 8)
            ) {
              spot = p;
              break;
            }
          }
        if (!spot) continue;
        const o: WorldObject = {
          id,
          name: "",
          kind: "container",
          pos: spot,
          sprite: "",
          inventory: {},
        };
        stamp(o, "communalMidden");
        world.initialObjects.push(o);
        index(o);
        done.add(id);
        const local =
          world.geography?.packAt(spot.x, spot.y)?.setting ?? setting;
        const kept = faunaAt(local).map((f) => f.id);
        // Pigs where they are kept, otherwise the village dogs; not every heap
        // has someone at it when you pass.
        const species =
          kept.includes("pig") && random(seed, "midden-pig", id) < 0.6
            ? "pig"
            : kept.includes("dog")
              ? "dog"
              : undefined;
        if (!species || random(seed, "midden-scavengers", id) < 0.3) continue;
        const members = [
          { x: spot.x - 2, y: spot.y + 1 },
          { x: spot.x + 2, y: spot.y + 1 },
          { x: spot.x, y: spot.y + 2 },
        ]
          .slice(0, species === "pig" ? 3 : 2)
          .filter((p) => !world.blocked(p.x, p.y, "outside"))
          .map((p) => ({ ...p, direction: 1 as const }));
        if (members.length)
          scavengers.push({
            id: `${id}-${species}`,
            speciesId: species,
            members,
            pos: { ...members[0], space: "outside" },
            home: { ...spot },
            homeRadius: 4,
            state: "forage",
            nextDecisionAt: 0,
            stride: 0,
            since: 0,
          });
      }
    }
    placeSettlementDetails(world, seed, {
      free: (p, prop) => usable(p, undefined, prop),
      stamp,
      front: (p, prop, doorY) => {
        if (occupied(p, undefined, prop, undefined, doorY) || onCliff(p, prop) || onPlatform(p, prop)) return false;
        // Only the wall side of a wide footway can hold goods. Keep a walk past the whole display.
        return propVisualCells(prop, p).filter(q => q.y === p.y).every(({ x, y }) => {
          const q = { x, y, space: "outside" };
          if (reserved.has(at(q)) || doorsAt.has(at(q)) || actorsAt.has(at(q)) ||
              world.blocked(x, y, q.space) || world.blocked(x, y + 1, q.space) ||
              objectsAt.get(at({ ...q, y: y + 1 }))?.some(o => propDefs[o.prop ?? ""]?.solid)) return false;
          const c = world.topography?.(x, y);
          if (c?.lane || c?.track || c?.wharf || c?.loadingBay || c?.crossing || c?.field || c?.pathArt?.length) return false;
          if (c?.pavement !== "footway") return !world.protectedCell?.(x, y) && !publicGround(q);
          const walk = world.topography?.(x, y + 1);
          return y === doorY && walk?.pavement === "footway" && !walk.lane && !walk.track && !walk.crossing;
        });
      },
      add: (o) => {
        world.initialObjects.push(o);
        index(o);
        done.add(o.id);
      },
      reserve: (cells) => cells.forEach((p) => reserved.add(at(p))),
    });
    if (world.pack.year < 1750) for (const actor of world.initialActors) {
      if (actor.kind !== "human" || done.has(`${actor.id}-work-fitting`)) continue;
      done.add(`${actor.id}-work-fitting`);
      const site = world.activitySites?.(actor.id);
      const livelihood = livelihoodOf(world.pack, actor);
      const process = livelihood && processFor(livelihood);
      if (!site || process?.family !== "transform" || workplaceFor(livelihood!.activity) !== "workshop") continue;
      const localPack = world.geography?.packAt(site.work.x, site.work.y);
      const localKit = localPack ? propKit(localPack) : kit;
      const fitting = process.stations.flatMap((family) =>
        [...localKit.contexts.work, ...localKit.contexts.tool, ...localKit.contexts.yard, ...localKit.contexts.household]
          .filter((key) => propDefs[key]?.family === family))[0];
      if (!fitting) continue;
      const family = propDefs[fitting].family;
      if (world.initialObjects.some((o) => o.pos.space === "outside" &&
        propDefs[o.prop ?? ""]?.family === family &&
        (!o.owner || o.owner === actor.id ||
          (site.home.x === world.activitySites?.(o.owner)?.home.x &&
           site.home.y === world.activitySites?.(o.owner)?.home.y)) &&
        Math.hypot(o.pos.x - site.work.x, o.pos.y - site.work.y) <= 7)) continue;
      const entrance = site.employment && world.place(site.employment.id)?.entrance;
      const positions = [
        [0,-1], [-1,0], [1,0], [0,1], [0, -2], [-2, 0], [2, 0], [0, 2],
        [-2, -1], [2, -1], [-1, 2], [1, 2],
        [0, -3], [-3, 0], [3, 0], [0, 3],
      ];
      let approach: Position[] | undefined;
      const fixture = propSprite(fitting)!;
      const pos = positions.map(([dx, dy]) => ({ x: site.work.x + dx, y: site.work.y + dy, space: "outside" }))
        .find((p) => usable(p, undefined, fitting) && (approach=workingRoute(p,fitting,fixture,site.work,entrance || site.home)));
      if (!pos) continue;
      const o: WorldObject = { id: `${actor.id}-work-fitting`, name: "", kind: "container",
        pos, sprite: "", inventory: {} };
      stamp(o, fitting);
      approach?.forEach(q=>reserved.add(at(q)));
      world.initialObjects.push(o);
      index(o);
      done.add(o.id);
    }
    // An unowned fallen stick near the arrival point makes the initial interaction
    // discoverable without giving every character a historically specific weapon.
    if (!done.has("prop-arrival-stick")) {
      done.add("prop-arrival-stick");
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [2, 0],
      ]) {
        const pos = {
          ...world.spawn,
          x: world.spawn.x + dx,
          y: world.spawn.y + dy,
        };
        if (!usable(pos)) continue;
        const o: WorldObject = {
          id: "prop-arrival-stick",
          name: "",
          kind: "container",
          pos,
          sprite: "",
          inventory: {},
        };
        stamp(o, "stick");
        world.initialObjects.push(o);
        break;
      }
    }
    // Deadwood under the trees: something to pick up and swing wherever the
    // player wanders, not just at the spawn point.
    if (!done.has("prop-branches")) {
      done.add("prop-branches");
      let dropped = 0;
      for (let dy = -24; dy <= 24 && dropped < 10; dy++)
        for (let dx = -24; dx <= 24 && dropped < 10; dx++) {
          const pos = {
            ...world.spawn,
            x: world.spawn.x + dx,
            y: world.spawn.y + dy,
          };
          if (pos.space !== "outside" || !usable(pos)) continue;
          const wooded = [
            [0, 1],
            [1, 0],
            [0, -1],
            [-1, 0],
          ].some(([x, y]) =>
            ["small", "medium", "large"].includes(
              plantClass(world.decoration(pos.x + x, pos.y + y)?.sprite),
            ),
          );
          if (!wooded) continue;
          const id = `prop-branch-${pos.x},${pos.y}`;
          if (random(seed, "branch", id) > 0.3) continue;
          const o: WorldObject = {
            id,
            name: "",
            kind: "container",
            pos,
            sprite: "",
            inventory: {},
          };
          stamp(o, "branch");
          world.initialObjects.push(o);
          index(o);
          dropped++;
        }
    }
  };
  const activate = world.activate?.bind(world),
    restore = world.restoreDistricts?.bind(world),
    fauna = world.fauna?.bind(world);
  populate();
  world.refreshRoutines?.();
  return {
    ...world,
    activate: activate
      ? (x, y) => {
          activate(x, y);
          populate();
        }
      : undefined,
    restoreDistricts: restore
      ? (ids) => {
          restore(ids);
          populate();
        }
      : undefined,
    fauna: (x, y, unchangedTerrain) => [...(fauna?.(x, y, unchangedTerrain) ?? []), ...scavengers],
  };
}
