import { outlawLivelihoods } from "./outlaws";
import { endowmentFor } from "../economy/endowments";
import { inventedNameNote } from "./invented-name";
import { industrialized } from "../settlements/modernity";
import { random } from "../../core/random";
import { validateCharacterContent } from "./validate";
import type { WorldSetting } from "../geography/types";
import type {
  CharacterScope,
  CommunityProfile,
  AppearanceKit,
  NameKit,
  NameTradition,
  Livelihood,
  SocietyCapability,
  NameRegion,
} from "./context-types";
import { communityProfiles, appearanceKits } from "./profiles/communities";
import { labourRegimes, populations } from "./profiles/populations";
import { subsistenceMixes } from "./profiles/subsistence";
import { nameKits, richerNameKits } from "./name-kits";
import { nameTraditions } from "./profiles/traditions.generated";
import { nameRegions } from "./profiles/name-regions.generated";
import { parentNameForms } from "./profiles/anchor-names";
import { livelihoods, tieredLivelihoods } from "./livelihoods";
import { requirementMet } from "./requirements";
import { citySignatures } from "./signatures";
import { deskShare, isDeskJob } from "./city-work";
import { workplaceFor, type Workplace } from "./workplace";
import { religiousProfile } from "../settlements/religious";
import type { CharacterPhysique } from "../../core/character";
import {
  capabilityOverrides,
  capabilityWindows,
} from "./capabilities.generated";

validateCharacterContent();

export type CharacterContext = {
  community: string;
  profile: CommunityProfile;
  appearance: AppearanceKit;
  names?: NameKit;
  /** Weighted traditions drawn on where no hand-written kit is scoped. */
  traditions?: {
    region: string;
    options: readonly { tradition: NameTradition; weight: number }[];
  };
  capabilities: ReadonlySet<SocietyCapability>;
  livelihoods: readonly Livelihood[];
  notes: string[];
};

/** The plural society covering this place and date, if one is authored. */
export function populationFor(s: WorldSetting) {
  return populations
    .filter((p) => matchesCharacterScope(p.scope, s, "*"))
    .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))[0];
}
/**
 * Which community one person belongs to. Where a population is authored the
 * draw is per person, so a settlement holds the mix rather than one group.
 * An explicit scenario choice still decides the whole place.
 */
export function characterCommunity(
  s: WorldSetting,
  seed: string,
  id: string,
): string {
  if (id === "player" && s.character?.community) return s.character.community;
  if (s.characterCommunity) return s.characterCommunity;
  const population = populationFor(s);
  if (!population) return communityFor(s);
  const total = population.groups.reduce((n, g) => n + g.share, 0);
  let roll = random(seed, "character-v1", id, "community") * total;
  return (
    population.groups.find((g) => (roll -= g.share) < 0) ??
    population.groups[population.groups.length - 1]
  ).community;
}
/**
 * Whether this person is free, and if not on what terms. Bondage was ordinary
 * in most of the societies the game covers; a share of a community rather than
 * a property of one, so it is drawn per person like the community itself.
 */
export function characterStanding(
  s: WorldSetting,
  seed: string,
  id: string,
  community = characterCommunity(s, seed, id),
): "free" | "unfree" {
  if (id === "player" && s.character?.standing) return s.character.standing;
  const group = populationFor(s)?.groups.find((g) => g.community === community);
  const regime = labourRegimes
    .filter((r) => matchesCharacterScope(r.scope, s, "*"))
    .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))[0];
  const share = group?.unfree ?? regime?.unfree ?? 0;
  if (share <= 0) return "free";
  return random(seed, "character-v1", id, "standing") < share
    ? "unfree"
    : "free";
}
/** Explicit choices win. Defaults describe the selected scenario, not all inhabitants. */
export function communityFor(s: WorldSetting): string {
  if (s.characterCommunity) return s.characterCommunity;
  const text = s.character?.community ? "" : s.community.toLowerCase();
  if (/free black|african|enslaved/.test(text)) return "african-diaspora";
  if (/indigenous|aboriginal|powhatan|native american/.test(text))
    return "indigenous-local";
  if (/english|anglo|colonial/.test(text)) return "english-colonial";
  const virginia = s.lon >= -84 && s.lon <= -75 && s.lat >= 35 && s.lat <= 40;
  if (virginia && s.year >= 1607 && s.year < 1750 && s.culture === "european")
    return "english-colonial";
  if (virginia && s.year < 1607) return "indigenous-local";
  return "local";
}
export function matchesCharacterScope(
  scope: CharacterScope,
  s: WorldSetting,
  community = communityFor(s),
) {
  return (
    s.year >= scope.years[0] &&
    s.year < scope.years[1] &&
    (!scope.cultures || scope.cultures.includes(s.culture)) &&
    (!scope.places || scope.places.includes(s.placeId)) &&
    (!scope.communities || scope.communities.includes(community)) &&
    (!scope.bounds || inBox(scope.bounds, s.lon, s.lat)) &&
    !scope.except?.some((b) => inBox(b, s.lon, s.lat))
  );
}
const fallbackAppearance: AppearanceKit = {
  id: "unresearched",
  label: "Unresearched visual reconstruction",
  skin: ["#70472f", "#8c5d40", "#b78464", "#e4b994"],
  hairColors: ["#292823", "#493627"],
  hairStyles: ["cropped", "long", "curls"],
  garments: ["wrap"],
  sources: [],
};
const fallbackProfile: CommunityProfile = {
  id: "unresearched",
  label: "Unresearched community",
  priority: -1,
  scope: { years: [-1000000, 10001] },
  appearance: "unresearched",
  livelihoods: ["gatherer", "craftsperson", "traveler"],
  allowedItems: ["water", "fruit", "wood", "tool"],
  sources: [],
  note: "No researched community covers this place and date yet.",
};
/** What this society could do here, this year. Overrides beat the zone date. */
export function capabilitiesFor(s: WorldSetting): Set<SocietyCapability> {
  const boxes = capabilityOverrides
    .filter(
      (o) =>
        s.lon >= o.bounds[0] &&
        s.lon <= o.bounds[2] &&
        s.lat >= o.bounds[1] &&
        s.lat <= o.bounds[3] &&
        (!o.cultures || o.cultures.includes(s.culture)),
    )
    .sort(
      (a, b) =>
        (a.bounds[2] - a.bounds[0]) * (a.bounds[3] - a.bounds[1]) -
        (b.bounds[2] - b.bounds[0]) * (b.bounds[3] - b.bounds[1]),
    );
  const available = new Set<SocietyCapability>();
  for (const w of capabilityWindows) {
    if (w.culture !== s.culture) continue;
    const override = boxes.find(
      (o) => o.capabilities[w.capability] !== undefined,
    );
    const from = override?.capabilities[w.capability] ?? w.from;
    if (s.year >= from && s.year < w.to) available.add(w.capability);
  }
  return available;
}
const traditionsById = new Map(nameTraditions.map((t) => [t.id, t]));
/** Drops options whose own attested era excludes the year. */
const inEra = (
  options: readonly { tradition: string; weight: number }[],
  year: number,
) =>
  options.flatMap((o) => {
    const tradition = traditionsById.get(o.tradition);
    if (!tradition) return [];
    const [from, to] = tradition.era;
    return year >= from && year < to ? [{ tradition, weight: o.weight }] : [];
  });
const kitTradition = (kit: NameKit): NameTradition => ({
  ...kit,
  familyNames: kit.familyNames ?? [],
  noFamilyName: 0,
  format: kit.format ?? "personal",
  era: kit.scope.years,
});
/**
 * The smallest box containing the point wins; a tie falls to the earlier id.
 * regionAt sorts the same array for the map label, so the two must agree.
 */
export const regionsByArea = [...nameRegions].sort(
  (a, b) =>
    (a.bounds[2] - a.bounds[0]) * (a.bounds[3] - a.bounds[1]) -
      (b.bounds[2] - b.bounds[0]) * (b.bounds[3] - b.bounds[1]) ||
    a.id.localeCompare(b.id),
);
// A west edge east of the east edge crosses 180°.
function inBox(b: readonly number[], lon: number, lat: number) {
  return lat >= b[1] && lat <= b[3] && (b[0] <= b[2] ? lon >= b[0] && lon <= b[2] : lon >= b[0] || lon <= b[2]);
}
export const inRegion = (r: NameRegion, lon: number, lat: number) =>
  inBox(r.bounds, lon, lat) && !(r.except && inBox(r.except, lon, lat));
export function nameTraditionsFor(s: WorldSetting) {
  for (const region of regionsByArea) {
    if (!inRegion(region, s.lon, s.lat)) continue;
    // Region windows run wider than the traditions they offer, so a window is
    // not a date: drop options whose own attested era excludes this year, and
    // keep looking outward if that empties the window.
    for (const window of region.windows) {
      if (!(s.year >= window.years[0] && s.year < window.years[1])) continue;
      const options = inEra(window.options, s.year);
      if (options.length) return { region: region.id, options };
    }
  }
  return undefined;
}
/**
 * Which kind of settlement this work belongs to. This used to carry the dates
 * as well, which is why every year from 3000 BCE to 1600 CE produced the same
 * catalogue: only the industrial and modern tiers consulted the calendar at
 * all. Dates now live on the livelihood as `years`.
 */
/**
 * Once most work is waged, the pre-industrial village crafts are gone: a 1948
 * town does not hold a swineherd, a cottager and a vine dresser. Growing food
 * continues, so subsistence work keeps the plain village tier and the crafts
 * beside it close here.
 */
/* The countryside's own date for leaving the land, from the subsistence
 * mixes, rather than 1900 everywhere: that put Indian and Chinese villages of
 * 1907 among plumbers and electricians, with no potter or weaver left. */
const industrial = (
  s: WorldSetting,
  capabilities: ReadonlySet<SocietyCapability>,
) => !!subsistenceFor(s, capabilities)?.id.startsWith("subsistence.industrial");
function tierApplies(
  tier: NonNullable<Livelihood["tier"]>,
  s: WorldSetting,
  capabilities: ReadonlySet<SocietyCapability>,
) {
  const farming = capabilities.has("settled_agriculture");
  const urban =
    capabilities.has("urban_settlement") &&
    (s.settlement === "city" || s.settlement === "port");
  if (tier === "prehistoric") return !farming || s.settlement === "camp";
  if (tier === "village") return farming && s.settlement !== "camp";
  if (tier === "village-craft")
    // Mines and mills ran on these trades through the first industrial decades.
    return farming && s.settlement !== "camp" && !(industrial(s, capabilities) && s.year >= 1900);
  if (tier === "town") return urban;
  if (tier === "industrial") return urban && capabilities.has("wage_labor");
  // Bus drivers and electricians reached towns first; a village gets them
  // with its own industrial date, or from the 1950s at the latest.
  return capabilities.has("wage_labor") && (urban || s.year >= 1950 || industrial(s, capabilities));
}
const dedupe = (pool: readonly Livelihood[]) => [
  ...new Map(pool.map((l) => [l.id, l])).values(),
].map((l) => pool.find((x) => x.id === l.id)!);
/** How this place divides its work between the ways of getting food. */
const DEFAULT_SHARES = {
  farming: 0.35,
  herding: 0.1,
  fishing: 0.1,
  foraging: 0.12,
  other: 0.33,
};
const outlawIds = new Set(outlawLivelihoods.map((l) => l.id));
const FORAGER_SHARES = { farming: 0, herding: 0, fishing: 0.2, foraging: 0.65, other: 0.15 };
export function subsistenceFor(
  s: WorldSetting,
  capabilities: ReadonlySet<SocietyCapability> = capabilitiesFor(s),
) {
  return subsistenceMixes
    .filter(
      (m) =>
        matchesCharacterScope(m.scope, s, "*") &&
        !m.requires?.some((c) => !capabilities.has(c)),
    )
    .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))[0];
}
const SHARE_OF: Partial<Record<Workplace, keyof typeof DEFAULT_SHARES>> = {
  field: "farming",
  pasture: "herding",
  water: "fishing",
  wild: "foraging",
};
/**
 * Scale each livelihood's weight by its place's subsistence base, so a steppe
 * settlement comes out mostly herders and a rice district mostly cultivators
 * instead of both drawing the same village list in the same proportions.
 * Weights within a class keep their relative sizes.
 */
function weighted(
  pool: readonly Livelihood[],
  s: WorldSetting,
  capabilities: ReadonlySet<SocietyCapability>,
) {
  // Without farming and without a regional mix, a band: in the ethnographic
  // record (Kelly, The Lifeways of Hunter-Gatherers, 2013) nearly every adult
  // hunts, fishes or gathers, and toolmaking and healing are done on the side.
  let shares = subsistenceFor(s, capabilities)?.shares ??
    (capabilities.has("settled_agriculture") ? DEFAULT_SHARES : FORAGER_SHARES);
  // A regional mix describes the countryside. A town lives off the country
  // around it rather than off its own fields, so most of its work is not
  // food production however much farming the region does.
  if (s.settlement === "city" || s.settlement === "port") {
    // Without markets to feed it a city farmed for itself: Cahokia's
    // households grew their own maize, and Tenochtitlan worked its chinampas.
    const keep = capabilities.has("market_exchange") ? 0.15 : 0.6;
    const food = shares.farming + shares.herding + shares.fishing + shares.foraging;
    const scale = food > 0 ? (food * keep) / food : 0;
    shares = {
      farming: shares.farming * scale,
      herding: shares.herding * scale,
      fishing: shares.fishing * scale,
      foraging: shares.foraging * scale,
      other: shares.other + food * (1 - scale),
    };
  }
  const tradingPort=s.settlement==="port";
  const waterside=s.water!=="none" && (s.settlementPattern==="waterfront" || tradingPort);
  if (waterside) {
    const industrial=industrialized(s);
    const fishing=Math.max(shares.fishing, industrial ? tradingPort ? .018 : .055 :
      s.settlement==="village" || s.settlement==="camp" ? .28 : .09);
    const scale=(1-fishing)/(1-shares.fishing || 1);
    shares={fishing,farming:shares.farming*scale,herding:shares.herding*scale,foraging:shares.foraging*scale,other:shares.other*scale};
  }
  // Outlaws and dock gangs stand on the shore or the road but feed no one: counted as
  // food work they took over the share of a city that had no hunters or fishers.
  // Fuel and timber come from the woods too, but are not the foraging share.
  const classOf = (l: Livelihood) => l.id==="dockworker" || l.id==="dock-labourer" || outlawIds.has(l.id) ||
    ["Gathering fuel", "Cutting timber", "Burning charcoal", "Working timber"].includes(l.activity) ? "other" :
    SHARE_OF[l.workplace ?? workplaceFor(l.activity)] ?? "other";
  /* A village craft and a factory job are not equally likely in an
   * industrialising town: the older stratum thins as the newer one arrives,
   * and there are more old roles in the table than new ones, so without this
   * the nineteenth century still came out mostly medieval. */
  const modern = s.year >= 1900 && industrialized(s);
  const era = (l: Livelihood) =>
    modern && l.fromBeliefs ? .1 : modern && l.id === "sexton" ? .08 :
    l.tier === "village-craft" && tierApplies("industrial", s, capabilities)
      ? 0.25
      : l.tier === "prehistoric" && capabilities.has("settled_agriculture")
        ? 0.5
        : 1;
  // Keeping house is a share of the whole town, not of its trades, else it
  // shrank as the table of crafts grew. Lower where gathering is women's work
  // and once most women took paid work.
  const keepingHouse = !capabilities.has("settled_agriculture") ? .05 : s.year >= 1970 && industrialized(s) ? .08 : .28;
  const mass = new Map<string, number>();
  for (const l of pool) if (l.id !== "homemaker")
    mass.set(classOf(l), (mass.get(classOf(l)) ?? 0) + (l.weight ?? 1) * era(l));
  const signatures = citySignatures.filter((g) => matchesCharacterScope(g.scope, s, "*"));
  const byClass = pool.map((l) => {
    if (l.id === "homemaker") return { ...l, weight: keepingHouse * 100 };
    // Officiants are a share of the whole town too: a percent or two of
    // adults, not a slice of whatever few trades a small table offers.
    if (l.fromBeliefs) return { ...l, weight: 1.5 * era(l) * signatures.reduce((n, g) => n * (g.boost[l.id] ?? 1), 1) };
    const c = classOf(l);
    const total = mass.get(c) || 1;
    // In a foraging band nearly every grown man hunted: Lee's !Kung and the
    // Plains bands alike put about half the adults on game, not a few specialists.
    const band = l.id === "hunter" && (s.settlement === "camp" || !capabilities.has("settled_agriculture")) ? 1.6 : 1;
    // In a war the town fills with troops: quartered, garrisoned or passing through.
    const war = (l.id === "soldier" || l.id === "marauder") && requirementMet("war", s) ? (l.id === "marauder" ? 4 : 3) : 1;
    const waterfrontWork=waterside && (l.id==="dockworker" || l.id==="boatman" || l.id==="boatwright" || l.id==="shipwright")
      ? l.id==="dockworker" ? tradingPort ? 12 : 3 : 2 : 1;
    const boost = band * war * waterfrontWork * signatures.reduce((n, g) => n * (g.boost[l.id] ?? 1), 1);
    // Share of the settlement for this class, split by weight within it.
    return { ...l, weight: (shares[c] * (l.weight ?? 1) * era(l) * boost * 100) / total };
  });
  // Desk work takes its census share of an industrial town's paid work, whatever the table's length.
  const desks = industrialized(s) ? deskShare(s.year) * (s.settlement === "city" || s.settlement === "port" ? 1 : s.settlement === "village" ? 0.3 : 0) : 0;
  const paid = byClass.filter((l) => l.id !== "homemaker"), sum = (ls: Livelihood[]) => ls.reduce((n, l) => n + (l.weight ?? 0), 0);
  const all = sum(paid), atDesks = sum(paid.filter((l) => isDeskJob(l.id)));
  if (!desks || !atDesks || atDesks >= all) return byClass;
  return byClass.map((l) => (l.id === "homemaker" ? l : { ...l, weight: l.weight! * (isDeskJob(l.id) ? (desks * all) / atDesks : ((1 - desks) * all) / (all - atDesks)) }));
}
/** Everything about a livelihood that depends on where and when it is. */
function inScope(l: Livelihood, s: WorldSetting, localRequirements?: ReadonlySet<string>) {
  if (l.id === "sexton" && !/Christian|Catholic/i.test(religiousProfile(s)?.faith ?? "")) return false;
  if (l.id==="dockworker" && s.settlement!=="port" && s.settlement!=="city") return false;
  if (l.institution && !localRequirements?.has(l.institution)) return false;
  if (l.years && !(s.year >= l.years[0] && s.year < l.years[1])) return false;
  if (l.cultures && !l.cultures.includes(s.culture)) return false;
  if (
    l.bounds &&
    (s.lon < l.bounds[0] ||
      s.lon > l.bounds[2] ||
      s.lat < l.bounds[1] ||
      s.lat > l.bounds[3])
  )
    return false;
  // Work tied to a particular country is specialised, so no ecology recorded
  // means "not here" rather than "anywhere": otherwise a setting without the
  // data drew camel herders in Italy and reindeer herders on the steppe.
  const ecology = s.environment?.ecology;
  if (l.ecologies && (!ecology || !l.ecologies.includes(ecology))) return false;
  // The planner lays a railway and a factory quarter only in an industrialised
  // town, so the work there exists only where it does.
  if ((l.activity === "On the line" || l.activity === "At the machine") && !industrialized(s)) return false;
  if (l.activity === "Working the salt" && !endowmentFor({ ...s, ecology }).salt) return false;
  // A trade that needs a certain number of customers. Settlement form is the
  // only size the setting carries, so it stands in for a head count.
  if (l.requires?.some((r) => !localRequirements?.has(r) && !requirementMet(r, s))) return false;
  if (l.minPopulation) {
    const size =
      s.settlement === "city" || s.settlement === "port"
        ? 2000
        : s.settlement === "village"
          ? 200
          : 30;
    if (size < l.minPopulation) return false;
  }
  return true;
}
/**
 * The work in this context that happens at a given kind of place. The
 * settlement planner used to guess at ids -- it asked for "farmer" and matched
 * `role === "Farmer"` -- so a renamed trade silently left a field with nobody
 * to work it. Asking by workplace lets the planner find out there is nobody,
 * and not lay the field.
 */
export function workAt(
  context: CharacterContext,
  workplace: Workplace,
  sex: CharacterPhysique["sex"] = "unspecified",
) {
  return context.livelihoods.filter(
    (l) =>
      (l.workplace ?? workplaceFor(l.activity)) === workplace &&
      sexOdds(l, sex) > 0,
  );
}
/** How readily someone of this sex takes this work, against 1 for work open to both. */
export function sexOdds(l: Pick<Livelihood, "sex" | "sexShare">, sex: CharacterPhysique["sex"] | undefined) {
  if (!sex || sex === "unspecified" || !l.sex || l.sex === sex) return 1;
  const share = l.sexShare ?? 0;
  return share / (1 - share);
}
/** A person's own community's work with the town's trades it lacks: the town asks for its trades from those. */
export function townWorkContext(
  s: WorldSetting,
  community: string | undefined,
  localRequirements?: ReadonlySet<string>,
): CharacterContext {
  const own = resolveCharacterContext(s, community, localRequirements);
  if (!community) return own;
  const known = new Set(own.livelihoods.map((l) => l.id));
  const town = resolveCharacterContext(s, undefined, localRequirements).livelihoods.filter((l) => !known.has(l.id));
  return { ...own, livelihoods: [...own.livelihoods, ...town] };
}
export function characterProfile(s: WorldSetting, community = communityFor(s)) {
  const candidates = communityProfiles
    .filter((p) => matchesCharacterScope(p.scope, s, community))
    .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
  if (
    candidates.length > 1 &&
    candidates[0].priority === candidates[1].priority
  )
    throw Error(
      `Ambiguous character profiles: ${candidates[0].id}, ${candidates[1].id}`,
    );
  const profile = candidates[0] ?? fallbackProfile;
  const scopedNames = (s.namingRevision ? richerNameKits : nameKits).filter((p) =>
    matchesCharacterScope(p.scope, s, community),
  );
  // Narrower local / community kits supersede broad regional kits. Equal rank fails visibly.
  const rank = (p: NameKit) =>
    (p.scope.communities ? 4 : 0) +
    (p.scope.places ? 2 : 0) +
    (p.scope.bounds ? 1 : 0);
  scopedNames.sort((a, b) => rank(b) - rank(a) || a.id.localeCompare(b.id));
  if (scopedNames.length > 1 && rank(scopedNames[0]) === rank(scopedNames[1]))
    throw Error(
      `Ambiguous name kits: ${scopedNames[0].id}, ${scopedNames[1].id}`,
    );
  return { profile, community, names: scopedNames[0] };
}
export function resolveCharacterContext(
  s: WorldSetting,
  community = communityFor(s),
  localRequirements?: ReadonlySet<string>,
): CharacterContext {
  const { profile, names } = characterProfile(s, community);
  const appearance =
    appearanceKits.find((p) => p.id === profile.appearance) ??
    fallbackAppearance;
  // A hand-written kit is the most specific answer; a community's own
  // traditions beat the region's; the region table is the fallback.
  const profileTraditions = inEra(profile.nameTraditions ?? [], s.year);
  const selectedTraditions = names
    ? {
        region: names.id,
        options: [
          { tradition: kitTradition(names), weight: 1 },
          ...inEra(names.alongside ?? [], s.year),
        ],
      }
    : profileTraditions.length
      ? { region: profile.id, options: profileTraditions }
      : nameTraditionsFor(s);
  const traditions = s.namingRevision && selectedTraditions
    ? {
        ...selectedTraditions,
        options: selectedTraditions.options.map((o) => {
          const forms = parentNameForms[o.tradition.id === "names-icelandic-patronymic" ? "icelandic" : o.tradition.id];
          return forms && o.tradition.patronymic
            ? { ...o, tradition: { ...o.tradition, patronymic: { ...o.tradition.patronymic, forms } } }
            : o;
        }),
      }
    : selectedTraditions;
  const capabilities = capabilitiesFor(s);
  const needsMet = (needs: Livelihood["needs"]) =>
    (needs ?? []).every((need) =>
      need === "water"
        ? s.water !== "none" || !!localRequirements?.has("water")
        : need === "settled"
          ? s.settlement !== "camp"
          : s.settlement !== "camp" && profile.allowedItems.includes("grain"),
    );
  // The ported table carries no needs, so a common trade borrows the authored
  // entry of the same id: a fisher still wants water.
  const authoredNeeds = new Map(livelihoods.map((l) => [l.id, l.needs]));
  const eligible = livelihoods.filter(
    (l) => (profile.livelihoods.includes(l.id) || !!l.institution && !!localRequirements?.has(l.institution)) && needsMet(l.needs),
  );
  const supported = (l: Livelihood) =>
    !l.capabilities?.some((c) => !capabilities.has(c)) &&
    (!l.anyCapability?.length ||
      l.anyCapability.some((c) => capabilities.has(c))) &&
    !l.withoutCapability?.some((c) => capabilities.has(c));
  // Revision 2 adds the ordinary work on top of the eight playable kits, and
  // holds both to the same capability gate.
  const revised = s.characterRevision === 2;
  const playable = revised
    ? eligible.filter((l) => supported(l) && inScope(l, s, localRequirements))
    : eligible;
  const tiered = revised
    ? tieredLivelihoods.filter(
        (l) =>
          (!l.tier || tierApplies(l.tier, s, capabilities) || l.fromBeliefs && s.settlement !== "camp" && s.year >= 1900) &&
          (l.id !== "monastic" || !!s.monastic) &&
          supported(l) &&
          inScope(l, s, localRequirements) &&
          needsMet(l.needs ?? authoredNeeds.get(l.id)),
      )
    : [];
  return {
    community,
    profile,
    appearance,
    names,
    traditions,
    capabilities,
    // `farmer`, `hunter` and `fisher` exist in both tables, so an undeduped
    // pool drew them at double weight while the display looked up the other
    // object. The hand-written kit wins: it carries the `needs` gate.
    livelihoods: weighted(
      dedupe([
        ...(playable.length
          ? playable
          : livelihoods.filter((l) => l.id === "traveler")),
        ...tiered,
      ]).map((l) =>
        l.sex
          ? { ...l, sexShare: l.sexUntil !== undefined && s.year >= l.sexUntil
            ? (l.sexShare ?? 0.05) * Math.min(1, (s.year - l.sexUntil) / 30) : 0 }
          : l,
      ),
      s,
      capabilities,
    ),
    notes: [
      profile.note,
      appearance.note,
      ...(names ? [names.note] : traditions ? [] : [inventedNameNote]),
    ].filter((n): n is string => !!n),
  };
}
