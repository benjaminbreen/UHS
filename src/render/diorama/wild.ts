import * as THREE from "three";
import type { TopographySample } from "../../core/topography";
import type { Air } from "./air";
import { creature, type Creature } from "./beasts";
import { ball, clay, join, part } from "./clay";
import { depthInto, elevation, surfaceHeight, WATERLINE } from "./ground";
import type { Stir } from "./stir";

export type Country = {
  look: THREE.Vector3; hero: THREE.Vector3; pace: number; topo: TopographySample; season: string; dark: number; rain: number; snow: number; tempC: number; indoors: boolean;
  /** Hives and whatever flies settle on, and whether the bees are after the player. */
  hives: THREE.Vector3[]; ripe: THREE.Vector3[]; swarmed: boolean;
  /** Some tree near a place, if there is one. */
  tree(x: number, z: number): { x: number; z: number; tall: number } | undefined;
  /** Whether something stands in the way there. */
  blocked(x: number, z: number): boolean;
};
type Fowl = { who: Creature; x: number; z: number; tx: number; tz: number; up: number; state: "coming" | "about" | "going"; wait: number; age: number; vx: number; vz: number; act: string };
type Beastie = { who: Creature; kind: "squirrel" | "frog" | "lizard"; x: number; z: number; tx: number; tz: number; up: number; state: "about" | "bolt" | "climb" | "hid" | "leap"; wait: number; tree?: { x: number; z: number; tall: number }; from: THREE.Vector3; act: string };
/** Every tile knows its nearest water, however far off that is. */
const coastal = (c: ReturnType<TopographySample>) => c?.waterVisual?.kind === "sea" && Math.abs(c.waterVisual.distance) < 9, ground = (c: ReturnType<TopographySample>) => c?.surface ?? "", rand = (a: number, b: number) => a + Math.random() * (b - a);
const MOTES = 60;

/** Wild things nobody simulates, each minding its own business until someone comes too near. */
export class Wild {
  private flock: Fowl[] = []; private next = 2; private small: Beastie[] = []; private nextSmall = 1; private sky: { who: Creature; ox: number; oz: number }[] = []; private pass = { x: 0, z: 0, vx: 0, vz: 0, left: 0, high: 7, turn: 0, wait: 8 };
  private bees: THREE.InstancedMesh; private at = Array.from({ length: MOTES }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), seed: Math.random() * 100, on: false })); private seed = 1;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = new THREE.Vector3(); private c = new THREE.Color(); private to = new THREE.Vector3();
  constructor(private world: THREE.Scene, private air: Air, private stir: Stir) {
    this.bees = new THREE.InstancedMesh(join([part(ball(9, 7), "#f4b52a", [0, 0, 0], [0, 0, 0], [0.7, 0.66, 1], 0.5), part(ball(9, 7), "#241a14", [0, 0, -0.18], [0, 0, 0], [0.73, 0.69, 0.2], 0.5), part(ball(9, 7), "#241a14", [0, 0, 0.32], [0, 0, 0], [0.66, 0.62, 0.18], 0.5), part(ball(8, 6), "#241a14", [0, 0.05, 0.95], [0, 0, 0], 0.42, 0.7), ...[-1, 1].map((k) => part(ball(8, 5), "#f4fbff", [k * 0.85, 0.62, -0.1], [0.2, 0, k * 0.5], [0.8, 0.06, 0.42], 0.9))]), clay({ vertex: true, gloss: true, snow: false }), MOTES);
    this.bees.frustumCulled = false; this.bees.count = 0; this.bees.castShadow = true; this.bees.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MOTES * 3).fill(1), 3); world.add(this.bees);
  }
  update(dt: number, t: number, w: Country) {
    if (w.indoors) { this.clear(); return; }
    this.birds(dt, t, w); this.critters(dt, t, w); this.passing(dt, t, w); this.humming(dt, t, w);
  }
  private spot(w: Country, near: number, far: number, fits: (x: number, z: number) => boolean) { for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, r = rand(near, far), x = w.hero.x + Math.cos(a) * r * 1.2, z = w.hero.z + Math.sin(a) * r * 0.8; if (fits(x, z)) return { x, z }; } return undefined; }
  /** A handful of birds that drop in to feed, and are up and away when walked at. */
  private birds(dt: number, t: number, w: Country) {
    const { hero, topo } = w;
    if (!this.flock.length && (this.next -= dt) < 0) {
      this.next = rand(5, 14);
      const here = topo(Math.floor(hero.x), Math.floor(hero.z)), sea = coastal(here), paved = !!here?.pavement, kind = sea ? "gull" : paved ? "rock-dove" : /boreal|tundra/.test(here?.habitat?.ecology ?? "") ? "rook" : "house-sparrow", at = w.dark < 0.45 && w.rain < 0.1 && w.tempC > -8 ? this.spot(w, 4, 9, (x, z) => { const c = topo(Math.floor(x), Math.floor(z)); return !!c && c.surface !== "water" && !w.blocked(x, z); }) : undefined;
      if (at) for (let i = 0, n = Math.round(rand(3, 6)); i < n; i++) { const who = creature(kind, kind, this.seed++ % 97); this.world.add(who.group); const x = at.x + rand(-1.3, 1.3), z = at.z + rand(-0.9, 0.9); this.flock.push({ who, x: x - 5, z: z - 3, tx: x, tz: z, up: 5.5, state: "coming", wait: 0, age: -i * 0.22, vx: 0, vz: 0, act: "approach" }); }
    }
    const scare = w.pace > 5 ? 3.6 : w.pace > 0.6 ? 2.5 : 1.3, alarm = this.flock.some((b) => b.state === "about" && Math.hypot(b.x - hero.x, b.z - hero.z) < scare);
    for (const b of this.flock) {
      b.age += dt;
      if (b.state === "coming") { const u = Math.min(1, Math.max(0, b.age / 1.7)), k = u * u * (3 - 2 * u); b.x = b.tx - 5 * (1 - k); b.z = b.tz - 3 * (1 - k); b.up = 5.5 * (1 - k); b.act = u > 0.7 ? "landing" : "approach"; if (u >= 1) { b.state = "about"; b.wait = rand(0.2, 1); b.up = 0; b.act = "idle"; } }
      else if (b.state === "about") {
        if (alarm && b.vx === 0) { b.vx = 1e-6; b.wait = rand(0, 0.28); }
        if ((b.wait -= dt) < 0) {
          if (b.vx) { const a = Math.atan2(b.z - hero.z, b.x - hero.x) + rand(-0.6, 0.6), v = rand(4.6, 6.2); b.state = "going"; b.age = 0; b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.act = "takeoff"; this.air.puff(b.x, surfaceHeight(topo, b.x, b.z) + 0.1, b.z, "#f4efe4", { size: 0.07, life: 1.1, up: 0.9, spread: 0.6, fall: 1.2, leaf: true, n: 1 }); }
          else { const r = Math.random(); b.act = r < 0.55 ? "forage" : "idle"; b.wait = rand(0.7, 2.6); if (r > 0.45) { const x = b.x + rand(-0.8, 0.8), z = b.z + rand(-0.8, 0.8); if (!w.blocked(x, z) && ground(topo(Math.floor(x), Math.floor(z))) !== "water") { b.tx = x; b.tz = z; } } }
        }
        const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz); if (d > 0.03) { const go = Math.min(d, dt * 1.3); b.x += (dx / d) * go; b.z += (dz / d) * go; }
      } else { b.x += b.vx * dt; b.z += b.vz * dt; b.up += (1.6 + b.age * 2.2) * dt; if (b.age > 0.5) b.act = "flight"; }
      const y = surfaceHeight(topo, b.x, b.z); b.who.update({ x: b.x, y: Number.isFinite(y) ? y : hero.y, z: b.z, facing: "south", state: b.act, scale: 1, t, dt, up: b.up });
    }
    this.flock = this.flock.filter((b) => { const gone = b.state === "going" ? b.age > 3.4 : Math.hypot(b.x - w.look.x, b.z - w.look.z) > 20; if (gone) this.world.remove(b.who.group); return !gone; });
  }
  /** Birds shaken out of a tree. */
  flush(x: number, y: number, z: number, n: number) { for (let i = 0; i < n; i++) { const who = creature("house-sparrow", "house-sparrow", this.seed++ % 97), a = rand(0, 6.28), v = rand(4.2, 5.8); this.world.add(who.group); this.flock.push({ who, x, z, tx: x, tz: z, up: y, state: "going", wait: 0, age: -i * 0.06, vx: Math.cos(a) * v, vz: Math.sin(a) * v, act: "takeoff" }); } }
  private critters(dt: number, t: number, w: Country) {
    const { hero, topo } = w, here = topo(Math.floor(hero.x), Math.floor(hero.z)), eco = here?.habitat?.ecology ?? "", mild = w.tempC > 4 && w.snow < 0.2;
    if (this.small.length < 3 && (this.nextSmall -= dt) < 0) {
      this.nextSmall = rand(2, 6);
      const kind = /desert|dry-scrub|savanna/.test(eco) ? "lizard" as const : Math.random() < 0.5 ? "frog" as const : "squirrel" as const;
      if (kind === "squirrel" && w.dark < 0.5 && /woodland|grass/.test(eco) && !/tropical/.test(eco)) { const at = this.spot(w, 4, 9, () => true), tree = at && w.tree(at.x, at.z); if (tree) this.join(kind, tree.x + rand(-1, 1), tree.z + rand(0.6, 1.2), tree); }
      else if (kind === "frog" && mild) { const at = this.spot(w, 3, 9, (x, z) => { const d = depthInto(topo, x, z), c = topo(Math.floor(x), Math.floor(z)); return d < -0.1 && d > -0.9 && !!c?.waterVisual && c.waterVisual.kind !== "sea" && !c.waterVisual.ice; }); if (at) this.join(kind, at.x, at.z); }
      else if (kind === "lizard" && w.dark < 0.4 && w.tempC > 14) { const at = this.spot(w, 3, 8, (x, z) => /dry|sand|soil|gravel|rock/.test(ground(topo(Math.floor(x), Math.floor(z)))) && !w.blocked(x, z)); if (at) this.join(kind, at.x, at.z); }
    }
    for (const o of this.small) {
      const near = Math.hypot(o.x - hero.x, o.z - hero.z), shy = (o.kind === "squirrel" ? 3 : o.kind === "frog" ? 1.8 : 2.4) + (w.pace > 5 ? 1 : 0); let speed = 0;
      if (o.state === "hid") { if ((o.wait -= dt) < 0 && near > shy + 2) { o.state = "about"; o.up = 0; o.who.group.visible = true; o.wait = rand(0.5, 2); } continue; }
      if (o.state === "about") {
        if (near < shy) { if (o.kind === "squirrel" && o.tree) { o.state = "bolt"; o.tx = o.tree.x; o.tz = o.tree.z + 0.3; } else if (o.kind === "frog") { const a = Math.atan2(o.z - hero.z, o.x - hero.x); let best = { d: -9, x: o.x + Math.cos(a), z: o.z + Math.sin(a) }; for (let i = 0; i < 12; i++) { const q = (i / 12) * 6.28, x = o.x + Math.cos(q) * 1.4, z = o.z + Math.sin(q) * 1.4, d = depthInto(topo, x, z); if (d > best.d) best = { d, x, z }; } o.state = "leap"; o.from.set(o.x, 0, o.z); o.tx = best.x; o.tz = best.z; o.wait = 0; } else { const a = Math.atan2(o.z - hero.z, o.x - hero.x) + rand(-0.5, 0.5); o.state = "bolt"; o.tx = o.x + Math.cos(a) * 5; o.tz = o.z + Math.sin(a) * 5; } }
        else if ((o.wait -= dt) < 0) { o.wait = rand(0.8, 3.2); o.act = Math.random() < 0.6 ? "idle" : "forage"; if (Math.random() < 0.55) { const x = o.x + rand(-1.4, 1.4), z = o.z + rand(-1, 1); if (!w.blocked(x, z) && ground(topo(Math.floor(x), Math.floor(z))) !== "water") { o.tx = x; o.tz = z; } } }
        speed = o.kind === "lizard" ? 4.2 : o.kind === "frog" ? 1.6 : 2.4;
      } else if (o.state === "bolt") { speed = 5; if (Math.hypot(o.tx - o.x, o.tz - o.z) < 0.12) { if (o.tree && o.kind === "squirrel") o.state = "climb"; else { o.state = "hid"; o.wait = rand(6, 14); o.who.group.visible = false; } } }
      else if (o.state === "climb") { o.up += dt * 3; if (o.up > (o.tree?.tall ?? 3) * 0.62) { o.state = "hid"; o.wait = rand(7, 16); o.who.group.visible = false; this.air.puff(o.x, surfaceHeight(topo, o.x, o.z) + o.up, o.z, "#7fc04a", { size: 0.1, life: 1.6, up: 0.4, spread: 0.6, fall: 2, leaf: true, n: 3 }); } }
      else if (o.state === "leap") { o.wait += dt * 2.3; const u = Math.min(1, o.wait); o.x = o.from.x + (o.tx - o.from.x) * u; o.z = o.from.z + (o.tz - o.from.z) * u; o.up = Math.sin(Math.PI * u) * 0.6; if (u >= 1) { o.up = 0; o.state = "hid"; o.wait = rand(6, 12); o.who.group.visible = false; if (depthInto(topo, o.x, o.z) > 0) { this.stir.splash(o.x, o.z, 0.13, 0.2); this.air.splash(o.x, elevation(topo, o.x, o.z) - WATERLINE, o.z, 0.45); } o.x = o.from.x; o.z = o.from.z; } }
      const dx = o.tx - o.x, dz = o.tz - o.z, d = Math.hypot(dx, dz); if (d > 0.02 && speed && o.state !== "leap") { const go = Math.min(d, speed * dt); o.x += (dx / d) * go; o.z += (dz / d) * go; }
      o.who.update({ x: o.x, y: surfaceHeight(topo, o.x, o.z), z: o.z, facing: "south", state: o.state === "bolt" ? "flee" : o.act, scale: 1, t, dt, up: o.up, gaze: near < shy + 1.6 ? hero : undefined });
      o.who.group.rotation.order = "YXZ"; o.who.group.rotation.x = o.state === "climb" ? -1.45 : o.state === "leap" ? -0.5 : 0; if (o.kind === "frog") { const croak = o.state === "about" && Math.sin(t * 1.3 + o.from.y) > 0.6 ? Math.abs(Math.sin(t * 9)) * 0.14 : 0; o.who.group.scale.set(1 + croak, 1 + croak * 0.5, 1); }
    }
    this.small = this.small.filter((o) => { const gone = Math.hypot(o.x - w.look.x, o.z - w.look.z) > 19; if (gone) this.world.remove(o.who.group); return !gone; });
  }
  private join(kind: Beastie["kind"], x: number, z: number, tree?: Beastie["tree"]) { const who = creature(kind, kind, this.seed++ % 97); this.world.add(who.group); this.small.push({ who, kind, x, z, tx: x, tz: z, up: 0, state: "about", wait: 0.5, tree, from: new THREE.Vector3(0, Math.random() * 6, 0), act: "idle" }); }
  /** Now and then something crosses the sky, and its shadow the ground. */
  private passing(dt: number, t: number, w: Country) {
    const p = this.pass, { look, topo } = w;
    if (!this.sky.length) {
      if (w.dark > 0.5 || w.rain > 0.1 || (p.wait -= dt) > 0) return;
      p.wait = rand(24, 60); const here = topo(Math.floor(w.hero.x), Math.floor(w.hero.z)), eco = here?.habitat?.ecology ?? "", sea = coastal(here), hawk = !sea && /grass|savanna|scrub|desert|tundra/.test(eco) && Math.random() < 0.6, kind = sea ? "gull" : hawk ? "hawk" : /autumn|spring/.test(w.season) ? "goose" : "rook", n = hawk ? 1 : sea ? 3 : kind === "goose" ? 7 : 4, left = Math.random() < 0.5 ? 1 : -1;
      Object.assign(p, { x: look.x - left * 19, z: look.z + rand(-3, 5), vx: left * (hawk ? 3 : 4.4), vz: rand(-0.8, 0.4), left: hawk ? 26 : 12, high: rand(5.5, 7.5), turn: hawk ? left : 0 });
      for (let i = 0; i < n; i++) { const who = creature(kind, kind, this.seed++ % 97), rank = Math.ceil(i / 2), side = i % 2 ? 1 : -1; this.world.add(who.group); this.sky.push({ who, ox: -left * rank * (kind === "goose" ? 0.95 : rand(0.6, 1.6)), oz: side * rank * (kind === "goose" ? 0.75 : rand(0.4, 1.3)) }); }
      return;
    }
    if (p.turn && Math.hypot(p.x - look.x, p.z - look.z) < 6) { const a = 0.55 * dt * p.turn, c = Math.cos(a), s = Math.sin(a), vx = p.vx; p.vx = vx * c - p.vz * s; p.vz = vx * s + p.vz * c; }
    p.x += p.vx * dt; p.z += p.vz * dt; p.left -= dt;
    for (const [i, b] of this.sky.entries()) { const x = p.x + b.ox + Math.sin(t * 0.7 + i) * 0.12, z = p.z + b.oz + Math.cos(t * 0.6 + i * 2) * 0.12; b.who.update({ x, y: look.y, z, facing: "south", state: "flight", scale: 1, t: t + i * 0.13, dt, up: p.high + Math.sin(t * 0.9 + i) * 0.15 }); }
    if (p.left < 0) { for (const b of this.sky) this.world.remove(b.who.group); this.sky = []; }
  }
  /** Bees about a hive, flies about whatever draws them, and a whole swarm after a thief. */
  private humming(dt: number, t: number, w: Country) {
    const awake = w.tempC > 9 && w.rain < 0.1 && w.dark < 0.4, homes: { at: THREE.Vector3; bee: boolean; angry?: boolean }[] = [];
    if (w.swarmed) for (let i = 0; i < 18; i++) homes.push({ at: w.hero, bee: true, angry: true });
    if (awake) { for (const h of w.hives) for (let i = 0; i < 7; i++) homes.push({ at: h, bee: true }); for (const h of w.ripe) for (let i = 0; i < 4; i++) homes.push({ at: h, bee: false }); }
    const n = Math.min(MOTES, homes.length); this.bees.count = n;
    for (let i = 0; i < n; i++) {
      const o = this.at[i], h = homes[i], s = o.seed, wide = h.angry ? 0.75 : h.bee ? 1.1 : 0.45, a = t * (h.angry ? 5.5 : 1.5 + (s % 1)) + s;
      if (!o.on || o.p.distanceTo(h.at) > 9) { o.on = true; o.p.copy(h.at); o.v.set(0, 0, 0); }
      // Out to a flower and home again, never by a straight road.
      this.to.set(h.at.x + Math.cos(a) * wide * (0.6 + 0.4 * Math.sin(a * 0.37 + s)), h.at.y + (h.angry ? 1.15 : 0.12) + Math.sin(a * 1.7) * (h.angry ? 0.45 : 0.28), h.at.z + Math.sin(a * 0.83 + s) * wide);
      o.v.addScaledVector(this.to.sub(o.p), dt * (h.angry ? 26 : 9)).multiplyScalar(Math.exp(-dt * 3.4)); o.v.x += Math.sin(t * 23 + s) * dt * 3; o.v.y += Math.cos(t * 19 + s * 2) * dt * 2.6; o.p.addScaledVector(o.v, dt);
      const k = h.bee ? 0.052 : 0.026; this.bees.setMatrixAt(i, this.m.compose(o.p, this.q.setFromEuler(this.e.set(0, Math.atan2(o.v.x, o.v.z), Math.sin(t * 60 + s) * 0.25, "YXZ")), this.s.set(k, k, k))); this.bees.setColorAt(i, this.c.set(h.bee ? "#ffffff" : "#3a3a40"));
    }
    this.bees.instanceMatrix.needsUpdate = this.bees.instanceColor!.needsUpdate = true;
  }
  clear() { for (const o of [...this.flock, ...this.small, ...this.sky]) this.world.remove(o.who.group); this.flock = []; this.small = []; this.sky = []; this.bees.count = 0; for (const o of this.at) o.on = false; }
  dispose() {
    this.clear();
    this.world.remove(this.bees);
    this.bees.dispose();
    this.bees.geometry.dispose();
    (this.bees.material as THREE.Material).dispose();
  }
}
