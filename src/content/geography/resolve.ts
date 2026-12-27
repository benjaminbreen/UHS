import { portProfileFor, sailingPort } from "../settlements/waterfronts";
import { nearestBankPoint, toAtlas, fromAtlas } from "../../world/geography/atlas";
import { applySituation, normalize, situationFromPrompt } from "./situation";
import { courtStart, fairFromPrompt, marketStart, postFor, residentFromPrompt, requestedRoom, venueFor } from "../fairs";
import { formatHistoricalYear } from "../../core/calendar";
import { tombAt, tombStyle, type TombStyle } from "../tombs";
import { catacombKindAt, catacombRole } from "../catacombs";
import { eraAt, glacialTundraLatitude, LAST_YEAR, PRESENT_YEAR } from "../history/dates";
import { random } from "../../core/random";
import { populateCharacter } from "./character";
import { MONASTIC_PROFILES, MONASTIC_SITES, monasticKindFor, monasticProfile } from "../settlements/monasteries";
import { berthFor, atBerth } from "./regions/ports";
import { places } from "./places";
import historic from "./historic-places.generated.json" with { type: "json" };
import { resolveMapEnvironment } from "../../world/travel/environment";
import { urbanized } from "../settlements/urban-form";
import { industrialized } from "../settlements/modernity";
import { farms } from "./onsets";
import { integratedSetting } from "./defaults";
import { matchesCharacterScope, populationFor, resolveCharacterContext, sexOdds } from "../characters/resolve";
import { characterSex } from "../characters/generate";
import { localLabels } from "../characters/livelihood-labels.generated";
import { beliefOptions } from "../beliefs";
import { asOfficiant, officiantsFor } from "../characters/officiant";
import { placeAtYear } from "./eras";
import { workplaceFor } from "../characters/workplace";
import { momentRooms, playerAge, settingSchema, type AtlasPlace, type WorldSetting } from "./types";
import { curatedStarts } from "./curated-starts";
import { authoredStarts, overlookBrief } from "./authored-starts";
import { livelihoodById, livelihoodIds } from "../characters/livelihoods";
import type { Livelihood } from "../characters/context-types";
import { encodeTheatreRoom, resolveTheatreVenueId, THEATER_VIEWER_PRESETS, theatreStartFromPrompt, type TheatreStartMode } from "../interiors/performances";
import type { RequestedCondition } from "../health/conditions";
import { PLAGUES, type RequestedAilment } from "../health/ailments";
export { normalize } from "./situation";
const has = (q: string, word: string) =>
  ` ${q} `.includes(` ${normalize(word)} `);
const periods: [string[], number, number][] = [
  [["paleolithic", "palaeolithic", "ice age"], -39999, -10000],
  [["neolithic", "early farmer"], -9999, -3500],
  [["bronze age"], -3299, -1200],
  [["iron age"], -1199, -500],
  [["hellenistic", "ptolemaic"], -322, -30],
  [["ancient", "roman", "antiquity"], -799, 499],
  [["early medieval"], 500, 999],
  [["medieval", "middle ages"], 1000, 1499],
  [["elizabethan"], 1558, 1603],
  [["tudor"], 1485, 1603],
  [["renaissance"], 1400, 1599],
  [["early modern"], 1500, 1749],
  [["victorian"], 1837, 1901],
  [["modern"], 1900, 1989],
  [["present day", "today"], PRESENT_YEAR, PRESENT_YEAR],
  [["contemporary"], 1990, PRESENT_YEAR],
  [["near future", "future"], PRESENT_YEAR + 1, LAST_YEAR],
];
const zones: [string[], string[]][] = [
  [
    ["european", "europe"],
    ["rome", "normandy", "london"],
  ],
  [
    ["central asian", "central asia", "inner eurasian"],
    ["mongolia", "siberia"],
  ],
  [
    ["east asian", "east asia", "chinese"],
    ["beijing", "kyoto"],
  ],
  [
    ["south asian", "south asia", "indian"],
    ["bengal", "delhi"],
  ],
  [
    ["southeast asian", "southeast asia"],
    ["burma", "java"],
  ],
];
const upTo = (year: number) => {
  if (year > LAST_YEAR) throw Error(`The game runs up to ${LAST_YEAR}.`);
  return year;
};
const AGE = /\b(\d+)[ -]years?[ -]old\b|(?<!-)\baged (\d{1,3})\b(?! (?:bc|bce|ad|ce)\b)|(?<!\b(?:ice|bronze|iron|stone|copper|dark|golden|silver|middle|gilded|axial|heroic|classical|modern|atomic|space)[ -])\bage (1[0-2]\d|\d{1,2})\b(?! (?:bc|bce|ad|ce)\b)/;
export function dateFromPrompt(
  input: string,
  fallback: number,
  seed?: string,
): number {
  const q = normalize(input).replace(AGE, " ").replace(
    /(\d(?:st|nd|rd|th)?)-century/g,
    "$1 century",
  );
  const exact = /\b(\d{1,7})\s*(bce|bc|ce|ad)\b/.exec(q);
  if (exact) {
    if (+exact[1] === 0)
      throw Error("Use 1 BCE or 1 CE; era labels have no year zero.");
    return exact[2].startsWith("b") ? 1 - +exact[1] : upTo(+exact[1]);
  }
  const century =
    /\b(\d{1,3})(?:st|nd|rd|th)?\s+century(?:\s+(bce|bc))?\b/.exec(q);
  if (century) {
    if (+century[1] === 0) throw Error("Use a century starting at 1.");
    const n = +century[1];
    const first = century[2] ? 1 - n * 100 : (n - 1) * 100 + 1;
    const span = Math.min(100, LAST_YEAR - upTo(first) + 1);
    return first + (seed === undefined
      ? Math.min(49, span - 1)
      : Math.floor(random(seed, "starting-year", q) * span));
  }
  const decade = /\b(\d{3}0)s\b/.exec(q);
  if (decade) {
    return Math.min(LAST_YEAR, upTo(+decade[1]) + (seed === undefined ? 5 : Math.floor(random(seed, "starting-year", q) * 10)));
  }
  const year = /(?:^|\s)(-?\d{1,7})(?=\s|$)/.exec(q);
  if (year) return upTo(+year[1]);
  const period = periods.find(([words]) => words.some((w) => has(q, w)));
  if (!period) return fallback;
  return (
    period[1] +
    Math.floor(
      (seed === undefined ? 0.5 : random(seed, "starting-year", q)) *
        (period[2] - period[1] + 1),
    )
  );
}
/** A start whose work is a field lives among its fields, and a hunter or gatherer in a village, not in the city. */
export function tillersHome(s: WorldSetting, role: string): WorldSetting["settlement"] {
  const urban = s.settlement === "city" || s.settlement === "port";
  const named = (x: WorldSetting) => resolveCharacterContext(x).livelihoods.find((l) => l.label === role);
  // Work that needs open country is not on a city's list, so look for it outside.
  const work = named(s) ?? (urban ? named({ ...s, settlement: "village" }) : undefined);
  const tills = work && (work.workplace ?? workplaceFor(work.activity)) === "field";
  if (tills && s.settlement !== "camp" && s.settlement !== "village") return "farm";
  return urban && work?.requires?.includes("countryside") ? "village" : s.settlement;
}

/** Trades that live on the bank or the quay. */
export const WATERSIDE_WORK = ["fisher", "boatman", "ferryman", "boatwright", "shipwright", "dockworker"];
/** Work for a start that names none, drawn from what is done here and open to the player's sex. `draw` is in [0, 1). */
export function localWork(s: WorldSetting, seed: string, draw: number, keep: (l: Livelihood) => boolean = () => true) {
  const sex = characterSex(seed, "player");
  const work = resolveCharacterContext(s).livelihoods
    .flatMap((l) => (l.fromBeliefs ? asOfficiant(l, s, seed, "player") ?? [] : l))
    .filter((l) => sexOdds(l, sex) > 0 && keep(l));
  const weight = (l: Livelihood) => (l.weight ?? 1) * sexOdds(l, sex);
  let pick = draw * work.reduce((sum, l) => sum + weight(l), 0);
  return work.find((l) => (pick -= weight(l)) < 0) ?? work[work.length - 1];
}

/** The gazetteer point is often the town centre. A waterfront household can live
 * a short walk away on the same catchment's mapped bank. */
export function watersidePlace(p: AtlasPlace, year: number): AtlasPlace | undefined {
  if (p.id==="city-mwanza" && year>=1000) return {...p,id:"mwanza-landing",name:"Mwanza Gulf fishing landing",lon:32.892,lat:-2.514,water:"lake",settlement:"village",population:undefined};
  if (p.id==="city-gdansk" && sailingPort(p.id,year)) return {...p,lon:18.657,lat:54.354,water:"river-ns"};
  if (p.id==="city-detroit") return {...p,lon:-83.051,lat:42.326,water:"river-ew"};
  if (p.water!=="none") return p;
  const coast=p.coast?.distance ?? Infinity, river=p.river?.distance ?? Infinity;
  if (Math.min(coast,river)>240) return;
  const sea=coast<=river, at=toAtlas(p.lon,p.lat);
  const bank=nearestBankPoint(at.x,at.y,sea ? "coast" : "river");
  if (!bank) return;
  const dx=at.x-bank[0],dy=at.y-bank[1],d=Math.hypot(dx,dy);
  if(d>250)return;
  const along=Math.min(1,22/(d || 1));
  return {...p,...fromAtlas(bank[0]+dx*along,bank[1]+dy*along),
    water:sea ? Math.abs(dx)>Math.abs(dy) ? dx>0 ? "coast-w":"coast-e" : dy>0 ? "coast-n":"coast-s" : "river-ew"};
}

export function settingFor(input: AtlasPlace, year = input.year): WorldSetting {
  // The gazetteer row is timeless; read it at the date being played before
  // anything derives a culture, a fabric or a footprint from it.
  const place = placeAtYear(input, year);
  const where = {
    culture: place.culture,
    lon: place.lon,
    lat: place.lat,
    year,
  };
  // The atlas rank is modern prominence, not this place's size at this date.
  const town = urbanized(where);
  // Foragers where farming has not arrived and no settlement network has yet
  // formed. Somewhere that stayed forager country until the modern network
  // reached it, such as Tasmania, becomes a town on that later date, not on a
  // farming date it never had.
  const forager = !farms(where) && !town;
  // The gazetteer ranks by modern prominence, and a mill or cannery town of
  // several thousand is still listed as a village.
  const grown =
    place.settlement === "village" &&
    (place.population ?? 0) >= 3000 &&
    industrialized(where);
  return integratedSetting(
    settingSchema.parse({
      version: 2,
      placeId: place.id,
      location: place.name,
      lon: place.lon,
      lat: place.lat,
      year,
      culture: place.culture,
      climate:
        place.lat > (glacialTundraLatitude(year) ?? 90) ? "tundra" : place.climate,
      relief: place.relief,
      water: place.water,
      settlement: forager
        ? "camp"
        : !town
          ? "village"
          : grown
            ? place.water.startsWith("coast")
              ? "port"
              : "city"
            : place.settlement,
      population: town ? place.population : undefined,
      architecture: forager
        ? "shelter"
        : year < -3499
          ? "mudbrick"
          : year >= 500 &&
              place.culture === "european" &&
              place.architecture === "classical"
            ? year >= 1750
              ? "board"
              : "timber"
            : place.architecture,
      role: "Traveler",
      characterName: "Traveler",
      community: "",
      season: place.lat < 0 ? "autumn" : "spring",
    }),
  );
}
/** Where under the ground a prompt asks to start: "a cave man", "sewer
 * worker", "a collier in Durham". */
const SHIP_WORDS = /\baboard\b|\bat sea\b|\bon (?:board|(?:a|an|the) (?:[a-z-]+ )?(?:ship|vessel|junk|dhow|steamer|steamship|galleon|indiaman|liner|clipper))\b|\b(?:east indiam[ae]n|galleons?|junks?|dhows?|steamships?|steamers?|ocean liners?|emigrant ships?)\b|\b(?:deckhands?|stokers?|steerage|cabin boys?|ship'?s (?:boy|cook|surgeon)|lascars?|nakhoda)\b/;

/** Vessels that are not ships: the words that ask for one, its hull, the place and year when the prompt names none, and who is aboard. */
const VESSELS: readonly (readonly [RegExp, string, string, number, string, string])[] = [
  [/\blunar orbit\b|\b(?:orbiting|around|round) the moon\b/, "capsule-lunar", "city-houston", 1968, "Astronaut", "aviator"],
  [/\bdeep space\b|\bbetween (?:the )?earth and (?:the )?moon\b/, "capsule-space", "city-houston", 1969, "Astronaut", "aviator"],
  [/\bcosmonauts?\b/, "capsule-orbit", "city-moscow", 1961, "Cosmonaut", "aviator"],
  [/\btaikonauts?\b/, "capsule-orbit", "beijing", 2003, "Taikonaut", "aviator"],
  [/\bastronauts?\b|\bin orbit\b|\borbiting\b|\bspace ?capsules?\b|\bspacecraft\b|\bin (?:outer )?space\b/, "capsule-orbit", "city-orlando", 1962, "Astronaut", "aviator"],
  [/\bsubmarines?\b|\bu-boats?\b|\bsubmariners?\b/, "submarine", "city-hamburg", 1942, "Submariner", "sailor"],
  [/\b(?:in|aboard|on) (?:a|an|the) (?:aircraft|aeroplane|airplane|plane|bomber|flying boat|airliner)\b|\bin flight\b/, "aircraft", "london", 1938, "Airman", "aviator"],
  [/\b(?:hot[- ]air |gas )?balloons?\b|\baeronauts?\b/, "balloon", "paris", 1783, "Aeronaut", "aviator"],
  [/\blimbo\b|\bafterlife\b|\bpurgatory\b|\bin a dream\b/, "limbo", "city-florence", 1300, "Traveler", ""],
  [/\b(?:in|into) the void\b|\boutside (?:of )?time\b/, "void", "city-florence", 1300, "Traveler", ""],
];
const vesselOf = (q: string) => VESSELS.find(([words]) => words.test(q));

export function belowFromPrompt(q: string): WorldSetting["below"] {
  if (/\b(?:prisoners?|convicts?|inmates?|debtors?|gaols?|jails?|prisons?|dungeons?|oubliettes?|bastille|newgate|fleet prison|marshalsea|alcatraz|pentonville|yamen jail|cellblock)\b/.test(q)) return "prison";
  if (fairFromPrompt(q)) return "fair";
  if (PARIS_BONES.test(q) || /\bcatacombs?\b|\bfossors?\b|\bfossores\b/.test(q)) return "catacomb";
  if (/\btombs?\b|\btomb[- ]?robbers?\b|\bburial chambers?\b|\bvalley of the kings\b/.test(q) || tombFromPrompt(q)) return "tomb";
  if (SHIP_WORDS.test(q) || vesselOf(q)) return "ship";
  if (/\bsewers?\b|\bsewerm[ae]n\b|\btoshers?\b|\bflushers?\b/.test(q)) return "sewer";
  if (/\b(?:a|the|gold|silver|coal|salt|tin|copper|iron|lead|mercury|emerald|diamond)\s+mines?\b|\bminers?\b|\bmining\b|\bcollier(?:y|ies|s)?\b|\bpit ?(?:m[ae]n|boys?|lads?|pon(?:y|ies)|brow)\b|\bhewers?\b|\bcoal ?face\b|\bdown the pit\b/.test(q)) return "mine";
  if (/\bcave(?:s|m[ae]n|wom[ae]n|dwellers?)?\b|\bcave (?:m[ae]n|wom[ae]n|dwellers?|people)\b|\bcaverns?\b|\bgrottos?\b/.test(q)) return "cave";
}
const PARIS_BONES = /\bossuar(?:y|ies)\b|\bempire of the dead\b|\bcatacombs? (?:of|under|in|beneath) paris\b|\bparis(?:ian)? catacombs?\b/;
/** The kind of tomb a prompt names; otherwise whichever the place and year have. */
const tombFromPrompt = (q: string) => (/\bcrypts?\b|\bcharnel(?: house)?\b|\bundercrofts?\b/.test(q) ? tombStyle("crypt") : undefined);
const tombRole = (style: TombStyle | undefined, year: number) => [...(style?.roles ?? [])].reverse().find(([from]) => year >= from)?.[1] ?? "Tomb robber";
/** Where an underground start goes when the prompt names no place or date. */
const BELOW_PLACES = { cave: ["magdalenian"], sewer: ["london", 1880], mine: ["city-cardiff", 1880], ship: ["london", 1790], fair: ["paris", 1889], tomb: ["city-luxor", -1110], prison: ["london", 1750], catacomb: ["rome", 380] } as const;
/** The home waters of the ship a prompt names. */
const shipPlace = (q: string): readonly [string, number] =>
  vesselOf(q) ? [vesselOf(q)![2], vesselOf(q)![3]] : /\bjunks?\b/.test(q) ? ["city-guangzhou", 1760] : /\b(?:dhows?|nakhoda)\b/.test(q) ? ["city-muscat", 1850] : /\bgalleons?\b/.test(q) ? ["city-lisbon", 1600]
    : /\b(?:steam|stoker|liner)/.test(q) ? ["london", 1905] : /\bemigrant\b/.test(q) ? ["london", 1850] : BELOW_PLACES.ship;

const CONDITION_WORDS: [string, RequestedCondition | undefined][] = [
  ["lepers?|leprosy|leprous", "leprosy"],
  ["wheel ?chairs?(?: users?)?|paralys\\w*|paralyz\\w*|paraplegic|quadriplegic", "paralysed"],
  ["polio|crippled?", "withered-legs"],
  ["blind", "blind"],
  ["deaf", "deaf"],
  ["club ?-?foot(?:ed)?|crutch(?:es)?", "clubfoot"],
  ["one-?legged|amputees?|peg-?leg(?:ged)?|wooden leg|lost (?:a|his|her|my|one) leg", "lost-leg"],
  ["one-?armed|lost (?:a|his|her|my|one) arm", "lost-arm"],
  ["lame|limp(?:ing)?", "limp"],
  ["epilep\\w*", "falling"],
  ["stammer\\w*|stutter\\w*", "stammer"],
  ["consumptive|tuberculo\\w*", "consumption"],
  ["disabled|handicapped|invalid", undefined],
];
const ANY_CONDITION: RequestedCondition[] = ["paralysed", "lost-leg", "clubfoot", "blind", "lost-arm", "deaf"];
const AILMENT_WORDS: [string, RequestedAilment | undefined][] = [
  ["black death|(?:bubonic )?plague(?: victim)?|pestilence|buboes", "plague"],
  ["small ?pox|variola", "smallpox"],
  ["measles", "measles"],
  ["(?:bloody )?flux|dysentery|cholera|diarrh(?:o)?ea", "flux"],
  ["fever(?:ish)?|malaria|ague|typh(?:us|oid)|influenza|flu|grippe", "fever"],
  ["cough(?:ing)?|pneumonia|bronchitis|(?:head|chest) cold", "cough"],
  ["broken (?:arm|bone|wrist)", "break"],
  ["(?:hospital|ward|infirmary|clinic|bimaristan)\\s+patient|patient(?=\\s+(?:in|at|of)\\b)", undefined],
  ["sick(?:ly|ness)?|ill(?:ness)?|unwell|ailing|diseased", undefined],
];
const ANY_AILMENT: RequestedAilment[] = ["fever", "cough", "flux"];
// "A plague doctor" treats it rather than has it.
const NOT_A_PATIENT = "(?!\\s*(?:doctors?|physicians?|nurses?|healers?|surgeons?|hospitals?|wards?|pits?|carts?))";
/** Where "the plague" starts when the prompt names no place. */
const PLAGUE_PLACES = ["Florence 1348", "Venice 1348", "Paris 1348", "London 1349", "London 1665", "Marseille 1720", "Mumbai 1897", "Constantinople 542 CE"];
const BLACK_DEATH = /\bblack death\b/i;

type AskedWeather = NonNullable<WorldSetting["weather"]>;
const WEATHER_WORDS: [string, AskedWeather][] = [
  ["blizzards?", "blizzard"],
  ["snow(?:y|ing|fall|storm)?", "snow"],
  ["hail(?:storms?|ing|stones?)?", "hail"],
  ["thunder(?:storms?)?|lightning", "storm"],
  ["sand ?storms?|dust ?storms?", "dust"],
  ["rain(?:y|ing|storms?)?|downpour|drizzle", "rain"],
  ["sunny|sunshine", "clear"],
];
/** The season that brings a weather asked for, unless the prompt names one. */
export const weatherSeason: Partial<Record<AskedWeather, WorldSetting["season"]>> = { blizzard: "winter", snow: "winter", hail: "spring", storm: "summer" };
const COLD: readonly string[] = ["temperate", "boreal", "tundra"];
// "Bath" alone is the English town, and "a tavern keeper" is a role.
const NOT_A_ROLE = "(?!\\s*(?:keepers?|owners?|masters?|mistress|maids?|girls?|boys?|teachers?|attendants?|priests?|orderl(?:y|ies)|nurses?|doctors?|physicians?|surgeons?|professors?|fellows?|librarians?|students?|clerks?)\\b)";
const ROOM_WORDS: [string, (typeof momentRooms)[number]][] = [
  [`(?:church|chapel|cathedral|abbey|monastery|priory|convent|nunnery|mosque|synagogue|temple|shrine|pagoda|wat|kiva)${NOT_A_ROLE}`, "temple"],
  [`(?:tavern|inn|alehouse|pub|saloon|teahouse|tea house|coffee ?house|izakaya)${NOT_A_ROLE}`, "tavern"],
  [`(?:bath ?house|bathing house|public baths|the baths|hammam|sento|onsen|sweat ?lodge|temazcal)${NOT_A_ROLE}`, "bath"],
  [`(?:hospital|infirmary|bimaristan|lazaretto|dispensary|clinic|hospital ward)${NOT_A_ROLE}`, "hospital"],
  [`(?:school ?(?:room|house)?|madrasa|yeshiva|terakoya|gurukula)${NOT_A_ROLE}`, "school"],
  [`(?:library|scriptorium|bookhouse)${NOT_A_ROLE}`, "library"],
  [`(?:theatre|theater|playhouse|opera house|cinema)${NOT_A_ROLE}`, "theatre"],
  ["(?:town hall|guild ?hall|meeting ?house)", "hall"],
];
const words = (w: string) => new RegExp(`(?:\\b(?:with|in|on|on a|using|uses|has)\\s+)?(?:\\b(?:a|an)\\s+)?\\b(?:${w})\\b(?:\\s+(?:day|morning|weather))?`, "gi");

/** Resolves named Christian & Buddhist monasteries (Cluny, Mount Athos, Nalanda, Koyasan, Sera, etc.)
 * and generic monastery/abbey/convent/vihara prompts into self-contained monastic towns. */
function monasticFromPrompt(input: string, seed: string): WorldSetting | undefined {
  const q = normalize(input);
  const site = MONASTIC_SITES.find((m) => m.keys.some((k) => new RegExp(`\\b${k.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`, "i").test(q)));
  const generic = !site && /\b(?:monaster(?:y|ies)|abbey|priory|convent|nunnery|lavra|vihara|mahavihara|gompa)\b/i.test(q);
  if (!site && !generic) return undefined;

  const explicitYear = dateFromPrompt(input, -1000001);
  const wantFemale = /\b(?:nun|abbess|prioress|convent|nunnery|bhikkhuni|sister)\b/i.test(q);
  const wantPilgrim = /\b(?:pilgrim|visitor|travell?er|guest)\b/i.test(q);
  const explicitRole = /\b(?:abbot|abbess|prior|prioress|hegumen|hieromonk|khenpo|lama|geshe|cantor|cantrix|armarius|infirmarian|cellarer|almoner|gatekeeper|novice|samanera|bhikkhu|bhikkhuni|scriptorium monk|sutra monk|herbalist monk|garden monk|amchi|monk|nun)\b/i.exec(input)?.[0];

  let base: WorldSetting;
  let kind: NonNullable<WorldSetting["monastic"]>;
  if (site) {
    const year = explicitYear === -1000001 ? site.year : Math.max(site.years[0], Math.min(site.years[1], explicitYear));
    const anchor = places.find((p) => p.id === site.placeId) ?? places[0];
    base = {
      ...settingFor({
        ...anchor,
        name: site.name,
        lon: site.lon,
        lat: site.lat,
        culture: site.culture,
        climate: site.climate,
        architecture: site.architecture,
        water: site.water,
        settlement: "city",
        population: 6500,
      }, year),
      location: site.name,
    };
    kind = wantFemale && MONASTIC_PROFILES[site.kind].tradition === "christian" ? "christian-convent" : site.kind;
  } else {
    const stripped = input
      .replace(/\b(?:a|an|the|in|at|of|inside|to)\s+(?:christian|catholic|orthodox|benedictine|cistercian|buddhist|theravada|mahayana|zen|chan|tibetan)?\s*(?:monaster(?:y|ies)|abbey|priory|convent|nunnery|lavra|vihara|mahavihara|gompa)\b/gi, " ")
      .replace(/\b(?:christian|catholic|orthodox|benedictine|cistercian|buddhist|theravada|mahayana|zen|chan|tibetan|monk|nun|abbot|abbess|prior|prioress|hegumen|cantor|infirmarian|cellarer|almoner|gatekeeper|novice|bhikkhu|bhikkhuni|lama|pilgrim|visitor)\b/gi, " ")
      .replace(/\bof\s+(?=(?:in|at|near|on)\b)/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    const resolved = stripped && !/^(?:a|an|the|in|at|of|person|someone)?$/i.test(stripped)
      ? resolvePrompt(stripped, seed, false)
      : undefined;
    if (resolved && "setting" in resolved) {
      base = { ...resolved.setting, settlement: "city", population: Math.min(12000, Math.max(4500, resolved.setting.population ?? 6500)) };
      kind = monasticKindFor(base, input);
      const prof = monasticProfile(kind)!;
      base = { ...base, location: `${base.location} (${prof.label})` };
    } else {
      const wantBuddhist = /\b(?:buddh|theravada|mahayana|zen|chan|tibetan|vihara|gompa|bhikkhu|lama|sutra)\b/i.test(q);
      const pool = MONASTIC_SITES.filter((m) =>
        (m.kind === "christian-convent") !== wantFemale ? false
        : wantFemale ? true
        : wantBuddhist ? MONASTIC_PROFILES[m.kind].tradition === "buddhist"
        : /\b(?:christian|catholic|orthodox|abbey|priory|lavra|benedictine|cistercian)\b/i.test(q) ? MONASTIC_PROFILES[m.kind].tradition === "christian"
        : true,
      );
      const picked = pool[Math.floor(random(seed, "monastic-site", q) * pool.length)] ?? MONASTIC_SITES[0];
      const year = explicitYear === -1000001 ? picked.year : explicitYear;
      const anchor = places.find((p) => p.id === picked.placeId) ?? places[0];
      base = {
        ...settingFor({
          ...anchor,
          name: picked.name,
          lon: picked.lon,
          lat: picked.lat,
          culture: picked.culture,
          climate: picked.climate,
          architecture: picked.architecture,
          water: picked.water,
          settlement: "city",
          population: 6500,
        }, year),
        location: picked.name,
      };
      kind = picked.kind;
    }
  }

  const profile = MONASTIC_PROFILES[kind];
  const sex = wantFemale ? "female" : profile.sex;
  const role = wantPilgrim
    ? "Pilgrim"
    : explicitRole
      ? explicitRole[0].toUpperCase() + explicitRole.slice(1)
      : profile.roles[Math.floor(random(seed, "monastic-player-role", q) * profile.roles.length)];
  return populateCharacter(
    {
      ...base,
      settlement: "city",
      monastic: kind,
      role,
      characterName: role,
      brief: { ...base.brief, work: wantPilgrim ? "pilgrim" : "monastic", sex },
    },
    seed,
  );
}

/** Builds a ready-to-play WorldSetting for Settings → Developer → "Go to the theater". */
export function theaterViewerSetting(
  presetId: string,
  opts: { show?: string; mode?: TheatreStartMode } = {},
  seed = "theater-viewer",
): WorldSetting {
  const preset = THEATER_VIEWER_PRESETS.find((p) => p.id === presetId) ?? THEATER_VIEWER_PRESETS[0];
  const place = places.find((p) => p.id === preset.placeId) ?? places.find((p) => p.settlement === "city") ?? places[0];
  const mode = opts.mode ?? "seat";
  const film = preset.group === "cinema" ? (opts.show || preset.film) : undefined;
  const play = preset.group === "stage" ? (opts.show || preset.play) : undefined;
  const base = populateCharacter(
    { ...settingFor(place, preset.year), role: preset.role, characterName: preset.role },
    seed,
  );
  return {
    ...base,
    startIn: "theatre",
    venue: preset.venue,
    venueRoom: encodeTheatreRoom(mode, { film, play }),
  };
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH = `(${MONTHS.join("|")}|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\\.?`;
const DATED = [
  // "7 January 1610", "the 7th of January"; then "January 7, 1610"; then a month with only its year, "January 1610".
  new RegExp(`\\b(?:on\\s+)?(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}(?=$|[\\s,])`, "i"),
  new RegExp(`\\b(?:on\\s+)?${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?=$|\\s*,|\\s+-?\\d)`, "i"),
  new RegExp(`\\b(?:in\\s+)?${MONTH}(?=\\s*,?\\s*(?:ad\\s+)?-?\\d)`, "i"),
];
/** A day or month named in a prompt, and the prompt without it, so that "7 January 1610" is not the year 7. */
export function calendarDay(input: string): { date: { month: number; day: number }; rest: string } | undefined {
  const text = input.replace(/\bides of march\b/i, "15 March");
  for (const [i, pattern] of DATED.entries()) {
    const m = pattern.exec(text);
    if (!m) continue;
    const month = MONTHS.findIndex((name) => name.startsWith(m[i === 0 ? 2 : 1].toLowerCase().slice(0, 3))) + 1, day = i === 2 ? 1 : Number(m[i === 0 ? 1 : 2]);
    if (day < 1 || day > [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]) continue;
    return { date: { month, day }, rest: text.replace(m[0], " ").replace(/\s+,/g, ",").replace(/\s+/g, " ").replace(/^[\s,]+/, "").trim() };
  }
  return undefined;
}
function seasonOn({ month, day }: { month: number; day: number }, lat: number): WorldSetting["season"] {
  const at = (month - 1) * 30.4 + day, i = at < 60 || at >= 335 ? 3 : at < 152 ? 0 : at < 244 ? 1 : 2;
  return (["spring", "summer", "autumn", "winter"] as const)[lat < 0 ? (i + 2) % 4 : i];
}

/** A start can ask for a condition ("a blind beggar") and the weather ("a
 * snowy day") besides its place and work. A prompt that names only those, or
 * a role, gets a place and year where they fit. */
export function resolveSetting(input: string, seed = "earth-2"): ReturnType<typeof resolvePrompt> {
  const dated = calendarDay(input);
  const key = normalize(input).replace(/^(?:the|a|an) /, "");
  const row = authoredStarts.find((a) => a.keys.some((k) => normalize(k) === key));
  const base = row && resolveSetting(row.prompt, seed);
  if (row && base && "setting" in base) {
    const setting = populateCharacter({
      ...base.setting,
      ...(dated ? { date: dated.date } : {}),
      ...(row.role ? { role: row.role, characterName: row.name ?? row.role } : {}),
      ...(row.season ? { season: row.season } : {}),
      ...(row.weather ? { weather: row.weather } : {}),
      character: row.age ? { age: row.age, hunger: 10, fatigue: 2 } : undefined,
      brief: { ...base.setting.brief, ...row.brief },
    }, seed);
    return { setting, description: describeSetting(setting), needsInterpretation: false, authored: true };
  }
  if (dated) {
    const found = resolveSetting(dated.rest, seed);
    return "error" in found ? found : { ...found, setting: { ...found.setting, date: dated.date, season: seasonOn(dated.date, found.setting.lat) } };
  }
  const ill = CONDITION_WORDS.map(([w, c]) => [words(w), c] as const).filter(([w]) => w.test(input));
  const sick = AILMENT_WORDS.map(([w, c]) => [words(`(?:${w})${NOT_A_PATIENT}`), c] as const).filter(([w]) => w.test(input));
  const ailment = !sick.length ? undefined : sick.find(([, c]) => c)?.[1] ?? ANY_AILMENT[Math.floor(random(seed, "ailment", input) * ANY_AILMENT.length)];
  const sky = WEATHER_WORDS.map(([w, c]) => [words(w), c] as const).filter(([w]) => w.test(input));
  const monasticStart = !OVERLOOK_PROMPT.test(input) ? monasticFromPrompt(input, seed) : undefined;
  if (monasticStart) {
    const condition = !ill.length ? undefined : ill.find(([, c]) => c)?.[1] ?? ANY_CONDITION[Math.floor(random(seed, "condition", input) * ANY_CONDITION.length)];
    const weather = sky[0]?.[1], season = weather && weatherSeason[weather];
    const named = /\b(?:spring|summer|autumn|fall|winter)\b/i.test(input);
    const setting = {
      ...monasticStart,
      ...(condition ? { condition } : {}),
      ...(ailment ? { ailment } : {}),
      ...(weather ? { weather } : {}),
      ...(season && !named ? { season } : {}),
    };
    return { setting, description: describeSetting(setting), needsInterpretation: false };
  }
  const theatre = !OVERLOOK_PROMPT.test(input) ? theatreStartFromPrompt(input) : undefined;
  if (theatre) {
    const condition = !ill.length ? undefined : ill.find(([, c]) => c)?.[1] ?? ANY_CONDITION[Math.floor(random(seed, "condition", input) * ANY_CONDITION.length)];
    const weather = sky[0]?.[1], season = weather && weatherSeason[weather];
    const cleaned = [...ill, ...sick, ...sky]
      .reduce((t, [w]) => t.replace(w, " "), input)
      .replace(new RegExp(theatre.match.source, "gi"), " ")
      .replace(/\b(?:watching|seeing|going\s+to|listening\s+to|at|in|on|a|an|the)\b/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    let found: ReturnType<typeof resolvePrompt> | undefined;
    if (cleaned) {
      const attempt = resolvePrompt(cleaned, seed, false);
      if ("setting" in attempt) found = attempt;
    }
    let setting: WorldSetting;
    const [, defaultYear] = theatre.defaults[Math.floor(random(seed, "theatre-start", input) * theatre.defaults.length)];
    let explicitYear: number | undefined;
    try {
      const asked = dateFromPrompt(input, -1000001, seed);
      if (asked !== -1000001) explicitYear = asked;
    } catch { /* fall back to defaultYear */ }
    if (found && "setting" in found) {
      setting = { ...found.setting };
      const minYear =
        theatre.venue === "auto-cinema" || theatre.venue === "nickelodeon" ? 1910
        : theatre.venue === "cinema" ? 1925
        : theatre.venue === "multiplex" ? 1966
        : theatre.venue === "opera-house" ? 1680
        : theatre.venue === "broadway-theatre" ? 1885
        : theatre.venue === "kabuki-theatre" ? 1650
        : theatre.venue === "noh-theatre" ? 1400
        : 1570;
      if (explicitYear === undefined && setting.year < minYear) {
        const place = places.find((p) => p.id === setting.placeId);
        if (place) setting = { ...settingFor(place, defaultYear), role: setting.role, characterName: setting.characterName, brief: setting.brief };
      }
      const genericRole = !setting.role || /^(?:Traveler|Person|Resident|Townsperson|Citizen)$/i.test(setting.role);
      if (theatre.work || genericRole) {
        setting = populateCharacter(
          {
            ...setting,
            role: theatre.role,
            ...(theatre.work ? { brief: { ...setting.brief, work: theatre.work } } : {}),
          },
          seed,
        );
      }
    } else {
      const [placeId] = theatre.defaults[Math.floor(random(seed, "theatre-start", input) * theatre.defaults.length)];
      const place = places.find((p) => p.id === placeId) ?? places.find((p) => p.settlement === "city") ?? places[0];
      const year = explicitYear ?? defaultYear;
      setting = populateCharacter(
        {
          ...settingFor(place, year),
          role: theatre.role,
          characterName: theatre.role,
          ...(theatre.work ? { brief: { work: theatre.work } } : {}),
        },
        seed,
      );
    }
    const named = /\b(?:spring|summer|autumn|fall|winter)\b/i.test(input);
    const venue = resolveTheatreVenueId(theatre.venue, setting.year);
    const venueRoom = encodeTheatreRoom(theatre.mode, { film: theatre.film, play: theatre.play });
    setting = {
      ...setting,
      ...(condition ? { condition } : {}),
      ...(ailment ? { ailment } : {}),
      ...(weather ? { weather } : {}),
      ...(season && !named ? { season } : {}),
      startIn: "theatre",
      venue,
      venueRoom,
    };
    return { setting, description: describeSetting(setting), needsInterpretation: false, ...(cleaned ? {} : { authored: true }) };
  }
  const hasFair = !!fairFromPrompt(normalize(input));
  const room = hasFair ? [] : ROOM_WORDS.map(([w, c]) => [words(w), c] as const).filter(([w]) => w.test(input)).slice(0, 1);
  if (!ill.length && !sick.length && !sky.length && !room.length) {
    const found = resolvePrompt(input, seed);
    return "error" in found ? roleStart(input, seed) : found;
  }
  const condition = !ill.length ? undefined : ill.find(([, c]) => c)?.[1] ?? ANY_CONDITION[Math.floor(random(seed, "condition", input) * ANY_CONDITION.length)];
  const weather = sky[0]?.[1], season = weather && weatherSeason[weather];
  let text = [...ill, ...sick, ...sky, ...room].reduce((t, [w]) => t.replace(w, " "), input).replace(/\s+/g, " ").trim() || "person";
  const bare = normalize(text).split(" ").every((w) => /^(?:a|an|the|in|on|at|of|with|from|day|morning|person|someone|me|i|guy|man|woman|during|victim|patient|dying|survivor)$/.test(w));
  if (ailment === "plague") {
    // The plague comes with its own places and years: a bare ask goes to one, and a place without a date to its plague year.
    const pool = PLAGUE_PLACES.filter((p) => !BLACK_DEATH.test(input) || / 134\d$/.test(p));
    const somewhere = pool[Math.floor(random(seed, "plague-start", input) * pool.length)];
    const first = bare ? undefined : resolvePrompt(text, seed, !room.length);
    if (!first) text = somewhere;
    else if ("error" in first) text += ` in ${somewhere}`;
    else if (dateFromPrompt(text, -1000001) === -1000001) {
      const at = first.setting;
      const inside = (b: readonly number[]) => at.lon >= b[0] && at.lat >= b[1] && at.lon <= b[2] && at.lat <= b[3];
      const hit = PLAGUES.filter((x) => inside(x.bounds) && (!BLACK_DEATH.test(input) || x.years[0] === 1347));
      if (hit.length && !hit.some((x) => at.year >= x.years[0] && at.year <= x.years[1])) text += ` ${hit[0].years[0] + 1} CE`;
    }
  }
  let found = resolvePrompt(text, seed, !room.length);
  if ("error" in found) found = roleStart(text, seed);
  // Only a prompt with nothing else in it ("a snowy day") gets a curated start; "hail in Kansas" stays an error.
  if ("error" in found && bare) {
    const wantHospital = room[0]?.[1] === "hospital";
    const pool = curatedStarts.filter((s) =>
      (!room.length && !ailment || s.year >= 0) &&
      (!wantHospital || s.year >= 1200) &&
      places.some((p) => p.id === s.placeId && (!wantHospital || p.settlement === "city" || p.settlement === "port") && (weather !== "snow" && weather !== "blizzard" || COLD.includes(p.climate))));
    const start = pool[Math.floor(random(seed, "asked-start", input) * pool.length)];
    const setting = populateCharacter({ ...settingFor(places.find((p) => p.id === start.placeId)!, start.year), role: start.role, characterName: start.role }, seed);
    found = { setting, description: describeSetting(setting), needsInterpretation: false };
  }
  if ("error" in found) return found;
  const named = /\b(?:spring|summer|autumn|fall|winter)\b/i.test(input);
  const setting = { ...found.setting, ...(condition ? { condition } : {}), ...(ailment ? { ailment } : {}), ...(weather ? { weather } : {}), ...(season && !named ? { season } : {}), ...(room.length ? { startIn: room[0][1] } : {}) };
  return { ...found, setting, description: describeSetting(setting) };
}

const workLabels = livelihoodIds.map(livelihoodById).flatMap((l) => !l ? [] : [
  { label: l.label, years: l.years, bounds: l.bounds },
  ...(l.labels ?? []).map((x) => ({ label: x.label, years: x.scope.years, bounds: x.scope.bounds ?? l.bounds })),
]).sort((a, b) => b.label.length - a.label.length);

/** A town of the travel gazetteer that the prompt names and the start list lacks: Uruk, Babylon, Pompeii.
 * Many are also words ("Reading", "Nice", "Band"), so the name must be capitalised,
 * follow "in" or "at", or lead the prompt. A dated prompt must fall within the town's life. */
function historicPlace(input: string, q: string, asked: number): AtlasPlace | undefined {
  const raw = input.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  let best: AtlasPlace | undefined, bestRank = 0;
  // Rows come most trusted first: a later, undated row for a site already found abandoned does not revive it.
  const gone: [number, number][] = [];
  for (const [label, lon, lat, phases] of historic as [string, number, number, number[]][]) {
    const name = label.split(/[()/?]/).map((n) => n.trim()).find((n) => n.length > 3 && has(q, n));
    if (!name) continue;
    const word = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!new RegExp(`\\b${word}\\b`).test(raw) && !new RegExp(`(?:^|\\b(?:in|at|near|of|from)\\s+)${word}\\b`, "i").test(raw)) continue;
    // Phases are [year, rank, year, rank, ...]: 0 gone, 1 village, 2 town, 3 city.
    const peak = Math.max(...phases.filter((_, k) => k % 2));
    const year = asked === -1000001 ? phases[phases.findIndex((v, k) => k % 2 === 1 && v === peak) - 1] : asked;
    let rank = 0;
    for (let k = 0; k < phases.length && phases[k] <= year; k += 2) rank = phases[k + 1];
    if (!rank && year >= phases[0]) gone.push([lon, lat]);
    if (rank <= bestRank || gone.some(([x, y]) => Math.abs(x - lon) < 0.5 && Math.abs(y - lat) < 0.5)) continue;
    const e = resolveMapEnvironment({ lon, lat }, year);
    bestRank = rank;
    best = {
      id: `historic-${normalize(name).replace(/\W+/g, "-")}`, name, aliases: [], lon, lat, year,
      climate: e.climate, relief: e.relief, culture: e.culture, architecture: e.architecture, water: e.water,
      settlement: rank < 2 ? "village" : e.water.startsWith("coast") ? "port" : "city",
    };
  }
  return best;
}

/** "A car thief", "a thief": no place or date, so pick a city and a year
 * where the work was done. */
function roleStart(input: string, seed: string): ReturnType<typeof resolvePrompt> {
  const q = normalize(input);
  const work = workLabels.find((w) => has(q, w.label)) ?? (/\bthie(?:f|ves)\b/.test(q) ? workLabels.find((w) => w.label === "Pickpocket") : undefined);
  if (!work) return { error: "No place or period matched. Try a place such as Normandy, Beijing, Haiti, London, or Alexandria; or choose one from the list." };
  const [from, to] = [Math.max(work.years?.[0] ?? -500, -3000), Math.min(work.years?.[1] ?? 2021, 2021)];
  const [w, s, e, n] = work.bounds ?? [-180, -90, 180, 90];
  const pool = places.filter((p) => p.settlement === "city" && p.lat >= s && p.lat <= n && (w <= e ? p.lon >= w && p.lon <= e : p.lon >= w || p.lon <= e));
  for (let i = 0; i < 8 && pool.length; i++) {
    const place = pool[Math.floor(random(seed, "role-start", q, i) * pool.length)];
    const year = from + Math.floor(random(seed, "role-year", q, i) * (to - from));
    const found = resolvePrompt(`${input} in ${place.name}, ${formatHistoricalYear(year)}`, seed);
    if ("setting" in found && found.setting.role !== "Traveler") return found;
  }
  return { error: `No town matched for a ${work.label.toLowerCase()}. Try naming a place and year.` };
}

const OVERLOOK_PROMPT =
  /\b(?:the\s+shining|overlook(?:\s+hotel)?|the\s+gold\s+room|jack\s+torrance|wendy\s+torrance|danny\s+torrance|dick\s+hallorann|room\s+237|redrum|lloyd\s+(?:the\s+bartender|in\s+the\s+gold\s+room)|grady\s+twins|delbert\s+grady|overlook\s+(?:hedge\s+)?maze)\b/i;

function overlookFromPrompt(input: string, seed: string) {
  if (!OVERLOOK_PROMPT.test(input)) return undefined;
  const year = dateFromPrompt(input, 1980, seed);
  const season = /\b(?:spring|summer|autumn|fall|winter)\b/i.exec(input)?.[0].toLowerCase().replace("fall", "autumn") as WorldSetting["season"] | undefined
    ?? (year === 1921 ? "summer" : "winter");
  const place: AtlasPlace = {
    id: "overlook-hotel",
    name: "Overlook Hotel, Colorado",
    aliases: ["overlook", "the shining"],
    lon: -105.52,
    lat: 40.38,
    climate: "boreal",
    relief: 0.25,
    water: "none",
    culture: "european",
    year,
    settlement: "city",
    architecture: "board",
    population: 4000,
  };
  const s = settingFor(place, year);
  const wendy = /\bwendy\b/i.test(input);
  const danny = /\bdanny\b/i.test(input);
  const hallorann = /\bhallorann\b/i.test(input);
  s.characterName = wendy ? "Wendy Torrance" : danny ? "Danny Torrance" : hallorann ? "Dick Hallorann" : "Jack Torrance";
  s.role = wendy ? "Caretaker's Wife" : danny ? "Caretaker's Son" : hallorann ? "Head Chef" : "Winter Caretaker";
  s.season = season;
  if (season === "winter") s.weather = /\bblizzard\b/i.test(input) ? "blizzard" : "snow";
  s.startIn = "hotel";
  s.brief = {
    ...s.brief,
    ...overlookBrief,
    figure: s.characterName,
    sex: wendy ? "female" : "male",
    work: hallorann ? "cook" : "caretaker",
  };
  if (/\b(?:hedge\s+)?maze\b/i.test(input)) s.venueRoom = "Overlook Hedge Maze";
  else if (/\b237\b/.test(input)) s.venueRoom = "Room 237";
  else if (/\bgold\s+room\b|\blloyd\b/i.test(input)) s.venueRoom = "The Gold Room";
  else if (/\brestroom\b|\bdelbert\b/i.test(input)) s.venueRoom = "Gold Room Restroom";
  else if (/\bkitchen\b|\bhallorann\b/i.test(input)) s.venueRoom = "Overlook Kitchen";
  else if (/\bredrum\b|\bquarters\b/i.test(input)) s.venueRoom = "Torrance Quarters";
  else if (/\bcorridor\b|\bgrady\s+twins\b|\bhexagon\b|\belevator\b/i.test(input)) s.venueRoom = "Second-Floor Corridor";
  else if (/\blobby\b/i.test(input)) s.venueRoom = "Overlook Lobby";
  else s.venueRoom = "Colorado Lounge";
  const setting = populateCharacter(s, seed);
  return { setting, description: describeSetting(setting), needsInterpretation: false, authored: true };
}

function resolvePrompt(
  input: string,
  seed = "earth-2",
  court = true,
):
  | {
      setting: WorldSetting;
      description: string;
      needsInterpretation: boolean;
      reason?: string;
      /** A keyword start that is complete as written (the Overlook, a bare "kabuki"): World Weaver returns it untouched. */
      authored?: boolean;
    }
  | { error: string } {
  const q = normalize(input);
  if (!q)
    return {
      error:
        "Enter a place, period, or starting role, or choose a place below.",
    };
  const overlook = overlookFromPrompt(input, seed);
  if (overlook) return overlook;
  try {
    const intent = situationFromPrompt(input);
    if (intent) {
      const located = places.filter((p) => [p.name, ...p.aliases].some((a) => has(q, a)))
        .sort((a, b) => b.name.length - a.name.length)[0];
      const place = located ? { ...located, year: intent.place.year } : intent.place;
      const dated = input.replace(/\b\d{1,3}\s*[x×]\s*\d{1,3}\b/gi, "");
      const base = settingFor(place, dateFromPrompt(intent.situation.camp === "military" ? dated.replace(/\broman\b/gi, "") : dated, place.year, seed));
      const setting = populateCharacter(applySituation({ ...base, role: intent.role, characterName: intent.role }, intent.situation), seed);
      return { setting, description: describeSetting(setting), needsInterpretation: false };
    }
  } catch (error) { return { error: error instanceof Error ? error.message : "Invalid starting situation." }; }
  let requestedYear: number;
  try { requestedYear = dateFromPrompt(input, -1000001, seed); }
  catch (error) { return { error: error instanceof Error ? error.message : "Invalid starting date." }; }
  const resident = residentFromPrompt(q, seed, requestedYear);
  const [figure, title, sex, born, first, last, homeRoom] = resident?.person ?? [];
  const locationWords = resident ? resident.aliases.reduce((text, name) => text.replace(name, ""), q) : q;
  const generic = new Set(periods.flatMap(([words]) => words));
  const matches = places
    .map((place) => ({
      place,
      score: Math.max(
        0,
        ...[place.name, ...place.aliases]
          .filter((a) => has(locationWords, a))
          .map((a) => (generic.has(a) ? 0.1 : normalize(a).length)),
      ),
    }))
    .filter((p) => p.score)
    .sort((a, b) => b.score - a.score);
  const zone = zones.find(([words]) => words.some((w) => has(locationWords, w)));
  const choices = zone ? places.filter((p) => zone[1].includes(p.id)) : [];
  let place = matches[0]?.place;
  if ((!place || matches[0].score <= 0.1) && choices.length)
    place =
      choices[Math.floor(random(seed, "starting-region", q) * choices.length)];
  const older = !zone && (matches[0]?.score ?? 0) <= 0.1 && !resident ? historicPlace(input, locationWords, requestedYear) : undefined;
  if (older) place = older;
  const located = !!zone || !!older || (matches[0]?.score ?? 0) > 0.1 || has(locationWords, "roman");
  const requestedFair = resident?.venue ?? fairFromPrompt(q, located ? place : undefined);
  const explicitBelow = belowFromPrompt(q);
  const below = explicitBelow === "prison" ? "prison" : requestedFair ? "fair" : explicitBelow;
  const undated = requestedYear === -1000001;
  // A named venue like Buckingham Palace outranks a town called Buckingham.
  if (below && (!located || (requestedFair && (!requestedFair.generated || requestedFair.named?.test(q)) && (matches[0]?.score ?? 0) <= 0.1))) {
    const fair = requestedFair;
    const [id, year] = below === "ship" ? shipPlace(q) : below === "fair" && fair ? [fair.place, fair.years[0]] : below === "tomb" ? tombFromPrompt(q)?.place ?? BELOW_PLACES.tomb : below === "catacomb" && PARIS_BONES.test(q) ? ["paris", 1810] : BELOW_PLACES[below];
    const found = places.find((p) => p.id === id);
    if (found) place = year && undated ? { ...found, year } : found;
  } else if (place && below === "fair" && undated) place = { ...place, year: requestedFair?.years[0] ?? 1889 };
  else if (place && below && below !== "cave" && below !== "ship" && below !== "tomb" && below !== "prison" && below !== "catacomb" && undated) place = { ...place, year: Math.max(place.year, 1880) };
  else if (place && undated && vesselOf(q)) place = { ...place, year: vesselOf(q)![3] };
  else if (place && undated && below === "tomb" && tombFromPrompt(q)) place = { ...place, year: tombFromPrompt(q)!.place[1] };
  else if (place && undated && below === "catacomb") place = { ...place, year: PARIS_BONES.test(q) ? 1810 : 380 };
  if (!place) {
    const period = periods.find(([words]) => words.some((w) => has(q, w)));
    if (period)
      place = places.find(
        (p) =>
          p.id ===
          (period[1] < -9999
            ? "siberia"
            : period[1] < -3499
              ? "konya"
              : period[1] < 500
                ? "rome"
                : "normandy"),
      )!;
  }
  if (!place)
    return {
      error:
        "No place or period matched. Try a place such as Normandy, Beijing, Haiti, London, or Alexandria; or choose one from the list.",
    };
  try {
    const defaultYear = first !== undefined && last !== undefined ? Math.min(first + 1, last) : place.year;
    let year = dateFromPrompt(locationWords, defaultYear, seed);
    const period = periods.find(([words]) => words.some((w) => has(locationWords, w)));
    if (requestedFair && period && !/\d/.test(q)) {
      const from = Math.max(period[1], requestedFair.years[0]), to = Math.min(period[2], requestedFair.years[1]);
      if (from <= to) year = from + Math.floor(random(seed, "starting-year", q) * (to - from + 1));
    }
    if (resident && first !== undefined && last !== undefined && (year < first || year > last || place.id !== resident.venue.place))
      return { error: `${figure} is playable in ${places.find((p) => p.id === resident.venue.place)?.name}, ${formatHistoricalYear(first)}–${formatHistoricalYear(last)}.` };
    const port=/\b(dockworker|longshoreman|stevedore|docklands|docks|port|wharf|terminal|eemhaven|maasvlakte)\b/.test(q) && berthFor(place.id,year);
    const wantsBank=/\b(fisher|fisherman|fisherwoman|fishing|boatwright|boatman|stevedore|longshoreman|dockworker|waterfront|docks)\b/.test(q);
    const quayPrompt=/\b(porter|sailor|lighterman|quay|wharf|docklands|port|harbou?r|beurs|exchange|broker|moneylender|merchant|trader|baker|grocer|vintner|draper)\b/.test(q);
    const bankPlace=!port && (wantsBank || quayPrompt) ? watersidePlace(place,year) : undefined;
    const sailingQuay=quayPrompt && (!!sailingPort(place.id,year) || (!!bankPlace && portProfileFor(settingFor(bankPlace,year),place.id)?.mode==="sailing"));
    const bank=(wantsBank || sailingQuay) ? bankPlace : undefined;
    const s = settingFor(port ? atBerth(place,port) : bank || place, year);
    // settingFor judges a town by its region's date of first towns; this rank is the place's own record.
    if (older && place.id === older.id && older.settlement !== "village") s.settlement = older.settlement;
    if (port || bank) s.settlementPattern="waterfront";
    const roles: [RegExp, string][] = [
      [/\bhousewife\b/, "Homemaker"],
      [/\bhunter\b/, "Hunter"],
      [/\blegionary\b|\bsoldier\b/, "Legionary"],
      [/\bfarmer\b|\bpeasant\b/, "Farmer"],
      [/\bshaman\b/, "Shaman"],
      [/\bfisher(?:man|woman)?\b/, "Fisher"],
      [/\bspice\s+(?:merchant|seller|dealer|trader)\b|\bspicer\b/, "Spice merchant"],
      [/\bsilk\s+(?:merchant|broker|draper|dealer)\b/, "Silk merchant"],
      [/\bcaravan\s+(?:merchant|driver|trader|leader)\b|\bcaravaneer\b|\bcameleer\b/, "Caravan merchant"],
      [/\bflower\s+(?:seller|girl|vendor)\b|\bflorist\b/, "Flower seller"],
      [/\bfishmonger\b|\bfish\s+(?:seller|vendor|merchant)\b/, "Fishmonger"],
      [/\bmarket\s+(?:seller|vendor|stallkeeper|stallholder)\b|\bstallkeeper\b|\bstallholder\b/, "Market seller"],
      [/\btea\s+(?:merchant|seller|master|dealer)\b/, "Tea merchant"],
      [/\bcoffee\s*(?:house\s+keeper|seller|roaster)\b|\bbarista\b/, s.year >= 1950 ? "Barista" : "Coffee seller"],
      [/\bcarpet\s+(?:dealer|merchant|seller)\b|\brug\s+(?:dealer|merchant)\b/, "Carpet dealer"],
      [/\b(?:wool\s+)?draper\b|\bcloth\s+(?:merchant|dealer)\b/, "Draper"],
      [/\bauctioneer\b/, "Auctioneer"],
      [/\bweighmaster\b|\bmarket\s+inspector\b|\bmuhtasib\b/, "Market inspector"],
      [/\bgreengrocer\b|\bfruit\s+seller\b|\bcostermonger\b/, s.year >= 1500 && s.year <= 1950 && s.culture === "european" ? "Costermonger" : "Market seller"],
      [/\bmoney\s*changer\b|\bsarraf\b/, "Moneychanger"],
      [/\bbroker\b/, "Broker"],
      [/\bmoneylender\b/, "Moneylender"],
      [/\bmerchant\b|\btrader\b/, "Merchant"],
      [/\bshepherd\b/, "Shepherd"],
      [/\bweaver\b/, "Weaver"],
      [/\bthie(?:f|ves)\b/, "Pickpocket"],
      [/\bsailor\b/, "Sailor"],
      [/\b(?:stevedore|longshoreman|dockworker)\b/, s.year>=1850 ? "Dockworker" : "Porter"],
      [/\bsenator\b/, "Senator"],
      [/\bdeputy\b|\bcongress(?:man|woman|person)?\b|\brepresentative\b|\bparliamentarian\b/, "Deputy"],
      [/\bminister\b|\bchancellor\b|\bvizier\b|\bstatesman\b/, "Minister"],
      [/\bmagistrate\b|\bmandarin\b|\bcouncillor\b/, "Magistrate"],
      [/\barchivist\b|\bchancery\s+clerk\b|\broyal\s+scribe\b|\bstate\s+clerk\b/, "Archivist"],
      [/\btreasurer\b|\btax\s+collector\b/, "Treasurer"],
      [/\bambassador\b|\bdiplomat\b|\benvoy\b/, "Diplomat"],
    ];
    // A generated palace exists only for some years: asked for outside them, the start is an ordinary one.
    const venue = resident?.venue ?? (below === "fair" ? venueFor(q, s.year, seed, s.lon, s.lat) : undefined), inside = below === "fair" && !venue ? undefined : below;
    const freeBlack = has(q, "free black");
    const context = resolveCharacterContext(s, freeBlack ? "african-diaspora" : undefined);
    const mill = context.livelihoods.find(l => l.id === "mill-worker");
    if (mill) roles.push([/\bmill girl\b/, mill.label]);
    const scopedLabel = (label: { scope: Parameters<typeof matchesCharacterScope>[0]; ecologies?: readonly string[] }) =>
      matchesCharacterScope(label.scope, s) &&
      (!label.ecologies || !!s.environment?.ecology && label.ecologies.includes(s.environment.ecology));
    const roleEntries = context.livelihoods.flatMap((livelihood) => [
      { label: livelihood.label, livelihood, authored: true },
      ...(livelihood.labels ?? []).filter(scopedLabel).map((label) => ({ label: label.label, livelihood, authored: true })),
      ...(localLabels[livelihood.id] ?? []).filter(scopedLabel).map((label) => ({ label: label.label, livelihood, authored: false })),
    ]);
    const namedRole = [...roleEntries].sort((a, b) => b.label.length - a.label.length).find((x) => has(q, x.label))?.label;
    const offices = context.livelihoods.some(l => l.fromBeliefs) ? (populationFor(s)?.groups.map(g => g.community) ?? [context.community]).flatMap(c => beliefOptions(s,c).flatMap(b => officiantsFor(s,b.system))).filter(o => o.tier !== "household") : [];
    const genericOffice = ["priest","monk","nun"].find(term => has(q,term));
    const variants = genericOffice ? [...new Set(offices.filter(o => o.label.toLowerCase().split(" ").includes(genericOffice)).map(o => o.label))].sort() : [];
    const office = offices.find(o => has(q,o.label))?.label ??
      variants[Math.floor(random(seed,"office",s.placeId,genericOffice ?? "") * variants.length)];
    const coal = /\bcoal\b|\bcollier|\bpit\b/.test(q);
    // In a palace, the post the prompt names: a guard, a scribe, the ruler.
    const room = venue && requestedRoom(venue, q);
    const post = venue ? postFor(venue, title?.toLowerCase() ?? q) : undefined;
    const underRole = !inside ? undefined : below === "mine" ? (coal ? "Coal miner" : "Miner") : below === "sewer" ? (/\btosher/.test(q) ? "Tosher" : "Sewer flusher") : below === "cave" ? (s.year < -8000 ? "Hunter" : "Hermit")
      : below === "ship" ? vesselOf(q)?.[4] ?? (/\bstokers?\b/.test(q) ? "Stoker" : /\b(?:passengers?|emigrants?|steerage|pilgrims?)\b/.test(q) ? "Passenger" : "Sailor") : below === "fair" ? post?.role ?? venue?.role ?? "Visitor" : below === "tomb" ? (/\brobb/.test(q) ? "Tomb robber" : tombRole(tombFromPrompt(q) ?? tombAt(s.lon, s.lat, s.year), s.year)) : below === "catacomb" ? catacombRole(catacombKindAt(s.lon, s.lat, s.year), s.year) : below === "prison" ? (/\b(?:political|lifer|for life|forgotten)\b/.test(q) ? "Political prisoner" : /\bdebtor\b/.test(q) ? "Debtor" : /\bconvict\b/.test(q) ? "Convict" : "Prisoner") : undefined;
    const roleHit = roles.map(([pattern, label]) => ({ hit: pattern.exec(q)?.[0], label })).find((x) => x.hit);
    const pickedRole = roleHit?.hit && (!namedRole || roleHit.hit.length > namedRole.length) ? roleHit.label : namedRole ?? roleHit?.label;
    s.role = title ?? post?.role ?? pickedRole ?? office ?? underRole ?? "Traveler";
    if (inside) {
      s.below = below;
      if (venue) s.venue = venue.id;
      if (below === "tomb") s.venue = tombFromPrompt(q)?.id;
      if (below === "ship") s.ship = vesselOf(q)?.[1] ?? (/\bjunks?\b/.test(q) ? "junk" : /\b(?:dhows?|nakhoda)\b/.test(q) ? "dhow" : /\bgalleons?\b/.test(q) ? "galleon"
        : /\bindiam[ae]n\b/.test(q) ? "indiaman" : /\b(?:steam|stoker|liner)/.test(q) ? "steamer" : /\bemigrant\b/.test(q) ? "emigrant-ship" : undefined);
      const work = below === "mine" ? (coal && s.year >= 1780 ? "coal-miner" : "miner") : below === "sewer" ? (/\btosher/.test(q) ? "night-soil-collector" : "navvy") : below === "ship" ? vesselOf(q)?.[5] || (s.role === "Sailor" ? "sailor" : undefined) : undefined;
      if (work && !namedRole) s.brief = { ...s.brief, work };
      if (post) s.brief = { ...s.brief, work: post.work, sex: sex ?? post.sex, figure };
      s.venueRoom = room?.area.id ?? homeRoom ?? post?.room;
      if (born !== undefined) s.character = { age: year - born, appearanceSeed: figure, hunger: 10, fatigue: 0 };
    } else if (court && !below && s.role === "Traveler" && (s.settlement === "city" || s.settlement === "port")) {
      // Much of a capital lived around its ruler's house; much of every historic city ran through its covered market.
      const court = s.settlement === "city" ? courtStart(q, s.year, seed, s.lon, s.lat) : undefined;
      if (court) { s.below = "fair"; s.venue = court.venue.id; s.role = court.role; s.brief = { ...s.brief, work: court.work }; }
      else {
        const market = marketStart(s, q, seed);
        if (market) { s.below = "fair"; s.venue = market.venue.id; s.venueRoom = market.room; s.role = market.role; s.brief = { ...s.brief, work: market.work }; }
      }
    }
    const diaspora = freeBlack && (context.profile.scope.communities?.includes("african-diaspora") || context.profile.id === "community.haitian-rural");
    if (diaspora) s.community = "Free Black household";
    s.characterName = figure ?? s.role;
    if (place.id==="ur" && year>=-1799 && year<=-1699 && /\bea[- ]nasir\b/.test(q)) {
      s.characterName="Ea-nasir"; s.role="Copper merchant"; s.brief={...s.brief,sex:"male"};
    }
    const female = /\b(?:woman|female|girl)\b/.test(q);
    const male = /\b(?:man|male|boy|guy)\b/.test(q);
    const requestedSex = female ? "female" : male ? "male"
      : /\b(?:fisherwoman|washerwoman)\b/.test(q) ? "female" : /\bfisherman\b/.test(q) ? "male" : undefined;
    const ageWords = AGE.exec(q);
    const age = ageWords && Number(ageWords[1] ?? ageWords[2] ?? ageWords[3]);
    const requestedAge = s.character?.age ?? playerAge.safeParse(age).data;
    const roleKey = s.role.toLowerCase();
    const work = (s.brief?.work ? context.livelihoods.find(l => l.id === s.brief!.work) ?? livelihoodById(s.brief.work) : undefined)
      ?? context.livelihoods.find(l => l.id === roleKey || l.label.toLowerCase() === roleKey)
      ?? roleEntries.find(x => x.authored && x.label.toLowerCase() === roleKey)?.livelihood
      ?? roleEntries.find(x => x.label.toLowerCase() === roleKey)?.livelihood;
    const mismatch = (female && male) || (requestedSex && s.brief?.sex && requestedSex !== s.brief.sex)
      || (age !== null && requestedAge !== age)
      || (work && sexOdds(work, requestedSex) === 0)
      || (work?.ages && requestedAge !== undefined && (requestedAge < work.ages[0] || requestedAge >= work.ages[1]));
    if (/\bfarm(?:er|stead)?\b/.test(q)) s.settlement = "farm";
    else s.settlement = tillersHome(s, s.role);
    if (/\bcamp\b|\blegionary\b|\bshaman\b/.test(q)) s.settlement = "camp";
    for (const season of ["spring", "summer", "autumn", "winter"] as const)
      if (has(q, season)) s.season = season;
    if (
      /\bancient\b|\broman\b|\bhellenistic\b/.test(q) &&
      s.culture === "european"
    )
      s.architecture = "classical";
    if (
      s.year >= 500 &&
      s.culture === "european" &&
      s.architecture === "classical"
    )
      s.architecture = s.year >= 1750 ? "board" : "timber";
    // Recognizing one keyword is not evidence that the whole request was understood.
    let rest = ` ${q.replace(/-/g, " ")} `;
    const recognized = [
      ...(resident?.aliases ?? []),
      ...(venue ? [venue.prompt.exec(q)?.[0], venue.named?.exec(q)?.[0], room?.label, venue.role, post?.match, title,
        "palace", "royal", "court", "household", "circa", "play as", "start as", "begin as"] : []),
      ...places.flatMap((p) => [p.name, ...p.aliases]), older?.name,
      ...periods.flatMap(([words]) => words),
      ...zones.flatMap(([words]) => words),
      // A spacecraft in Renaissance Florence is not understood.
      diaspora && "free black", "female", "male", ageWords?.[0],
      ...(vesselOf(q) && (!vesselOf(q)![5] || year >= vesselOf(q)![3]) ? [vesselOf(q)![0].exec(q)?.[0]] : []),
      "sewer dweller", "sewer dwellers", "cave dweller", "sewer worker", "sewer man", "sewerman", "sewer", "sewers", "tosher", "flusher", "cave man", "caveman", "cave woman", "cave", "caves", "cavern", "grotto",
      "coal miner", "coal mine", "miner", "miners", "mine", "mining", "collier", "colliery", "pit man", "pitman", "pit boy", "hewer", "down the pit",
      "tomb robber", "tomb robbers", "burial chamber", "valley of the kings", "tomb", "tombs", "castle", "castles",
      "catacomb", "catacombs", "crypt", "crypts", "ossuary", "ossuaries", "charnel house", "charnel", "undercroft", "fossor", "fossores", "empire of the dead",
      "prisoner", "prisoners", "convict", "convicts", "inmate", "inmates", "debtor", "debtors", "gaol", "jail", "prison", "dungeon", "oubliette", "cellblock",
    ];
    for (const phrase of recognized.filter((word): word is string => !!word).sort((a, b) => b.length - a.length))
      rest = rest.split(` ${normalize(phrase).replace(/-/g, " ")} `).join(" ");
    rest = rest.replace(
      /\b\d+(?:st|nd|rd|th)?\b|\b(?:bce|bc|ce|ad|century|year)\b/g,
      " ",
    );
    if (namedRole)
      rest = rest.split(` ${normalize(namedRole).replace(/-/g, " ")} `).join(" ");
    for (const [pattern] of roles)
      rest = rest.replace(new RegExp(pattern.source, "g"), " ");
    if (office) rest = rest.split(` ${has(q,office) ? normalize(office) : genericOffice} `).join(" ");
    rest = rest
      .replace(
        /\b(?:a|an|the|in|at|of|from|during|as|and|or|guy|man|woman|person|spring|summer|autumn|winter|camp|life)\b/g,
        " ",
      )
      .trim();
    // A prompt that names only a place and a time starts as someone who lives and works there.
    if (s.role === "Traveler" && !rest && !inside && !namedRole) {
      const work = localWork(s, seed, random(seed, "local-work", q), (l) =>
        tillersHome(s, l.label) === s.settlement && (s.settlementPattern === "waterfront" || !WATERSIDE_WORK.includes(l.id)));
      if (work) {
        s.role = s.characterName = work.label;
        if (work.fromBeliefs) s.brief = { ...s.brief, work: work.id };
      }
    }
    const dated = !undated;
    // An underground or shipboard start with no place has its own default place.
    const needsInterpretation = (!venue && !inside && (!located || !dated)) || !!rest || !!mismatch;
    const setting = populateCharacter(s, seed, {
      ...(requestedAge !== undefined && { age: requestedAge }),
      ...(requestedSex && !s.brief?.sex && { sex: requestedSex }),
      ...(diaspora && { community: "african-diaspora", standing: "free" }),
    });
    return {
      setting,
      description: describeSetting(setting),
      needsInterpretation,
      reason: !needsInterpretation ? undefined : !venue && !located
        ? "No specific place or culture zone was identified."
        : !venue && !dated
          ? "No period or date was identified."
          : rest || mismatch
            ? "Some details need interpretation."
            : undefined,
    };
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Could not resolve this setting.",
    };
  }
}
export function describeSetting(s: WorldSetting) {
  return `${s.role} · ${s.location} · ${formatHistoricalYear(s.year)} · ${eraAt({ year: s.year }).label}`;
}
