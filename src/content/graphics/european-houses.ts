import type { WorldSetting } from "../geography/types";

/** Looks drawn by scripts/art/front_europe.py: frames `euro-<look>-<0..2>`
 * and their street forms, each frame a row of houses. */
export type EuroLook =
  | "paris"
  | "haussmann"
  | "london"
  | "amsterdam"
  | "vienna"
  | "petersburg"
  | "ottoman"
  | "venice"
  | "nordic"
  | "brownstone";

const inBox = (s: WorldSetting, w: number, sth: number, e: number, n: number) =>
  s.lon >= w && s.lon <= e && s.lat >= sth && s.lat <= n;

/** Historic city rowhouses drawn front-on across Europe, the Ottoman world,
 * Imperial Russia, Venice/Adriatic, Scandinavia, and 19th-century North America. */
export function euroLook(setting: WorldSetting): EuroLook | undefined {
  const { year, culture, settlement } = setting;
  if (year >= 1900) return undefined;
  if (settlement !== "city" && settlement !== "port") return undefined;
  if (
    (culture === "north-african-west-asian" || culture === "european") &&
    year >= 1500 &&
    (inBox(setting, 26.0, 36.5, 42.0, 42.2) || inBox(setting, 18.2, 37.5, 41.5, 44.9))
  )
    return "ottoman";
  if (culture !== "european") return undefined;
  if (
    year >= 1250 &&
    (inBox(setting, 11.8, 45.0, 13.85, 45.85) || inBox(setting, 13.85, 42.0, 19.3, 45.75))
  )
    return "venice";
  if (year >= 1650 && inBox(setting, 4.5, 54.6, 28.0, 70.0)) return "nordic";
  if (year >= 1720 && inBox(setting, 26.5, 45.0, 62.0, 64.0)) return "petersburg";
  if (year < 1700) return undefined;
  if (inBox(setting, 2.5, 50.7, 7.3, 53.6)) return "amsterdam";
  if (inBox(setting, -10.6, 49.9, 1.8, 58.7)) return "london";
  if (inBox(setting, -4.8, 42.3, 8.2, 51.1)) return year >= 1853 ? "haussmann" : "paris";
  if (inBox(setting, 6.0, 45.7, 26.5, 54.6)) return "vienna";
  if (year >= 1830 && setting.lon <= -50 && setting.lat >= 25) return "brownstone";
  return undefined;
}

export function euroHouses(setting: WorldSetting): string[] {
  const look = euroLook(setting);
  return look ? [0, 1, 2].map((i) => `euro-${look}-${i}`) : [];
}
