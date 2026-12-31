import type { Engine } from "./engine";
import { statsOf } from "./stats";
import { oddsOf } from "./cards";
import { madeTraits } from "./making";
import {
  forageByCover,
  forageByTerrain,
  lookSprites,
} from "../content/ecology/forage";
import {
  distance,
  type Intent,
  type ItemDef,
  type ItemId,
  type Position,
} from "./types";
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
export const MAX_INTENTS = 6;
export const LEDGER_SIZE = 12;
export const TRAVEL_LIMIT = 1500;
export const TIRED = 80;
/** Rejections that must be known before anything mutates. */
export function validateIntents(engine: Engine, intents: Intent[]) {
  if (intents.length > MAX_INTENTS) return "Too many things at once.";
  const p = engine.state.player;
  for (const i of intents)
    if (i.type === "receive" || i.type === "converse") {
      const id = i.type === "receive" ? i.from : i.with;
      const actor = engine.state.actors.find((a) => a.id === id);
      const at = actor?.kind === "human" && engine.actorTile(actor, engine.state.clock);
      if (!at)
        return i.type === "receive"
          ? "That person cannot give you anything."
          : "There is nobody there to speak with.";
      if (distance(p.pos, at) > 2.5)
        return i.type === "receive"
          ? "Move closer before accepting that."
          : "Move closer to speak with them.";
    }
  for (const i of intents)
    if (i.type === "invent")
      for (const c of i.consumes ?? [])
        if ((p.inventory[c.item] ?? 0) < c.quantity)
          return `You do not have ${engine.item(c.item)?.name.toLowerCase() ?? c.item}.`;
  for (const i of intents)
    if (i.type === "make")
      for (const id of i.from)
        if (!engine.item(id) || (p.inventory[id] ?? 0) < (i.from[0] === i.from[1] ? 2 : 1))
          return `You do not have ${engine.item(id)?.name.toLowerCase() ?? id}.`;
}
/** Runs every intent in order and returns one outcome line per intent, so
 * the caller can tell the narrator what actually happened. */
export function resolveIntents(engine: Engine, intents: Intent[]): string[] {
  return intents.map((i) => {
    switch (i.type) {
      case "attempt":
        return attempt(engine, i);
      case "forage":
        return forage(engine, i.item);
      case "climb":
        return climb(engine, i.target);
      case "invent":
        return invent(engine, i);
      case "make":
        return make(engine, i);
      case "pass": {
        const minutes = clamp(Math.round(i.minutes), 1, 1440);
        engine.advance(minutes * 60);
        return `${minutes} minutes pass.`;
      }
      case "travel":
        return travel(engine, i.direction);
      case "regard":
        return regard(engine, clamp(Math.round(i.delta), -3, 3), i.reason);
      case "fact": {
        const s = engine.state;
        s.ledger = [...(s.ledger ?? []), i.text.slice(0, 160)].slice(
          -LEDGER_SIZE,
        );
        return "Noted.";
      }
      case "receive":
        return receive(engine, i);
      case "converse":
        return converse(engine, i);
    }
  });
}
/* A conversation the player has already had. Kept on the person spoken to
 * rather than on every witness: the exchange was with them. */
function converse(engine: Engine, i: Extract<Intent, { type: "converse" }>) {
  const actor = engine.state.actors.find((a) => a.id === i.with);
  if (!actor) return "That person is no longer here.";
  const delta = clamp(Math.round(i.delta), -3, 2);
  // A grave insult wipes out goodwill rather than denting it: a friend
  // cursed to their face ends up no warmer than a stranger would.
  engine.regard(actor, delta <= -2 ? Math.min(delta, delta - actor.trust) : delta);
  actor.memories.push(
    `spoke:${delta > 0 ? "+" : ""}${delta}:${i.said.slice(0, 80)}`,
  );
  if (i.told) {
    // Their own words, so tomorrow's story matches today's; only the last few are kept.
    const old = actor.memories.filter((m) => m.startsWith("told:")).slice(0, -3);
    actor.memories = actor.memories.filter((m) => !old.includes(m));
    actor.memories.push(`told:${i.told.slice(0, 160)}`);
  }
  if (actor.memories.length > 40) actor.memories.shift();
  if (i.trespass) engine.trespassReply(actor, i.trespass);
  if (i.side) engine.sideReply(actor, i.side);
  if (!i.leave && (delta <= -3 || (delta <= -2 && actor.trust <= -4))) engine.provoke(actor, "insulted me or my family");
  if (i.ask) engine.answerAsk(actor, i.ask, i.favour);
  if (i.callIn) return engine.callIn(actor, i.callIn);
  if (i.leave && i.trespass !== "refused") engine.walkOff(actor, i.leave);
  engine.advance(i.trespass ? 6 : 60, actor.id);
  return `Spoke with ${actor.name}, regard ${delta > 0 ? "+" : ""}${delta}.`;
}
function receive(engine: Engine, i: Extract<Intent, { type: "receive" }>) {
  const s = engine.state,
    p = s.player,
    actor = s.actors.find((candidate) => candidate.id === i.from);
  if (!actor) return "The giver is no longer here.";
  const id = "x-" + (slug(i.item.name) || "gift");
  s.catalog ??= {};
  const def: ItemDef = s.catalog[id] ?? {
    id,
    name: i.item.name.slice(0, 40),
    description: i.item.description.slice(0, 160),
    sprite: lookSprites[i.item.look] ?? "rock",
    value: clamp(Math.round(i.item.value), 0, 3),
  };
  s.catalog[id] = def;
  p.inventory[id] = (p.inventory[id] ?? 0) + 1;
  engine.advance(10, actor.id);
  engine.event(`${actor.name} gave you ${def.name}.`, "social");
  return `${actor.name} gave you ${def.name}.`;
}
function attempt(engine: Engine, i: Extract<Intent, { type: "attempt" }>) {
  const p = engine.state.player,
    stat = (engine.state.manifest.survival ? engine.stats() : statsOf(engine.state.manifest.seed, p))[i.check],
    difficulty = clamp(Math.round(i.difficulty), 1, 5);
  const chance = clamp(
    0.5 + (stat - 50) / 100 - (engine.state.manifest.survival ? 0 : p.fatigue / 250) - (difficulty - 3) * 0.15,
    0.05,
    0.95,
  );
  const ok = engine.rng("attempt") < chance;
  p.fatigue = Math.min(100, p.fatigue + (ok ? 3 : 6));
  engine.advance(clamp(Math.round(i.minutes ?? 2), 1, 120) * 60);
  engine.event(ok ? i.success : i.failure);
  return `${i.check} check (${difficulty}/5): ${ok ? "success" : "failure"}.`;
}
/** The narrator names a target in its own words. Prefer a real thing the
 * player could actually have climbed; otherwise take it at its word and use
 * the reachable climb, so a granted climb always lands somewhere. */
function climb(engine: Engine, target: string) {
  const p = engine.state.player;
  if (p.perch) return `Already perched on ${p.perch.label}.`;
  const named = engine.inspect(target);
  const reachable = engine.climbable();
  // A ledge climb ends on top of the ledge, not perched in place; only the
  // reachable target carries that landing cell.
  if (reachable && (!named || named.id === reachable.id)) {
    engine.perch(reachable);
    return `Climbed ${reachable.label}.`;
  }
  const rise = named
    ? engine.state.objects.find((o) => o.id === target)?.prop
      ? 12
      : 22
    : (reachable?.rise ?? 18);
  engine.perch({
    id: named?.id ?? reachable?.id ?? target,
    label: named?.name ?? reachable?.label ?? target,
    rise,
  });
  return `Climbed onto ${named?.name ?? reachable?.label ?? target}.`;
}
/** What the ground within reach of a spot gives, by weight. */
export function forageTable(engine: Engine, pos: Position) {
  const table = new Map<ItemId, number>();
  const add = (rows: [ItemId, number][]) =>
    rows.forEach(([id, w]) => table.set(id, (table.get(id) ?? 0) + w));
  if (pos.space === "outside") {
    const cover: string[] = [];
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const x = pos.x + dx,
          y = pos.y + dy;
        // Underfoot counts double; the ring around counts once; the outer
        // ring only for water, which is reachable from the bank.
        const ring = Math.max(Math.abs(dx), Math.abs(dy)),
          terrain = engine.world.terrain(x, y),
          rows = forageByTerrain[terrain] ?? [];
        if (ring === 0) add(rows.map(([id, w]) => [id, w * 2]));
        else if (ring === 1 || terrain === "water") add(rows);
        const d = engine.world.decoration(x, y);
        if (d) cover.push(d.sprite);
      }
    for (const o of engine.state.objects)
      if (o.kind === "tree" && distance(o.pos, pos) <= 2.5)
        cover.push(o.sprite);
    for (const [pattern, rows] of forageByCover)
      if (cover.some((s) => pattern.test(s))) add(rows);
  }
  return table;
}
function forage(engine: Engine, wanted?: ItemId) {
  const p = engine.state.player;
  const table = forageTable(engine, p.pos);
  if (!table.size) {
    engine.event("There is nothing to gather here.");
    return "Nothing to forage here.";
  }
  let found = wanted && table.has(wanted) ? wanted : undefined;
  if (!found) {
    let roll =
      engine.rng("forage") * [...table.values()].reduce((a, b) => a + b, 0);
    for (const [id, w] of table) {
      roll -= w;
      if (roll <= 0) {
        found = id;
        break;
      }
    }
  }
  const id = found!;
  p.inventory[id] = (p.inventory[id] ?? 0) + 1;
  p.fatigue = Math.min(100, p.fatigue + 1);
  engine.advance(300);
  const name = engine.item(id)!.name.toLowerCase();
  engine.event(`You gather ${name}.`);
  return `Found ${name}.`;
}
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
function invent(engine: Engine, i: Extract<Intent, { type: "invent" }>) {
  const s = engine.state,
    p = s.player;
  const consumes = i.consumes ?? [];
  const ceiling =
    Math.max(0, ...consumes.map((c) => engine.item(c.item)?.value ?? 0)) + 2;
  for (const c of consumes)
    p.inventory[c.item] = (p.inventory[c.item] ?? 0) - c.quantity;
  const id = "x-" + (slug(i.item.name) || "thing");
  s.catalog ??= {};
  const def: ItemDef = s.catalog[id] ?? {
    id,
    name: i.item.name.slice(0, 40),
    description: i.item.description.slice(0, 160),
    sprite: lookSprites[i.item.look] ?? "rock",
    value: clamp(Math.round(i.item.value), 0, ceiling),
    ...(i.item.edible
      ? { edible: clamp(Math.round(i.item.edible), 0, 30) }
      : {}),
    ...(i.item.health
      ? { health: clamp(Math.round(i.item.health), -40, 20) }
      : {}),
    ...(i.item.flammable ? { flammable: true } : {}),
    ...(i.item.floats ? { floats: true } : {}),
  };
  s.catalog[id] = def;
  p.inventory[id] = (p.inventory[id] ?? 0) + 1;
  engine.advance(120);
  engine.event(`You now have ${def.name.toLowerCase()}.`);
  return `Made ${def.name.toLowerCase()} (value ${def.value}).`;
}
function make(engine: Engine, i: Extract<Intent, { type: "make" }>) {
  const s = engine.state,
    p = s.player;
  if (i.form === "nothing") {
    engine.advance(60);
    return "Nothing comes of it.";
  }
  const [a, b] = i.from.map((id) => engine.item(id)!);
  const difficulty = clamp(Math.round(i.difficulty), 1, 5),
    level = engine.skillLevel("crafting");
  engine.advance(clamp(Math.round(i.minutes ?? 20), 5, 240) * 60);
  const won = engine.rng("make") < oddsOf({ stat: "wit", skill: "crafting", odds: 0.95 - difficulty * 0.13 }, engine.stats(), level);
  // A knife or an adze is worked with, not worked into the thing.
  for (const part of a.hand?.edge && b.hand?.edge ? [a, b] : [a, b].filter((d) => !d.hand?.edge))
    p.inventory[part.id] = (p.inventory[part.id] ?? 0) - 1;
  const flop = won ? undefined : (i.flop ?? { name: "Ruined " + b.name.toLowerCase(), description: "It did not work.", form: "bundle" as const });
  const grade = flop ? undefined : level < difficulty * 2 ? "crude" as const : level >= difficulty * 2 + 8 ? "fine" as const : undefined;
  // The model writes each grade's own name; without one, the plain name gets a word in front.
  const take = flop ?? (grade && i[grade]) ?? i;
  const plain = take.name.replace(/^(crude|rough|simple|fine|makeshift)\s+/i, "").slice(0, 34);
  const name = grade && take === i ? (grade === "crude" ? "Crude " : "Fine ") + plain.toLowerCase() : plain[0].toUpperCase() + plain.slice(1);
  const made = { form: flop?.form ?? i.form, body: a.id, trim: b.id, ...(flop ? { flop: true as const } : {}), ...(grade ? { grade } : {}) };
  s.catalog ??= {};
  let id = "x-" + (slug(name) || "thing");
  for (let n = 2; s.catalog[id] && JSON.stringify(s.catalog[id].made) !== JSON.stringify(made); n++)
    id = `x-${slug(name) || "thing"}-${n}`;
  const def: ItemDef = (s.catalog[id] ??= {
    id,
    name,
    description: take.description.slice(0, 160),
    sprite: lookSprites.wood,
    value: flop ? 0 : Math.round((a.value + b.value) * (grade === "crude" ? 1 : grade ? 2 : 1.4)) + difficulty,
    made,
    ...(flop ? {} : madeTraits(i.form, a, b)),
  });
  p.inventory[id] = (p.inventory[id] ?? 0) + 1;
  s.made = [...(s.made ?? []), { item: id, clock: s.clock, said: (i.said ?? "").slice(0, 200) }].slice(-2000);
  engine.grantXp("crafting", flop ? 3 : 6 + difficulty * 4);
  const an = /^[aeiou]/i.test(def.name) ? "an" : "a";
  engine.event(flop ? `It goes wrong. You are left with ${an} ${def.name.toLowerCase()}.` : `You have made ${an} ${def.name.toLowerCase()}.`);
  return `${flop ? "Failed; left with" : "Made"} ${def.name.toLowerCase()} (value ${def.value}).`;
}
function travel(
  engine: Engine,
  direction: "north" | "south" | "east" | "west",
) {
  const p = engine.state.player;
  const [dx, dy] = {
    north: [0, -1],
    south: [0, 1],
    east: [1, 0],
    west: [-1, 0],
  }[direction];
  let steps = 0,
    why = "you can go no further";
  while (steps < TRAVEL_LIMIT) {
    if (p.fatigue >= TIRED) {
      why = "you are too tired to go on";
      break;
    }
    const command = { type: "move" as const, dx, dy };
    if (engine.validate(command)) {
      why = "the way is blocked";
      break;
    }
    engine.execute(command);
    p.fatigue = Math.min(100, p.fatigue + 0.03);
    steps++;
  }
  engine.event(
    steps
      ? `You walk ${steps} paces ${direction} until ${why}.`
      : `You cannot go ${direction}: ${why}.`,
  );
  return `Walked ${steps} paces ${direction}; stopped because ${why}.`;
}
function regard(engine: Engine, delta: number, reason: string) {
  const witnesses = engine.witnesses();
  for (const w of witnesses) {
    engine.regard(w, delta);
    w.memories.push(
      `regard:${delta > 0 ? "+" : ""}${delta}:${reason.slice(0, 80)}`,
    );
    if (w.memories.length > 40) w.memories.shift();
  }
  if (witnesses.length && delta)
    engine.event(
      `${witnesses.map((w) => w.name).join(", ")} ${witnesses.length > 1 ? "take" : "takes"} note.`,
      "social",
    );
  return `${witnesses.length} witnesses, regard ${delta > 0 ? "+" : ""}${delta}.`;
}
