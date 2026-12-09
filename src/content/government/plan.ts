/** Procedural multi-area government & ceremonial complexes built on the shared Fair architecture.
 *
 * Each of the 10 regional/era government families expands into 4 seeded 6-8-area complexes
 * (40 procedural layouts total) with ceremonial forecourt, grand rotunda/hypostyle hall,
 * assembly/audience chamber (`govassembly` station), state archive/chancery (`govarchive` station),
 * treasury vault, guard room, and formal rear garden terrace.
 */
import { setOutRows, type RoomRow } from "../../world/room-rows";
import { random, rngOf } from "../../core/random";
import type { Fair, FairArea, FairPost } from "../fairs/types";
import type { GovComplexId } from "../settlements/government";
import {
  chinesePalace,
  CINNABAR,
  CRIMSON,
  EGYPTIAN_BLUE,
  egyptianPalace,
  federal,
  IMPERIAL_YELLOW,
  islamicPalace,
  louisQuatorze,
  MALACHITE,
  mexicaPalace,
  OCHRE,
  OLD_GOLD,
  PLASTER,
  RED_OCHRE,
  romanHouse,
  ROYAL_BLUE,
  SAGE,
  SANDSTONE,
  TEZONTLE,
  TILE_BLUE,
  TURKEY_RED,
  victorianState,
  WALNUT,
  WHITE_PAINT,
  type PalaceStyle,
} from "../palaces/styles";
import { govFinds } from "./finds";

type GovRoom = Omit<FairArea, "at" | "kind" | "basis"> & {
  kind: "room" | "yard" | "garden";
  wide: number;
  deep?: number;
  hold?: "s";
  basis?: FairArea["basis"];
};
type Slot = RoomRow<GovRoom>["slots"][number];

const pick = <T,>(rng: () => number, list: readonly T[]) => list[Math.floor(rng() * list.length)];

function setOutGov(rows: RoomRow<GovRoom>[]): FairArea[] {
  const out: FairArea[] = [];
  setOutRows(rows, 68, ({ wide, deep, hold, kind, ...rest }, x, y, w, d) =>
    out.push({
      basis: "inferred",
      floor: "parquet",
      ...rest,
      kind: kind === "room" ? "gallery" : "court",
      rustic: kind === "yard" || undefined,
      at: [x, y, w, d],
    }),
  );
  return out;
}

const modernCivicStyle: PalaceStyle = {
  ...federal,
  wall: WHITE_PAINT,
  trim: PLASTER,
  stone: WHITE_PAINT,
  cloth: ROYAL_BLUE,
  field: PLASTER,
  floor: "marble",
  bays: ["window", "panel", "window", "mirror"],
};

const colonialGovStyle: PalaceStyle = {
  ...victorianState,
  wall: PLASTER,
  trim: RED_OCHRE,
  frame: WALNUT,
  stone: TILE_BLUE,
  cloth: CRIMSON,
  field: OCHRE,
  floor: "flags",
  bays: ["arch", "window", "panel", "arch"],
};

const africanRoyalStyle: PalaceStyle = {
  ...islamicPalace,
  wall: SANDSTONE,
  trim: RED_OCHRE,
  stone: TEZONTLE,
  cloth: OLD_GOLD,
  field: OCHRE,
  floor: "earth",
  bays: ["bands", "arch", "bands", "lattice"],
};

type GovFamilyBlueprint = {
  id: GovComplexId;
  name: string;
  place: string;
  years: readonly [number, number];
  coin: readonly [string, string];
  style: PalaceStyle;
  cloths: readonly (typeof ROYAL_BLUE)[];
  fountain?: "basin";
  rusticCourt?: boolean;
  people: {
    crowd: readonly string[];
    clerks: readonly string[];
    guards: readonly string[];
    treasury: readonly string[];
  };
  rooms: {
    forecourt: readonly [string, string];
    rotunda: readonly [string, string];
    assembly: readonly [string, string];
    archive: readonly [string, string];
    treasury: readonly [string, string];
    guard: readonly [string, string];
    gallery: readonly [string, string];
    garden: readonly [string, string];
  };
  posts: readonly FairPost[];
};

const BLUEPRINTS: readonly GovFamilyBlueprint[] = [
  {
    id: "capitol-mall",
    name: "the Capitol & Federal Precinct",
    place: "city-washington-d-c",
    years: [1790, 2060],
    coin: ["dollar", "dollars"],
    style: federal,
    cloths: [ROYAL_BLUE, CRIMSON, SAGE],
    fountain: "basin",
    people: {
      crowd: ["gov-deputy", "gov-official", "gov-journalist", "gov-petitioner", "gov-clerk"],
      clerks: ["gov-clerk", "gov-archivist", "gov-journalist"],
      guards: ["gov-guard", "gov-guard"],
      treasury: ["gov-treasurer", "gov-clerk"],
    },
    rooms: {
      forecourt: ["the Capitol Terrace", "Broad marble steps and promenade walks overlooking the green mall and reflecting pool."],
      rotunda: ["the Grand Rotunda", "Soaring marble piers rise beneath the dome; bronze founders and state maps line the circular floor."],
      assembly: ["the Legislative Chamber", "Tiered desks curve toward the speaker's rostrum where bills, budgets, and treaties are debated aloud."],
      archive: ["the Hall of Records", "Tall oak cases hold engrossed statutes, census folios, and wax-sealed treaties under clerk supervision."],
      treasury: ["the Treasury Chamber", "Assayed bullion chests, bond ledgers, and revenue accounts kept under double lock."],
      guard: ["the Sergeant's Post", "Uniformed guards check gallery passes and keep order along the public portico."],
      gallery: ["the Statuary Corridor", "Echoing marble arches where legislators, correspondents, and petitioners trade quiet words between votes."],
      garden: ["the West Mall Terrace", "Clipped lawns, carved stone urns, and shaded walks looking out over the ceremonial basin."],
    },
    posts: [
      ["Representative", /\b(representative|congressman|congresswoman|legislator|lawmaker)\b/, "statesman", 1],
      ["Government Clerk", /\b(government clerk|federal clerk|chancery clerk|clerk)\b/, "civil-servant", 2],
      ["Archivist", /\b(archivist|keeper of records)\b/, "scholar", 1],
      ["Capitol Guard", /\b(capitol guard|ceremonial guard|guard)\b/, "soldier", 1],
    ],
  },
  {
    id: "beaux-arts-palais",
    name: "the Palais d'État",
    place: "paris",
    years: [1750, 2060],
    coin: ["franc", "francs"],
    style: louisQuatorze,
    cloths: [CRIMSON, ROYAL_BLUE, OLD_GOLD],
    fountain: "basin",
    people: {
      crowd: ["gov-official", "gov-deputy", "gov-journalist", "gov-petitioner", "gov-clerk"],
      clerks: ["gov-clerk", "gov-archivist", "gov-official"],
      guards: ["gov-guard", "gov-guard"],
      treasury: ["gov-treasurer", "gov-clerk"],
    },
    rooms: {
      forecourt: ["the Cour d'Honneur", "Checkered limestone paving inside gilded iron gates where ministerial carriages draw up."],
      rotunda: ["the Salle des Pas Perdus", "Mirrored limestone bays and tall windows where deputies, journalists, and diplomats confer."],
      assembly: ["the Chamber of Deputies", "Velvet benches rise around the tribune where ministers answer sharp questions from the floor."],
      archive: ["the Chancellery & Archives", "Row upon row of ribbon-tied ministerial dossiers, gazettes, and diplomatic dispatches."],
      treasury: ["the Ministry of Finance", "Tall ledgers of customs duties, public bonds, and municipal appropriations."],
      guard: ["the Garde Républicaine Post", "Ceremonial sentries stand beneath the pedimented vestibule arch."],
      gallery: ["the Diplomatic Gallery", "Gilded mirrors and state portraits framing the passage between ministries."],
      garden: ["the Parterre Terrace", "Clipped boxwood, gravel walks, and a stone fountain basin behind the palace facade."],
    },
    posts: [
      ["Deputy", /\b(deputy|minister|statesman|diplomat)\b/, "statesman", 1],
      ["Ministry Clerk", /\b(ministry clerk|civil servant|clerk|secretary)\b/, "civil-servant", 2],
      ["State Archivist", /\b(archivist|librarian)\b/, "scholar", 1],
      ["Palais Guard", /\b(palais guard|republican guard|guard)\b/, "soldier", 1],
    ],
  },
  {
    id: "egyptian-karnak",
    name: "the Great Royal Temple-Palace Precinct",
    place: "city-luxor",
    years: [-2600, -30],
    coin: ["deben", "deben"],
    style: egyptianPalace,
    cloths: [EGYPTIAN_BLUE, CINNABAR, OCHRE],
    fountain: "basin",
    people: {
      crowd: ["gov-priest-official", "gov-scribe", "gov-official", "gov-petitioner"],
      clerks: ["gov-scribe", "gov-archivist", "gov-priest-official"],
      guards: ["gov-guard", "gov-guard"],
      treasury: ["gov-treasurer", "gov-scribe"],
    },
    rooms: {
      forecourt: ["the Pylon Forecourt", "Sun-baked sandstone flags inside the towering painted pylon, scented with frankincense and myrrh."],
      rotunda: ["the Great Hypostyle Hall", "A forest of painted papyrus columns filtering high clerestory shafts across carved relief walls."],
      assembly: ["the Hall of Royal Audience", "The vizier and royal council hear nomes' petitions, grain levies, and canal decrees from the raised dais."],
      archive: ["the House of Life", "Cool shaded colonnades lined with papyrus rolls, Nile flood tallies, star tables, and royal cartouches."],
      treasury: ["the White House Treasury", "Sealed jars of Nubian gold dust, copper rings, linen bolts, and grain tallies from Upper and Lower Egypt."],
      guard: ["the Medjay Gatehouse", "Bronze-speared precinct guards watching the threshold between town and temenos."],
      gallery: ["the Processional Colonnade", "Carved limestone pillars recording royal jubilees and border treaties."],
      garden: ["the Sacred Lake Terrace", "Stepped turquoise water bordered by date palms and papyrus reeds where priests draw morning ablutions."],
    },
    posts: [
      ["Royal Scribe", /\b(royal scribe|scribe|vizier's scribe)\b/, "scribe", 2],
      ["Temple Steward", /\b(temple steward|high priest|overseer)\b/, "high-priest", 1],
      ["Nomarch Official", /\b(vizier|nomarch|magistrate|official)\b/, "statesman", 1],
      ["Precinct Guard", /\b(medjay|temple guard|guard)\b/, "soldier", 1],
    ],
  },
  {
    id: "imperial-sinitic",
    name: "the Imperial City & Outer Court",
    place: "beijing",
    years: [-200, 1915],
    coin: ["tael", "taels"],
    style: chinesePalace,
    cloths: [IMPERIAL_YELLOW, CINNABAR, ROYAL_BLUE],
    fountain: "basin",
    people: {
      crowd: ["gov-official", "gov-scribe", "gov-petitioner", "gov-clerk"],
      clerks: ["gov-archivist", "gov-scribe", "gov-clerk"],
      guards: ["gov-guard", "gov-guard"],
      treasury: ["gov-treasurer", "gov-scribe"],
    },
    rooms: {
      forecourt: ["the Outer Marble Court", "Wide white stone paving beyond the bridged water canal, where ranked officials assemble before dawn."],
      rotunda: ["the Hall of Supreme Audience", "Vermilion columns and gilded lattice doors opening onto the raised imperial audience terrace."],
      assembly: ["the Grand Council Hall", "Senior ministers and provincial censors weigh memorials on granaries, river dikes, and border garrisons."],
      archive: ["the Grand Secretariat Archive", "Lacquer chests of brush-written memorials, imperial edicts, and cadastral maps stamped in cinnabar seal paste."],
      treasury: ["the Board of Revenue Vault", "Weighed silver sycee ingots, tribute silk rolls, and provincial grain tallies."],
      guard: ["the Meridian Gate Watch", "Armoured banner guards inspecting ivory pass tablets at the red-lacquer threshold."],
      gallery: ["the Covered Vermilion Corridor", "Painted beams shielding hurrying clerks and messengers from rain and sun."],
      garden: ["the Pine & Stone Court", "Twisted pines, scholar rocks, and a quiet basin behind the council pavilions."],
    },
    posts: [
      ["Mandarin Official", /\b(mandarin|magistrate|censor|minister|official)\b/, "statesman", 2],
      ["Imperial Clerk", /\b(secretariat clerk|clerk|scribe)\b/, "civil-servant", 2],
      ["Court Archivist", /\b(archivist|historian|scholar)\b/, "scholar", 1],
      ["Banner Guard", /\b(imperial guard|banner guard|guard)\b/, "soldier", 1],
    ],
  },
  {
    id: "classical-forum",
    name: "the Monumental Forum & Curia",
    place: "rome",
    years: [-500, 600],
    coin: ["sestertius", "sestertii"],
    style: romanHouse,
    cloths: [CINNABAR, OCHRE, EGYPTIAN_BLUE],
    fountain: "basin",
    people: {
      crowd: ["gov-deputy", "gov-official", "gov-petitioner", "gov-scribe"],
      clerks: ["gov-scribe", "gov-archivist", "gov-clerk"],
      guards: ["gov-guard", "gov-guard"],
      treasury: ["gov-treasurer", "gov-scribe"],
    },
    rooms: {
      forecourt: ["the Forum Forecourt", "Sunlit travertine slabs framed by marble colonnades and bronze statues of past magistrates."],
      rotunda: ["the Civic Basilica", "A soaring timber-roofed hall of marble columns where courts sit and citizens gather out of the rain."],
      assembly: ["the Curia & Council Hall", "Stepped marble benches facing the presiding magistrate's dais and speaker's rostrum."],
      archive: ["the Tabularium", "Vaulted stone chambers storing bronze law tablets, census rolls, and public contracts."],
      treasury: ["the Aerarium Treasury", "Guarded iron chests holding silver coin, bullion bars, and customs accounts."],
      guard: ["the Lictors' Vestibule", "Civic attendants and guards keeping the council doors during formal sessions."],
      gallery: ["the Colonnaded Stoa", "Cool shaded portico where advocates, merchants, and citizens debate the day's edicts."],
      garden: ["the Peristyle Court", "Bay laurels, cypresses, and a splashing marble basin behind the basilica."],
    },
    posts: [
      ["Senator", /\b(senator|magistrate|aedile|archon|councillor)\b/, "statesman", 2],
      ["Public Scribe", /\b(scribe|notary|clerk)\b/, "scribe", 2],
      ["Tabularium Archivist", /\b(archivist|keeper)\b/, "scholar", 1],
      ["Civic Guard", /\b(lictor|vigiles|guard)\b/, "soldier", 1],
    ],
  },
  {
    id: "imperial-divan",
    name: "the Imperial Divan & Charbagh",
    place: "istanbul",
    years: [650, 1925],
    coin: ["dirham", "dirhams"],
    style: islamicPalace,
    cloths: [TURKEY_RED, ROYAL_BLUE, MALACHITE],
    fountain: "basin",
    people: {
      crowd: ["gov-official", "gov-scribe", "gov-petitioner", "gov-deputy"],
      clerks: ["gov-scribe", "gov-archivist", "gov-clerk"],
      guards: ["gov-guard", "gov-guard"],
      treasury: ["gov-treasurer", "gov-scribe"],
    },
    rooms: {
      forecourt: ["the Gate of Felicity Court", "Tiled arcades and shaded cypress walks opening beneath the soaring turquoise iwan."],
      rotunda: ["the Hall of Petitions", "Domed mosaic arches where envoys, governors, and guild heads await summons."],
      assembly: ["the Imperial Divan", "Low cushioned benches beneath carved lattice galleries where the vizier's council debates decrees."],
      archive: ["the Chancellery of Seals", "Calligraphers and clerks drawing imperial monograms onto firman decrees and land registers."],
      treasury: ["the Imperial Treasury Vault", "Assayed gold dinars, silk robes of honour, and provincial tax accounts."],
      guard: ["the Gatehouse Guardroom", "Halberdiers and palace guards keeping watch beside the brass-studded doors."],
      gallery: ["the Tiled Cloister", "Cool geometric tilework linking the council court to the vizier's offices."],
      garden: ["the Charbagh Paradise Court", "Four-fold lawns quartered by turquoise water channels, orange trees, and a central marble fountain."],
    },
    posts: [
      ["Divan Minister", /\b(vizier|qadi|minister|pasha|official)\b/, "statesman", 1],
      ["Chancery Scribe", /\b(scribe|calligrapher|clerk|secretary)\b/, "scribe", 2],
      ["Keeper of Registers", /\b(archivist|scholar)\b/, "scholar", 1],
      ["Imperial Guard", /\b(janissary|palace guard|guard)\b/, "soldier", 1],
    ],
  },
  {
    id: "meso-ceremonial",
    name: "the Great Ceremonial Precinct",
    place: "mexico-city",
    years: [-300, 1535],
    coin: ["cacao bean", "cacao beans"],
    style: mexicaPalace,
    cloths: [CINNABAR, MALACHITE, OCHRE],
    people: {
      crowd: ["gov-official", "gov-priest-official", "gov-scribe", "gov-petitioner"],
      clerks: ["gov-scribe", "gov-archivist"],
      guards: ["gov-guard", "gov-guard"],
      treasury: ["gov-treasurer", "gov-scribe"],
    },
    rooms: {
      forecourt: ["the Coatepantli Plaza", "White lime-plastered flagstones inside the carved wall, bright with copal smoke and marigold garlands."],
      rotunda: ["the Hall of the Eagle Council", "Painted stucco piers and woven mats where lords and emissaries gather before audience."],
      assembly: ["the Royal Council Dais", "Judges and council elders settle town disputes, canal levies, and tribute obligations."],
      archive: ["the Amoxcalli (House of Codices)", "Painted bark-paper tribute rolls, calendar counts, and town boundary maps kept by master scribes."],
      treasury: ["the Tribute Storehouses", "Stacked cotton mantles, cacao loads, jade beads, and featherwork tallied from subject towns."],
      guard: ["the Warrior Watch House", "Feathered shield-bearers guarding the inner causeway gate."],
      gallery: ["the Painted Portico", "Red-and-ochre frieze corridors running between the council court and storehouses."],
      garden: ["the Terraced Botanical Court", "Stone planters of medicinal herbs, cacao, and bright marigolds tended beside a water basin."],
    },
    posts: [
      ["Council Noble", /\b(tlatoani|noble|judge|council|official)\b/, "statesman", 1],
      ["Codex Scribe", /\b(tlacuilo|scribe|codex)\b/, "scribe", 2],
      ["Temple Steward", /\b(priest|steward)\b/, "high-priest", 1],
      ["Precinct Warrior", /\b(warrior|guard)\b/, "soldier", 1],
    ],
  },
  {
    id: "modern-civic",
    name: "the National Civic Plaza & Assembly",
    place: "city-brasilia",
    years: [1946, 2060],
    coin: ["dollar", "dollars"],
    style: modernCivicStyle,
    cloths: [ROYAL_BLUE, SAGE, CRIMSON],
    fountain: "basin",
    people: {
      crowd: ["gov-deputy", "gov-official", "gov-journalist", "gov-petitioner", "gov-clerk"],
      clerks: ["gov-clerk", "gov-archivist", "gov-journalist"],
      guards: ["gov-guard", "gov-guard"],
      treasury: ["gov-treasurer", "gov-clerk"],
    },
    rooms: {
      forecourt: ["the Mirror Pool Esplanade", "Sunlit travertine slabs spanning a minimalist reflecting pool framed by sculpted white concrete arches."],
      rotunda: ["the Glass Atrium Hall", "Daylight pours through floor-to-ceiling glass onto terrazzo floors, civic art, and bustling delegation tables."],
      assembly: ["the Plenary Chamber", "Sweeping curved tiers and acoustic baffles surrounding the speaker's rostrum and live press gallery."],
      archive: ["the National Documentation Wing", "Climate-controlled statute vaults, digital indexes, and reference tables for researchers and clerks."],
      treasury: ["the Budget & Planning Office", "Economic charts, municipal allocations, and public-works contracts laid out across long tables."],
      guard: ["the Security Desk", "Uniformed civic officers greeting visitors and issuing gallery badges at the glass entrance."],
      gallery: ["the Press & Delegates' Concourse", "Bright modernist walkway where correspondents, civil servants, and citizens intersect."],
      garden: ["the Sculpture Terrace", "Geometric lawns, architectural concrete planters, and shade trees overlooking the city skyline."],
    },
    posts: [
      ["Parliamentarian", /\b(parliamentarian|senator|mp|deputy|minister|diplomat)\b/, "statesman", 1],
      ["Civil Servant", /\b(civil servant|analyst|clerk|officer)\b/, "civil-servant", 2],
      ["Press Reporter", /\b(journalist|reporter|correspondent)\b/, "journalist", 1],
      ["Civic Guard", /\b(security|guard)\b/, "soldier", 1],
    ],
  },
  {
    id: "civic-colonial",
    name: "the Palacio de Gobierno & Cabildo",
    place: "mexico-city",
    years: [1535, 1950],
    coin: ["peso", "pesos"],
    style: colonialGovStyle,
    cloths: [CRIMSON, ROYAL_BLUE, OLD_GOLD],
    fountain: "basin",
    people: {
      crowd: ["gov-official", "gov-deputy", "gov-petitioner", "gov-clerk"],
      clerks: ["gov-clerk", "gov-archivist", "gov-scribe"],
      guards: ["gov-guard", "gov-guard"],
      treasury: ["gov-treasurer", "gov-clerk"],
    },
    rooms: {
      forecourt: ["the Plaza Portales", "Sun-warmed ochre arches and wrought-iron balconies shading citizens waiting for municipal business."],
      rotunda: ["the Grand Stair Hall", "Painted vaults and tiled wainscoting rising above the central courtyard arcade."],
      assembly: ["the Cabildo Council Hall", "Carved mahogany benches and portraits where aldermen and governors vote on public works and tariffs."],
      archive: ["the Notary & Royal Archive", "Bound leather volumes of land grants, shipping manifests, and municipal ordinances."],
      treasury: ["the Real Hacienda (Treasury)", "Strongboxes of stamped silver coin and customs manifests from the ports."],
      guard: ["the Palacio Gatehouse", "Sentries posted beside the iron-studded cedar entrance beneath the clock tower."],
      gallery: ["the Upper Balcony Gallery", "Breezy arched walk looking down over the fountain courtyard and plaza."],
      garden: ["the Patio de los Naranjos", "Tiled paths, potted palms, citrus trees, and a carved stone fountain cooling the inner court."],
    },
    posts: [
      ["Governor's Aide", /\b(governor|alcalde|magistrate|minister|official)\b/, "statesman", 1],
      ["Cabildo Clerk", /\b(notary|clerk|secretary)\b/, "civil-servant", 2],
      ["Archivist", /\b(archivist|chronicler)\b/, "scholar", 1],
      ["Palacio Guard", /\b(guard|sentry)\b/, "soldier", 1],
    ],
  },
  {
    id: "african-royal",
    name: "the Great Royal & Civic Court",
    place: "city-timbuktu",
    years: [750, 1915],
    coin: ["cowrie", "cowries"],
    style: africanRoyalStyle,
    cloths: [OLD_GOLD, CRIMSON, ROYAL_BLUE],
    rusticCourt: true,
    people: {
      crowd: ["gov-official", "gov-deputy", "gov-petitioner", "gov-scribe"],
      clerks: ["gov-scribe", "gov-archivist"],
      guards: ["gov-guard", "gov-guard"],
      treasury: ["gov-treasurer", "gov-scribe"],
    },
    rooms: {
      forecourt: ["the Outer Assembly Court", "Swept golden earth framed by towering buttressed walls where envoys and townsfolk gather under shade awnings."],
      rotunda: ["the Pillared Audience Hall", "Cool thick earthen piers and woven mats where court officials receive regional delegates."],
      assembly: ["the Council of Elders Hall", "Titleholders, judges, and guild spokesmen weigh trade treaties, caravan protection, and town law."],
      archive: ["the Court Manuscript Room", "Leather-wrapped bundles of chronicles, legal rulings, and diplomatic letters tended by court scholars."],
      treasury: ["the Royal Treasury & Tribute Vault", "Stacked salt slabs, indigo textiles, gold weights, and cowrie stores tallied by the treasurer."],
      guard: ["the Gate Tower Watch", "Spearmen and watch captains stationed beneath the main earthen gatehouse."],
      gallery: ["the Shaded Veranda", "Deep arched loggia running along the inner court out of the midday glare."],
      garden: ["the Inner Shade Court", "Acacias, water jars, and quiet earthen benches behind the council hall."],
    },
    posts: [
      ["Titleholder", /\b(chief|emir|oba|minister|elder|magistrate|official)\b/, "statesman", 1],
      ["Court Scholar", /\b(scholar|scribe|qadi|chronicler)\b/, "scribe", 2],
      ["Treasury Steward", /\b(treasurer|steward)\b/, "banker", 1],
      ["Royal Guard", /\b(guard|spearman)\b/, "soldier", 1],
    ],
  },
];

function buildGovAreas(bp: GovFamilyBlueprint, rng: () => number): FairArea[] {
  const cloth = pick(rng, bp.cloths);
  const flip = rng() < 0.5;
  const none = { tags: [] as string[], n: 0 };
  const room = (
    id: keyof GovFamilyBlueprint["rooms"],
    wide: number,
    opens: string[] | undefined,
    palace: Partial<PalaceStyle>,
    more: Partial<GovRoom> = {},
  ): GovRoom => ({
    kind: "room",
    wide,
    id,
    name: bp.rooms[id][0],
    note: bp.rooms[id][1],
    opens,
    palace: { cloth, ...palace },
    stands: none,
    people: bp.people.crowd.slice(0, 4),
    ...more,
  });

  const frontWing: Slot[] = [
    room("guard", 18, ["forecourt", "rotunda"], { room: "guard" }, { people: bp.people.guards, exhibits: ["gov-ceremonial-brazier"] }),
    room("rotunda", 34 + 4 * Math.floor(rng() * 3), ["forecourt", "assembly", "archive", "treasury", "gallery", "guard"], { room: "vestibule" }, {
      people: bp.people.crowd,
      stands: { tags: ["rotunda"], n: 2 },
      exhibits: ["gov-charter-case", "gov-realm-map"],
    }),
    room("treasury", 22, ["rotunda", "archive"], { room: "store" }, {
      people: bp.people.treasury,
      stands: { tags: ["treasury"], n: 2 },
      exhibits: ["gov-treasury-chest", "gov-bullion-ingots"],
    }),
  ];

  const mainRow: Slot[] = [
    room("archive", 26 + 2 * Math.floor(rng() * 3), ["rotunda", "treasury", "garden"], { room: "office" }, {
      people: bp.people.clerks,
      stands: { tags: ["archive"], n: 2 },
      exhibits: ["gov-station-archive", "gov-sealed-scrolls"],
    }),
    room("assembly", 34 + 4 * Math.floor(rng() * 3), ["rotunda", "gallery", "garden"], { room: "assembly" }, {
      people: [...bp.people.crowd, "gov-guard"],
      stands: { tags: ["assembly"], n: 1 },
      exhibits: ["gov-station-rostrum", "gov-portrait-gallery"],
    }),
    room("gallery", 22, ["rotunda", "assembly", "garden"], { room: "gallery" }, {
      people: bp.people.crowd.slice(0, 4),
      stands: { tags: ["chancery"], n: 1 },
      exhibits: ["gov-state-clock"],
    }),
  ];

  const forecourt: GovRoom = {
    kind: bp.rusticCourt ? "yard" : "garden",
    wide: 82,
    id: "forecourt",
    name: bp.rooms.forecourt[0],
    note: bp.rooms.forecourt[1],
    gate: "s",
    fountain: bp.fountain,
    stands: { tags: ["forecourt"], n: 2 },
    exhibits: ["gov-civic-statue"],
    people: [...bp.people.guards, ...bp.people.crowd.slice(0, 3)],
  };

  const rearGarden: GovRoom = {
    kind: bp.rusticCourt ? "yard" : "garden",
    wide: 82,
    id: "garden",
    name: bp.rooms.garden[0],
    note: bp.rooms.garden[1],
    fountain: bp.fountain,
    stands: { tags: ["garden"], n: 2 },
    exhibits: ["gov-ceremonial-urn"],
    people: bp.people.crowd.slice(1, 5),
  };

  return setOutGov([
    { deep: 26, slots: [forecourt] },
    { deep: 20, slots: flip ? [...frontWing].reverse() : frontWing },
    { deep: 24, slots: flip ? [...mainRow].reverse() : mainRow },
    { deep: 24, slots: [rearGarden] },
  ]);
}

export const plannedGovComplexes: readonly Fair[] = BLUEPRINTS.flatMap((bp) =>
  Array.from({ length: 4 }, (_, variant): Fair => {
    const rng = rngOf("gov-complex", bp.id, variant);
    return {
      id: `gov-${bp.id}-${variant}`,
      gov: bp.id,
      name: bp.name,
      city: bp.place,
      place: bp.place,
      where: [-180, -90, 180, 90],
      years: bp.years,
      entry: "forecourt",
      look: "palace",
      palace: bp.style,
      scale: 1,
      areas: buildGovAreas(bp, rng),
      finds: govFinds,
      ticket: 0,
      coin: bp.coin,
      generated: true,
      prompt: /\b(capitol|parliament|senate hall|ministry|chancellery|palais d'etat|palacio de gobierno|imperial divan|house of life|tabularium|curia)\b/i,
      posts: bp.posts,
      role: "Visitor",
      words: {
        short: "",
        enter: `the public court of ${bp.name}.`,
      },
    };
  }),
);

/** Deterministically pick one of the 4 seeded multi-area plans for a placed government district building. */
export function govVenueFor(govId: GovComplexId, seed: string): Fair {
  const pool = plannedGovComplexes.filter((f) => f.gov === govId);
  return pool[Math.floor(random(seed, "gov-venue", govId) * pool.length)] ?? plannedGovComplexes[0];
}

/** Which chamber of a government complex a wing door or civic profession leads into. */
export function govRoomForRole(role = ""): string {
  const r = role.toLowerCase();
  if (/archivist|clerk|scribe|notary|secretary|scholar|chronicler/.test(r)) return "archive";
  if (/treasur|banker|finance|tax|steward/.test(r)) return "treasury";
  if (/senator|deputy|minister|governor|magistrate|official|mandarin|vizier|statesman|diplomat|alcalde|representative|parliament/.test(r)) return "assembly";
  if (/guard|sentry|soldier|medjay|janissary|lictor|warrior/.test(r)) return "guard";
  if (/journalist|reporter|correspondent/.test(r)) return "gallery";
  return "forecourt";
}
