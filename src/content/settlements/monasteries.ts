import type { WorldSetting } from "../geography/types";
import type { ScholarComplexId } from "./scholarly";
import { random } from "../../core/random";

export const monasticKinds = [
  "benedictine-abbey",
  "orthodox-lavra",
  "christian-convent",
  "theravada-vihara",
  "mahayana-monastery",
  "tibetan-gompa",
] as const;

export type MonasticKind = (typeof monasticKinds)[number];

export type MonasticHour = {
  start: number;
  end: number;
  label: string;
  where: "sanctuary" | "cloister" | "work" | "refectory" | "alms" | "cell";
};

export type MonasticProfile = {
  id: MonasticKind;
  tradition: "christian" | "buddhist";
  label: string;
  sex: "male" | "female";
  scholarFamily: ScholarComplexId;
  religiousId: string;
  hospitalId: string;
  wall: "masonry" | "brick" | "drystone";
  leaderRole: string;
  noviceRole: string;
  roles: readonly string[];
  buildingNames: readonly string[];
  hours: readonly MonasticHour[];
  basis: "documented" | "reconstructed";
  note: string;
};

const CHRISTIAN_HOURS: readonly MonasticHour[] = [
  { start: 4.5, end: 6, label: "Chanting Matins and Lauds", where: "sanctuary" },
  { start: 6, end: 7.5, label: "Attending Chapter in the cloister", where: "cloister" },
  { start: 7.5, end: 11.5, label: "Monastic labour", where: "work" },
  { start: 11.5, end: 12.5, label: "Taking the silent refectory meal", where: "refectory" },
  { start: 13, end: 16.5, label: "Reading and work in the abbey", where: "work" },
  { start: 17, end: 18.5, label: "Singing Vespers in the choir", where: "sanctuary" },
  { start: 19.5, end: 20.5, label: "Chanting Compline before silence", where: "sanctuary" },
];

const BUDDHIST_HOURS: readonly MonasticHour[] = [
  { start: 4.5, end: 6, label: "Dawn chanting and meditation", where: "sanctuary" },
  { start: 6, end: 8, label: "Walking the morning alms round", where: "alms" },
  { start: 8.5, end: 11.5, label: "Sutra study, debate and monastery work", where: "work" },
  { start: 11.5, end: 12, label: "Taking the midday sangha meal", where: "refectory" },
  { start: 13, end: 16.5, label: "Sweeping the court and tending the monastery", where: "work" },
  { start: 17.5, end: 19, label: "Evening chanting and lighting the lamps", where: "sanctuary" },
  { start: 19.5, end: 20.5, label: "Quiet evening meditation", where: "cloister" },
];

export const MONASTIC_PROFILES: Record<MonasticKind, MonasticProfile> = {
  "benedictine-abbey": {
    id: "benedictine-abbey",
    tradition: "christian",
    label: "Benedictine Abbey",
    sex: "male",
    scholarFamily: "medieval-abbey",
    religiousId: "roman-parish",
    hospitalId: "european-infirmary",
    wall: "masonry",
    leaderRole: "Benedictine Abbot",
    noviceRole: "Novice Monk",
    roles: [
      "Benedictine Prior Monk",
      "Cantor Monk",
      "Armarius Scriptorium Monk",
      "Scriptorium Monk",
      "Infirmarian Monk",
      "Herbalist Garden Monk",
      "Cellarer Monk",
      "Almoner Monk",
      "Gatekeeper Monk",
      "Bakehouse Lay Monk",
      "Benedictine Choir Monk",
      "Novice Monk",
    ],
    buildingNames: [
      "Monks' Dormitory",
      "East Cloister Cells",
      "West Cloister Cells",
      "Refectory and Kitchen",
      "Abbot's Lodging",
      "Novices' House",
      "Almonry and Pilgrim Guest House",
      "Cellarer's Range",
      "Abbey Bakehouse and Brewhouse",
      "Abbey Granary and Store",
    ],
    hours: CHRISTIAN_HOURS,
    basis: "reconstructed",
    note: "A self-contained walled Benedictine or Cistercian abbey town after the Plan of St. Gall and Cluny, run under the Rule of St. Benedict.",
  },
  "orthodox-lavra": {
    id: "orthodox-lavra",
    tradition: "christian",
    label: "Orthodox Monastery (Lavra)",
    sex: "male",
    scholarFamily: "medieval-abbey",
    religiousId: "orthodox-monastery",
    hospitalId: "roman-xenodochium",
    wall: "masonry",
    leaderRole: "Hegumen Abbot",
    noviceRole: "Novice Monk",
    roles: [
      "Hieromonk",
      "Iconographer Monk",
      "Chanter Monk",
      "Scriptorium Monk",
      "Infirmarian Monk",
      "Cellarer Monk",
      "Garden Monk",
      "Gatekeeper Monk",
      "Orthodox Monk",
      "Novice Monk",
    ],
    buildingNames: [
      "Monks' Cell Range",
      "South Cell Gallery",
      "Trapeza (Refectory)",
      "Hegumen's Quarters",
      "Icon Workshop and Cells",
      "Archondariki (Guest House)",
      "Novices' Cells",
      "Monastery Bakery and Press",
      "Oil and Grain Vault",
      "Gatekeeper's Tower",
    ],
    hours: CHRISTIAN_HOURS,
    basis: "reconstructed",
    note: "A fortified Eastern Orthodox cenobitic monastery (lavra) after Mount Athos, Meteora, and Kiev Pechersk, with cells ringing the katholikon.",
  },
  "christian-convent": {
    id: "christian-convent",
    tradition: "christian",
    label: "Cloistered Convent & Abbey",
    sex: "female",
    scholarFamily: "medieval-abbey",
    religiousId: "roman-parish",
    hospitalId: "european-infirmary",
    wall: "masonry",
    leaderRole: "Abbess Nun",
    noviceRole: "Novice Nun",
    roles: [
      "Prioress Nun",
      "Cantrix Choir Nun",
      "Scriptorium Nun",
      "Infirmarian Nun",
      "Herbalist Nun",
      "Cellarer Nun",
      "Almoner Nun",
      "Gatekeeper Nun",
      "Choir Nun",
      "Novice Nun",
    ],
    buildingNames: [
      "Sisters' Dormitory",
      "Cloister Cells",
      "Refectory and Kitchen",
      "Abbess's Lodging",
      "Novices' House",
      "Weaving and Embroidery House",
      "Pilgrim Guest House",
      "Convent Bakehouse",
      "Herb Drying Store",
      "Almonry Gatehouse",
    ],
    hours: CHRISTIAN_HOURS,
    basis: "reconstructed",
    note: "A self-contained women's abbey and convent after Whitby, Rupertsberg (Bingen), and Las Huelgas, staffed wholly by nuns and novices.",
  },
  "theravada-vihara": {
    id: "theravada-vihara",
    tradition: "buddhist",
    label: "Buddhist Mahavihara",
    sex: "male",
    scholarFamily: "buddhist-vihara",
    religiousId: "pala-vihara",
    hospitalId: "sri-lankan-infirmary",
    wall: "brick",
    leaderRole: "Chief Abbot Bhikkhu",
    noviceRole: "Samanera Novice Monk",
    roles: [
      "Senior Bhikkhu Monk",
      "Dharma Teacher Bhikkhu",
      "Palm-Leaf Sutra Monk",
      "Chanting Bhikkhu Monk",
      "Infirmary Physician Monk",
      "Alms Steward Monk",
      "Garden Caretaker Monk",
      "Gatekeeper Monk",
      "Bhikkhu Monk",
      "Samanera Novice Monk",
    ],
    buildingNames: [
      "Bhikkhus' Kuti Cells",
      "East Sangha Dormitory",
      "West Sangha Cells",
      "Alms and Refectory Hall",
      "Abbot's Residence",
      "Sutra Copying Pavilion",
      "Pilgrims' Rest House",
      "Novices' Vihara",
      "Granary and Oil Store",
      "Bodhi Court Annex",
    ],
    hours: BUDDHIST_HOURS,
    basis: "reconstructed",
    note: "A Theravada or early South/Southeast Asian Buddhist monastic complex after Anuradhapura, Bagan, and Luang Prabang, populated wholly by bhikkhus and novices.",
  },
  "mahayana-monastery": {
    id: "mahayana-monastery",
    tradition: "buddhist",
    label: "Buddhist Mountain Monastery",
    sex: "male",
    scholarFamily: "buddhist-vihara",
    religiousId: "chinese-buddhist-temple",
    hospitalId: "east-asian-infirmary",
    wall: "brick",
    leaderRole: "Abbot Monk",
    noviceRole: "Novice Monk",
    roles: [
      "Dharma Master Monk",
      "Sutra Copyist Monk",
      "Woodblock Sutra Monk",
      "Chant Master Monk",
      "Infirmary Herbalist Monk",
      "Kitchen Tenzo Monk",
      "Garden Monk",
      "Bell and Gate Monk",
      "Meditation Monk",
      "Novice Monk",
    ],
    buildingNames: [
      "Monks' Meditation Hall",
      "East Sangha Quarters",
      "West Sangha Quarters",
      "Refectory and Tea Kitchen",
      "Abbot's Pavilion",
      "Sutra Printing House",
      "Pilgrims' Lodging Hall",
      "Novices' Hall",
      "Incense and Oil Store",
      "Mountain Gatehouse",
    ],
    hours: BUDDHIST_HOURS,
    basis: "reconstructed",
    note: "An East Asian or Indian Mahayana monastic town after Nalanda, Mount Koya, Eiheiji, Shaolin, and Haeinsa, where resident monks chant, copy sutras, and farm.",
  },
  "tibetan-gompa": {
    id: "tibetan-gompa",
    tradition: "buddhist",
    label: "Monastic University (Gompa)",
    sex: "male",
    scholarFamily: "buddhist-vihara",
    religiousId: "pala-vihara",
    hospitalId: "east-asian-infirmary",
    wall: "drystone",
    leaderRole: "Khenpo Abbot Lama",
    noviceRole: "Novice Monk",
    roles: [
      "Senior Lama Monk",
      "Geshe Debate Scholar Monk",
      "Chant Master Monk",
      "Thangka Painter Monk",
      "Amchi Medical Monk",
      "Sutra Blockprint Monk",
      "Butter-Tea Kitchen Monk",
      "Gatekeeper Monk",
      "Tibetan Monk",
      "Novice Monk",
    ],
    buildingNames: [
      "Monks' Khamtsen Quarters",
      "Upper College Cells",
      "Lower College Cells",
      "Tea Kitchen and Refectory",
      "Khenpo's Residence",
      "Woodblock Printing House",
      "Pilgrims' Hostel",
      "Novices' Quarters",
      "Barley and Butter Store",
      "Debate Courtyard Annex",
    ],
    hours: BUDDHIST_HOURS,
    basis: "reconstructed",
    note: "A Himalayan monastic city (gompa) after Sera, Drepung, Samye, and Tashilhunpo, structured into debate colleges and monks' cell quarters.",
  },
};

export type MonasticSite = {
  id: string;
  name: string;
  keys: readonly string[];
  kind: MonasticKind;
  placeId: string;
  lon: number;
  lat: number;
  culture: WorldSetting["culture"];
  climate: WorldSetting["climate"];
  year: number;
  years: readonly [number, number];
  architecture: WorldSetting["architecture"];
  water: WorldSetting["water"];
};

export const MONASTIC_SITES: readonly MonasticSite[] = [
  {
    id: "monastery-cluny", name: "Cluny Abbey", keys: ["cluny", "cluny abbey", "abbey of cluny"],
    kind: "benedictine-abbey", placeId: "paris", lon: 4.658, lat: 46.434,
    culture: "european", climate: "temperate", year: 1120, years: [910, 1790], architecture: "classical", water: "river-ns",
  },
  {
    id: "monastery-monte-cassino", name: "Monte Cassino Abbey", keys: ["monte cassino", "montecassino"],
    kind: "benedictine-abbey", placeId: "rome", lon: 13.814, lat: 41.490,
    culture: "european", climate: "mediterranean", year: 1080, years: [529, 1944], architecture: "classical", water: "none",
  },
  {
    id: "monastery-lindisfarne", name: "Lindisfarne Priory", keys: ["lindisfarne", "holy island"],
    kind: "benedictine-abbey", placeId: "london", lon: -1.798, lat: 55.670,
    culture: "european", climate: "temperate", year: 740, years: [635, 1536], architecture: "timber", water: "coast-e",
  },
  {
    id: "monastery-bingen", name: "Rupertsberg Abbey (Bingen)", keys: ["bingen", "rupertsberg", "hildegard"],
    kind: "christian-convent", placeId: "paris", lon: 7.893, lat: 49.967,
    culture: "european", climate: "temperate", year: 1160, years: [1150, 1632], architecture: "classical", water: "river-ew",
  },
  {
    id: "monastery-athos", name: "Mount Athos (Great Lavra)", keys: ["mount athos", "athos", "great lavra"],
    kind: "orthodox-lavra", placeId: "constantinople", lon: 24.331, lat: 40.171,
    culture: "european", climate: "mediterranean", year: 1350, years: [963, 2026], architecture: "classical", water: "coast-e",
  },
  {
    id: "monastery-meteora", name: "Meteora Monastery", keys: ["meteora"],
    kind: "orthodox-lavra", placeId: "constantinople", lon: 21.630, lat: 39.721,
    culture: "european", climate: "mediterranean", year: 1520, years: [1340, 2026], architecture: "classical", water: "none",
  },
  {
    id: "monastery-nalanda", name: "Nalanda Mahavihara", keys: ["nalanda", "nalanda monastery", "nalanda mahavihara"],
    kind: "mahayana-monastery", placeId: "varanasi", lon: 85.443, lat: 25.136,
    culture: "south-asian", climate: "monsoon", year: 700, years: [427, 1200], architecture: "courtyard", water: "none",
  },
  {
    id: "monastery-anuradhapura", name: "Anuradhapura Mahavihara", keys: ["anuradhapura monastery", "mahavihara"],
    kind: "theravada-vihara", placeId: "city-colombo", lon: 80.396, lat: 8.345,
    culture: "south-asian", climate: "tropical", year: 980, years: [-240, 1300], architecture: "courtyard", water: "lake",
  },
  {
    id: "monastery-koyasan", name: "Mount Koya (Koyasan)", keys: ["koyasan", "mount koya", "koya"],
    kind: "mahayana-monastery", placeId: "kyoto", lon: 135.586, lat: 34.213,
    culture: "east-asian", climate: "temperate", year: 1200, years: [816, 2026], architecture: "timber", water: "none",
  },
  {
    id: "monastery-eiheiji", name: "Eihei-ji Monastery", keys: ["eiheiji", "eihei-ji"],
    kind: "mahayana-monastery", placeId: "kyoto", lon: 136.355, lat: 36.055,
    culture: "east-asian", climate: "temperate", year: 1300, years: [1244, 2026], architecture: "timber", water: "river-ns",
  },
  {
    id: "monastery-shaolin", name: "Shaolin Monastery", keys: ["shaolin", "shaolin temple", "shaolin monastery"],
    kind: "mahayana-monastery", placeId: "changan", lon: 112.936, lat: 34.508,
    culture: "east-asian", climate: "temperate", year: 1450, years: [495, 2026], architecture: "courtyard", water: "none",
  },
  {
    id: "monastery-haeinsa", name: "Haeinsa Monastery", keys: ["haeinsa"],
    kind: "mahayana-monastery", placeId: "city-seoul", lon: 128.098, lat: 35.801,
    culture: "east-asian", climate: "temperate", year: 1350, years: [802, 2026], architecture: "timber", water: "none",
  },
  {
    id: "monastery-sera", name: "Sera Monastery (Lhasa)", keys: ["sera monastery", "drepung", "samye", "tashilhunpo", "tibetan monastery"],
    kind: "tibetan-gompa", placeId: "city-lhasa", lon: 91.132, lat: 29.698,
    culture: "east-asian", climate: "boreal", year: 1650, years: [779, 2026], architecture: "mudbrick", water: "river-ew",
  },
];

export function monasticProfile(kind?: MonasticKind): MonasticProfile | undefined {
  return kind ? MONASTIC_PROFILES[kind] : undefined;
}

/** Pick the right Christian or Buddhist monastic kind for a place, year and prompt hint. */
export function monasticKindFor(
  s: Pick<WorldSetting, "lon" | "lat" | "year" | "culture">,
  hint = "",
): MonasticKind {
  const q = hint.toLowerCase();
  if (/\b(?:convent|nunnery|abbess|prioress|nun)\b/.test(q) && !/\b(?:buddh|bhikkhuni|zen|tibetan|vihara|wat)\b/.test(q)) {
    return "christian-convent";
  }
  if (/\b(?:gompa|lama|tibetan|lhasa|sera|drepung|samye|bhutan|ladakh)\b/.test(q) || (s.lon >= 76 && s.lon <= 104 && s.lat >= 27 && s.lat <= 37)) {
    return "tibetan-gompa";
  }
  if (/\b(?:theravada|vihara|wat|bhikkhu|sri lanka|burma|myanmar|thailand|cambodia|laos|bagan|anuradhapura)\b/.test(q) || (s.culture === "southeast-asian" && s.lon >= 92 && s.lon <= 108) || (s.lon >= 79 && s.lon <= 82 && s.lat >= 5 && s.lat <= 10)) {
    return "theravada-vihara";
  }
  if (/\b(?:buddh|shaolin|koya|eihei|zen|chan|nalanda|sutra|mahayana|temple monastery)\b/.test(q) || s.culture === "east-asian" || s.culture === "south-asian" || s.culture === "southeast-asian") {
    return "mahayana-monastery";
  }
  if (/\b(?:orthodox|athos|lavra|meteora|byzantine|russian|greek|hieromonk|hegumen)\b/.test(q) || (s.lon >= 19 && s.lon <= 48 && s.lat >= 34 && s.lat <= 64)) {
    return "orthodox-lavra";
  }
  return "benedictine-abbey";
}

/** Pick a deterministic monastic office for resident `index` in a monastic town. */
export function monasticRoleAt(kind: MonasticKind, index: number, seed: string, id: string): string {
  const p = MONASTIC_PROFILES[kind];
  if (index === 0) return p.leaderRole;
  if (index <= p.roles.length) return p.roles[index - 1];
  return p.roles[Math.floor(random(seed, "monastic-role", id) * p.roles.length)];
}

/** Pick an authentic monastic building name (dormitory, cell row, refectory, guest house, etc.). */
export function monasticBuildingName(kind: MonasticKind, index: number): string {
  const names = MONASTIC_PROFILES[kind].buildingNames;
  return names[index % names.length];
}

/** Whether a random start in this place and year can draw a monastic town. */
export function monasticKindForRandom(s: Pick<WorldSetting, "lon" | "lat" | "year" | "culture">): MonasticKind | undefined {
  if (s.year < 400 || s.year > 1960) return undefined;
  if (s.culture === "european" && s.year >= 520) {
    if (s.lon >= 19 && s.lon <= 48 && s.lat >= 34 && s.lat <= 64) return "orthodox-lavra";
    return "benedictine-abbey";
  }
  if (s.lon >= 76 && s.lon <= 104 && s.lat >= 27 && s.lat <= 37 && s.year >= 780) return "tibetan-gompa";
  if ((s.culture === "southeast-asian" && s.lon >= 92 && s.lon <= 108) || (s.lon >= 79 && s.lon <= 82 && s.lat >= 5 && s.lat <= 10)) return "theravada-vihara";
  if ((s.culture === "east-asian" && s.year >= 450) || (s.culture === "south-asian" && s.year >= 400 && s.year <= 1250)) return "mahayana-monastery";
  return undefined;
}
