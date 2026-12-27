import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { composeWearing, wornFromWearing } from "../src/core/wearing";
import { wearableItems } from "../src/content/characters/wearables";
import {
  actorAppearance,
  faceFromTraits,
  generateFace,
  heightForAge,
  allowedHeights,
  generateAppearance,
  originalAppearance,
  garments,
  headwear,
} from "../src/core/character";
import { characterAppearanceSchema } from "../src/runtime/schema";
import { palacePropPicture } from "../src/render/fair/palace";
import { portableProps } from "../src/render/characters/props";
import atlas from "../public/props/atlas.json" with { type: "json" };
import natureAtlas from "../public/nature/atlas.json" with { type: "json" };
import { propDefs } from "../src/content/props/catalog";
import { poses, workPoseFor, worksiteStationFamily } from "../src/render/characters/poses";
import { greetingFor } from "../src/content/characters/greetings";
import { places } from "../src/content/geography/places";
import { settingFor } from "../src/content/geography/resolve";
import { smokingFrom, smokingHabit } from "../src/content/characters/smoking";
import { dollStyle, setDollStyle } from "../src/render/characters/doll/hybrid";
import { clothId, parseCloth } from "../src/content/characters/wardrobe/cloth";
import { drawCharacterG, projectedHands } from "../src/render/characters/doll/draw";
import { raiseRainCloth } from "../src/render/rain-cover";

describe("default world sprites", () => {
  const previous = dollStyle;
  beforeAll(() => {
    setDollStyle("c");
    vi.stubGlobal("ImageData", class { constructor(public data: Uint8ClampedArray) {} });
  });
  afterAll(() => { setDollStyle(previous); vi.unstubAllGlobals(); });
  function pixels(a: typeof originalAppearance, v = 4, pose: typeof poses[number] = "idle", f = 0, mood: Parameters<typeof drawCharacterG>[7] = "neutral", gaze = 0) {
    const data = new Uint8ClampedArray(80 * 80 * 4);
    const ctx = { clearRect: () => data.fill(0), getImageData: () => ({ data }),
      putImageData: (im: ImageData) => data.set(im.data) } as unknown as CanvasRenderingContext2D;
    drawCharacterG(ctx, a, 2, pose, f, undefined, v, mood, 0, 0, gaze);
    return new Uint32Array(data.buffer);
  }
  it("keeps hats and bare heads clear in rain and raises cloth only when worn", () => {
    for (const headwear of ["headscarf", "hood", "cap"] as const) {
      const a = { ...originalAppearance, wearing: { ...originalAppearance.wearing, headwear, hood: "down" as const } };
      expect(raiseRainCloth(a)).toBe(a);
    }
    expect(raiseRainCloth(originalAppearance)).toBe(originalAppearance);
    for (const [garment, headwear] of [[{ hood: "down" }, "hood"], [{ shawl: "fringed" }, "headscarf"]] as const) {
      const a = { ...originalAppearance, wearing: { ...originalAppearance.wearing, ...garment } };
      const wet = raiseRainCloth(a);
      expect(wet.wearing.headwear).toBe(headwear);
      expect(wet.wearing.hood).toBe("none");
      expect(wet).toBe(raiseRainCloth(a));
      expect(a.wearing.headwear).toBe("none");
      expect(pixels(wet, 3)).not.toEqual(pixels(a, 3));
    }
  });
  it("carries the same healed cheek scar into the world sprite", () => {
    const a = generateAppearance("sprite-scar", 4, 36, { sex: "male" });
    a.hair = "bald"; a.beard = "none"; a.wearing.headwear = "none";
    expect(pixels({ ...a, injuryScar: { kind: "cheek", side: -1 } })).not.toEqual(pixels({ ...a, injuryScar: { kind: "none", side: -1 } }));
  });
  it("removes a jacket while keeping the head, glasses and shoes", () => {
    const w = { ...originalAppearance.wearing, garment: "shirt" as const, waistcoat: "jacket" as const,
      eyewear: "sunglasses" as const, footwear: "sneakers" as const };
    const worn = wornFromWearing(w);
    const dressed = (items: typeof worn) => ({ ...originalAppearance, wearing: composeWearing(w, items, id => wearableItems[id]) });
    const a = dressed(worn), b = dressed({ ...worn, layer: undefined });
    expect(worn.layer).toBe("layer-jacket");
    const noShirt = dressed({ ...worn, body: undefined });
    expect(pixels(noShirt, 0)).not.toEqual(pixels(dressed({ ...worn, layer: undefined, body: undefined }), 0));
    const cloth = { dye: "undyed", material: "linen", quality: 0 } as const;
    const dyed = wornFromWearing(w, cloth);
    const look = (body?: string) => composeWearing(w, { ...dyed, body }, id => wearableItems[parseCloth(id)?.base ?? id]);
    expect(parseCloth(dyed.layer!)?.cloth.material).toBe("linen");
    expect(look().vestColor).toBe(look(clothId("garment-shirt", { ...cloth, dye: "madder" })).vestColor);
    expect(b.wearing).toMatchObject({ waistcoat: "none", footwear: "sneakers", eyewear: "sunglasses" });
    for (let v = 0; v < 8; v++) {
      const on = pixels(a, v), off = pixels(b, v);
      expect(on.slice(0, 80 * 53)).toEqual(off.slice(0, 80 * 53));
      expect(on.slice(80 * 57)).not.toEqual(off.slice(80 * 57));
    }
    expect(pixels(b)).not.toEqual(pixels(dressed({ ...worn, layer: undefined, eyes: undefined })));
  });
  it("shows a head shake and different faces in profile", () => {
    const a = generateAppearance("likeness", 4, 30);
    a.wearing.headwear = "none";
    expect(pixels(a, 2, "shake-head", 0)).not.toEqual(pixels(a, 2, "shake-head", 1));
    expect(pixels({ ...a, face: { ...a.face!, nose: "hooked" } }, 2)).not.toEqual(pixels({ ...a, face: { ...a.face!, nose: "snub" } }, 2));
  });
  it("gives every profile a nose that stands out past the eye, and a hooked one further", () => {
    const face = { ...generateFace("nose"), eyeSize: "medium" as const, eyeShape: "round" as const, eyelid: "crease" as const, noseBridge: "average" as const };
    const nosed = (nose: "short" | "straight" | "hooked") => ({ ...originalAppearance, face: { ...face, nose }, eyeColor: "#204c56" });
    expect(pixels(nosed("short"), 3)).toEqual(pixels(nosed("straight"), 3));
    for (const side of [2, 6]) {
      const frame = pixels(nosed("straight"), side);
      const iris = [...frame.keys()].find(i => (frame[i] & 0xffffff) === 0x564c20)!;
      const edge = (row: number) => {
        const xs = [...Array(80).keys()].filter(x => frame[row * 80 + x]);
        return side === 2 ? Math.max(...xs) : -Math.min(...xs);
      };
      const y = Math.floor(iris / 80);
      expect(edge(y + 1)).toBeGreaterThan(edge(y));
      const hooked = pixels(nosed("hooked"), side);
      expect(hooked.some((p, i) => p && !frame[i] && (side === 2 ? i % 80 > 40 : i % 80 < 40))).toBe(true);
    }
  });
  it("shows all four resting mouths and separates a half-smile from a worried expression", () => {
    const a = { ...originalAppearance, face: generateFace("mouth"), eyeColor: "#493527" };
    for (const v of [3, 4]) {
      const mouths = (["narrow", "soft", "wide", "full"] as const).map(mouth => pixels({ ...a, face: { ...a.face, mouth } }, v));
      expect(new Set(mouths.map(buf => Buffer.from(buf.buffer).toString("base64"))).size).toBe(4);
      const moods = (["neutral", "concerned", "soft", "smile", "serious"] as const).map(mood => pixels(a, v, "idle", 0, mood));
      expect(new Set(moods.map(buf => Buffer.from(buf.buffer).toString("base64"))).size).toBe(5);
      expect(pixels(a, v, "hurt", 0, "smile")).toEqual(pixels(a, v, "hurt", 0, "concerned"));
    }
  });
  it("moves the two pupils toward the same side of the screen, including on a mirrored head", () => {
    const a = { ...originalAppearance, face: { ...generateFace("gaze"), eyeSize: "medium" as const, eyeShape: "round" as const, eyelid: "crease" as const }, eyeColor: "#204c56" };
    for (const view of [3, 4, 5]) {
      const left = pixels(a, view, "idle", 0, "neutral", -1), right = pixels(a, view, "idle", 0, "neutral", 1);
      const irises = (frame: Uint32Array) => [...frame.keys()].filter(i => (frame[i] & 0xffffff) === 0x564c20);
      const start = irises(left);
      expect(start).toHaveLength(2);
      expect(irises(right)).toEqual(start.map(i => i + 1));
    }
  });
  it("gives each beard its own drawing and removes all of them for a clean shave", () => {
    const a = { ...originalAppearance, hair: "bald" as const };
    const styles = ["none", "sideburns", "chinstrap", "goatee", "moustache", "handlebar", "short", "long", "forked", "stubble"] as const;
    for (const v of [2, 3, 4]) {
      const faces = styles.map(beard => Buffer.from(pixels({ ...a, beard }, v).buffer).toString("base64"));
      expect(new Set(faces).size).toBe(styles.length);
      expect(pixels({ ...a, beard: "forked", wearing: { ...a.wearing, shave: "clean" } }, v)).toEqual(pixels(a, v));
    }
  });
  it("fits the hairline to the forehead and leaves the view from behind alone", () => {
    const a = { ...originalAppearance, hair: "cropped" as const, face: generateFace("hairline"), eyeColor: "#493527" };
    const hair = (hairline: typeof a.face.hairline, v: number) => pixels({ ...a, face: { ...a.face, hairline } }, v);
    expect(hair("widows-peak", 4)).not.toEqual(hair("high", 4));
    expect(hair("high", 0)).toEqual(hair("low", 0));
  });
  it("draws each sole, fastening and fibre independently", () => {
    const a = originalAppearance;
    const wear = (w: Partial<typeof a.wearing>, v: number, pose: typeof poses[number] = "idle", f = 0) =>
      pixels({ ...a, wearing: { ...a.wearing, ...w } }, v, pose, f);
    expect(wear({ footwear: "none" }, 2)).not.toEqual(wear({ footwear: "boots" }, 2));
    const shoe = wear({ garment: "shirt", footwear: "sneakers" }, 2, "run"), bare = wear({ garment: "shirt", footwear: "none" }, 2, "run");
    expect(shoe.slice(60 * 80, 75 * 80).some((c, i) => c !== bare[60 * 80 + i] &&
      [c & 255, (c >>> 8) & 255, (c >>> 16) & 255].every(x => x >= 120))).toBe(true);
    expect(wear({ material: "wool" }, 3)).not.toEqual(wear({ material: "silk" }, 3));
    const robe = { garment: "open-robe", front: "cross" } as const;
    expect(wear({ ...robe, belt: "obi" }, 1)).not.toEqual(wear({ ...robe, belt: "leather" }, 1));
  });
  it("projects the receiving hand at the wearer's height and leaves the crutch hand alone", () => {
    const hand = (a: typeof originalAppearance) => projectedHands(a, "receive", 2, 2).find(h => h.exchange)!;
    expect(projectedHands(originalAppearance, "give", 2, 2, { kind: "both", sprite: "bundle" } as Parameters<typeof projectedHands>[4]).some(h => h.exchange)).toBe(false);
    expect(hand({ ...originalAppearance, height: -2 }).y).toBeGreaterThan(hand(originalAppearance).y);
    expect(projectedHands({ ...originalAppearance, hurt: "crutch" }, "pay", 2, 2)[0].exchange).toBe(true);
  });
});

it("smokes only where and when tobacco had come, in the local manner", () => {
  const at = (id: string, year: number) => settingFor(places.find((p) => p.id === id)!, year);
  const man = { age: 40, sex: "male" as const, role: "porter" };
  const share = (id: string, year: number) => Array.from({ length: 200 }, (_, i) => smokingHabit(at(id, year), man, i / 200, 0.5)).filter(Boolean);
  expect(share("london", 1400)).toEqual([]);
  expect(share("london", 1680).length).toBeGreaterThan(60);
  expect(share("london", 1680).every((f) => f === "clay-pipe")).toBe(true);
  expect(share("kyoto", 1750)).toContain("kiseru");
  expect(smokingHabit(at("london", 1950), man, 0.1, 0.1)).toBe("cigarette");
  expect(smokingHabit(at("london", 1950), { ...man, age: 10 }, 0, 0)).toBeUndefined();
  expect(smokingFrom({ "pipe-tobacco": 2 }, at("kyoto", 1750))?.form).toBe("kiseru");
  expect(smokingFrom({ cigarettes: 0 }, at("london", 1950))).toBeUndefined();
});

it("greets in the manner of the place and the time", () => {
  const at = (id: string, year: number) => settingFor(places.find((p) => p.id === id)!, year);
  expect(greetingFor(at("kyoto", 1500))).toBe("bow");
  expect(greetingFor(at("beijing", 1400))).toBe("fist-salute");
  expect(greetingFor(at("delhi", 1650))).toBe("palms");
  expect(greetingFor(at("konya", 1600))).toBe("salaam");
  expect(greetingFor(at("timbuktu", 1450))).toBe("salaam");
  expect(greetingFor(at("london", 1820))).toBe("doff");
  expect(greetingFor(at("london", 1820), true)).toBe("curtsy");
  expect(greetingFor(undefined)).toBe("nod");
  for (const pose of ["bow", "fist-salute", "palms", "salaam", "doff", "curtsy", "clap", "raise-hand", "listen", "fold-arms", "gesture", "shake-head", "receive", "pay", "halt-hand"])
    expect(poses).toContain(pose);
});

it("selects physical work by the task instead of treating every station alike", () => {
  expect(workPoseFor("work", "Brewing")).toBe("work-stir");
  expect(workPoseFor("work", "Preparing food")).toBe("work-knead");
  expect(workPoseFor("work", "Working the grain")).toBe("work-pound");
  expect(workPoseFor("work", "Weaving")).toBe("work-weave");
  expect(workPoseFor("work", "Washing")).toBe("work-scrub");
  expect(workPoseFor("tend", "Weeding the rows")).toBe("work-tend");
  expect(workPoseFor("gather", "Gathering plants")).toBe("work-tend");
  expect(workPoseFor("gather", "Working stone")).toBeUndefined();
  expect(workPoseFor("work", "Raising a barrel")).toBe("work-pound");
  expect(workPoseFor("work", "Tending cultivation")).toBe("work-tend");
  expect(workPoseFor("work", "Working metal", "", "blacksmith")).toBe("work-hammer");
  expect(workPoseFor("work", "Working metal", "quern", "blacksmith")).toBe("work-quern");
  expect(workPoseFor("visit", "Visiting", "", "musician", "lute")).toBe("play-strum");
  expect(workPoseFor("work", "At the rite", "", "religious-specialist", "censer")).toBe("cense");
  expect(workPoseFor("work", "Keeping the record", "", "scribe")).toBe("work-write");
  expect(workPoseFor("work", "At the workbench", "anvil")).toBe("work-pound");
  expect(workPoseFor("tend", "The agnihotra")).toBeUndefined();
  expect(workPoseFor("work", "Minding the stall", "barrel")).toBe("work-sort");
  expect(workPoseFor("work", "Working the grain", "quern")).toBe("work-quern");
  expect(workPoseFor("work", "Working the grain", "metate")).toBe("work-grind");
  expect(workPoseFor("work", "Washing clothes at the water", "shallow-water")).toBe("work-rinse");
  expect(workPoseFor("work", "Working near water", "shallow-water")).toBe("work-fish");
  expect(workPoseFor("haul-catch", "Hanging the catch", "drying-rack")).toBe("work-hang");
  expect(workPoseFor("work", "Working leather", "tanning-pits")).toBe("work-scrub");
  expect(workPoseFor("draw-water", "Drawing water", "well")).toBe("tug");
  expect(workPoseFor("work", "Standing watch", "barrel")).toBeUndefined();
  // Craft station families and specialized craft trades resolve to accurate physical verbs.
  expect(worksiteStationFamily("worksite-silk-yard-2")).toBe("worksite-silk-yard");
  expect(worksiteStationFamily("worksite-foundry-yard")).toBe("worksite-foundry-yard");
  expect(worksiteStationFamily("house-euro-0")).toBeUndefined();
  expect(workPoseFor("work", "Working stone", "", "mason")).toBe("work-chisel");
  expect(workPoseFor("work", "Coopering", "", "cooper")).toBe("work-chisel");
  expect(workPoseFor("work", "Tanning hides", "", "tanner")).toBe("work-scrape");
  expect(workPoseFor("work", "Turning pots", "", "potter")).toBe("work-throw");
  expect(workPoseFor("work", "Reeling silk", "", "silk-farmer")).toBe("work-crank");
  expect(workPoseFor("work", "Twisting rope", "", "rope-maker")).toBe("work-crank");
  expect(workPoseFor("work", "Casting bronze", "", "bronze-caster")).toBe("work-pour");
  expect(workPoseFor("work", "Boiling soap", "", "soap-boiler")).toBe("work-stir");
  expect(workPoseFor("work", "Tending kiln", "", "charcoal-burner")).toBe("work-tend");
  expect(workPoseFor("work", "Working", "worksite-charcoal-yard", "sawyer")).toBe("work-saw");
  expect(workPoseFor("work", "Working", "worksite-paper-yard", "scribe")).toBe("work-scrape");
  expect(workPoseFor("work", "Working", "worksite-net-frame")).toBe("work-weave");
  expect(workPoseFor("work", "Working", "worksite-fish-table")).toBe("work-sort");
});

it("animates all four new craft poses across frames without blank renders", () => {
  const a = generateAppearance("craft-poses", 2, 32, { sex: "female" });
  for (const pose of ["work-crank", "work-scrape", "work-chisel", "work-throw"] as const) {
    expect(poses).toContain(pose);
    const frames = [0, 1, 2, 3].map((f) => {
      const data = new Uint8ClampedArray(80 * 80 * 4);
      const ctx = { clearRect: () => data.fill(0), getImageData: () => ({ data }), putImageData: () => {} } as unknown as CanvasRenderingContext2D;
      drawCharacterG(ctx, a, 1, pose, f);
      return data;
    });
    const opaque = frames[0].filter((_, i) => i % 4 === 3 && frames[0][i] > 0).length;
    expect(opaque, `${pose} frame 0 should draw pixels`).toBeGreaterThan(80);
    let diff = 0;
    for (let i = 0; i < frames[0].length; i += 4)
      if (frames[0][i] !== frames[2][i] || frames[0][i + 1] !== frames[2][i + 1] || frames[0][i + 3] !== frames[2][i + 3]) diff++;
    expect(diff, `${pose} should visibly animate between frame 0 and frame 2`).toBeGreaterThan(10);
  }
});

describe("character recipes", () => {
  it("has repeatable independent body and clothing variety", () => {
    const people = Array.from({ length: 192 }, (_, i) =>
      generateAppearance("study", i),
    );
    expect(people).toEqual(
      Array.from({ length: 192 }, (_, i) => generateAppearance("study", i)),
    );
    expect(new Set(people.map((a) => a.build)).size).toBe(5);
    expect(people.every((a) => a.height >= -1)).toBe(true);
    expect(new Set(people.map((a) => a.wearing.garment)).size).toBe(8);
    expect(new Set(people.map((a) => a.hair)).size).toBe(8);
    for (const a of people)
      expect(characterAppearanceSchema.safeParse(a).success).toBe(true);
  });
  it("stores a deterministic, versioned portrait face recipe", () => {
    const people = Array.from({ length: 96 }, (_, index) =>
      generateAppearance("portrait-recipe", index, 30),
    );
    expect(people.every((person) => person.face?.revision === 1)).toBe(true);
    expect(new Set(people.map((person) => person.face?.eyeShape)).size).toBe(3);
    // Nine profiles are drawn, weighted toward the four common ones; ninety-six
    // faces reach all of them.
    expect(new Set(people.map((person) => person.face?.nose)).size).toBe(9);
    // Weighted toward average: an even third each made a third of every crowd
    // wide-set.
    const spacing = people.filter((p) => p.face?.eyeSpacing === "wide").length;
    expect(spacing).toBeLessThan(people.length / 4);
    expect(generateFace("portrait-recipe", 4, 30)).toEqual(
      generateFace("portrait-recipe", 4, 30),
    );
    expect(generateFace("portrait-recipe", 4, 70).detail).toMatch(
      /lines|weathered/,
    );
  });
  it("accepts old appearance recipes without a portrait face block", () => {
    expect(
      characterAppearanceSchema.safeParse(originalAppearance).success,
    ).toBe(true);
  });
  it("uses explicit clothing and preserves the old tunic palette otherwise", () => {
    const legacy = { id: "npc", sprite: "human-1-3" };
    expect(actorAppearance(legacy).wearing.color).toBe("#738245");
    expect(actorAppearance({ ...legacy, appearance: originalAppearance })).toBe(
      originalAppearance,
    );
  });
  it("requires native hex colors and supported body sizes", () => {
    expect(
      characterAppearanceSchema.safeParse({ ...originalAppearance, height: -3 })
        .success,
    ).toBe(false);
    expect(
      characterAppearanceSchema.safeParse({
        ...originalAppearance,
        skin: "red",
      }).success,
    ).toBe(false);
  });
  it("provides exact native artwork for every portable object", () => {
    expect(portableProps.length).toBe(
      Object.values(propDefs).filter((d) => d.portable).length,
    );
    // Wild stone is placed by the land, not a settlement, so the boulder
    // family is drawn from the nature atlas in the local stone colour (see
    // the note in the prop catalog). Everything else comes from the props
    // atlas; both are checked so no portable object goes unpictured.
    for (const p of portableProps) {
      const wild = propDefs[p.id as keyof typeof propDefs].family === "boulder";
      // Palace furniture is painted on demand (render/fair/palace.ts), not cut from an atlas.
      if (propDefs[p.id as keyof typeof propDefs].family.startsWith("palace-")) continue;
      // So is room furniture (roomPropCanvas in render/interiors/pixel.ts), which needs a canvas.
      if (p.sprite.startsWith("made:room:")) continue;
      if (wild)
        expect(
          Object.keys(natureAtlas.frames).some((f) =>
            f.startsWith("nature-boulder-"),
          ),
        ).toBe(true);
      else if (p.sprite.startsWith("made:palace:"))
        expect(palacePropPicture(p.sprite)?.data.some((value, i) => i % 4 === 3 && value > 0), p.name).toBe(true);
      else expect(p.sprite.startsWith("nature-") ? natureAtlas.frames : atlas.frames).toHaveProperty(p.sprite);
    }
  });
  it("keeps most adults at the original height, with a fifth short, a fifth tall and few tallest", () => {
    const heights = Array.from({ length: 10000 }, (_, i) =>
      heightForAge("height-study", i, 30),
    );
    const fraction = (height: number) =>
      heights.filter((h) => h === height).length / heights.length;
    expect(fraction(0)).toBeGreaterThan(0.57);
    expect(fraction(0)).toBeLessThan(0.63);
    expect(fraction(1)).toBeLessThan(0.21);
    expect(fraction(2)).toBeLessThan(0.06);
    expect(fraction(-2)).toBe(0);
    expect(actorAppearance({ id: "player", sprite: "human-0-0" }).height).toBe(
      0,
    );
  });
  it("applies the under-six boundary and retains shorter adults", () => {
    for (let i = 0; i < 100; i++) {
      expect(heightForAge("ages", i, 5)).toBe(-2);
      expect(heightForAge("ages", i, 6)).toBe(-2);
      expect(heightForAge("ages", i, 12)).toBe(-2);
      expect(heightForAge("ages", i, 13)).not.toBe(-2);
      expect(generateAppearance("ages", i, 4).beard).toBe("none");
    }
    expect(allowedHeights(30)).toContain(-1);
    expect(allowedHeights(13)).not.toContain(-2);
    const appearance = { ...originalAppearance, height: -2 as const };
    expect(
      actorAppearance({ id: "child", sprite: "human-0-0", age: 5, appearance })
        .height,
    ).toBe(-2);
    expect(
      actorAppearance({ id: "adult", sprite: "human-0-0", age: 30, appearance })
        .height,
    ).toBe(0);
    for (const height of [-2, -1, 0, 1, 2])
      expect(
        characterAppearanceSchema.safeParse({ ...originalAppearance, height })
          .success,
      ).toBe(true);
  });
});

it("uses weighted rather than mandatory face traits, keeping the original option", () => {
  const jaws = (strength: number, sex: "male" | "female", age: number) =>
    Array.from(
      { length: 1000 },
      (_, i) => faceFromTraits("traits", i, age, { strength, sex }).jaw,
    );
  const strong = jaws(95, "male", 40),
    average = jaws(40, "male", 40),
    elder = jaws(30, "female", 75);
  expect(strong.filter((j) => j === "square").length).toBeGreaterThan(
    average.filter((j) => j === "square").length,
  );
  expect(new Set(strong).size).toBeGreaterThan(1);
  expect(average).toContain("original");
  expect(elder.filter((j) => j === "small").length).toBeGreaterThan(600);
});

it("keeps most builds narrow, with a share slight, solid, stocky and heavy", () => {
  const people = Array.from({ length: 2000 }, (_, i) =>
    generateAppearance("widths", i),
  );
  expect(originalAppearance.build).toBe(-1);
  expect(
    people.filter((a) => a.build < 0).length / people.length,
  ).toBeGreaterThan(0.6);
  expect(people.filter((a) => a.build >= 1).length / people.length).toBeGreaterThan(0.08);
  for (const build of [-2, -1, 0, 1, 2])
    expect(
      characterAppearanceSchema.safeParse({ ...originalAppearance, build })
        .success,
    ).toBe(true);
});
it("draws a sex for every body and keeps beards off women", () => {
  for (let i = 0; i < 200; i++) {
    const drawn = generateAppearance("sexes", i, 30);
    expect(["male", "female"]).toContain(drawn.physique?.sex);
    const woman = generateAppearance("sexes", i, 30, { sex: "female" });
    expect(woman.physique?.sex).toBe("female");
    expect(woman.beard).toBe("none");
    const man = generateAppearance("sexes", i, 30, { sex: "male" });
    expect(man.physique?.sex).toBe("male");
  }
  expect(
    Array.from(
      { length: 200 },
      (_, i) => generateAppearance("sexes", i, 30, { sex: "male" }).beard,
    ).some((beard) => beard !== "none"),
  ).toBe(true);
});
it("derives the worn look from items and back", () => {
  const base = {
    ...originalAppearance.wearing,
    headwear: "cap" as const,
    necklace: true,
    cloak: true,
    belt: "sash" as const,
    garment: "robe" as const,
  };
  const worn = wornFromWearing(base);
  expect(worn).toEqual({
    body: "garment-robe",
    head: "headwear-cap",
    over: "cloak",
    belt: "belt-sash",
    neck: "necklace",
  });
  const composed = composeWearing(base, worn, (id) => wearableItems[id]);
  expect(composed).toMatchObject({
    garment: "robe",
    sleeves: "loose",
    headwear: "cap",
    necklace: true,
    cloak: true,
    belt: "sash",
    earrings: false,
    color: base.color,
  });
  const undressed = composeWearing(
    base,
    { body: worn.body },
    (id) => wearableItems[id],
  );
  expect(undressed.headwear).toBe("none");
  expect(undressed.necklace).toBe(false);
  expect(undressed.cloak).toBe(false);
});

it("keeps authored cuts, sleeve shapes and mantle when composing worn equipment", () => {
  const base = { ...originalAppearance.wearing, garment: "open-robe" as const, sleeves: "loose" as const,
    front: "cross" as const, cut: "full" as const, cloak: false, mantle: true, headwear: "top-hat" as const, headColor: "#303238" };
  const worn = wornFromWearing(base);
  expect(worn.over).toBe("mantle");
  expect(composeWearing(base, worn, (id) => wearableItems[id])).toMatchObject({
    sleeves: "loose", front: "cross", cut: "full", mantle: true, headwear: "top-hat", headColor: "#303238",
  });
  const changed = composeWearing(base, { body: "garment-shirt" }, (id) => wearableItems[id]);
  expect(changed.cut).toBeUndefined();
  expect(changed.front).toBeUndefined();
  expect(changed.sleeves).toBe("long");
  expect(composeWearing(base, {}, (id) => wearableItems[id]).front).toBeUndefined();
});

it("equips a printed tee and a chain independently of a collared shirt", () => {
  const base = { ...originalAppearance.wearing, garment: "tee" as const, motif: "graphic" as const, necklace: true, neckStyle: "chain" as const };
  const worn = wornFromWearing(base);
  const item = (id: string) => wearableItems[id];
  expect(worn).toMatchObject({ body: "garment-tee", neck: "chain" });
  expect(composeWearing(base, worn, item)).toMatchObject({ garment: "tee", motif: "graphic", neckStyle: "chain" });
  expect(composeWearing(base, { body: "garment-shirt" }, item)).toMatchObject({ garment: "shirt", motif: undefined, necklace: false });
});

it.runIf(!!process.env.FULL)("draws every garment, headwear and facing inside the frame", () => {
  const data = new Uint8ClampedArray(80 * 80 * 4);
  const ctx = {
    clearRect: () => data.fill(0),
    getImageData: () => ({ data }),
    createImageData: () => ({ data: new Uint8ClampedArray(80 * 80 * 4) }),
    putImageData: () => {},
  } as unknown as CanvasRenderingContext2D;
  const rows = () => {
    const filled: number[] = [];
    for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) if (data[(y * 80 + x) * 4 + 3]) { filled.push(y); break; }
    return filled;
  };
  for (const garment of garments)
    for (const hat of headwear)
      for (let facing = 0; facing < 8; facing++) {
        const a = { ...originalAppearance, wearing: { ...originalAppearance.wearing, garment, headwear: hat } };
        drawCharacterG(ctx, a, 2, facing % 2 ? "walk" : "idle", facing, undefined, facing);
        // A stride or a turned body puts the near foot a row lower, never off the frame.
        expect(rows().at(-1)).toBeLessThanOrEqual(facing === 4 || facing === 0 ? 78 : 79);
        expect(rows().at(-1)).toBeGreaterThanOrEqual(77);
      }
  drawCharacterG(ctx, originalAppearance, 2, "idle", 0, undefined, 4);
  const filled = rows();
  expect(filled.at(-1)! - filled[0] + 1).toBe(40);
  // Every pose, frame, facing and turn beat stays inside the frame.
  for (const pose of poses)
    for (let facing = 0; facing < 8; facing++)
      for (let frame = 0; frame < 4; frame++)
        for (const turn of [-3, -2, 0, 2, 3]) {
          drawCharacterG(ctx, originalAppearance, 2, pose, frame, undefined, facing, "neutral", turn);
          const r = rows();
          expect(r.length).toBeGreaterThan(20);
          expect(r[0]).toBeGreaterThan(0);
        }
});
