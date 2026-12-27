import { waterfrontFor } from "../src/content/settlements/waterfronts";
import { innProfiles, innTerms } from "../src/content/settlements/worksites/inns";
import { createSession, Runtime } from "../src/runtime/session";
import { describe, it, expect } from "vitest";
import { resolveSetting, settingFor as placeSetting } from "../src/content/geography/resolve";
import { places, placeById } from "../src/content/geography/places";
import { curatedStarts } from "../src/content/geography/curated-starts";
import {
  resolveCharacterContext,
  workAt,
} from "../src/content/characters/resolve";
import {
  characterLivelihood,
  characterSex,
} from "../src/content/characters/generate";
import { workplaceFor } from "../src/content/characters/workplace";
import { localLabel } from "../src/content/characters/officiant";
import { livelihoodById, livelihoods } from "../src/content/characters/livelihoods";
import { commonLivelihoods } from "../src/content/characters/livelihoods.generated";
import { processFor } from "../src/content/economy/processes";
import { propDefs } from "../src/content/props/catalog";
import { deskShare, isDeskJob } from "../src/content/characters/city-work";
import { requirementMet } from "../src/content/characters/requirements";
import { citySignatures } from "../src/content/characters/signatures";
import { localLabels } from "../src/content/characters/livelihood-labels.generated";
import { officiantsBySystem } from "../src/content/beliefs/officiants.generated";
import { characterStanding } from "../src/content/characters/resolve";

const settingFor = (q: string) => {
  const r = resolveSetting(q);
  if ("error" in r) throw Error(`${q}: ${r.error}`);
  return r.setting;
};
const PLACES = ["neolithic Anatolia", "medieval Normandy", "ancient Rome"];

describe("who does what in a settlement", () => {
  it("puts most of the workforce into producing food", () => {
    // Drawn evenly against dozens of specialist trades, food production was a
    // fiftieth of a village. A settlement that does not feed itself is the
    // single least plausible thing the generator produced. Counted by where
    // the work happens, not by a list of ids, so new food roles count too.
    const FOOD = new Set(["field", "pasture", "water", "wild"]);
    for (const q of PLACES) {
      const s = settingFor(q);
      const ctx = resolveCharacterContext(s);
      let fed = 0;
      for (let i = 0; i < 60; i++) {
        const l = characterLivelihood(s, "mix", `p${i}`, undefined, ctx, characterSex("mix", `p${i}`));
        if (FOOD.has(l.workplace ?? workplaceFor(l.activity))) fed++;
      }
      expect(fed / 60, q).toBeGreaterThan(0.4);
    }
  });

  it("fills more of a city's work with desk jobs as the years go on", () => {
    const share = (q: string) => {
      const ls = resolveCharacterContext(settingFor(q)).livelihoods.filter((l) => l.id !== "homemaker");
      const sum = (xs: typeof ls) => xs.reduce((n, l) => n + (l.weight ?? 0), 0);
      return sum(ls.filter((l) => isDeskJob(l.id))) / sum(ls);
    };
    const years = [1900, 1960, 1990, 2015].map((y) => share(`London ${y}`));
    years.forEach((got, i) => expect(got).toBeCloseTo(deskShare([1900, 1960, 1990, 2015][i]), 2));
    expect([...years].sort((a, b) => a - b)).toEqual(years);
    expect(share("London 1700")).toBeLessThan(0.05);
    const ids = (q: string) => new Set(resolveCharacterContext(settingFor(q)).livelihoods.map((l) => l.id));
    expect(ids("New York 1970").has("computer-operator")).toBe(true);
    expect(ids("New York 2015").has("computer-operator")).toBe(false);
    expect(ids("New York 1970").has("web-designer")).toBe(false);
    expect(ids("New York 2015").has("data-analyst")).toBe(true);
  });

  it("has women keep house and men hunt, mostly", () => {
    const s = settingFor("Jeddah 1643");
    const ctx = resolveCharacterContext(s);
    const draw = (sex: "female" | "male") =>
      Array.from({ length: 200 }, (_, i) => characterLivelihood(s, "home", `p${i}`, undefined, ctx, sex, "free", 35).id);
    const women = draw("female");
    expect(women.filter((id) => id === "homemaker").length / 200).toBeGreaterThan(0.2);
    expect(draw("male")).not.toContain("homemaker");
    expect(resolveCharacterContext({ ...s, settlement: "village" }).livelihoods.find((l) => l.id === "hunter")?.sexShare).toBeLessThan(0.2);
  });

  it("does not give every adult a different trade", () => {
    for (const q of PLACES) {
      const s = settingFor(q);
      const ctx = resolveCharacterContext(s);
      const drawn = new Set(
        Array.from({ length: 24 }, (_, i) =>
          characterLivelihood(s, "mix", `p${i}`, undefined, ctx, characterSex("mix", `p${i}`)).id,
        ),
      );
      expect(drawn.size, q).toBeLessThan(20);
    }
  });

  it("can staff the work its settlement profile asks for", () => {
    // The planner lays fields and pens on the strength of the profile; if no
    // livelihood works a field, it used to lay them for nobody.
    for (const q of PLACES) {
      const ctx = resolveCharacterContext(settingFor(q));
      expect(workAt(ctx, "field").length, `${q} field`).toBeGreaterThan(0);
    }
  });

  it("keeps a trade out of the centuries before it existed", () => {
    const ids = (q: string) =>
      new Set(resolveCharacterContext(settingFor(q)).livelihoods.map((l) => l.id));
    const neolithic = ids("neolithic Anatolia");
    for (const late of [
      "glazier", "cooper", "miller", "saddler", "beekeeper",
      "candle-maker", "soap-boiler", "sexton", "fellah",
    ])
      expect(neolithic.has(late), `${late} in neolithic Anatolia`).toBe(false);
  });

  it("matches the work to what the country supports", () => {
    // One boolean decided whether a place farmed, so the steppe, a rice
    // district and a fjord all drew the same village list in the same
    // proportions. Each should now lean on what it actually lives on.
    const share = (q: string, of: (id: string) => boolean) => {
      const s = settingFor(q);
      const ctx = resolveCharacterContext(s);
      let n = 0;
      for (let i = 0; i < 60; i++)
        if (of(characterLivelihood(s, "sub", `p${i}`, undefined, ctx, characterSex("sub", `p${i}`)).id))
          n++;
      return n / 60;
    };
    const herding = (id: string) => /herd|shepherd|drover/.test(id);
    expect(share("12th century Mongolia", herding), "steppe herding").toBeGreaterThan(0.25);
    expect(share("medieval Normandy", herding), "Normandy herding").toBeLessThan(0.25);
  });

  it("gives every livelihood somewhere to work", () => {
    const all = [...livelihoods, ...commonLivelihoods];
    expect(all.filter((l) => !l.activity.trim()).map((l) => l.id)).toEqual([]);
    // The four hand-written kits had activity strings missing from the table,
    // so a gatherer foraged at a workbench.
    for (const id of ["gatherer", "trader", "traveler", "craftsperson"]) {
      const l = all.find((x) => x.id === id)!;
      expect(workAt(
        resolveCharacterContext(settingFor("medieval Normandy")),
        (l.workplace ?? "workshop") as never,
      )).toBeDefined();
    }
  });
});

describe("what the work is called here", () => {
  it("gives the generic kits a local name where one is authored", () => {
    // A gatherer in Neolithic Europe is a honey finder and in Amazonia a
    // brazil-nut gatherer. The id, the workplace and the day are the same;
    // calling both of them "Gatherer" wastes what the game knows about them.
    const base = settingFor("medieval Normandy");
    const cases: [string, number, number, number, string][] = [
      ["craftsperson", 12.5, 41.9, 100, "Rome"],
      ["craftsperson", 116, 34, 1500, "Ming China"],
      ["craftsperson", 8.2, 46.8, 1750, "Switzerland"],
      ["gatherer", -60, -5, 1400, "Amazonia"],
      ["gatherer", 10, 48, -5000, "Neolithic Europe"],
      ["hunter", -95, 68, 1500, "the Arctic"],
    ];
    for (const [id, lon, lat, year, where] of cases) {
      const kit = livelihoods.find((l) => l.id === id)!;
      const s = { ...base, lon, lat, year };
      const drawn = new Set(
        Array.from({ length: 16 }, (_, i) => localLabel(kit, s, "label", `p${i}`)),
      );
      expect(drawn.has(kit.label), `${id} still generic in ${where}`).toBe(false);
      expect(drawn.size, `${id} in ${where} has one name only`).toBeGreaterThan(1);
    }
  });

  it("keeps a local name inside the country that supports it", () => {
    const base = settingFor("medieval Normandy");
    const fisher = livelihoods.find((l) => l.id === "fisher")!;
    // Landlocked Switzerland was producing whalers.
    const swiss = new Set(
      Array.from({ length: 24 }, (_, i) =>
        localLabel(fisher, { ...base, lon: 8.2, lat: 46.8, year: 1750 }, "w", `p${i}`),
      ),
    );
    expect([...swiss]).not.toContain("Whaler");
  });

  it("gives every livelihood a work process at props that exist", () => {
    const families = new Set(Object.values(propDefs).map((d) => d.family));
    for (const kit of [...livelihoods, ...commonLivelihoods]) {
      const p = processFor(kit);
      expect(p, kit.activity).toBeDefined();
      for (const st of p!.stations) expect(families, st).toContain(st);
    }
  });
});

it("gives every curated start the work its title names, not a random draw", () => {
  for (const c of curatedStarts) {
    const place = places.find((p) => p.id === c.placeId);
    if (!place) continue;
    const s = placeSetting(place, c.year);
    const context = resolveCharacterContext(s);
    const [a, b] = (["female", "male"] as const).map((sex) =>
      characterLivelihood(s, sex, "player", c.role, context, sex).id);
    expect(a, c.role).toBe(b);
  }
});

describe("work that needs what the place had", () => {
  const drawn = (q: string, n = 300) => {
    const s = settingFor(q);
    const ctx = resolveCharacterContext(s);
    return Array.from({ length: n }, (_, i) =>
      characterLivelihood(s, "need", `p${i}`, undefined, ctx, characterSex("need", `p${i}`), characterStanding(s, "need", `p${i}`)),
    );
  };
  const ids = (q: string) => new Set(drawn(q).map((l) => l.id));

  it("names only requirements it knows", () => {
    const s = settingFor("medieval Normandy");
    const used = [
      ...[...livelihoods, ...commonLivelihoods].flatMap((l) => [
        ...(l.requires ?? []),
        ...(l.labels ?? []).flatMap((v) => v.requires ?? []),
      ]),
      ...Object.values(localLabels).flatMap((vs) => vs.flatMap((v) => v.requires ?? [])),
    ];
    for (const r of new Set(used)) expect(() => requirementMet(r, s), r).not.toThrow();
  });

  it("keeps Old World animals, iron and print out of the pre-contact Americas", () => {
    // Cusco in 1450 drew horse herders; Tenochtitlan in 1500 had blacksmiths,
    // wool combers and a printer.
    for (const q of ["Cusco 1450", "Tenochtitlan 1500"]) {
      const here = ids(q);
      for (const id of ["horse-herder", "blacksmith", "printer", "wheelwright", "candle-maker", "shepherd", "ploughman", "oil-presser", "miller"])
        expect(here.has(id), `${id} in ${q}`).toBe(false);
    }
    expect(ids("Tenochtitlan 1500").has("wool-comber"), "wool in Tenochtitlan").toBe(false);
    expect(ids("Lima 1650").has("blacksmith"), "Lima after the conquest").toBe(true);
  });

  it("does not send early-modern European offices round the world", () => {
    // Benin City in 1600 was an eighth clerks and schoolteachers; Abbasid
    // Baghdad and Mughal Delhi were full of journeyman glaziers.
    const benin = ids("Benin City 1600");
    for (const id of ["clerk", "schoolteacher", "pharmacist", "shopkeeper", "printer", "glazier", "cabinetmaker", "journeyman"])
      expect(benin.has(id), `${id} in Benin`).toBe(false);
    for (const q of ["Baghdad 900", "Delhi 1650", "Timbuktu 1350"])
      expect(ids(q).has("journeyman"), `journeyman in ${q}`).toBe(false);
    const kano = ids("Kano 1850");
    for (const id of ["policeman", "postman", "milliner", "mill-worker", "nurse"])
      expect(kano.has(id), `${id} in Kano 1850`).toBe(false);
    expect(drawn("London 1600", 600).some((l) => l.id === "journeyman")).toBe(true);
  });

  it("keeps sea work on the sea and desert herds in the desert", () => {
    expect(ids("Timbuktu 1350").has("sea-fisher")).toBe(false);
    expect(ids("Athens 430 BCE").has("camel-herder")).toBe(false);
    expect(ids("12th century Mongolia").has("rice-farmer")).toBe(false);
    const kyoto = settingFor("Kyoto 1600");
    const fisher = livelihoods.find((l) => l.id === "fisher")!;
    const names = new Set(Array.from({ length: 40 }, (_, i) => localLabel(fisher, kyoto, "x", `p${i}`)));
    expect(names.has("Ama Diver"), "Ama divers inland").toBe(false);
  });

  it("gives a city the work it was known for", () => {
    const share = (q: string, of: RegExp) => {
      const all = drawn(q, 400);
      return all.filter((l) => of.test(l.id)).length / all.length;
    };
    // Manchester in 1840 drew more clerks than mill hands.
    expect(share("Manchester 1840", /^(mill-worker|power-loom-weaver|factory-hand)$/)).toBeGreaterThan(
      2 * share("Manchester 1840", /^clerk$/),
    );
    expect(share("Saint-Domingue 1780", /slave/)).toBeGreaterThan(0.4);
    const tenochtitlan = new Set(drawn("Tenochtitlan 1500").map((l) => l.label));
    expect(tenochtitlan.has("Canoe Paddler")).toBe(true);
  });

  it("points every signature at work and places that exist", () => {
    const placeIds = new Set(places.map((p) => p.id));
    for (const g of citySignatures) {
      for (const id of [...Object.keys(g.boost), ...Object.keys(g.labels ?? {})])
        expect(!!livelihoodById(id), `${g.id}: ${id}`).toBe(true);
      for (const p of g.scope.places ?? []) expect(placeIds.has(p), `${g.id}: ${p}`).toBe(true);
    }
  });

  it("keeps clergy a small share and lords out of the priesthood", () => {
    expect(Object.values(officiantsBySystem).flat().some((o) => /curaca/i.test(o.label))).toBe(false);
    for (const q of ["Tenochtitlan 1500", "Baghdad 900", "Cusco 1450"]) {
      const all = drawn(q, 400);
      const clergy = all.filter((l) => l.fromBeliefs).length / all.length;
      expect(clergy, q).toBeLessThan(0.05);
    }
  });
});

import {
  workplacesIn,
  localWorkContext,
  assignLocalWork,
} from "../src/world/v3/employment";
import { institutionFor } from "../src/content/characters/workplace";
import { generateCharacter } from "../src/content/characters/generate";
import { packForSetting } from "../src/content/geography/pack";
import { venueById } from "../src/content/venues";
import type { SettlementPlan, WorkSite } from "../src/world/v3/types";
import type { Actor, Place } from "../src/core/types";

const workPlan = () =>
  ({
    site: { id: "local" },
    places: [],
    plots: [],
    actors: [],
    venues: [],
    work: new Map(),
    slots: new Map(),
  }) as unknown as SettlementPlan;
const school = {
  id: "school",
  name: "The school",
  entrance: { x: 20, y: 20 },
  claim: "venue-venue.school",
  w: 5,
  h: 5,
  access: "public",
} as Place;
const workSite = (): WorkSite => ({
  home: { x: 0, y: 0 },
  work: { x: 1, y: 0 },
  social: { x: 0, y: 1 },
  water: { x: 1, y: 1 },
  label: "Working",
  offset: 0,
});

it("requires actual placed institutions, not a regional capability or a worker's title", () => {
  const pack = packForSetting(settingFor("Kyoto 1700"));
  const plan = workPlan();
  plan.venues = [
    {
      venue: venueById.get("venue.school")!,
      pos: school.entrance,
      placeId: school.id,
    },
  ];
  expect(workplacesIn(plan, pack)).toEqual([]);
  plan.places.push(school);
  plan.employment = workplacesIn(plan, pack);
  expect(plan.employment.some((o) => o.kind === "school")).toBe(true);
  const eligible = localWorkContext(plan, pack, "worker").livelihoods;
  expect(eligible.some((l) => l.id === "schoolteacher")).toBe(true);
  for (const missing of ["bank", "railway", "mine", "mill", "factory"])
    expect(
      eligible.some((l) => institutionFor(l) === missing),
      missing,
    ).toBe(false);
  // A domestic weaver or independent healer does not need a public institution.
  expect(eligible.some((l) => l.id === "weaver")).toBe(true);
});

it("caps institutional staffing, binds the destination, and preserves a displaced worker's identity", () => {
  const pack = packForSetting(settingFor("Kyoto 1700"));
  const plan = workPlan();
  plan.places.push(school);
  plan.venues = [
    {
      venue: venueById.get("venue.school")!,
      pos: school.entrance,
      placeId: school.id,
    },
  ];
  plan.employment = workplacesIn(plan, pack);
  for (let i = 0; i < 8; i++) {
    const id = `teacher-${i}`;
    const drawn = generateCharacter(
      pack.setting!,
      "local-work",
      id,
      34,
      "Schoolteacher",
    );
    const actor = { id, kind: "human", ...drawn } as Actor;
    const before = structuredClone(actor.origin!);
    const site = workSite();
    plan.work.set(id, site);
    assignLocalWork(plan, pack, "local-work", actor, site);
    plan.actors.push(actor);
    expect(actor.name).toBe(drawn.name);
    expect(actor.origin?.namePersonal).toBe(before.namePersonal);
    expect(actor.origin?.nameFamilies).toEqual(before.nameFamilies);
    if (site.employment?.kind === "school") {
      expect(actor.origin?.livelihood).toBe("schoolteacher");
      expect(actor.work).toEqual({ ...school.entrance, space: "outside" });
    } else expect(actor.origin?.livelihood).not.toBe("schoolteacher");
  }
  expect(
    [...plan.work.values()].filter((s) => s.employment?.kind === "school"),
  ).toHaveLength(2);
  expect(
    localWorkContext(plan, pack, "new-worker").livelihoods.some(
      (l) => l.id === "schoolteacher",
    ),
  ).toBe(false);
  // Rebinding oneself does not consume another post.
  const first = plan.actors[0];
  assignLocalWork(plan, pack, "local-work", first, plan.work.get(first.id)!);
  expect(first.origin?.livelihood).toBe("schoolteacher");
});

it("does not turn a generic meeting hall into every kind of institution", () => {
  const pack = packForSetting(settingFor("Oaxaca 1650"));
  const plan = workPlan();
  plan.places.push({
    ...school,
    id: "hall",
    claim: "civic-illustrative-public-hall",
    name: "Public meeting hall",
  });
  expect(workplacesIn(plan, pack)).toEqual([]);
  plan.places.push({
    ...school,
    id: "bank",
    claim: "landscape",
    name: "Bank",
    landUse: "downtown",
  });
  expect(workplacesIn(plan, pack).map((o) => o.kind)).toEqual(["bank"]);
});

it("leaves unpinned occupations and destinations unchanged", () => {
  const pack = packForSetting({
    ...settingFor("Kyoto 1700"),
    employmentRevision: undefined,
  });
  const plan = workPlan();
  const actor = {
    id: "legacy",
    kind: "human",
    ...generateCharacter(
      pack.setting!,
      "legacy",
      "legacy",
      34,
      "Schoolteacher",
    ),
  } as Actor;
  const site = workSite();
  const before = structuredClone({ actor, site });
  assignLocalWork(plan, pack, "legacy", actor, site);
  expect({ actor, site }).toEqual(before);
});

it("lets a placed school supply teaching work without bypassing writing capability", () => {
  for (const query of ["Oaxaca 1650", "neolithic Anatolia"]) {
    const pack = packForSetting(settingFor(query));
    const plan = workPlan();
    plan.places.push(school);
    plan.venues = [{ venue: venueById.get("venue.school")!, pos: school.entrance, placeId: school.id }];
    plan.employment = workplacesIn(plan, pack);
    const context = localWorkContext(plan, pack, "teacher");
    expect(context.livelihoods.some(l => l.id === "schoolteacher"), query).toBe(query === "Oaxaca 1650");
  }
});

it("staffs a caravanserai that stands and leaves innkeepers free where none does", () => {
  const pack = packForSetting(settingFor("Isfahan 1650"));
  const hire = (plan: SettlementPlan, id: string, role: string) => {
    const actor = { id, kind: "human", ...generateCharacter(pack.setting!, "sarai", id, 34, role) } as Actor;
    const site = workSite();
    plan.work.set(id, site);
    assignLocalWork(plan, pack, "sarai", actor, site);
    plan.actors.push(actor);
    return site.employment?.kind;
  };
  const without = workPlan();
  without.employment = workplacesIn(without, pack);
  expect(localWorkContext(without, pack, "x").livelihoods.some((l) => l.id === "innkeeper")).toBe(true);
  expect(hire(without, "inn", "Innkeeper")).toBeUndefined();

  const plan = workPlan();
  plan.places.push({ ...school, id: "sarai", claim: "worksite-persian-caravanserai", institution: "caravanserai",
    workCapacity: 2, workRoles: ["caravaneer", "innkeeper", "porter"] });
  plan.employment = workplacesIn(plan, pack);
  expect(hire(plan, "keeper", "Innkeeper")).toBe("caravanserai");
  expect(hire(plan, "porter", "Porter")).toBe("caravanserai");
  // Full: a third keeper keeps the trade and works on their own.
  expect(hire(plan, "keeper-2", "Innkeeper")).toBeUndefined();
  expect(plan.actors.at(-1)!.origin?.livelihood).toBe("innkeeper");
});

it("prefers a worker's own holding to a nearer neighbour's field", () => {
  const pack = packForSetting(settingFor("medieval Normandy"));
  const plan = workPlan();
  const actor = { id: "farmer", kind: "human", ...generateCharacter(pack.setting!, "holding", "farmer", 34, "Farmer") } as Actor;
  plan.plots = [
    { id: "near-field", kind: "field", owner: "neighbour", access: { x: 1, y: 0 }, x: 1, y: 1, w: 3, h: 3 },
    { id: "own-field", kind: "field", owner: actor.id, access: { x: 20, y: 0 }, x: 20, y: 1, w: 3, h: 3 },
  ];
  plan.employment = workplacesIn(plan, pack);
  const site = workSite();
  plan.work.set(actor.id, site);
  assignLocalWork(plan, pack, "holding", actor, site);
  expect(site.employment?.id).toBe("own-field");
});

import { worksitesFor, worksiteProfiles } from "../src/content/settlements/worksites";
import { buildingModels } from "../src/content/graphics/models";

it("scopes worksite forms by date and place, without turning metallurgy into local ore", () => {
  const base = settingFor("Rome 150");
  const at = (lon:number,lat:number,year:number,settlement=base.settlement) =>
    worksitesFor({...base,lon,lat,year,settlement,worksiteRevision:1});
  expect(at(12.5,41.9,150).map(p=>p.id)).toEqual(["roman-mill"]);
  expect(at(36.3,33.5,1250).some(p=>p.id==="bimaristan")).toBe(true);
  expect(at(-99.1,19.4,1500).some(p=>p.kind==="hospital")).toBe(false);
  expect(at(-99.1,19.4,1650).some(p=>p.id==="colonial-hospital")).toBe(true);
  expect(at(139.7,35.7,1722).some(p=>p.kind==="hospital")).toBe(false);
  expect(at(139.7,35.7,1723).some(p=>p.id==="edo-infirmary")).toBe(true);
  expect(at(-5.3,50.2,1750).some(p=>p.id==="cornish-adit")).toBe(true);
  expect(at(-5.3,50.2,1850).some(p=>p.id==="cornish-mine")).toBe(true);
  expect(at(-65.75,-19.58,1500).some(p=>p.kind==="mine")).toBe(false);
  expect(at(-65.75,-19.58,1650).some(p=>p.id==="andean-silver")).toBe(true);
  expect(at(12.5,41.9,150).some(p=>p.kind==="mine")).toBe(false);
  expect(at(139.7,35.7,1800,"camp")).toEqual([]);
  for (const p of worksiteProfiles) {
    expect(buildingModels[p.frame],p.id).toBeDefined();
    expect(buildingModels[p.outbuilding.frame],p.id).toBeDefined();
    expect(p.sources.every(s=>s.startsWith("https://")),p.id).toBe(true);
  }
});

it("enables and caps hospital work only after a ward has actually fitted", () => {
  const pack = packForSetting(settingFor("Damascus 1250")), plan = workPlan();
  expect(localWorkContext(plan,pack,"attendant").livelihoods.some(l=>l.id==="hospital-attendant")).toBe(false);
  plan.places.push({...school,id:"ward",name:"Bimaristan",claim:"worksite-bimaristan",institution:"hospital",workCapacity:5});
  plan.employment=workplacesIn(plan,pack);
  expect(localWorkContext(plan,pack,"attendant").livelihoods.some(l=>l.id==="hospital-attendant")).toBe(true);
  for(let i=0;i<5;i++) plan.work.set(`staff-${i}`,{...workSite(),employment:{id:"ward",kind:"hospital",label:"Bimaristan"}});
  expect(localWorkContext(plan,pack,"sixth").livelihoods.some(l=>l.id==="hospital-attendant")).toBe(false);
  expect(localWorkContext(plan,pack,"staff-0").livelihoods.some(l=>l.id==="hospital-attendant")).toBe(true);
  plan.work.delete("staff-0");
  expect(localWorkContext(plan,pack,"sixth").livelihoods.some(l=>l.id==="hospital-attendant")).toBe(true);
  plan.work.set("office-worker", {...workSite(), employment:{id:"ward",kind:"administration",label:"Bimaristan"}});
  expect(localWorkContext(plan,pack,"sixth").livelihoods.some(l=>l.id==="hospital-attendant")).toBe(true);
});

it("does not send coal miners to a metal mine or give every miner obsidian", () => {
  const s=settingFor("London 1850"), pack=packForSetting(s), plan=workPlan();
  plan.places.push({...school,id:"metal-mine",name:"Metal mine",claim:"worksite-cornish-mine",institution:"mine",workRoles:["miner"],workCapacity:8});
  plan.employment=workplacesIn(plan,pack);
  const ctx=localWorkContext(plan,pack,"miner");
  expect(ctx.livelihoods.some(l=>l.id==="miner")).toBe(true);
  expect(ctx.livelihoods.some(l=>l.id==="coal-miner")).toBe(false);
  expect(generateCharacter(s,"local-work-review","miner",34,"Miner",undefined,undefined,undefined,undefined,undefined,ctx).inventory.obsidian).toBeUndefined();
});


it("separates processing work from domestic crafts and preserves revision-one worlds", () => {
  const s=settingFor("London 1650"), pack=packForSetting(s), plan=workPlan();
  const ctx=localWorkContext(plan,pack,"worker");
  for (const id of ["potter","brickmaker","dyer","fuller","tanner"])
    expect(ctx.livelihoods.some(l=>l.id===id),id).toBe(false);
  for (const id of ["weaver","spinner","leatherworker"])
    expect(ctx.livelihoods.some(l=>l.id===id),id).toBe(true);
  plan.places.push({...school,id:"tannery",name:"Tannery",claim:"worksite-european-tannery",institution:"tannery",workCapacity:2,workRoles:["tanner"]});
  plan.employment=workplacesIn(plan,pack);
  expect(localWorkContext(plan,pack,"worker").livelihoods.some(l=>l.id==="tanner")).toBe(true);
  expect(localWorkContext(plan,pack,"worker").livelihoods.some(l=>l.id==="dyer")).toBe(false);
  for(let i=0;i<2;i++) plan.work.set(`tanner-${i}`,{...workSite(),employment:{id:"tannery",kind:"tannery",label:"Tannery"}});
  expect(localWorkContext(plan,pack,"worker").livelihoods.some(l=>l.id==="tanner")).toBe(false);
  expect(localWorkContext(workPlan(),packForSetting({...s,worksiteRevision:1}),"worker").livelihoods.some(l=>l.id==="tanner")).toBe(true);
});

it("keeps processing profiles regional, dated and outside old generator revisions", () => {
  const s=settingFor("London 1650");
  expect(worksitesFor({...s,worksiteRevision:1}).some(p=>p.revision===2)).toBe(false);
  expect(worksitesFor(s).some(p=>p.id==="european-brickyard")).toBe(true);
  expect(worksitesFor({...s,year:1000}).some(p=>p.kind==="brickworks")).toBe(false);
  expect(worksitesFor({...s,year:1950}).some(p=>p.revision===2)).toBe(false);
  expect(worksitesFor({...s,lon:139.7,lat:35.7}).find(p=>p.kind==="pottery")?.frame).toBe("worksite-japanese-pottery");
  expect(worksitesFor({...s,lon:-96.7,lat:17.1}).find(p=>p.kind==="pottery")?.frame).toBe("worksite-colonial-pottery");
  expect(worksitesFor(s).some(p=>p.kind==="limeworks")).toBe(false);
  expect(worksitesFor({...s,lon:-1.8,lat:53.2}).some(p=>p.kind==="limeworks")).toBe(true);
});


it("gives Africa, Asia, the Americas and Oceania their own worksites", () => {
  const base=settingFor("London 1650");
  const at=(lon:number,lat:number,year:number)=>worksitesFor({...base,lon,lat,year}).map(p=>p.id);
  expect(at(8.5,12,1700)).toEqual(expect.arrayContaining(["west-african-bloomery","kano-dye-pits","west-african-strip-looms","west-african-pottery"]));
  expect(at(83,25.3,1750)).toEqual(expect.arrayContaining(["indian-smithy","indian-weavers-shed","indian-pottery","indian-dye-yard","indian-ghani","indian-gur-works","mughal-sarai"]));
  expect(at(118.6,24.9,1300)).toEqual(expect.arrayContaining(["chinese-salt-boiling","junk-yard","chinese-dragon-kiln","chinese-smithy","chinese-sugar-works","chinese-dye-works"]));
  expect(at(51.7,32.6,1600)).toEqual(expect.arrayContaining(["persian-caravanserai","west-asian-glasshouse"]));
  expect(at(28.9,41,1600)).toContain("ottoman-han");
  expect(at(-59.6,13.1,1700)).toContain("caribbean-sugar-works");
  expect(at(-72,-13.5,1500)).toEqual(expect.arrayContaining(["maras-salt-terraces","andean-pottery"]));
  expect(at(-102.6,22.8,1700)).toContain("zacatecas-silver");
  expect(at(30.9,-20.3,1300)).toContain("great-zimbabwe-gold");
  expect(at(39.2,-6.2,1500)).toContain("dhow-yard");
  expect(at(-159.6,21.9,1880)).toEqual(expect.arrayContaining(["hawaiian-salt-pans","hawaiian-sugar-mill"]));
  expect(at(100,13.8,1400)).toContain("southeast-asian-kiln");
  expect(at(-76.5,38,1750)).toContain("chesapeake-tobacco-barn");
  expect(at(138.9,36.3,1900)).toContain("japanese-filature");
  expect(worksitesFor({...base,lon:138.9,lat:36.3,year:1900,settlement:"village"}).some(p=>p.kind==="factory")).toBe(false);
  // No British factory shed, and no essential forge where smiths keep household shops.
  expect(worksitesFor({...base,year:1960,settlement:"city"}).some(p=>p.kind==="factory")).toBe(false);
  expect(at(-0.1,51.5,1500).some(id=>id.endsWith("smithy"))).toBe(false);
});

it("sends smiths, salt workers, oil pressers and weavers to their worksite only where one is authored", () => {
  const kit=(id:string)=>[...livelihoods,...commonLivelihoods].find(l=>l.id===id)!;
  for (const [id,kind] of [["smith","forge"],["salt-worker","saltworks"],["oil-presser","oilpress"],["weaver","weaving"],["potter","pottery"]] as const) {
    expect(institutionFor(kit(id),true),id).toBe(kind);
    expect(institutionFor(kit(id),false),id).not.toBe(kind);
  }
  const kano=packForSetting(settingFor("Kano 1700"));
  expect(localWorkContext(workPlan(),kano,"smith").livelihoods.some(l=>l.id==="smith"||l.id==="blacksmith")).toBe(false);
  const plan=workPlan();
  plan.places.push({...school,id:"forge",name:"Smithy",claim:"worksite-west-african-bloomery",institution:"forge",workCapacity:3,workRoles:["smith","blacksmith","ironworker","bronze-caster"]});
  plan.employment=workplacesIn(plan,kano);
  expect(localWorkContext(plan,kano,"smith").livelihoods.some(l=>l.id==="smith"||l.id==="blacksmith")).toBe(true);
});

it("keeps domestic craft work available where processing profiles are not yet authored", () => {
  const pack=packForSetting(settingFor("Kyiv 1500"));
  const ctx=localWorkContext(workPlan(),pack,"craft-worker");
  for(const id of ["potter","dyer","tanner"])
    expect(ctx.livelihoods.some(l=>l.id===id),id).toBe(true);
});

it("requires a staffed boatyard only within the authored region, period and new revision",()=>{
  const s=settingFor("Boatwright in London 1650");
  expect(worksitesFor(s).some(p=>p.kind==="boatyard")).toBe(true);
  for(const covered of [{year:1900},{lon:139.7,lat:35.7}])
    expect(worksitesFor({...s,...covered}).some(p=>p.kind==="boatyard")).toBe(true);
  for(const changed of [{worksiteRevision:2 as const},{year:1200},{year:-2000},{lon:-155.5,lat:19.6}])
    expect(worksitesFor({...s,...changed}).some(p=>p.kind==="boatyard")).toBe(false);
  const pack=packForSetting(s),plan=workPlan();
  expect(localWorkContext(plan,pack,"boatwright").livelihoods.some(l=>l.id==="boatwright")).toBe(false);
  plan.places.push({...school,id:"boatyard",name:"Boatyard",claim:"worksite-north-sea-boatyard",institution:"boatyard",workCapacity:3,workRoles:["boatwright"]});
  plan.employment=workplacesIn(plan,pack);
  expect(localWorkContext(plan,pack,"boatwright").livelihoods.some(l=>l.id==="boatwright")).toBe(true);
  for(let i=0;i<3;i++)plan.work.set(`boatwright-${i}`,{...workSite(),employment:{id:"boatyard",kind:"boatyard",label:"Boatyard"}});
  expect(localWorkContext(plan,pack,"fourth").livelihoods.some(l=>l.id==="boatwright")).toBe(false);
  expect(localWorkContext(workPlan(),packForSetting({...s,worksiteRevision:2}),"boatwright").livelihoods.some(l=>l.id==="boatwright")).toBe(true);
});

it("scopes fishing waterfronts without removing ordinary shore fishing",()=>{
  const s=settingFor("Bergen 1700");
  expect(waterfrontFor(s)?.id).toBe("north-sea-fishing");
  for(const variant of [{...s,worksiteRevision:3 as const},{...s,year:1300},{...s,year:1900},{...s,lon:139.7,lat:35.7}])expect(waterfrontFor(variant)).toBeUndefined();
  const plan=workPlan(),pack=packForSetting(s);
  plan.outdoors={wild:[],shore:{x:2,y:2}};
  plan.employment=workplacesIn(plan,pack);
  expect(localWorkContext(plan,pack,"ordinary-fisher").livelihoods.some(l=>l.id==="fisher")).toBe(true);
});

describe("the professions expansion", () => {
  const ids = (q: string) => new Set(resolveCharacterContext(settingFor(q)).livelihoods.map((l) => l.id));
  const names = (id: string, s: ReturnType<typeof settingFor>, n = 40) => {
    const kit = [...livelihoods, ...commonLivelihoods].find((l) => l.id === id)!;
    return new Set(Array.from({ length: n }, (_, i) => localLabel(kit, s, "x", `p${i}`)));
  };
  const at = (lon: number, lat: number, year: number) => ({ ...settingFor("medieval Normandy"), lon, lat, year, water: "coast-s" as const });

  it("keeps soldiers in modern states and names them by army", () => {
    // `warrior` is a village craft and closes with industry; the soldier is a town's, early and late.
    for (const q of ["Paris 1916", "Shanghai 1930", "Lagos 1960", "Mexico City 1950"]) expect(ids(q).has("soldier"), q).toBe(true);
    expect(ids("Paris 1850").has("soldier")).toBe(true);
    expect(names("soldier", at(-0.1, 51.5, 1750))).toContain("Redcoat");
    expect(names("soldier", { ...at(116.4, 39.9, 1750), culture: "east-asian" })).toContain("Bannerman");
    expect(names("soldier", at(2.35, 48.85, 1916))).toContain("Poilu");
    expect(names("soldier", at(37.6, 55.7, 1942))).toContain("Red Army Soldier");
    expect(names("soldier", at(36.8, -1.3, 1940))).toContain("Askari");
    expect(names("soldier", { ...at(77.2, 28.6, 1960), culture: "south-asian" })).toContain("Jawan");
    expect(names("guerrilla", at(-99, 18.5, 1914))).toContain("Zapatista");
  });

  it("puts doctors, merchants and money in towns", () => {
    for (const q of ["London 1600", "Delhi 1650", "Kyoto 1750"]) {
      const here = ids(q);
      expect(here.has("physician"), q).toBe(true);
      expect(here.has("merchant"), q).toBe(true);
    }
    expect([...names("physician", settingFor("Delhi 1650"))].some((n) => /Hakim|Vaidya/.test(n))).toBe(true);
    expect(names("physician", settingFor("Beijing 1450"))).toContain("Chinese Doctor");
    expect(names("money-changer", settingFor("Delhi 1650"))).toContain("Shroff");
    expect(ids("Neolithic Anatolia").has("physician")).toBe(false);
  });

  it("ties the plantation to its crops and dates", () => {
    const sd = ids("Saint-Domingue 1780");
    expect(sd.has("overseer") && sd.has("sugar-boiler")).toBe(true);
    expect(ids("London 1780").has("sugar-boiler")).toBe(false);
    expect(names("field-slave", settingFor("Saint-Domingue 1780"))).toContain("Cane Cutter");
    expect(names("field-slave", at(-84, 33, 1850))).toContain("Cotton Picker");
    expect(names("indentured-labourer", at(178, -17.8, 1900))).toContain("Girmitiya");
  });

  it("gives the twentieth century work beyond the British list", () => {
    const shanghai = ids("Shanghai 1930");
    for (const id of ["office-worker", "rickshaw-puller", "typist", "telephone-operator", "engineer"]) expect(shanghai.has(id), id).toBe(true);
    expect(ids("Mexico City 1950").has("factory-hand"), "wage labour in Mexico").toBe(true);
    expect(names("office-worker", at(139.7, 35.7, 1960))).toContain("Salaryman");
    expect(names("rickshaw-puller", at(106.7, 10.8, 1960))).toContain("Cyclo Driver");
    expect(names("delivery-rider", at(3.4, 6.5, 2015))).toContain("Okada Rider");
  });

  it("names the specialist trades where they were practised", () => {
    expect(names("smith", at(135.8, 35, 1500))).toContain("Swordsmith");
    expect(names("potter", at(117.2, 29.3, 1600))).toContain("Porcelain Potter");
    expect(names("weaver", at(-1.6, 6.7, 1800))).toContain("Kente Weaver");
    expect(names("scribe", at(-3, 16.8, 1450))).toContain("Manuscript Copyist");
    expect(names("sailor", at(72.8, 19, 1880))).toContain("Lascar");
  });

  it("hunts whales and dives for pearls beyond the North Atlantic and the Gulf", () => {
    expect(names("fisher", at(-70.1, 41.3, 1800))).toContain("Whaler");
    expect(names("fisher", at(122.2, -18, 1900))).toContain("Pearl-shell Diver");
    expect(names("fisher", at(79, 9, 1700))).toContain("Pearl Diver");
  });

  it("staffs the Polynesian navigator and the Benin bronze caster", () => {
    for (const [placeId, year, role, id] of [["polynesia", 1200, "Navigator", "navigator"], ["city-benin-city", 1500, "Bronze caster", "bronze-caster"]] as const) {
      const s = placeSetting(places.find((p) => p.id === placeId)!, year);
      expect(characterLivelihood(s, "x", "player", role, resolveCharacterContext(s), "male").id).toBe(id);
    }
  });
});

describe("the professions and worksites together", () => {
  const placed = (id: string, year: number) => placeSetting(placeById.get(id)!, year);
  const kit = (id: string) => [...livelihoods, ...commonLivelihoods].find((l) => l.id === id)!;
  const names = (id: string, s: ReturnType<typeof placed>) =>
    new Set(Array.from({ length: 60 }, (_, i) => localLabel(kit(id), s, "x", `p${i}`)));
  const ids = (s: ReturnType<typeof placed>) => new Set(resolveCharacterContext(s).livelihoods.map((l) => l.id));

  it("names a real job for every worksite role and finds it where the worksite stands", () => {
    for (const p of worksiteProfiles) for (const r of p.roles ?? []) expect(kit(r), `${p.id}: ${r}`).toBeDefined();
    for (const [place, year, role] of [["city-isfahan", 1600, "glassblower"], ["city-dhaka", 1800, "indigo-worker"],
      ["virginia", 1750, "tobacco-worker"], ["city-varanasi", 1750, "sugar-boiler"], ["city-quanzhou", 1300, "sugar-boiler"],
      ["cusco-city", 1500, "salt-worker"]] as const)
      expect(ids(placed(place, year)).has(role), `${role} in ${place}`).toBe(true);
  });

  it("does not send oil workers to a mine or innkeepers to a caravanserai", () => {
    expect(institutionFor(kit("oil-worker"), true)).toBeUndefined();
    expect(institutionFor(kit("innkeeper"), true)).not.toBe("caravanserai");
  });

  it("keeps each army's name inside its own country", () => {
    for (const [place, year, wrong] of [["city-hanoi", 1960, "PLA Soldier"], ["area-taipei-basin", 1960, "PLA Soldier"],
      ["city-hong-kong", 1960, "PLA Soldier"], ["city-lhasa", 1960, "Jawan"], ["city-yangon", 1960, "Jawan"],
      ["city-colombo", 1960, "Jawan"], ["city-kabul", 1930, "Sepoy"], ["city-lagos", 1940, "Tirailleur"],
      ["city-accra", 1950, "Tirailleur"], ["city-tripoli", 1930, "Tirailleur"], ["city-istanbul", 1930, "Red Army Soldier"]] as const)
      expect(names("soldier", placed(place, year)).has(wrong), `${wrong} in ${place}`).toBe(false);
    expect(names("soldier", placed("area-taipei-basin", 1960))).toContain("Nationalist Soldier");
    expect(names("soldier", placed("beijing", 1960))).toContain("PLA Soldier");
    expect(names("broker", placed("timbuktu", 1850)).has("Stockbroker")).toBe(false);
  });

  it("counts each local name once, so a city signature keeps its intended weight", () => {
    for (const l of [...livelihoods, ...commonLivelihoods]) {
      const own = new Set((l.labels ?? []).map((v) => v.label));
      for (const v of localLabels[l.id] ?? []) expect(own.has(v.label), `${l.id}: ${v.label}`).toBe(false);
    }
    // Nishijin Weaver 5 against the Kyoto signature's Nishijin Silk Weaver 4.
    const kyoto = placed("kyoto", 1700);
    const weaver = resolveCharacterContext(kyoto).livelihoods.find((l) => l.id === "weaver")!;
    const silk = Array.from({ length: 2000 }, (_, i) => localLabel(weaver, kyoto, "x", `p${i}`))
      .filter((v) => v === "Nishijin Silk Weaver").length / 2000;
    expect(silk).toBeGreaterThan(0.38);
  });

  it("reads label boxes across the 180th meridian", () => {
    expect(names("navigator", placed("polynesia", 1200))).toContain("Wayfinder");
    expect(names("weaver", placed("polynesia", 1200))).toContain("Mat Weaver");
  });
});

describe("inns and overnight lodging", () => {
  it("applies regional pricing, 3-night waqf endowments, and included meals", () => {
    const han = innProfiles.find((p) => p.id === "ottoman-han")!;
    expect(innTerms(han, 0, true).roomCost).toBe(0);
    expect(innTerms(han, 2, true).endowedLeft).toBe(1);
    expect(innTerms(han, 3, true).roomCost).toBe(1);

    const hatago = innProfiles.find((p) => p.id === "edo-hatago")!;
    expect(innTerms(hatago, 0, true).mealIncluded).toBe(true);
    expect(innTerms(hatago, 0, true).mealCost).toBe(0);

    const hotel = innProfiles.find((p) => p.id === "grand-hotel")!;
    expect(innTerms(hotel, 0, true).roomCost).toBe(2);
    expect(innTerms(hotel, 0, true).mealCost).toBe(1);
  });

  it("checks the player into an inn, serves supper, clears fatigue, heals and eases injuries overnight", () => {
    const runtime = new Runtime(createSession("roman", "inn-lodging-test"));
    const { engine } = runtime;
    engine.world.pack.setting = placeSetting(placeById.get("london")!, 1650);
    const innPlace = {
      ...engine.world.places[0],
      id: "test-inn",
      name: "Coaching inn",
      claim: "worksite-european-inn",
      institution: "inn" as const,
      access: "public" as const,
    };
    engine.world.places.push(innPlace);
    const p = engine.state.player;
    p.pos = { space: "test-inn", x: 3, y: 3 };
    engine.state.clock = 21 * 3600;
    p.inventory.coin = 0;
    expect(runtime.command({ type: "lodge", place: "test-inn", sleep: true })?.status).toBe("rejected");

    p.inventory.coin = 5;
    p.hunger = 60;
    p.fatigue = 85;
    p.health = 70;
    p.injury = { name: "Cut", until: engine.state.clock + 24 * 3600 };
    const injuryBefore = p.injury.until;

    expect(runtime.command({ type: "lodge", place: "test-inn", meal: true, sleep: true })?.status).toBe("completed");
    expect(p.inventory.coin).toBe(3);
    expect(p.hunger).toBeLessThan(40);
    expect(p.fatigue).toBe(0);
    expect(p.health).toBeGreaterThanOrEqual(84);
    expect(p.injury.until).toBeLessThan(injuryBefore);
    expect(engine.state.lodging?.["test-inn"]?.nights).toBe(1);
    expect(engine.innInfo("test-inn")?.checkedIn).toBe(false);
    expect(engine.state.evening?.inn?.name).toBe("Coaching inn");
    expect(engine.state.evening?.inn?.healed).toBeGreaterThanOrEqual(14);
    expect(engine.state.evening?.inn?.injuryEased).toBe(true);
    runtime.dispose();
  });
});

import { futureLivelihoods } from "../src/content/characters/future-work";
import { streetLivelihoods } from "../src/content/characters/street-work";
import { recipeFor } from "../src/content/economy/recipes";
import { CARDS } from "../src/content/cards";

it.each([["the future's work", futureLivelihoods], ["the street trades", [...streetLivelihoods, ...["lamplighter", "night-watchman", "water-carrier", "chimney-sweep"].map((id) => livelihoodById(id)!)]]] as const)("gives %s days of its own, with a card for every slot", (_, kits) => {
  const slots = new Set(CARDS.map((c) => c.slot));
  for (const kit of kits) {
    const recipe = recipeFor(kit);
    expect(recipe?.ids, kit.id).toContain(kit.id);
    const days = Array.isArray(recipe!.day) ? recipe!.day : [recipe!.day];
    for (const step of days.flatMap((d) => ("steps" in d ? d.steps : [])))
      if (step.card) expect(slots.has(step.card), `${kit.id}: ${step.card}`).toBe(true);
  }
});
