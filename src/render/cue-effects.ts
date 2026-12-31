import Phaser from "phaser";
import { gameAudio } from "../audio/director";
import { work as workSound } from "../audio/sfx";
import type { Actor } from "../core/types";
import type { CueKind, Signal } from "../core/combat";
import { facingFromStep } from "../core/facing";
import type { CharacterPose } from "./characters/poses";
import { CUE_BUBBLE, CUE_MARKS, CUE_GLYPHS as GLYPHS } from "./cue-marks";

type Sprite = Phaser.GameObjects.Image;


/** How each cue is acted out: the body, the mark over the head, and the small
 * movement that sells it. This table is the only place those are decided;
 * the engine names the cue and knows nothing of any of this. */
const ACTS: Record<
  CueKind,
  {
    pose?: CharacterPose;
    ms: number;
    mark?: { glyph: keyof typeof GLYPHS; color: number };
    move?: "hop" | "shake" | "dip" | "stomp" | "lean" | "lunge" | "bounce" | "tremble" | "leap";
    /** Times the pose's four frames run through; once if absent. */
    loop?: number;
    sound?: "alarm";
    /** What crosses from the other person's hands into these. */
    pass?: "coin" | "goods";
  }
> = {
  alarm: {
    pose: "startle",
    // Long enough to read the mark, not just to see that there was one.
    ms: 1000,
    mark: { glyph: "bang", color: 0xd9523f },
    move: "hop",
    sound: "alarm",
  },
  warn: { ms: 1500, mark: { glyph: "bang", color: 0xe0402e }, move: "shake", sound: "alarm" },
  question: {
    pose: "shrug",
    ms: 900,
    mark: { glyph: "query", color: 0x4a78b8 },
  },
  anger: {
    pose: "point",
    ms: 1800,
    mark: CUE_MARKS.anger,
    move: "shake",
  },
  fury: { pose: "rage", ms: 2200, mark: CUE_MARKS.fury, move: "stomp", sound: "alarm", loop: 5 },
  laugh: { pose: "laugh", ms: 1600, mark: { glyph: "note", color: 0xe0a030 }, move: "bounce", loop: 4 },
  cry: { pose: "cry", ms: 2600, loop: 3 },
  shock: { pose: "shock", ms: 900, mark: { glyph: "bang", color: 0xd9523f }, move: "leap", sound: "alarm" },
  fear: { pose: "tremble", ms: 1800, mark: { glyph: "sweat", color: 0x58a4e0 }, move: "tremble", loop: 6 },
  joy: { pose: "cheer", ms: 1300, mark: { glyph: "note", color: 0xe0a030 }, move: "bounce", loop: 2 },
  sag: { pose: "sag", ms: 2200, mark: { glyph: "gloom", color: 0x5a5a8a } },
  abashed: { pose: "abashed", ms: 1500, mark: { glyph: "sweat", color: 0x58a4e0 }, loop: 2 },
  warm: { pose: "wave", ms: 650, mark: { glyph: "heart", color: 0xd9527a } },
  nod: { pose: "nod", ms: 390 },
  wave: { pose: "wave", ms: 650 },
  refuse: { pose: "shake-head", ms: 900, mark: { glyph: "dots", color: 0x5c6470 } },
  point: { pose: "point", ms: 800 },
  // Stops, turns to look, and a small hop under the mark.
  notice: {
    pose: "idle",
    ms: 800,
    mark: { glyph: "query", color: 0x4a78b8 },
    move: "hop",
  },
  beckon: { pose: "beckon", ms: 960 },
  // The pose is the place's own; see `greeting`.
  greet: { pose: "bow", ms: 1100 },
  take: { pose: "receive", ms: 1200, move: "lean", pass: "goods" },
  "take-coin": { pose: "receive", ms: 1200, move: "lean", pass: "coin" },
  pay: { pose: "pay", ms: 1100 },
  halt: { pose: "halt-hand", ms: 1600, mark: { glyph: "bang", color: 0xe0402e }, move: "hop" },
  shove: { pose: "halt-hand", ms: 620, mark: { glyph: "bang", color: 0xe0402e }, move: "lunge", sound: "alarm" },
  rattle: { pose: "swing", ms: 720, mark: { glyph: "clang", color: 0xe8c458 }, move: "shake" },
  sneak: { pose: "idle", ms: 900, mark: { glyph: "sweat", color: 0x58a4e0 }, move: "dip" },
  celebrate: { pose: "cheer", ms: 1300, mark: { glyph: "star", color: 0xf4c842 }, move: "hop" },
  windup: { pose: "raise-hand", ms: 900, mark: { glyph: "bang", color: 0xe0402e }, move: "shake" },
  strike: { pose: "swing", ms: 480, move: "shake" },
  block: { pose: "halt-hand", ms: 700 },
  struck: { pose: "hurt", ms: 520, move: "shake", sound: "alarm" },
  // Mark only: whatever the two are doing goes on underneath.
  chatter: { ms: 1400, mark: { glyph: "dots", color: 0x5c6470 } },
  fond: { ms: 1300, mark: { glyph: "heart", color: 0xd9527a } },
  grumble: { ms: 1300, mark: { glyph: "vein", color: 0xc23a2e }, move: "shake" },
  wonder: { ms: 1100, mark: { glyph: "query", color: 0x4a78b8 } },
};
/** Feet to just over the hair. A person's canvas is mostly empty headroom,
 * so its height says nothing about where the head is. */
const HEAD = 35;
const beast = (image: Sprite) => image.texture.key.startsWith("fauna");
/** The same person does not flash the same thing twice in this long. */
const COOLDOWN_MS = 4000;
/** Cues that play out before a reaction to them is shown. */
const EXCHANGES = new Set<CueKind>(["greet", "take", "take-coin", "pay"]);
/** A fight's beats come faster than the cooldown and must all show. */
const BLOWS = new Set<CueKind>(["windup", "strike", "struck", "block", "shove", "halt", "rattle", "sneak", "celebrate"]);
const SAY_MS = 1800;
/** Thrown apart by a collision, and settled again. */
const RECOIL_MS = 320;
const STEAM = [0xffffff, 0xe8e2d6];
/** Feelings with their own particles and bounce (`felt`). */
const FELT = new Set<CueKind>(["laugh", "joy", "shock", "fear", "sag", "abashed"]);

type Playing = {
  kind: CueKind;
  pose?: CharacterPose;
  /** Unit step toward whoever the cue is aimed at. */
  ux: number;
  uy: number;
  from: number;
  until: number;
  facing?: number;
  mark?: Phaser.GameObjects.Graphics;
  /** The offset this class last added to the sprite, so it can take it back. */
  dx: number;
  dy: number;
  /** The last steam jet and foot stamp of a fury, so each fires once. */
  beat?: number;
  stamp?: number;
};

/** People showing how they take things. One cue a person at a time, the
 * newest winning; anyone off screen is skipped, since there is no sprite to
 * play it on. */
/** One frame of getting up off the ground. */
const UP_MS = 190;
export class CueEffects {
  private seen = 0;
  private playing = new Map<string, Playing>();
  private queued = new Map<string, { kind: CueKind; toward?: { x: number; y: number } }>();
  private last = new Map<string, number>();
  private zs?: Phaser.GameObjects.Graphics;
  private angerMarks = new Map<string, Phaser.GameObjects.Graphics>();
  private recoils = new Map<
    string,
    { from: number; dx: number; dy: number; ox: number; oy: number }
  >();
  constructor(
    private scene: Phaser.Scene,
    private view: {
      entityAt: (id: string) => Sprite | undefined;
      personAt: (at: { x: number; y: number }, except: string) => string | undefined;
      handAt: (who: string, pose: "pay" | "give" | "receive", facing: number, frame: number) => { x: number; y: number } | undefined;
      /** The player's poses are the runtime's to play. */
      playerPose: (pose: CharacterPose) => void;
      /** The player's half of a collision, and its sound. */
      collided: (who: string, dx: number, dy: number, run: boolean) => void;
      /** Squash and stretch on a body: width and height factors that spring back. */
      spring: (who: string, sx: number, sy: number) => void;
      /** Someone went down in a collision; `self` is how the player did, if they did. */
      knocked: (who: string, self: "sprawl" | "supine" | undefined, ms: number) => void;
      /** A line put up over someone's head. */
      said: (who: string, line: string) => void;
      /** How this person greets someone, here and now. */
      greeting: (who: string) => CharacterPose;
      /** Flash and hold on a blow landed or caught. */
      hit: (who: string, blocked: boolean) => void;
    },
  ) {}

  consume(signals: readonly Signal[]) {
    // A new map is a new engine, and its count starts again.
    if ((signals.at(-1)?.serial ?? this.seen) < this.seen) this.seen = 0;
    for (const s of signals) {
      if (s.serial <= this.seen) continue;
      this.seen = s.serial;
      if (s.kind === "cue") this.play(s.who, s.cue, s.toward);
      else if (s.kind === "bump") this.bump(s.who, s.dx, s.dy, s.run);
      else if (s.kind === "knocked") {
        const now = this.scene.time.now;
        const air = (s.drop ?? 0) >= 2 ? 90 * Math.min(4, s.drop!) : 0;
        if (s.landing) this.floored.set(s.who, { pose: s.landing, from: now + 120 + air, lie: s.seconds * 1000, air });
        this.view.knocked(s.who, s.self, s.seconds * 1000);
      }
      else if (s.kind === "say") this.say(s.who, s.text);
      else if (s.kind === "splash") this.splash(s.at, s.from, s.steam ?? true);
    }
  }

  private said = new Map<string, { text: Phaser.GameObjects.Text; until: number }>();
  /** People knocked off their feet: flat for `lie`, then getting up. */
  private floored = new Map<string, { pose: "sprawl" | "supine"; from: number; lie: number; air: number }>();
  private say(who: string, line: string) {
    this.view.said(who, line);
    this.said.get(who)?.text.destroy();
    // Clear any nearby active speech bubble so consecutive stage/crowd lines never stack on top of each other.
    const speaker = this.view.entityAt(who);
    for (const [other, prev] of this.said) {
      if (other === who) continue;
      const otherIm = this.view.entityAt(other);
      if (!speaker || !otherIm || Math.hypot(speaker.x - otherIm.x, speaker.y - otherIm.y) < 260) {
        prev.text.destroy();
        this.said.delete(other);
      }
    }
    const text = this.scene.add.text(0, 0, line, {
      fontFamily: "Silkscreen, monospace", fontSize: "8px", color: "#fff4d6",
      backgroundColor: "rgba(18, 14, 22, 0.78)", padding: { x: 4, y: 2 },
      stroke: "#141018", strokeThickness: 2, align: "center", wordWrap: { width: 176 },
    }).setOrigin(0.5, 1).setDepth(1e7);
    const ms = Math.max(SAY_MS, Math.min(4100, 1200 + line.length * 46));
    this.said.set(who, { text, until: this.scene.time.now + ms });
  }

  private bump(who: string, dx: number, dy: number, run: boolean) {
    this.view.collided(who, dx, dy, run);
    const image = this.view.entityAt(who);
    if (!image) return;
    const old = this.recoils.get(who);
    if (old && image.active)
      image.setPosition(image.x - old.ox, image.y - old.oy);
    this.recoils.set(who, { from: this.scene.time.now, dx, dy, ox: 0, oy: 0 });
    // Where the two met: halfway, at shoulder height.
    this.pow(image.x - dx * 8, image.y - 14 - dy * 4, image.y);
  }

  /** A four-pointed flash where two bodies meet. */
  private pow(x: number, y: number, depth: number) {
    const g = this.scene.add.graphics().setPosition(x, y).setDepth(depth + 4800);
    const s = { t: 0 };
    this.scene.tweens.add({
      targets: s,
      t: 1,
      duration: 220,
      onUpdate: () => {
        const r = 3 + s.t * 5;
        g.clear().setAlpha(1 - s.t * s.t);
        g.fillStyle(0xfff4b8, 1);
        g.fillRect(-1, -r, 2, r * 2).fillRect(-r, -1, r * 2, 2);
        const d = Math.round(r * 0.6);
        for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
          g.fillRect(sx * d - 1, sy * d - 1, 2, 2);
        g.fillStyle(0xffffff, 1).fillRect(-2, -2, 4, 4);
      },
      onComplete: () => g.destroy(),
    });
  }

  /** A pailful of water thrown onto flames: blue-white droplets arcing into
   * the fire, then white steam rising off the wet embers. */
  private splash(at: { x: number; y: number }, from?: { x: number; y: number }, steam = true) {
    const tx = at.x * 16 + 8, ty = at.y * 16 + 8;
    const fx = from ? from.x * 16 + 8 : tx, fy = from ? from.y * 16 + 2 : ty - 10;
    void gameAudio()?.sound(workSound("douse"), "fire-douse");
    const drops = [0x9bd8ff, 0xc8eeff, 0x66b2e8, 0xe8f6ff];
    for (let k = 0; k < 10; k++) {
      const r = this.scene.add.rectangle(fx, fy - 4, 2, 2, drops[k % drops.length]).setDepth(ty + 4900);
      const sx = (Math.random() - 0.5) * 14, sy = (Math.random() - 0.5) * 10;
      const t = { v: 0 };
      const arc = 6 + Math.random() * 10;
      this.scene.tweens.add({
        targets: t,
        v: 1,
        delay: k * 14,
        duration: 210 + Math.random() * 120,
        onUpdate: () => {
          const x = fx + (tx + sx - fx) * t.v;
          const y = fy + (ty + sy - fy) * t.v - Math.sin(Math.PI * t.v) * arc;
          r.setPosition(x, y).setAlpha(1 - t.v * 0.45);
        },
        onComplete: () => r.destroy(),
      });
    }
    if (!steam) return;
    for (let k = 0; k < 7; k++) {
      const w = 3 + (k % 3);
      const puff = this.scene.add
        .rectangle(tx + (Math.random() - 0.5) * 12, ty + (Math.random() - 0.5) * 6, w, w, k % 2 ? 0xf2f4f8 : 0xd8dfe8, 0.85)
        .setDepth(ty + 4905);
      this.scene.tweens.add({
        targets: puff,
        x: puff.x + (Math.random() - 0.5) * 10,
        y: puff.y - 14 - Math.random() * 14,
        scaleX: 1.8,
        scaleY: 1.8,
        alpha: 0,
        delay: 90 + k * 35,
        duration: 480 + Math.random() * 240,
        onComplete: () => puff.destroy(),
      });
    }
  }

  /** A reaction the scene asks for itself: someone watching the player land
   * badly or go up a wall. Show only, so nothing reaches the engine. */
  react(who: string, kind: CueKind, toward?: { x: number; y: number }) {
    this.play(who, kind, toward);
  }

  private play(who: string, kind: CueKind, toward?: { x: number; y: number }) {
    const image = this.view.entityAt(who);
    if (!image) return;
    const now = this.scene.time.now;
    const current = this.playing.get(who);
    if (current && EXCHANGES.has(current.kind) && !EXCHANGES.has(kind) && now < current.until) {
      this.queued.set(who, { kind, toward });
      return;
    }
    const key = `${who}:${kind}`;
    if (!BLOWS.has(kind) && now - (this.last.get(key) ?? -COOLDOWN_MS) < COOLDOWN_MS) return;
    this.last.set(key, now);
    this.stop(who);
    const act = ACTS[kind];
    const at = { x: (image.x - 8) / 16, y: (image.y - 16) / 16 };
    const dist = toward ? Math.hypot(toward.x - at.x, toward.y - at.y) : 0;
    const p: Playing = {
      kind,
      pose: kind === "greet" ? this.view.greeting(who) : act.pose,
      ux: dist ? (toward!.x - at.x) / dist : 0,
      uy: dist ? (toward!.y - at.y) / dist : 0,
      from: now,
      until: now + act.ms,
      facing:
        toward &&
        (Math.abs(toward.x - at.x) > 0.5 || Math.abs(toward.y - at.y) > 0.5)
          ? facingFromStep(toward.x - at.x, toward.y - at.y, 2)
          : undefined,
      dx: 0,
      dy: 0,
    };
    if (act.mark) p.mark = this.scene.add.graphics();
    this.playing.set(who, p);
    if (p.pose && who === "player" && !this.playsOnPlayer(who)) this.view.playerPose(p.pose);
    if (act.pass && toward) {
      const giver = this.view.personAt(toward, who);
      const from = giver && this.view.entityAt(giver);
      if (giver && from) {
        const facing = facingFromStep(image.x - from.x, image.y - from.y, 1);
        this.stop(giver);
        this.playing.set(giver, { kind: "pay", pose: act.pass === "coin" ? "pay" : "give", facing,
          from: now, until: p.until, ux: 0, uy: 0, dx: 0, dy: 0 });
        p.facing = (facing + 4) % 8;
      }
      this.pass(giver, who, act.pass, act.ms, 0, { x: toward.x * 16 + 8, y: toward.y * 16 + 16 });
    }
    if (act.sound && !beast(image)) void gameAudio()?.event(act.sound);
    if (kind === "struck" || kind === "block") this.view.hit(who, kind === "block");
    if (kind === "rattle") this.rattleSparks(image);
    else if (kind === "sneak") this.sneakPuff(image);
    else if (kind === "celebrate") this.celebrateBurst(image);
  }

  private stop(who: string) {
    const p = this.playing.get(who);
    if (!p) return;
    p.mark?.destroy();
    const image = this.view.entityAt(who);
    if (image?.active) {
      image.setPosition(image.x - p.dx, image.y - p.dy);
      if (who === "player") this.lift(image, 0);
    }
    this.playing.delete(who);
  }

  /** The camera rides the player's sprite. The scene takes `cueLift` off its follow offset each frame; the
   * change is taken off here as well, so the world holds still whichever of the two runs first. */
  private lift(image: Sprite, lift: number) {
    this.scene.cameras.main.followOffset.y -= lift - ((image.getData("cueLift") as number) ?? 0);
    image.setData("cueLift", lift);
  }
  greetingOf(who: string) {
    return this.view.greeting(who);
  }

  /** What each person is feeling and saying, for a view that draws it its own way. Milliseconds in, and left. */
  showing() {
    const now = this.scene.time.now;
    return { marks: [...this.playing].flatMap(([who, p]) => { const mark = ACTS[p.kind].mark; return now < p.until ? [{ who, kind: p.kind, glyph: mark?.glyph, age: now - p.from, left: p.until - now }] : []; }), lines: [...this.said].map(([who, s]) => ({ who, text: s.text.text, left: s.until - now })) };
  }

  /** The scene times these poses for both participants. Walking can interrupt them. */
  playsOnPlayer(id: string) {
    const kind = this.playing.get(id)?.kind;
    return !!kind && (FELT.has(kind) || kind === "cry" || kind === "fury" || kind === "celebrate" || kind === "pay" || !!ACTS[kind].pass);
  }
  /** The pose and facing a cue asks for. */
  poseFor(id: string) {
    // The scene clock, which is what cues are stamped with. The time handed
    // to `update` by the game loop is a different one.
    const time = this.scene.time.now;
    const f = this.floored.get(id);
    if (f) {
      const t = time - f.from, up = f.pose === "sprawl" ? "getup" as const : "getup-back" as const;
      if (t > f.lie + UP_MS * 4) this.floored.delete(id);
      else if (t >= 0)
        return t < f.lie ? { pose: f.pose, index: Math.min(3, Math.floor(t / 95)), facing: undefined, lying: true }
          : { pose: up, index: Math.min(3, Math.floor((t - f.lie) / UP_MS)), facing: undefined, lying: true };
      else if (t >= -f.air) return { pose: "flail" as const, index: Math.floor((t + f.air) / 80) & 3, facing: undefined, lying: false };
    }
    const p = this.playing.get(id);
    const pose = p?.pose;
    if (!p || !pose || time >= p.until) return undefined;
    return {
      pose,
      index: Math.floor(((time - p.from) / (p.until - p.from)) * 4 * (ACTS[p.kind].loop ?? 1)) % 4,
      facing: p.facing,
      lying: false,
    };
  }

  update() {
    const time = this.scene.time.now;
    for (const [who, s] of this.said) {
      const image = this.view.entityAt(who);
      if (!image?.visible || time >= s.until) {
        s.text.destroy();
        this.said.delete(who);
        continue;
      }
      s.text.setPosition(Math.round(image.x), Math.round(image.y - HEAD - 12)).setAlpha(Math.min(1, (s.until - time) / 300));
    }
    for (const [who, p] of this.playing) {
      const image = this.view.entityAt(who);
      if (!image || time >= p.until) {
        this.stop(who);
        const next = this.queued.get(who);
        this.queued.delete(who);
        if (next) this.play(who, next.kind, next.toward);
        continue;
      }
      const act = ACTS[p.kind];
      const t = (time - p.from) / (p.until - p.from);
      // Added as an offset and taken back each frame, so a step taken
      // mid-cue is not fought over.
      const early = Math.min(1, (time - p.from) / 220);
      // A step in to meet the other's hands, and back.
      const lean = act.move === "lean" && who !== "player" ? Math.sin(Math.PI * t) * 3 : 0;
      const lunge =
        act.move === "lunge" && who !== "player"
          ? (t < 0.28 ? t / 0.28 : t < 0.5 ? 1 : Math.max(0, 1 - (t - 0.5) / 0.5)) * 6
          : 0;
      const dx =
        (act.move === "shake" && t < 0.5) || (act.move === "stomp" && t < 0.7) || act.move === "tremble"
          ? Math.floor(time / 40) % 2
            ? 1
            : -1
          : Math.round((lean + lunge) * p.ux);
      // Whole pixels: the scene rounds the player's position each frame, which would eat a fraction.
      const dy = Math.round(
        act.move === "hop"
            ? -Math.sin(Math.PI * early) * 5
            : act.move === "bounce"
              ? -Math.abs(Math.sin(t * Math.PI * (act.loop ?? 2))) * 3
              : act.move === "leap"
                ? -Math.sin(Math.PI * Math.min(1, t * 1.5)) * 8
            : act.move === "dip"
              ? Math.sin(Math.PI * early) * 2
              : act.move === "stomp" && t < 0.55
                ? -Math.abs(Math.sin(t * Math.PI * 4 / 0.55)) * 4
                : (lean + lunge) * p.uy);
      // An animal is placed afresh every frame, so it takes no offset.
      if (!beast(image)) {
        image.setPosition(image.x - p.dx + dx, image.y - p.dy + dy);
        p.dx = dx;
        p.dy = dy;
        if (who === "player") this.lift(image, -dy);
      }
      if (p.mark && act.mark)
        this.mark(p.mark, image, act.mark, time - p.from, p.until - time);
      if (p.kind === "fury") this.fury(who, p, image, time);
      else if (p.kind === "cry") this.tears(p, image, time);
      else if (FELT.has(p.kind)) this.felt(who, p, image, time);
    }
    for (const [who, r] of this.recoils) {
      const image = this.view.entityAt(who);
      const t = (time - r.from) / RECOIL_MS;
      if (!image || t >= 1) {
        if (image?.active) image.setPosition(image.x - r.ox, image.y - r.oy);
        this.recoils.delete(who);
        continue;
      }
      // Knocked back fast, eased home; a little air under it on the way.
      const back = Math.sin(Math.PI * Math.min(1, t * 1.4)) * 6;
      const ox = r.dx * back,
        oy = r.dy * back - Math.sin(Math.PI * t) * 3;
      image.setPosition(image.x - r.ox + ox, image.y - r.oy + oy);
      r.ox = ox;
      r.oy = oy;
    }
  }

  /** Steam jets from the ears; each stamp of the foot kicks up dust. */
  private fury(who: string, p: Playing, image: Sprite, time: number) {
    const age = time - p.from;
    if (p.mark) p.mark.setScale(p.mark.scaleX * (1 + 0.15 * Math.max(0, Math.sin(age / 80))));
    // A jet every 110ms, alternating ears, while the fit lasts.
    const beat = Math.floor(age / 110);
    if (beat !== p.beat && age < 1300) {
      p.beat = beat;
      const side = beat % 2 ? 1 : -1;
      const puff = this.scene.add
        .rectangle(image.x + side * 5, image.y - HEAD + 10, 3, 3, STEAM[beat % 2])
        .setDepth(image.y + 4690);
      this.scene.tweens.add({
        targets: puff,
        x: puff.x + side * (6 + Math.random() * 3),
        y: puff.y - 7 - Math.random() * 3,
        scale: 2,
        alpha: 0,
        duration: 420,
        ease: "Quad.easeOut",
        onComplete: () => puff.destroy(),
      });
    }
    const stamp = Math.floor(age / (p.until - p.from) / 0.1375);
    if (stamp !== p.stamp && stamp >= 1 && stamp <= 4) {
      p.stamp = stamp;
      this.view.spring(who, 1.12, 0.88);
      for (const side of [-1, 1]) {
        const dust = this.scene.add
          .rectangle(image.x + side * 3, image.y - 1, 2, 2, 0xd8ccb0)
          .setDepth(image.y + 4690);
        this.scene.tweens.add({
          targets: dust,
          x: dust.x + side * 6,
          y: dust.y - 2,
          alpha: 0,
          duration: 260,
          ease: "Quad.easeOut",
          onComplete: () => dust.destroy(),
        });
      }
    }
  }

  /** Small square bits thrown from a point: each flies `dx, dy` and fades. */
  private bits(x: number, y: number, depth: number, list: { dx: number; dy: number; color: number; w?: number; h?: number; ms?: number; ease?: string }[]) {
    for (const b of list) {
      const bit = this.scene.add.rectangle(x, y, b.w ?? 2, b.h ?? 2, b.color).setDepth(depth);
      this.scene.tweens.add({ targets: bit, x: x + b.dx, y: y + b.dy, alpha: 0, duration: b.ms ?? 420, ease: b.ease ?? "Quad.easeOut", onComplete: () => bit.destroy() });
    }
  }

  /** What flies off each large feeling, on its own beat, and the squash of each bounce. */
  private felt(who: string, p: Playing, image: Sprite, time: number) {
    const age = time - p.from, span = p.until - p.from, depth = image.y + 4690;
    const head = image.y - HEAD + 8, loops = ACTS[p.kind].loop ?? 1;
    const beat = p.kind === "fear" ? Math.floor(age / 170) : p.kind === "sag" ? Math.floor(age / 500) : Math.floor((age / span) * loops);
    if (beat === p.beat) return;
    const first = p.beat === undefined;
    p.beat = beat;
    if (p.kind === "laugh") {
      // Each shake throws a pair of short strokes off the head.
      this.view.spring(who, 1.08, 0.92);
      for (const side of [-1, 1])
        this.bits(image.x + side * 8, head - 2, depth, [{ dx: side * 6, dy: -5, color: 0xfff4d6, w: 3, h: 1, ms: 300 }, { dx: side * 7, dy: -1, color: 0xf4c842, w: 2, h: 1, ms: 300 }]);
    } else if (p.kind === "joy") {
      this.view.spring(who, 0.9, 1.12);
      const colors = [0xfff4a8, 0xf4c842, 0xffffff];
      this.bits(image.x, head - 6, depth, [0, 1, 2, 3, 4].map((i) => ({ dx: (i - 2) * 6, dy: -10 - (i % 2) * 5, color: colors[i % 3], ms: 520 })));
    } else if (p.kind === "shock" && first) {
      // Lines burst out all round the head as the body stretches off the ground.
      this.view.spring(who, 0.82, 1.24);
      this.bits(image.x, head, depth, [...Array(8)].map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return { dx: Math.cos(a) * 15, dy: Math.sin(a) * 12, color: i % 2 ? 0xffffff : 0xfff4b8, ms: 260 };
      }));
    } else if (p.kind === "fear") {
      // Sweat off one side then the other, and shiver ticks beside the body.
      const side = beat % 2 ? 1 : -1;
      this.bits(image.x + side * 7, head, depth, [{ dx: side * 6, dy: -4, color: 0x7cc4ee, ms: 360 }]);
      this.bits(image.x - side * 9, image.y - 14, depth, [{ dx: -side * 2, dy: 0, color: 0xffffff, w: 1, h: 4, ms: 200 }]);
    } else if (p.kind === "sag") {
      // The body sinks; gloom falls past the head and a sigh drifts off.
      if (first) this.view.spring(who, 1.08, 0.9);
      this.bits(image.x - 5 + (beat % 3) * 5, head - 10, depth, [{ dx: 0, dy: 12, color: 0x5a5a8a, w: 1, h: 5, ms: 900, ease: "Sine.easeIn" }]);
      if (beat === 1) this.bits(image.x + 5, head + 6, depth, [{ dx: 8, dy: 5, color: 0xe8e2d6, w: 3, h: 2, ms: 800 }, { dx: 11, dy: 3, color: 0xffffff, ms: 900 }]);
    } else if (p.kind === "abashed" && first) {
      // One big drop slides down beside the head.
      this.bits(image.x + 8, head - 4, depth, [{ dx: 0, dy: 11, color: 0x7cc4ee, w: 2, h: 3, ms: 1100, ease: "Sine.easeIn" }]);
    }
  }

  /** Tears thrown out to each side in arcs, a pair every sob. */
  private tears(p: Playing, image: Sprite, time: number) {
    const beat = Math.floor((time - p.from) / 220);
    if (beat === p.beat) return;
    p.beat = beat;
    for (const side of [-1, 1]) {
      const drop = this.scene.add.rectangle(image.x + side * 5, image.y - HEAD + 12, 2, 2, beat % 2 ? 0xc4f1f9 : 0x7cc4ee).setDepth(image.y + 4690);
      this.scene.tweens.add({ targets: drop, x: drop.x + side * (7 + Math.random() * 4), duration: 520, ease: "Sine.easeOut" });
      this.scene.tweens.add({ targets: drop, y: drop.y - 6, duration: 200, ease: "Quad.easeOut", yoyo: false,
        onComplete: () => this.scene.tweens.add({ targets: drop, y: drop.y + 16, alpha: 0, duration: 320, ease: "Quad.easeIn", onComplete: () => drop.destroy() }) });
    }
  }

  /** Metallic clang sparks flying off iron bars, keys, or chiseled stone. */
  private rattleSparks(image: Sprite) {
    const colors = [0xfff6c0, 0xf0c850, 0xc8d8f0];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.3;
      const spark = this.scene.add
        .rectangle(image.x, image.y - 16, 2, 2, colors[i % colors.length])
        .setDepth(image.y + 4720);
      this.scene.tweens.add({
        targets: spark,
        x: spark.x + Math.cos(ang) * (8 + (i % 3) * 3),
        y: spark.y + Math.sin(ang) * (7 + (i % 2) * 3) - 3,
        alpha: 0,
        duration: 340 + i * 35,
        ease: "Quad.easeOut",
        onComplete: () => spark.destroy(),
      });
    }
  }

  /** Soft tiptoe dust puffs behind a sneaking character. */
  private sneakPuff(image: Sprite) {
    for (const side of [-4, 4]) {
      const puff = this.scene.add
        .rectangle(image.x + side, image.y - 2, 3, 2, 0xd8dce8)
        .setDepth(image.y + 4680);
      this.scene.tweens.add({
        targets: puff,
        x: puff.x + side * 1.4,
        y: puff.y - 5,
        alpha: 0,
        duration: 380,
        ease: "Sine.easeOut",
        onComplete: () => puff.destroy(),
      });
    }
  }

  /** Classic FF6 golden victory sparkle fountain on breaking free. */
  private celebrateBurst(image: Sprite) {
    const colors = [0xfff4a8, 0xf4c842, 0xffe078, 0xffffff];
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI * 0.9 + (i / 9) * Math.PI * 0.8;
      const star = this.scene.add
        .rectangle(image.x, image.y - 20, i % 2 ? 3 : 2, i % 2 ? 3 : 2, colors[i % colors.length])
        .setDepth(image.y + 4740);
      this.scene.tweens.add({
        targets: star,
        x: star.x + Math.cos(ang) * (10 + (i % 3) * 5),
        y: star.y + Math.sin(ang) * (12 + (i % 4) * 3) - 6,
        alpha: 0,
        duration: 520 + i * 40,
        ease: "Cubic.easeOut",
        onComplete: () => star.destroy(),
      });
    }
  }

  pass(giver: string | undefined, taker: string, what: "coin" | "goods", ms: number, elapsed: number, origin?: { x: number; y: number }) {
    const from = giver && this.view.entityAt(giver), to = this.view.entityAt(taker);
    const start = from || origin;
    if (!start || !to) return;
    const facing = facingFromStep(to.x - start.x, to.y - start.y, 1);
    const give = what === "coin" ? "pay" : "give";
    const hands = (id: string | undefined, pose: "give" | "pay" | "receive", dir: number) => [0, 1, 2, 3].map(f =>
      id ? this.view.handAt(id, pose, dir, f) : { x: 0, y: -6 });
    const a = hands(giver, give, facing), b = hands(taker, "receive", (facing + 4) % 8);
    if (!a[0] || !b[0]) return;
    const x0 = start.x, y0 = start.y, x1 = to.x, y1 = to.y;
    const g = this.scene.add.graphics().setVisible(false);
    if (what === "coin") {
      g.fillStyle(0x8a6418, 1).fillRect(-1, -1, 3, 3);
      g.fillStyle(0xe8c050, 1).fillRect(-1, -1, 2, 2);
      g.fillStyle(0xfff4c0, 1).fillRect(-1, -1, 1, 1);
    } else {
      g.fillStyle(0x5a3e22, 1).fillRect(-2, -2, 5, 4);
      g.fillStyle(0xb08a58, 1).fillRect(-2, -2, 4, 3);
      g.fillStyle(0xd8b884, 1).fillRect(-1, -2, 2, 1);
    }
    const state = { t: Math.min(1, elapsed / ms) };
    this.scene.tweens.add({
      targets: state, t: 1, duration: Math.max(1, ms - elapsed),
      onUpdate: () => {
        const t = state.t, f = Math.min(3, Math.floor(4 * t));
        const withinReach = (!from || from.active) && to.active && Math.hypot(start.x - x0, start.y - y0, to.x - x1, to.y - y1) < 8;
        g.setVisible(withinReach && t >= 0.25 && t < 0.82);
        const u = Phaser.Math.Clamp((t - 0.53) / 0.18, 0, 1);
        const h = a[f]!, k = b[f]!;
        const ax = start.x + h.x, ay = start.y + h.y - 1;
        g.setPosition(Math.round(ax + (to.x + k.x - ax) * u), Math.round(ay + (to.y + k.y - ay) * u - Math.sin(Math.PI * u) * 1.5))
          .setDepth(Math.max(start.y, to.y) + 4600);
      },
      onComplete: () => g.destroy(),
    });
  }

  /** A small speech bubble with one glyph in it: pops in, sits, fades. */
  private mark(
    g: Phaser.GameObjects.Graphics,
    image: Sprite,
    mark: { glyph: keyof typeof GLYPHS; color: number },
    age: number,
    left: number,
  ) {
    const pop = Math.min(1, age / 140);
    // Past full size and back: the overshoot is what makes it a pop.
    const scale =
      pop < 1 ? pop * 1.25 : 1 + 0.25 * Math.max(0, 1 - (age - 140) / 90);
    const x = Math.round(image.x + 5),
      y = Math.round(image.y - (beast(image) ? image.displayHeight * image.originY - 2 : HEAD));
    g.clear()
      .setPosition(x, y)
      .setScale(scale)
      .setAlpha(Math.min(1, left / 160))
      .setDepth(image.y + 4700);
    g.fillStyle(CUE_BUBBLE.shell, 1).fillRoundedRect(-6, -12, 11, 12, 3);
    g.fillTriangle(-4, -1, -1, -1, -5, 3);
    g.fillStyle(CUE_BUBBLE.fill, 1).fillRoundedRect(-5, -11, 9, 10, 2);
    g.fillTriangle(-3, -2, -1, -2, -4, 1);
    g.fillStyle(mark.color, 1);
    GLYPHS[mark.glyph].forEach((row, r) => {
      for (let c = 0; c < 5; c++)
        if (row & (1 << (4 - c))) g.fillRect(-3 + c, -10 + r, 1, 1);
    });
  }

  angry(actors: readonly Pick<Actor, "id" | "trust" | "wronged" | "dead">[]) {
    const visible = new Set<string>();
    for (const actor of actors) {
      if (actor.dead || actor.wronged === undefined || actor.trust >= 0) continue;
      const image = this.view.entityAt(actor.id);
      if (!image?.active || !image.visible) continue;
      visible.add(actor.id);
      let g = this.angerMarks.get(actor.id);
      if (!g) this.angerMarks.set(actor.id, g = this.scene.add.graphics());
      const mark = actor.trust <= -4 ? CUE_MARKS.fury! : CUE_MARKS.anger!;
      this.mark(g, image, mark, 1000, Infinity);
      g.setVisible(!this.playing.get(actor.id)?.mark);
    }
    for (const [id, g] of this.angerMarks) {
      if (visible.has(id)) continue;
      g.destroy();
      this.angerMarks.delete(id);
    }
  }

  /** Anyone asleep in view breathes out a drifting z. */
  sleeping(ids: readonly string[], time: number) {
    if (!ids.length) {
      this.zs?.destroy();
      this.zs = undefined;
      return;
    }
    const g = (this.zs ??= this.scene.add.graphics()).clear();
    for (const id of ids) {
      const image = this.view.entityAt(id);
      if (!image) continue;
      g.setDepth(image.y + 4700);
      const t = (((time / 1600) % 1) + 1) % 1;
      const x = Math.round(image.x + 4 + t * 5),
        y = Math.round(image.y - HEAD - t * 9);
      g.fillStyle(0xf0e6cf, 1 - t);
      g.fillRect(x, y, 3, 1)
        .fillRect(x + 1, y + 1, 1, 1)
        .fillRect(x, y + 2, 3, 1);
    }
  }

  dispose() {
    for (const who of [...this.playing.keys()]) this.stop(who);
    this.queued.clear();
    this.recoils.clear();
    for (const g of this.angerMarks.values()) g.destroy();
    this.angerMarks.clear();
    this.zs?.destroy();
    this.zs = undefined;
  }
}
