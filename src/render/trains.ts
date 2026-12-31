import type { VehicleFrame } from "./vehicles";
import Phaser from "phaser";
import { ensureSmoke } from "./smoke";
import { wind } from "./wind";
import {
  DAY,
  stopAt,
  timetable,
  trackCentre,
  trainPart,
  trainsAt,
  type Railway,
  type Run,
  type TrainState,
} from "../world/v3/railway";
import type { WorldSetting } from "../content/geography/types";
import { gameAudio } from "../audio/director";
import { railway as railSounds } from "../audio/sfx";

type Puff = { image: Phaser.GameObjects.Image; born: number; x: number; y: number; drift: number; life: number };

/** The trains on a town's line, drawn from the timetable at the drawn clock.
 * Nothing here is simulated: a train is where its working says it is at this
 * second, so a scene rebuilt mid-journey picks it up where it was. */
export class TrainLayer {
  private cars = new Map<string, Phaser.GameObjects.Image>();
  /** Lit windows and lamps: a pane over the car, a halo over the night. */
  private glows = new Map<string, { pane: Phaser.GameObjects.Image; halo: Phaser.GameObjects.Image }>();
  private lamps = 0;
  private heard = -1;
  private ear = { x: 0, y: 0 };
  private runs = new Map<string, Run[]>();
  private puffs: Puff[] = [];
  private lastPuff = new Map<string, number>();
  private warnedAt = new Map<string, number>();
  constructor(
    private scene: Phaser.Scene,
    private texture: (frame: string) => string,
  ) {}

  update(
    lines: { key: string; line: Railway; radius: number }[],
    setting: WorldSetting | undefined,
    seed: string,
    clock: number,
    now: number,
    view: Phaser.Geom.Rectangle,
    tint: number,
    freeze: boolean,
    lamps: number,
    ear: { x: number; y: number },
    people: readonly { x: number; y: number }[] = [],
    stage?: VehicleFrame[],
  ) {
    this.lamps = lamps;
    this.ear = ear;
    const seen = new Set<string>();
    let bestNear = 0, bestPan = 0, bestSpeed = 0, bestSteam = false, bestApproach = 0;
    if (setting)
      for (const { key, line } of lines) {
        let runs = this.runs.get(key);
        if (!runs) this.runs.set(key, (runs = timetable(seed, key, setting, line)));
        const active = trainsAt(line, runs, clock);
        for (const train of active) {
          this.drawTrain(line, train, seen, view, tint, now, freeze, stage);
          if (freeze || train.speed <= 0.01) continue;
          const across = trackCentre(line, train.run.track);
          const alongX = line.axis === "x";
          const totalLen = train.run.cars.reduce((s, k) => s + (trainPart(train.run.set, k)?.length ?? 100) / 16, 0);
          const tail = train.head - train.run.dir * totalLen;
          const lo = Math.min(train.head, tail), hi = Math.max(train.head, tail);
          const earAlong = alongX ? ear.x : ear.y;
          const nearAlong = Math.max(lo, Math.min(hi, earAlong));
          const tx = alongX ? nearAlong : across;
          const ty = alongX ? across : nearAlong;
          const dx = tx - ear.x, dy = ty - ear.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 56) {
            const near = Math.max(0, 1 - dist / 56);
            if (near > bestNear) {
              bestNear = near;
              bestPan = Math.max(-1, Math.min(1, dx / 22));
              bestSpeed = Math.min(1, train.speed / Math.max(0.25, train.run.speed));
              bestSteam = trainPart(train.run.set, "loco")?.kind === "steam";
              const vx = alongX ? train.run.dir : 0;
              const vy = alongX ? 0 : train.run.dir;
              bestApproach = dist > 0.3 ? -(dx * vx + dy * vy) / dist : 0;
            }
          }
          // Urgent warning horn/whistle if anyone stands on the tracks ahead of the approaching locomotive.
          const lastWarn = this.warnedAt.get(train.run.id) ?? -1e9;
          if (now - lastWarn > 3500) {
            const danger = people.some((pt) => {
              const pAlong = alongX ? pt.x : pt.y;
              const pAcross = alongX ? pt.y : pt.x;
              if (Math.abs(pAcross - across) > 1.4) return false;
              const ahead = (pAlong - train.head) * train.run.dir;
              return ahead > 1 && ahead < 18;
            });
            if (danger) {
              this.warnedAt.set(train.run.id, now);
              const steam = trainPart(train.run.set, "loco")?.kind === "steam";
              const wNear = Math.max(0.25, Math.min(1, 1 - dist / 48));
              const wPan = Math.max(-1, Math.min(1, dx / 22));
              void gameAudio()?.sound(steam ? railSounds.whistle(wNear) : railSounds.horn(wNear), "train-warn", wPan, 300);
            }
          }
        }
        if (!stage) this.drawSignals(key, line, runs, clock, setting.year, seen, tint);
        if (!freeze) this.listen(line, runs, clock);
      }
    gameAudio()?.setRail(
      bestNear > 0
        ? { train: bestNear, trainPan: bestPan, trainSpeed: bestSpeed, trainSteam: bestSteam, trainApproach: bestApproach }
        : { train: 0, trainPan: 0, trainSpeed: 0, trainSteam: false, trainApproach: 0 },
    );
    this.heard = clock;
    for (const [id, image] of this.cars)
      if (!seen.has(id)) {
        image.destroy();
        this.cars.delete(id);
      }
    for (const [id, glow] of this.glows)
      if (!seen.has(id) || !lamps) {
        glow.pane.destroy();
        glow.halo.destroy();
        this.glows.delete(id);
      }
    this.age(now, tint);
  }

  private drawTrain(
    line: Railway,
    train: TrainState,
    seen: Set<string>,
    view: Phaser.Geom.Rectangle,
    tint: number,
    now: number,
    freeze: boolean,
    stage?: VehicleFrame[],
  ) {
    const { run, head } = train;
    const across = trackCentre(line, run.track) * 16;
    const alongX = line.axis === "x";
    let behind = 0;
    for (const [i, key] of run.cars.entries()) {
      const part = trainPart(run.set, key);
      if (!part) continue;
      const length = part.length;
      // The car's two ends along the line, in world pixels.
      const front = head * 16 - run.dir * behind;
      const back = front - run.dir * length;
      behind += length;
      const lo = Math.min(front, back),
        hi = Math.max(front, back);
      const id = `${run.id}-${i}`;
      const x0 = alongX ? lo : across - part.width / 2;
      const x1 = alongX ? hi : across + part.width / 2;
      const y1 = alongX ? across + 8 : hi;
      const y0 = y1 - (alongX ? part.sideHeight : hi - lo + part.height);
      if (x1 < view.x - 32 || x0 > view.right + 32 || y1 < view.y - 32 || y0 > view.bottom + 200) continue;
      // Wheels turn with the distance run, not the clock, so a standing
      // train's rods stand still.
      const step = part.kind === "steam" ? 23 : 9;
      const turn = ((Math.floor((run.dir * head * 16) / step) % 4) + 4) % 4;
      const frame = alongX
        ? `train-${run.set}-${key}-${turn}`
        : stage || part.kind === "steam"
          ? `train-${run.set}-${key}-top-${run.dir > 0 ? "s" : "n"}`
          : `train-${run.set}-${key}-top`;
      if (stage) {
        const middle = (front + back) / 32;
        const x = alongX ? middle : across / 16, y = alongX ? across / 16 : middle;
        stage.push({ id, frame, x, y, flip: alongX && run.dir < 0 });
        if (part.smoke && !freeze) this.exhaust(id, part.steam, x * 16, y * 16, train.speed, now, undefined, tint);
        continue;
      }
      seen.add(id);
      let image = this.cars.get(id);
      if (!image) {
        image = this.scene.add.image(0, 0, this.texture(frame), frame).setOrigin(0, 1);
        this.cars.set(id, image);
      } else if (image.frame.name !== frame || image.texture.key === "__DEFAULT")
        image.setTexture(this.texture(frame), frame);
      image
        .setPosition(Math.round(alongX ? lo - 1 : x0 - 1), Math.round(y1))
        .setFlipX(alongX && run.dir < 0)
        .setTint(tint)
        .setDepth(alongX ? across + 6 : hi - 2);
      if (this.lamps > 0) this.light(id, image, alongX ? `train-${run.set}-${key}-glow` : `${frame}-glow`);
      if (part.smoke && !freeze) {
        const [sx, sy] = part.smoke;
        // A flipped side view mirrors the chimney about the car's middle; from
        // above it stands a smokebox's length back from the leading end.
        const wx = alongX ? (run.dir > 0 ? lo - 1 + sx : hi - sx) : across;
        const wy = alongX ? y1 - part.sideHeight + sy : run.dir > 0 ? hi - part.height - 12 : lo - part.height + 12;
        this.exhaust(id, part.steam, wx, wy, train.speed, now, image.depth + 1, tint);
      }
    }
  }

  /** A signal at each end of the platform, beside the platform road. Each
   * comes off for a train braking in towards it from beyond and for one about
   * to leave past it; otherwise it stands at danger. */
  private drawSignals(key: string, line: Railway, runs: Run[], clock: number, year: number, seen: Set<string>, tint: number) {
    const p = line.station?.platform;
    if (!p) return;
    const alongX = line.axis === "x";
    const [a, b] = alongX ? [p.x, p.x + p.w] : [p.y, p.y + p.h];
    const across = line.station!.side < 0 ? line.level - 1 : line.level + line.span;
    const day = Math.floor(clock / DAY);
    const kind = year < 1960 ? "sem" : "light";
    for (const [end, along] of [[1, b], [-1, a - 1]] as const) {
      const clear = runs.some((run) => {
        if (!run.dwell) return false;
        return [day - 1, day].some((d) => {
          const t = clock - (d * DAY + run.at);
          return run.dir === end
            ? t >= run.dwell - 20 && t <= run.dwell + 50
            : t >= -170 && t <= -3;
        });
      });
      const id = `${key}-signal-${end}`;
      const frame = `rail-signal-${kind}-${clear ? 1 : 0}`;
      seen.add(id);
      let image = this.cars.get(id);
      if (!image) {
        image = this.scene.add.image(0, 0, this.texture(frame), frame).setOrigin(0.5, 1);
        this.cars.set(id, image);
      } else if (image.frame.name !== frame || image.texture.key === "__DEFAULT") image.setTexture(this.texture(frame), frame);
      const [x, y] = alongX ? [along, across] : [across, along];
      image.setPosition(x * 16 + 8, y * 16 + 15).setTint(tint).setDepth(y * 16 + 12);
      if (this.lamps > 0) this.light(id, image, `${frame}-glow`);
    }
  }

  /** Whistles at the moments the working gives them: the driver's as a
   * stopping train brakes in and as it starts, the guard's just before, a
   * long one from a train running through. Heard only on a clock that ran
   * past the moment, not one that was set over it. */
  private listen(line: Railway, runs: Run[], clock: number) {
    const from = this.heard;
    if (from < 0 || clock <= from || clock - from > 90) return;
    const day = Math.floor(clock / DAY);
    for (const run of runs) {
      const steam = trainPart(run.set, "loco")?.kind === "steam";
      const at = stopAt(line, run);
      const [x, y] = line.axis === "x" ? [at, line.level] : [line.level, at];
      const near = Math.max(0, 1 - Math.hypot(x - this.ear.x, y - this.ear.y) / 60);
      if (!near) continue;
      const pan = Math.max(-1, Math.min(1, (x - this.ear.x) / 30));
      const cues: [number, () => void][] = run.dwell
        ? [
            [run.at - 75, () => void gameAudio()?.sound(steam ? railSounds.whistle(near * 0.6) : railSounds.horn(near * 0.6), "train-whistle", pan)],
            [run.at + run.dwell - 7, () => void gameAudio()?.sound(railSounds.guard(near), "train-guard", pan)],
            [run.at + run.dwell - 1, () => void gameAudio()?.sound(steam ? railSounds.whistle(near) : railSounds.horn(near), "train-whistle", pan)],
          ]
        : [[run.at - 25, () => void gameAudio()?.sound(steam ? railSounds.whistle(near, true) : railSounds.horn(near), "train-whistle", pan)]];
      for (const [t, play] of cues)
        for (const d of [day - 1, day]) {
          const when = d * DAY + t;
          if (when > from && when <= clock) play();
        }
    }
  }

  private light(id: string, image: Phaser.GameObjects.Image, frame: string) {
    let glow = this.glows.get(id);
    if (!glow) {
      const make = () => this.scene.add.image(0, 0, this.texture(frame), frame).setOrigin(0, 1);
      glow = { pane: make(), halo: make().setBlendMode(Phaser.BlendModes.ADD).setDepth(19001) };
      this.glows.set(id, glow);
    }
    for (const [layer, alpha] of [[glow.pane, this.lamps], [glow.halo, this.lamps * 0.45]] as const) {
      if (layer.frame.name !== frame || layer.texture.key === "__DEFAULT") layer.setTexture(this.texture(frame), frame);
      layer.setOrigin(image.originX, image.originY).setPosition(image.x, image.y).setFlipX(image.flipX).setAlpha(alpha);
    }
    glow.pane.setDepth(image.depth + 0.5);
  }

  /** A puff from the chimney: often and hard while working, a lazy wisp
   * when standing. Puffs stay where they were let go, so a moving engine
   * leaves its trail lying along the line behind it. */
  private exhaust(id: string, steam: boolean, x: number, y: number, speed: number, now: number, depth: number | undefined, tint: number) {
    // Four beats a turn of the wheels: slow as it starts, a patter at speed.
    const every = steam ? (speed > 0.03 ? Math.max(110, Math.min(900, 90 / speed)) : 700) : 900;
    const last = this.lastPuff.get(id) ?? 0;
    if (now - last < every) return;
    this.lastPuff.set(id, now);
    if (steam && speed > 0.03) {
      const near = Math.max(0, 1 - Math.hypot(x / 16 - this.ear.x, y / 16 - this.ear.y) / 40);
      const pan = Math.max(-1, Math.min(1, (x / 16 - this.ear.x) / 20));
      if (near > 0) void gameAudio()?.sound(railSounds.chuff(near, Math.min(1, 1.2 - speed)), "train-chuff", pan);
    }
    if (depth === undefined) return;
    const key = ensureSmoke(this.scene);
    const image = this.scene.add.image(x, y, key, "0").setDepth(depth).setTint(tint);
    this.puffs.push({ image, born: now, x, y, drift: (Math.random() - 0.5) * 6, life: steam ? 2600 : 1600 });
  }

  private age(now: number, tint: number) {
    const air = wind();
    const lean = Math.cos(air.angle) * (6 + air.strength * 30);
    this.puffs = this.puffs.filter((p) => {
      const t = (now - p.born) / p.life;
      if (t >= 1) {
        p.image.destroy();
        return false;
      }
      const up = 1 - (1 - t) * (1 - t);
      p.image
        .setPosition(Math.round(p.x + p.drift * t + lean * t), Math.round(p.y - up * 34))
        .setFrame(String(Math.min(7, Math.floor(t * 8))))
        .setAlpha(t < 0.7 ? 0.85 : 0.5)
        .setTint(tint);
      return true;
    });
  }

  dispose() {
    for (const image of this.cars.values()) image.destroy();
    for (const glow of this.glows.values()) {
      glow.pane.destroy();
      glow.halo.destroy();
    }
    this.glows.clear();
    for (const p of this.puffs) p.image.destroy();
    this.cars.clear();
    this.puffs = [];
    this.runs.clear();
  }
}
