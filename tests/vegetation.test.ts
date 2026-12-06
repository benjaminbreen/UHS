import { expect, it } from "vitest";
import { treeVariant, crateFrame } from "../src/render/season-art";
import { propVariety } from "../src/render/prop-variety";
import nature from "../src/render/generated/nature-atlas.json" with { type: "json" };
import {
  vegetationPattern,
  vegetationTree,
  vegetationUnderstory,
  natureTreeSprites,
} from "../src/content/ecology/vegetation";
import { treeAt, underground } from "../src/content/ecology/mycorrhiza";
import { settingFor } from "../src/content/geography/resolve";
import { places } from "../src/content/geography/places";
import type { WorldSetting } from "../src/content/geography/types";
import type { Ecology } from "../src/content/ecology/profiles";
import type { Habitat } from "../src/world/v3/habitats";
const base = settingFor(places.find((p) => p.id === "konya")!);
it("keeps authored tree lighting through seasonal variants while retaining tone variety", () => {
  const tones = new Set<number>();
  for (const sprite of natureTreeSprites)
    for (const suffix of ["", "-2", "-3-autumn", "-bare"])
      for (let x = -8; x < 8; x++) {
        const variety = propVariety("tree-light", `${sprite}${suffix}`, x, 3);
        expect(variety.flip, `${sprite}${suffix}`).toBe(false);
        tones.add(variety.tint);
      }
  expect(tones.size).toBeGreaterThan(1);
  expect(new Set(Array.from({ length: 32 }, (_, x) => propVariety("tree-light", "rock-grey-0", x, 3).flip)).size).toBe(2);
});
it("draws both approved crate forms from the nature atlas", () => {
  for (const roll of [0.1,0.9]) expect(nature.frames).toHaveProperty(crateFrame(roll));
  expect(crateFrame(0.1)).not.toBe(crateFrame(0.9));
});
it("uses both flowering broom drawings evenly", () => {
  const counts = new Map<string, number>();
  for (let i = 0; i < 100; i++) {
    const frame = treeVariant("nature-shrub-broom", i / 100, f => f in nature.frames);
    expect(nature.frames).toHaveProperty(frame);
    counts.set(frame, (counts.get(frame) ?? 0) + 1);
  }
  expect(counts.get("nature-shrub-broom")).toBe(50);
  expect(counts.get("nature-shrub-broom-2")).toBe(50);
});
const setting = (ecology: Ecology, lon = 30, lat = 40): WorldSetting => ({
  ...base,
  // Otherwise the atlas environment at Konya wins over the ecology under test.
  geographyMode: "configured",
  lon,
  lat,
  water: "river-ns",
  environment: {
    ecology,
    landform: "plain",
    population: "none",
    start: "wanderer",
    household: "mixed",
  },
});
const land = {
  water: 40,
  shoreWidth: 3,
  kind: "river" as const,
  moisture: 0.65,
  elevation: 14,
  snow: false,
};
const habitat = (ecology: Ecology): Habitat => ({
  ecology,
  kind: "woodland",
  wet: 0.45,
  cover: 0.65,
  exposed: 0,
  season: "summer",
});
it("keeps cold, dry, freshwater and regional flora distinct", () => {
  for (let i = 0; i < 100; i++) {
    const r = i / 100;
    expect(
      vegetationTree(setting("tundra"), habitat("tundra"), land, r),
    ).toBeUndefined();
    expect(
      vegetationTree(
        setting("boreal-woodland"),
        habitat("boreal-woodland"),
        land,
        r,
      ),
    ).toMatch(/spruce|pine|birch/);
    expect(
      vegetationTree(
        setting("tropical-woodland", 105, 15),
        habitat("tropical-woodland"),
        land,
        r,
      ),
    ).toMatch(/tropical|palm|mahogany|fig|umbrella|teak|bamboo/);
  }
  expect(
    vegetationTree(
      setting("temperate-woodland"),
      habitat("temperate-woodland"),
      { ...land, water: 10 },
      0.2,
    ),
  ).toContain("willow");
  expect(
    vegetationTree(
      setting("temperate-woodland"),
      habitat("temperate-woodland"),
      { ...land, water: 10, kind: "sea" },
      0.2,
    ),
  ).not.toContain("willow");
  expect(
    vegetationUnderstory(
      setting("dry-scrub", -115, 40),
      habitat("dry-scrub"),
      land,
      0.7,
    ),
  ).toContain("sagebrush");
  expect(
    vegetationUnderstory(
      setting("desert", -3, 17),
      habitat("desert"),
      land,
      0.7,
    ),
  ).toContain("thorn-scrub");
  expect(
    vegetationUnderstory(
      setting("tropical-woodland", 105, 15),
      habitat("tropical-woodland"),
      land,
      0.05,
    ),
  ).toContain("ginger");
  expect(
    vegetationUnderstory(
      setting("tropical-woodland", -72, 18),
      habitat("tropical-woodland"),
      land,
      0.2,
    ),
  ).toContain("fern");
  expect(
    vegetationUnderstory(
      setting("boreal-woodland"),
      habitat("boreal-woodland"),
      { ...land, snow: true },
      0.2,
    ),
  ).toBeUndefined();
});


it("resolves open vegetation globally", () => {
  const dry = { ...land, moisture: 0.4, elevation: 10, summit: 100 };
  const tropical = setting("tropical-woodland", 25, -15);
  expect(vegetationPattern(tropical, dry)).toBe("savanna");
  expect(vegetationPattern(tropical, { ...dry, moisture: 0.8 })).toBeUndefined();
  const inland = setting("grassland", 70, 45);
  expect(vegetationPattern(inland, dry)).toBe("steppe");
  expect(vegetationPattern({ ...inland, relief: 0.9 }, { ...dry, elevation: 85 })).toBe("alpine");
  expect(vegetationPattern({ ...inland, relief: 0.2 }, { ...dry, elevation: 85 })).toBe("steppe");
});

it("keeps alpine ground treeless and uses low vegetation instead of forest understory", () => {
  const s = setting("temperate-woodland");
  const h: Habitat = { ecology: "temperate-woodland", vegetation: "alpine", kind: "open", wet: 0.1, cover: 0.2, exposed: 0.7, season: "summer" };
  expect(vegetationTree(s, h, land, 0.2)).toBeUndefined();
  expect(vegetationUnderstory(s, h, land, 0.2)).toBe("nature-understory-low-heath");
  expect(vegetationUnderstory(s, h, { ...land, snow: true }, 0.2)).toBeUndefined();
});

it("joins a tree's root fungi only to neighbours that keep the same kind", () => {
  const around = [
    { x: 3, y: 0, sprite: "nature-silver-birch", tree: true },
    { x: -4, y: 1, sprite: "nature-maple", tree: true },
    { x: 0, y: 2, sprite: "grass-tuft", tree: false },
    { x: 30, y: 0, sprite: "nature-oak", tree: true },
  ];
  const site = { seed: "s", x: 0, y: 0, region: "europe", ecology: "temperate-woodland", season: "autumn", moisture: 0.5, waterlogged: false, around } as const;
  const oak = underground({ ...site, sprite: "nature-oak" });
  expect(oak.guild).toBe("ecto");
  expect(oak.links.map((l) => l.x)).toEqual([3]);
  expect(oak.apart).toEqual([{ x: -4, y: 1 }]);
  expect(oak.fruiting?.now).toBe(true);
  expect(oak.fungi.length).toBeGreaterThan(0);
  const maple = underground({ ...site, sprite: "nature-maple" });
  expect(maple.guild).toBe("arbuscular");
  expect(maple.links.map((l) => [l.x, l.y])).toEqual([[0, 2], [-4, 1]]);
  expect(maple.apart).toEqual([{ x: 3, y: 0 }]);
  expect(maple.fungi.every((f) => !f.cap)).toBe(true);
  expect(underground({ ...site, sprite: "nature-protea", region: "safrica" }).links).toEqual([]);
  expect(underground({ ...site, sprite: "nature-acacia", region: "africa" }).fixer).toBe("rhizobia");
});

it("names generic broadleaf art after the region's own trees", () => {
  const names = (region: "southasia" | "europe", ecology: Ecology) =>
    new Set(Array.from({ length: 200 }, (_, i) => treeAt("s", "nature-broadleaf-mature", region, ecology, i, 0).label));
  expect(names("southasia", "tropical-woodland")).toContain("mahua");
  expect(names("southasia", "tropical-woodland")).not.toContain("hornbeam");
  expect(names("europe", "wetland")).toContain("alder");
  expect(treeAt("s", "nature-broadleaf-young", "europe", "temperate-woodland", 3, 4)).toEqual(treeAt("s", "nature-broadleaf-giant", "europe", "temperate-woodland", 3, 4));
});
