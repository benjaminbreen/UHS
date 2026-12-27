import type { Actor, Favour, Household, WalkOff } from "../core/types";
import { healthReport, observedIllnesses, practitioner } from "../core/health";
import { orderKeeper } from "../content/history/order";
import { bareObject, publicRole, telling } from "../core/word";
import { amountIn } from "../content/economy/money";
import { goodName, sellerOf } from "../content/economy/products";
import { describeStats, statsOf } from "../core/stats";
import { skySeed, weatherAt } from "../core/weather";
import { seasonAt } from "../core/livelihood";
import { describeStanding, standingOf } from "../core/standing";
import { outlookOf } from "../core/outlook";
import { communityProfiles } from "../content/characters/profiles/communities";
import type { Runtime } from "../runtime/session";
import { wearSlots } from "../core/character";
import { parseCloth } from "../content/characters/wardrobe/cloth";
import type { Expression } from "../render/portraits/constructed";
import { faunaProfile } from "../content/fauna";
import { languageBrief } from "../content/history/languages";
import { random } from "../core/random";
import { distance } from "../core/types";
import { narratorProvider } from "./turn";
import { plotLine, plotTemplate } from "../core/plot";
import { STANCE_VOICE, stanceOf } from "../content/plots/stance";
import { evaluateHostileSpeech, isAuthorityRole } from "../core/prison";
import { voiceBrief } from "./voice";
import { AT_ODDS, regardBetween } from "../core/household";
import { partners } from "../core/kin";
import { talkOf } from "../content/history/tidings";
import { householdWays } from "../content/history/households";
import { residenceFor } from "../content/households/residence";
import { stapleOf } from "../content/agriculture";
import { religiousPractice } from "./prompt";
import { isVisitor } from "../world/v3/rail-travellers";
// Dialogue has no Gemini path; it follows the setting otherwise.
const dialogueProvider = () => (narratorProvider() === "haiku" ? "haiku" : "openai");

export type DialogueLine = { speaker: "npc" | "player"; text: string; original?: string; language?: string; action?: string; context?: string };
export type DialogueGift = {
  name: string;
  description: string;
  value: number;
  look: "rock" | "plant" | "food" | "wood" | "cloth" | "tool" | "vessel" | "creature";
};

const sexLabel = (actor: Actor) => {
  const sex = actor.origin?.sex ?? actor.appearance?.physique?.sex;
  return sex === "female" ? "Female" : sex === "male" ? "Male" : "Person";
};

/** How well turned out the player looks, by the quality of the body garment. */
const DRESS = [
  "in worn, poor clothes",
  "plainly dressed",
  "well dressed",
  "richly dressed",
  "dressed with a finery few here could afford",
];

/**
 * What the player looks like standing in front of someone: what they have on,
 * how good it is, and what is in their hand. People read this before they
 * hear a word, and a barefoot stranger holding an axe is not owed the same
 * answer as a well-dressed one holding a basket of figs.
 */
function playerPresence(runtime: Runtime) {
  const engine = runtime.engine;
  const p = engine.state.player;
  const worn = p.worn ?? {};
  const pieces = wearSlots
    .map((slot) => (worn[slot] ? engine.item(worn[slot]!)?.name : undefined))
    .filter(Boolean) as string[];
  const body = worn.body ? parseCloth(worn.body) : undefined;
  const quality = body?.cloth.quality ?? 0;
  // Shoes alone used to read as "in worn, poor clothes", so a naked stranger
  // got a shrug. No body garment is nakedness, whatever else is on.
  const dress = !pieces.length
    ? "stark naked"
    : !worn.body && !worn.over
      ? `naked but for ${pieces.slice(0, 5).join(", ")}, genitals and all on show`
      : `${DRESS[Math.max(0, Math.min(4, quality + 1))]}: ${pieces.slice(0, 5).join(", ")}`;
  const carried = p.held
    ? engine.state.objects.find((o) => o.id === p.held)
    : undefined;
  const item = p.heldItem ? engine.item(p.heldItem) : undefined;
  const held = carried?.name ?? item?.name;
  const hands = !held
    ? "Hands empty."
    : `Carrying ${held} in hand${item?.hand?.strike ? ", held as a weapon" : ""}.${carried?.owner ? ` ${engine.belongsTo(carried.owner).replace("your household's", "the player's own")}` : ""}`;
  const sex =
    p.appearance?.physique?.sex ?? p.origin?.sex ?? "unspecified";
  const who = sex === "female" ? "A woman" : sex === "male" ? "A man" : "A person";
  return `${who}${p.age ? ` of about ${p.age}` : ""}, ${dress}. ${hands}`;
}

/**
 * How much this person owes the player in the way of conversation. Read off
 * the game's own state rather than left to the model to guess, so a stranger
 * interrupting a day's work is not as forthcoming as a friend.
 */
/** How this person takes finding the player inside their home uninvited. The
 * model ignored raw trait scores here and answered like a shopkeeper. */
/** The plot's facts, for anyone cast in it, so the conversation after a confrontation is about it. */
function plotBrief(runtime: Runtime, actor: Actor) {
  const plot = runtime.engine.state.plot;
  const role = plot && !plot.ended && Object.keys(plot.cast).find((r) => plot.cast[r] === actor.id);
  if (!plot || !role || plotTemplate(plot)?.journal) return "";
  const line = (key: string) => plotLine(plot, key);
  const stance = stanceOf(statsOf(runtime.engine.state.manifest.seed, actor), actor.trust);
  return [
    `Events affecting you ("${plot.title}"; your part: ${role}): ${line("intro")}`,
    `Possible consequence if the obligation is not met: ${line("threat")} This has not happened merely because delivery is outstanding.`,
    `Your stake and feelings come from these events and your relationship with the player, not from being cast as ${role}. A friend, acquaintance and enemy need not make the same request in the same way.`,
    line(`cast-${role}`) && `About you: ${line(`cast-${role}`)}`,
    stance && `How you put it: ${STANCE_VOICE[stance]}`,
    "When you speak of these events, say outright what happened, why you hold the player to it, what you want and what you will do otherwise. No hints, no telling small details, nothing the player has to work out.",
    `Outstanding obligation: ${line("aim")}${plot.words.amount ? ` Amount: ${plot.words.amount}.` : ""}`,
    (plot.owed ?? 0) > 0 && plot.deadline - runtime.engine.state.clock <= 3600 ? "The deadline is within an hour or has passed; the outstanding obligation may now be urgent." : "The deadline is not imminent.",
    "Conversation priority: if the player is offering comfort, affection or company, answer that alone. Do not attach an obligation reminder. Mention the obligation again only for a practical question about it, a refusal or retraction, or an imminent deadline. Acknowledging agreement needs no repeated amount or deadline.",
    (plot.owed ?? 0) > 0 ? `Delivery is still outstanding; a spoken promise does not transfer goods or settle it. Use the conversation and remembered words to distinguish an unanswered request from an agreement already made. After agreement, let the subject rest unless the player retracts it, asks about it, or the deadline becomes urgent. If they ask to pay now, direct them to hand it over.` : "It has been paid.",
  ].filter(Boolean).join(" ");
}

function intrusionReaction(seed: string, actor: Actor, stats: ReturnType<typeof statsOf>) {
  if (actor.trust >= 3)
    return "They know and like you, so they are startled and puzzled more than afraid, but it is still strange and they say so.";
  if (stats.neuroticism >= 65)
    return stats.extraversion <= 35
      ? "They are frightened: a gasp or scream, backing away, freezing, or a thin \"Who are you? Get out!\""
      : "They are frightened and loud: they scream, shout for help or for family, or grab something to hold between you.";
  if (stats.agreeableness <= 35)
    return "They are furious: \"What the HELL are you doing in my house?\", cursing, ordering you out, maybe reaching for something heavy.";
  if (stats.agreeableness >= 65 && stats.neuroticism <= 35)
    return "They are taken aback but keep their manners: \"Oh... hello? This is my house. What are you doing in here?\"";
  const middling = [
    "They are alarmed and demand to know who you are and why you are inside.",
    "They jump, then stare: confused more than angry at first, and working out whether you are dangerous.",
    "They are indignant and want you out, but ask one sharp question first.",
    "They call out to someone else in the house before they say anything to you.",
  ];
  return middling[Math.floor(random(seed, "intrusion", actor.id) * middling.length)];
}

/** How hard a grudge shows, worse while it is fresh. */
function angerLevel(actor: Actor, clock: number) {
  const level = actor.trust < -10 ? 3 : actor.trust < -4 ? 2 : actor.trust < 0 ? 1 : 0;
  return fresh(actor, clock) ? Math.min(3, level + 1) : level;
}
const fresh = (actor: Actor, clock: number) => actor.wronged !== undefined && clock - actor.wronged < 3600;

function anger(actor: Actor, clock: number) {
  const level = angerLevel(actor, clock);
  if (!level) return "";
  const how = [
    "",
    "You are ANNOYED with the player. Curt and cold: short sentences, no pleasantries, no help offered.",
    fresh(actor, clock)
      ? "You are ANGRY with the player about a fresh wrong. Raise your voice, demand they make it right or get out. No small talk."
      : "You resent the player. You may be cold, suspicious or cutting without shouting. Let the present remark and your history with the player shape how the resentment shows.",
    "You are FURIOUS with the player. Shout, mostly in CAPITALS with exclamation marks: insults and curses of your time and place, threats, calls to kin or neighbours. Say your piece in one or two lines and walk off (leave): you will not discuss it.",
  ][level];
  return `${how}${fresh(actor, clock) ? " It happened within the hour and is still hot." : ""} People here did not soften their anger to be polite; do not make yourself reasonable or measured about a real wrong.`;
}

type Tie = "" | "household" | "neighbour" | "trade" | "village" | "quarter" | "work";
/** How two people of one place would know each other, kinship aside: the same
 * roof, near homes, trade between their households, a place small enough that
 * everyone is known, the same quarter, workplaces near each other. Empty for strangers. */
function tie(runtime: Runtime, a: Actor, b: Actor): Tie {
  const state = runtime.engine.state, setting = runtime.engine.world.pack.setting;
  if (a.id === b.id || a.kind !== "human" || b.kind !== "human" || a.dead || b.dead || isVisitor(a.id) || isVisitor(b.id)) return "";
  if (a.householdId && a.householdId === b.householdId) return "household";
  const households = state.households ?? [];
  const home = (x: Actor) => households.find((h) => h.members.includes(x.id)) ?? households.find((h) => h.id === x.householdId);
  const mine = home(a), theirs = home(b);
  if (mine && theirs) {
    if (mine === theirs) return "household";
    if (distance(mine.home, theirs.home) < 25) return "neighbour";
    if (mine.buys?.some((buy) => buy.from === theirs.id) || theirs.buys?.some((buy) => buy.from === mine.id)) return "trade";
    if (setting && ["village", "farm", "camp"].includes(setting.settlement)) return "village";
    if (a.origin?.community && a.origin.community === b.origin?.community) return "quarter";
  }
  return (a.age ?? 30) >= 13 && (b.age ?? 30) >= 13 && a.work && b.work && a.work.space === b.work.space && distance(a.work, b.work) < 8 ? "work" : "";
}

/** How this person would plausibly know the player, from where they both
 * live and who their households deal with. Empty for a stranger. */
function acquaintance(runtime: Runtime, actor: Actor) {
  const state = runtime.engine.state, p = state.player;
  const travel = runtime.timeTravel;
  if (travel && travel.currentYear !== travel.origin.world.pack.setting?.year) return "";
  const kin = partners(actor, p) ? "partner" : actor.relations?.find(r => r.other === p.id)?.kind;
  const distrust = actor.trust < 0 ? `You ${actor.trust < -4 ? "are hostile toward" : "distrust"} them. Past familiarity does not erase this ill feeling.` : "";
  const beloved = state.bonds?.find(b => b.kind === "beloved" && b.with === actor.id && b.mutual);
  if (beloved && kin !== "partner")
    return `You and the player have feelings for each other but are not married to each other.${beloved.secret ? " Keep it private." : ""}${beloved.opposed ? " Your family opposes the relationship." : ""}${distrust ? ` ${distrust}` : ""}`;
  if (distrust)
    return `${kin ? `The player is your ${kin}.` : "You know the player."} ${distrust}`;
  if (kin === "friend")
    return "The player is a friend of yours. Talk to them as a friend would: by name, no introductions, picking up where you left off, with things only friends say.";
  const how = tie(runtime, actor, p);
  if (kin || how === "household" || (actor.householdId && actor.householdId === p.householdId)) {
    const label = !kin || kin === "co-resident" ? "a member of your household" : `your ${kin}`;
    return `The player is ${label}. You know them as well as anyone. Talk as people who live together do: by name or kin term, no greetings or introductions, about the house, the meals, the work and the others in it, with the ease or the irritation that comes of it.`;
  }
  const age = actor.age ?? 30, theirAge = p.age ?? 30;
  const peer = Math.abs(age - theirAge) <= (age < 13 ? 3 : 12) && (age < 13 || sexLabel(actor) === sexLabel(p));
  if (how === "neighbour" && peer && random(state.manifest.seed, "player-friend", actor.id) < 0.25)
    return "The player is a friend of yours, from the same street, for years. Talk to them as a friend would.";
  if (how === "neighbour") return "Neighbours: you have lived near the player's household for years and know them and their family by name.";
  if (how === "work") return "You work near the player and know them by sight and name.";
  if (how === "trade") return "Your households do business with each other, so you know the player by name.";
  if (how === "village") return "Everyone knows everyone in a place this size: you know the player by sight and name, and their family.";
  if (how === "quarter") return "You know the player's face and family from around the quarter, though not well.";
  return "";
}

/** Ill feeling that rests only on what they were told about the player:
 * they saw nothing, and nothing was done to them. */
function heardOnly(actor: Actor) {
  return actor.trust < 0 && actor.trust >= -4 && actor.wronged === undefined
    && !(actor.memories ?? []).some((memory) => !/^(spoke|regard|told):/.test(memory))
    && (actor.word ?? []).some((w) => w.hops > 0 && !w.about && w.tone < 0);
}

const TIED: Record<Exclude<Tie, "">, string> = {
  household: "of your household", neighbour: "a neighbour", trade: "your households do business",
  village: "known to you by sight and name", quarter: "known to you by sight", work: "works near you",
};
/** What this speaker would call the other person to them, or nothing if they
 * have no way of knowing them. Kin words are the recorded ones, never guessed. */
function knownAs(runtime: Runtime, speaker: Actor, other: Actor) {
  const { state } = runtime.engine;
  const kin = partners(speaker, other) ? "partner" : speaker.relations?.find((r) => r.other === other.id)?.kind;
  const how = tie(runtime, speaker, other);
  if (other.id === state.player.id) {
    const travel = runtime.timeTravel;
    if (travel && travel.currentYear !== travel.origin.world.pack.setting?.year) return undefined;
    const beloved = state.bonds?.some((b) => b.kind === "beloved" && b.with === speaker.id && b.mutual);
    return kin || how || beloved ? "the player themself" : undefined;
  }
  if (kin) return kin === "co-resident" ? TIED.household : `your ${kin}`;
  return how ? TIED[how] : runtime.engine.keeper()?.id === other.id ? "who keeps order here" : undefined;
}
const worksAs = (other: Actor) => {
  const role = (other.age ?? 30) < 13 ? "child" : publicRole(other.role);
  return role && `${/^[aeiou]/.test(role) ? "an" : "a"} ${role}`;
};
const NAME_TOKEN = /[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:[-'’][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*/gu;
const normName = (text: string) => text.normalize("NFC").replace(/’/g, "'").replace(/[ \t]+/g, " ").trim().toLowerCase();
const cleanToken = (raw: string) => normName(raw.replace(/['’]s$/i, ""));
const adjacent = (source: string, a: RegExpMatchArray, b: RegExpMatchArray) =>
  /^[ \t]+$/.test(source.slice(a.index! + a[0].length, b.index!));
function firstName(actor: Actor) {
  const full = actor.name.normalize("NFC"), personal = actor.origin?.namePersonal?.trim().normalize("NFC");
  if (personal && (full === personal || full.startsWith(`${personal} `) || full.endsWith(` ${personal}`) || full.includes(` ${personal} `)))
    return personal;
  return full.split(" ")[0];
}
/** People of one name, each told apart from the rest: by work and tie, then by age, then by whose house. */
function glosses(runtime: Runtime, people: [Actor, string][], named = false) {
  const { state } = runtime.engine;
  const plain = people.map(([other, how]) => (other.id === state.player.id ? [how] : [worksAs(other), how]).filter(Boolean).join(", "));
  return people.map(([other], i) => {
    const group = people.filter((_, j) => plain[j] === plain[i]).map(([a]) => a);
    const age = Math.round(other.age ?? 30);
    const ages = group.map((a) => Math.round(a.age ?? 30));
    const sameAge = group.filter((a) => a.id !== other.id && Math.round(a.age ?? 30) === age);
    const head = state.actors.find((a) => a.id === state.households?.find((h) => h.members.includes(other.id))?.members[0]);
    const house = head && head.id !== other.id ? `, of ${head.name}'s household` : "";
    const apart = group.length < 2 ? ""
      : group.length === 2 && !sameAge.length
        ? (age > ages.find((x) => x !== age)! ? ", the older" : ", the younger")
      : new Set(ages).size > 1 ? `, about ${age}${sameAge.length ? house : ""}`
      : house;
    return `${named ? `${other.name}, ` : ""}${plain[i]}${apart}`;
  });
}
const CLOSE = ["the player themself", TIED.household, TIED.work, TIED.neighbour, TIED.trade, "who keeps order here", TIED.village, TIED.quarter];
const closeness = (how: string) => (CLOSE.includes(how) ? CLOSE.indexOf(how) + 1 : 1);
/** Everyone of this name the speaker has a way of knowing, closest first. */
function knownNamed(runtime: Runtime, speaker: Actor, name: string) {
  const { state } = runtime.engine, key = normName(name);
  return [state.player, ...state.actors]
    .filter((other) => other.kind === "human" && !other.dead && other.id !== speaker.id && (normName(other.name) === key || normName(firstName(other)) === key))
    .flatMap((other): [Actor, string][] => {
      const how = knownAs(runtime, speaker, other);
      return how ? [[other, how]] : [];
    })
    .sort((x, y) => closeness(x[1]) - closeness(y[1]));
}
const listed = (all: string[]) => `${all.slice(0, 3).join("; ")}${all.length > 3 ? "; and others" : ""}`;

// Everyday English words that are also names in the pools: said plainly, they are words.
const ORDINARY = new Set("may king long rose sun white green brown black young grace faith hope joy will mark bill rich dawn june april august summer autumn sky lily daisy ivy pearl ruby amber jade bishop baker smith cook mason carter miller hunter fisher potter weaver taylor page lord prince duke earl noble wise good best love small short strong art pat don ray van dean dale glen heath lane ford wood hill field brook stone gold silver penny sandy lucky happy merry angel star moon snow rain storm wolf fox bear hawk drake robin jay dove swan chance patience constance victor guy bob sue hall wells banks rivers price sage reed rush".split(" "));
/** Names of people here that the player has just said, as the player would mean them. */
function namesSaid(runtime: Runtime, lines: string[]) {
  const { state } = runtime.engine;
  const people = [state.player, ...state.actors].filter((a) => a.kind === "human" && !a.dead);
  const full = new Map(people.map((a) => [normName(a.name), a.name]));
  const first = new Map(people.map((a) => [normName(firstName(a)), firstName(a)]));
  let maxWords = 2;
  for (const key of full.keys()) maxWords = Math.max(maxWords, key.split(" ").length);
  for (const key of first.keys()) maxWords = Math.max(maxWords, key.split(" ").length);
  const said = new Map<string, string>();
  const containsPhrase = (key: string, phrase: string) =>
    key === phrase || key.startsWith(`${phrase} `) || key.endsWith(` ${phrase}`) || key.includes(` ${phrase} `);
  for (const line of [...lines].reverse()) {
    const text = line.normalize("NFC");
    const tokens = [...text.matchAll(NAME_TOKEN)];
    let coveredUntil = -1;
    for (let i = 0; i < tokens.length; i++) {
      if (i < coveredUntil) continue;
      let maxRun = 1;
      while (maxRun < maxWords && i + maxRun < tokens.length && adjacent(text, tokens[i + maxRun - 1], tokens[i + maxRun])) maxRun++;
      let matched = false;
      for (let n = maxRun; n >= 2; n--) {
        const phrase = tokens
          .slice(i, i + n)
          .map((t, idx) => (idx === n - 1 ? cleanToken(t[0]) : normName(t[0])))
          .join(" ");
        const hit = full.get(phrase) ?? (![...said.keys()].some((k) => containsPhrase(k, phrase)) ? first.get(phrase) : undefined);
        if (hit) {
          said.set(phrase, hit);
          coveredUntil = i + n;
          matched = true;
          break;
        }
      }
      if (matched) continue;
      const token = tokens[i];
      const word = cleanToken(token[0]), name = first.get(word);
      if (!name || [...said.keys()].some((phrase) => phrase.split(" ").includes(word))) continue;
      const opens = !/[^\s"'“‘(]/.test(text.slice(0, token.index).replace(/^.*[.!?]/s, ""));
      const marked = token[0][0] !== token[0][0].toLowerCase() && !opens;
      // A script without capitals has no short common words to mistake for a name.
      if (marked || word === word.toUpperCase() || (word.length >= 3 && !ORDINARY.has(word))) said.set(word, name);
    }
  }
  return [...said.values()].slice(0, 2);
}
/** For each name the player has said: who the speaker knows by it, so they can
 * answer about the right one, ask which, or say they know nobody of that name. */
function peopleNamed(runtime: Runtime, speaker: Actor, lines: string[], context: string) {
  const body = context.normalize("NFC");
  const contextTokens = [...body.matchAll(NAME_TOKEN)];
  return namesSaid(runtime, lines).flatMap((name) => {
    const key = normName(name), own = normName(speaker.name) === key || normName(firstName(speaker)) === key;
    const known = knownNamed(runtime, speaker, name);
    if (known.length)
      return `The player named "${name}". ${own ? "Besides yourself you" : "You"} know ${known.length === 1 ? "one" : known.length === 2 ? "two" : "several"}: ${listed(glosses(runtime, known, true))}.${known.length > 1 ? " If it is not clear which they mean, ask which, or say which you take them to mean." : ""}`;
    const want = [...name.normalize("NFC").matchAll(NAME_TOKEN)].map((m) => normName(m[0]));
    const inContext = want.length > 0 && contextTokens.some((_, i) =>
      i + want.length <= contextTokens.length
      && want.every((tok, j) =>
        (j === 0 || adjacent(body, contextTokens[i + j - 1], contextTokens[i + j]))
        && (j === want.length - 1 ? cleanToken(contextTokens[i + j][0]) : normName(contextTokens[i + j][0])) === tok,
      ),
    );
    return own || speaker.figure?.real || inContext ? [] : `You know nobody living here called ${name}. Say so rather than guess.`;
  });
}
/** Who the people in a story about the player are to this speaker. */
function whoTheyAre(runtime: Runtime, speaker: Actor, ids: (string | undefined)[]) {
  const { state } = runtime.engine;
  return [...new Set(ids)].flatMap((id) => {
    const other = id && id !== speaker.id ? state.actors.find((a) => a.id === id && a.kind === "human") : undefined;
    if (!other) return [];
    const role = worksAs(other) || "someone here";
    if (other.dead) {
      const kin = partners(speaker, other) ? "partner" : speaker.relations?.find((r) => r.other === other.id)?.kind;
      const was = kin ? (kin === "co-resident" ? TIED.household : `your ${kin}`)
        : speaker.householdId && speaker.householdId === other.householdId ? TIED.household : undefined;
      return `${other.name} was ${[role, was, "now dead"].filter(Boolean).join(", ")}.`;
    }
    return `${other.name} is ${[role, knownAs(runtime, speaker, other) ?? "not someone you know well"].join(", ")}.`;
  });
}

/** Whether the player character would know who this is: kin, neighbour,
 * trading partner, or someone they have already spoken with. */
export function knowsPlayer(runtime: Runtime, actor: Actor) {
  return !!actor.encounters?.length || !!acquaintance(runtime, actor) || (actor.memories ?? []).some((m) => m.startsWith("spoke:"));
}

function openness(actor: Actor, met: boolean, stats: ReturnType<typeof statsOf>) {
  if ((actor.age ?? 30) < 13 && actor.trust >= 0)
    return "A child. Children are curious about strangers, say what they think, ask questions back, and wander off the subject; shyness is possible, stiff adult caution is not.";
  if (heardOnly(actor))
    return "You are wary of them because of what you were told, not anything you saw. Guarded, not silent: you can say what you heard and from whom, that you did not see it yourself, and what you would need to see or hear to settle it. One person's account is one account however often it is repeated. For this you may use up to two short sentences, even if you usually say less.";
  if (actor.trust < -1)
    return "They want nothing to do with you. Answer curtly or refuse to answer.";
  if (actor.trust < 0)
    return "They are wary of you and will give you as little as they can.";
  // Ill feeling carries across a first meeting; goodwill does not. Somebody
  // you have never spoken to is a stranger however the number reads.
  if (!met) {
    const talk = stats.extraversion + ((actor.age ?? 30) >= 60 ? 15 : 0);
    return talk >= 65 ? "You have not met them, but you like to talk and a stranger will do as well as anyone. Free with chat and opinions; private matters stay private."
      : talk >= 35 ? "You have not met them. Civil, and ready enough to pass the time of day; private matters stay private."
      : "You have not met them and do not care for talk with strangers. A few words at most, unless something about them earns more.";
  }
  if (actor.trust >= 3) return "They are glad of you and will talk freely.";
  if (actor.trust >= 1) return "They are friendly and will answer properly.";
  return "You have met, but barely. Civil and brief.";
}

// Seeded per person per day, so the same concern colours every talk that day.
const CONCERNS = {
  child: ["wants to play", "was told off this morning", "is showing off something they found", "is hungry", "is scared of a bigger child", "has a secret they want to tell", "is bored of their chore", "wonders about something they saw yesterday"],
  youth: ["is sick of being told what to do", "is thinking about someone they like", "wants to be somewhere else, anywhere", "is smarting from being laughed at", "is proud of something they did well and nobody noticed", "is bored", "is hungry again", "is worried about what will become of them", "had a fight with a friend", "is planning something their family would not like"],
  adult: ["is worried about money or what is owed", "is annoyed with someone in the household", "is thinking about a sick animal or relative", "has news or gossip they are itching to share", "is behind on the work and wants to finish", "is in a good mood about something small", "is fretting about the weather and the crops or trade", "has a sore back or tooth", "is waiting for someone who is late", "is planning a meal or a feast"],
  old: ["remembers how things used to be", "has aches and complains of them", "is worried about a grandchild", "has opinions about the young", "is lonely and glad of any talk"],
};

function onTheirMind(seed: string, clock: number, actor: Actor, exchange: number, busy: boolean) {
  const age = actor.age ?? 30;
  const list = age < 13 ? CONCERNS.child : age < 20 ? CONCERNS.youth : age >= 60 ? CONCERNS.old : CONCERNS.adult;
  const day = Math.floor(clock / 86400);
  // Sent for one turn of a conversation, never the first: left in every prompt, it became the answer to every question.
  const surfaces = !busy && Math.floor(exchange / 2) === 1 + Math.floor(random(seed, "dialogue-concern-turn", actor.id, day) * 4);
  return [
    surfaces ? list[Math.floor(random(seed, "dialogue-concern", actor.id, day) * list.length)] : "",
    actor.hunger > 60 ? "is hungry" : "",
    actor.fatigue > 70 ? "is tired" : "",
    actor.injury ? `is hurt (${actor.injury.name})` : "",
  ].filter(Boolean).join("; ");
}

function now(runtime: Runtime, heard: string) {
  const { state, world } = runtime.engine;
  const setting = world.pack.setting;
  const clock = state.clock;
  const hour = Math.floor((((clock / 3600) % 24) + 24) % 24);
  const part = hour < 5 ? "night" : hour < 8 ? "early morning" : hour < 12 ? "morning" : hour < 14 ? "midday" : hour < 18 ? "afternoon" : hour < 21 ? "evening" : "night";
  const weather = weatherAt(skySeed(state.manifest), setting?.climate ?? "temperate", setting?.season ?? "spring", clock);
  const before = [2, 1].map((days) => weatherAt(skySeed(state.manifest), setting?.climate ?? "temperate", setting?.season ?? "spring", clock - days * 86400).label.toLowerCase());
  // The last days' weather is sent only when the talk turns to it: given every time, every opening line was about the rain.
  const past = /weather|rain|snow|wind|storm|sun|cold|hot|heat|dry|wet|mud|road|street|crop|harvest|field|season|week|yesterday|these last days/i.test(heard)
    ? ` (${before[0] === before[1] ? `${before[0]} the last two days` : `${before[0]} two days ago, ${before[1]} yesterday`})`
    : "";
  return `${part}, ${seasonAt(setting?.season ?? "spring", clock)}, ${weather.label.toLowerCase()}, about ${Math.round(weather.tempC)}°C${past}`;
}

/** Small, local-only context: enough to ground a voice without resending the world card. */
/** The local particulars a small model will not reach for unprompted: without them a Kyoto dyer and a Lagos fisher talk alike. */
function wayOfLife(runtime: Runtime, actor: Actor) {
  const { state, world } = runtime.engine;
  const setting = world.pack.setting;
  if (!setting) return "";
  const ways = householdWays(setting, actor.role);
  const staple = stapleOf(setting);
  const custom = [
    staple ? `${staple} is the everyday food` : "",
    residenceFor(setting) ? `where a married couple lives: ${residenceFor(setting)!.label}`
      : ways.stays === "daughter" ? "a man who marries moves into his wife's family's house"
      : ways.stays === "son" ? "a bride moves into her husband's family's house"
      : "a married couple sets up a house of its own",
    ways.wives > 1 ? "a well-off man may have more than one wife" : "",
  ].filter(Boolean);
  return [
    `How people live here: ${custom.join("; ")}.`,
    religiousPractice(state.manifest.seed, actor, setting),
    `Speak from inside ${setting.location} in ${world.pack.date}: its own foods, tools, houses, work, kin terms, forms of address and customs, named as someone here would name them (a local word gets a gloss of a few words). Nothing that would do for any village anywhere. All this is background that shows in a passing word now and then, not a subject to bring up.`,
  ].join("\n");
}

const NEWS: Partial<Record<string, (who: string, e: { as?: string; name?: string; cause?: string }) => string>> = {
  died: (who, e) => `${e.as ? `${who}'s ${e.as}` : `someone in ${who}'s household`}${e.name ? `, ${e.name},` : ""} died${e.cause ? ` (${e.cause})` : ""}`,
  born: (who, e) => `${who}'s household had a ${e.as === "son" || e.as === "daughter" ? e.as : "baby"}`,
  wed: (who, e) => e.name ? `${e.name} married into ${who}'s house${e.as ? ` as ${e.as}` : ""}` : `there was a wedding in ${who}'s household`,
  fire: (who) => `${who}'s house caught fire`,
  robbed: (who) => `${who}'s household was robbed`,
  "bad-year": (who, e) => `${who}'s household had a bad year${e.as ? `: ${e.as}` : ""}`,
  "good-year": (who) => `${who}'s household did well`,
  left: (who, e) => (e.name ? `${e.name} left ${who}'s household` : ""),
};
/** What neighbours would be saying about each other, from the households' own records: news that is true of this world. */
function localNews(runtime: Runtime, actor: Actor) {
  const { state, world } = runtime.engine;
  const year = world.pack.setting?.year;
  if (year === undefined) return [];
  const items = (state.households ?? []).flatMap((household) => {
    if (household.id === actor.householdId) return [];
    const head = state.actors.find((a) => a.householdId === household.id && !/-member-/.test(a.id) && a.id !== state.player.id);
    if (!head) return [];
    return (household.history ?? []).flatMap((e) => {
      const say = NEWS[e.kind];
      const said = say && e.year >= year - 1 ? say(head.name, e) : "";
      return said ? [`${said} ${e.year === year ? "this year" : "last year"}`] : [];
    });
  });
  const short = new Map<string, number>();
  for (const goods of Object.values(state.economy?.short ?? {})) for (const good of goods) short.set(good, (short.get(good) ?? 0) + 1);
  for (const [good, n] of short) if (n >= 2) items.push(`${goodName(good)} is hard to come by just now`);
  // Each person has heard some of it, not all, so two neighbours do not recite the same list.
  return items
    .map((item, i) => ({ item, order: random(state.manifest.seed, "news", actor.id, i) }))
    .sort((a, b) => a.order - b.order)
    .slice(0, 4)
    .map((n) => n.item);
}

/** What this household has lately gone short of, and from whom. */
function goingWithout(runtime: Runtime, household?: Household) {
  const state = runtime.engine.state;
  const short = household && state.economy?.short[household.id];
  if (!short?.length) return "";
  const lines = short.map((good) => {
    const buy = household!.buys?.find((b) => b.good === good);
    const noun = goodName(good, buy?.product ?? household?.products?.[good]);
    const from = buy?.from;
    if (from && from === state.player.householdId)
      return `${noun}, which you buy from the player's household and they have not supplied`;
    const head = buy && sellerOf(buy, state.households ?? [], state.actors);
    return head ? `${noun}; ${head.name} the ${head.role.toLowerCase()} has none to spare` : noun;
  });
  return `Going short of: ${lines.join("; ")}. It is on your mind and may come up.`;
}

/** Households this one has fallen out with, or leans on. */
function betweenHouses(runtime: Runtime, household?: Household) {
  const state = runtime.engine.state;
  if (!household) return "";
  const head = (h: Household) => state.actors.find((a) => a.id === h.members[0])?.name;
  const felt = (state.households ?? []).map((h) => ({ name: head(h), v: regardBetween(state, household.id, h.id) })).filter((x) => x.name);
  const bad = felt.filter((x) => x.v <= AT_ODDS).map((x) => x.name), good = felt.filter((x) => x.v >= -AT_ODDS).map((x) => x.name);
  return [bad.length && `Your household has fallen out with ${bad.join(" and ")}'s and will not call there.`,
    good.length && `Your household thinks well of ${good.join(" and ")}'s.`].filter(Boolean).join(" ");
}

/** Still shaking from a break-in. */
const terrified = (runtime: Runtime, actor: Actor) => !!actor.terror && runtime.engine.state.clock <= actor.terror.until;
const shouting = (runtime: Runtime, actor: Actor) => terrified(runtime, actor) || runtime.engine.confronting === actor.id ||
  (actor.trust <= -2 && fresh(actor, runtime.engine.state.clock) && runtime.engine.state.clock - actor.wronged! < 300);
/** How a terrified person says anything: in capitals, every stop an exclamation. */
export function shout(text: string) {
  const loud = text.toUpperCase().replace(/[.?]+(?=\s|$)/g, "!!").replace(/,\s/g, "! ");
  return /!\s*$/.test(loud) ? loud : `${loud}!!!`;
}

const TRADER = /merchant|trader|peddler|pedlar|shop|seller|vendor|hawker|broker|dealer|monger|innkeeper|tavern|chandler|grocer|baker|potter|smith/i;
function forSale(runtime: Runtime, actor: Actor, stats: ReturnType<typeof statsOf>) {
  const shop = runtime.engine.shopOf(actor.id);
  if (!shop) return "";
  const setting = runtime.engine.world.pack.setting;
  const goods = Object.entries(shop.stock).filter(([id, n]) => id !== "coin" && (n ?? 0) > 0).slice(0, 8).map(([id]) => {
    const name = runtime.engine.item(id)?.name.toLowerCase() ?? id;
    if (!shop.coined) return name;
    const price = runtime.engine.buyPrice(id, actor.id);
    return `${name} (${setting ? amountIn(setting, price, true) : `${price} coins`})`;
  });
  if (!goods.length) return "";
  // Talkative, open, not too soft, and selling for a living: the one who calls out to passers-by.
  const eager = stats.extraversion * 0.4 + stats.openness * 0.2 + (100 - stats.agreeableness) * 0.15 + (TRADER.test(actor.role) ? 30 : 0);
  const pitch = eager >= 60
    ? "You are keen to sell: unless the player is clearly busy or hostile, bring your goods up yourself early on, praise them, and set \"trade\" if they show any interest."
    : eager >= 40
      ? "If the talk gives you an opening, you may mention what you have for sale."
      : "You do not push your goods; sell if asked.";
  const call = runtime.engine.recentMarketCall(actor.id);
  return `${call ? `You recently called to passers-by: ${call.text} ` : ""}${shop.coined ? "Your current prices" : "Goods you offer for barter"}: ${goods.join(", ")}. If the player wants to buy or sell, agree and set "trade". ${pitch} How hard anyone sells also follows the custom of this place and date: haggling and calling out to strangers is normal in some markets and unseemly in others.`;
}

/** `heard` is the player's line and this turn's cue, which decide what is worth sending. */
export function dialogueContext(runtime: Runtime, actor: Actor, exchange = 0, heard = "", life = runtime.lives.recall(actor)) {
  const engine = runtime.engine;
  const state = engine.state;
  const place = actor.pos.space !== "outside" ? engine.world.place(actor.pos.space) : undefined;
  const setting = engine.world.pack.setting;
  const plotContext = plotBrief(runtime, actor);
  const household = actor.householdId
    ? state.households?.find((h) => h.id === actor.householdId)
    : undefined;
  const intruding = engine.trespassing(actor);
  const ties = (actor.relations ?? []).flatMap((relation) => {
    const other = [state.player, ...state.actors].find((candidate) => candidate.id === relation.other);
    if (!other || other.id === actor.id) return [];
    return [{ kind: relation.kind, name: other.id === state.player.id ? `${other.name} (the player)` : other.name }];
  });
  const tied = (kinds: string[]) => ties.filter((t) => kinds.includes(t.kind)).map((t) => (t.kind === "co-resident" ? t.name : `${t.kind} ${t.name}`));
  const family = tied(["partner", "parent", "child", "parent-in-law", "child-in-law", "ritual-kin"]);
  if (partners(actor, state.player) && !actor.relations?.some(r => r.other === state.player.id && r.kind === "partner"))
    family.push(`partner ${state.player.name} (the player)`);
  const house = tied(["co-resident", "servant", "apprentice", "master"]);
  const friends = tied(["friend"]);
  const stats = statsOf(state.manifest.seed, actor);
  const rude = engine.nuisance.get(actor.id);
  const temperament = describeStats(stats).filter((word) => !["frail", "strong", "clumsy", "nimble", "easily spent", "tireless"].includes(word));
  const possessions = Object.entries(actor.inventory)
    .filter(([, quantity]) => (quantity ?? 0) > 0)
    .slice(0, 4)
    .map(([id, quantity]) => `${engine.item(id)?.name ?? id} x${quantity}`);
  const location = place?.name ?? setting?.location ?? engine.world.terrain(actor.pos.x, actor.pos.y);
  // The community this person was actually drawn from. Without it two people
  // on the same street in 1790s Knoxville got identical prompts but for a name.
  const community = communityProfiles
    .find((profile) => profile.id === actor.origin?.profile)
    ?.label.split(",")[0].replace(/.*fallback.*/i, "");
  // The role is already on the line above; the drawn livelihood label often
  // disagrees with it, and sending both just contradicts the prompt.
  const standing = standingOf(state.manifest.seed, actor);
  const background = [
    isVisitor(actor.id) ? "a visitor who came in by train today and lives elsewhere" : community || "local to this place",
    standing
      ? describeStanding(standing)
      : actor.origin?.standing === "unfree"
        ? "held in bondage"
        : undefined,
  ].filter(Boolean);
  // Only what this person remembers of the player: a conversation the player
  // has already had should not have to be had again.
  const met = (actor.memories ?? [])
    .filter((memory) => /^(spoke|regard):/.test(memory))
    .slice(-3)
    .map((memory) => memory.split(":").slice(2).join(":"))
    .filter(Boolean);
  // What this person saw the player do. The engine already records these on
  // the witness ("Saw player smash my pot"), but the prompt only ever sent
  // the spoke/regard memories, so a smashed pot never reached the model.
  // Object and item ids are swapped for names: nobody says "pot-3".
  const named = (memory: string) =>
    memory.replace(/[a-z][\w-]*\d[\w-]*/gi, (token) => {
      const object = engine.state.objects.find((candidate) => candidate.id === token);
      return object?.name.toLowerCase() ?? engine.item(token)?.name.toLowerCase() ?? token;
    });
  const grievances = (actor.memories ?? [])
    .filter((memory) => !/^(spoke|regard|told):/.test(memory))
    .slice(-4)
    .map(named);
  const told = (actor.memories ?? []).filter((memory) => memory.startsWith("told:")).map((memory) => `"${memory.slice(5)}"`);
  const brief = setting?.brief, fig = actor.figure, p = state.player;
  const playerKin = partners(actor, p) || actor.relations?.some(r => r.other === p.id) || (actor.householdId && actor.householdId === p.householdId);
  const present = brief?.moment?.with.includes(actor.name);
  const known = fig ? `You know the player well${fig.tie ? `: you are their ${fig.tie}` : ""}.` : acquaintance(runtime, actor);
  // The start brief is the day's story: whoever is part of it, or knows the player, is told it.
  const story = brief && (fig || present || playerKin || known)
    ? [
        `The player is ${p.name}, ${p.role.toLowerCase()}${brief.figure && brief.figure !== p.name ? ` (${brief.figure})` : ""}. You know this without being told.`,
        (fig || present || playerKin) && brief.hook ? `What today is for the player, as written to them ("you" there is the player): ${brief.hook}` : "",
        present ? `Also in the room: ${brief.moment!.with.filter((n) => n !== actor.name).join(", ") || "nobody else"}. They are listening, not talking to you; speak only to the player. The room is the one the day's story names, whatever "Location" calls the building.` : "",
        fig?.real ? `You are the real ${actor.name}, ${actor.role}, as you were in ${engine.world.pack.date}. Answer from what is known of your life, views, work and people up to this date and nothing later; where the record is silent, say what you plausibly would. The same goes for what you know of the player${brief.figure ? ", who is real too" : ""}.` : "",
        fig?.about ? `About you today (written about you, not to you): ${fig.about}` : "",
      ].filter(Boolean).join("\n")
    : "";
  const nameOf = (id: string) => state.actors.find((a) => a.id === id)?.name;
  // One teller's story reaches a hearer in more than one wording; it is still one account.
  const heardOf = (actor.word ?? [])
    .filter((w) => w.hops > 0 && !w.about)
    .filter((w, _, all) => w.object || !all.some((o) => o !== w && o.object && o.from === w.from && o.hops === w.hops && (w.act === `${o.act} ${o.object}` || (o.victim === w.victim && w.act.startsWith(o.act)))));
  const hearsay = heardOf
    .map((w) => {
      const teller = w.hops === 1 && w.from ? nameOf(w.from) : undefined;
      return `${teller ? `${teller} told you` : "people say"} the player ${telling(w, nameOf)}`;
    });
  const tellers = whoTheyAre(runtime, actor, heardOf.flatMap((w) => [w.hops === 1 ? w.from : undefined, w.hops < 2 ? w.victim : undefined]));
  const owners = whoTheyAre(runtime, actor, (actor.memories ?? []).filter((memory) => !/^(spoke|regard|told):/.test(memory)).slice(-4)
    .flatMap((memory) => memory.match(/[a-z][\w~-]*\d[\w~-]*/gi) ?? []).map((token) => engine.state.objects.find((o) => o.id === token)?.owner));
  const namesakes = knownNamed(runtime, actor, firstName(actor));
  const gossip = (actor.word ?? []).filter((w) => w.about).slice(0, 3).map((w) => w.act);
  const open = state.asks?.find((x) => x.by === actor.id);
  const free = !open && actor.trust >= 0 && engine.canWorkTogether(actor) && !intruding && (state.asks?.length ?? 0) < 3 && (actor.age ?? 30) >= 12 && !(actor.householdId && actor.householdId === state.player.householdId);
  const want = free ? engine.askFor(actor) : undefined;
  const targets = free ? engine.favourTargets(actor) : undefined;
  const work = free && engine.helpWith(actor);
  const favour = open?.kind === "help" && !engine.canWorkTogether(actor)
    ? `You previously asked the player to ${open.what}, but you won't work together right now.`
    : open
    ? `You have asked the player to ${open.what}${open.accepted ? ", and they promised" : ""}. If they answer now, set "ask" to "accepted" or "declined".`
    : targets
      ? [
          "If it comes up naturally and the player seems decent, you may ask a favour that grows out of your own life: \"bring\" a thing, \"talk-to\" a person, or \"go-to\" a place.",
          `People: ${targets.people.slice(0, 5).join(", ") || "none"}. Places: ${targets.places.slice(0, 5).join(", ") || "none"}. Things: ${targets.goods.slice(0, 5).join(", ") || "none"}.`,
          want ? `One thing that is really pressing: ${want.what}.` : "",
          'If you ask, set "ask" to "made" and "favour" to {kind, target (from those lists), what (a few words)}.',
          work ? `For help with your work, invite them to meet you where you work to ${work.what}. Don't ask them to pick up your property. Use "favour" {kind: "help", target: your own name, what: "${work.what}"} and set "ask" to "made" if asking or "accepted" if accepting their offer.` : "",
        ].filter(Boolean).join(" ")
      : "";
  const feeling = actor.trust < -4 ? "angry with you" : actor.trust < 0 ? "wary of you" : actor.trust > 2 ? "warm toward you" : "neutral toward you";
  // This prompt is built for one person, so it can afford the whole outlook
  // and what each position actually holds, which is what stops the model
  // writing a label it has only half-heard of.
  const holds = setting
    ? outlookOf(state.manifest.seed, actor, setting).stances.map(
        (stance) => `${stance.label}${stance.note ? ` — ${stance.note}` : ""}`,
      )
    : [];
  const health = state.manifest.disease ? healthReport(state, actor, setting) : "No symptoms to report.";
  const seen = state.manifest.disease ? observedIllnesses(state, state.player.id, setting).map((ill) => ill.name).join("; ") : "";
  const healer = !!state.manifest.disease && practitioner(actor);
  const justNow = !!rude && state.clock - rude.at < 180;
  const mind = onTheirMind(state.manifest.seed, state.clock, actor, exchange, justNow);
  const talk = setting ? talkOf(setting, actor.origin?.community ?? "*") : [];
  const news = localNews(runtime, actor);
  return [
    `NPC: ${actor.name}; ${sexLabel(actor)}; age ${actor.age ?? "adult"}; ${actor.role}.`,
    life ? `Life story: ${life.slice(0, 900)}` : "",
    namesakes.length ? `${namesakes.length > 1 ? `Others called ${firstName(actor)} you know` : `Another ${firstName(actor)} you know`}: ${listed(glosses(runtime, namesakes))}.` : "",
    `Setting: ${engine.world.pack.name}, ${engine.world.pack.date}. Keeps order here: ${engine.keeper()?.id === actor.id ? `you yourself, as ${orderKeeper(setting).who}; people bring you their complaints` : `${orderKeeper(setting).who}${engine.keeper() ? `, ${engine.keeper()!.name}` : ""}`}.`,
    // Said only when there is something to say: three lines of "none" in every prompt bought nothing.
    health !== "No symptoms to report." || healer ? `Health you can report: ${health} Describe it as someone here and now would; invent no cases, causes, diagnoses or cures. Talk treats nobody.` : "",
    seen || healer ? `Visible symptoms in the player: ${seen || "none"}.` : "",
    healer ? `Your treatment supplies: ${[actor.medicalStock?.antibiotic ? `${actor.medicalStock.antibiotic} antibiotic courses` : "", actor.medicalStock?.rehydration ? `${actor.medicalStock.rehydration} oral rehydration supplies` : ""].filter(Boolean).join("; ") || "no specific medicines in stock"}. Talk does not hand them over; the player must use a care action.` : "",
    // Before the words: who has walked up, and what they are holding.
    `In front of you: ${playerPresence(runtime)}`,
    story,
    plotContext,
    engine.trespassContext(actor),
    engine.allyContext(actor),
    engine.standsGround(actor)
      ? "At a grave insult, or a refusal to leave your home, you stand your ground and threaten to strike (the engine does it); do not say you will leave or fetch help."
      : "At a grave insult, or a refusal to leave your home, you shout for help and go to report them (the engine does it); do not say you will attack.",
    forSale(runtime, actor, stats),
    actor.trust >= 0 && !intruding && !terrified(runtime, actor)
      ? `If the player asks after someone or somewhere, seems lost, or you want them to meet someone (kin, a neighbour, someone who can help them), you may offer to take them there yourself${stats.agreeableness + stats.extraversion >= 120 ? "; you like doing this and offer readily" : ""}. Once they agree, set "lead".`
      : "",
    terrified(runtime, actor)
      ? `${actor.terror!.cause === "assault" ? "THE PLAYER HAS STRUCK YOU." : actor.terror!.cause === "anger" ? "YOU HAVE LOST YOUR TEMPER AND ARE THREATENING THE PLAYER." : "YOU ARE TERRIFIED. The player has broken into your home with a heavy tool and is inside, or right there, smashing things."} ${actor.terror!.fight ? "You are fighting them off: scream at them to get out, threaten, call for help." : "You are cowering: plead, beg them not to hurt anyone, scream for help."} Speak ONLY IN CAPITAL LETTERS, breathless, with many exclamation marks!!! Nothing calm, nothing polite, no questions about what they want.`
      : heardOnly(actor) ? "" : anger(actor, state.clock),
    intruding
      ? engine.canAnswerWarning(actor) ? "You are waiting for their answer." : intrusionReaction(state.manifest.seed, actor, stats)
      : `Openness: ${openness(actor, met.length > 0 || !!known || !!actor.encounters?.length, stats)}`,
    fig ? "" : `Background: ${background.join("; ")}.`,
    wayOfLife(runtime, actor),
    `Doing: ${actor.activity.toLowerCase()}. Location: ${place ? `indoors, in ${place.name}` : `outdoors in ${location}, on foot in the open; no desk, counter or furniture unless the context names it`}. Now: ${now(runtime, heard)}.`,
    plotContext ? "On their mind: the events above and what they personally mean to you; let this concern develop across the conversation rather than repeating the obligation." : fig ? "On their mind: today, as above." : mind ? `On their mind: ${mind}.` : "",
    goingWithout(runtime, household),
    betweenHouses(runtime, household),
    fig ? "" : family.length ? `Family: ${family.join(", ")}.` : house.length || (household?.members.length ?? 1) > 1 ? "" : "Lives alone.",
    fig || !house.length ? "" : `Also in your household: ${house.join(", ")}.`,
    fig || !friends.length ? "" : `Friends: ${friends.join(", ")}.`,
    temperament.length ? `Temperament: ${temperament.join(", ")}.` : "",
    holds.length ? `Holds:\n- ${holds.join("\n- ")}` : "",
    possessions.length ? `Has: ${possessions.join(", ")}.` : "Has: ordinary work things.",
    rude && justNow
      ? `Just now, ${Math.max(1, Math.round((state.clock - rude.at) / 60))} minute(s) ago, the player ${rude.what}. Remark on it first, in your own way: annoyed, startled, sarcastic, amused or wary. A bump is small; a weapon swung near you is not.`
      : "",
    ...(actor.encounters ?? []).map(e => {
      const age = Math.max(0, state.clock - e.time);
      const when = age < 300 ? "Just now" : age < 86400 ? `${Math.floor(age / 60)} minutes ago` : `${Math.floor(age / 86400)} day(s) ago`;
      return `${when}, firsthand (account addressed to the player): ${e.text}`;
    }),
    grievances.length
      ? `Your memories, oldest first (these may be older events): ${grievances.join("; ")}. This happened; it is not hearsay, and you have not forgotten it.${owners.length ? ` Whose it was: ${owners.join(" ")}` : ""}`
      : "",
    hearsay.length
      ? `Heard about the player, second-hand and maybe wrong or exaggerated: ${hearsay.join("; ")}. It colours how you take them; you may bring it up, ask if it is true, or keep your distance.${tellers.length ? ` ${tellers.join(" ")}` : ""} You heard this; you did not see it.`
      : "",
    favour,
    actor.owes ? "The player gave you a day's help with your work, and you owe them one in return. If they call it in, honour it." : "",
    gossip.length ? `Talk going round about other people, yours to pass on if the chance comes: ${gossip.join("; ")}.` : "",
    known,
    met.length ? `Already ${feeling}; remembers you saying: ${met.join("; ")}.` : known || actor.encounters?.length ? "" : "Has not met the player before.",
    told.length ? `What you told the player in earlier talk: ${told.join(" ")} It stays true: keep your story the same, and do not say it again as if for the first time.` : "",
    news.length ? `Local news you have heard: ${news.join("; ")}.` : "",
    talk.length ? `People here are talking about: ${talk.join(" ")} Your view of it follows your "Holds" and your standing. It is common talk, not something to recite.` : "",
    `Asked for news, you talk about what is listed here first. Beyond it you know what someone of your standing here would have heard of real events of this place and date, and have opinions on it, right or wrong. Never invent a war, a ruler, a death or a disaster; if you know of nothing, say so, or talk about something small: a price, a neighbour, the work. Nothing from after this date.`,
  ]
    .filter(Boolean)
    .join("\n");
}

function dialogueInterruption(runtime: Runtime, actor: Actor, exchange: number) {
  const { state } = runtime.engine;
  const seed = state.manifest.seed;
  const key = ["dialogue-interruption", actor.id, state.clock, exchange] as const;
  if (random(seed, ...key, "chance") >= 0.12) return "";
  const nearby = (point: { x: number; y: number }) =>
    Math.hypot(point.x - actor.pos.x, point.y - actor.pos.y) <= 8;
  const people = state.actors.filter(
    (other) =>
      other.id !== actor.id &&
      other.id !== state.player.id &&
      other.kind === "human" &&
      other.pos.space === actor.pos.space &&
      nearby(other.pos),
  );
  const animals = (state.fauna ?? []).flatMap((group) => {
    if (group.pos.space !== actor.pos.space) return [];
    const member = group.members.find(nearby);
    const species = faunaProfile(group.speciesId);
    return member && species ? [species.label] : [];
  });
  const choices = [
    ...(people.length ? ["person", "person"] : []),
    ...(animals.length ? ["animal", "animal"] : []),
    "fart",
    "burp",
    "lose-thread",
    "sneeze",
  ];
  const choice = choices[Math.floor(random(seed, ...key, "kind") * choices.length)];
  if (choice === "person") {
    const other = people[Math.floor(random(seed, ...key, "person") * people.length)];
    const role = worksAs(other);
    return `Just now, nearby ${other.name}${role ? `, ${role},` : ""} has called to you with a question while you are speaking with the player. Let the two exchanges briefly overlap if that feels natural.`;
  }
  if (choice === "animal") {
    const animal = animals[Math.floor(random(seed, ...key, "animal") * animals.length)];
    return `Just now, a nearby ${animal} has interrupted what you were doing: it is nosing, stealing, pecking, barking, or otherwise making trouble in a way plausible for that animal. React to it; this may be comic, inconvenient, or barely worth noticing.`;
  }
  if (choice === "fart")
    return "Just now, you let out an audible fart in the middle of speaking. Put it in \"action\", not the spoken line; the line may acknowledge it, ignore it, or show embarrassment.";
  if (choice === "burp")
    return "Just now, you burped while speaking. Put it in \"action\", not the spoken line; react only if this person would.";
  if (choice === "sneeze")
    return "Just now, a sneeze interrupted you. Put it in \"action\", not the spoken line.";
  return "Just now, you lost your train of thought mid-sentence. Let the hesitation show, then recover or ask what you were saying.";
}

const KIN: Record<string, string> = { son: "brother", daughter: "sister", wife: "mother", husband: "father" };
/** A death in this person's own household, in their terms: a string, or null when the record holds none for them. */
function recordedLoss(runtime: Runtime, actor: Actor) {
  const { state, world } = runtime.engine;
  const history = state.households?.find((h) => h.id === actor.householdId)?.history;
  const year = world.pack.setting?.year;
  if (!history || year === undefined) return undefined;
  // Events name the dead by what they were to the householder, who owns the id the others are numbered from.
  const head = actor.id.replace(/-member-\d+$/, "");
  const ties = (actor.relations ?? []).filter((r) => r.other === head).map((r) => r.kind);
  const parents = (actor.relations ?? []).filter((r) => r.kind === "parent").length;
  const born = year - (actor.age ?? 30);
  for (const e of [...history].reverse()) {
    if (e.kind !== "died" || e.year < born + 4) continue;
    const child = e.as === "son" || e.as === "daughter";
    const who = !e.as ? (e.name ? `${e.name}, of their household` : undefined)
      : head === actor.id || (ties.includes("partner") && child) ? `their ${e.as}`
      : ties.includes("parent") && (child || parents === 1) ? `their ${KIN[e.as] ?? ""}`
      : undefined;
    if (!who || who.endsWith(" ")) continue;
    const ago = year - e.year;
    return `${who}${e.as && e.name ? ` ${e.name}` : ""}, ${ago <= 0 ? "this year, and it is still raw" : ago === 1 ? "last year, and it is still raw" : `${ago} years ago`}`;
  }
  return null;
}

// How this person happens to answer this once: without it every question gets a straight answer.
const MOVES: [line: string, weight: (s: ReturnType<typeof statsOf>) => number][] = [
  ["you do not feel like answering that. Dodge it, answer something easier, or turn it back on them.", (s) => 200 - s.extraversion - s.agreeableness],
  ["your own concern, or something you can see, pulls you off the question. Answer it in passing, if at all.", (s) => s.extraversion + s.openness],
  ["you are more curious about the player than about their question. Ask them something.", (s) => (s.extraversion + s.openness) / 2],
  ["you say something more honest or private than you meant to.", (s) => s.extraversion + s.neuroticism],
  ["the question rubs you the wrong way, a little. Let it show without making a scene.", (s) => 100 - s.agreeableness + s.neuroticism],
  ["you have no patience for talk. One word, a grunt, or a look.", (s) => 2 * (100 - s.extraversion)],
  ["before or after your answer you pass a remark on the weather these last days, the season, or the state of the roads or streets.", (s) => (s.extraversion + s.agreeableness) / 3],
  ["this puts you in mind of something in the common talk or the news of the wider world. Say what you think of it.", (s) => s.extraversion + s.openness],
  ["you have a view on this and give it at more length than they asked for.", (s) => s.extraversion + 100 - s.agreeableness],
];
function dialogueMove(runtime: Runtime, actor: Actor, exchange: number, asked = false) {
  const { state } = runtime.engine;
  const key = ["dialogue-move", actor.id, state.clock, exchange] as const;
  if (heardOnly(actor) && !asked && !terrified(runtime, actor) && !runtime.engine.trespassing(actor) && random(state.manifest.seed, ...key, "chance") < 0.4) {
    const nameOf = (id: string) => state.actors.find((a) => a.id === id)?.name;
    const raw = actor.word?.find((w) => w.hops > 0 && w.hops < 3 && !w.about && w.tone < 0 && (w.act === "made off with" || w.act === "took") && w.object && w.object !== (w.victim ? nameOf(w.victim) : undefined))?.object;
    const thing = raw ? bareObject(raw) : "";
    const moves = [...(thing ? [`ask where the ${thing} is now`] : []), "ask who else saw it", "say what it would take for you to believe them"];
    return `This turn: ${moves[Math.floor(random(state.manifest.seed, ...key, "kind") * moves.length)]}. Drop this if the player has just said something that needs a straight answer: an insult, a threat, an offer, real news.`;
  }
  if (actor.trust < 0 || terrified(runtime, actor) || runtime.engine.trespassing(actor) || random(state.manifest.seed, ...key, "chance") >= 0.4) return "";
  const stats = statsOf(state.manifest.seed, actor);
  const weights = MOVES.map(([, weight]) => Math.max(1, weight(stats)));
  let at = random(state.manifest.seed, ...key, "kind") * weights.reduce((a, b) => a + b);
  const move = MOVES[weights.findIndex((w) => (at -= w) < 0)] ?? MOVES[0];
  return `This turn: ${move[0]} Drop this if the player has just said something that needs a straight answer: an insult, a threat, an offer, real news.`;
}

/** The situation a conversation opens on when the player rings someone instead of walking up to them. */
export const PHONE_CALL = "The player has rung you on the telephone. You are wherever you would be at this hour and they are somewhere else: you can hear them but not see them, and nothing can be handed over, shown or led to. Answer as you would answer the phone.";

function dialogueRequest(context: string, options: object, transcript?: string[], ending = "") {
  const encoder = new TextEncoder();
  const lines = context.split("\n");
  for (;;) {
    const user = [
      lines.join("\n"),
      transcript && `Conversation so far:\n${transcript.join("\n") || "none."}`,
      ending,
    ].filter(Boolean).join("\n\n");
    const body = JSON.stringify({ user, provider: dialogueProvider(), ...options });
    if (user.length <= 8000 && encoder.encode(body).length <= 10000) return { user, body };
    if (transcript?.length) transcript.shift();
    // Keep identity, life and immediate events at the front, and the latest turn at the end.
    else if (lines.length) lines.splice(Math.floor(lines.length * .7), 1);
    else throw Error("Conversation context is too long.");
  }
}

export async function dialogueTurn(
  runtime: Runtime,
  actorId: string,
  input: string,
  history: DialogueLine[],
  signal?: AbortSignal,
  realLanguage = false,
  /** What has just happened between the two of them, if anything has. */
  situation = "",
  /** Given the line so far as it is written, when the caller can show it arriving. */
  hear?: (partial: { text: string; mood?: Expression; action?: string }) => void,
): Promise<DialogueReply> {
  const actor = runtime.engine.state.actors.find((candidate) => candidate.id === actorId);
  if (!actor) return { text: "", error: "That person is no longer here." };
  const life = runtime.lives.recall(actor, input);
  if (isAuthorityRole(actor) && runtime.engine.state.complex?.kind !== "prison") {
    const fug = runtime.engine.state.fugitive;
    if (fug) {
      if (runtime.engine.arrest(`escaped from ${fug.prison}`, 21, actor)) {
        delete runtime.engine.state.fugitive;
        runtime.touch();
        return {
          text: `Wait a moment—you're the prisoner who broke out of ${fug.prison}! Seize them!`,
          mood: "angry",
          ended: true,
        };
      }
    }
  }
  if (input.trim() && isAuthorityRole(actor) && runtime.engine.state.complex?.kind !== "prison") {
    const hostility = evaluateHostileSpeech(input);
    if (hostility !== "none") {
      const warned = actor.memories.includes("Warned player for insolence");
      if (hostility === "threat" || warned) {
        const charge = hostility === "threat" ? `threatening ${actor.role || "the watch"}` : `insulting ${actor.role || "an officer"}`;
        if (runtime.engine.arrest(charge, hostility === "threat" ? 14 : 5, actor)) {
          runtime.touch();
          return {
            text: hostility === "threat" ? "Treason and threats! Seize them — throw them in the cells!" : "I warned you to hold your tongue! Guards — lock them up!",
            mood: "angry",
            ended: true,
          };
        }
      } else {
        actor.memories.push("Warned player for insolence");
        runtime.engine.cue(actor.id, "fury", runtime.engine.state.player.pos);
        runtime.touch();
        return {
          text: "Watch your tongue! One more word like that and you'll spend the week in the cells!",
          mood: "angry",
        };
      }
    }
  }
  const transcript = history
    .slice(-24)
    .map((line) => `${line.speaker === "npc" ? actor.name : "Player"}: ${line.action ? `[${line.action}] ` : ""}${line.text}`);
  const { state } = runtime.engine;
  const animals = [...new Set((state.fauna ?? []).flatMap((group) => faunaProfile(group.speciesId)?.label.toLowerCase().replace(/ study$/, "") ?? []))];
  const lastEncounter = actor.encounters?.at(-1);
  const continuing = lastEncounter && state.clock - lastEncounter.time < 300;
  // An insult or threat gets an answer to itself: a burp or a remark on the roads beside it reads as nonsense.
  const hostile = evaluateHostileSpeech(input) !== "none";
  // Not to open on, and not twice running.
  const aside = hostile || continuing || plotBrief(runtime, actor) || !history.length || history.filter((line) => line.speaker === "npc").at(-1)?.action ? "" : dialogueInterruption(runtime, actor, history.length);
  const asked = !!history.filter((line) => line.speaker === "npc").at(-1)?.text.trim().endsWith("?");
  const turn = aside || (input.trim() && !hostile && !continuing && !situation && !plotBrief(runtime, actor) ? dialogueMove(runtime, actor, history.length, asked) : "");
  const setting = runtime.engine.world.pack.setting;
  const base = dialogueContext(runtime, actor, history.length, `${input} ${turn}`, life);
  const context = [
    situation === PHONE_CALL ? base.replace(/^In front of you:.*\n/m, "") : base,
    realLanguage && setting ? languageBrief(setting.lon, setting.lat, setting.year) : "",
  ].filter(Boolean).join("\n\n");
  // A manner sent every turn is worn every turn, so after the first reply it rests on about half of them.
  const plain = history.length >= 2 && random(state.manifest.seed, "voice-plain", actor.id, state.clock, history.length) < 0.5;
  const voice = voiceBrief(state.manifest.seed, actor, statsOf(state.manifest.seed, actor), animals, recordedLoss(runtime, actor), !!actor.figure?.real, plain, `${input} ${turn}`);
  const said = [...history.filter((line) => line.speaker === "player").map((line) => line.text), input].filter((line, i, all) => line.trim() && all.lastIndexOf(line) === i).slice(-3);
  const named = peopleNamed(runtime, actor, said, base);
  const latest = [
    situation ? `Just now: ${situation}` : "",
    turn,
    asked && !named.some((line) => line.includes("ask which")) ? "Your last line asked them something; this one does not end with a question." : "",
    ...named,
    continuing && !history.length ? "Continue from your latest firsthand exchange if relevant. Its outcome is settled." : "",
    input.trim() ? `Player says: ${input.trim().slice(0, 400)}` : "Begin with one brief spoken line to the player.",
  ].filter(Boolean).join("\n\n");
  // The voice goes after the transcript, next to the player's line, where a small model weighs it most.
  const began = Date.now();
  try {
    const { user, body } = dialogueRequest(context, { realLanguage, ...(hear && !realLanguage ? { stream: true } : {}) }, transcript, `${voice}\n\n${latest}`);
    const response = await runtime.modelFetch("/api/dialogue", {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json" },
      body,
    });
    type Reply = {
      text?: string;
      original?: string;
      language?: string;
      error?: string;
      receive?: DialogueGift;
      regard?: number;
      trespass?: "warned" | "refused" | "leaving";
      side?: "join" | "cheer" | "stop" | "leave";
      mood?: Expression;
      action?: string;
      leave?: WalkOff;
      lead?: string;
      ask?: "made" | "accepted" | "declined";
      favour?: Favour;
      trade?: boolean;
      ms?: { upstream: number; total: number };
      tokens?: { out: number; reasoning: number };
    };
    let data: Reply = {};
    if (hear && response.body) {
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      for (let buffer = "", done = false; !done; ) {
        const chunk = await reader.read();
        done = chunk.done;
        const lines = (buffer + (chunk.value ?? "")).split("\n");
        buffer = done ? "" : lines.pop()!;
        for (const line of lines.filter((l) => l.trim())) {
          const item = JSON.parse(line) as Reply & { partial?: { text: string; mood?: Expression; regard?: number; action?: string } };
          if (!item.partial) data = item;
          // A shout is rewritten whole once it is in, so its words wait for that.
          else if (shouting(runtime, actor) || (item.partial.regard ?? 0) <= -2) hear({ text: "", mood: "angry" });
          else hear(item.partial);
        }
      }
    } else data = (await response.json()) as Reply;
    // Where the wait went, in dev. `round` is the whole round trip including
    // our own server; `upstream` is the model alone. A large gap between them
    // is ours to fix; a small one is not.
    if (import.meta.env.DEV && typeof window !== "undefined" && data.ms)
      console.debug(
        `[dialogue] ${input.trim() ? "reply" : "opening"} to ${actorId} · ` +
          `round ${Date.now() - began}ms · upstream ${data.ms.upstream}ms · ` +
          `${data.tokens?.out ?? 0} out (${data.tokens?.reasoning ?? 0} reasoning)`,
      );
    if (signal?.aborted) return { text: "", aborted: true };
    if (!response.ok || data.error || !data.text?.trim()) return { text: "", error: data.error ?? "The conversation is unavailable." };
    // Whatever the model makes of it, a terrified person shouts.
    const refusing = data.trespass === "refused" && runtime.engine.trespassing(actor);
    const offended = (data.regard ?? 0) <= -2;
    if (refusing || (data.regard ?? 0) <= -3) {
      data.leave = undefined;
      data.lead = undefined;
      data.receive = undefined;
      data.trade = undefined;
      data.ask = undefined;
      data.favour = undefined;
    }
    if (shouting(runtime, actor) || refusing || offended) {
      data.text = shout(data.text);
      if (data.original) data.original = shout(data.original);
      data.mood = "angry";
    }
    // The furious have their say and go; a householder throwing you out stays put.
    else if (angerLevel(actor, runtime.engine.state.clock) === 3 && !runtime.engine.trespassing(actor)) data.leave ??= "away";
    return { text: data.text.trim(), original: data.original?.trim() || undefined, language: data.language?.trim() || undefined, action: data.action?.trim() || undefined, context: user, trespass: data.trespass, side: data.side, leave: data.leave, lead: data.lead, ask: data.ask, favour: data.favour, trade: data.trade, receive: data.receive, regard: data.regard, mood: data.mood, error: undefined };
  } catch (cause) {
    // An abort is the player closing the conversation, not a failure.
    if (cause instanceof DOMException && cause.name === "AbortError")
      return { text: "", error: undefined, aborted: true };
    return { text: "", error: "The conversation is unavailable." };
  }
}

export type DialogueReply = Omit<DialogueLine, "speaker"> & {
  leave?: WalkOff; lead?: string; ask?: "made" | "accepted" | "declined"; favour?: Favour;
  trade?: boolean; receive?: DialogueGift; regard?: number; mood?: Expression;
  trespass?: "warned" | "refused" | "leaving"; side?: "join" | "cheer" | "stop" | "leave"; ended?: boolean;
  error?: string; aborted?: boolean;
};

export function commitDialogue(runtime: Runtime, actorId: string, said: string, reply: DialogueReply) {
  if (reply.error || reply.aborted) return {};
  const trust = () => runtime.engine.state.actors.find((a) => a.id === actorId)?.trust ?? 0;
  const before = trust();
  const priorErrand = runtime.engine.state.actors.find((a) => a.id === actorId)?.errand;
  const exchange = () => {
    if (said.trim() || reply.leave || reply.ask || reply.trespass || reply.side)
      runtime.narrate([{ type: "converse", with: actorId, said: said.slice(0, 120), told: said.trim() ? reply.text.slice(0, 160) : undefined, delta: said.trim() ? reply.regard ?? 0 : 0, trespass: reply.trespass, side: reply.side, leave: reply.leave, ask: reply.ask, favour: reply.favour }]);
  };
  const gift = () => reply.receive ? runtime.narrate([{ type: "receive", from: actorId, item: reply.receive }]) : undefined;
  // Opening gifts precede a possible departure, as in the conversation modal.
  let received;
  if (!said.trim()) { received = gift(); exchange(); }
  else { exchange(); received = gift(); }
  const actor = runtime.engine.state.actors.find((a) => a.id === actorId);
  if (actor && reply.lead && !reply.leave && runtime.engine.leadPlayer(actor, reply.lead)) {
    runtime.escort(actorId);
    reply.ended = true;
    reply.action ??= "sets off, beckoning you along";
  } else if (actor?.terror?.fight) {
    reply.ended = true;
    reply.action = "raises a hand, ready to strike";
  } else if (reply.side) {
    // Said in the middle of a fight: one line, and then they act on it.
    reply.ended = true;
  } else if (actor?.errand && (actor.errand !== priorErrand || distance(actor.pos, runtime.engine.state.player.pos) > 2.5)) {
    reply.ended = true;
    reply.action = actor.activity.toLowerCase();
  }
  return { before, after: trust(), received };
}

export async function explainDialogue(line: DialogueLine, signal?: AbortSignal, send: typeof fetch = fetch) {
  if (!line.context) return { error: "This line has no context to explain." };
  try {
    const response = await send("/api/dialogue", {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json" },
      body: dialogueRequest(line.context, { realLanguage: !!line.original, explain: { dialogue: line.text, original: line.original, language: line.language } }).body,
    });
    const data = (await response.json()) as { explanation?: string; error?: string };
    return response.ok && data.explanation ? { explanation: data.explanation.trim() } : { error: data.error ?? "The explanation is unavailable." };
  } catch {
    return { error: "The explanation is unavailable." };
  }
}
