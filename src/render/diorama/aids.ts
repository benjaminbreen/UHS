import * as THREE from "three";
import type { HurtLook } from "../../core/character";
import { block, dressed, join, part, ring, tube } from "./clay";
import { plain } from "./cloth";
import type { Key, Moment } from "./moves";

const PI = Math.PI, WOOD = "#8d6038", DARK = "#5c3b24", LINEN = "#d6c9ab", STEEL = "#a4a9b0", METAL = 0.95;
type P3 = [number, number, number];
const bar = (a: P3, b: P3, r: number, c: string, gloss = 0.35) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())); return part(tube(1, 1, 8), c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [e.x, e.y, e.z], [r, v.length(), r], gloss); };
const mesh = (parts: THREE.BufferGeometry[]) => { plain(parts); const m = new THREE.Mesh(join(parts), dressed()); m.castShadow = m.receiveShadow = true; return m; };
const wheel = (r: number, x: number, z: number, spokes: number, tyre: string) => { const m = mesh([part(ring(0.07, 26), tyre, [0, 0, 0], [0, PI / 2, 0], r, 0.35), part(tube(1, 1, 10), STEEL, [0, 0, 0], [0, 0, PI / 2], [0.024, 0.035, 0.024], METAL), ...Array.from({ length: spokes }, (_, i) => part(tube(1, 1, 5), STEEL, [0, 0, 0], [(i * PI) / spokes, 0, 0], [0.004, r * 1.92, 0.004], METAL))]); m.position.set(x, r + 0.006, z); m.userData.r = r; return m; };
export type Aid = { mesh: THREE.Object3D; wheels: THREE.Object3D[] };
/** What someone hurt leans on or rides in. A cane is held like anything else, so it is not here. */
export function aidFor(hurt: HurtLook | undefined): Aid | undefined {
  const g = new THREE.Group(), wheels: THREE.Object3D[] = [];
  if (hurt === "crutch") {
    // Hung from the armpit, so it swings from there.
    g.position.set(-0.3, 0.77, 0.02);
    g.add(mesh([bar([0, -0.02, -0.055], [0, -0.42, -0.012], 0.0135, WOOD), bar([0, -0.02, 0.055], [0, -0.42, 0.012], 0.0135, WOOD), bar([0, -0.4, 0], [0, -0.76, 0], 0.017, WOOD), bar([0, -0.27, -0.032], [0, -0.27, 0.032], 0.0145, DARK), bar([0, 0, -0.075], [0, 0, 0.075], 0.027, LINEN, 0.14), part(ring(0.3, 12), LINEN, [0, -0.41, 0], [PI / 2, 0, 0], 0.02, 0.14)]));
  } else if (hurt === "wheelchair") {
    g.add(mesh([part(block(0.36, 0.035, 0.34, 0.3), "#4a3428", [0, 0.37, 0.02], [0, 0, 0], 1, 0.5), part(block(0.36, 0.34, 0.03, 0.2), "#4a3428", [0, 0.56, -0.17], [-0.1, 0, 0], 1, 0.5), part(block(0.3, 0.018, 0.11, 0.2), STEEL, [0, 0.1, 0.36], [0.12, 0, 0], 1, METAL), ...[-1, 1].flatMap((s) => [bar([s * 0.19, 0.36, 0.18], [s * 0.15, 0.1, 0.33], 0.012, STEEL, METAL), bar([s * 0.19, 0.37, -0.15], [s * 0.19, 0.76, -0.2], 0.012, STEEL, METAL), bar([s * 0.19, 0.76, -0.2], [s * 0.19, 0.77, -0.29], 0.017, "#2c2826", 0.4), bar([s * 0.2, 0.5, -0.15], [s * 0.2, 0.5, 0.13], 0.017, "#4a3428", 0.5), bar([s * 0.2, 0.37, 0.12], [s * 0.2, 0.5, 0.12], 0.01, STEEL, METAL)])]));
    for (const s of [-1, 1]) wheels.push(wheel(0.29, s * 0.25, -0.06, 6, "#2c2826"), wheel(0.075, s * 0.17, 0.25, 2, "#2c2826"));
  } else if (hurt === "trolley") {
    g.add(mesh([0, 1, 2, 3].map((i) => part(block(0.098, 0.03, 0.56, 0.12), i % 2 ? WOOD : "#7d5431", [(i - 1.5) * 0.1, 0.105, 0.09], [0, 0, 0], 1, 0.28)).concat([-0.1, 0.27].map((z) => part(block(0.42, 0.024, 0.045, 0.1), DARK, [0, 0.082, z], [0, 0, 0], 1, 0.28)))));
    for (const s of [-1, 1]) for (const z of [-0.12, 0.29]) wheels.push(wheel(0.052, s * 0.21, z, 2, DARK));
  } else return undefined;
  for (const w of wheels) g.add(w);
  return { mesh: g, wheels };
}
export const SITS: Partial<Record<HurtLook, "sit" | "sit-seat">> = { wheelchair: "sit-seat", trolley: "sit" };
/** How an injury changes the way someone stands and walks. */
export function ail(s: Record<Key, number>, hurt: HurtLook, m: Moment) {
  const going = Math.min(1, m.speed / 2.5), step = Math.sin(m.stride), sore = Math.max(0, step) * going;
  const favour = (deep: number) => { s.hy -= deep * sore; s.tilt += deep * 1.7 * sore; s.lean += deep * sore; };
  if (hurt === "sling") { s.alx = -0.28; s.alz = 0.16; s.aly = -0.85; s.el = -1.5; s.wl = 0; }
  if (hurt === "ribs") { s.alx = -0.3; s.alz = 0.3; s.aly = -1.0; s.el = -1.45; s.lean += 0.12; s.tilt += 0.05; favour(0.012); }
  if (hurt === "empty-sleeve") { s.alx = step * 0.16 * going; s.alz = 0.05; s.aly = 0; s.el = 0; }
  if (hurt === "crutch") { s.arx = -0.12 - step * 0.3 * going; s.arz = -0.2; s.ary = 0; s.er = -0.32; s.fly = 0.12; s.flz = -0.07 + step * 0.05 * going; s.flx = 0; s.flp = 0.35; s.tilt -= 0.07; s.hy += Math.abs(Math.cos(m.stride)) * 0.028 * going; }
  if (hurt === "splint" || hurt === "peg") { s.fly = Math.min(s.fly, 0.05); s.flp = 0; s.flx += 0.045; if (!going) s.flz = 0.07; s.hy += 0.012; favour(0.035); }
  if (hurt === "stick") favour(0.03);
  if (hurt === "leper") { s.lean += 0.1; favour(0.014); }
  if (hurt === "blind") { s.arx = -0.7; s.er = -0.55; s.ary = Math.sin(m.stride * 0.5 + m.t * (going ? 0 : 0.8)) * (going ? 0.34 : 0.1); s.nod -= 0.1; s.look *= 0.2; s.lids = 0.92; }
  if (hurt === "wheelchair") { const push = going * step; s.alx = s.arx = 0.1 - 0.42 * push; s.el = s.er = -0.55 + push * 0.25; s.alz = 0.24; s.arz = -0.24; s.aly = s.ary = 0; s.lean += 0.05 + going * 0.1 * Math.max(0, step); }
  if (hurt === "trolley") { const row = going * step; s.alx = s.arx = -0.1 - 0.6 * row; s.el = s.er = -0.12; s.alz = 0.3; s.arz = -0.3; s.aly = s.ary = 0; s.lean = 0.12 + going * 0.14 * Math.max(0, step); }
}
