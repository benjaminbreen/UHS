import { describe, expect, it } from "vitest";
import { outlookOf } from "../src/core/outlook";
import { livelihoodById } from "../src/content/characters/livelihoods";
import { characterAppearance, characterNameParts, generateCharacter } from "../src/content/characters/generate";
import { resolveCharacterContext } from "../src/content/characters/resolve";
import { integratedSetting } from "../src/content/geography/defaults";
import { populateCharacter } from "../src/content/geography/character";
import { packForSetting } from "../src/content/geography/pack";
import { livelihoodOf } from "../src/world/v3/routines";
import { goodsOf } from "../src/content/economy/goods";
import { resolveSetting, settingFor } from "../src/content/geography/resolve";
import { settingSchema } from "../src/content/geography/types";
import { composeWearing } from "../src/core/wearing";
import { wearableItems } from "../src/content/characters/wearables";
import { dyes, parseCloth } from "../src/content/characters/wardrobe";
import { generateBrowConnection, walkingStyles } from "../src/core/character";
import { featuredPlaces, places } from "../src/content/geography/places";
import type { Actor, Inventory } from "../src/core/types";
import { createSession, createSettingSession } from "../src/runtime/session";
import { carriedItems } from "../src/content/characters/carried";
import { deviceMessages, deviceModel, deviceModels } from "../src/content/devices";
import { deviceTexts, en as deviceText, localDeviceText } from "../src/content/device-text";
import { itemArt } from "../src/render/item-art";
import { items } from "../src/content/packs";
import { lifeOutline, lifeOutlineSchema, lifeStorySchema, localLife, wordCount, type LifeOutline } from "../src/narrator/life";
import { LifeBook } from "../src/runtime/lives";
import type { Runtime } from "../src/runtime/session";

const place = (id: string) => {
  const found = places.find((p) => p.id === id);
  if (!found) throw new Error(`Missing fixture place: ${id}`);
  return found;
};

describe("contextual character generation", () => {
  it("keeps regional hair textures and style weights in newly generated people", () => {
    for (const sex of ["male", "female"] as const) {
      const samples = ["london", "timbuktu", "beijing"].map(id => {
        const s = settingFor(place(id), 1400);
        const context = resolveCharacterContext(s);
        return Array.from({ length: 240 }, (_, i) => characterAppearance(s, "regional-hair", `person-${i}`, 25, context, sex));
      });
      const [european, african, eastAsian] = samples;
      expect(african.filter(a => a.hair === "curls").length).toBeGreaterThan(european.filter(a => a.hair === "curls").length + 15);
      expect(african.filter(a => a.face?.hairTexture === "coiled").length).toBeGreaterThan(150);
      expect(eastAsian.every(a => ["straight", "wavy"].includes(a.face!.hairTexture))).toBe(true);
      for (const hair of ["cropped", "curls", "long", "braid"])
        expect(african.some(a => a.hair === hair)).toBe(true);
    }
    const congo = resolveCharacterContext(settingFor(place("congo"), 1400));
    expect(congo.profile.id).toBe("community.congo-basin");
    expect(congo.appearance.hairScale).not.toEqual(resolveCharacterContext(settingFor(place("timbuktu"), 1400)).appearance.hairScale);
  });

  it("applies regional brow connection rates to both sexes", () => {
    for (const id of ["london", "konya", "delhi"]) {
      const s = settingFor(place(id), 2026);
      const context = resolveCharacterContext(s);
      expect(context.appearance.joinedBrowRate ?? 0.0075).toBe(id === "london" ? 0.0075 : 0.02);
      for (const sex of ["male", "female"] as const) for (let i = 0; i < 25; i++) {
        const person = `brow-${i}`;
        expect(characterAppearance(s, "brows", person, 30, context, sex).browConnection)
          .toBe(generateBrowConnection(`brows:character-v1:${person}`, 0, sex, context.appearance.joinedBrowRate));
      }
    }
  });

  it("keeps explicitly chosen US backgrounds on their own appearance kits through 2026", () => {
    const base = settingFor(place("london"), 2026);
    for (const [community, lon, lat, kit] of [
      ["us-anglo", -69.78, 44.31, "europe"],
      ["african-diaspora", -69.78, 44.31, "africa"],
      ["us-chinese", -122.4, 37.8, "east-asia"],
      ["us-latino", -118.2, 34, "americas"],
      ["indigenous-local", -69.78, 44.31, "americas"],
    ] as const) {
      const s = settingSchema.parse({ ...base, lon, lat, characterCommunity: community });
      for (const year of [2000, 2026]) {
        const context = resolveCharacterContext({ ...s, year });
        expect(context.profile.id).not.toContain("regional");
        expect(context.appearance.id).toBe(`appearance.${kit}-broad`);
      }
    }
  });

  it("names immigrant families in the US and gives the player the typed surname", () => {
    const fresno = settingSchema.parse({ ...settingFor(place("london"), 1925), lon: -119.7, lat: 36.7,
      characterCommunity: "us-armenian", familyName: "Kazarian" });
    for (const community of ["irish", "italian", "polish", "jewish", "armenian", "portuguese", "japanese"])
      expect(resolveCharacterContext(fresno, `us-${community}`).names?.id).toBe(`names-us-${community}`);
    const player = generateCharacter(fresno, "family", "player", 34);
    const kit = resolveCharacterContext(fresno, "us-armenian").names!;
    expect(player.origin.nameFamilies).toEqual(["Kazarian"]);
    expect([...kit.masculine, ...kit.feminine]).toContain(player.origin.namePersonal);
    expect(generateCharacter(fresno, "family", "neighbour", 34).name).not.toBe(player.name);
  });

  it("weights anatomy by background while retaining overlapping individual features", () => {
    const european = settingFor(place("london"), 2026);
    const eastAsian = settingFor(place("beijing"), 2026);
    const samples = [european, eastAsian].map(s => {
      const context = resolveCharacterContext(s);
      return Array.from({ length: 300 }, (_, i) => characterAppearance(s, "background-anatomy", `person-${i}`, 30, context));
    });
    const count = (k: number, pred: (a: typeof samples[number][number]) => boolean) => samples[k].filter(pred).length;
    expect(count(0, a => a.face?.eyelid === "crease")).toBeGreaterThan(count(1, a => a.face?.eyelid === "crease") + 100);
    expect(count(1, a => !!a.face?.epicanthus)).toBeGreaterThan(count(0, a => !!a.face?.epicanthus) + 150);
    expect(count(1, a => a.face?.nose === "short")).toBeGreaterThan(count(0, a => a.face?.nose === "short") + 20);
    for (const people of samples) {
      expect(new Set(people.map(a => a.face!.nose)).size).toBe(9);
      expect(new Set(people.map(a => a.face!.eyeShape)).size).toBe(3);
      expect(new Set(people.map(a => a.face!.epicanthus)).size).toBe(2);
    }
    expect(characterAppearance(european, "background-anatomy", "person-0", 30)).toEqual(samples[0][0]);
  });

  it("resolves a requested apprentice specialty to its work and a suitable starting age", () => {
    const setting = { ...settingFor(place("rome"), 100), role: "Apprentice Brewer" };
    for (let i = 0; i < 8; i++) {
      const seed = `brewer-${i}`;
      const populated = populateCharacter(setting, seed);
      const age = populated.character!.age!;
      const person = generateCharacter(populated, seed, "player", age, populated.role);
      const kit = livelihoodOf(packForSetting(populated), { origin: person.origin } as Actor);
      expect(age).toBeGreaterThanOrEqual(18);
      expect(age).toBeLessThanOrEqual(27);
      expect(person.role).toBe("Apprentice Brewer");
      expect(person.origin.specialty).toBe("brewer");
      expect(kit?.activity).toBe("Brewing");
      expect(goodsOf(kit)).toContain("drink");
      expect(goodsOf(kit, 1)).toEqual(["drink"]);
    }
  });

  it("keeps an apprentice baker's production tied to the specialty", () => {
    const setting = { ...settingFor(place("rome"), 100), role: "Apprentice Baker" };
    const populated = populateCharacter(setting, "apprentice-baker");
    const person = generateCharacter(populated, "apprentice-baker", "player", populated.character!.age!, populated.role);
    const kit = livelihoodOf(packForSetting(populated), { origin: person.origin } as Actor);
    expect(kit?.trade).toBe("baker");
    expect(goodsOf(kit, 1)).toEqual(["bread"]);
  });

  it("resolves and populates every featured place through the integrated path", () => {
    for (const featured of featuredPlaces) {
      const setting = integratedSetting(settingFor(featured));
      expect(() => resolveCharacterContext(setting)).not.toThrow();
      const populated = populateCharacter(setting, "featured-place-seed");
      expect(populated.characterRevision).toBe(2);
      expect(populated.character).toBeDefined();
      expect(populated.characterName.length).toBeGreaterThan(0);
      expect(populated.characterName).not.toMatch(/^Resident \d+$/);
    }
  });

  it("keeps field streams independent when a role changes", () => {
    const setting = settingFor(place("congo"), 1300);
    const farmer = generateCharacter(
      setting,
      "stream-seed",
      "npc-1",
      34,
      "farmer",
    );
    const traveler = generateCharacter(
      setting,
      "stream-seed",
      "npc-1",
      34,
      "traveler",
    );

    expect(traveler.name).toBe(farmer.name);
    // Hair reads the livelihood rank on purpose (b1aea46): labouring and
    // destitute people get practical styles, and a farmer labours where a
    // traveler does not. Every other field must still be untouched, which is
    // what catches one field's stream bleeding into the next. The body reads
    // rank too: mass, and the width and belly drawn from it.
    const {
      hair: farmerHair,
      physique: farmerBody,
      build: farmerBuild,
      bodyShape: farmerShape,
      ...farmerRest
    } = farmer.appearance;
    const {
      hair: travelerHair,
      physique: travelerBody,
      build: travelerBuild,
      bodyShape: travelerShape,
      ...travelerRest
    } = traveler.appearance;
    expect(travelerBody?.strength).toBe(farmerBody?.strength);
    // Dress reads rank through means, and ornament metal follows the cloth.
    const tools = (r: typeof farmerRest) => ({ ...r, wearing: undefined, adornment: { ...r.adornment, metal: undefined } });
    expect(tools(travelerRest)).toEqual(tools(farmerRest));
    expect(traveler.role).not.toBe(farmer.role);
  });

  it("preserves an explicit player name while using the same generated pathway as an NPC", () => {
    const setting = settingFor(place("virginia"), 1650);
    const player = generateCharacter(
      setting,
      "pathway-seed",
      "player",
      34,
      "farmer",
      "Martha Custis",
    );
    const npc = generateCharacter(
      setting,
      "pathway-seed",
      "npc-1",
      34,
      "farmer",
    );

    expect(player.name).toBe("Martha Custis");
    // Same work, not the same words for it: what a farmer is called is drawn
    // per person, so two of them in one village grow different crops.
    expect(player.origin.livelihood).toBe(npc.origin.livelihood);
    expect(player.appearance).not.toEqual(undefined);
    expect(npc.appearance).not.toEqual(undefined);

    const populated = populateCharacter(
      { ...setting, role: "Farmer", characterName: "Martha Custis" },
      "pathway-seed",
    );
    expect(populated.characterName).toBe("Martha Custis");
    expect(populated.role).toBe(player.role);
  });

  it("uses the Congo profile at its lower boundary with deep complexions and dark hair", () => {
    const setting = settingFor(place("congo"), 1300);
    const context = resolveCharacterContext(setting);
    expect(context.profile.id).toBe("community.congo-basin");
    expect(context.appearance.id).toBe("appearance.congo-basin-1000-1800");

    const people = ["a", "b", "c", "d"].map((id) =>
      generateCharacter(setting, "congo-seed", id),
    );
    for (const person of people) {
      expect(context.appearance.skin).toContain(person.appearance.skin);
      expect(context.appearance.hairColors).toContain(
        person.appearance.hairColor,
      );
    }
    expect(
      resolveCharacterContext(settingFor(place("congo"), 999)).profile.id,
    ).not.toBe("community.congo-basin");
  });

  it("keeps Australian interior 1400 generation local and excludes Roman-era and pastoral items", () => {
    const setting = settingFor(place("australia"), 1400);
    const context = resolveCharacterContext(setting);
    expect(context.profile.id).toBe("community.australian-interior-pre1788");
    expect(context.names?.id).toBe(
      "names-australian-interior-pama-nyungan-hypothesis",
    );

    for (const id of ["a", "b", "c", "d", "e"]) {
      const person = generateCharacter(setting, "australia-seed", id);
      expect(person.name).toMatch(/^[A-Z][a-z]+$/);
      expect(person.origin.nameFormat).toBe("personal");
      expect(person.origin.notes.join(" ")).toContain(
        "not words, names, or reconstructions from a real language",
      );
      for (const forbidden of ["grain", "wool", "coin"])
        expect(person.inventory).not.toHaveProperty(forbidden);
    }
    expect(
      resolveCharacterContext(settingFor(place("australia"), 1788)).profile.id,
    ).not.toBe("community.australian-interior-pre1788");
  });

  it("selects distinct Virginia communities and defaults European 1650 to English colonial", () => {
    const base = settingFor(place("virginia"), 1650);
    const english = resolveCharacterContext(base);
    const indigenous = resolveCharacterContext({
      ...base,
      characterCommunity: "indigenous-local",
    });
    const african = resolveCharacterContext({
      ...base,
      characterCommunity: "african-diaspora",
    });

    expect(english.community).toBe("english-colonial");
    expect(english.profile.id).toBe("community.english-colonial");
    expect(english.appearance.id).toBe("appearance.english-colonial-light");
    expect(indigenous.profile.id).toBe("community.indigenous-local-virginia");
    expect(african.profile.id).toBe("community.african-diaspora-virginia");
    expect(
      new Set([
        english.appearance.id,
        indigenous.appearance.id,
        african.appearance.id,
      ]).size,
    ).toBe(3);
    expect(english.names?.id).toBe("names-english-virginia-1607-1750");
    expect(indigenous.names?.id).toBe("names-virginia-algonquian-1607-1750");
  });

  it("filters livelihoods by water and filters inventories by the local allowance", () => {
    const landlocked = settingFor(place("australia"), 1400);
    const context = resolveCharacterContext(landlocked);
    expect(
      context.livelihoods.some((livelihood) => livelihood.id === "fisher"),
    ).toBe(false);
    expect(
      generateCharacter(landlocked, "water-seed", "fish", 34, "fisher").role,
    ).not.toBe("Fisher");

    const congo = resolveCharacterContext(settingFor(place("congo"), 1300));
    const person = generateCharacter(
      settingFor(place("congo"), 1300),
      "inventory-seed",
      "farmer",
      34,
      "farmer",
    );
    expect(
      Object.keys(person.inventory).every((key) =>
        congo.profile.allowedItems.includes(key as keyof Inventory) || key in carriedItems,
      ),
    ).toBe(true);
  });
});

it("uses nineteenth-century Haitian given-plus-family names instead of fictional syllables", () => {
  const haiti = settingFor(place("haiti"), 1850);
  const context = resolveCharacterContext(haiti);
  expect(context.names?.id).toBe("names-haiti-nineteenth-century");
  expect(context.names?.format).toBe("personal-family");
  for (let i = 0; i < 48; i++) {
    const person = generateCharacter(haiti, "haiti-name-regression", `person-${i}`);
    expect(person.name.split(" ").length).toBeGreaterThanOrEqual(2);
    expect(person.origin.nameFormat).toBe("personal-family");
    expect(person.origin.nameFamilies).toHaveLength(1);
  }
});

it("uses an explicit early-Sinitic-style hypothesis for north China in 2000 BCE", () => {
  const earlyChina = { ...settingFor(place("beijing"), -1999) };
  const context = resolveCharacterContext(earlyChina);
  expect(context.names?.id).toBe("names-north-china-prewriting-3000-1200bce");
  expect(context.names?.sources.length).toBeGreaterThan(0);
  expect(generateCharacter(earlyChina, "early-china", "person").name).toMatch(
    /^[A-Z][\p{L}]+$/u,
  );
});

it("replaces the Amazon fallback with a qualified local linguistic hypothesis", () => {
  const amazon = settingFor(place("amazon"), 1400);
  const context = resolveCharacterContext(amazon);
  expect(context.names?.id).toBe(
    "names-central-amazon-manao-oriented-hypothesis",
  );
  expect(context.names?.sources.length).toBeGreaterThan(0);
  expect(generateCharacter(amazon, "amazon-name", "person").origin.nameFormat).toBe(
    "personal",
  );
});

it("renders an Icelandic patronymic without treating it as a hereditary family name", async () => {
  const { characterNameParts } = await import(
    "../src/content/characters/generate"
  );
  const iceland = {
    ...settingFor(place("london"), 1850),
    placeId: "iceland-test",
    location: "Iceland",
    lon: -19,
    lat: 64.8,
  };
  const name = characterNameParts(iceland, "icelandic-regression", "person");
  expect(name.format).toBe("personal-patronymic");
  expect(name.display).toMatch(/\S*(?:son|dóttir)$/);
  expect(name.families).toEqual([]);
});

it("gives a hand-written kit's people names that match their sex, beside the kit's other traditions", async () => {
  const { characterNameParts } = await import(
    "../src/content/characters/generate"
  );
  const rome = settingFor(place("rome"), 100);
  const kit = resolveCharacterContext(rome).names!;
  expect(kit.id).toBe("names-roman-italy-100bce-476ce");
  const women = Array.from({ length: 60 }, (_, i) =>
    characterNameParts(rome, "roman-names", `w-${i}`, undefined, undefined, "female"),
  );
  for (const n of women.filter((n) => "tradition" in n && n.tradition === kit.id))
    expect(kit.feminine).toContain(n.personal);
  expect(women.some((n) => "tradition" in n && n.tradition === "ancient-greek")).toBe(true);
});
it("keeps multiword Burmese personal names intact and scopes them to the Burmese scenario", async () => {
  const { characterNameParts } = await import(
    "../src/content/characters/generate"
  );
  const setting = settingFor(place("burma"), 1350);
  const context = resolveCharacterContext(setting);
  expect(context.names?.format).toBe("personal");
  expect(context.names?.sources.length).toBeGreaterThan(0);
  const names = Array.from({ length: 80 }, (_, i) =>
    characterNameParts(setting, "burmese-names", `actor-${i}`),
  );
  expect(names.some((n) => n.display.includes(" "))).toBe(true);
  for (const n of names) {
    expect(n.display).toBe(n.personal);
    expect(n.families).toEqual([]);
    expect(n.display).not.toMatch(/^Resident /);
  }
});

it("orders family names by convention and can inherit them without splitting personal names", async () => {
  const { characterNameParts } = await import(
    "../src/content/characters/generate"
  );
  const chinese = settingFor(place("beijing"), 1450);
  const c = characterNameParts(chinese, "naming-order", "parent");
  expect(c.display).toBe(`${c.families[0]} ${c.personal}`);
  const child = characterNameParts(
    chinese,
    "naming-order",
    "child",
    undefined,
    c.families,
  );
  expect(child.families).toEqual(c.families);
  const spanish = {
    ...chinese,
    lon: -3.7,
    lat: 40.4,
    culture: "european" as const,
    year: 1950,
  };
  const s = characterNameParts(spanish, "naming-order", "parent");
  expect(s.families).toHaveLength(2);
  expect(s.display).toBe(`${s.personal} ${s.families.join(" ")}`);
  const inherited = characterNameParts(
    spanish,
    "naming-order",
    "child",
    undefined,
    ["García", "Ruiz"],
  );
  expect(inherited.families).toEqual(["García", "Ruiz"]);
  // A Chinese naming profile must not bleed into nearby Korea.
  expect(
    resolveCharacterContext({ ...chinese, lon: 126.97, lat: 37.56 }).names?.id,
  ).not.toBe(resolveCharacterContext(chinese).names?.id);
});

it("uses stable fictional names for still-uncovered contexts without claiming local authenticity", async () => {
  const { inventedName } = await import(
    "../src/content/characters/invented-name"
  );
  // The Amazon has a Guarani tradition, and the Falklands fell inside Patagonia
  // once its box was widened to cover them, so the uncovered case is now the
  // Antarctic Peninsula: no naming region claims it, and none should.
  const s = {
    ...settingFor(place("amazon"), 1400),
    lon: -64,
    lat: -69,
    placeId: "uncovered-indigenous-american-context",
  };
  const people = Array.from({ length: 96 }, (_, i) =>
    generateCharacter(s, "amazon-regression", `person-${i}`),
  );
  expect(new Set(people.map((p) => p.name)).size).toBeGreaterThan(85);
  for (const [i, person] of people.entries()) {
    expect(person.name).toBe(inventedName("amazon-regression", `person-${i}`));
    expect(person.name).not.toMatch(/\d/);
    expect(person.origin.nameKit).toBeUndefined();
    expect(person.origin.nameFormat).toBe("invented");
  }
  expect(
    generateCharacter(
      s,
      "amazon-regression",
      "player",
      34,
      "Traveler",
      "My chosen name",
    ).name,
  ).toBe("My chosen name");
});

it("puts generated personal accessories in real inventory and in the hand", () => {
  const setting = settingFor(place("kyoto"), 1850);
  const people = Array.from({ length: 40 }, (_, i) => generateCharacter(setting, "accessories", `person-${i}`, 30, "Geisha"));
  const held = people.filter((person) => person.heldItem === "fan");
  expect(held.length).toBeGreaterThan(20);
  for (const person of held) expect(person.inventory.fan).toBe(1);
  const early = generateCharacter(settingFor(place("kyoto"), 1200), "accessories", "early", 30, "Geisha");
  expect(early.heldItem).toBeUndefined();
});

it("applies regional wardrobes to ordinary generated residents as well as scenarios", () => {
  const people = Array.from({ length: 30 }, (_, i) => generateCharacter(settingFor(place("paris"), 1888), "ordinary-wardrobe", `resident-${i}`, 34));
  for (const person of people) {
    const garments=["shirt", "coat", "dress", "skirt", "gown"];
    if(person.origin.livelihood==="religious-specialist")garments.push("robe");
    expect(garments).toContain(person.appearance.wearing.garment);
    expect(person.appearance.wearing.cut).toBeDefined();
  }
  const gentleman = generateCharacter(settingFor(place("paris"), 1888), "ordinary-wardrobe", "gentleman", 34, "Gentleman", "Jacques Laurent", undefined, "male");
  expect(gentleman.appearance.wearing.garment).toBe("coat");
  expect(["bowler", "top-hat", "boater"]).toContain(gentleman.appearance.wearing.headwear);
});

it("gives new local populations varied component names while preserving unpinned naming", () => {
  const london = { ...settingFor(place("london"), 1550), namingRevision: undefined };
  const older = Array.from({ length: 100 }, (_, i) => characterNameParts(london, "name-review", `npc-${i}`));
  expect(new Set(older.map((n) => n.display)).size).toBe(25);
  expect(older.every((n) => n.families.length === 0)).toBe(true);
  const richer = Array.from({ length: 100 }, (_, i) => characterNameParts({ ...london, namingRevision: 1 }, "name-review", `npc-${i}`));
  expect(new Set(richer.map((n) => n.display)).size).toBeGreaterThan(85);
  expect(richer.every((n) => n.format === "personal-family" && n.families.length === 1)).toBe(true);
  for (const [id, year] of [["paris", 1450], ["rome", 1450], ["virginia", 1650]] as const) {
    const local = { ...settingFor(place(id), year), namingRevision: 1 as const };
    const names = Array.from({ length: 30 }, (_, i) => characterNameParts(local, "local-components", `npc-${i}`));
    expect(names.every((n) => n.families.length === 1), id).toBe(true);
  }
  expect(populateCharacter(london, "new-world").namingRevision).toBe(1);
});

it("keeps early bynames separate from hereditary surnames", () => {
  const early = { ...settingFor(place("london"), 1200), namingRevision: 1 as const };
  const parent = characterNameParts(early, "byname", "parent");
  const child = characterNameParts(early, "byname", "child", undefined, ["Smith"]);
  expect(parent.format).toBe("personal-byname");
  expect(parent.display).not.toBe(parent.personal);
  expect(parent.families).toEqual([]);
  expect(child.families).toEqual([]);
  const later = characterNameParts({ ...early, year: 1550 }, "byname", "child", undefined, ["Smith"]);
  expect(later.families).toEqual(["Smith"]);
});

it("inherits a Roman family component while displaying its feminine form", () => {
  const rome = { ...settingFor(place("rome"), 100), namingRevision: 1 as const };
  const tradition = resolveCharacterContext(rome).names!.id;
  const father = generateCharacter(rome, "roman-family", "father", 40, undefined, undefined, ["Cornelius"], "male", tradition);
  const daughter = generateCharacter(rome, "roman-family", "daughter", 12, "Child", undefined, father.origin.nameFamilies, "female", tradition);
  expect(father.name).toMatch(/^Cornelius /);
  expect(daughter.name).toMatch(/^Cornelia /);
  expect(daughter.origin.nameFamilies).toEqual(father.origin.nameFamilies);
  expect(daughter.origin.namePersonal).toBeDefined();
});

it("builds patronymics from an actual parent's personal name across generations", () => {
  const iceland = { ...settingFor(place("london"), 1850), namingRevision: 1 as const, placeId: "iceland-test", lon: -19, lat: 64.8 };
  const tradition = resolveCharacterContext(iceland).names!.id;
  const father = generateCharacter(iceland, "real-parent", "father", 40, undefined, undefined, undefined, "male", tradition, { personal: "Jón" });
  const daughter = generateCharacter(iceland, "real-parent", "daughter", 12, "Child", undefined, undefined, "female", tradition, { parentPersonal: father.origin.namePersonal });
  expect(daughter.name).toMatch(/ Jónsdóttir$/);
  expect(daughter.origin.nameParentPersonal).toBe("Jón");
  expect(daughter.origin.nameFamilies).toEqual([]);
  const son = generateCharacter(iceland, "real-parent", "son", 12, "Child", undefined, undefined, "male", tradition, { personal: "Einar", parentPersonal: "Jón" });
  const grandson = generateCharacter(iceland, "real-parent", "grandson", 6, "Child", undefined, undefined, "male", tradition, { parentPersonal: son.origin.namePersonal });
  expect(son.name).toBe("Einar Jónsson");
  expect(grandson.name).toMatch(/ Einarsson$/);
  const maternal = characterNameParts(iceland, "real-parent", "maternal", undefined, undefined, "female", tradition, { parentPersonal: "Helga" });
  expect(maternal.display).toMatch(/ Helgudóttir$/);
});

it("retries only a name, retaining the person's family, community and generated traits", () => {
  const london = { ...settingFor(place("london"), 1550), namingRevision: 1 as const };
  const original = generateCharacter(london, "name-only-retry", "person", 34, "Farmer");
  const retried = generateCharacter(london, "name-only-retry", "person", 34, "Farmer", undefined, undefined, undefined, undefined, { avoid: new Set([original.name]) });
  expect(retried.name).not.toBe(original.name);
  const { name: _oldName, origin: oldOrigin, ...oldTraits } = original;
  const { name: _newName, origin: newOrigin, ...newTraits } = retried;
  expect(newTraits).toEqual(oldTraits);
  expect(newOrigin).toEqual({ ...oldOrigin, namePersonal: newOrigin.namePersonal });
  expect(retried).toEqual(generateCharacter(london, "name-only-retry", "person", 34, "Farmer", undefined, undefined, undefined, undefined, { avoid: new Set([original.name]) }));
  const custom = generateCharacter(london, "name-only-retry", "custom", 34, undefined, "My chosen name", undefined, undefined, undefined, { avoid: new Set(["My chosen name"]) });
  expect(custom.name).toBe("My chosen name");
  expect(custom.origin.namePersonal).toBeUndefined();
});

it("reports atlas naming traditions without falsely claiming invented syllables", () => {
  const london = { ...settingFor(place("london"), 1850), characterRevision: 2 as const, namingRevision: 1 as const };
  expect(resolveCharacterContext(london).names).toBeUndefined();
  expect(resolveCharacterContext(london).traditions).toBeDefined();
  expect(packForSetting(london).evidence.some((e) => e.id === "character-names-unresearched")).toBe(false);
  const unsupported = { ...london, placeId: "uncovered", lon: -65, lat: -69 };
  expect(packForSetting(unsupported).evidence.some((e) => e.id === "character-names-unresearched")).toBe(true);
  const roman = { ...london, ...settingFor(place("rome"), 100) };
  const evidence = packForSetting(roman).evidence;
  expect(evidence.some((e) => e.id === "character-names-roman-italy-100bce-476ce" && !!e.url)).toBe(true);
});

it("marks faces only where and when a people did", () => {
  const marks = (id: string, year: number, sex: "male" | "female") => {
    const setting = integratedSetting(settingFor(place(id), year));
    return Array.from({ length: 60 }, (_, i) => generateCharacter(setting, "marks", `npc-${i}`, 35, undefined, undefined, undefined, sex).appearance.adornment?.marks ?? "none");
  };
  expect(marks("city-auckland", 1800, "male")).toContain("moko");
  expect(marks("city-auckland", 1800, "female")).not.toContain("moko");
  expect(marks("city-auckland", 1800, "female")).toContain("lip-chin");
  expect(marks("city-auckland", 1990, "male")).not.toContain("moko");
  expect(marks("city-hakodate", 1700, "female")).toContain("lip-chin");
  expect(new Set(marks("kyoto", 1700, "female"))).toEqual(new Set(["none"]));
  expect(marks("city-juba", 1900, "male")).toContain("forehead-lines");
  expect(marks("cairo", -1300, "male").filter((m) => m === "kohl").length).toBeGreaterThan(20);
});

it("puts a plug or disc in the lip only among peoples who wore one", () => {
  const lips = (id: string, year: number, sex: "male" | "female") => {
    const setting = integratedSetting(settingFor(place(id), year));
    return Array.from({ length: 80 }, (_, i) => generateCharacter(setting, "lips", `npc-${i}`, 35, undefined, undefined, undefined, sex).appearance.adornment?.lip ?? "none");
  };
  expect(lips("mexico", 1500, "male")).toContain("labret");
  expect(new Set(lips("mexico", 1500, "female"))).toEqual(new Set(["none"]));
  expect(new Set(lips("mexico", 1800, "male"))).toEqual(new Set(["none"]));
  expect(lips("city-sitka", 1750, "female")).toContain("labret");
  expect(new Set(lips("london", 1750, "female"))).toEqual(new Set(["none"]));
});

it("varies the player's clothes with the seed", () => {
  const s = settingFor(place("london"), 1701);
  const worn = new Set(["a", "b", "c", "d", "e", "f"].map((seed) => JSON.stringify(generateCharacter(s, seed, "player", 34).appearance.wearing)));
  expect(worn.size).toBeGreaterThan(1);
});

it.runIf(!!process.env.FULL)("uses actual household parents for patronymics and preserves family traditions", () => {
  const s = { ...settingFor(place("london"), 1850), placeId: "iceland-family", lon: -19, lat: 64.8,
    settlement: "village" as const, geographyMode: "configured" as const, water: "none" as const,
    environment: { ecology: "temperate-woodland" as const, landform: "plain" as const,
      population: "sparse" as const, start: "resident" as const, household: "extended" as const },
    character: { appearanceSeed: "iceland-family", age: 42, hunger: 8, fatigue: 0 },
  };
  const engine = createSettingSession(s, "iceland-family");
  const people = [engine.state.player, ...engine.state.actors];
  let checked = 0;
  for (const child of people) {
    if (child.origin?.nameFormat !== "personal-patronymic") continue;
    const parents = child.relations?.filter((r) => r.kind === "parent")
      .map((r) => people.find((a) => a.id === r.other)).filter((a): a is Actor => !!a);
    const parent = parents?.find((a) => a.origin?.sex === "male") ?? parents?.[0];
    const head = engine.state.households?.find((h) => h.id === child.householdId)?.members[0];
    if (head === child.id && parent?.origin?.sex !== "male") continue;
    if (!parent?.origin?.namePersonal) continue;
    expect(child.origin.nameParentPersonal, child.name).toBe(parent.origin.namePersonal);
    expect(child.origin.nameTradition).toBe(parent.origin.nameTradition);
    expect(child.origin.community).toBe(parent.origin.community);
    checked++;
  }
  expect(checked).toBeGreaterThan(0);
}, 240000);


it("equips an early American hunter with a spear instead of a bow", () => {
  const hunter = generateCharacter(settingFor(place("mexico"), -8099), "early-hunter", "player", 34, "Hunter");
  expect(hunter.inventory.spear).toBe(1);
  expect(hunter.inventory.bow).toBeUndefined();
  expect(hunter.inventory.arrow).toBeUndefined();
});

it("draws a plausible street in 1899 Denver", () => {
  const s = settingFor(place("city-denver"), 1899);
  const people = Array.from({ length: 400 }, (_, i) =>
    generateCharacter(s, "denver-1899", `p${i}`, 20 + (i % 40), undefined, undefined, undefined, i % 2 ? "male" : "female"),
  );
  const share = (n: number) => n / people.length;
  const community = (c: string) => people.filter((p) => p.origin.community === c).length;
  expect(share(community("us-anglo"))).toBeGreaterThan(0.85);
  expect(share(community("us-latino"))).toBeLessThan(0.06);
  const held = people.map((p, i) => outlookOf("denver-1899", { ...p, id: `p${i}`, age: 30 } as never, s).stances.map((x) => x.id));
  expect(share(held.filter((h) => h.includes("stance.marxist")).length)).toBeLessThan(0.05);
  expect(share(held.filter((h) => h.includes("temper.secular") || h.includes("temper.atheist")).length)).toBeLessThan(0.1);
  const publican = generateCharacter(s, "denver-1899", "pub", 40, "Publican");
  for (let i = 0; i < 40; i++)
    expect(outlookOf(`pub-${i}`, { ...publican, id: "pub", age: 40 } as never, s).stances.map((x) => x.id)).not.toContain("stance.us-temperance");
  const topHats = people.filter((p) => p.appearance.wearing.headwear === "top-hat");
  for (const p of topHats) expect(livelihoodById(p.origin.livelihood)?.rank).toBe("gentry");
});

it("grades office work by age and place: juniors young, partners not, a Tokyo ladder in Tokyo", () => {
  const at = (prompt: string) => {
    const r = resolveSetting(prompt, "grades");
    if (!("setting" in r)) throw Error(prompt);
    return r.setting;
  };
  const ny = at("Broker in New York 1985");
  const young = Array.from({ length: 40 }, (_, i) => generateCharacter(ny, "grades", `y${i}`, 23, "broker").role);
  const old = Array.from({ length: 40 }, (_, i) => generateCharacter(ny, "grades", `o${i}`, 55, "broker").role);
  expect(young).toContain("Junior Broker");
  expect(young.some((r) => /Senior|Partner|Executive/.test(r))).toBe(false);
  expect(old.some((r) => /Senior Broker|Partner|Brokerage Executive/.test(r))).toBe(true);
  expect(old).not.toContain("Junior Broker");
  const tokyo = at("Office worker in Tokyo 1988");
  const salarymen = Array.from({ length: 60 }, (_, i) => generateCharacter(tokyo, "grades", `t${i}`, 48, "office-worker").role);
  expect(salarymen.some((r) => /Section Chief|Department Head/.test(r))).toBe(true);
  expect(salarymen.some((r) => /Office Supervisor|Office Manager/.test(r))).toBe(false);
  const secretary = generateCharacter(ny, "grades", "s", 30, "secretary");
  expect(secretary.origin.livelihood).toBe("secretary");
  expect(secretary.inventory.ledger).toBe(1);
});

it("names modern settler-society people from contemporary pools and gives Slavic women feminine surnames", () => {
  const names = (prompt: string, sex: "male" | "female") => {
    const s = resolveSetting(prompt);
    if ("error" in s) throw new Error(prompt);
    const context = resolveCharacterContext(s.setting);
    return Array.from({ length: 200 }, (_, i) => characterNameParts(s.setting, "names", `n${i}`, context, undefined, sex));
  };
  const chicago = names("Bus driver in Chicago 2022", "male").map((n) => n.personal);
  expect(chicago.some((n) => /^(Heinrich|Friedrich|Wilhelm|Cian|Seán)$/.test(n))).toBe(false);
  expect(chicago).toContain("Anthony");
  expect(names("Weaver in Manchester 1890", "female").map((n) => n.personal)).not.toContain("Tavish");
  const odessa = names("Teacher in Odessa 2023", "female");
  expect(odessa.some((n) => /ov$|ski$/.test(n.display))).toBe(false);
  expect(odessa.some((n) => n.tradition === "polish-modern" && /ski$/.test(n.display))).toBe(false);
});

describe("what people carry", () => {
  const kits = (prompt: string, role?: string) => {
    const r = resolveSetting(prompt);
    if ("error" in r) throw new Error(prompt);
    return Array.from({ length: 40 }, (_, i) => generateCharacter(r.setting, "kits", `p${i}`, 20 + (i % 45), i % 2 ? role : undefined).inventory);
  };
  const settings = ["Weaver in Oaxaca 1650", "Merchant in Rome 100", "Forager in the Dordogne -20000", "Dyer in Kyoto 1350", "Teacher in London 1980", "Software developer in Chicago 2022"];

  it("only gives people things that exist yet and are defined, in small kits", () => {
    for (const prompt of settings) for (const inv of kits(prompt)) {
      for (const id of Object.keys(inv)) expect(items[id], `${prompt}: ${id}`).toBeDefined();
      expect(Object.keys(inv).length, prompt).toBeLessThanOrEqual(8);
    }
    const year = (prompt: string) => kits(prompt).flatMap((inv) => Object.keys(inv));
    for (const id of ["cigarettes", "cigars", "pipe", "pipe-tobacco", "lighter", "matches", "wristwatch", "wallet", "keys"])
      expect(year("Dyer in Kyoto 1350"), id).not.toContain(id);
    for (const id of ["cigarettes", "cigars", "pipe", "lighter", "matches", "wristwatch", "wallet", "keys", "knife", "tinderbox", "silver-ring", "pouch"])
      expect(year("Forager in the Dordogne -20000"), id).not.toContain(id);
    expect(year("Forager in the Dordogne -20000")).toEqual(expect.arrayContaining(["stone-knife", "hide-pouch"]));
    expect(year("Weaver in Oaxaca 1650")).not.toContain("wristwatch");
  });

  it("gives visitors the kit of what they are, not of a job they were drawn with", () => {
    const tourists = kits("Software developer in Chicago 2022", "Tourist").filter((_, i) => i % 2);
    expect(tourists.some((inv) => inv.guidebook || inv.passport)).toBe(true);
    for (const inv of tourists) {
      expect(inv["doctor-bag"]).toBeUndefined();
      expect(inv.berries).toBeUndefined();
    }
  });

  it("gives pocket electronics the model their date and place had", () => {
    expect(deviceModel("phone", 1975, "european")).toBeUndefined();
    expect(deviceModel("phone", 1990, "european")?.shell).toBe("brick");
    expect(deviceModel("phone", 2001, "east-asian")?.apps).toContain("news");
    expect(deviceModel("phone", 2001, "european")?.apps).toContain("worm");
    expect(deviceModel("phone", 2010, "east-southern-african")).toMatchObject({ shell: "bar", apps: expect.arrayContaining(["money", "radio"]) });
    expect(deviceModel("phone", 2022, "european")?.shell).toBe("slab");
    expect(deviceModel("pager", 1990, "east-asian")?.text).toBe("digits");
    for (const m of deviceModels) expect(m.art in itemArt, m.art).toBe(true);
    const phones = (prompt: string) => kits(prompt).filter((inv) => inv.phone).length / kits(prompt).length;
    expect(phones("Software developer in Chicago 2022")).toBeGreaterThan(0.7);
    expect(phones("Clerk in Chicago 1975")).toBe(0);
    const pages = deviceMessages(deviceModel("pager", 1993, "east-asian")!, { seed: "p", day: 3, year: 1993, culture: "east-asian", place: "Tokyo", people: ["Yuki", "Ken"], asks: [], news: [] });
    expect(pages.length).toBeGreaterThan(0);
    for (const page of pages) expect(page.text).toMatch(/^[\d -]+$/);
  });

  it("has every device string in each local language, with the same lists and placeholders", () => {
    const shape = (value: unknown, path: string, out: Record<string, string>) => {
      if (typeof value === "string") out[path] = (value.match(/\{\w+\}/g) ?? []).sort().join("");
      else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) shape(v, `${path}.${k}`, out);
      return out;
    };
    const { codes: _, name: __, ...base } = deviceText;
    for (const text of deviceTexts) {
      const { codes, name, dir: ___, ...rest } = text;
      expect(shape(rest, name, {}), name).toEqual(shape(base, name, {}));
      for (const code of Object.keys(codes)) expect(deviceText.codes[code], `${name} ${code}`).toBeDefined();
    }
    expect(localDeviceText(139.7, 35.7)?.name).toBe("日本語");
    expect(localDeviceText(-87.6, 41.9)).toBeUndefined();
  });
});

describe("a life for everyone you meet", () => {
  const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(" ");
  const outline: LifeOutline = {
    name: "Aiko", age: 34, year: 1350, place: "Kyoto", role: "Dyer", community: "", ties: ["husband Jiro"], real: false,
    about: "Aiko was of labouring standing.", events: ["At 9 Aiko broke a pot.", "At 14 Aiko went to a master.", "At 20 Aiko spoiled a batch.", "By 1350 CE Aiko wanted the debt cleared."],
  };

  it("counts words the same way at the 300 and 1,000 boundaries, in any script", () => {
    expect([299, 300, 1000, 1001].map((n) => wordCount(words(n)))).toEqual([299, 300, 1000, 1001]);
    expect(wordCount("Rain — again; the dyer's vat (1350 CE) held.")).toBe(8);
    expect(wordCount("染め物 śūdra naïve  \n café")).toBe(4);
    expect(wordCount(" … — ")).toBe(0);
  });

  it("arranges an outline into the same paragraphs every time and adds no event of its own", () => {
    const story = localLife(outline);
    expect(localLife(structuredClone(outline))).toEqual(story);
    expect(story).toMatchObject({ local: true, sources: [] });
    const prose = story.paragraphs.join(" ");
    for (const event of outline.events) expect(prose.split(event).length, event).toBe(2);
    expect(prose).toContain("husband Jiro");
    const rest = [...outline.events, outline.about, "husband Jiro"].reduce((left, part) => left.replace(part, ""), prose);
    expect(wordCount(rest)).toBeLessThan(20);
    expect(localLife({ ...outline, events: [...outline.events, outline.events[0]] }).paragraphs.join(" ").split(outline.events[0]).length).toBe(2);
  });

  it("keeps a complete local life even without a regional profile", () => {
    const engine = createSession("roman", "life-stories");
    for (const actor of engine.state.actors.filter(a => a.kind === "human")) {
      const life = lifeOutline({ engine } as Runtime, actor);
      const story = localLife(life);
      expect(lifeStorySchema.safeParse(story).success, `${actor.name}: ${wordCount(story.paragraphs.join(" "))}`).toBe(true);
    }
  });

  it.runIf(!!process.env.FULL)("writes every person in a town 300 to 1,000 words from one to six dated sentences", () => {
    const start = resolveSetting("Smith in Knoxville 1790", "life-stories");
    if ("error" in start) throw Error(start.error);
    const engine = createSettingSession(start.setting, "life-stories");
    const runtime = { engine } as unknown as Runtime;
    const people = engine.state.actors.filter((a) => a.kind === "human");
    const bands = new Set<string>();
    const gaps = new Set<string>();
    for (const actor of people) {
      const life = lifeOutline(runtime, actor);
      const story = localLife(life);
      expect(lifeOutlineSchema.safeParse(life).success, actor.name).toBe(true);
      expect(lifeStorySchema.safeParse(story).success, actor.name).toBe(true);
      const prose = story.paragraphs.join(" ");
      const age = actor.age ?? 30;
      bands.add(age < 3 ? "infant" : age < 13 ? "child" : age < 20 ? "youth" : age < 60 ? "adult" : "elder");
      expect(lifeOutline(runtime, actor), actor.name).toEqual(life);
      expect(life.events.length, actor.name).toBeGreaterThanOrEqual(1);
      expect(life.events.length, actor.name).toBeLessThanOrEqual(6);
      expect(new Set(life.events).size, actor.name).toBe(life.events.length);
      for (const event of life.events) {
        expect(event.length, event).toBeLessThanOrEqual(500);
        expect(event, actor.name).toMatch(/^[A-Z0-9][^{}]*\.$/);
        expect(event, actor.name).not.toMatch(/\b(you|your|I|we)\b|undefined|NaN/);
      }
      expect(wordCount(prose), `${actor.name}, ${age}`).toBeGreaterThanOrEqual(300);
      expect(wordCount(prose), actor.name).toBeLessThanOrEqual(1000);
      expect(life.place).toBe(start.setting.location);
      expect(places.some((p) => p.name === life.place)).toBe(true);
      if (life.gap) { expect(livelihoodById(life.gap), life.gap).toBeTruthy(); gaps.add(life.gap); }
      // Nobody under three has worked, learned a trade or married.
      if (age < 3) expect(life.events.join(" "), actor.name).not.toMatch(/learned the work|to learn the work|married|At \d+ /);
      if (age < 13) expect(life.events.join(" "), actor.name).not.toMatch(/married|set up house with/);
    }
    expect([...bands].sort()).toEqual(expect.arrayContaining(["adult", "child"]));
    expect(gaps.size).toBeGreaterThan(0);
    expect(gaps.size).toBeLessThan(people.length);

    // A real figure gets the day's brief and the setting, and none of the seeded anecdotes.
    const adult = people.find((a) => (a.age ?? 30) >= 30)!;
    const invented = lifeOutline(runtime, adult).events;
    const real = lifeOutline(runtime, { ...adult, figure: { real: true, about: "Signed the treaty at the river this morning." } });
    expect(real.real).toBe(true);
    expect(real.events[0]).toBe("Signed the treaty at the river this morning.");
    for (const event of invented.filter((e) => /^(At|From about) \d+ /.test(e))) expect(real.events).not.toContain(event);
    expect(real.events.join(" ")).not.toMatch(/\bAt \d+ |wanted/);
    expect(wordCount(localLife(real).paragraphs.join(" "))).toBeGreaterThanOrEqual(300);
  }, 240000);

  it.runIf(!!process.env.FULL)("keeps real historical figures schema-valid in modern settings, legacy packs, and with abbreviations", () => {
    const modernStart = resolveSetting("Reporter in San Francisco 2025", "real-modern");
    if ("error" in modernStart) throw Error(modernStart.error);
    const modernEngine = createSettingSession(modernStart.setting, "real-modern");
    const modernRuntime = { engine: modernEngine } as unknown as Runtime;
    const modernAdult = modernEngine.state.actors.find((a) => a.kind === "human" && (a.age ?? 30) >= 25)!;

    const briefs = [
      "",
      "A spy.",
      "Dr. John Snow traced the pump. St. James parish listened.",
      "Mr. J. R. Smith worked in the U.S. capital for years. Ph.D. thesis followed.",
      "Signed it. Won the vote. Left early. Held the post. Spoke out.",
      "A, " + "long clause without breaks ".repeat(25),
    ];
    for (const about of briefs) {
      const actor = { ...modernAdult, figure: { real: true, about } };
      const life = lifeOutline(modernRuntime, actor);
      const story = localLife(life);
      expect(lifeOutlineSchema.safeParse(life).success, about).toBe(true);
      expect(lifeStorySchema.safeParse(story).success, `${about}: ${wordCount(story.paragraphs.join(" "))}`).toBe(true);
      expect(life.events.join(" "), about).not.toMatch(/\bAt \d+ |wanted|\b(you|your|I|we)\b|undefined|NaN/);
      for (const event of life.events) {
        expect(event.length, event).toBeGreaterThanOrEqual(8);
        expect(event.length, event).toBeLessThanOrEqual(500);
      }
    }
    const abbrevLife = lifeOutline(modernRuntime, {
      ...modernAdult,
      figure: { real: true, about: "Dr. John Snow traced the pump. St. James parish listened." },
    });
    expect(abbrevLife.events[0]).toBe("Dr. John Snow traced the pump.");
    expect(abbrevLife.events[1]).toBe("St. James parish listened.");
    const shortLife = lifeOutline(modernRuntime, { ...modernAdult, figure: { real: true, about: "A spy." } });
    expect(shortLife.about).toContain("A spy.");

    // Round-trip through LifeBook export/restore preserves modern real-figure records without dropping them.
    const realActor = modernEngine.state.actors.find((a) => a.kind === "human" && (a.age ?? 30) >= 25)!;
    realActor.figure = { real: true, about: "Dr. Jane Roe ran the clinic in St. Paul." };
    const book = new LifeBook(modernRuntime);
    const saved = book.meet(realActor);
    expect(lifeOutlineSchema.safeParse(saved.outline).success).toBe(true);
    expect(lifeStorySchema.safeParse(saved.story).success).toBe(true);
    const restored = new LifeBook(modernRuntime);
    restored.restore(book.export());
    expect(restored.get(realActor)?.story).toEqual(saved.story);

    // Legacy packs without a regional setting still meet both schemas for real figures.
    for (const pack of ["roman", "neolithic"] as const) {
      const engine = createSession(pack, "real-legacy");
      const runtime = { engine } as unknown as Runtime;
      const actor = engine.state.actors.find((a) => a.kind === "human")!;
      for (const about of ["", "Dr. Galen wrote notes.", "A spy."]) {
        const life = lifeOutline(runtime, { ...actor, figure: { real: true, about } });
        const story = localLife(life);
        expect(lifeOutlineSchema.safeParse(life).success, `${pack}:${about}`).toBe(true);
        expect(lifeStorySchema.safeParse(story).success, `${pack}:${about}:${wordCount(story.paragraphs.join(" "))}`).toBe(true);
      }
    }
  });
});

it("keeps generated cloth, gaits and instruments through equipment resolution and reseeds each town", () => {
  const setting = settingFor(place("mexico"), 1450);
  const resident = (seed: string, i: number) => generateCharacter(
    setting, seed, "musician-" + i, 32, "musician", undefined, undefined, "female",
  );
  const town = Array.from({ length: 72 }, (_, i) => resident("market", i));
  expect(new Set(town.map(a => a.appearance.walkStyle))).toEqual(new Set(walkingStyles));
  expect(town[0].worn).toEqual(resident("market", 0).worn);
  expect(town.slice(0, 10).some((a, i) => a.worn.body !== resident("next-town", i).worn.body)).toBe(true);
  const equipped = town.map(a => {
    expect(["flute", "drum"]).toContain(a.heldItem);
    expect(a.inventory[a.heldItem!]).toBeGreaterThan(0);
    const w = a.appearance.wearing;
    const look = composeWearing(w, a.worn, id => wearableItems[parseCloth(id)?.base ?? id]);
    expect(look).toMatchObject({ color: w.color, material: w.material, quality: w.quality, motif: w.motif });
    return look;
  });
  expect(equipped.some(w => w.color === dyes.undyed.hex && w.material === "cotton" && w.quality === 0)).toBe(true);
});
