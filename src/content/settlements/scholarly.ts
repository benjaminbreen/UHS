/** Procedural global registry of scholarly precincts: monasteries, universities,
 * great libraries, madrasas, academies, schools, observatories and physic gardens (-2600 BCE to 2060 CE).
 *
 * Works procedurally for any settlement on Earth that fits the era, cultural family,
 * and scale:
 *   - "grand" (major cities radius >= 70 or famous seats of learning): full campus superblock
 *     with Hero Hall + flanking Scriptorium/Lecture Wing + Observatory or Botanical Conservatory
 *     outbuilding + landscaped cloister/quadrangle + enclosure + beadle/porter + scholars.
 *   - "college" (mid-sized towns radius >= 44): Hero Hall or Academy + flanking Wing or Observatory
 *     around a paved/garden study court.
 *   - "school" (smaller literate towns radius >= 26): period town schoolhouse / monastic school /
 *     madrasa classroom wired as a working school venue for teachers and children.
 */
import type { WorldSetting } from "../geography/types";
import { monasticProfile } from "./monasteries";
import type { PrecinctSiting } from "./precincts";

export type ScholarComplexId =
  | "alexandrian-library"
  | "mesopotamian-eduba"
  | "medieval-abbey"
  | "collegiate-university"
  | "islamic-madrasa"
  | "buddhist-vihara"
  | "east-asian-academy"
  | "meso-calmecac"
  | "sahelian-sankore"
  | "modern-campus";

export type ScholarGroundArchetype =
  | "quad-cloister"
  | "fountain-court"
  | "peristyle-grove"
  | "academy-garden"
  | "terrace-court";

export type ScholarScaleTier = "grand" | "college" | "school";

export type ScholarStationKind = "scriptorium" | "observatory";

export type ScholarComplexSpec = {
  id: ScholarComplexId;
  mainFrame: string;
  wingFrame: string;
  observatoryFrame: string;
  outbuildingFrame: string;
  schoolFrame: string;
  archetype: ScholarGroundArchetype;
  position: PrecinctSiting["position"];
  enclosure: "cloister-wall" | "grille" | "vermilion-wall" | "mudbrick-wall" | "open-campus";
  paving: "slab" | "cobble" | "sand";
  heroLabel: string;
  wingLabel: string;
  observatoryLabel: string;
  outbuildingLabel: string;
  schoolLabel: string;
  districtLabel: string;
  about: string;
  keeperRole: string;
  scholarRoles: readonly string[];
  courtProps: readonly { prop: string; label: string }[];
  evidence: {
    status: "inferred";
    note: string;
  };
};

export const SCHOLAR_COMPLEXES: Record<ScholarComplexId, ScholarComplexSpec> = {
  "alexandrian-library": {
    id: "alexandrian-library",
    mainFrame: "worksite-scholar-alexandrian-main",
    wingFrame: "worksite-scholar-alexandrian-wing",
    observatoryFrame: "worksite-scholar-observatory-ancient",
    outbuildingFrame: "worksite-scholar-alexandrian-wing",
    schoolFrame: "worksite-scholar-alexandrian-wing",
    archetype: "peristyle-grove",
    position: "garden",
    enclosure: "cloister-wall",
    paving: "slab",
    heroLabel: "Great Library & Mouseion",
    wingLabel: "Peristyle Scroll Stoa",
    observatoryLabel: "Armillary Terrace & Star Chamber",
    outbuildingLabel: "Rhetoric & Philosophy Stoa",
    schoolLabel: "Grammar & Rhetoric School",
    districtLabel: "Library & Mouseion Precinct",
    about:
      "A marble-colonnaded classical library and philosophical school housing pigeonholed papyrus scrolls, shaded peristyle walks, and an astronomical terrace.",
    keeperRole: "Chief Librarian",
    scholarRoles: ["Philosopher", "Keeper of Scrolls", "Astronomer", "Grammarian"],
    courtProps: [
      { prop: "bench", label: "Marble exedra bench" },
      { prop: "flowerTub", label: "Laurel marble planter" },
      { prop: "amphoraStack", label: "Sealed scroll jars" },
    ],
    evidence: {
      status: "inferred",
      note: "Informed by the Alexandrian Mouseion, the Library of Pergamum, the Athenian Lyceum, and Roman imperial libraries.",
    },
  },
  "mesopotamian-eduba": {
    id: "mesopotamian-eduba",
    mainFrame: "worksite-scholar-eduba-main",
    wingFrame: "worksite-scholar-eduba-wing",
    observatoryFrame: "worksite-scholar-observatory-ancient",
    outbuildingFrame: "worksite-scholar-eduba-wing",
    schoolFrame: "worksite-scholar-eduba-wing",
    archetype: "terrace-court",
    position: "rise",
    enclosure: "mudbrick-wall",
    paving: "sand",
    heroLabel: "Eduba — House of Tablets",
    wingLabel: "Clay-Tablet Archive & Kiln",
    observatoryLabel: "Ziggurat Stargazing Platform",
    outbuildingLabel: "Junior Scribes' Annex",
    schoolLabel: "Scribal Tablet House",
    districtLabel: "Scribal House & Archive Precinct",
    about:
      "A sun-baked mudbrick and glazed-tile scribal academy where apprentices press reed styli into wet clay tablets, copy bilingual lexical lists, and chart planetary omens.",
    keeperRole: "Master of the Tablet House",
    scholarRoles: ["Master Scribe", "Chaldean Astronomer", "Keeper of Tablets", "Apprentice Scribe"],
    courtProps: [
      { prop: "amphoraStack", label: "Clay tablet storage jars" },
      { prop: "zir", label: "Wet-clay tempering basin" },
      { prop: "bench", label: "Mudbrick scribal bench" },
    ],
    evidence: {
      status: "inferred",
      note: "Informed by Old Babylonian Nippur tablet houses (eduba), Ashurbanipal's Nineveh library, and Egyptian Houses of Life (Per-Ankh).",
    },
  },
  "medieval-abbey": {
    id: "medieval-abbey",
    mainFrame: "worksite-scholar-abbey-main",
    wingFrame: "worksite-scholar-abbey-wing",
    observatoryFrame: "worksite-scholar-observatory-ancient",
    outbuildingFrame: "worksite-scholar-herbarium",
    schoolFrame: "worksite-scholar-abbey-wing",
    archetype: "quad-cloister",
    position: "garden",
    enclosure: "cloister-wall",
    paving: "slab",
    heroLabel: "Cloistered Abbey & Great Scriptorium",
    wingLabel: "Scriptorium & Chapter Library",
    observatoryLabel: "Abbey Astrolabe & Sundial Tower",
    outbuildingLabel: "Monastic Physic Conservatory",
    schoolLabel: "Cathedral & Abbey Grammar School",
    districtLabel: "Abbey Cloister & Scriptorium",
    about:
      "A stone cloistered monastery and scriptorium crowned by a stained-glass rose window and copper flèche, where monks copy illuminated manuscripts and tend the physic garden.",
    keeperRole: "Armarius (Abbey Librarian)",
    scholarRoles: ["Scriptorium Monk", "Illuminator", "Monastic Herbalist", "Novice"],
    courtProps: [
      { prop: "bench", label: "Cloister stone bench" },
      { prop: "flowerTub", label: "Physic herb planter" },
      { prop: "pavementBoard", label: "Chapter hours & notices" },
    ],
    evidence: {
      status: "inferred",
      note: "Reflects Benedictine, Cistercian, and Orthodox monastic cloisters, scriptoria, cathedral schools, and physic gardens (500–1600).",
    },
  },
  "collegiate-university": {
    id: "collegiate-university",
    mainFrame: "worksite-scholar-university-main",
    wingFrame: "worksite-scholar-university-wing",
    observatoryFrame: "worksite-scholar-observatory-dome",
    outbuildingFrame: "worksite-scholar-herbarium",
    schoolFrame: "worksite-scholar-school-historic",
    archetype: "quad-cloister",
    position: "garden",
    enclosure: "grille",
    paving: "cobble",
    heroLabel: "University College & Great Library",
    wingLabel: "Fellows' Hall & Lecture Rooms",
    observatoryLabel: "University Astronomical Observatory",
    outbuildingLabel: "Botanical Conservatory & Herbarium",
    schoolLabel: "Town Grammar School",
    districtLabel: "University Quadrangle & Grounds",
    about:
      "A red-brick and honey-limestone collegiate quadrangle watched over by a crenellated clock gatehouse, housing chained-shelf libraries, lecture halls, and an equatorial telescope dome.",
    keeperRole: "Chief Librarian & Beadle",
    scholarRoles: ["Professor", "Chief Librarian", "Astronomer", "Undergraduate"],
    courtProps: [
      { prop: "bench", label: "Collegiate quad bench" },
      { prop: "pavementBoard", label: "Lecture timetable board" },
      { prop: "flowerTub", label: "Stone quadrangle urn" },
    ],
    evidence: {
      status: "inferred",
      note: "Draws on European and colonial collegiate quadrangles (Oxford, Bologna, Salamanca, Sorbonne, Harvard, Heidelberg) and observatory/botanic outbuildings.",
    },
  },
  "islamic-madrasa": {
    id: "islamic-madrasa",
    mainFrame: "worksite-scholar-madrasa-main",
    wingFrame: "worksite-scholar-madrasa-wing",
    observatoryFrame: "worksite-scholar-observatory-ancient",
    outbuildingFrame: "worksite-scholar-madrasa-wing",
    schoolFrame: "worksite-scholar-madrasa-wing",
    archetype: "fountain-court",
    position: "garden",
    enclosure: "cloister-wall",
    paving: "slab",
    heroLabel: "Grand Madrasa & House of Wisdom",
    wingLabel: "Manuscript Library & Astrolabe Cloister",
    observatoryLabel: "Maragheh & Zij Star Observatory",
    outbuildingLabel: "Students' Hujra & Translation Wing",
    schoolLabel: "Kuttab & Neighbourhood Madrasa",
    districtLabel: "Madrasa & Library Court",
    about:
      "A four-iwan turquoise-tiled madrasa and translation house gathered round a cooling fountain court, uniting jurisprudence, medicine, calligraphy, and precision planetary tables.",
    keeperRole: "Khazin al-Kutub (Keeper of Books)",
    scholarRoles: ["Mudarris", "Munajjim", "Khazin al-Kutub", "Talib"],
    courtProps: [
      { prop: "flowerTub", label: "Courtyard citrus planter" },
      { prop: "bench", label: "Carved limestone study seat" },
      { prop: "zir", label: "Marble ablution jar" },
    ],
    evidence: {
      status: "inferred",
      note: "Draws on Al-Qarawiyyin, Al-Azhar, Baghdad's Bayt al-Hikma, Samarkand's Ulugh Beg Madrasa & Observatory, and Ottoman külliye complexes.",
    },
  },
  "buddhist-vihara": {
    id: "buddhist-vihara",
    mainFrame: "worksite-scholar-vihara-main",
    wingFrame: "worksite-scholar-vihara-wing",
    observatoryFrame: "worksite-scholar-observatory-ancient",
    outbuildingFrame: "worksite-scholar-vihara-wing",
    schoolFrame: "worksite-scholar-vihara-wing",
    archetype: "fountain-court",
    position: "garden",
    enclosure: "cloister-wall",
    paving: "slab",
    heroLabel: "Mahavihara Monastery & Debate Hall",
    wingLabel: "Tripitaka Palm-Leaf Library",
    observatoryLabel: "Jyotisha Sundial & Sky Terrace",
    outbuildingLabel: "Monks' Cloister & Medicine Hall",
    schoolLabel: "Monastic Pathshala & Wat School",
    districtLabel: "Mahavihara Monastic Precinct",
    about:
      "A red-brick and stucco monastic university crowned by a gilded stupa-spire, where resident monks debate logic, copy palm-leaf sutras, and chart lunar calendars.",
    keeperRole: "Keeper of the Tripitaka",
    scholarRoles: ["Acharya", "Jyotishi", "Sutra Keeper", "Novice Monk"],
    courtProps: [
      { prop: "flowerTub", label: "Lotus courtyard planter" },
      { prop: "bench", label: "Shaded stone debate bench" },
      { prop: "zir", label: "Pilgrims' water jar" },
    ],
    evidence: {
      status: "inferred",
      note: "Informed by Nalanda, Vikramashila, Taxila, Anuradhapura mahaviharas, and Southeast Asian monastic teaching wats.",
    },
  },
  "east-asian-academy": {
    id: "east-asian-academy",
    mainFrame: "worksite-scholar-academy-main",
    wingFrame: "worksite-scholar-academy-wing",
    observatoryFrame: "worksite-scholar-observatory-ancient",
    outbuildingFrame: "worksite-scholar-academy-wing",
    schoolFrame: "worksite-scholar-academy-wing",
    archetype: "academy-garden",
    position: "garden",
    enclosure: "vermilion-wall",
    paving: "slab",
    heroLabel: "Imperial Academy & Hall of Classics",
    wingLabel: "Classics Pavilion & Examination Wing",
    observatoryLabel: "Imperial Armillary Terrace",
    outbuildingLabel: "Woodblock & Inkstone Studio",
    schoolLabel: "Local Academy & Parish School",
    districtLabel: "Confucian Academy & Garden Court",
    about:
      "A sweeping double-eaved academy framed by vermilion pillars and marble balustrades, where candidates study the classics, compose calligraphy, and maintain the calendar.",
    keeperRole: "Academy Libationer & Keeper",
    scholarRoles: ["Boshi Scholar", "Taishi Astronomer", "Classics Keeper", "Exam Candidate"],
    courtProps: [
      { prop: "flowerTub", label: "Courtyard pine & peony tub" },
      { prop: "bench", label: "Carved stone garden bench" },
      { prop: "pavementBoard", label: "Imperial examination notices" },
    ],
    evidence: {
      status: "inferred",
      note: "Informed by China's Guozijian and White Deer Grotto Shuyuan, Korea's Sungkyunkwan and Seowon, Japan's Ashikaga Gakko, and Vietnam's Temple of Literature.",
    },
  },
  "meso-calmecac": {
    id: "meso-calmecac",
    mainFrame: "worksite-scholar-calmecac-main",
    wingFrame: "worksite-scholar-calmecac-wing",
    observatoryFrame: "worksite-scholar-observatory-ancient",
    outbuildingFrame: "worksite-scholar-calmecac-wing",
    schoolFrame: "worksite-scholar-calmecac-wing",
    archetype: "terrace-court",
    position: "rise",
    enclosure: "cloister-wall",
    paving: "slab",
    heroLabel: "Great Calmecac & Hall of Wisdom",
    wingLabel: "Amoxcalli — House of Codices",
    observatoryLabel: "Sky-Watcher's Sighting Terrace",
    outbuildingLabel: "Novices' Courtyard Hall",
    schoolLabel: "Neighbourhood Telpochcalli School",
    districtLabel: "Calmecac & Codex Precinct",
    about:
      "A stepped lime-stucco and red-ochre priestly academy where tlamatinime sages teach rhetoric, sacred astronomy, herbal medicine, and folded amate-bark codex painting.",
    keeperRole: "Tlamatini (Master Sage)",
    scholarRoles: ["Tlamatini Sage", "Sky-Watcher", "Tlacuilo Scribe", "Calmecac Novice"],
    courtProps: [
      { prop: "amphoraStack", label: "Pigment & copal jars" },
      { prop: "flowerTub", label: "Marigold stone planter" },
      { prop: "bench", label: "Plastered courtyard bench" },
    ],
    evidence: {
      status: "inferred",
      note: "Informed by Nahua calmecac and amoxcalli schools, Classic Maya scribal houses, and Inca yachaywasi schools of Cusco.",
    },
  },
  "sahelian-sankore": {
    id: "sahelian-sankore",
    mainFrame: "worksite-scholar-sankore-main",
    wingFrame: "worksite-scholar-sankore-wing",
    observatoryFrame: "worksite-scholar-observatory-ancient",
    outbuildingFrame: "worksite-scholar-sankore-wing",
    schoolFrame: "worksite-scholar-sankore-wing",
    archetype: "terrace-court",
    position: "rise",
    enclosure: "mudbrick-wall",
    paving: "sand",
    heroLabel: "Sankore Madrasa & Manuscript Library",
    wingLabel: "Scholars' Study & Copyist Compound",
    observatoryLabel: "Sahara Star-Sighting Terrace",
    outbuildingLabel: "Binding & Ink Compound",
    schoolLabel: "Qur'anic & Scribal Courtyard School",
    districtLabel: "Sankore Scholars' Quarter",
    about:
      "A monumental ochre-adobe madrasa bristling with palm-wood toron beams, preserving tens of thousands of leather-bound astronomy, law, and poetry manuscripts.",
    keeperRole: "Head Shaykh & Manuscript Keeper",
    scholarRoles: ["Shaykh Scholar", "Manuscript Copyist", "Astronomer", "Talib Student"],
    courtProps: [
      { prop: "zir", label: "Cool clay water jar" },
      { prop: "bench", label: "Earthen shaded study bench" },
      { prop: "amphoraStack", label: "Leather manuscript chests" },
    ],
    evidence: {
      status: "inferred",
      note: "Informed by Timbuktu's Sankore and Djinguereber teaching mosques, Djenne scholarly compounds, and Sahelian manuscript libraries.",
    },
  },
  "modern-campus": {
    id: "modern-campus",
    mainFrame: "worksite-scholar-modern-main",
    wingFrame: "worksite-scholar-modern-wing",
    observatoryFrame: "worksite-scholar-observatory-dome",
    outbuildingFrame: "worksite-scholar-herbarium",
    schoolFrame: "worksite-scholar-school-modern",
    archetype: "quad-cloister",
    position: "garden",
    enclosure: "open-campus",
    paving: "slab",
    heroLabel: "University Research Library & Commons",
    wingLabel: "Science & Seminar Building",
    observatoryLabel: "Campus Astrophysical Observatory",
    outbuildingLabel: "Research Botanical Glasshouse",
    schoolLabel: "Municipal Public School",
    districtLabel: "University Campus & Science Quad",
    about:
      "A sunlit glass, limestone, and cedar university library with rooftop solar panels, paired seminar laboratories, botanical research glasshouse, and observatory dome.",
    keeperRole: "Head Research Librarian",
    scholarRoles: ["Professor", "Astrophysicist", "Research Librarian", "Graduate Student"],
    courtProps: [
      { prop: "bench", label: "Campus quadrangle bench" },
      { prop: "pavementBoard", label: "Campus directory & seminars" },
      { prop: "flowerTub", label: "Architectural concrete planter" },
    ],
    evidence: {
      status: "inferred",
      note: "Reflects post-1945 research university libraries, science quads, observatories, and public school campuses worldwide.",
    },
  },
};

export type ResolvedScholarPrecinct = {
  spec: ScholarComplexSpec;
  tier: ScholarScaleTier;
  heroName: string;
  wingName: string;
  observatoryName: string;
  outbuildingName: string;
  districtName: string;
  hasObservatory: boolean;
  hasConservatory: boolean;
};

const inBox = (lon: number, lat: number, w: number, s: number, e: number, n: number) =>
  lon >= w && lon <= e && lat >= s && lat <= n;

type HistoricSeat = {
  match: RegExp;
  years: readonly [number, number];
  family: ScholarComplexId;
  heroName: string;
  wingName: string;
  observatoryName: string;
  districtName: string;
  observatory?: boolean;
};

const HISTORIC_SEATS: readonly HistoricSeat[] = [
  {
    match: /\balexandria\b/i, years: [-320, 420], family: "alexandrian-library",
    heroName: "Great Library & Mouseion of Alexandria", wingName: "Daughter Library of the Serapeum",
    observatoryName: "Ptolemaic Armillary Terrace", districtName: "Bruchion — Mouseion & Great Library", observatory: true,
  },
  {
    match: /\bathens\b/i, years: [-450, 530], family: "alexandrian-library",
    heroName: "The Academy & Lyceum", wingName: "Peripatetic Scroll Stoa",
    observatoryName: "Tower of the Winds & Sundial", districtName: "Philosophers' Grove & Academy", observatory: true,
  },
  {
    match: /\bnippur|babylon|ur\b|nineveh|uruk/i, years: [-2600, -300], family: "mesopotamian-eduba",
    heroName: "Great Eduba — House of Tablets", wingName: "Royal Cuneiform Library",
    observatoryName: "Chaldean Sky-Sighting Terrace", districtName: "Scribal Quarter & Tablet House", observatory: true,
  },
  {
    match: /\bluxor|thebes|memphis\b/i, years: [-2500, -30], family: "mesopotamian-eduba",
    heroName: "Per-Ankh — Great House of Life", wingName: "Royal Papyrus & Medicine Archive",
    observatoryName: "Merkhet Star-Clock Terrace", districtName: "House of Life Scribal Precinct", observatory: true,
  },
  {
    match: /\bnalanda|pataliputra|patna|varanasi|taxila\b/i, years: [-300, 1250], family: "buddhist-vihara",
    heroName: "Mahavihara — Great Monastic University", wingName: "Ratnasagara (Ocean of Jewels Library)",
    observatoryName: "Jyotisha Astronomical Terrace", districtName: "Mahavihara Scholars' Precinct", observatory: true,
  },
  {
    match: /\bbaghdad\b/i, years: [780, 1260], family: "islamic-madrasa",
    heroName: "Bayt al-Hikma (House of Wisdom)", wingName: "Mustansiriya Translation Cloister",
    observatoryName: "Al-Shammasiyya Observatory", districtName: "House of Wisdom & Scholars' Court", observatory: true,
  },
  {
    match: /\bsamarkand|bukhara|maragheh|isfahan|shiraz\b/i, years: [1000, 1900], family: "islamic-madrasa",
    heroName: "Grand Madrasa of the Registan", wingName: "Manuscript & Calligraphy Cloister",
    observatoryName: "Ulugh Beg Sextant Observatory", districtName: "Registan Madrasa & Observatory", observatory: true,
  },
  {
    match: /\bfez|fes|cairo|cordoba|damascus|istanbul|constantinople\b/i, years: [750, 1920], family: "islamic-madrasa",
    heroName: "Al-Qarawiyyin & Great Madrasa", wingName: "Khizanat al-Kutub (Library Wing)",
    observatoryName: "Muwaqqit Timekeeper's Observatory", districtName: "Great Madrasa & Library Precinct", observatory: true,
  },
  {
    match: /\btimbuktu|djenne|gao|kano\b/i, years: [1100, 1920], family: "sahelian-sankore",
    heroName: "Sankore Madrasa & Manuscript Hall", wingName: "Timbuktu Scribes' & Binders' Compound",
    observatoryName: "Saharan Star-Sighting Terrace", districtName: "Sankore University Quarter", observatory: true,
  },
  {
    match: /\boxford|cambridge|bologna|paris|salamanca|heidelberg|prague|uppsala|padua|edinburgh|leiden\b/i, years: [1150, 1945], family: "collegiate-university",
    heroName: "Old University College & Library", wingName: "Divinity & Fellows' Lecture Hall",
    observatoryName: "Radcliffe & University Observatory", districtName: "University Quadrangle", observatory: true,
  },
  {
    match: /\blondon|greenwich|boston|new york|philadelphia|vienna|berlin|rome|florence|venice|lisbon|madrid\b/i, years: [1500, 1945], family: "collegiate-university",
    heroName: "Royal Academy & University Library", wingName: "Natural Philosophy & Seminar Wing",
    observatoryName: "Royal Astronomical Observatory", districtName: "Academy & Observatory Grounds", observatory: true,
  },
  {
    match: /\bbeijing|nanjing|chang'an|xi'an|hangzhou|kaifeng|luoyang|suzhou|seoul|kaesong|kyoto|edo|tokyo|hanoi\b/i, years: [-150, 1920], family: "east-asian-academy",
    heroName: "Guozijian — Imperial Academy & Classics Hall", wingName: "Pavilion of Classics & Examination Wing",
    observatoryName: "Imperial Armillary Observatory", districtName: "Imperial Academy & Ginkgo Court", observatory: true,
  },
  {
    match: /\btenochtitlan|mexico|texcoco|tikal|copan|palenque|cusco|cuzco\b/i, years: [-200, 1550], family: "meso-calmecac",
    heroName: "Great Calmecac & Yachaywasi", wingName: "Amoxcalli — House of Codices",
    observatoryName: "Zenith & Venus Sighting Tower", districtName: "Calmecac & Sky-Watchers' Precinct", observatory: true,
  },
];

export function scholarFamilyFor(s: WorldSetting): ScholarComplexId | undefined {
  const { year, lon, lat, culture } = s;
  if (year < -2600) return undefined;
  if (year >= 1946) return "modern-campus";

  // Pre-550 CE ancient literate traditions
  if (year < 550) {
    if (culture === "mesoamerican" || culture === "andean" || inBox(lon, lat, -110, -25, -60, 26))
      return year >= -300 ? "meso-calmecac" : undefined;
    if (culture === "east-asian" || inBox(lon, lat, 100, 18, 146, 46))
      return year >= -200 ? "east-asian-academy" : undefined;
    if (culture === "south-asian" || culture === "southeast-asian" || inBox(lon, lat, 66, 5, 110, 35))
      return year >= -300 ? "buddhist-vihara" : undefined;
    if (year >= -400 && (culture === "european" || inBox(lon, lat, -10, 29, 36, 48)))
      return "alexandrian-library";
    if (culture === "north-african-west-asian" || inBox(lon, lat, 28, 22, 60, 40))
      return "mesopotamian-eduba";
    return undefined;
  }

  // 550–1945 CE regional scholarly traditions
  if (culture === "east-asian" || inBox(lon, lat, 100, 18, 146, 46))
    return year >= 1920 ? "collegiate-university" : "east-asian-academy";
  if (culture === "mesoamerican" || culture === "andean")
    return year < 1560 ? "meso-calmecac" : "collegiate-university";
  if (culture === "west-central-african" || culture === "east-southern-african" || inBox(lon, lat, -18, -35, 52, 19)) {
    if (year >= 900 && lat >= 4) return "sahelian-sankore";
    return year >= 1850 ? "collegiate-university" : undefined;
  }
  if (culture === "south-asian" || culture === "southeast-asian" || inBox(lon, lat, 66, -10, 126, 32)) {
    if (year >= 1860) return "collegiate-university";
    if (year >= 1200 && lon < 78 && lat > 22 && /delhi|agra|lahore|multan|lucknow|hyderabad/i.test(s.location ?? "")) return "islamic-madrasa";
    return "buddhist-vihara";
  }
  if (culture === "north-african-west-asian" || inBox(lon, lat, -10, 18, 74, 44)) {
    if (year >= 650 && (lon > 25 || lat < 37))
      return year >= 1920 ? "collegiate-university" : "islamic-madrasa";
    return year >= 1250 ? "collegiate-university" : "medieval-abbey";
  }
  // Europe, Americas, Australasia
  if (year < 1200) return "medieval-abbey";
  if (year < 1550 && (s.population ?? 0) < 28000 && !/university|college|student|professor/i.test(`${s.role ?? ""} ${s.location ?? ""}`))
    return "medieval-abbey";
  return "collegiate-university";
}

/** Resolve a procedural scholarly precinct for any qualifying town or city on Earth. */
export function scholarComplexFor(
  s: WorldSetting,
  radius?: number,
  location?: string,
): ResolvedScholarPrecinct | undefined {
  if (s.settlement === "camp" || s.settlement === "farm") return undefined;
  if (s.year < -2600) return undefined;
  const placeName = location ?? s.location ?? "";
  const pop = s.population ?? 0;
  const r = radius ?? (s.settlement === "city" ? 72 : s.settlement === "port" ? 56 : 30);
  const roleText = `${s.role ?? ""} ${s.venue ?? ""} ${placeName}`;
  const scholarlyPrompt = /\b(scholar|university|college|library|monastery|abbey|madrasa|academy|observatory|astronomer|librarian|professor|student|scribe|monk|botanist|school|teacher)\b/i.test(
    roleText,
  );

  const mon = s.monastic ? monasticProfile(s.monastic) : undefined;
  const historic = HISTORIC_SEATS.find(
    (h) => h.match.test(placeName) && s.year >= h.years[0] && s.year <= h.years[1],
  );
  const family = mon?.scholarFamily ?? historic?.family ?? scholarFamilyFor(s);
  if (!family) return undefined;
  const spec = SCHOLAR_COMPLEXES[family];

  // Scale procedurally by settlement size, population, historic standing, or scholarly start prompt.
  let tier: ScholarScaleTier | undefined;
  // After 1800 a large town was no longer a seat of learning for being large.
  const late = s.year >= 1800;
  if (mon || historic || r >= (late ? 120 : 70) || pop >= (late ? 600000 : 45000) || (scholarlyPrompt && r >= 48)) {
    tier = "grand";
  } else if (r >= (late ? 76 : 44) || pop >= (late ? 90000 : 8000) || (scholarlyPrompt && r >= 28)) {
    tier = "college";
  } else if (r >= 26 || scholarlyPrompt) {
    if (s.year >= -400 || family === "mesopotamian-eduba") tier = "school";
  }
  if (!tier) return undefined;

  const hasObservatory =
    tier === "grand" ||
    Boolean(historic?.observatory) ||
    /\b(astronom|observatory|star|planet|eclipse|calendar)\b/i.test(roleText);
  const hasConservatory =
    (tier === "grand" || /\b(botan|herb|physic|garden|naturalist)\b/i.test(roleText)) &&
    (s.year >= 1000 || !!mon) &&
    (family === "medieval-abbey" || family === "collegiate-university" || family === "modern-campus");

  const shortPlace = placeName.split(",")[0].trim();
  const heroName = historic?.heroName ?? (shortPlace && tier === "grand" ? `${shortPlace} ${spec.heroLabel}` : spec.heroLabel);
  return {
    spec,
    tier,
    heroName,
    wingName: historic?.wingName ?? spec.wingLabel,
    observatoryName: historic?.observatoryName ?? spec.observatoryLabel,
    outbuildingName: hasConservatory ? spec.outbuildingLabel : spec.wingLabel,
    districtName: historic?.districtName ?? (shortPlace ? `${shortPlace} ${spec.districtLabel}` : spec.districtLabel),
    hasObservatory,
    hasConservatory,
  };
}

/** Scholarly vault security titles & lines for the restricted rare-manuscript archive. */
export function scholarSecurityFor(id: ScholarComplexId) {
  const spec = SCHOLAR_COMPLEXES[id];
  return {
    guardTitle: spec.keeperRole,
    guardGreet: `The ${spec.keeperRole.toLowerCase()} nods over the lectern. "The stacks are open to you — handle the folios with clean hands."`,
    warn1: `The ${spec.keeperRole.toLowerCase()} steps across the threshold. "The rare-manuscript vault is closed to uncredentialed readers."`,
    warn2: `"I will not ask again — show a reader's pass or leave the restricted archive at once."`,
    parleyPass: `"Very well — sign the folio register and keep your lamp well clear of the parchment."`,
    parleyFail: `"Without a reader's pass or fellow's endorsement, these shelves stay locked."`,
    bribeAccept: `"A generous donation to the library binding fund. Come in quietly, and touch nothing carelessly."`,
    bribeRefuse: `"These manuscripts are worth more than coin. Step back from the door."`,
  };
}
