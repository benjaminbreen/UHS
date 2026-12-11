import { bodySummary, observedIllnesses } from "../core/health";
import { dangerSummary, npcDanger } from "../core/danger";
import { SKILLS, levelOf, rankOf, skillIds } from "../core/skills";
import type { Engine } from "../core/engine";
import { describeStats, statsOf } from "../core/stats";
import { describeStanding, standingOf } from "../core/standing";
import { outlookSentence, outlookOf } from "../core/outlook";
import { householdLine } from "../core/persona";
import { beliefOf, beliefsForActor } from "../content/beliefs";
import type { WorldSetting } from "../content/geography/types";
import { skySeed, weatherAt } from "../core/weather";
import { seasonAt } from "../core/livelihood";
import { distance, type Actor, type Position } from "../core/types";
import { herdCount } from "../content/fauna/herding";
const RULES = `You narrate one turn of a historical simulation. The player types what they try to do; you tell them what happens, in the second person and present tense, in two to five sentences. No headers, no lists, no options, no questions about what they want to do next.

Write like a good historical novelist, not a summary. Every turn should carry at least one concrete, period-specific particular the player could see, hear, smell or handle: the material of a wall or garment, a tool of their trade, what a named neighbour is doing, the feel of the weather at this hour. Draw these from the WORLD grounding, the culture and the SCENE; plausible everyday detail of the time and place is wanted, but invented named people, buildings or goods are not. Prefer the specific word to the generic one (not "food" but what the food is, not "the Household" but the kind of house it is). Stay plain and unsentimental; no purple prose, no stacked adjectives. When the player asks who they are, where they are or what to do, answer as a short vivid portrait of their life and circumstances today, not a restatement of facts.

Set verdict on what the player tried: "allowed" if it can happen here and now, "impossible" if it cannot be done at all, "anachronistic" if it needs knowledge, goods or institutions this time and place do not have, "not-yours" if it dictates another person's reaction or invents facts. A question is "allowed".

Truth comes from the WORLD and SCENE sections. Never contradict them and never invent named people, buildings or goods that are not listed; unnamed passers-by are fine. Outlook describes attitudes, not a religious affiliation: never turn an outlook into the name of a faith. Use the supplied Religious practice for beliefs and observance. Refuse the anachronistic or impossible inside the story, briefly, without breaking character. People here have their own work and standing; they can be busy, wary, or unimpressed.

You do not change the world yourself. You propose intents and the engine resolves them; your narration must not assume an outcome the engine has not yet decided:
- attempt: physical or mental risk (climb, swim, lift, sneak, persuade, recall). Give check (strength|agility|wit), difficulty 1-5, and two short outcome sentences: success and failure. Your narration is only the lead-in.
- forage: any digging, picking, gathering or searching of the ground, water's edge or plants. Always forage for that, never attempt. Optional item id from the catalog.
- make: the player sets out to make a thing (carve, whittle, tie, weave, knead, build) from two things they carry; anyone may try, and their crafting skill decides how it comes out. from: the two catalog ids, the material first and the tool second (a knife or adze is kept); the same id twice for two of one thing. name: two to four plain words for the thing as a competent hand makes it. description: one plain sentence. form: figure|bundle|vessel|blade|pole|raft|cord|mat|cake|box|frame|mask, or nothing if it cannot be done here. difficulty 1-5, minutes. crude: {name, description} for a beginner's version that works but shows it, named as an honest onlooker would ("Lumpy person-shaped stick", "Goddess, approximately"). fine: {name, description} for a master's, with one detail that shows the skill. flop: {name, description, form} for the specific way this attempt goes wrong, deadpan ("Stick with fleece stuck to it"). said: the player's words. Narrate only the setting to work; the engine says what came of it. Never use invent for this.
- invent: a new object the player ends up with by changing something they carry (burnt, crushed, cut, mixed, cooked), not one they set out to make. Give name, one-line description, value (in the same scale as the catalog, most things 0-3), edible (hunger relieved 0-30) and health (-40..20) if it can be eaten, flammable, floats, and a look: rock|plant|food|wood|cloth|tool|vessel|creature. List what it consumes from the inventory. Whenever the player crushes, burns, cuts, cooks, mixes or otherwise changes something they carry, the result is an invent that consumes the original, alongside an attempt if the act could fail.
- climb: the player goes up something in reach — a tree, a wall, a house, a rock face. Name the target with the SCENE id when it has one, otherwise in your own words. Use it instead of attempt when the climb is plainly within reach; keep attempt for a climb that could fail badly.
- pass: minutes of time passing (max 1440) for rest, work, waiting.
- travel: north|south|east|west, walking until tired or blocked. Use for "go as far as I can".
- converse: a listed person answers the player in their own voice. Give with (their SCENE id), said (their reply, under 120 characters) and delta -2..2 for how the exchange leaves them disposed. Use it whenever a named person speaks back.
- receive: a listed person hands the player something. Give from (their SCENE id) and the item as invent describes one. Only when they have reason to part with it.
- regard: how onlookers now see the player, -3..3, with a short reason. Use for anything shameful, generous, frightening or absurd done in view of others.
- fact: one short standing fact worth remembering (a debt, a promise, a name learned, an injury). Rarely.
When the player sets off on foot, give an errand and the game walks them there; never narrate the player moving without one (or a move command). Your narration is the setting-off, not the arrival:
- roam: moving about with no destination (run around, go for a walk, pace). run: true for running.
- forage: roaming the country to gather, with an optional item id from the catalog. Use this rather than a forage intent when they go off to look, not search the spot they stand on.
- workday: the character's own trade for the day.
- go: to a listed place (target: its SCENE id) or toward an edge (direction: north|south|east|west).
- seek: to find a person, in view or not, indoors or out (target: their SCENE id, or their name or kin word such as "husband" when they are not in the SCENE).
- return: back to the player's own house and animals when the SCENE lists them under Elsewhere. It is a journey to another map and takes the time given there.
offer is a yes/no question, under 120 characters, that the player must answer before the errand starts ("Go back to your pigs, about an hour to the north?"). Always give one with return, and with any errand the player did not plainly ask for. When the player asks after something of theirs that is Elsewhere, say where it is and offer the return. An offer always comes with the errand that a yes would start. With an offer, your narration is what they know, not the setting-off.
Also, when the player plainly asks for a listed action on a listed target, put it in command with the target id, exactly as the SCENE offers it. Use at most one command per turn and only the affordances listed. Leave intents empty when nothing changes.

Reply with JSON only: {"narration": string, "intents": [...], "verdict": string, "command"?: {...}, "errand"?: {...}, "offer"?: string}.`;
export const compass = (from: Position, to: Position) => {
  const dx = to.x - from.x,
    dy = to.y - from.y,
    d = Math.round(Math.hypot(dx, dy));
  if (!d) return "here";
  const dir =
    Math.abs(dx) > 2 * Math.abs(dy)
      ? dx > 0
        ? "E"
        : "W"
      : Math.abs(dy) > 2 * Math.abs(dx)
        ? dy > 0
          ? "S"
          : "N"
        : `${dy > 0 ? "S" : "N"}${dx > 0 ? "E" : "W"}`;
  return `${d} paces ${dir}`;
};
export const hourWord = (clock: number) => {
  const h = Math.floor(clock / 3600) % 24,
    m = Math.floor(clock / 60) % 60;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};
function employmentLine(engine: Engine, actor: Actor): string {
  const employment = engine.world.activitySites?.(actor.id)?.employment;
  return employment ? `Workplace: ${employment.label}.` : "";
}
export function religiousPractice(seed: string, actor: Actor, setting: WorldSetting): string {
  const belief = beliefOf(seed, actor, beliefsForActor(setting,actor));
  if (!belief.system.powers.length) return belief.system.label+".";
  return `Religious practice: ${belief.system.label}; ${belief.observance} observance${belief.patron ? `; addresses ${belief.patron.name}` : ""}${belief.keeps ? `; ${belief.keeps}` : ""}`;
}
/** The world and the character as facts, with no instructions attached: the
 * narrator prefixes its own rules, a chronicle or an agent takes it plain. */
export function worldFacts(engine: Engine): string {
  const { pack } = engine.world,
    s = engine.state,
    p = s.player,
    setting = pack.setting,
    personalSetting = p.identity ? p.identity.setting : setting,
    standing = standingOf(s.manifest.seed, p),
    outlook = personalSetting ? outlookOf(s.manifest.seed, p, personalSetting) : undefined;
  const evidence = pack.evidence
    .filter((e) => e.status !== "fictional")
    .slice(0, 8)
    .map((e) => `- ${e.statement}`);
  const catalog = Object.keys(engine.items).join(", ");
  return [
    "WORLD",
    `${pack.name}. ${pack.region}, ${pack.date}.${pack.subtitle && pack.subtitle !== pack.name ? ` ${pack.subtitle}.` : ""}`,
    pack.description,
    setting
      ? `Place: ${setting.location}. Culture: ${setting.culture}. Climate: ${[setting.climate, setting.water !== "none" && setting.water, `${setting.settlement} settlement`, `${setting.architecture} building`].filter(Boolean).join(", ")}.${setting.community ? ` Community: ${setting.community}.` : ""}`
      : "",
    evidence.length ? `Grounding:\n${evidence.join("\n")}` : "",
    "",
    "PLAYER",
    `${p.name}, ${p.age ?? "adult"}, ${p.role}${p.origin ? ` (${p.origin.livelihood}, ${p.origin.community})` : ""}. ${standing ? `Standing: ${describeStanding(standing)}. ` : ""}${p.stats ? `Traits: ${describeStats(p.stats).join(", ") || "unremarkable"}.` : ""}${outlook?.stances.length ? ` Outlook: ${outlookSentence(outlook, undefined, 2)}` : ""}`,
    personalSetting ? religiousPractice(s.manifest.seed, p, personalSetting) : "",
    employmentLine(engine, p),
    `Concern: ${p.identity?.concern ?? pack.concern}`,
    householdLine(s),
    "",
    `Item catalog ids: ${catalog}.`,
  ]
    .filter((l) => l !== undefined)
    .join("\n");
}
/** Stable for a whole session, so the provider's prefix cache covers it. */
export function worldCard(engine: Engine): string {
  return `${RULES}\n\n${worldFacts(engine)}`;
}
export function sceneDigest(engine: Engine, input: string, elsewhere = ""): string {
  const s = engine.state,
    p = s.player,
    { pack } = engine.world,
    setting = pack.setting,
    seed = s.manifest.seed;
  const weather = weatherAt(
    skySeed(s.manifest),
    setting?.climate ?? "temperate",
    setting?.season ?? "spring",
    s.clock,
  );
  const season = seasonAt(setting?.season ?? "spring", s.clock);
  const inside =
    p.pos.space !== "outside" ? engine.world.place(p.pos.space) : undefined;
  const terrain = inside ? "indoors" : engine.world.terrain(p.pos.x, p.pos.y);
  const deck = engine.shipOf(p.pos.space);
  const near = <T extends { pos: Position }>(xs: T[], r: number, n: number) =>
    xs
      .map((x) => ({ x, d: distance(x.pos, p.pos) }))
      .filter((e) => e.d <= r && engine.visible(e.x.pos))
      .sort((a, b) => a.d - b.d)
      .slice(0, n)
      .map((e) => e.x);
  const affordances = (id: string) =>
    (engine.inspect(id)?.affordances ?? [])
      .filter((a) => a.enabled && a.command.type === "interact")
      .map((a) => (a.command as { action: string }).action)
      .join("/");
  const people = near(s.actors, 10, 8).map((a: Actor) => {
    const traits =
      a.kind === "human" ? describeStats(statsOf(seed, a)).slice(0, 3) : [];
    const standing = a.kind === "human" ? standingOf(seed, a) : undefined;
    const outlook =
      a.kind === "human" && setting ? outlookOf(seed, a, setting) : undefined;
    const rel = (p.relations ?? []).find((r) => r.other === a.id)?.kind;
    const mood = [a.trust < 0 ? "wary of you" : a.trust > 2 ? "friendly" : "", ...observedIllnesses(s, a.id, setting).map((ill) => `symptoms: ${ill.name}; ${ill.trend ?? "ongoing"}`)].filter(Boolean).join("; ");
    return `- ${a.id} "${a.name}", ${a.role}${a.age ? `, ${a.age}` : ""}${rel ? `, your ${rel}` : ""}, ${compass(p.pos, a.pos)}: ${a.activity.toLowerCase()}${a.held ? `, holding ${a.held}` : ""}${employmentLine(engine, a) ? `; ${employmentLine(engine, a)}` : ""}${standing ? `; ${describeStanding(standing)}` : ""}${traits.length ? `; ${traits.join(", ")}` : ""}${outlook?.stances.length ? `; Outlook: ${outlookSentence(outlook, undefined, 1)}` : ""}${a.kind === "human" && setting ? `; ${religiousPractice(seed, a, setting)}` : ""}${mood ? `; ${mood}` : ""}${npcDanger(a, s.clock) !== "none" ? `; danger: ${npcDanger(a, s.clock)}` : ""}${affordances(a.id) ? ` [${affordances(a.id)}]` : ""}`;
  });
  const things = near(
    s.objects.filter((o) => !o.carriedBy && o.kind !== "exit"),
    6,
    8,
  ).map(
    (o) =>
      `- ${o.id} "${o.name}"${o.owner && o.owner !== "player" ? " (someone's)" : ""}, ${compass(p.pos, o.pos)}${affordances(o.id) ? ` [${affordances(o.id)}]` : ""}`,
  );
  const places = engine.world.places
    .map((b) => ({
      b,
      d: distance({ ...b.entrance, space: "outside" }, p.pos),
    }))
    .filter((e) => e.d <= 12)
    .sort((a, b) => a.d - b.d)
    .slice(0, 6)
    .map(
      (e) =>
        `- ${e.b.id} "${e.b.name}", ${compass(p.pos, { ...e.b.entrance, space: "outside" })}${affordances(e.b.id) ? ` [${affordances(e.b.id)}]` : ""}`,
    );
  const inventory = Object.entries(p.inventory)
    .filter(([, n]) => n)
    .map(([id, n]) => `${engine.item(id)?.name ?? id} [${id}] x${n}`)
    .join(", ");
  const held = p.held
    ? s.objects.find((o) => o.id === p.held)?.name
    : undefined;
  const nearbyDanger = engine.nearbyDanger();
  const condition = [
    p.hunger > 70 ? "hungry" : p.hunger > 45 ? "peckish" : "fed",
    p.fatigue > 65 ? "tired" : p.fatigue > 35 ? "a little worn" : "rested",
    (p.health ?? 100) < 40 ? "unwell" : "",
  ]
    .filter(Boolean)
    .join(", ");
  const lastTurn = s.narration?.at(-1)?.clock ?? -1;
  const events = s.events
    .filter((e) => e.time > lastTurn && e.kind !== "system")
    .slice(-5)
    .map((e) => `- ${e.text}`);
  const recent = (s.narration ?? [])
    .slice(-3)
    .map((t) => `> ${t.input}\n${t.text.slice(0, 240)}`);
  // What the district says about its animals: anyone here might bring it up.
  const talk = Object.values(s.legends ?? {})
    .filter((l) => Math.hypot(l.at.x - p.pos.x, l.at.y - p.pos.y) < 400)
    .slice(0, 3)
    .map(
      (l) =>
        `- ${l.name}, a ${l.species.replace(/-/g, " ")} everyone here knows of${l.slain !== undefined ? "; the player killed it" : ", still at large"}`,
    );
  const herd = s.fauna?.find((g) => g.owner === "player" && g.members.length);
  const able = skillIds
    .map((id) => ({ id, level: levelOf(p.skills?.[id]) }))
    .filter((x) => x.level >= 3)
    .map(
      (x) =>
        `${SKILLS[x.id].name.toLowerCase()} (${rankOf(x.level).toLowerCase()})`,
    );
  return [
    "SCENE",
    `Day ${Math.floor(s.clock / 86400) + 1}, ${hourWord(s.clock)}, ${season}. ${weather.label}, ${Math.round(weather.tempC)}°C${weather.night ? ", dark" : ""}.`,
    `You are ${inside ? `inside ${inside.name}` : deck ? `aboard the ${engine.shipLook()?.name}, on ${deck.name}` : `outdoors on ${terrain}`}${held ? `, carrying ${held.toLowerCase()}` : ""}. You feel ${condition}.`,
    `Inventory: ${inventory || "nothing"}.`,
    bodySummary(s, engine.world.pack.setting),
    s.manifest.disease ? `Care actions (act {type:'care', target:'player', treatment:ID}): ${engine.careOptions().map((o) => `${o.treatment}: ${o.label}, ${o.minutes} minutes${o.coin ? `, ${o.coin} coins` : ""}; ${o.unavailable ?? o.note}${o.practitioner ? `; practitioner ${o.practitioner.id} at ${o.practitioner.pos.space} (${o.practitioner.pos.x},${o.practitioner.pos.y})` : ""}`).join(" | ")}. Symptoms do not establish a diagnosis. Narration cannot infect, cure, diagnose with certainty, or supply treatment; use the listed actions.` : "",
    dangerSummary(engine.danger()),
    nearbyDanger.length ? `Nearby ground (16 paces): ${nearbyDanger.map((d) => `${d.bearing} (${d.pos.x},${d.pos.y}): ${d.level}${d.reasons.length ? ` (${d.reasons.join(", ")})` : ""}`).join("; ")}.` : "",
    able.length ? `You are known to be good at: ${able.join(", ")}.` : "",
    p.injury ? `You are nursing ${p.injury.name}.` : "",
    herd ? `Your own animals: ${herdCount(herd.speciesId, herd.members.length)}, ${inside ? "outside" : compass(p.pos, herd.pos)}${herd.gateId ? ", kept in your pen" : ""}.` : "",
    elsewhere,
    people.length ? `People nearby:\n${people.join("\n")}` : "Nobody in sight.",
    ...engine.gameCircles().filter((c) => Math.hypot(c.at.x - p.pos.x, c.at.y - p.pos.y) <= 16)
      .map((c) => `A game of ${c.game.title.toLowerCase()} in the street at (${c.at.x},${c.at.y}): ${c.players.map((a) => a.name).join(", ")}.`),
    things.length ? `Things nearby:\n${things.join("\n")}` : "",
    places.length ? `Buildings nearby:\n${places.join("\n")}` : "",
    s.ledger?.length
      ? `Standing facts:\n${s.ledger.map((f) => `- ${f}`).join("\n")}`
      : "",
    talk.length ? `Local talk:\n${talk.join("\n")}` : "",
    events.length ? `Since last turn:\n${events.join("\n")}` : "",
    recent.length ? `Recent turns:\n${recent.join("\n")}` : "",
    "",
    `PLAYER SAYS: ${input}`,
  ]
    .filter(Boolean)
    .join("\n");
}
