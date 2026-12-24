import { occasions as allOccasions, festivals as allFestivals } from "../content/days";
import type { Festival, Occasion, PlaceWant, Trigger } from "../content/days/types";
import type { WorldSetting } from "../content/geography/types";
import { matchesCharacterScope } from "../content/characters/resolve";
import { beliefOf, beliefsForActor, type PersonalBelief } from "../content/beliefs";
import type { PersonalAim } from "../content/goals/types";
import { sexOf } from "./brief";
import { outlookOf } from "./outlook";
import { random } from "./random";
import { standingOf } from "./standing";
import { statsOf } from "./stats";
import type { Actor, Household, SocialRelation, Stats } from "./types";
import type { StationActivity } from "./itinerary";
import type { HouseholdCondition } from "./household";

const DAY = 86400;
/** Four seasons of 28 days: the game's year. */
const YEAR_DAYS = 112;
/** Northern day of the year each astronomical season begins. */
const SEASON_START = { spring: 79, summer: 172, autumn: 265, winter: 355 };
const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
const FALLBACK = 1 / 4;
const AIM_TILT = 2.5;

/** Which stretch of the solar year a game day stands for. Each game day is
 * about three and a quarter real ones. */
export function calendarOf(setting: WorldSetting, clock: number) {
  const day = Math.floor(clock / DAY);
  const first = Math.max(0, SEASONS.indexOf(setting.season as (typeof SEASONS)[number]));
  const season = SEASONS[(first + Math.floor(day / 28)) % 4];
  const span = 365.25 / YEAR_DAYS;
  // The season ids are already flipped in the south; dates are not.
  const from = setting.date ? (setting.date.month - 1) * 30.44 + setting.date.day + day * span : SEASON_START[season] + (day % 28) * span + (setting.lat < 0 ? 182.6 : 0);
  return { day, season, from: ((from - 1) % 365.25) + 1, span };
}
function covers(cal: ReturnType<typeof calendarOf>, dayOfYear: number) {
  const d = (dayOfYear - cal.from + 365.25) % 365.25;
  return d < cal.span;
}
// Game day 0 is a Wednesday: seven-day content puts Sunday on 4.
const inCycle = (day: number, every: number, on: number) =>
  ((day % every) + every) % every === on;

const festivalDays = new WeakMap<WorldSetting, { day: number; festival?: Festival }>();

/**
 * The day the whole settlement keeps, if today is one. The arrival day never
 * rests: the player is told the morning's work is beginning.
 */
export function festivalOf(setting: WorldSetting | undefined, clock: number): Festival | undefined {
  if (!setting) return undefined;
  const cached = festivalDays.get(setting);
  if (cached?.day === Math.floor(clock / DAY)) return cached.festival;
  const cal = calendarOf(setting, clock);
  const found = allFestivals.find(
    (f) =>
      matchesCharacterScope(f.scope, setting, "*") &&
      ("dayOfYear" in f.date ? covers(cal, f.date.dayOfYear) : inCycle(cal.day, f.date.every, f.date.on)),
  );
  const festival = found && { ...found, rest: found.rest && found.evidence === "documented" && cal.day > 0 };
  festivalDays.set(setting, { day: cal.day, festival });
  return festival;
}

/** Whether today is the town's market day, where its market keeps a cycle;
 * undefined where it does not, and trades every day alike. */
export function marketDay(setting: WorldSetting | undefined, clock: number): boolean | undefined {
  if (!setting) return undefined;
  const day = Math.floor(clock / DAY);
  const cycles = allOccasions.flatMap((o) =>
    o.place === "market" && /market|pasar|souk|haat|saturday in town/i.test(o.label) && matchesCharacterScope(o.scope, setting, "*")
      ? o.when.flatMap((t) => (t.type === "cycle" ? [t] : []))
      : [],
  );
  return cycles.length ? cycles.some((c) => inCycle(day, c.every, c.on)) : undefined;
}

/** What the picker knows about a person, independent of the day. */
export type Person = {
  actor: Actor;
  household?: Household;
  kin: { actor: Actor; kind: SocialRelation["kind"] }[];
  aim?: PersonalAim;
  /** Livelihood words, for the craft power and the work triggers. */
  work: string;
  /** What is going on today in a household, by id. */
  conditions?: (householdId: string) => HouseholdCondition | undefined;
};
type Facts = {
  stats: Stats;
  belief: PersonalBelief;
  tags: Set<string>;
  rank?: string;
  craftPower?: string;
};
const servesAim = (o: Occasion, subject: string | undefined, p: Person) =>
  !!p.aim && !!(o.serves?.includes(p.aim.id) || o.serves?.includes(p.aim.family ?? "")) &&
  (!subject || !p.aim.subjects.length || p.aim.subjects.includes(subject));
const facts = new WeakMap<Actor, Facts>();

/** Work words to the domain words of a power who would care about it. */
const CRAFTS: [RegExp, RegExp][] = [
  [/smith|metal|armou?r|bronze|forge|cutler|found|cast/i, /forg|metal|smith|craft/i],
  [/bak|mill|bread|oven|cook/i, /bread|grain|hearth|oven/i],
  [/farm|plough|field|crop|rice|vine|garden|cultivat|peasant/i, /harvest|crop|grain|field|agricult|plough/i],
  [/herd|shep|goat|cattle|horse|flock|swine|drover/i, /herd|flock|cattle|horse|livestock|pastur/i],
  [/fish|boat|sail|net|ferry/i, /sea|river|fish|voyag|sailor/i],
  [/trad|merchant|sell|shop|pedlar|market|carri|carter/i, /trade|merchant|commerce|profit|market|travel/i],
  [/weav|spin|tailor|cloth|dye|seam/i, /weav|spin|cloth/i],
  [/pott|clay|kiln/i, /potter|clay|craft/i],
  [/hunt|trap|fowl/i, /hunt|game|wild animal/i],
  [/heal|physic|midwi|doctor|barber/i, /heal|medicine|birth|health/i],
  [/scribe|clerk|teach|school|priest/i, /writ|wisdom|learn|scribe/i],
];

function factsOf(seed: string, setting: WorldSetting, p: Person): Facts {
  let f = facts.get(p.actor);
  if (f) return f;
  const belief = beliefOf(seed, p.actor, beliefsForActor(setting,p.actor));
  const domain = CRAFTS.find(([work]) => work.test(p.work))?.[1];
  f = {
    stats: statsOf(seed, p.actor),
    belief,
    tags: outlookOf(seed, p.actor, setting).tags,
    rank: standingOf(seed, p.actor)?.rank,
    craftPower: domain && belief.system.powers.find((power) => domain.test(power.domain))?.name,
  };
  facts.set(p.actor, f);
  return f;
}

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};
const first = (a: Actor) => a.name.split(" ")[0];

/** One of the day's own doings, bound to this person. */
export type AgendaItem = {
  id: string;
  text: string;
  part: Occasion["part"];
  place: PlaceWant;
  activity: StationActivity;
  participate?: Occasion["participate"];
  minutes: number;
  carry?: Occasion["carry"];
  rest?: true;
  evidence: Occasion["evidence"];
  note?: string;
  sources: readonly string[];
  /** The kin the occasion concerns, where it names one. */
  subject?: string;
  /** Why today, one line per reason, for the task panel. */
  why: string[];
};

/** Every trigger checked, and the words each one binds. Undefined if any fails. */
function bind(
  o: Occasion,
  seed: string,
  setting: WorldSetting,
  p: Person,
  f: Facts,
  cal: ReturnType<typeof calendarOf>,
) {
  const vars: Record<string, string> = {};
  let subject: string | undefined;
  const history = p.household?.history ?? [];
  const ok = (t: Trigger): boolean => {
    switch (t.type) {
      case "anniversary": {
        if (t.kind === "born-self") {
          const age = p.actor.age;
          if (!age || !covers(cal, 1 + random(seed, "birthday", p.actor.id) * 365)) return false;
          vars.nth = ordinal(age);
          return true;
        }
        // The history is told from the householder's side: "your wife".
        if (p.household?.members[0] !== p.actor.id) return false;
        const i = history.findIndex(
          (e, n) =>
            e.kind === t.kind &&
            (!t.as || t.as.includes(e.as ?? "")) &&
            setting.year - e.year >= 1 &&
            covers(cal, 1 + random(seed, "anniversary", p.household!.id, n) * 365),
        );
        if (i < 0) return false;
        const e = history[i];
        vars.years = String(setting.year - e.year);
        vars.nth = ordinal(setting.year - e.year);
        if (e.as) vars.dead = e.as;
        return t.kind !== "died" || !!e.as;
      }
      case "observance":
        return t.levels.includes(f.belief.observance);
      case "craft-power":
        if (!f.craftPower) return false;
        vars.craftPower = f.craftPower;
        return true;
      case "patron":
        if (!f.belief.patron) return false;
        vars.patron = f.belief.patron.name;
        return true;
      case "trait":
        return (t.above === undefined || f.stats[t.key] > t.above) &&
          (t.below === undefined || f.stats[t.key] < t.below);
      case "tag":
        return t.any.some((tag) => f.tags.has(tag));
      case "kin": {
        const found = p.kin.filter(
          (k) =>
            k.kind === t.kind &&
            (t.minAge === undefined || (k.actor.age ?? 0) >= t.minAge) &&
            (t.maxAge === undefined || (k.actor.age ?? 99) <= t.maxAge),
        );
        if (!found.length) return false;
        const k = found[Math.floor(random(seed, "agenda-kin", cal.day, p.actor.id, o.id) * found.length)];
        vars[t.kind] = first(k.actor);
        if (k.actor.age !== undefined) vars.age = String(k.actor.age);
        subject = k.actor.id;
        return true;
      }
      case "seek-match": {
        const plan = p.household?.familyPlans?.find((x) => x.kind === "seek-match");
        const child = plan && p.kin.find((k) => k.actor.id === plan.subject);
        if (!child) return false;
        vars.child = first(child.actor);
        subject = child.actor.id;
        return true;
      }
      case "household": {
        const own = p.actor.householdId;
        if (t.of === "own") {
          const c = own ? p.conditions?.(own) : undefined;
          if (t.is === "mourning" || t.is === "burying") return !!(t.is === "burying" ? c?.burying : c?.mourning) && !!(vars.dead = c!.mourning!);
          if (t.is === "sentenced") return c?.sentenced?.who === p.actor.id && !!(vars.sentence = c.sentenced.how);
          if (t.is === "short") {
            // One of the house goes, not all of it.
            if (!c?.short?.seller || p.household?.members.find((id) => !c.sick?.includes(id)) !== p.actor.id) return false;
            vars.good = c.short.good;
            subject = c.short.seller;
            return true;
          }
          if (t.is === "old") return false;
          const sick = c?.sick?.find((id) => id !== p.actor.id);
          const who = !c?.sick?.includes(p.actor.id) && p.kin.find((k) => k.actor.id === sick)?.actor;
          if (!who) return false;
          vars.sick = first(who);
          subject = who.id;
          return true;
        }
        const shuns = own ? p.conditions?.(own)?.shuns : undefined;
        for (const k of p.kin) {
          const theirs = k.actor.householdId;
          const c = theirs && theirs !== own && !shuns?.includes(theirs) ? p.conditions?.(theirs) : undefined;
          if (t.is === "sentenced") return false;
          if (t.is === "burying" ? c?.burying : t.is === "mourning" && c?.mourning) vars.dead = c!.mourning!;
          else if (t.is === "sick" && c?.sick?.includes(k.actor.id)) vars.sick = first(k.actor);
          else if (t.is === "old" && c?.old?.includes(k.actor.id)) vars.old = first(k.actor);
          else continue;
          subject = k.actor.id;
          return true;
        }
        return false;
      }
      case "fortune": {
        const v = p.household?.fortune ?? 0.5;
        return (t.above === undefined || v > t.above) && (t.below === undefined || v < t.below);
      }
      case "rank":
        return !!f.rank && t.any.includes(f.rank as never);
      case "season":
        return t.any.includes(cal.season);
      case "work":
        return t.match.test(p.work);
      case "chance":
        return random(seed, "agenda-chance", cal.day, p.actor.id, o.id) < t.p;
      case "cycle":
        return inCycle(cal.day, t.every, t.on);
      case "date":
        return covers(cal, t.dayOfYear);
      case "sex":
        return sexOf(p.actor) === t.is;
      case "adult":
        return (p.actor.age ?? 30) >= 16;
    }
  };
  if (!o.when.every(ok)) return undefined;
  const text = o.text.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
  if (/\{\w+\}/.test(text)) return undefined;
  return { text, subject, why: o.when.flatMap((t) => reason(t, vars, f, p)) };
}

const OBSERVANCE = {
  devout: "You are devout.",
  regular: "You keep the observances.",
  occasional: "You keep the observances now and then.",
  indifferent: "You are not much given to observance.",
};
/** The trait words `dispositionOf` uses, so the panel and the profile agree. */
const TRAIT: Record<string, [low: string, high: string]> = {
  openness: ["set in your ways", "curious"],
  conscientiousness: ["easygoing", "diligent"],
  extraversion: ["reserved", "sociable"],
  agreeableness: ["blunt", "kind"],
  neuroticism: ["unflappable", "anxious"],
};
const KIN: Record<string, string> = {
  partner: "your partner",
  child: "your child",
  parent: "your parent",
  friend: "a friend of yours",
  master: "your master",
  apprentice: "your apprentice",
  servant: "your servant",
  "parent-in-law": "your parent-in-law",
  "child-in-law": "your child's spouse",
  "ritual-kin": "kin to you by ceremony",
  "co-resident": "one of your household",
};
/** Why a trigger held, in a line the task panel can show. */
function reason(t: Trigger, vars: Record<string, string>, f: Facts, p: Person): string[] {
  switch (t.type) {
    case "anniversary":
      return t.kind === "born-self"
        ? [`It is your birthday: you are ${p.actor.age}.`]
        : t.kind === "wed"
          ? [`You were married ${vars.years} years ago, about this time of year.`]
          : [`Your ${vars.dead} died ${vars.years} years ago, about this time of year.`];
    case "observance":
      return [OBSERVANCE[f.belief.observance]];
    case "craft-power":
      return [`${vars.craftPower} is the power who looks after your kind of work.`];
    case "patron":
      return [`${vars.patron} is the power you turn to most.`];
    case "trait":
      return [`You are ${TRAIT[t.key]?.[t.above !== undefined ? 1 : 0] ?? "like that"} by nature.`];
    case "kin":
      return [`${vars[t.kind]} is ${KIN[t.kind]}${vars.age ? `, ${vars.age} years old` : ""}.`];
    case "seek-match":
      return [`Your household is looking for a match for ${vars.child}.`];
    case "household":
      return [t.is === "sentenced" ? "It is your sentence." : t.is === "burying" ? "The burial is today." : t.is === "mourning" ? "There has been a death." : t.is === "sick" ? `${vars.sick} is ill in bed.` : t.is === "old" ? `${vars.old} is too old to get about much.` : `The house has run out of ${vars.good}.`];
    case "fortune":
      return [t.below !== undefined ? "The household has little put by." : "The household is doing well."];
    case "rank":
      return [`You are of the ${f.rank} sort.`];
    case "season":
      return [`It is ${t.any.join(" or ")}.`];
    case "work":
      return ["It goes with your work."];
    case "cycle":
      return [t.every === 7 ? "It falls on this day of the week." : t.every === 9 ? "It falls on this day of the month." : `It comes round every ${t.every} days.`];
    case "date":
      return ["It falls on this day of the year."];
    default:
      return [];
  }
}

/**
 * The day's own doings for one person, beside their work: none, one or two,
 * picked from what is true of them today. Deterministic for a seed, person
 * and day, and derived rather than stored, like `outlookOf`.
 */
export function agendaOf(
  seed: string,
  setting: WorldSetting | undefined,
  clock: number,
  person: Person,
  /** False where the settlement has nowhere to do it. */
  can: (place: PlaceWant) => boolean = () => true,
): AgendaItem[] {
  if (!setting) return [];
  const cal = calendarOf(setting, clock);
  const f = factsOf(seed, setting, person);
  const community = person.actor.origin?.community ?? "*";
  const bound = allOccasions.flatMap((o) => {
    if (!matchesCharacterScope(o.scope, setting, community) || !can(o.place)) return [];
    const tradition = o.worship ?? (typeof o.place === "object" && "worship" in o.place && o.participate?.action !== "meal" ? o.place.worship : undefined);
    if (tradition && !f.belief.system.worship?.includes(tradition)) return [];
    const b = bind(o, seed, setting, person, f, cal);
    return b ? [{ o, ...b }] : [];
  });
  const named = bound.some((b) => !b.o.fallback);
  const scored = bound
    .map((b) => ({
      ...b,
      score:
        b.o.weight *
        (named && b.o.fallback ? FALLBACK : 1) *
        (servesAim(b.o, b.subject, person) ? AIM_TILT : 1) *
        (0.5 + random(seed, "agenda", cal.day, person.actor.id, b.o.id)),
    }))
    .sort((a, b) => b.score - a.score || a.o.id.localeCompare(b.o.id));
  const roll = random(seed, "agenda-count", cal.day, person.actor.id);
  const want = roll < 0.15 ? 0 : roll < 0.7 ? 1 : 2;
  const picked: typeof scored = [];
  for (const s of scored) {
    if (picked.length >= want) break;
    // Two in one part of the day crowd each other; the second waits.
    if (picked.some((p) => p.o.part === s.o.part)) continue;
    picked.push(s);
  }
  // Anything dated to today, or pressing at home, outranks the count: nobody skips their own birthday.
  for (const s of scored)
    if (!picked.includes(s) && s.o.when.some((t) => t.type === "anniversary" || t.type === "date" || t.type === "household"))
      picked.push(s);
  // A day given over to a death has nothing else in it.
  const day = picked.some((s) => s.o.rest) ? picked.filter((s) => s.o.when.some((t) => t.type === "household")) : picked;
  return day.map(({ o, text, subject, why }) => ({
    id: o.id,
    text,
    part: o.part,
    place: o.place,
    activity: o.activity,
    ...(o.participate && {participate:o.participate}),
    minutes: o.minutes,
    carry: o.carry,
    ...(o.rest && { rest: o.rest }),
    evidence: o.evidence,
    note: o.note,
    sources: o.sources,
    subject,
    why: servesAim(o, subject, person) ? [...why, "It serves your life aim."] : why,
  }));
}

/** "Bring an offering to Mercury." as a station label: "Bringing an
 * offering to Mercury", in the third person unless it is the player's. */
export function asDoing(text: string, own: boolean) {
  const clause = text.split(/[:.;]/)[0].trim();
  const [verb, ...rest] = clause.split(" ");
  let body = [capital(gerund(verb.toLowerCase())), ...rest]
    .join(" ")
    // "Knap a point and haft it": the second verb of a pair goes too.
    .replace(/\b(and|then|or) ([a-z]+)\b/g, (m, joint: string, word: string) =>
      PAIRED.has(word) ? `${joint} ${gerund(word)}` : m,
    );
  if (!own)
    body = body
      .replace(/\byourself\b/g, "themselves")
      .replace(/\byours\b/g, "theirs")
      .replace(/\byour\b/g, "their")
      .replace(/\byou\b/g, "them");
  return body;
}
const capital = (w: string) => w[0].toUpperCase() + w.slice(1);
function gerund(v: string) {
  const irregular: Record<string, string> = { lie: "lying", die: "dying", see: "seeing", be: "being", tie: "tying" };
  return (
    irregular[v] ??
    (/^(sit|put|get|set|run|shop|stop|cut|hit|let|dig|beg|plan|trim|skip|chop|hug|wed|rub|mop|tap|wrap|drop|swim|spin|knit|plot|pin|tug|sip|dip|ship|slip|grip|stir|knap|nap|jog|bid|fit|sun|tip|pat|nod|bat|pen|fan)$/.test(v)
      ? v + v.at(-1) + "ing"
      : /[^e]e$/.test(v)
        ? v.slice(0, -1) + "ing"
        : v + "ing")
  );
}
/** Verbs that follow "and" in the second half of an instruction. A noun such
 * as "salt" in "bread and salt" must not be here. */
const PAIRED = new Set(
  "add ask bake beat bow bring burn buy call carry chant check clean climb collect cook count cover dance drink eat fast feast fetch fill give go haft hang hear help kneel knap leave light listen make offer paint pay place play post pour pray put read recite return say scatter send set share show sing sit sleep sprinkle stand stay sweep take talk tell tie visit wait walk wash watch weave wrap".split(" "),
);

/** A named client for the day's work at a bench or a stall, on most days. */
export function commissionFor(
  seed: string,
  day: number,
  self: Actor,
  actors: Actor[],
  good?: string,
) {
  if (random(seed, "commission", day) > 0.6) return undefined;
  const clients = actors.filter(
    (a) =>
      a.kind === "human" &&
      a.origin &&
      (a.age ?? 0) >= 18 &&
      a.householdId !== self.householdId,
  );
  if (!clients.length) return undefined;
  const client = first(clients[Math.floor(random(seed, "commission-client", day) * clients.length)]);
  return good
    ? `Finish the ${good} ${client} ordered.`
    : `Finish the order ${client} is waiting on.`;
}
