import { describe, expect, it } from "vitest";
import {
  doorAccess,
  doorApproach,
  doorCell,
  makeDoor,
  paintedDoor,
  startsOpen,
} from "../src/core/doors";
import type { Place } from "../src/core/types";
import { createSession, createSettingSession } from "../src/runtime/session";
import { panelSetting } from "../scripts/review/panel";

let serial = 0;
const act = (
  e: ReturnType<typeof createSession>,
  command: Parameters<typeof e.act>[0]["command"],
) =>
  e.act({
    actionId: `door-${serial++}`,
    expectedRevision: e.state.revision,
    command,
  });

const place = (over: Partial<Place> = {}): Place => ({
  id: "house",
  name: "House",
  description: "",
  x: 10,
  y: 10,
  w: 6,
  h: 4,
  sprite: "house-thatch",
  entrance: { x: 13, y: 14 },
  access: "household",
  owner: "elder",
  claim: "",
  entranceLabel: "Enter",
  ...over,
});

describe("doors", () => {
  it("sits in the wall, not on the street the visitor stands in", () => {
    expect(doorCell(place())).toEqual({ x: 13, y: 13 });
    expect(doorCell(place({ entrance: { x: 9, y: 12 } }))).toEqual({
      x: 10,
      y: 12,
    });
    expect(doorCell(place({ entrance: { x: 16, y: 12 } }))).toEqual({
      x: 15,
      y: 12,
    });
    expect(doorCell(place({ entrance: { x: 13, y: 9 } }))).toEqual({
      x: 13,
      y: 10,
    });
  });

  it("carries the place it opens, and starts as its kind of door does", () => {
    const door = makeDoor(place());
    expect(door.open).toBe(startsOpen(place()));
    // A shop stands open; a house is shut unless its own hash says otherwise.
    expect(startsOpen(place({ access: "public" }))).toBe(true);
    expect(door.placeId).toBe("house");
    expect(door.owner).toBe("elder");
    expect(door.pos).toEqual({ x: 13, y: 13, space: "outside" });
  });

  it("opens for the invited whatever the hour", () => {
    for (const hour of [3, 12, 23])
      expect(
        doorAccess({
          access: "household",
          invited: true,
          occupied: false,
          hour,
        }),
      ).toBe("open");
  });

  it("answers a household door only when somebody is home", () => {
    const at = (occupied: boolean) =>
      doorAccess({ access: "household", invited: false, occupied, hour: 12 });
    expect(at(true)).toBe("knock");
    expect(at(false)).toBe("barred");
  });

  it("shuts a public door outside its hours", () => {
    const at = (hour: number) =>
      doorAccess({ access: "public", invited: false, occupied: true, hour });
    expect(at(5)).toBe("barred");
    expect(at(6)).toBe("open");
    expect(at(19)).toBe("open");
    expect(at(20)).toBe("barred");
  });
});

describe("knocking", () => {
  it("answers, refuses or stays silent, and grants standing only when answered", () => {
    const e = createSession();
    const b = e.world.places.find((p) => p.access === "household")!;
    const door = e.doorOf(b.id)!;
    e.state.player.pos = { ...doorApproach(b), space: "outside" };
    const knock = () =>
      act(e, { type: "interact", target: door.id, action: "knock" });
    const last = () => e.state.events.at(-1)?.text ?? "";

    // Nobody home: a knock costs half a minute and nothing else.
    for (const a of e.state.actors) a.pos = { ...a.pos, space: "outside" };
    expect(knock().status).toBe("completed");
    expect(last()).toMatch(/Nobody answers/);
    expect(door.open).toBe(false);
    expect(e.state.permissions[b.owner] ?? 0).toBeLessThanOrEqual(
      e.state.clock,
    );

    // Somebody home, in daylight, who does not dislike the player.
    const resident = e.state.actors[0];
    resident.pos = { x: 4, y: 4, space: b.id };
    resident.trust = 1;
    e.state.clock = Math.floor(e.state.clock / 86400) * 86400 + 12 * 3600;
    expect(knock().status).toBe("completed");
    expect(last()).toMatch(/opens the door/);
    expect(door.open).toBe(true);
    expect(e.state.permissions[b.owner]).toBeGreaterThan(e.state.clock);
    expect(resident.pos.space).toBe("outside");
    expect(e.doorAnswer).toBe(resident.id);
  });

  it("is refused by a resident who mistrusts the caller", () => {
    const e = createSession();
    const b = e.world.places.find((p) => p.access === "household")!;
    const door = e.doorOf(b.id)!;
    e.state.player.pos = { ...doorApproach(b), space: "outside" };
    const resident = e.state.actors[0];
    resident.pos = { x: 4, y: 4, space: b.id };
    resident.trust = -1;
    e.state.clock = Math.floor(e.state.clock / 86400) * 86400 + 12 * 3600;
    act(e, { type: "interact", target: door.id, action: "knock" });
    expect(e.state.events.at(-1)?.text).toMatch(/go away/);
    expect(door.open).toBe(false);
  });

  it("is turned away at night whoever is inside", () => {
    const e = createSession();
    const b = e.world.places.find((p) => p.access === "household")!;
    const door = e.doorOf(b.id)!;
    e.state.player.pos = { ...doorApproach(b), space: "outside" };
    const resident = e.state.actors[0];
    resident.pos = { x: 4, y: 4, space: b.id };
    resident.trust = 2;
    e.state.clock = Math.floor(e.state.clock / 86400) * 86400 + 23 * 3600;
    act(e, { type: "interact", target: door.id, action: "knock" });
    expect(e.state.events.at(-1)?.text).toMatch(/daylight/);
    expect(door.open).toBe(false);
  });

  it("lets a shop's own household in after hours", () => {
    const e = createSession();
    const b = e.world.places.find((p) => p.access === "household")!;
    b.access = "public";
    e.state.clock = Math.floor(e.state.clock / 86400) * 86400 + 23 * 3600;
    expect(e.doorVerdict(b, b.owner)).toBe("open");
    expect(e.doorVerdict(b, "stranger")).toBe("barred");
  });
});

describe("walking through", () => {
  it("goes in at an open door and back out at the interior's exit", () => {
    const e = createSession();
    const b = e.world.places.find((p) => e.doorOf(p.id))!;
    const door = e.doorOf(b.id)!;
    door.open = true;
    // One step short of the doorway, facing it.
    const from = doorApproach(b);
    e.state.player.pos = { ...from, space: "outside" };
    act(e, {
      type: "move",
      dx: door.pos.x - from.x,
      dy: door.pos.y - from.y,
    });
    expect(e.state.player.pos.space).toBe(b.id);

    const exit = e.state.objects.find(
      (o) => o.kind === "exit" && o.pos.space === b.id,
    )!;
    const p = e.state.player.pos;
    act(e, { type: "move", dx: exit.pos.x - p.x, dy: exit.pos.y - p.y });
    expect(e.state.player.pos).toEqual({
      ...doorApproach(b),
      space: "outside",
    });
  });

  it("will not walk through a shut door", () => {
    const e = createSession();
    const b = e.world.places.find((p) => e.doorOf(p.id))!;
    const door = e.doorOf(b.id)!;
    door.open = false;
    const from = doorApproach(b);
    e.state.player.pos = { ...from, space: "outside" };
    act(e, {
      type: "move",
      dx: door.pos.x - from.x,
      dy: door.pos.y - from.y,
    });
    expect(e.state.player.pos.space).toBe("outside");
  });

  it.runIf(!!process.env.FULL)("puts the doorway where the building's art paints its door, and walks in from its step", () => {
    const e = createSettingSession({ ...panelSetting("rome", 100), season: "summer" }, "doors");
    const painted = e.world.places.filter((p) => paintedDoor(p));
    const aligned = painted.filter((p) => {
      const a = paintedDoor(p)!, d = doorCell(p);
      return a.x === d.x && a.y === d.y;
    });
    expect(aligned.length / painted.length).toBeGreaterThan(0.95);
    // No door cell looked up beforehand: stepping onto one is enough.
    for (const b of aligned.slice(0, 20)) {
      const door = e.state.objects.find((o) => o.kind === "door" && o.placeId === b.id)!;
      door.open = true;
      const d = doorCell(b), from = doorApproach(b);
      expect(e.blocked(from.x, from.y, "outside"), `${b.sprite} step`).toBe(false);
      for (const a of e.state.actors) if (a.pos.space === "outside" && Math.abs(a.pos.x - d.x) <= 1 && Math.abs(a.pos.y - d.y) <= 2) a.pos = { x: 9999, y: 9999, space: "outside" };
      e.state.player.pos = { ...from, space: "outside" };
      const move = act(e, { type: "move", dx: d.x - from.x, dy: d.y - from.y });
      expect(move.status, `${b.sprite}: ${move.reason ?? ""}`).toBe("completed");
      expect(e.state.player.pos.space, b.sprite).toBe(b.id);
    }
  });
});

describe("breaking in", () => {
  it.runIf(!!process.env.FULL)("takes a shut door down with an axe, and the household comes at the one who did it", () => {
    const e = createSettingSession({ ...panelSetting("london", 1400), season: "summer" }, "break-in");
    e.state.clock = Math.floor(e.state.clock / 86400) * 86400 + 11 * 3600;
    const h = e.state.households!.find((g) => g.residence && !g.members.includes("player") && g.members.length)!;
    const house = e.world.place(h.residence!)!;
    const door = e.state.objects.find((o) => o.kind === "door" && o.placeId === house.id)!;
    door.open = false;
    // A grown householder at home.
    const inside = e.state.actors.find((a) => a.id === h.members[0])!;
    inside.age = 35;
    const room = e.interiorOf(house.id)!;
    inside.pos = { ...room.entry, x: room.entry.x, y: room.entry.y - 1, space: house.id };
    const d = doorCell(house), from = doorApproach(house);
    for (const a of e.state.actors) if (a !== inside && a.pos.space === "outside" && Math.abs(a.pos.x - d.x) <= 1 && Math.abs(a.pos.y - d.y) <= 2) a.pos = { x: 9999, y: 9999, space: "outside" };
    e.state.objects.push({ id: "axe-in-hand", name: "Hafted axe", kind: "container", prop: "axe", carriedBy: "player", pos: { ...from, space: "outside" }, sprite: "study-prop-axe-0", inventory: {} });
    e.state.player.held = "axe-in-hand";
    e.state.player.pos = { ...from, space: "outside" };
    e.state.player.direction = d.y < from.y ? 0 : d.x > from.x ? 1 : d.y > from.y ? 2 : 3;
    for (let n = 0; n < 3 && !door.broken; n++) act(e, { type: "swing" });
    expect(door.broken).toBe(true);
    expect(door.open).toBe(true);
    expect(inside.terror?.fight).toBe(true);
    // Broken, it will not shut again.
    act(e, { type: "interact", target: door.id, action: "close" });
    expect(door.open).toBe(true);
    // In through the wreck; they come at you and you take blows.
    act(e, { type: "move", dx: d.x - from.x, dy: d.y - from.y });
    expect(e.state.player.pos.space).toBe(house.id);
    const health = e.state.player.health ?? 100;
    for (let n = 0; n < 12; n++) act(e, { type: "wait", seconds: 6 });
    expect(e.state.player.health ?? 100).toBeLessThan(health);
  });

  it("shouts: capitals, and every stop an exclamation", async () => {
    const { shout } = await import("../src/narrator/dialogue");
    expect(shout("Get out of my house. Who are you?")).toBe("GET OUT OF MY HOUSE!! WHO ARE YOU!!");
  });
});

