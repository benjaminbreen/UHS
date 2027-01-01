/** `dx`,`dy` is the nearest of eight ways; `x`,`y` is the way the thumb really points, one long. */
export type TouchStick = { dx: number; dy: number; x: number; y: number; run: boolean; strength: number };

type Way = [dx: number, dy: number];
/** Half a body's width, in tiles. */
const GIRTH = 0.3;
/** The engine takes its step once the feet are this far from the middle of its tile, so a walk along a seam does not flicker between two. */
const CROSS = 0.62;
/** Past this on the other axis as well, the step is a diagonal one. */
const CORNER = 0.38;

/** The nearest of eight ways to a direction. */
export function eighth(x: number, y: number): Way {
  const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * (Math.PI / 4);
  return [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
}

/**
 * Where the player stands between the engine's tiles. It moves them by any amount and any way, keeps them out of
 * what is shut, and says when they have crossed into another tile or are leaning on something: the engine is asked
 * then, and has the last word.
 */
export class FreeWalk {
  vx = 0;
  vy = 0;
  /** The pace asked for, in tiles a second. */
  wx = 0;
  wy = 0;
  /** In tiles: a tile's middle is a half past its number. */
  constructor(public x: number, public y: number) {}
  get speed() { return Math.hypot(this.vx, this.vy); }

  /** Follow the jump tween from the exact takeoff point, keeping its velocity into the next stride. */
  launch(x: number, y: number, ms: number) {
    const fromX = this.x, fromY = this.y, dx = x - fromX, dy = y - fromY;
    this.vx = dx * 1000 / ms; this.vy = dy * 1000 / ms;
    return (progress: number) => {
      this.x = fromX + dx * progress;
      this.y = fromY + dy * progress;
    };
  }

  /** `open` says whether the tile that way from (`tx`, `ty`), the engine's own, can be walked onto. */
  advance(dt: number, wx: number, wy: number, tx: number, ty: number, open: (dx: number, dy: number) => boolean): { cross?: Way; lean?: Way } {
    this.wx = wx; this.wy = wy;
    const pace = Math.hypot(wx, wy), running = Math.max(pace, this.speed) > 8, k = 1 - Math.exp(-dt * (pace ? (running ? 11 : 20) : running ? 13 : 24));
    this.vx += (wx - this.vx) * k; this.vy += (wy - this.vy) * k;
    if (!pace && this.speed < 0.05) this.vx = this.vy = 0;
    if (!this.vx && !this.vy) return {};
    // Rounding a corner can turn either axis into sideways motion.
    const reach = GIRTH + dt * (Math.abs(this.vx) + Math.abs(this.vy));
    const shut: Way[] = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && this.near(tx + dx, ty + dy, reach) && !open(dx, dy)) shut.push([tx + dx, ty + dy]);
    const beats = Math.max(1, Math.ceil((this.speed * dt) / 0.08)), h = dt / beats;
    let leanX = false, leanY = false;
    for (let i = 0; i < beats; i++) {
      const mx = this.vx * h, my = this.vy * h;
      // Only the eight neighbours have been checked before the engine takes its step.
      if (Math.max(Math.abs(this.x + mx - tx - 0.5), Math.abs(this.y + my - ty - 0.5)) > 1.5 - GIRTH) break;
      if (mx && !this.fits(this.x + mx, this.y, shut)) { leanX = this.round(mx, true, ty, shut, open) || leanX; } else this.x += mx;
      if (my && !this.fits(this.x, this.y + my, shut)) { leanY = this.round(my, false, tx, shut, open) || leanY; } else this.y += my;
    }
    if (leanX) this.vx = 0;
    if (leanY) this.vy = 0;
    // Only a push square on is a push; at a slant they are sliding by.
    const lean: Way | undefined = leanX && Math.abs(wx) > pace * 0.8 ? [Math.sign(wx), 0] : leanY && Math.abs(wy) > pace * 0.8 ? [0, Math.sign(wy)] : undefined;
    return { cross: this.crossing(tx, ty, open), lean };
  }
  /** Eases past a corner that only clips a shoulder. True if it is a flat side instead. */
  private round(m: number, across: boolean, along: number, shut: Way[], open: (dx: number, dy: number) => boolean) {
    const s = Math.sign(m), off = (across ? this.y : this.x) - along - 0.5, want = across ? this.wy : this.wx;
    if (!(across ? open(s, 0) : open(0, s))) return true;
    const aside = -Math.sign(off) * Math.min(Math.abs(off), Math.abs(m));
    if (want * aside < 0) return false;
    if (across ? this.fits(this.x, this.y + aside, shut) : this.fits(this.x + aside, this.y, shut)) { if (across) this.y += aside; else this.x += aside; }
    return false;
  }
  private near(tx: number, ty: number, r: number) { return this.gap(this.x, this.y, tx, ty) < r; }
  /** How far a point is from a tile, less than nothing inside it. */
  private gap(x: number, y: number, tx: number, ty: number) {
    const ox = Math.max(tx - x, x - tx - 1), oy = Math.max(ty - y, y - ty - 1);
    return ox < 0 && oy < 0 ? Math.max(ox, oy) : Math.hypot(Math.max(0, ox), Math.max(0, oy));
  }
  /** Whoever is already too close to something may leave it, but not press closer. */
  private fits(x: number, y: number, shut: Way[]) {
    return shut.every(([tx, ty]) => { const d = this.gap(x, y, tx, ty); return d >= GIRTH || d >= this.gap(this.x, this.y, tx, ty); });
  }
  private crossing(tx: number, ty: number, open: (dx: number, dy: number) => boolean): Way | undefined {
    const ox = this.x - tx - 0.5, oy = this.y - ty - 0.5, ax = Math.abs(ox), ay = Math.abs(oy), dx = ox * this.vx > 0 ? Math.sign(ox) : 0, dy = oy * this.vy > 0 ? Math.sign(oy) : 0;
    if (!((dx && ax > CROSS) || (dy && ay > CROSS))) return undefined;
    // The engine will not cut a corner.
    if (dx && dy && ax > CORNER && ay > CORNER && open(dx, 0) && open(0, dy) && open(dx, dy)) return [dx, dy];
    return dx && ax > CROSS && (!dy || ax >= ay || ay <= CROSS) ? [dx, 0] : [0, dy];
  }
  /** The engine would not have it: back inside the tile's edge. */
  refuse(dx: number, dy: number, tx: number, ty: number) {
    const edge = 0.5 - GIRTH;
    if (dx) { this.x = dx > 0 ? Math.min(this.x, tx + 0.5 + edge) : Math.max(this.x, tx + 0.5 - edge); this.vx = 0; }
    if (dy) { this.y = dy > 0 ? Math.min(this.y, ty + 0.5 + edge) : Math.max(this.y, ty + 0.5 - edge); this.vy = 0; }
  }
}
