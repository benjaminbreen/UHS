import type { WorldSetting } from "../../content/geography/types";
import type { Figure, SkyTradition, Wanderer } from "../../content/sky";
import { altitude, apply, dot, tangent, unit, type Vec } from "../../core/sky/ephemeris";
import { faintest, GALAXY, outline, STARS, starAt, starNamed, type Joint, type Moment, type SkyCover } from "../../core/sky/moment";

const RAD = Math.PI / 180;
/** Which way the view faces: degrees round from north, degrees up, and degrees from bottom edge to top. */
export type Facing = { az: number; alt: number; fov: number };
export type NightScene = {
  moment: Moment;
  setting: WorldSetting;
  tradition?: SkyTradition;
  cover: SkyCover;
  facing: Facing;
  /** Building outlines for the horizon. */
  skyline?: readonly HTMLCanvasElement[];
  sea?: boolean;
  seed: number;
  /** The id of whatever is chosen or pointed at. */
  chosen?: string;
  /** Milliseconds, for twinkling and drifting; unset holds still. */
  time?: number;
};
/** Something in the sky that can be pointed at. */
export type Sight = { id: string; kind: "star" | "figure" | Wanderer; x: number; y: number; at: Vec; figure?: Figure; star?: string };

type RGB = readonly [number, number, number];
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const hash = (x: number, y: number, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x: number, y: number, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(xi, yi, s) * (1 - a) + hash(xi + 1, yi, s) * a) * (1 - b) + (hash(xi, yi + 1, s) * (1 - a) + hash(xi + 1, yi + 1, s) * a) * b;
}
const cloudy = (x: number, y: number, s = 0) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15;

// The Milky Way in its own coordinates, half a degree to a cell, sixty degrees either side.
const MW = 720, MH = 240;
let galaxy: Float32Array | undefined;
function milkyWay() {
  if (galaxy) return galaxy;
  galaxy = new Float32Array(MW * MH);
  // Star clouds, then dust: longitude, latitude, reach along and across, strength.
  const bright = [[3, -4, 14, 7, 0.75], [27, -3, 8, 4, 0.4], [76, 1, 12, 5, 0.35], [287, -1, 10, 4, 0.5], [331, -2, 12, 5, 0.4], [310, 0, 12, 4, 0.3], [134, 0, 10, 4, 0.12]];
  const dust = [[303, -0.5, 3.4, 2.8, 1], [314, -0.5, 9, 1.5, 0.7], [330, 0, 9, 1.4, 0.75], [345, 1.3, 9, 1.9, 0.9], [357, 3, 7, 2.6, 0.95], [10, 3.5, 10, 2.8, 0.9], [25, 3, 12, 2.6, 0.9], [42, 2.4, 12, 2.4, 0.85], [58, 1.5, 11, 2, 0.75], [72, 0.8, 9, 1.8, 0.7], [82, 2.5, 5, 3, 0.7], [295, -1, 3, 1, 0.5]];
  const bump = (l: number, b: number, [cl, cb, wl, wb, k]: number[]) => { const d = ((l - cl + 540) % 360) - 180; return k * Math.exp(-((d / wl) ** 2) - ((b - cb) / wb) ** 2); };
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const l = x / 2, b = 60 - y / 2, inward = (1 + Math.cos(l * RAD)) / 2;
    const n = cloudy(l * 0.22, b * 0.34, 5), wisp = cloudy(l * 0.5 + 40, b * 0.8, 9);
    let v = (0.26 + 0.42 * inward ** 1.5) * Math.exp(-Math.abs(b + 0.6) / (5.5 + 4.5 * inward)) * (0.6 + 0.8 * n);
    for (const s of bright) v += bump(l, b, s) * (0.6 + 0.7 * wisp);
    let d = 0;
    for (const s of dust) d = Math.max(d, bump(l, b + (wisp - 0.5) * 2.6, s));
    v *= 1 - clamp(d * 1.15) * 0.92;
    galaxy[y * MW + x] = clamp(v);
  }
  return galaxy;
}
// The Magellanic Clouds, J2000: place, half-width in degrees, brightness.
const CLOUDS = [{ ra: 80.9, dec: -69.8, r: 4.2, k: 0.55 }, { ra: 13.2, dec: -72.8, r: 2.2, k: 0.4 }].map((c) => ({ ...c, v: [Math.cos(c.dec * RAD) * Math.cos(c.ra * RAD), Math.cos(c.dec * RAD) * Math.sin(c.ra * RAD), Math.sin(c.dec * RAD)] as Vec }));

const starTint = (bv: number): RGB => (bv < -0.05 ? [176, 200, 255] : bv < 0.3 ? [222, 232, 255] : bv < 0.7 ? [255, 250, 232] : bv < 1.15 ? [255, 226, 172] : bv < 1.5 ? [255, 196, 132] : [255, 160, 104]);
const PLANET: Record<string, RGB> = { mercury: [230, 214, 196], venus: [255, 252, 232], mars: [255, 138, 84], jupiter: [255, 240, 206], saturn: [246, 220, 150] };
const joints = new Map<string, Joint[][]>();
const outlineOf = (f: Figure) => joints.get(f.lines) ?? joints.set(f.lines, outline(f.lines)).get(f.lines)!;

let moved: { year: number; at: Vec[] } | undefined;
const places = (year: number) => {
  const y = Math.round(year / 5) * 5;
  if (moved?.year !== y) moved = { year: y, at: STARS.map((s) => starAt(s, y)) };
  return moved.at;
};
const indexOf = new Map(STARS.map((s, i) => [s, i]));

/** Paints the sky at low resolution, like the rest of the game's art, and remembers where everything fell. */
export class NightPainter {
  readonly g: CanvasRenderingContext2D;
  sights: Sight[] = [];
  /** Where the compass points fell along the horizon. */
  points: { name: string; x: number; y: number }[] = [];
  private back?: { key: string; image: ImageData; cloud?: Float32Array; land: HTMLCanvasElement };
  private meteors: { from: Vec; to: Vec; born: number; life: number; bright: boolean }[] = [];
  private lastMeteor = 0;
  private silhouettes = new Map<HTMLCanvasElement, HTMLCanvasElement>();

  constructor(private canvas: HTMLCanvasElement) {
    this.g = canvas.getContext("2d", { willReadFrequently: false })!;
  }
  get w() { return this.canvas.width; }
  get h() { return this.canvas.height; }

  private lens(f: Facing) {
    const a = f.az * RAD, e = f.alt * RAD, k = this.h / 2 / Math.tan((f.fov * RAD) / 4);
    const ahead: Vec = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)], right: Vec = [-Math.sin(a), Math.cos(a), 0];
    const up: Vec = [-Math.sin(e) * Math.cos(a), -Math.sin(e) * Math.sin(a), Math.cos(e)], cx = this.w / 2, cy = this.h / 2;
    return {
      k, ahead, right, up,
      put: (v: Vec) => { const z = dot(v, ahead); if (z < -0.6) return undefined; const s = k / (1 + z); return { x: cx + dot(v, right) * s, y: cy - dot(v, up) * s }; },
      out: (x: number, y: number): Vec => {
        const X = (x - cx) / k, Y = (cy - y) / k, q = X * X + Y * Y, z = (1 - q) / (1 + q), m = 2 / (1 + q);
        return [ahead[0] * z + right[0] * X * m + up[0] * Y * m, ahead[1] * z + right[1] * X * m + up[1] * Y * m, ahead[2] * z + right[2] * X * m + up[2] * Y * m];
      },
    };
  }
  /** The direction under a pixel of the canvas. */
  look = (f: Facing, x: number, y: number) => this.lens(f).out(x, y);

  /** Sky, Milky Way, cloud and land: everything that only changes when the view or the hour does. */
  private ground(s: NightScene, lens: ReturnType<NightPainter["lens"]>, limit: number) {
    const { moment: m, facing: f } = s, { w, h } = this, drift = s.cover === "patchy" && s.time !== undefined ? Math.floor(s.time / 400) : 0;
    const key = [w, h, f.az.toFixed(2), f.alt.toFixed(2), f.fov.toFixed(1), m.jd.toFixed(4), limit.toFixed(1), s.cover, drift, s.sea].join();
    if (this.back?.key === key) return this.back;
    const image = this.back?.image.width === w && this.back.image.height === h ? this.back.image : this.g.createImageData(w, h), px = image.data;
    const cloud = s.cover === "patchy" ? new Float32Array(w * h) : undefined, mw = milkyWay();
    const sun = altitude(m.sun), moonUp = altitude(m.moon.at) > 0 ? m.moon.lit ** 2 * (1 - Math.min(1, m.moon.eclipse)) : 0;
    const day = clamp((sun + 5) / 12), dusk = clamp((sun + 17) / 13) * (1 - day * 0.8);
    const high: RGB = mix(mix([7, 9, 28], [16, 28, 62], moonUp * 0.7), [66, 128, 196], day), low: RGB = mix(mix([24, 34, 70], [44, 62, 104], moonUp * 0.7), [178, 214, 232], day);
    const grey: RGB = mix(mix([26, 31, 48], [44, 52, 74], moonUp * 0.6), [150, 162, 178], day);
    const milk = clamp((limit - 4) / 1.6);
    // From the horizon's axes to the galaxy's, by way of J2000.
    const [n, e, u] = m.stars, axis = GALAXY.map((a) => [dot(n, a), dot(e, a), dot(u, a)] as Vec), clouds = CLOUDS.map((c) => ({ ...c, v: apply(m.stars, c.v) }));
    const earth: RGB = mix(mix([5, 6, 14], [9, 12, 24], moonUp), [44, 58, 40], day), water: RGB = mix(low, [6, 12, 30], 0.62);
    // The land again on its own, laid over whatever is setting behind it.
    const front = this.g.createImageData(w, h), solid = front.data;
    const hill = (az: number) => (s.sea ? 0 : (0.6 + 3.4 * s.setting.relief) * cloudy(az / 14, 3, s.seed & 255) + 0.4);
    for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
      const v = lens.out(x + 0.5, y + 0.5), up = Math.asin(clamp(v[2], -1, 1)) / RAD;
      let c: RGB;
      if (up < 5 && up < hill((Math.atan2(v[1], v[0]) / RAD + 360) % 360)) {
        c = s.sea ? mix(water, [3, 6, 16], clamp(-up / 30)) : earth;
        if (s.sea && hash(x >> 1, y) > 0.985) c = mix(c, low, 0.5);
        solid[p] = c[0]; solid[p + 1] = c[1]; solid[p + 2] = c[2]; solid[p + 3] = 255;
      } else {
        // Whole steps of colour, not a smooth ramp.
        const rise = Math.round(clamp(up / 60) ** 0.6 * 14) / 14;
        c = mix(low, high, rise);
        if (dusk > 0) {
          const near = clamp((v[0] * m.sun[0] + v[1] * m.sun[1]) / (Math.hypot(m.sun[0], m.sun[1]) || 1) * 0.8 + 0.2), glow = Math.round(dusk * near * clamp(1 - up / 34) ** 1.6 * 20) / 20;
          c = mix(c, up < 9 ? [232, 132, 84] : [142, 92, 128], glow * 0.85);
        }
        if (milk > 0 && s.cover !== "covered") {
          const l = (Math.atan2(dot(v, axis[1]), dot(v, axis[0])) / RAD + 360) % 360, b = Math.asin(clamp(dot(v, axis[2]), -1, 1)) / RAD;
          let k = Math.abs(b) < 59 ? mw[Math.floor((60 - b) * 2) * MW + (Math.floor(l * 2) % MW)] : 0;
          for (const o of clouds) { const d = Math.acos(clamp(dot(v, o.v), -1, 1)) / RAD / o.r; if (d < 1.6) k = Math.max(k, o.k * clamp(1.5 - d) * (0.5 + noise(l * 1.4, b * 1.4, 3))); }
          k = Math.round(k * milk * clamp(up / 16) * 7) / 7;
          c = mix(c, k > 0.55 ? [214, 206, 214] : [128, 140, 190], k * 0.62);
        }
        if (s.cover !== "clear") {
          const q = 1 / (v[2] + 0.22), t = drift * 0.012, n = cloudy(v[0] * q * 1.5 + t + 20, v[1] * q * 1.5 + 9, s.seed & 127);
          const k = s.cover === "covered" ? 0.8 + n * 0.2 : clamp((n - 0.52) * 7);
          c = mix(c, s.cover === "covered" ? mix(grey, low, Math.round(n * 6) / 14) : grey, Math.round(k * 4) / 4 * (s.cover === "covered" ? 1 : 0.85));
          if (cloud) cloud[p >> 2] = k;
        }
      }
      px[p] = c[0]; px[p + 1] = c[1]; px[p + 2] = c[2]; px[p + 3] = 255;
    }
    const land = this.back?.land ?? document.createElement("canvas");
    land.width = w; land.height = h;
    land.getContext("2d")!.putImageData(front, 0, 0);
    return (this.back = { key, image, cloud, land });
  }

  private dot(x: number, y: number, c: RGB, a: number, r: 0 | 1 | 2 | 3) {
    const g = this.g, X = Math.floor(x), Y = Math.floor(y);
    g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    g.globalAlpha = clamp(a);
    g.fillRect(X, Y, 1, 1);
    if (r) {
      g.globalAlpha = clamp(a * (r > 1 ? 0.95 : 0.42));
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.fillRect(X + dx, Y + dy, 1, 1);
    }
    if (r > 1) {
      g.globalAlpha = clamp(a * 0.4);
      for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]]) g.fillRect(X + dx, Y + dy, 1, 1);
    }
    if (r > 2) {
      g.globalAlpha = clamp(a * 0.22);
      for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3], [4, 0], [-4, 0], [0, 4], [0, -4]]) g.fillRect(X + dx, Y + dy, 1, 1);
    }
    g.globalAlpha = 1;
  }

  /** The Moon drawn several times its true size, its lit side towards the Sun, the Earth's shadow over it in an eclipse. */
  moon(m: Moment, cx: number, cy: number, r: number, screen: (towards: Vec) => [number, number]) {
    const { moon } = m, [sx, sy] = screen(tangent(moon.at, m.sun)), g = this.g, full = 2 * moon.lit - 1, side = Math.sqrt(1 - full * full);
    const [ex, ey] = screen(moon.shadow.towards), shade = { x: ex * moon.shadow.away, y: ey * moon.shadow.away, r: moon.shadow.half };
    const seas = [[-0.35, -0.3, 0.32], [0.25, -0.35, 0.24], [0.45, -0.1, 0.2], [-0.5, 0.1, 0.3], [-0.2, 0.42, 0.2], [0.66, -0.3, 0.12]];
    for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) {
      const u = x / r, v = y / r, q = u * u + v * v;
      if (q > 1) continue;
      const lit = (u * sx + v * sy) * side + Math.sqrt(1 - q) * full, sea = seas.some(([a, b, c]) => (u - a) ** 2 + (v - b) ** 2 < c * c);
      let c: RGB = lit > 0.04 ? (sea ? [204, 200, 190] : [250, 246, 228]) : lit > -0.06 ? [150, 150, 158] : [42, 48, 72];
      if (moon.eclipse > 0) {
        const d = Math.hypot(u - shade.x, v - shade.y) / shade.r;
        if (d < 1) c = d > 0.94 ? [120, 84, 82] : d > 0.7 ? (sea ? [132, 58, 40] : [168, 78, 52]) : (sea ? [92, 36, 32] : [120, 50, 40]);
      } else if (moon.dusky > 0.3 && lit > 0.04) c = mix(c, [150, 146, 140], moon.dusky * 0.35);
      g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
      g.fillRect(Math.floor(cx + x), Math.floor(cy + y), 1, 1);
    }
  }

  paint(s: NightScene) {
    const { moment: m, tradition: t, facing: f } = s, { g, w, h } = this, lens = this.lens(f), limit = faintest(m, s.setting);
    const back = this.ground(s, lens, limit), time = s.time ?? 0, sights: Sight[] = [];
    g.putImageData(back.image, 0, 0);
    const hidden = (x: number, y: number) => s.cover === "covered" ? 1 : back.cloud?.[Math.floor(y) * w + Math.floor(x)] ?? 0;
    const inView = (p?: { x: number; y: number }): p is { x: number; y: number } => !!p && p.x >= 0 && p.y >= 0 && p.x < w && p.y < h;
    const at = places(m.year).map((v) => apply(m.stars, v)), glow = clamp((limit - 1) / 4);
    const screen = (d: Vec): [number, number] => { const a = dot(d, lens.right), b = -dot(d, lens.up), n = Math.hypot(a, b) || 1; return [a / n, b / n]; };

    // The lines go under the stars.
    if (t && glow > 0 && s.cover !== "covered") for (const fig of t.figures) {
      if ((fig.from !== undefined && s.setting.year < fig.from) || (fig.until !== undefined && s.setting.year >= fig.until)) continue;
      const chosen = s.chosen === fig.id, pts: { x: number; y: number }[] = [];
      let sum: Vec = [0, 0, 0], low = 90;
      for (const chain of outlineOf(fig)) {
        let last: { x: number; y: number } | undefined;
        for (const j of chain) {
          const v = j.star ? at[indexOf.get(j.star)!] : apply(m.stars, j.at!), p = lens.put(v);
          low = Math.min(low, altitude(v)); sum = [sum[0] + v[0], sum[1] + v[1], sum[2] + v[2]];
          if (p) pts.push(p);
          if (p && last && Math.hypot(p.x - last.x, p.y - last.y) < w * 1.2) this.line(last, p, fig.dark, (chosen ? 0.95 : fig.dark ? 0.6 : 0.36) * glow, hidden);
          last = p;
        }
      }
      const mid = unit(sum), p = lens.put(mid);
      if (inView(p) && altitude(mid) > 3 && low > -25) sights.push({ id: fig.id, kind: "figure", ...p, at: mid, figure: fig });
    }

    for (const [i, star] of STARS.entries()) {
      const v = at[i];
      if (v[2] < 0.02) continue;
      const p = lens.put(v);
      if (!inView(p)) continue;
      // Low stars shine through more air: dimmer, and more unsteady.
      const air = 1 / (v[2] + 0.06), mag = star.mag + 0.2 * (air - 1);
      if (mag > limit) continue;
      const veil = 1 - hidden(p.x, p.y);
      if (veil < 0.12) continue;
      const wink = s.time === undefined || mag > 3.6 ? 1 : 1 - clamp(0.1 + air * 0.045, 0, 0.42) * (0.5 + 0.5 * Math.sin(time / (150 + (i % 7) * 40) + i * 2.4));
      this.dot(p.x, p.y, starTint(star.tint), (mag > 4.4 ? 0.42 : mag > 3.4 ? 0.62 : mag > 2.4 ? 0.85 : 1) * veil * wink, mag < -0.2 ? 3 : mag < 1.1 ? 2 : mag < 2.4 ? 1 : 0);
    }
    for (const [key, name] of Object.entries(t?.stars ?? {})) {
      const star = starNamed(key), v = star && at[indexOf.get(star)!], p = v && lens.put(v);
      if (star && v && v[2] > 0.03 && inView(p) && star.mag < limit && hidden(p.x, p.y) < 0.5) sights.push({ id: name.name, kind: "star", ...p, at: v, star: key });
    }
    const body = (kind: Wanderer, v: Vec, magnitude: number, draw: (p: { x: number; y: number }, veil: number) => void) => {
      const p = v[2] > -0.01 ? lens.put(v) : undefined;
      if (!inView(p)) return;
      const veil = 1 - hidden(p.x, p.y);
      if (magnitude > limit || (veil < 0.1 && kind !== "moon" && kind !== "sun")) return;
      draw(p, veil);
      sights.push({ id: kind, kind, ...p, at: v });
    };
    for (const pl of m.planets) body(pl.id, pl.at, pl.magnitude, (p, veil) => this.dot(p.x, p.y, PLANET[pl.id], veil, pl.magnitude < -3 ? 3 : 2));
    if (m.guest) body("guest", m.guest.at, m.guest.magnitude, (p, veil) => this.dot(p.x, p.y, [255, 244, 214], veil, m.guest!.magnitude < 1 ? 3 : 1));
    if (m.comet) body("comet", m.comet.at, m.comet.magnitude, (p, veil) => {
      const end = lens.put(m.comet!.tail);
      if (end) {
        const L = Math.hypot(end.x - p.x, end.y - p.y) || 1, ux = (end.x - p.x) / L, uy = (end.y - p.y) / L, wide = Math.max(3, L * 0.07);
        g.fillStyle = "#cfe0f4";
        for (let y = Math.max(0, Math.floor(Math.min(p.y, end.y) - wide)); y <= Math.min(h, Math.max(p.y, end.y) + wide); y++) for (let x = Math.max(0, Math.floor(Math.min(p.x, end.x) - wide)); x <= Math.min(w, Math.max(p.x, end.x) + wide); x++) {
          const a = ((x - p.x) * ux + (y - p.y) * uy) / L, d = Math.abs((y - p.y) * ux - (x - p.x) * uy) / (1 + a * wide);
          if (a <= 0 || a >= 1 || d >= 1) continue;
          // Six steps of brightness, fading along the tail and towards its edges.
          const k = Math.ceil((1 - a) ** 1.2 * (1 - d * d * 0.7) * 6) / 6;
          g.globalAlpha = veil * k * 0.5; g.fillRect(x, y, 1, 1);
        }
      }
      g.globalAlpha = 1;
      this.dot(p.x, p.y, [240, 248, 255], veil, 2);
    });
    if (altitude(m.sun) > -1) body("sun", m.sun, -26, (p, veil) => { for (const [r, a] of [[13, 0.16], [9, 0.3], [6, 1]] as const) { g.globalAlpha = a * Math.max(0.3, veil); g.fillStyle = r === 6 ? "#fffbe0" : "#fff0b0"; for (let y = -r; y <= r; y++) { const half = Math.floor(Math.sqrt(r * r - y * y)); g.fillRect(Math.floor(p.x) - half, Math.floor(p.y) + y, half * 2 + 1, 1); } } g.globalAlpha = 1; });
    body("moon", m.moon.at, m.moon.magnitude, (p, veil) => {
      const r = Math.max(6, (lens.k / 2) * m.moon.half * RAD * 1.0 * Math.max(1, Math.min(3.2, f.fov / 22)));
      if (m.moon.lit > 0.1 && m.moon.eclipse < 0.9) for (const [k, a] of [[2.6, 0.05], [1.9, 0.08], [1.4, 0.12]]) { g.globalAlpha = a * m.moon.lit; g.fillStyle = "#dfe8ff"; for (let y = -Math.ceil(r * k); y <= r * k; y++) { const half = Math.floor(Math.sqrt(Math.max(0, (r * k) ** 2 - y * y))); g.fillRect(Math.floor(p.x) - half, Math.floor(p.y) + y, half * 2 + 1, 1); } }
      g.globalAlpha = s.cover === "covered" ? 0.12 : Math.max(0.25, veil);
      this.moon(m, p.x, p.y, r, screen);
      g.globalAlpha = 1;
    });
    if (s.time !== undefined && s.cover !== "covered" && limit > 2) this.shoot(m, time, lens, g);
    g.drawImage(back.land, 0, 0);
    if (s.skyline?.length && !s.sea) this.town(s, lens);
    this.sights = sights;
    this.points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"].flatMap((name, i) => { const p = lens.put([Math.cos(i * 45 * RAD), Math.sin(i * 45 * RAD), -0.05]); return inView(p) ? [{ name, ...p }] : []; });
  }

  private line(a: { x: number; y: number }, b: { x: number; y: number }, dark: boolean | undefined, alpha: number, hidden: (x: number, y: number) => number) {
    const { g, w, h } = this, n = Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)));
    for (let i = dark ? 0 : 3; i <= n - (dark ? 0 : 3); i++) {
      const x = Math.floor(a.x + ((b.x - a.x) * i) / n), y = Math.floor(a.y + ((b.y - a.y) * i) / n);
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const v = 1 - hidden(x, y);
      if (dark) {
        g.fillStyle = "#04040e"; g.globalAlpha = alpha * v * 0.32;
        g.fillRect(x - 2, y - 2, 5, 5);
        if (i % 4 < 2) { g.fillStyle = "#b99be0"; g.globalAlpha = alpha * v; g.fillRect(x, y, 1, 1); }
      } else { g.fillStyle = "#e8c27e"; g.globalAlpha = alpha * v; g.fillRect(x, y, 1, 1); }
    }
    g.globalAlpha = 1;
  }

  /** Shooting stars, hurried along: a quarter of an hour's worth in a minute. */
  private shoot(m: Moment, time: number, lens: ReturnType<NightPainter["lens"]>, g: CanvasRenderingContext2D) {
    const gap = clamp(300000 / m.meteors.rate, 110, 40000);
    if (this.lastMeteor === 0) this.lastMeteor = time;
    while (time - this.lastMeteor > gap && this.meteors.length < 24) {
      this.lastMeteor += gap * (0.5 + Math.random());
      const from = lens.out(Math.random() * this.w, Math.random() * this.h * 0.7), away = m.meteors.from ? tangent(from, m.meteors.from).map((x) => -x) as unknown as Vec : tangent(from, unit([Math.random() - 0.5, Math.random() - 0.5, -0.6]));
      const long = 0.08 + Math.random() * 0.2;
      this.meteors.push({ from, to: unit([from[0] + away[0] * long, from[1] + away[1] * long, from[2] + away[2] * long]), born: time, life: 260 + Math.random() * 420, bright: Math.random() < 0.2 });
    }
    if (time - this.lastMeteor > gap * 3) this.lastMeteor = time;
    this.meteors = this.meteors.filter((x) => time - x.born < x.life && time >= x.born);
    for (const x of this.meteors) {
      const a = lens.put(x.from), b = lens.put(x.to), k = (time - x.born) / x.life;
      if (!a || !b || x.from[2] < 0.05) continue;
      for (let i = 0; i < 14; i++) {
        const q = clamp(k - i * 0.03);
        if (q <= 0) break;
        g.globalAlpha = (1 - i / 14) * Math.sin(k * Math.PI) * (x.bright ? 1 : 0.7); g.fillStyle = i < 2 ? "#ffffff" : "#cfe4ff";
        g.fillRect(Math.floor(a.x + (b.x - a.x) * q), Math.floor(a.y + (b.y - a.y) * q), x.bright && i < 3 ? 2 : 1, 1);
      }
    }
    g.globalAlpha = 1;
  }

  /** The roofs of the place round the horizon, as outlines. */
  private town(s: NightScene, lens: ReturnType<NightPainter["lens"]>) {
    const n = s.setting.settlement === "city" || s.setting.settlement === "port" ? 46 : s.setting.settlement === "village" ? 20 : 9, tall = lens.k * 0.075;
    const day = clamp((altitude(s.moment.sun) + 5) / 12), tone = day > 0.3 ? "#2a3440" : "#04050c";
    const row = Array.from({ length: n }, (_, i) => ({ i, az: ((i + hash(i, 1, s.seed & 1023) * 0.8) / n) * 360, size: 0.62 + hash(i, 2, s.seed & 1023) * 0.6 })).sort((a, b) => a.size - b.size);
    for (const { i, az, size } of row) {
      const p = lens.put([Math.cos(az * RAD), Math.sin(az * RAD), 0.004]);
      if (!p) continue;
      const src = s.skyline![i % s.skyline!.length], hgt = Math.max(5, tall * size), wid = Math.min(hgt * 2.2, (hgt * src.width) / src.height);
      if (p.x < -wid || p.x > this.w + wid || p.y < 0 || p.y > this.h + hgt) continue;
      this.g.drawImage(this.outlineOf(src, tone), Math.round(p.x - wid / 2), Math.round(p.y - hgt + 2), Math.round(wid), Math.round(hgt));
    }
  }
  private outlineOf(src: HTMLCanvasElement, tone: string) {
    const had = this.silhouettes.get(src);
    if (had?.dataset.tone === tone) return had;
    const c = document.createElement("canvas");
    c.width = src.width; c.height = src.height; c.dataset.tone = tone;
    const g = c.getContext("2d")!;
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = tone;
    g.fillRect(0, 0, c.width, c.height);
    this.silhouettes.set(src, c);
    return c;
  }
}
