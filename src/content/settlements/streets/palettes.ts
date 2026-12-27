import type { WorldSetting } from "../../geography/types";
import { streetMaterial, type StreetMaterial } from "./index";
import { newYorkStreets } from "./north-america";
import { pavingReach, type PavingReach } from "./reach";
import { industrialStreets } from "./industrial";
export type StreetSurface = StreetMaterial | "earth";
export type StreetRole = "main" | "local" | "lane" | "square" | "footway";
type Mix = readonly StreetSurface[];
export type StreetPalette = Record<StreetRole, Mix>;

/** Repeated entries are relative art weights, not measured historical shares.
 * Kits describe street function; regional files only override a kit where useful.
 */
const stoneTown = (stone: StreetMaterial): StreetPalette => ({
  main: [stone],
  // Side streets in the main street's stone, never a third stone.
  local: [stone],
  lane: ["earth", "earth", "cobble"],
  // A basalt street's raised walks were limestone or beaten earth behind
  // kerbs, never more basalt: Pompeii's crepidines. Its forum was dressed
  // limestone or travertine too, so the square is never the carriageway's stone.
  square: stone === "basalt" ? ["slab"] : ["slab", "slab", stone],
  footway: stone === "basalt" ? ["slab"] : ["slab", stone],
});
const kits = Object.fromEntries(
  (["basalt", "cobble", "slab", "brick", "sett"] as const).map((m) => [
    m,
    stoneTown(m),
  ]),
) as Record<StreetMaterial, StreetPalette>;

const timberTown: StreetPalette = {
  main: ["plank"],
  local: ["plank"],
  lane: ["earth", "plank"],
  square: ["earth", "plank"],
  footway: ["plank"],
};
const premodern = (stone: StreetMaterial, reach: PavingReach): StreetPalette =>
  stone === "plank" && reach !== "none"
    ? timberTown
    : reach === "streets"
    ? stoneTown(stone)
    : {
        main: reach === "main" ? [stone] : ["earth"],
        local: reach === "main" ? ["earth", "earth", stone] : ["earth"],
        lane: ["earth"],
        square: reach === "none" ? ["earth"] : ["slab", "slab", stone],
        footway: ["earth"],
      };

export function streetPalette(setting: WorldSetting): StreetPalette {
  const p = newYorkStreets;
  const [w, s, e, n] = p.bounds;
  if (
    setting.year >= p.from &&
    setting.year < p.to &&
    setting.lon >= w &&
    setting.lon <= e &&
    setting.lat >= s &&
    setting.lat <= n
  )
    return p.palette;
  const industrial = industrialStreets(setting);
  if (industrial) return industrial;
  if (setting.streetRevision)
    return premodern(streetMaterial(setting), pavingReach(setting));
  return kits[streetMaterial(setting)];
}

/** Choose once per route/frontage, never per tile. Caller supplies a stable draw. */
export function chooseStreetSurface(
  palette: StreetPalette,
  role: StreetRole,
  draw: number,
): StreetSurface {
  const mix = palette[role];
  return mix[
    Math.min(mix.length - 1, Math.max(0, Math.floor(draw * mix.length)))
  ];
}

/** Inside a kept old core: the souk street flagged, the lanes behind it
 * beaten earth where they always were, whatever the new town round it laid. */
export function oldCorePalette(setting: WorldSetting): { street: StreetSurface; lane: StreetSurface } {
  return {
    street: "slab",
    lane: setting.culture === "north-african-west-asian" ? "earth" : "slab",
  };
}

/** The humbler stone a town lays where its dressed paving gives out: setts
 * or brick on odd ground by the streets. None where nothing is dressed stone. */
export function infillStone(palette: StreetPalette): StreetMaterial | undefined {
  const dressed = [...palette.footway, ...palette.square].find((m) => m !== "earth" && m !== "plank");
  if (!dressed) return undefined;
  if (palette.main.includes("brick")) return "brick";
  // A basalt street's slab walk ends at its kerb, on beaten earth: a third stone reads as patches.
  if (palette.main.includes("asphalt") || palette.main.includes("concrete") || palette.main.includes("basalt")) return undefined;
  return "cobble";
}
