import { expect, it, vi } from "vitest";
import { createSession, Runtime } from "../src/runtime/session";
import type { PlayerCommand } from "../src/core/types";
import { itineraryAt, type Itinerary } from "../src/core/itinerary";
import type { TopographyCell } from "../src/core/topography";
import { skyFor, skySeed, weatherAt } from "../src/core/weather";
import { rollStats } from "../src/core/stats";

it("accepts all eight directions, charges longer diagonals and prevents corner cutting", () => {
  const e = createSession("roman", "movement");
  const blocked = vi.spyOn(e, "blocked").mockReturnValue(false);
  let serial = 0;
  const move = (dx: number, dy: number) =>
    e.act({
      actionId: `movement-${serial++}`,
      expectedRevision: e.state.revision,
      command: { type: "move", dx, dy },
    });
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    const before = { ...e.state.player.pos };
    const result = move(dx, dy);
    expect(result.status).toBe("completed");
    expect(result.elapsedSeconds).toBe(dx && dy ? 3 : 2);
    expect(e.state.player.pos).toEqual({
      ...before,
      x: before.x + dx,
      y: before.y + dy,
    });
  }
  const p = { ...e.state.player.pos };
  for (const [x, y] of [
    [p.x + 1, p.y],
    [p.x, p.y + 1],
    [p.x + 1, p.y + 1],
  ]) {
    blocked.mockImplementation((tx, ty) => tx === x && ty === y);
    expect(move(1, 1).status).toBe("rejected");
    expect(e.state.player.pos).toEqual(p);
  }
  for (const [dx, dy] of [
    [0, 0],
    [2, 0],
    [1, 2],
    [0.5, 1],
  ])
    expect(move(dx, dy).status).toBe("rejected");
});

it("keeps the merchant in place while opening a counter at their own door", () => {
  const pos = { x: 21, y: -27 };
  const day: Itinerary = { start: 0, period: 1440, segments: [
    { from: 358, to: 360, pos, path: [], activity: "work", label: "Opening the counter" },
  ] };
  expect(itineraryAt(day, 358 * 60)).toMatchObject({ ...pos, moving: false, activity: "work" });
});

it("keeps routine collision positions current between simulation ticks", () => {
  const e = createSession("roman", "routine-position");
  const actor = e.state.actors.find((a) => a.kind === "human")!;
  const start = { ...actor.pos, x: actor.pos.x + 20 };
  e.state.clock = 0;
  actor.pos = start;
  actor.offRoutine = false;
  actor.hunger = 0;
  const routine: Itinerary = {
    start: 0,
    period: 0.2,
    segments: [{
      from: 0,
      to: 0.2,
      pos: start,
      path: [{ x: start.x + 1, y: start.y }, { x: start.x + 2, y: start.y }],
      activity: "work",
      label: "Walking",
    }],
  };
  e.world.itinerary = (id) => id === actor.id ? routine : undefined;
  e.advance(9);
  expect(actor.pos.x).toBe(Math.round(itineraryAt(routine, e.state.clock).x));
});


it("only offers street actions when the same resident is actually outside", () => {
  const e = createSession("roman", "street-prompts"), p = e.state.player;
  const a = e.state.actors.find((a) => a.kind === "human")!;
  e.state.actors = [a];
  e.state.clock = 9 * 3600;
  p.direction = 1;
  const door = { ...p.pos, x: p.pos.x + 2 };
  Object.assign(a, { pos: door, offRoutine: false, activity: "Opening shop", stockroom: "counter", trust: 1, age: 30 });
  e.state.objects.push({ id: "counter", name: "Counter", kind: "monument", sprite: "table", pos: door, inventory: {} });
  const r = new Runtime(e, { cacheTerrain: false });
  r.ambientRate = 0;
  const actions = () => [r.nearestSpeaker(), r.facingSpeaker(), r.waveTarget(), r.nearestTrader()].map((t) => t?.id);
  const present = Array(4).fill(a.id);
  expect(actions()).toEqual(present);
  let day: Itinerary | undefined;
  const read = vi.fn((_id: string, _budget?: number) => day);
  e.world.itinerary = read;
  const talk = { type: "interact", action: "talk", target: a.id } as const;
  const absent = () => {
    expect(actions()).toEqual(Array(4).fill(undefined));
    expect(e.observe().actors).toEqual([]);
    expect(e.validate(talk)).toBeTruthy();
    expect(e.wave(a.id)).toBe("alone");
  };
  absent();
  day = { start: 540, period: 1440, segments: [
    { from: 0, to: 1, pos: door, activity: "rest", label: "At home" },
    { from: 1, to: 1440, pos: door, activity: "work", label: "Opening shop" },
  ] };
  absent();
  vi.spyOn(r, "displayClock").mockReturnValue(e.state.clock + 60);
  expect(actions()).toEqual(present);
  expect(e.validate(talk)).toBeTruthy();
  expect(a.pos).toBe(door);
  expect(read.mock.calls.every(([id, budget]) => id === a.id && budget === 0)).toBe(true);
  expect(r.beginDialogue(a.id).result?.status).toBe("completed");
  r.dispose();
});

it("uses scheduled tiles without moving people or overriding a post, room or conversation", () => {
  const e = createSession("roman", "street-tiles"), p = e.state.player;
  const a = e.state.actors.find((a) => a.kind === "human")!;
  e.state.actors = [a];
  e.state.clock = 0;
  p.direction = 1;
  const start = { ...p.pos, x: p.pos.x + 20 }, goal = { ...p.pos, x: p.pos.x + 1 };
  Object.assign(a, { pos: start, offRoutine: false });
  e.world.itinerary = () => ({ start: 0, period: 10, segments: [
    { from: 0, to: 10, pos: goal, path: [start], activity: "rest", label: "Walking home" },
  ] });
  const r = new Runtime(e, { cacheTerrain: false });
  r.ambientRate = 0;
  expect(r.facingSpeaker()).toMatchObject({ id: a.id, pos: goal });
  expect(e.inspect(a.id)?.pos).toEqual(goal);
  expect(a.pos).toBe(start);
  e.conversing = a.id;
  expect(e.actorTile(a, 0)).toBe(start);
  e.conversing = undefined;
  a.post = { at: start, rest: start };
  expect(e.actorTile(a, 0)).toBe(start);
  delete a.post;
  a.offRoutine = true;
  expect(e.actorTile(a, 0)).toBe(start);
  a.offRoutine = false;
  a.pos = { ...start, space: "home" };
  expect(e.actorTile(a, 0)).toBe(a.pos);
  a.pos = start;
  expect(r.beginDialogue(a.id).result?.status).toBe("completed");
  expect(a.pos).toEqual(goal);
  r.dispose();
});

it("draws a moving rider between tiles but targets the occupied tile", () => {
  const e = createSession("roman", "rider-tiles");
  const a = e.state.actors.find((a) => a.kind === "human")!;
  a.pos = { space: "outside", x: 2, y: 3 };
  a.mount = { vehicle: "cart", place: 0 };
  e.world.vehicle = () => ({
    id: "cart", conveyance: "cart", model: "cart", label: "Cart", doing: "Driving", gait: "walk",
    path: [a.pos, { x: 3, y: 3 }], loop: false, speed: 0.75, waits: [0, 0], phase: 0, crew: [a.id],
  });
  expect(e.residentAt(a, 1)?.x).toBe(2.75);
  expect(e.actorTile(a, 1)).toEqual({ space: "outside", x: 3, y: 3 });
  expect(a.pos.x).toBe(2);
});

it("holds a walking NPC through the talk command and subsequent conversation updates", () => {
  const e = createSession("roman", "talk-routine-position");
  const actor = e.state.actors.find((a) => a.kind === "human")!;
  const start = { ...e.state.player.pos, x: e.state.player.pos.x + 1 };
  e.state.actors = [actor];
  e.state.clock = 0;
  Object.assign(actor, { pos: { ...start }, offRoutine: false, hunger: 0 });
  const routine: Itinerary = {
    start: 0,
    period: 10,
    segments: [{ from: 0, to: 10, pos: start,
      path: Array.from({ length: 100 }, (_, i) => ({ x: start.x + i, y: start.y })),
      activity: "work", label: "Walking" }],
  };
  e.world.itinerary = (id) => id === actor.id ? routine : undefined;
  const result = e.act({ actionId: "talk", expectedRevision: e.state.revision,
    command: { type: "interact", target: actor.id, action: "talk" } });
  expect(result.status).toBe("completed");
  expect(actor.pos).toEqual(start);
  e.conversing = actor.id;
  for (const seconds of [1, 6, 90]) {
    e.advance(seconds);
    expect(actor.pos).toEqual(start);
    expect(e.conversing).toBe(actor.id);
    expect(e.brokeOff).toBeUndefined();
  }
  expect(e.state.events.some((event) => event.text.includes("calls after you"))).toBe(false);
  e.conversing = undefined;
  e.advance(1);
  expect(actor.pos.x).toBe(Math.round(itineraryAt(routine, e.state.clock).x));
  expect(actor.pos).not.toEqual(start);
});

function hazardField(seed: string) {
  const e = createSession("roman", seed);
  e.state.actors = [];
  e.state.objects = [];
  e.state.fauna = [];
  e.world.fauna = undefined;
  e.world.canCross = undefined;
  e.world.blocked = () => false;
  e.world.decoration = () => undefined;
  e.world.topography = undefined;
  e.world.elevation = () => 0;
  e.world.terrain = () => "grass";
  e.state.player.pos = { x: 0, y: 0, space: "outside" };
  e.state.player.health = 100;
  return e;
}

function narrowPassage() {
  const e = hazardField("passing");
  const a = createSession("roman", "passing").state.actors.find((a) => a.kind === "human")!;
  e.state.manifest.simulation = 2;
  e.world.blocked = (_, y) => y !== 0;
  e.state.actors = [a];
  a.pos = { ...e.state.player.pos, x: 1 };
  a.trust = -3;
  a.errand = { to: { ...a.pos, x: -8 }, label: "Walking", until: e.state.clock + 600 };
  return { e, a, r: new Runtime(e, { cacheTerrain: false }) };
}

it("asks for room once without making the player start a conversation", () => {
  const { e, a, r } = narrowPassage();
  for (let n = 0; n < 40; n++) r.move(1, 0);
  expect(e.blockComplaint).toBeUndefined();
  expect(e.signals.filter((s) => s.kind === "bump" && s.who === a.id)).toHaveLength(1);
  expect(e.state.events.filter((ev) => ev.text.includes("let them past"))).toHaveLength(1);
  for (let n = 0; n < 7; n++) r.move(-1, 0);
  expect(e.state.player.pos.x).toBeLessThan(0);
  expect(a.trust).toBe(-3);
  expect(a.wronged).toBeUndefined();
  r.dispose();
});

it("counts only player-initiated bumps toward a repeated bump complaint", () => {
  const { e, a, r } = narrowPassage();
  const wait = () => r.command({ type: "pass", seconds: 12 });
  const bump = () => r.command({ type: "move", dx: 1, dy: 0 });
  wait();
  expect(e.signals.some((s) => s.kind === "bump" && s.by === "actor")).toBe(true);
  bump();
  expect(e.nuisance.has(a.id)).toBe(true);
  expect(e.blockComplaint).toBeUndefined();
  wait();
  bump();
  expect(e.blockComplaint?.id).toBe(a.id);
  r.dispose();
});

it("starts a new request for room only after a passerby returns and gets stuck again", () => {
  const { e, a, r } = narrowPassage();
  const pass = (seconds: number) => r.command({ type: "pass", seconds });
  pass(6);
  a.errand!.to.x = 8;
  pass(36);
  expect(a.pos.x).toBeGreaterThan(1);
  a.pos.x = 1;
  a.errand!.to.x = -8;
  pass(6);
  expect(e.state.events.some((ev) => ev.text.includes("let them past"))).toBe(false);
  pass(6);
  expect(e.state.events.filter((ev) => ev.text.includes("let them past"))).toHaveLength(1);
  r.dispose();
});

it("keeps an uninvolved bystander's talk action when someone else is hostile", () => {
  const e = hazardField("passing");
  const [speaker, other] = createSession("roman", "passing").state.actors.filter((a) => a.kind === "human");
  e.state.actors = [speaker, other];
  e.state.player.direction = 1;
  speaker.pos = { ...e.state.player.pos, x: 1 };
  other.pos = { ...e.state.player.pos, x: -3 };
  const r = new Runtime(e, { cacheTerrain: false });
  const trust = speaker.trust;
  const talk = { kind: "talk", actor: speaker.id };
  expect(r.verbs().primary).toMatchObject(talk);
  e.combatUntil = e.state.clock + 300;
  other.terror = { fight: true, place: "outside", until: e.combatUntil };
  expect(r.runVerb("primary")).toMatchObject(talk);
  expect(r.pressSwing()).toMatchObject(talk);
  expect(speaker.trust).toBe(trust);
  speaker.terror = { ...other.terror, until: e.state.clock - 1 };
  expect(r.verbs().primary).toMatchObject(talk);
  speaker.terror = other.terror;
  expect(r.verbs().primary?.kind).not.toBe("talk");
  r.dispose();
});

it("aligns combat facingSpeaker with swingCone reach, ahead filtering, and active terror without combatUntil", () => {
  const e = hazardField("fight-bystander");
  const [bystander, foe] = createSession("roman", "fight-bystander").state.actors.filter((a) => a.kind === "human");
  e.state.actors = [bystander, foe];
  e.state.player.direction = 1;
  const until = e.state.clock + 300;
  // Active fight persists even when combatUntil is 0 (e.g. breakIn or snapshot reload).
  e.combatUntil = 0;
  foe.terror = { fight: true, place: "outside", until };
  expect(e.fighting()).toBe(true);

  const r = new Runtime(e, { cacheTerrain: false });
  // Fighter in bare-handed swing cone beats bystander in the same cone.
  bystander.pos = { x: 1, y: 1, space: "outside" };
  foe.pos = { x: 1, y: 0, space: "outside" };
  expect(r.verbs().primary).toMatchObject({ kind: "strike", label: `Hit ${foe.name}` });

  // Unreachable bare-handed fighter at (2,0) must not override adjacent bystander at (1,0).
  bystander.pos = { x: 1, y: 0, space: "outside" };
  foe.pos = { x: 2, y: 0, space: "outside" };
  expect(r.verbs().primary).toMatchObject({ kind: "talk", actor: bystander.id });

  // Sole bare-handed fighter outside cone gets Take a swing, not Hit <name>.
  bystander.pos = { x: -5, y: 0, space: "outside" };
  expect(r.verbs().primary).toMatchObject({ kind: "strike", label: "Take a swing" });

  // Fighter behind player at (-1,0) must not shadow an ahead bystander at (2,0).
  foe.pos = { x: -1, y: 0, space: "outside" };
  bystander.pos = { x: 2, y: 0, space: "outside" };
  expect(r.verbs().primary).toMatchObject({ kind: "talk", actor: bystander.id });

  // Dead fighter with lingering terror must not shadow a living bystander ahead.
  foe.pos = { x: 1, y: 0, space: "outside" };
  foe.dead = "wounds";
  expect(e.fighting()).toBe(false);
  expect(r.verbs().primary).toMatchObject({ kind: "talk", actor: bystander.id });
  delete foe.dead;

  // Defending allies and fleeing witnesses are excluded from both Talk and Hit.
  foe.pos = { x: -4, y: 0, space: "outside" };
  bystander.pos = { x: 1, y: 0, space: "outside" };
  bystander.defends = { foe: foe.id, until };
  expect(r.verbs().primary).toMatchObject({ kind: "strike", label: "Take a swing" });
  delete bystander.defends;
  bystander.terror = { fight: false, place: "outside", until, cause: "fright" };
  expect(r.verbs().primary).toMatchObject({ kind: "strike", label: "Take a swing" });
  r.dispose();
});

it("skips 90s advance and zero-time social rewards during nearby brawls, even when combatUntil is 0", () => {
  const e = hazardField("fight-talk-xp");
  const [bystander, foe] = createSession("roman", "fight-talk-xp").state.actors.filter((a) => a.kind === "human");
  e.state.actors = [bystander, foe];
  e.state.player.direction = 1;
  bystander.pos = { x: 1, y: 0, space: "outside" };
  bystander.trust = 2;
  foe.pos = { x: -4, y: 0, space: "outside" };
  e.combatUntil = 0;
  foe.terror = { fight: true, place: "outside", until: e.state.clock + 300 };
  const r = new Runtime(e, { cacheTerrain: false });

  const clockBefore = e.state.clock;
  const healthBefore = e.state.player.health;
  const speechBefore = e.state.player.skills?.speech ?? 0;
  expect(r.beginDialogue(bystander.id).result?.status).toBe("completed");
  expect(r.beginDialogue(bystander.id).result?.status).toBe("completed");
  expect(e.state.clock).toBe(clockBefore);
  expect(e.state.player.health).toBe(healthBefore);
  expect(bystander.trust).toBe(2);
  expect(e.state.player.skills?.speech ?? 0).toBe(speechBefore);
  expect(e.state.permissions[bystander.id]).toBeUndefined();

  // Fighter outside the 10-tile brawl radius still allows normal 90s talk + rewards.
  foe.pos = { x: -11, y: 0, space: "outside" };
  expect(r.beginDialogue(bystander.id).result?.status).toBe("completed");
  expect(e.state.clock).toBe(clockBefore + 90);
  expect(e.state.player.skills?.speech ?? 0).toBeGreaterThan(speechBefore);
  r.dispose();
});

it("stops talk side effects if advance kills the player or triggers a new setback, but preserves unchanged prior setbacks", () => {
  const e = hazardField("talk-setback");
  const a = createSession("roman", "talk-setback").state.actors.find((x) => x.kind === "human")!;
  e.state.actors = [a];
  a.pos = { x: 1, y: 0, space: "outside" };
  a.trust = 1;
  const speechBefore = e.state.player.skills?.speech ?? 0;
  const origAdvance = e.advance.bind(e);
  e.advance = (secs: number, partner?: string) => {
    origAdvance(secs, partner);
    e.setback = { serial: (e.setback?.serial ?? 0) + 1, kicker: "YOU WAKE", title: "Carried home", text: "Test." };
  };
  const r = new Runtime(e, { cacheTerrain: false });
  expect(r.beginDialogue(a.id).result?.status).toBe("completed");
  expect(a.trust).toBe(1);
  expect(e.state.player.skills?.speech ?? 0).toBe(speechBefore);

  // Unchanged prior setback still commits talk rewards.
  e.advance = origAdvance;
  expect(r.beginDialogue(a.id).result?.status).toBe("completed");
  expect(a.trust).toBeGreaterThan(1);
  expect(e.state.player.skills?.speech ?? 0).toBeGreaterThan(speechBefore);

  // Player death during advance aborts talk rewards.
  const trustBeforeDeath = a.trust;
  e.advance = (secs: number, partner?: string) => {
    origAdvance(secs, partner);
    e.state.player.dead = "wounds";
  };
  expect(r.beginDialogue(a.id).result?.status).toBe("completed");
  expect(a.trust).toBe(trustBeforeDeath);
  e.advance = origAdvance;
  r.dispose();
});

it("resets blocked-by-player tracking when the player shifts position mid-advance", () => {
  const { e, a, r } = narrowPassage();
  r.command({ type: "pass", seconds: 6 });
  r.command({ type: "pass", seconds: 6 });
  expect(e.state.events.filter((ev) => ev.text.includes("let them past"))).toHaveLength(1);
  e.state.player.pos = { x: 2, y: 0, space: "outside" };
  a.pos = { x: 1, y: 0, space: "outside" };
  e.state.clock += 15;
  const bumpsBefore = e.signals.filter((s) => s.kind === "bump" && s.who === a.id).length;
  (e as unknown as { blockedByPlayer(actor: typeof a): void }).blockedByPlayer(a);
  expect(e.signals.filter((s) => s.kind === "bump" && s.who === a.id).length).toBe(bumpsBefore + 1);
  r.dispose();
});

it("stops short of a person on foot, even with run held in a narrow passage", () => {
  const engine = hazardField("passing");
  const actor = createSession("roman", "passing").state.actors.find((a) => a.kind === "human")!;
  actor.pos = { x: 1, y: 0, space: "outside" };
  actor.trust = -3;
  engine.state.actors = [actor];
  engine.world.blocked = (_, y) => y !== 0;
  const runtime = new Runtime(engine);
  for (let n = 0; n < 10; n++) {
    actor.pos = { x: 1, y: 0, space: "outside" };
    runtime.move(1, 0, false, n >= 4);
  }
  expect(engine.state.player.pos.x).toBe(0);
  expect(actor.trust).toBe(-3);
  expect(engine.nuisance.has(actor.id)).toBe(false);
  expect(engine.blockComplaint).toBeUndefined();
  expect(engine.signals.some((s) => s.kind === "knocked")).toBe(false);
  actor.pos.y = 1;
  runtime.move(1, 0);
  expect(engine.state.player.pos.x).toBe(1);
  runtime.dispose();
});

it("stands up instead of trapping the player when seated beside a person", () => {
  const engine = hazardField("seated-beside");
  const actor = createSession("roman", "seated-beside").state.actors.find((a) => a.kind === "human")!;
  actor.pos = { x: 1, y: 0, space: "outside" };
  engine.state.actors = [actor];
  engine.state.player.pos = { x: 0, y: 0, space: "outside" };
  engine.state.player.seated = { on: "bench-1", pose: "sit", from: { x: 0, y: 1 } };
  const runtime = new Runtime(engine, { cacheTerrain: false });
  runtime.move(1, 0);
  expect(engine.state.player.seated).toBeUndefined();
  expect(engine.state.player.pos).toEqual({ x: 1, y: 1, space: "outside" });
  runtime.dispose();
});

it("clears a run-up when stopping short of a person before holding run again", () => {
  const engine = hazardField("run-stop");
  const actor = createSession("roman", "run-stop").state.actors.find((a) => a.kind === "human")!;
  actor.pos = { x: 3, y: 0, space: "outside" };
  engine.state.actors = [actor];
  const runtime = new Runtime(engine, { cacheTerrain: false });
  runtime.move(1, 0, false, true);
  runtime.move(1, 0, false, true);
  runtime.move(1, 0, false, false);
  runtime.move(1, 0, false, true);
  expect(engine.nuisance.has(actor.id)).toBe(false);
  expect(engine.state.player.pos.x).toBe(2);
  runtime.dispose();
});

it("keeps rooftop movement and barrier rejections working beside a pedestrian", () => {
  const engine = hazardField("roof-passerby");
  const actor = createSession("roman", "roof-passerby").state.actors.find((a) => a.kind === "human")!;
  const house = { id: "a", name: "a", description: "", x: 0, y: -3, w: 3, h: 3, sprite: "house-mud-0", entrance: { x: 1, y: 0 }, access: "household", owner: "", claim: "", entranceLabel: "" } as never;
  engine.world.places = [house];
  engine.world.blocked = (x, y) => x >= 0 && x < 3 && y >= -3 && y < 0;
  engine.world.enclosures = [];
  engine.state.player.pos = { x: 1, y: 0, space: "outside" };
  actor.pos = { x: 2, y: 0, space: "outside" };
  engine.state.actors = [actor];
  const runtime = new Runtime(engine, { cacheTerrain: false });
  runtime.climb();
  expect(engine.state.player.perch).toMatchObject({ on: "a", roof: true, at: { x: 1, y: -1 } });
  expect(runtime.move(1, 0)?.status).toBe("completed");
  expect(engine.state.player.perch?.at).toEqual({ x: 2, y: -1 });
  runtime.climb();
  engine.state.player.pos = { x: 1, y: 0, space: "outside" };
  actor.pos = { x: 1, y: -1, space: "outside" };
  expect(runtime.move(0, -1)?.status).toBe("rejected");
  runtime.dispose();
});

it("disables vaultAhead when a non-household human shares a low prop tile", () => {
  const engine = hazardField("vault-person");
  const p = engine.state.player.pos;
  const actor = createSession("roman", "vault-person").state.actors.find((a) => a.kind === "human")!;
  engine.state.actors = [actor];
  engine.state.objects = [{ id: "pot-v", name: "Pot", kind: "container", prop: "pot", sprite: "study-prop-earthen-pot-0", pos: { ...p, x: p.x + 1 }, inventory: {} }];
  actor.pos = { ...p, x: p.x + 5 };
  expect(engine.vaultAhead(1, 0)).toBe(true);
  actor.pos = { ...p, x: p.x + 1 };
  expect(engine.vaultAhead(1, 0)).toBe(false);
});

it("walks around a passerby who steps onto a tapped route", () => {
  const engine = hazardField("passing");
  engine.state.manifest.simulation = 2;
  const runtime = new Runtime(engine);
  const goal = { x: 5, y: 0 };
  runtime.tapToWalk(goal);
  runtime.advanceTapWalk(Infinity);
  const a = createSession("roman", "passing").state.actors.find((a) => a.kind === "human")!;
  a.pos = { ...runtime.route[0], space: "outside" };
  engine.state.actors = [a];
  runtime.tick();
  runtime.advanceTapWalk(Infinity);
  expect(runtime.route[0]).not.toMatchObject({ x: a.pos.x, y: a.pos.y });
  for (let i = 0; i < 10 && runtime.running; i++) runtime.tick();
  expect(engine.state.player.pos).toMatchObject(goal);
  expect(engine.nuisance.has(a.id)).toBe(false);
  runtime.dispose();
});

it("routes around changed footprints, replacement objects and closed gates between advances", () => {
  const e = hazardField("route-obstacles");
  e.world.blocked = (_, y) => y !== 0;
  const pass = () => e.findRoute(e.state.player.pos, { x: 4, y: 0 }, "sheep").status;
  e.state.objects.push({ id: "rock", kind: "monument", prop: "boulder", name: "Rock", sprite: "", inventory: {},
    pos: { x: 2, y: -1, space: "outside" }, size: [1, 1] });
  const rock = e.state.objects[0];
  e.advance(2);
  expect(pass()).toBe("found");
  rock.size![1] = 2;
  expect(pass()).toBe("unreachable");
  rock.broken = true;
  expect(pass()).toBe("found");
  e.state.objects[0] = { ...rock, broken: false };
  expect(pass()).toBe("unreachable");
  const o = e.state.objects[0];
  o.pos.space = "inside";
  expect(pass()).toBe("found");
  o.pos.space = "outside";
  o.pos.y = 0;
  delete o.prop;
  expect(pass()).toBe("found");
  o.kind = "gate";
  expect(pass()).toBe("unreachable");
  o.open = true;
  expect(pass()).toBe("found");
  o.open = false;
  o.pos.x = 6;
  e.advance(2);
  expect(pass()).toBe("found");
});

it("slices a tapped route, replaces it on the next tap and cancels it on manual movement", () => {
  const engine = hazardField("tap-walk");
  engine.state.manifest.simulation = 2;
  const runtime = new Runtime(engine);
  const goal = { x: 12, y: 0 };
  const expected = engine.findRoute(engine.state.player.pos, goal).path;
  expect(expected.at(-1)).toEqual(goal);
  runtime.tapToWalk({ x: 30, y: 5 });
  expect(runtime.advanceTapWalk(0)).toBeUndefined();
  expect(runtime.route).toEqual([]);
  engine.state.objects.push({ id: "boulder", name: "Boulder", kind: "monument", prop: "boulder", sprite: "", inventory: {}, pos: { x: 20, y: 8, space: "outside" } });
  expect(engine.blocked(20, 8)).toBe(true);
  runtime.tapToWalk(goal);
  expect(runtime.pendingWalkTarget).toEqual(goal);
  while (runtime.pendingWalkTarget) runtime.advanceTapWalk(0);
  expect(runtime.route).toEqual(expected);
  const first = runtime.route[0];
  engine.state.objects[0].pos = { ...first, space: "outside" };
  runtime.tick();
  expect(runtime.pendingWalkTarget).toEqual(goal);
  expect(runtime.advanceTapWalk(Infinity)).toBe(true);
  expect(runtime.route).not.toContainEqual(first);
  expect(runtime.route.at(-1)).toEqual(goal);
  runtime.tapToWalk({ x: -10, y: 0 });
  runtime.advanceTapWalk(0);
  runtime.move(0, 1);
  expect(runtime.pendingWalkTarget).toBeUndefined();
  expect(runtime.route).toEqual([]);
  runtime.dispose();
});

it("distinguishes a tap route that exhausted its search from a destination surrounded by walls", () => {
  const engine = hazardField("tap-budget");
  engine.state.manifest.simulation = 2;
  const runtime = new Runtime(engine);
  const search = engine.findRouteSteps.bind(engine);
  const limited = vi.spyOn(engine, "findRouteSteps").mockImplementation((from, to) => search(from, to, "player", 1));
  const goal = { x: 10, y: 0 };
  runtime.tapToWalk(goal);
  expect(runtime.advanceTapWalk(Infinity)).toBe(false);
  expect(runtime.notice).toMatch(/limit/);
  limited.mockRestore();
  vi.spyOn(engine, "playerBlocked").mockImplementation((x, y) => Math.abs(x - goal.x) + Math.abs(y - goal.y) === 1);
  runtime.tapToWalk(goal);
  expect(runtime.advanceTapWalk(Infinity)).toBe(false);
  expect(runtime.notice).toMatch(/No walkable route/);
  runtime.dispose();
});

it("hurts a runner on impact once, without hurting walking bumps or repeated wall presses", () => {
  for (const run of [false, true]) {
    const e = hazardField(`impact-${run}`);
    e.world.blocked = (x) => x === 3;
    let n = 0;
    const move = () => e.act({ actionId: `impact-${n++}`, expectedRevision: e.state.revision,
      command: { type: "move", dx: 1, dy: 0, run } });
    move();
    move();
    const command: PlayerCommand = { type: "move", dx: 1, dy: 0, run };
    e.validate(command);
    e.validate(command);
    expect(e.state.player.health).toBe(100);
    expect(move().status).toBe(run ? "completed" : "rejected");
    expect(e.state.player.pos.x).toBe(2);
    const health = run ? 90 : 100;
    expect(e.state.player.health).toBe(health);
    for (let i = 0; i < 5; i++) expect(move().status).toBe("rejected");
    expect(e.state.player.health).toBe(health);
  }
});

it("puts a walker down in a midden, leaves a print and costs a little health", () => {
  const e = hazardField("midden-fall");
  e.state.objects = [{ id: "heap", name: "Midden", kind: "container", prop: "privyMidden", sprite: "study-propb-privy-midden-2",
    inventory: {}, pos: { x: 1, y: 0, space: "outside" } }];
  const result = e.act({ actionId: "midden", expectedRevision: e.state.revision, command: { type: "move", dx: 1, dy: 0 } });
  expect(result.status).toBe("completed");
  expect(e.lastImpact).toBe("muck");
  expect(e.state.player.pos.x).toBe(0);
  expect(e.state.player.health).toBe(98);
  expect(e.state.objects[0].damage).toBe(1);
  e.execute({ type: "move", dx: 1, dy: 0, run: true });
  expect(e.state.player.health).toBe(93);
});

it("does not damage glancing diagonal movement or a runner who has stopped", () => {
  const e = hazardField("glancing-impact");
  e.world.blocked = (x, y) => x === 3 && y === 3;
  e.execute({ type: "move", dx: 1, dy: 1, run: true });
  e.execute({ type: "move", dx: 1, dy: 1, run: true });
  expect(e.validate({ type: "move", dx: 1, dy: 1, run: true })).toBeDefined();
  expect(e.state.player.health).toBe(100);
  e.advance(6);
  expect(e.validate({ type: "move", dx: 1, dy: 1, run: true })).toBeDefined();
  expect(e.state.player.health).toBe(100);
});

it("damages walked, traversed and jumped drops equally and leaves small steps safe", () => {
  for (const drop of [1, 3]) for (const style of [{}, { traverse: true }, { jump: "short" as const }]) {
    const e = hazardField(`fall-${drop}-${JSON.stringify(style)}`);
    e.world.topography = (x) => ({ height: x <= 0 ? drop : 0, surface: "grass" });
    e.execute({ type: "move", dx: 1, dy: 0, ...style });
    expect(e.state.player.health).toBe(drop === 1 ? 100 : 60);
    expect(!!e.state.player.injury).toBe(drop > 1);
  }
});

it("lets the fit take a two-tier drop on bent legs and puts the old and the hurt on the ground", () => {
  const fall = (drop: number, set: (e: ReturnType<typeof hazardField>) => void) => {
    const e = hazardField(`fall-frail-${drop}`);
    e.world.topography = (x) => ({ height: x <= 0 ? drop : 0, surface: "grass" });
    set(e);
    const before = e.state.player.health!;
    e.execute({ type: "move", dx: 1, dy: 0 });
    return { lost: before - e.state.player.health!, landing: e.lastFall?.landing };
  };
  expect(fall(2, () => {})).toEqual({ lost: 0, landing: "crouch" });
  const old = fall(2, (e) => (e.state.player.age = 75));
  expect(old.lost).toBeGreaterThan(15);
  expect(["roll", "sprawl", "supine"]).toContain(old.landing);
  expect(fall(2, (e) => (e.state.player.health = 50)).lost).toBeGreaterThan(0);
  expect(["sprawl", "supine"]).toContain(fall(3, (e) => (e.state.player.age = 60)).landing);
});

it("knocks people down in a running collision, and off an edge with an injury", () => {
  const run = (drop: number, roll: (purpose: string) => number) => {
    const fresh = createSession("roman", `knock-${drop}`);
    const them = { ...fresh.state.actors.find((a) => a.kind === "human")!, pos: { x: 1, y: 0, space: "outside" }, health: 100 };
    const e = hazardField(`knock-${drop}`);
    e.state.actors = [them];
    if (drop) e.world.topography = (x) => ({ height: x <= 1 ? drop : 0, surface: "grass" });
    (e as unknown as { lastStep: object }).lastStep = { steps: 3, dx: 1, dy: 0, clock: e.state.clock };
    e.rng = roll;
    e.execute({ type: "move", dx: 1, dy: 0, run: true });
    return { e, them, knocked: e.signals.find((s) => s.kind === "knocked") };
  };
  expect(run(0, () => 0.99).knocked).toBeUndefined();
  const both = run(0, () => 0.01);
  expect(both.knocked).toMatchObject({ landing: "supine", self: "supine" });
  expect(both.e.state.player.health).toBeLessThan(100);
  expect(both.them.pos.x).toBe(2);
  const over = run(3, (purpose) => (purpose === "knock-self" ? 0.99 : 0.01));
  expect(over.knocked).toMatchObject({ drop: 3 });
  expect(over.them.health).toBeLessThan(80);
  expect(over.them.injury?.id).toBeDefined();
  expect(over.e.state.player.health).toBe(100);
});

it("cushions falls onto sand and makes stone landings harder", () => {
  const health: number[] = [];
  for (const surface of ["sand", "grass", "rock"] as const) {
    const e = hazardField(`fall-surface-${surface}`);
    e.world.terrain = () => surface;
    e.world.topography = (x) => ({ height: x <= 0 ? 3 : 0, surface: "grass" });
    e.execute({ type: "move", dx: 1, dy: 0 });
    health.push(e.state.player.health!);
  }
  expect(health[0]).toBeGreaterThan(health[1]);
  expect(health[1]).toBeGreaterThan(health[2]);
});

it("lightning strikes those up a tree far more often than in the open, and never in a car", () => {
  const e = hazardField("lightning");
  (e.world as { pack: unknown }).pack = { ...e.world.pack, setting: { ...e.world.pack.setting, climate: "monsoon", season: "summer", year: 1900 } };
  const stormy: number[] = [];
  for (let h = 0; stormy.length < 300 && h < 24 * 400; h++)
    if (weatherAt(skySeed(e.state.manifest), "monsoon", "summer", h * 3600).storm > 0.6) stormy.push(h * 3600);
  const p = e.state.player;
  const struck = (setup: () => void) => stormy.filter((t) => {
    p.dead = undefined;
    p.health = 100;
    p.perch = undefined;
    setup();
    e.signals.length = 0;
    (e as unknown as { lightningExposure(s: number, t: number): void }).lightningExposure(3600, t);
    return e.signals.some((x) => x.kind === "lightning");
  }).length;
  const tree = struck(() => (p.perch = { on: "tree", label: "the tree", rise: 24, drop: 5, at: { x: 1, y: 0 } }));
  const open = struck(() => {});
  expect(tree).toBeGreaterThan(open);
  expect(tree).toBeGreaterThan(0);
  p.drivingVehicle = "car";
  expect(struck(() => {})).toBe(0);
});

it("ends a fatal fall without automatic recovery or healing through subsequent commands", () => {
  const e = hazardField("fatal-fall");
  e.world.topography = (x) => ({ height: x <= 0 ? 5 : 0, surface: "grass" });
  e.execute({ type: "move", dx: 1, dy: 0 });
  expect(e.state.player.health).toBe(0);
  expect(e.state.player.dead).toBe("a fall");
  const clock = e.state.clock;
  e.execute({ type: "sleep", seconds: 86400 });
  e.advance(3600);
  expect(e.state.clock).toBe(clock);
  expect(e.state.player.health).toBe(0);
  expect(e.validate({ type: "move", dx: -1, dy: 0 })).toContain("dead");
});

it("retains harmless impacts for worlds recorded before hazards were introduced", () => {
  const e = hazardField("legacy-fall");
  delete e.state.manifest.hazards;
  e.world.topography = (x) => ({ height: x <= 0 ? 5 : 0, surface: "grass" });
  e.execute({ type: "move", dx: 1, dy: 0 });
  expect(e.state.player.health).toBe(100);
});

const ford = (x: number): TopographyCell => x < 1 || x > 2
  ? { height: 0, surface: "grass" }
  : {
    height: 0,
    surface: "water",
    waterVisual: { kind: "river", distance: -1.9, gradient: [0, 0], flow: [0, 1], ecology: "temperate-woodland", shoreWidth: 1, frozenMargin: false },
  };

it("offers a ford choice before moving and resolves the crossing using effective endurance", () => {
  const e = hazardField("ford");
  const p = e.state.player;
  e.world.topography = ford;
  p.stats = { ...e.stats(), endurance: 45 };
  p.canSwim = false;
  p.skills = {};
  const rng = e.rng.bind(e);
  vi.spyOn(e, "rng").mockImplementation((purpose) => purpose === "card:river-ford" ? 0.55 : rng(purpose));
  const move = { type: "move", dx: 1, dy: 0 } as const;
  const cross = { type: "choose", card: "river-ford", choice: 0 } as const;
  const retreat = { ...cross, choice: 1 };
  let serial = 0;
  const act = (command: PlayerCommand) =>
    e.act({ actionId: `ford-${serial++}`, expectedRevision: e.state.revision, command });
  p.fatigue = 10;
  expect(act(move).status).toBe("completed");
  expect(p.pos.x).toBe(0);
  expect(e.cards[0].choose?.choices[0].odds).toBeCloseTo(0.6);
  expect(act(move).status).toBe("rejected");
  expect(act(retreat).status).toBe("completed");
  expect(p.pos.x).toBe(0);
  expect(p.health).toBe(100);

  p.fatigue = 90;
  expect(act({ ...move, traverse: true }).status).toBe("completed");
  expect(e.cards[0].choose?.choices[0].odds).toBeLessThan(0.55);
  expect(act(cross).status).toBe("completed");
  expect(p.pos.x).toBe(1);
  expect(p.health).toBe(80);
  expect(p.injury?.name).toBe("a bruised knee");
  expect(act(move).status).toBe("completed");
  expect(e.state.encounter).toBeUndefined();
  expect(p.pos.x).toBe(2);
  expect(p.health).toBe(80);

  expect(act(move).status).toBe("completed");
  p.fatigue = 10;
  p.stats.endurance = 75;
  expect(act({ ...move, dx: -1 }).status).toBe("completed");
  expect(act(cross).status).toBe("completed");
  expect(p.pos.x).toBe(2);
  expect(p.health).toBe(80);
});

it("does not interrupt a bridge or a world with the original hazard rules", () => {
  for (const bridge of [true, false]) {
    const e = hazardField(`ford-bridge-${bridge}`);
    if (!bridge) e.state.manifest.hazards = 1;
    e.world.topography = (x) => {
      const cell = ford(x);
      return bridge && x === 1 ? { ...cell, bridge: true } : cell;
    };
    e.execute({ type: "move", dx: 1, dy: 0 });
    expect(e.state.encounter).toBeUndefined();
    expect(e.state.player.pos.x).toBe(1);
    expect(e.state.player.health).toBe(100);
  }
});

it("in rain, people in the street wait under eaves and trees, one to a cell", () => {
  const e = createSession("roman", "shelter");
  const noon = Math.floor(e.state.clock / 86400) * 86400 + 11 * 3600;
  e.advance(noon - e.state.clock);
  e.state.manifest.sky = skyFor("shelter", "temperate", "spring", "storm", noon - 7 * 3600);
  const raining = () => weatherAt(skySeed(e.state.manifest), "temperate", "spring", e.state.clock).rain;
  while (raining() < 0.75) e.advance(600);
  const p = e.state.player.pos;
  const near = (q: { x: number; y: number }) => Math.hypot(q.x - p.x, q.y - p.y);
  const hall = e.world.places.filter((pl) => near(pl) < 40).sort((a, b) => b.w - a.w)[0];
  // Caught in the open, a few cells out from the widest front in town.
  const caught = e.state.actors.filter((a) => a.kind === "human" && a.id !== "player" && near(a.home) < 60).slice(0, 8);
  caught.forEach((a, i) => {
    a.pos = { x: hall.x + (i % hall.w), y: hall.y + hall.h + 5 + Math.floor(i / hall.w), space: "outside" };
    a.home = { x: hall.x + 45, y: hall.y, space: "outside" };
    delete a.errand;
    a.offRoutine = false;
  });
  (e as unknown as { runIndoors(clock: number): void }).runIndoors(e.state.clock);
  e.advance(590);
  const waiting = caught.filter((a) => a.errand?.why === "shelter" && a.errand.pose);
  expect(waiting.length).toBeGreaterThan(1);
  expect(new Set(waiting.map((a) => `${a.errand!.to.x},${a.errand!.to.y}`)).size).toBe(waiting.length);
  for (const a of waiting) {
    const { x, y } = a.errand!.to;
    expect(a.errand!.label).toMatch(/^Sheltering under (the eaves|a tree) from the rain$/);
    if (a.errand!.label.includes("eaves")) expect(e.world.places.some((pl) => y === pl.y + pl.h && x >= pl.x && x < pl.x + pl.w)).toBe(true);
    expect([a.pos.x, a.pos.y]).toEqual([x, y]);
  }
  // Nobody steps out and back while it lasts.
  e.advance(1200);
  if (raining()) for (const a of waiting) expect(a.errand?.why).toBe("shelter");
});

it("the curious and idle wander out of town for a look and come back; the dutiful never do", () => {
  const e = createSession("roman", "wander");
  const noon = Math.floor(e.state.clock / 86400) * 86400 + 11 * 3600;
  e.advance(noon - e.state.clock);
  e.state.manifest.sky = skyFor("wander", "temperate", "spring", "clear", noon);
  const p = e.state.player.pos;
  const folk = e.state.actors.filter((a) => a.kind === "human" && a.pos.space === "outside" && Math.hypot(a.pos.x - p.x, a.pos.y - p.y) < 30);
  const set = (openness: number, conscientiousness: number) => folk.forEach((a) => {
    a.stats = { ...rollStats("wander", a), openness, conscientiousness };
    delete a.errand;
    a.offRoutine = false;
  });
  const wanderOff = (clock: number) => (e as unknown as { wanderOff(clock: number): void }).wanderOff(clock);
  const gone = () => folk.find((a) => a.errand?.why === "wander");
  set(15, 90);
  for (let h = 0; h < 200; h++) wanderOff(noon + h * 86400);
  expect(gone()).toBeUndefined();
  set(90, 10);
  for (let h = 0; h < 40 && !gone(); h++) wanderOff(noon + h * 86400);
  const a = gone()!;
  expect(a).toBeDefined();
  const { to, label } = a.errand!;
  expect(label).toMatch(/^Gone (to look at the water|up to look at the view|for a walk out of town)$/);
  expect(Math.hypot(to.x - a.pos.x, to.y - a.pos.y)).toBeGreaterThan(20);
  expect(e.world.places.some((pl) => to.x >= pl.x && to.x < pl.x + pl.w && to.y >= pl.y && to.y < pl.y + pl.h)).toBe(false);
  // Only two are ever out at once.
  for (let h = 40; h < 200; h++) wanderOff(noon + h * 86400);
  expect(folk.filter((b) => b.errand?.why === "wander").length).toBeLessThanOrEqual(2);
  const far = () => Math.hypot(to.x - a.pos.x, to.y - a.pos.y), before = far();
  a.errand!.until = e.state.clock + 600;
  e.advance(590);
  expect(far()).toBeLessThan(before);
  e.advance(20);
  expect(a.errand).toBeUndefined();
});

it("two people passing in the street stop to talk and pass on what they have heard, unless their houses are at odds", () => {
  const e = createSession("roman", "chat");
  const noon = Math.floor(e.state.clock / 86400) * 86400 + 11 * 3600;
  e.advance(noon - e.state.clock);
  e.state.manifest.sky = skyFor("chat", "temperate", "spring", "clear", noon);
  const p = e.state.player.pos;
  const [a, b] = e.state.actors.filter((x) => x.kind === "human" && x.id !== "player" && Math.hypot(x.home.x - p.x, x.home.y - p.y) < 60);
  a.householdId = "chat-a";
  b.householdId = "chat-b";
  const stopToChat = (clock: number) => (e as unknown as { stopToChat(clock: number): void }).stopToChat(clock);
  const meet = (clock: number) => {
    for (const x of [a, b]) {
      x.stats = { ...rollStats("chat", x), extraversion: 90, agreeableness: 20 };
      delete x.errand;
      x.offRoutine = false;
    }
    a.pos = { x: p.x + 3, y: p.y + 6, space: "outside" };
    b.pos = { x: p.x + 5, y: p.y + 6, space: "outside" };
    stopToChat(clock);
    a.pos = { x: p.x + 4, y: p.y + 6, space: "outside" };
    stopToChat(clock + 30);
  };
  a.word = [{ act: "sold short weight", tone: -4, at: noon, hops: 1 }];
  delete b.word;
  const pair = `${a.householdId}>${b.householdId}`;
  e.state.houseRegard = { ...e.state.houseRegard, [pair]: -4 };
  for (let i = 0; i < 60; i++) meet(noon + i * 600);
  expect(a.errand).toBeUndefined();
  e.state.houseRegard[pair] = 2;
  for (let i = 0; i < 60 && !a.errand; i++) meet(noon + i * 600);
  expect(a.errand).toMatchObject({ why: "chat", chase: b.id, label: `Talking with ${b.name}` });
  expect(b.errand).toMatchObject({ why: "chat", chase: a.id });
  expect((b as { word?: { act: string; from?: string }[] }).word?.some((w) => w.act === "sold short weight" && w.from === a.id)).toBe(true);
  // Left alone, the other gives it up.
  delete b.errand;
  stopToChat(e.state.clock);
  expect(a.errand!.until).toBeLessThanOrEqual(e.state.clock);
});
