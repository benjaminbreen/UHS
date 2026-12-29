import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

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
};
/** Lamplight, as a painter would: warm, soft-edged, and free when nothing is lit. */
export const LAMPS = 5;
/** Distance to the nearest joint, and each block's own number. */
const CARVE = `
  float rnd(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  vec4 carve(vec3 p) { p += 0.13 * vec3(sin(p.y * 3.1 + p.z * 2.3), sin(p.x * 2.7 - p.z * 2.1), sin(p.y * 2.9 - p.x * 1.9)); vec3 i = floor(p); float a = 9.0, b = 9.0, id = 0.0;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 c = i + vec3(float(x), float(y), float(z)), q = c + 0.5 + (vec3(rnd(c), rnd(c + 17.3), rnd(c + 41.7)) - 0.5) * vec3(0.72, 0.5, 0.72); float d = distance(p, q); if (d < a) { b = a; a = d; id = rnd(c + 7.7); } else if (d < b) b = d; }
    return vec4(b - a, id, 0.0, 0.0); }
  float swell(float s) { float k = clamp(s * 2.1, 0.0, 1.0); return sqrt(1.0 - (1.0 - k) * (1.0 - k)); }`;
export const lampUniforms = { uLamp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) }, uLamps: { value: 0 } };
export const lampGlsl = `uniform vec4 uLamp[${LAMPS}]; uniform int uLamps;
  vec3 lamplight(vec3 at, vec3 n, vec3 paint) { vec3 sum = vec3(0.0); for (int i = 0; i < ${LAMPS}; i++) { if (i >= uLamps) break; vec3 l = uLamp[i].xyz - at; float d = length(l), near = max(0.0, 1.0 - d / 6.5); sum += (0.25 + 0.75 * max(0.0, dot(n, (viewMatrix * vec4(l / max(d, 0.001), 0.0)).xyz))) * near * near * uLamp[i].w / (0.55 + d * d * 0.42); } return paint * sum * vec3(1.0, 0.6, 0.27); }`;
type Shader = { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string };
type Opt = {
  rough?: number; metal?: number; map?: THREE.Texture; normal?: THREE.Texture; normalScale?: number; vertex?: boolean;
  /** Bends with the wind by its height above the ground. */
  sway?: number;
  /** Opens round the player when it stands in front of them. */
  veil?: boolean;
  /** Takes settled snow on what faces up. */
  snow?: boolean;
  double?: boolean;
  /** Cut into rounded blocks of this size, with fine dark joints, by position in the world. */
  carved?: { grain: [number, number, number]; depth: number; soft?: number };
  /** A texture laid on by world position, so it runs true across every piece. */
  detail?: { map: THREE.Texture; relief: THREE.Texture; scale: number; bump?: number; /** Boards to a tile, each cut from its own part of the tree. */ boards?: number };
  /** Thin enough for light to come through: leaves and blades. */
  thin?: boolean;
  /** A thread of sky light round the edge, to lift a figure off the ground. */
  rim?: boolean; emissive?: THREE.Texture; colour?: THREE.ColorRepresentation; gloss?: boolean;
};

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
    Object.assign(s.uniforms, shared, lampUniforms);
    if (o.detail) Object.assign(s.uniforms, { tDetail: { value: o.detail.map }, tDetailN: { value: o.detail.relief } });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nuniform float uTime; uniform vec2 uWind; uniform vec3 uHero; varying vec3 vWorld; varying vec3 vUp;${o.gloss ? "attribute float gloss; varying float vGloss;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        ${o.gloss ? "vGloss = gloss;" : ""}
        ${o.sway ? `{
          mat4 im = modelMatrix;
          #ifdef USE_INSTANCING
            im = modelMatrix * instanceMatrix;
          #endif
          vec3 root = (im * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float hgt = max(0.0, transformed.y);
          float bend = hgt * hgt * ${o.sway.toFixed(3)};
          float gust = sin(uTime * 1.7 + root.x * 0.45 + root.z * 0.3) * 0.6 + sin(uTime * 3.1 + root.x * 1.3 - root.z * 0.9) * 0.4;
          vec2 push = uWind * (0.35 + gust * 0.65);
          vec2 away = root.xz - uHero.xz;
          float near = ${o.sway > 0.2 ? "1.0 - smoothstep(0.15, 0.95, length(away))" : "0.0"};
          push += normalize(away + 0.001) * near * 2.6;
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
      .replace("#include <common>", `#include <common>\n${lampGlsl}\nuniform float uSnow; uniform float uWet; uniform float uDay; uniform vec4 uHeroNdc; uniform vec3 uHero; varying vec3 vWorld; varying vec3 vUp;${o.gloss ? "varying float vGloss;" : ""}${o.detail ? "uniform sampler2D tDetail, tDetailN;" : ""}${o.carved ? CARVE : ""}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        ${o.carved ? `vec3 grain = vec3(${o.carved.grain.map((v) => v.toFixed(3)).join(", ")}); vec4 cut = carve(vWorld / grain); float joint = smoothstep(0.012, ${(0.075 + (o.carved.soft ?? 0)).toFixed(3)}, cut.x), brow = smoothstep(0.02, 0.42, cut.x);
          diffuseColor.rgb *= mix(vec3(0.2, 0.13, 0.15), vec3(1.0), joint) * (0.8 + cut.y * 0.4) * mix(vec3(0.74, 0.66, 0.66), vec3(1.1, 1.05, 1.0), brow);` : ""}
        ${o.detail ? `vec3 face = abs(normalize(vUp)); vec2 duv = (face.y > 0.6 ? vWorld.xz : face.x > face.z ? vWorld.zy : vWorld.xy) * ${o.detail.scale.toFixed(3)}; ${o.detail.boards ? `{ float board = floor(vWorld.z * ${o.detail.boards.toFixed(1)}); duv += vec2(fract(sin(board * 12.9898) * 43758.5), board * 0.371); }` : ""} diffuseColor.rgb *= texture2D(tDetail, duv).rgb * 1.12;` : ""}
        ${snow ? `{ float drift = smoothstep(0.45, 0.8, normalize(vUp).y + (sin(vWorld.x * 3.1) * sin(vWorld.z * 2.7)) * 0.08) * uSnow; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.97), drift); }` : ""}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        ${o.gloss ? "roughnessFactor = mix(0.86, 0.14, vGloss);" : "roughnessFactor *= 1.0 - uWet * 0.35 * smoothstep(0.3, 0.9, vUp.y);"}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        ${o.carved ? `{ float e = 0.035; vec3 p = vWorld; float h0 = swell(cut.x), hx = swell(carve((p + vec3(e, 0.0, 0.0)) / grain).x), hy = swell(carve((p + vec3(0.0, e, 0.0)) / grain).x), hz = swell(carve((p + vec3(0.0, 0.0, e)) / grain).x); vec3 g = vec3(hx - h0, hy - h0, hz - h0) / e * ${o.carved.depth.toFixed(3)}, wn = normalize(vUp); g -= wn * dot(g, wn); normal = normalize((viewMatrix * vec4(normalize(wn - g), 0.0)).xyz); }` : ""}
        ${o.detail ? `{ vec3 b = texture2D(tDetailN, duv).xyz * 2.0 - 1.0; vec3 t1 = face.y > 0.6 || face.z > face.x ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0), t2 = face.y > 0.6 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0); normal = normalize(normal + (viewMatrix * vec4(t1 * b.x + t2 * b.y, 0.0)).xyz * ${(o.detail.bump ?? 0.6).toFixed(2)}); }` : ""}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        if (uLamps > 0) totalEmissiveRadiance += lamplight(vWorld, normal, diffuseColor.rgb);
        ${o.thin ? "totalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * (0.1 + 0.2 * smoothstep(0.0, 0.9, normalize(vUp).y)) * uDay;" : ""}
        ${o.rim ? "{ float edge = 1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += diffuseColor.rgb * pow(edge, 2.6) * 0.32; }" : ""}`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
        ${o.veil ? `{ vec2 d = (gl_FragCoord.xy * uHeroNdc.w - uHeroNdc.xy); d.y *= 0.86;
          float hole = 1.0 - smoothstep(58.0, 92.0, length(d));
          if (vWorld.z > uHero.z + 0.35 && vWorld.y > uHero.y + 0.45 && hole > 0.0) {
            float grid = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
            if (hole * uHeroNdc.z > grid) discard; } }` : ""}`);
  };
  m.customProgramCacheKey = () => `clay:${o.sway ?? 0}:${!!o.veil}:${snow}:${!!o.gloss}:${!!o.rim}:${!!o.thin}:${o.detail ? `${o.detail.scale}/${o.detail.bump ?? 0.6}/${o.detail.boards ?? 0}` : ""}:${o.carved ? `${o.carved.grain}/${o.carved.depth}/${o.carved.soft ?? 0}` : ""}`;
  return m;
}

/** A soft studio: big light panels give everything the rounded toy highlight. */
export function studio(renderer: THREE.WebGLRenderer) {
  const pm = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
  const env = pm.fromScene(room, 0.05).texture;
  room.dispose();
  pm.dispose();
  return env;
}

export type Paint = THREE.Color | THREE.ColorRepresentation;
/** Bakes a colour (or a gradient up its height), and a transform, into a part. */
export function part(g: THREE.BufferGeometry, paint: Paint, at: [number, number, number] = [0, 0, 0], rot: [number, number, number] = [0, 0, 0], scale: number | [number, number, number] = 1, gloss = 0.35, top?: Paint) {
  const geo = g.clone();
  if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
  const s = typeof scale === "number" ? [scale, scale, scale] : scale;
  geo.computeBoundingBox();
  const lo = geo.boundingBox!.min.y, hi = geo.boundingBox!.max.y;
  const a = new THREE.Color(paint as THREE.ColorRepresentation), b = top === undefined ? a : new THREE.Color(top as THREE.ColorRepresentation);
  const n = geo.attributes.position.count, colour = new Float32Array(n * 3), shine = new Float32Array(n).fill(gloss), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    c.copy(a).lerp(b, top === undefined ? 0 : (geo.attributes.position.getY(i) - lo) / Math.max(1e-4, hi - lo));
    colour.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colour, 3));
  geo.setAttribute("gloss", new THREE.BufferAttribute(shine, 1));
  geo.deleteAttribute("uv");
  return geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(s[0], s[1], s[2])));
}
export function join(parts: THREE.BufferGeometry[]) {
  const out = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return out;
}

const memo = new Map<string, THREE.BufferGeometry>();
const once = (key: string, make: () => THREE.BufferGeometry) => {
  let g = memo.get(key);
  if (!g) memo.set(key, (g = make()));
  return g;
};
export const ball = (w = 14, h = 10) => once(`ball${w},${h}`, () => new THREE.SphereGeometry(1, w, h));
export const tube = (top = 1, bottom = 1, sides = 12) => once(`tube${top},${bottom},${sides}`, () => new THREE.CylinderGeometry(top, bottom, 1, sides));
export const cone = (sides = 12) => once(`cone${sides}`, () => new THREE.ConeGeometry(1, 1, sides));
export const ring = (thick = 0.2, sides = 16) => once(`ring${thick},${sides}`, () => new THREE.TorusGeometry(1, thick, 8, sides));
/** A box with rounded edges, `r` its corner as a share of the smallest side. */
export function block(w: number, h: number, d: number, r = 0.18) {
  return once(`block${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r}`, () => {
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
export function turned(profile: [number, number][], sides = 16) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides);
}
