import { aerialStates } from "../core/fauna";
import { faunaProfile, faunaCombat } from "../content/fauna";
import type { Engine } from "../core/engine";
import { sexOf } from "../core/brief";
import { partners } from "../core/kin";
import { forageTable, TIRED } from "../core/intents";
import { forageByCover, forageByTerrain } from "../content/ecology/forage";
import { findPath } from "../core/pathfinding";
import { distance, type Actor, type ItemId, type Place, type Point } from "../core/types";
import { doorApproach, doorId } from "../core/doors";
import { random } from "../core/random";
import { parseSewerSpace } from "../world/sewer";

/**
 * Something the player has been set to do that outlasts one command: roam and
 * gather, walk somewhere far, or put in the day's work. The runtime asks for
 * the next step whenever its route runs out; every step is still an ordinary
 * command, so the record and the replay are unchanged.
 */
export type Plan =
  | { kind: "forage"; item?: ItemId }
  | { kind: "go"; to: Point & { space?: string }; label: string; field?: boolean }
  | { kind: "workday"; workPass?: string; single?: boolean }
  | { kind: "roam"; run: boolean }
  | { kind: "seek"; actor: string; label: string };

/** What the runtime should do next: walk a route, run one command, hold
 * still a tick so a pose can be seen, or stop with a line saying why. */
export type Step =
  | { route: Point[] }
  | { command: Parameters<import("./session").Runtime["command"]>[0]; end?: boolean }
  | { wait: true }
  | { done: string; found?: boolean };

const LEG = 40;
const HOURS_LIGHT = [6, 20];

export class Autopilot {
  private found = 0;
  private legs = 0;
  private stuck = 0;
  private pause = 0;
  private arrived = false;
  private gather = false;
  private visited = new Set<string>();
  private knocked = new Set<string>();
  private sources?: Point[];
  private start: Record<string, number>;
  private origin: Point;
  constructor(
    readonly plan: Plan,
    private engine: Engine,
  ) {
    this.start = { ...engine.state.player.inventory } as Record<string, number>;
    this.origin = { ...engine.state.player.pos };
  }

  next(): Step {
    const e = this.engine,
      p = e.state.player;
    if (this.pause > 0) {
      this.pause--;
      return { wait: true };
    }
    if (this.stuck > 4) return { done: "You cannot find a way on." };
    if (p.fatigue >= TIRED) return { done: "You are too tired to go on." };
    switch (this.plan.kind) {
      case "go":
        return this.go(this.plan.to, this.plan.label, this.plan.field);
      case "forage":
        return this.forage(this.plan.item);
      case "workday":
        return this.work();
      case "roam":
        return this.roam(this.plan.run);
      case "seek":
        return this.seek(this.plan.actor, this.plan.label);
    }
  }
  /** The route the runtime was handed was refused partway. */
  blocked() {
    this.stuck++;
  }

  private go(to: Point & { space?: string }, label: string, field = false): Step {
    const p = this.engine.state.player.pos;
    // Somewhere indoors: out of wherever you are, through its door, across the room.
    if (to.space && to.space !== "outside") {
      if (p.space === to.space) {
        if (Math.hypot(to.x - p.x, to.y - p.y) <= 1.5) return { done: `You reach ${label}.` };
        const route = this.routeNear(to, 1);
        return route.length ? { route } : { done: `There is no way through to ${label}.` };
      }
      if (parseSewerSpace(to.space)) return this.tunnel(to.space, label);
      if (p.space !== "outside") return this.leave();
      const place = this.engine.world.places.find((pl) => pl.id === to.space);
      return place ? this.door(place, label) : { done: `You cannot get to ${label}.` };
    }
    if (p.space !== "outside") return this.leave();
    const left = Math.hypot(to.x - p.x, to.y - p.y);
    // Walked past it counts: a leg may end a few cells beyond.
    const past = (to.x - p.x) * (to.x - this.origin.x) + (to.y - p.y) * (to.y - this.origin.y) <= 0;
    if (field ? left <= 1.5 : left <= 2 || (past && left < 5)) return { done: `You reach ${label}.` };
    // Long walks go in legs, one search across a whole region being too slow.
    // A leg that ends in a river or a wall swings aside and tries again.
    const k = Math.min(1, LEG / left),
      heading = Math.atan2(to.y - p.y, to.x - p.x);
    for (const turn of k < 1 ? [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3] : [0]) {
      const aim = {
        x: Math.round(p.x + Math.cos(heading + turn) * left * k),
        y: Math.round(p.y + Math.sin(heading + turn) * left * k),
      };
      const route = this.routeNear(aim, k < 1 ? 4 : field ? 1 : 2);
      if (route.length) {
        this.stuck = 0;
        return { route };
      }
    }
    return { done: `There is no way through to ${label}.` };
  }

  private forage(item?: ItemId): Step {
    const e = this.engine,
      p = e.state.player;
    if (p.pos.space !== "outside") return this.leave();
    const hour = (e.state.clock / 3600) % 24;
    if (hour < HOURS_LIGHT[0] || hour >= HOURS_LIGHT[1])
      return { done: `It is getting dark. ${this.tally()}` };
    if (p.hunger >= 85) return { done: `You are too hungry to go on. ${this.tally()}` };
    if (this.found >= 12) return { done: `Your hands are full. ${this.tally()}` };

    const plant = e.state.objects.find(
      (o) =>
        o.resource &&
        !o.depleted &&
        !o.owner &&
        (!item || o.resource.item === item) &&
        distance(o.pos, p.pos) <= 2.2,
    );
    if (plant) {
      this.found++;
      this.pause = 2;
      return { command: { type: "interact", target: plant.id, action: "harvest" } };
    }
    if (this.arrived) {
      this.arrived = false;
      // Beat the brush first, if nobody is close enough to take it amiss.
      const alone = !e.state.actors.some(
        (a) => a.kind === "human" && a.id !== "player" && distance(a.pos, p.pos) < 4,
      );
      if (alone) {
        this.gather = true;
        this.pause = 1;
        return { command: { type: "swing" } };
      }
      this.gather = true;
    }
    if (this.gather) {
      this.gather = false;
      const table = forageTable(e, p.pos);
      if (table.size && (!item || table.has(item))) {
        this.found++;
        this.pause = 3;
        return { command: { type: "narrate", intents: [{ type: "forage", item: item ?? "" }] } };
      }
    }

    const nearby = e.state.objects
      .filter(
        (o) =>
          o.resource &&
          !o.depleted &&
          !o.owner &&
          o.pos.space === "outside" &&
          (!item || o.resource.item === item) &&
          distance(o.pos, p.pos) < 30,
      )
      .sort((a, b) => distance(a.pos, p.pos) - distance(b.pos, p.pos))[0];
    if (nearby) {
      const route = this.routeNear(nearby.pos, 1);
      if (route.length) return { route };
    }
    const spot = this.roamSpot(item);
    if (!spot)
      return {
        done: `${this.found ? "There is no more" : "There is no"} ${item ? (e.item(item)?.name.toLowerCase() ?? item) : "gathering"} to be had round here. ${this.tally()}`,
      };
    const route = this.routeNear(spot, 1);
    if (!route.length) {
      this.stuck++;
      return { wait: true };
    }
    this.stuck = 0;
    this.arrived = true;
    return { route };
  }

  /** Goes to a person wherever they are, through their door if they are in. */
  private seek(id: string, label: string): Step {
    const e = this.engine,
      p = e.state.player.pos;
    const a = e.state.actors.find((x) => x.id === id);
    if (!a || a.dead) return { done: `${label} is nowhere about.` };
    if (a.pos.space === p.space) {
      if (distance(a.pos, p) <= 1.8) return { done: `You find ${label}.`, found: true };
      if (p.space === "outside" && distance(a.pos, p) > LEG) return this.go(a.pos, label);
      // A few steps at a time: they may be walking too.
      const route = this.routeNear(a.pos, 1).slice(0, 6);
      if (!route.length) return { done: `You cannot get to ${label}.` };
      return { route };
    }
    if (p.space !== "outside") return this.leave();
    const place = e.world.places.find((pl) => pl.id === a.pos.space);
    if (!place) return { done: `${label} is somewhere you cannot follow.` };
    return this.door(place, label);
  }

  /** Walks to a building's door and goes in. */
  private door(place: Place, label: string): Step {
    const p = this.engine.state.player.pos,
      at = doorApproach(place);
    if (Math.hypot(at.x - p.x, at.y - p.y) > 1.5) {
      const route = this.routeNear(at, 1);
      if (!route.length) return { done: `You cannot get to ${label}.` };
      return { route };
    }
    const player = this.engine.state.player;
    if (player.riding) return { done: "Dismount first." };
    if (player.perch) return { done: `Climb down from ${player.perch.label} first.` };
    if (player.drivingCart) return { done: "Halt the cart and hand back the reins to step down." };
    const shut = this.engine.state.objects.find((o) => o.id === doorId(place) && !o.open);
    const enter = { type: "interact", target: place.id, action: "enter" } as const;
    if (this.engine.visitDoor(enter))
      return { command: shut ? { type: "interact", target: shut.id, action: "knock" } : enter };
    if (shut || place.access !== "public") {
      const verdict = this.engine.doorVerdict(place, "player");
      if (verdict === "barred") return { done: `${place.name} is shut against you.` };
      if (verdict === "knock") {
        if (!shut) return { done: `You are not invited into ${place.name}.` };
        if (this.knocked.has(place.id)) return { done: `The door of ${place.name} stays shut.` };
        this.knocked.add(place.id);
        return { command: { type: "interact", target: shut.id, action: "knock" } };
      }
    }
    if (shut) return { command: { type: "interact", target: shut.id, action: "open" } };
    return { command: enter };
  }

  /** Loops about the ground nearby, for no reason but the going. */
  private roam(run: boolean): Step {
    const e = this.engine,
      p = e.state.player.pos;
    if (this.legs++ >= 6)
      return { done: run ? "You pull up, out of breath." : "You have walked about a while." };
    for (let i = 0; i < 12; i++) {
      const k = [e.state.clock, this.legs, i] as const,
        a = random(e.state.manifest.seed, "roam", ...k) * Math.PI * 2,
        r = 5 + random(e.state.manifest.seed, "roam-r", ...k) * 7;
      const x = Math.round(p.x + Math.cos(a) * r),
        y = Math.round(p.y + Math.sin(a) * r);
      if (e.playerBlocked(x, y) || e.world.terrain(x, y, p.space) === "water") continue;
      const route = this.routeNear({ x, y }, 1);
      if (route.length) return { route };
    }
    return { done: "There is no room to move about here." };
  }

  private work(): Step {
    const e = this.engine,
      p = e.state.player;
    const work = e.workPlan();
    const field = work?.field;
    if (this.plan.kind === "workday" && this.plan.workPass &&
        ((field?.selected?.id ?? work?.gather?.id) !== this.plan.workPass || (this.plan.single && this.found > 0)))
      return { done: this.plan.single ? "One patch worked." : this.plan.workPass.startsWith("gather:") ? "The gathering round is finished." : "The field pass is finished." };
    if (work?.steps[work.done]?.scene === "hunt") return this.hunt();
    if (work?.waiting) return { wait: true };
    if (work?.house?.here) {
      const next = e.hostNext();
      if (!next) return { done: work.house.closed ? "The house is shut for the night." : "Nobody is waiting on you." };
      if (next.ready) {
        this.pause = 6;
        return { command: { type: "interact", target: next.id, action: "host" } };
      }
      const route = this.routeNear(next.pos, 1);
      return route.length ? { route } : { done: "You cannot get across the room." };
    }
    if (work?.gather?.target && !work.gather.here)
      return this.go(work.gather.target, work.gather.label, true);
    if (work?.gather?.choosing && this.plan.kind === "workday" && this.plan.workPass) return { done: "Choose a fresh patch." };
    if (field?.selected && !e.workHere()) {
      if (p.pos.space !== "outside") return this.leave();
      const route = this.routeNear(field.target ?? field.parcel.access, 1, true);
      return route.length ? { route } : { done: "You cannot reach the next patch." };
    }
    const here = e.workHere();
    if (here) {
      this.pause = 6;
      if (field?.selected) this.found++;
      return { command: here.command };
    }
    const plan = work;
    const at = plan && plan.done < plan.steps.length ? plan.places[plan.done] : undefined;
    if (at) {
      if (at.pos.space && at.pos.space !== p.pos.space) {
        if (p.pos.space !== "outside") return this.leave();
        const place = e.world.places.find((pl) => pl.id === at.pos.space);
        return place ? this.door(place, at.label) : { done: `You cannot get to ${at.label}.` };
      }
      if (distance(at.pos, p.pos) <= 1.5) return { done: `You are at ${at.label}, but there is no work to do here.` };
      const route = this.routeNear(at.pos, 1);
      return route.length ? { route } : { done: `You cannot get to ${at.label}.` };
    }
    const station = plan && plan.done >= plan.steps.length ? "done" : e.workStation();
    const side = e.sideJob();
    if (station === "done" && side && !side.done) {
      if (p.pos.space !== "outside") return this.leave();
      if (distance(side.pos, p.pos) > 1.5) {
        const route = this.routeNear(side.pos, 1);
        if (!route.length) return { done: "You cannot get to the garden." };
        return { route };
      }
      this.pause = 6;
      return { command: { type: "interact", target: side.id, action: "tend-plot" } };
    }
    if (station === "done") return { done: "Today's work is done." };
    if (!station) return { done: "You have no trade to work at here." };
    if (station.pos.space !== p.pos.space) {
      if (p.pos.space !== "outside") return this.leave();
      const place = e.world.places.find((pl) => pl.id === station.pos.space);
      if (!place) return { done: "You cannot get to your work." };
      return this.door(place, "your work");
    }
    if (distance(station.pos, p.pos) > 1.5) {
      const route = this.routeNear(station.pos, 1);
      if (!route.length) return { done: "You cannot get to your work." };
      return { route };
    }
    this.pause = 6;
    return { command: { type: "interact", target: station.id, action: "work" } };
  }

  private hunt(): Step {
    const e = this.engine, p = e.state.player;
    if (p.pos.space !== "outside") return this.leave();
    const giveUp = e.workHere();
    const weapon = p.inventory.bow && p.inventory.arrow ? "bow" : p.inventory.spear ? "spear" : undefined;
    if (!weapon) return giveUp ? { command: giveUp.command } : { done: "You need a hunting weapon and ammunition before setting out." };
    if (p.heldItem !== weapon) return { command: { type: "hold", item: weapon } };
    const quarry = (e.state.fauna ?? []).filter((g) => {
      const profile = faunaProfile(g.speciesId);
      return !g.owner && !aerialStates.has(g.state) && profile?.category === "wild" && faunaCombat(profile).yields.meat;
    }).flatMap((g) => g.members.map((m) => ({ x: m.x, y: m.y, space: "outside" })))
      .sort((a, b) => distance(p.pos, a) - distance(p.pos, b));
    if (!quarry.length) return giveUp ? { command: giveUp.command } : { done: "There is no wild game to hunt nearby. Try another area." };
    for (const target of quarry) {
      const reach = weapon === "bow" ? e.bowRange() : 2;
      const path = e.projectilePath(target, reach);
      const end = path.at(-1);
      if (distance(p.pos, target) <= reach && end?.x === target.x && end.y === target.y) {
        this.pause = 6;
        return { command: weapon === "bow" ? { type: "shoot", target: { x: target.x, y: target.y }, power: 1 } : { type: "swing", direction: Math.abs(target.x - p.pos.x) > Math.abs(target.y - p.pos.y)
          ? target.x > p.pos.x ? 1 : 3 : target.y > p.pos.y ? 2 : 0 } };
      }
      const route = this.routeNear(target, 2);
      if (route.length) return { route: route.slice(0, 3) };
    }
    return giveUp ? { command: giveUp.command } : { done: "You cannot reach the wild game here." };
  }

  /** Down a mine to its level, or up and out of the one the player is in. */
  private tunnel(space: string, label: string): Step {
    const e = this.engine, p = e.state.player.pos, to = parseSewerSpace(space)!, here = parseSewerSpace(p.space);
    if (!here) {
      const mine = to.network === "mine" && e.world.places.find((b) => {
        const d = doorApproach(b);
        return b.institution === "mine" && `${d.x},${d.y}` === to.site;
      });
      if (p.space !== "outside") return this.leave();
      return mine ? this.door(mine, label) : { done: `You cannot get to ${label}.` };
    }
    if (here.site !== to.site || here.network !== to.network) return this.leave();
    const level = e.sewerOf(p.space);
    if (!level) return { done: `You cannot get to ${label}.` };
    if (here.depth < to.depth && level.down) return this.use(level.down, "sewer-down", label);
    const up = level.shafts.findIndex((s) => s.to === "up");
    return up >= 0 ? this.use(level.shafts[up], `sewer-shaft:${up}`, label) : { done: `You cannot get to ${label}.` };
  }
  /** Walk up to a ladder or shaft and take it. */
  private use(at: Point, target: string, label: string): Step {
    const p = this.engine.state.player.pos;
    if (Math.max(Math.abs(at.x - p.x), Math.abs(at.y - p.y)) > 1) {
      const route = this.routeNear(at, 1);
      return route.length ? { route } : { done: `There is no way through to ${label}.` };
    }
    return { command: { type: "interact", target, action: "complex" } };
  }
  private leave(): Step {
    const e = this.engine,
      p = e.state.player;
    const below = parseSewerSpace(p.pos.space), level = below && e.sewerOf(p.pos.space);
    if (level) {
      const i = level.shafts.findIndex((s) => s.to === "street");
      const j = i >= 0 ? i : level.shafts.findIndex((s) => s.to === "up");
      return j >= 0 ? this.use(level.shafts[j], `sewer-shaft:${j}`, "the way out") : { done: "You cannot find the way out." };
    }
    const exit = e.state.objects.find(
      (o) => o.kind === "exit" && o.pos.space === p.pos.space,
    );
    if (!exit) return { done: "You cannot find the way out." };
    if (distance(exit.pos, p.pos) > 1.5) {
      const route = this.routeNear(exit.pos, 1);
      if (route.length) return { route };
    }
    return { command: { type: "interact", target: exit.id, action: "exit" } };
  }

  /** A spot a short walk off and clear of houses: the nearest ground that
   * gives what is wanted, or anywhere with something to gather. */
  private roamSpot(item?: ItemId): Point | undefined {
    const e = this.engine,
      p = e.state.player.pos;
    if (item) {
      this.sources ??= this.findSources(item);
      const open = this.sources
        .filter((c) => !this.visited.has(`${c.x},${c.y}`) && Math.hypot(c.x - p.x, c.y - p.y) >= 3)
        .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
      const best = open.find((c) => !e.playerBlocked(c.x, c.y));
      if (best) this.visited.add(`${best.x},${best.y}`);
      return best;
    }
    let best: Point | undefined,
      score = 0;
    for (let reach = 8; reach <= 48 && !best; reach *= 2)
      for (let i = 0; i < 24; i++) {
        const k = [e.state.clock, reach, i] as const,
          a = random(e.state.manifest.seed, "scout", ...k) * Math.PI * 2,
          r = reach * (0.6 + random(e.state.manifest.seed, "scout-r", ...k) * 0.6);
        const x = Math.round(p.x + Math.cos(a) * r),
          y = Math.round(p.y + Math.sin(a) * r);
        if (e.playerBlocked(x, y) || e.world.terrain(x, y) === "water") continue;
        if (this.inTown(x, y)) continue;
        const s = forageTable(e, { x, y, space: "outside" }).size;
        if (s > score) {
          score = s;
          best = { x, y };
        }
      }
    return best;
  }

  /** Every cell near where the errand began whose ground or cover gives the
   * item. Found once: the scan is the slow part of an errand. */
  private findSources(item: ItemId): Point[] {
    const e = this.engine,
      o = this.origin;
    const covers = forageByCover.filter(([, rows]) => rows.some(([id]) => id === item)).map(([re]) => re);
    const grounds = Object.entries(forageByTerrain)
      .filter(([, rows]) => rows!.some(([id]) => id === item))
      .map(([t]) => t);
    const out: Point[] = [];
    for (const t of e.state.objects)
      if (t.kind === "tree" && t.pos.space === "outside" && covers.some((re) => re.test(t.sprite)))
        out.push({ x: t.pos.x, y: t.pos.y + 1 });
    for (let y = o.y - 40; y <= o.y + 40; y += 2)
      for (let x = o.x - 40; x <= o.x + 40; x += 2) {
        const sprite = e.world.decoration(x, y)?.sprite;
        if (grounds.includes(e.world.terrain(x, y)) || (sprite && covers.some((re) => re.test(sprite))))
          out.push({ x, y });
      }
    return out.filter((c) => !this.inTown(c.x, c.y));
  }

  private inTown(x: number, y: number) {
    const pad = 5;
    return this.engine.world.places.some(
      (pl) =>
        x >= pl.x - pad && x < pl.x + pl.w + pad && y >= pl.y - pad && y < pl.y + pl.h + pad,
    );
  }

  /** A route to the spot, or to the nearest open cell within `slack` of it. */
  private routeNear(to: Point, slack: number, exact = false): Point[] {
    const e = this.engine,
      p = e.state.player.pos;
    const ends: Point[] = [];
    for (let dy = -slack; dy <= slack; dy++)
      for (let dx = -slack; dx <= slack; dx++) ends.push({ x: to.x + dx, y: to.y + dy });
    ends.sort((a, b) => Math.hypot(a.x - to.x, a.y - to.y) - Math.hypot(b.x - to.x, b.y - to.y));
    let tries = 0;
    for (const end of ends) {
      if (e.playerBlocked(end.x, end.y) || (end.x === p.x && end.y === p.y)) continue;
      if (!exact && tries++ >= 3) break;
      const path =
        e.state.manifest.simulation === 2
          ? e.findRoute(p, end).path
          : findPath(p, end, (x, y) => e.playerBlocked(x, y));
      const last = path.at(-1);
      if (last && (!exact || last.x === end.x && last.y === end.y)) return path;
    }
    return [];
  }

  private tally() {
    const inv = this.engine.state.player.inventory as Record<string, number>;
    const got = Object.entries(inv)
      .map(([id, n]) => [id, n - (this.start[id] ?? 0)] as const)
      .filter(([, n]) => n > 0)
      .map(([id, n]) => `${n} ${this.engine.item(id)?.name.toLowerCase() ?? id}`);
    return got.length ? `You gathered ${got.join(", ")}.` : "You found nothing.";
  }
}

const EDGE = /\b(?:edge|end|border|boundary|limits?) of (?:the )?(?:map|world|land|region)\b/i;
const COMPASS = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] } as const;
const GATHER =
  /\b(?:forag\w*|gather\w*|pick(?:ing)?|collect\w*|look(?:ing)? for|search(?:ing)? for|berry|berries)\b/i;
const ROAM =
  /\b(?:(?:run|jog|sprint|walk|wander|stroll|pace|roam|dash)\w* (?:a?round|about)|stretch (?:my|your) legs|go (?:for )?a (?:walk|run|stroll|jog)|^\s*(?:wander|roam|run|jog)\s*$)/i;
const SEEK =
  /^\s*(?:find|look for|search for|go (?:and )?(?:to|see|find)|visit|see|where(?:'s| is))\s+(.+?)[?.!]*\s*$/i;
const KIN: Record<string, SocialRelationKind> = Object.assign(Object.create(null), {
  husband: "partner", wife: "partner", spouse: "partner", partner: "partner",
  mother: "parent", father: "parent", mum: "parent", mom: "parent", dad: "parent", parent: "parent",
  son: "child", daughter: "child", child: "child", children: "child", kid: "child",
  friend: "friend", master: "master", apprentice: "apprentice",
});
type SocialRelationKind = NonNullable<Actor["relations"]>[number]["kind"];
type KinSpec = { kin: SocialRelationKind; sex?: "male" | "female"; extra: string[] };
const IN_LAW = /\b(mother|father|parent|son|daughter|child)s?(?:[-\s]+in[-\s]+law)\b/i;
const HEAD_POSSESSIVE = /^\s*(?:please\s+)?(?:my|our)\b/i;
const POSSESSIVE_NOUN = /\b(?!(?:where|who|what|that|there|here|it|he|she)['’]s\b)[a-z\u00c0-\u024f-]+(?:['’]s\b|s['’](?!\w))/i;
const KIN_FILLER = /^(?:my|our|the|a|an|own|old|older|oldest|elder|eldest|young|younger|youngest|little|dear|late|good|best|closest|nearest|other|please|now|here|today|around|nearby|again|first|right|still|just|already|anywhere|somewhere)$/;
const nameWords = (phrase: string) => phrase.toLowerCase().split(/[^a-z\u00c0-\u024f]+/).filter(w => w.length > 1);
const kinOfWord = (w: string): SocialRelationKind | undefined => {
  if (Object.hasOwn(KIN, w)) return KIN[w];
  const stem = w.replace(/s$/, "");
  return Object.hasOwn(KIN, stem) ? KIN[stem] : undefined;
};
const kinSex = (word: string): "male" | "female" | undefined =>
  /^(?:husband|father|dad|son)/.test(word) ? "male" : /^(?:wife|mother|mum|mom|daughter)/.test(word) ? "female" : undefined;

function kinTerm(clause: string, stripLocative = true): KinSpec | undefined {
  if (POSSESSIVE_NOUN.test(clause)) return undefined;
  let kin: SocialRelationKind | undefined;
  let sex: "male" | "female" | undefined;
  let before: string;
  let after: string;
  const inLaw = IN_LAW.exec(clause);
  if (inLaw) {
    const base = inLaw[1].toLowerCase();
    kin = /^(?:mother|father|parent)/.test(base) ? "parent-in-law" : "child-in-law";
    sex = kinSex(base);
    before = clause.slice(0, inLaw.index);
    after = clause.slice(inLaw.index + inLaw[0].length);
  } else {
    const word = nameWords(clause).find(w => kinOfWord(w));
    if (!word) return undefined;
    const match = new RegExp(`\\b${word}\\b`, "i").exec(clause);
    if (!match) return undefined;
    kin = kinOfWord(word)!;
    sex = kinSex(word);
    before = clause.slice(0, match.index);
    after = clause.slice(match.index + match[0].length);
  }
  if (nameWords(before).some(w => !KIN_FILLER.test(w))) return undefined;
  if (stripLocative) after = after.replace(/\b(?:at|in|by|near|on|from|outside|inside|who|that)\b.*$/i, "");
  return { kin, sex, extra: nameWords(after).filter(w => !KIN_FILLER.test(w)) };
}

function kinSpecs(phrase: string): { possessive: boolean; specs: KinSpec[]; bare: boolean } {
  const possessive = HEAD_POSSESSIVE.test(phrase);
  const parts = phrase.split(/\b(?:and|or)\b/i);
  const split = parts.length > 1 ? parts.map(part => kinTerm(part)) : [];
  if (split.length > 1 && split.every((x): x is KinSpec => !!x && x.extra.length === 0))
    return { possessive, specs: split, bare: false };
  const single = kinTerm(phrase);
  const specs = single ? [single] : [];
  const bare = !possessive && specs.length === 1 && specs[0].extra.length === 0 && !/\b(?:the|an?)\b/i.test(phrase);
  return { possessive, specs, bare };
}

/** The person a phrase names: kin by relation ("my husband"), anyone by name. */
export function personNamed(phrase: string, engine: Engine): Actor | undefined {
  if (POSSESSIVE_NOUN.test(phrase)) return undefined;
  const s = engine.state,
    p = s.player;
  const dist = (a: Actor) => Math.hypot(a.pos.x - p.pos.x, a.pos.y - p.pos.y);
  const findKin = (specs: KinSpec[]) => {
    const matches = s.actors.filter(a => {
      if (a.kind !== "human" || a.dead || a.id === p.id) return false;
      const fig = a.figure?.tie ? kinTerm(a.figure.tie, false) : undefined;
      return specs.some(({ kin, sex, extra }) => {
        if (sex && sexOf(a) !== sex) return false;
        const rel = s.relationships?.[a.id]?.status;
        const linked = kin === "partner" ? partners(p, a)
          : (!!p.relations?.some(r => r.kind === kin && r.other === a.id) || (kin === "friend" && (rel === "friend" || rel === "best friend")));
        const briefed = !!fig && fig.extra.length === 0 && fig.kin === kin && (!fig.sex || !sex || fig.sex === sex);
        return (linked || briefed) && extra.every(w => nameWords(a.name).includes(w));
      });
    });
    return matches.sort((a, b) => dist(a) - dist(b))[0];
  };
  const { possessive, specs, bare } = kinSpecs(phrase);
  if (possessive && specs.length) return findKin(specs);
  const nameHead = phrase.replace(/\b(?:for|by|near|at|in|from|with|about|outside|inside)\b.*$/i, "").replace(/^\s*(?:the|an?)\s+(?=\S)/i, "");
  const words = nameWords(nameHead);
  const hits = (a: Actor) => {
    const parts = nameWords(a.name);
    return words.filter(w => parts.includes(w)).length;
  };
  const named = s.actors.filter(a => a.kind === "human" && !a.dead && a.id !== "player" && hits(a) > 0);
  // Most matching name tokens first, then your own people, then whoever is nearest.
  const mine = new Set((p.relations ?? []).map((r) => r.other));
  const byName = named.sort(
    (a, b) => hits(b) - hits(a) || Number(mine.has(b.id)) - Number(mine.has(a.id)) || dist(a) - dist(b),
  )[0];
  if (byName) return byName;
  if (bare) return findKin(specs);
  return undefined;
}

const WORK =
  /\b(?:(?:go|get|set|back) (?:to|about) work|work (?:for )?(?:the|all) day|day'?s work|do (?:my|the|some) (?:job|work|chores|tasks)|(?:my|the) (?:trade|daily tasks|chores)|^\s*work\s*$)/i;

/** Reads a typed line as a plan, or returns undefined to let the narrator
 * have it. Keywords only; a model can stand in front of this later. */
export function parsePlan(input: string, engine: Engine): Plan | { kind: "missing-kin" } | undefined {
  const seek = SEEK.exec(input);
  const who = seek && personNamed(seek[1], engine);
  if (who) return { kind: "seek", actor: who.id, label: who.name };
  if (seek) {
    const { possessive, specs } = kinSpecs(seek[1]);
    if (possessive && specs.length && specs.every(sp => sp.extra.length === 0)) return { kind: "missing-kin" };
  }
  if (WORK.test(input)) return { kind: "workday" };
  const edge = EDGE.test(input);
  const heading = (Object.keys(COMPASS) as (keyof typeof COMPASS)[]).find((d) =>
    new RegExp(`\\b(?:go|walk|head|travel|wander)\\b.*\\b${d}\\b|\\b${d}\\b.*\\bedge\\b`, "i").test(input),
  );
  if (edge || (heading && !GATHER.test(input))) return edgePlan(engine, heading);
  if (GATHER.test(input)) return { kind: "forage", item: wantedItem(input, engine) };
  if (ROAM.test(input)) return { kind: "roam", run: /\b(?:run|jog|sprint|dash)/i.test(input) };
  return undefined;
}

/** A walk to one edge of the playable map, or the nearest edge. */
export function edgePlan(engine: Engine, heading?: keyof typeof COMPASS): Plan {
  const p = engine.state.player.pos;
  const half =
    (engine.world.pack.setting?.playableMap?.size ?? 2 * (engine.world.regionExtent ?? 320)) / 2 - 3;
  const dir =
    heading ??
    (Object.entries({
      west: p.x + half,
      east: half - p.x,
      north: p.y + half,
      south: half - p.y,
    }).sort((a, b) => a[1] - b[1])[0][0] as keyof typeof COMPASS);
  const [dx, dy] = COMPASS[dir];
  return {
    kind: "go",
    to: { x: dx ? dx * half : p.x, y: dy ? dy * half : p.y },
    label: `the ${dir}ern edge of the land`,
  };
}

/** The plan a narrator turn asked for, if it names one the world allows. */
export function planOf(
  errand: NonNullable<import("./schema").NarratorReply["errand"]>,
  engine: Engine,
): Plan | undefined {
  switch (errand.kind) {
    case "roam":
      return { kind: "roam", run: !!errand.run };
    case "workday":
      return { kind: "workday" };
    case "forage":
      return { kind: "forage", item: errand.item && engine.item(errand.item) ? errand.item : undefined };
    case "seek": {
      const who =
        engine.state.actors.find((a) => a.id === errand.target) ??
        (errand.target ? personNamed(errand.target, engine) : undefined);
      return who && { kind: "seek", actor: who.id, label: who.name };
    }
    case "go": {
      if (errand.direction) return edgePlan(engine, errand.direction);
      const place = engine.world.places.find((pl) => pl.id === errand.target);
      if (place) return { kind: "go", to: doorApproach(place), label: place.name };
      const seen = errand.target ? engine.inspect(errand.target) : undefined;
      if (seen?.pos.space === "outside") return { kind: "go", to: seen.pos, label: seen.name ?? "it" };
      return undefined;
    }
  }
}

function wantedItem(input: string, engine: Engine): ItemId | undefined {
  const words = input.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const stems = (w: string) => [w, w.replace(/ies$/, "y"), w.replace(/(?:es|s)$/, "")];
  const ids = new Set<string>([
    ...Object.keys(engine.items),
    ...engine.state.objects.flatMap((o) => (o.resource ? [o.resource.item] : [])),
  ]);
  for (const w of words)
    for (const id of ids) {
      const name = engine.item(id)?.name.toLowerCase() ?? id;
      const last = name.split(" ").at(-1)!;
      if (stems(w).some((s) => s === id || s === last || s === name)) return id;
    }
  return undefined;
}
