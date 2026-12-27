import { smallSession } from "./fixtures";
import { Autopilot } from "../src/runtime/autopilot";
import { householdStory } from "../src/world/v3/household-story";
import { learnerArrangementFor, learnerArrangements } from "../src/content/households/learners";
import { residenceCustoms, residenceFor } from "../src/content/households/residence";
import { pluralMarriages, pluralMarriageFor } from "../src/content/households/plural-marriage";
import { bondages, bondageFor } from "../src/content/households/bondage";
import { nursingCustoms, nursingFor } from "../src/content/households/nursing";
import { ritualKin, ritualKinFor } from "../src/content/households/ritual-kin";
import { it, expect } from "vitest";
import { createSettingSession } from "../src/runtime/session";
import { resolveSetting, settingFor } from "../src/content/geography/resolve";
import { waterDepthAt } from "../src/core/water-field";
import type { Engine } from "../src/core/engine";
import { places } from "../src/content/geography/places";
import { livelihoodById } from "../src/content/characters/livelihoods";
import { institutionFor } from "../src/content/characters/workplace";
import { isVisitor } from "../src/world/v3/rail-travellers";
import { waterfrontFor } from "../src/content/settlements/waterfronts";
import { FishingSim } from "../src/ui/fishing/sim";
import { fishOf, catchFate, catchOf, crewRole, fishingPractice, hullWeights, methodWeights, preserveOf } from "../src/content/economy/fishing";
import { CARDS } from "../src/content/cards";
import { personalItem } from "../src/core/livelihood";
import { findPlace } from "../src/core/work-places";
import { route } from "../src/core/routing";
import { startAgent } from "../src/agents/agent";
import { RunRecord } from "../src/agents/record";
import { processFor } from "../src/content/economy/processes";
import { composeIntro, introText } from "../src/core/intro";
import { propDefs } from "../src/content/props/catalog";
import { herdWords } from "../src/content/fauna/herding";
import { livelihoodOf } from "../src/world/v3/routines";
import type { WorldSetting } from "../src/content/geography/types";
const setting = (
  over: Partial<NonNullable<WorldSetting["environment"]>> = {},
): WorldSetting => ({
  ...settingFor(places.find((p) => p.id === "konya")!, -6499),
  // `settingFor` returns an Earth setting, whose named places are planted
  // whatever the environment says. This suite is about configured worlds, so
  // it has to ask for one; otherwise Konya arrives with its own households.
  geographyMode: "configured",
  water: "none",
  season: "summer",
  environment: {
    ecology: "temperate-woodland",
    landform: "plain",
    population: "sparse",
    start: "resident",
    household: "mixed",
    ...over,
  },
});
it("creates reciprocal family links and shared residences, with plausible parent age differences", () => {
  const e = createSettingSession(
      setting({ household: "extended" }),
      "family-check",
    ),
    people = [e.state.player, ...e.state.actors];
  expect(e.state.households!.length).toBeGreaterThan(0);
  let reciprocal = 0;
  for (const h of e.state.households!) {
    expect(h.members.length).toBeGreaterThan(1);
    expect(e.world.place(h.residence!)).toBeDefined();
    expect(e.state.objects.some((o) => o.id === h.storeId)).toBe(true);
    for (const id of h.members) {
      const a = people.find((p) => p.id === id)!;
      expect(a.householdId).toBe(h.id);
      for (const rel of a.relations ?? []) {
        const other = people.find((p) => p.id === rel.other)!;
        expect(other).toBeDefined();
        if (rel.reciprocal) {
          expect(other.relations).toContainEqual(expect.objectContaining({ other: a.id, kind: rel.reciprocal }));
          reciprocal++;
        }
        if (rel.kind === "child")
          expect(a.age! - other.age!).toBeGreaterThanOrEqual(18);
        expect(other.relations?.some((r) => r.other === id)).toBe(true);
      }
    }
  }
  expect(reciprocal).toBeGreaterThan(0);
});
it("builds households from a life, so they differ and their ages agree", () => {
  const sizes = new Set<number>();
  let widowed = 0,
    help = 0;
  for (let i = 0; i < 300; i++) {
    const age = 22 + (i % 45);
    const s = householdStory({
      seed: "story",
      id: `h${i}`,
      year: 1400,
      age,
      sex: i % 2 ? "female" : "male",
      means: (i % 10) / 10,
      shared: false,
      extended: false,
      small: false,
      learner: i % 3 === 0 ? learnerArrangementFor() : undefined,
      player: false,
      modern: false,
      built: 1400 - (i % 90),
      fabric: "timber",
    });
    sizes.add(s.residents.length + s.infants);
    if (s.history.some((e) => e.kind === "died" && /wife|husband/.test(e.as!)))
      widowed++;
    if (s.residents.some((r) => r.role === "Servant" || r.role === "Apprentice"))
      help++;
    for (const r of s.residents) {
      if (r.fromHead === "child") expect(age - r.age).toBeGreaterThanOrEqual(15);
      if (r.fromHead === "parent") expect(r.age - age).toBeGreaterThanOrEqual(18);
    }
    for (const e of s.history) expect(e.year).toBeLessThanOrEqual(1400);
  }
  expect(sizes.size, "household sizes vary").toBeGreaterThan(4);
  expect(widowed).toBeGreaterThan(10);
  expect(help).toBeGreaterThan(10);
});
it.each([
  ["A wealthy merchant in Savannah, Georgia in 1870", "audit-0"],
  ["A wealthy merchant in Haiti in 1820", "audit-1"],
  ["A wealthy merchant in Haiti in 1890", "audit-1"],
])("does not give the player's household an enslaved servant: %s", (prompt, seed) => {
  const resolved = resolveSetting(prompt, seed);
  if ("error" in resolved) throw Error(resolved.error);
  const { state, world } = createSettingSession(resolved.setting, seed);
  expect(introText(composeIntro(state, world.pack.setting))).not.toMatch(/enslaved|bought at auction/);
  expect(state.actors.filter((a) => a.origin?.standing === "unfree")).toHaveLength(0);
});
it("keeps house the way the place and century did", () => {
  const at = (id: string, year: number) => settingFor(places.find((p) => p.id === id)!, year);
  expect(residenceFor(at("beijing", 1700))?.rule).toBe("patrilocal");
  expect(residenceFor(at("kyoto", 1750))?.heirOnly).toBe(true);
  expect(residenceFor(at("london", 1600))?.rule).toBe("neolocal");
  expect(pluralMarriageFor(at("konya", 1600))?.id).toBe("islamic-co-wives");
  expect(pluralMarriageFor(at("london", 1600))).toBeUndefined();
  expect(bondageFor(at("rome", 100))?.id).toBe("roman-slaves");
  expect(bondageFor(at("london", 1600))).toBeUndefined();
  expect(nursingFor(at("beijing", 1700))?.mode).toBe("in");
  expect(ritualKinFor(at("beijing", 1700))?.tie).toBe("sworn");
  const keys = /^\{(name|first|kid|as|child|she|her|him|She|Her)\}$/;
  const lines = [
    ...residenceCustoms.flatMap((c) => [...c.lines.child, ...c.lines.parent]),
    ...pluralMarriages.flatMap((c) => c.lines), ...bondages.flatMap((c) => c.lines),
    ...nursingCustoms.flatMap((c) => c.lines), ...ritualKin.flatMap((c) => [...(c.lines.child ?? []), ...c.lines.other]),
  ];
  for (const line of lines) expect((line.match(/\{\w+\}/g) ?? []).every((k) => keys.test(k)), line).toBe(true);

  const story = (i: number, o: Partial<Parameters<typeof householdStory>[0]>) => householdStory({
    seed: "customs", id: `h${i}`, year: 1700, age: 40 + (i % 20), sex: i % 2 ? "female" : "male", means: 0.3 + (i % 7) / 10,
    shared: false, extended: false, small: false, player: false, modern: false, revised: true,
    built: 1650, fabric: "timber", ...o,
  });
  const china = at("beijing", 1700);
  let sons = 0, daughters = 0, brides = 0, concubines = 0, bound = 0, nursed = 0, husbandsMother = 0;
  for (let i = 0; i < 400; i++) {
    const s = story(i, { residence: residenceFor(china), plural: pluralMarriageFor(china), bondage: bondageFor(china), nursing: nursingFor(china) });
    for (const m of s.residents) {
      if (m.fromHead === "child" && m.age >= 18) m.sex === "male" ? sons++ : daughters++;
      if (m.as === "daughter-in-law") {
        brides++;
        expect(s.residents[m.spouseOf!]).toMatchObject({ fromHead: "child", sex: "male" });
      }
      if (m.as === "concubine") concubines++;
      if (m.bound) bound++;
      if (m.as === "wet nurse") nursed++;
      if (m.fromHead === "parent-in-law") {
        husbandsMother++;
        expect(i % 2).toBe(1);
      }
    }
    if (i % 2) expect(s.residents.some((m) => m.as === "concubine")).toBe(false);
  }
  expect(sons).toBeGreaterThan(daughters * 3);
  expect(brides).toBeGreaterThan(10);
  expect(concubines).toBeGreaterThan(3);
  expect(bound).toBeGreaterThan(3);
  expect(nursed).toBeGreaterThan(0);
  expect(husbandsMother).toBeGreaterThan(5);
  const longhouse = residenceCustoms.find((c) => c.id === "longhouse")!;
  let sonsIn = 0, daughtersIn = 0;
  for (let i = 0; i < 300; i++)
    for (const m of story(i, { residence: longhouse }).residents)
      if (m.fromHead === "child" && m.age >= 18) m.sex === "male" ? sonsIn++ : daughtersIn++;
  expect(daughtersIn).toBeGreaterThan(sonsIn * 3);
  const paris = nursingCustoms.find((c) => c.id === "paris-nurse-bureau")!;
  expect(Array.from({ length: 300 }, (_, i) => story(i, { age: 26 + (i % 6), nursing: paris }).nurse).filter(Boolean).length).toBeGreaterThan(5);
});
it("teaches a trade the way the place and century did", () => {
  const at = (id: string, year: number) => learnerArrangementFor(settingFor(places.find((p) => p.id === id)!, year)).id;
  expect(at("london", 1450)).toBe("guild-indenture");
  expect(at("rome", 100)).toBe("mediterranean");
  expect(at("konya", 1600)).toBe("esnaf");
  expect(at("london", 1950)).toBe("modern");
  for (const a of learnerArrangements)
    for (const line of [...a.lines.own, ...a.lines.taken, ...(a.lines.bound ?? [])]) {
      expect(line.match(/\{(\w+)\}/g)!.every((k) => /^\{(name|as|child|left|she|her|him|She|Her)\}$/.test(k)), line).toBe(true);
      if (line.includes("{left}")) expect(a.term, `${a.id}: ${line}`).toBeDefined();
    }
  let own = 0, taken = 0;
  for (let i = 0; i < 200; i++) {
    const s = householdStory({
      seed: "learn", id: `h${i}`, year: 1450, age: 30 + (i % 25), sex: "male", means: 0.5,
      shared: false, extended: false, small: false, player: false, modern: false,
      learner: learnerArrangementFor(settingFor(places.find((p) => p.id === "london")!, 1450)),
      built: 1420, fabric: "timber",
    });
    const l = s.residents.find((r) => r.role === "Apprentice");
    if (l?.fromHead === "child") own++;
    if (l?.fromHead === "apprentice") {
      taken++;
      const joined = s.history.find((e) => e.kind === "joined" && e.as === "apprentice")!;
      expect(1450 - joined.year).toBeLessThan(7);
      expect(l.age - (1450 - joined.year)).toBeGreaterThanOrEqual(12);
    }
  }
  expect(own).toBeGreaterThan(5);
  expect(taken).toBeGreaterThan(own);
});
it("the same seed and environment reproduce terrain while landform and water controls change it", () => {
  const build = (landform: "plain" | "ridge", water: WorldSetting["water"]) =>
    createSettingSession(
      {
        ...setting({ population: "none", start: "wanderer", landform }),
        water,
      },
      "landform-check",
    );
  const sample = (e: ReturnType<typeof build>) => {
    const cells = [];
    for (let y = -80; y <= 80; y += 8)
      for (let x = -80; x <= 80; x += 8) {
        const c = e.world.topography!(x, y);
        cells.push([c.height, c.waterDepth, c.biome]);
      }
    return cells;
  };
  const plain = sample(build("plain", "none"));
  expect(sample(build("plain", "none"))).toEqual(plain);
  expect(sample(build("ridge", "none"))).not.toEqual(plain);
  expect(sample(build("plain", "coast-n"))).not.toEqual(plain);
});

it("advances a populated household scene through ordinary simulation commands", () => {
  const e = createSettingSession(
    {
      ...setting(),
      water: "river-ns",
      environment: { ...setting().environment!, landform: "rolling" },
    },
    "ecology-01",
  );
  const result = e.act({
    actionId: "daily-life",
    expectedRevision: 0,
    command: { type: "wait", seconds: 1800 },
  });
  expect(result.status).toBe("completed");
  expect(
    e.state.actors.some(
      (a) =>
        a.householdId &&
        /Gathering|supplies|household|home|field|water/i.test(a.activity),
    ),
  ).toBe(true);

});

it("counts being inside a building as reaching an errand at its door", () => {
  const konya = places.find((p) => p.id === "konya")!;
  const e = createSettingSession({ ...settingFor(konya, -6499), role: "Potter" }, "probe");
  const s = e.state;
  const home = e.world.place(s.households!.find((h) => h.members.includes("player"))!.residence!)!;
  e.dailyGoals();
  s.goals = [{ id: "errand", slot: "own", text: "Be at home.", check: { type: "reach", x: home.entrance.x, y: home.entrance.y } }];
  s.player.pos = { x: 2, y: 2, space: home.id };
  expect(e.dailyGoals()[0].done).toBe(true);
});

it("sends a call-out trade to a neighbour's house for the job itself", () => {
  const london = places.find((p) => p.id === "london")!;
  const e = createSettingSession({ ...settingFor(london, 1986), role: "Painter and Decorator" }, "probe");
  const s = e.state;
  const home = s.households!.find((h) => h.members.includes("player"))!;
  expect(e.workPlan()!.steps[1].client).toBe(true);

  // The first day opens at the work, at home after it, or kept in, and the card says which.
  const p = s.player;
  const opening = () => introText(composeIntro(s, e.world.pack.setting, "London")).split("\n\n")[0];
  const open = (moment: NonNullable<typeof s.start>["moment"]) => {
    delete s.economy!.work;
    s.start = { moment };
    e.startDay();
    return s.start;
  };
  p.age = 40;
  s.ailments = s.ailments!.filter((x) => x.who !== p.id);
  s.clock = 8 * 3600;
  // Packing the brushes is done on the way out; the job is at a neighbour's door.
  expect(open("work")).toEqual({ moment: "work", at: expect.stringMatching(/house$/) });
  expect(p.pos.space).toBe("outside");
  expect(e.blocked(p.pos.x, p.pos.y, "outside")).toBe(false);
  expect(s.economy!.work).toMatchObject({ stage: 1 });
  expect(opening()).toMatch(/^You are at work as a painter and decorator in London.* It is mid-morning and you are at \S+ house\. /);
  expect(open("waking")).toEqual({ moment: "waking" });
  expect(p.pos.space).toBe(home.residence);
  expect(opening()).toMatch(/^You begin another day as/);
  s.clock = 19 * 3600;
  expect(open("evening").moment).toBe("evening");
  expect(s.economy!.work!.done).toBe(true);
  expect(opening()).toMatch(/^You have finished a day's work as .* (It is evening and you|You) are (at home|in [^.]+)\. /);
  p.age = 80;
  expect(open("work")).toEqual({ moment: "work", kept: "old" });
  expect(p.pos.space).toBe(home.residence);
  expect(s.economy!.work).toBeUndefined();
  expect(opening()).toContain("you are at home by the fire. You leave most of the work to others now.");
  // Their day is at home, and someone comes in to sit with them.
  expect(e.workPlan()!.steps.map((st) => st.name)).toEqual(["fire", "caller", "door"]);
  s.economy!.work = { day: Math.floor(s.clock / 86400), stage: 1 };
  p.pos = { ...e.stepPlace(e.workPlan()!.steps[1])!.pos };
  expect(e.act({ actionId: "caller", expectedRevision: s.revision, command: e.workHere()!.command }).status).toBe("completed");
  const caller = s.actors.find((a) => a.activity === "Sitting with you")!;
  expect(caller.pos.space).toBe(home.residence);
  expect(s.events.at(-1)!.text).toMatch(/comes in and sits with you/);
  expect(s.economy!.work).toMatchObject({ stage: 2 });
  p.age = 40;
  s.ailments.push({ id: "fever", who: p.id, since: s.clock - 2 * 86400, days: 6, course: "mend" });
  expect(open("work")).toMatchObject({ kept: "ill", until: expect.any(Number) });
  expect(e.workPlan()!.steps.map((st) => st.name)).toEqual(["rest", "caller", "sleep"]);
  expect(opening()).toContain("you are in bed at home.");
  s.ailments.pop();
  delete s.start;
  s.clock = 8 * 3600;

  s.economy = { hour: Math.floor(s.clock / 3600), stock: {}, short: {}, work: { day: Math.floor(s.clock / 86400), stage: 1 } };
  const plan = e.workPlan()!;
  const client = s.households!.find((h) => h.residence && e.world.place(h.residence)?.entrance.x === plan.door!.x && e.world.place(h.residence)?.entrance.y === plan.door!.y)!;
  expect(client).toBeDefined();
  expect(client).not.toBe(home);
  expect(plan.where).toMatch(/'s house$/);

  s.economy.work!.stage = 2;
  s.player.pos = { ...e.workPlan()!.door! };
  const coins = s.player.inventory.coin ?? 0;
  expect(e.act({ actionId: "paid", expectedRevision: s.revision, command: e.workHere()!.command }).status).toBe("completed");
  const card = e.cards.find((c) => c.choose)?.choose;
  if (card) e.act({ actionId: "answer", expectedRevision: s.revision, command: { type: "choose", card: card.card, choice: card.choices.find((c) => !c.unavailable)!.index } });
  expect(s.player.inventory.coin).toBeGreaterThan(coins);
});

function expectTradePlaces(e: Engine) {
  const s = e.state, h = s.households!.find((h) => h.members.includes("player"))!;
  const house = e.world.place(h.residence!)!;
  expect(house.claim, "a house, not a venue").toBe("landscape");
  expect(["Townhouse", "Offices", "Bank", "Department store"]).not.toContain(house.name);
  const plan = e.workPlan()!;
  const process = processFor(livelihoodOf(e.world.pack, s.player)!)!;
  const bench = s.objects.find((o) => o.id === `${h.residence}-work`);
  if (process.bench) expect(process.bench, "the trade's bench").toContain(propDefs[bench?.prop ?? ""]?.family);
  const herd = (e.world as unknown as { planAt(x: number, y: number): { fauna?: { owner?: string; speciesId: string }[] } })
    .planAt(Math.round(s.player.home.x), Math.round(s.player.home.y))?.fauna?.find((g) => g.owner === "player");
  plan.steps.forEach((step, i) => {
    const place = plan.places[i];
    if (!process.steps[i].at) return expect(place ?? plan.station ?? bench, `${step.task}: a bench or prop`).toBeTruthy();
    expect(place, step.task).toBeTruthy();
    if (process.steps[i].at === "home") expect(place!.pos.space, `${step.task}: inside the house`).toBe(h.residence);
    if (process.steps[i].at === "sick") expect(place!.patient, `${step.task}: someone to see`).toBeTruthy();
    if (process.steps[i].at === "field") {
      expect(place!.label, `${step.task}: the household's own field`).toMatch(/^your (field|paddy)$/);
      if (/rice/i.test(s.player.origin?.roleLabel ?? "")) expect(place!.crop).toBe("rice");
    }
    if (process.steps[i].at === "pasture" || /\{(herd|mothers)\}/.test(process.steps[i].task)) {
      expect(herd, `${step.task}: the household's own animals`).toBeDefined();
      expect(step.task).toContain(herdWords(herd!.speciesId)[/\{mothers\}/.test(process.steps[i].task) ? "mothers" : "herd"]);
    }
  });
}

it.each([
  ["konya", -6499], ["mesopotamia", -1999], ["rome", 100], ["timbuktu", 1400],
  ["mexico", 1450], ["delhi", 1500], ["arnhem-land", 1700], ["london", 1900], ["melbourne", 1950],
] as const)("finds a place or a prop for every step of every trade in %s, %i, in every season", (id, year) => {
  const e = createSettingSession(settingFor(places.find((p) => p.id === id)!, year), "coverage");
  const s = e.state, topo = e.world.topography;
  // A fisher on a map with no water anywhere falls back to their gear.
  let water = !topo;
  for (let y = -190; y <= 190 && !water; y += 4)
    for (let x = -190; x <= 190 && !water; x += 4) water = waterDepthAt(topo!, x + 0.5, y + 0.5) > 0.2;
  const gaps = new Set<string>();
  for (const trade of new Set(e.world.initialActors.flatMap((a) => (a.origin?.livelihood ? [a.origin.livelihood] : [])))) {
    s.player.origin!.livelihood = trade;
    for (let season = 0; season < 4; season++, s.clock += 28 * 86400)
      for (let stage = 0; stage < 3; stage++) {
        s.economy = { hour: 0, stock: {}, short: {}, ...s.economy, work: { day: Math.floor(s.clock / 86400), stage } };
        const plan = e.workPlan();
        const step = plan?.steps[stage];
        if (!plan || !step) continue;
        // A gathering patch is picked from a card, so the step has no place until then.
        const found = plan.gather?.choosing ? true : step.at ? !!plan.places[stage] || ((step.at === "shore" || step.at === "grounds") && !water) : !!plan.places[stage] || !!plan.station;
        if (!found) gaps.add(`${trade}: ${step.task} (${step.at ?? "prop"})`);
      }
  }
  expect([...gaps]).toEqual([]);
}, 120000);

it.each([
  "A railway labourer in London, 1900 CE",
  "A rice farmer in Kyoto, 1200 CE",
])("builds what %s works with: the house, the bench, the animals, the patient", (prompt) => {
  const resolved = resolveSetting(prompt, "probe");
  if ("error" in resolved) throw Error(resolved.error);
  const e = createSettingSession(resolved.setting, "probe");
  expectTradePlaces(e);
}, 120000);

it("names household work without implying marriage or assigning a day with no work plan", () => {
  const start = resolveSetting("A housewife in Kochi 360 CE", "aim-1025");
  if ("error" in start) throw Error(start.error);
  const e = smallSession(start.setting, "aim-1025");
  expect(e.state.player.origin?.livelihood).toBe("homemaker");
  expect(e.workPlan()?.steps.length).toBeGreaterThan(0);
  expect(e.dailyGoals().find(g => g.slot === "work")?.text).toBe(e.workPlan()?.title);
  e.state.households = [];
  e.state.goalDay = undefined;
  expect(e.workPlan()).toBeUndefined();
  expect(e.dailyGoals().find(g => g.check.type === "work")).toBeUndefined();
  expect(e.state.player.role).toBe("Homemaker");
});

it("fixes the day's places at its first command, whether or not anything looked first", () => {
  const resolved = resolveSetting("A herbalist in Kyoto, 1200 CE", "probe");
  if ("error" in resolved) throw Error(resolved.error);
  const watched = createSettingSession(resolved.setting, "probe"), replayed = createSettingSession(resolved.setting, "probe");
  // The panel asks at once; a headless replay never asks at all.
  watched.workPlan();
  for (let i = 0; i < 6; i++)
    for (const e of [watched, replayed])
      e.act({ actionId: `hour-${i}`, expectedRevision: e.state.revision, command: { type: "wait", seconds: 3600 } });
  expect(watched.state.workday).toBeDefined();
  expect(JSON.stringify(replayed.state.workday)).toBe(JSON.stringify(watched.state.workday));
  expect(replayed.workPlan()!.places).toEqual(watched.workPlan()!.places);
});

it("tax collectors keep accounts at their workplace instead of following a freelance scribe route", () => {
  const process = processFor(livelihoodById("tax-collector")!)!;
  expect(process.title).toBe("A day collecting taxes");
  expect(process.steps.map((step) => step.at)).toEqual(["workplace", "workplace", "workplace"]);
  expect(process.paid).toBe("wage");
});


it("gives hunters a real hunting stage instead of gathering plants", () => {
  const hunt = processFor(livelihoodById("hunter")!)!;
  expect(hunt.steps.map((s) => s.scene)).toEqual(["craft", "hunt", "haul"]);
  expect(hunt.steps[1].hours).toBe(0);
  expect(hunt.steps.map((s) => s.card)).toEqual([undefined, "hunt-2", "hunt-3"]);
});

it.each(["Oaxaca 1650", "Kyoto 1700", "Manchester 1840", "Timbuktu 1550", "Rome 150"])(
  "grounds resident occupations in actual workplaces: %s", async query => {
    const a = await startAgent({ setting: query, seed: "local-work-review" }, new RunRecord({ mode: "run" }));
    try {
      const text = await a.call("look");
      expect(text).toContain("PLAYER");
      const e = a.engine;
      const schoolStaff = new Map<string, number>();
      let supported = 0;
      for (const person of [e.state.player, ...e.state.actors]) {
        if (person.kind !== "human" || person.role === "Child" || person.wayfarer || isVisitor(person.id)) continue;
        const site = e.world.activitySites?.(person.id);
        if (!site) continue; // Passers-by have their livelihood elsewhere.
        const kit = livelihoodById(person.origin?.specialty ?? person.origin?.livelihood ?? "");
        const kind = kit && institutionFor(kit);
        if (!kind) continue;
        // A keeper of their own shop or workshop works in it.
        const master = /^Apprentice /.test(person.role) ? person.id.replace(/-member-\d+$/, "") : person.id;
        if (!site.employment && e.world.places.some((p) => (p.owner === person.id || p.owner === master) && p.access === "public" && p.claim === "landscape")) continue;
        // A worksite that names the trade among its staff takes it on first: an inn's ostler.
        const staffed = site.employment && e.world.places.find(p => p.id === site.employment!.id)?.claim.startsWith("worksite-");
        if (!staffed) expect(site.employment?.kind, `${query}: ${person.id} ${person.role}`).toBe(kind);
        expect(person.work, `${person.id} workplace`).toEqual({ ...site.work, space: "outside" });
        if (!["field", "pasture", "shore", "railway"].includes(kind))
          expect(e.world.places.some(p => p.id === site.employment!.id), site.employment!.label).toBe(true);
        if (kind === "school") schoolStaff.set(site.employment!.id, (schoolStaff.get(site.employment!.id) ?? 0) + 1);
        supported++;
      }
      expect(supported).toBeGreaterThan(0);
      for (const count of schoolStaff.values()) expect(count).toBeLessThanOrEqual(2);
      if (query === "Manchester 1840") {
        expect(e.world.places.some(p => p.landUse === "industrial")).toBe(true);
        expect(e.state.actors.some(p => e.world.activitySites?.(p.id)?.employment?.kind === "factory")).toBe(true);
      }
    } finally { a.runtime.dispose(); }
  }, 60000,
);

it.each([
  ["Miller in Rome 150",undefined,undefined,"mill",undefined],
  ["Miller in medieval Normandy 1350",undefined,undefined,"mill",undefined],
  ["London 1850",-5.23,50.23,"mine",undefined],
  ["Cusco 1650",-65.75,-19.58,"mine",undefined],
  ["Damascus 1250",undefined,undefined,"hospital",undefined],
  ["Tokyo 1800",undefined,undefined,"hospital",undefined],
  ["Rome 150",undefined,undefined,"fullery","Fuller"],
  ["Oaxaca 1650",undefined,undefined,"pottery","Potter"],
  ["Kyoto 1700",undefined,undefined,"pottery","Potter"],
  ["London 1650",undefined,undefined,"brickworks","Brickmaker"],
  ["London 1750",-1.8,53.2,"limeworks","Lime Burner"],
  ["London 1650",undefined,undefined,"dyehouse","Dyer"],
  ["London 1650",undefined,undefined,"tannery","Tanner"],
  ["London 1650",undefined,undefined,"fullery","Fuller"],
  ["London 1450",undefined,undefined,"boatyard","Boatwright"],
  ["Bergen 1500",undefined,undefined,"boatyard","Boatwright"],
  ["Bergen 1800",undefined,undefined,"boatyard","Boatwright"],
] as const)("builds reachable, staffed work compounds in %s (%s, %s), %s", async (query,lon,lat,kind,role) => {
  const resolved = resolveSetting(query,"local-work-review");
  if("error" in resolved) throw Error(resolved.error);
  // The town's own brief names a trade ("Kyoto 1700" is a weaver's); the role asked for replaces it.
  const setting = lon === undefined ? {...resolved.setting,...(role ? {role,characterName:role,brief:{...resolved.setting.brief,work:undefined}} : {})} : {...resolved.setting,lon,lat:lat!,
    placeId:kind==="mine" && lon< -30 ? "review-potosi" : "review-redruth",
    location:kind==="limeworks" ? "Peak District" : lon< -30 ? "Potosí" : "Redruth",role:role ?? "Miner",characterName:role ?? "Miner"};
  const a = await startAgent({setting,seed:"local-work-review"},new RunRecord({mode:"run"}));
  try {
    const e=a.engine, workplace=e.world.activitySites?.("player")?.employment;
    const facilities=e.world.places.filter(p=>p.institution===kind && p.claim.startsWith("worksite-") && (!role || p.id===workplace?.id));
    expect(facilities.length).toBeGreaterThan(0);
    if(role) {
      expect(e.world.activitySites?.("player")?.employment?.kind).toBe(kind);
      expect(e.state.player.role).toBe(role);
    }
    for(const main of facilities) {
      if(kind==="boatyard") {
        const plan=(e.world as import("../src/world/v3/generate").SettlementWorld).planOf(main.id.split("-worksite-")[0])!;
        const launch=plan.launches![0],{origin,direction,water}=launch;
        const length=Math.abs(water.x-origin.x)+Math.abs(water.y-origin.y);
        for(let d=1;d<length;d++) {
          const from={x:origin.x+direction.x*(d-1),y:origin.y+direction.y*(d-1)};
          const to={x:origin.x+direction.x*d,y:origin.y+direction.y*d};
          expect(e.world.canCross?.(from,to),`launch step ${d}`).toBe(true);
          if(d>=launch.workingLength) expect(e.world.blocked(to.x,to.y,"outside"),`launch obstruction ${d}`).toBe(false);
        }
      }
      expect(e.world.places.some(p=>p.id===`${main.id}-store`)).toBe(true);
      expect(e.world.households?.some(h=>h.residence===main.id)).toBe(false);
      const staff=[e.state.player,...e.state.actors].filter(p=>e.world.activitySites?.(p.id)?.employment?.id===main.id);
      // An apprentice works beside their master and takes no place of their own.
      const hired=staff.filter(p=>!p.role.startsWith("Apprentice"));
      expect(staff.length).toBeGreaterThan(0);
      expect(hired.length).toBeLessThanOrEqual(main.workCapacity!);
      // A works with a yard sets each worker at a stand in it; otherwise they work at the door.
      const stands=(e.world as import("../src/world/v3/generate").SettlementWorld).planOf(main.id.split("-worksite-")[0])?.slots.get(main.id)?.work ?? [];
      for(const worker of staff) {
        expect([main.entrance,...stands].map(p=>({x:p.x,y:p.y,space:"outside"}))).toContainEqual(worker.work);
        const day=e.world.itinerary?.(worker.id);
        if(day) expect(day.segments.some(s=>s.placeId===main.id || !s.path && stands.some(p=>p.x===s.pos.x && p.y===s.pos.y)),worker.id).toBe(true);
      }
      const path=route(e.state.player.pos,main.entrance,(to,from)=>
        e.world.blocked(to.x,to.y,"outside") || !e.playerCanCross(from,to) ? Infinity : 1,
        {maxNodes:30000});
      expect(path.status,main.name).toBe("found");
      const room=e.interiorOf(main.id)!;
      expect(room).toBeDefined();
      if(kind==="hospital") expect(room.props.filter(p=>p.kind==="bed" || p.kind==="mat").length).toBeGreaterThanOrEqual(4);
    }
  } finally {a.runtime.dispose();}
},60000);


it("keeps the player's trade when fresh water prevents a dyehouse", async () => {
  const a=await startAgent({setting:"Dyer in Kyoto 1700",seed:"local-work-review"},new RunRecord({mode:"run"}));
  try {
    expect(a.engine.world.places.some(p=>p.institution==="dyehouse")).toBe(false);
    expect(a.engine.state.player.origin?.livelihood).toBe("dyer");
    const plan = a.engine.workPlan()!;
    expect(plan.steps.map((s) => s.name)).toEqual(["prepare", "dye", "dry"]);
    expect(plan.places.every(Boolean)).toBe(true);
  } finally {a.runtime.dispose();}
},60000);

it("keeps a Kyoto fisher without a waterfront job and finds a bank to fish from", async () => {
  const a = await startAgent({ setting: "Fisherman in Kyoto 1350", seed: "world-a714bb14-1868-4875-ac9c-e93079735429" }, new RunRecord({mode:"run"}));
  try {
    const e = a.engine, plan = e.workPlan()!;
    expect(e.state.player.role).toBe("Fisher");
    expect(e.state.player.origin?.livelihood).toBe("fisher");
    expect(plan.steps[1].at).toBe("grounds");
    expect(plan.places[1]?.label).toBe("the water");
    e.state.player.pos = { ...plan.places[1]!.pos };
    e.state.economy!.work = { day: Math.floor(e.state.clock / 86400), stage: 1 };
    expect(e.fishingHere()).toBeDefined();
  } finally { a.runtime.dispose(); }
},60000);

it.each(["London 1650","Tokyo 1800","Nile valley 2000 BCE"])("creates reachable fishing households in %s",async query=>{
  const a=await startAgent({setting:`Fisher in ${query}`,seed:"fishing-waterfront-review"},new RunRecord({mode:"run"}));
  try {
    const e=a.engine,home=e.world.places.find(p=>p.owner==="player" && p.claim==="waterfront-home");
    expect(home).toBeDefined();
    const plan=(e.world as import("../src/world/v3/generate").SettlementWorld).planOf(home!.id.split("-waterfront-")[0])!;
    expect(plan.waterfront!.members.length).toBeGreaterThanOrEqual(["Bergen 1500","Tokyo 1800"].includes(query) ? 1 : 2);
    expect(e.state.player.origin?.livelihood).toBe("fisher");
    const profile=waterfrontFor(e.world.pack.setting!)!;
    expect(plan.waterfront!.profile).toBe(profile.id);
    for(const member of plan.waterfront!.members) {
      expect(e.state.objects.find(o=>o.id===member.netsId)?.sprite).toBe(profile.nets);
      expect(e.state.objects.find(o=>o.id===member.catchId)?.sprite).toBe(profile.sorting);
      const household=e.world.households!.find(h=>h.members.includes(member.owner))!;
      expect(household.residence).toBe(member.homeId);
      expect(household.makes).toContain("fish");
      expect(household.storeId).toBe(member.catchId);
      const handling=member.handling!;
      expect(handling).toBeDefined();
      const neighbouringPlans=[...new Set(e.world.places.filter(p=>p.claim.startsWith("worksite-")).map(p=>p.id.split("-worksite-")[0]))]
        .filter(id=>id!==plan.site.id).map(id=>(e.world as import("../src/world/v3/generate").SettlementWorld).planOf(id)!);
      for(const other of neighbouringPlans)for(const launch of other?.launches??[]) {
        const a=handling.yard,b=launch.lane;
        expect(a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y,`${member.catchId} crosses ${other.site.id}'s launch`).toBe(false);
      }
      expect(e.state.objects.find(o=>o.id===handling.basketId)?.prop).toBe("basket");
      expect(Math.hypot(member.sorting.x-member.landing.x,member.sorting.y-member.landing.y)).toBeLessThan(22);
      const stations=plan.stations.get(member.owner)!;
      expect(stations.some(s=>s.placeId===member.gearId)).toBe(true);
      if(profile.practice) {
        expect(stations.some(s=>s.label===profile.practice!.prepare)).toBe(true);
        expect(stations.some(s=>s.label===profile.practice!.receive && s.activity===profile.practice!.landingActivity)).toBe(true);
        expect(stations.some(s=>s.label===profile.practice!.share)).toBe(true);
      }
      expect(stations.some(s=>s.activity==="haul" && s.carry?.startsWith("prop:basket@"))).toBe(true);
      if(member.owner!=="player") {
        const itinerary=e.world.itinerary?.(member.owner)!;
        const leg=itinerary.segments.find(s=>s.label===`Walking to the ${profile.practice?.catch.toLowerCase() ?? "catch-sorting table"}` && s.path?.length && s.carry?.startsWith("prop:basket@"));
        expect(leg).toBeDefined();
        const worker=e.state.actors.find(a=>a.id===member.owner)!;
        (e as any).followRoutine(worker,itinerary,(itinerary.start+(leg!.from+leg!.to)/2)*60);
        expect(worker.heldItem).toMatch(/^prop:basket@/);
        expect(worker.pos.space).toBe("outside");
        if (profile.id==="edo-inshore-fishing" && member.process) {
          const rack=e.state.objects.find(o=>o.id===member.process!.id)!;
          const counter=e.state.objects.find(o=>o.id===rack.curing!.counter)!;
          const economy=e.state.economy??={hour:5,stock:{},short:{}};
          const stock=economy.stock[household.id]??={};stock.fish=5;
          const visit=(family:string)=>{
            const stop=itinerary.segments.find(g=>!g.path && g.target?.family===family)!;
            expect(stop,family).toBeDefined();
            (e as any).followRoutine(worker,itinerary,(itinerary.start+(stop.from+stop.to)/2)*60);
          };
          visit("fish-sorting");visit("fish-sorting");
          expect(stock.fish).toBe(0);
          const id=Object.keys(worker.inventory!).find(id=>id.startsWith("fish-") && worker.inventory![id]===5)!;
          expect(id).toBeDefined();
          const before=counter.inventory[id]??0;
          visit("drying-rack");
          expect(rack.curing).toMatchObject({fish:id,count:3,keeper:household.id});
          expect(worker.inventory![id]).toBe(2);
          visit("fish-counter");visit("fish-counter");
          expect(counter.inventory[id]).toBe(before+2);
          expect(worker.inventory![id]).toBeUndefined();
        }
      }
      const ask={state:e.state,world:e.world,household,day:1,client:()=>undefined,markets:true,inside:()=>undefined,below:()=>null};
      expect(findPlace("shore",ask)?.pos).toEqual({...member.landing,space:"outside"});
      expect(findPlace("yard",ask)?.pos).toEqual({...member.sorting,space:"outside"});
      expect(e.world.activitySites?.(member.owner)?.employment?.id).toBe(member.boatId);
      expect(e.world.activitySites?.(member.owner)?.employment?.kind).toBe("fishery");
      const gear=e.world.places.find(p=>p.id===member.gearId)!;
      const residence=e.world.places.find(p=>p.id===member.homeId)!;
      for(const destination of [gear.entrance,member.landing,member.nets,member.sorting,handling.sale]) {
        expect(e.world.blocked(destination.x,destination.y,"outside"),JSON.stringify(destination)).toBe(false);
        expect(route(residence.entrance,destination,(to,from)=>e.world.blocked(to.x,to.y,"outside") || !e.playerCanCross(from,to) ? Infinity : 1,{maxNodes:30000}).status,JSON.stringify(destination)).toBe("found");
      }
      const room=e.interiorOf(gear.id)!;
      expect(room.props.some(p=>p.kind==="bed" || p.kind==="mat")).toBe(false);
      if(profile.gearInterior) {
        expect(room.params.wallPattern).toBe(profile.gearInterior.wall);
        expect(room.params.floorPattern).toBe(profile.gearInterior.floor);
        expect(room.params.door).toBe(profile.gearInterior.door);
      }
    }
    const member=plan.waterfront!.members.find(m=>m.owner==="player")!;
    // The day may open indoors, and a walk by coordinates stays in the room it starts in.
    e.state.player.pos={...e.world.places.find(p=>p.id===member.homeId)!.entrance,space:"outside"};
    expect(await a.call("goto",{...member.landing})).toMatch(/^ARRIVED/);
    expect(await a.call("goto",{target:member.catchId})).toMatch(/^ARRIVED/);
    expect(await a.call("inspect",{target:member.catchId})).toContain(`"${e.inspect(member.catchId)!.name}"`);
    if(member.launch.pier) {
      const {water,direction}=member.launch;
      expect(await a.call("goto",{x:water.x-direction.x,y:water.y-direction.y})).toMatch(/^ARRIVED/);
      expect(await a.call("act",{command:{type:"interact",target:member.boatId,action:"launch"}})).toMatch(/climb in/);
      expect(e.state.player.afloat).toBe("boat");
    }
    if(profile.revision===6) {
      process.stdout.write(`${query}: ${plan.waterfront!.members.length} fishing households; ${profile.id}; agent reached and inspected ${profile.practice!.catch.toLowerCase()}\n`);
      return;
    }
    const resolved=resolveSetting(`Fisher in ${query}`,"fishing-waterfront-review");
    if("error" in resolved)throw Error(resolved.error);
    const previous=await startAgent({setting:{...resolved.setting,worksiteRevision:4},seed:"fishing-waterfront-review"},new RunRecord({mode:"run"}));
    try {
      const oldHome=previous.engine.world.places.find(p=>p.owner==="player" && p.claim==="waterfront-home")!;
      const oldPlan=(previous.engine.world as import("../src/world/v3/generate").SettlementWorld).planOf(oldHome.id.split("-waterfront-")[0])!;
      const old=oldPlan.waterfront!.members.find(m=>m.owner==="player")!;
      expect(old.handling).toBeUndefined();
      const walk=(engine:typeof e,from:typeof member.landing,to:typeof member.sorting)=>
        route(from,to,(q,p)=>engine.world.blocked(q.x,q.y,"outside") || !engine.playerCanCross(p,q) ? Infinity : 1,{maxNodes:30000});
      const before=walk(previous.engine,old.landing,old.sorting),after=walk(e,member.landing,member.sorting);
      expect(before.status).toBe("found");
      expect(after.status).toBe("found");
      expect(after.path.length).toBeLessThan(before.path.length);
      process.stdout.write(`${query}: catch-carrying route ${before.path.length} → ${after.path.length} paces\n`);
    } finally {previous.runtime.dispose();}
  } finally {a.runtime.dispose();}
},60000);

it("draws fishing practice from climate, date and tools rather than region",()=>{
  const base=resolveSetting("Fisher in Lagos 1700","fishing-practice");
  if("error" in base)throw Error(base.error);
  const s=base.setting;
  expect(hullWeights({...s,year:-60000})).toEqual({});
  expect(Object.keys(hullWeights({...s,year:-20000}))).not.toContain("plank");
  expect(hullWeights({...s,climate:"arid",year:-2000}).reed).toBeGreaterThan(0);
  expect(hullWeights({...s,climate:"tundra",year:1000}).hide).toBeGreaterThan(0);
  expect(methodWeights({...s,year:-20000},"river",false).seine).toBeUndefined();
  const methods=new Set(Array.from({length:40},(_,i)=>fishingPractice(s,"sea",`h${i}`).method));
  expect(methods.size).toBeGreaterThan(2);
  const dawn=catchOf(s,{water:"sea",method:"net",hull:"plank",crew:2},"spring",6,0.5);
  const noon=catchOf(s,{water:"sea",method:"net",hull:"plank",crew:2},"spring",13,0.5);
  expect(dawn.factor).toBeGreaterThan(noon.factor);
  expect(catchOf({...s,climate:"boreal"},{water:"lake",method:"line",crew:1},"winter",6,0.5).line).toMatch(/cold/);
});

it("takes the household boat out to fish, for NPCs and the player, where no region was written",async()=>{
  const a=await startAgent({setting:"Fisher in Lagos 1700",seed:"fishing-explore"},new RunRecord({mode:"run"}));
  try {
    const e=a.engine,w=e.world as import("../src/world/v3/generate").SettlementWorld;
    expect(waterfrontFor(e.world.pack.setting!)).toBeUndefined();
    const home=e.world.places.find(p=>p.owner==="player" && p.claim==="waterfront-home")!;
    const plan=w.planOf(home.id.split("-waterfront-")[0])!;
    expect(plan.waterfront!.profile).toBe("fishing-landing");
    const wet=(p:{x:number;y:number})=>waterDepthAt(e.world.topography!,p.x+.5,p.y+.5)>.2;
    for(const m of plan.waterfront!.members) {
      expect(m.practice?.hull).toBeDefined();
      expect(m.grounds!.length).toBeGreaterThan(0);
      expect(m.grounds!.every(wet)).toBe(true);
    }
    const sailing=plan.waterfront!.members.find(m=>m.owner!=="player" && e.world.itinerary?.(m.owner));
    if(sailing) {
      const it=e.world.itinerary!(sailing.owner)!,out=it.segments.find(g=>g.boat && g.activity==="fish" && !g.path)!;
      expect(wet(out.pos)).toBe(true);
      const worker=e.state.actors.find(x=>x.id===sailing.owner)!;
      (e as any).followRoutine(worker,it,(it.start+(out.from+out.to)/2)*60);
      expect(worker.afloat).toBe("boat");
      expect(e.state.objects.find(o=>o.id===sailing.boatId)?.away).toBe(true);
    }
    let today=e.workPlan()!;
    expect(today.steps.map(s=>s.at)).toEqual(["gear","grounds","yard"]);
    expect(today.steps.every(s=>!s.task.includes("{"))).toBe(true);
    await a.call("goto",{x:today.door!.x,y:today.door!.y});
    await a.call("act",{command:e.workHere()!.command});
    today=e.workPlan()!;
    expect(today.where).toBe("your boat");
    await a.call("goto",{x:today.door!.x,y:today.door!.y});
    const boat=e.state.objects.find(o=>o.owner==="player" && o.id.endsWith("-boat"))!;
    expect(await a.call("act",{command:{type:"interact",target:boat.id,action:"launch"}})).toMatch(/climb in/);
    expect(e.state.player.afloat).toBe("boat");
    today=e.workPlan()!;
    expect(today.where).toBe("the fishing grounds");
    await a.call("goto",{x:today.door!.x,y:today.door!.y});
    const card=(e as any).waitingCard();
    if(card)await a.call("act",{command:{type:"choose",card,choice:1}});
    expect(await a.call("act",{command:e.workHere()!.command})).toMatch(/catch/);
    expect(e.state.economy!.work!.catch).toBeGreaterThan(0);
    today=e.workPlan()!;
    expect(today.steps[2].task).toBe("Land the catch and set aside the landlord's share");
    await a.call("goto",{x:today.door!.x,y:today.door!.y});
    expect(e.state.player.afloat).toBeUndefined();
    expect(boat.away).toBeUndefined();
    const landing=(e as any).waitingCard();
    if(landing)await a.call("act",{command:{type:"choose",card:landing,choice:0}});
    const settled=await a.call("act",{command:e.workHere()!.command});
    // A household with its own fish counter sorts and sells the catch by hand.
    const store=e.state.households!.find(h=>h.members.includes("player"))!.storeId;
    if(e.state.objects.find(o=>o.id===`${store}-counter`)?.prop==="fishCounter") expect(settled).toMatch(/sorting trays/);
    else {
      expect(settled).toMatch(/A tenth of the catch goes to the landlord/);
      expect(settled).toMatch(/fish buyer pays you/i);
    }
  } finally {a.runtime.dispose();}
},120000);

it.each(["Lagos 1700","Tokyo 1800"])("keeps track of the catch from boat to buyer in %s",async(place)=>{
  const edo=place==="Tokyo 1800";
  const a=await startAgent({setting:`Fisher in ${place}`,seed:edo ? "fishing-waterfront-review" : "fishing-explore"},new RunRecord({mode:"run"}));
  try {
    const e=a.engine;
    let today=e.workPlan()!;
    await a.call("goto",{x:today.door!.x,y:today.door!.y});
    await a.call("act",{command:e.workHere()!.command});
    today=e.workPlan()!;
    await a.call("goto",{x:today.door!.x,y:today.door!.y});
    const boat=e.state.objects.find(o=>o.owner==="player" && o.id.endsWith("-boat"))!;
    expect(a.runtime.verbs().primary?.label).toBe("Take the boat out");
    await a.call("act",{command:{type:"interact",target:boat.id,action:"launch"}});
    today=e.workPlan()!;
    await a.call("goto",{x:today.door!.x,y:today.door!.y});
    const card=(e as any).waitingCard();
    if(card)await a.call("act",{command:{type:"choose",card,choice:1}});
    expect(e.fishingHere()).toBeDefined();
    expect(e.validate({type:"fish",caught:[{id:"stone",kg:1}],minutes:60})).toBe("That is not a fish.");
    const fish=edo ? "fish-crucian-carp" : "fish-sardine", big=edo ? "fish-reed-ghost" : "fish-grey-mullet";
    if(!edo)e.state.player.inventory["fish-perch"]=1;
    const caught=[{id:fish,kg:.1},{id:fish,kg:.12},{id:"shell",kg:.1},{id:big,kg:edo ? 9 : 2.4}];
    expect(await a.call("act",{command:{type:"fish",caught,minutes:90}})).toMatch(/land 3 fish/);
    expect(e.state.player.inventory[fish]).toBe(2);
    expect(e.state.player.inventory.shell).toBeGreaterThan(0);
    expect(e.state.fishLog!.shell).toBeUndefined();
    expect(e.state.fishLog![big]).toEqual({n:1,best:edo ? 9 : 2.4});
    if(!edo)expect(e.state.events.some(v=>/Your first ever sardine and grey mullet/.test(v.text))).toBe(true);
    today=e.workPlan()!;
    await a.call("goto",{x:today.door!.x,y:today.door!.y});
    const landing=(e as any).waitingCard();
    if(landing)await a.call("act",{command:{type:"choose",card:landing,choice:0}});
    const coin=e.state.player.inventory.coin??0;
    const result=await a.call("act",{command:e.workHere()!.command});
    if(edo) {
      expect(result).toMatch(/sorting trays/);
      const rack=e.state.objects.find(o=>o.owner==="player" && o.curing)!;
      const stand=e.state.objects.find(o=>o.id===rack.curing!.counter)!;
      const seller=e.state.actors.find(v=>v.stockroom===stand.id)!;
      const p=e.state.player;
      expect(p.inventory[big]).toBe(1);
      expect(p.inventory[fish]).toBe(2);
      expect(await a.call("goto",{target:rack.id})).toMatch(/^ARRIVED/);
      const salt=rack.inventory.salt!;
      const hang={type:"interact",target:rack.id,action:"salt-fish",item:fish} as const;
      expect(e.validate(hang)).toBeUndefined(); e.execute(hang);
      expect(rack.inventory.salt).toBe(salt-1);
      expect(rack.curing).toMatchObject({fish,count:2,keeper:"player"});
      expect(p.inventory[fish]).toBe(0);
      const collect={type:"interact",target:rack.id,action:"gather-fish"} as const;
      expect(e.validate(collect)).toMatch(/drying/);
      expect(await a.call("goto",{target:stand.id})).toMatch(/^ARRIVED/);
      const shop=e.shopOf(seller.id)!;
      expect(shop).toBeDefined();
      const local=Object.keys(shop.stock).find(id=>id.startsWith("fish-"))!, price=e.buyPrice(local,seller.id), before=stand.inventory[local]!;
      p.inventory.coin=price;
      const buy={type:"deal",target:seller.id,give:{coin:price},take:{[local]:1}} as const;
      expect(e.validate(buy)).toBeUndefined(); e.execute(buy);
      expect(stand.inventory[local]).toBe(before-1);
      expect(p.inventory.coin).toBe(0);
      expect(await a.call("goto",{target:rack.id})).toMatch(/^ARRIVED/);
      e.advance(Math.max(0,rack.curing!.ready!-e.state.clock));
      expect(e.validate(collect)).toBeUndefined(); e.execute(collect);
      expect(p.inventory["dried-"+fish]).toBe(2);
      expect(p.inventory[big]).toBe(1);
      expect(e.validate(collect)).toBeTruthy();
      return;
    }
    const store=e.state.households!.find(h=>h.members.includes("player"))!.storeId;
    if(e.state.objects.find(o=>o.id===`${store}-counter`)?.prop==="fishCounter") {
      expect(result).toMatch(/sorting trays/);
      expect(e.state.player.inventory[fish]).toBe(2);
      return;
    }
    expect(result).toMatch(/buys the rest of the catch/);
    expect(e.state.player.inventory["fish-perch"]).toBe(1);
    expect(e.state.player.inventory[fish]).toBeUndefined();
    expect(e.state.player.inventory[big]).toBeUndefined();
    expect(e.state.player.inventory.coin??0).toBeGreaterThan(coin);
  } finally {a.runtime.dispose();}
},120000);

it("sends the catch to buyers, dues or kin, and keeps it by the climate, from capabilities and date",()=>{
  const base=resolveSetting("Fisher in Lagos 1700","fishing-fate");
  if("error" in base)throw Error(base.error);
  const s=base.setting;
  expect(catchFate(s)).toMatchObject({sold:true,buyer:"the fish buyer",owed:{to:"the landlord"}});
  expect(catchFate({...s,year:-8000})).toEqual({sold:false,buyer:"your kin"});
  expect(catchFate({...s,year:1900}).owed).toBeUndefined();
  expect(preserveOf({...s,year:1900},"sea","a")).toBe("fresh");
  const kept=(o:Partial<WorldSetting>,water:"sea"|"river")=>Array.from({length:40},(_,i)=>preserveOf({...s,...o},water,`town-${i}`));
  const nile=kept({climate:"arid",year:-2000},"river");
  expect(nile.filter(p=>p==="sun-dry").length).toBeGreaterThan(30);
  expect(kept({climate:"tundra",year:-8000},"sea").every(p=>["wind-dry","smoke","fresh"].includes(p))).toBe(true);
  const seine={water:"river" as const,method:"seine" as const,hull:"reed" as const,crew:4},fate=catchFate(s);
  expect(crewRole(seine,fate,0,40,true,0.1)).toBe("boat");
  expect(crewRole(seine,fate,2,9,false,0.9)).toBe("child");
  const rolls=Array.from({length:100},(_,i)=>i/100);
  const women=rolls.map(r=>crewRole(seine,fate,1,30,true,r)),men=rolls.map(r=>crewRole(seine,fate,1,30,false,r));
  expect(women.filter(r=>r==="gut" || r==="sell").length).toBeGreaterThan(70);
  expect(men.filter(r=>r==="haul").length).toBeGreaterThan(70);
  expect(crewRole(seine,{sold:false,buyer:"your kin"},1,30,true,0.1)).toBe("gut");
});

it("puts a fishing household's members to shore work and dries the catch on a rack",async()=>{
  const a=await startAgent({setting:"Fisher in Nile valley 2000 BCE",seed:"fishing-explore"},new RunRecord({mode:"run"}));
  try {
    const e=a.engine,w=e.world as import("../src/world/v3/generate").SettlementWorld;
    const home=e.world.places.find(p=>p.owner==="player" && p.claim==="waterfront-home")!;
    const plan=w.planOf(home.id.split("-waterfront-")[0])!;
    expect(plan.waterfront!.preserve).toBe("sun-dry");
    const racks=plan.waterfront!.members.flatMap(m=>m.process ? [e.state.objects.find(o=>o.id===m.process!.id)!] : []);
    expect(racks.length).toBeGreaterThan(0);
    expect(racks.every(o=>o.prop==="dryingRack" && o.sprite.startsWith("study-propb-drying-rack-"))).toBe(true);
    const labels=[...plan.stations.values()].flat().map(st=>st.label);
    for(const shore of ["Hauling the seine ropes from the bank","Gutting and sorting the catch","Carrying bait and baskets at the landing",
      "Keeping the birds off the drying fish","Splitting fish and laying them out to dry","Counting out the share owed to the landlord"])
      expect(labels,shore).toContain(shore);
    const usable=CARDS.filter(c=>c.fishing && (e as any).usableCard(c)).map(c=>c.id);
    expect(usable).toContain("fishing-short-share");
    expect(usable).toContain("fishing-rival-crew");
    expect(usable).not.toContain("fishing-hungry-kin");
    const fits=CARDS.filter(c=>c.slot==="gather-3" && (e as any).usableCard(c));
    expect(fits.some(c=>c.fishing)).toBe(true);
  } finally {a.runtime.dispose();}
},120000);

it("sends NPC hunters out to the far country and home with the kill",async()=>{
  const a=await startAgent({setting:"Hunter in Normandy 9000 BCE",seed:"hunt-probe"},new RunRecord({mode:"run"}));
  try {
    const e=a.engine;
    const hunters=e.state.actors.filter(x=>livelihoodOf(e.world.pack,x)?.activity==="Looking for game" && x.id!=="player");
    expect(hunters.length).toBeGreaterThan(0);
    const segs=hunters.flatMap(h=>e.world.itinerary?.(h.id)?.segments ?? []);
    expect(segs.some(s=>s.activity==="hunt" && !s.path)).toBe(true);
    expect(segs.some(s=>s.label==="Carrying the kill home" && s.carry==="meat")).toBe(true);
    expect(e.state.households!.some(h=>h.makes?.includes("hide") && !h.members.includes("player"))).toBe(true);
  } finally {a.runtime.dispose();}
},120000);

it("puts the rifle in a guerrilla's hands", () => {
  const a = { inventory: { rifle: 1 }, origin: { livelihood: "guerrilla" } } as never;
  expect(personalItem(a)).toBe("rifle");
});

it("gathers individual handfuls by hand and finishes the same basket on the work button", () => {
  const start = resolveSetting("A gatherer in Neolithic Europe, 5000 BCE", "gather-basket");
  if ("error" in start) throw Error(start.error);
  const e = smallSession({...start.setting,season:"spring"}), s=e.state;
  const p=s.player, store=s.objects.find(o=>o.id===s.households![0].storeId)!;
  const pos=(x:number,y:number)=>({x,y,space:"outside"});
  Object.assign(e.world,{blocked:()=>false,canCross:()=>true});
  p.pos=pos(20,40); store.pos=pos(20,41);
  const patch={id:"resource-26-40",name:"Wild greens",kind:"tree" as const,sprite:"ecology-greens",pos:pos(26,40),
    inventory:{greens:6},resource:{item:"greens",capacity:6,regrowSeconds:86400,seasons:["spring"],readyAt:0}};
  s.objects.push(patch,{...patch,id:"unripe",name:"Berry patch",inventory:{berries:0},resource:{...patch.resource,item:"berries",seasons:["summer"]}});
  let i=0;
  const act=(command:Parameters<Engine["validate"]>[0])=>{
    const result=e.act({actionId:`forage-${++i}`,expectedRevision:s.revision,command});
    expect(result.status,result.reason).toBe("completed");
  };
  for(let x=20;x<25;x++) act({type:"move",dx:1,dy:0});
  act(e.workHere()!.command);
  const card=e.cards.at(-1)!.choose!;
  expect(card.choices.map(c=>c.label)).toEqual(["Wild greens"]);
  act({type:"choose",card:card.card,choice:0});
  act(e.workHere()!.command);
  expect(p.basket).toEqual({item:"greens",count:1});
  expect(patch.inventory.greens).toBe(5);
  const pilot=new Autopilot({kind:"workday",workPass:e.workPlan()!.gather!.id},e);
  for(let n=0;n<150;n++){
    const step=pilot.next();
    if("route" in step) for(const q of step.route) act({type:"move",dx:q.x-p.pos.x,dy:q.y-p.pos.y});
    if("command" in step) act(step.command);
    if("done" in step) break;
  }
  expect(p.basket).toBeUndefined();
  expect(store.inventory.greens).toBe(6);
  expect(patch.inventory.greens).toBe(0);
  expect(s.today?.made.greens).toBe(6);
});

it("shows a visiting gatherer on their outing in the furnished settlement", () => {
  const start = resolveSetting("A gatherer in Purnia, 6500 BCE", "gather-basket");
  if ("error" in start) throw Error(start.error);
  const { world } = createSettingSession(start.setting, "gather-basket");
  const id = "visiting-gatherer";
  const route = { start:360, period:1440, segments:[{ from:0, to:24, pos:world.spawn, activity:"gather" as const, label:"Picking fruit" }] };
  world.outing = { actor:id, route, tick:()=>{} };
  expect(world.itinerary!(id)).toBe(route);
  expect(world.routinePending!(id)).toBe(false);
  expect(world.dormant!(id)).toBe(false);
});

it("keeps introduced Nile perch out of historical Lake Victoria catches",()=>{
  const lake={lat:-2.5,lon:32.9,climate:"tropical",culture:"east-southern-african"} as const;
  const names=(year:number)=>fishOf({...lake,year},"lake").map(f=>f.name);
  expect(names(1650)).toContain("Tilapia");
  expect(names(1650)).not.toContain("Nile perch");
  expect(names(2020)).toContain("Nile perch");
});

it("only spawns the reed ghost alone in deep water at a rainy dawn or dusk",()=>{
  const kinds=fishOf({climate:"temperate",culture:"east-asian"},"river");
  const setup={method:"net",water:"river",afloat:true,kinds,hour:6,run:1,season:"spring",rain:1,wind:0,snow:false,mist:false,finds:[],sets:{net:true,weir:false,pot:0}} as const;
  let seen=0;
  for(let i=0;i<400;i++) {
    const seed=String(i);
    const sim=new FishingSim({...setup,seed,finds:[]});
    for(const fish of sim.fish.filter(f=>f.kind.rarity==="legendary")) {
      expect(fish.kind.name).toBe("Reed ghost");
      expect(sim.fish.filter(f=>f.shoal===fish.shoal)).toHaveLength(1);
      expect(sim.depthAt(sim.shoals.find(s=>s.id===fish.shoal)!.y)).toBeGreaterThan(.55);
      seen++;
    }
    for(const conditions of [{hour:12},{rain:0}])
      expect(new FishingSim({...setup,...conditions,seed,finds:[]}).fish.some(f=>f.kind.rarity==="legendary")).toBe(false);
  }
  expect(seen).toBeGreaterThan(0);expect(seen).toBeLessThan(30);
});

it.runIf(!!process.env.FULL).each([
  ["Ea-nasir in Sumeria 1750 BCE","copper-ingot","barley-beer"],
  ["Merchant in Memphis 1800 BCE","grain","cloth-bolt"],
])("brings river cargo to the merchant and barters it in %s",async(prompt,good,other)=>{
  const {prepareConnectedStart}=await import("../src/runtime/map-travel");
  const seed="river-quay", resolved=resolveSetting(prompt,seed);
  if ("error" in resolved) throw Error(resolved.error);
  const e=await prepareConnectedStart(resolved.setting,seed);
  const counters=e.state.objects.filter(o=>o.quayStock);
  expect(counters.map(o=>o.quayStock!.item)).toEqual([good,other]);
  const counter=counters[0], seller=e.state.actors.find(a=>a.stockroom===counter.id)!;
  const source=e.state.objects.find(o=>o.id===counter.quayStock!.source)!;
  for(const stall of counters) {
    const x=Math.round((stall.pos.x+source.pos.x)/2), y=Math.round((stall.pos.y+source.pos.y)/2);
    expect(e.world.topography!(x,y).waterVisual!.distance).toBeGreaterThanOrEqual(0);
  }
  const before=counter.inventory[good]!, incoming=source.inventory[good]!;
  e.state.clock=7*3600-1; e.advance(48*60);
  const added=counter.inventory[good]!-before;
  expect(added).toBeGreaterThan(0);
  expect(source.inventory[good]).toBe(incoming-added);
  e.state.player.pos={...seller.pos};
  e.state.player.inventory.wool=12;
  const purchased=e.state.player.inventory[good]??0;
  const trade={type:"deal",target:seller.id,give:{wool:12},take:{[good]:1}} as const;
  expect(e.validate(trade)).toBeUndefined();e.execute(trade);
  expect(e.state.player.inventory[good]).toBe(purchased+1);
  expect(counter.inventory[good]).toBe(before+added-1);
  e.state.clock=19*3600;
  expect(e.shopOf(seller.id)).toBeUndefined();
},120000);

it("stands a card's quarrel at a real place and holds the card until the player walks up",async()=>{
  const a=await startAgent({setting:"Warrior in Oaxaca 1475",seed:"staged-card"},new RunRecord({mode:"run"}));
  try {
    const e=a.engine as any,t=e.trade();
    const usable=CARDS.filter(c=>c.slot==="warrior-train" && e.usableCard(c,t));
    expect(usable.map(c=>c.id)).toEqual(expect.arrayContaining(["warrior-meso-cacao","warrior-meso-captive"]));
    // No tavern in Mesoamerica before the pulquería, so the watch's brawl is never drawn.
    expect(e.usableCard(CARDS.find(c=>c.id==="watch-brawl")!,t)).toBe(false);
    const card=CARDS.find(c=>c.id==="warrior-meso-cacao")!,place=e.cardPlace("market",t);
    expect(place.label).toMatch(/^the /);
    e.state.economy.work={day:t.day,stage:0,card:card.id,place:place.label};
    expect(e.stage(card,place.pos,t)).toBe(true);
    const cast=e.state.actors.filter((x:{activity?:string})=>x.activity==="Arguing over the count");
    expect(cast).toHaveLength(2);
    expect(e.workPlan().scene.label).toBe(`Trouble at ${place.label}`);
    const asked=()=>e.cards.some((c:{choose?:{card:string}})=>c.choose?.card===card.id);
    e.stagedStep(e.state.clock);
    expect(asked()).toBe(false);
    e.state.player.pos={x:place.pos.x,y:place.pos.y+3,space:"outside"};
    e.stagedStep(e.state.clock);
    expect(asked()).toBe(true);
    expect(e.cards.find((c:{choose?:unknown})=>c.choose).text).toContain(place.label);
    e.state.economy.work={day:t.day,stage:0};
    e.stagedStep(e.state.clock);
    expect(e.staged).toBeUndefined();
  } finally {a.runtime.dispose();}
},120000);
