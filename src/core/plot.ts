import { PLOTS } from "../content/plots";
import { washdayDebt } from "../content/plots/debt";
import { matchesCharacterScope } from "../content/characters/resolve";
import { bedridden } from "./health";
import { random } from "./random";
import { orderKeeper } from "../content/history/order";
import { sexOf } from "./brief";
import type { Condition, Effect, PlotChoice, PlotContext, PlotScene } from "../content/plots/types";
import type { Occasion } from "../content/plots/scenes";
import type { Stance } from "../content/plots/stance";
import { distance, type Actor, type Position, type Snapshot } from "./types";
import type { WorldSetting } from "../content/geography/types";
import type { Intro } from "./intro";

export type PlotState = {
  id: string;
  title: string;
  /** Which of the template's wordings, chosen by scope at the start. */
  wording: number;
  words: Record<string, string>;
  /** Which words name someone: `creditor` to the creditor's id. */
  refs?: Record<string, string>;
  cast: Record<string, string>;
  began: number;
  deadline: number;
  owed?: number;
  /** What was owed at the start, for the tally on the slate. */
  total?: number;
  seized?: number;
  fired: string[];
  ended?: string;
  /** Where and when the people in it meet; `place` is the building whose door it is. */
  gathering?: { at: Position; place?: string; start: number; until: number; label: string; met?: boolean; scene?: Occasion; props?: string[] };
  /** When some fired ids fired, for `after`. */
  firedAt?: Record<string, number>;
  /** Roles already named on a card with who they are to the player. */
  introduced?: string[];
  /** A choice card waiting on an answer, and when it was last put up; `due`, while it has yet to be
   * brought, and `by`, whoever comes to ask it. */
  asking?: { line: string; focus?: string; by?: string; choices: PlotChoice[]; at: number; due?: number; scene?: PlotScene; shown?: boolean };
  /** The life aim the plot displaced, given back when it ends. */
  aim?: Snapshot["lifeAim"];
};

/** What the card component shows; the engine queues these and never saves them. */
export type PlotCard = {
  kind: "title" | "turn" | "speech" | "ending";
  title: string;
  text: string;
  /** The opening paragraphs, for the title card. */
  intro?: Intro;
  aim?: string;
  /** Who the camera finds while the card is up. */
  focus?: string;
  /** Who says it, for a speech. */
  speaker?: string;
  scene?: { plot: string; began: number; at: PlotScene };
  /** Which ending, so the emblem can show how it came out. */
  ending?: string;
  /** The plot banner drawn at this moment of the plot, on a turn. */
  moment?: string;
  /** A work card waiting for one of these; `odds` is shown on hover. */
  choose?: { card: string; choices: { index: number; label: string; note?: string; odds?: number; minutes?: number; coin?: number; unavailable?: string }[] };
};

export const plotTemplate = (plot: PlotState) => plot.id === "debt" && plot.fired.includes("washday")
  ? washdayDebt : PLOTS.find((t) => t.id === plot.id);

export function washdayNext(plot: PlotState) {
  const has = (id: string) => plot.fired.includes(id);
  if (has("deliver") || has("pass") || has("closed")) return { at: "creditor", line: "balance" };
  if (has("cash") || has("credit")) return has("worked")
    ? { at: has("cash") ? "friend" : "creditor", line: "return" }
    : { at: "work", line: has("cash") ? "cash:then" : "credit:then" };
  if (has("other")) return { at: "friend", line: "other:then" };
  if (has("copy")) return { at: "creditor", line: "copy:then" };
  if (has("fetch")) return { at: "doorstep", line: "fetch:then" };
  return { at: "creditor", line: "aim" };
}

/** Who someone is to the player: "your mother", "your neighbour", else their trade. */
function plotRelation(player: Actor, actor: Actor) {
  const relation = player.relations?.find((r) => r.other === actor.id)?.kind;
  const sex = sexOf(actor);
  const kin = (male: string, female: string, neutral: string) => sex === "male" ? male : sex === "female" ? female : neutral;
  if (relation === "parent") return `your ${kin("father", "mother", "parent")}`;
  if (relation === "child") return `your ${kin("son", "daughter", "child")}`;
  if (actor.relations?.some((r) => r.kind === "parent" && player.relations?.some((p) => p.kind === "parent" && p.other === r.other)))
    return `your ${kin("brother", "sister", "sibling")}`;
  if (relation === "ritual-kin") return "your kin by ceremony";
  if (relation && relation !== "co-resident") return `your ${relation}`;
  if (relation === "co-resident" || (actor.householdId && actor.householdId === player.householdId)) return "one of your household";
  if (distance(player.home, actor.home) <= 32) return "your neighbour";
  const role = actor.role?.toLowerCase();
  return role ? `${/^[aeiou]/.test(role) ? "an" : "a"} ${role}` : "";
}

function plotPerson(player: Actor, actor: Actor, possessive = "") {
  const d = plotRelation(player, actor);
  if (possessive) return d.startsWith("your ") ? `${d} ${actor.name}${possessive}` : `${actor.name}${possessive}`;
  return d ? `${actor.name}, ${d}` : actor.name;
}

export function plotLine(plot: PlotState, key: string, snapshot?: Snapshot, stance?: Stance) {
  // A scoped wording leaves out lines the general one words well enough.
  const template = plotTemplate(plot), wording = template?.wording;
  if (template === washdayDebt && key === "aim") key = washdayNext(plot).line;
  const lines = wording?.[plot.wording]?.lines[key] !== undefined ? wording[plot.wording].lines : wording?.at(-1)?.lines;
  const line = (stance && lines?.[`${key}.${stance}`]) || lines?.[key] || "";
  const introduced = (plot.introduced ??= []);
  const actorOf = (role: string) => snapshot?.actors.find((a) => a.id === (plot.refs?.[role] ?? plot.cast[role]));
  // A card's first mention of someone says who they are; the partner's lines already do.
  return line.replace(/\{(\w+)\}('s)?/g, (_, w: string, possessive?: string) => {
    if (w.endsWith("Who")) {
      const role = w.slice(0, -3), actor = actorOf(role);
      if (snapshot && !introduced.includes(role)) introduced.push(role);
      if (snapshot && actor) return plotPerson(snapshot.player, actor, possessive);
      return (plot.words[role] ?? "someone from round about") + (possessive ?? "");
    }
    const actor = plot.refs?.[w] && w !== "partner" && !introduced.includes(w) ? actorOf(w) : undefined;
    if (snapshot && actor) {
      introduced.push(w);
      const who = plotPerson(snapshot.player, actor, possessive);
      return possessive || who === actor.name ? who : `${who},`;
    }
    return (plot.words[w] ?? "") + (possessive ?? "");
  }).replace(/,([.,;:!?])/g, "$1").replace(/,$/, "");
}

export function plotKnown(plot: PlotState) {
  const journal = plotTemplate(plot)?.journal;
  return !journal || plot.fired.includes(journal.opens);
}

export function plotRoleKnown(plot: PlotState, id: string) {
  const journal = plotTemplate(plot)?.journal;
  return journal
    ? plot.fired.includes(journal.opens) && journal.notes.some((note) => plot.fired.includes(note.after) && note.roles?.some((role) => plot.cast[role] === id))
    : Object.values(plot.cast).includes(id);
}

export function syncPlotAim(snapshot: Snapshot, plot: PlotState) {
  if (!plotKnown(plot)) return;
  const subjects = Object.values(plot.cast).filter((id) => plotRoleKnown(plot, id));
  snapshot.lifeAim = { id: `plot:${plot.id}`, text: plotLine(plot, "aim", snapshot), subjects, revision: 1 };
}

const RECENT = "uhs.recent-plots";
/** How much a plot from one, two, three or four lives ago is held back. */
const REPEAT = [0.15, 0.35, 0.6, 0.8];
/** Debts, levies and accusations were the weight of most lives; one shape among eleven undersells them. */
const CLAIM = 2;
/** The day's own work is where most of a life went; a plot about it should come up for about one life in three that has one. */
const WORK = 3;

/** Plots of the last few lives in this browser, newest first. Outside a
 * browser there are none, so seeded runs and tests choose the same way. */
function recentPlots(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const ids = JSON.parse(window.localStorage.getItem(RECENT) ?? "[]");
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

function remember(id: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RECENT, JSON.stringify([id, ...recentPlots().filter((x) => x !== id)].slice(0, REPEAT.length)));
  } catch { /* storage blocked: every life draws fresh */ }
}

/** The game's choice for this life, or undefined when no plot fits. `only`
 * starts that plot later in a life, once the last one has ended. */
/** `chapter` draws afresh for a later part of the same life: the years after a jump. */
export function startPlot(snapshot: Snapshot, setting?: WorldSetting, only?: string, chapter?: number, activitySites?: PlotContext["activitySites"],
  openingWork?: () => readonly { name: string }[] | undefined): PlotState | undefined {
  if (snapshot.plot && !(only && snapshot.plot.ended)) {
    const plot = snapshot.plot;
    if (!plot.ended && !plotKnown(plot) && snapshot.lifeAim?.id === `plot:${plot.id}`) snapshot.lifeAim = plot.aim;
    if (plotTemplate(plot)?.journal && !plot.asking?.scene) delete plot.asking;
    if (plot.asking?.scene && !plot.asking.by) delete plot.asking.shown;
    return plot;
  }
  const seed = snapshot.manifest.seed;
  const keys = chapter === undefined ? [] : [chapter];
  const households = snapshot.households ?? [];
  const context: PlotContext = {
    seed,
    setting,
    clock: snapshot.clock,
    player: snapshot.player,
    actors: snapshot.actors,
    households,
    household: households.find((h) => h.members.includes(snapshot.player.id)),
    economy: snapshot.economy,
    fauna: snapshot.fauna,
    activitySites,
  };
  const laidUp = (snapshot.ailments ?? []).some((a) => a.who === snapshot.player.id && bedridden(a, snapshot.clock));
  const local = !only && chapter === undefined && openingWork && !laidUp && washdayDebt.cast(context);
  const washing = local && openingWork?.()?.map(step => step.name).join(",") === "water,wash,dry";
  if (washing) only = washdayDebt.id;
  if (!only && random(seed, "plot-chance", snapshot.player.id, ...keys) >= 0.1) return;
  const recent = recentPlots();
  const recentShapes = recent.map((id) => PLOTS.find((t) => t.id === id)?.shape);
  // A life begun underground cannot be at a gathering set for this evening.
  const below = !!(setting?.below || snapshot.complex);
  const weighed = PLOTS
    .filter((t) => !only || t.id === only)
    .filter((t) => only || !below || !t.opening.some((e) => e.type === "gather"))
    .map((t) => ({ t, w: t.weight(context) * (REPEAT[recent.indexOf(t.id)] ?? 1) }))
    .filter((c) => c.w > 0);
  // A shape first, worth its likeliest plot, then a plot within it in proportion to weight.
  const shapes = [...new Set(weighed.map((c) => c.t.shape))].map((shape) => ({
    shape,
    w: Math.max(...weighed.filter((c) => c.t.shape === shape).map((c) => c.w)) * (REPEAT[recentShapes.indexOf(shape)] ?? 1)
      * (shape === "claim" ? CLAIM : shape === "work" ? WORK : 1),
  }));
  const total = shapes.reduce((n, c) => n + c.w, 0);
  let draw = random(seed, "plot", snapshot.player.id, ...keys) * total;
  const shape = shapes.find((c) => (draw -= c.w) < 0)?.shape;
  if (!shape && !only) return;
  const within = weighed.filter((c) => c.t.shape === (shape ?? shapes.at(-1)?.shape));
  let pick = random(seed, "plot", snapshot.player.id, "within", ...keys) * within.reduce((n, c) => n + c.w, 0);
  const chosen = washing ? washdayDebt : within.find((c) => (pick -= c.w) < 0)?.t ?? within.at(-1)?.t;
  const cast = washing ? local : chosen?.cast(context);
  if (!chosen || !cast) return;
  const begun = chosen.begin(context, cast);
  // The rent plot now holds what the household owed from the last collection.
  if (chosen.id === "rent" && context.household) delete snapshot.economy?.arrears?.[context.household.id];
  const community = snapshot.player.origin?.community ?? "*";
  const wording = Math.max(0, chosen.wording.findIndex((w) =>
    !w.scope || (!!setting && matchesCharacterScope(w.scope, setting, community))));
  const plot: PlotState = {
    id: chosen.id,
    title: chosen.wording[wording].title.replace(/\{(\w+)\}/g, (m, w) => begun.words[w] ?? m),
    wording,
    words: { ...begun.words, authority: orderKeeper(setting).who, Authority: orderKeeper(setting).who.replace(/^./, (c) => c.toUpperCase()) },
    refs: begun.refs,
    cast: Object.fromEntries(Object.entries(cast).map(([role, a]) => [role, a!.id])),
    began: snapshot.clock,
    deadline: begun.deadline,
    owed: begun.owed,
    total: begun.owed,
    fired: washing ? community === "african-diaspora" ? ["washday", "registered"] : ["washday"] : [],
    aim: snapshot.lifeAim,
  };
  snapshot.plot = plot;
  if (washing) grantHousePermission(snapshot, plot.cast.creditor, plot.deadline);
  remember(plot.id);
  syncPlotAim(snapshot, plot);
  return plot;
}

function grantHousePermission(s: Snapshot, actorId: string | undefined, until: number) {
  if (!actorId) return;
  const keys = new Set<string>([actorId]);
  const residence = s.households?.find(h => h.members.includes(actorId))?.residence;
  if (residence) {
    for (const h of s.households ?? []) {
      if (h.residence !== residence) continue;
      if (h.members[0]) keys.add(h.members[0]);
      if (h.id.startsWith("household-")) keys.add(h.id.slice(10));
    }
  }
  for (const id of keys) s.permissions[id] = Math.max(s.permissions[id] ?? 0, until);
}

type PlotStep = { at: (scene: PlotScene) => boolean; speaker?: string; working?: string };

function settleWashing(s: Snapshot, plot: PlotState, scene?: PlotStep): Effect[] {
  const has = (id: string) => plot.fired.includes(id);
  const day = Math.floor(plot.began / 86400);
  if (s.economy && (!s.economy.work || (s.economy.work.day === day && s.economy.work.stage === 0 && s.economy.work.drawn === undefined && !s.economy.work.card)))
    s.economy.work = { ...(s.economy.work ?? { day, stage: 0 }), drawn: 0 };
  if (plot.asking?.scene && !plot.asking.by && plot.asking.shown && scene && !scene.at(plot.asking.scene))
    delete plot.asking.shown;
  const cutoff = day * 86400 + 10 * 3600, sixPm = day * 86400 + 18 * 3600;
  const ask = plot.asking;
  const liveAsk = !!ask?.shown && !!ask.by && s.clock - ask.at <= 91;
  if (liveAsk && (ask.line === "credit-ready" || ask.line === "cash-ready") && ask.at < sixPm && s.clock >= plot.deadline)
    plot.deadline = Math.max(plot.deadline, ask.at + 91);
  const creditorId = plot.cast.creditor;
  const creditor = creditorId ? s.actors.find(a => a.id === creditorId && !a.dead) : undefined;
  if (creditor && creditor.trust >= 0 && s.clock < plot.deadline)
    grantHousePermission(s, creditorId, plot.deadline);
  const work = s.economy?.work, accepting = !has("cash") && !has("credit");
  if (accepting && !has("closed") && (scene?.working !== undefined || (work?.day === day && work.stage > 0) || (s.clock >= cutoff && !(liveAsk && ask!.at < cutoff)))) {
    plot.fired.push("closed");
    delete plot.asking;
  }
  const role = has("cash") ? "friend" : "creditor";
  plot.words.customer = plot.words[role];
  plot.words.dueNow = String(plot.owed);
  const next = washdayNext(plot).line;
  if (plot.words.next !== next) {
    plot.words.next = next;
    syncPlotAim(s, plot);
  }
  if (!has("deliver") || has("receipt")) return [];
  plot.fired.push("receipt");
  const customer = s.actors.find(a => a.id === plot.cast[role] && !a.dead);
  if (!customer || !work?.done || work.day !== Math.floor(plot.began / 86400) || s.clock >= plot.deadline) return [];
  let line = "credited";
  if (role === "friend") {
    line = "short";
    if ((customer.inventory.coin ?? 0) >= 1) {
      customer.inventory.coin!--;
      s.player.inventory.coin = (s.player.inventory.coin ?? 0) + 1;
      line = "wages";
    }
  } else {
    const credit = s.households?.find(h => h.members.includes(s.player.id))?.credit;
    if (!credit || credit.seller !== customer.id || credit.amount !== plot.owed || credit.amount <= 0) return [];
    plot.owed = credit.amount = Math.max(0, credit.amount - 1);
    plot.words.dueNow = String(plot.owed);
    plot.words.balance = plot.owed ? `You still owe me $${plot.owed}.` : "We're even.";
  }
  const entry = s.record?.at(-1);
  if (entry?.card === `plot:debt:${has("cash") ? "cash" : "credit"}-ready`)
    entry.line = `${customer.name}: ${plotLine(plot, line)}`;
  return [{ type: "card", line, from: role, focus: role }, { type: "note", line }];
}

function holds(c: Condition, plot: PlotState, snapshot: Snapshot, scene?: PlotStep): boolean {
  switch (c.type) {
    case "since": return snapshot.clock >= plot.began + c.hours * 3600;
    case "due": return snapshot.clock >= plot.deadline + (c.hours ?? 0) * 3600;
    case "settled": return (plot.owed ?? 0) <= 0;
    case "seized": return (plot.seized ?? 0) > 0;
    case "gone": return !snapshot.actors.some((a) => a.id === plot.cast[c.role] && !a.dead);
    case "fired": return plot.fired.includes(c.id);
    case "came": return plot.fired.includes("came");
    case "gathered": return !!plot.gathering && snapshot.clock >= plot.gathering.until;
    case "talked": return plot.fired.includes(`talked:${c.role}`);
    case "speaking": return scene?.speaker !== undefined && scene.speaker === plot.cast[c.role];
    case "at": return scene?.at(c.scene) ?? false;
    case "working": {
      const at = c.at ?? (c.atWord ? plot.words[c.atWord] : undefined);
      return scene?.working !== undefined && (!at || scene.working === at);
    }
    case "brought": return plot.fired.includes("worked") && plot.fired.lastIndexOf(`talked:${c.role}`) > plot.fired.indexOf("worked");
    case "not": return !holds(c.of, plot, snapshot, scene);
    case "all": return c.of.every((x) => holds(x, plot, snapshot, scene));
    case "any": return c.of.some((x) => holds(x, plot, snapshot, scene));
    case "after": {
      if (!plot.fired.includes(c.id)) return false;
      // Noted the first time it is looked for, which is the step it fired on.
      const at = ((plot.firedAt ??= {})[c.id] ??= snapshot.clock);
      return snapshot.clock >= at + c.hours * 3600;
    }
  }
}

/** What the plot does now: the opening on the first call, then the first
 * development whose condition has come true. One a step, so each sees what
 * the last one did to the deadline and the debt. The engine applies the effects. */
export function stepPlot(snapshot: Snapshot, scene?: PlotStep): Effect[] {
  const plot = snapshot.plot;
  const template = plot && !plot.ended ? plotTemplate(plot) : undefined;
  if (!plot || !template) return [];
  const effects: Effect[] = template === washdayDebt ? settleWashing(snapshot, plot, scene) : [];
  if (!plot.fired.includes("opening")) {
    plot.fired.push("opening");
    effects.push(...template.opening);
  }
  for (const d of template.developments) {
    if (plot.fired.includes(d.id) || !holds(d.when, plot, snapshot, scene)) continue;
    plot.fired.push(d.id);
    for (const e of d.then) effects.push(e.type === "choose"
      ? { ...e, choices: e.choices
        .filter(c => !c.requires || snapshot.actors.some(a => a.id === plot.cast[c.requires!] && !a.dead))
        .map(({ requires: _, ...c }) => c) }
      : e);
    break;
  }
  return effects;
}

/** Called after the effects have landed, so an ending sees what they did. */
export function endPlot(snapshot: Snapshot, scene?: PlotStep) {
  const plot = snapshot.plot;
  const template = plot && plotTemplate(plot);
  if (!plot || plot.ended || !template) return;
  const ending = template.endings.find((e) => holds(e.when, plot, snapshot, scene));
  if (plot.id === "debt" && (plot.owed ?? 0) <= 0) {
    const h = snapshot.households?.find((h) => h.members.includes(snapshot.player.id));
    if (h?.credit?.seller === plot.cast.creditor) {
      delete h.credit;
      delete h.owes;
    }
  }
  if (!ending) return;
  plot.ended = ending.id;
  if (plotKnown(plot)) snapshot.lifeAim = plot.aim;
  return ending;
}
