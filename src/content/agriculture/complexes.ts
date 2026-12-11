import type { WorldSetting } from "../geography/types";
import type { FarmSystem } from "./types";

export type FarmComplexId =
  | "tithe-barn"
  | "fattoria"
  | "noria-granary"
  | "rice-kura"
  | "andean-qullqa"
  | "dairy-barn"
  | "ranch-windpump"
  | "glasshouse"
  | "grain-bins"
  | "hydroponic";

export type FarmYardProp = {
  prop: string;
  label: string;
  inventory?: Record<string, number>;
};

export type FarmComplexSpec = {
  id: FarmComplexId;
  frames: readonly string[];
  label: string;
  description: string;
  /** Farmyard surface right in front of the main door. */
  apron: "dirt" | "gravel";
  /** Prefer keeping stock right beside this complex when the region keeps it. */
  livestock: boolean;
  /** Curated outdoor yard props (selected against culture/era availability). */
  props: readonly FarmYardProp[];
};

export const FARM_COMPLEXES: Record<FarmComplexId, FarmComplexSpec> = {
  "tithe-barn": {
    id: "tithe-barn",
    frames: ["worksite-farm-tithe-barn-0", "worksite-farm-tithe-barn-1"],
    label: "Tithe barn and dovecote",
    description:
      "A broad timber-framed barn with a high pitched roof and a round stone dovecote for storing the harvest and sheltering stock.",
    apron: "dirt",
    livestock: true,
    props: [
      { prop: "hayRick", label: "Hay rick" },
      { prop: "grainSacks", label: "Threshed grain sacks", inventory: { grain: 10 } },
      { prop: "farmCart", label: "Harvest cart" },
      { prop: "trough", label: "Watering trough", inventory: { water: 4 } },
      { prop: "beehive", label: "Straw skep" },
      { prop: "chickenCoop", label: "Hen coop" },
    ],
  },
  fattoria: {
    id: "fattoria",
    frames: ["worksite-farm-fattoria-0", "worksite-farm-fattoria-1"],
    label: "Estate fattoria and oil press",
    description:
      "A stone-walled country estate with arched storage bays, oil and wine cellars, and tiled roofs above the groves.",
    apron: "dirt",
    livestock: true,
    props: [
      { prop: "barrel", label: "Olive and wine casks" },
      { prop: "grainSacks", label: "Harvest sacks", inventory: { grain: 8 } },
      { prop: "trough", label: "Stone water trough", inventory: { water: 4 } },
      { prop: "farmCart", label: "Estate cart" },
      { prop: "flowerTub", label: "Terracotta planter" },
    ],
  },
  "noria-granary": {
    id: "noria-granary",
    frames: ["worksite-farm-noria-granary-0"],
    label: "Irrigation noria and granary court",
    description:
      "A mudbrick granary with a walkable drying roof, beehive grain silos, and a timber waterwheel lifting water to the fields.",
    apron: "dirt",
    livestock: true,
    props: [
      { prop: "grainSacks", label: "Winnowed grain sacks", inventory: { grain: 10 } },
      { prop: "trough", label: "Watering trough", inventory: { water: 5 } },
      { prop: "pipeHive", label: "Clay beehives" },
      { prop: "hayRick", label: "Chaff and straw stack" },
    ],
  },
  "rice-kura": {
    id: "rice-kura",
    frames: ["worksite-farm-rice-kura-0"],
    label: "Rice granary and hulling yard",
    description:
      "A fireproof plastered kura storehouse with a sweeping tiled roof beside an open timber shed stacked with straw rice bales.",
    apron: "dirt",
    livestock: false,
    props: [
      { prop: "grainSacks", label: "Straw rice bales", inventory: { grain: 12 } },
      { prop: "barrel", label: "Storage casks" },
      { prop: "handcart", label: "Hulling handcart" },
      { prop: "chickenCoop", label: "Duck and hen coop" },
    ],
  },
  "andean-qullqa": {
    id: "andean-qullqa",
    frames: ["worksite-farm-andean-qullqa-0"],
    label: "Terrace storehouse and granaries",
    description:
      "Stepped fieldstone qullqa storehouses under thick thatch beside clay granaries and an irrigation channel for dried tubers and maize.",
    apron: "dirt",
    livestock: true,
    props: [
      { prop: "grainSacks", label: "Woven harvest sacks", inventory: { grain: 10 } },
      { prop: "trough", label: "Stone trough", inventory: { water: 4 } },
      { prop: "woodpile", label: "Stacked brushwood" },
    ],
  },
  "dairy-barn": {
    id: "dairy-barn",
    frames: ["worksite-farm-dairy-barn-0", "worksite-farm-dairy-barn-1"],
    label: "Gambrel dairy barn and silos",
    description:
      "A tall gambrel-roofed hay and dairy barn topped with a louvered cupola and weathervane, flanked by feed silos and a cool milk house.",
    apron: "gravel",
    livestock: true,
    props: [
      { prop: "hayRick", label: "Baled hay stack" },
      { prop: "trough", label: "Cattle watering trough", inventory: { water: 5 } },
      { prop: "barrel", label: "Feed and milk cans" },
      { prop: "farmCart", label: "Hay wagon" },
      { prop: "chickenCoop", label: "Farmyard coop" },
    ],
  },
  "ranch-windpump": {
    id: "ranch-windpump",
    frames: ["worksite-farm-ranch-windpump-0"],
    label: "Prairie ranch barn and windpump",
    description:
      "A weathered cedar shingle barn with a shaded tack veranda beside a steel lattice windpump drawing groundwater for stock.",
    apron: "dirt",
    livestock: true,
    props: [
      { prop: "trough", label: "Stock tank trough", inventory: { water: 6 } },
      { prop: "hayRick", label: "Prairie hay stack" },
      { prop: "farmCart", label: "Ranch wagon" },
      { prop: "barrel", label: "Salt and feed barrel" },
    ],
  },
  glasshouse: {
    id: "glasshouse",
    frames: ["worksite-farm-glasshouse-0"],
    label: "Glasshouse nursery and potting shed",
    description:
      "A brick boiler and potting cottage opening into curved iron-and-glass propagation houses heated for seedlings and market produce.",
    apron: "gravel",
    livestock: false,
    props: [
      { prop: "flowerTub", label: "Potted nursery tubs" },
      { prop: "crateStack", label: "Seedling crates" },
      { prop: "waterButt", label: "Rainwater cistern barrel", inventory: { water: 5 } },
      { prop: "handcart", label: "Garden barrow" },
    ],
  },
  "grain-bins": {
    id: "grain-bins",
    frames: ["worksite-farm-grain-bins-0", "worksite-farm-grain-bins-1"],
    label: "Grain-bin battery and machine shed",
    description:
      "Ribbed galvanized steel grain bins linked by a central elevator leg and augers beside a steel tractor and implement shed.",
    apron: "gravel",
    livestock: false,
    props: [
      { prop: "crateStack", label: "Seed and fertilizer pallets" },
      { prop: "barrel", label: "Fuel and oil drums" },
      { prop: "grainSacks", label: "Bagged seed grain", inventory: { grain: 10 } },
    ],
  },
  hydroponic: {
    id: "hydroponic",
    frames: ["worksite-farm-hydroponic-0"],
    label: "Solar hydroponic greenhouse",
    description:
      "A solar-roofed climate hall paired with LED-lit barrel-vaulted glasshouses and rainwater tanks for year-round controlled growing.",
    apron: "gravel",
    livestock: false,
    props: [
      { prop: "crateStack", label: "Harvest shipping crates" },
      { prop: "flowerTub", label: "Hydroponic starter trays" },
      { prop: "waterButt", label: "Nutrient mixing tank", inventory: { water: 5 } },
    ],
  },
};

export type FarmPick = {
  spec: FarmComplexSpec;
  frame: string;
};

/** Pick distinct, historically grounded farm complexes for a setting and farm system. */
export function farmComplexesFor(
  s: Pick<WorldSetting, "culture" | "lon" | "lat" | "year" | "climate" | "settlement"> & { role?: string },
  system: FarmSystem,
  seedPick: (tag: string) => number,
  maxCount = 2,
): FarmPick[] {
  const { year, culture, lon, lat, climate } = s;
  const role = (s.role ?? "").toLowerCase();
  const inBox = (w: number, south: number, e: number, n: number) =>
    lon >= w && lon <= e && lat >= south && lat <= n;

  const isAmericas = lon >= -168 && lon <= -34;
  const isNorthAmerica = inBox(-130, 24, -52, 60);
  const isPlainsOrAridWest =
    inBox(-118, 25, -95, 52) ||
    inBox(112, -38, 152, -16) ||
    inBox(-70, -45, -55, -24) ||
    inBox(16, -35, 32, -20);
  const isMed =
    inBox(-10, 34, 38, 45) &&
    culture === "european" &&
    (climate === "mediterranean" || lat < 44);
  const isAegeanOrEastMed = inBox(19, 31, 38, 42);
  const isMenaOrSouthAsia =
    culture === "north-african-west-asian" ||
    culture === "south-asian" ||
    inBox(-18, 10, 92, 38);
  const isEastOrSeAsia =
    culture === "east-asian" ||
    culture === "southeast-asian" ||
    inBox(92, -12, 148, 46);
  const isAndesOrMeso =
    culture === "andean" ||
    culture === "mesoamerican" ||
    inBox(-110, -35, -60, 25);
  const isEurope = culture === "european" || inBox(-12, 35, 42, 66);

  const ranked: { id: FarmComplexId; score: number; variant?: number }[] = [];
  const add = (id: FarmComplexId, score: number, variant?: number) => {
    const existing = ranked.find((r) => r.id === id);
    if (existing) {
      if (score > existing.score) {
        existing.score = score;
        if (variant !== undefined) existing.variant = variant;
      }
      return;
    }
    ranked.push({ id, score, variant });
  };

  // --- Modern & Late-20th/21st-century complexes (1955+) ---
  if (year >= 1955) {
    if (year >= 1990) {
      const hydroBoost =
        inBox(2, 49, 10, 54) || // Dutch / Low Countries greenhouse belt
        isEastOrSeAsia ||
        climate === "arid" ||
        climate === "mediterranean"
          ? 92
          : 74;
      add("hydroponic", hydroBoost);
    }
    add("grain-bins", system.geometry === "plantation" || isNorthAmerica || isEurope ? 96 : 84);
    if (year < 2005 && (isNorthAmerica || isEurope || isPlainsOrAridWest)) {
      add("dairy-barn", 78, year >= 1970 ? 1 : 0);
    }
    if (year < 1995 && isPlainsOrAridWest) {
      add("ranch-windpump", 80);
    }
    if (year < 1990 && (isEurope || isNorthAmerica)) {
      add("glasshouse", 72);
    }
  }

  // --- 19th to mid-20th century commercial/industrialising agriculture (1830-1965) ---
  if (year >= 1830 && year < 1965) {
    if (isPlainsOrAridWest && (climate === "arid" || system.crops.some((c) => c.id === "pasture"))) {
      add("ranch-windpump", 94);
    }
    if (isNorthAmerica || isEurope || inBox(110, -46, 179, -15) || inBox(-75, -55, -45, -20)) {
      add("dairy-barn", isNorthAmerica || lat >= 44 ? 95 : 80);
      add("glasshouse", isEurope || inBox(-84, 37, -68, 46) ? 84 : 74);
    }
    if (isMed) {
      add("fattoria", year < 1940 ? 92 : 76, isAegeanOrEastMed ? 1 : 0);
    }
    if (isEastOrSeAsia && year < 1955) {
      add("rice-kura", 92);
    }
    if (isMenaOrSouthAsia && !isMed && year < 1950) {
      add("noria-granary", 90);
    }
    if (isAndesOrMeso && year < 1930) {
      add("andean-qullqa", 88);
    }
  }

  // --- Pre-modern regional complexes (before 1840) ---
  if (year < 1840) {
    if (isMed && year >= -400) {
      add("fattoria", 96, isAegeanOrEastMed ? 1 : 0);
    }
    if (isEurope && year >= 600) {
      add("tithe-barn", isMed ? 76 : 96, lat < 49 ? 1 : 0);
    }
    if (isEastOrSeAsia && year >= 200) {
      add("rice-kura", 96);
    }
    if (isMenaOrSouthAsia && year >= -3000) {
      add("noria-granary", isMed && culture === "european" ? 70 : 95);
    }
    if (isAndesOrMeso && year >= -1000) {
      add("andean-qullqa", 95);
    }
    // Early Colonial Americas (1550-1840): European barns/fattorias alongside indigenous granaries
    if (isAmericas && year >= 1600 && !isAndesOrMeso) {
      add("tithe-barn", 88, 0);
    }
  }

  // Fallback for pre-600 temperate / unprofiled agricultural settings: choose closest earth/timber granary
  if (!ranked.length) {
    if (year >= 1955) add("grain-bins", 70);
    else if (year >= 1840) add("dairy-barn", 70);
    else if (climate === "arid" || climate === "mediterranean") add("noria-granary", 70);
    else if (isEastOrSeAsia) add("rice-kura", 70);
    else if (isAmericas) add("andean-qullqa", 70);
    else add("tithe-barn", 70);
  }

  // --- Player prompt / role affinity ---
  const bump = (id: FarmComplexId, delta: number, variant?: number) => {
    const existing = ranked.find((r) => r.id === id);
    if (existing) {
      existing.score += delta;
      if (variant !== undefined) existing.variant = variant;
    } else if (delta >= 25) {
      ranked.push({ id, score: 80 + delta, variant });
    }
  };
  if (/dairy|milk|cheese|creamery|cow|barn/.test(role) && year >= 1800) bump("dairy-barn", 35);
  if (/ranch|cowboy|vaquero|cattle|prairie|windpump|station hand/.test(role) && year >= 1840)
    bump("ranch-windpump", 40);
  if (/greenhouse|nursery|florist|botan|orchard|market garden|gardener/.test(role)) {
    if (year >= 1990) bump("hydroponic", 40);
    else if (year >= 1820) bump("glasshouse", 40);
  }
  if (/hydropon|vertical farm|agritech|solar/.test(role) && year >= 1985) bump("hydroponic", 45);
  if (/olive|vine|vintner|wine|tuscan|fattoria/.test(role) && year < 1970) bump("fattoria", 35);
  if (/rice|paddy/.test(role) && year < 1970) bump("rice-kura", 35);
  if (/grain|wheat|corn|combine|tractor/.test(role) && year >= 1955) bump("grain-bins", 35);

  ranked.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

  const out: FarmPick[] = [];
  const usedFrames = new Set<string>();
  for (const r of ranked) {
    if (out.length >= maxCount) break;
    const spec = FARM_COMPLEXES[r.id];
    const idx =
      r.variant !== undefined
        ? r.variant % spec.frames.length
        : Math.floor(seedPick(`farm-var-${r.id}-${out.length}`) * spec.frames.length);
    const frame = spec.frames[idx];
    if (usedFrames.has(frame)) continue;
    usedFrames.add(frame);
    out.push({ spec, frame });
  }
  // If only 1 family matched a region (e.g. medieval Yorkshire or Kyoto) and it has 2 visual variants,
  // allow the second variant as the 2nd complex so two neighboring farmyards look distinct!
  if (out.length < maxCount && ranked[0]) {
    const first = FARM_COMPLEXES[ranked[0].id];
    const alt = first.frames.find((f) => !usedFrames.has(f));
    if (alt) out.push({ spec: first, frame: alt });
  }
  return out;
}
