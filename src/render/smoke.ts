import type Phaser from "phaser";
import { gustAt, wind } from "./wind";
import { canvasStat } from "./canvas-stat";

/** Smoke off a roof. One texture, one clock, no tweens: every plume in view is
 * stepped together ten times a second, and a puff's place is a function of the
 * time alone, so scenery can be thrown away and rebuilt without a plume ever
 * jumping. Puffs move on whole pixels and thin out by losing pixels rather
 * than by fading, which is what keeps them pixel art. */
export const SMOKE_KEY = "roof-smoke-3";
export const STEAM_KEY = "industrial-steam-1";
export const STACK_KEY = "industrial-stack-1";
const FRAMES = 8;
const CELL = 21;
const STEAM_CELL = 29;
const STACK_CELL = 25;
const STEP_MS = 65;

export type SmokeKind = "chimney" | "vent" | "fire" | "steam" | "stack";
type Plume = {
  x: number;
  y: number;
  kind: SmokeKind;
  /** 0..1: a banked fire to a cooking one. */
  strength: number;
  seed: number;
  puffs: Phaser.GameObjects.Image[];
};

const hash = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
};

function ensureSheet(
  scene: Phaser.Scene,
  key: string,
  cell: number,
  tones: readonly [string, string, string, string],
  radiusMax: number,
  fourLobe = false,
) {
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, cell * FRAMES, cell)!;
  const ctx = canvas.getContext();
  ctx.clearRect(0, 0, cell * FRAMES, cell);
  // Bayer 4x4: which pixels go first as the puff thins.
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let f = 0; f < FRAMES; f++) {
    const t = f / (FRAMES - 1);
    const r = (fourLobe ? 3.2 : 1.7) + t * radiusMax;
    const thin = Math.max(0, (t - 0.48) / 0.52) * 15;
    const lobes = fourLobe
      ? [
          [0, 0, r],
          [-r * 0.56 * t - 1.5, r * 0.24, r * 0.78],
          [r * 0.58 * t + 1.5, -r * 0.18, r * 0.72],
          [-r * 0.18 * t, -r * 0.44 * t - 1, r * 0.68],
        ]
      : [
          [0, 0, r * 0.92],
          [-r * 0.52 * t - 0.8, r * 0.22, r * 0.76],
          [r * 0.55 * t + 0.8, -r * 0.22, r * 0.72],
          [r * 0.15 * t, -r * 0.48 * t - 0.5, r * 0.58],
        ];
    const c = (cell - 1) / 2;
    const hexRgb = (h: string) => [
      parseInt(h.slice(1, 3), 16),
      parseInt(h.slice(3, 5), 16),
      parseInt(h.slice(5, 7), 16),
    ];
    const rgbTones = tones.map(hexRgb);
    for (let y = 0; y < cell; y++)
      for (let x = 0; x < cell; x++) {
        let best = -1,
          lit = 0;
        for (const [lx, ly, lr] of lobes) {
          const dx = (x - c - lx) / lr,
            dy = (y - c - ly) / lr;
          const d = dx * dx + dy * dy;
          if (d > 1) continue;
          const depth = 1 - d;
          if (depth > best) {
            best = depth;
            lit = -dx * 0.6 - dy * 0.75;
          }
        }
        if (best < 0) continue;
        if (fourLobe && bayer[(y & 3) * 4 + (x & 3)] < thin - best * 6) continue;
        const tone = lit > 0.36 ? 0 : lit > -0.08 ? 1 : lit > -0.5 ? 2 : 3;
        const idx = Math.min(3, tone + (t > 0.72 ? 1 : 0));
        if (fourLobe) {
          ctx.fillStyle = tones[idx];
        } else {
          // Soft feathered pixel rim; temporal dissolve is owned solely by place() alpha.
          const edge = Math.min(1, best * 2.0);
          const alpha = edge > 0.56 ? 0.92 : edge > 0.24 ? 0.58 : 0.28;
          const [rr, gg, bb] = rgbTones[idx];
          ctx.fillStyle = `rgba(${rr},${gg},${bb},${alpha})`;
        }
        ctx.fillRect(f * cell + x, y, 1, 1);
      }
    canvas.add(String(f), 0, f * cell, 0, cell, cell);
  }
  canvas.refresh();
  return key;
}

/** Eight frames of one puff's life: a tight bright knot, swelling, then
 * thinning softly into sunlit wisps. Lit from the upper left like everything else. */
export function ensureSmoke(scene: Phaser.Scene, kind: SmokeKind = "chimney") {
  if (kind === "steam") {
    return ensureSheet(
      scene,
      STEAM_KEY,
      STEAM_CELL,
      ["#f5f4ee", "#dde2e8", "#bcc4ce", "#98a3b2"],
      7.6,
      true,
    );
  }
  if (kind === "stack") {
    return ensureSheet(
      scene,
      STACK_KEY,
      STACK_CELL,
      ["#a49e98", "#807a78", "#5f5b5e", "#444148"],
      6.6,
      true,
    );
  }
  return ensureSheet(
    scene,
    SMOKE_KEY,
    CELL,
    ["#f4efe4", "#dcd7cb", "#bebdc0", "#9ba0aa"],
    5.8,
    false,
  );
}

const managers = new WeakMap<
  Phaser.Scene,
  { plumes: Set<Plume>; step: number }
>();

/** Start a plume at a world pixel. Returns its sprites so the caller can own
 * their lifetime; a plume whose sprites are destroyed drops itself. */
export function addPlume(
  scene: Phaser.Scene,
  x: number,
  y: number,
  kind: SmokeKind,
  strength: number,
  depth: number,
  tint: number,
) {
  const key = ensureSmoke(scene, kind);
  let manager = managers.get(scene);
  if (!manager) {
    manager = { plumes: new Set(), step: -1 };
    managers.set(scene, manager);
    const m = manager;
    const update = (time: number) => {
      const step = Math.floor(time / STEP_MS);
      if (step === m.step) return;
      m.step = step;
      const view = scene.cameras.main.worldView;
      const air = wind();
      let drawn = 0;
      for (const plume of m.plumes) {
        if (!plume.puffs[0]?.scene) {
          m.plumes.delete(plume);
          continue;
        }
        const seen =
          !view.width ||
          (plume.x > view.x - 90 &&
            plume.x < view.right + 90 &&
            plume.y > view.y - 10 &&
            plume.y < view.bottom + 110);
        if (!seen) {
          for (const puff of plume.puffs) puff.setVisible(false);
          continue;
        }
        drawn++;
        place(plume, step * STEP_MS, air);
      }
      canvasStat(scene.game.canvas, "plumes", drawn);
    };
    scene.events.on("update", update);
    scene.events.once("shutdown", () => {
      scene.events.off("update", update);
      m.plumes.clear();
      managers.delete(scene);
    });
  }
  const count =
    kind === "steam" || kind === "stack" || kind === "fire"
      ? 9
      : kind === "chimney"
        ? 6
        : 7;
  const puffs = Array.from({ length: count }, () =>
    scene.add
      .image(x, y, key, "0")
      .setDepth(depth)
      .setTint(tint)
      .setVisible(false),
  );
  const plume: Plume = {
    x,
    y,
    kind,
    strength,
    seed: hash(Math.round(x), Math.round(y)),
    puffs,
  };
  manager.plumes.add(plume);
  place(plume, Math.max(0, manager.step) * STEP_MS, wind());
  return puffs;
}

function place(
  plume: Plume,
  time: number,
  air: { angle: number; strength: number },
) {
  const heavy = plume.kind === "steam" || plume.kind === "stack";
  // An open fire is a stack with no chimney: quick, and it keeps going up.
  const chimney = plume.kind === "chimney" || plume.kind === "fire" || heavy;
  // Cooling towers & tall factory stacks billow slower, wider, and much higher.
  const period =
    plume.kind === "steam"
      ? 5400
      : plume.kind === "stack"
        ? 5000
        : plume.kind === "fire"
          ? 3600
          : chimney
            ? 4300
            : 6200;
  const height =
    plume.kind === "steam"
      ? 116
      : plume.kind === "stack"
        ? 106
        : plume.kind === "fire"
          ? 58
          : chimney
            ? 66
            : 50;
  const n = plume.puffs.length;
  const gust = gustAt(time, plume.x, plume.y, plume.seed * 6.28);
  const lean =
    Math.cos(air.angle) * ((heavy ? 18 : 8) + air.strength * (heavy ? 76 : 58)) * (1 + gust * 0.35);
  // A banked fire sends up every other puff; industrial stacks run full bore.
  const every = !heavy && plume.strength < 0.5 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const puff = plume.puffs[i];
    if (i % every) {
      puff.setVisible(false);
      continue;
    }
    const t = (time / period + i / n + plume.seed) % 1;
    // Quick off the fire, slowing as it cools; the lean grows with height.
    const up = 1 - (1 - t) * (1 - t);
    const curl =
      Math.sin(t * (plume.kind === "fire" ? 8.8 : 7.2) + plume.seed * 40 + i) *
      (heavy ? 3 + t * 9 : plume.kind === "fire" ? 1.8 + t * 5.2 : chimney ? 1.5 + t * 4 : 3 + t * 7);
    const peak = plume.kind === "steam" ? 0.92 : heavy ? 0.85 : plume.kind === "fire" ? 0.82 : chimney ? 0.78 : 0.66;
    const env = heavy
      ? (t < 0.08 ? 0.55 : t < 0.72 ? peak : 0.5)
      : peak * Math.min(1, t / 0.14) * (1 - t * t * 0.82);
    puff
      .setVisible(true)
      .setPosition(
        Math.round(plume.x + lean * t * Math.sqrt(t) + curl),
        Math.round(plume.y - 3 - up * height),
      )
      .setFrame(
        String(
          Math.min(FRAMES - 1, Math.floor(t * FRAMES) + (chimney ? 0 : 1)),
        ),
      )
      .setAlpha(Math.max(0.08, env));
  }
}
