import * as THREE from "three";
import { hash } from "./pixels";

const SIZE = 512;
type Texel = (u: number, v: number, x: number, y: number) => [number, number, number, number];
/** A tileable painted swatch: rgb is colour, and the fourth value a height the relief is taken from. */
function swatch(make: Texel, relief: number, size = SIZE) {
  const rgb = new Uint8ClampedArray(size * size * 4), high = new Float32Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [r, g, b, h] = make(x / size, y / size, x, y), i = y * size + x;
      rgb.set([r * 255, g * 255, b * 255, 255], i * 4);
      high[i] = h;
    }
  const nrm = new Uint8ClampedArray(size * size * 4), at = (x: number, y: number) => high[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * relief, dy = (at(x, y - 1) - at(x, y + 1)) * relief, n = 1 / Math.hypot(dx, dy, 1);
      nrm.set([(dx * n * 0.5 + 0.5) * 255, (dy * n * 0.5 + 0.5) * 255, (n * 0.5 + 0.5) * 255, high[y * size + x] * 255], (y * size + x) * 4);
    }
  const tex = (data: Uint8ClampedArray, srgb: boolean) => {
    const t = new THREE.DataTexture(data as Uint8ClampedArray<ArrayBuffer>, size, size, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  return { map: tex(rgb, true), relief: tex(nrm, false) };
}
/** Noise that wraps at `n` cells. */
function wrapNoise(u: number, v: number, n: number, s: number) {
  const x = u * n, y = v * n, ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy), w = (i: number) => ((i % n) + n) % n;
  const p = hash(w(ix), w(iy), s), q = hash(w(ix + 1), w(iy), s), r = hash(w(ix), w(iy + 1), s), t = hash(w(ix + 1), w(iy + 1), s);
  return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b;
}
/** Rounded cells: distance to the nearest seam, and the cell's own number. */
function cells(u: number, v: number, n: number, s: number, jitter = 0.7) {
  const x = u * n, y = v * n, ix = Math.floor(x), iy = Math.floor(y);
  let d1 = 9, d2 = 9, id = 0;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const cx = ((ix + i) % n + n) % n, cy = ((iy + j) % n + n) % n;
      const px = ix + i + 0.5 + (hash(cx, cy, s) - 0.5) * jitter, py = iy + j + 0.5 + (hash(cx, cy, s + 1) - 0.5) * jitter;
      const d = Math.hypot(x - px, y - py);
      if (d < d1) { d2 = d1; d1 = d; id = hash(cx, cy, s + 2); } else if (d < d2) d2 = d;
    }
  return { seam: d2 - d1, id };
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The ground's paints. Turf, earth and rock are near-white multipliers so each place keeps its own colour. */
export function groundSwatches() {
  const turf = swatch((u, v) => {
    const big = wrapNoise(u, v, 5, 1), mid = wrapNoise(u, v, 17, 2);
    // Short brush strokes laid at a slant, the painted-felt look of a model lawn.
    const a = wrapNoise(u + v * 0.35, v, 90, 3), b = wrapNoise(u * 0.6 - v * 0.5 + 1, v * 0.9 + u * 0.2, 60, 4);
    const blade = Math.pow(Math.max(a, 0.001), 1.6) * 0.6 + b * 0.4;
    const k = 0.74 + big * 0.18 + mid * 0.12 + (blade - 0.4) * 0.22;
    return [k * (0.96 + big * 0.1), k, k * (0.86 + (1 - big) * 0.12), 0.35 + blade * 0.5];
  }, 1.5);
  const earth = swatch((u, v) => {
    const big = wrapNoise(u, v, 4, 11), mid = wrapNoise(u, v, 13, 12), fine = wrapNoise(u, v, 70, 13);
    const peb = cells(u, v, 22, 14, 0.9), stone = peb.id > 0.8 ? smooth(0.42, 0.62, peb.seam) : 0;
    const k = 0.82 + big * 0.12 + mid * 0.08 + fine * 0.05 + stone * 0.1;
    return [k, k * (0.985 - (1 - big) * 0.03), k * (0.96 - (1 - mid) * 0.05), 0.4 + fine * 0.12 + mid * 0.2 + stone * 0.35];
  }, 2.2);
  const flags = swatch((u, v) => {
    const c = cells(u, v, 9, 21, 0.62), top = smooth(0.03, 0.2, c.seam), wear = wrapNoise(u, v, 40, 22);
    const k = (0.42 + top * 0.5) * (0.88 + c.id * 0.18) + wear * 0.05;
    return [k * (1 + (c.id - 0.5) * 0.05), k, k * (0.97 - (c.id - 0.5) * 0.08), top * 0.8 + wear * 0.12];
  }, 3.4);
  const rock = swatch((u, v) => {
    // Coursed blocks, every other row set over, with soft worn corners.
    const rows = 6, y = v * rows, row = Math.floor(y), cols = 5, x = u * cols + (row % 2) * 0.5 + hash(row, 3, 31) * 0.3;
    const cx = ((Math.floor(x) % cols) + cols) % cols, fx = x - Math.floor(x), fy = y - row, id = hash(cx, row, 32);
    const edge = Math.min(Math.min(fx, 1 - fx) * 1.5, Math.min(fy, 1 - fy)), top = smooth(0.02, 0.17, edge), wear = wrapNoise(u, v, 24, 33);
    const k = (0.5 + top * 0.42) * (0.86 + id * 0.2) + (wear - 0.5) * 0.09;
    return [k, k * (0.99 - id * 0.03), k * (0.97 - id * 0.06), top * 0.75 + wear * 0.25];
  }, 3.2);
  return { turf, earth, flags, rock };
}
/** Ripples for water, tileable. */
export const ripples = () => swatch((u, v) => {
  const h = wrapNoise(u, v, 8, 41) * 0.55 + wrapNoise(u, v, 19, 42) * 0.3 + wrapNoise(u, v, 43, 43) * 0.15;
  return [h, h, h, h];
}, 5, 256).relief;
