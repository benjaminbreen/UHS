import { describe, expect, it } from "vitest";
import {
  emblemFor,
  signFor,
  signStyles,
  wallSignFor,
  wallStyles,
} from "../src/content/props/signage";
import { propDefs } from "../src/content/props/catalog";
import { signLanguage, signOptions } from "../src/content/settlements/signs";
import { fitWord } from "../src/render/shop-signs";
import { shopArt } from "../src/content/graphics/models";
import { resolveSetting } from "../src/content/geography/resolve";
import { packs } from "../src/content/packs";
import type { Pack } from "../src/core/types";
import atlas from "../src/render/generated/props.json" with { type: "json" };
import shadows from "../src/render/generated/prop-shadows.json" with { type: "json" };

function settingFor(query: string) {
  const result = resolveSetting(query);
  if ("error" in result) throw new Error(result.error);
  return result.setting;
}

function pack(query: string): Pack {
  const setting = settingFor(query);
  return { ...packs.roman, setting, year: setting.year };
}

describe("compact historical signage", () => {
  it("selects frames by place and date without exporting signs into camps", () => {
    expect(signFor(pack("London 1308"))?.key).toBe("wallsign-oak");
    expect(signFor(pack("London 1650"))?.key).toBe("wallsign-painted");
    expect(signFor(pack("London 1780"))?.key).toBe("wallsign-fascia");
    expect(signFor(pack("London 1880"))?.key).toBe("wallsign-fascia");
    expect(signFor(pack("Amsterdam 1650"))?.key).toBe("wallsign-cutout");
    expect(signFor(pack("Beijing 1700"))?.key).toBe("wallsign-lacquer");
    expect(signFor(pack("Beijing 1920"))?.key).toBe("wallsign-fascia");
    expect(signFor(pack("Kyoto 1400"))?.key).toBe("wallsign-split");
    expect(signFor(pack("Kyoto 1700"))?.key).toBe("wallsign-noren");
    expect(signFor(pack("Cairo 1200"))?.key).toBe("wallsign-bazaar");
    expect(signFor(pack("Delhi 1500"))?.key).toBe("wallsign-pennant");
    expect(signFor(pack("Rome 100 BCE"))?.key).toBe("wallsign-painted");
    expect(signFor(pack("Beijing 100"))?.key).toBe("wallsign-lacquer");
    const camp = pack("Beijing 1700");
    camp.setting = { ...camp.setting!, settlement: "camp" };
    expect(signFor(camp)).toBeUndefined();
  });

  it("hangs the sign a trade and a place had at the door", () => {
    const hung = (query: string, emblem: number, venue?: string) => {
      const p = pack(query);
      return wallSignFor(p, signFor(p)!, emblem, venue);
    };
    expect(hung("London 1400", 0, "tavern")?.key).toBe("wallsign-bush");
    expect(hung("London 1700", 17)?.key).toBe("wallsign-barber");
    expect(hung("Kyoto 1700", 0)?.key).toBe("wallsign-sugidama");
    expect(hung("Beijing 1700", 0, "tavern")?.key).toBe("wallsign-wineflag");
    expect(hung("Vienna 1650", 3)).toEqual({ key: "wallsign-cutout", variant: 16 });
    expect(hung("London 1650", 3)).toEqual({ key: "wallsign-painted", variant: 3 });
    // Lettered streets keep only the marks that outlived the hanging sign.
    expect(hung("London 1880", 18)).toEqual({ key: "wallsign-painted", variant: 18 });
    expect(hung("London 1880", 3)).toBeUndefined();
    expect(wallSignFor(pack("London 1880"), signFor(pack("London 1880"))!, 3, undefined, true)?.key).toBe("wallsign-painted");
    expect(hung("Budapest 1900", 3)?.key).toBe("wallsign-fascia");
    expect(emblemFor(undefined, "locksmith")).toBe(19);
    expect(emblemFor(undefined, "butcher")).toBe(22);
  });

  it("letters a shop front in its street's language and its own decade", () => {
    const language = (query: string) => signLanguage(settingFor(query));
    expect(language("Berlin 1900")).toBe("de");
    const at = (lon: number, lat: number, year: number) => signLanguage({ ...settingFor("Berlin 1900"), lon, lat, year });
    expect(at(6.96, 50.94, 1900)).toBe("de"); // Cologne
    expect(at(7.75, 48.58, 1900)).toBe("de"); // Strasbourg
    expect(at(7.75, 48.58, 1950)).toBe("fr");
    expect(at(17.03, 51.11, 1930)).toBe("de"); // Breslau
    expect(at(17.03, 51.11, 1960)).toBe("pl");
    expect(language("Rome 1950")).toBe("it");
    expect(language("Warsaw 1930")).toBe("pl");
    expect(language("Stockholm 1950")).toBe("sv");
    expect(language("Oslo 1950")).toBe("da");
    expect(language("Lisbon 1930")).toBe("pt");
    expect(language("Montreal 1950")).toBe("fr");
    expect(language("Novosibirsk 1960")).toBe("ru");
    expect(language("Edinburgh 1900")).toBe("en");
    expect(language("Kolkata 1950")).toBe("bn");
    expect(language("Tel Aviv 1960")).toBe("he");
    expect(language("Bucharest 1930")).toBeUndefined();
    expect(language("Athens 1950")).toBeUndefined();
    expect(signOptions("radio", "en", 1900)).toEqual([]);
    expect(signOptions("radio", "en", 1930)).toEqual(["RADIO"]);
    expect(signOptions("donut shop", "de", 1950)).toEqual(["LADEN"]);
    expect(signOptions("bakery", "ru", 1900, "СМИРНОВ", true)[0]).toBe("СМИРНОВ");
    expect(signOptions("bakery", "ru", 1960, "СМИРНОВ", true)).not.toContain("СМИРНОВ");
    // Cinema signage adapts to the local language and fits both vertical blades and horizontal marquees.
    expect(signOptions("cinema", "es", 1955)).toEqual(["CINE"]);
    expect(signOptions("cinema", "de", 1935)).toEqual(["KINO"]);
    expect(signOptions("cinema", "ru", 1955)).toEqual(["КИНО"]);
    expect(signOptions("cinema", "ja", 1955)).toEqual(["映画"]);
    expect(signOptions("cinema", "ko", 1955)).toEqual(["극장", "영화"]);
    expect(signOptions("cinema", "ar", 1955)).toEqual(["سينما"]);
    expect(signOptions("cinema", "hi", 1955)).toEqual(["सिनेमा"]);
    expect(fitWord(signOptions("cinema", "es", 1955), "es", 18, 60, "band", 0)?.word).toBe("CINE");
    expect(fitWord(signOptions("cinema", "ja", 1955), "ja", 18, 60, "band", 0)?.word).toBe("映画");
    expect(fitWord(signOptions("cinema", "ar", 1955), "ar", 18, 60, "band", 0)).toBeUndefined();
    expect(fitWord(signOptions("cinema", "ar", 1955), "ar", 160, 12, "band", 0)?.word).toBe("سينما");
    expect(shopArt("theatre-picture-house-large-0")).toBe("cinema");
  });

  it("identifies actual trades and civic functions without a generic sacred glyph", () => {
    expect(emblemFor(undefined, "fishmonger")).toBe(7);
    expect(emblemFor(undefined, "tailor")).toBe(1);
    expect(emblemFor(undefined, "weaver")).toBe(12);
    expect(emblemFor(undefined, "apothecary")).toBe(10);
    expect(emblemFor(undefined, "bookseller")).toBe(8);
    expect(emblemFor(undefined, "swineherd")).toBeUndefined();
    expect(emblemFor(undefined, "shopkeeper", "Shop")).toBe(11);
    expect(emblemFor(undefined, "merchant", "Merchant's shop")).toBe(11);
    expect(emblemFor(undefined, "resident", "The baker's shop")).toBe(3);
    expect(emblemFor("school", "baker")).toBe(8);
    expect(emblemFor("assembly")).toBe(11);
    expect(emblemFor("temple-yard")).toBeUndefined();
    expect(emblemFor("shrine")).toBeUndefined();
  });

  it("ships every glyph and directional shadow within the compact budget", () => {
    const frames = atlas.frames as Record<
      string,
      { frame: { w: number; h: number }; pivot: { x: number; y: number } }
    >;
    const masks = shadows.frames as Record<string, unknown>;
    for (const style of wallStyles) {
      const def = propDefs[`wallsign-${style}`];
      for (let i = 0; i < (def.variants ?? 1); i++) {
        const key = `study-propb-wallsign-${style}-${i}`;
        expect(frames[key], key).toBeDefined();
        // It hangs on the wall: no shadow on the street.
        expect(masks[`midday:${key}`], key).toBeUndefined();
      }
    }
    for (const style of signStyles) {
      expect(propDefs[`signpost-${style}`].variants).toBe(16);
      for (let i = 0; i < 16; i++) {
        const key = `study-propb-signpost-${style}-${i}`;
        const frame = frames[key];
        expect(frame, key).toBeDefined();
        expect(frame.frame.w).toBeLessThanOrEqual(27);
        expect(frame.frame.h).toBeLessThanOrEqual(40);
        for (const phase of ["morning", "midday", "afternoon", "night"])
          expect(masks[`${phase}:${key}`], `${phase}:${key}`).toBeDefined();
      }
    }
    expect(frames["study-propb-sign-hanging-1"]).toBeDefined();
  });
});
