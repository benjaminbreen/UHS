import type { WorldSetting } from "../geography/types";
import { modernity } from "./modernity";

export type MarketComplexId =
  | "macellum"
  | "bazaar-qaysariyya"
  | "guild-hall"
  | "asian-arcade"
  | "south-asian-chowk"
  | "colonial-portales"
  | "african-court"
  | "victorian-hall"
  | "municipal-mercado"
  | "modern-hall";

export type MarketCourtProp = {
  prop: string;
  label: string;
};

export type MarketStationKind = "marketscale" | "marketauction" | "markettea";

export type MarketComplexSpec = {
  id: MarketComplexId;
  frames: readonly string[];
  footprint: readonly [number, number];
  label: string;
  description: string;
  /** Primary interactive [E] station in the main market hall. */
  primaryStation: MarketStationKind;
  /** Secondary interactive [E] station in the adjoining gallery / tea room / weighhouse. */
  secondaryStation?: MarketStationKind;
  /** Curated outdoor market-court props placed along the flanks of the hall entrance. */
  courtProps: readonly MarketCourtProp[];
};

export const MARKET_COMPLEXES: Record<MarketComplexId, MarketComplexSpec> = {
  macellum: {
    id: "macellum",
    frames: ["worksite-market-macellum-0", "worksite-market-macellum-1"],
    footprint: [15, 6],
    label: "Macellum (covered market)",
    description:
      "A colonnaded stone market court with taberna stalls around a central marble tholos fountain where fish, fruit, oil and bread are weighed and sold.",
    primaryStation: "marketscale",
    secondaryStation: "marketauction",
    courtProps: [
      { prop: "beamScale", label: "Public bronze weigh-scales" },
      { prop: "amphoraStack", label: "Stacked oil and wine amphorae" },
      { prop: "handcart", label: "Market handcart" },
      { prop: "bench", label: "Stone market bench" },
    ],
  },
  "bazaar-qaysariyya": {
    id: "bazaar-qaysariyya",
    frames: [
      "worksite-market-bazaar-qaysariyya-0",
      "worksite-market-bazaar-qaysariyya-1",
    ],
    footprint: [16, 6],
    label: "Covered bazaar (qaysariyya)",
    description:
      "A vaulted masonry bazaar crowned with ribbed domes and a glazed iwan gateway, shading rows of spice, carpet and silk merchants under hanging brass lamps.",
    primaryStation: "marketscale",
    secondaryStation: "markettea",
    courtProps: [
      { prop: "beamScale", label: "Muhtasib's assay scales" },
      { prop: "tradeGoods", label: "Bound silk and wool bales" },
      { prop: "zir", label: "Cooling clay water jars" },
      { prop: "trestleTable", label: "Bazaar tea table" },
    ],
  },
  "guild-hall": {
    id: "guild-hall",
    frames: ["worksite-market-guild-hall-0", "worksite-market-guild-hall-1"],
    footprint: [15, 6],
    label: "Covered market hall",
    description:
      "An arcaded market floor open beneath a jettied guild chamber and copper-domed clock cupola, where country produce, cloth and loaves trade under the town's bell.",
    primaryStation: "marketscale",
    secondaryStation: "marketauction",
    courtProps: [
      { prop: "beamScale", label: "Town iron weigh-beam" },
      { prop: "handcart", label: "Produce handcart" },
      { prop: "tradeGoods", label: "Stacked wool and cloth bales" },
      { prop: "bench", label: "Oak market bench" },
    ],
  },
  "asian-arcade": {
    id: "asian-arcade",
    frames: [
      "worksite-market-asian-arcade-0",
      "worksite-market-asian-arcade-1",
    ],
    footprint: [15, 6],
    label: "Covered market arcade",
    description:
      "A two-storey timber merchant gallery under sweeping ceramic eaves, hung with split cloth noren curtains and glowing paper lanterns above tea and silk stalls.",
    primaryStation: "markettea",
    secondaryStation: "marketscale",
    courtProps: [
      { prop: "beamScale", label: "Brass steelyard and weights" },
      { prop: "tradeGoods", label: "Corded tea chests and bales" },
      { prop: "handcart", label: "Merchant handcart" },
      { prop: "flowerTub", label: "Glazed pine planter" },
    ],
  },
  "south-asian-chowk": {
    id: "south-asian-chowk",
    frames: ["worksite-market-south-asian-chowk-0"],
    footprint: [15, 6],
    label: "Chowk bazaar pavilion",
    description:
      "A sandstone and white-marble cusped-arch bazaar shaded by striped cloth awnings and crowned with domed chhatri kiosks above spice, textile and brass stalls.",
    primaryStation: "marketscale",
    secondaryStation: "markettea",
    courtProps: [
      { prop: "beamScale", label: "Brass bazaar scales" },
      { prop: "tradeGoods", label: "Dyed cotton and spice sacks" },
      { prop: "zir", label: "Cooling clay water pots" },
      { prop: "handcart", label: "Market handcart" },
    ],
  },
  "colonial-portales": {
    id: "colonial-portales",
    frames: ["worksite-market-colonial-portales-0"],
    footprint: [15, 6],
    label: "Plaza portales and mercado",
    description:
      "A sun-warmed ochre arcade of round stone arches, wrought-iron upper balconies and barrel-tile eaves hung with colorful bunting above produce and pottery stalls.",
    primaryStation: "marketscale",
    secondaryStation: "marketauction",
    courtProps: [
      { prop: "beamScale", label: "Brass plaza scales" },
      { prop: "amphoraStack", label: "Glazed earthenware jars" },
      { prop: "handcart", label: "Fruit and flower cart" },
      { prop: "flowerTub", label: "Terracotta flower planter" },
    ],
  },
  "african-court": {
    id: "african-court",
    frames: ["worksite-market-african-court-0"],
    footprint: [14, 6],
    label: "Covered market court",
    description:
      "A buttressed earthen market arcade shaded by thick woven-thatch eaves where indigo cloth, salt slabs, kola nuts and calabashes change hands out of the midday sun.",
    primaryStation: "marketscale",
    secondaryStation: "marketauction",
    courtProps: [
      { prop: "tradeGoods", label: "Indigo cloth and salt loads" },
      { prop: "beamScale", label: "Gold-dust and spice weights" },
      { prop: "liddedBasket", label: "Woven market baskets" },
      { prop: "calabash", label: "Market calabashes" },
    ],
  },
  "victorian-hall": {
    id: "victorian-hall",
    frames: [
      "worksite-market-victorian-hall-0",
      "worksite-market-victorian-hall-1",
    ],
    footprint: [16, 6],
    label: "Iron-and-glass market hall",
    description:
      "A soaring cast-iron and glazed barrel-vaulted market pavilion crowned with a gilded clock lunette, filled with wholesale produce, flower and provisions stalls.",
    primaryStation: "marketauction",
    secondaryStation: "marketscale",
    courtProps: [
      { prop: "barrow", label: "Costermonger's produce barrow" },
      { prop: "handcart", label: "Porter's crate cart" },
      { prop: "flowerTub", label: "Market flower tub" },
      { prop: "bench", label: "Cast-iron market bench" },
    ],
  },
  "municipal-mercado": {
    id: "municipal-mercado",
    frames: ["worksite-market-municipal-mercado-0"],
    footprint: [15, 6],
    label: "Municipal market hall",
    description:
      "A bright mid-century covered market hall with glazed sawtooth skylights, tiled Art Deco pilasters and a cantilevered marquee shading fresh food counters.",
    primaryStation: "marketscale",
    secondaryStation: "markettea",
    courtProps: [
      { prop: "barrow", label: "Fresh produce cart" },
      { prop: "pavementBoard", label: "Daily market prices board" },
      { prop: "flowerTub", label: "Market planter urn" },
      { prop: "bench", label: "Market bench" },
    ],
  },
  "modern-hall": {
    id: "modern-hall",
    frames: ["worksite-market-modern-hall-0", "worksite-market-modern-hall-1"],
    footprint: [16, 6],
    label: "Covered food hall and market",
    description:
      "A sunlit glass-and-timber urban market hall topped with a glazed atrium skylight, green roof and solar panels, opening onto fresh food stalls and coffee counters.",
    primaryStation: "markettea",
    secondaryStation: "marketscale",
    courtProps: [
      { prop: "pavementBoard", label: "Market specials chalkboard" },
      { prop: "roundTable", label: "Market coffee table" },
      { prop: "flowerTub", label: "Market herb planter" },
      { prop: "bikeRack", label: "Market bicycle rack" },
    ],
  },
};

export type MarketPick = {
  spec: MarketComplexSpec;
  frame: string;
};

/** Pick the historically grounded covered market complex for a setting and date. */
export function marketComplexFor(
  s: Pick<WorldSetting, "culture" | "lon" | "lat" | "year" | "settlement">,
  variantSeed = 0,
): MarketPick | undefined {
  const { year, culture, lon, lat } = s;
  if (year < -500) return undefined;
  const inBox = (w: number, south: number, e: number, n: number) =>
    lon >= w && lon <= e && lat >= south && lat <= n;

  const mod = modernity(s);
  const isEastOrSeAsia =
    culture === "east-asian" ||
    culture === "southeast-asian" ||
    inBox(92, -12, 148, 46);
  const isJapan = inBox(128, 30, 146, 46);
  const isAfrica =
    culture === "west-central-african" ||
    culture === "east-southern-african" ||
    (inBox(-18, -35, 52, 18) && culture !== "north-african-west-asian");
  const isMena =
    !isAfrica &&
    (culture === "north-african-west-asian" ||
      inBox(-18, 20, 65, 42) ||
      inBox(32, 12, 65, 42));
  const isLevantOrOttoman = inBox(18, 28, 44, 43) || inBox(-18, 26, 34, 37.5);
  const isSouthAsia =
    culture === "south-asian" ||
    inBox(65, 5, 94, 36);
  const isLatinOrIberia =
    mod.id === "latin-america" ||
    inBox(-10, 36, 4, 44) ||
    ((culture === "mesoamerican" || culture === "andean") && year >= 1540);
  const isMedClassical =
    year >= -500 &&
    year <= 520 &&
    (inBox(-10, 30, 40, 48) || (culture === "european" && year <= 480));
  const isGreekEast = lon > 19 || lat < 35;

  const pick = (id: MarketComplexId, variant?: number): MarketPick => {
    const spec = MARKET_COMPLEXES[id];
    const idx =
      variant !== undefined
        ? variant % spec.frames.length
        : Math.abs(Math.floor(variantSeed)) % spec.frames.length;
    return { spec, frame: spec.frames[idx] };
  };

  // Pre-conquest Mesoamerica keeps its open tianguis + judges' house in precincts.ts.
  if (culture === "mesoamerican" && year < 1540) return undefined;

  // Modern contemporary era (1968+)
  if (year >= 1968) {
    if (isEastOrSeAsia || isSouthAsia) return pick("modern-hall", 1);
    if (year < 1985 && (isLatinOrIberia || isMena)) return pick("municipal-mercado", 0);
    return pick("modern-hall", variantSeed % 3 === 2 ? 1 : 0);
  }

  // Mid-century Art Deco / Modernist municipal market era (1925-1967)
  if (year >= 1925) {
    if (isLatinOrIberia || mod.id === "north-america" || year >= 1945) {
      return pick("municipal-mercado", 0);
    }
    if (mod.id === "britain" || mod.id === "western-europe" || mod.id === "eastern-europe") {
      return pick("victorian-hall", mod.id === "britain" ? 1 : 0);
    }
    if (isMena && year < 1940) return pick("bazaar-qaysariyya", isLevantOrOttoman ? 1 : 0);
    if (isEastOrSeAsia && year < 1945) return pick("asian-arcade", isJapan ? 0 : 1);
    return pick("municipal-mercado", 0);
  }

  // Industrial cast-iron & glass market hall era (1835-1924)
  if (year >= 1835) {
    if (
      mod.id === "britain" ||
      mod.id === "western-europe" ||
      mod.id === "eastern-europe" ||
      mod.id === "north-america" ||
      mod.id === "australasia"
    ) {
      const brickUk = mod.id === "britain" || mod.id === "north-america" || mod.id === "australasia";
      return pick("victorian-hall", brickUk ? 1 : 0);
    }
    if (isLatinOrIberia) {
      return year >= 1880 ? pick("victorian-hall", 0) : pick("colonial-portales", 0);
    }
    if (isMena) return pick("bazaar-qaysariyya", isLevantOrOttoman ? 1 : 0);
    if (isSouthAsia) return pick("south-asian-chowk", 0);
    if (isEastOrSeAsia) return pick("asian-arcade", isJapan ? 0 : 1);
    if (isAfrica) return pick("african-court", 0);
    return pick("victorian-hall", 0);
  }

  // Classical antiquity (500 BCE - 520 CE)
  if (isMedClassical) {
    return pick("macellum", isGreekEast ? 1 : 0);
  }

  // Regional historic markets (520 - 1834)
  if (isMena && year >= 650) {
    return pick("bazaar-qaysariyya", isLevantOrOttoman ? 1 : 0);
  }
  if (isSouthAsia && year >= 400) {
    return pick("south-asian-chowk", 0);
  }
  if (isEastOrSeAsia && year >= 400) {
    return pick("asian-arcade", isJapan ? 0 : 1);
  }
  if (isAfrica && year >= 700) {
    return pick("african-court", 0);
  }
  if (isLatinOrIberia && year >= 1520) {
    return pick("colonial-portales", 0);
  }
  if (culture === "european" && year >= 1000) {
    const brickFlemish = inBox(-8, 49, 14, 56) && year >= 1450;
    return pick("guild-hall", brickFlemish ? 1 : 0);
  }
  if (culture === "andean" && year >= 1540) {
    return pick("colonial-portales", 0);
  }

  // Fallback for earlier or outer regions: warm covered market hall / arcade
  if (isEastOrSeAsia) return pick("asian-arcade", 1);
  if (isMena) return pick("macellum", 1);
  return pick("guild-hall", 0);
}
