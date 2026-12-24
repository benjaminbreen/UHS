import { expect, it } from "vitest";
import { calendarDay, resolveSetting } from "../src/content/geography/resolve";
import type { WorldSetting } from "../src/content/geography/types";
import { skyTraditions, traditionsFor } from "../src/content/sky";
import { altitude, apart, apply, azimuth, heavens, jupiterMoons, julianDay } from "../src/core/sky/ephemeris";
import { HALLEY_YEARS } from "../src/core/sky/events";
import { coverOf, faintest, nightLabel, outline, skyAt, starAt, starNamed, starsOut } from "../src/core/sky/moment";

const setting = (prompt: string): WorldSetting => {
  const got = resolveSetting(prompt, "sky");
  if ("error" in got) throw Error(got.error);
  return got.setting;
};
const HOUR = 3600;

it("puts the Sun, Moon and planets where they were", () => {
  // Noon at Greenwich on 1 January 2000: the Sun low in the south, a thin waning Moon, Saturn and Jupiter not yet risen.
  const now = heavens(julianDay(2000, 1, 1) + 0.5, 51.48, 0);
  expect(altitude(now.sun)).toBeCloseTo(15.5, 0);
  expect(Math.abs(azimuth(now.sun) - 179)).toBeLessThan(1.5);
  expect(now.moon.lit).toBeGreaterThan(0.2);
  expect(now.moon.lit).toBeLessThan(0.3);
  // Jupiter and Saturn a tenth of a degree apart, 21 December 2020.
  const close = heavens(julianDay(2020, 12, 21) + 18 / 24, 40, 0).planets, at = (id: string) => close.find((p) => p.id === id)!.at;
  expect(apart(at("jupiter"), at("saturn"))).toBeLessThan(0.2);
});

it("moves the pole from star to star over the centuries", () => {
  const off = (key: string, year: number) => apart(apply(heavens(julianDay(year, 1, 1), 90, 0).stars, starAt(starNamed(key)!, year)), [0, 0, 1]);
  expect(off("Alp Dra", -2700)).toBeLessThan(1);
  expect(off("Alp UMi", 2000)).toBeLessThan(1);
  expect(off("Alp UMi", -500)).toBeGreaterThan(10);
});

it("has eclipses, comets and new stars on their own nights", () => {
  // The eclipse Columbus used in Jamaica, and the partial one over Constantinople a week before it fell.
  expect(skyAt(setting("A sailor in Jamaica, 29 February 1504"), 19.2 * HOUR).moon.eclipse).toBeGreaterThan(1);
  const fall = skyAt(setting("A soldier in Constantinople, 22 May 1453"), 19.3 * HOUR).moon;
  expect(fall.eclipse).toBeGreaterThan(0.4);
  expect(fall.eclipse).toBeLessThan(1);
  expect(skyAt(setting("A sailor in Jamaica, 30 March 1504"), 20 * HOUR).moon.eclipse).toBe(0);

  const bayeux = skyAt(setting("A weaver in Bayeux, 25 April 1066"), 21 * HOUR);
  expect(bayeux.comet?.name).toMatch(/Halley/);
  expect(altitude(bayeux.comet!.at)).toBeGreaterThan(10);
  expect(HALLEY_YEARS).toEqual(expect.arrayContaining([837, 1066, 1301, 1456, 1759, 1910, 1986]));
  expect(skyAt(setting("A clerk in Kaifeng, 10 July 1054"), 3.5 * HOUR + 86400).guest?.magnitude).toBeLessThan(-3);
  expect(skyAt(setting("A weaver in Bayeux, 25 April 1071"), 21 * HOUR).comet).toBeUndefined();
});

it("shows Jupiter's moons as Galileo drew them on 7 January 1610", () => {
  const seen = jupiterMoons(julianDay(1610, 1, 7) + 17.5 / 24).filter((x) => !x.hidden);
  expect(seen.filter((x) => x.x < 0)).toHaveLength(3);
  expect(seen.filter((x) => x.x > 0)).toHaveLength(1);
  // He counted two to the east: this pair stood too close for his lens to part.
  const east = seen.filter((x) => x.x < 0).sort((a, b) => b.x - a.x);
  expect(Math.abs(east[0].x - east[1].x)).toBeLessThan(1.5);
});

it("reads a day of the year out of a starting prompt", () => {
  expect(calendarDay("A painter in Padua, 7 January 1610")?.date).toEqual({ month: 1, day: 7 });
  expect(calendarDay("March 15, 44 BCE in Rome")?.date).toEqual({ month: 3, day: 15 });
  expect(calendarDay("A baker in Rome, 100 CE")).toBeUndefined();
  const padua = setting("A painter in Padua, 7 January 1610");
  expect([padua.year, padua.season, padua.date]).toEqual([1610, "winter", { month: 1, day: 7 }]);
  expect(setting("A herder in Cusco, 10 June 1450").season).toBe("winter");
  const night = skyAt(padua, 21 * HOUR);
  expect(nightLabel(night.date, "winter")).toBe("7 January 1610");
  // The small hours still belong to the evening before.
  expect(skyAt(padua, 26 * HOUR).date.day).toBe(7);
});

it("knows when there is nothing to see", () => {
  const padua = setting("A painter in Padua, 7 January 1610");
  expect(starsOut(skyAt(padua, 12 * HOUR), false)).toBe(false);
  expect(starsOut(skyAt(padua, 21 * HOUR), true)).toBe(true);
  expect(coverOf({ condition: "snow" } as never)).toBe("covered");
  const city = setting("A clerk in New York, 4 July 1985"), village = setting("A herder in Cusco, 10 June 1450");
  expect(faintest(skyAt(city, 22 * HOUR), city)).toBeLessThan(faintest(skyAt(village, 22 * HOUR), village) - 1.5);
});

it("draws every figure from stars that are in the catalogue", () => {
  const ids = new Set<string>();
  for (const t of skyTraditions) {
    expect(ids.has(t.id), t.id).toBe(false);
    ids.add(t.id);
    for (const key of Object.keys(t.stars)) expect(starNamed(key), `${t.id}: ${key}`).toBeDefined();
    for (const f of t.figures) {
      const chains = outline(f.lines);
      expect(chains.flat().every((j) => j.star || j.at), `${t.id}: ${f.name}`).toBe(true);
      expect(chains.flat().length, `${t.id}: ${f.name}`).toBeGreaterThan(0);
    }
  }
});

it("gives each people their own sky, scholars the learned one first, and everyone the modern one last", () => {
  const first = (prompt: string, role = "farmer") => traditionsFor(setting(prompt), role)[0].id;
  expect(first("A scribe in Babylon, 550 BCE")).toBe("babylonian");
  expect(first("A weaver in Kyoto, 1350")).toBe("japanese");
  expect(first("A potter in Cusco, 1450")).toBe("andean");
  const padua = setting("A weaver in Padua, 1610");
  expect(traditionsFor(padua, "astronomer")[0].learned).toBe(true);
  expect(traditionsFor(padua, "weaver")[0].learned).toBeFalsy();
  for (const p of ["A weaver in Padua, 1610", "A hunter in Siberia, 12000 BCE", "A sailor in Tahiti, 1200"]) expect(traditionsFor(setting(p), "farmer").at(-1)!.id).toBe("modern");
});
