import { expect, it, vi } from "vitest";
import { setImmediate as flush } from "node:timers/promises";
import { LifeBook, type LifeStore } from "../src/runtime/lives";
import { TimeTravel } from "../src/core/time/travel";
import type { Actor } from "../src/core/types";
import { Engine } from "../src/core/engine";
import { createSession, Runtime } from "../src/runtime/session";
import { stageEntranceSurvey } from "../src/runtime/terrain-worker-owner";
import type { SettlementWorld } from "../src/world/v3/generate";
import { MapTravel, journeyPlan } from "../src/runtime/map-travel";
import * as device from "../src/runtime/device";
import { settingFor } from "../src/content/geography/resolve";
import { places } from "../src/content/geography/places";
import type { MapExit } from "../src/world/travel/network";
import type { MapEntrance } from "../src/world/travel/entrances";
import { worldFacts } from "../src/narrator/prompt";
import { outlookOf } from "../src/core/outlook";
import { standingOf } from "../src/core/standing";
import { beliefOf, beliefsFor } from "../src/content/beliefs";
import { householdLine } from "../src/core/persona";
import { infect, diseaseState } from "../src/core/health";
const a = "place:london",
  b = "place:oxford",
  edge = a + "~" + b;
function fixture() {
  const base = createSession(
    "roman",
    "map-travel-test",
    { content: 2 },
  );
  const make = (id: string, reachable = true) => {
    const side = id === a ? -192 : 191;
    const entry: MapEntrance = {
      id: edge,
      to: id === a ? b : a,
      mode: "land",
      bearing: id === a ? "W" : "E",
      shore: false,
      walkable: true,
      point: reachable ? { x: side, y: 0 } : undefined,
      path: [3, 2, 1, 0].map((n) => ({ x: side + (id === a ? n : -n), y: 0 })),
    };
    const setting = {
      ...settingFor(places.find((p) => p.id === "london")!),
      playableMap: { id, size: 384 as const, exits: [] },
    };
    const world = {
      ...base.world,
      pack: { ...base.world.pack, setting },
      spawn: { x: 0, y: 0, space: "outside" },
      entrances: () => [entry],
      ...(reachable ? {} : { blocked: () => true }),
    };
    const snapshot = base.snapshot();
    snapshot.manifest.setting = setting;
    snapshot.player.pos = { x: 0, y: 0, space: "outside" };
    return new Engine(world, base.items, snapshot);
  };
  const exits = (id: string): MapExit[] => [
    {
      id: edge,
      from: id,
      to: id === a ? b : a,
      name: "Neighbor",
      bearing: id === a ? "W" : "E",
      mode: "land",
      km: 80,
    },
  ];
  const runtime = new Runtime(make(a), { cacheTerrain: false });
  return { make, exits, runtime };
}
it("allows local steps and prioritizes an unfinished crossing when the player reaches it", () => {
  const { runtime, exits, make } = fixture(), world = runtime.engine.world as SettlementWorld;
  const [west] = world.entrances(), routes: MapEntrance[] = [];
  world.entrances = () => routes;
  world.pack.setting!.playableMap!.exits = exits(a);
  const port = { postMessage: vi.fn(), close: vi.fn(), onmessage: (_e: { data: MapEntrance }) => {} };
  stageEntranceSurvey(world, routes, port as unknown as MessagePort);
  const journey = new MapTravel(runtime, a, 1300, async id => make(id), exits);
  try {
    expect(journey.intercept({ type: "move", dx: -1, dy: 0 })).toBe(false);
    runtime.engine.state.player.pos.x = -192;
    expect(journey.borderHint()).toMatch(/Finding the crossing/);
    expect(journey.intercept({ type: "move", dx: -1, dy: 0 })).toBe(true);
    expect(port.postMessage).toHaveBeenCalledWith("W");
    port.onmessage({ data: west });
    expect(journey.entrances).toEqual([west]);
    expect(journey.borderHint()).toContain("Continue west");
  } finally { runtime.dispose(); }
});

it("preserves the traveler, carried objects and changed maps across a return visit", async () => {
  const { make, exits, runtime } = fixture();
  const journey = new MapTravel(
    runtime,
    a,
    1300,
    async (id) => {
      const next = make(id);
      if (id === b) {
        next.state.manifest.seed = "foreign-map";
        next.world.pack.setting = settingFor(places.find((p) => p.id === "beijing")!, 1300);
        next.world.pack.concern = "A messenger's day in Beijing.";
        next.state.actors = next.state.actors.map((a) => ({ ...a, name: `Foreign ${a.name}` }));
        next.state.households = [{ id: "foreign-family", members: ["player"], home: next.state.player.home, storeId: "foreign-store" }];
        next.state.player.householdId = "foreign-family";
      }
      return next;
    },
    exits,
    () => [],
  );
  const source = runtime.engine;
  source.state.actors[0].trust = 79;
  const carried = source.state.objects[0];
  const originalId = carried.id;
  carried.carriedBy = "player";
  source.state.player.held = originalId;
  source.state.player.health = 63;
  source.state.player.hungerDebt = 3600;
  source.state.player.encounterAfter = source.state.clock + 86400;
  source.state.ailments = [infect(source.state, "cough", source.state.player, source.world.pack.setting, source.state.clock, "home contact", "air")];
  source.state.player.immune = { flux: source.state.clock + 86400 };
  source.state.player.preparedFoodUntil = source.state.clock + 86400;
  diseaseState(source.state).exposures.push({ who: "player", disease: "flux", source: "home provisions", route: "provisions", dose: 0.1, hour: Math.floor(source.state.clock / 3600) });
  source.state.player.householdId = "home-family";
  source.state.player.origin = { revision: 1, profile: "test", community: "local", livelihood: "weaver", notes: [] };
  source.state.player.relations = [{ other: source.state.actors[0].id, kind: "partner" }];
  source.state.households = [{ id: "home-family", members: ["player", source.state.actors[0].id], home: source.state.player.home, storeId: "home-store" }];
  const personal = (engine: Engine) => {
    const { seed, setting } = engine.state.manifest;
    const player = engine.state.player;
    return {
      facts: worldFacts(engine).split("\nPLAYER\n")[1].split("\nItem catalog ids:")[0],
      outlook: outlookOf(seed, player, setting!),
      belief: beliefOf(seed, player, beliefsFor(engine.world.pack.setting!)),
      standing: standingOf(seed, player),
      household: player.householdId,
    };
  };
  const original = personal(source);
  const playerName = source.state.player.name;
  const home = source.state.player.home;
  await journey.cross(journey.entrances[0]);
  expect(journey.id).toBe(b);
  expect(runtime.engine.state.player.identity?.holdings).toMatchObject({ map: a, home: { x: home.x, y: home.y } });
  expect(runtime.engine.state.player.name).toBe(playerName);
  expect(runtime.engine.state.player.health).toBe(63);
  expect(runtime.engine.state.ailments?.filter((a) => a.who === "player")).toEqual(source.state.ailments);
  expect(runtime.engine.state.player.hungerDebt).toBe(3600);
  expect(runtime.engine.state.manifest.disease).toBe(1);
  expect(runtime.engine.state.player.immune).toEqual(source.state.player.immune);
  expect(runtime.engine.state.player.preparedFoodUntil).toBe(source.state.player.preparedFoodUntil);
  expect(runtime.engine.state.disease?.exposures.filter((e) => e.who === "player")).toEqual(source.state.disease?.exposures);
  runtime.engine.state.ailments![0].tended = true;
  expect(runtime.engine.state.player.held).toMatch(/^traveler:/);
  expect(personal(runtime.engine)).toEqual(original);
  expect(runtime.engine.state.households?.find((h) => h.id === "foreign-family")?.members).not.toContain("player");
  runtime.engine.state.player.health = 61;
  await journey.cross(journey.entrances[0]);
  expect(journey.id).toBe(a);
  expect(runtime.engine.state.actors[0].trust).toBe(79);
  expect(runtime.engine.state.player.health).toBe(61);
  expect(runtime.engine.state.ailments?.find((a) => a.who === "player")?.tended).toBe(true);
  expect(runtime.engine.state.disease?.exposures.filter((e) => e.who === "player")).toHaveLength(1);
  expect(runtime.engine.state.disease?.events.filter((e) => e.kind === "infection" && e.who === "player")).toHaveLength(1);
  expect(personal(runtime.engine)).toEqual(original);
  expect(
    runtime.engine.state.objects.filter((o) => o.carriedBy === "player"),
  ).toHaveLength(1);
  expect(runtime.engine.state.objects.some((o) => o.id === originalId)).toBe(
    false,
  );
  expect(journey.visited.size).toBe(1);
  runtime.engine.state.households![0].members = ["player"];
  runtime.engine.state.actors = [];
  expect(householdLine(runtime.engine.state)).toBe("Household of 1.");
  runtime.dispose();
});
it("leaves the source untouched when the paired entrance is unreachable", async () => {
  const { make, exits, runtime } = fixture();
  const journey = new MapTravel(
    runtime,
    a,
    1300,
    async (id) => make(id, false),
    exits,
    () => [],
  );
  const engine = runtime.engine;
  await journey.cross(journey.entrances[0]);
  expect(runtime.engine).toBe(engine);
  expect(journey.id).toBe(a);
  expect(journey.visited.size).toBe(0);
  expect(journey.busy).toBe(false);
  expect(runtime.notice).toContain("no reachable paired entrance");
  runtime.dispose();
});
it("intercepts an outward step and guards the paired entrance after arrival", async () => {
  const { make, exits, runtime } = fixture();
  delete runtime.engine.state.manifest.disease;
  const journey = new MapTravel(
    runtime,
    a,
    1300,
    async (id) => make(id),
    exits,
    () => [],
  );
  runtime.engine.state.player.pos = { x: -192, y: 0, space: "outside" };
  expect(journey.intercept({ type: "move", dx: -1, dy: 0 })).toBe(true);
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(journey.id).toBe(b);
  expect(runtime.engine.state.manifest.disease).toBeUndefined();
  expect(runtime.engine.state.ailments?.every((a) => !a.infection)).toBe(true);
  runtime.engine.state.player.pos = { x: 191, y: 0, space: "outside" };
  expect(journey.intercept({ type: "move", dx: 1, dy: 0 })).toBe(true);
  expect(runtime.notice).toContain("Step away");
  runtime.dispose();
});
it("shares nearby preparation with crossing and cancels pending work on disposal", async () => {
  const { make, exits, runtime } = fixture();
  let calls = 0;
  const journey = new MapTravel(
    runtime,
    a,
    1300,
    async (id) => {
      calls++;
      return make(id);
    },
    exits,
    () => [],
  );
  runtime.engine.state.player.pos = { x: -190, y: 0, space: "outside" };
  journey.observe();
  journey.observe();
  await journey.cross(journey.entrances[0]);
  expect(calls).toBe(1);
  expect(journey.status().prepared).toBeUndefined();
  runtime.dispose();
  const second = fixture();
  let signal: AbortSignal | undefined;
  const pending = new MapTravel(
    second.runtime,
    a,
    1300,
    (_id, _year, abort) => {
      signal = abort;
      return new Promise<Engine>((_resolve, reject) =>
        abort?.addEventListener("abort", () => reject(Error("cancelled")), {
          once: true,
        }),
      );
    },
    second.exits,
    () => [],
  );
  second.runtime.engine.state.player.pos = { x: -190, y: 0, space: "outside" };
  pending.observe();
  second.runtime.dispose();
  expect(signal?.aborted).toBe(true);
  await Promise.resolve();
});
it("crosses a land border away from the original entrance marker", async () => {
  const { make, exits, runtime } = fixture();
  const prepared = make(b);
  let calls = 0;
  const journey = new MapTravel(
    runtime,
    a,
    1300,
    async () => { calls++; return prepared; },
    exits,
    () => [],
  );
  runtime.engine.state.player.direction = 3;
  runtime.engine.state.player.pos = { x: -136, y: 100, space: "outside" };
  journey.observe();
  await Promise.resolve();
  expect(journey.landing()?.point).toEqual({ x: 190, y: 100 });
  expect(journey.landing()?.world).toBe(prepared.world);
  runtime.engine.state.player.pos = { x: -192, y: 100, space: "outside" };
  expect(journey.intercept({ type: "move", dx: -1, dy: 0 })).toBe(true);
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(journey.id).toBe(b);
  // The far side of the same line of ground, not the entrance marker.
  expect(runtime.engine.state.player.pos).toMatchObject({ x: 190, y: 100 });
  expect(calls).toBe(1);
  runtime.dispose();
});

it("can prefetch an exit again after turning toward a different border", async () => {
  const { exits, runtime } = fixture();
  const [west] = (runtime.engine.world as { entrances?: () => MapEntrance[] }).entrances!();
  const north = { ...west, id: "north", to: "north-map", bearing: "N", point: { x: 0, y: -192 } };
  Object.assign(runtime.engine.world, { entrances: () => [west, north] });
  const calls: string[] = [];
  const journey = new MapTravel(runtime, a, 1300, (id, _year, signal) => {
    calls.push(id);
    return new Promise((_resolve, reject) => signal!.addEventListener("abort", () => reject(signal!.reason)));
  }, exits);
  const player = runtime.engine.state.player;
  player.pos = { x: -160, y: -160, space: "outside" };
  player.direction = 3;
  journey.observe();
  player.direction = 0;
  journey.observe();
  await new Promise((resolve) => setTimeout(resolve, 0));
  player.direction = 3;
  journey.observe();
  expect(calls).toEqual([b, north.to, b]);
  runtime.dispose();
});
it("prepares the destination and predicts the landing from a route to a border", async () => {
  const { make, exits, runtime } = fixture();
  const requests: string[] = [];
  const journey = new MapTravel(runtime, a, 1300, async (id) => {
    requests.push(id);
    return make(id);
  }, exits);
  runtime.route = [{ x: -15, y: 75 }];
  journey.observe();
  expect(requests).toEqual([]);
  runtime.route = [{ x: -1, y: 0 }, { x: -192, y: 75 }];
  journey.observe();
  journey.observe();
  expect(requests).toEqual([b]);
  await Promise.resolve();
  expect(journey.landing()?.point).toEqual({ x: 190, y: 75 });
  runtime.dispose();
});
it("prices a long journey in days, overland where it can and by sea where it must", () => {
  const isfahan = journeyPlan({ lon: 28.97, lat: 41.0 }, { lon: 51.67, lat: 32.65 });
  // Two to three months by caravan, as the road went.
  expect(isfahan.days).toBeGreaterThan(40);
  expect(isfahan.days).toBeLessThan(120);
  const cebu = journeyPlan({ lon: 120.98, lat: 14.6 }, { lon: 123.9, lat: 10.3 });
  expect(cebu.sea).toBeGreaterThan(cebu.land);
});

it("follows one resident across the paired entrance, picking on the far map and delivering the same food at home", async () => {
  const {make,exits,runtime}=fixture();
  const home=runtime.engine, away=make(b), worker=home.state.actors.find(a=>a.kind==="human")!;
  worker.id="food-worker";worker.pos={x:-189,y:0,space:"outside"};worker.home={...worker.pos};
  worker.householdId="food-family";worker.origin={revision:1,profile:"test",community:"local",livelihood:"gatherer",notes:[]};
  home.world.pack.setting!.characterRevision=1;
  home.state.households=[{id:"food-family",members:[worker.id],home:worker.home,storeId:"food-store"}];
  const store={id:"food-store",name:"Household basket",kind:"container" as const,pos:{...worker.home},sprite:"basket",inventory:{fruit:0}};
  const patch={id:"next-food",name:"Wild fruit tree",kind:"tree" as const,pos:{x:184,y:0,space:"outside"},sprite:"ecology-fruit-tree",
    inventory:{fruit:6},resource:{item:"fruit",capacity:6,regrowSeconds:86400,seasons:["spring","summer","autumn","winter"],readyAt:0}};
  home.state.objects.push(store);away.state.objects.push(patch);
  home.world.blocked=away.world.blocked=()=>false;
  const travel=new MapTravel(runtime,a,1300,async()=>away,exits,()=>[]);
  travel.observe();await Promise.resolve();await Promise.resolve();await Promise.resolve();
  travel.observe();
  expect(home.world.outing?.actor).toBe(worker.id);
  const there=away.world.outing!.route, pause=there.segments.find(s=>s.activity==="gather")!;
  home.state.clock=Math.ceil((there.start+pause.from+5)*60/12)*12-12;
  home.advance(12);
  expect(home.state.actors.some(a=>a.id===worker.id)).toBe(false);
  expect(worker.basket?.count).toBe(1);
  expect(Math.hypot(worker.pos.x-patch.pos.x,worker.pos.y-patch.pos.y)).toBeLessThanOrEqual(1.5);
  await travel.cross(travel.entrances[0]);
  expect(runtime.engine.state.actors.find(a=>a.id===worker.id)?.name).toBe(worker.name);
  const back=home.world.outing!.route, unload=back.segments.find(s=>s.activity==="haul")!;
  runtime.engine.state.clock=(back.start+unload.from-0.1)*60;
  away.world.outing!.tick(runtime.engine.state.clock);
  expect(worker.basket).toEqual({item:"fruit",count:6});
  await travel.cross(travel.entrances[0]);
  expect(runtime.engine.state.actors.filter(a=>a.id===worker.id)).toHaveLength(1);
  runtime.engine.state.clock=(back.start+unload.from+1)*60;
  home.world.outing!.tick(runtime.engine.state.clock);
  expect(runtime.engine.state.objects.find(o=>o.id===store.id)?.inventory.fruit).toBe(6);
  expect(patch.inventory.fruit).toBe(0);
  expect(runtime.engine.state.actors.find(a=>a.id===worker.id)?.basket).toBeUndefined();
  runtime.dispose();
});

it("does not prefetch neighbouring maps in the background on phones, but still crosses on demand", async () => {
  const spy = vi.spyOn(device, "smallMemoryDevice").mockReturnValue(true);
  const { make, exits, runtime } = fixture();
  const home = runtime.engine, away = make(b);
  try {
    home.state.clock = 8 * 3600;
    home.state.player.pos = { x: -180, y: 0, space: "outside" };
    const worker = home.state.actors.find((x) => x.kind === "human")!;
    worker.householdId = "food-family";
    worker.origin = { revision: 1, profile: "test", community: "local", livelihood: "gatherer", notes: [] };
    home.world.pack.setting!.characterRevision = 1;
    let prepares = 0;
    const travel = new MapTravel(runtime, a, 1300, async () => {
      prepares++;
      return away;
    }, exits, () => []);
    travel.observe();
    await Promise.resolve();
    expect(prepares).toBe(0);
    expect(travel.status().prepared).toBeUndefined();
    expect(travel.status().preparing).toBeUndefined();
    await travel.cross(travel.entrances[0]);
    expect(prepares).toBe(1);
    expect(travel.id).toBe(b);
  } finally {
    spy.mockRestore();
    runtime.dispose();
  }
});

function remoteStory(tag: string, sources: { title: string; url: string }[] = []) {
  const sentence = `${tag} kept a ledger by the river gate and remembered the winter dye vat that broke before dawn.`;
  const words = Array.from({ length: 340 }, (_, i) => (i % 17 === 0 ? tag : "craft")).join(" ");
  return { paragraphs: [`${sentence} ${words}.`, `Later seasons tested ${tag} along the market road.`], sources, local: false };
}

function makeMemoryStore() {
  const rows = new Map<string, any>();
  const store: LifeStore = {
    get: async (k) => rows.get(k),
    claim: async (c) => {
      const hit = rows.get(c.key);
      if (hit) return { won: false, entry: hit };
      rows.set(c.key, c);
      return { won: true, entry: c };
    },
    settle: async (k, story, base) => {
      const hit = rows.get(k);
      if (hit?.story) return hit;
      const done = { ...(hit ?? base), story, requestId: undefined, deadline: undefined };
      rows.set(k, done);
      return done;
    },
    list: async (pt) => [...rows.values()].filter((r) => r.playthrough === pt),
    putIfUnsettled: async (entries) => {
      for (const e of entries) if (!rows.get(e.key)?.story) rows.set(e.key, e);
    },
  };
  return { rows, store };
}

function makeFakeLocks() {
  const held = new Map<string, { release: () => void; waiters: (() => void)[] }>();
  const request = async <T>(name: string, a: any, b?: any): Promise<T> => {
    const opts = typeof a === "function" ? {} : a;
    const cb: (lock: { name: string } | null) => Promise<T> = typeof a === "function" ? a : b;
    if (held.has(name)) {
      if (opts.ifAvailable) return cb(null);
      await new Promise<void>((res) => held.get(name)!.waiters.push(res));
    }
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      const cur = held.get(name);
      held.delete(name);
      cur?.waiters.shift()?.();
    };
    held.set(name, { release, waiters: [] });
    try { return await cb({ name }); } finally { release(); }
  };
  return {
    locks: { request } as unknown as LockManager,
    forceReleaseAll: () => { for (const v of [...held.values()]) v.release(); },
  };
}

it("keeps Runtime.lives side-effect free before start and local-only for offline starts", async () => {
  const { runtime } = fixture();
  const fetchSpy = vi.fn(async () => new Response("{}", { status: 503 }));
  runtime.modelFetch = fetchSpy;
  try {
    expect(runtime.lives).toBeInstanceOf(LifeBook);
    expect(fetchSpy).not.toHaveBeenCalled();
    const npc = runtime.engine.state.actors.find((a) => a.kind === "human")!;
    const before = runtime.lives.meet(npc);
    expect(before.story?.local).toBe(true);
    expect(runtime.lives.recall(npc)).toContain(npc.name);
    expect(fetchSpy).not.toHaveBeenCalled();
    const stop = runtime.lives.start(false);
    await flush();
    expect(fetchSpy).not.toHaveBeenCalled();
    stop();
  } finally { runtime.dispose(); }
});

it("meets crowds beyond the UI cap, enforces max 2 concurrent, prioritizes selected, and is StrictMode safe", async () => {
  const { runtime } = fixture();
  const p = runtime.engine.state.player.pos;
  const base = runtime.engine.state.actors.find((a) => a.kind === "human")!;
  const crowd: Actor[] = Array.from({ length: 10 }, (_, i) => ({
    ...structuredClone(base),
    id: `crowd-${i}`,
    name: `Person ${i}`,
    pos: { x: p.x + 1 + (i % 3), y: p.y + Math.floor(i / 3), space: "outside" },
    dead: i === 9 ? "fever" : undefined,
  }));
  const sheep: Actor = { ...structuredClone(base), id: "sheep-1", name: "Woolly", kind: "sheep", pos: { x: p.x + 1, y: p.y, space: "outside" } };
  runtime.engine.state.actors = [...crowd, sheep];
  runtime.emit();

  let active = 0, peak = 0;
  const order: string[] = [];
  const resolvers: (() => void)[] = [];
  runtime.modelFetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body ?? "{}"));
    order.push(body.outline.name);
    active++; peak = Math.max(peak, active);
    await new Promise<void>((r) => resolvers.push(r));
    active--;
    return new Response(JSON.stringify(remoteStory(body.outline.name)), { status: 200 });
  };
  let notifications = 0;
  const { subscribe } = runtime.lives;
  const unsub = subscribe(() => notifications++);
  try {
    // React StrictMode double-mount on the same runtime.
    const stop1 = runtime.lives.start(true);
    stop1();
    const stop2 = runtime.lives.start(true);
    await flush();
    expect(peak).toBe(2);
    expect(order).toHaveLength(2);
    // All 9 living humans met (past the 8-person UI cap), never dead or animals.
    for (let i = 0; i < 9; i++) expect(runtime.lives.get(crowd[i])?.outline.name).toBe(`Person ${i}`);
    expect(runtime.lives.get(crowd[9])).toBeUndefined();
    expect(runtime.lives.get(sheep)).toBeUndefined();
    const initialRec = runtime.lives.get(crowd[0])!;
    expect(initialRec.story).toBeUndefined();
    // Selecting a queued NPC promotes them to the front.
    runtime.select(crowd[7].id);
    resolvers.shift()!();
    await flush();
    expect(order[2]).toBe("Person 7");
    const updatedRec = runtime.lives.get(crowd[0])!;
    expect(updatedRec).not.toBe(initialRec);
    expect(updatedRec.story?.local).toBe(false);
    expect(notifications).toBeGreaterThan(0);
    while (resolvers.length) { resolvers.shift()!(); await flush(); }
    stop2();
  } finally { unsub(); runtime.dispose(); }
});

it("falls back locally on 503, non-https source, or 30s timeout and drops late replies", async () => {
  vi.useFakeTimers();
  const { runtime } = fixture();
  const p = runtime.engine.state.player.pos;
  const base = runtime.engine.state.actors.find((a) => a.kind === "human")!;
  const actors: Actor[] = [0, 1, 2].map((i) => ({
    ...structuredClone(base),
    id: `npc-${i}`,
    name: `Villager ${i}`,
    pos: { x: p.x + 1 + i, y: p.y, space: "outside" },
  }));
  runtime.engine.state.actors = actors;
  runtime.emit();
  let releaseSlow!: () => void;
  runtime.modelFetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body ?? "{}"));
    if (body.outline.name === "Villager 0") return new Response("{}", { status: 503 });
    if (body.outline.name === "Villager 1") {
      return new Response(JSON.stringify(remoteStory("Villager 1", [{ title: "Bad", url: "http://example.com" }])), { status: 200 });
    }
    await new Promise<void>((r) => { releaseSlow = r; });
    return new Response(JSON.stringify(remoteStory("LateStory")), { status: 200 });
  };
  try {
    const stop = runtime.lives.start(true);
    await flush();
    expect(runtime.lives.get(actors[0])?.story?.local).toBe(true);
    expect(runtime.lives.get(actors[1])?.story?.local).toBe(true);
    expect(runtime.lives.get(actors[2])?.story).toBeUndefined();
    await vi.advanceTimersByTimeAsync(30_000);
    const settled = runtime.lives.get(actors[2])!;
    expect(settled.story?.local).toBe(true);
    releaseSlow();
    await flush();
    expect(runtime.lives.get(actors[2])).toBe(settled);
    stop();
  } finally { runtime.dispose(); vi.useRealTimers(); }
});

it("reconciles a pending export with a finished story and falls back locally on another device", async () => {
  const { runtime } = fixture();
  const npc = runtime.engine.state.actors.find(a => a.kind === "human")!;
  runtime.engine.state.actors = [];
  runtime.emit();
  const { store } = makeMemoryStore();
  const first = new LifeBook(runtime, store), second = new LifeBook(runtime, store);
  const portable = new LifeBook(runtime, makeMemoryStore().store);
  const fetch = vi.fn(async () => new Response(JSON.stringify(remoteStory("Summer"))));
  runtime.modelFetch = fetch;
  try {
    first.start(true);
    first.meet(npc);
    const pending = first.export();
    await flush();
    expect(first.get(npc)?.story?.local).toBe(false);
    second.restore(pending);
    second.start(true);
    portable.start(true);
    portable.restore(pending);
    await flush();
    expect(second.get(npc)?.story).toEqual(first.get(npc)?.story);
    expect(portable.get(npc)?.story?.local).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(1);
  } finally { first.dispose(); second.dispose(); portable.dispose(); runtime.dispose(); }
});

it("keeps both recovery requests inside the same two slots when another tab closes", async () => {
  const { locks, forceReleaseAll } = makeFakeLocks();
  vi.stubGlobal("navigator", { locks });
  const { runtime } = fixture();
  const npc = runtime.engine.state.actors.find(a => a.kind === "human")!;
  const crowd = Array.from({ length: 4 }, (_, i) => ({ ...npc, id: `waiting-${i}` }));
  runtime.engine.state.actors = [];
  runtime.emit();
  const { store } = makeMemoryStore();
  const first = new LifeBook(runtime, store), second = new LifeBook(runtime, store);
  const releases: (() => void)[] = [];
  runtime.modelFetch = async () => {
    await new Promise<void>(resolve => releases.push(resolve));
    return new Response(JSON.stringify(remoteStory("Summer")));
  };
  try {
    second.restore(first.export());
    first.start(true);
    for (const person of crowd.slice(0, 2)) first.meet(person);
    await flush();
    expect(releases).toHaveLength(2);
    second.start(true);
    for (const person of crowd) second.meet(person);
    await flush();
    first.dispose();
    forceReleaseAll();
    await flush();
    expect(releases).toHaveLength(4);
    for (const release of releases.splice(0)) release();
    await flush();
    expect(releases).toHaveLength(2);
  } finally {
    first.dispose(); second.dispose(); runtime.dispose();
    for (const release of releases) release();
    vi.unstubAllGlobals();
  }
});

it("enforces cross-tab single-writer, recovers lost-tab request UUID within deadline, and degrades on broken storage", async () => {
  const { locks, forceReleaseAll } = makeFakeLocks();
  vi.stubGlobal("navigator", { locks });
  const { store } = makeMemoryStore();
  const f1 = fixture(), f2 = fixture();
  const npc1 = f1.runtime.engine.state.actors.find((a) => a.kind === "human")!;
  const npc2 = f2.runtime.engine.state.actors.find((a) => a.kind === "human")!;
  f1.runtime.engine.state.actors = [npc1];
  f2.runtime.engine.state.actors = [npc2];
  npc1.pos = { ...f1.runtime.engine.state.player.pos, x: f1.runtime.engine.state.player.pos.x + 1 };
  npc2.pos = { ...f2.runtime.engine.state.player.pos, x: f2.runtime.engine.state.player.pos.x + 1 };
  f1.runtime.emit(); f2.runtime.emit();
  const book1 = new LifeBook(f1.runtime, store);
  const book2 = new LifeBook(f2.runtime, store);
  book2.restore(book1.export());

  const ids: string[] = [];
  let releaseFirst!: () => void;
  f1.runtime.modelFetch = async (_u, init) => {
    ids.push(JSON.parse(String(init?.body ?? "{}")).id);
    await new Promise<void>((r) => { releaseFirst = r; });
    return new Response(JSON.stringify(remoteStory("TabOne")), { status: 200 });
  };
  f2.runtime.modelFetch = async (_u, init) => {
    ids.push(JSON.parse(String(init?.body ?? "{}")).id);
    return new Response(JSON.stringify(remoteStory("Recovered")), { status: 200 });
  };
  try {
    const s1 = book1.start(true);
    await flush();
    const s2 = book2.start(true);
    await flush();
    // Single writer while tab 1 holds the lock.
    expect(ids).toHaveLength(1);
    // Simulate tab 1 dying mid-request before committing: lock releases, tab 2 reissues the exact same UUID.
    book1.dispose();
    forceReleaseAll();
    await flush();
    expect(ids).toHaveLength(2);
    expect(ids[1]).toBe(ids[0]);
    expect(book2.get(npc2)?.story?.paragraphs[0]).toContain("Recovered");
    releaseFirst();
    s1(); s2();

    // Missing/broken browser storage falls back to temporary memory records without crashing.
    vi.stubGlobal("window", {});
    vi.stubGlobal("document", {});
    const broken: LifeStore = {
      get: async () => { throw Error("blocked"); },
      claim: async () => { throw Error("blocked"); },
      settle: async () => { throw Error("blocked"); },
      list: async () => { throw Error("blocked"); },
      putIfUnsettled: async () => { throw Error("blocked"); },
    };
    const f3 = fixture();
    const npc3 = f3.runtime.engine.state.actors.find((a) => a.kind === "human")!;
    npc3.pos = { ...f3.runtime.engine.state.player.pos, x: f3.runtime.engine.state.player.pos.x + 1 };
    f3.runtime.emit();
    const book3 = new LifeBook(f3.runtime, broken);
    const s3 = book3.start(false);
    await flush();
    expect(book3.get(npc3)?.story?.local).toBe(true);
    expect(book3.get(npc3)?.temporary).toBe(true);
    s3(); book3.dispose(); f3.runtime.dispose();
  } finally {
    vi.unstubAllGlobals();
    book1.dispose(); book2.dispose();
    f1.runtime.dispose(); f2.runtime.dispose();
  }
});

it("preserves continuity across map travel, moved workers, save/restore, replacements, and time-travel timelines", async () => {
  const { make, exits, runtime } = fixture();
  const home = runtime.engine, away = make(b);
  const worker = home.state.actors.find((x) => x.kind === "human")!;
  worker.id = "food-worker";
  worker.pos = { x: -189, y: 0, space: "outside" };
  worker.home = { ...worker.pos };
  worker.householdId = "food-family";
  worker.origin = { revision: 1, profile: "test", community: "local", livelihood: "gatherer", notes: [] };
  home.world.pack.setting!.characterRevision = 1;
  home.state.households = [{ id: "food-family", members: [worker.id], home: worker.home, storeId: "food-store" }];
  home.state.objects.push({ id: "food-store", name: "Basket", kind: "container", pos: { ...worker.home }, sprite: "basket", inventory: { fruit: 0 } });
  away.state.objects.push({ id: "next-food", name: "Fruit tree", kind: "tree", pos: { x: 184, y: 0, space: "outside" }, sprite: "ecology-fruit-tree", inventory: { fruit: 6 }, resource: { item: "fruit", capacity: 6, regrowSeconds: 86400, seasons: ["spring", "summer", "autumn", "winter"], readyAt: 0 } });
  home.world.blocked = away.world.blocked = () => false;

  const travel = new MapTravel(runtime, a, 1300, async () => away, exits, () => []);
  const fetchSpy = vi.fn(async (_u: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? "{}"));
    return new Response(JSON.stringify(remoteStory(body.outline.name, [{ title: "Ref", url: "https://example.org/ref" }])), { status: 200 });
  });
  runtime.modelFetch = fetchSpy;

  try {
    const stop = runtime.lives.start(true);
    const homeRec = runtime.lives.meet(worker);
    await flush();
    const settledWorker = runtime.lives.get(worker)!;
    expect(settledWorker).not.toBe(homeRec);
    expect(settledWorker.story?.local).toBe(false);

    // Mutable pos, age, and name keep the exact same record.
    worker.age = (worker.age ?? 30) + 5;
    worker.name = "Renamed Gatherer";
    expect(runtime.lives.get(worker)).toBe(settledWorker);

    // Move worker to away map via gathering trip, cross over, verify exact same record.
    travel.observe(); await flush(); travel.observe();
    const there = away.world.outing!.route, pause = there.segments.find((s) => s.activity === "gather")!;
    home.state.clock = Math.ceil(((there.start + pause.from + 5) * 60) / 12) * 12 - 12;
    home.advance(12);
    await travel.cross(travel.entrances[0]);
    const awayWorker = runtime.engine.state.actors.find((x) => x.id === worker.id)!;
    expect(runtime.lives.get(awayWorker)).toBe(settledWorker);

    // Export while worker is on away map; identical new start is independent; restore preserves worker without redispatching.
    const saved = runtime.lives.export();
    const freshRuntime = fixture().runtime;
    expect(freshRuntime.lives.export().playthrough).not.toBe(saved.playthrough);
    freshRuntime.dispose();

    const awaySnap = runtime.engine.snapshot();
    const restoredAway = new Engine(away.world, away.items, awaySnap);
    // Inject an untrusted non-https record alongside valid exported data.
    const tampered = structuredClone(saved) as any;
    tampered.records["bad-key"] = {
      outline: settledWorker.outline,
      story: { ...remoteStory("Bad"), sources: [{ title: "Evil", url: "javascript:alert(1)" }] },
    };
    const callsBeforeRestore = fetchSpy.mock.calls.length;
    runtime.replace(restoredAway, false, false, tampered);
    await flush();
    expect(runtime.lives.get(restoredAway.state.actors.find((x) => x.id === worker.id)!)?.story?.paragraphs).toEqual(settledWorker.story?.paragraphs);
    expect(Object.keys(runtime.lives.export().records)).not.toContain("bad-key");
    // No dispatch for the restored worker on replace.
    expect(fetchSpy.mock.calls.filter((c) => JSON.parse(String(c[1]?.body ?? "{}")).outline.name === worker.name)).toHaveLength(0);
    expect(callsBeforeRestore).toBeGreaterThan(0);

    // Replacement with new origin on the same actor ID gets a distinct record.
    const replaced = restoredAway.state.actors.find((x) => x.id === worker.id)!;
    replaced.origin = { revision: 1, profile: "newcomer", community: "stranger", livelihood: "smith", notes: [] };
    expect(runtime.lives.get(replaced)).toBeUndefined();

    // New game without lives resets cleanly.
    runtime.replace(make(a), false, false);
    expect(runtime.lives.export().playthrough).not.toBe(saved.playthrough);

    // Time travel distinguishes eras while preserving origin era checkpoint and temporal save/restore.
    const ttBase = runtime.engine;
    const resident = ttBase.state.actors.find((x) => x.kind === "human")!;
    runtime.lives.meet(resident);
    await flush();
    const settledOrigin = runtime.lives.get(resident)!;
    const tt = new TimeTravel(ttBase);
    runtime.timeTravel = tt;
    const future = tt.prepare(tt.currentYear + 120, ttBase);
    tt.commit(future);
    runtime.replace(future.engine, false, true);
    const futureResident = future.engine.state.actors.find((x) => x.id === resident.id)!;
    expect(runtime.lives.get(futureResident)).toBeUndefined();
    runtime.lives.meet(futureResident);
    await flush();
    const settledFuture = runtime.lives.get(futureResident)!;
    expect(settledFuture.story?.local).toBe(false);
    const temporalExport = runtime.lives.export();
    expect(temporalExport.timeline).toContain("/t:");

    // Returning to the origin year checkpoint restores the original resident's record.
    const backOrigin = tt.prepare(ttBase.world.pack.setting!.year, future.engine);
    tt.commit(backOrigin);
    runtime.replace(backOrigin.engine, false, true);
    expect(runtime.lives.get(backOrigin.engine.state.actors.find((x) => x.id === resident.id)!)).toBe(settledOrigin);

    // Restoring the exported temporal save keeps the temporal timeline record even without world.temporal.
    const plainRestoredFuture = new Engine({ ...future.engine.world, temporal: undefined }, future.engine.items, future.engine.snapshot());
    runtime.replace(plainRestoredFuture, false, false, temporalExport);
    expect(runtime.lives.get(plainRestoredFuture.state.actors.find((x) => x.id === resident.id)!)?.story?.paragraphs).toEqual(settledFuture.story?.paragraphs);
    stop();
  } finally { runtime.dispose(); }
});

it("clears fabricated bonds on fresh travel maps while preserving saved bonds on return", async () => {
  const { make, exits, runtime } = fixture();
  const home = runtime.engine, away = make(b);
  const homeBeloved = home.state.actors.find((x) => x.kind === "human")!;
  const awayStranger = away.state.actors.find((x) => x.kind === "human")!;
  home.state.bonds = [{ kind: "beloved", with: homeBeloved.id, mutual: true }];
  away.state.bonds = [{ kind: "beloved", with: awayStranger.id, mutual: true }];
  home.world.blocked = away.world.blocked = () => false;
  const travel = new MapTravel(runtime, a, 1300, async (id) => (id === b ? away : home), exits, () => []);
  try {
    await travel.cross(travel.entrances[0]);
    expect(runtime.engine.state.bonds).toEqual([]);
    await travel.cross(travel.entrances[0]);
    expect(runtime.engine.state.bonds).toEqual([{ kind: "beloved", with: homeBeloved.id, mutual: true }]);
  } finally {
    runtime.dispose();
  }
});
