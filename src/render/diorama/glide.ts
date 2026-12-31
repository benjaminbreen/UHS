/** One of the scene's steps from tile to tile: where to, when it began and how long it takes. */
export type Step = { x: number; y: number; at: number; ms: number };

/** Below a half they would slide past where they stop and come back. */
const LEAD = 0.5;
/**
 * Carries a figure through the scene's steps with a little weight. The sprites move by tweens that begin a frame
 * late and round to whole pixels, which a camera this close shows as a stutter.
 */
export class Glide {
  x = NaN; z = 0;
  vx = 0; vz = 0;
  /** Where the scene is taking them now, whatever way they are still sliding. */
  wx = 0; wz = 0;
  private step?: Step; private ms = 1; private fx = 0; private fz = 0;
  /** What the sprite last did, as a step, and where it was. */
  private own?: Step; private sx = NaN; private sz = 0; private last = NaN;
  /** `step` is the scene's own, if a step is what moves them; otherwise they follow the sprite, at (`sx`, `sz`). `grip` under 1 slides. */
  follow(step: Step | undefined, sx: number, sz: number, now: number, dt: number, grip = 1) {
    if (now === this.last) return;
    this.last = now;
    const moved = Math.hypot(sx - this.sx, sz - this.sz), leapt = !(moved < 3);
    // The sprite goes by whole pixels, or by one jump to each of the player's steps: either is spread over the time since the last.
    if (leapt || !this.own) this.own = { x: sx - 0.5, y: sz - 0.58, at: now, ms: 8 };
    else if (moved > 1e-4) { const gap = now - this.own.at, usual = this.own.ms; this.own = { x: sx - 0.5, y: sz - 0.58, at: now, ms: Math.min(250, Math.max(8, gap < usual * 2.5 ? usual * 0.7 + gap * 0.3 : gap)) }; }
    this.sx = sx; this.sz = sz;
    if (!step || (step === this.step ? now > step.at + this.ms + 160 : now > step.at + step.ms * 2.5 + 200)) step = this.own;
    if (step !== this.step) {
      const was = this.step, since = was ? step.at - was.at : Infinity;
      [this.fx, this.fz] = was ? this.along(step.at) : [Number.isNaN(this.x) ? sx : this.x, Number.isNaN(this.x) ? sz : this.z];
      // A step waits for the next frame to begin, so a walk is really this slow.
      this.ms = since > 0 && since < step.ms * 2.5 + 40 ? Math.max(step.ms, since) : step.ms;
      this.step = step;
    }
    const [rx, rz] = this.along(now), going = now < step.at + this.ms + 35 ? 1000 / this.ms : 0;
    this.wx = (step.x + 0.5 - this.fx) * going; this.wz = (step.y + 0.58 - this.fz) * going;
    if (!(Math.hypot(rx - this.x, rz - this.z) < 4.5) || (leapt && step === this.own)) { this.x = this.fx = step.x + 0.5; this.z = this.fz = step.y + 0.58; this.vx = this.vz = this.wx = this.wz = 0; return; }
    const stiff = (this.ms < 24 ? 26 : step === this.own ? 12 : 17) * grip, beats = Math.max(1, Math.ceil(dt / 0.008)), h = dt / beats;
    for (let i = 0; i < beats; i++) {
      this.vx += (stiff * stiff * (rx - this.x) + 2 * stiff * (this.wx * LEAD - this.vx)) * h; this.x += this.vx * h;
      this.vz += (stiff * stiff * (rz - this.z) + 2 * stiff * (this.wz * LEAD - this.vz)) * h; this.z += this.vz * h;
    }
  }
  private lag = { x: 0, z: 0 };
  /** Someone walked freely is simply where they are. Whatever was left of the last step dies away. */
  place(at: { x: number; y: number; vx: number; vy: number; wx: number; wy: number }, sx: number, sz: number, now: number, dt: number) {
    if (now === this.last) return;
    // The scene's middle of a tile is a half; feet are drawn a little south of it.
    const x = at.x, z = at.y + 0.08;
    if (this.step || Number.isNaN(this.x)) { const near = Math.hypot(this.x - x, this.z - z) < 2; this.lag = near ? { x: this.x - x, z: this.z - z } : { x: 0, z: 0 }; }
    const k = Math.exp(-dt * 14); this.lag.x *= k; this.lag.z *= k;
    this.last = now; this.sx = sx; this.sz = sz; this.own = this.step = undefined;
    this.x = x + this.lag.x; this.z = z + this.lag.z; this.vx = at.vx; this.vz = at.vy; this.wx = at.wx; this.wz = at.wy;
  }
  private along(now: number): [number, number] {
    const s = this.step!, k = Math.max(0, Math.min(1, (now - s.at) / this.ms));
    return [this.fx + (s.x + 0.5 - this.fx) * k, this.fz + (s.y + 0.58 - this.fz) * k];
  }
}
