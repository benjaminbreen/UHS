/** Procedural global registry of monumental government, imperial, and sacred-capital districts (-2600 BCE to 2060 CE).
 *
 * Works procedurally for any city on Earth that fits the era, cultural family, and settlement scale:
 *   - Major seats of state / capitals / metropolises (radius >= 82 or attested historic seat at that date)
 *     receive a full set-apart monumental complex (grand 18x6 hero edifice + paired 10x4 ministry/archive wings +
 *     reflecting pool / canal / parterre / dromos / forum / charbagh + perimeter enclosure + monuments + guards).
 *   - Mid-sized regional cities (radius >= 52) in state-level eras receive a scaled provincial government
 *     precinct (regional hall + ceremonial forecourt / fountain / boundary) rather than a capital mega-mall.
 *   - Villages, camps, hamlets, and pre-state eras receive none.
 */
import type { WorldSetting } from "../geography/types";
import type { PrecinctSiting } from "./precincts";
import { modernity } from "./modernity";

export type GovComplexId =
  | "capitol-mall"
  | "beaux-arts-palais"
  | "egyptian-karnak"
  | "imperial-sinitic"
  | "classical-forum"
  | "imperial-divan"
  | "meso-ceremonial"
  | "modern-civic"
  | "civic-colonial"
  | "african-royal";

export type GovGroundArchetype =
  | "mall-axis"
  | "cour-honneur"
  | "sacred-dromos"
  | "imperial-court"
  | "forum-plaza"
  | "charbagh-divan"
  | "ceremonial-precinct";

export type GovScaleTier = "capital" | "provincial";

export type GovStationKind = "govarchive" | "govassembly";

export type GovComplexSpec = {
  id: GovComplexId;
  mainFrame: string;
  wingFrame: string;
  archetype: GovGroundArchetype;
  position: PrecinctSiting["position"];
  /** Boundary treatment around the set-apart district. */
  enclosure: "grille" | "temenos" | "vermilion-wall" | "stone-wall" | "open-curb";
  /** Default paving surface inside the ceremonial ground. */
  paving: "slab" | "cobble" | "paving" | "sand";
  /** Architectural description for focus cards. */
  about: string;
  /** Default hero & wing labels when not overridden by a specific seat. */
  heroLabel: string;
  wingLabels: readonly [string, string];
  districtLabel: string;
  /** Primary & secondary interactive [E] stations inside the complex. */
  primaryStation: GovStationKind;
  secondaryStation: GovStationKind;
  /** Curated outdoor civic props flanking the ceremonial court. */
  courtProps: readonly { prop: string; label: string }[];
  evidence: {
    status: "inferred";
    note: string;
  };
};

export const GOV_COMPLEXES: Record<GovComplexId, GovComplexSpec> = {
  "capitol-mall": {
    id: "capitol-mall",
    mainFrame: "worksite-gov-capitol-mall-main",
    wingFrame: "worksite-gov-capitol-mall-wing",
    archetype: "mall-axis",
    position: "garden",
    enclosure: "grille",
    paving: "slab",
    heroLabel: "Capitol Building",
    wingLabels: ["Treasury Pavilion", "Hall of Records"],
    districtLabel: "Capitol Mall & Civic Grounds",
    about:
      "A monumental domed marble capitol set behind an axial green mall, reflecting pool, and paired classical ministry pavilions.",
    primaryStation: "govassembly",
    secondaryStation: "govarchive",
    courtProps: [
      { prop: "bench", label: "Marble promenade bench" },
      { prop: "flowerTub", label: "Carved limestone urn" },
      { prop: "pavementBoard", label: "Public civic notices" },
    ],
    evidence: {
      status: "inferred",
      note: "Draws on L'Enfant's Washington Mall, neoclassical federal capitals, and nineteenth- to twentieth-century parliamentary precincts.",
    },
  },
  "beaux-arts-palais": {
    id: "beaux-arts-palais",
    mainFrame: "worksite-gov-beaux-arts-palais-main",
    wingFrame: "worksite-gov-beaux-arts-palais-wing",
    archetype: "cour-honneur",
    position: "garden",
    enclosure: "grille",
    paving: "cobble",
    heroLabel: "Palais d'État",
    wingLabels: ["Ministry Wing", "Chancery Pavilion"],
    districtLabel: "State Palais & Esplanade",
    about:
      "A limestone Beaux-Arts state palace with slate mansard roofs, gilt cresting, a checkered Cour d'Honneur, and formal parterre gardens.",
    primaryStation: "govassembly",
    secondaryStation: "govarchive",
    courtProps: [
      { prop: "bench", label: "Wrought-iron boulevard bench" },
      { prop: "flowerTub", label: "Gilded stone planter" },
      { prop: "pavementBoard", label: "Official gazette kiosk" },
    ],
    evidence: {
      status: "inferred",
      note: "Reflects post-1789 European ministerial palais, Haussmannian ceremonial esplanades, and nineteenth-century imperial chanceries.",
    },
  },
  "egyptian-karnak": {
    id: "egyptian-karnak",
    mainFrame: "worksite-gov-egyptian-karnak-main",
    wingFrame: "worksite-gov-egyptian-karnak-wing",
    archetype: "sacred-dromos",
    position: "rise",
    enclosure: "temenos",
    paving: "sand",
    heroLabel: "Great Pylon & Royal Sanctuary",
    wingLabels: ["House of Life (Royal Archive)", "Treasury of the Court"],
    districtLabel: "Sacred-Royal Temple Precinct",
    about:
      "A walled sandstone temple-palace precinct approached down a sphinx-and-obelisk processional dromos past a stepped sacred lake.",
    primaryStation: "govarchive",
    secondaryStation: "govassembly",
    courtProps: [
      { prop: "amphoraStack", label: "Sealed temple offering jars" },
      { prop: "bench", label: "Carved sandstone seat" },
      { prop: "zir", label: "Nile ablution basin" },
    ],
    evidence: {
      status: "inferred",
      note: "Informed by New Kingdom Theban (Karnak/Luxor) and Memphite walled temenos precincts, processional dromoi, and Houses of Life.",
    },
  },
  "imperial-sinitic": {
    id: "imperial-sinitic",
    mainFrame: "worksite-gov-imperial-sinitic-main",
    wingFrame: "worksite-gov-imperial-sinitic-wing",
    archetype: "imperial-court",
    position: "rise",
    enclosure: "vermilion-wall",
    paving: "slab",
    heroLabel: "Hall of State Audience",
    wingLabels: ["Grand Secretariat", "Imperial Treasury"],
    districtLabel: "Walled Imperial Precinct",
    about:
      "A vermilion-walled axial court where a double-eaved glazed-tile audience hall rises on a triple marble terrace beyond a bridged canal.",
    primaryStation: "govarchive",
    secondaryStation: "govassembly",
    courtProps: [
      { prop: "flowerTub", label: "Glazed ceremonial pine tub" },
      { prop: "bench", label: "Carved stone court bench" },
      { prop: "zir", label: "Gilded fire-water cauldron" },
    ],
    evidence: {
      status: "inferred",
      note: "Draws on axial imperial palace-cities across China, Korea, Japan, and Vietnam with outer marble courts and bridged water channels.",
    },
  },
  "classical-forum": {
    id: "classical-forum",
    mainFrame: "worksite-gov-classical-forum-main",
    wingFrame: "worksite-gov-classical-forum-wing",
    archetype: "forum-plaza",
    position: "rise",
    enclosure: "open-curb",
    paving: "slab",
    heroLabel: "Capitolium & Curia",
    wingLabels: ["Tabularium (Public Archive)", "Civic Stoa & Basilica"],
    districtLabel: "Monumental Civic Forum",
    about:
      "A marble-flagged classical forum crowned by a hexastyle pedimented Capitolium and flanked by colonnaded stoas and bronze statues.",
    primaryStation: "govassembly",
    secondaryStation: "govarchive",
    courtProps: [
      { prop: "bench", label: "Marble exedra bench" },
      { prop: "amphoraStack", label: "Public tribute amphorae" },
      { prop: "flowerTub", label: "Bay-laurel marble planter" },
    ],
    evidence: {
      status: "inferred",
      note: "Informed by Roman fora, provincial Capitolia, Greek agorai, and late-antique imperial basilicas.",
    },
  },
  "imperial-divan": {
    id: "imperial-divan",
    mainFrame: "worksite-gov-imperial-divan-main",
    wingFrame: "worksite-gov-imperial-divan-wing",
    archetype: "charbagh-divan",
    position: "rise",
    enclosure: "stone-wall",
    paving: "slab",
    heroLabel: "Grand Divan & Imperial Iwan",
    wingLabels: ["Vizier's Chancellery", "Imperial Treasury Cloister"],
    districtLabel: "Imperial Divan & Charbagh",
    about:
      "A walled royal court centered on a turquoise-tiled grand iwan and ribbed dome overlooking four-fold charbagh water channels and cloisters.",
    primaryStation: "govarchive",
    secondaryStation: "govassembly",
    courtProps: [
      { prop: "zir", label: "Chilled marble drinking jars" },
      { prop: "bench", label: "Tiled garden bench" },
      { prop: "flowerTub", label: "Potted bitter-orange tree" },
    ],
    evidence: {
      status: "inferred",
      note: "Draws on Abbasid, Safavid, Ottoman, and Mughal imperial audience courts (Diwan-i-Am, Topkapi, Naqsh-e Jahan) and charbagh gardens.",
    },
  },
  "meso-ceremonial": {
    id: "meso-ceremonial",
    mainFrame: "worksite-gov-meso-ceremonial-main",
    wingFrame: "worksite-gov-meso-ceremonial-wing",
    archetype: "ceremonial-precinct",
    position: "rise",
    enclosure: "stone-wall",
    paving: "slab",
    heroLabel: "Great Ceremonial Platform & Palace",
    wingLabels: ["Noble Council Hall", "Tribute & Codex House"],
    districtLabel: "Walled Ceremonial Precinct",
    about:
      "A lime-stuccoed stepped pyramid-palace and royal council court set apart behind a carved perimeter wall with smoking incense braziers.",
    primaryStation: "govassembly",
    secondaryStation: "govarchive",
    courtProps: [
      { prop: "amphoraStack", label: "Tribute cacao and grain vessels" },
      { prop: "bench", label: "Carved stone plaza dais" },
      { prop: "flowerTub", label: "Marigold ceremonial planter" },
    ],
    evidence: {
      status: "inferred",
      note: "Informed by Mesoamerican walled sacred precincts (coatepantli, twin-shrine pyramids, tecpan council halls) and Andean ushnu plazas.",
    },
  },
  "modern-civic": {
    id: "modern-civic",
    mainFrame: "worksite-gov-modern-civic-main",
    wingFrame: "worksite-gov-modern-civic-wing",
    archetype: "mall-axis",
    position: "garden",
    enclosure: "open-curb",
    paving: "slab",
    heroLabel: "National Assembly & Civic Hall",
    wingLabels: ["Ministry Secretariat", "National Archive"],
    districtLabel: "Civic Plaza & Government Esplanade",
    about:
      "A sculptural white-concrete and curtain-wall glass assembly complex set behind a mirror reflecting pool, geometric lawns, and ministry wings.",
    primaryStation: "govassembly",
    secondaryStation: "govarchive",
    courtProps: [
      { prop: "bench", label: "Architectural concrete bench" },
      { prop: "flowerTub", label: "Modernist stone planter" },
      { prop: "pavementBoard", label: "Civic directory sign" },
    ],
    evidence: {
      status: "inferred",
      note: "Reflects post-1945 civic modernism (Brasília, Chandigarh, Canberra, UN/post-independence ministries) set on monumental esplanades.",
    },
  },
  "civic-colonial": {
    id: "civic-colonial",
    mainFrame: "worksite-gov-civic-colonial-main",
    wingFrame: "worksite-gov-civic-colonial-wing",
    archetype: "forum-plaza",
    position: "square",
    enclosure: "grille",
    paving: "cobble",
    heroLabel: "Palacio de Gobierno",
    wingLabels: ["Cabildo & Law Court", "Royal Treasury & Archive"],
    districtLabel: "Government Palacio & Plaza Mayor",
    about:
      "A sun-warmed ochre-and-stone arcaded government palace topped with a verdigris clock cupola, framing a formal civic plaza and portales.",
    primaryStation: "govarchive",
    secondaryStation: "govassembly",
    courtProps: [
      { prop: "bench", label: "Wrought-iron plaza bench" },
      { prop: "flowerTub", label: "Terracotta palm urn" },
      { prop: "pavementBoard", label: "Municipal decrees board" },
    ],
    evidence: {
      status: "inferred",
      note: "Reflects Iberian, Latin American, and colonial provincial palacios, cabildos, and statehouses arranged around a formal civic plaza.",
    },
  },
  "african-royal": {
    id: "african-royal",
    mainFrame: "worksite-gov-african-royal-main",
    wingFrame: "worksite-gov-african-royal-wing",
    archetype: "ceremonial-precinct",
    position: "rise",
    enclosure: "temenos",
    paving: "sand",
    heroLabel: "Great Royal Audience Court",
    wingLabels: ["Council of Elders Hall", "Royal Treasury & Granary"],
    districtLabel: "Walled Royal & Civic Precinct",
    about:
      "A monumental buttressed earthen-and-stone royal court crowned with tapered towers and timber toron beams inside a broad walled plaza.",
    primaryStation: "govassembly",
    secondaryStation: "govarchive",
    courtProps: [
      { prop: "tradeGoods", label: "Royal tribute cloth and salt loads" },
      { prop: "zir", label: "Courtyard drinking jars" },
      { prop: "bench", label: "Shaded earthen assembly bench" },
    ],
    evidence: {
      status: "inferred",
      note: "Draws on monumental Sudano-Sahelian, Hausa, Ethiopian, and West/Southern African walled royal palace compounds and assembly courts.",
    },
  },
};

/** Major historic and modern seats of state / imperial capitals: ensures iconic seats always receive
 *  capital-tier grounds at their active dates, while any other large city (radius >= 82) earns one procedurally. */
type HistoricSeat = {
  match: RegExp;
  from: number;
  to: number;
  forceFamily?: GovComplexId;
  district?: string;
  hero?: string;
  wings?: readonly [string, string];
  /** Optional hand-crafted complex id to link on the hero door (e.g. us-capitol in DC). */
  venueId?: string;
};

const HISTORIC_SEATS: readonly HistoricSeat[] = [
  {
    match: /^washington\b/i,
    from: 1791,
    to: 2060,
    forceFamily: "capitol-mall",
    district: "National Mall & Capitol Grounds",
    hero: "United States Capitol",
    wings: ["Treasury Building", "National Archives"],
    venueId: "us-capitol",
  },
  {
    match: /^paris$/i,
    from: 1790,
    to: 2060,
    forceFamily: "beaux-arts-palais",
    district: "Palais National & Esplanade",
    hero: "Palais National",
    wings: ["Ministère d'État", "Archives Nationales"],
  },
  {
    match: /^(luxor|thebes|karnak|memphis|amarna|heliopolis)$/i,
    from: -2600,
    to: -30,
    forceFamily: "egyptian-karnak",
    district: "Great Temple-Palace Precinct",
    hero: "Great Pylon of the Royal Court",
    wings: ["House of Life", "Treasury of the Two Lands"],
  },
  {
    match: /^(rome|roma)$/i,
    from: -500,
    to: 550,
    forceFamily: "classical-forum",
    district: "Imperial Forum & Capitolium",
    hero: "Capitolium & Senate Curia",
    wings: ["Tabularium", "Basilica Julia"],
  },
  {
    match: /^athens$/i,
    from: -500,
    to: 400,
    forceFamily: "classical-forum",
    district: "Acropolis & Agora Precinct",
    hero: "Bouleuterion & Acropolis Hall",
    wings: ["Metroon Archive", "Stoa of Attalos"],
  },
  {
    match: /^(beijing|peking|chang'?an|xi'?an|luoyang|nanjing|kaifeng|hangzhou|kyoto|nara|edo|seoul|hanyang|hue)$/i,
    from: -200,
    to: 1912,
    forceFamily: "imperial-sinitic",
    district: "Imperial City & Outer Court",
    hero: "Hall of Supreme Audience",
    wings: ["Grand Secretariat", "Board of Revenue"],
  },
  {
    match: /^(istanbul|constantinople|baghdad|isfahan|cairo|damascus|cordoba|córdoba|fez|marrakech|samarkand)$/i,
    from: 650,
    to: 1924,
    forceFamily: "imperial-divan",
    district: "Imperial Divan & Charbagh",
    hero: "Imperial Divan & Grand Iwan",
    wings: ["Vizier's Chancellery", "Imperial Treasury"],
  },
  {
    match: /^(tenochtitlan|texcoco|teotihuacan|tikal|chichen itza|cusco|cuzco|chan chan)$/i,
    from: -300,
    to: 1535,
    forceFamily: "meso-ceremonial",
    district: "Great Ceremonial Precinct",
    hero: "Great Temple-Palace",
    wings: ["Council of Lords", "Tribute Codex House"],
  },
  {
    match: /^(london|westminster|vienna|wien|berlin|madrid|moscow|st\.?\s*petersburg|saint petersburg|brussels|budapest|prague|lisbon|rome|roma|buenos aires|ottawa|canberra|tokyo|new delhi|brasilia|brasília|mexico city|lima|bogota|bogotá|cairo|nairobi|lagos|abuja|singapore|seoul|beijing|athens|ankara|tehran|riyadh|timbuktu|gao|kano|benin|gondar|aksum|kumasi|harar|great zimbabwe)$/i,
    from: -500,
    to: 2060,
  },
];

// The Mughal capitals, until the Crown took over what was left of the empire.
const MUGHAL_SEATS: HistoricSeat = {
  match: /^(delhi|agra|lahore)$/i,
  from: 1206,
  to: 1857,
  forceFamily: "imperial-divan",
  district: "Imperial Divan & Charbagh",
  hero: "Imperial Divan & Grand Iwan",
  wings: ["Vizier's Chancellery", "Imperial Treasury"],
};
/** Capitals whose own princes still held court under the Raj. */
const PRINCELY = /^(hyderabad|mysore|mysuru|jaipur|jodhpur|udaipur|bikaner|jaisalmer|gwalior|baroda|vadodara|indore|bhopal|trivandrum|thiruvananthapuram|srinagar|jammu|patiala|rampur|junagadh|bhavnagar|kolhapur|kochi|cochin)\b/i;

export type GovDistrictSelection = {
  spec: GovComplexSpec;
  tier: GovScaleTier;
  districtName: string;
  heroName: string;
  wingNames: readonly [string, string];
  /** Optional specific hand-authored venue id (e.g. us-capitol in DC 1859+). */
  venueId?: string;
};

/** Choose the historically appropriate government complex family for ANY location and year on Earth. */
export function govFamilyFor(
  s: Pick<WorldSetting, "culture" | "lon" | "lat" | "year" | "settlement">,
): GovComplexId | undefined {
  const { year, culture, lon, lat } = s;
  if (year < -2600) return undefined;
  const inBox = (w: number, south: number, e: number, n: number) =>
    lon >= w && lon <= e && lat >= south && lat <= n;
  const mod = modernity(s);

  // Ancient Egypt & Nubia (Nile Valley, 2600 BCE – 30 BCE; Hellenistic Alexandria on the coast is classical-forum)
  if (year <= -30 && inBox(24, 15, 36, 32) && !(year >= -332 && lat >= 30.8 && lon <= 31.0)) return "egyptian-karnak";

  // Pre-Columbian Mesoamerica & Andes
  if (year <= 1535 && (culture === "mesoamerican" || culture === "andean" || inBox(-106, -24, -64, 24)))
    return "meso-ceremonial";

  // Classical Mediterranean & Hellenistic/Roman/Byzantine Antiquity (-500 to 600)
  if (year >= -500 && year <= 600 && (inBox(-10, 29, 44, 54) || culture === "european"))
    return "classical-forum";

  // East & Sinosphere Imperial Cities (-200 to 1915)
  if (year >= -200 && year <= 1915 && (culture === "east-asian" || inBox(96, 16, 146, 46)))
    return "imperial-sinitic";

  // Sub-Saharan African Monumental Royal & Civic Courts (750 to 1915)
  const isSubSaharan =
    culture === "west-central-african" ||
    culture === "east-southern-african" ||
    (inBox(-18, -35, 52, 17) && culture !== "north-african-west-asian" && culture !== "european");
  if (year >= 750 && year <= 1915 && isSubSaharan) return "african-royal";

  // Islamic, Persian, Ottoman, Central Asian & Mughal / Indo-Islamic Courts (650 to 1925)
  const isMenaOrSouthAsia =
    culture === "north-african-west-asian" ||
    culture === "south-asian" ||
    culture === "inner-eurasian";
  if (year >= 650 && year <= 1925 && isMenaOrSouthAsia) {
    // Post-1830 British/colonial port presidencies in South Asia lean colonial-classical; historic inland capitals keep imperial-divan
    if (culture === "south-asian" && year >= 1840 && (inBox(72, 18, 73.5, 20) || inBox(87.5, 22, 89, 23.2) || inBox(79.5, 12.5, 81, 13.5)))
      return "civic-colonial";
    return "imperial-divan";
  }

  // Post-1945 Global Modernist & Contemporary Civic Plazas
  if (year >= 1950) {
    // Historic North American / neoclassical capitals retain capitol-mall; historic European capitals retain beaux-arts/capitol
    if (inBox(-128, 24, -64, 52)) return "capitol-mall";
    if (inBox(-10, 36, 32, 60) && year < 1975) return "beaux-arts-palais";
    if (inBox(-10, 36, 32, 60)) return mod.id === "europe" ? "beaux-arts-palais" : "modern-civic";
    return "modern-civic";
  }

  // Iberian, Latin American & Colonial Palaces / Statehouses (1535 to 1949)
  const isLatinOrColonial =
    mod.id === "latin-america" ||
    inBox(-10, 36, 4, 44) ||
    culture === "southeast-asian" ||
    (inBox(-118, -56, -34, 32) && year < 1815);
  if (year >= 1535 && year < 1950 && isLatinOrColonial) return "civic-colonial";

  // North American & Republican Neoclassical Capitols (1790 to 1949)
  if (year >= 1790 && year < 1950 && (inBox(-130, 24, -60, 56) || inBox(112, -45, 179, -10)))
    return "capitol-mall";

  // European & Imperial Beaux-Arts / Classical State Palais (1750 to 1949)
  if (year >= 1750 && year < 1950 && (culture === "european" || inBox(-12, 35, 60, 68) || inBox(128, 30, 146, 46)))
    return "beaux-arts-palais";

  // Pre-1750 Southeast Asian & South Asian Hindu/Buddhist/Mughal stone courts
  if (year >= 400 && year < 1750 && (culture === "southeast-asian" || culture === "south-asian"))
    return "imperial-divan";

  // Pre-1535 early urban civilizations fallback (Bronze/Iron Age Near East, Anatolia, Iran)
  if (year >= -2600 && year < 650 && inBox(26, 20, 65, 42)) return "egyptian-karnak";

  return undefined;
}

/** Procedural government complex selection for any settlement on the map.
 *  Returns undefined for villages, hamlets, camps, or eras/sizes where a grand complex would not belong. */
export function govComplexFor(
  s: WorldSetting,
  placeName: string,
  radius: number,
  roll = 0.5,
): GovDistrictSelection | undefined {
  if (s.settlement !== "city" && s.settlement !== "port") return undefined;
  const cleanName = placeName.trim();
  const seat = [...HISTORIC_SEATS, MUGHAL_SEATS].find(
    (h) => h.match.test(cleanName) && s.year >= h.from && s.year <= h.to,
  );
  // A district town of British India was run from a collector's office.
  const raj = s.culture === "south-asian" && s.year >= 1858 && s.year < 1948 && !PRINCELY.test(cleanName);
  const familyId = seat?.forceFamily ?? (raj ? "civic-colonial" : govFamilyFor(s));
  if (!familyId) return undefined;

  // Named seats and the largest cities get full capital grounds, other cities a provincial precinct,
  // small towns none. Cities grew after 1800, so size alone says less about rank.
  let tier: GovScaleTier | undefined;
  if (seat || radius >= (s.year >= 1800 ? 120 : 76)) {
    tier = "capital";
  } else if (radius >= 50 && roll < 0.72) {
    tier = "provincial";
  } else {
    return undefined;
  }

  const spec = GOV_COMPLEXES[familyId];
  const cityLabel = cleanName && !/^House|Quarter/i.test(cleanName) ? cleanName : s.location;
  const districtName =
    seat?.district ??
    (tier === "capital"
      ? `${cityLabel} ${spec.districtLabel}`
      : `${cityLabel} Government Precinct`);
  const heroName =
    seat?.hero ??
    (tier === "capital" ? spec.heroLabel : `Provincial ${spec.heroLabel}`);
  const wingNames = seat?.wings ?? spec.wingLabels;
  if (raj && !seat)
    return {
      spec,
      tier,
      districtName: tier === "capital" ? `${cityLabel} Secretariat & Maidan` : `${cityLabel} Collectorate`,
      heroName: tier === "capital" ? "Secretariat" : "Collector's Office",
      wingNames: ["District Court", "Treasury & Record Room"],
    };
  const venueId =
    seat?.venueId === "us-capitol" && s.year >= 1859 ? "us-capitol" : undefined;

  return { spec, tier, districtName, heroName, wingNames, venueId };
}

export type GovSecurityProfile = {
  guardTitle: string;
  bureaucratTitle: string;
  /** True for walled imperial, sacred, royal, and castle precincts where assemblies and inner courts are strictly gated. */
  strictPrecinct: boolean;
  /** Whether the guard uses lethal/armed melee escalation when an armed intruder forces entry. */
  armedForce: boolean;
  gateWarn: readonly string[];
  gateGreet: readonly string[];
  weaponWarn: string;
  doorBar: {
    treasury: string;
    archive: string;
    assembly: string;
    guard: string;
    private: string;
  };
  parleyPass: string;
  parleyFail: string;
  bribeAccept: string;
  bribeRefuse: string;
  seizeLine: string;
  attackLine: string;
};

/** Culture- and era-specific guard & bureaucrat security profile for government districts, palaces, and castles. */
export function govSecurityFor(
  s: Pick<WorldSetting, "culture" | "lon" | "lat" | "year" | "settlement"> | undefined,
  govId?: GovComplexId,
  kind: "gov" | "palace" | "castle" | "customs" = "gov",
): GovSecurityProfile {
  const family = govId ?? (s ? govFamilyFor(s) : undefined);
  const year = s?.year ?? 1850;
  const lon = s?.lon ?? 0;
  const lat = s?.lat ?? 45;
  const uk = lon >= -8 && lon <= 2 && lat >= 49.5 && lat <= 59;
  const france = lon >= -5 && lon <= 8.5 && lat >= 42 && lat <= 51.2;

  if (kind === "customs") {
    const eastAsian = s?.culture === "east-asian";
    const japan = eastAsian && lon >= 128 && lon <= 146 && lat >= 30 && lat <= 46;
    const indianOcean =
      s?.culture === "north-african-west-asian" ||
      s?.culture === "south-asian" ||
      s?.culture === "east-southern-african" ||
      s?.culture === "southeast-asian";
    const med = lon >= -6 && lon <= 36 && lat >= 30 && lat <= 46;
    const guardTitle =
      year >= 1910
        ? "Port Police"
        : year < 500
          ? "Limenarch's Guard"
          : eastAsian
            ? japan ? "Bugyōsho Guard" : "Shibosi Patrol"
            : indianOcean
              ? "Diwan Port Watch"
              : med
                ? "Dogana Watchman"
                : uk ? "Tidewaiter" : "Customs Watchman";
    const bureaucratTitle =
      year >= 1910
        ? "Customs Inspector"
        : year < 500
          ? "Portorium Collector"
          : eastAsian
            ? japan ? "Harbour Magistrate Clerk" : "Maritime Trade Officer"
            : indianOcean
              ? "Shahbandar's Clerk"
              : med
                ? "Dogana Clerk"
                : "Harbormaster";
    return {
      guardTitle,
      bureaucratTitle,
      strictPrecinct: false,
      armedForce: year < 1910,
      gateWarn: [
        "Hold on — bonded cargoes and ships' manifests pass through customs first. Keep clear of the sealed vaults.",
        "State your ship or business at the quay; unmanifested goods are seized by the harbour watch.",
      ],
      gateGreet: [
        "Papers in order — pass into the customs hall.",
        "The harbormaster's desk is straight ahead.",
      ],
      weaponWarn: "Put that weapon away on the quay before the harbour watch detains you!",
      doorBar: {
        treasury: "The bonded cargo vault is under customs seal — no entry without a port clearance.",
        archive: "Ships' manifests and tariff ledgers are for customs clerks only.",
        assembly: "Harbormaster's council chamber — captains and officers only.",
        guard: "Harbour watchroom — keep clear.",
        private: "Customs officers' quarters — restricted.",
      },
      parleyPass: "Right, your manifest checks out — step inside, and touch nothing unsealed.",
      parleyFail: "That story doesn't match the harbour ledger. Back onto the quay.",
      bribeAccept: "Keep moving — I didn't see you slip past the seal.",
      bribeRefuse: "Try bribing a customs officer again and you'll spend the night in the harbour lockup.",
      seizeLine: "Smuggler at the bonded vault — arrest them!",
      attackLine: "Armed smuggler on the quay — stop them!",
    };
  }

  if (kind === "castle") {
    const islamic = s?.culture === "north-african-west-asian";
    const eastAsian = s?.culture === "east-asian";
    return {
      guardTitle: islamic ? "Citadel Mamluk" : eastAsian ? "Castle Retainer" : "Castle Warder",
      bureaucratTitle: islamic ? "Citadel Steward" : eastAsian ? "Garrison Clerk" : "Castle Reeve",
      strictPrecinct: true,
      armedForce: true,
      gateWarn: [
        "Halt! State your business before crossing the gatehouse — the inner keep is closed to outsiders.",
        "Hold right there. Unarmed callers may wait in the outer ward, no further.",
      ],
      gateGreet: ["Pass through the gatehouse.", "The lord's steward is in the hall."],
      weaponWarn: "Put that weapon away before you take another step into the ward!",
      doorBar: {
        treasury: "The lord's strongroom is locked under double key. Step back.",
        archive: "Charters and muster rolls are not for stray eyes.",
        assembly: "Only the garrison officers and sworn retainers enter the great hall today.",
        guard: "Keep out of the guardroom — off-duty watch only.",
        private: "Private quarters of the household. Nobody passes without rank.",
      },
      parleyPass: "Very well — keep your hands in sight and state your business to the steward.",
      parleyFail: "Nice try. Nobody on my roster knows your name — back off.",
      bribeAccept: "Keep your head down and don't linger.",
      bribeRefuse: "Keep your coin before I call the captain.",
      seizeLine: "Take them to the cells!",
      attackLine: "Intruder in the keep — draw steel!",
    };
  }

  if (kind === "palace") {
    const guardTitle = uk
      ? year >= 1700 ? "Royal Guard" : "Yeoman of the Guard"
      : france
        ? year < 1792 ? "Swiss Guard" : "Palace Sentry"
        : s?.culture === "east-asian"
          ? "Imperial Palace Guard"
          : s?.culture === "north-african-west-asian"
            ? "Palace Halberdier"
            : "Household Guard";
    return {
      guardTitle,
      bureaucratTitle: uk ? "Lord Chamberlain's Usher" : france ? "Palace Usher" : "Court Chamberlain",
      strictPrecinct: true,
      armedForce: year < 1920,
      gateWarn: [
        "Halt at the grille! Only the court, invited guests, and petitioners with written business pass into the forecourt.",
        "Mind the iron fence and keep to the public forecourt — the private state apartments are strictly guarded.",
      ],
      gateGreet: ["Good day — the court is receiving.", "Pass freely through the gates."],
      weaponWarn: "No weapons inside the palace gates! Put it down immediately!",
      doorBar: {
        treasury: "The Crown strongroom is sealed. Step away from the door.",
        archive: "Royal dispatches and state papers are strictly off-limits.",
        assembly: "The Privy Council is seated — outsiders stay in the gallery.",
        guard: "Guard post — step back from the threshold.",
        private: "Private apartments — only the royal household and those with rank may pass.",
      },
      parleyPass: "Alright — you sound like you belong here. Straight through, and mind the ushers.",
      parleyFail: "Your name isn't on the Chamberlain's list. Turn around.",
      bribeAccept: "Slip inside quickly and keep out of sight.",
      bribeRefuse: "Not enough to risk my post.",
      seizeLine: "Seize them — summon the magistrate!",
      attackLine: "Armed intruder in the palace — stop them!",
    };
  }

  switch (family) {
    case "egyptian-karnak":
      return {
        guardTitle: "Medjay Temple Guard",
        bureaucratTitle: "Overseer of the Seal",
        strictPrecinct: true,
        armedForce: true,
        gateWarn: [
          "Halt at the temenos gate! Only purified priests, royal scribes, and summoned petitioners cross the Great Pylon.",
          "Mind where you step on Pharaoh's sacred ground — the House of Life and Royal Treasury are sealed to outsiders.",
        ],
        gateGreet: ["Peace upon you, Scribe — the Overseer awaits inside.", "Pass cleanly through the pylon."],
        weaponWarn: "Lower that weapon inside the sacred temenos at once, or answer to the Medjay!",
        doorBar: {
          treasury: "Pharaoh's gold and grain seals are guarded under pain of arrest. Step back!",
          archive: "The House of Life holds sacred papyri and tax rolls — only scribes and priests may enter.",
          assembly: "The royal audience hall is barred to commoners without a summons from the Vizier.",
          guard: "Medjay watch post — turn around.",
          private: "Inner royal sanctuary — step back from the threshold.",
        },
        parleyPass: "You know the Vizier's business well enough. Pass in, and touch nothing unsealed.",
        parleyFail: "You carry no royal seal and no scribe's palette. Back to the outer dromos!",
        bribeAccept: "Quickly — before the chief priest looks this way.",
        bribeRefuse: "I will not lose my head over a few pieces of copper.",
        seizeLine: "Medjay! Bind this trespasser!",
        attackLine: "Sacrilege in the royal court — strike them down!",
      };
    case "imperial-sinitic":
      return {
        guardTitle: lon >= 124 ? "Palace Guard" : year >= 1368 && year <= 1644 ? "Jinyiwei Banner Guard" : year >= 1644 ? "Imperial Banner Guard" : "Palace Guard",
        bureaucratTitle: lon >= 124 ? "Court Secretary" : "Grand Secretariat Clerk",
        strictPrecinct: true,
        armedForce: true,
        gateWarn: [
          "Halt at the Meridian Gate! Show your ivory pass tablet before crossing the outer marble court.",
          "Commoners without a memorial or summons may go no further than the outer court bridges.",
        ],
        gateGreet: ["Your way is clear, Magistrate.", "The Grand Secretariat is open for morning memorials."],
        weaponWarn: "Carrying bare steel inside the Imperial City is a capital offence — drop it now!",
        doorBar: {
          treasury: "The Board of Revenue vault is under imperial seal. Step back immediately.",
          archive: "Only Secretariat scholars and censors may inspect imperial memorials.",
          assembly: "The Hall of Supreme Audience is restricted to ranked officials in court dress.",
          guard: "Banner guardhouse — outsiders keep back.",
          private: "Inner imperial chambers — trespassers are seized on sight.",
        },
        parleyPass: "Your citation is in order. Proceed to the clerk's desk and keep silent in the hall.",
        parleyFail: "No ivory tally, no entry. Step back before I log your name with the Censorate.",
        bribeAccept: "Through the side screen, quietly — and I never saw you.",
        bribeRefuse: "Do you want us both flogged by the Censor? Move along.",
        seizeLine: "Arrest this intruder for breaching the Imperial Court!",
        attackLine: "Armed breach of the Imperial City — cut them down!",
      };
    case "classical-forum":
      return {
        // Classical Athens policed its assembly with publicly owned Scythian archers.
        guardTitle: lon > 19 && year < -146 ? "Scythian Archer"
          : year < -27 ? "Lictor" : year < 312 ? "Praetorian Sentry" : year < 460 ? "Palace Guardsman" : "Imperial Excubitor",
        bureaucratTitle: lon > 19 && year < -146 ? "Keeper of the Public Records" : "Tabularium Keeper",
        strictPrecinct: false,
        armedForce: true,
        gateWarn: [
          "Citizens are welcome on the Forum steps, but keep clear of the Aerarium treasury and the sealed law vaults.",
          "Mind your conduct in the Forum — the magistrates are sitting and the lictors are watching.",
        ],
        gateGreet: ["Greetings, Senator — the Curia is filling.", "Clear passage to the Basilica."],
        weaponWarn: "No weapons inside the sacred boundary of the Forum! Drop it right now!",
        doorBar: {
          treasury: "The Aerarium treasury is barred to private citizens. Back away from the vault.",
          archive: "The Tabularium's bronze tablets and census rolls require a magistrate's clerk.",
          assembly: "Only senators and summoned envoys cross onto the Curia floor.",
          guard: "Lictors' vestibule — step out into the portico.",
          private: "Magistrate's inner chamber — private business.",
        },
        parleyPass: "Fair enough — the quaestor did expect a messenger. Go on through.",
        parleyFail: "Save the rhetoric for the Rostra — you have no warrant here.",
        bribeAccept: "Move fast while the quaestor is busy at the tables.",
        bribeRefuse: "Keep your silver; the tribunes watch this door.",
        seizeLine: "Lictors! Seize them for the carcer!",
        attackLine: "Weapons in the Forum — defend the magistrates!",
      };
    case "imperial-divan":
      return {
        guardTitle: lon >= 26 && lon <= 45 && year >= 1380 ? "Janissary Gatekeeper"
          : lon >= 60 && year >= 1526 ? "Ahadi Guardsman" : lon >= 60 ? "Palace Guardsman" : "Caliph's Guardsman",
        bureaucratTitle: "Divan Secretary",
        strictPrecinct: true,
        armedForce: true,
        gateWarn: [
          "Halt at the Gate of Felicity! Petitioners leave their papers in the outer court — no outsider enters the inner Divan uncalled.",
          "Mind the water channels and keep your voice low; the Vizier's council is in session.",
        ],
        gateGreet: ["Peace be upon you — the Divan awaits.", "Pass through the iwan, Effendi."],
        weaponWarn: "Surrender your weapon at the royal gate — nobody bears arms before the Divan!",
        doorBar: {
          treasury: "The Imperial Treasury vault is locked by the Vizier's seal. Step back.",
          archive: "Chancery registers and royal firmans are restricted to sworn scribes.",
          assembly: "The Grand Divan is in closed session — only ministers and summoned envoys enter.",
          guard: "Gatehouse watch — clear the doorway.",
          private: "Inner royal court — forbidden to outsiders.",
        },
        parleyPass: "Very well — you speak like a man of the chancery. Go in quietly.",
        parleyFail: "Without the Vizier's seal, you do not cross this carpet.",
        bribeAccept: "Slip past behind the screen — and do not be seen.",
        bribeRefuse: "Not for ten times that purse. Step back.",
        seizeLine: "Guards! Take this trespasser to the dungeon!",
        attackLine: "Armed intruder in the Divan — strike!",
      };
    case "meso-ceremonial":
      return {
        guardTitle: "Precinct Warrior",
        bureaucratTitle: "Tribute Steward",
        strictPrecinct: true,
        armedForce: true,
        gateWarn: [
          "Halt at the precinct wall! Only nobles, priests, and summoned tribute-bearers mount the great ceremonial terrace.",
          "Stay on the outer flagstone plaza — the codex house and tribute vaults are closely guarded.",
        ],
        gateGreet: ["Pass onto the terrace.", "The council elders are gathered above."],
        weaponWarn: "Lay down your weapon on sacred ground at once!",
        doorBar: {
          treasury: "The tribute stores belong to the ruler and the city. Step back.",
          archive: "The painted codices and land tallies are kept by the elders alone.",
          assembly: "The noble council hall is closed to commoners without summons.",
          guard: "Warrior watch house — turn back now.",
          private: "Inner ceremonial chamber — forbidden ground.",
        },
        parleyPass: "You know the tribute tallies well. Pass inside and speak to the steward.",
        parleyFail: "You wear no noble insignia and bear no tribute seal. Leave this doorway.",
        bribeAccept: "Go quickly while the elders debate.",
        bribeRefuse: "No bribe opens the ruler's storehouse.",
        seizeLine: "Seize the trespasser!",
        attackLine: "Intruder with weapons in the sacred precinct — attack!",
      };
    case "african-royal":
      return {
        guardTitle: lon <= 20 ? "Dogari Royal Guard" : "Palace Spearman",
        bureaucratTitle: "Court Linguist",
        strictPrecinct: true,
        armedForce: true,
        gateWarn: [
          "Stop at the royal gate! State your business to the Court Linguist before entering the audience plaza.",
          "Visitors keep to the outer court — the royal granary, treasury, and council chamber are barred to strangers.",
        ],
        gateGreet: ["Welcome to the royal court — the elders are seated.", "Pass freely inside."],
        weaponWarn: "No stranger carries a weapon inside the royal compound — put it away now!",
        doorBar: {
          treasury: "The royal treasury and tribute stores are guarded day and night. Step back.",
          archive: "Royal letters and treaty rolls are kept for the scribes and elders.",
          assembly: "The Council of Elders sits in private — wait in the outer court.",
          guard: "Royal watch post — move back.",
          private: "Inner royal compound — outsiders may not cross.",
        },
        parleyPass: "Your words are clear and respectful. Enter and greet the elders properly.",
        parleyFail: "A smooth tongue is not a summons from the palace. Step back.",
        bribeAccept: "Go in quickly before the chamberlain returns.",
        bribeRefuse: "Keep your goods — the king's guards are not bought.",
        seizeLine: "Guards! Hold this intruder!",
        attackLine: "Armed breach of the royal compound — stop them!",
      };
    case "beaux-arts-palais": {
      const guardTitle = uk ? "Royal Guard" : france ? "Garde Républicaine" : "Chancery Guard";
      const bureaucratTitle = uk ? "Whitehall Clerk" : france ? "Chancery Usher" : "Ministry Secretary";
      return {
        guardTitle,
        bureaucratTitle,
        strictPrecinct: false,
        armedForce: year < 1945,
        gateWarn: [
          "Mind the iron gates — the Cour d'Honneur and public galleries are open, but ministries and archives require a pass.",
          "Hold a moment: state your business if you're heading into the Chancery or Treasury wing.",
        ],
        gateGreet: ["Good morning, Deputy — the chamber sits shortly.", "Right this way through the Cour d'Honneur."],
        weaponWarn: "Put that weapon away immediately! Armed visitors are barred from the Palais!",
        doorBar: {
          treasury: "State Treasury vault — authorized finance officers only.",
          archive: "The National Archives require a minister's slip or clerk's credentials.",
          assembly: "Deputies and accredited press only on the chamber floor.",
          guard: "Guard post — please step back into the vestibule.",
          private: "Ministerial cabinet — private session.",
        },
        parleyPass: "Very well, you clearly have official business. Go right ahead.",
        parleyFail: "No pass, no entry — please apply at the public desk in the forecourt.",
        bribeAccept: "Quietly through the side door, and don't make me regret it.",
        bribeRefuse: "Put your money away before I call the sergeant.",
        seizeLine: "Arrest this intruder — call the prefecture!",
        attackLine: "Armed intruder in the Palais — subdue them!",
      };
    }
    case "civic-colonial":
      return {
        guardTitle: "Palacio Dragoon",
        bureaucratTitle: "Cabildo Clerk",
        strictPrecinct: false,
        armedForce: true,
        gateWarn: [
          "Citizens may cross the plaza and read the notices, but the Royal Treasury and Governor's archive require written clearance.",
          "Halt a moment — keep to the public arcade unless you have a docket for the Cabildo.",
        ],
        gateGreet: ["Good day, Magistrate — the Cabildo is in session.", "Pass freely into the Palacio."],
        weaponWarn: "Sheathe that weapon on Palacio grounds or you'll spend the night in the cells!",
        doorBar: {
          treasury: "The Royal Treasury strongroom is barred — step back from the iron door.",
          archive: "Deeds, decrees, and customs rolls are restricted to clerks and magistrates.",
          assembly: "The council chamber is restricted to deputies and summoned petitioners.",
          guard: "Palacio guardhouse — keep out of the barracks.",
          private: "Governor's private quarters — no entry.",
        },
        parleyPass: "Everything sounds in order. Head inside and sign the clerk's register.",
        parleyFail: "Without a stamped petition, you stay in the courtyard.",
        bribeAccept: "Go on — and keep out of the Governor's sight.",
        bribeRefuse: "Not enough silver to risk a court-martial.",
        seizeLine: "Dragoons! Arrest them!",
        attackLine: "Armed trespasser in the Palacio — stop them!",
      };
    case "modern-civic":
      return {
        guardTitle: "Capitol Security Officer",
        bureaucratTitle: "Protocol Officer",
        strictPrecinct: false,
        armedForce: false,
        gateWarn: [
          "Welcome to the civic plaza — public galleries are open, but restricted archives and vaults require official credentials.",
          "Security checkpoint ahead: keep clear of staff-only ministry wings unless you have a badge.",
        ],
        gateGreet: ["Good morning — badge recognized, go right ahead.", "Session starts on the hour."],
        weaponWarn: "Security alert! Drop that weapon on government grounds right now!",
        doorBar: {
          treasury: "Restricted Treasury vault — authorized personnel with clearance only.",
          archive: "National Registry archive — credentialed staff and researchers only.",
          assembly: "Restricted chamber floor — legislators and accredited staff only.",
          guard: "Security control room — no public access.",
          private: "Restricted ministerial office — badge required.",
        },
        parleyPass: "All right, your credentials check out. Sign the log and head in.",
        parleyFail: "I can't verify your clearance. Please step back to the public concourse.",
        bribeAccept: "Look — five minutes, stay out of the cameras.",
        bribeRefuse: "Attempting to bribe a federal officer is an arrestable offence. Step back.",
        seizeLine: "Security! Detain them!",
        attackLine: "Armed subject in the building — neutralize the threat!",
      };
    case "capitol-mall":
    default:
      return {
        guardTitle: uk ? "Parliamentary Guard" : lon >= -77.2 && lon <= -76.8 && lat >= 38.7 && lat <= 39.1 ? "Capitol Police Officer" : "Police Officer",
        bureaucratTitle: "Chief Clerk",
        strictPrecinct: false,
        armedForce: year < 1950,
        gateWarn: [
          "The Mall and public rotunda are open to visitors, but keep out of the Treasury vault and restricted archives.",
          "Hold on — state your business if you're heading into the Records or Treasury pavilions.",
        ],
        gateGreet: ["Morning, Senator — the floor is coming to order.", "Right this way, sir — doors are open."],
        weaponWarn: "Put that weapon down right now! No arms are allowed on Capitol grounds!",
        doorBar: {
          treasury: "Treasury vault — authorized officers only. Step back from the door.",
          archive: "Hall of Records vault — clerks, archivists, and legislators only.",
          assembly: "Legislative floor — members and accredited staff only.",
          guard: "Sergeant-at-Arms post — authorized personnel only.",
          private: "Private committee rooms — no public entry.",
        },
        parleyPass: "Sounds legitimate — go on inside and check in with the chief clerk.",
        parleyFail: "Sorry, without a committee pass or clerk's warrant I can't let you through.",
        bribeAccept: "Alright — quick look only, and keep away from the Sergeant-at-Arms.",
        bribeRefuse: "Keep your money before I write you up for bribery.",
        seizeLine: "Capitol Police — you're under arrest for trespassing!",
        attackLine: "Armed intruder in the Capitol — stop them!",
      };
  }
}
