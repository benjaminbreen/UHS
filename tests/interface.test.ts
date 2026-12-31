import { afterEach, describe, expect, it, vi } from "vitest";
import { glyphForPower } from "../src/content/beliefs/icons";
import { hourOf, PROFILE_TABS, tabBeside } from "../src/ui/ProfileScreen";
import { chosenInterface, INTERFACE_KEY } from "../src/ui/theme";
import { clearOf, groupPrompts, keepIn, leading, shortVerb } from "../src/ui/world-prompts";
import type { Verb } from "../src/runtime/session";

describe("the choice of interface", () => {
  const visit = (search: string, kept?: string) => {
    vi.stubGlobal("location", { search });
    vi.stubGlobal("localStorage", { getItem: (key: string) => (key === INTERFACE_KEY ? (kept ?? null) : null) });
  };
  afterEach(() => vi.unstubAllGlobals());
  it("defaults to New without a valid choice", () => {
    visit("");
    expect(chosenInterface()).toBe("new");
    visit("", "nonsense");
    expect(chosenInterface()).toBe("new");
  });
  it("keeps the choice, and lets a link overrule it for one visit", () => {
    visit("", "new");
    expect(chosenInterface()).toBe("new");
    visit("?ui=classic", "new");
    expect(chosenInterface()).toBe("classic");
    visit("", "classic");
    expect(chosenInterface()).toBe("classic");
    visit("?ui=new&style=pixel", "classic");
    expect(chosenInterface()).toBe("new");
  });
});

describe("prompts over the world", () => {
  it("gathers what acts on one thing, and leaves the rest loose", () => {
    const { over, loose } = groupPrompts([{ target: "nadia", node: "F" }, { target: "nadia", node: "T" }, undefined, { target: "sacks", node: "E" }, { node: "X" }]);
    expect(over).toEqual([["nadia", ["F", "T"]], ["sacks", ["E"]]]);
    expect(loose).toEqual(["X"]);
  });
  it("leads with what is nearer to hand than a wave", () => {
    expect(groupPrompts([false, { target: "door", node: "E" }, { target: "neighbour", node: "F" }]).lead).toBe("door");
    expect(groupPrompts([{ node: "F" }, { target: "trader", node: "T" }]).lead).toBeUndefined();
    const verb = (kind: Verb["kind"]) => ({ kind, label: kind }) as Verb;
    expect(leading(verb("wave"), verb("door"))?.kind).toBe("door");
    expect(leading(verb("talk"), verb("door"))?.kind).toBe("talk");
    expect(leading(verb("wave"), verb("climb"))?.kind).toBe("wave");
    expect(leading(undefined, verb("door"))?.kind).toBe("door");
  });
  it("drops a name already standing over it, and nothing else", () => {
    expect(shortVerb("Talk to Nadia", "Nadia")).toBe("Talk");
    expect(shortVerb("Trade with Umm", "Umm Kulthum")).toBe("Trade");
    expect(shortVerb("Order from Li Wei", "Li Wei")).toBe("Order");
    expect(shortVerb("Look inside grain sacks", "Nadia")).toBe("Look inside grain sacks");
    expect(shortVerb("Talk to Nadia")).toBe("Talk to Nadia");
  });
  it("stays in the window and clear of the open panel", () => {
    const size = { w: 200, h: 40 }, pane = { w: 1280, h: 800 };
    expect(keepIn({ x: 10, y: 5 }, size, pane)).toEqual({ x: 112, y: 52 });
    expect(keepIn({ x: 1270, y: 790 }, size, { ...pane, w: pane.w - 336 })).toEqual({ x: 1280 - 336 - 112, y: 704 });
  });
  it("rises above a prompt already there", () => {
    const placed = [{ x: 500, y: 300, w: 180, h: 60 }];
    const size = { w: 200, h: 40 }, pane = { w: 1280, h: 800 };
    expect(clearOf({ x: 520, y: 290 }, size, placed, pane).y).toBe(232);
    expect(clearOf({ x: 900, y: 290 }, size, placed, pane).y).toBe(290);
    expect(clearOf({ x: 700, y: 12 }, size, [{ x: 500, y: 96, w: 60, h: 80 }], { w: 600, h: 540 }).y).toBe(144);
  });
});

describe("the profile", () => {
  it("turns the figure an hour with each tab, from five o'clock", () => {
    expect(PROFILE_TABS.map(([id]) => hourOf(id))).toEqual([5, 6, 7, 8, 9]);
  });
  it("goes round at either end", () => {
    expect(tabBeside("profile", 1)).toBe("household");
    expect(tabBeside("profile", -1)).toBe("ideology");
    expect(tabBeside("ideology", 1)).toBe("profile");
  });
  it("draws God as a star, not a face", () => {
    for (const name of ["God", "Allah"]) expect(glyphForPower({ name, rank: "paramount", domain: "creation, judgement" } as Parameters<typeof glyphForPower>[0])).toBe("star");
  });
});
