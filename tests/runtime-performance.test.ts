import { afterEach, expect, it, vi } from "vitest";
import { createSession, Runtime } from "../src/runtime/session";
import { prepareSettingSession } from "../src/runtime/preparation";
import { settingFor } from "../src/content/geography/resolve";
import { places } from "../src/content/geography/places";
import { actorAppearance, appearanceForAge } from "../src/core/character";
import { restingPortraitPoseOf } from "../src/core/persona";
import { statsOf } from "../src/core/stats";
import { holdProfiler, profileReport, span } from "../src/render/perf-switches";

afterEach(() => vi.unstubAllGlobals());

it("reuses visibility for presentation changes and isolates public observations", () => {
  const engine = createSession("roman", "presentation-cache");
  const observe = vi.spyOn(engine, "observe");
  const runtime = new Runtime(engine, { cacheTerrain: false });
  for (const actor of [engine.state.player, ...engine.state.actors.slice(0, 1)]) {
    expect(runtime.appearanceFor(actor).restingPose).toEqual(restingPortraitPoseOf(statsOf(engine.state.manifest.seed, actor)));
    const stats = { ...statsOf(engine.state.manifest.seed, actor), agreeableness: 90, extraversion: 90 };
    expect(runtime.appearanceFor({ ...actor, appearance: runtime.appearanceFor(actor), stats }).restingPose?.corners).toEqual([1, 1]);
    expect(actor.appearance?.restingPose).toBeUndefined();
  }
  runtime.select("player");
  runtime.setZoom(2);
  runtime.stop();
  expect(observe).toHaveBeenCalledTimes(1);
  const result = runtime.act({
    actionId: "cached-observation",
    expectedRevision: 0,
    command: { type: "wait", seconds: 6 },
  });
  expect(observe).toHaveBeenCalledTimes(2);
  expect(result.observation.clock).toBe(engine.state.clock);
  result.observation.player.name = "External edit";
  expect(runtime.getSnapshot().observation.player.name).not.toBe(
    "External edit",
  );
  expect(engine.state.player.name).not.toBe("External edit");
  runtime.dispose();
});

it("does not start a tile worker until terrain is requested", () => {
  const worker = vi.fn(function () {
    return { terminate: vi.fn() };
  });
  vi.stubGlobal("Worker", worker);
  const runtime = new Runtime(createSession("roman", "idle-worker"));
  expect(worker).not.toHaveBeenCalled();
  runtime.dispose();
});

it.runIf(!!process.env.FULL)("prepares the same character shown in the completed world", async () => {
  vi.stubGlobal("Worker", undefined);
  const onCharacter = vi.fn();
  const engine = await prepareSettingSession(
    settingFor(places.find((p) => p.id === "alexandria")!, -225),
    "arrival-character",
    undefined,
    false,
    onCharacter,
  );
  expect(onCharacter).toHaveBeenCalledTimes(1);
  const [setting, character] = onCharacter.mock.calls[0];
  const player = engine.state.player;
  expect(setting).toEqual(engine.state.manifest.setting);
  expect({ name: character.name, role: character.role, age: character.age, origin: character.origin })
    .toEqual({ name: player.name, role: player.role, age: player.age, origin: player.origin });
  expect(appearanceForAge(character.appearance, character.age)).toEqual(actorAppearance(player));
});

it("does not publish a character after preparation is cancelled", async () => {
  const controller = new AbortController();
  controller.abort();
  const onCharacter = vi.fn();
  await expect(prepareSettingSession(
    settingFor(places.find((p) => p.id === "alexandria")!, -225),
    "cancel-character", controller.signal, false, onCharacter,
  )).rejects.toMatchObject({ name: "AbortError" });
  expect(onCharacter).not.toHaveBeenCalled();
});

it("matches full-world visibility after movement, interiors and building changes", () => {
  const engine = createSession("roman", "visibility-candidates");
  const check = () => {
    const observation = engine.observe();
    expect(observation.actors.map((a) => a.id)).toEqual(
      engine.state.actors.filter((a) => engine.visible(a.pos)).map((a) => a.id),
    );
    expect(observation.objects.map((o) => o.id)).toEqual(
      engine.state.objects
        .filter((o) => engine.visible(o.pos))
        .map((o) => o.id),
    );
    expect(observation.places.map((p) => p.id)).toEqual(
      engine.world.places
        .filter((p) => engine.visible({ ...p.entrance, space: "outside" }))
        .map((p) => p.id),
    );
  };
  const places = [...engine.world.places];
  for (const place of places) {
    for (const offset of [-19, -1, 0, 1, 19]) {
      engine.state.player.pos = {
        x: place.x + offset,
        y: place.y,
        space: "outside",
      };
      check();
    }
    engine.state.player.pos = { x: 2, y: 2, space: place.id };
    check();
  }
  engine.state.player.pos = { ...places[0].entrance, space: "outside" };
  check();
  engine.world.places.push({
    ...places[0],
    id: "new-visibility-wall",
    x: engine.state.player.pos.x + 1,
    y: engine.state.player.pos.y - 10,
    w: 1,
    h: 20,
  });
  check();
  engine.world.places.pop();
  check();
});

it("reports a run's frames by section and counts the hitches", () => {
  let now = 0, frame: FrameRequestCallback | undefined;
  vi.stubGlobal("performance", { now: () => now });
  vi.stubGlobal("requestAnimationFrame", (next: FrameRequestCallback) => ((frame = next), 1));
  vi.stubGlobal("cancelAnimationFrame", () => (frame = undefined));
  const release = holdProfiler();
  const tick = (ms: number) => ((now += ms), frame!(now));
  tick(16);
  for (const [ms, terrain] of [[16, 4], [16, 4], [40, 30]]) {
    span("terrain", terrain);
    tick(ms);
  }
  const report = profileReport();
  expect(report).toMatchObject({ frames: 3, worst: 40, hitches: 1 });
  expect(report.sections[0]).toEqual({ name: "terrain", mean: 12.67, worst: 30 });
  expect(report.sections[1]).toMatchObject({ name: "unattributed", worst: 12 });
  expect(report.log[0].sections[0]).toEqual(["terrain", 30]);
  release();
  expect(frame).toBeUndefined();
  expect(profileReport().frames).toBe(0);
});
