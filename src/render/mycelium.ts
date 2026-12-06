import Phaser from "phaser";
import { random } from "../core/random";
import type { Underground } from "../content/ecology/mycorrhiza";

type Pt = { x: number; y: number };
type Kind = "root" | "cord" | "hypha" | "apart";
/** `start` is how far along the web, in pixels from the trunk, the thread begins. */
type Thread = { pts: Pt[]; start: number; kind: Kind; strong?: boolean; phase: number };
type Image = Phaser.GameObjects.Image;

const ROOT = 0x5a3418,
  ROOT_LIGHT = 0xb8844e,
  NODULE = 0xe88a9a,
  ECTO = 0xf2e8c8,
  ARBUSCULAR = 0xc8e4ec,
  SUGAR = 0xffe08a,
  WATER = 0x9ae8ff;
const GROW_MS = 2600;
const PX_PER_M = 8;

/** A selected tree's roots and the fungal web they feed, drawn on the ground
 * under the sprites: roots first, then the fungus spreading out from their
 * tips to the neighbours that share it. Seeded by the tree. */
export class Mycelium {
  private web: Phaser.GameObjects.Graphics;
  private pulses: Phaser.GameObjects.Graphics;
  private threads: Thread[] = [];
  private caps: (Pt & { color: number; at: number })[] = [];
  private nodules: Pt[] = [];
  private reach = 0;
  private farthest = 1;
  private color = ECTO;
  private target?: Image;
  private key = "";
  private since = 0;
  private drawn = -1;

  constructor(scene: Phaser.Scene, depth: number) {
    this.web = scene.add.graphics().setDepth(depth);
    this.pulses = scene.add
      .graphics()
      .setDepth(depth + 0.1)
      .setBlendMode(Phaser.BlendModes.ADD);
  }

  update(
    time: number,
    seed: string,
    key: string,
    tree: Image | undefined,
    report: Underground | undefined,
    at: (x: number, y: number) => Pt,
    still: boolean,
  ) {
    if (!tree || !tree.visible || !report || report.guild === "none") {
      if (this.target) this.hide();
      return;
    }
    this.target = tree;
    // Chunk redraws replace the sprite; the web belongs to the place.
    if (key !== this.key) {
      this.key = key;
      this.drawn = -1;
      this.since = time;
      this.weave(seed, tree, report, at);
    }
    const grown = still ? 1 : Math.min(1, (time - this.since) / GROW_MS);
    if (grown !== this.drawn) this.drawWeb((this.drawn = grown), time - this.since);
    if (!still) this.drawPulses(time, grown);
    else this.pulses.clear();
  }

  private hide() {
    this.target = undefined;
    this.key = "";
    this.drawn = -1;
    this.web.clear().setVisible(false);
    this.pulses.clear().setVisible(false);
  }

  private weave(seed: string, tree: Image, report: Underground, at: (x: number, y: number) => Pt) {
    const foot = { x: Math.round(tree.x), y: Math.round(tree.y) - 2 };
    let n = 0;
    const rand = () => random(seed, "mycelium", foot.x, foot.y, n++);
    this.color = report.guild === "ecto" ? ECTO : ARBUSCULAR;
    const threads: Thread[] = [];
    // The ground is seen at a slant, so everything spreads squashed north-south.
    const out = (p: Pt, a: number, len: number) => ({ x: p.x + Math.cos(a) * len, y: p.y + Math.sin(a) * len * 0.5 });
    const rootLen = Math.min(64, report.rootReach * PX_PER_M * 0.6);
    const tips: { p: Pt; d: number }[] = [];
    const nodules: Pt[] = [];
    const roots = 7 + Math.floor(rand() * 4);
    for (let i = 0; i < roots; i++) {
      const a = (i / roots) * Math.PI * 2 + rand() * 0.5;
      const len = rootLen * (0.55 + rand() * 0.45);
      const tip = out(foot, a, len);
      const pts = wander(foot, tip, rand, 3);
      threads.push({ pts, start: 0, kind: "root", phase: 0 });
      const mid = pts[Math.floor(pts.length / 2)];
      threads.push({ pts: wander(mid, out(mid, a + (rand() < 0.5 ? -0.8 : 0.8), len * 0.4), rand, 1.5), start: pts.length / 2, kind: "root", phase: 0 });
      if (report.fixer)
        for (let k = 0; k < 3; k++) {
          const j = Math.floor(pts.length * (0.3 + rand() * 0.6));
          nodules.push(pts[j]);
        }
      tips.push({ p: tip, d: pts.length });
    }
    const nearestTip = (to: Pt) =>
      tips.reduce((best, t) => (Math.hypot(t.p.x - to.x, t.p.y - to.y) < Math.hypot(best.p.x - to.x, best.p.y - to.y) ? t : best));
    // A thread forks as it grows; a fork starts where its parent has reached.
    const fork = (pts: Pt[], start: number, depth: number, kind: Kind) => {
      if (depth <= 0 || pts.length < 8) return;
      const forks = 1 + Math.floor(rand() * 2);
      for (let k = 0; k < forks; k++) {
        const j = Math.floor(pts.length * (0.25 + rand() * 0.6));
        const p = pts[j];
        const q = pts[Math.min(pts.length - 1, j + 3)];
        const a = Math.atan2((q.y - p.y) * 2, q.x - p.x) + (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 0.7);
        const sub = wander(p, out(p, a, pts.length * (0.25 + rand() * 0.3)), rand, 1.5);
        threads.push({ pts: sub, start: start + j, kind, phase: rand() });
        fork(sub, start + j, depth - 1, kind);
      }
    };
    for (const link of report.links) {
      const to = at(link.x, link.y);
      const from = nearestTip(to);
      const pts = wander(from.p, to, rand, 4 + rand() * 6);
      threads.push({ pts, start: from.d, kind: "cord", strong: link.tree && link.shared === "strong", phase: rand() });
      fork(pts, from.d, link.tree ? 2 : 1, "hypha");
    }
    // Loose threads feeling out into the soil, joined to nothing yet.
    for (const tip of tips)
      for (let k = 0; k < 2; k++) {
        const pts = wander(tip.p, out(tip.p, rand() * Math.PI * 2, 14 + rand() * 26), rand, 2);
        threads.push({ pts, start: tip.d, kind: "hypha", phase: rand() });
        fork(pts, tip.d, 1, "hypha");
      }
    // Trees on the other kind of fungus keep a web of their own.
    for (const p of report.apart.slice(0, 6)) {
      const base = at(p.x, p.y);
      for (let k = 0; k < 5; k++)
        threads.push({ pts: wander(base, out(base, rand() * Math.PI * 2, 8 + rand() * 14), rand, 2), start: 0, kind: "apart", phase: 0 });
    }
    this.threads = threads.filter((t) => t.pts.length > 1);
    this.farthest = Math.max(1, ...this.threads.filter((t) => t.kind !== "apart").map((t) => t.start + t.pts.length));
    this.nodules = nodules;
    this.reach = report.webReach * PX_PER_M;
    const capColors = report.fungi.flatMap((f) => (f.cap ? [Number.parseInt(f.cap.slice(1), 16)] : []));
    this.caps = [];
    if (report.fruiting?.now && capColors.length)
      for (const t of this.threads.filter((t) => t.kind === "cord").slice(0, 6)) {
        const j = Math.floor(t.pts.length * (0.5 + rand() * 0.4));
        this.caps.push({ ...t.pts[j], color: capColors[this.caps.length % capColors.length], at: t.start + j });
      }
  }

  private drawWeb(grown: number, elapsed: number) {
    const g = this.web.clear().setVisible(true);
    const target = this.target!;
    const cx = Math.round(target.x), cy = Math.round(target.y) - 2;
    // Darken the soil the web spans, so the threads read against it.
    const lens = Math.min(1, grown * 3);
    for (const k of [1, 0.8, 0.6, 0.4])
      g.fillStyle(0x1a120c, 0.11 * lens).fillEllipse(cx, cy, this.reach * 2 * k, this.reach * k);
    const roots = Math.min(1, grown * 2.6);
    // The fungus waits for the roots, then runs out as one growing front.
    const front = Math.max(0, grown * 1.35 - 0.3) * this.farthest;
    for (const t of this.threads) {
      if (t.kind === "root") {
        const n = Math.floor(t.pts.length * Math.min(1, roots * 1.3 - (t.start ? 0.3 : 0)));
        for (let i = 0; i < n; i++) {
          const p = t.pts[i];
          const thick = !t.start && i < t.pts.length * 0.4;
          g.fillStyle(ROOT, 1).fillRect(p.x, p.y, thick ? 2 : 1, 1);
          if (thick) g.fillStyle(ROOT_LIGHT, 0.9).fillRect(p.x, p.y - 1, 1, 1);
        }
        continue;
      }
      if (t.kind === "apart") {
        const a = Math.max(0, grown * 2 - 1) * 0.3;
        if (a) for (const p of t.pts) g.fillStyle(this.color === ECTO ? ARBUSCULAR : ECTO, a).fillRect(p.x, p.y, 1, 1);
        continue;
      }
      const n = Math.min(t.pts.length, Math.floor(front - t.start));
      const alpha = t.kind === "cord" ? (t.strong ? 0.8 : 0.6) : 0.4;
      for (let i = 0; i < n; i++) {
        const p = t.pts[i];
        g.fillStyle(this.color, alpha).fillRect(p.x, p.y, 1, 1);
        if (t.strong) g.fillStyle(this.color, 0.3).fillRect(p.x, p.y + 1, 1, 1);
      }
      // The growing tip shows brighter than the thread behind it.
      if (n > 0 && n < t.pts.length) g.fillStyle(0xffffff, 0.9).fillRect(t.pts[n - 1].x, t.pts[n - 1].y, 1, 1);
    }
    if (roots >= 1) for (const p of this.nodules) g.fillStyle(NODULE, 0.95).fillRect(p.x, p.y, 1, 1);
    for (const c of this.caps) {
      if (front < c.at) continue;
      // Each cap pops up after the front has passed, a little at a time.
      const up = Math.min(2, Math.floor((elapsed - (c.at / this.farthest) * GROW_MS * 0.7) / 180));
      if (up < 0) continue;
      g.fillStyle(0xf4ecd8, 1).fillRect(c.x, c.y - up, 1, up + 1);
      g.fillStyle(c.color, 1).fillRect(c.x - 1, c.y - up - 1, 3, 1);
      g.fillStyle(c.color, 1).fillRect(c.x, c.y - up - 2, 1, 1);
    }
  }

  private drawPulses(time: number, grown: number) {
    const g = this.pulses.clear().setVisible(grown >= 1);
    if (grown < 1) return;
    for (const t of this.threads) {
      if (t.kind !== "cord" && !(t.kind === "hypha" && t.pts.length > 18)) continue;
      // Sugar runs out from the tree; water and nutrients run back in.
      for (const [color, dir, speed] of [[SUGAR, 1, 2800], [WATER, -1, 3400]] as const) {
        const f = (time / speed + t.phase + (dir < 0 ? 0.5 : 0)) % 1;
        const i = Math.floor((dir > 0 ? f : 1 - f) * (t.pts.length - 1));
        const p = t.pts[i];
        const a = Math.sin(f * Math.PI) * (t.kind === "cord" ? 1 : 0.6);
        g.fillStyle(color, 0.9 * a).fillRect(p.x, p.y, 1, 1);
        g.fillStyle(color, 0.3 * a).fillRect(p.x - 1, p.y, 3, 1);
      }
    }
  }
}

/** Rasterise a wandering path from a to b: one pixel per step. */
function wander(a: Pt, b: Pt, rand: () => number, sway: number): Pt[] {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const steps = Math.max(2, Math.round(len));
  const nx = -(b.y - a.y) / len,
    ny = (b.x - a.x) / len;
  const f1 = 1 + rand() * 2,
    f2 = 3 + rand() * 4,
    p1 = rand() * 6.3,
    p2 = rand() * 6.3;
  const out: Pt[] = [];
  let last = "";
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const env = Math.sin(t * Math.PI);
    const off =
      env *
      sway *
      (Math.sin(t * f1 * Math.PI + p1) +
        0.35 * Math.sin(t * f2 * Math.PI + p2));
    const x = Math.round(a.x + (b.x - a.x) * t + nx * off);
    const y = Math.round(a.y + (b.y - a.y) * t + ny * off);
    const key = `${x},${y}`;
    if (key !== last) out.push({ x, y });
    last = key;
  }
  return out;
}
