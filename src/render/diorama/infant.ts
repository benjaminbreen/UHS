import * as THREE from "three";
import type { CharacterAppearance } from "../../core/character";
import { ball, block, dressed, join, part, ring, tube, turned } from "./clay";
import { blend, dyed, lit, plain, sheet, type Weave } from "./cloth";
import { CHEST, REST } from "./figure";

type Wearing = CharacterAppearance["wearing"];
export type InfantMood = NonNullable<Wearing["infantMood"]>;
type P3 = [number, number, number];
const PI = Math.PI, INK = new THREE.Color("#2a1b18"), R = 0.122;
const mesh = (parts: THREE.BufferGeometry[]) => { plain(parts); const m = new THREE.Mesh(join(parts), dressed()); m.castShadow = true; return m; };
const smile = (r: number, up: boolean, thick = 0.006) => new THREE.TorusGeometry(r, thick, 5, 10, 2.2).rotateZ(-PI / 2 - 1.1 + (up ? PI : 0));
/** On the face: how far round from the nose, how far up, how far off the skin. */
const on = (az: number, el: number, off = 0): P3 => [Math.sin(az) * Math.cos(el) * (R + off), Math.sin(el) * (R + off), Math.cos(az) * Math.cos(el) * (R + off)];
const DROPS = 14;
let tear: THREE.BufferGeometry | undefined;

/** A carried baby: asleep in its cloth, looking about, fretting, or howling with its head back, its fists going and the tears flying. */
export class Infant {
  readonly group = new THREE.Group();
  /** Its place is on the carrier's chest, but for a pram, which stands on the ground. */
  readonly rolls: boolean;
  mood: InfantMood = "asleep";
  readonly head = new THREE.Group();
  private arms: THREE.Group[] = []; private wheels: THREE.Object3D[] = [];
  private open: THREE.Mesh; private shut: THREE.Mesh; private tight: THREE.Mesh; private calm: THREE.Mesh; private pout: THREE.Mesh; private howl: THREE.Mesh; private hood: THREE.Mesh;
  private drops: THREE.Mesh[] = []; private shouts = new THREE.Group(); private frets = new THREE.Group();
  private home: P3 = [0, 0, 0]; private out = 0; private tip = 0; private free = true;
  private upset = 0; private awake = 0; private turn = 0; private laughed = -9; private seed: number;
  constructor(look: CharacterAppearance, skin: THREE.Color, mothers: THREE.Color, seed: number) {
    const q = mothers.getHSL({ h: 0, s: 0, l: 0 }), hair = q.s < 0.22 && q.l > 0.16 ? new THREE.Color("#4a3526") : mothers;
    const w = look.wearing, how = w.infantCarry ?? "back", wrap = dyed(w.trim), swaddle = blend(wrap, "#d9cdb2", 0.55), weave: Weave = { kind: "bars", u: 9, v: 6, ink: blend(wrap, "#d9cdb2", 0.45) }, tone = lit(skin, 1.04), body: THREE.BufferGeometry[] = [], rest = REST[CHEST][1];
    this.seed = seed; this.rolls = how === "pram"; this.free = how !== "board";
    const bundle = (at: P3, size: P3, c = wrap, w2: Weave | undefined = weave) => body.push(sheet(24, 12, (u, v, out) => { const az = u * PI * 2, k = Math.sin(v * PI); out.set(at[0] + Math.sin(az) * k * size[0], at[1] + Math.cos(v * PI) * size[1], at[2] + Math.cos(az) * k * size[2]); }, (_u, v) => lit(c, 1.06 - v * 0.24), { gloss: 0.14, closed: true, weave: w2 }));
    const limb = (at: P3, to: P3) => { const a = new THREE.Vector3(...at), d = new THREE.Vector3(...to).sub(a), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())), c = a.clone().addScaledVector(d, 0.5); body.push(part(tube(0.9, 1, 8), swaddle, c.toArray(), [e.x, e.y, e.z], [0.032, d.length(), 0.032], 0.14), part(ball(9, 7), tone, to, [0, 0, 0], [0.032, 0.026, 0.04], 0.27)); };
    let fists: P3[] = [];
    if (how === "back") { bundle([0, 0.68 - rest, -0.225], [0.175, 0.2, 0.135]); limb([0.13, 0.56 - rest, -0.2], [0.2, 0.5 - rest, -0.14]); limb([-0.13, 0.56 - rest, -0.2], [-0.2, 0.5 - rest, -0.14]); this.home = [0.075, 0.9 - rest, -0.29]; this.out = 2.55; fists = [[0.12, 0.83 - rest, -0.31], [-0.05, 0.83 - rest, -0.34]]; }
    if (how === "board") {
      body.push(part(block(0.29, 0.52, 0.03, 0.3), "#8d6038", [0, 0.71 - rest, -0.2], [0.06, 0, 0], 1, 0.3), part(new THREE.TorusGeometry(0.15, 0.012, 7, 18, PI), "#a97a4b", [0, 0.94 - rest, -0.3], [0.5, 0, 0], 1, 0.3));
      bundle([0, 0.66 - rest, -0.255], [0.125, 0.2, 0.09], new THREE.Color("#a08258"), undefined); for (let i = 0; i < 5; i++) body.push(part(block(0.11 - Math.abs(i - 2) * 0.012, 0.011, 0.012), "#5c3b24", [0, 0.54 + i * 0.055 - rest, -0.338 + Math.abs(i - 2) * 0.008], [0, 0, i % 2 ? 0.3 : -0.3], 1, 0.5));
      this.home = [0, 0.92 - rest, -0.3]; this.out = PI;
    }
    if (how === "hip") { bundle([0.25, 0.61 - rest, 0.09], [0.1, 0.14, 0.1], swaddle, undefined); limb([0.24, 0.52 - rest, 0.15], [0.2, 0.42 - rest, 0.22]); limb([0.28, 0.52 - rest, 0.02], [0.32, 0.41 - rest, 0.02]); this.home = [0.27, 0.84 - rest, 0.1]; this.out = 0.7; fists = [[0.34, 0.68 - rest, 0.13], [0.2, 0.7 - rest, 0.19]]; }
    if (how === "arms") { bundle([-0.02, 0.62 - rest, 0.27], [0.2, 0.09, 0.1], wrap); this.home = [0.19, 0.67 - rest, 0.28]; this.out = 0.15; this.tip = -0.75; fists = [[0.09, 0.7 - rest, 0.3], [0.02, 0.7 - rest, 0.27]]; }
    if (how === "pram") {
      const coach = new THREE.Color("#2f3a4a"), brass = "#b48c3e";
      body.push(sheet(28, 7, (u, v, out) => { const az = u * PI * 2, k = (1 - v ** 2.4 * 0.62); out.set(Math.sin(az) * 0.19 * k, 0.56 - v * 0.24, 0.72 + Math.cos(az) * 0.31 * k); }, (_u, v) => lit(coach, 1.1 - v * 0.3), { gloss: 0.5, closed: true }), part(ring(0.05, 28), brass, [0, 0.56, 0.72], [PI / 2, 0, 0], [0.19, 0.31, 0.19], 0.95));
      body.push(part(new THREE.SphereGeometry(1, 18, 10, 0, PI, 0, PI / 2), coach, [0, 0.55, 0.78], [0, 0, 0], [0.195, 0.24, 0.26], 0.5), part(ball(16, 9), swaddle, [0, 0.54, 0.62], [0, 0, 0], [0.165, 0.05, 0.19], 0.14));
      for (const s of [-1, 1]) body.push(part(tube(1, 1, 7), brass, [s * 0.16, 0.6, 0.35], [-1.12, 0, 0], [0.011, 0.24, 0.011], 0.95)); body.push(part(tube(1, 1, 8), "#5c3b24", [0, 0.65, 0.25], [0, 0, PI / 2], [0.017, 0.36, 0.017], 0.4));
      for (const z of [0.55, 0.9]) for (const s of [-1, 1]) { const r = z < 0.7 ? 0.145 : 0.12, wheel = mesh([part(ring(0.09, 22), "#2a2622", [0, 0, 0], [0, PI / 2, 0], r, 0.4), part(tube(1, 1, 9), brass, [0, 0, 0], [0, 0, PI / 2], [0.022, 0.03, 0.022], 0.95), ...[0, 1, 2, 3].map((i) => part(tube(1, 1, 5), brass, [0, 0, 0], [(i * PI) / 4, 0, 0], [0.005, r * 1.9, 0.005], 0.95))]); wheel.position.set(s * 0.2, r + 0.008, z); wheel.userData.r = r; this.wheels.push(wheel); this.group.add(wheel); }
      this.home = [0, 0.63, 0.8]; this.out = PI; this.tip = 0; fists = [[0.12, 0.58, 0.7], [-0.12, 0.58, 0.7]];
    }
    this.group.add(mesh(body));
    const cheeks = blend(tone, "#c2604a", 0.35);
    this.head.add(mesh([part(ball(18, 13), tone, [0, 0, 0], [0, 0, 0], [R, R * 0.96, R], 0.27), part(new THREE.SphereGeometry(1, 16, 9, 0, 7, 0, 1.25), hair, [0, 0.006, -0.008], [-0.42, 0, 0], R * 1.06, 0.2), part(ball(6, 5), hair, [0, R * 1.07, 0.03], [0.4, 0, 0], [0.013, 0.03, 0.013], 0.2), part(ball(7, 6), lit(tone, 0.94), on(0, -0.08), [0, 0, 0], [0.015, 0.012, 0.013], 0.27), ...[-1, 1].flatMap((s) => [part(ball(9, 6), cheeks, on(s * 0.72, -0.3, -0.004), [0.3, s * 0.72, 0], [0.027, 0.02, 0.007], 0.2), part(ball(8, 6), lit(tone, 0.95), [s * R, -0.005, -0.01], [0, 0, 0], [0.014, 0.026, 0.02], 0.27)])]));
    const face = (parts: THREE.BufferGeometry[]) => { const m = mesh(parts); m.castShadow = false; this.head.add(m); return m; }, eyes = (g: (s: number) => THREE.BufferGeometry) => face([-1, 1].map(g)), at = (g: THREE.BufferGeometry, az: number, el: number, off: number, turn = 0) => part(g, INK, on(az, el, off), [-el, az, turn], 1, 0.3);
    this.open = eyes((s) => part(ball(9, 7), INK, on(s * 0.42, 0.02, -0.002), [0, s * 0.42, 0], [0.0145, 0.021, 0.008], 0.4));
    this.shut = eyes((s) => at(smile(0.018, false, 0.004), s * 0.42, 0.04, 0.001));
    // Squeezed shut: > <
    this.tight = face([-1, 1].flatMap((s) => [-1, 1].map((q) => at(new THREE.CapsuleGeometry(0.0045, 0.026, 3, 6).rotateZ(PI / 2), s * 0.4, 0.05 + q * 0.055, 0.002, q * -s * 0.5))));
    this.calm = face([at(smile(0.015, false, 0.0038), 0, -0.36, 0.002)]); this.pout = face([at(smile(0.019, true, 0.0048), 0, -0.45, 0.002)]);
    this.howl = face([part(ball(14, 10), "#5a1f22", on(0, -0.42, -0.012), [0.42, 0, 0], [0.042, 0.045, 0.022], 0.4), part(ball(9, 6), "#a8505a", on(0, -0.6, -0.004), [0.6, 0, 0], [0.026, 0.014, 0.014], 0.4)]);
    this.hood = face([part(ring(0.3, 18), swaddle, [0, -0.045, -0.012], [PI / 2 + 0.35, 0, 0], [R * 0.94, R * 0.94, R * 0.8], 0.14)]);
    this.group.add(this.head);
    fists.forEach((p) => { const arm = new THREE.Group(); arm.position.set(...p); arm.add(mesh([part(tube(0.8, 1, 8), swaddle, [0, 0.045, 0], [0, 0, 0], [0.028, 0.1, 0.028], 0.14), part(ball(10, 8), tone, [0, 0.11, 0], [0, 0, 0], 0.031, 0.27)])); this.arms.push(arm); this.group.add(arm); });
    tear ??= part(turned([[0, -1], [0.7, -0.7], [0.85, -0.25], [0.5, 0.45], [0.12, 1.15], [0, 1.4]], 10), "#7fc4e8", [0, 0, 0], [0, 0, 0], 0.036, 0.72);
    plain([tear]);
    for (let i = 0; i < DROPS; i++) { const d = new THREE.Mesh(tear, dressed()); d.visible = false; this.drops.push(d); this.group.add(d); }
    for (const [a, l] of [[-0.95, 0.05], [0, 0.065], [0.95, 0.05]]) this.shouts.add(new THREE.Mesh(part(new THREE.CapsuleGeometry(0.0075, l, 3, 6), INK, [Math.sin(a) * 0.2, Math.cos(a) * 0.2, 0.02], [0, 0, -a], 1, 0.2), dressed()));
    for (const s of [-1, 1]) this.frets.add(new THREE.Mesh(part(new THREE.TorusGeometry(0.02, 0.0055, 5, 9, PI), INK, [s * 0.15, 0.13, 0.03], [0, 0, s * -0.4], 1, 0.2), dressed()));
    for (const marks of [this.shouts, this.frets]) plain(marks.children.map((o) => (o as THREE.Mesh).geometry));
    this.group.add(this.shouts, this.frets);
    this.pose(0, 0);
  }
  /** Someone has made it laugh. */
  laugh(t: number) { this.laughed = t; }
  update(t: number, dt: number, speed: number) {
    const slow = 1 - Math.exp(-dt * 5), cross = this.mood === "crying" ? 1 : this.mood === "fussing" ? 0.45 : 0;
    this.awake += ((this.mood === "asleep" ? 0 : 1) - this.awake) * slow; this.upset += (cross - this.upset) * slow;
    for (const w of this.wheels) w.rotation.x += (speed * dt) / (w.userData.r * 1.26);
    this.pose(t, speed);
  }
  private pose(t: number, speed: number) {
    const crying = this.mood === "crying", fussing = this.mood === "fussing", glee = Math.max(0, 1 - (t - this.laughed) / 1.4) * (t >= this.laughed ? 1 : 0), q = t + this.seed, sob = crying ? Math.sin(t * 23) * 0.5 + Math.sin(t * 5.2) * 0.5 : 0;
    // Looks one way for a while, then another.
    const look = Math.sin(Math.floor(q * 0.45) * 12.9) * 0.55; this.turn += ((crying ? 0 : look * this.awake) - this.turn) * 0.06;
    const h = this.head, [x, y, z] = this.home, jog = Math.abs(Math.sin(t * 9)) * Math.min(1, speed / 6) * 0.018, hop = glee * Math.abs(Math.sin(t * 13)) * 0.035;
    h.position.set(x + sob * 0.006, y - (1 - this.awake) * (this.rolls || this.tip ? 0.01 : 0.055) + this.upset * 0.03 + jog + hop, z);
    h.rotation.order = "YXZ";
    h.rotation.set((1 - this.awake) * 0.32 - this.upset * 0.5 + (fussing ? 0.1 : 0) + sob * 0.05 + (this.rolls ? -0.45 : 0), this.out + (this.free ? 1 : 0.35) * this.turn + (fussing ? Math.sin(t * 4.6) * 0.42 : 0) - (this.rolls || this.tip || !this.free ? 0 : (1 - this.awake) * 0.9), this.tip + (1 - this.awake) * 0.34 + Math.sin(q * 1.4) * 0.03 + glee * Math.sin(t * 13) * 0.12);
    const blink = (q * 0.37) % 1 > 0.965, happy = glee > 0.05;
    this.open.visible = !happy && (this.mood === "watching" || fussing) && !blink; this.shut.visible = happy || this.mood === "asleep" || (blink && !crying); this.tight.visible = crying && !happy;
    this.calm.visible = !crying && !fussing && !happy; this.pout.visible = fussing && !happy; this.howl.visible = crying || happy; this.howl.scale.setScalar(happy ? 0.72 : 1 + sob * 0.12); this.hood.visible = this.awake < 0.5;
    this.arms.forEach((a, i) => { const s = i ? -1 : 1, up = happy ? 1 : crying ? 1 : fussing && i === 0 ? 0.7 : 0; a.visible = up > 0; a.scale.setScalar(Math.max(0.01, up)); a.rotation.set(Math.sin(t * (crying ? 15 : happy ? 17 : 6) + i * 2.2) * 0.55 * up, 0, -s * (0.45 + Math.sin(t * (crying ? 12 : 5) + i) * 0.35)); });
    this.group.scale.y = 1 + Math.sin(q * (this.mood === "asleep" ? 1.7 : 2.6)) * 0.006;
    // Tears leap out to either side of the face and fall, one after another.
    this.drops.forEach((d, i) => {
      d.visible = crying; if (!crying) return;
      const u = (t * 1.25 + i / DROPS + (i % 3) * 0.07) % 1, s = i % 2 ? 1 : -1, wide = 0.34 + ((i * 7) % 5) * 0.045, up = 0.92 + ((i * 3) % 4) * 0.12, dx = s * (0.075 + wide * u), dy = 0.02 + up * u - 1.95 * u * u, c = Math.cos(this.out), n = Math.sin(this.out);
      d.position.set(h.position.x + dx * c + 0.08 * n, h.position.y + dy, h.position.z - dx * n + 0.08 * c);
      d.rotation.set(0, this.out, -Math.atan2(s * wide, up - 3.9 * u)); d.scale.setScalar(Math.min(1, u * 9) * (1.05 - u * 0.45));
    });
    const beat = (t * 1.85) % 1; this.shouts.visible = crying; this.shouts.position.copy(h.position); this.shouts.rotation.y = this.out; this.shouts.scale.setScalar(0.86 + beat * 0.34);
    this.frets.visible = fussing; this.frets.position.copy(h.position); this.frets.position.y += Math.floor(t * 3.8) % 2 ? 0.018 : 0; this.frets.rotation.y = this.out;
  }
  dispose() { this.group.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g && g !== tear) g.dispose(); }); }
}
