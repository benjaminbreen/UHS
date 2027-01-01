import * as THREE from "three";
import type { TopographyCell, TopographySample } from "../../core/topography";
import { lampGlsl, lampUniforms, shared } from "./clay";
import { stirGlsl, stirUniforms } from "./stir";
import { froth, ripples } from "./swatch";

/** The sea's rhythm, shared by the water, the sand it wets and anything that needs to know when a wave is in. */
export const surfUniforms = { /** How hard it is blowing, about 1. */ uSurf: { value: 1 } };
/**
 * Waves are bands of distance from the shore, travelling in. `bulge` pushes parts of each crest ahead, which leaves
 * the cusps between them, and drifts so that no two waves break alike.
 */
export const surfGlsl = `uniform float uSurf;
  const float WAVE = 4.7, BEAT = 4.6;
  float sh(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float sn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(sh(i), sh(i + e.yxx), f.x), mix(sh(i + e.xyx), sh(i + e.yyx), f.x), f.y), mix(mix(sh(i + e.xxy), sh(i + e.yxy), f.x), mix(sh(i + e.xyy), sh(i + e.yyy), f.x), f.y), f.z); }
  float bulge(vec2 g) { return pow(abs(2.0 * sn(vec3(g * 0.29, uTime * 0.09)) - 1.0), 0.65) * 1.05 + abs(2.0 * sn(vec3(g * 0.86 + 9.0, uTime * 0.17)) - 1.0) * 0.26; }
  float phase(float d, float b) { return (d + b) / WAVE + uTime / BEAT; }
  /** How far up the sand a wave runs, by the share of its beat gone: quick up, slow back. */
  float run(float t) { return t < 0.27 ? sin(t / 0.27 * 1.5708) : max(0.0, cos((t - 0.27) / 0.6 * 1.5708)); }
  float reachOf(float n) { return (0.7 + 0.75 * sh(vec3(n, 3.0, 7.0))) * uSurf; }`;

const WATERS: [RegExp, string, string, string, number][] = [
  [/tropical/, "#5fd8cc", "#1ba6c6", "#0a55ad", 8], [/desert|scrub/, "#6fd6c6", "#1c93b8", "#0b4c9f", 6], [/tundra/, "#a9d3d6", "#4690a8", "#163f69", 3.4], [/boreal/, "#7fbdbb", "#2f7f9c", "#143f70", 4], [/wetland/, "#8fae78", "#4c7f63", "#1d4a45", 3],
];
/** Rivers and lakes: green under rainforest, tea from northern peat, milk-blue off a glacier. */
const FRESH: [RegExp, string, string, string][] = [
  [/tropical/, "#8fc28a", "#3f8f6c", "#175246"], [/desert|scrub/, "#8fd0b4", "#3a9d95", "#1a5f73"], [/tundra/, "#bfe0e2", "#6fb3c2", "#2f6f8f"], [/boreal/, "#a8a368", "#5c6f52", "#24383a"], [/wetland/, "#8fae78", "#4c7f63", "#1d4a45"], [/savanna/, "#b9b27a", "#7d8a5a", "#3f5a48"],
];
/** Colours the water for the climate: a lagoon shelves out pale and far, a northern sea goes dark at once. */
export function waterTint(ecology: string) {
  const [, shallow, mid, deep, shelf] = WATERS.find(([q]) => q.test(ecology)) ?? [/./, "#5cc8c6", "#1c8dbd", "#0b479c", 5];
  const [, s2, m2, d2] = FRESH.find(([q]) => q.test(ecology)) ?? [/./, "#7fcfc0", "#2f93a8", "#155a80"];
  waterUniforms.uFreshA.value.set(s2); waterUniforms.uFreshB.value.set(m2); waterUniforms.uFreshC.value.set(d2);
  waterUniforms.uShallow.value.set(shallow); waterUniforms.uMid.value.set(mid); waterUniforms.uDeep.value.set(deep); waterUniforms.uShelf.value = shelf;
}
export const waterUniforms = { uShallow: { value: new THREE.Color("#78d3cd") }, uMid: { value: new THREE.Color("#1f8fbe") }, uDeep: { value: new THREE.Color("#0b479c") }, uFreshA: { value: new THREE.Color("#7fcfc0") }, uFreshB: { value: new THREE.Color("#2f93a8") }, uFreshC: { value: new THREE.Color("#155a80") }, uShelf: { value: 5 }, uRain: { value: 0 }, tFroth: { value: undefined as THREE.Texture | undefined } };
let made: THREE.MeshStandardMaterial | undefined;
export function waterMaterial() {
  if (made) return made;
  waterUniforms.tFroth.value ??= froth();
  const m = (made = new THREE.MeshStandardMaterial({ roughness: 0.07, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, lampUniforms, waterUniforms, surfUniforms, stirUniforms, { tRipple: { value: ripples() } });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 shore, current; varying vec4 vShore, vFlow; varying vec3 vWorld; uniform float uTime; ${surfGlsl}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vShore = shore; vFlow = current;
        if (shore.y > 0.01 && shore.x > 0.0) { float q = fract(phase(shore.x, bulge(position.xz))) * WAVE; transformed.y += shore.y * (1.0 - smoothstep(3.2, 6.6, shore.x)) * smoothstep(0.0, 0.7, shore.x) * uSurf * 0.36 * smoothstep(0.0, 0.3, q) * exp(-q * 1.15); }
        vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      uniform float uTime, uSnow, uShelf, uRain, uDay; uniform vec3 uShallow, uMid, uDeep, uFreshA, uFreshB, uFreshC; uniform sampler2D tRipple, tFroth; varying vec4 vShore, vFlow; varying vec3 vWorld;
      vec3 wTilt; float wFoam, wGlint; ${surfGlsl} ${stirGlsl} ${lampGlsl}`)
      .replace("#include <color_fragment>", `
        vec2 g = vWorld.xz; float d = vShore.x, sea = vShore.y, ice = vFlow.z; vec2 out2 = vShore.zw / (length(vShore.zw) + 1e-4), flow = vFlow.xy; float pace = length(flow);
        // The surface: two drifts of ripple, carried down a current in overlapping turns so it never stretches.
        float a0 = fract(uTime * 0.21), a1 = fract(uTime * 0.21 + 0.5), turn = abs(a0 * 2.0 - 1.0);
        vec4 r1 = mix(texture2D(tRipple, (g - flow * a0 * 3.2) * 0.12), texture2D(tRipple, (g - flow * a1 * 3.2) * 0.12 + 0.37), turn), r2 = texture2D(tRipple, g * 0.21 - uTime * vec2(0.017, 0.009) - flow * 0.0);
        vec3 rip = normalize((r1.xyz + r2.xyz) * 2.0 - 2.0 + vec3(0.0, 0.0, 1.0));
        wTilt = vec3(rip.x * 0.24, 1.0, rip.y * 0.24);
        // Depth, broken up in slow blots as if laid on with a wide brush.
        float blot = texture2D(tFroth, g * 0.034 + uTime * vec2(0.0021, 0.0016)).b, blot2 = texture2D(tFroth, g * 0.083 - uTime * vec2(0.003, 0.0022)).b;
        float shelf = mix(min(uShelf, 2.8), uShelf, sea), far = clamp((d + (blot - 0.5) * 2.6 * smoothstep(0.2, 2.2, d) + (blot2 - 0.5) * 0.9) / shelf, 0.0, 1.0); far = smoothstep(0.0, 1.0, far);
        float silt = max(0.0, -vFlow.w);
        vec3 pale = mix(mix(uFreshA, vec3(0.5, 0.36, 0.19), silt), uShallow, sea), half2 = mix(mix(uFreshB, vec3(0.34, 0.225, 0.105), silt), uMid, sea), dark = mix(mix(uFreshC, vec3(0.19, 0.125, 0.06), silt), uDeep, sea);
        vec3 c = far < 0.5 ? mix(pale, half2, far * 2.0) : mix(half2, dark, far * 2.0 - 1.0);
        c = mix(c, half2 * 1.12, smoothstep(0.56, 0.74, blot2) * 0.3 * far);
        // Sunlight gathered on the bed: fine in the shallows, only broad pale patches further out.
        float net = min(texture2D(tFroth, g * 0.17 + uTime * vec2(0.013, 0.008)).g, texture2D(tFroth, g * 0.2 - uTime * vec2(0.011, 0.014) + 0.4).g);
        c += (pale * 0.7 + 0.16) * smoothstep(0.1, 0.62, net) * mix(0.3, 0.05, far) * (1.0 - silt * 0.7) * (0.35 + 0.65 * uDay);
        float clear = mix(0.58, 0.96, smoothstep(0.0, 0.5, far));
        // Threads of light drawn out along a current.
        if (pace > 0.05) { vec2 f = flow / pace; float cross2 = dot(g, vec2(-f.y, f.x)), down = dot(g, f), thread = 0.0; for (int i = 0; i < 5; i++) thread += texture2D(tFroth, (g + f * ((float(i) - 2.0) * 0.55 - uTime * 0.85 * pace)) * 0.16 + blot2 * 0.05).b; thread *= 0.2; float fleck = texture2D(tFroth, vec2(cross2 * 0.5, down * 0.13 - uTime * 0.12 * pace)).b; c = mix(c, pale * 1.05 + 0.05, (smoothstep(0.46, 0.8, thread) * 0.3 + smoothstep(0.72, 0.95, fleck) * 0.12) * min(1.0, pace)); c *= 1.0 - 0.12 * (1.0 - smoothstep(0.36, 0.5, thread)) * min(1.0, pace); }
        wFoam = 0.0; float thick = 1.0;
        if (sea > 0.02 && d < 7.5) {
          float b = bulge(g), ph = phase(max(d, 0.0), b), n = floor(ph), q = fract(ph) * WAVE, up = (1.0 - smoothstep(3.0, 6.4, d)) * sea;
          // Blurred along the way the wave runs, which draws the pattern out into streaks whatever the coast does.
          float comb = 0.0, fine = 0.0; for (int i = 0; i < 5; i++) { vec2 o = g + out2 * (float(i) - 2.0) * 0.26; comb += texture2D(tFroth, o * 0.13 + n * 0.17).b; fine += texture2D(tFroth, o * 0.42 + n * 0.31).b; } comb *= 0.2; fine *= 0.2; comb = (comb - 0.5) * 1.5 + 0.5; fine = (fine - 0.5) * 1.8 + 0.5;
          float lace = texture2D(tFroth, g * 0.47 + n * 0.23 + (vec2(fine, comb) - 0.5) * 0.12).r;
          float wide = mix(0.35, 1.75, (1.0 - smoothstep(1.4, 5.2, d))) * (0.72 + 0.5 * sh(vec3(n, 1.0, 2.0))) * uSurf, body = smoothstep(0.0, 0.06, q) * (1.0 - smoothstep(wide * 0.3, wide, q + (comb - 0.5) * 1.5 + (fine - 0.5) * 0.9));
          float roll = body * smoothstep(0.12, 0.6, up);
          // The water draws up dark in front of a wave, and a net of old foam trails behind.
          c *= 1.0 - 0.2 * up * smoothstep(WAVE - 0.7, WAVE - 0.05, q);
          roll = max(roll, smoothstep(0.5, 0.95, lace) * (1.0 - smoothstep(wide * 0.6, wide + 1.5, q)) * smoothstep(0.4, 0.7, comb) * up * 0.34);
          float peak = 0.36 * up * uSurf * exp(-q * 1.15); wTilt.xz += out2 * (q < 0.3 ? -peak * 2.2 : peak * 0.9);
          thick = 0.3 + 0.7 * smoothstep(0.3, 1.0, fine * 0.8 + comb * 0.3 + (1.0 - smoothstep(0.0, 0.3, q)) * 0.42 - q * 0.1);
          wFoam = roll;
          if (d < 0.75) {
            // The last of it runs up the sand as a thin sheet with a bright hem, and slides back.
            float beat = fract(phase(0.0, b)), nn = floor(phase(0.0, b)), e = d + reachOf(nn) * run(beat), rush = 1.0 - smoothstep(0.14, 0.42, beat), hem = mix(0.09, 0.62, rush);
            if (e < 0.0 && d < 0.0) discard;
            float edge = smoothstep(0.0, 0.03, e) * (1.0 - smoothstep(hem * 0.35, hem, e + (fine - 0.5) * hem * 0.9)), left = smoothstep(0.5, 0.92, lace + (1.0 - beat) * 0.1) * (1.0 - smoothstep(0.25, 0.8, beat)) * smoothstep(0.3, 0.6, fine) * 0.7;
            float near = 1.0 - smoothstep(0.0, 0.75, d);
            wFoam = max(wFoam, max(edge, left) * near);
            clear = mix(clear, 0.4, near * step(d, 0.0) + near * 0.3 * step(0.0, d));
            c = mix(c, uShallow, near * 0.6);
          }
        } else if (sea < 0.98) {
          // The second line fades where the two banks meet, or a stream is full of rings.
          float lap = sin(uTime * 0.8 + blot * 14.0) * 0.03;
          wFoam = ((1.0 - smoothstep(0.03, 0.09, d + lap)) * 0.62 + (1.0 - smoothstep(0.0, 0.045, abs(d - 0.42 + lap * 2.0 + (blot2 - 0.5) * 0.34))) * 0.3 * smoothstep(0.45, 0.85, length(vShore.zw))) * (1.0 - ice) * (1.0 - sea);
          if (d < -0.02) discard;
        }
        // Rings from whatever is moving in it.
        vec2 su = stirUv(g); if (su.x > 0.0 && su.x < 1.0 && su.y > 0.0 && su.y < 1.0) { float e = 1.0 / 256.0, h = texture2D(tRing, su).r; vec2 k = vec2(texture2D(tRing, su + vec2(e, 0.0)).r - texture2D(tRing, su - vec2(e, 0.0)).r, texture2D(tRing, su + vec2(0.0, e)).r - texture2D(tRing, su - vec2(0.0, e)).r);
          wTilt.xz -= k * 7.0; c = mix(c, pale + 0.22, clamp(max(h, 0.0) * 5.5 + length(k) * 2.2, 0.0, 0.5)); c *= 1.0 - clamp(-h * 2.4, 0.0, 0.2); wFoam = max(wFoam, smoothstep(0.1, 0.26, h) * 0.75); }
        if (uRain > 0.02) for (int i = 0; i < 2; i++) { vec2 p = g * 1.7 + float(i) * 5.3, at = floor(p); float w = sh(vec3(at, float(i))), age = fract(uTime * 1.1 + w * 7.0), who = sh(vec3(at, floor(uTime * 1.1 + w * 7.0) + 0.5)); vec2 o = fract(p) - 0.3 - 0.4 * vec2(who, fract(who * 17.0)); float l = length(o), ring = (1.0 - smoothstep(0.0, 0.045, abs(l - age * 0.36))) * (1.0 - age) * step(who, uRain); c += ring * 0.2 * (1.0 - far * 0.5); }
        // A few four-pointed glints, each lit for a moment.
        { vec2 p = g * 0.8, at = floor(p); float w = sh(vec3(at, 4.0)), lit = pow(max(0.0, sin(uTime * (0.7 + w * 0.6) + w * 60.0)), 40.0) * step(0.6, w) * smoothstep(0.4, 1.2, d) * uDay * (1.0 - ice) * (1.0 - uRain); vec2 o = abs(fract(p) - 0.2 - 0.6 * vec2(fract(w * 13.0), fract(w * 29.0))); float s = 0.3 * (0.4 + 0.6 * lit);
          wGlint = lit * ((1.0 - smoothstep(0.0, s, o.x)) * (1.0 - smoothstep(0.0, 0.018, o.y)) + (1.0 - smoothstep(0.0, s, o.y)) * (1.0 - smoothstep(0.0, 0.018, o.x)) + (1.0 - smoothstep(0.0, 0.05, length(o)))) * (1.0 - wFoam); }
        // Duckweed on still, rich water.
        if (vFlow.w > 0.01) { float weed = smoothstep(0.6, 0.64, blot2 * 0.7 + blot * 0.42 + (texture2D(tFroth, g * 0.9).r - 0.4) * 0.12) * vFlow.w * (1.0 - min(1.0, pace * 2.0)); c = mix(c, vec3(0.2, 0.36, 0.07) * (0.75 + 0.6 * texture2D(tFroth, g * 1.3).r), weed); clear = max(clear, weed); wGlint *= 1.0 - weed; }
        vec3 foam = mix(vec3(0.3, 0.56, 0.64), vec3(0.76, 0.82, 0.81), thick);
        c = mix(c, foam, clamp(wFoam, 0.0, 1.0));
        clear = mix(clear, 0.97, clamp(wFoam, 0.0, 1.0));
        if (ice > 0.01) {
          float crack = smoothstep(0.5, 0.86, texture2D(tFroth, g * 0.038 + (blot2 - 0.5) * 0.05).r) * smoothstep(0.12, 0.45, blot), snowy = smoothstep(0.44, 0.6, blot * 0.65 + blot2 * 0.4 + uSnow * 0.25 - min(d, 2.0) * 0.05);
          vec3 sheet = mix(vec3(0.34, 0.6, 0.74), vec3(0.62, 0.8, 0.88), smoothstep(0.35, 0.65, blot2)); sheet = mix(sheet, vec3(0.86, 0.94, 0.98), crack * 0.75); sheet = mix(sheet, vec3(0.8, 0.86, 0.95), snowy);
          c = mix(c, sheet, ice); clear = mix(clear, 1.0, ice); wTilt = mix(wTilt, vec3(rip.x * 0.05, 1.0, rip.y * 0.05), ice); wFoam = mix(wFoam, snowy, ice);
        }
        diffuseColor = vec4(c, clear);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.08, 0.72, clamp(wFoam, 0.0, 1.0));")
      .replace("#include <normal_fragment_maps>", "normal = normalize((viewMatrix * vec4(normalize(vec3(wTilt.x, wTilt.y, wTilt.z)), 0.0)).xyz);")
      .replace("#include <emissivemap_fragment>", "if (uLamps > 0) totalEmissiveRadiance += lamplight(vWorld, normal, diffuseColor.rgb + 0.1); totalEmissiveRadiance += vec3(1.0, 1.0, 0.94) * wGlint * 3.2;");
  };
  m.customProgramCacheKey = () => "diorama-water";
  return m;
}

/** One chunk's water: a sheet at the waterline that also climbs the beach, for waves to run up. */
export function waterSheet(near: TopographySample, x0: number, z0: number, tiles: number, o: { depth(x: number, z: number): number; ground(x: number, z: number): number; seaward(x: number, z: number): number; wet(c?: TopographyCell): boolean; tier: number; line: number }) {
  const per = 4, M = tiles * per + 1, pos: number[] = [], shore: number[] = [], current: number[] = [], index: number[] = [], at = new Int32Array(M * M).fill(-1);
  const REACH = [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [0.65, 0.65], [-0.65, 0.65], [0.65, -0.65], [-0.65, -0.65]], BEACH = [[1.8, 0], [-1.8, 0], [0, 1.8], [0, -1.8], [1.3, 1.3], [-1.3, 1.3], [1.3, -1.3], [-1.3, -1.3]];
  // The current is known a tile at a time; eased between tiles, or the ripples it carries tear at every edge.
  const drift = (x: number, z: number) => { const ix = Math.floor(x - 0.5), iz = Math.floor(z - 0.5), fx = x - 0.5 - ix, fz = z - 0.5 - iz, out = [0, 0]; let all = 0; for (const [dx, dz, w] of [[0, 0, (1 - fx) * (1 - fz)], [1, 0, fx * (1 - fz)], [0, 1, (1 - fx) * fz], [1, 1, fx * fz]]) { const v = near(ix + dx, iz + dz)?.waterVisual; if (v) { out[0] += v.flow[0] * w; out[1] += v.flow[1] * w; all += w; } } return all ? [out[0] / all, out[1] / all] : out; };
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const x = x0 + i / per - 1e-4, z = z0 + j / per - 1e-4, own = near(Math.floor(x), Math.floor(z)), v = own?.waterVisual;
    let y = -Infinity, from: TopographyCell | undefined;
    const look = (ways: number[][]) => { for (const [dx, dz] of ways) { const c = near(Math.floor(x + dx), Math.floor(z + dz)); if (o.wet(c) && (!own || own.height >= c!.height) && c!.height * o.tier > y) { y = c!.height * o.tier; from = c; } } };
    look(REACH);
    if (y === -Infinity && v?.kind === "sea" && !v.quay) look(BEACH);
    if (y === -Infinity) continue;
    const d = o.depth(x, z), sea = v || from?.waterVisual ? o.seaward(x, z) : 0, flat = y - o.line, still = from?.waterVisual ?? v;
    // Where a wave may run, the sheet lies on the sand.
    const high = d < 0 && sea > 0.02 && own?.height === from!.height ? Math.max(flat, o.ground(x + 1e-4, z + 1e-4) + 0.018) : flat, e = 0.3;
    at[j * M + i] = pos.length / 3;
    pos.push(x + 1e-4, high, z + 1e-4);
    shore.push(Math.max(-2, d), sea, d < 8 ? o.depth(x + e, z) - o.depth(x - e, z) : 0, d < 8 ? o.depth(x, z + e) - o.depth(x, z - e) : 0);
    const ice = still?.ice === "solid" ? 1 : 0, rich = /wetland/.test(still?.ecology ?? "") && still?.kind !== "sea" ? 1 : 0, f = drift(x, z);
    const mud = still?.tint === "silt" ? 0.85 : still?.tint === "loess" ? 1 : 0;
    current.push(still?.kind === "river" ? f[0] : 0, still?.kind === "river" ? f[1] : 0, ice, mud ? -mud : rich);
  }
  for (let j = 0; j < M - 1; j++) for (let i = 0; i < M - 1; i++) {
    const a = at[j * M + i], b = at[(j + 1) * M + i], c = at[(j + 1) * M + i + 1], d = at[j * M + i + 1];
    if (a >= 0 && b >= 0 && c >= 0 && d >= 0) index.push(a, b, c, a, c, d);
  }
  if (!index.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3));
  g.setAttribute("shore", new THREE.Float32BufferAttribute(shore, 4));
  g.setAttribute("current", new THREE.Float32BufferAttribute(current, 4));
  g.setIndex(index);
  const sheet = new THREE.Mesh(g, waterMaterial());
  sheet.receiveShadow = true;
  sheet.renderOrder = 1;
  sheet.name = "water";
  return sheet;
}
