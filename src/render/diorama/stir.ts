import * as THREE from "three";

/** Tiles on a side of the patch that answers to movement, and its texels. */
const SPAN = 30, RES = 256, MOST = 12;
export const stirUniforms = {
  /** Water: height and speed. */
  tRing: { value: null as THREE.Texture | null },
  /** Plants: how far each is pushed over, and how fast it is springing back. */
  tBend: { value: null as THREE.Texture | null },
  uStir: { value: new THREE.Vector3(0, 0, 1 / SPAN) },
};
export const stirGlsl = `uniform sampler2D tRing, tBend; uniform vec3 uStir;
  vec2 stirUv(vec2 g) { return (g - uStir.xy) * uStir.z + 0.5; }`;
const HEAD = `precision highp float; varying vec2 uv0; uniform sampler2D tWas; uniform vec2 uShift; uniform vec4 uAt[${MOST}]; uniform vec4 uGo[${MOST}]; uniform int uMany; uniform vec2 uMid;
  const float px = ${(1 / RES).toFixed(8)};
  vec4 was(vec2 o) { vec2 u = uv0 + uShift + o * px; return texture2D(tWas, u) * step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0); }
  float rim() { vec2 e = min(uv0, 1.0 - uv0); return smoothstep(0.0, 0.06, min(e.x, e.y)); }`;
/** The wave equation, with a push wherever something wades, swims or lands. A push sinks the middle and heaps the rim by as much, or the water would rise. */
const RING = `${HEAD} void main() { vec4 s = was(vec2(0.0)); float near = (was(vec2(1.0, 0.0)).r + was(vec2(-1.0, 0.0)).r + was(vec2(0.0, 1.0)).r + was(vec2(0.0, -1.0)).r) * 0.25;
    float v = (s.g + (near - s.r) * 0.62 - s.r * 0.012) * 0.978, h = (s.r + v) * 0.99; vec2 g = (uv0 - 0.5) * ${SPAN.toFixed(1)} + uMid;
    for (int i = 0; i < ${MOST}; i++) { if (i >= uMany) break; if (uGo[i].z < 0.5) continue; vec2 d = g - uAt[i].xy; float q = dot(d, d) / (uAt[i].z * uAt[i].z); v -= (1.0 - q) * exp(-q) * uAt[i].w; }
    gl_FragColor = vec4(clamp(h, -1.0, 1.0), clamp(v, -1.0, 1.0), 0.0, 1.0) * vec4(vec2(rim()), 1.0, 1.0); }`;
/** A damped spring under every blade, so grass whips back past upright and settles. */
const BEND = `${HEAD} void main() { vec4 s = was(vec2(0.0)); vec2 g = (uv0 - 0.5) * ${SPAN.toFixed(1)} + uMid, f = -s.xy * 0.075 - s.zw * 0.13;
    for (int i = 0; i < ${MOST}; i++) { if (i >= uMany) break; vec2 d = g - uAt[i].xy; float l = length(d), k = (1.0 - smoothstep(0.0, uAt[i].z * 2.1, l)); f += (d / (l + 0.06) * 0.2 + uGo[i].xy * 0.05) * k; }
    vec2 v = s.zw + f, p = s.xy + v; float l = length(p); if (l > 1.3) p *= 1.3 / l;
    gl_FragColor = vec4(p, v) * rim(); }`;
export type Mover = { x: number; z: number; vx: number; vz: number; size: number; wet: boolean; /** A splash, on top of what moving does. */ drop?: number };

/** A patch of world round the player that remembers being walked through. */
export class Stir {
  private scene = new THREE.Scene(); private eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private sheet = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)));
  private uniforms = { tWas: { value: null as THREE.Texture | null }, uShift: { value: new THREE.Vector2() }, uMid: { value: new THREE.Vector2() }, uMany: { value: 0 }, uAt: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, uGo: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) } };
  private maps = [RING, BEND].map((frag) => ({ now: this.target(), then: this.target(), mat: new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: "varying vec2 uv0; void main() { uv0 = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false }) }));
  private mid = new THREE.Vector2(NaN, 0); private owed = 0;
  private drops: Mover[] = [];
  constructor(private renderer: THREE.WebGLRenderer) { this.sheet.frustumCulled = false; this.scene.add(this.sheet); }
  private target() { return new THREE.WebGLRenderTarget(RES, RES, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); }
  /** Something fell in, or leapt out. */
  splash(x: number, z: number, force: number, size = 0.3) { if (this.drops.length < 6) this.drops.push({ x, z, vx: 0, vz: 0, size, wet: true, drop: force }); }
  update(x: number, z: number, movers: Mover[], dt: number) {
    const u = this.uniforms, texel = SPAN / RES, mx = Math.round(x / texel) * texel, mz = Math.round(z / texel) * texel, was = this.renderer.getRenderTarget();
    if (Number.isNaN(this.mid.x) || Math.hypot(mx - this.mid.x, mz - this.mid.y) > SPAN * 0.8) { for (const m of this.maps) for (const t of [m.now, m.then]) { this.renderer.setRenderTarget(t); this.renderer.setClearColor(0, 0); this.renderer.clear(true, false, false); } this.mid.set(mx, mz); }
    const list = [...this.drops.splice(0), ...movers].slice(0, MOST);
    u.uMany.value = list.length;
    list.forEach((m, i) => { const go = Math.min(6, Math.hypot(m.vx, m.vz)); u.uAt.value[i].set(m.x, m.z, m.size, m.drop ?? 0.002 + go * 0.0075); u.uGo.value[i].set(m.vx, m.vz, m.wet ? 1 : 0, 0); });
    this.owed = Math.min(3, this.owed + dt * 60);
    for (let first = true; this.owed >= 1; this.owed--, first = false) {
      u.uShift.value.set(first ? (mx - this.mid.x) / SPAN : 0, first ? (mz - this.mid.y) / SPAN : 0);
      if (first) this.mid.set(mx, mz);
      u.uMid.value.copy(this.mid);
      if (!first) for (const [i, m] of list.entries()) if (m.drop) u.uAt.value[i].w = 0;
      for (const m of this.maps) {
        u.tWas.value = m.now.texture;
        this.sheet.material = m.mat;
        this.renderer.setRenderTarget(m.then);
        this.renderer.render(this.scene, this.eye);
        [m.now, m.then] = [m.then, m.now];
      }
    }
    this.renderer.setRenderTarget(was);
    stirUniforms.tRing.value = this.maps[0].now.texture;
    stirUniforms.tBend.value = this.maps[1].now.texture;
    stirUniforms.uStir.value.set(this.mid.x, this.mid.y, 1 / SPAN);
  }
  dispose() { for (const m of this.maps) { m.now.dispose(); m.then.dispose(); m.mat.dispose(); } this.sheet.geometry.dispose(); stirUniforms.tRing.value = stirUniforms.tBend.value = null; }
}
