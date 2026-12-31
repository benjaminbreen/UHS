import type { WorldSetting } from "../../geography/types";
import { kmBetween } from "../../geography/distance";
import { modernity } from "../modernity";
import { tramCities } from "./tram-cities";

/** Streetcar sprite keys built in `scripts/art/trains.py` (`catalog.trams`). */
export type TramKey =
  | "horse-cream"
  | "clerestory-ochre"
  | "clerestory-crimson"
  | "vintage-crimson"
  | "vintage-green"
  | "vintage-ochre"
  | "double-crimson"
  | "double-green"
  | "pcc-burgundy"
  | "pcc-teal"
  | "lrv-silver"
  | "lrv-teal";

export type TramProfile = {
  /** One or two liveries typical of the city's fleet at this date. */
  fleet: [TramKey, ...TramKey[]];
  /** Overhead wire power (false for horse and early cable cars). */
  electric: boolean;
  label: string;
};

/** Where nearly every town this size laid a line, so `tram-cities.ts` lists
 * only the ones whose dates matter. Anywhere else an unlisted city had none. */
const everywhere: Record<string, { from: number; to: number; people: number }> = {
  "north-america": { from: 1890, to: 1935, people: 15000 },
  britain: { from: 1880, to: 1935, people: 40000 },
  "western-europe": { from: 1890, to: 1950, people: 60000 },
  "eastern-europe": { from: 1905, to: 10001, people: 120000 },
};

/** A city's trams reach this many km from its listed centre. */
const REACH = 25;

type Place = Pick<WorldSetting, "lon" | "lat" | "year">;

function tramCity(s: Pick<Place, "lon" | "lat">) {
  const near = tramCities
    .map((city) => ({ city, d: kmBetween(s, city) }))
    .filter(({ d }) => d < REACH)
    .sort((a, b) => a.d - b.d);
  return near[0]?.city;
}

export function tramways(s: WorldSetting) {
  const city = tramCity(s);
  if (city) return city.years.some(([from, to]) => s.year >= from && s.year < to);
  const w = s.culture === "european" ? everywhere[modernity(s).id] : undefined;
  return !!w && s.year >= w.from && s.year < w.to && (s.population ?? 0) >= w.people;
}

/** Period and regional streetcar fleet for a city that runs trams. */
export function tramStyle(s: Place): TramProfile {
  const id = modernity(s).id;
  const y = s.year;
  const city = tramCity(s);
  if (city?.petrol && y >= city.petrol) return { fleet: ["vintage-green", "vintage-ochre"], electric: false, label: "Tram" };
  if (y < (city?.electric ?? 1894)) return { fleet: ["horse-cream"], electric: false, label: "Horsecar" };
  if (city?.name === "Hong Kong") return { fleet: ["double-green", "double-crimson"], electric: true, label: "Tram" };
  if (y >= 1978) {
    const tealFirst = id === "japan" || id === "east-asia" || id === "eastern-europe" || id === "latin-america";
    return {
      fleet: tealFirst ? ["lrv-teal", "lrv-silver"] : ["lrv-silver", "lrv-teal"],
      electric: true,
      label: "Light rail",
    };
  }
  if (id === "britain" && y >= 1904)
    return { fleet: ["double-crimson", "double-green"], electric: true, label: "Tram" };
  if ((id === "south-asia" || id === "southern-africa") && y >= 1906 && y < 1945)
    return { fleet: ["double-crimson", "vintage-ochre"], electric: true, label: "Tram" };
  if (id === "west-asia-north-africa" && y >= 1906 && y < 1950)
    return { fleet: ["double-green", "vintage-ochre"], electric: true, label: "Tram" };
  if (y < 1922) {
    const ochre = id === "western-europe" || id === "eastern-europe" || id === "west-asia-north-africa";
    return {
      fleet: ochre ? ["clerestory-ochre", "clerestory-crimson"] : ["clerestory-crimson", "clerestory-ochre"],
      electric: true,
      label: id === "north-america" ? "Streetcar" : "Tram",
    };
  }
  if (id === "north-america")
    return y >= 1936
      ? { fleet: ["pcc-burgundy", "pcc-teal"], electric: true, label: "Streetcar" }
      : { fleet: ["vintage-crimson", "clerestory-crimson"], electric: true, label: "Streetcar" };
  if (id === "australasia")
    return { fleet: ["vintage-green", "vintage-ochre"], electric: true, label: "Tram" };
  if (id === "japan" || id === "east-asia" || id === "south-asia" || id === "southeast-asia")
    return y >= 1952 && id === "japan"
      ? { fleet: ["pcc-teal", "vintage-green"], electric: true, label: "Tram" }
      : { fleet: ["vintage-green", "vintage-crimson"], electric: true, label: "Tram" };
  if (id === "latin-america")
    return { fleet: ["vintage-crimson", "vintage-ochre"], electric: true, label: "Tram" };
  if (id === "western-europe") {
    const central = s.lon >= 5 && s.lon <= 16;
    return y >= 1955
      ? { fleet: central ? ["vintage-ochre", "pcc-teal"] : ["pcc-teal", "vintage-crimson"], electric: true, label: "Tram" }
      : { fleet: central ? ["vintage-ochre", "vintage-crimson"] : ["vintage-crimson", "vintage-ochre"], electric: true, label: "Tram" };
  }
  return { fleet: ["vintage-crimson", "vintage-ochre"], electric: true, label: "Tram" };
}
