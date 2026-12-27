import { inventedName } from "./invented-name";
import { random } from "../../core/random";
import { hawkingChance, huntKit, huntWeapon, keepsTraps } from "../economy/hunting";
import { faunaAt } from "../fauna";
import {
  bodyFromPhysique,
  generateAppearance,
  generateBrowConnection,
  type CharacterAppearance,
} from "../../core/character";
import type { Inventory } from "../../core/types";
import type { Livelihood, Rank } from "./context-types";
import type { WorldSetting } from "../geography/types";
import {
  characterCommunity,
  characterStanding,
  matchesCharacterScope,
  resolveCharacterContext,
  sexOdds,
  type CharacterContext,
} from "./resolve";
import { jobGrades } from "./city-work";
import { asOfficiant, communityForWork, officiantsFor, personalSystem } from "./officiant";
import { callingItems, foraged, livelihoodById } from "./livelihoods";
import { carriedBy } from "./carried";
import { industrialized } from "../settlements/modernity";
import {
  generateAdornment,
  metalForMeans,
  pickBeard,
} from "../../core/character";
import { wornFromWearing } from "../../core/wearing";
import { accessoryFor, clothFor, fibresFor, groomed, rolesFrom, wardrobeFor } from "./wardrobe";
import { pickHair } from "../../core/character";
import type { CharacterPhysique } from "../../core/character";

export type Sex = CharacterPhysique["sex"];
export type FamilyNaming = {
  belief?: string;
  community?: string;
  personal?: string;
  parentPersonal?: string;
  avoid?: ReadonlySet<string>;
};
type GeneratedName = {
  display: string;
  personal: string;
  families: string[];
  format: string;
  tradition?: string;
  region?: string;
  note?: string;
  parentPersonal?: string;
};
export const characterSex = (seed: string, id: string): Sex =>
  random(seed, "character-v1", id, "sex") < 0.5 ? "female" : "male";

const pick = <T>(
  values: readonly T[],
  seed: string,
  id: string,
  purpose: string,
): T =>
  values[Math.floor(random(seed, "character-v1", id, purpose) * values.length)];
/** Titles the tables do not carry, and the local work nearest each, best
 * first. The curated starts ask for these; unmatched, they drew at random. */
const kin: Record<string, string[]> = {
  featherworker: ["craftsperson", "carver"],
  player: ["entertainer", "musician", "storyteller"],
  librarian: ["scribe", "clerk"],
  bookseller: ["shopkeeper", "trader", "market-seller", "scribe"],
  "silk merchant": ["merchant", "trader", "market-seller", "shopkeeper", "pedlar"],
  "spice merchant": ["merchant", "market-seller", "trader", "shopkeeper"],
  "caravan merchant": ["caravaneer", "merchant", "trader", "porter"],
  "caravan trader": ["caravaneer", "merchant", "trader", "porter"],
  "flower seller": ["market-seller", "costermonger", "street-vendor", "hawker", "shopkeeper"],
  fishmonger: ["market-seller", "costermonger", "fisher", "merchant", "shopkeeper"],
  "tea merchant": ["merchant", "market-seller", "shopkeeper", "innkeeper"],
  "tea master": ["cook", "innkeeper", "market-seller", "shopkeeper"],
  "carpet dealer": ["merchant", "weaver", "market-seller", "shopkeeper"],
  draper: ["merchant", "weaver", "shopkeeper", "market-seller"],
  "wool draper": ["weaver", "merchant", "shopkeeper", "market-seller"],
  auctioneer: ["clerk", "merchant", "shopkeeper", "trader"],
  "wholesale auctioneer": ["clerk", "merchant", "shopkeeper", "trader"],
  "market inspector": ["clerk", "tax-collector", "merchant"],
  weighmaster: ["clerk", "tax-collector", "merchant"],
  "town weighmaster": ["clerk", "tax-collector", "merchant"],
  barista: ["cook", "innkeeper", "shopkeeper", "market-seller"],
  "specialty coffee roaster": ["cook", "innkeeper", "shopkeeper", "market-seller"],
  "coffeehouse keeper": ["cook", "innkeeper", "market-seller"],
  moneychanger: ["money-changer", "moneylender", "clerk", "merchant"],
  "sarraf moneychanger": ["money-changer", "moneylender", "clerk", "merchant"],
  "gold-dust weigher": ["money-changer", "clerk", "merchant"],
  "shambles butcher": ["butcher", "market-seller"],
  "hall butcher": ["butcher", "market-seller"],
  "macellum butcher": ["butcher", "market-seller"],
  "bazaar butcher": ["butcher", "cook", "market-seller"],
  "mercado butcher": ["butcher", "market-seller"],
  "market butcher": ["butcher", "market-seller"],
  "market greengrocer": ["grocer", "market-seller", "shopkeeper"],
  grocer: ["grocer", "shopkeeper", "market-seller", "merchant", "trader"],
  vintner: ["wine-merchant", "innkeeper", "merchant", "shopkeeper", "trader"],
  "wine merchant": ["wine-merchant", "merchant", "innkeeper", "trader"],
  sailor: ["sailor", "seaman", "boatman", "sea-fisher", "fisher", "dock-labourer", "porter"],
  boatman: ["boatman", "ferryman", "sailor", "fisher", "porter"],
  "court poet": ["storyteller", "scribe", "musician"],
  tilemaker: ["brickmaker", "potter"],
  "manuscript copyist": ["scribe", "clerk"],
  glassblower: ["craftsperson", "potter"],
  "coffee seller": ["hawker", "street-vendor", "market-seller", "innkeeper"],
  shaman: ["religious-specialist", "healer"],
  "wild-grain harvester": ["gatherer", "forager"],
  painter: ["painter-and-decorator", "craftsperson", "carver"],
  "miniature painter": ["craftsperson", "scribe"],
  navigator: ["navigator", "sailor", "boatman", "fisher"],
  "bronze caster": ["bronze-caster", "smith", "blacksmith"],
  "market-gardener": ["market-gardener", "farmer", "cultivator", "yam-grower", "rice-farmer", "farm-labourer", "field-labourer", "agricultural-labourer", "farm-worker", "machine-operator", "factory-hand"],
  "farm-worker": ["farm-worker", "farm-hand", "farm-labourer", "field-labourer", "agricultural-labourer", "farmer", "cultivator", "yam-grower", "machine-operator", "factory-hand"],
  "farm-hand": ["farm-hand", "farm-worker", "farm-labourer", "field-labourer", "agricultural-labourer", "farmer", "cultivator", "yam-grower"],
  farmer: ["farmer", "cultivator", "yam-grower", "rice-farmer", "millet-farmer", "potato-farmer", "terrace-farmer", "farm-labourer", "agricultural-labourer"],
  "dairy-farmer": ["dairy-farmer", "dairymaid", "cattle-herder", "herder", "farmer", "farm-labourer", "agricultural-labourer"],
  "ranch-hand": ["ranch-hand", "cattle-herder", "horse-herder", "herder", "farm-hand", "farm-labourer"],
  "rice-farmer": ["rice-farmer", "farmer", "cultivator", "farm-labourer"],
  "terrace-farmer": ["terrace-farmer", "potato-farmer", "farmer", "farm-worker", "farm-labourer"],
  "oil-worker": ["oil-worker", "machine-operator", "factory-hand", "boilermaker", "engineer"],
  "lime-burner": ["lime-burner", "brickmaker", "factory-hand", "machine-operator", "mason"],
  "silk-farmer": ["silk-farmer", "weaver", "spinner", "mill-worker", "craftsperson"],
};

/** The local work closest to a title the tables do not list by that name:
 * "Stonemason" is a mason here, "Head cook" a cook. Longest match wins. */
function nearest(key: string, kits: readonly Livelihood[]) {
  const words = key.replace(/[^a-z ]/g, " ");
  return kits
    .map((l) => ({ l, name: l.label.toLowerCase() }))
    .filter(({ name }) => name.length >= 4 && (words.endsWith(name) || new RegExp(`\\b${name}\\b`).test(words)))
    .sort((a, b) => b.name.length - a.name.length)[0]?.l;
}

export function characterNameParts(
  s: WorldSetting,
  seed: string,
  id: string,
  context = resolveCharacterContext(s),
  inheritedFamilies?: readonly string[],
  sex: Sex = characterSex(seed, id),
  inheritedTradition?: string,
  naming?: FamilyNaming,
): GeneratedName {
  const given = s.familyName && (id === "player" || inheritedFamilies?.[0] === s.familyName) ? s.familyName : undefined;
  const drawn = context.traditions;
  if (!drawn) {
    let personal = inventedName(seed, id);
    for (let retry = 1; naming?.avoid?.has(personal) && retry < 12; retry++)
      personal = inventedName(seed, `${id}~name-${retry}`);
    return {
      display: given ? `${personal} ${given}` : personal,
      personal,
      families: given ? [given] : [],
      format: given ? "personal-family" : "invented",
    };
  }
  const total = drawn.options.reduce((n, o) => n + o.weight, 0);
  let roll = random(seed, "character-v1", id, "tradition") * total;
  // A household shares one tradition: inheriting a surname from a parent who
  // drew a different tradition would put a Chinese surname on a Swedish name.
  const tradition =
    (inheritedTradition
      ? drawn.options.find((o) => o.tradition.id === inheritedTradition)
          ?.tradition
      : undefined) ??
    (
      drawn.options.find((o) => (roll -= o.weight) < 0) ??
      drawn.options[drawn.options.length - 1]
    ).tradition;
  // A tradition may document one gender only; fall back to the whole set.
  const gendered = [
    ...(sex === "female" ? tradition.feminine : tradition.masculine),
    ...(tradition.unisex ?? []),
  ];
  const pool = naming?.personal ? [naming.personal] : gendered.length
    ? gendered : [...tradition.masculine, ...tradition.feminine];
  const start = Math.floor(random(seed, "character-v1", id, "name") * pool.length);
  const families: string[] = [];
  let format: string = "personal";
  let ending: string | undefined;
  let parentPersonal: string | undefined;
  let note = tradition.note;
  if (given) {
    families.push(given);
    format = tradition.format === "family-personal" || tradition.format === "personal-two-families"
      ? tradition.format : "personal-family";
    if (format === "personal-two-families")
      families.push(inheritedFamilies?.[1] ?? pick(
        tradition.secondFamilyNames ?? tradition.familyNames, seed, id, "second-family-name",
      ));
  } else if (tradition.format === "personal-patronymic" && tradition.patronymic) {
    const forms = tradition.patronymic.forms;
    parentPersonal = naming?.parentPersonal;
    if (!parentPersonal && s.namingRevision && forms)
      parentPersonal = pick(tradition.masculine, seed, id, "parent-name");
    const parent = parentPersonal
      ? forms?.[parentPersonal] ?? parentPersonal
      : pick(
      tradition.patronymic.parents ?? tradition.masculine,
      seed,
      id,
      "parent-name",
    );
    const suffix = tradition.patronymic[sex === "female" ? "female" : "male"];
    ending = `${parent}${suffix}`;
    format = "personal-patronymic";
    if (parentPersonal && !forms?.[parentPersonal])
      note = [note, "This parent-derived display uses an uninflected name and suffix; the local grammatical form is not authored."].filter(Boolean).join(" ");
  } else {
    const surnamed = tradition.familyNamesFrom === undefined || s.year >= tradition.familyNamesFrom;
    const family = (s.namingRevision && !surnamed ? undefined : inheritedFamilies?.[0]) ??
      (surnamed && tradition.familyNames.length &&
      random(seed, "character-v1", id, "has-family-name") >= tradition.noFamilyName
        ? pick(tradition.familyNames, seed, id, "family-name") : undefined);
    if (family) {
      families.push(family);
      format = tradition.format;
      if (tradition.format === "personal-two-families")
        families.push(inheritedFamilies?.[1] ?? pick(
          tradition.secondFamilyNames ?? tradition.familyNames, seed, id, "second-family-name",
        ));
    } else if (tradition.byNames?.length) {
      ending = pick(tradition.byNames, seed, id, "byname");
      format = "personal-byname";
    }
  }
  const displayedFamilies = families.map((family) =>
    sex === "female" ? tradition.feminineFamilyNames?.[family] ?? family : family,
  );
  const assemble = (personal: string): GeneratedName => ({
    display: (tradition.format === "family-personal"
      ? [...displayedFamilies, personal, ending]
      : [personal, ...displayedFamilies, ending]).filter(Boolean).join(" "),
    personal, families, format, parentPersonal,
    tradition: tradition.id, region: drawn.region, note,
  });
  const first = assemble(pool[start]);
  for (let offset = 0; offset < pool.length; offset++) {
    const candidate = assemble(pool[(start + offset) % pool.length]);
    if (!naming?.avoid?.has(candidate.display)) return candidate;
  }
  return first;
}
export function characterName(
  s: WorldSetting,
  seed: string,
  id: string,
  context = resolveCharacterContext(s),
) {
  return characterNameParts(s, seed, id, context).display;
}

/*
 * Work marked unfree is only for those held in bondage. The reverse is not
 * true: enslaved and bound people did every kind of work there was, so the
 * marked rows bias the draw rather than bounding it -- treating them as the
 * whole of an unfree person's world left a sugar island with no craft, no
 * herding and no trade in it. What is closed to them is the work that
 * presumes standing of its own: holding an office, keeping a shop, being
 * retained in arms.
 */
const CLOSED_TO_UNFREE =
  /^(guild-master|headman|village-elder|tax-collector|toll-keeper|money-changer|shopkeeper|grocer|innkeeper|publican|retainer|clerk|bank-clerk|schoolteacher|printer|pharmacist|stationmaster|trader)$/;
const allowedBy = (standing: "free" | "unfree", l: Livelihood) =>
  standing === "unfree"
    ? l.standing === "unfree" || !CLOSED_TO_UNFREE.test(l.id)
    : l.standing !== "unfree";

export function characterLivelihood(
  s: WorldSetting,
  seed: string,
  id: string,
  requested?: string,
  context = resolveCharacterContext(s,communityForWork(s,seed,id,requested)),
  sex: Sex = "unspecified",
  standing: "free" | "unfree" = "free",
  age?: number,
  system = personalSystem(s,seed,id,context.community,requested),
  preferredRanks?: readonly Rank[],
) {
  const alias: Record<string, string> = {
    forager: "gatherer",
    weaver: "craftsperson",
    carpenter: "craftsperson",
    toolmaker: "craftsperson",
    merchant: "trader",
    shepherd: "herder",
    resident: "gatherer",
    wanderer: "traveler",
    visitor: "traveler",
  };
  // The exact work first, and only then the alias. These aliases were written
  // when eight kits covered everything, so they map a weaver to a generic
  // craftsperson; now that the tables name a weaver, asking for one and being
  // handed a craftsperson is a downgrade, not a substitution.
  const key = requested?.toLowerCase();
  const localRole = (l: Livelihood) => asOfficiant(l, s, seed, id, system);
  const apprentice = context.livelihoods.find((l) => l.id === "apprentice");
  const tradeFor = (label: string) => context.livelihoods.find((l) =>
    l.id !== "apprentice" && l.label.toLowerCase() === label.toLowerCase() &&
    allowedBy(standing, l) && sexOdds(l, sex) > 0
  );
  const resolveApprentice = (l: Livelihood) => {
    if (l.id !== "apprentice") return l;
    const trade = l.label.startsWith("Apprentice ")
      ? tradeFor(l.label.slice("Apprentice ".length))
      : undefined;
    return trade
      ? { ...l, activity: trade.activity, workplace: trade.workplace }
      : { ...l, label: "Apprentice" };
  };
  // The weaver chose this work for the person asked for; no draw overrides it,
  // and eminent work is found here though no settlement table carries it.
  const briefed = id === "player" && s.brief?.work;
  const asked = briefed ? context.livelihoods.find((l) => l.id === briefed) ?? livelihoodById(briefed) : undefined;
  const religious = key && (asked ? asked.fromBeliefs : !context.livelihoods.some(l => !l.fromBeliefs && l.label.toLowerCase() === key)) && context.livelihoods.find(l => l.fromBeliefs);
  if (religious && allowedBy(standing,religious)) {
    const office = officiantsFor(s,system).find(o => o.tier !== "household" && o.label.toLowerCase() === key);
    if (office) return {...religious,label:office.label};
  }
  if (asked) return resolveApprentice(localRole(asked) ?? asked);
  if (key && !context.livelihoods.some(l=>l.id===key || l.label.toLowerCase()===key)) {
    for (const l of context.livelihoods) {
      const title = l.labels?.find(t => t.label.toLowerCase()===key &&
        matchesCharacterScope(t.scope,s) && (!t.ecologies || !!s.environment?.ecology && t.ecologies.includes(s.environment.ecology)));
      if(title && allowedBy(standing,l))return {...l,label:title.label};
    }
  }
  if (key?.startsWith("apprentice ") && apprentice && allowedBy(standing, apprentice)) {
    const trade = tradeFor(requested!.slice("Apprentice ".length));
    if (trade)
      return resolveApprentice({ ...apprentice, label: requested! });
  }
  const named = key
    ? (context.livelihoods.find((l) => l.id === key) ??
      context.livelihoods.find((l) => l.label.toLowerCase() === key) ??
      context.livelihoods.find(
        (l) => localRole(l)?.label.toLowerCase() === key,
      ) ??
      (alias[key]
        ? context.livelihoods.find((l) => l.id === alias[key])
        : undefined) ??
      kin[key]?.map((k) => context.livelihoods.find((l) => l.id === k)).find(Boolean) ??
      nearest(key, context.livelihoods))
    : undefined;
  // A request still has to pass the filters a drawn role passes, and a
  // religious office still takes its title from what people here believe.
  if (named && allowedBy(standing, named)) {
    // Asking for a Potter by that name gets a Potter, not the local Kiln Worker.
    const resolved = !named.fromBeliefs && named.label.toLowerCase() === key ? named : localRole(named);
    if (resolved) return resolveApprentice(resolved);
  }
  // A few kinds of work were done overwhelmingly by one sex, and once opened
  // stay mostly theirs; the rest are open. "unspecified" is no constraint
  // rather than no match -- read as a constraint it excluded all 62 sex-marked
  // roles, which is every herding role there is, so no settlement could staff a pen.
  const open = context.livelihoods.flatMap((l) => {
    const odds = sexOdds(l, sex);
    return odds > 0 && (age === undefined || !l.ages || (age >= l.ages[0] && age < l.ages[1]))
      ? [odds < 1 ? { ...l, weight: (l.weight ?? 1) * odds } : l] : [];
  });
  /* Work marked unfree is only for those held in bondage. The reverse is not
   * true: enslaved and bound people did every kind of work there was, so the
   * marked rows bias the draw rather than bounding it -- treating them as the
   * whole of an unfree person's world left a sugar island with no craft, no
   * herding and no trade in it. Work that presumes standing of its own, and
   * the offices, are the exception. */
  const byStanding = (open.length ? open : context.livelihoods).flatMap((l) =>
    !allowedBy(standing, l)
      ? []
      : standing === "unfree" && l.standing === "unfree"
        ? [{ ...l, weight: (l.weight ?? 1) * 4 }]
        : [l],
  );
  // A society whose record does not name an officiant offers no religious
  // office at all, rather than a generic priest.
  // A grade names its trade ("Master Mason"), and takes that trade's odds.
  const marked = context.livelihoods.filter((l) => l.sex && sexOdds(l, sex) < 1);
  const withBeliefs = (byStanding.length ? byStanding : open).flatMap(
    (l) => {
      const resolved = asOfficiant(l, s, seed, id, system);
      const trade = resolved && resolved.label !== l.label && marked.find((m) => resolved.label.endsWith(` ${m.label}`));
      return !resolved ? [] : trade ? [{ ...resolved, weight: (resolved.weight ?? 1) * sexOdds(trade, sex) }] : [resolved];
    },
  );
  const basePool = withBeliefs.length ? withBeliefs : context.livelihoods;
  const ranked = preferredRanks?.length
    ? basePool.filter((l) => Boolean(l.rank && preferredRanks.includes(l.rank)))
    : [];
  const pool = ranked.length ? ranked : basePool;
  // Drawn by share, not evenly. Uniformly, twelve adults held ten different
  // trades: one of everything and two of nothing, and nobody growing food.
  const total = pool.reduce((n, l) => n + (l.weight ?? 1), 0);
  let roll = random(seed, "character-v1", id, "livelihood") * total;
  return resolveApprentice(pool.find((l) => (roll -= l.weight ?? 1) < 0) ?? pool[pool.length - 1]);
}
/** The grade this person holds their work at, by age: a junior broker, a
 * senior partner. A local name keeps only the grades written for it. */
export function graded(l: Livelihood, s: WorldSetting, seed: string, id: string, age: number): Livelihood {
  const ladder = jobGrades[l.id];
  if (!ladder) return l;
  const fits = ladder.filter((g) => (!g.ages || (age >= g.ages[0] && age < g.ages[1])) && (!g.scope || matchesCharacterScope(g.scope, s)));
  const own = fits.some((g) => g.scope?.bounds) ? fits.filter((g) => g.scope?.bounds || g.label === "%") : fits;
  const local = l.label !== (livelihoodById(l.id)?.label ?? l.label);
  const pool = own.filter((g) => g.label === "%" || !local || !g.label.includes("%"));
  const total = pool.reduce((n, g) => n + g.weight, 0);
  let roll = random(seed, "character-v1", id, "grade") * total;
  const g = pool.find((g) => (roll -= g.weight) < 0);
  return !g || g.label === "%" ? l : { ...l, label: g.label.replace("%", l.label), rank: g.rank ?? l.rank };
}
export function eligibleInventory(
  inventory: Inventory,
  context: CharacterContext,
): Inventory {
  return Object.fromEntries(
    Object.entries(inventory).filter(([key]) =>
      context.profile.allowedItems.includes(key as keyof Inventory) || callingItems.includes(key) || key==="coin" && context.capabilities.has("coinage"),
    ),
  );
}
export function characterAppearance(
  s: WorldSetting,
  seed: string,
  id: string,
  age = 34,
  context = resolveCharacterContext(s),
  sex: Sex = characterSex(seed, id),
  rank?: Rank,
): CharacterAppearance {
  const labouring = rank === "labouring" || rank === "destitute";
  const a = generateAppearance(`${seed}:character-v1:${id}`, 0, age, { sex });
  // Hard work and short commons thin a body; a full table widens it.
  if (rank && a.physique) {
    a.physique.mass = Math.max(
      0,
      Math.min(
        100,
        (a.physique.mass ?? 50) +
          {
            destitute: -25,
            labouring: -10,
            middling: 0,
            gentry: 10,
            elite: 18,
          }[rank],
      ),
    );
    Object.assign(
      a,
      bodyFromPhysique(
        a.physique,
        age,
        random(seed, "character-v1", id, "body-shape"),
      ),
    );
  }
  const kit = context.appearance;
  a.browConnection = generateBrowConnection(`${seed}:character-v1:${id}`, 0, sex, kit.joinedBrowRate);
  a.skin = pick(kit.skin, seed, id, "skin");
  if (kit.irises) {
    const iris = pick(kit.irises, seed, id, "iris");
    const value = (hex: string) => [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0) / 3;
    // Light eyes go with the lighter skins of a mixed kit.
    a.eyeColor = value(iris) > 80 && value(a.skin) < 150 ? "#3a2418" : iris;
  }
  // Kit weights are art direction, not measured population frequencies.
  if (a.face)
    a.face = {
      ...a.face,
      eyeShape: kit.eyeShapes ? pick(kit.eyeShapes, seed, id, "eye-shape") : a.face.eyeShape,
      nose: kit.noses ? pick(kit.noses, seed, id, "nose") : a.face.nose,
      eyelid: kit.eyelids
        ? pick(kit.eyelids, seed, id, "eyelid")
        : a.face.eyelid,
      epicanthus:
        kit.epicanthicFold === undefined
          ? a.face.epicanthus
          : random(seed, "character-v1", id, "epicanthus") <
            kit.epicanthicFold,
      hairTexture: kit.hairTextures
        ? pick(kit.hairTextures, seed, id, "hair-texture")
        : a.face.hairTexture,
      noseBridge: kit.noseBridges
        ? pick(kit.noseBridges, seed, id, "nose-bridge")
        : a.face.noseBridge,
      mouth: kit.mouths ? pick(kit.mouths, seed, id, "mouth") : a.face.mouth,
    };
  if (kit.heads) a.head = pick(kit.heads, seed, id, "head");
  // Ornaments and marks come from the kit, so they are regional rather than a
  // worldwide sprinkle. A kit that names none gets none.
  a.adornment = generateAdornment(
    `${seed}:character-v1:${id}`,
    0,
    age,
    sex,
    kit.adornment
      ? {
        ...kit.adornment,
        marks: kit.adornment.marks?.filter((mark) => mark === "none" || !mark.scope || matchesCharacterScope(mark.scope, s, context.community)),
        lips: kit.adornment.lips?.filter((lip) => lip === "none" || !lip.scope || matchesCharacterScope(lip.scope, s, context.community)),
      }
      : { ears: ["none", "none", "none", "stud"] },
  );
  // Re-roll the beard against the kit's density, not against the base roll:
  // filtering the base result would compound the two and leave almost every
  // man clean-shaven. The sex and age gate is the same one the base applies.
  if (a.physique?.sex === "male" && age >= 16)
    a.beard = pickBeard(
      random(seed, "character-v1", id, "beard"),
      kit.facialHair,
    );
  a.hairColor =
    age >= 60 && random(seed, "character-v1", id, "grey") < 0.5
      ? "#aaa699"
      : pick(kit.hairColors, seed, id, "hair-color");
  a.hair = pickHair(
    random(seed, "character-v1", id, "hair"),
    random(seed, "character-v1", id, "balding"),
    sex,
    age,
    kit.hairStyles,
    { scale: kit.hairScale, labouring },
  );
  const garment = pick(kit.garments, seed, id, "garment");
  // Generic ornaments and headwear must not leak out of the unrestricted art lab.
  a.wearing = {
    ...a.wearing,
    garment,
    sleeves:
      garment === "wrap" ? "none" : garment === "coat" ? "long" : "short",
    hem: "plain",
    shoulderCloth: false,
    cloak: false,
    headwear: "none",
    necklace: false,
    earrings: false,
  };
  return a;
}
export function generateCharacter(
  s: WorldSetting,
  seed: string,
  id: string,
  age = 34,
  requestedRole?: string,
  explicitName?: string,
  inheritedFamilies?: readonly string[],
  sex: Sex = characterSex(seed, id),
  inheritedTradition?: string,
  familyNaming?: FamilyNaming,
  localContext?: CharacterContext,
  /** Set on the one retry below, so two one-sex trades cannot hand a person back and forth. */
  sexSettled = false,
) {
  const fixedSex = id === "player" && (s.brief?.sex ?? s.character?.sex);
  if (fixedSex) sex = fixedSex;
  // Where a plural population is authored, each person draws their own
  // community, so the appearance palette and the naming kit stay in step.
  const community = familyNaming?.community ?? (id === "player" ? communityForWork(s,seed,id,requestedRole) : localContext?.community ?? characterCommunity(s,seed,id));
  const context = localContext?.community === community ? localContext : resolveCharacterContext(s,community);
  const system = personalSystem(s,seed,id,community,requestedRole,familyNaming?.belief);
  const standing = characterStanding(s, seed, id, community);
  const naming = characterNameParts(
    s,
    seed,
    id,
    context,
    inheritedFamilies,
    sex,
    inheritedTradition,
    familyNaming,
  );
  const drawn = characterLivelihood(
    s,
    seed,
    id,
    requestedRole,
    context,
    sex,
    standing,
    age,
    system,
  );
  // Asking for work done by one sex asks for someone of it.
  if (requestedRole && !sexSettled && drawn.sex && drawn.sex !== sex && !fixedSex &&
    random(seed, "character-v1", id, "work-sex") >= (drawn.sexShare ?? 0))
    return generateCharacter(s, seed, id, age, requestedRole, explicitName, inheritedFamilies, drawn.sex, inheritedTradition, familyNaming, localContext, true);
  const livelihood = graded(drawn, s, seed, id, age);
  const recognized =
    !requestedRole ||
    drawn.label.toLowerCase() === requestedRole.toLowerCase() ||
    drawn.id === requestedRole.toLowerCase() ||
    requestedRole.toLowerCase().startsWith("apprentice ") ||
    context.livelihoods.some(
      (l) =>
        l.label.toLowerCase() === requestedRole.toLowerCase() ||
        asOfficiant(l, s, seed, id, system)?.label.toLowerCase() ===
          requestedRole.toLowerCase(),
    ) ||
    [
      "forager",
      "weaver",
      "carpenter",
      "toolmaker",
      "merchant",
      "shepherd",
      "resident",
      "wanderer",
      "visitor",
      "household member",
    ].includes(requestedRole.toLowerCase());
  // A briefed player keeps the title asked for: dressed as a religious
  // specialist, a sadhu is still a sadhu, not the local temple priest.
  const role = recognized && !(id === "player" && s.brief?.work && requestedRole) ? livelihood.label : requestedRole!;
  const appearance = characterAppearance(
    s,
    seed,
    id,
    age,
    context,
    sex,
    livelihood.rank,
  );
  const wearer = {
    // Every start's player has the same id, so the seed is what varies their clothes.
    id: id === "player" ? seed : id, age, sex, livelihood: livelihood.id, rank: livelihood.rank, roles: rolesFrom(requestedRole, role), community, standing,
  };
  appearance.wearing = wardrobeFor(wearer, { year: s.year, setting: s }, appearance.wearing);
  if (age < 6) appearance.wearing.headwear = "none";
  Object.assign(appearance, groomed(appearance));
  const cloth = clothFor(
    wearer,
    { year: s.year, setting: s },
    undefined,
    appearance.wearing.color,
  );
  appearance.wearing = { ...appearance.wearing, material: cloth.material, quality: cloth.quality };
  // Ornament follows the cloth. Someone in a worn shift wearing gold was the
  // one thing that made the whole ornament pass read as decoration.
  if (appearance.adornment)
    appearance.adornment = {
      ...appearance.adornment,
      metal: metalForMeans(
        context.appearance.adornment?.metals,
        appearance.adornment.metal ?? "gold",
        cloth.quality,
        seed,
        id,
      ),
    };
  // A visitor holds what the role they came as brings (a geisha's fan), never the
  // tools of the trade they were drawn with: no doctor's bag on a tourist.
  const accessory = accessoryFor(recognized ? wearer : { ...wearer, livelihood: "visitor" },
    { year: s.year, setting: s }, appearance.wearing.garment);
  const inventory: Inventory = eligibleInventory(livelihood.inventory, context);
  if (industrialized(s) && livelihood.tier !== "village" && livelihood.tier !== "prehistoric") {
    const lunch = foraged.some((item) => item !== "wood" && inventory[item as keyof Inventory]);
    for (const item of foraged) delete inventory[item as keyof Inventory];
    if (lunch) inventory.bread = 1;
  }
  // The old mining kit used obsidian as a stand-in for every mineral.
  if (s.worksiteRevision && livelihood.activity === "Working underground") delete inventory.obsidian;
  const hunter = livelihood.activity === "Looking for game";
  if (hunter) {
    Object.assign(inventory, huntKit(huntWeapon(s, random(seed, id, "weapon")), s.year));
    if (keepsTraps(s, random(seed, id, "traps"), livelihood.label)) inventory.snare = 3;
    // Dogs went hunting nearly everywhere there were dogs.
    if (faunaAt(s).some((f) => f.id === "dog") && random(seed, id, "hound") < 0.5) inventory.hound = 1;
  }
  else if (/hunter|archer|bowman/i.test(livelihood.label)) Object.assign(inventory, { bow: 1, arrow: 12 });
  // Steppe herders rode armed with the bow against wolves and raiders.
  else if (/herd/i.test(livelihood.label) && sex !== "female" && s.culture === "inner-eurasian" && s.year >= -1000 && s.year < 1850) Object.assign(inventory, { bow: 1, arrow: 12 });
  else if (/shepherd|herd|slinger/i.test(livelihood.label)) Object.assign(inventory, { sling: 1, pebble: 8 });
  Object.assign(inventory, carriedBy(s, seed, id, {
    age, sex, livelihood, role, visiting: !recognized, community, belief: system.id, capabilities: context.capabilities, have: inventory,
  }));
  if (accessory) inventory[accessory] = 1;
  if (accessory === "bow") inventory.arrow = Math.max(inventory.arrow ?? 0, 12);
  if (random(seed, id, "hawk") < hawkingChance(s, hunter, livelihood.rank === "elite")) inventory.hawk = 1;
  return {
    ...(accessory && { heldItem: accessory }),
    name: explicitName || naming.display,
    role,
    inventory,
    appearance,
    worn: wornFromWearing(appearance.wearing, cloth, fibresFor(wearer, { year: s.year, setting: s }), appearance.adornment),
    origin: {
      revision: 1 as const,
      profile: context.profile.id,
      community: context.community,
      belief: system.id,
      nameKit: context.names?.id,
      nameTradition: "tradition" in naming ? naming.tradition : undefined,
      nameRegion: "region" in naming ? naming.region : undefined,
      sex,
      standing,
      nameFormat:
        explicitName && explicitName !== naming.display
          ? "custom"
          : naming.format,
      nameFamilies:
        explicitName && explicitName !== naming.display ? [] : naming.families,
      namePersonal: explicitName && explicitName !== naming.display ? undefined : naming.personal,
      nameParentPersonal: explicitName && explicitName !== naming.display ? undefined : naming.parentPersonal,
      livelihood: livelihood.id,
      roleLabel: livelihood.label,
      specialty: livelihood.id === "apprentice" && livelihood.label.startsWith("Apprentice ")
        ? context.livelihoods.find((l) => l.label.toLowerCase() === livelihood.label.slice("Apprentice ".length).toLowerCase())?.id
        : undefined,
      notes: [
        ...context.notes,
        ...("note" in naming && naming.note ? [naming.note] : []),
        ...(!recognized
          ? [
              `${role} is a requested scenario label; specialized mechanics are not implemented. Supplies use the ${livelihood.label.toLowerCase()} kit.`,
            ]
          : []),
        "Generated individual. Palette frequencies and inventory quantities are authored gameplay choices.",
      ],
    },
  };
}
