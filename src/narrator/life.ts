import { z } from "zod";
import type { Actor, HouseholdEvent } from "../core/types";
import type { Runtime } from "../runtime/session";
import { formatHistoricalYear as Y } from "../core/calendar";
import { random } from "../core/random";
import { inWords, kinWord } from "../core/concerns";
import { partners } from "../core/kin";
import { describeStats, statsOf } from "../core/stats";
import { standingOf } from "../core/standing";
import { communityProfiles } from "../content/characters/profiles/communities";
import { livelihoodById } from "../content/characters/livelihoods";
import { workplaceFor } from "../content/characters/workplace";
import { capabilitiesFor } from "../content/characters/resolve";
import { householdWays } from "../content/history/households";
import { greetingFor } from "../content/characters/greetings";
import { orderKeeper, ruled } from "../content/history/order";
import { eraAt } from "../content/history/dates";
import { amountIn } from "../content/economy/money";
import { stapleOf } from "../content/agriculture";
import { learnerArrangementFor } from "../content/households/learners";
import { loreFor } from "../content/task-lore";
import { isVisitor } from "../world/v3/rail-travellers";

/** Everything a life is written from. \`events\` are one to six standalone third-person past sentences, each at most 500 characters. */
export const wordCount = (text: string) => text.split(/\s+/u).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
const label = z.string().trim().min(1).max(160);
export const lifeOutlineSchema = z.strictObject({
  name: label, age: z.int().min(0).max(130), year: z.int().min(-1000000).max(10000),
  place: label, role: label, community: z.string().max(240),
  ties: z.array(z.string().max(240)).max(12), real: z.boolean(), about: z.string().max(1200),
  events: z.array(z.string().trim().min(8).max(500)).min(1).max(6), gap: label.optional(),
});
export const lifeStorySchema = z.object({
  paragraphs: z.array(z.string().trim().min(1).max(4000)).min(1).max(16),
  sources: z.array(z.object({
    title: z.string().trim().min(1).max(240),
    url: z.url({ protocol: /^https$/ }).max(2048).refine(url => {
      if (!URL.canParse(url)) return false;
      const link = new URL(url);
      return !link.username && !link.password;
    }),
  })).max(2),
  local: z.boolean(),
}).refine(story => {
  const n = wordCount(story.paragraphs.join(" "));
  return n >= 300 && n <= 1000;
});
export type LifeOutline = z.infer<typeof lifeOutlineSchema>;
export type LifeStory = z.infer<typeof lifeStorySchema>;

// Slots: {N} name, {s} {o} {p} pronouns, {amount}, {keeper}, {staple}. After {s} only a simple past verb, so "they" agrees.
const CHILDHOOD: Record<string, string[]> = {
  farm: [
    "let birds strip a newly sown plot while chasing a hare, and the house went short of {staple} that spring; nobody beat {o} for it, which was worse, and {s} counted seed twice before sowing ever after",
    "went into a flooded ditch after a neighbour's small child and came out with both of them breathing; the scolding for the risk lasted a week, the neighbour's gratitude lasted for good, and {s} learned which of the two mattered",
    "carried the midday food out to the far field alone for the first time, spilled half of it on the path and lied about it; the lie came out by evening and stung far worse than the spill would have",
  ],
  herd: [
    "fell asleep on watch and woke to find two animals gone, walked until long after dark to bring them back, and told nobody how far it had been; {s} slept lightly anywhere near stock ever after",
    "hand-reared an orphaned newborn animal through a cold snap against advice to let it die; it lived to breed, and after that the weak ones were handed to {o} without discussion",
    "lost a borrowed knife while out with the animals and searched the ground for two days rather than admit it; an older herder found it, kept quiet, and handed it back with a look {s} never forgot",
  ],
  forage: [
    "followed the older children past the agreed mark and came back alone after dark with a full bag; the bag earned no praise, and the fear on the adults' faces taught {o} what the mark was for",
    "ate something {s} had been told to leave alone and lay sick for two days; after that {s} became the one who checked what the small children put in their mouths",
    "found a bees' nest before anyone else and kept it secret for a private feast, got badly stung taking it, and had to be carried back; the honey was shared out anyway, and so was the story",
  ],
  market: [
    "carried a message across town for a neighbour, kept the small reward a secret and spent it on sweet food; the neighbour mentioned it at the door, and {s} learned how fast word travels along a street",
    "broke a household pot {s} had been told not to carry and blamed a dog; nobody believed it, and {s} ran errands for a neighbour for a month to pay for a new one",
    "stood up to a bigger child who was taking the smaller ones' food, lost the fight badly, and won the street; the smaller ones followed {o} about for a year",
  ],
  school: [
    "took the blame for a classmate's broken window rather than name the friend who did it, and paid for the glass out of errand money over a whole winter; the friend never thanked {o}, and {s} never told",
    "came top of the class in arithmetic and watched the prize go to a child whose father knew the teacher; {s} distrusted prizes, and wanted them, ever after",
    "skipped school for a week to earn money carrying for a market trader, was found out by a teacher who came to the house, and was made to choose; {s} went back, and kept the Saturday job",
  ],
};
const CHORES: Record<string, string> = {
  farm: "scaring birds off the seed, carrying water to the field and minding anything smaller",
  herd: "keeping the young animals from straying, fetching water and fuel, and learning each beast by sight",
  forage: "carrying, fetching water and firewood, and learning which plants were food by being handed them",
  market: "running messages, fetching water and minding the door when an adult stepped out",
  school: "school in the mornings and errands for the house after it",
};
const LEARNED = [
  "the first job trusted to {o} alone came back refused, and {s} did it over twice after dark before it passed, which is how {s} learned that nearly right meant wrong",
  "{s} proved quicker than the others and said so, which earned a year of the dullest tasks and a lasting habit of letting the work speak first",
  "{s} ran off once in the first hard winter and came back the next morning of {p} own accord; nobody mentioned it again, which {s} took as the first kindness of {p} working life",
  "{s} learned most by watching one older worker's hands and saying nothing, and kept to that person's order of steps for good",
];
const BOUND = [
  "{s} learned to read the mood of the house from the sound of a door, and once took a beating meant for a younger worker by claiming the fault, which the younger one never forgot",
  "{s} worked out early which tasks were watched and which were not, and did the unwatched ones just as well, out of a pride nobody had asked for and nobody could take away",
  "hid part of {p} own ration through a season of short food to keep a weaker worker on their feet, knowing what discovery would cost; it was never discovered, and the other one lived",
  "was offered a chance to run during a journey and did not take it because of who would have been punished in {p} place; {s} turned that choice over for years without regretting it",
];
/** A turning point in the work, two to a trade; the last row answers for any work at all. */
const TRADES: [RegExp, string, string][] = [
  [/herd|shepherd|drover|pastoral|nomad|cowhand|goat|cattle|camel|reindeer/i,
    "lost a third of the animals in {p} charge to one night of hard weather after bringing them down a day late to finish a private errand; {s} worked two seasons for nothing to make it good, and never kept stock out late again",
    "tracked a strayed breeding animal for three days onto ground claimed by another family and got it back by trading away {p} own good knife; its young were worth ten knives, and both families remembered who had walked in unarmed"],
  [/farm|peasant|plough|cultiv|grower|gardener|crofter|tenant|planter|field/i,
    "sowed the best plot a fortnight ahead of the neighbours on a warm spell, against every older voice, and a late cold killed the lot; the re-sowing cost {amount} in borrowed seed, repaid at harvest with a share on top",
    "caught a neighbour shifting a boundary marker by a pace and, instead of going to {keeper}, moved it back in daylight with witnesses standing by; the neighbour stayed civil afterwards, and the marker never moved again"],
  [/fish|whal|oyster|boatman|ferry/i,
    "stayed out for a second cast with weather coming because the first had been empty and there was a debt at home; the catch was the best of that year, the boat was holed coming in, and the repair ate every bit of the gain",
    "cut loose a full net to free a man tangled in it and going under; the man lived, the net was most of a season's work, and {s} mended borrowed gear for months without once being asked to regret it"],
  [/forag|hunt|gather|trapper|fowler/i,
    "led the camp two days' walk to a stand {s} had found alone and promised was ripe, and animals had stripped it; people went hungry on {p} word, and a full round of seasons passed before anyone followed {o} again",
    "wounded a large animal near dusk and chose to follow the blood through the night rather than lose it; the meat fed everyone for days, and the cold of that night settled in {p} knee for good"],
  [/weav|dye|spin|tailor|seamstress|fuller|cloth|draper|textile|silk|embroider/i,
    "rushed a large order to finish before a festival and let it dry too fast; it came out streaked, the buyer refused it, and the loss of {amount} meant a winter of plain work for other people's customers",
    "unpicked three days of {p} own work after spotting one fault near the start that no buyer would have seen; the piece went out late and perfect, and that buyer brought every order to {o} afterwards"],
  [/smith|founder|forge|metal|armou?rer|cutler|farrier|tinker/i,
    "poured before the mould was dry to catch up on a late order, and it burst; the burn on {p} forearm healed badly, the order went to a rival, and {s} never hurried a pour again, whoever was waiting",
    "refused to put {p} mark on a tool made from poor stock that a customer had supplied to save money; the customer took the job elsewhere, the tool broke within the month, and the story did more for {o} than a year of good work"],
  [/mason|carpent|build|thatch|roof|brick|joiner|plaster|shipwright/i,
    "told an owner that a wall {s} had been hired to raise would not stand on that ground, and lost the job to someone who said it would; it came down in the second wet season, and {s} got the rebuilding at {p} own price",
    "fell from a height at work, broke a leg, and spent the laid-up months learning to reckon lengths and loads; {s} came back slower on a ladder and the one everybody asked before they cut"],
  [/bak|brew|cook|butcher|miller|innkeep|tavern|vintner|publican|confection|grocer/i,
    "sold a batch {s} suspected had turned, to cover a debt, and several customers were sick; {s} went to each door and gave back what they had paid, and the ones who stayed loyal were the ones {s} had faced",
    "kept selling {staple} at the old price through a dear season when everyone else raised it, and ran through {p} savings doing it; the street remembered, and {p} custom doubled when times eased"],
  [/merchant|trader|pedlar|peddler|shop|seller|vendor|hawker|broker|dealer|monger|chandler/i,
    "gave goods on trust to a buyer with a good name who then left the district; the loss was {amount}, it took two years of thin margins to cover, and after that {s} lent to people, never to reputations",
    "bought a whole load cheap from a seller in a hurry, guessed it was stolen, and took it anyway; {keeper} came asking within the week, and giving it up cost {o} the money and a season of sidelong looks"],
  [/physician|doctor|nurse|midwife|heal|apothecar|surgeon|herbalist|shaman/i,
    "sat three nights with a feverish child the family had given up on, cooling it and getting water into it a spoonful at a time; the child lived, and from then on {s} was sent for in the night, paid or not",
    "treated a man for the wrong complaint for a week before seeing the mistake, and he died; nobody blamed {o} aloud, and {s} began asking twice as many questions before touching anyone"],
  [/priest|monk|nun|cleric|imam|rabbi|vicar|pastor|sexton|diviner|temple|shrine|friar/i,
    "stumbled over the words of a rite at a burial in front of everyone and had to begin again; the family took it for a bad sign, and {s} spent the next year learning every rite until {s} could say them half asleep",
    "gave a night's shelter to someone the community wanted turned away, saying the obligation left no room to choose; it cost {o} gifts and goodwill for a season, and the same people later sent the desperate to {p} door"],
  [/clerk|scribe|notary|account|secretar|book-?keep|registrar|teller|record/i,
    "found an error in a superior's count that hid a shortfall and had to choose between copying it and flagging it; {s} flagged it, was moved to worse duties for a year, and was proved right when the shortfall came out",
    "miscounted a consignment in a hurry and signed for more than had arrived; the difference, {amount}, came out of {p} own keep, and {s} counted everything twice and aloud from then on"],
  [/soldier|guard|watch|warrior|militia|legion|sentry|constable|police|officer/i,
    "held a post alone through a night when the two others slipped off, more from fear of punishment than from courage; nothing came, the others were punished, and after that {s} was trusted with things that mattered",
    "froze the first time weapons were drawn in earnest, and an older man took a wound covering {o}; {s} carried that man's kit for the rest of the season without being asked and never froze again"],
  [/servant|maid|domestic|footman|butler|housekeeper|groom|porter|attendant/i,
    "took the blame for a breakage that was the doing of a child of the house, expecting thanks, and got a deduction of {amount} instead; the child remembered, and years later spoke up for {o} when it counted",
    "found something valuable left where only {s} would come across it, guessed it was a test, and handed it over without comment; after that the keys and the errands involving money came to {o}"],
  [/sailor|seaman|mariner|deckhand|ship|captain|pilot|navigator/i,
    "went over the side in a blow and was hauled back on a line by a shipmate {s} had quarrelled with; they shared a mess after that, and {s} never again went on deck in weather without a line",
    "signed on for one voyage to clear a family debt and stayed for six; the debt was paid on the second, and what kept {o} at sea was being good at something for the first time"],
  [/carter|carrier|driver|muleteer|teamster|courier|messenger|railway|conductor|coach/i,
    "took a short cut with a heavy load to save half a day and lost it at a bad crossing; making good the {amount} took a year of extra trips, and {s} added half a day to every promise afterwards",
    "carried a stranger's sealed package a long way on a handshake, was offered double by a third party to open it, and refused; the stranger turned into a steady source of work for years"],
  [/teacher|tutor|schoolm|professor|lecturer|scholar/i,
    "told a family that their favoured child had no head for the lessons and their overlooked one did, and they withdrew both; the overlooked one came back alone a year later and became the pupil {s} was proudest of",
    "struck a pupil in anger once, saw the whole room go still, and never raised a hand again; the lessons got slower and, by {p} own account, better"],
  [/magistrate|judge|headman|chief|mayor|reeve|steward|noble|lord|elder|governor|official|bailiff|lawyer/i,
    "ruled against a kinsman in a boundary dispute because the witnesses left no doubt; the kinsman's house did not speak to {p} house for three years, and that ruling was why strangers brought {o} their quarrels",
    "let a collection fall short in a hungry season rather than strip the poorest houses, and answered for the difference, {amount}, personally; it bought {o} a loyalty that no order could have"],
  [/miner|quarry|collier|digger/i,
    "went back into a working after a fall to bring out a man pinned by the leg, with the roof still dropping stones; both came out, and the sound of timber creaking made {o} look up for the rest of {p} life",
    "followed a seam the others had written off, and it paid; the share, {amount}, was the most {s} had ever held at once, and most of it went on a debt that was not {p} own"],
  [/potter|cooper|tanner|cobbler|shoemak|basket|turner|carver|glass|jewel|saddler|wheelwright|printer|craft|artisan/i,
    "spoiled a full batch by trusting a new material that a pedlar swore by; the loss was {amount}, and {s} tried everything on a single piece first from then on",
    "copied a rival's best-selling pattern closely enough to be accused of it in the street, and answered by making something plainly {p} own; it sold worse for a year and then outsold both"],
  [/./,
    "took on a job that a more experienced hand had refused as too much for one person, and finished it alone and late; the pay was ordinary, but the hard jobs were offered to {o} first after that, and {s} took most of them",
    "spoke first when the workers objected to pay being held back, while the others would only stand behind {o}; the holding back stopped, the better post went to someone quieter, and {s} said {s} would do the same again"],
];
const UNION = [
  "the two of them had known each other by sight for years before either said a word about it",
  "{N} leaned on {p} partner's steadiness from the start, and more than {s} admitted",
  "they quarrelled through the first year over whose kin came first and settled it by taking turns",
  "{s} had expected to marry later, or not at all, and was surprised to be glad of it",
];
const WIDOWED = [
  "kept the household going alone rather than move in with kin, which cost {o} sleep for a year and bought {o} a say in everything afterwards",
  "worked straight through the mourning without speaking of it, and only afterwards let the house see how much had gone",
  "took over the tasks the dead had always done without being asked, and found out one by one how many there had been",
];
const BAD: Record<string, string> = {
  drought: "the rains failed and the {staple} came in thin", blight: "blight took most of the {staple}", flood: "floodwater sat on the fields past sowing time",
  hail: "hail flattened the standing crop days before harvest", murrain: "sickness went through the animals and half were lost", pasture: "the grass gave out early and the animals came through the winter as bones",
  scarcity: "game and wild food were scarce for a whole round of seasons", slack: "work dried up for most of the year", prices: "prices turned and what the household sold fetched half of what it had",
  illness: "illness kept a working adult of the house in bed through the busy season", injury: "an injury took a working adult of the house off the job for months",
};
const TURNS: Record<string, [lead: string, ...after: string[]]> = {
  fire: ["the family's house caught fire",
    "the people and the tools were got out and nearly everything else was lost, the family slept at a neighbour's for a season, and the debt of that shelter was still being repaid in small favours years later",
    "the stores went with it, the family ate on credit until the next season, and a little was kept hidden outside the house from then on"],
  robbed: ["the house was robbed",
    "what went was worth {amount}, {keeper} found nobody, and the family went on greeting the person it suspected as if nothing had happened",
    "the thieves took what could be carried while everyone was out, a neighbour's warning came an hour too late, and after that someone was always left at home"],
  "bad-year": ["",
    "the family borrowed {amount} from kin to get through, and paying it back shaped the next two years",
    "the one good thing the house owned was sold to buy {staple}, and it was never replaced",
    "the house ate once a day through the lean months, and its stores were measured out with care ever after"],
  "good-year": ["everything came right for the house at once",
    "what was owed was cleared with {amount} over, and the surplus went on tools and repairs instead of show",
    "there was an argument over whether to feast or to save, saving won, and that reserve carried the house through the next bad season"],
  moved: ["the household moved to {place}{from}",
    "it arrived knowing nobody, and the first neighbours to lend a tool were remembered for it long after",
    "it came with what could be carried, and years passed before anyone there stopped calling it the new household"],
  inherited: ["{heir}", "with it came the debts, the obligations to neighbours and the expectation that nothing important would change"],
  built: ["the family built the house it lived in", "the work took every spare day of a year and a good deal of borrowed labour, which was repaid a day at a time for long after"],
};
const KIN: Record<string, string> = { son: "brother", daughter: "sister", wife: "mother", husband: "father" };
const TIE_ORDER = ["partner", "child", "parent", "parent-in-law", "child-in-law", "ritual-kin", "master", "apprentice", "servant", "friend", "co-resident"];
const an = (word: string) => (/^[aeiou]/i.test(word) ? "an " : "a ") + word;
const STAYS = { son: "a bride to move into her husband's family's house", daughter: "a husband to move into his wife's family's house", none: "a new couple to set up a house of its own" };
const LIVING: Record<string, [by: string, care: string]> = { market: ["buying and selling", "the price of food"], farm: ["what their own fields gave", "the state of the standing crop"], herd: ["their animals", "the grass"], forage: ["what could be hunted and gathered", "where the food was that month"] };
const SETTLED = { village: "a village small enough that everyone knew whose child was whose", city: "a city large enough that a stranger could pass a whole day unnoticed", port: "a port where strangers and their goods came and went with every ship", farm: "a single holding a long walk from its nearest neighbours", camp: "a camp that moved when the food did" };
const GREETING: Record<string, string> = { bow: "a bow", "fist-salute": "a fist held in the other palm", palms: "palms pressed together", salaam: "a hand to the chest and a word of peace", doff: "a lifted hat", curtsy: "a curtsy", clap: "a soft clap of the hands", "raise-hand": "a raised hand" };
/** Clauses joined into as few sentences as hold them, each under the 500-character cap and localLife's 90-word clip. */
const pack = (clauses: string[]) => clauses.reduce<string[]>((out, clause) => {
  const last = out.at(-1);
  if (last && last.length + clause.length + 2 <= 480 && wordCount(`${last}; ${clause}`) <= 88) out[out.length - 1] += `; ${clause}`;
  else out.push(clause);
  return out;
}, []);
/** One sentence, capitalised and stopped, cut at a clause if it runs past 500 characters. */
const sentence = (text: string) => {
  const t = text.trim().replace(/[.;,!\?\s]+$/, "");
  let cut = t;
  if (t.length > 499) {
    const trimmed = t.slice(0, 499).replace(/[;,][^;,]*$/, "");
    cut = trimmed.length >= 8 ? trimmed : t.slice(0, 499).replace(/\s+\S*$/, "") || t.slice(0, 499);
  }
  return cut ? cut[0].toUpperCase() + cut.slice(1) + "." : "";
};
const ABBREV = /(?:^|\s)(?:[A-Za-z]|Mr|Mrs|Ms|Mx|Dr|Prof|Rev|Hon|Sr|Jr|St|Ste|Mt|Ft|Gen|Col|Capt|Lt|Sgt|Maj|Adm|Gov|Sen|Rep|Pres|Fr|Br|No|Vol|Ch|Fig|vs|etc|ca|fl|ed|al|(?:[A-Za-z]{1,4}\.)+[A-Za-z])\.$/i;
function splitAbout(raw: string): string[] {
  const merged: string[] = [];
  for (const part of raw.trim().split(/(?<=[.!?])\s+/).filter(Boolean)) {
    const prev = merged.at(-1);
    if (prev && (ABBREV.test(prev) || /^[a-z]/.test(part) || sentence(prev).length < 8) && prev.length < 480) {
      merged[merged.length - 1] = `${prev} ${part}`;
    } else {
      merged.push(part);
    }
  }
  if (merged.length > 1 && sentence(merged[merged.length - 1]).length < 8 && merged[merged.length - 2].length + merged[merged.length - 1].length + 1 <= 495) {
    const tail = merged.pop()!;
    merged[merged.length - 1] += ` ${tail}`;
  }
  return merged;
}

// The longest fixed run of each written memory, enough to know the sentence again once its names are filled in.
const PERSONAL = [...Object.values(CHILDHOOD).flat(), ...BOUND, ...TRADES.flatMap(([, a, b]) => [a, b]), ...Object.values(TURNS).flatMap(([, ...after]) => after)]
  .map((text) => text.split(/\{\w+\}/).sort((a, b) => b.length - a.length)[0]);
/** Whether a line of a life is something that happened to this person, not a fact about the place. */
export const personalMemory = (line: string) => PERSONAL.some((part) => line.includes(part));

export function lifeOutline(runtime: Runtime, actor: Actor): LifeOutline {
  const { state, world } = runtime.engine;
  const setting = world.pack.setting;
  const seed = actor.identity?.seed ?? state.manifest.seed;
  const year = setting?.year ?? world.pack.year, place = setting?.location ?? world.pack.name;
  const age = Math.max(0, Math.round(actor.age ?? 30)), born = year - age;
  const roll = (...k: (string | number)[]) => random(seed, "life", actor.id, ...k);
  const pick = <T,>(list: readonly T[], ...k: (string | number)[]) => list[Math.floor(roll(...k) * list.length)];
  const drawn = actor.gender?.pronoun === "they" ? undefined : actor.origin?.sex ?? actor.appearance?.physique?.sex;
  const sex = drawn === "female" || drawn === "male" ? drawn : undefined;
  const N = actor.origin?.namePersonal ?? actor.name;
  const words: Record<string, string> = sex === "female" ? { s: "she", o: "her", p: "her" } : sex === "male" ? { s: "he", o: "him", p: "his" } : { s: "they", o: "them", p: "their" };
  const ways = setting && householdWays(setting, actor.role);
  const modern = year >= 1950, pool = modern && ways?.living !== "forage" ? "school" : ways?.living ?? "market";
  const coined = !!setting && capabilitiesFor(setting).has("coinage");
  const learn = learnerArrangementFor(setting), law = orderKeeper(setting), keeper = law.who;
  const say = (text: string, key: string, more: Record<string, string> = {}) => {
    const sum = coined ? 20 + 10 * Math.floor(roll(key, "sum") * 8) : 3 + Math.floor(roll(key, "sum") * 7);
    const all: Record<string, string> = { N, ...words, place, keeper, staple: (setting && stapleOf(setting)) || "food", amount: setting ? amountIn(setting, sum, coined) : "a season's earnings", ...more };
    return text.replace(/\{(\w+)\}/g, (_, slot: string) => all[slot] ?? "");
  };
  const everyone = [state.player, ...state.actors];
  const ties = (actor.relations ?? [])
    .flatMap((r) => { const other = everyone.find((a) => a.id === r.other); return other && other.id !== actor.id && other.kind === "human" && !other.dead ? [{ kind: r.kind, other }] : []; });
  for (const other of everyone)
    if (other.id !== actor.id && other.kind === "human" && !other.dead && partners(actor, other) && !ties.some((t) => t.kind === "partner" && t.other.id === other.id))
      ties.push({ kind: "partner", other });
  ties.sort((a, b) => TIE_ORDER.indexOf(a.kind) - TIE_ORDER.indexOf(b.kind));
  const standing = standingOf(state.manifest.seed, actor);
  const unfree = standing ? !standing.free : actor.origin?.standing === "unfree";
  const visitor = isVisitor(actor.id), real = !!actor.figure?.real;
  const community = communityProfiles.find((p) => p.id === actor.origin?.profile)?.label.split(",")[0].replace(/.*fallback.*/i, "") ?? "";
  const work = livelihoodById(actor.origin?.livelihood ?? "");
  const lore = loreFor(setting, actor.origin?.community, [{ trade: /./ }, ...(work ? [{ workplace: work.workplace ?? workplaceFor(work.activity) }] : [])], `${work?.label ?? ""} ${work?.activity ?? ""} ${actor.role}`, 1)[0];
  const wedding = ways && `people in ${place} expected a woman to marry between ${ways.marries.female[0]} and ${ways.marries.female[1]} and a man between ${ways.marries.male[0]} and ${ways.marries.male[1]}, and ${STAYS[ways.stays]}`;
  const schooling = learn && `children in ${place} began learning a trade between the ages of ${learn.ages[0]} and ${learn.ages[1]}, ${learn.term ? `bound for ${learn.term} years in a master's house` : "at home from the adults of the family"}`;
  const penalty = (p: string) => ({ compensation: "compensation paid to the injured side", fine: "a fine", shaming: law.shaming ?? "public shaming", beating: law.beating ?? "a beating", labour: "forced labour", confinement: "confinement", exile: "being sent away" })[p] ?? p;
  const staple = setting && stapleOf(setting), living = LIVING[ways?.living ?? "market"];
  /** The setting close around this person, as clauses: true of the place and date, so safe for a real figure too. */
  const around = [
    actor.figure?.tie ? `in ${Y(year)} ${N} was ${state.player.name}'s ${actor.figure.tie}` : "",
    `${staple ? `${staple} was a familiar food in ${place} in ${Y(year)}. For` : `in ${place} in ${Y(year)}, for`} families who lived by ${living[0]}, ${living[1]} was the first thing a neighbour asked about and the last thing anyone joked about`,
    `${keeper} kept order in ${place}, and a wrong taken that far was most often answered with ${law.penalties.slice(0, 2).map(penalty).join(" or ")}, so people there settled what they could between themselves before anyone else heard of it`,
    say(`a debt between neighbours in {place} was reckoned in sums such as {amount}${coined ? "" : ", since nobody there dealt in coin"}, and a household's name for paying what it owed counted for as much as anything it kept under its roof`, "around"),
    wedding ? `${wedding}${ways.stays === "none" ? "" : `, with the ${ways.heir} of those who stayed keeping the house`}${ways.wives > 1 ? ", and a man of means might keep more than one wife" : ""}` : "",
    schooling && !modern ? `${schooling}${ways?.leaves ? `, and the young who left home went ${ways.leaves(undefined)}` : ""}, so most people there were doing the work of their lives well before they were grown` : "",
    modern && ways?.living !== "forage" ? `young people in ${place} spent years in school before entering paid work or further study, and formal qualifications mattered alongside family ties whenever a post opened` : "",
    setting ? `${place} was ${SETTLED[setting.settlement]}, and ${ruled(setting) ? "it answered to a ruler who could count its households, call up its men and take a share of what they grew or earned" : `it answered to no ruler who could count its households, so what the community decided in the open was the only law anyone there answered to`}` : "",
    `${Y(year)} fell in what later generations called the ${eraAt({ year }).label.toLowerCase()}, though nobody in ${place} had that name for their own time; ${(setting ? !capabilitiesFor(setting).has("writing") : year < -3000) ? "nothing was written down there, agreements were made aloud in front of witnesses, and a good memory was a public trust" : year >= 1900 ? "agreements that mattered there were written down and signed, and a signature could be held against a person for years" : "writing was known there, but most agreements between neighbours were still made aloud in front of witnesses"}`,
    setting ? `people there greeted one another with ${GREETING[greetingFor(setting, sex === "female")] ?? "a nod"}, and how deep or how brief it was told a stranger at once where each of them stood` : "",
  ].filter(Boolean);
  const outline = (events: string[], about: string): LifeOutline => ({
    name: actor.name, age, year, place, role: actor.role, community, ties: ties.slice(0, 6).map((t) => `${kinWord(t.kind, t.other).replace("co-resident", "housemate").replace("ritual-kin", "ritual kin")} ${t.other.name}`),
    real, about, events: events.map(sentence).filter((e) => e.length >= 8).slice(0, 6),
    ...(actor.origin?.livelihood && work && (!lore || lore.id.startsWith("lore.general.")) ? { gap: actor.origin.livelihood } : {}),
  });
  // A real person gets the day's brief and the setting around them, and nothing made up.
  if (real) {
    const settingEvents = pack(around);
    const rawTold = splitAbout(actor.figure?.about ?? "");
    const validTold = [...new Set(rawTold.map(sentence).filter((e) => e.length >= 8))];
    const shortTold = rawTold.filter((e) => sentence(e).length < 8).map(sentence).filter(Boolean).join(" ");
    const maxTold = Math.min(2, Math.max(1, 6 - settingEvents.length));
    const told = validTold.length <= maxTold ? validTold : [
      validTold[0],
      ...(maxTold > 1 ? [validTold.slice(1).join(" ")] : []),
    ];
    const aboutRaw = [sentence(`${actor.name}, ${actor.role}, was a real person, met here as of ${world.pack.date}`), shortTold].filter(Boolean).join(" ");
    const aboutLine = aboutRaw.length > 1200 ? aboutRaw.slice(0, 1200).replace(/\s+\S*$/, "") : aboutRaw;
    const life = outline([...told, ...settingEvents], aboutLine);
    const realSpare = [
      modern
        ? `news in ${place} in ${Y(year)} moved quickly through broadcasts, print and conversation, yet what mattered in one neighbourhood could still pass unnoticed in the next`
        : `news in ${place} in ${Y(year)} travelled by road, post and market, so what reached one quarter could still be rumour in the next`,
      `households in ${place} judged a neighbour by how reliably work was finished, debts were met and kin were stood by`,
      `ordinary days in ${place} followed the light, the weather and the calendar of work and public gatherings`,
      `standing in ${place} in ${Y(year)} rested on reputation, occupation and the company kept in public`,
      `public business in ${place} mixed formal rules with local habit, and knowing whom to address mattered as much as any written or spoken rule`,
      `neighbours in ${place} kept track of who had lived there longest and whose word carried weight when a dispute arose`,
      `${coined ? `seasons in ${place} set the pace of prices, travel and hiring` : `seasons in ${place} set the pace of food, travel and work`}, and households planned around the lean months ahead`,
    ];
    for (const clause of realSpare) {
      if (wordCount(localLife(life).paragraphs.join(" ")) >= 300) break;
      if (life.events.length < 6) {
        life.events.push(sentence(clause));
        continue;
      }
      const short = life.events
        .map((e, i) => [e.length, i] as const)
        .filter(([length, i]) => i >= told.length && length + clause.length + 2 <= 499 && wordCount(`${life.events[i]} ${clause}`) <= 88)
        .sort((a, b) => a[0] - b[0])[0];
      if (short) life.events[short[1]] = sentence(`${life.events[short[1]].slice(0, -1)}; ${clause}`);
    }
    return life;
  }

  const household = state.households?.find((h) => h.id === actor.householdId);
  const history = visitor ? [] : household?.history ?? [];
  const headId = actor.id.replace(/-member-\d+$/, "");
  const toHead = (actor.relations ?? []).filter((r) => r.other === headId).map((r) => r.kind);
  const isHead = !!household && headId === actor.id, isSpouse = toHead.includes("partner"), isChild = toHead.includes("parent");
  const parents = ties.filter((t) => t.kind === "parent");
  const when = (e: HouseholdEvent) => `In ${Y(e.year)}, ${e.year < born ? `before ${N} was born` : e.year < born + 4 ? `before ${N} could remember` : `when ${N} was ${e.year - born}`},`;
  const spouse = (e: HouseholdEvent) => /^(wife|husband|partner)$/.test(e.as ?? ""), child = (e: HouseholdEvent) => e.as === "son" || e.as === "daughter";
  type Dated = { at: number; text: string; kind?: string; rank?: number };
  const turns = [...history].reverse().flatMap<Dated>((e) => {
    if (e.kind === "died") {
      // The record names the dead by what they were to the householder, as recordedLoss in dialogue.ts reads it.
      const who = !e.as ? (e.name ? `${e.name}, of the same household,` : "") : isHead && spouse(e) ? `${words.p} ${e.as}${e.name ? ` ${e.name}` : ""}`
        : isChild && KIN[e.as] && (child(e) || parents.length === 1) ? `${words.p} ${KIN[e.as]}${e.name ? ` ${e.name}` : ""}` : "";
      if (!who || e.year < born + 4) return [];
      const after = isHead && age - (year - e.year) >= 16 ? `${N} ${pick(WIDOWED, "widowed")}` : e.year - born < 9 ? `${N} was told little and pieced it together from what the adults stopped saying` : `${N} took on a share of that person's work the same season, earlier than anyone would have chosen`;
      return [{ kind: e.kind, at: e.year, rank: 2e7 + e.year, text: say(`${when(e)} ${who} died${e.cause ? ` (${e.cause})` : ""}, and ${after}`, "died") }];
    }
    const turn = TURNS[e.kind];
    if (!turn) return [];
    const lead = e.kind === "bad-year" ? BAD[e.as ?? ""] ?? "the house had a bad year" : turn[0];
    return [{ kind: e.kind, at: e.year, rank: (/year|fire|robbed/.test(e.kind) ? 1e7 : 0) + e.year, text: say(`${when(e)} ${lead}; ${pick(turn.slice(1), e.kind, e.year)}`, e.kind + e.year, { from: e.name ? ` from ${e.name}` : "", heir: isHead ? `the house came down to ${N} from ${words.p} ${e.as ?? "parent"}` : `the house passed to the head of the household from the ${e.as ?? "parent"} who had kept it` }) }];
  }).sort((a, b) => b.rank! - a.rank!).filter((t, n, all) => all.findIndex((x) => x.kind === t.kind) === n);
  // Deaths first, then the latest hard or good turn, then how the house was come by.
  const turn = (n: number): Dated | undefined => turns[n];

  const ca = Math.min(age - 1, 6 + Math.floor(roll("child-at") * 5));
  const la = Math.min(age, modern ? 15 + Math.floor(roll("learn-at") * 3) : (learn?.ages[0] ?? 10) + Math.floor(roll("learn-at") * ((learn?.ages[1] ?? 14) - (learn?.ages[0] ?? 10) + 1)));
  const t0 = Math.max(17, la + 3);
  const ta = Math.min(age - 1, t0 + Math.floor(roll("trade-at") * Math.max(1, (age - t0) / 2)));
  const tb = Math.min(age - 1, ta + 1 + Math.floor(roll("trade-next") * Math.max(1, age - ta - 1)));
  const trade = TRADES.find(([match]) => match.test(`${actor.origin?.livelihood ?? ""} ${actor.role}`))!;
  const flip = roll("trade") < 0.5 ? 1 : 2;
  const childhood: Dated = { at: born + ca, text: say(`At ${ca} ${N} ${pick(CHILDHOOD[pool], "childhood")}`, "childhood") };
  const chores: Dated = { at: born + Math.min(age, 5), text: say(`By ${Math.min(age, 5 + Math.floor(roll("chores") * 3))} ${N} had regular work, ${CHORES[pool]}, and was proud enough of it to complain loudly when a smaller child was given the same job`, "chores") };
  // Only a craft or a shop bound its learners by a term, and not girls where the custom kept them out.
  const settled = !!learn?.term && !unfree && !modern && /weav|smith|mason|bak|merchant|potter/.test(trade[0].source) && !(sex === "female" && !learn.girls);
  const master = ties.find((t) => t.kind === "master")?.other.name;
  const began = unfree ? `From about ${la} the work of the house was laid on ${N} with no say in the matter`
    : master ? `At ${la} ${N} went into ${master}'s house to learn the work`
    : modern || !schooling ? `At ${la} ${N} started at the bottom of the work`
    : settled ? `${schooling}, and ${N} went at ${la}`
    : learn?.term ? `From about ${la} ${N} learned the work at home from the adults who did it`
    : `${schooling}, and ${N} began at ${la}`;
  const learning: Dated = { at: born + la, text: say(`${began}; ${pick(unfree ? BOUND.slice(0, 2) : LEARNED, "learned")}`, "learned") };
  const worked = (n: number, when = ta): Dated => ({ at: born + when, text: say(`At ${when} ${N} ${unfree ? BOUND[1 + n] : trade[n]}`, "trade" + n) });
  const partner = ties.find((t) => t.kind === "partner")?.other;
  const wed = isHead || isSpouse ? history.filter((e) => (e.kind === "wed" || e.kind === "joined") && spouse(e)).at(-1) : undefined;
  const births = wed ? history.filter((e) => e.kind === "born" && child(e) && (isHead || e.year >= wed.year)) : [];
  const lost = wed ? history.filter((e) => e.kind === "died" && child(e) && (isHead || e.year >= wed.year)).length : 0;
  const union: Dated | undefined = wed || partner ? { at: wed?.year ?? year - 0.7, text: say([
    wed ? `${wedding ? `${wedding}; in` : "In"} ${Y(wed.year)}${wed.year - born >= 12 ? `, at ${wed.year - born},` : ""} ${N} ${wed.kind === "wed" ? "married" : "set up house with"} ${partner?.name ?? an(wed.as!)}` : `By ${Y(year)} ${N} had made a household with ${partner!.name}`,
    births.length > 1 ? `, and between ${Y(births[0].year)} and ${Y(births.at(-1)!.year)} ${inWords(births.length)} children were born to them${lost ? `, of whom ${inWords(Math.min(lost, births.length))} died young` : ""}` : births.length ? `, and in ${Y(births[0].year)} a child was born to them${lost ? ", who died young" : ""}` : "",
    `; ${pick(UNION, "union")}`,
  ].join(""), "union") } : undefined;
  const custom: Dated | undefined = wedding ? { at: year - 0.2, text: `${wedding}, ${age < 13 ? `so where ${N} would one day live had an answer long before ${words.s} could hold an opinion on it` : `and by ${age} ${N} had heard that expectation said aloud more than once`}` } : undefined;
  const lessons: Dated | undefined = schooling && !modern ? { at: year - 0.3, text: `${schooling}, and the household already spoke of that as settled for ${N}` } : undefined;
  const moved = history.some((e) => e.kind === "moved" && e.year > born);
  const birth: Dated = { at: born, text: `${N} was born in ${Y(born)}${moved ? "" : ` in ${place}`}${parents.length ? ` to ${parents.map((t) => t.other.name).join(" and ")}` : ""}${household ? `, into a household of ${inWords(household.members.length)}` : ""}` };
  const carer = (parents[0] ?? ties[0])?.other.name ?? "one person in the house";
  const baby: Dated[] = [
    `In the first month ${N} ran a fever that kept the whole house awake for three nights, and a neighbour sat up with ${words.o} so the others could sleep; the fever broke on the fourth morning, and that neighbour was treated as family afterwards`,
    `As a baby ${N} would settle for nobody but ${carer}, which rearranged that person's days and the whole household's work around a sleeping child`,
    `The name was settled only after a week of argument in the house about whom it should honour, and the losing side went on using a pet name for ${N} that looked likely to stick`,
  ].map((text, i) => ({ at: born + 0.1 + i / 10, text }));
  const fed: Dated = { at: born + 0.5, text: say(age < 1 ? "In " + Y(year) + " {N} was still at the breast, and the first solid food waiting for {o} was {staple}, mashed fine and tested on an adult's tongue, as for every child in {place}" : "{N} was weaned onto {staple}, mashed fine and tested on an adult's tongue first, as every child in {place} was, and took to it " + pick(["greedily", "slowly and with suspicion"], "weaned"), "fed") };
  const first = roll("baby") < 0.5 ? 0 : 2;

  const stats = statsOf(state.manifest.seed, actor), kid = ties.find((t) => t.kind === "child")?.other;
  const hopes = age < 3 ? ["what the house wanted for {N} was plain enough, that {s} come through the first winters, grow strong enough to be useful and be spared the worst of whatever the next bad year brought, and every decision about food and sleep in those months was made around that"]
    : age < 13 ? [`{N} wanted, more than anything, to be allowed to ${{ farm: "go out to the far fields with the grown workers", herd: "take the animals out alone", forage: "go past the mark with the older ones", market: "carry money on an errand alone", school: "walk to school and back without an older child" }[pool]}, and had begun doing small jobs unasked, and making sure they were noticed, to prove {s} could be trusted with it`]
    : unfree ? ["{N} wanted what could not be said aloud in that house, a day that belonged to {o} alone, and kept the wish alive by counting, privately, every small thing done by {p} own choice"]
    : age < 20 ? [
      ...(ways?.leaves && !visitor ? [`{N} wanted to leave home ${ways.leaves(sex)}, and was working out how to say so in a house that still needed {p} hands, rehearsing the words on errands and losing {p} nerve at the door`] : []),
      "{N} wanted to be counted as a grown worker and fed or paid as one, bristled at every errand that was really a child's, and had started taking on the heaviest jobs unasked to settle the question",
    ]
    : age >= 60 ? [
      "{N} wanted to hand the work on to someone who would do it properly, had not yet said aloud who that was, and watched the younger ones at their tasks more closely than they realised",
      "{N} wanted to stay useful for as long as {p} hands allowed, resented being told to sit down, and got up earlier than anyone in the house to have something finished before the argument could start",
    ]
    : [
      ...(kid ? [(kid.age ?? 0) < 14 ? `{N} wanted ${kid.name} set up in work that would outlast any one bad year, measured every decision in the house against that, and had already gone without things {s} needed to put a little by for it` : `{N} wanted ${kid.name} well settled close by, had begun counting what the house could give towards it, and was sounding out neighbours on the quiet before saying anything at home`] : []),
      ...(standing && standing.wealth < 38 ? ["{N} wanted one clear season with nothing owed to anyone, counted each day's work against that, and knew to the last small sum what stood between the house and it"] : []),
      ...(!partner && age < 35 ? ["{N} wanted a household of {p} own and was putting by for it quietly, a little from every job, so that nobody could call it foolish to {p} face before it was done"] : []),
      ...(stats.openness >= 60 && !visitor ? ["{N} wanted to see something of the world beyond {place} before {p} strength went, told nobody, and asked every traveller who passed the same few careful questions about the road"] : []),
      ...(standing && standing.wealth >= 38 ? ["{N} wanted the house to keep what it had gained, distrusted any change that put that at risk, and said no to more than one tempting venture for that reason alone"] : []),
      "{N} wanted to be known as someone whose word could be taken without a witness, and had turned down easy money more than once because taking it would have cost {o} that",
    ];
  const arrival: Dated = { at: year - 0.1, text: `${N} lived elsewhere and came into ${place} by train on the day of the meeting, with ${words.p} own business to see to and a train home to catch, and looked at the town the way a person looks at somewhere ${words.s} would be leaving by dark` };
  // Two things true of the place and date, a different pair from one neighbour to the next.
  const texture = around.filter((clause) => clause !== around.find((c) => c.startsWith("in ")) && !(wedding && clause.startsWith(wedding)) && !(schooling && clause.startsWith(schooling)));
  const from = Math.floor(roll("scene") * texture.length);
  const scene: Dated | undefined = texture.length ? { at: born - 1, text: pack([texture[from], texture[(from + 1) % texture.length]])[0] } : undefined;
  // In order of how much each says; the first five that apply are kept, then told oldest first.
  const wanted: (Dated | undefined | false)[] = age < 3 ? [birth, baby[first], fed, scene, turn(0), lessons, baby[2 - first], custom, baby[1], turn(1)]
    : age < 13 ? [birth, age >= 5 && chores, age >= 7 && childhood, scene, turn(0), lessons ?? custom, baby[first], turn(1), custom, fed]
    : visitor ? [arrival, childhood, age >= la && learning, scene, age >= 19 && worked(flip), tb > ta && worked(3 - flip, tb)]
    : age < 20 ? [childhood, age >= la && learning, turn(0), custom, scene, chores, turn(1), birth]
    : [childhood, learning, worked(flip), union, turn(0), scene, tb > ta && worked(3 - flip, tb), turn(1), !union && custom, birth];
  const chosen = wanted.filter((e): e is Dated => !!e).filter((e, i, all) => all.findIndex((x) => x.text === e.text) === i).slice(0, 5).sort((a, b) => a.at - b.at).map((e) => e.text);
  const spare = around.filter((clause) => !(scene && scene.text.includes(clause)) && !chosen.some((text) => text.toLowerCase().includes(clause.slice(0, 30).toLowerCase())));
  const temper = describeStats(stats).filter((word) => !/frail|strong|clumsy|nimble|spent|tireless/.test(word)).slice(0, 3);
  const list = (all: string[]) => (all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all.at(-1)}` : all[0]);
  const traits = [visitor ? "a visitor who lived elsewhere" : "", standing?.free ? `of ${standing.rank} standing` : unfree ? "held in bondage" : "", age >= 3 && temper.length ? `known for being ${list(temper.map(t => t === "sharp" ? "quick-witted" : t))}` : ""].filter(Boolean);
  const fortune = household?.fortune ?? 0.5, head = everyone.find((a) => a.id === headId && a.id !== actor.id)?.name;
  const home = household && !visitor ? `${head ? `The household was ${inWords(household.members.length)} under one roof, with ${head} at its head, and` : `${N} headed a household of ${inWords(household.members.length)} that`} ${fortune < 0.35 ? "had little to spare" : fortune > 0.65 ? "was doing well by the standards of its neighbours" : "made ends meet but rarely had much left over"}.` : "";
  const life = outline([...chosen, ...pack(spare).slice(0, 5 - chosen.length), say(`By ${Y(year)} ${pick(hopes, "hope")}`, "hope")], [traits.length ? sentence(`${N} was ${traits.join(", ")}`) : "", home].filter(Boolean).join(" "));
  // Still short of the floor, the setting's own customs join the briefest sentences; nothing is padded.
  for (const clause of spare) {
    if (wordCount(localLife(life).paragraphs.join(" ")) >= 300) break;
    if (life.events.some((e) => e.toLowerCase().includes(clause.slice(0, 30).toLowerCase()))) continue;
    const short = life.events.map((e, i) => [e.length, i]).filter(([length]) => length + clause.length + 2 <= 499).sort((a, b) => a[0] - b[0])[0];
    if (short) life.events[short[1]] = sentence(`${life.events[short[1]].slice(0, -1)}; ${clause}`);
  }
  return life;
}

const clip = (text: string, words: number) => text.trim().split(/\s+/).slice(0, words).join(" ");
const SHAPES = [[2, 2, 2], [3, 3], [1, 2, 3], [2, 3, 1], [3, 2, 1]];

/** Arranges the outline's sentences into paragraphs and adds nothing of its own: the 300-word floor is lifeOutline's to meet. */
export function localLife(outline: LifeOutline): LifeStory {
  const key = `${outline.name}|${outline.year}|${outline.place}|${outline.role}`;
  const events = [...new Set(outline.events.map((e) => clip(e, 90)).filter(Boolean))].slice(0, 6);
  // Half the lives open on what the person wanted when you met, then go back to how they came to want it.
  const lead = !outline.real && events.length > 3 && random(key, "arc") < 0.5 ? events.pop()! : "";
  const told: string[] = [];
  for (const size of SHAPES[Math.floor(random(key, "shape") * SHAPES.length)]) if (events.length) told.push(events.splice(0, size).join(" "));
  const role = /^([A-Z][a-z]+ ?)+$/.test(outline.role) ? outline.role.toLowerCase() : outline.role;
  const paragraphs = [
    [
      `When you met in ${outline.place} in ${Y(Math.round(outline.year))}, ${outline.name} was ${outline.age < 1 ? "not yet a year old" : outline.age}${outline.age < 3 || !role ? "" : `, ${an(role)}`}${outline.community ? ` (${outline.community})` : ""}.`,
      clip(outline.about, 90),
      lead,
    ].filter(Boolean).join(" "),
    ...told,
    outline.ties.length ? `Closest to ${outline.name} at that time: ${clip(outline.ties.slice(0, 6).join(", "), 60)}.` : "",
  ].filter(Boolean);
  return { paragraphs, sources: [], local: true };
}
