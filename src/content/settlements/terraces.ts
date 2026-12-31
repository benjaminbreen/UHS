import type { WorldSetting } from "../geography/types";

/** How a settlement holds up a step in its ground. Absent, the step is a
 * plain earth bank, as in open country. */
export type EdgeStyle =
  | "drystone"
  | "rubble"
  | "ashlar"
  | "brick"
  | "concrete"
  | "adobe"
  | "timber";

/** Content resolves place and date into a wall; rendering never branches on
 * culture. */
export function edgeStyle(
  s: WorldSetting,
  cold = false,
): EdgeStyle | undefined {
  if (s.settlement === "camp" || s.architecture === "shelter") return;
  const town = s.settlement === "city" || s.settlement === "port";
  if (cold && (s.architecture === "timber" || s.architecture === "board"))
    return "timber";
  if (s.architecture === "mudbrick")
    return s.year < -3000 ? undefined : "adobe";
  if (!town) return s.year < -2000 ? undefined : "drystone";
  if (s.year >= 1920) return "concrete";
  if (s.year >= 1750) return "brick";
  if (s.architecture === "classical" && s.year < 600) return "ashlar";
  return s.year < -1500 ? "drystone" : "rubble";
}

/** How a street climbs a step: graded carriageways once towns are engineered
 * for wheels, stone steps in the paved towns before that, a cut earth ramp
 * anywhere unpaved or earlier. */
export function crossingStyle(
  s: WorldSetting,
  paved: boolean,
): "graded" | "steps" | "cut" {
  if (!paved || s.year < -700) return "cut";
  return s.year >= 1800 ? "graded" : "steps";
}

/** What a wall is faced with: finer than its edge style, which only says how it
 * is built. Squared stone is marble in Athens and andesite in Cusco. */
export type Masonry =
  | EdgeStyle
  | "marble"
  | "travertine"
  | "red-sandstone"
  | "fitted-andesite"
  | "ishigaki"
  | "lime-stucco"
  | "laterite-block"
  | "coral-rag"
  | "banco"
  | "stock-brick"
  | "grey-brick";

export function masonry(s: WorldSetting, edge: EdgeStyle): Masonry {
  const { culture, year, lon, lat } = s,
    town = s.settlement === "city" || s.settlement === "port",
    within = (w: number, so: number, e: number, n: number) =>
      lon >= w && lon <= e && lat >= so && lat <= n;
  if (edge === "timber" || edge === "concrete") return edge;
  if (edge === "adobe") return culture === "west-central-african" ? "banco" : edge;
  if (culture === "east-asian") {
    if (within(129, 30, 146, 46)) return year >= 1400 && year < 1870 ? "ishigaki" : edge;
    return year >= -200 && (town || year >= 1400) ? "grey-brick" : edge;
  }
  if (culture === "east-southern-african" && lon > 38 && lat < 3 && year >= 900) return "coral-rag";
  if (!town) return edge;
  if (culture === "andean" && year >= 1100 && year < 1600) return "fitted-andesite";
  if (culture === "mesoamerican" && year >= -600 && year < 1530) return "lime-stucco";
  if (culture === "southeast-asian" && year >= 700 && year < 1800) return "laterite-block";
  if (culture === "south-asian") {
    if (year < -1500) return "brick";
    if (lat > 22 && year >= 1100 && year < 1860) return "red-sandstone";
  }
  if (edge === "ashlar" && within(19, 34, 30, 42)) return "marble";
  if (within(7, 36, 19, 46) && (edge === "ashlar" || (edge === "rubble" && year >= 1300))) return "travertine";
  if (edge === "brick" && within(-1, 51, 1.6, 52.2)) return "stock-brick";
  return edge;
}
