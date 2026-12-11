import type Phaser from "phaser";
import catalog from "../content/graphics/vehicles.generated.json" with { type: "json" };
import { CAR_HEADINGS, CAR_WAYS } from "../core/cars";
import { SHADOW, SHADOW_CONTACT, SNOW_SHADOW } from "./shadow-style";

type Image = Phaser.GameObjects.Image;
type Entry = { car: Image; shade: Image; beams?: Phaser.GameObjects.Triangle; frame: string; shadeKey: string; cx: number; cy: number };
const models = catalog as Record<string, { cells: { x: number }; wide: number }>;

function carShadowTexture(
  scene: Phaser.Scene,
  w: number,
  h: number,
  turned: boolean,
  cast: readonly [number, number],
  opacity: number,
) {
  const bw = Math.max(8, Math.round(w * (turned ? 0.88 : 0.96)));
  const bh = Math.max(6, Math.round(h * (turned ? 0.92 : 1.04)));
  const dx = opacity > 0 ? Math.round(cast[0] * 10) : 0;
  const dy = opacity > 0 ? Math.round(cast[1] * 10) : 0;
  const alpha = Math.round(Math.max(0, Math.min(1, opacity)) * 255);
  const key = `car-shadow:${bw}x${bh}:${turned ? 1 : 0}:${dx},${dy}:${alpha}`;
  const x0 = Math.min(0, dx), y0 = Math.min(0, dy);
  const x1 = Math.max(bw, bw + dx), y1 = Math.max(bh, bh + dy);
  const cw = x1 - x0, ch = y1 - y0;
  const ox = (bw / 2 - x0) / cw, oy = (bh / 2 - y0) / ch;
  if (scene.textures.exists(key)) return { key, ox, oy };
  const tex = scene.textures.createCanvas(key, cw, ch)!;
  const ctx = tex.getContext();
  const img = ctx.createImageData(cw, ch);
  const d = img.data;
  const rx = bw / 2, ry = bh / 2;
  const inShape = (px: number, py: number) => {
    const nx = Math.abs(px + 0.5 - rx) / rx, ny = Math.abs(py + 0.5 - ry) / ry;
    return turned ? nx * nx + ny * ny <= 1 : nx <= 1 && ny <= 1 && nx + ny <= 1.72;
  };
  const put = (x: number, y: number, rgb: readonly [number, number, number], a: number) => {
    if (x < 0 || x >= cw || y < 0 || y >= ch) return;
    const i = (y * cw + x) * 4;
    if (a <= d[i + 3]) return;
    d[i] = rgb[0];
    d[i + 1] = rgb[1];
    d[i + 2] = rgb[2];
    d[i + 3] = a;
  };
  if (alpha > 0) {
    for (let py = 0; py < bh; py++)
      for (let px = 0; px < bw; px++)
        if (inShape(px, py)) put(px + dx - x0, py + dy - y0, SHADOW, alpha);
  }
  for (let py = 0; py < bh; py++)
    for (let px = 0; px < bw; px++) {
      if (!inShape(px, py)) continue;
      const core = py > 0 && py < bh - 1 && px > 1 && px < bw - 2;
      put(px - x0, py - y0, SHADOW_CONTACT, core ? 124 : 92);
    }
  ctx.putImageData(img, 0, 0);
  tex.refresh();
  return { key, ox, oy };
}

export interface CarPose {
  /** `vehicle-<model>-<paint>-<heading>`. */
  frame: string;
  /** The middle of the ground it stands on. */
  x: number;
  y: number;
  tint: number;
  /** Degrees of body roll. */
  roll?: number;
  /** Headlamps on. */
  lit?: boolean;
  dents?: number;
  cast?: readonly [number, number];
  shadowOpacity?: number;
  snow?: boolean;
}

/** Cars that have left their stalls: the one being driven, ones left where
 * they were parked, and the traffic. A stall-parked car is an ordinary object. */
export class CarLayer {
  private entries = new Map<string, Entry>();
  constructor(
    private scene: Phaser.Scene,
    private texture: (frame: string) => string,
  ) {}

  /** Pixels a frame's footprint covers across and down the screen. */
  static plan(frame: string) {
    const [, model, , heading] = /^vehicle-(.+)-(\d+)-([a-z]+)$/.exec(frame) ?? [];
    const m = models[model] ?? { cells: { x: 4.5 }, wide: 1.8 }, long = m.cells.x * 16, wide = m.wide * 16;
    return heading === "e" || heading === "w" ? { w: long, h: wide / 2, turned: false }
      : heading === "n" || heading === "s" ? { w: wide * 1.18, h: long / 2, turned: false }
      : { w: (long + wide) * 0.72, h: (long + wide) * 0.36, turned: true };
  }

  has(id: string) {
    return this.entries.has(id);
  }
  image(id: string) {
    return this.entries.get(id)?.car;
  }

  pose(id: string, o: CarPose, fresh?: (im: Image) => void) {
    let e = this.entries.get(id);
    const plan = CarLayer.plan(o.frame);
    const shadow = carShadowTexture(this.scene, plan.w, plan.h, plan.turned, o.cast ?? [0.06, 0.12], o.shadowOpacity ?? 0.25);
    const tex = this.texture(o.frame);
    if (!e) {
      const car = this.scene.add.image(o.x, o.y, tex, o.frame);
      const shade = this.scene.add.image(o.x, o.y, shadow.key).setOrigin(shadow.ox, shadow.oy);
      e = { car, shade, frame: "", shadeKey: shadow.key, cx: o.x, cy: o.y };
      this.entries.set(id, e);
      fresh?.(car);
    }
    if (e.frame !== o.frame || e.car.texture.key === "__DEFAULT") {
      e.frame = o.frame;
      e.car.setTexture(tex, o.frame);
      // A diagonal stands on the middle of its plan; a square-on frame is kerb-anchored, so place it by its size.
      if (plan.turned) e.car.setOriginFromFrame();
      else e.car.setOrigin(0.5, (e.car.height - 2 - plan.h / 2) / e.car.height);
    }
    if (e.shadeKey !== shadow.key) {
      e.shadeKey = shadow.key;
      e.shade.setTexture(shadow.key).setOrigin(shadow.ox, shadow.oy);
    }
    e.cx = o.x;
    e.cy = o.y;
    const x = Math.round(o.x), y = Math.round(o.y);
    const ready = tex !== "__DEFAULT";
    e.car.setPosition(x, y).setDepth(y + plan.h / 2 + 2).setAngle(o.roll ?? 0).setVisible(ready);
    const worn = Math.min(6, o.dents ?? 0), dim = (c: number) => Math.round(c * (1 - worn * 0.045));
    e.car.setTint(worn ? ((dim((o.tint >> 16) & 255) << 16) | (dim((o.tint >> 8) & 255) << 8) | dim(o.tint & 255)) : o.tint);
    if (o.snow) e.shade.setTintFill(SNOW_SHADOW);
    else e.shade.clearTint();
    e.shade.setPosition(x, y + 2).setDepth(y - plan.h / 2 - 4).setVisible(ready);
    if (o.lit) {
      const facing = Math.max(0, CAR_HEADINGS.indexOf(o.frame.slice(o.frame.lastIndexOf("-") + 1) as "n"));
      const [fx, fy] = CAR_WAYS[facing], n = Math.hypot(fx, fy), ux = fx / n, uy = (fy / n) * 0.5;
      const nose = plan.turned ? plan.w * 0.36 : fx ? plan.w / 2 : plan.h;
      e.beams ??= this.scene.add.triangle(0, 0, 0, 0, 0, 0, 0, 0, 0xffe9a8, 0.16).setOrigin(0).setBlendMode("ADD");
      const ax = x + ux * nose, ay = y + uy * nose, far = 70;
      e.beams.setTo(ax, ay, ax + ux * far - uy * 44, ay + uy * far + ux * 22, ax + ux * far + uy * 44, ay + uy * far - ux * 22);
      e.beams.setDepth(y - plan.h / 2 - 3).setVisible(true);
    } else e.beams?.setVisible(false);
    return e.car;
  }

  sweep(seen: Set<string>) {
    for (const [id, e] of this.entries)
      if (!seen.has(id)) {
        e.car.destroy();
        e.shade.destroy();
        e.beams?.destroy();
        this.entries.delete(id);
      }
  }
  dispose() {
    this.sweep(new Set());
  }
}
