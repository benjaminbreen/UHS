import { KIN_LINES, type KinNeed } from "../content/plots/kin";
import { plotKnown, plotLine, plotRoleKnown, plotTemplate } from "./plot";
import { random } from "./random";
import { sexOf } from "./brief";
import type { Actor, Snapshot } from "./types";
import type { StartBrief } from "../content/geography/types";

export type KinKind = "partner" | "child" | "parent" | "sibling";

export function partners(a: Actor, b: Actor) {
  return a.relations?.some(r => r.kind === "partner" && r.other === b.id) ||
    b.relations?.some(r => r.kind === "partner" && r.other === a.id);
}

/** What the player's own people remember of them: when each last spoke with
 * the player, when the player was last home, who is waiting on an answer. */
export type KinState = {
  since: number;
  said: Record<string, number>;
  talked: Record<string, number>;
  home?: number;
  last?: number;
  waiting?: { id: string; need: string; at: number };
};

const HOUR = 3600;

export function kinOf(s: Snapshot): { actor: Actor; kind: KinKind }[] {
  const byId = new Map(s.actors.map((a) => [a.id, a]));
  const relations = s.player.relations ?? [];
  const direct = relations.flatMap((r) => {
    const a = byId.get(r.other);
    return a && a.kind === "human" && !a.dead && (r.kind === "partner" || r.kind === "child" || r.kind === "parent")
      ? [{ actor: a, kind: r.kind }]
      : [];
  });
  const seenPartners = new Set(direct.filter((k) => k.kind === "partner").map((k) => k.actor.id));
  for (const a of s.actors)
    if (a.kind === "human" && !a.dead && a.id !== s.player.id && !seenPartners.has(a.id) && partners(s.player, a))
      direct.push({ actor: a, kind: "partner" });
  // No sibling relation is recorded; a shared parent makes one.
  const parents = new Set(relations.filter((r) => r.kind === "parent").map((r) => r.other));
  const siblings = parents.size
    ? s.actors
        .filter((a) => a.id !== s.player.id && !a.dead && a.relations?.some((r) => r.kind === "parent" && parents.has(r.other)))
        .map((actor) => ({ actor, kind: "sibling" as const }))
    : [];
  return [...direct, ...siblings];
}

/** Red for the player's own people, gold for whoever the plot has drawn in. */
export function markOf(s: Snapshot, id: string): "kin" | "plot" | undefined {
  const plot = s.plot;
  if (plot && !plot.ended && plotRoleKnown(plot, id)) return "plot";
  if (kinOf(s).some((k) => k.actor.id === id)) return "kin";
}

/** True when a happy, un-upset young child (or awake calm baby) is nearby or was just spoken with. */
export function happyYoungChildNear(s: Snapshot, maxDist = 8): boolean {
  const p = s.player;
  const near = (a: Actor) =>
    a.pos.space === p.pos.space &&
    Math.hypot(a.pos.x - p.pos.x, a.pos.y - p.pos.y) <= maxDist;
  const b = s.baby;
  if (b && b.mood === "watching" && b.calm >= 50) {
    if (b.with === "player") return true;
    const carer = s.actors.find((a) => a.id === b.with && !a.dead);
    if (carer && near(carer)) return true;
  }
  return kinOf(s).some(({ actor: a, kind }) => {
    if (kind !== "child" || (a.age ?? 0) >= 12) return false;
    const upset =
      a.hunger >= 60 ||
      !!a.injury ||
      (a.terror !== undefined && a.terror.until > s.clock) ||
      (a.shuns !== undefined && a.shuns > s.clock) ||
      a.trust < 0 ||
      (s.kin?.waiting?.id === a.id && s.kin.waiting.need === "hungry") ||
      /sleep|asleep/i.test(a.activity);
    if (upset) return false;
    const recentlySpoke = s.clock - (s.kin?.talked[a.id] ?? -Infinity) <= 1200;
    return near(a) || recentlySpoke;
  });
}

/** Needs that bring someone over however the day has gone. */
export const URGENT: KinNeed[] = ["hungry", "plot", "store"];

/** The one of the player's people with the most pressing reason to come over
 * now, and what they say. `food` is what is left in the household store;
 * `urgent` holds back everything but hunger, the plot and an empty store. */
export function kinCall(s: Snapshot, k: KinState, clock: number, food: number, abed?: (id: string) => boolean, urgent?: boolean) {
  const away = clock - (k.home ?? k.since);
  const hour = Math.floor(clock / HOUR) % 24;
  const plot = s.plot;
  const plotLineFor = plot && !plot.ended && plotKnown(plot) && plotTemplate(plot)?.wording[plot.wording]?.lines["kin-partner"];
  const quiet = (id: string) => clock - (k.talked[id] ?? k.since);
  // Missing the player and dropping by are the family's, not each person's:
  // one child says it for all of them, once a day.
  const cooled = (id: string, need: KinNeed) => {
    if (need === "plot") return k.said[`${id}:plot`] === undefined;
    const wait = need === "missed" || need === "visit" ? 24 * HOUR : 6 * HOUR;
    return !Object.entries(k.said).some(([key, at]) => key.endsWith(`:${need}`) && clock - at < wait);
  };
  // Earlier entries are more pressing.
  const needs: [KinKind, KinNeed, (a: Actor) => boolean][] = [
    ["child", "hungry", (a) => (a.age ?? 0) >= 3 && (a.age ?? 0) < 16 && (a.hunger >= 60 || food === 0)],
    ["partner", "plot", () => !!plotLineFor && clock - plot!.began >= HOUR / 2],
    ["partner", "store", () => food <= 1],
    ["child", "missed", (a) => (a.age ?? 0) >= 3 && (a.age ?? 0) < 9 && away >= 6 * HOUR],
    ["partner", "late", () => hour >= 19 && away >= 3 * HOUR],
    ["parent", "visit", (a) => (a.age ?? 0) >= 55 && quiet(a.id) >= 5 * HOUR],
    ["sibling", "visit", (a) => quiet(a.id) >= 8 * HOUR],
  ];
  const kin = kinOf(s).sort((a, b) => (a.actor.id < b.actor.id ? -1 : 1));
  for (const [kind, need, holds] of needs)
    for (const { actor, kind: is } of kin) {
      if (is !== kind || (urgent && !URGENT.includes(need)) || abed?.(actor.id) || !cooled(actor.id, need) || !holds(actor)) continue;
      if (need === "plot") return { id: actor.id, need, line: plotLine(plot!, "kin-partner") };
      const young = (actor.age ?? 0) < 9;
      const key = `${kind}:${need}${kind === "child" ? (young ? ":young" : ":old") : ""}`;
      const lines = (KIN_LINES[key] ?? KIN_LINES[`${kind}:${need}:young`])?.({
        parent: sexOf(s.player) === "female" ? "Mother" : "Father",
        name: s.player.name,
      });
      if (!lines?.length) continue;
      const pick = lines[Math.floor(random(s.manifest.seed, "kin", actor.id, need, Object.keys(k.said).length) * lines.length)];
      return { id: actor.id, need, line: pick };
    }
}

/** Gives the woven start's named people to the actors who stand in for them:
 * kin to the household member of that relation and sex, figures to the
 * nearest outsiders of their sex. Someone with no stand-in is left out. */
export function nameBriefedPeople(s: Snapshot, brief?: StartBrief) {
  if (!brief) return;
  const used = new Set([s.player.id]);
  const kin = kinOf(s);
  for (const k of brief.kin ?? []) {
    const match = kin.find((x) => x.kind === k.relation && !used.has(x.actor.id) && sexOf(x.actor) === k.sex);
    if (!match) continue;
    used.add(match.actor.id);
    match.actor.name = k.name;
  }
  const at = s.player.pos;
  const others = s.actors
    // A fixed post or a vehicle would pull them out of the scene on the first tick.
    .filter((a) => a.kind === "human" && !a.dead && !a.post && !a.watch && !a.guard && !a.mount &&
      (a.age ?? 30) >= 16 && a.householdId !== s.player.householdId && !kin.some((k) => k.actor.id === a.id))
    .sort((a, b) => Math.hypot(a.pos.x - at.x, a.pos.y - at.y) - Math.hypot(b.pos.x - at.x, b.pos.y - at.y));
  for (const f of brief.figures ?? []) {
    // Of the nearest, whoever is closest to their age, so the face fits.
    const near = others.filter((a) => !used.has(a.id) && sexOf(a) === f.sex).slice(0, 30);
    const a = f.age === undefined ? near[0] : [...near].sort((x, y) => Math.abs((x.age ?? 30) - f.age!) - Math.abs((y.age ?? 30) - f.age!))[0];
    if (!a) continue;
    used.add(a.id);
    Object.assign(a, { name: f.name, role: f.role, figure: { real: f.documented, tie: f.tie, about: f.about }, ...(f.age === undefined ? {} : { age: f.age }) });
  }
}
