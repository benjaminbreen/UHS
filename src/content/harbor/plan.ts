/** Procedural multi-area Customs House & Dockyard Arsenal complexes built on the shared Fair architecture.
 *
 * Covers all 7 maritime era × region port families (2 seeded layouts each = 14 procedural complexes):
 * Quayside Customs Forecourt, Long Room / Tariff & Manifest Hall (`govarchive` + `marketscale`),
 * Harbormaster's Chart Room, guarded Bonded Cargo Vault (`restricted: "treasury"`),
 * Shipwright's Mould Loft & Rope Walk, and Quayside Sailors' Taproom (`markettea`).
 */
import { setOutRows, type RoomRow } from "../../world/room-rows";
import { random, rngOf } from "../../core/random";
import type { Fair, FairArea, FairFind, FairPost } from "../fairs/types";
import type { PortFamilyId } from "../settlements/waterfronts";
import type { ComputerSite } from "../computers";
import { find as f } from "../palaces/kit";
import {
  chinesePalace,
  federal,
  islamicPalace,
  louisQuatorze,
  PLASTER,
  romanHouse,
  ROYAL_BLUE,
  SANDSTONE,
  TILE_BLUE,
  TURKEY_RED,
  victorianState,
  WALNUT,
  WHITE_PAINT,
  type PalaceStyle,
} from "../palaces/styles";

export const harborItems: Record<string, readonly [name: string, sprite: string, value: number, description: string]> = {
  "port-clearance": ["Stamped port clearance", "scroll", 4, "A wax-sealed customs chit certifying harbour dues paid and cargo inspected."],
  "rutter-chart": ["Coastal rutter & tide chart", "book", 5, "Soundings, headland bearings, shoal marks and seasonal wind notes for coastal waters."],
};

function station(
  id: string,
  name: string,
  art: "scale" | "counter" | "brazier",
  site: ComputerSite,
  verb: string,
  look: string,
  text: string,
  tags: readonly string[],
): FairFind {
  return {
    id,
    name,
    art,
    on: "floor",
    tier: "prize",
    tags,
    verb,
    time: 90,
    keeps: true,
    station: site,
    look,
    text,
    basis: "inferred",
  };
}

export const harborFinds: readonly FairFind[] = [
  station(
    "harbor-manifest-desk",
    "Customs manifest & tariff ledger",
    "counter",
    "govarchive",
    "Inspect ships' manifests",
    "Tall ink-stained desks stacked with bills of lading, tonnage rolls, and brass customs seals.",
    "You open the harbour ledger to check inbound hulls, cargoes, and port duties.",
    ["customs", "long-room"],
  ),
  station(
    "harbor-weigh-beam",
    "Harbourmaster's brass weighbeam",
    "scale",
    "marketscale",
    "Weigh bonded cargo lots",
    "A heavy iron-and-brass balance suspended over stamped stone and bronze harbour weights.",
    "You check the counterweights and tally a bonded shipment for customs assessment.",
    ["customs", "forecourt"],
  ),
  station(
    "harbor-taproom-hearth",
    "Sailors' taproom brew counter",
    "brazier",
    "markettea",
    "Share a drink with the crew",
    "Steaming kettles, earthenware jugs and tin mugs lined up for crews just off the tide.",
    "You warm your hands by the taproom counter and listen to pilots trading news of the coast.",
    ["taproom"],
  ),
  f("harbor-clearance-chit", "Stamped port clearance", "map", ["customs", "long-room"], "notable",
    "A stamped customs slip bearing the harbormaster's wax seal and quay berth number.",
    "The clerk stamps a port clearance chit in your name.",
    { loot: { "port-clearance": 1 }, price: 2 }),
  f("harbor-chart-table", "Nautical chart & dividers table", "map", ["chart-room"], "prize",
    "Rolled portolan charts, brass dividers, a sounding lead and tide tables pinned beneath weights.",
    "You copy headland bearings and anchorage soundings into a pocket coastal rutter.",
    { loot: { "rutter-chart": 1 }, price: 3 }),
  f("harbor-bonded-chests", "Sealed bonded chests & spice casks", "strongbox", ["bonded-vault"], "prize",
    "Iron-strapped chests, silk bales and waxed amphorae held under customs lock until duties clear.",
    "Every chest carries a fresh lead customs seal and the shipmaster's painted mark.",
    {}),
  f("harbor-hull-templates", "Shipwright's curved rib moulds", "toolset", ["mould-loft"], "notable",
    "Full-size chalked hull curves, oak compass knees, adzes and coils of tarred hemp rigging.",
    "You trace the chalked frame curves laid out across the timber loft floor.",
    {}),
  f("harbor-signal-flags", "Harbour signal flags & lanterns", "tapestry", ["forecourt", "chart-room"], "common",
    "Canvas signal pennants, brass speaking trumpets and storm lanterns kept ready for arriving hulls.",
    "Each pennant warns of shallow bars, quarantine, or an open berth.",
    {}),
];

type HarborRoom = Omit<FairArea, "at" | "kind" | "basis"> & {
  kind: "room" | "yard";
  wide: number;
  deep?: number;
  basis?: FairArea["basis"];
};

function setOutHarbor(rows: RoomRow<HarborRoom>[]): FairArea[] {
  const out: FairArea[] = [];
  setOutRows(rows, 56, ({ wide, deep, kind, ...rest }, x, y, w, d) =>
    out.push({
      basis: "inferred",
      floor: "boards",
      ...rest,
      kind: kind === "room" ? "gallery" : "court",
      rustic: kind === "yard" || undefined,
      at: [x, y, w, d],
    }),
  );
  return out;
}

type HarborBlueprint = {
  family: PortFamilyId;
  name: string;
  place: string;
  years: readonly [number, number];
  coin: readonly [string, string];
  style: PalaceStyle;
  rooms: {
    forecourt: readonly [string, string];
    longRoom: readonly [string, string];
    chartRoom: readonly [string, string];
    bondedVault: readonly [string, string];
    mouldLoft: readonly [string, string];
    taproom: readonly [string, string];
  };
  posts: readonly FairPost[];
};

const modernPortStyle: PalaceStyle = {
  ...federal,
  wall: WHITE_PAINT,
  trim: PLASTER,
  stone: WHITE_PAINT,
  cloth: ROYAL_BLUE,
  field: PLASTER,
  floor: "marble",
};

const BLUEPRINTS: readonly HarborBlueprint[] = [
  {
    family: "ancient-med-nile",
    name: "Harbour Portorium & Emporion",
    place: "Alexandria",
    years: [-1200, 499],
    coin: ["drachma", "drachmae"],
    style: { ...romanHouse, stone: SANDSTONE, floor: "marble" },
    rooms: {
      forecourt: ["Portorium Weighing Court", "Limestone colonnade where amphorae and grain sacks are tallied off the mole."],
      longRoom: ["Limenarch's Tariff Hall", "Customs scribes check wax tablets, stamp lead seals and collect harbour tolls."],
      chartRoom: ["Pilots' Periplus Chamber", "Painted coastal itineraries, sounding leads and wind-rose dials for Mediterranean voyages."],
      bondedVault: ["Sealed Grain & Spice Vault", "Guarded stone strongroom holding tithe grain, frankincense and purple dye under seal."],
      mouldLoft: ["Shipwrights' Cordage Loft", "Pine ribs, linen sailcloth, beeswax pitch kettles and braided esparto hawsers."],
      taproom: ["Mariners' Wine Counter", "Amphorae sunk in a stone counter serving resinated wine and olives to off-watch crews."],
    },
    posts: [
      ["Portorium Collector", /\bportorium|customs|collector\b/i, "official", 3],
      ["Harbour Pilot", /\bpilot|helmsman|navigator\b/i, "sailor", 3],
      ["Shipwright", /\bshipwright|boatwright\b/i, "craft", 2],
      ["Limenarch's Guard", /\blimenarch|harbour guard\b/i, "guard", 2],
    ],
  },
  {
    family: "medieval-euro",
    name: "Dogana & Harbour Arsenal",
    place: "Venice",
    years: [500, 1699],
    coin: ["ducat", "ducats"],
    style: { ...louisQuatorze, wall: PLASTER, trim: WALNUT, cloth: TURKEY_RED, floor: "flags" },
    rooms: {
      forecourt: ["Dogana Weighing Apron", "Paved quay court stacked with marked bales, wine tuns and iron steelyards."],
      longRoom: ["Customs & Tally Hall", "Long oak tables where scribes register Levantine spices, woollen cloth and harbour dues."],
      chartRoom: ["Portolan Chart Room", "Vellum portolan charts criss-crossed with rhumb lines, compasses and berth registers."],
      bondedVault: ["Bonded Spice & Bullion Vault", "Iron-doored warehouse cellar kept under Dogana seal and armed watch."],
      mouldLoft: ["Arsenal Mould Loft & Ropewalk", "Full-scale carrack frame moulds, hemp rope strands and stitched canvas sails."],
      taproom: ["Osteria del Porto", "Warm timber taproom where carrack mates, oarsmen and merchants trade sea news."],
    },
    posts: [
      ["Dogana Clerk", /\bdogana|customs|clerk\b/i, "clerk", 3],
      ["Master Shipwright", /\bshipwright|arsenal\b/i, "craft", 3],
      ["Carrack Mate", /\bsailor|mariner|pilot|captain\b/i, "sailor", 3],
      ["Dogana Watchman", /\bwatchman|guard\b/i, "guard", 2],
    ],
  },
  {
    family: "indian-ocean-dhow",
    name: "Shahbandar's Customs Court",
    place: "Surat",
    years: [500, 1884],
    coin: ["dirham", "dirhams"],
    style: { ...islamicPalace, trim: TILE_BLUE, floor: "marble" },
    rooms: {
      forecourt: ["Shahbandar's Courtyard", "Shaded arcaded court where monsoon dhows clear cargo and brokers weigh black pepper."],
      longRoom: ["Diwan Customs Hall", "Cushioned desks and brass scales where monsoon tariffs and bills of lading are recorded."],
      chartRoom: ["Nakhoda's Kamal & Star Room", "Monsoon wind calendars, wooden kamal sight-boards and port lists from Hormuz to Malacca."],
      bondedVault: ["Sealed Monsoon Treasury", "Locked arched vault holding pepper sacks, Gujarat printed cottons and silver bullion."],
      mouldLoft: ["Coir & Teak Rigging Loft", "Coiled coconut-husk cordage, teak knees, lateen yards and shark-oil caulking tubs."],
      taproom: ["Monsoon Coffee & Tea Pavilion", "Breezy waterfront verandah serving spiced coffee and tea to dhow captains and pilots."],
    },
    posts: [
      ["Shahbandar's Clerk", /\bshahbandar|customs|clerk\b/i, "clerk", 3],
      ["Dhow Nakhoda", /\bnakhoda|captain|pilot|sailor\b/i, "sailor", 3],
      ["Shipwright", /\bshipwright|boatwright\b/i, "craft", 2],
      ["Diwan Port Watch", /\bport watch|guard\b/i, "guard", 2],
    ],
  },
  {
    family: "east-asian-junk",
    name: "Shibosi Maritime Customs Hall",
    place: "Guangzhou",
    years: [500, 1884],
    coin: ["cash", "cash"],
    style: { ...chinesePalace, floor: "flags" },
    rooms: {
      forecourt: ["Maritime Inspection Court", "Flagstone courtyard hung with customs lanterns where porcelain crates and silk bolts await inspection."],
      longRoom: ["Superintendency Tally Hall", "Brush-and-ink desks where maritime officers stamp berth tallies, inspect silver and levy duty."],
      chartRoom: ["Compass & Rutter Chamber", "Water-compass bowls, scrolled coastal rutters and tide charts for the China Seas."],
      bondedVault: ["Imperial Bonded Godown", "Barred brick vault sealing high-grade silk, kiln porcelain and copper ingots under watch."],
      mouldLoft: ["Junkwright's Loft & Sail Room", "Bamboo sail battens, camphor bulkheads, tung-oil putty jars and braided hemp cables."],
      taproom: ["Wharfside Tea & Sake Hall", "Timber gallery serving hot tea and rice wine to junk masters, pilots and quay porters."],
    },
    posts: [
      ["Maritime Trade Officer", /\bshibosi|bugyo|customs|officer\b/i, "official", 3],
      ["Junk Master", /\bjunk|captain|pilot|sailor\b/i, "sailor", 3],
      ["Junkwright", /\bshipwright|boatwright\b/i, "craft", 2],
      ["Shibosi Patrol", /\bpatrol|guard\b/i, "guard", 2],
    ],
  },
  {
    family: "atlantic-sail",
    name: "Royal Custom House & Dockyard",
    place: "Amsterdam",
    years: [1500, 1884],
    coin: ["guilder", "guilders"],
    style: { ...federal, floor: "herringbone" },
    rooms: {
      forecourt: ["Custom House Quay Court", "Cobbled weigh-yard flanked by crane hooks, gaugers' rods and stacked hogsheads."],
      longRoom: ["The Long Room", "High-windowed customs hall where shipmasters swear manifests, pay tonnage dues and draw clearances."],
      chartRoom: ["Admiralty Chart & Almanac Office", "Engraved Atlantic charts, octants, hourglasses and outward sailing notices."],
      bondedVault: ["King's Bonded Cellar", "Brick-vaulted strongroom holding rum casks, spice chests and tobacco under customs seal."],
      mouldLoft: ["Dockyard Mould Loft & Sail Floor", "Wide planked loft chalked with hull lines, stacked sailcloth bolts and tarred blocks."],
      taproom: ["The Anchor & Compass Taproom", "Low-timbered dockside parlour crowded with bosuns, fluyts' mates and shipping agents."],
    },
    posts: [
      ["Customs Gauger", /\bcustoms|gauger|tidewaiter|clerk\b/i, "clerk", 3],
      ["Harbormaster", /\bharbormaster|captain|pilot\b/i, "official", 2],
      ["Master Shipwright", /\bshipwright|boatwright\b/i, "craft", 3],
      ["Tidewaiter", /\btidewaiter|guard\b/i, "guard", 2],
    ],
  },
  {
    family: "industrial-steam",
    name: "Harbormaster & Steam Dock Office",
    place: "London",
    years: [1885, 1969],
    coin: ["shilling", "shillings"],
    style: { ...victorianState, floor: "herringbone" },
    rooms: {
      forecourt: ["Dock Gate & Weighbridge Yard", "Setts-paved customs gate with platform scales, steam-crane ledgers and port police box."],
      longRoom: ["Harbour Manifest & Customs Hall", "Mahogany counters and brass grilles where agents clear bills of lading and freight tariffs."],
      chartRoom: ["Harbormaster's Traffic & Chart Room", "Wall-sized harbour soundings, berth boards, barometer and steam-packet timetables."],
      bondedVault: ["Bonded Transit Vault", "Padlocked brick customs warehouse holding dutiable spirits, coffee and manufactured freight."],
      mouldLoft: ["Shipyard Draughting & Rigging Loft", "Steel-hull blueprints, wire-hawser reels, marine gauges and fitters' workbenches."],
      taproom: ["Seamen's Reading Room & Taproom", "Steam-warmed dockside canteen serving strong coffee, stew and news of outward sailings."],
    },
    posts: [
      ["Customs Inspector", /\bcustoms|inspector|clerk\b/i, "clerk", 3],
      ["Harbormaster", /\bharbormaster|pilot|captain\b/i, "official", 2],
      ["Marine Fitter", /\bshipwright|fitter|dockworker\b/i, "craft", 3],
      ["Port Police", /\bport police|guard\b/i, "guard", 2],
    ],
  },
  {
    family: "modern-port",
    name: "Port Authority & Customs Terminal",
    place: "Rotterdam",
    years: [1970, 2060],
    coin: ["euro", "euros"],
    style: modernPortStyle,
    rooms: {
      forecourt: ["Port Security Gate & Concourse", "Bright concrete arrival plaza with vessel-berth displays and customs inspection lanes."],
      longRoom: ["Customs Clearance & Manifest Hall", "Modern port counters processing digital bills of lading, container seals and duties."],
      chartRoom: ["Vessel Traffic & Chart Control", "Harbour radar plots, electronic sea charts, tide monitors and berth schedules."],
      bondedVault: ["Bonded Inspection Cage", "Restricted high-security customs holding bay for seized and high-duty shipments."],
      mouldLoft: ["Marine Engineering & Supply Bay", "Spare deck winches, synthetic mooring hawsers, life-raft packs and hull schematics."],
      taproom: ["Harbour Crew Canteen", "Glass-fronted port café where tug crews, crane operators and visiting officers grab coffee."],
    },
    posts: [
      ["Customs Inspector", /\bcustoms|inspector\b/i, "clerk", 3],
      ["Port Control Officer", /\bharbormaster|port authority|officer\b/i, "official", 3],
      ["Marine Engineer", /\bshipwright|engineer|dockworker\b/i, "craft", 2],
      ["Port Police", /\bport police|security|guard\b/i, "guard", 2],
    ],
  },
];

function buildHarborAreas(bp: HarborBlueprint, rng: () => number): FairArea[] {
  const flip = rng() < 0.5;
  const forecourt: HarborRoom = {
    kind: "room",
    wide: 68,
    id: "forecourt",
    name: bp.rooms.forecourt[0],
    note: bp.rooms.forecourt[1],
    gate: "s",
    floor: "tile",
    stands: { tags: ["forecourt", "customs"], n: 2 },
    exhibits: ["harbor-weigh-beam", "harbor-signal-flags"],
  };
  const frontRow: HarborRoom[] = [
    {
      kind: "room",
      wide: 36,
      id: "long-room",
      name: bp.rooms.longRoom[0],
      note: bp.rooms.longRoom[1],
      stands: { tags: ["customs", "long-room"], n: 2 },
      exhibits: ["harbor-manifest-desk", "harbor-clearance-chit"],
    },
    {
      kind: "room",
      wide: 32,
      id: "chart-room",
      name: bp.rooms.chartRoom[0],
      note: bp.rooms.chartRoom[1],
      stands: { tags: ["chart-room"], n: 1 },
      exhibits: ["harbor-chart-table"],
    },
  ];
  const backRow: HarborRoom[] = [
    {
      kind: "room",
      wide: 22,
      id: "bonded-vault",
      name: bp.rooms.bondedVault[0],
      note: bp.rooms.bondedVault[1],
      palace: { room: "store" },
      stands: { tags: ["bonded-vault"], n: 1 },
      exhibits: ["harbor-bonded-chests"],
    },
    {
      kind: "room",
      wide: 24,
      id: "mould-loft",
      name: bp.rooms.mouldLoft[0],
      note: bp.rooms.mouldLoft[1],
      stands: { tags: ["mould-loft"], n: 1 },
      exhibits: ["harbor-hull-templates"],
    },
    {
      kind: "room",
      wide: 22,
      id: "taproom",
      name: bp.rooms.taproom[0],
      note: bp.rooms.taproom[1],
      stands: { tags: ["taproom"], n: 1 },
      exhibits: ["harbor-taproom-hearth"],
    },
  ];
  return setOutHarbor([
    { deep: 22, slots: [forecourt] },
    { deep: 20, slots: flip ? [...frontRow].reverse() : frontRow },
    { deep: 20, slots: flip ? [...backRow].reverse() : backRow },
  ]);
}

export const plannedHarborComplexes: readonly Fair[] = BLUEPRINTS.flatMap((bp) =>
  Array.from({ length: 2 }, (_, variant): Fair => {
    const rng = rngOf("harbor-complex", bp.family, variant);
    return {
      id: `harbor-${bp.family}-${variant}`,
      harbor: bp.family,
      name: bp.name,
      city: bp.place,
      place: bp.place,
      where: [-180, -90, 180, 90],
      years: bp.years,
      entry: "forecourt",
      look: "palace",
      palace: bp.style,
      scale: 1,
      areas: buildHarborAreas(bp, rng),
      finds: harborFinds,
      ticket: 0,
      coin: bp.coin,
      generated: true,
      prompt: /\b(custom house|customs house|harbormaster|harbourmaster|dogana|shibosi|portorium|shahbandar|port authority|naval arsenal|dockyard office)\b/i,
      posts: bp.posts,
      role: "Visitor",
      words: {
        short: "",
        enter: `the waterfront court of ${bp.name}.`,
      },
    };
  }),
);

/** Deterministically pick one of the seeded Customs House & Dockyard complexes for a port family. */
export function harborVenueFor(family: PortFamilyId, seed: string): Fair {
  const pool = plannedHarborComplexes.filter((f) => f.harbor === family);
  return pool[Math.floor(random(seed, "harbor-venue", family) * pool.length)] ?? plannedHarborComplexes[0];
}

/** Which chamber of a harbor customs/dockyard complex a profession enters by. */
export function harborRoomForRole(role = ""): string {
  const r = role.toLowerCase();
  if (/shipwright|boatwright|rigger|sailmaker|fitter/.test(r)) return "mould-loft";
  if (/harbormaster|harbourmaster|pilot|captain|navigator/.test(r)) return "chart-room";
  if (/customs|gauger|collector|clerk|officer|inspector|shahbandar|dogana/.test(r)) return "long-room";
  if (/sailor|mariner|seaman|stevedore|dockworker/.test(r)) return "taproom";
  return "forecourt";
}
