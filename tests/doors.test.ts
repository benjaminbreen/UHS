import { describe, expect, it, vi } from "vitest";
import {
  doorAccess,
  doorApproach,
  doorCell,
  makeDoor,
  paintedDoor,
  startsOpen,
} from "../src/core/doors";
import type { Place } from "../src/core/types";
import { createSession, createSettingSession, Runtime } from "../src/runtime/session";
import { visitGreeting } from "../src/content/history/households";
import { resolveSetting } from "../src/content/geography/resolve";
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
    const resident = e.state.actors.find(a => a.id === b.owner)!;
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
    const resident = e.state.actors.find(a => a.id === b.owner)!;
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
    const resident = e.state.actors.find(a => a.id === b.owner)!;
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

describe("private visits", () => {
  function doorstep() {
    const e = createSession();
    const b = e.world.places.find(p => p.access === "household")!;
    const door = e.doorOf(b.id)!;
    const owner = e.state.actors.find(a => a.id === b.owner)!;
    owner.householdId = "host";
    e.state.households = [{ id: "host", residence: b.id, members: [owner.id], home: owner.home!, storeId: "" }];
    owner.pos = { x: 4, y: 4, space: b.id };
    owner.offRoutine = true;
    const from = { ...doorApproach(b), space: "outside" };
    e.state.player.pos = { ...from };
    door.open = true;
    const move = { type: "move", dx: door.pos.x - from.x, dy: door.pos.y - from.y } as const;
    const enter = { type: "interact", action: "enter", target: b.id } as const;
    const ask = { type: "interact", action: "knock", target: door.id } as const;
    return { e, b, door, owner, move, enter, ask, from };
  }

  it("stops a step, Enter and seek outside, with no visit or opinion change on dismissal", () => {
    const { e, move, enter, from, owner } = doorstep();
    const r = new Runtime(e, { cacheTerrain: false });
    r.ambientRate = 0;
    const before = { clock: e.state.clock, trust: owner.trust, events: e.state.events.length };
    try {
      for (const c of [move, enter]) {
        expect(act(e, c)).toMatchObject({ status: "rejected", elapsedSeconds: 0 });
        r.command(c);
        expect(r.visit?.title).toContain(owner.name);
        r.command(move);
        r.visitChoice(r.visit!, "leave");
      }
      r.setOff({ kind: "seek", actor: owner.id, label: owner.name });
      r.tick();
      expect(r.autopilot).toBeUndefined();
      expect(r.visit?.phase).toBe("ask");
      r.visitChoice(r.visit!, "leave");
      expect(e.state.player.pos).toEqual(from);
      expect({ clock: e.state.clock, trust: owner.trust, events: e.state.events.length }).toEqual(before);
    } finally { r.dispose(); }
  });

  it.each([false, true])("asks at the actual door (open=%s) and waits for a fresh Enter", open => {
    const { e, b, door, owner, from, enter, ask } = doorstep();
    door.open = open;
    b.entrance = { x: from.x + 10, y: from.y };
    const r = new Runtime(e, { cacheTerrain: false });
    r.ambientRate = 0;
    try {
      const before = e.state.clock;
      r.command(open ? enter : ask);
      const shown = r.visit!;
      r.visitChoice(shown, "ask");
      r.visitChoice(shown, "ask");
      expect(e.state.clock).toBe(before + 30);
      expect(door.knocked).toBe(open ? undefined : e.state.clock);
      expect(r.visit?.reply, `${owner.activity} at ${owner.pos.space} (${owner.trust})`).toContain("Come in");
      expect(e.state.permissions[b.owner]).toBe(e.state.clock + 3600);
      expect(owner.trust).toBe(1);
      expect(r.visit?.invited).toBe(true);
      expect(e.state.player.pos).toEqual(from);
      expect(owner.pos).not.toEqual(from);
      r.visitChoice(r.visit!, "enter");
      expect(e.state.player.pos.space).toBe(b.id);
      expect(e.confronting).toBeUndefined();
    } finally { r.dispose(); }
  });

  it("does not let a visitor, sleeper or dead resident admit anyone", () => {
    const { e, b, owner, ask } = doorstep();
    const guest = e.state.actors.find(a => a.id !== owner.id)!;
    guest.pos = { ...owner.pos };
    guest.offRoutine = true;
    const advance = e.advance.bind(e);
    vi.spyOn(e, "advance").mockImplementation(seconds => advance(seconds, owner.id));
    owner.activity = "Sleeping";
    act(e, ask);
    expect(e.doorReply).toContain("Nobody");
    owner.activity = "At home";
    owner.dead = "illness";
    act(e, ask);
    expect(e.doorReply).toContain("Nobody");
    expect(e.state.permissions[b.owner]).toBeUndefined();
  });

  it.each([6, 30])("an interruption at %i seconds supersedes the answer", seconds => {
    const { e, b, door, owner, ask } = doorstep();
    door.open = false;
    vi.spyOn(e, "advance").mockImplementationOnce(() => {
      e.state.clock += seconds;
      e.state.encounter = { card: "road" } as NonNullable<typeof e.state.encounter>;
    });
    act(e, ask);
    expect(e.doorReply).toBeUndefined();
    expect(e.state.permissions[b.owner]).toBeUndefined();
    expect(door.open).toBe(false);
    expect(owner.pos.space).toBe(b.id);
  });

  it.each([1, 2, 9, 10])("checks permission through the crossing, including expiry at %i seconds", seconds => {
    const { e, b, move, enter, from } = doorstep();
    e.state.permissions[b.owner] = e.state.clock + seconds;
    e.state.asks = [{ id: "visit", by: b.owner, kind: "go-to", place: b.id, what: "Come over", at: e.state.clock, until: e.state.clock + 3600 }];
    expect(act(e, seconds <= 2 ? move : enter)).toMatchObject({ status: "rejected", elapsedSeconds: 0 });
    expect(e.state.asks).toHaveLength(1);
    expect(e.state.player.pos).toEqual(from);
  });

  it("allows home, invited and public entry without asking, but never forces a shut door", () => {
    const { e, b, door, move, enter } = doorstep();
    e.state.households!.push({ ...e.state.households![0], id: "shared", members: [e.state.player.id] });
    expect(e.visitDoor(move)).toBeUndefined();
    e.state.households!.pop();
    e.state.permissions[b.owner] = e.state.clock + 11;
    expect(e.visitDoor(enter)).toBeUndefined();
    e.state.permissions[b.owner] = 0;
    b.access = "public";
    expect(e.visitDoor(enter)).toBeUndefined();
    expect(e.welcomeIn(b.id)).toBe(false);
    e.state.permissions[b.owner] = e.state.clock + 3600;
    expect(e.welcomeIn(b.id)).toBe(true);
    e.state.permissions[b.owner] = 0;
    b.access = "household";
    door.open = false;
    expect(act(e, { ...enter, uninvited: true }).status).toBe("rejected");
  });

  it("requires a fresh separate confirmation for one uninvited visit", () => {
    const { e, b, enter, door, from } = doorstep();
    const r = new Runtime(e, { cacheTerrain: false });
    try {
      r.command(enter);
      const first = r.visit!;
      r.visitChoice(first, "risk");
      r.visitChoice(first, "confirm");
      expect(e.state.player.pos).toEqual(from);
      door.open = false;
      r.visitChoice(r.visit!, "confirm");
      expect(e.state.player.pos).toEqual(from);
      door.open = true;
      r.command(enter);
      r.visitChoice(r.visit!, "risk");
      r.visitChoice(r.visit!, "confirm");
      expect(e.state.player.pos.space).toBe(b.id);
      expect(e.state.permissions[b.owner]).toBeUndefined();
    } finally { r.dispose(); }
  });

  it("indexes new entrances by place and cell when another settlement activates", () => {
    const { e, door } = doorstep();
    const next = { ...door, id: "another-door", placeId: "another", pos: { ...door.pos, x: 500, y: 500 } };
    e.world.activate = () => { e.world.initialObjects.push(next); };
    e.state.player.pos = { ...next.pos, y: 501 };
    e.populateNearby();
    expect(e.doorOf("another")?.id).toBe(next.id);
    expect(e.doorNear(e.state.player.pos)?.id).toBe(next.id);
  });

  it("calls out at an open Kochi courtyard, not at every door", () => {
    const start = resolveSetting("Housewife in Kochi 360 CE", "kochi-751");
    if ("error" in start) throw Error(start.error);
    const s = start.setting;
    const { owner } = doorstep();
    expect(visitGreeting(s, owner, "caller", true)).toBe("Call out and ask");
    expect(visitGreeting(s, owner, "caller", false)).toBe("Knock and ask");
    expect(visitGreeting({ ...s, year: 1900 }, owner, "caller", true)).toBe("Ask to enter");
  });

  it("uses the caller's individual observance, not a city-wide rule", () => {
    const start = resolveSetting("Istanbul 1600");
    if ("error" in start) throw Error(start.error);
    const { owner } = doorstep();
    owner.id = "visitor";
    owner.origin = { revision: 1, community: "ottoman-muslim", profile: "local", belief: "ottoman-muslim", livelihood: "merchant", notes: [] };
    expect(visitGreeting(start.setting, owner, "visit-1", true)).toBe("Greet and ask to enter");
    expect(visitGreeting(start.setting, owner, "visit-0", true)).toBe("Ask to enter");
  });

  it("preserves near-arrival actions and focus approach on open and shut private doors from across the street", () => {
    const { e, b, door, from } = doorstep();
    e.state.player.pos = { x: from.x, y: from.y + 4, space: "outside" };
    const hasAction = (id: string, near: boolean, action: string) =>
      e.inspect(id, near)!.affordances.find(a => a.command.type === "interact" && a.command.action === action);
    expect(hasAction(b.id, false, "enter")?.enabled).toBe(false);
    expect(hasAction(b.id, true, "enter")?.enabled).toBe(true);
    expect(hasAction(door.id, false, "knock")).toMatchObject({ enabled: false, label: e.visitLabel(door) });
    expect(hasAction(door.id, true, "knock")).toMatchObject({ enabled: true, label: e.visitLabel(door) });
    expect(e.focus(door.id)!.affordances.find(a => a.command.type === "interact" && a.command.action === "knock"))
      .toMatchObject({ enabled: true, approach: true, label: e.visitLabel(door) });
    door.open = false;
    expect(e.focus(door.id)!.affordances.find(a => a.command.type === "interact" && a.command.action === "knock"))
      .toMatchObject({ enabled: true, approach: true, label: e.visitLabel(door) });
  });

  it("ignores blocked diagonal corners, carts, ploughs, stocks, fire and shove-expired permission", () => {
    const { e, b, door, owner, move, from } = doorstep();
    // Diagonal step past a blocked orthogonal wall cell must not open the visit modal or enter.
    const diagFrom = { x: door.pos.x + 1, y: from.y, space: "outside" };
    const diag = { type: "move", dx: -1, dy: door.pos.y - from.y } as const;
    e.state.player.pos = { ...diagFrom };
    const origBlocked = e.world.blocked.bind(e.world);
    e.world.blocked = (x, y, space) => (x === diagFrom.x && y === door.pos.y) || origBlocked(x, y, space);
    expect(e.visitDoor(diag)).toBeUndefined();
    expect(act(e, diag).status).toBe("rejected");
    expect(e.state.player.pos.space).toBe("outside");
    e.world.blocked = origBlocked;

    e.state.player.pos = { ...from };
    e.state.player.drivingCart = { cart: "c1", kind: "cart", harness: "draft", draft: [] } as never;
    expect(e.visitDoor(move)).toBeUndefined();
    delete e.state.player.drivingCart;

    e.state.player.guidingPlough = "p1" as never;
    expect(e.visitDoor(move)).toBeUndefined();
    delete e.state.player.guidingPlough;

    e.state.player.stocked = e.state.clock + 60;
    expect(e.visitDoor(move)).toBeUndefined();
    delete e.state.player.stocked;

    e.state.fires = [{ x: 1, y: 1, place: b.id, until: e.state.clock + 120 }];
    expect(e.visitDoor(move)).toBeUndefined();
    e.state.fires = [];

    // Shove effort pushes arrival past a short invitation window.
    const blocker = e.state.actors.find(a => a.id !== owner.id && a.kind === "human")!;
    blocker.pos = { ...door.pos };
    e.state.permissions[b.owner] = e.state.clock + 2;
    expect(e.visitDoor(move)).toBeTruthy();
  });

  it("rejects mounted and perched door attempts immediately without opening the visit modal or burning time", () => {
    const { e, door, enter, ask, from } = doorstep();
    const openCmd = { type: "interact", target: door.id, action: "open" } as const;
    const clock = e.state.clock;

    e.state.player.riding = { id: "horse-1", name: "Horse", kind: "horse", gait: "walk", speed: 0 } as never;
    expect(e.visitDoor(enter)).toBeUndefined();
    expect(e.visitDoor(ask)).toBeUndefined();
    for (const c of [enter, ask, openCmd]) {
      expect(act(e, c)).toMatchObject({ status: "rejected", reason: "Dismount first.", elapsedSeconds: 0 });
    }
    delete e.state.player.riding;

    e.state.player.perch = { label: "the wall", x: from.x, y: from.y } as never;
    expect(e.visitDoor(enter)).toBeUndefined();
    expect(e.visitDoor(ask)).toBeUndefined();
    for (const c of [enter, ask, openCmd]) {
      expect(act(e, c)).toMatchObject({ status: "rejected", reason: "Climb down from the wall first.", elapsedSeconds: 0 });
    }
    delete e.state.player.perch;

    door.open = false;
    e.state.player.drivingCart = { vehicle: "cart-1", haltedAt: e.state.clock } as never;
    expect(e.visitDoor(enter)).toBeUndefined();
    expect(e.visitDoor(ask)).toBeUndefined();
    for (const c of [enter, ask, openCmd]) {
      expect(act(e, c)).toMatchObject({ status: "rejected", reason: "Halt the cart and hand back the reins to step down.", elapsedSeconds: 0 });
    }
    delete e.state.player.drivingCart;
    expect(e.state.clock).toBe(clock);
    expect(e.state.player.pos).toEqual(from);
  });

  it("aborts enter and knock when the caller is displaced, stocked, or the building loses its roof mid-action", () => {
    const { e, b, door, enter, ask, from } = doorstep();
    const orig = e.advance.bind(e);
    vi.spyOn(e, "advance").mockImplementationOnce((sec) => { orig(sec); e.state.player.pos = { x: from.x + 6, y: from.y, space: "outside" }; });
    act(e, { ...enter, uninvited: true });
    expect(e.state.player.pos.space).toBe("outside");

    e.state.player.pos = { ...from };
    vi.spyOn(e, "advance").mockImplementationOnce((sec) => { orig(sec); e.state.player.stocked = e.state.clock + 120; });
    act(e, { ...enter, uninvited: true });
    expect(e.state.player.pos.space).toBe("outside");
    delete e.state.player.stocked;

    e.state.player.pos = { ...from };
    const origStructure = b.structure;
    vi.spyOn(e, "advance").mockImplementationOnce((sec) => { orig(sec); b.structure = { fabric: "timber", roof: 0.2, wall: 1 } as never; });
    act(e, { ...enter, uninvited: true });
    expect(e.state.player.pos.space).toBe("outside");
    b.structure = origStructure;

    // During a 30s knock, losing the roof aborts the knock and closes visit without granting permission.
    const r = new Runtime(e, { cacheTerrain: false });
    r.ambientRate = 0;
    try {
      door.open = false;
      r.command(ask);
      vi.spyOn(e, "advance").mockImplementationOnce((sec) => { orig(sec); b.structure = { fabric: "timber", roof: 0.2, wall: 1 } as never; });
      r.visitChoice(r.visit!, "ask");
      expect(e.doorReply).toBeUndefined();
      expect(e.state.permissions[b.owner]).toBeUndefined();
      expect(r.visit).toBeUndefined();
    } finally { b.structure = origStructure; r.dispose(); }
  });

  it("handles multi-household confrontation, non-private trespass/knock, non-stacking answerer and replay reset", () => {
    const { e, b, door, owner, enter, ask, from } = doorstep();
    const second = e.state.actors.find(a => a.id !== owner.id && a.kind === "human")!;
    second.householdId = "host-2";
    second.trust = 0;
    second.relations = [];
    e.state.households!.push({ id: "host-2", residence: b.id, members: [second.id], home: owner.home!, storeId: "" });

    // Non-private household room (venueRoom) still triggers trespassing for its household.
    b.venueRoom = { venue: b.id, room: "back" };
    e.state.player.pos = { x: 4, y: 4, space: b.id };
    second.pos = { x: 5, y: 4, space: b.id };
    expect(e.trespassing(second)).toBe(true);
    delete b.venueRoom;

    // Answerer stepping outside avoids standing on top of another actor.
    e.state.player.pos = { ...from };
    owner.pos = { x: 4, y: 4, space: b.id };
    owner.trust = 1;
    const bystander = second;
    bystander.pos = { x: from.x + 1, y: from.y, space: "outside" };
    door.open = false;
    e.state.clock = Math.floor(e.state.clock / 86400) * 86400 + 12 * 3600;
    act(e, ask);
    expect(owner.pos.space).toBe("outside");
    expect(owner.pos).not.toEqual(bystander.pos);
    expect(owner.pos).not.toEqual(from);

    // Non-private household room (venueRoom) lets a non-owner occupant answer a shut door.
    b.venueRoom = { venue: b.id, room: "back" };
    door.open = false;
    e.state.permissions[b.owner] = 0;
    owner.pos = { x: from.x + 10, y: from.y + 10, space: "outside" };
    bystander.pos = { x: 4, y: 4, space: b.id };
    bystander.trust = 1;
    bystander.offRoutine = true;
    e.state.player.pos = { ...from };
    act(e, ask);
    expect(e.doorAnswer).toBe(bystander.id);
    delete b.venueRoom;

    // loadReplay clears any open visit dialog before rebuilding the engine.
    e.state.player.pos = { ...from };
    e.state.permissions[b.owner] = 0;
    door.open = true;
    const r = new Runtime(e, { cacheTerrain: false });
    try {
      r.command(enter);
      expect(r.visit).toBeTruthy();
      r.loadReplay({ manifest: e.state.manifest, commands: [] });
      expect(r.visit).toBeUndefined();
    } finally { r.dispose(); }
  });

  it("aborts enter and knock on mid-action fire without ever marking visit invited", () => {
    const { e, b, owner, enter, from } = doorstep();
    const orig = e.advance.bind(e);
    vi.spyOn(e, "advance").mockImplementationOnce((sec) => {
      orig(sec);
      e.state.fires = [{ x: 1, y: 1, place: b.id, until: e.state.clock + 120 }];
    });
    act(e, { ...enter, uninvited: true });
    expect(e.state.player.pos).toEqual(from);
    e.state.fires = [];

    const r = new Runtime(e, { cacheTerrain: false });
    r.ambientRate = 0;
    try {
      r.command(enter);
      vi.spyOn(e, "advance").mockImplementationOnce((sec) => {
        orig(sec);
        e.state.fires = [{ x: 1, y: 1, place: b.id, until: e.state.clock + 120 }];
        owner.pos = { x: 0, y: 0, space: "outside" };
      });
      r.visitChoice(r.visit!, "ask");
      expect(r.visit).toBeUndefined();
      expect(e.state.permissions[b.owner]).toBeUndefined();
    } finally { e.state.fires = []; r.dispose(); }
  });

  it("covers the full visitChoice phase × action matrix, stale invalidation, and neutral/shunned knocks", async () => {
    // Disallowed cells in ask phase
    {
      const { e, enter, from } = doorstep();
      const r = new Runtime(e, { cacheTerrain: false });
      try {
        r.command(enter);
        r.visitChoice(r.visit!, "enter");
        expect(r.visit).toBeUndefined();
        expect(e.state.player.pos).toEqual(from);

        r.command(enter);
        r.visitChoice(r.visit!, "confirm");
        expect(r.visit).toBeUndefined();
        expect(e.state.player.pos).toEqual(from);

        r.command(enter);
        expect(r.visitChoice(r.visit!, "talk")).toBeUndefined();
        expect(r.visit).toBeUndefined();
      } finally { r.dispose(); }
    }

    // Disallowed cells in confirm phase (including reply -> risk -> talk)
    {
      const { e, owner, enter, from } = doorstep();
      owner.trust = 0;
      const r = new Runtime(e, { cacheTerrain: false });
      try {
        r.command(enter);
        r.visitChoice(r.visit!, "ask");
        expect(r.visit).toMatchObject({ phase: "reply", invited: false, speaker: owner });
        r.visitChoice(r.visit!, "risk");
        expect(r.visit?.phase).toBe("confirm");
        expect(r.visit?.speaker).toBeUndefined();
        expect(r.visitChoice(r.visit!, "talk")).toBeUndefined();
        expect(r.visit).toBeUndefined();

        const before = e.state.clock;
        r.command(enter);
        r.visitChoice(r.visit!, "risk");
        r.visitChoice(r.visit!, "ask");
        expect(r.visit).toBeUndefined();
        expect(e.state.clock).toBe(before);

        r.command(enter);
        r.visitChoice(r.visit!, "risk");
        r.visitChoice(r.visit!, "enter");
        expect(r.visit).toBeUndefined();
        expect(e.state.player.pos).toEqual(from);

        r.command(enter);
        r.visitChoice(r.visit!, "risk");
        r.visitChoice(r.visit!, "risk");
        expect(r.visit?.phase).toBe("confirm");
        expect(e.state.player.pos).toEqual(from);
      } finally { r.dispose(); }
    }

    // Reply phase cells (reply × talk, reply × risk, reply × ask, reply × confirm, stale permission expiry)
    {
      const { e, b, owner, enter, from } = doorstep();
      owner.trust = 0;
      const r = new Runtime(e, { cacheTerrain: false });
      try {
        r.command(enter);
        r.visitChoice(r.visit!, "ask");
        expect(e.doorReply).toBeUndefined();
        expect(r.visit).toMatchObject({ phase: "reply", invited: false, speaker: owner });
        expect(r.visit?.reply).toContain("What do you need?");
        expect(r.visitChoice(r.visit!, "talk")).toBe(owner.id);
        expect(r.visit).toBeUndefined();
        expect(e.state.player.pos).toEqual(from);
        expect(e.state.permissions[b.owner]).toBeUndefined();

        // Refused reply: confirm × leave, reply-uninvited × {ask, leave, enter, risk, confirm}
        owner.pos = { x: 4, y: 4, space: b.id };
        owner.trust = -1;
        r.command(enter);
        r.visitChoice(r.visit!, "ask");
        expect(r.visit).toMatchObject({ phase: "reply", invited: false, open: true });
        r.visitChoice(r.visit!, "risk");
        expect(r.visit?.phase).toBe("confirm");
        const beforeConfirmLeave = e.state.clock;
        r.visitChoice(r.visit!, "leave");
        expect(r.visit).toBeUndefined();
        expect(e.state.player.pos).toEqual(from);
        expect(e.state.clock).toBe(beforeConfirmLeave);

        r.command(enter);
        r.visitChoice(r.visit!, "ask");
        const beforeUninvitedAsk = e.state.clock;
        r.visitChoice(r.visit!, "ask");
        expect(r.visit).toBeUndefined();
        expect(e.state.clock).toBe(beforeUninvitedAsk);

        r.command(enter);
        r.visitChoice(r.visit!, "ask");
        const beforeUninvitedLeave = e.state.clock;
        r.visitChoice(r.visit!, "leave");
        expect(r.visit).toBeUndefined();
        expect(e.state.player.pos).toEqual(from);
        expect(e.state.clock).toBe(beforeUninvitedLeave);

        r.command(enter);
        r.visitChoice(r.visit!, "ask");
        const beforeUninvitedEnter = e.state.clock;
        r.visitChoice(r.visit!, "enter");
        expect(r.visit).toBeUndefined();
        expect(e.state.player.pos).toEqual(from);
        expect(e.state.clock).toBe(beforeUninvitedEnter);

        r.command(enter);
        r.visitChoice(r.visit!, "ask");
        r.visitChoice(r.visit!, "confirm");
        expect(r.visit).toBeUndefined();
        expect(e.state.player.pos).toEqual(from);

        // Shut door: ask × risk clears without opening confirm phase
        const door = e.doorOf(b.id)!;
        door.open = false;
        r.command({ type: "interact", action: "knock", target: door.id });
        expect(r.visit).toMatchObject({ phase: "ask", open: false });
        r.visitChoice(r.visit!, "risk");
        expect(r.visit).toBeUndefined();
        expect(e.state.player.pos).toEqual(from);
        door.open = true;

        // Invited reply: all 6 cells (ask, leave, risk, confirm, talk, enter + expired permission)
        owner.trust = 1;
        r.command(enter);
        r.visitChoice(r.visit!, "ask");
        const afterAsk = e.state.clock;
        r.visitChoice(r.visit!, "ask");
        expect(r.visit).toBeUndefined();
        expect(e.state.clock).toBe(afterAsk);

        for (const choice of ["leave", "risk", "confirm"] as const) {
          e.state.permissions[b.owner] = 0;
          owner.pos = { x: 4, y: 4, space: b.id };
          r.command(enter);
          r.visitChoice(r.visit!, "ask");
          expect(r.visit).toMatchObject({ phase: "reply", invited: true });
          const clock = e.state.clock;
          r.visitChoice(r.visit!, choice);
          expect(r.visit).toBeUndefined();
          expect(e.state.player.pos).toEqual(from);
          expect(e.state.clock).toBe(clock);
        }

        e.state.permissions[b.owner] = 0;
        owner.pos = { x: 4, y: 4, space: b.id };
        r.command(enter);
        r.visitChoice(r.visit!, "ask");
        expect(r.visit).toMatchObject({ phase: "reply", invited: true, speaker: owner });
        expect(r.visitChoice(r.visit!, "talk")).toBe(owner.id);
        expect(r.visit).toBeUndefined();
        expect(e.state.player.pos).toEqual(from);

        e.state.permissions[b.owner] = 0;
        owner.pos = { x: 4, y: 4, space: b.id };
        r.command(enter);
        r.visitChoice(r.visit!, "ask");
        expect(r.visit?.invited).toBe(true);
        e.state.permissions[b.owner] = e.state.clock;
        r.visitChoice(r.visit!, "enter");
        expect(r.visit).toBeUndefined();
        expect(e.state.player.pos).toEqual(from);

        // Revision change / displacement / encounter stale guards
        r.command(enter);
        e.state.revision += 1;
        r.visitChoice(r.visit!, "risk");
        expect(r.visit).toBeUndefined();

        r.command(enter);
        e.state.player.pos = { ...from, x: from.x + 2 };
        r.visitChoice(r.visit!, "risk");
        expect(r.visit).toBeUndefined();
        e.state.player.pos = { ...from };

        r.command(enter);
        e.state.encounter = { card: "road" } as never;
        r.visitChoice(r.visit!, "risk");
        expect(r.visit).toBeUndefined();
        delete e.state.encounter;
      } finally { r.dispose(); }
    }

    // Shunned resident turns away an otherwise-welcome (trust = 1) caller
    {
      const { e, b, owner, ask } = doorstep();
      owner.trust = 1;
      owner.shuns = e.state.clock + 600;
      act(e, ask);
      expect(e.doorReply).toContain("Please go away.");
      expect(e.state.permissions[b.owner]).toBeUndefined();
    }

    // Checking Talk availability on a newly-shunned speaker emits no refuse cue side effect
    {
      const { e, owner, enter } = doorstep();
      owner.trust = 0;
      const r = new Runtime(e, { cacheTerrain: false });
      const cueSpy = vi.spyOn(e, "cue");
      try {
        r.command(enter);
        r.visitChoice(r.visit!, "ask");
        expect(r.visit).toMatchObject({ phase: "reply", speaker: owner });
        cueSpy.mockClear();
        owner.shuns = e.state.clock + 600;
        expect(r.visitChoice(r.visit!, "talk")).toBeUndefined();
        expect(cueSpy).not.toHaveBeenCalled();
      } finally { r.dispose(); }
    }

    // In-flight /api/narrator resolving while runtime.visit is open does not arm autopilot or pollute narration;
    // say(), tapToWalk(), and approach() are all no-ops while visit is open
    {
      const { e, b, enter, from } = doorstep();
      const r = new Runtime(e, { cacheTerrain: false });
      let finish!: (res: Response) => void;
      let narratorCalls = 0;
      let fetchCalls = 0;
      r.modelFetch = (url) => {
        fetchCalls++;
        if (url === "/api/jev") return Promise.resolve(new Response("", { status: 503 }));
        narratorCalls++;
        return new Promise(res => { finish = res; });
      };
      try {
        const pending = r.say("rest a moment");
        await vi.waitFor(() => expect(narratorCalls).toBe(1));
        r.command(enter);
        expect(r.visit).toBeDefined();
        const callsBefore = fetchCalls;
        expect(await r.say("walk around")).toEqual({ text: "", outcomes: [] });
        expect(fetchCalls).toBe(callsBefore);
        expect(r.walkTo({ x: from.x + 1, y: from.y })).toBe(false);
        r.tapToWalk({ x: from.x + 1, y: from.y });
        expect(r.running).toBe(false);
        r.approach(b.id);
        expect(r.running).toBe(false);
        r.setOff({ kind: "roam", run: false });
        expect(r.running).toBe(false);
        const beforeLog = e.state.narration?.length ?? 0;
        finish(new Response(JSON.stringify({
          text: JSON.stringify({ narration: "You pause to catch your breath.", intents: [], command: { type: "wait", seconds: 10 } }),
        }), { status: 200 }));
        const turn = await pending;
        expect(turn).toEqual({ text: "", outcomes: [] });
        expect(e.state.narration?.length ?? 0).toBe(beforeLog);
        r.visitChoice(r.visit!, "leave");
        expect(r.running).toBe(false);
      } finally { r.dispose(); }
    }

    // Knock on burning/roofless buildings rejects in validate() with 0s spent; waterfront-gear sheds are not private homes;
    // invited() falls back to place.owner when no Household exists; walkThroughDoor() guards fire/roofless/encounter/stocked
    {
      const { e, b, door, owner, move, ask, from } = doorstep();
      door.open = false;
      const beforeFire = e.state.clock;
      e.state.fires = [{ x: 1, y: 1, place: b.id, until: e.state.clock + 600 }];
      expect(act(e, ask)).toMatchObject({ status: "rejected", elapsedSeconds: 0, reason: "It is on fire." });
      expect(e.inspect(door.id)?.affordances.some(a => a.command.type === "interact" && a.command.action === "knock")).toBe(false);
      expect(e.state.clock).toBe(beforeFire);
      e.state.fires = [];

      const origStructure = b.structure;
      b.structure = { fabric: "timber", roof: 0.2, wall: 1 } as never;
      expect(act(e, ask)).toMatchObject({ status: "rejected", elapsedSeconds: 0, reason: "The roof is gone." });
      expect(e.inspect(door.id)?.affordances.some(a => a.command.type === "interact" && a.command.action === "knock")).toBe(false);
      door.open = true;
      expect(act(e, move)).toMatchObject({ status: "rejected", elapsedSeconds: 0, reason: "The roof is gone." });
      b.structure = origStructure;

      // waterfront-gear shed is excluded from privateHome()
      const origClaim = b.claim;
      b.claim = "waterfront-gear";
      expect(e.visitDoor(move)).toBeUndefined();
      b.claim = origClaim;

      // Owner fallback in invited() when no Household record exists
      e.state.households = [];
      owner.trust = 2;
      expect(e.visitDoor(move)).toBeUndefined();
      owner.trust = 0;
      owner.relations = [{ other: e.state.player.id, kind: "friend" } as never];
      expect(e.visitDoor(move)).toBeUndefined();
      owner.relations = [];
      expect(e.visitDoor(move)).toBeDefined();

      // Mid-step guards inside walkThroughDoor() for fire, roofless, encounter, and stocks
      e.state.permissions[b.owner] = e.state.clock + 3600;
      const origAdv = e.advance.bind(e);
      for (const trigger of [
        () => { e.state.fires = [{ x: 1, y: 1, place: b.id, until: e.state.clock + 600 }]; },
        () => { b.structure = { fabric: "timber", roof: 0.2, wall: 1 } as never; },
        () => { e.state.encounter = { card: "road" } as never; },
        () => { e.state.player.stocked = e.state.clock + 120; },
      ]) {
        e.state.player.pos = { ...from };
        vi.spyOn(e, "advance").mockImplementationOnce((sec) => { origAdv(sec); trigger(); });
        act(e, move);
        expect(e.state.player.pos.space).toBe("outside");
        e.state.fires = [];
        b.structure = origStructure;
        delete e.state.encounter;
        delete e.state.player.stocked;
      }
    }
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
      e.state.permissions[b.owner] = e.state.clock + 3600;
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
    const step = { type: "move", dx: d.x - from.x, dy: d.y - from.y } as const;
    const isPrivate = house.access === "household" && !house.venueRoom;
    expect(Boolean(e.visitDoor(step))).toBe(isPrivate);
    if (isPrivate) {
      expect(act(e, step).status).toBe("rejected");
      expect(e.state.player.pos.space).toBe("outside");
      act(e, { type: "interact", action: "enter", target: house.id, uninvited: true });
    } else act(e, step);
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

describe("R120 failing-first reproducers for garrytan/UHS#15 (78cfabf)", () => {
  it.runIf(!!process.env.FULL)("public-building enter does not silently burn 10s when door.pos is occluded from a valid entrance tile (engine.ts:16522)", () => {
    const e = createSettingSession({ ...panelSetting("kyoto", 1350), season: "summer" }, "repro-16522");
    const pub = e.world.places.find(b => b.access !== "household" && !b.venueRoom && (() => {
      const d = e.doorOf(b.id);
      if (!d) return false;
      d.open = true;
      for (let dx = -3; dx <= 3; dx++) {
        for (let dy = -3; dy <= 3; dy++) {
          const pt = { x: b.entrance.x + dx, y: b.entrance.y + dy, space: "outside" as const };
          if (Math.hypot(pt.x - b.entrance.x, pt.y - b.entrance.y) > 2.5 || e.blocked(pt.x, pt.y, "outside")) continue;
          e.state.player.pos = pt;
          const enter = { type: "interact" as const, action: "enter" as const, target: b.id };
          const insp = e.inspect(b.id)?.affordances.find(a => a.command.type === "interact" && a.command.action === "enter");
          if (!e.visible(d.pos) && !e.validate(enter) && insp?.enabled) return true;
        }
      }
      return false;
    })())!;
    expect(pub).toBeDefined();
    const before = e.state.clock;
    const res = act(e, { type: "interact", action: "enter", target: pub.id });
    expect(res.status).toBe("completed");
    // Must actually enter (or reject in validate without burning 10s silently).
    expect(e.state.player.pos.space).toBe(pub.id);
    expect(e.state.clock).toBe(before + 10);
  });

  it("refused neutral knock at an open private home does not lure the sole resident outside to bypass trespass (engine.ts:16616)", () => {
    const e = createSession("roman", "repro-16616");
    const home = e.world.places.find(b => b.access === "household" && !b.venueRoom && !b.institution && e.doorOf(b.id))!;
    const owner = e.state.actors.find(a => a.id === home.owner)!;
    for (const a of e.state.actors) if (a.pos.space === home.id && a.id !== owner.id) a.pos = { x: 0, y: 0, space: "outside" };
    owner.pos = { x: 4, y: 4, space: home.id };
    owner.trust = 0;
    owner.activity = "Resting";
    e.state.clock = Math.floor(e.state.clock / 86400) * 86400 + 10 * 3600;
    const door = e.doorOf(home.id)!;
    door.open = true;
    e.state.player.pos = { ...doorApproach(home), space: "outside" };
    const r = new Runtime(e, { cacheTerrain: false });
    try {
      r.command({ type: "interact", action: "enter", target: home.id });
      r.visitChoice(r.visit!, "ask");
      expect(r.visit).toMatchObject({ phase: "reply", invited: false });
      r.visitChoice(r.visit!, "risk");
      r.visitChoice(r.visit!, "confirm");
      expect(e.state.player.pos.space).toBe(home.id);
      // Walking in right after being refused must still trigger confrontation or a trust penalty.
      expect(e.confronting === owner.id || owner.trust < 0).toBe(true);
    } finally {
      r.dispose();
    }
  });

  it("walking into an open doorway does not teleport the player into a burning building (engine.ts:11760)", () => {
    const e = createSession("roman", "repro-11760");
    const home = e.world.places.find(b => b.access === "household" && !b.venueRoom && !b.institution && e.doorOf(b.id))!;
    const door = e.doorOf(home.id)!;
    door.open = true;
    e.state.fires = [{ x: 1, y: 1, place: home.id, until: e.state.clock + 600 }];
    e.state.permissions[home.owner] = e.state.clock + 3600;
    const from = doorApproach(home);
    e.state.player.pos = { ...from, space: "outside" };
    act(e, { type: "move", dx: door.pos.x - from.x, dy: door.pos.y - from.y });
    expect(e.state.player.pos.space).toBe("outside");
  });

  it("clears doorAnswer and doorReply on subsequent non-knock commands (red-team#1)", () => {
    const e = createSession("roman", "repro-door-answer-stale");
    const b = e.world.places.find(p => p.access === "household" && e.doorOf(p.id))!;
    const resident = e.state.actors.find(a => a.id === b.owner)!;
    resident.pos = { x: 4, y: 4, space: b.id };
    resident.trust = 2;
    e.state.clock = Math.floor(e.state.clock / 86400) * 86400 + 10 * 3600;
    const door = e.doorOf(b.id)!;
    door.open = false;
    e.state.player.pos = { ...doorApproach(b), space: "outside" };
    act(e, { type: "interact", target: door.id, action: "knock" });
    expect(e.doorAnswer).toBe(resident.id);
    expect(e.doorReply).toBeTruthy();
    act(e, { type: "wait", seconds: 10 });
    expect(e.doorAnswer).toBeUndefined();
    expect(e.doorReply).toBeUndefined();
  });
});
