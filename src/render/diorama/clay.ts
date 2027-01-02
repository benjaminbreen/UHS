import * as THREE from "three";
import "./sun";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { stirGlsl, stirUniforms } from "./stir";

/** Uniforms every material reads. */
export const shared = {
  uTime: { value: 0 },
  uWind: { value: new THREE.Vector2(0.6, 0.2) },
  uHero: { value: new THREE.Vector3() },
  /** The player on screen (0-1) and in depth: what stands in front of them opens up. */
  uHeroNdc: { value: new THREE.Vector4(0.5, 0.5, 1, 1) },
  uSnow: { value: 0 },
  uWet: { value: 0 },
  uDay: { value: 1 },
  /** The room the player is in, as west, north, east and south: what lies outside it falls into shadow. */
  uRoom: { value: new THREE.Vector4(-1e5, -1e5, 1e5, 1e5) },
  /** Along the ground from the player toward the camera. */
  uView: { value: new THREE.Vector2(0, 1) },
  /** What was last run into or struck: where, when, how hard, and which way it was pushed. */
  uKnock: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, -99, 0)) },
  uKnockDir: { value: Array.from({ length: 4 }, () => new THREE.Vector2()) },
};
let knocks = 0;
/** Sets whatever grows about a spot shaking. */
export function knock(x: number, z: number, dx: number, dz: number, force: number) {
  const i = knocks++ % 4, l = Math.hypot(dx, dz) || 1;
  shared.uKnock.value[i].set(x, z, shared.uTime.value, force); shared.uKnockDir.value[i].set(dx / l, dz / l);
}
/** Lamplight, as a painter would: warm, soft-edged, and free when nothing is lit. */
export const LAMPS = 5;
/** Distance to the nearest joint, and each block's own number. */
const CARVE = `
  float rnd(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  vec4 carve(vec3 p) { p += 0.13 * vec3(sin(p.y * 3.1 + p.z * 2.3), sin(p.x * 2.7 - p.z * 2.1), sin(p.y * 2.9 - p.x * 1.9)); vec3 i = floor(p); float a = 9.0, b = 9.0, id = 0.0;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 c = i + vec3(float(x), float(y), float(z)), q = c + 0.5 + (vec3(rnd(c), rnd(c + 17.3), rnd(c + 41.7)) - 0.5) * vec3(0.72, 0.5, 0.72); float d = distance(p, q); if (d < a) { b = a; a = d; id = rnd(c + 7.7); } else if (d < b) b = d; }
    return vec4(b - a, id, 0.0, 0.0); }
  float swell(float s) { float k = clamp(s * 2.1, 0.0, 1.0); return sqrt(1.0 - (1.0 - k) * (1.0 - k)); }`;
/** How each rock breaks, by position in the world: x height, y shade, z how far towards the second colour. */
const WILD_TOOLS = `
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
    return mix(mix(mix(rnd(i), rnd(i + e.yxx), f.x), mix(rnd(i + e.xyx), rnd(i + e.yyx), f.x), f.y), mix(mix(rnd(i + e.xxy), rnd(i + e.yxy), f.x), mix(rnd(i + e.xyy), rnd(i + e.yyy), f.x), f.y), f.z); }
  vec2 cell2(vec2 p) { vec2 i = floor(p); float a = 9.0, b = 9.0, id = 0.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = i + vec2(float(x), float(y)), q = c + 0.5 + (vec2(rnd(vec3(c, 3.1)), rnd(vec3(c, 8.7))) - 0.5) * 0.62; float d = distance(p, q); if (d < a) { b = a; a = d; id = rnd(vec3(c, 5.3)); } else if (d < b) b = d; }
    return vec2(b - a, id); }
  vec3 beds(vec3 p, float per, float cut, float wander) { float y = p.y + wander * vn(vec3(p.xz * 0.7, 1.0)), s = y * per + 0.8 * sin(y * 2.3); float id = floor(s), f = fract(s), r = rnd(vec3(id, 2.0, 9.0)), edge = min(f, 1.0 - f), x = cell2(p.xz / (cut * (0.7 + r * 0.8)) + id * 3.7).x;
    return vec3(r * 0.8 + swell(edge * 1.5) * 0.45 * swell(x * 1.6 + 0.12), mix(0.42, 1.0, smoothstep(0.0, 0.13, edge)) * mix(0.62, 1.0, smoothstep(0.0, 0.07, x)) * (0.84 + 0.3 * r), rnd(vec3(id, 6.0, 1.0))); }`;
const WILD = {
  chalk: `float gully = vn(vec3(p.xz * 2.1, p.y * 0.35)), f = p.y * 1.7 + 0.75 * vn(vec3(p.xz * 0.9, 4.0)), dash = smoothstep(0.5, 0.62, vn(vec3(p.xz * 6.0, floor(f) * 5.0))), line = (1.0 - smoothstep(0.02, 0.06, abs(fract(f) - 0.5) + 0.02 * vn(p * 14.0))) * dash, crack = cell2(p.xz * 1.1 + p.y * 0.22).x;
    return vec3(gully * 1.1 + vn(p * 5.5) * 0.3 - line * 0.12, (0.84 + 0.22 * gully) * mix(0.66, 1.0, smoothstep(0.0, 0.05, crack)), line * 0.8);`,
  limestone: `vec2 c = cell2(p.xz / 0.62 + 0.22 * vn(vec3(p.xz * 1.5, p.y * 1.6))); float stain = smoothstep(0.5, 0.8, vn(vec3(p.xz * 4.5, p.y * 0.55))), bed = abs(fract(p.y * 1.1 + 0.9 * vn(vec3(p.xz * 0.8, 2.0)) + c.y * 0.35) - 0.5) + 0.3 * step(vn(vec3(p.xz * 2.2, 7.0)), 0.5);
    return vec3(swell(c.x * 0.75) * 0.9 + vn(p * 3.4) * 0.5 + vn(p * 9.0) * 0.14, (0.82 + 0.3 * c.y) * mix(0.42, 1.0, smoothstep(0.0, 0.16, c.x)) * mix(0.6, 1.0, smoothstep(0.0, 0.05, bed)), stain * 0.6);`,
  granite: `vec4 c = carve(p / vec3(1.25, 0.8, 1.25)); float moss = smoothstep(0.66, 0.78, vn(p * 3.3)), speck = vn(p * 26.0);
    return vec3(swell(c.x * 0.62) * 1.2, mix(0.22, 1.0, smoothstep(0.01, 0.1, c.x)) * (0.82 + 0.3 * c.y) * (0.9 + 0.2 * speck), moss * 0.6);`,
  basalt: `vec2 c = cell2(p.xz / 0.3); float y = p.y * 1.25 + c.y * 5.0, q = (1.0 - smoothstep(0.9, 1.0, abs(fract(y) - 0.5) * 2.0));
    return vec3(swell(c.x) * mix(0.75, 1.0, q), (0.72 + 0.5 * c.y) * mix(0.22, 1.0, smoothstep(0.01, 0.14, c.x)) * mix(0.55, 1.0, q), c.y * 0.35);`,
  sandstone: `return beds(p, 4.6, 0.95, 0.16);`,
  redstone: `vec3 b = beds(p, 3.7, 1.5, 0.12); float varnish = smoothstep(0.55, 0.85, vn(vec3(p.xz * 5.0, p.y * 0.4))); return vec3(b.x, b.y * (1.0 - varnish * 0.34), b.z);`,
  shale: `vec3 b = beds(p + vec3(0.0, p.x * 0.15 + p.z * 0.1, 0.0), 9.0, 0.5, 0.1); return vec3(b.x * 0.7, b.y, b.z * 0.7);`,
  laterite: `vec2 c = cell2(p.xz / 0.42 + 0.1 * sin(p.y * 3.0)); float b = vn(vec3(p.xz * 0.6, p.y * 5.0));
    return vec3(swell(c.x * 0.6) * 1.15 + b * 0.12, mix(0.5, 1.0, smoothstep(0.0, 0.3, c.x)) * (0.86 + 0.24 * c.y), smoothstep(0.45, 0.8, b) * 0.6);`,
};
export type Wild = keyof typeof WILD;
/** How much ink a pattern lays at a place: the first number is which, in the order of WEAVES. It melts to a tint where it is too small to draw. */
const WEAVE = `
  float ln(float d, float w, float e) { return 1.0 - smoothstep(w - e, w + e, abs(d)); }
  uniform float uTime;
  // Coverage of the main yarn and a contrasting thread, respectively.
  vec2 woven(int n, vec2 q, float e) {
    vec2 i = floor(q), f = fract(q), c = f - 0.5, a = abs(c);
    float m = 0.0, thread = 0.0;
    if (n == 1) { m = ln(c.y, 0.158, e) + ln(a.y - 0.365, 0.041, e); thread = ln(a.y - 0.239, 0.026, e); }
    else if (n == 2) m = ln(c.x, 0.17, e);
    else if (n == 3) { m = 0.52 * (ln(c.x, 0.183, e) + ln(c.y, 0.183, e)); thread = 0.68 * ln(min(abs(a.x - 0.34), abs(a.y - 0.34)), 0.026, e); }
    else if (n == 4) m = 1.0 - smoothstep(0.25 - e, 0.25 + e, length(c));
    else if (n == 5) { float d = a.x + a.y; m = ln(d - 0.4, 0.06, e) + ln(d, 0.195, e); thread = ln(d, 0.086, e) + ln(1.0 - d, 0.14, e); }
    else if (n == 6) { float v = fract(f.y + a.x + 0.25) - 0.5; m = ln(v, 0.205, e); thread = ln(v, 0.052, e); }
    else if (n == 7) { vec2 g = f * vec2(6.0, 5.0), j = floor(g); float r = j.y; m = r < 0.5 || r > 3.5 ? 1.0 : 0.0; if (r > 0.5 && r < 3.5) m = j.x < 0.5 || (r > 2.5 && j.x < 4.5 && j.x > 0.5) || (j.x > 1.5 && j.x < 2.5 && r > 1.5) ? 1.0 : 0.0; m *= 0.95; if (r > 0.5 && r < 1.5) m = j.x < 0.5 ? 1.0 : 0.0; }
    else if (n == 8) m = step(floor(a.x * 8.0) / 4.0, 1.0 - abs(floor(f.y * 5.0) - 2.0) / 2.5 - 0.12);
    else if (n == 9) m = (1.0 - smoothstep(0.075 - e, 0.075 + e, abs(a.x - a.y))) * step(max(a.x, a.y), 0.38);
    else if (n == 10) { float w = mod(i.x + i.y, 2.0); m = w < 0.5 ? step(0.5, fract(f.y * 3.0)) : ln(c.x, 0.14, e) + ln(a.x - 0.4, 0.06, e); }
    else if (n == 11) { float d = min(min(length(c - vec2(-0.16, 0.04)) - 0.17, length(c - vec2(0.17, 0.05)) - 0.15), length(c - vec2(0.0, -0.1)) - 0.18); m = ln(d, 0.045, e); }
    else if (n == 12) {
      vec2 z = vec2(fract(q.x + mod(i.y, 2.0) * 0.5 + 0.25) - 0.5, c.y);
      float r = length(z), petal = cos(atan(z.y, z.x + 1e-6) * 5.0);
      m = ln(r, 0.252 + 0.095 * petal, e);
      thread = ln(r, 0.083, e) + 0.73 * ln(length(vec2(abs(z.x) - 0.407, (abs(z.y) - 0.32) * 0.64)), 0.052, e);
    }
    else if (n == 13) {
      float r = length(c), petal = cos(atan(c.y, c.x + 1e-6) * 6.0);
      m = ln(r - 0.359, 0.035, e) + ln(r, 0.173 + 0.077 * petal, e) + ln(length(a - 0.5), 0.088, e);
      thread = ln(r, 0.064, e) + ln(r - 0.273, 0.022, e) + ln(abs(a.x - a.y) + abs(a.x + a.y - 0.705), 0.082, e);
    }
    else if (n == 14) m = 0.35 * smoothstep(0.1, 0.5, a.x);
    else if (n == 15) { vec2 z = vec2(fract(q.x + mod(i.y, 2.0) * 0.5) - 0.5, c.y); m = smoothstep(0.2, 0.42, length(z)); }
    else if (n == 16) { vec2 z = vec2(fract(q.x + mod(i.y, 2.0) * 0.5) - 0.5, f.y); m = smoothstep(0.62, 0.95, z.y + z.x * z.x * 1.5) * 0.85; }
    else if (n == 17) { float r = length(q - vec2(2.0, 1.5)); m = 0.5 + 0.5 * sin(atan(q.y - 1.5, q.x - 2.0 + 1e-6) * 3.0 + r * 5.0); }
    // Twin rows of saddle stitching, along a strap or across a pocket.
    else if (n == 18 || n == 19) {
      vec2 z = n == 18 ? a : a.yx;
      m = ln(z.x - (n == 18 ? 0.145 : 0.323), n == 18 ? 0.021 : 0.057, e) * ln(z.y, 0.315, e);
    }
    return clamp(vec2(m, thread), 0.0, 1.0);
  }
  vec2 inked(vec3 k, vec2 x, vec2 y) {
    int n = int(k.x + 0.5);
    if (n == 0) return vec2(0.0);
    vec2 span = abs(x) + abs(y);
    float size = n == 1 ? span.y : n == 2 ? span.x : max(span.x, span.y);
    vec2 average = vec2(n >= 18 ? 0.042 : n == 4 || n == 12 ? 0.21 : n == 9 ? 0.16 : 0.34, 0.0);
    if (size >= 0.52) return average;
    float e = max(0.004, size * 0.56);
    vec2 paint;
    // Only the square-ended stepped designs require extra samples.
    if (n >= 7 && n <= 10) {
      vec2 d = (x + y) * 0.25, g = (x - y) * 0.25;
      paint = (woven(n, k.yz + d, e) + woven(n, k.yz - d, e) + woven(n, k.yz + g, e) + woven(n, k.yz - g, e)) * 0.25;
    } else paint = woven(n, k.yz, e);
    return mix(paint, average, smoothstep(0.21, 0.52, size));
  }
  float speck(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float fuzz(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(speck(i), speck(i + vec3(1, 0, 0)), f.x), mix(speck(i + vec3(0, 1, 0)), speck(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(speck(i + vec3(0, 0, 1)), speck(i + vec3(1, 0, 1)), f.x), mix(speck(i + vec3(0, 1, 1)), speck(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
export const lampUniforms = { uLamp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) }, uLamps: { value: 0 } };
export const lampGlsl = `uniform vec4 uLamp[${LAMPS}]; uniform int uLamps;
  vec3 lamplight(vec3 at, vec3 n, vec3 paint) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < ${LAMPS}; i++) {
      if (i >= uLamps) break;
      vec3 l = uLamp[i].xyz - at;
      float d = length(l), near = max(0.0, 1.0 - d / 6.5);
      vec3 tint = uLamp[i].w < 0.0 ? vec3(0.63, 0.8, 1.0) : vec3(1.0, 0.6, 0.27);
      float face = max(0.0, dot(n, (viewMatrix * vec4(l / max(d, 0.001), 0.0)).xyz));
      sum += tint * (0.25 + 0.75 * face) * near * near * abs(uLamp[i].w) / (0.55 + d * d * 0.42);
    }
    return paint * sum;
  }`;
type Shader = { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string };
type Opt = {
  rough?: number; metal?: number; map?: THREE.Texture; normal?: THREE.Texture; normalScale?: number; vertex?: boolean;
  /** Bends with the wind by its height above the ground. */
  sway?: number;
  /** Cloth: moves by its `loose` attribute, 0 where it is fast and 1 where it hangs free. */
  flap?: boolean;
  /** Paint underfoot: rubbed through in flakes. */
  worn?: boolean;
  /** Low enough for snow to cover. */
  buried?: boolean;
  /** Rides on the water: lifts and tips with the swell and with rings going by. */
  afloat?: boolean;
  /** Opens round the player when it stands in front of them. */
  veil?: boolean;
  /** Takes settled snow on what faces up. */
  snow?: boolean;
  double?: boolean;
  /** Cut into rounded blocks of this size, with fine dark joints, by position in the world. */
  carved?: { grain: [number, number, number]; depth: number; soft?: number };
  /** Left as nature broke it. `second` is the colour of its bands, stains or lichen. */
  wild?: { rock: Wild; depth: number; second: THREE.Color };
  /** Laid in courses. Needs a `bond` attribute: how far along its tile's edge, and a number for the corner at each end. */
  coursed?: { /** Courses to a unit of height, and blocks to a tile. */ rows: number; per: number; bevel: number; depth: number; mortar: THREE.Color; /** How much one block differs from the next. */ mottle: number };
  /** A texture laid on by world position, so it runs true across every piece. */
  detail?: { map: THREE.Texture; relief: THREE.Texture; scale: number; bump?: number; /** Boards to a tile, each cut from its own part of the tree. */ boards?: number };
  /** Thin enough for light to come through: leaves and blades. */
  thin?: boolean;
  /** A thread of sky light round the edge, to lift a figure off the ground. */
  rim?: boolean;
  /** Cloth, by the `fab` attribute (see STUFFS in `cloth.ts`), with patterns woven in by `weave` and `ink`. */
  woven?: boolean; emissive?: THREE.Texture; colour?: THREE.ColorRepresentation; gloss?: boolean;
};

const rgb = (c: THREE.Color) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
/** The one toy material: painted resin under a softbox. */
export function clay(o: Opt = {}) {
  const m = new THREE.MeshStandardMaterial({
    color: o.colour ?? 0xffffff, roughness: o.rough ?? 0.55, metalness: o.metal ?? 0, map: o.map ?? null, normalMap: o.normal ?? null,
    vertexColors: o.vertex ?? false, side: o.double ? THREE.DoubleSide : THREE.FrontSide,
  });
  if (o.normal) m.normalScale.setScalar(o.normalScale ?? 1);
  if (o.emissive) { m.emissiveMap = o.emissive; m.emissive.set(0xffffff); m.emissiveIntensity = 0; }
  const snow = o.snow ?? true;
  m.onBeforeCompile = (s: Shader) => {
    Object.assign(s.uniforms, shared, lampUniforms, o.sway || o.afloat ? stirUniforms : {});
    if (o.detail) Object.assign(s.uniforms, { tDetail: { value: o.detail.map }, tDetailN: { value: o.detail.relief } });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nuniform float uTime; ${o.buried ? "uniform float uSnow;" : ""} uniform vec2 uWind; uniform vec3 uHero; uniform vec4 uKnock[4]; uniform vec2 uKnockDir[4]; ${o.flap ? "attribute float loose;" : ""} ${o.sway || o.afloat ? stirGlsl : ""} varying vec3 vWorld; varying vec3 vUp;${o.gloss ? "attribute float gloss; varying float vGloss;" : ""}${o.woven ? "attribute vec3 weave; attribute vec3 ink; attribute float fab; varying vec3 vWeave; varying vec3 vInk; varying vec3 vRest; varying float vFab;" : ""}${o.coursed ? "attribute vec3 bond; varying vec3 vBond;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        ${o.gloss ? "vGloss = gloss;" : ""}${o.woven ? "vWeave = weave; vInk = ink; vRest = position; vFab = fab;" : ""}${o.coursed ? "vBond = bond;" : ""}
        ${o.buried ? "transformed *= 1.0 - smoothstep(0.3, 0.62, uSnow);" : ""}
        ${o.afloat ? `{
          mat4 im = modelMatrix;
          #ifdef USE_INSTANCING
            im = modelMatrix * instanceMatrix;
          #endif
          vec2 at = (im * vec4(transformed, 1.0)).xz, su = stirUv(at); float ring = su.x > 0.0 && su.x < 1.0 && su.y > 0.0 && su.y < 1.0 ? texture2D(tRing, su).r : 0.0;
          transformed.y += sin(uTime * 1.05 + at.x * 0.9 + at.y * 0.5) * 0.026 + sin(uTime * 0.7 - at.x * 0.5 + at.y * 1.1) * 0.02 + ring * 0.55;
        }` : ""}
        ${o.flap ? `{ vec3 at = (modelMatrix * vec4(position, 1.0)).xyz; float gust = 0.55 + 0.45 * sin(uTime * 0.9 - at.x * 0.3 - at.z * 0.2); transformed += normal * (sin(uTime * 4.3 + at.x * 2.6 + at.z * 1.7 - at.y * 3.0) * 0.6 + sin(uTime * 7.9 + at.x * 5.1 - at.y * 4.0) * 0.3) * loose * (0.03 + 0.09 * length(uWind)) * gust; }` : ""}
        ${o.sway ? `{
          mat4 im = modelMatrix;
          #ifdef USE_INSTANCING
            im = modelMatrix * instanceMatrix;
          #endif
          vec3 root = (im * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float hgt = max(0.0, transformed.y);
          float bend = hgt * hgt * ${o.sway.toFixed(3)};
          // Gusts cross the ground as bands, so a whole field leans in turn and not all at once.
          float gust = sin(uTime * 1.5 - dot(root.xz, vec2(0.42, 0.27))) * 0.45 + sin(uTime * 0.7 - dot(root.xz, vec2(0.13, 0.19))) * 0.5 + sin(uTime * 3.4 + root.x * 1.7 - root.z * 1.1) * 0.22;
          vec2 push = uWind * (0.35 + gust * 0.65), su = stirUv(root.xz), bent = su.x > 0.0 && su.x < 1.0 && su.y > 0.0 && su.y < 1.0 ? texture2D(tBend, su).xy : vec2(0.0);
          float near = min(1.0, length(bent)) * ${o.sway > 0.2 ? "1.0" : "0.0"};
          push += bent * ${o.sway > 0.2 ? "2.7" : "9.0"};
          float shiver = 0.0;
          for (int i = 0; i < 4; i++) { float age = uTime - uKnock[i].z; if (uKnock[i].w > 0.0 && age >= 0.0 && age < 2.6) { float hit = uKnock[i].w * (1.0 - smoothstep(0.35, 1.25, distance(root.xz, uKnock[i].xy))) * exp(-age * 2.5); push += uKnockDir[i] * sin(age * 18.0) * hit * ${o.sway > 0.2 ? "2.6" : "3.4"}; shiver += hit * exp(-age * 1.2); } }
          transformed += vec3(sin(uTime * 41.0 + position.y * 12.0 + position.x * 7.0), 0.6 * sin(uTime * 47.0 + position.x * 13.0), cos(uTime * 38.0 + position.y * 11.0 + position.z * 9.0)) * 0.055 * shiver * smoothstep(0.7, 1.5, hgt);
          mat3 back = mat3(im);
          transformed += (vec3(push.x, -near * 0.7, push.y) * back) * bend / max(0.2, dot(back[0], back[0]));
        }` : ""}`)
      .replace("#include <project_vertex>", `#include <project_vertex>
        { vec4 wp = vec4(transformed, 1.0); vec3 up = objectNormal;
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp; up = mat3(instanceMatrix) * up;
          #endif
          vWorld = (modelMatrix * wp).xyz; vUp = normalize(mat3(modelMatrix) * up); }`);
    // A leaf is lit the same from either side; flipping its normal turns the far side black.
    if (o.thin) s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, "1.0"));
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${lampGlsl}\nuniform float uSnow; uniform float uWet; uniform float uDay; uniform vec4 uHeroNdc; uniform vec3 uHero; uniform vec2 uView; uniform vec4 uRoom; varying vec3 vWorld; varying vec3 vUp;${o.gloss ? "varying float vGloss;" : ""}${o.woven ? `varying vec3 vWeave; varying vec3 vInk; varying vec3 vRest; varying float vFab; ${WEAVE}` : ""}${o.detail ? "uniform sampler2D tDetail, tDetailN;" : ""}${o.carved || o.wild || o.coursed ? CARVE : ""}${o.wild ? `${WILD_TOOLS} vec3 wild(vec3 p) { ${WILD[o.wild.rock]} }` : ""}${o.coursed ? "varying vec3 vBond;" : ""}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        ${o.woven ? `float stuff = floor(vFab + 0.01), soil = clamp((vFab - stuff) / 0.9, 0.0, 1.0), ply = 0.0, grade = length(fwidth(vRest));
        vec2 stitch = inked(vWeave, dFdx(vWeave.yz), dFdy(vWeave.yz));
        float nearCloth = 1.0 - smoothstep(0.006, 0.021, grade);
        if (stuff > 0.5) {
          // Bind-space grain follows the garment. The distant mesh skips the fine yarn entirely.
          float dye = fuzz(vRest * 6.0) - 0.5;
          if (nearCloth > 0.0) {
            if (stuff < 1.5) {
              vec2 yarn = vec2(vRest.x + 0.73 * vRest.z, vRest.y);
              vec2 slub = sin(yarn * 387.0 + 1.45 * dye);
              ply = (slub.x + slub.y + 0.36 * slub.x * slub.y) * 0.18 * (1.0 - smoothstep(0.004, 0.012, grade));
            } else if (stuff < 2.5) {
              ply = (fuzz(vRest * 47.0) + fuzz(vRest * 88.0) - 1.0) * nearCloth;
            } else if (stuff > 3.5) {
              vec3 leather = vRest * vec3(19.0, 29.0, 17.0);
              float crease = abs(fuzz(leather + dye) - 0.5);
              ply = (smoothstep(0.0, 0.12, crease) * 0.43 - 0.31 + fuzz(leather * 2.6) - 0.5) * nearCloth;
            }
          }
          float ink = stitch.x * (0.98 + ply * 0.35);
          vec3 thread = mix(diffuseColor.rgb + vec3(0.18, 0.10, 0.038), vec3(1.0, 0.73, 0.36), 0.45);
          diffuseColor.rgb = mix(diffuseColor.rgb, vInk, clamp(ink, 0.0, 1.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, thread, stitch.y);
          diffuseColor.rgb *= 1.0 + dye * (stuff > 3.5 ? 0.37 : 0.15) + ply * (stuff > 3.5 ? 0.48 : 0.27);
          // A little raised relief along the thread and the ridges of the embroidery.
          ply += nearCloth * dot(stitch, vec2(0.28, 0.4));
          if (soil > 0.001) {
            float dirt = soil * clamp((1.0 - smoothstep(0.05, 0.4, vRest.y)) * 0.75 + smoothstep(0.58, 0.78, fuzz(vRest * 4.3 + 3.0)) * 0.5, 0.0, 0.85);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.135, 0.085) * (0.6 + 0.6 * dot(diffuseColor.rgb, vec3(0.33))), dirt * 0.62);
          }
        } else diffuseColor.rgb = mix(diffuseColor.rgb, vInk, stitch.x);
        diffuseColor.rgb = max(vec3(0.0), diffuseColor.rgb);` : ""}
        ${o.carved ? `vec3 grain = vec3(${o.carved.grain.map((v) => v.toFixed(3)).join(", ")}); vec4 cut = carve(vWorld / grain); float joint = smoothstep(0.012, ${(0.075 + (o.carved.soft ?? 0)).toFixed(3)}, cut.x), brow = smoothstep(0.02, 0.42, cut.x);
          diffuseColor.rgb *= mix(vec3(0.2, 0.13, 0.15), vec3(1.0), joint) * (0.8 + cut.y * 0.4) * mix(vec3(0.74, 0.66, 0.66), vec3(1.1, 1.05, 1.0), brow);` : ""}
        ${o.wild ? `vec3 rough = wild(vWorld); float worn = smoothstep(0.55, 0.95, normalize(vUp).y) * ${o.wild.rock === "basalt" ? "0.3" : "0.8"}; rough.y = mix(rough.y, 0.96, worn); diffuseColor.rgb = mix(diffuseColor.rgb, ${rgb(o.wild.second)} * (0.4 + 0.6 * diffuseColor.r / max(diffuseColor.r, 0.35)), rough.z) * mix(vec3(0.3, 0.2, 0.24), vec3(1.0), smoothstep(0.1, 0.9, rough.y)) * (0.35 + 0.65 * rough.y);` : ""}
        ${o.coursed ? `float lift = floor(vWorld.y * ${o.coursed.rows.toFixed(2)}), odd = mod(lift, 2.0), along = vBond.x * ${o.coursed.per.toFixed(1)} + 0.5 * odd, nth = floor(along); vec2 inside = vec2(fract(along), fract(vWorld.y * ${o.coursed.rows.toFixed(2)})), gap2 = min(inside, 1.0 - inside) / vec2(${o.coursed.per.toFixed(1)}, ${o.coursed.rows.toFixed(2)}); float gap = min(gap2.x, gap2.y);
          float whose = odd > 0.5 && nth < 0.5 ? vBond.y : odd > 0.5 && nth > ${(o.coursed.per - 0.5).toFixed(1)} ? vBond.z : vBond.y * 0.37 + vBond.z * 0.61 + nth * 0.173, own = rnd(vec3(whose * 91.0, lift, 4.0));
          float bed = smoothstep(${(o.coursed.bevel * 0.35).toFixed(4)}, ${o.coursed.bevel.toFixed(4)}, gap); diffuseColor.rgb = mix(${rgb(o.coursed.mortar)} * (0.35 + 0.65 * smoothstep(0.0, 0.35, diffuseColor.g)), diffuseColor.rgb * (1.0 + (own - 0.5) * ${o.coursed.mottle.toFixed(2)}) * vec3(1.0, 1.0 - (fract(own * 7.0) - 0.5) * ${(o.coursed.mottle * 0.22).toFixed(3)}, 1.0 - (fract(own * 13.0) - 0.5) * ${(o.coursed.mottle * 0.3).toFixed(3)}), bed);` : ""}
        ${o.detail ? `vec3 face = abs(normalize(vUp)); vec2 duv = (face.y > 0.6 ? vWorld.xz : face.x > face.z ? vWorld.zy : vWorld.xy) * ${o.detail.scale.toFixed(3)}; ${o.detail.boards ? `{ float board = floor(vWorld.z * ${o.detail.boards.toFixed(1)}); duv += vec2(fract(sin(board * 12.9898) * 43758.5), board * 0.371); }` : ""} diffuseColor.rgb *= texture2D(tDetail, duv).rgb * 1.12;` : ""}
        ${o.worn ? "{ vec2 p = vWorld.xz * 6.0, i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 q = fract(sin(vec4(dot(i, vec2(12.99, 78.23)), dot(i + vec2(1.0, 0.0), vec2(12.99, 78.23)), dot(i + vec2(0.0, 1.0), vec2(12.99, 78.23)), dot(i + 1.0, vec2(12.99, 78.23)))) * 43758.5); if (mix(mix(q.x, q.y, f.x), mix(q.z, q.w, f.x), f.y) > 0.86) discard; }" : ""}
        ${snow ? `{ float drift = smoothstep(0.45, 0.8, normalize(vUp).y + (sin(vWorld.x * 3.1) * sin(vWorld.z * 2.7)) * 0.08) * uSnow; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.67, 0.78), drift); }` : ""}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        ${o.gloss ? `roughnessFactor = mix(0.86, 0.14, vGloss);${o.woven ? " if (stuff > 0.5) roughnessFactor = stuff < 2.5 ? 0.94 - 0.15 * stitch.x : stuff < 3.5 ? 0.41 - 0.1 * stitch.y : clamp(0.59 - ply * 0.27 + soil * 0.11, 0.42, 0.86);" : ""}` : "roughnessFactor *= 1.0 - uWet * 0.35 * smoothstep(0.3, 0.9, vUp.y);"}`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
        ${o.woven ? "{ float metal = smoothstep(0.88, 0.93, vGloss) * (1.0 - smoothstep(0.965, 0.99, vGloss)); metalnessFactor = metal * 0.68; roughnessFactor = mix(roughnessFactor, 0.31, metal); }" : ""}`)
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>
        ${o.woven ? "material.specularColor *= stuff < 0.5 ? 0.8 : stuff < 2.5 ? 0.12 : stuff < 3.5 ? 1.0 : 0.55;" : ""}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        ${o.woven ? `if (stuff > 0.5) { vec3 sx = normalize(dFdx(vViewPosition) + 1e-7), sy = normalize(dFdy(vViewPosition) + 1e-7); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 lean = sign(det) * (dFdx(ply) * r1 + dFdy(ply) * r2); normal = normalize(max(abs(det), 0.2) * normal + clamp(lean, -0.6, 0.6) * (stuff > 3.5 ? 0.5 : 0.32)); }` : ""}
        ${o.carved ? `{ float e = 0.035; vec3 p = vWorld; float h0 = swell(cut.x), hx = swell(carve((p + vec3(e, 0.0, 0.0)) / grain).x), hy = swell(carve((p + vec3(0.0, e, 0.0)) / grain).x), hz = swell(carve((p + vec3(0.0, 0.0, e)) / grain).x); vec3 g = vec3(hx - h0, hy - h0, hz - h0) / e * ${o.carved.depth.toFixed(3)}, wn = normalize(vUp); g -= wn * dot(g, wn); normal = normalize((viewMatrix * vec4(normalize(wn - g), 0.0)).xyz); }` : ""}
        ${o.wild ? `{ float e = 0.03; vec3 p = vWorld, g = vec3(wild(p + vec3(e, 0.0, 0.0)).x - rough.x, wild(p + vec3(0.0, e, 0.0)).x - rough.x, wild(p + vec3(0.0, 0.0, e)).x - rough.x) / e * ${o.wild.depth.toFixed(3)}, wn = normalize(vUp); g -= wn * dot(g, wn); normal = normalize((viewMatrix * vec4(normalize(wn - g * (1.0 - worn * 0.7)), 0.0)).xyz); }` : ""}
        ${o.coursed ? `{ vec3 wn = normalize(vUp), run = normalize(cross(wn, vec3(0.0, 1.0, 0.0)) + 1e-4); float fall = (1.0 - smoothstep(0.0, ${(o.coursed.bevel * 1.7).toFixed(4)}, gap)) * ${o.coursed.depth.toFixed(2)}; vec3 tip = gap2.x < gap2.y ? run * (inside.x < 0.5 ? -1.0 : 1.0) : vec3(0.0, inside.y < 0.5 ? -1.0 : 1.0, 0.0); normal = normalize((viewMatrix * vec4(normalize(wn + tip * fall), 0.0)).xyz); }` : ""}
        ${o.detail ? `{ vec3 b = texture2D(tDetailN, duv).xyz * 2.0 - 1.0; vec3 t1 = face.y > 0.6 || face.z > face.x ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0), t2 = face.y > 0.6 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0); normal = normalize(normal + (viewMatrix * vec4(t1 * b.x + t2 * b.y, 0.0)).xyz * ${(o.detail.bump ?? 0.6).toFixed(2)}); }` : ""}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        if (uLamps > 0) totalEmissiveRadiance += lamplight(vWorld, normal, diffuseColor.rgb);
        ${o.thin ? "totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.90, 0.66) * (0.032 + 0.084 * smoothstep(0.0, 0.9, normalize(vUp).y)) * uDay;" : ""}
        ${o.woven ? `{
          vec3 eye = normalize(vViewPosition);
          float face = saturate(dot(normal, eye));
          float light = 0.39 + 0.61 * uDay;
          if (stuff > 0.5) {
            float nap = pow(1.0 - face, stuff < 2.5 ? 1.7 : 2.6) * (stuff < 1.5 ? 0.2 : stuff < 2.5 ? 0.4 : stuff < 3.5 ? 0.5 : 0.1);
            totalEmissiveRadiance += diffuseColor.rgb * (nap + 0.08) * light;
            if (stuff > 2.5 && stuff < 3.5) {
              // Silk's broad highlight follows the wearer and catches raised brocade.
              float fold = dot(normal, vec3(0.92, -0.27, 0.17)) + 0.11 * eye.x;
              float satin = 1.0 - smoothstep(0.03, 0.37, abs(fold));
              totalEmissiveRadiance += (diffuseColor.rgb * 0.19 + vec3(0.042, 0.037, 0.065)) * satin * (0.75 + 0.55 * stitch.x) * light;
            }
            totalEmissiveRadiance += vec3(0.23, 0.13, 0.045) * stitch.y * light;
          } else if (stuff < -3.5) {
            // A broad reflection and a smaller glint. Fade the sharp lobe on subpixel beads.
            vec3 ray = reflect(-eye, normal);
            float drift = 0.11 * sin(0.94 * uTime + vRest.x * 2.1 + vRest.y * 3.4);
            float spot = dot(ray, normalize(vec3(-0.51 + drift, 0.62 - drift, 0.63)));
            float gleam = smoothstep(0.7, 1.0, spot) * 0.25 + smoothstep(0.9, 1.0, spot) * nearCloth;
            float stripe = 1.0 - smoothstep(0.0, 0.44, abs(ray.y + ray.x * 0.3 - 0.27 + drift));
            if (stuff < -4.5) {
              vec3 colour = 0.5 + 0.5 * cos(vec3(0.0, 2.095, 4.19) + face * 5.6 + ray.x * 1.7 + drift);
              totalEmissiveRadiance += (diffuseColor.rgb * (0.31 + stripe * 0.53) + colour * (0.05 + 0.17 * (1.0 - face)) + vec3(0.94, 1.0, 1.0) * gleam) * light;
            } else {
              totalEmissiveRadiance += (diffuseColor.rgb * (0.16 + 0.38 * stripe) + mix(vec3(1.0), diffuseColor.rgb, 0.4) * gleam) * light;
            }
          }
          else if (stuff < -2.5) totalEmissiveRadiance += diffuseColor.rgb * (0.21 + 0.58 * uDay);
          else if (stuff < -1.5) totalEmissiveRadiance += diffuseColor.rgb * 0.09 * light;
          else if (stuff < -0.5) {
            // Warm bounce under a brim. Retain the skin's own hue as the sun moves.
            vec3 bounce = diffuseColor.rgb * vec3(1.0, 0.90, 0.85) + sqrt(max(diffuseColor.rgb, vec3(0.0))) * 0.28;
            totalEmissiveRadiance += bounce * (0.095 + 0.17 * face) * (0.49 + 0.51 * uDay);
          }
        }` : ""}
        ${o.rim ? `${o.woven ? "if (stuff <= 0.5) " : ""}` + "{ float edge = 1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))); float high = 0.55 + 0.45 * normalize(vUp).y; float pale = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)); totalEmissiveRadiance += (diffuseColor.rgb * 0.3 + vec3(0.1, 0.13, 0.17) * uDay * high * smoothstep(0.0, 0.3, pale)) * pow(edge, 2.8); }" : ""}`)
      .replace("#include <opaque_fragment>", `{ float away = max(max(uRoom.x - vWorld.x, vWorld.x - uRoom.z), max(uRoom.y - vWorld.z, vWorld.z - uRoom.w)); outgoingLight *= 1.0 - 0.88 * smoothstep(0.1, 1.3, away); }
        #include <opaque_fragment>`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
        ${o.veil ? `{ vec2 d = (gl_FragCoord.xy * uHeroNdc.w - uHeroNdc.xy); d.y *= 0.86;
          float hole = 1.0 - smoothstep(58.0, 92.0, length(d));
          if (dot(vWorld.xz - uHero.xz, uView) > 0.35 && vWorld.y > uHero.y + 0.45 && hole > 0.0) {
            float grid = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
            if (hole * uHeroNdc.z > grid) discard; } }` : ""}`);
  };
  m.customProgramCacheKey = () => `clay:${!!o.worn}:${o.sway ?? 0}:${!!o.flap}:${!!o.afloat}:${!!o.buried}:${!!o.veil}:${snow}:${!!o.gloss}:${!!o.rim}:${!!o.woven}:${!!o.thin}:${o.detail ? `${o.detail.scale}/${o.detail.bump ?? 0.6}/${o.detail.boards ?? 0}` : ""}:${o.carved ? `${o.carved.grain}/${o.carved.depth}/${o.carved.soft ?? 0}` : ""}:${o.wild ? `${o.wild.rock}/${o.wild.depth}/${o.wild.second.getHexString()}` : ""}:${o.coursed ? JSON.stringify(o.coursed) : ""}`;
  return m;
}

/** A soft studio: big light panels give everything the rounded toy highlight. */
let body: THREE.MeshStandardMaterial | undefined;
/** What people wear, and all they carry. */
export const dressed = () => (body ??= clay({ vertex: true, gloss: true, snow: false, rim: true, woven: true, double: true }));
export function studio(renderer: THREE.WebGLRenderer) {
  const pm = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
  const env = pm.fromScene(room, 0.05);
  room.dispose();
  pm.dispose();
  return env;
}

export type Paint = THREE.Color | THREE.ColorRepresentation;
const tint0 = new THREE.Color(), tint1 = new THREE.Color(), turn = new THREE.Matrix3();
/** A copy of a shape, moved by `m` and coloured, or shaded from `paint` at its foot to `top`. Buildings make thousands, so it goes straight to the arrays. */
export function bake(g: THREE.BufferGeometry, m: THREE.Matrix4, paint: Paint, gloss = 0.35, top?: Paint) {
  const p = g.attributes.position.array, q = g.attributes.normal.array, n = p.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), e = m.elements, r = turn.getNormalMatrix(m).elements;
  const a = tint0.set(paint as THREE.ColorRepresentation), b = top === undefined ? a : tint1.set(top as THREE.ColorRepresentation);
  let lo = 0, up = 0;
  if (top !== undefined) { let hi = -Infinity; lo = Infinity; for (let i = 1; i < p.length; i += 3) { if (p[i] < lo) lo = p[i]; if (p[i] > hi) hi = p[i]; } up = 1 / Math.max(1e-4, hi - lo); }
  for (let i = 0; i < n * 3; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2], u = q[i], v = q[i + 1], w = q[i + 2], t = top === undefined ? 0 : (y - lo) * up;
    pos[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    const nx = r[0] * u + r[3] * v + r[6] * w, ny = r[1] * u + r[4] * v + r[7] * w, nz = r[2] * u + r[5] * v + r[8] * w, l = 1 / (Math.hypot(nx, ny, nz) || 1);
    nor[i] = nx * l; nor[i + 1] = ny * l; nor[i + 2] = nz * l;
    col[i] = a.r + (b.r - a.r) * t; col[i + 1] = a.g + (b.g - a.g) * t; col[i + 2] = a.b + (b.b - a.b) * t;
  }
  const out = new THREE.BufferGeometry();
  for (const [name, list, size] of [["position", pos, 3], ["normal", nor, 3], ["color", col, 3], ["gloss", new Float32Array(n).fill(gloss), 1]] as const) out.setAttribute(name, new THREE.BufferAttribute(list, size));
  out.setIndex(g.index ?? new THREE.BufferAttribute(Uint32Array.from({ length: n }, (_, i) => i), 1));
  return out;
}
const spot = new THREE.Matrix4(), where = new THREE.Vector3(), size = new THREE.Vector3(), spin = new THREE.Quaternion(), tilt = new THREE.Euler();
/** `bake`, by position, turn and scale. */
export function part(g: THREE.BufferGeometry, paint: Paint, at: [number, number, number] = [0, 0, 0], rot: [number, number, number] = [0, 0, 0], scale: number | [number, number, number] = 1, gloss = 0.35, top?: Paint) {
  if (typeof scale === "number") size.setScalar(scale); else size.set(...scale);
  return bake(g, spot.compose(where.set(...at), spin.setFromEuler(tilt.set(...rot)), size), paint, gloss, top);
}
/** One geometry from many with the same attributes. */
export function join(parts: THREE.BufferGeometry[]) {
  const out = new THREE.BufferGeometry(); let verts = 0, corners = 0;
  for (const p of parts) { verts += p.attributes.position.count; corners += p.index!.count; }
  for (const name of Object.keys(parts[0].attributes)) { const k = parts[0].attributes[name].itemSize, list = new Float32Array(verts * k); let at = 0; for (const p of parts) { const a = p.attributes[name]; if (!a) throw Error(`no ${name} to join`); list.set(a.array, at); at += a.array.length; } out.setAttribute(name, new THREE.BufferAttribute(list, k)); }
  const index = verts > 65535 ? new Uint32Array(corners) : new Uint16Array(corners); let at = 0, base = 0;
  for (const p of parts) { const a = p.index!.array; for (let i = 0; i < a.length; i++) index[at++] = a[i] + base; base += p.attributes.position.count; p.dispose(); }
  return out.setIndex(new THREE.BufferAttribute(index, 1));
}

const memo = new Map<string, THREE.BufferGeometry>();
const once = (key: string, make: () => THREE.BufferGeometry) => {
  let g = memo.get(key);
  if (!g) memo.set(key, (g = make()));
  return g;
};
let grain = 1;
/** Makes something with fewer sides to every shape in it, for what is only ever seen small. */
export function coarser<T>(k: number, make: () => T): T { const was = grain; grain = k; try { return make(); } finally { grain = was; } }
/** A count of sides at the grain in use, but never so few that a round thing shows corners. */
export const sides = (n: number, least = 6) => (n <= least ? n : Math.max(least, Math.round(n * grain)));
export const ball = (w = 14, h = 10) => { const a = sides(w), b = sides(h, 5); return once(`ball${a},${b}`, () => new THREE.SphereGeometry(1, a, b)); };
export const tube = (top = 1, bottom = 1, round = 12) => { const n = sides(round); return once(`tube${top},${bottom},${n}`, () => new THREE.CylinderGeometry(top, bottom, 1, n)); };
export const cone = (round = 12) => { const n = sides(round); return once(`cone${n}`, () => new THREE.ConeGeometry(1, 1, n)); };
export const ring = (thick = 0.2, round = 16) => { const n = sides(round, 10), m = sides(8, 5); return once(`ring${thick},${n},${m}`, () => new THREE.TorusGeometry(1, thick, m, n)); };
/** A box with rounded edges, `r` its corner as a share of the smallest side. */
export function block(w: number, h: number, d: number, r = 0.18) {
  // A subpixel bevel costs nine times the geometry of a square edge.
  if (Math.min(w, h, d) * r <= 0.005) r = 0;
  return once(`block${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r}`, () => {
    if (!r) return new THREE.BoxGeometry(w, h, d);
    const k = Math.min(w, h, d) * r, g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, nn = g.attributes.normal;
    const half = [w / 2, h / 2, d / 2], v = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      // The middle divisions move out to the edge of the flat, so only the rim is curved.
      const q = [v.x, v.y, v.z].map((t, a) => (Math.abs(t) > half[a] * 0.9 ? t : Math.sign(t) * (half[a] - k)));
      c.set(...(q.map((t, a) => Math.max(-half[a] + k, Math.min(half[a] - k, t))) as [number, number, number]));
      v.set(q[0], q[1], q[2]).sub(c);
      if (v.lengthSq() > 1e-9) v.normalize();
      else v.fromBufferAttribute(nn, i);
      nn.setXYZ(i, v.x, v.y, v.z);
      v.multiplyScalar(k).add(c);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  });
}
/** A turned solid from a profile of [radius, height]. */
export function turned(profile: [number, number][], round = 16) {
  // A profile drawn from the top down would come out inside out.
  const up = profile[0][1] > profile[profile.length - 1][1] ? [...profile].reverse() : profile;
  return new THREE.LatheGeometry(up.map(([r, y]) => new THREE.Vector2(r, y)), sides(round, 8));
}
export function skinned(geo: THREE.BufferGeometry, material: THREE.Material, bones: THREE.Bone[]) {
  const mesh = new THREE.SkinnedMesh(geo, material);
  mesh.add(bones[0]);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones), mesh.matrixWorld);
  mesh.castShadow = mesh.receiveShadow = true;
  // Leave room for moving limbs without skinning every vertex on the CPU for a first-frame bound.
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  mesh.boundingSphere = geo.boundingSphere!.clone();
  mesh.boundingSphere.radius *= 2;
  return mesh;
}

/** Parts hung on bones: each corner follows one, or shares itself between a few. */
export class Build {
  parts: THREE.BufferGeometry[] = [];
  add(bone: number, g: THREE.BufferGeometry, blend?: (x: number, y: number, z: number) => [number, number][]) {
    const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const w = blend?.(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)) ?? [[bone, 1]];
      w.slice(0, 4).forEach(([b, k], j) => { si[i * 4 + j] = b; sw[i * 4 + j] = k; });
    }
    g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
    g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
    this.parts.push(g);
    return this;
  }
}
export type Station = { p: THREE.Vector3; w: number; h: number };
const _t = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Vector3();
/** A smooth body drawn through stations, each an oval `w` across and `h` high. `paint` is given how far along (0 to 1), the angle from the top, and the place. */
export function sweep(at: Station[], rings: number, sides: number, paint: (t: number, a: number, p: THREE.Vector3) => THREE.Color, gloss = 0.3, across = new THREE.Vector3(1, 0, 0)) {
  const n = (rings + 1) * (sides + 1), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), along = new Float32Array(n), index: number[] = [], last = at.length - 1, path = new THREE.CatmullRomCurve3(at.map((s) => s.p), false, "centripetal");
  const mix = (t: number, k: "w" | "h") => { const q = t * last, i = Math.min(last - 1, Math.floor(q)), f = q - i, a = at[Math.max(0, i - 1)][k], b = at[i][k], c = at[i + 1][k], d = at[Math.min(last, i + 2)][k]; return Math.max(0.002, 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f)); };
  for (let j = 0; j <= rings; j++) {
    const t = j / rings, p = path.getPoint(t), w = mix(t, "w"), h = mix(t, "h");
    path.getTangent(t, _t); _s.copy(across).addScaledVector(_t, -across.dot(_t)).normalize(); _n.crossVectors(_t, _s);
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2, k = j * (sides + 1) + i, q = new THREE.Vector3().copy(p).addScaledVector(_s, Math.sin(a) * w).addScaledVector(_n, Math.cos(a) * h), c = paint(t, a > Math.PI ? Math.PI * 2 - a : a, q);
      q.toArray(pos, k * 3); c.toArray(col, k * 3); along[k] = t;
      if (j < rings && i < sides) { const b = k + 1, d = k + sides + 1; index.push(k, d, b, b, d, d + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("gloss", new THREE.BufferAttribute(new Float32Array(n).fill(gloss), 1)); g.setIndex(index); g.computeVertexNormals();
  // The seam's two edges must agree.
  const m = g.attributes.normal; for (let j = 0; j <= rings; j++) { const a = j * (sides + 1), b = a + sides; _n.set(m.getX(a) + m.getX(b), m.getY(a) + m.getY(b), m.getZ(a) + m.getZ(b)).normalize(); m.setXYZ(a, _n.x, _n.y, _n.z); m.setXYZ(b, _n.x, _n.y, _n.z); }
  g.userData.along = along;
  return g;
}
