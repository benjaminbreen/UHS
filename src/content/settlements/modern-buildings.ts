import type { WorldSetting } from "../geography/types";
import type { LandUse } from "./zoning";
import { industrialized, modernity } from "./modernity";
import { buildingModels } from "../graphics/models";

/** Where the brick main-street block was the ordinary commercial building:
 * Britain and the lands built from its and America's pattern books, and the
 * brick cities of northern and central Europe. Elsewhere shops kept their
 * regional forms. */
const BRICK_BLOCKS = new Set([
  "britain",
  "north-america",
  "eastern-europe",
  "australasia",
  "southern-africa",
]);
/** Western Europe built its streets in brick from Flanders north and east;
 * Paris, Lyon and the south built in stone and render. */
const brickBuilt = (s: Pick<WorldSetting, "lon" | "lat">) => {
  const id = modernity(s).id;
  return BRICK_BLOCKS.has(id) || (id === "western-europe" && s.lat >= 50.5);
};

// The International Style office slab spread worldwide within a decade of
// Lever House (1952); a city had its first by about 1960.
const CURTAIN_WALL = 1955;

export function modernCivicBuilding(s: Pick<WorldSetting, "lon" | "lat" | "year">, large = false): string | undefined {
  return s.year >= 1900 && brickBuilt(s)
    ? `modern-civic-hall-${large ? 1 : 0}` : undefined;
}

/** A railway town's station, largest first. A city's terminus of the high
 * railway age stood through later rebuilding unless it was pulled down for a
 * post-war concourse, as Euston (1968) and Roma Termini (1950) were; `roll`
 * says which, and which brick or stone it was built in. */
export function stationBuildings(
  s: Pick<WorldSetting, "lon" | "lat" | "year">,
  radius: number,
  roll: number,
): string[] {
  const look = (n: number) => Math.floor(roll * 7919) % n;
  const town = [`modern-station-town-medium-${look(2)}`, `modern-station-town-small-${look(2)}`];
  const frames =
    s.year >= 1955 && roll < 0.4
      ? ["modern-station-postwar-large-" + look(2), "modern-station-postwar-medium-0", ...town]
      : radius >= 60 && s.year >= 1850
        ? [
            `modern-station-terminus-large-${modernity(s).id === "britain" ? look(2) : 1}`,
            `modern-station-terminus-medium-${modernity(s).id === "britain" ? 1 : look(2)}`,
            ...town,
          ]
        : town;
  return frames.filter((f) => buildingModels[f]);
}

export function modernBuildingSince(frame: string): number | undefined {
  if (frame.startsWith("modern-curtain-tower-")) return CURTAIN_WALL;
  const rule = STYLES.find((r) => frame.startsWith(`modern-${r.style}-`));
  if (rule) return rule.from;
  if (frame.startsWith("modern-ind-gasworks-")) return 1840;
  if (frame.startsWith("modern-ind-freight-")) return 1845;
  if (frame.startsWith("modern-ind-steelworks-")) return 1875;
  if (frame.startsWith("modern-ind-power-small-")) return 1885;
  if (frame.startsWith("modern-ind-grain-")) return 1900;
  if (frame.startsWith("modern-ind-auto-")) return 1915;
  if (frame.startsWith("modern-ind-power-large-")) return 1925;
  if (frame.startsWith("modern-ind-power-medium-")) return 1950;
  if (frame.startsWith("modern-ind-refinery-large-")) return 1945;
  if (frame.startsWith("modern-ind-refinery-")) return 1915;
  if (frame.startsWith("modern-ind-cement-large-")) return 1955;
  if (frame.startsWith("modern-ind-cement-")) return 1920;
  if (frame.startsWith("modern-ind-logistics-")) return 1965;
  if (frame.startsWith("modern-ind-tech-")) return 1995;
  if (frame.startsWith("modern-works-")) return 1880;
  if (frame.startsWith("modern-brickshop-")) return 1860;
  if (frame.startsWith("modern-ginza-")) return 1872;
  if (frame.startsWith("modern-machiya-") || frame.startsWith("modern-nagaya-")) return 1700;
  if (frame.startsWith("modern-civic-hall-")) return 1900;
  return undefined;
}

type StyleRule = {
  style: string;
  uses: readonly LandUse[];
  regions?: readonly string[];
  from: number;
  to?: number;
};

/** Which facade-grammar styles (scripts/art/modern_grammar.py) a block of
 * this use builds, where and when. A style's frames are `modern-<style>-<n>`. */
const STYLES: readonly StyleRule[] = [
  // The rental palaces of the boom rings, Vienna and Berlin to Budapest,
  // Barcelona and Paris; they stood through every later rebuilding.
  {
    style: "immeuble",
    uses: ["tenement", "commercial", "downtown"],
    regions: ["western-europe", "eastern-europe"],
    from: 1850,
  },
  // The belle-epoque avenues of Buenos Aires, Rio and Mexico City were built to Paris's pattern.
  { style: "immeuble", uses: ["downtown"], regions: ["latin-america"], from: 1880 },
  {
    style: "townhouse",
    uses: ["rowhouse"],
    regions: ["britain", "north-america", "australasia", "western-europe"],
    from: 1840,
  },
  // Khrushchev's five storeys from 1957; the same industrial panels built
  // the grands ensembles, the Plattenbau and China's work-unit walk-ups.
  {
    style: "khrushchyovka",
    uses: ["estate"],
    regions: [
      "eastern-europe",
      "western-europe",
      "east-asia",
      "west-asia-north-africa",
    ],
    from: 1957,
  },
  // Meiji and Taisho Tokyo: merchant houses and storehouse-shops on the
  // streets, lane tenements behind, the Ginza's brick rows downtown. The 1923
  // earthquake and the 1945 fires ended most of them.
  { style: "machiya", uses: ["downtown", "commercial", "rowhouse", "tenement"], regions: ["japan"], from: 1600, to: 1945 },
  { style: "nagaya", uses: ["tenement", "rowhouse"], regions: ["japan"], from: 1600, to: 1945 },
  { style: "ginza", uses: ["downtown"], regions: ["japan"], from: 1872, to: 1945 },
  { style: "glass", uses: ["downtown"], from: 1995 },
  { style: "glass", uses: ["estate"], regions: ["east-asia", "southeast-asia"], from: 1995 },
];

// Asked once per block by the planner; the model list does not change.
const styleFrames = new Map<string, string[]>();
const framesOf = (style: string) => {
  let frames = styleFrames.get(style);
  if (!frames) {
    const pattern = new RegExp(`^modern-${style}-\\d+$`);
    frames = Object.keys(buildingModels).filter((f) => pattern.test(f));
    styleFrames.set(style, frames);
  }
  return frames;
};

/** Era- and region-appropriate industrial complexes, largest and most
 * characteristic first so big industrial superblocks draw landmark plants
 * while smaller lots draw compact depots, brick works and sawtooth sheds. */
function industrialBuildings(
  s: Pick<WorldSetting, "lon" | "lat" | "year">,
  region: string,
): string[] {
  const arid = region === "west-asia-north-africa" || region === "south-asia";
  const soviet = region === "eastern-europe" || region === "east-asia";
  const grainBelt = region === "north-america" || region === "eastern-europe";
  const plants: string[] = [];
  if (s.year >= 1995) {
    plants.push(
      "modern-ind-tech-large-0",
      "modern-ind-logistics-large-0",
      ...(arid ? ["modern-ind-refinery-large-0"] : []),
      ...(grainBelt ? ["modern-ind-grain-large-0"] : []),
      "modern-ind-power-large-0",
      "modern-ind-cement-large-0",
      "modern-ind-refinery-large-0",
      "modern-ind-tech-medium-0",
      "modern-ind-logistics-small-0",
      arid ? "modern-ind-refinery-medium-0" : "modern-ind-refinery-medium-1",
      "modern-ind-power-medium-0",
      "modern-ind-cement-medium-0",
      ...(grainBelt ? ["modern-ind-grain-medium-0"] : []),
      "modern-ind-auto-medium-0",
      "modern-ind-refinery-small-0",
    );
  } else if (s.year >= 1970) {
    plants.push(
      "modern-ind-logistics-large-0",
      ...(grainBelt ? ["modern-ind-grain-large-0", "modern-ind-auto-large-0"] : []),
      ...(arid ? ["modern-ind-refinery-large-0", "modern-ind-cement-large-0"] : []),
      ...(soviet ? ["modern-ind-power-medium-0", "modern-ind-steelworks-large-0", "modern-ind-cement-large-0"] : []),
      "modern-ind-power-large-0",
      "modern-ind-auto-large-0",
      "modern-ind-refinery-large-0",
      "modern-ind-steelworks-large-0",
      "modern-ind-cement-large-0",
      "modern-ind-logistics-small-0",
      "modern-ind-auto-medium-0",
      "modern-ind-grain-medium-0",
      arid ? "modern-ind-refinery-medium-0" : "modern-ind-refinery-medium-1",
      "modern-ind-steelworks-medium-0",
      "modern-ind-cement-medium-0",
      "modern-ind-power-medium-0",
      "modern-ind-refinery-small-0",
    );
  } else if (s.year >= 1945) {
    if (soviet) {
      plants.push(
        "modern-ind-power-medium-0",
        "modern-ind-steelworks-large-0",
        "modern-ind-cement-large-0",
        "modern-ind-grain-large-0",
        "modern-ind-auto-large-0",
        "modern-ind-refinery-large-0",
        "modern-ind-power-large-0",
      );
    } else if (arid) {
      plants.push(
        "modern-ind-refinery-large-0",
        "modern-ind-refinery-medium-0",
        "modern-ind-cement-large-0",
        "modern-ind-power-medium-0",
        "modern-ind-auto-medium-0",
        "modern-ind-power-large-0",
      );
    } else if (region === "north-america") {
      plants.push(
        "modern-ind-auto-large-0",
        "modern-ind-grain-large-0",
        "modern-ind-power-large-0",
        "modern-ind-refinery-large-0",
        "modern-ind-steelworks-large-0",
        "modern-ind-cement-large-0",
      );
    } else {
      plants.push(
        "modern-ind-power-large-0",
        "modern-ind-auto-large-0",
        "modern-ind-refinery-large-0",
        "modern-ind-steelworks-large-0",
        "modern-ind-cement-large-0",
        "modern-ind-gasworks-large-0",
      );
    }
    plants.push(
      "modern-ind-auto-medium-0",
      ...(grainBelt ? ["modern-ind-grain-medium-0"] : []),
      arid ? "modern-ind-refinery-medium-0" : "modern-ind-refinery-medium-1",
      "modern-ind-steelworks-medium-0",
      "modern-ind-cement-medium-0",
      "modern-ind-power-medium-0",
      "modern-ind-freight-medium-0",
      "modern-ind-gasworks-medium-0",
      ...(s.year >= 1965 ? ["modern-ind-logistics-small-0"] : []),
      "modern-ind-refinery-small-0",
      "modern-ind-power-small-0",
      "modern-ind-freight-small-0",
      "modern-ind-gasworks-small-0",
    );
  } else if (s.year >= 1915) {
    plants.push(
      ...(grainBelt ? ["modern-ind-grain-large-0", "modern-ind-auto-large-0"] : ["modern-ind-auto-large-0"]),
      "modern-ind-power-large-0",
      "modern-ind-steelworks-large-0",
      "modern-ind-gasworks-large-0",
      "modern-ind-auto-medium-0",
      "modern-ind-grain-medium-0",
      "modern-ind-freight-medium-0",
      arid ? "modern-ind-refinery-medium-0" : "modern-ind-refinery-medium-1",
      "modern-ind-steelworks-medium-0",
      ...(s.year >= 1920 ? ["modern-ind-cement-medium-0"] : []),
      "modern-ind-gasworks-medium-0",
      "modern-ind-freight-small-0",
      "modern-ind-power-small-0",
      "modern-ind-refinery-small-0",
      "modern-ind-gasworks-small-0",
    );
  } else {
    plants.push(
      "modern-ind-gasworks-large-0",
      ...(s.year >= 1875 ? ["modern-ind-steelworks-large-0", "modern-ind-steelworks-medium-0"] : []),
      ...(s.year >= 1845 ? ["modern-ind-freight-medium-0"] : []),
      ...(s.year >= 1900 && grainBelt ? ["modern-ind-grain-medium-0"] : []),
      "modern-ind-gasworks-medium-0",
      ...(s.year >= 1885 ? ["modern-ind-power-small-0"] : []),
      ...(s.year >= 1845 ? ["modern-ind-freight-small-0"] : []),
      "modern-ind-gasworks-small-0",
    );
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (const f of [
    ...plants,
    ...(s.year >= 1880 ? ["modern-works-0", "modern-works-1", "modern-works-2"] : []),
    "modern-sawtooth-shed-0",
    "modern-sawtooth-shed-1",
  ]) {
    if (!seen.has(f) && buildingModels[f]) {
      seen.add(f);
      out.push(f);
    }
  }
  return out;
}

/** The oblique modern buildings a block of this land use builds with, by
 * date and region. Where there are any, they replace the flat-front kit. */
export function modernBuildings(
  s: Pick<WorldSetting, "lon" | "lat" | "year">,
  use: LandUse,
): string[] {
  if (!industrialized(s)) return [];
  const region = modernity(s).id;
  const styled = STYLES.filter(
    (r) =>
      r.uses.includes(use) &&
      s.year >= r.from &&
      s.year < (r.to ?? Infinity) &&
      (!r.regions || r.regions.includes(region)),
  ).flatMap((r) => framesOf(r.style));
  const blocks = brickBuilt(s) ? framesOf("brickshop") : [];
  const towers =
    s.year >= CURTAIN_WALL
      ? ["modern-curtain-tower-0", "modern-curtain-tower-1", "modern-curtain-tower-2"]
      : [];
  switch (use) {
    case "downtown":
      return [...styled, ...(towers.length ? [...towers, ...blocks.slice(1)] : blocks)];
    case "commercial":
      return [...styled, ...blocks];
    case "industrial":
      return industrialBuildings(s, region);
    case "estate":
      return styled.length ? styled : towers.slice(0, 1);
    default:
      return styled;
  }
}
