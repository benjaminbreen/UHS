import { prefix, random, randomFrom } from "../../core/random";
import type { WorldModel } from "../../core/types";
import type { FaunaGroup } from "../../core/fauna";
import { subsistenceFor } from "../../content/characters/resolve";
import { tideLevels } from "../../content/geography/waterscapes";
import {
  faunaAt,
  faunaProfile,
  habitatTags,
  type FaunaProfile,
  type HabitatTag,
} from "../../content/fauna";

/** What the cell offers an animal, read off the topography it already has. */
export function habitatTagsAt(world: WorldModel, x: number, y: number, surveyEdge = true) {
  const tags = new Set<HabitatTag>();
  const cell = world.topography?.(x, y);
  if (!cell) return tags;
  const terrain = world.terrain(x, y, "outside");
  if (cell.field) tags.add(cell.field.crop === "pasture" ? "pasture" : "field");
  if (cell.feature === "paving") tags.add("settlement");
  if (
    cell.feature === "bank" ||
    (cell.waterVisual &&
      cell.waterVisual.distance >= 0 &&
      cell.waterVisual.distance < cell.waterVisual.shoreWidth)
  )
    tags.add("shore");
  if (terrain === "marsh") tags.add("wetland");
  if (cell.surface === "water" && !cell.bridge) tags.add("water");
  if (terrain === "rock") tags.add("rock");
  const h = cell.habitat;
  if (h) {
    if (h.kind === "open" || h.kind === "meadow") tags.add("open-grass");
    if (h.kind === "scrub" || h.ecology === "dry-scrub") tags.add("scrub");
    if (h.kind === "woodland") tags.add("woodland");
    if (h.kind === "hollow" || h.ecology === "wetland") tags.add("wetland");
    if (h.kind === "exposed") tags.add("rock");
    // An edge is where cover changes within a few cells either way.
    const wooded = h.kind === "woodland";
    if (surveyEdge) for (const [dx, dy] of [
      [3, 0],
      [-3, 0],
      [0, 3],
      [0, -3],
    ]) {
      const other = world.topography?.(x + dx, y + dy)?.habitat;
      if (other && (other.kind === "woodland") !== wooded) {
        tags.add("forest-edge");
        break;
      }
    }
  }
  if (settlementDistance(world, x, y) < 3) tags.add("settlement");
  return tags;
}

/** Cells from the edge of the nearest settlement that has been built. */
export function settlementDistance(world: WorldModel, x: number, y: number) {
  let best = Infinity;
  for (const s of world.settlements)
    best = Math.min(best, Math.hypot(s.x - x, s.y - y) - s.size);
  return best;
}

function suitability(profile: FaunaProfile, tags: Set<HabitatTag>) {
  let best = 0;
  for (const h of profile.habitats)
    if (tags.has(h.tag)) best = Math.max(best, h.weight);
  return best;
}

/** A species' habitat weights as bit and weight, built once per species. */
const weights = new Map<string, readonly [mask: number, weight: number][]>();
function weightsFor(speciesId: string) {
  let w = weights.get(speciesId);
  if (!w) {
    const p = faunaProfile(speciesId);
    w = (p?.habitats ?? []).map(
      (h) => [1 << habitatTags.indexOf(h.tag), h.weight] as const,
    );
    weights.set(speciesId, w);
  }
  return w;
}

/** A crop in the ground: sown, green or ripe. Pasture, fallow, bare tilth
 * and stubble are open to stock, as they were. */
export function standingCrop(world: WorldModel, x: number, y: number) {
  const f = world.topography?.(x, y)?.field;
  return (
    !!f &&
    !f.ditch &&
    f.crop !== "pasture" &&
    f.crop !== "fallow" &&
    (f.stage === "sown" || f.stage === "green" || f.stage === "ripe")
  );
}

/** How well a cell suits a species, 0 to 1. The sim asks this for every cell
 * an animal might step on, so the tags of a cell are worked out once and kept
 * as a bitmask; terrain does not change under us. The cache is thrown away
 * whole when it grows past a long walk's worth of ground. */
export function habitatScorer(world: WorldModel) {
  const masks = new Map<string, number>();
  return (speciesId: string, x: number, y: number) => {
    const key = `${x},${y}`;
    let mask = masks.get(key);
    if (mask === undefined) {
      if (masks.size > 60000) masks.clear();
      mask = 0;
      for (const tag of habitatTagsAt(world, x, y))
        mask |= 1 << habitatTags.indexOf(tag);
      masks.set(key, mask);
    }
    let best = 0;
    for (const [bit, weight] of weightsFor(speciesId))
      if (mask & bit && weight > best) best = weight;
    return best;
  };
}

const spawned = new WeakMap<WorldModel, Set<string>>();
const ATTEMPTS = 8;

/** The 64-cell block a cell belongs to. */
export function faunaBlockOf(x: number, y: number) {
  return `${Math.floor(x / 64)},${Math.floor(y / 64)}`;
}

/** Let a block spawn again. The engine calls this when it drops the groups of
 * a block the player has walked far away from, so walking a long way does not
 * grow the save without bound and walking back still finds animals there. */
export function forgetFaunaBlock(world: WorldModel, key: string) {
  spawned.get(world)?.delete(key);
}

function* faunaBlocks(x: number, y: number) {
  const gx = Math.floor(x / 64), gy = Math.floor(y / 64);
  for (let cy = gy - 1; cy <= gy + 1; cy++)
    for (let cx = gx - 1; cx <= gx + 1; cx++)
      yield { cx, cy, key: `${cx},${cy}` };
}

export type PreparedWildlife = Map<string, FaunaGroup[] | Map<number, FaunaGroup[]>>;
export function prepareWildlife(world: WorldModel, seed: string) {
  const blocks: PreparedWildlife = new Map();
  const season = world.pack.setting!.season;
  let shelf = false;
  const survey = { ...world, blocked(x: number, y: number, space: string) {
    if (!shelf && world.topography?.(x, y)?.waterVisual?.shelf !== undefined) shelf = true;
    return world.blocked(x, y, space);
  } };
  for (const block of faunaBlocks(world.spawn.x, world.spawn.y)) {
    shelf = false;
    const low = wildBlock(survey, seed, block);
    if (!shelf || !world.setSeason) blocks.set(block.key, low);
    else {
      const tides = new Map([[0, low]]);
      try {
        for (const tide of tideLevels.slice(1)) {
          world.setSeason(season, tide);
          tides.set(tide, wildBlock(world, seed, block));
        }
      } finally { world.setSeason(season, 0); }
      blocks.set(block.key, tides);
    }
  }
  return blocks;
}

/** Wild and commensal groups for previously unseen blocks around the player. */
export function spawnFauna(world: WorldModel, seed: string, x: number, y: number, prepared?: PreparedWildlife, tide = 0) {
  let done = spawned.get(world);
  if (!done) spawned.set(world, (done = new Set()));
  const groups: FaunaGroup[] = [];
  for (const block of faunaBlocks(x, y)) {
    if (done.has(block.key)) continue;
    done.add(block.key);
    const ready = prepared?.get(block.key);
    const cached = ready instanceof Map ? ready.get(tide) : ready;
    prepared?.delete(block.key);
    groups.push(...(cached ? structuredClone(cached) : wildBlock(world, seed, block)));
  }
  return groups;
}

/** Looks over the ground the next `spawnFauna` at a place will ask about, a spot at a time. Every answer is kept, so this decides nothing. */
export function* scoutFauna(world: WorldModel, seed: string, x: number, y: number): Generator<void, void> {
  for (const block of faunaBlocks(x, y)) {
    if (spawned.get(world)?.has(block.key)) continue;
    for (const { px, py, edge } of wildSpots(world, seed, block)) {
      if (!world.blocked(px, py, "outside")) habitatTagsAt(world, px, py, edge);
      yield;
    }
  }
}

/** Where the dice put a species in a block, before the ground has its say. */
function* wildSpots(world: WorldModel, seed: string, { cx, cy, key: k }: { cx: number; cy: number; key: string }) {
  const setting = (
    world.geography?.packAt(cx * 64 + 32, cy * 64 + 32) ?? world.pack
  ).setting;
  if (!setting?.environment) return;
  // Herding as a share of how people here live: where it is most of it,
  // the country round a settlement is full of stock.
  const shares = subsistenceFor(setting)?.shares;
  const herding = Math.min(1, (shares?.herding ?? 0) / 0.25);
  // Farmed country is hunted out and fenced: its deer and boar keep to
  // what woods are left. Herders hunt too, but share the grass with them.
  const hunted = Math.max(
    0.25,
    1 - (shares?.farming ?? 0) * 1.3 - (shares?.herding ?? 0) * 0.5,
  );
  for (const p of faunaAt(setting)) {
    const ranging =
      p.density <= 0 ? (p.keeping?.ranging ?? 0) * herding : 0;
    if (p.density <= 0 && !ranging) continue;
    const rate = (ranging || p.density) / ATTEMPTS;
    const best = Math.max(0, ...p.habitats.map(h => h.weight));
    const edge = p.habitats.some(h => h.tag === "forest-edge");
    const rolls = prefix(seed, "fauna", k, p.id);
    const chance = (score: number, d: number) => {
      let value = rate * score;
      if (ranging && d < 0) value *= 0.5;
      if (p.category === "wild" && p.prey === "ungulate") value *= hunted;
      if (p.category === "commensal" && d > 6) value *= 0.15;
      return value;
    };
    for (let i = 0; i < ATTEMPTS; i++) {
      const present = randomFrom(rolls, i, "present");
      if (present >= rate * best) continue;
      const px =
          cx * 64 +
          4 +
          Math.floor(randomFrom(rolls, i, "x") * 56),
        py =
          cy * 64 +
          4 +
          Math.floor(randomFrom(rolls, i, "y") * 56);
      const d = settlementDistance(world, px, py);
      if (d < p.minimumSettlementDistance) continue;
      // Kept animals graze near home, no further than they can be walked
      // out and back in a day. Within the bounds too: a place's commons,
      // fallow and waste were grazed, and its radius takes them all in.
      if (ranging && d > 70) continue;
      if (present >= chance(best, d)) continue;
      yield { p, i, px, py, ranging, edge, takes: (tags: Set<HabitatTag>) => present < chance(suitability(p, tags), d) };
    }
  }
}

function wildBlock(world: WorldModel, seed: string, block: { cx: number; cy: number; key: string }) {
  const groups: FaunaGroup[] = [], { cx, cy, key: k } = block;
  for (const { p, i, px, py, ranging, edge, takes } of wildSpots(world, seed, block)) {
    if (world.blocked(px, py, "outside") || world.protectedCell?.(px, py)) continue;
    const tags = habitatTagsAt(world, px, py, edge);
    if (ranging && tags.has("field")) continue;
    if (!takes(tags)) continue;
    const members = placeMembers(
      world,
      seed,
      `${k}:${p.id}:${i}`,
      p,
      px,
      py,
    );
    if (!members.length) continue;
    const bird = p.locomotion === "ground-and-flight";
    groups.push({
      id: `fauna-${p.id}-${cx}-${cy}-${i}`,
      speciesId: p.id,
      members,
      pos: { x: px, y: py, space: "outside" },
      home: { x: px, y: py, space: "outside" },
      homeRadius: bird ? 10 : p.cohesionRadius * 3,
      state: bird ? "perch" : ranging && p.art.graze ? "graze" : "idle",
      nextDecisionAt: 0,
      stride: 0,
      since: 0,
    });
    // Young keep to the adults: a colony of kits with no doe is wrong.
    const young = p.young && faunaProfile(p.young.id);
    if (
      young &&
      random(seed, "fauna", k, p.id, i, "young") < p.young!.chance
    ) {
      const yx = px + 2,
        yy = py + 1;
      const kits = placeMembers(
        world,
        seed,
        `${k}:${young.id}:${i}`,
        young,
        yx,
        yy,
      );
      if (kits.length)
        groups.push({
          id: `fauna-${young.id}-${cx}-${cy}-${i}`,
          speciesId: young.id,
          members: kits,
          pos: { x: yx, y: yy, space: "outside" },
          home: { x: px, y: py, space: "outside" },
          homeRadius: young.cohesionRadius * 2,
          follows: `fauna-${p.id}-${cx}-${cy}-${i}`,
          state: "idle",
          nextDecisionAt: 0,
          stride: 0,
          since: 0,
        });
    }
  }
  return groups;
}

/** The group's animals on free cells of the anchor's level, leader first. */
export function placeMembers(
  world: WorldModel,
  seed: string,
  key: string,
  p: FaunaProfile,
  x: number,
  y: number,
) {
  const count =
    p.groupSize[0] +
    Math.floor(
      random(seed, "fauna", key, "count") *
        (p.groupSize[1] - p.groupSize[0] + 1),
    );
  const level = world.topography?.(x, y).height;
  const members: FaunaGroup["members"][number][] = [
    { x, y, direction: random(seed, "fauna", key, "face") < 0.5 ? 1 : 3 },
  ];
  // A body's width apart, so an elephant is not put down inside the next.
  const [sx, sy] = [2 * (p.body?.[0] ?? 0) + 1, (p.body?.[1] ?? 0) + 1];
  const used = new Set([`${x},${y}`]);
  for (let ring = 1; ring <= p.cohesionRadius && members.length < count; ring++)
    for (let dy = -ring; dy <= ring && members.length < count; dy++)
      for (let dx = -ring; dx <= ring && members.length < count; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        if (random(seed, "fauna", key, dx, dy) > 0.45) continue;
        const cx = x + dx * sx,
          cy = y + dy * sy,
          ck = `${cx},${cy}`;
        if (used.has(ck) || world.blocked(cx, cy, "outside")) continue;
        if (level !== undefined && world.topography?.(cx, cy).height !== level)
          continue;
        used.add(ck);
        members.push({
          x: cx,
          y: cy,
          direction: random(seed, "fauna", key, dx, dy, "face") < 0.5 ? 1 : 3,
        });
      }
  return members;
}
