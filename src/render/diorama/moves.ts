import type { CharacterAppearance, WalkingStyle } from "../../core/character";
import type { CharacterPose } from "../characters/poses";
import type { RestingExpression } from "../../core/persona";
import { hash } from "./pixels";

/** Everything a body is posed by. Hips and feet are offsets from standing, in model units; the rest are angles, and shares of a face. */
const KEYS = ["hx", "hy", "hz", "lean", "twist", "tilt", "nod", "look", "cock", "alx", "aly", "alz", "el", "wl", "arx", "ary", "arz", "er", "wr", "flx", "fly", "flz", "flp", "frx", "fry", "frz", "frp", "hop", "pitch", "turn", "hat", "brow", "cross", "smile", "maw", "lids", "glee", "gaze"] as const;
export type Key = (typeof KEYS)[number];
export type Stance = Record<Key, number>;
export const keys: readonly Key[] = KEYS;
export const still = () => Object.fromEntries(KEYS.map((k) => [k, 0])) as Stance;
export type Moment = {
  t: number;
  /** 0 to 1 through one go at the pose, in step with the scene's own frames, and how many goes came before. */
  u: number; n: number;
  /** Seconds since the pose began. */
  since: number;
  /** Radians of walking, half a turn to a footfall. */
  stride: number; speed: number; seed: number;
  walk?: ReturnType<typeof walkOf>;
  /** Rising or falling, units a second. */
  climb: number; lift: number;
  /** Gathering speed, or losing it: units a second each second. */
  push: number;
  /** Heels dug in, 0 to 1, and which way they are about to turn: 0 to stop. */
  slide: number; veer: number;
  /** 0 to 1 through a jump. */
  flight: number;
  old: boolean; child: boolean; /** In skirts to the ankle, which shorten a step. */ robed: boolean; mood: RestingExpression; laden: boolean;
};
type Move = (s: Stance, m: Moment) => void;

const { sin, cos, abs, max, min, PI, floor } = Math, TAU = PI * 2;
const part01 = (x: number, a: number, b: number) => { const q = min(1, max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
/** A value through keys: time, value, time, value. Eased between, held at the ends. */
const via = (u: number, ...k: number[]) => { if (u <= k[0]) return k[1]; for (let i = 2; i < k.length; i += 2) if (u < k[i]) return k[i - 1] + (k[i + 1] - k[i - 1]) * part01(u, k[i - 2], k[i]); return k[k.length - 1]; };
/** Up and back down between two times. */
const swell = (u: number, a: number, b: number) => (u <= a || u >= b ? 0 : sin((PI * (u - a)) / (b - a)));
type Side = "l" | "r";
/** One arm: raised to the front, held away from the side, bent, turned in across the body, and cocked at the wrist. */
const arm = (s: Stance, side: Side, raise: number, out = 0.1, bend = 0.2, inward = 0, wrist = 0) => { const k = side === "l" ? 1 : -1; s[`a${side}x`] = -raise; s[`a${side}z`] = out * k; s[`a${side}y`] = -inward * k; s[`e${side}`] = -bend; s[`w${side}`] = wrist; };
const arms = (s: Stance, raise: number, out = 0.1, bend = 0.2, inward = 0, wrist = 0) => { arm(s, "l", raise, out, bend, inward, wrist); arm(s, "r", raise, out, bend, inward, wrist); };
/** One foot, moved from where it stands: outward, up, forward, and heel up (or toe up, below nothing). */
const foot = (s: Stance, side: Side, out: number, up = 0, ahead = 0, tip = 0) => { s[`f${side}x`] = side === "l" ? out : -out; s[`f${side}y`] = up; s[`f${side}z`] = ahead; s[`f${side}p`] = tip; };
const stand = (s: Stance, wide = 0.02, stagger = 0) => { foot(s, "l", wide, 0, stagger); foot(s, "r", wide, 0, -stagger); };
const face = (s: Stance, f: Partial<Pick<Stance, "brow" | "cross" | "smile" | "maw" | "lids" | "glee" | "gaze">>) => Object.assign(s, f);
/** Lips moving over words, with a stop for breath. */
const speak = (s: Stance, t: number, seed: number, loud = 1) => { const phrase = sin(t * 1.1 + seed * 3) > -0.75 ? 1 : 0; s.maw = max(0, sin(t * 15 + seed) * 0.5 + sin(t * 9.3 + seed * 2) * 0.5) * 0.8 * phrase * loud; s.nod += sin(t * 5.1 + seed) * 0.035 * phrase; s.brow += sin(t * 1.7 + seed) * 0.3; };
/** Down on one knee (the right), or both. */
const kneel = (s: Stance, both = false) => { s.hy = both ? -0.2 : -0.17; if (both) { foot(s, "l", 0.02, 0.01, -0.2, 1.3); foot(s, "r", 0.02, 0.01, -0.2, 1.3); } else { foot(s, "l", 0.03, 0, 0.14); foot(s, "r", 0.02, 0.01, -0.2, 1.2); } };
const RESTS: Record<RestingExpression, Partial<Stance>> = { neutral: { smile: 0.09 }, smile: { smile: 0.42, brow: 0.08 }, soft: { smile: 0.2, lids: 0.08 }, serious: { smile: -0.2, cross: 0.35 }, concerned: { smile: -0.4, cross: -0.6, brow: 0.35 } };

/** Hips over the standing foot, a slow breath, and nobody's arms quite the same. */
const idle: Move = (s, m) => {
  const slow = sin(m.t * 0.5 + m.seed * 2), breath = sin(m.t * (m.old ? 1.7 : 2.1) + m.seed), out = 0.1 + (m.seed % 1) * 0.08;
  s.hx = slow * 0.018; s.tilt = -slow * 0.045; s.cock = slow * 0.05; s.hy = -0.006 + breath * 0.004; s.lean = (m.old ? 0.2 : 0.015) + breath * 0.012; s.nod = m.old ? -0.12 : -breath * 0.015;
  arm(s, "l", -0.03 + breath * 0.02, out + breath * 0.015, m.old ? 0.5 : 0.24); arm(s, "r", -0.03 - breath * 0.02, out + breath * 0.015, m.old ? 0.5 : 0.24);
  foot(s, "l", 0.012 + (m.seed % 0.7) * 0.02, 0, slow > 0 ? 0 : 0.02); foot(s, "r", 0.012, 0, slow > 0 ? 0.02 : 0);
};
/** At equal ground speed, shorter steps come more often. Contact is the
 * fraction of a cycle each sole spends on the ground. */
const walks = {
  easy:     { tempo: 1,    contact: 0.58, lift: 1,    sway: 1,    swing: 1,    spring: 1,    lean: 0 },
  brisk:    { tempo: 1.14, contact: 0.55, lift: 1.12, sway: 0.57, swing: 1.18, spring: 0.84, lean: 0.062 },
  measured: { tempo: 0.94, contact: 0.62, lift: 0.8,  sway: 0.78, swing: 0.66, spring: 0.65, lean: -0.035 },
  springy:  { tempo: 1.07, contact: 0.51, lift: 1.32, sway: 0.92, swing: 1.08, spring: 1.61, lean: 0.02 },
  grounded: { tempo: 1.06, contact: 0.65, lift: 0.76, sway: 1.44, swing: 0.76, spring: 0.57, lean: 0.025 },
  loping:   { tempo: 0.86, contact: 0.54, lift: 1.09, sway: 1.32, swing: 1.19, spring: 1.15, lean: 0.04 },
} satisfies Record<WalkingStyle, Record<string, number>>;

/** A person's preferred gait, independent of job, clothing, or who drew them. */
export function walkOf(a: CharacterAppearance, age: number) {
  const style = walks[a.walkStyle ?? "easy"], mass = ((a.physique?.mass ?? 50) - 50) / 100;
  const strength = ((a.physique?.strength ?? 50) - 50) / 100;
  const stoop = a.posture === "stooped", upright = a.posture === "upright";
  const ageEase = Math.max(0, Math.min(1, (age - 55) / 35));
  return {
    tempo: style.tempo * (1 + (stoop ? 0.06 : 0) + ageEase * 0.05),
    contact: style.contact + 0.025 * mass + ageEase * 0.025,
    lift: style.lift * (1 + 0.12 * strength - 0.22 * ageEase),
    sway: style.sway * (1 + 0.21 * mass + (a.posture === "relaxed" ? 0.16 : 0)),
    swing: style.swing * (1 + 0.13 * strength - 0.25 * ageEase),
    spring: style.spring * (1 - 0.24 * mass - 0.24 * ageEase),
    lean: style.lean + (stoop ? 0.16 : upright ? -0.047 : a.posture === "attentive" ? 0.04 : 0) + 0.06 * ageEase,
  };
}

/** One foot through a stride. `p` is 0 as it lands and `duty` as it leaves the ground. */
const tread = (p: number, duty: number, reach: number, high: number, kick: number): [number, number, number] => {
  if (p < duty) { const q = p / duty; return [via(q, 0.72, 0, 1, 0.022), reach * (1 - q * 2), via(q, 0, -0.42, 0.2, 0, 0.62, 0, 1, 0.8)]; }
  const q = (p - duty) / (1 - duty); return [sin(PI * q ** 0.85) * high + swell(q, 0, 0.6) * kick, via(q, 0, -reach, 0.18, -reach * 1.12, 0.84, reach * 1.14, 1, reach), via(q, 0, 0.8, 0.3, 0.9 + kick * 2, 0.75, 0.1, 1, -0.42)];
};
const gait = (s: Stance, m: Moment, reach: number, high: number, kick: number, wide: number, duty = 0.5) => { for (const [side, off] of [["l", 0], ["r", 0.5]] as const) { const p = (((m.stride / TAU + off) % 1) + 1) % 1, k = m.robed ? 0.62 : 1, [y, z, tip] = tread(p, duty, reach * k, high * k, kick * k); foot(s, side, wide, y, z, tip); } };
/** Strides a second at a speed. Short legs at these speeds would blur; past a walk each stride simply carries further. */
export const cadence = (speed: number) => via(speed, 0, 0.9, 1.6, 1.5, 3, 2.05, 7, 2.75, 12, 3.3, 16, 3.7);
const amble: Move = (s, m) => {
  const walk = m.walk ?? walks.easy, kid = m.child ? 1 : 0;
  const merry = m.mood === "smile" ? 1 : m.mood === "serious" ? -0.4 : m.mood === "concerned" ? -0.7 : 0.2;
  const own = 0.9 + (m.seed % 1) * 0.2, duty = walk.contact + (m.laden ? 0.035 : 0);
  const late = cos(m.stride - 0.42), up = -cos((m.stride - PI * duty * 0.6) * 2);
  const support = sin(m.stride) * walk.sway, spring = walk.spring * (m.laden ? 0.55 : 1);
  const reach = (0.165 + kid * 0.012) * duty / (0.58 * walk.tempo);
  gait(s, m, reach, (0.074 + kid * 0.032 + merry * 0.012) * walk.lift, 0.02, 0.006 + (walk.sway - 1) * 0.022, duty);
  s.hy = -0.023 + up * (0.018 + kid * 0.01 + merry * 0.005) * spring;
  s.hop = max(0, up) * (kid * 0.028 + max(0, spring - 1) * 0.021);
  s.hx = support * 0.023; s.tilt = support * 0.06 * own;
  s.twist = -late * 0.18 * own * walk.swing; s.cock = -support * 0.033;
  s.lean = 0.07 + walk.lean - merry * 0.02; s.nod = -s.lean * 0.55 - merry * 0.03 - up * 0.033 * spring;
  const swing = (0.58 + merry * 0.11) * own * walk.swing, bend = 0.3 + (walk.tempo - 1) * 0.8;
  arm(s, "l", -late * swing + 0.05, 0.13, bend + max(0, -late) * 0.4);
  arm(s, "r", late * swing + 0.05, 0.13, bend + max(0, late) * 0.4);
};
/** A jog, opening into a sprint as `fast` goes to 1. */
const bound = (s: Stance, m: Moment, fast: number) => {
  const mix = (jog: number, sprint: number) => jog + (sprint - jog) * fast, duty = mix(0.42, 0.29), own = (0.9 + (m.seed % 1) * 0.2) * (0.65 + 0.35 * (m.walk?.swing ?? 1)), late = cos(m.stride - 0.3), up = -cos((m.stride - PI * duty) * 2), air = max(0, up) ** 1.3;
  gait(s, m, mix(0.19, 0.245), mix(0.11, 0.15), mix(0.09, 0.17), mix(0.004, -0.012), duty);
  s.hy = mix(-0.035, -0.05) + up * mix(0.022, 0.026); s.hop = air * mix(0.045, 0.085) * (m.robed ? 0.7 : 1) * (0.6 + 0.4 * (m.walk?.spring ?? 1)); s.hx = sin(m.stride) * 0.012; s.tilt = sin(m.stride) * mix(0.06, 0.045) * own; s.twist = -late * mix(0.22, 0.34) * own;
  s.lean = mix(0.13, 0.36); s.nod = mix(-0.08, -0.22) - up * 0.04; s.cock = -sin(m.stride) * 0.025;
  const swing = mix(0.82, 1.3) * own, bend = mix(1.05, 1.5); arm(s, "l", -late * swing + mix(0.08, 0.2), mix(0.17, 0.24), bend - late * 0.32, 0.2); arm(s, "r", late * swing + mix(0.08, 0.2), mix(0.17, 0.24), bend + late * 0.32, 0.2);
  face(s, { cross: 0.35 * fast, maw: 0.12 + fast * 0.26, smile: m.child ? 0.8 : max(s.smile, 0.15) });
};
/** Heels dug in, sliding on past where they meant to stop or turn. */
const skid = (s: Stance, m: Moment, k: number) => {
  const flail = sin(m.t * 21 + m.seed), turn = m.veer, blend = (key: Key, to: number) => { s[key] += (to - s[key]) * k; };
  for (const [key, to] of Object.entries({ hy: -0.13, hz: -0.1, hop: 0, lean: -0.34, nod: 0.34, twist: turn * 0.55, tilt: turn * -0.16, hx: 0, cock: turn * 0.12, flx: 0.05, fly: -0.03, flz: 0.24, flp: -0.35, frx: -0.07, fry: 0, frz: turn ? 0.02 : 0.13, frp: turn ? 0.35 : -0.25, alx: -0.75 - flail * 0.3, alz: 0.85 + flail * 0.12, aly: 0, el: -0.35, arx: -0.55 + flail * 0.3, arz: -1.0 + flail * 0.12, ary: 0, er: -0.35, brow: 0.8, maw: 0.5, cross: -0.2 })) blend(key as Key, to);
};
/** Getting about on foot at whatever speed they are really going, from a stroll to a sprint, with the heels in at the end of it. */
const go: Move = (s, m) => {
  // Keyboard walking crosses a tile in 140 ms, or 7.14 tiles/s. Keep the
  // person's step and stance at that pace, then blend through the sprint ramp.
  const run = part01(m.speed, 6.7, 9.8), ease = part01(m.speed, 0.08, 0.84);
  if (ease < 1) idle(s, m);
  if (ease > 0) {
    const at = scratch; Object.assign(at, s, { hx: 0, hy: 0, hz: 0, hop: 0, twist: 0, tilt: 0, cock: 0, nod: 0, lean: 0 });
    if (run < 1) amble(at, m);
    if (run > 0) { const b = scratch2; Object.assign(b, at); bound(b, m, part01(m.speed, 8, 14)); for (const k of KEYS) at[k] += (b[k] - at[k]) * run; }
    for (const k of KEYS) s[k] += (at[k] - s[k]) * ease;
  }
  // Weight goes forward to gather speed and back to lose it.
  s.lean += max(-0.3, min(0.24, m.push * 0.0055)); s.hz += max(-0.04, min(0.03, m.push * 0.0008));
  if (m.slide > 0) skid(s, m, m.slide);
};
const scratch = still(), scratch2 = still();

/** Ways to jump, by how fast they left the ground; `flight` runs 0 to 1. */
const reachUp: Move = (s, m) => { const k = swell(m.flight, 0, 1), down = part01(m.flight, 0.55, 1); arm(s, "r", 2.75 * (1 - down) + 0.5 * down, 0.12 + down * 0.7, 0.2); arm(s, "l", -0.55 * k, 0.5 + down * 0.5, 0.5); foot(s, "l", 0.01, 0.17 * k, 0.14 * k, 0.5); foot(s, "r", 0.01, 0.02, -0.1 * k, 1.1 * k); s.lean = 0.06; s.twist = 0.25 * k; s.nod = -0.2 + down * 0.4; };
const hurdle: Move = (s, m) => { const k = swell(m.flight, 0.02, 1) ** 0.6; foot(s, "l", 0, 0.17 * k, 0.29 * k, -0.35 * k); foot(s, "r", 0.03 * k, 0.17 * k, -0.27 * k, 1.35 * k); arm(s, "r", 1.45 * k, 0.12, 0.35); arm(s, "l", -1.15 * k, 0.35, 0.4); s.lean = 0.26 * k; s.twist = -0.22 * k; s.nod = -0.2; };
const tuck: Move = (s, m) => { const k = swell(m.flight, 0.05, 0.9) ** 0.7; foot(s, "l", 0.02, 0.24 * k, 0.1 * k, 0.5 * k); foot(s, "r", 0.02, 0.22 * k, 0.07 * k, 0.6 * k); arms(s, 1.0 * k + 0.3, 0.2 + (1 - k) * 0.6, 1.1 * k + 0.2, 0.3 * k); s.lean = 0.3 * k; s.hy = 0.02; };
const spin: Move = (s, m) => { const dir = m.seed % 1 > 0.5 ? 1 : -1, k = swell(m.flight, 0.05, 0.92) ** 0.6; s.turn = via(m.flight, 0.06, 0, 0.86, TAU) * dir; arms(s, 0.9 * k, 0.1 + (1 - k) * 0.9, 1.7 * k, 0.6 * k); foot(s, "l", -0.03 * k, 0.05 * k, 0.02, 1.1 * k); foot(s, "r", -0.03 * k, 0.09 * k, -0.04, 1.1 * k); s.nod = -0.1; s.lean = 0.05; };
const star: Move = (s, m) => { const k = swell(m.flight, 0.05, 0.95) ** 0.7; arms(s, 0.2, 0.3 + 1.7 * k, 0.12); foot(s, "l", 0.17 * k, 0.05 * k, 0, 0.7 * k); foot(s, "r", 0.17 * k, 0.05 * k, 0, 0.7 * k); s.nod = -0.18 * k; s.lean = -0.06 * k; };
const click: Move = (s, m) => { const k = swell(m.flight, 0.1, 0.9) ** 0.7, tap = swell(m.flight, 0.38, 0.62); foot(s, "l", 0.2 * k, 0.17 * k, 0, 0.8 * k); foot(s, "r", -0.24 * k - tap * 0.05, 0.15 * k, 0, 0.8 * k); s.tilt = -0.34 * k; s.hx = -0.05 * k; arm(s, "l", 0.5, 1.5 * k + 0.1, 0.3); arm(s, "r", 0.7 * k, 0.8 * k + 0.1, 0.9); s.cock = 0.2 * k; };
const dive: Move = (s, m) => { const k = swell(m.flight, 0.05, 0.86) ** 0.7; s.lean = 0.95 * k; s.nod = -0.7 * k; arms(s, 2.0 * k + 0.2, 0.5 * (1 - k) + 0.12, 0.1); foot(s, "l", 0.03, 0.16 * k, -0.24 * k, 1.5 * k); foot(s, "r", 0.03, 0.2 * k, -0.29 * k, 1.5 * k); s.hy = 0.03 * k; };
export const LEAPS = { reach: reachUp, hurdle, tuck, spin, star, click, dive };
export type Leap = keyof typeof LEAPS;
const CHOICE: [number, Leap[]][] = [[8.5, ["hurdle", "dive", "spin", "hurdle", "tuck"]], [2, ["reach", "hurdle", "click", "tuck", "reach", "spin"]], [-1, ["reach", "star", "tuck", "spin"]]];
/** A different leap from the last. The old and the long-skirted keep to the plain one. */
export const chooseLeap = (speed: number, n: number, seed: number, last: Leap | undefined, plain: boolean): Leap => {
  if (plain) return "reach";
  const list = CHOICE.find(([v]) => speed > v)![1].filter((l) => l !== last); return list[floor(hash(n, floor(seed * 100), 29) * list.length)];
};
/** Coming down: laid over whatever they do next, for `long` seconds. `u` is 0 as they touch. */
export const TOUCHES: Record<"skip" | "squash" | "bounce" | "plant" | "teeter" | "flourish", { long: number; act: (s: Stance, u: number, t: number) => void }> = {
  skip: { long: 0.24, act: (s, u) => { const k = 1 - part01(u, 0.1, 1); s.hy -= 0.085 * k; s.lean += 0.16 * k; s.nod += 0.12 * k; s.alz += 0.4 * k; s.arz -= 0.4 * k; } },
  squash: { long: 0.4, act: (s, u) => { const k = via(u, 0, 1, 0.3, 0.8, 1, 0); s.hy = -0.17 * k; s.lean = 0.36 * k; s.hz = -0.04 * k; arms(s, -0.5 * k, 0.6 * k + 0.1, 0.4); stand(s, 0.05 * k + 0.01, 0.02); s.nod = -0.1 * k; s.lids = max(s.lids, swell(u, 0, 0.4)); } },
  bounce: { long: 0.46, act: (s, u) => { const k = via(u, 0, 1, 0.24, 0.6, 0.4, 0), again = swell(u, 0.34, 0.72), last = swell(u, 0.7, 1); s.hy = -0.13 * k - 0.05 * last; s.hop = again * 0.1; s.lean = 0.2 * k; arms(s, 0.2 + again * 0.6, 0.55 * k + again * 0.7 + 0.1, 0.4); foot(s, "l", 0.03, again * 0.03, 0.03, again * 0.8); foot(s, "r", 0.03, again * 0.03, -0.03, again * 0.8); } },
  plant: { long: 0.62, act: (s, u) => { const k = 1 - part01(u, 0.45, 1); s.hy = -0.22 * k; s.lean = 0.66 * k; s.hz = -0.02; foot(s, "l", 0.06 * k, 0, 0.13 * k); foot(s, "r", 0.1 * k, 0.01 * k, -0.18 * k, 1.1 * k); arm(s, "r", 0.85 * k, 0.05, 0.05); arm(s, "l", -1.2 * k, 0.75 * k + 0.1, 0.25); s.nod = -0.5 * k + swell(u, 0.35, 0.8) * 0.1; s.cross = max(s.cross, 0.6 * k); } },
  teeter: { long: 0.8, act: (s, u, t) => { const k = 1 - part01(u, 0.35, 1), q = sin(t * 17); s.hy = -0.1 * (1 - part01(u, 0, 0.3)) - 0.02 * k; s.lean = 0.3 * k * cos(u * 13); s.tilt = q * 0.07 * k; arm(s, "l", 0.7 + q * 1.2 * k, 1.0 * k + 0.1, 0.25); arm(s, "r", 0.7 - q * 1.2 * k, 1.0 * k + 0.1, 0.25); foot(s, "l", 0.01, 0, 0.05 * k, max(0, s.lean) * 1.3); foot(s, "r", 0.01, max(0, -s.lean) * 0.16, -0.05 * k); s.brow = k; s.maw = 0.6 * k; } },
  flourish: { long: 0.75, act: (s, u) => { const k = via(u, 0, 1, 0.22, 0.4, 0.34, 0), up = swell(u, 0.22, 1) ** 0.5; s.hy = -0.14 * k; s.lean = 0.25 * k - 0.1 * up; arms(s, 0.3, 0.5 * k + 2.05 * up, 0.1 + k * 0.4); stand(s, 0.015); foot(s, "r", 0.01, 0.02 * up, -0.05 * up, 0.8 * up); s.nod = -0.2 * up; s.smile = max(s.smile, up); } },
};
export type Touch = keyof typeof TOUCHES;
/** `drop` is how far they fell, `speed` how fast they are going on. */
export const chooseTouch = (drop: number, speed: number, n: number, seed: number, plain: boolean, merry: boolean): Touch => {
  if (speed > 2) return "skip";
  if (plain) return "squash";
  const roll = hash(n, floor(seed * 100), 31);
  return drop > 2.1 ? (roll < 0.75 ? "plant" : "teeter") : roll < 0.4 ? "squash" : roll < 0.72 ? "bounce" : roll < 0.86 || !merry ? "teeter" : "flourish";
};

/** A blow with both hands: over the shoulder, a held breath, down, and the give as it lands. Half way through is contact. */
const heavy = (low: number, o: { side?: number; deep?: number; one?: boolean } = {}): Move => (s, m) => {
  const up = via(m.u, 0, 0.25, 0.34, 1.06, 0.42, 1, 0.52, -0.12, 0.6, 0.06, 0.78, 0, 1, 0.25), hit = swell(m.u, 0.46, 0.8), side = o.side ?? 0;
  arm(s, "r", low + up * (2.75 - low), 0.12 + side * up * 0.3, 0.15 + up * 1.25, -0.1); if (o.one) arm(s, "l", -0.2 + up * 0.7, 0.5, 0.6); else arm(s, "l", low + up * (2.5 - low), -0.32, 0.25 + up * 1.35, 0.25);
  s.lean = 0.34 + (o.deep ?? 0) - up * 0.62; s.twist = -0.1 + up * (0.35 + side) - hit * side * 0.8; s.hy = -0.03 + up * 0.03 - hit * 0.05; s.hop = swell(m.u, 0.3, 0.52) * 0.03; s.nod = -s.lean * 0.3; foot(s, "l", 0.05, 0, 0.13); foot(s, "r", 0.05, up * 0.015, -0.13, up * 0.4);
  face(s, { cross: 0.8, smile: -0.2, maw: hit * 0.7, lids: hit * 0.5 });
};
/** A thrust: drawn back to the hip, out to the arm's length, back. */
const jab = (reach: number, two = true): Move => (s, m) => {
  const k = via(m.u, 0, -0.2, 0.36, -1, 0.5, 1.1, 0.64, 0.9, 1, -0.1), out = max(0, k), back = max(0, -k);
  arm(s, "r", 0.75 + out * 0.75 - back * 1.1, 0.1, 1.2 - out * 1.1 + back * 0.7, 0.1); if (two) arm(s, "l", 1.05 + out * 0.4 - back * 0.1, -0.1, 0.7 - out * 0.6 + back * 0.5, 0.35); else arm(s, "l", 0.4 - out * 0.8, 0.45, 0.9);
  s.lean = 0.14 + out * 0.34 * reach - back * 0.12; s.twist = -back * 0.5 + out * 0.42; s.hz = out * 0.07 * reach - back * 0.04; s.hy = -0.05; foot(s, "l", 0.03, swell(m.u, 0.38, 0.54) * 0.05, 0.1 + out * 0.12 * reach); foot(s, "r", 0.05, 0, -0.14, out * 0.6); face(s, { cross: 0.9, maw: out * 0.5, smile: -0.2 });
};
/** A flat cut from one side to the other. */
const cut = (low: number, wide: number): Move => (s, m) => { const k = via(m.u, 0, 0.1, 0.36, 1, 0.44, 1, 0.6, -1.05, 0.75, -0.95, 1, 0); arm(s, "r", low, 0.25 + k * 0.85, 0.35 + abs(k) * 0.25, -k * 0.3); arm(s, "l", low * 0.9, -0.2 - k * 0.5, 0.55, 0.4); s.twist = k * -wide; s.hx = k * -0.03; s.tilt = k * 0.06; s.lean = 0.2 + (1.2 - low) * 0.3; s.hy = -0.05; foot(s, "l", 0.08, 0, 0.08); foot(s, "r", 0.08, 0, -0.08); face(s, { cross: 0.8, maw: swell(m.u, 0.42, 0.75) * 0.4 }); };
/** Work on the ground: driven in, levered, thrown aside. */
const spade: Move = (s, m) => { const down = via(m.u, 0, 0, 0.34, -0.5, 0.5, 1, 0.68, 1, 1, 0), toss = via(m.u, 0.62, 0, 0.8, 1, 1, 0); arm(s, "r", 0.7 - down * 0.25 + toss * 0.75, 0.16, 0.95 - down * 0.5); arm(s, "l", 0.95 - down * 0.2 + toss * 0.55, -0.05, 0.6, 0.25); s.lean = 0.42 + down * 0.26 - toss * 0.4; s.twist = toss * 0.75; s.hy = -0.04 - max(0, down) * 0.05; foot(s, "l", 0.05, swell(m.u, 0.24, 0.5) * 0.12, 0.16); foot(s, "r", 0.05, 0, -0.1); face(s, { cross: 0.5, maw: toss * 0.4 }); };
const drag: Move = (s, m) => { const k = via(m.u, 0, 0.6, 0.4, 1, 0.5, 0.95, 0.85, -0.3, 1, 0.6); arm(s, "r", 0.55 + k * 0.6, 0.12, 0.85 - k * 0.7); arm(s, "l", 0.75 + k * 0.6, -0.1, 0.75 - k * 0.65, 0.3); s.lean = 0.3 + k * 0.24; s.hz = -0.03 + k * 0.05; s.twist = k * 0.22; s.hy = -0.05; foot(s, "l", 0.05, 0, 0.13); foot(s, "r", 0.05, 0, -0.12); face(s, { cross: 0.3 }); };
const stooped = (s: Stance, deep = 1) => { s.lean = 0.95 * deep; s.hy = -0.09 * deep; s.hz = -0.06 * deep; s.nod = -0.3 * deep; stand(s, 0.06, 0.03); };
/** A long job is broken now and then: a brow wiped, a back stretched, a look about. True while it lasts. */
const pause = (s: Stance, m: Moment, every = 9): boolean => {
  const k = hash(m.n, floor(m.seed * 100), 3); if (m.n < 2 || k > 1 / every) return false;
  const w = swell(m.u, 0, 1) ** 0.5;
  if (k * every < 0.4) { arm(s, "r", 2.05 * w, 0.1, 1.95 * w + sin(m.u * 14) * 0.12, 0.35 * w); arm(s, "l", 0.1, 0.12, 0.3); s.nod = 0.1 * w; s.lids = w * 0.8; s.maw = 0.25 * w; }
  else if (k * every < 0.7) { arms(s, -0.5 * w, 0.75 * w, 1.75 * w, 0.5 * w); s.lean = -0.24 * w; s.nod = -0.3 * w; s.hz = 0.05 * w; s.lids = w; s.smile = -0.2; }
  else { arms(s, 0.2, 0.12, 0.5); s.look = sin(m.u * TAU) * 0.8; s.twist = s.look * 0.2; s.brow = 0.4; }
  return true;
};
const work = (move: Move, every?: number): Move => (s, m) => { stand(s, 0.045, 0.05); s.cross = 0.12; if (!pause(s, m, every)) move(s, m); };

/** What a hand says while its owner talks: one of these a phrase, each held a moment and let go. */
const TALK: ((s: Stance, k: number, t: number) => void)[] = [
  (s, k) => { arm(s, "r", 0.75 * k, 0.3 * k + 0.1, 1.15 * k + 0.2, -0.25 * k, -0.4 * k); },
  (s, k, t) => { arm(s, "r", 0.8 * k, 0.05, 1.5 * k + 0.2 + sin(t * 9) * 0.14 * k, 0.1); s.nod += k * 0.05; },
  (s, k) => { arms(s, 0.62 * k, 0.34 * k + 0.1, 1.05 * k + 0.2, -0.45 * k); s.brow += 0.4 * k; s.lean -= 0.05 * k; },
  (s, k) => { arm(s, "r", 1.0 * k, -0.1 * k, 2.0 * k + 0.2, 0.75 * k); s.cock += 0.08 * k; },
  (s, k, t) => { arm(s, "l", 0.7 * k, 0.12, 1.35 * k + 0.2, 0.25 * k); arm(s, "r", 0.85 * k, 0, 1.35 * k + 0.2 + max(0, sin(t * 8)) * 0.3 * k, 0.4 * k); },
  (s, k) => { arm(s, "r", 1.75 * k, 0.15, 0.95 * k + 0.2); s.brow += 0.5 * k; },
  (s) => { s.cock += 0.06; },
];
const talk: Move = (s, m) => { idle(s, m); const beat = m.t / 1.45 + m.seed, n = floor(beat), q = beat - n; TALK[floor(hash(n, floor(m.seed * 97), 11) * TALK.length)](s, via(q, 0, 0, 0.22, 1.08, 0.3, 1, 0.72, 0.95, 1, 0), m.t); speak(s, m.t, m.seed); s.twist += sin(m.t * 1.3 + m.seed) * 0.05; };
const listen: Move = (s, m) => { idle(s, m); s.cock += 0.09 * sin(m.t * 0.4 + m.seed); const q = (m.t * 0.3 + m.seed) % 1; s.nod += (swell(q, 0, 0.1) + swell(q, 0.12, 0.22)) * 0.2; s.brow = 0.2 + swell(q, 0.5, 0.8) * 0.5; s.smile = 0.3 + swell(q, 0.4, 0.9) * 0.3; };
const hugged = (s: Stance) => { arms(s, 0.85, -0.12, 2.05, 0.85); s.lean = 0.24; s.nod = 0.22; };
/** A tune's worth of sway, one foot keeping time. */
const beat = (s: Stance, m: Moment, rate: number) => { const q = m.t * rate + m.seed; s.hx = sin(q) * 0.028; s.tilt = -sin(q) * 0.07; s.cock = sin(q) * 0.13; s.nod = abs(sin(q)) * 0.09; s.hy = -abs(sin(q)) * 0.014; stand(s, 0.04, 0.03); foot(s, "l", 0.05, 0, 0.09, -max(0, sin(q * 2)) * 0.5); face(s, { smile: 0.7, glee: sin(m.t * 0.35 + m.seed) > 0.4 ? 1 : 0 }); };
/** Keep the feet and hips on the cushion or chair during an upper-body action. */
export function sitLegs(s: Stance, seat: "sit" | "sit-seat") {
  if (seat === "sit") {
    s.hy = -0.28;
    foot(s, "l", 0.1, 0.02, 0.2, -0.35);
    foot(s, "r", 0.03, 0.02, 0.27, -0.45);
  } else {
    s.hy = 0.035;
    foot(s, "l", 0.03, 0.17, 0.19);
    foot(s, "r", 0.03, 0.17, 0.19);
  }
}
const seated = (s: Stance, m: Moment) => { const breath = sin(m.t * 1.9 + m.seed); sitLegs(s, "sit-seat"); s.lean = 0.03 + breath * 0.014; arms(s, 0.42, 0.06, 0.75, 0.15); };
const astride = (s: Stance) => { s.hy = 0.04; foot(s, "l", 0.15, 0.13, 0.05, -0.2); foot(s, "r", 0.15, 0.13, 0.05, -0.2); };
const flat = (s: Stance, face01: number, m: Moment) => { s.pitch = face01 * 1.52; const w = via(m.since, 0, 1, 0.5, 0); arms(s, face01 > 0 ? 2.1 : 0.3, face01 > 0 ? 0.6 : 1.2 - w * 0.3, 0.7); foot(s, "l", 0.09, 0, 0); foot(s, "r", 0.05, 0, face01 > 0 ? 0 : 0.05); s.cock = 0.4; face(s, { lids: 1, smile: -0.5, maw: w * 0.7 }); };
const strokes = (s: Stance, m: Moment, rate: number) => { const q = m.t * rate + m.seed; for (const [side, off] of [["l", 0], ["r", PI]] as const) { const a = q + off; arm(s, side, 1.7 + cos(a) * 1.35, 0.32 + max(0, sin(a)) * 0.4, 0.5 + max(0, -sin(a)) * 0.6); } foot(s, "l", 0.03, 0.05 + sin(q * 2) * 0.06, -0.05, 1.1); foot(s, "r", 0.03, 0.05 - sin(q * 2) * 0.06, -0.05, 1.1); s.twist = sin(q) * 0.32; };
const pedal = (s: Stance, m: Moment, lean: number, reach: number) => { s.lean = lean; s.nod = -lean * 0.6; s.hy = 0.1; for (const [side, off] of [["l", 0], ["r", PI]] as const) { const a = m.stride * 0.9 + off; foot(s, side, 0.02, 0.13 + sin(a) * 0.07, 0.1 + cos(a) * 0.08); } arms(s, reach, 0.12, 0.35); };

const MOVES: Record<CharacterPose, Move> = {
  idle: go, breathe: (s, m) => { go(s, m); s.brow += 0.1; }, walk: go, run: go,
  setoff: (s, m) => { if (m.speed > 0.4) return go(s, m); const k = via(m.u, 0, -0.6, 0.35, -1, 1, 1); s.lean = 0.05 + k * 0.17; s.hy = -0.04 + k * 0.02; arms(s, -k * 0.5, 0.16, 0.5); foot(s, "l", 0.01, max(0, k) * 0.05, max(0, k) * 0.12); foot(s, "r", 0.01, 0, -0.04, max(0, k) * 0.7); },
  halt: (s, m) => { if (m.speed > 0.8) return go(s, m); idle(s, m); const k = via(m.since, 0, 1, 0.12, 1.1, 0.36, -0.35, 0.6, 0); s.lean += k * 0.13; s.hz = k * 0.03; arms(s, k * 0.4, 0.14 + abs(k) * 0.12, 0.35); foot(s, "l", 0.02, 0, 0.03, max(0, k) * 0.5); foot(s, "r", 0.02, 0, -0.03, max(0, k) * 0.5); },
  climb: (s, m) => { const a = sin(m.t * 9 + m.seed); arm(s, "l", 2.55 + a * 0.5, 0.12, 0.6 - a * 0.5); arm(s, "r", 2.55 - a * 0.5, 0.12, 0.6 + a * 0.5); foot(s, "l", 0.06, 0.12 - a * 0.1, 0.1, 0.3); foot(s, "r", 0.06, 0.12 + a * 0.1, 0.1, 0.3); s.hx = a * 0.03; s.tilt = -a * 0.1; s.nod = -0.42; face(s, { cross: 0.6, maw: 0.2, smile: -0.1 }); },
  wade: (s, m) => { const a = cos(m.stride); gait(s, m, 0.11, 0.1, 0, 0.03); arm(s, "l", -a * 0.35 + 0.2, 0.95, 0.5); arm(s, "r", a * 0.35 + 0.2, 0.95, 0.5); s.twist = -a * 0.24; s.lean = 0.12; s.hy = -0.02; s.tilt = sin(m.stride) * 0.09; face(s, { brow: 0.4, smile: 0 }); },
  swim: (s, m) => { strokes(s, m, 5); s.lean = 1.12; s.nod = -0.92; s.hz = -0.1; s.maw = max(0, sin(m.t * 5)) * 0.5; },
  tread: (s, m) => { const q = m.t * 4.4 + m.seed; arms(s, 0.95 + sin(q) * 0.16, 0.75 + cos(q) * 0.3, 0.5); foot(s, "l", 0.05, 0.06 + sin(q) * 0.05, cos(q) * 0.1, 0.6); foot(s, "r", 0.05, 0.06 - sin(q) * 0.05, -cos(q) * 0.1, 0.6); s.hy = sin(q * 0.5) * 0.02; s.lean = 0.08; s.nod = -0.14; face(s, { brow: 0.4, maw: 0.15 }); },
  surface: (s, m) => { const k = via(m.u, 0, 0, 0.3, 1, 1, 0.2); arms(s, 1.3 + k, 0.8, 0.4); s.nod = -0.6 * k; s.hy = k * 0.05; face(s, { maw: k, brow: 1, lids: 1 - k }); },
  carry: (s, m) => { go(s, m); arms(s, 1.1, -0.04, 0.95, 0.2); s.lean -= 0.1; s.hy -= 0.012; },
  bear: (s, m) => { go(s, m); arms(s, 0.12, 0.12, 0.35); s.lean += 0.05; s.nod -= 0.05; s.hy -= 0.015; s.cross = 0.4; },
  pickup: (s, m) => { const k = via(m.u, 0, 0, 0.4, 1, 0.55, 1, 0.9, 0); s.lean = 0.85 * k; s.hy = -0.15 * k; s.hz = -0.05 * k; s.nod = -0.25 * k; arm(s, "r", 0.75 * k + swell(m.u, 0.55, 1) * 0.7, 0.05, 0.15 + swell(m.u, 0.55, 1) * 0.9, 0.2); arm(s, "l", -0.2 * k, 0.3 * k + 0.1, 0.5); foot(s, "l", 0.03, 0, 0.06); foot(s, "r", 0.03, 0, -0.07, k * 0.6); s.smile = 0.3; },
  drop: (s, m) => { const k = via(m.u, 0, 0, 0.4, 1, 0.6, 1, 1, 0); s.lean = 0.6 * k; s.hy = -0.09 * k; arms(s, 0.7 * k, 0.05 + part01(m.u, 0.45, 0.6) * 0.3, 0.3); stand(s, 0.05); },
  lift: (s, m) => { const k = via(m.u, 0, 1, 0.45, 0.8, 0.8, -0.1, 1, 0); s.lean = 0.7 * k - 0.05; s.hy = -0.14 * k; arms(s, 1.05 - k * 0.3, -0.05, 0.3 + (1 - k) * 0.8, 0.2); stand(s, 0.07); face(s, { cross: 0.9, maw: k * 0.4, smile: -0.4 }); },
  give: (s, m) => { idle(s, m); const k = via(m.u, 0, 0, 0.4, 1, 0.75, 1, 1, 0.1); arms(s, 0.35 + k * 0.85, 0.02, 0.95 - k * 0.65, 0.15); s.lean = 0.05 + k * 0.17; s.nod = -k * 0.05; s.smile = 0.6; s.brow = 0.3; },
  receive: (s, m) => { idle(s, m); const k = via(m.u, 0, 0.2, 0.3, 1, 0.55, 1, 1, 0.15); arms(s, 0.3 + k * 0.7, 0.06, 0.5 + (1 - k) * 0.8, 0.1, -0.4); s.lean = 0.04 + k * 0.12; s.nod = part01(m.u, 0.6, 0.9) * 0.24; s.smile = 0.7; s.brow = 0.4; },
  pay: (s, m) => { idle(s, m); arm(s, "l", 0.7, 0, 1.2, 0.35); arm(s, "r", 0.85 + sin(m.u * TAU * 2) * 0.12, 0.02, 0.95, 0.45); s.nod = 0.22; s.lids = 0.2; },
  talk, listen, gesture: (s, m) => { talk(s, m); const k = 0.75 + sin(m.t * 2.2 + m.seed) * 0.25; arms(s, 0.7 * k, 0.45 * k, 1.05, -0.5 * k); s.brow = 0.5; },
  point: (s, m) => { idle(s, m); const k = via(m.since, 0, 0, 0.16, 1.12, 0.26, 1); arm(s, "r", 1.5 * k, 0.05, 0.4 * (1 - k)); arm(s, "l", -0.1, 0.45, 1.5, 0.8); s.twist = 0.2 * k; s.lean = 0.08 * k; s.brow = 0.4; s.maw = swell(m.since % 1.2, 0, 0.5) * 0.5; },
  beckon: (s, m) => { idle(s, m); const q = max(0, sin(m.t * 8)); arm(s, "r", 1.45, 0.1, 0.4 + q * 1.35, 0, q * 0.5); s.lean = -0.03; s.cock = 0.12; face(s, { smile: 0.9, brow: 0.5 }); },
  nod: (s, m) => { idle(s, m); s.nod = (swell(m.u, 0, 0.45) + swell(m.u, 0.45, 0.9) * 0.6) * 0.42; s.smile = 0.5; s.lids = swell(m.u, 0, 0.5) * 0.6; },
  "shake-head": (s, m) => { idle(s, m); s.look = sin(m.since * 13) * 0.42; s.smile = -0.3; s.cross = 0.4; s.lids = 0.3; },
  wave: (s, m) => { idle(s, m); const q = sin(m.t * 12), k = via(m.since, 0, 0, 0.18, 1.1, 0.28, 1); arm(s, "r", 0.35, 2.2 * k + q * 0.24, 0.3 + q * 0.2); s.tilt += 0.05 * k; s.hop = max(0, sin(m.t * 6)) * (m.child ? 0.06 : 0.012); face(s, { smile: 1, glee: m.mood === "smile" || m.child ? 1 : 0, brow: 0.5, maw: 0.35 }); },
  "raise-hand": (s, m) => { idle(s, m); const k = via(m.since, 0, 0, 0.2, 1.08, 0.3, 1); arm(s, "r", 2.7 * k, 0.15, 0.35 * (1 - k) + 0.1); s.hy = 0.012 * k; foot(s, "r", 0.01, 0, 0, 0.35 * k); s.brow = 0.6; },
  "halt-hand": (s, m) => { idle(s, m); const k = via(m.since, 0, 0, 0.13, 1.15, 0.22, 1); arm(s, "r", 1.45 * k, 0.02, 0.15, 0, -1.2 * k); s.lean = -0.04; foot(s, "l", 0.05, 0, 0.09 * k); foot(s, "r", 0.05, 0, -0.06); face(s, { cross: 1, smile: -0.6 }); },
  shrug: (s, m) => { idle(s, m); const k = via(m.u, 0, 0, 0.3, 1.1, 0.4, 1, 0.75, 1, 1, 0); arms(s, 0.35 * k, 0.55 * k + 0.1, 1.45 * k + 0.2, -0.9 * k); s.hy = 0.014 * k; s.cock = 0.2 * k; s.nod = -0.06 * k; face(s, { brow: k, smile: -0.35 * k, cross: -0.4 * k }); },
  "fold-arms": (s, m) => { idle(s, m); arm(s, "l", 0.62, -0.12, 1.55, 1.0); arm(s, "r", 0.74, -0.08, 1.6, 0.95); s.lean = -0.05; foot(s, "l", 0.05, 0, 0.05, -max(0, sin(m.t * 7)) * 0.4 * (sin(m.t * 0.6 + m.seed) > 0.3 ? 1 : 0)); s.cross += 0.25; s.look = sin(m.t * 0.45 + m.seed) * 0.35; },
  "inspect-held": (s, m) => { idle(s, m); const k = via(m.u, 0, 0, 0.25, 1, 0.8, 1, 1, 0); arm(s, "r", 1.05 * k, -0.02, 1.35 * k + 0.2, 0.3 * k, sin(m.t * 3) * 0.5 * k); arm(s, "l", 0.75 * k, 0, 1.35 * k + 0.2, 0.55 * k); s.nod = 0.2 * k; s.cock = sin(m.t * 1.6) * 0.18 * k; s.brow = 0.6 * k; },
  "adjust-hat": (s, m) => { idle(s, m); const k = via(m.u, 0, 0, 0.3, 1, 0.75, 1, 1, 0); arm(s, "r", 2.25 * k, 0.16 * k + 0.1, 1.55 * k + 0.2, 0.2 * k); s.hat = swell(m.u, 0.35, 0.7) * 0.14; s.nod = 0.12 * k; s.smile = 0.4; },
  straighten: (s, m) => { idle(s, m); const k = via(m.u, 0, 0, 0.3, 1, 0.75, 1, 1, 0); arms(s, 0.55 * k, 0, 1.55 * k + 0.2 - swell(m.u, 0.4, 0.7) * 0.7, 0.55 * k); s.lean = -0.06 * k; s.nod = 0.22 * k; },
  "touch-face": (s, m) => { idle(s, m); const k = via(m.u, 0, 0, 0.3, 1, 0.75, 1, 1, 0); arm(s, "r", 1.42 * k, -0.05, 2.15 * k + 0.2 + sin(m.t * 16) * 0.06 * k, 0.32 * k); s.cock = 0.14 * k; s.nod = 0.06 * k; s.gaze = 0.5 * k; s.brow = 0.35 * k; },
  recover: (s, m) => { idle(s, m); const k = 1 - part01(m.u, 0, 1); s.lean += 0.24 * k; s.hy -= 0.07 * k; arms(s, 0.2 * k, 0.12 + 0.5 * k, 0.4); stand(s, 0.03 + 0.03 * k, 0.05 * k); },

  swing: heavy(0.75, { side: 0.35, one: true }), chop: heavy(0.7, { deep: 0.1 }), "axe-chop": heavy(1.0, { side: 0.5 }), "pick-strike": heavy(0.55, { deep: 0.2 }), "stick-swing": cut(1.15, 0.95), slash: cut(1.3, 0.75), "scythe-sweep": cut(0.55, 1.1), "sickle-cut": (s, m) => { cut(0.45, 0.6)(s, m); s.lean = 0.8; s.hy = -0.13; arm(s, "l", 0.75, -0.1, 0.3, 0.2); },
  thrust: jab(1), "spear-thrust": jab(1.25), "knife-thrust": jab(0.8, false), "pitchfork-jab": (s, m) => { jab(0.9)(s, m); s.lean += 0.14; const toss = swell(m.u, 0.6, 1); s.arx -= toss * 0.8; s.alx -= toss * 0.6; s.twist += toss * 0.4; },
  dig: spade, "shovel-dig": spade, till: (s, m) => { heavy(0.45, { deep: 0.28 })(s, m); s.hz = -part01(m.u, 0.6, 0.9) * 0.05; }, "rake-pull": drag, reap: (s, m) => { cut(0.4, 0.5)(s, m); s.lean = 0.95; s.hy = -0.12; s.nod = -0.3; arm(s, "l", 0.8, -0.05, 0.25, 0.25); },
  "spear-throw": (s, m) => { const k = via(m.u, 0, 0, 0.4, -1, 0.52, 1.1, 0.7, 0.9, 1, 0); arm(s, "r", 2.2 + k * 0.7 * (k < 0 ? 0.6 : -1.5), 0.3, k < 0 ? 1.5 : 0.15); arm(s, "l", 1.3 - max(0, k) * 1.5, 0.15, 0.2); s.lean = k * 0.38; s.twist = k * 0.62; s.hz = k * 0.06; foot(s, "l", 0.03, swell(m.u, 0.36, 0.54) * 0.09, 0.12 + max(0, k) * 0.12); foot(s, "r", 0.04, 0, -0.12, max(0, k) * 0.9); face(s, { cross: 0.8, maw: max(0, k) * 0.7 }); },
  cast: (s, m) => { const k = via(m.u, 0, 0, 0.4, 1, 0.55, -0.4, 0.75, 0, 1, 0); arm(s, "r", 1.05 + k * 1.6, 0.14, 0.35 + max(0, k) * 1.2); arm(s, "l", 0.7 + k * 0.6, 0, 1.0, 0.4); s.lean = -k * 0.2; s.twist = -k * 0.2; stand(s, 0.04, 0.06); s.gaze = 0; s.maw = swell(m.u, 0.45, 0.8) * 0.4; },
  draw: (s, m) => { const k = part01(m.u, 0, 0.7), shot = swell(m.u, 0.86, 1); arm(s, "l", 1.55, 0.25, 0.02); arm(s, "r", 1.5, 0.2 + k * 0.5, 0.5 + k * 1.75, 0.6 - k * 0.3); s.twist = -0.62; s.look = 0.6; s.lean = -0.03 - shot * 0.05; stand(s, 0.05, 0.07); face(s, { cross: 0.7, gaze: 0 }); s.nod = 0.02; },
  whirl: (s, m) => { const q = m.t * 15; arm(s, "r", 2.85 + sin(q) * 0.2, 0.25 + cos(q) * 0.3, 0.3 + cos(q) * 0.3); arm(s, "l", 1.2, 0.3, 0.3); s.hx = cos(q) * 0.018; s.tilt = sin(q) * 0.04; s.lean = -0.04; stand(s, 0.06, 0.08); face(s, { cross: 0.7 }); },
  plunge: (s, m) => { const k = via(m.u, 0, 1, 0.35, 1.05, 0.5, 0, 0.8, 0, 1, 0.2); arms(s, 0.65 + k * 2.1, -0.18, 0.3 + k * 0.6, 0.25); s.lean = 0.7 - k * 0.85; s.hy = -0.16 + k * 0.15; stand(s, 0.08); face(s, { cross: 1, maw: 0.7 }); },
  kick: (s, m) => { const k = via(m.u, 0, -0.5, 0.3, -1, 0.5, 1.1, 0.7, 0.8, 1, 0); foot(s, "r", 0.01, max(0, k) * 0.2 + 0.03, k * 0.27, k < 0 ? 0.8 : -0.6); foot(s, "l", 0.02); s.lean = -max(0, k) * 0.3; arm(s, "l", k * 0.7, 0.6, 0.5); arm(s, "r", -k * 0.5, 0.7, 0.5); s.twist = k * 0.3; face(s, { cross: 0.6, maw: max(0, k) * 0.4 }); },
  spin: (s) => { arm(s, "r", 1.4, 0.5, 0.05); arm(s, "l", 0.3, 1.25, 0.2); s.hy = -0.05; s.lean = 0.14; stand(s, 0.09, 0.1); s.tilt = 0.12; face(s, { cross: 0.8, maw: 0.8 }); },
  carve: (s, m) => { kneel(s); const k = sin(m.since * 9); arm(s, "r", 0.75 + k * 0.2, 0, 0.6, 0.3); arm(s, "l", 0.85, 0, 0.5, 0.35); s.lean = 0.62; s.nod = -0.1; s.cross = 0.4; },

  work: work((s, m) => { const q = sin(m.u * TAU), r = cos(m.u * TAU); arm(s, "r", 0.95 + q * 0.28, 0.04, 0.85, 0.25); arm(s, "l", 0.9 + r * 0.18, 0.02, 0.85, 0.35); s.lean = 0.24 + q * 0.04; s.nod = 0.12; s.twist = r * 0.06; }),
  "work-stir": work((s, m) => { const q = m.u * TAU; arm(s, "r", 0.88 + sin(q) * 0.24, 0.05 + cos(q) * 0.22, 0.8, 0.3); arm(s, "l", 1.05 + sin(q) * 0.24, -0.02 - cos(q) * 0.22, 0.75, 0.35); s.hx = cos(q) * 0.024; s.hz = sin(q) * 0.018; s.lean = 0.2 + sin(q) * 0.05; s.tilt = -cos(q) * 0.05; s.nod = 0.16; if (m.n % 6 === 5) { s.nod = -0.1 * swell(m.u, 0, 1); s.lids = swell(m.u, 0.2, 0.8); s.smile = 0.6; } }, 12),
  "work-knead": work((s, m) => { const k = via(m.u, 0, 0, 0.45, 1, 0.6, 1, 1, 0); arms(s, 0.72 + k * 0.4, 0, 0.75 - k * 0.6, 0.18); s.lean = 0.2 + k * 0.26; s.hy = -k * 0.035; s.hz = k * 0.035; s.twist = (m.n % 2 ? 1 : -1) * swell(m.u, 0.6, 1) * 0.22; s.nod = 0.06; s.cross = k * 0.5; }),
  "work-pound": work((s, m) => { const k = via(m.u, 0, 0.2, 0.38, 1.08, 0.46, 1, 0.54, -0.08, 0.7, 0, 1, 0.2); arm(s, "r", 0.85 + k * 1.45, -0.1, 0.75, 0.3); arm(s, "l", 0.75 + k * 1.45, -0.1, 0.9, 0.35); s.lean = 0.3 - k * 0.36; s.hy = -0.03 + k * 0.03 - swell(m.u, 0.48, 0.72) * 0.05; foot(s, "l", 0.05, 0, 0.05, max(0, k) * 0.35); foot(s, "r", 0.05, 0, -0.05, max(0, k) * 0.35); face(s, { cross: 0.6, maw: swell(m.u, 0.46, 0.7) * 0.6 }); }),
  "work-quern": work((s, m) => { kneel(s, true); const q = m.u * TAU; arm(s, "r", 0.72 + sin(q) * 0.24, 0.06 + cos(q) * 0.3, 0.55, 0.2); if (m.n % 4 === 3) arm(s, "l", 0.7, 0.35 - swell(m.u, 0.2, 0.9) * 0.45, 0.8, 0.3); else arm(s, "l", 0.62, 0, 0.45, 0.2); s.hx = cos(q) * 0.03; s.lean = 0.42 + sin(q) * 0.07; s.twist = cos(q) * 0.1; s.nod = 0.02; }),
  "work-grind": work((s, m) => { kneel(s, true); const k = via(m.u, 0, 0, 0.45, 1, 0.55, 1, 1, 0); arms(s, 0.7 + k * 0.42, 0, 0.75 - k * 0.65, 0.14); s.lean = 0.42 + k * 0.36; s.hz = k * 0.05; s.nod = -0.1; s.cross = k * 0.4; }),
  "work-weave": work((s, m) => { const left = m.n % 2 ? 1 : -1, k = via(m.u, 0, -1, 0.5, 1, 1, 1), knock = swell(m.u, 0.6, 0.9); arm(s, "r", 0.95 - knock * 0.2, 0.12 + max(0, k * -left) * 0.4, 0.85, 0.2); arm(s, "l", 0.95 - knock * 0.2, 0.12 + max(0, k * left) * 0.4, 0.85, 0.2); s.look = k * left * 0.22; s.twist = k * left * 0.12; s.lean = 0.16 - knock * 0.1; s.nod = 0.16; foot(s, left > 0 ? "l" : "r", 0.03, 0, 0.07, knock * 0.5); }),
  "work-scrub": work((s, m) => { kneel(s, true); const q = sin(m.u * TAU * 2); arms(s, 0.78 + q * 0.26, 0, 0.55 - q * 0.3, 0.22); s.lean = 0.62 + q * 0.07; s.nod = -0.2; s.hz = q * 0.02; s.cross = 0.4; }),
  "work-rinse": work((s, m) => { const wring = m.n % 3 === 2, q = sin(m.u * TAU); if (wring) { const k = swell(m.u, 0, 1); arm(s, "l", 1.05, 0.05, 1.05, 0.2, k * 1.2); arm(s, "r", 1.05, 0.05, 1.05, 0.2, -k * 1.2); s.lean = 0.16; s.cross = k; s.nod = 0.1; } else { stooped(s, 0.95); arm(s, "l", 0.7 + q * 0.12, 0.14 + q * 0.2, 0.1); arm(s, "r", 0.7 - q * 0.12, 0.14 - q * 0.2, 0.1); s.twist = q * 0.14; } }),
  "work-fish": work((s, m) => { const bite = m.n % 7 === 5 ? via(m.u, 0, 0, 0.2, 1.1, 0.4, 0.7, 0.55, 1, 1, 0) : 0, idleBob = sin(m.t * 1.4 + m.seed); arm(s, "r", 0.95 + bite * 0.95, 0.06, 0.55 + bite * 0.5, 0.15); arm(s, "l", 0.8 + bite * 0.95, -0.05, 0.75 + bite * 0.4, 0.45); s.lean = 0.02 - bite * 0.3 + idleBob * 0.01; s.nod = 0.12 - bite * 0.1; s.hy = -bite * 0.03; stand(s, 0.05, 0.05 + bite * 0.03); face(s, bite > 0.2 ? { brow: 1, maw: 0.6, smile: 0.8 } : { lids: 0.25, smile: 0.2 }); }, 30),
  "work-hang": work((s, m) => { const down = m.n % 3 === 2 ? swell(m.u, 0, 1) : 0, q = sin(m.u * TAU); arm(s, "l", 2.6 - down * 1.9, 0.14, 0.32 + q * 0.12); arm(s, "r", 2.65 - down * 1.9, 0.12 + q * 0.12, 0.3 - q * 0.12); s.lean = -0.06 + down * 0.75; s.hy = (1 - down) * 0.012 - down * 0.08; s.nod = -0.34 * (1 - down); foot(s, "l", 0.03, 0, 0.02, (1 - down) * 0.4); foot(s, "r", 0.03, 0, -0.02, (1 - down) * 0.4); }),
  "work-tend": work((s, m) => { const left = m.n % 2, k = swell(m.u, 0.1, 0.6), tuck = swell(m.u, 0.55, 1); stooped(s, 0.92 - tuck * 0.12); arm(s, left ? "l" : "r", 0.55 + k * 0.35, 0.08 + tuck * 0.25, 0.2 + tuck * 0.9, 0.2); arm(s, left ? "r" : "l", 0.6, 0.12, 0.35, 0.15); s.twist = (left ? 1 : -1) * (k - tuck) * 0.14; s.look = (left ? 1 : -1) * 0.12; }),
  "work-sort": work((s, m) => { const k = via(m.u, 0, -1, 0.45, 1, 0.6, 1, 1, -1); arm(s, "r", 0.82 + swell(m.u, 0, 0.5) * 0.2, 0.1 + max(0, -k) * 0.45, 0.75, 0.3); arm(s, "l", 0.8 + swell(m.u, 0.5, 1) * 0.2, 0.1 + max(0, k) * 0.45, 0.75, 0.3); s.look = k * 0.3; s.twist = k * 0.1; s.nod = 0.2; s.lean = 0.24; }),
  "work-check": work((s, m) => { arm(s, "l", 0.75, 0, 1.15, 0.35); arm(s, "r", 0.85 + sin(m.t * 3) * 0.05, 0.02, 1.15, 0.35); s.nod = m.n % 3 === 1 ? -0.12 : 0.24; s.look = m.n % 3 === 1 ? 0.4 : 0; s.brow = 0.3; s.lean = 0.05; }),
  "work-hammer": work((s, m) => { const tap = m.n % 4 === 3, k = via(m.u, 0, 0.1, 0.36, 1.06, 0.44, 1, 0.52, -0.12, 0.62, 0.16, 0.74, 0, 1, 0.1) * (tap ? 0.35 : 1); arm(s, "r", 0.85 + k * 1.55, 0.1 + max(0, k) * 0.16, 0.45 + max(0, k) * 0.95); arm(s, "l", 0.8, -0.06, 0.6, 0.3); s.lean = 0.28 - k * 0.24; s.twist = -k * 0.26; s.hy = -swell(m.u, 0.46, 0.7) * 0.025; s.nod = 0.06; face(s, { cross: 0.7, lids: swell(m.u, 0.46, 0.64) * 0.8, maw: swell(m.u, 0.46, 0.7) * 0.25 }); }),
  "work-saw": work((s, m) => { const k = sin(m.u * TAU); arm(s, "r", 0.65 + k * 0.42, 0.06, 0.75 - k * 0.6, 0.18, -0.29 - k * 0.27); arm(s, "l", 0.75, 0.02, 0.3, 0.2); s.lean = 0.52 + k * 0.09; s.twist = k * 0.22; s.hz = k * 0.025; s.nod = -0.12; foot(s, "l", 0.05, 0.1, 0.16); foot(s, "r", 0.05, 0, -0.12); s.cross = 0.4; }),
  "work-sweep": work((s, m) => { const k = sin(m.u * TAU), side = floor(m.n / 3) % 2 ? 1 : -1; arm(s, "r", 0.85 + k * 0.12, 0.08, 1.0, 0.3 + k * 0.2 * side); arm(s, "l", 0.62 + k * 0.12, -0.02 + k * 0.3 * side, 0.5, 0.35); s.twist = k * 0.42 * side; s.lean = 0.28; s.hx = k * 0.025 * side; s.nod = 0.08; foot(s, "l", 0.03, max(0, k) * 0.02, 0.06 + k * 0.03); foot(s, "r", 0.03, 0, -0.06); }),
  "work-write": work((s, m) => { const think = m.n % 5 === 4 ? swell(m.u, 0, 1) : 0; arm(s, "l", 0.72, -0.02, 1.35, 0.45); arm(s, "r", 0.92 + think * 0.45, 0, 1.2 + think * 0.85 + sin(m.t * 17) * 0.035 * (1 - think), 0.42 + sin(m.t * 5) * 0.09 * (1 - think)); s.nod = 0.26 - think * 0.5; s.cock = think * 0.18; s.gaze = think * 0.6; s.brow = think * 0.7; s.lean = 0.08; }, 14),
  "work-pour": work((s, m) => { const k = via(m.u, 0, 0, 0.3, 1, 0.75, 1, 1, 0); arm(s, "r", 1.05 + k * 0.6, 0.1, 0.95 - k * 0.15, 0.4, -k * 1.0); arm(s, "l", 0.72, -0.04, 0.95, 0.35); s.cock = k * 0.13; s.lean = 0.08 + k * 0.05; s.nod = 0.14; s.lids = 0.15; }),
  "work-crank": work((s, m) => { const q = m.u * TAU; arm(s, "r", 0.95 + sin(q) * 0.42, 0.08, 0.7 + cos(q) * 0.4); arm(s, "l", 0.7, 0.02, 0.7, 0.3); s.lean = 0.16 + sin(q) * 0.09; s.hy = -abs(cos(q)) * 0.02; s.twist = cos(q) * 0.13; }),
  "work-scrape": work((s, m) => { const k = via(m.u, 0, 0, 0.35, 1, 0.45, 1, 0.9, 0); arms(s, 0.68 + k * 0.5, 0.05, 0.95 - k * 0.75, 0.05); s.lean = 0.3 + k * 0.28; s.hz = k * 0.035 - 0.01; s.nod = -0.02; s.cross = 0.5; }),
  "work-chisel": work((s, m) => { const taps = m.n % 5 === 4 ? 0 : max(0, sin(m.u * TAU * 2 - 0.6)); arm(s, "r", 0.95 + taps * 0.5, 0.1, 0.8 + taps * 0.55, 0.12); arm(s, "l", 0.9, -0.05, 0.75, 0.3); s.lean = 0.28; s.nod = 0.1; s.cross = 0.5; if (m.n % 5 === 4) { s.lean = 0.4; s.maw = 0.35; s.brow = 0.2; s.nod = 0; } }),
  "work-throw": work((s, m) => { const k = swell(m.u, 0, 1); arms(s, 0.72 + k * 0.17, -0.02, 0.85, 0.3 + sin(m.t * 7) * 0.02); s.lean = 0.36 - k * 0.06; s.nod = 0.16; foot(s, "r", 0.04, max(0, sin(m.t * 6)) * 0.03, 0.05 + sin(m.t * 6) * 0.05); foot(s, "l", 0.04); s.lids = 0.15; s.smile = 0.3; }),
  "play-strum": (s, m) => { beat(s, m, 5.2); arm(s, "l", 0.95, 0.35, 1.25, 0.25, sin(m.t * 2.6) * 0.1); arm(s, "r", 0.62 + sin(m.u * TAU * 2) * 0.1, 0.1, 1.42 + sin(m.u * TAU * 2) * 0.24, 0.6); s.maw = max(0, sin(m.t * 3.1)) * 0.5; },
  "play-drum": (s, m) => { beat(s, m, 5.2); const a = sin(m.u * TAU); arm(s, "l", 0.8 + max(0, a) * 0.5, 0.05, 0.95 + max(0, a) * 0.3, 0.25); arm(s, "r", 0.8 + max(0, -a) * 0.5, 0.05, 0.95 + max(0, -a) * 0.3, 0.25); },
  "play-flute": (s, m) => { beat(s, m, 2.6); arm(s, "r", 1.3, 0.12, 1.62, 0.5 + sin(m.t * 9) * 0.02); arm(s, "l", 1.25, -0.08, 1.55, 0.85); s.look = -0.18; s.lids = 0.7; s.glee = 0; s.maw = 0.12; s.lean = sin(m.t * 1.3) * 0.08; },
  pray: (s, m) => { idle(s, m); const k = swell((m.t * 0.13 + m.seed) % 1, 0.1, 0.75); arms(s, 0.92, -0.2, 1.62, 0.48); s.nod = 0.22 + k * 0.2; s.lean = 0.05 + k * 0.4; s.lids = 1; s.smile = 0.1; s.maw = max(0, sin(m.t * 6)) * 0.12; },
  cense: (s, m) => { const q = sin(m.u * TAU); arm(s, "r", 0.85 + q * 0.35, 0.12, 0.45); arm(s, "l", 0.7, -0.05, 1.4, 0.55); s.nod = 0.1; s.lids = 0.4; s.twist = q * 0.06; stand(s, 0.02); },
  call: (s, m) => { idle(s, m); const q = (m.t * 0.55 + m.seed) % 1, k = via(q, 0, 0, 0.14, 1.05, 0.55, 1, 0.75, 0.15, 1, 0); arm(s, "r", 1.35 * k + 0.1, -0.02, 2.0 * k + 0.2, 0.22); arm(s, "l", -0.1, 0.4 * k + 0.1, 1.3 * k + 0.2, 0.6 * k); s.lean = -0.13 * k; s.nod = -0.18 * k; s.hy = 0.01 * k; foot(s, "l", 0.02, 0, 0.02, 0.35 * k); foot(s, "r", 0.02, 0, 0, 0.35 * k); face(s, { maw: k * (0.8 + sin(m.t * 17) * 0.2), brow: k * 0.8 }); },

  bow: (s, m) => { const k = via(m.u, 0, 0, 0.35, 1, 0.65, 1, 1, 0.05); s.lean = 0.82 * k; s.nod = 0.22 * k; s.hz = -0.06 * k; arms(s, 0.25 * k, 0.04, 0.12); s.lids = k; s.smile = 0.3; },
  "fist-salute": (s, m) => { const k = via(m.u, 0, 0, 0.25, 1, 0.75, 1, 1, 0.1), q = swell(m.u, 0.35, 0.7); arms(s, 0.98 * k + q * 0.12, -0.14 * k, 1.5 * k + 0.15, 0.5 * k); s.lean = 0.12 * k + q * 0.2; s.nod = 0.16 * k; s.smile = 0.4; },
  palms: (s, m) => { const k = via(m.u, 0, 0, 0.25, 1, 0.75, 1, 1, 0.1); arms(s, 0.95 * k, -0.2 * k, 1.68 * k + 0.15, 0.48 * k); s.nod = 0.26 * swell(m.u, 0.2, 0.9); s.lean = 0.15 * k; s.lids = swell(m.u, 0.2, 0.8); s.smile = 0.7; },
  salaam: (s, m) => { const k = via(m.u, 0, 0, 0.28, 1, 0.75, 1, 1, 0.05); arm(s, "r", 0.85 * k, -0.1, 1.85 * k + 0.2, 0.78 * k); arm(s, "l", 0, 0.12, 0.2); s.lean = 0.3 * k; s.nod = 0.18 * k; s.smile = 0.6; s.lids = swell(m.u, 0.3, 0.7) * 0.7; },
  doff: (s, m) => { const k = via(m.u, 0, 0, 0.26, 1, 0.75, 1, 1, 0); arm(s, "r", 2.3 * k, 0.16, 1.4 * k + 0.2 - swell(m.u, 0.3, 0.8) * 0.45); s.hat = swell(m.u, 0.24, 0.86) * 0.4; s.lean = 0.2 * k; s.nod = 0.14 * k; s.smile = 0.8; s.brow = 0.4; },
  curtsy: (s, m) => { const k = via(m.u, 0, 0, 0.38, 1, 0.62, 1, 1, 0); s.hy = -0.13 * k; foot(s, "r", -0.05 * k, 0, -0.17 * k, 0.8 * k); foot(s, "l", 0.02, 0, 0.03); arms(s, 0.1, 0.55 * k + 0.1, 0.35, 0); s.lean = 0.14 * k; s.nod = 0.26 * k; s.cock = 0.07 * k; s.lids = k * 0.8; s.smile = 0.7; },
  clap: (s, m) => { idle(s, m); const q = max(0, sin(m.t * 15)); arms(s, 1.12, -0.08 + q * 0.2, 1.05, 0.42 - q * 0.42); s.hop = max(0, sin(m.t * 7.5)) * 0.02; s.nod = -0.05; face(s, { smile: 1, glee: 1, maw: 0.4 }); },
  transcend: (s, m) => { const k = part01(m.since, 0, 1.6); arms(s, 0.5 * k, 1.75 * k + 0.1, 0.25, -0.5 * k); s.lean = -0.2 * k; s.nod = -0.5 * k; s.hop = 0.09 * k + sin(m.t * 1.4) * 0.025 * k; foot(s, "l", 0, 0, 0, 0.9 * k); foot(s, "r", 0, 0, 0, 0.9 * k); face(s, { lids: 1, smile: 0.5 }); },

  stoop: (s, m) => { stooped(s); const q = sin(m.t * 3.2 + m.seed); arm(s, "l", 0.75 + q * 0.16, 0.08, 0.2, 0.1); arm(s, "r", 0.75 - q * 0.16, 0.08, 0.2, 0.1); s.twist = q * 0.07; },
  kneel: (s, m) => { kneel(s); arm(s, "l", 0.55, 0.05, 0.9, 0.2); arm(s, "r", 0.45, 0.06, 0.6, 0.15); s.lean = 0.2 + sin(m.t * 2 + m.seed) * 0.02; s.nod = 0.12; },
  sway: (s, m) => { const q = m.t * 2.6 + m.seed; s.hx = sin(q) * 0.045; s.tilt = -sin(q) * 0.13; s.cock = sin(q) * 0.16; s.hy = -abs(cos(q)) * 0.012; arm(s, "l", 0.3 + sin(q) * 0.3, 0.35 + sin(q) * 0.2, 0.7); arm(s, "r", 0.3 - sin(q) * 0.3, 0.35 - sin(q) * 0.2, 0.7); foot(s, "l", 0.05, 0, 0, sin(q) < -0.3 ? 0.4 : 0); foot(s, "r", 0.05, 0, 0, sin(q) > 0.3 ? 0.4 : 0); face(s, { smile: 0.7, lids: 0.3 }); },
  tug: (s, m) => { const k = via(m.u, 0, 1, 0.5, -0.4, 1, 1), left = m.n % 2 ? 1 : -1; arm(s, "l", 1.05 + k * 0.4 * (left > 0 ? 1 : 0.4), -0.05, 0.9 - k * 0.7, 0.2); arm(s, "r", 1.05 + k * 0.4 * (left < 0 ? 1 : 0.4), -0.05, 0.9 - k * 0.7, 0.2); s.lean = -0.12 + k * 0.42; s.hz = -0.07 + k * 0.08; s.hy = -0.08; foot(s, "l", 0.06, 0, 0.14, -0.2); foot(s, "r", 0.06, 0, -0.06); face(s, { cross: 0.9, smile: -0.4, maw: k < 0 ? 0.5 : 0.1 }); },
  push: (s, m) => { if (m.speed > 0.3) gait(s, m, 0.14, 0.06, 0, 0.03); else stand(s, 0.04, 0.11); s.lean = 0.5; s.hz = -0.05; s.hy = -0.05 - cos(m.stride * 2) * 0.012; arms(s, 1.5, 0.02, 0.2); s.nod = -0.3; face(s, { cross: 0.8, smile: -0.3, maw: 0.2 }); },
  pull: (s, m) => { if (m.speed > 0.3) gait(s, m, 0.14, 0.06, 0, 0.03); else stand(s, 0.04, 0.09); s.lean = 0.36; s.hy = -0.04 - cos(m.stride * 2) * 0.012; arms(s, -0.75, 0.16, 0.12); s.nod = -0.24; face(s, { cross: 0.6, maw: 0.2 }); },
  "guide-plough": (s, m) => { push(s, m); arms(s, 0.85, 0.16, 0.45); s.lean = 0.22; s.tilt = sin(m.t * 3.1) * 0.04; },
  startle: (s, m) => { const k = via(m.u, 0, 0, 0.1, 1.15, 0.22, 1, 0.7, 0.7, 1, 0); arms(s, 0.6 * k, 0.95 * k + 0.1, 1.1 * k); s.hop = swell(m.u, 0, 0.32) * 0.16; s.lean = -0.18 * k; s.hy = -0.03 * k; stand(s, 0.05 * k, -0.03 * k); face(s, { brow: 1, maw: 0.8 * k, smile: -0.4, cross: -0.4 }); },
  // Who is jumping picks the leap; this is one nobody has picked for.
  jump: (s, m) => { reachUp(s, m); face(s, { smile: 0.8, maw: 0.4, brow: 0.6 }); },
  fall: (s, m) => { const q = sin(m.t * 13); arms(s, 0.5, 2.15 + q * 0.2, 0.35); foot(s, "l", 0.05, 0.06 + q * 0.03, 0.08, 0.6); foot(s, "r", 0.05, 0.06 - q * 0.03, -0.08, 0.6); s.nod = 0.15; face(s, { brow: 1, maw: 0.9, cross: -0.6 }); },
  flail: (s, m) => { const q = m.t * 21; arm(s, "l", 1.6 + sin(q) * 1.1, 1.1 + cos(q) * 0.7, 0.4); arm(s, "r", 1.6 - sin(q) * 1.1, 1.1 - cos(q) * 0.7, 0.4); foot(s, "l", 0.05, 0.08, sin(q * 0.8) * 0.18, 0.5); foot(s, "r", 0.05, 0.08, -sin(q * 0.8) * 0.18, 0.5); s.lean = sin(q * 0.4) * 0.15; face(s, { brow: 1, maw: 1, cross: -0.8 }); },
  land: (s, m) => { if (m.speed > 2) return go(s, m); const k = via(m.u, 0, 1, 0.3, 0.9, 1, 0); s.hy = -0.15 * k; s.lean = 0.36 * k; arms(s, -0.2 * k, 0.75 * k + 0.1, 0.45); stand(s, 0.05 * k + 0.01, 0.03); s.nod = -0.1 * k; s.lids = swell(m.u, 0, 0.3); },
  crouch: (s, m) => { const k = 1 - part01(m.u, 0.6, 1); s.hy = -0.22 * k; s.lean = 0.62 * k; s.hz = -0.03; foot(s, "l", 0.05, 0, 0.09); foot(s, "r", 0.05, 0, -0.1, 0.9 * k); arm(s, "r", 0.72 * k, 0.05, 0.05); arm(s, "l", -0.5 * k, 0.75, 0.35); s.nod = -0.35 * k; face(s, { cross: 0.6, smile: -0.3 }); },
  stumble: (s, m) => { const q = sin(m.u * PI * 3); s.lean = 0.5 - m.u * 0.35; arm(s, "l", 0.7 + q * 0.7, 0.9, 0.3); arm(s, "r", 0.7 - q * 0.7, 0.9, 0.3); foot(s, "l", 0.02, max(0, q) * 0.1, q * 0.17, 0.2); foot(s, "r", 0.02, max(0, -q) * 0.1, -q * 0.17, 0.2); s.tilt = q * 0.12; s.hy = -0.05; face(s, { brow: 1, maw: 0.7, cross: -0.4 }); },
  teeter: (s, m) => { const q = m.t * 15; s.lean = sin(m.t * 6.5) * 0.24 + 0.06; arm(s, "l", sin(q) * 1.2, 1.35 + cos(q) * 0.45, 0.15); arm(s, "r", -sin(q) * 1.2, 1.35 - cos(q) * 0.45, 0.15); foot(s, "l", 0, 0, 0.02, max(0, s.lean) * 2); foot(s, "r", 0, max(0, -s.lean) * 0.4, -0.02); s.hz = -s.lean * 0.12; face(s, { brow: 1, maw: 0.7, cross: -0.7 }); },
  pivot: (s, m) => { if (m.slide > 0 || m.speed > 2.5) return go(s, m); s.hy = -0.13; s.lean = 0.2; s.tilt = 0.22; foot(s, "l", 0.13, 0, 0.05); foot(s, "r", 0.02, 0, -0.08, 0.6); arm(s, "l", -0.4, 0.8, 0.4); arm(s, "r", 0.8, 0.5, 0.6); s.twist = via(m.u, 0, 0.6, 1, -0.4); s.cross = 0.5; },
  skid: (s, m) => { const k = 1 - part01(m.u, 0.7, 1); s.lean = -0.36 * k; s.hy = -0.11 * k; s.hz = -0.09 * k; foot(s, "l", 0.04, 0, 0.17 * k, -0.55 * k); foot(s, "r", 0.04, 0, 0.08 * k, -0.4 * k); const q = sin(m.t * 24) * k; arm(s, "l", 0.5 + q * 0.5, 0.95 * k, 0.3); arm(s, "r", 0.5 - q * 0.5, 0.95 * k, 0.3); s.nod = 0.2 * k; face(s, { brow: 0.9 * k, maw: 0.5 * k }); },
  roll: (s, m) => { s.pitch = m.u * TAU; s.hy = -0.13; s.lean = 0.85; s.nod = 0.62; foot(s, "l", 0.02, 0.14, 0.12, 0.4); foot(s, "r", 0.02, 0.14, 0.12, 0.4); arms(s, 1.1, 0.02, 1.1, 0.25); s.lids = 0.8; s.cross = 0.4; },
  hang: (s, m) => { const pull = part01(m.u, 0.45, 1), q = sin(m.t * 7) * (1 - pull); arms(s, 2.95 - pull * 1.9, 0.14, 0.05 + pull * 1.1); foot(s, "l", 0.02, pull * 0.15, q * 0.09, 0.8); foot(s, "r", 0.02, pull * 0.05, -q * 0.09, 0.8); s.tilt = q * 0.08; s.nod = -0.4; face(s, { cross: 0.8, maw: 0.4, smile: -0.4 }); },
  sprawl: (s, m) => flat(s, 1, m), supine: (s, m) => flat(s, -1, m),
  getup: (s, m) => { const k = 1 - part01(m.u, 0, 1); s.pitch = part01(k, 0.6, 1) * 1.5; s.hy = -0.2 * k; s.lean = 0.85 * k; arms(s, 0.95 * k, 0.12, 0.2); foot(s, "l", 0.04, 0, 0.12 * k); foot(s, "r", 0.03, 0, -0.18 * k, k); s.nod = 0.15 * sin(m.u * 16) * k; face(s, { lids: 0.4, smile: -0.4, cross: 0.3 }); },
  "getup-back": (s, m) => { const k = 1 - part01(m.u, 0, 1); s.pitch = -part01(k, 0.6, 1) * 1.5; s.hy = -0.25 * k; s.lean = 0.25 * k; arms(s, -0.6 * k, 0.4 * k, 0.3); foot(s, "l", 0.05, 0.02 * k, 0.24 * k); foot(s, "r", 0.05, 0, 0.18 * k); face(s, { lids: 0.4, smile: -0.4 }); },
  hurt: (s, m) => { const k = via(m.u, 0, 0, 0.12, 1.1, 0.5, 0.8, 1, 0); s.lean = -0.36 * k; s.hz = -0.06 * k; s.nod = 0.28 * k; arms(s, -0.35 * k, 0.7 * k, 0.7); s.twist = 0.3 * k; foot(s, "l", 0.03, 0, 0.07 * k, -0.4 * k); foot(s, "r", 0.03, 0, -0.1 * k); face(s, { lids: k, maw: k, cross: 0.6, smile: -0.8 }); },
  wince: (s, m) => { kneel(s); const q = sin(m.t * 6); arm(s, "r", 0.6, -0.1, 1.75, 0.8); arm(s, "l", 0.7, 0.05, 0.15); s.lean = 0.68 + q * 0.03; s.nod = 0.15; face(s, { lids: 0.75, cross: 0.8, smile: -0.9, maw: 0.25 + q * 0.15 }); },
  nurse: (s, m) => { idle(s, m); arm(s, "r", 1.15, -0.1, 1.95, 0.5 + sin(m.t * 7) * 0.08); arm(s, "l", 0.35, 0.02, 0.8, 0.2); s.cock = 0.22; s.nod = 0.14; s.lean += 0.12; face(s, { cross: -0.8, smile: -0.7, lids: 0.35 }); },
  shiver: (s, m) => { hugged(s); const q = sin(m.t * 42); s.tilt = q * 0.022; s.hx = q * 0.004; s.hy = -0.035; const st = sin(m.t * 8.5); foot(s, "l", 0, max(0, st) * 0.045, 0); foot(s, "r", 0, max(0, -st) * 0.045, 0); face(s, { cross: -0.5, smile: -0.5, maw: 0.12 + abs(q) * 0.12, lids: 0.2 }); },
  tremble: (s, m) => { hugged(s); arms(s, 1.25, -0.12, 2.1, 0.55); const q = sin(m.t * 46); s.tilt = q * 0.03; s.hx = q * 0.007; s.hy = -0.08; foot(s, "l", -0.02, 0, 0.02); foot(s, "r", -0.02); s.lean = 0.2; face(s, { brow: 1, cross: -1, maw: 0.35, smile: -0.8 }); },
  cower: (s, m) => { arms(s, 2.3, 0.02, 1.45, 0.4); s.lean = 0.5; s.hy = -0.11; s.nod = 0.3; stand(s, 0.02, 0.03); s.tilt = sin(m.t * 30) * 0.01; face(s, { lids: 0.7, cross: -0.8, smile: -0.6 }); },
  "wipe-brow": (s, m) => { idle(s, m); const k = via(m.u, 0, 0, 0.25, 1, 0.8, 1, 1, 0); arm(s, "r", 1.95 * k, 0.2 - swell(m.u, 0.25, 0.8) * 0.3, 1.95 * k + 0.2, 0.4 * k); s.nod = -0.1 * k; face(s, { lids: 0.8 * k, maw: 0.35, smile: -0.2 }); },
  fan: (s, m) => { idle(s, m); arm(s, "r", 1.32, 0.02, 1.75 + sin(m.t * 17) * 0.16, 0.35 + sin(m.t * 17) * 0.24); s.nod = -0.12; s.lids = 0.4; s.maw = 0.25; s.smile = -0.1; },
  laugh: (s, m) => { const q = abs(sin(m.t * 10.5)); s.lean = -0.18 + q * 0.12; s.nod = -0.32 + q * 0.14; s.hop = q * 0.03; arm(s, "r", 0.6, -0.12, 1.75, 0.85); arm(s, "l", 0.35 + q * 0.4, 0.35, 0.8); stand(s, 0.04, 0.03); s.hy = -0.02; face(s, { glee: 1, smile: 1, maw: 0.6 + q * 0.4, brow: 0.4 }); },
  cry: (s, m) => { const q = max(0, sin(m.t * 7)); arms(s, 1.5, -0.12, 2.25, 0.4); s.lean = 0.3 + q * 0.05; s.nod = 0.3 + q * 0.06; s.hy = -0.035 + q * 0.012; s.hop = 0; stand(s, -0.01, 0.01); face(s, { cross: -1, smile: -1, maw: 0.4 + q * 0.5, lids: 1 }); },
  rage: (s, m) => { const q = m.t * 12, st = sin(q); arms(s, 0.15 + st * 0.15, 0.3, 0.95); foot(s, "l", 0.04, max(0, st) * 0.12, 0.02); foot(s, "r", 0.04, max(0, -st) * 0.12, 0.02); s.lean = 0.2; s.nod = -0.12; s.tilt = st * 0.07; s.look = sin(m.t * 25) * 0.07; face(s, { cross: 1.3, smile: -1, maw: 0.8 + sin(m.t * 21) * 0.2 }); },
  shock: (s, m) => { const k = via(m.u, 0, 0, 0.12, 1.12, 0.3, 1, 1, 0.55); arms(s, 0.3, 1.75 * k + 0.1, 0.55); foot(s, "l", 0.1 * k, 0, 0, 0.7 * k); foot(s, "r", 0.1 * k, 0, 0, 0.7 * k); s.hop = swell(m.u, 0, 0.5) * 0.2; s.lean = -0.14 * k; s.nod = -0.1 * k; face(s, { brow: 1.4, maw: 1, cross: -0.7 }); },
  cheer: (s, m) => { const q = abs(sin(m.t * 7.5)), a = sin(m.t * 15); arms(s, 0.35, 2.2 + a * 0.2, 0.1 + q * 0.3); s.hop = q * 0.17; s.hy = -(1 - q) * 0.06; foot(s, "l", 0.04, q * 0.04, 0.03, q * 0.7); foot(s, "r", 0.04, q * 0.07, -0.05, q * 0.9); s.nod = -0.2; face(s, { smile: 1, glee: 1, maw: 0.9, brow: 0.8 }); },
  sag: (s, m) => { const k = part01(m.since, 0, 0.7); s.lean = 0.42 * k; s.nod = 0.42 * k; s.hy = -0.055 * k; arms(s, 0.45 * k, -0.02, 0.05); s.hx = sin(m.t * 1.6) * 0.012; stand(s, -0.005); face(s, { cross: -0.9, smile: -0.8, lids: 0.45, brow: -0.2 }); },
  abashed: (s, m) => { idle(s, m); arm(s, "r", 2.15, 0.28, 2.05 + sin(m.t * 13) * 0.08, 0.1); s.cock = -0.2; s.nod = 0.2; s.look = 0.3; foot(s, "l", 0, 0, 0.05 + sin(m.t * 3) * 0.02, 0.35); face(s, { brow: 0.6, smile: 0.35, gaze: 0.9, cross: -0.6 }); },

  sit: (s, m) => { const breath = sin(m.t * 1.9 + m.seed); sitLegs(s, "sit"); s.lean = 0.06 + breath * 0.014; if (m.seed % 1 > 0.5) { arms(s, -0.42, 0.34, 0.05); s.lean = -0.13; } else { arm(s, "l", 0.62, 0.1, 0.55, 0.1); arm(s, "r", 0.7, 0.02, 0.7, 0.3); } s.look = sin(m.t * 0.33 + m.seed) * 0.35; const q = (m.t * 0.11 + m.seed) % 1; s.flp += swell(q, 0, 0.3) * sin(m.t * 6) * 0.25; },
  "sit-seat": (s, m) => { seated(s, m); const q = (m.t * 0.09 + m.seed * 1.7) % 1; s.look = sin(m.t * 0.31 + m.seed) * 0.35; if (q < 0.25) { const k = swell(q, 0, 0.25); s.flz += sin(m.t * 5) * 0.05 * k; s.frz -= sin(m.t * 5) * 0.05 * k; } else if (q > 0.6 && q < 0.8) { const k = swell(q, 0.6, 0.8); arm(s, "r", 1.35 * k + 0.4, 0, 1.4 * k + 0.75, 0.3); s.nod = 0.08 * k; } },
  "drive-cart": (s, m) => { seated(s, m); const jog = sin(m.t * 6.3); arms(s, 0.85 + jog * 0.03, 0.05, 0.6, 0.12); s.hy += abs(jog) * 0.008; s.tilt = sin(m.t * 2.3) * 0.03; },
  ride: (s, m) => { astride(s); const bob = abs(sin(m.stride * 0.8)); arms(s, 0.85, 0.05, 0.65, 0.15); s.hy += bob * min(1, m.speed / 3) * 0.035; s.lean = 0.05 + min(0.24, m.speed * 0.025); s.nod = -s.lean * 0.5; },
  "ride-gallop": (s, m) => { astride(s); const q = sin(m.stride * 0.8); s.hy += 0.06 + q * 0.045; s.lean = 0.46 - q * 0.08; s.nod = -0.36; arms(s, 1.1 + q * 0.16, 0.05, 0.5, 0.12); face(s, { cross: 0.5, smile: 0.5, maw: 0.2 }); },
  cycle: (s, m) => pedal(s, m, 0.2, 1.1), "cycle-tuck": (s, m) => pedal(s, m, 0.62, 1.3), "cycle-high": (s, m) => pedal(s, m, 0.04, 1.0), "cycle-ape": (s, m) => pedal(s, m, -0.08, 1.85), "cycle-scoot": (s, m) => { pedal(s, m, 0.12, 1.1); foot(s, "l", 0.02, 0.1, 0.1); foot(s, "r", 0.02, 0.1, 0.1); }, "cycle-stand": (s, m) => { pedal(s, m, 0.42, 1.2); s.hy = 0.2; s.tilt = sin(m.stride * 0.9) * 0.12; }, moto: (s, m) => { pedal(s, m, 0.3, 1.2); foot(s, "l", 0.1, 0.12, 0.02); foot(s, "r", 0.1, 0.12, 0.02); },
};
const push = MOVES.push;
/** Small things people do while standing about. Each is given how far in it is (0 to 1), and how strongly it holds. */
const FIDGETS: { long: number; act: (s: Stance, k: number, u: number, t: number) => void; young?: boolean }[] = [
  { long: 2.4, act: (s, k) => { arms(s, 0.35 * k, 2.75 * k + 0.1, 0.35, 0); s.lean -= 0.18 * k; s.nod -= 0.32 * k; s.hy += 0.02 * k; s.flp = s.frp = 0.5 * k; s.lids = k; s.maw = k * 0.8; } },
  { long: 1.8, act: (s, k, _u, t) => { arm(s, "r", 1.95 * k, 0.32 * k + 0.1, 2.1 * k + 0.2 + sin(t * 19) * 0.12 * k, 0.12); s.nod += 0.13 * k; s.cock += 0.14 * k; s.gaze = -0.6 * k; } },
  { long: 2.2, act: (s, k, _u, t) => { s.frp = -max(0, sin(t * 13)) * 0.5 * k; s.frz += 0.05 * k; arm(s, "l", -0.1 * k, 0.42 * k + 0.1, 1.55 * k + 0.2, 0.75 * k); s.look = 0.3 * k; } },
  { long: 3, act: (s, k, u) => { s.look = sin(u * TAU) * 0.95 * k; s.twist += s.look * 0.22; s.gaze = sin(u * TAU) * 0.6; s.brow += 0.3 * k; } },
  { long: 2, act: (s, k) => { arms(s, 0.75 * k, 0.05, 1.45 * k + 0.2, 0.4 * k, -0.4 * k); s.nod += 0.32 * k; s.gaze = 0; } },
  { long: 2.6, act: (s, k, u) => { arm(s, "r", 1.95 * k, 0.12, 1.5 * k + 0.2, 0.42 * k); s.look = sin(u * PI * 3) * 0.5 * k; s.nod -= 0.06 * k; s.lean -= 0.04 * k; s.lids = 0.35 * k; } },
  { long: 2.8, act: (s, k, _u, t) => { arms(s, -0.25 * k, 0.45 * k + 0.1, 1.65 * k + 0.2, 0.85 * k); const q = sin(t * 3.4); s.flp = max(0, q) * 0.55 * k; s.frp = max(0, q) * 0.55 * k; s.hz += q * 0.02 * k; } },
  { long: 1.5, act: (s, k, u) => { foot(s, "r", 0.01, swell(u, 0.2, 0.7) * 0.05, via(u, 0.15, 0, 0.35, -0.12, 0.5, 0.17, 1, 0), 0); s.nod += 0.2 * k; s.lean -= 0.03 * k; } },
  { long: 2.2, act: (s, k, _u, t) => { const q = sin(t * 17); arm(s, "l", 0.35 * k, 0.12, 0.5 + q * 0.3 * k, 0.4 * k); arm(s, "r", 0.35 * k, 0.12, 0.5 - q * 0.3 * k, 0.4 * k); s.nod += 0.3 * k; s.lean += 0.16 * k; } },
  { long: 1.7, act: (s, k, u) => { const back = swell(u, 0.05, 0.55), out = swell(u, 0.5, 0.85); s.nod += -0.35 * back + 0.5 * out; s.lean += -0.12 * back + 0.32 * out; arm(s, "r", 1.3 * k, 0, 2.05 * k + 0.2, 0.32 * k); s.lids = k; s.maw = back * 0.6 + out; s.hop += out * 0.025; } },
  { long: 2.6, act: (s, k, u) => { s.lean += via(u, 0.1, 0, 0.35, 0.85, 0.6, 0.85, 0.9, 0); s.hy -= 0.03 * k; arms(s, 0.7 * k, 0.05, 0.05); s.nod -= 0.1 * k; } },
  { long: 2.4, young: true, act: (s, k, _u, t) => { const q = abs(sin(t * 8)); s.hop += q * 0.1 * k; arms(s, 0.2, 0.7 * k + 0.1, 0.4); s.flp = s.frp = q * 0.7 * k; s.smile = 1; s.glee = k > 0.4 ? 1 : 0; } },
  { long: 2.2, young: true, act: (s, k, u) => { s.turn = part01(u, 0.1, 0.9) * TAU; arms(s, 0.1, 1.35 * k + 0.1, 0.15); s.hop += abs(sin(u * PI * 4)) * 0.04; s.smile = 1; s.glee = 1; } },
];
/** Lays one of those over someone at rest, at their own time. */
export function fidget(s: Stance, m: Moment) {
  const every = m.child ? 4.5 : 7.5, at = m.t / every + m.seed * 1.37, n = floor(at), pick = FIDGETS.filter((f) => !f.young || m.child), f = pick[floor(hash(n, floor(m.seed * 91), 17) * pick.length)], u = ((at - n) * every) / f.long;
  if (u < 1) f.act(s, via(u, 0, 0, 0.22, 1.04, 0.3, 1, 0.75, 1, 1, 0), u, m.t);
}
/** The body for a moment: the pose, on a resting face. */
export function posed(pose: CharacterPose, m: Moment, out: Stance): Stance {
  for (const k of KEYS) out[k] = 0;
  Object.assign(out, RESTS[m.mood] ?? RESTS.neutral);
  (MOVES[pose] ?? idle)(out, m);
  return out;
}
