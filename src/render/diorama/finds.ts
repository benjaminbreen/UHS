import * as THREE from "three";
import type { TreeFind } from "../../core/engine";
import type { Air } from "./air";
import { ball, clay, cone, join, part, ring, tube } from "./clay";

const MODELS: Record<TreeFind, () => THREE.BufferGeometry[]> = {
  hive: () => [part(ball(16, 12), "#d9a24a", [0, 0, 0], [0, 0, 0], [0.2, 0.25, 0.2], 0.3, "#f2cb74"), ...[-0.14, -0.06, 0.03, 0.12].map((y, i) => part(ring(0.09, 18), "#b9812f", [0, y, 0], [Math.PI / 2, 0, 0], [0.19, 0.205, 0.205, 0.17][i], 0.3)), part(ball(9, 7), "#2a1a10", [0, -0.08, 0.19], [0, 0, 0], [0.05, 0.05, 0.03]), part(tube(1, 1, 6), "#7a5638", [0, 0.27, 0], [0, 0, 0], [0.02, 0.1, 0.02])],
  nest: () => [...Array.from({ length: 16 }, (_, i) => part(new THREE.CapsuleGeometry(0.016, 0.2, 3, 5), i % 2 ? "#8a6242" : "#b08a5a", [Math.cos(i * 0.39) * 0.15, (i % 3) * 0.03 - 0.03, Math.sin(i * 0.39) * 0.15], [Math.PI / 2, 0, -i * 0.39 + (i % 2 ? 0.3 : -0.2)], 1, 0.1)), ...[0, 1, 2].map((i) => part(ball(10, 8), "#bfe0e6", [Math.cos(i * 2.1) * 0.055, 0.04, Math.sin(i * 2.1) * 0.055], [0.3, i, 0], [0.045, 0.058, 0.045], 0.6))],
  fruit: () => [0, 1, 2, 3].map((i) => part(ball(12, 9), i % 2 ? "#e8432c" : "#f2632c", [Math.cos(i * 1.57) * 0.22, (i % 2) * 0.14 - 0.05, Math.sin(i * 1.57) * 0.16], [0, 0, 0], 0.095, 0.8, "#ffb04a")),
  cones: () => [0, 1, 2].flatMap((i) => [part(cone(9), "#8a5a34", [(i - 1) * 0.19, -(i % 2) * 0.1, 0.05], [Math.PI, 0, 0], [0.07, 0.2, 0.07], 0.25, "#c08a58"), part(ball(8, 6), "#8a5a34", [(i - 1) * 0.19, 0.08 - (i % 2) * 0.1, 0.05], [0, 0, 0], [0.07, 0.05, 0.07], 0.25)]),
};
const shapes = new Map<TreeFind, THREE.BufferGeometry>();
type Hung = { mesh: THREE.Mesh; kind: TreeFind; home: THREE.Vector3; ground: number; seed: number; fall?: { v: number; bounces: number; age: number } };
/** What a tree keeps in its crown: it sways there until someone runs into the trunk. */
export class Finds {
  private hung = new Map<string, Hung>(); private skin = clay({ vertex: true, gloss: true, veil: true, double: true });
  constructor(private world: THREE.Scene, private air: Air) {}
  /** Every tree in reach that still holds something, by cell. */
  sync(list: { key: string; kind: TreeFind; x: number; y: number; z: number; tall: number }[]) {
    const keep = new Set(list.map((f) => f.key));
    for (const f of list) if (!this.hung.has(f.key)) { let g = shapes.get(f.kind); if (!g) shapes.set(f.kind, (g = join(MODELS[f.kind]()))); const mesh = new THREE.Mesh(g, this.skin), home = new THREE.Vector3(f.x + 0.42, f.y + Math.max(1.5, Math.min(2.6, f.tall * 0.46)), f.z + 0.72); mesh.castShadow = true; mesh.position.copy(home); this.world.add(mesh); this.hung.set(f.key, { mesh, kind: f.kind, home, ground: f.y, seed: (f.x * 7 + f.z * 13) % 9 }); }
    // One that is gone from the tree has been knocked down, unless the tree itself is out of reach.
    for (const [key, h] of this.hung) if (!keep.has(key) && !h.fall) h.fall = { v: 0.6, bounces: 0, age: 0 };
  }
  hives() { return [...this.hung.values()].filter((h) => h.kind === "hive" && !h.fall).map((h) => h.mesh.position); }
  update(dt: number, t: number, look: THREE.Vector3) {
    for (const [key, h] of this.hung) {
      if (h.home.distanceTo(look) > 24) { this.world.remove(h.mesh); this.hung.delete(key); continue; }
      const f = h.fall; if (!f) { const a = Math.sin(t * 1.4 + h.seed) * 0.05 + Math.sin(t * 3.1 + h.seed * 2) * 0.02; h.mesh.position.set(h.home.x + a * 0.5, h.home.y, h.home.z); h.mesh.rotation.set(a, h.seed, a * 1.6); continue; }
      f.age += dt; f.v -= 12 * dt; h.mesh.position.y += f.v * dt; if (f.bounces < 3) { h.mesh.position.x += dt * 0.35; h.mesh.rotation.z += dt * (5 - f.bounces * 1.6); }
      const rest = h.ground + (h.kind === "nest" ? 0.06 : h.kind === "hive" ? 0.2 : 0.1); if (h.mesh.position.y < rest) { h.mesh.position.y = rest; if (f.v < -0.8 && f.bounces < 3) { f.v *= -0.42; if (!f.bounces) this.air.puff(h.mesh.position.x, h.ground + 0.05, h.mesh.position.z, "#e2cfa4", { size: 0.09, life: 0.5, up: 0.7, spread: 1.2, n: 6 }); } else f.v = 0; f.bounces++; }
      // The game puts the takings on the ground itself; this one makes way.
      if (f.age > 1.5) h.mesh.scale.setScalar(Math.max(0.001, 1 - (f.age - 1.5) * 4)); if (f.age > 1.8) { this.world.remove(h.mesh); this.hung.delete(key); }
    }
  }
  clear() { for (const h of this.hung.values()) this.world.remove(h.mesh); this.hung.clear(); }
  dispose() { this.clear(); this.skin.dispose(); }
}
