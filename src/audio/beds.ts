import { SAMPLE_RATE } from "./sfx";
import { utter } from "./speech";
import type { TongueId } from "./tongues";
import type { Surface } from "./ambience";

/** Loops of weather, water, fire and company, written sample by sample from
 * many small events. Each wraps round its end, so none has a seam. */

export type Loop = [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const smooth = (hz: number) => 1 - Math.exp((-2 * Math.PI * hz) / SAMPLE_RATE);
const blank = (seconds: number): Loop => {
  const n = Math.floor(seconds * SAMPLE_RATE);
  return [new Float32Array(n), new Float32Array(n)];
};
/** Fills each side from a running generator, laying a tail over the opening. */
function flowing(seconds: number, make: (side: number) => (t: number) => number): Loop {
  const loop = blank(seconds), n = loop[0].length, tail = Math.floor(0.4 * SAMPLE_RATE);
  loop.forEach((out, side) => {
    const next = make(side);
    for (let i = 0; i < n + tail; i++) {
      const v = next((i % n) / SAMPLE_RATE);
      if (i < n) out[i] = v;
      else {
        const u = (i - n) / tail;
        out[i - n] = out[i - n] * Math.sqrt(u) + v * Math.sqrt(1 - u);
      }
    }
  });
  return loop;
}
/** Lays one small event into a loop at `pan`, 0 left to 1 right. */
function lay([l, r]: Loop, at: number, pan: number, len: number, write: (k: number) => number) {
  const n = l.length, a = Math.sqrt(1 - pan), b = Math.sqrt(pan);
  for (let k = 0, i = Math.floor(at * SAMPLE_RATE) % n; k < len; k++, i = i + 1 === n ? 0 : i + 1) {
    const v = write(k);
    l[i] += a * v;
    r[i] += b * v;
  }
}
/** A slow wander between 0 and 1 that meets itself at the loop's end. */
function wander(seconds: number, fastest = 6) {
  const waves = Array.from({ length: fastest }, (_, k) => [k + 1, rand(0, 6.28), rand(0.5, 1) / Math.sqrt(k + 1)]);
  const most = waves.reduce((sum, w) => sum + w[2], 0);
  return (t: number) => 0.5 + (0.75 * waves.reduce((sum, [k, p, a]) => sum + a * Math.sin((6.283 * k * t) / seconds + p), 0)) / most;
}

/** Drops landing. `ring` is how much of each is a note rather than a tick. */
function drops(seconds: number, perSecond: number, [lo, hi]: [number, number], ms: number, ring: number): Loop {
  const loop = blank(seconds);
  for (let i = Math.round(perSecond * seconds); i > 0; i--) {
    // Many fine drops to every fat one, and the fat ones land lower.
    const size = Math.random() ** 3, tau = (ms / 1000) * rand(0.6, 1.4) * (0.6 + size) * SAMPLE_RATE;
    const w = (6.283 * rand(lo, hi) * (1.25 - 0.5 * size)) / SAMPLE_RATE, level = 0.15 + 0.85 * size;
    lay(loop, Math.random() * seconds, Math.random(), Math.ceil(tau * 5), (k) =>
      level * Math.exp(-k / tau) * (ring * Math.sin(w * k) + (1 - ring) * (Math.random() * 2 - 1)));
  }
  return loop;
}
/** Far rain: too many drops to tell apart. */
export const rainWash = (seconds: number) => drops(seconds, 2600, [900, 5000], 0.6, 0);
/** The low body of a downpour, heard as weight. */
export const rainRoar = (seconds: number) =>
  flowing(seconds, () => {
    const top = smooth(1300), mid = smooth(900), deep = smooth(140);
    let a = 0, b = 0, low = 0;
    return () => {
      const white = Math.random() * 2 - 1;
      a += top * (white - a);
      b += mid * (a - b);
      low += deep * (b - low);
      return b - low;
    };
  });
/** Close drops on what they hit: [pitch range, length, ring, brightness]. */
const landing: Record<Surface, [[number, number], number, number, number]> = {
  leaves: [[400, 3800], 4, 0.55, 6000],
  needles: [[1500, 6000], 0.9, 0, 8000],
  grass: [[900, 4500], 1.3, 0, 5500],
  ground: [[300, 1800], 2.8, 0.1, 2800],
  paving: [[600, 4500], 1.6, 0.5, 6500],
};
export const patterTone = (on: Surface) => landing[on][3];
export const patter = (on: Surface, seconds: number, perSecond: number) => drops(seconds, perSecond, landing[on][0], landing[on][1], landing[on][2]);
/** Rain on the roof overhead: soft thuds in thatch, ticks on tile. */
export const roofRain = (tiled: boolean, seconds: number) => (tiled ? drops(seconds, 520, [900, 5000], 2, 0.55) : drops(seconds, 700, [220, 850], 6, 0.45));

/** Wind in gusts: as it rises it gets brighter as well as louder, and
 * whatever is growing here begins to move in it. */
export function wind(through: Surface | "bare", seconds: number): Loop {
  const gust = wander(seconds, 7), ragged = wander(seconds, 32);
  const loop = flowing(seconds, (side) => {
    const deep = smooth(75);
    let a = 0, b = 0, rumble = 0, g = 0, open = 0, i = 0;
    return (t) => {
      // The gust crosses from one ear to the other.
      if (i++ % 64 === 0) {
        g = Math.max(0, gust((t + side * 0.35) % seconds) * 0.85 + ragged(t) * 0.25 - 0.05);
        open = smooth(300 + 1500 * g ** 1.4);
      }
      const white = Math.random() * 2 - 1;
      a += open * (white - a);
      b += open * (a - b);
      rumble += deep * (white - rumble);
      return b * (0.2 + 1.1 * g) + rumble * 0.4 * g * g;
    };
  });
  const rustle = { leaves: [650, 1500, 6500, 5, 0.032], needles: [900, 1300, 4200, 7, 0.017], grass: [520, 2600, 7000, 4, 0.03], ground: [120, 2500, 7500, 2, 0.02], paving: [0, 0, 0, 0, 0], bare: [90, 500, 2200, 8, 0.03] }[through];
  const [perSecond, lo, hi, ms, level] = rustle;
  for (let i = Math.round(perSecond * seconds); i > 0; i--) {
    const at = Math.random() * seconds, g = gust(at) ** 2.4, tau = (ms / 1000) * rand(0.4, 1.6) * SAMPLE_RATE;
    if (Math.random() > g * 1.6) continue;
    const dull = smooth(rand(lo, hi)), amp = level * rand(0.3, 1);
    let v = 0;
    lay(loop, at, Math.random(), Math.ceil(tau * 4), (k) => amp * Math.min(1, k / 15) * Math.exp(-k / tau) * (v += dull * (Math.random() * 2 - 1 - v)) * 2.4);
  }
  return loop;
}

/** Surf: each wave gathers low, breaks bright, then runs back hissing. */
export function surf(seconds: number): Loop {
  const count = Math.max(2, Math.round(seconds / 7.5));
  const waves = Array.from({ length: count }, (_, i) => ({ at: ((i + rand(0.05, 0.55)) * seconds) / count, size: rand(0.55, 1), pan: rand(-0.35, 0.35) }));
  return flowing(seconds, (side) => {
    const deep = smooth(210);
    let a = 0, b = 0, far = 0, level = 0, open = 0, i = 0;
    return (t) => {
      if (i++ % 32 === 0) {
        level = 0;
        let bright = 300;
        for (const w of waves) {
          const since = ((t - w.at + seconds * 1.5) % seconds) - seconds / 2;
          const swell = since < 0 ? Math.exp(since / 0.9) * 0.5 : since < 0.25 ? 0.5 + 2 * since : Math.exp(-(since - 0.25) / 1.7);
          const here = w.size * swell * (1 + (side ? w.pan : -w.pan));
          level += here;
          bright = Math.max(bright, 300 + (4400 * w.size * Math.exp(-Math.max(0, since) / 2.4)) / (1 + Math.exp((0.15 - since) / 0.16)));
        }
        open = smooth(bright);
      }
      const white = Math.random() * 2 - 1;
      a += open * (white - a);
      b += open * (a - b);
      far += deep * (white - far);
      return b * level + far * 0.55;
    };
  });
}
/** Running water: a wash with thousands of bubbles closing in it. */
export function stream(seconds: number): Loop {
  const eddy = wander(seconds, 5);
  const loop = flowing(seconds, () => {
    const top = smooth(1100), deep = smooth(160);
    let a = 0, low = 0;
    return (t) => {
      a += top * (Math.random() * 2 - 1 - a);
      low += deep * (a - low);
      return (a - low) * (0.04 + 0.2 * eddy(t));
    };
  });
  for (let i = Math.round(seconds * 1500); i > 0; i--) {
    const at = Math.random() * seconds;
    if (Math.random() > 0.15 + 1.1 * eddy(at) ** 1.5) continue;
    // A bubble is a short note that rises as it closes.
    const f = 330 * Math.exp(rand(0, 1.9)), n = rand(0.006, 0.026) * Math.sqrt(600 / f) * SAMPLE_RATE, amp = 0.16 * Math.random() ** 2.5;
    let phase = 0;
    lay(loop, at, Math.random(), n, (k) => amp * Math.sin((phase += (6.283 * f * (1 + (1.5 * k) / n)) / SAMPLE_RATE)) * Math.min(1, k / 20) * Math.exp((-5 * k) / n));
  }
  return loop;
}
/** Still water at its edge: small slops, no two together. */
export function lapping(seconds: number): Loop {
  const loop = blank(seconds);
  for (let t = rand(0.2, 1); t < seconds; t += rand(0.7, 2.6)) {
    const pan = rand(0.15, 0.85), size = rand(0.3, 1), dull = smooth(rand(500, 1100)), len = rand(0.35, 0.8) * SAMPLE_RATE;
    let v = 0;
    lay(loop, t, pan, len, (k) => (v += dull * (Math.random() * 2 - 1 - v)) * 0.5 * size * Math.sin((Math.PI * k) / len) ** 2);
    for (let i = Math.round(5 * size); i > 0; i--) {
      const f = rand(280, 900), n = rand(0.012, 0.035) * SAMPLE_RATE, amp = 0.09 * size * Math.random();
      let phase = 0;
      lay(loop, t + rand(0.1, 0.5), pan, n * 4, (k) => amp * Math.sin((phase += (6.283 * f * (1 + (0.5 * k) / n)) / SAMPLE_RATE)) * Math.min(1, k / 30) * Math.exp(-k / n));
    }
  }
  return loop;
}

/** A wood fire: a low breathing body, and sap and splinters going in clusters. */
export function fire(seconds: number): Loop {
  const breath = wander(seconds, 24);
  const loop = flowing(seconds, () => {
    const deep = smooth(520), deeper = smooth(110), top = smooth(2600);
    let low = 0, lower = 0, hiss = 0, b = 0, i = 0;
    return (t) => {
      if (i++ % 64 === 0) b = breath(t);
      const white = Math.random() * 2 - 1;
      low += deep * (white - low);
      lower += deeper * (low - lower);
      hiss += top * (white - hiss);
      return (low - lower * 0.7) * (0.35 + 0.5 * b) + hiss * 0.01 * (0.3 + b);
    };
  });
  for (let t = rand(0, 0.4); t < seconds; t += -Math.log(Math.random()) * 0.42) {
    const pan = rand(0.3, 0.7), size = Math.random() ** 2;
    for (let i = Math.ceil(rand(1, 9) * (0.4 + size)); i > 0; i--) {
      const tau = rand(0.0004, 0.0035) * SAMPLE_RATE, w = (6.283 * rand(700, 5200)) / SAMPLE_RATE, amp = (0.3 + 2.2 * size) * Math.random() ** 2;
      lay(loop, t + Math.random() ** 2 * 0.35, pan, Math.ceil(tau * 6), (k) => amp * Math.exp(-k / tau) * (0.5 * Math.sin(w * k) + 0.5 * (Math.random() * 2 - 1)));
    }
    // A knot letting go.
    if (size > 0.8) lay(loop, t, pan, 0.09 * SAMPLE_RATE, (k) => 0.22 * Math.sin((6.283 * 150 * k) / SAMPLE_RATE) * Math.exp(-k / 420));
  }
  return loop;
}

/** People talking, too far off to follow, in the language of the place. */
export function crowd(tongue: TongueId, seconds: number, people = 9): Loop {
  const loop = blank(seconds);
  // A handful of voices, each caught more than once at another distance.
  const said = Array.from({ length: 12 }, (_, i) =>
    utter(tongue, { kind: (["man", "woman", "man", "woman", "neutral", "child"] as const)[i % 6], self: Math.random() }, rand(0.6, 2.2), ["", "?", "", "!"][i % 4]));
  for (let p = 0; p < people; p++) {
    const pan = rand(0.05, 0.95), dull = smooth(rand(1100, 3200)), level = rand(0.25, 1) ** 1.5;
    for (let t = rand(0, 2); t < seconds; ) {
      const line = said[Math.floor(Math.random() * said.length)], speed = rand(0.92, 1.08), len = Math.floor(line.length / speed) - 1;
      let a = 0, b = 0;
      lay(loop, t, pan, len, (k) => {
        const x = k * speed, i = Math.floor(x);
        a += dull * (line[i] + (line[i + 1] - line[i]) * (x - i) - a);
        b += dull * (a - b);
        return b * level;
      });
      t += len / SAMPLE_RATE + rand(0.4, 3);
    }
  }
  return loop;
}
