import * as THREE from "three";
import { alphaAt, bounds, span, type Pixels } from "./pixels";

/** Vertex buffers filled by hand, with texture coordinates in sprite pixels. */
export class Mesher {
  pos: number[] = []; uv: number[] = []; colour: number[] = []; gloss: number[] = []; index: number[] = [];
  constructor(private w = 1, private h = 1) {}
  quad(a: THREE.Vector3Like, b: THREE.Vector3Like, c: THREE.Vector3Like, d: THREE.Vector3Like, t: [number, number, number, number, number, number, number, number]) {
    const k = this.pos.length / 3;
    for (const p of [a, b, c, d]) this.pos.push(p.x, p.y, p.z);
    for (let i = 0; i < 8; i += 2) this.uv.push(t[i] / this.w, 1 - t[i + 1] / this.h);
    this.index.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  tint(a: THREE.Vector3Like, b: THREE.Vector3Like, c: THREE.Vector3Like, d: THREE.Vector3Like, col: THREE.Color, gloss = 0.3, low = col) {
    const k = this.pos.length / 3;
    for (const [i, p] of [a, b, c, d].entries()) { this.pos.push(p.x, p.y, p.z); const q = i < 2 ? low : col; this.colour.push(q.r, q.g, q.b); this.gloss.push(gloss); }
    this.index.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  get empty() { return !this.index.length; }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    if (this.uv.length) g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.colour.length) { g.setAttribute("color", new THREE.Float32BufferAttribute(this.colour, 3)); g.setAttribute("gloss", new THREE.Float32BufferAttribute(this.gloss, 1)); }
    g.setIndex(this.index);
    g.computeVertexNormals();
    return g;
  }
}

/** Turns a sprite's outline about its middle: jars, huts, haystacks. The drawing wraps the front and mirrors behind. */
export function revolve(p: Pixels, scale: number, sides = 28, flat = 1, from?: { l: number; r: number; t: number; b: number }) {
  const box = from ?? bounds(p), rows: [number, number, number][] = [], step = Math.max(1, Math.round((box.b - box.t) / 26));
  for (let y = box.t; y < box.b; y += step) {
    let l = -1, r = -1;
    for (let x = box.l; x < box.r; x++) if (alphaAt(p, x, y) > 100) { if (l < 0) l = x; r = x; }
    if (l >= 0) rows.push([y, l, r + 1]);
  }
  if (rows.length < 2) return undefined;
  const last = rows[rows.length - 1], pos: number[] = [], uv: number[] = [], index: number[] = [], S = sides + 1, mid = (box.l + box.r) / 2;
  rows.unshift([rows[0][0], (rows[0][1] + rows[0][2]) / 2, (rows[0][1] + rows[0][2]) / 2]);
  rows.push([box.b, last[1], last[2]]);
  for (const [y, l, r] of rows)
    for (let i = 0; i < S; i++) {
      const a = (i / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), half = (r - l) / 2, cx = (l + r) / 2;
      pos.push(((cx - mid) * 0.5 + c * half) * scale, (box.b - y) * scale, s * half * scale * flat);
      // The outline's own dark rim stays off the model.
      uv.push((cx + c * Math.max(0, half - 1.4)) / p.w, 1 - (Math.min(box.b - 1.5, Math.max(box.t + 1.5, y + 0.5))) / p.h);
    }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < sides; i++) { const a = j * S + i, b = a + S; index.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  // The seam's two edges must agree.
  const n = g.attributes.normal;
  for (let j = 0; j < rows.length; j++) { const a = j * S, b = a + sides, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}

/** A sprite as a padded cut-out: full in the middle, rounded to its edge. */
export function plump(p: Pixels, scale: number, depth: number, round = 5) {
  const box = bounds(p), w = box.r - box.l + 2, h = box.b - box.t + 2, inside = (i: number, j: number) => alphaAt(p, box.l + i - 1, box.t + j - 1) > 100;
  if (w < 3 || h < 3) return undefined;
  const far = new Float32Array(w * h);
  for (let k = 0; k < far.length; k++) far[k] = inside(k % w, (k / w) | 0) ? 99 : 0;
  const relax = (k: number, n: number, d: number) => { if (far[n] + d < far[k]) far[k] = far[n] + d; };
  for (let j = 1; j < h; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; relax(k, k - 1, 1); relax(k, k - w, 1); relax(k, k - w - 1, 1.41); relax(k, k - w + 1, 1.41); }
  for (let j = h - 2; j >= 0; j--) for (let i = w - 2; i > 0; i--) { const k = j * w + i; relax(k, k + 1, 1); relax(k, k + w, 1); relax(k, k + w + 1, 1.41); relax(k, k + w - 1, 1.41); }
  const pos: number[] = [], uv: number[] = [], index: number[] = [], id = new Int32Array((w + 1) * (h + 1) * 2).fill(-1), mid = (box.l + box.r) / 2;
  const high = (i: number, j: number) => { let s = 0; for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const x = i + a, y = j + b; s += x < 0 || y < 0 || x >= w || y >= h ? 0 : far[y * w + x]; } const t = Math.min(1, s / 4 / round); return Math.sqrt(1 - (1 - t) ** 2); };
  const vertex = (i: number, j: number, side: number) => {
    const k = (j * (w + 1) + i) * 2 + side;
    if (id[k] >= 0) return id[k];
    const e = high(i, j);
    id[k] = pos.length / 3;
    pos.push((box.l + i - 1 - mid) * scale, (box.b - (box.t + j - 1)) * scale, (side ? -1 : 1) * (0.18 + e * 0.82) * depth * 0.5);
    uv.push((box.l + i - 1) / p.w, 1 - (box.t + j - 1) / p.h);
    return id[k];
  };
  // Who stands next to whom round the outline, so its pixel steps can be eased into curves.
  const ties = new Map<number, number[]>(), tie = (a: number, b: number) => { const l = ties.get(a); if (l) l.push(b); else ties.set(a, [b]); };
  const rim = (a: number, b: number, c: number, d: number) => { tie(a, b); tie(b, a); tie(c, d); tie(d, c); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!inside(i, j)) continue;
    const f = [vertex(i, j, 0), vertex(i, j + 1, 0), vertex(i + 1, j + 1, 0), vertex(i + 1, j, 0)], b = [vertex(i, j, 1), vertex(i, j + 1, 1), vertex(i + 1, j + 1, 1), vertex(i + 1, j, 1)];
    index.push(f[0], f[1], f[2], f[0], f[2], f[3], b[0], b[2], b[1], b[0], b[3], b[2]);
    if (!inside(i - 1, j)) rim(f[0], f[1], b[0], b[1]);
    if (!inside(i + 1, j)) rim(f[2], f[3], b[2], b[3]);
    if (!inside(i, j - 1)) rim(f[3], f[0], b[3], b[0]);
    if (!inside(i, j + 1)) rim(f[1], f[2], b[1], b[2]);
    if (!inside(i - 1, j)) index.push(f[0], b[0], b[1], f[0], b[1], f[1]);
    if (!inside(i + 1, j)) index.push(f[3], f[2], b[2], f[3], b[2], b[3]);
    if (!inside(i, j - 1)) index.push(f[0], f[3], b[3], f[0], b[3], b[0]);
    if (!inside(i, j + 1)) index.push(f[1], b[1], b[2], f[1], b[2], f[2]);
  }
  for (let pass = 0; pass < 4; pass++) {
    const moved: [number, number, number][] = [];
    for (const [k, near] of ties) { let x = 0, y = 0; for (const q of near) { x += pos[q * 3]; y += pos[q * 3 + 1]; } moved.push([k, pos[k * 3] * 0.4 + (x / near.length) * 0.6, pos[k * 3 + 1] * 0.4 + (y / near.length) * 0.6]); }
    for (const [k, x, y] of moved) { pos[k * 3] = x; pos[k * 3 + 1] = y; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
/** How alike the two halves of an outline are, 0 to 1. */
export function symmetry(p: Pixels) {
  const b = bounds(p), mid = (b.l + b.r) / 2;
  let miss = 0, all = 0;
  for (let y = b.t; y < b.b; y++) { const s = span(p, y); if (!s) continue; miss += Math.abs(mid - s[0] - (s[1] - mid)); all += s[1] - s[0]; }
  return all ? 1 - miss / all : 0;
}
