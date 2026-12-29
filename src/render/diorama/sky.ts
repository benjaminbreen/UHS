import * as THREE from "three";
import type { Weather } from "../../core/weather";

type Key = { h: number; sun: string; power: number; sky: string; ground: string; fill: number; exposure: number; /** Where the sun stands: across, up, toward us. */ from: [number, number, number]; cool: [number, number, number]; warm: [number, number, number] };
const keys: Key[] = [
  { h: 0, sun: "#7ea2ff", power: 0.85, sky: "#3a57b0", ground: "#1d2145", fill: 0.62, exposure: 0.86, from: [-0.5, 1.1, 0.6], cool: [0.8, 0.92, 1.24], warm: [1.04, 1, 0.98] },
  { h: 4.6, sun: "#8fa6ff", power: 0.8, sky: "#4a5fb0", ground: "#2a2a50", fill: 0.65, exposure: 0.88, from: [0.7, 0.9, 0.6], cool: [0.82, 0.92, 1.22], warm: [1.04, 1, 0.98] },
  { h: 6.2, sun: "#ffc396", power: 2.6, sky: "#a7b4ee", ground: "#8a6a68", fill: 0.9, exposure: 1, from: [1.35, 0.72, 0.5], cool: [0.92, 0.94, 1.12], warm: [1.08, 1, 0.92] },
  { h: 8.5, sun: "#ffeed6", power: 3.7, sky: "#bfdcff", ground: "#94805a", fill: 1.02, exposure: 1.02, from: [0.95, 1.12, 0.62], cool: [0.94, 0.98, 1.08], warm: [1.05, 1.01, 0.94] },
  { h: 12, sun: "#fffaf0", power: 4, sky: "#c8e4ff", ground: "#94865e", fill: 1.08, exposure: 1.02, from: [-0.42, 1.4, 0.66], cool: [0.96, 0.99, 1.06], warm: [1.03, 1.01, 0.96] },
  { h: 15.5, sun: "#ffecd0", power: 3.8, sky: "#bcd8ff", ground: "#9a7f55", fill: 1, exposure: 1.02, from: [-0.95, 1.06, 0.6], cool: [0.93, 0.96, 1.1], warm: [1.07, 1.01, 0.92] },
  { h: 18, sun: "#ffb07c", power: 3, sky: "#a99be0", ground: "#8a5f5c", fill: 0.88, exposure: 1, from: [-1.45, 0.66, 0.48], cool: [0.9, 0.9, 1.14], warm: [1.1, 0.99, 0.88] },
  { h: 19.6, sun: "#c79cf0", power: 1.7, sky: "#7f8ce0", ground: "#5a4668", fill: 0.92, exposure: 1.02, from: [-0.8, 0.9, 0.6], cool: [0.82, 0.9, 1.2], warm: [1.05, 1, 0.97] },
  { h: 21, sun: "#7ea2ff", power: 0.85, sky: "#3a57b0", ground: "#1d2145", fill: 0.62, exposure: 0.86, from: [-0.5, 1.1, 0.6], cool: [0.8, 0.92, 1.24], warm: [1.04, 1, 0.98] },
];
export type Hour = { sun: THREE.Color; power: number; sky: THREE.Color; ground: THREE.Color; fill: number; exposure: number; from: THREE.Vector3; cool: THREE.Color; warm: THREE.Color; dark: number };
/** The light for an hour and its weather, eased between keys. */
export function hourLight(hour: number, w: Weather | undefined): Hour {
  let i = keys.length - 1;
  for (let k = 0; k < keys.length; k++) if (hour >= keys[k].h) i = k;
  const a = keys[i], b = keys[(i + 1) % keys.length], raw = (hour - a.h) / (((b.h - a.h + 24) % 24) || 24), t = raw * raw * (3 - 2 * raw);
  const c = (x: string, y: string) => new THREE.Color(x).lerp(new THREE.Color(y), t), n = (x: number, y: number) => x + (y - x) * t;
  const grey = !w ? 0 : w.condition === "rain" ? 0.55 + w.rain * 0.3 : w.condition === "snow" ? 0.6 : w.condition === "overcast" ? 0.5 : w.condition === "mist" ? 0.45 : w.condition === "dust" ? 0.4 : w.condition === "light-clouds" ? 0.12 : 0;
  const sun = c(a.sun, b.sun).lerp(new THREE.Color("#dfe6f2"), grey * 0.6), power = n(a.power, b.power) * (1 - grey * 0.62);
  return {
    sun, power, sky: c(a.sky, b.sky).lerp(new THREE.Color("#c4cede"), grey * 0.4), ground: c(a.ground, b.ground), fill: n(a.fill, b.fill) * (1 + grey * 0.42), exposure: n(a.exposure, b.exposure),
    from: new THREE.Vector3(n(a.from[0], b.from[0]), n(a.from[1], b.from[1]), n(a.from[2], b.from[2])).normalize(),
    cool: new THREE.Color(...(a.cool.map((v, k) => n(v, b.cool[k])) as [number, number, number])), warm: new THREE.Color(...(a.warm.map((v, k) => n(v, b.warm[k])) as [number, number, number])),
    dark: Math.min(1, Math.max(0, hour >= 12 ? (hour - 17.3) / 2 : (6.6 - hour) / 1.4)),
  };
}
