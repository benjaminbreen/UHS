import { describe, expect, it } from "vitest";
import { normalizeSurname, originHints } from "../src/content/ancestry/surname";
import { placeKeys } from "../src/content/ancestry/places";
import { suggestAncestors } from "../src/content/ancestry/suggest";
import communities from "../src/content/ancestry/communities.json";
import { NAMING } from "../src/ui/FamilyStart";
import { livelihoodById } from "../src/content/characters/livelihoods";

const n = normalizeSurname;
const top = (s: string) => originHints(s)[0]?.origin;
const has = (s: string, origin: string) => originHints(s).some((h) => h.origin === origin);

describe("surname normalisation", () => {
  it.each([
    ["O'Sullivan", "sullivan", "o"], ["Ó Súilleabháin", "suilleabhain", "o"], ["O’Brien", "brien", "o"], ["O Brien", "brien", "o"],
    ["McCarthy", "carthy", "mac"], ["MacDonald", "donald", "mac"], ["macdonald", "donald", "mac"], ["Mac Cárthaigh", "carthaigh", "mac"],
    ["Machado", "machado", null], ["Macias", "macias", null], ["Mack", "mack", null], ["Macedo", "macedo", null],
    ["Ochoa", "ochoa", null], ["Oakes", "oakes", null], ["Owens", "owens", null],
    ["de la Cruz", "cruz", "de"], ["Dos Santos", "santos", "de"], ["Da Silva", "silva", "de"], ["DuBois", "bois", "de"], ["D'Souza", "souza", "de"],
    ["Desmond", "desmond", null], ["Dean", "dean", null], ["Delgado", "delgado", null], ["Dumas", "dumas", null],
    ["Fernandes da Silva", "fernandessilva", null], ["Smith-Jones", "smithjones", null], ["Núñez", "nunez", null],
  ])("%s", (raw, key, prefix) => expect(n(raw)).toEqual({ key, prefix }));
});

describe("spelling hints", () => {
  it.each([
    ["Kazarian", "armenian"], ["Petrosyan", "armenian"], ["Hernández", "spanish"], ["Fernandes", "portuguese"], ["Oliveira", "portuguese"],
    ["Papadopoulos", "greek"], ["Kowalski", "polish"], ["Mickiewicz", "polish"], ["Nakamura", "japanese"], ["Takahashi", "japanese"],
    ["Yamamoto", "japanese"], ["Kaneshiro", "okinawan"], ["Svensson", "scandinavian"], ["Larsen", "scandinavian"], ["O'Brien", "irish"], ["Virtanen", "finnish"],
  ])("%s", (raw, origin) => expect(top(raw)).toBe(origin));

  it("avoids common false positives", () => {
    expect(has("Ryan", "armenian") || has("Brian", "armenian")).toBe(false);
    expect(has("Fernandez", "portuguese")).toBe(false);
    expect(has("Hughes", "portuguese") || has("Jones", "portuguese")).toBe(false);
    expect(has("McCarthy", "irish") && has("McCarthy", "scottish")).toBe(true);
    expect(has("Brennen", "finnish")).toBe(false);
    expect(originHints("Moreno").every((h) => h.weight < 0.5)).toBe(true);
    expect(originHints("Johnson").every((h) => h.weight <= 0.3)).toBe(true);
    expect(originHints("Nakamura")[0].weight).toBeGreaterThanOrEqual(0.8);
    expect(originHints("Breen")).toEqual([]);
    expect(originHints("")).toEqual([]);
  });
});

describe("place matching", () => {
  it("puts the most specific match first", () => {
    expect(placeKeys("South Boston, Massachusetts")[0]).toBe("boston");
    expect(placeKeys("Clovis, near Fresno")).toContain("fresno");
    expect(placeKeys("County Cork")[0]).toBe("ireland");
    expect(placeKeys("nowhere in particular")).toEqual([]);
  });
});

describe("suggestAncestors", () => {
  const family = async (surname: string, place?: string, decade?: number) =>
    (await suggestAncestors({ surname, place, decade })).map((s) => s.community.key.split(":")[0]);

  it.each([
    ["Breen", "Boston", 1880, "irish"], ["Kazarian", "Fresno", 1920, "armenian"], ["Nakamura", "Fresno", 1930, "japanese"],
    ["Washington", "Chicago", 1920, "african-american"], ["Silva", "Fresno", 1930, "portuguese"], ["Garcia", "Fresno", 1940, "mexican"],
    ["Kowalski", "Chicago", 1910, "polish"], ["Begay", "Arizona", 1930, "dine"], ["Breen", undefined, undefined, "irish"],
    ["Ataide", "Fresno, California", 1920, "portuguese"], ["Etcheverry", "Boise", 1920, "basque"], ["Nguyen", "San Jose", 1980, "vietnamese"],
  ])("%s, %s, %s", async (surname, place, decade, expected) => {
    expect((await family(surname, place, decade))[0]).toBe(expected);
  });

  it("Johnson in Fresno in 1935 includes the southern-plains migrants", async () => {
    const keys = (await suggestAncestors({ surname: "Johnson", place: "Fresno", decade: 1935 })).map((s) => s.community.key);
    expect(keys).toContain("anglo-american:southern-plains");
  });

  it("Breen in Fresno does not suggest Armenian or Portuguese", async () => {
    const out = await family("Breen", "Fresno", 1930);
    expect(out).not.toContain("armenian");
    expect(out).not.toContain("portuguese");
  });

  it("returns nothing for a name no community fits", async () => {
    expect(await suggestAncestors({ surname: "Zzyzx" })).toEqual([]);
  });

  it("Smith in Boston is ambiguous", async () => {
    expect((await suggestAncestors({ surname: "Smith", place: "Boston", decade: 1900 }))[0].p).toBeLessThan(0.8);
  });

  it("an unknown surname follows the place", async () => {
    const out = await suggestAncestors({ surname: "Zzyzx", place: "Fresno", decade: 1930 });
    expect(out.length).toBeGreaterThan(0);
    for (const s of out) expect(s.community.destinations.some((d) => d.place === "fresno" || d.place === "central-valley")).toBe(true);
  });

  it("has a naming community and a map position for every community and start", () => {
    for (const c of communities) {
      expect(NAMING[c.key.split(":")[0]], c.key).toBeDefined();
      for (const s of [...c.starts, c.deeper]) {
        expect(s.at, s.prompt).toHaveLength(2);
        expect(livelihoodById(s.work), s.prompt).toBeDefined();
      }
    }
  });

  it("gives plain reasons and is deterministic", async () => {
    const a = await suggestAncestors({ surname: "Washington", place: "Chicago", decade: 1920 });
    expect(a[0].reasons.join(" ")).toMatch(/91% of people named Washington are Black/);
    expect(await suggestAncestors({ surname: "Washington", place: "Chicago", decade: 1920 })).toEqual(a);
  });
});
