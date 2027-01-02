import { characterShadow } from "./shadow";
import { watchCount } from "../../runtime/vitals";
import { lightingPreset, type LightingId } from "../lighting";
import Phaser from "phaser";
import { statsOf } from "../../core/stats";
import { restingExpressionOf, sidelongOf, type RestingExpression } from "../../core/persona";
import type { Actor, Stats } from "../../core/types";
import {
  actorAppearance,
  type AppearancePalette,
  type CharacterAppearance,
  type HurtLook,
} from "../../core/character";
import { drawCharacterG } from "./doll/draw";
import { dollStyle } from "./doll/hybrid";
type Ill = CharacterAppearance["ill"];
import { setSpriteLight, spriteLightFor } from "./v2/pixels";
import { iconCarriedArt, loadCarriedArt, type CarriedArt } from "./props";
import {
  drawGarmentIcon,
  garmentIconFor,
  itemIconFor,
  GARMENT_ICON,
} from "../garment-icons";
import { parseCloth } from "../../content/characters/wardrobe/cloth";
import type { CharacterPose } from "./poses";
import { frameCount } from "./poses";
import { smallMemoryDevice } from "../../runtime/device";
import { timed } from "../perf-switches";
import { addPixelTexture, releaseCanvas, releaseTexture } from "../resources";
import type { CharacterFrameRequest, CharacterFrameResponse } from "./worker";

/** What a figure is doing, for a view that models people instead of drawing their frames. */
export type PosedFigure = {
  appearance: CharacterAppearance;
  pose: CharacterPose;
  seatedPlaying?: "sit" | "sit-seat";
  frame: number;
  /** Eight-way, clockwise from north. */
  facing: number;
  prop?: string;
  aboard?: "boat" | "lighter" | "merchant" | "ferry";
  age?: number;
  mood: RestingExpression;
};

/** Scene-owned frames, retained for backtracking and bounded by texture count. */
export class WorldCharacters {
  readonly posed = new Map<string, PosedFigure>();
  /** Another view is on screen: poses are recorded and no frame is rasterised. */
  offstage = false;
  private props = new Map<string, CarriedArt>();
  private cache = new Map<
    string,
    {
      key: string;
      used: number;
      canvas?: HTMLCanvasElement;
      shadows: Map<LightingId, string>;
    }
  >();
  private frameSignatures = new Map<string, string>();
  private lastFrames = new Map<string, string>();
  private wanted = new Map<string, string>();
  private pending = new Map<string, {
    request: Omit<CharacterFrameRequest, "prop">;
    prop?: CarriedArt;
    used: number;
    ahead: boolean;
    player: boolean;
  }>();
  private playerFrames = new Set<string>();
  private propPixels = new WeakMap<CarriedArt, Uint8ClampedArray>();
  private pool: { worker: Worker; busy?: string }[] = [];
  private workersStarted = false;
  private limit = smallMemoryDevice() ? 80 : 384;
  private serial = 0;
  private scratch?: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D };
  /** Interned appearance descriptions: the per-frame cache key must stay short. */
  private appearanceTokens = new Map<string, number>();
  private appearances = new Map<
    string,
    {
      sprite: string;
      age?: number;
      stats?: Stats;
      palette?: AppearancePalette;
      source?: CharacterAppearance;
      hurt?: HurtLook;
      ill?: Ill;
      appearance: CharacterAppearance;
      signature: string;
      expression: RestingExpression;
      sidelong: boolean;
      used: number;
    }
  >();
  /** Set by the scene from the running world; an actor spawned without an
   * appearance is drawn from this rather than the unrestricted palette. */
  palette?: AppearancePalette;
  /** The hour the figures are lit for. Frames are cached per phase, so this is
   * six rasters of a pose in the worst case, not one per minute. */
  light: LightingId = "midday";
  private disposed = false;
  private lastPrune = 0;
  private shadows: boolean;
  constructor(private scene: Phaser.Scene, private seed = "") {
    this.shadows =
      (scene as Phaser.Scene & { options?: { shadows?: boolean } }).options?.shadows !== false;
    watchCount("actorFrames", () => this.cache.size);
    watchCount("actorFrameQueue", () => this.pending.size);
    void loadCarriedArt()
      .then((p) => {
        if (!this.disposed) this.props = p;
      })
      .catch(console.error);
  }
  /** `icon:<item id>` is drawn from the icon art the first time it is asked
   * for, then cached beside the prop art. */
  carried(prop: string | undefined): CarriedArt | undefined {
    if (!prop) return undefined;
    // `sprite@style` is the same art borne another way: on the head or back.
    const [key, style] = prop.split("@");
    if (style) {
      let art = this.props.get(prop);
      if (art) return art;
      const plain = this.carried(key);
      if (!plain) return undefined;
      art =
        style === "head" || style === "back"
          ? { ...plain, sprite: prop, kind: style }
          : plain;
      this.props.set(prop, art);
      return art;
    }
    const known = this.props.get(prop);
    if (known || !prop.startsWith("icon:")) return known;
    const id = prop.slice(5);
    const parsed = parseCloth(id);
    const base = parsed?.base ?? id;
    const icon = garmentIconFor(base) ?? itemIconFor(base);
    if (!icon) return undefined;
    const art = iconCarriedArt(
      prop,
      (ctx) => drawGarmentIcon(ctx, icon, 0, 0, parsed?.cloth),
      GARMENT_ICON,
    );
    if (art) this.props.set(prop, art);
    return art;
  }
  private token(description: string) {
    let id = this.appearanceTokens.get(description);
    if (id === undefined)
      this.appearanceTokens.set(description, (id = this.appearanceTokens.size));
    return String(id);
  }
  private startWorkers() {
    if (this.workersStarted) return;
    this.workersStarted = true;
    if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined")
      return;
    try {
      const count = smallMemoryDevice() ? 1 : Math.min(2, Math.max(1, (navigator.hardwareConcurrency ?? 4) - 1));
      for (let i = 0; i < count; i++) {
        const slot: { worker: Worker; busy?: string } = {
          worker: new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
        };
        this.pool.push(slot);
        slot.worker.onmessage = (event: MessageEvent<CharacterFrameResponse>) => {
          if (this.disposed) return;
          const { signature, pixels, error } = event.data;
          if (error || !pixels) {
            this.stopWorkers();
            return;
          }
          const pending = this.pending.get(signature);
          this.pending.delete(signature);
          slot.busy = undefined;
          if (pending && !this.cache.has(signature) && this.scene.time.now - pending.used < 2000) {
            timed("character install", () => {
              if (!this.shadows) {
                this.installPixels(signature, new Uint8ClampedArray(pixels));
              } else {
                const canvas = document.createElement("canvas");
                canvas.width = canvas.height = 80;
                canvas.getContext("2d", { willReadFrequently: true })!.putImageData(
                  new ImageData(new Uint8ClampedArray(pixels), 80, 80), 0, 0,
                );
                this.install(signature, canvas);
              }
              const token = signature.split(":")[0];
              for (const [id, wanted] of this.wanted)
                if (wanted.startsWith(`${token}:`) && !this.lastFrames.get(id)?.startsWith(`${token}:`))
                  this.lastFrames.set(id, signature);
            });
          }
          this.pump();
        };
        slot.worker.onerror = () => this.stopWorkers();
        slot.worker.onmessageerror = () => this.stopWorkers();
      }
    } catch {
      this.stopWorkers();
    }
  }
  private stopWorkers() {
    for (const slot of this.pool) slot.worker.terminate();
    this.pool = [];
    this.pending.clear();
  }
  private pump() {
    const wanted = new Set(this.wanted.values());
    const player = this.wanted.get("player");
    const busy = new Set(this.pool.map((slot) => slot.busy));
    for (const [signature, job] of this.pending)
      if (!busy.has(signature) && this.scene.time.now - job.used >= 2000)
        this.pending.delete(signature);
    for (const slot of this.pool) {
      if (slot.busy) continue;
      let selected: string | undefined;
      let best = -1;
      for (const [signature, job] of this.pending) {
        if (busy.has(signature)) continue;
        const priority = signature === player ? 3 : wanted.has(signature) ? 2 : job.player && this.playerFrames.has(signature) ? 1.5 : job.ahead ? 1 : 0;
        if (priority > best) [selected, best] = [signature, priority];
      }
      if (!selected) continue;
      const job = this.pending.get(selected)!;
      let prop: CharacterFrameRequest["prop"];
      if (job.prop) {
        let pixels = this.propPixels.get(job.prop);
        if (!pixels) {
          pixels = job.prop.image.getContext("2d")!.getImageData(0, 0, job.prop.width, job.prop.height).data;
          this.propPixels.set(job.prop, pixels);
        }
        const { image: _image, ...art } = job.prop;
        prop = { ...art, pixels };
      }
      slot.busy = selected;
      busy.add(selected);
      try {
        slot.worker.postMessage({ ...job.request, prop });
      } catch {
        this.stopWorkers();
        return;
      }
    }
  }
  private install(signature: string, canvas: HTMLCanvasElement) {
    const key = `character-${this.scene.sys.settings.key}-${++this.serial}`;
    this.scene.textures.addCanvas(key, canvas)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    const entry = { key, used: this.scene.time.now, canvas, shadows: new Map<LightingId, string>() };
    this.cache.set(signature, entry);
    this.frameSignatures.set(key, signature);
    if (this.cache.size > this.limit) this.prune();
    return entry;
  }
  /** Upload pixels straight to WebGL with no HTMLCanvasElement or Phaser CanvasTexture copy. */
  private installPixels(signature: string, pixels: Uint8ClampedArray) {
    const key = `character-${this.scene.sys.settings.key}-${++this.serial}`;
    addPixelTexture(this.scene, key, 80, 80, pixels);
    this.scene.textures.get(key)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    const entry = { key, used: this.scene.time.now, shadows: new Map<LightingId, string>() };
    this.cache.set(signature, entry);
    this.frameSignatures.set(key, signature);
    if (this.cache.size > this.limit) this.prune();
    return entry;
  }
  private touch(signature: string) {
    const entry = this.cache.get(signature);
    if (entry && entry.used !== this.scene.time.now) {
      entry.used = this.scene.time.now;
      // Keep eviction order in the map rather than sorting every time a frame arrives.
      this.cache.delete(signature);
      this.cache.set(signature, entry);
    }
    return entry;
  }
  frame(
    actor: Pick<
      Actor,
      "id" | "sprite" | "appearance" | "age" | "direction" | "facing" | "stats"
    > & { hurt?: HurtLook; ill?: Ill },
    pose: CharacterPose,
    frame: number,
    prop?: string,
    turn = 0,
    condition = 0,
    /** A passing expression over the resting one. */
    mood?: RestingExpression,
    lookToward?: number,
  ) {
    let resolved = this.appearances.get(actor.id);
    if (
      !resolved ||
      resolved.palette !== this.palette ||
      resolved.sprite !== actor.sprite ||
      resolved.age !== actor.age ||
      resolved.stats !== actor.stats ||
      resolved.source !== actor.appearance ||
      resolved.hurt !== actor.hurt ||
      resolved.ill !== actor.ill
    ) {
      const plain = actorAppearance(actor, this.palette);
      const appearance = actor.hurt || actor.ill ? { ...plain, hurt: actor.hurt, ill: actor.ill } : plain;
      const stats = statsOf(this.seed, actor);
      const expression = restingExpressionOf(stats), sidelong = sidelongOf(stats);
      resolved = {
        sprite: actor.sprite,
        age: actor.age,
        stats: actor.stats,
        palette: this.palette,
        source: actor.appearance,
        hurt: actor.hurt,
        ill: actor.ill,
        appearance,
        expression,
        sidelong,
        signature: this.token(`${JSON.stringify(appearance)}:${expression}:${sidelong}`),
        used: 0,
      };
      this.appearances.set(actor.id, resolved);
    }
    resolved.used = this.scene.time.now;
    if (this.offstage) {
      this.posed.set(actor.id, {
        appearance: resolved.appearance, pose, frame, prop, age: actor.age,
        facing: actor.facing ?? actor.direction * 2, mood: mood ?? resolved.expression,
      });
      return "__DEFAULT";
    }
    const a = resolved.appearance,
      art = this.carried(prop);
    const expression = mood ?? resolved.expression;
    const gaze = lookToward ?? (resolved.sidelong && (actor.facing ?? actor.direction * 2) === 4 ? -1 : 0);
    const signatureFor = (pose: CharacterPose, frame: number) => `${resolved.signature}:${gaze}:${mood ?? ""}:${actor.facing === undefined ? actor.direction : `f${actor.facing}`}:${pose}:${frame}:${art?.sprite ?? ""}:${this.light}:${turn}:${condition}:${dollStyle}`;
    const signature = signatureFor(pose, frame);
    const cached = this.touch(signature);
    if (cached && this.wanted.get(actor.id) === signature) {
      this.lastFrames.set(actor.id, signature);
      return cached.key;
    }
    this.wanted.set(actor.id, signature);
    this.startWorkers();
    if (this.pool.length) {
      const preset = lightingPreset(this.light);
      const request: CharacterFrameRequest = {
        signature, appearance: a,
        direction: actor.direction, facing: actor.facing, expression, gaze, pose, frame, turn, condition, style: dollStyle,
        light: {
          ...spriteLightFor(preset.cast, this.light === "night"),
          warm: `#${preset.tint}`,
          cool: preset.ambientAlpha ? `#${preset.ambient}` : "#241c38",
        },
      };
      const frames: { pose: CharacterPose; frame: number }[] = [{ pose, frame }];
      if (!turn) {
        frames.push({ pose, frame: (frame + 1) % frameCount(pose) });
        // Prepare the player's whole stride while idle; NPCs need only the next frame.
        if (lookToward === undefined && actor.id === "player" && ["breathe", "idle", "walk", "run", "setoff", "halt", "wade", "swim", "tread"].includes(pose))
          for (const gait of (pose === "wade" ? ["wade"] : pose === "swim" || pose === "tread" ? ["swim", "tread"] : ["breathe", "idle", "walk", "run", "setoff", "halt"]) as CharacterPose[])
            for (let next = 0; next < frameCount(gait); next++) frames.push({ pose: gait, frame: next });
      }
      for (const next of frames) {
        const key = signatureFor(next.pose, next.frame);
        const ahead = key !== signature;
        if (actor.id === "player" && !turn) {
          this.playerFrames.delete(key);
          this.playerFrames.add(key);
          const cap = smallMemoryDevice() ? 32 : 48;
          if (this.playerFrames.size > cap) this.playerFrames.delete(this.playerFrames.values().next().value!);
        }
        if (this.cache.has(key)) continue;
        if (actor.id === "player" && !ahead) continue;
        const pending = this.pending.get(key);
        if (pending) {
          pending.used = this.scene.time.now;
          if (!ahead) pending.ahead = false;
        } else if (this.pending.size < 128)
          this.pending.set(key, { request: { ...request, ...next, signature: key }, prop: art, used: this.scene.time.now, ahead, player: actor.id === "player" });
      }
      this.pump();
      if (!cached && actor.id !== "player") {
        const previous = this.lastFrames.get(actor.id);
        return previous?.startsWith(`${resolved.signature}:`) ? this.touch(previous)?.key : undefined;
      }
    }
    // An uncached player pose must show immediately while its next frames warm.
    let entry = cached;
    if (!entry) {
      let c: HTMLCanvasElement;
      let ctx: CanvasRenderingContext2D;
      if (!this.shadows) {
        if (!this.scratch) {
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = 80;
          this.scratch = { canvas, ctx: canvas.getContext("2d", { willReadFrequently: true })! };
        }
        c = this.scratch.canvas;
        ctx = this.scratch.ctx;
        ctx.clearRect(0, 0, 80, 80);
      } else {
        c = document.createElement("canvas");
        c.width = 80;
        c.height = 80;
        // Shadows and Phaser's CanvasTexture read these pixels immediately.
        // Keep the tiny source on the CPU to avoid synchronous GPU readbacks.
        ctx = c.getContext("2d", { willReadFrequently: true })!;
      }
      const preset = lightingPreset(this.light);
      setSpriteLight({
        ...spriteLightFor(preset.cast, this.light === "night"),
        warm: `#${preset.tint}`,
        cool: preset.ambientAlpha ? `#${preset.ambient}` : "#241c38",
      });
      drawCharacterG(
        ctx,
        a,
        actor.direction,
        pose,
        frame,
        art,
        actor.facing,
        expression,
        turn,
        condition,
        gaze,
      );
      setSpriteLight(undefined);
      entry = !this.shadows
        ? this.installPixels(signature, ctx.getImageData(0, 0, 80, 80).data)
        : this.install(signature, c);
    }
    this.lastFrames.set(actor.id, signature);
    return entry.key;
  }
  shadow(key: string, phase: LightingId) {
    const entry = this.cache.get(this.frameSignatures.get(key)!);
    if (!entry) return key;
    let texture = entry.shadows.get(phase);
    if (!texture && entry.canvas) {
      texture = `${key}-shadow-${phase}`;
      this.scene.textures
        .addCanvas(texture, characterShadow(entry.canvas, phase, 78))
        ?.setFilter(Phaser.Textures.FilterMode.NEAREST);
      entry.shadows.set(phase, texture);
    }
    return texture!;
  }
  prune() {
    if (this.cache.size <= this.limit && this.scene.time.now - this.lastPrune < 1000) return;
    this.lastPrune = this.scene.time.now;
    for (const [id, appearance] of this.appearances)
      if (this.scene.time.now - appearance.used > 3000) {
        this.appearances.delete(id);
        this.lastFrames.delete(id);
        this.wanted.delete(id);
      }
    const pinned = new Set([...this.lastFrames.values(), ...this.playerFrames]);
    for (const [signature, entry] of this.cache) {
      if (this.cache.size <= this.limit && this.scene.time.now - entry.used <= 60000) break;
      if (pinned.has(signature)) continue;
      releaseTexture(this.scene, entry.key);
      for (const key of entry.shadows.values()) releaseTexture(this.scene, key);
      this.cache.delete(signature);
      this.frameSignatures.delete(entry.key);
    }
  }
  destroy() {
    this.disposed = true;
    this.stopWorkers();
    releaseCanvas(this.scratch?.canvas);
    this.scratch = undefined;
    for (const entry of this.cache.values()) {
      releaseTexture(this.scene, entry.key);
      for (const key of entry.shadows.values()) releaseTexture(this.scene, key);
    }
    this.cache.clear();
    this.frameSignatures.clear();
    this.lastFrames.clear();
    this.wanted.clear();
    this.playerFrames.clear();
    this.appearances.clear();
    this.appearanceTokens.clear();
  }
}
