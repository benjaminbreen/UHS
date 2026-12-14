import { expect, it, vi } from "vitest";
import type Phaser from "phaser";
import type { WorldModel } from "../src/core/types";
import type { PreparedSettlement } from "../src/world/v3/prepared";
import { sceneAssets } from "../src/render/scene-assets";

vi.mock("../src/render/water-motifs", () => ({ ensureWaterAtlas: vi.fn() }));
vi.mock("../src/render/living-water/game", () => ({ usesLivingWater: vi.fn(() => false), addLivingWater: vi.fn() }));

it("omits every shadow atlas when shadows are disabled", () => {
  const shadows = sceneAssets().atlases.filter((a) => a.image.includes("/shadows") || a.image.includes("-shadows"));
  expect(shadows.map((a) => a.key)).toContain("nature-shadows-2");
  const keys = sceneAssets(false).atlases.map((a) => a.key);
  for (const atlas of shadows) expect(keys).not.toContain(atlas.key);
  expect(keys).toContain("nature");
  expect(keys).toContain("buildings");
});

it.each([1, 3])("releases prepared geometry after handing it to %i terrain workers", async (limit) => {
  vi.resetModules();
  const device = await import("../src/runtime/device");
  vi.spyOn(device, "workerBudget").mockReturnValue(limit);
  vi.spyOn(device, "tellMemory").mockImplementation((worker) => worker);
  const { TerrainStream } = await import("../src/render/terrain-stream");
  const prepared = { sites: [], plans: [] } as unknown as PreparedSettlement;
  const prepare = vi.fn(() => prepared);
  const postMessage = vi.fn(), terminate = vi.fn();
  vi.stubGlobal("Worker", class {
    postMessage = postMessage;
    terminate = terminate;
  });
  try {
    const scene = { game: { canvas: { dataset: {} } }, options: {} } as unknown as Phaser.Scene;
    const world = { pack: { id: "atlas" }, prepare } as unknown as WorldModel;
    const stream = new TerrainStream(scene, world, "fresh-terrain");
    expect(prepare).toHaveBeenCalledTimes(1);
    expect(postMessage.mock.calls[0][0]).toMatchObject({ pack: world.pack, prepared, seed: "fresh-terrain" });
    const lifecycle = stream as unknown as { prepared?: PreparedSettlement; grow(): void };
    if (limit > 1) expect(lifecycle.prepared).toBe(prepared);
    for (let i = 1; i < limit; i++) lifecycle.grow();
    expect(postMessage.mock.calls.filter(([message]) => message.prepared === prepared)).toHaveLength(limit);
    expect(prepare).toHaveBeenCalledTimes(1);
    expect(lifecycle.prepared).toBeUndefined();
    lifecycle.grow();
    expect(prepare).toHaveBeenCalledTimes(1);
    stream.dispose();
    expect(terminate).toHaveBeenCalledTimes(limit);
  } finally {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
});

it.each(["raster", "worker", "messageerror"] as const)("recovers the arrival chunk after a %s failure without moving the camera", async (failure) => {
  vi.resetModules();
  const device = await import("../src/runtime/device");
  vi.spyOn(device, "workerBudget").mockReturnValue(1);
  const { TerrainStream } = await import("../src/render/terrain-stream");
  const worker = { postMessage: vi.fn(), terminate: vi.fn() } as unknown as Worker;
  const scene = { game: { canvas: { dataset: {} } }, options: {} } as unknown as Phaser.Scene;
  const world = { pack: {}, prepare: () => ({}), topography: vi.fn() } as unknown as WorldModel;
  const { retainTerrainWorker } = await import("../src/runtime/terrain-worker-owner");
  retainTerrainWorker(world, worker);
  const stream = new TerrainStream(scene, world, "arrival", { x: 8, y: 8 });
  try {
    const work = stream as unknown as {
      dispatch(): void; beginRaster(): boolean; rasterJob?: { key: string };
    };
    stream.setView(8, 8, 4, 4);
    worker.onmessage!(new MessageEvent("message", { data: { previewsDone: true } }));
    work.dispatch();
    expect(worker.postMessage).toHaveBeenCalledWith(expect.objectContaining({ id: "0:0,0" }));
    if (failure === "worker") worker.onerror!(new Event("error") as ErrorEvent);
    else if (failure === "messageerror") worker.onmessageerror!(new MessageEvent("messageerror"));
    else worker.onmessage!(new MessageEvent("message", { data: { id: "0:0,0", error: "failed" } }));
    work.dispatch();
    expect(worker.terminate).toHaveBeenCalledOnce();
    expect(scene.game.canvas.dataset.terrainError).toBe(
      failure === "worker" ? "Terrain worker failed."
        : failure === "messageerror" ? "Could not read terrain from the worker." : "failed",
    );
    expect(scene.game.canvas.dataset.terrainPlayable).toBe("false");
    expect(work.beginRaster()).toBe(true);
    expect(work.rasterJob?.key).toBe("0,0");
  } finally {
    stream.dispose();
    vi.restoreAllMocks();
  }
});

it("fails over a multi-worker pool once with inline style, previews, and edge survey", async () => {
  vi.resetModules();
  const device = await import("../src/runtime/device");
  vi.spyOn(device, "workerBudget").mockReturnValue(2);
  vi.spyOn(device, "tellMemory").mockImplementation((worker) => worker);
  const owner = await import("../src/runtime/terrain-worker-owner");
  const resumeSurvey = vi.spyOn(owner, "resumeSurveyInline");
  const { groundStyle, defaultGroundStyle, setGroundStyle } = await import("../src/render/ground-style");
  const { snowCover, frostCover, setSnowCover, setFrost } = await import("../src/render/snow-cover");
  const { TerrainStream } = await import("../src/render/terrain-stream");
  const primary = { postMessage: vi.fn(), terminate: vi.fn() } as unknown as Worker;
  const spare = { postMessage: vi.fn(), terminate: vi.fn() } as unknown as Worker;
  vi.stubGlobal("Worker", class {
    constructor() { return spare as unknown as this; }
  });
  const setSeason = vi.fn();
  const scene = { game: { canvas: { dataset: {} } }, options: {} } as unknown as Phaser.Scene;
  const world = {
    pack: {},
    prepare: () => ({}),
    topography: () => ({ height: 0, surface: "grass" as const }),
    setSeason,
  } as unknown as WorldModel;
  owner.retainTerrainWorker(world, primary);
  setGroundStyle(defaultGroundStyle());
  setSnowCover(0.2);
  setFrost(0.1);
  const stream = new TerrainStream(scene, world, "multi-fail", { x: 8, y: 8 }, { season: "winter", tide: 0.4 });
  try {
    const work = stream as unknown as {
      grow(): void; inlinePreviews: Map<string, unknown>;
    };
    work.grow();
    stream.setSnow(0.7);
    stream.setFrost(0.5);
    stream.restyle(null);
    stream.setView(8, 8, 4, 4);
    const replan = vi.spyOn(stream, "replan");
    primary.onmessageerror!(new MessageEvent("messageerror"));
    spare.onerror!({ message: "late error" } as ErrorEvent);
    expect(primary.terminate).toHaveBeenCalledOnce();
    expect(spare.terminate).toHaveBeenCalledOnce();
    expect(replan).toHaveBeenCalledOnce();
    expect(resumeSurvey).toHaveBeenCalledWith(world);
    expect(scene.game.canvas.dataset.terrainError).toBe("Could not read terrain from the worker.");
    expect(groundStyle()).toBeUndefined();
    expect(snowCover()).toBe(0.7);
    expect(frostCover()).toBe(0.5);
    expect(setSeason).toHaveBeenCalledWith("winter", 0.4);
    expect([...work.inlinePreviews.keys()].some((k) => k.endsWith(":0,0"))).toBe(true);
  } finally {
    stream.dispose();
    setGroundStyle(defaultGroundStyle());
    setSnowCover(0);
    setFrost(0);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
});

it("keeps current-view priority instead of reverting to entryKey on mid-walk worker failure", async () => {
  vi.resetModules();
  const device = await import("../src/runtime/device");
  vi.spyOn(device, "workerBudget").mockReturnValue(1);
  const { TerrainStream } = await import("../src/render/terrain-stream");
  const { TERRAIN_CHUNK_SIZE: size } = await import("../src/render/terrain-region");
  const worker = { postMessage: vi.fn(), terminate: vi.fn() } as unknown as Worker;
  const scene = { game: { canvas: { dataset: {} } }, options: {} } as unknown as Phaser.Scene;
  const world = { pack: {}, prepare: () => ({}), topography: () => ({ height: 0, surface: "grass" as const }) } as unknown as WorldModel;
  const { retainTerrainWorker } = await import("../src/runtime/terrain-worker-owner");
  retainTerrainWorker(world, worker);
  const stream = new TerrainStream(scene, world, "mid-walk", { x: 4, y: 4 });
  try {
    const work = stream as unknown as {
      playable: boolean; beginRaster(): boolean; rasterJob?: { key: string };
    };
    work.playable = true;
    stream.setView(size + 8, 8, 4, 4, { x: size + 8, y: 8 });
    worker.onerror!({ message: "mid-walk crash" } as ErrorEvent);
    expect(work.beginRaster()).toBe(true);
    expect(work.rasterJob?.key).toBe("1,0");
  } finally {
    stream.dispose();
    vi.restoreAllMocks();
  }
});

it("drops a deterministic throwing chunk after data.error failover without corrupting completed or halting later chunks", async () => {
  vi.resetModules();
  const device = await import("../src/runtime/device");
  vi.spyOn(device, "workerBudget").mockReturnValue(1);
  const { TerrainStream } = await import("../src/render/terrain-stream");
  const { TERRAIN_CHUNK_SIZE: size } = await import("../src/render/terrain-region");
  const worker = { postMessage: vi.fn(), terminate: vi.fn() } as unknown as Worker;
  const scene = {
    game: { canvas: { dataset: {} } },
    options: {},
    textures: { exists: () => false, remove: vi.fn() },
  } as unknown as Phaser.Scene;
  const world = {
    pack: {},
    prepare: () => ({}),
    topography: (x: number, y: number) => {
      if (x === 8 && y === 8) throw new Error("bad chunk 0,0");
      return { height: 0, surface: "grass" as const };
    },
  } as unknown as WorldModel;
  const { retainTerrainWorker } = await import("../src/runtime/terrain-worker-owner");
  retainTerrainWorker(world, worker);
  const stream = new TerrainStream(scene, world, "throwing-chunk", { x: 8, y: 8 });
  try {
    const work = stream as unknown as {
      dispatch(): void;
      completed: Array<{ id: string; cells?: unknown; layers?: unknown }>;
      rasterJob?: { key: string };
      inlinePreviews: Map<string, unknown>;
      job?: unknown;
      begin(): boolean;
      showPreview(id: string, preview: unknown): void;
    };
    vi.spyOn(work, "begin").mockReturnValue(false);
    const showPreview = vi.spyOn(work, "showPreview").mockImplementation(() => {});
    stream.setView(8, 8, size, 4);
    worker.onmessage!(new MessageEvent("message", { data: { previewsDone: true } }));
    work.dispatch();
    worker.onmessage!(new MessageEvent("message", { data: { id: "0:0,0", error: "Error: bad chunk 0,0" } }));
    for (let frame = 0; frame < 40; frame++) expect(() => stream.update(50)).not.toThrow();
    expect(work.inlinePreviews.size).toBe(0);
    expect(showPreview.mock.calls.some(([id]) => id.endsWith(":0,0"))).toBe(false);
    expect(scene.game.canvas.dataset.terrainError).toContain("bad chunk 0,0");
    expect(work.rasterJob).toBeUndefined();
    expect(work.completed.some((done) => done.id.endsWith(":0,0"))).toBe(false);
    expect(work.completed.length).toBeGreaterThan(0);
    for (const done of work.completed) {
      expect(done.cells).toBeDefined();
      expect(Array.isArray(done.layers)).toBe(true);
    }
  } finally {
    stream.dispose();
    vi.restoreAllMocks();
  }
});

it("starts ground and worker banks at the same altitude scale", async () => {
  vi.resetModules();
  const { groundStyle, setGroundStyle } = await import(
    "../src/render/ground-style"
  );
  const projection = await import("../src/render/terrain-projection");
  const style = groundStyle()!;
  expect(projection.TERRAIN_RISE).toBe(style.bank.rise);
  const initial = projection.TERRAIN_RISE;
  setGroundStyle(style);
  expect(projection.TERRAIN_RISE).toBe(initial);
  setGroundStyle(undefined);
  expect(projection.TERRAIN_RISE).toBe(projection.DEFAULT_TERRAIN_RISE);
});

it("samples a dry phone chunk incrementally and reuses its cells when painting", async () => {
  const { rasterRegionSteps } = await import("../src/render/terrain-worker");
  const { TERRAIN_CHUNK_PAD: pad, TERRAIN_CHUNK_SIZE: size } = await import("../src/render/terrain-region");
  let inside = 0;
  const topography = (x: number, y: number) => {
    if (x >= -pad && y >= -pad && x < size + pad && y < size + pad) inside++;
    return { height: x < 6 ? 1 : 0, surface: "grass" as const };
  };
  const steps = rasterRegionSteps({ topography } as WorldModel, { x: 0, y: 0, prefix: "test" }, {
    livingEnabled: true, shadows: false,
  });
  let step = steps.next();
  expect(inside).toBeGreaterThan(0);
  expect(inside).toBeLessThan(size);
  while (!step.done) step = steps.next();
  expect(inside).toBe((size + 2 * pad) ** 2);
  expect(step.value.receivers).toBeUndefined();
  expect(step.value.rims.length).toBe(0);
  expect(step.value.living).toBeUndefined();
});

it.each([false, true])("covers the phone viewport and prioritizes the walk when initial terrain readiness is %s", async (ready) => {
  vi.resetModules();
  const device = await import("../src/runtime/device");
  vi.spyOn(device, "workerBudget").mockReturnValue(0);
  const { TerrainStream } = await import("../src/render/terrain-stream");
  const scene = { game: { canvas: { dataset: {} } } } as unknown as Phaser.Scene;
  const world = { pack: {}, topography: () => ({ height: 0, surface: "grass" }) } as unknown as WorldModel;
  const stream = new TerrainStream(scene, world, "river-walk", { x: 2, y: 8 });
  const work = stream as unknown as {
    playable: boolean;
    inlinePreviews: Map<string, unknown>;
    previews: Map<string, { water: boolean }>;
    beginRaster(): boolean;
    rasterJob?: { key: string };
  };
  try {
    const route = Array.from({ length: 14 }, (_, i) => ({ x: 3 + i, y: 8 }));
    stream.setView(2, 8, 12, 7, { x: 2, y: 8 }, route);
    expect(work.inlinePreviews.has("0:-1,0")).toBe(true);
    expect(work.inlinePreviews.has("0:1,0")).toBe(false);
    work.playable = ready;
    work.previews.set("-1,0", { water: true });
    for (const key of ["0,0", "1,0", "-1,0"]) {
      expect(work.beginRaster()).toBe(true);
      expect(work.rasterJob?.key).toBe(key);
      work.rasterJob = undefined;
    }
  } finally {
    work.previews.clear();
    stream.dispose();
    vi.restoreAllMocks();
  }
});

it("releases the phone water preview before installing the full shoreline", async () => {
  vi.resetModules();
  const device = await import("../src/runtime/device");
  vi.spyOn(device, "workerBudget").mockReturnValue(0);
  const { addLivingWater, usesLivingWater } = await import("../src/render/living-water/game");
  vi.mocked(usesLivingWater).mockReturnValueOnce(true);
  const { TerrainStream } = await import("../src/render/terrain-stream");
  const remove = vi.fn(), destroy = vi.fn();
  const scene = { game: { canvas: { dataset: {} } }, textures: { exists: () => true, remove } } as unknown as Phaser.Scene;
  const world = { pack: {}, topography: () => ({ surface: "water", height: 0, waterVisual: {
    kind: "river", ecology: "grassland", distance: -2, shoreWidth: 2, flow: [1, 0],
  } }) } as unknown as WorldModel;
  const stream = new TerrainStream(scene, world, "early-shore");
  const work = stream as unknown as {
    previews: Map<string, unknown>; inlineWater: Map<string, Generator<void>>;
    completed: unknown[]; begin(): boolean;
  };
  vi.mocked(addLivingWater).mockImplementation((_scene, _sample, _w, _h, _region, resources, mask) => {
    const key = String(mask!.width);
    if (mask!.width === 256) expect(remove).toHaveBeenCalledWith("64");
    const patch = { x: 0, y: 0, depth: 0, setTint: vi.fn(), destroy: () => destroy(key) } as unknown as Phaser.GameObjects.Image;
    resources.textures.push(key);
    resources.objects.push(patch);
    return patch;
  });
  try {
    work.previews.set("1,0", { water: true, image: { texture: { key: "flat" }, destroy: vi.fn() } });
    stream.setView(24, 8, 6, 6);
    const preview = work.inlineWater.get("1,0")!;
    expect(preview.next().done).toBe(false);
    expect(addLivingWater).not.toHaveBeenCalled();
    while (!preview.next().done) { /* finish the sliced mask */ }
    expect(addLivingWater).toHaveBeenCalledTimes(1);
    work.completed.push({ id: "0:1,0", cells: [], living: { width: 256 } });
    expect(work.begin()).toBe(true);
    expect(work.inlineWater.size).toBe(0);
    expect(destroy.mock.calls).toEqual([["64"]]);
  } finally {
    stream.dispose();
    vi.mocked(addLivingWater).mockReset();
    vi.restoreAllMocks();
  }
  expect(remove.mock.calls).toEqual([["64"], ["256"], ["flat"]]);
});

it("reuses the warmed landing raster and previews only under the same terrain style", async () => {
  const { handleTerrainRequest, useTerrainWorld } = await import("../src/render/terrain-worker");
  const topography = vi.fn(() => ({ height: 0, surface: "grass" as const }));
  const postMessage = vi.fn();
  vi.stubGlobal("self", { postMessage });
  try {
    useTerrainWorld({ topography } as unknown as WorldModel);
    const region = { x: 16, y: 32, prefix: "stream-1,2" };
    const style = { style: null, living: false, season: "summer", tide: 0 };
    handleTerrainRequest(style);
    handleTerrainRequest({ warm: region });
    expect(topography).toHaveBeenCalled();
    topography.mockClear();
    handleTerrainRequest({ ...style });
    handleTerrainRequest({ previews: [{ id: "preview", region }] });
    handleTerrainRequest({ id: "landing", region });
    expect(topography).not.toHaveBeenCalled();
    expect(postMessage.mock.calls.map(([data]) => data)).toMatchObject([
      { id: "preview", preview: expect.anything() },
      { previewsDone: true },
      { id: "landing", cells: expect.any(Array) },
    ]);

    handleTerrainRequest({ warm: region });
    topography.mockClear();
    handleTerrainRequest({ ...style, season: "winter" });
    handleTerrainRequest({ id: "winter-landing", region });
    expect(topography).toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});
