import type Phaser from "phaser";
import type { LightingId } from "./lighting";
import { gustAt, windVector, wind } from "./wind";

export type CritterKind =
  | "bird"
  | "butterfly"
  | "firefly"
  | "midge"
  | "gull"
  | "hawk"
  | "dragonfly"
  | "fluff";
type Spec = {
  /** How many are in the air per million world pixels of view. */
  density: number;
  depth: number;
  colors: string[];
  additive?: boolean;
  /** Colour for the "o" pixels, such as a gull's dark wingtips. */
  ink?: string;
};

const specs: Record<CritterKind, Spec> = {
  bird: { density: 20, depth: 18700, colors: ["#2b3242", "#39414f"] },
  butterfly: {
    density: 22,
    depth: 18450,
    // Brimstone, cabbage white, small tortoiseshell, common blue.
    colors: ["#f4da54", "#f8f4e6", "#e4863c", "#8eb6ec"],
    ink: "#30261e",
  },
  firefly: {
    density: 78,
    // Above the night wash: a firefly the darkness dims is not a firefly.
    depth: 19100,
    colors: ["#ffeda6", "#dcf4a2"],
    ink: "#fffce0",
    additive: true,
  },
  midge: { density: 110, depth: 18450, colors: ["#3b3d33", "#4a4c40"] },
  gull: { density: 10, depth: 18700, colors: ["#f4f3ee", "#e2e5e8"], ink: "#4d535b" },
  hawk: { density: 0, depth: 18750, colors: ["#4b3a2b"] },
  dragonfly: { density: 40, depth: 18450, colors: ["#3c8fc4", "#3a9f78", "#b9533a"], ink: "#dcecf0" },
  fluff: { density: 45, depth: 18450, colors: ["#f6f3e8", "#ebe5d2"] },
};

// Two frames each: wings up and wings down, or a bright and a dim mote.
const shapes: Record<CritterKind, string[][]> = {
  bird: [
    ["X...X", ".X.X.", "..X..", ".....", "....."],
    [".....", "XX.XX", "..X..", ".....", "....."],
  ],
  butterfly: [
    ["X...X", "XXoXX", ".XoX.", ".....", "....."],
    [".X.X.", ".XoX.", "..o..", ".....", "....."],
  ],
  firefly: [
    ["..X..", ".XoX.", "XoooX", ".XoX.", "..X.."],
    [".....", "..X..", ".XoX.", "..X..", "....."],
  ],
  midge: [
    ["X....", ".....", ".....", ".....", "....."],
    [".X...", ".....", ".....", ".....", "....."],
  ],
  gull: [
    ["o.....o", ".XX.XX.", "...X..."],
    [".......", "oXXXXXo", "...X..."],
  ],
  hawk: [
    ["XXXXXXX", ".XXXXX.", "...X...", "..XXX.."],
    ["XXXXXXX", ".XXXXX.", "...X...", "..XXX.."],
  ],
  dragonfly: [
    ["oo.X.oo", "..oXo..", "oo.X.oo", "...X...", "...X..."],
    [".o.X.o.", "..oXo..", ".o.X.o.", "...X...", "...X..."],
  ],
  fluff: [
    [".X...", "X.X..", ".X...", ".....", "....."],
    [".X...", "XXX..", ".X...", ".....", "....."],
  ],
};
const SKEIN = 5;
/** Seconds between skeins. */
const SKEIN_EVERY = 55;
const soaring = (kind: CritterKind) => kind === "bird" || kind === "gull" || kind === "hawk";
const W = 7,
  H = 7;

function ensureAtlas(scene: Phaser.Scene, kind: CritterKind) {
  const key = `critter-${kind}`;
  if (scene.textures.exists(key)) return key;
  const spec = specs[kind];
  const canvas = scene.textures.createCanvas(key, 2 * W, spec.colors.length * H)!;
  const ctx = canvas.getContext();
  ctx.clearRect(0, 0, 2 * W, spec.colors.length * H);
  spec.colors.forEach((color, row) => {
    ctx.fillStyle = color;
    shapes[kind].forEach((shape, frame) => {
      shape.forEach((line, y) =>
        [...line].forEach((pixel, x) => {
          if (pixel === "o" && spec.ink) ctx.fillStyle = spec.ink;
          if (pixel === "X" || pixel === "o") ctx.fillRect(frame * W + x, row * H + y, 1, 1);
          ctx.fillStyle = color;
        }),
      );
      canvas.add(`${row}-${frame}`, 0, frame * W, row * H, W, H);
    });
  });
  canvas.refresh();
  return key;
}

const BIRD_SHADOW = "critter-bird-shadow";
/** Height a bird flies above the ground it shadows. */
const ALTITUDE = 34;
function ensureBirdShadow(scene: Phaser.Scene) {
  if (scene.textures.exists(BIRD_SHADOW)) return;
  const canvas = scene.textures.createCanvas(BIRD_SHADOW, 4, 2)!;
  const ctx = canvas.getContext();
  ctx.clearRect(0, 0, 4, 2);
  ctx.fillStyle = "#1d2230";
  ctx.fillRect(1, 0, 2, 1);
  ctx.fillRect(0, 1, 4, 1);
  canvas.refresh();
}

/** What is alive and visible here. Each answer is a whole scene's worth of
 * small movement, so only one kind is ever in the air at a time. */
export function critterFor(
  season: string,
  ecology: string,
  climate: string,
  light: LightingId,
  condition: string,
  tempC: number,
  wetness: number,
): CritterKind | undefined {
  const night = light === "night";
  const dusk = light === "dusk";
  const wet = condition === "rain" || condition === "snow" || condition === "dust";
  if (climate === "tundra" && season !== "summer") return undefined;
  // Nothing much flies in heavy rain or freezing cold.
  if (wet || tempC < 3) return undefined;
  if (night)
    return tempC > 13 &&
      ["temperate", "mediterranean", "tropical", "monsoon"].includes(climate) &&
      season !== "winter"
      ? "firefly"
      : undefined;
  if (dusk && (wetness > 0.15 || ecology === "wetland") && tempC > 10)
    return "midge";
  if (
    (season === "spring" || season === "summer") &&
    tempC >= 10 &&
    condition !== "overcast" &&
    !["desert", "tundra"].includes(ecology)
  )
    return "butterfly";
  return light === "early-morning" || light === "morning" || light === "afternoon" || dusk
    ? "bird"
    : undefined;
}

/** A second, sparser layer tied to the ground it flies over: gulls off the
 * coast, dragonflies over fresh water, a hawk over open country, thistledown
 * in the autumn wind. `chance` varies by day and hour, so many hours have
 * none of it. */
export function accentFor(
  season: string,
  ecology: string,
  light: LightingId,
  condition: string,
  tempC: number,
  water: string,
  chance: number,
): CritterKind | undefined {
  const odds = 0.55;
  if (chance >= odds || light === "night") return undefined;
  if (condition === "rain" || condition === "snow" || condition === "mist" || condition === "dust") return undefined;
  const clear = condition !== "overcast";
  const day = light !== "dusk" && light !== "early-morning";
  const coast = water.startsWith("coast");
  const options: CritterKind[] = [];
  if (coast && tempC > -5) options.push("gull", "gull");
  if (
    (ecology === "wetland" || (water !== "none" && !coast)) &&
    (season === "summer" || season === "spring") &&
    tempC > 17 &&
    clear &&
    day
  )
    options.push("dragonfly");
  if (
    ["grassland", "savanna", "dry-scrub", "desert", "tundra"].includes(ecology) &&
    (ecology !== "tundra" || season === "summer") &&
    clear &&
    day
  )
    options.push("hawk");
  if (
    (season === "autumn" || (season === "summer" && tempC > 22)) &&
    ["grassland", "savanna", "dry-scrub", "temperate-woodland"].includes(ecology) &&
    wind().strength > 0.25
  )
    options.push("fluff");
  return options[Math.floor((chance / odds) * options.length)];
}

type Critter = {
  x: number;
  y: number;
  phase: number;
  row: number;
  /** Swarm or flock anchor, as an offset from the leader. */
  ox: number;
  oy: number;
  lead: number;
  /** How far it is faded in over ground that suits it. */
  shown: number;
};

/** Small ambient life: a skein of birds at first light, butterflies over the
 * meadow, midges above damp ground at dusk, fireflies on a warm night. One
 * pooled sprite per creature, recycled around the camera like the drift. */
export class AmbientLife {
  private layer?: Phaser.GameObjects.Container;
  private sprites: Phaser.GameObjects.Image[] = [];
  private critters: Critter[] = [];
  private shadows: Phaser.GameObjects.Image[] = [];
  private kind?: CritterKind;
  private area = 0;
  private seed = 0;

  /** `suits`, when given, says whether a creature of this kind belongs over
   * the ground at a world point; elsewhere it fades out. */
  constructor(
    private scene: Phaser.Scene,
    private suits?: (kind: CritterKind, x: number, y: number) => boolean,
    private stat = "critters",
  ) {}

  set(kind: CritterKind | undefined, seed: number) {
    if (!kind) return this.clear();
    if (kind === this.kind) return;
    this.clear();
    this.kind = kind;
    this.seed = seed;
    this.fill();
  }

  private fill() {
    const kind = this.kind!;
    const spec = specs[kind];
    const view = this.scene.cameras.main.worldView;
    this.area = Math.max(3e5, view.width * view.height);
    const count =
      kind === "hawk"
        ? 1
        : kind === "bird"
          ? SKEIN
          : Math.min(220, Math.round((spec.density * this.area) / 1e6));
    const key = ensureAtlas(this.scene, kind);
    this.layer = this.scene.add.container(0, 0).setDepth(spec.depth);
    const rnd = (n: number) => {
      const v = Math.sin(this.seed * 45.11 + n * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    const group = kind === "bird" ? SKEIN : kind === "midge" ? 9 : 1;
    for (let i = 0; i < count; i++) {
      const lead = Math.floor(i / group);
      // Leader at the point, the rest back along alternate arms of the V.
      const rank = Math.ceil(i / 2);
      this.critters.push({
        x: view.x + rnd(lead) * (view.width || 1200),
        y: view.y + rnd(lead + 0.5) * (view.height || 900),
        phase: rnd(i + 2.5) * 6.28,
        row: Math.floor(rnd(i + 3.5) * spec.colors.length),
        ox: kind === "bird" ? rank * 8 : (rnd(i + 4.5) - 0.5) * 26,
        oy: kind === "bird" ? rank * 5 * (i % 2 ? 1 : -1) : (rnd(i + 5.5) - 0.5) * 22,
        lead,
        shown: 0,
      });
      const image = this.scene.add
        .image(0, 0, key, `${this.critters[i].row}-0`)
        .setOrigin(0);
      if (spec.additive) image.setBlendMode("ADD");
      this.layer.add(image);
      this.sprites.push(image);
      // A silhouette at ground level is a beetle; the shadow underneath is
      // what makes it a bird in the air.
      if (soaring(kind)) {
        ensureBirdShadow(this.scene);
        const shadow = this.scene.add
          .image(0, 0, BIRD_SHADOW)
          .setOrigin(0)
          .setAlpha(0.3)
          .setDepth(spec.depth - 1);
        this.layer.add(shadow);
        this.shadows.push(shadow);
      }
    }
    this.scene.game.canvas.dataset[this.stat] = `${kind}:${count}`;
  }

  clear() {
    this.layer?.destroy(true);
    this.layer = undefined;
    this.sprites = [];
    this.shadows = [];
    this.critters = [];
    this.kind = undefined;
    this.area = 0;
    if (this.scene.game?.canvas) this.scene.game.canvas.dataset[this.stat] = "none";
  }

  update(time: number, frozen = false) {
    if (!this.layer || !this.kind) return;
    const view = this.scene.cameras.main.worldView;
    if (!view.width) return;
    if (
      this.area &&
      Math.abs(view.width * view.height - this.area) > this.area * 0.4
    ) {
      const kind = this.kind;
      this.layer.destroy(true);
      this.sprites = [];
      this.shadows = [];
      this.critters = [];
      this.kind = kind;
      this.fill();
      return;
    }
    const kind = this.kind;
    const t = frozen ? 0 : time / 1000;
    if (kind === "bird") return this.skein(t, view);
    const w = view.width + 40,
      h = view.height + 40;
    const v = windVector();
    for (let i = 0; i < this.critters.length; i++) {
      const c = this.critters[i];
      const sprite = this.sprites[i];
      const seat = this.path(kind, c, t, v);
      const x = view.x - 20 + ((((seat.x - view.x) % w) + w) % w);
      const y = view.y - 20 + ((((seat.y - view.y) % h) + h) % h);
      const lift = kind === "hawk" ? ALTITUDE * 2 : soaring(kind) ? ALTITUDE : 0;
      sprite.setPosition(Math.round(x), Math.round(y) - lift);
      sprite.setFrame(`${c.row}-${seat.frame}`);
      if (this.suits) {
        c.shown = Math.max(0, Math.min(1, c.shown + (this.suits(kind, x, y) ? 0.03 : -0.03)));
        sprite.setAlpha(c.shown * (seat.alpha ?? 1));
        this.shadows[i]?.setAlpha(c.shown * 0.3);
      } else if (seat.alpha !== undefined) sprite.setAlpha(seat.alpha);
      this.shadows[i]?.setPosition(Math.round(x), Math.round(y));
    }
  }

  /** Now and then one skein crosses the view, wings beating slowly with long
   * glides, and is gone; most of the time the sky is empty. */
  private skein(t: number, view: Phaser.Geom.Rectangle) {
    const speed = 44 + wind().strength * 30;
    const s = t / SKEIN_EVERY + this.seed;
    const n = Math.floor(s);
    const into = (s - n) * SKEIN_EVERY;
    const rnd = (k: number) => {
      const v = Math.sin(n * 17.31 + k * 61.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const dir = rnd(1) < 0.5 ? 1 : -1;
    const run = into * speed;
    const shown = run < view.width + 140;
    const lx = dir > 0 ? view.x - 70 + run : view.right + 70 - run;
    const ly = view.y + view.height * (0.2 + rnd(2) * 0.5) + (rnd(3) - 0.5) * 0.3 * run;
    for (let i = 0; i < this.critters.length; i++) {
      const c = this.critters[i];
      const x = Math.round(lx - dir * c.ox);
      const y = Math.round(ly + c.oy);
      const beat = Math.sin(t * 2.2 + c.phase * 0.3) > -0.2 ? Math.floor(t * 4 + c.phase) % 2 : 1;
      this.sprites[i].setVisible(shown).setPosition(x, y - ALTITUDE).setFrame(`${c.row}-${beat}`);
      this.shadows[i]?.setVisible(shown).setPosition(x, y);
    }
  }

  /** Where one creature is now, and which frame it is showing. */
  private path(
    kind: CritterKind,
    c: Critter,
    t: number,
    v: { x: number; y: number },
  ) {
    const flock = c.lead * 1.7;
    if (kind === "gull" || kind === "hawk") {
      // Wide wheeling turns, carried downwind; a gull flaps now and then, a
      // hawk holds its wings still.
      const slow = kind === "hawk" ? 0.16 : 0.3;
      const reach = kind === "hawk" ? 80 : 55;
      const a = t * slow + c.phase;
      const flap = kind === "gull" && Math.sin(t * 0.9 + c.phase * 5) > 0.75;
      return {
        x: c.x + Math.cos(a) * reach + v.x * 8 * t,
        y: c.y + Math.sin(a) * reach * 0.45 + v.y * 8 * t,
        frame: flap ? Math.floor(t * 6) % 2 : 0,
      };
    }
    if (kind === "dragonfly") {
      // Hover, then a quick dart to a new spot nearby.
      const leg = t / 1.8 + c.phase;
      const n = Math.floor(leg);
      const spot = (k: number, s: number) => (Math.sin(k * 12.9898 + c.phase * 78.2 + s) * 43758.5453) % 1;
      const ease = Math.min(1, (leg - n) * 6);
      const ax = spot(n, 0) * 40,
        ay = spot(n, 7) * 24,
        bx = spot(n + 1, 0) * 40,
        by = spot(n + 1, 7) * 24;
      return {
        x: c.x + ax + (bx - ax) * ease + Math.sin(t * 9 + c.phase) * 0.6,
        y: c.y + ay + (by - ay) * ease,
        frame: Math.floor(t * 20 + c.phase) % 2,
      };
    }
    if (kind === "fluff") {
      // Thistledown rides the wind, rising and sinking a little.
      const gust = gustAt(t * 1000, c.x, c.y, c.phase);
      return {
        x: c.x + v.x * (20 + gust * 10) * t + Math.sin(t * 0.7 + c.phase) * 5,
        y: c.y + v.y * 20 * t + Math.sin(t * 0.5 + c.phase * 2) * 6 - t * 1.5,
        frame: Math.floor(t * 1.5 + c.phase) % 2,
        alpha: 0.85,
      };
    }
    if (kind === "midge") {
      // A swarm hangs over one spot, bobbing, and edges downwind.
      return {
        x:
          c.x +
          v.x * 5 * t +
          c.ox * Math.sin(t * 1.6 + c.phase) +
          Math.sin(t * 5 + c.phase * 3) * 3,
        y:
          c.y +
          v.y * 5 * t +
          c.oy * 0.5 * Math.cos(t * 2.1 + c.phase) +
          Math.cos(t * 6 + c.phase * 2) * 2,
        frame: Math.floor(t * 9 + c.phase) % 2,
      };
    }
    if (kind === "firefly") {
      // Staggered warm sinusoidal lantern pulse near trees and wet edges.
      const wave = Math.sin(t * 1.25 + c.phase * 4);
      const pulse = Math.max(0, (wave + 0.15) / 1.15);
      return {
        x: c.x + Math.sin(t * 0.48 + c.phase) * 20 + v.x * 6 * t,
        y: c.y + Math.cos(t * 0.36 + c.phase * 1.3) * 13 - t * 1.6,
        frame: pulse > 0.62 ? 0 : 1,
        alpha: Math.min(0.92, pulse * pulse * 0.95),
      };
    }
    // Butterflies: brief settle pauses over meadow clearings between fluttering darts.
    const cycle = (t * 0.28 + c.phase) % 1;
    const settled = cycle > 0.84;
    const tt = settled ? t - ((cycle - 0.84) / 0.28) : t;
    const gust = gustAt(tt * 1000, c.x, c.y, c.phase);
    return {
      x: c.x + Math.sin(tt * 0.8 + c.phase) * 26 + gust * 10 + v.x * 11 * tt,
      y:
        c.y +
        Math.cos(tt * 0.6 + c.phase * 1.7 + flock) * 18 +
        Math.sin(tt * 3.4 + c.phase) * (settled ? 0.5 : 3),
      frame: settled ? (Math.floor(t * 1.5 + c.phase) % 2) : Math.floor(t * 7 + c.phase) % 2,
    };
  }
}

/** A few birds burst out of a disturbed canopy and make off away from the
 * blow, flapping, climbing and thinning out. */
export function flushBirds(scene: Phaser.Scene, x: number, y: number, dx: number) {
  const key = ensureAtlas(scene, "bird");
  const count = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < count; i++) {
    const row = i % specs.bird.colors.length;
    const bird = scene.add
      .image(x + (Math.random() - 0.5) * 14, y + (Math.random() - 0.5) * 8, key, `${row}-0`)
      .setDepth(specs.bird.depth);
    const flap = scene.time.addEvent({
      delay: 70 + Math.random() * 40,
      loop: true,
      callback: () => bird.setFrame(`${row}-${bird.frame.name.endsWith("0") ? 1 : 0}`),
    });
    scene.tweens.add({
      targets: bird,
      x: bird.x + dx * (70 + Math.random() * 60) + (Math.random() - 0.5) * 40,
      y: bird.y - 50 - Math.random() * 40,
      alpha: 0,
      delay: i * 60,
      duration: 1300 + Math.random() * 500,
      ease: "Quad.easeIn",
      onComplete: () => {
        flap.remove();
        bird.destroy();
      },
    });
  }
}
