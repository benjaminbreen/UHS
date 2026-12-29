import type { Direction, TopographySample } from "../../core/topography";

/** One altitude step in model units; a tile is one unit wide. */
export const TIER = 1.25;
const UP: Record<Direction, [number, number]> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const key = (x: number, z: number) => (x + 32768) * 65536 + (z + 32768);

/** The game's own height at a point: tiles, and straight ramps between them. */
export function elevation(sample: TopographySample, x: number, z: number) {
  const tx = Math.floor(x), tz = Math.floor(z), c = sample(tx, tz);
  if (!c) return 0;
  const fx = x - tx, fz = z - tz;
  return (c.height + (c.ramp ? { n: 1 - fz, e: fx, s: fz, w: 1 - fx }[c.ramp] : 0)) * TIER;
}

/**
 * The same heights with their steps drawn as smooth lines. Each step is the half-way line of a blurred
 * map of what stands at least that high, so tile corners round off, staircases straighten, and the
 * ground, the rock face and the coping can all be laid to one curve.
 */
export class Relief {
  private high = new Map<number, number>();
  private plain = new Map<number, boolean>();
  private tight = new Map<number, number>();
  constructor(private sample: TopographySample) {}
  at(x: number, z: number) {
    const k = key(x, z);
    let h = this.high.get(k);
    if (h === undefined) { if (this.high.size > 60000) { this.high.clear(); this.plain.clear(); this.tight.clear(); } this.high.set(k, (h = this.sample(x, z)?.height ?? 0)); }
    return h;
  }
  /** Nothing within a tile of this one stands higher or lower. */
  level(x: number, z: number) {
    const k = key(x, z);
    let p = this.plain.get(k);
    if (p === undefined) {
      const h = this.at(x, z);
      p = !this.sample(x, z)?.ramp;
      for (let j = -1; j <= 1 && p; j++) for (let i = -1; i <= 1; i++) if (this.at(x + i, z + j) !== h || this.sample(x + i, z + j)?.ramp) { p = false; break; }
      this.plain.set(k, p);
    }
    return p;
  }
  /** Ramps and one-tile ledges must keep their tile's width, so they are blurred less. */
  private snug(x: number, z: number, tier: number) {
    const k = key(x, z) * 16 + tier;
    let v = this.tight.get(k);
    if (v === undefined) {
      const up = (i: number, j: number) => this.at(x + i, z + j) >= tier, me = up(0, 0);
      v = +((up(1, 0) !== me && up(-1, 0) !== me) || (up(0, 1) !== me && up(0, -1) !== me));
      for (let j = -1; j <= 1 && !v; j++) for (let i = -1; i <= 1; i++) if (this.sample(x + i, z + j)?.ramp) { v = 1; break; }
      this.tight.set(k, v);
    }
    return v;
  }
  /** Above one half where the ground stands at `tier` or higher. */
  field(tier: number, x: number, z: number) {
    const cx = Math.floor(x), cz = Math.floor(z), fx = x - cx - 0.5, fz = z - cz - 0.5;
    const wide = (f: number, i: number) => (i ? 0.5 * (0.5 + i * f) ** 2 : 0.75 - f * f), near = (f: number, i: number) => Math.max(0, 1 - Math.abs(i - f));
    let soft = 0, hard = 0, snug = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const v = +(this.at(cx + i, cz + j) >= tier), t = near(fx, i) * near(fz, j);
      soft += v * wide(fx, i) * wide(fz, j);
      hard += v * t;
      snug += this.snug(cx + i, cz + j, tier) * t;
    }
    return soft + (hard - soft) * Math.min(1, snug * 1.5);
  }
  private grad = [0, 0];
  private slope(tier: number, x: number, z: number) {
    const e = 0.04;
    this.grad[0] = (this.field(tier, x + e, z) - this.field(tier, x - e, z)) / (2 * e);
    this.grad[1] = (this.field(tier, x, z + e) - this.field(tier, x, z - e)) / (2 * e);
    return this.grad;
  }
  /** Slides a point near a step onto its line. `n` faces downhill. */
  onLine(tier: number, x: number, z: number, out: [number, number]) {
    const x0 = x, z0 = z;
    let nx = out[0], nz = out[1];
    for (let i = 0; i < 5; i++) {
      const [gx, gz] = this.slope(tier, x, z), g = gx * gx + gz * gz;
      if (g < 0.02) break;
      const s = Math.max(-0.3, Math.min(0.3, (this.field(tier, x, z) - 0.5) / Math.sqrt(g))) / Math.sqrt(g);
      x -= gx * s; z -= gz * s;
      nx = -gx / Math.sqrt(g); nz = -gz / Math.sqrt(g);
    }
    if (Math.hypot(x - x0, z - z0) > 0.62) return { x: x0, z: z0, nx: out[0], nz: out[1] };
    return { x, z, nx, nz };
  }
  /** Whether a point lies in the band the rock and its coping stand in. */
  rocky(x: number, z: number) {
    const tx = Math.floor(x), tz = Math.floor(z);
    if (this.level(tx, tz)) return false;
    let lo = Infinity, hi = -Infinity;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const h = this.at(tx + i, tz + j); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    for (let k = lo + 1; k <= hi; k++) if (Math.abs(this.field(k, x, z) - 0.5) < 0.31) return true;
    return false;
  }
  private skirts = new Map<number, number>();
  /** How high the ground is banked against natural rock beside a tile: sand drifts deepest, and nothing piles against a wall. */
  private skirt(x: number, z: number) {
    const k = key(x, z);
    let v = this.skirts.get(k);
    if (v === undefined) {
      if (this.skirts.size > 60000) this.skirts.clear();
      const c = this.sample(x, z), h = this.at(x, z);
      v = c?.surface === "sand" ? 0.52 : c?.surface === "gravel" ? 0.36 : 0.12;
      for (let j = -1; j <= 1 && v; j++) for (let i = -1; i <= 1; i++) { const o = this.sample(x + i, z + j); if (o && (o.ramp || o.edge || o.feature === "paving" || o.field || (o.surface === "water" && o.height <= h))) { v = 0; break; } }
      this.skirts.set(k, v);
    }
    return v;
  }
  /** Nearness to a step above, up to one half at its foot. */
  under(x: number, z: number) {
    const tx = Math.floor(x), tz = Math.floor(z);
    if (this.level(tx, tz)) return 0;
    const f = this.field(this.at(tx, tz) + 1, x, z);
    return f > 0.545 ? 0 : Math.min(0.5, f);
  }
  private loose = new Map<number, boolean>();
  /** Nobody has walled, paved or ramped the step beside this tile. */
  private wild(x: number, z: number) {
    const k = key(x, z);
    let v = this.loose.get(k);
    if (v === undefined) {
      if (this.loose.size > 60000) this.loose.clear();
      v = true;
      for (let j = -1; j <= 1 && v; j++) for (let i = -1; i <= 1; i++) { const o = this.sample(x + i, z + j); if (o && (o.ramp || o.edge || o.feature === "paving")) { v = false; break; } }
      this.loose.set(k, v);
    }
    return v;
  }
  /**
   * Ground height, dropping sharply just behind each line where the rock hides it. The ground's own mesh is too
   * coarse to drop that sharply, so as `mesh` it starts further back, under the turf the cliffs lay over it.
   */
  height(x: number, z: number, mesh = false) {
    const tx = Math.floor(x), tz = Math.floor(z), here = this.at(tx, tz);
    if (this.level(tx, tz)) return here * TIER;
    let lo = here, hi = here;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const h = this.at(tx + i, tz + j); if (h < lo) lo = h; if (h > hi) hi = h; }
    let y = lo;
    const brink = mesh && this.wild(tx, tz) ? 0.68 : 0.545;
    for (let k = lo + 1; k <= hi; k++) if (this.field(k, x, z) > brink) y = k;
    const c = this.sample(tx, tz), fx = x - tx, fz = z - tz;
    if (c?.ramp) y = Math.max(y, here + { n: 1 - fz, e: fx, s: fz, w: 1 - fx }[c.ramp]);
    else for (const [d, [dx, dz]] of Object.entries(UP) as [Direction, [number, number]][]) {
      // The landing at a ramp's head is level right up to it.
      const below = this.sample(tx - dx, tz - dz);
      if (below?.ramp === d && below.height + 1 === here) y = Math.max(y, here);
    }
    if (!c?.ramp && y < hi) {
      const f = this.field(y + 1, x, z);
      if (f > 0.06) {
        const cx = Math.floor(x - 0.5), cz = Math.floor(z - 0.5), qx = x - 0.5 - cx, qz = z - 0.5 - cz, s = (this.skirt(cx, cz) * (1 - qx) + this.skirt(cx + 1, cz) * qx) * (1 - qz) + (this.skirt(cx, cz + 1) * (1 - qx) + this.skirt(cx + 1, cz + 1) * qx) * qz, t = Math.min(1, (f - 0.06) / 0.42);
        return (y + s * t * t * (3 - 2 * t)) * TIER;
      }
    }
    return y * TIER;
  }
}
const kept = new WeakMap<TopographySample, Relief>(), roots = new WeakMap<TopographySample, TopographySample>();
/** A cached copy of part of the world shares the whole world's relief. */
export const sameGround = (copy: TopographySample, of: TopographySample) => { roots.set(copy, of); };
export function reliefOf(sample: TopographySample) {
  const root = roots.get(sample) ?? sample;
  let r = kept.get(root);
  if (!r) kept.set(root, (r = new Relief(root)));
  return r;
}
export { UP };
