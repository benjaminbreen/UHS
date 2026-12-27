import { describe, it, expect } from "vitest";
import { standingOf, describeStanding } from "../src/core/standing";
import { livelihoods } from "../src/content/characters/livelihoods";
import { commonLivelihoods } from "../src/content/characters/livelihoods.generated";
import { ranks } from "../src/content/characters/context-types";
import type { Actor } from "../src/core/types";
import { bondages, bondageFor } from "../src/content/households/bondage";
import { characterStanding, matchesCharacterScope } from "../src/content/characters/resolve";
import { places } from "../src/content/geography/places";
import { resolveSetting, settingFor } from "../src/content/geography/resolve";
import { settingForCoordinate } from "../src/content/geography/url";
import { resolveMapEnvironment, settingForTravelStop } from "../src/world/travel/environment";
import { cellAt, describeCell } from "../src/world/travel/geography";

const person = (id: string, livelihood: string, standing?: "free" | "unfree") =>
  ({
    id,
    origin: {
      revision: 1,
      profile: "p",
      community: "c",
      livelihood,
      standing,
      notes: [],
    },
  }) as unknown as Pick<Actor, "id" | "origin">;

describe("standing", () => {
  it("gives every piece of work a rank", () => {
    for (const l of [...livelihoods, ...commonLivelihoods]) {
      expect(l.rank, l.id).toBeDefined();
      expect(ranks, l.id).toContain(l.rank);
    }
  });
  it("is stable for the same seed and actor", () => {
    const a = person("a", "smith");
    expect(standingOf("seed", a)).toEqual(standingOf("seed", a));
    expect(standingOf("seed", a)?.wealth).not.toBe(
      standingOf("other", a)?.wealth,
    );
  });
  it("keeps wealth inside the rank's band", () => {
    const smith = standingOf("seed", person("a", "smith"))!;
    const sweeper = standingOf("seed", person("b", "sweeper"))!;
    expect(smith.rank).toBe("middling");
    expect(sweeper.rank).toBe("destitute");
    expect(smith.wealth).toBeGreaterThan(sweeper.wealth);
  });
  it("does not let a trade's rank outrank bondage", () => {
    const bound = standingOf("seed", person("a", "smith", "unfree"))!;
    expect(bound.free).toBe(false);
    expect(bound.rank).toBe("labouring");
    expect(bound.wealth).toBeLessThan(13);
    expect(describeStanding(bound)).toBe("held in bondage");
  });
  it("has nothing to say about an actor with no origin", () => {
    expect(standingOf("seed", { id: "x" })).toBeUndefined();
  });
});

describe("outlook sentence", () => {
  it("gives every stance a composable clause", async () => {
    const { stances } = await import("../src/content/outlook");
    for (const s of stances) {
      expect(s.clause, s.id).toBeTruthy();
      // Subjectless, third person, and short enough to sit beside another.
      expect(s.clause[0], s.id).toBe(s.clause[0].toLowerCase());
      expect(s.clause.split(" ").length, s.id).toBeLessThanOrEqual(11);
      expect(s.clause.endsWith("."), s.id).toBe(false);
    }
  });
});

describe("household bondage boundaries", () => {
  const at = (id: string, year: number) => settingFor(places.find((p) => p.id === id)!, year);

  it.each([
    ["Savannah", 1865],
    ["Washington, D.C.", 1862],
    ["Baltimore", 1864],
    ["Haiti", 1793],
    ["Port-au-Prince", 1793],
    ["Santo Domingo", 1801],
    ["Santo Domingo", 1822],
    ["Kingston, Jamaica", 1834],
    ["the Lesser Antilles", 1834],
    ["Asunción", 1869],
    ["San Juan, Puerto Rico", 1873],
    ["Havana", 1880],
    ["Santiago de Cuba", 1880],
    ["Rio de Janeiro", 1888],
    ["Recife", 1888],
    ["Lima", 1854],
    ["Veracruz", 1829],
  ] as const)("ends legal household slavery in %s at its own boundary", (place, end) => {
    const resolved = resolveSetting(`A merchant in ${place} in ${end}`, "audit");
    if ("error" in resolved) throw Error(resolved.error);
    expect(bondageFor({ ...resolved.setting, year: end - 1 })?.word).toContain("enslaved woman");
    expect(bondageFor(resolved.setting)).toBeUndefined();
  });

  it.each([
    ["Kingston, Jamaica", 1834, 1838],
    ["Havana", 1880, 1886],
  ] as const)("keeps compulsory labour distinct from household ownership in %s", (place, start, end) => {
    const resolved = resolveSetting(`A merchant in ${place} in ${start}`, "audit");
    if ("error" in resolved) throw Error(resolved.error);
    const { setting } = resolved;
    expect(bondageFor(setting)).toBeUndefined();
    expect(characterStanding(setting, "audit", "player")).toBe("unfree");
    expect(characterStanding({ ...setting, year: end }, "audit", "player")).toBe("free");
  });

  it("keeps lineage-slavery-africa in Africa, honors cutouts, and models French/Santo Domingo restorations", () => {
    expect(bondageFor(at("timbuktu", 1850))?.id).toBe("lineage-slavery-africa");
    expect(bondageFor(at("city-lagos", 1890))?.id).toBe("lineage-slavery-africa");
    expect(bondageFor(at("haiti", 1890))).toBeUndefined();
    expect(bondageFor(at("city-port-au-prince", 1890))).toBeUndefined();

    expect(bondageFor(at("tikal", 1823))?.id).toBe("central-america-slavery");
    expect(bondageFor(at("tikal", 1824))).toBeUndefined();
    expect(bondageFor(at("city-belmopan", 1833))?.id).toBe("belize-slavery");
    expect(bondageFor(at("city-belmopan", 1834))).toBeUndefined();

    expect(bondageFor(at("city-cayenne", 1793))?.id).toBe("french-guiana-slavery");
    expect(bondageFor(at("city-cayenne", 1794))).toBeUndefined();
    expect(bondageFor(at("city-cayenne", 1802))?.id).toBe("french-guiana-restored");
    expect(bondageFor(at("city-cayenne", 1848))).toBeUndefined();

    expect(bondageFor(at("city-santo-domingo", 1801))).toBeUndefined();
    expect(bondageFor(at("city-santo-domingo", 1802))?.id).toBe("santo-domingo-restored");
    expect(bondageFor(at("city-santo-domingo", 1822))).toBeUndefined();
  });

  it("matches coordinate and travel-stop starts before local emancipation and ends after", () => {
    expect(bondageFor(settingForCoordinate(32.08, -81.09, 1850))?.id).toBe("us-slavery");
    expect(bondageFor(settingForCoordinate(32.08, -81.09, 1865))).toBeUndefined();
    expect(bondageFor(settingForCoordinate(32.78, -79.93, 1850))?.id).toBe("us-slavery");
    expect(bondageFor(settingForCoordinate(-22.92, -43.23, 1850))?.id).toBe("brazil-slavery");
    expect(bondageFor(settingForCoordinate(-22.92, -43.23, 1888))).toBeUndefined();
    expect(bondageFor(settingForCoordinate(23.13, -82.37, 1850))?.id).toBe("cuba-slavery");
    expect(bondageFor(settingForCoordinate(23.13, -82.37, 1880))).toBeUndefined();
    expect(bondageFor(settingForCoordinate(17.98, -76.77, 1820))?.id).toBe("jamaica-slavery");
    expect(bondageFor(settingForCoordinate(17.98, -76.77, 1834))).toBeUndefined();
    expect(bondageFor(settingForCoordinate(14.53, -64.8, 1820))?.id).toBe("lesser-antilles-slavery");
    expect(bondageFor(settingForCoordinate(19.05, -72.28, 1820))).toBeUndefined();

    const env = resolveMapEnvironment({ lon: -81.1, lat: 32.08 }, 1850);
    const stop = {
      ...describeCell(cellAt({ lon: -81.1, lat: 32.08 }), 1850),
      environment: env,
      name: "Savannah",
      locationId: "settlement:-81.1,32.08",
      settlement: "town" as const,
      reason: "test",
      km: 0,
      pathIndex: 0,
      size: 384,
      note: "",
    };
    expect(bondageFor(settingForTravelStop(stop, 1850))?.id).toBe("us-slavery");
    expect(bondageFor(settingForTravelStop(stop, 1865))).toBeUndefined();
  });

  it("keeps post-1793 Atlantic bondage cutoffs disjoint across gazetteer places", () => {
    const post1793 = bondages.filter((b) => b.scope.years[0] >= 1793 && b.word[0] === "enslaved woman");
    const atlantic = places.filter((p) => p.lon >= -98 && p.lon <= -34 && p.lat >= -35 && p.lat <= 40);
    for (const p of atlantic) {
      const hits = post1793.filter((b) => matchesCharacterScope(b.scope, settingFor(p, 1805), "*"));
      const ends = new Set(hits.map((b) => b.scope.years[1]));
      expect(ends.size, `${p.id}: ${hits.map((h) => h.id).join(", ")}`).toBeLessThanOrEqual(1);
    }
  });
});
