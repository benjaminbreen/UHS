import type { WorldSetting } from "../../geography/types";
import { industrialized, modernity } from "../modernity";
import type { StreetPalette } from "./palettes";

/** Street surfaces of industrial-age cities, by region and date. Granite
 * setts carried the heavy traffic of the railway age; American cities laid
 * vitrified brick from the 1880s and poured concrete from the 1910s; asphalt
 * spread with the car. Colonial and later cities often paved only their main
 * roads. Periods are regional art defaults, not a survey of any one city. */
type Stage = { until: number; palette: StreetPalette };

const setts: StreetPalette = {
  main: ["sett"],
  local: ["sett", "sett", "cobble"],
  lane: ["cobble", "sett"],
  square: ["ashlar", "sett"],
  footway: ["ashlar"],
};
const settsAndFlags = (main: "sett" | "asphalt", square: "ashlar" | "baldosa" | "calcada" = "ashlar", footway: "ashlar" | "baldosa" = "ashlar"): StreetPalette => ({
  main: [main],
  local: [main],
  lane: ["sett"],
  square: [square],
  footway: [footway],
});
const motorCity: StreetPalette = {
  main: ["asphalt"],
  local: ["asphalt"],
  lane: ["asphalt"],
  square: ["concrete"],
  footway: ["concrete"],
};
const styledMotor = (square: "baldosa" | "calcada" | "ashlar" | "terracotta" | "concrete", footway: "baldosa" | "ashlar" | "concrete"): StreetPalette => ({
  main: ["asphalt"],
  local: ["asphalt"],
  lane: ["asphalt"],
  square: [square],
  footway: [footway],
});
/** Before asphalt, and on side streets long after it: crushed stone rolled into
 * the earth, with a paved walk in front of the houses. A lane is all walk. */
const metalled = (
  footway: "brick" | "slab" | "ashlar",
  square: "baldosa" | "ashlar" | "terracotta" | "slab" = "slab",
): StreetPalette => ({
  main: ["macadam"],
  local: ["macadam"],
  lane: [footway],
  square: [square],
  footway: [footway],
});
const mainOnly = (
  local: "macadam" | "asphalt",
  square: "baldosa" | "calcada" | "ashlar" | "terracotta" | "concrete" = "concrete",
  footway: "baldosa" | "ashlar" | "concrete" = "concrete",
): StreetPalette => ({
  main: ["asphalt"],
  local: [local],
  lane: ["earth"],
  square: [square],
  footway: [footway],
});

const stages: Record<string, Stage[]> = {
  "north-america": [
    { until: 1885, palette: setts },
    {
      until: 1915,
      palette: {
        main: ["brick", "asphalt"],
        local: ["brick"],
        lane: ["brick", "earth"],
        square: ["slab"],
        footway: ["brick", "concrete"],
      },
    },
  ],
  britain: [
    { until: 1935, palette: settsAndFlags("sett", "ashlar", "ashlar") },
    { until: 1975, palette: settsAndFlags("asphalt", "ashlar", "ashlar") },
    { until: 10001, palette: styledMotor("ashlar", "ashlar") },
  ],
  "western-europe": [
    { until: 1960, palette: setts },
    { until: 1990, palette: settsAndFlags("asphalt", "ashlar", "ashlar") },
    { until: 10001, palette: styledMotor("ashlar", "ashlar") },
  ],
  "eastern-europe": [
    { until: 1955, palette: setts },
    { until: 10001, palette: styledMotor("ashlar", "ashlar") },
  ],
  "latin-america": [
    { until: 1920, palette: settsAndFlags("sett", "baldosa", "baldosa") },
    { until: 1950, palette: mainOnly("asphalt", "baldosa", "baldosa") },
    { until: 10001, palette: styledMotor("baldosa", "baldosa") },
  ],
  // Meiji Tokyo's main streets were macadamised from the 1870s, the Ginza's
  // with brick footways and kerbstones; the side streets stayed earth.
  japan: [
    {
      until: 1925,
      palette: {
        main: ["macadam"],
        local: ["macadam", "earth"],
        lane: ["earth"],
        square: ["macadam"],
        footway: ["brick"],
      },
    },
    { until: 1955, palette: mainOnly("macadam", "ashlar", "ashlar") },
    { until: 10001, palette: styledMotor("ashlar", "ashlar") },
  ],
  "east-asia": [
    { until: 1930, palette: metalled("slab", "ashlar") },
    { until: 1950, palette: mainOnly("macadam", "ashlar", "ashlar") },
    { until: 1975, palette: mainOnly("asphalt", "ashlar", "ashlar") },
    { until: 10001, palette: styledMotor("ashlar", "ashlar") },
  ],
  "west-asia-north-africa": [
    { until: 1930, palette: metalled("slab", "terracotta") },
    { until: 1950, palette: mainOnly("macadam", "terracotta", "baldosa") },
    { until: 1975, palette: mainOnly("asphalt", "terracotta", "baldosa") },
    { until: 10001, palette: styledMotor("baldosa", "baldosa") },
  ],
  "south-asia": [
    { until: 1930, palette: metalled("brick", "terracotta") },
    { until: 1955, palette: mainOnly("macadam", "terracotta", "baldosa") },
    { until: 1980, palette: mainOnly("asphalt", "terracotta", "baldosa") },
    { until: 10001, palette: styledMotor("baldosa", "baldosa") },
  ],
  "southeast-asia": [
    { until: 1930, palette: metalled("brick", "terracotta") },
    { until: 1955, palette: mainOnly("macadam", "terracotta", "baldosa") },
    { until: 1980, palette: mainOnly("asphalt", "baldosa", "baldosa") },
    { until: 10001, palette: styledMotor("baldosa", "baldosa") },
  ],
  australasia: [{ until: 1925, palette: metalled("ashlar", "ashlar") }],
};

/** Undefined before the region industrialises or outside its cities. */
export function industrialStreets(s: WorldSetting): StreetPalette | undefined {
  if (!industrialized(s) || (s.settlement !== "city" && s.settlement !== "port"))
    return;
  const id = modernity(s).id;
  // Lusophone cities (Portugal, Brazil) laid black-and-white limestone calcada plazas.
  const lusophone =
    (id === "western-europe" && s.lon >= -10 && s.lon <= -6 && s.lat >= 36.8 && s.lat <= 42.2) ||
    (id === "latin-america" && s.lon >= -54 && s.lon <= -34 && s.lat >= -30 && s.lat <= 5);
  if (lusophone && s.year >= 1880)
    return s.year < 1935 ? settsAndFlags("sett", "calcada", "baldosa") : styledMotor("calcada", "baldosa");
  // Southern Europe (Iberia, Italy, Greece) prefers warm limestone baldosa plazas.
  if (id === "western-europe" && s.lat < 44 && s.year >= 1900)
    return s.year < 1955 ? settsAndFlags("sett", "baldosa", "baldosa") : styledMotor("baldosa", "baldosa");
  const own = stages[id];
  if (own) return own.find((stage) => s.year < stage.until)?.palette ?? motorCity;
  // Elsewhere the main roads were metalled first and the rest caught up late.
  if (s.year < 1930) return metalled("slab", "baldosa");
  return s.year < 1975 ? mainOnly(s.year < 1950 ? "macadam" : "asphalt", "baldosa", "baldosa") : motorCity;
}
