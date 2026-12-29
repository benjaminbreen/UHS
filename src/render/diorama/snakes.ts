import * as THREE from "three";
import { ball, Build, join, part, sweep, tube } from "./clay";
import { coat, huesOf, shares, V, YAW, type Creature, type Doing } from "./quads";

const JOINTS = 14, HEAD = JOINTS, TONGUE = JOINTS + 1, HOOD = JOINTS + 2;
export const isSnake = (species: string) => /cobra|viper|mamba|rattle|diamondback|adder|snake|python/.test(species);
type Mould = { geo: THREE.BufferGeometry; seg: number; r: number };
const moulds = new Map<string, Mould>();
function snake(species: string, key: string): Mould {
  const c = huesOf(species, key), long = /mamba|cobra/.test(species) ? 1.9 : /diamondback|rattle/.test(species) ? 1.6 : 1.25, r = /mamba/.test(species) ? 0.04 : /viper|diamondback|rattle|adder/.test(species) ? 0.062 : 0.052, seg = long / JOINTS, b = new Build(), rattle = /rattle|diamondback/.test(species), zig = /adder|viper|diamondback|rattle/.test(species), z = (i: number) => -i * seg;
  // Laid out straight behind the head, along -z.
  const at = Array.from({ length: 11 }, (_, i) => { const q = i / 10, w = r * (i === 0 ? 0.72 : q < 0.75 ? 0.8 + Math.sin(q * 3.6) * 0.3 : (1 - q) * 3.4 + 0.12); return { p: V(0, r, -q * long), w, h: w * 0.92 }; });
  const skin = sweep(at, 90, 12, (t, a) => { const o = c.main.clone().lerp(c.belly, Math.max(0, Math.min(1, (a / Math.PI - 0.62) * 6))); if (zig) o.lerp(c.mark, a < 0.55 + 0.35 * Math.sin(t * 120) ? 0.85 : 0); else if (/saw|egypt/.test(species) || !/mamba/.test(species)) o.lerp(c.mark, a < 1.7 && Math.sin(t * 95) > 0.72 ? 0.5 : 0); return o; }, 0.55);
  b.add(0, skin, shares(skin, (t) => { const q = Math.min(JOINTS - 1.001, t * JOINTS), i = Math.floor(q), f = q - i; return [[i, 1 - f], [i + 1, f]]; }));
  const put = (i: number, ...g: THREE.BufferGeometry[]) => { for (const q of g) b.add(i, q); }, wide = /viper|diamondback|rattle|adder/.test(species) ? 1.55 : 1.1;
  put(HEAD, part(ball(14, 10), c.main, [0, r * 1.15, r * 1.1], [0.05, 0, 0], [r * wide, r * 0.78, r * 1.75], 0.6), part(ball(10, 7), c.belly, [0, r * 0.78, r * 1.2], [0, 0, 0], [r * wide * 0.8, r * 0.4, r * 1.5], 0.5)); for (const s of [-1, 1]) put(HEAD, part(ball(9, 7), "#e0b03a", [s * r * wide * 0.72, r * 1.6, r * 1.7], [0, 0, 0], r * 0.3, 1), part(ball(7, 6), "#0c0808", [s * r * wide * 0.8, r * 1.62, r * 1.86], [0, 0, 0], [r * 0.12, r * 0.22, r * 0.14], 1));
  put(TONGUE, part(tube(1, 1, 5), "#d9322c", [0, r * 0.9, r * 3.3], [Math.PI / 2, 0, 0], [r * 0.08, r * 1.3, r * 0.08], 0.5)); for (const s of [-1, 1]) put(TONGUE, part(tube(0.4, 1, 4), "#d9322c", [s * r * 0.16, r * 0.9, r * 4.1], [Math.PI / 2, 0, s * -0.4], [r * 0.07, r * 0.6, r * 0.07], 0.5));
  if (/cobra/.test(species)) put(HOOD, part(ball(16, 10), c.main, [0, r, -seg * 1.1], [0, 0, 0], [r * 3.1, r * 0.42, seg * 1.5], 0.5), part(ball(12, 8), c.belly, [0, r * 0.7, -seg * 1.1], [0, 0, 0], [r * 2.6, r * 0.3, seg * 1.3], 0.4)); if (rattle) for (let i = 0; i < 5; i++) put(JOINTS - 1, part(ball(8, 6), "#d9c08a", [0, r * 0.7, z(JOINTS) - i * r * 0.5], [0, 0, 0], [r * (0.42 - i * 0.05), r * (0.42 - i * 0.05), r * 0.3], 0.5));
  return { geo: join(b.parts), seg, r };
}
/** A rope of joints that follows its own head. */
export class Snake implements Creature {
  readonly group = new THREE.Group(); seen = 0;
  private bones = Array.from({ length: JOINTS + 3 }, () => new THREE.Bone()); private m: Mould; private at = V(NaN, 0, 0); private yaw = NaN; private speed = 0; private go = 0; private rise = 0; private coil = 0; private hood = 0;
  constructor(readonly species: string, key: string, private seed: number) {
    let m = moulds.get(key); if (!m) moulds.set(key, (m = snake(species, key))); this.m = m;
    for (let i = 1; i < JOINTS; i++) { this.bones[i].position.z = -m.seg; this.bones[i - 1].add(this.bones[i]); } this.bones[0].add(this.bones[HEAD], this.bones[HOOD]); this.bones[HEAD].add(this.bones[TONGUE]);
    const mesh = new THREE.SkinnedMesh(m.geo, coat()); mesh.add(this.bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(this.bones)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; this.group.add(mesh);
  }
  update({ x, y, z, t, dt, scale, state, facing }: Doing) {
    if (Number.isNaN(this.at.x)) this.at.set(x, y, z); const dx = x - this.at.x, dz = z - this.at.z, step = Math.hypot(dx, dz), v = dt > 0 && step < 2 ? step / dt : 0, b = this.bones, { seg } = this.m, s = this.seed; this.speed += (v - this.speed) * (1 - Math.exp(-dt * 8)); this.at.set(x, y, z); this.go += step * 6 + dt * 0.4;
    const goal = this.speed > 0.2 && step > 0.003 ? Math.atan2(dx, dz) : (YAW[facing] ?? 0); if (Number.isNaN(this.yaw)) this.yaw = goal; this.yaw += Math.atan2(Math.sin(goal - this.yaw), Math.cos(goal - this.yaw)) * (1 - Math.exp(-dt * 5));
    const warn = /warn|windup|chase|pounce/.test(state), still = this.speed < 0.2, k = (a: number, to: number, q: number) => a + (to - a) * (1 - Math.exp(-dt * q)); this.rise = k(this.rise, warn ? 1 : 0, 6); this.coil = k(this.coil, still && !warn ? (/rest|lurk/.test(state) ? 1 : 0.55) : warn ? 0.8 : 0, 2.5); this.hood = k(this.hood, warn ? 1 : 0, 9);
    const wave = 0.5 * (1 - this.coil * 0.8), high = 3;
    b[0].position.set(0, seg * high * 0.95 * this.rise, seg * 2); b[0].rotation.set(-this.rise * 1.35, Math.sin(this.go) * wave * 0.6 + Math.sin(t * 0.9 + s) * 0.2 * this.rise, 0);
    for (let i = 1; i < JOINTS; i++) { const level = i === high || i === high + 1 ? this.rise * 0.675 : 0; b[i].rotation.set(level, Math.sin(this.go - i * 0.95) * wave * (i <= high ? 1 - this.rise : 1) + this.coil * (i > high * this.rise ? 0.62 : 0.05), 0); if (/rattle|diamondback/.test(this.species) && i > JOINTS - 3) b[i].rotation.x = this.rise * (0.7 + Math.sin(t * 90) * 0.12); }
    b[HEAD].rotation.set(this.rise * 1.45 - (warn ? Math.max(0, Math.sin(t * 2.3 + s)) * 0.2 : 0), Math.sin(t * 1.1 + s) * 0.22, 0); const lick = (t * 0.6 + s) % 1; b[TONGUE].scale.z = lick < 0.22 ? 1 : 0.001; b[TONGUE].rotation.x = Math.sin(t * 45) * 0.12; b[HOOD].scale.set(0.02 + this.hood, 0.02 + this.hood, 0.3 + this.hood * 0.7);
    this.group.position.set(x, y, z); this.group.rotation.y = this.yaw; this.group.scale.setScalar(scale);
  }
}
