import { expect, it } from "vitest";
import {
  ageBandOf,
  accessoryFor,
  kitsFor,
  meansOf,
  outfitFor,
  wardrobeFor,
  clothFor,
  clothId,
  rolesFrom,
  clothName,
  dyeAt,
  dyes,
  parseCloth,
  rarityOf,
  garmentKits,
  type GarmentKit,
} from "../src/content/characters/wardrobe";
import { generateAppearance, headwear } from "../src/core/character";

const base = generateAppearance("wardrobe-test", 0, 34).wearing;
const dress = (id: string, year: number, over: Partial<Parameters<typeof wardrobeFor>[0]> = {}) =>
  wardrobeFor({ id, ...over }, { year }, base);

it("bands the eras so no hat arrives before its century", () => {
  // Nothing cut and blocked in the Neolithic.
  for (let i = 0; i < 60; i++) {
    const w = dress(`neo-${i}`, -6500);
    expect(["none", "band"]).toContain(w.headwear);
  }
  // A peaked cap is a twentieth-century thing.
  const modern = new Set(
    Array.from({ length: 80 }, (_, i) => dress(`now-${i}`, 1995).headwear),
  );
  expect(modern.has("ball-cap")).toBe(true);
  expect(modern.has("bowler")).toBe(false);
});

it("keys the 1890s hat to standing", () => {
  const hats = (means: "poor" | "wealthy") =>
    new Set(
      Array.from(
        { length: 80 },
        (_, i) => dress(`vic-${means}-${i}`, 1890, { means }).headwear,
      ),
    );
  expect(hats("wealthy").has("bowler")).toBe(true);
  expect(hats("poor").has("bowler")).toBe(false);
  expect(hats("poor").has("flat-cap")).toBe(true);
});

it("keys options to sex and age", () => {
  const scarves = Array.from({ length: 40 }, (_, i) =>
    dress(`f-${i}`, 1890, { sex: "female" }).headwear,
  );
  expect(scarves).toContain("headscarf");
  expect(
    Array.from({ length: 40 }, (_, i) =>
      dress(`m-${i}`, 1890, { sex: "male" }).headwear,
    ),
  ).not.toContain("headscarf");
  expect(ageBandOf(8)).toBe("child");
  expect(ageBandOf(undefined)).toBe("adult");
});

it("resolves each slot from the narrowest kit that names it", () => {
  const all = kitsFor(undefined, 1600);
  expect(all.length).toBeGreaterThan(0);
  // Every era floor answers every slot, so nobody ends up undressed.
  const w = dress("early-modern", 1600);
  expect(w.garment).toBeTruthy();
  expect(w.footwear).toBeTruthy();
  expect(w.leggings).toBeTruthy();
  expect(headwear).toContain(w.headwear);
});

it("is stable for one person and spread across a crowd", () => {
  expect(dress("same", 1200)).toEqual(dress("same", 1200));
  const crowd = new Set(
    Array.from({ length: 40 }, (_, i) => dress(`crowd-${i}`, 1200).garment),
  );
  expect(crowd.size).toBeGreaterThan(2);
  // Unfree standing reads as poor without a wealth field in the world model.
  expect(meansOf({ id: "x", standing: "unfree" })).toBe("poor");
  // Rank narrows the roll: no labourer is rich, no gentleman poor.
  const ranked = (rank: "labouring" | "gentry") =>
    new Set(Array.from({ length: 60 }, (_, i) => meansOf({ id: `r-${i}`, rank })));
  expect(ranked("labouring").has("wealthy")).toBe(false);
  expect([...ranked("gentry")]).toEqual(["wealthy"]);
});

it("lets a narrow kit override one slot and inherit the rest", () => {
  const city: GarmentKit = {
    id: "test-city",
    label: "One city, one hat",
    // Narrower on years than the industrial floor it sits inside.
    scope: { years: [1880, 1900] },
    headwear: [{ value: "fez" }],
  };
  const pool = [...garmentKits, city];
  for (let i = 0; i < 20; i++) {
    const w = wardrobeFor({ id: `city-${i}` }, { year: 1890 }, base, pool);
    expect(w.headwear).toBe("fez");
    // Everything the city kit is silent about still comes from the floor.
    expect(w.footwear).toBeTruthy();
    expect(w.garment).not.toBe("wrap");
  }
  // Outside its years the kit does not apply.
  expect(
    Array.from(
      { length: 20 },
      (_, i) => wardrobeFor({ id: `late-${i}` }, { year: 1960 }, base, pool).headwear,
    ),
  ).not.toContain("fez");
});

/** A setting narrow enough to pick a regional kit. */
const place = (culture: string, year: number, lon = 80, lat = 15) =>
  ({ culture, year, placeId: "p", lon, lat, community: "local" }) as never;
const crowd = (
  culture: string,
  year: number,
  over: Record<string, unknown> = {},
  n = 200,
  at?: [number, number],
) =>
  Array.from({ length: n }, (_, i) =>
    wardrobeFor(
      { id: `${culture}-${year}-${JSON.stringify(over)}-${i}`, age: 30, ...over },
      { year, setting: place(culture, year, at?.[0], at?.[1]) },
      base,
    ),
  );
const share = <T>(rows: T[], f: (r: T) => boolean) =>
  rows.filter(f).length / rows.length;

it("dresses South Asia in wound cloth, and never ahead of its century", () => {
  for (const year of [-200, 900, 1300]) {
    const rows = crowd("south-asian", year);
    // The lower body is a wound cloth in every band before the mills.
    expect(share(rows, (w) => w.leggings === "sarong")).toBeGreaterThan(0.6);
    // Cut-and-sewn northern dress had not arrived, or not spread.
    expect(rows.map((w) => w.garment)).not.toContain("shirt");
    expect(rows.map((w) => w.garment)).not.toContain("coat");
    expect(rows.map((w) => w.leggings)).not.toContain("trousers");
    expect(rows.map((w) => w.footwear)).not.toContain("boots");
  }
});

it("brings the jama and the turban to Mughal-era South Asia", () => {
  const rich = crowd("south-asian", 1650, { means: "wealthy" });
  const poor = crowd("south-asian", 1650, { means: "poor" });
  expect(share(rich, (w) => w.garment === "open-robe")).toBeGreaterThan(0.15);
  expect(rich.map((w) => w.garment)).not.toContain("loincloth");
  // A labourer wears the same forms with less of them, never the court robe.
  expect(poor.map((w) => w.garment)).not.toContain("open-robe");
  expect(share(poor, (w) => w.footwear === "none")).toBeGreaterThan(0.2);
  // The turban is the period's one near-universal.
  expect(share(rich, (w) => w.headwear === "wrap")).toBeGreaterThan(0.4);
});

it("distinguishes Kyoto field clothes, town kosode and the spread of cotton", () => {
  const kyoto: [number, number] = [135.77, 35.01];
  const workers = crowd("east-asian", 1420, { sex: "female", livelihood: "farmer", means: "poor" }, 80, kyoto);
  const town = crowd("east-asian", 1750, { sex: "female", means: "common" }, 80, kyoto);
  expect(workers.some(w => w.garment === "tunic" && w.headwear === "conical")).toBe(true);
  expect(workers.every(w => w.leggings !== "hose" && w.belt !== "obi")).toBe(true);
  expect(town.some(w => w.garment === "open-robe" && w.belt === "obi" && w.motif === "floral")).toBe(true);
  const fibres = (year: number) => Array.from({ length: 64 }, (_, i) =>
    clothFor({ id: `kyoto-${i}`, means: "poor" }, { year, setting: place("east-asian", year, ...kyoto) }).material);
  expect(fibres(1420).every(m => m === "hemp" || m === "ramie")).toBe(true);
  expect(fibres(1750)).toContain("cotton");
});

it("pairs Delhi jamas with patkas and trousers while keeping wrapped work dress", () => {
  const delhi: [number, number] = [77.2, 28.6];
  const men = crowd("south-asian", 1620, { sex: "male", means: "wealthy" }, 80, delhi);
  const women = crowd("south-asian", 1620, { sex: "female", means: "common" }, 80, delhi);
  const workers = crowd("south-asian", 1620, { sex: "male", livelihood: "porter", means: "poor" }, 80, delhi);
  const jamas = men.filter(w => w.garment === "open-robe");
  expect(jamas.some(w => w.headwear === "turban")).toBe(true);
  expect(jamas.every(w => w.leggings === "trousers" && w.belt === "sash" && w.front === "cross")).toBe(true);
  expect(women.every(w => w.headwear !== "turban" && w.headwear !== "wrap")).toBe(true);
  expect(women.some(w => w.garment === "wrap" && w.leggings === "sarong")).toBe(true);
  expect(workers.some(w => w.garment === "tunic" && w.footwear === "none")).toBe(true);
});

it("keeps Sogdian coats belted over boots and Java jackets over cotton wrappers", () => {
  const coats = crowd("inner-eurasian", 700, { sex: "male", means: "common" }, 80, [66.97, 39.65]).filter(w => w.garment === "coat");
  expect(coats.some(w => w.trimPattern === "dots")).toBe(true);
  expect(coats.every(w => w.belt === "leather" && w.footwear === "boots")).toBe(true);
  const java = crowd("southeast-asian", 1870, { sex: "female", means: "common" }, 80, [110.4, -7.8]);
  expect(java.some(w => w.garment === "tunic" && w.shoulderCloth)).toBe(true);
  expect(java.every(w => w.leggings === "sarong")).toBe(true);
});

it("keeps the sarong in Southeast Asia after the shirt arrives", () => {
  const early = crowd("southeast-asian", 200);
  expect(share(early, (w) => w.leggings === "sarong")).toBeGreaterThan(0.8);
  expect(share(early, (w) => w.footwear === "none")).toBeGreaterThan(0.6);
  expect(early.map((w) => w.garment)).not.toContain("shirt");
  const modern = crowd("southeast-asian", 1980);
  expect(share(modern, (w) => w.garment === "shirt")).toBeGreaterThan(0.3);
  expect(share(modern, (w) => w.leggings === "sarong")).toBeGreaterThan(0.2);
});

it("puts the conical hat on the people working the fields", () => {
  const farmers = crowd("southeast-asian", 1600, { livelihood: "farmer" });
  const traders = crowd("southeast-asian", 1600, { livelihood: "trader" });
  const hat = (rows: typeof farmers) =>
    share(rows, (w) => w.headwear === "conical");
  expect(hat(farmers)).toBeGreaterThan(hat(traders) + 0.1);
});

it("dresses one person coherently when the record gives no sex", () => {
  // Seeded rather than drawn from both pools, so nobody gets a veil and a
  // loincloth at once.
  const rows = crowd("south-asian", 1650, {}, 120);
  for (const w of rows)
    if (w.headwear === "veil") expect(w.garment).not.toBe("loincloth");
});

it("gives cloth a fibre, a colour and a quality that agree with each other", () => {
  const rows = Array.from({ length: 300 }, (_, i) =>
    clothFor(
      { id: `cloth-${i}`, age: 30, means: (["poor", "common", "wealthy"] as const)[i % 3] },
      { year: 1650, setting: place("south-asian", 1650) },
    ),
  );
  // Fine work went onto cloth worth the work, never onto undyed plain stuff.
  for (const c of rows)
    if (c.quality >= 2) expect(dyes[c.dye].tier).not.toBe("common");
  // A skin takes the colour it had.
  for (const c of rows)
    if (c.material === "hide" || c.material === "fur")
      expect(dyes[c.dye].tier).toBe("common");
  // Silk and the costly dyes are for the few.
  const poor = rows.filter((_, i) => i % 3 === 0);
  expect(poor.every((c) => c.material !== "silk")).toBe(true);
  expect(poor.some((c) => c.quality < 0)).toBe(true);
});

it("names a garment by what it is made of", () => {
  const name = clothName("robe", { material: "silk", dye: "indigo", quality: 2 }, "x");
  expect(name).toMatch(/indigo silk robe$/);
  expect(rarityOf({ material: "silk", dye: "indigo", quality: 2 })).toBe("rare");
  expect(rarityOf({ material: "hemp", dye: "undyed", quality: -1 })).toBe("common");
  // The id round-trips, so the cloth survives a save.
  const id = clothId("garment-robe", { material: "silk", dye: "lac", quality: 3 });
  expect(parseCloth(id)).toMatchObject({
    base: "garment-robe",
    cloth: { material: "silk", dye: "lac", quality: 3 },
  });
});

it("keeps synthetic colour out of every century that could not make it", () => {
  for (const year of [-500, 900, 1700]) {
    const rows = Array.from({ length: 150 }, (_, i) =>
      clothFor({ id: `dye-${year}-${i}` }, { year, setting: place("european", year) }),
    );
    expect(rows.map((c) => c.dye)).not.toContain("aniline");
    expect(rows.map((c) => c.material)).not.toContain("synthetic");
  }
  const modern = Array.from({ length: 150 }, (_, i) =>
    clothFor({ id: `dye-now-${i}` }, { year: 1980, setting: place("european", 1980) }),
  );
  expect(modern.map((c) => c.material)).toContain("synthetic");
});

it("wraps East Asia in the cross-collar robe, and keeps cotton late", () => {
  for (const year of [-500, 800, 1600]) {
    const rows = crowd("east-asian", year);
    expect(share(rows, (w) => w.garment === "open-robe")).toBeGreaterThan(0.25);
    // Held with a sash, not cinched with a buckle.
    expect(share(rows, (w) => w.belt === "sash")).toBeGreaterThan(0.5);
  }
  const fibres = (year: number) =>
    Array.from({ length: 200 }, (_, i) =>
      clothFor({ id: `ea-${year}-${i}` }, { year, setting: place("east-asian", year) }),
    ).map((c) => c.material);
  expect(fibres(800)).not.toContain("cotton");
  expect(fibres(1600)).toContain("cotton");
});

it("keeps the fez out of West Asia until the Ottomans standardised it", () => {
  for (const year of [-300, 900, 1600])
    expect(
      crowd("north-african-west-asian", year).map((w) => w.headwear),
    ).not.toContain("fez");
  const late = crowd("north-african-west-asian", 1900, { sex: "male" });
  expect(share(late, (w) => w.headwear === "fez")).toBeGreaterThan(0.05);
  // A wound head cloth stays the region's constant either way.
  expect(share(crowd("north-african-west-asian", 1100), (w) => w.headwear === "wrap")).toBeGreaterThan(0.4);
});

it("dresses the Andes and Mesoamerica from the loom, not from a pattern", () => {
  for (const culture of ["andean", "mesoamerican"]) {
    const rows = crowd(culture, 1400);
    // The two shapes these regions were drawn for.
    expect(share(rows, (w) => w.garment === "poncho")).toBeGreaterThan(0.1);
    expect(share(rows, (w) => !!w.mantle)).toBeGreaterThan(0.2);
    // Rectangles off the loom, never cut and flared.
    for (const cut of ["dress", "skirt", "coat", "shirt"])
      expect(rows.map((w) => w.garment)).not.toContain(cut);
    // Banding is the default patterning, and it has to contrast to be seen.
    expect(share(rows, (w) => w.motif === "stripes")).toBeGreaterThan(0.25);
    for (const w of rows) expect(w.trim).not.toBe(w.color);
    // No turbans, and nothing thrown over a poncho.
    expect(rows.map((w) => w.headwear)).not.toContain("wrap");
    expect(rows.filter((w) => w.garment === "poncho" && (w.mantle || w.cloak))).toEqual([]);
  }
});

it("makes American colour ordinary rather than costly", () => {
  const colours = (culture: string) =>
    Array.from({ length: 200 }, (_, i) =>
      clothFor(
        { id: `${culture}-dye-${i}`, means: "poor" },
        { year: 1400, setting: place(culture, 1400) },
      ).dye,
    );
  // Cochineal and Maya blue were local and abundant; a poor weaver's cloth
  // here is bright, which is the opposite of the European case.
  expect(colours("andean")).toContain("relbunium");
  expect(colours("andean")).toContain("qolle");
  expect(colours("mesoamerican")).toContain("mayablue");
  expect(colours("mesoamerican")).toContain("achiote");
  const european = Array.from({ length: 200 }, (_, i) =>
    clothFor({ id: `eu-dye-${i}`, means: "poor" }, { year: 1400, setting: place("european", 1400) }),
  ).map((c) => c.dye);
  expect(european).not.toContain("cochineal");
});

it("puts Europe in sandals and the steppe in boots", () => {
  // The Mediterranean and the steppe are near-inverses, and the leg is where
  // it shows: a bare leg and a sandal against trousers and a boot.
  const med = crowd("european", -300);
  expect(share(med, (w) => w.leggings === "none")).toBeGreaterThan(0.4);
  expect(share(med, (w) => w.footwear === "sandals")).toBeGreaterThan(0.4);
  expect(share(med, (w) => w.leggings === "trousers")).toBeLessThan(0.05);
  const steppe = crowd("inner-eurasian", -300);
  expect(share(steppe, (w) => w.leggings === "trousers")).toBeGreaterThan(0.4);
  expect(share(steppe, (w) => w.footwear === "boots")).toBeGreaterThan(0.5);
  // The wrapped riding coat, held with a sash, from the earliest band.
  expect(share(steppe, (w) => w.garment === "open-robe")).toBeGreaterThan(0.2);
});

it("walks Europe from the hood to the flat cap", () => {
  expect(share(crowd("european", 900), (w) => w.headwear === "hood")).toBeGreaterThan(0.15);
  expect(share(crowd("european", 900), (w) => w.leggings === "hose")).toBeGreaterThan(0.4);
  const victorian = crowd("european", 1850, { means: "poor" });
  expect(share(victorian, (w) => w.headwear === "flat-cap")).toBeGreaterThan(0.2);
  expect(victorian.map((w) => w.headwear)).not.toContain("bowler");
  expect(crowd("european", 900).map((w) => w.headwear)).not.toContain("bowler");
});

it("names a skin as cured rather than woven", () => {
  expect(clothName("cloak", { material: "fur", dye: "undyed", quality: 1 }, "a")).not.toMatch(
    /woven|spun/,
  );
  expect(clothName("cloak", { material: "linen", dye: "woad", quality: 1 }, "a")).toMatch(
    /woad-blue linen cloak$/,
  );
});

it("never puts a skirt over a pair of trousers", () => {
  for (const [culture, year] of [
    ["european", 1850],
    ["european", 1990],
    ["east-asian", 1980],
    ["mesoamerican", 1900],
  ] as const)
    for (const w of crowd(culture, year, { sex: "female" }))
      if (w.garment === "dress" || w.garment === "skirt")
        expect(["none", "hose", "wrapped"]).toContain(w.leggings);
});

it("keeps European women in skirts before they had the choice", () => {
  const victorian = crowd("european", 1850, { sex: "female" });
  expect(
    share(victorian, (w) => w.garment === "dress" || w.garment === "skirt"),
  ).toBeGreaterThan(0.7);
  expect(victorian.map((w) => w.leggings)).not.toContain("trousers");
  // By the late twentieth century both are ordinary.
  const modern = crowd("european", 1990, { sex: "female" });
  expect(
    share(modern, (w) => w.garment === "dress" || w.garment === "skirt"),
  ).toBeGreaterThan(0.25);
  expect(share(modern, (w) => w.leggings === "trousers")).toBeGreaterThan(0.25);
});

it("splits Indigenous America by climate rather than by culture tag", () => {
  // The one region in the atlas scoped on bounds: the tag covers two places
  // that dress nothing alike.
  const north = crowd("other-indigenous-american", 1500, {}, 200, [-100, 45]);
  const amazon = crowd("other-indigenous-american", 1500, {}, 200, [-60, -5]);
  expect(share(north, (w) => w.footwear === "moccasins")).toBeGreaterThan(0.4);
  expect(share(north, (w) => w.leggings !== "none")).toBeGreaterThan(0.5);
  expect(amazon.map((w) => w.leggings)).toEqual(
    amazon.map(() => "none"),
  );
  expect(share(amazon, (w) => w.footwear === "none")).toBeGreaterThan(0.8);
  expect(share(amazon, (w) => w.headwear === "plume")).toBeGreaterThan(0.2);
});

it("weaves West African cloth in strips and dyes it with indigo", () => {
  const rows = crowd("west-central-african", 1500);
  expect(share(rows, (w) => w.motif === "stripes")).toBeGreaterThan(0.4);
  expect(share(rows, (w) => w.leggings === "sarong")).toBeGreaterThan(0.4);
  // Indigo is the region's own dye, worn by everyone rather than by the few.
  const poor = Array.from({ length: 200 }, (_, i) =>
    clothFor(
      { id: `wca-${i}`, means: "poor" },
      { year: 1500, setting: place("west-central-african", 1500, 5, 10) },
    ).dye,
  );
  expect(poor).toContain("indigo");
});

it("carries rank on the shoulder in Africa and the Pacific", () => {
  for (const [culture, year, at] of [
    ["east-southern-african", 500, [35, -5]],
    ["australian-pacific", 1500, [170, -15]],
  ] as const) {
    const rows = crowd(culture, year, {}, 200, at as [number, number]);
    expect(share(rows, (w) => !!w.mantle)).toBeGreaterThan(0.2);
    expect(share(rows, (w) => w.footwear === "none")).toBeGreaterThan(0.6);
  }
  // Missionary dress reaches the islands in a generation and stays.
  const island = crowd("australian-pacific", 1900, { sex: "female" }, 200, [170, -15]);
  expect(share(island, (w) => w.garment === "dress")).toBeGreaterThan(0.3);
});

it("reads a role off whatever the world weaver called someone", () => {
  expect(rolesFrom("Able Seaman")).toEqual(["sailor"]);
  expect(rolesFrom("cosmonaut")).toEqual(["astronaut"]);
  expect(rolesFrom("infantry private")).toEqual(["soldier"]);
  expect(rolesFrom("Empress of Brazil")).toEqual(expect.arrayContaining(["monarch", "aristocrat"]));
  expect(rolesFrom("daughter of the King of Hawaii")).toContain("aristocrat");
  expect(rolesFrom("22nd century farmer")).toEqual([]);
  expect(rolesFrom(undefined, "Shogun")).toEqual(["aristocrat"]);
});

it("issues a uniform that beats whatever the place would have worn", () => {
  for (const [culture, year] of [
    ["european", 1969],
    ["east-asian", 2150],
  ] as const) {
    const crew = crowd(culture, year, { roles: ["astronaut"] });
    expect(crew.every((w) => w.garment === "suit")).toBe(true);
    expect(crew.every((w) => w.footwear === "boots")).toBe(true);
    expect(share(crew, (w) => w.headwear === "visor")).toBeGreaterThan(0.3);
  }
  // Nobody was in a pressure suit before there was anywhere to wear one.
  expect(
    crowd("european", 1900, { roles: ["astronaut"] }).map((w) => w.garment),
  ).not.toContain("suit");
  // And a uniform does not leak onto the people standing next to them.
  expect(crowd("european", 1969).map((w) => w.garment)).not.toContain("suit");
});

it("puts soldiers and sailors in their own dress, in any century", () => {
  const troops = crowd("european", 1916, { roles: ["soldier"] });
  expect(troops.every((w) => w.footwear === "boots")).toBe(true);
  expect(share(troops, (w) => w.headwear === "helmet")).toBeGreaterThan(0.3);
  expect(crowd("european", 1916).map((w) => w.headwear)).not.toContain("helmet");
  // The steppe keeps its own leg under an early soldier's coat.
  const early = crowd("east-asian", 1200, { roles: ["soldier"] });
  expect(share(early, (w) => w.headwear === "helmet")).toBeGreaterThan(0.3);
  // Wide-cut legs and a striped shirt, wherever the ship happens to be.
  for (const culture of ["european", "southeast-asian"]) {
    const crew = crowd(culture, 1780, { roles: ["sailor"] });
    expect(share(crew, (w) => w.leggings === "wide")).toBeGreaterThan(0.4);
    expect(share(crew, (w) => w.motif === "stripes")).toBeGreaterThan(0.4);
  }
});

it("spawns court dress for the few, and only while it existed", () => {
  // About one person in five hundred: the emperor, not the merchant.
  const rate =
    Array.from({ length: 20000 }, (_, i) => meansOf({ id: `pop-${i}` })).filter(
      (m) => m === "elite",
    ).length / 20000;
  expect(rate).toBeGreaterThan(0.001);
  expect(rate).toBeLessThan(0.006);
  // A stated title reaches it directly, wherever the world is set.
  expect(meansOf({ id: "x", roles: rolesFrom("Empress of Brazil") })).toBe("elite");
  const court = crowd("european", 1760, { means: "elite", sex: "female" });
  expect(share(court, (w) => w.garment === "gown")).toBeGreaterThan(0.3);
  expect(share(court, (w) => w.silhouette === "pannier")).toBe(1);
  expect(court.map((w) => w.headwear)).not.toContain("wig");
  // Hair and wigs follow the decade: ringlets, the full-bottomed wig and the fontange, small curls, the pouf, the hedgehog.
  const worn = (year: number, sex: string) => new Set(crowd("european", year, { means: "elite", sex, age: 30 }, 40).map((w) => w.headwear === "none" ? w.hairdress : w.headwear));
  for (const [year, hers, his] of [[1660, "ringlets", "long"], [1672, "ringlets", "periwig"], [1700, "fontange", "periwig"], [1740, "close-curls", "powdered"],
    [1775, "pouf", "powdered"], [1788, "hedgehog", "powdered"]] as const) {
    expect([...worn(year, "female")], `${year}`).toEqual([hers]);
    expect([...worn(year, "male")], `${year}`).toContain(his);
  }
  expect(crowd("european", 1810, { means: "elite", sex: "male" }).map((w) => w.headwear)).not.toContain("wig");
  expect(court.map((w) => w.leggings)).not.toContain("trousers");
  // Court dress reaches the elite of any region, not only Europe.
  const hawaii = crowd("australian-pacific", 1860, { means: "elite", sex: "female" }, 200, [-157, 21]);
  expect(share(hawaii, (w) => w.garment === "gown")).toBeGreaterThan(0.3);
  // Nobody ordinary is wearing it, and the wig belongs to its own century.
  expect(crowd("european", 1760).map((w) => w.headwear)).not.toContain("wig");
  expect(crowd("european", 1900, { means: "elite" }).map((w) => w.headwear)).not.toContain("wig");
});

it("dresses the future by its regions, as the present is", () => {
  const casual = (w: { leggings?: string; garment: string }) => w.leggings === "jeans" || w.garment === "tee";
  const female = { sex: "female" } as const;
  expect(share(crowd("european", 2050), casual)).toBeGreaterThan(0.5);
  expect(share(crowd("south-asian", 2050, female), casual)).toBeLessThan(share(crowd("european", 2050, female), casual));
  const fibres = Array.from({ length: 100 }, (_, i) => clothFor({ id: `f-${i}` }, { year: 2050, setting: place("european", 2050) }));
  expect(fibres.some((c) => c.material === "synthetic")).toBe(true);
});

it("puts most of the present in jeans and T-shirts, and fewer where regional dress holds", () => {
  const casual = (w: { leggings?: string; garment: string }) => w.leggings === "jeans" || w.garment === "tee";
  expect(share(crowd("european", 2015), casual)).toBeGreaterThan(0.5);
  expect(share(crowd("south-asian", 2015, { sex: "female" }), casual)).toBeLessThan(share(crowd("european", 2015, { sex: "female" }), casual));
  expect(share(crowd("european", 1950), casual)).toBe(0);
  // Men after 1900 are out of hose.
  expect(crowd("european", 1967, { sex: "male" }).map((w) => w.leggings)).not.toContain("hose");
});

it("names modern cloth the way a modern wearer would", () => {
  const modern = { year: 2025, id: "garment-long-tunic" };
  const name = clothName(
    "Long tunic",
    { material: "synthetic", dye: "bleached", quality: 0 },
    "x",
    modern,
  );
  expect(name).toMatch(/^White (polyester|nylon|acrylic) tunic dress$/);
  // Polyester fades; it does not fray or spin.
  expect(
    clothName("Shirt", { material: "synthetic", dye: "vat", quality: -1 }, "q", {
      year: 2025,
      id: "garment-shirt",
    }),
  ).toMatch(
    /^(Faded|Pilled|Bobbled|Stained|Sun-bleached) blue polyester [a-z- ]*shirt$/i,
  );
  // Rayon before the war, and nothing renamed before the shops.
  expect(
    clothName("T-shirt", { material: "synthetic", dye: "woad", quality: 0 }, "x", {
      year: 1930,
      id: "garment-tee",
    }),
  ).toMatch(/^Blue (rayon|viscose) T-shirt$/);
  // Nothing is renamed before the shops that sold it.
  expect(
    clothName("Tunic", { material: "linen", dye: "woad", quality: 0 }, "x", {
      year: 1200,
      id: "garment-tunic",
    }),
  ).toBe("Woad-blue linen tunic");
});

it("draws every wearable it offers", async () => {
  const { garmentIconFor } = await import("../src/render/garment-icons");
  const { wearableItems } = await import("../src/content/characters/wearables");
  const missing = Object.keys(wearableItems).filter((id) => !garmentIconFor(id));
  expect(missing).toEqual([]);
});

it("gives each worn item the colour the figure is drawn in", async () => {
  const { wornFromWearing } = await import("../src/core/wearing");
  const setting = place("east-asian", -1135, 137, 35);
  const loud: string[] = [];
  for (let i = 0; i < 200; i++) {
    const id = `jp-${i}`;
    const w = wardrobeFor({ id, age: 30 }, { year: -1135, setting }, base);
    const c = clothFor({ id, age: 30 }, { year: -1135, setting }, undefined, w.color);
    // The item list says what the figure shows: one dye per part, not one
    // dye for the whole person.
    const body = wornFromWearing(w, c).body;
    if (body)
      expect(parseCloth(body)?.cloth.dye).toBe(dyeAt(w.color) ?? c.dye);
    if (dyes[c.dye].tier !== "common") loud.push(c.dye);
  }
  // Dyeing at scale is a later thing: Bronze Age cloth is mostly earth.
  expect(loud.length).toBeLessThan(30);
  expect(loud).not.toContain("weld");
});

it("keeps modern men out of dresses, hemp and mauve", () => {
  const setting = place("european", 2009);
  for (let i = 0; i < 200; i++) {
    const man = { id: `nola-${i}`, sex: "male" as const, age: 34 };
    const w = wardrobeFor(man, { year: 2009, setting }, base);
    expect(["dress", "skirt", "gown"]).not.toContain(w.garment);
    const c = clothFor(man, { year: 2009, setting });
    expect(c.dye).not.toBe("aniline");
  }
  const hemp = Array.from({ length: 300 }, (_, i) =>
    clothFor({ id: `h-${i}` }, { year: 2009, setting }).material,
  ).filter((m) => m === "hemp").length;
  expect(hemp).toBeLessThan(15);
});

it("resolves compatible outfit details after selecting the garment", () => {
  const pool: GarmentKit[] = [{ id: "compat", label: "Compat", scope: { years: [0, 2000] },
    garment: [{ value: "shirt" }], sleeves: [{ value: "loose", garments: ["robe"] }, { value: "long", garments: ["shirt"] }],
    front: [{ value: "cross", garments: ["robe"] }], cut: [{ value: "full", garments: ["robe"] }] }];
  const w = wardrobeFor({ id: "compatible" }, { year: 1000 }, base, pool);
  expect(w.sleeves).toBe("long");
  expect(w.front).toBe("closed");
  expect(w.cut).toBe("straight");
});

it("keeps unsewn clothing sleeveless and robe cloth coherent across regions", () => {
  for (const culture of ["european", "east-asian", "south-asian", "southeast-asian", "west-central-african", "andean", "australian-pacific"]) {
    for (const w of crowd(culture, 1200)) {
      if (["wrap", "none", "loincloth", "poncho"].includes(w.garment)) expect(w.sleeves).toBe("none");
      if (["robe", "open-robe", "dress", "long-tunic"].includes(w.garment)) expect(w.lowerColor).toBe(w.color);
    }
  }
});

it("scopes historical accessories to their wearers and keeps the bowler out of earlier Europe", () => {
  expect(crowd("european", 1800).map((w) => w.headwear)).not.toContain("bowler");
  const paris = place("european", 1888), japan = place("east-asian", 1850, 135.77, 35.01);
  const canes = Array.from({ length: 80 }, (_, i) => accessoryFor({ id: `cane-${i}`, sex: "male", age: 50, means: "wealthy" }, { year: 1888, setting: paris }, "coat"));
  expect(canes).toContain("walking-cane");
  expect(accessoryFor({ id: "child", sex: "male", age: 8, means: "wealthy" }, { year: 1888, setting: paris }, "coat")).toBeUndefined();
  const fans = Array.from({ length: 40 }, (_, i) => accessoryFor({ id: `fan-${i}`, sex: "female", age: 30, roles: ["geisha"] }, { year: 1850, setting: japan }, "open-robe"));
  expect(fans.filter((id) => id === "fan").length).toBeGreaterThan(20);
  expect(accessoryFor({ id: "elsewhere", roles: ["geisha"] }, { year: 1850, setting: paris }, "open-robe")).toBeUndefined();
});

it("puts aprons on the trades that wore them and ruffs only in their decades", () => {
  const london = place("european", 1600, -0.1, 51.5);
  const smiths = Array.from({ length: 40 }, (_, i) =>
    wardrobeFor({ id: `smith-${i}`, livelihood: "blacksmith", sex: "male" }, { year: 1600, setting: london }, base).apron);
  expect(smiths.filter((a) => a === "leather").length).toBeGreaterThan(20);
  expect(smiths).not.toContain("cloth");
  const gentry = (year: number) => Array.from({ length: 40 }, (_, i) =>
    wardrobeFor({ id: `g-${i}`, means: "wealthy" }, { year, setting: place("european", year, -0.1, 51.5) }, base).neckwear);
  expect(gentry(1600)).toContain("ruff");
  expect(gentry(1700)).not.toContain("ruff");
  expect(gentry(1450).every((n) => !n || n === "none")).toBe(true);
});

it("arms soldiers by place and period, never children, and dresses the new layers where they were worn", () => {
  const arms = (culture: Parameters<typeof place>[0], year: number, lon: number, lat: number, who: object) =>
    Array.from({ length: 30 }, (_, i) => wardrobeFor({ id: `a-${i}`, age: 30, sex: "male", ...who }, { year, setting: place(culture, year, lon, lat) }, base).sidearm);
  expect(arms("east-asian", 1700, 135.8, 35, { livelihood: "soldier" })).toContain("katana");
  expect(arms("north-african-west-asian", 1600, 32.5, 37.9, { livelihood: "soldier" })).toContain("sabre");
  expect(arms("european", 1700, -0.1, 51.5, { livelihood: "soldier", age: 9 }).every((s) => !s || s === "none")).toBe(true);
  expect(arms("european", 1950, -0.1, 51.5, { livelihood: "soldier" }).every((s) => !s || s === "none")).toBe(true);
  const london = place("european", 1800, -0.1, 51.5);
  const vests = Array.from({ length: 30 }, (_, i) =>
    wardrobeFor({ id: `v-${i}`, sex: "male", age: 40, means: "wealthy" }, { year: 1800, setting: london }, { ...base, garment: "coat" }).waistcoat);
  expect(vests).toContain("figured");
  const shawls = Array.from({ length: 30 }, (_, i) => wardrobeFor({ id: `s-${i}`, sex: "female", age: 40, means: "common" }, { year: 1850, setting: london }, base).shawl);
  expect(shawls.some((s) => s && s !== "none")).toBe(true);
});

it("does not cut the hat, the top and the legs from one bolt", () => {
  // Harare, 612: a wrap over a sarong under a head wrap came out one dye.
  const people = crowd("east-southern-african", 612, {}, 200, [31, -18]);
  const layered = people.filter((w) => w.leggings && w.leggings !== "none" && !["robe", "open-robe", "dress", "long-tunic", "gown"].includes(w.garment));
  expect(layered.length).toBeGreaterThan(10);
  for (const w of layered) expect(w.lowerColor).not.toBe(w.color);
  const hatted = people.filter((w) => ["wrap", "headscarf", "turban", "band"].includes(w.headwear));
  expect(hatted.filter((w) => w.headColor === w.color && w.color === w.lowerColor)).toEqual([]);
});

it("dresses each church's clergy by their office", () => {
  const priest = (label: string, [culture, year, lon, lat]: [string, number, number, number], i: number) =>
    wardrobeFor({ id: `cleric-${label}-${i}`, age: 45, sex: "male", livelihood: "religious-specialist", roles: rolesFrom(label) },
      { year, setting: place(culture, year, lon, lat) }, base);
  const novgorod: [string, number, number, number] = ["european", 1200, 31.3, 58.5];
  const moscow: [string, number, number, number] = ["european", 1700, 37.6, 55.75];
  const gondar: [string, number, number, number] = ["west-central-african", 1700, 37.46, 12.6];
  for (let i = 0; i < 8; i++) {
    expect(priest("Orthodox priest", novgorod, i)).toMatchObject({ garment: "robe", headwear: "cap" });
    expect(priest("Orthodox priest", moscow, i).headwear).toBe("fez");
    expect(priest("Monk", moscow, i).headwear).toBe("veil");
    expect(priest("Deacon", moscow, i).headwear).toBe("none");
    expect(priest("Bishop", moscow, i).headwear).toBe("veil");
    expect(priest("Priest", gondar, i)).toMatchObject({ headwear: "turban", mantle: true });
    expect(priest("Parish priest", ["european", 1300, 2.35, 48.85], i).belt).toBe("cord");
    expect(priest("Granthi", ["south-asian", 1700, 74.87, 31.64], i)).toMatchObject({ headwear: "dastar", sidearm: "dagger" });
    expect(priest("Mobad", ["north-african-west-asian", 600, 54.4, 31.9], i).headwear).toBe("wrap");
  }
});

it("dresses the regions that had only a culture-wide kit in their own everyday clothes", () => {
  const ids = (culture: string, lon: number, lat: number, year: number) =>
    kitsFor({ culture, lon, lat, year, community: "" } as never, year).map((k) => k.id);
  expect(ids("european", 28.97, 41.01, 1000)).toContain("byzantine");
  expect(ids("european", 31.3, 58.5, 1200)).toContain("rus");
  expect(ids("european", 25, 68.5, 1700)).toContain("sami");
  expect(ids("west-central-african", 39.5, -8.96, 1350)).toContain("swahili");
  expect(ids("east-southern-african", 38.7, 12, 1600)).toContain("ethiopian-highlands");
  expect(ids("east-southern-african", 30.9, -20.3, 1350)).toContain("shona");
  expect(ids("north-african-west-asian", 45, 25, 1750)).toContain("bedouin");
  expect(ids("north-african-west-asian", 8, 18, 1800)).toContain("tuareg");
  expect(ids("north-african-west-asian", 52.9, 29.9, -400)).toContain("persia-achaemenid");
  expect(ids("north-african-west-asian", 52.6, 29.6, 400)).toContain("persia-parthian-sasanian");
  expect(ids("north-african-west-asian", 51.7, 32.7, 1650)).toContain("persia-safavid");
  expect(ids("east-asian", 127, 37.6, 1700)).toContain("korea-joseon");
  expect(ids("east-asian", 88.6, 33.5, 1700)).toContain("tibetan");
  expect(ids("other-indigenous-american", -101, 44, 1850)).toContain("plains");
  expect(ids("east-asian", 135.8, 35, 900)).toContain("japan-early");
  expect(ids("north-african-west-asian", 31.2, 30, -1300)).toContain("egypt-linen");
  const egypt = crowd("north-african-west-asian", -1300, {}, 200, [31.2, 30]);
  for (const hat of ["wrap", "turban", "cap"]) expect(egypt.map((w) => w.headwear)).not.toContain(hat);
  expect(crowd("east-asian", 900, {}, 200, [135.8, 35]).map((w) => w.headwear)).not.toContain("wrap");
});

it("hangs at the neck what the place and period wore there", () => {
  const neck = (rows: ReturnType<typeof crowd>) => rows.map((w) => (w.necklace ? w.neckStyle : "none"));
  const egypt = neck(crowd("north-african-west-asian", -1300, {}, 200, [31.2, 30]));
  expect(share(egypt, (n) => n === "collar")).toBeGreaterThan(0.2);
  expect(neck(crowd("european", -100, {}, 200, [4.8, 45.7]))).toContain("torc");
  expect(neck(crowd("european", 1850))).not.toContain("torc");
  // Han, Korean and Japanese dress left the neck bare.
  expect(new Set(neck(crowd("east-asian", 1700, {}, 200, [135.8, 35])))).toEqual(new Set(["none"]));
  const rome = (over: Record<string, unknown>) => neck(crowd("european", 100, over, 200, [12.5, 41.9]));
  expect(share(rome({ sex: "male", age: 8, standing: "free" }), (n) => n === "pendant")).toBeGreaterThan(0.4);
  expect(new Set(rome({ sex: "male", age: 40 }))).toEqual(new Set(["none"]));
});

it("puts the helmet of the period on a guard, and the bonnet on a Victorian woman", () => {
  const hats = (rows: ReturnType<typeof crowd>) => rows.map((w) => w.headwear);
  expect(share(hats(crowd("european", 100, { roles: ["guard"] }, 200, [12.5, 41.9])), (h) => h === "galea")).toBeGreaterThan(0.8);
  expect(share(hats(crowd("european", 1550, { roles: ["guard"] })), (h) => h === "morion")).toBeGreaterThan(0.4);
  expect(hats(crowd("european", 1300, { roles: ["guard"] }))).not.toContain("morion");
  expect(share(hats(crowd("european", 1855, { sex: "female", means: "common" })), (h) => h === "bonnet")).toBeGreaterThan(0.4);
  expect(hats(crowd("european", 1900, { sex: "female" }))).not.toContain("bonnet");
  expect(share(hats(crowd("inner-eurasian", 1220)), (h) => h === "fur-hat")).toBeGreaterThan(0.15);
});

it("dresses hair, hats and draped cloth by people and decade", () => {
  const of = <K extends string>(key: K, rows: ReturnType<typeof crowd>) => rows.map((w) => (w as Record<string, unknown>)[key]);
  const grown = { sex: "female", age: 30 };
  expect(share(of("hairdress", crowd("european", 1900, grown)), (h) => h === "pompadour")).toBeGreaterThan(0.5);
  expect(of("hairdress", crowd("european", 1925, grown))).not.toContain("pompadour");
  expect(share(of("hairdress", crowd("european", 1943, grown)), (h) => h === "rolls")).toBeGreaterThan(0.4);
  expect(share(of("hairdress", crowd("inner-eurasian", 1250, { sex: "male", age: 30 }, 200, [106.9, 47.9])), (h) => h === "braid-loops")).toBeGreaterThan(0.6);
  expect(of("hairdress", crowd("inner-eurasian", 1700, { sex: "male", age: 30 }, 200, [106.9, 47.9]))).not.toContain("braid-loops");
  expect(share(of("hairdress", crowd("north-african-west-asian", -1300, { age: 7 }, 200, [32.6, 25.7])), (h) => h === "sidelock")).toBeGreaterThan(0.6);
  expect(share(of("hairdress", crowd("mesoamerican", 1500, { sex: "female", age: 35 }, 200, [-99.1, 19.4])), (h) => h === "horns")).toBeGreaterThan(0.5);
  expect(share(of("headwear", crowd("west-central-african", 1850, grown)), (h) => h === "headtie")).toBeGreaterThan(0.4);
  expect(share(of("headwear", crowd("north-african-west-asian", 1900, { sex: "male", age: 30 }, 200, [36.3, 33.5])), (h) => h === "keffiyeh")).toBeGreaterThan(0.3);
  expect(of("headwear", crowd("european", -430, { sex: "male" }, 200, [23.7, 38]))).not.toContain("phrygian");
  expect(share(of("drape", crowd("european", -430, { age: 40 }, 200, [23.7, 38])), (d) => d === "cloth")).toBeGreaterThan(0.4);
  expect(share(of("drape", crowd("south-asian", 1600, grown)), (d) => d === "cloth")).toBeGreaterThan(0.3);
  expect(of("drape", crowd("european", 1600))).not.toContain("cloth");
  expect(share(of("makeup", crowd("southeast-asian", 1850, grown, 200, [96.1, 22])), (m) => m === "thanaka")).toBeGreaterThan(0.5);
  expect(share(of("makeup", crowd("european", 1750, { ...grown, means: "wealthy" })), (m) => m === "rouge")).toBeGreaterThan(0.6);
  expect(of("makeup", crowd("european", 1750, { ...grown, means: "poor" }))).not.toContain("rouge");
  expect(share(of("neckStyle", crowd("southeast-asian", 1900, grown, 200, [97.5, 19.5])), (n) => n === "rings")).toBeGreaterThan(0.6);
});

it("keeps the habit on Christian monks and nuns and the robe on Buddhist ones", () => {
  const dress = (label: string, sex: "male" | "female", culture: string, year: number, lon: number, lat: number, i: number) =>
    wardrobeFor({ id: `monastic-${label}-${i}`, age: 45, sex, livelihood: i % 2 ? "monastic" : "religious-specialist", roles: rolesFrom(label) },
      { year, setting: place(culture, year, lon, lat) }, base);
  for (let i = 0; i < 8; i++) {
    expect(dress("Monk", "male", "european", 1300, 2.35, 48.85, i).garment).toBe("robe");
    expect(dress("Nun", "female", "european", 1300, 2.35, 48.85, i).garment).toBe("robe");
    expect(dress("Monk", "male", "european", 1700, 37.6, 55.75, i).garment).toBe("robe");
    expect(dress("Monk", "male", "south-asian", 300, 80, 20, i).garment).toBe("wrap");
    expect(dress("Monk", "male", "southeast-asian", 1500, 100.5, 13.8, i).garment).toBe("wrap");
  }
});

it("dresses soldiers by the army of the place", () => {
  const ids = (culture: string, lon: number, lat: number, year: number) =>
    kitsFor({ culture, lon, lat, year, community: "" } as never, year).map((k) => k.id);
  expect(ids("north-african-west-asian", 28.97, 41.01, 1930)).not.toContain("uniform-red-army");
  expect(ids("north-african-west-asian", 28.97, 41.01, 1930)).not.toContain("uniform-africa");
  expect(ids("north-african-west-asian", 28.97, 41.01, 1900)).toContain("uniform-ottoman");
  expect(ids("east-asian", 121.5, 25.03, 1960)).not.toContain("uniform-pla");
  expect(ids("east-asian", 114.17, 22.3, 1960)).not.toContain("uniform-pla");
  expect(ids("east-asian", 116.4, 39.9, 1960)).toContain("uniform-pla");
  expect(ids("european", 37.6, 55.75, 1940)).toContain("uniform-red-army");
});

it("keeps unavailable dyes and fibres out of both the visible layers and the items", () => {
  const kit: GarmentKit = {
    id: "test-weaver", label: "Weaver", scope: { years: [1000, 1800] },
    garment: [{ value: "shirt" }],
    material: [{ value: "hemp" }, { value: "silk", garments: ["robe"] }, { value: "felt", share: 0 }],
    dye: [{ value: "madder" }, { value: "woad" }, { value: "indigo", garments: ["robe"] }, { value: "bleached", share: 0 }],
  };
  const palette = [dyes.madder.hex, dyes.woad.hex];
  for (let i = 0; i < 40; i++) {
    const who = { id: "weaver-" + i, age: 28 };
    const w = wardrobeFor(who, { year: 1500 }, base, [kit]);
    for (const color of [w.color, w.lowerColor, w.trim, w.cloakColor]) expect(palette).toContain(color);
    expect(w.trim).not.toBe(w.color);
    const cloth = clothFor({ ...who, garment: w.garment }, { year: 1500 }, [kit]);
    expect(cloth.material).toBe("hemp");
    expect(palette).toContain(dyes[cloth.dye].hex);
  }
});

it("distinguishes arid northern Mexico, the Mexica highlands and the Andes before contact", () => {
  const fibres = (culture: string, year: number, lon: number, lat: number) =>
    new Set(Array.from({ length: 80 }, (_, i) => clothFor({ id: "fibre-" + i, means: "common" },
      { year, setting: place(culture, year, lon, lat) }).material));
  const north = { year: -4328, setting: place("mesoamerican", -4328, -107.4, 24.8) };
  for (let i = 0; i < 30; i++) {
    const { ornament } = outfitFor({ id: "gatherer-" + i }, north, base);
    expect(["shell", "bone", "jet"]).toContain(ornament);
  }
  expect(fibres("mesoamerican", -4328, -107.4, 24.8)).toEqual(new Set(["agave", "hide"]));
  expect(fibres("mesoamerican", 1450, -99, 19.4)).toEqual(new Set(["agave", "cotton"]));
  expect(fibres("andean", 1450, -72, -13.5)).toEqual(new Set(["camelid", "cotton"]));
  const women = crowd("mesoamerican", 1450, { sex: "female" }, 50, [-99, 19.4]);
  expect(women.every(w => w.leggings === "sarong" && ["tunic", "long-tunic"].includes(w.garment))).toBe(true);
});

it("uses local cloth and finishes within the relevant time and place", () => {
  const nile = crowd("north-african-west-asian", 430, {}, 80, [31, 29]);
  expect(share(nile, w => w.motif === "clavi")).toBeGreaterThan(0.25);
  const sahel = crowd("west-central-african", 1500, {}, 80, [-3, 16.7]);
  expect(share(sahel, w => w.trimPattern === "strip")).toBeGreaterThan(0.2);
  const london = crowd("european", 1620, { sex: "male", means: "wealthy" }, 50, [0, 51.5]);
  expect(share(london, w => w.garment === "coat" && w.leggings === "breeches")).toBeGreaterThan(0.5);
  const kanga = (year: number) => kitsFor(place("east-southern-african", year, 39.2, -6.2), year)
    .some(k => k.id === "coastal-kanga");
  expect(kanga(1880)).toBe(false);
  expect(kanga(1900)).toBe(true);
});

it("keeps London and French coats distinct at the actual settlement grid coordinates", () => {
  const soldier = { sex: "male", livelihood: "soldier" };
  const british = crowd("european", 1750, soldier, 28, [-0.09375, 51.46875]);
  const french = crowd("european", 1750, soldier, 28, [2.35, 48.85]);
  expect(british.every(w => w.motif === "regimental" && (w.color === dyes.madder.hex || w.color === dyes.kermes.hex))).toBe(true);
  expect(french.every(w => (w.color === dyes.bleached.hex || w.color === dyes.greige.hex))).toBe(true);
  expect(clothFor({ id: "guard", ...soldier, sex: "male", age: 23, garment: "coat" },
    { year: 1750, setting: place("european", 1750, -0.09375, 51.46875) }).material).toBe("wool");
});
