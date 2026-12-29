import * as THREE from "three";

/** Tileable painted surfaces, drawn once by the GPU: a colour, and a relief with its height in alpha. */
export type Swatch = { map: THREE.Texture; relief: THREE.Texture };
const SIZE = 512;
let painter: THREE.WebGLRenderer | undefined;
/** The renderer swatches are painted with. Without one, as in tests, they are blank. */
export const paintWith = (r: THREE.WebGLRenderer) => { painter = r; };

const TOOLS = `precision highp float; varying vec2 vUv;
  float hash(vec2 p, float s) { p = fract(p * vec2(0.1031, 0.1030) + s * 0.0713); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.31 + p.y); }
  // Noise that wraps at n cells, so every swatch tiles.
  float wn(vec2 uv, float n, float s) { vec2 p = uv * n, i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(mod(i, n), s), hash(mod(i + vec2(1.0, 0.0), n), s), f.x), mix(hash(mod(i + vec2(0.0, 1.0), n), s), hash(mod(i + 1.0, n), s), f.x), f.y); }
  // Distance to the seam between rounded cells, and the cell's own number.
  vec2 cells(vec2 uv, float n, float s, float j) { vec2 p = uv * n, i = floor(p); float a = 9.0, b = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = i + vec2(float(x), float(y)), m = mod(c, n); vec2 q = c + 0.5 + (vec2(hash(m, s), hash(m, s + 1.0)) - 0.5) * j; float d = distance(p, q); if (d < a) { b = a; a = d; id = hash(m, s + 2.0); } else if (d < b) b = d; } return vec2(b - a, id); }
`;
const VERT = "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }";
function tex(data: Uint8Array, size: number, srgb: boolean) {
  const t = new THREE.DataTexture(data as Uint8Array<ArrayBuffer>, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
/** `body` sets `rgb` and a height `h` from `uv`. The pixels are read back so they outlive the renderer. */
function swatch(body: string, relief: number, size = SIZE): Swatch {
  if (!painter) return { map: tex(new Uint8Array([255, 255, 255, 255]), 1, true), relief: tex(new Uint8Array([128, 128, 255, 128]), 1, false) };
  const scene = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)));
  sheet.frustumCulled = false;
  scene.add(sheet);
  const draw = `void paint(vec2 uv, out vec3 rgb, out float h) { rgb = vec3(1.0); h = 0.5; ${body} }`;
  const pass = (main: string) => {
    const target = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false }), mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: `${TOOLS}${draw} void main() { vec3 c; float h; ${main} }`, depthTest: false, depthWrite: false, toneMapped: false }), out = new Uint8Array(size * size * 4), was = painter!.getRenderTarget();
    sheet.material = mat;
    painter!.setRenderTarget(target);
    painter!.render(scene, eye);
    painter!.readRenderTargetPixels(target, 0, 0, size, size, out);
    painter!.setRenderTarget(was);
    target.dispose();
    mat.dispose();
    return out;
  };
  const e = (1 / size).toFixed(6), k = relief.toFixed(3);
  const map = pass("paint(vUv, c, h); gl_FragColor = vec4(c, 1.0);");
  const bump = pass(`float l, r, d, u; paint(vUv, c, h); paint(vUv - vec2(${e}, 0.0), c, l); paint(vUv + vec2(${e}, 0.0), c, r); paint(vUv - vec2(0.0, ${e}), c, d); paint(vUv + vec2(0.0, ${e}), c, u); gl_FragColor = vec4(normalize(vec3((l - r) * ${k}, (d - u) * ${k}, 1.0)) * 0.5 + 0.5, h);`);
  sheet.geometry.dispose();
  return { map: tex(map, size, true), relief: tex(bump, size, false) };
}

/** The ground's paints. Turf, earth and rock are near-white multipliers so each place keeps its own colour. */
export const groundSwatches = () => ({
  // Overlapping short strokes, each a lighter tip over a darker root: the felt of a model lawn.
  turf: swatch(`float big = wn(uv, 5.0, 1.0), mid = wn(uv, 17.0, 2.0), stroke = 0.0;
    for (int q = 0; q < 3; q++) { float f = float(q), n = 34.0 + f * 9.0, m = floor(n * 0.62 + 0.5); vec2 p = vec2(uv.x * n + f * 0.37, uv.y * m + f * 0.61), i = floor(p);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = i + vec2(float(x), float(y)), w = mod(c, vec2(n, m)); vec2 d = p - c - vec2(hash(w, f * 7.0 + 1.0), hash(w, f * 7.0 + 2.0)); float a = abs(d.x + d.y * (hash(w, f * 7.0 + 3.0) - 0.5) * 0.9) * 5.2, t = d.y + 0.5; if (t > 0.0 && t < 1.0 && a < 1.0 - t * 0.75) stroke = max(stroke, (1.0 - a) * (1.0 - t * 0.55) * (0.6 + hash(w, f * 7.0 + 4.0) * 0.4)); } }
    float k = 0.7 + big * 0.14 + mid * 0.12 + stroke * 0.19; rgb = vec3(k * (0.94 + big * 0.12), k, k * (0.82 + (1.0 - big) * 0.2)); h = 0.3 + stroke * 0.55;`, 1.6),
  earth: swatch(`float big = wn(uv, 4.0, 11.0), mid = wn(uv, 13.0, 12.0), fine = wn(uv, 70.0, 13.0); vec2 p = cells(uv, 22.0, 14.0, 0.9); float stone = p.y > 0.8 ? smoothstep(0.42, 0.62, p.x) : 0.0;
    float k = 0.82 + big * 0.12 + mid * 0.08 + fine * 0.05 + stone * 0.1; rgb = vec3(k, k * (0.985 - (1.0 - big) * 0.03), k * (0.96 - (1.0 - mid) * 0.05)); h = 0.4 + fine * 0.12 + mid * 0.2 + stone * 0.35;`, 2.2),
  // Domed setts bedded in sandy mortar, a little moss in the joints.
  flags: swatch(`vec2 c = cells(uv, 13.0, 21.0, 0.5); float top = smoothstep(0.04, 0.3, c.x), wear = wn(uv, 40.0, 22.0), moss = smoothstep(0.5, 0.75, wn(uv, 7.0, 23.0)) * 0.5, k = 0.72 + c.y * 0.24 + wear * 0.08 + top * 0.06, j = 0.5 + wear * 0.12;
    rgb = mix(j * vec3(1.02 - moss * 0.35, 0.94 + moss * 0.1, 0.78 - moss * 0.3), k * vec3(1.0 + (c.y - 0.5) * 0.09, 1.0, 0.98 - (c.y - 0.5) * 0.12), smoothstep(0.03, 0.15, c.x)); h = top * 0.85 + wear * 0.1;`, 3.2),
  // Rough courses of rounded stone, every other row set over.
  rock: swatch(`float wob = (wn(uv, 6.0, 34.0) - 0.5) * 0.3, y = uv.y * 5.0 + wob, row = floor(y), rw = mod(row, 5.0), x = uv.x * 4.0 + mod(rw, 2.0) * 0.5 + hash(vec2(rw, 3.0), 31.0) * 0.3 + wob * 0.6, cx = mod(floor(x), 4.0), id = hash(vec2(cx, rw), 32.0), wear = wn(uv, 24.0, 33.0);
    vec2 e = min(vec2(min(fract(x), 1.0 - fract(x)) * 1.5, min(fract(y), 1.0 - fract(y))) * 2.6, 1.0); e = sqrt(max(vec2(0.0), 1.0 - (1.0 - e) * (1.0 - e))); float dome = e.x * e.y, k = (0.4 + smoothstep(0.02, 0.3, dome) * 0.5) * (0.84 + id * 0.26) + (wear - 0.5) * 0.12;
    rgb = k * vec3(1.02 + (id - 0.5) * 0.1, 0.98 - id * 0.04, 0.95 - id * 0.1); h = dome * 0.8 + wear * 0.2;`, 3.4),
});
/** Sawn boards, lime plaster and woven wool: near-white, to be laid over a piece's own colour. */
export const surfaces = () => ({
  wood: swatch(`float y = uv.y + (wn(uv, 4.0, 71.0) - 0.5) * 0.05, ring = sin((y * 11.0 + wn(uv, 3.0, 72.0) * 5.0) * 6.2831853) * 0.5 + 0.5, fibre = wn(vec2(uv.x * 0.0625, y), 128.0, 73.0); vec2 q = uv - vec2(0.31, 0.63); float knot = exp(-(q.x * q.x * 90.0 + q.y * q.y * 900.0)), k = 0.79 + ring * 0.1 + (fibre - 0.5) * 0.2 - knot * 0.15;
    rgb = k * vec3(1.02, 0.98, 0.92); h = 0.4 + ring * 0.25 + fibre * 0.3 - knot * 0.4;`, 1.6),
  plaster: swatch(`float big = wn(uv, 5.0, 81.0), mid = wn(uv, 14.0, 82.0), fine = wn(uv, 60.0, 83.0), k = 0.86 + big * 0.12 + (mid - 0.5) * 0.1 + (fine - 0.5) * 0.05; rgb = k * vec3(1.0, 0.99, 0.965); h = big * 0.3 + mid * 0.5 + fine * 0.2;`, 1.8),
  wool: swatch(`vec2 p = uv * 72.0, i = floor(p), f = fract(p) - 0.5; float over = mod(i.x + i.y, 2.0); h = over > 0.5 ? 1.0 - f.y * f.y * 4.0 : 1.0 - f.x * f.x * 4.0; rgb = vec3(0.74 + h * 0.22 + (hash(i, 91.0) - 0.5) * 0.12);`, 1.4),
});
/** Combed straw: long strands lying down the roof. */
export const straw = () => swatch(`float top = 0.0, tone = 0.5; for (int q = 0; q < 4; q++) { float f = float(q), n = 46.0 + f * 14.0, x = uv.x * n + f * 0.31, cx = mod(floor(x), n), len = 3.0 + mod(cx, 3.0), y = uv.y * len + hash(vec2(cx, f), 51.0), cy = mod(floor(y), len), s = (1.0 - abs(fract(x) - 0.5) * 2.0) * (0.55 + hash(vec2(cx, cy), 52.0 + f) * 0.45); if (s > top) { top = s; tone = hash(vec2(cx, cy), 60.0 + f); } }
  float k = 0.5 + top * 0.36 + (tone - 0.5) * 0.26 + (wn(uv, 5.0, 61.0) - 0.5) * 0.16; rgb = k * vec3(1.03, 0.97 - (tone - 0.5) * 0.06, 0.86 - (tone - 0.5) * 0.12); h = top;`, 2.6);
/** Ripples for water. */
export const ripples = () => swatch(`h = wn(uv, 8.0, 41.0) * 0.55 + wn(uv, 19.0, 42.0) * 0.3 + wn(uv, 43.0, 43.0) * 0.15; rgb = vec3(h);`, 5, 256).relief;
