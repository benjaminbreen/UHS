import { lifeway, westernZhouFarm } from "../settlements/lifeways";
import { resolveCharacterContext } from "../characters/resolve";
import { characterName, generateCharacter } from "../characters/generate";
import { treeMix } from "../ecology/vegetation";
import { civicProfile } from "../settlements/civic";
import { packTemplates } from "../legacy-packs";
import { landscapes } from "../graphics/landscapes";
import {
  andeanRegionalHouses,
  eastAsianRegionalHouses,
  mesoamericanRegionalHouses,
  steppeRegionalHouses,
  lifewayHouses,
  romanRegionalHouses,
  southAsianRegionalHouses,
  vernacularHouses,
  westAsianRegionalHouses,
} from "../graphics/regional-houses";
import { formatHistoricalYear } from "../../core/calendar";
import { mediterraneanInsulaFrames } from "../graphics/mediterranean-buildings";
import { casaHouses, casaLook } from "../graphics/iberian-houses";
import { euroHouses, euroLook } from "../graphics/european-houses";
import { bazaarHouses } from "../graphics/bazaar-houses";
import { straitsHouses } from "../graphics/straits-houses";
import type { Pack } from "../../core/types";
import type { WorldSetting } from "./types";
import { historyRegistry, resolveHistory } from "../history";
const namesByCulture: Partial<Record<WorldSetting["culture"], string[]>> = {
  "east-asian": ["Lin", "Mei", "Shen", "Lan", "Zhen", "Yu"],
  "southeast-asian": ["Mya", "Hla", "Min", "Aye", "Tun", "Nwe"],
  "south-asian": ["Deva", "Mira", "Ravi", "Tara", "Nanda", "Lila"],
  "north-african-west-asian": [
    "Hasan",
    "Maryam",
    "Yusuf",
    "Layla",
    "Salim",
    "Amina",
  ],
  "inner-eurasian": ["Altan", "Saran", "Batu", "Oyu", "Temur", "Nara"],
};
/** Street facades for a city of 1700 to 1899, by region and decade. These are
 * full model frames, not kit bases; the urban planner passes them through. */
export function periodBuildings(setting: WorldSetting): string[] {
  const { year, culture, lon, lat } = setting;
  if (year < 1700 || year >= 1900) return [];
  if (setting.settlement !== "city" && setting.settlement !== "port") return [];
  if (casaLook(setting) || euroLook(setting)) return [];
  // Iceland and the Faroes built in turf, not brick terraces.
  if (lon < -5 && lon > -30 && lat >= 60) return [];
  const victorian = year >= 1840;
  if (culture === "european" && lon < -30)
    return year < 1830
      ? [
          "federal-house",
          "georgian-townhouse",
          "georgian-shop",
          "georgian-stone-house",
        ]
      : [
          "brownstone",
          "brownstone-pair",
          "italianate-row",
          "greek-revival",
          "mansard-house",
          "victorian-shop",
          "victorian-grocer",
          ...(year >= 1860
            ? ["tenement-storefront", "tenement-walkup", "cast-iron-warehouse"]
            : []),
        ];
  if (culture === "european")
    return [
      "georgian-townhouse",
      "georgian-terrace",
      "georgian-stone-house",
      "georgian-shop",
      ...(year >= 1800 ? ["regency-terrace"] : []),
      ...(victorian
        ? [
            "victorian-shop",
            "victorian-grocer",
            "mansard-house",
            "cast-iron-warehouse",
          ]
        : []),
    ];
  if (culture === "east-asian") {
    const japan = lat > 30 && lat < 46 && (lon > 131 || (lon > 129.4 && lat < 35));
    if (japan)
      return [
        "machiya",
        "machiya-b",
        "machiya-shop",
        ...(year >= 1870 ? ["giyofu-house"] : []),
      ];
    // Joseon and Qing cities stay with the houses their regions already build.
    return [];
  }
  // South Asian cities stay with their courtyard houses: bungalows and
  // shophouses belonged to cantonments and civil lines, not the old city.
  return [];
}

/** Street facades for a city of 1900 on. The concrete block is everywhere by
 * then, but it is not the whole street anywhere: a shophouse arcade runs
 * across monsoon Asia, a balconied walk-up around the Mediterranean and in
 * Latin America, a corrugated veranda house wherever the rain is heavy. */
function modernFlatFrontKit(setting: WorldSetting): string[] {
  const { culture, climate, settlement } = setting;
  const wet = climate === "tropical" || climate === "monsoon";
  const asia =
    culture === "southeast-asian" ||
    culture === "east-asian" ||
    culture === "south-asian";
  const walkup =
    culture === "european" ||
    culture === "north-african-west-asian" ||
    culture === "andean" ||
    culture === "mesoamerican";
  return [
    "modern-shop",
    "modern-apartment",
    ...(asia ? ["modern-shophouse"] : []),
    ...(walkup ? ["modern-walkup"] : []),
    ...(wet ? ["modern-kampung"] : []),
    ...(settlement === "city" ? ["modern-office"] : []),
  ];
}

/** Before iron: the house a region's first farmers and herders built.
 * The round daub-and-thatch house is the fallback, because some version of
 * it stood on every inhabited continent; the rest are the forms the
 * excavated record is clearest about. Inferred and illustrative. */
function prehistoricBuildings(setting: WorldSetting): string[] | undefined {
  const { year, culture, climate, architecture, lon, lat } = setting;
  if (westernZhouFarm(setting))
    return ["small-0", "small-1", "medium-0"].map((v) => `eastasian-house-early-chinese-${v}`);
  if (year >= -800) return;
  const round = [
    "house-round-0",
    "house-round-1",
    "house-round-2",
    "house-round-gold-medium-0",
    "house-round-gold-medium-1",
    "house-round-gold-large-0",
  ];
  const mudbrick = [
    "house-mudbrick-ob-0",
    "house-mudbrick-ob-1",
    "house-mudbrick-ob-2",
    "house-mudbrick-ob-3",
    "house-mudbrick-ob-4",
    "house-mudbrick-ob-gold-medium-0",
    "house-mudbrick-ob-gold-medium-1",
    "house-mudbrick-ob-gold-large-0",
  ];
  // Each region's own early house where the excavations show one: the
  // roof-entered cells of Çatalhöyük, Deir el-Medina's whitewash, the Levant's
  // pillared house, Mohenjo-daro's brick. Mesopotamia's is the shared default.
  const regional = (look: string) =>
    ["small-0", "small-1", "small-2", "medium-0", "medium-1", "large-0"].map((v) => `house-mudbrick-${look}-${v}`);
  const mudbrickHere =
    year < -5500
      ? regional("catal")
      : lon > 24 && lon < 34 && lat < 31.4
        ? regional("egypt")
        : lon >= 34 && lon < 38.5 && lat > 29 && lat < 37
          ? regional("levant")
          : mudbrick;
  const dome = [
    "house-dome-0",
    "house-dome-1",
    "house-dome-expanded-medium-0",
    "house-dome-expanded-medium-1",
    "house-dome-expanded-large-0",
  ];
  const tent = [
    "house-tent-0",
    "house-tent-1",
    "house-tent-expanded-medium-0",
    "house-tent-expanded-medium-1",
    "house-tent-expanded-large-0",
  ];
  const pit = [
    "house-pit-0",
    "house-pit-1",
    "house-pit-expanded-medium-0",
    "house-pit-expanded-medium-1",
    "house-pit-expanded-large-0",
  ];
  const stoneRound = [
    "house-round-stone-0",
    "house-round-stone-expanded-medium-0",
    "house-round-stone-expanded-medium-1",
    "house-round-stone-expanded-large-0",
  ];
  const rondavel = [
    "house-rondavel-0",
    "house-rondavel-1",
    "house-rondavel-expanded-medium-0",
    "house-rondavel-expanded-medium-1",
    "house-rondavel-expanded-large-0",
  ];
  const aegean = [
    "house-aegean-0",
    "house-aegean-1",
    "house-aegean-expanded-medium-0",
    "house-aegean-expanded-medium-1",
    "house-aegean-expanded-large-0",
  ];
  const neolithicServices = [
    "neolithic-service-gold-small-0",
    "neolithic-service-gold-small-1",
    "neolithic-service-gold-small-2",
  ];
  if (culture === "north-african-west-asian") return mudbrickHere;
  if (architecture === "shelter") {
    if (culture === "australian-pacific") return;
    return culture === "inner-eurasian" ||
      climate === "tundra" ||
      climate === "boreal"
      ? tent
      : [...dome, ...tent];
  }
  switch (culture) {
    case "european":
      if (climate === "mediterranean")
        return year >= -3200
          ? [...aegean, ...stoneRound]
          : [...stoneRound, ...round];
      // The long houses of the first farmers, then the round house.
      return year < -4000
        ? [
            "house-longhouse-0",
            "house-longhouse-1",
            "house-longhouse-gold-medium-0",
            "house-longhouse-gold-medium-1",
            "house-longhouse-gold-large-0",
            "house-round-2",
            ...neolithicServices,
          ]
        : [...round, ...stoneRound];
    case "east-asian":
      return [...pit, "house-round-2"];
    case "andean": {
      // Caral and the coastal valleys built in adobe and cane from 3000 BCE.
      const coast = andeanRegionalHouses(setting);
      return coast.length && year >= -3000 ? coast : round;
    }
    case "south-asian":
      return year >= -3300
        ? [...regional("indus"), "house-round-0"]
        : round;
    case "west-central-african":
    case "east-southern-african":
      return rondavel;
    case "other-indigenous-american":
      return [...dome, ...tent, ...pit];
    case "inner-eurasian":
      return [...tent, ...pit];
    default:
      // The place data calls every early setting mudbrick; believe it only
      // where nothing better is known.
      return architecture === "mudbrick" ? mudbrick : round;
  }
}

export function packForSetting(setting: WorldSetting): Pack {
  const early = setting.year < -3499;
  const base = packTemplates[early ? "neolithic" : "roman"];
  const architecture = setting.architecture;
  const modernCity =
    setting.year >= 1900 &&
    (setting.settlement === "city" || setting.settlement === "port");
  const period = periodBuildings(setting).map((b) => `period-${b}`);
  // A foraging band's shelters, at any date, before anything built to stay.
  const way = lifeway(setting);
  const forager = way ? lifewayHouses(way, setting) : [];
  const prehistoric = forager.length ? forager : prehistoricBuildings(setting);
  const romanRegional =
    architecture === "classical" && setting.year < 700
      ? romanRegionalHouses(setting)
      : [];
  const westAsianRegional =
    setting.culture === "north-african-west-asian" &&
    setting.year >= -800 &&
    architecture !== "classical"
      ? westAsianRegionalHouses(setting)
      : [];
  const eastAsianRegional =
    setting.culture === "east-asian" &&
    setting.year >= -800
      ? eastAsianRegionalHouses(setting)
      : [];
  const southAsianRegional =
    setting.culture === "south-asian" &&
    setting.year >= -600
      ? southAsianRegionalHouses(setting)
      : [];
  const steppeRegional =
    setting.culture === "inner-eurasian" &&
    setting.year >= -800
      ? steppeRegionalHouses(setting)
      : [];
  const mesoamericanRegional =
    setting.culture === "mesoamerican" && setting.year < 1540
      ? mesoamericanRegionalHouses(setting)
      : [];
  const vernacular = vernacularHouses(setting);
  const casa = casaHouses(setting);
  const euro = euroHouses(setting);
  const rows = casa.length ? [] : [...straitsHouses(setting), ...bazaarHouses(setting)];
  const buildings = prehistoric
    ? prehistoric
    : rows.length
      ? rows
    : modernCity
      ? [...casa, ...modernFlatFrontKit(setting)]
      : casa.length
        ? casa
      : euro.length
        ? euro
      : romanRegional.length
        ? [
            "house-roman-ob-0",
            "house-roman-ob-1",
            "house-roman-ob-2",
            "house-roman-ob-3",
            ...romanRegional,
            ...mediterraneanInsulaFrames(setting),
          ]
        : westAsianRegional.length
          ? westAsianRegional
          : eastAsianRegional.length
            ? eastAsianRegional
            : southAsianRegional.length
              ? southAsianRegional
              : mesoamericanRegional.length
                ? mesoamericanRegional
                : steppeRegional.length
                  ? steppeRegional
                  : vernacular.length
                    ? vernacular
                    : architecture === "shelter"
                    ? ["shelter-hide", "shelter-reed"]
                    : setting.culture === "european" &&
                        setting.climate === "mediterranean" &&
                        setting.year >= 700
                      ? [
                          "house-med-0",
                          "house-med-1",
                          "house-med-2",
                          "house-med-3",
                        ]
                      : setting.culture === "european" &&
                          setting.year >= 1800 &&
                          setting.lon >= -11 &&
                          setting.lon <= 2 &&
                          setting.lat >= 50 &&
                          setting.lat <= 59.5
                        ? [
                            "house-early-brick-0",
                            "house-early-brick-1",
                            "house-early-stone-0",
                            "house-early-stucco-0",
                            "house-rural-euro-1",
                            "house-early-brick-gold-medium-0",
                            "house-early-stucco-gold-medium-0",
                          ]
                        : setting.culture === "european" &&
                            setting.year >= 1800 &&
                            setting.lon >= -5 &&
                            setting.lon <= 26.5 &&
                            setting.lat >= 43 &&
                            setting.lat <= 57
                          ? [
                              "house-rural-euro-0",
                              "house-rural-euro-1",
                              "house-rural-euro-2",
                              "house-rural-euro-3",
                              "house-rural-euro-4",
                            ]
                      : architecture === "timber" &&
                          setting.culture === "european" &&
                          setting.year >= 1500 &&
                          setting.year < 1800
                        ? [
                            "house-early-brick-0",
                            "house-early-brick-1",
                            "house-early-timber-0",
                            "house-early-stone-0",
                            "house-early-stucco-0",
                            "house-cottage-thatch-0",
                            "house-early-brick-gold-medium-0",
                            "house-early-brick-gold-medium-1",
                            "house-early-brick-gold-large-0",
                            "house-early-stucco-gold-medium-0",
                            "house-early-stucco-gold-medium-1",
                            "house-early-stucco-gold-large-0",
                            "europe-service-gold-small-0",
                            "europe-service-gold-small-1",
                            "europe-service-gold-small-2",
                            "europe-service-gold-small-3",
                          ]
                        : architecture === "timber" &&
                            setting.culture === "european" &&
                            setting.year >= 400 &&
                            setting.year < 1500
                          ? [
                              "house-cottage-thatch-0",
                              "house-cottage-thatch-1",
                              "house-cottage-timber-0",
                              "house-cottage-timber-1",
                              "house-cottage-thatch-gold-medium-0",
                              "house-cottage-thatch-gold-medium-1",
                              "house-cottage-thatch-gold-large-0",
                              "house-cottage-timber-gold-medium-0",
                              "house-cottage-timber-gold-medium-1",
                              "house-cottage-timber-gold-large-0",
                              "europe-service-gold-small-0",
                              "europe-service-gold-small-1",
                              "europe-service-gold-small-2",
                              "europe-service-gold-small-3",
                            ]
                          : architecture === "timber" &&
                              // Thatch is the ordinary roof over a timber frame until early
                              // modern slate and tile reach the countryside, and stays the rule
                              // in the wet tropics after. It also has oriented recipes, so a
                              // village built from it faces four ways instead of one.
                              (setting.year < 1500 ||
                                setting.placeId === "london" ||
                                setting.climate === "monsoon" ||
                                setting.climate === "tropical")
                            ? ["house-thatch"]
                            : architecture === "classical"
                              ? packTemplates.roman.buildings
                              : architecture === "mudbrick"
                                ? packTemplates.neolithic.buildings
                                : [
                                    `study-${architecture === "board" ? "board" : architecture === "courtyard" ? "courtyard" : "timber"}`,
                                  ];
  const trees =
    setting.climate === "arid"
      ? ["acacia"]
      : setting.climate === "mediterranean"
        ? ["olive", "cypress", "oak"]
        : setting.climate === "boreal" || setting.climate === "tundra"
          ? ["cypress", "oak"]
          : ["hackberry", "oak"];
  const pack: Pack = {
    ...base,
    id: "atlas",
    name: setting.location,
    region: setting.location,
    date: formatHistoricalYear(setting.year),
    year: setting.year,
    subtitle: setting.location,
    characterName: setting.characterName,
    role: setting.role,
    concern: `A ${setting.role.toLowerCase()}'s day in ${setting.location}.`,
    description: `${setting.climate} ${setting.settlement}`,
    defaultSeed: "earth-2",
    anchor: { lon: setting.lon, lat: setting.lat, label: setting.location },
    geography: undefined,
    setting,
    ground: setting.climate === "arid" ? "dry" : "grass",
    road: "dirt",
    // Period facades lead; the kit base stays for civic halls and infill forms.
    buildings: period.length ? [...period, ...buildings] : buildings,
    trees,
    landscape:
      setting.settlement === "city" || setting.settlement === "port"
        ? { ...landscapes.riverTown, bankReach: 6 }
        : { ...landscapes.meadow },
    layout: setting.settlement === "city" ? "streets" : "clusters",
    buildingNames: [
      "Household",
      "Workshop",
      "Stores",
      "Lodging",
      "Meeting house",
      "Farmhouse",
    ],
    names:
      early
        ? base.names
        : architecture === "classical"
          ? packTemplates.roman.names
          : setting.placeId === "haiti"
            ? ["Marie", "Jean", "Rose", "Pierre", "Louise", "Joseph"]
            : (namesByCulture[setting.culture] ?? base.names),
    settlementNames: [
      setting.location,
      "Riverside settlement",
      "Upper village",
      "Roadside hamlet",
    ],
    roles: early
      ? ["Forager", "Hunter", "Toolmaker"]
      : ["Farmer", "Weaver", "Fisher", "Merchant", "Carpenter"],
    species: early ? ["lizard"] : ["sheep", "chicken"],
    greeting: setting.community
      ? `Welcome. This is a ${setting.community.toLowerCase()}.`
      : "Welcome, traveler.",
    buildingClaim: "landscape",
    entryLabel: "Enter",
    evidence: [
      {
        id: "landscape",
        title: "Procedural Earth atlas",
        statement:
          "Broad Earth geography with generated local landscapes and settlements.",
        status: "inferred",
        url: "https://www.naturalearthdata.com/",
        limitation:
          "Game-scale geography and reusable art. Local layouts are generated.",
      },
    ],
  };
  // Use existing runnable selections when the researched place maps directly; reference-only
  // definitions remain in the history inspector until their actual assets/mechanics exist.
  const historicalPlace = historyRegistry.places.find(
    (p) => p.id === setting.placeId && p.culture === setting.culture,
  );
  if (historicalPlace) {
    const resolved = resolveHistory(historyRegistry, {
      place: historicalPlace.id,
      culture: setting.culture,
      date: { year: setting.year },
    });
    const ids = (category: string) =>
      resolved.entries
        .filter(
          (e) =>
            e.status === "included" &&
            e.definition.category === category &&
            e.definition.runtimeId,
        )
        .map((e) => e.definition.runtimeId!);
    if (ids("plant").length) pack.trees = ids("plant");
    if (ids("occupation").length) pack.roles = ids("occupation");
  }
  if (setting.characterRevision) {
    const character = generateCharacter(
      setting,
      setting.character?.appearanceSeed ?? "earth-2",
      "player",
      setting.character?.age ?? 34,
      setting.role,
      setting.characterName,
    );
    const context = resolveCharacterContext(setting, setting.namingRevision ? character.origin.community : undefined);
    pack.names = Array.from({ length: 24 }, (_, i) =>
      characterName(
        setting,
        setting.character?.appearanceSeed ?? "earth-2",
        `pack-person-${i}`,
        context,
      ),
    );
    pack.roles = context.livelihoods.map((l) => l.label);
    pack.role = character.role;
    pack.startInventory = character.inventory;
    pack.currency = undefined;
    pack.trade = { give: "wood", take: "fruit", cost: 1 };
    pack.commodities = [...context.profile.allowedItems];
    pack.evidence.push(
      ...[
        context.profile,
        context.appearance,
        ...(context.traditions?.options.map((o) => o.tradition) ?? []),
      ]
        .filter((entry) => entry.note || entry.sources.length)
        .map((entry) => ({
          id: `character-${entry.id}`,
          title: entry.label,
          statement: entry.note ?? "",
          url: entry.sources[0] ?? "",
        })),
    );
    if (!context.names && !context.traditions)
      pack.evidence.push({
        id: "character-names-unresearched",
        title: "Invented personal name",
        statement:
          "No naming tradition covers this place and date yet, so names are drawn from a shared invented syllable set.",
        url: "",
      });
  }
  if (setting.settlement === "city" || setting.settlement === "port") {
    const civic = civicProfile(setting);
    pack.evidence.push({
      id: `civic-${civic.id}`,
      title: civic.label,
      statement: civic.evidence.note,
      status: civic.evidence.status,
      url: civic.evidence.sources[0] ?? "",
      limitation: civic.evidence.note,
    });
  }
  pack.trees = treeMix(setting).map(([id]) => id);
  // Tree-free ecologies still need a harmless court-art fallback. Wild density stays zero.
  if (!pack.trees.length) pack.trees = ["bush"];
  if (setting.situation?.landform === "open-ocean")
    pack.startInventory = { water: 2, bread: 2 };
  return pack;
}
