import { smallSession } from "./fixtures";
import { describe, expect, it, vi } from "vitest";
import { createSession, createSettingSession, Runtime } from "../src/runtime/session";
import { taskView } from "../src/ui/task-view";
import { doorApproach } from "../src/core/doors";
import { panelSetting } from "../scripts/review/panel";
import { Autopilot, parsePlan, personNamed, planOf } from "../src/runtime/autopilot";
import { resolveSetting } from "../src/content/geography/resolve";
import { planFrom, routeQuestion } from "../src/runtime/router";
import { jevRoute } from "../server/jev";
import type { Evaluation } from "../src/chronicle/jev";

const world = (place: string, year: number) => {
  const engine = createSettingSession(
    { ...panelSetting(place, year), season: "summer" },
    "autopilot",
  );
  engine.state.clock = Math.floor(engine.state.clock / 86400) * 86400 + 8 * 3600;
  return engine;
};
const drive = async (runtime: Runtime, text: string, ticks: number) => {
  await runtime.say(text);
  for (let n = 0; n < ticks && runtime.autopilot; n++) {
    // A player answers the work cards an errand stops for.
    const card = runtime.engine.cards.find((c) => c.choose)?.choose;
    if (card) runtime.command({ type: "choose", card: card.card, choice: card.choices.find((c) => !c.unavailable)!.index });
    runtime.engine.cards.length = 0;
    runtime.tick();
  }
  return runtime.engine.state.narration!.at(-1)!.text;
};

describe("named life aim steps", () => {
  function scene() {
    const e = createSession("roman", "aim-conversation");
    const r = new Runtime(e, { cacheTerrain: false });
    const s = e.state, p = s.player;
    const [other, person] = s.actors.filter(a => a.kind === "human");
    other.name = person.name;
    other.pos = { ...p.pos };
    person.pos = { ...p.pos, x: p.pos.x + 1 };
    person.trust = 1;
    const step = { type: "talk" as const, actor: person.id, text: `Speak with ${person.name}.`, done: false };
    s.lifeAim = { id: "kin", text: "Keep in touch.", subjects: [other.id, person.id], step };
    return { e, r, p, person, other, step };
  }

  it("finds the step recipient, not a namesake or the house, then waits for Talk", () => {
    const { e, r, p, person, step } = scene();
    const house = e.world.places[0];
    person.pos = { space: house.id, x: p.pos.x, y: p.pos.y };
    const view = taskView(r, { kind: "aim" })!;
    expect(view.where).toMatchObject({ actor: person.id, pos: house.entrance });
    expect(view.aimAction?.label).toBe(`Find ${person.name}`);
    let arrivals = 0;
    r.runAimAction(view.aimAction!, () => arrivals++);
    expect(r.autopilot?.plan).toMatchObject({ kind: "seek", actor: person.id });
    r.stop();
    r.runAimAction(view.aimAction!, () => arrivals++);
    person.pos = { ...p.pos };
    r.tick();
    expect(arrivals).toBe(1);
    expect(step.done).toBe(false);
    const talk = r.aimAction()!;
    expect(talk.label).toBe(`Talk to ${person.name}`);
    expect(r.beginDialogue(r.runAimAction(talk, () => {})!).result?.status).toBe("completed");
    expect(step.done).toBe(true);
    expect(r.aimAction()).toBeUndefined();
  });

  it("never substitutes a new action or person for a stale tap", () => {
    const { e, r, p, person, other, step } = scene();
    const talk = r.aimAction()!;
    person.pos.x += 10;
    expect(r.runAimAction(talk, () => {})).toBeUndefined();
    expect(r.autopilot).toBeUndefined();
    const find = r.aimAction()!;
    person.pos = { ...p.pos };
    expect(r.runAimAction(find, () => {})).toBeUndefined();
    expect(r.autopilot).toBeUndefined();
    person.trust = -1;
    expect(r.aimAction()?.hint).toContain("neutral");
    e.state.lifeAim!.step = { ...step, actor: other.id };
    expect(r.runAimAction(talk, () => {})).toBeUndefined();
    e.state.lifeAim!.step = { ...step, actor: "elsewhere" };
    expect(r.aimAction()?.verb).toBe("blocked");
    expect(taskView(r, { kind: "aim" })?.where).toBeUndefined();
    e.state.lifeAim!.step = { type: "work", text: "Work.", target: 1, progress: 0 };
    expect(r.aimAction()).toBeUndefined();
  });

  it("respects a closed door and never announces arrival outside it", () => {
    const { e, r, p, person, step } = scene();
    const place = e.world.places.find(b => b.access === "public")!;
    const door = e.doorOf(place.id)!;
    door.open = false;
    p.pos = { ...doorApproach(place), space: "outside" };
    person.pos = { x: 4, y: 4, space: place.id };
    e.state.clock = 22 * 3600;
    r.resumeAmbient();
    r.runAimAction(r.aimAction()!, () => { throw Error("Not inside"); });
    r.tick();
    expect(r.autopilot).toBeUndefined();
    expect(p.pos.space).toBe("outside");
    expect(door.open).toBe(false);
    expect(step.done).toBe(false);
    expect(r.notice).not.toBe("");
  });

  it("requires the requested item and a separate, targeted gift", () => {
    const { e, r, p, person, other } = scene();
    const step = { type: "give" as const, text: `Bring water to ${person.name}.`, actor: person.id, items: ["water"], done: false };
    e.state.lifeAim!.step = step;
    p.inventory.water = 0;
    p.heldItem = "bread";
    expect(r.aimAction()?.verb).toBe("blocked");
    expect(taskView(r, { kind: "aim" })?.facts[0].text).toBe(step.text);
    expect(r.beginDialogue(person.id).result?.status).toBe("completed");
    expect(step.done).toBe(false);
    person.pos = { ...p.pos };
    p.inventory.water = 1;
    const theirs = person.inventory.water ?? 0, wrong = other.inventory.water;
    const hold = r.aimAction()!;
    expect(hold.verb).toBe("hold");
    r.runAimAction(hold, () => {});
    expect(p.heldItem).toBe("water");
    expect(step.done).toBe(false);
    const give = r.aimAction()!;
    expect(give.verb).toBe("give");
    r.runAimAction(give, () => {});
    expect(p.heldItem).toBeUndefined();
    expect(person.inventory.water).toBe(theirs + 1);
    expect(other.inventory.water).toBe(wrong);
    expect(step.done).toBe(true);
  });

  it("knocks at a shut private home and never walks uninvited through an open one", () => {
    const { e, r, p, person } = scene();
    const home = e.world.places.find(b => b.access === "household" && b.owner === person.id)!;
    const door = e.doorOf(home.id)!;
    door.open = false;
    p.pos = { ...doorApproach(home), space: "outside" };
    person.pos = { x: 4, y: 4, space: home.id };
    e.state.clock = 10 * 3600;
    r.resumeAmbient();
    let arrivals = 0;
    r.runAimAction(r.aimAction()!, () => arrivals++);
    r.tick();
    expect(r.autopilot).toBeUndefined();
    expect(r.visit).toMatchObject({ phase: "ask", open: false });
    expect(door.open).toBe(false);
    expect(arrivals).toBe(0);
    r.visitChoice(r.visit!, "ask");
    expect(door.open).toBe(true);
    expect(e.doorAnswer).toBeUndefined();
    expect(person.pos.space).toBe("outside");
    expect(r.visit).toMatchObject({ phase: "reply", invited: true });
    expect(r.visit?.speaker?.id).toBe(person.id);
    expect(arrivals).toBe(0);
    expect(person.trust).toBe(1);
    r.visitChoice(r.visit!, "leave");
    expect(r.aimAction()).toMatchObject({ verb: "talk", person });

    // Refused knock stops cleanly instead of knocking forever.
    delete e.state.permissions[home.owner];
    door.open = false;
    person.trust = -1;
    person.pos = { x: 4, y: 4, space: home.id };
    p.pos = { ...doorApproach(home), space: "outside" };
    r.runAimAction(r.aimAction()!, () => { throw Error("Refused knock"); });
    r.tick();
    expect(r.autopilot).toBeUndefined();
    expect(r.visit?.phase).toBe("ask");
    r.visitChoice(r.visit!, "ask");
    expect(door.open).toBe(false);
    expect(r.visit?.invited).toBe(false);
    expect(p.pos.space).toBe("outside");
    r.visitChoice(r.visit!, "leave");

    // An open uninvited private door stops at the doorstep with the visit prompt without trespassing.
    door.open = true;
    person.trust = 1;
    r.runAimAction(r.aimAction()!, () => { throw Error("Uninvited entry"); });
    r.tick();
    expect(r.autopilot).toBeUndefined();
    expect(p.pos.space).toBe("outside");
    expect(person.trust).toBe(1);
    expect(r.visit).toMatchObject({ phase: "ask", open: true });
    r.visitChoice(r.visit!, "leave");

    // A non-seek errand also stops at an uninvited private doorstep instead of trespassing.
    r.setOff({ kind: "go", to: { x: 4, y: 4, space: home.id }, label: home.name });
    r.tick();
    expect(r.autopilot).toBeUndefined();
    expect(p.pos.space).toBe("outside");
    expect(r.visit).toMatchObject({ phase: "ask", open: true });
    r.visitChoice(r.visit!, "leave");

    // Mounted or perched callers stop with a dismount/climb-down notice rather than opening visit.
    p.riding = { id: "horse-1", name: "Horse", kind: "horse", gait: "walk", speed: 0 } as never;
    door.open = false;
    r.setOff({ kind: "go", to: { x: 4, y: 4, space: home.id }, label: home.name });
    r.tick();
    expect(r.autopilot).toBeUndefined();
    expect(r.visit).toBeUndefined();
    expect(r.notice).toBe("Dismount first.");
    delete p.riding;

    p.perch = { label: "the roof", x: p.pos.x, y: p.pos.y } as never;
    door.open = true;
    r.setOff({ kind: "go", to: { x: 4, y: 4, space: home.id }, label: home.name });
    r.tick();
    expect(r.autopilot).toBeUndefined();
    expect(r.visit).toBeUndefined();
    expect(r.notice).toBe("Climb down from the roof first.");
    delete p.perch;

    p.drivingCart = { vehicle: "cart-1", haltedAt: e.state.clock } as never;
    door.open = false;
    r.setOff({ kind: "go", to: { x: 4, y: 4, space: home.id }, label: home.name });
    r.tick();
    expect(r.autopilot).toBeUndefined();
    expect(r.visit).toBeUndefined();
    expect(r.notice).toBe("Halt the cart and hand back the reins to step down.");
    delete p.drivingCart;

    // Non-private household interiors keep the plain uninvited notice.
    door.open = true;
    home.venueRoom = { venue: home.id, room: "back" };
    try {
      r.setOff({ kind: "go", to: { x: 4, y: 4, space: home.id }, label: home.name });
      r.tick();
      expect(r.autopilot).toBeUndefined();
      expect(r.notice).toBe(`You are not invited into ${home.name}.`);
    } finally {
      delete home.venueRoom;
    }

    // An open public door remains enterable after 20:00, matching manual door verbs.
    const pub = e.world.places.find(b => b.access === "public")!;
    const pubDoor = e.doorOf(pub.id)!;
    pubDoor.open = true;
    e.state.clock = 22 * 3600;
    p.pos = { ...doorApproach(pub), space: "outside" };
    person.pos = { x: 4, y: 4, space: pub.id };
    r.runAimAction(r.aimAction()!, () => {});
    r.tick();
    expect(p.pos.space).toBe(pub.id);
  });

  it("reoffers a pending care card before calling the seek arrival callback", () => {
    const { e, r, p, person } = scene();
    e.state.care = { card: "care-symptoms", who: person.id, ailment: "fever", at: e.state.clock };
    e.cards.length = 0;
    person.pos = { ...p.pos, x: p.pos.x + 5 };
    let sawCareCard = false;
    r.runAimAction(r.aimAction()!, () => {
      sawCareCard = e.cards.some(c => c.kind !== "title" && r.canShowCard(c));
    });
    person.pos = { ...p.pos };
    r.tick();
    expect(sawCareCard).toBe(true);
  });

  it("pauses ambient time briefly on arrival and after holding", () => {
    const now = vi.spyOn(performance, "now").mockReturnValue(1000);
    try {
      const { e, r, p, person } = scene();
      person.pos = { ...p.pos, x: p.pos.x + 5 };
      r.runAimAction(r.aimAction()!, () => {});
      person.pos = { ...p.pos };
      r.tick();
      now.mockReturnValue(6000);
      expect(r.displayClock()).toBe(e.state.clock);
      now.mockReturnValue(8000);
      expect(r.displayClock()).toBeGreaterThan(e.state.clock);

      const step = { type: "give" as const, text: `Bring water to ${person.name}.`, actor: person.id, items: ["water"], done: false };
      e.state.lifeAim!.step = step;
      p.inventory.water = 1;
      now.mockReturnValue(20_000);
      r.flushAmbient();
      person.pos = { ...p.pos };
      const hold = r.aimAction()!;
      expect(hold.verb).toBe("hold");
      r.runAimAction(hold, () => {});
      expect(p.heldItem).toBe("water");
      now.mockReturnValue(25_000);
      expect(r.displayClock()).toBe(e.state.clock);
      now.mockReturnValue(27_000);
      expect(r.displayClock()).toBeGreaterThan(e.state.clock);
    } finally {
      now.mockRestore();
    }
  });

  it("blocks dead or unreachable targets and rejects locked, replay, or stale-item taps", () => {
    const { e, r, p, person } = scene();
    person.pos = { ...p.pos, x: p.pos.x + 5 };
    const find = r.aimAction()!;
    r.runAimAction(find, () => { throw Error("Dead target"); });
    expect(r.getSnapshot().running).toBe(true);
    person.dead = "fever";
    r.tick();
    expect(r.autopilot).toBeUndefined();
    expect(r.aimAction()?.verb).toBe("blocked");

    delete person.dead;
    person.pos = { x: 1, y: 1, space: "sewer:0,0:1" };
    expect(r.aimAction()?.verb).toBe("blocked");

    person.pos = { ...p.pos, x: p.pos.x + 5 };
    r.timeTravelLocked = true;
    r.runAimAction(r.aimAction()!, () => {});
    expect(r.autopilot).toBeUndefined();
    r.timeTravelLocked = false;
    r.replay = {} as Runtime["replay"];
    r.runAimAction(r.aimAction()!, () => {});
    expect(r.autopilot).toBeUndefined();
    r.replay = undefined;

    person.pos = { ...p.pos };
    e.state.lifeAim!.step = { type: "give", text: `Bring sustenance to ${person.name}.`, actor: person.id, items: ["water", "bread"], done: false };
    p.inventory.water = 1;
    p.inventory.bread = 1;
    const holdWater = r.aimAction()!;
    expect(holdWater).toMatchObject({ verb: "hold", item: "water" });
    p.inventory.water = 0;
    r.runAimAction(holdWater, () => {});
    expect(p.heldItem).toBeUndefined();
  });
});

describe("typed errands", () => {
  const engine = smallSession(panelSetting("london", 1400), "autopilot");

  it("reads a line as a plan, or leaves it to the narrator", () => {
    expect(parsePlan("wander around looking for berries", engine)).toEqual({
      kind: "forage",
      item: "berries",
    });
    expect(parsePlan("work for the day", engine)).toEqual({ kind: "workday" });
    expect(parsePlan("walk to the edge of the map", engine)?.kind).toBe("go");
    expect(parsePlan("head north", engine)).toMatchObject({
      kind: "go",
      label: "the northern edge of the land",
    });
    expect(parsePlan("run around", engine)).toEqual({ kind: "roam", run: true });
    expect(parsePlan("go for a stroll", engine)).toEqual({ kind: "roam", run: false });
    expect(parsePlan("ask the priest about the harvest", engine)).toBeUndefined();
  });

  it.runIf(!!process.env.FULL)("roams out of town and comes back with berries", async () => {
    const engine = world("london", 1400);
    const runtime = new Runtime(engine, { cacheTerrain: false });
    const before = engine.state.player.inventory.berries ?? 0;
    const start = { ...engine.state.player.pos };
    await runtime.say("look for berries");
    for (let n = 0; n < 900 && (engine.state.player.inventory.berries ?? 0) <= before; n++)
      runtime.tick();
    expect(engine.state.player.inventory.berries ?? 0).toBeGreaterThan(before);
    const p = engine.state.player.pos;
    expect(Math.hypot(p.x - start.x, p.y - start.y)).toBeGreaterThan(5);
  });

  it.runIf(!!process.env.FULL)("puts in a day's work and stops when it is done", async () => {
    const runtime = new Runtime(world("kyoto", 1000), { cacheTerrain: false });
    expect(await drive(runtime, "work for the day", 400)).toBe("Today's work is done.");
  });

  it.runIf(!!process.env.FULL)("goes indoors for work done at home instead of pacing outside", async () => {
    const resolved = resolveSetting("Weaver in Oaxaca 1650", "autopilot");
    if (!("setting" in resolved)) throw Error("Fixture setting");
    const engine = createSettingSession({ ...resolved.setting, season: "summer" }, "autopilot");
    engine.state.clock = Math.floor(engine.state.clock / 86400) * 86400 + 8 * 3600;
    expect(engine.workPlan()!.places[0]!.pos.space).not.toBe("outside");
    const runtime = new Runtime(engine, { cacheTerrain: false });
    expect(await drive(runtime, "work for the day", 400)).toBe("Today's work is done.");
  });

  it("runs about for a while and stops", async () => {
    const runtime = new Runtime(smallSession(panelSetting("kyoto", 1000), "autopilot"), { cacheTerrain: false });
    const start = { ...runtime.engine.state.player.pos };
    expect(await drive(runtime, "run around", 200)).toBe("You pull up, out of breath.");
    const p = runtime.engine.state.player.pos;
    expect(p.x !== start.x || p.y !== start.y).toBe(true);
  });

  it.runIf(!!process.env.FULL)("finds kin by relation, through the door of the house they are in", async () => {
    const runtime = new Runtime(world("kyoto", 1000), { cacheTerrain: false });
    const s = runtime.engine.state;
    const home = s.households!.find((h) => h.members.includes("player"))!.residence!;
    const parent = s.actors.find((a) => a.id === s.player.relations!.find((r) => r.kind === "parent")!.other)!;
    // Out of the routine budget, the engine parks a resident indoors and keeps them there.
    const dormant = runtime.engine.world.dormant?.bind(runtime.engine.world);
    runtime.engine.world.dormant = (id) => id === parent.id || !!dormant?.(id);
    const seat = runtime.engine.interiorOf(home)!.seats[0];
    parent.pos = { x: seat.x, y: seat.y, space: home };
    expect(parsePlan("find my mother", runtime.engine)).toMatchObject({ kind: "seek", actor: parent.id });
    expect(await drive(runtime, "find my mother", 300)).toBe(`You find ${parent.name}.`);
    expect(s.player.pos.space).toBe(home);
  });

  it("never guesses kin from age and sex when the household records only co-residents", async () => {
    const e = smallSession(panelSetting("kyoto", 1000), "autopilot");
    const [a, b] = e.state.actors.filter((x) => x.kind === "human" && x.id !== "player");
    e.state.player.age = 50;
    e.state.player.relations = [
      { other: a.id, kind: "co-resident" },
      { other: b.id, kind: "co-resident" },
    ];
    Object.assign(a, { age: 20, origin: { ...a.origin, sex: "male" } });
    Object.assign(b, { age: 48, origin: { ...b.origin, sex: "female" } });
    expect(personNamed("my son", e)).toBeUndefined();
    expect(personNamed("my wife", e)).toBeUndefined();
    const runtime = new Runtime(e, { cacheTerrain: false });
    expect((await runtime.say("look for my husband")).text).toContain("no record");
    expect(runtime.autopilot).toBeFalsy();
    e.state.player.relations = [{ other: a.id, kind: "child" }, { other: b.id, kind: "partner" }];
    expect(personNamed("my son", e)?.id).toBe(a.id);
    expect(personNamed("my wife", e)?.id).toBe(b.id);
    expect(personNamed("my daughter", e)).toBeUndefined();
    expect(personNamed("my husband", e)).toBeUndefined();
    expect(parsePlan("find my spouse", e)).toMatchObject({ kind: "seek", actor: b.id });
    expect(personNamed("my wife SomeoneElse", e)).toBeUndefined();
    e.state.player.relations = [{ other: a.id, kind: "parent" }, { other: b.id, kind: "parent" }];
    expect(personNamed("my mother", e)?.id).toBe(b.id);
    expect(personNamed("my father", e)?.id).toBe(a.id);
    e.state.player.relations = [];
    b.relations = [{ other: "player", kind: "partner" }];
    expect(personNamed("my wife", e)?.id).toBe(b.id);
    expect(personNamed("my wife now", e)?.id).toBe(b.id);
    expect(parsePlan("where is my wife now?", e)).toMatchObject({ kind: "seek", actor: b.id });
    expect(parsePlan("go to my wife's house", e)).toBeUndefined();
    expect(parsePlan("find my wife's horse", e)).toBeUndefined();
    b.dead = "illness";
    expect(personNamed("my spouse", e)).toBeUndefined();
  });

  it("handles role searches, prototype keys, kin phrasing, in-laws, kin-word names, and woven figures", async () => {
    const e = smallSession(panelSetting("london", 1400), "autopilot-kin-edge");
    const [a, b, c] = e.state.actors.filter((x) => x.kind === "human" && x.id !== "player");
    e.state.player.relations = [];
    for (const x of e.state.actors) x.relations = [];
    // Prototype keys never match KIN.
    expect(parsePlan("find constructor", e)).toBeUndefined();
    expect(parsePlan("find constructors", e)).toBeUndefined();
    expect(parsePlan("find toString", e)).toBeUndefined();
    // Non-possessive role searches fall through to findNearest instead of missing-kin.
    a.name = "Thomas Cooper";
    a.role = "Master Smith";
    a.pos = { ...e.state.player.pos, x: e.state.player.pos.x + 5 };
    expect(parsePlan("find the master smith", e)).toBeUndefined();
    expect(parsePlan("find the apprentice", e)).toBeUndefined();
    expect(parsePlan("find a child", e)).toBeUndefined();
    const runtime = new Runtime(e, { cacheTerrain: false });
    expect((await runtime.say("find the master smith")).text).not.toContain("no record");
    // Actors whose names contain a KIN word remain findable by name and errand.
    b.name = "Nguyen Son";
    Object.assign(b, { origin: { ...b.origin, sex: "male" } });
    expect(parsePlan("find Nguyen Son", e)).toMatchObject({ kind: "seek", actor: b.id, label: "Nguyen Son" });
    expect(planOf({ kind: "seek", target: "Nguyen Son" }, e)).toMatchObject({ kind: "seek", actor: b.id });
    expect(parsePlan("find my son", e)).toEqual({ kind: "missing-kin" });
    // Natural phrasing, multi-kin queries, in-laws, and possessed nouns.
    Object.assign(a, { origin: { ...a.origin, sex: "male" } });
    Object.assign(c, { origin: { ...c.origin, sex: "female" } });
    e.state.player.relations = [
      { other: a.id, kind: "partner" },
      { other: c.id, kind: "parent" },
    ];
    expect(parsePlan("find my husband please", e)).toMatchObject({ kind: "seek", actor: a.id });
    expect(parsePlan("find my old mother", e)).toMatchObject({ kind: "seek", actor: c.id });
    expect(parsePlan("find my mother and father", e)).toMatchObject({ kind: "seek", actor: c.id });
    expect(parsePlan("find my mother-in-law", e)).toEqual({ kind: "missing-kin" });
    expect(parsePlan("go to my mother's house", e)).toBeUndefined();
    expect(parsePlan("find my husband's horse", e)).toBeUndefined();
    e.state.player.relations = [{ other: c.id, kind: "parent-in-law" }];
    expect(parsePlan("find my mother-in-law", e)).toMatchObject({ kind: "seek", actor: c.id });
    // Non-kin, foraging, locative, and compound phrases containing my/our + a kin word fall through normally.
    b.name = "Anna";
    expect(parsePlan("look for berries for my mother", e)).toEqual({ kind: "forage", item: "berries" });
    expect(parsePlan("find food for my children", e)).toBeUndefined();
    expect(parsePlan("find Anna near my wife", e)).toMatchObject({ kind: "seek", actor: b.id, label: "Anna" });
    b.name = "Nguyen Son";
    expect(parsePlan("find the goats by my son", e)).toBeUndefined();
    expect(parsePlan("find my husband and tell him I am home", e)).toBeUndefined();
    expect(parsePlan("find my mother and sister", e)).toBeUndefined();
    expect(parsePlan("see my father about work", e)).toBeUndefined();
    expect(parsePlan("find my wife some bread", e)).toBeUndefined();
    expect(parsePlan("go to my parents' house", e)).toBeUndefined();
    // Dynamic friendships in state.relationships are found via "my best friend".
    e.state.player.relations = [];
    e.state.relationships = { [a.id]: { status: "best friend", since: 0 } };
    expect(parsePlan("find my best friend", e)).toMatchObject({ kind: "seek", actor: a.id });
    delete e.state.relationships;
    // Briefed figures with direct actor.figure.tie are found, while qualified/non-kin ties are ignored.
    a.figure = { real: true, tie: "husband", about: "Your spouse" };
    expect(personNamed("my husband", e)?.id).toBe(a.id);
    expect(parsePlan("find my husband", e)).toMatchObject({ kind: "seek", actor: a.id });
    c.figure = { real: true, tie: "business partner", about: "Trade partner" };
    expect(personNamed("my wife", e)).toBeUndefined();
    c.figure = { real: true, tie: "wife of the magistrate", about: "Town notable" };
    expect(personNamed("my wife", e)).toBeUndefined();
  });

  it("takes an errand from the narrator only when the world has it", () => {
    const place = engine.world.places[0];
    expect(planOf({ kind: "go", target: place.id }, engine)).toMatchObject({ kind: "go", label: place.name });
    expect(planOf({ kind: "go", target: "nowhere" }, engine)).toBeUndefined();
    expect(planOf({ kind: "forage", item: "unobtainium" }, engine)).toEqual({ kind: "forage", item: undefined });
    expect(planOf({ kind: "roam", run: true }, engine)).toEqual({ kind: "roam", run: true });
  });

  it("stops the moment the player takes a step", async () => {
    const runtime = new Runtime(smallSession(panelSetting("kyoto", 1000), "autopilot"), { cacheTerrain: false });
    await runtime.say("head north");
    runtime.tick();
    runtime.move(1, 0);
    expect(runtime.autopilot).toBeUndefined();
  });

  it("walks to a reachable cave entrance across the current map", async () => {
    const e = smallSession({ ...panelSetting("london", 1400), playableMap: { id: "test-caves", size: 384, exits: [] } });
    e.state.player.pos = { x: 0, y: 4, space: "outside" };
    e.world.topography = (x, y) => ({
      height: y === -1 && (Math.abs(x - 10) <= 2 || Math.abs(x + 107) <= 2) ? 1 : 0,
      surface: "grass",
      rock: "limestone",
    });
    e.world.blocked = (x, y) => x < -112 || x > 12 || y < 0 || y > 5;
    e.world.canCross = (from, to) => (from.x < 5) === (to.x < 5);
    const runtime = new Runtime(e, { cacheTerrain: false });
    expect(e.inspect("cave-mouth:10,0")).toBeDefined();

    expect((await runtime.say("find a cave")).text).toBe("You set off toward a cave entrance.");
    for (let n = 0; n < 150 && runtime.running; n++) runtime.tick();
    expect(e.state.player.pos).toEqual({ x: -107, y: 0, space: "outside" });
    expect(runtime.verbs().alternate?.label).toBe("Enter the cave");
    expect((await runtime.say("look for the nearest cave")).text).toBe("You are already at a cave entrance.");
  });

  it("reports missing caves separately from cave lions", async () => {
    const runtime = new Runtime(smallSession(panelSetting("london", 1400)), { cacheTerrain: false });
    expect((await runtime.say("find a cave")).text).toBe("There are no cave entrances nearby.");
    expect((await runtime.say("find a cave lion")).text).toBe("There is no cave lion anywhere nearby.");
    expect(runtime.running).toBe(false);
  });
});

describe("the Jev router", () => {
  const engine = smallSession(panelSetting("london", 1400), "autopilot");
  const answer = (choices: Record<string, [string, number]>): Evaluation => ({
    model: "jev-test",
    usage: { input_tokens: 0, output_tokens: 0 },
    answers: Object.fromEntries(
      Object.entries(choices).map(([k, [choice, p]]) => [
        k,
        { type: "choice", choice, probabilities: { [choice]: p }, confidence: p },
      ]),
    ),
  });

  it("offers only what this world has, within Jev's limits", () => {
    const { state, questions } = routeQuestion(engine, "lol i want some mushrooms");
    for (const q of Object.values(questions))
      if (q.type === "choice") expect(Object.keys(q.criteria).length).toBeLessThanOrEqual(255);
    expect(Object.keys(questions.item.criteria)).toContain("mushroom");
    // Cost is billed on input: keep the whole payload near a thousand tokens.
    expect(JSON.stringify({ state, questions }).length / 4).toBeLessThan(1500);
  });

  it("turns confident answers into plans and doubtful ones into nothing", () => {
    const place = engine.world.places.find((p) => p.access === "public")!;
    expect(planFrom(engine, answer({ errand: ["forage", 0.9], item: ["mushroom", 0.8] }))).toEqual({
      kind: "forage",
      item: "mushroom",
    });
    expect(planFrom(engine, answer({ errand: ["go", 0.9], where: [place.id, 0.7] }))).toMatchObject({
      kind: "go",
    });
    expect(planFrom(engine, answer({ errand: ["go", 0.9], where: ["edge-west", 0.9] }))).toMatchObject({
      label: "the western edge of the land",
    });
    expect(planFrom(engine, answer({ errand: ["workday", 0.4] }))).toBeUndefined();
    expect(planFrom(engine, answer({ errand: ["none", 0.9] }))).toBeUndefined();
  });

  it("keeps the key on the server and refuses without one", async () => {
    const post = (body: unknown) =>
      new Request("http://localhost/api/jev", { method: "POST", body: JSON.stringify(body) });
    const body = routeQuestion(engine, "go gather firewood");
    expect((await jevRoute(post(body), {})).status).toBe(503);
    let sent: RequestInit | undefined;
    const stub = (async (_url: string, init: RequestInit) => {
      sent = init;
      return new Response(JSON.stringify(answer({ errand: ["forage", 0.9] })));
    }) as unknown as typeof fetch;
    const res = await jevRoute(post(body), { TYPESAFE_API_KEY: "test-key" }, stub);
    expect(res.status).toBe(200);
    expect(new Headers(sent!.headers).get("Authorization")).toBe("Bearer test-key");
  });
});


it("hunts wild game with the equipped bow and stops without ammunition", () => {
  const e = smallSession({ ...panelSetting("london", 1400), settlement: "village", role: "Hunter" }, "hunt");
  const p = e.state.player;
  p.pos = { x: 60, y: 60, space: "outside" };
  p.inventory = { bow: 1, arrow: 12 };
  p.heldItem = "bow";
  e.state.economy = { hour: 0, stock: {}, short: {}, work: { day: Math.floor(e.state.clock / 86400), stage: 1 } };
  e.state.fauna = [{ id: "quarry", speciesId: "rabbit", members: [{ x: 62, y: 60, direction: 1 }],
    pos: { x: 62, y: 60, space: "outside" }, home: { x: 62, y: 60, space: "outside" },
    homeRadius: 10, state: "idle", nextDecisionAt: Infinity, stride: 0, since: 0 }];
  e.projectilePath = (target) => [target];
  const plan = new Autopilot({ kind: "workday" }, e);
  expect(e.workPlan()?.steps[1].scene).toBe("hunt");
  expect(e.workHere()).toBeUndefined();
  expect(plan.next()).toMatchObject({ command: { type: "shoot", target: { x: 62, y: 60 } } });
  delete p.inventory.arrow;
  expect(new Autopilot({ kind: "workday" }, e).next()).toMatchObject({ done: expect.stringContaining("weapon and ammunition") });
  p.inventory.arrow = 12;
  e.state.fauna[0].members[0].hp = 1;
  e.state.fauna[0].members[0].tier = "ordinary";
  e.advance = () => {};
  const result = e.act({ actionId: "hunt-shot", expectedRevision: e.state.revision,
    command: { type: "shoot", target: { x: 62, y: 60 }, power: 1 } });
  expect(result.status).toBe("completed");
  expect(e.workPlan()?.done).toBe(2);
  expect(p.inventory.meat).toBeGreaterThan(0);
  e.state.economy!.work!.stage = 1;
  e.state.fauna = [{ id: "kept", speciesId: "rabbit", owner: "neighbour", members: [{ x: 62, y: 60, direction: 1 }],
    pos: { x: 62, y: 60, space: "outside" }, home: { x: 62, y: 60, space: "outside" },
    homeRadius: 10, state: "idle", nextDecisionAt: Infinity, stride: 0, since: 0 }];
  expect(new Autopilot({ kind: "workday" }, e).next()).toMatchObject({ done: expect.stringContaining("no wild game") });
  delete e.state.fauna[0].owner;
  e.state.fauna[0].members[0].hp = 1;
  e.state.fauna[0].members[0].tier = "ordinary";
  p.inventory = { spear: 1 };
  p.heldItem = "spear";
  p.direction = 3;
  const spear = new Autopilot({ kind: "workday" }, e).next();
  expect(spear).toEqual({ command: { type: "swing", direction: 1 } });
  if ("command" in spear) e.act({ actionId: "hunt-spear", expectedRevision: e.state.revision, command: spear.command });
  expect(e.workPlan()?.done).toBe(2);

});
