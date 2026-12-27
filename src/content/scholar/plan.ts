/** Procedural multi-area scholarly complexes built on the shared Fair architecture.
 *
 * Each of the 10 regional/era scholarly families (Alexandrian Great Library, Mesopotamian
 * Eduba, Medieval Abbey, Collegiate University, Islamic Madrasa, Buddhist Mahavihara,
 * East Asian Academy, Mesoamerican Calmecac, Sahelian Sankore, Modern University Campus)
 * expands into 2 seeded 7-area walk-in complexes (20 total):
 *   cloister (entrance hall) -> library (`scriptorium` station) + lecture (`govassembly`
 *   disputation lectern) + scriptorium (`scriptorium` desk) + observatory (`observatory`
 *   celestial sighting) + restricted rare-manuscript vault (`palace.room = "store"`,
 *   unlocked with `scholar-pass`) + quiet cloister physic garden (`kind: "garden"`).
 */
import { setOutRows, type RoomRow } from "../../world/room-rows";
import { random, rngOf } from "../../core/random";
import type { Fair, FairArea, FairArt, FairFind, FairPost } from "../fairs/types";
import type { SewerPerson } from "../sewers/types";
import type { ScholarComplexId } from "../settlements/scholarly";
import type { ComputerSite } from "../computers";
import { find as f } from "../palaces/kit";
import {
  chinesePalace,
  egyptianPalace,
  federal,
  islamicPalace,
  louisQuatorze,
  mexicaPalace,
  OCHRE,
  OLD_GOLD,
  PLASTER,
  RED_OCHRE,
  romanHouse,
  ROYAL_BLUE,
  SANDSTONE,
  service,
  TEZONTLE,
  TILE_BLUE,
  TURKEY_RED,
  victorianState,
  WALNUT,
  WHITE_PAINT,
  type PalaceStyle,
} from "../palaces/styles";

export const scholarItems: Record<string, readonly [name: string, sprite: string, value: number, description: string]> = {
  "scholar-pass": ["Library reader's pass", "scroll", 3, "A wax-sealed or stamped reader's credential admitting you to the restricted rare-manuscript vault."],
  "star-ephemeris": ["Planetary ephemeris chart", "book", 6, "Hand-calculated tables of solar altitudes, lunar phases and planetary longitudes copied at the observatory."],
  "rare-codex": ["Illuminated scholarly treatise", "book", 10, "A finely bound manuscript of geometry, medicine and natural philosophy from the rare stacks."],
  "pressed-herbarium": ["Pressed herbarium folio", "book", 5, "Dried medicinal leaves and botanical notes mounted on rag paper from the physic garden."],
};

function station(
  id: string,
  name: string,
  art: FairArt,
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

export const scholarFinds: readonly FairFind[] = [
  station(
    "scholar-station-scriptorium",
    "Manuscript & Scriptorium Desk",
    "counter",
    "scriptorium",
    "Work at the scriptorium desk",
    "A sloped scholarly workbench laid with source folios, ink, pigments and reference indexes.",
    "You spend an hour collating, copying and cataloguing manuscripts.",
    ["library", "scriptorium"],
  ),
  station(
    "scholar-station-observatory",
    "Observing instrument",
    "sky-instrument",
    "observatory",
    "Observe the sky",
    "The instrument this place measures the sky with. It needs a clear night.",
    "You take your place at the instrument.",
    ["observatory"],
  ),
  station(
    "scholar-station-rostrum",
    "Lecture & Disputation Lectern",
    "rostrum",
    "govassembly",
    "Mount the lecture lectern",
    "A carved master's lectern facing tiered benches where theses are argued and candidates examined.",
    "You present a thesis before the assembled fellows and students.",
    ["lecture"],
  ),
  station(
    "scholar-tea-kettle",
    "Fellows' Refectory & Tea Table",
    "brazier",
    "markettea",
    "Share tea with the fellows",
    "Warm clay cups, herbal infusions and quiet conversation between lectures.",
    "You linger over hot tea trading arguments on history, medicine and the stars.",
    ["cloister"],
  ),
  f("scholar-catalogue", "Library Catalogue & Reader's Pass Desk", "vitrine", ["cloister", "library"], "notable",
    "The keeper's catalogue desk listing every shelf, scroll jar and rare codex. Enrolling as a reader grants vault access.",
    "The keeper enters your name in the register and hands you a stamped reader's pass for the rare vault.",
    { loot: { "scholar-pass": 1 }, price: 2 }),
  f("scholar-star-atlas", "Celestial Star Atlas", "map", ["observatory"], "notable",
    "Copperplate or hand-inked charts of the zodiac, eclipses and navigable stars.",
    "You roll the freshly copied star tables cleanly into a protective tube.",
    { loot: { "star-ephemeris": 1 }, price: 4 }),
  f("scholar-vault-codex", "Chained Rare Codex", "strongbox", ["vault"], "prize",
    "A gilt-edged astronomical and medical treatise kept under lock inside the restricted rare-manuscript vault.",
    "You take careful notes and secure a fair-hand copy of the treasured manuscript.",
    { loot: { "rare-codex": 1 } }),
  f("scholar-herbarium-sheet", "Physic Herbarium Specimen Table", "vase", ["garden"], "common",
    "Dried sage, feverfew, lotus and willow bark mounted with handwritten medical notes.",
    "The herbalist ties a freshly pressed specimen folio with linen tape.",
    { loot: { "pressed-herbarium": 1 }, price: 2 }),
];

type ScholarRoom = Omit<FairArea, "at" | "kind" | "basis"> & {
  kind: "room" | "garden";
  wide: number;
  deep?: number;
  basis?: FairArea["basis"];
};

function setOutScholar(rows: RoomRow<ScholarRoom>[]): FairArea[] {
  const out: FairArea[] = [];
  setOutRows(rows, 68, ({ wide, deep, kind, ...rest }, x, y, w, d) =>
    out.push({
      basis: "inferred",
      floor: "boards",
      ...rest,
      kind: kind === "room" ? "gallery" : "court",
      at: [x, y, w, d],
    }),
  );
  return out;
}

const modernCampusStyle: PalaceStyle = {
  ...federal,
  wall: WHITE_PAINT,
  trim: PLASTER,
  stone: WHITE_PAINT,
  cloth: ROYAL_BLUE,
  field: PLASTER,
  floor: "marble",
  bays: ["window", "panel", "window", "mirror"],
};

const sankoreStyle: PalaceStyle = {
  ...islamicPalace,
  wall: SANDSTONE,
  trim: RED_OCHRE,
  stone: TEZONTLE,
  cloth: OLD_GOLD,
  field: OCHRE,
  floor: "earth",
  bays: ["bands", "arch", "bands", "lattice"],
};

const viharaStyle: PalaceStyle = {
  ...islamicPalace,
  wall: PLASTER,
  trim: RED_OCHRE,
  stone: SANDSTONE,
  cloth: OLD_GOLD,
  field: OCHRE,
  floor: "flags",
  bays: ["arch", "panel", "arch", "bands"],
};

type ScholarBlueprint = {
  family: ScholarComplexId;
  name: string;
  place: string;
  years: readonly [number, number];
  coin: readonly [string, string];
  style: PalaceStyle;
  rooms: {
    cloister: readonly [string, string];
    library: readonly [string, string];
    scriptorium: readonly [string, string];
    lecture: readonly [string, string];
    observatory: readonly [string, string];
    vault: readonly [string, string];
    garden: readonly [string, string];
  };
  posts: readonly FairPost[];
};

const ANY_ERA = { years: [-2600, 2100] as [number, number] };
const ALONE: readonly [number, number, number] = [0.7, 0.25, 0.05];
const PAIR: readonly [number, number, number] = [0.35, 0.45, 0.2];
const mkScholar = (
  id: string, label: string, dress: string, doing: string, manner: SewerPerson["manner"],
  lines: string[], more: Partial<SewerPerson> & { note: string },
): SewerPerson => ({
  id, scope: ANY_ERA, label, dress, doing, manner, lines, party: ALONE, women: 0.3, weight: 1, basis: "inferred", ...more,
});

export const scholarPeople: readonly SewerPerson[] = [
  mkScholar("scholar-librarian", "Librarian", "librarian", "Cataloguing manuscripts", "work", [
    "Return every roll and folio to its numbered shelf before dusk.",
    "Damp in the east stacks again — check the cedar chests if you have a minute.",
    "A library survives only as long as its catalogue stays accurate.",
    "Need the rare vault? Enrol at the catalogue desk for a reader's pass.",
  ], { ages: [28, 70], women: 0.3, note: "Keepers and cataloguers tending library shelves across eras." }),
  mkScholar("scholar-professor", "Senior Fellow", "professor", "Preparing a lecture", "work", [
    "My students copy the commentary without ever reading the primary source.",
    "Step into the lecture hall at noon — we're disputing the new planetary tables.",
    "Half of scholarship is arguing politely with people who have been dead for five hundred years.",
    "If you want the quietest corner, take a bench by the physic garden.",
  ], { ages: [34, 72], women: 0.25, party: PAIR, note: "Lecturers, masters, and senior fellows debating and teaching." }),
  mkScholar("scholar-astronomer", "Observatory Fellow", "astronomer", "Checking the star tables", "work", [
    "If it stays clear tonight, come and look. If it clouds over, we have waited for nothing.",
    "The old tables are wrong about Mars. I have watched it for years and it is never where they say.",
    "Please do not lean on the instrument. It took a week to set it true to north.",
    "People laugh at us until they want to know the date.",
  ], { ages: [26, 66], women: 0.25, note: "Astronomers and calendar-keepers logging transits and eclipses." }),
  mkScholar("scholar-scribe", "Copyist & Scribe", "scribe", "Copying a manuscript", "work", [
    "Fresh ink and a sharp nib — one careless blot ruins a whole morning's sheet.",
    "I've collated three older editions and every single one disagrees on the dates.",
    "Use the copying desk if you're transcribing; the daylight falls straight across the slope.",
    "We finish a fair copy by evening, then bind it before the patron's courier calls.",
  ], { ages: [20, 56], women: 0.3, note: "Scribes, illuminators, and archivists preparing clean editions." }),
  mkScholar("scholar-student", "Student", "student", "Reading notes", "explore", [
    "My examination is tomorrow and I still have four commentaries left to revise.",
    "Have you seen the star charts in the observatory? Worth climbing the stair for.",
    "The fellows argue over breakfast and keep right on arguing over tea.",
    "Don't let the keeper catch you bringing food near the chained books.",
  ], { ages: [16, 30], women: 0.35, party: PAIR, note: "Students, apprentices, and novice scholars." }),
  mkScholar("scholar-keeper", "Vault Guard & Keeper", "librarian", "Guarding the rare vault", "lookout", [
    "Keep your voice down in the reading rooms and mind the lamps near dry paper.",
    "The rare-manuscript vault is strictly for fellows and holders of a stamped reader's pass.",
    "Sign the register at the front desk if you're consulting restricted codices.",
    "No candles inside the strongroom — daylight only for the oldest exemplars.",
  ], { ages: [30, 62], women: 0.2, note: "Beadles, porters, and vault keepers guarding restricted collections." }),
];

const BLUEPRINTS: readonly ScholarBlueprint[] = [
  {
    family: "alexandrian-library",
    name: "Great Library & Mouseion",
    place: "Alexandria",
    years: [-400, 550],
    coin: ["drachma", "drachmae"],
    style: { ...romanHouse, floor: "marble" },
    rooms: {
      cloister: ["Peristyle Portico", "Sunlit marble portico where visiting scholars sign the Mouseion roll and leave travel cloaks."],
      library: ["Great Scroll Hall", "Tall cedar pigeonholes packed with tagged papyrus rolls indexed by Callimachus's Pinakes."],
      scriptorium: ["Copyists' Stoa", "Sloped writing benches humming with reed pens copying Greek, Hebrew and Egyptian texts."],
      lecture: ["Exedra Theatre", "Semi-circular marble benches where rhetoricians and geometers debate natural philosophy."],
      observatory: ["Armillary Terrace", "High gallery holding bronze armillary rings, sighting dioptras and lunar eclipse tables."],
      vault: ["Royal Papyrus Vault", "Cool limestone strongroom keeping original royal exemplars and secret geographical rutters."],
      garden: ["Laurel Grove", "Shaded courtyard of laurel, olive and marble fountains where fellows walk in debate."],
    },
    posts: [
      ["Chief Librarian", /\blibrarian|keeper|scroll/i, "librarian", 3],
      ["Philosopher", /\bphilosopher|professor|scholar|rhetor/i, "professor", 3],
      ["Astronomer", /\bastronomer|stargazer|ptolemy/i, "astronomer", 2],
      ["Disciple", /\bstudent|disciple|scribe/i, "student", 3],
    ],
  },
  {
    family: "mesopotamian-eduba",
    name: "Eduba — House of Tablets",
    place: "Babylon",
    years: [-2600, -300],
    coin: ["shekel", "shekels"],
    style: { ...egyptianPalace, floor: "flags" },
    rooms: {
      cloister: ["Scribal Forecourt", "Shaded courtyard with tempering troughs of fine river clay and reed-mat benches."],
      library: ["Tablet Library", "Mudbrick alcoves stacked with baked clay tablets filed in labelled bitumen baskets."],
      scriptorium: ["Tablet Kiln Room", "Junior scribes copy Sumerian lexical lists while elders inspect freshly wedged tablets."],
      lecture: ["Recitation Hall", "Pillared hall where the Ummia quizzes apprentices on grammar, land-surveying and law."],
      observatory: ["Sky-Sighting Room", "Astronomer-priests log Venus risings, lunar omens and eclipse cycles on clay ephemerides."],
      vault: ["Royal Archive Vault", "Thick mudbrick chamber preserving royal annals, treaties and star-omen tablets under guard."],
      garden: ["Palm Drying Court", "Sunlit inner court where newly pressed clay tablets dry beside date palms."],
    },
    posts: [
      ["Keeper of Tablets", /\blibrarian|keeper|tablet/i, "librarian", 3],
      ["Master Scribe", /\bscribe|scholar|professor/i, "scribe", 3],
      ["Chaldean Astronomer", /\bastronomer|stargazer/i, "astronomer", 2],
      ["Apprentice Scribe", /\bstudent|apprentice/i, "student", 3],
    ],
  },
  {
    family: "medieval-abbey",
    name: "Cloistered Abbey & Scriptorium",
    place: "Canterbury",
    years: [500, 1600],
    coin: ["penny", "pence"],
    style: { ...louisQuatorze, wall: PLASTER, trim: WALNUT, cloth: TURKEY_RED, floor: "flags" },
    rooms: {
      cloister: ["Abbey Cloister", "Vaulted limestone arcade enclosing the garth where monks read in quiet carrels."],
      library: ["Chained Library", "Heavy oak presses and chained vellum codices guarded by the Armarius."],
      scriptorium: ["Great Scriptorium", "Long sunlit carrels smelling of oak-gall ink, scraped parchment, vermilion and gold leaf."],
      lecture: ["Chapter House", "Tiered stone benches where the abbot leads disputations and novices learn Latin grammar."],
      observatory: ["Astrolabe Chamber", "Stone tower room with brass astrolabes, nocturnal dials and Easter calendar tables."],
      vault: ["Relic Treasury", "Iron-bound chest vault holding the abbey's illuminated Gospels, charters and rarest codices."],
      garden: ["Physic Herb Garden", "Neatly bordered beds of sage, lavender, poppy and foxglove tended for the infirmary."],
    },
    posts: [
      ["Armarius", /\barmarius|librarian/i, "librarian", 2],
      ["Illuminator", /\billuminator|limner|scribe/i, "illuminator", 3],
      ["Monastic Herbalist", /\bherbalist|botanist/i, "botanist", 2],
      ["Novice", /\bnovice|student|monk/i, "student", 4],
    ],
  },
  {
    family: "collegiate-university",
    name: "Collegiate University & Great Library",
    place: "Oxford",
    years: [1200, 1945],
    coin: ["shilling", "shillings"],
    style: { ...victorianState, floor: "herringbone" },
    rooms: {
      cloister: ["Porter's Lodge", "Flagstone gatehouse hall hung with lecture notices, college crests and silver-tipped maces."],
      library: ["Chained Library", "Soaring oak galleries filled with leather-bound folios, globes and green-shaded lamps."],
      scriptorium: ["Fellows' Study", "Long polished tables scattered with Latin commentaries, drafts and inkstands."],
      lecture: ["Divinity Hall", "Wood-panelled hall where professors deliver lectures and examine degree candidates."],
      observatory: ["Transit Room", "A telescope, a very accurate clock and cabinets of star charts."],
      vault: ["Rare Charter Vault", "Oak-and-iron strongroom holding incunabula, medieval manuscripts and royal charters."],
      garden: ["Physic Quad", "Quiet walled quadrangle of specimen beds, yew hedges and contemplative stone benches."],
    },
    posts: [
      ["Professor", /\bprofessor|fellow|master|scholar/i, "professor", 3],
      ["Chief Librarian", /\blibrarian|archivist/i, "librarian", 2],
      ["Observatory Fellow", /\bastronomer|observatory/i, "astronomer", 2],
      ["Undergraduate", /\bstudent|undergraduate/i, "student", 4],
    ],
  },
  {
    family: "islamic-madrasa",
    name: "Grand Madrasa & House of Wisdom",
    place: "Baghdad",
    years: [650, 1920],
    coin: ["dirham", "dirhams"],
    style: { ...islamicPalace, trim: TILE_BLUE, floor: "marble" },
    rooms: {
      cloister: ["Iwan Courtyard", "Cool marble arcade shaded by turquoise tilework where talibs recite beneath the arches."],
      library: ["House of Books", "Carved cedar shelving holding leather-bound treatises on optics, algebra, law and medicine."],
      scriptorium: ["Calligraphy Studio", "Muzahhib gilders and copyists translating Greek, Syriac and Sanskrit works onto rag paper."],
      lecture: ["Main Iwan Hall", "Carpeted teaching hall where the mudarris sits against a pillar debating with a circle of students."],
      observatory: ["Zij Observatory", "Precision brass astrolabes, mural quadrant plans and star tables revised from nightly transits."],
      vault: ["Waqf Treasury", "Guarded arched strongroom holding gilded Qur'ans, royal decrees and priceless scientific autographs."],
      garden: ["Orange Fountain", "Fragrant courtyard garden of bitter orange trees, jasmine and murmuring tiled water channels."],
    },
    posts: [
      ["Mudarris", /\bmudarris|professor|scholar/i, "professor", 3],
      ["Munajjim", /\bmunajjim|astronomer/i, "astronomer", 2],
      ["Khazin al-Kutub", /\bkhazin|librarian/i, "librarian", 2],
      ["Talib", /\btalib|student/i, "student", 4],
    ],
  },
  {
    family: "buddhist-vihara",
    name: "Mahavihara Monastic University",
    place: "Nalanda",
    years: [-300, 1920],
    coin: ["pana", "panas"],
    style: viharaStyle,
    rooms: {
      cloister: ["Monastic Cloister", "Cool brick-pillared verandah where foreign pilgrims and monks debate entry questions."],
      library: ["Sutra Library", "Cedar chests preserving stitched palm-leaf manuscripts of logic, medicine and scripture."],
      scriptorium: ["Sutra Copying Hall", "Monks incise crisp script into cured palm leaves and rub lampblack into the letters."],
      lecture: ["Great Debate Hall", "Pillared hall ringing with syllogistic debates led by senior acharyas."],
      observatory: ["Jyotisha Sky Room", "Copper water-clocks, gnomon tables and lunar-mansion charts for festivals and eclipses."],
      vault: ["Relic Strongroom", "Locked brick chamber guarding ancient birch-bark texts and gilded manuscript covers."],
      garden: ["Lotus Cloister", "Quiet monastery courtyard shaded by sacred trees and medicinal beds."],
    },
    posts: [
      ["Acharya", /\bacharya|professor|scholar/i, "professor", 3],
      ["Sutra Keeper", /\blibrarian|sutra/i, "librarian", 2],
      ["Jyotishi", /\bjyotishi|astronomer/i, "astronomer", 2],
      ["Novice Monk", /\bstudent|monk|novice/i, "student", 4],
    ],
  },
  {
    family: "east-asian-academy",
    name: "Imperial Academy & Classics Hall",
    place: "Nanjing",
    years: [-200, 1920],
    coin: ["cash", "cash"],
    style: { ...chinesePalace, floor: "flags" },
    rooms: {
      cloister: ["Stele Gallery", "Flagstone hall lined with carved stone steles bearing the orthodox texts of the Classics."],
      library: ["Four Treasuries", "Camphorwood bookcases protecting stitched volumes from bookworms and damp."],
      scriptorium: ["Woodblock Studio", "Quiet timber studio smelling of pine-soot ink, mulberry paper and carved pearwood blocks."],
      lecture: ["Mingluntang Hall", "Vermilion-pillared lecture hall where boshi masters expound history and statecraft."],
      observatory: ["Armillary Pavilion", "Bronze armillary models, water-clock tables and imperial lunar-solar almanacs."],
      vault: ["Rare-Edition Vault", "Barred camphor strongroom holding Song woodblocks, gilded sutras and court annals."],
      garden: ["Ginkgo Garden", "Contemplative rock-and-water courtyard shaded by ancient ginkgo trees."],
    },
    posts: [
      ["Boshi Scholar", /\bboshi|sensei|professor|scholar/i, "professor", 3],
      ["Taishi Astronomer", /\btaishi|astronomer/i, "astronomer", 2],
      ["Classics Keeper", /\blibrarian|keeper/i, "librarian", 2],
      ["Academy Scholar", /\bstudent|candidate/i, "student", 4],
    ],
  },
  {
    family: "meso-calmecac",
    name: "Great Calmecac & Amoxcalli",
    place: "Tenochtitlan",
    years: [-300, 1560],
    coin: ["cacao bean", "cacao beans"],
    style: { ...mexicaPalace, floor: "flags" },
    rooms: {
      cloister: ["Calmecac Court", "Swept lime-stucco court where youths rise before dawn for rhetoric and song."],
      library: ["Amoxcalli Library", "Accordion-folded amate-bark and deerskin screenfolds lined along cedar shelves."],
      scriptorium: ["Tlacuilo Studio", "Grinding palettes of cochineal, Maya blue and carbon ink for calendar and tribute books."],
      lecture: ["Tlamatini Hall", "Red-plastered hall where elder sages teach poetry, law, history and diplomacy."],
      observatory: ["Sky-Watch Chamber", "Crossed sighting sticks, obsidian water-mirrors and 260-day ritual calendar wheels."],
      vault: ["Codex Strongroom", "Guarded stone vault storing ancestral genealogies, star prophecies and emerald masks."],
      garden: ["Marigold Terrace", "Terraced beds of cacao, tobacco, marigold and healing herbs studied by novices."],
    },
    posts: [
      ["Tlamatini Sage", /\btlamatini|professor|scholar|sage/i, "professor", 3],
      ["Tlacuilo Scribe", /\btlacuilo|scribe|librarian/i, "librarian", 3],
      ["Sky-Watcher", /\bastronomer|sky/i, "astronomer", 2],
      ["Calmecac Novice", /\bstudent|novice/i, "student", 3],
    ],
  },
  {
    family: "sahelian-sankore",
    name: "Sankore Madrasa & Manuscript Library",
    place: "Timbuktu",
    years: [900, 1920],
    coin: ["cowrie", "cowries"],
    style: sankoreStyle,
    rooms: {
      cloister: ["Study Arcade", "Cool earthen colonnade where scholars debate law and poetry out of the desert sun."],
      library: ["Manuscript Hall", "Leather satchels and carved wooden chests filled with works on astronomy, law and medicine."],
      scriptorium: ["Binders' Room", "Acacia-gum inkpots, reed pens and crimson Moroccan leather bindings laid across mats."],
      lecture: ["Shaykh's Circle", "Earthen pillared hall where visiting masters grant ijazah teaching licences."],
      observatory: ["Star Terrace", "Star-clock diagrams, solar shadow tables and caravan navigation charts."],
      vault: ["Manuscript Vault", "Cool mudbrick archive safeguarding centuries-old astronomical and historical codices."],
      garden: ["Well Courtyard", "Quiet earthen court around a cool stone-rimmed well and acacia shade."],
    },
    posts: [
      ["Shaykh Scholar", /\bshaykh|professor|scholar/i, "professor", 3],
      ["Manuscript Keeper", /\blibrarian|keeper/i, "librarian", 2],
      ["Astronomer", /\bastronomer/i, "astronomer", 2],
      ["Talib Student", /\btalib|student/i, "student", 4],
    ],
  },
  {
    family: "modern-campus",
    name: "University Library & Science Commons",
    place: "Cambridge",
    years: [1946, 2060],
    coin: ["dollar", "dollars"],
    style: modernCampusStyle,
    rooms: {
      cloister: ["Library Atrium", "Double-height glass and cedar entrance atrium buzzing with students and faculty."],
      library: ["Research Stacks", "Long study tables, towering bookstacks and networked archival research consoles."],
      scriptorium: ["Archival Studio", "Quiet archival studio for manuscript conservation, microfiche and dataset analysis."],
      lecture: ["Main Auditorium", "Tiered academic lecture theatre hosting public symposia and thesis defences."],
      observatory: ["Dome Control Lab", "Spectrograph screens, optical dome controls and deep-sky star catalogues."],
      vault: ["Rare-Book Vault", "Keycard-secured archival vault housing first editions, field notebooks and historic maps."],
      garden: ["Botanical Court", "Sunlit specimen beds and study benches linking the library to the science quad."],
    },
    posts: [
      ["Professor", /\bprofessor|faculty|scholar/i, "professor", 3],
      ["Astrophysicist", /\bastronomer|astrophysicist|scientist/i, "astronomer", 2],
      ["Research Librarian", /\blibrarian|archivist/i, "librarian", 2],
      ["Graduate Student", /\bstudent|graduate/i, "student", 4],
    ],
  },
];

function buildScholarAreas(bp: ScholarBlueprint, rng: () => number): FairArea[] {
  const flip = rng() < 0.5;
  const cloister: ScholarRoom = {
    kind: "room",
    wide: 68,
    id: "cloister",
    name: bp.rooms.cloister[0],
    note: bp.rooms.cloister[1],
    gate: "s",
    floor: "tile",
    stands: { tags: ["cloister"], n: 2 },
    exhibits: ["scholar-catalogue", "scholar-tea-kettle"],
    people: ["scholar-student", "scholar-keeper", "scholar-professor"],
  };
  const midRow: ScholarRoom[] = [
    {
      kind: "room",
      wide: 36,
      id: "library",
      name: bp.rooms.library[0],
      note: bp.rooms.library[1],
      palace: { room: "library" },
      stands: { tags: ["library"], n: 2 },
      exhibits: ["scholar-station-scriptorium", "scholar-catalogue"],
      people: ["scholar-librarian", "scholar-student"],
    },
    {
      kind: "room",
      wide: 32,
      id: "lecture",
      name: bp.rooms.lecture[0],
      note: bp.rooms.lecture[1],
      palace: { room: "gallery" },
      stands: { tags: ["lecture"], n: 1 },
      exhibits: ["scholar-station-rostrum"],
      people: ["scholar-professor", "scholar-student"],
    },
  ];
  const deepRow: ScholarRoom[] = [
    {
      kind: "room",
      wide: 22,
      id: "scriptorium",
      name: bp.rooms.scriptorium[0],
      note: bp.rooms.scriptorium[1],
      palace: { room: "office" },
      stands: { tags: ["scriptorium"], n: 1 },
      exhibits: ["scholar-station-scriptorium"],
      people: ["scholar-scribe", "scholar-librarian"],
    },
    {
      kind: "room",
      wide: 24,
      id: "observatory",
      name: bp.rooms.observatory[0],
      note: bp.rooms.observatory[1],
      palace: { ...((bp.style.order ?? "classical") === "classical" && { ...service, cloth: ROYAL_BLUE, bays: ["window", "bookcase", "window", "panel"] }), room: "observatory" },
      stands: { tags: ["observatory"], n: 1 },
      exhibits: ["scholar-station-observatory", "scholar-star-atlas"],
      people: ["scholar-astronomer", "scholar-keeper"],
    },
    {
      kind: "room",
      wide: 22,
      id: "vault",
      name: bp.rooms.vault[0],
      note: bp.rooms.vault[1],
      palace: { room: "store" },
      stands: { tags: ["vault"], n: 1 },
      exhibits: ["scholar-vault-codex"],
      people: ["scholar-keeper", "scholar-librarian"],
    },
  ];
  const garden: ScholarRoom = {
    kind: "garden",
    wide: 68,
    id: "garden",
    name: bp.rooms.garden[0],
    note: bp.rooms.garden[1],
    fountain: "basin",
    stands: { tags: ["garden"], n: 1 },
    exhibits: ["scholar-herbarium-sheet"],
    people: ["scholar-student", "scholar-professor"],
  };
  return setOutScholar([
    { deep: 20, slots: [cloister] },
    { deep: 20, slots: flip ? [...midRow].reverse() : midRow },
    { deep: 20, slots: flip ? [...deepRow].reverse() : deepRow },
    { deep: 18, slots: [garden] },
  ]);
}

export const plannedScholarComplexes: readonly Fair[] = BLUEPRINTS.flatMap((bp) =>
  Array.from({ length: 2 }, (_, variant): Fair => {
    const rng = rngOf("scholar-complex", bp.family, variant);
    return {
      id: `scholar-${bp.family}-${variant}`,
      scholar: bp.family,
      name: bp.name,
      city: bp.place,
      place: bp.place,
      where: [-180, -90, 180, 90],
      years: bp.years,
      entry: "cloister",
      look: "palace",
      palace: bp.style,
      scale: 1,
      areas: buildScholarAreas(bp, rng),
      finds: scholarFinds,
      ticket: 0,
      coin: bp.coin,
      generated: true,
      prompt: /\b(great library|mouseion|university|madrasa|abbey|scriptorium|mahavihara|nalanda|sankore|calmecac|guozijian|shuyuan|observatory|eduba)\b/i,
      posts: bp.posts,
      role: "Visitor",
      words: {
        short: "",
        enter: "quiet enough to hear a page turn.",
      },
    };
  }),
);

/** Deterministically pick one of the seeded scholarly complexes for a scholarly family. */
export function scholarVenueFor(family: ScholarComplexId, seed: string): Fair {
  const pool = plannedScholarComplexes.filter((f) => f.scholar === family);
  return pool[Math.floor(random(seed, "scholar-venue", family) * pool.length)] ?? plannedScholarComplexes[0];
}

/** Which chamber of a scholarly complex a profession or outbuilding door enters by. */
export function scholarRoomForRole(role = ""): string {
  const r = role.toLowerCase();
  if (/astronom|observ|star|jyotish|munajjim|taishi|astrophys/.test(r)) return "observatory";
  if (/botan|herb|physic|garden|conservatory/.test(r)) return "garden";
  if (/scribe|copy|illuminat|bookbind|tlacuilo/.test(r)) return "scriptorium";
  if (/professor|master|mudarris|acharya|boshi|sensei|teach|school|lecture|philos/.test(r)) return "lecture";
  if (/librarian|keeper|armarius|khazin|vault/.test(r)) return "library";
  return "cloister";
}
