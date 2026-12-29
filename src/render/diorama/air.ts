import * as THREE from "three";
import type { Weather } from "../../core/weather";
import { ball, clay } from "./clay";

type Puff = { p: THREE.Vector3; v: THREE.Vector3; age: number; life: number; size: number; grow: number; c: THREE.Color; /** How fast it drops. */ fall: number; leaf: boolean; spin: number };
const MAX = 320, DROPS = 1400;

/** A curled leaf, about one unit long. */
function leafShape() {
  const g = new THREE.BufferGeometry(), pos: number[] = [], index: number[] = [];
  for (let j = 0; j <= 4; j++) for (const s of [-1, 0, 1]) { const t = j / 4, w = Math.sin(Math.PI * (0.06 + t * 0.9)) * 0.3; pos.push(s * w, (s ? 0.1 : 0) + Math.sin(t * 3) * 0.12, t - 0.5); if (j < 4 && s < 1) { const a = j * 3 + s + 1; index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}
/** Loose matter: dust under a running foot, smoke, splashes, and whatever falls from the sky. */
export class Air {
  private puffs: Puff[] = [];
  private cloud = new THREE.InstancedMesh(ball(10, 7), clay({ rough: 0.9, snow: false }), MAX);
  private leaves = new THREE.InstancedMesh(leafShape(), clay({ rough: 0.6, snow: false, double: true }), MAX);
  private fall: THREE.InstancedMesh;
  private drops = Array.from({ length: DROPS }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), k: 0.7 + Math.random() * 0.6 }));
  private kind = "";
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new THREE.Vector3(); private a = new THREE.Vector3(); private e = new THREE.Euler();
  constructor(private world: THREE.Scene) {
    this.cloud.frustumCulled = false;
    this.cloud.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3).fill(1), 3);
    this.leaves.frustumCulled = false;
    this.leaves.count = 0;
    this.leaves.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3).fill(1), 3);
    this.fall = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }), DROPS);
    this.fall.frustumCulled = false;
    this.fall.count = 0;
    world.add(this.cloud, this.leaves, this.fall);
  }
  puff(x: number, y: number, z: number, colour: THREE.ColorRepresentation, o: { size?: number; life?: number; up?: number; spread?: number; grow?: number; n?: number; fall?: number; leaf?: boolean } = {}) {
    for (let i = 0; i < (o.n ?? 1) && this.puffs.length < MAX; i++) {
      const a = Math.random() * 6.28, r = (o.spread ?? 0.6) * (0.4 + Math.random() * 0.6);
      this.puffs.push({ p: new THREE.Vector3(x + Math.cos(a) * 0.08, y + 0.08, z + Math.sin(a) * 0.08), v: new THREE.Vector3(Math.cos(a) * r, (o.up ?? 0.5) * (0.6 + Math.random() * 0.8), Math.sin(a) * r), age: 0, life: (o.life ?? 0.5) * (0.8 + Math.random() * 0.4), size: (o.size ?? 0.12) * (0.7 + Math.random() * 0.6), grow: o.grow ?? 0.6, c: new THREE.Color(colour), fall: o.fall ?? 0, leaf: !!o.leaf, spin: Math.random() * 6.28 });
    }
  }
  /** Drops thrown up where something breaks the surface. */
  splash(x: number, y: number, z: number, force: number) {
    this.puff(x, y, z, "#eefcff", { size: 0.035 + force * 0.03, life: 0.5 + force * 0.25, up: 1.5 + force * 2.2, spread: 0.5 + force * 0.7, fall: 9, grow: 0, n: Math.round(3 + force * 9) });
  }
  /** `idle` is what hangs in the air of a place when nothing falls from the sky. */
  update(dt: number, look: THREE.Vector3, tall: number, w: Weather | undefined, indoors: boolean, wind: THREE.Vector2, idle?: { colour: string; amount: number; size: number }) {
    this.puffs = this.puffs.filter((p) => (p.age += dt) < p.life);
    let balls = 0, flat = 0;
    for (const p of this.puffs) {
      p.v.multiplyScalar(Math.exp(-dt * (p.leaf ? 2.8 : p.fall ? 0.4 : 2.4)));
      p.v.y -= p.fall * dt;
      p.p.addScaledVector(p.v, dt);
      p.p.x += wind.x * dt * (p.leaf ? 0.6 : 0.25) * Math.min(1, p.age);
      const t = p.age / p.life, k = p.size * (1 + p.grow * t) * Math.min(1, t * 8) * (1 - t ** 3);
      if (p.leaf) {
        this.q.setFromEuler(this.e.set(p.spin + p.age * 5, p.spin * 2 + p.age * 2.4, Math.sin(p.age * 6 + p.spin) * 0.9));
        this.m.compose(p.p, this.q, this.s.setScalar(k));
        this.leaves.setMatrixAt(flat, this.m);
        this.leaves.setColorAt(flat++, p.c);
      } else {
        this.m.compose(p.p, this.q.identity(), this.s.set(k, k * 0.86, k));
        this.cloud.setMatrixAt(balls, this.m);
        this.cloud.setColorAt(balls++, p.c);
      }
    }
    this.cloud.count = balls;
    this.leaves.count = flat;
    this.leaves.instanceMatrix.needsUpdate = this.leaves.instanceColor!.needsUpdate = true;
    this.cloud.instanceMatrix.needsUpdate = true;
    this.cloud.instanceColor!.needsUpdate = true;
    const kind = indoors || !w ? "" : w.condition === "rain" ? "rain" : w.condition === "snow" ? "snow" : w.condition === "dust" ? "dust" : idle && idle.amount > 0 ? "idle" : "", mat = this.fall.material as THREE.MeshBasicMaterial;
    if (kind !== this.kind) { this.kind = kind; mat.color.set(kind === "rain" ? "#cfe6ff" : kind === "dust" ? "#e6c58c" : "#ffffff"); mat.opacity = kind === "rain" ? 0.5 : kind === "idle" ? 0.62 : 0.92; }
    if (kind === "idle") mat.color.set(idle!.colour);
    if (!kind) { this.fall.count = 0; return; }
    const force = kind === "idle" ? idle!.amount * 0.05 : kind === "rain" ? 0.35 + w!.rain * 0.65 : kind === "snow" ? 0.55 + w!.blizzard * 0.45 : w!.dust, n = Math.round(DROPS * Math.min(1, force)), box = tall * 1.7, high = tall * 0.95, speed = kind === "rain" ? 17 : kind === "snow" ? 1.7 + w!.blizzard * 3 : kind === "idle" ? 0.12 : 1;
    const slant = kind === "rain" ? wind.x * 0.12 : kind === "snow" ? wind.x * 0.5 + w!.blizzard * 2.6 : kind === "idle" ? wind.x * 0.35 : 5;
    this.q.setFromEuler(new THREE.Euler(0, 0, kind === "rain" ? slant * 0.9 : 0));
    for (let i = 0; i < n; i++) {
      const d = this.drops[i];
      d.y -= (speed * d.k * dt) / high;
      d.x += (slant * dt * (kind === "rain" ? speed * 0.1 : 1)) / box;
      if (d.y < 0) { d.y += 1; d.x = Math.random(); d.z = Math.random(); }
      // Wrapped round the camera, so walking never leaves the weather behind.
      const wrap = (u: number, c: number) => (((u - c / box) % 1) + 1) % 1 - 0.5, x = look.x + wrap(d.x, look.x) * box, z = look.z + wrap(d.z, look.z) * box;
      this.a.set(x + (kind === "snow" ? Math.sin(d.y * 20 + i) * 0.14 : kind === "idle" ? Math.sin(d.y * 40 + i) * 0.3 : 0), look.y + d.y * high, z);
      const k = kind === "rain" ? this.s.set(0.014, 0.5 * d.k, 0.014) : this.s.setScalar(kind === "snow" ? 0.05 * d.k : kind === "idle" ? idle!.size * d.k * Math.min(1, d.y * 6, (1 - d.y) * 6) : 0.035 * d.k);
      this.m.compose(this.a, this.q, k);
      this.fall.setMatrixAt(i, this.m);
    }
    this.fall.count = n;
    this.fall.instanceMatrix.needsUpdate = true;
  }
  clear() { this.puffs = []; }
  dispose() { this.world.remove(this.cloud, this.leaves, this.fall); this.cloud.dispose(); this.leaves.dispose(); this.fall.dispose(); }
}
