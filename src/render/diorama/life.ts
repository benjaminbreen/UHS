import * as THREE from "three";
import type { TopographySample } from "../../core/topography";
import type { Air } from "./air";
import { ball, clay, cone, join, part, tube } from "./clay";
import { depthInto, elevation, surfaceHeight, WATERLINE } from "./ground";
import type { Stir } from "./stir";
import { froth } from "./swatch";
import { waterUniforms } from "./water";

export type Setting = { look: THREE.Vector3; hero: THREE.Vector3; topo: TopographySample; season: string; dark: number; rain: number; snow: number; mist: number; sky: THREE.Color; indoors: boolean };
type Small = { x: number; y: number; z: number; tx: number; tz: number; yaw: number; t: number; seed: number; on: boolean; hide: number };
const small = (): Small => ({ x: 0, y: 0, z: 0, tx: 0, tz: 0, yaw: 0, t: 0, seed: Math.random() * 100, on: false, hide: 0 });
const wing = () => {
  const s = new THREE.Shape(); s.moveTo(0, 0.02); s.bezierCurveTo(0.05, 0.2, 0.22, 0.24, 0.24, 0.12); s.bezierCurveTo(0.24, 0.03, 0.12, 0, 0.1, -0.01); s.bezierCurveTo(0.2, -0.03, 0.19, -0.17, 0.1, -0.16); s.bezierCurveTo(0.05, -0.15, 0.01, -0.07, 0, -0.02);
  return new THREE.ShapeGeometry(s, 5).rotateX(-Math.PI / 2);
};
const FLIES: Record<string, string[]> = { "tropical-woodland": ["#1f7bff", "#39a0ff", "#ffb02e", "#ff5a3c"], savanna: ["#ffb93c", "#ffffff"], "dry-scrub": ["#fff2c0", "#ffab4a"], "boreal-woodland": ["#ffb347", "#cfd8ff"], tundra: ["#ffffff"], desert: [], default: ["#ffffff", "#ffe15a", "#ff9a3c", "#8fb7ff"] };
const FISH = 9, FLIES_MOST = 9, CRABS = 6, SPARKS = 34, DARTS = 4;

/** The small lives nobody simulates: they keep near the camera, mind their own business, and flee. */
export class Life {
  private group = new THREE.Group();
  private flies = Array.from({ length: FLIES_MOST }, small); private fish = Array.from({ length: FISH }, small); private crabs = Array.from({ length: CRABS }, small); private darts = Array.from({ length: DARTS }, small);
  private sparks = Array.from({ length: SPARKS }, small);
  private left: THREE.InstancedMesh; private right: THREE.InstancedMesh; private shoal: THREE.InstancedMesh; private leaper: THREE.Mesh; private nippers: THREE.InstancedMesh; private glow: THREE.InstancedMesh; private needles: THREE.InstancedMesh; private haze: THREE.Mesh[];
  private leap = { t: 9, x: 0, z: 0, yaw: 0, y: 0, down: true }; private wait = 4;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private p = new THREE.Vector3(); private s = new THREE.Vector3(1, 1, 1); private c = new THREE.Color();
  constructor(private world: THREE.Scene, private air: Air, private stir: Stir) {
    const lit = (g: THREE.BufferGeometry, n: number, m: THREE.Material) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.count = 0; this.group.add(q); return q; }, papery = clay({ rough: 0.5, double: true, snow: false });
    this.left = lit(wing(), FLIES_MOST, papery); this.right = lit(wing().scale(-1, 1, 1), FLIES_MOST, papery);
    this.left.castShadow = this.right.castShadow = true;
    const body = new THREE.Shape(); body.moveTo(0, 0.34); body.bezierCurveTo(0.12, 0.2, 0.1, -0.05, 0.02, -0.2); body.lineTo(0.1, -0.36); body.lineTo(0, -0.3); body.lineTo(-0.1, -0.36); body.lineTo(-0.02, -0.2); body.bezierCurveTo(-0.1, -0.05, -0.12, 0.2, 0, 0.34);
    this.shoal = lit(new THREE.ShapeGeometry(body, 6).rotateX(-Math.PI / 2).rotateY(Math.PI), FISH, new THREE.MeshBasicMaterial({ color: "#06263c", transparent: true, opacity: 0.34, depthWrite: false }));
    this.shoal.renderOrder = 2;
    this.leaper = new THREE.Mesh(join([part(ball(12, 9), "#7fa8b8", [0, 0, 0], [0, 0, 0], [0.075, 0.1, 0.26], 0.9, "#e9f6fa"), part(cone(4), "#8fb4c0", [0, 0, -0.32], [Math.PI / 2, 0, 0], [0.025, 0.17, 0.13], 0.8), part(ball(6, 5), "#152028", [0.06, 0.03, 0.16], [0, 0, 0], 0.017, 0.9)]), clay({ vertex: true, gloss: true, snow: false }));
    this.leaper.visible = false; this.leaper.castShadow = true;
    const crab = [part(ball(12, 8), "#c8371f", [0, 0.1, 0], [0, 0, 0], [0.15, 0.075, 0.11], 0.7, "#ff7a4a")];
    for (const s of [-1, 1]) { crab.push(part(ball(8, 6), "#d9432a", [s * 0.17, 0.12, 0.1], [0, s * 0.5, 0], [0.055, 0.04, 0.07], 0.7, "#ff8a5a"), part(ball(6, 5), "#1a1412", [s * 0.045, 0.2, 0.08], [0, 0, 0], 0.02, 0.9), part(tube(1, 1, 5), "#c8371f", [s * 0.045, 0.17, 0.08], [0, 0, 0], [0.01, 0.06, 0.01], 0.5)); for (let i = 0; i < 3; i++) crab.push(part(tube(0.5, 1, 5), "#b8301c", [s * 0.19, 0.055, -0.07 + i * 0.05], [0, 0, s * 0.85], [0.013, 0.17, 0.013], 0.5)); }
    this.nippers = lit(join(crab), CRABS, clay({ vertex: true, gloss: true, snow: false })); this.nippers.castShadow = true;
    this.glow = lit(ball(6, 5), SPARKS, new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }));
    this.needles = lit(join([part(tube(0.7, 1, 6), "#1f8fae", [0, 0, -0.08], [Math.PI / 2, 0, 0], [0.014, 0.34, 0.014], 0.9, "#7ff0ff"), part(ball(7, 5), "#1f8fae", [0, 0, 0.1], [0, 0, 0], [0.03, 0.03, 0.04], 0.9), ...[-1, 1].flatMap((s) => [0.02, -0.04].map((z) => part(ball(8, 4), "#dff6ff", [s * 0.13, 0.012, z], [0, s * 0.12, 0], [0.13, 0.004, 0.024], 0.9)))]), DARTS, clay({ vertex: true, gloss: true, snow: false }));
    waterUniforms.tFroth.value ??= froth();
    this.haze = [0, 1].map((i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(64, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { tFroth: waterUniforms.tFroth, uTime: { value: 0 }, uThick: { value: 0 }, uTint: { value: new THREE.Color() }, uLayer: { value: i } },
        vertexShader: "varying vec3 vAt; varying vec2 vUv2; void main() { vUv2 = uv; vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
        fragmentShader: "uniform sampler2D tFroth; uniform float uTime, uThick, uLayer; uniform vec3 uTint; varying vec3 vAt; varying vec2 vUv2; void main() { vec2 g = vAt.xz; float a = texture2D(tFroth, g * 0.021 + uTime * vec2(0.0035, 0.0014) * (1.0 + uLayer) + uLayer * 0.4).b, b = texture2D(tFroth, g * 0.052 - uTime * vec2(0.002, 0.003)).b, e = (1.0 - smoothstep(0.3, 0.5, length(vUv2 - 0.5))); gl_FragColor = vec4(uTint, smoothstep(0.32, 0.85, a * 0.68 + b * 0.42) * uThick * e); }" }));
      m.renderOrder = 5 + i; m.visible = false; this.group.add(m); return m;
    });
    this.group.add(this.leaper);
    world.add(this.group);
  }
  /** Somewhere near the camera that suits, or nowhere this time. */
  private settle(o: Small, look: THREE.Vector3, reach: number, fits: (x: number, z: number) => boolean) {
    for (let i = 0; i < 5; i++) { const x = look.x + (Math.random() - 0.5) * reach * 2, z = look.z + (Math.random() - 0.5) * reach * 1.5; if (fits(x, z)) { Object.assign(o, { x, z, tx: x, tz: z, on: true, t: Math.random() * 3, hide: 0 }); return; } }
    o.on = false;
  }
  private far = (o: Small, look: THREE.Vector3, d: number) => Math.hypot(o.x - look.x, o.z - look.z) > d;
  update(dt: number, t: number, s: Setting) {
    this.group.visible = !s.indoors;
    if (s.indoors) return;
    const { look, hero, topo } = s, here = topo(Math.floor(hero.x), Math.floor(hero.z)), eco = here?.habitat?.ecology ?? "", warm = s.snow < 0.12 && !/tundra/.test(eco) && (s.season !== "winter" || /tropical/.test(eco)), calm = s.rain < 0.05, turn = (o: Small, to: number, k: number) => { o.yaw += Math.atan2(Math.sin(to - o.yaw), Math.cos(to - o.yaw)) * (1 - Math.exp(-dt * k)); }, put = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, k: number) => mesh.setMatrixAt(i, this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz, "YXZ")), this.s.setScalar(k)));
    // Butterflies: day, dry and over something green.
    const hues = FLIES[eco] ?? FLIES.default, out = calm && warm && s.dark < 0.35 ? Math.min(FLIES_MOST, hues.length * 2 + 1) : 0;
    let n = 0;
    for (const [i, o] of this.flies.entries()) {
      if (i >= out || !hues.length) { o.on = false; continue; }
      if (!o.on || this.far(o, look, 15)) { if (Math.random() < dt * 2) this.settle(o, look, 12, (x, z) => /grass|damp|dry/.test(topo(Math.floor(x), Math.floor(z))?.surface ?? "")); if (!o.on) continue; o.y = 0.9; }
      const near = Math.hypot(o.x - hero.x, o.z - hero.z);
      if (near < 1.4) { o.tx = o.x + ((o.x - hero.x) / (near + 0.1)) * 3; o.tz = o.z + ((o.z - hero.z) / (near + 0.1)) * 3; o.t = 1.5; }
      if ((o.t -= dt) < 0) { o.t = 0.6 + Math.random() * 1.6; o.tx = o.x + (Math.random() - 0.5) * 4; o.tz = o.z + (Math.random() - 0.5) * 4; }
      const dx = o.tx - o.x, dz = o.tz - o.z, d = Math.hypot(dx, dz), go = Math.min(1.5, d) * dt * (near < 2 ? 2 : 1);
      if (d > 0.05) { o.x += (dx / d) * go; o.z += (dz / d) * go; turn(o, Math.atan2(dx, dz), 5); }
      const beat = Math.sin(t * 17 + o.seed) * 0.85 + 0.35, high = surfaceHeight(topo, o.x, o.z) + 0.75 + Math.sin(t * 2.3 + o.seed) * 0.22 + Math.sin(t * 17 + o.seed) * 0.03;
      o.y += (high - o.y) * (1 - Math.exp(-dt * 4));
      put(this.right, n, o.x, o.y, o.z, 0.2, o.yaw + Math.PI, beat, 0.82); put(this.left, n, o.x, o.y, o.z, 0.2, o.yaw + Math.PI, -beat, 0.82);
      this.c.set(hues[Math.floor(o.seed) % hues.length]); this.right.setColorAt(n, this.c); this.left.setColorAt(n++, this.c);
    }
    for (const w of [this.left, this.right]) { w.count = n; w.instanceMatrix.needsUpdate = true; if (w.instanceColor) w.instanceColor.needsUpdate = true; }
    // Fish are shapes in the water until one jumps.
    n = 0;
    const swims = (x: number, z: number) => { const c = topo(Math.floor(x), Math.floor(z)); return c?.surface === "water" && !c.waterVisual?.ice && !c.bridge && depthInto(topo, x, z) > 0.7; };
    for (const o of this.fish) {
      if (!o.on || this.far(o, look, 16)) { if (Math.random() < dt * 3) this.settle(o, look, 13, swims); if (!o.on) continue; o.yaw = Math.random() * 6.3; }
      const near = Math.hypot(o.x - hero.x, o.z - hero.z), scared = near < 1.9;
      if (scared) { o.yaw = Math.atan2(o.x - hero.x, o.z - hero.z) + Math.sin(o.seed) * 0.5; o.hide = 1; }
      o.hide = Math.max(0, o.hide - dt * 0.9);
      if ((o.t -= dt) < 0) { o.t = 1 + Math.random() * 3; o.tx = o.yaw + (Math.random() - 0.5) * 1.8; }
      if (!scared) turn(o, o.tx, 1.2);
      const v = 0.35 + o.hide * 3.4 + 0.2 * Math.sin(t * 1.3 + o.seed), x = o.x + Math.sin(o.yaw) * v * dt, z = o.z + Math.cos(o.yaw) * v * dt;
      if (swims(x + Math.sin(o.yaw) * 0.4, z + Math.cos(o.yaw) * 0.4)) { o.x = x; o.z = z; } else { o.tx = o.yaw += 1.6 * dt * 4; }
      put(this.shoal, n++, o.x, elevation(topo, o.x, o.z) - WATERLINE + 0.004, o.z, 0, o.yaw + Math.sin(t * (6 + o.hide * 14) + o.seed) * 0.16, 0, 0.75 + (o.seed % 1) * 0.55);
    }
    this.shoal.count = n; this.shoal.instanceMatrix.needsUpdate = true;
    this.leapt(dt, n);
    // Crabs on a sea beach, sideways as ever, and under the sand when you come close.
    n = 0;
    const beach = (x: number, z: number) => { const c = topo(Math.floor(x), Math.floor(z)), d = depthInto(topo, x, z); return c?.surface === "sand" && c.waterVisual?.kind === "sea" && !/tundra|boreal/.test(c.habitat?.ecology ?? "") && d < -0.35 && d > -4; };
    for (const o of this.crabs) {
      if (!o.on || this.far(o, look, 15)) { if (Math.random() < dt) this.settle(o, look, 12, beach); if (!o.on) continue; o.yaw = Math.random() * 6.3; }
      const near = Math.hypot(o.x - hero.x, o.z - hero.z);
      o.hide += ((near < 1.5 ? 1 : near > 3.2 ? 0 : o.hide > 0.5 ? 1 : 0) - o.hide) * (1 - Math.exp(-dt * 7));
      if (near < 3 && near > 1.5) { o.tx = o.x + ((o.x - hero.x) / near) * 2; o.tz = o.z + ((o.z - hero.z) / near) * 2; o.t = 0.6; }
      if ((o.t -= dt) < 0) { o.t = 0.8 + Math.random() * 3; const a = Math.random() * 6.3, r = Math.random() * 1.6; o.tx = o.x + Math.cos(a) * r; o.tz = o.z + Math.sin(a) * r; }
      const dx = o.tx - o.x, dz = o.tz - o.z, d = Math.hypot(dx, dz), go = Math.min(d, (near < 3 ? 2.6 : 0.9) * dt) * (1 - o.hide), x = o.x + (dx / (d + 1e-4)) * go, z = o.z + (dz / (d + 1e-4)) * go;
      if (beach(x, z)) { o.x = x; o.z = z; if (d > 0.1) turn(o, Math.atan2(dx, dz) + Math.PI / 2, 9); } else o.t = 0;
      put(this.nippers, n++, o.x, surfaceHeight(topo, o.x, o.z) - o.hide * 0.24 + (go > 0.002 ? Math.abs(Math.sin(t * 26 + o.seed)) * 0.018 : 0), o.z, 0, o.yaw, go > 0.002 ? Math.sin(t * 26 + o.seed) * 0.1 : 0, 0.85 + (o.seed % 1) * 0.35);
    }
    this.nippers.count = n; this.nippers.instanceMatrix.needsUpdate = true;
    // Fireflies on warm nights; each fades up and down on its own.
    n = 0;
    const lamps = s.dark > 0.55 && calm && (/tropical/.test(eco) || (/temperate|wetland|grassland/.test(eco) && /summer|spring/.test(s.season)));
    if (lamps) for (const o of this.sparks) {
      if (!o.on || this.far(o, look, 15)) { this.settle(o, look, 13, (x, z) => /grass|damp|water/.test(topo(Math.floor(x), Math.floor(z))?.surface ?? "")); if (!o.on) continue; o.y = 0.3 + Math.random() * 1.3; }
      const lit = Math.max(0, Math.sin(t * (0.7 + (o.seed % 1) * 0.6) + o.seed)) ** 3;
      put(this.glow, n, o.x + Math.sin(t * 0.5 + o.seed) * 0.7, surfaceHeight(topo, o.x, o.z) + o.y + Math.sin(t * 0.8 + o.seed * 2) * 0.25, o.z + Math.cos(t * 0.43 + o.seed) * 0.7, 0, 0, 0, 0.02 + lit * 0.022);
      this.glow.setColorAt(n++, this.c.setRGB(1.9, 2.6, 0.5).multiplyScalar(lit * 2.4 + 0.02));
    }
    this.glow.count = n; this.glow.instanceMatrix.needsUpdate = true; if (this.glow.instanceColor) this.glow.instanceColor.needsUpdate = true;
    // Dragonflies hold still over fresh water, then are somewhere else.
    n = 0;
    if (calm && warm && s.dark < 0.4) for (const o of this.darts) {
      if (!o.on || this.far(o, look, 15)) { if (Math.random() < dt) this.settle(o, look, 12, (x, z) => swims(x, z) && topo(Math.floor(x), Math.floor(z))?.waterVisual?.kind !== "sea"); if (!o.on) continue; }
      if ((o.t -= dt) < 0) { o.t = 0.7 + Math.random() * 2.2; o.tx = o.x + (Math.random() - 0.5) * 5; o.tz = o.z + (Math.random() - 0.5) * 5; turn(o, Math.atan2(o.tx - o.x, o.tz - o.z), 99); }
      const k = 1 - Math.exp(-dt * 6); o.x += (o.tx - o.x) * k; o.z += (o.tz - o.z) * k;
      put(this.needles, n++, o.x, elevation(topo, o.x, o.z) + 0.5 + Math.sin(t * 5 + o.seed) * 0.04, o.z, 0, o.yaw, Math.sin(t * 60 + o.seed) * 0.12, 1.25);
    }
    this.needles.count = n; this.needles.instanceMatrix.needsUpdate = true;
    const thick = s.mist + (/tropical-woodland|wetland/.test(eco) ? 0.16 : /boreal|temperate-woodland/.test(eco) ? 0.05 : 0) * (0.35 + 0.65 * Math.max(s.dark, s.rain));
    for (const [i, h] of this.haze.entries()) { const m = h.material as THREE.ShaderMaterial; h.visible = thick > 0.02; h.position.set(look.x, look.y + 0.9 + i * 1.1, look.z - 4); m.uniforms.uTime.value = t; m.uniforms.uThick.value = Math.min(0.62, thick) * (i ? 0.7 : 1); (m.uniforms.uTint.value as THREE.Color).copy(s.sky).lerp(this.c.set("#ffffff"), 0.35).multiplyScalar(0.8 - s.dark * 0.62); }
  }
  private leapt(dt: number, fish: number) {
    const l = this.leap;
    if (l.t > 1) {
      this.leaper.visible = false;
      if (!l.down) { l.down = true; this.stir.splash(l.x + Math.sin(l.yaw) * 1.1, l.z + Math.cos(l.yaw) * 1.1, 0.16, 0.24); this.air.splash(l.x + Math.sin(l.yaw) * 1.1, l.y, l.z + Math.cos(l.yaw) * 1.1, 0.7); }
      if ((this.wait -= dt) > 0 || !fish) return;
      const o = this.fish.find((f) => f.on && f.hide < 0.1); this.wait = 5 + Math.random() * 10;
      if (o) { Object.assign(l, { t: 0, x: o.x, z: o.z, yaw: o.yaw, y: this.shoal.position.y, down: false }); this.shoal.getMatrixAt(0, this.m); l.y = this.m.elements[13]; this.stir.splash(o.x, o.z, 0.12, 0.2); this.air.splash(o.x, l.y, o.z, 0.45); }
      return;
    }
    l.t += dt * 1.55;
    const u = Math.min(1, l.t);
    this.leaper.visible = true;
    this.leaper.position.set(l.x + Math.sin(l.yaw) * 1.1 * u, l.y + Math.sin(Math.PI * u) * 0.85 - 0.08, l.z + Math.cos(l.yaw) * 1.1 * u);
    this.leaper.rotation.set(-1.15 * Math.cos(Math.PI * u), l.yaw, Math.sin(l.t * 40) * 0.12, "YXZ");
  }
  clear() { for (const o of [...this.flies, ...this.fish, ...this.crabs, ...this.sparks, ...this.darts]) o.on = false; }
  dispose() {
    this.world.remove(this.group);
    for (const m of this.group.children) if (m instanceof THREE.Mesh) {
      if (m instanceof THREE.InstancedMesh) m.dispose();
      if (m !== this.glow) m.geometry.dispose();
      if (m !== this.right) (m.material as THREE.Material).dispose();
    }
  }
}
