import Phaser from "phaser";
import type { HitClass } from "../core/reactions";
import type { CharacterPose } from "./characters/poses";
import type { HurtLook } from "../core/character";

type Sprite = Phaser.GameObjects.Image;

/** What each surface shows of someone crossing it. `print` is a mark left
 * behind and how long it lasts; `puff` is what a running foot throws up. */
const SURFACES: Partial<
  Record<
    HitClass,
    { print?: { color: number; alpha: number; ms: number }; puff?: number[] }
  >
> = {
  snow: {
    print: { color: 0x6f86a6, alpha: 1, ms: 150000 },
    puff: [0xffffff, 0xe3ecf5],
  },
  sand: {
    print: { color: 0x6b5a36, alpha: 0.4, ms: 5000 },
    puff: [0xd9c79a, 0xc0ab7c],
  },
  marsh: { print: { color: 0x2e3a26, alpha: 0.4, ms: 6000 } },
  soil: { puff: [0x9c8c6a, 0xbcae8c, 0x7d7054] },
  grass: { puff: [0x8fb45c, 0x6f8f46] },
};
/** Rain turns bare earth to mud, which takes a print. */
const MUD = { color: 0x3a2c1c, alpha: 0.4, ms: 6000 };
/** Falling snow fills a track in within the minute. */
const FILLING_MS = 40000;
const MAX_PRINTS = 320;

/** Who made a track: boots, cloven hooves, pads, a bird's three toes, or the
 * bunched four of a hare's bound. */
export type PrintKind = "boot" | "hoof" | "paw" | "bird" | "hop";
const STRIDE: Record<PrintKind, number> = { boot: 5, hoof: 6, paw: 4, bird: 3, hop: 14 };
// Snow prints as pixel rows: a hollow shaded blue at its back wall, lighter
// toward the toe, so it reads pressed in rather than painted on.
const SNOW_PRINTS: Record<string, string[]> = {
  "boot-v": ["aa", "ab", "bc"],
  "boot-h": ["abc", "abc"],
  hoof: ["a.a", "b.b"],
  paw: ["ab", "bc"],
  bird: ["a.a", ".a.", ".b."],
  hop: ["a...", "b..a", "..ab", "a..."],
};
const SNOW_INK: Record<string, number[]> = {
  a: [140, 170, 228],
  b: [172, 196, 240],
  c: [204, 220, 247],
};
function snowPrint(scene: Phaser.Scene, name: string) {
  const key = `snow-print-${name}`;
  if (scene.textures.exists(key)) return key;
  const rows = SNOW_PRINTS[name];
  const tex = scene.textures.createCanvas(key, rows[0].length, rows.length)!;
  const ctx = tex.getContext();
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const ink = SNOW_INK[ch];
      if (!ink) return;
      ctx.fillStyle = `rgb(${ink.join(",")})`;
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  tex.refresh();
  return key;
}

/** Everything tweened holds for a beat, so a blow or a hard landing has weight. */
export function holdBeat(scene: Phaser.Scene, ms: number) {
  scene.tweens.timeScale = 0;
  scene.time.delayedCall(ms, () => (scene.tweens.timeScale = 1));
}

export type Fidget = {
  /** A pose to play through once, or none when it is only a look. */
  pose?: CharacterPose;
  /** Eighths of a turn to look aside by. */
  look?: number;
  /** One-pixel tremble, for the cold. */
  shiver?: boolean;
  from: number;
  until: number;
};

/** The small things a body does that nobody asked it to: the give in the
 * knees on landing, the slide at the end of a run, the marks it leaves, and
 * what it gets up to when left standing. All of it is drawn over the engine's
 * state and changes none of it. */
export class PlayerFeel {
  private prints: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Image)[] = [];
  private walkers = new Map<string, { x: number; y: number; foot: number }>();
  private fidget?: Fidget;
  private nextFidget = 0;
  /** Until when a squash owns the sprite's scale, so nothing resets it. */
  springUntil = 0;
  constructor(private scene: Phaser.Scene) {}

  /** Squash now, and spring back past square before settling. */
  spring(im: Sprite, sx: number, sy: number, ms = 200) {
    im.setScale(sx, sy);
    this.springUntil = this.scene.time.now + ms + 20;
    // Through a stand-in: a tween on the sprite itself reads as walking.
    const s = { x: sx, y: sy };
    this.scene.tweens.add({
      targets: s,
      x: 1,
      y: 1,
      duration: ms,
      ease: "Back.easeOut",
      easeParams: [2.6],
      onUpdate: () => im.active && im.setScale(s.x, s.y),
      onComplete: () => im.active && im.setScale(1, 1),
    });
  }

  /** The end of a jump. A long one, or a drop, comes down harder. */
  land(im: Sprite, height: number, x: number, y: number) {
    const weight = Math.min(1, height / 40);
    this.spring(im, 1 + 0.2 * weight + 0.06, 1 - 0.22 * weight - 0.06);
    const ring = this.scene.add
      .ellipse(x, y - 1, 8, 3)
      .setStrokeStyle(1, 0xd8ccb0, 0.8)
      .setDepth(y + 3900);
    this.scene.tweens.add({
      targets: ring,
      scaleX: 2.2 + weight * 1.6,
      scaleY: 2.2 + weight * 1.6,
      alpha: 0,
      duration: 260,
      ease: "Quad.easeOut",
      onComplete: () => ring.destroy(),
    });
    if (height > 26) this.scene.cameras.main.shake(70, 0.0016);
  }

  /** Called while walking. Prints go down by ground covered, a stride apart,
   * not by animation frame: a walk cycle is slower than the feet it draws.
   * `direction` is north, east, south, west as 0 to 3. */
  track(
    id: string,
    x: number,
    y: number,
    surface: HitClass,
    direction: number,
    wet: boolean,
    depth: number,
    kind: PrintKind = "boot",
    filling = false,
  ) {
    const print = surface === "soil" && wet ? MUD : SURFACES[surface]?.print;
    let walker = this.walkers.get(id);
    if (!walker) this.walkers.set(id, (walker = { x, y, foot: 1 }));
    if (Math.hypot(x - walker.x, y - walker.y) < STRIDE[kind]) return;
    walker.x = x;
    walker.y = y;
    walker.foot = -walker.foot;
    if (!print) return;
    const across = direction % 2 ? [0, 1] : [1, 0];
    // Left and right of the line of travel, turn about; a hare lands in one bunch.
    const spread = kind === "hop" ? 0 : kind === "boot" ? 2 : 1;
    const mx = Math.round(x + across[0] * spread * walker.foot),
      my = Math.round(y - 1 + across[1] * spread * walker.foot);
    const shape = kind === "boot" ? (direction % 2 ? "boot-h" : "boot-v") : kind;
    const mark =
      surface === "snow"
        ? this.scene.add
            .image(mx, my, snowPrint(this.scene, shape))
            .setFlipX(direction === 3)
            // Toes point the way it went.
            .setFlipY(kind === "bird" && direction === 2)
        : this.scene.add.rectangle(mx, my, direction % 2 ? 3 : 2, direction % 2 ? 2 : 3, print.color, print.alpha);
    mark.setDepth(depth);
    this.prints.push(mark);
    const ms = surface === "snow" && filling ? FILLING_MS : print.ms;
    this.scene.tweens.add({
      targets: mark,
      alpha: 0,
      delay: ms * 0.6,
      duration: ms * 0.4,
      onComplete: () => {
        this.prints = this.prints.filter((p) => p !== mark);
        mark.destroy();
      },
    });
    if (this.prints.length > MAX_PRINTS) this.prints.shift()?.destroy();
  }
  /** A running foot coming down throws up a little of what it lands on. */
  step(im: Sprite, surface: HitClass) {
    const puff = SURFACES[surface]?.puff;
    if (puff) this.puff(im.x, im.y, puff, 2, 0.5);
  }

  /** Air torn past someone running flat out: a short line beside them, left behind. */
  streak(x: number, y: number, dx: number, dy: number, depth: number) {
    const across = (Math.random() - 0.5) * 22, length = 5 + Math.random() * 6;
    const line = this.scene.add
      .rectangle(x + (dx ? dx * 6 : across), y - 12 + (dx ? across : dy * 6), dx ? length : 1, dx ? 1 : length, 0xffffff, 0.5)
      .setDepth(depth);
    this.scene.tweens.add({
      targets: line,
      x: line.x - dx * 14,
      y: line.y - dy * 14,
      alpha: 0,
      duration: 180,
      onComplete: () => line.destroy(),
    });
  }

  /** A breath on cold air: a small white cloud out from the mouth that
   * rises, spreads and goes. `dx` is the way the face points, -1 to 1. */
  breath(x: number, y: number, dx: number, depth: number) {
    for (let i = 0; i < 3; i++) {
      const rect = this.scene.add
        .rectangle(x + dx * (2 + i * 2), y + (i === 1 ? -1 : 0), i ? 3 : 4, i === 2 ? 2 : 3, 0xeef4fc)
        .setAlpha(0.9 - i * 0.15)
        .setDepth(depth);
      this.scene.tweens.add({
        targets: rect,
        x: rect.x + dx * (5 + i * 2) + (i - 1),
        y: rect.y - 3 - i,
        scaleX: 1.6,
        scaleY: 1.4,
        alpha: 0,
        delay: i * 60,
        duration: 900 + i * 150,
        ease: "Sine.easeOut",
        onComplete: () => rect.destroy(),
      });
    }
  }

  /** A fit of two or three coughs, each a jolt and a grey burst from the
   * mouth. A face turned to the viewer (`dx` 0) coughs down and out. */
  cough(im: Sprite, x: number, y: number, dx: number, depth: number, fits: number) {
    for (let n = 0; n < fits; n++)
      this.scene.time.delayedCall(n * 210, () => {
        if (!im.active) return;
        this.spring(im, 1.06, 0.93, 150);
        for (let i = 0; i < 3; i++) {
          const rect = this.scene.add
            .rectangle(x + dx * 2, y + 1, i ? 2 : 3, 2, i === 2 ? 0xb8b4ac : 0xdcd8d0)
            .setAlpha(0.95)
            .setDepth(depth);
          const out = (i - 1) * 3;
          this.scene.tweens.add({
            targets: rect,
            x: rect.x + (dx ? dx * (6 + i * 2) : out * 2.4),
            y: rect.y + (dx ? out * 0.6 - 1 : 4 + i * 2),
            alpha: 0,
            scaleX: 1.5,
            scaleY: 1.5,
            duration: 320 + i * 60,
            ease: "Quad.easeOut",
            onComplete: () => rect.destroy(),
          });
        }
      });
  }

  /** Ah... the head goes back and the body draws up, then the snap forward
   * and a fan of spray. */
  sneeze(im: Sprite, x: number, y: number, dx: number, depth: number) {
    this.springUntil = this.scene.time.now + 760;
    const s = { y: 1 };
    this.scene.tweens.add({
      targets: s,
      y: 1.08,
      duration: 380,
      ease: "Sine.easeIn",
      onUpdate: () => im.active && im.setScale(1 / s.y, s.y),
      onComplete: () => {
        if (!im.active) return;
        this.spring(im, 1.14, 0.86, 240);
        for (let i = 0; i < 8; i++) {
          const fan = (i / 7 - 0.5) * 1.4;
          const dot = this.scene.add
            .rectangle(x + dx * 3, y + 1, 1, 1, i % 3 ? 0xf4f8ff : 0xc4dcf0)
            .setDepth(depth);
          const reach = 7 + Math.random() * 6;
          const fx = dx ? dx * Math.cos(fan) : Math.sin(fan),
            fy = dx ? Math.sin(fan) : Math.cos(fan);
          const t = { v: 0 };
          const [ox, oy] = [dot.x, dot.y];
          this.scene.tweens.add({
            targets: t,
            v: 1,
            duration: 380 + Math.random() * 160,
            ease: "Quad.easeOut",
            onUpdate: () => dot.setPosition(ox + fx * reach * t.v, oy + fy * reach * 0.5 * t.v + 6 * t.v * t.v).setAlpha(1 - t.v * t.v),
            onComplete: () => dot.destroy(),
          });
        }
      },
    });
  }

  /** A fever's sweat: a drop flicked off each side of the brow. */
  sweat(x: number, y: number, depth: number) {
    for (const side of [-1, 1]) {
      if (Math.random() < 0.3) continue;
      const drop = this.scene.add.rectangle(x + side * 4, y, 1, 2, 0x9fd0f4).setDepth(depth);
      const t = { v: 0 };
      this.scene.tweens.add({
        targets: t,
        v: 1,
        duration: 560,
        onUpdate: () => drop.setPosition(x + side * (4 + 5 * t.v), y - 6 * t.v + 12 * t.v * t.v).setAlpha(1 - t.v * t.v),
        onComplete: () => drop.destroy(),
      });
    }
  }

  /** Queasy: a little green squiggle wobbling up off the head. */
  queasy(x: number, y: number, depth: number) {
    for (let i = 0; i < 3; i++) {
      const bit = this.scene.add.rectangle(x - 2 + i * 2, y, 2, 1, i === 1 ? 0x7fae4c : 0x9ccc62).setDepth(depth);
      const t = { v: 0 };
      this.scene.tweens.add({
        targets: t,
        v: 1,
        duration: 1100,
        onUpdate: () =>
          bit.setPosition(x - 2 + i * 2 + Math.sin(t.v * 12 + i * 2) * 1.5, y - 8 * t.v + (i === 1 ? -1 : 0)).setAlpha(Math.min(1, (1 - t.v) * 2)),
        onComplete: () => bit.destroy(),
      });
    }
  }

  /** A drop of blood left on the ground. */
  bleed(x: number, y: number, depth: number, color = 0x8a1414) {
    const mark = this.scene.add
      .rectangle(Math.round(x + (Math.random() - 0.5) * 9), Math.round(y + 1 + Math.random() * 2), Math.random() < 0.4 ? 2 : 1, 1, color, 0.9)
      .setDepth(depth);
    this.prints.push(mark);
    this.scene.tweens.add({
      targets: mark,
      alpha: 0,
      delay: 14000,
      duration: 8000,
      onComplete: () => {
        this.prints = this.prints.filter((p) => p !== mark);
        mark.destroy();
      },
    });
    if (this.prints.length > MAX_PRINTS) this.prints.shift()?.destroy();
  }

  /** Blades either side of the foot bow outward and whip back upright. */
  part(x: number, y: number, depth: number) {
    const greens = SURFACES.grass!.puff!;
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1;
      const blade = this.scene.add
        .rectangle(x + side * (3 + (i >> 1) * 2), y + (i >> 1), 1, 4 - (i >> 1), greens[i % 2])
        .setOrigin(0.5, 1)
        .setDepth(depth + 1)
        .setRotation(side * 0.9);
      this.scene.tweens.add({
        targets: blade,
        rotation: 0,
        duration: 420,
        ease: "Elastic.easeOut",
      });
      this.scene.tweens.add({
        targets: blade,
        alpha: 0,
        delay: 300,
        duration: 220,
        onComplete: () => blade.destroy(),
      });
    }
  }

  puff(x: number, y: number, palette: number[], count: number, spread = 1) {
    for (let i = 0; i < count; i++) {
      const size = i % 3 ? 2 : 3;
      const rect = this.scene.add
        .rectangle(
          x + (Math.random() - 0.5) * 8,
          y - 1 - Math.random() * 3,
          size,
          size,
          palette[i % palette.length],
        )
        .setDepth(y + 4000);
      this.scene.tweens.add({
        targets: rect,
        x: rect.x + (Math.random() - 0.5) * 22 * spread,
        y: rect.y - 4 - Math.random() * 7,
        alpha: 0,
        duration: 260 + Math.random() * 120,
        ease: "Quad.easeOut",
        onComplete: () => rect.destroy(),
      });
    }
  }

  /** Dust hanging low behind something walking: fainter and slower than a
   * puff, it spreads and thins over a second or two. */
  trail(x: number, y: number, palette: number[]) {
    const rect = this.scene.add
      .rectangle(
        x + (Math.random() - 0.5) * 10,
        y - 1 - Math.random() * 2,
        4,
        3,
        palette[Math.floor(Math.random() * palette.length)],
      )
      .setAlpha(0.4)
      .setDepth(y + 4000);
    this.scene.tweens.add({
      targets: rect,
      x: rect.x + (Math.random() - 0.5) * 12,
      y: rect.y - 5 - Math.random() * 6,
      scaleX: 2.5,
      scaleY: 2,
      alpha: 0,
      duration: 1400 + Math.random() * 700,
      ease: "Sine.easeOut",
      onComplete: () => rect.destroy(),
    });
  }

  /** True on the frame a run comes to rest. */
  stoppedRun(running: boolean, moving: boolean, time: number) {
    // Shift usually comes up a moment before the last step finishes.
    if (moving && running) this.ranAt = time;
    const stopped = !moving && this.ranAt > 0 && time - this.ranAt < 220;
    if (!moving) this.ranAt = 0;
    return stopped;
  }
  private ranAt = 0;
  /** A run does not stop dead: the feet slide on a few pixels and come back. */
  skid(
    im: Sprite,
    shade: Sprite | undefined,
    direction: number,
    dust: number[],
  ) {
    const d = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ][direction];
    this.puff(im.x, im.y, dust, 5, 0.6);
    this.spring(im, 1.08, 0.94, 160);
    // Out and back as an offset, so a step taken mid-slide is not fought.
    const slide = { v: 0 };
    let last = 0;
    this.scene.tweens.add({
      targets: slide,
      v: 1,
      duration: 80,
      yoyo: true,
      ease: "Quad.easeOut",
      onUpdate: () => {
        const by = slide.v - last;
        last = slide.v;
        for (const o of [im, shade])
          if (o?.active)
            o.setPosition(o.x + d[0] * 4 * by, o.y + d[1] * 3 * by);
      },
    });
  }

  /** Left standing, a person does something. What depends on how they are. */
  idle(
    time: number,
    still: boolean,
    /** `cold` runs 1 to 3 with the chill; `rained` is rain with nothing overhead. */
    state: { injured: boolean; hurt?: HurtLook; tired: boolean; cold: number; hot: boolean; rained: boolean; hat: boolean; held: boolean; burden: boolean },
    roll: () => number,
  ): Fidget | undefined {
    if (!still) {
      this.fidget = undefined;
      this.nextFidget = 0;
      return undefined;
    }
    if (this.fidget && time < this.fidget.until) return this.fidget;
    this.fidget = undefined;
    // The colder it gets the less time between shivers; rain on a bare head is as restless.
    if (!this.nextFidget)
      this.nextFidget = time + (state.cold >= 3 ? 1200 + roll() * 900 : state.cold === 2 || state.rained ? 2800 + roll() * 2200 : state.cold || state.hot ? 6000 + roll() * 5000 : 11000 + roll() * 11000);
    if (time < this.nextFidget) return undefined;
    this.nextFidget = 0;
    const r = roll();
    // Hurt: weight shifted on the crutch, a hand to the bandaged head, or a wince.
    this.fidget = state.injured
      ? { pose: state.hurt === "crutch" ? "sway" : state.hurt === "head" ? "touch-face" : "hurt", from: time, until: time + (state.hurt === "crutch" ? 1200 : 640) }
      : state.cold && (state.cold > 1 || r < 0.6)
        ? { pose: state.held || state.burden ? undefined : "shiver", shiver: true, from: time, until: time + (state.held || state.burden ? 800 : 1300) }
        : state.rained && !state.held && !state.burden
          ? { pose: "cower", from: time, until: time + 1800 }
        : state.hot && !state.held && r < 0.6
          ? { pose: r < 0.4 ? "wipe-brow" : "fan", from: time, until: time + 900 }
        : state.tired && r < 0.55
          ? { pose: "stoop", from: time, until: time + 1200 }
          : r < 0.3
            ? // A look one way, then the other.
              { look: roll() < 0.5 ? 1 : -1, from: time, until: time + 1500 }
            : {
                pose: state.hat && !state.held && r < 0.46 ? "adjust-hat"
                  : state.held && !state.burden && r < 0.65 ? "inspect-held"
                  : r < 0.77 ? "straighten"
                  : !state.held && r < 0.91 ? "touch-face" : "sway",
                from: time,
                until: time + 640,
              };
    return this.fidget;
  }

  /** Knocked about: the figure blinks for a moment, the way a hit reads in
   * every game that has ever had one. */
  blink(im: Sprite) {
    const b = { a: 1 };
    this.scene.tweens.add({
      targets: b,
      a: 0.25,
      duration: 70,
      yoyo: true,
      repeat: 4,
      onUpdate: () => im.active && im.setAlpha(b.a),
      onComplete: () => im.active && im.setAlpha(1),
    });
  }

  dispose() {
    for (const p of this.prints) p.destroy();
    this.prints = [];
    this.walkers.clear();
  }
}
