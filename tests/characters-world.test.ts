import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type Phaser from "phaser";
import { originalAppearance } from "../src/core/character";
import { statsOf } from "../src/core/stats";
import { restingExpressionOf, sidelongOf } from "../src/core/persona";
import { WorldCharacters } from "../src/render/characters/world";
import { drawCharacterG } from "../src/render/characters/doll/draw";
import type { CharacterFrameRequest, CharacterFrameResponse } from "../src/render/characters/worker";

const device = vi.hoisted(() => ({ mobile: false }));
vi.mock("../src/runtime/device", async (original) => ({
  ...await original<typeof import("../src/runtime/device")>(),
  smallMemoryDevice: () => device.mobile,
}));

vi.mock("phaser", () => ({ default: { Textures: { FilterMode: { NEAREST: 0 } } } }));
vi.mock("../src/render/characters/props", () => ({
  loadCarriedArt: () => Promise.resolve(new Map()),
  iconCarriedArt: vi.fn(),
}));
vi.mock("../src/render/characters/doll/draw", () => ({ drawCharacterG: vi.fn() }));

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage?: (event: MessageEvent<CharacterFrameResponse>) => void;
  onerror?: () => void;
  onmessageerror?: () => void;
  postMessage = vi.fn();
  terminate = vi.fn();
  constructor() { FakeWorker.instances.push(this); }
  finish() {
    const request = this.postMessage.mock.calls.at(-1)![0] as CharacterFrameRequest;
    this.onmessage?.({ data: { signature: request.signature, pixels: new Uint8ClampedArray(80 * 80 * 4) } } as MessageEvent<CharacterFrameResponse>);
  }
}

const scene = {
  time: { now: 0 },
  sys: { settings: { key: "test" } },
  textures: {
    addCanvas: vi.fn(() => ({ setFilter: vi.fn() })),
    addUint8Array: vi.fn(() => ({ setFilter: vi.fn() })),
    get: vi.fn(() => ({ setFilter: vi.fn() })),
    remove: vi.fn(),
  },
};
const actor = { id: "walker", sprite: "human-0-0", direction: 2, appearance: originalAppearance };
let characters: WorldCharacters;

beforeEach(() => {
  vi.clearAllMocks();
  device.mobile = false;
  FakeWorker.instances = [];
  scene.time.now = 0;
  vi.stubGlobal("Worker", FakeWorker);
  vi.stubGlobal("OffscreenCanvas", class {});
  vi.stubGlobal("navigator", { hardwareConcurrency: 8 });
  vi.stubGlobal("ImageData", class { constructor(public data: Uint8ClampedArray) {} });
  vi.stubGlobal("document", {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({
        putImageData: vi.fn(),
        clearRect: vi.fn(),
        getImageData: () => ({ data: new Uint8ClampedArray(80 * 80 * 4) }),
      }),
    }),
  });
  characters = new WorldCharacters(scene as unknown as Phaser.Scene);
});
afterEach(() => { characters.destroy(); vi.unstubAllGlobals(); });

it("uses the world's personality seed for residents without stored stats", () => {
  characters.destroy();
  characters = new WorldCharacters(scene as unknown as Phaser.Scene, "expression-review");
  characters.frame(actor, "idle", 0);
  const request = FakeWorker.instances[0].postMessage.mock.calls[0][0] as CharacterFrameRequest;
  expect(request.expression).toBe(restingExpressionOf(statsOf("expression-review", actor)));
});

it("separates identical appearances with different expressions and invalidates changed stats", () => {
  const stats = statsOf("seed", actor);
  const neutral = { ...actor, stats: { ...stats, extraversion: 50, agreeableness: 50, neuroticism: 50 } };
  characters.frame(neutral, "idle", 0);
  FakeWorker.instances[0].finish();
  const first = characters.frame(neutral, "idle", 0);
  const smiling = { ...neutral, stats: { ...neutral.stats, extraversion: 80 } };
  expect(characters.frame(smiling, "idle", 0)).toBeUndefined();
  const requests = FakeWorker.instances.flatMap((w) => w.postMessage.mock.calls.map(([r]) => r as CharacterFrameRequest));
  expect(requests.some((r) => r.expression === "smile")).toBe(true);
  const worker = FakeWorker.instances.find((w) => w.postMessage.mock.calls.at(-1)?.[0].expression === "smile")!;
  worker.finish();
  expect(characters.frame(smiling, "idle", 0)).not.toBe(first);
});

it("requests a new worker frame when a conversation partner crosses to the other side", () => {
  const draw = (gaze: number) => characters.frame(actor, "listen", 0, undefined, 0, 0, "soft", gaze);
  draw(-1);
  const first = FakeWorker.instances[0];
  expect(first.postMessage.mock.calls[0][0]).toMatchObject({ gaze: -1 });
  first.finish();
  const left = draw(-1);
  draw(1);
  const worker = FakeWorker.instances.find(w => w.postMessage.mock.lastCall?.[0].gaze === 1)!;
  worker.finish();
  expect(draw(1)).not.toBe(left);
});

it("passes the same resting expression to synchronous rendering", () => {
  const stats = { ...statsOf("seed", actor), extraversion: 80 };
  characters.frame({ ...actor, id: "player", stats }, "idle", 0);
  expect(drawCharacterG).toHaveBeenLastCalledWith(
    expect.anything(), originalAppearance, 2, "idle", 0, undefined, undefined, "smile", 0, 0, sidelongOf(stats) ? -1 : 0,
  );
});

it("deduplicates missing frames, prefetches the next, and draws off thread", () => {
  expect(characters.frame(actor, "walk", 0)).toBeUndefined();
  expect(characters.frame(actor, "walk", 0)).toBeUndefined();
  expect(drawCharacterG).not.toHaveBeenCalled();
  expect(FakeWorker.instances.flatMap((w) => w.postMessage.mock.calls)).toHaveLength(2);
  FakeWorker.instances[0].finish();
  const first = characters.frame(actor, "walk", 0);
  expect(first).toMatch(/^character-test-/);
  expect(characters.frame(actor, "walk", 3)).toBe(first);
});

it("can display the first completed frame after the requested pose advances", () => {
  characters.frame(actor, "walk", 0);
  characters.frame(actor, "walk", 3);
  FakeWorker.instances[0].finish();
  expect(characters.frame(actor, "walk", 3)).toMatch(/^character-test-/);
});

it("reuses an unchanged cached frame without scanning the worker queue again", () => {
  characters.frame(actor, "walk", 0);
  FakeWorker.instances[0].finish();
  const pending = (characters as unknown as { pending: Map<string, unknown> }).pending;
  const scan = vi.spyOn(pending, Symbol.iterator);
  const first = characters.frame(actor, "walk", 0);
  scene.time.now = 1000;
  expect(characters.frame(actor, "walk", 0)).toBe(first);
  expect(scan).not.toHaveBeenCalled();
  characters.frame(actor, "walk", 1);
  expect(scan).toHaveBeenCalled();
});

it.each([false, true])("prepares strides and transitions without delaying a visible resident (mobile=%s)", (mobile) => {
  device.mobile = mobile;
  characters.destroy();
  characters = new WorldCharacters(scene as unknown as Phaser.Scene);
  const player = { ...actor, id: "player" };
  characters.frame(player, "idle", 0);
  expect(drawCharacterG).toHaveBeenCalledOnce();
  expect(FakeWorker.instances).toHaveLength(mobile ? 1 : 2);
  const resident = { ...actor, id: "resident", direction: 1 };
  characters.frame(resident, "idle", 0);
  const worker = FakeWorker.instances[0];
  worker.finish();
  expect(worker.postMessage.mock.calls.at(-1)![0].direction).toBe(1);
  for (let i = 0; i < 36; i++) for (const w of FakeWorker.instances) w.finish();
  const calls = FakeWorker.instances.flatMap((w) => w.postMessage.mock.calls).length;
  for (const pose of ["breathe", "idle", "walk", "run", "setoff", "halt"] as const) {
    const count = pose === "walk" || pose === "run" ? 8 : 4;
    const frames = Array.from({ length: count }, (_, frame) => characters.frame(player, pose, frame));
    expect(frames.every((key) => typeof key === "string")).toBe(true);
    expect(new Set(frames).size).toBe(count);
  }
  expect(drawCharacterG).toHaveBeenCalledOnce();
  expect(FakeWorker.instances.flatMap((w) => w.postMessage.mock.calls)).toHaveLength(calls);
});

it("draws the player's uncached frame at once instead of waiting on a worker", () => {
  const player = { ...actor, id: "player" };
  const south = characters.frame(player, "walk", 0);
  const east = characters.frame({ ...player, direction: 1 }, "walk", 0);
  expect(east).toMatch(/^character-test-/);
  expect(east).not.toBe(south);
});

it("does not show an old appearance while its replacement is pending", () => {
  characters.frame(actor, "idle", 0);
  FakeWorker.instances[0].finish();
  const changed = { ...actor, appearance: { ...originalAppearance, skin: "#987654" } };
  expect(characters.frame(changed, "idle", 0)).toBeUndefined();
  characters.frame(changed, "walk", 3);
  FakeWorker.instances[0].finish();
  expect(characters.frame(changed, "walk", 3)).toMatch(/^character-test-/);
});

it("retains reusable poses past three seconds and evicts unused frames later", () => {
  vi.stubGlobal("Worker", undefined);
  const first = characters.frame(actor, "walk", 0);
  characters.frame(actor, "idle", 0);
  scene.time.now = 5000;
  characters.prune();
  expect(scene.textures.remove).not.toHaveBeenCalledWith(first);
  expect(characters.frame(actor, "walk", 0)).toBe(first);
  characters.frame(actor, "idle", 0);
  scene.time.now = 70000;
  characters.prune();
  expect(scene.textures.remove).toHaveBeenCalledWith(first);
});

it("bounds retained textures while keeping the frame currently displayed", () => {
  vi.stubGlobal("Worker", undefined);
  const pinned = characters.frame(actor, "idle", 0);
  for (let i = 0; i < 450; i++) {
    scene.time.now = i;
    characters.frame({ ...actor, id: "npc", appearance: { ...originalAppearance, skin: `#${i.toString(16).padStart(6, "0")}` } }, "idle", 0);
  }
  expect(scene.textures.addCanvas.mock.calls.length - scene.textures.remove.mock.calls.length).toBeLessThanOrEqual(384);
  expect(scene.textures.remove).not.toHaveBeenCalledWith(pinned);
});

it("evicts the least recently shown unpinned frame even when it was created later", () => {
  vi.stubGlobal("Worker", undefined);
  (characters as unknown as { limit: number }).limit = 3;
  const first = characters.frame(actor, "walk", 0);
  scene.time.now++;
  const second = characters.frame(actor, "walk", 1);
  scene.time.now++;
  expect(characters.frame(actor, "walk", 0)).toBe(first);
  characters.frame(actor, "walk", 2);
  characters.frame(actor, "walk", 3);
  expect(scene.textures.remove).toHaveBeenCalledWith(second);
  expect(scene.textures.remove).not.toHaveBeenCalledWith(first);
});

it("bounds queued work and discards results after scene destruction", () => {
  for (let i = 0; i < 200; i++) characters.frame({ ...actor, facing: i }, "walk", 0);
  const queued = (characters as unknown as { pending: Map<string, unknown> }).pending;
  expect(queued.size).toBeLessThanOrEqual(128);
  characters.destroy();
  FakeWorker.instances[0].finish();
  expect(scene.textures.addCanvas).not.toHaveBeenCalled();
  expect(FakeWorker.instances.every((w) => w.terminate.mock.calls.length > 0)).toBe(true);
});

it("falls back to the original renderer if worker startup or rendering fails", () => {
  characters.frame(actor, "idle", 0);
  FakeWorker.instances[0].onerror?.();
  expect(characters.frame(actor, "idle", 0)).toMatch(/^character-test-/);
  expect(drawCharacterG).toHaveBeenCalledOnce();
  expect(FakeWorker.instances.every((w) => w.terminate.mock.calls.length > 0)).toBe(true);
});
