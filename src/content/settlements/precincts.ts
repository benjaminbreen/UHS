/** Precincts: ground set apart in a town and the buildings that stand round
 * it. A court, an arena or a market is walkable ground first; its pieces are
 * ordinary buildings placed on its edges, facing in. Footprints live in
 * `graphics/precincts.json`, which the painter reads too. */
import data from "../graphics/precincts.json" with { type: "json" };
import type { Terrain } from "../../core/types";
import type { WorldSetting } from "../geography/types";
import type { Venue } from "../venues/types";
import { mesoamericanHouseProfile } from "../graphics/regional-houses";
import { buildingModels } from "../graphics/models";
import { industrialized, motorized } from "./modernity";
import { marketComplexFor, type MarketComplexId } from "./markets";

export type PrecinctSiting = {
  position: "square" | "outer" | "wall" | "rise" | "garden";
  entries: readonly ("north" | "south" | "east" | "west")[];
};
export type PrecinctScale = "small" | "medium" | "large";
type Kind = keyof typeof data;

export type PrecinctPiece = {
  frame: string;
  name: string;
  at: readonly [number, number];
  footprint: readonly [number, number];
  /** The venue's own building. */
  main?: boolean;
  /** Optional building claim (e.g. `market-complex-bazaar-qaysariyya`) for interior selection. */
  claim?: string;
  about?: string;
};

export type PrecinctPlan = {
  kind: Kind;
  label: string;
  venue: Venue;
  siting: PrecinctSiting;
  surface: Terrain;
  marketId?: MarketComplexId;
  /** Largest first; the layout takes the first that fits. */
  options: {
    scale: PrecinctScale;
    size: readonly [number, number];
    pieces: PrecinctPiece[];
    /** Market pitches and court markers, in cells from the corner. */
    /** With the row, which is the trade: one to a row, as markets were. */
    stalls: [number, number, number][];
    markers: [number, number][];
  }[];
};

/** The painted colours of an amphitheatre's awnings and pennants, by where it
 * stands: Italy, the Greek east, or the western provinces. Inferred. */
export function amphitheatreLook(s: WorldSetting): number {
  if (s.lon > 19 || s.lat < 33) return 1;
  if (s.lon >= 6 && s.lat >= 36 && s.lat <= 47) return 0;
  return 2;
}

const SCALES: PrecinctScale[] = ["large", "medium", "small"];

/** Which scales a town of this extent may build, largest first. */
function ladder(radius: number): PrecinctScale[] {
  return radius >= 70 ? SCALES : radius >= 45 ? SCALES.slice(1) : ["small"];
}

function kindFor(venue: Venue): Kind | undefined {
  return (Object.keys(data) as Kind[]).find((k) => data[k].venue === venue.id);
}

function frameFor(kind: Kind, key: string, scale: string, s: WorldSetting) {
  if (kind === "ballcourt") {
    // Ballcourts are drawn in the two lowland and highland profiles, three
    // painted looks each, picked by where the town stands.
    const profile = mesoamericanHouseProfile(s) === "maya" ? "maya" : "nahua";
    const look = Math.abs(Math.round(s.lon * 7 + s.lat * 13)) % 3;
    return key === "shrine"
      ? `religious-meso-temple-${profile}-small-${look}`
      : `precinct-ballcourt-${profile}-${look}-${scale}-${key}`;
  }
  return `precinct-amphitheatre-${amphitheatreLook(s)}-${scale}-${key}`;
}

const NAMES: Record<string, string> = {
  north: "Court range",
  south: "Court range",
  shrine: "Court shrine",
  nw: "Court wall",
  ne: "Court wall",
  sw: "Court wall",
  se: "Court wall",
  "south-l": "Arcade",
  "south-r": "Arcade",
  west: "Stands",
  east: "Stands",
  judges: "Judges' house",
};

/** Rows of pitches with aisles between, clear of whatever stands at the head. */
function pitches(w: number, h: number, top: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  const centre = Math.floor(w / 2);
  const startY = top > 0 ? top + 3 : 3;
  const usableH = h - startY;
  const middle = usableH >= 12 ? Math.floor((startY + h) / 2) : -99;
  const stepY = usableH >= 14 ? 5 : 4;
  for (let y = startY, row = 0; y <= h - 2 && out.length < 16; y += stepY, row++) {
    if (Math.abs(y - middle) < 2) continue;
    for (let x = 3; x < w - 3 && out.length < 16; x += 5)
      if (Math.abs(x - centre) >= 3) out.push([x, y, row]);
  }
  return out;
}

/** One plan per precinct this town wants. A big city holds more than one
 * market; the first is its largest. */
export function precinctPlans(
  s: WorldSetting,
  venues: Venue[],
  radius: number,
): PrecinctPlan[] {
  const allowed = ladder(radius);
  const plans: PrecinctPlan[] = [];
  for (const venue of venues) {
    const kind = kindFor(venue);
    if (!kind) continue;
    if (kind === "market" && s.settlement !== "city" && s.settlement !== "port")
      continue;
    if (kind === "market" && motorized(s) && !marketComplexFor(s, 0)) continue;
    const spec = data[kind];
    const judges =
      kind === "market" && s.culture === "mesoamerican" && s.year < 1540;
    const copies =
      kind === "market" && !industrialized(s) && radius >= 110 ? 2 : 1;
    for (let n = 0; n < copies; n++) {
      // Later markets are a step smaller than the first.
      const scales = allowed.slice(Math.min(n, allowed.length - 1));
      const hero =
        kind === "market" && !judges
          ? marketComplexFor(s, n)
          : undefined;
      const heroReady = hero && buildingModels[hero.frame] ? hero : undefined;
      plans.push({
        kind,
        label: heroReady ? heroReady.spec.label : spec.label,
        venue,
        siting: kind === "ballcourt" ? { position: "square", entries: ["east", "west"] } :
          kind === "amphitheatre" ? { position: "outer", entries: ["south"] } :
          { position: industrialized(s) ? "outer" : "square", entries: ["south", "east", "west"] },
        surface: spec.surface as Terrain,
        ...(heroReady ? { marketId: heroReady.spec.id } : {}),
        options: scales.map((scale) => {
          const shape = spec.scales[scale];
          const [w, h] = shape.size as [number, number];
          const pieces: PrecinctPiece[] = shape.pieces.map((p) => ({
            frame: frameFor(kind, p.key, scale, s),
            name: NAMES[p.key] ?? NAMES[p.key.split("-")[0]] ?? spec.label,
            at: p.at as [number, number],
            footprint: p.footprint as [number, number],
            main: "main" in p && p.main,
          }));
          let headDepth = 0;
          // Tlatelolco's market had its judges; the house stands at the head.
          if (judges) {
            pieces.push({
              frame: "meso-telpochcalli-small-0",
              name: NAMES.judges,
              at: [Math.floor((w - 6) / 2), 0],
              footprint: [6, 3],
              main: true,
            });
            headDepth = 3;
          } else if (heroReady) {
            const [fw, fh] = heroReady.spec.footprint;
            if (w >= fw + 2 && h >= fh + 6) {
              pieces.push({
                frame: heroReady.frame,
                name: heroReady.spec.label,
                about: heroReady.spec.description,
                claim: `market-complex-${heroReady.spec.id}`,
                at: [Math.floor((w - fw) / 2), 0],
                footprint: [fw, fh],
                main: true,
              });
              headDepth = fh;
            }
          }
          const mid = Math.floor(
            (shape.pieces.find((p) => p.key === "north")?.footprint[1] ?? 0) +
              (h -
                (shape.pieces.find((p) => p.key === "north")?.footprint[1] ?? 0) -
                (shape.pieces.find((p) => p.key === "south")?.footprint[1] ??
                  0)) /
                2,
          );
          return {
            scale,
            size: [w, h] as const,
            pieces,
            stalls: kind === "market" && !motorized(s) ? pitches(w, h, headDepth) : [],
            markers:
              kind === "ballcourt"
                ? [0.32, 0.5, 0.68].map(
                    (f) => [Math.round(w * f), mid] as [number, number],
                  )
                : [],
          };
        }),
      });
    }
  }
  return plans;
}
