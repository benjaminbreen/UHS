import { frostCover, setFrost, setSnowCover, snowCover } from "./snow-cover";
import { addLivingWater, usesLivingWater } from "./living-water/game";
import { rasterLivingWaterSteps } from "./living-water/mask";
import { smallMemoryDevice, workerBudget } from "../runtime/device";
import { worldWorker } from "../runtime/world-worker";
import { resumeSurveyInline, peekTerrainWorker, takeSpareTerrainWorkers, takeTerrainWorker } from "../runtime/terrain-worker-owner";
import { seasonAt } from "../core/livelihood";
import { tideAt } from "../content/geography/waterscapes";
import { ensureWaterAtlas } from "./water-motifs";
import type Phaser from "phaser";
import type { Point, WorldModel } from "../core/types";
import { topographySteps } from "./topography";
import {
  addPixelTexture,
  releaseTexture,
  renderResources,
  type RenderResources,
} from "./resources";
import { drawContourLayers, type TerrainReceivers } from "./terrain-contours";
import {
  TERRAIN_CHUNK_SIZE as SIZE,
  TERRAIN_CHUNK_PAD as PAD,
  type TerrainRegion,
} from "./terrain-region";
import {
  rasterRegionSteps,
  type TerrainRequest,
  type TerrainResponse,
} from "./terrain-worker";
import { previewChunkSteps, type TerrainPreview } from "./terrain-preview";
import { groundStyle, setGroundStyle, type GroundStyle } from "./ground-style";
import { rasterBankShadows } from "./bank-shadows";
import { TERRAIN_RISE } from "./terrain-projection";
import type { TopographyCell } from "../core/topography";
import type { PreparedSettlement } from "../world/v3/prepared";
import { perf, span, timed } from "./perf-switches";

type Chunk = {
  region: TerrainRegion;
  objects: Phaser.GameObjects.GameObject[];
  textures: string[];
  rims: Int16Array;
  receivers?: TerrainReceivers;
  cells: TopographyCell[];
  shade: Phaser.GameObjects.Image[];
};
/** One rasterising worker and the chunk it is busy with, if any. */
type Rasterizer = {
  worker: Worker;
  busy?: string;
  sweeping?: boolean;
  /** Held back from rastering until it has swept previews at least once; a
   * worker takes its messages in order, and one raster ahead of the sweep
   * buries the flat pass under a second of work. */
  reserved?: boolean;
};
/** A chunk part-way through being composed, resumed a slice at a time. */
type Install = {
  key: string;
  region: TerrainRegion;
  done: TerrainResponse;
  steps: Generator<void, RenderResources>;
  resources: RenderResources;
  /** Objects already moved into world space; the rest are new this slice. */
  shifted: number;
  /** Set once the ground generator is exhausted and contours are drawn. */
  stage: "ground" | "contours" | "shade";
  chunk?: Chunk;
};
export type SunPhase = {
  id: string;
  cast: readonly [number, number];
  opacity: number;
};
/** Rasterising is where the load time goes and the main thread is idle while
 * it runs, so every spare core is worth a worker. Each holds its own copy of
 * the world, so the cap also bounds memory — which is what binds on a phone. */
const WORKER_LIMIT = workerBudget();
/** Under every ground page, whatever row it belongs to. */
const PREVIEW_DEPTH = -1e6;
const ENTRY_RADIUS = 8;
const NO_SUN: SunPhase = { id: "night", cast: [0, 0], opacity: 0 };
const warmedLandings = new WeakMap<WorldModel, string>();
/** Rasterize off-thread, install one small chunk per frame, retain a bounded
 * ring for backtracking. Neither movement nor lighting re-rasterizes terrain. */
export class TerrainStream {
  private pool: Rasterizer[] = [];
  private chunks = new Map<string, Chunk>();
  /** Flat stand-ins, one per chunk, until the real pixels land. */
  private previews = new Map<string, { image: Phaser.GameObjects.Image; water: boolean; surface?: RenderResources }>();
  private inlinePreviews = new Map<string, Generator<void, TerrainPreview>>();
  private inlineWater = new Map<string, Generator<void>>();
  private wanted = new Map<string, TerrainRegion>();
  private completed: TerrainResponse[] = [];
  private entryKey?: string;
  private prewarmed: boolean;
  /** Resent to every worker spawned later, and on restyle. */
  private styling: Extract<TerrainRequest, { style: GroundStyle | null }>;
  private started = performance.now();
  private playable = false;
  private loaded = false;
  private dirty = true;
  private queue: [string, TerrainRegion][] = [];
  private count = 0;
  /** Bumped on restyle; responses rasterised under an older style are dropped. */
  private generation = 0;
  private maxInstall = 0;
  /** The chunk currently being composed, if any. */
  private job?: Install;
  /** Inline chunk rasterizer used on small-memory devices (no terrain worker). */
  private rasterJob?: {
    id: string;
    key: string;
    steps: Generator<void, Omit<TerrainResponse, "id">>;
  };
  private shadows: boolean;
  private maxGroundInstall = 0;
  private batchedTiles = 0;
  private prepared?: PreparedSettlement;
  private hidden = false;
  private center = { x: 0, y: 0 };
  private standing?: string;
  private ahead?: string;
  private reach = { x: 0, y: 0 };
  private sun: SunPhase = NO_SUN;
  private tint = 0xffffff;
  /** The reach WorldScene asked for, before any lab cap. */
  private asked = { x: 0, y: 0 };
  constructor(
    private scene: Phaser.Scene,
    private world: WorldModel,
    private seed: string,
    private entry?: Point,
    field?: { season: string; tide: number },
  ) {
    ensureWaterAtlas(scene);
    const options = (
      scene as Phaser.Scene & {
        options?: import("./appearance").RenderOptions;
      }
    ).options;
    this.shadows = options?.shadows !== false;
    const retained = takeTerrainWorker(world);
    if (entry) this.entryKey = `${Math.floor(entry.x / SIZE)},${Math.floor(entry.y / SIZE)}`;
    const warmed = warmedLandings.get(world);
    this.prewarmed = !!retained && warmed !== undefined && warmed === this.entryKey;
    warmedLandings.delete(world);
    // A retained worker may still hold the previous scene's style.
    this.styling = {
      style: groundStyle() ?? null,
      living: usesLivingWater(scene),
      polish: options?.shorePolish,
      snow: snowCover(),
      frost: frostCover(),
      ...field,
    };
    if (WORKER_LIMIT === 0 && !retained) {
      for (const worker of takeSpareTerrainWorkers(world)) worker.terminate();
      this.applyInlineStyle();
      live.add(this);
      return;
    }
    const first: Rasterizer = {
      reserved: true,
      worker:
        retained ??
        worldWorker(),
    };
    this.listen(first);
    if (!retained) {
      this.prepared = (world as WorldModel & { prepare?(): PreparedSettlement }).prepare?.();
      first.worker.postMessage({
        pack: world.pack,
        temporal: world.temporal,
        prepared: this.prepared,
        seed,
      } satisfies TerrainRequest);
      if (WORKER_LIMIT === 1) this.prepared = undefined;
    }
    first.worker.postMessage(this.styling);
    this.pool.push(first);
    for (const worker of takeSpareTerrainWorkers(world)) this.adopt(worker);
    live.add(this);
  }
  prefetchLanding(world: WorldModel, point: Point, clock: number) {
    if (!this.playable || warmedLandings.has(world)) return;
    const worker = peekTerrainWorker(world);
    const setting = world.pack.setting;
    if (!worker || !setting) return;
    const cx = Math.floor(point.x / SIZE), cy = Math.floor(point.y / SIZE);
    warmedLandings.set(world, `${cx},${cy}`);
    worker.postMessage({ ...this.styling, season: seasonAt(setting.season, clock), tide: tideAt(setting, clock) });
    worker.postMessage({ warm: { x: cx * SIZE, y: cy * SIZE, prefix: `stream-${cx},${cy}` } } satisfies TerrainRequest);
  }
  private applyInlineStyle() {
    setGroundStyle(this.styling.style ?? undefined);
    setSnowCover(this.styling.snow ?? 0);
    setFrost(this.styling.frost ?? 0);
    if (this.styling.season) this.world.setSeason?.(this.styling.season, this.styling.tide);
  }
  private listen(r: Rasterizer) {
    const failed = (message: string) => {
      if (!this.pool.includes(r)) return;
      this.scene.game.canvas.dataset.terrainError = message;
      this.stopWorkers();
      this.applyInlineStyle();
      if (!this.playable) this.standing = this.entryKey;
      this.replan();
    };
    r.worker.onmessage = (event) => {
      // The structured clone is already deserialised by the time this runs;
      // what is timed here is only the handover, not the decode.
      const handled = performance.now();
      const { data } = event;
      if (data.preview) {
        this.showPreview(data.id, data.preview);
        return;
      }
      if (data.previewsDone) {
        r.sweeping = false;
        r.reserved = false;
        return;
      }
      r.busy = undefined;
      if (data.error) return failed(data.error);
      this.completed.push(data);
      span("worker message", performance.now() - handled);
    };
    r.worker.onerror = (event) => failed(event.message || "Terrain worker failed.");
    r.worker.onmessageerror = () => failed("Could not read terrain from the worker.");
  }
  private stopWorkers() {
    resumeSurveyInline(this.world);
    for (const r of this.pool) r.worker.terminate();
    this.pool = [];
    this.prepared = undefined;
  }
  /** Grow only once there is a backlog worth splitting: a still camera should
   * not pay for a second world. */
  private grow() {
    const prepare = (this.world as { prepare?: () => PreparedSettlement })
      .prepare;
    if (this.pool.length >= WORKER_LIMIT || !prepare) return;
    // Preparing the same world for every raster worker repeated a large
    // structured clone during initial loading.
    this.prepared ??= prepare.call(this.world);
    const worker = worldWorker();
    worker.postMessage({
      pack: this.world.pack,
      temporal: this.world.temporal,
      seed: this.seed,
      prepared: this.prepared,
    } satisfies TerrainRequest);
    this.adopt(worker);
    if (this.pool.length === WORKER_LIMIT) this.prepared = undefined;
  }
  /** A worker that already holds this world. */
  private adopt(worker: Worker) {
    const r: Rasterizer = { worker };
    this.listen(r);
    worker.postMessage(this.styling);
    this.pool.push(r);
  }
  /** Every chunk the camera can see is built. */
  private visibleReady() {
    for (const [id, region] of this.wanted)
      if (this.priority(region) < 100000 && !this.chunks.has(id)) return false;
    return true;
  }
  private inFlight(id: string) {
    return this.pool.some((r) => r.busy === id);
  }
  /** Hand queued chunks to every idle worker. */
  private dispatch() {
    if (!this.pool.length) return;
    if (this.queue.length >= 3) this.grow();
    for (const r of this.pool) {
      if (r.busy || r.sweeping || r.reserved) continue;
      const index = this.prewarmed && !this.playable && this.pool[0].sweeping &&
        this.queue[0]?.[0] === this.entryKey ? 1 : 0;
      while (
        this.queue.length > index &&
        (this.chunks.has(this.queue[index][0]) ||
          this.inFlight(this.queue[index][0]) ||
          this.job?.key === this.queue[index][0])
      )
        this.queue.splice(index, 1);
      const next = this.queue[index];
      if (!next) return;
      // Lookahead waits its turn: an idle worker rastering ground nobody can
      // see competes for a core with the chunk the camera is sitting on.
      if (this.priority(next[1]) >= 100000 && !this.visibleReady()) return;
      this.queue.splice(index, 1);
      const [id, region] = next;
      r.busy = id;
      r.worker.postMessage({
        id: `${this.generation}:${id}`,
        region,
      } satisfies TerrainRequest);
    }
  }
  setView(x: number, y: number, halfX: number, halfY: number, player?: Point, route?: readonly Point[]) {
    if (!this.pool.length && player) {
      this.standing = `${Math.floor(player.x / SIZE)},${Math.floor(player.y / SIZE)}`;
      this.ahead = undefined;
      for (let i = 0; route && i < Math.min(2 * SIZE, route.length); i++) {
        const step = route[i], key = `${Math.floor(step.x / SIZE)},${Math.floor(step.y / SIZE)}`;
        if (key !== this.standing && !this.chunks.has(key)) {
          this.ahead = key;
          break;
        }
      }
    }
    this.asked = { x: halfX, y: halfY };
    if (reachLimit) {
      halfX = Math.min(halfX, reachLimit);
      halfY = Math.min(halfY, reachLimit);
    }
    if (
      this.center.x === x &&
      this.center.y === y &&
      this.reach.x === halfX &&
      this.reach.y === halfY &&
      this.wanted.size
    )
      return;
    this.center = { x, y };
    this.reach = { x: halfX, y: halfY };
    this.wanted.clear();
    // One chunk of lookahead covers >2 seconds of walking. The topographic
    // projection can reveal tiles below the ordinary viewport as well.
    for (
      let cy = Math.floor((y - halfY) / SIZE) - 1;
      cy <= Math.floor((y + halfY + 4) / SIZE) + 1;
      cy++
    )
      for (
        let cx = Math.floor((x - halfX) / SIZE) - 1;
        cx <= Math.floor((x + halfX) / SIZE) + 1;
        cx++
      ) {
        const size = this.world.pack.setting?.playableMap?.size;
        if (
          size !== undefined &&
          (cx * SIZE >= size / 2 + PAD ||
            (cx + 1) * SIZE < -size / 2 - PAD ||
            cy * SIZE >= size / 2 + PAD ||
            (cy + 1) * SIZE < -size / 2 - PAD)
        )
          continue;
        const id = `${cx},${cy}`;
        this.wanted.set(id, {
          x: cx * SIZE,
          y: cy * SIZE,
          prefix: `stream-${id}`,
        });
      }
    // Kept for the walk back. Each chunk holds its textures, so a phone keeps
    // half a chunk past what it wants (2), not a chunk and a half (3).
    const keep = SIZE * (smallMemoryDevice() ? 2 : 3);
    for (const [id, chunk] of this.chunks) {
      const r = chunk.region;
      if (
        Math.abs(r.x + SIZE / 2 - x) > halfX + keep ||
        Math.abs(r.y + SIZE / 2 - y) > halfY + keep + 4
      ) {
        this.release(chunk);
        this.chunks.delete(id);
        this.dropPreview(id);
      }
    }
    for (const [key, preview] of this.previews) {
      const region = this.wanted.get(key);
      if (!region) this.dropPreview(key);
      else if (preview.water && !this.pool.length && this.styling.living) {
        if (this.priority(region) >= 100000) this.dropWater(key);
        else if (!preview.surface && !this.inlineWater.has(key) && this.job?.key !== key)
          this.inlineWater.set(key, this.previewWater(key, region));
      }
    }
    if (this.job && !this.wanted.has(this.job.key)) this.abort();
    if (this.rasterJob) {
      const region = this.wanted.get(this.rasterJob.key);
      if (!region || (this.rasterJob.key !== this.ahead && this.priority(region) >= 100000 && !this.visibleReady())) this.rasterJob = undefined;
    }
    this.queue = [...this.wanted]
      .filter(
        ([id]) =>
          !this.chunks.has(id) &&
          !this.inFlight(id) &&
          this.job?.key !== id &&
          this.rasterJob?.key !== id,
      )
      .sort(([, a], [, b]) => this.priority(a) - this.priority(b));
    this.sweep();
    this.dirty = true;
    this.metrics();
  }
  /** Flat colours for every wanted chunk, ahead of the raster queue, so the
   * view is covered in about the time one chunk takes to raster properly. */
  private sweep() {
    const visibleOnly = !this.pool.length || (this.entry && !this.playable);
    const pending = [...this.wanted]
      .filter(([id, region]) => !this.chunks.has(id) && !this.previews.has(id) &&
        (!visibleOnly || this.priority(region) < 100000))
      .sort(([, a], [, b]) => this.priority(a) - this.priority(b))
      .map(([id, region]) => ({ id: `${this.generation}:${id}`, region }));
    if (!this.pool.length) {
      if (this.world.topography)
        this.inlinePreviews = new Map(pending.map(({ id, region }) => [
          id, this.inlinePreviews.get(id) ?? previewChunkSteps((x, y) => this.world.topography!(x + region.x, y + region.y)),
        ]));
      return;
    }
    if (!pending.length) {
      for (const r of this.pool) r.reserved = false;
      return;
    }
    const free =
      this.pool.find((r) => r.reserved) ??
      this.pool.find((r) => !r.busy && !r.sweeping) ??
      this.pool[0];
    if (free.sweeping) return;
    free.sweeping = true;
    free.worker.postMessage({ previews: pending } satisfies TerrainRequest);
  }
  /** `spare` is what is left of the frame, in milliseconds, once the rest of it has run. */
  update(spare = perf.terrainInstallBudget) {
    if (this.hidden) return;
    if (!this.job && !this.rasterJob && !this.completed.length && !this.queue.length && !this.inlinePreviews.size && !this.inlineWater.size) return;
    // A chunk costs several frames' budget to compose, so it is spent in
    // slices: the generator stops between ground rows and the walk keeps its
    // frame. Draining whole chunks was the hitch on walking into new ground.
    // Once the scene can be revealed, streaming takes what the frame has left:
    // more standing still, less on a busy step. The ground underfoot and ahead
    // keeps the whole budget either way.
    const near = (key?: string) => !!key && !this.chunks.has(key);
    const least = perf.terrainInstallBudget * (near(this.standing) || near(this.ahead) ? 1 : 0.5);
    const budget = this.playable
      ? Math.min(perf.terrainInstallBudget * 1.5, Math.max(spare, least))
      : Math.max(perf.terrainInstallBudget, 16);
    if (perf.terrainInstallBudget <= 0) return;
    const start = performance.now();
    while (performance.now() - start < budget) {
      if (this.job || this.completed.length) {
        try {
          if (this.job || this.begin()) this.slice();
        } catch (error) {
          this.scene.game.canvas.dataset.terrainError = String(error);
          this.abort();
        }
        continue;
      }
      if (!this.pool.length) {
        if (!this.world.topography) {
          this.rasterJob = undefined;
          break;
        }
        if (this.inlinePreviews.size) {
          const [id, preview] = this.inlinePreviews.entries().next().value!;
          try {
            const step = preview.next();
            if (step.done) {
              this.inlinePreviews.delete(id);
              if (step.value) this.showPreview(id, step.value);
            }
          } catch (error) {
            this.scene.game.canvas.dataset.terrainError = String(error);
            this.inlinePreviews.delete(id);
          }
          continue;
        }
        if (this.inlineWater.size && (this.playable || this.ahead || this.standing !== this.entryKey)) {
          const [key, steps] = this.inlineWater.entries().next().value!;
          try {
            if (steps.next().done) this.inlineWater.delete(key);
          } catch (error) {
            this.scene.game.canvas.dataset.terrainError = String(error);
            this.inlineWater.delete(key);
          }
          continue;
        }
        if (!this.rasterJob && !this.beginRaster()) break;
        const job = this.rasterJob!;
        try {
          const step = job.steps.next();
          if (step.done) {
            this.rasterJob = undefined;
            if (step.value) this.completed.push({ id: job.id, ...step.value });
          }
        } catch (error) {
          this.scene.game.canvas.dataset.terrainError = String(error);
          this.rasterJob = undefined;
        }
        continue;
      }
      break;
    }
    this.maxInstall = Math.max(this.maxInstall, performance.now() - start);
    this.dispatch();
    if (this.dirty) this.metrics();
  }
  private beginRaster() {
    if (!this.world.topography) return false;
    if (this.playable || this.ahead || this.standing !== this.entryKey) {
      const priority = ([key, region]: [string, TerrainRegion]) => {
        if (key === this.standing) return -3;
        if (key === this.ahead) return -2;
        const distance = this.priority(region);
        if (distance >= 100000) return distance;
        return this.previews.get(key)?.water ? -1 : distance;
      };
      this.queue.sort((a, b) => priority(a) - priority(b));
    }
    while (this.queue.length) {
      const [id, region] = this.queue.shift()!;
      if (this.chunks.has(id) || this.job?.key === id) continue;
      this.rasterJob = {
        id: `${this.generation}:${id}`,
        key: id,
        steps: rasterRegionSteps(this.world, region, {
          livingEnabled: !!this.styling.living,
          shadows: this.shadows,
          polish: this.styling.polish,
        }),
      };
      return true;
    }
    return false;
  }
  /** Takes the next finished raster and opens an install for it. */
  private begin() {
    while (this.completed.length) {
      const done = this.completed.shift()!;
      const [gen, key] = done.id.split(":");
      const region =
        Number(gen) === this.generation ? this.wanted.get(key) : undefined;
      if (!region || this.chunks.has(key)) continue;
      const cells = done.cells;
      const sample = (x: number, y: number) => cells[(y + PAD) * (SIZE + PAD * 2) + x + PAD];
      const resources = renderResources();
      this.inlineWater.delete(key);
      let water = done.living ?? null;
      if (this.previews.get(key)?.surface) {
        this.dropWater(key);
        if (water) addLivingWater(this.scene, sample, SIZE, SIZE, region, resources, water);
        water = null;
      }
      this.job = {
        key,
        region,
        done,
        steps: topographySteps(
          this.scene,
          sample,
          SIZE,
          SIZE,
          region,
          done.bridges,
          done.waterTiles,
          done.groundTiles,
          water,
          done.groundPage,
          resources,
        ),
        resources,
        shifted: 0,
        stage: "ground",
      };
      return true;
    }
    return false;
  }
  /** One step of the open install. Each step ends with the objects it created
   * moved into world space, so a part-built chunk is never drawn at origin. */
  private slice() {
    const job = this.job!;
    const groundStart = performance.now();
    if (job.stage === "ground") {
      const step = job.steps.next();
      if (step.done) job.stage = "contours";
      this.maxGroundInstall = Math.max(
        this.maxGroundInstall,
        performance.now() - groundStart,
      );
    } else if (job.stage === "contours") {
      drawContourLayers(
        this.scene,
        job.done.layers,
        job.region.prefix,
        job.resources,
      );
      job.stage = "shade";
    } else {
      const { objects, textures } = job.resources;
      const chunk: Chunk = {
        region: job.region,
        objects,
        textures,
        rims: this.shadows ? job.done.rims : new Int16Array(0),
        receivers: this.shadows ? job.done.receivers : undefined,
        cells: this.shadows ? job.done.cells : [],
        shade: [],
      };
      this.shadeChunk(chunk, job.key);
      this.chunks.set(job.key, chunk);
      this.dropPreview(job.key);
      if (job.done.groundPage)
        this.batchedTiles += job.done.groundPage.tiles.reduce(
          (sum, value) => sum + value,
          0,
        );
      this.count++;
      this.dirty = true;
      this.job = undefined;
      return;
    }
    this.shift(job);
  }
  /** Moves this slice's new objects from chunk-local to world coordinates. */
  private shift(job: Install) {
    const objects = job.resources.objects;
    for (let i = job.shifted; i < objects.length; i++) {
      const o = objects[i] as Phaser.GameObjects.Image;
      o.setTint?.(this.tint);
      o.x += job.region.x * 16;
      o.y += job.region.y * 16;
      // All ground pages share the lowest plane; logical row determines the
      // overlap of lifted tiles at adjacent chunk boundaries.
      o.depth += job.region.y * 16;
    }
    job.shifted = objects.length;
  }
  /** Releases a part-built chunk. Its objects are already in world space, so
   * they would otherwise stay on screen with nothing owning them. */
  private abort() {
    if (!this.job) return;
    const { objects, textures } = this.job.resources;
    for (const object of objects) object.destroy();
    for (const key of textures) releaseTexture(this.scene, key);
    this.job = undefined;
  }
  private priority(r: TerrainRegion) {
    const dx = Math.abs(r.x + SIZE / 2 - this.center.x),
      dy = Math.abs(r.y + SIZE / 2 - this.center.y);
    const distance = dx * dx + dy * dy;
    if (dx > this.reach.x + SIZE / 2 || dy > this.reach.y + SIZE / 2 + 4)
      return 100000 + distance;
    if (!this.playable && this.nearEntry(r))
      return this.entryKey === `${r.x / SIZE},${r.y / SIZE}` ? -2 : -1;
    return distance;
  }
  private nearEntry(r: TerrainRegion) {
    const entry = this.entry;
    if (!entry) return false;
    const half = (this.world.pack.setting?.playableMap?.size ?? Infinity) / 2;
    return r.x < half && r.x + SIZE > -half && r.y < half && r.y + SIZE > -half &&
      entry.x + ENTRY_RADIUS >= r.x && entry.x - ENTRY_RADIUS < r.x + SIZE &&
      entry.y + ENTRY_RADIUS >= r.y && entry.y - ENTRY_RADIUS < r.y + SIZE;
  }
  private metrics() {
    this.dirty = false;
    const canvas = this.scene.game.canvas;
    const visible = [...this.wanted].filter(
      ([, r]) => this.priority(r) < 100000,
    );
    const ready = visible.every(([id]) => this.chunks.has(id));
    const playable =
      ready ||
      (!this.loaded &&
        this.entryKey !== undefined && this.chunks.has(this.entryKey) &&
        visible.every(([id, r]) => this.chunks.has(id) || (!this.nearEntry(r) && this.previews.has(id))));
    canvas.dataset.terrainPlayable = String(this.hidden || playable);
    canvas.dataset.terrainReady = String(this.hidden || ready);
    canvas.dataset.terrainPending = String(
      this.hidden ? 0 : [...this.wanted.keys()].filter((id) => !this.chunks.has(id)).length,
    );
    canvas.dataset.terrainChunkCount = String(this.chunks.size);
    canvas.dataset.terrainPreviews = String(this.previews.size);
    canvas.dataset.terrainChunksBuilt = String(this.count);
    canvas.dataset.terrainWorkers = String(this.pool.length);
    canvas.dataset.terrainInstallMaxMs = this.maxInstall.toFixed(1);
    canvas.dataset.terrainGroundInstallMaxMs = this.maxGroundInstall.toFixed(1);
    canvas.dataset.terrainBatchedTiles = String(this.batchedTiles);
    if (playable && !this.playable) {
      this.playable = true;
      canvas.dataset.terrainPlayableMs = String(
        Math.round(performance.now() - this.started),
      );
    }
    if (ready && !this.loaded) {
      this.loaded = true;
      canvas.dataset.terrainLoadMs = String(
        Math.round(performance.now() - this.started),
      );
    }
  }
  /** A chunk's flat colours, drawn under everything until it is composed. */
  private showPreview(tagged: string, preview: TerrainPreview) {
    const [gen, key] = tagged.split(":");
    const region =
      Number(gen) === this.generation ? this.wanted.get(key) : undefined;
    if (!region || this.chunks.has(key) || this.previews.has(key)) return;
    const name = `${region.prefix}-preview`;
    if (this.scene.textures.exists(name)) this.scene.textures.remove(name);
    addPixelTexture(this.scene, name, SIZE, SIZE, preview.pixels);
    // One pixel per cell, blown up: nearest keeps the cell edges square.
    this.scene.textures.get(name).setFilter(1);
    this.previews.set(key, {
      water: preview.water,
      image: this.scene.add
        .image(region.x * 16, region.y * 16 - preview.tier * TERRAIN_RISE, name)
        .setOrigin(0)
        .setDisplaySize(SIZE * 16, SIZE * 16)
        .setTint(this.tint)
        .setDepth(PREVIEW_DEPTH)
        .setVisible(!this.hidden),
    });
    if (preview.water && !this.pool.length && this.styling.living && this.job?.key !== key)
      this.inlineWater.set(key, this.previewWater(key, region));
    if (this.entry && !this.playable) this.dirty = true;
  }
  private *previewWater(key: string, region: TerrainRegion) {
    const cells: TopographyCell[] = [];
    const sample = (x: number, y: number) => {
      const i = (y + PAD) * (SIZE + 2 * PAD) + x + PAD;
      return cells[i] ??= this.world.topography!(region.x + x, region.y + y);
    };
    const mask = yield* rasterLivingWaterSteps(sample, SIZE, SIZE, region, this.styling.polish, [], undefined, 4);
    const resources = renderResources();
    this.previews.get(key)!.surface = resources;
    const patch = addLivingWater(this.scene, sample, SIZE, SIZE, region, resources, mask);
    if (patch) {
      patch.x += region.x * 16;
      patch.y += region.y * 16;
      patch.depth += region.y * 16;
      patch.setTint(this.tint);
    }
  }
  private dropWater(key: string) {
    this.inlineWater.delete(key);
    const preview = this.previews.get(key);
    if (!preview?.surface) return;
    for (const object of preview.surface.objects) object.destroy();
    for (const texture of preview.surface.textures) releaseTexture(this.scene, texture);
    preview.surface = undefined;
  }
  private dropPreview(key: string) {
    const preview = this.previews.get(key);
    if (!preview) return;
    const { image } = preview;
    this.dropWater(key);
    const texture = image.texture.key;
    image.destroy();
    releaseTexture(this.scene, texture);
    this.previews.delete(key);
  }
  private release(chunk: Chunk) {
    timed("chunk release", () => {
      this.unshade(chunk);
      for (const object of chunk.objects) object.destroy();
      for (const key of chunk.textures) releaseTexture(this.scene, key);
    });
  }
  private unshade(chunk: Chunk) {
    for (const image of chunk.shade) {
      const key = image.texture.key;
      image.destroy();
      releaseTexture(this.scene, key);
    }
    chunk.shade = [];
  }
  /** Bank shadows follow the sun like every other cast shadow. Only the
   * small shadow textures are rebuilt; ground and contour pages are kept. */
  private shadeChunk(chunk: Chunk, id: string) {
    this.unshade(chunk);
    if (!perf.bankShadows || !this.shadows) return;
    const layers = rasterBankShadows(
      chunk.rims,
      chunk.cells,
      this.sun.cast,
      this.sun.opacity,
      chunk.receivers,
      chunk.region,
    );
    if (!layers) return;
    for (const layer of layers) {
      const key = `${chunk.region.prefix}-shade-${id}-${this.sun.id}-${layer.row}`;
      addPixelTexture(this.scene, key, layer.width, layer.height, layer.pixels);
      // Just above that row's ground strip (-7), below anything walking.
      chunk.shade.push(
        this.scene.add
          .image(
            chunk.region.x * 16 + layer.x,
            chunk.region.y * 16 + layer.y,
            key,
          )
          .setOrigin(0)
          .setTint(this.tint)
          .setDepth((chunk.region.y + layer.row) * 16 - 6.5),
      );
    }
  }
  /** Rebuild every chunk's bank shadows, after the diagnostic toggle flips. */
  reshade() {
    for (const [id, chunk] of this.chunks) this.shadeChunk(chunk, id);
  }
  setSun(sun: SunPhase) {
    if (sun.id === this.sun.id && sun.opacity === this.sun.opacity) return;
    this.sun = sun;
    for (const [id, chunk] of this.chunks) this.shadeChunk(chunk, id);
  }
  /** The hour's light, as the sprites standing on this ground are tinted. */
  setTint(tint: number) {
    if (tint === this.tint) return;
    this.tint = tint;
    const all = [...this.chunks.values()].flatMap((c) => [...c.objects, ...c.shade]);
    for (const o of all)
      (o as Partial<Phaser.GameObjects.Image>).setTint?.(tint);
    for (const { image } of this.previews.values()) image.setTint(tint);
  }
  /** Snow fell or thawed: re-raster under the new cover. */
  setSnow(cover: number) {
    if (cover === this.styling.snow) return;
    this.styling = { ...this.styling, snow: cover };
    this.restyle(this.styling.style);
  }
  setFrost(frost: number) {
    if (frost === this.styling.frost) return;
    this.styling = { ...this.styling, frost };
    this.restyle(this.styling.style);
  }
  /** The season moved the fields and water on, or the tide turned: draw every
   * chunk again. The first call only tells the workers, before anything is
   * drawn wrong. */
  setSeason(season: string, tide = 0) {
    if (season === this.styling.season && tide === this.styling.tide) return;
    const first = this.styling.season === undefined;
    this.styling = { ...this.styling, season, tide };
    if (!first) return this.restyle(this.styling.style);
    if (!this.pool.length) this.world.setSeason?.(season, tide);
    for (const r of this.pool) r.worker.postMessage(this.styling);
  }
  /** Drop every rasterised chunk and ask for them again under a new style.
   * Cheaper and far less disruptive than tearing down the whole scene. */
  restyle(style: GroundStyle | null) {
    this.generation++;
    this.styling = { ...this.styling, style };
    if (!this.pool.length) this.applyInlineStyle();
    for (const r of this.pool) {
      r.worker.postMessage(this.styling);
      // The old-style raster still in flight is dropped on arrival, so the
      // chunk has to look free again or nothing would re-request it.
      r.busy = undefined;
    }
    this.abort();
    this.rasterJob = undefined;
    this.inlinePreviews.clear();
    for (const chunk of this.chunks.values()) this.release(chunk);
    this.chunks.clear();
    for (const key of [...this.previews.keys()]) this.dropPreview(key);
    this.completed = [];
    // Keep `wanted`: WorldScene only calls setView when the camera moves, so
    // clearing it would leave a still preview with nothing to re-request.
    this.queue = [...this.wanted].sort(
      ([, a], [, b]) => this.priority(a) - this.priority(b),
    );
    this.dirty = true;
  }
  /** Re-plan the view after the lab changes how far terrain may stream. */
  replan() {
    this.reach = { x: -1, y: -1 };
    this.setView(this.center.x, this.center.y, this.asked.x, this.asked.y);
  }
  /** Indoors the ground belongs to the interior, but the street outside is
   * still rasterised. Hiding rather than disposing is what keeps stepping back
   * out from re-streaming a settlement a quadrant at a time. */
  setHidden(hidden: boolean) {
    if (this.hidden === hidden) return;
    this.hidden = hidden;
    this.metrics();
    for (const chunk of this.chunks.values()) {
      for (const object of chunk.objects)
        (object as Partial<Phaser.GameObjects.Image>).setVisible?.(!hidden);
      for (const shade of chunk.shade) shade.setVisible(!hidden);
    }
    for (const { image, surface } of this.previews.values()) {
      image.setVisible(!hidden);
      for (const patch of surface?.objects ?? []) (patch as Phaser.GameObjects.Image).setVisible(!hidden);
    }
    // The chunk part-way through installing is not in `chunks` yet, and its
    // ground and tufts were showing round the room.
    for (const object of this.job?.resources.objects ?? [])
      (object as Partial<Phaser.GameObjects.Image>).setVisible?.(!hidden);
  }
  /** Chunks loaded, for tests and diagnostics. */
  get size() {
    return this.chunks.size;
  }
  dispose() {
    live.delete(this);
    this.abort();
    this.rasterJob = undefined;
    this.inlinePreviews.clear();
    this.stopWorkers();
    for (const key of [...this.previews.keys()]) this.dropPreview(key);
    this.completed = [];
    for (const chunk of this.chunks.values()) this.release(chunk);
    this.chunks.clear();
  }
}

const live = new Set<TerrainStream>();
let reachLimit = 0;

/** Lab-only: cap how far terrain streams from the camera, in cells. 0 lifts it. */
export function setTerrainReach(cells: number) {
  if (reachLimit === cells) return;
  reachLimit = cells;
  for (const stream of live) {
    stream.replan();
    stream.restyle(groundStyle() ?? null);
  }
}

/** Diagnostics: re-apply bank shadows to loaded chunks on every live stream. */
export function reshadeTerrain() {
  for (const stream of live) stream.reshade();
}

/** Lab-facing entry point: restyle every terrain surface in one call, on both
 * the main thread and the worker that rasterises chunks off it. */
export function restyleTerrain(style: GroundStyle | null) {
  setGroundStyle(style ?? undefined);
  for (const stream of live) stream.restyle(style);
}
