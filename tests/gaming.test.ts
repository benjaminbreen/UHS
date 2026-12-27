import { describe, expect, it } from "vitest";
import { augustus, throwBones, throwKind, winners } from "../src/core/games/knucklebones";
import { HOME, urApply, urMoves, urPick, urStart, type UrState } from "../src/core/games/ur";
import { choHan, hazard } from "../src/core/games/dice";
import { BAR, diceFor, pips, tablesApply, tablesEnd, tablesMoves, tablesPick, tablesStart, type TablesState } from "../src/core/games/tables";
import { owareMoves, owarePick, owarePlay, owareStart, sow, type OwareState } from "../src/core/games/oware";
import { random } from "../src/core/random";
import { openGameFor, tableGameFor } from "../src/content/games";
import { createSettingSession } from "../src/runtime/session";
import { venuesFor } from "../src/content/venues";
import { panelSetting } from "../scripts/review/panel";
import { doorApproach } from "../src/core/doors";

describe("knucklebones", () => {
  it("names the throws and lets Aphrodite beat a higher sum", () => {
    expect(throwKind([1, 3, 4, 6])).toBe("best");
    expect(throwKind([1, 1, 1, 1])).toBe("dog");
    expect(winners([[6, 6, 4, 6], [6, 1, 3, 4]])).toEqual([1]);
    expect(winners([[3, 3, 4, 4], [4, 4, 3, 3]])).toEqual([]);
  });
  it("pays a coin per one or six into the pool and Venus takes it", () => {
    expect(augustus([[1, 6, 3, 3], [6, 4, 1, 3], [4, 4, 3, 3]], 5)).toEqual({ pay: [2, 2, 0], take: [0, 9, 0], pot: 0 });
  });
  it("loaded bones throw more sixes", () => {
    let n = 0;
    const rand = () => random("bones", n++);
    const sixes = (loaded: number) => Array.from({ length: 2000 }, () => throwBones(rand, loaded)).flat().filter((s) => s === 6).length;
    expect(sixes(2)).toBeGreaterThan(sixes(0) * 1.8);
  });
});

describe("ur", () => {
  const at = (a: number[], b: number[], turn: 0 | 1 = 0): UrState => ({ pieces: [[...a, ...Array(7 - a.length).fill(0)], [...b, ...Array(7 - b.length).fill(0)]], turn });
  it("takes in the shared row but not on the middle rosette", () => {
    expect(urMoves(at([6], [9]), 3).find((m) => m.from === 6)?.capture).toBe(true);
    expect(urMoves(at([6], [8]), 2).some((m) => m.from === 6)).toBe(false);
    expect(urMoves(at([2], [2]), 1).find((m) => m.from === 2)?.capture).toBe(false);
  });
  it("needs the exact throw to bear off and gives another turn on a rosette", () => {
    expect(urMoves(at([13], []), 3).some((m) => m.from === 13)).toBe(false);
    const m = urMoves(at([13], []), 2).find((x) => x.from === 13)!;
    expect(m.to).toBe(HOME);
    expect(urApply(at([1], []), urMoves(at([1], []), 3).find((x) => x.from === 1)!).turn).toBe(0);
  });
  it("plays a whole game to a winner", () => {
    let s = urStart();
    let n = 0;
    for (let i = 0; i < 2000 && s.winner === undefined; i++) {
      const roll = [0, 1, 2, 3].filter(() => random("ur", n++) < 0.5).length;
      const moves = urMoves(s, roll);
      s = moves.length ? urApply(s, urPick(s, moves)) : { ...s, turn: (1 - s.turn) as 0 | 1 };
    }
    expect(s.winner).toBeDefined();
  });
});

describe("two dice", () => {
  it("calls chō on even and han on odd", () => {
    expect(choHan([3, 5])).toBe("chō");
    expect(choHan([2, 5])).toBe("han");
  });
  it("nicks and throws out on the first throw as Cotton gives it, then plays the chance", () => {
    expect(hazard(7, undefined, 7)).toBe("nick");
    expect(hazard(7, undefined, 11)).toBe("nick");
    expect(hazard(6, undefined, 12)).toBe("nick");
    expect(hazard(5, undefined, 12)).toBe("out");
    expect(hazard(9, undefined, 3)).toBe("out");
    expect(hazard(7, undefined, 4)).toBe("chance");
    expect(hazard(7, 4, 7)).toBe("out");
    expect(hazard(7, 4, 4)).toBe("nick");
    expect(hazard(7, 4, 9)).toBe("again");
  });
});

describe("tables", () => {
  it("moves a man a die at a time, never onto their point, and enters from the bar first", () => {
    const s = { ...tablesStart(), dice: diceFor([6, 5]) };
    const moves = tablesMoves(s).map((m) => `${m.from}-${m.to}`);
    expect(moves).toContain("24-18");
    expect(moves).not.toContain("24-19");
    const hit: TablesState = { ...s, bar: [1, 0] };
    expect(tablesMoves(hit).every((m) => m.from === BAR)).toBe(true);
  });
  it("hits a blot and blocks a made point", () => {
    const points = Array(24).fill(0);
    points[4] = 1; // side 0 on its 5
    points[1] = -1; // side 1's blot on side 0's 2
    points[2] = -2; // side 1 holds side 0's 3
    const s: TablesState = { points, bar: [0, 0], off: [14, 15], turn: 0, dice: [3, 2] };
    const moves = tablesMoves(s);
    expect(moves.some((m) => m.to === 3)).toBe(false);
    const hit = moves.find((m) => m.to === 2)!;
    expect(hit.hit).toBe(true);
    expect(tablesApply(s, hit).bar[1]).toBe(1);
  });
  it("plays a whole game to a winner", () => {
    let s = tablesStart();
    let n = 0;
    for (let i = 0; i < 1000 && s.winner === undefined; i++) {
      s = { ...s, dice: diceFor([1 + Math.floor(random("tables", n++) * 6), 1 + Math.floor(random("tables", n++) * 6)] as [number, number]) };
      s = tablesPick(s).reduce(tablesApply, s);
      if (s.winner === undefined) s = tablesEnd({ ...s, dice: [] });
    }
    expect(s.winner).toBeDefined();
    expect(pips(s, s.winner!)).toBe(0);
  });
});

describe("oware", () => {
  it("takes twos and threes back along their row, but not a grand slam", () => {
    const pits = [0, 0, 0, 0, 0, 2, 1, 2, 5, 0, 0, 0];
    const s: OwareState = { pits, stores: [0, 0], turn: 0, plies: 0 };
    expect(sow(s, 5)).toMatchObject({ took: 5 });
    const slam: OwareState = { ...s, pits: [0, 0, 0, 0, 0, 2, 1, 2, 0, 0, 0, 0] };
    expect(sow(slam, 5).took).toBe(0);
  });
  it("must feed an empty side", () => {
    const s: OwareState = { pits: [3, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], stores: [20, 24], turn: 0, plies: 0 };
    expect(owareMoves(s)).toEqual([5]);
  });
  it("plays a whole game out", () => {
    let s = owareStart();
    for (let i = 0; i < 400 && s.winner === undefined; i++) s = owarePlay(s, owarePick(s)).state;
    expect(s.winner).toBeDefined();
  });
});

describe("where the tables are", () => {
  const gaming = (place: string, year: number) => venuesFor(panelSetting(place, year), 200).find((v) => v.kind === "gaming-house" && !v.open)?.id;
  it("puts gaming houses where the record has them", () => {
    expect(gaming("alexandria", -332)).toBe("venue.kybeion");
    expect(gaming("rome", 100)).toBe("venue.roman-gaming");
    expect(gaming("kyoto", 1750)).toBe("venue.bakuchi");
    expect(gaming("london", 1700)).toBe("venue.gaming-house");
    expect(gaming("nile", 1500)).toBeUndefined();
  });
  it("picks the game of the place and age", () => {
    expect(tableGameFor(panelSetting("alexandria", -332), "gaming-house")?.id).toBe("knucklebones-greek");
    expect(tableGameFor(panelSetting("rome", 100), "gaming-house")?.id).toBe("knucklebones-roman");
    expect(tableGameFor(panelSetting("mesopotamia", -500), "tavern")?.id).toBe("ur");
    expect(tableGameFor(panelSetting("london", 1700), "gaming-house")?.id).toBe("hazard");
    expect(tableGameFor(panelSetting("kyoto", 1750), "gaming-house")?.id).toBe("chohan");
  });
});

describe("street games", () => {
  it.runIf(!!process.env.FULL)("sits idle people down to the local game in the street, and lets the player in", () => {
    expect(openGameFor(panelSetting("london", 1400))?.id).toBe("hazard");
    expect(openGameFor(panelSetting("kyoto", 1750))?.id).toBe("chohan");
    expect(openGameFor(panelSetting("mesopotamia", 900))?.id).toBe("nard");
    expect(openGameFor(panelSetting("london", 1900))).toBeUndefined();
    const e = createSettingSession(panelSetting("alexandria", -244), "games");
    const home = e.world.place(e.state.player.pos.space);
    if (home) e.state.player.pos = { ...doorApproach(home), space: "outside" };
    const noon = Math.floor(e.state.clock / 86400) * 86400 + 11 * 3600;
    e.advance(noon - e.state.clock);
    let circle;
    for (let i = 0; i < 42 && !(circle = e.gameCircles().find((c) => c.players.every((a) => a.pos.x === a.errand!.to.x && a.pos.y === a.errand!.to.y))); i++) e.advance(600);
    expect(circle?.game.id).toBe("knucklebones-greek");
    expect(circle!.players).toHaveLength(3);
    e.state.player.pos = { x: circle!.at.x, y: circle!.at.y + 2, space: "outside" };
    expect(e.gameCircleHere()).toBeDefined();
    expect(e.validate({ type: "gamble", game: "knucklebones-greek", net: 0, minutes: 10 })).toBeUndefined();
  });
});
