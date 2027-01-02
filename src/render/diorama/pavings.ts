import * as THREE from "three";
import type { TopographyCell } from "../../core/topography";
import { swatch } from "./swatch";

/** What streets, squares and yards are laid with, four world units to a tile and in their own colours. */
const BODIES = {
  asphalt: [`float big = wn(uv, 3.0, 301.0), mid = wn(uv, 11.0, 302.0), grit = hash(floor(uv * 200.0), 303.0); vec2 q = cells(uv, 3.0, 304.0, 0.95); float crack = (1.0 - smoothstep(0.004, 0.014, q.x)) * smoothstep(0.45, 0.7, mid), patchy = step(0.8, hash(floor(uv * vec2(3.0, 2.0)), 305.0));
    float k = 0.83 + big * 0.2 + (mid - 0.5) * 0.12 + (grit - 0.5) * 0.12 - crack * 0.3 - patchy * 0.07; rgb = vec3(0.375, 0.36, 0.365) * k; h = 0.5 + (grit - 0.5) * 0.5 - crack * 0.5;`, 0.9],
  concrete: [`vec2 p = uv * 4.0, i = floor(p), f = fract(p), e = min(f, 1.0 - f); float d = min(e.x, e.y), id = hash(mod(i, 4.0), 311.0), big = wn(uv, 5.0, 312.0), fine = wn(uv, 90.0, 313.0), face = smoothstep(0.012, 0.05, d);
    rgb = vec3(0.8, 0.775, 0.72) * (0.92 + id * 0.1 + (big - 0.5) * 0.12 + (fine - 0.5) * 0.05) * mix(0.62, 1.0, face); h = face * 0.6 + fine * 0.07;`, 2.6],
  baldosa: [`vec2 p = uv * 8.0, i = floor(p), f = fract(p), e = min(f, 1.0 - f); float d = min(e.x, e.y), id = hash(mod(i, 8.0), 321.0); vec2 g = abs(fract(f * 3.0) - 0.5); float ribs = (1.0 - smoothstep(0.42, 0.5, max(g.x, g.y))), face = smoothstep(0.02, 0.07, d), wear = wn(uv, 9.0, 322.0);
    rgb = vec3(0.89, 0.81, 0.66) * (0.86 + id * 0.16 + (wear - 0.5) * 0.12) * mix(0.6, 1.0, face) * mix(0.9, 1.0, ribs); h = face * (0.5 + ribs * 0.25);`, 2.6],
  calcada: [`vec2 c = cells(uv, 34.0, 331.0, 0.42); float wave = abs(fract(uv.y * 2.0 + sin(uv.x * 12.566) * 0.13) - 0.5), dark = (1.0 - smoothstep(0.135, 0.155, wave + (c.y - 0.5) * 0.03)), face = smoothstep(0.04, 0.2, c.x);
    rgb = mix(vec3(0.93, 0.9, 0.82), vec3(0.27, 0.27, 0.32), dark) * (0.86 + c.y * 0.2) * mix(0.62, 1.0, face); h = face * 0.7;`, 2.4],
  ashlar: [`float n = 5.0, y = uv.y * n, row = floor(y), x = uv.x * 3.0 + mod(row, 2.0) * 0.5 + hash(vec2(row, 1.0), 341.0) * 0.3, id = hash(vec2(mod(floor(x), 3.0), row), 342.0), fine = wn(uv, 70.0, 343.0), big = wn(uv, 6.0, 344.0); vec2 f = vec2(fract(x), fract(y)), e = min(f, 1.0 - f) * vec2(1.333, 0.8); float d = min(e.x, e.y), face = smoothstep(0.008, 0.05, d);
    float kin = hash(vec2(id, 5.0), 345.0), foot = smoothstep(0.0, 0.07, (1.0 - f.y) * 0.8), lit = smoothstep(0.03, 0.05, d) * (1.0 - smoothstep(0.06, 0.1, d));
    rgb = (kin < 0.3 ? vec3(0.83, 0.76, 0.65) : kin < 0.75 ? mix(vec3(0.74, 0.73, 0.72), vec3(0.82, 0.79, 0.73), id) : vec3(0.68, 0.68, 0.72)) * mix(0.82, 1.0, foot) * (0.9 + lit * 0.1 + id * 0.12 + (big - 0.5) * 0.12 + (fine - 0.5) * 0.08) * mix(0.55, 1.0, face); h = face * (0.62 + id * 0.12) + fine * 0.05;`, 3.0],
  terracotta: [`vec2 p = uv * 6.0, i = floor(p), f = fract(p), e = min(f, 1.0 - f); float d = min(e.x, e.y), corner = e.x + e.y, id = hash(mod(i, 6.0), 351.0), cab = (1.0 - smoothstep(0.215, 0.235, corner)), seam = min(d, abs(corner - 0.225)), face = smoothstep(0.012, 0.045, seam), wear = wn(uv, 9.0, 352.0);
    rgb = mix(mix(vec3(0.78, 0.43, 0.29), vec3(0.88, 0.56, 0.37), id), vec3(0.93, 0.87, 0.74), cab) * (0.92 + (wear - 0.5) * 0.2) * mix(0.62, 1.0, face); h = face * 0.6;`, 2.4],
  basalt: [`vec2 w = uv + (vec2(wn(uv, 9.0, 361.0), wn(uv, 9.0, 362.0)) - 0.5) * 0.03, c = cells(w, 7.0, 363.0, 0.62); float face = smoothstep(0.03, 0.12, c.x), dome = smoothstep(0.05, 0.4, c.x), wear = wn(uv, 40.0, 364.0);
    rgb = mix(vec3(0.42, 0.37, 0.32), vec3(0.42, 0.43, 0.49) * (0.8 + c.y * 0.36 + dome * 0.14 + (wear - 0.5) * 0.1), face); h = dome * 0.8 + wear * 0.08;`, 3.6],
  cobble: [`vec2 w = uv + (vec2(wn(uv, 13.0, 371.0), wn(uv, 13.0, 372.0)) - 0.5) * 0.02, c = cells(w, 15.0, 373.0, 0.6); float face = smoothstep(0.05, 0.17, c.x), dome = smoothstep(0.04, 0.44, c.x), moss = smoothstep(0.52, 0.78, wn(uv, 6.0, 374.0)), wear = wn(uv, 60.0, 375.0);
    rgb = mix(mix(vec3(0.44, 0.38, 0.29), vec3(0.35, 0.4, 0.2), moss * 0.7), mix(vec3(0.63, 0.6, 0.57), vec3(0.75, 0.67, 0.56), c.y) * (0.76 + dome * 0.22 + hash(vec2(c.y, 1.0), 376.0) * 0.14 + (wear - 0.5) * 0.08), face); h = dome * 0.95;`, 4.2],
  slab: [`float n = 6.0, y = uv.y * n + (wn(uv, 5.0, 381.0) - 0.5) * 0.1, row = floor(y), m = 3.0 + floor(hash(vec2(mod(row, n), 1.0), 382.0) * 3.0), x = uv.x * m + hash(vec2(mod(row, n), 2.0), 383.0) + (wn(uv, 6.0, 384.0) - 0.5) * 0.07, id = hash(vec2(mod(floor(x), m), mod(row, n)), 385.0), big = wn(uv, 8.0, 386.0), fine = wn(uv, 60.0, 387.0); vec2 f = vec2(fract(x), fract(y)), e = min(f, 1.0 - f) * vec2(4.0 / m, 4.0 / n); float d = min(e.x, e.y) + (fine - 0.5) * 0.012, face = smoothstep(0.012, 0.075, d);
    float kin = hash(vec2(id, 5.0), 388.0), lit = smoothstep(0.03, 0.06, d) * (1.0 - smoothstep(0.075, 0.12, d)), foot = smoothstep(0.0, 0.075, (1.0 - f.y) * 4.0 / n);
    vec3 stone = kin < 0.34 ? mix(vec3(0.83, 0.67, 0.45), vec3(0.88, 0.74, 0.52), id) : kin < 0.72 ? mix(vec3(0.86, 0.78, 0.62), vec3(0.9, 0.83, 0.69), id) : kin < 0.9 ? vec3(0.74, 0.66, 0.55) : vec3(0.82, 0.68, 0.54);
    rgb = mix(vec3(0.47, 0.36, 0.24), stone * (0.9 + (big - 0.5) * 0.2 + (fine - 0.5) * 0.07 + lit * 0.12) * mix(0.8, 1.0, foot), face); h = face * (0.6 + id * 0.2) + fine * 0.06;`, 3.6],
  brick: [`float n = 16.0, y = uv.y * n, row = floor(y), x = uv.x * 8.0 + mod(row, 2.0) * 0.5, id = hash(vec2(mod(floor(x), 8.0), row), 391.0), wear = wn(uv, 9.0, 392.0), fine = wn(uv, 80.0, 393.0); vec2 f = vec2(fract(x), fract(y)), e = min(f, 1.0 - f) * vec2(0.5, 0.25); float d = min(e.x, e.y) - 0.011 * (fine - 0.4) - 0.02 * smoothstep(0.69, 0.94, wear), face = smoothstep(0.003, 0.033, d);
    rgb = mix(vec3(0.5, 0.36, 0.29), mix(vec3(0.66, 0.35, 0.26), vec3(0.77, 0.45, 0.32), id) * (0.94 + (wear - 0.5) * 0.16 + (fine - 0.5) * 0.06), face); h = face * (0.52 + id * 0.15) + fine * 0.04;`, 2.25],
  sett: [`float n = 14.0, y = uv.y * n + (wn(uv, 6.0, 401.0) - 0.5) * 0.16, row = floor(y), r2 = mod(row, n), x = uv.x * 10.0 + mod(row, 2.0) * 0.5 + (hash(vec2(r2, 1.0), 402.0) - 0.5) * 0.3, id = hash(vec2(mod(floor(x), 10.0), r2), 403.0), fine = wn(uv, 70.0, 404.0); vec2 f = vec2(fract(x), fract(y)), e = min(f, 1.0 - f) * vec2(0.4, 0.286);
    float pit = smoothstep(0.59, 0.91, wn(uv, 35.0, 405.0)), chip = 0.015 * (fine - 0.5) + 0.023 * pit;
    float d = min(min(e.x, e.y), (e.x + e.y - 0.032) * 0.71) - chip, face = smoothstep(0.0, 0.033, d);
    vec3 stone = mix(vec3(0.5, 0.49, 0.49), vec3(0.7, 0.66, 0.61), id) * (0.95 + (fine - 0.5) * 0.12 - pit * 0.07);
    rgb = mix(vec3(0.39, 0.35, 0.31), stone, face);
    h = face * (0.38 + id * 0.15) + smoothstep(0.0, 0.12, d) * 0.09 + fine * 0.07 - pit * 0.085;`, 1.9],
  plank: [`float n = 11.0, y = uv.y * n, row = floor(y), f = fract(y), id = hash(vec2(row, 1.0), 411.0), grain = wn(vec2(uv.x * 0.1, uv.y), 160.0, 412.0), e = min(f, 1.0 - f), butt = abs(fract(uv.x + id) - 0.5), face = smoothstep(0.03, 0.11, e) * smoothstep(0.002, 0.006, butt), nail = (1.0 - smoothstep(0.007, 0.012, length(vec2(butt - 0.02, (f - 0.5) * 0.06))));
    rgb = mix(vec3(0.62, 0.43, 0.27), vec3(0.79, 0.6, 0.4), id) * (0.88 + (grain - 0.5) * 0.34) * mix(0.42, 1.0, face) * (1.0 - nail * 0.5); h = face * (0.6 + id * 0.15) + grain * 0.15;`, 2.8],
  macadam: [`vec2 c = cells(uv, 44.0, 421.0, 0.9); float big = wn(uv, 4.0, 422.0), mid = wn(uv, 13.0, 423.0), stone = smoothstep(0.1, 0.4, c.x) * step(0.45, c.y);
    rgb = mix(vec3(0.7, 0.6, 0.45), vec3(0.83, 0.77, 0.66), stone * 0.75) * (0.86 + big * 0.18 + (mid - 0.5) * 0.14); h = stone * (0.14 + 0.22 * big) + mid * 0.13;`, 1.9],
  ballast: [`vec2 c = cells(uv, 27.0, 431.0, 0.9); float dome = smoothstep(0.03, 0.4, c.x), oil = wn(uv, 5.0, 432.0); rgb = mix(vec3(0.25, 0.23, 0.22), mix(vec3(0.5, 0.46, 0.43), vec3(0.68, 0.63, 0.57), c.y), smoothstep(0.02, 0.16, c.x)) * (0.84 + dome * 0.16 + (oil - 0.5) * 0.16); h = dome * (0.7 + c.y * 0.3);`, 4.6],
  lime: [`float big = wn(uv, 4.0, 441.0), mid = wn(uv, 12.0, 442.0), crack = (1.0 - smoothstep(0.006, 0.02, cells(uv, 4.0, 443.0, 0.9).x)) * smoothstep(0.5, 0.7, big); rgb = mix(vec3(0.86, 0.79, 0.65), vec3(0.95, 0.91, 0.81), big) * (0.94 + (mid - 0.5) * 0.12 - crack * 0.25); h = mid * 0.4 - crack * 0.4;`, 1.6],
} as const;
export type Paving = keyof typeof BODIES;
export const PAVINGS = Object.keys(BODIES) as Paving[];
/** Softer the smoother it is laid. */
const ROUGH: Partial<Record<Paving, number>> = { asphalt: 0.86, macadam: 0.92, ballast: 0.9, plank: 0.7, basalt: 0.5, calcada: 0.5, terracotta: 0.55 };

type Sheet = { data: Uint8Array; width: number };
let stack: { map: THREE.DataArrayTexture; relief: THREE.DataArrayTexture } | undefined;
/** Every paving in one texture each for colour and relief, so a chunk can lay any four of them. */
export function pavings() {
  for (const _ of layPavings());
  return stack!;
}
export function* layPavings() {
  if (stack) return;
  const sheets: { k: Paving; map: Sheet; relief: Sheet }[] = [];
  for (const k of PAVINGS) { const s = swatch(BODIES[k][0], BODIES[k][1]); sheets.push({ k, map: s.map.image as Sheet, relief: s.relief.image as Sheet }); yield; }
  const pile = (of: "map" | "relief") => {
    const n = sheets[0][of].width, data = new Uint8Array(n * n * 4 * sheets.length), t = new THREE.DataArrayTexture(data, n, n, sheets.length);
    sheets.forEach((s, i) => { data.set(s[of].data, i * n * n * 4); if (of === "map") for (let p = 3; p < n * n * 4; p += 4) data[i * n * n * 4 + p] = (ROUGH[s.k] ?? 0.66) * 255; });
    t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
    if (of === "map") t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  const map = pile("map");
  yield;
  stack ??= { map, relief: pile("relief") };
}

const EARTHEN = /earth|dirt|soil|mud|sand|clay|gravel/;
/** What a paved cell is laid with, streets aside. */
export function pavingOf(c: TopographyCell): Paving | undefined {
  if (c.pavement === "rail" || c.track) return c.wharf ? "sett" : "ballast";
  if (c.loadingBay) return "concrete";
  if (c.waterVisual?.quay && c.surface !== "water") return c.waterVisual.quay === "plank" ? "plank" : (c.streetMaterial as Paving) ?? "sett";
  if (c.feature !== "paving" && !(c.streetMaterial && !EARTHEN.test(c.streetMaterial))) return c.earth === "lime" || c.earth === "daub" ? "lime" : c.earth === "gravel" ? "macadam" : undefined;
  return (c.streetMaterial as Paving) ?? "slab";
}
