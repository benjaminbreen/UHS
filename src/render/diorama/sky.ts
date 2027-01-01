import * as THREE from "three";
import type { Weather } from "../../core/weather";

type Key = { h: number; sun: string; power: number; sky: string; ground: string; fill: number; exposure: number; /** Where the sun stands: across, up, toward us. */ from: [number, number, number]; cool: [number, number, number]; warm: [number, number, number] };
const keys: Key[] = [
  { h: 0, sun: "#86a6ff", power: 1.5, sky: "#3b56b8", ground: "#1a2150", fill: 0.7, exposure: 1.3, from: [-0.62, 1.05, 0.5], cool: [0.8, 0.93, 1.26], warm: [1.04, 1, 0.98] },
  { h: 4.6, sun: "#97acff", power: 1.4, sky: "#4a60bb", ground: "#272a58", fill: 0.72, exposure: 1.3, from: [0.75, 0.9, 0.5], cool: [0.82, 0.93, 1.22], warm: [1.04, 1, 0.98] },
  { h: 6.2, sun: "#ffbd8a", power: 4, sky: "#8fa2ec", ground: "#a8687a", fill: 0.88, exposure: 1.12, from: [1.4, 0.8, 0.34], cool: [0.95, 0.92, 1.1], warm: [1.08, 1, 0.93] },
  { h: 8.5, sun: "#ffe7c4", power: 4.7, sky: "#9cc3ff", ground: "#c08a66", fill: 0.74, exposure: 0.86, from: [1.05, 1.15, 0.62], cool: [0.9, 0.96, 1.09], warm: [1.12, 1.04, 0.84] },
  { h: 12, sun: "#fff6e4", power: 5, sky: "#a6ccff", ground: "#b98f68", fill: 0.76, exposure: 0.8, from: [-0.62, 1.3, 0.64], cool: [0.91, 0.97, 1.08], warm: [1.1, 1.05, 0.86] },
  { h: 15.5, sun: "#ffe6bf", power: 4.8, sky: "#9abfff", ground: "#c48860", fill: 0.74, exposure: 0.85, from: [-1.08, 1.08, 0.6], cool: [0.91, 0.95, 1.09], warm: [1.13, 1.04, 0.83] },
  { h: 18, sun: "#ffa86a", power: 4.7, sky: "#8f8ce0", ground: "#b0626c", fill: 0.94, exposure: 1.02, from: [-1.5, 0.76, 0.34], cool: [0.94, 0.88, 1.14], warm: [1.1, 0.99, 0.89] },
  { h: 19.6, sun: "#c39cf4", power: 2.3, sky: "#6f7ee0", ground: "#46406c", fill: 0.8, exposure: 1.24, from: [-0.95, 0.95, 0.46], cool: [0.82, 0.91, 1.22], warm: [1.05, 1, 0.97] },
  { h: 21, sun: "#86a6ff", power: 1.5, sky: "#3b56b8", ground: "#1a2150", fill: 0.7, exposure: 1.3, from: [-0.62, 1.05, 0.5], cool: [0.8, 0.93, 1.26], warm: [1.04, 1, 0.98] },
];
export type Hour = { sun: THREE.Color; power: number; sky: THREE.Color; ground: THREE.Color; fill: number; exposure: number; from: THREE.Vector3; cool: THREE.Color; warm: THREE.Color; dark: number; /** How far cloud has shut out the sun. */ grey: number };
/** The light for an hour and its weather, eased between keys. */
export function hourLight(hour: number, w: Weather | undefined): Hour {
  let i = keys.length - 1;
  for (let k = 0; k < keys.length; k++) if (hour >= keys[k].h) i = k;
  const a = keys[i], b = keys[(i + 1) % keys.length], raw = (hour - a.h) / (((b.h - a.h + 24) % 24) || 24), t = raw * raw * (3 - 2 * raw);
  const c = (x: string, y: string) => new THREE.Color(x).lerp(new THREE.Color(y), t), n = (x: number, y: number) => x + (y - x) * t;
  const grey = !w ? 0 : w.condition === "rain" ? 0.55 + w.rain * 0.3 : w.condition === "snow" ? 0.6 : w.condition === "overcast" ? 0.5 : w.condition === "mist" ? 0.45 : w.condition === "dust" ? 0.4 : w.condition === "light-clouds" ? 0.12 : 0;
  const sun = c(a.sun, b.sun).lerp(new THREE.Color("#e9ecf4"), grey * 0.5), power = n(a.power, b.power) * (1 - grey * 0.5), haze = Math.min(1, grey * 1.1);
  const cool = new THREE.Color(...a.cool).lerp(new THREE.Color(...b.cool), t);
  const warm = new THREE.Color(...a.warm).lerp(new THREE.Color(...b.warm), t);
  return {
    sun, power, sky: c(a.sky, b.sky).lerp(new THREE.Color("#c4cede"), grey * 0.4), ground: c(a.ground, b.ground), fill: n(a.fill, b.fill) * (1 + grey * 0.6),
    // The eye opens under cloud: a wet morning is grey, not dark.
    exposure: n(a.exposure, b.exposure) * (1 + grey * 0.34),
    from: new THREE.Vector3(n(a.from[0], b.from[0]), n(a.from[1], b.from[1]), n(a.from[2], b.from[2])).normalize(),
    cool: cool.multiply(new THREE.Color(0.93, 0.995, 1.085)).lerp(new THREE.Color(0.83, 0.97, 1.15), haze),
    warm: warm.lerp(new THREE.Color(0.96, 1, 1.04), haze),
    grey, dark: Math.min(1, Math.max(0, hour >= 12 ? (hour - 17.3) / 2 : (6.6 - hour) / 1.4)),
  };
}
