import * as THREE from "three";

/** Tileable painted surfaces, drawn once by the GPU: a colour, and a relief with its height in alpha. */
export type Swatch = { map: THREE.Texture; relief: THREE.Texture };
const SIZE = 512;
let painter: THREE.WebGLRenderer | undefined;
/** The renderer swatches are painted with. Without one, as in tests, they are blank. */
export const paintWith = (r: THREE.WebGLRenderer) => {
  painter = r;
  return () => { if (painter === r) painter = undefined; };
};

const TOOLS = `precision highp float; varying vec2 vUv;
  float hash(vec2 p, float s) { p = fract(p * vec2(0.1031, 0.1030) + s * 0.0713); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.31 + p.y); }
  // Noise that wraps at n cells, so every swatch tiles.
  float wn(vec2 uv, float n, float s) { vec2 p = uv * n, i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(mod(i, n), s), hash(mod(i + vec2(1.0, 0.0), n), s), f.x), mix(hash(mod(i + vec2(0.0, 1.0), n), s), hash(mod(i + 1.0, n), s), f.x), f.y); }
  // The same with its own count each way, for grain and long boards.
  float wn2(vec2 uv, vec2 n, float s) { vec2 p = uv * n, i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(mod(i, n), s), hash(mod(i + vec2(1.0, 0.0), n), s), f.x), mix(hash(mod(i + vec2(0.0, 1.0), n), s), hash(mod(i + 1.0, n), s), f.x), f.y); }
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
export function swatch(body: string, relief: number, size = SIZE, colour = true): Swatch {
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
  return { map: tex(map, size, colour), relief: tex(bump, size, false) };
}

/** The ground's paints. Turf, earth and rock are near-white multipliers so each place keeps its own colour. */
const drawn: { ground?: ReturnType<typeof paintGround>; surfaces?: ReturnType<typeof paintSurfaces> } = {};
export const groundSwatches = () => (drawn.ground ??= paintGround());
export const surfaces = () => (drawn.surfaces ??= paintSurfaces());
const paintGround = () => ({
  // Overlapping short strokes, each a lighter tip over a darker root: the felt of a model lawn.
  turf: swatch(`float big = wn(uv, 5.0, 1.0), mid = wn(uv, 17.0, 2.0), stroke = 0.0;
    for (int q = 0; q < 3; q++) { float f = float(q), n = 34.0 + f * 9.0, m = floor(n * 0.62 + 0.5); vec2 p = vec2(uv.x * n + f * 0.37, uv.y * m + f * 0.61), i = floor(p);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = i + vec2(float(x), float(y)), w = mod(c, vec2(n, m)); vec2 d = p - c - vec2(hash(w, f * 7.0 + 1.0), hash(w, f * 7.0 + 2.0)); float a = abs(d.x + d.y * (hash(w, f * 7.0 + 3.0) - 0.5) * 0.9) * 5.2, t = d.y + 0.5; if (t > 0.0 && t < 1.0 && a < 1.0 - t * 0.75) stroke = max(stroke, (1.0 - a) * (1.0 - t * 0.55) * (0.6 + hash(w, f * 7.0 + 4.0) * 0.4)); } }
    float k = 0.7 + big * 0.14 + mid * 0.12 + stroke * 0.19; rgb = vec3(k * (0.94 + big * 0.12), k, k * (0.82 + (1.0 - big) * 0.2)); h = 0.3 + stroke * 0.55;`, 1.6),
  earth: swatch(`float big = wn(uv, 4.0, 11.0), mid = wn(uv, 13.0, 12.0), fine = wn(uv, 70.0, 13.0); vec2 p = cells(uv, 22.0, 14.0, 0.9); float stone = p.y > 0.8 ? smoothstep(0.42, 0.62, p.x) : 0.0;
    float k = 0.82 + big * 0.12 + mid * 0.08 + fine * 0.05 + stone * 0.1; rgb = vec3(k, k * (0.985 - (1.0 - big) * 0.03), k * (0.96 - (1.0 - mid) * 0.05)); h = 0.4 + fine * 0.12 + mid * 0.2 + stone * 0.35;`, 2.2),
});
/**
 * Floors, each `span` units to a repeat. Near-white and quiet: the room gives the colour, and furniture
 * has to stand out against them, so nothing here strays far from its middle tone but a joint.
 */
const FLOORS = {
  boards: [5, 1.6, `float n = 12.0, y = uv.y * n, row = mod(floor(y), n), f = fract(y), x = fract(uv.x + hash(vec2(row, 1.0), 601.0)), cut = 0.36 + hash(vec2(row, 2.0), 602.0) * 0.28, id = hash(vec2(row, step(cut, x)), 603.0);
    float e = min(f, 1.0 - f) * 5.0 / n, b = min(min(x, 1.0 - x), abs(x - cut)) * 5.0, seam = smoothstep(0.002, 0.018, min(e, b)), peg = 1.0 - smoothstep(0.01, 0.024, length(vec2(b - 0.08, e - 0.08)));
    vec2 grainUV = uv + vec2(0.0, 0.014 * wn2(uv, vec2(4.0, 14.0), 606.0));
    float grain = wn2(grainUV, vec2(9.0, 170.0), 604.0), broad = wn2(grainUV, vec2(5.0, 42.0), 605.0);
    rgb = vec3(0.93 + (id - 0.5) * 0.15 + (grain - 0.5) * 0.07 + (broad - 0.5) * 0.08 - peg * 0.22) * vec3(1.0, 0.978 + id * 0.03, 0.94 + id * 0.06) * mix(vec3(0.66, 0.6, 0.56), vec3(1.0), seam); h = seam * 0.55 + grain * 0.06 - peg * 0.24;`],
  herring: [1.7, 1.3, `vec2 p = uv * 8.0; float c = floor(p.x), r = floor(p.y), k = mod(c - r, 8.0), along, across, id, g; if (k < 4.0) { along = fract(p.x) + k; across = fract(p.y); id = hash(vec2(mod(c - k, 8.0), mod(r, 8.0)), 611.0); g = wn2(uv, vec2(12.0, 160.0), 613.0); } else { k = 7.0 - k; along = fract(p.y) + k; across = fract(p.x); id = hash(vec2(mod(c, 8.0), mod(r - k, 8.0)), 612.0); g = wn2(uv, vec2(160.0, 12.0), 614.0); }
    float e = min(min(across, 1.0 - across), min(along, 4.0 - along)) * 0.21, seam = smoothstep(0.003, 0.013, e); rgb = vec3(0.94 + (id - 0.5) * 0.13 + (g - 0.5) * 0.06) * vec3(1.0, 0.985 + id * 0.02, 0.955 + id * 0.05) * mix(vec3(0.7, 0.64, 0.6), vec3(1.0), seam); h = seam * 0.5;`],
  tile: [4, 1.5, `vec2 p = uv * 8.0, i = floor(p), f = fract(p), e = min(f, 1.0 - f) * 0.5; float id = hash(i, 621.0), seam = smoothstep(0.006, 0.02, min(e.x, e.y)), cloud = wn(uv, 9.0, 622.0); rgb = vec3(0.96 + (id - 0.5) * 0.06 + (cloud - 0.5) * 0.05) * mix(vec3(0.8, 0.77, 0.73), vec3(1.0), seam); h = seam * 0.6;`],
  terracotta: [4, 1.7, `float y = uv.y * 8.0, row = floor(y), x = uv.x * 8.0 + mod(row, 2.0) * 0.5; vec2 f = vec2(fract(x), fract(y)), e = min(f, 1.0 - f) * 0.5; float id = hash(vec2(mod(floor(x), 8.0), row), 631.0), seam = smoothstep(0.008, 0.028, min(e.x, e.y)), cloud = wn(uv, 13.0, 632.0); rgb = mix(vec3(0.82, 0.8, 0.77), vec3(0.95 + (id - 0.5) * 0.12 + (cloud - 0.5) * 0.08) * vec3(1.0, 0.975 + id * 0.03, 0.95 + id * 0.05), seam); h = seam * 0.6 + cloud * 0.06;`],
  flag: [5, 2.0, `float n = 6.0, y = uv.y * n + (wn(uv, 5.0, 641.0) - 0.5) * 0.06, row = floor(y), m = 3.0 + floor(hash(vec2(mod(row, n), 1.0), 642.0) * 3.0), x = uv.x * m + hash(vec2(mod(row, n), 2.0), 643.0), id = hash(vec2(mod(floor(x), m), mod(row, n)), 644.0), big = wn(uv, 9.0, 645.0), fine = wn(uv, 70.0, 646.0); vec2 f = vec2(fract(x), fract(y)), e = min(f, 1.0 - f) * vec2(5.0 / m, 5.0 / n); float seam = smoothstep(0.008, 0.045, min(e.x, e.y) + (fine - 0.5) * 0.008);
    rgb = vec3(0.94 + (id - 0.5) * 0.13 + (big - 0.5) * 0.08 + (fine - 0.5) * 0.03) * mix(vec3(0.69, 0.65, 0.62), vec3(1.0), seam); h = seam * 0.6 + fine * 0.04;`],
  marble: [4, 0.8, `vec2 p = uv * 4.0, i = floor(p), f = fract(p), e = min(f, 1.0 - f); float dark = mod(i.x + i.y, 2.0), id = hash(i, 651.0), w = wn(uv, 7.0, 652.0) + wn(uv, 19.0, 653.0) * 0.4, vein = (1.0 - smoothstep(0.0, 0.035, abs(fract(w * 2.2 + id) - 0.5))) * 0.5, seam = smoothstep(0.003, 0.012, min(e.x, e.y)); rgb = mix(vec3(0.99, 0.97, 0.94) - vein * 0.14, vec3(0.5, 0.46, 0.48) + vein * 0.14, dark) * mix(0.8, 1.0, seam); h = seam * 0.5;`],
  mosaic: [3, 1.2, `vec2 c = cells(uv, 46.0, 661.0, 0.35), q = fract(uv * 2.0) - 0.5; float r = length(q), t = atan(q.y, q.x), motif = clamp((1.0 - smoothstep(0.015, 0.03, abs(r - 0.36))) + (1.0 - smoothstep(-0.02, 0.02, r - 0.16 - 0.07 * cos(t * 4.0))), 0.0, 1.0), seam = smoothstep(0.03, 0.17, c.x); rgb = mix(vec3(0.98, 0.96, 0.92), vec3(0.74, 0.6, 0.55), motif * 0.8) * (0.95 + c.y * 0.09) * mix(0.82, 1.0, seam); h = seam * 0.4;`],
  terrazzo: [3, 0.3, `vec2 a = cells(uv, 34.0, 671.0, 0.95), b = cells(uv, 71.0, 674.0, 0.95); float s = smoothstep(0.2, 0.3, a.x) * step(0.55, a.y), t = smoothstep(0.2, 0.3, b.x) * step(0.6, b.y); rgb = mix(vec3(0.96), mix(vec3(0.86, 0.76, 0.7), vec3(0.8, 0.81, 0.83), step(0.78, a.y)), s * 0.55); rgb = mix(rgb, vec3(0.88, 0.84, 0.79), t * 0.45); h = 0.5;`],
  lino: [4, 0.4, `vec2 p = uv * 4.0, i = floor(p), f = fract(p), e = min(f, 1.0 - f); float swirl = wn(uv + wn(uv, 6.0, 681.0) * 0.12, 14.0, 682.0); rgb = vec3(mix(0.98, 0.86, mod(i.x + i.y, 2.0)) + (swirl - 0.5) * 0.07) * mix(0.93, 1.0, smoothstep(0.002, 0.01, min(e.x, e.y))); h = 0.5;`],
  tatami: [4, 1.0, `float y = uv.y * 4.0, row = floor(y), x = uv.x * 2.0 + mod(row, 2.0) * 0.5, id = hash(vec2(mod(floor(x), 2.0), row), 691.0); vec2 f = vec2(fract(x), fract(y)); float edge = min(f.y, 1.0 - f.y), end = min(f.x, 1.0 - f.x) * 2.0, cloth = 1.0 - smoothstep(0.026, 0.034, edge), rib = sin(uv.x * 6.2831853 * 84.0) * 0.5 + 0.5, straw = wn2(uv, vec2(18.0, 190.0), 692.0);
    rgb = mix(vec3(0.95 + (id - 0.5) * 0.06 + (rib - 0.5) * 0.03 + (straw - 0.5) * 0.06), vec3(0.6, 0.62, 0.5), cloth) * mix(0.74, 1.0, smoothstep(0.004, 0.014, min(edge, end))); h = 0.5 + cloth * 0.2 + rib * 0.06;`],
  weave: [2, 1.2, `vec2 p = uv * 24.0, i = floor(p), f = fract(p) - 0.5; float over = mod(i.x + i.y, 2.0), a = over > 0.5 ? f.y : f.x, id = hash(i, 701.0), round = sqrt(max(0.0, 1.0 - a * a * 3.4)); rgb = vec3(0.86 + round * 0.1 + (id - 0.5) * 0.07); h = round * 0.6;`],
  earth: [6, 1.6, `float big = wn(uv, 5.0, 711.0), mid = wn(uv, 15.0, 712.0), fine = wn(uv, 90.0, 713.0), crack = (1.0 - smoothstep(0.0, 0.02, cells(uv + (mid - 0.5) * 0.05, 7.0, 714.0, 0.9).x)) * smoothstep(0.55, 0.75, big);
    float dust = smoothstep(0.29, 0.71, big + 0.2 * (mid - 0.5)), grit = smoothstep(0.71, 0.92, fine) * dust;
    float sweep = wn2(uv + 0.016 * big, vec2(12.0, 140.0), 716.0);
    rgb = mix(vec3(0.84, 0.795, 0.765), vec3(0.99, 0.975, 0.93), dust) + (mid - 0.5) * 0.096 + (sweep - 0.5) * 0.05 + grit * 0.085 - crack * 0.14;
    h = big * 0.39 + mid * 0.27 + sweep * 0.05 + grit * 0.16 - crack * 0.25;`],
  lime: [6, 0.9, `float big = wn(uv, 4.0, 721.0), mid = wn(uv, 13.0, 722.0), sweep = sin((uv.y * 9.0 + wn(uv, 4.0, 723.0) * 3.0) * 6.2831853) * 0.5 + 0.5; rgb = vec3(0.95 + (big - 0.5) * 0.06 + (mid - 0.5) * 0.04 + (sweep - 0.5) * 0.02); h = big * 0.4 + sweep * 0.12;`],
  rushes: [5, 1.15, `float top = 0.0, tone = 0.5, bed = wn(uv, 4.0, 737.0), dust = wn(uv, 31.0, 738.0);
    for (int q = 0; q < 2; q++) { float n = 14.0 + float(q) * 9.0; vec2 p = uv * n, i = floor(p);
      for (int v = -1; v <= 1; v++) for (int u = -1; u <= 1; u++) {
        vec2 c = i + vec2(float(u), float(v)), w = mod(c, n), d = p - c - vec2(hash(w, 731.0), hash(w, 732.0));
        float a = wn((w + 0.5) / n, 4.0, 739.0) * 4.0 + (hash(w, 733.0 + float(q)) - 0.5) * 1.45, l = abs(d.x * cos(a) + d.y * sin(a)), s = abs(d.y * cos(a) - d.x * sin(a));
        float k = (1.0 - smoothstep(0.02, 0.09, s)) * (1.0 - smoothstep(0.51, 0.84, l));
        if (k > top) { top = k; tone = hash(w, 736.0); }
      }
    }
    float reed = top * smoothstep(0.23, 0.74, bed + (dust - 0.5) * 0.18);
    rgb = vec3(0.82 + (bed - 0.5) * 0.16 + (dust - 0.5) * 0.08) * vec3(1.0, 0.97, 0.92) + reed * vec3(0.22, 0.2, 0.14) * (0.32 + tone); h = bed * 0.32 + dust * 0.11 + reed * 0.14;`],
  wool: [2, 0.8, `float pile = wn(uv, 120.0, 741.0), soft = wn(uv, 9.0, 742.0); rgb = vec3(0.95 + (pile - 0.5) * 0.09 + (soft - 0.5) * 0.04); h = pile;`],
  brick: [4, 1.8, `float y = uv.y * 16.0, row = floor(y), x = uv.x * 8.0 + mod(row, 2.0) * 0.5, id = hash(vec2(mod(floor(x), 8.0), row), 751.0), wear = wn(uv, 30.0, 752.0); vec2 f = vec2(fract(x), fract(y)), e = min(f, 1.0 - f) * vec2(0.5, 0.25); float seam = smoothstep(0.006, 0.022, min(e.x, e.y)); rgb = mix(vec3(0.84, 0.8, 0.76), vec3(0.94 + (id - 0.5) * 0.14 + (wear - 0.5) * 0.06), seam); h = seam * 0.6;`],
  hexes: [3, 0.6, `vec2 p = uv * vec2(4.0, 2.0); p.y *= 1.0; vec2 a = fract(p) - 0.5, b = fract(p + 0.5) - 0.5, q = dot(a * vec2(1.0, 1.7), a * vec2(1.0, 1.7)) < dot(b * vec2(1.0, 1.7), b * vec2(1.0, 1.7)) ? a : b; q = abs(q); float d = max(q.x * 1.0, q.x * 0.5 + q.y * 0.9); rgb = d < 0.14 ? vec3(0.62, 0.12, 0.08) : d < 0.24 ? vec3(0.9, 0.42, 0.12) : d < 0.35 ? vec3(0.36, 0.16, 0.1) : d < 0.42 ? vec3(0.9, 0.42, 0.12) : vec3(0.5, 0.1, 0.08); rgb *= 0.94 + wn(uv, 110.0, 761.0) * 0.12; h = 0.5;`],
} as const;
export type Floor = keyof typeof FLOORS;
const laid = new Map<Floor, Swatch & { scale: number }>();
export function floorSwatch(k: Floor) {
  let f = laid.get(k);
  if (!f) { const [span, relief, body] = FLOORS[k]; laid.set(k, (f = { ...swatch(body, relief), scale: 1 / span })); f.map.anisotropy = f.relief.anisotropy = 8; }
  return f;
}
/** Sawn boards, lime plaster and woven wool: near-white, to be laid over a piece's own colour. */
const paintSurfaces = () => ({
  wood: swatch(`float y = uv.y + (wn(uv, 4.0, 71.0) - 0.5) * 0.05, ring = sin((y * 11.0 + wn(uv, 3.0, 72.0) * 5.0) * 6.2831853) * 0.5 + 0.5, fibre = wn2(vec2(uv.x, y), vec2(8.0, 128.0), 73.0); vec2 q = uv - vec2(0.31, 0.63); float knot = exp(-(q.x * q.x * 90.0 + q.y * q.y * 900.0)), k = 0.8 + ring * 0.105 + (fibre - 0.5) * 0.265 - knot * (0.19 + 0.115 * sin(knot * 24.0));
    rgb = k * vec3(1.02, 0.98, 0.92); h = 0.4 + ring * 0.25 + fibre * 0.3 - knot * 0.4;`, 1.6),
  plaster: swatch(`float big = wn(uv, 5.0, 81.0), mid = wn(uv, 14.0, 82.0), fine = wn(uv, 60.0, 83.0), lime = smoothstep(0.48, 0.55, mid + 0.15 * (fine - 0.5)), pits = smoothstep(0.75, 0.95, fine) * (1.0 - lime);
    rgb = vec3(1.0, 0.99, 0.965) * (0.89 + (big - 0.5) * 0.16 + lime * 0.052 + (fine - 0.5) * 0.07 - pits * 0.13);
    h = big * 0.3 + mid * 0.31 + lime * 0.08 + fine * 0.15 - pits * 0.21;`, 1.8),
  wool: swatch(`vec2 p = uv * 72.0, i = floor(p), f = fract(p) - 0.5; float over = mod(i.x + i.y, 2.0); h = over > 0.5 ? 1.0 - f.y * f.y * 4.0 : 1.0 - f.x * f.x * 4.0; rgb = vec3(0.74 + h * 0.22 + (hash(i, 91.0) - 0.5) * 0.12);`, 1.4),
});
/** Combed straw: long strands lying down the roof. */
export const straw = () => swatch(`float top = 0.0, tone = 0.5; for (int q = 0; q < 4; q++) { float f = float(q), n = 46.0 + f * 14.0, x = uv.x * n + f * 0.31, cx = mod(floor(x), n), len = 3.0 + mod(cx, 3.0), y = uv.y * len + hash(vec2(cx, f), 51.0), cy = mod(floor(y), len), s = (1.0 - abs(fract(x) - 0.5) * 2.0) * (0.55 + hash(vec2(cx, cy), 52.0 + f) * 0.45); if (s > top) { top = s; tone = hash(vec2(cx, cy), 60.0 + f); } }
  float k = 0.5 + top * 0.36 + (tone - 0.5) * 0.26 + (wn(uv, 5.0, 61.0) - 0.5) * 0.16; rgb = k * vec3(1.03, 0.97 - (tone - 0.5) * 0.06, 0.86 - (tone - 0.5) * 0.12); h = top;`, 2.6);
/** Ripples for water. */
export const ripples = () => swatch(`h = wn(uv, 8.0, 41.0) * 0.55 + wn(uv, 19.0, 42.0) * 0.3 + wn(uv, 43.0, 43.0) * 0.15; rgb = vec3(h);`, 5, 256).relief;

/** Three water patterns in one: a lace of bubbles, the net of light on a bed, and broad soft blots. */
export const froth = () => swatch(`vec2 w = uv + (vec2(wn(uv, 7.0, 101.0), wn(uv, 7.0, 102.0)) - 0.5) * 0.09; vec2 a = cells(w, 8.0, 103.0, 0.95), b = cells(uv, 19.0, 106.0, 0.95), n = cells(w, 7.0, 109.0, 0.9);
  float lace = max(1.0 - smoothstep(0.0, 0.3, a.x), (1.0 - smoothstep(0.0, 0.26, b.x)) * 0.72), net = exp(-n.x * 5.5), blot = clamp((wn(uv, 5.0, 111.0) * 0.52 + wn(uv, 11.0, 112.0) * 0.3 + wn(uv, 27.0, 113.0) * 0.18 - 0.5) * 1.75 + 0.5, 0.0, 1.0);
  rgb = vec3(lace, net, blot); h = blot;`, 1, 512, false).map;
/** What walls are made of: near-white, each `span` world units across, so the colour comes from the place. */
export const walls = {
  brick: () => swatch(`float n = 12.0, y = uv.y * n, row = floor(y), x = uv.x * 6.0 + mod(row, 2.0) * 0.5, cx = mod(floor(x), 6.0), id = hash(vec2(cx, row), 201.0), wear = wn(uv, 40.0, 202.0); vec2 f = vec2(fract(x), fract(y)), e = min(f, 1.0 - f) * vec2(0.333, 0.1667); float chip = smoothstep(0.5, 0.94, wear) * 0.014;
    float d = min(e.x, e.y) - chip, face = smoothstep(0.004, 0.02, d);
    rgb = mix(vec3(1.10, 1.06, 0.98) * (0.85 + wear * 0.16), vec3(0.84 + id * 0.25) * vec3(1.0, 0.96 + id * 0.05, 0.93 + id * 0.08) * (0.92 + wear * 0.14), face); h = face * (0.46 + id * 0.15) + wear * 0.1;`, 2.6),
  ashlar: () => swatch(`float n = 6.0, y = uv.y * n, row = floor(y), shift = hash(vec2(row, 1.0), 211.0) * 0.6, x = uv.x * 3.0 + mod(row, 2.0) * 0.5 + shift, cx = mod(floor(x), 3.0), id = hash(vec2(cx, row), 212.0), big = wn(uv, 7.0, 213.0), fine = wn(uv, 46.0, 214.0); vec2 f = vec2(fract(x), fract(y)), e = min(f, 1.0 - f) * vec2(0.8, 0.4); float spall = smoothstep(0.58, 0.9, fine + 0.16 * (big - 0.5));
    float d = min(e.x, e.y) - 0.024 * spall, face = smoothstep(0.002, 0.046, d);
    float chisel = wn2(vec2(uv.x + 0.5 * uv.y, uv.y), vec2(96.0, 12.0), 215.0) - 0.5;
    rgb = vec3(0.86 + id * 0.24) * vec3(1.0, 0.985, 0.95 + id * 0.05) * (0.93 + big * 0.12 + (fine - 0.5) * 0.08) * mix(0.59, 1.0, smoothstep(0.002, 0.022, d)) + chisel * 0.045; h = face * (0.62 + id * 0.12) + fine * 0.1 + chisel * 0.085;`, 3.6),
  rubble: () => swatch(`vec2 w = uv + (vec2(wn(uv, 9.0, 221.0), wn(uv, 9.0, 222.0)) - 0.5) * 0.05, c = cells(vec2(w.x, w.y), 9.0, 223.0, 0.75); float dome = smoothstep(0.02, 0.42, c.x), wear = wn(uv, 44.0, 226.0), gap = smoothstep(0.03, 0.13, c.x);
    rgb = mix(vec3(0.62, 0.57, 0.5), vec3(0.78 + c.y * 0.42) * vec3(1.0, 0.97 + c.y * 0.03, 0.9 + c.y * 0.1) * (0.92 + wear * 0.14), gap) * (0.82 + dome * 0.22); h = dome * 0.85 + wear * 0.12;`, 3.8),
  boards: () => swatch(`float n = 9.0, y = uv.y * n, row = floor(y), f = fract(y), id = hash(vec2(row, 1.0), 231.0), end = abs(fract(uv.x + id) - 0.5);
    float radius = length(vec2((fract(uv.x + id + 0.36) - 0.5) * 10.0, (f - 0.51) * 2.5));
    float knot = (1.0 - smoothstep(0.0, 0.88, radius)) * step(0.45, id);
    float grain = wn2(uv + vec2(0.0, (f - 0.51) * knot * 0.19 + 0.012 * wn(uv, 4.0, 233.0)), vec2(9.0, 128.0), 232.0);
    float butt = 1.0 - smoothstep(0.0, 0.006, end);
    rgb = vec3(0.86 + id * 0.18 + (grain - 0.5) * 0.19 - knot * (0.21 + 0.1 * sin(21.0 * radius))) * mix(0.56, 1.0, smoothstep(0.0, 0.19, f)) * (1.0 - butt * 0.26);
    h = (1.0 - f) * 0.66 + grain * 0.13 - butt * 0.23 - knot * 0.17;`, 3.2),
  planks: () => swatch(`float n = 8.0, x = uv.x * n + (wn(uv, 4.0, 241.0) - 0.5) * 0.12, col = floor(x), f = fract(x), id = hash(vec2(mod(col, n), 1.0), 242.0), grain = wn2(uv, vec2(110.0, 10.0), 243.0), e = min(f, 1.0 - f); float knot = (1.0 - smoothstep(0.0, 0.03, length(vec2((f - 0.5) / n, fract(uv.y - id + 0.5) - 0.5) * vec2(1.6, 0.8)) - 0.006)); rgb = vec3(0.84 + id * 0.26 + (grain - 0.5) * 0.24) * mix(0.4, 1.0, smoothstep(0.01, 0.09, e)) * (1.0 - knot * 0.3); h = smoothstep(0.0, 0.14, e) * 0.75 + grain * 0.16;`, 3.0),
  logs: () => swatch(`float n = 7.0, y = uv.y * n, row = floor(y), f = fract(y) - 0.5, id = hash(vec2(row, 1.0), 251.0), grain = wn(vec2(uv.x * 0.2, uv.y), 100.0, 252.0), round = sqrt(max(0.0, 1.0 - f * f * 3.9)); rgb = vec3(0.8 + id * 0.24 + (grain - 0.5) * 0.2) * mix(0.34, 1.0, round); h = round * 0.9 + grain * 0.06;`, 4.0),
  mud: () => swatch(`float big = wn(uv, 4.0, 261.0), mid = wn(uv, 11.0, 262.0), fine = wn(uv, 54.0, 263.0), sweep = sin((uv.y * 7.0 + wn(uv, 3.0, 264.0) * 2.4) * 6.2831853) * 0.5 + 0.5, crack = 1.0 - smoothstep(0.0, 0.035, cells(uv + (mid - 0.5) * 0.06, 5.0, 265.0, 0.9).x); vec2 p = uv * 60.0, i = floor(p), o = fract(p) - 0.5; float s = hash(i, 268.0), straw = s > 0.86 ? (1.0 - smoothstep(0.0, 0.13, abs(o.x * cos(s * 90.0) + o.y * sin(s * 90.0)))) * step(abs(o.y), 0.44) : 0.0;
    float k = 0.86 + big * 0.14 + (mid - 0.5) * 0.12 + sweep * 0.045 - crack * 0.16 * step(0.5, big); rgb = vec3(k) * vec3(1.0, 0.985, 0.95) + straw * 0.12; h = big * 0.35 + mid * 0.35 + sweep * 0.16 - crack * 0.25 + fine * 0.1;`, 2.2),
  reed: () => swatch(`float n = 34.0, x = uv.x * n + (wn(uv, 5.0, 271.0) - 0.5) * 0.8, id = hash(vec2(mod(floor(x), n), 1.0), 272.0), f = fract(x) - 0.5, round = sqrt(max(0.0, 1.0 - f * f * 3.8)), row = fract(uv.y * 3.0 + 0.5 + 0.04 * sin(uv.x * 12.56637)) - 0.5;
    float tie = 1.0 - smoothstep(0.012, 0.023, abs(abs(row) - 0.024));
    float twist = cos(x * 3.14159) * sign(row), cord = tie * smoothstep(-0.55, 0.2, twist);
    float node = 1.0 - smoothstep(0.012, 0.025, abs(fract(uv.y * 4.0 + id) - 0.5));
    rgb = vec3(0.79 + id * 0.29 - node * 0.12) * mix(0.55, 1.0, round) * vec3(1.0, 0.98 - id * 0.03, 0.9 - id * 0.06);
    rgb = mix(rgb, vec3(0.66, 0.52, 0.39) * (0.9 + 0.24 * twist), cord); h = round * 0.58 + cord * 0.28 + node * 0.09;`, 2.6),
  cloth: () => swatch(`float fold = sin((uv.x * 5.0 + wn(uv, 3.0, 281.0) * 0.8) * 6.2831853) * 0.5 + 0.5, weave = sin(uv.x * 804.24772) * sin(uv.y * 804.24772), seam = (1.0 - smoothstep(0.0, 0.012, abs(fract(uv.x * 2.0) - 0.5))); rgb = vec3(0.84 + fold * 0.18 + weave * 0.02 - seam * 0.2); h = fold * 0.5 - seam * 0.2;`, 1.8),
};
