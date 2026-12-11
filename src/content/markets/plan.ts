import { setOutRows, type RoomRow } from "../../world/room-rows";
import { random, rngOf } from "../../core/random";
import type { Fair, FairArea, FairFind, FairPost } from "../fairs/types";
import type { WorldSetting } from "../geography/types";
import { marketComplexFor, type MarketComplexId } from "../settlements/markets";
import {
  BLACK_GROUND,
  BRONZE_WOOD,
  CINNABAR,
  CRIMSON,
  EGYPTIAN_BLUE,
  GOLD_LEAF,
  gothicHall,
  INDIGO,
  islamicPalace,
  MADDER,
  MALACHITE,
  OCHRE,
  OLD_GOLD,
  PLASTER,
  RED_OCHRE,
  romanHouse,
  ROYAL_BLUE,
  SANDSTONE,
  shoinPalace,
  TEZONTLE,
  TILE_BLUE,
  TILE_GREEN,
  TURKEY_RED,
  WALNUT,
  WELD,
  WHITE_PAINT,
  WOAD,
  type PalaceStyle,
} from "../palaces/styles";
import {
  africanFinds,
  asianFinds,
  bazaarFinds,
  chowkFinds,
  guildFinds,
  macellumFinds,
  modernMarketFinds,
  portalesFinds,
  victorianFinds,
} from "./finds";

type MarketRoom = Omit<FairArea, "at" | "kind" | "basis"> & {
  kind: "room" | "yard" | "garden";
  wide: number;
  deep?: number;
  hold?: "s";
  basis?: FairArea["basis"];
};
type Slot = RoomRow<MarketRoom>["slots"][number];

const pick = <T,>(rng: () => number, list: readonly T[]) => list[Math.floor(rng() * list.length)];

function setOutMarket(rows: RoomRow<MarketRoom>[]): FairArea[] {
  const out: FairArea[] = [];
  setOutRows(rows, 70, ({ wide, deep, hold, kind, ...rest }, x, y, w, d) =>
    out.push({
      basis: "inferred",
      floor: "tile",
      ...rest,
      kind: kind === "room" ? "gallery" : "court",
      rustic: kind === "yard" || undefined,
      at: [x, y, w, d],
    }),
  );
  return out;
}

// Regional market architectural palettes built on the shared PalaceStyle renderer.
const chowkStyle: PalaceStyle = {
  ...islamicPalace,
  wall: SANDSTONE,
  trim: WHITE_PAINT,
  stone: TEZONTLE,
  cloth: TURKEY_RED,
  field: OLD_GOLD,
  floor: "flags",
  bays: ["arch", "lattice", "arch", "bands"],
};

const portalesStyle: PalaceStyle = {
  ...islamicPalace,
  wall: PLASTER,
  trim: RED_OCHRE,
  frame: WALNUT,
  stone: TILE_BLUE,
  cloth: CINNABAR,
  field: OCHRE,
  floor: "flags",
  bays: ["arch", "bands", "arch", "lattice"],
};

const africanStyle: PalaceStyle = {
  ...islamicPalace,
  wall: SANDSTONE,
  trim: BRONZE_WOOD,
  frame: WALNUT,
  stone: RED_OCHRE,
  cloth: INDIGO,
  field: OCHRE,
  floor: "earth",
  bays: ["arch", "bands", "bare", "arch"],
};

/** 1. Vaulted Islamic Grand Bazaar & Caravanserai (qaysariyya / khan): 9–10 interconnected zones. */
function bazaarPlan(rng: () => number): FairArea[] {
  const flip = rng() < 0.5;
  const cloth = pick(rng, [TURKEY_RED, ROYAL_BLUE, TILE_GREEN, OLD_GOLD]);
  const mainW = 36 + 4 * Math.floor(rng() * 3);
  const crowd = ["bz-shopper", "bz-shopper", "bz-spice", "bz-silk", "bz-caravan"];
  const row = (slots: Slot[]) => (flip ? [...slots].reverse() : slots);
  const rm = (
    id: string,
    name: string,
    wide: number,
    palace: Partial<PalaceStyle>,
    stands: FairArea["stands"],
    people: readonly string[],
    note: string,
    more: Partial<MarketRoom> = {},
  ): MarketRoom => ({ kind: "room", id, name, wide, palace, stands, people, note, ...more });

  const guildAlley: Slot = {
    wide: 20,
    stack: [
      rm(
        "coppersmiths",
        "Coppersmiths' Lane",
        20,
        { room: "arcade", floor: "flags", bays: ["arch", "bands"], cloth: OLD_GOLD },
        { tags: ["copper"], n: 2 },
        ["bz-copper", "bz-copper", "bz-shopper"],
        "A ringing vaulted lane where smiths tin red-copper ewers, trays and lamps beneath pierced brick skylights.",
        { deep: 13, exhibits: ["bz-copper-ewers"] },
      ),
      rm(
        "goldsmiths",
        "Goldsmiths' Vault",
        20,
        { room: "arcade", floor: "carpet", bays: ["arch", "lattice"], cloth: ROYAL_BLUE },
        { tags: ["goldsmith"], n: 2 },
        ["bz-inspector", "bz-silk", "bz-shopper"],
        "A lockable vaulted bay hung with brass oil lamps where jewellers, astrolabe makers and moneychangers trade behind iron grilles.",
        { deep: 13, exhibits: ["bz-gold-vitrine"] },
      ),
    ],
  };

  const coffeeWing = rm(
    "qahwakhaneh",
    "Bazaar Coffeehouse (Qahwakhaneh)",
    22,
    { room: "teahouse", floor: "carpet", cloth: TURKEY_RED, bays: ["arch", "lattice", "arch"] },
    { tags: ["tea"], n: 1 },
    ["bz-coffee", "bz-coffee", "bz-carpet", "bz-shopper", "bz-shopper"],
    "Cushioned carpets and low cedar tables warmed by a glowing sand brazier where silk merchants settle deals over cardamom coffee.",
    { exhibits: ["bz-coffee-brazier"] },
  );

  const spiceSpine = rm(
    "spice-spine",
    "Spice and Saffron Portal",
    mainW,
    { room: "bazaar", floor: "flags", cloth, bays: ["arch", "bands", "arch", "lattice"] },
    { tags: ["spices"], n: 4 },
    [...crowd, "bz-spice", "bz-butcher"],
    "The grand tiled entrance spine of the bazaar: shafts of skylight fall onto pyramids of saffron, cardamom, sumac and glazed rosewater jars.",
    { gate: "s", exhibits: ["bz-saffron-pyramids", "bz-rosewater-jars"] },
  );

  const weighhouse = rm(
    "weighhouse",
    "Muhtasib's Weighhouse",
    20,
    { room: "weighhouse", floor: "flags", bays: ["arch", "bands"] },
    { tags: ["spices"], n: 1 },
    ["bz-inspector", "bz-spice", "bz-shopper"],
    "The market inspector's vaulted chamber housing stamped mithqal weights and brass assay scales to settle every parcel honestly.",
    { exhibits: ["bz-assay-scales"] },
  );

  const perfumers = rm(
    "perfumers",
    "Perfumers' and Apothecary Alcove",
    20,
    { room: "arcade", floor: "flags", cloth: TILE_GREEN, bays: ["arch", "lattice"] },
    { tags: ["pottery"], n: 2 },
    ["bz-spice", "bz-shopper", "bz-shopper"],
    "Shelves of cobalt flasks holding rosewater, ambergris, musk oil and dried mountain herbs tucked beside the bazaar portal.",
    { exhibits: ["bz-rosewater-jars"] },
  );

  const chaharsu = rm(
    "chaharsu",
    "Domed Chaharsu Crossroads",
    mainW,
    { room: "atrium", floor: "flags", cloth, bays: ["arch", "lattice", "arch"] },
    { tags: ["spices", "carpets"], n: 2 },
    [...crowd, "bz-inspector", "bz-shopper"],
    "The soaring domed intersection at the heart of the bazaar, cooled by a central marble pool where all four vaulted trade avenues meet.",
  );

  const carpetHall = rm(
    "carpet-hall",
    "Carpet and Kilim Gallery",
    22,
    { room: "bazaar", floor: "carpet", cloth: TURKEY_RED, bays: ["arch", "bands", "arch"] },
    { tags: ["carpets"], n: 3 },
    ["bz-carpet", "bz-carpet", "bz-shopper"],
    "Tall brick arches draped in crimson, indigo and saffron medallion carpets from Kerman, Tabriz and Shiraz.",
    { exhibits: ["bz-kerman-carpet"] },
  );

  const silkHall = rm(
    "qaysariyya",
    "Silk Qaysariyya Hall",
    mainW,
    { room: "bazaar", floor: "carpet", cloth: ROYAL_BLUE, bays: ["arch", "lattice", "arch", "bands"] },
    { tags: ["silk"], n: 4 },
    ["bz-silk", "bz-silk", "bz-carpet", "bz-shopper", "bz-shopper"],
    "The royal covered cloth gallery: thick masonry vaults lined with brocade, raw Caspian silk and gold-threaded velvet.",
    { exhibits: ["bz-silk-bolts", "bz-kerman-carpet"] },
  );

  const brokerage = rm(
    "brokerage",
    "Silk Brokerage and Exchange",
    22,
    { room: "exchange", floor: "flags", cloth: OLD_GOLD, bays: ["arch", "bands"] },
    { tags: ["silk"], n: 1 },
    ["bz-silk", "bz-caravan", "bz-inspector"],
    "Merchants from Tabriz, Aleppo and Hormuz inspect silk swatches and call wholesale bale lots before the caravan departs.",
    { exhibits: ["bz-silk-auction"] },
  );

  const khan = rm(
    "caravanserai",
    "Caravanserai Courtyard (Khan)",
    mainW + 14,
    { room: "atrium", floor: "flags", cloth: TURKEY_RED, bays: ["arch", "bands", "arch", "lattice"] },
    { tags: ["spices", "carpets"], n: 3 },
    ["bz-caravan", "bz-caravan", "bz-silk", "bz-shopper", "bz-shopper"],
    "A wide stone caravanserai court ringed by brick arcades and a cooling marble water tank where incoming mule trains unload silk and spice bales.",
  );

  return setOutMarket([
    { deep: 20, slots: row([weighhouse, spiceSpine, perfumers]) },
    { deep: 26, slots: row([guildAlley, chaharsu, coffeeWing]) },
    { deep: 22, slots: row([carpetHall, silkHall, brokerage]) },
    { deep: 24, slots: [khan] },
  ]);
}

/** 2. Roman Classical Macellum: colonnaded tabernae, marble tholos pool, peristyle court (8 zones). */
function macellumPlan(rng: () => number): FairArea[] {
  const flip = rng() < 0.5;
  const field = pick(rng, [OCHRE, EGYPTIAN_BLUE, BLACK_GROUND]);
  const mainW = 36 + 4 * Math.floor(rng() * 3);
  const crowd = ["mc-shopper", "mc-shopper", "mc-fish", "mc-oil", "mc-cloth"];
  const row = (slots: Slot[]) => (flip ? [...slots].reverse() : slots);
  const rm = (
    id: string,
    name: string,
    wide: number,
    palace: Partial<PalaceStyle>,
    stands: FairArea["stands"],
    people: readonly string[],
    note: string,
    more: Partial<MarketRoom> = {},
  ): MarketRoom => ({ kind: "room", id, name, wide, palace, stands, people, note, ...more });

  return setOutMarket([
    {
      deep: 19,
      slots: row([
        rm("aedile-office", "Aedile's Bronze Weights Office", 20, { room: "weighhouse", floor: "signinum", field: BLACK_GROUND, bays: ["fresco", "niche"] }, { tags: ["produce"], n: 1 }, ["mc-aedile", "mc-shopper"], "A stone-benched clerk's chamber holding the civic bronze librae and measure cylinders.", { exhibits: ["mc-bronze-scales"] }),
        rm("portico-entry", "South Tabernae Colonnade", mainW, { room: "bazaar", floor: "mosaic", field, bays: ["fresco", "fresco-alt", "fresco"] }, { tags: ["produce", "bakery"], n: 4 }, crowd, "The shaded marble entrance arcade of the macellum, scented with warm sesame loaves, olives and sweet figs.", { gate: "s", exhibits: ["mc-olive-sacks"] }),
        rm("thermopolium", "Thermopolium Counter", 20, { room: "teahouse", floor: "signinum", field: CINNABAR, bays: ["fresco-alt", "niche"] }, { tags: ["bakery"], n: 1 }, ["mc-oil", "mc-shopper", "mc-shopper"], "A marble-topped wine and hot-food bar serving honeyed mulsum and spiced lentils straight from sunk clay dolia.", { exhibits: ["mc-spiced-wine"] }),
      ]),
    },
    {
      deep: 26,
      slots: row([
        rm("fish-portico", "Fishmongers' and Garum Portico", 22, { room: "arcade", floor: "mosaic", field: EGYPTIAN_BLUE, bays: ["fresco", "fresco-alt"] }, { tags: ["fish"], n: 3 }, ["mc-fish", "mc-fish", "mc-butcher", "mc-shopper"], "Cool marble slabs laid with red mullet, sea bream, oysters and stoppered amphorae of aged garum.", { exhibits: ["mc-garum-jars"] }),
        rm("tholos-court", "Marble Tholos Fountain Court", mainW, { room: "atrium", floor: "mosaic", field, bays: ["fresco", "garden", "fresco-alt"] }, { tags: ["fish", "produce"], n: 2 }, [...crowd, "mc-aedile"], "Open to the Mediterranean sky above a sparkling round marble fountain basin where shoppers pause in the colonnade's shade."),
        rm("cloth-portico", "Tyrian Cloth and Glassware Gallery", 22, { room: "arcade", floor: "mosaic", field: OCHRE, bays: ["fresco-alt", "fresco"] }, { tags: ["silk", "pottery"], n: 3 }, ["mc-cloth", "mc-cloth", "mc-shopper"], "Dry tabernae displaying madder-dyed woollen togas, Alexandrian linen and translucent blown glassware.", { exhibits: ["mc-purple-cloth", "mc-glassware"] }),
      ]),
    },
    {
      deep: 24,
      slots: row([
        rm("amphora-exchange", "Wholesale Oil and Wine Exchange", 24, { room: "exchange", floor: "signinum", field: BLACK_GROUND, bays: ["scrolls", "fresco"] }, { tags: ["produce"], n: 2 }, ["mc-oil", "mc-aedile", "mc-shopper"], "Stewards and wine brokers inspect estate stamps and bid on whole amphora consignments from Campania and Baetica.", { exhibits: ["mc-wine-rostrum"] }),
        rm("peristyle-market", "North Peristyle Produce Court", mainW + 10, { room: "peristyle", floor: "signinum", field, bays: ["garden", "fresco", "garden"] }, { tags: ["produce", "flowers"], n: 2 }, crowd, "A sunlit columned garden court inside the north portico lined with fruit baskets, cut garlands and laurel tubs."),
      ]),
    },
  ]);
}

/** 3. Medieval Timber & Flemish Guild Market Hall: 8 zones across shambles, cloth hall & guild chambers. */
function guildHallPlan(rng: () => number): FairArea[] {
  const flip = rng() < 0.5;
  const cloth = pick(rng, [CRIMSON, WOAD, MADDER, WELD]);
  const mainW = 36 + 4 * Math.floor(rng() * 3);
  const crowd = ["gh-shopper", "gh-shopper", "gh-butcher", "gh-draper", "gh-spicer"];
  const row = (slots: Slot[]) => (flip ? [...slots].reverse() : slots);
  const rm = (
    id: string,
    name: string,
    wide: number,
    palace: Partial<PalaceStyle>,
    stands: FairArea["stands"],
    people: readonly string[],
    note: string,
    more: Partial<MarketRoom> = {},
  ): MarketRoom => ({ kind: "room", id, name, wide, palace, stands, people, note, ...more });

  const sideVaults: Slot = {
    wide: 20,
    stack: [
      rm("fish-vault", "Butchers' and Salt-Fish Vault", 20, { room: "arcade", floor: "flags", bays: ["bare", "shelf"] }, { tags: ["fish"], n: 2 }, ["gh-butcher", "gh-butcher", "gh-shopper", "gh-weighmaster"], "Cool flagstones stacked with oak chopping blocks, mutton hooks and hooped casks of salted herring.", { deep: 13, exhibits: ["gh-herring-barrels"] }),
      rm("spicery-alley", "Spicers' and Apothecary Bay", 20, { room: "arcade", floor: "flags", cloth: WELD, bays: ["shelf", "hanging"] }, { tags: ["spices"], n: 2 }, ["gh-spicer", "gh-spicer", "gh-shopper"], "Ginger, cloves, wax tapers and white loaf sugar weighed carefully in small brass pans.", { deep: 13, exhibits: ["gh-spice-chest"] }),
    ],
  };

  return setOutMarket([
    {
      deep: 20,
      slots: row([
        rm("town-weighhouse", "Town Weighhouse", 20, { room: "weighhouse", floor: "flags", bays: ["bare", "shelf"] }, { tags: ["produce"], n: 1 }, ["gh-weighmaster", "gh-shopper"], "The civic beam-scale chamber where every pack of wool, butter and tallow is weighed and tolled under the bailiff's eye.", { exhibits: ["gh-weigh-beam"] }),
        rm("shambles-entry", "Covered Market Shambles", mainW, { room: "bazaar", floor: "flags", cloth, bays: ["hanging", "bare", "shelf", "hanging"] }, { tags: ["bakery", "produce"], n: 4 }, crowd, "A broad timber-trussed market arcade sheltering bakers, cheesemongers and orchard stalls from the weather.", { gate: "s", exhibits: ["gh-spice-chest"] }),
        rm("ale-alcove", "Mulled Ale and Hippocras Counter", 20, { room: "teahouse", floor: "flags", cloth: MADDER, bays: ["hanging", "shelf"] }, { tags: ["bakery"], n: 1 }, ["gh-spicer", "gh-shopper", "gh-shopper"], "A warm hearthside serving counter ladling spiced wine, warm ale and ginger cakes to chilled shoppers.", { exhibits: ["gh-spiced-ale"] }),
      ]),
    },
    {
      deep: 26,
      slots: row([
        sideVaults,
        rm("drapers-hall", "Drapers' and Broadcloth Hall", mainW, { room: "bazaar", floor: "flags", cloth, bays: ["lancet", "hanging", "lancet"] }, { tags: ["silk"], n: 4 }, ["gh-draper", "gh-draper", "gh-shopper", "gh-shopper"], "Tall glazed lancets illuminate long oak trestles stacked with fulled broadcloth, worsteds and guild-sealed wool bolts.", { exhibits: ["gh-wool-bales", "gh-guild-banner"] }),
        rm("guild-exchange", "Merchant Guild Exchange", 22, { room: "exchange", floor: "flags", cloth: ROYAL_BLUE, bays: ["lancet", "hanging"] }, { tags: ["silk"], n: 1 }, ["gh-draper", "gh-weighmaster", "gh-shopper"], "The guild's wholesale brokerage floor where wool fells and imported Flemish cloth are knocked down under the bell.", { exhibits: ["gh-cloth-rostrum"] }),
      ]),
    },
    {
      deep: 22,
      slots: [
        {
          kind: "yard",
          id: "cart-yard",
          name: "Back Cart and Coop Yard",
          wide: mainW + 12,
          stands: { tags: ["produce"], n: 2 },
          people: ["gh-shopper", "gh-weighmaster", "gh-draper"],
          note: "The cobbled unloading yard behind the hall where country carts tip grain sacks, ale casks and hurdles of apples.",
        },
      ],
    },
  ]);
}

/** 4. East Asian Covered Merchant Arcade: 8 zones under timber eaves, noren & lanterns. */
function asianArcadePlan(rng: () => number): FairArea[] {
  const flip = rng() < 0.5;
  const cloth = pick(rng, [INDIGO, GOLD_LEAF, CRIMSON]);
  const mainW = 36 + 4 * Math.floor(rng() * 3);
  const crowd = ["ea-shopper", "ea-shopper", "ea-tea", "ea-silk", "ea-books"];
  const row = (slots: Slot[]) => (flip ? [...slots].reverse() : slots);
  const rm = (
    id: string,
    name: string,
    wide: number,
    palace: Partial<PalaceStyle>,
    stands: FairArea["stands"],
    people: readonly string[],
    note: string,
    more: Partial<MarketRoom> = {},
  ): MarketRoom => ({ kind: "room", id, name, wide, palace, stands, people, note, ...more });

  const craftAlley: Slot = {
    wide: 20,
    stack: [
      rm("book-lane", "Bookbinders' and Print Alley", 20, { room: "arcade", floor: "tatami", bays: ["scroll", "lattice"] }, { tags: ["books"], n: 2 }, ["ea-books", "ea-books", "ea-shopper"], "Timber shelves filled with stitched novels, almanacs, pine-soot inksticks and fresh color woodblock prints.", { deep: 13, exhibits: ["ea-prints-case"] }),
      rm("porcelain-lane", "Porcelain and Lacquer Lane", 20, { room: "arcade", floor: "flags", bays: ["screen", "lattice"] }, { tags: ["pottery"], n: 2 }, ["ea-tea", "ea-shopper"], "Blue-and-white ceramic bowls, stoneware tea caddies and vermilion lacquer trays gleaming under paper lanterns.", { deep: 13, exhibits: ["ea-porcelain-jars"] }),
    ],
  };

  return setOutMarket([
    {
      deep: 20,
      slots: row([
        rm("steelyard-room", "Steelyard and Tea-Weighing Room", 20, { room: "weighhouse", floor: "tatami", bays: ["lattice", "scroll"] }, { tags: ["tea"], n: 1 }, ["ea-silk", "ea-shopper"], "Merchant clerks weigh fine hill tea and silver ingots on graduated brass steelyards behind cedar rails.", { exhibits: ["ea-steelyard-bench"] }),
        rm("lantern-entry", "Lantern and Noren Entry Arcade", mainW, { room: "bazaar", floor: "flags", cloth, bays: ["lattice", "screen", "lattice", "scroll"] }, { tags: ["tea", "spices"], n: 4 }, crowd, "A wide timber-framed shopping gallery shaded by indigo noren curtains and glowing paper lanterns.", { gate: "s", exhibits: ["ea-tea-chests"] }),
        rm("tea-pavilion", "Market Tea Pavilion", 22, { room: "teahouse", floor: "tatami", cloth: INDIGO, bays: ["screen", "scroll", "lattice"] }, { tags: ["tea"], n: 1 }, ["ea-tea", "ea-tea", "ea-shopper", "ea-shopper"], "Tatami mats and glowing charcoal braziers where merchants pause for whisked green tea and sweet bean cakes.", { exhibits: ["ea-tea-brazier"] }),
      ]),
    },
    {
      deep: 26,
      slots: row([
        craftAlley,
        rm("silk-gallery", "Silk and Brocade Gallery", mainW, { room: "bazaar", floor: "tatami", cloth, bays: ["screen", "screen", "lattice"] }, { tags: ["silk"], n: 4 }, ["ea-silk", "ea-silk", "ea-shopper", "ea-shopper"], "Polished cypress posts frame stepped racks of stencil-dyed cotton, silk damask and woven sashes sold at posted cash prices.", { exhibits: ["ea-brocade-bolts"] }),
        rm("rice-exchange", "Rice and Silk Brokerage Room", 22, { room: "exchange", floor: "tatami", bays: ["scroll", "lattice"] }, { tags: ["books"], n: 1 }, ["ea-books", "ea-silk", "ea-shopper"], "Abacuses clack as brokers call morning wholesale bales of silk, tea chests and coastal rice.", { exhibits: ["ea-rice-rostrum"] }),
      ]),
    },
    {
      deep: 22,
      slots: [
        {
          kind: "garden",
          id: "inner-garden",
          name: "Inner Maple and Basin Courtyard",
          wide: mainW + 12,
          fountain: "basin",
          stands: { tags: ["pottery", "tea"], n: 1 },
          people: ["ea-shopper", "ea-tea", "ea-books"],
          note: "A quiet inner garden court cooled by a stone water basin and shade trees between the rear storehouses.",
        },
      ],
    },
  ]);
}

/** 5. South Asian Chowk Bazaar: 8–9 zones in Agra sandstone & white marble. */
function chowkPlan(rng: () => number): FairArea[] {
  const flip = rng() < 0.5;
  const cloth = pick(rng, [TURKEY_RED, OLD_GOLD, MALACHITE, ROYAL_BLUE]);
  const mainW = 36 + 4 * Math.floor(rng() * 3);
  const crowd = ["sa-shopper", "sa-shopper", "sa-spice", "sa-muslin", "sa-chai"];
  const row = (slots: Slot[]) => (flip ? [...slots].reverse() : slots);
  const rm = (
    id: string,
    name: string,
    wide: number,
    palace: Partial<PalaceStyle>,
    stands: FairArea["stands"],
    people: readonly string[],
    note: string,
    more: Partial<MarketRoom> = {},
  ): MarketRoom => ({ kind: "room", id, name, wide, palace, stands, people, note, ...more });

  const craftWing: Slot = {
    wide: 20,
    stack: [
      rm("brassware-lane", "Brassware and Lamp Lane", 20, { room: "arcade", floor: "flags", bays: ["arch", "bands"] }, { tags: ["copper"], n: 2 }, ["sa-spice", "sa-shopper"], "Hammered brass water pots, engraved trays and hanging peacock oil lamps stacked bright beneath cusped arches.", { deep: 13, exhibits: ["sa-brassware"] }),
      rm("gold-lane", "Jewellers' and Ivory Alcove", 20, { room: "arcade", floor: "carpet", cloth: ROYAL_BLUE, bays: ["arch", "lattice"] }, { tags: ["goldsmith"], n: 2 }, ["sa-sarraf", "sa-shopper"], "Inlaid silver bangles, enamelled boxes and precious stones displayed behind latticed stone screens.", { deep: 13, exhibits: ["sa-brassware"] }),
    ],
  };

  return setOutMarket([
    {
      deep: 20,
      slots: row([
        rm("sarraf-chamber", "Sarraf Moneychangers' and Assay Room", 20, { room: "weighhouse", floor: "flags", bays: ["arch", "bands"] }, { tags: ["goldsmith"], n: 1 }, ["sa-sarraf", "sa-shopper"], "Bankers and market assayers test silver rupees on dark touchstones and weigh saffron and spices on brass pans.", { exhibits: ["sa-brass-scales"] }),
        rm("chowk-gate", "Chowk Spice Gateway", mainW, { room: "bazaar", floor: "flags", cloth, bays: ["arch", "lattice", "arch"] }, { tags: ["spices"], n: 4 }, crowd, "The red-sandstone bazaar spine heaped with golden turmeric, green cardamom, Malabar pepper and crimson chiles.", { gate: "s", exhibits: ["sa-spice-mounds"] }),
        rm("chai-veranda", "Chai and Sweetmeat Veranda", 22, { room: "teahouse", floor: "flags", cloth: OLD_GOLD, bays: ["arch", "lattice"] }, { tags: ["tea"], n: 1 }, ["sa-chai", "sa-chai", "sa-shopper", "sa-shopper"], "A fragrant sandstone arcade where sweetmakers fry saffron jalebis and pour frothy ginger chai high into clay cups.", { exhibits: ["sa-chai-kettle", "sa-sweets-tray"] }),
      ]),
    },
    {
      deep: 26,
      slots: row([
        craftWing,
        rm("chowk-hub", "Central Chowk Fountain Court", mainW, { room: "atrium", floor: "flags", cloth, bays: ["arch", "lattice", "arch"] }, { tags: ["spices", "silk"], n: 2 }, [...crowd, "sa-sarraf"], "A breezy open-roofed sandstone crossroads built around a cool marble water tank where every bazaar lane converges."),
        rm("muslin-gallery", "Muslin and Brocade Gallery", 22, { room: "bazaar", floor: "carpet", cloth: TURKEY_RED, bays: ["arch", "bands", "arch"] }, { tags: ["silk"], n: 3 }, ["sa-muslin", "sa-muslin", "sa-shopper"], "Airy white muslin, hand-printed chintz and gold-threaded Benares silks unfurled under cool vaulted arches.", { exhibits: ["sa-muslin-bolts"] }),
      ]),
    },
    {
      deep: 22,
      slots: row([
        rm("cotton-exchange", "Cotton and Indigo Exchange", 24, { room: "exchange", floor: "flags", bays: ["arch", "bands"] }, { tags: ["silk"], n: 1 }, ["sa-muslin", "sa-sarraf", "sa-shopper"], "Wholesale cotton brokers settle bale prices and issue hundi bills of exchange across the trade roads.", { exhibits: ["sa-cotton-rostrum"] }),
        rm("chowk-garden", "Caravanserai Shade Court", mainW + 8, { room: "peristyle", floor: "flags", cloth: OLD_GOLD, bays: ["arch", "lattice", "arch"] }, { tags: ["spices", "flowers"], n: 2 }, ["sa-caravan", "sa-caravan", "sa-shopper", "sa-spice", "sa-chai"], "A red-sandstone colonnaded courtyard shading a stone water basin, flowering shrubs and resting caravan porters."),
      ]),
    },
  ]);
}

/** 6. Colonial Portales & Mercado: 8 zones around a sunlit fountain patio. */
function portalesPlan(rng: () => number): FairArea[] {
  const flip = rng() < 0.5;
  const cloth = pick(rng, [CINNABAR, TILE_BLUE, OCHRE]);
  const mainW = 36 + 4 * Math.floor(rng() * 3);
  const crowd = ["cp-shopper", "cp-shopper", "cp-cacao", "cp-butcher", "cp-potter"];
  const row = (slots: Slot[]) => (flip ? [...slots].reverse() : slots);
  const rm = (
    id: string,
    name: string,
    wide: number,
    palace: Partial<PalaceStyle>,
    stands: FairArea["stands"],
    people: readonly string[],
    note: string,
    more: Partial<MarketRoom> = {},
  ): MarketRoom => ({ kind: "room", id, name, wide, palace, stands, people, note, ...more });

  return setOutMarket([
    {
      deep: 20,
      slots: row([
        rm("royal-weights", "Royal Brass Weights Office", 20, { room: "weighhouse", floor: "flags", bays: ["arch", "bands"] }, { tags: ["spices"], n: 1 }, ["cp-cacao", "cp-shopper"], "Stamped Castilian brass scales and stone measures keeping cacao, sugar and cochineal weights honest.", { exhibits: ["cp-plaza-scales"] }),
        rm("portal-arcade", "Ochre Portal Arcade", mainW, { room: "bazaar", floor: "flags", cloth, bays: ["arch", "bands", "arch"] }, { tags: ["produce", "spices"], n: 4 }, crowd, "Warm plaster arches shading baskets of roasted cacao, dried chiles, vanilla pods and orchard fruit.", { gate: "s", exhibits: ["cp-cacao-sacks"] }),
        rm("cacao-bar", "Plaza Chocolate and Spice Bar", 22, { room: "teahouse", floor: "flags", cloth: CINNABAR, bays: ["arch", "lattice"] }, { tags: ["tea"], n: 1 }, ["cp-cacao", "cp-cacao", "cp-shopper", "cp-shopper"], "Charcoal braziers simmering fragrant cacao with cinnamon, vanilla and toasted maize, whisked frothy in clay mugs.", { exhibits: ["cp-cacao-brazier"] }),
      ]),
    },
    {
      deep: 25,
      slots: row([
        rm("talavera-lane", "Talavera Pottery Gallery", 22, { room: "arcade", floor: "flags", cloth: TILE_BLUE, bays: ["arch", "bands"] }, { tags: ["pottery"], n: 3 }, ["cp-potter", "cp-potter", "cp-shopper"], "Cobalt-and-ochre tin-glazed water jars, platters and tiled spice pots stacked along the shaded arcade.", { exhibits: ["cp-talavera-jars"] }),
        rm("fountain-patio", "Mercado Fountain Patio", mainW, { room: "peristyle", floor: "flags", cloth: TILE_BLUE, bays: ["arch", "bands", "arch"] }, { tags: ["flowers", "produce"], n: 2 }, [...crowd, "cp-shopper"], "A sunlit columned courtyard tiled around a central stone fountain and citrus shrubs, linking every wing of the portales."),
        rm("rebozo-gallery", "Woven Rebozo and Cochineal Hall", 22, { room: "bazaar", floor: "flags", cloth: TURKEY_RED, bays: ["arch", "lattice"] }, { tags: ["silk"], n: 3 }, ["cp-potter", "cp-shopper", "cp-shopper"], "Hand-loomed cotton rebozos, woollen serapes and crimson cochineal-dyed cloth draped over pine beams.", { exhibits: ["cp-rebozos"] }),
      ]),
    },
    {
      deep: 21,
      slots: row([
        rm("produce-exchange", "Mule-Train Produce Exchange", 24, { room: "exchange", floor: "flags", bays: ["arch", "bands"] }, { tags: ["produce"], n: 1 }, ["cp-cacao", "cp-potter", "cp-shopper"], "Highland and coastal muleteers tally sacks of cacao, indigo and coffee under the rear portal arches.", { exhibits: ["cp-produce-rostrum"] }),
        rm("spice-store", "Vanilla and Orchard Produce Hall", mainW, { room: "bazaar", floor: "flags", cloth, bays: ["arch", "bands", "arch"] }, { tags: ["produce", "spices"], n: 3 }, crowd, "Cool tiled vaults overflowing with citrus crates, squash, dried chiles and bundled cinnamon bark."),
      ]),
    },
  ]);
}

/** 7. West & East African Covered Market Court: 7–8 shaded galleries & caravan courtyard. */
function africanCourtPlan(rng: () => number): FairArea[] {
  const flip = rng() < 0.5;
  const cloth = pick(rng, [INDIGO, OCHRE, TURKEY_RED]);
  const mainW = 36 + 4 * Math.floor(rng() * 2);
  const crowd = ["af-shopper", "af-shopper", "af-indigo", "af-salt"];
  const row = (slots: Slot[]) => (flip ? [...slots].reverse() : slots);
  const rm = (
    id: string,
    name: string,
    wide: number,
    palace: Partial<PalaceStyle>,
    stands: FairArea["stands"],
    people: readonly string[],
    note: string,
    more: Partial<MarketRoom> = {},
  ): MarketRoom => ({ kind: "room", id, name, wide, palace, stands, people, note, ...more });

  return setOutMarket([
    {
      deep: 20,
      slots: row([
        rm("gold-weights", "Gold-Dust and Assay Chamber", 20, { room: "weighhouse", floor: "earth", bays: ["arch", "bands"] }, { tags: ["goldsmith"], n: 1 }, ["af-weigher", "af-shopper"], "A quiet earthen bay where cast-brass weights and fine balances measure gold dust, pepper and gum arabic.", { exhibits: ["af-gold-scales"] }),
        rm("salt-arcade", "Salt and Kola Entry Arcade", mainW, { room: "bazaar", floor: "earth", cloth, bays: ["arch", "bands", "arch"] }, { tags: ["salt", "spices"], n: 4 }, crowd, "Deep thatch and buttressed mudbrick shade long rows of white Saharan salt bars and leaf-wrapped kola baskets.", { gate: "s", exhibits: ["af-salt-slabs"] }),
        rm("hibiscus-bench", "Hibiscus and Ginger Drink Counter", 20, { room: "teahouse", floor: "earth", cloth: TURKEY_RED, bays: ["arch", "bare"] }, { tags: ["tea"], n: 1 }, ["af-salt", "af-shopper", "af-shopper"], "Warm clay pots steeping crimson hibiscus petals, crushed ginger and honey alongside warm millet cakes.", { exhibits: ["af-spice-brazier"] }),
      ]),
    },
    {
      deep: 25,
      slots: row([
        rm("calabash-lane", "Calabash, Brass and Bead Lane", 22, { room: "arcade", floor: "earth", bays: ["arch", "bands"] }, { tags: ["pottery", "goldsmith"], n: 3 }, ["af-shopper", "af-weigher"], "Fire-engraved gourd bowls, hammered brass anklets and strands of shimmering trade beads.", { exhibits: ["af-calabashes"] }),
        rm("indigo-hall", "Indigo Cloth and Dyed Textile Hall", mainW, { room: "bazaar", floor: "earth", cloth: INDIGO, bays: ["arch", "bands", "arch"] }, { tags: ["silk"], n: 4 }, ["af-indigo", "af-indigo", "af-shopper", "af-shopper"], "Stacks of strip-woven indigo cotton beaten to a metallic sheen, sold beside dyed leatherwork and robes.", { exhibits: ["af-indigo-bales"] }),
        rm("elders-exchange", "Caravan Brokerage Court", 22, { room: "exchange", floor: "earth", bays: ["arch", "bare"] }, { tags: ["salt"], n: 1 }, ["af-weigher", "af-salt", "af-indigo"], "Caravan leaders and market elders agree bulk prices for salt loads, woven cloth and desert hides.", { exhibits: ["af-broker-rostrum"] }),
      ]),
    },
    {
      deep: 22,
      slots: [
        {
          kind: "yard",
          id: "caravan-yard",
          name: "Inner Caravan Bale Yard",
          wide: mainW + 14,
          stands: { tags: ["salt", "silk"], n: 2 },
          people: ["af-caravan", "af-caravan", "af-salt", "af-indigo", "af-shopper", "af-shopper"],
          note: "A sun-baked inner court ringed by shaded mudbrick walls where caravan drivers stack palm-corded bales and water pack animals.",
        },
      ],
    },
  ]);
}

/** 8. Victorian Cast-Iron & Glass Hall (Les Halles / Covent Garden): 8 zones mixing soaring glass naves & warm side halls. */
function victorianHallPlan(rng: () => number): FairArea[] {
  const flip = rng() < 0.5;
  const mainW = 42 + 4 * Math.floor(rng() * 3);
  const crowd = ["vh-shopper", "vh-shopper", "vh-flower", "vh-costermonger"];
  const row = (slots: Slot[]) => (flip ? [...slots].reverse() : slots);
  const shed = (
    id: string,
    name: string,
    wide: number,
    tags: readonly string[],
    n: number,
    people: readonly string[],
    note: string,
    more: Partial<MarketRoom> = {},
  ): MarketRoom => ({
    kind: "room",
    id,
    name,
    wide,
    look: "shed",
    floor: "tile",
    stands: { tags, n },
    people,
    note,
    ...more,
  });
  const warm = (
    id: string,
    name: string,
    wide: number,
    tags: readonly string[],
    n: number,
    people: readonly string[],
    note: string,
    more: Partial<MarketRoom> = {},
  ): MarketRoom => ({
    kind: "room",
    id,
    name,
    wide,
    look: "warm",
    floor: "boards",
    stands: { tags, n },
    people,
    note,
    ...more,
  });

  return setOutMarket([
    {
      deep: 22,
      slots: row([
        warm("clerk-weighhouse", "Clerk's Enamel Weighhouse", 22, ["produce"], 1, ["vh-costermonger", "vh-shopper"], "A wainscotted market clerk's office fitted with white-enamel dial scales, stamped iron weights and receipt books.", { exhibits: ["vh-enamel-scale"] }),
        shed("south-nave", "Grand Iron-and-Glass Nave", mainW, ["produce", "bakery"], 4, crowd, "Daylight pours through curved glazed skylights onto sweeping cast-iron arches and bustling fruit, cheese and bread stalls.", { gate: "s", exhibits: ["vh-orchard-crates"] }),
        warm("porters-coffee", "Porters' Coffee and Cocoa Bar", 22, ["tea", "bakery"], 2, ["vh-coffee", "vh-coffee", "vh-shopper", "vh-shopper"], "A steamy timber bar serving hot coffee, thick cocoa and buttered rolls to dawn market porters and early buyers.", { exhibits: ["vh-coffee-urn", "vh-coffee-rolls"] }),
      ]),
    },
    {
      deep: 26,
      slots: row([
        shed("fish-oyster-wing", "Meat, Fish and Oyster Ice Hall", 24, ["fish"], 3, ["vh-butcher", "vh-butcher", "vh-costermonger", "vh-shopper"], "Cool tiled aisles and marble ice counters arrayed with prime cuts, Whitstable oysters, herring barrels and Dover sole.", { exhibits: ["vh-oyster-slab"] }),
        shed("flower-conservatory", "Cut-Flower Conservatory Arcade", mainW, ["flowers"], 4, ["vh-flower", "vh-flower", "vh-shopper", "vh-shopper"], "A sunlit glazed arcade filled with tiered stands of forced tulips, damp moss roses, violets and potted ferns.", { exhibits: ["vh-flower-pyramids"] }),
        warm("auction-rostrum", "Wholesale Auction Floor", 24, ["flowers", "produce"], 2, ["vh-auctioneer", "vh-auctioneer", "vh-costermonger", "vh-shopper"], "A timber-panelled wholesale floor where crates of flowers and orchard fruit go rapidly under the auctioneer's gavel.", { exhibits: ["vh-auction-rostrum"] }),
      ]),
    },
    {
      deep: 24,
      slots: row([
        shed("orchard-pavilion", "Orchard Fruit and Provisions Pavilion", 28, ["produce"], 3, ["vh-costermonger", "vh-shopper"], "Stencilled wooden fruit crates, cider casks and country butter stalls beneath high glass clerestories."),
        {
          kind: "garden",
          id: "conservatory-court",
          name: "Conservatory Fountain Court",
          wide: mainW - 4,
          fountain: "coutan",
          stands: { tags: ["flowers"], n: 2 },
          people: ["vh-flower", "vh-shopper", "vh-shopper"],
          note: "A bright iron-railed garden court with a tiered cast-iron fountain where shoppers rest between the flower and produce pavilions.",
        },
      ]),
    },
  ]);
}

/** 9 & 10. Mid-Century Municipal Mercado & Modern Urban Food Hall: 7–8 sunlit skylight concourses & food lanes. */
function modernMarketPlan(modern: boolean) {
  return (rng: () => number): FairArea[] => {
    const flip = rng() < 0.5;
    const mainW = 40 + 4 * Math.floor(rng() * 3);
    const crowd = ["mh-shopper", "mh-shopper", "mh-baker", "mh-grocer", "mh-barista"];
    const row = (slots: Slot[]) => (flip ? [...slots].reverse() : slots);
    const hall = (
      id: string,
      name: string,
      wide: number,
      look: "shed" | "warm",
      tags: readonly string[],
      n: number,
      people: readonly string[],
      note: string,
      more: Partial<MarketRoom> = {},
    ): MarketRoom => ({
      kind: "room",
      id,
      name,
      wide,
      look,
      floor: look === "shed" ? "tile" : "parquet",
      stands: { tags, n },
      people,
      note,
      ...more,
    });

    return setOutMarket([
      {
        deep: 21,
        slots: row([
          hall("deli-scale", modern ? "Artisan Provisions & Deli Counter" : "Municipal Inspector's Scale Booth", 22, "warm", ["produce"], 1, ["mh-grocer", "mh-shopper"], modern ? "Stainless counter scales surrounded by aged cheeses, olive oils, crusty loaves and organic greens." : "A bright tiled provisions counter with graduated market scales and daily price slates.", { exhibits: ["mh-digital-scale"] }),
          hall("main-concourse", modern ? "Sunlit Atrium Food Concourse" : "Main Skylight Market Hall", mainW, "shed", ["bakery", "produce"], 4, crowd, modern ? "Daylight streams through the timber-and-glass skylight onto sourdough bakeries, cheese wheels and bustling lunch counters." : "Sawtooth skylights flood the terrazzo concourse lined with fresh citrus, bakery racks and market grocers.", { gate: "s", exhibits: ["mh-sourdough-rack", "mh-cheese-counter"] }),
          hall("coffee-bar", modern ? "Specialty Coffee Roastery Bar" : "Espresso and Pastry Counter", 22, "warm", ["tea", "bakery"], 2, ["mh-barista", "mh-barista", "mh-shopper", "mh-shopper"], modern ? "Small-batch roasted beans, brass steam wands and warm cardamom buns right off the main concourse." : "Polished chrome espresso levers, porcelain demitasses and fresh morning pastries.", { exhibits: ["mh-espresso-bar", "mh-espresso-tray"] }),
        ]),
      },
      {
        deep: 25,
        slots: row([
          hall("street-food", modern ? "World Street-Food Alley" : "Butcher and Fishmonger Wing", 24, "warm", modern ? ["spices", "bakery"] : ["fish", "produce"], 3, ["mh-butcher", "mh-baker", "mh-shopper", "mh-shopper"], modern ? "Steaming noodle bowls, butcher charcuterie counters, flatbreads and sizzling market griddles packed side by side." : "Glazed tile counters displaying fresh cuts, smoked sausages and iced coastal fish."),
          hall("produce-gallery", modern ? "Organic Produce and Flower Gallery" : "Citrus, Produce and Flower Hall", mainW, "shed", ["produce", "flowers"], 4, ["mh-grocer", "mh-grocer", "mh-shopper", "mh-shopper"], "Heirloom tomatoes, bundled fresh herbs, orchard baskets and cut blooms glowing under the skylight roof.", { exhibits: ["mh-heirloom-produce"] }),
          hall("chefs-exchange", modern ? "Morning Growers' Exchange" : "Wholesale Produce Board", 22, "warm", ["produce"], 1, ["mh-grocer", "mh-baker", "mh-shopper"], "Local growers and neighborhood chefs trade prime morning crates beside the chalked exchange slate.", { exhibits: ["mh-wholesale-board"] }),
        ]),
      },
      {
        deep: 22,
        slots: [
          {
            kind: "garden",
            id: "courtyard-terrace",
            name: modern ? "Courtyard Dining Terrace" : "Flower and Herb Patio",
            wide: mainW + 12,
            fountain: "basin",
            stands: { tags: ["flowers", "tea"], n: 2 },
            people: ["mh-shopper", "mh-barista", "mh-grocer"],
            note: modern ? "An open-air planted terrace beside a cooling fountain where diners share coffee and market plates in the sun." : "A sunlit central patio ringed with potted blooms and benches just off the market concourse.",
          },
        ],
      },
    ]);
  };
}

type MarketRecipe = {
  id: MarketComplexId;
  name: string;
  years: readonly [number, number];
  entry: string;
  look: "palace" | "shed";
  style?: PalaceStyle;
  coin: readonly [string, string];
  finds: readonly FairFind[];
  staff: Readonly<Record<string, string>>;
  enter: string;
  asks: RegExp;
  place: string;
  role: string;
  posts: readonly FairPost[];
  plan(rng: () => number): FairArea[];
};

const recipes: readonly MarketRecipe[] = [
  {
    id: "bazaar-qaysariyya",
    name: "the grand bazaar",
    years: [650, 1945],
    entry: "spice-spine",
    look: "palace",
    style: islamicPalace,
    coin: ["dirham", "dirhams"],
    finds: bazaarFinds,
    staff: { spices: "bz-spice", silk: "bz-silk", carpets: "bz-carpet", copper: "bz-copper", goldsmith: "bz-inspector", tea: "bz-coffee", pottery: "bz-spice", "": "bz-spice" },
    enter: "cool vaulted shadows, shafts of dome light, and the sharp warmth of saffron, cardamom and hammered copper.",
    asks: /\b(?:grand bazaar|covered bazaar|qaysariyya|bazaar of isfahan|khan el-khalili|souk|caravanserai)\b/i,
    place: "city-isfahan",
    role: "Spice merchant",
    posts: [
      ["Spice merchant", /\b(?:spice\s+(?:merchant|seller|dealer)|spicer|apothecary)\b/i, "merchant", 4],
      ["Market seller", /\b(?:market\s+(?:seller|vendor)|stallkeeper|stallholder)\b/i, "market-seller", 3],
      ["Silk broker", /\b(?:silk\s+(?:merchant|broker|draper|dealer)|brocade)\b/i, "merchant", 3],
      ["Caravan merchant", /\b(?:caravan\s+(?:merchant|driver|trader|leader)|caravaneer|cameleer)\b/i, "caravaneer", 3],
      ["Carpet dealer", /\b(?:carpet|rug)\s+(?:dealer|merchant|seller)\b/i, "weaver", 2],
      ["Bazaar butcher", /\b(?:butcher|kebab)\b/i, "butcher", 2],
      ["Coppersmith", /\b(?:coppersmith|tinsmith|brass)\b/i, "smith", 2],
      ["Coffeehouse keeper", /\b(?:coffeehouse|coffee\s*seller|qahwa)\b/i, "cook", 2],
      ["Market inspector", /\b(?:muhtasib|market\s+inspector|weighmaster)\b/i, "clerk", 1],
    ],
    plan: bazaarPlan,
  },
  {
    id: "macellum",
    name: "the macellum",
    years: [-500, 520],
    entry: "portico-entry",
    look: "palace",
    style: romanHouse,
    coin: ["sestertius", "sestertii"],
    finds: macellumFinds,
    staff: { fish: "mc-fish", produce: "mc-oil", bakery: "mc-oil", silk: "mc-cloth", pottery: "mc-cloth", "": "mc-oil" },
    enter: "shaded marble colonnades, the splash of the tholos fountain, and the scent of olives, mullet and warm flatbread.",
    asks: /\b(?:macellum|roman covered market)\b/i,
    place: "rome",
    role: "Fishmonger",
    posts: [
      ["Fishmonger", /\b(?:fishmonger|fish\s+(?:seller|merchant|vendor)|garum)\b/i, "market-seller", 3],
      ["Macellum butcher", /\b(?:butcher|lanius)\b/i, "butcher", 3],
      ["Oil and wine merchant", /\b(?:oil|wine|amphora)\s+(?:merchant|broker|dealer|seller)\b/i, "merchant", 3],
      ["Market seller", /\b(?:market\s+(?:seller|vendor)|stallkeeper|taberna)\b/i, "market-seller", 3],
      ["Cloth and dye merchant", /\b(?:cloth|dye|linen|purple)\s+(?:merchant|dealer|draper)\b/i, "weaver", 2],
      ["Thermopolium keeper", /\b(?:thermopolium|wine\s+bar|cook)\b/i, "cook", 2],
      ["Market clerk", /\b(?:aedile|market\s+(?:clerk|inspector)|weigh)\b/i, "clerk", 1],
    ],
    plan: macellumPlan,
  },
  {
    id: "guild-hall",
    name: "the covered market hall",
    years: [1000, 1835],
    entry: "shambles-entry",
    look: "palace",
    style: gothicHall,
    coin: ["penny", "pence"],
    finds: guildFinds,
    staff: { silk: "gh-draper", spices: "gh-spicer", bakery: "gh-spicer", fish: "gh-butcher", produce: "gh-spicer", "": "gh-draper" },
    enter: "high oak beams, the smell of fresh bread and wool, and the clink of iron weights from the town weighhouse.",
    asks: /\b(?:guild market hall|covered shambles|shambles|cloth hall)\b/i,
    place: "york",
    role: "Wool draper",
    posts: [
      ["Shambles butcher", /\b(?:butcher|shambles)\b/i, "butcher", 3],
      ["Wool draper", /\b(?:draper|cloth\s+(?:merchant|dealer)|wool\s+merchant)\b/i, "weaver", 3],
      ["Spicer and apothecary", /\b(?:spicer|spice\s+merchant|apothecary)\b/i, "merchant", 3],
      ["Market seller", /\b(?:market\s+(?:seller|vendor)|stallkeeper|stallholder|fishmonger)\b/i, "market-seller", 3],
      ["Alehouse keeper", /\b(?:ale|hippocras|alewife|tavern)\b/i, "innkeeper", 2],
      ["Town weighmaster", /\b(?:weighmaster|bailiff|market\s+inspector)\b/i, "clerk", 1],
    ],
    plan: guildHallPlan,
  },
  {
    id: "asian-arcade",
    name: "the covered market arcade",
    years: [400, 1945],
    entry: "lantern-entry",
    look: "palace",
    style: shoinPalace,
    coin: ["mon", "mon"],
    finds: asianFinds,
    staff: { tea: "ea-tea", silk: "ea-silk", books: "ea-books", pottery: "ea-tea", spices: "ea-tea", "": "ea-silk" },
    enter: "indigo noren fluttering under cedar eaves, glowing paper lanterns, and the fragrance of steamed green tea.",
    asks: /\b(?:covered market arcade|nishiki market|silk arcade)\b/i,
    place: "kyoto",
    role: "Tea merchant",
    posts: [
      ["Tea merchant", /\b(?:tea\s+(?:merchant|seller|dealer|master))\b/i, "merchant", 3],
      ["Silk and brocade draper", /\b(?:kimono|silk|draper|brocade)\b/i, "weaver", 3],
      ["Market seller", /\b(?:market\s+(?:seller|vendor)|stallkeeper)\b/i, "market-seller", 3],
      ["Bookseller and print dealer", /\b(?:bookseller|print\s+dealer|stationer)\b/i, "shopkeeper", 2],
      ["Tea master", /\b(?:teahouse|tea\s+pavilion|tea\s+master)\b/i, "cook", 2],
      ["Rice broker", /\b(?:rice\s+broker|broker|steelyard)\b/i, "clerk", 2],
    ],
    plan: asianArcadePlan,
  },
  {
    id: "south-asian-chowk",
    name: "the chowk bazaar",
    years: [400, 1925],
    entry: "chowk-gate",
    look: "palace",
    style: chowkStyle,
    coin: ["rupee", "rupees"],
    finds: chowkFinds,
    staff: { spices: "sa-spice", silk: "sa-muslin", copper: "sa-spice", goldsmith: "sa-sarraf", tea: "sa-chai", "": "sa-spice" },
    enter: "cool sandstone arches, bright heaps of turmeric and cardamom, and the chatter of muslin weavers and chai sellers.",
    asks: /\b(?:chowk bazaar|chandni chowk|meena bazaar)\b/i,
    place: "delhi",
    role: "Chowk spice merchant",
    posts: [
      ["Chowk spice merchant", /\b(?:spice\s+(?:merchant|seller)|spicer)\b/i, "merchant", 4],
      ["Muslin and brocade weaver", /\b(?:muslin|brocade|cloth|silk|weaver)\b/i, "weaver", 3],
      ["Market seller", /\b(?:market\s+(?:seller|vendor)|stallkeeper)\b/i, "market-seller", 3],
      ["Caravan trader", /\b(?:caravan|caravaneer|oxen)\b/i, "caravaneer", 2],
      ["Chai and sweetmeat wallah", /\b(?:chai|sweetmeat|halwai|tea)\b/i, "cook", 2],
      ["Sarraf moneychanger", /\b(?:sarraf|money\s*changer|banker|assayer)\b/i, "money-changer", 2],
    ],
    plan: chowkPlan,
  },
  {
    id: "colonial-portales",
    name: "the plaza portales and mercado",
    years: [1520, 1925],
    entry: "portal-arcade",
    look: "palace",
    style: portalesStyle,
    coin: ["real", "reales"],
    finds: portalesFinds,
    staff: { spices: "cp-cacao", produce: "cp-cacao", pottery: "cp-potter", silk: "cp-potter", tea: "cp-cacao", "": "cp-cacao" },
    enter: "sun-warmed ochre arches, glazed blue pottery, and the rich scent of roasted cacao, cinnamon and fresh citrus.",
    asks: /\b(?:plaza portales|colonial mercado)\b/i,
    place: "oaxaca",
    role: "Cacao and chile merchant",
    posts: [
      ["Cacao and chile merchant", /\b(?:cacao|chocolate|chile|spice\s+merchant)\b/i, "merchant", 3],
      ["Market seller", /\b(?:market\s+(?:seller|vendor)|stallkeeper)\b/i, "market-seller", 3],
      ["Mercado butcher", /\b(?:butcher|chorizo)\b/i, "butcher", 2],
      ["Talavera potter", /\b(?:potter|talavera|ceramic)\b/i, "potter", 2],
      ["Muleteer broker", /\b(?:muleteer|caravan|broker)\b/i, "trader", 2],
    ],
    plan: portalesPlan,
  },
  {
    id: "african-court",
    name: "the covered market court",
    years: [700, 1925],
    entry: "salt-arcade",
    look: "palace",
    style: africanStyle,
    coin: ["cowrie", "cowries"],
    finds: africanFinds,
    staff: { silk: "af-indigo", salt: "af-salt", spices: "af-salt", pottery: "af-shopper", goldsmith: "af-weigher", tea: "af-salt", "": "af-salt" },
    enter: "cool shaded earth arcades stacked with gleaming indigo cloth, white Saharan salt bars and baskets of red kola.",
    asks: /\b(?:kurmi market|sahelian market court|covered market court)\b/i,
    place: "kano",
    role: "Salt and kola merchant",
    posts: [
      ["Salt and kola merchant", /\b(?:salt|kola|spice)\s+(?:merchant|seller|trader)\b/i, "merchant", 3],
      ["Caravan merchant", /\b(?:caravan|caravaneer|cameleer)\b/i, "caravaneer", 3],
      ["Indigo cloth dyer", /\b(?:indigo|cloth|dyer|weaver)\b/i, "weaver", 3],
      ["Market seller", /\b(?:market\s+(?:seller|vendor)|stallkeeper)\b/i, "market-seller", 3],
      ["Gold-dust weigher", /\b(?:gold[- ]dust|weigher|money\s*changer|assayer)\b/i, "money-changer", 1],
    ],
    plan: africanCourtPlan,
  },
  {
    id: "victorian-hall",
    name: "the iron-and-glass market hall",
    years: [1835, 1945],
    entry: "south-nave",
    look: "shed",
    coin: ["shilling", "shillings"],
    finds: victorianFinds,
    staff: { flowers: "vh-flower", produce: "vh-costermonger", fish: "vh-butcher", tea: "vh-coffee", bakery: "vh-coffee", "": "vh-costermonger" },
    enter: "soaring sea-green iron arches under bright glass skylights, sweet with cut violets, orchard fruit and steaming coffee.",
    asks: /\b(?:les halles|covent garden|borough market|victorian market hall|iron[- ]and[- ]glass market)\b/i,
    place: "london",
    role: "Flower seller",
    posts: [
      ["Flower seller", /\b(?:flower\s+(?:seller|girl|vendor)|florist)\b/i, "market-seller", 3],
      ["Fruit and produce seller", /\b(?:costermonger|fruit\s+seller|produce\s+seller|greengrocer|market\s+seller)\b/i, "costermonger", 4],
      ["Hall butcher", /\b(?:butcher|fishmonger|oyster)\b/i, "butcher", 3],
      ["Wholesale auctioneer", /\b(?:auctioneer|wholesale\s+broker)\b/i, "clerk", 2],
      ["Market coffee-stall keeper", /\b(?:coffee[- ]stall|cocoa|coffee\s+seller)\b/i, "cook", 2],
    ],
    plan: victorianHallPlan,
  },
  {
    id: "municipal-mercado",
    name: "the municipal market hall",
    years: [1925, 1985],
    entry: "main-concourse",
    look: "shed",
    coin: ["coin", "coins"],
    finds: modernMarketFinds,
    staff: { bakery: "mh-baker", produce: "mh-grocer", flowers: "mh-grocer", tea: "mh-barista", fish: "mh-butcher", "": "mh-grocer" },
    enter: "sawtooth skylights over gleaming terrazzo, espresso steam, and bright rows of fresh citrus, cheese and bread.",
    asks: /\b(?:municipal market hall|municipal mercado)\b/i,
    place: "mexico",
    role: "Market greengrocer",
    posts: [
      ["Market greengrocer", /\b(?:greengrocer|grocer|produce\s+seller|fruit\s+seller)\b/i, "grocer", 4],
      ["Market butcher", /\b(?:butcher|fishmonger)\b/i, "butcher", 3],
      ["Market seller", /\b(?:market\s+(?:seller|vendor)|stallkeeper)\b/i, "market-seller", 3],
      ["Artisan baker", /\b(?:baker|pastry)\b/i, "baker", 2],
      ["Specialty coffee roaster", /\b(?:barista|espresso|coffee)\b/i, "cook", 2],
    ],
    plan: modernMarketPlan(false),
  },
  {
    id: "modern-hall",
    name: "the covered food hall and market",
    years: [1968, 2060],
    entry: "main-concourse",
    look: "shed",
    coin: ["coin", "coins"],
    finds: modernMarketFinds,
    staff: { bakery: "mh-baker", produce: "mh-grocer", flowers: "mh-grocer", tea: "mh-barista", spices: "mh-butcher", "": "mh-grocer" },
    enter: "sunlit glass and timber overhead, the aroma of roasted coffee and sourdough, and busy street-food and produce stalls.",
    asks: /\b(?:covered food hall|urban food hall|artisan food hall)\b/i,
    place: "london",
    role: "Specialty coffee roaster",
    posts: [
      ["Specialty coffee roaster", /\b(?:barista|coffee\s+roaster|espresso)\b/i, "cook", 3],
      ["Market greengrocer", /\b(?:greengrocer|grocer|produce)\b/i, "grocer", 3],
      ["Artisan baker", /\b(?:baker|sourdough|pastry)\b/i, "baker", 3],
      ["Market butcher", /\b(?:butcher|deli|charcuterie)\b/i, "butcher", 2],
      ["Market seller", /\b(?:market\s+(?:seller|vendor)|food[- ]stall)\b/i, "market-seller", 3],
    ],
    plan: modernMarketPlan(true),
  },
];

const PLANS = 4;

export const plannedMarkets: readonly Fair[] = recipes.flatMap((r) =>
  Array.from({ length: PLANS }, (_, i): Fair => ({
    id: `market-${r.id}-${i}`,
    market: r.id,
    name: r.name,
    city: "",
    where: [999, 999, 999, 999],
    years: r.years,
    entry: r.entry,
    areas: r.plan(rngOf("market-plan", r.id, i)),
    scale: 1,
    look: r.look,
    ...(r.style ? { palace: r.style } : {}),
    role: r.role,
    posts: r.posts,
    finds: r.finds,
    staff: r.staff,
    ticket: 0,
    coin: r.coin,
    place: r.place,
    generated: true,
    asks: r.asks,
    prompt: r.asks,
    words: { short: "", gate: "", enter: r.enter },
  })),
);

/** Pick one of the 4 seeded labyrinth plans for a covered market complex on the open map. */
export function marketVenueFor(id: MarketComplexId, seed: string): Fair {
  const pool = plannedMarkets.filter((f) => f.market === id);
  return pool[Math.floor(random(seed, "market-venue", id) * pool.length)] ?? pool[0];
}

/** Pick the market zone matching a worker's role or trade (butcher -> shambles/meat wing, caravan -> khan/yard, etc.). */
export function marketRoomForRole(fair: Fair, role = "", work = ""): string {
  const text = `${role} ${work}`.toLowerCase();
  const byId = (re: RegExp) => fair.areas.find((a) => re.test(a.id) || re.test(a.name.toLowerCase()))?.id;
  const byRoom = (kind: string) => fair.areas.find((a) => a.palace?.room === kind)?.id;
  const byTag = (tag: string) => fair.areas.find((a) => a.stands?.tags.includes(tag))?.id;

  if (/\b(?:caravan|caravaneer|cameleer|muleteer)\b/.test(text))
    return byId(/caravanserai|caravan-yard|chowk-garden|cart-yard|produce-exchange/) ?? fair.entry;
  if (/\b(?:butcher|shambles|lanius|charcuterie|kebab)\b/.test(text))
    return byId(/butcher|meat/) ?? byId(/fish-vault|fish-oyster|fish-portico|street-food|shambles/) ?? byTag("fish") ?? fair.entry;
  if (/\b(?:fishmonger|fish|oyster|garum)\b/.test(text))
    return byId(/fish-portico|fish-oyster|fish-vault|street-food/) ?? byTag("fish") ?? fair.entry;
  if (/\b(?:flower|florist|violet|rose)\b/.test(text))
    return byId(/flower-conservatory|produce-gallery|peristyle|fountain-patio|courtyard-terrace/) ?? byTag("flowers") ?? fair.entry;
  if (/\b(?:coffee|tea|chai|cacao|chocolat|barista|espresso|thermopolium|alehouse|alewife)\b/.test(text) || work === "cook" || work === "innkeeper")
    return byRoom("teahouse") ?? byId(/qahwakhaneh|tea-pavilion|coffee-bar|porters-coffee|chai-veranda|thermopolium|cacao-bar|ale-alcove|hibiscus/) ?? fair.entry;
  if (/\b(?:muhtasib|inspector|weighmaster|weigher|aedile|sarraf|money\s*changer|assayer)\b/.test(text) || work === "money-changer")
    return byRoom("weighhouse") ?? byId(/weighhouse|aedile|steelyard|sarraf|weights|deli-scale/) ?? fair.entry;
  if (/\b(?:auctioneer|broker|exchange)\b/.test(text))
    return byRoom("exchange") ?? byId(/auction|brokerage|exchange/) ?? fair.entry;
  if (/\b(?:carpet|rug|kilim)\b/.test(text))
    return byId(/carpet-hall/) ?? byTag("carpets") ?? fair.entry;
  if (/\b(?:silk|draper|broadcloth|muslin|indigo|kimono|rebozo|cloth)\b/.test(text) || work === "weaver")
    return byId(/qaysariyya|drapers-hall|cloth-portico|silk-gallery|muslin-gallery|rebozo-gallery|indigo-hall/) ?? byTag("silk") ?? fair.entry;
  if (/\b(?:copper|brass|tinsmith|goldsmith|jewel)\b/.test(text) || work === "smith")
    return byId(/coppersmith|brassware|goldsmith|gold-lane|calabash/) ?? byTag("copper") ?? fair.entry;
  if (/\b(?:potter|talavera|porcelain|ceramic|bookseller|print)\b/.test(text) || work === "potter")
    return byId(/talavera|porcelain|book-lane|calabash/) ?? byTag("pottery") ?? byTag("books") ?? fair.entry;
  return fair.entry;
}

/** Share of unprompted historic city/port starts that open inside the local covered market or bazaar. */
const MARKET_SHARE = 0.14;

/** Start a proportion of unprompted historic city/port playthroughs in a regional covered market role. */
export function marketStart(
  s: Pick<WorldSetting, "culture" | "year" | "lon" | "lat" | "settlement">,
  q: string,
  seed: string,
  accept?: (work: string) => boolean,
) {
  if (s.year >= 1965) return undefined;
  if (s.settlement !== "city" && s.settlement !== "port") return undefined;
  if (random(seed, "market-start", q) >= MARKET_SHARE) return undefined;
  return pickMarketStart(s, q, seed, accept);
}

/** Pick a regional covered market complex and weighted post for this setting (used by resolveSetting and randomStart). */
export function pickMarketStart(
  s: Pick<WorldSetting, "culture" | "year" | "lon" | "lat" | "settlement">,
  q: string,
  seed: string,
  accept?: (work: string) => boolean,
) {
  const hero = marketComplexFor(s);
  if (!hero) return undefined;
  const venue = marketVenueFor(hero.spec.id, `${seed}:${q}`);
  const all = venue.posts ?? [];
  const pool = accept ? all.filter(([, , work]) => accept(work)) : all;
  const posts = pool.length ? pool : all;
  if (!posts.length) return undefined;
  const total = posts.reduce((n, p) => n + p[3], 0);
  let at = random(seed, "market-post", q) * total;
  const [role, , work] = posts.find((p) => (at -= p[3]) < 0) ?? posts[posts.length - 1];
  return { venue, role, work, room: marketRoomForRole(venue, role, work) };
}
