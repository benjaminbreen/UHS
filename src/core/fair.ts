import { propDefs } from "../content/props/catalog";
import { fairById, fairFind, type Fair } from "../content/fairs";
import { items } from "../content/packs";
import { prisonAt } from "../content/prisons";
import { govSecurityFor, type GovSecurityProfile } from "../content/settlements/government";
import { scholarSecurityFor } from "../content/settlements/scholarly";
import { seaRoutesFrom } from "../content/settlements/waterfronts";
import { exitAt, N4, type AreaExit } from "../world/complex";
import { fairLevel, fairSolid, fairSpace, fairWalkable, parseFairSpace, type FairLevel } from "../world/fair";
import { areaTarget, arriveIn, cachedArea, complexRecord, takeFind, type ComplexHost } from "./complex";
import { launchers, weaponOf } from "./combat";
import { prisonEnter } from "./prison";
import { heldObject } from "./props";
import { random } from "./random";
import { levelOf } from "./skills";
import { folkDeal, folkTime } from "./tunnel-folk";
import type { Inspection, Inventory, Point } from "./types";

/** A day at a fair: which one, its first area, and the street cell the player came in from. */
export type FairRun = { kind: "fair"; fair: string; name: string; entry: string; out: Point; admitted?: boolean; warnings?: number; parleyed?: boolean; took?: { at: Point; items: Inventory; clock: number } };

const PRIVATE_ROOMS = new Set(["bedchamber", "closet", "bath", "tablinum"]);
const COURT_ROLES = /\b(?:ruler|king|queen|emperor|empress|prince|princess|duke|duchess|baron|baroness|count|countess|lord|lady|noble|courtier|aristocrat|minister|chancellor|vizier|satrap|wanax|pharaoh|shogun|mandarin|eunuch|senator|deputy|president|governor|ambassador|envoy|diplomat|magistrate|judge|valet|chamberlain|steward|butler|secretary|scribe|archivist|treasurer|clerk|guard|bodyguard|officer|captain|servant|maid|footman|retainer|attendant|priest|priestess|chaplain)\b/i;
const TREASURY_ROLES = /\b(?:ruler|king|queen|emperor|empress|pharaoh|minister|chancellor|vizier|treasurer|banker|tax\s*collector|steward|guard|officer|captain|mandarin)\b/i;
const ARCHIVE_ROLES = /\b(?:ruler|king|queen|emperor|empress|minister|chancellor|vizier|senator|deputy|magistrate|judge|archivist|scribe|clerk|secretary|notary|scholar|priest|priestess|mandarin|guard|officer)\b/i;
const GUARD_ROLES = /\b(?:guard|sentry|soldier|officer|captain|warrior|medjay|janissary|lictor|warder|marshal|police|minister|ruler|king|emperor|commander)\b/i;
const GUARD_ACTOR = /guard|sentry|doorkeeper|usher|footman|steward|officer|soldier|medjay|janissary|lictor|dragoon|warrior|warder|police/i;
const BRIBE = 5;
const bribeCost = (run: FairRun, highSec = false) => (((run.warnings ?? 0) >= 2 ? BRIBE * 2 : BRIBE) * (highSec ? 2 : 1));

function securityOf(h: ComplexHost, fair: Fair | undefined): GovSecurityProfile {
  const base = govSecurityFor(h.world.pack.setting, fair?.gov, fair?.harbor ? "customs" : fair?.gov ? "gov" : "palace");
  if (!fair?.scholar) return base;
  const sc = scholarSecurityFor(fair.scholar);
  return {
    ...base,
    guardTitle: sc.guardTitle,
    bureaucratTitle: sc.guardTitle,
    gateGreet: [sc.guardGreet],
    gateWarn: [sc.warn1, sc.warn2],
    parleyPass: sc.parleyPass,
    parleyFail: sc.parleyFail,
    bribeAccept: sc.bribeAccept,
    bribeRefuse: sc.bribeRefuse,
    doorBar: { ...base.doorBar, treasury: sc.warn1, archive: sc.warn1, private: sc.warn1 },
  };
}

function playerArmed(h: ComplexHost): boolean {
  const held = heldObject(h.state);
  const id = h.state.player.heldItem;
  const item = id ? items[id] : undefined;
  return weaponOf(held?.prop, item?.hand).damage >= 10 || Boolean(item?.hand?.edge) || Boolean(id && id in launchers);
}

type RestrictedKind = "treasury" | "archive" | "assembly" | "guard" | "private";

function restrictionKind(h: ComplexHost, run: FairRun, toSpace: string): RestrictedKind | undefined {
  if (run.admitted) return undefined;
  const s = h.world.pack.setting;
  if (s?.below === "fair" && s.venue === run.fair) return undefined;
  const at = parseFairSpace(toSpace), fair = at && fairById(at.fair);
  if (!at || !fair?.palace || fair.market) return undefined;
  const area = fair.areas.find((a) => a.id === at.area);
  const room = area?.palace?.room ?? fair.palace.room;
  const role = `${h.state.player.role} ${s?.role ?? ""} ${s?.brief?.work ?? ""}`;

  if (fair.harbor) {
    if (at.area === "bonded-vault" || room === "store") return TREASURY_ROLES.test(role) ? undefined : "treasury";
    return undefined;
  }
  if (fair.scholar) {
    const isScholar = /\b(?:scholar|librarian|astronomer|professor|scribe|illuminator|bookbinder|monk|priest|student|botanist|armarius|khazin|mudarris|acharya|boshi|sensei|tlamatini|shaykh)\b/i.test(role);
    if (at.area === "vault" || room === "store") return isScholar ? undefined : "archive";
    return undefined;
  }
  if (fair.gov) {
    const sec = securityOf(h, fair);
    if (at.area === "treasury" || room === "store") return TREASURY_ROLES.test(role) ? undefined : "treasury";
    if (at.area === "archive" || room === "office") return ARCHIVE_ROLES.test(role) ? undefined : "archive";
    if (at.area === "guard" || room === "guard") return GUARD_ROLES.test(role) ? undefined : "guard";
    if ((at.area === "assembly" || room === "assembly") && sec.strictPrecinct) return COURT_ROLES.test(role) ? undefined : "assembly";
    return undefined;
  }
  if (!room || !PRIVATE_ROOMS.has(room)) return undefined;
  return COURT_ROLES.test(role) ? undefined : "private";
}

function doorGuard(h: ComplexHost, space: string, at: Point) {
  const inRoom = h.state.actors.filter((a) => a.pos.space === space && !a.dead);
  const guards = inRoom.filter((a) => GUARD_ACTOR.test(`${a.role} ${a.underground?.person ?? ""}`));
  const pool = guards.length ? guards : inRoom;
  return pool.sort((a, b) => Math.hypot(a.pos.x - at.x, a.pos.y - at.y) - Math.hypot(b.pos.x - at.x, b.pos.y - at.y))[0];
}

function facePoint(from: Point, to: Point): 0 | 1 | 2 | 3 {
  return Math.abs(to.x - from.x) > Math.abs(to.y - from.y) ? (to.x > from.x ? 1 : 3) : to.y > from.y ? 2 : 0;
}

/** On third intrusion (or armed push): start live armed combat if resisting armed, else arrest into local prison or eject. */
function ejectOrDetain(h: ComplexHost, run: FairRun, exit: AreaExit, guard?: (typeof h.state.actors)[number]) {
  const p = h.state.player;
  const fair = fairById(run.fair);
  const sec = securityOf(h, fair);
  const armed = playerArmed(h);

  // If the intruder forces past a barred doorway while armed, armed guards attack in live combat instead of quietly escorting them out.
  if (armed && sec.armedForce && guard) {
    guard.direction = facePoint(guard.pos, p.pos);
    h.cue?.(guard.id, "fury", p.pos);
    h.say?.(guard.id, sec.attackLine);
    const defenders = h.state.actors.filter(
      (a) => a.pos.space === p.pos.space && !a.dead && (a.id === guard.id || GUARD_ACTOR.test(`${a.role} ${a.underground?.person ?? ""}`)),
    );
    for (const g of defenders) h.folk.provoke(g, true);
    h.event(`${guard.name} (${sec.guardTitle}) draws a weapon as you force the doorway! "${sec.attackLine}"`, "social", guard.pos);
    return;
  }

  if (guard) {
    guard.direction = facePoint(guard.pos, p.pos);
    h.cue?.(guard.id, "shove", p.pos);
    h.say?.(guard.id, sec.seizeLine);
  }
  h.cue?.("player", "struck", guard?.pos ?? { x: exit.x, y: exit.y });
  h.hurt(8, sec.guardTitle.toLowerCase(), "bruises");
  const fine = Math.min(3, p.inventory.coin ?? 0);
  if (fine > 0) p.inventory.coin = (p.inventory.coin ?? 0) - fine;
  h.advance(900);
  const s = h.world.pack.setting;
  const jail = s && prisonAt(s.lon, s.lat, s.year, s.culture);
  if (jail) {
    for (const a of [...h.state.actors]) if (a.underground) h.folk.part(a.id);
    prisonEnter(
      h,
      jail,
      { kind: "fixed", daysLeft: armed ? 30 : 14, charge: `${armed ? "armed intrusion" : "trespassing"} near ${exit.name}` },
      run.out,
    );
    return;
  }
  const coinName = fair?.coin[fine === 1 ? 0 : 1] ?? "coins";
  leave(
    h,
    fine > 0
      ? `The ${sec.guardTitle.toLowerCase()}s seize you by the collar, relieve you of ${fine} ${coinName} for your trouble, and throw you back out the gate.`
      : `The ${sec.guardTitle.toLowerCase()}s seize you by the collar, march you back through the court, and throw you out the gate.`,
  );
  h.cue?.("player", "struck");
}

function palaceRoomRestricted(h: ComplexHost, run: FairRun, toSpace: string) {
  return restrictionKind(h, run, toSpace) !== undefined;
}

function barredExitNear(h: ComplexHost, run: FairRun, level: FairLevel): AreaExit | undefined {
  const { x, y } = h.state.player.pos;
  return level.exits.find(
    (e) =>
      e.to !== "outside" &&
      x >= e.x - 1 &&
      x <= e.x + e.w &&
      y >= e.y - 1 &&
      y <= e.y + e.h &&
      palaceRoomRestricted(h, run, e.to),
  );
}

export const fairRun = (h: ComplexHost) => (h.state.complex?.kind === "fair" ? h.state.complex : undefined);

export function fairLevelOf(h: ComplexHost, space: string) {
  const at = parseFairSpace(space), fair = at && fairById(at.fair);
  return fair ? cachedArea(h, space, () => fairLevel(h.state.manifest.seed, fair, at.area, h.world.pack.setting), fairSolid) : undefined;
}

export function fairGround(h: ComplexHost, space: string, x: number, y: number) {
  const c = fairLevelOf(h, space);
  if (!c) return undefined;
  const { level, solid } = c;
  if (x < 0 || y < 0 || x >= level.w || y >= level.h) return true;
  return !fairWalkable(level.cells[y * level.w + x]) || solid.has(y * level.w + x);
}

function arrive(h: ComplexHost, space: string, from?: string) {
  const level = fairLevelOf(h, space)?.level;
  if (level) arriveIn(h, level, `fair:${level.fair}`, from);
  return level;
}

/** In at the gate, paying unless `free`. */
export function fairEnter(h: ComplexHost, fair: Fair, free = false, room = fair.entry, out?: Point) {
  const p = h.state.player;
  if (!free && (p.inventory.coin ?? 0) < fair.ticket) return void h.event(fair.words.short);
  if (!free) p.inventory.coin = (p.inventory.coin ?? 0) - fair.ticket;
  h.state.complex = { kind: "fair", fair: fair.id, name: fair.name, entry: fairSpace(fair.id, fair.entry), out: out ? { x: out.x, y: out.y } : { x: p.pos.x, y: p.pos.y } };
  const level = arrive(h, fairSpace(fair.id, room));
  if (!level) return void delete h.state.complex;
  h.event(`${free ? "" : `${fair.words.gate ?? "You push through the turnstile."} `}${fair.name[0].toUpperCase()}${fair.name.slice(1)}: ${level.name}, ${fair.words.enter}`, "world");
}

function leave(h: ComplexHost, message?: string) {
  const run = fairRun(h)!, p = h.state.player;
  const fair = fairById(run.fair);
  const isPalace = !!fair?.palace;
  const isMarket = !!fair?.market;
  for (const a of [...h.state.actors]) if (a.underground) h.folk.part(a.id);
  p.pos = { ...run.out, space: "outside" };
  delete h.state.complex;
  h.event(message ?? (isMarket ? "You step back out into the market square." : isPalace ? "You step back outside." : "You go out through the gate into the street."), message ? "world" : "action");
}

const thingOf = (level: FairLevel, id: string) => level.things.find((t) => `fair-thing:${t.id}` === id);

export function fairInspect(h: ComplexHost, id: string): Inspection | undefined {
  const p = h.state.player, c = fairRun(h) && fairLevelOf(h, p.pos.space);
  if (!c) return undefined;
  const { level } = c;
  if (id.startsWith("fair-case:")) {
    const [caseId, slot] = id.split("#");
    const display = level.cases.find((d) => d.id === caseId);
    if (!display) return undefined;
    const pos = { x: display.x + Math.floor(display.w / 2), y: display.y + 1, space: level.space };
    if (slot === undefined) return {
      id, name: display.name, kind: "object", pos, description: "", affordances: [],
      exhibits: display.finds.map((f, i) => ({ id: `${caseId}#${i}`, name: f.name })),
    };
    const f = display.finds[Number(slot)];
    if (!f || id !== `${caseId}#${Number(slot)}`) return undefined;
    return { id, name: f.name, kind: "object", pos, description: f.look, source: f.source, affordances: [] };
  }
  const act = (label: string, enabled = true, reason?: string) => ({ label, enabled, reason, command: { type: "interact" as const, target: id, action: "complex" as const } });
  const run = fairRun(h)!;
  if (id === "fair-bribe" || id === "fair-parley") {
    const barred = barredExitNear(h, run, level);
    if (!barred) return undefined;
    const fair = fairById(level.fair);
    const sec = securityOf(h, fair);
    const kind = restrictionKind(h, run, barred.to) ?? "private";
    const cost = bribeCost(run, kind === "treasury");
    const coinName = fair?.coin[1] ?? "coins";
    const hasSeal = (p.inventory["civic-seal"] ?? 0) > 0 || (Boolean(fair?.harbor) && (p.inventory["port-clearance"] ?? 0) > 0) || (Boolean(fair?.scholar) && (p.inventory["scholar-pass"] ?? 0) > 0);
    const parleyCmd = {
      label: hasSeal ? (fair?.scholar ? "Present Library Reader's Pass" : fair?.harbor ? "Present stamped port clearance" : "Present sealed dispatch") : "State your business / talk your way past",
      enabled: !run.parleyed || hasSeal,
      reason: "Already questioned here",
      command: { type: "interact" as const, target: "fair-parley", action: "complex" as const },
    };
    const bribeCmd = {
      label: `Slip the ${sec.guardTitle.toLowerCase()} ${cost} ${coinName}`,
      enabled: (p.inventory.coin ?? 0) >= cost,
      reason: "Not enough money",
      command: { type: "interact" as const, target: "fair-bribe", action: "complex" as const },
    };
    return {
      id,
      name: sec.guardTitle,
      kind: "place",
      pos: { x: barred.x, y: barred.y, space: level.space },
      description: sec.doorBar[kind],
      affordances: id === "fair-parley" ? [parleyCmd, bribeCmd] : [bribeCmd, parleyCmd],
    };
  }
  const lift = /^fair-lift:(\d+)$/.exec(id);
  if (lift) {
    const l = level.lifts[Number(lift[1])];
    if (!l) return undefined;
    const to = fairLevelOf(h, l.to)?.level.name ?? "the next platform";
    const fair = fairById(level.fair), pass = fair?.areas.find((a) => a.id === level.area)?.liftTicket;
    const ticket = !!pass && (p.inventory[pass] ?? 0) < 1;
    return {
      id, name: l.up ? "Lift up" : "Lift down", kind: "place", pos: { x: l.x, y: l.y, space: level.space },
      description: l.up ? `${fair?.words.liftLook ?? "A lift"} to ${to}. An operator stands at the gate.` : `The car down to ${to}.`,
      affordances: [act(l.up ? `Ride up to ${to}` : `Ride down to ${to}`, !ticket, "You need a ticket from the office")],
    };
  }
  const thing = thingOf(level, id), f = thing && fairFind(thing.find);
  if (!thing || !f) return undefined;
  if (f.on === "table" || f.catalog) return {
    id, name: thing.name, kind: "object", pos: { x: thing.x + Math.floor((thing.w ?? 1) / 2), y: thing.y + (thing.h ?? 1), space: level.space },
    description: f.look, source: f.source, affordances: [],
  };
  const done = complexRecord(h.state, `fair:${level.fair}`).done.includes(thing.id);
  const broke = !!f.price && (p.inventory.coin ?? 0) < f.price;
  const spent = done && !f.keeps && !f.price;
  const affordances = spent ? [] : [act(f.verb, !broke, "Not enough money")];
  if (thing.find === "rutter-chart") {
    const routes = seaRoutesFrom(h.world.pack.setting, 3);
    const coins = p.inventory.coin ?? 0;
    for (const r of routes) {
      affordances.push({
        label: `Book passage to ${r.name} (${r.days} day${r.days === 1 ? "" : "s"}, ${r.fare} coins)`,
        enabled: coins >= r.fare,
        reason: `Costs ${r.fare} coins`,
        command: { type: "interact" as const, target: `fair-sail:${r.placeId}`, action: "complex" as const },
      });
    }
  }
  return {
    id, name: thing.name, kind: "object", pos: { x: thing.x, y: thing.wall ? thing.y + 1 : thing.y, space: level.space },
    description: `${f.look}${f.price ? ` ${f.price} ${fairById(level.fair)?.coin[f.price === 1 ? 0 : 1] ?? "coins"}.` : ""}`,
    affordances,
  };
}

export function fairVerb(h: ComplexHost) {
  const run = fairRun(h), c = run && fairLevelOf(h, h.state.player.pos.space);
  if (!run || !c) return undefined;
  const id = areaTarget(h.state.player, c.level, "fair", (t) => !!t.prop || fairFind(t.find)?.on === "table" || !!fairFind(t.find)?.catalog);
  const offer = id ? fairInspect(h, id)?.affordances[0] : undefined;
  if (offer?.enabled && offer.command.type === "interact") return { label: offer.label, target: offer.command.target };
  const barred = barredExitNear(h, run, c.level);
  if (barred) {
    const fair = fairById(c.level.fair);
    const hasSeal = (h.state.player.inventory["civic-seal"] ?? 0) > 0 || (Boolean(fair?.harbor) && (h.state.player.inventory["port-clearance"] ?? 0) > 0) || (Boolean(fair?.scholar) && (h.state.player.inventory["scholar-pass"] ?? 0) > 0);
    const preferParley = hasSeal || (Boolean(fair?.gov || fair?.harbor || fair?.scholar) && !run.parleyed);
    const primary = fairInspect(h, preferParley ? "fair-parley" : "fair-bribe")?.affordances.find((a) => a.enabled);
    if (primary?.command.type === "interact") return { label: primary.label, target: primary.command.target };
  }
  return undefined;
}

export function fairAct(h: ComplexHost, id: string) {
  const run = fairRun(h), p = h.state.player, c = run && fairLevelOf(h, p.pos.space);
  if (!run || !c) return;
  if (id.startsWith("folk-")) return void folkDeal(h.folk, id);
  if (id === "fair-parley") {
    const barred = barredExitNear(h, run, c.level);
    if (!barred) return;
    const fair = fairById(c.level.fair);
    const sec = securityOf(h, fair);
    const kind = restrictionKind(h, run, barred.to) ?? "private";
    const guard = doorGuard(h, c.level.space, p.pos);
    const hasSeal = (p.inventory["civic-seal"] ?? 0) > 0 || (Boolean(fair?.harbor) && (p.inventory["port-clearance"] ?? 0) > 0) || (Boolean(fair?.scholar) && (p.inventory["scholar-pass"] ?? 0) > 0);
    const speech = levelOf(p.skills?.speech);
    const penalty = (kind === "treasury" ? 0.25 : 0) + (run.warnings ?? 0) * 0.12;
    const chance = hasSeal ? 1 : Math.min(0.85, Math.max(0.18, 0.28 + speech * 0.12 - penalty));
    const ok = hasSeal || random(h.state.manifest.seed, "gov-parley", run.fair, c.level.area, h.state.clock) < chance;
    run.parleyed = true;
    h.advance(30);
    if (ok) {
      run.admitted = true;
      run.warnings = 0;
      if (guard) {
        guard.direction = facePoint(guard.pos, p.pos);
        h.say?.(guard.id, sec.parleyPass);
      }
      h.event(
        hasSeal
          ? `You hold up a wax-sealed state dispatch. The ${sec.guardTitle.toLowerCase()} nods and steps aside. "${sec.parleyPass}"`
          : `You state your business with calm authority. The ${sec.guardTitle.toLowerCase()} relents and waves you through. "${sec.parleyPass}"`,
        "social",
      );
      return;
    }
    run.warnings = (run.warnings ?? 0) + 1;
    if (guard) {
      guard.direction = facePoint(guard.pos, p.pos);
      h.cue?.(guard.id, "refuse", p.pos);
      h.say?.(guard.id, sec.parleyFail);
    }
    h.event(`The ${sec.guardTitle.toLowerCase()} eyes you suspiciously and blocks the doorway. "${sec.parleyFail}"`, "social");
    return;
  }
  if (id === "fair-bribe") {
    const barred = barredExitNear(h, run, c.level);
    if (!barred) return;
    const fair = fairById(c.level.fair);
    const sec = securityOf(h, fair);
    const kind = restrictionKind(h, run, barred.to) ?? "private";
    const cost = bribeCost(run, kind === "treasury");
    const guard = doorGuard(h, c.level.space, p.pos);
    if ((p.inventory.coin ?? 0) < cost) {
      if (guard) {
        h.cue?.(guard.id, "refuse", p.pos);
        h.say?.(guard.id, sec.bribeRefuse);
      }
      return void h.event(`The ${sec.guardTitle.toLowerCase()} shakes their head. "${sec.bribeRefuse}"`);
    }
    p.inventory.coin = (p.inventory.coin ?? 0) - cost;
    run.admitted = true;
    run.warnings = 0;
    if (guard) {
      guard.direction = facePoint(guard.pos, p.pos);
      h.cue?.("player", "pay", guard.pos);
      h.cue?.(guard.id, "take-coin", p.pos);
      h.say?.(guard.id, sec.bribeAccept);
    }
    h.advance(15);
    h.event(`The ${sec.guardTitle.toLowerCase()} pockets the coin and steps aside. "${sec.bribeAccept}"`, "social");
    return;
  }
  const { level } = c;
  if (id.startsWith("fair-sail:")) {
    const placeId = id.slice("fair-sail:".length);
    const route = seaRoutesFrom(h.world.pack.setting, 6).find((r) => r.placeId === placeId);
    if (route) h.bookSeaVoyage?.(route);
    return;
  }
  const lift = /^fair-lift:(\d+)$/.exec(id);
  if (lift) {
    const l = level.lifts[Number(lift[1])];
    if (!l) return;
    const fair = fairById(level.fair), pass = fair?.areas.find((a) => a.id === level.area)?.liftTicket;
    if (pass) {
      if ((p.inventory[pass] ?? 0) < 1) return void h.event("The operator holds out a hand for your ticket.");
      p.inventory[pass] = (p.inventory[pass] ?? 0) - 1;
    }
    h.advance(l.up ? 420 : 300);
    const next = arrive(h, l.to, level.space);
    if (next) h.event(l.up ? `${fair?.words.liftUp ?? "The lift carries you up to"} ${next.name}.` : `The car carries you down to ${next.name}.`, "world");
    return;
  }
  const thing = thingOf(level, id), f = thing && fairFind(thing.find);
  if (!thing || !f || f.on === "table" || f.catalog) return;
  if (!f.price) return takeFind(h, run, c, { ...thing, loot: lootOf(f) }, f, complexRecord(h.state, `fair:${level.fair}`).done, { refuel() {} });
  if ((p.inventory.coin ?? 0) < f.price) return void h.event("You don't have the money.");
  p.inventory.coin = (p.inventory.coin ?? 0) - f.price;
  const got: string[] = [];
  for (const [item, n] of Object.entries(lootOf(f))) {
    p.inventory[item] = (p.inventory[item] ?? 0) + (n ?? 0);
    got.push(`${n} ${h.itemName(item).toLowerCase()}`);
  }
  if (f.heal) p.health = Math.min(100, (p.health ?? 100) + f.heal);
  h.advance(f.time ?? 60);
  h.event(`${f.text}${got.length ? ` You take ${got.join(", ")}.` : ""}`, f.tier === "common" ? "action" : "world");
}

const lootOf = (f: { loot?: Readonly<Record<string, number | readonly [number, number]>> }): Inventory =>
  Object.fromEntries(Object.entries(f.loot ?? {}).map(([k, n]) => [k, typeof n === "number" ? n : n[0]]));

/** Crossing into the next area on reaching an edge or a doorway; the people going about. */
export function fairTime(h: ComplexHost) {
  const run = fairRun(h), p = h.state.player;
  if (!run) return;
  const c = fairLevelOf(h, p.pos.space);
  if (!c) {
    if (p.pos.space === "outside") delete h.state.complex;
    return;
  }
  const exit = exitAt(c.level, p.pos.x, p.pos.y);
  if (exit?.to === "outside") return leave(h);
  if (exit) {
    const kind = restrictionKind(h, run, exit.to);
    if (kind) {
      const fair = fairById(c.level.fair);
      const sec = securityOf(h, fair);
      const [dx, dy] = N4[exit.inward];
      p.pos.x += dx;
      p.pos.y += dy;
      const guard = doorGuard(h, c.level.space, p.pos);
      if (guard) {
        guard.direction = facePoint(guard.pos, p.pos);
        // Step the guard closer to the doorway so the confrontation plays right in front of the player.
        const gx = guard.pos.x + Math.sign(p.pos.x - guard.pos.x);
        const gy = guard.pos.y + Math.sign(p.pos.y - guard.pos.y);
        if (Math.hypot(guard.pos.x - p.pos.x, guard.pos.y - p.pos.y) > 2 && !fairGround(h, c.level.space, gx, gy)) {
          guard.pos = { x: gx, y: gy, space: c.level.space };
        }
      }
      run.warnings = (run.warnings ?? 0) + 1;
      if (run.warnings >= 3) return ejectOrDetain(h, run, exit, guard);
      if (run.warnings === 2) {
        if (guard) {
          h.cue?.(guard.id, "fury", p.pos);
          h.say?.(guard.id, "I said back off!");
        }
        h.cue?.("player", "alarm", guard?.pos ?? { x: exit.x, y: exit.y });
        h.event(
          `The ${sec.guardTitle.toLowerCase()} steps forward angrily. "One more step toward ${exit.name} and you're seized!"`,
          "social",
        );
        return;
      }
      if (guard) {
        h.cue?.(guard.id, "halt", p.pos);
        h.say?.(guard.id, "Hold it — state your business!");
      }
      h.cue?.("player", "alarm", guard?.pos ?? { x: exit.x, y: exit.y });
      h.event(
        `${guard ? `${guard.name} (${sec.guardTitle})` : `A ${sec.bureaucratTitle.toLowerCase()}`} bars the doorway to ${exit.name}. "${sec.doorBar[kind]}" (Press [E] to answer or bribe.)`,
        "social",
      );
      return;
    }
    const next = arrive(h, exit.to, c.level.space);
    if (next) h.event(next.name[0].toUpperCase() + next.name.slice(1) + ".", "action");
    return;
  }
  // People walk round furniture that has been moved as they do round what was built in.
  const inWay = new Set(h.state.objects.filter((o) => o.pos.space === c.level.space && !o.carriedBy && !o.broken && propDefs[o.prop ?? ""]?.solid).map((o) => o.pos.y * c.level.w + o.pos.x));
  folkTime(h.folk, c.level.space, (x, y) => !fairGround(h, c.level.space, x, y) && !inWay.has(y * c.level.w + x));
}
