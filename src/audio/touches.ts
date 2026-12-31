/** Contacts written sample by sample: a foot rolling onto the ground, a tap on
 * wood, a plucked tine. Each is a few struck modes, or many small grains. */

const rand = (a: number, b: number) => a + Math.random() * (b - a);
type Mode = [hz: number, ms: number, level: number];

/** Adds one decaying ring, or with `pitched` below 1 a burst of grit, at `at` seconds. */
function strike(out: Float32Array, sr: number, at: number, hz: number, ms: number, level: number, pitched = 1, rise = 1) {
  const start = Math.floor(at * sr), tau = (ms / 1000) * sr, len = Math.min(out.length - start, Math.ceil(tau * 5)), edge = Math.min(12, tau * 0.3);
  // Grit is noise sampled and held near its pitch: colour without a whistle.
  const hold = Math.max(1, Math.round(sr / (2 * hz)));
  let phase = pitched < 1 ? Math.random() * 6.28 : 0, grit = 0;
  for (let k = 0; k < len; k++) {
    if (k % hold === 0) grit = Math.random() * 2 - 1;
    phase += (2 * Math.PI * hz * (1 + ((rise - 1) * k) / len)) / sr;
    out[start + k] += level * Math.min(1, (k + 1) / edge) * Math.exp(-k / tau) * (pitched * Math.sin(phase) + (1 - pitched) * grit);
  }
}

export type Shoe = "bare" | "soft" | "hard" | "wood";
/** What the foot finds besides the ground itself. */
export interface Tread {
  shoe?: Shoe;
  /** 0 dry to 1 streaming. */
  wet?: number;
  tempC?: number;
  /** Dry leaves lying on it. */
  litter?: boolean;
  left?: boolean;
}
export function shoeOf(footwear: string | undefined): Shoe {
  if (!footwear || footwear === "none") return "bare";
  if (["clogs", "geta", "paduka"].includes(footwear)) return "wood";
  return footwear === "shoes" || footwear === "boots" ? "hard" : "soft";
}

type Floor = {
  /** Set so each floor is as loud as the recipe it replaces. */
  level: number;
  /** The weight coming down. */
  thump: Mode;
  /** What rings, on a hard floor. */
  modes?: Mode[];
  /** What gives way underfoot: how many grains, their pitch range, length, level, and how pitched. */
  grains?: [count: number, lo: number, hi: number, ms: number, level: number, pitched?: number];
  /** What the sole brushes over: brightness and level. */
  brush?: [hz: number, level: number];
};
const floors: Record<string, Floor> = {
  grass: { level: 0.83, thump: [85, 24, 0.5], grains: [26, 1800, 6500, 5, 0.09], brush: [2600, 0.2] },
  soil: { level: 0.3, thump: [105, 20, 0.65], grains: [24, 450, 3000, 4, 0.2], brush: [700, 0.3] },
  furrow: { level: 0.44, thump: [90, 24, 0.6], grains: [34, 280, 2000, 8, 0.22], brush: [600, 0.3] },
  stone: { level: 0.55, thump: [140, 14, 0.5], modes: [[1150, 7, 0.3], [1870, 5, 0.24], [2900, 4, 0.18], [4300, 2.5, 0.1]], grains: [8, 2500, 7000, 2, 0.08] },
  rock: { level: 0.77, thump: [125, 16, 0.5], modes: [[900, 6, 0.16], [1600, 4, 0.12]], grains: [36, 1300, 5500, 5, 0.3, 0.35] },
  timber: { level: 0.34, thump: [92, 30, 0.5], modes: [[165, 42, 0.4], [238, 34, 0.3], [372, 24, 0.22], [610, 15, 0.12], [990, 9, 0.06]] },
  fiber: { level: 0.48, thump: [95, 22, 0.5], grains: [14, 900, 3000, 6, 0.09], brush: [900, 0.28] },
  sand: { level: 1.4, thump: [70, 22, 0.4], grains: [70, 2200, 7500, 2.5, 0.09], brush: [2800, 0.3] },
  snow: { level: 1, thump: [80, 24, 0.4], grains: [90, 900, 3400, 7, 0.2, 0.2], brush: [900, 0.25] },
};
export const treads = Object.keys(floors);

/** One footfall: the heel lands, the foot rolls, the toe follows. A run lands
 * nearly flat and harder. Undefined for ground this does not cover. */
export function tread(ground: string, running: boolean, by: Tread, sr: number): Float32Array<ArrayBuffer> | undefined {
  const floor = floors[ground];
  if (!floor) return;
  const { shoe = "soft", wet = 0, tempC = 10, left = false } = by;
  const out = new Float32Array(Math.ceil(0.42 * sr));
  const toe = running ? rand(0.026, 0.038) : rand(0.085, 0.11) * (left ? 1.06 : 0.96), heel = 0.003;
  // No one's two feet land quite alike.
  const lean = left ? 1.04 : 0.97, hard = { bare: 0.3, soft: 0.45, hard: 1, wood: 1.15 }[shoe], force = running ? 1.15 : 1;
  // Times under the foot, thick at the heel and again as the weight goes over the toe.
  const under = () => (Math.random() < 0.38 ? heel + rand(0, 1) ** 2 * 0.05 : toe * rand(0.55, 1) + rand(0, 1) ** 1.6 * 0.085);
  for (const [at, weight] of [[heel, 1], [toe, running ? 0.7 : 0.42]] as const) {
    const w = weight * force * rand(0.88, 1.1);
    const [hz, ms, level] = floor.thump;
    strike(out, sr, at, hz * lean * rand(0.94, 1.06), ms, level * w, 1, 0.55);
    for (const [mode, ring, loud] of floor.modes ?? [])
      // A soft sole damps the high modes most.
      strike(out, sr, at, mode * lean * rand(0.95, 1.05), ring, loud * w * hard ** (mode > 700 ? 1 : 0.35) * rand(0.7, 1.15));
    if (floor.modes) strike(out, sr, at, shoe === "bare" ? 900 : 1500 + 2500 * hard, shoe === "bare" ? 7 : 1.6, (shoe === "bare" ? 0.3 : 0.22 * hard) * w, 0);
    if (shoe === "wood" && floor.modes)
      for (const [mode, ring, loud] of [[430, 20, 0.32], [780, 13, 0.26], [1260, 8, 0.16]] as const) strike(out, sr, at, mode * lean * rand(0.97, 1.03), ring, loud * w);
  }
  const cold = ground === "snow" ? Math.max(0, Math.min(1, -tempC / 12)) : 0, slush = ground === "snow" ? Math.max(0, Math.min(1, (tempC + 1) / 4)) : 0;
  if (floor.grains) {
    const [count, lo, hi, ms, level, pitched = 0] = floor.grains;
    for (let i = 0; i < count * force; i++)
      strike(out, sr, under(), lo * (hi / lo) ** Math.random() * (1 - 0.45 * slush), ms * rand(0.5, 1.5), level * force * (0.15 + Math.random() ** 3), pitched + 0.3 * cold);
  }
  // Hard cold snow squeaks as it shears.
  if (cold > 0.5) for (let i = 0; i < 14; i++) strike(out, sr, toe * 0.4 + i * 0.006, rand(1050, 1200) * (1 + i * 0.012), 5, 0.07 * cold, 0.8);
  if (by.litter) for (let i = 0; i < 38; i++) strike(out, sr, under() * 1.15, rand(1500, 6500), rand(3, 13), 0.2 * Math.random() ** 2, 0.12);
  if (floor.brush) {
    const [hz, level] = floor.brush, soft = 1 - Math.exp((-2 * Math.PI * hz) / sr), n = Math.floor((toe + 0.13) * sr);
    let low = 0;
    for (let k = 0; k < n; k++) {
      low += soft * (Math.random() * 2 - 1 - low);
      const u = k / n;
      out[k] += low * level * force * Math.sin(Math.PI * u ** 0.6) ** 2 * (1 - 0.5 * u);
    }
  }
  // Water on a hard floor: pressed out under the sole, then let go as it lifts.
  const film = Math.max(slush, floor.modes ? wet : 0);
  if (film > 0.15) {
    let low = 0;
    const n = Math.floor((toe + 0.17) * sr);
    for (let k = 0; k < n; k++) {
      const t = k / sr;
      low += 0.42 * (Math.random() * 2 - 1 - low);
      out[k] += low * film * 0.26 * (Math.exp(-t / 0.022) + 0.7 * Math.exp(-(((t - toe - 0.07) / 0.022) ** 2)));
    }
    for (let i = 0; i < 7 * film; i++) strike(out, sr, rand(0.01, toe + 0.13), rand(500, 1500), rand(4, 9), 0.09 * film * Math.random(), 1, 1.7);
  }
  const fade = Math.floor(0.03 * sr);
  for (let i = 0; i < out.length; i++) out[i] *= floor.level * Math.min(1, (out.length - i) / fade);
  return out;
}

/** Something small struck once: its modes, and the click of the contact. */
export function struck(modes: Mode[], click: number, sr: number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.ceil((Math.max(...modes.map((m) => m[1])) * 6 * sr) / 1000));
  for (const [hz, ms, level] of modes) strike(out, sr, 0, hz * rand(0.985, 1.015), ms, level);
  if (click) strike(out, sr, 0, 2400, 1.4, click, 0);
  return out;
}
/** A thumb-piano tine: a round note over a soft wooden knock, its bright
 * partial gone almost at once. `seconds` is how long it takes to die away. */
export function tine(hz: number, seconds: number, sr: number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.ceil((seconds + 0.05) * sr)), ms = (seconds * 1000) / 4.6;
  strike(out, sr, 0, hz, ms, 1);
  strike(out, sr, 0, hz * 2.003, ms * 0.55, 0.2);
  strike(out, sr, 0, hz * 5.42, 14, 0.1);
  strike(out, sr, 0, 210, 11, 0.22);
  strike(out, sr, 0, 1500, 3, 0.06, 0);
  const fade = Math.floor(0.05 * sr);
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
  return out;
}
