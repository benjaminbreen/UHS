import * as THREE from "three";
import type { Weather } from "../../core/weather";

type Key = { h: number; sun: string; power: number; sky: string; ground: string; fill: number; exposure: number; /** Where the sun stands: across, up, toward us. */ from: [number, number, number]; cool: [number, number, number]; warm: [number, number, number] };
const keys: Key[] = [
  { h: 0, sun: "#adb6f0", power: 0.68, sky: "#7774ac", ground: "#594564", fill: 0.58, exposure: 1.16, from: [-0.62, 1.05, 0.5], cool: [0.96, 0.91, 1.11], warm: [1.035, 1, 0.96] },
  { h: 4.6, sun: "#c2bbec", power: 0.72, sky: "#9382b9", ground: "#625175", fill: 0.61, exposure: 1.16, from: [0.75, 0.9, 0.5], cool: [0.96, 0.94, 1.1], warm: [1.045, 1, 0.96] },
  { h: 6.2, sun: "#ffc793", power: 3.1, sky: "#c2c6ee", ground: "#d38e73", fill: 0.71, exposure: 1.12, from: [1.4, 0.8, 0.44], cool: [0.98, 0.96, 1.05], warm: [1.055, 1, 0.94] },
  { h: 8.5, sun: "#ffe5c4", power: 3.6, sky: "#c1d5f7", ground: "#ffca99", fill: 0.56, exposure: 1, from: [1.05, 1.15, 0.5], cool: [0.96, 0.99, 1.05], warm: [1.055, 1.02, 0.92] },
  // Noon is crossed fast: a sun in front of the scene flattens walls and hides shadows.
  { h: 11.2, sun: "#ffedcf", power: 3.75, sky: "#c3d7ff", ground: "#ffc79e", fill: 0.56, exposure: 0.96, from: [0.95, 1.2, 0.38], cool: [0.96, 0.99, 1.06], warm: [1.05, 1.015, 0.94] },
  { h: 12.8, sun: "#ffedcf", power: 3.75, sky: "#c3d7ff", ground: "#ffc79e", fill: 0.56, exposure: 0.96, from: [-0.95, 1.2, 0.38], cool: [0.96, 0.99, 1.06], warm: [1.05, 1.015, 0.94] },
  { h: 15.5, sun: "#ffe1bb", power: 3.65, sky: "#bbd1ff", ground: "#ffbe88", fill: 0.56, exposure: 1, from: [-1.08, 1.08, 0.5], cool: [0.96, 0.97, 1.07], warm: [1.065, 1.02, 0.92] },
  { h: 18, sun: "#ffac72", power: 3.42, sky: "#c3addf", ground: "#cf8771", fill: 0.8, exposure: 1.08, from: [-1.5, 0.76, 0.34], cool: [1, 0.93, 1.08], warm: [1.06, 0.99, 0.93] },
  { h: 19.6, sun: "#e2b9e6", power: 1.38, sky: "#9985ba", ground: "#895974", fill: 0.7, exposure: 1.15, from: [-0.95, 0.95, 0.46], cool: [0.99, 0.93, 1.08], warm: [1.055, 0.98, 0.96] },
  { h: 21, sun: "#adb6f0", power: 0.68, sky: "#7774ac", ground: "#594564", fill: 0.58, exposure: 1.16, from: [-0.62, 1.05, 0.5], cool: [0.96, 0.91, 1.11], warm: [1.035, 1, 0.96] },
];
export type Hour = { sun: THREE.Color; power: number; sky: THREE.Color; ground: THREE.Color; fill: number; exposure: number; from: THREE.Vector3; cool: THREE.Color; warm: THREE.Color; dark: number; /** How far cloud has shut out the sun. */ grey: number };
/** The light for an hour and its weather, eased between keys. */
export function hourLight(hour: number, w: Weather | undefined): Hour {
  let i = keys.length - 1;
  for (let k = 0; k < keys.length; k++) if (hour >= keys[k].h) i = k;
  const a = keys[i], b = keys[(i + 1) % keys.length], raw = (hour - a.h) / (((b.h - a.h + 24) % 24) || 24), t = raw * raw * (3 - 2 * raw);
  const c = (x: string, y: string) => new THREE.Color(x).lerp(new THREE.Color(y), t), n = (x: number, y: number) => x + (y - x) * t;
  const grey = !w ? 0 : w.condition === "rain" ? 0.55 + w.rain * 0.3 : w.condition === "snow" ? 0.6 : w.condition === "overcast" ? 0.5 : w.condition === "mist" ? 0.45 : w.condition === "dust" ? 0.4 : w.condition === "light-clouds" ? 0.12 : 0;
  const sun = c(a.sun, b.sun).lerp(new THREE.Color("#e9ecf4"), grey * 0.5), power = n(a.power, b.power) * (1 - grey * 0.77), haze = Math.min(1, grey * 1.1);
  const cool = new THREE.Color(...a.cool).lerp(new THREE.Color(...b.cool), t);
  const warm = new THREE.Color(...a.warm).lerp(new THREE.Color(...b.warm), t);
  return {
    sun, power, sky: c(a.sky, b.sky).lerp(new THREE.Color("#c4cede"), grey * 0.4), ground: c(a.ground, b.ground), fill: n(a.fill, b.fill) + grey * 0.86,
    // The eye opens under cloud: a wet morning is grey, not dark.
    exposure: n(a.exposure, b.exposure) * (1 + grey * 0.09),
    from: new THREE.Vector3(n(a.from[0], b.from[0]), n(a.from[1], b.from[1]), n(a.from[2], b.from[2])).normalize(),
    cool: cool.lerp(new THREE.Color(0.94, 0.97, 1.065), haze),
    warm: warm.lerp(new THREE.Color(0.96, 1, 1.04), haze),
    grey, dark: Math.min(1, Math.max(0, hour >= 12 ? (hour - 17.9) / 2.7 : (6.45 - hour) / 1.8)),
  };
}
