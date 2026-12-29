import * as THREE from "three";

/** A sprite read back to the CPU, with the pixel art's own colours. */
export type Pixels = { w: number; h: number; data: Uint8ClampedArray };
type Frame = { source: { image: CanvasImageSource }; cutX: number; cutY: number; cutWidth: number; cutHeight: number; x: number; y: number; width: number; height: number };

export function readFrame(f: Frame): Pixels {
  const c = document.createElement("canvas");
  c.width = f.width;
  c.height = f.height;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, f.x || 0, f.y || 0, f.cutWidth, f.cutHeight);
  return { w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
}
export const alphaAt = (p: Pixels, x: number, y: number) => (x < 0 || y < 0 || x >= p.w || y >= p.h ? 0 : p.data[(y * p.w + x) * 4 + 3]);
export function crop(p: Pixels, x0: number, y0: number, x1: number, y1: number): Pixels {
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0), data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sx = Math.min(p.w - 1, Math.max(0, x0 + x)), sy = Math.min(p.h - 1, Math.max(0, y0 + y));
      data.set(p.data.subarray((sy * p.w + sx) * 4, (sy * p.w + sx) * 4 + 4), (y * w + x) * 4);
    }
  return { w, h, data };
}
/** Opaque bounds. */
export function bounds(p: Pixels) {
  let l = p.w, r = -1, t = p.h, b = -1;
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++)
      if (p.data[(y * p.w + x) * 4 + 3] > 100) {
        if (x < l) l = x;
        if (x > r) r = x;
        if (y < t) t = y;
        if (y > b) b = y;
      }
  return { l, r: r + 1, t, b: b + 1 };
}
/** The opaque span of a row. */
export function span(p: Pixels, y: number): [number, number] | undefined {
  let l = -1, r = -1;
  for (let x = 0; x < p.w; x++)
    if (alphaAt(p, x, y) > 100) {
      if (l < 0) l = x;
      r = x;
    }
  return l < 0 ? undefined : [l, r + 1];
}
/** Transparent pixels take the nearest opaque colour, so a filtered edge never fringes dark. */
export function bleed(p: Pixels, opaque = true): Pixels {
  const data = new Uint8ClampedArray(p.data), done = new Uint8Array(p.w * p.h);
  let edge: number[] = [];
  for (let i = 0; i < done.length; i++) if (data[i * 4 + 3] > 100) { done[i] = 1; edge.push(i); }
  if (!edge.length) return p;
  while (edge.length) {
    const next: number[] = [];
    for (const i of edge) {
      const x = i % p.w, y = (i / p.w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, n = ny * p.w + nx;
        if (nx < 0 || ny < 0 || nx >= p.w || ny >= p.h || done[n]) continue;
        done[n] = 1;
        data[n * 4] = data[i * 4]; data[n * 4 + 1] = data[i * 4 + 1]; data[n * 4 + 2] = data[i * 4 + 2];
        next.push(n);
      }
    }
    edge = next;
  }
  if (opaque) for (let i = 3; i < data.length; i += 4) data[i] = 255;
  return { w: p.w, h: p.h, data };
}
/** Drops the dark line pixel art is outlined in, letting the paint inside it run to the edge. */
export function unline(p: Pixels, deep = 2): Pixels {
  const out = { w: p.w, h: p.h, data: new Uint8ClampedArray(p.data) }, solid = (x: number, y: number) => alphaAt(p, x, y) > 100, drop: number[] = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const i = (y * p.w + x) * 4;
    if (p.data[i + 3] <= 100 || p.data[i] * 0.3 + p.data[i + 1] * 0.59 + p.data[i + 2] * 0.11 > 74) continue;
    let edge = false;
    for (let d = 1; d <= deep && !edge; d++) edge = !solid(x - d, y) || !solid(x + d, y) || !solid(x, y - d) || !solid(x, y + d);
    if (edge) drop.push(i);
  }
  for (const i of drop) out.data[i + 3] = 0;
  const filled = bleed(out);
  for (let i = 3; i < filled.data.length; i += 4) filled.data[i] = p.data[i];
  return filled;
}
/** Scale2x: keeps drawn edges and rounds their steps. */
function scale2x(p: Pixels): Pixels {
  const src = new Uint32Array(p.data.buffer, p.data.byteOffset, p.w * p.h), W = p.w * 2;
  const data = new Uint8ClampedArray(p.w * p.h * 16), out = new Uint32Array(data.buffer);
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      const i = y * p.w + x, e = src[i];
      const b = y ? src[i - p.w] : e, h = y < p.h - 1 ? src[i + p.w] : e, d = x ? src[i - 1] : e, f = x < p.w - 1 ? src[i + 1] : e;
      const o = y * 2 * W + x * 2, k = b !== h && d !== f;
      out[o] = k && d === b ? d : e;
      out[o + 1] = k && b === f ? f : e;
      out[o + W] = k && d === h ? d : e;
      out[o + W + 1] = k && h === f ? f : e;
    }
  return { w: W, h: p.h * 2, data };
}
const canvasOf = (p: Pixels) => {
  const c = document.createElement("canvas");
  c.width = p.w;
  c.height = p.h;
  c.getContext("2d")!.putImageData(new ImageData(p.data as Uint8ClampedArray<ArrayBuffer>, p.w, p.h), 0, 0);
  return c;
};
/** Pixel art redrawn four times finer with soft edges: paint at a model's scale. */
export function painted(p: Pixels): HTMLCanvasElement {
  const big = canvasOf(scale2x(scale2x(p))), out = document.createElement("canvas");
  out.width = big.width;
  out.height = big.height;
  const g = out.getContext("2d")!;
  g.filter = "blur(1.1px)";
  g.drawImage(big, 0, 0);
  g.filter = "none";
  g.globalAlpha = 0.35;
  g.drawImage(big, 0, 0);
  return out;
}
export function paintTexture(c: HTMLCanvasElement, repeat = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** Relief read from brightness: mortar, tile joints and thatch lines catch the light. Twice the drawing's size is enough. */
export function reliefTexture(p: Pixels, strength = 1.4) {
  const { w, h, data } = scale2x(p), lum = new Float32Array(w * h), out = new Uint8ClampedArray(w * h * 4);
  for (let i = 0, k = 0; i < lum.length; i++, k += 4) lum[i] = (data[k] * 0.3 + data[k + 1] * 0.59 + data[k + 2] * 0.11) / 255;
  for (let y = 0; y < h; y++) {
    const up = Math.max(0, y - 1) * w, down = Math.min(h - 1, y + 1) * w, row = y * w;
    for (let x = 0; x < w; x++) {
      const dx = (lum[row + Math.max(0, x - 1)] - lum[row + Math.min(w - 1, x + 1)]) * strength, dy = (lum[down + x] - lum[up + x]) * strength, n = 127.5 / Math.sqrt(dx * dx + dy * dy + 1), i = (row + x) * 4;
      out[i] = dx * n + 127.5;
      out[i + 1] = 127.5 - dy * n;
      out[i + 2] = n + 127.5;
      out[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(out as Uint8ClampedArray<ArrayBuffer>, w, h);
  t.flipY = true;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export type RGB = [number, number, number];
export const lum = (c: ArrayLike<number>) => (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255;
export const gap = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** The colours a sprite uses most, commonest first, near-duplicates folded together. */
export function palette(p: Pixels, box = { l: 0, t: 0, r: p.w, b: p.h }, near = 34): { c: RGB; n: number }[] {
  const seen = new Map<number, number>();
  for (let y = box.t; y < box.b; y++)
    for (let x = box.l; x < box.r; x++) {
      const i = (y * p.w + x) * 4;
      if (p.data[i + 3] < 100) continue;
      const k = (p.data[i] << 16) | (p.data[i + 1] << 8) | p.data[i + 2];
      seen.set(k, (seen.get(k) ?? 0) + 1);
    }
  const out: { c: RGB; n: number }[] = [];
  // A baked sprite can hold thousands of tones; the rare ones change nothing.
  for (const [k, n] of [...seen].sort((a, b) => b[1] - a[1]).slice(0, 160)) {
    const c: RGB = [k >> 16, (k >> 8) & 255, k & 255], same = out.find((o) => gap(o.c, c) < near);
    if (same) {
      const t = n / (same.n + n);
      same.c = same.c.map((v, i) => v + (c[i] - v) * t) as RGB;
      same.n += n;
    } else out.push({ c, n });
  }
  return out.sort((a, b) => b.n - a.n);
}
/** A lit mid-tone for a whole object: the outline and deepest shade left out. */
export function bodyColour(p: Pixels, box?: { l: number; t: number; r: number; b: number }): RGB {
  const all = palette(p, box), light = all.filter((o) => lum(o.c) > 0.2);
  const use = (light.length ? light : all).slice(0, 4);
  if (!use.length) return [160, 140, 110];
  const n = use.reduce((s, o) => s + o.n, 0);
  return [0, 1, 2].map((i) => use.reduce((s, o) => s + o.c[i] * o.n, 0) / n) as RGB;
}
export const col = (c: ArrayLike<number> | string | number) =>
  typeof c === "string" || typeof c === "number" ? new THREE.Color(c) : new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
/** Toy paint: the same hue, cleaner and brighter. */
export function toy(c: ArrayLike<number> | string | number, sat = 1.2, light = 1.08) {
  const out = col(c), hsl = { h: 0, s: 0, l: 0 };
  out.getHSL(hsl, THREE.SRGBColorSpace);
  return out.setHSL(hsl.h, Math.min(1, hsl.s * sat), Math.min(0.93, hsl.l * light), THREE.SRGBColorSpace);
}
export function hash(x: number, y: number, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise(x: number, y: number, s = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const seedOf = (id: string) => {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
};
