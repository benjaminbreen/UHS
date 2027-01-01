import { expect, it } from "vitest";
import { createSession, createSettingSession, Runtime } from "../src/runtime/session";
import { settingFor } from "../src/content/geography/resolve";
import { places } from "../src/content/geography/places";
import { commandSchema, snapshotSchema } from "../src/runtime/schema";
import { editedDecoration, tileKey } from "../src/core/tile-edits";
import { fellingSwings } from "../src/content/ecology/vegetation";
import { BURN_SECONDS, oreAt, TORCH_SECONDS } from "../src/content/ecology/metals";
import { isOpenFlameLight } from "../src/core/fire";
import { ROOM_ORIGIN } from "../src/world/interior";
import type { Engine } from "../src/core/engine";
import type { Decoration } from "../src/core/types";

/** The session's own world is generated; tests want one plant in a known cell.
 * The wrapper is the same one the engine installs over a real world. */
function plant(engine: Engine, at: Decoration | undefined) {
  const base = (x: number, y: number) =>
    at && x === at.x && y === at.y ? at : undefined;
  engine.world.decoration = (x, y) =>
    editedDecoration(base(x, y), engine.state.tiles?.[tileKey(x, y)], x, y);
}
function holding(engine: Engine, prop: string) {
  engine.state.objects = [
    {
      id: "tool",
      name: prop,
      kind: "container",
      prop,
      carriedBy: "player",
      pos: { ...engine.state.player.pos },
      sprite: `study-prop-${prop}-0`,
      inventory: {},
    },
  ];
  engine.state.player.held = "tool";
}
function ground(engine: Engine) {
  engine.state.actors = [];
  engine.state.objects = [];
  engine.world.blocked = () => false;
  engine.world.terrain = () => "grass";
  engine.state.player.pos = { x: 0, y: 0, space: "outside" };
  // Facing east: the cell at (1, 0) is what a tool lands on.
  engine.state.player.direction = 1;
}

it("accepts chop, dig and reap as interact actions", () => {
  for (const action of ["chop", "dig", "reap"])
    expect(
      commandSchema.safeParse({ type: "interact", target: "x", action })
        .success,
    ).toBe(true);
});

it.runIf(!!process.env.FULL)("shows a potter's actual work motion at the work station", () => {
  const konya = places.find((p) => p.id === "konya")!;
  const engine = createSettingSession({ ...settingFor(konya, -6499), role: "Potter" }, "potter-motion");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  // The materials are fetched at the door; the work itself is at the station.
  engine.state.player.pos = { ...engine.workPlan()!.door! };
  expect(runtime.command(engine.workHere()!.command)?.status).toBe("completed");
  const station = engine.workPlan()!.station!;
  engine.state.player.pos = { ...station.pos, x: station.pos.x + 1 };
  const affordance = engine.inspect(station.id)!.affordances.find((a) => a.command.type === "interact" && a.command.action === "work")!;
  expect(runtime.command(affordance.command)?.status).toBe("completed");
  expect(runtime.characterAction?.pose).toBe("work-knead");
  expect(runtime.characterAction?.target).toBe(station.id);
  runtime.dispose();
});

it("counts swings by the size of the plant", () => {
  expect(fellingSwings("nature-understory-low-leafy-shrub")).toBe(1);
  expect(fellingSwings("nature-broadleaf-sapling")).toBe(3);
  expect(fellingSwings("nature-silver-birch")).toBe(6);
  expect(fellingSwings("nature-broadleaf-giant")).toBe(9);
  expect(fellingSwings("nature-understory-dry-bunchgrass")).toBe(0);
  expect(fellingSwings("rock")).toBe(0);
});

it("fells a tree, leaves logs, and bucks them into firewood", () => {
  const engine = createSession("roman", "tools");
  ground(engine);
  plant(engine, {
    id: "decor-1-0",
    x: 1,
    y: 0,
    sprite: "nature-silver-birch",
    solid: true,
  });
  holding(engine, "axe");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  for (let i = 0; i < 6; i++) {
    expect(runtime.propControls().primary).toMatchObject({ action: "chop" });
    runtime.propAction("KeyF");
    expect(runtime.characterAction?.pose).toBe("axe-chop");
    expect(runtime.toolEffect?.contactMs).toBe(250);
  }
  // The trunk lies where it fell, and the cell no longer blocks the way.
  expect(engine.world.decoration(1, 0)?.sprite).toBe("nature-logs");
  expect(engine.world.decoration(1, 0)?.solid).toBe(false);
  expect(engine.state.player.inventory.wood).toBeUndefined();
  expect(runtime.propControls().primaryLabel).toBe("Buck the fallen trunk");
  runtime.propAction("KeyF");
  expect(runtime.characterAction?.pose).toBe("axe-chop");
  expect(engine.world.decoration(1, 0)?.sprite).toBe("nature-stump");
  expect(engine.state.player.inventory.wood).toBe(3);
  // A stump is not worth another swing.
  expect(runtime.propControls().primary).toBeUndefined();
});

it("takes a shrub off at the root and clears the stems", () => {
  const engine = createSession("roman", "tools");
  ground(engine);
  plant(engine, {
    id: "decor-1-0",
    x: 1,
    y: 0,
    sprite: "nature-dry-thorn-scrub",
    solid: false,
  });
  holding(engine, "axe");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  runtime.propAction("KeyF");
  expect(runtime.characterAction?.pose).toBe("axe-chop");
  expect(engine.world.decoration(1, 0)?.sprite).toBe("nature-cut-thorns");
  runtime.propAction("KeyF");
  expect(engine.world.decoration(1, 0)).toBeUndefined();
  expect(engine.state.player.inventory.wood).toBe(1);
});

it("refuses to chop grass and cuts it with the scythe instead", () => {
  const engine = createSession("roman", "tools");
  ground(engine);
  plant(engine, {
    id: "decor-1-0",
    x: 1,
    y: 0,
    sprite: "nature-understory-dry-bunchgrass",
    solid: false,
  });
  holding(engine, "axe");
  expect(engine.toolProblem("chop", "tile:1,0")).toBe(
    "There is nothing here to fell.",
  );
  holding(engine, "sickle");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  runtime.propAction("KeyF");
  expect(runtime.characterAction?.pose).toBe("sickle-cut");
  expect(engine.world.decoration(1, 0)?.sprite).toBe("nature-stubble");
});

it("clears grass tufts by hand, with an implement, and with a sickle", () => {
  const engine = createSession("roman", "tools");
  ground(engine);
  for (const [x, tool] of [[1, undefined], [5, "axe"], [9, "sickle"]] as const) {
    plant(engine, { id: `decor-${x}-0`, x, y: 0, sprite: tool === "axe" ? "dry-grass-tuft" : "grass-tuft", solid: false });
    engine.state.player.pos = { x: x - 1, y: 0, space: "outside" };
    if (tool) holding(engine, tool);
    if (tool === "sickle") engine.execute({ type: "interact", action: "reap", target: `tile:${x},0` });
    else engine.execute({ type: "swing", direction: 1 });
    expect(engine.state.tiles?.[tileKey(x, 0)]?.cut).toBe(true);
    expect(engine.world.decoration(x, 0)).toBeUndefined();
  }
});

it("digs a furrow in the ground underfoot when nothing faces the player", () => {
  const engine = createSession("roman", "tools");
  ground(engine);
  plant(engine, undefined);
  engine.world.terrain = (x) => (x === 1 ? "water" : "grass");
  holding(engine, "spade");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  runtime.propAction("KeyF");
  expect(runtime.characterAction?.pose).toBe("shovel-dig");
  expect(engine.world.decoration(0, 0)?.sprite).toBe("nature-furrow");
  expect(engine.state.tilesRevision).toBe(1);
  // Turned ground stays turned.
  expect(engine.toolProblem("dig", "tile:0,0")).toBe(
    "This ground is already turned.",
  );
});

it("sweeps a standing crop with a scythe", () => {
  const engine = createSession("roman", "tools");
  ground(engine);
  plant(engine, undefined);
  holding(engine, "scythe");
  engine.state.objects.push({
    id: "crop-1-0",
    name: "Cultivated grain",
    kind: "crop",
    pos: { x: 1, y: 0, space: "outside" },
    sprite: "wheat",
    inventory: { grain: 3 },
  });
  const runtime = new Runtime(engine, { cacheTerrain: false });
  expect(runtime.propControls().primaryLabel).toBe("Cut the cultivated grain");
  runtime.propAction("KeyF");
  expect(runtime.characterAction?.pose).toBe("scythe-sweep");
  expect(engine.state.player.inventory.grain).toBe(3);
  expect(engine.state.objects.find((o) => o.id === "crop-1-0")?.depleted).toBe(
    true,
  );
});

it("keeps worked ground through a save", () => {
  const engine = createSession("roman", "tools");
  ground(engine);
  plant(engine, undefined);
  holding(engine, "spade");
  new Runtime(engine, { cacheTerrain: false }).propAction("KeyF");
  const saved = snapshotSchema.parse(JSON.parse(JSON.stringify(engine.state)));
  expect(saved.tiles).toEqual({ "1,0": { dug: true } });
  expect(saved.tilesRevision).toBe(1);
});

it("will not take an axe or a spade to ground it has already worked", () => {
  const engine = createSession("roman", "tools");
  ground(engine);
  plant(engine, undefined);
  holding(engine, "spade");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  runtime.propAction("KeyF");
  expect(engine.world.decoration(1, 0)?.sprite).toBe("nature-furrow");
  holding(engine, "axe");
  expect(engine.toolProblem("chop", "tile:1,0")).toBe(
    "There is nothing here to fell.",
  );
  holding(engine, "sickle");
  expect(engine.toolProblem("reap", "tile:1,0")).toBe("Nothing here to cut.");
});

it("refuses to dig where something is rooted", () => {
  const engine = createSession("roman", "tools");
  ground(engine);
  plant(engine, {
    id: "decor-1-0",
    x: 1,
    y: 0,
    sprite: "nature-dry-thorn-scrub",
    solid: false,
  });
  holding(engine, "spade");
  expect(engine.toolProblem("dig", "tile:1,0")).toBe(
    "The dry thorn scrub is in the way.",
  );
  holding(engine, "axe");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  runtime.propAction("KeyF");
  runtime.propAction("KeyF");
  holding(engine, "spade");
  expect(engine.toolProblem("dig", "tile:1,0")).toBeUndefined();
});

it("still strikes a breakable prop when the tool has nothing to work on", () => {
  const engine = createSession("roman", "tools");
  ground(engine);
  plant(engine, undefined);
  engine.world.terrain = () => "paving";
  holding(engine, "axe");
  engine.state.objects.push({
    id: "pot-1-0",
    name: "Earthen pot",
    kind: "container",
    prop: "pot",
    pos: { x: 1, y: 0, space: "outside" },
    sprite: "study-prop-earthen-pot-0",
    inventory: {},
  });
  const runtime = new Runtime(engine, { cacheTerrain: false });
  expect(runtime.propControls().primaryLabel).toBe("Strike earthen pot");
  runtime.propAction("KeyF");
  expect(engine.state.objects.find((o) => o.id === "pot-1-0")?.damage).toBe(1);
});

it("breaks a rock into rubble and clears it away", () => {
  const engine = createSession("roman", "tools");
  ground(engine);
  plant(engine, { id: "decor-1-0", x: 1, y: 0, sprite: "rock", solid: true });
  holding(engine, "pick");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  expect(runtime.propControls().primaryLabel).toBe("Break the rock");
  for (let i = 0; i < 4; i++) {
    runtime.propAction("KeyF");
    expect(runtime.characterAction?.pose).toBe("pick-strike");
    expect(runtime.toolEffect?.contactMs).toBe(250);
  }
  expect(engine.world.decoration(1, 0)?.sprite).toBe("nature-rubble");
  expect(engine.world.decoration(1, 0)?.solid).toBe(false);
  expect(engine.state.player.inventory.stone).toBe(2);
  expect(runtime.propControls().primaryLabel).toBe("Clear the broken rock");
  runtime.propAction("KeyF");
  expect(engine.world.decoration(1, 0)).toBeUndefined();
  expect(engine.state.player.inventory.stone).toBe(3);
});

it("grubs out a stump the axe left behind", () => {
  const engine = createSession("roman", "tools");
  ground(engine);
  plant(engine, {
    id: "decor-1-0",
    x: 1,
    y: 0,
    sprite: "nature-silver-birch",
    solid: true,
  });
  holding(engine, "axe");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  for (let i = 0; i < 7; i++) runtime.propAction("KeyF");
  expect(engine.world.decoration(1, 0)?.sprite).toBe("nature-stump");
  holding(engine, "pick");
  expect(runtime.propControls().primaryLabel).toBe("Grub out the stump");
  for (let i = 0; i < 3; i++) runtime.propAction("KeyF");
  expect(engine.world.decoration(1, 0)).toBeUndefined();
});

it("keeps each tool to its own work", () => {
  const engine = createSession("roman", "tools");
  ground(engine);
  plant(engine, { id: "decor-1-0", x: 1, y: 0, sprite: "rock", solid: true });
  holding(engine, "axe");
  // An axe on stone is allowed, and costly; asking to mine with it is not the
  // way in — the chop action is.
  expect(engine.toolProblem("chop", "tile:1,0")).toBeUndefined();
  expect(engine.toolProblem("mine", "tile:1,0")).toBe(
    "You need a pick in hand.",
  );
  holding(engine, "pick");
  plant(engine, {
    id: "decor-1-0",
    x: 1,
    y: 0,
    sprite: "nature-silver-birch",
    solid: true,
  });
  expect(engine.toolProblem("mine", "tile:1,0")).toBe(
    "There is no rock here to break.",
  );
});

it("splits a rock with an axe, slower than a pick and at the axe's expense", () => {
  const engine = createSession("roman", "tools-axe-rock");
  ground(engine);
  plant(engine, { id: "decor-1-0", x: 1, y: 0, sprite: "rock", solid: true });
  holding(engine, "axe");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  expect(runtime.propControls().primaryLabel).toBe("Split the rock");
  // A pick would have it open in four.
  for (let i = 0; i < 4; i++) runtime.propAction("KeyF");
  expect(engine.world.decoration(1, 0)?.sprite).toBe("rock");
  for (let i = 0; i < 3; i++) runtime.propAction("KeyF");
  expect(engine.world.decoration(1, 0)?.sprite).toBe("nature-rubble");
  expect(engine.state.player.inventory.stone).toBe(2);
  // Seven blows on stone leave a mark on the edge.
  const axe = engine.state.objects.find((o) => o.id === "tool");
  expect(axe?.damage).toBeGreaterThan(0);
  // Clearing the rubble is still the pick's work.
  expect(runtime.propControls().primaryLabel).not.toBe("Clear the broken rock");
});

it("still fells a tree with a blunted axe", () => {
  const engine = createSession("roman", "tools-blunt");
  ground(engine);
  plant(engine, {
    id: "decor-1-0",
    x: 1,
    y: 0,
    sprite: "nature-silver-birch",
    solid: true,
  });
  holding(engine, "axe");
  engine.state.objects.find((o) => o.id === "tool")!.damage = 3;
  const runtime = new Runtime(engine, { cacheTerrain: false });
  for (let i = 0; i < 6; i++) runtime.propAction("KeyF");
  expect(engine.world.decoration(1, 0)?.sprite).toBe("nature-logs");
});

it("finds graded ore in a boulder and pockets it when the rock splits", () => {
  const engine = createSession("roman", "tools-ore");
  ground(engine);
  const seed = engine.state.manifest.seed;
  const year = engine.world.pack.setting?.year ?? 0;
  let x = 1;
  while (!oreAt(seed, x, 0, year)) x++;
  const ore = oreAt(seed, x, 0, year)!;
  engine.state.player.pos = { x: x - 1, y: 0, space: "outside" };
  plant(engine, { id: `decor-${x}-0`, x, y: 0, sprite: "rock", solid: true });
  holding(engine, "pick");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  for (let i = 0; i < 4; i++) runtime.propAction("KeyF");
  expect(engine.state.player.inventory[ore.item]).toBe(ore.yield);
  expect(runtime.toolEffect?.ore).toBe(true);
  // Before anyone smelted it, the same vein is only stone.
  expect(oreAt(seed, x, 0, -9000)).toBeUndefined();
});

it("lights a stick at a fire, and the torch sets a tree burning down to a stump", () => {
  const engine = createSession("roman", "tools-torch");
  ground(engine);
  const p = engine.state.player;
  p.inventory.stick = 1;
  p.heldItem = "stick";
  engine.state.objects = [
    {
      id: "hearth",
      name: "Camp fire",
      kind: "fire",
      prop: "hearth",
      pos: { x: 0, y: 1, space: "outside" },
      sprite: "study-prop-hearth-0",
      inventory: {},
    },
  ];
  const light = { type: "interact" as const, target: "hearth", action: "light" as const };
  expect(engine.validate(light)).toBeUndefined();
  const runtime = new Runtime(engine, { cacheTerrain: false });
  expect(runtime.verbs().alternate?.command).toEqual(light);
  runtime.dispose();
  engine.execute(light);
  expect(p.heldItem).toBe("torch");
  expect(p.inventory.stick).toBe(0);
  plant(engine, { id: "decor-1-0", x: 1, y: 0, sprite: "nature-silver-birch", solid: true });
  const burn = { type: "interact" as const, target: "tile:1,0", action: "burn" as const };
  expect(engine.validate(burn)).toBeUndefined();
  engine.execute(burn);
  expect(engine.state.fires).toHaveLength(1);
  engine.advance(BURN_SECONDS.large + 12);
  expect(engine.state.tiles?.["1,0"]).toMatchObject({ stage: "stump", burnt: true });
  engine.advance(TORCH_SECONDS);
  expect(p.heldItem).toBeUndefined();
  expect(snapshotSchema.safeParse(engine.snapshot()).success).toBe(true);
});

it("keeps a burnt building burnt through a save", () => {
  const engine = createSession("roman", "tools-building");
  const place = engine.world.places[0];
  engine.state.player.pos = { x: place.x - 1, y: place.y, space: "outside" };
  engine.state.player.inventory.torch = 1;
  engine.state.player.heldItem = "torch";
  expect(engine.ignite(place.x, place.y)).toBeDefined();
  engine.advance(1200);
  const saved = engine.state.places?.[place.id];
  expect(saved?.char).toBeGreaterThan(0);
  expect(saved!.roof).toBeLessThan(1);
  expect(snapshotSchema.safeParse(engine.snapshot()).success).toBe(true);
});

it("empties a burning house, and a household burnt out of it lives there no more", () => {
  const engine = createSession("roman", "tools-evacuate");
  const place = engine.world.places[0];
  const inside = engine.state.actors[0];
  inside.pos = { x: 3, y: 3, space: place.id };
  engine.state.households = [
    { id: "h", members: [inside.id], residence: place.id, home: { x: 3, y: 3, space: place.id }, storeId: "s" },
  ];
  inside.householdId = "h";
  // No nearby water or brigade here: test what happens when a house burns right out.
  engine.state.objects = [];
  engine.ignite(place.x, place.y);
  expect(inside.pos.space).toBe("outside");
  expect(engine.validate({ type: "interact", target: place.id, action: "enter" })).toBe("It is on fire.");
  engine.advance(3000);
  expect(place.structure!.abandoned).toBeDefined();
  expect(place.name).toMatch(/^Remains of/);
  expect(engine.state.households[0].residence).toBeUndefined();
  expect(engine.state.households[0].history?.at(-1)?.kind).toBe("fire");
});

it("fills a pail at a well and puts out a burning tree and, pail by pail, a house", () => {
  const engine = createSession("roman", "tools-douse");
  ground(engine);
  holding(engine, "bucket");
  engine.state.objects.push({
    id: "well",
    name: "Communal well",
    kind: "well",
    prop: "well",
    pos: { x: 0, y: 1, space: "outside" },
    sprite: "study-prop-well-0",
    inventory: {},
  });
  const fill = { type: "interact" as const, target: "well", action: "fill" as const };
  const douse = { type: "interact" as const, target: "tile:1,0", action: "douse" as const };
  plant(engine, { id: "decor-1-0", x: 1, y: 0, sprite: "nature-silver-birch", solid: true });
  engine.ignite(1, 0);
  expect(engine.validate(douse)).toBe("The pail is empty.");
  expect(engine.validate(fill)).toBeUndefined();
  const runtime = new Runtime(engine, { cacheTerrain: false });
  expect(runtime.verbs().alternate?.label).toBe("Fill the pail");
  engine.execute(fill);
  engine.state.revision++;
  expect(runtime.verbs().primary?.label).toBe("Douse the fire");
  expect(engine.validate(fill)).toBe("The pail is already full.");
  engine.execute(douse);
  expect(engine.state.fires).toHaveLength(0);
  expect(engine.world.decoration(1, 0)?.sprite).toBe("nature-silver-birch");
  expect(engine.state.tiles?.["1,0"]?.burnt).toBe(true);

  const place = engine.world.places[0];
  engine.state.player.pos = { x: place.x - 1, y: place.y, space: "outside" };
  engine.state.objects.find((o) => o.id === "well")!.pos = { x: place.x - 1, y: place.y + 1, space: "outside" };
  engine.ignite(place.x, place.y);
  const house = { type: "interact" as const, target: `tile:${place.x},${place.y}`, action: "douse" as const };
  let pails = 0;
  while (engine.state.fires?.length && pails < 10) {
    engine.execute(fill);
    engine.execute(house);
    pails++;
  }
  expect(engine.state.fires).toHaveLength(0);
  expect(pails).toBeGreaterThan(1);
  expect(place.structure!.abandoned).toBeUndefined();
  expect(snapshotSchema.safeParse(engine.snapshot()).success).toBe(true);
});


it("burns on direct contact, counts short exposures and stops hurting after leaving the flames", () => {
  const engine = createSession("roman", "fire-contact");
  ground(engine);
  engine.world.topography = undefined;
  engine.world.elevation = () => 0;
  engine.state.player.health = 100;
  engine.state.fires = [{ x: 0, y: 0, until: engine.state.clock + 300 }];
  engine.advance(1);
  expect(engine.state.player.health).toBe(95);
  expect(engine.state.player.injury?.name).toBe("burned skin");
  engine.advance(1);
  expect(engine.state.player.health).toBe(90);
  engine.execute({ type: "move", dx: 1, dy: 0 });
  expect(engine.state.player.health).toBe(90);
  engine.advance(10);
  expect(engine.state.player.health).toBe(90);
});

it("makes contact with hearth flames hurt but leaves adjacent cooking safe", () => {
  const engine = createSession("roman", "hearth-contact");
  ground(engine);
  const p = engine.state.player;
  p.health = 100;
  engine.state.objects = [{ id: "hearth", name: "Hearth", kind: "fire", pos: { ...p.pos, x: 1 },
    sprite: "fire", inventory: {} }];
  engine.advance(12);
  expect(p.health).toBe(100);
  p.pos.x = 1;
  engine.advance(1);
  expect(p.health).toBe(95);
});

it("burns inside a burning building, respects fire expiry, and makes prolonged exposure fatal", () => {
  const engine = createSession("roman", "building-contact");
  ground(engine);
  const p = engine.state.player;
  const place = engine.world.places[0];
  p.pos = { x: 3, y: 3, space: place.id };
  p.health = 100;
  engine.state.fires = [{ x: place.x, y: place.y, place: place.id, until: engine.state.clock + 1 }];
  engine.advance(3);
  expect(p.health).toBe(95);
  engine.advance(3);
  expect(p.health).toBe(95);
  engine.state.fires = [{ x: place.x, y: place.y, place: place.id, until: engine.state.clock + 300 }];
  engine.advance(3);
  expect(p.health).toBe(80);
  // A ground fire also keeps burning between structural fire ticks.
  p.pos = { x: 0, y: 0, space: "outside" };
  engine.state.fires = [{ x: 0, y: 0, until: engine.state.clock + 300 }];
  engine.advance(30);
  expect(p.health).toBe(0);
  expect(p.dead).toBe("burns");
  expect(p.activity).toBe("Dead");
});


it("burns a player perched over a burning tree and does not hurt them after it is extinguished", () => {
  const engine = createSession("roman", "burning-perch");
  ground(engine);
  engine.state.player.health = 100;
  engine.state.player.perch = { on: "tree", label: "Tree", rise: 24, drop: 3, at: { x: 1, y: 0 } };
  engine.state.fires = [{ x: 1, y: 0, until: engine.state.clock + 300 }];
  engine.advance(1);
  expect(engine.state.player.health).toBe(95);
  engine.state.fires = [];
  engine.advance(6);
  expect(engine.state.player.health).toBe(95);
});

it("shakes a tree's hidden find loose once, into the player's hands", () => {
  const engine = createSession("roman", "tree-find");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  ground(engine);
  let x = 1;
  for (; x < 4000; x++) {
    plant(engine, { id: "tree", x, y: 0, sprite: "nature-silver-birch", solid: true });
    if (engine.treeFind(x, 0) && engine.treeFind(x, 0) !== "hive") break;
  }
  const kind = engine.treeFind(x, 0)!;
  expect(kind).toBeDefined();
  engine.state.player.pos = { x: x - 1, y: 0, space: "outside" };
  const before = { ...engine.state.player.inventory };
  expect(runtime.move(1, 0)?.status).toBe("completed");
  expect(engine.state.player.pos.x).toBe(x - 1);
  expect(runtime.treeFindEffect?.kind).toBe(kind);
  const got = runtime.treeFindEffect!.loot[0];
  expect(engine.state.player.inventory[got.item]).toBe((before[got.item] ?? 0) + got.n);
  // The find shows its own loot, so the pack's gain is not shown twice.
  expect(runtime.gainEffect).toBeUndefined();
  expect(engine.treeFind(x, 0)).toBeUndefined();
});

it("shows what an action put in the pack, popped from the thing it came from", () => {
  const engine = createSession("roman", "gain-show");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  const p = engine.state.player;
  const at = { ...p.pos, x: p.pos.x + 1 };
  engine.state.objects.push({ id: "basket", name: "Basket", kind: "container", sprite: "basket", pos: at, inventory: { bread: 2 } });
  const before = p.inventory.bread ?? 0;
  expect(runtime.command({ type: "interact", target: "basket", action: "take" })?.status).toBe("completed");
  expect(p.inventory.bread).toBe(before + 2);
  expect(runtime.gainEffect).toMatchObject({ from: { x: at.x, y: at.y }, touched: "basket", gained: [{ item: "bread", n: 2 }], spent: [] });
});

it("knocks a wild hive down, takes its comb on F, and is stung until the bees are shaken off", () => {
  const engine = createSession("roman", "tree-hive");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  ground(engine);
  let x = 1;
  for (; x < 4000; x++) {
    plant(engine, { id: "tree", x, y: 0, sprite: "nature-silver-birch", solid: true });
    if (engine.treeFind(x, 0) === "hive") break;
  }
  const p = engine.state.player;
  p.pos = { x: x - 1, y: 0, space: "outside" };
  p.health = 100;
  expect(runtime.move(1, 0)?.status).toBe("completed");
  expect(p.inventory.honeycomb ?? 0).toBe(0);
  expect(p.bees).toBeUndefined();
  const verb = runtime.verbs().primary;
  expect(verb?.label).toBe("Take the honeycomb");
  runtime.runVerb("primary");
  expect(p.inventory.honeycomb).toBe(2);
  expect(runtime.treeFindEffect?.taken).toBe(true);
  expect(engine.hiveInReach()).toBeUndefined();
  expect(p.bees).toBeDefined();
  engine.advance(30);
  expect(p.health).toBeLessThan(100);
  p.heldItem = "torch";
  engine.advance(6);
  expect(p.bees).toBeUndefined();
});

it("a rock landing beside people makes them jump, then run, square up or come over about it", () => {
  const engine = createSession("roman", "near-miss");
  const people = engine.state.actors.filter((a) => a.kind === "human").slice(0, 3);
  ground(engine);
  engine.state.actors = people;
  const [timid, tough, fair] = people;
  for (const [i, a] of people.entries()) {
    Object.assign(a, { age: 30, health: 100, trust: 0, terror: undefined, injury: undefined, dead: undefined });
    a.pos = { x: 4, y: i - 1, space: "outside" };
  }
  timid.stats = { ...timid.stats!, neuroticism: 90 };
  tough.stats = { ...tough.stats!, neuroticism: 20, agreeableness: 0, extraversion: 100 };
  tough.trust = -2;
  fair.stats = { ...fair.stats!, neuroticism: 20, agreeableness: 90, extraversion: 20 };
  holding(engine, "fieldStone");
  engine.execute({ type: "throw", dx: 1, dy: 0, reach: 3 });
  expect(timid.terror).toMatchObject({ cause: "fright", fight: false });
  expect(tough.terror).toMatchObject({ fight: true });
  expect(fair.terror).toBeUndefined();
  expect(engine.nuisance.get(fair.id)?.what).toMatch(/nearly hit/);
  expect(engine.lastThrow?.crumbles).toBe(true);
  expect(engine.state.objects.some((o) => o.prop === "fieldStone")).toBe(false);
});

it("gathers a fallen log from the woodland floor into firewood", () => {
  const engine = createSession("roman", "gather-log");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  ground(engine);
  plant(engine, { id: "log", x: 1, y: 0, sprite: "log", solid: false });
  const verb = runtime.verbs().alternate;
  expect(verb?.command?.action).toBe("gather");
  expect(runtime.command(verb!.command!)?.status).toBe("completed");
  expect(engine.state.player.inventory.wood).toBeGreaterThanOrEqual(2);
  expect(engine.world.decoration(1, 0)).toBeUndefined();
});

it("lights flammable props at any flame, keeps dropped torches burning, and throws flaming torches that ignite or quench", () => {
  const engine = createSession("roman", "fire-physics");
  ground(engine);
  const p = engine.state.player;
  // Light a wooden broom at an outdoor fire, then drop it still burning.
  holding(engine, "room-broom");
  engine.state.objects.push({
    id: "hearth",
    name: "Camp fire",
    kind: "fire",
    prop: "hearth",
    pos: { x: 0, y: 1, space: "outside" },
    sprite: "study-prop-hearth-0",
    inventory: {},
  });
  const lightCmd = { type: "interact" as const, target: "hearth", action: "light" as const };
  expect(engine.validate(lightCmd)).toBeUndefined();
  engine.execute(lightCmd);
  const broom = engine.state.objects.find((o) => o.id === p.held)!;
  expect(broom.lit).toBeGreaterThan(engine.state.clock);
  expect(engine.holdingFlame()).toBe(true);

  // Use the blazing broom to light a hay rick on fire.
  engine.state.objects.push({
    id: "hay",
    name: "Hay rick",
    kind: "container",
    prop: "hayRick",
    pos: { x: 1, y: 0, space: "outside" },
    sprite: "study-prop-hay-rick-0",
    inventory: {},
  });
  const burnHay = { type: "interact" as const, target: "tile:1,0", action: "burn" as const };
  expect(engine.validate(burnHay)).toBeUndefined();
  engine.execute(burnHay);
  expect(engine.state.fires?.some((f) => f.object === "hay")).toBe(true);

  // Drop a lit torch: stays lit on the ground and resumes burning when picked up.
  p.held = undefined;
  delete broom.carriedBy;
  p.inventory.torch = 1;
  p.heldItem = "torch";
  p.torchOut = engine.state.clock + 1200;
  engine.execute({ type: "drop" });
  const dropped = engine.state.objects.find((o) => o.item === "torch")!;
  expect(dropped.lit).toBeGreaterThan(engine.state.clock);
  expect(p.torchOut).toBeUndefined();
  engine.execute({ type: "interact", target: dropped.id, action: "pickup" });
  expect(p.heldItem).toBe("torch");
  expect(p.torchOut).toBeGreaterThan(engine.state.clock);

  // Throw the lit torch into a crate: trails fire and ignites the crate on impact.
  engine.state.objects.push({
    id: "crate-far",
    name: "Crate",
    kind: "container",
    prop: "crate",
    pos: { x: 0, y: -3, space: "outside" },
    sprite: "study-prop-crate-0",
    inventory: {},
  });
  engine.execute({ type: "throw", dx: 0, dy: -1, reach: 3 });
  expect(engine.lastThrow?.lit).toBe(true);
  expect(engine.lastThrow?.quenched).toBeUndefined();
  expect(engine.state.fires?.some((f) => f.object === "crate-far")).toBe(true);
  expect(snapshotSchema.safeParse(engine.snapshot()).success).toBe(true);
});

it("quenches a thrown torch in water and douses fires with a thrown full pail", () => {
  const engine = createSession("roman", "fire-water-physics");
  ground(engine);
  const baseTerrain = engine.world.terrain;
  engine.world.terrain = (x, y) => (x === 3 && y === 0 ? "water" : baseTerrain(x, y));
  const p = engine.state.player;
  p.inventory.torch = 1;
  p.heldItem = "torch";
  p.torchOut = engine.state.clock + 1200;
  engine.execute({ type: "throw", dx: 1, dy: 0, reach: 3 });
  expect(engine.lastThrow?.lit).toBe(true);
  expect(engine.lastThrow?.quenched).toBe(true);
  expect(engine.state.objects.some((o) => o.item === "torch" && o.lit)).toBe(false);

  // Throwing a full bucket onto a burning crate douses it.
  holding(engine, "bucket");
  const pail = engine.state.objects.find((o) => o.id === p.held)!;
  pail.inventory.water = 1;
  engine.state.objects.push({
    id: "crate-fire",
    name: "Crate",
    kind: "container",
    prop: "crate",
    pos: { x: 2, y: 0, space: "outside" },
    sprite: "study-prop-crate-0",
    inventory: {},
  });
  engine.ignite(2, 0, "outside");
  expect(engine.state.fires?.some((f) => f.object === "crate-fire")).toBe(true);
  engine.execute({ type: "throw", dx: 1, dy: 0, reach: 2 });
  expect(pail.inventory.water).toBeUndefined();
  expect(engine.state.fires?.some((f) => f.object === "crate-fire")).toBe(false);
  expect(engine.state.objects.find((o) => o.id === "crate-fire")?.charred).toBe(true);
});

it("supports lighting sticks off indoor hearths, kindling cold hearths, and burning indoor furniture", () => {
  const engine = createSession("roman", "indoor-fire-physics");
  const place = engine.world.places[0];
  const p = engine.state.player;
  p.pos = { x: 3, y: 3, space: place.id };
  p.direction = 1;
  p.inventory.stick = 1;
  p.heldItem = "stick";
  engine.state.objects = [
    {
      id: "in-hearth",
      name: "Hearth",
      kind: "fire",
      prop: "room-hearth",
      open: true,
      pos: { x: 3, y: 2, space: place.id },
      sprite: "fire",
      inventory: {},
    },
    {
      id: "in-lamp",
      name: "Lamp",
      kind: "container",
      prop: "room-lamp",
      open: false,
      pos: { x: 4, y: 3, space: place.id },
      sprite: "fire",
      inventory: {},
    },
    {
      id: "in-bed",
      name: "Bed",
      kind: "bed",
      prop: "room-bed",
      pos: { x: 2, y: 3, space: place.id },
      sprite: "bed",
      inventory: {},
    },
  ];
  // Light stick off the lit indoor hearth.
  engine.execute({ type: "interact", target: "in-hearth", action: "light" });
  expect(p.heldItem).toBe("torch");
  // Touch flame to the unlit lamp -> kindles it!
  engine.execute({ type: "interact", target: "tile:4,3", action: "burn" });
  expect(engine.state.objects.find((o) => o.id === "in-lamp")?.open).toBe(true);
  // Set the indoor bed alight -> alarms residents & starts an indoor Fire.
  const resident = engine.state.actors[0];
  resident.pos = { x: 3, y: 4, space: place.id };
  engine.execute({ type: "interact", target: "tile:2,3", action: "burn" });
  expect(engine.state.fires?.some((f) => f.object === "in-bed" && f.space === place.id)).toBe(true);
  expect(resident.pos.space).toBe("outside");
  expect(snapshotSchema.safeParse(engine.snapshot()).success).toBe(true);
});

it("forms a live NPC bucket brigade that hauls water from a well, splashes flames, and puts out a fire", () => {
  const engine = createSession("roman", "bucket-brigade");
  const helpers = engine.state.actors.filter((a) => a.kind === "human").slice(0, 3);
  ground(engine);
  engine.state.actors = helpers;
  for (const [i, a] of helpers.entries()) {
    Object.assign(a, { age: 25, health: 100, dead: undefined, terror: undefined, post: undefined, watch: undefined, guard: undefined, offRoutine: false, activity: "Idle" });
    a.pos = { x: 4 + i, y: 1, space: "outside" };
    a.heldItem = undefined;
  }
  engine.state.objects = [
    {
      id: "brigade-well",
      name: "Communal well",
      kind: "well",
      prop: "well",
      pos: { x: 8, y: 0, space: "outside" },
      sprite: "study-prop-well-0",
      inventory: {},
    },
    {
      id: "brigade-crate",
      name: "Crate",
      kind: "container",
      prop: "crate",
      pos: { x: 2, y: 0, space: "outside" },
      sprite: "study-propb-crate-0",
      inventory: {},
    },
  ];
  engine.ignite(2, 0, "outside");
  expect(engine.state.fires?.some((f) => f.object === "brigade-crate")).toBe(true);

  engine.advance(6);
  expect(helpers.some((a) => a.heldItem?.startsWith("prop:"))).toBe(true);
  expect(helpers.some((a) => /water/i.test(a.activity))).toBe(true);
  expect(engine.signals.some((s) => s.kind === "say" && /Fire!/.test(s.text))).toBe(true);

  // Let the brigade run to the well and back to douse the crate before it burns out on its own (420s).
  let splashed = false;
  for (let t = 0; t < 20 && engine.state.fires?.length; t++) {
    engine.advance(6);
    if (engine.signals.some((s) => s.kind === "splash")) splashed = true;
  }
  expect(splashed).toBe(true);
  expect(engine.state.fires).toHaveLength(0);
  expect(engine.state.objects.find((o) => o.id === "brigade-crate")?.charred).toBe(true);
  // Once the fire is out, recruited volunteers immediately release back to their normal routines.
  expect(helpers.every((a) => !/Running for water|Carrying water|Drawing water/.test(a.activity))).toBe(true);
  expect(helpers.slice(0, 2).every((a) => !a.offRoutine)).toBe(true);
});

it("raises an arson alarm with witnesses and files an urgent complaint, while helping douse earns regard", () => {
  const engine = createSession("roman", "arson-and-hero");
  const place = engine.world.places[0];
  const p = engine.state.player;
  p.pos = { x: place.x - 1, y: place.y, space: "outside" };
  p.inventory.torch = 1;
  p.heldItem = "torch";
  p.torchOut = engine.state.clock + 1800;

  const [witness, watchman, bystander] = engine.state.actors.filter((a) => a.kind === "human");
  witness.pos = { x: place.x - 2, y: place.y + 1, space: "outside" };
  witness.trust = 0;
  witness.memories = [];
  watchman.pos = { x: place.x - 3, y: place.y + 1, space: "outside" };
  watchman.guard = { ward: place.id };
  watchman.memories = [];
  // Keep bystander far away so they don't witness the arson.
  bystander.pos = { x: place.x + 40, y: place.y + 40, space: "outside" };
  bystander.trust = 0;
  bystander.memories = [];

  // Deliberately burn the building in front of witnesses.
  const burn = { type: "interact" as const, target: `tile:${place.x},${place.y}`, action: "burn" as const };
  expect(engine.validate(burn)).toBeUndefined();
  engine.execute(burn);
  expect(witness.trust).toBeLessThan(0);
  expect(witness.memories.some((m) => m.startsWith("Saw player set fire"))).toBe(true);
  expect(engine.state.complaints?.some((c) => c.seen && c.story.act === "set fire to")).toBe(true);
  expect(engine.signals.some((s) => s.kind === "say" && /Arson/i.test(s.text))).toBe(true);

  // Move the uninvolved bystander nearby and have the player help douse the fire with a full pail.
  bystander.pos = { x: place.x - 2, y: place.y, space: "outside" };
  p.pos = { x: place.x - 1, y: place.y, space: "outside" };
  delete p.heldItem;
  delete p.torchOut;
  holding(engine, "bucket");
  engine.state.objects.find((o) => o.id === p.held)!.inventory.water = 1;
  engine.execute({ type: "interact", target: `tile:${place.x},${place.y}`, action: "douse" });
  expect(bystander.trust).toBeGreaterThan(0);
  expect(engine.signals.some((s) => s.kind === "splash")).toBe(true);
});

it("knocks over lit indoor flame lamps and candles on reckless swings, jumps, or running — never electric lamps", () => {
  const engine = createSession("roman", "indoor-mishap");
  const place = engine.world.places[0];
  const space = place.id;
  const p = engine.state.player;
  p.pos = { x: 3, y: 3, space };
  p.direction = 1;
  p.facing = 1;
  holding(engine, "axe");

  // Lit oil lamp next to a flammable crate indoors.
  engine.state.objects.push(
    {
      id: "mishap-lamp",
      name: "Oil lamp",
      kind: "container",
      prop: "room-lamp",
      open: true,
      pos: { x: p.pos.x + 1, y: p.pos.y, space },
      sprite: "study-prop-crate-0",
      inventory: {},
    },
    {
      id: "mishap-crate",
      name: "Wooden crate",
      kind: "container",
      prop: "crate",
      pos: { x: p.pos.x + 2, y: p.pos.y, space },
      sprite: "study-propb-crate-0",
      inventory: {},
    },
  );
  engine.execute({ type: "swing", direction: 1 });
  const lamp = engine.state.objects.find((o) => o.id === "mishap-lamp")!;
  expect(lamp.tipped).toBe(true);
  expect(lamp.open).toBe(false);
  expect(lamp.broken).toBe(true);
  expect(engine.state.fires?.some((f) => f.space === space && f.object === "mishap-crate")).toBe(true);
  expect(engine.smokeIn(space)).toBeGreaterThan(0);
  expect(engine.state.events.some((e) => /lamp oil/i.test(e.text))).toBe(true);

  // Jumping or running past a lit candle stand indoors frequently knocks it over too.
  engine.state.fires = [];
  engine.state.objects.push({
    id: "mishap-tapers",
    name: "Candlestick",
    kind: "container",
    prop: "room-tapers",
    open: true,
    pos: { x: p.pos.x, y: p.pos.y - 1, space },
    sprite: "study-prop-crate-0",
    inventory: {},
  });
  for (let i = 0; i < 6 && !engine.state.objects.find((o) => o.id === "mishap-tapers")?.tipped; i++) {
    engine.execute({ type: "move", dx: 1, dy: 0, jump: "short" });
    p.pos = { x: 3, y: 3, space };
  }
  expect(engine.state.objects.find((o) => o.id === "mishap-tapers")?.tipped).toBe(true);
  expect(engine.state.fires?.some((f) => f.space === space)).toBe(true);

  // Modern electric lamps are never open-flame hazards.
  const electricLamp = {
    id: "modern-lamp",
    name: "Floor lamp",
    kind: "container" as const,
    prop: "room-lamp",
    open: true,
    pos: { x: p.pos.x + 1, y: p.pos.y, space },
    sprite: "study-prop-crate-0",
    inventory: {},
  };
  expect(isOpenFlameLight(electricLamp, undefined, 1980, engine.state.clock)).toBe(false);
  expect(isOpenFlameLight(electricLamp, { params: { styles: { lamp: "drum" } } } as never, 1950, engine.state.clock)).toBe(false);
});

it("accumulates indoor smoke from fires, harms breathing, and vents faster when shutters open", () => {
  const engine = createSession("roman", "indoor-smoke-vent");
  const place = engine.world.places[0];
  const space = place.id;
  const p = engine.state.player;
  engine.interiorOf = () => ({ params: { windowStyle: "shutter", styles: {} } } as never);
  p.pos = { x: 3, y: 3, space };
  const at = { ...p.pos };
  p.health = 100;
  engine.state.actors = [];
  engine.state.objects = [
    {
      id: "smoke-win",
      name: "Shuttered window",
      kind: "container",
      prop: "room-window",
      open: false,
      pos: { x: at.x + 1, y: at.y, space },
      sprite: "study-prop-crate-0",
      inventory: {},
    },
    {
      id: "smoke-crate",
      name: "Crate",
      kind: "container",
      prop: "crate",
      pos: { x: at.x - 1, y: at.y, space },
      sprite: "study-propb-crate-0",
      inventory: {},
    },
  ];
  engine.ignite(at.x - 1, at.y, space);
  for (let i = 0; i < 10; i++) engine.advance(6);
  const peakSmoke = engine.smokeIn(space);
  expect(peakSmoke).toBeGreaterThanOrEqual(0.45);
  expect(p.health).toBeLessThan(100);
  expect(engine.state.events.some((e) => /cough|smoke/i.test(e.text))).toBe(true);

  // Opening shutters immediately vents smoke and clears it much faster once the fire is out.
  engine.execute({ type: "interact", target: "smoke-win", action: "attend" });
  expect(engine.state.objects.find((o) => o.id === "smoke-win")?.open).toBe(true);
  expect(engine.smokeIn(space)).toBeLessThan(peakSmoke);
  expect(engine.state.events.some((e) => /Smoke streams out/i.test(e.text))).toBe(true);

  engine.state.fires = [];
  const beforeClear = engine.smokeIn(space);
  for (let i = 0; i < 6; i++) engine.advance(6);
  expect(engine.smokeIn(space)).toBeLessThan(beforeClear - 0.35);
});

it("warms near fire or torches and supports improvised cooking and flint campfires", () => {
  const engine = createSession("roman", "firecraft-and-warmth");
  const p = engine.state.player;
  ground(engine);
  p.pos = { x: 0, y: 0, space: "outside" };
  p.direction = 1;
  p.facing = 1;

  expect(engine.nearHeat(p.pos)).toBe(false);
  p.inventory.torch = 1;
  p.heldItem = "torch";
  p.torchOut = engine.state.clock + 1800;
  expect(engine.nearHeat(p.pos)).toBe(true);
  delete p.heldItem;
  delete p.torchOut;

  // Strike a campfire on clear outdoor ground using flint + wood.
  p.inventory.flint = 1;
  p.inventory.wood = 2;
  p.heldItem = "flint";
  const campCmd = { type: "interact" as const, target: "tile:1,0", action: "light" as const };
  expect(engine.validate(campCmd)).toBeUndefined();
  engine.execute(campCmd);
  expect(p.inventory.wood).toBe(1);
  const camp = engine.state.objects.find((o) => o.prop === "threeStoneHearth");
  expect(camp).toBeDefined();
  expect(camp?.fired).toBeDefined();
  expect(engine.nearHeat(p.pos)).toBe(true);

  // Cook raw meat directly over the burning campfire tile.
  p.inventory.meat = 2;
  const cookCmd = { type: "interact" as const, target: "tile:1,0", action: "cook" as const };
  expect(engine.validate(cookCmd)).toBeUndefined();
  engine.execute(cookCmd);
  expect(p.inventory.meat ?? 0).toBe(0);
  expect(p.inventory["cooked-meat"]).toBe(2);

  // Flint can also strike sparks directly onto a flammable crate.
  engine.state.objects.push({
    id: "flint-crate",
    name: "Crate",
    kind: "container",
    prop: "crate",
    pos: { x: -1, y: 0, space: "outside" },
    sprite: "study-propb-crate-0",
    inventory: {},
  });
  const sparkCmd = { type: "interact" as const, target: "tile:-1,0", action: "burn" as const };
  expect(engine.validate(sparkCmd)).toBeUndefined();
  engine.execute(sparkCmd);
  expect(engine.state.fires?.some((f) => f.object === "flint-crate")).toBe(true);
  expect(snapshotSchema.safeParse(engine.snapshot()).success).toBe(true);
});

it("ignites a wooden chair placed onto a floor candle and triggers mishaps when jumping near painted room candles", () => {
  const engine = createSession("roman", "chair-on-candle");
  const place = engine.world.places[0];
  const space = place.id;
  const p = engine.state.player;
  p.pos = { x: ROOM_ORIGIN + 3, y: ROOM_ORIGIN + 3, space };
  p.direction = 1;
  p.facing = 1;
  engine.state.clock = 6 * 3600 + 600; // 06:10 morning — table candles are still lit.
  const floor = new Set<string>();
  for (let y = 1; y <= 8; y++) for (let x = 1; x <= 8; x++) floor.add(`${ROOM_ORIGIN + x},${ROOM_ORIGIN + y}`);
  engine.interiorOf = () => ({
    params: { styles: {}, windowStyle: "shutter", program: "home" },
    floor,
    locks: new Set<string>(),
    props: [
      { id: 10, kind: "clutter", item: "candles", x: 4, y: 3, w: 1, d: 1, wall: false, on: true, seed: 1 },
      { id: 11, kind: "table", x: 6, y: 3, w: 2, d: 1, wall: false, on: false, seed: 2 },
    ],
  } as never);
  engine.state.objects = [
    {
      id: "held-chair",
      name: "Chair",
      kind: "container",
      prop: "room-chair",
      carriedBy: "player",
      pos: { ...p.pos },
      sprite: "study-prop-chair-0",
      inventory: {},
    },
  ];
  p.held = "held-chair";

  // Putting the wooden chair down directly onto the floor beeswax candle ignites the chair and snuffs the candle.
  engine.execute({ type: "interact", target: "held-chair", action: "drop" });
  expect(engine.isRoomPropSnuffed(space, 10)).toBe(true);
  expect(engine.state.fires?.some((f) => f.space === space && f.object === "held-chair")).toBe(true);
  expect(engine.smokeIn(space)).toBeGreaterThan(0);
  expect(engine.state.events.some((ev) => /floor candle.*catches fire/i.test(ev.text))).toBe(true);

  // Jumping beside the lit morning table candle knocks it over and starts a fire too.
  engine.state.fires = [];
  p.pos = { x: ROOM_ORIGIN + 5, y: ROOM_ORIGIN + 3, space };
  engine.execute({ type: "move", dx: 0, dy: 1, jump: "short" });
  expect(engine.isRoomPropSnuffed(space, 11)).toBe(true);
  expect(engine.state.fires?.some((f) => f.space === space)).toBe(true);
  expect(engine.state.events.some((ev) => /table candle/i.test(ev.text))).toBe(true);
});
