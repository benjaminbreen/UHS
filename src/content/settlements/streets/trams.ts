import type { WorldSetting } from "../../geography/types";
import { modernity } from "../modernity";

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

/** When a region's cities ran street tramways, electric or horse-drawn, on
 * their main streets. Many closed after the war and some came back; these are
 * the broad windows, not any one city's line. */
const windows: Record<string, [number, number]> = {
  "north-america": [1888, 1950],
  britain: [1880, 1960],
  "western-europe": [1880, 10001],
  "eastern-europe": [1890, 10001],
  japan: [1895, 1970],
  australasia: [1885, 1960],
  "latin-america": [1880, 1960],
  "south-asia": [1900, 1970],
  "east-asia": [1905, 1975],
  "southern-africa": [1900, 1960],
  "west-asia-north-africa": [1900, 1960],
  "southeast-asia": [1900, 1960],
};

const isHongKong = (s: Pick<WorldSetting, "lon" | "lat">) =>
  s.lon >= 113.5 && s.lon <= 114.6 && s.lat >= 22.1 && s.lat <= 22.6;
const isVictoria = (s: Pick<WorldSetting, "lon" | "lat">) =>
  s.lon >= 143 && s.lon <= 147 && s.lat >= -39 && s.lat <= -36.5;

export function tramways(s: WorldSetting) {
  if (isHongKong(s) && s.year >= 1904) return true;
  if (isVictoria(s) && s.year >= 1885) return true;
  const w = windows[modernity(s).id];
  return !!w && s.year >= w[0] && s.year < w[1];
}

/** Period and regional streetcar fleet for a city that runs trams. */
export function tramStyle(s: Pick<WorldSetting, "lon" | "lat" | "year">): TramProfile {
  const id = modernity(s).id;
  const y = s.year;
  if (y < 1894) return { fleet: ["horse-cream"], electric: false, label: "Horsecar" };
  if (isHongKong(s)) return { fleet: ["double-green", "double-crimson"], electric: true, label: "Tram" };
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
