import type { VehicleFrame } from "./vehicles";
import Phaser from "phaser";
import { tramPart, tramTrackCell, type TramCar, type TramCorridor } from "../core/trams";
import { SHADOW, SHADOW_CONTACT, SNOW_SHADOW } from "./shadow-style";

type Image = Phaser.GameObjects.Image;
type Entry = {
  body: Image;
  shade: Image;
  pane?: Image;
  halo?: Image;
  beam?: Phaser.GameObjects.Triangle;
  frame: string;
  shadeKey: string;
};

function tramShadowTexture(
  scene: Phaser.Scene,
  w: number,
  h: number,
  cast: readonly [number, number],
  opacity: number,
) {
  const bw = Math.max(12, Math.round(w));
  const bh = Math.max(10, Math.round(h));
  const dx = opacity > 0 ? Math.round(cast[0] * 12) : 0;
  const dy = opacity > 0 ? Math.round(cast[1] * 12) : 0;
  const alpha = Math.round(Math.max(0, Math.min(1, opacity)) * 255);
  const key = `tram-shadow:${bw}x${bh}:${dx},${dy}:${alpha}`;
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
  const inside = (px: number, py: number) => {
    const nx = Math.abs(px + 0.5 - rx) / rx, ny = Math.abs(py + 0.5 - ry) / ry;
    return nx <= 1 && ny <= 1 && nx + ny <= 1.82;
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
        if (inside(px, py)) put(px + dx - x0, py + dy - y0, SHADOW, alpha);
  }
  for (let py = 0; py < bh; py++)
    for (let px = 0; px < bw; px++) {
      if (!inside(px, py)) continue;
      const core = py > 0 && py < bh - 1 && px > 1 && px < bw - 2;
      put(px - x0, py - y0, SHADOW_CONTACT, core ? 132 : 96);
    }
  ctx.putImageData(img, 0, 0);
  tex.refresh();
  return { key, ox, oy };
}

export interface TramRenderOptions {
  stage?: VehicleFrame[];
  corridors: TramCorridor[];
  cars: TramCar[];
  electric: boolean;
  view: Phaser.Geom.Rectangle;
  tint: number;
  lamps: number;
  lit: boolean;
  cast: readonly [number, number];
  shadowOpacity: number;
  snow: boolean;
  lift: (x: number, y: number) => number;
}

/** Streetcars in motion on grooved city rails, plus subtle overhead catenary
 * wires for electric systems. */
export class TramLayer {
  private entries = new Map<number, Entry>();
  private wires: Phaser.GameObjects.Graphics[] = [];
  private wireKey = "";

  constructor(
    private scene: Phaser.Scene,
    private texture: (frame: string) => string,
  ) {}

  update(o: TramRenderOptions) {
    this.syncWires(o.corridors, !o.stage && o.electric, o.cars[0]?.key ? tramPart(o.cars[0].key).height - 7 : 47);
    const seen = new Set<number>();

    for (const c of o.cars) {
      const part = tramPart(c.key);
      const alongX = c.corridor.axis === "x";
      const wx = c.x * 16;
      const wy = c.y * 16;
      const padX = alongX ? part.length + 48 : 64;
      const padY = alongX ? 96 : part.topHeight + 48;
      if (wx < o.view.x - padX || wx > o.view.right + padX || wy < o.view.y - padY || wy > o.view.bottom + padY)
        continue;
      const turn = ((Math.floor(c.rolled / 8) % 4) + 4) % 4;
      const frame = alongX
        ? `train-tram-${c.key}-${turn}`
        : `train-tram-${c.key}-top-${c.dir > 0 ? "s" : "n"}`;
      if (o.stage) {
        o.stage.push({ id: `tram-${c.id}`, frame, x: c.x, y: c.y, flip: alongX && c.dir < 0 });
        continue;
      }
      seen.add(c.id);
      const lift = o.lift(wx, wy);
      const glowFrame = alongX
        ? `train-tram-${c.key}-glow`
        : `${frame}-glow`;

      const sw = alongX ? part.length - 4 : part.width;
      const sh = alongX ? 14 : part.topLength - 2;
      const shadow = tramShadowTexture(this.scene, sw, sh, o.cast, o.shadowOpacity);

      let e = this.entries.get(c.id);
      const tex = this.texture(frame);
      if (!e) {
        const body = this.scene.add.image(0, 0, tex, frame).setOrigin(0.5, 1);
        const shade = this.scene.add.image(0, 0, shadow.key).setOrigin(shadow.ox, shadow.oy);
        e = { body, shade, frame, shadeKey: shadow.key };
        this.entries.set(c.id, e);
      } else {
        if (e.frame !== frame || e.body.texture.key === "__DEFAULT") {
          e.frame = frame;
          e.body.setTexture(tex, frame);
        }
        if (e.shadeKey !== shadow.key) {
          e.shadeKey = shadow.key;
          e.shade.setTexture(shadow.key).setOrigin(shadow.ox, shadow.oy);
        }
      }

      const drawX = Math.round(wx);
      const drawY = Math.round((alongX ? wy + 7 : wy + part.topLength / 2) - lift);
      const depth = alongX ? wy + 6 : wy + part.topLength / 2 - 2;
      const ready = tex !== "__DEFAULT";
      e.body
        .setPosition(drawX, drawY)
        .setFlipX(alongX && c.dir < 0)
        .setTint(o.tint)
        .setDepth(depth)
        .setVisible(ready);

      if (o.snow) e.shade.setTintFill(SNOW_SHADOW);
      else e.shade.clearTint();
      e.shade
        .setPosition(Math.round(wx), Math.round(wy + (alongX ? 3 : 2) - lift))
        .setDepth(alongX ? wy - 6 : wy - part.topLength / 2 - 4)
        .setVisible(ready);

      // Night interior window glow (same two-layer pane + ADD halo pattern as TrainLayer).
      if (o.lamps > 0) {
        if (!e.pane || !e.halo) {
          const mk = () => this.scene.add.image(0, 0, this.texture(glowFrame), glowFrame).setOrigin(0.5, 1);
          e.pane = mk();
          e.halo = mk().setBlendMode(Phaser.BlendModes.ADD).setDepth(19001);
        }
        for (const [layer, alpha, d] of [
          [e.pane, o.lamps, depth + 0.2],
          [e.halo, o.lamps * 0.42, 19001],
        ] as const) {
          if (layer.frame.name !== glowFrame || layer.texture.key === "__DEFAULT")
            layer.setTexture(this.texture(glowFrame), glowFrame);
          layer
            .setPosition(drawX, drawY)
            .setFlipX(alongX && c.dir < 0)
            .setAlpha(alpha)
            .setDepth(d)
            .setVisible(true);
        }
      } else {
        e.pane?.setVisible(false);
        e.halo?.setVisible(false);
      }

      // Soft additive headlamp cone on dark streets.
      if (o.lit) {
        e.beam ??= this.scene.add.triangle(0, 0, 0, 0, 0, 0, 0, 0, 0xffe9a8, 0.14).setOrigin(0).setBlendMode("ADD");
        const far = 76;
        const ux = alongX ? c.dir : 0, uy = alongX ? 0 : c.dir;
        const noseX = wx + ux * (part.length / 2), noseY = wy - lift + uy * (part.topLength / 2);
        e.beam
          .setTo(
            noseX,
            noseY,
            noseX + ux * far - uy * 26,
            noseY + uy * far + ux * 20,
            noseX + ux * far + uy * 26,
            noseY + uy * far - ux * 20,
          )
          .setDepth(alongX ? wy - 4 : wy - part.topLength / 2 - 2)
          .setVisible(true);
      } else {
        e.beam?.setVisible(false);
      }
    }

    for (const [id, e] of this.entries) {
      if (seen.has(id)) continue;
      e.body.destroy();
      e.shade.destroy();
      e.pane?.destroy();
      e.halo?.destroy();
      e.beam?.destroy();
      this.entries.delete(id);
    }
  }

  /** Draw crisp 1px overhead trolley wires and periodic cross-span supports
   * directly over electric tram corridors, aligned to the pantograph height. */
  private syncWires(corridors: TramCorridor[], electric: boolean, wireOffset: number) {
    const sig = electric
      ? `${wireOffset}:${corridors.map((c) => `${c.id}:${c.lo}-${c.hi}`).join("|")}`
      : "";
    if (sig === this.wireKey) return;
    this.wireKey = sig;
    for (const g of this.wires) g.destroy();
    this.wires = [];
    if (!electric || !corridors.length) return;

    for (const c of corridors) {
      const g = this.scene.add.graphics();
      const tracks = [tramTrackCell(c, 1) * 16, tramTrackCell(c, -1) * 16];
      const tLo = Math.min(tracks[0], tracks[1]) - 10, tHi = Math.max(tracks[0], tracks[1]) + 10;
      const a0 = c.lo * 16, a1 = (c.hi + 1) * 16;

      if (c.axis === "x") {
        // Depth just above streetcars on this avenue, so buildings on the south side still rise in front cleanly.
        g.setDepth((c.edge + c.span / 2) * 16 + 34);
        g.lineStyle(1, 0x262c36, 0.22);
        for (let vx = a0 + 48; vx < a1 - 32; vx += 160) {
          g.lineBetween(vx, tLo - wireOffset, vx, tHi - wireOffset);
        }
        g.lineStyle(1, 0x262c36, 0.36);
        for (const ty of tracks) {
          g.lineBetween(a0, ty - wireOffset, a1, ty - wireOffset);
        }
      } else {
        g.setDepth(18400);
        g.lineStyle(1, 0x262c36, 0.2);
        for (let vy = a0 + 48; vy < a1 - 32; vy += 160) {
          g.lineBetween(tLo, vy - wireOffset, tHi, vy - wireOffset);
        }
        g.lineStyle(1, 0x262c36, 0.32);
        for (const tx of tracks) {
          g.lineBetween(tx, a0 - wireOffset, tx, a1 - wireOffset);
        }
      }
      this.wires.push(g);
    }
  }

  dispose() {
    for (const e of this.entries.values()) {
      e.body.destroy();
      e.shade.destroy();
      e.pane?.destroy();
      e.halo?.destroy();
      e.beam?.destroy();
    }
    this.entries.clear();
    for (const g of this.wires) g.destroy();
    this.wires = [];
    this.wireKey = "";
  }
}
