import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Runtime } from "../src/runtime/session";
import { snapshotSchema } from "../src/runtime/schema";
import { ailmentDef, healthPerson, start as startAilment } from "../src/core/health";
import { composeIntro } from "../src/core/intro";
import { endPlot, plotKnown, plotLine, plotRoleKnown, startPlot, stepPlot, type PlotState } from "../src/core/plot";
import { STANCE_VOICE, stanceOf } from "../src/content/plots/stance";
import { PLOTS } from "../src/content/plots";
import { accused } from "../src/content/plots/accused";
import { commission } from "../src/content/plots/commission";
import { debt, washdayDebt } from "../src/content/plots/debt";
import { feast } from "../src/content/plots/feast";
import { maneater } from "../src/content/plots/maneater";
import { raid } from "../src/content/plots/raid";
import { shift } from "../src/content/plots/shift";
import { slack } from "../src/content/plots/slack";
import { ruler } from "../src/content/plots/ruler";
import { token } from "../src/content/plots/token";
import type { PlotTemplate } from "../src/content/plots/types";
import { settingFor } from "../src/content/geography/resolve";
import { places } from "../src/content/geography/places";
import { Engine } from "../src/core/engine";
import { doorApproach } from "../src/core/doors";
import { markOf } from "../src/core/kin";
import type { PlayerCommand, Position, Stats } from "../src/core/types";
import { taskView, tasksOf } from "../src/ui/task-view";
import { cardCloseGate } from "../src/ui/PlotCard";
import { smallSession } from "./fixtures";

const setting = settingFor(places.find((p) => p.id === "london")!, 1750);
const session = () => smallSession(setting, "b");
let serial = 0;
/** Plots are drawn by weight; a test about one plot gives the draw only that one. */
function drawOnly<T>(plot: PlotTemplate, draw: () => T) {
  const all = PLOTS.splice(0, PLOTS.length, plot);
  try {
    return draw();
  } finally {
    PLOTS.splice(0, 1, ...all);
  }
}
const act = (e: Engine, command: PlayerCommand) =>
  e.act({
    actionId: `test-${serial++}`,
    expectedRevision: e.state.revision,
    command,
  });

describe("plot templates", () => {
  it("word every line their opening, developments and endings call for", () => {
    for (const plot of [...PLOTS, washdayDebt]) {
      const called = ["aim", "intro", "threat", ...plot.endings.map((e) => e.id), ...(plot.journal?.notes.map((n) => n.line) ?? []),
        ...[...plot.opening, ...plot.developments.flatMap((d) => d.then)].flatMap((e) =>
          e.type === "choose" ? [e.line, ...e.choices.map((c) => `${c.id}:label`)] : "line" in e ? [e.line] : [])];
      for (const w of plot.wording)
        for (const key of called) expect(w.lines[key] ?? plot.wording.at(-1)!.lines[key], `${plot.id} ${w.title}: ${key}`).toBeTruthy();
    }
  });

  it("leaves most lives quiet and keeps the same draw on return", () => {
    const s = smallSession(setting).state;
    const draws = drawOnly(feast, () => Array.from({ length: 160 }, (_, i) => {
      s.manifest.seed = String(i);
      delete s.plot;
      const picked = startPlot(s, setting)?.id;
      delete s.plot;
      expect(startPlot(s, setting)?.id).toBe(picked);
      return picked;
    }));
    expect(draws.filter(Boolean).length).toBeGreaterThan(5);
    expect(draws.filter(Boolean).length).toBeLessThan(30);
  });

  it("ties royal mourning to a recorded death in its region and season", () => {
    const s = smallSession(setting).state;
    const news = (lon: number, lat: number, year: number, season: typeof setting.season) => {
      delete s.plot;
      return startPlot(s, { ...setting, lon, lat, year, season }, ruler.id)?.title;
    };
    expect(news(4.0, 51.95, 2020, "spring")).toBeUndefined();
    expect(news(12.5, 41.9, 14, "summer")).toBe("Augustus Is Dead");
    expect(news(12.5, 41.9, 15, "summer")).toBeUndefined();
    expect(news(12.5, 41.9, 14, "winter")).toBeUndefined();
    expect(news(116.4, 39.9, 1722, "winter")).toBe("The Kangxi Emperor Has Died");
    expect(news(-0.1, 51.5, 1100, "summer")).toBe("William Rufus Is Dead");
    expect(news(-6.3, 53.3, 1100, "summer")).toBeUndefined();
  });

  it("only offers cover in conversation at a shared workplace and spends the time once", () => {
    const e = smallSession(setting);
    const s = e.state, friend = s.actors[0];
    const work = { ...s.player.pos, x: s.player.pos.x + 20 };
    s.player.origin!.livelihood = "dockworker";
    s.player.work = work;
    friend.origin!.livelihood = "dockworker";
    friend.work = { ...work, x: work.x + 1 };
    expect(startPlot(s, setting, shift.id)).toBeUndefined();
    friend.work = work;
    const sites = (id: string) => ({ home: work, social: work, water: work, work, label: "", offset: 0,
      employment: { id, kind: "shore" as const, label: "Quay" } });
    expect(startPlot(s, setting, shift.id, undefined, sites)).toBeUndefined();
    const p = startPlot(s, setting, shift.id)!;
    const talk = () => {
      friend.pos = { ...s.player.pos };
      act(e, { type: "interact", action: "talk", target: friend.id });
    };
    talk();
    expect(plotKnown(p)).toBe(false);
    s.player.pos = { ...work };
    e.advance(120);
    expect(plotKnown(p)).toBe(false);
    talk();
    const card = e.cards.find((c) => c.speaker === friend.id && c.choose)!;
    expect(card.text).toContain("count the next load");
    expect(card.choose?.choices[0].minutes).toBe(30);
    e.cards.length = 0;
    e.advance(1860, friend.id);
    expect(e.cards.some((c) => c.choose?.card === card.choose!.card)).toBe(false);
    talk();
    expect(e.cards.find((c) => c.choose?.card === card.choose!.card)).toBeDefined();
    const clock = s.clock, trust = friend.trust;
    friend.pos = { ...work };
    const answer = { type: "choose", card: card.choose!.card, choice: 0 } as const;
    expect(act(e, answer).status).toBe("completed");
    expect(p.ended).toBe("covered");
    expect(s.clock - clock).toBeGreaterThanOrEqual(1800);
    expect(s.clock - clock).toBeLessThan(1860);
    expect(friend.trust).toBeGreaterThan(trust);
    expect(act(e, answer).status).toBe("rejected");
  });

  it("keeps a hospital shift inside the ward and sends the supply run to its own room", () => {
    const modern = {...setting, year: 2020};
    const e = smallSession(modern), s = e.state, friend = s.actors[0];
    const hospital = {...e.world.places[0], id:"hospital", name:"Hospital", claim:"worksite-modern-ward", access:"public" as const, institution:"hospital" as const};
    e.world.places.push(hospital);
    const work = {...hospital.entrance, space:"outside" as const};
    e.world.activitySites = () => ({home:work,social:work,water:work,work,label:"Tending the sick",offset:0,
      employment:{id:hospital.id,kind:"hospital",label:hospital.name}});
    s.player.origin!.livelihood = "nurse";
    friend.origin!.livelihood = "hospital-attendant";
    s.player.work = work;
    const plot = startPlot(s, modern, shift.id, undefined, e.world.activitySites)!;
    const [utility,ward] = e.workPlan()!.places;
    expect(utility?.pos.space).toBe(hospital.id);
    expect(utility?.label).not.toBe(ward?.label);
    expect(ward).toMatchObject({label:"Ward 1",pos:{space:hospital.id}});
    const talk = (pos: Position) => {
      s.player.pos = {...pos};
      friend.pos = {...pos,x:pos.x+1};
      act(e,{type:"interact",action:"talk",target:friend.id});
    };
    talk(work);
    expect(plotKnown(plot)).toBe(false);
    talk(utility!.pos);
    expect(plotKnown(plot)).toBe(false);
    talk(ward!.pos);
    const card = e.cards.find(c=>c.speaker===friend.id && c.choose);
    expect(card?.text).toContain("take water round");
    expect(act(e,{type:"choose",card:card!.choose!.card,choice:0}).status).toBe("completed");
    expect(plot.ended).toBe("covered");
    s.player.pos = {...utility!.pos};
    expect(act(e,e.workHere()!.command).status).toBe("completed");
    expect(e.workPlan()!.done).toBe(1);
    s.player.pos = {...ward!.pos};
    expect(e.workHere()?.label).toBe("Take water round the ward");
  });

  it("notices a lull once during work and lets it expire unseen otherwise", () => {
    const s = smallSession(setting).state;
    s.player.origin!.livelihood = "tailor";
    const home = s.households!.find((h) => h.members.includes(s.player.id))!;
    home.makes = ["cloth"];
    home.producers = { cloth: s.player.id };
    const p = startPlot(s, setting, slack.id)!;
    expect(plotKnown(p)).toBe(false);
    expect(stepPlot(s)).toEqual([]);
    s.clock = p.deadline;
    expect(stepPlot(s, { at: () => true, working: "" })).toEqual([]);
    expect(endPlot(s)?.quiet).toBe(true);
    expect(plotKnown(p)).toBe(false);
    const open = startPlot(s, setting, slack.id)!;
    const work = { at: () => true, working: "" };
    expect(stepPlot(s, work)).toEqual([{ type: "note", line: "intro" }]);
    expect(plotKnown(open)).toBe(false);
    expect(plotLine(open, "intro")).toContain("price of your cloth");
    expect(stepPlot(s, work)).toEqual([]);
  });

  it("say a spoken line the speaker's way, where the wording that gives the line has one", () => {
    const stats = { openness: 50, conscientiousness: 50, extraversion: 50, agreeableness: 50, neuroticism: 50, strength: 50, wit: 50 } as Stats;
    expect(stanceOf(stats, 0)).toBeUndefined();
    expect(stanceOf({ ...stats, agreeableness: 20 }, 0)).toBe("bully");
    expect(stanceOf({ ...stats, agreeableness: 20 }, 4)).toBe("reluctant");
    for (const plot of PLOTS) {
      const slots = (line: string) => line.match(/\{\w+\}/g) ?? [];
      const known = new Set(plot.wording.flatMap((w) => Object.entries(w.lines)).filter(([k]) => !k.includes(".")).flatMap(([, l]) => slots(l)));
      for (const w of plot.wording)
        for (const [key, line] of Object.entries(w.lines)) {
          const [base, stance] = key.split(".");
          if (!stance) continue;
          expect(STANCE_VOICE, key).toHaveProperty(stance);
          expect(w.lines[base], `${plot.id}: ${key}`).toBeTruthy();
          for (const slot of slots(line)) expect(known, `${plot.id} ${key}: ${slot}`).toContain(slot);
        }
    }
    const plot = { id: "accused", wording: accused.wording.length - 1, words: { thing: "a hen", amount: "two baskets", due: "by sundown" }, cast: {} } as unknown as PlotState;
    expect(plotLine(plot, "accuse", undefined, "bully")).toBe("You stole a hen from me. I want two baskets for it by sundown. If I don't get it, I'll tell everyone here you're a thief.");
    expect(plotLine({ ...plot, wording: 0 }, "accuse", undefined, "bully")).toContain("magistrate");
  });
});

function washday(community = "african-diaspora", cash = 0, seed = "fixture") {
  const local = { ...setting, year: 1853, placeId: "city-richmond", characterRevision: 1 as const, employmentRevision: 1 as const, economyRevision: 1 as const };
  const e = smallSession(local, seed), s = e.state, [home, shop] = s.households!;
  const creditor = s.actors[2], friend = s.actors[4];
  s.clock = 5 * 3600;
  Object.assign(s.player.origin!, { community, livelihood: "washerwoman", standing: "free" });
  s.player.age = 47;
  s.player.inventory.coin = cash;
  s.player.relations = [{ other: friend.id, kind: "friend", reciprocal: "friend" }];
  creditor.origin!.standing = friend.origin!.standing = "free";
  friend.trust = 2;
  friend.inventory.coin = 1;
  shop.makes = ["bread"];
  shop.producers = { bread: creditor.id };
  home.owes = shop.id;
  home.credit = { good: "bread", from: shop.id, seller: creditor.id, debtor: s.player.id, amount: 6, reason: "household", repayment: "money" };
  const steps = () => ["water", "wash", "dry"].map(name => ({ name }));
  const p = startPlot(s, local, undefined, undefined, undefined, steps)!;
  const visit = (actor: typeof friend, action: "talk" | "pay" = "talk") => {
    actor.pos = { ...s.player.pos };
    expect(act(e, { type: "interact", action, target: actor.id }).status).toBe("completed");
  };
  const answer = (line: string, choice = 0) => {
    const card = `plot:debt:${line}`;
    expect(e.cards.some(c => c.choose?.card === card && e.canShowCard(c)), line).toBe(true);
    e.cards.length = 0;
    const command = { type: "choose", card, choice } as const;
    expect(act(e, command).status).toBe("completed");
    return command;
  };
  const finish = () => {
    s.economy = { hour: 13, stock: {}, short: {}, work: { stage: 3, day: 0, done: true } };
    s.clock += 8 * 3600;
    p.fired.push("worked");
  };
  return { e, s, p, home, creditor, friend, local, steps, visit, answer, finish };
}

describe("Richmond washing on credit", () => {
  it("requires a trip home, a second talk and a confirmed delivery for one dollar off", () => {
    const { e, s, p, home, creditor, visit, answer, finish } = washday();
    const today = () => taskView({ engine: e } as Runtime, { kind: "plot" });
    expect(plotKnown(p)).toBe(true);
    expect(today()?.where?.actor).toBe(creditor.id);
    expect(today()?.facts.map(f => f.text).join(" ")).toContain("jail fees");
    expect(s.permissions[creditor.id]).toBe(p.deadline);
    visit(creditor);
    expect(p.asking?.line).toBe("check");
    answer("check");
    expect(today()?.where?.label).toContain("Home");
    s.player.pos = { ...doorApproach(e.world.places.find(a => a.id === home.residence)!), space: "outside" };
    e.advance(120);
    answer("home");
    expect(today()?.where?.actor).toBe(creditor.id);
    visit(creditor);
    answer("order");
    expect(home.credit?.amount).toBe(6);
    expect(s.lifeAim?.text).toContain("Washing day");
    expect(e.stepPlace({ name: "wash", task: "Wash", at: "well" })?.pos.space).toBe(home.residence);
    finish();
    visit(creditor);
    const cmd = answer("credit-ready");
    expect(e.cards.some(c => c.speaker === creditor.id && c.text.includes("$5"))).toBe(true);
    expect(act(e, cmd).status).toBe("rejected");
    expect([p.owed, home.credit?.amount, s.player.inventory.coin]).toEqual([5, 5, 0]);
  });

  it.each([0, 6])("keeps the wage separate from Pay with %i coins at the start", (cash) => {
    const { e, s, p, home, creditor, friend, visit, answer, finish } = washday(undefined, cash);
    visit(creditor);
    answer("check", 1);
    visit(friend);
    answer("sheets");
    if (cash) visit(creditor, "pay");
    expect(p.ended).toBeUndefined();
    finish();
    visit(friend);
    const cmd = answer("cash-ready");
    expect(act(e, cmd).status).toBe("rejected");
    expect([friend.inventory.coin, s.player.inventory.coin, p.owed]).toEqual([0, 1, 6 - cash]);
    if (!cash) {
      visit(creditor, "pay");
      expect([s.player.inventory.coin, p.owed, home.credit?.amount]).toEqual([0, 5, 5]);
      expect(home.owes).toBeDefined();
    } else {
      expect(home.credit).toBeUndefined();
      expect(home.owes).toBeUndefined();
      expect(p.ended).toBe("paid");
    }
  });

  it("allows a direct order outside the rule, but cash alone does not remove the check", () => {
    const direct = washday("us-anglo");
    direct.visit(direct.creditor);
    direct.answer("order");
    expect(direct.p.words.proof).toBe("");
    const rich = washday(undefined, 6);
    rich.visit(rich.creditor);
    expect(rich.p.asking?.line).toBe("check");
    rich.visit(rich.creditor, "pay");
    expect(rich.p.ended).toBe("paid");
    expect(rich.home.credit).toBeUndefined();
  });

  it("credits only the unpaid remainder after a partial payment", () => {
    const { s, p, home, creditor, visit, answer, finish } = washday("us-anglo", 5);
    visit(creditor);
    answer("order");
    visit(creditor, "pay");
    expect(home.credit?.amount).toBe(1);
    finish();
    visit(creditor);
    answer("credit-ready");
    expect([p.ended, p.owed, home.credit, home.owes, s.player.inventory.coin]).toEqual(["paid", 0, undefined, undefined, 0]);
    expect(s.record?.some(entry => entry.line.includes("We're even"))).toBe(true);
  });

  it("does not create a coin when the customer ran short", () => {
    const { e, s, friend, creditor, visit, answer, finish } = washday();
    visit(creditor);
    answer("check", 1);
    visit(friend);
    answer("sheets");
    finish();
    friend.inventory.coin = 0;
    visit(friend);
    answer("cash-ready");
    expect(s.player.inventory.coin).toBe(0);
    expect(e.cards.some(c => c.speaker === friend.id && c.text.includes("can't pay"))).toBe(true);
  });

  it("withdraws an unanswered offer once work starts and omits a friend who cannot hire", () => {
    const { e, s, creditor, friend, local, steps, visit } = washday();
    delete s.plot;
    friend.inventory.coin = 0;
    const p = startPlot(s, local, undefined, undefined, undefined, steps)!;
    visit(creditor);
    expect(p.asking?.choices.map(c => c.id)).toEqual(["fetch", "pass"]);
    s.economy = { hour: 6, stock: {}, short: {}, work: { stage: 1, day: 0 } };
    e.advance(120);
    expect(act(e, { type: "choose", card: "plot:debt:check", choice: 0 }).status).toBe("rejected");
    expect(p.owed).toBe(6);
  });

  it("distinguishes refusal from missing an accepted delivery and rejects a late confirmation", () => {
    for (const accepted of [false, true]) {
      const { e, s, p, home, creditor, visit, answer, finish } = washday("us-anglo");
      visit(creditor);
      answer("order", accepted ? 0 : 2);
      if (accepted) {
        finish();
        visit(creditor);
      }
      const trust = creditor.trust;
      s.clock = p.deadline;
      expect(act(e, { type: "choose", card: "plot:debt:credit-ready", choice: 0 }).status).toBe("rejected");
      e.advance(120);
      expect(creditor.trust).toBe(trust - Number(accepted));
      expect(home.credit?.amount).toBe(6);
      expect(p.ended).toBe(accepted ? "missed" : "unpaid");
    }
  });

  it("does not turn an uncertain status, other place, year, late hour, old age, illness or job into the encounter", () => {
    const { s, local, steps } = washday();
    for (const change of [{ year: 1854 }, { placeId: "london" }, { standing: "unfree" }, { standing: undefined }, { job: "cook" }, { clock: 10 * 3600 }, { clock: 18 * 3600 }, { age: 76 }, { ill: true }]) {
      const next = structuredClone(s);
      delete next.plot;
      if ("standing" in change) next.player.origin!.standing = change.standing as "unfree" | undefined;
      if ("clock" in change && change.clock !== undefined) next.clock = change.clock;
      if ("age" in change && change.age !== undefined) next.player.age = change.age;
      if ("ill" in change) next.ailments = [startAilment(next.manifest.seed, ailmentDef("fever"), next.player, healthPerson(next.player, local), next.clock, true, false)];
      const draw = startPlot(next, { ...local, ...change }, undefined, undefined, undefined,
        "job" in change ? () => [{ name: "cook" }] : steps);
      expect(draw?.fired ?? []).not.toContain("washday");
    }
  });

  it("validates snapshots across washday prompts, formats intro and unpaid early, and recovers doorstep after dismissal or restore", () => {
    for (const community of ["african-diaspora", "us-anglo"] as const) {
      const { e, s, p, creditor, local, visit } = washday(community);
      expect(() => snapshotSchema.parse(e.snapshot())).not.toThrow();
      expect(plotLine(p, "unpaid", s)).toContain("$6");
      const intro = composeIntro(s, local).body.flat().map((x) => x.text).join("");
      expect(intro.includes("register")).toBe(community === "african-diaspora");
      visit(creditor);
      expect(() => snapshotSchema.parse(e.snapshot())).not.toThrow();
      expect(p.asking?.choices.some((c) => "requires" in c)).toBe(false);
    }
    const { e, s, p, home, creditor, local, visit, answer } = washday();
    const door = { ...doorApproach(e.world.places.find((a) => a.id === home.residence)!), space: "outside" as const };
    visit(creditor);
    answer("check");
    s.player.pos = { ...door };
    e.advance(120);
    expect(e.cards.some((c) => c.choose?.card === "plot:debt:home")).toBe(true);
    e.cards.length = 0;
    s.player.pos = { x: door.x + 10, y: door.y, space: "outside" };
    e.advance(120);
    expect(p.asking?.shown).toBeUndefined();
    s.player.pos = { ...door };
    e.advance(120);
    expect(e.cards.some((c) => c.choose?.card === "plot:debt:home")).toBe(true);
    const saved = snapshotSchema.parse(e.snapshot());
    expect(saved.plot?.asking?.shown).toBe(true);
    startPlot(saved, local);
    expect(saved.plot?.asking?.shown).toBeUndefined();
  });

  it("keeps indoor washday uncached before startPlot, exposes us-anglo creditor, suppresses house-well cards on arrive, and keeps indoor pos with outdoor bearing", () => {
    const { e, s, p, home, creditor, visit, answer } = washday("us-anglo", 0, "playtest");
    expect(plotRoleKnown(p, creditor.id)).toBe(true);
    expect(s.lifeAim?.subjects).toContain(creditor.id);
    const opening = taskView({ engine: e } as Runtime, { kind: "plot" });
    expect(opening?.where?.actor).toBe(creditor.id);
    expect(opening?.facts.some((f) => f.label === "The law")).toBe(false);
    e.runEconomy();
    expect(e.workPlan()?.places[0]?.pos.space).toBe(home.residence);
    visit(creditor);
    answer("order");
    const spot = e.workPlan()!.places[0]!;
    const enter = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => {
      s.player.pos = { x: spot.pos.x + dx, y: spot.pos.y + dy, space: spot.pos.space };
      return e.validate({ type: "move", dx: -dx, dy: -dy }) === undefined;
    })!;
    expect(enter).toBeDefined();
    expect(act(e, { type: "move", dx: -enter[0], dy: -enter[1] }).status).toBe("completed");
    expect(s.economy?.work?.drawn).toBe(0);
    expect(s.economy?.work?.card).toBeUndefined();
    const entrance = e.world.place(home.residence!)!.entrance;
    s.player.pos = { x: entrance.x + 20, y: entrance.y, space: "outside" };
    const view = taskView({ engine: e } as Runtime, { kind: "plot" });
    expect(view?.where?.pos).toEqual(spot.pos);
    expect(view?.where?.label).toMatch(/west/);
  });

  it("preserves deadline permission after talk, closes unanswered offers at 10 am, filters dead friends, and guards away and missed-cash", () => {
    const { e, s, p, creditor, visit } = washday();
    creditor.trust = 2;
    visit(creditor);
    e.advance(60);
    expect(s.permissions[creditor.id]).toBe(p.deadline);
    s.clock = p.deadline - 8 * 3600;
    e.advance(60);
    expect(p.fired).toContain("closed");
    expect(p.asking).toBeUndefined();

    const deadFriend = washday();
    deadFriend.friend.dead = "fever";
    deadFriend.visit(deadFriend.creditor);
    expect(deadFriend.p.asking?.choices.map((c) => c.id)).toEqual(["fetch", "pass"]);

    const missedCash = washday(undefined, 6);
    missedCash.visit(missedCash.creditor);
    missedCash.answer("check", 1);
    missedCash.visit(missedCash.friend);
    missedCash.answer("sheets");
    missedCash.visit(missedCash.creditor, "pay");
    const trust = missedCash.friend.trust;
    missedCash.s.clock = missedCash.p.deadline;
    missedCash.e.advance(120);
    expect([missedCash.p.ended, missedCash.friend.trust]).toEqual(["missed", trust - 1]);

    const afterDeliver = washday();
    afterDeliver.visit(afterDeliver.creditor);
    afterDeliver.answer("check", 1);
    afterDeliver.visit(afterDeliver.friend);
    afterDeliver.answer("sheets");
    afterDeliver.finish();
    afterDeliver.visit(afterDeliver.friend);
    afterDeliver.answer("cash-ready");
    afterDeliver.friend.dead = "fever";
    afterDeliver.e.advance(120);
    expect(afterDeliver.p.ended).toBeUndefined();

    const afterPass = washday(undefined, 6);
    afterPass.visit(afterPass.creditor);
    afterPass.answer("check", 1);
    afterPass.visit(afterPass.friend);
    afterPass.answer("sheets", 1);
    afterPass.friend.dead = "fever";
    afterPass.e.advance(120);
    expect(afterPass.p.ended).toBeUndefined();
    afterPass.visit(afterPass.creditor, "pay");
    expect([afterPass.p.ended, afterPass.p.owed]).toEqual(["paid", 0]);

    const afterClosed = washday(undefined, 6);
    afterClosed.visit(afterClosed.creditor);
    afterClosed.answer("check", 1);
    afterClosed.s.clock = afterClosed.p.deadline - 8 * 3600;
    afterClosed.e.advance(60);
    expect(afterClosed.p.fired).toContain("closed");
    afterClosed.friend.dead = "fever";
    afterClosed.e.advance(120);
    expect(afterClosed.p.ended).toBeUndefined();
    afterClosed.visit(afterClosed.creditor, "pay");
    expect([afterClosed.p.ended, afterClosed.p.owed]).toEqual(["paid", 0]);

    const deadCreditorDuringCash = washday();
    deadCreditorDuringCash.visit(deadCreditorDuringCash.creditor);
    deadCreditorDuringCash.answer("check", 1);
    deadCreditorDuringCash.visit(deadCreditorDuringCash.friend);
    deadCreditorDuringCash.answer("sheets");
    deadCreditorDuringCash.creditor.dead = "fever";
    deadCreditorDuringCash.e.advance(120);
    expect(deadCreditorDuringCash.p.ended).toBeUndefined();
    deadCreditorDuringCash.finish();
    deadCreditorDuringCash.visit(deadCreditorDuringCash.friend);
    deadCreditorDuringCash.answer("cash-ready");
    expect([deadCreditorDuringCash.s.player.inventory.coin, deadCreditorDuringCash.p.ended]).toEqual([1, "away"]);
  });

  it("grants house access for a lodged creditor's host owner and preserves spoken cards across 10 am and 6 pm talk advances", () => {
    const lodged = washday();
    const hostHouse = lodged.e.world.places.find(pl => pl.owner && pl.owner !== lodged.s.player.id && pl.owner !== lodged.creditor.id)!;
    hostHouse.access = "household";
    const hostHh = lodged.s.households!.find(h => h.residence === hostHouse.id) ?? {
      id: `household-${hostHouse.owner}`, members: [hostHouse.owner!], residence: hostHouse.id, home: { ...hostHouse.entrance, space: "outside" }, storeId: "store-host",
    };
    if (!lodged.s.households!.includes(hostHh)) lodged.s.households!.push(hostHh);
    const credHh = lodged.s.households!.find(h => h.members.includes(lodged.creditor.id))!;
    credHh.residence = hostHouse.id;
    lodged.s.actors.forEach(a => { a.trust = 1; });
    lodged.s.permissions = {};
    lodged.e.advance(60);
    expect(lodged.e.doorVerdict(hostHouse, "player")).toBe("open");
    expect(lodged.e.welcomeIn(hostHouse.id)).toBe(true);
    lodged.creditor.trust = -6;
    lodged.s.permissions = {};
    lodged.e.advance(60);
    expect(lodged.s.permissions[hostHouse.owner!]).toBeUndefined();

    const lateOffer = washday("us-anglo");
    lateOffer.s.clock = lateOffer.p.deadline - 8 * 3600 - 60;
    lateOffer.visit(lateOffer.creditor);
    const offerCard = lateOffer.e.cards.find(c => c.choose?.card === "plot:debt:order");
    expect(offerCard).toBeDefined();
    expect(lateOffer.e.canShowCard(offerCard!)).toBe(true);
    expect(lateOffer.p.fired).not.toContain("closed");
    lateOffer.answer("order");
    expect(lateOffer.p.fired).toContain("credit");

    const dismissedOffer = washday("us-anglo");
    dismissedOffer.s.clock = dismissedOffer.p.deadline - 8 * 3600 - 60;
    dismissedOffer.visit(dismissedOffer.creditor);
    dismissedOffer.e.advance(120);
    expect(dismissedOffer.p.fired).toContain("closed");

    const lateDeliver = washday("us-anglo");
    lateDeliver.visit(lateDeliver.creditor);
    lateDeliver.answer("order");
    lateDeliver.finish();
    lateDeliver.s.clock = lateDeliver.p.deadline - 60;
    lateDeliver.visit(lateDeliver.creditor);
    const deliverCard = lateDeliver.e.cards.find(c => c.choose?.card === "plot:debt:credit-ready");
    expect(deliverCard).toBeDefined();
    expect(lateDeliver.e.canShowCard(deliverCard!)).toBe(true);
    expect(lateDeliver.p.ended).toBeUndefined();
    lateDeliver.answer("credit-ready");
    expect([lateDeliver.p.owed, lateDeliver.home.credit?.amount, lateDeliver.p.ended]).toEqual([5, 5, undefined]);
    lateDeliver.e.advance(120);
    expect(lateDeliver.p.ended).toBe("unpaid");

    const dismissedDeliver = washday("us-anglo");
    dismissedDeliver.visit(dismissedDeliver.creditor);
    dismissedDeliver.answer("order");
    dismissedDeliver.finish();
    dismissedDeliver.s.clock = dismissedDeliver.p.deadline - 60;
    dismissedDeliver.visit(dismissedDeliver.creditor);
    dismissedDeliver.e.advance(120);
    expect(dismissedDeliver.p.ended).toBe("missed");
  });
});

function tokenScene() {
  const e = smallSession(setting, "token-fixture");
  const s = e.state;
  delete s.plot;
  const plot = startPlot(s, { ...setting, year: -4321 }, token.id)!;
  const household = s.households!.find((h) => h.id === s.player.householdId)!;
  const house = e.world.place(household.residence!);
  const doorstep = house ? { ...doorApproach(house), space: "outside" } : household.home;
  const wild = { ...doorstep, x: doorstep.x + 100 };
  const actor = (role: string) => s.actors.find((a) => a.id === plot.cast[role])!;
  const runtime = { engine: e, dayGoals: () => [] } as unknown as Runtime;
  const today = () => taskView(runtime, { kind: "plot" });
  const talk = (role: string) => {
    const a = actor(role);
    a.pos = { ...s.player.pos, x: s.player.pos.x + 1 };
    return act(e, { type: "interact", action: "talk", target: a.id });
  };
  const answer = (line: string, choice: number) => act(e, { type: "choose", card: `plot:token:${line}`, choice });
  return { e, s, plot, actor, doorstep, wild, runtime, today, talk, answer };
}

describe("Something at the Door", () => {
  it.each(["witness", "suspect"])("only shows discovered leads in Today when %s is first", (first) => {
    const { e, s, plot, actor, doorstep, wild, runtime, today, talk, answer } = tokenScene();
    const suspect = actor("suspect"), neighbour = actor("neighbour"), witness = actor("witness");
    suspect.name = "Wola";
    neighbour.name = "Chika";
    witness.name = "Taro";
    s.player.relations = [{ kind: "parent", other: "shared-parent" }];
    witness.relations = [{ kind: "parent", other: "shared-parent" }];
    witness.origin = { ...witness.origin!, sex: "male" };

    s.player.pos = { ...wild };
    e.advance(3660);
    expect(e.cards.every((c) => c.kind === "title")).toBe(true);
    expect(today()).toBeUndefined();
    expect(tasksOf(runtime, s.player.id).some((task) => task.source.kind === "plot")).toBe(false);
    expect(markOf(s, suspect.id)).toBeUndefined();

    s.player.pos = { ...doorstep };
    e.advance(60);
    const opening = e.cards.find((c) => c.choose?.card === "plot:token:intro")!;
    expect(opening.text).toContain("figure carved from bone");
    expect(today()?.facts.map((f) => f.text).join(" ")).not.toMatch(/Wola|Chika|Taro/);

    s.player.pos = { ...wild };
    expect(e.canShowCard(opening)).toBe(false);
    expect(answer("intro", 0).status).toBe("rejected");
    e.cards.length = 0;
    e.reofferCard();
    expect(e.cards.some((c) => c.choose?.card === "plot:token:intro")).toBe(false);

    s.player.pos = { ...doorstep };
    e.reofferCard();
    expect(answer("intro", 0).status).toBe("completed");
    e.cards.length = 0;
    s.player.pos = { ...wild };
    suspect.home = { ...s.player.home };
    neighbour.home = { ...s.player.home, x: s.player.home.x + 80 };
    if (first === "witness") {
      expect(talk("witness").status).toBe("completed");
      expect(today()?.facts.find((f) => f.label === "What you heard")?.text).toContain("Taro, your brother,");
      expect(today()?.facts.map((f) => f.text).join(" ")).toContain("they saw Chika");
      expect(today()?.facts.map((f) => f.text).join(" ")).not.toContain("Wola");
      expect(e.cards.find((c) => c.speaker === witness.id)?.text).toContain("at first light");
    }

    suspect.pos = { ...s.player.pos, x: s.player.pos.x + 1 };
    e.advance(60, suspect.id);
    expect(today()?.facts.find((f) => f.label === "What you noticed")?.text).toContain("Wola, your neighbour, has fresh red ochre");
    expect(e.cards.some((c) => c.choose?.card === "plot:token:blush")).toBe(false);
    if (first === "suspect") {
      expect(today()?.facts.map((f) => f.text).join(" ")).not.toMatch(/Chika|Taro/);
      expect(talk("witness").status).toBe("completed");
      expect(today()?.facts.map((f) => f.text).join(" ")).toContain("Chika");
    }
    expect(talk("suspect").status).toBe("completed");
    const reply = e.cards.find((c) => c.choose?.card === "plot:token:blush")!;
    expect(reply.text).toContain("Wola, your neighbour, admits");
    s.player.pos = { ...doorstep };
    expect(e.canShowCard(reply)).toBe(false);
    expect(answer("blush", 0).status).toBe("rejected");
    expect(talk("suspect").status).toBe("completed");
    expect(answer("blush", 0).status).toBe("completed");
    expect(plot.ended).toBe("found");
  });

  it("waits at the doorstep for the visitor and cancels the watch if the player leaves", () => {
    const startWatch = () => {
      const scene = tokenScene();
      const { e, s, actor, doorstep, wild, answer } = scene;
      s.player.pos = { ...doorstep };
      actor("suspect").pos = { ...wild };
      e.advance(60);
      const rng = e.rng.bind(e);
      vi.spyOn(e, "rng").mockImplementation((key) => key.startsWith("plot:token:intro:") ? 0 : rng(key));
      expect(answer("intro", 1).status).toBe("completed");
      e.cards.length = 0;
      return scene;
    };
    const waiting = startWatch();
    waiting.e.advance(1740, waiting.actor("suspect").id);
    expect(waiting.e.cards).toEqual([]);
    expect(waiting.today()?.facts.map((f) => f.text).join(" ")).not.toContain(waiting.actor("suspect").name);
    waiting.actor("suspect").pos = { ...waiting.doorstep };
    waiting.e.advance(120, waiting.actor("suspect").id);
    expect(waiting.e.cards.find((c) => c.choose?.card === "plot:token:dawn")?.speaker).toBe(waiting.actor("suspect").id);
    expect(waiting.answer("dawn", 1).status).toBe("completed");
    expect(waiting.plot.ended).toBe("cool");

    const leaving = startWatch();
    leaving.s.player.pos = { ...leaving.wild };
    leaving.e.advance(60);
    expect(leaving.plot.ended).toBe("left-watch");
    expect(leaving.e.cards).toEqual([]);
  });

  it("expires an undiscovered mystery without a card or a record entry", () => {
    const { e, s, plot, wild, today } = tokenScene();
    s.player.pos = { ...wild };
    s.clock = plot.deadline - 60;
    e.advance(120);
    expect(plot.ended).toBe("unsolved");
    expect(today()).toBeUndefined();
    expect(e.cards.every((c) => c.kind === "title")).toBe(true);
    expect(s.record?.some((entry) => entry.card.startsWith("plot:")) ?? false).toBe(false);
  });
});

describe("plots played out in London, 1750", () => {
  // The build is charged here, not to whichever case runs first.
  beforeAll(() => void session(), 180_000);
  it("binds a seeded debt, sends the creditor over, and ends it by payment or seizure", () => {
    const e = smallSession({ ...setting, economyRevision: 1 }, "b");
    const local = e.world.pack.setting!;
    const s = e.state;
    s.clock = 9 * 3600 + 54;
    const home = s.households!.find((h) => h.members.includes(s.player.id))!;
    const creditor = s.actors.find((a) => a.kind === "human" && !a.dead && (a.age ?? 30) >= 18 &&
      a.householdId && a.householdId !== home.id)!;
    const supplier = s.households!.find((h) => h.id === creditor.householdId)!;
    supplier.makes = [...(supplier.makes ?? []), "bread"];
    supplier.producers = { ...supplier.producers, bread: creditor.id };
    home.owes = supplier.id;
    home.credit = { good: "bread", from: supplier.id, seller: creditor.id, debtor: s.player.id, amount: 8, reason: "household", repayment: "money" };
    const plot = startPlot(s, local, debt.id)!;
    expect(plot.id).toBe("debt");
    expect(plot.cast.creditor).toBe(creditor.id);
    expect(e.state.lifeAim?.id).toBe("plot:debt");
    const again = structuredClone(e.state);
    delete again.plot;
    expect(startPlot(again, local, debt.id)?.cast).toEqual(plot.cast);

    creditor.pos = { ...s.player.pos, x: s.player.pos.x + 1 };
    expect(act(e, { type: "wait", seconds: 6 }).status).toBe("completed");
    expect(e.approacher?.id).toBe(creditor.id);
    expect(e.cards.find((c) => c.kind === "speech")?.text).toContain(plot.words.amount);

    const coin = e.item("coin")!.value, owed = plot.owed!;
    e.state.player.inventory.coin = 3;
    expect(act(e, { type: "interact", target: creditor.id, action: "pay" }).status).toBe("completed");
    expect(plot.owed).toBe(owed - 3 * coin);
    expect(plot.ended).toBeUndefined();

    const store = e.state.objects.find((o) => o.id === home.storeId)!;
    store.inventory = { ...store.inventory, coin: 20 };
    plot.deadline = e.state.clock;
    act(e, { type: "wait", seconds: 120 });
    expect(plot.fired).toEqual(["opening", "remind", "seize"]);
    expect(plot.ended).toBe("seized");
    expect(e.state.lifeAim?.id).toBe(plot.aim?.id);

    // Reopened by hand: with the credit cleared, a fresh draw may pick another plot.
    const next = e.state.plot = { ...plot, ended: undefined, fired: ["opening"], owed: plot.total, seized: undefined };
    creditor.pos = { ...e.state.player.pos, x: e.state.player.pos.x + 1 };
    e.state.player.inventory.coin = next.owed!;
    expect(act(e, { type: "interact", target: creditor.id, action: "pay" }).status).toBe("completed");
    expect(next.ended).toBe("paid");

    delete e.state.plot;
    const charge = startPlot(e.state, setting, accused.id)!;
    const witness = e.state.actors.find((a) => a.id === charge.cast.witness)!;
    witness.pos = { ...e.state.player.pos, x: e.state.player.pos.x + 1 };
    act(e, { type: "interact", target: witness.id, action: "talk" });
    expect(charge.ended).toBe("cleared");
  });
  it("holds the feast and the hearing as gatherings the player has to walk to", () => {
    const e = session();
    e.state.player.encounterAfter = e.state.clock + 30 * 86400;
    const meet = (plot: NonNullable<typeof e.state.plot>) => {
      const g = plot.gathering!;
      e.state.clock = g.start - 60;
      e.state.player.pos = { ...g.at };
      e.advance(120);
    };
    delete e.state.plot;
    e.state.households!.find((h) => h.members.includes(e.state.player.id))!.fortune = 0.5;
    const party = startPlot(e.state, setting, feast.id)!;
    const host = e.state.actors.find((a) => a.id === party.cast.host)!;
    // Place the host's gathering on open ground so the scene's tables and benches fit.
    delete e.state.households!.find((h) => h.id === host.householdId)!.residence;
    host.home = { x: 0, y: 40, space: "outside" };
    e.advance(60);
    host.pos = { ...e.state.player.pos, x: e.state.player.pos.x + 1 };
    e.state.player.inventory.coin = party.owed!;
    act(e, { type: "interact", target: host.id, action: "pay" });
    expect(party.ended).toBeUndefined();
    // Going straight there waits out the hours; something coming up can stop it short.
    for (let i = 0; i < 6 && e.state.clock < party.gathering!.start; i++) expect(act(e, { type: "attend" }).status).toBe("completed");
    e.advance(60);
    expect(party.ended).toBe("given");
    expect(e.state.actors.filter((a) => a.errand?.label === party.gathering!.label).length).toBeGreaterThan(2);
    expect(e.state.actors.some((a) => a.errand?.label === party.gathering!.label && a.errand.pose === "sit-seat")).toBe(true);
    expect(e.state.objects.filter((o) => o.id.startsWith("gathering-")).map((o) => o.prop)).toContain("bench");
    e.state.clock = party.gathering!.until;
    e.advance(120);
    expect(e.state.objects.some((o) => o.id.startsWith("gathering-"))).toBe(false);

    delete e.state.plot;
    const charge = startPlot(e.state, setting, accused.id)!;
    e.state.clock = charge.deadline;
    e.advance(180);
    expect(charge.ended).toBeUndefined();
    expect(e.state.lifeAim?.text).toContain("Answer");
    meet(charge);
    expect(charge.ended).toBe("judged");
  });
  it("puts a choice card up, and ends on what the player chose", () => {
    const e = session();
    delete e.state.plot;
    const choice: PlotTemplate = {
      ...commission, id: "test-choice", shape: "light", weight: () => 1, cast: () => ({}),
      begin: (c) => ({ deadline: c.clock + 86400, words: {} }),
      opening: [{ type: "choose", line: "ask", choices: [{ id: "stay" }, { id: "go", check: { stat: "agility", odds: 2 } }] }],
      developments: [],
      endings: [{ id: "went", when: { type: "fired", id: "go" } }, { id: "stayed", when: { type: "fired", id: "stay" } }],
      wording: [{ title: "A Choice", lines: { aim: "Choose.", intro: "", threat: "", ask: "Stay or go?", "stay:label": "Stay", "go:label": "Go", "go:then": "You go.", went: "Gone.", stayed: "Stayed." } }],
    };
    PLOTS.push(choice);
    try {
      const plot = startPlot(e.state, setting, choice.id)!;
      e.advance(60);
      // The first decision waits a little while into the day.
      expect(e.cards.some((c) => c.choose?.card === "plot:test-choice")).toBe(false);
      e.advance(3600);
      const card = e.cards.find((c) => c.choose?.card === "plot:test-choice")!;
      expect(card.choose!.choices.map((c) => c.label)).toEqual(["Stay", "Go"]);
      expect(card.moment).toBe("ask");
      expect(act(e, { type: "choose", card: "plot:test-choice", choice: 1 }).status).toBe("completed");
      expect(e.lastChoice?.line).toBe("You go.");
      expect(plot.ended).toBe("went");
    } finally {
      PLOTS.pop();
    }
  });
  it("holds a question for the shore until the player is there, and has news brought by a messenger", () => {
    const e = session();
    delete e.state.plot;
    const shore: PlotTemplate = {
      ...commission, id: "test-shore", shape: "light", weight: () => 1, cast: () => ({}),
      begin: (c) => ({ deadline: c.clock + 86400, words: {} }),
      opening: [{ type: "choose", line: "ask", at: "shore", choices: [{ id: "stay" }] }],
      developments: [],
      endings: [{ id: "stayed", when: { type: "fired", id: "stay" } }],
      wording: [{ title: "A Choice", lines: { aim: "Choose.", intro: "", threat: "", ask: "Stay?", "stay:label": "Stay", stayed: "Stayed." } }],
    };
    let atShore = false;
    (e as unknown as { atPlotScene: (p: PlotState, at: string) => boolean }).atPlotScene = (_, at) => at !== "shore" || atShore;
    PLOTS.push(shore);
    try {
      startPlot(e.state, setting, shore.id);
      e.advance(3 * 3600);
      expect(e.cards.some((c) => c.choose?.card === "plot:test-shore:ask")).toBe(false);
      atShore = true;
      e.advance(120);
      expect(e.cards.some((c) => c.choose?.card === "plot:test-shore:ask")).toBe(true);
    } finally {
      PLOTS.pop();
    }
    const e2 = session();
    delete e2.state.plot;
    const news = { ...shore, id: "test-news", opening: [{ type: "choose", line: "ask", brought: true, choices: [{ id: "stay" }] }] } as PlotTemplate;
    PLOTS.push(news);
    try {
      const plot = startPlot(e2.state, setting, news.id)!;
      e2.advance(120);
      const by = e2.state.actors.find((a) => a.id === plot.asking?.by);
      expect(by?.householdId).toBe(e2.state.player.householdId);
    } finally {
      PLOTS.pop();
    }
  });
  it("keeps a plot's question back while the player is underground, and skips gatherings for a life begun there", () => {
    const e = session();
    delete e.state.plot;
    let below = true;
    Object.defineProperty(e, "below", { get: () => below });
    const choice: PlotTemplate = {
      ...commission, id: "test-below", shape: "light", weight: () => 1, cast: () => ({}),
      begin: (c) => ({ deadline: c.clock + 86400, words: {} }),
      opening: [{ type: "choose", line: "ask", choices: [{ id: "stay" }, { id: "go" }] }],
      developments: [],
      endings: [{ id: "went", when: { type: "fired", id: "go" } }],
      wording: [{ title: "A Choice", lines: { aim: "Choose.", intro: "", threat: "", ask: "Stay or go?", "stay:label": "Stay", "go:label": "Go", went: "Gone." } }],
    };
    PLOTS.push(choice);
    try {
      startPlot(e.state, setting, choice.id);
      e.advance(4 * 3600);
      expect(e.cards.some((c) => c.choose?.card === "plot:test-below")).toBe(false);
      below = false;
      e.advance(60);
      expect(e.cards.filter((c) => c.choose?.card === "plot:test-below")).toHaveLength(1);
    } finally {
      PLOTS.pop();
    }
    const state = structuredClone(e.state);
    delete state.plot;
    state.manifest.seed = "plot-2";
    const party = { ...choice, opening: [{ type: "gather", at: "edge", when: "evening", label: "gather" }] } as PlotTemplate;
    expect(drawOnly(party, () => startPlot(state, { ...setting, below: "cave" }))).toBeUndefined();
    expect(drawOnly(party, () => startPlot(state, setting))?.id).toBe("test-below");
  });
  it("ends an order only when the work is brought after the day's work is done", () => {
    const e = session();
    e.state.player.origin = { ...e.state.player.origin!, livelihood: "carpenter" };
    delete e.state.plot;
    const order = startPlot(e.state, setting, commission.id)!;
    const patron = e.state.actors.find((a) => a.id === order.cast.patron)!;
    patron.pos = { ...e.state.player.pos, x: e.state.player.pos.x + 1 };
    act(e, { type: "interact", target: patron.id, action: "talk" });
    expect(order.ended).toBeUndefined();
    order.fired.push("worked");
    act(e, { type: "interact", target: patron.id, action: "talk" });
    expect(order.ended).toBe("delivered");
  });
  it("looses a named man-eater in lion country and ends when the player kills it", () => {
    const e = session();
    delete e.state.plot;
    const tsavo = { ...setting, lon: 38.5, lat: -3, year: 1898, culture: "east-southern-african" as const, settlement: "village" as const };
    expect(maneater.weight({ seed: "b", setting: tsavo, clock: 0, player: e.state.player, actors: e.state.actors, households: [] })).toBeGreaterThan(0);
    const plot = startPlot(e.state, tsavo, maneater.id)!;
    expect(plot.words.species).toBe("lion");
    e.advance(60);
    const beast = e.state.fauna?.find((g) => g.id === plot.refs?.beast);
    expect(beast?.maneater?.name).toBe(plot.words.beast);
    plot.fired.push("beast:slain");
    e.advance(60);
    expect(plot.ended).toBe("slain");
  });
  it("sends a raider to the household's pen at dusk and ends in the morning", () => {
    const e = session();
    e.state.player.origin = { ...e.state.player.origin!, livelihood: "shepherd" };
    delete e.state.plot;
    const gevaudan = { ...setting, lon: 3.5, lat: 44.7, year: 1765, culture: "european" as const, settlement: "village" as const };
    const plot = startPlot(e.state, gevaudan, raid.id)!;
    expect(plot.words.kind).toBe("wolf");
    e.advance(plot.deadline - 11 * 3600 - e.state.clock + 60);
    expect(e.state.fauna?.find((g) => g.id === plot.refs?.beast)?.stockRaid?.at).toBeTruthy();
    plot.fired.push("move");
    e.advance(plot.deadline - e.state.clock + 60);
    expect(["moved", "took", "killed"]).toContain(plot.ended);
  });
  it("flushes a pending PlotCard close fade on unmount without double-closing or closing an open card", () => {
    const callbacks = new Map<number, () => void>();
    let nextId = 1, closed = 0, thenCalled = 0;
    const schedule = (fn: () => void) => { const id = nextId++; callbacks.set(id, fn); return id; };
    const cancel = (id: number) => { callbacks.delete(id); };

    const open = cardCloseGate(() => { closed++; }, schedule, cancel);
    open.flush();
    expect(closed).toBe(0);

    const fading = cardCloseGate(() => { closed++; }, schedule, cancel);
    expect(fading.later(180, () => { thenCalled++; })).toBe(true);
    expect(fading.later(180, () => { thenCalled++; })).toBe(false);
    expect(callbacks.size).toBe(1);
    fading.flush();
    expect(callbacks.size).toBe(0);
    expect(closed).toBe(1);
    expect(thenCalled).toBe(1);
    fading.flush();
    fading.now(() => { thenCalled++; });
    expect(closed).toBe(1);
    expect(thenCalled).toBe(1);

    const normal = cardCloseGate(() => { closed++; }, schedule, cancel);
    normal.later(180, () => { thenCalled++; });
    const [pending] = [...callbacks.values()];
    callbacks.clear();
    pending();
    normal.flush();
    expect(closed).toBe(2);
    expect(thenCalled).toBe(2);
  });
});
