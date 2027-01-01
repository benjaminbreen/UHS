import * as THREE from "three";

const VERT = "varying vec2 uv0; void main() { uv0 = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const DEPTH = `uniform sampler2D tDepth; uniform vec2 uRange;
  float dist(vec2 p) { float d = texture2D(tDepth, p).r * 2.0 - 1.0; return 2.0 * uRange.x * uRange.y / (uRange.y + uRange.x - d * (uRange.y - uRange.x)); }`;

const AO = `${DEPTH} varying vec2 uv0; uniform vec2 uTan; uniform vec2 uPixel;
  vec3 pos(vec2 p) { float z = dist(p); return vec3((p * 2.0 - 1.0) * uTan * z, -z); }
  void main() {
    // Half-size pixels sit between two depth texels; without settling on one, flat ground comes out in bands.
    // The nearest of the four, or a thin joint between tiles is caught by some and missed by others.
    vec2 at = (floor(uv0 / uPixel - 0.49) + 0.5) * uPixel, best = at;
    float z = texture2D(tDepth, at).r;
    for (int i = 1; i < 4; i++) {
      vec2 q = at + vec2(float(i - 2 * (i / 2)), float(i / 2)) * uPixel;
      float d = texture2D(tDepth, q).r;
      if (d < z) { best = q; z = d; }
    }
    if (z > 0.9999) { gl_FragColor = vec4(1.0, uRange.y, 0.0, 1.0); return; }
    at = best;
    vec3 p = pos(at);
    vec3 dx1 = pos(at + vec2(uPixel.x, 0.0)) - p, dx2 = p - pos(at - vec2(uPixel.x, 0.0));
    vec3 dy1 = pos(at + vec2(0.0, uPixel.y)) - p, dy2 = p - pos(at - vec2(0.0, uPixel.y));
    vec3 n = normalize(cross(abs(dx1.z) < abs(dx2.z) ? dx1 : dx2, abs(dy1.z) < abs(dy2.z) ? dy1 : dy2));
    float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853, sum = 0.0;
    for (int i = 0; i < 12; i++) {
      float f = (float(i) + 0.5) / 12.0, a = float(i) * 2.3999632 + spin, r = 1.25 * f * f + 0.06;
      vec2 o = vec2(cos(a), sin(a)) * r / (uTan * -p.z) * 0.5;
      vec3 v = pos((floor((at + o) / uPixel) + 0.5) * uPixel) - p; float l = length(v);
      sum += max(0.0, dot(n, v) / (l + 1e-4) - 0.08) * (1.0 - smoothstep(0.15, 2.1, l));
    }
    gl_FragColor = vec4(pow(clamp(1.0 - sum / 12.0 * 1.7, 0.0, 1.0), 1.25), -p.z, 0.0, 1.0);
  }`;
const AO_BLUR = `uniform sampler2D tMap; uniform vec2 uStep; varying vec2 uv0;
  void main() { vec2 c = texture2D(tMap, uv0).rg; float s = c.r, w = 1.0;
    for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 t = texture2D(tMap, uv0 + uStep * float(i)).rg; float k = exp(-float(i * i) * 0.12) * step(abs(t.g - c.g), 0.35); s += t.r * k; w += k; }
    gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }`;
/** Colour with the shade laid in, and the circle of confusion in alpha. */
const PREP = `${DEPTH} uniform sampler2D tMap, tShade; uniform float uFocus, uSoft, uShade, uInterior; uniform vec3 uShadeTint; varying vec2 uv0;
  void main() { vec3 c = texture2D(tMap, uv0).rgb; float z = dist(uv0), ao = mix(1.0, texture2D(tShade, uv0).r, uShade);
    // Light bounced about in a corner takes the colour of its walls, so shade deepens a colour and does not grey it.
    float peak = max(c.r, max(c.g, c.b)); vec3 own = c / max(peak, 1e-4); c *= mix(uShadeTint * (0.35 + 0.65 * own), vec3(1.0), pow(vec3(ao), 1.5 - own * 0.7));
    if (uInterior > 0.0 && z > 0.999 * uRange.y) {
      vec2 a = (uv0 - vec2(0.5, 0.64)) * vec2(1.12, 0.75);
      c *= 0.24 + 3.7 * exp(-dot(a, a) * 5.3);
    }
    float d = (z - uFocus) / uFocus, coc = (d < 0.0 ? smoothstep(0.1, 0.46, -d) * 0.8 : smoothstep(0.1, 0.5, d)) * uSoft;
    gl_FragColor = vec4(min(c, vec3(12.0)), coc); }`;
const BOKEH = `uniform sampler2D tMap; uniform vec2 uPixel; uniform float uRadius; varying vec2 uv0;
  void main() { vec4 c = texture2D(tMap, uv0); vec3 sum = c.rgb; float w = 1.0, far = c.a;
    // Skip the disk over the sharp plane, except near a defocused silhouette.
    if (c.a <= 0.04) {
      vec2 d = uRadius * uPixel * 0.55;
      float edge = max(max(texture2D(tMap, uv0 + d).a, texture2D(tMap, uv0 - d).a),
                       max(texture2D(tMap, uv0 + vec2(d.x, -d.y)).a, texture2D(tMap, uv0 + vec2(-d.x, d.y)).a));
      if (edge <= 0.04) { gl_FragColor = c; return; }
    }
    for (int i = 1; i < 34; i++) { float r = sqrt(float(i) / 34.0), a = float(i) * 2.3999632; vec4 s = texture2D(tMap, uv0 + vec2(cos(a), sin(a)) * r * uRadius * uPixel);
      float k = smoothstep(r - 0.22, r + 0.1, s.a); k *= 1.0 + dot(s.rgb, vec3(0.33)) * 0.35; sum += s.rgb * k; w += k; far = max(far, s.a * step(r, s.a) * 0.75); }
    gl_FragColor = vec4(sum / w, max(c.a, far)); }`;
const BRIGHT = `uniform sampler2D tMap; uniform float uFrom; varying vec2 uv0; void main() { vec3 c = texture2D(tMap, uv0).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(uFrom, uFrom * 2.4, l), 1.0); }`;
const GAUSS = `uniform sampler2D tMap; uniform vec2 uStep; varying vec2 uv0; void main() { vec3 s = vec3(0.0); float w = 0.0; for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) * 0.085); s += texture2D(tMap, uv0 + uStep * float(i)).rgb * k; w += k; } gl_FragColor = vec4(s / w, 1.0); }`;
const FINISH = `uniform sampler2D tMap, tSoft, tGlow; uniform float uSide, uLeak, uNight, uExposure, uVibrance, uVignette, uWipe, uFlash; uniform vec2 uCentre; uniform float uAspect; uniform vec3 uCool, uWarm; varying vec2 uv0;
  // Khronos neutral: holds a paint's own hue until it is truly bright.
  vec3 neutral(vec3 c) { float x = min(c.r, min(c.g, c.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < 0.76) return c; float d = 0.24, q = 1.0 - d * d / (p + d - 0.76); c *= q / p; float g = 1.0 - 1.0 / (0.15 * (p - q) + 1.0); return mix(c, vec3(q), g); }
  void main() { vec4 sharp = texture2D(tMap, uv0); vec4 soft = texture2D(tSoft, uv0);
    vec3 c = mix(sharp.rgb, soft.rgb, smoothstep(0.04, 0.4, soft.a));
    c += texture2D(tGlow, uv0).rgb * (0.55 + uNight * 0.5); c = neutral(c * uExposure);
    float l = dot(c, vec3(0.3, 0.59, 0.11)), s = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
    c = mix(vec3(l), c, 1.0 + uVibrance * (1.0 - s * 0.7));
    // Keep the amber within a lantern's pool as moonlit surfaces go blue.
    float moon = uNight * (1.0 - smoothstep(0.11, 0.52, l)) * (1.0 - smoothstep(0.06, 0.32, c.r - c.b));
    c = mix(c, l * vec3(0.32, 0.72, 1.49), moon * 0.62);
    c *= mix(uCool, uWarm, smoothstep(0.08, 0.7, l));
    c = pow(max(c, 0.0), vec3(1.02 / 2.2)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.45);
    // Daylight falling in over the far corner, where the sun is kept.
    c += uWarm * vec3(0.085, 0.052, 0.018) * pow(max(0.0, uv0.y - abs(uv0.x - step(0.0, uSide)) * 0.7), 2.6) * (1.0 - uNight) * uLeak;
    vec2 v = uv0 - 0.5; c *= 1.0 - uVignette * dot(v, v) * 1.8;
    // The scene opens and closes like an eye on whoever it follows.
    if (uWipe < 1.0) {
      vec2 scale = vec2(uAspect, 1.0);
      float farthest = length(max(uCentre, 1.0 - uCentre) * scale);
      float r = uWipe * (farthest + 0.006);
      c *= 1.0 - smoothstep(r - 0.006, r, length((uv0 - uCentre) * scale));
    }
    c += uFlash; c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
    gl_FragColor = vec4(c, 1.0); }`;

/** Everything between the model and the eye. */
export class Lens {
  camera = new THREE.PerspectiveCamera(26, 1, 1, 160);
  exposure = 1;
  blur = 1;
  vibrance = 0.15;
  /** How bright, once exposed, a thing must be to glow. */
  bloomFrom = 0.78;
  interior = false;
  /** Which way the sun stands, and how much of it spills into the picture. */
  side = -1;
  leak = 1;
  /** Moonlight: how far colour drains to blue. */
  night = 0;
  /** 1 open, 0 shut. */
  wipe = 1;
  flash = 0;
  centre = new THREE.Vector2(0.5, 0.5);
  cool = new THREE.Color(0.95, 0.98, 1.08);
  warm = new THREE.Color(1.05, 1.01, 0.95);
  private scene = new THREE.Scene();
  private tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)));
  private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private main: THREE.WebGLRenderTarget;
  private rt: Record<"shadeA" | "shadeB" | "prep" | "soft" | "glowA" | "glowB", THREE.WebGLRenderTarget>;
  private mats: Record<string, THREE.ShaderMaterial>;
  constructor(private renderer: THREE.WebGLRenderer) {
    this.tri.frustumCulled = false;
    this.scene.add(this.tri);
    const target = (format: THREE.PixelFormat = THREE.RGBAFormat) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format, depthBuffer: false });
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });
    this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.rt = { shadeA: target(THREE.RGFormat), shadeB: target(THREE.RGFormat), prep: target(), soft: target(), glowA: target(), glowB: target() };
    const mat = (fragmentShader: string, names: string[]) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, uniforms: Object.fromEntries(names.map((n) => [n, { value: null }])) });
    this.mats = {
      ao: mat(AO, ["tDepth", "uRange", "uTan", "uPixel"]), aoBlur: mat(AO_BLUR, ["tMap", "uStep"]), prep: mat(PREP, ["tMap", "tShade", "tDepth", "uRange", "uFocus", "uSoft", "uShade", "uInterior", "uShadeTint"]),
      bokeh: mat(BOKEH, ["tMap", "uPixel", "uRadius"]), bright: mat(BRIGHT, ["tMap", "uFrom"]), gauss: mat(GAUSS, ["tMap", "uStep"]),
      finish: mat(FINISH, ["tMap", "tSoft", "tGlow", "uSide", "uLeak", "uNight", "uExposure", "uVibrance", "uVignette", "uWipe", "uFlash", "uCentre", "uAspect", "uCool", "uWarm"]),
    };
  }
  /** How many samples smooth each edge: the dearest thing in the picture. */
  smooth(samples: number) {
    if (this.main.samples === samples) return;
    this.main.samples = samples;
    this.main.dispose();
  }
  resize(w: number, h: number) {
    const half = [Math.ceil(w / 2), Math.ceil(h / 2)] as const, small = [Math.ceil(w / 6), Math.ceil(h / 6)] as const;
    this.main.setSize(w, h);
    this.rt.prep.setSize(w, h);
    for (const k of ["shadeA", "shadeB", "soft"] as const) this.rt[k].setSize(...half);
    for (const k of ["glowA", "glowB"] as const) this.rt[k].setSize(...small);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  /** Builds the shaders `of` will need in `scene`, off this thread where the browser can. */
  ready(of: THREE.Object3D, scene: THREE.Scene) {
    // The same target it will be drawn to: the colour space is part of the shader.
    this.renderer.setRenderTarget(this.main);
    return this.renderer.compileAsync(of, this.camera, scene);
  }
  private pass(name: string, to: THREE.WebGLRenderTarget | null, values: Record<string, unknown>) {
    const m = this.mats[name];
    for (const [k, v] of Object.entries(values)) m.uniforms[k].value = v;
    this.tri.material = m;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.scene, this.flat);
  }
  render(scene: THREE.Scene, focus: number, shade: number) {
    const { main, rt, camera } = this, w = main.width, h = main.height;
    this.renderer.setRenderTarget(main);
    this.renderer.render(scene, camera);
    const uRange = new THREE.Vector2(camera.near, camera.far), t = Math.tan((camera.fov * Math.PI) / 360), hw = rt.shadeA.width, hh = rt.shadeA.height;
    this.pass("ao", rt.shadeA, { tDepth: main.depthTexture, uRange, uTan: new THREE.Vector2(t * camera.aspect, t), uPixel: new THREE.Vector2(1 / w, 1 / h) });
    this.pass("aoBlur", rt.shadeB, { tMap: rt.shadeA.texture, uStep: new THREE.Vector2(1 / hw, 0) });
    this.pass("aoBlur", rt.shadeA, { tMap: rt.shadeB.texture, uStep: new THREE.Vector2(0, 1 / hh) });
    this.pass("prep", rt.prep, { tMap: main.texture, tShade: rt.shadeA.texture, tDepth: main.depthTexture, uRange, uFocus: focus, uSoft: this.blur, uShade: shade, uInterior: +this.interior, uShadeTint: new THREE.Color(0.3, 0.19, 0.27) });
    if (this.blur > 0) this.pass("bokeh", rt.soft, { tMap: rt.prep.texture, uPixel: new THREE.Vector2(1 / w, 1 / h), uRadius: h * 0.0105 });
    const tSoft = this.blur > 0 ? rt.soft.texture : rt.prep.texture;
    this.pass("bright", rt.glowB, { tMap: tSoft, uFrom: this.bloomFrom / this.exposure });
    const gw = rt.glowA.width, gh = rt.glowA.height;
    this.pass("gauss", rt.glowA, { tMap: rt.glowB.texture, uStep: new THREE.Vector2(1.3 / gw, 0) });
    this.pass("gauss", rt.glowB, { tMap: rt.glowA.texture, uStep: new THREE.Vector2(0, 1.3 / gh) });
    this.pass("finish", null, { tMap: rt.prep.texture, tSoft, tGlow: rt.glowB.texture, uSide: this.side, uLeak: this.leak, uNight: this.night, uExposure: this.exposure, uVibrance: this.vibrance, uVignette: 0.44, uWipe: this.wipe, uFlash: this.flash, uCentre: this.centre, uAspect: camera.aspect, uCool: this.cool, uWarm: this.warm });
  }
  dispose() {
    this.tri.geometry.dispose();
    this.main.depthTexture?.dispose();
    this.main.dispose();
    Object.values(this.rt).forEach((r) => r.dispose());
    Object.values(this.mats).forEach((m) => m.dispose());
  }
}

/** Critically damped: arrives without overshoot whatever the frame rate. */
class Spring {
  v = 0;
  constructor(public x: number) {}
  to(goal: number, seconds: number, dt: number) {
    const w = 2 / Math.max(1e-4, seconds), k = w * dt, e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k), d = this.x - goal, t = (this.v + w * d) * dt;
    this.v = (this.v - w * t) * e;
    this.x = goal + (d + t) * e;
    return this.x;
  }
  jump(x: number) { this.x = x; this.v = 0; }
}
export type Shot = {
  x: number; y: number; z: number;
  /** Model units from top to bottom of the picture at the subject. */
  tall: number;
  /** Degrees down from level. */
  pitch: number;
  /** Which side of the subject the camera stands, in radians: 0 south of it, a quarter turn east. */
  yaw: number;
  /** How far the camera has been dragged from its subject. */
  pan?: THREE.Vector2;
  /** The camera's own ground never goes past these. */
  frame?: { l: number; r: number; t: number; b: number };
  subject?: { at: THREE.Vector3; conversation: boolean };
};
/** A hand-held-steady follow: leads a run, settles on a stop, leans in for a talk. */
export class Rig {
  private x = new Spring(0); private y = new Spring(0); private z = new Spring(0);
  private tall = new Spring(16); private pitch = new Spring(52); private lx = new Spring(0); private lz = new Spring(0); private turn = new Spring(0);
  private last?: { x: number; z: number };
  private vx = 0; private vz = 0;
  focus = 20;
  look = new THREE.Vector3();
  yaw = 0;
  shake = 0;
  cut() { this.last = undefined; }
  update(camera: THREE.PerspectiveCamera, s: Shot, dt: number) {
    const fresh = !this.last || Math.hypot(s.x - this.last.x, s.z - this.last.z) > 6;
    if (!fresh && dt > 0) {
      const k = 1 - Math.exp(-dt / 0.14);
      this.vx += ((s.x - this.last!.x) / dt - this.vx) * k;
      this.vz += ((s.z - this.last!.z) / dt - this.vz) * k;
    } else this.vx = this.vz = 0;
    this.last = { x: s.x, z: s.z };
    const speed = Math.hypot(this.vx, this.vz), reach = s.subject ? 0 : Math.min(1, Math.max(0, (speed - 3) / 9)) * s.tall * 0.13;
    const lx = this.lx.to(speed ? (this.vx / speed) * reach : 0, 0.55, dt), lz = this.lz.to(speed ? (this.vz / speed) * reach * 0.8 : 0, 0.55, dt);
    let gx = s.x + lx, gz = s.z + lz;
    const half = (s.tall / 2) * camera.aspect, pitch = (s.pitch * Math.PI) / 180, deep = s.tall / 2 / Math.sin(pitch);
    if (s.pan) { gx += s.pan.x; gz += s.pan.y; }
    // `u` runs to the right of the picture and `v` down it, whichever way the camera looks.
    const c = Math.cos(s.yaw), i = Math.sin(s.yaw), u = (px: number, pz: number) => px * c - pz * i, v = (px: number, pz: number) => px * i + pz * c;
    if (s.frame) {
      const f = s.frame, us = [u(f.l, f.t), u(f.r, f.t), u(f.l, f.b), u(f.r, f.b)], vs = [v(f.l, f.t), v(f.r, f.t), v(f.l, f.b), v(f.r, f.b)], clamp = (q: number, list: number[], m: number) => { const a = Math.min(...list) + m, b = Math.max(...list) - m; return a > b ? (a + b) / 2 : Math.max(a, Math.min(b, q)); };
      const gu = clamp(u(gx, gz), us, half), gv = clamp(v(gx, gz), vs, deep);
      gx = gu * c + gv * i; gz = gv * c - gu * i;
    }
    let gy = s.y, height = s.tall;
    if (s.subject) {
      const { at, conversation } = s.subject;
      if (conversation) {
        const apart = Math.hypot(at.x - s.x, at.z - s.z);
        height = Math.max(8, (apart + 2) / camera.aspect, apart * 2.4 + 4, Math.min(14, height));
        // Aim below the pair along the camera's own down axis, past the room clamp.
        const shift = height * 0.2 / Math.sin(pitch);
        gx = (s.x + at.x) / 2 + i * shift;
        gz = (s.z + at.z) / 2 + c * shift;
        gy = (s.y + at.y) / 2;
      } else { gx = at.x; gz = at.z; gy = at.y; }
    }
    if (fresh) { this.turn.jump(s.yaw); this.x.jump(gx); this.y.jump(gy); this.z.jump(gz); this.tall.jump(height); this.pitch.jump(s.pitch); this.lx.jump(0); this.lz.jump(0); }
    this.yaw = this.turn.to(s.yaw, 0.17, dt);
    const x = this.x.to(gx, 0.16, dt), y = this.y.to(gy, 0.3, dt), z = this.z.to(gz, 0.16, dt), tall = this.tall.to(height, 0.42, dt), p = (this.pitch.to(s.pitch, 0.5, dt) * Math.PI) / 180;
    const far = tall / 2 / Math.tan((camera.fov * Math.PI) / 360);
    this.shake *= Math.exp(-dt * 9);
    const jx = Math.sin(performance.now() * 0.05) * this.shake * 0.2, jy = Math.cos(performance.now() * 0.063) * this.shake * 0.2;
    this.look.set(x, y + 0.7, z);
    camera.position.set(x + jx + Math.sin(this.yaw) * Math.cos(p) * far, y + 0.7 + Math.sin(p) * far + jy, z + Math.cos(this.yaw) * Math.cos(p) * far);
    camera.lookAt(x + jx, y + 0.7 + jy, z);
    camera.near = Math.max(1, far * 0.35);
    camera.far = far * 3.2 + 20;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    this.focus = far;
    return tall;
  }
}
